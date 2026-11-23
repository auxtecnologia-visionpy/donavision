// Capa de datos: consulta la Aplicación web de Apps Script (producción)
// o, si no está configurada, un CSV local de prueba con la misma lógica.
import { CONFIG } from './config.js';

const MAX_RESULTADOS = 8;
const TITULOS = new Set(['dr', 'dra', 'lic', 'ing', 'prof']);

export function normalizar(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/).filter((t) => t && !TITULOS.has(t))
    .join(' ');
}

/** Puntaje de coincidencia; null si algún término no coincide. */
export function puntaje(tokensQuery, tokensNombre) {
  let total = 0;
  for (const [i, q] of tokensQuery.entries()) {
    let mejor = 0;
    for (const [j, t] of tokensNombre.entries()) {
      let p = 0;
      if (t === q) p = 3;
      else if (t.startsWith(q)) p = 2;
      if (p && j === i) p += 0.5; // mismo orden que en la planilla
      if (p > mejor) mejor = p;
    }
    if (!mejor) return null;
    total += mejor;
  }
  return total;
}

// ── Modo CSV (desarrollo) ────────────────────────────────────
function parsearCSV(texto) {
  const filas = [];
  let fila = [], campo = '', comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(campo); filas.push(fila); fila = []; campo = '';
    } else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter((f) => f.some((x) => x.trim()));
}

let cacheCSV = null;
async function cargarCSV() {
  if (cacheCSV) return cacheCSV;
  const r = await fetch(CONFIG.CSV_URL, { cache: 'no-store' });
  if (!r.ok) throw new Error('sin-datos');
  const filas = parsearCSV((await r.text()).replace(/^\ufeff/, ''));
  const enc = filas.shift().map((h) => normalizar(h));
  const col = (n) => enc.indexOf(n);
  const [cA, cN, cAr, cL] = [col('alcancia'), col('nombre'), col('area'), col('lider')];
  const personas = filas
    .filter((f) => (f[cN] || '').trim())
    .map((f) => ({
      alcancia: parseInt(f[cA], 10),
      nombre: f[cN].trim().replace(/\s+/g, ' '),
      area: (f[cAr] || '').trim(),
      esLider: /^(si|x|true|1)$/.test(normalizar(f[cL] || '')),
    }))
    .map((p) => ({ ...p, tokens: normalizar(p.nombre).split(' ') }));
  const equipos = new Map();
  for (const p of personas) {
    if (!equipos.has(p.alcancia)) equipos.set(p.alcancia, []);
    equipos.get(p.alcancia).push(p);
  }
  for (const eq of equipos.values()) {
    eq.sort((a, b) => (b.esLider - a.esLider) || a.nombre.localeCompare(b.nombre, 'es'));
  }
  cacheCSV = { personas, equipos };
  return cacheCSV;
}

async function buscarLocal(q) {
  const { personas, equipos } = await cargarCSV();
  const tq = normalizar(q).split(' ').filter(Boolean);
  return personas
    .map((p) => ({ p, s: puntaje(tq, p.tokens) }))
    .filter((x) => x.s !== null)
    .sort((a, b) => b.s - a.s || a.p.nombre.localeCompare(b.p.nombre, 'es'))
    .slice(0, MAX_RESULTADOS)
    .map(({ p }) => {
      const eq = equipos.get(p.alcancia) || [];
      const lider = eq.find((x) => x.esLider);
      return {
        nombre: p.nombre, area: p.area, alcancia: p.alcancia, esLider: p.esLider,
        lider: lider ? { nombre: lider.nombre, area: lider.area } : null,
        equipo: eq.map((x) => ({ nombre: x.nombre, esLider: x.esLider })),
        total: eq.length,
      };
    });
}

// ── Modo API (producción) ────────────────────────────────────
async function buscarAPI(q, signal) {
  const url = new URL(CONFIG.API_URL);
  url.searchParams.set('q', q);
  const r = await fetch(url, { signal, redirect: 'follow' });
  if (!r.ok) throw new Error('red');
  const j = await r.json();
  if (!j.ok) throw Object.assign(new Error(j.error || 'error'), { visible: true });
  return j.resultados || [];
}

export const modo = () => (CONFIG.API_URL ? 'api' : 'csv');

// ── Datos generales: cantidad de alcancías/personas y alcancía ganadora ──
/**
 * {personas, alcancias, ganador: null | {alcancias:[{numero, lider}], mensaje}}
 * En producción sale de la planilla (hojas ALCANCIAS y RESULTADO).
 * En pruebas locales se calcula del CSV; la ganadora se simula con ?ganador=12 (o 12,27).
 */
export async function obtenerInfo(signal) {
  if (modo() === 'api') {
    const url = new URL(CONFIG.API_URL);
    url.searchParams.set('action', 'info');
    const r = await fetch(url, { signal, redirect: 'follow', cache: 'no-store' });
    if (!r.ok) throw new Error('red');
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'error');
    return { personas: j.personas, alcancias: j.alcancias, ganador: j.ganador || null };
  }
  const { personas, equipos } = await cargarCSV();
  const distintas = new Set(personas.map((p) => [...p.tokens].sort().join(' ')));
  const sim = new URLSearchParams(location.search).get('ganador');
  const nums = sim ? [...new Set((sim.match(/\d+/g) || []).map(Number))].filter((n) => equipos.has(n)) : [];
  const ganador = nums.length ? {
    alcancias: nums.map((n) => ({ numero: n, lider: equipos.get(n).find((x) => x.esLider)?.nombre || null })),
    mensaje: new URLSearchParams(location.search).get('mensaje') || '',
  } : null;
  return { personas: distintas.size, alcancias: equipos.size, ganador };
}

export async function buscar(q, signal) {
  const limpio = normalizar(q);
  if (limpio.replace(/\s/g, '').length < CONFIG.MIN_LETRAS) return [];
  return modo() === 'api' ? buscarAPI(q, signal) : buscarLocal(q);
}
