'use strict'
// Chat con textContent. Cada página le pasa su función "rpc", que ya tiene la sesión.
window.Chat = (() => {
    let actual = null

    function montar(caja, { rpc, cliente = null, titulo = 'Preguntanos sobre tu diseño' }){
        detener()
        const crear = (tipo, clase, texto) => {
            const n = document.createElement(tipo)
            if(clase) n.className = clase
            if(texto !== undefined) n.textContent = texto
            return n
        }
        const lista = crear('div', 'mensajes')
        const estado = crear('p', 'nota')
        const form = crear('form', 'escribir')
        const campo = crear('input')
        campo.maxLength = 500
        campo.placeholder = 'Escribí tu mensaje…'
        campo.setAttribute('aria-label', 'Mensaje')
        const boton = crear('button', '', 'Enviar')
        form.append(campo, boton)
        caja.replaceChildren(crear('h3', '', titulo), lista, form, estado)
        caja.hidden = false

        let ultimo = -1
        const yo = { activo: true, reloj: null }
        actual = yo

        async function actualizar(){
            const mensajes = await rpc('leer_mensajes', { p_cliente: cliente })
            if(!yo.activo) return
            const nuevo = mensajes.length ? mensajes[mensajes.length - 1].id : 0
            if(nuevo === ultimo) return
            ultimo = nuevo
            lista.replaceChildren(...(mensajes.length ? mensajes.map(m => {
                const mio = cliente ? m.de_dueno : !m.de_dueno
                const n = crear('div', mio ? 'mensaje mio' : 'mensaje')
                const quien = mio ? 'Vos' : (cliente ? 'Cliente' : 'Personal')
                n.append(crear('p', '', m.texto), crear('small', '', `${quien} · ${new Date(m.creado).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}`))
                return n
            }) : [crear('p', 'nota', 'Todavía no hay mensajes.')]))
            lista.scrollTop = lista.scrollHeight
        }

        async function ciclo(){
            if(!yo.activo) return
            if(!document.hidden){
                try { await actualizar(); estado.textContent = '' }
                catch(e){ estado.textContent = `El chat no está disponible: ${e.message}` }
            }
            if(yo.activo) yo.reloj = setTimeout(ciclo, 6000)
        }

        form.onsubmit = async ev => {
            ev.preventDefault()
            const texto = campo.value.trim()
            if(!texto) return
            boton.disabled = true
            try {
                await rpc('enviar_mensaje', { p_texto: texto, p_cliente: cliente })
                campo.value = ''
                estado.textContent = ''
                await actualizar()
            } catch(e){ estado.textContent = `No se pudo enviar: ${e.message}` }
            finally { boton.disabled = false }
        }
        ciclo()
    }

    function detener(){
        if(!actual) return
        actual.activo = false
        clearTimeout(actual.reloj)
        actual = null
    }

    return { montar, detener }
})()
