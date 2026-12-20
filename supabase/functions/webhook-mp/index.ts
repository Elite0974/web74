// Aviso de Mercado Pago. Se verifica la firma, se consulta el pago directamente a Mercado Pago
// y solo entonces se marca el pedido como pagado.
// En Supabase: desactivar "Verify JWT" (Mercado Pago no tiene sesión).
async function firmaValida(req, idPago, secreto){
    const partes = Object.fromEntries((req.headers.get('x-signature') || '').split(',').map(p => p.trim().split('=')))
    if(!partes.ts || !partes.v1) return false
    const texto = `id:${idPago.toLowerCase()};request-id:${req.headers.get('x-request-id') || ''};ts:${partes.ts};`
    const clave = await crypto.subtle.importKey('raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    const firma = new Uint8Array(await crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(texto)))
    const esperado = [...firma].map(b => b.toString(16).padStart(2, '0')).join('')
    if(esperado.length !== partes.v1.length) return false
    let diferencia = 0
    for(let i = 0; i < esperado.length; i++) diferencia |= esperado.charCodeAt(i) ^ partes.v1.charCodeAt(i)
    return diferencia === 0
}

Deno.serve(async (req) => {
    if(req.method !== 'POST') return new Response('Método no permitido', { status: 405 })
    const URL_BASE = Deno.env.get('SUPABASE_URL')
    const SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const TOKEN_MP = Deno.env.get('MP_ACCESS_TOKEN')
    const SECRETO = Deno.env.get('MP_WEBHOOK_SECRET')
    if(!TOKEN_MP || !SECRETO) return new Response('Sin configurar', { status: 503 })

    const idPago = new URL(req.url).searchParams.get('data.id') || ''
    if(!/^\d{1,30}$/.test(idPago)) return new Response('Ignorado', { status: 200 })
    if(!await firmaValida(req, idPago, SECRETO)) return new Response('Firma no válida', { status: 401 })

    const mp = await fetch(`https://api.mercadopago.com/v1/payments/${idPago}`, { headers: { Authorization: `Bearer ${TOKEN_MP}` } })
    if(mp.status === 404) return new Response('Pago inexistente', { status: 200 })
    if(!mp.ok) return new Response('Reintentar', { status: 502 })
    const pago = await mp.json()
    const id = Number(pago.external_reference)
    if(pago.status !== 'approved' || pago.currency_id !== 'ARS' || !Number.isSafeInteger(id) || id < 1) return new Response('Sin cambios', { status: 200 })

    const servicio = { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}`, 'Content-Type': 'application/json' }
    const consulta = await fetch(`${URL_BASE}/rest/v1/orders?id=eq.${id}&select=total_ars,status`, { headers: servicio })
    if(!consulta.ok) return new Response('Reintentar', { status: 502 })
    const [pedido] = await consulta.json()
    if(!pedido || pedido.status === 'pagado') return new Response('Sin cambios', { status: 200 })
    if(!(pago.transaction_amount >= pedido.total_ars)){
        console.error(`Pago ${idPago}: monto menor al del pedido ${id}. Revisar a mano.`)
        return new Response('Monto incorrecto', { status: 200 })
    }

    const cambio = await fetch(`${URL_BASE}/rest/v1/orders?id=eq.${id}`, { method: 'PATCH', headers: servicio, body: JSON.stringify({ status: 'pagado' }) })
    if(cambio.status === 409){
        // Segundo pago con el regalo de primera compra: queda para revisar y devolver si corresponde.
        console.error(`Pago ${idPago}: el pedido ${id} repite el regalo. Revisar a mano.`)
        return new Response('Revisar', { status: 200 })
    }
    return new Response(cambio.ok ? 'Pagado' : 'Reintentar', { status: cambio.ok ? 200 : 502 })
})
