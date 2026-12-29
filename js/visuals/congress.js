// 40C3 „Model Citizens“: Farben, Würfel mit Auge und Kästen nach dem Styleguide des Kongresses (CC0),
// https://events.ccc.de/congress/2026/infos/styleguide/ – Figuren, Szenen und Pixelschrift selbst gezeichnet.
import { kalkgrund, flame } from './kalkgrund.js';
import { TAU, rgb, fill, hash } from './kit.js';

const INK = '#031202', HELL = '#dfeed5', GRUEN = '#75b54b', TEAL = '#13aea3', BLAU = '#999fcd', PINK = '#eb5d9d',
  ROSA = '#eb6f83', ORANGE = '#f28931', GELB = '#fab93e', WALD = '#3b5831', WEISS = '#ffffff';
const { sin, cos, min, max, abs, floor, round, ceil, PI, hypot, atan2 } = Math;
const mod = (x, m) => ((x % m) + m) % m;
/** Wie mix() aus dem Kit, liefert aber Hex und lässt sich schachteln. */
const mix = (a, b, m) => { const B = rgb(b); return '#' + rgb(a).map((v, i) => round(v + (B[i] - v) * m).toString(16).padStart(2, '0')).join(''); };
const stufe = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const puls = (a, b, c, d, x) => stufe(a, b, x) - stufe(c, d, x);

function form(g, farbe, lw, pfad) {
  g.beginPath(); pfad(); g.fillStyle = farbe; g.fill();
  if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
}
function linie(g, farbe, lw, pfad) { g.beginPath(); pfad(); g.strokeStyle = farbe; g.lineWidth = lw; g.stroke(); }
const poly = (g, p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
const oval = (g, x, y, rx, ry = rx, rot = 0) => { g.moveTo(x + rx * cos(rot), y + rx * sin(rot)); g.ellipse(x, y, rx, ry, rot, 0, TAU); };
const stern = (g, x, y, r, n = 5, innen = .45) => { for (let i = 0; i < n * 2; i++) { const q = i * PI / n - PI / 2, k = i % 2 ? r * innen : r; g[i ? 'lineTo' : 'moveTo'](x + k * cos(q), y + k * sin(q)); } g.closePath(); };
/** Zwischenspeicher neu beginnen, sobald sich Größe oder Farben ändern. st.k = Pixel je Einheit. */
function frisch(g, st, ...schluessel) {
  const k = g.getTransform().a || 1, s = [k, ...schluessel].join();
  if (st.key === s) return false;
  for (const x in st) delete st[x];
  st.key = s; st.k = k; return true;
}
function leinwand(st, w, h, zeichne) {
  const c = document.createElement('canvas'), k = st.k; c.width = ceil(w * k) + 2; c.height = ceil(h * k) + 2;
  const q = c.getContext('2d'); q.scale(k, k); q.lineJoin = 'round'; zeichne(q); return { c, w: c.width / k, h: c.height / k };
}
const lege = (g, { c, w, h }, k, x, y) => g.drawImage(c, round(x * k) / k, round(y * k) / k, w, h);

/* ---------- Eigene Pixelschrift, 5 x 7, je Zeichen sieben Zeilen zur Basis 32 ---------- */
const PIXEL = {
  0: 'ehhhhhe', 1: '4c4444e', 2: 'eh168gv', 3: 'eh161he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
  C: 'ehggghe', M: 'hrllhhh', O: 'ehhhhhe', D: 'uhhhhhu', E: 'vgguggv', L: 'ggggggv', I: 'e44444e', T: 'v444444', Z: 'v1248gv', N: 'hpljhhh', S: 'fgge11u', _: '000000v', '?': 'eh12404',
};
const breite = (s) => s.length * 6 - 1;
function pixel(g, s, x, y, p) {
  [...s].forEach((z, i) => [...(PIXEL[z] || '')].forEach((q, r) => {
    const v = parseInt(q, 32);
    for (let c = 0; c < 5; c++) if (v >> (4 - c) & 1) { let e = c; while (e < 4 && v >> (3 - e) & 1) e++; g.rect(x + (i * 6 + c) * p, y + r * p, (e - c + 1) * p, p * 1.03); c = e; }
  }));
}

/* ---------- Gesichter und Bürger ---------- */
/** zu = Lid 0..1, brav = lächeln, sonst Zunge raus */
function augen(g, x, y, d, r, l, bx, by, zu = 0) {
  for (const s of [-1, 1]) {
    if (zu > .85) { linie(g, INK, max(l, r * .3), () => { g.moveTo(x + s * d - r, y); g.quadraticCurveTo(x + s * d, y + r * .5, x + s * d + r, y); }); continue; }
    form(g, WEISS, l, () => oval(g, x + s * d, y, r, r * (1 - zu)));
    form(g, INK, 0, () => oval(g, x + s * d + bx * r * .42, y + by * r * .42 * (1 - zu), r * .52, r * .52 * (1 - zu)));
  }
}
function mund(g, x, y, r, l, brav, t = 0, c = INK) {
  if (!brav) form(g, ROSA, l * .8, () => { const z = r * (1.25 + .15 * sin(t * 3)); g.moveTo(x - r * .1, y + r * .1); g.lineTo(x - r * .1, y + z * .7); g.arc(x + r * .32, y + z * .7, r * .42, PI, 0, true); g.lineTo(x + r * .74, y + r * .1); g.closePath(); });
  linie(g, c, l * 1.5, () => { if (brav) g.arc(x, y - r * .5, r, .35, PI - .35); else { g.moveTo(x - r, y + r * .15); g.lineTo(x + r, y); } });
}
const haupt = (g, y, rx, ry) => { g.moveTo(-rx, y); g.bezierCurveTo(-rx, y - ry * 1.33, rx, y - ry * 1.33, rx, y); };
// Köpfe im Kasten von -.5 bis .5, c = Körperfarbe, z = Zusatzfarbe; Rückgabe: Lage von Augen und Mund
const KOPF = {
  ball(g, l, c) { form(g, c, l, () => oval(g, 0, .02, .34)); return [0, -.06, .13, .105, 0, .16, .1]; },
  dreieck(g, l, c) { form(g, c, l, () => poly(g, [-.42, .34, 0, -.42, .42, .34])); return [0, .04, .12, .1, 0, .22, .08]; },
  bot(g, l, c, z, t, ph) {
    linie(g, INK, l * 1.6, () => { g.moveTo(0, -.2); g.lineTo(0, -.38); g.lineTo(.17, -.38); });
    form(g, mix(z, WEISS, .5 + .5 * sin(t * 2 + ph)), l, () => oval(g, .22, -.38, .065));
    form(g, c, l, () => poly(g, [0, -.3, .38, -.02, .24, .38, -.24, .38, -.38, -.02])); return [0, .02, .14, .105, 0, .23, .09];
  },
  katze(g, l, c, z, t, ph) {
    const o = .03 * max(0, sin(t * 1.3 + ph));
    for (const s of [-1, 1]) { form(g, c, l, () => poly(g, [s * .35, .02, s * (.33 + o), -.42, s * .06, -.24])); form(g, z, 0, () => poly(g, [s * .29, -.1, s * (.29 + o), -.32, s * .15, -.22])); }
    form(g, c, l, () => oval(g, 0, .04, .37, .3));
    linie(g, c === INK ? HELL : INK, l, () => { for (const s of [-1, 1]) for (const y of [.1, .17]) { g.moveTo(s * .22, y); g.lineTo(s * .46, y + (y - .13) * 1.4); } });
    form(g, z, 0, () => poly(g, [-.035, .085, .035, .085, 0, .125])); return [0, -.02, .15, .1, 0, .18, .07];
  },
  moewe(g, l, c, z) { // Möwe mit Elbsegler
    form(g, WEISS, l, () => { g.moveTo(-.34, .5); g.bezierCurveTo(-.2, .3, -.3, .1, -.27, -.06); g.bezierCurveTo(-.26, -.4, .26, -.4, .27, -.06); g.bezierCurveTo(.3, .1, .2, .3, .34, .5); g.closePath(); });
    form(g, '#16305c', l, () => { g.moveTo(-.3, -.2); g.bezierCurveTo(-.36, -.46, .36, -.46, .3, -.2); g.closePath(); });
    form(g, INK, l, () => { g.moveTo(-.29, -.22); g.quadraticCurveTo(0, -.28, .29, -.22); g.quadraticCurveTo(0, -.08, -.29, -.22); });
    return [0, -.06, .125, .09, 0, .08, .13];
  },
  kapuze(g, l, c, z) {
    form(g, c, l, () => { g.moveTo(-.42, .5); g.quadraticCurveTo(-.4, .26, -.3, .2); g.bezierCurveTo(-.42, -.2, -.16, -.4, .04, -.46); g.bezierCurveTo(.2, -.3, .4, -.16, .3, .2); g.quadraticCurveTo(.4, .26, .42, .5); g.closePath(); });
    form(g, z, l, () => oval(g, 0, .02, .235, .25));
    linie(g, HELL, l * 1.3, () => { for (const s of [-1, 1]) { g.moveTo(s * .09, .3); g.lineTo(s * .1, .44); } }); return [0, -.02, .1, .085, 0, .15, .07];
  },
  fernseher(g, l, c, z, t) {
    linie(g, INK, l * 1.6, () => { g.moveTo(-.2, -.46); g.lineTo(0, -.26); g.lineTo(.22, -.46); });
    form(g, c, l, () => g.roundRect(-.4, -.27, .8, .62, .06)); form(g, INK, 0, () => { g.rect(-.28, .35, .1, .07); g.rect(.18, .35, .1, .07); });
    form(g, z, l, () => g.roundRect(-.32, -.2, .5, .48, .1)); form(g, INK, 0, () => { oval(g, .29, -.09, .045); oval(g, .29, .05, .045); }); return [-.07, 0, .11, .085, -.07, .16, .075];
  },
  einhorn(g, l, c, z) {
    form(g, z, l, () => { g.moveTo(.02, -.3); g.bezierCurveTo(.5, -.4, .46, .1, .42, .46); g.lineTo(.1, .46); g.closePath(); });
    form(g, GELB, l, () => poly(g, [-.12, -.22, -.03, -.5, .06, -.24]));
    for (const s of [-1, 1]) form(g, c, l, () => poly(g, [s * .12, -.2, s * .3, -.36, s * .27, -.08]));
    form(g, c, l, () => { g.moveTo(-.27, -.06); g.bezierCurveTo(-.26, -.34, .26, -.34, .27, -.06); g.bezierCurveTo(.27, .1, .24, .1, .25, .24); g.bezierCurveTo(.24, .46, -.24, .46, -.25, .24); g.bezierCurveTo(-.24, .1, -.27, .1, -.27, -.06); });
    form(g, z, 0, () => { g.moveTo(-.1, -.27); g.bezierCurveTo(.1, -.3, .16, -.2, .1, -.1); g.quadraticCurveTo(0, -.2, -.1, -.27); });
    form(g, INK, 0, () => { oval(g, -.09, .2, .025); oval(g, .09, .2, .025); }); return [0, -.02, .13, .09, 0, .31, .07];
  },
  dose(g, l, c, z) { // Schuko-Steckdose
    form(g, c, l, () => g.roundRect(-.37, -.35, .74, .72, .1)); form(g, z, l, () => oval(g, 0, .01, .29));
    form(g, INK, 0, () => { g.rect(-.035, -.28, .07, .08); g.rect(-.035, .22, .07, .08); }); return [0, -.02, .13, .085, 0, .14, .07];
  },
};
function buerger(g, l, art, c, z, t, ph, { bx = 0, by = 0, brav = true, zu = 0 } = {}) {
  const [ax, ay, d, r, mx, my, mr] = KOPF[art](g, l, c, z, t, ph);
  augen(g, ax, ay, d, r, l * .9, bx, by, zu);
  if (art === 'moewe') { // Schnabel statt Mund
    if (!brav) form(g, ROSA, l * .7, () => poly(g, [-.05, .12, .1, .12, .06, .32]));
    form(g, ORANGE, l, () => { g.moveTo(-.12, .04); g.quadraticCurveTo(0, -.02, .12, .04); g.quadraticCurveTo(.06, .2, 0, .23); g.quadraticCurveTo(-.06, .2, -.12, .04); });
  } else mund(g, mx, my, mr, l, brav, t + ph, c === INK && /ball|bot|dreieck|katze|einhorn/.test(art) ? HELL : INK);
}
const blinzel = (t, i) => { const p = mod(t + hash(i, 71) * 5, 3.7 + hash(i, 72) * 2); return puls(0, .12, .2, .34, p); };

/* ---------- Würfel mit Auge (Logo des 40C3, CC0) ---------- */
let teile;
const wuerfelteile = () => teile ||= {
  deckel: new Path2D('M52 18.2l6.3-6.3-3.2-3.2-7.2 7.2Q42 12.4 36.1 9V0h-4.5v9q-5.9 3.5-11.8 6.9l-7.2-7.2-3.3 3.2 6.4 6.4Q7.8 22.8 0 27.4q16.9 9.8 33.8 19.6 16.9-9.8 33.8-19.6-7.8-4.6-15.6-9.2z'),
  zeichen: ['M12.6 53.6l-5.1 1.7-.2 5.5-4.5-2.6q1.7-6.3 3.5-12.7l2-6.9L0 33.8v33l6.9 3.8-.2 3.7 5.9 3.5V53.6z',
    'M31.1 51.8l-14.6-8.5V80l14.6 8.4zM26.9 68.3v9.2L20.3 73.9V56.4l6.6 3.6z',
    'M40.5 77.6V59.3l8.8-4.2v-11l-13.1 7.6v36.7l13.1-7.6V70z',
    'M53.1 47.2v6.4l5.4-3.8 5.2-4.1v5.7L55 56.8l.1 7.1 8.7-5.3.1 5.6L53 68.7v10l14.6-8.5V33.6L53.1 42z'].map((d) => new Path2D(d)),
};
/** Mitte im Ursprung, Höhe s. hebt = Deckel offen, pop(i) = Zeichen i springt vor, gast = schaut heraus */
function wuerfel(g, s, lw, { farbe = HELL, iris = GRUEN, hebt = 0, zu = 0, bx = 0, by = 0, pop, gast } = {}) {
  const { deckel, zeichen } = wuerfelteile(), k = s / 90, l = lw / k, hoch = hebt * 27;
  g.save(); g.scale(k, k); g.translate(-33.8, -45); g.lineJoin = 'round';
  form(g, INK, l * 2, () => poly(g, [-1.5, 27.4, 33.8, 7, 69.1, 27.4, 69.1, 67.8, 33.8, 90, -1.5, 67.8]));
  if (hebt > .01) {
    form(g, WALD, 0, () => poly(g, [2, 27.4, 33.8, 9, 65.6, 27.4, 33.8, 46]));
    if (gast) { g.save(); g.beginPath(); poly(g, [-1.5, -60, -1.5, 27.4, 33.8, 47.6, 69.1, 27.4, 69.1, -60]); g.clip(); g.translate(33.8, 58 - hebt * 29); g.scale(38, 38); gast(l / 38 * .8); g.restore(); }
  }
  g.lineWidth = l * 2; g.strokeStyle = INK; g.fillStyle = farbe;
  zeichen.forEach((p, i) => { const d = pop ? pop(i) * 6 : 0; g.save(); g.translate(i < 2 ? -d : d, d * .58); if (d > .1) g.stroke(p); g.fill(p); g.restore(); });
  g.translate(33.8, 27.4 - hoch); g.rotate(hebt * .05); g.translate(-33.8, -27.4);
  if (hebt > .01) form(g, INK, l * 2, () => poly(g, [0, 27.4, 0, 31, 33.8, 50.5, 67.6, 31, 67.6, 27.4, 33.8, 47]));
  g.stroke(deckel); g.fillStyle = farbe; g.fill(deckel);
  form(g, INK, 0, () => oval(g, 33.8, 27.4, 10.4));
  if (zu < .9) {
    const n = 1 - zu;
    form(g, iris, 0, () => oval(g, 33.8 + bx * 3.4, 27.4 + by * 3, 6.6, 6.6 * n)); form(g, INK, 0, () => oval(g, 33.8 + bx * 4.4, 27.4 + by * 3.8, 3.2, 3.2 * n));
    form(g, WEISS, 0, () => oval(g, 31.6 + bx * 4, 25.2 + by * 3.4 + zu * 2, 1.6, 1.6 * n));
  } else form(g, farbe, 0, () => g.rect(24.5, 26.4, 18.6, 2));
  g.restore();
}
const katzengast = (g, t, bx, by, c = PINK) => (l) => buerger(g, l, 'katze', c, HELL, t, 0, { bx, by, zu: blinzel(t, 9) });

/* ---------- 1. Logo ---------- */
function logo(g, w, h, t, [a, b], st) {
  const m = min(w, h), lw = max(1.2, m * .011), weit = w > h * 2.05, S = min(h * .84, w * .98), p = S * .0287;
  const ganz = weit ? S * .77 + S * .16 + breite('CITIZENS') * p : 0, u = mod(t, 16);
  const cx = weit ? (w - ganz) / 2 + S * .385 : w / 2, hebt = puls(9, 9.9, 13.6, 14.4, u), cy = h * .515 + hebt * S * .1 + sin(t * 1.1) * S * .012;
  // Lauter kleine Würfel; eine Welle läuft vom großen nach außen, die bunten schauen zu ihm hin
  const cw = m * .32, hx = cw / 2, hy = cw * .285, hs = cw * .56, nr = ceil(h / (hy + hs)) + 2;
  if (frisch(g, st, w, h, a, b)) {
    st.w = [a, PINK, GELB, ORANGE, TEAL, BLAU].map((c, n) => leinwand(st, cw, hy * 2 + hs * 1.6, (q) => {
      form(q, mix(c, INK, n ? .12 : .16), 0, () => poly(q, [0, hy, hx, hy * 2, hx, hy * 2 + hs * 1.6, 0, hy + hs * 1.6])); form(q, mix(c, INK, n ? .42 : .45), 0, () => poly(q, [cw, hy, hx, hy * 2, hx, hy * 2 + hs * 1.6, cw, hy + hs * 1.6]));
      form(q, n ? c : mix(c, HELL, .32), 0, () => poly(q, [0, hy, hx, 0, cw, hy, hx, hy * 2]));
    }));
    if (weit) st.schrift = ['MODEL', 'MODEL_'].map((z) => leinwand(st, p * 52, p * 22, (q) => {
      for (const [c, d] of [[INK, 1], [b, 0]]) form(q, c, d ? p * 1.5 : 0, () => { for (const e of d ? [0, .5, 1] : [0]) { pixel(q, z, (2 + e) * p, (2 + e) * p, p); pixel(q, 'CITIZENS', (2 + e) * p, (12 + e) * p, p); } });
    }));
  }
  fill(g, w, h, a); g.save(); g.lineJoin = 'round';
  for (let r = -1; r < nr; r++) for (let i = -ceil(cx / cw) - 1; i <= ceil((w - cx) / cw) + 1; i++) {
    const x = cx + (i + (r & 1) / 2) * cw, y0 = r * (hy + hs) + hy * .4, dx = cx - x, dy = cy - y0, e = hypot(dx, dy) + 1, y = y0 - cw * .1 * sin(e / m * 6 - t * 1.4);
    if (x + hx < 0 || x - hx > w) continue;
    const q = hash(i * 3 + 1, r * 5 + 2), bunt = q < .34 && !(weit && x > cx && x < cx + S * 2.05 && abs(y0 - cy) < S * .34); // ruhig hinter der Schrift
    lege(g, st.w[bunt ? 1 + floor(q * 200) % 5 : 0], st.k, x - hx, y - hy);
    if (!bunt) continue;
    const zu = blinzel(t, i + r * 9);
    form(g, INK, 0, () => oval(g, x, y, hx * .5, hy * .56));
    if (zu < .8) { form(g, WEISS, 0, () => oval(g, x, y, hx * .41, hy * .45 * (1 - zu))); form(g, INK, 0, () => oval(g, x + dx / e * hx * .18, y + dy / e * hy * .18, hx * .2, hy * .24 * (1 - zu))); }
  }
  if (weit) lege(g, st.schrift[u % 4 < 2.6 ? 1 : 0], st.k, cx + S * .545 - p * 2, h * .515 - p * 10.5);
  g.translate(cx, cy);
  const bx = sin(t * .5) * .9 * (1 - hebt), by = cos(t * .37) * .6 * (1 - hebt) + hebt;
  wuerfel(g, S * (1 - .16 * hebt), lw, { farbe: b, iris: a, hebt, zu: blinzel(t, 3), bx, by, pop: (i) => sin(PI * stufe(2 + i * .45, 3.3 + i * .45, u)), gast: katzengast(g, t, sin(t * 1.6), .1) });
  g.restore();
}

/* ---------- 2. Musterbürger ---------- */
// Der Suchrahmen prüft alle der Reihe nach. Wer dran ist, benimmt sich; jeder Sechste bleibt schwer zu modellieren.
const ARTEN = Object.keys(KOPF);
const KASTEN = [[GRUEN, INK, PINK], [PINK, HELL, GELB], [GELB, INK, TEAL], [TEAL, HELL, ORANGE], [BLAU, PINK, HELL], [ORANGE, HELL, TEAL], [HELL, GRUEN, PINK], [ROSA, GELB, HELL]];
function musterbuerger(g, w, h, t, [a, b], st) {
  const zz = min(w, h) / 2, sp = max(1, round(w / zz)), re = max(1, round(h / zz)), n = sp * re, bw = w / sp, bh = h / re, z = min(bw, bh);
  const D = 2.8, lw = max(1, z * .022), schritt = floor(t / D), e = mod(t, D);
  let gang = 1; for (const q of [5, 7, 3, 11]) if (n % q && q < n) { gang = q; break; }
  const wer = (s) => mod(s * gang, n), mitte = (i) => [(i % sp + .5) * bw, (floor(i / sp) + .5) * bh];
  const jetzt = wer(schritt), [x0, y0] = mitte(wer(schritt - 1)), [x1, y1] = mitte(jetzt), f = stufe(0, .75, e), sx = x0 + (x1 - x0) * f, sy = y0 + (y1 - y0) * f;
  const stur = mod(schritt, 6) === 4;
  const farben = (i) => { const [k, c, z] = KASTEN[(i % sp * 3 + floor(i / sp) * 5) % 8]; return [k === GRUEN ? b : k, c, z]; };
  if (frisch(g, st, w, h, a, b)) st.grund = leinwand(st, w, h, (g) => { // Kästen mit Strahlen, Rauten oder Streifen
    fill(g, w, h, a);
    for (let i = 0; i < n; i++) {
      const [x, y] = mitte(i), kf = farben(i)[0];
      g.save(); g.translate(x, y); g.beginPath(); g.rect(-bw / 2 + lw, -bh / 2 + lw, bw - 2 * lw, bh - 2 * lw); g.fillStyle = kf; g.fill(); g.clip();
      form(g, mix(kf, i % 2 ? HELL : INK, .16), 0, () => {
        if (i % 3 === 0) for (let k = 0; k < 8; k++) { const q = k * TAU / 8; poly(g, [0, 0, bw * cos(q), bw * sin(q), bw * cos(q + .39), bw * sin(q + .39)]); }
        else if (i % 3 === 1) poly(g, [-bw / 2, 0, 0, -bh / 2, bw / 2, 0, 0, bh / 2]);
        else for (let k = -2; k < 3; k++) { const q = k * bw * .5; poly(g, [q, -bh / 2, q + bw * .25, -bh / 2, q + bw * .25 - bh * .5, bh / 2, q - bh * .5, bh / 2]); }
      });
      g.restore();
    }
  });
  lege(g, st.grund, st.k, 0, 0); g.save(); g.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const [x, y] = mitte(i), r = floor(i / sp), s = i % sp, art = ARTEN[(s * 4 + r * 7 + floor(s / 9)) % 9], [, c, zf] = farben(i);
    const dran = i === jetzt ? stufe(.45, .7, e) * (1 - stufe(D - .25, D, e)) : 0, brav = dran > .5 && !stur;
    const dx = sx - x, dy = sy - y, d = hypot(dx, dy) + z * .1, ph = hash(i, 5) * 9;
    g.save(); if (/moewe|kapuze|einhorn/.test(art)) { g.beginPath(); g.rect(x - bw / 2 + lw, y - bh / 2 + lw, bw - 2 * lw, bh - 2 * lw); g.clip(); } g.translate(x, y);
    const tanz = 1 - (brav ? dran : 0); g.translate(0, z * .02 + sin(t * 2.4 + ph) * z * .025 * tanz); g.rotate(sin(t * 1.2 + ph) * .13 * tanz); g.scale(z * .9, z * .9);
    const frech = hash(i, floor(t / 5 + ph)) < .45;
    buerger(g, lw / z * 1.15, art, c, zf, t, ph, { bx: brav ? 0 : dx / d, by: brav ? 0 : dy / d, brav: brav || (i === jetzt && stur ? false : !frech), zu: blinzel(t, i) });
    g.restore();
    if (dran > .1 && e > 1.7) { // Stempel
      const q = z * .15 * (1 + .5 * (1 - stufe(1.7, 1.95, e))), px = x + bw / 2 - z * .21, py = y + bh / 2 - z * .21;
      form(g, stur ? PINK : HELL, lw * 1.3, () => oval(g, px, py, q));
      if (stur) form(g, INK, 0, () => pixel(g, '?', px - q * .4, py - q * .58, q * .165)); else linie(g, INK, q * .28, () => { g.moveTo(px - q * .45, py); g.lineTo(px - q * .1, py + q * .38); g.lineTo(px + q * .5, py - q * .4); });
    }
  }
  // Suchrahmen mit wandernder Abtastlinie
  const rx = bw / 2 - lw * 2, ry = bh / 2 - lw * 2, q = z * .2, ecken = () => { for (const i of [-1, 1]) for (const j of [-1, 1]) { g.moveTo(sx + i * rx, sy + j * (ry - q)); g.lineTo(sx + i * rx, sy + j * ry); g.lineTo(sx + i * (rx - q), sy + j * ry); } };
  g.lineJoin = 'miter'; linie(g, INK, lw * 5, ecken); linie(g, WEISS, lw * 2.6, ecken);
  if (e > .7 && e < 1.7) { const y = sy - ry + 2 * ry * stufe(.7, 1.7, e); form(g, INK, 0, () => g.rect(sx - rx, y - lw * 1.6, rx * 2, lw * 3.2)); form(g, WEISS, 0, () => g.rect(sx - rx, y - lw * .7, rx * 2, lw * 1.4)); }
  g.restore();
}

/* ---------- 3. Rohrpost ---------- */
const POST = [PINK, TEAL, HELL, ORANGE, BLAU];
function kapsel(g, x, y, rot, d, i, l, t) {
  const c = POST[mod(i, 5)], L = d * 1.42, B = d * .68, art = mod(i, 4);
  g.save(); g.translate(x, y); g.rotate(rot);
  form(g, INK, l, () => { g.roundRect(-L / 2, -B / 2, L * .2, B, B * .2); g.roundRect(L * .3, -B / 2, L * .2, B, B * .2); });
  form(g, c, l, () => g.roundRect(-L * .4, -B * .43, L * .8, B * .86, B * .12));
  if (cos(rot) < -.1) g.rotate(PI); // Inhalt nie kopfüber
  if (art === 0) augen(g, 0, 0, B * .3, B * .24, l * .8, sin(t + i), 0, blinzel(t, i));
  else if (art === 1) { form(g, WEISS, l * .8, () => g.rect(-B * .5, -B * .28, B, B * .56)); linie(g, INK, l * .8, () => { g.moveTo(-B * .5, -B * .28); g.lineTo(0, B * .08); g.lineTo(B * .5, -B * .28); }); }
  else if (art === 2) form(g, INK, 0, () => ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((r, y) => [...r].forEach((v, x) => { if (+v) g.rect((x - 3.5) * B * .1, (y - 3) * B * .1, B * .105, B * .105); })));
  else form(g, INK, 0, () => stern(g, 0, 0, B * .36));
  g.restore();
}
function rohrpost(g, w, h, t, [a, b], st) {
  const m = min(w, h), R = max(4, round(h / (m * .225))), c = h / R, d = c * .84, lw = max(1.2, m * .011), n = 2, C = ceil(w / c);
  if (frisch(g, st, w, h, a, b)) {
    st.rohre = [];
    for (let p = 0; p < n; p++) {
      // Weg auf dem Raster; jedes Rohr hat eigene Zeilen und Spalten, daher kreuzen sie sich nur
      const zeilen = []; for (let r = p; r < R; r += n) zeilen.push(r);
      let q = p ? zeilen.length - 1 : 0, x = p * 1 + 1, ecken = [[-c, (zeilen[q] + .5) * c]], k = 0;
      while (x < C + 1) {
        const y0 = (zeilen[q] + .5) * c; let q2 = floor(hash(k * 3 + p, 17) * zeilen.length); if (q2 === q) q2 = (q + 1) % zeilen.length;
        ecken.push([(x + .5) * c, y0], [(x + .5) * c, (zeilen[q2] + .5) * c]); q = q2; x += k++ % 2 ? 2 : 4;
      }
      ecken.push([w + c * 5, ecken.at(-1)[1]]);
      // Ecken runden und in gleichen Schritten abtasten
      const pts = [], roh = [], r = c * .95;
      ecken.forEach(([x, y], i) => {
        if (!i || i === ecken.length - 1) return roh.push([x, y]);
        const [px, py] = ecken[i - 1], [nx, ny] = ecken[i + 1], v = [Math.sign(x - px), Math.sign(y - py)], u = [Math.sign(nx - x), Math.sign(ny - y)];
        for (let j = 0; j <= 14; j++) { const q = j / 14 * PI / 2; roh.push([x - v[0] * r * (1 - sin(q)) + u[0] * r * (1 - cos(q)), y - v[1] * r * (1 - sin(q)) + u[1] * r * (1 - cos(q))]); }
      });
      const ds = c / 12; let rest = 0;
      for (let i = 1; i < roh.length; i++) { const [x, y] = roh[i - 1], ux = roh[i][0] - x, uy = roh[i][1] - y, len = hypot(ux, uy); if (len < 1e-6) continue; let s = rest; for (; s < len; s += ds) pts.push([x + ux * s / len, y + uy * s / len, atan2(uy, ux)]); rest = s - len; }
      const ringe = []; for (let i = 1; i < ecken.length - 1; i += 2) { const [x, y] = ecken[i], y2 = ecken[i + 1][1], s = Math.sign(y2 - y); ringe.push([x - r, y, 0], [x, y + s * r, 1], [x, y2 - s * r, 1], [x + r, y2, 0]); }
      // Verteiler sitzt auf einer waagerechten Strecke
      const ziel = p ? .6 : .2; let amt = null; for (let i = 2; i < ecken.length - 2; i += 2) { const x = (ecken[i][0] + ecken[i + 1][0]) / 2, y = ecken[i][1]; if (ecken[i + 1][0] - ecken[i][0] > c * 3.5 && x > c * 1.2 && x < w - c * 1.2 && (!amt || abs(x - w * ziel) < abs(amt[0] - w * ziel))) amt = [x, y]; }
      const zug = (q) => { q.beginPath(); pts.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); };
      const glas = p ? HELL : mix(b, HELL, .55);
      const bild = leinwand(st, w, h, (q) => {
        if (!p) {
          fill(q, w, h, a); // Grund mit den Kästchen und Linealen des Styleguides
          const f = mix(a, INK, .16), e = c * 1.0; q.strokeStyle = q.fillStyle = f; q.lineWidth = lw * 1.4;
          for (let y = 0; y * e < h; y++) for (let x = 0; x * e < w; x++) {
            const z = hash(x, y + 40), X = (x + .2) * e, Y = (y + .2) * e, s = e * .6; q.beginPath();
            if (z < .3) { q.rect(X, Y, s, s); q.moveTo(X, Y); q.lineTo(X + s, Y + s); q.moveTo(X + s, Y); q.lineTo(X, Y + s); q.stroke(); }
            else if (z < .5) { stern(q, X + s / 2, Y + s / 2, s * .55, 4, .35); q.fill(); } else if (z < .7) { q.rect(X, Y, s / 2, s); q.fill(); q.strokeRect(X, Y, s, s); }
            else if (z < .85) { poly(q, [X, Y + s / 2, X + s / 2, Y, X + s, Y + s / 2, X + s / 2, Y + s]); q.fill(); }
          }
        }
        for (const [f, br] of [[INK, d + lw * 2], [glas, d], [mix(glas, WEISS, .75), d * .7]]) { zug(q); q.strokeStyle = f; q.lineWidth = br; q.stroke(); }
      });
      st.rohre.push({ pts, ringe: ringe.filter(([x, y], i) => !i || hypot(x - ringe[i - 1][0], y - ringe[i - 1][1]) > d * .5), bild, amt, ds });
    }
    const [A, B] = st.rohre; if (A.amt && B.amt && abs(A.amt[0] - B.amt[0]) < c * 3.5) A.amt = null;
  }
  g.save(); g.lineJoin = 'round';
  st.rohre.forEach(({ pts, ringe, bild, amt, ds }, p) => {
    lege(g, bild, st.k, 0, 0);
    const lang = pts.length * ds, zahl = max(2, round(lang / (c * 4.3))), weg = (t + .45 * sin(t * .9 + p * 2)) * c * 1.9, dreh = p ? -1 : 1; let nah = 9;
    for (let i = 0; i < zahl; i++) {
      const s0 = weg + lang * (i + .5 * hash(i, p + 60)) / zahl, runde = floor(s0 / lang), s = mod(s0, lang), q = (dreh > 0 ? s : lang - s) / ds, j = min(pts.length - 2, floor(q)), f = q - j, A = pts[j], B = pts[j + 1];
      if (j < 0) continue; const x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f;
      if (amt && abs(y - amt[1]) < c * .3) { const e = (x - amt[0]) / c * dreh; if (abs(e) < abs(nah)) nah = e; }
      if (x > -c && x < w + c) kapsel(g, x, y, A[2] + (dreh < 0 ? PI : 0), d, i + p * 2 + runde * 3, lw * .8, t);
    }
    // Muffen
    form(g, p ? TEAL : b, lw, () => { for (const [x, y, hoch] of ringe) if (x > -c && x < w + c) hoch ? g.rect(x - d * .62, y - d * .13, d * 1.24, d * .26) : g.rect(x - d * .13, y - d * .62, d * .26, d * 1.24); });
    if (amt) { // Verteiler schluckt die Kapsel und beult sich aus
      const voll = stufe(1.5, .3, abs(nah)), s = c * 1.75, q = 1 + .1 * voll;
      g.save(); g.translate(amt[0], amt[1]); g.scale(q, 2 - q + .1 * voll);
      form(g, INK, lw, () => { for (const i of [-1, 1]) g.rect(i * s * .5 - s * .09, -d * .66, s * .18, d * 1.32); });
      form(g, p ? GRUEN : b, lw * 1.2, () => g.roundRect(-s / 2, -s / 2, s, s, s * .12));
      form(g, voll > .5 ? WEISS : ORANGE, lw, () => { g.moveTo(-s * .13, -s * .5); g.arc(0, -s * .5, s * .13, PI, 0); g.closePath(); });
      augen(g, 0, -s * .12, s * .2, s * .16, lw, nah < 9 ? max(-1, min(1, nah * .5)) * dreh : 0, .1, .75 * voll);
      if (voll > .5) mund(g, 0, s * .28, s * .17, lw, true); else form(g, INK, 0, () => oval(g, 0, s * .26, s * (.08 + .1 * stufe(3, 1.4, abs(nah))), s * (.05 + .09 * stufe(3, 1.4, abs(nah)))));
      g.restore();
    }
  });
  g.restore();
}

/* ---------- 4. Zeitreise ---------- */
// Geräte stehen auf y = 0, Breite etwa 1, Höhe bis .85. k = 0..1 führt die Pointe vor.
const tasten = (g, x, y, w, h, sp, re) => { for (let j = 0; j < re; j++) for (let i = 0; i < sp; i++) g.rect(x + w * (i + .12) / sp, y + h * (j + .12) / re, w / sp * .76, h / re * .7); };
const hoerer = (g, l, c) => { form(g, c, l, () => { g.moveTo(-.4, -.02); g.bezierCurveTo(-.4, -.24, .4, -.24, .4, -.02); g.lineTo(.4, .1); g.lineTo(.18, .1); g.lineTo(.16, -.02); g.quadraticCurveTo(0, -.07, -.16, -.02); g.lineTo(-.18, .1); g.lineTo(-.4, .1); g.closePath(); }); };
const GERAETE = [
  ['1984', (g, l, b, t, k, auge) => { // Akustikkoppler
    form(g, ORANGE, l, () => poly(g, [-.5, 0, -.46, -.26, .46, -.26, .5, 0]));
    form(g, INK, 0, () => { for (const s of [-1, 1]) oval(g, s * .29, -.26, .15, .06); });
    form(g, HELL, l * .8, () => g.rect(-.13, -.2, .26, .12)); form(g, INK, 0, () => pixel(g, '300', -.1, -.18, .012));
    const j = abs(sin(t * 4)) * .1 * k; linie(g, INK, .035, () => { g.moveTo(.42, -.35 - j); g.bezierCurveTo(.62, -.2, .5, -.6, .62, -.02); });
    g.save(); g.translate(0, -.37 - j); g.rotate(sin(t * 4) * .1 * k); hoerer(g, l, b); augen(g, 0, -.12, .1, .07, l * .8, ...auge); g.restore();
    linie(g, INK, l * 1.4, () => { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const r = .1 + .08 * i + .03 * sin(t * 4); const q = s > 0 ? -1.1 : PI - .1; if (k > .2) { g.moveTo(s * .36 + r * cos(q), -.5 + r * sin(q)); g.arc(s * .36, -.5, r, q, q + 1.2); } } });
  }],
  ['1987', (g, l, b, t, k, auge) => { // Heimcomputer am Fernseher
    linie(g, INK, l * 1.5, () => { g.moveTo(-.18, -.88); g.lineTo(0, -.74); g.lineTo(.2, -.9); });
    form(g, ROSA, l, () => g.roundRect(-.36, -.75, .72, .5, .05)); form(g, '#3a3f9c', l, () => g.roundRect(-.29, -.69, .46, .38, .05)); form(g, INK, 0, () => { oval(g, .27, -.6, .035); oval(g, .27, -.49, .035); });
    augen(g, -.06, -.52, .1, .075, l * .8, ...auge); form(g, HELL, 0, () => { g.rect(-.24, -.38, .3 * (.2 + .8 * k), .03); });
    form(g, HELL, l, () => { g.moveTo(-.5, 0); g.lineTo(-.46, -.17); g.quadraticCurveTo(-.44, -.24, -.38, -.24); g.lineTo(.38, -.24); g.quadraticCurveTo(.44, -.24, .46, -.17); g.lineTo(.5, 0); g.closePath(); });
    form(g, INK, 0, () => { tasten(g, -.4, -.2, .66, .15, 9, 3); tasten(g, .31, -.2, .08, .15, 1, 3); });
  }],
  ['1995', (g, l, b, t, k, auge) => { // PC mit Diskette
    form(g, HELL, l, () => g.roundRect(-.33, -.86, .66, .52, .04)); form(g, TEAL, l, () => g.roundRect(-.26, -.8, .52, .4, .04)); form(g, INK, 0, () => g.rect(-.1, -.34, .2, .06));
    augen(g, 0, -.63, .11, .08, l * .8, ...auge); mund(g, 0, -.48, .06, l, true);
    form(g, HELL, l, () => g.rect(-.46, -.29, .92, .29)); form(g, INK, 0, () => { g.rect(.02, -.2, .34, .035); for (let i = 0; i < 5; i++) g.rect(-.4 + i * .05, -.22, .025, .15); });
    form(g, GRUEN, 0, () => g.rect(.33, -.1, .06, .035));
    g.save(); g.beginPath(); g.rect(0, -.19, .4, .4); g.clip(); g.translate(.19, -.3 + .23 * k); form(g, b, l, () => g.rect(-.13, -.12, .26, .22)); form(g, HELL, 0, () => g.rect(-.08, -.02, .16, .1)); g.restore();
  }],
  ['2005', (g, l, b, t, k, auge) => { // Laptop voller Aufkleber
    const y = -.16 - .54 * (1 - .35 * k * abs(sin(t * 2)));
    form(g, BLAU === b ? HELL : '#c9d3da', l, () => poly(g, [-.38, -.1, .38, -.1, .42, y, -.42, y])); form(g, INK, 0, () => poly(g, [-.33, -.15, .33, -.15, .365, y + .05, -.365, y + .05]));
    const s = -y / .7; g.save(); g.translate(0, (y - .1) / 2 - .03); g.scale(1, s); augen(g, 0, -.03, .13, .1, l * .8, ...auge); linie(g, GRUEN, l * 1.6, () => { g.moveTo(-.07, .13); g.quadraticCurveTo(0, .19, .07, .13); }); g.restore();
    form(g, HELL, l, () => poly(g, [-.4, -.12, .4, -.12, .5, 0, -.5, 0])); form(g, INK, 0, () => { for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) g.rect(-.36 + i * .081 - j * .012, -.1 + j * .035, .06, .024); });
  }],
  ['2013', (g, l, b, t, k, auge) => { // Handy vibriert
    g.save(); g.rotate(sin(t * 9) * .035 * k); g.translate(0, -.43);
    form(g, INK, l, () => g.roundRect(-.24, -.42, .48, .84, .07)); form(g, b, 0, () => g.rect(-.2, -.33, .4, .62)); form(g, HELL, 0, () => { oval(g, 0, .355, .035); g.rect(-.06, -.385, .12, .02); });
    augen(g, 0, -.13, .095, .075, l * .8, ...auge); mund(g, 0, .03, .07, l, k < .4, t);
    form(g, HELL, l * .7, () => { for (let i = 0; i < 3; i++) g.roundRect(-.165 + i * .12, .15, .09, .09, .02); }); g.restore();
    linie(g, INK, l * 1.5, () => { if (k > .3) for (const s of [-1, 1]) for (const i of [0, 1]) { g.moveTo(s * (.33 + i * .08), -.62 + i * .06); g.quadraticCurveTo(s * (.37 + i * .08), -.45, s * (.33 + i * .08), -.28 - i * .06); } });
  }],
  ['2019', (g, l, b, t, k, auge) => { // Leuchtender Badge am Band
    linie(g, INK, .075, () => { g.moveTo(-.2, -1.2); g.lineTo(-.03, -.72); g.moveTo(.2, -1.2); g.lineTo(.03, -.72); }); linie(g, PINK, .045, () => { g.moveTo(-.2, -1.2); g.lineTo(-.03, -.72); g.moveTo(.2, -1.2); g.lineTo(.03, -.72); });
    g.save(); g.translate(0, -.7); g.rotate(sin(t * 1.7) * .06); form(g, '#1f7a3d', l, () => poly(g, [-.26, 0, .26, 0, .42, .16, .42, .5, .26, .66, -.26, .66, -.42, .5, -.42, .16]));
    linie(g, GELB, l * 1.2, () => { for (const s of [-1, 1]) { g.moveTo(s * .3, .48); g.lineTo(s * .2, .56); g.lineTo(s * .05, .56); g.moveTo(s * .33, .3); g.lineTo(s * .33, .42); } });
    for (let i = 0; i < 6; i++) form(g, mix([PINK, GELB, TEAL, ORANGE, HELL, BLAU][i], WEISS, .5 + .5 * sin(t * 2.4 - i)), l * .7, () => oval(g, -.275 + i * .11, .1, .04 + .008 * sin(t * 2.4 - i)));
    form(g, INK, 0, () => g.roundRect(-.27, .19, .54, .27, .03)); augen(g, 0, .32, .12, .085, l * .8, ...auge); g.restore();
  }],
  ['2026', (g, l, b, t, k, auge) => { g.translate(0, -.45); wuerfel(g, .88 - .1 * k, l, { iris: b, hebt: k, bx: auge[0], by: auge[1], zu: auge[2], gast: katzengast(g, t, sin(t * 2), 0, ORANGE) }); }],
];
function zeitreise(g, w, h, t, [a, b], st) {
  const M = min(h / 1.52, w * .8), lw = max(1.2, M * .014), D = 4.2, s = floor(t / D), e = mod(t, D), S = M * 1.3, N = GERAETE.length;
  const f = s + stufe(0, 1.3, e), by = h / 2 + M * .37, k = puls(1.6, 2.1, 3.5, 4.1, e), p = M * .034;
  fill(g, w, h, a); g.save(); g.lineJoin = 'round';
  // Zeitstrahl als Lineal, davor ziehen Sterne langsamer vorbei
  form(g, mix(a, HELL, .45), 0, () => { const v = M * .62; for (let i = floor(f * .4 * S / v) - 1, x; (x = i * v - f * .4 * S + w * .1) < w + v; i++) { const y = by - M * (.35 + .5 * hash(i, 3)), r = M * (.1 + .09 * hash(i, 4)); if (i & 1) stern(g, x, y, r, 4, .35); else poly(g, [x - r, y, x, y - r, x + r, y, x, y + r]); } });
  const ty = by - M * 1.1, d = S / 10;
  form(g, INK, 0, () => { g.rect(0, ty, w, lw * 1.6); for (let i = floor((f * S - w / 2) / d); i * d < f * S + w / 2 + d; i++) g.rect(w / 2 + i * d - f * S, ty, lw * 1.6, M * (mod(i, 10) ? mod(i, 5) ? .035 : .06 : .1)); });
  // Fließband
  form(g, INK, 0, () => g.rect(0, by, w, h)); form(g, b, 0, () => g.rect(0, by + lw * 2, w, M * .055));
  form(g, INK, 0, () => { const q = M * .24; for (let x = -mod(f * S, q); x < w + q; x += q) poly(g, [x, by, x + q * .3, by, x + q * .3 - M * .05, by + M * .08, x - M * .05, by + M * .08]); });
  const von = ceil(f - w / 2 / S - .7), bis = floor(f + w / 2 / S + .7);
  for (let i = von; i <= bis; i++) {
    const [jahr, zeichne] = GERAETE[mod(i, N)], x = w / 2 + (i - f) * S, mitte = i === s + 1, kipp = sin(e * 9) * stufe(1.05, 1.3, e) * (1 - stufe(1.3, 2.1, e)) * .035 - puls(0, .3, .9, 1.3, e) * .05;
    g.save(); g.translate(x, by); g.rotate(kipp); g.scale(M, M);
    const auge = [mitte ? sin(t * 1.5) * .6 : i < s + 1 ? 1 : -1, .1, blinzel(t, i)];
    zeichne(g, lw / M, b, t, mitte ? k : 0, auge); g.restore();
    const B = breite(jahr) * p, y = by + M * .115; // Jahreszahl
    if (y + 7 * p < h) form(g, mitte ? WEISS : mix(INK, HELL, .55), 0, () => pixel(g, jahr, x - B / 2, y, p));
  }
  g.restore();
}

/* ---------- 5. Kurs Kongress: Kalkgrund, Frachter mit Würfel, Fairydust ---------- */
/** Rakete wie Fairydust: bauchiger Rumpf auf drei Flossen, Heck bei y = 0, Spitze bei y = -1 */
function fairydust(g, l, t, c) {
  for (const s of [-1, 1]) form(g, c, l, () => { g.moveTo(s * .13, -.42); g.bezierCurveTo(s * .36, -.34, s * .36, -.12, s * .34, .04); g.quadraticCurveTo(s * .24, -.1, s * .1, -.12); g.closePath(); });
  form(g, INK, l, () => poly(g, [-.1, -.1, .1, -.1, .075, 0, -.075, 0]));
  form(g, WEISS, l, () => { g.moveTo(-.11, -.08); g.bezierCurveTo(-.26, -.45, -.14, -.78, 0, -1); g.bezierCurveTo(.14, -.78, .26, -.45, .11, -.08); g.closePath(); });
  form(g, c, l, () => { g.moveTo(-.135, -.76); g.quadraticCurveTo(-.07, -.9, 0, -1); g.quadraticCurveTo(.07, -.9, .135, -.76); g.quadraticCurveTo(0, -.7, -.135, -.76); });
  form(g, INK, l, () => oval(g, 0, -.54, .11)); form(g, GELB, 0, () => oval(g, 0, -.54, .085)); form(g, INK, 0, () => { oval(g, -.03, -.56, .014); oval(g, .03, -.56, .014); }); linie(g, INK, .015, () => g.arc(0, -.545, .045, .3, PI - .3));
  form(g, c, l, () => poly(g, [-.035, -.34, .035, -.34, .025, .06, -.025, .06]));
}
function katzenmoewe(g, x, y, s, t, i, lw) {
  const gleiten = stufe(-.2, .5, sin(t * .35 + i * 2.1)), f = sin(t * 4 + i * 2) * (1 - gleiten) + .4 * gleiten, l = lw / s;
  g.save(); g.translate(x, y - f * s * .06); g.scale(s, s);
  const fluegel = (dx, c) => { form(g, c, l, () => { g.moveTo(dx - .2, -.02); g.quadraticCurveTo(dx - .24, -.42 * f - .12, dx - .52, -.78 * f - .06); g.quadraticCurveTo(dx + .06, -.62 * f - .1, dx + .2, -.04); g.closePath(); }); form(g, INK, 0, () => poly(g, [dx - .52, -.78 * f - .06, dx - .31, -.52 * f - .08, dx - .22, -.68 * f - .1])); };
  fluegel(.12, BLAU);
  form(g, WEISS, l, () => { g.moveTo(-.62, -.06); g.quadraticCurveTo(-.2, -.2, .16, -.17); g.bezierCurveTo(.28, -.38, .58, -.3, .56, -.08); g.bezierCurveTo(.46, .16, -.1, .24, -.62, .06); g.closePath(); });
  linie(g, INK, l * 1.6, () => g.arc(.38, -.1, .2, PI * 1.12, PI * 1.8)); // Reif mit Katzenohren
  for (const q of [.26, .44]) form(g, i % 2 ? TEAL : GELB, l * .9, () => poly(g, [q - .07, -.27, q + .01, -.46, q + .09, -.26]));
  form(g, ORANGE, l * .9, () => poly(g, [.54, -.16, .78, -.05, .52, -.01])); form(g, INK, 0, () => oval(g, .43, -.13, .038));
  fluegel(-.02, WEISS); g.restore();
}
function kurs(g, w, h, t, [a, b], st) {
  const u = min(h, w * 1.05), lw = max(1.2, u * .012), hz = h * (h > w * 1.4 ? .6 : .56), weit = w > h * 1.7, L = u * .95, n = 4, tief = h - hz;
  const W = (i) => { const p = i / n; return { l: L * (.55 + .45 * p), A: u * (.01 + .03 * p), y0: hz + tief * (.0 + .95 * p) + sin(t * .55 + i * 2) * u * .008, x: (i % 2 ? -1 : 1) * t * u * (.04 + .012 * i) + i * u * .37 }; };
  const kurve = ({ l, A }) => (x) => { const q = x / l * TAU; return -A * (sin(q) + .3 * sin(2 * q + .9)); };
  if (frisch(g, st, w, h, a, b)) {
    st.sonne = leinwand(st, w, hz + u * .06, (q) => { // Himmel aus Kastenstreifen, dahinter die Sonne
      fill(q, w, h, a); const x = w * (weit ? .56 : .66), y = hz, r = u * .36;
      form(q, mix(a, GELB, .4), 0, () => { q.moveTo(x - r * 1.45, y); q.arc(x, y, r * 1.45, PI, 0); }); form(q, GELB, 0, () => { q.moveTo(x - r, y); q.arc(x, y, r, PI, 0); });
      form(q, mix(a, GELB, .4), 0, () => { for (let i = 0; i < 4; i++) q.rect(x - r, y - r * (.12 + .2 * i), r * 2, r * (.075 - .014 * i)); });
      for (let i = 0; i < 9; i++) { const q0 = PI + (i + .5) * PI / 9; form(q, mix(a, GELB, .4), 0, () => { const c = cos(q0), s = sin(q0), k = u * .018; poly(q, [x + c * r * 1.6 - s * k, y + s * r * 1.6 + c * k, x + c * r * 1.6 + s * k, y + s * r * 1.6 - c * k, x + c * r * 1.95 + s * k, y + s * r * 1.95 - c * k, x + c * r * 1.95 - s * k, y + s * r * 1.95 + c * k]); }); }
    });
    st.wellen = [...Array(n).keys()].map((i) => {
      const e = W(i), y = kurve(e), oben = e.A * 1.6 + lw * 2, P = e.l * 2, hell = mix(b, i % 2 ? WEISS : INK, i % 2 ? .22 : .1);
      return { oben, P, ...leinwand(st, P + 2, h - e.y0 + oben + u * .02, (q) => {
        q.translate(0, oben); const bahn = (d, c, f) => { q.beginPath(); q.moveTo(-9, h * 2); for (let x = -9; x < P + 12; x += 4) q.lineTo(x, y(x) + d); q.lineTo(P + 12, h * 2); q.closePath(); if (f) { q.fillStyle = c; q.fill(); } else { q.strokeStyle = c; q.lineWidth = lw * 1.4; q.stroke(); } };
        bahn(0, hell, 1); bahn(tief / n * .34, mix(hell, WEISS, .5), 1); bahn(tief / n * .5, hell, 1); bahn(0, INK);
      }) };
    });
  }
  lege(g, st.sonne, st.k, 0, 0); g.save(); g.lineJoin = 'round';
  const welle = (i) => { const e = W(i), b = st.wellen[i]; for (let x = mod(e.x, b.P) - b.P; x < w; x += b.P) if (x + b.P > 0) lege(g, b, st.k, x, e.y0 - b.oben); };
  const auf = (i, x, tiefe, zeichne) => { const e = W(i), k = kurve(e), y = (x) => e.y0 + k(x - e.x), d = u * .16; g.save(); g.translate(x, (y(x - d) + y(x) + y(x + d)) / 3 + tiefe); g.rotate(atan2(y(x + d) - y(x - d), 2 * d) * .6); zeichne(); g.restore(); };

  // Kalkgrund steht fest, sein Licht schwenkt über den Himmel
  const T = u * .5, lx = w * (weit ? .13 : .2), fuss = hz - u * .02, ly = fuss - T * .945, q = sin(t * .45) * .55 - .12;
  g.globalAlpha = .75;
  for (const s of [0, PI]) { const r = q + s, R = w + h, br = .1; form(g, mix(a, WEISS, .75), 0, () => { g.moveTo(lx, ly); g.lineTo(lx + R * cos(r - br), ly + R * sin(r - br)); g.lineTo(lx + R * cos(r + br), ly + R * sin(r + br)); g.closePath(); }); }
  g.globalAlpha = 1;
  const vogel = (i) => { const zahl = min(6, floor(2 + w / h)), weg = w + u * .8; return [mod(t * u * .06 + weg * (i / zahl + .1 * hash(i, 4)), weg) - u * .4, hz * (.16 + .26 * (i % 2)) + sin(t * .5 + i * 3) * u * .025, u * (.2 - .02 * (i % 3)), zahl]; };
  for (let i = 1; i < vogel(0)[3]; i++) { const [x, y, s] = vogel(i); katzenmoewe(g, x, y, s, t, i, lw); }
  g.save(); g.translate(lx, fuss); g.scale(T, T); kalkgrund(g, lw / T * .7, { halo: lw / T * 1.6, base: true, lamp: '#ffe03a' }); g.restore();

  welle(0);
  if (weit) { // Fairydust startet vom Ponton
    const v = mod(t, 36), hub = stufe(25, 31, v) ** 2.2, schub = v < 31 ? stufe(23, 25, v) : 0, neu = v < 3 ? 1 - stufe(0, 3, v) : 0, px = w * .86, F = u * .46;
    auf(1, px, -u * .05, () => {
      form(g, ORANGE, lw, () => poly(g, [-u * .22, -u * .04, u * .22, -u * .04, u * .18, u * .09, -u * .18, u * .09])); form(g, INK, 0, () => { for (let i = -2; i < 3; i++) g.rect(i * u * .08 - u * .02, -u * .04, u * .04, u * .035); });
      if (schub) form(g, WEISS, 0, () => { for (let i = 0; i < 10; i++) { const p = mod(t * .6 + i / 10, 1), r = u * (.02 + .06 * p) * schub * max(0, 1 - hub * 1.5); if (r > 1) oval(g, (i % 2 ? 1 : -1) * u * (.06 + .24 * p), -u * .05 - u * .05 * sin(p * PI), r); } });
      if (v < 31.2) { g.save(); g.beginPath(); g.rect(-u, -h * 2, u * 2, h * 2 - u * .035); g.clip(); g.translate(schub > .4 && hub < .05 ? sin(t * 12) * u * .002 : 0, -u * .06 - hub * h * 1.3 + neu * F * 1.3); g.scale(F, F); flame(g, t, schub, lw / F); fairydust(g, lw / F, t, a === PINK ? TEAL : a); g.restore(); }
    });
  }
  welle(1);
  // Frachter mit dem Würfel als Decksladung
  const [vx, vy] = vogel(1), sx = weit ? w * .5 + sin(t * .1) * w * .1 : w * .54 + sin(t * .16) * w * .03, B = u * (weit ? .62 : .49);
  auf(2, sx, -u * .075, () => {
    const l = lw; const rauch = [0, 1, 2].map((i) => mod(t * .22 + i / 3, 1));
    form(g, HELL, lw * .8, () => { for (const p of rauch) oval(g, -B * .54 - p * B * .28, -B * .62 - p * B * .24, B * (.03 + .055 * p) * min(1, (1 - p) * 4)); });
    form(g, INK, l, () => g.rect(-B * .61, -B * .56, B * .13, B * .2)); form(g, ORANGE, 0, () => g.rect(-B * .61, -B * .5, B * .13, B * .06));
    form(g, HELL, l, () => { g.rect(-B * .68, -B * .24, B * .42, B * .26); }); form(g, HELL, l, () => g.rect(-B * .63, -B * .42, B * .34, B * .18));
    augen(g, -B * .46, -B * .32, B * .075, B * .058, l * .8, max(-1, min(1, (vx - sx) / u)), -.5, blinzel(t, 2)); form(g, INK, 0, () => { for (let i = 0; i < 3; i++) oval(g, -B * .58 + i * B * .11, -B * .13, B * .026); });
    const S = B * .84; g.save(); g.translate(B * .2, -S * .46 + B * .03); g.rotate(sin(t * .9) * .025);
    const dx = vx - sx - B * .2, dy = vy - (hz - B * .4), r = hypot(dx, dy) + 1; wuerfel(g, S, l * .9, { iris: a, bx: dx / r, by: dy / r, zu: blinzel(t, 5) }); g.restore();
    form(g, a === ROSA ? PINK : '#d8232f', l, () => { g.moveTo(-B * .78, -B * .03); g.lineTo(B * .62, -B * .03); g.quadraticCurveTo(B * .74, -B * .14, B * .92, -B * .17); g.quadraticCurveTo(B * .84, B * .14, B * .62, B * .32); g.lineTo(-B * .62, B * .32); g.quadraticCurveTo(-B * .76, B * .16, -B * .78, -B * .03); });
    form(g, HELL, 0, () => { g.rect(-B * .74, B * .03, B * 1.52, B * .035); });
  });
  welle(2); welle(3);
  g.restore();
}

export default {
  c3logo: { name: '40C3 Würfel', colors: [GRUEN, HELL], draw: logo },
  c3buerger: { name: 'Musterbürger', colors: [INK, GRUEN], draw: musterbuerger },
  c3rohrpost: { name: 'Rohrpost', colors: [GELB, PINK], draw: rohrpost },
  c3zeitreise: { name: 'Zeitreise', colors: [BLAU, PINK], draw: zeitreise },
  c3kurs: { name: 'Kurs Kongress', colors: [PINK, TEAL], draw: kurs },
};
