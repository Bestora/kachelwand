const KEY = 'kachelwand.v1';
export const uid = () => Math.random().toString(36).slice(2, 10);

export const makeItem = (o) => ({ id: uid(), fit: 'cover', zoom: 1, x: 0, y: 0, turn: 0, ...o });
export const makeSurface = (o) => ({
  id: uid(), name: 'Fläche', pts: [[.3, .3], [.6, .3], [.6, .6], [.3, .6]], aspect: 0,
  cols: 1, rows: 1, gapX: 0, gapY: 0, spread: 'span', every: 10, at: 0, light: 1, items: [], ...o,
});

function firstSetup() {
  return {
    side: 'right',
    surfaces: [
      makeSurface({
        name: 'Wand oben', pts: [[.06, .1], [.62, .1], [.62, .42], [.06, .42]],
        items: [makeItem({ type: 'visual', src: 'waves', name: 'Wellen', colors: ['#000000', '#ffb75e'] })],
      }),
      makeSurface({
        name: 'Kacheln', pts: [[.06, .5], [.62, .5], [.62, .8], [.06, .8]],
        cols: 5, rows: 2, gapX: .08, gapY: .06, spread: 'columns', every: 0,
        items: [
          makeItem({ type: 'visual', src: 'rings', name: 'Ringe', colors: ['#5d5470', '#fff0d2'] }),
          makeItem({ type: 'visual', src: 'camo', name: 'Wolken', colors: ['#6f82ff', '#ffffff'] }),
        ],
      }),
    ],
  };
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(s?.surfaces)) return s;
  } catch { /* beschädigter Stand: neu anfangen */ }
  return firstSetup();
}

export const store = { state: load(), selected: null, undo: [], listeners: new Set(), remote: false };
store.selected = store.state.surfaces.at(-1)?.id ?? null;

export const current = () => store.state.surfaces.find((s) => s.id === store.selected) || null;
export const emit = (what = 'all') => store.listeners.forEach((fn) => fn(what));

let saveTimer, lastTag = '', lastAt = 0;
const write = () => { clearTimeout(saveTimer); if (store.remote) return; try { localStorage.setItem(KEY, JSON.stringify(store.state)); } catch { /* Speicher voll */ } };
addEventListener('pagehide', write);
document.addEventListener('visibilitychange', () => document.hidden && write());

/** Jede Änderung läuft hier durch. Gleiches tag kurz hintereinander = ein Rückgängig-Schritt. */
export function change(fn, { tag = '', what = 'all', still = false } = {}) { // still: nichts zum Rückgängigmachen
  const now = Date.now();
  if (!still && (!tag || tag !== lastTag || now - lastAt > 900)) {
    store.undo.push(JSON.stringify(store.state));
    if (store.undo.length > 60) store.undo.shift();
  }
  if (!still) { lastTag = tag; lastAt = now; }
  fn(store.state);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 250);
  emit(what);
}

export function undo() {
  const prev = store.undo.pop();
  if (!prev) return;
  store.state = JSON.parse(prev);
  lastTag = '';
  if (!current()) store.selected = store.state.surfaces.at(-1)?.id ?? null;
  write();
  emit();
}

/** Stand von der Gegenseite übernehmen, ohne ihn als eigene Änderung zu zählen. */
export function adopt(state) {
  store.state = state;
  if (!current()) store.selected = state.surfaces.at(-1)?.id ?? null;
  write();
  emit();
}

// Dateien vom iPad liegen in IndexedDB, damit sie einen Neustart überleben.
const db = new Promise((resolve, reject) => {
  const req = indexedDB.open('kachelwand', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('files');
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
db.catch(() => {});
const tx = async (mode, fn) => {
  const t = (await db).transaction('files', mode);
  const req = fn(t.objectStore('files'));
  return new Promise((resolve, reject) => { t.oncomplete = () => resolve(req.result); t.onerror = t.onabort = () => reject(t.error); });
};
const urls = new Map();

export async function saveFile(file) {
  const id = 'idb:' + uid();
  // Als ArrayBuffer, weil WebKit Blobs in IndexedDB nicht immer zuverlässig zurückgibt.
  const data = await file.arrayBuffer();
  await tx('readwrite', (s) => s.put({ data, mime: file.type }, id));
  urls.set(id, URL.createObjectURL(file));
  return id;
}

export async function blobUrl(id) {
  if (!urls.has(id)) {
    const rec = await tx('readonly', (s) => s.get(id)).catch(() => null);
    if (!rec) return null;
    if (!urls.has(id)) urls.set(id, URL.createObjectURL(new Blob([rec.data], { type: rec.mime })));
  }
  return urls.get(id);
}

export async function dropUnusedFiles() {
  const used = new Set(store.state.surfaces.flatMap((s) => [...s.items, ...(s.pool || [])].map((i) => i.src)));
  const keys = await tx('readonly', (s) => s.getAllKeys());
  for (const k of keys) if (!used.has(k)) await tx('readwrite', (s) => s.delete(k));
}
