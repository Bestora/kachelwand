// Chaos Computer Club Flensburg: Schriftzüge in einer eigenen Blockschrift mit den schrägen Kanten des Vereinslogos,
// dazu die harten Schatten von c3fl.de und der Leuchtturm Kalkgrund.
import { TAU, fill, mix, hash } from './kit.js';
import { kalkgrund } from './kalkgrund.js';

const { sin, cos, abs, min, max, floor, ceil, round, hypot, atan2, PI } = Math;
const BLAU = '#1a2fb0', WEISS = '#ffffff', INK = '#0d1238', ROT = '#e8303a', GELB = '#ffe03a', ROSE = '#fb7185', DUNKEL = '#333333';
const eng = (v, a = 0, b = 1) => min(b, max(a, v)), ease = (v) => { v = eng(v); return v * v * (3 - 2 * v); };
const auf = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 150 ? INK : WEISS; };

/* ---------- Blockschrift: Mittellinien, Strich 1, Höhe 0..4 (mit Strich 5) ---------- */
const Z = {
  A: 'M0,4 L0,.9 L.9,0 L2.5,0 L2.5,4 M0,2.4 L2.5,2.4', B: 'M0,2 L1.9,2 L2.5,2.6 L2.5,3.1 L1.6,4 L0,4 L0,0 L1.7,0 L2.3,.6 L2.3,1.5 L1.9,2', C: 'M2.5,0 L.9,0 L0,.9 L0,4 L2.5,4',
  D: 'M0,0 L2.5,0 L2.5,3.1 L1.6,4 L0,4 Z', E: 'M2.5,0 L.9,0 L0,.9 L0,4 L2.5,4 M0,2 L2.1,2', F: 'M2.5,0 L.9,0 L0,.9 L0,4 M0,2.1 L2.1,2.1', G: 'M2.5,0 L.9,0 L0,.9 L0,4 L1.6,4 L2.5,3.1 L2.5,2.1 L1.7,2.1',
  H: 'M0,0 L0,4 M2.5,0 L2.5,4 M0,2 L2.5,2', I: 'M0,0 L0,4', J: 'M2.2,0 L2.2,3.1 L1.3,4 L0,4', K: 'M0,0 L0,4 M2.5,0 L2.5,.9 L1.4,2 L2.5,3.1 L2.5,4 M0,2 L1.4,2', L: 'M0,0 L0,4 L2.3,4',
  M: 'M0,4 L0,.9 L.9,0 L3.8,0 L3.8,4 M1.9,0 L1.9,4', N: 'M0,4 L0,.9 L.9,0 L2.5,0 L2.5,4', O: 'M.9,0 L2.5,0 L2.5,3.1 L1.6,4 L0,4 L0,.9 Z', P: 'M0,4 L0,0 L2.5,0 L2.5,1.5 L1.6,2.4 L0,2.4', Q: 'M.9,0 L2.5,0 L2.5,3.1 L1.6,4 L0,4 L0,.9 Z M1.6,2.9 L2.6,4.1',
  R: 'M0,4 L0,0 L2.5,0 L2.5,1.4 L1.6,2.3 L0,2.3 M1.3,2.3 L2.5,3.4 L2.5,4', S: 'M2.5,0 L.9,0 L0,.9 L0,2 L2.5,2 L2.5,3.1 L1.6,4 L0,4', T: 'M0,0 L2.6,0 M1.3,0 L1.3,4', U: 'M0,0 L0,4 L2.5,4 L2.5,0', V: 'M0,0 L0,2.6 L1.25,4 L2.5,2.6 L2.5,0',
  W: 'M0,0 L0,4 L2.9,4 L3.8,3.1 L3.8,0 M1.9,0 L1.9,4', X: 'M0,0 L0,.8 L2.5,3.2 L2.5,4 M2.5,0 L2.5,.8 L0,3.2 L0,4', Y: 'M0,0 L0,1.2 L.9,2.1 L2.5,2.1 M2.5,0 L2.5,3.1 L1.6,4 L.3,4', Z: 'M0,0 L2.5,0 L2.5,1 L0,3 L0,4 L2.5,4', 'ß': 'M0,4 L0,.9 L.9,0 L2.2,0 L2.2,1.4 L1.6,2 L2.5,2.7 L2.5,3.1 L1.6,4 L1.3,4',
  0: 'M.9,0 L2.5,0 L2.5,3.1 L1.6,4 L0,4 L0,.9 Z', 1: 'M0,0 L1.1,0 L1.1,4', 2: 'M0,0 L2.5,0 L2.5,1.2 L1.7,2 L.9,2 L0,2.9 L0,4 L2.5,4', 3: 'M0,0 L2.5,0 L2.5,3.1 L1.6,4 L0,4 M.6,2 L2.5,2', 4: 'M0,0 L0,2.5 L2.5,2.5 M2.5,0 L2.5,4', 5: 'M2.5,0 L0,0 L0,1.9 L2.5,1.9 L2.5,3.1 L1.6,4 L0,4',
  6: 'M2.5,0 L.9,0 L0,.9 L0,4 L1.6,4 L2.5,3.1 L2.5,2 L0,2', 7: 'M0,0 L2.5,0 L2.5,1.2 L1.2,2.6 L1.2,4', 8: 'M.9,0 L2.5,0 L2.5,3.1 L1.6,4 L0,4 L0,.9 Z M0,2 L2.5,2', 9: 'M2.5,2 L0,2 L0,.9 L.9,0 L2.5,0 L2.5,3.1 L1.6,4 L0,4',
  '.': 'M0,4 L0,4.01', ',': 'M0,4 L0,4.7', ':': 'M0,1 L0,1.01 M0,3.2 L0,3.21', '-': 'M0,2 L1.2,2', '!': 'M0,0 L0,2.2 M0,4 L0,4.01', '?': 'M0,0 L2.3,0 L2.3,1.3 L1.1,2.3 M1.1,4 L1.1,4.01', '/': 'M0,4 L2,0', '+': 'M0,2 L2,2 M1,1 L1,3', '#': 'M.7,0 L.7,4 M2.3,0 L2.3,4 M0,1.2 L3,1.2 M0,2.8 L3,2.8',
  '@': 'M2.2,3 L1.2,3 L1.2,1.7 L2.4,1.7 L2.4,3 L3.6,3 L3.6,0 L.9,0 L0,.9 L0,4 L3.2,4', '&': 'M2.6,4 L.5,1.2 L.5,0 L1.8,0 L1.8,1.2 L0,2.6 L0,4 L1.6,4 L2.6,2.8', "'": 'M0,0 L0,.7', '*': 'M0,.6 L2,1.6 M2,.6 L0,1.6 M1,0 L1,2.2', '_': 'M0,4 L2.4,4', '(': 'M.8,0 L0,.8 L0,3.2 L.8,4', ')': 'M0,0 L.8,.8 L.8,3.2 L0,4',
};
const PUNKTE = ' M.35,-1.45 L.35,-1.44 M2.15,-1.45 L2.15,-1.44'; for (const [u, v] of [['Ä', 'A'], ['Ö', 'O'], ['Ü', 'U']]) Z[u] = Z[v] + PUNKTE;
const GLEICH = { '’': "'", '–': '-', '—': '-', '·': '.' }, LUFT = .55, lager = new Map();
const wert = (ch) => { ch = GLEICH[ch] || ch; if (!lager.has(ch)) { const d = Z[ch]; lager.set(ch, d ? { p: new Path2D(d), w: max(0, ...d.split(/[MLZ ]+/).filter(Boolean).map((q) => +q.split(',')[0])) + 1 } : { w: ch === ' ' ? 1.3 : 2 }); } return lager.get(ch); };
const lettern = (s) => Array.from(s).map((c) => (c === 'ß' ? c : c.toUpperCase()));
/** Breite bei Höhe H */
const breite = (s, H = 5) => (lettern(s).reduce((n, c) => n + wert(c).w + LUFT, 0) - LUFT) * H / 5;
/** Zeile ab linker Kante x, Oberkante y. je(i, mitte) liefert optional Farbe und darf den Buchstaben bewegen. */
function zeile(g, s, x, y, H, c, je) {
  g.save(); g.translate(x, y); g.scale(H / 5, H / 5); g.translate(.5, .5); g.lineWidth = 1; g.lineCap = 'square'; g.lineJoin = 'miter';
  let ab = 0; lettern(s).forEach((ch, i) => { const z = wert(ch); g.save(); g.translate(ab, 0); g.strokeStyle = je?.(i, x + (ab + z.w / 2) * H / 5) || c; if (z.p) g.stroke(z.p); g.restore(); ab += z.w + LUFT; });
  g.restore();
}
/** Zeilen als Block: jede füllt die Breite. Liefert die Aufteilung, die in w x h am größten wird. */
function block(varianten, w, h, luft = .16) {
  let best;
  for (const L of varianten) {
    const H = L.map((s) => w / breite(s) * 5), l = luft * min(...H) + .03 * w / L.length, ges = H.reduce((a, b) => a + b, 0) + l * (L.length - 1), k = min(1, h / ges);
    if (!best || k * k * ges > best.wert) { let y = 0; best = { wert: k * k * ges, w: w * k, h: ges * k, L: L.map((s, i) => { const z = { s, y, H: H[i] * k }; y += (H[i] + l) * k; return z; }) }; }
  }
  return best;
}
const VIER = ['CHAOS', 'COMPUTER', 'CLUB', 'FLENSBURG'], NAME = [VIER, ['CHAOS COMPUTER', 'CLUB FLENSBURG'], ['CHAOS COMPUTER CLUB FLENSBURG']];
const zeilenVon = (item, vorgabe) => String(item?.text ?? vorgabe).split('\n').map((s) => s.trim().slice(0, 60)).filter(Boolean).slice(0, 12);
/** Kasten mit hartem Schatten wie auf c3fl.de, druck 0..1 = eingedrückt */
function kasten(g, x, y, w, h, c, d, druck, rand = DUNKEL) {
  g.fillStyle = rand; g.fillRect(x + d, y + d, w, h); const v = d * .8 * druck; g.fillStyle = rand; g.fillRect(x + v, y + v, w, h); const l = max(1.5, d * .32); g.fillStyle = c; g.fillRect(x + v + l, y + v + l, w - 2 * l, h - 2 * l); return v;
}

/* ---------- 1. Der volle Name ---------- */
function clname(g, w, h, t, [a, b], st) {
  const T = 16, f = t % T, v = w / h, turm = v > 1.7, m = min(w, h) * .09, key = w + '|' + h; g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  if (st.key !== key) { st.key = key; const th = turm ? h * .8 : 0; st.th = th; st.s = block(turm ? NAME.slice(0, 2) : NAME, w - 2 * m - th * .42, h - 2 * m); }
  const s = st.s, th = st.th, ges = s.w + th * .42, x = (w - ges) / 2 + th * .42, y = (h - s.h) / 2, schatten = mix(a, INK, .75);
  if (turm) { g.save(); g.translate(x - th * .28, h * .5 + th * .5); g.scale(th, th); kalkgrund(g, .012, { lamp: GELB, halo: .022 }); g.restore(); }
  // Eine Welle hebt die Buchstaben nacheinander vom Schatten ab
  s.L.forEach((z, r) => { const d = z.H * .085, je = (dunkel) => (i, X) => { const q = (f / T * 1.5 - .2) - ((X - x) / s.w * .75 + r * .09), hub = q > 0 && q < .22 ? sin(q / .22 * PI) ** 2 : 0, k = 5 / z.H * d; if (dunkel) g.translate(k * (1 + hub * .9), k * (1 + hub * .9)); else { g.translate(-k * hub * .5, -k * hub * .5); return hub > .02 ? mischen(b, GELB, hub) : b; } }; zeile(g, z.s, x, y + z.y, z.H, schatten, je(true)); zeile(g, z.s, x, y + z.y, z.H, b, je(false)); });
  g.restore();
}
const mischen = (a, b, q) => mix(a, b, eng(q));

/* ---------- 2. CCCFL klappt zum vollen Namen auf ---------- */
function clkurz(g, w, h, t, [a, b]) {
  const T = 14, f = t % T, q = ease((f - 3) / 1.6) * ease((T - f) / 1.6), v = w / h, m = min(w, h) * .09, rest = ease((f - 4.1) / 1.4) * ease((T - 1.2 - f) / 1.2), hell = auf(a);
  const H1 = min((w - 2 * m) / breite('CCCFL') * 5, h * .7), x1 = (w - breite('CCCFL', H1)) / 2, y1 = (h - H1) / 2;
  const zwei = v > 2.4, B2 = zwei ? max(breite('CHAOS COMPUTER'), breite('CLUB FLENSBURG')) : breite('FLENSBURG'), n = zwei ? 2 : 4, H2 = min((w - 2 * m) / B2 * 5, (h - 2 * m) / (n + (n - 1) * .22)), x2 = (w - B2 * H2 / 5) / 2, y2 = (h - H2 * (n + (n - 1) * .22)) / 2;
  const platz = [0, 1, 2, 3].map((i) => (zwei ? [x2 + (i % 2 ? breite(i === 1 ? 'CHAOS ' : 'CLUB ', H2) + LUFT * H2 / 5 : 0), y2 + floor(i / 2) * H2 * 1.22] : [x2, y2 + i * H2 * 1.22]));
  g.save(); fill(g, w, h, a); const H = H1 + (H2 - H1) * q; let ab = x1;
  [...'CCCFL'].forEach((ch, i) => {
    const r = min(3, i), [px, py] = platz[r], X2 = px + (i === 4 ? (wert('F').w + LUFT) * H2 / 5 : 0), bogen = sin(PI * q) * h * .05 * (i % 2 ? 1 : -1); // die Buchstaben wandern auf ihren Platz
    zeile(g, ch, ab + (X2 - ab) * q, y1 + (py - y1) * q + bogen, H, i === 4 ? mix(b, hell, rest) : b); ab += (wert(ch).w + LUFT) * H1 / 5;
  });
  if (rest > 0) VIER.forEach((s, i) => { const skip = i === 3 ? 2 : 1, vor = breite(s.slice(0, skip), H2) + LUFT * H2 / 5, [px, py] = platz[i], lang = breite(s, H2) - vor; g.save(); g.beginPath(); g.rect(px + vor - 1, py - H2 * .1, lang * rest + 1, H2 * 1.2); g.clip(); zeile(g, s.slice(skip), px + vor, py, H2, hell); g.restore(); });
  g.restore();
}

/* ---------- 3. Leuchtfeuer: der Strahl von Kalkgrund schreibt den Namen ---------- */
function clfeuer(g, w, h, t, [a, b], st) {
  const T = 11, f = t % T, breit = w / h > 1.45, th = breit ? h * .82 : h * .31, lx = breit ? w - th * .34 : w / 2, meer = h * .93, ly = meer - th * .94, m = min(w, h) * .06, key = w + '|' + h;
  if (st.key !== key) { st.key = key; st.s = breit ? block(NAME.slice(0, 2), lx - th * .3 - 2 * m, h - 2.4 * m) : block([VIER], w - 2 * m, ly - 2 * m - th * .05); }
  const s = st.s, x0 = breit ? m + (lx - th * .3 - 2 * m - s.w) / 2 : (w - s.w) / 2, y0 = breit ? (h - s.h) / 2 - h * .02 : m + (ly - 2 * m - th * .05 - s.h) / 2;
  const [A, E] = breit ? [PI * .78, PI * 1.32] : [PI * 1.02, PI * 1.98], dauer = 6.5, q = f / dauer, w0 = A + (E - A) * (q * 1.24 - .12), an = ease(q * 8) * ease((1.02 - q) * 8), oeff = breit ? .085 : .15, R = hypot(w, h);
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  for (const [k, c] of [[1.9, .1], [1.35, .2], [.8, .34]]) { g.globalAlpha = an; g.fillStyle = mix(a, b, c); g.beginPath(); g.moveTo(lx, ly); g.arc(lx, ly, R, w0 - oeff * k, w0 + oeff * k); g.fill(); } g.globalAlpha = 1;
  s.L.forEach((z) => { const y = y0 + z.y; zeile(g, z.s, x0, y, z.H, WEISS, (i, X) => { let r = atan2(y + z.H / 2 - ly, X - lx); if (r < 0) r += TAU; const seit = f - ((r - A) / (E - A) + .12) / 1.24 * dauer, hell = ease((seit + .35) / .5) * (1 - .62 * ease((seit - 1.6) / 3.4)) * ease((T - f) / 1.2), voll = max(0, 1 - abs(seit) / .8); return hell > .5 ? mischfarbe(WEISS, b, voll * .7) : mix(a, WEISS, .42 + .58 * hell); }); });
  // Wasser und Turm
  g.fillStyle = mix(a, '#2f6bd8', .55); g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 24; i++) g.lineTo(w * i / 24, meer + sin(i * .9 + t * .8) * h * .008); g.lineTo(w, h); g.fill();
  g.translate(lx, meer); g.scale(th, th); kalkgrund(g, .012, { lamp: b, halo: .02 }); g.restore();
}
const mischfarbe = (x, y, q) => mix(x, y, eng(q));

/* ---------- 4. Open Space: Einladung im Stil von c3fl.de. Erste Zeile groß, die übrigen als Kästen ---------- */
const OFFEN = 'OPEN SPACE\nDIENSTAGS AB 19 UHR\nAPENRADER STR. 49\nC3FL.DE';
function clopen(g, w, h, t, [a, b], st, item) {
  const L = zeilenVon(item, OFFEN), [kopf = '', ...r] = L, m = min(w, h) * .08, B = w - 2 * m, Hh = h - 2 * m, breit = w / h > 2.1 && r.length > 0, tief = auf(a) === WEISS ? WEISS : INK;
  g.save(); fill(g, w, h, a); const worte = kopf.split(' '), kb = breit ? B * .44 : B, kh = breit ? Hh : r.length ? Hh * .46 : Hh, key = [w, h, kopf].join('|');
  if (st.key !== key) { st.key = key; st.k = block(worte.length > 1 ? [[kopf], worte, [worte.slice(0, ceil(worte.length / 2)).join(' '), worte.slice(ceil(worte.length / 2)).join(' ')]] : [[kopf]], kb * .97, kh * .96); }
  const k = st.k, ky = m + (breit || !r.length ? (Hh - k.h) / 2 : 0); const kx = r.length ? m : (w - k.w) / 2; k.L.forEach((z) => { const d = z.H * .08; zeile(g, z.s, kx + d, ky + z.y + d, z.H, b); zeile(g, z.s, kx, ky + z.y, z.H, tief); });
  const x = breit ? m + kb + m * .8 : m, bb = w - m - x, oben = breit ? m : m + k.h + m * .7, frei = h - m - oben, z0 = frei / max(1, r.length), H = min(z0 * .42, ...r.map((s) => bb * .86 / breite(s) * 5)), zh = min(z0, H * 3.4), kast = min(zh * .82, H * 2.1), T = 3, dran = floor(t / T) % max(1, r.length), q = sin(PI * eng((t % T) / 1.1));
  const y0 = oben + (frei - (zh * (r.length - 1) + kast)) / (breit ? 2 : 1.4);
  r.forEach((s, i) => { const y = y0 + i * zh, an = i === dran, d = H * .32, br = breite(s, H) + H * 1.5, v = kasten(g, x, y, br, kast, an ? b : WEISS, d, an ? q : 0); zeile(g, s, x + H * .75 + v, y + (kast - H) / 2 + v, H, INK); });
  g.restore();
}

/* ---------- 5. Laufbänder mit dem Namen ---------- */
const BAND = 'CHAOS COMPUTER CLUB FLENSBURG\nC3FL.DE\nHACKSPACE & MAKEPLACE';
function clband(g, w, h, t, [a, b], st, item) {
  const L = zeilenVon(item, BAND), v = w / h, n = v > 3.2 ? 2 : v > 1.3 ? 3 : v > .7 ? 4 : 6, rh = h / n, key = [w, h, a, b, ...L].join('|'); if (st.key !== key) { st.key = key; st.s = []; } g.save();
  for (let i = 0; i < n; i++) {
    const [bg, fg] = [[a, b], [b, a], [ROT, WEISS]][i % 3], y0 = round(i * rh), hh = round((i + 1) * rh) - y0, H = rh * .5, s = L.length ? L[i % L.length] : '';
    if (!st.s[i]) { const W = breite(s || ' ', H) + H * 1.5, c = document.createElement('canvas'); c.width = ceil(W); c.height = max(1, hh); const z = c.getContext('2d'); fill(z, c.width, hh, bg); zeile(z, s, H * .3, (hh - H) / 2, H, fg); z.translate(W - H * .45, hh * .92); z.scale(hh * .82, hh * .82); kalkgrund(z, .016, { lamp: GELB, halo: .03 }); st.s[i] = c; }
    const c = st.s[i], P = c.width, weg = t * rh * (.42 + .1 * hash(i, 5)); for (let x = -((((i % 2 ? -weg : weg) % P) + P) % P); x < w; x += P) g.drawImage(c, x, y0);
  }
  g.restore();
}

/* ---------- 6. Hacks on the Beach: letzte Zeile ist das Datum ---------- */
const BEACH = 'HACKS\nON THE\nBEACH\n08.-10.10.2027';
function clbeach(g, w, h, t, [a, b], st, item) {
  const L = zeilenVon(item, BEACH), datum = L.length > 1 ? L[L.length - 1] : '', K = L.length > 1 ? L.slice(0, -1) : L, m = min(w, h) * .08, meer = h * .74, key = [w, h, ...L].join('|');
  if (st.key !== key) { st.key = key; st.s = K.length ? block([K, [K.join(' ')], [K[0], K.slice(1).join(' ')].filter(Boolean)], w - 2 * m, meer - m * 2.4) : { L: [], w: 0, h: 0 }; }
  const s = st.s, x = (w - s.w) / 2, y = (meer - s.h) / 2; g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  // Tiefstehende Sonne hinter dem Schriftzug
  g.fillStyle = mix(a, ROT, .4); g.beginPath(); g.arc(w * .5, meer, min(h * .62, w * .42), 0, TAU); g.fill();
  const welle = (y0, amp, len, tempo, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); const n = 40; for (let i = 0; i <= n; i++) { const X = w * i / n; g.lineTo(X, y0 + sin(X / len + t * tempo) * amp + sin(X / len * .47 - t * tempo * .6) * amp * .6); } g.lineTo(w, h); g.fill(); }, e = min(w, h);
  welle(meer, e * .018, e * .16, .7, mix(b, WEISS, .28));
  s.L.forEach((z, r) => { const je = (i, X) => { g.translate(0, sin(t * 1.1 + X / w * 6 + r * .6) * .16); }, d = z.H * .07; zeile(g, z.s, x + d, y + z.y + d, z.H, WEISS, je); zeile(g, z.s, x, y + z.y, z.H, INK, je); });
  welle(h * .81, e * .02, e * .13, -.9, b); welle(h * .93, e * .016, e * .11, 1.1, mix(b, INK, .4));
  if (datum) { const H = min(h * .1, (w - 2 * m) * .8 / breite(datum) * 5), bw = breite(datum, H) + H * 1.4, bh = H * 1.9, bx = (w - bw) / 2, by = h * .845 - bh / 2 + sin(t * .9) * e * .008; g.save(); g.translate(w / 2, by + bh / 2); g.rotate(sin(t * .7) * .012); g.translate(-w / 2, -by - bh / 2); kasten(g, bx, by, bw, bh, WEISS, H * .3, 0, INK); zeile(g, datum, bx + H * .7, by + (bh - H) / 2, H, INK); g.restore(); }
  g.restore();
}

export default {
  clname: { name: 'Chaos Computer Club Flensburg', colors: [BLAU, WEISS], draw: clname },
  clkurz: { name: 'CCCFL klappt auf', colors: [INK, GELB], draw: clkurz },
  clfeuer: { name: 'Leuchtfeuer', colors: ['#101a63', GELB], draw: clfeuer },
  clopen: { name: 'Open Space', colors: ['#eeeeee', ROSE], text: OFFEN, label: 'Erste Zeile groß, die übrigen als Kästen', draw: clopen },
  clband: { name: 'Club-Laufbänder', colors: [BLAU, WEISS], text: BAND, label: 'Je Zeile ein Band', draw: clband },
  clbeach: { name: 'Hacks on the Beach', colors: ['#ffcf4d', '#1f6fd0'], text: BEACH, label: 'Letzte Zeile ist das Datum', draw: clbeach },
};
