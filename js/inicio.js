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
