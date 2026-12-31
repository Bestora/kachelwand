// Flatter-Möwe: eine dicke Möwe hüpft durch Hafenlücken. Jede Runde wird einmal aus hash() vorausberechnet,
// die Lücken legen sich um die geflogene Bahn. So passt es immer knapp, und jedes Gerät zeigt dasselbe Bild.
import { TAU, fill, hash, rgb } from './kit.js';
import * as pad from '../pad.js';

const INK = '#0b0d1c', WHITE = '#ffffff', FONT = '"DIN Alternate", "Avenir Next", system-ui, sans-serif';
const { sin, cos, abs, min, max, floor, round, PI, exp, ceil } = Math;
const clamp = (v, lo = 0, hi = 1) => min(hi, max(lo, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const back = (v) => { v = clamp(v) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
const lerp = (a, b, m) => a + (b - a) * m;
const blend = (A, B, m) => A.map((v, i) => v + (B[i] - v) * m);
const css = (A, al = 1) => `rgba(${A.map(round).join(',')},${al})`;

// Welt in Möweneinheiten: Spielfeld y = 0..7, Wasserlinie bei 7. Runde R, Abstand D, Tempo V.
const R = 54, D = 4, V = 2.45, SEA = 7, FLOAT = 6.8, HZ = 5.35, LB = 118, DT = 1 / 60, SET = 6;
const MODES = { gross: ['RIESE', '#ff4d3d', 2.05, 4], klein: ['WINZIG', '#19c8b0', .58, 4], rakete: ['RAKETE', '#ff8a1f', 1, 7], schwarm: ['SCHWARM', '#8a5cff', 1, 4] };
const ORDER = ['gross', 'rakete', 'klein', 'schwarm'];

/** Spielt Runde n einmal durch */
function play(n) {
  const obs = [], segs = [], X = [], Y = [], W = [], F = [], S = [], rate = [];
  const r0 = floor(hash(n, 1) * 4), step = hash(n, 2) < .5 ? 1 : 3;
  let x = 0, y = FLOAT, v = 0, flap = 9, s = 0, rt = 1, k = -1, last = 3.4, next = 3 + floor(hash(n, 3) * 2), seg = null, lastNear = -9, tc = 0;
  const plan = (tau) => {
    k++; const xk = 5.6 + k * D;
    if (seg && k > seg.to) { next = k + 2 + floor(hash(n, k + 60) * 2); seg = null; }
    if (!seg && k === next && tau < 35.5) { const m = ORDER[(r0 + segs.length * step) % 4]; seg = { m, from: k, to: k + MODES[m][3] - 1, x0: xk - D / 2 - .15 }; seg.x1 = 5.6 + seg.to * D + 1.75; segs.push(seg); }
    const crash = !seg && tau > 43.6, m = seg ? seg.m : '';
    let aim = last + (hash(n, k + 100) - .5) * 5.4; if (aim < 1.7) aim = 3.4 - aim; if (aim > 5.5) aim = 11 - aim; aim = clamp(aim, 1.7, 5.5);
    if (m === 'gross') aim = 3.5; else if (m === 'klein') aim = lerp(last, aim, .6); else if (m === 'rakete') aim = 3.5 + 1.1 * sin(k * 1.9 + n); if (crash) aim = 4.9;
    const near = !m && !crash && k > 1 && k - lastNear > 2 && hash(n, k + 140) < .5; if (near) lastNear = k;
    last = aim; obs.push({ k, n, x: xk, m, aim, near, crash, lo: 99, hi: -99, T: 0, G: 0 });
  };
  plan(0);
  const size = (px) => { let z = 1; for (const q of segs) if (q.m === 'gross' || q.m === 'klein') z = lerp(z, MODES[q.m][2], ease((px - q.x0) / .75) * (1 - ease((px - q.x1) / .75))); return z; };
  for (let i = 0; i < R / DT; i++) {
    const tau = i * DT, o = obs[k]; X.push(x); Y.push(y); W.push(v); F.push(flap); S.push(s); rate.push(rt);
    if (o.crash && x + .62 >= o.x - .54) { tc = tau; break; }
    const m = seg && x > seg.x0 ? seg.m : '', slow = o.crash ? x > o.x - 2.1 : o.near && x > o.x - 1.15 && x < o.x + .7;
    rt += ((slow ? .4 : 1) - rt) * .13; const dt = DT * rt; s += dt; flap += dt;
    if (tau < .35) { y = FLOAT + .13 * sin(PI * tau / .35); continue; }
    if (tau < .35 + DT) { v = -7; flap = 0; }
    let boost = ease((tau - .35) / .9); for (const q of segs) if (q.m === 'rakete') boost += 1.25 * ease((x - q.x0) / 1.6) * (1 - ease((x - q.x1 + 1.2) / 1.6));
    x += V * boost * dt;
    if (m === 'rakete') { const aim = o.aim, a = 30 * (aim - y) - 10 * v; v += a * dt; y += v * dt; }
    else {
      const [gr, up, gap] = m === 'gross' ? [9, -3.1, .3] : m === 'klein' ? [15, -2.9, .1] : [15, -4.5, .17];
      v = min(7, v + gr * dt); y += v * dt;
      if (y > o.aim + .3 && v > -1.6 && flap > gap && tau > .7) { v = up; flap = 0; }
    }
    // Bahn im Bereich jedes Hindernisses merken
    const z = size(x), reach = .55 + .5 * z; for (const q of obs) if (abs(q.x - x) < reach) { q.lo = min(q.lo, y - .6 * z); q.hi = max(q.hi, y + .5 * z); }
    if (x > o.x + .6 + .5 * z) plan(tau);
  }
  if (obs[obs.length - 1].k > k) obs.length = k + 1;
  const end = X.length - 1, xc = X[end], yc = Y[end], when = (px) => { let lo = 0, hi = end; while (lo < hi) { const q = (lo + hi) >> 1; if (X[q] < px) lo = q + 1; else hi = q; } return lo * DT; };
  const path = (px) => { const i = clamp(when(px) / DT, 1, end), j = round(i), d = X[j] - X[j - 1]; return d > 1e-5 ? lerp(Y[j - 1], Y[j], clamp((px - X[j - 1]) / d)) : Y[j]; };
  const items = [], ev = [], score = [];
  for (const o of obs) {
    const a = hash(n, o.k + 200), c = hash(n, o.k + 230), r = hash(n, o.k + 260);
    if (o.crash) { o.T = min(3.7, yc - 1.2); o.G = o.T - 2.4; }
    else if (o.m === 'gross') { o.T = 3 + a * 2.2; o.G = o.T - 1.7; o.hit = when(o.x - 1.75); ev.push({ t: o.hit, e: 'smash', x: o.x, y: o.T, k: o.k }); score.push([o.hit, 25]); }
    else {
      const loose = o.m === 'klein' ? .12 : .2;
      o.G = o.lo - (o.near && a < .4 ? .05 : loose + a * .3); o.T = o.hi + (o.near && a >= .4 ? .05 : loose + c * .3);
      score.push([when(o.x + .6), o.m === 'schwarm' ? 60 : 10]);
      if (o.near) { const t = when(o.x + .1); ev.push({ t, e: 'near', x: o.x + .1, y: path(o.x + .1), k: o.k, top: a < .4 }); score.push([t, 20]); }
    }
    o.lower = o.crash ? 2 + (a < .5) : floor(r * 4); o.upper = floor(hash(n, o.k + 290) * 5);
    // Fischbrötchen dazwischen, beim Raketenflug als Kette
    const first = segs.find((q) => q.from === o.k), dense = o.m === 'rakete' && !first;
    if (!o.crash) for (const dx of first ? [] : dense ? [-2.7, -2, -1.3, 0] : hash(n, o.k + 320) < .55 ? [-2.2] : [-2.5, -1.7]) items.push({ x: o.x + dx + .5, y: path(o.x + dx) + .05, t: when(o.x + dx) });
  }
  for (const it of items) { ev.push({ t: it.t, e: 'roll', x: it.x, y: it.y, k: round(it.x * 7) }); score.push([it.t, 5]); }
  for (const q of segs) { q.t0 = when(q.x0); q.t1 = when(q.x1); q.y = path(q.x0); ev.push({ t: q.t0, e: 'pow', x: q.x0 + .4, y: q.y, m: q.m, k: q.from }); }
  score.sort((p, q) => p[0] - q[0]); ev.sort((p, q) => p.t - q.t);
  return { n, obs, segs, X, Y, W, F, S, rate, end, tc, xc, yc, size, path, items, ev, score, total: score.reduce((p, q) => p + q[1], 0) };
}

/* ---------- Mitspielen: eine Runde, die live gerechnet wird. Sie sieht für die Grafik aus wie ein fertiger Film ---------- */
const NIE = 1e9, DL = 4.7, DAUER = { gross: 5, klein: 6.5, rakete: 4, schwarm: 7 }, BEST = 'kachelwand.flatter.rekord';
let live = null, zuletzt = -1;
const rekord = () => { try { return +localStorage.getItem(BEST) || 0; } catch { return 0; } };
/** Läuft gerade eine gespielte Runde? Dann zeichnet die Wand schneller und wechselt das Motiv nicht. */
export const spielt = () => !!live && abs((Date.now() % 86400000) / 1000 - zuletzt) < 1.5;
export const stand = () => live;

export function neueRunde(n) {
  const r = { n, live: true, tau: 0, rest: 0, x: 0, y: FLOAT, v: 0, flap: 9, z: 1, k: -1, mitte: 3.5, extra: 4, art: floor(hash(n, 1) * 4), schutz: 0, tot: 0, best: rekord(), total: 0, tc: NIE, xc: LB, yc: 0, end: -1, obs: [], segs: [], items: [], ev: [], score: [], X: [], Y: [], W: [], F: [], rate: [] };
  r.size = () => r.z;
  r.path = (px) => { let lo = 0, hi = r.end; while (lo < hi) { const q = (lo + hi) >> 1; if (r.X[q] < px) lo = q + 1; else hi = q; } return r.Y[lo]; };
  schritt(r, false); return r;
}
const gibt = (r, p) => { r.total += p; r.score.push([r.tau, p]); };
const modus = (r) => r.segs.find((s) => r.tau >= s.t0 && r.tau < s.t1);

/** Hindernisse, Fischbrötchen und Extras vor der Möwe nachlegen */
function bauen(r) {
  while (r.k < 0 || r.obs[r.obs.length - 1].x < r.x + 26) {
    r.k++; const k = r.k, x = 8.5 + k * DL, eng = min(1, k / 45), luecke = 2.65 + 1.35 * (1 - eng) + .5 * max(0, 1 - k / 8), vor = r.mitte; // wird langsam enger
    let m = vor + (hash(r.n, k + 100) - .5) * (1.2 + 3.6 * min(1, k / 30)); const lo = .7 + luecke / 2, hi = 6.35 - luecke / 2; if (m < lo) m = 2 * lo - m; if (m > hi) m = 2 * hi - m; m = r.mitte = clamp(m, lo, hi);
    r.obs.push({ k, n: r.n, x, m: '', aim: m, T: m + luecke / 2, G: m - luecke / 2, lower: floor(hash(r.n, k + 260) * 4), upper: floor(hash(r.n, k + 290) * 5), eng: 9 });
    if (k === r.extra) { const art = ORDER[r.art++ % 4]; r.segs.push({ m: art, from: k, x0: x - DL / 2 - .75, x1: NIE, y: (vor + m) / 2, t0: NIE, t1: NIE }); r.extra += 7 + floor(hash(r.n, k + 60) * 3); }
    else if (k) for (const q of hash(r.n, k + 320) < .5 ? [.5] : [.36, .64]) r.items.push({ x: x - DL + DL * q, y: lerp(vor, m, q), t: NIE });
  }
}
/** Ein Rechenschritt von 1/60 s */
export function schritt(r, druck) {
  const { tau } = r; r.X.push(r.x); r.Y.push(r.y); r.W.push(r.v); r.F.push(r.flap); r.rate.push(1); r.end++;
  bauen(r); r.flap += DT; r.tau += DT; if (r.tot) return;
  if (tau < .35) { r.y = FLOAT + .13 * sin(PI * tau / .35); if (tau + DT >= .35) { r.v = -7; r.flap = 0; } return; }
  const s = modus(r), art = s?.m || '', soll = art ? MODES[art][2] : 1, tempo = V + .75 * min(1, r.k / 50); r.z += (soll - r.z) * .09; if (art === 'gross' || art === 'rakete') r.schutz = tau + .9;
  r.schub = (r.schub || 0) + ((art === 'rakete' ? 1.15 : 0) - (r.schub || 0)) * .07; r.x += tempo * (ease((tau - .35) / .9) + r.schub) * DT;
  if (art === 'rakete') { const o = r.obs.find((q) => q.x > r.x - .7); r.v += (34 * (o.aim - r.y) - 11 * r.v) * DT; } // fliegt von selbst durch die Lücken
  else { r.v = min(6.5, r.v + 13 * DT); if (druck) { r.v = -4.4; r.flap = 0; } }
  r.y += r.v * DT; if (r.y < .25) { r.y = .25; r.v = max(0, r.v); }
  const rx = .36 * r.z, ry = .33 * r.z, mitte = r.y + .04;
  for (const it of r.items) if (it.t === NIE && abs(it.x - r.x - .1) < .42 + rx && abs(it.y - r.y) < .42 + ry) { it.t = r.tau; r.ev.push({ t: r.tau, e: 'roll', x: it.x, y: it.y, k: round(it.x * 7) }); gibt(r, 5); }
  for (const q of r.segs) if (q.t0 === NIE && abs(q.x0 + .75 - r.x) < .5 + rx && abs(q.y - r.y) < .55 + ry) { if (s) s.t1 = r.tau; q.t0 = r.tau; q.t1 = r.tau + DAUER[q.m]; q.x0 = r.x; r.ev.push({ t: r.tau, e: 'pow', x: r.x + .4, y: r.y, m: q.m, k: q.from }); }
  for (const q of r.segs) if (q.t1 <= r.tau && q.x1 === NIE) q.x1 = r.x;
  for (const o of r.obs) {
    if (o.x < r.x - 3 || o.hit || o.fertig) continue; const d = o.x - r.x;
    if (art === 'gross' && d < 1.75 && d > -1) { o.hit = r.tau; r.ev.push({ t: r.tau, e: 'smash', x: o.x, y: o.T, k: o.k }); gibt(r, 25); continue; }
    if (abs(d) < .5 + rx) { const luft = min(o.T - mitte - ry, mitte - ry - o.G); o.eng = min(o.eng, luft); if (luft < -.04 && tau > r.schutz) { o.crash = true; return aus(r, false); } }
    if (d < -.5 - rx) { o.fertig = true; gibt(r, art === 'schwarm' ? 60 : 10); if (o.eng < .13 && art !== 'rakete' && tau > r.schutz) { r.ev.push({ t: r.tau, e: 'near', x: o.x + .1, y: r.y, k: o.k, top: r.y < o.aim }); gibt(r, 20); } }
  }
  if (r.y > SEA - .22) { if (r.schutz > tau) { r.v = -5; r.y = SEA - .23; } else aus(r, true); }
}
function aus(r, nass) {
  r.tot = r.tau; r.nass = nass; r.xc = r.x; r.yc = r.y; r.tc = nass ? r.tau - 2.755 : r.tau; r.hoch = r.total > r.best; const s = modus(r); if (s) s.t1 = r.tau;
  if (r.hoch) try { localStorage.setItem(BEST, r.total); } catch { /* dann eben ohne Rekord */ }
}
/** Einmal je Bild: Eingabe holen, weiterrechnen. Liefert die gespielte Runde oder null (dann läuft der Film). */
function mitspielen(t) {
  if (t === zuletzt) return live; const dt = clamp(t - zuletzt, 0, .1); zuletzt = t;
  const weg = pad.abbruch(), druck = pad.gedrueckt();
  if (live && (weg || (live.tot && live.tau - live.tot > 14))) live = null;
  if (druck && !weg && (!live || (live.tot && live.tau - live.tot > 1.1))) { live = neueRunde(1000 + floor(Math.random() * 1e6)); return live; }
  if (live) { live.rest += dt; let d = druck; while (live.rest >= DT) { live.rest -= DT; schritt(live, d); d = false; } }
  return live;
}

/* ---------- Grafik, alles in Möweneinheiten ---------- */
let g, LW = .05, T = 0;
const shape = (c, path, l = LW) => { g.beginPath(); path(); g.closePath(); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
const rect = (c, x, y, w, h, l = LW) => { g.fillStyle = c; g.fillRect(x, y, w, h); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.strokeRect(x, y, w, h); } };
const line = (c, l, ...p) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); for (let i = 0; i < p.length; i += 4) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); } g.stroke(); };
const dot = (c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
const at = (x, y, rot, sx, sy, fn) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy); fn(); g.restore(); };
const text = (s, x, y, fs, c, l = .24) => { g.font = `800 ${fs}px ${FONT}`; g.lineWidth = fs * l; g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
const BOX = [['#ff4d3d', '#b92525'], ['#ffb21f', '#c97708'], ['#19b5a5', '#0b7a72'], ['#8a5cff', '#5534c4'], ['#ff7ab8', '#c43c80']];

function container(x, y, w, h, i) {
  const [c, d] = BOX[i % 5]; rect(c, x - w / 2, y, w, h);
  g.fillStyle = d; for (let j = 0; j < 5; j++) g.fillRect(x - w / 2 + w * (.12 + j * .17), y + h * .16, w * .07, h * .68);
}
function rack(y0, y1, id) {
  rect('#2c3a78', -.55, y0, 1.1, y1 - y0); const un = .42; g.fillStyle = '#6d83d8';
  const N = ceil((y1 - y0 - .12) / un); for (let i = 0; i < N; i++) g.fillRect(-.43, y0 + .12 + i * un, .86, min(.29, y1 - y0 - .16 - i * un));
  for (let i = 0; i < N - 1; i++) { const Y = y0 + .265 + i * un; for (let j = 0; j < 3; j++) dot(['#7dff6a', '#ffd21f', '#ff5fa0'][(i + j + id) % 3], -.31 + j * .15, Y, .05); line('#2c3a78', .045, .16, Y, .36, Y); }
}
const LOWER = [
  (y, B) => { // Leuchtturm
    const top = y + .82, H = B - top, half = (Y) => .34 + .2 * (Y - top) / max(1, H);
    shape(WHITE, () => { g.moveTo(-.34, top); g.lineTo(.34, top); g.lineTo(.54, B); g.lineTo(-.54, B); });
    for (let Y = top + .35; Y < B; Y += 1.1) { const e = min(B, Y + .55), p = half(Y) - LW / 2, q = half(e) - LW / 2; shape('#f0262e', () => { g.moveTo(-p, Y); g.lineTo(p, Y); g.lineTo(q, e); g.lineTo(-q, e); }, 0); }
    rect('#ffe03a', -.25, y + .3, .5, .42); line(INK, LW * .8, 0, y + .3, 0, y + .72);
    shape('#f0262e', () => { g.moveTo(-.36, y + .32); g.quadraticCurveTo(-.1, y + .24, 0, y); g.quadraticCurveTo(.1, y + .24, .36, y + .32); });
    rect('#4a4f70', -.5, top - .12, 1, .14);
  },
  (y, B) => { // Schornstein
    shape('#d9583a', () => { g.moveTo(-.4, y + .1); g.lineTo(.4, y + .1); g.lineTo(.54, B); g.lineTo(-.54, B); });
    rect(WHITE, -.44, y + .55, .88, .5, LW * .8); g.strokeStyle = '#a13620'; g.lineWidth = .045; g.beginPath();
    for (let Y = y + 1.35, i = 0; Y < B; Y += .3, i++) { g.moveTo(-.42, Y); g.lineTo(.42, Y); for (const e of i % 2 ? [-.2, .2] : [0]) { g.moveTo(e, Y); g.lineTo(e, Y + .3); } } g.stroke();
    rect('#7e2b1c', -.54, y, 1.08, .24);
  },
  (y, B, id) => rack(y, B, id),
  (y, B, id) => { for (let Y = y, i = id; Y < B; Y += .8, i += 2) container(sin(i * 3) * .03, Y, 1.14, .8, i); },
];
/** Zwischenbild: malt fn einmal in Weltmaßen und legt es ab */
let cache, U = 1;
function sprite(key, x, y, w, h, fn) {
  if (!key) { g.save(); fn(); g.restore(); return; } // Farbe wechselt gerade: direkt malen
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 90) { const old = cache.keys().next().value; cache.get(old).width = 0; cache.delete(old); }
    c = document.createElement('canvas'); c.width = ceil(w * U); c.height = ceil(h * U); const keep = g; g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.scale(U, U); g.translate(-x, -y); fn(); g = keep;
  } else cache.delete(key);
  cache.set(key, c); const m = g.getTransform(); // ungedreht und ungezoomt auf ganze Pixel legen, das ist viel schneller
  if (!m.b && abs(m.a - U) < 1e-4) { g.save(); g.setTransform(1, 0, 0, 1, round(m.e + x * U), round(m.f + y * U)); g.drawImage(c, 0, 0); g.restore(); } else g.drawImage(c, x, y, c.width / U, c.height / U);
}
const mod = (i, n) => ((i % n) + n) % n;
const chain = (y0, y1, x = 0) => { line(INK, .2, x, y0, x, y1); g.strokeStyle = '#c3cce6'; g.lineWidth = .1; g.setLineDash([.17, .1]); g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y0); g.stroke(); g.setLineDash([]); };
const smoke = (x, y) => { for (let i = 0; i < 4; i++) { const p = (T * .3 + i / 4) % 1; g.globalAlpha = (1 - p) * .75; dot(WHITE, x - .15 - p * .9 + .1 * sin(T + i * 2), y - p * .75, .12 + p * .24); } g.globalAlpha = 1; };
const UPPER = [
  (y, A) => { // Anker
    chain(A, y - 1.65); const arms = () => { g.beginPath(); g.moveTo(0, y - 1.35); g.lineTo(0, y - .12); g.moveTo(-.34, y - 1.12); g.lineTo(.34, y - 1.12); g.moveTo(-.5, y - .62); g.quadraticCurveTo(-.42, y - .12, 0, y - .12); g.quadraticCurveTo(.42, y - .12, .5, y - .62); };
    g.strokeStyle = INK; g.lineWidth = .24 + LW; arms(); g.stroke(); g.lineWidth = .14 + LW; g.beginPath(); g.arc(0, y - 1.53, .16, 0, TAU); g.stroke();
    for (const e of [-1, 1]) shape('#ffd21f', () => { g.moveTo(e * .5, y - .86); g.lineTo(e * .66, y - .46); g.lineTo(e * .32, y - .5); });
    g.strokeStyle = '#ffd21f'; g.lineWidth = .2; arms(); g.stroke(); g.lineWidth = .1; g.beginPath(); g.arc(0, y - 1.53, .16, 0, TAU); g.stroke();
  },
  (y, A, id) => { // Container am Kranhaken
    line(INK, .09, -.1, A, -.1, y - 1.6, .1, A, .1, y - 1.6); line(INK, .07, 0, y - 1.35, -.5, y - .8, 0, y - 1.35, .5, y - .8);
    shape('#ffb21f', () => g.roundRect(-.24, y - 1.75, .48, .42, .1)); container(0, y - .82, 1.16, .82, id);
  },
  (y, A, id) => { // Netzwerkkabel
    for (const [i, c] of [[0, '#19c8b0'], [4, '#ff4d3d'], [1, '#ffd21f'], [3, '#8a5cff'], [2, '#ff7ab8']]) {
      const x = (i - 2) * .235, e = y - (i === 2 ? 0 : .12 + .4 * hash(id, i)), sw = .05 * sin(i * 2 + id);
      for (const [col, l] of [[INK, .2 + LW], [c, .17]]) { g.strokeStyle = col; g.lineWidth = l; g.beginPath(); g.moveTo(x * .8, A); g.quadraticCurveTo(x * .8 + sw * 3, (A + e) / 2, x, e - .3); g.stroke(); }
      rect('#e6ecfb', x - .11, e - .36, .22, .36, LW * .8); line('#e0a100', .03, x - .05, e - .11, x - .05, e, x + .05, e - .11, x + .05, e);
    }
  },
  (y, A) => { // Kranmast mit Führerhaus
    rect('#ffc91f', -.36, A, .72, y - .75 - A); g.strokeStyle = '#a86a00'; g.lineWidth = .07; g.beginPath();
    for (let Y = y - .8, i = 0; Y > A; Y -= .6, i++) { g.moveTo(i % 2 ? -.3 : .3, Y); g.lineTo(i % 2 ? .3 : -.3, Y - .6); } g.stroke();
    rect('#ff7a1f', -.54, y - .8, 1.08, .8); rect('#c9f2ff', -.42, y - .64, .5, .36, LW * .8); rect(INK, .2, y - .56, .2, .07, 0); rect(INK, .2, y - .38, .2, .07, 0);
  },
  (y, A, id) => rack(A, y, id),
];

const roll = (s) => { // Fischbrötchen
  shape('#e59a45', () => g.ellipse(0, .1 * s, .3 * s, .14 * s, 0, 0, TAU));
  shape('#c8d6ee', () => { g.moveTo(-.44 * s, -.12 * s); g.lineTo(-.3 * s, .02 * s); g.lineTo(.36 * s, .06 * s); g.lineTo(.36 * s, -.06 * s); g.lineTo(-.3 * s, -.04 * s); g.lineTo(-.44 * s, .1 * s); }, LW * .8);
  g.strokeStyle = '#59d94c'; g.lineWidth = .08 * s; g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo((-.26 + i * .065) * s, (i % 2 ? .06 : 0) * s); g.stroke();
  shape('#f7b55c', () => { g.moveTo(-.3 * s, -.02 * s); g.bezierCurveTo(-.3 * s, -.3 * s, .3 * s, -.3 * s, .3 * s, -.02 * s); });
};
const feather = (x, y, r, a, s) => at(x, y, r, s, s, () => { g.globalAlpha = a; shape(WHITE, () => { g.moveTo(-.2, 0); g.quadraticCurveTo(0, -.13, .22, 0); g.quadraticCurveTo(0, .13, -.2, 0); }, LW * .8); g.globalAlpha = 1; });
const star = (c, x, y, r, rot, l = LW) => shape(c, () => { for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, a = rot + i * PI / 5; g.lineTo(x + sin(a) * q, y - cos(a) * q); } }, l);
const drop = (x, y, r) => shape('#8ff0ff', () => { g.moveTo(x, y - r * 1.7); g.quadraticCurveTo(x + r * 1.5, y + r, x, y + r); g.quadraticCurveTo(x - r * 1.5, y + r, x, y - r * 1.7); }, LW * .8);

/** Die Möwe schaut nach rechts, Körpermitte bei 0,0, gut 1,5 Einheiten lang */
function gull(o) {
  const { b, wing = 0, far = wing, panic = 0, mouth = 0, fat = 0, lag = 0, mask = 0, dizzy = 0, rocket = 0, wobble = 0 } = o;
  if (rocket > 0) at(-.12, .44, 0, rocket, rocket, () => {
    const f = 1 + .12 * sin(T * 11);
    for (const [c, l, q] of [['#ff6a14', 1.05, .24], ['#ffd21f', .7, .15], [WHITE, .38, .08]]) shape(c, () => { g.moveTo(-.5, -q); g.quadraticCurveTo(-.5 - l * f * .7, -q, -.5 - l * f, 0); g.quadraticCurveTo(-.5 - l * f * .7, q, -.5, q); }, c === '#ff6a14' ? LW : 0);
    shape('#3a4060', () => { g.moveTo(-.52, -.2); g.lineTo(-.36, -.13); g.lineTo(-.36, .13); g.lineTo(-.52, .2); });
    shape(WHITE, () => { g.moveTo(-.4, -.18); g.lineTo(.3, -.18); g.quadraticCurveTo(.62, -.12, .72, 0); g.quadraticCurveTo(.62, .12, .3, .18); g.lineTo(-.4, .18); });
    shape('#f0262e', () => { g.moveTo(.32, -.18); g.quadraticCurveTo(.62, -.12, .72, 0); g.quadraticCurveTo(.62, .12, .32, .18); }); shape('#f0262e', () => { g.moveTo(-.14, .1); g.lineTo(-.5, .36); g.lineTo(-.42, .1); });
  });
  const flapWing = (x, y, a, c) => at(x, y, a, 1, 1, () => {
    shape(c, () => { g.moveTo(.14, -.06); g.bezierCurveTo(-.1, -.24, -.42, -.2, -.72, -.02); g.bezierCurveTo(-.5, .12, -.2, .22, .12, .1); });
    shape(INK, () => { g.moveTo(-.47, -.135); g.lineTo(-.76, -.02); g.lineTo(-.44, .1); g.quadraticCurveTo(-.52, 0, -.47, -.135); }, 0);
  });
  flapWing(.06, -.16, far + .16, '#8fa3c4');
  shape(WHITE, () => { g.moveTo(-.34, -.16); g.lineTo(-.72, -.2); g.lineTo(-.64, -.06); g.lineTo(-.72, .06); g.lineTo(-.34, .12); });
  if (rocket < .5) for (const e of [-.14, .08]) { const k = .08 * sin(T * 7 + e * 9); shape('#ff8a1f', () => { g.moveTo(e, .32); g.lineTo(e - .16 + k, .52); g.lineTo(e + .04 + k, .56); g.lineTo(e + .09, .34); }); }
  const bx = .5 + fat * .5, by = .4 + fat + wobble * .03;
  g.beginPath(); g.ellipse(-.04, .04 + fat * .4, bx, by, 0, 0, TAU); g.moveTo(.62, -.2); g.arc(.32, -.2, .3, 0, TAU); g.strokeStyle = INK; g.lineWidth = LW * 2; g.stroke(); g.fillStyle = WHITE; g.fill();
  g.fillStyle = '#cfe0f7'; g.beginPath(); g.ellipse(-.04, .04 + fat * .4, bx, by, 0, .1, PI - .1); g.quadraticCurveTo(-.04, by * .85, -.04 + bx * .98, .1); g.fill();
  dot('#ffb3c6', .3, -.03, .085, .06);
  // Schnabel
  const m = mouth * .42; at(.52, -.1, m, 1, 1, () => shape('#ff8a1f', () => { g.moveTo(-.04, -.02); g.lineTo(.27, .02); g.quadraticCurveTo(.12, .12, -.04, .1); }));
  at(.52, -.12, -m * .5, 1, 1, () => { shape('#ffc21f', () => { g.moveTo(-.04, -.12); g.quadraticCurveTo(.24, -.14, .36, .06); g.quadraticCurveTo(.2, .05, -.04, .05); }); });
  dot('#f0262e', .7, -.045 + m * .1, .035);
  // Augen: schielen leicht, bei Gefahr riesig
  const er = .115 + .06 * panic;
  if (mask > 0) { g.globalAlpha = mask; line('#ff2f6e', .09, .02, -.32, .3, -.28); for (const [c, l] of [[INK, .1 + LW * 2], ['#ffd21f', .1]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(.02, -.12); g.lineTo(.0, -.8); g.stroke(); } g.globalAlpha = 1; }
  for (const [x, y, r, px] of [[.5, -.27, er * .92, .03], [.31, -.27, er, .035]]) {
    dot(INK, x, y, r + LW * .8); dot(WHITE, x, y, r);
    if (dizzy) line(INK, .055, x - .07, y - .07, x + .07, y + .07, x + .07, y - .07, x - .07, y + .07); else dot(INK, x + px, y + (x > .4 ? -.02 : .025), lerp(.055, .032, panic));
  }
  if (mask > 0) { g.globalAlpha = mask * .4; shape('#4fd8ff', () => g.roundRect(.14, -.45, .52, .34, .13), 0); g.globalAlpha = mask; g.beginPath(); g.roundRect(.14, -.45, .52, .34, .13); g.strokeStyle = INK; g.lineWidth = .08 + LW; g.stroke(); g.strokeStyle = '#ffd21f'; g.lineWidth = .075; g.stroke(); g.globalAlpha = 1; }
  // Pudelmütze
  at(.27, -.41, -.12, 1, 1, () => {
    const px = -.1 - lag * .05, py = -.31 - lag * .012; shape(b, () => { g.moveTo(-.26, .03); g.quadraticCurveTo(-.24, -.24, px, py + .06); g.quadraticCurveTo(.2, -.24, .22, .03); });
    shape(WHITE, () => g.arc(px, py, .09, 0, TAU)); shape(WHITE, () => g.roundRect(-.29, -.05, .55, .12, .06));
  });
  flapWing(-.1, .02, wing, '#b4c4de');
}
/** Flügelschlag: schnell runter, federnd zurück */
const wingAt = (f) => (f < .1 ? lerp(.75, -.85, f / .1) : f < .34 ? lerp(-.85, .55, ease((f - .1) / .24)) : .55 + .2 * ease((f - .34) / .3));

function sky(a) {
  const A = rgb(a), w = [255, 255, 255], tint = (l) => l.map((c) => blend(rgb(c), A, .1));
  return [ // Himmel oben, Mitte, unten, ferne See, Wasser vorn, Küste, Wolken
    [A, blend(A, w, .3), blend(A, w, .62), ...tint(['#1479d1', '#12b5cf', '#2c9a63', '#ffffff'])],
    tint(['#8a38d6', '#ff5a78', '#ffb53d', '#a93aa6', '#e2478d', '#6a2596', '#ffd9a0']),
    tint(['#2434a8', '#3452c8', '#5a86e8', '#2344b4', '#2a7ae6', '#1a2380', '#8fa8ff']),
    tint(['#4a5794', '#6a7cb4', '#9db0d8', '#33699c', '#1f98a4', '#35457c', '#3d4a80']),
  ];
}

function draw(ctx, w, h, t, [a, b], st) {
  g = ctx; T = t; const u = min(w / 5, h / 7.9), wu = w / u, hu = h / u, gx = wu * .285, oy = (hu - 7.9) * .42 + .05;
  LW = max(.05, 1 / u); const xl = -gx, xr = wu - gx, yt = -oy, yb = hu - oy;
  const size0 = `${w}/${h}/${b}`; if (st.size !== size0) { st.size = size0; st.cache = new Map(); } cache = st.cache; U = u * g.getTransform().a;
  const R_ = st.runs || (st.runs = new Map()), run = (n) => { if (!R_.has(n)) R_.set(n, play(n)); return R_.get(n); };
  const lv = mitspielen(t), n = lv ? lv.n % 60 : floor(t / R), tau = lv ? lv.tau : t - n * R, me = lv || run(n), prev = lv ? null : run(n - 1), nxt = lv ? null : run(n + 1);
  if (R_.size > 24) for (const q of R_.keys()) if (q < floor(t / R / SET) * SET - 1) R_.delete(q);
  if (!lv) for (let i = floor(n / SET) * SET; i < n; i++) if (!R_.has(i)) { run(i); break; } // eine Vorrunde je Bild
  const isBest = (q) => { if (q.live) return q.hoch; for (let i = floor(q.n / SET) * SET; i < q.n; i++) if (run(i).total >= q.total) return false; return true; };

  // Lage der Möwe
  const fi = min(me.end, tau / DT), i0 = floor(fi), i1 = min(me.end, i0 + 1), fr = fi - i0, q = tau - me.tc, dead = q >= 0;
  let cam = lerp(me.X[i0], me.X[i1], fr), y = lerp(me.Y[i0], me.Y[i1], fr), v = lerp(me.W[i0], me.W[i1], fr), f = me.F[i0] + fr * DT * me.rate[i0], size = me.size(cam), slow = 1 - (me.rate[i0] - .4) / .6;
  const bg = lv ? n * LB + cam : n * LB + cam / me.xc * LB, bob = .06 * sin(t * 2.6);
  let x = 0, rot = clamp(v * .1, -.42, .75), sx = 1 + .05 * clamp(v / 5, -1, 1), sy = 2 - sx, wing = wingAt(f), far = wing, panic = 0, dizzy = 0, mask = 0, mouth = 0, shake = 0;
  const near = me.ev.find((e) => e.e === 'near' && abs(tau - e.t) < 1), seg = me.segs.find((s) => tau >= s.t0 && tau < s.t1), last = me.obs[me.obs.length - 1];
  if (near) panic = 1 - ease((abs(tau - near.t) - .45) / .5); if (!dead && last.x - cam < 3) panic = ease((3 - last.x + cam) / .8);
  for (const e of me.ev) if (e.e === 'roll' || e.e === 'pow') { const d = e.t - tau; if (d > -.5 && d < .5) mouth = max(mouth, d > 0 ? 1 - ease((d - .1) / .3) : abs(sin(-d * 12)) * .5 * (1 + d * 2)); }
  if (tau < 2 && !dead) { mask = 1 - ease((tau - 1.5) / .15); y += bob * (1 - ease(tau / .35)); if (tau < .35) { rot = 0; wing = far = .1; } }
  let fat = min(.09, me.ev.filter((e) => e.e === 'roll' && e.t < tau).length * .0028), under = 0;
  if (dead) { // Klatsch, rutschen, plumps, tauchen, auftauchen
    panic = 1; shake = .16 * exp(-q * 5) * sin(q * 30); mouth = .7;
    const splat = ease(q / .07), big = 1 + .28 * splat * (1 - ease((q - 2.45) / .3)), off = ease((q - 2.45) / .3), p = clamp((q - .75) / 1.7), sl = max(0, p - .045 * sin(p * TAU * 3)) ** 1.5;
    rot = lerp(rot, 0, splat); sx = lerp(sx, .56 + .06 * exp(-q * 6) * sin(q * 26), splat); sy = lerp(sy, 1.35, splat); sx *= big; sy *= big; x = .16 * splat; wing = lerp(wing, 1.35, splat); far = lerp(far, -1.35, splat); dizzy = 1;
    y = lerp(me.yc, 6.1, sl);
    if (q > 2.45) { sx = lerp(sx / big, 1, off); sy = lerp(sy / big, 1, off); x = lerp(x, 0, off); rot = -2.6 * off; wing = lerp(1.35, .4, off); far = lerp(-1.35, .4, off); const e = q - 2.45; y = 6.1 + min(1.55, 4.5 * e * e + .6 * e); }
    if (q > 2.95) { const e = q - 2.95, up = ease((e - .95) / .75); y = lerp(7.65 + .1 * sin(e * 3), FLOAT, up) - .75 * max(0, sin(PI * clamp((e - 1.45) / .55))); rot = lerp(-2.6, 0, ease((e - .3) / .6)); mask = ease((e - .5) / .2); dizzy = e < .55 ? 1 : 0; panic = 1 - ease((e - .5) / .4); mouth = .5 * panic; wing = far = lerp(.4 + .4 * sin(e * 7), .1, up); y += bob * ease((e - 2) / .3); }
    fat *= 1 - ease((q - 4.4) / .8); under = 1;
  }

  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.scale(u, u); g.translate(gx, oy); g.save();
  const zoom = 1 + .1 * clamp(slow) * (dead ? 1 - ease((q - 1.6) / 1.6) : 1) + (seg && seg.m === 'klein' ? .16 * ease((tau - seg.t0) / .7) * ease((seg.t1 - tau) / .7) : 0);
  if (zoom > 1) { const zy = clamp(y, 2, 6); g.translate(0, zy); g.scale(zoom, zoom); g.translate(0, -zy); }

  // Himmel: Tag, Abendrot, Nacht, Gewitter gehen je Minute weich ineinander über
  const key = a, sk = st.sky && st.key === key ? st.sky : (st.key = key, st.sky = sky(a)), ph = (t / 60) % 4, e0 = floor(ph), ef = ease((ph - e0 - .72) / .28), tone = ef > 0 ? '' : `${a}/${e0}`, C = sk[e0].map((c, i) => blend(c, sk[(e0 + 1) % 4][i], ef));
  const on = (i) => (e0 === i ? 1 - ef : (e0 + 1) % 4 === i ? ef : 0), night = on(2), storm = on(3), sh = HZ - yt;
  g.fillStyle = css(C[0]); g.fillRect(xl, yt, wu, sh * .43); g.fillStyle = css(C[1]); g.fillRect(xl, yt + sh * .42, wu, sh * .33); g.fillStyle = css(C[2]); g.fillRect(xl, yt + sh * .74, wu, sh * .26 + .1);
  const tile = (p, step, fn, drift = 0) => { const o = bg * p + drift; for (let i = floor((o + xl) / step) - 1; i * step - o < xr + step; i++) fn(i * step - o, i); };
  if (night > 0) tile(.02, 1.25, (X, i) => { g.globalAlpha = night * (.7 + .3 * sin(t * 1.1 + i)); star('#fff3a8', X + hash(i, 1), yt + .3 + hash(i, 2) * sh * .66, .06 + .07 * hash(i, 3), i, 0); });
  g.globalAlpha = 1;
  // Sonne sinkt am Abend, Mond steigt in der Nacht
  const cx = lerp(xl, xr, .74), sunY = on(0) * 1.5 + on(1) * 4.75 + (night + storm) * 7.5, moonY = lerp(8, 1.5, night), sunny = e0 === 3 ? lerp(7.5, 1.5, ef) : sunY;
  if (sunny < 6.6) { dot(css(blend([255, 226, 90], [255, 120, 60], on(1) * .4)), cx, sunny, 1.05); }
  if (moonY < 6.6) { dot('#fff6cf', cx, moonY, .85); dot('#e6d79a', cx - .3, moonY - .2, .17); dot('#e6d79a', cx + .25, moonY + .3, .24); dot('#e6d79a', cx + .28, moonY - .35, .1); }
  // Blitz als ruhiges Comiczeichen, blendet langsam ein und aus
  if (storm > .3) tile(.05, 9, (X, i) => { const p = (t / 9 + hash(i, 5)) % 1; g.globalAlpha = storm * sin(PI * p) ** 2; shape('#ffe03a', () => { for (const [q, r] of [[0, 0], [.55, 0], [.3, .8], [.7, .8], [-.15, 2.2], [.08, 1.15], [-.3, 1.15]]) g.lineTo(X + 2 + q, 1.55 + r); }); });
  g.globalAlpha = 1;
  tile(.05, 3.5, (X, i) => { i = mod(i, 6); const Y = yt + .9 + hash(i, 11) * 2.1 - storm * .4, z = .6 + hash(i, 12) * .45 + storm * .4; if (hash(i, 13) > .72 + storm * .3) return;
    at(X, Y, 0, 1, 1, () => sprite(tone && `w${i}/${tone}`, -1.15 * z, -.7 * z, 2.15 * z, 1.2 * z, () => { g.scale(z, z); g.fillStyle = css(C[6]); for (const [q, r, s] of [[-.75, .1, .36], [-.15, -.14, .52], [.5, .05, .42]]) { g.beginPath(); g.arc(q, r, s, 0, TAU); g.fill(); } g.fillRect(-.75, 0, 1.25, .46); })); }, t * .03);
  // Ferne Küste
  const land = css(C[5]), land2 = css(blend(C[5], C[2], .35));
  g.fillStyle = land2; g.beginPath(); tile(.1, 2.3, (X, i) => { g.moveTo(X + 1.7, HZ + .1); g.ellipse(X, HZ + .1, 1.7, .5 + hash(i, 21) * .75, 0, TAU, PI, true); }); g.fill();
  g.lineCap = 'butt'; tile(.1, 2.3, (X, i) => {
    if (i % 3 === 0) { const Y = HZ - 1.9 - hash(i, 22) * .5; line(WHITE, .09, X, HZ - .3, X, Y); for (let j = 0; j < 3; j++) { const r = t * .7 + i + j * TAU / 3; line(WHITE, .08, X, Y, X + cos(r) * .75, Y + sin(r) * .75); } dot(WHITE, X, Y, .08); } });
  g.lineCap = 'round';
  tile(.18, 3.7, (X0, j0) => at(X0, 0, 0, 1, 1, () => { const i = mod(j0, 6), X = 0; sprite(tone && `k${i}/${tone}`, -.9, HZ - 2.2, 3.1, 2.25, () => { g.fillStyle = land; const k = i % 3;
    if (k === 0) { for (let j = 0; j < 6; j++) { const H = .35 + hash(i, j) * .45; g.fillRect(X + j * .34, HZ - H, .3, H); g.beginPath(); g.moveTo(X + j * .34 - .04, HZ - H); g.lineTo(X + j * .34 + .15, HZ - H - .24); g.lineTo(X + j * .34 + .34, HZ - H); g.fill(); } g.fillRect(X + .7, HZ - 1.25, .3, 1.25); g.beginPath(); g.moveTo(X + .64, HZ - 1.2); g.lineTo(X + .85, HZ - 2.1); g.lineTo(X + 1.06, HZ - 1.2); g.fill(); }
    else if (k === 1) { g.lineCap = 'butt'; line(land, .13, X, HZ, X, HZ - 1.5, X + .8, HZ, X + .8, HZ - 1.5, X - .7, HZ - 1.1, X + 1.9, HZ - 1.1, X + .4, HZ - 1.75, X - .7, HZ - 1.1, X + .4, HZ - 1.75, X + 1.9, HZ - 1.1); g.lineCap = 'round'; }
    else for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(X + j * .42, HZ, .36, .45 + hash(i, j) * .4, 0, PI, TAU); g.fill(); } }); }));
  g.fillStyle = css(C[3]); g.fillRect(xl, HZ, wu, yb - HZ);
  g.fillStyle = css(blend(C[3], [255, 255, 255], .35)); for (const [p, Y, W, s] of [[.25, 5.6, .5, 1.5], [.4, 6, .75, 2.1], [.6, 6.5, 1.1, 2.9]]) { g.beginPath(); tile(p, s, (X, i) => { const Q = X + hash(i, 31), Z = Y + .1 * hash(i, 32); g.moveTo(Q + W / 2, Z); g.ellipse(Q, Z, W / 2, .045, 0, 0, TAU); }, t * .12); g.fill(); }
  // Boote, ab und zu eine übergroße Badeente
  tile(.33, 6.4, (X, i) => at(X + hash(i, 41) * 2, 5.95 + .04 * sin(t * 1.4 + i), 0, 1, 1, () => {
    const k = floor(hash(i, 42) * 3); sprite('b' + k, -1.05, -1.35, 2.15, 1.6, () => {
    if (k === 0) { shape(WHITE, () => { g.moveTo(.05, -1.25); g.lineTo(.05, -.22); g.lineTo(.62, -.22); }, LW * .7); shape(b, () => { g.moveTo(-.04, -1.05); g.lineTo(-.04, -.22); g.lineTo(-.45, -.22); }, LW * .7); shape('#ffb21f', () => { g.moveTo(-.55, -.16); g.lineTo(.65, -.16); g.lineTo(.42, .12); g.lineTo(-.4, .12); }, LW * .7); }
    else if (k === 1) { rect(WHITE, -.6, -.55, 1.1, .35, LW * .7); rect('#f0262e', -.1, -.85, .25, .3, LW * .7); shape('#2c3a78', () => { g.moveTo(-.95, -.22); g.lineTo(1, -.22); g.lineTo(.8, .14); g.lineTo(-.8, .14); }, LW * .7); for (let j = 0; j < 4; j++) dot('#ffd21f', -.42 + j * .24, -.38, .055); }
    else { g.beginPath(); g.ellipse(0, -.12, .5, .28, 0, 0, TAU); g.moveTo(.52, -.52); g.arc(.26, -.52, .26, 0, TAU); g.strokeStyle = INK; g.lineWidth = LW * 1.4; g.stroke(); g.fillStyle = '#ffd21f'; g.fill(); shape('#ff7a1f', () => { g.moveTo(.48, -.58); g.lineTo(.76, -.48); g.lineTo(.48, -.42); }, LW * .7); dot(INK, .33, -.6, .045); }
    });
  }));
  // Regen
  if (storm > 0) { g.globalAlpha = storm * .55; g.strokeStyle = '#d5e6ff'; g.lineCap = 'butt'; g.lineWidth = .05; g.beginPath(); const H = 8, N = ceil(wu * 1.5); for (let i = 0; i < N; i++) { const Y = (hash(i, 51) * H + t * (5 + 2 * hash(i, 52))) % H, X = xl + ((hash(i, 53) * wu - bg * .8 - Y * .25) % wu + wu) % wu; g.moveTo(X, yt + Y); g.lineTo(X - .12, yt + Y + .5); } g.stroke(); g.lineCap = 'round'; g.globalAlpha = 1; }

  /* ---------- Spielfeld ---------- */
  g.translate(-shake, 0);
  const world = lv ? [[me, 0, 0]] : [[prev, -prev.xc, 1], [me, 0, 0], [nxt, me.xc, 0]];
  for (const [r, off, old] of world) for (const o of r.obs) {
    const X = o.x + off - cam; if (X < xl - 1.6 && !o.hit || X > xr + 1) continue;
    const id = (o.k * 3 + r.n) % 7, B = max(yb, 8.2), A = yt - .6, low = () => sprite(`l${r.n}/${o.k}`, -.72, o.T - .1, 1.44, B - o.T + .1, () => LOWER[o.lower](o.T, B, id)), top = () => sprite(`u${r.n}/${o.k}`, -.76, A, 1.52, o.G - A + .1, () => UPPER[o.upper](o.G, A, id));
    if (o.crash && old) continue;
    const cq = o.crash && r === me ? q : -1, hq = o.hit && r === me ? tau - o.hit : o.hit && old ? 9 : -1;
    if (hq > 2.2) continue;
    if (hq > 0) { const L = (o.T + 7.5) / 2, Tm = o.G - 1; at(X + hq * 3.4 + hq * hq * 1.5, L - 5.2 * hq + 6.5 * hq * hq, hq * 3, 1, 1, () => { g.translate(0, -L); low(); }); at(X + hq * 2.6, Tm - 3 * hq - hq * hq * 2, -hq * 1.8, 1, 1, () => { g.translate(0, -Tm); top(); }); }
    else if (cq > 0) { // Wackelt nach dem Aufprall, kippt dann beleidigt um und versinkt
      const sink = clamp((cq - 3.1) / 1.9), r_ = .05 * exp(-cq * 3) * sin(cq * 19) + .5 * sink * sink; if (sink < 1) at(X + sink * .6, 7.6 + sink * sink * 6.6, r_, 1, 1, () => { g.translate(0, -7.6); low(); });
      at(X, -7 * ease((cq - 3.1) / 1.6), 0, 1, 1, top);
    } else { if (o.lower === 1) smoke(X, o.T); at(X, 0, 0, 1, 1, low); at(X + (o.upper < 3 ? .06 * sin(t * 1.5 + o.k) : 0), 0, 0, 1, 1, top); }
  }
  for (const [r, off, old] of world) { if (old) continue;
    for (const it of r.items) { const X = it.x + off - cam; if (X > xr + .5 || X < xl - .5 || (r === me && tau > it.t)) continue; at(X, it.y + .08 * sin(t * 3 + it.x), 0, 1, 1, () => sprite('roll', -.55, -.35, 1.1, .7, () => roll(1))); }
    for (const s of r.segs) { const X = s.x0 + .75 + off - cam; if (X > xr + 1 || (r === me && tau >= s.t0) || X < xl) continue; // Extra in der Blase
      at(X, s.y + .08 * sin(t * 2.4), 0, 1 + .05 * sin(t * 4), 1 - .05 * sin(t * 4), () => {
        const [, c] = MODES[s.m]; g.globalAlpha = .4; dot(WHITE, 0, 0, .66); g.globalAlpha = 1; shape(c, () => g.arc(0, 0, .5, 0, TAU)); dot(WHITE, -.24, -.27, .1, .07);
        if (s.m === 'rakete') at(0, 0, -.78, .62, .62, () => { shape(WHITE, () => { g.moveTo(-.4, -.18); g.lineTo(.2, -.18); g.quadraticCurveTo(.5, -.1, .62, 0); g.quadraticCurveTo(.5, .1, .2, .18); g.lineTo(-.4, .18); }); shape('#ffd21f', () => { g.moveTo(-.44, -.14); g.lineTo(-.8, 0); g.lineTo(-.44, .14); }); dot(INK, .12, 0, .08); });
        else text({ gross: 'XXL', klein: 'XS', schwarm: '×6' }[s.m], 0, .03, s.m === 'gross' ? .42 : .5, WHITE, .2);
      }); }
  }
  // Wasser im Schnitt, darin Fische und das Seekabel
  const surf = (X) => SEA + .07 * sin((X + bg) * 2.1 + t * 1.7) + .04 * sin((X + bg) * 4.3 - t * 1.1), top_ = []; for (let X = xl; X < xr + .3; X += .3) top_.push(X, surf(X));
  const crest = () => { for (let i = 0; i < top_.length; i += 2) g.lineTo(top_[i], top_[i + 1]); }, sea = (al) => { g.fillStyle = css(C[4], al); g.beginPath(); g.moveTo(xl, yb + .1); crest(); g.lineTo(xr + .3, yb + .1); g.fill(); };
  sea(.8);
  const deep = yb - SEA;
  if (deep > 1.3) { g.strokeStyle = INK; g.lineWidth = .2; const cab = () => { g.beginPath(); for (let X = xl; X < xr + .5; X += .5) g.lineTo(X, yb - .28 + .12 * sin((X + bg) * .9)); g.stroke(); }; cab(); g.strokeStyle = '#ffd21f'; g.lineWidth = .11; cab(); }
  tile(1, 3.6, (X, i) => { const F_ = X + hash(i, 61) * 1.5 + .3 * sin(t * .8 + i), Y = SEA + .5 + hash(i, 62) * max(.1, deep - 1.1), s = .7 + .5 * hash(i, 63); at(F_, Y + .05 * sin(t * 2 + i), 0, -s, s, () => shape(['#ffb21f', '#ff7ab8', WHITE][((i % 3) + 3) % 3], () => { g.moveTo(.26, 0); g.quadraticCurveTo(0, -.24, -.2, -.02); g.lineTo(-.4, -.16 + .05 * sin(t * 6 + i)); g.lineTo(-.4, .16 + .05 * sin(t * 6 + i)); g.lineTo(-.2, .02); g.quadraticCurveTo(0, .24, .26, 0); }, LW * .7)); });

  // Raketenspur und Tempostriche
  const rk = seg && seg.m === 'rakete' ? ease((tau - seg.t0) / .35) * ease((seg.t1 - tau) / .3) : 0, tail = me.segs.find((s) => s.m === 'rakete' && tau > s.t0 && tau < s.t1 + 1.2);
  if (tail) { for (let i = 16; i > 0; i--) { const P = cam - .9 - i * .3 + (cam % .3); if (P < tail.x0 || P > tail.x1 || P - cam < xl - 1) continue; const p = i / 16; g.globalAlpha = .9 * (1 - p); dot(i % 3 ? WHITE : '#ffd9a0', P - cam, me.path(P) + .44 - p * .25, .16 + p * .34); } g.globalAlpha = rk * .8; for (let i = 0; i < 7; i++) { const X = xr - (t * (9 + i) + i * 3.1) % (wu + 2); line(WHITE, .06, X, .4 + i * .95, X + 1.4, .4 + i * .95); } g.globalAlpha = 1; }

  // Schwarm: Klone fliegen dieselbe Bahn ein Stück versetzt
  const sw = seg && seg.m === 'schwarm' ? back((tau - seg.t0) / .8) * ease((seg.t1 - tau) / .8) : 0;
  if (sw > .01) for (const [i, dx] of (lv ? [-.75, -1.4, -2.05, -2.7] : [2.9, 2.2, 1.5, -.75, -1.4]).entries()) { const P = cam + dx * sw, d = .06, Y = me.path(P), vy = (me.path(P + d) - me.path(P - d)) / (2 * d) * V; at(P - cam, Y, clamp(vy * .1, -.42, .7), .56 * sw, .56 * sw, () => gull({ b: ['#ffd21f', '#19c8b0', '#8a5cff', '#ff8a1f', '#59d94c'][i], wing: vy < -.3 ? .8 * sin(t * 15 + i) : .6, lag: vy })); }

  const pop = seg && tau - seg.t0 < .6 ? .16 * exp(-(tau - seg.t0) * 7) * sin((tau - seg.t0) * 26) : 0, wob = exp(-f * 7) * sin(f * 30);
  at(x + shake * .4, y, rot, size * (sx + pop), size * (sy - pop), () => gull({ b, wing: rk > .5 ? .35 + .08 * sin(t * 12) : wing, far: rk > .5 ? .35 : far, panic, mouth, fat, lag: clamp(v, -5, 5), mask, dizzy, rocket: rk, wobble: wob }));
  if (dead && q > .1 && q < 2.6) for (let i = 0; i < 4; i++) { const p = t * 2.6 + i * TAU / 4; star('#ffd21f', .3 + cos(p) * .62, y - .92 + sin(p) * .16, .14, p); }

  /* ---------- Teilchen ---------- */
  for (const e of me.ev) {
    const A = tau - e.t; if (A < 0 || A > 1.7) continue; const X = e.x - cam, r = (i, j = 0) => hash(e.k * 7 + i, me.n + j);
    if (e.e === 'roll' && A < .6) { for (let i = 0; i < 6; i++) { const p = i / 6 * TAU + r(i), d = A * (1.4 + r(i, 3)); g.globalAlpha = 1 - ease((A - .3) / .3); dot(i % 2 ? '#ffd98a' : '#59d94c', X + cos(p) * d, e.y + sin(p) * d + A * A * 3, .07); } g.globalAlpha = 1; }
    if (e.e === 'pow' && A < .7) { g.globalAlpha = 1 - A / .7; g.strokeStyle = WHITE; g.lineWidth = .22 * (1 - A / .7); g.beginPath(); g.arc(X, e.y, .5 + A * 3, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    if (e.e === 'near') for (let i = 0; i < 4; i++) feather(X - .3 + (r(i) - .7) * A * 1.3, e.y + (e.top ? -.5 : .4) + sin(A * 4 + i) * .1 + A * A * .5, i * 2 + sin(A * 5 + i), 1 - ease((A - 1) / .7), .8);
    if (e.e === 'smash' && A < 1.3) for (let i = 0; i < 9; i++) { const vx = 1 + r(i) * 6, vy = -5 + r(i, 1) * 5; at(X - .4 + vx * A, 1.2 + r(i, 2) * 4.6 + vy * A + 8 * A * A, A * 7 + i, 1, 1, () => (i % 3 ? rect(BOX[i % 5][0], -.13, -.11, .26, .22) : star('#ffd21f', 0, 0, .28, 0))); }
  }
  if (panic > .1 && !dead) for (let i = 0; i < 3; i++) { const p = (t * 1.3 + i / 3) % 1; g.globalAlpha = panic * (1 - p); drop(.1 - p * .7 - i * .06, y - .55 - i * .12 - sin(p * PI) * .35 + p * .3, .09); g.globalAlpha = 1; }
  const splash = (A, X, s) => { if (A < 0 || A > 1) return; for (let i = 0; i < 11; i++) { const vx = (i - 5) * .42 * s, vy = -(3.2 + 2 * hash(i, 71)) * s, Y = SEA + vy * A + 7 * A * A; if (Y < SEA + .3) dot(i % 2 ? WHITE : '#b8f4ff', X + vx * A, Y, (.15 - .08 * A) * s); } g.globalAlpha = 1 - A; g.strokeStyle = WHITE; g.lineWidth = .1; g.beginPath(); g.ellipse(X, SEA, .4 + A * 1.6, .06 + A * .1, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; };
  if (dead) {
    if (q < 1.7) for (let i = 0; i < 12; i++) { const p = PI * (.55 + .9 * hash(i, me.n)), d = 2.6 * (1 - exp(-q * 2.6)) * (.5 + hash(i, 72) * .7); feather(.4 + cos(p) * d, me.yc + sin(p) * d * -.8 + q * q * .8, i + sin(q * 4 + i), 1 - ease((q - .9) / .8), 1); }
    if (q < .45) { g.globalAlpha = 1 - q / .45; for (let i = 0; i < 7; i++) { const p = PI * (.6 + i * .133), r1 = .8 + q * 3; line(WHITE, .1, .5 + cos(p) * r1, me.yc + sin(p) * r1, .5 + cos(p) * (r1 + .4), me.yc + sin(p) * (r1 + .4)); } g.globalAlpha = 1; }
    splash(q - 2.75, 0, 1.15); splash(q - 4.4, 0, .8);
    if (q > 2.9 && q < 4.7) for (let i = 0; i < 6; i++) { const p = (q * .9 + i / 6) % 1; g.strokeStyle = WHITE; g.lineWidth = .05; g.beginPath(); g.arc(.2 + .2 * sin(i * 3 + q * 4), y - .2 - p * max(.1, y - SEA), .05 + .06 * hash(i, 73), 0, TAU); g.stroke(); }
  } else { splash(tau - .35, 0, .9); if (tau > 1.6 && tau < 2.8) { const A = tau - 1.6; at(.3 - A * 1.6, y * 0 + me.path(me.X[min(96, me.X.length - 1)]) - .3 - 2 * A + 5 * A * A, -A * 7, 1, 1, () => { g.beginPath(); g.roundRect(-.26, -.17, .52, .34, .13); g.strokeStyle = INK; g.lineWidth = .17; g.stroke(); g.strokeStyle = '#ffd21f'; g.lineWidth = .08; g.stroke(); }); } }
  sea(.3); g.fillStyle = css(blend(C[4], [255, 255, 255], .7)); g.beginPath(); crest(); for (let i = top_.length - 2; i >= 0; i -= 2) g.lineTo(top_[i], top_[i + 1] + .1); g.fill();
  g.restore();

  /* ---------- Schrift ---------- */
  const mid = (xl + xr) / 2, say = (s, Y, fs, c, sc, r = 0) => { if (sc <= .01) return; g.font = `800 ${fs}px ${FONT}`; const W = g.measureText(s).width, z = min(1, wu * .9 / (W + fs * .3)) * sc; at(mid, Y, r, z, z, () => text(s, 0, 0, fs, c)); };
  const wy = max(SEA + .5, SEA + deep * .48);
  for (const e of me.ev) { const A = tau - e.t; if (A < 0 || A > 1.7 || dead) continue; const z = back(A / .3) * (1 - ease((A - 1.35) / .3)); if (e.e === 'pow') say(MODES[e.m][0], wy, min(1.05, .72 + deep * .15), WHITE, z, -.03); if (e.e === 'near') say('KNAPP!', wy, .8, '#ffd21f', z, .04); }
  if (dead && q < 2) say('KLATSCH!', yt + (hu > 8.5 ? 2.55 : 2.1), 1.15, WHITE, back(q / .25) * (1 - ease((q - 1.6) / .3)), -.06);
  const board = (r, sc) => { const best = isBest(r); say(best ? 'REKORD!' : 'NOCHMAL!', yt + (hu > 8.5 ? 2.9 : 2.3) + .06 * sin(t * 2.4), 1.35, best ? '#ffd21f' : WHITE, sc, .03 * sin(t * 1.7)); };
  if (dead && q > 2.9) board(me, back((q - 2.9) / .4)); else if (lv) say('LOS!', yt + (hu > 8.5 ? 2.9 : 2.3), 1.35, WHITE, back((tau - .3) / .3) * (1 - ease((tau - 1.2) / .3))); else if (tau < 1.2) board(prev, 1 - ease((tau - .7) / .4));
  let pts = 0, hop = 9; for (const [at_, p] of me.score) { if (at_ > tau) break; pts += p; hop = tau - at_; } if (tau < 1 && prev) pts += round(prev.total * (1 - ease(tau)));
  const z = hop < .5 ? 1 + .16 * exp(-hop * 9) : 1; at(mid, yt + .82, 0, z, z, () => sprite('z' + pts, -2, -.85, 4, 1.7, () => { g.textAlign = 'center'; g.textBaseline = 'middle'; text(String(pts), 0, 0, 1.15, WHITE, .26); }));
  // Aufforderung zum Mitspielen und Rekord
  const knopf = pad.taste();
  if (lv) { if (lv.best && tau > 1.5 && !lv.tot) sprite('r' + max(lv.best, lv.total), mid - 3, yt + 1.42, 6, .7, () => { g.textAlign = 'center'; g.textBaseline = 'middle'; text('REKORD ' + max(lv.best, lv.total), mid, yt + 1.75, .42, lv.total > lv.best ? '#ffd21f' : '#d5e6ff', .28); }); }
  if (knopf && (!lv || (lv.tot && tau - lv.tot > 1.1))) say(knopf + (lv ? ' = NOCHMAL' : ' = MITSPIELEN'), yb - .5, .66, '#ffd21f', .95 + .05 * sin(t * 4));
  g.restore();
}

export default { flatter: { name: 'Flatter-Möwe', spielbar: true, colors: ['#1fa8ff', '#ff2f6e'], draw } };
