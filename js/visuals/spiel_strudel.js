// Hafen-Strudel: ein Strudel mit Glupschaugen frisst sich durch den Hafen, verschluckt sich und spuckt alles wieder aus.
// Jede Runde (48 s) wird einmal deterministisch vorausberechnet; gezeichnet wird nur aus t und diesen Bahnen.
import { TAU, fill, mix, hash } from './kit.js';
import { kalkgrund } from './kalkgrund.js';
import { spielbar, DT as TAKT } from '../spiel.js';

const INK = '#0b0d1c', WHITE = '#ffffff', YEL = '#ffd21f';
const { sin, cos, abs, min, max, floor, ceil, sqrt, atan2, exp, log2, PI } = Math;
const hypot = (x, y) => sqrt(x * x + y * y);
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, m) => a + (b - a) * m;
const K = .62, Z = .8; // Stauchung der Tiefe, Maß der Höhe
const ROUND = 48, FEAST = 32.5, HICK = 39.3, SPEW = 41.3, HOME = 44.7, DT = 1 / 30, MID = 21;

// ---------- Dinge: Größe s, Punkte p, Umriss [links, oben, rechts, unten] in Metern, Malfunktion ----------
const ROOF = ['#d8362f', '#b3262b'], WALL = ['#ffd45e', '#ff8f6b', '#fff3dc', '#7fd6c2', '#ff9fc0', '#8fb8ff'];
const CARGO = [['#ff4d3d', '#c42a2a'], ['#ffb21f', '#cc7a10'], ['#19c5a5', '#0d8f78'], ['#7a5cff', '#4a34c4']];
let G, L; // Leinwand und Strichstärke des gerade gemalten Dings
const P = (c, pts, l = 1) => { G.beginPath(); pts.forEach(([x, y], i) => (i ? G.lineTo(x, y) : G.moveTo(x, y))); G.closePath(); ink(c, l); };
const ink = (c, l = 1) => { if (c) { G.fillStyle = c; G.fill(); } if (l) { G.strokeStyle = INK; G.lineWidth = L * l; G.stroke(); } };
const R = (c, x, y, w, h, l = 1) => { G.beginPath(); G.rect(x, y, w, h); ink(c, l); };
const E = (c, x, y, a, b = a, l = 1, r = 0) => { G.beginPath(); G.ellipse(x, y, a, b, r, 0, TAU); ink(c, l); };
/** Kiste schräg von oben: Mitte der Grundfläche (x, y), Breite, Tiefe, Höhe */
const box = (x, y, w, d, h, c, side, top) => { d *= K / 2; h *= Z; R(top, x - w / 2, y - d - h, w, 2 * d); R(c, x - w / 2, y + d - h, w, h); if (side) { G.strokeStyle = side; G.lineWidth = L * 1.2; G.beginPath(); for (let i = 1; i < 7; i++) { const X = x - w / 2 + w * i / 7; G.moveTo(X, y + d - h * .85); G.lineTo(X, y + d - h * .15); } G.stroke(); } };
const KAITOP = [-3.6, -3.75, -3.85, -4, -4.1, -3.85, -5.1, -2.4, -2.75, -5.1, -3, -4.4], bounds = (o) => (o.k === 'kai' ? [-1.6, KAITOP[o.v % 12], 1.6, 1.02] : THINGS[o.k].b);
const quay = (grass) => { box(0, 0, 3, 3, .7, '#a9a39a', 0, grass || '#ddd3bd'); G.fillStyle = '#6d6860'; for (const x of [-1, 0, 1]) G.fillRect(x - .12, .93 - .4, .24, .4); };
const house = (w, h, top, c, x = 0, y = -.35) => { // Giebelhaus, First läuft nach hinten
  const e = w / 2, d = .8;
  P(ROOF[0], [[x - e, y - h], [x, y - h - top], [x, y - h - top - d], [x - e, y - h - d]]); P(ROOF[1], [[x + e, y - h], [x, y - h - top], [x, y - h - top - d], [x + e, y - h - d]]);
  P(c, [[x - e, y], [x - e, y - h], [x, y - h - top], [x + e, y - h], [x + e, y]]);
};
const pane = (x, y, w = .3, h = .38) => { R('#2b4a9b', x - w / 2, y - h, w, h, .7); G.fillStyle = '#ffe98a'; G.fillRect(x - w / 2 + L * .4, y - h * .5, w - L * .8, h * .5 - L * .4); };
const hull = (c, w, h, y = 0) => { G.beginPath(); G.moveTo(-w, -h); G.lineTo(w * 1.12, -h * 1.25); G.quadraticCurveTo(w * .95, y + .05, w * .6, y + .08); G.lineTo(-w * .75, y + .08); G.quadraticCurveTo(-w * .95, y, -w, -h); G.closePath(); ink(c); };

const THINGS = {
  ente: { s: .42, p: 1, b: [-.55, -.95, .75, .2], d: () => {
    G.beginPath(); G.moveTo(-.5, -.36); G.quadraticCurveTo(-.42, .1, .02, .1); G.quadraticCurveTo(.46, .08, .4, -.3); G.quadraticCurveTo(.1, -.2, -.1, -.32); G.quadraticCurveTo(-.3, -.42, -.5, -.36); ink(YEL);
    P('#ff7a1a', [[.42, -.66], [.68, -.56], [.42, -.46]]); E(YEL, .22, -.58, .27); E(INK, .32, -.63, .05, .06, 0); G.beginPath(); G.arc(-.08, -.2, .15, .1, PI * .95); ink(0); } },
  boje: { s: .45, p: 1, b: [-.5, -1.35, .5, .25], d: (v) => { const c = v % 2 ? '#1fae5a' : '#ff3b30'; E(c, 0, 0, .42, .18); P(c, [[-.34, -.05], [-.13, -.95], [.13, -.95], [.34, -.05]]); P(WHITE, [[-.26, -.36], [-.19, -.66], [.19, -.66], [.26, -.36]]); E(YEL, 0, -1.08, .15); } },
  ring: { s: .45, p: 1, b: [-.55, -.45, .55, .4], d: () => { E(WHITE, 0, 0, .48, .32); G.strokeStyle = '#ff5a1f'; G.lineWidth = .17; for (let i = 0; i < 4; i++) { G.beginPath(); G.ellipse(0, 0, .345, .215, 0, i * PI / 2 + .2, i * PI / 2 + .95); G.stroke(); } E('#0b6fae', 0, 0, .21, .11); } },
  ball: { s: .42, p: 1, b: [-.5, -.85, .5, .2], d: () => { E(WHITE, 0, -.33, .42); for (const [c, i] of [['#ff2f6e', 0], ['#2b6cff', 1], [YEL, 2]]) { const q = i * TAU / 3 - .5; G.beginPath(); G.moveTo(-.05, -.42); G.arc(0, -.33, .4, q, q + 1.05); G.closePath(); ink(c, .6); } } },
  mate: { s: .4, p: 1, b: [-.5, -1.3, .6, .25], d: () => { G.save(); G.rotate(.28); G.beginPath(); G.moveTo(-.22, .1); G.lineTo(-.22, -.55); G.quadraticCurveTo(-.2, -.75, -.08, -.85); G.lineTo(-.08, -1.1); G.lineTo(.08, -1.1); G.lineTo(.08, -.85); G.quadraticCurveTo(.2, -.75, .22, -.55); G.lineTo(.22, .1); G.closePath(); ink('#c4661c'); R(YEL, -.22, -.5, .44, .38, .8); E('#e2401f', 0, -.31, .11, .11, 0); R('#2b6cff', -.1, -1.19, .2, .12, .8); G.restore(); } },
  kiste: { s: .5, p: 2, b: [-.55, -.95, .55, .4], d: () => { box(0, 0, .8, .7, .65, '#c4783a', 0, '#e6a868'); G.beginPath(); G.moveTo(-.4, .2); G.lineTo(.4, -.3); G.moveTo(.4, .2); G.lineTo(-.4, -.3); ink(0); } },
  gebaeck: { s: .6, p: 5, b: [-.85, -.75, .85, .4], d: () => { // Strudel isst Strudel
    E('#eef2ff', 0, .03, .78, .3); G.beginPath(); G.roundRect(-.55, -.55, 1.1, .6, .2); ink('#e09a45'); G.strokeStyle = '#9a5a1c'; G.lineWidth = L; for (const x of [-.3, 0, .3]) { G.beginPath(); G.moveTo(x - .08, -.5); G.lineTo(x + .08, -.28); G.stroke(); }
    E('#ffe6a8', .45, -.24, .17, .27); G.beginPath(); for (let i = 0; i < 16; i++) { const q = i * .8, r = i / 16; G.lineTo(.45 + cos(q) * .11 * r, -.24 + sin(q) * .19 * r); } ink(0, .8); G.fillStyle = WHITE; for (let i = 0; i < 9; i++) G.fillRect(-.45 + i * .085, -.5 + (i * 7 % 3) * .06, .06, .05); } },
  ruder: { s: .95, p: 5, b: [-1.2, -.75, 1.35, .45], d: (v) => { const c = CARGO[v % 4]; hull(c[0], 1.05, .32); E(c[1], .02, -.35, .95, .16); R('#e6a868', -.45, -.44, .2, .18, .8); R('#e6a868', .25, -.44, .2, .18, .8); G.lineCap = 'round'; for (const l of [2.6, 1]) { G.strokeStyle = l > 2 ? INK : '#f0c890'; G.lineWidth = L * l; G.beginPath(); G.moveTo(-.2, -.6); G.lineTo(.35, .25); G.stroke(); } } },
  opti: { s: .95, p: 5, b: [-1.1, -2.5, 1.2, .3], d: (v) => { R('#8f5a2a', -.04, -2.3, .09, 2.1, .7); P([WHITE, '#ffe27a', '#ffb0cc'][v % 3], [[.08, -2.25], [.95, -.62], [.08, -.5]]); P(CARGO[(v + 1) % 4][0], [[-.06, -2.1], [-.06, -.5], [-.75, -.55]]); hull(WHITE, .9, .32); G.fillStyle = '#ff2f6e'; G.fillRect(-.78, -.2, 1.55, .1); } },
  steg: { s: 1.05, p: 5, b: [-1.15, -1.1, 1.15, .95], d: () => { for (const x of [-.82, .82]) R('#7a4a20', x - .1, .2, .2, .6); box(0, 0, 2, 2, .32, '#a8692f', 0, '#e0a45f'); G.beginPath(); for (let i = 1; i < 5; i++) { G.moveTo(-1, -.876 + i * .248); G.lineTo(1, -.876 + i * .248); } ink(0, .7); for (const x of [-.82, .82]) R('#fff3d6', x - .1, -.75, .2, .34); } },
  cont: { s: 1.2, p: 10, b: [-1.35, -1.55, 1.35, .6], d: (v) => { const c = CARGO[v % 4]; box(0, 0, 2.4, 1.1, 1.05, c[0], c[1], mix(c[0], WHITE, .4)); } },
  segel: { s: 1.45, p: 12, b: [-1.75, -4.3, 1.9, .4], d: (v) => { R('#8f5a2a', -.05, -4.1, .11, 3.6, .7); P(v % 2 ? '#ff2f6e' : WHITE, [[.12, -4], [1.45, -.8], [.12, -.72]]); P(v % 2 ? WHITE : '#ffb21f', [[-.1, -3.6], [-.1, -.72], [-1.3, -.76]]); hull('#1d3fb8', 1.5, .5); G.fillStyle = WHITE; G.fillRect(-1.3, -.34, 2.6, .12); } },
  kutter: { s: 1.55, p: 15, b: [-1.95, -3.1, 2.1, .4], d: (v) => { R('#8f5a2a', .55, -2.9, .12, 2.3, .7); G.beginPath(); G.moveTo(.6, -2.8); G.lineTo(1.75, -.85); G.moveTo(.6, -2.8); G.lineTo(-1.5, -.7); ink(0, .8); P('#19c5a5', [[.75, -2.3], [1.5, -1.1], [.75, -.95]], .8); R(WHITE, -1.05, -1.75, 1.15, 1.2); R(['#ff4d3d', '#1d3fb8'][v % 2], -1.18, -1.95, 1.4, .26); pane(-.75, -1.1, .32, .36); pane(-.22, -1.1, .32, .36); hull(['#1d3fb8', '#d8262f', '#0d8f78'][v % 3], 1.7, .68); G.fillStyle = WHITE; G.fillRect(-1.5, -.48, 3.05, .13); } },
  kai: { s: 1.9, p: 25, b: [-1.65, -5.2, 1.65, 1.05], d: (v) => {
    const k = v % 12, c = WALL[floor(v / 12) % 6];
    if (k < 5) { quay(); house(2.2, 1.25 + k * .13, 1, c); for (const x of [-.65, .65]) { pane(x, -.95); } R('#7a2b1f', -.2, -1.05, .4, .7, .8); pane(0, -1.75 - k * .1); }
    else if (k === 5) { quay(); house(1.25, 1.7, .8, c, -.68); house(1.25, 1.2, .8, WALL[(floor(v / 12) + 2) % 6], .68); for (const x of [-.68, .68]) { pane(x - .25, -.75, .26); pane(x + .25, -.75, .26); pane(x, -1.3, .26); } }
    else if (k === 6) { quay('#7fd06a'); house(1.7, .95, .75, WHITE, .4); pane(.75, -.7); P('#1d8f8a', [[-1.25, -2.9], [-.8, -4.9], [-.35, -2.9]]); R('#e8674a', -1.25, -2.9, .9, 2.55); E(WHITE, -.8, -2.4, .27); G.beginPath(); G.moveTo(-.8, -2.6); G.lineTo(-.8, -2.4); G.lineTo(-.65, -2.33); ink(0, .7); pane(-.8, -1.1); }
    else if (k === 7) { quay('#7fd06a'); for (const [x, y] of [[-.75, -.85], [.8, -.75], [0, -.2]]) { R('#8f5a2a', x - .09, y - .5, .18, .5); E('#1f9e4f', x, y - 1.05, .62, .68); E('#4fd06f', x - .15, y - 1.25, .26, .25, 0); } }
    else if (k === 8) { quay(); for (const [x, y, q] of [[0, -.95, 0], [-.05, -.2, 1], [.05, -1.02, 2]]) { const o = CARGO[(q + floor(v / 12)) % 4]; box(x, y, 2.4, 1, 1, o[0], o[1], mix(o[0], WHITE, .4)); } }
    else if (k === 9) { quay(); const o = '#ffb21f'; P(o, [[-1, -.4], [-.75, -3.2], [-.5, -3.2], [-.55, -.4]]); P(o, [[.35, -.4], [.3, -3.2], [.55, -3.2], [.8, -.4]]); R(o, -1.45, -3.6, 2.95, .42); R(WHITE, -.4, -3.25, .6, .55); P(o, [[-.2, -3.6], [.1, -4.9], [.3, -3.6]]); G.beginPath(); G.moveTo(.1, -4.9); G.lineTo(-1.4, -3.6); G.moveTo(1.2, -3.2); G.lineTo(1.2, -1.9); ink(0); R('#ff4d3d', .9, -1.95, .6, .45); }
    else if (k === 10) { quay(); box(0, -.3, 2.1, 1, 1.35, '#fff3d6', 0, '#ff4d3d'); for (let i = 0; i < 6; i++) P(i % 2 ? WHITE : '#ff4d3d', [[-1.05 + i * .35, -1.38], [-.7 + i * .35, -1.38], [-.68 + i * .37, -1], [-1.09 + i * .37, -1]], .7); G.beginPath(); G.moveTo(-.7, -2); G.quadraticCurveTo(0, -2.7, .55, -2); G.lineTo(.95, -2.3); G.lineTo(.95, -1.7); G.lineTo(.55, -2); G.quadraticCurveTo(0, -1.4, -.7, -2); ink('#5ab8ff'); E(INK, -.38, -2.06, .06, .06, 0); } // Fischbude
    else { quay(); house(2.3, 1.5, .8, '#5a3fd6'); R(INK, -.8, -1.75, 1.6, .62, .6); G.fillStyle = '#3df59b'; for (let j = 0; j < 3; j++) G.fillRect(-.68, -1.65 + j * .16, [.9, 1.25, .6][j], .08); R('#ff2f6e', -.2, -.98, .4, .63, .8); G.beginPath(); G.moveTo(.7, -2.6); G.lineTo(.7, -3.9); ink(0, 1.2); G.beginPath(); G.arc(.7, -3.6, .5, .6, 2.6); G.closePath(); ink(WHITE); } } }, // Hackspace
  kalk: { s: 2.4, p: 100, b: [-2.3, -10.2, 2.3, 1.9], d: () => { E('#8d877c', 0, .75, 2.1, .85); E('#c9c1b0', 0, .4, 2.1, .85); G.save(); G.translate(0, .2); G.scale(9.4, 9.4); kalkgrund(G, L / 14); G.restore(); } },
};

// ---------- Runde vorausberechnen ----------
const RAD = [1, 1.45, 1.95, 2.55, 3.3, 4.2, 5.2], NEED = [8, 26, 60, 110, 170, 240, 1e9];
const TITLE = ['Abfluss', 'Badewanne', 'Strudel', 'Mahlstrom', 'Sturmflut', 'Blanker Hans', 'Landunter'];
const VIEW = [7.4, 10, 14, 14, 21.5, 21.5, 21.5], N = ROUND / DT; // sichtbare Meter; nicht jede Stufe zoomt, damit man das Wachsen sieht

function layout(no) {
  let n = 0; const rnd = () => hash(no % 997 + 3, ++n * 1.7), items = [];
  const put = (k, x, y, v = floor(rnd() * 72)) => items.push({ k, x, y, v, s: THINGS[k].s, p: THINGS[k].p, id: items.length, te: 0, q0: 0, a0: 0, up: 0, fly: 0, flip: rnd() < .5 && !'kai kalk mate steg'.includes(k) ? -1 : 1, tc: 1e9, dur: 0 });
  const strew = (count, kinds, x0, x1, y0, y1) => { for (let i = 0; i < count; i++) for (let a = 0; a < 14; a++) {
    const k = kinds[floor(rnd() * kinds.length)], s = THINGS[k].s, x = lerp(x0, x1, rnd()), y = lerp(y0, y1, rnd());
    if (hypot(x, y) < 1.9 + s || items.some((o) => hypot(o.x - x, o.y - y) < o.s + s + .12)) continue; put(k, x, y); break; } };
  for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) put('kai', (i - 3.5) * 3, 31 + j * 3);
  const side = rnd() < .5 ? -1 : 1; put('kalk', side * 5.5, 43.5);
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) put('steg', e * 5.2 + rnd() * .1, 14 + i * 2);
  put('gebaeck', (rnd() - .5) * 5, 6 + rnd() * 3);
  const small = ['ente', 'ente', 'boje', 'ring', 'ball', 'mate', 'kiste'];
  strew(9, ['kutter', 'segel', 'cont'], -9, 9, 20.5, 28); strew(20, ['ruder', 'opti'], -9, 9, 8, 21); strew(6, ['cont', 'kutter'], -9, 9, 22, 29);
  strew(30, small, -5, 5, -5, 9); strew(16, small, -9, 9, 9, 28);
  for (const e of [-1, 1]) { strew(9, ['kutter', 'segel', 'cont', 'ruder', 'opti'], e * 11, e * 25, 6, 42); strew(9, small, e * 6, e * 22, -8, 24); }
  return items;
}

const cache = new Map(); let job = null;
/** Runde no; ahead = nur ein Häppchen im Voraus rechnen, damit das Ausspucken nicht ruckelt */
function game(no, ahead) {
  if (cache.has(no)) return cache.get(no);
  if (job?.no !== no) job = { no, run: compute(no) };
  let q; do q = job.run.next(); while (!q.done && !ahead);
  if (!q.done) return null;
  job = null; if (cache.size > 3) cache.delete(cache.keys().next().value);
  cache.set(no, q.value); return q.value;
}
function* compute(no) {
  const items = layout(no), X = new Float32Array(N + 1), Y = new Float32Array(N + 1), RR = new Float32Array(N + 1), CX = new Float32Array(N + 1), CY = new Float32Array(N + 1), V = new Float32Array(N + 1), ring = new Float32Array(N + 1);
  let x = 0, y = 0, vx = 0, vy = 0, r = 1, vr = 0, cx = 0, cy = .3, v0 = VIEW[0], v1 = v0, vt = -9, lvl = 0, pts = 0, rg = 0, aim = null, feast = false; const ups = [], due = [];
  let live = items.slice();
  for (let i = 0; i <= N; i++) {
    if (i % 40 === 39) yield;
    const t = i * DT; let tx = x, ty = y, speed = 1.7 + r * .95, goal = RAD[lvl];
    for (let q = due.length - 1; q >= 0; q--) if (due[q].te <= t) { pts += due[q].p; vr += .5 + due[q].s * .55; due.splice(q, 1); }
    if (t < FEAST) {
      if (pts >= NEED[lvl]) { pts -= NEED[lvl]; lvl++; ups.push([t, TITLE[lvl]]); if (VIEW[lvl] !== v1) { v0 = v1; v1 = VIEW[lvl]; vt = t; } }
      const fits = (o) => o.s <= r * .82;
      if (!aim || aim.tc < 1e9 || i % 24 === 0) { let best = 1e9, front = 1e9; aim = null; for (const o of live) if (o.k === 'kai' && o.tc > 1e8 && abs(o.x) < 10) front = min(front, o.y); for (const o of live) if (o.tc > 1e8 && fits(o) && abs(o.x) < 10 && o.k !== 'kalk') { const q = hypot(o.x - x, o.y - y) - 2.2 * o.s - .12 * o.y * r + (o.k === 'kai' ? (o.y - front) * 6 : 0); if (q < best) { best = q; aim = o; } } }
      if (aim) { tx = aim.x; ty = aim.y; }
      let ax = tx - x, ay = ty - y; const l = hypot(ax, ay) || 1; ax /= l; ay /= l;
      for (const o of live) if (o.tc > 1e8) { const dx = o.x - x, dy = o.y - y; if (dx * dx + dy * dy > 90) continue; const d = hypot(dx, dy); if (fits(o)) { if (d < r * 1.14) { o.tc = t; o.dur = 1.15 + .35 * o.s; } } else if (d < r + o.s + .7) { const f = (r + o.s + .7 - d) * 1.1 / (d || 1); ax -= dx * f; ay -= dy * f; } }
      const m = min(1, l * .9); vx += (ax * speed * m - vx) * .11; vy += (ay * speed * m - vy) * .11; const a = min(1, t * 1.5); x += vx * DT * a; y += vy * DT * a;
    } else {
      if (!feast) { feast = true; ups.push([t, 'Alles rein!']); v0 = v1; v1 = 32; vt = t; const rest = items.filter((o) => o.tc > 1e8 && o.k !== 'kalk').sort((p, q) => hypot(p.x, p.y - MID) - hypot(q.x, q.y - MID)); rest.forEach((o, q) => { o.tc = t + .2 + 3.7 * q / rest.length; o.dur = 1.9 + .012 * hypot(o.x, o.y - MID); }); const o = items.find((q) => q.k === 'kalk'); o.tc = FEAST + 4.1; o.dur = 2.5; }
      goal = t < HICK ? lerp(RAD[lvl], 7.6, ease((t - FEAST) / 3)) : t < HICK + .5 ? 4.6 : t < HICK + 1 ? 6.8 : t < SPEW - .25 ? 3.9 : 5.4;
      vx *= .9; vy *= .9; x += vx * DT; y += vy * DT; const p = .035 * ease((t - FEAST) / 2); x -= x * p; y += (MID - y) * p;
    }
    let hit = false; for (const o of live) if (o.tc <= t) { hit = true; o.te = o.tc + o.dur * .86; o.q0 = hypot(o.x - x, o.y - y) / r; o.a0 = atan2(o.y - y, o.x - x); due.push(o); }
    if (hit) live = live.filter((o) => !o.te);
    vr += ((goal - r) * 42 - vr * 8) * DT; r += vr * DT;
    const back = ease((t - HOME) / (ROUND - .15 - HOME)); // am Ende schwimmt er klein und schuldbewusst zum Anfang zurück
    const v = lerp(v0, v1, ease((t - vt) / .95)), lead = t < FEAST ? .28 : 0; cx += (x + vx * lead - cx) * .06; cy += (y + vy * lead + .3 * r - cy) * .06;
    rg += (min(1, t < FEAST ? pts / NEED[lvl] : (t - FEAST) / 6.2) * (1 - ease((t - SPEW) / 3)) - rg) * .16;
    X[i] = lerp(x, 0, back); Y[i] = lerp(y, 0, back); RR[i] = lerp(r, 1, back); CX[i] = lerp(cx, 0, back); CY[i] = lerp(cy, .3, back); V[i] = exp(lerp(Math.log(v), Math.log(VIEW[0]), back)); ring[i] = rg * (1 - back);
  }
  // Rückkehr aus der Fontäne: erst die Stadt, zuletzt die Enten rund um den Start
  items.forEach((o) => { o.up = o.k === 'kalk' ? SPEW + 1.5 : SPEW + .1 + 2.7 * clamp(1 - (o.y + 6) / 46) + .5 * hash(o.id, 5); o.fly = 1.45 + .55 * hash(o.id, 6); });
  const done = items.map((o) => o.te).sort((p, q) => p - q), out = { items, X, Y, RR, CX, CY, V, ring, ups, done };
  return out;
}

/* ---------- Mitspielen: der Hafen wird live gerechnet, die Grafik ist dieselbe wie im Film ---------- */
const NIE = 1e9, VMAX = 30, KANTE = 13, SUED = -5.5, NORD = 30; // VMAX = volle Zeitanzeige in Sekunden
const START = 16, LNEED = [12, 45, 110, 220, 400, 700, NIE], LVIEW = [8.4, 10.5, 13, 15, 18, 20.5, 22];
const KLEIN = ['ente', 'ente', 'boje', 'ring', 'ball', 'mate', 'kiste'], MITTEL = ['ruder', 'opti', 'cont'], GROSS = ['segel', 'kutter'];
const fest = (k) => k === 'kai' || k === 'kalk' || k === 'steg';
const wuerfel = (r) => hash(r.n % 9973 + .5, ++r.wurf * 1.37);
function ding(r, k, x, y, v) {
  const o = { k, x, y, v: v ?? floor(wuerfel(r) * 12), s: THINGS[k].s, p: THINGS[k].p, id: r.id++, flip: wuerfel(r) < .5 && !'kai kalk mate steg'.includes(k) ? -1 : 1, te: 0, q0: 0, a0: 0, tc: NIE, dur: 0, rot: 0 };
  r.items.push(o); return o;
}
export function neueRunde(n) {
  const r = { n, live: true, tau: 0, tot: 0, total: 0, best: 0, x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, halb: 0, R: 1, vr: 0, lvl: 0, pts: 0, zeit: START, plus: -9, cx: 0, cy: .3, V: LVIEW[0], ring: 0, wurf: 0, id: 0, takt: 0, gross: null, items: [], bauch: [], spuck: [], ups: [] };
  r.items = layout(n).map((o) => ({ ...o, tc: NIE, rot: 0 })); r.id = r.items.length;
  const turm = r.items.find((o) => o.k === 'kalk'); turm.x = (turm.x < 0 ? -1 : 1) * 8; turm.y = 27; // Kalkgrund in Reichweite: die große Beute
  r.items = r.items.filter((o) => o === turm || hypot(o.x - turm.x, o.y - turm.y) > o.s + 2.6);
  for (let y = -3; y < 29; y += 3.2) for (const e of [-1, 1]) ding(r, 'kai', e * (KANTE + 2.9), y, floor(wuerfel(r) * 6) * 12 + [7, 8, 10][floor(wuerfel(r) * 3)]); // Häuser als Hafenkante
  for (let x = -12; x <= 12; x += 3) ding(r, 'steg', x, SUED - 3.4);
  for (let i = 0; i < 8; i++) { const q = i * TAU / 8, d = i % 2 ? 3.4 : 2.5, x = cos(q) * d, y = sin(q) * d; r.items = r.items.filter((o) => hypot(o.x - x, o.y - y) > o.s + .5); ding(r, KLEIN[i % 6], x, y); } // erste Happen in jeder Richtung
  return r;
}
/** Etwas Neues ins Wasser, möglichst außerhalb des Bildes */
function lege(r, kinds, weit) {
  const k = kinds[floor(wuerfel(r) * kinds.length)], s = THINGS[k].s; let best = null, bq = -1e9;
  for (let a = 0; a < 16; a++) {
    const x = lerp(-KANTE, KANTE, wuerfel(r)), y = lerp(SUED + 1, NORD - 1, wuerfel(r)), d = hypot(x - r.x, y - r.y);
    if (d < r.R * 1.2 + 2 || r.items.some((o) => o.tc === NIE && hypot(o.x - x, o.y - y) < o.s + s)) continue;
    const q = -abs(d - weit); if (q > bq) { bq = q; best = [x, y]; }
  }
  if (best) ding(r, k, ...best).born = r.tau;
}
function nachlegen(r) {
  const frei = r.items.filter((o) => o.tc === NIE && !fest(o.k) && abs(o.x) < KANTE + 1), passt = frei.filter((o) => o.s <= r.R * .82);
  const sorten = r.R < 1.45 ? KLEIN : r.R < 2 ? [...KLEIN, ...MITTEL] : [...KLEIN, ...MITTEL, ...GROSS];
  if (passt.length < 18) lege(r, sorten, r.V * .9);
  if (passt.filter((o) => hypot(o.x - r.x, o.y - r.y) < r.V * .6).length < 3) lege(r, sorten, r.V * .55);
  if (frei.length - passt.length < 7 && r.R < 2) lege(r, r.R < 1.45 ? MITTEL : GROSS, r.V * .7); // Brocken für später bleiben sichtbar
}
function aus(r) {
  r.tot = r.tau; r.zeit = 0;
  // Alles wieder raus: höchstens 40 Dinge landen rund um den Strudel
  const weg = r.bauch.slice(-40), weit = max(15, r.V);
  r.spuck = weg.map((b, i) => { const q = i * 2.4, d = (.17 + .25 * sqrt((i + 1) / weg.length)) * weit; return { ...b, x: r.x + cos(q) * d * 1.25, y: r.y + sin(q) * d, id: r.id++, up: r.tau + .7 + .65 * hash(i, 3), fly: .75 + .3 * hash(i, 4), rot: 0 }; });
  r.ups.push([r.tau, 'Hicks!'], [r.tau + .7, 'Bäääärps!']);
}
/** Ein Rechenschritt von 1/60 s */
export function schritt(r, ein) {
  r.tau += TAKT;
  if (r.tot) {
    const e = r.tau - r.tot, goal = e < .25 ? r.RT * 1.25 : e < .45 ? r.RT * .85 : e < .7 ? r.RT * 1.35 : e < 1.9 ? r.RT * .95 : 1.5;
    r.vr += ((goal - r.R) * 42 - r.vr * 8) * TAKT; r.R += r.vr * TAKT; r.V += (max(15, r.VT) - r.V) * .04;
    r.vx *= .9; r.vy *= .9; r.x += r.vx * TAKT; r.y += r.vy * TAKT; r.cx += (r.x - r.cx) * .06; r.cy += (r.y + .6 - r.cy) * .06; r.ring *= .9; return;
  }
  // Kurs: Gehaltenes zählt, ein kurzer Druck gleitet weiter. Beim Loslassen einer Schrägen kurz warten.
  const hx = (ein.rechts ? 1 : 0) - (ein.links ? 1 : 0), hy = (ein.hoch ? 1 : 0) - (ein.runter ? 1 : 0);
  if (hx || hy) {
    const rest = r.kx && r.ky && ((hx === r.kx && !hy) || (hy === r.ky && !hx));
    if (!rest || ++r.halb > 8) { r.kx = hx; r.ky = hy; r.halb = 0; }
  } else {
    r.halb = 0; const d = ein.richtung;
    if (d) { r.kx = d === 'links' ? -1 : d === 'rechts' ? 1 : 0; r.ky = d === 'hoch' ? 1 : d === 'runter' ? -1 : 0; }
  }
  const l = hypot(r.kx, r.ky) || 1, v = 3.3 + r.R * 1.15;
  r.vx += (r.kx / l * v - r.vx) * .14; r.vy += (r.ky / l * v - r.vy) * .14;
  // am Hafenrand weich bremsen
  r.vx = clamp(r.vx, -v * clamp((r.x + KANTE) / 1.5), v * clamp((KANTE - r.x) / 1.5)); r.vy = clamp(r.vy, -v * clamp((r.y - SUED) / 1.5), v * clamp((NORD - r.y) / 1.5));
  r.x += r.vx * TAKT; r.y += r.vy * TAKT;

  const reif = max(0, 1 - r.tau / 105); // Zeit zurück gibt es mit der Dauer immer weniger
  for (const o of r.items) {
    if (o.tc !== NIE) continue; const dx = o.x - r.x, dy = o.y - r.y;
    if (abs(dx) > 9 || abs(dy) > 9) continue; const d = hypot(dx, dy) || .01, passt = o.s <= r.R * .82, maul = r.R * 1.14 + .35;
    if (passt && d < maul) {
      o.tc = r.tau; o.te = r.tau + .05; o.dur = .55 + .22 * o.s; o.q0 = d / r.R; o.a0 = atan2(dy, dx); r.pts += o.p; r.total += o.p; r.vr += .25 + o.s * .3; r.bauch.push({ k: o.k, v: o.v, s: o.s, p: o.p, flip: o.flip });
      r.zeit = min(VMAX, r.zeit + (.06 + .2 * o.s + (o.p >= 25 ? 1.2 : 0)) * reif); r.plus = r.tau;
    } else if (passt && !fest(o.k) && d < maul + 1.2) { o.x -= dx / d * 2.2 * TAKT; o.y -= dy / d * 2.2 * TAKT; } // Sog
    else if (!passt && d < r.R + o.s * .7) {
      if (!fest(o.k)) { const f = (r.R + o.s * .7 - d) * 5 * TAKT / d; o.x = clamp(o.x + dx * f, -KANTE, KANTE); o.y = clamp(o.y + dy * f, SUED, NORD); o.rot += (dx > 0 ? 3.5 : -3.5) * TAKT; o.stoss = r.tau; }
      if (!r.gross || r.tau - r.gross.t > 3) r.gross = { o, t: r.tau };
    }
    if (o.rot && r.tau - (o.stoss || 0) > .05) { const z = Math.round(o.rot / TAU) * TAU; o.rot += (z - o.rot) * .05; if (abs(o.rot - z) < .02) o.rot = 0; }
  }
  while (r.pts >= LNEED[r.lvl]) { r.pts -= LNEED[r.lvl]; r.lvl++; r.ups.push([r.tau, TITLE[r.lvl]]); r.vr += 2.5; }
  r.vr += ((RAD[r.lvl] - r.R) * 42 - r.vr * 8) * TAKT; r.R += r.vr * TAKT;
  r.V += (LVIEW[r.lvl] - r.V) * .05; if (abs(LVIEW[r.lvl] - r.V) < .02) r.V = LVIEW[r.lvl];
  r.cx += (r.x + r.vx * .28 - r.cx) * .08; r.cy += (r.y + r.vy * .28 + .3 * r.R - r.cy) * .08;
  r.ring += (min(1, r.pts / LNEED[r.lvl]) - r.ring) * .16;
  if (++r.takt % 12 === 0) { r.items = r.items.filter((o) => o.tc === NIE || r.tau - o.tc < 1.2); nachlegen(r); }
  if ((r.zeit -= TAKT) <= 0) { r.RT = r.R; r.VT = r.V; aus(r); }
}
const spiel = spielbar({ name: 'strudel', tasten: 'kreuz', knopf: 'Steuern', neu: neueRunde, schritt });

// ---------- Bild ----------
function strudel(g, w, h, t, [a, b], st, item) {
  const lv = spiel.mitspielen(t, item), e = lv?.tot ? lv.tau - lv.tot : -1; // lv = gespielte Runde, e = Zeit seit ihrem Ende
  const no = floor(t / ROUND), T = lv ? lv.tau : t - no * ROUND, gm = lv || game(no), late = lv ? e >= .7 : T >= SPEW, next = !lv && T > 6 ? game((no + 1) % (86400 / ROUND), !late) : null;
  const at = (A, q = T) => { const f = clamp(q / DT, 0, N - .001), i = floor(f); return A[i] + (A[i + 1] - A[i]) * (f - i); };
  const hx = lv ? lv.x : at(gm.X), hy = lv ? lv.y : at(gm.Y), r = lv ? lv.R : at(gm.RR), camX = lv ? lv.cx : at(gm.CX), camY = lv ? lv.cy : at(gm.CY), view = lv ? lv.V : at(gm.V), S = sqrt(w * h) / view, mn = min(w, h);
  const ox = w / 2 - camX * S, oy = h * .53 + camY * S * K, sx = (x) => ox + x * S, sy = (y) => oy - y * S * K;
  const lw = max(1.1, mn * .009), hX = sx(hx), hY = sy(hy), rp = r * S;
  if (st.a !== a || st.b !== b) { st.a = a; st.b = b; st.c = { deep: mix(a, INK, .14), lite: mix(a, WHITE, .3), foam: mix(a, WHITE, .62), wall: [0, .3].map((m) => mix(a, '#1b2bb8', .35 + m)).concat([mix('#1b2bb8', b, .5), b, mix(b, INK, .72)]), arm: mix(a, WHITE, .78), arm2: mix(b, WHITE, .5) }; }
  if (!st.spr) st.spr = new Map(); const C = st.c;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';
  fill(g, w, h, a);

  // Wellen: Raster in Zweierstufen, feine Zwischenwellen schrumpfen beim Herauszoomen weg
  const oct = log2(view / 6), cell = 1.7 * 2 ** floor(oct), fr = oct - floor(oct);
  {
    g.fillStyle = C.lite; g.beginPath();
    for (let j = floor((oy - h) / (S * K * cell)) - 1; j <= oy / (S * K * cell) + 1; j++) for (let i = floor(-ox / (S * cell)) - 1; i <= (w - ox) / (S * cell) + 1; i++) {
      if ((((i + j) % 2) + 2) % 2 !== 1) continue; const q = (i % 2 === 0 && j % 2 === 0 ? 1 : 1 - fr) * S * cell * .17; if (q < 1.2) continue;
      const X = sx((i + .5 * sin(j * 2.4)) * cell) + sin(t * .9 + i + j * 2) * q * .5, Y = sy(j * cell);
      const d = q * .3 + .5; g.moveTo(X - q, Y); g.quadraticCurveTo(X - q * .5, Y - q * .6 - d, X, Y - d * .4); g.quadraticCurveTo(X + q * .5, Y - q * .6 - d, X + q, Y); g.quadraticCurveTo(X + q * .5, Y - q * .5, X, Y + d * .6); g.quadraticCurveTo(X - q * .5, Y - q * .5, X - q, Y);
    }
    g.fill();
  }
  const oval = (c, q, dy = 0) => { g.beginPath(); g.ellipse(hX, hY + dy * rp, q * rp, q * rp * K, 0, 0, TAU); g.fillStyle = c; g.fill(); };
  oval(C.deep, 1.5);
  g.strokeStyle = C.foam; g.lineWidth = max(1, rp * .06); // Sogstreifen
  g.beginPath(); for (let i = 0; i < 4; i++) for (let j = 0; j <= 6; j++) { const q = 1.62 - j * .07, an = i * TAU / 4 + t * 1.3 + j * .19; g[j ? 'lineTo' : 'moveTo'](hX + cos(an) * q * rp, hY - sin(an) * q * rp * K); } g.stroke();

  // Lage aller Dinge
  const list = [], inside = [], rings = [], happen = []; g.fillStyle = C.lite; g.beginPath();
  const add = (o, x, y, z, rot, q, sq, dst) => { if (o.s * q * S < 1.2) return; const X = sx(x), Y = sy(y) - z * S * Z, B = bounds(o), m = 1.2 * S * q; if (X + B[2] * m + S < 0 || X + B[0] * m - S > w || Y + B[1] * m > h || Y + 2.2 * m < 0) return; dst.push([o, X, Y, rot, q, sq, y]); };
  const rest = (o, sq = 0) => { // liegt im Wasser
    const kai = o.k === 'kai' || o.k === 'kalk', d = hypot(o.x - hx, o.y - hy), shake = clamp(1.7 - d / (r + o.s * .5)) * .11 * sin(t * 9 + o.id), bob = kai ? 0 : .05 * sin(t * 1.7 + o.id);
    if (!kai) { const X = sx(o.x), Y = sy(o.y), q = o.s * S * (1.12 + .07 * sin(t * 1.7 + o.id)); if (q > 2.5 && X > -q && X < w + q && Y > -q && Y < h + q) { g.moveTo(X + q, Y); g.ellipse(X, Y, q, q * .42, 0, 0, TAU); if (lv && e < 0 && o.s <= r * .82) happen.push([X, Y, q]); } }
    const da = lv && o.born !== undefined ? clamp((T - o.born) / .45) : 1;
    if (da < 1) rings.push([sx(o.x), sy(o.y), (o.s + 1.2 * da) * S, da]);
    add(o, o.x + shake, o.y, bob, o.rot || 0, lv ? ease(da) : 1, abs(sq) < .004 ? 0 : sq, list);
  };
  if (!late) for (const o of gm.items) {
    if (T < o.tc) { rest(o); continue; }
    const u = (T - o.tc) / o.dur; if (u >= 1) continue;
    const q = o.q0 * (1 - u ** 1.6), an = o.a0 + 2.1 * u + 5.5 * u ** 3, m = ease(u * 3.2), x = lerp(o.x + .07 * sin(t * 9 + o.id), hx + cos(an) * q * r, m), y = lerp(o.y, hy + sin(an) * q * r, m), p = min(1, q);
    const fall = 1 - p, dir = o.id % 2 ? 1 : -1, rot = dir * (fall * 2.6 + .28 * sin(PI * clamp(u * 1.5))), size = q < 1 ? lerp(.16, 1, p) : 1;
    add(o, x, y, -(q < 1 ? depth(p) * r / Z : 0), rot, size * clamp((1 - u) * 8), 0, q < 1 ? inside : list);
  } else for (const o of lv ? [...gm.items.filter((q) => q.tc === NIE), ...gm.spuck] : next.items) {
    if (lv && o.up === undefined || lv && o.tc === NIE) { rest(o); continue; }
    const u = (T - o.up) / o.fly; if (u <= 0) continue; const k = T - o.up - o.fly;
    if (u >= 1) { rest(o, .34 * exp(-5 * k) * cos(13 * k)); if (k < .7) rings.push([sx(o.x), sy(o.y), (o.s + 2.2 * k) * S, k / .7]); continue; }
    const H = (7 + 4 * hash(o.id, 8) + (o.k === 'kalk' ? 3 : 0)) * (lv ? view / 40 : 1), X = sx(o.x), Y = sy(o.y), q = o.s * S * u; g.moveTo(X + q, Y); g.ellipse(X, Y, q, q * .45, 0, 0, TAU); // Schatten am Zielort
    add(o, lerp(lv ? hx : 0, o.x, u), lerp(lv ? hy : MID, o.y, u), 4 * H * u * (1 - u) + (1 - u) * 1.5, (o.id % 2 ? 1 : -1) * max(0, 1 - u / .72) * (o.k === 'kalk' ? TAU : 9), u > .7 ? 1 : lerp(.35, 1, ease(u / .7)), 0, list);
  }
  g.fill();
  if (happen.length) { g.strokeStyle = C.foam; g.lineWidth = max(1.5, lw * .8); for (const [X, Y, q] of happen) { g.beginPath(); g.ellipse(X, Y, q * 1.06, q * .48, 0, 0, TAU); g.stroke(); } } // heller Rand: passt ins Maul
  for (const [X, Y, q, k] of rings) { g.strokeStyle = WHITE; g.lineWidth = max(1, S * .16 * (1 - k)); g.beginPath(); g.ellipse(X, Y, q, q * K, 0, 0, TAU); g.stroke(); }

  // Dinge als vorgemalte Bildchen je Zoomstufe
  const px = 2 ** ceil(log2(S)), pad = .12, base = g.getTransform(), still = lv ? view === (e < 0 ? LVIEW[gm.lvl] : 0) : at(gm.V, T + DT) === view && at(gm.V, T - DT) === view;
  // pixelgenaue Bildchen für die nächste ruhige Zoomstufe schon während der Fahrt backen
  const v2 = lv ? 0 : at(gm.V, T + 1), goal = still ? S : lv ? (e < 0 ? sqrt(w * h) / LVIEW[gm.lvl] : 0) : at(gm.V, T + 1 + DT) === v2 ? sqrt(w * h) / v2 : 0;
  if (goal && goal !== st.size) { st.size = goal; st.exact = new Map(); }
  let quota = goal && !still ? 2 : 0, budget = 10; // höchstens so viele neue Bildchen je Bild, solange es ein Bildchen anderer Größe gibt
  const spare = (o) => { for (const p of [px, px / 2, px * 2]) { const c = st.spr.get(`${o.k}${o.v}|${p}`); if (c) return [c, p]; } return null; };
  const bake = (o, p) => { const B = bounds(o), c = document.createElement('canvas'); c.width = ceil((B[2] - B[0] + 2 * pad) * p); c.height = ceil((B[3] - B[1] + 2 * pad) * p); G = c.getContext('2d'); L = max(.075, 1.5 / p); G.lineJoin = 'round'; if (p !== px && o.flip < 0) { G.translate(c.width, 0); G.scale(-1, 1); } G.scale(p, p); G.translate(pad - B[0], pad - B[1]); THINGS[o.k].d(o.v); return c; };
  const paint = ([o, X, Y, rot, q, sq]) => {
    const B = bounds(o), s = S * q;
    if (quota) { const k = o.k + o.v + o.flip; if (!st.exact.has(k)) { quota--; st.exact.set(k, bake(o, goal)); } }
    if (still && !rot && !sq && q === 1) { // ruht: pixelgenaues Bildchen ohne Umrechnung
      const key = o.k + o.v + o.flip; let c = st.exact.get(key); if (!c && (budget-- > 0 || !spare(o))) st.exact.set(key, c = bake(o, S));
      if (c) { g.drawImage(c, Math.round(X + (o.flip < 0 ? (pad - B[0]) * S - c.width : (B[0] - pad) * S)), Math.round(Y + (B[1] - pad) * S)); return; }
    }
    const key = `${o.k}${o.v}|${px}`; let c = st.spr.get(key), p = px; if (!c && budget-- <= 0) [c, p] = spare(o) || [null, px]; if (!c) { if (st.spr.size > 420) st.spr.clear(); st.spr.set(key, c = bake(o, px)); }
    const m = o.k === 'kai' || o.k === 'kalk' ? -.9 : -.3, cs = cos(rot), sn = sin(rot), kx = s * o.flip * (1 + sq * .6), ky = s * (1 - sq); // Drehpunkt etwas über dem Boden
    g.transform(cs * kx, sn * kx, -sn * ky, cs * ky, X, Y + m * s); g.drawImage(c, B[0] - pad, B[1] - pad - m, c.width / p, c.height / p); g.setTransform(base);
  };
  list.sort((p, q) => q[6] - p[6]); inside.sort((p, q) => q[6] - p[6]);
  for (const e of list) if (e[6] > hy) paint(e);

  // Strudel: Schaumkranz, Trichter, Spiralarme
  const foam = (from) => { for (let i = from; i <= 40; i++) { const an = i * TAU / 40, q = (1.1 + .035 * sin(an * 9 + t * 3) + .03 * sin(an * 5 - t * 2)) * rp; g.lineTo(hX + cos(an) * q, hY - sin(an) * q * K); } };
  g.beginPath(); foam(0); g.closePath(); g.fillStyle = WHITE; g.fill(); g.strokeStyle = INK; g.lineWidth = min(lw, rp * .06); g.stroke();
  C.wall.forEach((c, i) => { const q = [1, .78, .57, .4, .19][i]; oval(c, q * (1 - .012 * (1 + sin(t * 4 + i))), depth(q)); });
  for (const [q0, q1, c] of [[1, .5, C.arm], [.5, .1, C.arm2]]) { // je Farbe ein Pfad
    g.beginPath();
    for (let i = 0; i < 4; i++) { for (let j = 0; j < 20; j++) { const o = j > 9 ? 1 : 0, q = lerp(q0, q1, (o ? 19 - j : j) / 9), an = i * TAU / 4 + t * 1.9 - 2.4 * Math.log(q) + o * .42; g[j ? 'lineTo' : 'moveTo'](hX + cos(an) * q * rp, hY - sin(an) * q * rp * K + depth(q) * rp); } g.closePath(); }
    g.fillStyle = c; g.fill();
  }
  // Fortschrittsring bis zur nächsten Größe
  const pr = lv ? lv.ring : at(gm.ring); if (pr > .01) for (const [c, l] of [[INK, .13], [YEL, .075]]) { g.strokeStyle = c; g.lineWidth = rp * l + (c === INK ? 1 : 0); g.beginPath(); g.ellipse(hX, hY, rp * 1.2, rp * 1.2 * K, 0, PI / 2, PI / 2 + TAU * min(.9999, pr)); g.stroke(); }

  // Glupschaugen am hinteren Rand
  const mood = lv ? (e < 0 ? 0 : e < .7 ? 1 : 2) : T > HICK && T < SPEW - .2 ? 1 : T >= SPEW - .2 && T < HOME ? 2 : 0, dx = lv ? (e < 0 ? lv.kx : cos(t * 1.3)) : at(gm.X, T + .3) - hx, dy = lv ? (e < 0 ? lv.ky : sin(t * 1.9) * .5) : at(gm.Y, T + .3) - hy, dl = lv ? max(1, hypot(dx, dy)) : max(.35 * r, hypot(dx, dy)), wide = mood === 1 ? 1.18 : 1;
  const blink = mood ? 1 : clamp(abs((t % 3.7) - 1.8) * 9, .08);
  for (const e of [-1, 1]) {
    const X = hX + e * rp * .37, Y = hY - rp * (K + .2), q = rp * .29 * wide; g.strokeStyle = INK; g.lineWidth = max(1.1, rp * .06);
    g.beginPath(); g.ellipse(X, Y, q, q * 1.08 * (mood === 2 ? .9 : 1), 0, 0, TAU); g.fillStyle = WHITE; g.fill(); g.stroke();
    if (mood === 2) { g.beginPath(); g.moveTo(X + e * q * .5, Y - q * .45); g.lineTo(X - e * q * .4, Y); g.lineTo(X + e * q * .5, Y + q * .45); g.stroke(); continue; }
    g.fillStyle = INK; g.beginPath(); g.ellipse(X + (mood ? -e * .1 : dx / dl * .42) * q, Y - (mood ? 0 : dy / dl * .38 - .08) * q, q * (mood ? .24 : .48), q * (mood ? .24 : .52) * blink, 0, 0, TAU); g.fill();
    if (!mood) { g.lineWidth = rp * .11; g.beginPath(); g.moveTo(X - e * q * .85, Y - q * .82); g.lineTo(X + e * q * .95, Y - q * 1.4); g.stroke(); }
  }
  if (inside.length) { inside.forEach(paint); g.beginPath(); foam(20); g.ellipse(hX, hY, rp, rp * K, 0, 0, PI); g.closePath(); g.fillStyle = WHITE; g.fill(); g.strokeStyle = INK; g.lineWidth = min(lw, rp * .06); g.beginPath(); foam(20); g.stroke(); }

  // Fontäne
  const spout = lv ? (e < 0 ? 0 : ease((e - .55) / .3) * (1 - ease((e - 1.85) / .6))) : ease((T - SPEW + .15) / .5) * (1 - ease((T - HOME + .9) / .9));
  if (spout > .01) {
    const H = (lv ? min(10.5 * S * Z, hY * .8) : 10.5 * S * Z) * spout * (1 + .05 * sin(t * 5)), W = rp * .34, Y = hY + rp * .36;
    const col = (c, m, l) => { g.beginPath(); g.moveTo(hX - W * m * 1.25, Y); g.bezierCurveTo(hX - W * m * .7, Y - H * .4, hX - W * m * .8, Y - H * .8, hX - W * m * 2.1, Y - H * .86); g.bezierCurveTo(hX - W * m * 2.2, Y - H * 1.12, hX + W * m * 2.2, Y - H * 1.12, hX + W * m * 2.1, Y - H * .86); g.bezierCurveTo(hX + W * m * .8, Y - H * .8, hX + W * m * .7, Y - H * .4, hX + W * m * 1.25, Y); g.closePath(); if (l) { g.strokeStyle = INK; g.lineWidth = lw * 1.6; g.stroke(); } g.fillStyle = c; g.fill(); };
    col(C.foam, 1, 1); col(WHITE, .55);
    g.fillStyle = WHITE; g.strokeStyle = INK; g.lineWidth = lw * .7;
    for (let i = 0; i < 16; i++) { const u = (t * .75 + i / 16) % 1, an = i * 2.4, q = S * (.3 + .4 * hash(i, 9)) * spout * (1 - u * .5); g.beginPath(); g.arc(hX + cos(an) * u * rp * 1.7, Y - H * .95 + (u * u * 1.25 - u * .5) * H + sin(an) * u * rp * .5, q, 0, TAU); g.stroke(); g.fill(); }
  }
  for (const e of list) if (e[6] <= hy) paint(e);

  // Punkte, Größentitel, Prozentzahl
  const word = (txt, x, y, fs, c) => { g.font = `700 ${fs}px "DIN Alternate", "Avenir Next", system-ui, sans-serif`; g.lineWidth = fs * .22; g.strokeStyle = INK; g.strokeText(txt, x, y); g.fillStyle = c; g.fillText(txt, x, y); };
  g.textBaseline = 'middle'; g.textAlign = 'center';
  if (lv ? e < 0 && T > 4.5 : T < FEAST) for (const o of gm.items) { const k = (T - o.te) / .8; if (o.te && k > 0 && k < 1 && (o.p > 4 || !lv && T < 9)) { const q = mn * (.05 + .018 * min(3, o.s)), e = o.id % 2 ? 1 : -1; word('+' + o.p, clamp(hX + e * rp * (.95 + .4 * hash(o.id, 3)), q * 1.2, w - q * 1.2), lv ? max(h * .3, hY - rp * (.2 + 1.1 * ease(k))) : hY - rp * (.2 + 1.1 * ease(k)), q * min(1, k * 6, (1 - k) * 4) + .1, WHITE); } }
  for (const [u, txt, d] of (lv ? gm.ups : [...gm.ups, [HICK + .1, 'Hicks!'], [SPEW - .1, 'Bäääärps!']]).map(([u, txt], i, all) => [u, txt, min(1.7, (all[i + 1]?.[0] ?? 99) - u)])) { const k = T - u; if (k > 0 && k < d) { const q = min(1, k * 5) * (1 + .3 * exp(-6 * k) * cos(16 * k)) * ease((d - k) * 5), fs = min(mn * .15, w * 1.28 / txt.length) * q; if (fs > 1) word(txt, w / 2, h * (e < 0 ? .87 : .68), fs, YEL); } }
  if (lv) { anzeige(g, w, h, t, lv, e, word, sx, sy, S); g.restore(); return; }
  let n = 0; while (n < gm.done.length && gm.done[n] <= T) n++;
  const pc = floor(100 * n / gm.done.length * (1 - ease((T - SPEW) / 4.5)) + 1e-6), fs = max(9, mn * .11);
  g.textAlign = 'right'; word(pc + ' %', w - fs * .4, fs * .85, fs, YEL);
  g.restore();
}
/** Zeitbalken, Punkte, kurze Anleitung und Endstand der gespielten Runde */
function anzeige(g, w, h, t, r, e, word, sx, sy, S) {
  const mn = min(w, h), fs = max(12, mn * .1), breit = (txt, max_) => min(max_, w * 1.7 / txt.length);
  if (e < 0) {
    const x = fs * .35, y = fs * .4, bw = w * .52, bh = fs * .75, knapp = r.zeit < 6, hell = r.tau - r.plus < .15;
    g.beginPath(); g.roundRect(x, y, bw, bh, bh / 2); g.fillStyle = INK; g.fill();
    const lang = (bw - bh * .24) * clamp(r.zeit / VMAX);
    if (lang > 0) { g.beginPath(); g.roundRect(x + bh * .12, y + bh * .12, max(bh * .76, lang), bh * .76, bh * .38); g.fillStyle = knapp ? (floor(t * 5) % 2 ? '#ff3b30' : WHITE) : hell ? WHITE : YEL; g.fill(); }
    g.textAlign = 'left'; word(ceil(r.zeit) + ' s', x + bw + fs * .25, y + bh * .55, fs * (knapp ? 1.05 : .8), knapp ? '#ff5a4d' : WHITE);
    g.textAlign = 'right'; word(String(r.total), w - fs * .35, y + bh * (w < h * 1.3 ? 2.1 : .55), fs * 1.1, YEL);
    g.textAlign = 'center';
    if (r.tau < 5) { // Anleitung, groß und allein
      const q = ease(r.tau * 4) * ease((5 - r.tau) * 3);
      [['Steuer den Strudel!', WHITE], ['Friss, was kleiner ist', YEL]].forEach(([txt, c], i) => { if (q > .05) word(txt, w / 2, h * .2 + i * breit(txt, fs) * 1.25, breit(txt, fs) * q, c); });
    } else if (r.gross && r.tau - r.gross.t < 1.1) { const o = r.gross.o, f = breit('Zu groß!', fs * .8); word('Zu groß!', clamp(sx(o.x), f * 2.4, w - f * 2.4), clamp(sy(o.y) - o.s * S * 1.3, h * .22, h * .75), f, WHITE); }
    else if (r.zeit < 5) word('Schnell, friss was!', w / 2, h * .2, breit('Schnell, friss was!', fs), WHITE);
    return;
  }
  g.textAlign = 'center';
  if (e < .5) return;
  const k = ease((e - .5) * 3), punkte = r.total + ' Punkte', f = min(mn * .2, w * 1.55 / punkte.length) * k * (1 + .02 * sin(t * 3));
  if (f > 1) word(punkte, w / 2, h * .15, f, YEL);
  if (r.hoch) word('REKORD!', w / 2, h * .36, min(mn * .14, w * .18) * k * (1 + .12 * sin(t * 8)), floor(t * 4) % 2 ? WHITE : '#ff2f6e');
  else if (r.best) word('Rekord: ' + r.best, w / 2, h * .32, min(mn * .08, w * .1) * k + 1, WHITE);
}
/** Tiefe des Trichters im Bild bei relativem Radius q */
function depth(q) { return .4 * max(0, 1 - q) ** 1.25; }

export default { strudel: { name: 'Hafen-Strudel', colors: ['#00a3cf', '#ff2f6e'], draw: strudel, spiel } };
