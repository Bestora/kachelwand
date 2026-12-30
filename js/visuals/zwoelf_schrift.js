// Hausschrift und Stoppuhr von 12MIN.ME als eigene Pfade nach der Vorlage; die übrigen Zeichen folgen der Schrift des Logos.
import { TAU } from './kit.js';

const { sin, cos, abs, min, max, floor, ceil, hypot, atan2, sqrt, PI } = Math;
export const KORALLE = '#f55544', GRAU = '#333333', WEISS = '#ffffff', GELB = '#ffc83d';
export const eng = (v, a = 0, b = 1) => min(b, max(a, v));
export const ease = (v) => { v = eng(v); return v * v * (3 - 2 * v); };
/* ---------- Schrift: Mittellinien, Versalhöhe 28. V/H = Viertelbogen, der senkrecht/waagerecht beginnt, m = stumpfer Ansatz an einem anderen Strich ---------- */
const O = 'M0,14 L0,5.5 V5.5,0 H11,5.5 L11,22.5 V5.5,28 H0,22.5 L0,14', N = 'M0,28 L0,5.5 V5.5,0 H11,5.5 L11,28', U = 'M0,0 L0,22.5 V5.5,28 H11,22.5 L11,0';
const A = N + ' m0,16.5 L9.5,16.5', PUNKTE = ' M1.9,-7.4 L1.9,-7.3 M9.1,-7.4 L9.1,-7.3';
export const ZEICHEN = {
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
export const LUFT = 5.3, STRICH = 4.3, ECKE = 1, K = .5523, FREMD = '700 38px "DIN Alternate", "Avenir Next", system-ui, sans-serif';
const lager = new Map(); let messer;
/** Zeichen als Pfad: Strich s, eckige Enden mit kleiner Rundung wie im Logo */
export function zeichen(ch, s) {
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
export const lettern = (s) => (trenner ? Array.from(trenner.segment(s), (x) => x.segment) : Array.from(s)).map((c) => (c === 'ß' ? c : c.toUpperCase()));
export const breite = (s, st = STRICH) => lettern(s).reduce((n, c) => n + zeichen(c, st).w + st + LUFT, -LUFT);
export function letter(g, ch, st, c) {
  const z = zeichen(ch, st);
  if (z.fremd) { g.fillStyle = c; g.font = FREMD; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(z.fremd, -st / 2, 28 + st / 2); }
  else if (z.p) { g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'butt'; g.lineWidth = st; g.stroke(z.p); g.lineCap = 'round'; g.lineWidth = ECKE * 2; g.stroke(z.e); }
  return z.w;
}
/** Zeile ab linker Kante x, Oberkante y, Versalhöhe H. je(i, breite) darf jeden Buchstaben bewegen (Ursprung: Buchstabenmitte), liefert optional die Farbe. */
export function zeile(g, s, x, y, H, c, { st = STRICH, je, mitte } = {}) {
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
export function satz(text, w, h) {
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
export function umriss(g, plapper = 0) {
  const R = 3.73, rz = .815, rk = .6, z = 1 + plapper, bx = -2.92 * z, by = 2.9 * z, D = hypot(bx, by), p = R + rk, q = rz + rk;
  const l = (p * p - q * q + D * D) / (2 * D), hh = sqrt(max(0, p * p - l * l)), ux = bx / D, uy = by / D;
  const x1 = ux * l + uy * hh, y1 = uy * l - ux * hh, x2 = ux * l - uy * hh, y2 = uy * l + ux * hh; // Kehlen unten und links
  const [ux1, uy1, lx, ly] = y1 > y2 ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
  g.arc(0, 0, R, atan2(ly, lx), atan2(uy1, ux1));
  g.arc(ux1, uy1, rk, atan2(-uy1, -ux1), atan2(by - uy1, bx - ux1), true);
  g.arc(bx, by, rz, atan2(uy1 - by, ux1 - bx), atan2(ly - by, lx - bx));
  g.arc(lx, ly, rk, atan2(by - ly, bx - lx), atan2(-ly, -lx), true); g.closePath();
}
export function zeiger(g, lang, w, d = 0) {
  const r = .97, l = d - .4, m = d + .4;
  g.save(); g.rotate(w); g.beginPath(); g.moveTo(l, -sqrt(r * r - l * l)); g.lineTo(l, -lang); g.arc(d, -lang, .4, PI, 0); g.lineTo(m, -sqrt(r * r - m * m));
  g.arc(0, 0, r, atan2(-sqrt(r * r - m * m), m), atan2(-sqrt(r * r - l * l), l), true); g.fill(); g.restore();
}
export function logo(g, c, { klick = 0, plapper = 0, kurz = 0, lang = 0, zeigen = true, innen } = {}) {
  g.lineJoin = 'round'; g.lineCap = 'round'; g.fillStyle = g.strokeStyle = c;
  for (const w of [-1, 0, 1]) { g.save(); g.rotate(w * PI / 4); g.translate(0, w ? (w < 0 ? .04 : 0) : klick * .3); g.fillRect(-.405, -4.55, .81, .75); g.lineWidth = .4; g.beginPath(); g.moveTo(-.6, -4.67); g.lineTo(.6, -4.67); g.stroke(); g.restore(); }
  g.beginPath(); umriss(g, plapper); if (innen) { g.fillStyle = innen; g.fill(); g.fillStyle = c; } g.lineWidth = .8; g.stroke();
  if (zeigen) { zeiger(g, 1.95, kurz, -.02); zeiger(g, 2.38, PI / 4 + lang, .127); g.beginPath(); g.arc(0, 0, .88, 0, TAU); g.fill(); }
}
/** Stoppuhr, deren Ring leerläuft: rest 1..0 */
export function restuhr(g, c, matt, rest, o = {}) {
  logo(g, matt, { ...o, zeigen: false }); if (rest > 0) { g.save(); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 9, -PI / 2 + (1 - eng(rest)) * TAU, PI * 1.5); g.closePath(); g.clip(); logo(g, c, { ...o, innen: null, zeigen: false }); g.restore(); }
  if (o.zeigen !== false) { g.fillStyle = c; zeiger(g, 2.38, (1 - rest) * TAU); g.beginPath(); g.arc(0, 0, .88, 0, TAU); g.fill(); }
}
