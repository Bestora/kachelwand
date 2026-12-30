// 12MIN.ME: Stoppuhr mit Sprechblasen-Zipfel, Vortrags-Countdown, Ablauf, Bühne, IGNITE und Sprüche.
// Logo und Schrift sind eigene Pfade nach der Vorlage; die übrigen Zeichen folgen der Schrift des Logos.
import { TAU, fill, mix, hash } from './kit.js';

const { sin, cos, abs, min, max, floor, ceil, hypot, atan2, sqrt, PI } = Math;
const KORALLE = '#f55544', GRAU = '#333333', WEISS = '#ffffff', GELB = '#ffc83d', TUERKIS = '#2fb5a8', INK = '#2b2426';
const eng = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = (v) => { v = eng(v); return v * v * (3 - 2 * v); };
const kreis = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
/** Fläche mit Kontur */
const form = (g, c, l, weg) => { g.beginPath(); weg(); if (c) { g.fillStyle = c; g.fill(); } if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
/** Zwischenbild je Fläche; neu, sobald sich Größe oder Farben (art) ändern */
function vorrat(st, art, key, w, h, malen) {
  if (st.art !== art) { st.art = art; st.bilder = new Map(); }
  let c = st.bilder.get(key); if (!c) { c = document.createElement('canvas'); c.width = max(1, ceil(w)); c.height = max(1, ceil(h)); malen(c.getContext('2d')); st.bilder.set(key, c); }
  return c;
}
/** Linienzug, wahlweise mit Kontur */
const zug = (g, c, l, rand, weg) => { g.beginPath(); weg(); if (rand) { g.strokeStyle = INK; g.lineWidth = l + rand * 2; g.stroke(); } g.strokeStyle = c; g.lineWidth = l; g.stroke(); };

/* ---------- Schrift: Mittellinien, Versalhöhe 28. V/H = Viertelbogen, der senkrecht/waagerecht beginnt, m = stumpfer Ansatz an einem anderen Strich ---------- */
const O = 'M0,14 L0,5.5 V5.5,0 H11,5.5 L11,22.5 V5.5,28 H0,22.5 L0,14', N = 'M0,28 L0,5.5 V5.5,0 H11,5.5 L11,28', U = 'M0,0 L0,22.5 V5.5,28 H11,22.5 L11,0';
const A = N + ' m0,16.5 L9.5,16.5', PUNKTE = ' M1.9,-7.4 L1.9,-7.3 M9.1,-7.4 L9.1,-7.3';
const ZEICHEN = {
  A, N, O, U, 'Ä': A + PUNKTE, 'Ö': O + PUNKTE, 'Ü': U + PUNKTE,
  B: 'M0,0 L5.5,0 H10.4,6.8 V5.5,13.7 H11,20.9 V5.5,28 L0,28 L0,0 m0,13.7 L5.5,13.7', C: 'M11,7.5 L11,5.5 V5.5,0 H0,5.5 L0,22.5 V5.5,28 H11,22.5 L11,20.5',
  D: 'M0,0 L5.5,0 H11,5.5 L11,22.5 V5.5,28 L0,28 L0,0', E: 'M11,0 L0,0 L0,28 L11,28 m0,14 L11,14', F: 'M11,0 L0,0 L0,28 m0,14 L9,14',
  G: 'M11,7.5 L11,5.5 V5.5,0 H0,5.5 L0,22.5 V5.5,28 H11,22.5 L11,15 L7.5,15', H: 'M0,0 L0,28 M11,0 L11,28 m0,14 L9.5,14', I: 'M0,0 L0,28', J: 'M9.5,0 L9.5,23 V4.7,28 H0,23 L0,21',
  K: 'M0,0 L0,28 M10.5,0 L10.5,6.5 L2.5,14 L10.5,21.5 L10.5,28 m0,14 L2.5,14', L: 'M0,0 L0,28 L10,28', M: 'M0,28 L0,5.6 V5.55,0 H11.1,5.6 L11.1,28 m11.1,5.6 V16.65,0 H22.2,5.6 L22.2,28',
  P: 'M0,28 L0,0 L5.5,0 H11,7.5 V5.5,15 L1.5,15', Q: O + ' M7,20.5 L11.5,29', R: 'M0,28 L0,0 L5.5,0 H11,7.2 V5.5,14.4 L1.5,14.4 m5.5,14.4 H11,19.9 L11,28', S: 'M11,7.5 L11,5.5 V5.5,0 H0,6.9 V5.5,13.8 H11,20.9 V5.5,28 H0,22.5 L0,20.5',
  T: 'M0,0 L11,0 m5.5,0 L5.5,28', V: 'M0,0 L0,9 L5.5,28 L11,9 L11,0', W: 'M0,0 L0,22.4 V5.55,28 H11.1,22.4 L11.1,0 m11.1,22.4 V16.65,28 H22.2,22.4 L22.2,0', X: 'M0,0 L0,6 L11,22 L11,28 M11,0 L11,6 L0,22 L0,28',
  Y: 'M0,0 L0,8.5 V5.5,14 H11,8.5 L11,0 m5.5,14 L5.5,28', Z: 'M0,0 L11,0 L11,5.5 L0,22.5 L0,28 L11,28', 'ß': 'M0,28 L0,5.5 V5.5,0 H10,6.5 V6.5,13 H11,20.5 V5.5,28',
  0: O, 1: 'M0,0 L4.4,0 L4.4,28', 2: 'M0,8.6 L0,5.6 V5.55,0 H11.1,5.6 L11.1,6.9 L0,20.9 L0,28 L11.1,28', 3: 'M0,7 L0,5.5 V5.5,0 H11,6.9 V5.5,13.8 H11,20.9 V5.5,28 H0,22.5 L0,21 M5.5,13.8 L4,13.8',
  4: 'M6,0 L6,2.5 L0,16.5 L0,21 L11,21 M7.5,13 L7.5,28', 5: 'M10.5,0 L0,0 L0,11.5 L5.5,11.5 H11,17 L11,22.5 V5.5,28 H0,22.5 L0,21', 6: 'M11,7 L11,5.5 V5.5,0 H0,5.5 L0,22.5 V5.5,28 H11,22.5 L11,17.5 V5.5,12 H0,17.5',
  7: 'M0,0 L11,0 L11,5.5 L4,19 L4,28', 8: 'M5.5,13.6 H.5,6.8 V5.5,0 H10.5,6.8 V5.5,13.6 H11,20.8 V5.5,28 H0,20.8 V5.5,13.6', 9: 'M0,21 L0,22.5 V5.5,28 H11,22.5 L11,5.5 V5.5,0 H0,5.5 L0,10.5 V5.5,16 H11,10.5',
  '.': 'M0,25.7 L0,28', ',': 'M0,25.7 L0,30', ':': 'M0,7 L0,8.6 M0,19.4 L0,21', '!': 'M0,0 L0,17.5 M0,25.7 L0,28', '?': 'M0,7 L0,5.5 V5.5,0 H11,5.5 L11,7.5 L5.5,14.5 L5.5,17.5 M5.5,25.7 L5.5,28',
  "'": 'M0,0 L0,4.5', '"': 'M0,0 L0,4.5 M7,0 L7,4.5', '-': 'M0,15 L7,15', '+': 'M0,15 L9,15 M4.5,10.5 L4.5,19.5', '/': 'M0,28 L9,0', '=': 'M0,10.5 L9,10.5 M0,18.5 L9,18.5',
};
const GLEICH = { '’': "'", '‘': "'", '„': '"', '“': '"', '”': '"', '–': '-', '—': '-' };
const LUFT = 5.3, STRICH = 4.3, ECKE = 1, K = .5523, FREMD = '700 38px "DIN Alternate", "Avenir Next", system-ui, sans-serif';
const lager = new Map(); let messer;
/** Zeichen als Pfad: Strich s, eckige Enden mit kleiner Rundung wie im Logo */
function zeichen(ch, s) {
  const key = ch + s; if (lager.has(key)) return lager.get(key);
  const c = GLEICH[ch] || ch, d = ZEICHEN[c]; let z;
  if (c === ' ') z = { w: 7 - s - LUFT + 3 };
  else if (!d) { messer ||= document.createElement('canvas').getContext('2d'); messer.font = FREMD; z = { w: max(1, messer.measureText(c).width - s), fremd: c }; }
  else {
    const p = new Path2D(), e = new Path2D(), v = s / 2 - ECKE; let w = 0;
    const ende = (x, y, dx, dy) => { const l = hypot(dx, dy) || 1, X = x + dx / l * v, Y = y + dy / l * v, nx = -dy / l * v, ny = dx / l * v; e.moveTo(X - nx, Y - ny); e.lineTo(X + nx, Y + ny); return [X, Y]; };
    for (const teil of d.split(/(?=[Mm])/)) {
      const q = teil.slice(1).trim().split(' ').map((k, i) => { const [x, y] = (i ? k.slice(1) : k).split(',').map(Number); w = max(w, x); return [i ? k[0] : 'M', x, y]; }), n = q.length - 1, zu = q[0][1] === q[n][1] && q[0][2] === q[n][2], stumpf = zu || teil[0] === 'm';
      const richt = (i, j) => (q[max(i, j)][0] === 'L' ? [q[i][1] - q[j][1], q[i][2] - q[j][2]] : (q[max(i, j)][0] === 'V') === (i < j) ? [0, q[i][2] - q[j][2]] : [q[i][1] - q[j][1], 0]);
      if (stumpf) p.moveTo(q[0][1], q[0][2]); else { p.moveTo(...ende(q[0][1], q[0][2], ...richt(0, 1))); p.lineTo(q[0][1], q[0][2]); }
      for (let i = 1; i <= n; i++) {
        const [k, x, y] = q[i], [, X, Y] = q[i - 1];
        if (k === 'L') p.lineTo(x, y); else if (k === 'V') p.bezierCurveTo(X, Y + (y - Y) * K, x - (x - X) * K, y, x, y); else p.bezierCurveTo(X + (x - X) * K, Y, x, y - (y - Y) * K, x, y);
      }
      if (zu) p.closePath(); else p.lineTo(...ende(q[n][1], q[n][2], ...richt(n, n - 1)));
    }
    z = { w, p, e };
  }
  lager.set(key, z); return z;
}
const trenner = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter() : null;
const lettern = (s) => (trenner ? Array.from(trenner.segment(s), (x) => x.segment) : Array.from(s)).map((c) => (c === 'ß' ? c : c.toUpperCase()));
const breite = (s, st = STRICH) => lettern(s).reduce((n, c) => n + zeichen(c, st).w + st + LUFT, -LUFT);
function letter(g, ch, st, c) {
  const z = zeichen(ch, st);
  if (z.fremd) { g.fillStyle = c; g.font = FREMD; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(z.fremd, -st / 2, 28 + st / 2); }
  else if (z.p) { g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'butt'; g.lineWidth = st; g.stroke(z.p); g.lineCap = 'round'; g.lineWidth = ECKE * 2; g.stroke(z.e); }
  return z.w;
}
/** Zeile ab linker Kante x, Oberkante y, Versalhöhe H. je(i, breite) darf jeden Buchstaben bewegen (Ursprung: Buchstabenmitte), liefert optional die Farbe. */
function zeile(g, s, x, y, H, c, { st = STRICH, je, mitte } = {}) {
  const m = H / (28 + st); if (mitte) x -= breite(s, st) * m / 2;
  g.save(); g.translate(x, y); g.scale(m, m); g.translate(st / 2, st / 2);
  lettern(s).forEach((ch, i) => {
    const w = zeichen(ch, st).w; g.save(); let f = c;
    if (je) { g.translate(w / 2, 14); f = je(i, w) || c; g.translate(-w / 2, -14); }
    letter(g, ch, st, f); g.restore(); g.translate(w + st + LUFT, 0);
  });
  g.restore();
}
/** Spruch umbrechen, sodass er in w x h so groß wie möglich steht */
function satz(text, w, h) {
  const worte = text.split(/\s+/).filter(Boolean).slice(0, 60).flatMap((s) => { const l = lettern(s), r = []; while (l.length > 22) r.push(l.splice(0, 14).join('') + '-'); r.push(l.join('')); return r; });
  const n = worte.length, b = worte.map((s) => breite(s)), raum = 7 + LUFT, H = 28 + STRICH, kopf = /[ÄÖÜ]/i.test(text) ? 7 : 0, zl = H + 6 + kopf; let best = { m: 0, zeilen: [] };
  const weit = (i, j) => { let s = -raum; for (let k = i; k < j; k++) s += b[k] + raum; return s; };
  let vor = [0, ...Array(n).fill(1 / 0)]; const von = [];
  for (let z = 1; z <= min(n, 14); z++) {
    const neu = Array(n + 1).fill(1 / 0), wo = [];
    for (let j = z; j <= n; j++) for (let i = z - 1; i < j; i++) { const v = max(vor[i], weit(i, j)); if (v < neu[j]) { neu[j] = v; wo[j] = i; } }
    vor = neu; von[z] = wo; const m = min(w / neu[n], h / (z * zl - 6));
    if (m > best.m) { const zeilen = []; for (let j = n, q = z; q > 0; q--) { zeilen.unshift(worte.slice(von[q][j], j)); j = von[q][j]; } best = { m, zeilen }; }
  }
  const m = best.m, hoch = best.zeilen.length * zl - 6;
  return { H: H * m, zeilen: best.zeilen.map((ws, i) => ({ s: ws.join(' '), y: (i * zl + kopf - hoch / 2) * m, b: breite(ws.join(' ')) * m })) };
}

/* ---------- Logo: Ursprung = Mitte des Zifferblatts, Ring 3.73, Gesamthöhe 9.0 (-4.87 bis 4.13) ---------- */
function umriss(g, plapper = 0) {
  const R = 3.73, rz = .815, rk = .6, z = 1 + plapper, bx = -2.92 * z, by = 2.9 * z, D = hypot(bx, by), p = R + rk, q = rz + rk;
  const l = (p * p - q * q + D * D) / (2 * D), hh = sqrt(max(0, p * p - l * l)), ux = bx / D, uy = by / D;
  const x1 = ux * l + uy * hh, y1 = uy * l - ux * hh, x2 = ux * l - uy * hh, y2 = uy * l + ux * hh; // Kehlen unten und links
  const [ux1, uy1, lx, ly] = y1 > y2 ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
  g.arc(0, 0, R, atan2(ly, lx), atan2(uy1, ux1));
  g.arc(ux1, uy1, rk, atan2(-uy1, -ux1), atan2(by - uy1, bx - ux1), true);
  g.arc(bx, by, rz, atan2(uy1 - by, ux1 - bx), atan2(ly - by, lx - bx));
  g.arc(lx, ly, rk, atan2(by - ly, bx - lx), atan2(-ly, -lx), true); g.closePath();
}
function zeiger(g, lang, w, d = 0) {
  const r = .97, l = d - .4, m = d + .4;
  g.save(); g.rotate(w); g.beginPath(); g.moveTo(l, -sqrt(r * r - l * l)); g.lineTo(l, -lang); g.arc(d, -lang, .4, PI, 0); g.lineTo(m, -sqrt(r * r - m * m));
  g.arc(0, 0, r, atan2(-sqrt(r * r - m * m), m), atan2(-sqrt(r * r - l * l), l), true); g.fill(); g.restore();
}
function logo(g, c, { klick = 0, plapper = 0, kurz = 0, lang = 0, zeigen = true, innen } = {}) {
  g.lineJoin = 'round'; g.lineCap = 'round'; g.fillStyle = g.strokeStyle = c;
  for (const w of [-1, 0, 1]) { g.save(); g.rotate(w * PI / 4); g.translate(0, w ? (w < 0 ? .04 : 0) : klick * .3); g.fillRect(-.405, -4.55, .81, .75); g.lineWidth = .4; g.beginPath(); g.moveTo(-.6, -4.67); g.lineTo(.6, -4.67); g.stroke(); g.restore(); }
  g.beginPath(); umriss(g, plapper); if (innen) { g.fillStyle = innen; g.fill(); g.fillStyle = c; } g.lineWidth = .8; g.stroke();
  if (zeigen) { zeiger(g, 1.95, kurz, -.02); zeiger(g, 2.38, PI / 4 + lang, .127); g.beginPath(); g.arc(0, 0, .88, 0, TAU); g.fill(); }
}
/** Stoppuhr, deren Ring leerläuft: rest 1..0 */
function restuhr(g, c, matt, rest, o = {}) {
  logo(g, matt, { ...o, zeigen: false }); if (rest > 0) { g.save(); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 9, -PI / 2 + (1 - eng(rest)) * TAU, PI * 1.5); g.closePath(); g.clip(); logo(g, c, { ...o, innen: null, zeigen: false }); g.restore(); }
  if (o.zeigen !== false) { g.fillStyle = c; zeiger(g, 2.38, (1 - rest) * TAU); g.beginPath(); g.arc(0, 0, .88, 0, TAU); g.fill(); }
}

/* ---------- Leute ---------- */
const HEMD = [GELB, TUERKIS, WEISS, '#7d6ff2', '#ff9440', '#4f9be8'], HAUT = ['#ffd9b8', '#e8a878', '#a86a42', '#7a4b2e', '#f6c6a2'], HAAR = ['#4a2f22', '#c9552b', '#f0c05a', '#9aa0ad', '#241d1d'];
const person = (k) => { const i = (((k * 3) % 5) + 5) % 5, z = hash(k, 3); return { c: HEMD[((k % 6) + 6) % 6], haut: HAUT[i], haar: HAAR[i === 2 || i === 3 ? [0, 4, 3][floor(z * 3)] : floor(z * 5)], frisur: floor(hash(k, 4) * 6) }; };
/** Figur, Füße bei 0,0, etwa 1.25 hoch. links/rechts = Hände, geh = Schrittphase */
function mensch(g, p, { links = [-.3, -.42], rechts = [.3, -.42], geh, mund = 0, weit = 0, blick = 0, baumel, l = .03 } = {}) {
  g.lineCap = g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const f = geh != null ? sin(geh + s * PI / 2) * .16 : baumel != null ? sin(baumel + s) * .07 : s * .03, hoch = geh != null ? max(0, cos(geh + s * PI / 2)) * .07 : 0;
    zug(g, '#4a4f63', .1, l, () => { g.moveTo(s * .08, -.4); g.lineTo(s * .08 + f, -.05 - hoch); });
    form(g, WEISS, l, () => g.ellipse(s * .08 + f + .03, -.035 - hoch, .085, .045, 0, 0, TAU));
  }
  const arm = (s, [x, y]) => { zug(g, p.c, .1, l, () => { g.moveTo(s * .15, -.68); g.quadraticCurveTo(s * .15 + (x - s * .15) * .35 + s * .09, (-.68 + y) / 2 + .1, x, y); }); form(g, p.haut, l, () => g.arc(x, y, .06, 0, TAU)); };
  arm(-1, links);
  form(g, p.c, l, () => g.roundRect(-.19, -.79, .38, .45, [.14, .14, .07, .07]));
  const kx = blick * .02, ky = -1;
  if (p.frisur === 3) form(g, p.haar, l, () => g.roundRect(kx - .25, ky - .23, .5, .5, [.24, .24, .1, .1]));
  if (p.frisur === 4) form(g, p.haar, l, () => g.arc(kx, ky - .08, .29, 0, TAU));
  if (p.frisur === 1) form(g, p.haar, l, () => g.arc(kx, ky - .27, .1, 0, TAU));
  form(g, p.haut, l, () => g.arc(kx, ky, .21, 0, TAU));
  if (p.frisur !== 2) form(g, p.frisur === 5 ? KORALLE : p.haar, l * .8, () => { g.arc(kx, ky, .215, PI * 1.1, PI * 1.9); g.quadraticCurveTo(kx + .08, ky - .2, kx - .2, ky - .07); });
  else form(g, p.haar, l * .8, () => { g.arc(kx, ky, .213, PI * .08, PI * .92); g.quadraticCurveTo(kx, ky + .02, kx + .21, ky + .05); });
  const ex = kx + blick * .06, my = ky + .1;
  for (const s of [-1, 1]) { if (weit) form(g, WEISS, l * .5, () => g.arc(ex + s * .08, ky - .02, .058, 0, TAU)); form(g, INK, 0, () => g.arc(ex + s * .08 + blick * .012, ky - .02, .027, 0, TAU)); }
  if (mund > .05) form(g, '#7a1f22', l * .6, () => g.ellipse(ex, my, .05, .012 + .05 * mund, 0, 0, TAU)); else { g.strokeStyle = INK; g.lineWidth = l * .9; g.beginPath(); g.arc(ex, my - .045, .07, .5, PI - .5); g.stroke(); }
  arm(1, rechts);
}
function mikro(g, x, l = .03) { // Ständer mit Fuß bei x
  zug(g, '#8b909e', .035, l * .7, () => { g.moveTo(x - .13, 0); g.lineTo(x + .13, 0); g.moveTo(x, 0); g.lineTo(x, -.72); g.lineTo(x - .09, -.8); });
  g.save(); g.translate(x - .1, -.82); g.rotate(-.7); form(g, '#d5d9e2', l, () => g.roundRect(-.055, -.12, .11, .17, .055)); g.restore();
}
/** Publikum von hinten am unteren Rand; froh 0..1 = klatschende Hände über den Köpfen */
function publikum(g, w, h, u, t, froh, st) {
  const l = .035, art = `${w}|${h}`, ab = u * .86, n = ceil(w / ab / 2) + 1;
  for (const reihe of [0, 1]) for (let i = -n; i <= n; i++) {
    const k = i * 7 + reihe * 3, p = person(k + 40), x = w / 2 + (i + reihe * .5 + (hash(k, 8) - .5) * .2) * ab; if (x < -u || x > w + u) continue;
    const hops = froh * abs(sin(t * 4.5 + hash(k, 9) * 5)) * .1, y = h - u * (.5 - reihe * .26 + .08 * hash(k, 5) + hops) + sin(t * .9 + k) * u * .012;
    if (froh > .02 && hash(k, 6) < .8) { // Arme schieben sich hinter dem Rücken hoch, Klatschen = schmaler und breiter
      const arme = vorrat(st, art, 'arme' + k, u * .84, u * .95, (g) => {
        g.scale(u, u); g.translate(.42, .65); g.lineCap = g.lineJoin = 'round'; zug(g, p.c, .09, l, () => { for (const s of [-1, 1]) { g.moveTo(s * .24, .25); g.quadraticCurveTo(s * .37, 0, s * .2, -.5); } });
        form(g, p.haut, l, () => { for (const s of [-1, 1]) { g.moveTo(s * .2 + .06, -.5); g.ellipse(s * .2, -.5, .06, .085, 0, 0, TAU); } });
      }), z = .84 * (.86 + .24 * sin(t * 9 + hash(k, 9) * 6)) * u;
      g.drawImage(arme, x - z / 2, y - u * .65 + (1 - froh) * u * .55, z, u * .95);
    }
    g.drawImage(vorrat(st, art, 'kopf' + k, u * .72, u * 1.32, (g) => {
      g.scale(u, u); g.translate(.36, .4); form(g, p.c, l, () => g.roundRect(-.32, .17, .64, .7, .2));
      if (p.frisur === 1) form(g, p.haar, l, () => g.arc(0, -.24, .1, 0, TAU));
      for (const s of [-1, 1]) form(g, p.haut, l, () => g.arc(s * .2, .02, .05, 0, TAU));
      form(g, p.frisur === 2 ? p.haut : p.frisur === 5 ? KORALLE : p.haar, l, () => (p.frisur === 3 ? g.roundRect(-.23, -.2, .46, .5, [.22, .22, .1, .1]) : g.arc(0, 0, p.frisur === 4 ? .27 : .21, 0, TAU)));
    }), x - u * .36, y - u * .4);
  }
}
function konfetti(g, w, h, t, menge) {
  const F = [WEISS, GELB, TUERKIS, GRAU, '#ffb3a8'], s = max(3, min(w, h) * .035), n = floor(eng(w * h / 3600, 16, 70) * menge);
  for (let i = 0; i < n; i++) {
    const v = .09 + .08 * hash(i, 1), y = ((t * v + hash(i, 2)) % 1) * 1.15 - .08, x = hash(i, 3) + .03 * sin(t * 1.3 + i);
    g.save(); g.translate(x * w, y * h); g.rotate(t * (hash(i, 4) - .5) * 3 + i); g.scale(1, .35 + .65 * abs(cos(t * 1.7 + i))); g.fillStyle = F[i % 5]; g.fillRect(-s / 2, -s * .3, s, s * .6); g.restore();
  }
}

/* ---------- 1. Logo ---------- */
function zwlogo(g, w, h, t, [a, b]) {
  const T = 12, f = t % T, breit = w / h > 1.9, hoch = h / w > 1.5, W = breite('12MIN.ME'), ges = 4.14 + 6.58 + W * 4.66 / 32.3;
  fill(g, w, h, a); g.save();
  // Ein Klick startet die Runde: beide Zeiger sausen einmal herum, danach tickt der lange zwölfmal
  const klick = max(0, 1 - abs(f - .25) / .22), saus = ease((f - .3) / 1.5) * TAU, tick = floor(f) + ease((f % 1 - .6) / .4);
  const reden = ease((f - 3) / .4) * ease((10 - f) / .6), plapper = reden * .06 * (sin(t * 7.3) * .6 + sin(t * 11.9) * .4), wackel = f > .3 ? sin((f - .3) * 11) * .06 * Math.exp(-(f - .3) * 2.6) : 0;
  const o = { klick, plapper, kurz: saus, lang: saus + tick / 12 * TAU };
  if (min(w, h) >= 200) { // Die ganze Fläche ist ein Zifferblatt: 60 Striche am Rand, die Runde füllt sie
    const m = min(w, h) * .05, B = w - 2 * m, Hh = h - 2 * m, um = 2 * (B + Hh), jetzt = f / T * 60; g.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      let d = (i / 60 * um + B / 2) % um, x, y, dx = 0, dy = 0; const l = m * (i % 5 ? .5 : 1.1);
      if (d < B) { x = m + d; y = m; dy = l; } else if ((d -= B) < Hh) { x = w - m; y = m + d; dx = -l; } else if ((d -= Hh) < B) { x = w - m - d; y = h - m; dy = -l; } else { d -= B; x = m; y = h - m - d; dx = l; }
      g.strokeStyle = mix(a, b, .2 + .8 * eng(jetzt - i)); g.lineWidth = m * (i % 5 ? .2 : .32); g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke();
    }
  }
  const welle = (i) => { g.translate(0, -reden * 1.6 * max(0, sin(t * 3 - i * .55)) ** 3); };
  const m = breit ? min(w * .84 / ges, h * (w / h > 3.5 ? .8 : .64) / 9) : hoch ? min(w * .8 / 8.3, h * .6 / 9) : min(w * .86 / 8.3, h * .86 / 9) * (min(w, h) >= 200 ? .84 : 1);
  if (breit) g.translate(w / 2 - ges * m / 2 + 4.14 * m, h / 2 + .37 * m); else if (hoch) g.translate(w / 2, h * .42); else g.translate(w / 2, h / 2 + .37 * m);
  g.save(); g.scale(m, m); g.rotate(wackel); logo(g, b, o); g.restore();
  if (breit) zeile(g, '12MIN.ME', 6.58 * m, -2.23 * m, 4.66 * m, b, { je: welle });
  else if (hoch) { const H = w * .8 / W * 32.3; zeile(g, '12MIN.ME', 0, 5.6 * m, H, b, { mitte: true, je: welle }); }
  g.restore();
}

/* ---------- 2. Vortrags-Countdown ---------- */
const ZS = 5.3; // Ziffern etwas fetter als im Logo, für die Entfernung
/** Ziffern mit fester Breite, damit nichts wandert */
function ziffern(g, s, x, y, H, c, st = ZS) {
  const m = H / (28 + st); g.save(); g.translate(x, y); g.scale(m, m); g.translate(st / 2, st / 2);
  for (const ch of s) { const fest = ch === ':' ? 0 : 11.1, w = zeichen(ch, st).w; g.save(); g.translate((fest - w) / 2, 0); letter(g, ch, st, c); g.restore(); g.translate(fest + st + LUFT, 0); }
  g.restore();
}
const zifferB = (n, dp, st = ZS) => n * (11.1 + st + LUFT) + dp * (st + LUFT) - LUFT;
function uhrzeit(g, w, h, t, rest, cz, cr, matt, wartet) {
  const sek = ceil(rest - 1e-6), mm = String(floor(sek / 60)).padStart(2, '0'), ss = String(sek % 60).padStart(2, '0'), v = w / h, atem = wartet ? 1 + .035 * sin(t * TAU / 6) : 1;
  const uhr = (x, y, m, o) => { g.save(); g.translate(x, y); g.scale(m * atem, m * atem); if (wartet) logo(g, cr, o); else restuhr(g, cr, matt, rest / 720, o); g.restore(); };
  const HU = 28 + ZS;
  if (v >= 1.45) { // Uhr links, Ziffern rechts
    const Bz = zifferB(4, 1) / HU, gap = .22, H = min(h * .74, w * .93 / (Bz + gap + 1.0)), m = H * 1.0 / 8.3, ges = H * (Bz + gap + 1), x = (w - ges) / 2;
    uhr(x + 4.15 * m, h / 2 + .37 * m, m); ziffern(g, `${mm}:${ss}`, x + H * (1 + gap), (h - H) / 2, H, cz);
  } else if (v <= .7) { // Minuten über Sekunden
    const H = min(w * .86 / (zifferB(2, 0) / HU), h * .325), B = H * zifferB(2, 0) / HU, m = min(h * .19 / 9, w * .5 / 8.3), oben = (h - 9 * m - 2.26 * H) / 2;
    uhr(w / 2, oben + 4.87 * m, m); ziffern(g, mm, (w - B) / 2, oben + 9 * m + H * .14, H, cz); ziffern(g, ss, (w - B) / 2, oben + 9 * m + H * 1.26, H, cz);
  } else { // Uhr über den Ziffern, Ziffern über die volle Breite
    const B = min(w * .92, h * .9), H = B / (zifferB(4, 1) / HU), m = (h * .9 - H * 1.16) / 9, oben = h * .05;
    uhr(w / 2, oben + 4.87 * m, m); ziffern(g, `${mm}:${ss}`, (w - B) / 2, oben + 9 * m + H * .16, H, cz);
  }
}
function zwtimer(g, w, h, t, [a, b], st, item) {
  const start = item?.start, e = Number.isFinite(start) ? (((t - start) % 86400) + 86400) % 86400 : 1e9, rest = 720 - e, tief = mix(b, '#6b0f14', .2);
  g.save();
  if (rest > 0) {
    const m5 = ease((300 - rest) / 6), m2 = ease((120 - rest) / 6), grund = m2 ? mix(a, b, m2 * .82) : a, ring = m2 ? mix(GELB, WEISS, m2) : mix(b, GELB, m5);
    fill(g, w, h, grund);
    if (rest <= 12) { // Die letzten zwölf: eine Zahl, so groß es geht
      const n = String(ceil(rest)), f = 1 - (ceil(rest) - rest), puls = 1 + .07 * (1 - ease((1 - f) / .35)), S6 = 6, B = zifferB(n.length, 0, S6) / (28 + S6), H = min(h * .84, w * .84 / B) * puls;
      g.save(); g.translate(w / 2, h / 2); const mu = min(w * .96, h * 1.75) / 8.3; g.save(); g.scale(mu, mu); g.lineWidth = .8; g.strokeStyle = tief; g.beginPath(); g.arc(0, 0, 3.73, -PI / 2, -PI / 2 + max(.001, f) * TAU); g.stroke(); g.restore();
      ziffern(g, n, -B * H / 2, -H / 2, H, WEISS, S6); g.restore();
    } else uhrzeit(g, w, h, t, rest, m5 && !m2 ? mix(WEISS, GELB, m5) : m2 ? mix(GELB, WEISS, m2) : WEISS, ring, mix(a, b, m2 ? .82 - .3 * m2 : .22), false);
  } else {
    const p = -rest, k = ease((60 - p) / 3);
    if (k < 1) { fill(g, w, h, a); uhrzeit(g, w, h, t, 720, WEISS, b, b, true); }
    if (k > 0) {
      g.globalAlpha = k; fill(g, w, h, mix(a, b, .82)); const key = w + '|' + h; if (st.ende !== key) { st.ende = key; st.satz = satz('KEINE SEKUNDE LÄNGER!', w * .88, h * .56); }
      const u = min(h * .3, w * .3), auf = .9 + .1 * ease(p / .5), s = st.satz;
      konfetti(g, w, h, t, ease(p / 2) * (1 - .55 * ease((p - 15) / 30)));
      g.save(); g.translate(w / 2, h * .36); g.scale(auf, auf); for (const z of s.zeilen) zeile(g, z.s, -z.b / 2, z.y, s.H, WEISS); g.restore();
      publikum(g, w, h, u, t, ease(p / .8) * (1 - .75 * ease((p - 20) / 25)), st);
    }
  }
  g.restore();
}

/* ---------- 3. Ablauf 12 - 12 - 12 ---------- */
const AKT = 6;
function akt(g, i, B, H, t, f, da, [a, b]) {
  // f = Fortschritt 0..1, da = 1 wenn dieser Akt läuft
  const grund = [b, a, WEISS][i], schrift = [WEISS, WEISS, b][i], quer = B / H > .85, u = quer ? min(H * .56, B * .4) : min(H * .305, B * .52), p = [{ c: GELB, haut: HAUT[0], haar: HAAR[0], frisur: 1 }, { c: TUERKIS, haut: HAUT[2], haar: HAAR[4], frisur: 4 }, { c: '#7d6ff2', haut: HAUT[4], haar: HAAR[1], frisur: 2 }][i];
  g.fillStyle = grund; g.fillRect(0, 0, B + 1, H + 1);
  const by = H * (quer ? .8 : .84), fx = quer ? B / 2 - min(B * .24, H * .55) : B / 2, zx = quer ? B / 2 + min(B * .2, H * .45) : B / 2, zh = quer ? min(H * .4, B * .36) : min(H * .21, B * .5), zy = quer ? H * .15 : H * .065;
  const wort = ['REDEN', 'FRAGEN', 'PAUSE'][i], wh = min(zh * .36, (quer ? min(B * .46, H * .9) : B * .8) / breite(wort) * 32.3);
  g.save(); g.translate(zx, zy + zh / 2); const s = 1 + da * .04 * sin(t * 2.6); g.scale(s, s); zeile(g, '12', 0, -zh / 2, zh, schrift, { mitte: true, st: 5.3 }); g.restore();
  if (wh > 7) zeile(g, wort, zx, zy + zh * 1.2, wh, schrift, { mitte: true });
  // Podest mit Figur
  form(g, [mix(b, INK, .3), mix(a, WEISS, .22), mix(WEISS, b, .3)][i], 0, () => g.roundRect(fx - u * .52, by, u * 1.04, H * .895 - by, u * .05));
  g.save(); g.translate(fx, by - da * abs(sin(t * 3)) * u * .025); g.scale(u, u); const q = t * 5;
  if (i === 0) {
    mensch(g, p, { links: [-.34, -.5 - .22 * da * (1 + sin(q * .6))], rechts: [.16, -.62], mund: da * max(0, sin(q * 1.7) * .6 + .4 * sin(q * 2.9)), blick: 1 }); mikro(g, .3);
    if (da) for (let j = 0; j < 3; j++) { g.strokeStyle = WEISS; g.lineWidth = .05; g.globalAlpha = da * ease(sin(q * .55 - j * .9) + .5); g.beginPath(); g.arc(.12, -.92, .3 + j * .13, -.75, .15); g.stroke(); } g.globalAlpha = 1;
  } else if (i === 1) {
    mensch(g, p, { rechts: [.3 + .05 * da * sin(q), -1.02 - .3 * da], links: [-.3, -.42], mund: da * max(0, sin(q * 1.3)) * .7, blick: .4 });
    g.save(); g.translate(-.42, -1.08 - .06 * da * abs(sin(t * 3 + 1))); g.rotate(-.18 + .1 * da * sin(t * 2.2)); g.scale(.011, .011); g.translate(-5.5, -14); letter(g, '?', 5.5, b); g.restore();
  } else { // Pause: Becher heben, einmal je Akt trinken
    const tr = da * ease(sin(t * 2.1) * 1.4), hx = .27 - .14 * tr, hy = -.62 - .2 * tr;
    g.save(); mensch(g, p, { rechts: [hx, hy], links: [-.28, -.42], blick: .3 }); g.translate(hx, hy - .02); g.rotate(-.5 * tr); zug(g, b, .035, .02, () => g.arc(.13, -.03, .06, -1.5, 1.5)); form(g, b, .03, () => g.roundRect(-.09, -.13, .2, .22, .04)); g.restore();
    for (const j of [0, 1]) { g.strokeStyle = mix(WEISS, GRAU, .35); g.lineWidth = .035; g.globalAlpha = da * (1 - tr) * .9; g.beginPath(); for (let k = 0; k <= 6; k++) { const y = -.86 - k * .045, x = .24 + j * .09 + sin(k * .9 - t * 3 + j) * .025; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1;
  }
  g.restore();
  // Zwölf Punkte: zwölf Minuten
  const pb = B * .84 / 12, r = min(pb * .36, H * .032); for (let j = 0; j < 12; j++) { const an = ease(f * 12 - j); form(g, mix(i === 2 ? '#f3c9c3' : i ? '#6a6a6a' : '#b83a30', i === 1 ? b : i ? b : WEISS, an), 0, () => g.arc(B * .08 + (j + .5) * pb, H * .935, r * (.8 + .2 * an), 0, TAU)); }
}
function zwablauf(g, w, h, t, farben, st) {
  const f = t / AKT % 3, k = floor(f), q = f - k, v = w / h; g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, farben[0]);
  const lebt = (i) => (i === k ? min(ease(q * 8), ease((1 - q) * 8)) : 0), fort = (i) => (i < k ? 1 : i > k ? 0 : q);
  const eins = (i, x, y, B, H, f = fort(i), da = lebt(i)) => {
    if (!da && (f === 0 || f === 1)) { g.drawImage(vorrat(st, w + '|' + h + farben, i + '|' + f, B + 1, H + 1, (c) => akt(c, i, B, H, t, f, 0, farben)), x, y); return; }
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, B + .5, H + .5); g.clip(); akt(g, i, B, H, t, f, da, farben); g.restore(); };
  if (v > 1.45) for (let i = 0; i < 3; i++) eins(i, i * w / 3, 0, w / 3, h);
  else if (v < .7) for (let i = 0; i < 3; i++) eins(i, 0, i * h / 3, w, h / 3);
  else { const s = ease((q - .88) / .12); eins(k, -s * w, 0, w, h); if (s > 0) eins((k + 1) % 3, (1 - s) * w, 0, w, h, 0, 0); }
  g.restore();
}

/* ---------- 4. Bühne ---------- */
function moewe(g, t) { // trägt, was unter ihr hängt; Füße bei 0,0
  const fl = sin(t * 9) * .5; g.lineJoin = g.lineCap = 'round';
  zug(g, '#ff8a1f', .04, .02, () => { for (const s of [-1, 1]) { g.moveTo(s * .07, -.16); g.lineTo(s * .1, 0); } });
  for (const s of [-1, 1]) form(g, s < 0 ? '#c9d2e0' : WEISS, .03, () => { g.moveTo(s * .1, -.38); g.quadraticCurveTo(s * .45, -.62 - fl * .5, s * .95, -.36 - fl * .75); g.quadraticCurveTo(s * .5, -.3 - fl * .2, s * .12, -.2); g.closePath(); });
  form(g, WEISS, .03, () => g.ellipse(0, -.28, .3, .17, 0, 0, TAU)); form(g, WEISS, .03, () => g.arc(-.27, -.45, .15, 0, TAU));
  form(g, '#ff9d2e', .025, () => { g.moveTo(-.4, -.5); g.lineTo(-.62, -.41); g.lineTo(-.39, -.38); g.closePath(); }); form(g, INK, 0, () => g.arc(-.31, -.48, .025, 0, TAU));
}
function zwbuehne(g, w, h, t, [a, b], st) {
  const T = 16, k = floor(t / T), f = t - k * T, art = (k + floor(k / 4)) % 4, p = person(k), u = min(h * .39, w * .42), boden = h * .74, ab = min(w * .19, h * .5), mx = w / 2 - ab, l = .03;
  const rest = 1 - eng((f - 2) / 9), weg = eng((f - 11.6) / 3), froh = ease((f - 12.6) / .7) * ease((15.9 - f) / .8), dunkel = mix(b, INK, .3), schreck = f > 11 && f < 12.4 ? 1 : 0;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineCap = g.lineJoin = 'round'; fill(g, w, h, a);
  g.fillStyle = mix(a, WEISS, .6); g.beginPath(); g.moveTo(mx - u * .15, 0); g.lineTo(mx + u * .15, 0); g.lineTo(mx + u * .95, boden); g.lineTo(mx - u * .95, boden); g.fill();
  // Uhr an der Rückwand
  const mu = min(h * .52 / 9, w * .35 / 8.3), laut = f > 11 && f < 12.6 ? sin(t * 26) * .05 : 0;
  g.save(); g.translate(w / 2 + ab, h * .4); g.scale(mu, mu); g.rotate(laut); restuhr(g, b, mix(a, b, .32), rest, { innen: WEISS, klick: max(0, 1 - abs(f - 11.1) / .2), plapper: laut * .8 }); g.restore();
  // Boden
  const holz = '#f0b265'; g.fillStyle = holz; g.fillRect(0, boden, w, h * .06); g.fillStyle = mix(b, INK, .55); g.fillRect(0, boden + h * .06, w, h);
  g.save(); g.translate(mx, boden + h * .03); g.scale(u, u);
  // Wie die Person die Bühne verlässt
  const W = w / u; let dx = 0, dy = 0, dreh = 0, sicht = f < 14.8, pose = {}, clip = false;
  const q = t * 5, red = f > 2 && f < 11;
  if (f < 2) { dx = (f / 2 - 1) * (mx / u + .5); pose = { geh: t * 9, blick: 1, links: [-.24 + .12 * sin(t * 9), -.45], rechts: [.24 - .12 * sin(t * 9), -.45] }; }
  else if (red) pose = { links: [-.34 - .04 * sin(q * .7), -.62 - .24 * sin(q * .55)], rechts: [.3 + .04 * sin(q * .4), -.6 - .14 * sin(q * .8 + 1)], mund: max(0, .5 + .5 * sin(q * 1.9)) * (.6 + .4 * sin(q * .7)), blick: sin(t * .8) > -.2 ? 1 : -1 };
  else pose = { weit: schreck, links: [-.36, -.72], rechts: [.36, -.72], mund: schreck * .5, blick: weg ? 0 : 1 };
  if (weg > 0) {
    const wink = [.38, -1.12 + .08 * sin(t * 9)];
    if (art === 0) { // Haken von rechts
      const hin = ease(weg / .3), zieh = ease((weg - .36) / .62), ziel = (w - mx) / u + .6; dx = zieh * ziel; dreh = zieh > 0 ? .22 * ease(zieh * 6) : 0;
      pose = { ...pose, weit: weg < .4 ? 1 : 0, mund: 0, baumel: zieh ? t * 8 : null, links: zieh ? [-.4, -.95 + .08 * sin(t * 9)] : pose.links, rechts: zieh ? [.34, -.6] : pose.rechts };
      const hx = zieh > 0 ? dx : (1 - hin) * ziel; pose.nach = () => { zug(g, '#d98f3f', .08, l, () => { g.moveTo(hx + W, -.6); g.lineTo(hx + .28, -.6); g.arc(hx + .02, -.6, .26, 0, PI, false); }); };
    } else if (art === 1) { // Falltür
      const auf = ease(weg / .12) * ease((1 - weg) / .12), fall = eng((weg - .26) / .22); dy = fall * fall * 2.2; clip = true; sicht = fall < 1;
      form(g, INK, 0, () => g.ellipse(0, 0, .46 * auf, .1 * auf, 0, 0, TAU)); pose = { ...pose, weit: 1, links: [-.42, -.95 + .1 * sin(t * 12)], rechts: [.42, -.95 - .1 * sin(t * 12)], mund: .3, baumel: t * 9 };
      const gruss = ease((weg - .55) / .08) * ease((.88 - weg) / .08); if (gruss) pose.nach = () => { g.save(); g.beginPath(); g.rect(-1, -2, 2, 2.02); g.clip(); const y = .3 - .62 * gruss, x = .1 * sin(t * 8); zug(g, p.c, .11, l, () => { g.moveTo(0, .3); g.lineTo(x * .5, y + .1); }); form(g, p.haut, l, () => g.arc(x, y, .08, 0, TAU)); g.restore(); };
    } else if (art === 2) { // Sprungfeder
      const ho = ease((weg - .08) / .14) * .55 * (1 - ease((weg - .6) / .3)) * (1 + .18 * sin(weg * 60) * eng(1.2 - weg * 1.4)), flug = eng((weg - .14) / .62) ** 1.25; dy = -(flug > 0 ? max(ho, flug * (h / u + 1.6) * (1.25 - .25 * flug)) : ho); dreh = flug * 1.5; sicht = flug < 1;
      zug(g, '#aab2c4', .05, .02, () => { g.moveTo(-.16, 0); for (let i = 1; i <= 8; i++) g.lineTo(i % 2 ? .16 : -.16, -ho * i / 8); }); if (ho > .02) form(g, GELB, l, () => g.roundRect(-.25, -ho - .05, .5, .07, .03));
      pose = { ...pose, weit: 1, links: [-.38, -1.1], rechts: wink, mund: .7, baumel: t * 9 };
    } else { // Möwe
      const an = ease(weg / .32), hoch = eng((weg - .38) / .6); dx = -ease(hoch) * mx / u * .55; dy = -hoch * hoch * (h / u + 1.2); dreh = hoch ? .1 * sin(t * 4) : 0; sicht = hoch < 1;
      pose = { ...pose, weit: weg < .45 ? 1 : 0, rechts: hoch ? wink : pose.rechts, links: hoch ? [-.34, -.5] : pose.links, mund: 0, baumel: hoch ? t * 5 : null };
      pose.nach = () => { g.save(); g.translate(dx + (1 - an) * 2.6, dy - 1.16 - (1 - an) * 1.4); g.scale(1.05, 1.05); moewe(g, t); g.restore(); };
    }
  }
  if (sicht) { g.save(); if (clip) { g.beginPath(); g.rect(-1, -3, 2, 3.02); g.clip(); } g.translate(dx, dy); g.translate(0, -.6); g.rotate(dreh); g.translate(0, .6); mensch(g, p, pose); g.restore(); }
  pose.nach?.(); mikro(g, .43);
  g.restore();
  // Vorhang
  const vb = min(w * .13, h * .34), falten = 3; for (const s of [0, 1]) for (let i = 0; i < falten; i++) { const x = s ? w - (i + 1) * vb / falten : i * vb / falten; g.fillStyle = i % 2 ? dunkel : b; g.beginPath(); g.roundRect(x - .5, -9, vb / falten + 1, boden + h * .035 + 9, [0, 0, vb / 8, vb / 8]); g.fill(); }
  const bogen = max(3, floor(w / (h * .2))), bb = w / bogen; for (let i = 0; i < bogen; i++) { g.fillStyle = i % 2 ? dunkel : b; g.beginPath(); g.ellipse((i + .5) * bb, 0, bb / 2 + .5, h * .075, 0, 0, PI); g.fill(); }
  publikum(g, w, h, u * .58, t, froh, st);
  g.restore();
}

/* ---------- 5. IGNITE ---------- */
/** Flamme als Teilpfad; alle Flammen einer Farbe werden zusammen gefüllt */
function flamme(g, x, y, br, ho, ph, t) {
  const s = sin(t * 3.1 + ph) * .22 + sin(t * 5.3 + ph * 2) * .1, H = ho * (1 + .13 * sin(t * 4.1 + ph * 3)); g.moveTo(x - br / 2, y);
  g.bezierCurveTo(x - br * .75, y - H * .45, x + br * (s - .1), y - H * .5, x + br * s, y - H); g.bezierCurveTo(x + br * (s + .25), y - H * .6, x + br * .8, y - H * .4, x + br / 2, y); g.quadraticCurveTo(x, y + br * .4, x - br / 2, y);
}
function zwignite(g, w, h, t, [a, b], st) {
  const T = 22, f = t % T, v = w / h, breit = v > 1.7, WB = breite('IGNITE', 5) / 33, key = w + '|' + h;
  if (st.key !== key) { // Aufteilung und Zündschnur
    st.key = key; let m, ux, uy, H, x, y;
    if (breit) { m = h * .56 / 9; H = min(h * .4, (w * .9 - 9.6 * m) / WB); const ges = 9.6 * m + H * WB; ux = (w - ges) / 2 + 4.14 * m; uy = h * .5; x = (w - ges) / 2 + 9.6 * m; y = h * .5 - H * .42; }
    else { H = min(w * .86 / WB, h * .3); m = min(h * (v < .7 ? .42 : .5) / 9, w * .72 / 8.3); ux = w / 2 + m * .5; uy = h * (v < .7 ? .4 : .37); x = (w - H * WB) / 2; y = uy + 5.6 * m; if (v < .7) y = uy + 6.6 * m; }
    const tx = ux - 3.5 * m, ty = uy + 3.5 * m, um = breit ? h * .9 : min(h * .95, y + H * 1.28), P = [], n = 90, li = max(w * .035, tx - m * 1.6);
    for (let i = 0; i <= n; i++) { const q = i / n; if (q < .78) { const r = q / .78; P.push([w * 1.02 + (li - w * 1.02) * r, um + sin(r * (4 + v * 3)) * h * .022 * (1 - r)]); } else { const r = (q - .78) / .22, r1 = 1 - r; P.push([r1 ** 3 * li + 3 * r1 * r1 * r * (li - m * 1.6) + 3 * r1 * r * r * (tx - m * 2.4) + r ** 3 * tx, r1 ** 3 * um + 3 * r1 * r1 * r * um + 3 * r1 * r * r * (ty + m * .4) + r ** 3 * ty]); } }
    Object.assign(st, { m, ux, uy, H, x, y, P });
  }
  const { m, ux, uy, H, x, y, P } = st, bz = eng(f / 8), aus = ease((T - .3 - f) / 2.6), heiss = (von) => ease((f - von) / 1.6) * aus, hu = heiss(8), kalt = mix(a, WEISS, .42), ds = min(w, h);
  const glut = (q) => (q < .5 ? mischen(kalt, b, q * 2) : mix(b, GELB, (q - .5) * 1.5));
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineCap = g.lineJoin = 'round';
  const alle = (hu + heiss(11)) / 2, schein = alle * (.62 + .05 * sin(t * 1.7)); let grund = a;
  if (alle > .01) grund = mix(a, b, schein * .16);
  fill(g, w, h, grund); // Schein in flachen Ringen, der langsam atmet
  if (alle > .01) for (let i = 1; i < 5; i++) { g.fillStyle = mix(a, b, schein * (.16 + i * .2)); g.beginPath(); g.ellipse(w / 2, h * .56, w * (.72 - i * .125) * (.9 + .1 * alle), h * (.98 - i * .15) * (.9 + .1 * alle), 0, 0, TAU); g.fill(); }
  // Zündschnur: verbrannter Teil bleibt als Asche liegen
  const pos = bz * (P.length - 1), i0 = floor(pos), sp = i0 >= P.length - 1 ? P[P.length - 1] : [P[i0][0] + (P[i0 + 1][0] - P[i0][0]) * (pos - i0), P[i0][1] + (P[i0 + 1][1] - P[i0][1]) * (pos - i0)], dick = max(2, ds * .028);
  const neu = ease((f - T + 1.6) / 1.4); // Zum Schluss rollt sich eine neue Schnur aus
  g.strokeStyle = mix(a, INK, .5); g.lineWidth = dick * .6; g.beginPath(); P.forEach(([X, Y], i) => (i <= i0 ? (i ? g.lineTo(X, Y) : g.moveTo(X, Y)) : 0)); g.stroke();
  const seil = (ab, bis) => { if (bis - ab < 1) return; g.beginPath(); for (let i = ab; i <= bis; i++) g.lineTo(...P[i]); g.setLineDash([]); g.strokeStyle = '#f3dfb4'; g.lineWidth = dick; g.stroke(); g.setLineDash([dick * .45, dick * 1.1]); g.lineCap = 'butt'; g.strokeStyle = '#c98d4a'; g.stroke(); g.setLineDash([]); g.lineCap = 'round'; };
  if (bz < 1) { g.beginPath(); g.moveTo(...sp); seil(i0 + 1, P.length - 1); } else if (neu > 0) seil(P.length - 1 - floor(neu * (P.length - 1)), P.length - 1);
  // Flammen hinter Uhr und Buchstaben
  const FF = [b, '#ff8a2e', GELB];
  const mz = H / 33; let bx = x; const teile = lettern('IGNITE').map((ch, i) => { const bw = (zeichen(ch, 5).w + 5) * mz, r = { x: bx, w: bw, q: heiss(9 + i * .55) }; bx += bw + LUFT * mz; return r; });
  if (alle > 0) FF.forEach((c, j) => {
    g.beginPath(); g.fillStyle = c;
    for (let i = 0; i < 7; i++) { const e = abs(i - 3), q = eng(hu * 1.6 - e * .13); if (q <= 0) continue; const w0 = -PI / 2 + (i - 3) * .44; flamme(g, ux + cos(w0) * 3.9 * m, uy + sin(w0) * 3.9 * m + m * .3, 2.3 * m * (1 - j * .22), (3.2 - e * .42) * m * (1 - j * .27) * q * (breit ? .75 : .55), i * 1.7, t); }
    teile.forEach(({ x: X, w: B, q }, i) => { if (q <= 0) return; const n = B > H * .3 ? 2 : 1; for (let e = 0; e < n; e++) flamme(g, X + B * (e + .5) / n, y + H * .12, B / n * (1.12 - j * .25) * ease(q * 3), H * (.62 + .16 * hash(i, e)) * (1 - j * .28) * q, i * 2.3 + e * 1.4, t); });
    g.fill();
  });
  // Uhr und Schriftzug glühen
  g.save(); g.translate(ux, uy); g.scale(m, m); logo(g, glut(hu), { innen: mix(a, b, hu * .55), kurz: hu * TAU, lang: ease((f - 8) / 9) * TAU * 3, klick: max(0, 1 - abs(f - 8.2) / .25) }); g.restore();
  zeile(g, 'IGNITE', x, y, H, kalt, { st: 5, je: (i) => { const q = teile[i].q; g.translate(0, -2.2 * sin(PI * eng((f - 9 - i * .55) / .9))); return q > 0 ? farbe(kalt, b, q) : kalt; } });
  // Funke
  if (f < 8.4) {
    const kl = ease((8.4 - f) / .5) * ease(f / .4), r = ds * .05 * kl; g.translate(sp[0], sp[1]);
    for (let i = 0; i < 12; i++) { const z = (t * 1.6 + hash(i, 3)) % 1, n = floor(t * 1.6 + hash(i, 3)), w0 = hash(i, n % 97) * TAU, d = r * (1 + z * 3.2); g.fillStyle = i % 2 ? GELB : '#ff8a2e'; g.beginPath(); g.arc(cos(w0) * d, sin(w0) * d + z * z * r * 1.5, r * .3 * (1 - z), 0, TAU); g.fill(); }
    for (const [c, s] of [[b, 1.75], [GELB, 1.2], ['#fff6d8', .6]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const w0 = i / 16 * TAU + t * .9, d = r * s * (i % 2 ? .62 : 1 + .14 * sin(t * 5 + i)); g.lineTo(cos(w0) * d, sin(w0) * d); } g.fill(); }
  }
  g.restore();
}
/** kalt -> Hauptfarbe -> gelb -> fast weiß */
const farbe = (kalt, b, q) => (q < .4 ? mischen(kalt, b, q / .4) : q < .7 ? mix(b, GELB, (q - .4) / .3) : mix(GELB, '#fff8e0', (q - .7) / .3 * .85));
const mischen = (rgbText, hex, q) => mix('#' + rgbText.match(/\d+/g).map((v) => (+v).toString(16).padStart(2, '0')).join(''), hex, q);

/* ---------- 6. Sprüche ---------- */
const SPRUCH = "DON'T WASTE YOUR TIME!\nKEINE SEKUNDE LÄNGER!\n12 MINUTEN REDEN\n12 MINUTEN FRAGEN\n12 MINUTEN PAUSE\nDANACH NETZWERKEN";
function zwspruch(g, w, h, t, [a, b], st, item) {
  const text = String(item?.text ?? SPRUCH), key = `${w}|${h}|${text}`, T = 6, W = 1.5;
  if (st.key !== key) { st.key = key; st.s = text.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 40).map((s) => satz(s, w * .88, h * .82)); }
  const k = floor(t / T), f = t - k * T, n = st.s.length;
  const bild = (k, f) => {
    const [bg, fg] = k % 2 ? [b, a] : [a, b]; fill(g, w, h, bg);
    if (!n) { const m = min(w / 10, h / 11); g.save(); g.translate(w / 2, h / 2 + .37 * m); g.scale(m, m); logo(g, fg, { lang: t / 12 * TAU }); g.restore(); return; }
    const s = st.s[k % n], ges = s.zeilen.reduce((q, z) => q + lettern(z.s).length, 0); let nr = 0;
    g.save(); g.translate(w / 2, h / 2);
    for (const z of s.zeilen) { const ab = nr; zeile(g, z.s, -z.b / 2, z.y, s.H, fg, { je: (i) => { const q = (f - .5) * 1.25 - (ab + i) / ges * 2.2, s = q > 0 && q < 1 ? sin(q * PI) : 0; g.translate(0, -2.6 * s); g.rotate(-.13 * s); } }); nr += lettern(z.s).length; }
    g.restore();
  };
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); bild(k, f);
  if (f > T - W) { // Der Zeiger wischt den nächsten Spruch auf
    const q = ease((f - T + W) / W), w0 = -PI / 2 + q * TAU, R = hypot(w, h), d = min(w, h) * .05, fg = GRAU;
    g.save(); g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, R, -PI / 2, w0); g.closePath(); g.clip(); bild(k + 1, f - T); g.restore();
    const zu = ease(q * 8) * ease((1 - q) * 8); g.lineCap = 'round'; g.strokeStyle = g.fillStyle = fg; g.lineWidth = d * zu; if (zu > .02) { g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + cos(w0) * R, h / 2 + sin(w0) * R); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, d * 1.5 * zu, 0, TAU); g.fill(); }
  }
  g.restore();
}

export default {
  zwlogo: { name: '12MIN.ME Logo', colors: [WEISS, KORALLE], draw: zwlogo },
  zwtimer: { name: '12-Minuten-Timer', colors: [GRAU, KORALLE], timer: true, draw: zwtimer },
  zwablauf: { name: 'Ablauf 12-12-12', colors: [GRAU, KORALLE], draw: zwablauf },
  zwbuehne: { name: 'Runter von der Bühne', colors: ['#ffd9d2', KORALLE], draw: zwbuehne },
  zwignite: { name: 'Ignite', colors: [GRAU, KORALLE], draw: zwignite },
  zwspruch: { name: '12MIN.ME Sprüche', colors: [KORALLE, WEISS], text: SPRUCH, draw: zwspruch },
};
