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
const MAX_TOTAL_FORMAS = 30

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
const LISTAS = { menu: ['abajo', 'izquierda', 'centro'],
    botones: ['redondeados', 'rectos', 'pildora', 'bloque', 'hoja', 'cortados', 'octogono', 'hexagono', 'paralelogramo', 'flecha'],
    letra: ['moderna', 'pixel', 'bloques', 'clasica', 'impacto', 'divertida', 'redonda', 'manuscrita'],
    textura: ['lisa', 'degradado', 'piedra', 'madera', 'tierra', 'ladrillos', 'vidrio', 'borde', 'texto', 'letradeg', 'imagen'],
    animacion: ['hundir', 'rebote', 'brillo', 'pulso', 'girar', 'temblar', 'ninguna'],
    logoForma: ['redondeado', 'cuadrado', 'circulo', 'hexagono', 'escudo', 'rombo', 'estrella', 'entero'],
    tipoFondo: ['color', 'degradado', 'ladrillos', 'tierra', 'piedra', 'madera', 'cuadricula', 'imagen', 'video'] }
const BASE = { nombre: '', color: '#ffcd64', color2: '#ff6a3d', angulo: 135, brillo: 60, fondo: '#15151b', texto: '#f2f2f4', botones: 'redondeados', menu: 'abajo', comentario: '',
    letra: 'moderna', textura: 'lisa', animacion: 'hundir', logoForma: 'redondeado', tipoFondo: 'color', sonido: true, musica: false, ocultarAlJugar: true }
const ARCHIVOS = { fondo: 'archivoFondo', boton: 'archivoBoton', logo: 'archivoLogo', video: 'archivoVideo', sonido: 'archivoSonido', sonidojugar: 'archivoSonidoJugar' }
const SONIDOS = ['sonido', 'sonidojugar']
const MAX_SEGUNDOS = 3

let diseno, pantalla = 'inicio', elegido = null, probando = false, ajeno = false
// Con Ctrl + clic se eligen varios; grupo queda vacío cuando hay uno solo.
let grupo = []
// «Elegir varios»: hace de Ctrl en las pantallas táctiles.
let sumando = false
const marcado = id => elegido === id || grupo.includes(id)
const elegidos = () => grupo.length ? grupo : elegido ? [elegido] : []
const esForma = id => id.startsWith('forma:')
const objeto = id => esForma(id) ? diseno.formas[pantalla][Number(id.slice(6))] : diseno.pantallas[pantalla][id]
const tipoDe = id => esForma(id) ? (objeto(id).f === 'texto' ? 'texto' : 'forma') : ELEMENTOS[pantalla][id].tipo
const tieneTexto = id => !['logo', 'forma'].includes(tipoDe(id))
const enNegrita = id => objeto(id).fn ?? negritaInicial(tipoDe(id))
const blobs = {}, urls = {}

const FORMAS = { rectangulo: 'Rectángulo', redondeado: 'Redondeado', circulo: 'Círculo', anillo: 'Anillo', triangulo: 'Triángulo', rombo: 'Rombo',
    hexagono: 'Hexágono', estrella: 'Estrella', linea: 'Línea', curva: 'Línea curva', onda: 'Onda', texto: 'Texto curvo' }
const TRAZOS = ['curva', 'onda']
const CURVAS = [...TRAZOS, 'texto']
const MAX_FORMAS = 10
const ESCALA_VIEJA = { 1: 80, 2: 100, 3: 150 }

const nombrePantalla = p => PANTALLAS[p] ?? (diseno.nombres[p] || 'Pestaña')
const activa = p => p === 'inicio' || diseno.activas.includes(p)
/** Un botón de Inicio que lleva a una pestaña quitada no se muestra. */
const disponible = id => { const ir = ELEMENTOS[pantalla][id].ir; return !ir || activa(ir) }

/** Formato del texto: fn negrita, cu cursiva, su subrayado, ta tachado, ma mayúsculas. */
const FORMATOS = ['fn', 'cu', 'su', 'ta', 'ma']
function copiarFormato(destino, origen){
    for(const f of FORMATOS) if(typeof origen[f] === 'boolean') destino[f] = origen[f]
    // l es la letra propia; sin ella se usa la general.
    if(LISTAS.letra.includes(origen.l)) destino.l = origen.l
    if(/^#[0-9a-f]{6}$/.test(origen.tc)) destino.tc = origen.tc
    return destino
}
function formatear(n, g){
    if(g.l) n.classList.add(`letra-${g.l}`)
    if(typeof g.fn === 'boolean') n.style.fontWeight = g.fn ? '800' : '400'
    if(g.cu) n.style.fontStyle = 'italic'
    if(g.su || g.ta) n.style.textDecorationLine = [g.su && 'underline', g.ta && 'line-through'].filter(Boolean).join(' ')
    if(g.ma) n.style.textTransform = 'uppercase'
}
const negritaInicial = tipo => tipo === 'titulo' || tipo === 'principal' || tipo === 'texto'

/** Acepta solo valores conocidos: un diseño guardado nunca puede meter nada raro en la página. */
function limpiar(origen = {}){
    const d = { pantallas: {}, archivos: {} }
    for(const [c, v] of Object.entries(BASE)) d[c] = typeof origen[c] === typeof v ? origen[c] : v
    for(const c of ['color', 'color2', 'fondo', 'texto']) if(!/^#[0-9a-f]{6}$/.test(d[c])) d[c] = BASE[c]
    for(const [c, l] of Object.entries(LISTAS)) if(!l.includes(d[c])) d[c] = BASE[c]
    d.angulo = Number.isFinite(d.angulo) ? Math.min(360, Math.max(0, d.angulo)) : BASE.angulo
    d.brillo = Number.isFinite(d.brillo) ? Math.min(100, Math.max(10, d.brillo)) : BASE.brillo
    d.nombre = d.nombre.slice(0, 24)
    d.comentario = d.comentario.slice(0, 500)
    const n = (v, min, max, def) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def
    for(const [p, elementos] of Object.entries(ELEMENTOS)){
        d.pantallas[p] = {}
        for(const [id, base] of Object.entries(elementos)){
            const g = origen.pantallas?.[p]?.[id] ?? {}
            d.pantallas[p][id] = { x: n(g.x, 0, 100, base.x), y: n(g.y, 0, 100, base.y), s: n(g.s, 40, 300, ESCALA_VIEJA[g.t] ?? ESCALA_VIEJA[base.t]),
                an: n(g.an, 10, 400, 100), al: n(g.al, 10, 400, 100), k: n(g.k, -100, 100, 0),
                r: n(g.r, 0, 359, 0), v: g.v !== false, texto: typeof g.texto === 'string' ? g.texto.slice(0, 20) : base.texto }
            copiarFormato(d.pantallas[p][id], g)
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
            const color = (v, def) => /^#[0-9a-f]{6}$/.test(v) ? v : def
            const nueva = { f: f.f, w, h, x: n(f.x, 0, 100 - w, 0), y: n(f.y, 0, 100 - h, 0),
                c: color(f.c, d.color), o: n(f.o, 10, 100, 80), frente: f.frente === true, r: n(f.r, 0, 359, 0) }
            if(f.g === true) Object.assign(nueva, { g: true, c2: color(f.c2, d.color2) })
            if(CURVAS.includes(f.f)) nueva.k = n(f.k, -100, 100, 50)
            if(TRAZOS.includes(f.f)) nueva.gr = n(f.gr, 1, 40, 6)
            if(f.f === 'texto'){
                nueva.t = typeof f.t === 'string' ? f.t.slice(0, 30) : 'Tu texto'
                copiarFormato(nueva, f)
            }
            return nueva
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

// Para deshacer: cada entrada es el diseño tal como estaba antes de un cambio.
const historial = []
let ultimo = '', momento = 0

function guardarBorrador(){
    if(ajeno) return
    const ahora = JSON.stringify(diseno)
    if(ahora !== ultimo){
        // Lo que cambia muy seguido (una barra que se arrastra) cuenta como un solo paso.
        if(Date.now() - momento > 500) historial.push(ultimo)
        if(historial.length > 60) historial.shift()
        momento = Date.now()
        ultimo = ahora
    }
    localStorage.setItem('diseno74', ahora)
    $('deshacer').disabled = !historial.length
}

function deshacer(){
    if(ajeno || !historial.length) return
    diseno = limpiar(JSON.parse(historial.pop()))
    for(const a of Object.keys(diseno.archivos)) diseno.archivos[a] = !!blobs[a]
    ultimo = JSON.stringify(diseno)
    momento = 0
    if(!activa(pantalla)) pantalla = 'inicio'
    elegido = null
    localStorage.setItem('diseno74', ultimo)
    $('deshacer').disabled = !historial.length
    llenarControles()
    pintar()
}

function guardarAhora(){
    if(ajeno) return
    guardarBorrador()
    avisar('Diseño guardado en este navegador.')
    setTimeout(() => { if($('aviso').textContent === 'Diseño guardado en este navegador.') avisar('') }, 2500)
}

function crear(tipo, clase, texto){
    const n = document.createElement(tipo)
    if(clase) n.className = clase
    if(texto !== undefined) n.textContent = texto
    return n
}

const SVG = 'http://www.w3.org/2000/svg'
let serie = 0
function svg(tipo, atributos = {}){
    const n = document.createElementNS(SVG, tipo)
    for(const [a, v] of Object.entries(atributos)) n.setAttribute(a, v)
    return n
}

function gradiente(raiz, a, b){
    const id = `g${++serie}`
    const g = svg('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: raiz.viewBox.baseVal.width, y2: 0 })
    g.append(svg('stop', { offset: 0, 'stop-color': a }), svg('stop', { offset: 1, 'stop-color': b }))
    raiz.append(g)
    return `url(#${id})`
}

/** Texto que sigue un arco; k positivo lo curva hacia arriba. */
function textoCurvo(texto, k, color, color2){
    const raiz = svg('svg', { viewBox: '0 0 300 100', class: 'curvo' })
    const id = `t${++serie}`, y = 62 + k * .2
    raiz.append(svg('path', { id, d: `M8 ${y} Q150 ${y - k * .8} 292 ${y}`, fill: 'none' }))
    const t = svg('text', { fill: color2 ? gradiente(raiz, color, color2) : color, 'text-anchor': 'middle', 'font-size': 34, 'font-weight': 800 })
    const camino = svg('textPath', { href: `#${id}`, startOffset: '50%' })
    camino.textContent = texto
    t.append(camino)
    raiz.append(t)
    return raiz
}

function trazo(f){
    const raiz = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'trazo' })
    const d = f.f === 'curva' ? `M2 50 Q50 ${50 - f.k} 98 50` : `M2 50 C18 ${50 - f.k} 34 ${50 - f.k} 50 50 S82 ${50 + f.k} 98 50`
    const p = svg('path', { d, fill: 'none', stroke: f.g ? gradiente(raiz, f.c, f.c2) : f.c, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' })
    p.style.strokeWidth = `${f.gr / 8}cqw`
    raiz.append(p)
    return raiz
}

const esBoton = tipo => tipo === 'boton' || tipo === 'principal'
const BASE_LETRA = { boton: 1, principal: 1, titulo: 2, panel: 1, logo: 1 }

/** Tamaño propio de cada elemento: escala, ancho y alto. */
function dimensionar(n, tipo, g){
    n.style.fontSize = `${BASE_LETRA[tipo] * g.s / 100}em`
    if(esBoton(tipo)) n.style.padding = `${.55 * g.al / 100}em ${1.4 * g.an / 100}em`
    else if(tipo === 'logo'){
        n.style.width = `${6 * g.an / 100}em`
        n.style.height = `${6 * g.al / 100}em`
    } else if(tipo === 'panel'){
        n.style.width = `${Math.min(98, 64 * g.an / 100)}%`
        n.style.padding = `${g.al / 100}em 1.2em`
    } else if(g.k) n.style.width = `${10 * g.an / 100}em`
}

function manija(n, hx, hy){
    const m = crear('span', `asa h${hx + 1}${hy + 1}`)
    m.dataset.hx = hx
    m.dataset.hy = hy
    n.append(m)
}

function rotador(n, x, y){
    n.append(crear('span', `rotar ${y < 18 ? 'abajo' : 'arriba'} ${x > 80 ? 'izq' : 'der'}`))
}

function nodo(id){
    const base = ELEMENTOS[pantalla][id], g = diseno.pantallas[pantalla][id]
    let n, marco
    if(base.tipo === 'logo'){
        n = crear('div', 'logo-vista')
        const img = crear('img', `logo-${diseno.logoForma}`)
        img.src = urls.logo || 'img/logo.png'
        img.alt = 'Logo'
        img.draggable = false
        n.append(img)
    } else if(base.tipo === 'titulo'){
        const texto = g.texto || (PROPIAS.includes(pantalla) ? nombrePantalla(pantalla) : diseno.nombre || 'Mi launcher')
        n = crear('div', 'titulo-vista', g.k ? undefined : texto)
        if(g.k){
            n.append(textoCurvo(texto, g.k, g.tc || diseno.color))
            formatear(n.querySelector('text'), g)
        }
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
    // El marco lleva la posición y las manijas; así las formas recortadas no las tapan.
    marco = crear('div', `el${marcado(id) ? ' marcado' : ''}`)
    marco.dataset.id = id
    dimensionar(n, base.tipo, g)
    if(base.tipo !== 'logo') formatear(n, g)
    if(base.tipo !== 'logo' && g.tc){
        n.style.color = g.tc
        if(diseno.textura === 'letradeg') n.style.background = 'none'
    }
    if(base.tipo === 'panel'){
        marco.style.width = n.style.width
        n.style.width = '100%'
    }
    marco.append(n)
    if(elegido === id && !grupo.length && !probando && !ajeno){
        if(base.tipo !== 'titulo' || g.k) manija(marco, 1, 0)
        if(base.tipo !== 'titulo') manija(marco, 0, 1)
        manija(marco, 1, 1)
        rotador(marco, g.x, g.y)
    }
    ubicar(marco, g)
    return marco
}

const formaElegida = () => elegido?.startsWith('forma:') ? diseno.formas[pantalla][Number(elegido.slice(6))] : null

function medir(n, f){
    Object.assign(n.style, { left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}%`, height: `${f.h}%`, transform: `rotate(${f.r}deg)` })
}

function nodoForma(f, i){
    const n = crear('div', 'forma')
    n.dataset.id = `forma:${i}`
    let relleno
    if(TRAZOS.includes(f.f)) relleno = trazo(f)
    else if(f.f === 'texto'){
        relleno = textoCurvo(f.t, f.k, f.c, f.g ? f.c2 : null)
        formatear(relleno.querySelector('text'), f)
    }
    else {
        relleno = crear('div', `relleno ${f.f}`)
        const fondo = f.g ? `linear-gradient(135deg, ${f.c}, ${f.c2})` : f.c
        if(f.f === 'anillo') relleno.style.borderColor = f.c
        else relleno.style.background = fondo
    }
    relleno.style.opacity = f.o / 100
    n.append(relleno)
    medir(n, f)
    if(marcado(n.dataset.id)){
        n.classList.add('marcado')
        if(!probando && !ajeno && !grupo.length){
            for(const [hx, hy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) manija(n, hx, hy)
            rotador(n, f.x + f.w, f.y)
        }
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
    if(!grupo.includes(elegido)) grupo = []
    const v = $('vista')
    for(const c of ['color', 'color2', 'fondo', 'texto']) v.style.setProperty(`--v-${c}`, diseno[c])
    v.style.setProperty('--v-angulo', `${diseno.angulo}deg`)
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
    $('elegido').textContent = forma ? FORMAS[forma.f] : g ? ELEMENTOS[pantalla][elegido].nombre : 'ninguno'
    $('sinElegir').hidden = !!(g || forma)
    $('opcionesForma').hidden = !forma
    $('centrar').hidden = $('alFrente').hidden = false
    if(forma){
        $('colorForma').value = forma.c
        $('opacidad').value = forma.o
        $('alFrente').textContent = forma.frente ? 'Mandar atrás' : 'Traer al frente'
    }
    $('opcionesElemento').hidden = !g
    if(g){
        const tipo = ELEMENTOS[pantalla][elegido].tipo
        for(const c of ['s', 'an', 'al', 'k']) $(`el_${c}`).value = g[c]
        $('el_an').parentElement.hidden = tipo === 'titulo' && !g.k
        $('el_al').parentElement.hidden = tipo === 'titulo'
        $('el_k').parentElement.hidden = tipo !== 'titulo'
        $('rotulo').parentElement.hidden = !(esBoton(tipo) || tipo === 'titulo')
        if(document.activeElement !== $('rotulo')) $('rotulo').value = g.texto
    }
    const conTexto = forma ? forma.f === 'texto' : !!g && ELEMENTOS[pantalla][elegido].tipo !== 'logo'
    pintarTexto(conTexto ? elegido : null)
    $('opcionBrillo').hidden = diseno.animacion !== 'brillo'
    if(forma){
        $('degradarForma').checked = !!forma.g
        $('color2Forma').value = forma.c2 ?? diseno.color2
        $('color2Forma').parentElement.hidden = !forma.g
        $('degradarForma').parentElement.hidden = forma.f === 'anillo'
        $('curvaForma').parentElement.hidden = !CURVAS.includes(forma.f)
        $('grosorForma').parentElement.hidden = !TRAZOS.includes(forma.f)
        $('textoForma').parentElement.hidden = forma.f !== 'texto'
        if(CURVAS.includes(forma.f)) $('curvaForma').value = forma.k
        if(TRAZOS.includes(forma.f)) $('grosorForma').value = forma.gr
        if(forma.f === 'texto' && document.activeElement !== $('textoForma')) $('textoForma').value = forma.t
    }
    $('ocultos').replaceChildren(...Object.keys(ELEMENTOS[pantalla]).filter(id => disponible(id) && !diseno.pantallas[pantalla][id].v).map(id => {
        const b = crear('button', '', `Mostrar: ${ELEMENTOS[pantalla][id].nombre}`)
        b.type = 'button'
        b.onclick = () => { diseno.pantallas[pantalla][id].v = true; elegido = id; cambio() }
        return b
    }))
    if(grupo.length) pintarGrupo()
}

/** Formato, letra y color del texto, según lo que muestra el elemento de referencia. */
function pintarTexto(id){
    $('formatos').hidden = $('opcionLetra').hidden = $('opcionColor').hidden = !id
    if(!id) return
    const o = objeto(id), forma = esForma(id)
    $('letraPropia').value = o.l ?? ''
    $('colorTexto').value = forma ? o.c : o.tc ?? (tipoDe(id) === 'titulo' ? diseno.color : diseno.texto)
    $('colorGeneral').hidden = forma || !o.tc
    for(const f of FORMATOS) $(`formato_${f}`).classList.toggle('activa', f === 'fn' ? enNegrita(id) : !!o[f])
}

/** Con varios elegidos solo se muestra lo que se puede cambiar en conjunto. */
function pintarGrupo(){
    const elementos = grupo.filter(id => !esForma(id)), formas = grupo.filter(esForma)
    $('elegido').textContent = `${grupo.length} cosas`
    $('opcionesElemento').hidden = !elementos.length
    for(const c of ['an', 'al']) $(`el_${c}`).parentElement.hidden = false
    $('el_k').parentElement.hidden = $('rotulo').parentElement.hidden = $('centrar').hidden = true
    $('opcionesForma').hidden = !formas.length
    for(const id of ['degradarForma', 'color2Forma', 'curvaForma', 'grosorForma', 'textoForma']) $(id).parentElement.hidden = true
    $('alFrente').hidden = true
    pintarTexto(grupo.find(tieneTexto) ?? null)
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

const audio = () => audio.ctx || (audio.ctx = new AudioContext())

/** El sonido propio del botón (JUGAR puede tener el suyo) o, si no hay, el de muestra. */
async function sonar(principal){
    const tipo = principal && blobs.sonidojugar ? 'sonidojugar' : 'sonido'
    if(!blobs[tipo]) return pitido()
    try {
        const fuente = audio().createBufferSource()
        fuente.buffer = await audio().decodeAudioData(await blobs[tipo].arrayBuffer())
        fuente.connect(audio().destination)
        fuente.start()
    } catch(err){ pitido() }
}

function pitido(){
    const ctx = audio()
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'triangle'; o.frequency.value = 520
    g.gain.setValueAtTime(.08, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .09)
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + .1)
}

const ANIMACIONES = {
    hundir: [{ scale: '1' }, { scale: '.86' }, { scale: '1' }],
    rebote: [{ scale: '1' }, { scale: '1.25' }, { scale: '.9' }, { scale: '1.08' }, { scale: '1' }],
    brillo: [{ filter: 'brightness(1)' }, { filter: 'brightness(1.9)' }, { filter: 'brightness(1)' }],
    pulso: [{ boxShadow: '0 0 0 0 #fffc' }, { boxShadow: '0 0 0 .7em #fff0' }],
    girar: [{ rotate: '0deg' }, { rotate: '360deg' }],
    temblar: [{ translate: '0' }, { translate: '-.3em' }, { translate: '.3em' }, { translate: '-.2em' }, { translate: '0' }]
}

function animar(marco){
    const boton = marco.firstElementChild, tipo = diseno.animacion
    if(tipo !== 'brillo'){
        if(ANIMACIONES[tipo]) boton.animate(ANIMACIONES[tipo], { duration: 320, easing: 'ease-out' })
        return
    }
    // Resplandor alrededor, una franja de luz que cruza y una estrella: todo según la intensidad.
    const i = diseno.brillo / 100
    boton.animate([{ filter: 'brightness(1)' }, { filter: `brightness(${1 + i})` }, { filter: 'brightness(1)' }], { duration: 500 })
    marco.animate([{ filter: 'drop-shadow(0 0 0 transparent)' }, { filter: `drop-shadow(0 0 ${2 + i * 16}px ${diseno.color})` }, { filter: 'drop-shadow(0 0 0 transparent)' }], { duration: 550 })
    const luz = crear('span', 'luz'), estrella = crear('span', 'destello', '✦')
    boton.append(luz)
    marco.append(estrella)
    luz.style.opacity = .35 + i * .65
    luz.animate([{ left: '-40%' }, { left: '130%' }], { duration: 450, easing: 'ease-in-out' }).onfinish = () => luz.remove()
    estrella.animate([{ scale: 0, rotate: '0deg', opacity: 0 }, { scale: .6 + i * 1.4, rotate: '90deg', opacity: 1 }, { scale: 0, rotate: '180deg', opacity: 0 }], { duration: 550 }).onfinish = () => estrella.remove()
}

/** Muestra la animación en el botón JUGAR mientras se la ajusta. */
function muestraAnimacion(){
    const marco = $('capa').querySelector('[data-id="jugar"]')
    if(marco && !marco.getAnimations({ subtree: true }).length) animar(marco)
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
    let n = ev.target.closest('.el, .forma')
    if(!n){
        if(elegido && !probando && !ev.ctrlKey && !ev.metaKey && !sumando){ elegido = null; pintar() }
        return
    }
    const id = n.dataset.id
    if(probando){
        const base = ELEMENTOS[pantalla][id]
        if(!base || !esBoton(base.tipo)) return
        if(diseno.sonido) sonar(base.tipo === 'principal')
        // La muestra se ve aunque el sistema tenga las animaciones apagadas: es lo que se está eligiendo.
        animar(n)
        setTimeout(() => {
            if(base.tipo === 'principal') jugar()
            else if(base.ir) irA(base.ir)
        }, diseno.animacion === 'ninguna' ? 0 : diseno.animacion === 'brillo' ? 520 : 300)
        return
    }
    ev.preventDefault()
    if(ajeno) return
    if(ev.ctrlKey || ev.metaKey || sumando) return alternar(id)
    if(grupo.includes(id)){
        elegido = id
        return moverGrupo(ev)
    }
    elegido = id
    if(ev.target.classList.contains('rotar')) return girar(ev, n)
    if(id.startsWith('forma:')) return arrastrarForma(ev)
    if(ev.target.classList.contains('asa')) return escalar(ev)
    pintar()
    n = $('capa').querySelector(`[data-id="${id}"]`)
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

/** Suma o quita algo de la selección. */
function alternar(id){
    let lista = elegidos().slice()
    lista = lista.includes(id) ? lista.filter(x => x !== id) : [...lista, id]
    elegido = lista.includes(id) ? id : lista[lista.length - 1] ?? null
    grupo = lista.length > 1 ? lista : []
    pintar()
}

/** Arrastra juntas todas las cosas elegidas. */
function moverGrupo(ev){
    pintar()
    const marco = $('capa').getBoundingClientRect()
    const inicio = [ev.clientX, ev.clientY]
    const partes = grupo.map(id => {
        const n = $('capa').querySelector(`[data-id="${id}"]`), o = objeto(id)
        return { n, o, id, x: o.x, y: o.y, ancho: n.offsetWidth, alto: n.offsetHeight }
    })
    const limitar = (v, max) => Math.round(Math.min(max, Math.max(0, v)) * 10) / 10
    seguir(m => {
        const dx = m.clientX - inicio[0], dy = m.clientY - inicio[1]
        for(const p of partes){
            if(esForma(p.id)){
                p.o.x = limitar(p.x + dx / marco.width * 100, 100 - p.o.w)
                p.o.y = limitar(p.y + dy / marco.height * 100, 100 - p.o.h)
                medir(p.n, p.o)
            } else {
                if(marco.width > p.ancho) p.o.x = limitar(p.x + dx / (marco.width - p.ancho) * 100, 100)
                if(marco.height > p.alto) p.o.y = limitar(p.y + dy / (marco.height - p.alto) * 100, 100)
                ubicar(p.n, p.o)
            }
        }
    })
}

/** Sigue el puntero hasta que se suelta. */
function seguir(mover){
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

/** Rota el elemento elegido siguiendo el puntero alrededor de su centro. */
function girar(ev, marco){
    const forma = formaElegida()
    const objetivo = forma || diseno.pantallas[pantalla][elegido]
    const caja = marco.getBoundingClientRect()
    const cx = caja.left + caja.width / 2, cy = caja.top + caja.height / 2
    const angulo = m => Math.atan2(m.clientY - cy, m.clientX - cx) * 180 / Math.PI
    const inicio = angulo(ev), desde = objetivo.r
    seguir(m => {
        let r = Math.round((desde + angulo(m) - inicio + 720) % 360)
        // Se acomoda solo cuando queda casi derecho.
        const recto = Math.round(r / 90) * 90
        if(Math.abs(r - recto) <= 4) r = recto
        objetivo.r = r % 360
        pintar()
    })
}

/** Manijas de los botones, el logo y los paneles: ancho, alto o todo junto. */
function escalar(ev){
    const id = elegido, hx = Number(ev.target.dataset.hx), hy = Number(ev.target.dataset.hy)
    const g = diseno.pantallas[pantalla][id], tipo = ELEMENTOS[pantalla][id].tipo
    const contenido = () => $('capa').querySelector(`[data-id="${id}"]`).firstElementChild
    const n = contenido(), estilo = getComputedStyle(n), letra = parseFloat(estilo.fontSize)
    const desde = { ...g, px: ev.clientX, py: ev.clientY, ancho: n.offsetWidth || 1, alto: n.offsetHeight || 1 }
    const limitar = (v, min, max) => Math.round(Math.min(max, Math.max(min, v)))
    seguir(m => {
        const dx = m.clientX - desde.px, dy = m.clientY - desde.py
        if(hx && hy) g.s = limitar(desde.s * (desde.ancho + dx) / desde.ancho, 40, 300)
        else if(hx) g.an = limitar(esBoton(tipo) ? desde.an + dx / 2 / (1.4 * letra) * 100 : desde.an * (desde.ancho + dx) / desde.ancho, 10, 400)
        else g.al = limitar(esBoton(tipo) ? desde.al + dy / 2 / (.55 * letra) * 100 : desde.al * (desde.alto + dy) / desde.alto, 10, 400)
        pintar()
    })
}

/** Mueve la forma, o la estira desde cualquiera de sus ocho puntos. */
function arrastrarForma(ev){
    const manijaUsada = ev.target.classList.contains('asa') ? [Number(ev.target.dataset.hx), Number(ev.target.dataset.hy)] : null
    const f = formaElegida()
    pintar()
    const n = $('capa').querySelector(`[data-id="${elegido}"]`)
    const marco = $('capa').getBoundingClientRect()
    const desde = { px: ev.clientX, py: ev.clientY, x: f.x, y: f.y, w: f.w, h: f.h }
    const limitar = (v, min, max) => Math.round(Math.min(max, Math.max(min, v)) * 10) / 10
    seguir(m => {
        const px = m.clientX - desde.px, py = m.clientY - desde.py
        if(manijaUsada){
            // Se mide sobre los ejes de la forma, aunque esté rotada, dejando quieto el lado opuesto.
            const [hx, hy] = manijaUsada
            const a = f.r * Math.PI / 180, cos = Math.cos(a), sen = Math.sin(a)
            f.w = limitar(desde.w + hx * (px * cos + py * sen) / marco.width * 100, 2, 100)
            f.h = limitar(desde.h + hy * (py * cos - px * sen) / marco.height * 100, 1, 100)
            const ox = hx * (f.w - desde.w) / 100 * marco.width / 2, oy = hy * (f.h - desde.h) / 100 * marco.height / 2
            const cx = (desde.x + desde.w / 2) / 100 * marco.width + ox * cos - oy * sen
            const cy = (desde.y + desde.h / 2) / 100 * marco.height + ox * sen + oy * cos
            f.x = limitar(cx / marco.width * 100 - f.w / 2, 0, 100 - f.w)
            f.y = limitar(cy / marco.height * 100 - f.h / 2, 0, 100 - f.h)
        } else {
            f.x = limitar(desde.x + px / marco.width * 100, 0, 100 - f.w)
            f.y = limitar(desde.y + py / marco.height * 100, 0, 100 - f.h)
        }
        medir(n, f)
    })
}

for(const [tipo, nombre] of Object.entries(FORMAS)){
    const b = crear('button', '', `+ ${nombre}`)
    b.type = 'button'
    b.onclick = () => {
        const lista = diseno.formas[pantalla]
        if(lista.length >= MAX_FORMAS) return avisar(`Podés poner hasta ${MAX_FORMAS} formas por pantalla.`, true)
        if(Object.values(diseno.formas).flat().length >= MAX_TOTAL_FORMAS) return avisar(`Podés poner hasta ${MAX_TOTAL_FORMAS} formas en total.`, true)
        const larga = [...CURVAS, 'linea'].includes(tipo)
        const w = larga ? 40 : ['circulo', 'anillo', 'estrella'].includes(tipo) ? 18 : 24, h = tipo === 'linea' ? 1.5 : tipo === 'texto' ? 22 : 32
        lista.push({ f: tipo, w, h, x: 8 + lista.length * 3, y: 20 + lista.length * 3, c: diseno.color, o: tipo === 'texto' || TRAZOS.includes(tipo) ? 100 : 80, frente: tipo === 'texto', r: 0,
            ...(CURVAS.includes(tipo) ? { k: 50 } : {}), ...(TRAZOS.includes(tipo) ? { gr: 6 } : {}), ...(tipo === 'texto' ? { t: 'Tu texto' } : {}) })
        elegido = `forma:${lista.length - 1}`
        cambio()
    }
    $('agregarForma').append(b)
}
$('colorForma').oninput = () => { for(const id of elegidos().filter(esForma)) objeto(id).c = $('colorForma').value; cambio() }
$('opacidad').oninput = () => { for(const id of elegidos().filter(esForma)) objeto(id).o = Number($('opacidad').value); cambio() }
$('alFrente').onclick = () => { const f = formaElegida(); f.frente = !f.frente; cambio() }
$('borrarForma').onclick = () => {
    const quitar = new Set(elegidos().filter(esForma))
    diseno.formas[pantalla] = diseno.formas[pantalla].filter((f, i) => !quitar.has(`forma:${i}`))
    elegido = null
    cambio()
}

$('nombrePestana').oninput = () => { diseno.nombres[pantalla] = $('nombrePestana').value; cambio() }
$('contenidoPestana').oninput = () => { diseno.contenido[pantalla] = $('contenidoPestana').value; cambio() }
$('modoEditar').onclick = () => { probando = false; pintar() }
$('modoProbar').onclick = () => { probando = true; elegido = null; pintar() }
for(const f of FORMATOS) $(`formato_${f}`).onclick = () => {
    const textos = elegidos().filter(tieneTexto)
    const referencia = tieneTexto(elegido) ? elegido : textos[0]
    const nuevo = !(f === 'fn' ? enNegrita(referencia) : objeto(referencia)[f])
    for(const id of textos) objeto(id)[f] = nuevo
    cambio()
}
$('letraPropia').oninput = () => {
    for(const id of elegidos().filter(tieneTexto)){
        if($('letraPropia').value) objeto(id).l = $('letraPropia').value
        else delete objeto(id).l
    }
    cambio()
}
$('colorTexto').oninput = () => {
    for(const id of elegidos().filter(tieneTexto)) objeto(id)[esForma(id) ? 'c' : 'tc'] = $('colorTexto').value
    cambio()
}
$('colorGeneral').onclick = () => {
    for(const id of elegidos()) delete objeto(id).tc
    cambio()
}
for(const c of ['s', 'an', 'al', 'k']) $(`el_${c}`).oninput = () => {
    for(const id of elegidos().filter(id => !esForma(id))) objeto(id)[c] = Number($(`el_${c}`).value)
    cambio()
}
$('degradarForma').onchange = () => { const f = formaElegida(); f.g = $('degradarForma').checked; f.c2 = f.c2 ?? diseno.color2; cambio() }
for(const [control, campo] of [['color2Forma', 'c2'], ['curvaForma', 'k'], ['grosorForma', 'gr'], ['textoForma', 't']]){
    $(control).oninput = () => { formaElegida()[campo] = ['k', 'gr'].includes(campo) ? Number($(control).value) : $(control).value; cambio() }
}
$('rotulo').oninput = () => { diseno.pantallas[pantalla][elegido].texto = $('rotulo').value; cambio() }
$('ocultar').onclick = () => {
    for(const id of elegidos().filter(id => !esForma(id))) objeto(id).v = false
    elegido = null
    cambio()
}
$('deshacer').onclick = deshacer
$('sumar').onclick = () => {
    sumando = !sumando
    $('sumar').classList.toggle('activa', sumando)
    $('sumar').setAttribute('aria-pressed', sumando)
}
$('guardarLocal').onclick = guardarAhora
document.addEventListener('keydown', ev => {
    if(!(ev.ctrlKey || ev.metaKey) || ajeno) return
    const tecla = ev.key.toLowerCase()
    if(tecla === 's'){ ev.preventDefault(); guardarAhora() }
    // Dentro de un cuadro de texto, Ctrl + Z deshace lo escrito, como siempre.
    if(tecla === 'z' && !ev.shiftKey && !ev.target.matches?.('textarea, input:not([type=range], [type=color], [type=checkbox], [type=file])')){
        ev.preventDefault()
        deshacer()
    }
})
$('centrar').onclick = () => { diseno.pantallas[pantalla][elegido].x = 50; cambio() }

function llenarControles(){
    for(const c of Object.keys(BASE)){
        if(typeof BASE[c] === 'boolean') $(c).checked = diseno[c]
        else $(c).value = diseno[c]
    }
}
for(const c of Object.keys(BASE)){
    $(c).addEventListener('input', () => {
        diseno[c] = typeof BASE[c] === 'boolean' ? $(c).checked : typeof BASE[c] === 'number' ? Number($(c).value) : $(c).value
        if(c === 'menu'){
            for(const [id, [x, y]] of Object.entries({ servidor: [50, 80], ...ACOMODOS[diseno.menu] })) Object.assign(diseno.pantallas.inicio[id], { x, y })
        }
        // Elegir el color o la dirección del degradado ya lo pone en los botones.
        if((c === 'color2' || c === 'angulo') && !['degradado', 'letradeg'].includes(diseno.textura) && diseno.tipoFondo !== 'degradado'){
            diseno.textura = diseno.textura === 'texto' ? 'letradeg' : 'degradado'
            $('textura').value = diseno.textura
        }
        cambio()
        if(c === 'brillo' || c === 'animacion') muestraAnimacion()
    })
}

/** De un MP3 o MP4 se toma solo el audio: mono, hasta 3 segundos, guardado como WAV. */
async function soloAudio(archivo){
    if(!/\.(mp3|mp4|m4a)$/i.test(archivo.name) || archivo.size > 20 * 1024 * 1024) throw new Error('El sonido tiene que ser un MP3 o MP4 de hasta 20 MB.')
    let original
    try { original = await audio().decodeAudioData(await archivo.arrayBuffer()) }
    catch(err){ throw new Error('No se encontró audio en ese archivo.') }
    const frecuencia = 22050, muestras = Math.ceil(Math.min(original.duration, MAX_SEGUNDOS) * frecuencia)
    const mezcla = new OfflineAudioContext(1, muestras, frecuencia)
    const fuente = mezcla.createBufferSource()
    fuente.buffer = original
    fuente.connect(mezcla.destination)
    fuente.start()
    const datos = (await mezcla.startRendering()).getChannelData(0)
    const wav = new DataView(new ArrayBuffer(44 + datos.length * 2))
    const texto = (pos, t) => [...t].forEach((c, i) => wav.setUint8(pos + i, c.charCodeAt(0)))
    texto(0, 'RIFF'); wav.setUint32(4, 36 + datos.length * 2, true); texto(8, 'WAVE')
    texto(12, 'fmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true)
    wav.setUint32(24, frecuencia, true); wav.setUint32(28, frecuencia * 2, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true)
    texto(36, 'data'); wav.setUint32(40, datos.length * 2, true)
    datos.forEach((v, i) => wav.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true))
    return new Blob([wav], { type: 'audio/wav' })
}

/** Las imágenes se vuelven a dibujar en WEBP; el video se usa tal cual, con límite de peso. */
async function preparar(tipo, archivo){
    if(SONIDOS.includes(tipo)) return soloAudio(archivo)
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

/** Los archivos elegidos quedan en este navegador (IndexedDB), así siguen al volver y en la portada. */
function almacen(modo, accion){
    return new Promise((listo, mal) => {
        const pedido = indexedDB.open('diseno74', 1)
        pedido.onupgradeneeded = () => pedido.result.createObjectStore('archivos')
        pedido.onerror = () => mal(pedido.error)
        pedido.onsuccess = () => {
            const base = pedido.result, t = base.transaction('archivos', modo)
            const r = accion(t.objectStore('archivos'))
            t.oncomplete = () => { base.close(); listo(r?.result) }
            t.onerror = () => { base.close(); mal(t.error) }
        }
    })
}

async function recuperarArchivos(){
    for(const tipo of Object.keys(ARCHIVOS)){
        const blob = await almacen('readonly', a => a.get(tipo))
        if(!blob) continue
        usarArchivo(tipo, blob)
        diseno.archivos[tipo] = true
    }
    ultimo = JSON.stringify(diseno)
    pintar()
    pintarSonidos()
}

function pintarSonidos(){
    for(const t of SONIDOS) $(`fila_${t}`).hidden = !blobs[t]
}

for(const tipo of SONIDOS){
    $(`oir_${tipo}`).onclick = () => sonar(tipo === 'sonidojugar')
    $(`quitar_${tipo}`).onclick = () => {
        delete blobs[tipo]
        diseno.archivos[tipo] = false
        $(ARCHIVOS[tipo]).value = ''
        almacen('readwrite', a => a.delete(tipo)).catch(() => {})
        pintarSonidos()
        guardarBorrador()
    }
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
            const listo = await preparar(tipo, archivo)
            usarArchivo(tipo, listo)
            diseno.archivos[tipo] = true
            almacen('readwrite', a => a.put(listo, tipo)).catch(() => {})
            if(SONIDOS.includes(tipo)){
                diseno.sonido = true
                pintarSonidos()
                sonar(tipo === 'sonidojugar')
            }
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

$('guardar').onclick = async () => {
    if(diseno.nombre.trim().length < 2) return avisar('Ponele un nombre de al menos 2 letras (en General).', true)
    $('guardar').disabled = true
    try {
        const s = await sesion()
        if(!s){ $('sinSesion').hidden = false; throw new Error('Iniciá sesión para enviar tu diseño.') }
        avisar('Enviando…')
        const fallidos = []
        for(const [tipo, blob] of Object.entries(blobs)){
            try {
                await pedir(s, `/storage/v1/object/disenos/${s.id}/${tipo}`, { method: 'POST', headers: { 'Content-Type': blob.type, 'x-upsert': 'true' }, body: blob })
            } catch(err){
                if(!SONIDOS.includes(tipo)) throw err
                fallidos.push(tipo)
            }
        }
        const { activas, nombres, contenido, archivos, letra, textura, tipoFondo, sonido, musica, ocultarAlJugar, botones, color2, angulo, animacion, brillo, logoForma } = diseno
        // Solo se marcan como enviados los archivos que se subieron ahora.
        const subidos = Object.fromEntries(Object.keys(archivos).map(a => [a, !!blobs[a] && !fallidos.includes(a)]))
        // Las pestañas quitadas no se envían.
        const enUso = o => Object.fromEntries(Object.entries(o).filter(([p]) => activa(p)))
        const formas = enUso(diseno.formas)
        const porDefecto = { an: 100, al: 100, k: 0, r: 0, v: true, cu: false, su: false, ta: false, ma: false }
        const pantallas = Object.fromEntries(Object.entries(enUso(diseno.pantallas)).map(([p, els]) => [p,
            Object.fromEntries(Object.entries(els).map(([id, g]) => [id, Object.fromEntries(Object.entries(g).filter(([c, v]) => porDefecto[c] !== v))]))]))
        await rpc(s, 'guardar_diseno', {
            p_nombre: diseno.nombre, p_color: diseno.color, p_fondo: diseno.fondo, p_texto: diseno.texto, p_botones: ['redondeados', 'rectos', 'pildora'].includes(botones) ? botones : 'redondeados', p_menu: diseno.menu, p_comentario: diseno.comentario,
            p_datos: { pantallas, formas, activas, nombres, contenido, discord: $('usuarioDiscord').value.trim().slice(0, 40), archivos: subidos, letra, textura, tipoFondo, sonido, musica, ocultarAlJugar, botones, color2, angulo, animacion, brillo, logoForma }
        })
        localStorage.setItem('discord74', $('usuarioDiscord').value.trim())
        $('enviado').showModal()
        // Mostrarlo en la portada es voluntario y lo aprueba el dueño.
        try { await rpc(s, 'publicar_diseno', { p_publico: $('publicar').checked }) }
        catch(err){ if($('publicar').checked) return avisar('Diseño enviado, pero la galería de la portada todavía no está activa.', true) }
        if(fallidos.length) avisar('Diseño enviado, pero los sonidos no se pudieron subir. Contanos por un ticket en Discord.', true)
        else avisar('¡Diseño enviado! Si lo cambiás, volvé a enviarlo y se reemplaza.')
    } catch(err){
        avisar(`No se pudo enviar: ${err.message}`, true)
    } finally { $('guardar').disabled = false }
}

$('usuarioDiscord').value = localStorage.getItem('discord74') || ''
$('cerrarEnviado').onclick = $('irEnviado').onclick = () => $('enviado').close()

$('empezar').onclick = () => {
    if(!confirm('¿Borrar lo que armaste y empezar de cero?')) return
    localStorage.removeItem('diseno74')
    almacen('readwrite', a => a.clear()).catch(() => {}).finally(() => location.reload())
}

/** El dueño abre el diseño de un cliente con ?ver=<id>. La base solo se lo entrega a él. */
async function verCliente(id){
    ajeno = true
    $('editor').hidden = true
    $('cartel').hidden = $('ticket').hidden = $('deshacer').hidden = $('guardarLocal').hidden = true
    $('elemento').hidden = $('gestion').hidden = true
    $('modoEditar').textContent = 'Ver'
    $('titulo').textContent = 'Diseño de un cliente'
    $('ayuda').textContent = 'Recorré las pantallas o apretá «Probar».'
    const s = await sesion()
    if(!s) return avisar('Iniciá sesión con tu cuenta de dueño y abrilo desde «Mi cuenta».', true)
    const panel = await (await rpc(s, 'panel_dueno', {})).json()
    const d = panel?.disenos.find(x => x.user_id === id)
    if(!d) return avisar('No se encontró ese diseño.', true)
    diseno = limpiar({ ...d.datos, nombre: d.nombre, color: d.color, fondo: d.fondo, texto: d.texto, botones: d.datos?.botones || d.botones, menu: d.menu, comentario: d.comentario })
    pintar()
    const resumen = $('datosCliente')
    resumen.hidden = false
    resumen.replaceChildren(crear('h3', '', `${d.nombre} — ${d.cliente}`), crear('p', '', d.correo), crear('p', '', `Discord: ${d.datos?.discord || 'no lo dejó'}`),
        crear('p', 'nota', `Sonido: ${diseno.sonido ? 'sí' : 'no'} · Música: ${diseno.musica ? 'sí' : 'no'} · Ocultar al jugar: ${diseno.ocultarAlJugar ? 'sí' : 'no'}`),
        crear('p', '', diseno.comentario))
    for(const [tipo, hay] of Object.entries(diseno.archivos)){
        if(!hay) continue
        try {
            usarArchivo(tipo, await (await pedir(s, `/storage/v1/object/authenticated/disenos/${encodeURIComponent(id)}/${tipo}`, {})).blob())
            pintar()
            if(SONIDOS.includes(tipo)){
                const b = crear('button', '', tipo === 'sonido' ? '▶ Sonido de botones' : '▶ Sonido de JUGAR')
                b.type = 'button'
                b.onclick = () => sonar(tipo === 'sonidojugar')
                resumen.append(b)
            }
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
// ?mini: la ventanita de la portada, que solo muestra el diseño guardado.
const mini = new URLSearchParams(location.search).has('mini')
if(mini){
    document.body.classList.add('mini')
    ajeno = probando = true
    window.addEventListener('storage', () => location.reload())
}
llenarControles()
ultimo = JSON.stringify(diseno)
$('deshacer').disabled = true
pintar()
if(ver) verCliente(ver).catch(err => avisar(err.message, true))
else recuperarArchivos().catch(() => {})
if(!ver && !mini) sesion().then(s => {
    $('sinSesion').hidden = !!s
}).catch(() => {})
