import { CONFIG } from './config.js';
import { ahoraSimulado, estadoCampania, listaY, partes } from './fechas.js';
import { buscar, normalizar, obtenerInfo } from './datos.js';
import { iniciarSecciones, marcarEtapa, pintarDatos } from './secciones.js';

const $ = (s) => document.querySelector(s);
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ═════════════════════ Cuenta regresiva ═════════════════════ */
const ahora = ahoraSimulado(CONFIG.ZONA_HORARIA);
const cuenta = {
  caja: $('.cuenta'), valor: $('#cuenta-valor'), etiqueta: $('#cuenta-etiqueta'),
  mensaje: $('#cuenta-mensaje'), detalle: $('#cuenta-detalle'),
  meta: $('#cuenta-meta'),
  seg: { d: $('#seg-d'), h: $('#seg-h'), m: $('#seg-m'), s: $('#seg-s'), dTxt: $('#seg-d-txt'), hTxt: $('#seg-h-txt') },
  progreso: $('#progreso'), relleno: $('#progreso-relleno'), dias: $('#progreso-dias'),
  lideres: $('#cuenta-lideres'),
};
let ultimaClave = '';
let ultimaEtiquetaAria = '';
const dos = (n) => String(n).padStart(2, '0');
let ganador = null; // viene de la hoja RESULTADO del Drive

function pintarCuenta() {
  const t = ahora();
  const e = estadoCampania(t, CONFIG, ganador);
  const clave = [e.fase, e.numero, e.titulo, e.detalle].join('|');
  if (clave !== ultimaClave) {
    const faseAnterior = cuenta.caja.dataset.fase;
    ultimaClave = clave;
    cuenta.caja.dataset.fase = e.fase;
    if (e.meta) cuenta.caja.dataset.modo = 'reloj'; else delete cuenta.caja.dataset.modo;
    cuenta.meta.textContent = e.metaTexto;
    cuenta.caja.classList.toggle('cuenta--hoy', e.numero === 'HOY');
    cuenta.caja.classList.toggle('cuenta--largo', e.numero.length > 4 && e.numero !== 'HOY');
    cuenta.valor.textContent = e.numero;
    cuenta.etiqueta.textContent = e.etiqueta;
    cuenta.mensaje.textContent = e.titulo;
    cuenta.detalle.textContent = e.detalle;
    if (!e.meta) cuenta.caja.setAttribute('aria-label', `${e.numero === '♥' ? '' : `${e.numero} ${e.etiqueta}. `}${e.titulo}. ${e.detalle}`);
    ultimaEtiquetaAria = '';
    marcarEtapa(e.fase, ganador);

    // Alcancía(s) ganadora(s): líder de cada una
    const conLider = e.fase === 'ganador' ? ganador.alcancias.filter((a) => a.lider) : [];
    cuenta.lideres.hidden = !conLider.length;
    cuenta.lideres.replaceChildren(...conLider.map((a) => el('li', {},
      icono('i-estrella'), conLider.length > 1 ? `Nº ${a.numero} · líder: ` : 'Líder: ', el('strong', {}, a.lider))));
    if (e.fase === 'ganador' && faseAnterior !== 'ganador' && !reducirMovimiento) cuenta.caja.append(confeti(40));

    const enCurso = e.fase === 'durante';
    cuenta.progreso.hidden = !enCurso;
    if (enCurso) {
      cuenta.dias.style.setProperty('--n', e.totalDias);
      cuenta.dias.replaceChildren(...Array.from({ length: e.totalDias }, (_, i) => {
        const li = document.createElement('li');
        if (i + 1 < e.dia) li.className = 'hecho';
        if (i + 1 === e.dia) { li.className = 'hoy'; li.setAttribute('aria-current', 'date'); }
        li.title = `Día ${i + 1}`;
        return li;
      }));
      cuenta.dias.setAttribute('aria-label', `Día ${e.dia} de ${e.totalDias}`);
      requestAnimationFrame(() => { cuenta.relleno.style.width = `${(e.dia / e.totalDias) * 100}%`; });
    }
  }
  // Contador días · horas · min · seg hasta la meta de la fase en curso
  if (e.meta) {
    const p = partes(e.meta - t);
    cuenta.seg.d.textContent = dos(p.d);
    cuenta.seg.h.textContent = dos(p.h);
    cuenta.seg.m.textContent = dos(p.m);
    cuenta.seg.s.textContent = dos(p.s);
    cuenta.seg.dTxt.textContent = p.d === 1 ? 'día' : 'días';
    cuenta.seg.hTxt.textContent = p.h === 1 ? 'hora' : 'horas';
    // Para lectores de pantalla: se actualiza por minuto, no cada segundo
    const trozos = [[p.d, 'día', 'días'], [p.h, 'hora', 'horas'], [p.m, 'minuto', 'minutos']]
      .filter(([n]) => n > 0).map(([n, uno, varios]) => `${n} ${n === 1 ? uno : varios}`);
    const falta = trozos.length ? `Faltan ${listaY(trozos)}` : 'Falta menos de un minuto';
    const aria = `${falta} ${e.metaTexto}. ${e.titulo}${/[.!?]$/.test(e.titulo) ? '' : '.'} ${e.detalle}`;
    if (aria !== ultimaEtiquetaAria) { ultimaEtiquetaAria = aria; cuenta.caja.setAttribute('aria-label', aria); }
  }
}

/* ═════════════════════ Datos del Drive (cantidad de alcancías, ganadora) ═════════════════════ */
let ultimaInfo = 0;
async function actualizarInfo() {
  ultimaInfo = Date.now();
  try {
    const info = await obtenerInfo();
    pintarDatos(info);
    const antes = JSON.stringify(ganador);
    ganador = info.ganador;
    if (JSON.stringify(ganador) !== antes) { ultimaClave = ''; pintarCuenta(); }
    pintarGanadoraEnResultado();
  } catch { /* sin conexión: quedan los datos por defecto */ }
}

/* ═════════════════════ Utilidades de presentación ═════════════════════ */
const PALETA = ['#0B4F8A', '#1F70B8', '#2C7DA0', '#3A6EA5', '#155E75', '#1D4E89', '#2563A8', '#0E7490'];

function iniciales(nombre) {
  const p = nombre.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(w));
  return ((p[0]?.[0] || '') + (p[1]?.[0] || '')).toUpperCase() || '·';
}
function colorDe(nombre) {
  let h = 0;
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETA[h % PALETA.length];
}
function el(tag, attrs = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') n.className = v;
    else if (k === 'style') n.style.cssText = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const h of hijos.flat()) if (h != null && h !== false) n.append(h);
  return n;
}
function icono(id, clase = 'ico') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', clase); svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(ns, 'use'); use.setAttribute('href', `#${id}`);
  svg.append(use);
  return svg;
}
function avatar(nombre, lider = false) {
  return el('span', { class: `avatar${lider ? ' avatar--lider' : ''}`, style: `--c:${colorDe(nombre)}`, 'aria-hidden': 'true' }, iniciales(nombre));
}
/** Resalta en negrita los tramos del nombre que coinciden con lo buscado. */
function resaltar(nombre, q) {
  const tq = normalizar(q).split(' ').filter(Boolean);
  const frag = document.createDocumentFragment();
  nombre.split(/(\s+)/).forEach((pal) => {
    const base = normalizar(pal);
    const t = tq.filter((x) => base.startsWith(x)).sort((a, b) => b.length - a.length)[0];
    if (t && base) {
      // largo equivalente en el texto original (las tildes no cambian la cantidad de letras)
      const corte = [...pal].slice(0, t.length).join('');
      frag.append(el('mark', {}, corte), pal.slice(corte.length));
    } else frag.append(pal);
  });
  return frag;
}

/* ═════════════════════ Buscador (combobox accesible) ═════════════════════ */
const input = $('#q');
const lista = $('#sugerencias');
const estado = $('#estado');
const zona = $('#resultado');
const cargando = $('#cargando');
const btnLimpiar = $('#limpiar');
let resultados = [];
let activo = -1;
let temporizador = 0;
let controlador = null;
let ultimaQuery = '';

function abrirLista(abrir) {
  lista.hidden = !abrir;
  input.setAttribute('aria-expanded', String(abrir));
  if (!abrir) { activo = -1; input.removeAttribute('aria-activedescendant'); }
  else ajustarAltoLista();
}

/* ── Celulares: que el teclado no tape las sugerencias ── */
const pantallaAngosta = matchMedia('(max-width: 959px)');
const vv = window.visualViewport;
let rafLista = 0;
/** La lista ocupa solo el alto que queda visible arriba del teclado. */
function ajustarAltoLista() {
  if (lista.hidden) return;
  if (!vv || !pantallaAngosta.matches) { lista.style.maxHeight = ''; return; }
  const arriba = lista.getBoundingClientRect().top;
  const libre = vv.offsetTop + vv.height - arriba - 12;
  lista.style.maxHeight = `${Math.round(Math.max(120, Math.min(libre, 420)))}px`;
}
function ajustarLuego() { cancelAnimationFrame(rafLista); rafLista = requestAnimationFrame(ajustarAltoLista); }
vv?.addEventListener('resize', ajustarLuego);
vv?.addEventListener('scroll', ajustarLuego);
addEventListener('scroll', ajustarLuego, { passive: true });
/** Al tocar el buscador, subirlo al tope para dejar lugar a las sugerencias. */
function subirBuscador() {
  if (!pantallaAngosta.matches || document.activeElement !== input) return;
  $('#form-busqueda').scrollIntoView({ block: 'start', behavior: reducirMovimiento ? 'auto' : 'smooth' });
}

function marcarActivo(i) {
  const opciones = [...lista.children];
  opciones.forEach((o, j) => o.setAttribute('aria-selected', String(j === i)));
  activo = i;
  if (i >= 0 && opciones[i]) {
    input.setAttribute('aria-activedescendant', opciones[i].id);
    opciones[i].scrollIntoView({ block: 'nearest' });
  } else input.removeAttribute('aria-activedescendant');
}

function pintarSugerencias(q) {
  lista.replaceChildren(...resultados.map((r, i) => el('li', {
    class: 'sugerencia', role: 'option', id: `op-${i}`, 'aria-selected': 'false',
    onclick: () => elegir(i),
    onmousemove: () => { if (activo !== i) marcarActivo(i); },
  },
  avatar(r.nombre, r.esLider),
  el('span', { class: 'sugerencia__texto' },
    el('span', { class: 'sugerencia__nombre' }, resaltar(r.nombre, q)),
    r.area ? el('span', { class: 'sugerencia__area' }, r.area) : null),
  el('span', { class: 'sugerencia__alcancia' }, `Alcancía ${r.alcancia}`))));
  abrirLista(resultados.length > 0);
}

function mostrarAviso(tipo, titulo, texto, accion) {
  zona.replaceChildren(el('div', { class: `aviso${tipo === 'error' ? ' aviso--error' : ''}`, role: tipo === 'error' ? 'alert' : null },
    icono(tipo === 'error' ? 'i-alerta' : 'i-info'),
    el('div', {}, el('strong', {}, titulo), el('span', {}, texto),
      accion ? el('div', {}, el('button', { class: 'boton boton--secundario', type: 'button', onclick: accion.fn }, accion.texto)) : null)));
}

async function ejecutarBusqueda(q, { elegirUnico = false } = {}) {
  const limpio = normalizar(q);
  if (limpio.replace(/\s/g, '').length < CONFIG.MIN_LETRAS) {
    resultados = []; abrirLista(false); estado.textContent = '';
    return;
  }
  controlador?.abort();
  controlador = new AbortController();
  cargando.hidden = false;
  ultimaQuery = q;
  try {
    const r = await buscar(q, controlador.signal);
    if (q !== ultimaQuery) return;
    resultados = r;
    if (!r.length) {
      abrirLista(false);
      estado.textContent = '';
      mostrarAviso('info', `No encontramos “${q.trim()}”.`,
        ` Probá solo con tu apellido o con tu primer nombre. Si seguís sin aparecer, consultá con ${CONFIG.CONTACTO}.`);
      return;
    }
    if (zona.querySelector('.aviso')) zona.replaceChildren();
    estado.textContent = r.length === 1 ? '1 persona encontrada.' : `${r.length} personas encontradas. Usá las flechas para elegir.`;
    if (elegirUnico && r.length === 1) { elegir(0); return; }
    pintarSugerencias(q);
  } catch (err) {
    if (err.name === 'AbortError') return;
    abrirLista(false);
    estado.textContent = '';
    if (err.visible) mostrarAviso('error', 'No pudimos buscar.', ` ${err.message}`);
    else if (err.message === 'sin-datos') mostrarAviso('error', 'La búsqueda todavía no está disponible.', ' Volvé a intentar en un rato.');
    else mostrarAviso('error', 'Hubo un problema de conexión.', ' Revisá tu internet e intentá de nuevo.',
      { texto: 'Reintentar', fn: () => ejecutarBusqueda(input.value, { elegirUnico: true }) });
  } finally {
    if (q === ultimaQuery) cargando.hidden = true;
  }
}

input.addEventListener('input', () => {
  btnLimpiar.hidden = !input.value;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => ejecutarBusqueda(input.value), CONFIG.API_URL ? 320 : 120);
});

input.addEventListener('keydown', (ev) => {
  const n = resultados.length;
  if (ev.key === 'ArrowDown') {
    ev.preventDefault();
    if (lista.hidden && n) abrirLista(true);
    marcarActivo(n ? (activo + 1) % n : -1);
  } else if (ev.key === 'ArrowUp') {
    ev.preventDefault();
    marcarActivo(n ? (activo - 1 + n) % n : -1);
  } else if (ev.key === 'Enter') {
    ev.preventDefault();
    if (!lista.hidden && activo >= 0) elegir(activo);
    else if (!lista.hidden && n === 1) elegir(0);
    else { clearTimeout(temporizador); ejecutarBusqueda(input.value, { elegirUnico: true }); }
  } else if (ev.key === 'Escape') {
    if (!lista.hidden) { ev.preventDefault(); abrirLista(false); }
    else if (input.value) { ev.preventDefault(); limpiar(); }
  }
});

input.addEventListener('focus', () => {
  if (resultados.length && !zona.querySelector('.resultado')) abrirLista(true);
  setTimeout(subirBuscador, 280); // después de que abre el teclado
});
document.addEventListener('pointerdown', (ev) => { if (!ev.target.closest('.campo')) abrirLista(false); });
$('#form-busqueda').addEventListener('submit', (ev) => ev.preventDefault());

function limpiar() {
  input.value = '';
  btnLimpiar.hidden = true;
  resultados = [];
  abrirLista(false);
  estado.textContent = '';
  zona.replaceChildren();
  input.focus();
}
btnLimpiar.addEventListener('click', limpiar);

/* ═════════════════════ Tarjeta de resultado ═════════════════════ */
let resultadoActual = null;
function elegir(i) {
  const r = resultados[i];
  if (!r) return;
  abrirLista(false);
  input.value = r.nombre;
  btnLimpiar.hidden = false;
  estado.textContent = `${r.nombre}: alcancía número ${r.alcancia}.`;
  pintarResultado(r);
}

function pintarResultado(r) {
  resultadoActual = r;
  const yo = normalizar(r.nombre);
  const companieros = r.equipo.filter((m) => !m.esLider);
  const lider = r.lider;
  const tarjeta = el('article', { class: 'resultado', 'aria-labelledby': 'res-titulo' },
    el('header', { class: 'resultado__cabeza' },
      el('picture', {},
        el('source', { srcset: 'img/alcancia-a-500.webp', type: 'image/webp' }),
        el('img', { class: 'resultado__img', src: 'img/alcancia-a-500.png', alt: '', width: 500, height: 627 })),
      el('div', {},
        el('p', { class: 'resultado__kicker' }, r.esLider ? 'Liderás la' : 'Estás en la'),
        el('h2', { class: 'resultado__numero', id: 'res-titulo' }, el('small', {}, 'ALCANCÍA'), `Nº ${r.alcancia}`))),
    el('div', { class: 'resultado__cuerpo' },
      el('div', {},
        el('p', { class: 'resultado__persona' }, r.nombre),
        r.area ? el('p', { class: 'resultado__area' }, r.area) : null,
        r.esLider ? el('p', { class: 'insignia' }, icono('i-estrella'), '¡Sos líder de esta alcancía!') : null),
      el('div', { class: 'resultado__ganadora', hidden: true }),
      lider && !r.esLider ? el('section', { 'aria-label': 'Líder de grupo' },
        el('h3', { class: 'bloque__titulo' }, icono('i-estrella'), 'Tu líder de grupo'),
        el('div', { class: 'lider' }, avatar(lider.nombre, true),
          el('div', {}, el('p', { class: 'lider__nombre' }, lider.nombre),
            el('p', { class: 'lider__rol' }, 'Líder de la alcancía')))) : null,
      textoRol(r.esLider),
      el('section', { 'aria-label': 'Integrantes de la alcancía' },
        el('h3', { class: 'bloque__titulo' }, icono('i-equipo'),
          `Integrantes · ${r.total} ${r.total === 1 ? 'persona' : 'personas'}`),
        el('ul', { class: 'equipo' },
          [...(lider ? [{ nombre: lider.nombre, esLider: true }] : []), ...companieros].map((m, i) => {
            const esYo = normalizar(m.nombre) === yo;
            return el('li', { class: `miembro${esYo ? ' miembro--vos' : ''}`, style: `--i:${i}` },
              avatar(m.nombre, false),
              el('span', { class: 'miembro__nombre' }, m.nombre),
              esYo ? el('span', { class: 'miembro__tag' }, 'Vos')
                : m.esLider ? el('span', { class: 'miembro__tag miembro__tag--lider' }, 'Líder') : null);
          }))),
      el('div', { class: 'acciones' },
        el('button', { class: 'boton boton--primario', type: 'button', onclick: () => compartir(r) }, icono('i-compartir'), 'Compartir mi alcancía'),
        el('a', { class: 'boton boton--secundario', href: '#material' }, icono('i-pdf'), 'Material para donantes'),
        el('button', { class: 'boton boton--secundario', type: 'button', onclick: limpiar }, icono('i-buscar'), 'Buscar a otra persona')),
      el('p', { class: 'resultado__nota' }, `¿Algún dato no es correcto? Avisá a ${CONFIG.CONTACTO}.`)));

  if (!reducirMovimiento) tarjeta.append(confeti());
  zona.replaceChildren(tarjeta);
  pintarGanadoraEnResultado();
  zona.focus({ preventScroll: true });
  tarjeta.scrollIntoView({ behavior: reducirMovimiento ? 'auto' : 'smooth', block: 'start' });
}

/** Qué le toca hacer a la persona según la etapa del concurso (nada después del conteo). */
function textoRol(esLider) {
  const fase = cuenta.caja.dataset.fase;
  const caja = (...hijos) => el('div', { class: 'rol' }, icono('i-info'), el('p', {}, ...hijos));
  if (fase === 'antes' || fase === 'durante') {
    return esLider
      ? caja('Como líder, sos el referente de tu alcancía: cuidala ', el('strong', {}, 'cerrada y en un lugar seguro'),
        ', y llevala a la Clínica Central (Fundraising) entre el ', el('strong', {}, 'lunes 14/12 a las 12:00 y el viernes 18/12 a las 12:00'), '.')
      : caja('Tu líder es tu referente: cuida la alcancía y la lleva a la Clínica Central. Coordiná con tu líder cómo depositar lo que juntes ',
        el('strong', {}, 'hasta el lunes 14/12 a las 12:00'), '.');
  }
  if (fase === 'entrega') {
    return esLider
      ? caja('La recolección cerró. Llevá la alcancía ', el('strong', {}, 'cerrada'), ' a la Clínica Central (Fundraising) ',
        el('strong', {}, 'hasta el viernes 18/12 a las 12:00'), '. Si estás en el interior, coordiná el envío con Fundraising.')
      : caja('La recolección cerró. Tu líder lleva la alcancía a la Clínica Central hasta el ', el('strong', {}, 'viernes 18/12 a las 12:00'), '.');
  }
  return null;
}

/** Si la alcancía de la persona buscada ganó, lo celebra en la tarjeta. */
function pintarGanadoraEnResultado() {
  const caja = zona.querySelector('.resultado__ganadora');
  if (!caja || !resultadoActual) return;
  const gano = !!ganador?.alcancias?.some((a) => a.numero === resultadoActual.alcancia);
  caja.hidden = !gano;
  caja.replaceChildren(...(gano ? [icono('i-trofeo'), el('span', {}, el('strong', {}, '¡Tu alcancía ganó!'), ' Felicitaciones a todos los integrantes.')] : []));
}

function confeti(cantidad = 22) {
  const colores = ['#60B0E0', '#A8D0F0', '#F6C453', '#FFFFFF', '#1F70B8'];
  return el('div', { class: 'confeti', 'aria-hidden': 'true' },
    Array.from({ length: cantidad }, (_, i) => el('i', {
      style: `--x:${Math.round(Math.random() * 100)}%;--c:${colores[i % colores.length]};--r:${Math.round(Math.random() * 180)}deg;--d:${Math.round(Math.random() * 300)}ms;--dx:${Math.round(Math.random() * 80 - 40)}px`,
    })));
}

async function compartir(r) {
  const url = location.origin + location.pathname;
  const texto = r.esLider
    ? `¡Soy líder de la Alcancía Nº ${r.alcancia} en la campaña Doná Visión 2026 de Fundación Visión! 💙 Fijate en qué alcancía estás vos:`
    : `¡Estoy en la Alcancía Nº ${r.alcancia} de la campaña Doná Visión 2026 de Fundación Visión! 💙 Fijate en qué alcancía estás vos:`;
  if (navigator.share) {
    try { await navigator.share({ title: 'Doná Visión 2026', text: texto, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${texto} ${url}`)}`, '_blank', 'noopener');
}

/* ═════════════════════ Arranque ═════════════════════ */
iniciarSecciones();
pintarCuenta();
setInterval(() => {
  pintarCuenta();
  // Cerca del anuncio, revisa cada 2 minutos si ya se cargó la ganadora en el Drive
  const fase = cuenta.caja.dataset.fase;
  if ((fase === 'conteo' || fase === 'espera' || fase === 'ganador') && Date.now() - ultimaInfo > 120000) actualizarInfo();
}, 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  pintarCuenta();
  if (Date.now() - ultimaInfo > 120000) actualizarInfo();
});
actualizarInfo();

/* ═════════════════════ Extras ═════════════════════ */
$('#contacto').textContent = CONFIG.CONTACTO;
const subir = $('#subir');
const observador = new IntersectionObserver(([e]) => { subir.hidden = e.isIntersecting; });
observador.observe($('.heroe'));
subir.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: reducirMovimiento ? 'auto' : 'smooth' });
  $('.cabecera__logo').focus({ preventScroll: true });
});
