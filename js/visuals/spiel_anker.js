// Anker-Drop: ein Anker mit Augen schlägt sich endlos nach unten durch Blockschichten.
// Jeder Abschnitt (T Sekunden, R Zeilen) wird einmal vorab durchgerechnet; danach folgt jedes Bild allein aus t.
// Spielt jemand mit, rechnet schritt() die Runde live: links/rechts lenken, von oben kommt der Greifer.
import { TAU, fill, hash, noise, rgb } from './kit.js';
import { kalkgrund } from './kalkgrund.js';
import { spielbar, DT as TAKT } from '../spiel.js';

const INK = '#0b0d1c', WHITE = '#ffffff', GOLD = '#ffc91f';
const { sin, cos, abs, min, max, floor, round, sqrt, exp, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, m) => a + (b - a) * m;
const T = 15, R = 32, C = 11, W = 6, Y0 = 6, V0 = 13, G = 25, DT = 1 / 120, RAD = .84, WRAP = 120; // C = offene Höhlenzeilen, W = Spielbreite
const FONT = '"DIN Alternate", "Avenir Next", system-ui, sans-serif';

// Baustoffe: Härte, Splitterfarben, Zeichnung im Einheitsquadrat
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.stroke(); };
const poly = (g, c, l, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
const disc = (g, c, x, y, r, l = 0) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
const cork = (g, r) => { // Goldkorken von vorn
  g.beginPath(); for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU, q = r * (i % 3 ? 1 : .86); g.lineTo(cos(a) * q, sin(a) * q); } g.closePath();
  g.fillStyle = GOLD; g.fill(); g.strokeStyle = INK; g.lineWidth = r * .2; g.stroke(); disc(g, '#fff0a0', 0, 0, r * .6); poly(g, '#e08a00', 0, 0, -r * .42, r * .28, r * .34, -r * .28, r * .34);
};
const M = {
  sand: [1, '#ffd467', '#e8a53a', (g, v) => { for (let i = 0; i < 6; i++) disc(g, '#e8a53a', .2 + .6 * hash(i, v), .3 + .5 * hash(v, i + 5), .035); line(g, '#fff0b0', .06, .16, .2, .4, .16, .6, .22, .84, .17); }],
  shell: [1, '#ffb0a0', '#e8604f', (g) => { poly(g, '#fff3e2', .045, .5, .84, .14, .5, .2, .3, .36, .2, .5, .17, .64, .2, .8, .3, .86, .5); for (const x of [.27, .42, .58, .73]) line(g, '#e8604f', .04, .5, .78, x, .3); }],
  crate: [2, '#d98f4e', '#96562a', (g) => { line(g, '#96562a', .1, .2, .2, .8, .8); line(g, '#96562a', .1, .8, .2, .2, .8); g.strokeStyle = '#f2b878'; g.lineWidth = .09; g.strokeRect(.15, .15, .7, .7); for (const x of [.15, .85]) for (const y of [.15, .85]) disc(g, INK, x, y, .025); }],
  coral: [2, '#ff5d7e', '#b52454', (g) => { line(g, '#ffc0cb', .09, .5, .9, .5, .3); line(g, '#ffc0cb', .09, .5, .66, .26, .5, .24, .28); line(g, '#ffc0cb', .09, .5, .56, .74, .42, .76, .22); }],
  algae: [1, '#35d07f', '#0c7a4e', (g, v) => { for (const x of [.24, .5, .76]) { g.strokeStyle = '#0c7a4e'; g.lineWidth = .1; g.beginPath(); g.moveTo(x, .92); g.quadraticCurveTo(x - .16, .66, x, .48); g.quadraticCurveTo(x + .14, .3, x, .16); g.stroke(); } for (let i = 0; i < 4; i++) disc(g, '#e6ff6b', .18 + .66 * hash(i, v + 3), .18 + .6 * hash(v, i), .055); }],
  ice: [2, '#a5ecff', '#46b2e6', (g, v) => { line(g, WHITE, .1, .18, .5, .5, .18); line(g, WHITE, .06, .2, .74, .3, .64); line(g, '#46b2e6', .05, .56, .86, .72, .6, .88, .52); if (v === 1) { disc(g, '#ffd21f', .52, .62, .15, .04); disc(g, '#ffd21f', .6, .42, .11, .04); disc(g, INK, .63, .4, .025); poly(g, '#ff7a1f', .03, .7, .4, .82, .44, .7, .48); } }], // Ente im Eis
  server: [2, '#4b5fd6', '#222d80', (g, v) => { for (let i = 0; i < 3; i++) { g.fillStyle = '#1b2263'; g.fillRect(.14, .17 + i * .24, .72, .17); g.fillStyle = '#7f90ff'; g.fillRect(.46, .23 + i * .24, .32, .05); disc(g, ['#4dffa0', '#ffd21f', '#ff5d7e'][(i + v) % 3], .22, .255 + i * .24, .042); disc(g, '#4dffa0', .34, .255 + i * .24, .042); } }],
  floppy: [1, '#ff8a1f', '#a84800', (g) => { g.fillStyle = '#dfe5f5'; g.fillRect(.27, .07, .44, .28); g.fillStyle = INK; g.fillRect(.54, .1, .1, .2); g.fillStyle = WHITE; g.fillRect(.2, .48, .6, .44); line(g, '#a84800', .04, .28, .62, .72, .62); line(g, '#a84800', .04, .28, .76, .6, .76); }],
  gold: [2, GOLD, '#c67a00', (g) => { g.save(); g.translate(.5, .5); cork(g, .34); g.restore(); }],
  stone: [2, '#8f86ea', '#4e43ad', (g, v) => { line(g, '#4e43ad', .05, .08, .5, .92, .5); line(g, '#4e43ad', .05, v ? .35 : .6, .08, v ? .35 : .6, .5); line(g, '#4e43ad', .05, v ? .68 : .3, .5, v ? .68 : .3, .92); line(g, '#c4beff', .05, .14, .16, .26, .16); }],
  crystal: [2, '#e07bff', '#7a21b5', (g) => { poly(g, '#ffd4ff', .04, .36, .86, .22, .5, .36, .18, .5, .5, .48, .86); poly(g, '#a83be8', .04, .56, .86, .54, .56, .68, .34, .8, .58, .76, .86); }],
  box: [3, '#19b5a5', '#0b6f69', (g) => { for (let i = 0; i < 5; i++) line(g, '#0b6f69', .06, .18 + i * .16, .18, .18 + i * .16, .82); }],
  barrel: [1, '#f2402f', '#8c1520', (g) => { g.fillStyle = '#ffd21f'; g.fillRect(.06, .33, .88, .34); poly(g, INK, 0, .5, .36, .64, .62, .36, .62); g.fillStyle = '#8c1520'; g.fillRect(.06, .19, .88, .06); g.fillRect(.06, .76, .88, .06); }],
  chest: [1, '#b5602a', '#6e3212', (g) => { g.fillStyle = GOLD; for (const x of [.14, .74]) g.fillRect(x, .05, .12, .9); g.fillStyle = INK; g.fillRect(.05, .42, .9, .07); g.fillStyle = GOLD; g.beginPath(); g.roundRect(.37, .34, .26, .3, .06); g.fill(); g.strokeStyle = INK; g.lineWidth = .04; g.stroke(); disc(g, INK, .5, .47, .045); }],
  power: [1, WHITE, '#ff2f6e', (g) => { disc(g, '#ff2f6e', .5, .5, .36, .04); g.strokeStyle = WHITE; g.lineWidth = .2; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(.5, .5, .265, i * PI / 2 + .1, i * PI / 2 + .75); g.stroke(); } disc(g, GOLD, .5, .5, .15, .04); }], // Rettungsring
};
// Zonen: Hintergrund, häufige, zweite und seltene Blöcke
const ZONES = [
  ['#35a4f4', 'sand', 'crate', 'shell'], ['#0fa6a6', 'sand', 'shell', 'coral'], ['#4a45cc', 'algae', 'stone', 'gold'], ['#2468e0', 'ice', 'ice', 'stone'],
  ['#1f9a8c', 'crate', 'box', 'gold'], ['#dd3f7d', 'server', 'server', 'floppy'], ['#6a2fc8', 'stone', 'gold', 'crate'], ['#2440bd', 'crystal', 'stone', 'algae'],
];
const zone = (k) => ZONES[((k % 8) + 8) % 8];
const MODES = [['giant', 'RIESIG!', 3.4], ['drill', 'BOHRER!', 1.5], ['gold', 'GOLDRAUSCH!', 3.8], ['magnet', 'MAGNET!', 3.4]];
const rough = (x, y) => floor(hash(x, y) * 4096) / 4096; // grob gerundet: auf jedem Gerät derselbe Ablauf
const startX = (k) => 1.4 + 3.2 * rough(k, 911);

function material(k, c, r) {
  const z = zone(k), y = k * R + r, n = noise(c * .55 + 40, y * .5), e = hash(c + 3, y);
  if (r > C && e < .035) return null;
  if (e > .97) return 'barrel';
  if (e > .964) return 'chest';
  return n > .62 ? z[2] : e > .84 ? z[3] : z[1];
}

/** Rechnet einen Abschnitt durch: Bahn und alle Ereignisse mit Zeitpunkt */
function simulate(k, seed) {
  let n = 0; const rnd = () => rough(k * 3.1 + n++ * .71, seed * 17 + 5);
  const cells = []; for (let r = 0; r < R; r++) for (let c = 0; c < W; c++) { const m = r < C ? null : material(k, c, r); cells.push(m && { m, c, r, hp: M[m][0], full: M[m][0], hits: [], tb: 1e9 }); }
  const at = (c, r) => { const q = c >= 0 && c < W && r >= 0 && r < R ? cells[r * W + c] : null; return q && q.tb > 1e8 ? q : null; };
  const X = [], Y = [], A = [], hits = [], breaks = [], booms = [], fuses = []; let power = null, treasure = 0;
  let x = startX(k), y = Y0, vx = 0, vy = V0, a = 0, w = 1.5, t = 0, rad = RAD, mode = '', until = 0, last = -1, tick = 0;
  const mark = () => { X.push(x); Y.push(y); A.push(a); };
  const smash = (q, pull) => {
    if (q.tb < 1e8) return; q.tb = t;
    if (!power && hits.length >= 4 && !pull) { q.m = 'power'; const [id, word, len] = MODES[floor(rough(k, 77) * 4)]; mode = id; until = t + len; power = { id, word, t, end: until, x: q.c + .5, y: q.r + .5 }; }
    else if (power && !mode && treasure < 1 && t > power.end + .8) { q.m = 'chest'; treasure++; }
    else if (hits.length === 1 && q.c === floor(x) && rough(k, 31) < .5) q.m = 'chest';
    if (q.m === 'barrel') fuses.push({ t: t + .22, x: q.c + .5, y: q.r + .5 });
    breaks.push({ t, q, pull, loot: q.m === 'chest' ? 16 : q.m === 'gold' ? 3 : mode === 'gold' ? 2 : pull ? 1 : 0, gold: mode === 'gold' });
  };
  const hurt = (q, d) => { q.hp -= d; q.hits.push([t, q.hp / q.full]); if (q.hp <= 0) smash(q); };
  const gap = (c, r) => { const dx = x - clamp(x, c, c + 1), dy = y - clamp(y, r, r + 1); return sqrt(dx * dx + dy * dy); };
  const around = (d, fn) => { for (let r = floor(y - d); r <= floor(y + d); r++) for (let c = floor(x - d); c <= floor(x + d); c++) { const q = at(c, r); if (q && gap(c, r) < d) fn(q); } };

  while (y < R + .7 && t < 19) {
    mark(); t += DT;
    if (mode && t > until) { mode = ''; rad = RAD; }
    if (mode === 'giant' && rad < 1.45) { rad = 1.45; x = clamp(x, rad, W - rad); around(rad, smash); }
    for (const f of fuses) if (!f.done && t >= f.t) {
      f.done = true; booms.push({ t, x: f.x, y: f.y });
      for (const q of cells) if (q && q.tb > 1e8 && (q.c + .5 - f.x) ** 2 + (q.r + .5 - f.y) ** 2 < 4.4) smash(q);
      const dx = x - f.x, dy = y - f.y; if (dx * dx + dy * dy < 9 && mode !== 'drill') { vy = -8.5; vx = clamp(dx * 3, -4, 4); w = vx * 2.4; }
    }
    if (mode === 'magnet' && t > tick) { tick = t + .17; let best = null, bs = 9; around(3.1, (q) => { const s = gap(q.c, q.r) + rnd() * 2; if (s < bs) { bs = s; best = q; } }); if (best) smash(best, true); }
    if (mode === 'drill') { vy += (8 - vy) * .06; vx = (W / 2 - x) * .8; w = -a * 9; around(rad + .08, smash); if (t > tick) { tick = t + .13; hits.push({ t, x, y: y + rad, p: 5, drill: true }); } }
    else vy = min(17, vy + G * DT);
    x += vx * DT; y += vy * DT;
    const turn = a - round(a / TAU) * TAU; w += (-turn * 34 - w * 2) * DT; a += w * DT;
    if (x < rad || x > W - rad) { x = clamp(x, rad, W - rad); vx = -vx * .8; }
    if (mode === 'drill') continue;
    let near = null, nd = rad; around(rad, (q) => { const d = gap(q.c, q.r); if (d < nd) { nd = d; near = q; } });
    if (!near) continue;
    const px = clamp(x, near.c, near.c + 1), py = clamp(y, near.r, near.r + 1);
    let nx = 0, ny = -1; if (nd > .001) { nx = (x - px) / nd; ny = (y - py) / nd; }
    x += nx * (rad - nd); y += ny * (rad - nd);
    const sp = -(vx * nx + vy * ny); if (sp <= 0) continue;
    if (t - last < .06 || (sp < 1.2 && t - last < .3)) { vx += nx * sp; vy += ny * sp; continue; }
    last = t; hits.push({ t, x: px, y: py, p: sp });
    const lag = C + (R - C) * (t - .5) / (T - 1.6) - y; // Rückstand auf den Plan: hinten kräftiger, vorn sanfter
    const hard = sp > 13, dmg = max(1, (mode === 'giant' || mode === 'gold' || hard ? 3 : sp > 8 ? 2 : 1) + (t > T - 1.5 ? 6 : lag > 2 ? 2 : lag > .5 ? 1 : lag < -2.5 ? -1 : 0));
    around(rad + (hard ? .75 : mode === 'giant' ? .6 : .16), (q) => { if ((q.c + .5 - x) * -nx + (q.r + .5 - y) * -ny > .15) hurt(q, q === near ? dmg + 1 : dmg); });
    if (near.tb < 1e8 && ny < -.4 && (t > T - 1.5 || (sp > 9.5 && !hard))) { vy *= t > T - 1.5 ? .8 : .45; continue; } // schlägt durch
    if (ny < -.35) {
      vy = -(5 + 3.6 * rnd()) * (mode === 'giant' ? .95 : 1) * (lag < -2.5 ? 1.2 : 1);
      vx = y > R - 8 ? clamp((startX(k + 1) - x) * 2, -3, 3) : clamp((rnd() - .5) * 6 + (W / 2 - x) * .7, -3.4, 3.4);
    } else { vx += nx * sp * 1.6; vy += ny * sp * 1.4; }
    w = (vx >= 0 ? 1 : -1) * (3 + 7 * rnd());
  }
  // freier Fall in die nächste Höhle, genau auf deren Startpunkt
  const ty = R + Y0, tx = startX(k + 1), len = 2 * (ty - y) / (max(3, vy) + V0), steps = max(2, round(len / DT)), ta = round(a / TAU) * TAU, s0 = [x, y, a, vx, vy, w];
  if (power) power.end = min(power.end, t);
  for (let i = 0; i <= steps; i++) {
    const m = i / steps, L = steps * DT, h0 = (1 + 2 * m) * (1 - m) ** 2, h1 = m * (1 - m) ** 2 * L, h2 = m * m * (3 - 2 * m), h3 = m * m * (m - 1) * L;
    x = s0[0] * h0 + s0[3] * h1 + tx * h2; y = s0[1] * h0 + s0[4] * h1 + ty * h2 + V0 * h3; a = s0[2] * h0 + s0[5] * h1 + ta * h2 + 1.5 * h3; mark();
  }
  return { k, X, Y, A, D: (X.length - 1) * DT, cells, hits, breaks, booms, power, end: ta };
}

/** Wählt den Durchlauf, dessen Dauer am besten passt, und dehnt ihn auf genau T; hält nach jedem Versuch an */
function* plan(k) {
  let s = null; for (let i = 0; i < 9; i++) { const q = simulate(k, i); if (!s || abs(q.D - T) < abs(s.D - T)) s = q; if (abs(s.D - T) < .9) break; yield; }
  const f = s.f = T / s.D;
  for (const e of [...s.hits, ...s.breaks, ...s.booms]) e.t *= f;
  for (const q of s.cells) if (q) { if (q.tb < 1e8) q.tb *= f; for (const e of q.hits) e[0] *= f; }
  if (s.power) { s.power.t *= f; s.power.end *= f; }
  s.deep = []; let m = 0; for (const y of s.Y) s.deep.push(m = max(m, y));
  // Korken entlang der Fallstrecke
  s.corks = []; let ly = -9; s.Y.forEach((y, i) => { if ((y < C - 1.6 || y > R + 1.2) && y - ly > .85 && (i < 200 || y > R)) { ly = y; s.corks.push([s.X[i], y + .3, i * DT * f]); } });
  return s;
}

/** Block an fester Stelle samt Bildvariante; die Ränder außerhalb des Spielfelds bleiben gemerkt */
function side(s, c, r) {
  const id = (c + 99) * R + r, m = (s.side ??= new Map()).get(id); if (m) return m;
  const q = c >= 0 && c < W ? s.cells[r * W + c] : null, e = hash(c, s.k * R + r + .5), v = { m: q ? q.m : material(s.k, c, r), v: e < .1 ? 1 : e < .55 ? 0 : 2 };
  s.side.set(id, v); return v;
}

const finish = (job) => { let q; do q = job.next(); while (!q.done); return q.value; };

function sprites(cell) {
  const px = max(8, Math.ceil(cell)), out = {}, mk = (n, fn) => { const c = document.createElement('canvas'); c.width = c.height = round(px * n); const g = c.getContext('2d'); g.scale(px, px); g.lineJoin = g.lineCap = 'round'; fn(g); return c; };
  for (const [id, [, c, dark, draw]] of Object.entries(M)) out[id] = [0, 1, 2].map((v) => mk(1, (g) => {
    const body = () => { g.beginPath(); g.roundRect(.03, .03, .94, .94, .13); };
    body(); g.fillStyle = c; g.fill(); g.save(); body(); g.clip(); g.fillStyle = dark; g.fillRect(0, .88, 1, .12); draw(g, v); g.restore(); body(); g.strokeStyle = INK; g.lineWidth = .06; g.stroke();
  }));
  out.crack = [0, 1].map((v) => mk(1, (g) => { for (const [c, l, o] of [[WHITE, .05, .025], [INK, .065, 0]]) { line(g, c, l, .48 + o, .06 + o, .56 + o, .3, .38 + o, .46, .55 + o, .66, .44 + o, .94); line(g, c, l, .38 + o, .46 + o, .1, .38 + o); if (v) { line(g, c, l, .55 + o, .66 + o, .92, .52 + o); line(g, c, l, .56 + o, .3 + o, .88, .16 + o); line(g, c, l, .44 + o, .8 + o, .12, .84 + o); } } }));
  out.cork = mk(1, (g) => { g.translate(.5, .5); cork(g, .43); });
  return out;
}

/** Anker in Einheiten seines Radius; mode steuert die Verwandlung */
function anchor(g, col, mode, p, look, squint, blink, t) {
  g.lineJoin = g.lineCap = 'round';
  const steel = mode === 'gold' ? GOLD : col, drill = mode === 'drill', mag = mode === 'magnet';
  const parts = (c, l, solid) => {
    g.strokeStyle = g.fillStyle = c; g.lineWidth = .24 + l;
    g.beginPath(); g.arc(0, -.76, .17, 0, TAU); g.lineWidth = .13 + l; g.stroke(); g.lineWidth = .24 + l;
    g.beginPath(); g.moveTo(-.4, -.42); g.lineTo(.4, -.42); g.moveTo(0, -.52); g.lineTo(0, .62);
    if (!drill) { g.moveTo(cos(2.86) * .74, -.06 + sin(2.86) * .74); g.arc(0, -.06, .74, 2.86, .28, true); } g.stroke();
    if (drill) { g.lineWidth = l + .02; g.beginPath(); g.moveTo(-.5, .3); g.lineTo(.5, .3); g.lineTo(0, 1.15); g.closePath(); g.fill(); g.stroke(); }
    else for (const e of [-1, 1]) { g.lineWidth = l + .04; if (mag && solid) g.fillStyle = g.strokeStyle = WHITE; g.beginPath(); if (mag) g.rect(e * .72 - .16, -.24, .32, .3); else { g.moveTo(e * .98, .2); g.lineTo(e * .8, -.32); g.lineTo(e * .4, .12); } g.closePath(); g.fill(); g.stroke(); }
  };
  parts(WHITE, .34); parts(INK, .2); parts(steel, 0, true);
  if (drill) { g.save(); g.beginPath(); g.moveTo(-.5, .3); g.lineTo(.5, .3); g.lineTo(0, 1.15); g.clip(); fill(g, 0, 0, INK); g.fillStyle = '#dfe5f5'; g.fillRect(-.6, .2, 1.2, 1); for (let i = -1; i < 5; i++) { const y = .3 + (i + (t * 4) % 1) * .24; line(g, '#ff8a1f', .1, -.6, y + .14, .6, y - .1); } g.restore(); }
  else { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .07; g.beginPath(); g.arc(0, -.06, .77, 2.5, 1.9, true); g.stroke(); }
  // Gesicht: Augen folgen der Bewegung, beim Aufprall zugekniffen
  for (const e of [-1, 1]) {
    const x = e * .235;
    if (squint > .35) { disc(g, WHITE, x, -.02, .23, .075); line(g, INK, .1, x + e * .12, -.13, x - e * .09, -.02, x + e * .12, .09); }
    else { disc(g, WHITE, x, -.02, .25, .075); disc(g, INK, x + look[0] * .1, -.02 + look[1] * .11, .12); disc(g, WHITE, x + look[0] * .1 - .04, -.07 + look[1] * .11, .04); if (blink) { g.save(); g.beginPath(); g.arc(x, -.02, .25, 0, TAU); g.clip(); g.fillStyle = steel; g.fillRect(x - .3, -.3, .6, .32); g.restore(); } }
  }
  g.beginPath(); g.ellipse(0, .36, .09, .04 + .08 * p, 0, 0, TAU); g.fillStyle = INK; g.fill();
}

/** Hintergrund: Farbstufen je Zeile (Abschnitt R Zeilen, davon C Höhle), dahinter Fische und Blasen */
function kulisse(g, w, t, cell, sx, sy, top, rows, k, base, R, C, wy) {
  const Z = (i) => rgb(zone(i)[0]).map((v, j) => lerp(base[j], v, .8));
  const tone = (y, up) => { const i = floor(y / R), m = ease(((y / R - i) * R + .5) / (C - 2)), A = Z(k + i - 1), B = Z(k + i); return `rgb(${A.map((v, j) => round(lerp(lerp(v, B[j], m), 255, up))).join(',')})`; };
  for (let y = floor(top); y < top + rows; y++) { g.fillStyle = tone(y, 0); g.fillRect(0, floor(sy(y)), w, cell + 2); }
  const bottom = top + rows, cols = Math.ceil((w / cell - W) / 2);
  for (let i = floor(wy / 1.5) - 1; i <= (wy + rows) / 1.5 + 1; i++) for (let c = floor(-cols / 3) - 1; c <= (W + cols) / 3 + 1; c++) {
    const q = hash(c, i + 9), y = (i + .5 + .4 * hash(i, c)) * 1.5 - wy + top, r = .16 + .3 * hash(i, c + 4); g.fillStyle = tone(clamp(y, top, bottom), .2);
    let x = c * 3 + q * 3 + .3 * sin(t * .7 + i); if (q < .5) { g.beginPath(); g.arc(sx(x), sy(y), r * cell, 0, TAU); g.fill(); continue; }
    const e = i % 2 ? 1 : -1; x += e * .9 * sin(t * .3 + c * 2 + i); const f = e * (cos(t * .3 + c * 2 + i) < 0 ? -1 : 1), z = r * 1.5 * cell;
    g.beginPath(); g.ellipse(sx(x), sy(y), z, z * .55, 0, 0, TAU); g.moveTo(sx(x) - f * z * .7, sy(y)); g.lineTo(sx(x) - f * z * 1.6, sy(y) - z * .5); g.lineTo(sx(x) - f * z * 1.6, sy(y) + z * .5); g.fill();
  }
}
/** Explosion: runde Wolke statt Blitz */
function wolke(g, cell, X, Y, ex, d) {
  const m = d / .9;
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + ex, q = 2.1 * (1 - (1 - m) ** 3) * (.7 + .3 * hash(i, ex)), r = cell * .62 * (1 - m) * (.5 + 2 * min(.4, m)); disc(g, ['#ff7a1f', '#ffc91f', '#fff0c0'][i % 3], X + cos(a) * q * cell, Y + sin(a) * q * cell, r, max(1, cell * .05 * (1 - m))); }
}
/** Rufe, immer innerhalb der Fläche */
const rufer = (g, w, h, cell, HUD, sx, sy) => (txt, d, x, y, c, z) => {
  const m = d < .22 ? 1.25 * ease(d / .16) - .25 * ease((d - .12) / .1) : 1 - ease((d - .8) / .3); if (m <= .02) return;
  let fs = cell * z; g.font = `800 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const full = g.measureText(txt).width; if (full > w * .9) { fs *= w * .9 / full; } const half = min(full, w * .9) / 2 * 1.05 + fs * .25;
  g.save(); g.translate(clamp(sx(x), half, w - half), clamp(sy(y), HUD * 3, h - fs)); g.rotate(-.07); g.scale(m, m); g.font = `800 ${fs}px ${FONT}`; g.lineWidth = fs * .28; g.strokeStyle = INK; g.strokeText(txt, 0, 0); g.fillStyle = c; g.fillText(txt, 0, 0); g.restore();
};
/** Kette hinter dem Anker; past(v) = Ort vor v Sekunden */
function kette(g, cell, t, size, gold, past, sx, sy) {
  const ring = (q) => [q[0] + sin(q[2]) * size * .85, q[1] - cos(q[2]) * size * .85];
  for (let i = 7; i > 0; i--) {
    const [px, py] = ring(past(i * .035)), y = py - i * .2, l = cell * .19;
    g.save(); g.translate(sx(px), sy(y)); g.rotate(sin(t * 5 - i * .7) * .3); g.beginPath(); g.ellipse(0, 0, i % 2 ? l * .42 : l * .8, l, 0, 0, TAU);
    g.strokeStyle = INK; g.lineWidth = cell * .17; g.stroke(); g.strokeStyle = gold ? GOLD : '#dfe5f5'; g.lineWidth = cell * .085; g.stroke(); g.restore();
  }
}
/** Strahlenkranz bzw. Magnetfeld */
function aura(g, cell, t, on, amt, X, Y) {
  g.save(); g.translate(X, Y); g.globalAlpha = .75 * amt;
  if (on === 'gold') { g.rotate(t * .5); g.fillStyle = '#ffe98a'; for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.beginPath(); g.moveTo(-cell * .12, 0); g.lineTo(-cell * .34, -cell * 2); g.lineTo(cell * .34, -cell * 2); g.lineTo(cell * .12, 0); g.fill(); } }
  else for (let i = 0; i < 3; i++) { const m = 1 - ((t * .8 + i / 3) % 1); g.strokeStyle = WHITE; g.globalAlpha = amt * (1 - m) * .9; g.lineWidth = cell * .1; g.beginPath(); g.arc(0, 0, cell * (.9 + 2.3 * m), 0, TAU); g.stroke(); }
  g.restore();
}
/** Splitter eines zerschlagenen Blocks */
function splitter(g, cell, e, d, oy, ax, bottom, sx, sy) {
  const [, c, dark] = M[e.q.m], s = e.q.c * 7 + e.q.r;
  for (let i = 0; i < 5; i++) {
    const vx = (hash(s, i) - .5) * 7 + (e.q.c + .5 - ax) * .6, vy = -2 - 6 * hash(i, s), X = e.q.c + .2 + .6 * hash(i, s + 1) + vx * d, Y = e.q.r + .2 + .3 * (i % 3) + oy + vy * d + 9 * d * d, r = (.15 + .16 * hash(s, i + 7)) * cell * (1 - (d / 1.1) ** 3); if (Y > bottom + 1 || r < .5) continue;
    const w = d * (hash(i, s) - .5) * 16, co = cos(w) * r, si = sin(w) * r, PX = sx(X), PY = sy(Y);
    poly(g, e.gold ? GOLD : i % 3 ? c : dark, max(.8, cell * .045), PX - co + si * .7, PY - si - co * .7, PX + co * .8 + si, PY + si * .8 - co, PX + co - si * .6, PY + si + co * .6, PX - co * .5 - si, PY - si * .5 + co);
  }
}
/** Beute: spritzt hoch und wird vom Anker eingesammelt */
function beute(g, cell, spr, e, d, oy, ax, ay, sx, sy) {
  for (let i = 0; i < e.loot; i++) {
    const s = e.q.c * 5 + e.q.r + i * 3, big = e.loot > 9, go = .4 + .035 * i, m = clamp((d - go) / .5); if (m >= 1) continue;
    const X = e.q.c + .5 + (hash(s, 2) - .5) * (big ? 7 : 4) * min(d, go + .2), Y = e.q.r + .5 + oy - (big ? 6 + 5 * hash(s, 5) : 5) * d + 9 * d * d, z = cell * (big ? .56 : .46) * (1 - .4 * m) * min(1, d * 9), mm = m * m, wd = z * max(.25, abs(cos(d * 7 + i)));
    const PX = sx(lerp(X, ax, mm)), PY = sy(lerp(Y, ay, mm)); if (big && i % 4 === 1) { const r = z * .5; poly(g, ['#4dffc3', '#ff5dc8'][(i >> 2) % 2], max(1, cell * .05), PX - r, PY - r * .3, PX - r * .5, PY - r * .8, PX + r * .5, PY - r * .8, PX + r, PY - r * .3, PX, PY + r); } else g.drawImage(spr.cork, PX - wd / 2, PY - z / 2, wd, z);
  }
}

function drop(g, w, h, t, [bgA, col], st, item) {
  const live = spiel.mitspielen(t, item);
  const cell = min(w / (W + .4), h / (live ? 8.4 : 7.2)), k = floor(t / T), u = t - k * T, x0 = w / 2 - cell * W / 2;
  if (st.cell !== cell) { st.cell = cell; st.spr = sprites(cell); st.greif = new Map(); st.matt = new Map(); }
  if (live) return runde(g, w, h, t, [bgA, col], st, live, cell, x0);
  st.sec ??= new Map();
  const sec = (i) => { if (!st.sec.has(i)) { st.sec.set(i, finish(st.next?.k === i ? st.next.job : plan(i))); st.next = null; } return st.sec.get(i); };
  for (const i of st.sec.keys()) if (i < k - 1 || i > k + 2) st.sec.delete(i);
  const near = [sec(k - 1), sec(k), sec(k + 1)]; // den übernächsten Abschnitt nebenbei vorbereiten, damit der Wechsel nicht ruckelt
  if (u > 4 && !st.sec.has(k + 2)) { if (st.next?.k !== k + 2) st.next = { k: k + 2, job: plan(k + 2) }; const q = st.next.job.next(); if (q.done) { st.sec.set(k + 2, q.value); st.next = null; } }
  /** Ort des Ankers zur Zeit v relativ zum Abschnittsbeginn */
  const pos = (v) => {
    const o = v < 0 ? -1 : v >= T ? 1 : 0, s = near[o + 1], f = clamp((v - o * T) / T) * (s.X.length - 1), i = min(s.X.length - 2, floor(f)), m = f - i;
    return [lerp(s.X[i], s.X[i + 1], m), lerp(s.Y[i], s.Y[i + 1], m) + o * R, lerp(s.A[i], s.A[i + 1], m), s.deep[i] + o * R];
  };
  let cy = 0, ws = 0; for (let j = -9; j <= 9; j++) { const q = 10 - abs(j); cy += pos(u + .1 + j * .075)[1] * q; ws += q; } cy /= ws;
  const ahead = cy - pos(u)[1], lim = h / cell * .2; if (ahead > 0) cy += lim * Math.tanh(ahead / lim) - ahead; // beim Fallen nicht unter den Zähler rutschen
  const recent = (list, age, fn) => near.forEach((s, o) => { for (const e of s[list]) { const d = u - e.t - (o - 1) * T; if (d >= 0 && d < age) fn(e, d, (o - 1) * R, s); } });
  let shake = 0, squash = 0, squint = 0; const jolts = [];
  recent('hits', .6, (e, d, oy) => { const p = clamp(e.p / 14, .2, 1); shake += p * p * exp(-9 * d) * sin(30 * d) * .16; if (!e.drill) { squash += p * exp(-8 * d) * cos(17 * d) * .34; squint = max(squint, p * (1 - d / .45)); } if (d < .45) jolts.push([e.x, e.y + oy, p * exp(-9 * d) * sin(24 * d) * .17]); });
  recent('booms', .7, (e, d) => { shake += exp(-6 * d) * sin(26 * d) * .25; });
  const top = cy + shake - h / cell * .43, sx = (x) => x0 + x * cell, sy = (y) => (y - top) * cell, rows = h / cell;
  const HUD = max(10, min(w * .135, h * .12)); // Schriftgröße des Zählers
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';

  // Hintergrund: Farbstufen je Zeile, weicher Übergang in der Höhle
  const base = rgb(bgA), bottom = top + rows, cols = Math.ceil((w / cell - W) / 2);
  kulisse(g, w, t, cell, sx, sy, top, rows, k, base, R, C, top * .55 + k * R * .55);
  // Leuchtturm steht in der obersten Zone auf dem Höhlenboden, Tang in allen
  for (let o = -1; o < 2; o++) {
    const fy = o * R + C; if (fy < top - 1 || fy > bottom + 7) continue;
    if ((k + o) % 8 === 0) { const lx = startX(k + o) > 3 ? .95 : 5.05; g.save(); g.translate(sx(lx), sy(fy)); g.scale(cell * 5.6, cell * 5.6); kalkgrund(g, .01, { halo: .02 }); g.restore(); }
    if (fy < bottom + 2) for (let c = -cols; c < W + cols; c++) {
      if (hash(c, k + o) < .45) continue; const q = c >= 0 && c < W && near[o + 1].cells[C * W + c]; if (q && u - o * T > q.tb) continue;
      const M2 = M[zone(k + o)[3]], X = sx(c + .5), Yb = sy(fy) + 2, H = cell * (.5 + .7 * hash(k + o, c)), sw = sin(t * 1.4 + c) * cell * .16;
      for (const [cc, l] of [[INK, .3], [M2[1], .19]]) { g.strokeStyle = cc; g.lineWidth = cell * l; g.beginPath(); g.moveTo(X, Yb); g.quadraticCurveTo(X - sw, Yb - H * .5, X + sw, Yb - H); g.stroke(); }
    }
  }
  // Korken in der Fallstrecke
  near.forEach((s, o) => s.corks.forEach(([x, y, tc], i) => { const Y = y + (o - 1) * R; if (Y < top - 1 || Y > bottom + 1 || u - (o - 1) * T > tc) return; const sp = max(.15, abs(cos(t * 3 + i * .5))) * cell * .62; g.drawImage(st.spr.cork, sx(x) - sp / 2, sy(Y) - cell * .31, sp, cell * .62); }));

  // Blöcke
  for (let r = floor(top); r <= bottom; r++) {
    const o = floor(r / R), lr = r - o * R; if (lr < C || abs(o) > 1) continue; const s = near[o + 1], v = u - o * T;
    for (let c = -cols; c < W + cols; c++) {
      const q = c >= 0 && c < W ? s.cells[lr * W + c] : null; if (q ? v >= q.tb : c >= 0 && c < W) continue;
      const b = side(s, c, lr), spr = b.m && st.spr[b.m][b.v]; if (!spr) continue;
      let dy = 0, dx = 0; for (const [jx, jy, a] of jolts) { const ex = c + .5 - jx, ey = r + .5 - jy, d = ex * ex + ey * ey; if (d < 9) { const f = a * (1 - d / 9); dy += f; dx += f * ex * .2; } }
      let S = spr.width, X = round(sx(c + dx)), Y = round(sy(r + dy));
      if (b.m === 'chest' || b.m === 'power') { S = cell * (1.14 + .05 * sin(t * 5 + r)); X -= (S - cell) / 2; Y -= (S - cell) / 2; g.drawImage(spr, X, Y, S, S); } else g.drawImage(spr, X, Y);
      if (q && q.hits.length) { let f = 1; for (const e of q.hits) if (e[0] <= v) f = e[1]; if (f < 1) g.drawImage(st.spr.crack[f < .5 ? 1 : 0], X, Y, S, S); }
    }
  }

  const [ax, ay, ang] = pos(u), prev = pos(u - .04), next = pos(u + .04), S = near[1], P = S.power;
  const on = P && u >= P.t && u < P.end ? P.id : '', amt = on ? min(ease((u - P.t) / .3), ease((P.end - u) / .3)) : 0;
  const size = RAD * (1 + (on === 'giant' ? .73 : on ? .12 : 0) * amt) * 1.06;

  // Zündende Fässer und Explosionen: runde Wolke statt Blitz
  recent('booms', .9, (e, d, oy) => wolke(g, cell, sx(e.x), sy(e.y + oy), e.x, d));
  // Magnet zieht ganze Blöcke heran
  recent('breaks', .5, (e, d, oy) => { if (!e.pull) return; const m = (d / .5) ** 2, z = cell * (1 - .7 * m); g.save(); g.translate(sx(lerp(e.q.c + .5, ax, m)), sy(lerp(e.q.r + .5 + oy, ay, m))); g.rotate(m * 5); g.drawImage(st.spr[e.q.m][0], -z / 2, -z / 2, z, z); g.restore(); });

  const shout = rufer(g, w, h, cell, HUD, sx, sy);

  // Kette hinter dem Anker
  kette(g, cell, t, size, on === 'gold', (v) => pos(u - v), sx, sy);
  if (on === 'gold' || on === 'magnet') aura(g, cell, t, on, amt, sx(ax), sy(ay));
  // Splitter fliegen hinter dem Anker, damit er immer lesbar bleibt
  recent('breaks', 1.1, (e, d, oy) => { if (!e.pull) splitter(g, cell, e, d, oy, ax, bottom, sx, sy); });
  const vx = next[0] - prev[0], vy = next[1] - prev[1], sp = sqrt(vx * vx + vy * vy) || 1, q = clamp(squash, -.2, .34);
  g.save(); g.translate(sx(ax), sy(ay + max(0, q) * size * .4)); g.scale(cell * size * (1 + q * .55), cell * size * (1 - q * .75)); g.rotate(ang); // Blick im gedrehten Kopf
  const lx = vx / sp, ly = vy / sp; anchor(g, col, on, clamp(sp * 1.1), [lx * cos(ang) + ly * sin(ang), ly * cos(ang) - lx * sin(ang)], on === 'drill' ? 0 : squint, hash(floor(t * 5), 3) < .06, t); g.restore();

  recent('breaks', 1.7, (e, d, oy) => beute(g, cell, st.spr, e, d, oy, ax, ay, sx, sy));
  // Rufe zuletzt, damit Anker und Beute sie nicht verdecken
  recent('booms', 1.1, (e, d, oy) => { if (hash(e.x, e.y + 2) < .5) shout('RUMMS!', d, e.x, e.y + oy + 1.4, '#ff8a1f', .7); });
  recent('breaks', 1.1, (e, d, oy) => { if (e.q.m === 'chest' && !(P && u > P.t - 1 && u < P.t + 1.1)) shout('PLOPP!', d, e.q.c + .5, e.q.r + 2.2 + oy, GOLD, .85); });
  if (P && u > P.t && u < P.t + 1.1) shout(P.word, u - P.t, W / 2, ay + 2.7, WHITE, .95);

  // Tiefe; nach einer halben Stunde ist der tiefste Punkt der Meere erreicht, dann fällt er wieder vom Himmel
  let deep = 0; for (let j = -6; j <= 6; j++) deep += pos(u + j * .22)[3] * (7 - abs(j)) / 49; // geglättet, damit der Zähler auch beim Hüpfen läuft
  const depth = max(0, floor(((((k % WRAP) + WRAP) % WRAP) * R + deep) * 2.85)), fs = HUD, txt = `${depth} m`;
  g.font = `800 ${fs}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'right'; g.lineWidth = fs * .24; g.strokeStyle = INK; g.strokeText(txt, w - fs * .4, fs * .85); g.fillStyle = GOLD; g.fillText(txt, w - fs * .4, fs * .85);
  if (on) { const bw = fs * 2.6, bh = fs * .2, m = (P.end - u) / (P.end - P.t); g.fillStyle = INK; g.beginPath(); g.roundRect(w - fs * .4 - bw, fs * 1.5, bw, bh * 1.8, bh); g.fill(); g.fillStyle = WHITE; g.beginPath(); g.roundRect(w - fs * .4 - bw + bh * .4, fs * 1.5 + bh * .4, max(bh, (bw - bh * .8) * m), bh, bh / 2); g.fill(); }
  g.restore();
}

/* ---------- Mitspielen: die Runde wird live gerechnet. Zeilen zählen ab 0 durch, GC Zeilen je Abschnitt sind Höhle ---------- */
const GR = 20, GC = 3, TOP = 4, START = 1.5, WARTEN = 3.5, GROSS = .68;
// je Zone: zwei weiche Baustoffe und der harte. Lila Stein (2 Schläge) und türkise Kiste (3) heißen überall „hart“.
const WEICH = [['sand', 'shell', 'stone'], ['sand', 'shell', 'stone'], ['algae', 'sand', 'stone'], ['shell', 'algae', 'stone'], ['sand', 'floppy', 'box'], ['floppy', 'sand', 'box'], ['sand', 'shell', 'stone'], ['algae', 'shell', 'stone']];
const block = (m, c, r) => ({ m, c, r, hp: M[m][0], full: M[m][0] });

/** Baut Zeilen bis einschließlich 'bis'. Durch jede Zeile führt ein weicher Weg (r.weg), der höchstens eine Spalte wandert. */
function bauen(r, bis) {
  for (; r.gebaut <= bis; r.gebaut++) {
    const y = r.gebaut, s = floor(y / GR), lr = y - s * GR, z = WEICH[s % 8], rnd = (i) => hash((r.n % 9973) + i * 17.31, y * 1.713 + i);
    const cave = y < TOP || (s > 0 && lr < GC), row = Array(W).fill(null);
    const vor = r.weg; if (y > TOP + 1 && y % 3 === 0 && rnd(1) < .8) r.weg += r.weg === 0 ? 1 : r.weg === W - 1 || rnd(2) < .5 ? -1 : 1;
    r.wege[y] = r.weg;
    if (cave) { if (y >= TOP && lr === 1) for (let i = 0; i < 3; i++) r.corks.push({ x: floor(rnd(20 + i) * W) + .5, y: y - .5 + i * .8, weg: 0 }); }
    else {
      const hart = y < TOP + 4 ? 0 : min(.65, .4 + (y - TOP) * .006), fass = y < 14 ? 0 : min(.13, .05 + (y - 14) * .0008);
      for (let c = 0; c < W; c++) {
        const e = rnd(c + 3), soft = z[rnd(c + 40) < .7 ? 0 : 1];
        let m = e < fass ? 'barrel' : e < fass + hart ? (rnd(c + 60) < .4 ? 'box' : z[2]) : e < fass + hart + .035 ? 'gold' : e < fass + hart + .055 ? 'chest' : e > .965 && y > TOP + 2 ? null : soft;
        if (c === r.weg || c === vor) m = soft;
        if (m) row[c] = block(m, c, y);
      }
      // Rettungsring einmal je Abschnitt, die erste Truhe gleich am Anfang: beides liegt auf dem Weg
      if (y === TOP + 2) row[r.weg] = block('chest', r.weg, y);
      if (y === s * GR + 8 + floor(hash(r.n % 9973, s + 5) * 9)) row[r.weg] = block('power', r.weg, y);
    }
    r.rows[y] = row;
  }
}
const feld = (r, c, y) => (c < 0 || c >= W || y < 0 ? null : (y >= r.gebaut && bauen(r, y), r.rows[y]?.[c] || null));

/** Eine Runde. Ereignisse haben dieselbe Form wie im Film, damit dieselbe Grafik sie zeichnet. */
export function neueRunde(n) {
  const r = { n, tau: 0, tot: 0, total: 0, best: 0, plus: 0, x: 3.5, y: START, vy: 0, a: 0, w: 1.5, ziel: 3.5, halt: 0, seite: 0, bonk: 0, tief: START, cam: START, J: -3.5, schutz: 0, taumel: -9, hitze: -9, knapp: 0,
    modus: null, mag: 0, art: floor(hash(n % 9973, 77) * 4), rows: [], wege: [], gebaut: 0, weg: 3, corks: [], H: [], hits: [], breaks: [], booms: [], rufe: [] };
  bauen(r, 14); r.H.push([r.x, r.y, r.a]); return r;
}
const gibt = (r, p) => { r.plus += p; r.total = floor((r.tief - START) * 3) + r.plus; };

/** Ein Block ist zerschlagen */
function bruch(r, q, pull) {
  r.rows[q.r][q.c] = null; const id = r.modus?.id, gold = id === 'gold', mal = gold ? 2 : 1;
  r.breaks.push({ t: r.tau, q, pull, gold, loot: q.m === 'chest' ? 16 : q.m === 'gold' ? 3 : gold ? 2 : pull ? 1 : 0 });
  const p = (q.m === 'chest' ? 100 : q.m === 'gold' ? 25 : q.m === 'power' ? 50 : pull ? 5 : 0) * mal;
  if (p) { gibt(r, p); r.rufe.push({ t: r.tau, txt: q.m === 'chest' ? 'PLOPP! +' + p : '+' + p, x: q.c + .5, y: q.r + 1.6, c: GOLD, z: q.m === 'chest' ? .7 : .45 }); }
  if (q.m === 'power') { const [m, word, len] = MODES[r.art++ % 4]; r.modus = { id: m, word, t: r.tau, end: r.tau + (m === 'drill' ? 1.8 : len + .6) }; r.rufe.push({ t: r.tau, txt: word, x: W / 2, y: q.r + 3, c: WHITE, z: .95 }); }
  if (q.m === 'barrel') {
    r.booms.push({ t: r.tau, x: q.c + .5, y: q.r + .5 });
    // Fass: wirft den Anker zurück und lässt den Greifer einen Satz machen. Mit Sonderkraft passiert nichts.
    if (!id || id === 'magnet') { r.vy = -10; r.taumel = r.tau; r.schutz = r.tau + 1.1; r.J = max(r.J, min(r.J + 1, r.y - 2.6)); r.rufe.push({ t: r.tau, txt: 'RUMMS!', x: q.c + .5, y: q.r - .6, c: '#ff8a1f', z: .8 }); }
  }
}
const schlag = (r, q, d) => { q.hp -= d; if (q.hp <= 0) bruch(r, q); };

/** Ein Rechenschritt von 1/60 s */
export function schritt(r, ein) {
  r.tau += TAKT; const { tau } = r;
  for (const l of [r.hits, r.breaks, r.booms, r.rufe]) while (l.length && tau - l[0].t > 2) l.shift();
  if (r.tot) return;
  if (r.modus && tau > r.modus.end) r.modus = null;
  const id = r.modus?.id, stark = id === 'giant' || id === 'gold';

  // Lenken: ein kurzer Druck rückt eine Spalte weiter, Halten fährt durch, Loslassen rastet ein
  const tipp = ein.richtung === 'links' ? -1 : ein.richtung === 'rechts' ? 1 : 0, dir = (ein.rechts ? 1 : 0) - (ein.links ? 1 : 0);
  if (tipp) { r.ziel = clamp(floor(r.ziel) + .5 + tipp, .5, W - .5); r.halt = 0; }
  if (dir) { r.halt += TAKT; r.seite = dir; if (r.halt > .25) r.ziel = clamp(r.ziel + dir * 5 * TAKT, .5, W - .5); }
  else { if (r.halt > .25) r.ziel = floor(clamp(r.ziel + r.seite * .2, 0, W - .01)) + .5; r.halt = 0; }
  let nx = r.x + clamp((r.ziel - r.x) * .3, -.2, .2); const col = floor(r.x), nc = floor(nx);
  if (nc !== col) { // seitlich im Weg: weiche Blöcke bricht er sofort, harte bekommen einen Schlag
    for (const y of new Set([floor(r.y), floor(r.y + .4)])) {
      const q = feld(r, nc, y); if (!q) continue;
      if (tau >= r.bonk) { r.bonk = tau + .22; r.hits.push({ t: tau, x: nc > col ? nc : col, y: r.y, p: 7 }); schlag(r, q, stark ? 3 : 1); }
      if (feld(r, nc, y)) { nx = r.x; r.ziel = col + .5; }
    }
  }
  r.x = nx; const c = floor(r.x);

  // Fallen und hüpfen
  r.vy = id === 'drill' && tau - r.taumel > .5 ? 9 : min(12, r.vy + 22 * TAKT); let ny = r.y + r.vy * TAKT;
  if (r.vy > 0) {
    const row = floor(ny + .5), q = feld(r, c, row);
    if (q) {
      ny = row - .5; const sp = r.vy, d = id === 'drill' || stark ? 3 : sp > 10 ? 2 : 1;
      r.hits.push({ t: tau, x: r.x, y: row, p: sp + 3, drill: id === 'drill' });
      r.vy = q.hp <= d ? 1.5 : -6.2; r.w = (hash(r.n % 9973, tau) < .5 ? -1 : 1) * (2 + 3 * hash(tau, 3));
      if (id === 'giant') for (const e of [-1, 1]) { const n = feld(r, c + e, row); if (n) schlag(r, n, d); }
      schlag(r, q, d); // zuletzt: ein Fass darf den Rückprall überschreiben
    }
  } else { const row = floor(ny - .45); if (row < floor(r.y - .45) && feld(r, c, row)) { ny = row + 1.45; r.vy = 0; } }
  r.y = ny;
  if (id === 'magnet' && tau > r.mag) { // zieht Blöcke unter und neben sich heran
    r.mag = tau + .17; let best = null, bs = 9;
    for (let y = floor(r.y - 1); y <= r.y + 2.6; y++) for (let x = c - 2; x <= c + 2; x++) { const q = feld(r, x, y); if (!q || q.m === 'barrel') continue; const s = sqrt((x + .5 - r.x) ** 2 + (y + .5 - r.y) ** 2) + hash(x + tau, y); if (s < bs) { bs = s; best = q; } }
    if (best) bruch(r, best, true);
  }
  for (const k of r.corks) if (!k.weg && abs(k.x - r.x) < .8 && abs(k.y - r.y) < .8) { k.weg = tau; gibt(r, 10); }
  while (r.corks.length && r.corks[0].y < r.y - 12) r.corks.shift();

  r.a += r.w * TAKT; const turn = r.a - round(r.a / TAU) * TAU; r.w += (-(turn - (r.ziel - r.x) * .35) * 34 - r.w * 3) * TAKT;
  r.tief = max(r.tief, r.y); gibt(r, 0); r.H.push([r.x, r.y, r.a]); if (r.H.length > 24) r.H.shift();
  r.cam += (r.y - r.cam) * .09; if (r.y - r.cam > 1) r.cam = r.y - 1;
  bauen(r, floor(r.y) + 14); if (r.J > 14) r.rows[floor(r.J) - 14] = null;

  // Der Greifer: wird stetig schneller und lässt sich nie weit abhängen
  if (tau > WARTEN) r.J += (1.2 + .03 * (tau - WARTEN)) * min(1, .4 + (tau - WARTEN) / 6) * TAKT;
  r.J = max(r.J, r.y - 7); if (tau < r.schutz) r.J = min(r.J, r.y - 1.2);
  if (r.y - r.J < 2.3 && tau - r.hitze > 7) { r.hitze = tau; r.rufe.push({ t: tau, txt: 'SCHNELL!', x: W / 2, y: r.y + 2.2, c: '#ff5a4d', z: .85 }); }
  if (r.J >= r.y - .4) { r.tot = tau; r.fang = [r.x, r.y, r.J]; r.modus = null; }
}
const spiel = spielbar({ name: 'anker', tasten: 'lr', knopf: 'Lenken', neu: neueRunde, schritt });

/** Zwei Ketten von y = -2,4 senkrecht nach oben, so lang wie 'bis' */
function ketten(g, bis) {
  const hy = -2.25;
  for (const e of [-1, 1]) for (let y = hy - .3, i = 0; y > -bis; y -= .36, i++) { g.beginPath(); g.ellipse(e * .58, y, i % 2 ? .09 : .17, .23, 0, 0, TAU); g.strokeStyle = INK; g.lineWidth = .17; g.stroke(); g.strokeStyle = '#dfe5f5'; g.lineWidth = .08; g.stroke(); }
}
/** Backen, Zähne und Kopf mit bösen Augen */
function schaufel(g, offen, wut, zu) {
  const hy = -2.25, tip = .12 + 2.45 * offen, aus = 1.9 + 1.2 * offen;
  const backe = (e) => { g.beginPath(); g.moveTo(0, hy); g.bezierCurveTo(e * aus * .8, hy - .1, e * aus * 1.12, -1.1, e * tip, 0); g.bezierCurveTo(e * (tip + .15 * offen), -.75 - .2 * offen, e * aus * .5, hy + .55, 0, hy + .5); g.closePath(); };
  for (const e of [-1, 1]) {
    backe(e); g.fillStyle = '#ff7a1f'; g.fill(); g.strokeStyle = INK; g.lineWidth = .11; g.stroke();
    g.save(); backe(e); g.clip(); g.strokeStyle = '#ffc91f'; g.lineWidth = .2; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(e * (.5 + i * .65), hy - .3); g.lineTo(e * (.1 + i * .65), hy + .8); } g.stroke(); g.restore(); backe(e); g.stroke();
    // Zähne an der Unterkante, nach innen
    for (let i = 0; i < 3; i++) { const m = i / 3, X = e * lerp(tip, aus * .78, m), Y = lerp(0, -1, m * m + m * .25); poly(g, WHITE, .07, X, Y - .18, X - e * .52, Y + .06 + .14 * m, X - e * .04, Y + .14 - .2 * m); }
  }
  g.fillStyle = '#ffc91f'; g.strokeStyle = INK; g.lineWidth = .11; g.beginPath(); g.roundRect(-1.05, hy - .72, 2.1, 1.2, .34); g.fill(); g.stroke();
  for (const e of [-1, 1]) {
    disc(g, WHITE, e * .46, hy - .08, .34, .08);
    if (zu) line(g, INK, .1, e * .46 - .2, hy - .06, e * .46 + .2, hy - .06); else disc(g, INK, e * .46 - e * .06, hy + .08, .15);
    line(g, INK, .17, e * .84, hy - .62 + .14 * (1 - wut), e * .14, hy - .34 - .06 * wut);
  }
}
/**
 * Der Greifer: Mitte unten bei (x, y) in Bildpunkten, z Bildpunkte je Block. offen 1 = Maul weit auf, 0 = zu. drin() malt die Beute ins Maul.
 * Ketten und Schaufel werden in Stufen vorgemalt, sonst kostet er mehr als alle Blöcke zusammen.
 */
function greifer(g, st, t, x, y, z, rot, offen, wut, oben, drin) {
  const bild = (key, bx, by, bw, bh, fn) => {
    let c = st.greif.get(key);
    if (!c) {
      if (st.greif.size > 40) st.greif.delete(st.greif.keys().next().value);
      c = document.createElement('canvas'); c.width = Math.ceil(bw * st.cell); c.height = Math.ceil(bh * st.cell); const k = c.getContext('2d'); k.lineJoin = k.lineCap = 'round'; k.scale(st.cell, st.cell); k.translate(-bx, -by); fn(k); st.greif.set(key, c);
    }
    g.drawImage(c, bx, by, c.width / st.cell, c.height / st.cell);
  };
  const o = round(clamp(offen) * 14) / 14, w = round(clamp(wut) * 3) / 3, zu = hash(floor(t * 4), 11) < .07;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z);
  for (let y0 = 0; y0 < oben - 2.7; y0 += 3.6) { g.save(); g.translate(0, -y0); bild('kette', -1, -6.33, 2, 3.6, (k) => ketten(k, 6.9)); g.restore(); } // zehn Glieder je Stück, damit die Stöße passen
  if (o < .6) { g.globalAlpha = 1 - o / .6; g.fillStyle = '#3b2150'; g.beginPath(); g.moveTo(-1.7, -1.35); g.quadraticCurveTo(0, -2.3, 1.7, -1.35); g.quadraticCurveTo(1.4, -.2, 0, -.1); g.quadraticCurveTo(-1.4, -.2, -1.7, -1.35); g.fill(); g.globalAlpha = 1; }
  drin?.();
  bild(`${o}|${w}|${zu}`, -3.4, -3.1, 6.8, 3.35, (k) => schaufel(k, o, w, zu));
  g.restore();
}

/** Abgedunkelter Block für außerhalb des Spielfelds, einmal gemalt */
function matt(st, m, v) {
  let c = st.matt.get(m + v);
  if (!c) { const a = st.spr[m][v]; c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const k = c.getContext('2d'); k.drawImage(a, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(11,13,29,.45)'; k.fillRect(0, 0, c.width, c.height); st.matt.set(m + v, c); }
  return c;
}

/** Ein Bild der laufenden oder gerade beendeten Runde */
function runde(g, w, h, t, [bgA, col], st, r, cell, x0) {
  const HUD = max(10, min(w * .135, h * .12)), rows = h / cell, q = r.tot ? r.tau - r.tot : 0;
  const recent = (list, age, fn) => { for (const e of r[list]) { const d = r.tau - e.t; if (d >= 0 && d < age) fn(e, d); } };
  let shake = 0, squash = 0, squint = 0; const jolts = [];
  recent('hits', .6, (e, d) => { const p = clamp(e.p / 14, .2, 1); shake += p * p * exp(-9 * d) * sin(30 * d) * .12; if (!e.drill) { squash += p * exp(-8 * d) * cos(17 * d) * .34; squint = max(squint, p * (.8 - d / .3)); } if (d < .45) jolts.push([e.x, e.y, p * exp(-9 * d) * sin(24 * d) * .17]); });
  recent('booms', .7, (e, d) => { shake += exp(-6 * d) * sin(26 * d) * .3; });
  const top = r.cam + shake - rows * .58, bottom = top + rows, cols = Math.ceil((w / cell - W) / 2), sx = (x) => x0 + x * cell, sy = (y) => (y - top) * cell;
  const P = r.modus, on = P ? P.id : '', amt = on ? min(ease((r.tau - P.t) / .3), ease((P.end - r.tau) / .3)) : 0;
  const size = GROSS * (1 + (on === 'giant' ? .75 : on ? .12 : 0) * amt), gap = r.y - r.J;
  // Gezeichneter Greifer: nah dran stimmt der Abstand, weit weg rückt er gestaucht heran, damit man ihn immer sieht
  const oben = r.tot ? r.J : max(top + 1.9 + .7 * ease((r.tau - WARTEN + .5) / 1.5), r.y - (gap < 1.4 ? gap : 1.4 + (gap - 1.4) * .25));
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';
  kulisse(g, w, t, cell, sx, sy, top, rows, 0, rgb(bgA), GR, GC, r.cam * .55);
  if (top < TOP + 1) { g.save(); g.translate(sx(.95), sy(TOP)); g.scale(cell * 5.6, cell * 5.6); kalkgrund(g, .01, { halo: .02 }); g.restore(); }
  for (const k of r.corks) if (!k.weg && k.y > top - 1 && k.y < bottom + 1 && k.y > oben) { const sp = max(.15, abs(cos(t * 3 + k.x))) * cell * .62; g.drawImage(st.spr.cork, sx(k.x) - sp / 2, sy(k.y) - cell * .31, sp, cell * .62); }

  // Blöcke; was der Greifer passiert hat, ist gefressen
  for (let y = max(TOP, floor(top), floor(oben - .3)); y <= bottom; y++) {
    const s = floor(y / GR), cave = s > 0 && y - s * GR < GC, z = WEICH[s % 8];
    for (let c = -cols; c < W + cols; c++) {
      const drin = c >= 0 && c < W, b = drin ? r.rows[y]?.[c] : null; if (drin ? !b : cave) continue;
      const m = drin ? b.m : z[hash(c, y) < .6 ? 0 : hash(c, y) < .85 ? 1 : 2], v = floor(hash(c + 4, y) * 3), spr = drin ? st.spr[m][v] : matt(st, m, v);
      let dy = 0, dx = 0; for (const [jx, jy, a] of jolts) { const ex = c + .5 - jx, ey = y + .5 - jy, d = ex * ex + ey * ey; if (d < 9) { const f = a * (1 - d / 9); dy += f; dx += f * ex * .2; } }
      let S = spr.width, X = round(sx(c + dx)), Y = round(sy(y + dy));
      if (m === 'chest' || m === 'power') { S = cell * (1.14 + .06 * sin(t * 5 + y)); X -= (S - cell) / 2; Y -= (S - cell) / 2; g.drawImage(spr, X, Y, S, S); } else g.drawImage(spr, X, Y);
      if (drin && b.hp < b.full) g.drawImage(st.spr.crack[b.hp * 2 < b.full ? 1 : 0], X, Y, S, S);
      if (drin && m === 'barrel') { // Gefahr: pulsierender roter Rahmen und brennende Lunte
        const p = .5 + .5 * sin(t * 9 + c + y); g.strokeStyle = INK; g.lineWidth = cell * .17; g.beginPath(); g.roundRect(X, Y, S, S, cell * .16); g.stroke(); g.strokeStyle = p > .5 ? '#ffe03a' : '#ff2a1a'; g.lineWidth = cell * (.07 + .04 * p); g.stroke();
        disc(g, p > .5 ? WHITE : '#ffc91f', X + S * .78, Y + S * .1, cell * (.08 + .06 * p), cell * .05);
      }
    }
  }
  // Rand des Spielfelds; die Blöcke draußen sind abgedunkelt
  if (w > cell * W) for (const x of [0, W]) { g.fillStyle = INK; g.fillRect(sx(x) - cell * .05, 0, cell * .1, h); }
  recent('booms', .9, (e, d) => wolke(g, cell, sx(e.x), sy(e.y), e.x, d));
  recent('breaks', .5, (e, d) => { if (!e.pull) return; const m = (d / .5) ** 2, z = cell * (1 - .7 * m); g.save(); g.translate(sx(lerp(e.q.c + .5, r.x, m)), sy(lerp(e.q.r + .5, r.y, m))); g.rotate(m * 5); g.drawImage(st.spr[e.q.m][0], -z / 2, -z / 2, z, z); g.restore(); });

  const past = (v) => r.H[max(0, r.H.length - 1 - round(v * 60))];
  if (!r.tot) kette(g, cell, t, size, on === 'gold', past, sx, sy);
  if (on === 'gold' || on === 'magnet') aura(g, cell, t, on, amt, sx(r.x), sy(r.y));
  recent('breaks', 1.1, (e, d) => { if (!e.pull) splitter(g, cell, e, d, 0, r.x, bottom, sx, sy); });

  const taumel = r.tau - r.taumel < .7, bang = gap < 2.3;
  const held = (X, Y, z, ang, look, sq) => { g.save(); g.translate(X, Y); g.scale(z * (1 + max(0, squash) * .55), z * (1 - max(0, squash) * .75)); g.rotate(ang); anchor(g, col, on, r.tot ? .4 : bang || taumel ? 1 : clamp(abs(r.vy) / 9), look, sq, hash(floor(t * 5), 3) < .06, t); g.restore(); };
  const beissen = .5 + .5 * sin(t * (bang ? 14 : 5));
  if (!r.tot) {
    // Ist der Greifer weit weg, lugen wenigstens seine Zähne oben herein
    const gy = oben, offen = .92 - (bang ? .22 : .08) * beissen;
    greifer(g, st, t, sx(W / 2), sy(gy) + sin(t * 3) * cell * .05, cell, 0, offen, clamp((4 - gap) / 2.5), gy - top + 1);
    held(sx(r.x), sy(r.y), cell * size, clamp(r.a, -1, 1) + (taumel ? sin(t * 22) * .35 : 0), [clamp((r.ziel - r.x) * 2, -1, 1), bang ? -.9 : .8], taumel ? 1 : squint);
    recent('breaks', 1.7, (e, d) => beute(g, cell, st.spr, e, d, 0, r.x, r.y, sx, sy));
    if (bang) { const a = clamp((2.3 - gap) / 1.6) * (.5 + .3 * sin(t * 10)); g.strokeStyle = `rgba(255,42,26,${a})`; g.lineWidth = cell * .45; g.strokeRect(0, 0, w, h); }
  } else {
    // Zuschnappen, hochziehen, dann baumelt die Beute in der Kranschaufel
    const [fx, fy, fj] = r.fang, zu = ease(q / .32), hoch = ease((q - .55) / 1.3), z = min(w / 5.8, h / 8);
    const X = lerp(sx(lerp(W / 2, fx, zu)), w / 2, hoch) + sin(t * 1.9) * z * .14 * hoch, Y = lerp(lerp(sy(max(fj, top + 2.6)), sy(fy + .85), zu), h * .5, hoch), Z = lerp(cell, z, hoch);
    g.fillStyle = `rgba(11,13,29,${.4 * ease((q - 1) / .8)})`; g.fillRect(0, 0, w, h);
    const kau = q > 2.2 ? max(0, sin(t * 2.3)) ** 6 * .09 : 0;
    greifer(g, st, t, X, Y, Z, sin(t * 1.9 + .6) * .05 * hoch, lerp(.9, 0, zu) + kau, 1 - hoch, Y / Z + 2, () => {
      const m = ease((q - .05) / .3), ax = lerp((sx(fx) - X) / Z, 0, m), ay = lerp((sy(fy) - Y) / Z, -.85, m) + sin(t * 3.1) * .04;
      held(ax, ay, lerp(cell * size / Z, .82, m), sin(t * 2.7) * .18, [sin(t * .9), .3], q < 1.6 ? 1 : 0);
    });
    for (let i = 0; i < 10; i++) { const d = q - .35 - i * .05; if (d < 0 || d > 1.4) continue; const s = Z * .5; g.drawImage(st.spr.cork, X + (hash(i, 8) - .5) * Z * 5 * d - s / 2, Y - Z + (-4 * d + 8 * d * d) * Z - s / 2, s, s); }
  }
  const shout = rufer(g, w, h, cell, HUD, sx, sy);
  // am Anfang gehört die Mitte dem Hinweis: Beute-Rufe erst danach
  if (!r.tot) recent('rufe', 1.1, (e, d) => { if (r.tau > 4.5 || e.z > .9) shout(e.txt, d, e.x, e.y, e.c, e.z); });
  // Einstieg: Pfeile am Anker und was da von oben kommt
  if (!r.tot && r.tau < 4.5) {
    const a = 1 - ease((r.tau - 3.8) / .7), p = .14 * sin(r.tau * 8); g.globalAlpha = a;
    for (const e of [-1, 1]) { const X = sx(r.x + e * (1.35 + p)), Y = sy(r.y), z = cell * .48; if (r.x + e * 1.6 > -.3 && r.x + e * 1.6 < W + .3) poly(g, WHITE, cell * .1, X + e * z, Y, X - e * z * .4, Y - z, X - e * z * .4, Y + z); }
    g.globalAlpha = 1; if (!on) shout('LENKEN!', min(r.tau, .5 + max(0, r.tau - 3.8)), r.x, r.y + 1.7, WHITE, .8);
  }
  if (!r.tot && r.tau > WARTEN && r.tau < WARTEN + 1.4) shout('DER GREIFER!', r.tau - WARTEN, W / 2, r.y - 1.5, '#ffc91f', .8);
  if (r.tot && q > .15 && q < 1.9) { const d = q - .15; shout('GESCHNAPPT!', min(d, .5) + max(0, d - 1.2), W / 2, top + rows * .7, WHITE, 1); }

  // Punkte: laufend oben rechts, am Ende groß in der Mitte
  const tief = `${floor((r.tief - START) * 2.85)} m`, text = (s, x, y, fs, c) => { g.font = `800 ${fs}px ${FONT}`; g.textBaseline = 'middle'; g.lineWidth = fs * .24; g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
  if (!r.tot) {
    g.textAlign = 'right'; text(String(r.total), w - HUD * .4, HUD * .85, HUD, GOLD); text(tief, w - HUD * .4, HUD * 1.75, HUD * .48, WHITE);
    if (on) { const bw = HUD * 2.6, bh = HUD * .2, m = clamp((P.end - r.tau) / (P.end - P.t)), y = HUD * 2.2; g.fillStyle = INK; g.beginPath(); g.roundRect(w - HUD * .4 - bw, y, bw, bh * 1.8, bh); g.fill(); g.fillStyle = WHITE; g.beginPath(); g.roundRect(w - HUD * .4 - bw + bh * .4, y + bh * .4, max(bh, (bw - bh * .8) * m), bh, bh / 2); g.fill(); }
  } else if (q > 1.5) {
    const m = ease((q - 1.5) / .35), fs = min(w * .2, h * .15) * (1 + .3 * (1 - m) + .02 * sin(t * 3)); g.textAlign = 'center'; g.globalAlpha = m;
    text(String(r.total), w / 2, h * .64, fs, GOLD); text(tief + ' tief', w / 2, h * .64 + fs * .7, fs * .32, WHITE);
    if (r.hoch) { g.save(); g.translate(w / 2, h * .065); g.rotate(sin(t * 2) * .05); const z = 1 + .06 * sin(t * 6); g.scale(z, z); text('REKORD!', 0, 0, fs * .62, hash(floor(t * 3), 5) < .5 ? '#ffd21f' : WHITE); g.restore(); }
    else if (r.best) text('Rekord ' + r.best, w / 2, h * .055, fs * .3, '#d5e6ff');
    g.globalAlpha = 1;
  }
  g.restore();
}

export default { anker: { name: 'Anker-Drop', spiel, colors: ['#2348d8', '#ff3d5a'], draw: drop } };
