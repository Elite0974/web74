'use strict'
// Todo lo que se muestra se escribe con textContent: nada de lo que cargue una persona se interpreta como HTML.
// Las validaciones de acá son solo comodidad; las que protegen están en supabase/esquema.sql.
if(window.top !== window.self){ document.documentElement.hidden = true; throw new Error('No se permite cargar en un marco.') }

const { supabaseUrl: URL_BASE, supabaseKey: CLAVE } = window.CONFIG
const NOMBRE_VALIDO = /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]{2,24}$/
const $ = id => document.getElementById(id)
let sesion = null
let perfil = null
let primeraCompra = true
let registrando = false
let pedidosActuales = []

function avisar(texto, error = false){
    $('aviso').textContent = texto
    $('aviso').classList.toggle('error', error)
    $('aviso').hidden = !texto
}

function guardarSesion(datos){
    sesion = datos && datos.access_token
        ? { access: datos.access_token, refresh: datos.refresh_token, vence: Date.now() + (datos.expires_in - 60) * 1000, id: datos.user.id }
        : null
    // sessionStorage: la sesión se borra al cerrar la pestaña.
    if(sesion) sessionStorage.setItem('sesion74', JSON.stringify(sesion))
    else sessionStorage.removeItem('sesion74')
}

async function api(ruta, { metodo = 'GET', cuerpo, tipo, cabeceras = {} } = {}){
    if(sesion && Date.now() > sesion.vence && !ruta.startsWith('/auth/v1/token')){
        try {
            guardarSesion(await api('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: sesion.refresh } }))
        } catch(e){
            guardarSesion(null)
            mostrar()
            throw new Error('Tu sesión venció. Volvé a iniciar sesión.')
        }
    }
    const h = { apikey: CLAVE, ...cabeceras }
    if(sesion) h.Authorization = `Bearer ${sesion.access}`
    let body = cuerpo
    if(cuerpo !== undefined){
        h['Content-Type'] = tipo || 'application/json'
        if(!tipo) body = JSON.stringify(cuerpo)
    }
    const res = await fetch(URL_BASE + ruta, { method: metodo, headers: h, body })
    const texto = await res.text()
    const datos = texto ? JSON.parse(texto) : null
    if(!res.ok) throw new Error(datos?.msg || datos?.message || datos?.error_description || `Error ${res.status}`)
    return datos
}

function item(titulo, detalle){
    const li = document.createElement('li')
    const b = document.createElement('strong')
    const s = document.createElement('span')
    b.textContent = titulo
    s.textContent = detalle
    li.append(b, s)
    return li
}

function lista(id, elementos, vacio){
    $(id).replaceChildren(...(elementos.length ? elementos : [item(vacio, '')]))
}

function calcular(){
    const l = Math.min(10, Math.max(0, Math.trunc(Number($('cantLaunchers').value) || 0)))
    const i = Math.min(30, Math.max(0, Math.trunc(Number($('cantInstancias').value) || 0)))
    const gratis = primeraCompra && l >= 1 ? 1 : 0
    const web = $('conWeb').checked
    $('total').textContent = Moneda.formato(l * Moneda.precio('launcher') + (Math.max(i, gratis) - gratis) * Moneda.precio('instancia') + (web ? Moneda.precio('web') : 0))
    return { l, i, web }
}

function botonPagar(pedido){
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = pedido.total_ars ? `Pagar $ ${pedido.total_ars.toLocaleString('es-AR')} ARS con Mercado Pago` : 'Pagar con Mercado Pago'
    b.onclick = () => accion(b, async () => {
        const sinPagos = 'El pago en línea todavía no está activo. Escribinos por Discord para coordinarlo.'
        avisar('Abriendo Mercado Pago…')
        let res
        try { res = await api('/functions/v1/crear-pago', { metodo: 'POST', cuerpo: { pedido: pedido.id } }) }
        catch(e){
            if(e instanceof TypeError) throw new Error(`El navegador no pudo conectar con el servidor de pagos desde ${location.origin}. Probá sin bloqueador de anuncios o en otro navegador. (${e.message})`)
            throw new Error(/not found|configurad/i.test(e.message) ? `${sinPagos} (${e.message})` : e.message)
        }
        if(!res?.url) throw new Error('Mercado Pago no devolvió el enlace de pago. Revisá el Access Token.')
        const destino = new URL(res.url)
        if(destino.protocol !== 'https:' || !/(^|\.)mercadopago\.com(\.ar)?$/.test(destino.hostname)) throw new Error(sinPagos)
        location.assign(destino.href)
    })
    return b
}

function botonPaypal(pedido){
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = `Pagar US$ ${pedido.total_usd} con PayPal`
    b.onclick = () => accion(b, async () => {
        avisar('Abriendo PayPal…')
        const res = await api('/functions/v1/paypal', { metodo: 'POST', cuerpo: { pedido: pedido.id } })
        const destino = new URL(res.url)
        if(destino.protocol !== 'https:' || !/(^|\.)paypal\.com$/.test(destino.hostname)) throw new Error('PayPal devolvió un enlace no válido.')
        location.assign(destino.href)
    })
    return b
}

/** PayPal vuelve con ?paypal=ok&token=...: recién ahí se cobra, desde el servidor. */
async function confirmarPaypal(){
    const datos = new URLSearchParams(location.search)
    if(datos.get('paypal') !== 'ok' || !datos.get('token')) return
    try {
        avisar('Confirmando el pago con PayPal…')
        const res = await api('/functions/v1/paypal', { metodo: 'POST', cuerpo: { capturar: datos.get('token') } })
        history.replaceState(null, '', location.pathname)
        await cargarPanel()
        avisar(res.estado === 'pagado' ? '¡Pago recibido! Gracias por tu compra.' : 'PayPal está revisando el pago. Cuando se acredite, el pedido va a figurar como pagado.')
    } catch(e){
        avisar(`No se pudo confirmar el pago: ${e.message} Recargá la página para reintentar.`, true)
    }
}

function botonDiscord(pedido, numero){
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = 'Arreglar por Discord'
    b.onclick = () => {
        $('ticketPedido').textContent = `Mencioná que es por tu pedido ${numero} (referencia ${pedido.id}).`
        $('ventanaDiscord').showModal()
    }
    return b
}
$('cerrarDiscord').onclick = () => $('ventanaDiscord').close()
$('irDiscord').onclick = () => $('ventanaDiscord').close()

function botonCancelar(pedido, numero){
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = 'Cancelar pedido'
    b.onclick = () => {
        if(!confirm(`¿Cancelar tu pedido ${numero}? Si ya lo estás pagando, no lo canceles.`)) return
        accion(b, async () => {
            await api('/rest/v1/rpc/cancelar_pedido', { metodo: 'POST', cuerpo: { p_pedido: pedido.id } })
            await cargarPanel()
            avisar('Pedido cancelado.')
        })
    }
    return b
}

function pintarPedidos(){
    lista('listaPedidos', pedidosActuales.map((p, i) => {
        // Cada cuenta numera sus pedidos desde 1; la referencia es el número único de la base.
        const numero = pedidosActuales.length - i
        const enPesos = p.total_ars ?? p.launchers * 15000 + (p.instances - p.free_instances) * 5000 + (p.web ? 20000 : 0)
        const li = item(`Pedido ${numero} — ${Moneda.formato(Moneda.codigo() === 'ARS' ? enPesos : p.total_usd)} — ${p.status}`,
            `${p.launchers} launcher(s), ${p.instances} instancia(s)${p.free_instances ? ' (1 gratis)' : ''}${p.web ? ', página web de descarga' : ''} · ref. ${p.id}`)
        if(p.status === 'pendiente') li.append(botonPagar(p), ' ', botonPaypal(p), ' ', botonDiscord(p, numero), ' ', botonCancelar(p, numero))
        return li
    }), 'Todavía no hiciste pedidos.')
}
Moneda.alCambiar(() => { pintarPedidos(); calcular() })

async function cargarPanel(){
    const [perfiles, pedidos, launchers] = await Promise.all([
        api('/rest/v1/profiles?select=display_name,has_avatar'),
        api('/rest/v1/orders?select=*&order=created_at.desc'),
        api('/rest/v1/launchers?select=name,instances(name,version)&order=created_at')
    ])
    perfil = perfiles[0]
    $('miNombre').value = perfil?.display_name ?? ''
    $('foto').src = perfil?.has_avatar ? `${URL_BASE}/storage/v1/object/public/avatars/${sesion.id}/avatar?v=${Date.now()}` : 'img/logo.png'

    const pagados = pedidos.filter(p => p.status === 'pagado')
    primeraCompra = pagados.length === 0
    $('totalLaunchers').textContent = pagados.reduce((n, p) => n + p.launchers, 0)
    $('totalInstancias').textContent = pagados.reduce((n, p) => n + p.instances, 0)
    $('regalo').hidden = !primeraCompra

    lista('listaLaunchers', launchers.map(l =>
        item(l.name, l.instances.length ? l.instances.map(i => `${i.name} (${i.version})`).join(' · ') : 'Sin instancias todavía')
    ), 'Todavía no tenés launchers entregados.')

    pedidosActuales = pedidos
    pintarPedidos()
    calcular()
    await cargarDueno()
}

/** Solo devuelve datos a las cuentas cargadas en la tabla duenos; para el resto no se muestra nada. */
async function cargarDueno(){
    let datos = null
    try { datos = await api('/rest/v1/rpc/panel_dueno', { metodo: 'POST', cuerpo: {} }) }
    catch(e){ /* extras.sql todavía no se ejecutó */ }
    $('panelDueno').hidden = !datos
    $('ticket').hidden = !!datos
    if(!datos) return cargarMiChat()
    $('chatCliente').hidden = true
    await cargarChats()
    $('visitasHoy').textContent = datos.hoy
    $('visitasSemana').textContent = datos.semana
    $('visitasTotal').textContent = datos.total
    lista('listaDisenos', datos.disenos.map(d => {
        const li = item(`${d.nombre} — ${d.cliente}`, `${d.correo} · Discord: ${d.datos?.discord || 'no lo dejó'} · botones ${d.botones} · menú ${d.menu}`)
        const colores = document.createElement('div')
        colores.className = 'muestra'
        for(const c of [d.color, d.fondo, d.texto]){
            const i = document.createElement('i')
            i.style.backgroundColor = c
            i.title = c
            colores.append(i)
        }
        const nota = document.createElement('span')
        nota.textContent = d.comentario
        const ver = document.createElement('a')
        ver.className = 'boton'
        ver.href = `disenar.html?ver=${encodeURIComponent(d.user_id)}`
        ver.textContent = 'Ver diseño'
        li.append(colores, nota)
        // Sin identificador, la base todavía tiene el panel viejo.
        li.append(d.user_id ? ver : Object.assign(document.createElement('span'), { textContent: 'Para abrirlo, ejecutá disenador.sql en Supabase.' }))
        if(d.publico){
            const b = document.createElement('button')
            b.type = 'button'
            b.textContent = d.aprobado ? 'Quitar de la portada' : 'Mostrar en la portada'
            b.onclick = () => accion(b, async () => {
                await api('/rest/v1/rpc/aprobar_diseno', { metodo: 'POST', cuerpo: { p_user: d.user_id, p_ok: !d.aprobado } })
                await cargarDueno()
                avisar(d.aprobado ? 'Quitado de la portada.' : 'Ya se ve en la portada.')
            })
            li.append(' ', b)
        }
        if(d.user_id) li.append(' ', botonChat(d.user_id, d.cliente), ' ', botonBorrarDiseno(d))
        return li
    }), 'Todavía no llegó ningún diseño.')
}

const rpcChat = async (nombre, cuerpo) => {
    const res = await api(`/rest/v1/rpc/${nombre}`, { metodo: 'POST', cuerpo })
    if(nombre === 'enviar_mensaje' && cuerpo.p_cliente) await cargarChats()
    return res
}

/** El cliente solo ve su chat si la base dice que lo tiene habilitado (envió un diseño). */
async function cargarMiChat(){
    let habilitado = false
    try { habilitado = await rpcChat('mi_chat', {}) === true }
    catch(e){ /* chat.sql todavía no se ejecutó */ }
    if(!habilitado){ $('chatCliente').hidden = true; return }
    if($('chatCliente').hidden) Chat.montar($('chatCliente'), { rpc: rpcChat, titulo: 'Chat sobre tu launcher' })
}

function cerrarChats(){
    Chat.detener()
    for(const id of ['chatCliente', 'chatDueno']){ $(id).replaceChildren(); $(id).hidden = true }
}

function botonChat(cliente, nombre){
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = 'Abrir chat'
    b.onclick = () => {
        Chat.montar($('chatDueno'), { rpc: rpcChat, cliente, titulo: `Chat con ${nombre}` })
        $('chatDueno').scrollIntoView({ block: 'nearest' })
    }
    return b
}

function botonBorrarChat(c){
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = 'Borrar chat'
    b.onclick = () => {
        if(!confirm(`¿Borrar para siempre todos los mensajes con ${c.nombre}? No se puede deshacer.`)) return
        accion(b, async () => {
            await api('/rest/v1/rpc/borrar_chat', { metodo: 'POST', cuerpo: { p_cliente: c.cliente } })
            cerrarChats()
            await cargarChats()
            avisar('Chat borrado.')
        })
    }
    return b
}

async function cargarChats(){
    let chats = []
    try { chats = await api('/rest/v1/rpc/conversaciones', { metodo: 'POST', cuerpo: {} }) || [] }
    catch(e){ /* chat.sql todavía no se ejecutó */ }
    lista('listaChats', chats.map(c => {
        const li = item(`${c.nombre}${c.de_dueno ? '' : ' — sin responder'}`, c.texto)
        li.append(botonChat(c.cliente, c.nombre), ' ', botonBorrarChat(c))
        return li
    }), 'Todavía no hay mensajes.')
}

function botonBorrarDiseno(d){
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = 'Borrar diseño'
    b.onclick = () => {
        if(!confirm(`¿Borrar para siempre el diseño «${d.nombre}» de ${d.cliente}, con sus archivos? No se puede deshacer.`)) return
        accion(b, async () => {
            try { await api('/rest/v1/rpc/borrar_diseno', { metodo: 'POST', cuerpo: { p_user: d.user_id } }) }
            catch(e){ throw new Error(/function|schema cache/i.test(e.message) ? 'Para borrar, ejecutá panel.sql en Supabase.' : e.message) }
            const prefixes = ['fondo', 'boton', 'logo', 'video', 'sonido', 'sonidojugar'].map(n => `${d.user_id}/${n}`)
            await api('/storage/v1/object/disenos', { metodo: 'DELETE', cuerpo: { prefixes } })
            await cargarDueno()
            avisar('Diseño borrado.')
        })
    }
    return b
}

async function mostrar(){
    if(!sesion) cerrarChats()
    $('acceso').hidden = !!sesion
    $('panel').hidden = !sesion
    if(!sesion) return
    await cargarPanel()
    await confirmarPaypal()
}

/** Ejecuta una acción evitando dobles clics y mostrando los errores. */
async function accion(boton, tarea){
    boton.disabled = true
    avisar('')
    try { await tarea() }
    catch(e){ avisar(e.message, true) }
    finally { boton.disabled = false }
}

function pestana(registro){
    registrando = registro
    $('campoNombre').hidden = $('campoAcepto').hidden = !registro
    $('enviar').textContent = registro ? 'Crear cuenta' : 'Iniciar sesión'
    $('clave').autocomplete = registro ? 'new-password' : 'current-password'
    $('verRegistro').classList.toggle('activa', registro)
    $('verEntrar').classList.toggle('activa', !registro)
    $('olvide').hidden = registro
    avisar('')
}
$('verEntrar').onclick = () => pestana(false)
$('verRegistro').onclick = () => pestana(true)

$('formAcceso').onsubmit = e => {
    e.preventDefault()
    accion($('enviar'), async () => {
        const email = $('correo').value.trim(), password = $('clave').value, nombre = $('nombre').value.trim()
        if(!email || password.length < 8) throw new Error('Completá el correo y una contraseña de al menos 8 caracteres.')
        if(registrando){
            if(!NOMBRE_VALIDO.test(nombre)) throw new Error('El nombre debe tener de 2 a 24 letras o números.')
            if(!$('acepto').checked) throw new Error('Para crear la cuenta tenés que aceptar los términos.')
            // Queda registrado qué versión de los términos se aceptó y cuándo.
            const data = { display_name: nombre, terminos: '2026-12-29', acepto_en: new Date().toISOString() }
            const res = await api('/auth/v1/signup', { metodo: 'POST', cuerpo: { email, password, data } })
            if(!res.access_token){
                pestana(false)
                avisar('Si el correo es válido, te llega un enlace para confirmar la cuenta. Después iniciá sesión.')
                return
            }
            guardarSesion(res)
        } else {
            guardarSesion(await api('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email, password } }))
        }
        $('clave').value = ''
        await mostrar()
    })
}

$('olvide').onclick = () => accion($('olvide'), async () => {
    const email = $('correo').value.trim()
    if(!email) throw new Error('Escribí tu correo arriba y volvé a apretar «Olvidé mi contraseña».')
    await api(`/auth/v1/recover?redirect_to=${encodeURIComponent(location.origin + location.pathname)}`, { metodo: 'POST', cuerpo: { email } })
    avisar('Si hay una cuenta con ese correo, te llega un enlace para cambiar la contraseña.')
})

$('formClave').onsubmit = e => {
    e.preventDefault()
    accion($('cambiarClave'), async () => {
        const password = $('claveNueva').value
        if(password.length < 8) throw new Error('La contraseña necesita al menos 8 caracteres.')
        if(password !== $('claveRepetida').value) throw new Error('Las dos contraseñas no coinciden.')
        await api('/auth/v1/user', { metodo: 'PUT', cuerpo: { password } })
        $('formClave').reset()
        $('nuevaClave').hidden = true
        await mostrar()
        avisar('Contraseña cambiada.')
    })
}

/** Al volver del enlace de «Olvidé mi contraseña» se pide la nueva antes de mostrar la cuenta. */
async function recuperar(datos){
    sesion = { access: datos.get('access_token'), refresh: datos.get('refresh_token'), vence: Date.now() + 5 * 60 * 1000 }
    const usuario = await api('/auth/v1/user')
    guardarSesion({ access_token: sesion.access, refresh_token: sesion.refresh, expires_in: Number(datos.get('expires_in')) || 3600, user: usuario })
    $('acceso').hidden = $('panel').hidden = true
    $('nuevaClave').hidden = false
}

$('salir').onclick = () => accion($('salir'), async () => {
    try { await api('/auth/v1/logout', { metodo: 'POST' }) }
    finally { guardarSesion(null); await mostrar() }
})

$('guardarNombre').onclick = () => accion($('guardarNombre'), async () => {
    const nombre = $('miNombre').value.trim()
    if(!NOMBRE_VALIDO.test(nombre)) throw new Error('El nombre debe tener de 2 a 24 letras o números.')
    await api(`/rest/v1/profiles?id=eq.${sesion.id}`, { metodo: 'PATCH', cuerpo: { display_name: nombre } })
    avisar('Nombre guardado.')
})

/** La foto se vuelve a dibujar: se sube una imagen nueva de 256x256, nunca el archivo original. */
async function prepararFoto(archivo){
    if(!['image/png', 'image/jpeg', 'image/webp'].includes(archivo.type) || archivo.size > 5 * 1024 * 1024){
        throw new Error('Elegí una foto PNG, JPG o WEBP de hasta 5 MB.')
    }
    let imagen
    try { imagen = await createImageBitmap(archivo) }
    catch(e){ throw new Error('Ese archivo no es una imagen válida.') }
    const lado = Math.min(imagen.width, imagen.height)
    const lienzo = document.createElement('canvas')
    lienzo.width = lienzo.height = 256
    lienzo.getContext('2d').drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, 256, 256)
    return new Promise(r => lienzo.toBlob(r, 'image/webp', 0.85))
}

$('archivo').onchange = () => accion($('salir'), async () => {
    const archivo = $('archivo').files[0]
    $('archivo').value = ''
    if(!archivo) return
    const foto = await prepararFoto(archivo)
    await api(`/storage/v1/object/avatars/${sesion.id}/avatar`, { metodo: 'POST', cuerpo: foto, tipo: foto.type, cabeceras: { 'x-upsert': 'true' } })
    await api(`/rest/v1/profiles?id=eq.${sesion.id}`, { metodo: 'PATCH', cuerpo: { has_avatar: true } })
    await cargarPanel()
    avisar('Foto actualizada.')
})

$('cantLaunchers').oninput = calcular
$('cantInstancias').oninput = calcular
$('conWeb').onchange = calcular

$('pedir').onclick = () => accion($('pedir'), async () => {
    const { l, i, web } = calcular()
    // p_web solo se manda si se eligió: así los pedidos comunes funcionan aunque falte ejecutar web.sql.
    try { await api('/rest/v1/rpc/crear_pedido', { metodo: 'POST', cuerpo: { p_launchers: l, p_instances: i, ...(web ? { p_web: true } : {}) } }) }
    catch(e){
        if(web && /function|schema cache/i.test(e.message)) throw new Error('La página web todavía no se puede pedir desde acá. Sacá un ticket en Discord.')
        throw e
    }
    await cargarPanel()
    avisar('Pedido registrado.')
})

if(!URL_BASE || !CLAVE){
    avisar('Las cuentas se activan muy pronto. Mientras tanto, escribinos por Discord.')
} else {
    // Los enlaces de los correos vuelven con datos en la dirección: se leen y se borran.
    const vuelta = new URLSearchParams(location.hash.slice(1))
    if(location.hash) history.replaceState(null, '', location.pathname)
    const fallo = e => { guardarSesion(null); $('acceso').hidden = false; $('panel').hidden = true; avisar(e.message, true) }
    if(vuelta.get('type') === 'recovery' && vuelta.get('access_token')){
        recuperar(vuelta).catch(() => fallo(new Error('Ese enlace venció o ya se usó. Pedí uno nuevo.')))
    } else {
        try { sesion = JSON.parse(sessionStorage.getItem('sesion74')) } catch(e){ sesion = null }
        mostrar().then(() => {
            if(vuelta.get('type') === 'signup') avisar('¡Cuenta confirmada! Ya podés iniciar sesión.')
            else if(vuelta.get('error')) avisar('Ese enlace venció o ya se usó. Pedí uno nuevo.', true)
        }).catch(fallo)
    }
}
