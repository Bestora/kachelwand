// Container-Turm: ein Kran stapelt Container bis ins All, bis sich eine Möwe draufsetzt. Eine Runde = 60 s, alles aus t berechnet.
// Mitgespielt wird mit einem Knopf: der Container pendelt, ein Druck lässt ihn fallen, was übersteht, wird abgeschnitten.
import { TAU, mix, hash } from './kit.js';
import { kalkgrund, flame } from './kalkgrund.js';
import { DT, spielbar } from '../spiel.js';

const INK = '#0b0d1c', WHITE = '#ffffff', SUN = '#ffd21f';
const { sin, cos, abs, min, max, floor, round, sqrt, exp, sign, PI } = Math;
const clamp = (v) => min(1, max(0, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, lerp = (p, q, m) => p + (q - p) * m;
const ROUND = 60, N = 34, FULL = 3.2, MIN = .8; // Container je Runde, volle und kleinste Breite (Höhe eines Containers = 1)
const FALL = .3, G = 15, G2 = 5; // Fallzeit am Haken, Schwerkraft für Abschnitte und für den Einsturz
const PAINT = [['#ff4d3d', '#c42a2a'], ['#ffb21f', '#cc7a10'], ['#12b59b', '#0a7d72'], ['#f4f1e6', '#bdb8a6'], ['#2f6bff', '#1b43bd'], ['#ff7a1f', '#c2500c']];
const LABEL = ['MOIN', 'CTFL', 'FISCH', '40C3', '404', 'ENTEN', '/tmp', 'SPAM', 'KABEL', 'MATE'];
const CHEER = ['Jo.', 'Passt.', 'Löppt!', 'Läuft!', 'Moin moin!'];

/** Eine Runde vorab ausspielen: Landezeiten, Versatz, Restbreiten */
function play(r) {
  const c = []; let x = 0, wd = FULL, time = 1.6, combo = 0;
  for (let i = 0; i < N; i++) {
    const h = (k) => hash(r * 13 + i, k), side = h(2) < .5 ? -1 : 1, before = wd;
    let cut = 0;
    if (i) {
      time += 1.66 - .46 * i / N;
      const good = h(1) < (wd < 1.25 ? .92 : combo && combo < 3 ? .6 : .36), big = h(3) < .3;
      cut = good ? 0 : (big ? .5 + .45 * h(4) : .16 + .3 * h(4));
      if (wd - cut < MIN) cut = wd - MIN > .14 ? wd - MIN : 0;
    }
    const miss = side * cut, from = x; combo = i && !cut ? combo + 1 : 0;
    if (cut) { wd -= cut; x += miss / 2; } else if (i) wd = min(FULL, wd + .2 + .1 * combo);
    c.push({ i, time, x, wd, before, land: from + miss, miss, cut, combo, swing: h(5) < .5 ? -1 : 1, paint: PAINT[floor(h(6) * 6)], label: h(7) < .55 ? LABEL[floor(h(8) * LABEL.length)] : '' });
  }
  for (let i = 1; i < N; i++) if (c[i].paint === c[i - 1].paint) c[i].paint = PAINT[(PAINT.indexOf(c[i].paint) + 1 + floor(hash(r, i) * 3)) % 6];
  for (let i = 1; i < N - 1; i++) if (c[i].paint === c[i + 1].paint) c[i].paint = PAINT.find((p) => p !== c[i - 1].paint && p !== c[i + 1].paint);
  return { c, dir: hash(r, 77) < .5 ? -1 : 1 };
}

/* ---------- Mitspielen: die Runde hat dieselbe Containerliste wie der Film, nur wächst sie Schritt für Schritt ---------- */
const AMP = 1.7, AUTO = 7, BREIT = .7, GNADE = .12; // Pendelweite, Kran lässt selbst los, Mindestbreite, Nachsicht am Rand
export const tempo = (k) => 1.2 + .03 * k + .0005 * k * k; // Pendeltempo (rad/s) nach k Containern
export const fang = (k) => max(.17, .38 - .006 * k); // so nah dran rastet er ein

/** Nächsten Container an den Haken */
function haken(r) {
  const i = r.c.length, h = (k) => hash(r.n + i * 13, k), top = r.c[i - 1];
  r.hang = { i, wd: top.wd, age: 0, ph: 0, off: 0, vel: 0, rel: null, land: 0, swing: h(5) < .5 ? -1 : 1, paint: PAINT[(PAINT.indexOf(top.paint) + 1 + floor(h(6) * 5)) % 6], label: h(7) < .55 ? LABEL[floor(h(8) * LABEL.length)] : '' };
  r.hang.off = -r.hang.swing * AMP;
}
export function neueRunde(n) {
  const r = { n, tau: 0, tot: 0, total: 0, best: 0, bonus: 0, combo: 0, dir: 1, miss: null, hang: null, c: [{ i: 0, time: -9, x: 0, wd: FULL, before: FULL, land: 0, miss: 0, cut: 0, combo: 0, paint: PAINT[floor(hash(n, 6) * 6)], label: 'MOIN' }] };
  haken(r); return r;
}
/** Aufsetzen: einrasten, abschneiden oder daneben */
function landen(r) {
  const q = r.hang, top = r.c[q.i - 1], m = q.land - top.x, side = sign(m) || 1, before = top.wd;
  const e = { i: q.i, time: r.tau, before, miss: m, land: q.land, paint: q.paint, label: q.label, cut: 0, combo: 0, bonus: 0 };
  if (abs(m) <= fang(q.i - 1)) { // eingerastet
    e.combo = ++r.combo; e.bonus = min(4, e.combo); e.miss = 0; e.x = e.land = top.x; e.wd = e.combo >= 3 ? min(FULL, before + .35) : before;
  } else if (abs(m) >= before + GNADE) { // ganz daneben: der Turm kippt
    r.tot = r.tau; r.dir = side; r.hang = null; r.miss = { ...e, wd: 0, cut: before, x: q.land - side * before / 2, frei: true }; return;
  } else {
    r.combo = 0; e.wd = max(min(BREIT, before), before - abs(m)); e.cut = before - e.wd; e.x = top.x + m / 2;
  }
  r.c.push(e); r.bonus += e.bonus; r.total = r.c.length - 1 + r.bonus; haken(r);
}
/** Ein Rechenschritt von 1/60 s */
export function schritt(r, ein) {
  r.tau += DT; if (r.tot) return;
  const q = r.hang;
  if (q.rel !== null) { if (r.tau - q.rel >= FALL - 1e-9) landen(r); return; }
  const om = tempo(q.i - 1); q.age += DT; q.ph += om * DT; q.off = -q.swing * AMP * cos(q.ph); q.vel = q.swing * AMP * om * sin(q.ph);
  // Wer nicht drückt: nach AUTO Sekunden rutscht er weit draußen vom Haken
  if ((ein.druck && q.age >= .2) || (q.age >= AUTO && abs(q.off) > .85 * AMP)) { q.rel = r.tau; q.land = r.c[q.i - 1].x + q.off; }
}
const spiel = spielbar({ name: 'stapel', tasten: 'a', knopf: 'Fallen lassen', neu: neueRunde, schritt });

/** Zwischenbild einmal je Größe zeichnen */
const sprite = (st, key, wd, ht, paint) => {
  if (!st[key]) { const cv = st[key] = document.createElement('canvas'); cv.width = max(1, Math.ceil(wd)); cv.height = max(1, Math.ceil(ht)); const g = cv.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; paint(g); }
  return st[key];
};

function stapel(g, w, h, t, [a, b], st, item) {
  if (st.size !== w + 'x' + h) { for (const k in st) delete st[k]; st.size = w + 'x' + h; }
  const lv = spiel.mitspielen(t, item); // null = niemand spielt, dann läuft der Film
  const r = lv ? lv.n % 1440 : floor(t / ROUND), T = lv ? lv.tau : t - r * ROUND;
  if (!lv && st.r !== r) { st.r = r; st.game = play(r); st.old = play((r + 1439) % 1440); }
  // Beim Spielen tut das Ende so, als sei der letzte Container des Films gerade gelandet: so kippt der Turm wie dort
  const { c, dir } = lv || st.game, over = lv && lv.tot ? T - lv.tot : -1, last = lv ? (lv.tot ? lv.tot - 3.3 : 1e9) : c[N - 1].time;
  const u = min(w * .165, h * .122), base = h * .64, half = w / 2 / u, up = base / u, lw = max(1, u * .05), hang = min(3, up * .43);
  const tGull = lv ? lv.tot || 1e9 : last + 2.5, tip = last + 3.6, drop = tip + (lv ? .55 : 1), tau = max(0, T - tip); // Möwe landet, Turm kippt, Kamera fällt
  let n = lv ? c.length : 0; while (!lv && n < N && c[n].time <= T) n++;
  const top = n ? c[n - 1] : null, since = top ? T - top.time : 9, down = ease((T - drop) / (lv ? 1.6 : 4.4));
  // wann ein Container aus dem kippenden Turm bricht (hoher Turm beim Spielen: enger gestaffelt, damit das Ende kurz bleibt)
  const fallN = lv ? n : N, breakAt = lv ? 4.2 : 4.7, gap = lv ? min(.035, .5 / n) : .035, breaks = (e, end) => end + breakAt + (fallN - 1 - e.i) * gap + .35 * hash(e.i, 4);
  const H = n ? n - 1 + ease(since / .55) : 0, camY = H * (1 - down), v0 = max(H, 7);

  // Schwanken: langsames Pendeln, Stöße beim Aufsetzen, Zittern unter der Möwe
  const tall = lv ? min(1, H / N) : H / N; // Turmhöhe fürs Schwanken
  let sway = .42 * tall * sin(T * 1.25);
  for (let i = max(1, n - 3); i < n; i++) { const d = T - c[i].time; sway += (c[i].cut ? sign(c[i].miss) * .3 : .1 * dir) * exp(-2.4 * d) * sin(7 * d) * (.4 + tall); }
  if (T > tGull) sway += .34 * ease((T - tGull) / .7) * sin((T - tGull) * 4.4) * dir;
  sway *= 1 - ease(tau / 1.2);
  const bendAt = (y, s) => { const v = min(1.03, y / v0), B = dir * 1.45 * s * s; return [sway * v ** 3 + B * v ** 6, (sway * 3 * v * v + B * 6 * v ** 5) / v0]; };
  const prev = n > 1 ? c[n - 2].x : 0, cx = top ? lerp(prev, top.x, ease(since / .6)) : 0;
  const camX = (cx + sway * .75 + dir * min(1.5, .6 * tau * tau)) * (1 - down);
  let X = (x) => w / 2 + (x - camX) * u, Y = (y) => base - (y - camY) * u;
  /** Unbewegte Kulisse mit eigenen Koordinaten in ein Zwischenbild malen; links = Weltkoordinate des linken Rands, oben = Höhe des oberen */
  const still = (key, left, right, up0, low0, paint) => sprite(st, key, (right - left) * u, (up0 - low0) * u, (g2) => { const old = [g, X, Y]; g = g2; X = (x) => (x - left) * u; Y = (y) => (up0 - y) * u; paint(); [g, X, Y] = old; });

  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = (s) => { g.font = `800 ${s}px "DIN Alternate", "Avenir Next", system-ui, sans-serif`; };
  const shape = (col, path, l = lw) => { g.beginPath(); path(); g.closePath(); g.fillStyle = col; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
  const disc = (col, x, y, s) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); };

  /** Container um seinen Mittelpunkt; an = Anker der Sicken, sq = Stauchung */
  const crate = (x, y, wd, [col, dark], label, rot = 0, an = 0, sq = 1) => {
    const px = X(x), py = Y(y), R = (wd / 2 + 1) * u;
    if (px + R < 0 || px - R > g.canvas.width || py + R < 0 || py - R > g.canvas.height) return;
    const W = wd * u / 2, h2 = u / 2 * sq, dx = .32 * u, dy = -.2 * u;
    g.save(); g.translate(px, py); if (rot) g.rotate(rot);
    shape(dark, () => { g.moveTo(W, h2); g.lineTo(W + dx, h2 + dy); g.lineTo(W + dx, -h2 + dy); g.lineTo(W, -h2); });
    shape(mix(col, WHITE, .5), () => { g.moveTo(-W, -h2); g.lineTo(-W + dx, -h2 + dy); g.lineTo(W + dx, -h2 + dy); g.lineTo(W, -h2); });
    shape(col, () => g.rect(-W, -h2, 2 * W, 2 * h2));
    g.fillStyle = dark; g.beginPath();
    const step = .26 * u, o = ((an * u) % step + step) % step;
    for (let q = -Math.ceil(W / step) * step + o; q < W - .16 * u; q += step) if (q > -W + .1 * u) g.rect(q, -h2 * .7, .11 * u, h2 * 1.4);
    g.fill();
    if (label && wd > 1.75 && u > 13) { font(u * .5); const tw = g.measureText(label).width / 2 + .14 * u; g.fillStyle = col; g.fillRect(-tw, -h2 * .72, tw * 2, h2 * 1.44); g.fillStyle = col === '#f4f1e6' || col === '#ffb21f' ? INK : WHITE; g.fillText(label, 0, u * .03); }
    g.restore();
  };
  const splash = (x, y, d, s) => { // Wasserkrone, d = Sekunden seit dem Eintauchen
    if (d < 0 || d > 1.1) return; const px = X(x), py = Y(y), k = 1 - d / 1.1; if (py > h + u * 3 || px < -3 * u || px > w + 3 * u) return;
    for (const [col, m] of [['#8fd4fa', 1], [WHITE, .68]]) { const R = u * s * (.7 + .9 * d) * m * min(1, k * 2.2); g.fillStyle = col; g.beginPath(); g.ellipse(px, py, R, R * .27, 0, 0, TAU); g.fill(); }
    g.fillStyle = WHITE; g.beginPath();
    for (let i = 0; i < 8; i++) { const vx = (i - 3.5) * .55 * s, vy = (3.2 + 2 * hash(i, floor(x * 9))) * sqrt(s), X1 = px + (vx * d + vx * .25) * u, Y1 = py - max(-.1, vy * d - 5.5 * d * d) * u, q = u * .19 * s * k; g.moveTo(X1 + q, Y1); g.arc(X1, Y1, q, 0, TAU); }
    g.fill();
  };
  const duck = (x, y, s, rot = 0) => {
    g.save(); g.translate(x, y); g.rotate(rot); const l = max(.7, lw * .6);
    shape(SUN, () => { g.moveTo(-s, -s * .5); g.quadraticCurveTo(-s * .7, s * .5, 0, s * .45); g.quadraticCurveTo(s * .95, s * .4, s * .7, -s * .3); g.quadraticCurveTo(-s * .2, -s * .1, -s, -s * .5); }, l);
    shape('#ff7a1f', () => { g.moveTo(s * .85, -s * .85); g.lineTo(s * 1.35, -s * .65); g.lineTo(s * .85, -s * .5); }, l);
    shape(SUN, () => g.arc(s * .5, -s * .7, s * .45, 0, TAU), l); disc(INK, s * .62, -s * .8, s * .1); g.restore();
  };

  // ---- Himmel: Streifen wie Siebdruck, nach oben immer weltraumiger
  const stops = [[-4, '#ffd27a'], [2.5, '#ffe3a1'], [5, '#a8ecdf'], [10, '#46c3ee'], [17, '#2f7fe8'], [25, a], [99, a]];
  const sky = (y) => { let i = 0; while (i < stops.length - 2 && y > stops[i + 1][0]) i++; return mix(stops[i][1], stops[i + 1][1], clamp((y - stops[i][0]) / (stops[i + 1][0] - stops[i][0]))); };
  const B = 1.7; for (let k = floor((camY + up) / B); k * B > camY - (h - base) / u - B; k--) { g.fillStyle = sky(k * B); g.fillRect(0, Y((k + 1) * B), w, B * u + 1); }
  const P = (A, p) => base - up * u * .45 - (A - camY) * u * p; // Hintergrund in Höhe A mit Parallaxe p
  // Sterne
  const starry = clamp((camY - 14) / 9);
  if (starry) {
    g.fillStyle = WHITE; g.globalAlpha = starry; g.beginPath(); const cell = 1.5 * u, off = camY * u * .35, y0 = floor(-off / cell);
    for (let j = y0; j * cell < h - off; j++) for (let i = 0; i * cell < w; i++) { const s = hash(i, j + 50); if (s < .45) continue; const x = (i + hash(i + 9, j)) * cell, y = (j + hash(i, j + 9)) * cell + off, q = u * (.03 + .07 * s * s); if (s > .9) { const Q = q * 2.6; g.moveTo(x, y - Q); g.quadraticCurveTo(x, y, x + Q, y); g.quadraticCurveTo(x, y, x, y + Q); g.quadraticCurveTo(x, y, x - Q, y); g.quadraticCurveTo(x, y, x, y - Q); } else { g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU); } }
    g.fill(); g.globalAlpha = 1;
  }
  const spot = min(half - 1.1, 3.6); // Platz neben dem Turm
  // Mond mit Wurfzelt
  let y = P(27.5, .42), x = w / 2 - dir * spot * u;
  if (y > -2 * u && y < h + 2 * u) {
    const m = 1.45 * u; shape('#ffc21f', () => { g.moveTo(x - .5 * u, y - m * .86); g.lineTo(x - .05 * u, y - m * 1.5); g.lineTo(x + .5 * u, y - m * .86); }); shape(INK, () => { g.moveTo(x - .18 * u, y - m * .86); g.lineTo(x - .04 * u, y - m * 1.28); g.lineTo(x + .14 * u, y - m * .86); }, 0);
    shape('#fff0c2', () => g.arc(x, y, m, 0, TAU)); for (const [i, j, s] of [[-.45, -.2, .26], [.3, .35, .34], [.42, -.4, .16], [-.25, .55, .14]]) disc('#e8cd8d', x + i * m, y + j * m, s * m);
  }
  // Satellit
  y = P(21, .6); x = w / 2 + dir * (spot + .5 * sin(t * .5)) * u;
  if (y > -2 * u && y < h + 2 * u) { g.save(); g.translate(x, y); g.rotate(.35 + .15 * sin(t * .7)); for (const e of [-1, 1]) { shape('#2f6bff', () => g.rect(e * .85 * u - .5 * u, -.27 * u, u, .54 * u)); g.beginPath(); for (const i of [-.17, .17]) { g.moveTo((e * .85 + i) * u, -.27 * u); g.lineTo((e * .85 + i) * u, .27 * u); } g.stroke(); } shape('#e8ecf5', () => g.rect(-.34 * u, -.36 * u, .68 * u, .72 * u)); shape(b, () => g.arc(0, .36 * u, .26 * u, 0, PI)); g.restore(); }
  // Sonne, ferne Förde mit Giebeln
  if (camY < 12) {
    disc('#fff6d0', X(1.7 + camX * .8), Y(4.2 + camY * .3), u * 1.05); disc('#ffb52e', X(1.7 + camX * .8), Y(4.2 + camY * .3), u * .85);
    const hz = Y(1.25), wide = half + 2.5;
    if (hz - 1.4 * u < h) g.drawImage(still('town', -wide, wide, 1.4, -.05, () => {
      const hz = Y(0), W = g.canvas.width; g.fillStyle = '#2f9e8f'; g.beginPath(); g.moveTo(0, hz); for (let i = 0; i <= 12; i++) g.lineTo(W * i / 12, hz - u * (.45 + .28 * sin(i * 1.7 + 1))); g.lineTo(W, hz); g.fill();
      for (let i = floor(-wide / .62); i < wide / .62; i++) {
        const q = hash(i, 5), wd = .56 * u, hh = (.62 + .5 * q) * u, l = X(i * .62); if (q < .18) continue;
        shape(['#ff5b4a', '#fff0d0', '#f08a2c', '#5a48c8'][floor(hash(i, 6) * 4)], () => { g.moveTo(l, hz); g.lineTo(l, hz - hh * .65); g.lineTo(l + wd / 2, hz - hh * 1.1); g.lineTo(l + wd, hz - hh * .65); g.lineTo(l + wd, hz); }, lw * .7);
        g.fillStyle = INK; g.fillRect(l + wd * .24, hz - hh * .5, wd * .18, hh * .2); g.fillRect(l + wd * .58, hz - hh * .5, wd * .18, hh * .2);
      }
    }), round(X(camX * .7 - wide)), round(hz - 1.4 * u));
    g.fillStyle = '#1c86d9'; g.fillRect(0, hz, w, u * 3);
  }
  // Wolken und Möwen
  const cw = max(half * 2 + 5, 9);
  for (let i = 0; i < 9 + min(9, floor(half)); i++) {
    const p = .55 + .5 * hash(i, 31), y = P(6 + 11 * hash(i, 32), p), s = u * (.45 + .5 * hash(i, 33)) * p * 1.25; if (y < -2 * s || y > h + 2 * s) continue;
    const x = w / 2 + (((hash(i, 34) * cw + t * .16 * p) % cw) - cw / 2 - camX * p) * u;
    if (x < -2 * s || x > w + 2 * s) continue;
    const z = 1.2 * u, img = sprite(st, 'cloud', 3.5 * z, 2 * z, (g) => { g.translate(1.7 * z, 1.2 * z); for (const [col, o] of [['#b5dff5', .16], [WHITE, 0]]) { g.fillStyle = col; g.beginPath(); for (const [q, e, m] of [[-1.05, 0, .55], [-.35, -.38, .75], [.5, -.22, .66], [1.15, .05, .5]]) { g.moveTo((q + m) * z, (e + o) * z); g.arc(q * z, (e + o) * z, m * z, 0, TAU); } g.rect(-1.05 * z, o * z, 2.2 * z, .55 * z); g.fill(); } });
    g.drawImage(img, x - 1.7 * s, y - 1.2 * s, 3.5 * s, 2 * s);
  }
  g.strokeStyle = INK; g.lineWidth = lw * 1.3; g.beginPath();
  for (let i = 0; i < 6; i++) { const y = P(3.5 + 9 * hash(i, 41), .9), x = w / 2 + (((hash(i, 42) * cw + t * (.5 + .3 * hash(i, 43))) % cw) - cw / 2) * u, f = .16 * sin(t * 4 + i * 2) * u, s = .36 * u; g.moveTo(x - s, y - f); g.quadraticCurveTo(x - s * .4, y - s * .5 - f, x, y); g.quadraticCurveTo(x + s * .4, y - s * .5 - f, x + s, y - f); }
  g.stroke();
  // Flugzeug mit Banner, fliegt durch, wenn der Turm auf seiner Höhe ist
  const pk = (T - (c[11]?.time ?? 1e9)) / 11; y = P(16, .55) + .12 * u * sin(t * 1.6);
  if (pk > 0 && pk < 1 && y > -u && y < h + u) {
    const x = w / 2 + (-half - 1.6 + pk * (half * 2 + 7.4)) * u; g.strokeStyle = INK; g.lineWidth = lw; g.beginPath(); g.moveTo(x - u, y); g.lineTo(x - 1.6 * u, y); g.stroke();
    const wv = (q) => .09 * u * sin(t * 4 - q * 2.2); shape(WHITE, () => { for (let q = 0; q <= 8; q++) g.lineTo(x - (1.6 + q * .42) * u, y - .36 * u + wv(q * .42)); for (let q = 8; q >= 0; q--) g.lineTo(x - (1.6 + q * .42) * u, y + .36 * u + wv(q * .42)); });
    font(u * .5); g.fillStyle = b; g.fillText('MOIN 40C3', x - 3.28 * u, y + .03 * u, 3 * u);
    shape('#ff4d3d', () => { g.moveTo(x + .9 * u, y - .05 * u); g.quadraticCurveTo(x + .8 * u, y - .34 * u, x + .2 * u, y - .32 * u); g.lineTo(x - .7 * u, y - .12 * u); g.lineTo(x - 1.05 * u, y - .55 * u); g.lineTo(x - 1.12 * u, y + .05 * u); g.quadraticCurveTo(x, y + .42 * u, x + .9 * u, y + .12 * u); });
    shape('#bfeaff', () => g.ellipse(x + .22 * u, y - .3 * u, .24 * u, .17 * u, 0, PI, TAU)); shape(SUN, () => g.ellipse(x, y + .1 * u, .5 * u, .11 * u, .1, 0, TAU));
    g.strokeStyle = WHITE; g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(x + .95 * u, y + .04 * u - .4 * u * abs(sin(t * 7))); g.lineTo(x + .95 * u, y + .04 * u + .4 * u * abs(sin(t * 7))); g.stroke();
  }

  // ---- Kai und Hafenbecken
  const low = camY < (h - base) / u + 3;
  if (low) {
    const q0 = Y(0), q1 = Y(-.95), wide = half + 3, high = half > 3.9 ? 3.4 : .2;
    // Kaimauer, dazu Lagerstapel auf breiten Flächen
    g.drawImage(still('quay', -wide, wide, high, -1, () => {
      for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const q = 5.6 + i * 3.7; if (q - 2 > wide) break; for (let j = 0; j < 1 + floor(hash(i, e + 60) * 3); j++) crate(e * q, j + .5, 3.1, PAINT[floor(hash(i * 5 + j, e + 61) * 6)], LABEL[floor(hash(i * 5 + j, e + 62) * 10)]); }
      const q0 = Y(0), q1 = Y(-.95), W = g.canvas.width; shape('#d8d3c4', () => g.rect(-9, q0, W + 18, .16 * u)); shape('#8d8a92', () => g.rect(-9, q0 + .14 * u, W + 18, q1 - q0 - .14 * u));
      const sx = .7 * u; g.fillStyle = SUN; g.fillRect(0, q0 + .02 * u, W, .15 * u); g.fillStyle = INK; g.beginPath(); for (let l = 0; l < W; l += 2 * sx) { g.moveTo(l, q0 + .17 * u); g.lineTo(l + .15 * u, q0 + .02 * u); g.lineTo(l + sx, q0 + .02 * u); g.lineTo(l + sx - .15 * u, q0 + .17 * u); } g.fill();
      for (let i = -floor(wide / 2) - 1; i <= wide / 2 + 1; i++) { const x = X(i * 2 + 1); g.strokeStyle = INK; g.lineWidth = .17 * u; g.beginPath(); g.arc(x, Y(-.58), .22 * u, 0, TAU); g.stroke(); }
    }), round(X(-wide)), round(Y(high)));
    g.fillStyle = '#1267c4'; g.fillRect(0, q1, w, h - q1 + 1); g.fillStyle = '#d9f3ff'; g.fillRect(0, q1, w, .09 * u);
    for (let j = 0; j < 5; j++) { const y = Y(-1.35 - j * .62 + .06 * sin(t * 1.3 + j)), gap = (1.5 + .35 * j) * u, o = ((t * (.18 + .07 * j) * (j % 2 ? -1 : 1) * u) % gap + gap) % gap; g.fillStyle = j % 2 ? '#d9f3ff' : '#46aef0'; g.beginPath(); for (let x = o - gap; x < w + gap; x += gap) { g.moveTo(x + (.32 + .06 * j) * u, y); g.ellipse(x, y, (.32 + .06 * j) * u, .06 * u, 0, 0, TAU); } g.fill(); }
    for (const [x, y, i] of [[-1.7, -2.15, 0], [1.9, -1.65, 1], [5.4, -2.3, 2], [-6, -1.8, 3]]) duck(X(x + .25 * sin(t * .4 + i)), Y(y + .05 * sin(t * 1.8 + i)), .27 * u, .1 * sin(t * 1.8 + i));
    // Poller, Stammplatz der Möwe
    shape('#ff4d3d', () => { const x = X(-2.35); g.moveTo(x - .16 * u, q0 - .1 * u); g.lineTo(x - .13 * u, q0 - .42 * u); g.lineTo(x - .27 * u, q0 - .46 * u); g.lineTo(x - .27 * u, q0 - .6 * u); g.lineTo(x + .27 * u, q0 - .6 * u); g.lineTo(x + .27 * u, q0 - .46 * u); g.lineTo(x + .13 * u, q0 - .42 * u); g.lineTo(x + .16 * u, q0 - .1 * u); });
  }

  // ---- Möwe: sitzt am Kai, fliegt mit, landet als letzter Tropfen auf dem Turm
  const roof = bendAt(N, tau), goUp = ease((T - 5) / 2), perch = lv ? 0 : ease((T - tGull + 1.3) / 1.3), scare = ease((T - drop + .15) / .7), home = ease((T - drop - (lv ? 1.3 : 3.4)) / (lv ? 1.3 : 1.9));
  let gx = lerp(-2.35, camX + min(2.3, half - .7) * sin(T * .62 + r), goUp), gy = lerp(.6, camY + 1.1 + .4 * sin(T * .9), goUp);
  gx = lerp(gx, lv ? 0 : c[N - 1].x + roof[0], perch); gy = lerp(gy, N + .1, perch) + 1.1 * sin(PI * perch) * (T < tGull ? 1 : 0);
  gx = lerp(gx, camX - dir * .9 + .3 * sin(T * 2), scare); gy = lerp(gy, camY + 1.5 + .2 * sin(T * 5), scare);
  gx = lerp(gx, -2.35, home); gy = lerp(gy, .6, home);
  const sits = T < 5 || home > .97 || (!lv && T > tGull && scare < .02);
  const gull = () => {
    const s = u * 1.05, px = X(gx), py = Y(gy); if (py < -s || py > h + s) return;
    const land = !lv && T > tGull && scare < .02 ? T - tGull : 9, sq = 1 - .22 * exp(-6 * land) * cos(16 * land), l = max(.8, lw * .85);
    g.save(); g.translate(px, py); g.rotate(!lv && sits && T > tGull && T < drop ? roof[1] : 0); g.scale(1 / sqrt(sq), sq);
    const flap = sits ? 1.15 : .15 + .6 * sin(t * (scare > 0 && home < .5 ? 15 : 9));
    for (const e of [-1, 1]) shape('#ff8a1f', () => g.ellipse(e * .12 * s, -.03 * s, .1 * s, .045 * s, 0, 0, TAU), l);
    for (const e of [-1, 1]) { g.save(); g.translate(e * .2 * s, -.42 * s); g.scale(e, 1); g.rotate(flap); const k = sits ? .72 : 1; shape(WHITE, () => { g.moveTo(0, -.1 * s); g.quadraticCurveTo(.36 * s * k, -.18 * s, .62 * s * k, .03 * s); g.quadraticCurveTo(.3 * s * k, .15 * s, 0, .13 * s); }, l); shape(INK, () => { g.moveTo(.62 * s * k, .03 * s); g.lineTo(.42 * s * k, -.08 * s); g.lineTo(.4 * s * k, .1 * s); }, 0); g.restore(); }
    shape(b, () => { g.moveTo(-.2 * s, -.07 * s); g.bezierCurveTo(-.33 * s, -.4 * s, -.2 * s, -.62 * s, 0, -.62 * s); g.bezierCurveTo(.2 * s, -.62 * s, .33 * s, -.4 * s, .2 * s, -.07 * s); }, l);
    shape(b, () => g.arc(0, -.72 * s, .25 * s, 0, TAU), l); shape(WHITE, () => g.ellipse(0, -.69 * s, .185 * s, .17 * s, 0, 0, TAU), l * .7);
    const wide = scare > 0 && home < 1; for (const e of [-1, 1]) { if (wide) { shape(WHITE, () => g.arc(e * .085 * s, -.76 * s, .085 * s, 0, TAU), l * .6); disc(INK, e * .085 * s, -.76 * s, .035 * s); } else { disc(INK, e * .08 * s, -.72 * s, .045 * s); g.strokeStyle = INK; g.lineWidth = l; g.beginPath(); g.moveTo(e * .02 * s, -.765 * s); g.lineTo(e * .14 * s, -.765 * s); g.stroke(); } }
    shape('#ff9d2e', () => { g.moveTo(-.075 * s, -.67 * s); g.lineTo(.075 * s, -.67 * s); g.lineTo(0, (wide ? -.5 : -.56) * s); }, l * .7);
    const helm = clamp((camY - 20) / 2); if (helm) { g.globalAlpha = helm; g.fillStyle = 'rgba(190,240,255,.25)'; g.strokeStyle = WHITE; g.lineWidth = l * 1.4; g.beginPath(); g.arc(0, -.73 * s, .36 * s, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -.73 * s, .27 * s, PI * 1.1, PI * 1.4); g.stroke(); g.globalAlpha = 1; }
    g.restore();
  };
  const front = lv ? over >= 0 : T > last; if (!front) gull();

  // ---- Rakete: hier hängt das Seil also dran. Kommt am Schluss herunter und haut nach dem Kippen ab.
  const come = ease((T - last - .5) / 1.6), off = max(0, T - tip - .5), sit = min(1.75, up * .25), rs = min(4.6, (up - 1.1 - sit) / 1.09); // Rakete passt samt Laterne ins Bild
  if (!lv && T > last + .4 && off < 3) {
    const ry = lerp(N + up + 3, N + sit, come) + .1 * sin(t * 2) + 3.2 * off * off, rx = X(camX - dir * min(half - rs * .19, 2.5)), py = Y(ry), jy = py - rs * .3 * u, jx = X(camX - dir * .15);
    if (py - rs * u < h && py + rs * u > -u * 9) {
      const pull = min(.5 + .12 * rs, sit + .3 * rs - 1.6); g.strokeStyle = INK; g.lineWidth = lw * 1.3; g.beginPath(); g.moveTo(jx, jy); g.lineTo(jx + .1 * u * sin(t * 2.2), jy + pull * u); g.stroke();
      const hx = jx + .1 * u * sin(t * 2.2), hy = jy + pull * u; g.strokeStyle = SUN; g.lineWidth = lw * 2.4; g.beginPath(); g.arc(hx, hy + .14 * u, .14 * u, -PI / 2, PI * .8); g.stroke();
      shape(SUN, () => { g.moveTo(rx, jy - .16 * u); g.lineTo(jx, jy - .06 * u); g.lineTo(jx, jy + .06 * u); g.lineTo(rx, jy + .16 * u); });
      g.save(); g.translate(rx, py); g.rotate(.03 * sin(t * 1.7)); g.scale(rs * u, rs * u);
      for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * .1, -.3); g.quadraticCurveTo(e * .24, -.18, e * .22, .05); g.lineTo(e * .1, -.03); g.closePath(); g.fillStyle = b; g.fill(); g.strokeStyle = INK; g.lineWidth = .02; g.stroke(); }
      flame(g, t, .55 + .5 * clamp(off), .01); kalkgrund(g, .012, { halo: .02 }); g.restore();
    }
  }

  // ---- Turm
  const ring = (d, k, wd, cx0, y0) => { // Ringwelle, k = hintere oder vordere Hälfte
    if (d <= 0 || d > .75) return; const q = 1 - (1 - d / .75) ** 2, R = (wd / 2 + 2.3 * q) * u;
    g.beginPath(); g.ellipse(X(cx0), Y(y0) - .08 * u, R, R * .26, 0, k ? 0 : PI, k ? PI : TAU); g.globalAlpha = min(1, (1 - q) * 5); g.strokeStyle = SUN; g.lineWidth = .4 * u * (1 - q) + .06 * u; g.stroke(); g.strokeStyle = WHITE; g.lineWidth = .18 * u * (1 - q) + .02 * u; g.stroke(); g.globalAlpha = 1;
  };
  const hits = []; for (let i = max(1, n - 2); i < n; i++) { const e = c[i], d = T - e.time; if (e.combo && d < 1) hits.push([e, d]); }
  const waves = (k) => { for (const [e, d] of hits) { const m = bendAt(e.i, tau)[0]; ring(d, k, e.wd, e.x + m, e.i); if (e.combo > 1) ring(d - .13, k, e.wd, e.x + m, e.i); if (e.combo > 2) ring(d - .26, k, e.wd, e.x + m, e.i); } };
  waves(0);
  let dip = 0;
  for (let j = 0; j < n; j++) {
    const e = c[j];
    if (T > breaks(e, last)) continue;
    if (j < camY - (h - base) / u - 2) continue;
    const depth = n - 1 - j, sq = depth < 5 ? 1 - .2 * exp(-7 * since) * cos(19 * since) * .55 ** depth : 1, d = T - e.time;
    let wd = e.wd; if (e.combo) { const q = clamp(d / .4); wd = lerp(e.before, e.wd, 1 - (1 - q) ** 3 * cos(q * 7)); }
    const [bx, rot] = bendAt(j + .5, tau); crate(e.x + bx, j + .5 * sq - dip, wd, e.paint, e.label, rot, e.land - e.x, sq); dip += 1 - sq;
  }
  waves(1);
  // Funken und Staub
  for (let i = max(0, n - 2); i < n; i++) {
    const e = c[i], d = T - e.time; if (d > .8) continue; const m = bendAt(e.i, tau)[0], k = 1 - d / .8;
    for (let s = 0; s < (e.combo ? 14 : 6); s++) {
      const side = s % 2 ? 1 : -1, q = hash(s, e.i), x0 = X(e.x + m + side * e.wd / 2);
      if (e.combo) { const px = x0 + side * (1 + 3.4 * q) * d * u, py = Y(e.i) - ((2 + 3.5 * hash(s, e.i + 9)) * d - 6 * d * d) * u, z = u * (.1 + .12 * q) * k; g.fillStyle = s % 3 ? SUN : WHITE; g.beginPath(); g.moveTo(px, py - 1.8 * z); g.lineTo(px + z, py); g.lineTo(px, py + 1.8 * z); g.lineTo(px - z, py); g.fill(); }
      else disc('#fff6e0', x0 + side * (.2 + 1.3 * q * sqrt(d)) * u, Y(e.i + .1 + .5 * q * d), u * .2 * k * (.6 + q));
    }
  }

  // Haken samt Container: Seil, Ladung, Greifbalken
  const hanger = (e, wd, hx, by, cx, cy, rot) => {
    const px = X(hx), py = Y(by + 1), ax = px + sin(rot) * u * .5, ay = py - .62 * u;
    g.strokeStyle = INK; g.lineWidth = lw * 1.5; g.beginPath(); g.moveTo(lerp(ax, w / 2, .4), -u); g.lineTo(ax, ay); g.lineTo(px - wd * .36 * u, py - .12 * u - rot * u * wd * .36); g.moveTo(ax, ay); g.lineTo(px + wd * .36 * u, py - .12 * u + rot * u * wd * .36); g.stroke();
    if (cx !== null) crate(cx, cy, wd, e.paint, e.label, rot);
    g.save(); g.translate(px, py - .1 * u); g.rotate(rot); shape(SUN, () => g.rect(-wd * .42 * u, -.1 * u, wd * .84 * u, .19 * u)); g.restore(); shape(b, () => g.arc(ax, ay, .2 * u, 0, TAU)); disc(WHITE, ax, ay, .08 * u);
  };
  // Schatten auf dem Turm als Zielhilfe
  const shadow = (at, wd, col) => {
    const l = max(top.x - top.wd / 2, at - wd / 2), rr = min(top.x + top.wd / 2, at + wd / 2); if (rr <= l) return;
    g.fillStyle = col; const m = sway, sy = Y(n), sh = .2 * u; g.beginPath(); g.moveTo(X(l + m), sy); g.lineTo(X(l + m) + .32 * u, sy - sh); g.lineTo(X(rr + m) + .32 * u, sy - sh); g.lineTo(X(rr + m), sy); g.fill();
  };
  // Container am Haken: pendelt, wird im Vorbeischwingen ausgeklinkt, fällt
  if (!lv && n < N) {
    const e = c[n], s0 = n ? c[n - 1].time + .02 : 0, rel = e.time - FALL, q = clamp((rel - T) / (rel - s0)), fall = clamp((T - rel) / FALL), A = min(1.65, half * .55);
    const off = T < rel ? e.swing * (A * sin(q * 1.5 * PI) + .6 * (1 - q)) : e.swing * .6 * (1 - fall) ** 2;
    const lift = (up + 1.5) * ease((q - .62) / .38), hy = n + hang, hx = (T < rel ? e.land + off : e.land + e.swing * (.6 - 1.6 * fall)) + sway * .75, vel = T < rel ? -e.swing * cos(q * 1.5 * PI) : -e.swing * (1 - fall);
    const y = T < rel ? hy + lift : n + hang * (1 - fall * fall), rot = vel * .13, by = T < rel ? y : hy + 5 * fall * fall;
    if (n && lift < 1) shadow(e.land + off, e.before, 'rgba(11,13,28,.45)');
    hanger(e, e.before, hx, by, e.land + off + (T < rel ? sway * .75 : sway * lerp(.75, 1, fall)), y + .5, rot);
  } else if (lv && lv.hang) {
    // Gespielt: genau über der Turmspitze gezeichnet, was man sieht, gilt auch
    const q = lv.hang, m = bendAt(n - .5, 0)[0], hy = n + hang;
    if (q.rel === null) {
      const at = top.x + q.off, come = ease(q.age / .3), y = hy + 1.2 * (1 - come), rot = clamp(q.vel / 8 + .5) * .24 - .12, near = abs(q.off) <= fang(n - 1);
      shadow(at, q.wd, near ? 'rgba(255,210,31,.85)' : 'rgba(11,13,28,.45)');
      hanger(q, q.wd, at + m, y, at + m, y + .5, rot);
    } else {
      const fall = clamp((T - q.rel) / FALL), snap = abs(q.off) <= fang(n - 1), x = lerp(q.land, snap ? top.x : q.land, fall) + m, y = n + hang * (1 - fall ** 1.6), jump = hy + .35 + 4 * fall * fall;
      shadow(q.land, q.wd, snap ? 'rgba(255,210,31,.85)' : 'rgba(11,13,28,.45)');
      hanger(q, q.wd, q.land + m, jump, null, 0, 0); // Greifer schnellt sofort hoch
      crate(x, y + .5, q.wd, q.paint, q.label);
      g.strokeStyle = WHITE; g.lineWidth = lw * 2; g.beginPath(); for (const e of [-1, 1]) for (const k of [-.25, .3]) { const sx = X(x + e * q.wd * .32 + k), sy = Y(y + 1.25); g.moveTo(sx, sy); g.lineTo(sx, sy - (.25 + .5 * fall) * u); } g.stroke();
    }
  }

  // Abgeschnittenes purzelt ins Hafenbecken, manchmal samt Ladung
  const loose = c.slice(max(1, n - 4), n); if (lv && lv.miss) loose.push(lv.miss); // der Fehlwurf fällt am Turm vorbei
  for (const e of loose) {
    const i = e.i; if (!e.cut) continue;
    const d = T - e.time, s = sign(e.miss), deep = -1.7 - .7 * hash(i, r), x0 = e.x + s * (e.wd / 2 + e.cut / 2), end = sqrt(2 * (i + .5 - deep) / G), vx = s * (.7 + .5 * hash(i, 3)), m = bendAt(i, 0)[0] * exp(-3 * d);
    if (d < end + .3) { g.save(); g.beginPath(); g.rect(0, 0, w, Y(deep)); g.clip(); crate(x0 + vx * d + m, i + .5 + .6 * d - G / 2 * d * d, e.cut, e.paint, '', s * 3.2 * d); if (e.cut > .4) for (let k = 0; k < 3; k++) { const y = i + .6 + (2 + k) * d - G / 2 * d * d; duck(X(x0 + s * (.5 + .7 * k) * d + m), Y(y), .25 * u, s * d * (3 + k)); } g.restore(); }
    splash(x0 + vx * end, deep, d - end, .55 + .5 * e.cut);
    if (d < .16 && !e.frei) { g.strokeStyle = WHITE; g.lineWidth = lw * 2.4 * (1 - d / .16); const x = X(e.x + s * e.wd / 2 + sway); g.beginPath(); g.moveTo(x, Y(i - .3)); g.lineTo(x, Y(i + 1.4)); g.stroke(); }
  }
  // Einsturz: alles regnet vor die Kaimauer, einiges treibt noch bis in die nächste Runde
  const wreck = ({ c, dir }, T, r, end0 = c[N - 1].time, keep = ROUND) => {
    const sunk = [];
    for (const e of c) {
      const j = e.i, broke = breaks(e, end0), d = T - broke; if (d < 0) continue;
      const s = broke - end0 - 3.6, v = min(1.03, (j + .5) / max(1, fallN - 1)), bend = dir * 1.45 * s * s, deep = -1.45 - 1.5 * hash(j, r + 5), end = sqrt(2 * (j + .5 - deep) / ((lv ? max(9, 1.8 * j) : G2) * (.72 + .4 * hash(j, r + 7))));
      const x0 = e.x + bend * v ** 6, x1 = dir * lerp(-.8, 1, hash(j, r + 6)) * min(half, 6), rot = bend * 6 * v ** 5 / max(1, fallN - 1) + dir * (.5 + 1.6 * hash(j, 8)) * d;
      if (d < end + .25) sunk.push([deep, () => { const wet = j + .5 - (j + .5 - deep) * (d / end) ** 2 - 2 < deep && low; if (wet) { g.save(); g.beginPath(); g.rect(0, 0, w, Y(deep)); g.clip(); } crate(lerp(x0, x1, d / end), j + .5 - (j + .5 - deep) * (d / end) ** 2, e.wd, e.paint, e.label, rot, e.land - e.x); if (wet) g.restore(); }]);
      else if (low && hash(j, r + 9) < .25) {
        const q = d - end - .35, lift = ease(q / .7) * (1 - ease((T - keep - .8 - 2.4 * hash(j, 12)) / 1.1)), x = x1 + .12 * dir * q, bob = .06 * sin(T * 2.1 + j);
        if (lift > 0) sunk.push([deep, () => { g.save(); g.beginPath(); g.rect(0, 0, w, Y(deep)); g.clip(); crate(x, deep - 1.1 + 1.22 * lift + bob, e.wd, e.paint, e.label, (hash(j, 14) - .5) * .5 + .05 * sin(T * 1.6 + j), e.land - e.x); g.restore(); g.fillStyle = '#d9f3ff'; g.beginPath(); g.ellipse(X(x + .1), Y(deep), (e.wd * .5 + .3) * u * lift, .08 * u, 0, 0, TAU); g.fill(); }]);
      }
      if (d > end && d < end + 1.1) sunk.push([deep, () => splash(x1, deep, d - end, .6 + .2 * e.wd)]);
    }
    sunk.sort((p, q) => q[0] - p[0]).forEach((q) => q[1]());
  };
  if (lv) { if (T > drop) wreck(lv, T, r, last, 1e9); }
  else if (T > drop) wreck(st.game, T, r); else if (T < 6) wreck(st.old, T + ROUND, (r + 1439) % 1440);
  if (front) gull();

  // Norddeutsches Lob, trocken
  for (let i = max(1, n - 1); i < n; i++) {
    const e = c[i], d = T - e.time, txt = e.combo ? CHEER[min(4, e.combo - 1)] + (lv ? ' +' + (1 + e.bonus) : '') : e.cut > .55 ? 'Ups.' : ''; if (!txt || d > .95) continue;
    const pop = 1 + .5 * exp(-9 * d) * -cos(14 * d), fs = min(u * (.62 + .1 * min(4, e.combo)), w * .13) * pop, x = X(e.x + sway), y = Y(i + 1.45 + .45 * ease(d));
    g.globalAlpha = clamp((.95 - d) * 5); font(fs); g.lineWidth = fs * .26; g.strokeStyle = INK; g.strokeText(txt, x, y); g.fillStyle = e.combo ? SUN : WHITE; g.fillText(txt, x, y); g.globalAlpha = 1;
  }

  // Zähler: Höhe in Containern, rauscht beim Einsturz wieder herunter
  if (!lv) {
    const num = String(T > drop ? round(camY) : n), fs = max(12, min(w * .2, h * .17)) * (1 + (n && T < tip ? .22 * exp(-8 * since) : 0));
    font(fs); g.textAlign = 'right'; g.lineWidth = fs * .2; g.strokeStyle = INK; const aside = dir < 0 && half < 5.5 && up < 7 ? ease((T - last - .4) / 1) * (1 - ease((T - drop - .4) / 1.4)) : 0; // macht auf der Kachel der Rakete Platz
    const nx = lerp(w - fs * .22, fs * 1.55, aside), ny = max(12, min(w * .2, h * .17)) * .62; g.strokeText(num, nx, ny); g.fillStyle = top && top.combo && since < .5 ? SUN : WHITE; g.fillText(num, nx, ny);
  } else {
    // Gespielt: Punkte groß oben rechts, am Ende in die Mitte
    const say = (txt, x, y, size, col, align = 'center', platz = w * .94) => { font(size); const fit = min(1, platz / g.measureText(txt).width); if (fit < 1) font(size * fit); g.textAlign = align; g.lineWidth = size * fit * .22; g.strokeStyle = INK; g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y); };
    const fs = max(12, min(w * .2, h * .17)), small = max(9, min(w * .07, h * .055)), end = ease((over - 2.1) / .35), pop = 1 + (n > 1 && over < 0 ? .22 * exp(-8 * since) : 0);
    if (end < 1) {
      g.globalAlpha = 1 - end; say(String(lv.total), w - fs * .22, fs * .62, fs * pop, top.combo && since < .5 ? SUN : WHITE, 'right');
      if (lv.best) say('Rekord ' + max(lv.best, lv.total), w - fs * .22, fs * 1.2 + small * .3, small * .75, lv.total > lv.best ? SUN : WHITE, 'right');
      g.globalAlpha = 1;
    }
    // Anleitung über den ersten Containern, dann der Countdown für Trödler
    const q = lv.hang;
    if (q && q.rel === null) {
      const y = Y(n + 1.05);
      if (n < 3 && since > .9) say(n < 2 ? 'Drück: fallen lassen!' : 'Jetzt genau drauf!', w * .03, h * .1, small * (2 + .08 * sin(t * 6)), n < 2 ? SUN : WHITE, 'left', w * .72); // oben links ist immer frei
      if (q.age > AUTO - 3) say('Kran lässt los: ' + max(1, Math.ceil(AUTO - q.age)), w / 2, y, small * 1.5, '#ff7a5c');
    }
    if (over >= 0 && over < 1.3) say('Daneben!', w / 2, h * .3, small * 2 * (1 + .4 * exp(-9 * over) * -cos(14 * over)), WHITE);
    if (end > 0) {
      const z = (.6 + .4 * end) * (1 + .03 * sin(t * 2.4)), big = max(14, min(w * .34, h * .24));
      g.globalAlpha = end;
      say(lv.hoch ? 'REKORD!' : 'Platsch.', w / 2, h * .1, small * 2 * z, lv.hoch ? SUN : WHITE);
      say(String(lv.total), w / 2, h * .27, big * z, lv.hoch ? SUN : WHITE);
      say(n === 2 ? '1 Stockwerk' : n - 1 + ' Stockwerke', w / 2, h * .42, small * 1.1, WHITE);
      g.globalAlpha = 1;
    }
  }
  g.restore();
}

export default { stapel: { name: 'Container-Turm', spiel, colors: ['#3a22a8', '#ff2f6e'], draw: stapel } };
