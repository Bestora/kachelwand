import { store, current, change, undo, emit, makeItem, makeSurface, saveFile, uid } from './store.js';
import { VISUALS, GROUPS, TEXT, visualFor, paint } from './visuals.js';
import { resolveUrl } from './content.js';
import { ui, layoutAll } from './stage.js';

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
  `<label class="row"><span>${label}</span><input type="range" data-num="${name}" min="${min}" max="${max}" step="${step}" value="${v}"><output>${text}</output></label>`;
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
      ${v ? `<div class="row"><span>Farben</span><span class="colors"><input type="color" data-color="0" value="${i.colors[0]}" aria-label="Farbe 1">${v.single ? '' : `<input type="color" data-color="1" value="${i.colors[1]}" aria-label="Farbe 2">`}</span></div>`
        : seg('i.fit', i.fit, [['cover', 'Füllen'], ['contain', 'Ganz zeigen'], ['fill', 'Strecken']])}
      ${slider('Zoom', 'i.zoom', i.zoom, .2, 5, .01, FORMAT.zoom(i.zoom))}
      ${slider('Links/rechts', 'i.x', i.x, -1, 1, .005, FORMAT.x(i.x))}
      ${slider('Hoch/runter', 'i.y', i.y, -1, 1, .005, FORMAT.y(i.y))}
      <div class="btns"><button type="button" data-act="turn">Drehen</button><button type="button" data-act="up" ${idx ? '' : 'disabled'}>Nach vorn</button><button type="button" data-act="down" ${idx < s.items.length - 1 ? '' : 'disabled'}>Nach hinten</button><button type="button" data-act="removeItem">Entfernen</button></div>
    </div>` : ''}</li>`;
}

function remoteHead(r) {
  const list = Object.entries(r.walls);
  return `<p id="linkState">${esc(r.status)}</p>${list.length > 1 || (list.length && !r.active) ? `<div class="walls">${list.map(([id, w]) =>
    `<button type="button" data-wall="${id}" aria-pressed="${id === r.active}">${esc(w.label)}</button>`).join('')}</div>` : ''}`;
}

export function render() {
  const s = current();
  const top = panel.querySelector('.scroll')?.scrollTop || 0;
  document.body.classList.toggle('left', store.state.side === 'left');
  document.body.classList.toggle('grid', ui.grid);
  const many = s && s.cols * s.rows > 1;
  panel.innerHTML = `<header>
    ${ui.remote ? remoteHead(ui.remote) : ''}
    <button type="button" class="go" data-act="show">${ui.remote?.show ? 'Show beenden' : 'Show starten'}</button>
    <div class="btns"><button type="button" data-act="undo" ${store.undo.length ? '' : 'disabled'}>Rückgängig</button><button type="button" data-act="side">Seite wechseln</button>${ui.remote ? '' : '<button type="button" data-act="hide">Ausblenden</button>'}</div>
    ${ui.remote ? '' : `<p id="linkState">${ui.link}</p>`}
  </header><div class="scroll">
  <section><h2>Flächen</h2><div class="shapes">${store.state.surfaces.map((x) =>
    `<button type="button" data-surface="${x.id}" aria-pressed="${x === s}">${shape(x)}<span>${esc(x.name)}</span></button>`).join('')}
    <button type="button" data-act="addSurface" class="add"><b>+</b><span>Neue Fläche</span></button></div>
    <div class="btns"><button type="button" data-act="grid" aria-pressed="${ui.grid}">Gitter zeigen</button><button type="button" data-act="fine" aria-pressed="${ui.fine}">Fein ziehen</button></div>
  </section>
  ${s ? `<section><h2>Inhalt</h2>
    ${s.items.length ? `<ol class="items">${s.items.map((i, k) => itemRow(i, k, s)).join('')}</ol>` : '<p>Diese Fläche ist leer. Füge ein Bild, einen Link oder ein Muster hinzu.</p>'}
    <form data-form="url"><input type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" name="url" placeholder="Link zu Bild, GIF, Video, YouTube" aria-label="Link"><button>Hinzufügen</button></form>
    <div class="btns">${ui.remote ? '' : '<button type="button" data-act="file">Vom iPad wählen</button>'}<button type="button" data-act="text">Laufschrift</button></div>
    ${GROUPS.map(([title, list]) => `<h3>${title}</h3><div class="visuals">${Object.entries(list).map(([k, v]) => `<button type="button" data-visual="${k}"><canvas width="192" height="128"></canvas><span>${v.name}</span></button>`).join('')}</div>`).join('')}
    ${s.items.length > 1 ? slider('Wechsel alle', 'every', s.every, 0, 120, 1, FORMAT.every(s.every)) : ''}
    ${many ? `<h3>Verteilung auf die Kacheln</h3>${seg('spread', s.spread, [['span', 'Über alle'], ['same', 'Alle gleich'], ['columns', 'Spalten'], ['checker', 'Schachbrett']])}` : ''}
  </section>
  <section><h2>Raster</h2>${stepper('Spalten', 'cols', s.cols)}${stepper('Reihen', 'rows', s.rows)}
    ${s.cols > 1 ? slider('Fuge senkrecht', 'gapX', s.gapX, 0, .5, .005, FORMAT.gapX(s.gapX)) : ''}
    ${s.rows > 1 ? slider('Fuge waagerecht', 'gapY', s.gapY, 0, .5, .005, FORMAT.gapY(s.gapY)) : ''}
  </section>
  <section><h2>Fläche</h2><label class="row"><span>Name</span><input type="text" data-name value="${esc(s.name)}"></label>
    ${slider('Helligkeit', 'light', s.light, 0, 1, .01, FORMAT.light(s.light))}
    <h3>Echtes Seitenverhältnis</h3>${seg('aspect', s.aspect, [[0, 'Auto'], [16 / 9, '16:9'], [4 / 3, '4:3'], [1, '1:1'], [9 / 16, '9:16']])}
    <div class="btns"><button type="button" data-act="copy">Duplizieren</button><button type="button" data-act="front">Nach oben legen</button><button type="button" data-act="removeSurface">Löschen</button></div>
  </section>` : '<section><p>Tippe auf „Neue Fläche“, um loszulegen.</p></section>'}</div>`;
  panel.querySelector('.scroll').scrollTop = top;
  panel.querySelectorAll('[data-visual]').forEach((b) => {
    b.querySelector('canvas').getContext('2d').drawImage(thumb(b.dataset.visual), 0, 0);
  });
}

// Vorschaubilder nur einmal zeichnen; ein zweites Mal später, wenn Grafiken geladen sind.
const thumbs = new Map();
function thumb(key) {
  if (!thumbs.has(key)) {
    const c = document.createElement('canvas'), v = VISUALS[key];
    c.width = 192; c.height = 128;
    const draw = () => paint(v, c.getContext('2d'), 192, 128, 40003, v.colors, {}, {});
    draw(); thumbs.set(key, c);
    setTimeout(() => { draw(); panel.querySelector(`[data-visual="${key}"] canvas`)?.getContext('2d').drawImage(c, 0, 0); }, 1500);
  }
  return thumbs.get(key);
}

function addItem(item) {
  const s = current();
  if (!s) return;
  if (item.type === 'youtube' && s.spread !== 'span' && s.cols * s.rows > 4) toast('Viele YouTube-Kacheln ruckeln. Flüssiger ist „Über alle“.');
  change(() => { s.items.push(item); s.at = s.items.length - 1; });
  openItem = item.id;
  render();
}

const acts = {
  undo, 
  show: () => ui.start(),
  side: () => change((st) => { st.side = st.side === 'left' ? 'right' : 'left'; }),
  hide: () => document.body.classList.add('panel-off'),
  grid: () => { ui.grid = !ui.grid; layoutAll(); render(); },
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
  removeItem: () => change(() => { const s = current(); s.items = s.items.filter((i) => i.id !== openItem); s.at = 0; }),
});
const item = () => current()?.items.find((i) => i.id === openItem);

/** "i.zoom" meint den geöffneten Inhalt, "cols" die Fläche. */
const target = (name) => (name.startsWith('i.') ? [item(), name.slice(2)] : [current(), name]);

export function initPanel() {
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.act) acts[d.act]();
    else if (d.wall) ui.remote.choose(d.wall);
    else if (d.surface) { store.selected = d.surface; openItem = null; emit(); }
    else if (d.item) {
      openItem = openItem === d.item ? null : d.item;
      const s = current(), k = s.items.findIndex((i) => i.id === d.item);
      if (openItem) change(() => { s.at = k; }, { tag: "at" }); else render();
    } else if (d.set) {
      const [o, k] = target(d.set);
      change(() => { o[k] = k === 'aspect' ? +d.v : d.v; });
    } else if (d.step) {
      const s = current();
      change(() => {
        s[d.step] = Math.min(40, Math.max(1, s[d.step] + +d.d));
        if (d.step === 'cols' && s.cols === 2 && !s.gapX && +d.d > 0) s.gapX = .06;
        if (d.step === 'rows' && s.rows === 2 && !s.gapY && +d.d > 0) s.gapY = .06;
      });
    } else if (d.visual) {
      const v = VISUALS[d.visual];
      addItem(makeItem({ type: 'visual', src: d.visual, name: v.name, colors: [...v.colors] }));
    }
  });
  // Regler ändern nur die Bühne; das Bedienfeld neu zu bauen würde den Finger vom Regler reißen.
  panel.addEventListener('input', (e) => {
    const t = e.target, d = t.dataset;
    if (d.num) {
      const [o, k] = target(d.num);
      change(() => { o[k] = +t.value; }, { tag: d.num, what: 'geometry' });
      t.nextElementSibling.textContent = FORMAT[k](+t.value);
    } else if (d.color) change(() => { item().colors[+d.color] = t.value; }, { tag: 'color', what: 'geometry' });
    else if ('text' in d) change(() => { item().src = t.value; }, { tag: 'text', what: 'geometry' });
    else if ('name' in d) change(() => { current().name = t.value; }, { tag: 'name', what: 'geometry' });
  });
  panel.addEventListener('change', (e) => { if ('name' in e.target.dataset || 'text' in e.target.dataset) render(); });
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
