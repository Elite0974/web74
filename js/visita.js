'use strict'
// Suma una visita por pestaña. No envía ningún dato de la persona.
;(() => {
    const { supabaseUrl, supabaseKey } = window.CONFIG
    if(!supabaseUrl || location.hostname !== 'web74.vercel.app' || sessionStorage.getItem('visita74')) return
    sessionStorage.setItem('visita74', '1')
    fetch(`${supabaseUrl}/rest/v1/rpc/contar_visita`, { method: 'POST', headers: { apikey: supabaseKey, 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {})
})()
