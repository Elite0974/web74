'use strict'
// Lo que escribe una persona se muestra con textContent, y todo diseño cargado pasa por limpiar().
const $ = id => document.getElementById(id)
const { supabaseUrl: URL_BASE, supabaseKey: CLAVE } = window.CONFIG
const PANTALLAS = { inicio: 'Inicio', instancias: 'Instancias', ajustes: 'Ajustes', cuenta: 'Cuenta', noticias: 'Noticias' }

/** nombre visible, tipo, texto, x %, y %, tamaño, adónde lleva al probar */
const e = (nombre, tipo, texto, x, y, t = 2, ir = '') => ({ nombre, tipo, texto, x, y, t, ir })
const volver = () => e('Botón volver', 'boton', 'Volver', 4, 94, 1, 'inicio')
const titulo = texto => e('Título', 'titulo', texto, 50, 5, 1)
const ELEMENTOS = {
    inicio: {
        logo: e('Logo', 'logo', '', 50, 14),
        titulo: e('Nombre', 'titulo', '', 50, 48),
        jugar: e('Botón jugar', 'principal', 'JUGAR', 50, 68, 3),
        servidor: e('Instancia elegida', 'boton', '• Evento 1', 50, 80, 1, 'instancias'),
        instancias: e('Botón instancias', 'boton', 'Instancias', 18, 94, 2, 'instancias'),
        ajustes: e('Botón ajustes', 'boton', 'Ajustes', 39, 94, 2, 'ajustes'),
        cuenta: e('Botón cuenta', 'boton', 'Cuenta', 57, 94, 2, 'cuenta'),
        noticias: e('Botón noticias', 'boton', 'Noticias', 76, 94, 2, 'noticias'),
        discord: e('Botón Discord', 'boton', 'Discord', 96, 5, 1),
        salir: e('Botón salir', 'boton', 'Salir', 4, 5, 1)
    },
    instancias: { titulo: titulo('Instancias'), lista: e('Lista de instancias', 'panel', '', 50, 45), volver: volver() },
    ajustes: { titulo: titulo('Ajustes'), lista: e('Opciones', 'panel', '', 50, 45), volver: volver() },
    cuenta: { titulo: titulo('Tu cuenta'), lista: e('Datos de la cuenta', 'panel', '', 50, 45), agregar: e('Botón agregar cuenta', 'boton', 'Agregar cuenta', 50, 80), volver: volver() },
    noticias: { titulo: titulo('Noticias'), lista: e('Texto de noticias', 'panel', '', 50, 45), volver: volver() }
}
const BASICAS = ['instancias', 'ajustes', 'cuenta', 'noticias']
const PROPIAS = ['p1', 'p2', 'p3', 'p4']
PROPIAS.forEach((p, i) => {
    ELEMENTOS[p] = { titulo: titulo(''), lista: e('Contenido', 'panel', '', 50, 45), volver: volver() }
    ELEMENTOS.inicio[`ir_${p}`] = e('Botón de la pestaña', 'boton', '', 96, 22 + i * 13, 2, p)
})
const MAX_TOTAL_FORMAS = 40

const FILAS = {
    instancias: [['Evento 1', 'Jugar'], ['Evento 2', 'Jugar'], ['Test', 'Jugar']],
    ajustes: [['Memoria RAM', '4 GB'], ['Resolución', '1280 × 720'], ['Java', 'Automático'], ['Mods', 'Activados']],
    cuenta: [['Jugador', 'Steve'], ['Tipo', 'Premium'], ['Skin', 'Cambiar']],
    noticias: [['Evento el sábado', 'Nuevo'], ['Mods actualizados', 'Ayer']]
}
const ACOMODOS = {
    abajo: { instancias: [18, 94], ajustes: [39, 94], cuenta: [57, 94], noticias: [76, 94], jugar: [50, 68] },
    izquierda: { instancias: [4, 38], ajustes: [4, 50], cuenta: [4, 62], noticias: [4, 74], jugar: [92, 92] },
    centro: { instancias: [50, 79], ajustes: [34, 92], cuenta: [50, 92], noticias: [66, 92], jugar: [50, 66] }
}
ACOMODOS.centro.servidor = [50, 57]
const LISTAS = { botones: ['redondeados', 'rectos', 'pildora'], menu: ['abajo', 'izquierda', 'centro'], letra: ['moderna', 'bloques', 'clasica'],
    textura: ['lisa', 'piedra', 'madera', 'vidrio', 'borde', 'imagen'], tipoFondo: ['color', 'degradado', 'ladrillos', 'tierra', 'piedra', 'madera', 'cuadricula', 'imagen', 'video'] }
const BASE = { nombre: '', color: '#ffcd64', fondo: '#15151b', texto: '#f2f2f4', botones: 'redondeados', menu: 'abajo', comentario: '',
    letra: 'moderna', textura: 'lisa', tipoFondo: 'color', sonido: true, musica: false, ocultarAlJugar: true }
const ARCHIVOS = { fondo: 'archivoFondo', boton: 'archivoBoton', logo: 'archivoLogo', video: 'archivoVideo' }

let diseno, pantalla = 'inicio', elegido = null, probando = false, ajeno = false
const blobs = {}, urls = {}

const FORMAS = { rectangulo: 'Rectángulo', redondeado: 'Redondeado', circulo: 'Círculo', triangulo: 'Triángulo', rombo: 'Rombo', linea: 'Línea' }
const MAX_FORMAS = 10

const nombrePantalla = p => PANTALLAS[p] ?? (diseno.nombres[p] || 'Pestaña')
const activa = p => p === 'inicio' || diseno.activas.includes(p)
/** Un botón de Inicio que lleva a una pestaña quitada no se muestra. */
const disponible = id => { const ir = ELEMENTOS[pantalla][id].ir; return !ir || activa(ir) }

/** Acepta solo valores conocidos: un diseño guardado nunca puede meter nada raro en la página. */
function limpiar(origen = {}){
    const d = { pantallas: {}, archivos: {} }
    for(const [c, v] of Object.entries(BASE)) d[c] = typeof origen[c] === typeof v ? origen[c] : v
    for(const c of ['color', 'fondo', 'texto']) if(!/^#[0-9a-f]{6}$/.test(d[c])) d[c] = BASE[c]
    for(const [c, l] of Object.entries(LISTAS)) if(!l.includes(d[c])) d[c] = BASE[c]
    d.nombre = d.nombre.slice(0, 24)
    d.comentario = d.comentario.slice(0, 500)
    const n = (v, min, max, def) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def
    for(const [p, elementos] of Object.entries(ELEMENTOS)){
        d.pantallas[p] = {}
        for(const [id, base] of Object.entries(elementos)){
            const g = origen.pantallas?.[p]?.[id] ?? {}
            d.pantallas[p][id] = { x: n(g.x, 0, 100, base.x), y: n(g.y, 0, 100, base.y), t: [1, 2, 3].includes(g.t) ? g.t : base.t,
                r: n(g.r, 0, 359, 0), v: g.v !== false, texto: typeof g.texto === 'string' ? g.texto.slice(0, 20) : base.texto }
        }
    }
    d.activas = Array.isArray(origen.activas) ? [...BASICAS, ...PROPIAS].filter(p => origen.activas.includes(p)) : [...BASICAS]
    d.nombres = {}
    d.contenido = {}
    for(const [i, p] of PROPIAS.entries()){
        d.nombres[p] = typeof origen.nombres?.[p] === 'string' ? origen.nombres[p].slice(0, 16) : `Pestaña ${i + 1}`
        d.contenido[p] = typeof origen.contenido?.[p] === 'string' ? origen.contenido[p].slice(0, 120) : ''
    }
    let restantes = MAX_TOTAL_FORMAS
    d.formas = {}
    for(const p of Object.keys(ELEMENTOS)){
        const lista = Array.isArray(origen.formas?.[p]) ? origen.formas[p].slice(0, MAX_FORMAS) : []
        const validas = lista.filter(f => Object.hasOwn(FORMAS, f?.f)).slice(0, restantes)
        restantes -= validas.length
        d.formas[p] = validas.map(f => {
            const w = n(f.w, 2, 100, 20), h = n(f.h, 1, 100, 20)
            return { f: f.f, w, h, x: n(f.x, 0, 100 - w, 0), y: n(f.y, 0, 100 - h, 0),
                c: /^#[0-9a-f]{6}$/.test(f.c) ? f.c : d.color, o: n(f.o, 10, 100, 80), frente: f.frente === true, r: n(f.r, 0, 359, 0) }
        })
    }
    for(const a of Object.keys(ARCHIVOS)) d.archivos[a] = origen.archivos?.[a] === true
    return d
}

function avisar(texto, error = false){
    $('aviso').textContent = texto
    $('aviso').classList.toggle('error', error)
    $('aviso').hidden = !texto
}

function guardarBorrador(){
    if(!ajeno) localStorage.setItem('diseno74', JSON.stringify(diseno))
}

function crear(tipo, clase, texto){
    const n = document.createElement(tipo)
    if(clase) n.className = clase
    if(texto !== undefined) n.textContent = texto
    return n
}

function nodo(id){
    const base = ELEMENTOS[pantalla][id], g = diseno.pantallas[pantalla][id]
    let n
    if(base.tipo === 'logo'){
        n = crear('img', 'logo-vista')
        n.src = urls.logo || 'img/logo.png'
        n.alt = 'Logo'
        n.draggable = false
    } else if(base.tipo === 'titulo'){
        n = crear('div', 'titulo-vista', g.texto || (PROPIAS.includes(pantalla) ? nombrePantalla(pantalla) : diseno.nombre || 'Mi launcher'))
    } else if(base.tipo === 'panel'){
        n = crear('div', 'panel-vista')
        if(PROPIAS.includes(pantalla)) n.append(crear('p', 'contenido', diseno.contenido[pantalla] || 'Acá va el contenido de tu pestaña.'))
        for(const [a, b] of FILAS[pantalla] ?? []){
            const fila = crear('span')
            fila.append(crear('b', '', a), crear('em', '', b))
            n.append(fila)
        }
    } else {
        n = crear('button', `boton-vista${base.tipo === 'principal' ? ' principal-vista' : ''}`, g.texto || base.texto || nombrePantalla(base.ir))
        n.type = 'button'
        if(diseno.textura === 'imagen' && urls.boton) n.style.backgroundImage = `url("${urls.boton}")`
    }
    n.classList.add('el', `t${g.t}`)
    if(elegido === id) n.classList.add('marcado')
    n.dataset.id = id
    ubicar(n, g)
    return n
}

const formaElegida = () => elegido?.startsWith('forma:') ? diseno.formas[pantalla][Number(elegido.slice(6))] : null

function medir(n, f){
    Object.assign(n.style, { left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}%`, height: `${f.h}%`, transform: `rotate(${f.r}deg)` })
}

function nodoForma(f, i){
    const n = crear('div', 'forma'), relleno = crear('div', `relleno ${f.f}`)
    n.dataset.id = `forma:${i}`
    relleno.style.backgroundColor = f.c
    relleno.style.opacity = f.o / 100
    n.append(relleno)
    medir(n, f)
    if(elegido === n.dataset.id){
        n.classList.add('marcado')
        if(!probando && !ajeno) n.append(crear('span', 'asa'))
    }
    return n
}

/** El punto de anclaje acompaña a la posición: así nada se sale de la pantalla. */
function ubicar(n, g){
    n.style.left = `${g.x}%`
    n.style.top = `${g.y}%`
    n.style.transform = `translate(${-g.x}%, ${-g.y}%) rotate(${g.r}deg)`
}

function pintar(){
    const v = $('vista')
    for(const c of ['color', 'fondo', 'texto']) v.style.setProperty(`--v-${c}`, diseno[c])
    const fondo = diseno.tipoFondo
    v.className = `vista forma-${diseno.botones} tex-${diseno.textura} letra-${diseno.letra} fondo-${fondo}${probando ? '' : ' editando'}`
    v.style.backgroundImage = fondo === 'imagen' && urls.fondo ? `url("${urls.fondo}")` : ''
    const video = $('vistaVideo')
    video.hidden = !(fondo === 'video' && urls.video)
    if(!video.hidden && video.src !== urls.video){ video.src = urls.video; video.play().catch(() => {}) }
    const formas = diseno.formas[pantalla].map((f, i) => [f.frente, nodoForma(f, i)])
    $('capa').replaceChildren(
        ...formas.filter(f => !f[0]).map(f => f[1]),
        ...Object.keys(ELEMENTOS[pantalla]).filter(id => disponible(id) && diseno.pantallas[pantalla][id].v).map(nodo),
        ...formas.filter(f => f[0]).map(f => f[1]))

    pintarPestanas()
    $('modoEditar').classList.toggle('activa', !probando)
    $('modoProbar').classList.toggle('activa', probando)

    const forma = formaElegida()
    const g = elegido && !forma && diseno.pantallas[pantalla][elegido]
    $('elemento').hidden = probando || ajeno
    $('opcionRotar').hidden = !(forma || g)
    if(forma || g) $('rotacion').value = (forma || g).r
    $('elegido').textContent = forma ? FORMAS[forma.f] : g ? ELEMENTOS[pantalla][elegido].nombre : 'ninguno'
    $('sinElegir').hidden = !!(g || forma)
    $('opcionesForma').hidden = !forma
    if(forma){
        $('colorForma').value = forma.c
        $('opacidad').value = forma.o
        $('alFrente').textContent = forma.frente ? 'Mandar atrás' : 'Traer al frente'
    }
    $('opcionesElemento').hidden = !g
    if(g){
        $('tamano').value = g.t
        const conTexto = ['boton', 'principal', 'titulo'].includes(ELEMENTOS[pantalla][elegido].tipo)
        $('rotulo').parentElement.hidden = !conTexto
        if(document.activeElement !== $('rotulo')) $('rotulo').value = g.texto
    }
    $('ocultos').replaceChildren(...Object.keys(ELEMENTOS[pantalla]).filter(id => disponible(id) && !diseno.pantallas[pantalla][id].v).map(id => {
        const b = crear('button', '', `Mostrar: ${ELEMENTOS[pantalla][id].nombre}`)
        b.type = 'button'
        b.onclick = () => { diseno.pantallas[pantalla][id].v = true; elegido = id; cambio() }
        return b
    }))
}

function cambio(){ pintar(); guardarBorrador() }
function irA(p){ pantalla = p; elegido = null; pintar() }

function pintarPestanas(){
    $('pantallas').replaceChildren(...['inicio', ...diseno.activas].map(p => {
        const b = crear('button', p === pantalla ? 'activa' : '', nombrePantalla(p))
        b.type = 'button'
        b.onclick = () => irA(p)
        return b
    }))
    $('gestion').hidden = probando || ajeno
    const boton = (texto, accion) => {
        const b = crear('button', '', texto)
        b.type = 'button'
        b.onclick = accion
        return b
    }
    const libre = PROPIAS.find(p => !activa(p))
    $('botonesPestanas').replaceChildren(
        ...(libre ? [boton('+ Nueva pestaña', () => {
            diseno.activas.push(libre)
            diseno.pantallas.inicio[`ir_${libre}`].v = true
            pantalla = libre
            elegido = null
            cambio()
        })] : []),
        ...(pantalla !== 'inicio' ? [boton(`Quitar «${nombrePantalla(pantalla)}»`, () => {
            diseno.activas = diseno.activas.filter(p => p !== pantalla)
            pantalla = 'inicio'
            elegido = null
            cambio()
        })] : []),
        ...BASICAS.filter(p => !activa(p)).map(p => boton(`Recuperar ${PANTALLAS[p]}`, () => {
            diseno.activas = [...BASICAS, ...PROPIAS].filter(x => x === p || diseno.activas.includes(x))
            irA(p)
            guardarBorrador()
        })))
    const propia = PROPIAS.includes(pantalla)
    $('datosPestana').hidden = !propia
    if(propia){
        if(document.activeElement !== $('nombrePestana')) $('nombrePestana').value = diseno.nombres[pantalla]
        if(document.activeElement !== $('contenidoPestana')) $('contenidoPestana').value = diseno.contenido[pantalla]
    }
}

function pitido(){
    const ctx = pitido.ctx || (pitido.ctx = new AudioContext())
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'triangle'; o.frequency.value = 520
    g.gain.setValueAtTime(.08, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .09)
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + .1)
}

function jugar(){
    if($('vista').querySelector('.progreso')) return
    const barra = crear('div', 'progreso'), relleno = crear('i')
    barra.append(relleno)
    $('vista').append(barra)
    requestAnimationFrame(() => requestAnimationFrame(() => { relleno.style.width = '100%' }))
    setTimeout(() => barra.remove(), 3000)
}

// Arrastrar (modo editar) o tocar (modo probar).
$('capa').addEventListener('pointerdown', ev => {
    const n = ev.target.closest('.el, .forma')
    if(!n){
        if(elegido && !probando){ elegido = null; pintar() }
        return
    }
    const id = n.dataset.id
    if(probando){
        const base = ELEMENTOS[pantalla][id]
        if(base.tipo !== 'boton' && base.tipo !== 'principal') return
        if(diseno.sonido) pitido()
        if(base.tipo === 'principal') jugar()
        else if(base.ir) irA(base.ir)
        return
    }
    ev.preventDefault()
    elegido = id
    if(ajeno) return
    if(id.startsWith('forma:')) return arrastrarForma(ev)
    for(const o of $('capa').children) o.classList.toggle('marcado', o === n)
    const g = diseno.pantallas[pantalla][id]
    const marco = $('capa').getBoundingClientRect()
    const desde = { x: g.x, y: g.y }
    const inicio = [ev.clientX, ev.clientY]
    const mover = m => {
        if(Math.hypot(m.clientX - inicio[0], m.clientY - inicio[1]) < 4) return
        const mover1 = (v, delta, libre) => libre > 0 ? Math.round(Math.min(100, Math.max(0, v + delta / libre * 100))) : v
        g.x = mover1(desde.x, m.clientX - inicio[0], marco.width - n.offsetWidth)
        g.y = mover1(desde.y, m.clientY - inicio[1], marco.height - n.offsetHeight)
        ubicar(n, g)
    }
    const soltar = () => {
        window.removeEventListener('pointermove', mover)
        window.removeEventListener('pointerup', soltar)
        window.removeEventListener('pointercancel', soltar)
        cambio()
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
})

/** Mueve la forma, o la estira si se agarró de la esquina. */
function arrastrarForma(ev){
    const estirar = ev.target.classList.contains('asa')
    const f = formaElegida()
    pintar()
    const n = $('capa').querySelector(`[data-id="${elegido}"]`)
    const marco = $('capa').getBoundingClientRect()
    const desde = { px: ev.clientX, py: ev.clientY, x: f.x, y: f.y, w: f.w, h: f.h }
    const limitar = (v, min, max) => Math.round(Math.min(max, Math.max(min, v)) * 10) / 10
    const mover = m => {
        const dx = (m.clientX - desde.px) / marco.width * 100, dy = (m.clientY - desde.py) / marco.height * 100
        if(estirar){
            // Se mide sobre los ejes de la forma, aunque esté rotada, dejando quieta la esquina opuesta.
            const a = f.r * Math.PI / 180, cos = Math.cos(a), sen = Math.sin(a)
            const px = m.clientX - desde.px, py = m.clientY - desde.py
            f.w = limitar(desde.w + (px * cos + py * sen) / marco.width * 100, 2, 100)
            f.h = limitar(desde.h + (py * cos - px * sen) / marco.height * 100, 1, 100)
            const dw = (f.w - desde.w) / 100 * marco.width, dh = (f.h - desde.h) / 100 * marco.height
            const cx = (desde.x + desde.w / 2) / 100 * marco.width + (dw * cos - dh * sen) / 2
            const cy = (desde.y + desde.h / 2) / 100 * marco.height + (dw * sen + dh * cos) / 2
            f.x = limitar(cx / marco.width * 100 - f.w / 2, 0, 100 - f.w)
            f.y = limitar(cy / marco.height * 100 - f.h / 2, 0, 100 - f.h)
        } else {
            f.x = limitar(desde.x + dx, 0, 100 - f.w)
            f.y = limitar(desde.y + dy, 0, 100 - f.h)
        }
        medir(n, f)
    }
    const soltar = () => {
        window.removeEventListener('pointermove', mover)
        window.removeEventListener('pointerup', soltar)
        window.removeEventListener('pointercancel', soltar)
        cambio()
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
}

for(const [tipo, nombre] of Object.entries(FORMAS)){
    const b = crear('button', '', `+ ${nombre}`)
    b.type = 'button'
    b.onclick = () => {
        const lista = diseno.formas[pantalla]
        if(lista.length >= MAX_FORMAS) return avisar(`Podés poner hasta ${MAX_FORMAS} formas por pantalla.`, true)
        if(Object.values(diseno.formas).flat().length >= MAX_TOTAL_FORMAS) return avisar(`Podés poner hasta ${MAX_TOTAL_FORMAS} formas en total.`, true)
        const w = tipo === 'linea' ? 40 : tipo === 'circulo' ? 18 : 24, h = tipo === 'linea' ? 1.5 : 32
        lista.push({ f: tipo, w, h, x: 8 + lista.length * 3, y: 20 + lista.length * 3, c: diseno.color, o: 80, frente: false, r: 0 })
        elegido = `forma:${lista.length - 1}`
        cambio()
    }
    $('agregarForma').append(b)
}
$('colorForma').oninput = () => { formaElegida().c = $('colorForma').value; cambio() }
$('opacidad').oninput = () => { formaElegida().o = Number($('opacidad').value); cambio() }
$('alFrente').onclick = () => { const f = formaElegida(); f.frente = !f.frente; cambio() }
$('borrarForma').onclick = () => { diseno.formas[pantalla].splice(Number(elegido.slice(6)), 1); elegido = null; cambio() }

$('rotacion').oninput = () => { (formaElegida() || diseno.pantallas[pantalla][elegido]).r = Number($('rotacion').value); cambio() }
$('nombrePestana').oninput = () => { diseno.nombres[pantalla] = $('nombrePestana').value; cambio() }
$('contenidoPestana').oninput = () => { diseno.contenido[pantalla] = $('contenidoPestana').value; cambio() }
$('modoEditar').onclick = () => { probando = false; pintar() }
$('modoProbar').onclick = () => { probando = true; elegido = null; pintar() }
$('tamano').onchange = () => { diseno.pantallas[pantalla][elegido].t = Number($('tamano').value); cambio() }
$('rotulo').oninput = () => { diseno.pantallas[pantalla][elegido].texto = $('rotulo').value; cambio() }
$('ocultar').onclick = () => { diseno.pantallas[pantalla][elegido].v = false; elegido = null; cambio() }
$('centrar').onclick = () => { diseno.pantallas[pantalla][elegido].x = 50; cambio() }

function llenarControles(){
    for(const c of Object.keys(BASE)){
        if(typeof BASE[c] === 'boolean') $(c).checked = diseno[c]
        else $(c).value = diseno[c]
    }
}
for(const c of Object.keys(BASE)){
    $(c).addEventListener('input', () => {
        diseno[c] = typeof BASE[c] === 'boolean' ? $(c).checked : $(c).value
        if(c === 'menu'){
            for(const [id, [x, y]] of Object.entries({ servidor: [50, 80], ...ACOMODOS[diseno.menu] })) Object.assign(diseno.pantallas.inicio[id], { x, y })
        }
        cambio()
    })
}

/** Las imágenes se vuelven a dibujar en WEBP; el video se usa tal cual, con límite de peso. */
async function preparar(tipo, archivo){
    if(tipo === 'video'){
        if(!['video/mp4', 'video/webm'].includes(archivo.type) || archivo.size > 20 * 1024 * 1024) throw new Error('El video tiene que ser MP4 o WEBM de hasta 20 MB.')
        return archivo
    }
    if(!['image/png', 'image/jpeg', 'image/webp'].includes(archivo.type) || archivo.size > 10 * 1024 * 1024) throw new Error('Elegí una imagen PNG, JPG o WEBP de hasta 10 MB.')
    let imagen
    try { imagen = await createImageBitmap(archivo) }
    catch(err){ throw new Error('Ese archivo no es una imagen válida.') }
    const maximo = { fondo: 1280, boton: 400, logo: 256 }[tipo]
    const escala = Math.min(1, maximo / Math.max(imagen.width, imagen.height))
    const lienzo = crear('canvas')
    lienzo.width = Math.round(imagen.width * escala)
    lienzo.height = Math.round(imagen.height * escala)
    lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    return new Promise(r => lienzo.toBlob(r, 'image/webp', 0.85))
}

function usarArchivo(tipo, blob){
    blobs[tipo] = blob
    if(urls[tipo]) URL.revokeObjectURL(urls[tipo])
    urls[tipo] = URL.createObjectURL(blob)
}

for(const [tipo, control] of Object.entries(ARCHIVOS)){
    $(control).onchange = async () => {
        const archivo = $(control).files[0]
        if(!archivo) return
        try {
            usarArchivo(tipo, await preparar(tipo, archivo))
            diseno.archivos[tipo] = true
            if(tipo === 'fondo' || tipo === 'video') diseno.tipoFondo = tipo === 'video' ? 'video' : 'imagen'
            if(tipo === 'boton') diseno.textura = 'imagen'
            llenarControles()
            avisar('')
            cambio()
        } catch(err){ $(control).value = ''; avisar(err.message, true) }
    }
}

async function sesion(){
    let s
    try { s = JSON.parse(sessionStorage.getItem('sesion74')) } catch(err){ return null }
    if(!s) return null
    if(Date.now() < s.vence) return s
    const res = await fetch(`${URL_BASE}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: CLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh }) })
    if(!res.ok){ sessionStorage.removeItem('sesion74'); return null }
    const d = await res.json()
    s = { access: d.access_token, refresh: d.refresh_token, vence: Date.now() + (d.expires_in - 60) * 1000, id: d.user.id }
    sessionStorage.setItem('sesion74', JSON.stringify(s))
    return s
}

async function pedir(s, ruta, opciones){
    const res = await fetch(URL_BASE + ruta, { ...opciones, headers: { apikey: CLAVE, Authorization: `Bearer ${s.access}`, ...opciones.headers } })
    if(!res.ok){
        const d = await res.json().catch(() => null)
        throw new Error(d?.message || `Error ${res.status}`)
    }
    return res
}
const rpc = (s, nombre, cuerpo) => pedir(s, `/rest/v1/rpc/${nombre}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })

/** Chat de la conversación propia, o de la de un cliente cuando lo abre el dueño. */
function abrirChat(cliente, titulo){
    Chat.montar($('chat'), { cliente, titulo, rpc: async (nombre, cuerpo) => {
        const s = await sesion()
        if(!s) throw new Error('Iniciá sesión de nuevo.')
        const res = await rpc(s, nombre, cuerpo)
        const texto = await res.text()
        return texto ? JSON.parse(texto) : null
    } })
}

$('guardar').onclick = async () => {
    if(diseno.nombre.trim().length < 2) return avisar('Ponele un nombre de al menos 2 letras (en General).', true)
    $('guardar').disabled = true
    try {
        const s = await sesion()
        if(!s){ $('sinSesion').hidden = false; throw new Error('Iniciá sesión para enviar tu diseño.') }
        avisar('Enviando…')
        for(const [tipo, blob] of Object.entries(blobs)){
            await pedir(s, `/storage/v1/object/disenos/${s.id}/${tipo}`, { method: 'POST', headers: { 'Content-Type': blob.type, 'x-upsert': 'true' }, body: blob })
        }
        const { activas, nombres, contenido, archivos, letra, textura, tipoFondo, sonido, musica, ocultarAlJugar } = diseno
        // Solo se marcan como enviados los archivos que se subieron ahora.
        const subidos = Object.fromEntries(Object.keys(archivos).map(a => [a, !!blobs[a]]))
        // Las pestañas quitadas no se envían.
        const enUso = o => Object.fromEntries(Object.entries(o).filter(([p]) => activa(p)))
        const pantallas = enUso(diseno.pantallas), formas = enUso(diseno.formas)
        await rpc(s, 'guardar_diseno', {
            p_nombre: diseno.nombre, p_color: diseno.color, p_fondo: diseno.fondo, p_texto: diseno.texto, p_botones: diseno.botones, p_menu: diseno.menu, p_comentario: diseno.comentario,
            p_datos: { pantallas, formas, activas, nombres, contenido, archivos: subidos, letra, textura, tipoFondo, sonido, musica, ocultarAlJugar }
        })
        avisar('¡Diseño enviado! Si lo cambiás, volvé a enviarlo y se reemplaza.')
    } catch(err){
        avisar(`No se pudo enviar: ${err.message}`, true)
    } finally { $('guardar').disabled = false }
}

$('empezar').onclick = () => {
    if(!confirm('¿Borrar lo que armaste y empezar de cero?')) return
    localStorage.removeItem('diseno74')
    location.reload()
}

/** El dueño abre el diseño de un cliente con ?ver=<id>. La base solo se lo entrega a él. */
async function verCliente(id){
    ajeno = true
    $('editor').hidden = true
    $('modoEditar').textContent = 'Ver'
    $('titulo').textContent = 'Diseño de un cliente'
    $('ayuda').textContent = 'Recorré las pantallas o apretá «Probar».'
    const s = await sesion()
    if(!s) return avisar('Iniciá sesión con tu cuenta de dueño y abrilo desde «Mi cuenta».', true)
    const panel = await (await rpc(s, 'panel_dueno', {})).json()
    const d = panel?.disenos.find(x => x.user_id === id)
    if(!d) return avisar('No se encontró ese diseño.', true)
    abrirChat(id, `Chat con ${d.cliente}`)
    diseno = limpiar({ ...d.datos, nombre: d.nombre, color: d.color, fondo: d.fondo, texto: d.texto, botones: d.botones, menu: d.menu, comentario: d.comentario })
    pintar()
    const resumen = $('datosCliente')
    resumen.hidden = false
    resumen.replaceChildren(crear('h3', '', `${d.nombre} — ${d.cliente}`), crear('p', '', d.correo),
        crear('p', 'nota', `Sonido: ${diseno.sonido ? 'sí' : 'no'} · Música: ${diseno.musica ? 'sí' : 'no'} · Ocultar al jugar: ${diseno.ocultarAlJugar ? 'sí' : 'no'}`),
        crear('p', '', diseno.comentario))
    for(const [tipo, hay] of Object.entries(diseno.archivos)){
        if(!hay) continue
        try {
            usarArchivo(tipo, await (await pedir(s, `/storage/v1/object/authenticated/disenos/${encodeURIComponent(id)}/${tipo}`, {})).blob())
            pintar()
        } catch(err){ avisar(`No se pudo cargar un archivo (${err.message}).`, true) }
    }
}

let borrador = {}
try { borrador = JSON.parse(localStorage.getItem('diseno74')) || {} } catch(err){ localStorage.removeItem('diseno74') }
diseno = limpiar(borrador)
// Los archivos no se conservan entre visitas.
for(const a of Object.keys(diseno.archivos)) diseno.archivos[a] = false

// Si se llegó con la animación de la portada, el diseñador entra desde el fondo.
if(location.hash === '#abrir'){
    // La animación la pidió quien tocó el botón.
    document.body.classList.add('llegando')
    history.replaceState(null, '', location.pathname + location.search)
}

const ver = new URLSearchParams(location.search).get('ver')
llenarControles()
pintar()
if(ver) verCliente(ver).catch(err => avisar(err.message, true))
else sesion().then(s => {
    $('sinSesion').hidden = !!s
    $('chatSinSesion').hidden = !!s
    if(s) abrirChat()
}).catch(() => {})
