// Cobro con PayPal en dólares. Dos pasos, los dos con la sesión del usuario:
//   { pedido: 3 }         -> crea el cobro y devuelve el enlace de PayPal
//   { capturar: 'ID' }    -> al volver, cobra y marca el pedido como pagado
// El monto sale siempre de la base de datos. Secretos: PAYPAL_CLIENT_ID, PAYPAL_SECRET y,
// para cobrar de verdad, PAYPAL_ENV = live (sin eso usa el modo de prueba).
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
    const ID = Deno.env.get('PAYPAL_CLIENT_ID')
    const SECRETO = Deno.env.get('PAYPAL_SECRET')
    if(!ID || !SECRETO) return responder(503, { message: 'PayPal todavía no está configurado.' })
    const PAYPAL = Deno.env.get('PAYPAL_ENV') === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com'

    const sesion = req.headers.get('authorization') || ''
    const quien = await fetch(`${URL_BASE}/auth/v1/user`, { headers: { apikey: SERVICIO, Authorization: sesion } })
    if(!quien.ok) return responder(401, { message: 'Iniciá sesión de nuevo.' })
    const usuario = await quien.json()

    let cuerpo
    try { cuerpo = await req.json() } catch(e){ cuerpo = {} }
    const capturar = typeof cuerpo?.capturar === 'string' && /^[A-Z0-9]{10,30}$/.test(cuerpo.capturar) ? cuerpo.capturar : null
    const pedidoNuevo = Number(cuerpo?.pedido)
    if(!capturar && !(Number.isSafeInteger(pedidoNuevo) && pedidoNuevo > 0)) return responder(400, { message: 'Pedido no válido.' })

    const acceso = await fetch(`${PAYPAL}/v1/oauth2/token`, {
        method: 'POST',
        headers: { Authorization: `Basic ${btoa(`${ID}:${SECRETO}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=client_credentials'
    })
    if(!acceso.ok){
        console.error('PayPal rechazó las credenciales', acceso.status)
        return responder(502, { message: 'PayPal no aceptó las credenciales.' })
    }
    const paypal = { Authorization: `Bearer ${(await acceso.json()).access_token}`, 'Content-Type': 'application/json' }
    const servicio = { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}`, 'Content-Type': 'application/json' }

    // Pedido del usuario que inició sesión (nunca de otro).
    async function leerPedido(id){
        const r = await fetch(`${URL_BASE}/rest/v1/orders?id=eq.${id}&user_id=eq.${usuario.id}&select=id,total_usd,status,launchers,instances`, { headers: servicio })
        if(!r.ok) throw new Error(`No se pudo leer el pedido en la base de datos (error ${r.status}).`)
        return (await r.json())[0]
    }

    try {
        if(!capturar){
            const pedido = await leerPedido(pedidoNuevo)
            if(!pedido || pedido.status !== 'pendiente' || !(pedido.total_usd > 0)) return responder(404, { message: 'No encontramos ese pedido pendiente.' })
            const creado = await fetch(`${PAYPAL}/v2/checkout/orders`, {
                method: 'POST',
                headers: paypal,
                body: JSON.stringify({
                    intent: 'CAPTURE',
                    purchase_units: [{
                        custom_id: String(pedido.id),
                        description: `Launcher 74 - pedido ${pedido.id} (${pedido.launchers} launcher, ${pedido.instances} instancia)`,
                        amount: { currency_code: 'USD', value: Number(pedido.total_usd).toFixed(2) }
                    }],
                    payment_source: { paypal: { experience_context: {
                        return_url: `${PAGINA}?paypal=ok`, cancel_url: PAGINA,
                        user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING'
                    } } }
                })
            })
            const datos = creado.ok ? await creado.json() : null
            const enlace = datos?.links?.find(l => l.rel === 'payer-action' || l.rel === 'approve')
            if(!enlace){
                console.error('PayPal no creó el cobro', creado.status, datos ? JSON.stringify(datos) : await creado.text())
                return responder(502, { message: 'PayPal no aceptó el cobro. Probá de nuevo en unos minutos.' })
            }
            return responder(200, { url: enlace.href })
        }

        const consulta = await fetch(`${PAYPAL}/v2/checkout/orders/${capturar}`, { headers: paypal })
        if(!consulta.ok) return responder(404, { message: 'No encontramos ese pago en PayPal.' })
        let cobro = await consulta.json()
        const unidad = cobro.purchase_units?.[0]
        const id = Number(unidad?.custom_id)
        const pedido = Number.isSafeInteger(id) && id > 0 ? await leerPedido(id) : null
        if(!pedido) return responder(404, { message: 'Ese pago no corresponde a un pedido tuyo.' })
        if(pedido.status === 'pagado') return responder(200, { estado: 'pagado' })
        // Se comprueba ANTES de cobrar: un pedido cancelado o con otro monto no se cobra.
        const coincide = m => m?.currency_code === 'USD' && Number(m.value) === Number(pedido.total_usd)
        if(pedido.status !== 'pendiente' || !coincide(unidad.amount)) return responder(409, { message: 'El pedido cambió. No se hizo ningún cobro; volvé a apretar Pagar.' })

        if(cobro.status === 'APPROVED'){
            const captura = await fetch(`${PAYPAL}/v2/checkout/orders/${capturar}/capture`, { method: 'POST', headers: { ...paypal, 'PayPal-Request-Id': `captura-${capturar}` } })
            if(!captura.ok){
                console.error('PayPal no pudo cobrar', captura.status, await captura.text())
                return responder(502, { message: 'PayPal no pudo completar el cobro. Probá con otro medio de pago.' })
            }
            cobro = await captura.json()
        }
        const hecho = cobro.purchase_units?.[0]?.payments?.captures?.[0]
        if(hecho?.status === 'PENDING'){
            console.error(`PayPal ${capturar}: cobro del pedido ${id} en revisión. Marcarlo a mano cuando se acredite.`)
            return responder(200, { estado: 'revision' })
        }
        if(hecho?.status !== 'COMPLETED' || !coincide(hecho.amount)) return responder(402, { message: 'El pago no se completó.' })

        const cambio = await fetch(`${URL_BASE}/rest/v1/orders?id=eq.${id}`, { method: 'PATCH', headers: servicio, body: JSON.stringify({ status: 'pagado' }) })
        if(!cambio.ok){
            console.error(`PayPal ${capturar}: se cobró el pedido ${id} pero no se pudo marcar (${cambio.status}). Revisar a mano.`)
            return responder(200, { estado: 'revision' })
        }
        return responder(200, { estado: 'pagado' })
    } catch(e){
        console.error(e)
        return responder(502, { message: e.message })
    }
})
