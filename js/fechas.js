// Cuenta regresiva y mensajes dinámicos de la campaña.
// Toda la lógica trabaja con la hora "de pared" de Paraguay (America/Asuncion),
// sin importar la zona horaria del dispositivo.
//
// Etapas (según las bases del concurso):
//   antes    → hasta el lunes 30/11
//   durante  → recolección, del 30/11 al lunes 14/12 a las 12:00
//   entrega  → los líderes llevan las alcancías a la Clínica Central (hasta el viernes 18/12, 12:00)
//   conteo   → viernes 18/12 por la tarde
//   espera   → después del conteo, mientras no se cargue la ganadora en la planilla
//   ganador  → apenas se carga la alcancía ganadora en la hoja RESULTADO del Drive

const DIA = 86400000;
const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Hora actual de Paraguay como milisegundos "UTC de pared". */
export function ahoraEn(zona, fecha = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(fecha).map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
}

/** Permite simular una fecha con ?hoy=2026-12-05 o ?hoy=2026-12-14T11:30 (para probar). */
export function ahoraSimulado(zona) {
  const q = new URLSearchParams(location.search).get('hoy');
  if (q) {
    const m = q.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
    if (m) {
      const base = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 9), +(m[5] || 0));
      // avanza con el reloj real para que el contador siga corriendo
      const t0 = performance.now();
      return () => base + (performance.now() - t0);
    }
  }
  return () => ahoraEn(zona);
}

/** '2026-12-14' o '2026-12-14T12:00' → ms "de pared". */
export function fechaISO(iso) {
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (!m) throw new Error(`Fecha inválida en config.js: ${iso}`);
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
}

const medianoche = (ms) => Math.floor(ms / DIA) * DIA;

export const textoFecha = (ms, conDia = true) => {
  const d = new Date(ms);
  const base = `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
  return conDia ? `${DIAS_SEMANA[d.getUTCDay()]} ${base}` : base;
};

/** '12:00' a partir de un instante. */
export const textoHora = (ms) => {
  const d = new Date(ms);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};

const plural = (n, uno, varios) => (n === 1 ? uno : varios);

/** Lista en castellano: [12] → "12" · [12, 27] → "12 y 27" · [3, 12, 27] → "3, 12 y 27". */
export const listaY = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

export function reloj(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${ss}`;
}

/**
 * Estado de la campaña para un instante dado.
 * @param {number} ahora  ms "de pared" de Paraguay
 * @param {{INICIO,CIERRE,ENTREGA_HASTA,CONTEO}} cfg
 * @param {{alcancias:{numero:number,lider:string|null}[], mensaje:string}|null} ganador
 * @returns {{fase, numero, etiqueta, titulo, detalle, dia, totalDias, relojHasta, relojTexto}}
 */
export function estadoCampania(ahora, cfg, ganador = null) {
  const inicio = fechaISO(cfg.INICIO);
  const cierre = fechaISO(cfg.CIERRE);
  const entregaHasta = fechaISO(cfg.ENTREGA_HASTA);
  const conteo = medianoche(fechaISO(cfg.CONTEO));
  const hoy = medianoche(ahora);
  const diaInicio = medianoche(inicio);
  const diaCierre = medianoche(cierre);
  const totalDias = Math.round((diaCierre - diaInicio) / DIA) + 1;
  const hoyTexto = textoFecha(hoy);
  const horaCierre = textoHora(cierre);
  const horaEntrega = textoHora(entregaHasta);
  const e = { totalDias, hoyTexto, dia: 0, relojHasta: null, relojTexto: '' };

  if (ganador && ganador.alcancias && ganador.alcancias.length) {
    const nums = ganador.alcancias.map((a) => a.numero);
    const varias = nums.length > 1;
    e.fase = 'ganador';
    e.numero = varias ? nums.join(' · ') : String(nums[0]);
    e.etiqueta = varias ? 'alcancías ganadoras' : 'alcancía ganadora';
    e.titulo = varias ? `¡Empate! Ganan las alcancías Nº ${listaY(nums)}` : `¡Felicitaciones, Alcancía Nº ${nums[0]}!`;
    e.detalle = ganador.mensaje || 'Gracias a todos por sumarse. ¡Juntos devolvemos la vista!';
    return e;
  }

  if (ahora < inicio) {
    const n = Math.round((diaInicio - hoy) / DIA);
    e.fase = 'antes';
    e.numero = String(n);
    e.etiqueta = plural(n, 'día para empezar', 'días para empezar');
    e.detalle = `Arranca el ${textoFecha(inicio)}`;
    if (n <= 1) {
      e.titulo = '¡Mañana arranca la campaña!';
      e.relojHasta = inicio; e.relojTexto = 'Arranca en';
    } else if (n <= 3) e.titulo = `¡Ya casi! Faltan solo ${n} días`;
    else if (n === 7) e.titulo = '¡Falta una semana para arrancar!';
    else if (n === 14) e.titulo = '¡Faltan dos semanas para arrancar!';
    else if (n <= 10) e.titulo = `¡Ya faltan ${n} días!`;
    else e.titulo = `Faltan ${n} días para que arranque`;
    return e;
  }

  if (ahora < cierre) {
    const dia = Math.round((hoy - diaInicio) / DIA) + 1;
    const r = Math.round((diaCierre - hoy) / DIA); // días hasta el cierre
    const dow = new Date(hoy).getUTCDay();
    e.fase = 'durante';
    e.dia = dia;
    e.numero = r === 0 ? 'HOY' : String(r);
    e.etiqueta = r === 0 ? `cierra a las ${horaCierre}` : plural(r, 'día para el cierre', 'días para el cierre');
    e.detalle = `Hoy es ${hoyTexto} · Día ${dia} de ${totalDias}`;
    if (r === 0) {
      e.titulo = `¡Hoy cierra la recolección a las ${horaCierre}!`;
      e.relojHasta = cierre; e.relojTexto = 'Cierra en';
    } else if (dia === 1) e.titulo = '¡Ya es el día! Hoy arranca la campaña';
    else if (r === 1) e.titulo = `¡Mañana cierra a las ${horaCierre}! Es el último empujón`;
    else if (r <= 3) e.titulo = `¡Últimos días! Ya faltan ${r}`;
    else if (dia === Math.ceil(totalDias / 2)) e.titulo = `¡Mitad de camino! Ya faltan ${r} días`;
    else if (r === 7) e.titulo = '¡Falta una semana para el cierre!';
    else if (dow === 0 || dow === 6) e.titulo = `Finde solidario: ya faltan ${r} días`;
    else e.titulo = `Ya faltan ${r} días`;
    return e;
  }

  if (ahora < entregaHasta) {
    const diaEntrega = medianoche(entregaHasta);
    const r = Math.round((diaEntrega - hoy) / DIA);
    e.fase = 'entrega';
    e.numero = r === 0 ? 'HOY' : String(r);
    e.etiqueta = r === 0 ? `vence a las ${horaEntrega}` : plural(r, 'día para entregar', 'días para entregar');
    e.detalle = `Los líderes llevan la alcancía cerrada a la Clínica Central (Fundraising) hasta el ${textoFecha(entregaHasta)} a las ${horaEntrega}.`;
    if (r === 0) {
      e.titulo = `¡Hoy vence la entrega de alcancías a las ${horaEntrega}!`;
      e.relojHasta = entregaHasta; e.relojTexto = 'Vence en';
    } else if (hoy === diaCierre) e.titulo = '¡Cerró la recolección! Ahora, a entregar las alcancías';
    else e.titulo = 'Líderes: a entregar las alcancías';
    return e;
  }

  if (hoy <= conteo) {
    e.fase = 'conteo';
    e.numero = 'HOY';
    e.etiqueta = 'conteo oficial';
    e.titulo = 'Esta tarde es el conteo oficial';
    e.detalle = 'Se abren las alcancías en la Clínica Central, a cargo de Fundraising y Administración. ¡Pronto sabremos cuál ganó!';
    return e;
  }

  e.fase = 'espera';
  e.numero = '♥';
  e.etiqueta = 'gracias por sumarte';
  e.titulo = '¡Gracias! Pronto anunciamos la alcancía ganadora';
  e.detalle = `El conteo oficial fue el ${textoFecha(conteo)}. Juntos devolvemos la vista.`;
  return e;
}

/** Índice de la etapa del cronograma en curso (0 recolección · 1 entrega · 2 conteo · 3 anuncio). */
export const ETAPAS = { antes: -1, durante: 0, entrega: 1, conteo: 2, espera: 3, ganador: 4 };
