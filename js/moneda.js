'use strict'
// Muestra pesos en Argentina y dólares en el resto. Es solo lo que se VE:
// lo que se cobra lo calcula el servidor (supabase/pagos.sql).
window.Moneda = (() => {
    const PRECIOS = { ARS: { launcher: 15000, instancia: 5000, web: 20000 }, USD: { launcher: 10, instancia: 5, web: 13 } }
    const zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    const enArgentina = /^America\/(Argentina\/|Buenos_Aires|Cordoba|Catamarca|Jujuy|Mendoza)/.test(zona)
    let guardada = null
    try { guardada = localStorage.getItem('moneda74') } catch(e){ /* sin almacenamiento */ }
    let actual = PRECIOS[guardada] ? guardada : (enArgentina ? 'ARS' : 'USD')
    const oyentes = []

    const formato = n => actual === 'ARS' ? `$ ${n.toLocaleString('es-AR')} ARS` : `US$ ${n}`

    function pintar(){
        document.querySelectorAll('[data-precio]').forEach(el => { el.textContent = formato(PRECIOS[actual][el.dataset.precio]) })
        document.querySelectorAll('[data-moneda]').forEach(b => b.classList.toggle('activa', b.dataset.moneda === actual))
        oyentes.forEach(f => f())
    }
    document.querySelectorAll('[data-moneda]').forEach(b => {
        b.onclick = () => {
            actual = b.dataset.moneda
            try { localStorage.setItem('moneda74', actual) } catch(e){ /* sin almacenamiento */ }
            pintar()
        }
    })
    pintar()

    return {
        formato,
        precio: cosa => PRECIOS[actual][cosa],
        codigo: () => actual,
        alCambiar: f => oyentes.push(f)
    }
})()
