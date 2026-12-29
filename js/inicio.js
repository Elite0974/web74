'use strict'
// Al pedir diseñar, la ventana de muestra crece hasta ocupar toda la pantalla y ahí se abre el diseñador.
;(() => {
    const demo = document.getElementById('demo')
    let copia = null
    // Si ya armó un diseño, la ventanita muestra ese en lugar del de ejemplo.
    function mostrarDiseno(){
        if(!localStorage.getItem('diseno74')) return
        demo.querySelector('iframe')?.remove()
        const marco = document.createElement('iframe')
        marco.src = 'disenar.html?mini'
        marco.tabIndex = -1
        marco.title = 'Tu diseño'
        demo.querySelector('.demo-pantalla').append(marco)
    }
    mostrarDiseno()

    // En la cinta: primero el diseño propio y al final los que la gente pidió mostrar (ya aprobados).
    const cinta = document.getElementById('cintaLista')
    const hex = (v, def) => /^#[0-9a-f]{6}$/.test(v) ? v : def
    const uno = (v, lista) => lista.includes(v) ? v : null
    function tarjeta(d, etiqueta){
        const li = document.createElement('li')
        li.className = 'estilo gente'
        const forma = uno(d.botones, ['rectos', 'pildora']), textura = uno(d.textura, ['degradado', 'piedra', 'madera', 'tierra', 'ladrillos'])
        const letra = uno(d.letra, ['pixel', 'bloques', 'clasica', 'impacto', 'redonda', 'divertida', 'manuscrita'])
        for(const c of [forma && `g-${forma}`, textura && `g-${textura}`, letra && `gl-${letra}`]) if(c) li.classList.add(c)
        li.style.setProperty('--g-color', hex(d.color, '#ffcd64'))
        li.style.setProperty('--g-color2', hex(d.color2, '#ff6a3d'))
        li.style.setProperty('--g-fondo', hex(d.fondo, '#15151b'))
        li.style.setProperty('--g-texto', hex(d.texto, '#f2f2f4'))
        const nombre = document.createElement('b'), jugar = document.createElement('span'), menu = document.createElement('span'), pie = document.createElement('span')
        nombre.textContent = String(d.nombre || 'Mi launcher').slice(0, 24)
        jugar.textContent = 'JUGAR'
        menu.className = 'm'
        for(const t of ['Instancias', 'Ajustes']) menu.append(Object.assign(document.createElement('i'), { textContent: t }))
        pie.className = 'pie'
        pie.textContent = etiqueta
        li.append(nombre, jugar, menu, pie)
        return li
    }
    // La cinta acompaña al bajar, hasta que la persona la mueve por su cuenta.
    const caja = cinta.parentElement
    let manual = false
    for(const tipo of ['pointerdown', 'touchstart', 'keydown', 'wheel']) caja.addEventListener(tipo, ev => {
        if(tipo !== 'wheel' || ev.deltaX || ev.shiftKey) manual = true
    }, { passive: true })
    addEventListener('scroll', () => {
        if(!manual) caja.scrollLeft = Math.max(0, innerHeight - caja.getBoundingClientRect().bottom) * 1.1
    }, { passive: true })

    let propio = null
    try { propio = JSON.parse(localStorage.getItem('diseno74')) } catch(e){ /* sin diseño guardado */ }
    if(propio) cinta.prepend(tarjeta(propio, 'Tu diseño'))
    const { supabaseUrl, supabaseKey } = window.CONFIG
    fetch(`${supabaseUrl}/rest/v1/rpc/galeria`, { method: 'POST', headers: { apikey: supabaseKey, 'Content-Type': 'application/json' }, body: '{}' })
        .then(r => r.ok ? r.json() : [])
        .then(lista => { for(const d of Array.isArray(lista) ? lista.slice(0, 12) : []) cinta.append(tarjeta(d, 'Diseño de la gente')) })
        .catch(() => {})
    for(const enlace of document.querySelectorAll('[data-abrir]')){
        enlace.addEventListener('click', ev => {
            if(ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return
            ev.preventDefault()
            if(copia) return
            window.scrollTo({ top: 0, behavior: 'instant' })
            const r = demo.getBoundingClientRect()
            // Se anima una copia fija: así puede salir de la portada y cubrir todo.
            copia = demo.cloneNode(true)
            copia.removeAttribute('id')
            copia.classList.add('expandida')
            document.body.append(copia)
            demo.style.visibility = 'hidden'
            document.body.classList.add('abriendo')
            const animacion = copia.animate([
                { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: '14px' },
                { left: '0px', top: '0px', width: `${document.documentElement.clientWidth}px`, height: `${window.innerHeight}px`, borderRadius: '0px' }
            ], { duration: 800, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' })
            animacion.onfinish = () => location.assign('disenar.html#abrir')
        })
    }
    // Al volver con "Atrás" la portada tiene que estar como antes.
    window.addEventListener('pageshow', ev => {
        if(ev.persisted) mostrarDiseno()
        copia?.remove()
        copia = null
        demo.style.visibility = ''
        document.body.classList.remove('abriendo')
    })
})()
