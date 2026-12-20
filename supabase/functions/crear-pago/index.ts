// Crea el cobro en Mercado Pago para un pedido pendiente del usuario que inició sesión.
// El monto sale de la base de datos: el navegador solo manda el número de pedido.
// En Supabase: desactivar "Verify JWT" (la sesión se comprueba acá adentro).
const ORIGEN = 'https://web74.vercel.app'
const PAGINA = 'https://web74.vercel.app/cuenta.html'
const CORS = {
    'Access-Control-Allow-Origin': ORIGEN,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
}
const responder = (estado, datos) => new Response(JSON.stringify(datos), { status: estado, headers: { ...CORS, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
    if(req.method === 'OPTIONS') return new Response(null, { headers: CORS })
    if(req.method !== 'POST') return responder(405, { message: 'Método no permitido.' })

    const URL_BASE = Deno.env.get('SUPABASE_URL')
    const SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const TOKEN_MP = Deno.env.get('MP_ACCESS_TOKEN')
    if(!TOKEN_MP) return responder(503, { message: 'Los pagos todavía no están configurados.' })

    const sesion = req.headers.get('authorization') || ''
    const quien = await fetch(`${URL_BASE}/auth/v1/user`, { headers: { apikey: SERVICIO, Authorization: sesion } })
    if(!quien.ok) return responder(401, { message: 'Iniciá sesión de nuevo.' })
    const usuario = await quien.json()

    let id
    try { id = Number((await req.json()).pedido) } catch(e){ id = NaN }
    if(!Number.isSafeInteger(id) || id < 1) return responder(400, { message: 'Pedido no válido.' })

    const consulta = await fetch(
        `${URL_BASE}/rest/v1/orders?id=eq.${id}&user_id=eq.${usuario.id}&status=eq.pendiente&select=id,total_ars,launchers,instances`,
        { headers: { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}` } })
    if(!consulta.ok){
        console.error('No se pudo leer el pedido', consulta.status, await consulta.text())
        return responder(502, { message: `No se pudo leer el pedido en la base de datos (error ${consulta.status}).` })
    }
    const [pedido] = await consulta.json()
    if(!pedido || !(pedido.total_ars > 0)) return responder(404, { message: 'No encontramos ese pedido pendiente.' })

    const mp = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN_MP}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            items: [{
                title: `Launcher 74 - pedido ${pedido.id} (${pedido.launchers} launcher, ${pedido.instances} instancia)`,
                quantity: 1,
                currency_id: 'ARS',
                unit_price: pedido.total_ars
            }],
            external_reference: String(pedido.id),
            back_urls: { success: PAGINA, pending: PAGINA, failure: PAGINA },
            auto_return: 'approved'
        })
    })
    if(!mp.ok){
        console.error('Mercado Pago respondió', mp.status, await mp.text())
        return responder(502, { message: 'Mercado Pago no aceptó el cobro. Probá de nuevo en unos minutos.' })
    }
    const preferencia = await mp.json()
    return responder(200, { url: TOKEN_MP.startsWith('TEST-') ? preferencia.sandbox_init_point : preferencia.init_point })
})
