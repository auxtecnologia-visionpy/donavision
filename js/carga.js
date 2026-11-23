// Pantalla de carga con versículo + animaciones de entrada de la página.
// Script clásico (no módulo): se ejecuta apenas se lee, para que la pantalla
// de carga muestre el versículo desde el primer instante.
(function () {
  'use strict';
  var V = window.VERSICULOS || [];
  var raiz = document.documentElement;
  var reducir = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Un versículo al azar en cada carga
  var elegido = V.length ? V[Math.floor(Math.random() * V.length)] : null;
  function actual() { return elegido; }

  /* ───────── Pantalla de carga ───────── */
  var carga = document.getElementById('carga');
  var inicio = Date.now();
  // Tiempo para leer el versículo con calma y ver la animación:
  // entre 6 y 9 segundos según el largo del texto (se puede saltar tocando).
  var largo = V.length ? actual().texto.length : 0;
  var MINIMO = Math.min(9000, Math.max(6000, 3000 + largo * 48));
  var MAXIMO = MINIMO + 4000; // si alguna imagen tarda demasiado

  if (carga && V.length) {
    document.getElementById('carga-texto').textContent = '«' + actual().texto + '»';
    document.getElementById('carga-cita').textContent = actual().cita;
  }
  if (carga) carga.style.setProperty('--min', MINIMO + 'ms');

  var cerrada = false;
  var cargo = false;
  function cerrar() {
    if (cerrada) return;
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', cerrar); return; }
    cerrada = true;
    raiz.classList.add('listo');
    if (!carga) return;
    carga.classList.add('carga--fuera');
    setTimeout(function () { if (carga.parentNode) carga.parentNode.removeChild(carga); }, reducir ? 50 : 900);
  }
  function intentar() { if (cargo && Date.now() - inicio >= MINIMO) cerrar(); }
  window.addEventListener('load', function () {
    cargo = true;
    setTimeout(intentar, Math.max(0, MINIMO - (Date.now() - inicio)));
  });
  setTimeout(cerrar, MAXIMO);
  if (carga) {
    carga.addEventListener('click', cerrar); // tocar para continuar
    document.addEventListener('keydown', function salto(ev) {
      if (!cerrada && (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Escape')) { ev.preventDefault(); cerrar(); }
      if (cerrada) document.removeEventListener('keydown', salto);
    });
  } else {
    raiz.classList.add('listo');
  }

  /* ───────── Aparición al hacer scroll ───────── */
  function iniciarRevelar() {
    var els = document.querySelectorAll('.revelar');
    if (!els.length || reducir || !('IntersectionObserver' in window)) return;
    raiz.classList.add('revelar-on');
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarRevelar);
  else iniciarRevelar();
})();
