import { store, current, change, undo, emit, makeItem, makeSurface, saveFile, uid } from './store.js';
import { VISUALS, GROUPS, TEXT, visualFor, paint, colorsOf, timerRuns } from './visuals.js';
import { resolveUrl } from './content.js';
import { SCENES, applyScene, visualItem } from './scenes.js';
import { ui, layoutAll } from './stage.js';
import { allItems } from './geometry.js';
import { modus, spielVon } from './leitung.js';

const panel = document.getElementById('panel');
const file = document.getElementById('file');
const toastEl = document.getElementById('toast');
let openItem = null, toastTimer;

export function toast(text, ms = 4000) {
  toastEl.textContent = text;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const seg = (name, value, opts) => `<div class="seg" role="group">${opts.map(([v, l]) =>
  `<button type="button" data-set="${name}" data-v="${v}" aria-pressed="${String(value) === String(v)}">${l}</button>`).join('')}</div>`;
const slider = (label, name, v, min, max, step, text) =>
  `<label class="row slide"><span>${label}</span><input type="range" data-num="${name}" min="${min}" max="${max}" step="${step}" value="${v}"><output>${text}</output></label>`;
const stepper = (label, name, v) =>
  `<div class="row"><span>${label}</span><span class="step"><button type="button" data-step="${name}" data-d="-1" aria-label="${label} weniger">−</button><b>${v}</b><button type="button" data-step="${name}" data-d="1" aria-label="${label} mehr">+</button></span></div>`;

const FORMAT = {
  every: (v) => (v > 0 ? v + ' s' : 'aus'), light: (v) => Math.round(v * 100) + ' %',
  gapX: (v) => Math.round(v * 100) + ' %', gapY: (v) => Math.round(v * 100) + ' %',
  zoom: (v) => (+v).toFixed(2) + '×', x: (v) => Math.round(v * 100) + ' %', y: (v) => Math.round(v * 100) + ' %', speed: (v) => (+v).toFixed(1),
};

const shape = (s) => {
  const p = s.pts.map(([x, y]) => `${(x * 40).toFixed(1)},${(y * 30).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 40 30" aria-hidden="true"><rect width="40" height="30" rx="2"/><polygon points="${p}"/></svg>`;
};

const KIND = { image: 'Bild', video: 'Video', youtube: 'YouTube', web: 'Webseite', visual: 'Muster', text: 'Laufschrift' };

function itemRow(i, idx, s) {
  const open = openItem === i.id;
  const v = i.colors && visualFor(i);
  return `<li class="${open ? 'open' : ''}">
    <button type="button" class="item" data-item="${i.id}" aria-expanded="${open}"><b>${esc(i.type === 'text' ? i.src || 'Laufschrift' : i.name)}</b><small>${KIND[i.type]}</small></button>
    ${open ? `<div class="edit">
      ${i.type === 'text' ? `<input type="text" data-text value="${esc(i.src)}" placeholder="Text eingeben" aria-label="Text">${slider('Tempo', 'i.speed', i.speed ?? .8, 0, 3, .1, FORMAT.speed(i.speed ?? .8))}` : ''}
      ${v ? `<div class="row"><span>Farben</span><span class="colors"><input type="color" data-color="0" value="${colorsOf(i)[0]}" aria-label="Farbe 1">${v.single ? '' : `<input type="color" data-color="1" value="${colorsOf(i)[1]}" aria-label="Farbe 2">`}</span></div>`
        : seg('i.fit', i.fit, [['cover', 'Füllen'], ['contain', 'Ganz zeigen'], ['fill', 'Strecken']])}
      ${v?.text ? `<label class="field"><span>${esc(v.label || "Sprüche, einer je Zeile")}</span><textarea data-led rows="4" autocapitalize="characters" spellcheck="false">${esc(i.text ?? v.text)}</textarea></label>
        ${v.led ? `<p>Symbole im Text: :anker: :fisch: :rakete: :herz:</p>
        <h3>Schrift</h3>${seg('i.style', i.style || 'normal', [['normal', 'Normal'], ['fett', 'Fett'], ['gross', 'Groß']])}` : ''}
        ${slider('Tempo', 'i.speed', i.speed ?? 1, .2, 3, .1, FORMAT.speed(i.speed ?? 1))}` : ''}
      ${v?.timer ? `<div class="btns"><button type="button" class="go" data-act="timerStart">${!timerRuns(i) ? '12 Minuten starten' : 'Neu starten'}</button>${!timerRuns(i) ? '' : '<button type="button" data-act="timerStop">Zurücksetzen</button>'}</div>` : ''}
      ${v?.arrow ? `<h3>Richtung</h3>${dirPad('i.dir', i.dir)}` : ''}
      ${i.type === 'youtube' ? seg('i.tall', !!i.tall, [[false, 'Querformat'], [true, 'Hochformat (Short)']]) : ''}
      ${slider('Zoom', 'i.zoom', i.zoom, .2, 5, .01, FORMAT.zoom(i.zoom))}
      ${slider('Links/rechts', 'i.x', i.x, -1, 1, .005, FORMAT.x(i.x))}
      ${slider('Hoch/runter', 'i.y', i.y, -1, 1, .005, FORMAT.y(i.y))}
      <div class="btns"><button type="button" data-act="turn">Drehen</button><button type="button" data-act="up" ${idx ? '' : 'disabled'}>Nach vorn</button><button type="button" data-act="down" ${idx < s.items.length - 1 ? '' : 'disabled'}>Nach hinten</button><button type="button" data-act="removeItem">Entfernen</button></div>
    </div>` : ''}</li>`;
}

let tab = 'look', add = false, group = 'Szenen', arrowDir = 0;
const TABS = [['look', 'Motive'], ['items', 'Inhalt'], ['tiles', 'Raster'], ['area', 'Fläche']];
const ICON = {
  play: '<path d="M7 4l13 8-13 8z"/>', stop: '<path d="M6 6h12v12H6z"/>',
  undo: '<path d="M8 5 4 9l4 4M4 9h9a5 5 0 0 1 0 10h-3"/>',
  grid: '<path d="M3 4h18v16H3zM9 4v16M15 4v16M3 12h18"/>',
  fine: '<circle cx="12" cy="12" r="5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  side: '<path d="M7 8l-4 4 4 4M17 8l4 4-4 4M3 12h18"/>',
  hide: '<path d="M3 3l18 18M10 5.5a10 10 0 0 1 11 6.5 14 14 0 0 1-2.5 3.700M6 7a14 14 0 0 0-3 5c2 4 5 6.5 9 6.5 1.300 0 2.500-.3 3.600-.8"/>',
};
const icon = (act, label, extra = '') => `<button type="button" class="icon" data-act="${act}" aria-label="${label}" title="${label}" ${extra}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[act]}</svg></button>`;
const thumbButton = (attr, key, name) => `<button type="button" ${attr}="${key}"><canvas width="264" height="192"></canvas><span>${name}</span></button>`;

const DIRS = [[180, 'links'], [225, 'oben links'], [270, 'oben'], [315, 'oben rechts'], [0, 'rechts'], [45, 'unten rechts'], [90, 'unten'], [135, 'unten links']];
const dirPad = (name, value) => `<div class="seg dirs" role="group">${DIRS.map(([d, label]) =>
  `<button type="button" data-set="${name}" data-v="${d}" aria-pressed="${d === (value || 0)}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${d}deg)"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button>`).join('')}</div>`;

/** Kleine Karte der Kacheln: antippen wählt, das nächste Motiv landet nur dort. */
function cellMap(s) {
  if (s.cols * s.rows < 2) return '';
  const n = ui.cells.size;
  const cells = Array.from({ length: s.rows * s.cols }, (_, i) => {
    const key = (i % s.cols) + ',' + Math.floor(i / s.cols), own = s.cells?.[key];
    return `<button type="button" data-cell="${key}" class="${own ? (own === 'off' ? 'dark' : 'own') : ''}" aria-pressed="${ui.cells.has(key)}" aria-label="Kachel Spalte ${i % s.cols + 1}, Reihe ${Math.floor(i / s.cols) + 1}"></button>`;
  }).join('');
  return `<div class="cells" style="grid-template-columns:repeat(${s.cols},minmax(0,1fr))">${cells}</div>
    <p>${n ? `${n === 1 ? '1 Kachel' : n + ' Kacheln'} gewählt, jetzt Motiv antippen.` : 'Kacheln antippen, um nur sie zu belegen.'}</p>
    ${n ? `<div class="btns"><button type="button" data-act="cellsNone">Fertig</button><button type="button" data-act="cellsOff">Dunkel</button><button type="button" data-act="cellsReset">Zurücksetzen</button></div>` : ''}`;
}

function head() {
  const r = ui.remote;
  if (!r) return `<button type="button" class="go" data-act="show">Show starten</button>
    <div class="tools">${icon('undo', 'Rückgängig', store.undo.length ? '' : 'disabled')}${icon('grid', 'Gitter zeigen', `aria-pressed="${ui.grid}"`)}${icon('fine', 'Fein ziehen', `aria-pressed="${ui.fine}"`)}${icon('side', 'Bedienfeld auf andere Seite')}${icon('hide', 'Bedienfeld ausblenden')}</div>
    <p id="linkState">${ui.link}</p>`;
  if (!r.active) return `<p id="linkState">${esc(r.status)}</p>${wallPick(r)}`;
  // Eine Zeile: links die Flächen, rechts die Werkzeuge
  const live = `<button type="button" class="icon" data-act="show" aria-pressed="${r.show}" aria-label="${r.show ? 'Show beenden' : 'Show starten'}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[r.show ? 'stop' : 'play']}</svg></button>`;
  return `<div class="bar">${chips()}<div class="tools">${icon('undo', 'Rückgängig', store.undo.length ? '' : 'disabled')}${icon('grid', 'Gitter an der Wand zeigen', `aria-pressed="${ui.grid}"`)}${icon('fine', 'Fein ziehen', `aria-pressed="${ui.fine}"`)}${live}</div></div>
    <p id="linkState" class="${r.ok ? 'ok' : ''}">${esc(r.status)}</p>`;
}

const wallPick = (r) => {
  const walls = Object.entries(r.walls);
  return walls.length > 1 || (walls.length && !r.active)
    ? `<select data-wall aria-label="Wand wählen">${r.active ? '' : '<option value="">Wand wählen</option>'}${walls.map(([id, w]) => `<option value="${id}" ${id === r.active ? 'selected' : ''}>${esc(w.label)}</option>`).join('')}</select>` : '';
};
const chips = () => `<div class="chips">${store.state.surfaces.map((x) =>
  `<button type="button" data-surface="${x.id}" aria-pressed="${x === current()}" aria-label="${esc(x.name)}">${shape(x)}<span>${esc(x.name)}</span></button>`).join('')}<button type="button" data-act="addSurface" aria-label="Neue Fläche"><span>+</span></button></div>`;

const view = {
  look: (s) => {
    const list = GROUPS.find(([title]) => title === group)?.[1];
    const pick = `<select data-group aria-label="Kategorie">${['Szenen', ...GROUPS.map(([title]) => title)].map((title) =>
      `<option ${title === group ? 'selected' : ''}>${title}</option>`).join('')}</select>`;
    return `<section>${pick}
    ${list ? `${cellMap(s)}${ui.cells.size ? '' : seg('add', add, [[false, 'Ersetzen'], [true, 'Dazunehmen']])}
      ${group === 'Pfeile' ? `<h3>Richtung</h3>${dirPad('dir', arrowDir)}` : ''}
      <div class="visuals">${Object.entries(list).map(([k, v]) => thumbButton('data-visual', k, v.name)).join('')}</div>`
    : `<p>Eine Szene füllt die ganze Wand.</p><div class="visuals">${Object.entries(SCENES).map(([k, v]) => thumbButton('data-scene', k, v.name)).join('')}</div>`}</section>`;
  },
  items: (s) => `<section><form data-form="url"><input type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" name="url" placeholder="Link: Bild, GIF, Video, YouTube" aria-label="Link zu Bild, GIF, Video oder YouTube"><button>Hinzufügen</button></form>
    <div class="btns">${ui.remote ? '' : '<button type="button" data-act="file">Vom iPad wählen</button>'}<button type="button" data-act="text">Laufschrift hinzufügen</button></div></section>
    <section><h2>Läuft auf „${esc(s.name)}“</h2>${s.items.length ? `<ol class="items">${s.items.map((i, k) => itemRow(i, k, s)).join('')}</ol>` : '<p>Noch leer. Füge oben einen Link hinzu oder wähle ein Motiv.</p>'}
    ${s.items.length > 1 ? slider('Wechsel alle', 'every', s.every, 0, 120, 1, FORMAT.every(s.every)) : ''}
    ${s.items.length > 1 ? `<div class="btns">${s.items.some(spielVon) ? '<button type="button" data-act="naechstesSpiel">Nächstes Spiel</button>' : ''}<button type="button" data-act="weiter">${s.every > 0 ? 'Playlist weiter' : 'Nächstes Motiv'}</button></div>` : ''}</section>
    ${s.pool?.length ? `<section><h2>Auf einzelnen Kacheln</h2><ol class="items">${s.pool.map((i) => itemRow(i, 0, { items: [i] })).join('')}</ol></section>` : ''}`,
  tiles: (s) => `<section>${stepper('Spalten', 'cols', s.cols)}${stepper('Reihen', 'rows', s.rows)}
    ${s.cols > 1 ? slider('Fuge senkrecht', 'gapX', s.gapX, 0, .5, .005, FORMAT.gapX(s.gapX)) : ''}
    ${s.rows > 1 ? slider('Fuge waagerecht', 'gapY', s.gapY, 0, .5, .005, FORMAT.gapY(s.gapY)) : ''}
    ${s.cols * s.rows > 1 ? `<h3>Motive auf die Kacheln verteilen</h3>${seg('spread', s.spread, [['span', 'Über alle'], ['same', 'Alle gleich'], ['columns', 'Spalten'], ['checker', 'Schach']])}` : ''}</section>`,
  area: (s) => `<section><label class="row"><span>Name</span><input type="text" data-name value="${esc(s.name)}"></label>
    ${slider('Helligkeit', 'light', s.light, 0, 1, .01, FORMAT.light(s.light))}
    <h3>Spiele auf dieser Fläche</h3>${seg('play', modus(s), [['aus', 'Nur Film'], ['an', 'Controller'], ['handy', 'Controller und Handy']])}
    <p>${{ aus: 'Spiele laufen von selbst, niemand kann eingreifen.', an: 'Spielbar mit einem Controller oder der Tastatur am Beamer-Gerät.', handy: 'Dazu zeigt das Spiel einen QR-Code. Wer ihn scannt, spielt mit dem Handy.' }[modus(s)]}</p>
    <h3>Echtes Seitenverhältnis</h3>${seg('aspect', s.aspect, [[0, 'Auto'], [16 / 9, '16:9'], [4 / 3, '4:3'], [1, '1:1'], [9 / 16, '9:16']])}
    <div class="btns"><button type="button" data-act="copy">Duplizieren</button><button type="button" data-act="front">Nach oben legen</button><button type="button" data-act="removeSurface">Löschen</button></div>${ui.remote && wallPick(ui.remote) ? `<h3>Gesteuerte Wand</h3>${wallPick(ui.remote)}` : ''}</section>`,
};

let shown = '';
export function render() {
  const s = current();
  const same = shown === tab + s?.id;
  const top = same ? panel.querySelector('.scroll')?.scrollTop || 0 : 0;
  const chipsAt = panel.querySelector('.chips')?.scrollLeft || 0;
  shown = tab + s?.id;
  document.body.classList.toggle('left', store.state.side === 'left');
  document.body.classList.toggle('grid', ui.grid);
  panel.innerHTML = `<header>${head()}</header>
  ${ui.remote ? '' : chips()}
  <div class="scroll">${s ? view[tab](s) : '<section><p>Tippe auf „+ Fläche“, um loszulegen.</p></section>'}</div>
  <nav class="tabs">${TABS.map(([k, n]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</nav>`;
  panel.querySelector('.scroll').scrollTop = top;
  const row = panel.querySelector('.chips'); if (row) row.scrollLeft = chipsAt;
  panel.querySelectorAll('[data-visual], [data-scene]').forEach((b) => {
    const g = b.querySelector('canvas').getContext('2d'), sc = SCENES[b.dataset.scene];
    if (!sc) return g.drawImage(thumb(b.dataset.visual), 0, 0);
    // Szene als kleine Wand: oben die Fläche, unten die Kacheln
    g.fillRect(0, 0, 264, 192);
    g.drawImage(thumb(sc.flat[0]), 0, 24, 264, 108, 0, 0, 264, 108);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) {
      const x = c * 67, y = 114 + r * 40;
      if (sc.spread === 'span') g.drawImage(thumb(sc.tiles[0]), c * 66, 40 + r * 60, 63, 57, x, y, 63, 37);
      else g.drawImage(thumb(sc.tiles[(sc.spread === 'checker' ? c + r : c) % sc.tiles.length]), 50, 0, 164, 192, x, y, 63, 37);
    }
  });
}

// Vorschaubilder nur einmal zeichnen; ein zweites Mal später, wenn Grafiken geladen sind.
const thumbs = new Map();
let repaint;
function thumb(name) {
  const v = VISUALS[name], dir = v.arrow ? arrowDir : 0, key = name + dir;
  if (!thumbs.has(key)) {
    const c = document.createElement('canvas');
    c.width = 264; c.height = 192;
    const draw = () => paint(v, c.getContext('2d'), 264, 192, 40003, v.colors, {}, { dir });
    draw(); thumbs.set(key, c);
    setTimeout(() => { draw(); clearTimeout(repaint); repaint = setTimeout(() => { if (tab === 'look' && !panel.contains(document.activeElement)) render(); }, 100); }, 1500);
  }
  return thumbs.get(key);
}

const tidy = (s) => { s.pool = (s.pool || []).filter((i) => Object.values(s.cells || {}).includes(i.id)); };

/** Belegt die gewählten Kacheln: Inhalt, 'off' für dunkel oder null für „wie die anderen“. */
function setCells(s, what) {
  s.cells = { ...s.cells };
  if (what && s.spread === 'span') s.spread = 'same'; // ein Motiv über alles kennt keine einzelnen Kacheln
  for (const k of ui.cells) if (what) s.cells[k] = what.id || what; else delete s.cells[k];
  if (what?.id) s.pool = [...(s.pool || []), what];
  tidy(s);
}
ui.onPick = (key) => { if (!ui.cells.delete(key)) ui.cells.add(key); tab = 'look'; if (group === 'Szenen') group = 'Flensburg'; layoutAll(); render(); };

function addItem(item) {
  const s = current();
  if (!s) return;
  if (ui.cells.size && s.cols * s.rows > 1) {
    change(() => setCells(s, item));
    openItem = null; toast('Kacheln belegt. Tippe andere an oder hebe die Auswahl auf.', 2500);
    return render();
  }
  if (item.type === 'youtube' && s.spread !== 'span' && s.cols * s.rows > 4) toast('Viele YouTube-Kacheln ruckeln. Flüssiger ist „Über alle“.');
  change(() => { s.items.push(item); s.at = s.items.length - 1; });
  openItem = item.id;
  if (item.type !== 'visual') tab = 'items';
  render();
}

const acts = {
  undo, 
  show: () => ui.start(),
  side: () => change((st) => { st.side = st.side === 'left' ? 'right' : 'left'; }),
  hide: () => document.body.classList.add('panel-off'),
  grid: () => { ui.grid = !ui.grid; layoutAll(); render(); ui.remote?.sync(); },
  fine: () => { ui.fine = !ui.fine; render(); },
  addSurface: () => { const n = makeSurface({ name: 'Fläche ' + (store.state.surfaces.length + 1) }); store.selected = n.id; openItem = null; change((st) => st.surfaces.push(n)); },
  copy: () => {
    const n = structuredClone(current());
    n.id = uid(); n.name += ' Kopie'; n.items.forEach((i) => { i.id = uid(); }); n.pts = n.pts.map(([x, y]) => [x + .03, y + .03]);
    store.selected = n.id; change((st) => st.surfaces.push(n));
  },
  front: () => change((st) => { const s = current(); st.surfaces = [...st.surfaces.filter((x) => x !== s), s]; }),
  removeSurface: () => { change((st) => { st.surfaces = st.surfaces.filter((x) => x.id !== store.selected); store.selected = st.surfaces.at(-1)?.id ?? null; }); toast('Fläche gelöscht. „Rückgängig“ holt sie zurück.'); },
  file: () => file.click(),
  text: () => addItem(makeItem({ type: 'text', src: 'Hallo Kachelwand', name: 'Laufschrift', colors: [...TEXT.colors], speed: .8 })),
};
const move = (d) => change(() => { const l = current().items, k = l.findIndex((i) => i.id === openItem); [l[k], l[k + d]] = [l[k + d], l[k]]; });
Object.assign(acts, {
  up: () => move(-1), down: () => move(1),
  turn: () => change(() => { const i = item(); i.turn = ((i.turn || 0) + 1) % 4; }),
  removeItem: () => change(() => {
    const s = current();
    if (s.items.some((i) => i.id === openItem)) { s.items = s.items.filter((i) => i.id !== openItem); s.at = 0; }
    for (const k in s.cells || {}) if (s.cells[k] === openItem) delete s.cells[k];
    tidy(s);
  }),
  timerStart: () => change(() => { const i = item(); i.startedAt = Date.now(); i.start = (i.startedAt % 86400000) / 1000; }),
  timerStop: () => change(() => { delete item().start; delete item().startedAt; }),
  naechstesSpiel: () => { ui.springen(current().id, 'spiel'); toast('Nächstes Spiel', 1500); },
  weiter: () => { ui.springen(current().id, 'playlist'); toast('Nächstes Motiv', 1500); },
  cellsNone: () => { ui.cells.clear(); layoutAll(); render(); },
  cellsOff: () => { change(() => setCells(current(), 'off')); acts.cellsNone(); },
  cellsReset: () => { change(() => setCells(current(), null)); acts.cellsNone(); },
});
const item = () => current() && allItems(current()).find((i) => i.id === openItem);

/** "i.zoom" meint den geöffneten Inhalt, "cols" die Fläche. */
const target = (name) => (name.startsWith('i.') ? [item(), name.slice(2)] : [current(), name]);

export function initPanel() {
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.act) acts[d.act]();
    else if (d.tab) { tab = d.tab; openItem = null; render(); }
    else if (d.cell) { const y = panel.querySelector('.scroll').scrollTop; ui.onPick(d.cell); panel.querySelector('.scroll').scrollTop = y; }
    else if (d.scene) { ui.cells.clear(); change((st) => applyScene(st, d.scene)); openItem = null; }
    else if (d.surface) { store.selected = d.surface; openItem = null; ui.cells.clear(); emit(); }
    else if (d.item) {
      openItem = openItem === d.item ? null : d.item;
      const s = current(), k = s.items.findIndex((i) => i.id === d.item);
      if (openItem && k >= 0) change(() => { s.at = k; }, { tag: 'at' }); else render();
    } else if (d.set === 'add') { add = d.v === 'true'; render(); }
    else if (d.set === 'dir') { arrowDir = +d.v; render(); }
    else if (d.set) {
      const [o, k] = target(d.set);
      change(() => { o[k] = k === 'aspect' || k === 'dir' ? +d.v : k === 'tall' ? d.v === 'true' : d.v; });
    } else if (d.step) {
      const s = current();
      change(() => {
        s[d.step] = Math.min(40, Math.max(1, s[d.step] + +d.d));
        if (d.step === 'cols' && s.cols === 2 && !s.gapX && +d.d > 0) s.gapX = .06;
        if (d.step === 'rows' && s.rows === 2 && !s.gapY && +d.d > 0) s.gapY = .06;
      });
    } else if (d.visual) {
      const s = current(), it = visualItem(d.visual, arrowDir);
      if (VISUALS[d.visual].text) toast('Text und Farben änderst du unter „Inhalt“.');
      if (VISUALS[d.visual].spiel) toast(modus(s) === 'aus' ? 'Läuft als Film. Mitspielen schaltest du unter „Fläche“ ein.' : 'Mitspielen: QR-Code an der Wand scannen oder am Controller A drücken.', 4000);
      if (VISUALS[d.visual].timer) toast('Den Countdown startest du unter „Inhalt“.');
      if (add || ui.cells.size) { addItem(it); openItem = null; }
      else change(() => { s.items = [it]; s.at = 0; s.cells = {}; s.pool = []; });
    }
  });
  // Regler reagieren nur auf seitliches Ziehen und nie auf Antippen, damit Scrollen nichts verstellt.
  let slide = null;
  panel.addEventListener('pointerdown', (e) => {
    const input = e.target.closest('.slide')?.querySelector('input');
    slide = input ? { input, id: e.pointerId, x: e.clientX, y: e.clientY, from: +input.value, on: false } : null;
  });
  panel.addEventListener('pointermove', (e) => {
    if (!slide || slide.id !== e.pointerId || !(e.buttons & 1)) return;
    const dx = e.clientX - slide.x, dy = e.clientY - slide.y;
    if (!slide.on) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      Object.assign(slide, { on: true, x: e.clientX });
      panel.setPointerCapture(e.pointerId);
      return;
    }
    const { input, from } = slide;
    input.value = from + (dx / input.offsetWidth) * (input.max - input.min);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  for (const t of ['pointerup', 'pointercancel']) panel.addEventListener(t, () => { slide = null; });

  // Regler ändern nur die Bühne; das Bedienfeld neu zu bauen würde den Finger vom Regler reißen.
  panel.addEventListener('input', (e) => {
    const t = e.target, d = t.dataset;
    if (d.num) {
      const [o, k] = target(d.num);
      change(() => { o[k] = +t.value; }, { tag: d.num, what: 'geometry' });
      t.nextElementSibling.textContent = FORMAT[k](+t.value);
    } else if (d.color) change(() => { const i = item(); i.colors = [...colorsOf(i)]; i.colors[+d.color] = t.value; }, { tag: 'color', what: 'geometry' });
    else if ('text' in d) change(() => { item().src = t.value; }, { tag: 'text', what: 'geometry' });
    else if ('led' in d) change(() => { item().text = t.value; }, { tag: 'led', what: 'geometry' });
    else if ('name' in d) change(() => { current().name = t.value; }, { tag: 'name', what: 'geometry' });
  });
  panel.addEventListener('change', (e) => { if ('group' in e.target.dataset) { group = e.target.value; panel.querySelector('.scroll').scrollTop = 0; e.target.blur(); render(); } else if ('wall' in e.target.dataset) { if (e.target.value) ui.remote.choose(e.target.value); } else if ('name' in e.target.dataset || 'text' in e.target.dataset) render(); });
  panel.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = e.target.elements.url, btn = e.target.querySelector('button'), id = store.selected;
    btn.disabled = true; btn.textContent = 'Prüfe …';
    const found = await resolveUrl(input.value);
    btn.disabled = false; btn.textContent = 'Hinzufügen';
    if (!found) return toast('Das ist kein gültiger Link. Beispiel: https://example.com/bild.gif');
    if (store.selected !== id) { store.selected = id; emit(); }
    addItem(makeItem(found));
  });
  file.addEventListener('change', async () => {
    for (const f of [...file.files]) {
      try { addItem(makeItem({ type: f.type.startsWith('video') ? 'video' : 'image', src: await saveFile(f), name: f.name })); }
      catch { toast(`„${f.name}“ passt nicht mehr in den Speicher.`); }
    }
    file.value = '';
  });
}
