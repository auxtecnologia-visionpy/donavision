// ─────────────────────────────────────────────────────────────
//  "¡Ayudanos a seguir ayudando!" — material para compartir con donantes
//  Fuente única: de acá salen las tarjetas de la web, el texto para
//  WhatsApp y el PDF (herramientas/generar_material.py).
//  Texto aprobado por Fundraising: no cambiar cifras sin confirmar.
// ─────────────────────────────────────────────────────────────

export const TITULO = '¡Ayudanos a seguir ayudando!';
export const SUBTITULO = '¿Por qué donar a Fundación Visión?';

// cifras: [{ valor, texto }] destacadas en grande · icono: id del <symbol>
export const RAZONES = [
  {
    emoji: '👁️', icono: 'i-ojo',
    titulo: '+145.000 cirugías oculares en 34 años.',
    texto: 'Cada una es una persona que volvió a trabajar, a valerse por sí misma y a reconocer a sus seres queridos.',
    cifras: [{ valor: '+145.000', texto: 'cirugías oculares en 34 años' }],
  },
  {
    emoji: '🤝', icono: 'i-manos',
    titulo: 'La falta de dinero no debería significar perder la vista.',
    texto: 'Por eso ofrecemos consultas, cirugías y tratamientos subsidiados y, muchas veces, totalmente exonerados.',
  },
  {
    emoji: '🚐', icono: 'i-camioneta',
    titulo: 'Vamos a buscar a quienes no pueden llegar.',
    texto: 'Recorremos miles de kilómetros cada año con campañas quirúrgicas, clínicas móviles y consultorios móviles, hasta ciudades, asentamientos y comunidades donde hay personas sin acceso a la salud.',
  },
  {
    emoji: '📍', icono: 'i-pin',
    titulo: 'Presentes en todo el país:',
    texto: 'más de 150 ciudades visitadas, con 12 clínicas y 3 unidades móviles, desde Ciudad del Este hasta el Chaco, pasando por Pilar y Coronel Oviedo.',
    cifras: [{ valor: '+150', texto: 'ciudades' }, { valor: '12', texto: 'clínicas' }, { valor: '3', texto: 'unidades móviles' }],
  },
  {
    emoji: '🏥', icono: 'i-crecer',
    titulo: 'Un récord histórico en 2025: más de 340.000 atenciones.',
    texto: 'Un 13% más que el año anterior. Cada vez ayudamos a más gente.',
    cifras: [{ valor: '+340.000', texto: 'atenciones en 2025' }],
  },
  {
    emoji: '👶', icono: 'i-bebe',
    titulo: 'También cuidamos a los más chiquitos.',
    texto: 'En 2025 atendimos a más de 700 bebés prematuros y a más de 10.000 niños y adolescentes con problemas de visión. Lanzamos un consultorio móvil que llega a escuelas y comunidades.',
    cifras: [{ valor: '+700', texto: 'bebés prematuros' }, { valor: '+10.000', texto: 'niños y adolescentes' }],
  },
  {
    emoji: '🧰', icono: 'i-botiquin',
    titulo: 'Salud integral, no solo para los ojos.',
    texto: 'Además de oftalmología tenemos programas de salud auditiva, salud bucal, diabetes y prediabetes, e inclusión de personas con discapacidad.',
  },
  {
    emoji: '🧑‍⚕️', icono: 'i-birrete',
    titulo: 'Formamos a los médicos del futuro.',
    texto: 'Somos hospital escuela, y especialistas formados aquí atienden a pacientes en todo el país.',
  },
];

export const CIERRE = {
  frase: 'Lo que dura un instante para vos, dura toda la vida para ellos.',
  texto: 'Con una moneda, un billete o una charla con tus conocidos, podés ser parte de que alguien vuelva a ver.',
  llamado: '¡Sumate, y sumá a tus conocidos!',
};

/** Texto completo con formato de WhatsApp (*negrita*, _cursiva_). */
export function textoWhatsApp() {
  return [
    `*${TITULO}*`,
    '',
    `*${SUBTITULO}*`,
    '',
    ...RAZONES.map((r, i) => `${i + 1}. ${r.emoji} *${r.titulo}* ${r.texto}`),
    '',
    `_*${CIERRE.frase}*_`,
    `_${CIERRE.texto}_`,
    `*${CIERRE.llamado}*`,
  ].join('\n');
}

/** Mensaje corto que acompaña al PDF. */
export const TEXTO_PDF = `💙 *${TITULO}* Te comparto por qué apoyo a Fundación Visión: con una moneda o un billete podés ser parte de que alguien vuelva a ver.`;
