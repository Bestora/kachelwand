// Schwammhirn: Motive nach dem Vereins-Badge „badge-schwammintelligenz“ (Grafik, LED-Positionen, Animationen).
import { TAU, mix, fill, hash, asset } from './kit.js';

const BW = 1402, BH = 1170; // Maße der Vorlage schwammhirn.svg, alle Hirn-Koordinaten sind darin
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Die 110 LEDs aus firmware/led_map.h, von der Platine auf die Vorlage umgerechnet: x, y, Hirnareal
const RAW = [753,480,3,758,332,3,660,433,3,28,457,0,88,386,0,791,26,3,923,31,3,1308,738,5,1215,795,5,941,1135,4,577,548,1,879,351,3,615,356,3,116,491,0,181,328,0,719,64,3,1033,69,3,1368,652,5,1220,872,5,897,1092,4,446,615,1,874,437,3,539,447,0,55,572,0,115,271,0,642,31,3,1082,136,3,1341,547,5,1149,939,5,918,1035,4,380,725,1,852,528,3,989,337,3,116,629,0,220,213,0,516,50,3,1186,164,3,1352,446,5,1023,977,4,864,1025,4,528,691,1,863,633,2,1017,432,3,456,509,0,297,132,0,417,79,0,1225,241,3,1286,312,5,1039,910,4,869,978,4,682,581,1,945,557,3,1104,384,3,341,577,0,149,701,0,533,108,3,1137,212,3,1275,418,5,929,906,4,814,968,4,759,643,2,1055,556,5,1137,489,5,363,462,0,264,711,0,423,146,0,1000,188,3,1247,508,5,924,815,4,819,911,4,605,720,1,1072,666,5,1198,327,3,385,328,0,259,625,0,341,218,0,626,93,3,1280,637,5,1012,824,4,858,868,4,506,787,1,951,719,4,1066,274,3,489,371,0,171,562,0,473,256,0,555,189,3,956,107,3,1094,781,5,754,911,2,534,863,1,841,758,4,890,241,3,538,304,3,253,505,0,269,285,0,659,174,3,851,160,3,1171,604,5,759,849,2,627,815,1,726,729,2,753,213,3,654,261,3,193,424,0,308,400,0,730,131,3,846,88,3,1165,709,5,1121,858,5];
const N = RAW.length / 3, LX = RAW.filter((_, i) => i % 3 === 0), LY = RAW.filter((_, i) => i % 3 === 1), LA = RAW.filter((_, i) => i % 3 === 2);
const AREAS = [[264, 457], [550, 787], [737, 853], [802, 294], [869, 887], [1297, 781]];
// Je LED die drei nächsten Nachbarn, dazu jede Verbindung einmal
const NEAR = LX.map((x, i) => LX.map((q, j) => [Math.hypot(q - x, LY[j] - LY[i]), j]).sort((p, q) => p[0] - q[0]).slice(1, 4).map((p) => p[1]));
const LINKS = NEAR.flatMap((l, i) => l.filter((j) => i < j || !NEAR[j].includes(i)).map((j) => [i, j]));

/* ---------- Hirn und LEDs zeichnen ---------- */
const PAD = 60, brains = new Map(), dots = new Map();
/** Hirn mit weißem Rand, einmal je Größe gerastert; mit wet als vollgesogene blaue Fassung. */
function brain(width, wet = false) {
  const img = asset('schwammhirn.svg'); if (!img) return null;
  const w = Math.max(48, Math.ceil(width / 24) * 24), key = w + (wet ? 'n' : '');
  let c = brains.get(key); if (c) return c;
  const s = w / BW, p = PAD * s, W = Math.ceil(w + p * 2), H = Math.ceil(BH * s + p * 2);
  const plain = canvas(W, H), q = plain.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(img, p, p, w, BH * s);
  const ink = (src, color) => { const m = canvas(W, H), e = m.getContext('2d'); e.drawImage(src, 0, 0); e.globalCompositeOperation = 'source-atop'; e.fillStyle = color; e.fillRect(0, 0, W, H); return m; };
  const white = ink(plain, '#ffffff');
  c = canvas(W, H); const g = c.getContext('2d'), r = Math.max(1.5, 26 * s);
  for (let i = 0; i < 16; i++) g.drawImage(white, Math.cos(i * TAU / 16) * r, Math.sin(i * TAU / 16) * r);
  if (wet) { // Gelbtöne nach Helligkeit in Blautöne umsetzen, damit Furchen und Poren sichtbar bleiben
    const d = q.getImageData(0, 0, W, H), o = d.data;
    for (let i = 0; i < o.length; i += 4) if (o[i + 3]) { const m = clamp((o[i + 1] - 179) / 35); o[i] = 0 + 120 * m; o[i + 1] = 128 + 104 * m; o[i + 2] = 214 + 41 * m; }
    q.putImageData(d, 0, 0);
  }
  g.drawImage(plain, 0, 0);
  if (brains.size > 11) brains.delete(brains.keys().next().value);
  brains.set(key, c); return c;
}
const putBrain = (g, c) => g.drawImage(c, -PAD, -PAD, BW + PAD * 2, BH + PAD * 2);
function dot(color) { // Leuchtpunkt: weicher Hof, satter Ring, weißer Kern
  let c = dots.get(color); if (c) return c;
  c = canvas(64, 64); const g = c.getContext('2d'), G = g.createRadialGradient(32, 32, 12, 32, 32, 32), soft = mix(color, color, 0).replace('rgb', 'rgba');
  G.addColorStop(0, soft.replace(')', ',.75)')); G.addColorStop(1, soft.replace(')', ',0)')); g.fillStyle = G; g.fillRect(0, 0, 64, 64);
  disc(g, 32, 32, 18, color); disc(g, 32, 32, 10.7, '#ffffff');
  if (dots.size > 11) dots.delete(dots.keys().next().value);
  dots.set(color, c); return c;
}
/** Zeichnet LEDs (v = Helligkeit 0..1) und Blitze zwischen leuchtenden Nachbarn, in Hirn-Koordinaten. */
function lights(g, v, color, big = 1) {
  g.lineCap = 'butt';
  for (const [lo, hi] of [[.3, .62], [.62, 2]]) {
    g.beginPath(); let any = false;
    for (const [i, j] of LINKS) { const m = Math.min(v[i], v[j]); if (m < lo || m >= hi) continue; any = true;
      const dx = LX[j] - LX[i], dy = LY[j] - LY[i], k = (hash(i, j) - .5) * .5; // Knick wie bei einem Blitz
      g.moveTo(LX[i], LY[i]); g.lineTo(LX[i] + dx * .42 - dy * k, LY[i] + dy * .42 + dx * k); g.lineTo(LX[i] + dx * .58 + dy * k * .5, LY[i] + dy * .58 - dx * k * .5); g.lineTo(LX[j], LY[j]); }
    if (!any) continue;
    g.globalAlpha = Math.min(1, lo + .32); g.strokeStyle = color; g.lineWidth = 24 * big; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 9 * big; g.stroke();
  }
  const c = dot(color);
  for (let i = 0; i < N; i++) { const e = v[i]; if (e < .04) continue; g.globalAlpha = Math.min(1, e * 1.6); const r = (34 + 52 * Math.min(1, e)) * big; g.drawImage(c, LX[i] - r, LY[i] - r, r * 2, r * 2); }
  g.globalAlpha = 1;
}

/* ---------- Animationen der Firmware, nur aus der Zeit berechnet ---------- */
const glow = (age, hold = 0, fall = 1.1) => age < 0 ? 0 : age < .14 ? age / .14 : Math.max(0, 1 - Math.max(0, age - .14 - hold) / fall);
const ring = (v, x, y, r, amp, width = 150) => { if (amp > 0) for (let i = 0; i < N; i++) { const k = (1 - Math.abs(Math.hypot(LX[i] - x, LY[i] - y) - r) / width) * amp * 1.5; if (k > v[i]) v[i] = Math.min(1, k); } };
const up = (v, i, k) => { if (k > v[i]) v[i] = k; };
function neurons(v, t, seed, chance = .24) { // einzelne Neuronen feuern und stecken ihre Nachbarn an
  for (let i = 0; i < N; i++) { const T = t / 4 + hash(i, 7), k = Math.floor(T);
    for (const q of [k, k - 1]) if (hash(q % 4093 + seed * 31, i) < chance) { const age = (T - q) * 4; up(v, i, glow(age)); for (const j of NEAR[i]) up(v, j, glow(age - .3) * .8); } }
}
function pulse(v, t, seed) { // Ringwelle von einer LED aus
  const k = Math.floor(t / 2.6); for (const q of [k, k - 1]) { const o = Math.floor(hash(q % 4093, 3 + seed) * N), age = t - q * 2.6; ring(v, LX[o], LY[o], age * 620, 1 - age / 2.6); }
}
function cortex(v, t, seed) { // ein Hirnareal leuchtet auf, eine schwächere Welle läuft in den Rest
  const k = Math.floor(t / 3.2), age = t - k * 3.2, a = (k + seed) % 6;
  ring(v, ...AREAS[a], (age - .5) * 560, age > .5 ? .5 * (1 - age / 3.2) : 0, 120);
  for (let i = 0; i < N; i++) if (LA[i] === a) up(v, i, glow(age - hash(i, k % 97) * .4, .6, 1.2));
}
function radar(v, t) { // kreisender Strahl mit Nachleuchten, dazu der Herzschlag-Ring
  const s = t * 1.35 % TAU;
  for (let i = 0; i < N; i++) { const d = ((s - Math.atan2(LY[i] - 500, LX[i] - 725)) % TAU + TAU) % TAU; up(v, i, d > TAU - .12 ? 1 - (TAU - d) / .12 : Math.max(0, 1 - d / 1.25)); }
  const age = t % 2.3; ring(v, 725, 500, age * 520, .55 * (1 - age / 1.8), 110);
}
const FONT = { M: [127, 2, 12, 2, 127], O: [62, 65, 65, 65, 62], I: [0, 65, 127, 65, 0], N: [127, 4, 8, 16, 127] };
const TEXT = [...'MOIN'].flatMap((c) => [...FONT[c], 0]);
function text(v, t) { // Laufschrift, wie auf dem Badge an den LED-Positionen abgetastet
  const z = 108; for (let i = 0; i < N; i++) { const x = (LX[i] - BW) / z + t * 3.6, y = (LY[i] - 60) / z, c = Math.floor(x), r = Math.floor(y); if (r >= 0 && r < 7 && c >= 0 && TEXT[c] >> r & 1) up(v, i, 1); }
}
const MODES = [neurons, pulse, cortex, text, radar], TURN = 10;
function badge(v, t, seed) { // alle Hirne laufen im selben Modus, wie Badges in Reichweite
  const k = Math.floor(t / TURN), T = t - k * TURN, mode = MODES[k % MODES.length], share = ease(Math.min(T, TURN - T) / .7);
  v.fill(0); mode(v, mode === text ? T : t % 7200, seed); for (let i = 0; i < N; i++) v[i] *= share;
}

/** Verteilt Hirne auf die Fläche: eins je Kachel, sonst so viele, wie nebeneinander und untereinander passen. */
function layout(w, h, fw, fh) {
  const b = Math.min(w * fw, h * fh * 1.2), cols = Math.max(1, Math.floor(w / b / 1.02)), rows = Math.max(1, Math.floor(h / (b / 1.2) / 1.04));
  return { b: Math.min(w / cols * fw, h / rows * fh * 1.2), cols, rows };
}

/* ---------- Motiv 1 ---------- */
const HOP = 7; // alle 7 s läuft eine Welle durch das ganze Netz
function schwammhirn(g, w, h, t, [a, b], st) {
  const { b: bw, cols, rows } = layout(w, h, .93, .9), s = bw / BW, n = cols * rows, m = Math.min(w, h);
  if (st.key !== `${w}|${h}|${a}`) { // Schwammporen im Hintergrund, einmal gezeichnet
    st.key = `${w}|${h}|${a}`; st.bg = canvas(w, h); const q = st.bg.getContext('2d'), cell = m * .3; fill(q, w, h, a);
    for (let y = 0; y * cell < h + cell; y++) for (let x = 0; x * cell < w + cell; x++) disc(q, (x + hash(x, y + 9) * .7) * cell, (y + hash(x + 9, y) * .7) * cell, cell * (.12 + .3 * hash(x, y)), mix(a, '#ffffff', .13));
  }
  g.save(); g.drawImage(st.bg, 0, 0);
  const pos = (i) => { const r = Math.floor(i / cols), c = r & 1 ? cols - 1 - i % cols : i % cols; return [(c + .5) * w / cols, (r + .5) * h / rows]; };
  // Netz: Welle läuft im Wechsel vor und zurück durch die Hirne und springt dazwischen als Puls über
  const lap = Math.floor(t / HOP), T = t - lap * HOP, lag = Math.min(1.5, 4.6 / n), order = (i) => lap & 1 ? n - 1 - i : i;
  st.v ||= new Float32Array(N);
  const img = brain(bw); if (!img) { g.restore(); return; }
  for (let i = 0; i < n; i++) {
    const [x, y] = pos(i), br = Math.sin(t * 1.15 + i * 1.7), step = order(i); badge(st.v, t, i);
    if (n > 1) { const age = T - .2 - step * lag, from = order(Math.max(0, step - 1)), p = pos(from), q = step ? p : [x - w, y], o = Math.hypot(q[0] - x, q[1] - y) || 1;
      if (age > 0) ring(st.v, BW / 2 + (q[0] - x) / o * 640, BH / 2 + (q[1] - y) / o * 480, age * 900, 1 - age / 1.9, 130); }
    g.save(); g.translate(x, y + Math.sin(t * .8 + i * 2.3) * bw * .008); g.scale(s * (.985 + br * .018), s * (.985 - br * .022)); g.translate(-BW / 2, -BH / 2);
    putBrain(g, img); lights(g, st.v, b); g.restore();
  }
  for (let i = 0; i + 1 < n; i++) { // Pulse im Bogen von Hirn zu Hirn
    const e = (T - .2 - (i + 1) * lag + .75) / .85; if (e <= 0 || e >= 1.25) continue;
    const [x0, y0] = pos(order(i)), [x1, y1] = pos(order(i + 1)), side = Math.abs(x1 - x0) > 1, ax = side ? (x1 - x0) * .3 : bw * .3, ay = side ? -bw * .3 : (y1 - y0) * .28;
    const P = side ? [x0 + ax, y0 + ay * .75, (x0 + x1) / 2, y0 + ay * 1.6, x1 - ax, y1 + ay * .75] : [x0 + ax, y0 + ay, x0 + ax * 1.7, (y0 + y1) / 2, x1 + ax, y1 - ay];
    for (let k = 8; k >= 0; k--) { const q = e - k * .035; if (q < 0 || q > 1) continue; const u = 1 - q, r = bw * .062 * (1 - k * .085); g.drawImage(dot(b), u * u * P[0] + 2 * u * q * P[2] + q * q * P[4] - r, u * u * P[1] + 2 * u * q * P[3] + q * q * P[5] - r, r * 2, r * 2); }
  }
  g.restore();
}

/* ---------- Motiv 2 ---------- */
/** Fontäne wie beim Wal: zwei Bögen aus Tropfen, die links und rechts vom Hirn ins Meer fallen. */
function fountain(g, x, top, size, line, T) {
  const G = size * 1.5, peak = clamp(top * .86, size * .14, size * .55), V = Math.sqrt(2 * G * peak), fly = V / G + Math.sqrt(2 * (peak + line - top) / G);
  if (T < 0 || T > fly + 1.8) return;
  for (const white of [false, true]) { g.fillStyle = white ? '#ffffff' : '#19c3ff'; g.beginPath(); for (let j = 0; j < 60; j++) {
    const age = T - j * .028; if (white !== (j % 3 === 0) || age < 0 || age > fly) continue;
    const f = .82 + .18 * hash(j, 13), dir = (j & 1 ? 1 : -1) * (.5 + .16 * hash(j, 11)), r = size * (.02 + .02 * hash(j, 12));
    const vy = -V * f + G * age, px = x + dir * size * age / fly * 1.12, py = top - V * f * age + G * age * age / 2; if (py > line) continue;
    const q = Math.atan2(vy, dir * size / fly), l = r * (1 + 1.6 * Math.min(1, Math.abs(vy) / V)); // Tropfen mit Schweif gegen die Flugrichtung
    g.moveTo(px + Math.cos(q - TAU / 4) * r, py + Math.sin(q - TAU / 4) * r); g.arc(px, py, r, q - TAU / 4, q + TAU / 4); g.lineTo(px - Math.cos(q) * l * 1.5, py - Math.sin(q) * l * 1.5); g.closePath();
  } g.fill(); }
}
const DIP = 13, FULL = 6.6, SQUEEZE = 7.8; // vollsaugen, prall stehen, ausquetschen
function hirnflut(g, w, h, t, [a, b], st) {
  const { b: bw0, cols, rows } = layout(w, h, .84, .68), m = Math.min(w, h), line = rows > 1 ? h / rows * .68 : h * .66;
  const deep = mix(b, '#000a3c', .3), lamp = '#ff2d55';
  const wave = (x, k) => (Math.sin(x / m * 5.2 + t * .9 + k) + .5 * Math.sin(x / m * 9.1 - t * .7 + k * 2)) * m * .018;
  const surf = (y, k) => { g.beginPath(); g.moveTo(-m, h + m); for (let i = 0; i <= 60; i++) { const x = -m * .05 + (w + m * .1) * i / 60; g.lineTo(x, y + wave(x, k)); } g.lineTo(w + m, h + m); g.closePath(); };
  fill(g, w, line + m * .04, a); g.save(); g.lineJoin = g.lineCap = 'round';
  // Wolkenbänder am Himmel, dann die See in zwei Tönen
  g.strokeStyle = mix(a, '#ffffff', .24); g.lineWidth = m * .05; g.beginPath();
  for (let i = 0; i * m * .9 < w + m; i++) { const x = ((i * m * .9 + t * m * .012) % (w + m * 1.4)) - m * .6, y = line * (.14 + .34 * hash(i, 2)); g.moveTo(x, y); g.lineTo(x + m * (.2 + .25 * hash(i, 5)), y); }
  g.stroke();
  surf(line, 0); g.fillStyle = b; g.fill();
  surf(line + (h - line) * .55, 2); g.fillStyle = deep; g.fill();
  st.v ||= new Float32Array(N); const front = [];
  for (let i = 0; i < cols * rows; i++) {
    const c = i % cols, r = Math.floor(i / cols), under = r > 0, f = t / DIP + (i ? hash(i, 6) * .3 + i * .37 : 0), k = Math.floor(f), T = (f - k) * DIP;
    const level = T < FULL ? ease(T / FULL) : T < SQUEEZE + .2 ? 1 : 1 - ease((T - SQUEEZE - .2) / 1.7);
    // Quetschen: kurz platt, dann federt der Schwamm nach
    const sq = T < SQUEEZE ? 0 : T < SQUEEZE + 1.5 ? ease((T - SQUEEZE) / .5) : Math.exp(-(T - SQUEEZE - 1.5) * 1.5) * Math.cos((T - SQUEEZE - 1.5) * 5);
    const size = bw0 * (i ? .82 + .16 * hash(i, 8) : 1) * (.93 + .08 * level), s = size / BW, sx = s * (1 + sq * .11), sy = s * (1 - sq * .2);
    const x = (c + .5) * w / cols + Math.sin(t * .23 + i * 2) * m * .02, y = (under ? (r + .52) * h / rows : line - size * .09) + level * size * .055 + Math.sin(t * .95 + i * 1.8) * m * .014 + sq * size * .03;
    const topY = y - BH / 2 * sy;
    front.push({ x, y, size, T, topY, under, i, k });
    const dry = brain(bw0), full = brain(bw0, true); if (!dry) continue;
    if (!under) fountain(g, x + size * .02, topY + size * .05, size, line, T - SQUEEZE - .1);
    g.save(); g.translate(x, y); g.scale(sx, sy); g.translate(-BW / 2, -BH / 2);
    const wl = BH + 40 - level * (BH + 110), cut = clamp((wl + 40 + PAD) / (BH + PAD * 2)); // trocken nur bis knapp unter den Pegel
    if (cut > 0) g.drawImage(dry, 0, 0, dry.width, dry.height * cut, -PAD, -PAD, BW + PAD * 2, (BH + PAD * 2) * cut);
    if (level > .99) putBrain(g, full);
    else if (level > .01) {
      g.save(); g.beginPath(); g.moveTo(-PAD, BH + PAD); const top = (q) => wl + Math.sin(q / 150 + t * 2.1) * 24;
      for (let q = -PAD; q <= BW + PAD; q += 50) g.lineTo(q, top(q)); g.lineTo(BW + PAD, BH + PAD); g.closePath(); g.clip(); putBrain(g, full); g.restore();
    }
    // Neuronen erwachen, sobald das Wasser sie erreicht
    st.v.fill(0); neurons(st.v, t % 7200, i, .1 + .2 * level);
    for (let j = 0; j < N; j++) { const dip = clamp((LY[j] - wl) / 130); st.v[j] = Math.max(st.v[j] * dip, dip > 0 && dip < 1 ? Math.sin(dip * Math.PI) * .8 : 0); }
    lights(g, st.v, lamp); g.restore();
  }
  // Gischt vor den Hirnen
  g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(2, m * .017); g.beginPath();
  for (let i = 0; i <= 60; i++) { const x = -m * .05 + (w + m * .1) * i / 60; g.lineTo(x, line + wave(x, 0)); } g.stroke();
  for (const { x, y, size, T, topY, under, i, k } of front) {
    const z = size * .024;
    // Beim Vollsaugen steigt Luft aus den Poren auf
    for (let j = 0; j < 9; j++) { const age = T - .3 - j * .62, y0 = y + size * .3, end = under ? topY - size * .12 : line + m * .05; if (age < 0 || T > FULL + 2) continue;
      const by = y0 - age * size * .16, bx = x + (hash(j, k % 97 + i) - .5) * size * .95 + Math.sin(age * 3 + j) * z; if (by < end) continue;
      g.strokeStyle = '#ffffff'; g.lineWidth = z * .5; g.beginPath(); g.arc(bx, by, z * (.7 + hash(j, 3)), 0, TAU); g.stroke(); }
    // Unter Wasser quetscht es Blasen heraus
    if (under) for (let j = 0; j < 20; j++) {
      const age = T - SQUEEZE - .15 - j * .05, by = topY - age * size * (.2 + hash(j, 13) * .12); if (age < 0 || by < line + m * .06) continue;
      g.lineWidth = z * .5; g.beginPath(); g.arc(x + (hash(j, 11) - .5) * size * (.2 + .5 * Math.min(1, age)), by, z * (.7 + hash(j, 12) * 1.1), 0, TAU); g.stroke();
    }
  }
  g.restore();
}

export default {
  schwammhirn: { name: 'Schwammhirn', colors: ['#4b22c4', '#ff1f6b'], draw: schwammhirn },
  hirnflut: { name: 'Hirnflut', colors: ['#ff5a47', '#1766d6'], draw: hirnflut },
};
