import { store, current, change, emit } from './store.js';
import { homography, project, toCss, isConvex, baseSize, tileRects, itemFor, allItems } from './geometry.js';
import { createLayer, fitLayer } from './content.js';
import { visualFor, paint, colorsOf, timerRuns } from './visuals.js';
import { leiten, spielt, haelt, laeuftAuf, zeichneHinweise } from './leitung.js';
import { abfragen } from './pad.js';

const stage = document.getElementById('stage');
const overlay = document.getElementById('overlay');
const handles = document.getElementById('handles');
const views = new Map(); // surface.id → { el, sig, slots, box, m, states }
export const ui = { grid: false, fine: false, show: false, remote: null, link: '', cells: new Set(), onError: () => {} };

/** Koordinaten der Wand. Am iPad 1:1, in der Fernsteuerung verkleinert auf dessen Maße. */
const view = { w: 0, h: 0, k: 1, x: 0, y: 0 };
function measure() {
  const size = ui.remote?.size;
  if (size) {
    const phone = innerWidth <= 700;
    const aw = phone ? innerWidth : innerWidth - 344, ah = phone ? Math.min(innerHeight * .42, innerWidth * size[1] / size[0]) : innerHeight;
    document.body.style.setProperty('--view', phone ? Math.round(ah) + 'px' : '0px');
    const k = Math.min(aw / size[0], ah / size[1]);
    Object.assign(view, { w: size[0], h: size[1], k, x: (aw - size[0] * k) / 2 + (!phone && store.state.side === 'left' ? 344 : 0), y: (ah - size[1] * k) / 2 });
  } else Object.assign(view, { w: innerWidth, h: innerHeight, k: 1, x: 0, y: 0 });
  const world = document.getElementById('world');
  world.style.cssText = `width:${view.w}px;height:${view.h}px;--k:${view.k};${size ? `transform:translate(${view.x}px,${view.y}px) scale(${view.k})` : ''}`;
}
const at = (e) => [(e.clientX - view.x) / view.k, (e.clientY - view.y) / view.k];

const toPx = (pts) => pts.map(([x, y]) => [x * view.w, y * view.h]);

function layout(s) {
  let v = views.get(s.id);
  if (!v) {
    v = { el: document.createElement('div'), sig: '', slots: [], states: new Map() };
    v.el.className = 'surface';
    views.set(s.id, v);
    stage.append(v.el);
  }
  const px = toPx(s.pts);
  const [w, h] = baseSize(px, s.aspect);
  v.m = homography(w, h, px);
  v.rects = tileRects(w, h, s);
  v.el.style.cssText = `width:${w}px;height:${h}px;transform:${toCss(v.m)};opacity:${s.light}`;
  const span = s.spread === 'span';
  const n = span ? 1 : v.rects.length;
  const sig = `${span}|${s.cols}|${s.rows}`;
  if (v.sig !== sig) {
    v.sig = sig;
    v.el.replaceChildren();
    v.slots = Array.from({ length: n }, (_, i) => {
      const el = document.createElement('div');
      el.className = 'tile';
      v.el.append(el);
      return { el, c: v.rects[i].c, r: v.rects[i].r, layer: null, key: '' };
    });
  }
  // Ein Motiv über alles: Fugen werden ausgeschnitten, damit nichts auf die Rahmen strahlt.
  v.el.style.clipPath = span && v.rects.length > 1
    ? `path("${v.rects.map((r) => `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}z`).join('')}")` : '';
  v.slots.forEach((slot, i) => {
    const r = span ? { x: 0, y: 0, w, h } : v.rects[i];
    slot.box = r;
    slot.el.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
    refit(s, slot);
  });
}

function refit(s, slot) {
  const item = slot.layer && allItems(s).find((i) => i.id === slot.layer.itemId);
  if (item) fitLayer(slot.layer, item, slot.box.w, slot.box.h);
}

export function layoutAll() {
  measure();
  const { surfaces } = store.state;
  for (const [id, v] of views) if (!surfaces.some((s) => s.id === id)) { v.el.remove(); views.delete(id); }
  surfaces.forEach((s, i) => { layout(s); views.get(s.id).el.style.zIndex = i; });
  drawOverlay();
}

function swap(s, slot, item) {
  const old = slot.layer;
  slot.layer = null;
  if (old) setTimeout(() => { if (old.node.tagName === 'VIDEO') old.node.removeAttribute('src'); old.node.remove(); }, 700);
  if (!item) return;
  const layer = createLayer(item, () => {
    const live = store.state.surfaces.find((x) => x.id === s.id);
    if (live && slot.layer === layer) refit(live, slot);
  }, () => ui.onError(item));
  slot.layer = layer;
  slot.el.append(layer.node);
  refit(s, slot);
}

let lastDraw = 0;
export function tick(ms) {
  requestAnimationFrame(tick);
  abfragen();
  if (ms - lastDraw < (spielt() ? 12 : 30)) return; // beim Mitspielen volle Bildrate
  lastDraw = ms;
  const t = (Date.now() % 86400000) / 1000;
  leiten(views);
  for (const s of store.state.surfaces) {
    const v = views.get(s.id);
    if (!v) continue;
    const at = s.at + '/' + (s.los || 0);
    if (v.since === undefined || v.at !== at) { v.since = t; v.at = at; }
    if (t < v.seen - 3600) v.since -= 86400; // Mitternacht (UTC): die Uhr springt auf 0, der Wechsel soll weiterlaufen
    if (haelt(s)) v.since = Math.min(t, v.since + Math.abs(t - v.seen)); // Motivwechsel wartet, bis die Runde vorbei ist
    v.seen = t;
    const step = s.every > 0 ? Math.floor(Math.max(0, t - v.since) / s.every) : 0;
    v.step = step;
    const drawn = new Map(); // gleiches Muster nur einmal rechnen, dann kopieren
    for (const slot of v.slots) {
      const item = itemFor(s, slot.c, slot.r, step);
      const key = item ? item.id + item.type + (item.type === 'text' ? '' : item.src) : '';
      slot.src = item?.type === 'visual' ? item.src : '';
      if (key !== slot.key) { slot.key = key; swap(s, slot, item); }
      const canvas = slot.layer?.node;
      if (!item || canvas?.tagName !== 'CANVAS') continue;
      const g = canvas.getContext('2d');
      const source = drawn.get(item.id);
      if (source) { g.drawImage(source, 0, 0, canvas.width, canvas.height); continue; }
      if (!v.states.has(key)) v.states.set(key, {});
      const mit = slot.src && laeuftAuf(s, slot.src);
      paint(visualFor(item), g, canvas.width, canvas.height, t, colorsOf(item), v.states.get(key), mit ? { ...item, mit } : item.start !== undefined && !timerRuns(item) ? { ...item, start: undefined } : item);
      if (slot.src) zeichneHinweise(g, canvas.width, canvas.height, t, s, slot.src);
      drawn.set(item.id, canvas);
    }
  }
}

const poly = (pts) => pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');

function drawOverlay() {
  if (ui.show && !ui.grid) return;
  overlay.innerHTML = store.state.surfaces.map((s) => {
    const v = views.get(s.id), sel = s.id === store.selected;
    const tiles = ui.grid || sel ? v.rects.map((r) => {
      const q = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]].map(([x, y]) => project(v.m, x, y));
      return `<polygon class="cell${sel && ui.cells.has(r.c + ',' + r.r) ? ' picked' : ''}" points="${poly(q)}"/>`;
    }).join('') : '';
    return `<g class="${sel ? 'sel' : ''}">${tiles}<polygon class="body" data-id="${s.id}" points="${poly(toPx(s.pts))}"/></g>`;
  }).join('');
  const s = current();
  if (!s) { handles.replaceChildren(); return; }
  if (handles.children.length !== 4) {
    handles.innerHTML = ['oben links', 'oben rechts', 'unten rechts', 'unten links']
      .map((n, i) => `<button type="button" class="handle" data-i="${i}" aria-label="Ecke ${n}"></button>`).join('');
  }
  toPx(s.pts).forEach(([x, y], i) => {
    const cx = Math.min(view.w - 14, Math.max(14, x)), cy = Math.min(view.h - 14, Math.max(14, y));
    handles.children[i].style.transform = `translate(${cx}px,${cy}px) scale(${1 / view.k})`;
  });
}

const okay = (pts) => isConvex(toPx(pts));

function moveCorner(i, dx, dy, tag) {
  const s = current();
  const pts = s.pts.map((p, k) => (k === i ? [p[0] + dx / view.w, p[1] + dy / view.h] : p));
  if (okay(pts)) change(() => { s.pts = pts; }, { tag, what: 'geometry' });
}

/** Tipp auf eine Kachel der gewählten Fläche: an- oder abwählen. */
function pickCell([x, y]) {
  const s = current(), v = s && views.get(s.id);
  if (!v || v.rects.length < 2) return;
  const inside = (r) => {
    const q = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]].map(([a, b]) => project(v.m, a, b));
    const side = q.map((p, i) => { const n = q[(i + 1) % 4]; return Math.sign((n[0] - p[0]) * (y - p[1]) - (n[1] - p[1]) * (x - p[0])); });
    return side.every((d) => d === side[0]);
  };
  const hit = v.rects.find(inside);
  if (hit) ui.onPick(hit.c + ',' + hit.r);
}

/** Ziehen ist relativ: Der Finger muss die Ecke nicht verdecken, man schaut an die Wand. */
export function initGestures() {
  const touches = new Map();
  let drag = null;

  handles.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('.handle');
    if (!h) return;
    e.preventDefault(); h.focus({ preventScroll: true }); h.setPointerCapture(e.pointerId);
    drag = { i: +h.dataset.i, id: e.pointerId, x: e.clientX, y: e.clientY, tag: 'corner' + e.pointerId + Date.now() };
    document.body.classList.add('dragging');
  });
  handles.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || !current()) return;
    const k = ui.fine ? .15 : 1;
    moveCorner(drag.i, (e.clientX - drag.x) / view.k * k, (e.clientY - drag.y) / view.k * k, drag.tag);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  handles.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const h = e.target.closest('.handle');
    if (!d || !h) return;
    e.preventDefault();
    const k = e.shiftKey ? 10 : 1;
    moveCorner(+h.dataset.i, d[0] * k, d[1] * k, 'key');
  });

  let tag = '', tap = null;
  overlay.addEventListener('pointerdown', (e) => {
    const id = e.target.dataset?.id;
    if (!id && !touches.size) return;
    e.preventDefault();
    tap = !touches.size && id === store.selected ? [e.clientX, e.clientY] : null;
    if (id && !touches.size && id !== store.selected) { store.selected = id; ui.cells.clear(); emit(); }
    if (!touches.size) tag = 'body' + Date.now();
    overlay.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, at(e));
    document.body.classList.add('dragging');
  });
  overlay.addEventListener('pointermove', (e) => {
    const s = current();
    if (!touches.has(e.pointerId) || !s) return;
    if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 8) return; // Antippen soll nichts verschieben
    if (tap) { touches.set(e.pointerId, at(e)); tap = null; return; }
    const before = [...touches.values()].slice(0, 2);
    touches.set(e.pointerId, at(e));
    const after = [...touches.values()].slice(0, 2);
    const mid = (l) => [l.reduce((a, p) => a + p[0], 0) / l.length, l.reduce((a, p) => a + p[1], 0) / l.length];
    const [m0, m1] = [mid(before), mid(after)];
    let zoom = 1, turn = 0;
    if (before.length === 2) {
      const d = (l) => [l[1][0] - l[0][0], l[1][1] - l[0][1]];
      const [a, b] = [d(before), d(after)];
      zoom = Math.hypot(...b) / Math.max(1, Math.hypot(...a));
      turn = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
    }
    const k = ui.fine ? .15 : 1, c = Math.cos(turn) * zoom, n = Math.sin(turn) * zoom;
    const pts = toPx(s.pts).map(([x, y]) => {
      const u = x - m0[0], v = y - m0[1];
      return [(m0[0] + u * c - v * n + (m1[0] - m0[0]) * k) / view.w, (m0[1] + u * n + v * c + (m1[1] - m0[1]) * k) / view.h];
    });
    if (okay(pts)) change(() => { s.pts = pts; }, { tag, what: 'geometry' });
  });
  const end = (e) => {
    if (tap && e.type === 'pointerup' && e.currentTarget === overlay) pickCell(at(e));
    tap = null;
    touches.delete(e.pointerId);
    if (drag?.id === e.pointerId) drag = null;
    if (!touches.size && !drag) document.body.classList.remove('dragging');
  };
  for (const el of [handles, overlay]) for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, end);
  addEventListener('resize', layoutAll);
}
