// Chaos Computer Club Flensburg, mit Augenzwinkern: runde Buchstaben, die Unfug machen, eine diebische Möwe,
// ein Leuchtturm mit Augen und Punkte in Flensburg. Petrol, Bernstein, Sahne.
import { TAU, fill, mix, hash } from './kit.js';
import { eng, ease, zeichen, lettern, letter } from './zwoelf_schrift.js';

const { sin, cos, abs, min, max, floor, ceil, round, hypot, atan2, PI } = Math;
const PETROL = '#12404a', BERNSTEIN = '#ffb02e', SAHNE = '#fff6e3', DUNKEL = '#0b2a31';
const auf = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 150 ? DUNKEL : SAHNE; };
/** Federnd ankommen */
const feder = (v) => { v = eng(v); return 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2; };
const hops = (v) => (v > 0 && v < 1 ? sin(v * PI) : 0);
const zeilenVon = (item, vorgabe) => String(item?.text ?? vorgabe).split('\n').map((s) => s.trim().slice(0, 60)).filter(Boolean).slice(0, 12);
const merke = (st, key, f) => { if (st.key !== key) { st.key = key; st.s = f(); } return st.s; };

/* ---------- Runde Schrift: Mittellinien der Hausschrift mit dickem, rundem Strich ---------- */
const S = 7, L = 4.2, HOCH = 28 + S;
const AUGE = '\u25c9', weit = (ch) => (ch === AUGE ? 26 : zeichen(ch, 2).w); // AUGE steht für ein rundes O, das schauen kann
const breite = (s, H = HOCH) => (lettern(s).reduce((n, c) => n + weit(c) + S + L, 0) - L) * H / HOCH;
/** Buchstabe um seine Mitte zeichnen, H = Versalhöhe */
function rund(g, ch, x, y, H, c, dreh = 0, sx = 1, sy = 1) {
  const z = zeichen(ch, 2), m = H / HOCH; if (!z.p && !z.fremd) return;
  g.save(); g.translate(x, y); if (dreh) g.rotate(dreh); g.scale(m * sx, m * sy); g.translate(-z.w / 2, -14);
  if (z.fremd) letter(g, ch, 2, c); else { g.strokeStyle = c; g.lineWidth = S; g.lineCap = g.lineJoin = 'round'; g.stroke(z.p); } g.restore();
}
function zeile(g, s, x, y, H, c, { mitte, je } = {}) {
  const m = H / HOCH; if (mitte) x -= breite(s, H) / 2;
  lettern(s).forEach((ch, i) => { const w = (weit(ch) + S) * m; const o = je?.(i, x + w / 2) || {}; rund(g, ch, x + w / 2 + (o.x || 0), y + H / 2 + (o.y || 0), H, o.c || c, o.dreh, o.sx, o.sy); x += w + L * m; });
}
/** Zeilen gleicher Höhe so groß wie möglich in w x h; liefert jeden Buchstaben mit Platz */
function setzen(varianten, w, h, { links = false, abstand = 1.3 } = {}) {
  let best = { H: 0, L: [] }; for (const V of varianten) { const H = min(h / (1 + (V.length - 1) * abstand), ...V.map((s) => w / breite(s) * HOCH)); if (H > best.H) best = { H, L: V }; }
  const { H, L: V } = best, m = H / HOCH, hoch = V.length ? H * (1 + (V.length - 1) * abstand) : 0, B = max(0, ...V.map((s) => breite(s, H))), P = [];
  V.forEach((s, r) => { let x = links ? 0 : (B - breite(s, H)) / 2; lettern(s).forEach((ch) => { const b = (weit(ch) + S) * m; if (ch !== ' ') P.push({ ch, r, x: x + b / 2, y: H / 2 + r * H * abstand, b }); x += b + L * m; }); });
  return { H, B, hoch, P };
}
const NAME = [['CHAOS', 'COMPUTER', 'CLUB', 'FLENSBURG'], ['CHAOS', 'COMPUTER CLUB', 'FLENSBURG'], ['CHAOS COMPUTER', 'CLUB FLENSBURG'], ['CHAOS COMPUTER CLUB FLENSBURG']];

/* ---------- Figuren ---------- */
/** Zwei Augen und ein Lächeln, Einheit = Radius des Gesichts */
function gesicht(g, c, t, k, { x = 0, y = 0, froh = .5 } = {}) {
  const zu = (t * .31 + hash(k, 5)) % 1 < .035 ? .12 : 1; g.fillStyle = g.strokeStyle = c;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * .3 + x * .16, -.12 + y * .14, .115, .16 * zu, 0, 0, TAU); g.fill(); }
  g.lineCap = 'round'; g.lineWidth = .1; g.beginPath(); g.arc(x * .16, .06 + y * .14, .34, PI / 2 - .5 - froh * .5, PI / 2 + .5 + froh * .5); g.stroke();
}
function punkt(g, x, y, r, c, t, k, o = {}) { g.save(); g.translate(x, y); if (o.dreh) g.rotate(o.dreh); g.scale(r * (o.sx || 1), r * (o.sy || 1)); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); if (o.da !== 0) { g.globalAlpha *= o.da ?? 1; gesicht(g, DUNKEL, t, k, o); } g.restore(); }
/** Möwe, Schnabel nach links, Füße bei 0,0, Spannweite etwa 2.6 */
function moewe(g, t, schatten, akzent, greift) {
  const f = sin(t * 7.5), flug = (s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(s * .02 - .18, -.62); g.bezierCurveTo(.1 + s * .3, -1.0 - f * .35, .35 + s * .62, -1.1 - f * .75, .5 + s * 1.0, -.72 - f * .95); g.bezierCurveTo(.4 + s * .6, -.68 - f * .4, .34 + s * .2, -.42, .32, -.42); g.closePath(); g.fill(); };
  g.lineCap = 'round'; g.strokeStyle = akzent; g.lineWidth = .06; g.beginPath(); for (const s of [0, 1]) { g.moveTo(.02 + s * .16, -.3); g.lineTo(greift ? -.03 + s * .1 : .16 + s * .16, greift ? 0 : -.14); } g.stroke();
  flug(.55, schatten);
  g.fillStyle = SAHNE; g.beginPath(); g.moveTo(-.62, -.72); g.bezierCurveTo(-.5, -.1, .35, -.12, .95, -.52); g.bezierCurveTo(.5, -.72, .1, -.7, -.16, -.86); g.closePath(); g.fill(); g.beginPath(); g.arc(-.42, -.82, .25, 0, TAU); g.fill();
  g.fillStyle = akzent; g.beginPath(); g.moveTo(-.63, -.93); g.quadraticCurveTo(-.86, -.9, -.98, -.72); g.quadraticCurveTo(-.8, -.74, -.62, -.72); g.closePath(); g.fill();
  g.fillStyle = DUNKEL; g.beginPath(); g.arc(-.5, -.87, .05, 0, TAU); g.fill(); g.strokeStyle = DUNKEL; g.lineWidth = .035; g.beginPath(); g.moveTo(-.6, -.99); g.lineTo(-.43, -.95); g.stroke(); // entschlossener Blick
  flug(-.25, SAHNE);
}
function fisch(g, c) { g.fillStyle = c; g.beginPath(); g.ellipse(-.08, 0, .42, .22, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(.2, 0); g.quadraticCurveTo(.4, -.08, .52, -.24); g.quadraticCurveTo(.46, 0, .52, .24); g.quadraticCurveTo(.4, .08, .2, 0); g.fill(); g.fillStyle = DUNKEL; g.beginPath(); g.arc(-.3, -.04, .035, 0, TAU); g.fill(); }
/** Leuchtturm mit Augen, Fuß bei 0,0, Höhe 1. blick -1..1, licht = Farbe der Laterne */
function turm(g, t, akzent, licht, blick, by) {
  const rumpf = () => { g.beginPath(); g.moveTo(-.17, 0); g.lineTo(-.125, -.7); g.quadraticCurveTo(-.12, -.755, -.06, -.755); g.lineTo(.06, -.755); g.quadraticCurveTo(.12, -.755, .125, -.7); g.lineTo(.17, 0); g.quadraticCurveTo(0, .03, -.17, 0); g.closePath(); };
  g.fillStyle = SAHNE; rumpf(); g.fill(); g.save(); rumpf(); g.clip(); g.fillStyle = akzent; for (const y of [-.36, -.12]) { g.beginPath(); g.moveTo(-.3, y - .055); g.quadraticCurveTo(0, y - .025, .3, y - .055); g.lineTo(.3, y + .055); g.quadraticCurveTo(0, y + .085, -.3, y + .055); g.fill(); } g.restore();
  g.fillStyle = licht; g.beginPath(); g.roundRect(-.075, -.9, .15, .13, .03); g.fill();
  g.fillStyle = SAHNE; g.beginPath(); g.roundRect(-.16, -.78, .32, .045, .022); g.fill(); g.fillStyle = akzent; g.beginPath(); g.moveTo(-.12, -.885); g.quadraticCurveTo(-.1, -.985, 0, -.99); g.quadraticCurveTo(.1, -.985, .12, -.885); g.quadraticCurveTo(0, -.905, -.12, -.885); g.fill();
  g.save(); g.translate(0, -.56); g.scale(.13, .13); gesicht(g, DUNKEL, t, 3, { x: blick * 1.3, y: by, froh: .7 }); g.restore();
}

/* ---------- 1. Name mit Eigenleben: ein Buchstabe steht kopf, dann bricht das Chaos aus ---------- */
function clname(g, w, h, t, [a, b], st) {
  const T = 18, k = floor(t / T), f = t - k * T, m = min(w, h) * .08, c = auf(a);
  const s = merke(st, w + '|' + h, () => {
    const q = setzen(NAME, w - 2 * m, h - 2.4 * m, { links: w / h < 1.6 }), n = q.P.length, sp = max(2, round(Math.sqrt(n * w / h))), z = ceil(n / sp), x0 = (w - q.B) / 2, y0 = (h - q.hoch) / 2;
    q.P.forEach((p, i) => { const j = (i * 11 + 5) % n; p.x += x0; p.y += y0; p.X = (j % sp + .5 + (hash(i, 1) - .5) * .5) * w / sp; p.Y = (floor(j / sp) + .5 + (hash(i, 2) - .5) * .5) * h / z; }); return q;
  }), H = s.H, n = s.P.length, dreher = floor(hash(k, 7) * n);
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  s.P.forEach((p, i) => {
    const los = ease((f - 6.2 - hash(i, 3) * .9) / 1.6), heim = feder((f - 12 - i * .07) / 1.1), q = los * (1 - heim), X = p.x + (p.X - p.x) * q + sin(t * .8 + i) * H * .12 * q, Y = p.y + (p.Y - p.y) * q + cos(t * .7 + i * 2) * H * .12 * q;
    const nervoes = f > 5 && f < 6.4 ? sin(t * 13 + i * 2) * .05 * ease((f - 5) / 1.2) : 0; let dreh = nervoes + q * ((hash(i, 4) - .5) * 5 + sin(t * .5 + i) * .5), y = 0;
    if (i === dreher) { const um = feder((f - 3) / .9); dreh += f < 6 ? PI * (1 - um) : 0; y = -hops((f - 2.9) / .7) * H * .45; } else if (abs(i - dreher) === 1) y = -hops((f - 3.5) / .4) * H * .1;
    rund(g, p.ch, X, Y + y, H, p.r === 0 && p.ch && i < 5 ? b : c, dreh);
  });
  g.restore();
}

/* ---------- 2. Die Möwe klaut einen Buchstaben. Manchmal bringt sie einen Fisch zurück ---------- */
function clkurz(g, w, h, t, [a, b], st) {
  const T = 15, k = floor(t / T), f = t - k * T, v = w / h, c = auf(a), s = merke(st, w + '|' + h, () => { const q = setzen([[v > 2 ? 'FLENSBURG' : 'C3FL']], w * .86, h * (v > 2 ? .46 : .5)); q.P.forEach((p) => { p.x += (w - q.B) / 2; p.y += h * .94 - q.H - h * .1; }); return q; }), H = s.H, P = s.P, j = floor(hash(k, 2) * P.length), z = P[j], u = min(H * .72, h * .3), statt = k % 3 === 2;
  const oben = z.y - H / 2, boden = P[0].y + H / 2; g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a); g.fillStyle = mix(a, c, .12); g.fillRect(0, boden + H * .06, w, h);
  // Flugbahn: Füße der Möwe
  const hin = ease(f / 2.6), weg = eng((f - 3.4) / 2.6), rueck = ease((f - 7.6) / 2.6), ab = eng((f - 10.7) / 2.4), re = w - z.x + u * 2, li = z.x + u * 2;
  let mx, my, sicht = true, traegt = false; const schweb = sin(t * 3.7) * u * .05;
  if (f < 3.4) { mx = z.x + re * (1 - hin); my = oben - (1 - hin) ** 2 * h * .3 - hops((f - 2.6) / .8) * u * .1; } else if (f < 6) { traegt = true; const q = weg * weg; mx = z.x - li * q; my = oben - weg * (oben * .62) - schweb * weg; }
  else if (f < 7.6) sicht = false; else if (f < 10.7) { traegt = f < 10.25; mx = z.x + re * (1 - rueck); my = oben - H * .35 - (1 - rueck) * h * .12 + schweb; } else { mx = z.x - li * ab * ab; my = oben - H * .35 - ab * h * .5; }
  const fall = eng((f - 10.25) / .45), da = f < 3.4 || f >= 10.7, platt = f > 10.7 ? hops((f - 10.7) / .35) * .22 : 0;
  P.forEach((p, i) => {
    if (i === j) return; const d = p.x - z.x, nah = 1 / (1 + abs(i - j) * .6); // Nachbarn schauen hinterher und hüpfen beim Aufprall
    const neig = (ease((f - 3.6) / .8) * ease((8.4 - f) / 1)) * -.13 * nah * (d > 0 ? 1 : .5); rund(g, p.ch, p.x, p.y - hops((f - 10.7 - abs(i - j) * .07) / .45) * H * .16 * nah, H, c, neig);
  });
  const beute = (x, y, dreh, sx = 1, sy = 1, ist = statt && f > 7) => { if (!ist) rund(g, z.ch, x, y, H, b, dreh, sx, sy); else { g.save(); g.translate(x, y); g.rotate(dreh); g.scale(H * .95 * sx, H * .95 * sy); fisch(g, b); g.restore(); } };
  if (da) { if (statt && f > 7) { const um = eng((f - 13.2) / .8), y = z.y + H * .28 * (1 - ease(um)); beute(z.x, y - hops(um) * H * .4, 0, max(.05, abs(cos(um * PI))), 1 - platt, um < .5); } else beute(z.x, z.y + H * platt / 2, 0, 1 + platt * .6, 1 - platt); }
  else if (traegt) beute(mx, my + H / 2, sin(t * 4) * .14); else if (f >= 10.25) beute(z.x, z.y - H * .35 * (1 - fall * fall), 0);
  if (sicht) { g.translate(mx, my); g.scale(u, u); g.rotate(f > 3.4 && f < 6 ? .1 : 0); moewe(g, t, mix(a, SAHNE, .72), b, traegt || (f > 2.2 && f < 3.5)); }
  g.restore();
}

/* ---------- 3. Punkte in Flensburg: ab acht ist man im Club ---------- */
function clpunkte(g, w, h, t, [a, b]) {
  const T = 24, f = t % T, v = w / h, n = eng(floor((f - 1.1) / 1.6) + 1, 0, 8), voll = ease((f - 15.2) / .8) * ease((T - .4 - f) / .8), sp = v > 1.5 ? 8 : v < .7 ? 2 : 4, z = 8 / sp, m = min(w, h) * .08, c = auf(a), weg = ease((T - f) / .7);
  const zelle = min((w - 2 * m) / sp, (h - 2 * m) * (v > 1.5 ? .46 : v < .7 ? .68 : .56) / z), r = zelle * .4, x0 = (w - sp * zelle) / 2, th = h - 2 * m - z * zelle, y0 = h - m - z * zelle + (zelle / 2 - r) * .5;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  for (let i = 0; i < 8; i++) { const x = x0 + (i % sp + .5) * zelle, y = y0 + (floor(i / sp) + .5) * zelle; g.fillStyle = mix(a, c, .13); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  for (let i = 0; i < 8; i++) {
    const e = f - .6 - i * 1.6; if (e < 0) continue; const x = x0 + (i % sp + .5) * zelle, y = y0 + (floor(i / sp) + .5) * zelle, q = eng(e / .5), prall = e > .5 ? Math.exp(-(e - .5) * 5) * sin((e - .5) * 16) * .22 : 0, tanz = voll * abs(sin(t * 3.4 + i * .7)) * r * .35;
    g.globalAlpha = weg; punkt(g, x, y - (1 - q * q) * (y + r) - tanz, r, b, t, i, { sx: 1 + prall, sy: 1 - prall, da: ease((f - 14.4 - i * .1) / .4), x: sin(t * .9 + i * .3), y: -.4, froh: .9 });
  }
  g.globalAlpha = 1; const text = (Z, q, hub) => { if (q <= .01) return; const s = setzen(Z, w - 2 * m, th * .84); g.globalAlpha = q; s.P.forEach((p, i) => rund(g, p.ch, (w - s.B) / 2 + p.x, m + (th * .9 - s.hoch) / 2 + p.y - hub * abs(sin(t * 3.4 - i * .35)) * s.H * .12, s.H, p.r === 0 ? c : mix(a, c, .72))); g.globalAlpha = 1; };
  text([[`${n} ${n === 1 ? 'PUNKT' : 'PUNKTE'}`, 'IN FLENSBURG'], [`${n} ${n === 1 ? 'PUNKT' : 'PUNKTE'} IN FLENSBURG`]], 1 - ease(voll * 2.2), 0); text([['WILLKOMMEN', 'IM CLUB'], ['WILLKOMMEN IM CLUB']], ease(voll * 2.2 - 1.2), 1); g.restore();
}

/* ---------- 4. Leuchtturm mit Augen ---------- */
function clfeuer(g, w, h, t, [a, b], st) {
  const v = w / h, breit = v > 1.45, th = breit ? h * .84 : h * .46, boden = h * .95, m = min(w, h) * .07, lx = breit ? w - m - th * .2 : w / 2, ly = boden - th * .835, c = auf(a);
  const s = merke(st, w + '|' + h, () => { const q = breit ? setzen(NAME, lx - th * .24 - 2 * m, h - 3 * m, { links: true }) : setzen(NAME, w - 2 * m, boden - th - 2.2 * m), x0 = breit ? m + (lx - th * .24 - 2 * m - q.B) / 2 : (w - q.B) / 2, y0 = breit ? (h - q.hoch) / 2 : m + (boden - th - 2.2 * m - q.hoch) / 2; q.P.forEach((p) => { p.x += x0; p.y += y0; p.w = atan2(p.y - ly, p.x - lx); if (p.w < 0) p.w += TAU; }); return q; });
  const W = s.P.map((p) => p.w), A = min(...W) - .3, E = max(...W) + .3, ph = t / 5.5, w0 = (A + E) / 2 + (E - A) / 2 * sin(ph * PI), oeff = breit ? .16 : .24, R = hypot(w, h);
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  for (const [k, q] of [[1.25, .1], [.95, .2], [.62, .34]]) { g.fillStyle = mix(a, b, q); g.beginPath(); g.moveTo(lx, ly); g.arc(lx, ly, R, w0 - oeff * k, w0 + oeff * k); g.fill(); }
  s.P.forEach((p, i) => { const q = Math.exp(-(((p.w - w0) / oeff) ** 2) * 1.6); rund(g, p.ch, p.x, p.y - q * s.H * .1, s.H, mix(mix16(a, c, .5), q > .5 ? c : c, min(1, q * 1.6)), q * .09 * sin(t * 5 + i)); });
  g.fillStyle = mix(a, DUNKEL, .55); g.beginPath(); g.ellipse(lx, h * 1.05, breit ? th * .62 : w * .7, h * .12, 0, 0, TAU); g.fill();
  g.translate(lx, boden); g.rotate(sin(t * 1.1) * .018); g.scale(th, th); turm(g, t, b, mix(b, SAHNE, .55), breit ? cos(w0) : cos(w0) * 1.1, sin(w0)); g.restore();
}
const mix16 = (x, y, q) => '#' + mix(x, y, q).match(/\d+/g).map((v) => (+v).toString(16).padStart(2, '0')).join('');

/* ---------- 5. Open Space: jedes O schaut sich um ---------- */
const OFFEN = 'Open Space\ndienstags ab 19 Uhr\nApenrader Str. 49\nc3fl.de';
function clopen(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, OFFEN), r = Z.slice(1), m = min(w, h) * .09, v = w / h, breit = v > 1.9 && r.length > 0, c = auf(a);
  const s = merke(st, [w, h, ...Z].join('|'), () => {
    const o = (Z[0] || '').replace(/o/gi, AUGE).split(/\s+/).filter(Boolean), n = o.length, V = !n ? [] : [[o.join(' ')], ...(n > 1 ? [[o.slice(0, ceil(n / 2)).join(' '), o.slice(ceil(n / 2)).join(' ')]] : []), ...(n > 2 ? [o] : [])];
    const k = setzen(V, breit ? (w - 2 * m) * .46 : w - 2 * m, r.length && !breit ? (h - 2 * m) * .54 : h - 2 * m, { links: true }), zb = breit ? w - 3.2 * m - k.B : w - 2 * m, frei = breit ? h - 2 * m : h - 3 * m - k.hoch;
    const H = r.length ? min(frei / (1 + (r.length - 1) * 1.6), h * .16, ...r.map((q) => zb / breite(q) * HOCH)) : 0; return { k, H, zh: H * (1 + (r.length - 1) * 1.6) };
  }), k = s.k, ges = breit || !r.length ? k.hoch : k.hoch + m * .9 + s.zh, x0 = r.length ? m : (w - k.B) / 2, y0 = (h - ges) / 2;
  g.save(); fill(g, w, h, a); const T = 2.2, n = floor(t / T), q = feder((t % T) / .35), ziel = (i) => [hash(i, 1) * 2 - 1, hash(i, 2) * 2 - 1], [ax, ay] = ziel(n - 1), [zx, zy] = ziel(n), px = ax + (zx - ax) * q, py = ay + (zy - ay) * q;
  k.P.forEach((p, i) => {
    const X = x0 + p.x, Y = y0 + p.y, hub = -hops((t % 9 - 1 - i * .09) / .5) * k.H * .12; if (p.ch !== AUGE) { rund(g, p.ch, X, Y + hub, k.H, c); return; }
    const zu = t % 5.3 < .22 ? .3 + .7 * abs(t % 5.3 - .11) / .11 : 1, e = k.H * .47, lang = min(1, hypot(px, py)) / (hypot(px, py) || 1) * .42; g.save(); g.translate(X, Y + hub); g.scale(e, e * max(.09, zu)); g.fillStyle = SAHNE; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); if (zu > .3) { g.translate(px * lang, py * lang); g.fillStyle = b; g.beginPath(); g.arc(0, 0, .52, 0, TAU); g.fill(); g.fillStyle = DUNKEL; g.beginPath(); g.arc(px * .06, py * .06, .27, 0, TAU); g.fill(); g.fillStyle = SAHNE; g.beginPath(); g.arc(.14, -.16, .09, 0, TAU); g.fill(); } g.restore();
  });
  const x = breit ? m * 2.2 + k.B : m, y = breit ? (h - s.zh) / 2 : y0 + k.hoch + m * .9, dran = floor(t / 3) % max(1, r.length), d = t % 3;
  r.forEach((z, i) => { const an = i === dran ? ease(d / .5) * ease((3 - d) / .5) : 0; zeile(g, z, x + an * s.H * .25, y + i * s.H * 1.6, s.H, mix(c, b, an)); }); g.restore();
}

/* ---------- 6. Laufbänder ---------- */
const BAND = 'CHAOS COMPUTER CLUB FLENSBURG\nHACKEN, WO ANDERE URLAUB MACHEN\nPUNKTE SAMMELN IN FLENSBURG\nMOIN REICHT';
function clband(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, BAND), v = w / h, n = v > 3.2 ? 2 : v > 1.3 ? 3 : v > .7 ? 4 : 6, rh = h / n, B = merke(st, [w, h, a, b, ...Z].join('|'), () => []); g.save();
  for (let i = 0; i < n; i++) {
    const [bg, fg, pt] = [[a, auf(a), b], [b, auf(b), SAHNE], [mix16(a, SAHNE, .16), auf(a), b]][i % 3], y0 = round(i * rh), hh = max(1, round((i + 1) * rh) - y0), H = rh * .5, s = Z.length ? Z[i % Z.length] : '', R = H * .56;
    if (!B[i]) { const W = (s ? breite(s, H) + H * .5 : 0) + R * 2 + H * .5, q = document.createElement('canvas'); q.width = max(1, ceil(W)); q.height = hh; const x = q.getContext('2d'); fill(x, q.width, hh, bg); zeile(x, s, H * .5, (hh - H) / 2, H, fg); B[i] = q; }
    const q = B[i], P = q.width, weg = t * rh * (.42 + .1 * hash(i, 5)), rl = i % 2 ? 1 : -1; let j = 0; for (let x = -((((i % 2 ? -weg : weg) % P) + P) % P); x < w; x += P) { g.drawImage(q, x, y0); punkt(g, x + P - R, y0 + hh / 2 - abs(sin(t * 2.4 + i)) * H * .08, R, pt, t, i * 5 + j++, { dreh: sin(t * 2.4 + i) * .16, x: rl, froh: .8 }); }
  }
  g.restore();
}

/* ---------- 7. Hacks on the Beach: bei Flut schwimmen die Buchstaben auf ---------- */
const BEACH = 'HACKS\nON THE\nBEACH\n08.-10.10.2027';
function clbeach(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, BEACH), datum = Z.length > 1 ? Z[Z.length - 1] : '', K = datum ? Z.slice(0, -1) : Z, m = min(w, h) * .07, c = auf(a), e = min(w, h);
  const s = merke(st, [w, h, ...Z].join('|'), () => { const q = setzen(K.length ? [K, [K.join(' ')], ...(K.length > 2 ? [[K[0], K.slice(1).join(' ')]] : [])] : [], w - 2.4 * m, h * .56), y0 = h * .755 - q.hoch - max(0, h * .56 - q.hoch) * .4; q.P.forEach((p) => { p.x += (w - q.B) / 2; p.y += y0; }); q.unten = y0 + q.hoch; return q; });
  const flut = .5 - .5 * cos(t / 16 * TAU), pegel = h * (.8 - .13 * flut), wog = (x, k = 0) => (sin(x / e * 4.2 + t * 1.05 + k) + .5 * sin(x / e * 7.1 - t * .8 + k * 2)) * e * .016;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a); g.fillStyle = mix(a, SAHNE, .42); g.beginPath(); g.arc(w * .8, h * .3, e * .24, 0, TAU); g.fill();
  const wasser = (y, k, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 40; i++) { const x = w * i / 40; g.lineTo(x, y + wog(x, k)); } g.lineTo(w, h); g.fill(); };
  wasser(pegel - e * .035, 2, mix(b, SAHNE, .45));
  s.P.forEach((p) => { const auftrieb = s.unten - (pegel + wog(p.x)) - s.H * .1, q = max(0, auftrieb), nass = eng(q / (e * .02)); rund(g, p.ch, p.x, p.y - q, s.H, c, nass * (wog(p.x + p.b * .5) - wog(p.x - p.b * .5)) / p.b * .8 + nass * sin(t * 1.2 + p.x) * .03); });
  // Jemand badet
  const bx = ((t * .035) % 1.3 - .15) * w; punkt(g, bx, pegel + wog(bx) - e * .012, e * .055, SAHNE, t, 2, { x: 1, froh: .9, dreh: sin(t * 1.4) * .12 });
  wasser(pegel + e * .012, 0, b); wasser(max(pegel + e * .1, h * .93), 4, mix(b, DUNKEL, .35));
  if (datum) { const oben = pegel + e * .03, H = min(h * .095, (w - 3 * m) / breite(datum) * HOCH); zeile(g, datum, w / 2, oben + (h - oben - H) / 2, H, auf(b), { mitte: true, je: (i, x) => ({ y: wog(x) * .6 }) }); }
  g.restore();
}

export default {
  clname: { name: 'Name mit Eigenleben', colors: [PETROL, BERNSTEIN], draw: clname },
  clkurz: { name: 'Diebische Möwe', colors: [PETROL, BERNSTEIN], draw: clkurz },
  clpunkte: { name: 'Punkte in Flensburg', colors: [PETROL, BERNSTEIN], draw: clpunkte },
  clfeuer: { name: 'Neugieriger Leuchtturm', colors: [PETROL, BERNSTEIN], draw: clfeuer },
  clopen: { name: 'Open Space', colors: [PETROL, BERNSTEIN], text: OFFEN, label: 'Erste Zeile groß, die übrigen darunter', draw: clopen },
  clband: { name: 'Club-Laufbänder', colors: [PETROL, BERNSTEIN], text: BAND, label: 'Je Zeile ein Band', draw: clband },
  clbeach: { name: 'Hacks on the Beach', colors: [BERNSTEIN, '#1d6675'], text: BEACH, label: 'Letzte Zeile ist das Datum', draw: clbeach },
};
