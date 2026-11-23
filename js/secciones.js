// Secciones informativas: material para compartir (PDF / texto), cronograma,
// preguntas frecuentes, datos que vienen del Drive y avisos.
import { CONFIG } from './config.js';
import { RAZONES, CIERRE, textoWhatsApp, TEXTO_PDF } from './material.js';
import { ETAPAS } from './fechas.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

function svgIcono(id, clase = 'ico') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', clase); svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(ns, 'use'); use.setAttribute('href', `#${id}`);
  svg.append(use);
  return svg;
}
function el(tag, clase, ...hijos) {
  const n = document.createElement(tag);
  if (clase) n.className = clase;
  for (const h of hijos.flat()) if (h != null && h !== false) n.append(h);
  return n;
}

/* ═════════════════════ Aviso flotante ═════════════════════ */
const tostada = $('#tostada');
let tTostada = 0;
export function avisar(texto) {
  tostada.textContent = texto;
  tostada.hidden = false;
  requestAnimationFrame(() => tostada.classList.add('tostada--on'));
  clearTimeout(tTostada);
  tTostada = setTimeout(() => {
    tostada.classList.remove('tostada--on');
    setTimeout(() => { tostada.hidden = true; }, 300);
  }, 3800);
}

/* ═════════════════════ Material: 8 razones ═════════════════════ */
const numeroDe = (valor) => valor.replace(/^\+/, '');

/** Título con la cifra destacada en grande cuando el título ya la menciona
 *  (así "+145.000" no aparece dos veces). */
function tituloConCifra(r) {
  const h = el('h3', 'razon__titulo');
  const c = (r.cifras || []).find((x) => r.titulo.includes(numeroDe(x.valor)));
  if (!c) { h.textContent = r.titulo; return h; }
  const valor = r.titulo.includes(c.valor) ? c.valor : numeroDe(c.valor);
  const i = r.titulo.indexOf(valor);
  const num = el('strong', 'razon__resalta', valor);
  num.dataset.valor = valor;
  h.append(r.titulo.slice(0, i), num, r.titulo.slice(i + valor.length));
  if (i === 0) h.classList.add('razon__titulo--cifra');
  return h;
}

function pintarRazones() {
  const lista = $('#razones');
  lista.replaceChildren(...RAZONES.map((r, i) => {
    // las cifras que ya están en el título no se repiten como bloque aparte
    const sueltas = (r.cifras || []).filter((c) => !r.titulo.includes(numeroDe(c.valor)));
    return el('li', 'razon revelar',
      el('span', 'razon__ico', svgIcono(r.icono)),
      el('span', 'razon__n', String(i + 1)),
      sueltas.length ? el('div', 'razon__cifras', sueltas.map((c) => {
        const num = el('strong', null, c.valor);
        num.dataset.valor = c.valor;
        return el('p', 'razon__cifra', num, el('span', null, c.texto));
      })) : null,
      tituloConCifra(r),
      el('p', 'razon__texto', r.texto));
  }));
  lista.querySelectorAll('.razon').forEach((li, i) => li.style.setProperty('--d', `${(i % 4) * 90}ms`));
  $('#material-frase').textContent = CIERRE.frase;
  $('#material-texto').textContent = CIERRE.texto;
  $('#material-llamado').textContent = CIERRE.llamado;
}

/** Cifras que "cuentan" hasta su valor al aparecer (+145.000, 12, ...). */
function animarCifras() {
  const cifras = $$('.razon [data-valor]');
  if (reducirMovimiento || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const final = e.target.dataset.valor;
      const m = final.match(/^(\D*)([\d.]+)(.*)$/);
      if (!m) return;
      const objetivo = parseInt(m[2].replace(/\./g, ''), 10);
      const t0 = performance.now(); const dur = 1400;
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const v = Math.round(objetivo * (1 - (1 - k) ** 3));
        e.target.textContent = `${m[1]}${v.toLocaleString('es-PY')}${m[3]}`;
        if (k < 1) requestAnimationFrame(paso); else e.target.textContent = final;
      };
      requestAnimationFrame(paso);
    });
  }, { threshold: 0.6 });
  cifras.forEach((c) => io.observe(c));
}

/* ═════════════════════ Compartir el PDF ═════════════════════ */
let pdfArchivo = null;
let pdfPromesa = null;
/** Descarga el PDF en segundo plano: así, al tocar "Compartir", ya está listo
 *  (Safari exige que share() se llame enseguida después del toque). */
function precargarPDF() {
  if (!pdfPromesa) {
    pdfPromesa = fetch(CONFIG.PDF_URL)
      .then((r) => { if (!r.ok) throw new Error('pdf'); return r.blob(); })
      .then((b) => { pdfArchivo = new File([b], CONFIG.PDF_NOMBRE, { type: 'application/pdf' }); return pdfArchivo; })
      .catch((e) => { pdfPromesa = null; throw e; });
  }
  return pdfPromesa;
}

const puedeCompartirArchivos = () => {
  try {
    const prueba = new File(['x'], 'prueba.pdf', { type: 'application/pdf' });
    return !!(navigator.canShare && navigator.canShare({ files: [prueba] }));
  } catch { return false; }
};

function descargarPDF() {
  const a = el('a');
  a.href = CONFIG.PDF_URL; a.download = CONFIG.PDF_NOMBRE;
  document.body.append(a); a.click(); a.remove();
}

async function compartirPDF() {
  const aviso = $('#compartir-aviso');
  aviso.textContent = '';
  if (!puedeCompartirArchivos()) {
    descargarPDF();
    avisar('Descargamos el PDF: adjuntalo en WhatsApp Web con el clip 📎');
    return;
  }
  try {
    const archivo = pdfArchivo || await precargarPDF();
    await navigator.share({ files: [archivo], title: 'Ayudanos a seguir ayudando', text: TEXTO_PDF });
  } catch (e) {
    if (e.name === 'AbortError') return; // el usuario cerró el menú
    if (e.name === 'NotAllowedError' && pdfArchivo) { aviso.textContent = 'Listo: tocá de nuevo "Compartir PDF".'; return; }
    descargarPDF();
    avisar('No se pudo abrir el menú de compartir: descargamos el PDF.');
  }
}

async function copiarTexto() {
  const texto = textoWhatsApp();
  const boton = $('#btn-copiar span');
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const ta = el('textarea'); ta.value = texto; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;top:0';
    document.body.append(ta); ta.select();
    try { document.execCommand('copy'); } finally { ta.remove(); }
  }
  boton.textContent = '¡Texto copiado!';
  avisar('Texto copiado: pegalo en un chat de WhatsApp.');
  setTimeout(() => { boton.textContent = 'Copiar como texto'; }, 2600);
}

function iniciarCompartir() {
  $('#btn-pdf').addEventListener('click', compartirPDF);
  $('#btn-copiar').addEventListener('click', copiarTexto);
  $('#btn-descargar').setAttribute('download', CONFIG.PDF_NOMBRE);
  if (!puedeCompartirArchivos()) {
    $('#btn-pdf').lastChild.textContent = 'Descargar para WhatsApp';
    $('#btn-descargar').hidden = true; // sería el mismo botón
    $('#compartir-ayuda').textContent = 'En la computadora el PDF se descarga: adjuntalo en WhatsApp Web con el clip 📎. Desde el celular, el botón lo adjunta directo.';
  }
  // Precargar cuando la sección se acerca a la pantalla
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { io.disconnect(); precargarPDF().catch(() => {}); }
    }, { rootMargin: '600px 0px' });
    io.observe($('#compartir'));
  }
}

/* ═════════════════════ Cronograma ═════════════════════ */
let faseActual = '';
export function marcarEtapa(fase, ganador) {
  if (fase === faseActual && fase !== 'ganador') return;
  faseActual = fase;
  const actual = ETAPAS[fase] ?? -1;
  $$('#etapas .etapa').forEach((li, i) => {
    const estado = i < actual ? 'hecha' : i === actual ? 'actual' : 'proxima';
    li.dataset.estado = estado;
    li.toggleAttribute('aria-current', estado === 'actual');
    $('.etapa__estado', li).textContent = estado === 'hecha' ? 'Listo' : estado === 'actual' ? 'Ahora' : '';
  });
  const p = $('#etapa-ganadora');
  if (fase === 'ganador' && ganador?.alcancias?.length) {
    const nums = ganador.alcancias.map((a) => `Nº ${a.numero}`);
    p.textContent = nums.length > 1
      ? `¡Empate! Ganaron las alcancías ${nums.slice(0, -1).join(', ')} y ${nums[nums.length - 1]}. ¡Felicitaciones!`
      : `¡Ganó la alcancía ${nums[0]}! Felicitaciones a todo el equipo.`;
    // en esta etapa ya no hay nada "en curso": todo listo
    $$('#etapas .etapa').forEach((li) => { li.dataset.estado = 'hecha'; li.removeAttribute('aria-current'); });
    const ultima = $$('#etapas .etapa').pop();
    ultima.dataset.estado = 'ganadora';
    $('.etapa__estado', ultima).textContent = '¡Ganadora!';
  }
}

/* ═════════════════════ Datos del Drive ═════════════════════ */
export function pintarDatos(info) {
  if (!info) return;
  if (info.alcancias) $$('[data-dato="alcancias"]').forEach((n) => { n.textContent = String(info.alcancias); });
  if (info.personas) $$('[data-dato="personas"]').forEach((n) => { n.textContent = info.personas.toLocaleString('es-PY'); });
}

/* ═════════════════════ Preguntas frecuentes ═════════════════════ */
function iniciarPreguntas() {
  const abrirDesdeHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const d = id && document.getElementById(id);
    if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView({ block: 'center' }); }
  };
  abrirDesdeHash();
  addEventListener('hashchange', abrirDesdeHash);
  // animación suave al abrir
  $$('.faq details').forEach((d) => d.addEventListener('toggle', () => {
    if (d.open && !reducirMovimiento) d.querySelector('.faq__r')?.animate(
      [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }));
}

/* ═════════════════════ Enlaces comunes ═════════════════════ */
function iniciarEnlaces() {
  const msj = encodeURIComponent('Hola, tengo una consulta sobre el concurso Doná Visión 2026.');
  $$('[data-whatsapp]').forEach((a) => {
    a.href = `https://wa.me/${CONFIG.WHATSAPP}?text=${msj}`;
    a.target = '_blank'; a.rel = 'noopener';
    if (a.classList.contains('wa-link')) a.textContent = CONFIG.WHATSAPP_VISIBLE;
  });
  $$('[data-whatsapp-numero]').forEach((n) => { n.textContent = CONFIG.WHATSAPP_VISIBLE; });
  // "Buscar mi alcancía": subir y enfocar el buscador
  $$('[data-ir-buscador]').forEach((a) => a.addEventListener('click', (ev) => {
    ev.preventDefault();
    const q = $('#q');
    q.scrollIntoView({ behavior: reducirMovimiento ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => q.focus({ preventScroll: true }), reducirMovimiento ? 0 : 450);
  }));
}

export function iniciarSecciones() {
  pintarRazones();
  animarCifras();
  iniciarCompartir();
  iniciarPreguntas();
  iniciarEnlaces();
}
