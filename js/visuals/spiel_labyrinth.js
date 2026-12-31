// Krabben-Labyrinth: eine hungrige Krabbe futtert Kronkorken im Hafenbecken, vier Möwen haben etwas dagegen.
// Jede Runde wird einmal aus hash() vorsimuliert (Gitter-KI) und danach nur noch abgespielt.
// Spielt jemand mit, steuert er die Krabbe; die Möwen rechnet dieselbe Art Gitter-KI Takt für Takt.
import { TAU, fill, mix, hash, rgb } from './kit.js';
import { spielbar, DT } from '../spiel.js';

const INK = '#0b0d1c', WHITE = '#ffffff', GOLD = '#ffd21f';
const { sin, cos, abs, min, max, floor, round, PI, exp } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, m) => a + (b - a) * m;
const TR = 3.6, BASE = 5000;      // Sekunden für die Welle zwischen zwei Becken, Punkte je Becken
const STEP = 8, POWER = 112;      // Takte je Feld für die Krabbe, Takte im Riesenmodus
const WORLDS = [[0, 0], [50, .02], [-40, -.17], [84, -.12], [-66, -.2]]; // Farbton und Helligkeit gegen die Grundfarbe
// Sonnenbrille, Schlafmütze, Katzenohren, Hektik
const GULL = [{ c: '#ff9a1f', v: 9 }, { c: '#a98bff', v: 12 }, { c: '#ff6fb5', v: 10 }, { c: '#b9ef3a', v: 8.5 }];

/* ---------- Becken und Vorsimulation ---------- */
function dims(w, h) {
  const q = w / h, hud = round(h * (q < .8 ? .085 : .13));
  let nc = 5, nr = 5;
  if (q < .8) nr = clamp(round((h - hud) / (w / 5)), 6, 13);
  else if (q > 1.25) { nr = 4; nc = clamp(2 * round((w * 4 / (h - hud) - 1) / 2) + 1, 7, 21); }
  return { nc, nr, hud, dur: clamp(round(30 + nc * nr * .65), 46, 68) };
}

function maze(k, nc, nr) {
  const n = nc * nr, cc = nc >> 1, rc = (nr - 1) >> 1, nest = rc * nc + cc, start = (nr - 1) * nc + cc, id = (c, r) => r * nc + c;
  const right = new Uint8Array(n), down = new Uint8Array(n);
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { right[id(c, r)] = c < nc - 1; down[id(c, r)] = r < nr - 1; }
  right[nest] = right[nest - 1] = down[nest] = down[nest - nc] = 0;
  const tun = [nr > 7 ? 1 + floor(hash(k, 1) * 2) : floor(hash(k, 1) * (nr - 1))];
  if (nr > 7) tun.push(nr - 3 - floor(hash(k, 2) * 2));
  for (const r of tun) right[id(nc - 1, r)] = 1;
  const nb = (i) => { const c = i % nc, o = []; if (right[i]) o.push([c === nc - 1 ? i - nc + 1 : i + 1, 1, 0]); const l = c ? i - 1 : i + nc - 1; if (right[l]) o.push([l, -1, 0]); if (down[i]) o.push([i + nc, 0, 1]); if (i >= nc && down[i - nc]) o.push([i - nc, 0, -1]); return o; };
  const whole = () => { const seen = new Uint8Array(n), q = [start]; seen[start] = 1; let m = 1; for (let i = 0; i < q.length; i++) for (const [j] of nb(q[i])) if (!seen[j]) { seen[j] = 1; m++; q.push(j); } return m === n - 1; };
  // Spiegelpaare in zufälliger Reihenfolge zumauern, solange keine Sackgasse entsteht
  const pairs = [];
  for (let r = 0; r < nr; r++) for (let c = 0; c <= cc; c++) {
    if (c < cc && right[id(c, r)]) pairs.push([right, id(c, r), id(nc - 2 - c, r)]);
    if (down[id(c, r)]) pairs.push([down, id(c, r), id(nc - 1 - c, r)]);
  }
  pairs.sort((p, q) => hash(p[1] + (p[0] === down ? 500 : 0), k + 3) - hash(q[1] + (q[0] === down ? 500 : 0), k + 3));
  const deg = (i) => nb(i).length;
  for (const [arr, i, j] of pairs) {
    arr[i] = arr[j] = 0; const o = arr === right ? 1 : nc;
    if (min(deg(i), deg(i + o), deg(j), deg(j + o)) < 2 || !whole() || (hash(i + (o > 1 ? 500 : 0), k + 9) < .12)) arr[i] = arr[j] = 1;
  }
  const adj = Array.from({ length: n }, (_, i) => (i === nest ? [] : nb(i)));
  const dist = Array.from({ length: n }, (_, s) => { const d = new Int16Array(n).fill(99), q = [s === nest ? s - nc : s]; d[q[0]] = 0; for (let i = 0; i < q.length; i++) for (const [j] of adj[q[i]]) if (d[j] > 98) { d[j] = d[q[i]] + 1; q.push(j); } if (s === nest) { for (let i = 0; i < n; i++) d[i]++; d[s] = 0; } return d; });
  // Kronkorken auf Feldern und dazwischen, Anker nahe den Ecken
  const pel = [], at = new Int16Array(n * 3).fill(-1); // Index: Feld, Kante rechts, Kante unten
  const anchors = nc * nr < 30 ? [id(0, 0), id(nc - 1, 0), id(0, nr - 1), id(nc - 1, nr - 1)].slice(k % 2 * 2, k % 2 * 2 + 2) : [id(0, nr > 5 ? 1 : 0), id(nc - 1, nr > 5 ? 1 : 0), id(0, nr > 5 ? nr - 2 : nr - 1), id(nc - 1, nr > 5 ? nr - 2 : nr - 1)];
  for (let i = 0; i < n; i++) if (i !== nest && i !== start) { at[i * 3] = pel.length; pel.push({ x: i % nc, y: floor(i / nc), big: anchors.includes(i) }); }
  for (let i = 0; i < n; i++) {
    if (right[i] && i % nc < nc - 1) { at[i * 3 + 1] = pel.length; pel.push({ x: i % nc + .5, y: floor(i / nc) }); }
    if (down[i]) { at[i * 3 + 2] = pel.length; pel.push({ x: i % nc, y: floor(i / nc) + .5 }); }
  }
  return { nc, nr, n, nest, start, right, down, tun, adj, dist, pel, at };
}

function find(segs, T) { let a = 0, b = segs.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (segs[m].t0 <= T) a = m; else b = m - 1; } return segs[a]; }
function place(segs, T) { const s = find(segs, T), f = clamp((T - s.t0) / (s.t1 - s.t0)); return { x: lerp(s.x0, s.x1, f), y: lerp(s.y0, s.y1, f), f, s }; }

/** Spielt eine Runde bis zum letzten Kronkorken. Zeit in Takten. */
function simulate(k, M, att) {
  let seed = floor(hash(k + 11, att + 5) * 1e6) + 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const { nc, nr, nest, start, adj, dist, at } = M, X = (i) => i % nc, Y = (i) => floor(i / nc);
  const eaten = new Float32Array(M.pel.length).fill(1e9), out = { eaten, crab: [], gulls: [], power: [], pops: [], pts: [], treats: [], falls: [], shield: [], boost: [], naps: [], N: 0, bites: 0 };
  const C = { n: start, from: start, to: start, t0: 0, t1: 2, dir: [0, 0], fly: false, half: -1 };
  let left = M.pel.length, shield = 0, power = -1, chain = 0, sum = 0, boost = -1, calm = 0, treat = null, spawned = 0;
  const total = left, margin = .35 + rnd() * .75;
  const pay = (t, v) => { sum += v; out.pts.push([t, sum]); };
  const seg = (list, o, dx, dy) => list.push({ t0: o.t0, t1: o.t1, x0: X(o.n), y0: Y(o.n), x1: X(o.n) + dx, y1: Y(o.n) + dy });
  seg(out.crab, C, 0, 0);
  const G = GULL.map((q, i) => {
    const n = i ? nest : nest - nc, t1 = i ? [0, 60, 22, 105][i] : 10, o = { i, n, from: n, to: n, t0: 0, t1, mode: 'n', segs: [], scared: [], eyes: [], dir: [0, 0] };
    seg(o.segs, o, 0, 0); out.gulls.push(o); return o;
  });
  const corner = [0, nc - 1, (nr - 1) * nc, nr * nc - 1];
  const pos = (o, T) => { const f = (T - o.t0) / (o.t1 - o.t0); return [X(o.n) + o.dir[0] * f, Y(o.n) + o.dir[1] * f]; };
  const eat = (key, T) => {
    const i = key < 0 ? -1 : at[key]; if (i < 0 || eaten[i] < 1e8) return;
    eaten[i] = T; left--; pay(T, M.pel[i].big ? 50 : 10);
    if (M.pel[i].big) {
      chain = 0; const last = out.power[out.power.length - 1];
      if (last && last[1] > T) last[1] = T + POWER; else out.power.push([T, T + POWER]);
      power = T + POWER;
      for (const o of G) if (o.mode !== 'eyes') { const l = o.scared[o.scared.length - 1]; if (o.mode === 'scared' && l) l[1] = power; else o.scared.push([T, power]); o.mode = 'scared'; }
    }
  };
  const key = (a, b) => { const q = abs(a - b); return q === 1 ? min(a, b) * 3 + 1 : q === nc ? min(a, b) * 3 + 2 : -1; };
  const has = (s) => { const i = s < 0 ? -1 : at[s]; return i >= 0 && eaten[i] > 1e8 ? (M.pel[i].big ? 2 : 1) : 0; };

  const think = (T) => {
    const foes = T < shield ? [] : G.filter((o) => o.mode === 'n' && !(o.n === nest && o.to === nest && o.t1 - T > 20));
    const v = T < boost ? 5 : STEP, d = new Int16Array(M.n).fill(-1), first = new Array(M.n), q = [C.n]; d[C.n] = 0;
    const threat = foes.filter((o) => dist[o.to][C.n] < 4).length; let best = null, cost = 1e9;
    const offer = (c, step) => { if (step[1] === C.dir[0] && step[2] === C.dir[1]) c -= .4; if (step[1] === -C.dir[0] && step[2] === -C.dir[1]) c += .7; if (c < cost) { cost = c; best = step; } };
    const safe = (m, dd, o) => ((o.t1 - T) + dist[o.to][m] * GULL[o.i].v) / v > dd + margin;
    for (let i = 0; i < q.length; i++) for (const e of adj[q[i]]) {
      const m = e[0]; if (d[m] >= 0) continue; const dd = d[q[i]] + 1;
      if (foes.some((o) => !safe(m, dd, o) || (dd === 1 && o.to === C.n && o.n === m))) continue;
      d[m] = dd; first[m] = q[i] === C.n ? e : first[q[i]]; q.push(m);
      if (has(key(q[i], m))) offer(dd - .6, first[m]);
      const p = has(m * 3); if (p) offer(dd + (p > 1 ? (power > T ? 9 : threat ? -5 : 3) : 0), first[m]);
      if (treat && treat.n === m && treat.t1 - T > dd * v) offer(dd - 7, first[m]);
      if (power > T) for (const o of G) if (o.mode === 'scared' && o.to === m && o.n !== nest && power - T > dd * v * 1.5) offer(dd - 6, first[m]);
    }
    if (best) return best;
    let far = -1; for (const e of adj[C.n]) { let f = 99; for (const o of foes) f = min(f, o.to === C.n && o.n === e[0] ? 0 : (o.t1 - T) / 9 + dist[o.to][e[0]]); f += rnd() * .5; if (f > far) { far = f; best = e; } }
    return best;
  };
  const steer = (o, T) => {
    if (o.mode === 'eyes') {
      if (o.n === nest) { o.mode = 'n'; o.eyes[o.eyes.length - 1][1] = T; return null; }
      if (o.n === nest - nc) return [nest, 0, 1];
      return adj[o.n].reduce((p, e) => (dist[nest - nc][e[0]] < dist[nest - nc][p[0]] ? e : p));
    }
    if (o.n === nest) return [nest - nc, 0, -1];
    let opts = adj[o.n].filter((e) => e[0] !== o.from || adj[o.n].length < 2); if (!opts.length) opts = adj[o.n];
    const pick = (f) => opts.reduce((p, e) => (f(e) < f(p) ? e : p));
    if (o.mode === 'scared') return pick((e) => -dist[C.to][e[0]] + (e[0] === C.n ? 5 : 0));
    if (T < calm || T % 260 < 62) return pick((e) => dist[corner[o.i]][e[0]]);
    let goal = C.to;
    if (o.i === 0) for (let j = 0; j < 3; j++) { const e = adj[goal].find((q) => q[1] === C.dir[0] && q[2] === C.dir[1]); if (e) goal = e[0]; }
    if (o.i === 1 && rnd() < .45 || o.i === 3 && rnd() < .3) return opts[floor(rnd() * opts.length)];
    if (o.i === 2 && dist[o.n][C.to] < 3 && rnd() < .5) return opts[floor(rnd() * opts.length)]; // pirscht, verspielt sich
    return pick((e) => dist[goal][e[0]] + (e[0] === goal ? -.5 : 0));
  };

  let T = 0;
  const limit = 900 + total * 6;
  for (; T < limit + 1500; T++) {
    if (power <= T && power > 0) { power = -1; for (const o of G) if (o.mode === 'scared') o.mode = 'n'; }
    if (treat && treat.t1 <= T) treat = null;
    if (T > limit) { calm = T + 9; shield = T + 9; } // Notbremse: Runde endet sicher
    if (!C.fly && C.half >= 0 && T >= C.half) { C.half = -1; eat(key(C.n, C.to), T); if (!left) break; }
    if (T >= C.t1) {
      C.fly = false; C.from = C.n; C.n = C.to; eat(C.n * 3, T);
      if (treat && treat.n === C.n) { treat.t1 = T; treat.got = true; out.bites++; pay(T, 300); out.pops.push([T, X(C.n), Y(C.n), '300', '#7dffb0']); if (treat.kind === 2) { boost = T + 50; out.boost.push([T, boost]); } treat = null; }
      if (!left) break;
      const e = think(T); C.dir = [e[1], e[2]]; C.to = e[0]; C.t0 = T; C.t1 = T + (T < boost ? 5 : STEP); C.half = (C.t0 + C.t1) / 2; seg(out.crab, C, e[1], e[2]);
    }
    if (!treat && spawned < 3 && left < total * [.78, .5, .24][spawned]) {
      const free = []; for (let i = 0; i < M.n; i++) if (i !== nest && dist[C.to][i] > 2 && dist[C.to][i] < 7) free.push(i);
      treat = { n: free[floor(rnd() * free.length)], t0: T, t1: T + 150, kind: (k + spawned) % 3 }; treat.x = X(treat.n); treat.y = Y(treat.n); out.treats.push(treat); spawned++;
    }
    for (const o of G) if (T >= o.t1) {
      const prev = o.n; o.n = o.to; o.from = prev; const e = steer(o, T); o.t0 = o.t1;
      const v = o.mode === 'eyes' ? 3.5 : o.mode === 'scared' ? 15 : GULL[o.i].v;
      if (!e) { o.t1 = T + 14; o.to = o.n; o.dir = [0, 0]; seg(o.segs, o, 0, 0); continue; }
      if (o.i === 1 && o.mode === 'n' && o.n !== nest && o.dir[0] + o.dir[1] && rnd() < .1) { o.t1 = o.t0 + 34; o.to = o.n; o.dir = [0, 0]; o.segs.push({ t0: o.t0, t1: o.t1, x0: X(o.n), y0: Y(o.n), x1: X(o.n), y1: Y(o.n), nap: 1 }); continue; }
      o.dir = [e[1], e[2]]; o.to = e[0]; o.t1 = o.t0 + v; seg(o.segs, o, e[1], e[2]);
    }
    if (C.fly) continue;
    const [x, y] = pos(C, T);
    for (const o of G) {
      if (o.mode === 'eyes') continue;
      const [a, b] = pos(o, T); let dx = abs(((a % nc) + nc) % nc - ((x % nc) + nc) % nc); dx = min(dx, nc - dx);
      if (dx + abs(b - y) > .55) continue;
      if (o.mode === 'scared') {
        o.mode = 'eyes'; o.scared[o.scared.length - 1][1] = min(o.scared[o.scared.length - 1][1], T); o.eyes.push([T, 1e9, a, b]);
        const v = 100 * ++chain; pay(T, v); out.pops.push([T, a, b, String(v), '#ffffff']);
        const f = (T - o.t0) / (o.t1 - o.t0); // ab jetzt eilig weiter zum nächsten Feld
        const s = o.segs[o.segs.length - 1]; s.t1 = T; s.x1 = a; s.y1 = b; o.segs.push({ t0: T, t1: T + max(1, (1 - f) * 3.5), x0: a, y0: b, x1: X(o.n) + o.dir[0], y1: Y(o.n) + o.dir[1] }); o.t0 = T; o.t1 = T + max(1, (1 - f) * 3.5);
      } else if (T >= shield) {
        const s = out.crab[out.crab.length - 1]; s.t1 = max(T, s.t0 + .01); s.x1 = x; s.y1 = y;
        out.falls.push([T, x, y, o.i]); C.fly = true; C.n = C.to = start; C.t0 = T; C.t1 = T + 36; C.dir = [0, 0]; C.half = -1; shield = T + 80; calm = T + 70; boost = -1;
        out.shield.push([T + 30, T + 80]);
        out.crab.push({ t0: T, t1: T + 36, x0: ((x + .5) % nc + nc) % nc - .5, y0: y, x1: X(start), y1: Y(start), fly: 1 }); break;
      }
    }
  }
  out.N = T; out.sum = sum; out.ghosts = G.reduce((s, o) => s + o.eyes.length, 0);
  return out;
}

/** Baut eine Runde in kleinen Schritten, damit kein Bild hängt. now = sofort fertig bauen */
function build(st, k, D, now) {
  let R = st.rounds.get(k);
  if (!R) { R = { k, M: maze(k, D.nc, D.nr), att: 0, score: 1e9 }; st.rounds.set(k, R); if (!now) return R; }
  const play = D.dur - TR, goal = clamp(R.M.pel.length * 7, play * 11.5, play * 19), want = hash(k, 21) < .62 ? 1 : 0;
  while (!R.done) {
    const S = simulate(k, R.M, R.att), v = abs(S.N / goal - 1) * 3 + abs(S.falls.length - want) * .7 + max(0, 3 - S.ghosts) * .4 + (S.bites ? 0 : .6) + (S.sum > BASE - 100 ? 2 : 0);
    if (v < R.score) { R.score = v; R.S = S; }
    if (++R.att >= 8 || R.score < .45) { R.done = true; R.tau = play / R.S.N; }
    if (!now) return R;
  }
  if (!R.layer) R.layer = paint(st, R, D);
  return R;
}

/* ---------- Gespielte Runde ---------- */
// Gleiche Takte wie im Film: 20 je Sekunde, die Krabbe braucht STEP Takte je Feld.
const TPS = 20, WELLE = 2.4, FLUG = 26, SCHUTZ = 56, ECKE = .32;
const WEG = { links: [-1, 0], rechts: [1, 0], hoch: [0, -1], runter: [0, 1] }, TASTEN = Object.keys(WEG);
const RAUS = [[50, 150, 270, 400], [30, 80, 140, 210]]; // wann die Möwen loswatscheln (erstes Becken, weitere)
let FORM = { nc: 9, nr: 4 };                            // Beckenform der Fläche, auf der gespielt wird
const form = (w, h) => { const D = dims(w, h); return { nc: min(D.nc, 13), nr: min(D.nr, 9) }; };

function becken(r, b) {
  const { nc, nr } = r.form, k = floor(hash(r.n, 1) * 200) * 5 + b, M = maze(k, nc, nr), raus = RAUS[min(b, 1)];
  const S = { eaten: new Float32Array(M.pel.length).fill(1e9), gulls: [], power: [], pops: [], pts: [], treats: [], falls: [], shield: [], boost: [], N: Infinity };
  const C = { krabbe: true, n: M.start, to: M.start, dir: [0, 0], p: 0, ox: 0, oy: 0, flug: null };
  S.crab = C;
  S.gulls = GULL.map((q, i) => { const n = i ? M.nest : M.nest - nc, o = { i, n, from: n, to: n, t0: 0, t1: raus[i], raus: raus[i], dir: [0, 0], mode: 'n', scared: [], eyes: [], nap: false }; o.segs = o; return o; });
  return { k, M, S, tau: 1 / TPS, left: M.pel.length, spawned: 0, chain: 0, power: -1, shield: 0, boost: -1, calm: 0, treat: null };
}

export function neueRunde(n, f = FORM) {
  const r = { n, form: f, tau: 0, tot: 0, total: 0, best: 0, T: 0, b: 0, leben: 3, want: '', steht: 0, welle: 0, next: null, R: null, seed: floor(hash(n, 2) * 1e6) + 1 };
  r.R = becken(r, 0); return r;
}
const rnd = (r) => (r.seed = (r.seed * 16807) % 2147483647) / 2147483647;
const gibt = (r, v) => { r.total += v; };
const wo = (M, o) => { const p = o.krabbe ? o.p : o.to === o.n ? 0 : clamp((o.at - o.t0) / (o.t1 - o.t0)); return [o.n % M.nc + o.dir[0] * p, floor(o.n / M.nc) + o.dir[1] * p]; };
const ab = (nc, a, b) => { let dx = abs(((a[0] % nc) + nc) % nc - ((b[0] % nc) + nc) % nc); dx = min(dx, nc - dx); return dx + abs(a[1] - b[1]); };
const nach = (M, n, d) => M.adj[n].find((e) => e[1] === d[0] && e[2] === d[1]);

function friss(r, key) {
  const Q = r.R, i = key < 0 ? -1 : Q.M.at[key], S = Q.S, T = r.T; if (i < 0 || S.eaten[i] < 1e8) return;
  S.eaten[i] = T; Q.left--; const o = Q.M.pel[i]; gibt(r, o.big ? 50 : 10);
  if (!o.big) return;
  Q.chain = 0; const dauer = POWER * max(.3, 1 - .2 * r.b - r.tau * .002), last = S.power[S.power.length - 1];
  if (last && last[1] > T) last[1] = T + dauer; else S.power.push([T, T + dauer]);
  Q.power = T + dauer;
  for (const g of S.gulls) if (g.mode !== 'eyes') { const l = g.scared[g.scared.length - 1]; if (g.mode === 'scared' && l) l[1] = Q.power; else g.scared.push([T, Q.power]); g.mode = 'scared'; }
}

/** Die Krabbe: gemerkte Richtung an der nächsten Kreuzung, Umkehren sofort */
function krabbe(r, dT) {
  const Q = r.R, M = Q.M, C = Q.S.crab, nc = M.nc, w = WEG[r.want];
  C.ox *= .78; C.oy *= .78;
  if (w && C.to !== C.n) {
    if (w[0] === -C.dir[0] && w[1] === -C.dir[1]) { [C.n, C.to] = [C.to, C.n]; C.dir = [w[0], w[1]]; C.p = 1 - C.p; }
    else if (C.p < ECKE && (w[0] !== C.dir[0] || w[1] !== C.dir[1])) { // gerade erst vorbei: trotzdem abbiegen
      const e = nach(M, C.n, w);
      if (e) { C.ox += (C.dir[0] - w[0]) * C.p; C.oy += (C.dir[1] - w[1]) * C.p; C.to = e[0]; C.dir = [w[0], w[1]]; }
    }
  }
  let weg = dT / (r.T < Q.boost ? 5 : STEP), lief = false;
  for (let i = 0; i < 3 && weg > 1e-9; i++) {
    if (C.to === C.n) {
      const e = (WEG[r.want] && nach(M, C.n, WEG[r.want])) || ((C.dir[0] || C.dir[1]) && nach(M, C.n, C.dir));
      if (!e) { C.dir = [0, 0]; C.p = 0; break; }
      C.to = e[0]; C.dir = [e[1], e[2]]; C.p = 0;
    }
    const s = min(weg, 1 - C.p); C.p += s; weg -= s; lief = true;
    const q = abs(C.n - C.to), kante = q === 1 ? min(C.n, C.to) * 3 + 1 : q === nc ? min(C.n, C.to) * 3 + 2 : -1;
    if (C.p >= .4 && C.p <= .9) friss(r, kante);
    if (C.p >= .7) { friss(r, kante); friss(r, C.to * 3); }
    if (C.p >= 1 - 1e-9) { C.n = C.to; C.p = 0; }
  }
  r.steht = lief ? 0 : r.steht + dT;
}

function lenke(r, o, T) {
  const Q = r.R, { adj, dist, nest, nc, nr } = Q.M, C = Q.S.crab, ziel = C.to;
  const beste = (l, f) => l.reduce((p, e) => (f(e) < f(p) ? e : p));
  if (o.mode === 'eyes') {
    if (o.n === nest) { o.mode = 'n'; o.eyes[o.eyes.length - 1][1] = T; return null; }
    if (o.n === nest - nc) return [nest, 0, 1];
    return beste(adj[o.n], (e) => dist[nest - nc][e[0]]);
  }
  if (o.n === nest) return [nest - nc, 0, -1];
  if (r.tot) return o.n === r.fest ? null : beste(adj[o.n], (e) => dist[r.fest][e[0]]);
  let opts = adj[o.n].filter((e) => e[0] !== o.from); if (!opts.length) opts = adj[o.n];
  if (o.mode === 'scared') return beste(opts, (e) => -dist[ziel][e[0]] + (e[0] === C.n ? 5 : 0));
  if (r.steht > 90) return beste(adj[o.n], (e) => dist[C.n][e[0]] + rnd(r) * .5); // Sitzende Krabbe: geradewegs hin
  const ecke = [0, nc - 1, (nr - 1) * nc, nr * nc - 1][o.i];
  if (T < Q.calm || T % 300 < 80 - min(60, r.tau * .6)) return beste(opts, (e) => dist[ecke][e[0]]);
  if (rnd(r) < max(.04, .34 - r.tau * .004 - r.b * .08)) return opts[floor(rnd(r) * opts.length)];
  let goal = ziel;
  if (o.i === 0) for (let j = 0; j < 3; j++) { const e = nach(Q.M, goal, C.dir); if (e) goal = e[0]; }
  if (o.i === 3 && dist[o.n][ziel] > 4 && rnd(r) < .4) return opts[floor(rnd(r) * opts.length)];
  return beste(opts, (e) => dist[goal][e[0]] + (e[0] === goal ? -.5 : 0));
}

function moewen(r) {
  const Q = r.R, M = Q.M, S = Q.S, T = r.T;
  // Takte je Feld: anfangs gemächlich, mit Becken und Zeit flotter, nach gut einer Minute deutlich
  const f = clamp(1.6 - .14 * r.b - .005 * r.tau - max(0, r.tau - 70) * .012, .55, 1.6);
  for (const o of S.gulls) {
    o.at = T; o.nap = !o.i && T < o.raus && !r.tot; // die erste döst noch: harmlos
    if (T < o.t1) continue;
    const prev = o.n; o.n = o.to; o.from = prev; const e = lenke(r, o, T); o.t0 = o.t1 > T - 1 ? o.t1 : T;
    if (!e) { o.t1 = T + (r.tot ? 4 : 14); o.to = o.n; o.dir = [0, 0]; continue; }
    if (o.i === 1 && o.mode === 'n' && !r.tot && r.steht < 90 && o.n !== M.nest && o.dir[0] + o.dir[1] && rnd(r) < .08) { o.t1 = o.t0 + 34; o.to = o.n; o.dir = [0, 0]; o.nap = true; o.schlaf = o.t1; continue; }
    const v = r.tot ? 4 : o.mode === 'eyes' ? 3.5 : o.mode === 'scared' ? 15 * max(.8, f) : GULL[o.i].v * f;
    o.dir = [e[1], e[2]]; o.to = e[0]; o.t1 = o.t0 + v;
  }
  for (const o of S.gulls) if (o.schlaf > T && o.to === o.n) o.nap = true;
}

function treffer(r) {
  const Q = r.R, M = Q.M, S = Q.S, C = S.crab, T = r.T, hier = wo(M, C);
  for (const o of S.gulls) {
    if (o.mode === 'eyes' || o.n === M.nest && o.to === M.nest || !o.i && T < o.raus && o.mode !== 'scared') continue;
    const dort = wo(M, o), d = ab(M.nc, hier, dort);
    if (o.mode === 'scared') {
      if (d > .8) continue;
      o.mode = 'eyes'; const s = o.scared[o.scared.length - 1]; s[1] = min(s[1], T); o.eyes.push([T, 1e9, dort[0], dort[1]]);
      const v = 100 * ++Q.chain; gibt(r, v); S.pops.push([T, dort[0], dort[1], String(v), '#ffffff']);
      // ab jetzt eilig weiter zum nächsten Feld
      if (o.to !== o.n) { const p = clamp((T - o.t0) / (o.t1 - o.t0)), rest = max(1, (1 - p) * 3.5); o.t1 = T + rest * 1; o.t0 = o.t1 - rest / max(.05, 1 - p); }
      o.nap = false; o.schlaf = 0;
    } else if (d < .42 && T >= Q.shield) {
      r.leben--; r.want = ''; Q.calm = T + 90; Q.boost = -1; Q.shield = T + FLUG + SCHUTZ; S.shield.push([T + FLUG, Q.shield]);
      S.falls.push([T, hier[0], hier[1], o.i]);
      let n = M.start;
      if (!r.leben) { r.tot = r.tau; const y = min(M.nr - 2, floor(M.nr * .55)); n = r.fest = y * M.nc + (M.nc >> 1); if (n === M.nest) n = r.fest = n + M.nc; for (const q of S.gulls) if (q.mode === 'scared') q.mode = 'n'; }
      C.flug = { t0: T, t1: T + FLUG, x0: ((hier[0] + .5) % M.nc + M.nc) % M.nc - .5, y0: hier[1], x1: n % M.nc, y1: floor(n / M.nc), fly: 1 };
      C.n = C.to = n; C.p = 0; C.dir = [0, 0]; C.ox = C.oy = 0; r.steht = 0;
      return;
    }
  }
}

export function schritt(r, ein = {}) {
  r.tau += DT;
  const dT = TPS * DT; r.T += dT;
  if (r.tot) { moewen(r); return; }
  if (ein.richtung) r.want = ein.richtung;
  else if (!ein[r.want]) r.want = TASTEN.find((k) => ein[k]) || r.want;
  if (r.welle) { // Welle: nächstes Becken
    if (r.tau - r.welle >= WELLE) { r.R = r.next; r.next = null; r.welle = 0; r.b++; r.T = 0; r.steht = 0; }
    return;
  }
  const Q = r.R, M = Q.M, S = Q.S, C = S.crab, T = r.T;
  if (Q.power > 0 && Q.power <= T) { Q.power = -1; for (const o of S.gulls) if (o.mode === 'scared') o.mode = 'n'; }
  if (Q.treat && Q.treat.t1 <= T) Q.treat = null;
  if (C.flug && T >= C.flug.t1) C.flug = null;
  if (!C.flug) krabbe(r, dT);
  const total = M.pel.length, t = Q.treat;
  if (t && !C.flug && ab(M.nc, wo(M, C), [t.x, t.y]) < .45) { t.t1 = T; t.got = true; gibt(r, 300); S.pops.push([T, t.x, t.y, '300', '#7dffb0']); if (t.kind === 2) { Q.boost = T + 70; S.boost.push([T, Q.boost]); } Q.treat = null; }
  if (!Q.treat && Q.spawned < 3 && Q.left < total * [.78, .5, .24][Q.spawned]) {
    const frei = []; for (let i = 0; i < M.n; i++) if (i !== M.nest && M.dist[C.to][i] > 2 && M.dist[C.to][i] < 7) frei.push(i);
    if (frei.length) { const n = frei[floor(rnd(r) * frei.length)]; Q.treat = { n, x: n % M.nc, y: floor(n / M.nc), t0: T, t1: T + 200, kind: (Q.k + Q.spawned) % 3 }; S.treats.push(Q.treat); }
    Q.spawned++;
  }
  if (!Q.left) { // Becken leer gefuttert
    r.welle = r.tau; r.want = ''; gibt(r, 1000); r.next = becken(r, r.b + 1);
    const [x, y] = wo(M, C); S.pops.push([T, x, y, '+1000', GOLD]);
    return;
  }
  moewen(r);
  if (!C.flug) treffer(r);
}

/** Lage einer Figur der gespielten Runde, in der Form, die der Film aus seinen Strecken holt */
function lage(r, o, T) {
  const M = r.R.M;
  if (o.krabbe) {
    const [x, y] = wo(M, o), w = WEG[r.want];
    if (o.flug && T < o.flug.t1) return { x: o.flug.x1, y: o.flug.y1, f: 0, s: o.flug, dx: 0, dy: 0 };
    const steht = o.to === o.n, d = steht && w && !r.tot ? w : o.dir;
    return { x: x + o.ox, y: y + o.oy, f: steht ? 0 : o.p, s: {}, dx: d[0], dy: d[1] };
  }
  let [x, y] = wo(M, o); const da = r.tot && o.n === r.fest && o.to === o.n;
  if (da) { x += [-.82, .82, -.58, .58][o.i]; y += [.08, .08, -.46, -.46][o.i]; }
  return { x, y, s: o, dx: da ? [1, -1, .5, -.5][o.i] : o.dir[0], dy: da ? (o.i > 1 ? 1 : 0) : o.dir[1] };
}

export const spiel = spielbar({ name: 'labyrinth', tasten: 'kreuz', knopf: 'Futtern', neu: neueRunde, schritt });

/* ---------- Zeichnen ---------- */
function hue(hex, off, dl = 0) {
  const [r, g, b] = rgb(hex).map((v) => v / 255), M = max(r, g, b), m = min(r, g, b), d = M - m, l = (M + m) / 2;
  const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4, s = !d ? 0 : d / (1 - abs(2 * l - 1));
  return `hsl(${round(h * 60 + off + 360) % 360},${round(s * 100)}%,${round(clamp(l + dl) * 100)}%)`;
}

const world = (a, k, dl = 0) => { const [o, l] = WORLDS[k % WORLDS.length]; return hue(a, o, l + dl); };

function paint(st, R, { nc, nr }) {
  const { w, h, W, lw, p, gx, gy } = st, M = R.M, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { alpha: false }), P = (i, j) => [gx(i - .5), gy(j - .5)], open = (a, i) => a[i];
  g.lineCap = g.lineJoin = 'round'; fill(g, w, h, world(st.a, R.k));
  const segs = [], ring = [];
  for (let r = 0; r < nr; r++) for (let q = 0; q < nc; q++) {
    const i = r * nc + q;
    if (q < nc - 1 && !open(M.right, i)) segs.push([q + 1, r, q + 1, r + 1]);
    if (r < nr - 1 && !open(M.down, i) && i + nc !== M.nest) segs.push([q, r + 1, q + 1, r + 1]);
    if (!q && !M.tun.includes(r)) ring.push([0, r, 0, r + 1], [nc, r, nc, r + 1]);
    if (!r) ring.push([q, 0, q + 1, 0], [q, nr, q + 1, nr]);
  }
  // zusammenhängende Mauerstücke: jedes bekommt ein Material
  const par = new Map(), root = (x) => { while (par.has(x) && par.get(x) !== x) x = par.get(x); return x; }, inner = (i, j) => i > 0 && j > 0 && i < nc && j < nr, name = (i, j) => i + ',' + j, deg = new Map();
  for (const [a, b, x, y] of segs) { const s = name(a, b), e = name(x, y); deg.set(s, (deg.get(s) || 0) + 1); deg.set(e, (deg.get(e) || 0) + 1); const A = inner(a, b) ? s : 's' + s + e, B = inner(x, y) ? e : 'e' + s + e; par.set(root(A), root(B)); }
  const groups = new Map(); for (const s of segs) { const n = root(inner(s[0], s[1]) ? name(s[0], s[1]) : 's' + name(s[0], s[1]) + name(s[2], s[3])); if (!groups.has(n)) groups.set(n, []); groups.get(n).push(s); }
  const list = [], cc = nc >> 1;
  for (const s of groups.values()) {
    const nestWall = s.some(([a, b, x, y]) => a === cc && x === cc && b === floor(M.nest / nc)); // Nestwand ist immer Holz
    const m = s.map(([a, b, x, y]) => abs((a + x) / 2 - nc / 2) * 10 + (b + y)).reduce((p, q) => p + q, 0) / s.length; // Spiegelbild = gleiches Material
    list.push({ s, kind: nestWall ? 1 : 1 + floor(hash(round(m * 9), R.k + 40) * 3), hue: floor(hash(round(m * 9), R.k + 50) * 3) });
  }
  list.push({ s: ring, kind: 0 }); // Kaimauer zuletzt, sie deckt die Anschlüsse ab
  const line = (s) => { g.beginPath(); for (const [a, b, x, y] of s) { g.moveTo(...P(a, b)); g.lineTo(...P(x, y)); } };
  const CAB = [['#ffd21f', '#c98a00'], ['#ff5fa8', '#b0246a'], ['#4ff0a0', '#128a58']];
  const look = (o) => (o.kind === 0 ? ['#ffe7bd', '#c58a4a', 1] : o.kind === 1 ? ['#f0ac5c', '#96592a', 1] : o.kind === 2 ? ['#eef2fb', '#8d99b8', 1] : [...CAB[o.hue], .62]);
  const dep = W * .42, stroke = (o, col, wd, dy) => { g.save(); g.translate(0, dy - dep * .5); line(o.s); g.strokeStyle = col; g.lineWidth = wd; g.stroke(); g.restore(); };
  for (const o of list) stroke(o, 'rgba(6,10,40,.28)', W * look(o)[2] + lw * 2, dep * 2.2);
  for (const o of list) { const f = look(o)[2]; stroke(o, INK, W * f + lw * 2, dep); stroke(o, INK, W * f + lw * 2, dep * .5); stroke(o, INK, W * f + lw * 2, 0); }
  for (const o of list) { const [, side, f] = look(o); stroke(o, side, W * f, dep); stroke(o, side, W * f, dep * .5); }
  for (const o of list) {
    const [top, side, f] = look(o); stroke(o, top, W * f, 0);
    g.save(); g.translate(0, -dep * .5);
    if (o.kind === 1) { g.lineCap = 'butt'; for (const e of o.s) { line([e]); const L = e[1] === e[3] ? st.px : st.py; g.setLineDash([lw * .9, L / 5 - lw * .9]); g.lineDashOffset = -L / 10; g.strokeStyle = side; g.lineWidth = W * .92; g.stroke(); } g.setLineDash([]); } // Planken
    if (o.kind === 2) { line(o.s); g.strokeStyle = '#ff4a3d'; g.lineCap = 'butt'; g.lineWidth = W * .34; g.setLineDash([st.p * .25, st.p * .25]); g.stroke(); g.setLineDash([]); } // rot-weiße Mole
    if (o.kind === 0) { line(o.s); g.strokeStyle = '#fff8e6'; g.lineWidth = W * .3; g.stroke(); }
    if (o.kind === 3) {
      g.save(); g.translate(0, -W * .1); line(o.s); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = W * .13; g.stroke(); g.restore();
      for (const [a, b, x, y] of o.s) for (const [i, j, u, v] of [[a, b, x, y], [x, y, a, b]]) if (inner(i, j) && deg.get(name(i, j)) === 1) { // Netzwerkstecker am Kabelende
        const [X, Y] = P(i, j); g.save(); g.translate(X, Y); g.rotate(Math.atan2(j - v, i - u)); g.fillStyle = '#f4f8ff'; g.strokeStyle = INK; g.lineWidth = lw; g.beginPath(); g.roundRect(-W * .75, -W * .55, W * 1.2, W * 1.1, W * .15); g.fill(); g.stroke();
        g.fillStyle = GOLD; for (let n = 0; n < 4; n++) g.fillRect(W * .05, W * (-.4 + n * .22), W * .36, W * .11); g.restore();
      }
    }
    g.restore();
  }
  // Boje, wo ringsum alles offen ist; Hafeneinfahrt rot und grün
  const buoy = (i, j, c1, s) => { const [X, Y] = P(i, j); g.lineWidth = lw; g.strokeStyle = INK; g.fillStyle = 'rgba(6,10,40,.28)'; g.beginPath(); g.ellipse(X, Y + W * .5 * s, W * .7 * s, W * .4 * s, 0, 0, TAU); g.fill(); g.fillStyle = c1; g.beginPath(); g.arc(X, Y - dep * .5, W * .62 * s, 0, TAU); g.fill(); g.stroke(); g.fillStyle = WHITE; g.beginPath(); g.arc(X, Y - dep * .5, W * .26 * s, 0, TAU); g.fill(); };
  for (let i = 1; i < nc; i++) for (let j = 1; j < nr; j++) if (!deg.get(name(i, j))) buoy(i, j, '#ff4a3d', 1);
  for (const r of M.tun) for (const j of [r, r + 1]) { buoy(0, j, '#ff3b3b', 1); buoy(nc, j, '#25d366', 1); }
  // Nest
  const nx = gx(cc), ny = gy(floor(M.nest / nc)); g.save(); g.translate(nx, ny + p * .1); g.lineWidth = max(1, p * .05);
  g.fillStyle = '#7a4a22'; g.strokeStyle = INK; g.beginPath(); g.ellipse(0, 0, p * .36, p * .25, 0, 0, TAU); g.fill(); g.stroke();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = p * .3; g.strokeStyle = i % 2 ? '#e0a050' : '#b8752e'; g.beginPath(); g.moveTo(cos(a) * r * 1.2, sin(a) * r * .8); g.lineTo(cos(a + .9) * r, sin(a + .9) * r * .66); g.stroke(); }
  g.restore();
  return c;
}

function capSprite(p, col, lite) {
  const s = Math.ceil(p * .36), c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.translate(s / 2, s / 2);
  g.beginPath(); for (let i = 0; i < 24; i++) { const r = s * (i % 2 ? .4 : .47), a = i / 24 * TAU; g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); g.fillStyle = INK; g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(0, 0, s * .35, 0, TAU); g.fill(); g.fillStyle = lite; g.beginPath(); g.arc(-s * .04, -s * .05, s * .19, 0, TAU); g.fill(); return c;
}

const shaper = (g) => (c, path) => { g.beginPath(); path(); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

/** Krabbe von vorn, Breite etwa 1. m = Maul 0..1, dx/dy = Blick, o = Zustände */
function crab(g, col, t, m, dx, dy, o) {
  const S = shaper(g), dark = mix(col, INK, .32), lite = mix(col, WHITE, .35), run = o.run ?? 1;
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK;
  const twice = (c, l0, l1, path) => { g.beginPath(); path(); g.strokeStyle = INK; g.lineWidth = l0; g.stroke(); g.strokeStyle = c; g.lineWidth = l1; g.stroke(); };
  twice(dark, .115, .055, () => { // Beine
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const a = sin(t * 17 + i * 2.1 + e) * .05 * run, x = e * (.27 + i * .05), y = .1 + i * .075; g.moveTo(e * .2, .08 + i * .04); g.lineTo(x + e * .06, y - .05 + a); g.lineTo(x + e * .1, y + .1 + a); }
  });
  const up = o.cheer || 0;
  const claw = (e) => [e * .43 + dx * .05, -.17 - up * .16 + sin(t * 8.5 + e) * .03 + dy * .06], snap = .16 + .5 * m;
  twice(col, .14, .07, () => { for (const e of [-1, 1]) { const [X, Y] = claw(e); g.moveTo(e * .27, .02); g.quadraticCurveTo(e * .45, .04, X, Y + .08); g.moveTo(e * .11, -.12); g.lineTo(e * .13, -.32); } }); // Arme und Augenstiele
  for (const e of [-1, 1]) { // Scheren
    const [X, Y] = claw(e);
    g.save(); g.translate(X, Y - .02); g.rotate(e * .25 + dx * .3); g.strokeStyle = INK; g.lineWidth = .045;
    S(col, () => { g.arc(0, 0, .145, -PI / 2 + snap, -PI / 2 - snap + TAU); g.lineTo(0, .02); }); g.restore();
  }
  g.strokeStyle = INK; g.lineWidth = .05;
  const big = m * .09; S(col, () => g.ellipse(0, .03, .345 - big * .2, .25 + big * .7, 0, 0, TAU));
  g.fillStyle = lite; g.beginPath(); g.ellipse(-.17, -.1 - big * .4, .07, .035, -.5, 0, TAU); g.fill();
  // Maul mit Zähnen und Zunge
  const mw = .235, mh = .035 + .2 * m, my = .05 + dy * .03, mx = dx * .06;
  g.lineWidth = .035; S('#5a0a24', () => { g.moveTo(mx - mw, my - mh * .55); g.quadraticCurveTo(mx, my - mh * .95, mx + mw, my - mh * .55); g.quadraticCurveTo(mx + mw * .9, my + mh * 1.15, mx, my + mh * 1.15); g.quadraticCurveTo(mx - mw * .9, my + mh * 1.15, mx - mw, my - mh * .55); });
  if (m > .12) {
    g.fillStyle = '#ff7f9f'; g.beginPath(); g.ellipse(mx, my + mh * .72, mw * .5, mh * .34, 0, 0, TAU); g.fill();
    g.fillStyle = WHITE; for (const e of [-.6, -.2, .2, .6]) { const q = my - mh * (.86 - abs(e) * .3); g.beginPath(); g.moveTo(mx + mw * (e - .17), q); g.lineTo(mx + mw * (e + .17), q); g.lineTo(mx + mw * e, q + .075 * clamp(m * 2)); g.fill(); }
  }
  for (const e of [-1, 1]) { // Stielaugen
    const X = e * .14, Y = -.37; g.strokeStyle = INK; g.lineWidth = .04; S(WHITE, () => g.arc(X, Y, .105, 0, TAU));
    if (o.dizzy) { g.lineWidth = .035; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(X - .05, Y - .05 * s); g.lineTo(X + .05, Y + .05 * s); } g.stroke(); } else disc(g, INK, X + dx * .045, Y + dy * .045 + (dx || dy ? 0 : .01), .055);
  }
}

/** Möwe von vorn im Kapuzenpulli, i = Charakter, pale 0..1 = Angst */
function gull(g, st, i, t, dx, dy, pale, nap) {
  const S = shaper(g), v = i === 3 ? 1.5 : i === 1 ? .6 : 1;
  const flap = nap ? .5 : pale > .3 ? sin(t * 21 + i) * .6 : sin(t * 8 * v + i) * .32;
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .045;
  for (const e of [-1, 1]) { g.save(); g.translate(e * .17, .06); g.rotate(e * (flap - .1)); S(WHITE, () => { g.moveTo(0, -.08); g.quadraticCurveTo(e * .22, -.15, e * .36, .02); g.quadraticCurveTo(e * .18, .15, 0, .12); }); g.fillStyle = INK; g.beginPath(); g.moveTo(e * .36, .02); g.lineTo(e * .24, -.07); g.lineTo(e * .22, .08); g.fill(); g.restore(); }
  // Rumpf und Kopf aus dem Zwischenspeicher: Blick in halben Schritten, Angst in Vierteln
  const qx = round(dx * 2) / 2, qy = round(dy * 2) / 2, qp = round(pale * 4) / 4, key = i + ',' + qx + ',' + qy + ',' + qp + (nap ? 'z' : ''), k = st.p * 1.15;
  let c = st.birds.get(key);
  if (!c) {
    if (st.birds.size > 150) st.birds.clear();
    c = document.createElement('canvas'); c.width = Math.ceil(k); c.height = Math.ceil(k * 1.15); const q = c.getContext('2d'); q.scale(k, k); q.translate(.5, .66); body(q, i, qx, qy, qp, nap); st.birds.set(key, c);
  }
  g.drawImage(c, -.5, -.66, c.width / k, c.height / k);
}
function body(g, i, dx, dy, pale, nap) {
  const S = shaper(g), c = mix(GULL[i].c, '#e4eeff', pale * .88), face = pale > .4;
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .045;
  for (const e of [-1, 1]) S('#ff8a1f', () => g.ellipse(e * .09, .38, .065, .035, 0, 0, TAU));
  S(c, () => { g.moveTo(-.17, .36); g.bezierCurveTo(-.27, .1, -.2, -.08, 0, -.08); g.bezierCurveTo(.2, -.08, .27, .1, .17, .36); });
  if (i === 2) { for (const e of [-1, 1]) { S(c, () => { g.moveTo(e * .21, -.24); g.lineTo(e * .23, -.54); g.lineTo(e * .03, -.4); }); g.fillStyle = pale > .5 ? WHITE : '#ffd6ea'; g.beginPath(); g.moveTo(e * .18, -.31); g.lineTo(e * .19, -.45); g.lineTo(e * .09, -.38); g.fill(); } }
  if (i === 3) S(c, () => { for (const [x, y] of [[-.2, -.3], [-.27, -.45], [-.13, -.41], [-.1, -.57], [0, -.43], [.11, -.57], [.13, -.41], [.27, -.44], [.2, -.3]]) g.lineTo(x, y); });
  S(WHITE, () => g.ellipse(0, -.2, .235, .225, 0, 0, TAU));
  const fx = dx * .05, fy = dy * .035 - .22;
  // Augen
  if (i === 0 && !face) {
    g.fillStyle = INK; g.beginPath(); g.roundRect(fx - .225, fy - .075, .2, .13, .04); g.roundRect(fx + .025, fy - .075, .2, .13, .04); g.rect(fx - .05, fy - .065, .1, .04); g.fill();
    g.fillStyle = '#6fe3ff'; for (const e of [-.18, .07]) { g.beginPath(); g.moveTo(fx + e, fy + .02); g.lineTo(fx + e + .05, fy - .045); g.lineTo(fx + e + .085, fy - .045); g.lineTo(fx + e + .035, fy + .02); g.fill(); }
  } else for (const e of [-1, 1]) {
    const r = i === 3 ? (e > 0 ? .1 : .078) : .083; g.lineWidth = .035; S(WHITE, () => g.arc(fx + e * .1, fy, r, 0, TAU));
    if (nap) { disc(g, '#cdbcff', fx + e * .1, fy, r - .015); g.beginPath(); g.moveTo(fx + e * .1 - r, fy + .01); g.lineTo(fx + e * .1 + r, fy + .01); g.stroke(); continue; }
    disc(g, INK, fx + e * .1 + dx * .03, fy + dy * .03, face ? .03 : .045);
    if (i === 1 && !face) { g.fillStyle = '#cdbcff'; g.beginPath(); g.arc(fx + e * .1, fy, r - .012, PI, TAU); g.fill(); g.beginPath(); g.moveTo(fx + e * .1 - r, fy); g.lineTo(fx + e * .1 + r, fy); g.stroke(); }
  }
  g.lineWidth = .035;
  if (face) { S('#ffb765', () => g.ellipse(fx, fy + .13, .06, .05, 0, 0, TAU)); g.fillStyle = '#5a0a24'; g.beginPath(); g.ellipse(fx, fy + .135, .03, .02, 0, 0, TAU); g.fill(); }
  else S('#ff9d2e', () => { g.moveTo(fx - .07, fy + .075); g.quadraticCurveTo(fx, fy + .04, fx + .07, fy + .075); g.lineTo(fx + dx * .06, fy + .19); });
  if (i === 1) { // Schlafmütze mit Bommel
    g.lineWidth = .04; S(mix('#4a6cff', '#e4eeff', pale * .7), () => { g.moveTo(-.2, -.34); g.quadraticCurveTo(-.08, -.62, .2, -.56); g.quadraticCurveTo(.34, -.5, .33, -.36); g.quadraticCurveTo(.25, -.44, .2, -.34); g.quadraticCurveTo(0, -.42, -.2, -.34); }); S(WHITE, () => g.arc(.33, -.33, .06, 0, TAU));
  }
}

const feather = (g, x, y, r, s, c) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = .14; g.beginPath(); g.moveTo(-.5, 0); g.quadraticCurveTo(0, -.42, .5, 0); g.quadraticCurveTo(0, .42, -.5, 0); g.stroke(); g.fill(); g.lineWidth = .07; g.beginPath(); g.moveTo(-.65, 0); g.lineTo(.25, 0); g.stroke(); g.restore(); };

function anchor(g, st, t) {
  const q = .5 + .5 * sin(t * 3.2);
  g.fillStyle = `rgba(255,240,130,${.3 + .15 * q})`; g.beginPath(); g.arc(0, 0, .44 + .05 * q, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,250,200,.55)'; g.beginPath(); g.arc(0, 0, .33, 0, TAU); g.fill();
  if (!st.anker) {
    const k = st.p, c = st.anker = document.createElement('canvas'); c.width = c.height = Math.ceil(k); const q = c.getContext('2d'); q.scale(k, k); q.translate(.5, .5); iron(q);
  }
  g.rotate(sin(t * 1.9) * .14); g.drawImage(st.anker, -.5, -.5, st.anker.width / st.p, st.anker.height / st.p);
}
function iron(g) {
  g.lineCap = g.lineJoin = 'round';
  for (const [c, l] of [[INK, .17], ['#ff9a00', .085]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(0, -.2, .065, 0, TAU); g.moveTo(0, -.12); g.lineTo(0, .24); g.moveTo(-.12, -.05); g.lineTo(.12, -.05); g.moveTo(-.24, .06); g.quadraticCurveTo(-.2, .25, 0, .25); g.quadraticCurveTo(.2, .25, .24, .06); g.stroke(); }
}

function treatShape(g, kind) {
  const S = shaper(g); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = .05;
  if (kind === 0) { // Fischbrötchen
    S('#8fb6d8', () => { g.moveTo(.2, 0); g.lineTo(.44, -.16); g.lineTo(.42, .14); }); S('#d98a3a', () => { g.moveTo(-.33, .05); g.lineTo(.33, .05); g.quadraticCurveTo(.3, .27, 0, .27); g.quadraticCurveTo(-.3, .27, -.33, .05); });
    S('#5fd35a', () => { g.moveTo(-.36, .06); for (let i = 0; i <= 6; i++) g.lineTo(-.36 + i * .12, i % 2 ? .13 : .04); g.lineTo(.34, -.02); g.lineTo(-.34, -.02); }); S('#b8d6ee', () => g.roundRect(-.38, -.07, .68, .09, .04));
    S('#f0a850', () => { g.moveTo(-.33, -.06); g.quadraticCurveTo(-.3, -.32, 0, -.32); g.quadraticCurveTo(.3, -.32, .33, -.06); }); for (const x of [-.14, 0, .13]) disc(g, '#fff0c8', x, -.2 + abs(x) * .3, .022);
  } else if (kind === 1) { S('#3a5cff', () => g.roundRect(-.28, -.28, .56, .56, .04)); S('#dfe6f5', () => g.rect(-.13, -.27, .26, .17)); g.fillStyle = INK; g.fillRect(.02, -.24, .06, .11); S(WHITE, () => g.rect(-.19, -.02, .38, .28)); g.fillStyle = '#ff4a3d'; g.fillRect(-.13, .05, .26, .045); g.fillRect(-.13, .14, .17, .045); } else { // Rakete
    S(GOLD, () => { g.moveTo(-.08, .22); g.lineTo(0, .42); g.lineTo(.08, .22); }); for (const e of [-1, 1]) S('#ff4a3d', () => { g.moveTo(e * .1, .02); g.lineTo(e * .25, .25); g.lineTo(e * .1, .22); });
    S(WHITE, () => { g.moveTo(-.13, .24); g.lineTo(-.13, -.12); g.quadraticCurveTo(-.1, -.32, 0, -.42); g.quadraticCurveTo(.1, -.32, .13, -.12); g.lineTo(.13, .24); }); S('#5fd8ff', () => g.arc(0, -.08, .065, 0, TAU));
  }
}

function draw(g, w, h, t, [a, b], st, item) {
  if (item?.mit) FORM = form(w, h);
  const lv = spiel.mitspielen(t, item);
  const F = lv ? { nc: lv.form.nc, nr: lv.form.nr, hud: dims(w, h).hud } : null;
  if (lv) st = st.spiel || (st.spiel = {});
  const id = w + 'x' + h + a + (F ? ',' + F.nc + ',' + F.nr : '');
  if (st.id !== id) {
    const D = F || dims(w, h), wid = min(w / D.nc, (h - D.hud) / D.nr), W = wid * .24, lw = max(1, wid * .035), ox = W / 2 + lw, oy = W / 2 + lw;
    const px = (w - 2 * ox) / D.nc, py = (h - D.hud - 2 * oy - W * .3) / D.nr, p = min(px, py);
    Object.assign(st, { id, a, w, h, D, W, lw, px, py, p, rounds: new Map(), birds: new Map(), anker: null, gx: (x) => ox + (x + .5) * px, gy: (y) => D.hud + oy + W * .1 + (y + .5) * py, caps: [capSprite(p, GOLD, '#fff3a8'), capSprite(p, WHITE, '#b9d4ff')] });
  }
  const { D, p, px, py, gx, gy, lw } = st, { nc, nr, hud, dur } = D;
  const k = lv ? lv.b : floor(t / dur), sec = t - k * dur, R = lv ? lv.R : build(st, k, D, true), S = R.S, T = lv ? lv.T : sec / R.tau, N = S.N, u = lv ? (lv.welle ? clamp((lv.tau - lv.welle) / WELLE) : 0) : clamp((sec - dur + TR) / TR);
  if (!lv) for (const q of st.rounds.keys()) if (q < k || q > k + 1) st.rounds.delete(q);
  const next = lv ? lv.next : u > 0 ? build(st, k + 1, D, true) : sec > 2 ? (st.rounds.get(k + 1)?.layer || (st.rounds.get(k + 1)?.done ? build(st, k + 1, D, true) : build(st, k + 1, D, false)), null) : null;
  if (lv) for (const Q of [R, next]) if (Q && Q.lid !== st.id) { Q.layer = paint(st, Q, D); Q.lid = st.id; }
  const at = (x, y, s, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(p * s, p * s); };
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';
  // Wackler bei Treffern
  let shx = 0, shy = 0; for (const [q, amp] of [...S.falls.map((f) => [f[0], .09]), ...S.gulls.flatMap((o) => o.eyes.map((e) => [e[0], .045]))]) { const s = (T - q) * R.tau; if (s > 0 && s < .8) { shx += sin(s * 34) * amp * p * exp(-s * 6); shy += cos(s * 29) * amp * p * exp(-s * 6) * .7; } }

  /** Wasser, Mauern, Beute einer Runde zum Takt T */
  const scene = (Q, T, tau) => {
    const s = Q.S; if (shx || shy) fill(g, w, h, world(a, Q.k)); g.save(); g.translate(shx, shy); g.drawImage(Q.layer, 0, 0);
    // kleine Wellen, je Feld eine, wandern sacht hin und her
    g.strokeStyle = world(a, Q.k, .17); g.lineWidth = max(1, p * .045); g.beginPath();
    for (let r = 0; r < nr; r++) for (let c = r % 2; c < nc; c += 2) { if (r * nc + c === Q.M.nest) continue; const q = sin(t * 1.1 + hash(c, r + Q.k) * TAU), X = gx(c) + q * p * .1, Y = gy(r) + (hash(r, c) - .5) * p * .3, L = p * (.09 + .03 * q); g.moveTo(X - L * 2, Y); g.quadraticCurveTo(X - L, Y - L * .9, X, Y); g.quadraticCurveTo(X + L, Y + L * .9, X + L * 2, Y); }
    g.stroke();
    const cw = st.caps[0].width;
    Q.M.pel.forEach((o, i) => {
      const e = s.eaten[i]; if (T >= e) return; const X = gx(o.x), Y = gy(o.y);
      if (o.big) { at(X, Y, 1); anchor(g, st, t + i); g.restore(); } else g.drawImage(st.caps[i % 9 === 4 ? 1 : 0], round(X - cw / 2), round(Y - cw / 2)); // ganze Pixel sind deutlich schneller
    });
    for (const o of s.treats) if (T >= o.t0 && T < o.t1 + (o.got ? 0 : .6 / tau)) {
      const q = (T - o.t0) * tau, pop = min(1, q / .35), out = clamp(1 - (T - o.t1 + .6 / tau) * tau / .6), z = pop * (1 + .35 * sin(pop * PI)) * (o.got ? 1 : out);
      at(gx(o.x), gy(o.y) - abs(sin(t * 3)) * p * .06, .95 * max(.01, z), sin(t * 2.2) * .12); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); for (let i = 0; i < 16; i++) { const A = i / 16 * TAU + t * .5, r = i % 2 ? .36 : .54; g.lineTo(cos(A) * r, sin(A) * r); } g.fill(); treatShape(g, o.kind); g.restore();
    }
    g.restore(); g.fillStyle = world(a, Q.k, -.12); g.fillRect(0, 0, w, hud); g.fillStyle = INK; g.fillRect(0, hud - lw, w, lw);
  };
  scene(R, T, R.tau);
  if (lv?.tot) { g.fillStyle = `rgba(6,10,40,${.4 * ease((lv.tau - lv.tot - .5) / .8)})`; g.fillRect(0, hud, w, h - hud); } // Schlussbild: Becken dunkel, Figuren hell

  // Welle, die das nächste Becken mitbringt
  const front = lerp(-h * .24, h * 1.25, ease((u - .1) / .88) * .5 + clamp((u - .1) / .88) * .5), amp = min(p * .3, h * .05), wave = (x, o = 0) => front + o + sin(x / p * 1.5 + t * 2.4) * amp + sin(x / p * .7 - t * 1.7) * amp * .7;
  if (u > .1) {
    const edge = (o, up) => { g.beginPath(); g.moveTo(0, up); for (let x = 0; x <= w + p * .3; x += p * .3) g.lineTo(x, wave(x, o)); g.lineTo(w + p * .3, up); };
    g.save(); edge(0, -h); g.closePath(); g.clip(); scene(next, 0, next.tau); g.restore();
    const band = (c, o, d) => { g.beginPath(); for (let x = -p * .3; x <= w + p * .3; x += p * .3) g.lineTo(x, wave(x, o)); g.strokeStyle = c; g.lineWidth = d; g.stroke(); };
    band(INK, p * .1, p * .62); band('#39b6ff', p * .02, p * .56); band('#a8ecff', -p * .06, p * .34); band(WHITE, p * .16, p * .2);
    g.fillStyle = WHITE; g.beginPath(); for (let i = 0; i * p * .55 < w + p; i++) { const x = i * p * .55, r = p * (.13 + .06 * sin(t * 3 + i * 1.9)); g.moveTo(x + r, wave(x, p * .24)); g.arc(x, wave(x, p * .24), r, 0, TAU); } g.fill();
  }

  // Figuren: Ecken leicht gerundet, im Tunnel doppelt gezeichnet
  const glide = (segs, T) => { if (lv) return lage(lv, segs, lv.T); const A = place(segs, T - 1.1), B = place(segs, T + 1.1); if (B.s.fly && !A.s.fly) return { ...A }; let dx = B.x - A.x; if (dx > nc / 2) dx -= nc; if (dx < -nc / 2) dx += nc; return { x: A.x + dx / 2, y: (A.y + B.y) / 2, f: B.f, s: B.s, dx: clamp(dx * 4, -1, 1), dy: clamp((B.y - A.y) * 4, -1, 1) }; };
  const both = (x, y, fn) => { fn(gx(x), gy(y)); if (x > nc - 1) fn(gx(x - nc), gy(y)); else if (x < 0) fn(gx(x + nc), gy(y)); };
  const shadow = (X, Y, r) => { g.fillStyle = 'rgba(6,10,40,.3)'; g.beginPath(); g.ellipse(X, Y, r, r * .32, 0, 0, TAU); g.fill(); };
  g.save(); g.translate(shx, shy);
  const Te = min(T, N), home = 1 - ease(u * 3), falling = S.falls.find((f) => T >= f[0] && T < f[0] + 36);

  const birds = S.gulls.map((o, i) => {
    let q = glide(o.segs, Te), lift = 0; const inNest = (z) => abs(z.x - (nc >> 1)) + abs(z.y - floor(R.M.nest / nc)), pack = clamp(1 - inNest(q) * 1.6), seat = [0, -.23, .23, 0][i];
    let x = q.x + seat * pack, y = q.y + (i === 3 ? .12 : -.02) * pack, size = lerp(1, .58, pack), eyes = 0, pale = 0;
    for (const [s0, s1] of o.scared) if (T >= s0 && T < s1) pale = min(ease((T - s0) * R.tau / .35), clamp((s1 - T) * R.tau / 1.3)) * home;
    for (const e of o.eyes) if (T >= e[0]) eyes = T < e[1] ? 1 : max(0, 1 - (T - e[1]) * R.tau / .5);
    if (u > 0) { const e = ease(u / .92), to = i ? floor(next.M.nest / nc) + (i === 3 ? .12 : -.02) : floor(next.M.nest / nc) - 1; x = lerp(x, (nc >> 1) + seat, e); y = lerp(y, to, e); size = lerp(size, i ? .6 : 1, e); lift = sin(PI * e) * .8; eyes *= 1 - ease(u * 2.2); q = { ...q, dx: 0, dy: e < 1 ? 1 : 0 }; }
    return { i, o, x, y, size, eyes, pale, lift, dx: q.dx || 0, dy: q.dy || 0, nap: q.s.nap && !pale && !u };
  });
  const drawBird = (o) => both(o.x, o.y, (X, Y) => {
    const { i, eyes, pale } = o, jit = i === 3 && !eyes ? sin(t * 23) * .02 : 0;
    if (eyes < 1) {
      shadow(X, Y + p * .36, p * .22 * o.size); const laugh = falling && (T - falling[0]) * R.tau < 1.6 ? abs(sin(t * 11 + i)) * .1 : 0;
      at(X + (jit + pale * sin(t * 24 + i) * .022) * p, Y - p * (.05 + o.lift * .5 + laugh + sin(t * 4.4 + i * 2) * .03), 1.1 * o.size * (1 + o.lift * .35) * (1 - eyes) * (1 + .25 * sin(PI * eyes)), o.dx * .1); gull(g, st, i, t, o.dx, o.dy, pale, o.nap); g.restore();
      if (o.nap) for (let j = 0; j < 3; j++) { const q = (t * .6 + j / 3) % 1; g.font = `800 ${p * (.16 + q * .2)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = sin(PI * q); g.lineWidth = lw * 2; g.strokeStyle = INK; g.strokeText('z', X + p * (.3 + q * .25), Y - p * (.35 + q * .5)); g.fillStyle = WHITE; g.fillText('z', X + p * (.3 + q * .25), Y - p * (.35 + q * .5)); g.globalAlpha = 1; }
    }
    if (eyes > .05) { at(X, Y, 1.1 * min(1, eyes * 1.5)); for (let j = 0; j < 3; j++) feather(g, -o.dx * (.2 + j * .14) + sin(t * 9 + j * 2) * .06 + (j - 1) * .1 * abs(o.dy), .2 - o.dy * (.2 + j * .14) + cos(t * 8 + j) * .05, t * 3 + j * 2, .17, WHITE); g.strokeStyle = INK; g.lineWidth = .045; for (const e of [-1, 1]) { shaper(g)(WHITE, () => g.arc(e * .13, -.05, .13, 0, TAU)); disc(g, INK, e * .13 + o.dx * .06, -.05 + o.dy * .06, .06); } g.restore(); }
  });
  birds.sort((m, n) => m.y - n.y).forEach(drawBird);

  // Krabbe
  let c = glide(S.crab, Te), pow = 0; for (const [s0, s1] of S.power) if (T >= s0 && T < s1) { const q = (T - s0) * R.tau; pow = min(1, q / .45) * (1 + .3 * sin(min(1, q / .9) * TAU) * exp(-q * 2)) * ease((s1 - T) * R.tau / 1.1) * home; }
  let x = c.x, y = c.y, size = 1.18 * (1 + .62 * pow), rot = (c.dx || 0) * .1, m = sin(PI * ((c.f * 2) % 1)) * (.75 + .25 * pow), lift = 0, dizzy = false, cheer = 0, ride = 0, run = 1;
  if (c.s.fly && T < c.s.t1) { // Purzelbaum zurück zum Start
    const f = clamp((T - c.s.t0) / (c.s.t1 - c.s.t0)), e = ease(f * 1.12), hop = f < .8 ? sin(PI * f / .8) : .22 * sin(PI * (f - .8) / .2);
    x = lerp(c.s.x0, c.s.x1, e); y = lerp(c.s.y0, c.s.y1, e); lift = hop * 1.15; rot = ease(f / .82) * TAU * 2; dizzy = f < .93; m = .8 * (1 - f); size *= 1 + hop * .35; run = 2; c.dx = c.dy = 0;
  }
  if (u > 0) { // Sieg: hüpfen, dann auf der Welle zum neuen Start surfen
    const y0 = c.y, x0 = ((c.x + .5) % nc + nc) % nc - .5, y1 = nr - 1, yf = (wave(gx(x)) - gy(0)) / py - .1; x = lerp(x0, nc >> 1, ease((u - .12) / .72)); y = clamp((wave(gx(x)) - gy(0)) / py - .1, y0, y1);
    ride = clamp((yf - y0 + .5) * 2) * clamp((y1 + .75 - yf) * 1.6) * ease(u * 6); cheer = 1 - ease((u - .9) * 10); lift = (1 - ride) * abs(sin(t * 6.5)) * .3 * cheer * clamp(u * 12) + ride * .22; rot = ride * sin(t * 3.4) * .22; size = lerp(size, 1.45, ride); m = lerp(m, .75, cheer); c = { dx: 0, dy: 0 };
  }
  if (lv?.tot && !(c.s.fly && T < c.s.t1)) { dizzy = true; rot = sin(t * 2.2) * .16; m = .3 + .12 * sin(t * 3); }
  const guard = S.shield.reduce((v, [s0, s1]) => max(v, T >= s0 && T < s1 ? min(1, (T - s0) * R.tau / .3) * ease((s1 - T) * R.tau / .5) : 0), 0) * home;
  const turbo = S.boost.reduce((v, [s0, s1]) => max(v, T >= s0 && T < s1 ? min((T - s0) * R.tau / .2, (s1 - T) * R.tau / .4, 1) : 0), 0) * home;
  both(x, y, (X, Y) => {
    if (pow > .02) { at(X, Y, max(.01, pow), t * .7); g.fillStyle = 'rgba(255,232,90,.5)'; g.beginPath(); for (let i = 0; i < 24; i++) { const r = i % 2 ? .78 : 1.22 + .06 * sin(t * 4 + i); g.lineTo(cos(i / 24 * TAU) * r, sin(i / 24 * TAU) * r); } g.fill(); g.restore(); }
    shadow(X, Y + p * (.3 + .2 * pow), p * .36 * size * (1 - lift * .25));
    if (turbo > .02) { at(X - c.dx * p * .4, Y - c.dy * p * .4, 1, Math.atan2(-c.dy, -c.dx)); for (const [q, l, d] of [['#ff6a14', .75, .24], [GOLD, .52, .16], [WHITE, .3, .08]]) { g.fillStyle = q; g.beginPath(); g.moveTo(0, -d); g.quadraticCurveTo(l * turbo * .6, -d, l * turbo * (1 + .15 * sin(t * 15)), 0); g.quadraticCurveTo(l * turbo * .6, d, 0, d); g.fill(); } g.restore(); }
    const sq = 1 + .07 * sin(t * 17) * run * (u ? .3 : 1);
    at(X, Y - lift * p + p * .02, size, rot);
    if (ride > .02) { g.save(); g.translate(0, .33); g.scale(ride, ride); g.strokeStyle = INK; g.lineWidth = .04; shaper(g)('#e8ecf5', () => g.roundRect(-.5, -.07, 1, .17, .06)); g.fillStyle = '#3a4060'; for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) g.fillRect(-.44 + i * .1, -.035 + j * .06, .072, .04); g.restore(); }
    g.scale(1 / sq, sq); crab(g, b, t, clamp(m), c.dx || 0, c.dy || 0, { dizzy, cheer: max(cheer, dizzy ? .8 : 0), run }); g.restore();
    if (guard > .02) { at(X, Y + p * .1, guard * 1.05); for (const [q, l] of [[INK, .2], [WHITE, .12]]) { g.strokeStyle = q; g.lineWidth = l; g.beginPath(); g.ellipse(0, 0, .46, .27, 0, 0, TAU); g.stroke(); } g.strokeStyle = '#ff3b3b'; g.lineCap = 'butt'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(0, 0, .46, .27, 0, i * PI / 2 + .2 + t, i * PI / 2 + .85 + t); g.stroke(); } g.restore(); }
    if (dizzy) for (let i = 0; i < 4; i++) { const A = t * 5 + i * PI / 2; at(X + cos(A) * p * .5, Y - lift * p - p * .5 + sin(A) * p * .15, .13, A); g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = .3; g.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? .45 : 1; g.lineTo(cos(j / 10 * TAU) * r, sin(j / 10 * TAU) * r); } g.closePath(); g.stroke(); g.fill(); g.restore(); }
  });
  if (lv && !lv.tot && !u) { // gemerkte Richtung, am Anfang: das bist du
    const pfeil = (X, Y, d, s, col) => { at(X, Y, s, Math.atan2(d[1], d[0])); g.beginPath(); g.moveTo(.5, 0); g.lineTo(-.25, -.5); g.lineTo(-.05, 0); g.lineTo(-.25, .5); g.closePath(); g.strokeStyle = INK; g.lineWidth = .28; g.stroke(); g.fillStyle = col; g.fill(); g.restore(); };
    const w0 = WEG[lv.want], X = gx(x), Y = gy(y);
    if (w0 && (w0[0] !== c.dx || w0[1] !== c.dy)) pfeil(X + w0[0] * p * .68, Y + w0[1] * p * .62, w0, .24, GOLD);
    if (!lv.b && lv.tau < 5 && !lv.want) for (const e of R.M.adj[S.crab.n]) { const d = [e[1], e[2]], q = .72 + .07 * sin(t * 7); pfeil(X + d[0] * p * q, Y + d[1] * p * q, d, .3, WHITE); }
  }
  // Krümel, Federn, Punkte
  g.fillStyle = '#fff3a8'; R.M.pel.forEach((o, i) => { const q = (T - S.eaten[i]) * R.tau; if (q < 0 || q > .4) return; g.beginPath(); for (let j = 0; j < (o.big ? 12 : 5); j++) { const A = hash(i, j) * TAU, d = p * (o.big ? 1.3 : .5) * (1 - (1 - q / .4) ** 2), r = p * .055 * (1 - q / .4), X = gx(o.x) + cos(A) * d, Y = gy(o.y) + sin(A) * d; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill(); });
  for (const o of S.gulls) for (const e of o.eyes) { const q = (T - e[0]) * R.tau / 1.6; if (q < 0 || q > 1) continue; for (let j = 0; j < 8; j++) { const A = j / 8 * TAU + hash(o.i, j), d = (1 - (1 - min(1, q * 2.2)) ** 3) * (.6 + .5 * hash(j, 4)); feather(g, gx(e[2]) + (cos(A) * d + sin(q * 9 + j) * .1) * p, gy(e[3]) + (sin(A) * d * .8 + q * q * .7) * p, A + sin(q * 8 + j), p * .3 * min(1, (1 - q) * 3), j % 3 ? WHITE : GULL[o.i].c); } }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [q0, X, Y, txt, col] of S.pops) { const q = (T - q0) * R.tau / 1.3; if (q < 0 || q > 1) continue; const z = min(1, q * 7) * (1 + .5 * sin(min(1, q * 5) * PI)) * min(1, (1 - q) * 4), f = max(8, p * .55) * z; if (f < 1) continue; g.font = `800 ${f}px "DIN Alternate", "Avenir Next", system-ui, sans-serif`; g.lineWidth = f * .26; g.strokeStyle = INK; const tx = clamp(gx(X), p * .7, w - p * .7), ty = max(hud + f * .75, gy(Y) - p * (.95 + .6 * q)); g.strokeText(txt, tx, ty); g.fillStyle = col; g.fillText(txt, tx, ty); }
  g.restore();

  // Kopfzeile: Fortschritt links, Punkte rechts
  if (lv) { kopf(g, st, lv, t, b); g.restore(); return; }
  const sum = (T) => { let v = 0; for (const e of S.pts) { if (e[0] > T) break; v = e[1]; } return v; };
  let pts = 0; for (let i = 0; i < 8; i++) pts += sum(T - i * .06 / R.tau) / 8;
  const val = floor(k * BASE + lerp(pts, BASE, ease((u - .05) / .85))), txt = String(val).padStart(7, '0'), fs = min(hud * .68, w * .135), pad = hud * .28;
  g.font = `700 ${fs}px "DIN Alternate", "Avenir Next", system-ui, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.lineWidth = fs * .22; g.strokeStyle = INK; g.strokeText(txt, w - pad, hud * .5); g.fillStyle = GOLD; g.fillText(txt, w - pad, hud * .5);
  if (st.fs !== fs) { st.fs = fs; st.tw = g.measureText('0000000').width; }
  let done = 0; for (const e of S.eaten) done += e <= T; const bar = min(w * .5, w - st.tw - pad * 3.4), prog = done / S.eaten.length * (1 - ease((u - .15) / .7)), bh = hud * .3;
  if (bar > hud) { g.fillStyle = INK; g.beginPath(); g.roundRect(pad - lw, hud * .5 - bh / 2 - lw, bar + lw * 2, bh + lw * 2, bh); g.fill(); g.fillStyle = '#5a6fae'; g.beginPath(); g.roundRect(pad, hud * .5 - bh / 2, bar, bh, bh / 2); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.roundRect(pad, hud * .5 - bh / 2, max(bh, bar * prog), bh, bh / 2); g.fill(); at(pad + max(bh / 2, bar * prog), hud * .5, hud / p * .72, prog * 9); const cs = st.caps[0]; g.drawImage(cs, -.5, -.5, 1, 1); g.restore(); }
  g.restore();
}

/** Kopfzeile, Hinweise und Schlussbild der gespielten Runde */
function kopf(g, st, r, t, col) {
  const { w, h, p, lw, D: { hud } } = st, FONT = '"DIN Alternate", "Avenir Next", system-ui, sans-serif';
  const at = (x, y, s, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); };
  const say = (txt, x, y, size, c, z = 1) => {
    if (z <= .01) return; g.font = `800 ${size}px ${FONT}`; const f = min(1, w * .94 / g.measureText(txt).width) * size * z;
    g.font = `800 ${f}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = f * .24; g.strokeStyle = INK; g.strokeText(txt, x, y); g.fillStyle = c; g.fillText(txt, x, y);
  };
  const pop = (q) => { q = clamp(q) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
  const pad = hud * .2, ic = min(hud * .78, w * .085);
  for (let i = 0; i < 3; i++) { // Leben
    g.save(); g.globalAlpha = i < r.leben ? 1 : .25; at(pad + ic * (.55 + i * 1.05), hud * .58, ic * (i < r.leben ? 1 : .85)); crab(g, i < r.leben ? col : '#8a93b8', t + i, .25, 0, 0, { run: 0 }); g.restore(); g.restore();
  }
  const txt = String(r.total), fs = min(hud * .72, w * .12);
  g.font = `700 ${fs}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .22; g.strokeStyle = INK; g.strokeText(txt, w - pad * 1.4, hud * .52); g.fillStyle = GOLD; g.fillText(txt, w - pad * 1.4, hud * .52);
  const x0 = pad * 2 + ic * 3.3, bar = min(w * .4, w - x0 - fs * 3.6), bh = hud * .28, prog = r.welle ? 1 : 1 - r.R.left / r.R.M.pel.length;
  if (bar > hud) { g.fillStyle = INK; g.beginPath(); g.roundRect(x0 - lw, hud * .5 - bh / 2 - lw, bar + lw * 2, bh + lw * 2, bh); g.fill(); g.fillStyle = '#5a6fae'; g.beginPath(); g.roundRect(x0, hud * .5 - bh / 2, bar, bh, bh / 2); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.roundRect(x0, hud * .5 - bh / 2, max(bh, bar * prog), bh, bh / 2); g.fill(); g.drawImage(st.caps[0], x0 + max(bh / 2, bar * prog) - hud * .26, hud * .24, hud * .52, hud * .52); }

  const mid = w / 2, fh = h - hud, gr = min(fh * .11, w * .075);
  if (!r.tot) {
    const pw = r.R.S.power[r.R.S.power.length - 1], q = pw ? (r.T - pw[0]) / TPS : 9;
    if (!r.b && r.tau < 4.5 && q >= 1.6) { const z = pop(r.tau / .35) * (1 - ease((r.tau - 4.1) / .4)); say('FRISS ALLE KRONKORKEN!', mid, hud + fh * .13, gr, GOLD, z); say('Weich den Möwen aus', mid, hud + fh * .13 + gr * 1.05, gr * .7, WHITE, z); }
    if (q < 1.6 && !r.welle) say('RIESENKRABBE! FRISS SIE!', mid, hud + fh * .13, gr, '#7dffb0', pop(q / .3) * (1 - ease((q - 1.3) / .3)));
    const f = r.R.S.falls[r.R.S.falls.length - 1], qf = f ? (r.T - f[0]) / TPS : 9;
    if (qf < 1.5) say(r.leben > 1 ? 'AUTSCH! NOCH ' + r.leben : 'AUTSCH! LETZTE KRABBE', mid, hud + fh * .13, gr, WHITE, pop(qf / .3) * (1 - ease((qf - 1.2) / .3)));
    if (r.welle) say('BECKEN LEER!', mid, hud + fh * .3, gr * 1.4, GOLD, pop((r.tau - r.welle) / .35) * (1 - ease((r.tau - r.welle - 1.7) / .4)));
    return;
  }
  const q = r.tau - r.tot;
  const gross = min(fh * .2, w * .2);
  say('MÖWEN-MAHLZEIT!', mid, hud + fh * .12, gr * 1.15, WHITE, pop((q - .7) / .45));
  say(String(r.total), mid, hud + fh * .29 + sin(t * 2.2) * p * .02, gross, GOLD, pop((q - 1.1) / .45));
  if (r.hoch) say('REKORD!', mid, hud + fh * .43, gr * 1.2, sin(t * 7) > 0 ? GOLD : WHITE, pop((q - 1.6) / .4) * (1 + .05 * sin(t * 5)));
  else if (r.best) say('Rekord ' + r.best, mid, hud + fh * .42, gr * .65, '#d5e6ff', pop((q - 1.6) / .4));
}

export default { labyrinth: { name: 'Krabben-Labyrinth', spiel, colors: ['#1668e0', '#ff4328'], draw } };
