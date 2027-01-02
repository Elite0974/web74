'use strict'
// Las tarjetas de la cinta: la misma pantalla se dibuja chica en la tarjeta y grande en la simulación.
;(() => {
    const cinta = document.getElementById('cintaLista')

    const el = (tag, clase = '', texto = '') => {
        const n = document.createElement(tag)
        if(clase) n.className = clase
        if(texto) n.textContent = texto
        return n
    }
    const boton = (clase, texto, alTocar) => {
        const b = el('button', clase, texto)
        b.type = 'button'
        b.onclick = alTocar
        return b
    }

    /* diseno: «estudio» (cartel al centro y barra abajo, como PST), «bloque» (como Elite) o «lateral». */
    const TEMAS = [
        { id: 'pst', nombre: 'PST Studios', pie: 'Hecho para PST Studios', diseno: 'foto', fondo: 'img/pst.jpg', acento: '#f4d21f', instancias: ['Papita Peru Game', 'Evento de prueba', 'Survival PST'], real: true },
        { id: 'elite', nombre: 'Elite Launcher', pie: 'Elite Launcher', diseno: 'bloque', marca: ['Elite', 'launcher'], fondo: 'img/sim-elite.jpg', acento: '#ffffff', bloque: 'piedra', instancias: ['Evento 1', 'Evento 2', 'Test'], mini: 'img/elite.jpg', directo: 'Elite0974', real: true },
        { id: 'mango', nombre: 'Mango Launcher', pie: 'Para el Team Mango', mini: 'img/mango.jpg', descarga: 'https://github.com/Elite0974/mango-launcher/releases/latest/download/Mango-Launcher-setup-1.0.0.exe' },
        { id: 'nether', nombre: 'NTH Studios', diseno: 'estudio', marca: ['NTH', 'STUDIOS'], fondo: 'img/ej-nether.jpg', acento: '#ff8a3d', usuario: 'Alex', instancias: ['Infierno SMP', 'Carrera de lava', 'Pruebas'] },
        { id: 'aldea', nombre: 'La Aldea', diseno: 'lateral', marca: ['La Aldea', 'survival en comunidad'], fondo: 'img/ej-aldea.jpg', acento: '#ffcb6b', usuario: 'Juli', instancias: ['Temporada 3', 'Mundo creativo', 'Granjas'] },
        { id: 'hielo', nombre: 'IceCraft', diseno: 'estudio', marca: ['ICE', 'CRAFT'], fondo: 'img/ej-hielo.jpg', acento: '#7fdcff', usuario: 'Nico', instancias: ['Liga Polar', 'Spleef', 'Pruebas'] },
        { id: 'skyblock', nombre: 'SkyBlock', diseno: 'bloque', marca: ['SkyBlock', 'entre las nubes'], fondo: 'img/ej-skyblock.jpg', acento: '#ffffff', bloque: 'tierra', instancias: ['Isla clásica', 'Isla difícil', 'Cooperativo'] },
        { id: 'selva', nombre: 'SLV Games', diseno: 'estudio', marca: ['SLV', 'GAMES'], fondo: 'img/ej-selva.jpg', acento: '#9ae85f', usuario: 'Cami', instancias: ['La Jungla', 'Supervivientes', 'Pruebas'] },
        { id: 'mazmorra', nombre: 'La Mazmorra', diseno: 'lateral', marca: ['La Mazmorra', 'RPG por capítulos'], fondo: 'img/ej-mazmorra.jpg', acento: '#ffa552', usuario: 'Teo', instancias: ['Capítulo 1', 'Capítulo 2', 'Arena'] },
        { id: 'end', nombre: 'END Eventos', diseno: 'estudio', marca: ['END', 'EVENTOS'], fondo: 'img/ej-end.jpg', acento: '#d9a8ff', usuario: 'Sofi', instancias: ['Dragón Cup', 'Caza del tesoro', 'Lobby'] },
        { id: 'neon', nombre: 'Neón PvP', diseno: 'lateral', marca: ['NEÓN', 'torneos PvP'], fondo: 'img/ej-neon.jpg', acento: '#ff5fcf', usuario: 'Mika', instancias: ['Duelos', 'Torneo del sábado', 'Práctica'] }
    ]

    /** Dibuja la pantalla principal. Sin «sim», es una foto quieta para la tarjeta. */
    function pantalla(t, sim){
        const p = el('div', `lz lz-${t.diseno} lz-${t.id}`)
        p.style.setProperty('--a', t.acento)
        const fondo = el('img', 'lz-fondo')
        fondo.src = t.fondo
        fondo.alt = ''
        fondo.loading = 'lazy'
        p.append(fondo)
        const control = (clase, texto, etiqueta, accion) => {
            if(!sim) return el('span', clase, texto)
            const b = boton(clase, texto, accion)
            if(etiqueta) b.setAttribute('aria-label', etiqueta)
            return b
        }

        // PST es una foto del launcher real: solo se le ponen zonas tocables encima.
        if(t.diseno === 'foto'){
            if(sim) p.append(
                control('zona z-jugar', '', 'Jugar', () => sim.jugar()),
                control('zona z-instancia', '', 'Elegir instancia', () => sim.instancias()),
                control('zona z-ajustes', '', 'Ajustes', () => sim.ajustes()),
                control('zona z-cuenta', '', 'Cuenta', () => sim.cuenta()),
                control('zona z-x', '', 'X', () => sim.aviso('En el launcher real abre su cuenta de X.')),
                control('zona z-discord', '', 'Discord', () => sim.discord()))
            return p
        }

        const marca = el('div', 'lz-marca')
        marca.append(el('b', '', t.marca[0]), el('small', '', t.marca[1]))
        const elegida = el('span', 'lz-elegida', `• ${t.instancias[0]}`)

        if(t.diseno === 'bloque'){
            const jugar = control(`lz-cubo cubo-${t.bloque}`, '', 'Jugar', () => sim.picar(jugar))
            const centro = el('div', 'lz-centro')
            centro.append(jugar, el('span', 'lz-ayuda', 'Picá para jugar'),
                control('lz-instancias', 'Instancias', '', () => sim.instancias()), elegida)
            p.append(marca, centro,
                control('lz-engranaje', '⚙', 'Ajustes', () => sim.ajustes()),
                control('lz-salir', 'Salir', '', () => sim.aviso('Acá el launcher se cierra.')))
            const lateral = el('div', 'lz-paneles')
            for(const titulo of ['Anuncios', 'General']){
                const c = control('lz-canal', '', `Canal ${titulo}`, () => sim.discord(titulo))
                c.append(el('b', '', titulo), el('i'), el('i'), el('i'))
                lateral.append(c)
            }
            p.append(lateral)
            if(t.directo){
                const k = control('lz-directo', '', 'Canal de Kick', () => sim.aviso('En el launcher real abre el canal de Kick y avisa cuando está en directo.'))
                k.append(el('b', '', t.directo), el('small', '', 'Offline'))
                p.append(k)
            }
            return p
        }

        const usuario = control('lz-usuario', '', 'Cuenta', () => sim.cuenta())
        usuario.append(el('span', '', t.usuario), el('i'))
        const jugar = control('lz-jugar', 'JUGAR', '', () => sim.jugar())
        const lugar = control('lz-lugar', '', 'Elegir instancia', () => sim.instancias())
        lugar.append(elegida)
        const iconos = el('div', 'lz-iconos')
        iconos.append(control('', '⚙', 'Ajustes', () => sim.ajustes()), control('', 'Discord', '', () => sim.discord()))
        const barra = el('div', 'lz-barra')
        barra.append(jugar, lugar)
        p.append(marca, usuario, iconos, barra)
        return p
    }

    const tarjetas = TEMAS.map(t => {
        const li = el('li', 'estilo demo')
        // Mango no tiene simulación: la tarjeta descarga el launcher.
        if(t.descarga){
            const bajar = el('a', 'estilo-abrir')
            bajar.href = t.descarga
            bajar.setAttribute('aria-label', `Descargar ${t.nombre} para Windows`)
            bajar.append(el('span', 'estilo-probar', 'Descargar'))
            li.classList.add('bajada-directa')
            li.append(Object.assign(el('img', 'lz-mini'), { src: t.mini, alt: '', loading: 'lazy' }), el('span', 'pie', t.pie), bajar)
            return li
        }
        const abrir = boton('estilo-abrir', '', () => abrirSimulacion(t))
        abrir.setAttribute('aria-label', `Probar la simulación de ${t.nombre}`)
        abrir.append(el('span', 'estilo-probar', 'Probar'))
        // Los launchers reales muestran en la tarjeta su captura original; la simulación aparece al tocarlos.
        li.append(t.mini ? Object.assign(el('img', 'lz-mini'), { src: t.mini, alt: '', loading: 'lazy' }) : pantalla(t, null), el('span', 'pie', t.pie || `Ejemplo: ${t.nombre}`), abrir)
        return li
    })
    cinta.replaceChildren(...tarjetas)

    /* ---------- Simulación ---------- */
    const ventana = el('dialog', 'simulador')
    const titulo = el('h2')
    const nota = el('p', 'sim-nota')
    const marco = el('div', 'sim-marco')
    const cabeza = el('div', 'sim-cabeza')
    cabeza.append(titulo, boton('sim-cerrar', 'Cerrar', () => ventana.close()))
    ventana.setAttribute('aria-label', 'Simulación de launcher')
    ventana.append(cabeza, marco, nota)
    document.body.append(ventana)

    let relojes = []
    const luego = (ms, f) => relojes.push(setTimeout(f, ms))
    const limpiar = () => { relojes.forEach(clearTimeout); relojes = [] }
    // El aviso de cierre llega tarde: si ya se abrió otra simulación, no hay que tocarla.
    ventana.addEventListener('close', () => { if(!ventana.open){ limpiar(); marco.replaceChildren() } })

    function abrirSimulacion(t){
        limpiar()
        let elegida = t.instancias[0]
        titulo.textContent = t.nombre
        nota.textContent = t.real
            ? 'Esto es una simulación en la web: no es el launcher original. El real puede verse y funcionar distinto, y no se descarga ni se abre ningún juego.'
            : 'Diseño de ejemplo, no es un launcher real. Es una simulación: no se descarga ni se abre ningún juego.'

        const avisoCaja = el('p', 'sim-aviso')
        avisoCaja.setAttribute('role', 'status')
        const cerrarPanel = () => marco.querySelector('.sim-panel')?.remove()
        /** Ventanita interna de la simulación. */
        function panel(nombre, ...hijos){
            cerrarPanel()
            const c = el('div', 'sim-panel')
            const h = el('h3', '', nombre)
            const listo = boton('sim-listo', 'Listo', cerrarPanel)
            c.append(h, ...hijos, listo)
            marco.append(c)
            listo.focus()
        }
        function opcion(texto, marcada, alCambiar){
            const l = el('label', 'sim-opcion')
            const i = el('input')
            i.type = 'checkbox'
            i.checked = marcada
            i.onchange = () => alCambiar?.(i.checked)
            l.append(i, ` ${texto}`)
            return l
        }

        const sim = {
            aviso(texto){
                avisoCaja.textContent = texto
                avisoCaja.classList.add('ver')
                luego(3200, () => avisoCaja.classList.remove('ver'))
            },
            instancias(){
                panel('Instancias', ...t.instancias.map(n => {
                    const b = boton('sim-item', n, () => {
                        elegida = n
                        const etiqueta = marco.querySelector('.lz-elegida')
                        if(etiqueta) etiqueta.textContent = `• ${n}`
                        cerrarPanel()
                        sim.aviso(`Elegiste «${n}».`)
                    })
                    b.setAttribute('aria-pressed', n === elegida)
                    return b
                }))
            },
            ajustes(){
                const rango = el('input')
                rango.type = 'range'
                rango.min = 30
                rango.max = 110
                rango.value = 70
                const fov = el('label', 'sim-opcion', 'Campo de visión (POV): ')
                const valor = el('output', '', rango.value)
                rango.oninput = () => { valor.textContent = rango.value }
                fov.append(valor, rango)
                panel('Ajustes del juego', fov,
                    opcion('Animaciones del launcher', true, si => marco.classList.toggle('quieto', !si)),
                    opcion('Ocultar el launcher al jugar', true),
                    opcion('Pantalla completa', false))
            },
            cuenta(){
                panel('Cuenta', el('p', '', `Sesión de ejemplo: ${t.usuario || 'Jugador'}`),
                    boton('sim-item', 'Entrar con Microsoft', () => sim.aviso('En la simulación no se inicia sesión en ningún lado.')),
                    boton('sim-item', 'Jugar sin premium', () => sim.aviso('En la simulación no se inicia sesión en ningún lado.')))
            },
            discord(canal){
                const ejemplos = canal === 'Anuncios'
                    ? [['Equipo', 'El sábado abre el evento nuevo.'], ['Equipo', 'Ya está la actualización de la instancia.']]
                    : [['Jugador 1', '¿Quién entra hoy?'], ['Jugador 2', 'Yo, en un rato.'], ['Jugador 3', 'Guarden lugar.']]
                panel(canal ? `Discord: ${canal}` : 'Discord', ...ejemplos.map(([quien, que]) => {
                    const m = el('p', 'sim-mensaje')
                    m.append(el('b', '', quien), ` ${que}`)
                    return m
                }), el('p', 'sim-chico', 'Mensajes inventados para el ejemplo.'))
            },
            picar(cubo){
                if(cubo.classList.contains('rompiendo')) return
                cerrarPanel()
                cubo.classList.add('rompiendo')
                luego(1100, () => { cubo.classList.add('roto'); sim.jugar() })
            },
            jugar(){
                if(marco.querySelector('.sim-carga')) return
                cerrarPanel()
                const carga = el('div', `sim-carga${t.diseno === 'bloque' ? ' portal' : ''}`)
                const texto = el('p', '', `Preparando ${elegida}…`)
                const barra = el('progress')
                barra.max = 100
                barra.value = 0
                carga.append(texto, barra)
                marco.append(carga)
                const pasos = [[20, 'Descargando archivos…'], [46, 'Revisando mods…'], [72, 'Cargando el mundo…'], [100, '¡Listo!']]
                pasos.forEach(([v, s], i) => luego(700 * (i + 1), () => { barra.value = v; texto.textContent = s }))
                luego(700 * pasos.length + 500, () => {
                    barra.remove()
                    texto.textContent = 'Acá se abriría el juego. Esto es solo una simulación.'
                    const volver = boton('sim-listo', 'Volver al launcher', dibujar)
                    carga.append(volver)
                    volver.focus()
                })
            }
        }
        function dibujar(){
            limpiar()
            marco.classList.remove('quieto')
            marco.replaceChildren(pantalla(t, sim), avisoCaja)
            avisoCaja.classList.remove('ver')
            const etiqueta = marco.querySelector('.lz-elegida')
            if(etiqueta) etiqueta.textContent = `• ${elegida}`
        }
        dibujar()
        ventana.showModal()
    }
})()
