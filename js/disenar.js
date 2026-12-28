'use strict'
const $ = id => document.getElementById(id)
const CAMPOS = ['nombre', 'color', 'fondo', 'texto', 'botones', 'menu', 'comentario']

function sesion(){
    try {
        const s = JSON.parse(sessionStorage.getItem('sesion74'))
        return s && Date.now() < s.vence ? s : null
    } catch(e){ return null }
}

function avisar(texto, error = false){
    $('aviso').textContent = texto
    $('aviso').classList.toggle('error', error)
    $('aviso').hidden = !texto
}

function pintar(){
    const v = $('vista')
    for(const c of ['color', 'fondo', 'texto']) v.style.setProperty(`--v-${c}`, $(c).value)
    v.className = `vista botones-${$('botones').value} menu-${$('menu').value}`
    $('vistaNombre').textContent = $('nombre').value.trim() || 'Mi launcher'
    localStorage.setItem('diseno74', JSON.stringify(Object.fromEntries(CAMPOS.map(c => [c, $(c).value]))))
}

try {
    const borrador = JSON.parse(localStorage.getItem('diseno74')) || {}
    for(const c of CAMPOS) if(typeof borrador[c] === 'string') $(c).value = borrador[c]
    for(const c of ['botones', 'menu']) if(!$(c).value) $(c).selectedIndex = 0
} catch(e){ localStorage.removeItem('diseno74') }
for(const c of CAMPOS) $(c).addEventListener('input', pintar)
$('sinSesion').hidden = !!sesion()
pintar()

$('guardar').onclick = async () => {
    const s = sesion()
    if($('nombre').value.trim().length < 2) return avisar('Ponele un nombre de al menos 2 letras.', true)
    if(!s){ $('sinSesion').hidden = false; return avisar('Iniciá sesión para enviar tu diseño.', true) }
    $('guardar').disabled = true
    try {
        const { supabaseUrl, supabaseKey } = window.CONFIG
        const res = await fetch(`${supabaseUrl}/rest/v1/rpc/guardar_diseno`, {
            method: 'POST',
            headers: { apikey: supabaseKey, Authorization: `Bearer ${s.access}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(Object.fromEntries(CAMPOS.map(c => [`p_${c}`, $(c).value])))
        })
        if(!res.ok) throw new Error(`Error ${res.status}`)
        avisar('¡Diseño enviado! Si querés cambiarlo, volvé a enviarlo y se reemplaza.')
    } catch(e){
        avisar(`No se pudo enviar (${e.message}). Probá de nuevo más tarde.`, true)
    } finally { $('guardar').disabled = false }
}
