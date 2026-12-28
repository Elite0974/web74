'use strict'
// La ventana de muestra viene desde el fondo hacia adelante antes de abrir el diseñador.
;(() => {
    const demo = document.getElementById('demo')
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)')
    for(const enlace of document.querySelectorAll('[data-abrir]')){
        enlace.addEventListener('click', ev => {
            // Si el navegador sabe unir las dos páginas, lo hace él: solo hay que tener la ventana a la vista.
            if('onpagereveal' in window){
                window.scrollTo({ top: 0, behavior: 'instant' })
                return
            }
            if(quieto.matches || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return
            ev.preventDefault()
            if(document.body.classList.contains('abriendo')) return
            // Distancia desde la ventana hasta el centro de la pantalla.
            window.scrollTo(0, 0)
            const r = demo.getBoundingClientRect()
            const escala = Math.min(window.innerWidth / r.width, window.innerHeight / r.height) * .92
            demo.style.setProperty('--dx', `${window.innerWidth / 2 - (r.left + r.width / 2)}px`)
            demo.style.setProperty('--dy', `${window.innerHeight / 2 - (r.top + r.height / 2)}px`)
            demo.style.setProperty('--escala', escala)
            document.body.classList.add('abriendo')
            setTimeout(() => location.assign('disenar.html#abrir'), 650)
        })
    }
    // Al volver con "Atrás" la página no tiene que quedar a mitad de la animación.
    window.addEventListener('pageshow', () => document.body.classList.remove('abriendo'))
})()
