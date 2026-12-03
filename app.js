/* ==========================================================================
   CATÁLOGO DE ENLACES · app.js
   --------------------------------------------------------------------------
   ▼▼▼ ÚNICO PASO DE CONFIGURACIÓN ▼▼▼
   Pega abajo la URL de tu Apps Script implementado como aplicación web
   (es la URL que termina en /exec) y recarga la página.
   ========================================================================== */

const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzL4gGx9a9RxoZh4e_yiweRVTB4Jg4RZSNMVPm2iW6PBd3-vv_zUSij3qPXykNMtJA2/exec'; // Ej.: 'https://script.google.com/macros/s/AKfycb…/exec'

/* --------------------------------------------------------------------------
   Datos de ejemplo: sirven para probar el diseño ANTES de conectar la hoja.
   Aparecen solo en pantalla (no se guardan en ningún sitio).
   -------------------------------------------------------------------------- */
const DEMO_DATA = [
  { id: 'demo-1', categoria: 'Desarrollo', titulo: 'GitHub', descripcion: 'Alojamiento de repositorios y colaboración en código.', enlace: 'https://github.com' },
  { id: 'demo-2', categoria: 'Desarrollo', titulo: 'MDN Web Docs', descripcion: 'Documentación oficial de HTML, CSS y JavaScript.', enlace: 'https://developer.mozilla.org' },
  { id: 'demo-3', categoria: 'Desarrollo', titulo: 'Stack Overflow', descripcion: 'Preguntas y respuestas para programadores.', enlace: 'https://stackoverflow.com' },
  { id: 'demo-4', categoria: 'Diseño', titulo: 'Figma', descripcion: 'Diseño de interfaces y prototipado colaborativo en la nube.', enlace: 'https://www.figma.com' },
  { id: 'demo-5', categoria: 'Diseño', titulo: 'Tailwind CSS', descripcion: 'Framework de CSS con clases de utilidad para crear diseños rápidamente.', enlace: 'https://tailwindcss.com' },
  { id: 'demo-6', categoria: 'Productividad', titulo: 'Notion', descripcion: 'Espacio de trabajo todo en uno: notas, wikis y bases de datos.', enlace: 'https://www.notion.so' },
  { id: 'demo-7', categoria: 'Productividad', titulo: 'Trello', descripcion: 'Tableros Kanban para organizar tareas y proyectos.', enlace: 'https://trello.com' }
];

/* ==========================================================================
   CONTROL DE ACCESO (pantalla de bloqueo)
   --------------------------------------------------------------------------
   La semilla secreta es compartida con el archivo local "generador-acceso.html"
   (que NO debe subirse al repositorio). El código que muestra la página se
   calcula con el navegador, el dispositivo, la hora exacta (con milisegundos)
   y la fecha; la contraseña es la transformación secreta de ese código.
   Si cambias la semilla, cámbiala IGUAL en ambos archivos.
   ========================================================================== */

const SECRET_SEED = [67, 65, 84, 65, 76, 79, 71, 79, 45, 50, 48, 50, 54, 45, 78, 69, 66, 85, 76, 65, 45, 55, 55, 51, 49]
  .map((c) => String.fromCharCode(c)).join('');
const LS_KEY = 'catalogo_enlaces_acceso';
const AUTH_TOKEN = codeFromHash(SECRET_SEED + '|token-acceso-local', 12); // se guarda en localStorage al desbloquear

/* Hash FNV-1a de 32 bits (idéntico en generador-acceso.html) */
function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* Deriva un código decimal de `len` dígitos a partir de un texto */
function codeFromHash(str, len) {
  let out = '';
  let i = 0;
  while (out.length < len) {
    out += String(strHash(str + '::' + i) % 100000000).padStart(8, '0');
    i++;
  }
  return out.slice(0, len);
}

/* Huella del navegador y del dispositivo */
function fingerprintStr() {
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (err) { tz = ''; }
  return [
    navigator.userAgent || '',
    navigator.platform || '',
    navigator.language || '',
    (screen && screen.width ? screen.width : 0) + 'x' + (screen && screen.height ? screen.height : 0),
    tz
  ].join('|');
}

/* Fecha de hoy (año-mes-día) */
function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

/* Código de 10 dígitos: navegador + dispositivo + hora con milisegundos + fecha */
function generateChallenge() {
  const ahora = new Date();
  const entrada = [fingerprintStr(), String(ahora.getTime()), todayStr()].join('|');
  return codeFromHash(entrada, 10);
}

/* Contraseña (10 dígitos) asociada a un código — misma lógica en el generador */
function passwordFromChallenge(code) {
  return codeFromHash(SECRET_SEED + '|' + String(code || '').trim(), 10);
}

/* ==========================================================================
   CATEGORÍAS PREDEFINIDAS (selector del formulario — editables a gusto)
   ========================================================================== */

const CATEGORIES = [
  'General',
  'Desarrollo', 'Programación', 'Documentación', 'Tecnología', 'Inteligencia Artificial',
  'Diseño', 'Fotografía', 'Arte', 'Blogs', 'Noticias',
  'Educación', 'Cursos', 'Tutoriales', 'Idiomas', 'Libros',
  'Productividad', 'Herramientas', 'Trabajo', 'Empleo', 'Freelance',
  'Marketing', 'Ventas', 'Emprendimiento', 'Negocios', 'Finanzas',
  'Inversiones', 'Bancos', 'Compras', 'Ofertas', 'Inmobiliaria',
  'Salud', 'Fitness', 'Nutrición', 'Cocina', 'Recetas',
  'Viajes', 'Turismo', 'Hoteles', 'Transporte', 'Entretenimiento',
  'Películas', 'Series', 'Música', 'Videojuegos', 'Deportes',
  'Lectura', 'Ciencia', 'Historia', 'Hogar', 'Mascotas',
  'Moda', 'Belleza', 'Legal', 'Gobierno', 'Servicios',
  'Eventos', 'Comunidad', 'Favoritos', 'Redes Sociales', 'Otros'
];

/* Rellena el <select> del formulario: «General» primero y el resto A-Z */
function populateCategorySelect() {
  const rest = CATEGORIES.slice(1).sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
  els.fCategoria.innerHTML = ['General'].concat(rest)
    .map((c) => '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>')
    .join('');
}

/* ==========================================================================
   COMUNICACIÓN CON APPS SCRIPT
   ========================================================================== */

/* Convierte "dominio.com" en "https://dominio.com" */
function ensureUrl(u) {
  const t = String(u || '').trim();
  if (!t) return '';
  return /^https?:\/\//i.test(t) ? t : 'https://' + t;
}

/* Parsea la respuesta del servidor y lanza errores claros */
async function parseResponse(res) {
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error('La respuesta del servidor no es JSON válido. Revisa que la URL sea la del despliegue (/exec) y que hayas implementado la app web.');
  }
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || ('Error del servidor (HTTP ' + res.status + ').'));
  }
  return data;
}

/* GET ?action=list → devuelve todos los elementos */
async function apiList() {
  const res = await fetch(APPS_SCRIPT_URL + '?action=list', { method: 'GET', redirect: 'follow' });
  return parseResponse(res);
}

/* POST { action: add | update | delete, … } */
async function apiRequest(payload) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    // text/plain evita el "preflight" de CORS, que Apps Script no admite.
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow'
  });
  return parseResponse(res);
}

/* ==========================================================================
   ESTADO Y REFERENCIAS
   ========================================================================== */

const state = {
  items: [],        // todos los elementos traídos de la hoja (o de la demo)
  loading: false,   // true mientras se carga la lista
  editingId: null,  // id del elemento que se está editando (null = nuevo)
  deleteId: null,   // id pendiente de confirmar el borrado
  demoMode: false   // true mientras se muestran datos de ejemplo
};

const $ = (sel) => document.querySelector(sel);
const els = {
  banner: $('#banner'),
  btnDemo: $('#btn-demo'),
  search: $('#search-input'),
  btnNew: $('#btn-new'),
  stats: $('#stats'),
  content: $('#content'),
  modal: $('#modal'),
  modalTitle: $('#modal-title'),
  form: $('#form'),
  fId: $('#f-id'),
  fCategoria: $('#f-categoria'),
  fTitulo: $('#f-titulo'),
  fDescripcion: $('#f-descripcion'),
  fEnlace: $('#f-enlace'),
  formError: $('#form-error'),
  btnSave: $('#btn-save'),
  confirmModal: $('#confirm-modal'),
  confirmText: $('#confirm-text'),
  btnConfirmDelete: $('#btn-confirm-delete'),
  btnConfirmCancel: $('#btn-confirm-cancel'),
  toast: $('#toast'),
  toastBox: $('#toast-box'),
  toastMsg: $('#toast-msg'),
  toastIcon: $('#toast-icon'),
  lock: $('#lock'),
  lockCard: $('#lock-card'),
  lockChallenge: $('#lock-challenge'),
  lockCopy: $('#lock-copy'),
  lockForm: $('#lock-form'),
  lockPassword: $('#lock-password'),
  lockError: $('#lock-error')
};

/* ==========================================================================
   ICONOS (SVG inline)
   ========================================================================== */

function svg(paths, cls) {
  return '<svg xmlns="http://www.w3.org/2000/svg" class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
}

const P = {
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>'
};

const SPINNER = svg('<path d="M21 12a9 9 0 1 1-6.219-8.56"/>', 'h-4 w-4 animate-spin');

/* ==========================================================================
   COLORES POR CATEGORÍA (estables según el nombre)
   ========================================================================== */

const DOT_COLORS = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-sky-500', 'bg-rose-500', 'bg-violet-500', 'bg-teal-500', 'bg-orange-500', 'bg-fuchsia-500', 'bg-cyan-500'];
const CHIP_COLORS = [
  'bg-indigo-50 text-indigo-700 ring-indigo-200',
  'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'bg-amber-50 text-amber-700 ring-amber-200',
  'bg-sky-50 text-sky-700 ring-sky-200',
  'bg-rose-50 text-rose-700 ring-rose-200',
  'bg-violet-50 text-violet-700 ring-violet-200',
  'bg-teal-50 text-teal-700 ring-teal-200',
  'bg-orange-50 text-orange-700 ring-orange-200',
  'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200',
  'bg-cyan-50 text-cyan-700 ring-cyan-200'
];

function colorIndex(name) {
  let h = 0;
  const s = String(name || '').toLowerCase();
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % DOT_COLORS.length;
}

/* ==========================================================================
   INICIALIZACIÓN
   ========================================================================== */

let currentChallenge = '';

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  bindLockEvents();
  if (isUnlocked()) {
    startApp();
  } else {
    showLock();
  }
});

/* Arranca la aplicación una vez superado el bloqueo */
function startApp() {
  hideLock();
  if (APPS_SCRIPT_URL) {
    loadItems();
  } else {
    // Sin URL configurada: aviso + pantalla de espera
    els.banner.classList.remove('hidden');
    els.content.innerHTML = waitingConfigHtml();
  }
}

function bindEvents() {
  els.search.addEventListener('input', () => { if (!state.loading) render(); });
  els.btnNew.addEventListener('click', () => openModal(null));
  els.btnDemo.addEventListener('click', loadDemo);
  els.form.addEventListener('submit', onSubmit);
  els.modal.addEventListener('click', (e) => { if (e.target.closest('[data-close-modal]')) closeModal(); });
  els.confirmModal.addEventListener('click', (e) => { if (e.target.closest('[data-close-confirm]')) closeConfirm(); });
  els.btnConfirmCancel.addEventListener('click', closeConfirm);
  els.btnConfirmDelete.addEventListener('click', onDeleteConfirmed);
  els.content.addEventListener('click', onContentClick);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); closeConfirm(); }
  });
}

/* Delegación de eventos sobre el contenido */
function onContentClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  if (action === 'edit') {
    const item = state.items.find((it) => it.id === id);
    if (item) openModal(item);
  } else if (action === 'delete') {
    const item = state.items.find((it) => it.id === id);
    if (item) openConfirm(item);
  } else if (action === 'retry') {
    loadItems();
  } else if (action === 'demo') {
    loadDemo();
  } else if (action === 'create-first') {
    openModal(null);
  } else if (action === 'clear-search') {
    els.search.value = '';
    render();
  }
}

/* ==========================================================================
   PANTALLA DE BLOQUEO
   ========================================================================== */

function isUnlocked() {
  try {
    return localStorage.getItem(LS_KEY) === AUTH_TOKEN;
  } catch (err) {
    return false;
  }
}

function showLock() {
  // El código se mantiene estable en esta pestaña hasta desbloquear o cerrarla
  let code = '';
  try { code = sessionStorage.getItem(LS_KEY + '_reto') || ''; } catch (err) { code = ''; }
  if (!/^\d{10}$/.test(code)) {
    code = generateChallenge();
    try { sessionStorage.setItem(LS_KEY + '_reto', code); } catch (err) { /* sin almacenamiento */ }
  }
  currentChallenge = code;

  els.lockChallenge.textContent = formatCodeDigits(currentChallenge);
  els.lockPassword.value = '';
  lockShowError('');
  els.lock.classList.remove('hidden');
  setTimeout(() => els.lockPassword.focus(), 120);
}

function hideLock() {
  els.lock.classList.add('hidden');
  try { sessionStorage.removeItem(LS_KEY + '_reto'); } catch (err) { /* sin almacenamiento */ }
}

function bindLockEvents() {
  els.lockPassword.addEventListener('input', () => {
    // Solo dígitos, máximo 10
    const clean = els.lockPassword.value.replace(/\D/g, '').slice(0, 10);
    if (clean !== els.lockPassword.value) els.lockPassword.value = clean;
    if (clean.length === 10) lockShowError('');
  });

  els.lockForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = els.lockPassword.value.replace(/\D/g, '');
    if (entered.length !== 10) {
      lockShowError('La contraseña debe tener exactamente 10 dígitos.');
      return;
    }
    if (entered === passwordFromChallenge(currentChallenge)) {
      try { localStorage.setItem(LS_KEY, AUTH_TOKEN); } catch (err) { /* sin almacenamiento */ }
      startApp();
      showToast('Acceso concedido', 'success');
    } else {
      lockShowError('Contraseña incorrecta. Genera la correcta con tu generador local.');
      els.lockPassword.value = '';
      els.lockPassword.focus();
      els.lockCard.classList.remove('shake');
      void els.lockCard.offsetWidth; // reinicia la animación
      els.lockCard.classList.add('shake');
    }
  });

  els.lockCopy.addEventListener('click', async () => {
    const ok = await copyText(currentChallenge);
    els.lockCopy.textContent = ok ? 'Copiado' : 'No se pudo copiar';
    setTimeout(() => { els.lockCopy.textContent = 'Copiar código'; }, 1600);
  });
}

function lockShowError(msg) {
  if (msg) {
    els.lockError.textContent = msg;
    els.lockError.classList.remove('hidden');
  } else {
    els.lockError.classList.add('hidden');
  }
}

/* Muestra el código agrupado en pares: 12 34 56 78 90 */
function formatCodeDigits(code) {
  return code.replace(/(\d{2})(?=\d)/g, '$1 ');
}

/* Copia al portapapeles con respaldo para contextos sin permiso */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (err2) {
      return false;
    }
  }
}

/* ==========================================================================
   CARGA DE DATOS
   ========================================================================== */

async function loadItems() {
  state.loading = true;
  renderSkeleton();
  try {
    const data = await apiList();
    state.items = (data.items || []).map((it) => ({
      id: String(it.id === undefined || it.id === null ? '' : it.id),
      categoria: String(it.categoria || '').trim() || 'General',
      titulo: String(it.titulo || ''),
      descripcion: String(it.descripcion || ''),
      enlace: String(it.enlace || '')
    }));
    state.demoMode = false;
    state.loading = false;
    render();
  } catch (err) {
    state.loading = false;
    renderError(err.message);
  }
}

function loadDemo() {
  state.items = DEMO_DATA.map((it) => Object.assign({}, it));
  state.demoMode = true;
  render();
  showToast('Datos de ejemplo cargados (no se guardan)', 'info');
}

/* ==========================================================================
   RENDERIZADO
   ========================================================================== */

function render() {
  const rawQuery = els.search.value.trim();
  const q = normalizeText(rawQuery);

  // Filtrar por búsqueda (título + descripción + categoría)
  let filtered = state.items;
  if (q) {
    filtered = state.items.filter((it) =>
      normalizeText(it.titulo + ' ' + it.descripcion + ' ' + it.categoria).includes(q)
    );
  }

  // Estadísticas
  const total = state.items.length;
  const catsTotal = new Set(state.items.map((it) => it.categoria)).size;
  const statsText = total + (total === 1 ? ' enlace · ' : ' enlaces · ') + catsTotal + (catsTotal === 1 ? ' categoría' : ' categorías');
  els.stats.innerHTML = escapeHtml(statsText) + (state.demoMode ? ' · <span class="font-semibold text-amber-600">datos de ejemplo</span>' : '');
  els.stats.classList.toggle('hidden', total === 0 && !state.demoMode);

  // Estados vacíos
  if (filtered.length === 0) {
    els.content.innerHTML = q ? noResultsHtml() : emptyHtml();
    return;
  }

  // Agrupar por categoría
  const groups = new Map();
  for (const it of filtered) {
    if (!groups.has(it.categoria)) groups.set(it.categoria, []);
    groups.get(it.categoria).push(it);
  }

  // Ordenar: categorías A-Z y, dentro de cada una, títulos A-Z
  const sortedCats = Array.from(groups.keys()).sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));

  const html = sortedCats.map((cat) => {
    const items = groups.get(cat).sort((a, b) => a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' }));
    const ci = colorIndex(cat);
    const cards = items.map(cardHtml).join('');
    return (
      '<section class="mb-8">' +
        '<div class="mb-3 flex items-center gap-2.5">' +
          '<span class="h-2.5 w-2.5 rounded-full ' + DOT_COLORS[ci] + '"></span>' +
          '<h2 class="text-base font-bold tracking-tight text-slate-900">' + escapeHtml(cat) + '</h2>' +
          '<span class="rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ' + CHIP_COLORS[ci] + '">' + items.length + '</span>' +
        '</div>' +
        '<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">' + cards + '</div>' +
      '</section>'
    );
  }).join('');

  els.content.innerHTML = html;
}

function cardHtml(it) {
  const url = ensureUrl(it.enlace);
  const host = hostOf(url);
  return (
    '<article class="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg">' +
      '<div class="flex items-start justify-between gap-2">' +
        '<h3 class="min-w-0 break-words text-sm font-bold leading-snug text-slate-900">' + escapeHtml(it.titulo) + '</h3>' +
        '<div class="flex shrink-0 gap-1">' +
          '<button type="button" data-action="edit" data-id="' + escapeHtml(it.id) + '" title="Editar" aria-label="Editar ' + escapeHtml(it.titulo) + '"' +
            ' class="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600">' + svg(P.pencil, 'h-4 w-4') + '</button>' +
          '<button type="button" data-action="delete" data-id="' + escapeHtml(it.id) + '" title="Eliminar" aria-label="Eliminar ' + escapeHtml(it.titulo) + '"' +
            ' class="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600">' + svg(P.trash, 'h-4 w-4') + '</button>' +
        '</div>' +
      '</div>' +
      (it.descripcion
        ? '<p class="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600 line-clamp-3">' + escapeHtml(it.descripcion) + '</p>'
        : '<p class="mt-1.5 text-sm italic text-slate-400">Sin descripción</p>') +
      '<div class="mt-4 flex items-center justify-between gap-2 pt-1">' +
        '<span class="truncate text-xs text-slate-400" title="' + escapeHtml(host) + '">' + escapeHtml(host) + '</span>' +
        '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer"' +
          ' class="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-600">' +
          'Abrir ' + svg(P.external, 'h-3.5 w-3.5') +
        '</a>' +
      '</div>' +
    '</article>'
  );
}

function emptyHtml() {
  return (
    '<div class="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">' +
      '<div class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-400">' + svg(P.inbox, 'h-7 w-7') + '</div>' +
      '<p class="mt-4 font-bold text-slate-900">Aún no hay elementos</p>' +
      '<p class="mt-1 text-sm text-slate-500">Agrega el primero con el botón «Nuevo» y aparecerá aquí, ordenado por su categoría.</p>' +
      '<button type="button" data-action="create-first"' +
        ' class="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow transition hover:bg-indigo-700">' +
        svg(P.plus, 'h-4 w-4') + ' Crear el primero</button>' +
    '</div>'
  );
}

function noResultsHtml() {
  return (
    '<div class="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">' +
      '<div class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-400">' + svg(P.inbox, 'h-7 w-7') + '</div>' +
      '<p class="mt-4 font-bold text-slate-900">Sin resultados</p>' +
      '<p class="mt-1 text-sm text-slate-500">Ningún elemento coincide con «' + escapeHtml(els.search.value.trim()) + '».</p>' +
      '<button type="button" data-action="clear-search"' +
        ' class="mt-5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Limpiar búsqueda</button>' +
    '</div>'
  );
}

function renderError(message) {
  els.stats.classList.add('hidden');
  els.content.innerHTML = (
    '<div class="rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-6">' +
      '<div class="flex items-start gap-3">' +
        '<span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-100 text-red-600">' + svg(P.alert, 'h-5 w-5') + '</span>' +
        '<div class="min-w-0">' +
          '<p class="font-bold text-red-900">No se pudo cargar la lista</p>' +
          '<p class="mt-1 break-words text-sm text-red-800">' + escapeHtml(message) + '</p>' +
          '<button type="button" data-action="retry"' +
            ' class="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow transition hover:bg-red-700">Reintentar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function renderSkeleton() {
  els.stats.classList.add('hidden');
  const card =
    '<div class="rounded-xl border border-slate-200 bg-white p-5">' +
      '<div class="skeleton h-4 w-2/3 rounded"></div>' +
      '<div class="skeleton mt-3 h-3 w-full rounded"></div>' +
      '<div class="skeleton mt-2 h-3 w-5/6 rounded"></div>' +
      '<div class="mt-4 flex items-center justify-between">' +
        '<div class="skeleton h-3 w-24 rounded"></div>' +
        '<div class="skeleton h-7 w-16 rounded-lg"></div>' +
      '</div>' +
    '</div>';
  els.content.innerHTML = (
    '<div class="mb-8">' +
      '<div class="mb-3 flex items-center gap-2.5">' +
        '<div class="skeleton h-2.5 w-2.5 rounded-full"></div>' +
        '<div class="skeleton h-4 w-36 rounded"></div>' +
        '<div class="skeleton h-5 w-8 rounded-full"></div>' +
      '</div>' +
      '<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">' + card + card + card + '</div>' +
    '</div>'
  );
}

function waitingConfigHtml() {
  return (
    '<div class="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">' +
      '<div class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-400">' + svg(P.database, 'h-7 w-7') + '</div>' +
      '<p class="mt-4 font-bold text-slate-900">Conecta tu Google Sheet para empezar</p>' +
      '<p class="mx-auto mt-1 max-w-md text-sm text-slate-500">Pega la URL de tu Apps Script en <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">app.js</code> (constante <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">APPS_SCRIPT_URL</code>), recarga la página y tus elementos se cargarán aquí.</p>' +
      '<button type="button" data-action="demo"' +
        ' class="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">' +
        svg(P.database, 'h-4 w-4') + ' Ver con datos de ejemplo</button>' +
    '</div>'
  );
}

/* ==========================================================================
   MODAL NUEVO / EDITAR
   ========================================================================== */

function openModal(item) {
  state.editingId = item ? item.id : null;
  els.formError.classList.add('hidden');
  els.form.reset();

  // Select de categorías predefinidas («General» primero, resto A-Z)
  populateCategorySelect();

  if (item) {
    els.modalTitle.textContent = 'Editar elemento';
    els.fId.value = item.id;
    // Si la categoría guardada no está en la lista, se añade como opción
    if (!CATEGORIES.includes(item.categoria)) {
      const opt = document.createElement('option');
      opt.value = item.categoria;
      opt.textContent = item.categoria;
      els.fCategoria.appendChild(opt);
    }
    els.fCategoria.value = item.categoria;
    els.fTitulo.value = item.titulo;
    els.fDescripcion.value = item.descripcion;
    els.fEnlace.value = item.enlace;
  } else {
    els.modalTitle.textContent = 'Nuevo elemento';
    els.fId.value = '';
  }

  els.modal.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
  setTimeout(() => els.fCategoria.focus(), 60);
}

function closeModal() {
  if (els.modal.classList.contains('hidden')) return;
  els.modal.classList.add('hidden');
  if (els.confirmModal.classList.contains('hidden')) document.body.classList.remove('overflow-hidden');
  state.editingId = null;
}

async function onSubmit(e) {
  e.preventDefault();
  const data = {
    categoria: els.fCategoria.value.trim() || 'General',
    titulo: els.fTitulo.value.trim(),
    descripcion: els.fDescripcion.value.trim(),
    enlace: els.fEnlace.value.trim()
  };

  if (!data.titulo || !data.enlace) {
    showFormError('Los campos «Título» y «Enlace» son obligatorios.');
    return;
  }

  // Sin backend configurado: aplicar solo en pantalla (modo demo)
  if (!APPS_SCRIPT_URL) {
    demoSave(data);
    return;
  }

  const editing = Boolean(state.editingId);
  setSaving(true);
  els.formError.classList.add('hidden');
  try {
    if (editing) {
      await apiRequest(Object.assign({ action: 'update', id: state.editingId }, data));
    } else {
      await apiRequest(Object.assign({ action: 'add' }, data));
    }
    closeModal();
    showToast(editing ? 'Elemento actualizado' : 'Elemento agregado', 'success');
    await loadItems();
  } catch (err) {
    showFormError(err.message); // se mantiene el modal para no perder los datos
  } finally {
    setSaving(false);
  }
}

function demoSave(data) {
  if (state.editingId) {
    const it = state.items.find((i) => i.id === state.editingId);
    if (it) Object.assign(it, data);
    showToast('Actualizado (modo demo: no se guarda en el Sheet)', 'info');
  } else {
    state.items.push(Object.assign({ id: 'demo-' + Date.now() }, data));
    showToast('Agregado (modo demo: no se guarda en el Sheet)', 'info');
  }
  closeModal();
  render();
}

function setSaving(on) {
  els.btnSave.disabled = on;
  els.btnSave.innerHTML = on ? (SPINNER + ' Guardando…') : (svg(P.check, 'h-4 w-4') + ' Guardar');
}

function showFormError(msg) {
  els.formError.textContent = msg;
  els.formError.classList.remove('hidden');
}

/* ==========================================================================
   MODAL ELIMINAR
   ========================================================================== */

function openConfirm(item) {
  state.deleteId = item.id;
  els.confirmText.textContent = '¿Seguro que quieres eliminar «' + item.titulo + '»? Esta acción no se puede deshacer.';
  els.confirmModal.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
}

function closeConfirm() {
  if (els.confirmModal.classList.contains('hidden')) return;
  els.confirmModal.classList.add('hidden');
  if (els.modal.classList.contains('hidden')) document.body.classList.remove('overflow-hidden');
  state.deleteId = null;
}

async function onDeleteConfirmed() {
  const id = state.deleteId;
  if (!id) return;

  // Sin backend configurado: eliminar solo en pantalla (modo demo)
  if (!APPS_SCRIPT_URL) {
    state.items = state.items.filter((it) => it.id !== id);
    closeConfirm();
    showToast('Eliminado (modo demo: no se guarda en el Sheet)', 'info');
    render();
    return;
  }

  els.btnConfirmDelete.disabled = true;
  try {
    await apiRequest({ action: 'delete', id: id });
    closeConfirm();
    showToast('Elemento eliminado', 'success');
    await loadItems();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    els.btnConfirmDelete.disabled = false;
  }
}

/* ==========================================================================
   TOAST
   ========================================================================== */

let toastTimer = null;

function showToast(msg, type) {
  const t = type || 'success';
  const styles = { success: 'bg-emerald-600', error: 'bg-red-600', info: 'bg-slate-900' };
  const icons = { success: P.check, error: P.alert, info: P.inbox };
  els.toastBox.className = 'toast-pop flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ' + styles[t];
  els.toastIcon.innerHTML = svg(icons[t], 'h-4 w-4 shrink-0');
  els.toastMsg.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 3200);
}

/* ==========================================================================
   UTILIDADES
   ========================================================================== */

/* Escapa HTML para evitar inyección de código con los datos del Sheet */
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

/* Extrae el dominio de una URL para mostrarlo en la tarjeta */
function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch (err) {
    return String(url || '').split('/')[0];
  }
}

/* Minúsculas y sin acentos, para que la búsqueda no sea sensible a ninguno */
function normalizeText(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
