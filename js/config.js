// ─────────────────────────────────────────────────────────────
//  CONFIGURACIÓN DE LA CAMPAÑA — es lo único que hace falta tocar
// ─────────────────────────────────────────────────────────────
export const CONFIG = {
  // URL de la Aplicación web de Google Apps Script (termina en /exec).
  // Ver apps-script/LEEME.md. Mientras esté vacía, la página usa el CSV de prueba local.
  API_URL: 'https://script.google.com/macros/s/AKfycbxiAF3eKrhoBUROZsCkEptUTJLVOG8u0axEcjmYlhDYGTo_vWwXhCY02K_-U1YLTJns/exec',

  // Solo para pruebas locales (no se sube a GitHub). Se ignora si API_URL tiene valor.
  CSV_URL: 'dev-data/alcancias.csv',

  // Cronograma del concurso (hora de Paraguay). Formato 'AAAA-MM-DD' o 'AAAA-MM-DDTHH:MM'.
  INICIO: '2026-11-30T00:00',        // arranca la recolección
  CIERRE: '2026-12-14T12:00',        // termina la recolección
  ENTREGA_HASTA: '2026-12-18T12:00', // límite para llevar las alcancías a la Clínica Central
  CONTEO: '2026-12-18',              // conteo oficial (por la tarde)
  ZONA_HORARIA: 'America/Asuncion',

  // WhatsApp del Departamento de Fundraising
  WHATSAPP: '595982113996',          // formato internacional, sin + ni espacios
  WHATSAPP_VISIBLE: '0982 113996',

  // A quién recurrir si alguien no aparece en la lista
  CONTACTO: 'tu líder o el Departamento de Fundraising',

  // Material para compartir con donantes (PDF generado con herramientas/generar_material.py)
  PDF_URL: 'material/ayudanos-a-seguir-ayudando.pdf',
  PDF_NOMBRE: 'Ayudanos a seguir ayudando - Fundación Visión.pdf',

  // Mínimo de letras para buscar
  MIN_LETRAS: 3,
};
