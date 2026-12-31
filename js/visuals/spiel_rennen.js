// Kronkorken-Rennen: sechs Kronkorken fallen durch einen endlosen Parcours. Jede Runde wird einmal vorsimuliert,
// die Bahnen liegen in st. In der Simulation nur + - * / und Wurzel (sonst laufen WebKit und Chromium auseinander).
// Wird mitgespielt (unten), rechnet dieselbe Physik live: einen Korken lenken, unter die besten drei kommen.
import { TAU, mix, hash } from './kit.js';
import { spielbar } from '../spiel.js';

const INK = '#0b0d1c', WHITE = '#ffffff', CREAM = '#fff3d6', GOLD = '#ffd21f';
const { sin, cos, abs, min, max, floor, round, sqrt, exp, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const pop = (v) => (v <= 0 ? 0 : 1 - exp(-7 * v) * cos(v * 13)); // federt ein
const ROUND = 48, ROUNDS = 1800, LAST = ROUND - 5.6; // 1800 Runden je Tag; der Letzte ist bei LAST im Ziel
const W = 7.6, R = .5, N = 6, SW = W / N, GOAL = 3.6; // Bahnbreite, Radius, Teilnehmer, Startbox, Höhe unter der Ziellinie
const slot = (i) => (i + .5) * SW;
const TEAM = [
  { name: 'Moin', c: '#ffffff', d: '#c9d6ee' }, { name: 'Kralle', c: '#ff4136', d: '#c41f2a' }, { name: 'sudo', c: '#ff6fb5', d: '#d63a88' },
  { name: 'Phish', c: '#2fe3d0', d: '#0fa596' }, { name: 'Wildcard', c: '#ffd21f', d: '#e09a10' }, { name: 'Oktal', c: '#8be03c', d: '#53a51c' },
];

// ---------- Rechnen, das überall aufs Bit gleich ist ----------
const rnd = (x, y) => round(hash(x, y) * 4096) / 4096;
function sn(x) { x -= floor(x / TAU + .5) * TAU; if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72)))); }
const cs = (x) => sn(x + PI / 2);
/** Maschinen laufen erst mit dem Start der Runde an */
const theta = (T) => (T < 1 ? T * T / 2 : T - .5);

// ---------- Parcours ----------
const seg = (look, x1, y1, x2, y2, r = .15, e = .3) => ({ k: 'seg', look, x1, y1, x2, y2, r, e, y0: min(y1, y2) - .6, y3: max(y1, y2) + .6 });
const peg = (x, y, r = .22, kick = 0) => ({ k: 'peg', x, y, r, e: .55, kick, x1: x, y1: y, x2: x, y2: y, y0: y - r - .4, y3: y + r + .4 });
const cross = (x, y, len, w) => ({ k: 'rot', x, y, len, w, r: .15, e: .35, y0: y - len - .4, y3: y + len + .4 });
const ferry = (x, y, amp, w) => ({ k: 'ferry', x, y, len: 1.15, amp, w, r: .2, e: .2, y0: y - .7, y3: y + 1.1 });
const tramp = (x1, y1, x2, y2, kick) => ({ ...seg('tramp', x1, y1, x2, y2, .12), kick });
const wedge = (y, m) => seg('wedge', m ? W : 0, y - .55, m ? W - .5 : .5, y, .08);

const SECTIONS = {
  zapfen: [8.2, (o, s) => { for (let i = 0; i < 5; i++) { const y = .9 + i * 1.5; if (i % 2) o.push(wedge(y, 0), wedge(y, 1), peg(2.85, y), peg(4.75, y)); else for (let j = 0; j < 3; j++) o.push(peg(1.9 + j * 1.9 + (rnd(s, i * 3 + j) - .5) * .24, y)); } }],
  rampen: [9.6, (o, s) => { const m = rnd(s, 1) < .5; for (let i = 0; i < 3; i++) { const f = (i % 2 === 1) !== m, y = .6 + i * 3, X = (x) => (f ? W - x : x); o.push(seg('board', X(0), y, X(5.3), y + 2, .15, .25)); } }],
  kreuze: [9.4, (o, s) => { const d = rnd(s, 1) < .5 ? 1 : -1; o.push(cross(3.8, 2.3, 1.85, 1.5 * d), cross(2.05, 6.6, 1.1, 2.1), cross(5.55, 6.6, 1.1, -2.1), wedge(4.7, 0), wedge(4.7, 1)); }],
  tramp: [9.8, (o, s) => { const m = rnd(s, 1) < .5 ? .22 : -.22; o.push(seg('board', 0, .5, 2.35, 2.3), seg('board', W, .5, 5.25, 2.3), tramp(2.9, 5.5 - m, 4.7, 5.5 + m, 6), tramp(.3, 7.1, 1.7, 7.7, 5), tramp(W - .3, 7.1, W - 1.7, 7.7, 5)); }],
  faehre: [8.4, (o, s) => { const d = rnd(s, 1) < .5 ? 1 : -1; o.push(ferry(3.8, 1.8, 2.25 * d, 1.25), peg(1.9, 4), peg(5.7, 4), ferry(3.8, 5.9, -2.25 * d, 1.5)); }],
  bojen: [9.2, (o, s) => { const j = (n) => (rnd(s, n) - .5) * .5; o.push(peg(2 + j(1), 1.5, .55, 5.5), peg(5.6 + j(2), 1.7, .55, 5.5), peg(3.8 + j(3), 4, .62, 6), peg(1.75 + j(4) / 2, 6.3, .5, 5.5), peg(5.85 + j(5) / 2, 6.3, .5, 5.5), peg(3.8, 8, .22), wedge(4.1, 0), wedge(4.1, 1)); }],
  wasser: [8.6, (o) => { o.push(peg(2.3, 3), peg(5.3, 3), peg(3.8, 5), peg(1.6, 6.6), peg(6, 6.6)); }],
};
const PLAN = ['zapfen', 'rampen', 'kreuze', 'tramp', 'faehre', 'bojen', 'wasser', 'zapfen', 'rampen', 'kreuze'];

function mischen(k) {
  const bag = PLAN.map((n, i) => [rnd(k + .5, i + 60), n]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  for (let i = 1; i < bag.length; i++) if (bag[i] === bag[i - 1]) { const j = i + 1 < bag.length ? i + 1 : 0; [bag[i], bag[j]] = [bag[j], bag[i]]; }
  if (bag[0] === 'rampen') { const j = bag.findIndex((n, i) => i && n !== 'rampen' && bag[i - 1] !== n && bag[i + 1] !== 'rampen' && bag[i - 1] !== 'rampen'); if (j > 0) [bag[0], bag[j]] = [bag[j], bag[0]]; }
  return bag;
}
function layout(k, bag = mischen(k)) {
  const objs = [], secs = []; let y = 1.9;
  bag.forEach((n, i) => {
    const [len, make] = SECTIONS[n], o = []; make(o, k * 13 + i);
    for (const c of o) { for (const p of ['y', 'y1', 'y2', 'y0', 'y3']) if (p in c) c[p] = round((c[p] + y) * 1024) / 1024; objs.push(c); }
    secs.push({ n, y, len }); y += len;
  });
  // Schlusstrichter vor der Ziellinie; Gesamthöhe gerade, damit das Streifenmuster der Mauern weiterläuft
  const L = 2 * Math.ceil((y + 5 + GOAL) / 2), LF = round((L - GOAL) * 1024) / 1024, z = y; y = LF - 5;
  for (const m of [0, 1]) { const X = (x) => (m ? W - x : x); objs.push(seg('goal', X(0), y + 2.9, X(2.45), y + 4.7)); }
  objs.push(peg(3.8, y + 1.3));
  secs.push({ n: 'ziel', y: z, len: L - z });
  objs.forEach((o, i) => { o.id = i; o.hits = []; });
  return { k, objs, secs, LF, L };
}

// ---------- Vorsimulation ----------
const DT = 1 / 120, REC = 2, LIMIT = 66;
/** Objekte nach ganzen Metern sortiert, damit ein Korken nur seine Nachbarschaft prüft */
function faecher(objs) { const bins = []; for (const o of objs) for (let b = floor(o.y0 - R); b <= floor(o.y3 + R); b++) (bins[b] ||= []).push(o); return bins; }
/** Stöße; alles, was kracht, landet in events */
function physik(events) {
  const hit = (T, c, i, o, nx, ny, s) => { const key = o ? o.id : -1; if (s < 1.3 || T - (c.seen[key] ?? -9) < .12) return; c.seen[key] = T; const e = { T, i, x: c.x - nx * R, y: c.y - ny * R, nx, ny, s, o: o && o.id }; events.push(e); if (o) o.hits.push(e); };
  const solve = (T, c, i, o, x1, y1, x2, y2, sw, sx) => {
    const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, q = l ? clamp(((c.x - x1) * dx + (c.y - y1) * dy) / l) : 0;
    const px = x1 + dx * q, py = y1 + dy * q; let nx = c.x - px, ny = c.y - py; const rr = R + o.r, d2 = nx * nx + ny * ny;
    if (d2 >= rr * rr || d2 < 1e-9) return;
    const d = sqrt(d2); nx /= d; ny /= d; c.x += nx * (rr - d); c.y += ny * (rr - d);
    const vx = c.vx - (sw ? -sw * (py - o.y) : sx), vy = c.vy - (sw ? sw * (px - o.x) : 0), vn = vx * nx + vy * ny;
    if (vn >= 0) return;
    const e = vn < -.8 ? o.e : 0; let j = -(1 + e) * vn; if (o.kick && T - c.late < 2.4) j = max(j, o.kick - vn);
    const tx = -ny, ty = nx, slip = vx * tx + vy * ty - c.w * R, f = clamp(-slip / 3, -.5 * j, .5 * j);
    c.vx += nx * j + tx * f; c.vy += ny * j + ty * f; c.w -= f * 2 / R;
    hit(T, c, i, o, nx, ny, o.kick ? max(3, -vn) : -vn);
  };
  /** Korken gegen den Parcours, th = Stellung der Maschinen */
  const hindernisse = (T, th, om, c, i, near) => {
    if (near) for (const o of near) {
      if (o.k === 'rot') { const s = sn(o.w * th) * o.len, q = cs(o.w * th) * o.len, v = o.w * om; solve(T, c, i, o, o.x - q, o.y - s, o.x + q, o.y + s, v, 0); solve(T, c, i, o, o.x + s, o.y - q, o.x - s, o.y + q, v, 0); }
      else if (o.k === 'ferry') { const X = o.x + o.amp * sn(o.w * th); solve(T, c, i, o, X - o.len, o.y, X + o.len, o.y, 0, o.amp * o.w * om * cs(o.w * th)); }
      else solve(T, c, i, o, o.x1, o.y1, o.x2, o.y2, 0, 0);
    }
  };
  /** Korken untereinander und an den Kaimauern */
  const gedraenge = (T, C) => {
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const p = C[i], q = C[j]; if (p.end >= 0 || q.end >= 0 || T - p.late > 2.4 || T - q.late > 2.4) continue; // verkeilt: kurz durchlässig
      let nx = q.x - p.x, ny = q.y - p.y; const d2 = nx * nx + ny * ny; if (d2 >= 4 * R * R || d2 < 1e-9) continue;
      const d = sqrt(d2), o = (2 * R - d) / 2; nx /= d; ny /= d; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
      const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (vn >= 0) continue;
      const J = -vn * .78; p.vx -= nx * J; p.vy -= ny * J; q.vx += nx * J; q.vy += ny * J;
      hit(T, p, i, null, -nx, -ny, -vn); hit(T, q, j, null, nx, ny, -vn);
    }
  };
  const mauer = (T, c, i) => { if (c.x < R) { c.x = R; if (c.vx < 0) { hit(T, c, i, null, 1, 0, -c.vx); c.vx *= -.5; } } else if (c.x > W - R) { c.x = W - R; if (c.vx > 0) { hit(T, c, i, null, -1, 0, c.vx); c.vx *= -.5; } } };
  return { hindernisse, gedraenge, mauer };
}
const kappen = (k) => TEAM.map((_, i) => ({ x: slot(i), y: -R, vx: (rnd(k, i + 5) - .5) * 1.6, vy: rnd(k, i + 15) * 1.2, a: 0, w: 0, best: 0, since: 0, late: 0, end: -1, wet: 0, seen: {} }));
/** Ein Zeitschritt Fallen mit Schwerkraft gy, Wasser bremst und schiebt */
function fallen(T, th, c, i, gy, seas, events, vmax, dt = DT) {
  let drag = .12;
  const wet = seas.some((s) => c.y > s.y + .5 && c.y < s.y + s.len - .3);
  if (wet) { gy *= .6; drag = 1.35; c.vx += 3.2 * sn(c.y * 1.1 + th * 1.3) * dt; }
  if (wet !== !!c.wet) { c.wet = wet; if (wet) events.push({ T, i, x: c.x, y: c.y + .3, nx: 0, ny: -1, s: 5, splash: 1 }); }
  c.vy += gy * dt; const f = 1 - drag * dt; c.vx *= f; c.vy *= f; c.w *= 1 - .4 * dt;
  if (c.vy > vmax) c.vy = vmax;
  c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt;
}
function* simulate(lay) {
  const { objs, LF, L, k } = lay, bins = faecher(objs);
  const seas = lay.secs.filter((s) => s.n === 'wasser');
  const C = kappen(k);
  const xs = [], ys = [], as = [], events = [], order = []; let done = 0, n = 0;
  const { hindernisse, gedraenge, mauer } = physik(events);
  while (done < N && n * DT < LIMIT) {
    const T = n * DT, th = theta(T), om = min(1, T);
    if (n % REC === 0) for (const c of C) { xs.push(c.x); ys.push(c.end < 0 ? c.y : c.fy); as.push(c.a); }
    let mean = 0; for (const c of C) mean += min(c.y, LF); mean /= N;
    for (let i = 0; i < N; i++) {
      const c = C[i]; if (c.end >= 0) continue;
      // Gummiband: Nachzügler fallen etwas schneller, Ausreißer etwas langsamer
      fallen(T, th, c, i, 12.5 * (1 + clamp((mean - c.y) * .07, -.35, 1)), seas, events, 9.5);
      hindernisse(T, th, om, c, i, bins[floor(c.y)]);
    }
    gedraenge(T, C);
    for (let i = 0; i < N; i++) {
      const c = C[i]; if (c.end >= 0) continue;
      mauer(T, c, i);
      // Hängt jemand fest, hüpft er sich frei
      if (c.y > c.best + .45) { c.best = c.y; c.since = c.late = T; } else if (T - c.since > 1.2 && c.vx * c.vx + c.vy * c.vy < 1.5) { c.since = T; c.vy = -5; c.vx = (rnd(n, i) < .5 ? -1 : 1) * 3; }
      if (c.y >= LF || (n + 1) * DT >= LIMIT) { c.end = T; c.fy = c.y; order.push(i); done++; }
    }
    if (++n % 250 === 0) yield;
  }
  const recs = floor((n - 1) / REC) + 1, dt = DT * REC, y = (r, i) => ys[r * N + i];
  // Bildschirmzeit: Zeitlupe, wenn der Erste über die Linie geht
  const first = C[order[0]].end, last = C[order[N - 1]].end, S = new Float64Array(recs);
  for (let r = 1; r < recs; r++) S[r] = S[r - 1] + dt * (1 + 1.7 * ease(1 - abs(r * dt - first + .1) / .55));
  const fit = LAST / S[recs - 1]; for (let r = 0; r < recs; r++) S[r] *= fit;
  const end = C.map((c) => min(recs - 1, round(c.end / dt))), fin = end.map((r) => S[r]);
  yield;
  // Ränge, Kamera und Kapitänsmütze, vor und zurück geglättet
  const rows = recs + 150, rank = new Float32Array(rows * N), cam = new Float32Array(rows), hat = []; let lead = -1, since = -9;
  for (let r = 0; r < rows; r++) {
    const T = r * dt, q = min(r, recs - 1), pr = C.map((c, i) => (T >= c.end ? 1e4 - order.indexOf(i) : y(q, i))), o = [0, 1, 2, 3, 4, 5].sort((p, m) => pr[m] - pr[p] || p - m);
    o.forEach((i, p) => { rank[r * N + i] = T < .5 ? i : p; });
    const Y = o.map((i) => (T >= C[i].end ? L : y(q, i))); cam[r] = Y[0] * .45 + Y[1] * .3 + Y[2] * .25;
    if (T > .9 && o[0] !== lead && (lead < 0 || (T < first + .1 && T - since > .7 && pr[o[0]] > pr[lead] + .3))) { hat.push([r, o[0]]); lead = o[0]; since = T; }
  }
  const smooth = (A, st, f) => { for (let r = 1; r < rows; r++) for (let i = 0; i < st; i++) A[r * st + i] += (A[(r - 1) * st + i] - A[r * st + i]) * f; for (let r = rows - 2; r >= 0; r--) for (let i = 0; i < st; i++) A[r * st + i] += (A[(r + 1) * st + i] - A[r * st + i]) * f; };
  const far = new Float32Array(rows); for (let r = 0; r < rows; r++) { let m = 0; for (let i = 0; i < N; i++) m = max(m, r * dt >= C[i].end ? LF : y(min(r, recs - 1), i)); far[r] = max(m, r ? far[r - 1] : 0); }
  smooth(rank, N, .86); smooth(cam, 1, .94);
  if (hat.at(-1)[1] !== order[0]) hat.push([round(first / dt), order[0]]);
  return { xs: Float32Array.from(xs), ys: Float32Array.from(ys), as: Float32Array.from(as), S, recs, rows, end, fin, order, events, rank, cam, far, hat, first: fin[order[0]], dt, natural: last };
}

/** Runde k mit Bahnen; now = sofort fertig rechnen, sonst häppchenweise im Voraus */
function game(st, k, now) {
  k = (k + ROUNDS) % ROUNDS; const all = (st.rounds ||= new Map()), r = all.get(k) || all.set(k, { lay: layout(k) }).get(k);
  if (now !== undefined && !r.sim) { r.gen ||= simulate(r.lay); do { const s = r.gen.next(); if (s.done) { r.sim = s.value; break; } } while (now); }
  return r;
}

// ---------- Teilnehmer ----------
let RIM;
const rim = () => { if (RIM) return RIM; RIM = new Path2D(); for (let i = 0; i <= 84; i++) { const a = i / 84 * TAU, r = .47 + .035 * cos(a * 14); RIM.lineTo(cos(a) * r, sin(a) * r); } RIM.closePath(); return RIM; };
const BOX = 1.72, DISC = 1.12, FACE = .86; // Kantenlänge der Zwischenbilder in Korkenbreiten
/** Zwischenbild in px Pixeln je Korken, Ursprung in der Mitte */
function sprite(st, key, px, draw, box = BOX) {
  const all = (st.sprites ||= new Map()); let c = all.get(key); if (c) return c;
  if (all.size * px * px > 1.5e6) all.clear(); // etwa 20 MB
  c = document.createElement('canvas'); c.width = c.height = Math.ceil(px * box * 1.1); const g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2); g.scale(c.width / box, c.width / box); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; draw(g); all.set(key, c); return c;
}
const paint = (g, l) => (col, path) => { g.beginPath(); path(); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = l; g.strokeStyle = INK; g.stroke(); };
/** Erkennungsmerkmal hinter dem Korken; q = 0..1 im Bewegungsablauf */
function merkmal(g, i, q, l) {
  const { c, d } = TEAM[i], shape = paint(g, l), wob = sin(q * TAU) * .13;
  if (i === 0) for (const e of [-1, 1]) { g.save(); g.translate(e * .4, .02); g.rotate(e * wob * 2.6); shape(WHITE, () => { g.moveTo(0, -.12); g.quadraticCurveTo(e * .25, -.2, e * .36, .02); g.quadraticCurveTo(e * .2, .16, 0, .14); }); g.fillStyle = INK; g.beginPath(); g.moveTo(e * .36, .02); g.lineTo(e * .22, -.12); g.lineTo(e * .2, .09); g.fill(); g.restore(); }
  if (i === 1) for (const e of [-1, 1]) { g.save(); g.translate(e * .47, -.28); g.rotate(e * (.45 + wob)); shape(c, () => { g.arc(0, 0, .21, -PI / 2 + .5, TAU - PI / 2 - .5); g.lineTo(0, -.02); }); g.restore(); }
  if (i === 2) for (const e of [-1, 1]) { shape(c, () => { g.moveTo(e * .1, -.42); g.lineTo(e * .4, -.74); g.lineTo(e * .46, -.22); }); g.fillStyle = d; g.beginPath(); g.moveTo(e * .24, -.44); g.lineTo(e * .37, -.6); g.lineTo(e * .39, -.34); g.fill(); }
  if (i === 3) { shape(d, () => { g.moveTo(-.4, 0); g.lineTo(-.76, -.26 + wob); g.quadraticCurveTo(-.62, 0, -.76, .26 + wob); }); shape(d, () => { g.moveTo(-.22, -.4); g.quadraticCurveTo(-.05, -.76, .24, -.4); }); }
  if (i === 4) { g.rotate(wob * .7); shape(c, () => { for (let k = 0; k < 10; k++) { const q = k * PI / 5 - PI / 2, r = k % 2 ? .44 : .74; g.lineTo(cos(q) * r, sin(q) * r); } }); }
  if (i === 5) for (let k = 0; k < 4; k++) { const x = -.33 + k * .22, s = sin(q * TAU + k * 1.4) * .06; g.beginPath(); g.moveTo(x, .28); g.quadraticCurveTo(x + s, .5, x + s * 2, .66); g.strokeStyle = INK; g.lineWidth = .15 + l * 2; g.stroke(); g.strokeStyle = c; g.lineWidth = .15; g.stroke(); }
}
/** o: px = Pixel je Korken, a = Drehung, lean, lx/ly = Blick, blink, mouth 0..1, t, l = Kontur */
function korken(g, st, i, { px, a = 0, lean = 0, lx = 0, ly = 0, blink = 0, mouth = 0, t = 0, l = .06, flat }) {
  px = Math.ceil(px / 4) * 4; const { c, d } = TEAM[i], q = flat ? 0 : floor((t * 1.3 + i * .31) * 8) % 8, B = BOX / 2;
  const back = sprite(st, `m${i}/${q}/${px}`, px, (c) => merkmal(c, i, q / 8, l));
  const disc = sprite(st, `k${i}/${px}`, px, (g) => { g.lineWidth = l; g.fillStyle = d; g.fill(rim()); g.stroke(rim()); g.fillStyle = c; g.beginPath(); g.arc(0, 0, .375, 0, TAU); g.fill(); g.strokeStyle = i ? 'rgba(255,255,255,.75)' : '#d5def0'; g.lineWidth = .055; g.beginPath(); g.arc(0, 0, .31, 3.5, 4.4); g.stroke(); }, DISC);
  // Gesicht bleibt aufrecht, damit man alle erkennt
  const Z = round(blink * 2), X = Z ? 0 : round(lx * 2), Y = Z ? 0 : round(ly), M = Z ? 0 : round(mouth * 2), face = sprite(st, `g${i}/${X}/${Y}/${M}/${Z}/${px}`, px, (g) => gesicht(g, i, X / 2, Y, Z / 2, M / 2, l), FACE);
  if (flat) { g.drawImage(sprite(st, `f${i}/${q}/${M}/${px}`, px, (g) => { g.drawImage(back, -B, -B, BOX, BOX); g.drawImage(disc, -DISC / 2, -DISC / 2, DISC, DISC); g.drawImage(face, -FACE / 2, -FACE / 2, FACE, FACE); }), -B, -B, BOX, BOX); return; }
  g.save(); g.rotate(lean); g.drawImage(back, -B, -B, BOX, BOX); g.rotate(a - lean); g.drawImage(disc, -DISC / 2, -DISC / 2, DISC, DISC); g.rotate(lean - a); g.drawImage(face, -FACE / 2, -FACE / 2, FACE, FACE); g.restore();
}
function gesicht(g, i, lx, ly, blink, mouth, l) {
  const ey = i === 1 ? -.11 : -.07;
  for (const [col, x, y, rx, ry] of [[INK, 0, 0, .125 + l * .4, .135 + l * .4], [WHITE, 0, 0, .125, .135], [INK, lx * .05, ly * .05, .068, .078]]) { g.fillStyle = col; g.beginPath(); for (const e of [-1, 1]) { g.moveTo(e * .145 + x + rx, ey + y); g.ellipse(e * .145 + x, ey + y, rx, ry * (1 - blink * .85), 0, 0, TAU); } g.fill(); }
  g.lineWidth = l * .8;
  if (i === 0) { g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(-.12, .05); g.lineTo(.12, .05); g.lineTo(0, .24 + mouth * .08); g.closePath(); g.fill(); g.stroke(); }
  else if (mouth > .35) { g.fillStyle = INK; g.beginPath(); g.ellipse(0, .19, .075, .05 + .06 * mouth, 0, 0, TAU); g.fill(); }
  else { g.beginPath(); if (i === 2) { g.moveTo(-.11, .14); g.quadraticCurveTo(-.05, .22, 0, .14); g.quadraticCurveTo(.05, .22, .11, .14); } else g.arc(0, .1, .11, .3, PI - .3); g.stroke(); }
}
function muetze(g, l) { // Kapitänsmütze des Führenden, Unterkante bei y = 0
  g.lineWidth = l; g.strokeStyle = INK; g.lineJoin = 'round';
  g.fillStyle = WHITE; g.beginPath(); g.moveTo(-.27, -.1); g.quadraticCurveTo(-.5, -.36, -.2, -.38); g.quadraticCurveTo(0, -.46, .2, -.38); g.quadraticCurveTo(.5, -.36, .27, -.1); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#17265e'; g.beginPath(); g.rect(-.27, -.16, .54, .13); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.ellipse(0, -.01, .3, .07, 0, 0, TAU); g.fill();
  g.fillStyle = GOLD; g.beginPath(); g.arc(0, -.15, .085, 0, TAU); g.fill();
}

// ---------- Zeichnen des Parcours ----------
/** Viele Kreise [x, y, r] in einem Zug */
function dots(g, c, list, r = 0, f = 1, dx = 0, dy = 0) { if (!list.length) return; g.fillStyle = c; g.beginPath(); for (const p of list) { const q = r || p[2] * f, x = p[0] + dx * q, y = p[1] + dy * q; g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU); } g.fill(); }
const font = (s) => `800 ${s}px "DIN Alternate", "Avenir Next", system-ui, sans-serif`;
function label(g, txt, x, y, fs, c = GOLD) { g.font = font(fs); g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .24; g.strokeStyle = INK; g.strokeText(txt, x, y); g.fillStyle = c; g.fillText(txt, x, y); }

function course(g, lay, sim, V, off) {
  // V: { a, b, l, y0, y1, T, u, t }, off = Weltversatz dieses Parcours
  const { a, b, l, T, u } = V, lo = V.y0 - off, hi = V.y1 - off;
  if (hi < -GOAL - 1 && lo < -GOAL - 1) return;
  g.save(); g.translate(0, off);
  const line = (c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const wave = (y, p) => { for (let i = 0; i <= 16; i++) g.lineTo(i / 16 * W, y + sin(i * 1.18 + p) * .16); };
  // Lagen mit Leiterbahnen im Hintergrund
  const tones = [mix(a, '#19a0f0', .28), a, mix(a, '#8a2be2', .34)], trace = [mix(a, '#19c0ff', .48), mix(a, '#5aa0ff', .34), mix(a, '#c060ff', .42)];
  lay.secs.forEach((s, n) => {
    const y = n ? s.y : .3, y2 = s.y + s.len; if (y2 < lo - .8 || y > hi + .5) return;
    const m = (lay.k * 11 + n) % 3, sea = s.n === 'wasser';
    g.fillStyle = sea ? '#12a5e8' : tones[m]; g.fillRect(0, max(lo - .1, y + .25), W, min(hi + .1, y2 + .6) - max(lo - .1, y + .25));
    if (y > lo - .5) { g.beginPath(); wave(y, sea ? V.t * 2 : n); g.lineTo(W, y + .3); g.lineTo(0, y + .3); g.closePath(); g.fill(); }
    if (sea) {
      g.strokeStyle = '#c9f2ff'; g.lineWidth = .16; g.beginPath(); wave(y, V.t * 2); g.stroke();
      const air = []; for (let i = 0; i < 11; i++) { const p = (hash(i, n) + V.t * (.1 + .08 * hash(i, 4))) % 1, r = .08 + .13 * hash(i, 8); air.push([.3 + hash(i, 6) * (W - .6) + sin(V.t * 1.6 + i) * .14, y2 - .3 - p * (s.len - .7), r * min(1, 6 * (1 - p))]); } dots(g, '#6fd3ff', air);
    } else {
      g.strokeStyle = trace[m]; g.lineWidth = .2;
      const pads = [], from = max(lo - 1, y + .2), to = min(hi + 1, y2 + .1); g.beginPath();
      for (let i = 0; i < 4; i++) {
        const x = .9 + i * 1.93, x2 = x + (hash(n + lay.k, i) < .5 ? -.62 : .62), p = y + .8 + hash(n, i + lay.k) * 1.6, q = y2 - .8 - hash(n, i + 9) * 1.6; let on = false;
        const pts = [[x, y + .2], [x, p], [x2, p + .6], [x2, q - .6], [x, q], [x, y2 + .1]];
        for (let j = 1; j < 6; j++) { const A = pts[j - 1], B = pts[j]; if (B[1] < from || A[1] > to) continue; if (!on) g.moveTo(A[0], A[0] === B[0] ? max(from, A[1]) : A[1]); on = true; g.lineTo(B[0], A[0] === B[0] ? min(to, B[1]) : B[1]); }
        if (hash(i, n * 3 + lay.k) < .5) pads.push([x2, (p + q) / 2]);
      }
      g.lineJoin = g.lineCap = 'butt'; g.lineJoin = 'bevel'; g.stroke(); g.lineJoin = g.lineCap = 'round'; dots(g, trace[m], pads, .3); dots(g, tones[m], pads, .13);
    }
  });
  // Ziellinie
  if (hi > lay.LF - 2 && lo < lay.L + 1) {
    const y = lay.LF, n = 10, x0 = 2.45, cw = (W - 2 * x0) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? INK : WHITE; g.fillRect(x0 + i * cw, y - .3 + j * cw, cw + .01, cw + .01); }
  }
  /** Phase der Maschinen: Start aus der Ruhelage, nach dem Rennen Auslaufen in dieselbe Ruhelage */
  const phase = (o, step) => { if (!sim) return 0; const p = o.w * theta(T), s = ease((u - LAST) / 1.6); return s ? p + (Math.ceil(p * Math.sign(o.w) / step + .3) * step * Math.sign(o.w) - p) * s : p; };
  const jolt = (o) => { if (!sim) return null; const H = o.hits; let e = null; for (let i = H.length - 1; i >= 0; i--) if (H[i].T <= T) { e = H[i]; break; } const d = e ? T - e.T : 9; return d < 1 ? { e, d, v: exp(-6 * d) * cos(d * 26) * min(1, e.s / 6) } : null; };
  const pins = [];
  for (const o of lay.objs) {
    if (o.y3 < lo || o.y0 > hi) continue;
    const j = jolt(o), ox = j ? -j.e.nx * j.v * .14 : 0, oy = j ? -j.e.ny * j.v * .14 : 0;
    if (o.k === 'peg' && !o.kick) pins.push([o.x + ox, o.y + oy, o.r]);
    else if (o.k === 'peg') {
      const r = o.r * (1 + (j ? j.v * .22 : 0)), x = o.x + ox, y = o.y + oy;
      g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + l, 0, TAU); g.fill();
      g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.fillStyle = WHITE; g.beginPath(); g.arc(x, y, r * .7, 0, TAU); g.fill(); g.fillStyle = j ? mix(b, GOLD, exp(-3 * j.d)) : b; g.beginPath(); g.arc(x, y, r * .4, 0, TAU); g.fill();
        if (j && j.d < .5) { g.globalAlpha = 1 - j.d * 2; g.strokeStyle = WHITE; g.lineWidth = .1; g.beginPath(); g.arc(x, y, r + .15 + j.d * 1.4, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    } else if (o.k === 'rot') {
      const q = phase(o, PI / 2), c = cos(q) * o.len, s = sin(q) * o.len, arms = [[[o.x - c, o.y - s], [o.x + c, o.y + s]], [[o.x + s, o.y - c], [o.x - s, o.y + c]]];
      for (const p of arms) line(INK, o.r * 2 + l * 2, p); for (const p of arms) line(b, o.r * 2, p);
      for (const p of arms) for (const e of p) { g.fillStyle = WHITE; g.beginPath(); g.arc(e[0], e[1], o.r * .75, 0, TAU); g.fill(); }
      g.fillStyle = INK; g.beginPath(); g.arc(o.x, o.y, .32 + l, 0, TAU); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(o.x, o.y, .32, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(o.x, o.y, .11, 0, TAU); g.fill();
    } else if (o.k === 'ferry') {
      const x = o.x + o.amp * sin(phase(o, PI)), y = o.y + (j ? abs(j.v) * .1 : 0), e = o.len;
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); for (let i = 0; i < 15; i++) g.rect(.2 + i * .5, o.y + .26, .22, .08); g.fill();
      g.beginPath(); g.moveTo(x - e - .2, y); g.lineTo(x + e + .2, y); g.lineTo(x + e - .15, y + .72); g.lineTo(x - e + .15, y + .72); g.closePath(); g.fillStyle = WHITE; g.strokeStyle = INK; g.lineWidth = l * 2; g.stroke(); g.fill();
      g.fillStyle = b; g.beginPath(); g.moveTo(x - e + .02, y + .46); g.lineTo(x + e - .02, y + .46); g.lineTo(x + e - .15, y + .72); g.lineTo(x - e + .15, y + .72); g.fill();
      line(INK, .4 + l * 2, [[x - e, y], [x + e, y]]); line('#e0a45f', .4, [[x - e, y], [x + e, y]]);
      g.fillStyle = INK; for (const i of [-1, 0, 1]) { g.beginPath(); g.arc(x + i * .55, y + .33, .085, 0, TAU); g.fill(); }
    } else if (o.look === 'tramp') {
      const mx = (o.x1 + o.x2) / 2, my = (o.y1 + o.y2) / 2 + (j ? j.v * .75 : 0);
      for (const [x, y] of [[o.x1, o.y1], [o.x2, o.y2]]) { line(INK, .16 + l * 2, [[x, y], [x, max(o.y1, o.y2) + .62]]); line(CREAM, .16, [[x, y], [x, max(o.y1, o.y2) + .62]]); }
      for (const [c, w] of [[INK, .26 + l * 2], ['#ff5fc0', .26]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(o.x1, o.y1); g.quadraticCurveTo(mx, my, o.x2, o.y2); g.stroke(); }
    } else if (o.look === 'wedge') {
      const X = o.x1; g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = l * 1.6; g.beginPath(); g.moveTo(X, o.y1 - .1); g.lineTo(o.x2, o.y2); g.lineTo(X, o.y2 + .45); g.closePath(); g.fill(); g.stroke();
    } else {
      const p = [[o.x1, o.y1 + oy], [o.x2, o.y2 + oy]], goal = o.look === 'goal';
      line(INK, o.r * 2 + l * 2, p); line(goal ? WHITE : '#e0a45f', o.r * 2, p);
      if (goal) { g.lineCap = 'butt'; g.setLineDash([.38, .38]); line(b, o.r * 2, p); g.setLineDash([]); g.lineCap = 'round'; }
      else { line('#f4c88a', .07, [[p[0][0], p[0][1] - .07], [p[1][0], p[1][1] - .07]]); g.fillStyle = INK; for (const q of [.12, .5, .92]) { g.beginPath(); g.arc(p[0][0] + (p[1][0] - p[0][0]) * q, p[0][1] + (p[1][1] - p[0][1]) * q + .03, .05, 0, TAU); g.fill(); } }
    }
  }
  dots(g, INK, pins, .22 + l); dots(g, CREAM, pins); dots(g, '#e8b06a', pins, .11, 1, .4, .5);
  g.restore();
}

/** Startboxen, zugleich Siegertreppe der vorigen Runde. open = Sekunden seit dem Öffnen (negativ: zu) */
function boxes(g, y, open, l, places) {
  g.save(); g.translate(0, y); g.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const q = open > 0 ? min(1.62, open * open * 22) - (open > .27 ? exp(-5 * (open - .27)) * abs(sin((open - .27) * 11)) * .5 : 0) : 0, x = i * SW + .1, n = SW - .2, e = [x + cos(q) * n, .1 + sin(q) * n];
    for (const [c, w] of [[INK, .2 + l * 2], [TEAM[i].c, .2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, .1); g.lineTo(...e); g.stroke(); }
  }
  for (let i = 0; i <= N; i++) { g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = l * 1.4; g.beginPath(); g.roundRect(i * SW - .08, -.62, .16, .86, .06); g.fill(); g.stroke(); }
  g.textAlign = 'center';
  if (places) places.forEach(([i, p, s]) => { if (s > .01) { g.save(); g.translate(slot(i), .85); g.scale(s, s); label(g, p + 1 + '.', 0, 0, p ? .62 : .9, p ? WHITE : GOLD); g.restore(); } });
  g.restore();
}

/** Aufteilung: hoch und Kachel = ein Schacht mit Rangleiste oben, breit = Schacht in Spalten gefaltet, Rangliste links */
function feld(w, h) {
  const wide = w / h > 1.35, side = wide && h >= 90 ? h * .66 : 0, strip = wide ? 0 : min(h * .17, w / N * 1.12), nP = side ? max(1, round((w - side) / (h * .95))) : 1;
  const pw = (w - side) / nP, ph = h - strip, sc = min(pw / (W + .5), ph / 5.6), vh = ph / sc, l = clamp(1.1 / sc, .055, .12);
  return { wide, side, strip, nP, pw, ph, sc, vh, l };
}
function mauern(g, b, pw, sc, y0, y1, vh, l) {
  const m = max(.25, (pw / sc - W) / 2) + .1;
  for (const e of [0, 1]) { const X = e ? W : -m; g.fillStyle = CREAM; g.fillRect(X, y0, m, vh); g.fillStyle = b; g.beginPath(); for (let y = floor(y0 / 2) * 2; y < y1; y += 2) g.rect(X, y, m, 1); g.fill(); g.fillStyle = INK; g.fillRect(e ? W : -l * 1.4, y0, l * 1.4, vh); }
}
/** Funken und Spritzer */
function funken(g, recent, T, lay, y0, y1) {
  for (const e of recent) {
    const d = T - e.T, n = e.splash ? 9 : 5; if (d > .6 || e.s < 3.2 || e.y < y0 - 1 || e.y > y1 + 1) continue;
    const bits = [];
    for (let i = 0; i < n; i++) { const q = (i / (n - 1) - .5) * 2.4, v = (e.splash ? 4 : 2.4) * (.6 + .6 * hash(i, e.T)), cx = e.nx * cos(q) - e.ny * sin(q), cy = e.nx * sin(q) + e.ny * cos(q); bits.push([e.x + cx * v * d, e.y + cy * v * d + 5 * d * d]); }
    dots(g, e.splash ? '#d6f6ff' : e.o !== null && lay.objs[e.o]?.kick ? GOLD : CREAM, bits, .001 + .11 * max(0, 1 - d / .6));
  }
}
/** Ein Korken an seiner Lage p, mit Fahrtstrichen und Stauchen; z = Vergrößerung */
function kappe(g, st, i, p, T, t, sc, l, z = 1) {
  const v = sqrt(p.vx * p.vx + p.vy * p.vy);
  if (v > 5.5 && p.d < 0) { g.globalAlpha = min(.55, (v - 5.5) * .25); g.strokeStyle = TEAM[i].c; g.lineWidth = .1; g.beginPath(); for (const o of [-.28, 0, .28]) { const nx = -p.vy / v * o, ny = p.vx / v * o; g.moveTo(p.x + nx - p.vx / v * .7, p.y + ny - p.vy / v * .7); g.lineTo(p.x + nx - p.vx / v * (1 + v * .06), p.y + ny - p.vy / v * (1 + v * .06)); } g.stroke(); g.globalAlpha = 1; }
  g.save(); g.translate(p.x, p.y);
  if (z !== 1) g.scale(z, z);
  let sq = 0, na = PI / 2; if (p.land > 0) sq = exp(-5 * p.land) * cos(p.land * 14) * .25; else if (p.hit) { const d = T - p.hit.T; sq = exp(-8 * d) * cos(d * 24) * min(.26, p.hit.s * .04); na = Math.atan2(p.hit.ny, p.hit.nx); }
  if (abs(sq) > .01) { g.rotate(na); g.scale(1 - sq, 1 + sq * .8); g.rotate(-na); }
  const bl = (t * .37 + hash(i, 2)) % 1;
  korken(g, st, i, { px: sc * z, a: p.a, lean: clamp(p.vx * .05, -.35, .35), lx: clamp(p.vx / 4, -1, 1), ly: clamp(p.vy / 4, -.6, 1), blink: bl > .95 ? sin((bl - .95) * 20 * PI) : 0, mouth: clamp((p.vy - 3) / 4), t, l });
  g.restore();
}
/** Konfetti zum Sieg, cf = Sekunden seit dem Zieleinlauf */
function konfetti(g, cf, sieger, LF, y0, y1) {
  if (cf > 0 && cf < 5) for (let c = 0; c < N; c++) { g.fillStyle = TEAM[c].c; g.beginPath(); for (let i = 0; i < 90; i++) {
    if ((i % 7 < 3 ? sieger : i % N) !== c) continue;
    const s = i % 2 ? 1 : -1, d = cf - hash(i, 1) * .5; if (d <= 0) continue;
    const vx = s * (1 + 5 * hash(i, 2)), vy = -3 - 7 * hash(i, 3), q = (1 - exp(-1.8 * d)) / 1.8, x = (s > 0 ? .2 : W - .2) + vx * q, y = LF + .4 + vy * q + 1.5 * d * d / (1 + .3 * d), z = min(1, (5 - cf) * 2);
    if (y < y0 - .3 || y > y1 + .3) continue;
    const A = d * (2 + 3 * hash(i, 4)) + i, ux = cos(A) * .13 * z, uy = sin(A) * .13 * z, f = .7 * (.35 + .65 * abs(cos(d * 5 + i))), X = x + sin(d * 4 + i) * .15;
    g.moveTo(X + ux - uy * f, y + uy + ux * f); g.lineTo(X + ux + uy * f, y + uy - ux * f); g.lineTo(X - ux + uy * f, y - uy - ux * f); g.lineTo(X - ux - uy * f, y - uy + ux * f); g.closePath();
  } g.fill(); }
}
function gesichtchen(g, st, i, x, y, r, up, t) { g.save(); g.translate(x, y); const s = r * 2 * (1 + up * .3); g.scale(s, s); korken(g, st, i, { flat: 1, px: r * 2, l: clamp(.55 / r, .05, .1), t, mouth: up }); g.restore(); }
/** Rangliste (breit links) bzw. Rangleiste (oben); du = Platz des eigenen Korkens beim Mitspielen */
function rangliste(g, st, { strip, side }, w, h, list, t, du) {
  const c = strip ? w / N : h / N; g.fillStyle = CREAM; g.fillRect(0, 0, side || w, strip || h); g.fillStyle = GOLD; g.fillRect(0, 0, side || c, strip || c);
  const name = (i) => (i === du ? 'DU' : TEAM[i].name);
  if (du !== undefined) for (const { i, p } of list) if (i === du) { g.fillStyle = '#ff4136'; if (strip) g.fillRect(c * p, 0, c, strip); else g.fillRect(0, c * p, side, c); }
  g.textAlign = 'left'; g.fillStyle = INK;
  if (strip) {
    g.fillRect(0, strip - max(1.5, strip * .06), w, max(1.5, strip * .06)); g.textBaseline = 'top'; g.font = font(strip * .34); for (let p = 0; p < N; p++) g.fillText(p + 1, c * p + c * .06, strip * .05);
    for (const { i, p, up } of list) gesichtchen(g, st, i, c * (p + .54), strip * .53, min(c * .31, strip * .33), up, t);
  } else {
    g.textBaseline = 'middle'; g.font = font(c * .55); for (let p = 0; p < N; p++) g.fillText(p + 1, side * .05, c * (p + .54));
    g.globalAlpha = .15; for (let p = 1; p < N; p++) g.fillRect(0, c * p, side, max(1, c * .03)); g.globalAlpha = 1; g.font = font(min(c * .42, side * .096));
    for (const { i, p, up } of list) { gesichtchen(g, st, i, side * .3, c * (p + .52), c * .3, up, t); if (p > .75 && abs(p - round(p)) > .04) { g.strokeStyle = CREAM; g.lineWidth = c * .16; g.strokeText(name(i), side * .47, c * (p + .54)); } g.fillStyle = INK; g.fillText(name(i), side * .47, c * (p + .54)); }
    g.fillRect(side - max(1.5, h * .008), 0, max(3, h * .016), h);
  }
  // Unter die ersten drei: Strich dahinter
  if (du !== undefined) { g.fillStyle = INK; if (strip) g.fillRect(c * 3 - strip * .05, 0, strip * .1, strip); else g.fillRect(0, c * 3 - c * .06, side, c * .12); }
}

function rennen(g, w, h, t, [a, b], st, item) {
  const lv = spiel.mitspielen(t, item); if (lv) return mitbild(g, w, h, t, a, b, st, lv);
  const kf = floor(t / ROUND), k = ((kf % ROUNDS) + ROUNDS) % ROUNDS, u = t - kf * ROUND;
  const now = game(st, k, true), prev = game(st, k - 1), next = u > 4 ? game(st, k + 1, false) : game(st, k + 1);
  if (st.k !== k) { st.k = k; const keep = [prev, now, next]; for (const [i, r] of st.rounds) if (!keep.includes(r)) st.rounds.delete(i); }
  const { sim, lay } = now, { S, recs, dt, xs, ys, as, fin, order, rank, rows } = sim, L = lay.L, LF = lay.LF;
  // Bildschirmzeit -> Aufzeichnung
  let r0 = 0, r1 = recs - 1; while (r1 - r0 > 1) { const m = (r0 + r1) >> 1; if (S[m] <= u) r0 = m; else r1 = m; }
  const over = u - S[recs - 1], rf = over > 0 ? recs - 1 + over / dt : r0 + (u - S[r0]) / (S[r0 + 1] - S[r0]), T = rf * dt;
  const track = (A, n, i, r = rf) => { r = clamp(r, 0, A.length / n - 1.001); const q = floor(r), f = r - q; return A[q * n + i] * (1 - f) + A[(q + 1) * n + i] * f; };

  // Lage aller Korken
  const P = TEAM.map((_, i) => {
    const d = u - fin[i];
    if (d <= 0) { const x = track(xs, N, i), y = track(ys, N, i), q = max(0, rf - 1.5), n = max(.2, rf - q); return { x, y, a: track(as, N, i), vx: (x - track(xs, N, i, q)) / n / dt, vy: (y - track(ys, N, i, q)) / n / dt, d }; }
    // Nach der Ziellinie im Bogen in die eigene Startbox
    const rr = sim.end[i], x0 = xs[rr * N + i], y0 = LF, D = 1.15, q = min(1, d / D), q2 = q * q, q3 = q2 * q;
    const vx = clamp((xs[rr * N + i] - xs[(rr - 3) * N + i]) / (S[rr] - S[rr - 3]), -4, 4), vy = clamp((ys[(rr - 1) * N + i] - ys[(rr - 4) * N + i]) / (S[rr - 1] - S[rr - 4]), 0, 6);
    const herm = (p0, m0, p1, m1) => (2 * q3 - 3 * q2 + 1) * p0 + (q3 - 2 * q2 + q) * D * m0 + (3 * q2 - 2 * q3) * p1 + (q3 - q2) * D * m1;
    const e = d - D, hop = e > 0 ? .7 * exp(-3.4 * e) * abs(sin(e * 7)) : 0, win = order[0] === i && e > 1 ? .55 * max(0, sin((e - 1) * 6)) * ease((ROUND - 3.2 - u) * 2) : 0, cd = u - (ROUND - 3) - i * .07;
    const ola = cd > 0 && e > 1 ? (.2 + .1 * floor(cd)) * max(0, sin(PI * min(1, (cd % 1) * 2.4))) : 0; // Welle bei jedem Zählen
    const A0 = as[rr * N + i], turns = round(A0 / TAU) * TAU;
    return { x: herm(x0, vx, slot(i), 0), y: herm(y0, vy, L - R, 5) - hop - win - ola, a: A0 + (turns - A0) * ease(q), vx: 0, vy: q < 1 ? 3 : 0, d, land: e };
  });
  // Stauchen aus dem letzten Aufprall
  let e1 = 0, eh = sim.events.length; while (e1 < eh) { const m = (e1 + eh) >> 1; if (sim.events[m].T <= T) e1 = m + 1; else eh = m; }
  const recent = []; for (let i = e1 - 1; i >= 0 && T - sim.events[i].T < .7; i--) { const e = sim.events[i]; recent.push(e); if (!P[e.i].hit) P[e.i].hit = e; }

  // Kamera
  let focus = track(sim.cam, 1, 0) * ease(u / 1.6); focus += (L - focus) * ease((u - LAST + .4) / 1.8);

  const F = feld(w, h), { wide, side, strip, nP, pw, ph, sc, vh, l } = F;
  const top = focus - (nP > 1 ? floor(nP / 2) + .5 : .5) * vh - (wide ? .3 : 0) + (nP === 1 ? .35 : 0);
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';

  const swap = clamp((u - (ROUND - 1.1)) / .5), places = order.map((i, p) => [i, p, u > fin[i] + 1.1 ? pop(u - fin[i] - 1.1) * (1 - ease(swap * 1.4)) : 0]);
  for (let n = 0; n < nP; n++) {
    const x0 = side + n * pw, y0 = top + n * vh, y1 = y0 + vh;
    g.save(); g.beginPath(); g.rect(x0, strip, pw, ph); g.clip(); g.translate(x0 + pw / 2 - W * sc / 2, strip - y0 * sc); g.scale(sc, sc);
    const V = { a, b, l, y0, y1, T, u, t };
    if (y0 < 1) course(g, prev.lay, null, V, -prev.lay.L);
    course(g, lay, sim, V, 0);
    if (y1 > L - 1) course(g, next.lay, null, V, L);
    mauern(g, b, pw, sc, y0, y1, vh, l);
    if (y0 < 2) boxes(g, 0, u, l); if (y1 > L - 1) boxes(g, L, -1, l, places);

    funken(g, recent, T, lay, y0, y1);
    // Korken
    P.forEach((p, i) => { if (p.y >= y0 - 1.3 && p.y <= y1 + 1.3) kappe(g, st, i, p, T, t, sc, l); });
    // Kapitänsmütze springt zum neuen Führenden
    let hi = -1; while (hi + 1 < sim.hat.length && sim.hat[hi + 1][0] <= rf) hi++;
    if (hi >= 0 && u < ROUND - 2.6) {
      const [r, i] = sim.hat[hi], q = ease((rf - r) * dt / .45), to = P[i], from = hi ? P[sim.hat[hi - 1][1]] : { x: to.x, y: to.y - 9 }, bye = max(0, u - (ROUND - 3.6));
      g.save(); g.translate(from.x + (to.x - from.x) * q, from.y + (to.y - from.y) * q - .34 - sin(PI * q) * 1.1 - bye * bye * 14); g.rotate(sin(PI * q) * .8 + clamp(to.vx * .05, -.3, .3) * q); g.scale(1.25, 1.25); muetze(g, l); g.restore();
    }
    konfetti(g, u - sim.first, order[0], LF, y0, y1);
    g.restore();
    if (n) { g.fillStyle = INK; g.fillRect(x0 - max(1, pw * .012), 0, max(2, pw * .024), h); }
  }

  // Rangliste: Plätze gleiten beim Überholen
  const rk = (i, r = rf) => { const v = track(rank, N, i, min(r, rows - 2)); return v + (i - v) * ease(swap); };
  const list = TEAM.map((_, i) => ({ i, p: rk(i), up: clamp((rk(i, rf - 6) - rk(i, rf + 6)) * 1.6) })).sort((p, q) => p.up - q.up || q.p - p.p);
  const left = max(0, Math.ceil(LF - track(sim.far, 1, 0))), cnt = left + ' m';
  // Solange niemand überholt, reicht das fertige Bild der Leiste
  const calm = list.every(({ i, p, up }) => up < .01 && abs(p - round(p)) < .01), key = [strip, side, w, h, calm && list.map(({ i, p }) => i + '' + round(p)).sort()].join();
  const tafel = (g) => rangliste(g, st, F, w, h, list, t);
  if (strip || side) {
    if (!calm) tafel(g);
    else {
      if (st.key !== key) { st.key = key; const c = (st.tafel ||= document.createElement('canvas')); c.width = Math.ceil(side || w); c.height = Math.ceil(strip || h); const q = c.getContext('2d'); q.lineJoin = q.lineCap = 'round'; tafel(q); }
      g.drawImage(st.tafel, 0, 0);
    }
  }
  // Restmeter, Sieger, Countdown
  const fs = max(9, min(pw, h) * .1), mid = side + (nP > 1 ? floor(nP / 2) + .5 : .5) * pw;
  if (u < sim.first + .4) { g.textAlign = 'right'; g.globalAlpha = ease(u * 2) * ease((sim.first + .4 - u) * 3); label(g, cnt, w - max(fs * .55, sc * .5), strip + fs * .85, fs); g.globalAlpha = 1; }
  const say = (txt, s, y, f, c) => { if (s <= .01) return; g.save(); g.translate(mid, y); g.scale(s, s); g.textAlign = 'center'; label(g, txt, 0, 0, f, c); g.restore(); };
  const wd = u - sim.first - .5, boxY = strip + (L - top - (nP > 1 ? floor(nP / 2) * vh : 0)) * sc;
  if (wd > 0 && u < ROUND - 3.2) { const n = TEAM[order[0]].name + ' gewinnt!'; const f = min(fs * 1.35, pw / n.length * 1.25), room = clamp((h - fs * .3 - boxY - sc * 1.35) / f); say(n, pop(wd) * ease((ROUND - 3.2 - u) * 4) * room, min(h - f * .65, boxY + sc * 2.1), f, GOLD); } // erst wenn unter der Treppe Platz ist
  for (const n of [3, 2, 1]) { const d = u - (ROUND - n); if (d >= 0 && d < 1) say(String(n), pop(d * 1.3) * ease((1 - d) * 6), min(h - fs, boxY + sc * 2.3), fs * 2, WHITE); }
  if (u < .9) say('Los!', ease(u * 12) * ease((.9 - u) * 5), min(h - fs, strip + (0 - top - (nP > 1 ? floor(nP / 2) * vh : 0)) * sc + sc * 2.3), fs * 1.8, GOLD);
  g.restore();
}

/* ---------- Mitspielen: dieselbe Physik live, ein Korken wird gelenkt. Top 3 = nächster, schnellerer Lauf ---------- */
const ICH = 1, PUNKTE = [100, 60, 30], TURBO = 10;
const TEMPO = .58, GEGNER = 1.18, SCHNELLER = .5; // Zeitraffer aller Korken; die anderen dazu je Lauf schneller
const WEITER = 2.3, VOR = [2, .3]; // Sekunden: Zieleinlauf bis neue Boxen, Wartezeit vor dem Start (erster Lauf / weitere)
const ARTEN = ['rampen', 'kreuze', 'tramp', 'faehre', 'bojen', 'wasser'];
/** Parcours von Lauf m: vorneweg immer Zapfen, dann fünf andere */
const strecke = (n, m) => { const k = n * 31 + m, rest = ARTEN.map((a, i) => [rnd(k + .25, i + 70), a]).sort((p, q) => p[0] - q[0]).map((p) => p[1]); return layout(k, ['zapfen', ...rest.slice(0, 5)]); };

/** Turbo-Plätze: alle paar Meter einer, nicht in Brettern oder Zapfen */
function turbos(lay) {
  const out = [];
  for (let y = 4.2, j = 0; y < lay.LF - 4; y += 5, j++) {
    let x = 0;
    for (let v = 0; v < 8; v++) {
      x = .9 + rnd(lay.k + v * .5, j + 90) * (W - 1.8); const q = out.length ? out[out.length - 1].x : slot(ICH); x = clamp(x, q - 3, q + 3);
      if (!lay.objs.some((o) => { if (o.k === 'rot' || o.k === 'ferry') return false; const dx = o.x2 - o.x1, dy = o.y2 - o.y1, l = dx * dx + dy * dy, s = l ? clamp(((x - o.x1) * dx + (y - o.y1) * dy) / l) : 0, ex = x - o.x1 - dx * s, ey = y - o.y1 - dy * s; return ex * ex + ey * ey < (o.r + .4) * (o.r + .4); })) break;
    }
    out.push({ x, y, t: -1 });
  }
  return out;
}

function lauf(r, m) {
  r.lauf = m; r.alt = r.lay || strecke(r.n, 0); r.lay = r.nach || strecke(r.n, m); r.nach = strecke(r.n, m + 1);
  r.bins = faecher(r.lay.objs); r.seas = r.lay.secs.filter((s) => s.n === 'wasser');
  r.C = kappen(r.lay.k); r.events = []; r.ph = physik(r.events); r.order = []; r.items = turbos(r.lay);
  r.T = -VOR[m > 1 ? 1 : 0]; r.i = 0; r.ziel = -1; r.platz = 0; r.turbo = 0; r.aktiv = 1; r.fest = 0;
}
export function neueRunde(n) {
  const r = { n, live: true, tau: 0, tot: 0, total: 0, best: 0, me: ICH, rang: TEAM.map((_, i) => i), cam: -R, sink: 0, lay: null, nach: null, hut: -1, hutT: 0, plus: null };
  lauf(r, 1); return r;
}
const gibt = (r, p, x, y) => { r.total += p; r.plus = { t: r.tau, p, x, y }; };
/** Platzfolge: erst die im Ziel, dann nach Tiefe */
const folge = (r) => [...r.order, ...[0, 1, 2, 3, 4, 5].filter((i) => !r.order.includes(i)).sort((p, q) => r.C[q].y - r.C[p].y || p - q)];

/** Nach dem Ziel im Bogen in die eigene Startbox, wie im Film */
function heim(r, i) {
  const c = r.C[i], L = r.lay.L, D = 1.1;
  if (!c.heim) { c.heim = { t: r.tau, x: c.x, y: c.y, vx: clamp(c.vx, -4, 4), vy: clamp(c.vy, -2, 6), a: c.a }; if (c.end < 0) c.end = max(0, r.T); }
  const s = c.heim, d = r.tau - s.t, q = min(1, d / D), q2 = q * q, q3 = q2 * q;
  const herm = (p0, m0, p1, m1) => (2 * q3 - 3 * q2 + 1) * p0 + (q3 - 2 * q2 + q) * D * m0 + (3 * q2 - 2 * q3) * p1 + (q3 - q2) * D * m1;
  const e = d - D, hop = e > 0 ? .7 * exp(-3.4 * e) * abs(sin(e * 7)) : 0, A = round(s.a / TAU) * TAU;
  c.x = herm(s.x, s.vx, slot(i), 0); c.y = herm(s.y, s.vy, L - R, 5) - hop; c.a = s.a + (A - s.a) * ease(q); c.vx = 0; c.vy = q < 1 ? 3 : 0; c.land = e;
}

/** Halber Rechenschritt (1/120 s) des Rennens */
function physikschritt(r, lenk) {
  const { C, lay } = r, T = r.T, th = theta(T), om = min(1, T), ich = C[ICH], m = r.lauf - 1;
  for (let i = 0; i < N; i++) {
    const c = C[i]; if (c.heim) continue;
    let gy, vmax;
    if (i === ICH) { // Ohne Anschubsen trödelt der eigene Korken, mit Turbo schießt er
      const tb = T < r.turbo; gy = 12.5 * (.3 + .76 * r.aktiv) * (tb ? 2 : 1); vmax = tb ? 13 : 9.5;
      c.vx += lenk * 12 * DT; c.vx *= 1 - .7 * DT; c.vx = clamp(c.vx, -7, 7); c.w += (c.vx / R - c.w) * .02;
    } else { // Die anderen werden je Lauf schneller; wer weit vorn liegt, wartet ein bisschen
      const vor = c.y - ich.y; gy = 12.5 * (.95 + .03 * ((i * 7 + r.lay.k) % 5 - 2)) * (1 + clamp(-vor * .07, -max(0, .15 - .12 * m), .5 + .1 * m)); vmax = 9.5;
    }
    fallen(T, th, c, i, gy, r.seas, r.events, vmax, DT * TEMPO * (i === ICH ? 1 : GEGNER + SCHNELLER * m));
    if (!(T < c.geist)) r.ph.hindernisse(T, th, om, c, i, r.bins[floor(c.y)]);
  }
  r.ph.gedraenge(T, C.map((c) => (c.heim ? { end: 0, late: 0 } : c)));
  for (let i = 0; i < N; i++) {
    const c = C[i]; if (c.heim) continue;
    r.ph.mauer(T, c, i);
    // Hängt jemand fest, bekommt er einen Schubs; hilft der nicht, rutscht er kurz durch alles durch
    if (c.y > c.best + .45) { c.best = c.y; c.since = c.late = T; c.n = 0; }
    else if (T - c.since > (i === ICH ? 1.4 : 1.2)) { c.since = T; c.n = (c.n || 0) + 1; c.vy = -4; c.vx = (c.x > W / 2 ? -1 : 1) * (rnd(r.i, i) < .75 ? 3 : -3); if (c.n > 1) { c.geist = T + 1.1; c.vy = 5; } }
    // Und wenn alles nichts hilft (hin und her ohne Fortschritt): senkrecht durch
    if (c.tief === undefined || c.y > c.tief + 2) { c.tief = c.y; c.seit = T; } else if (T - c.seit > 4.5) { c.seit = T; c.geist = T + 1.4; c.vy = 6; c.vx = 0; }
  }
  r.T += DT; r.i++;
}

/** Ein Rechenschritt von 1/60 s */
export function schritt(r, ein = {}) {
  r.tau += 1 / 60; const ich = r.C[ICH];
  const tipp = ein.richtung === 'links' ? -1 : ein.richtung === 'rechts' ? 1 : 0, halt = (ein.rechts ? 1 : 0) - (ein.links ? 1 : 0);
  if (!r.tot && r.ziel < 0) {
    if (tipp) ich.vx = tipp * max(3, ich.vx * tipp + 1.5); // kurzer Druck: deutlicher Ruck
    r.aktiv = tipp || halt ? 1 : max(0, r.aktiv - 1 / 150);
    if (r.T < 0) { // in der Startbox: man darf schon zappeln
      r.T += 1 / 60; r.aktiv = 1; ich.x = clamp(ich.x + (halt * 2 + ich.vx * .5) / 60, slot(ICH) - .14, slot(ICH) + .14); ich.vx *= .85;
      if (r.T >= 0) { r.T = 0; ich.vx *= .3; }
      return zeiger(r);
    }
  }
  if (r.T >= 0) { physikschritt(r, r.tot || r.ziel >= 0 ? 0 : halt); physikschritt(r, r.tot || r.ziel >= 0 ? 0 : halt); }
  const { LF } = r.lay;
  if (!r.tot && r.ziel < 0) {
    for (const it of r.items) if (it.t < 0 && abs(it.x - ich.x) < 1.15 && abs(it.y - ich.y) < 1) { it.t = r.tau; r.turbo = r.T + 1.2; ich.geist = r.T + .55; ich.vy = max(ich.vy, 0) + 5; gibt(r, TURBO, it.x, it.y); }
  }
  // Zieleinlauf: Gleichstand geht an die Spielenden
  if (!r.tot && r.ziel < 0 && ich.y >= LF - .3) { r.platz = r.order.length + 1; r.order.push(ICH); ich.end = r.T; r.ziel = r.tau; gibt(r, PUNKTE[r.platz - 1], ich.x, ich.y); }
  for (let i = 0; i < N; i++) { const c = r.C[i]; if (c.end < 0 && !c.heim && c.y >= LF && (i !== ICH || r.tot)) { c.end = r.T; r.order.push(i); } }
  if (!r.tot && r.ziel < 0 && (r.order.length >= 3 || r.T > 60)) { r.platz = folge(r).indexOf(ICH) + 1; r.tot = r.tau; r.reihe = folge(r); }
  // Danach ab in die Boxen; wer noch unterwegs ist, wird abgeholt
  if (r.tot || r.ziel >= 0) {
    const seit = r.tau - (r.tot || r.ziel);
    for (let i = 0; i < N; i++) { const c = r.C[i]; if (c.heim || c.y >= LF || seit > (r.tot ? .9 : .8)) heim(r, i); }
    if (!r.tot && seit >= WEITER) { const L = r.lay.L; lauf(r, r.lauf + 1); r.cam -= L; }
  }
  zeiger(r);
}
/** Kamera, gleitende Plätze und Mütze */
function zeiger(r) {
  const ich = r.C[ICH], fertig = r.tot || r.ziel >= 0, ziel = fertig ? r.lay.L - R : ich.y + clamp(ich.vy * .12, -.3, 1.2);
  r.cam += (ziel - r.cam) * (fertig ? .07 : .16); r.sink += ((fertig ? 1 : 0) - r.sink) * .07; // nach dem Ziel rutschen die Boxen tiefer, oben ist Platz für die Tafel if (!fertig) r.cam = clamp(r.cam, ich.y - 1.3, ich.y + 1.6);
  const o = r.tot ? r.reihe : folge(r);
  if (r.T < .5 && !r.tot) r.rang.forEach((v, i) => { r.rang[i] = v + (i - v) * .15; });
  else o.forEach((i, p) => { r.rang[i] += (p - r.rang[i]) * .2; });
  if (r.T > .9 && o[0] !== r.hut && r.tau - r.hutT > .7) { r.hut = o[0]; r.hutT = r.tau; }
  if (r.T < 0) r.hut = -1;
}

const spiel = spielbar({ name: 'rennen', tasten: 'lr', knopf: 'Nochmal', neu: neueRunde, schritt });

/** Ring um den eigenen Korken, darüber (mit zeig) der Pfeil „DU“ */
function duZeichen(g, p, t, l, zeig, turbo) {
  g.save(); g.translate(p.x, p.y);
  if (turbo) for (let k = 0; k < 3; k++) { const q = (t * 4 + k / 3) % 1; g.globalAlpha = 1 - q; g.strokeStyle = GOLD; g.lineWidth = .16; g.beginPath(); g.moveTo(-.55, -.7 - q * 1.4); g.lineTo(0, -.45 - q * 1.4); g.lineTo(.55, -.7 - q * 1.4); g.stroke(); g.globalAlpha = 1; }
  const rr = .86 + .04 * sin(t * 7);
  for (const [c, lw] of [[INK, .24 + l * 2], [WHITE, .24], [GOLD, .12]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke(); }
  if (zeig) {
    g.translate(0, -1.12 - .12 * abs(sin(t * 5)));
    g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = l * 2.2; g.beginPath(); g.moveTo(-.62, -.86); g.lineTo(.62, -.86); g.lineTo(.62, -.24); g.lineTo(.25, -.24); g.lineTo(0, .08); g.lineTo(-.25, -.24); g.lineTo(-.62, -.24); g.closePath(); g.stroke(); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(.58); g.fillStyle = INK; g.fillText('DU', 0, -.52);
  }
  g.restore();
}
function turboBild(g, it, t, l, i) {
  const q = 1 + .08 * sin(t * 6 + i);
  g.save(); g.translate(it.x, it.y + .08 * sin(t * 3 + i)); g.scale(q, q);
  g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = l * 1.8; g.beginPath(); g.arc(0, 0, .45, 0, TAU); g.fill(); g.stroke();
  g.strokeStyle = INK; g.lineWidth = .13; g.beginPath(); for (const y of [-.14, .12]) { g.moveTo(-.22, y - .08); g.lineTo(0, y + .12); g.lineTo(.22, y - .08); } g.stroke();
  g.restore();
}

function mitbild(g, w, h, t, a, b, st, r) {
  const F = feld(w, h), { side, strip, nP, pw, ph, sc, vh, l } = F, lay = r.lay, L = lay.L, T = max(0, r.T), ich = r.C[ICH];
  const seit = r.tot ? r.tau - r.tot : r.ziel >= 0 ? r.tau - r.ziel : -1, o = r.tot ? r.reihe : folge(r);
  const P = r.C.map((c, i) => {
    const jubel = r.tot && c.land > 1 && i === r.reihe[0] ? .55 * max(0, sin((c.land - 1) * 6)) : 0;
    return { x: c.x, y: c.y - jubel, a: c.a, vx: c.vx, vy: c.vy, d: c.heim ? 1 : -1, land: c.land };
  });
  const recent = []; for (let i = r.events.length - 1; i >= 0 && T - r.events[i].T < .7; i--) { const e = r.events[i]; recent.push(e); if (!P[e.i].hit) P[e.i].hit = e; }
  const top = r.cam - (floor(nP / 2) + .46 + .24 * r.sink) * vh;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';
  for (let n = 0; n < nP; n++) {
    const x0 = side + n * pw, y0 = top + n * vh, y1 = y0 + vh;
    g.save(); g.beginPath(); g.rect(x0, strip, pw, ph); g.clip(); g.translate(x0 + pw / 2 - W * sc / 2, strip - y0 * sc); g.scale(sc, sc);
    g.fillStyle = a; g.fillRect(0, y0, W, vh);
    const V = { a, b, l, y0, y1, T, u: 0, t };
    if (y0 < 1) course(g, r.alt, null, V, -r.alt.L);
    course(g, lay, true, V, 0);
    if (y1 > L - 1) course(g, r.nach, null, V, L);
    mauern(g, b, pw, sc, y0, y1, vh, l);
    if (y0 < 2) boxes(g, 0, r.T, l); if (y1 > L - 1) boxes(g, L, -1, l);
    r.items.forEach((it, i) => { if (it.y < y0 - 1 || it.y > y1 + 1) return; const d = r.tau - it.t; if (it.t < 0) turboBild(g, it, t, l, i); else if (d < .4) { g.globalAlpha = 1 - d / .4; g.strokeStyle = GOLD; g.lineWidth = .16; g.beginPath(); g.arc(it.x, it.y, .45 + d * 4, 0, TAU); g.stroke(); g.globalAlpha = 1; } });
    funken(g, recent, T, lay, y0, y1);
    P.forEach((p, i) => { if (i !== ICH && p.y >= y0 - 1.3 && p.y <= y1 + 1.3) kappe(g, st, i, p, T, t, sc, l); });
    kappe(g, st, ICH, P[ICH], T, t, sc, l, 1.22);
    duZeichen(g, P[ICH], t, l, seit < 0, r.T < r.turbo && seit < 0);
    if (r.hut >= 0 && (r.hut !== ICH || seit >= 0)) { const p = P[r.hut]; g.save(); g.translate(p.x, p.y - (r.hut === ICH ? .5 : .34)); g.scale(1.25, 1.25); muetze(g, l); g.restore(); }
    const pl = r.plus; if (pl && r.tau - pl.t < .8 && seit < 0) { const d = r.tau - pl.t; g.textAlign = 'center'; g.globalAlpha = ease((.8 - d) * 4); label(g, '+' + pl.p, pl.x + 1.2, pl.y - d * 1.5, .75); g.globalAlpha = 1; }
    if (r.order.length) { const erst = r.ziel >= 0 ? seit : r.tot ? seit + 1 : -1; if (r.platz === 1 || r.tot) konfetti(g, erst, o[0], lay.LF, y0, y1); }
    g.restore();
    if (n) { g.fillStyle = INK; g.fillRect(x0 - max(1, pw * .012), 0, max(2, pw * .024), h); }
  }
  if (strip || side) rangliste(g, st, F, w, h, TEAM.map((_, i) => ({ i, p: r.rang[i], up: 0 })).sort((p, q) => (p.i === ICH) - (q.i === ICH)), t, ICH);

  // Anzeigen
  const fs = max(9, min(pw, h) * .1), x0 = side + floor(nP / 2) * pw, mid = x0 + pw / 2;
  const say = (txt, y, f, c, s = 1) => { if (s <= .01) return; f = min(f, pw * .9 / (txt.length * .56)); g.save(); g.translate(mid, y); g.scale(s, s); g.textAlign = 'center'; label(g, txt, 0, 0, f, c); g.restore(); };
  const tafel = (y, hh, al = 1) => { g.globalAlpha = .78 * al; g.fillStyle = INK; g.beginPath(); g.roundRect(mid - min(pw * .47, fs * 5.6), y, min(pw * .94, fs * 11.2), hh, fs * .35); g.fill(); g.globalAlpha = al; };
  if (r.tot) {
    const s = pop(seit), y = strip + ph * .03, f = min(fs * 1.2, ph * .11);
    tafel(y, f * (r.hoch && seit > .6 ? 4.6 : 3.6), ease(seit * 4));
    say(`PLATZ ${r.platz}`, y + f * .8, f * 1.2, '#ff6a5c', s);
    say(`${r.total}`, y + f * 2.2, f * 1.7, GOLD, pop(seit - .25));
    say(r.lauf > 1 ? `Punkte · ${r.lauf} Läufe` : 'Punkte', y + f * 3.2, f * .55, WHITE, ease((seit - .25) * 4));
    if (r.hoch && seit > .6) say('REKORD!', y + f * 4.05, f * .85, WHITE, pop(seit - .6) * (1 + .06 * sin(t * 8)));
    g.globalAlpha = 1;
  } else {
    g.textAlign = 'left'; label(g, `Lauf ${r.lauf}`, x0 + fs * .5, strip + fs * .8, fs * .8, WHITE);
    g.textAlign = 'right'; label(g, `${r.total}`, x0 + pw - fs * .5, strip + fs * .85, fs * 1.15);
    if (r.ziel >= 0) {
      const f = min(fs * 1.2, ph * .11), y = strip + ph * .14;
      tafel(y, f * 2.9, ease(seit * 5));
      say(`PLATZ ${r.platz}!`, y + f * .9, f * 1.4, GOLD, pop(seit));
      say('Weiter – jetzt schneller!', y + f * 2.15, f * .8, WHITE, ease((seit - .3) * 4));
      g.globalAlpha = 1;
    } else {
      if (r.lauf === 1 && r.T < 1.2) { // kurze Anleitung unter den Boxen
        const f = min(fs, ph * .09, pw * .085), y = strip + ph * .65;
        tafel(y, f * 3.9, ease((1.2 - r.T) * 2));
        say('◀  ▶  lenken', y + f * .85, f * 1.3, GOLD);
        say('Gelbe Pfeile = Turbo', y + f * 2.15, f, WHITE);
        say('Top 3 kommt weiter!', y + f * 3.25, f, WHITE);
        g.globalAlpha = 1;
      }
      if (r.T >= 0 && r.T < .8) say('Los!', strip + ph * .2, fs * 1.8, GOLD, ease(r.T * 12) * ease((.8 - r.T) * 5));
    }
  }
  g.restore();
}

export default { rennen: { name: 'Kronkorken-Rennen', colors: ['#2a49d8', '#ff7a1a'], draw: rennen, spiel } };
