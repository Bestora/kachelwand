// Chaos Computer Club Flensburg, mit Augenzwinkern: runde Buchstaben, die Unfug machen, eine diebische Möwe,
// die Rakede (Leuchtturm Kalkgrund, Originalgrafik des Clubs) und Punkte in Flensburg.
// Farben aus den Clubgrafiken: Himmel, Meer, Rot, Sand und Gelb von Hacks on the Beach, Nacht aus dem Logo, Rosa von der Qualle.
import { TAU, fill, mix, hash, asset } from './kit.js';
import { kalkgrund } from './kalkgrund.js';
import { eng, ease, zeichen, lettern, letter } from './zwoelf_schrift.js';

const { sin, cos, abs, min, max, floor, ceil, round, hypot, atan2, PI } = Math;
const HIMMEL = '#b6e1f9', MEER = '#3b579a', ROT = '#e73747', SAND = '#fdf2d7', GELB = '#ffd740', NACHT = '#26345f', ROSA = '#f79fc8', STRAND = '#f9d65c', SAHNE = '#ffffff', DUNKEL = '#222222';
export { HIMMEL, MEER, ROT, SAND, GELB, NACHT, ROSA, SAHNE, DUNKEL, HOCH, NAME };
export const auf = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 150 ? DUNKEL : SAHNE; };
/** Federnd ankommen */
export const feder = (v) => { v = eng(v); return 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2; };
export const hops = (v) => (v > 0 && v < 1 ? sin(v * PI) : 0);
export const zeilenVon = (item, vorgabe) => String(item?.text ?? vorgabe).split('\n').map((s) => s.trim().slice(0, 60)).filter(Boolean).slice(0, 12);
export const merke = (st, key, f) => { if (st.key !== key) { st.key = key; st.s = f(); } return st.s; };

/* ---------- Runde Schrift: Mittellinien der Hausschrift mit dickem, rundem Strich ---------- */
const S = 7, L = 4.2, HOCH = 28 + S;
const AUGE = '\u25c9', weit = (ch) => (ch === AUGE ? 26 : zeichen(ch, 2).w); // AUGE steht für ein rundes O, das schauen kann
export const breite = (s, H = HOCH) => (lettern(s).reduce((n, c) => n + weit(c) + S + L, 0) - L) * H / HOCH;
/** Buchstabe um seine Mitte zeichnen, H = Versalhöhe */
export function rund(g, ch, x, y, H, c, dreh = 0, sx = 1, sy = 1) {
  const z = zeichen(ch, 2), m = H / HOCH; if (!z.p && !z.fremd) return;
  g.save(); g.translate(x, y); if (dreh) g.rotate(dreh); g.scale(m * sx, m * sy); g.translate(-z.w / 2, -14);
  if (z.fremd) letter(g, ch, 2, c); else { g.strokeStyle = c; g.lineWidth = S; g.lineCap = g.lineJoin = 'round'; g.stroke(z.p); } g.restore();
}
export function zeile(g, s, x, y, H, c, { mitte, je } = {}) {
  const m = H / HOCH; if (mitte) x -= breite(s, H) / 2;
  lettern(s).forEach((ch, i) => { const w = (weit(ch) + S) * m; const o = je?.(i, x + w / 2) || {}; rund(g, ch, x + w / 2 + (o.x || 0), y + H / 2 + (o.y || 0), H, o.c || c, o.dreh, o.sx, o.sy); x += w + L * m; });
}
/** Zeilen gleicher Höhe so groß wie möglich in w x h; liefert jeden Buchstaben mit Platz */
export function setzen(varianten, w, h, { links = false, abstand = 1.3 } = {}) {
  let best = { H: 0, L: [] }; for (const V of varianten) { const H = min(h / (1 + (V.length - 1) * abstand), ...V.map((s) => w / breite(s) * HOCH)); if (H > best.H) best = { H, L: V }; }
  const { H, L: V } = best, m = H / HOCH, hoch = V.length ? H * (1 + (V.length - 1) * abstand) : 0, B = max(0, ...V.map((s) => breite(s, H))), P = [];
  V.forEach((s, r) => { let x = links ? 0 : (B - breite(s, H)) / 2; lettern(s).forEach((ch) => { const b = (weit(ch) + S) * m; if (ch !== ' ') P.push({ ch, r, x: x + b / 2, y: H / 2 + r * H * abstand, b }); x += b + L * m; }); });
  return { H, B, hoch, P };
}
const NAME = [['CHAOS', 'COMPUTER', 'CLUB', 'FLENSBURG'], ['CHAOS', 'COMPUTER CLUB', 'FLENSBURG'], ['CHAOS COMPUTER', 'CLUB FLENSBURG'], ['CHAOS COMPUTER CLUB FLENSBURG']];

/* ---------- Figuren ---------- */
/** Zwei Augen und ein Lächeln, Einheit = Radius des Gesichts */
export function gesicht(g, c, t, k, { x = 0, y = 0, froh = .5 } = {}) {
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
const lager = new Map();
/** Vereinsgrafik in passender Größe zwischenlagern: Vektorbilder jedes Mal neu zu zeichnen ist auf dem iPad teuer */
export function grafik(name, h) {
  const b = asset(name); if (!b) return null; const H = min(1200, 32 * ceil(max(8, h) / 32)), key = name + H; let c = lager.get(key);
  if (!c) { if (lager.size > 40) lager.clear(); c = document.createElement('canvas'); c.height = H; c.width = max(1, round(H * b.naturalWidth / b.naturalHeight)); c.getContext('2d').drawImage(b, 0, 0, c.width, H); lager.set(key, c); } return c;
}
/** Die Rakede: Turmfuß bei 0,0, Turmhöhe H, schub 0..1 = Feuer */
export function rakede(g, t, H, schub = 1) {
  const F = .628, c = grafik('rakede.webp', H / F); if (!c) { g.save(); g.scale(H, H); kalkgrund(g, .012); g.restore(); return; }
  const B = H / F * c.width / c.height, k = c.height; if (schub > .02) { const l = H / F * (1 - F) * schub * (1 + .07 * sin(t * 9) + .04 * sin(t * 14.3)), b = B * (.8 + .2 * schub); g.drawImage(c, 0, k * F, c.width, k * (1 - F), -b / 2, -H * .006, b, l); }
  g.drawImage(c, 0, 0, c.width, k * F, -B / 2, -H, B, H);
}
/** Punktpapier wie im Profilbild */
export function papier(g, w, h, a) { fill(g, w, h, a); const d = max(9, min(w, h) / 9), r = max(.7, d * .045); g.fillStyle = mix(a, auf(a), .24); g.beginPath(); for (let y = d / 2; y < h; y += d) for (let x = (w % d) / 2; x < w; x += d) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); }

/* ---------- 1. Name mit Eigenleben: ein Buchstabe steht kopf, dann pustet die Rakede alles durcheinander ---------- */
function clname(g, w, h, t, [a, b], st) {
  const T = 18, k = floor(t / T), f = t - k * T, m = min(w, h) * .08, c = auf(a);
  const s = merke(st, w + '|' + h, () => {
    const q = setzen(NAME, w - 2 * m, h - 2.4 * m, { links: w / h < 1.6 }), n = q.P.length, sp = max(2, round(Math.sqrt(n * w / h))), z = ceil(n / sp), x0 = (w - q.B) / 2, y0 = (h - q.hoch) / 2;
    q.P.forEach((p, i) => { const j = (i * 11 + 5) % n; p.x += x0; p.y += y0; p.X = (j % sp + .5 + (hash(i, 1) - .5) * .5) * w / sp; p.Y = (floor(j / sp) + .5 + (hash(i, 2) - .5) * .5) * h / z; }); return q;
  }), H = s.H, n = s.P.length, dreher = floor(hash(k, 7) * n), RH = min(h * .5, w * .42), flug = eng((f - 5.6) / 3.2), rx = -RH + (w + 2 * RH) * flug, ry = h * (.98 - .96 * flug) + sin(flug * 7) * h * .06;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); papier(g, w, h, a);
  s.P.forEach((p, i) => {
    const los = ease((f - 5.6 - 3.2 * (p.x + RH * .8) / (w + 2 * RH)) / 1.1), heim = feder((f - 12 - i * .07) / 1.1), q = los * (1 - heim), X = p.x + (p.X - p.x) * q + sin(t * .8 + i) * H * .12 * q, Y = p.y + (p.Y - p.y) * q + cos(t * .7 + i * 2) * H * .12 * q;
    const nervoes = f > 4.7 && f < 7 ? sin(t * 13 + i * 2) * .05 * ease((f - 4.7) / 1.2) * (1 - los) : 0; let dreh = nervoes + q * ((hash(i, 4) - .5) * 5 + sin(t * .5 + i) * .5), y = 0;
    if (i === dreher) { const um = feder((f - 3) / .9); dreh += f < 6 ? PI * (1 - um) : 0; y = -hops((f - 2.9) / .7) * H * .45; } else if (abs(i - dreher) === 1) y = -hops((f - 3.5) / .4) * H * .1;
    rund(g, p.ch, X, Y + y, H, i < 5 ? b : c, dreh);
  });
  if (flug > 0 && flug < 1) { g.translate(rx, ry); g.rotate(PI / 2 - atan2(h * .96, w + 2 * RH) - cos(flug * 7) * .2); rakede(g, t, RH, 1); }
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

/* ---------- 4. Kalkgrund: erst leuchtet er den Namen an, dann hebt er ab und kommt zurück ---------- */
function clfeuer(g, w, h, t, [a, b], st) {
  const v = w / h, breit = v > 1.45, th = breit ? h * .84 : h * .47, boden = h * .95, m = min(w, h) * .07, lx = breit ? w - m - th * .2 : w / 2, ly = boden - th * .885, c = auf(a);
  const s = merke(st, w + '|' + h, () => { const q = breit ? setzen(NAME, lx - th * .24 - 2 * m, h - 3 * m, { links: true }) : setzen(NAME, w - 2 * m, boden - th - 2.2 * m), x0 = breit ? m + (lx - th * .24 - 2 * m - q.B) / 2 : (w - q.B) / 2, y0 = breit ? (h - q.hoch) / 2 - h * .03 : m + (boden - th - 2.2 * m - q.hoch) / 2; q.P.forEach((p) => { p.x += x0; p.y += y0; p.w = atan2(p.y - ly, p.x - lx); if (p.w < 0) p.w += TAU; }); return q; });
  const T = 33, f = t % T, W = s.P.map((p) => p.w), A = min(...W) - .3, E = max(...W) + .3, w0 = (A + E) / 2 - (E - A) / 2 * cos(f / 5.5 * PI), oeff = breit ? .16 : .24, R = hypot(w, h), licht = ease(f / .8) * ease((22 - f) / .8);
  const zuend = ease((f - 22.4) / 1.4) * ease((32.6 - f) / .9), rauf = eng((f - 24) / 2.6), runter = eng((f - 28.4) / 3.4), hoch = (h * 1.25) * (f < 27.5 ? rauf * rauf : (1 - runter) ** 2), beben = zuend * eng(1 - hoch / h * 1.6), ruettel = sin(t * 31) * beben * th * .004;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  if (licht > 0) for (const [k, q] of [[1.25, .14], [.95, .28], [.62, .46]]) { g.fillStyle = mix(a, b, q * licht); g.beginPath(); g.moveTo(lx, ly); g.arc(lx, ly, R, w0 - oeff * k, w0 + oeff * k); g.fill(); }
  s.P.forEach((p, i) => { const q = licht * Math.exp(-(((p.w - w0) / oeff) ** 2) * 1.6), hell = max(min(1, q * 1.6), 1 - licht); rund(g, p.ch, p.x, p.y - q * s.H * .1 - beben * abs(sin(t * 9 + i * 1.7)) * s.H * .1, s.H, mix(mix16(a, c, .6), c, hell), q * .09 * sin(t * 5 + i) + beben * .05 * sin(t * 11 + i)); });
  const welle = (y, k, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 32; i++) { const x = w * i / 32; g.lineTo(x, y + sin(x / h * 5 + t * .9 + k) * h * .011); } g.lineTo(w, h); g.fill(); };
  welle(h * .915, 2, mix(a, NACHT, .45));
  if (beben > .02) { g.fillStyle = SAHNE; g.beginPath(); for (let i = 0; i < 12; i++) { const z = (t * .7 + hash(i, 2)) % 1, d = (i % 2 ? 1 : -1) * z * th * (.2 + .3 * hash(i, 3)), r = th * .05 * beben * sin(PI * min(1, z + .12)) * (1 + hash(i, 4)); if (r > .3) { g.moveTo(lx + d + r, boden); g.arc(lx + d, boden - r * .4, r, 0, TAU); } } g.fill(); }
  g.save(); g.translate(lx + ruettel, boden - hoch); g.rotate(sin(t * 1.1) * .012); rakede(g, t, th, zuend); g.restore();
  if (licht > 0) { g.globalAlpha = licht * .9; const [r1, g1, b1] = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)), v1 = g.createRadialGradient(lx, ly, 0, lx, ly, th * .16); v1.addColorStop(0, `rgba(${r1},${g1},${b1},.95)`); v1.addColorStop(1, `rgba(${r1},${g1},${b1},0)`); g.fillStyle = v1; g.fillRect(lx - th * .2, ly - th * .2, th * .4, th * .4); g.globalAlpha = 1; }
  welle(h * .955, 0, NACHT); g.restore();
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
    const [bg, fg] = [[a, auf(a)], [b, auf(b)], [HIMMEL, DUNKEL], [SAND, DUNKEL]][i % 4], y0 = round(i * rh), hh = max(1, round((i + 1) * rh) - y0), H = rh * .5, s = Z.length ? Z[i % Z.length] : '', R = H * .56;
    if (!B[i]) { const W = (s ? breite(s, H) + H * .5 : 0) + R * 2 + H * .5, q = document.createElement('canvas'); q.width = max(1, ceil(W)); q.height = hh; const x = q.getContext('2d'); fill(x, q.width, hh, bg); zeile(x, s, H * .5, (hh - H) / 2, H, fg); B[i] = q; }
    const q = B[i], P = q.width, weg = t * rh * (.42 + .1 * hash(i, 5)), rl = i % 2 ? 1 : -1; for (let x = -((((i % 2 ? -weg : weg) % P) + P) % P); x < w; x += P) { g.drawImage(q, x, y0); g.save(); g.beginPath(); g.rect(0, y0, w, hh); g.clip(); g.translate(x + P - R * .9, y0 + hh * .66); g.rotate(rl * .3 + sin(t * 2.4 + i) * .06); rakede(g, t, hh * .58, .62); g.restore(); }
  }
  g.restore();
}

/* ---------- 7. Hacks on the Beach nach hotb.c3fl.de: Logo mit Lötschirm auf der Düne, Himmel, Förde und Rakeden ---------- */
const BEACH = '08.-10.10.2027\nSTRANDPAVILLON SOLITÜDE';
function clbeach(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, BEACH), v = w / h, e = min(w, h), B = min(w * .92, h * (v < .7 ? 1 : 1.26)), m = B / 682, x0 = (w - B) / 2, sx = x0 + 528 * m, hoehe = h * (v < .7 ? .54 : .61), tief = h * (v < .7 ? .64 : .71), wasser = tief - h * (v < .7 ? .06 : .1), y0 = hoehe - 297 * m; // Logo 682 x 300 Einheiten, Lötschirm steckt oben in der Düne
  const duene = (x) => { const q = ease((x - sx + B * .62) / (B * .52)), z = ease((x - sx - B * .1) / (w * .5)); return tief + (hoehe - tief) * q * (1 - z * .3) + sin(x / h * 6.1) * h * .006; };
  const woge = (x, k, amp) => (sin(x / w * PI * (1.1 + v * .35) + t * .32 + k) + .35 * sin(x / h * 4.1 - t * .6 + k)) * h * amp;
  const meer = (y, k, amp, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 40; i++) { const x = w * i / 40; g.lineTo(x, y + woge(x, k, amp)); } g.lineTo(w, h); g.fill(); };
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  const n = v > 2 ? 6 : 2, RH = h * (v < .7 ? .1 : .16); for (let i = 0; i < n; i++) { // Rakeden steigen in Bögen aus dem Wasser
    const T = 11 + 5 * hash(i, 1), z = t / T + hash(i, 2), k = floor(z), q = z - k, rand = min(.3, x0 / w), X = w * (rand > .1 ? (i % 2 ? 1 - rand * (.15 + .75 * hash(k, i + 3)) : rand * (.15 + .75 * hash(k, i + 3))) : .05 + .9 * hash(k, i + 3)), dx = w * .22 * (hash(k, i + 9) - .5), P = (q) => [X + dx * q * q * 2 + sin(q * 6 + i) * w * .015, h * 1.1 - q * h * 1.45], [px, py] = P(q), [nx, ny] = P(q + .01);
    g.save(); g.translate(px, py); g.rotate(atan2(ny - py, nx - px) + PI / 2); rakede(g, t + i, RH, 1); g.restore();
  }
  meer(wasser - h * .012, 1.2, .018, mix(a, b, .45)); meer(wasser + h * .03, 0, .014, b);
  // Strand mit Flecken wie auf der Postkarte
  const N = 48, rand = (f) => { for (let i = 0; i <= N; i++) { const x = w * i / N; g.lineTo(x, f(x)); } };
  g.fillStyle = STRAND; g.beginPath(); g.moveTo(-9, h + 9); g.lineTo(-9, duene(0)); rand(duene); g.lineTo(w + 9, duene(w)); g.lineTo(w + 9, h + 9); g.closePath(); g.fill(); g.strokeStyle = DUNKEL; g.lineWidth = 3.2 * m; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = '#e6b83f'; g.beginPath(); const sp = max(5, round(w / e * 9)), d = w / sp; for (let x = 0; x < sp; x++) for (let y = 0; y < ceil(h * .5 / (e * .042)); y++) { const X = (x + hash(x, y)) * d, Y = duene(X) + (y + .75 + hash(y, x + 7) * .7) * e * .042, k = d * (.07 + .15 * hash(x + 3, y + 1)); g.moveTo(X + k, Y); g.ellipse(X, Y, k, k * .55, (hash(y, x) - .5) * .8, 0, TAU); } g.fill();
  // Die Förde schwappt flach auf den Strand und zieht sich zurück
  const lauf = (.35 + .65 * (.5 + .5 * sin(t * .55))) * h * .04, saum = (x) => duene(x) + lauf * (1 - ease((x - sx + B * .62) / (B * .3))) * (1 + .35 * sin(x / h * 9 + t * .5)) - ease((x - sx + B * .5) / (B * .2)) * h * .03;
  const ufer = max(0, sx - B * .38); g.save(); g.beginPath(); g.rect(0, 0, ufer, h); g.clip(); g.fillStyle = b; g.beginPath(); g.moveTo(0, wasser + h * .045); g.lineTo(w, wasser + h * .045); for (let i = N; i >= 0; i--) { const x = w * i / N; g.lineTo(x, max(wasser + h * .045, saum(x))); } g.closePath(); g.fill(); g.strokeStyle = SAHNE; g.lineWidth = 5 * m; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= N * 3; i++) { const x = w * i / N / 3; if (saum(x) < duene(x) + 1.5 * m) break; g.lineTo(x, saum(x)); } g.stroke(); g.restore();
  // Seestern
  const stx = w * (v > 2 ? .93 : .9), sty = min(h * .9, duene(stx) + e * .15), sr = e * .045; g.save(); g.translate(stx, sty); g.rotate(.3); g.fillStyle = ROT; g.strokeStyle = DUNKEL; g.lineWidth = 2.4 * m; g.beginPath(); for (let i = 0; i < 10; i++) { const z = i * PI / 5 - PI / 2, q = i % 2 ? sr * .46 : sr; g.lineTo(cos(z) * q, sin(z) * q); } g.closePath(); g.stroke(); g.fill(); g.restore();
  const schrift = grafik('hotb-schrift.svg', 156 * m), schirm = grafik('hotb-schirm.svg', 300 * m); if (schrift) g.drawImage(schrift, x0, y0 + 120 * m, 500 * m, 156 * m);
  if (schirm) { g.save(); g.translate(sx, y0 + 296 * m); g.rotate(sin(t * .9) * .028 + sin(t * 2.3) * .008); g.drawImage(schirm, -94 * m, -296 * m, 262 * m, 300 * m); g.restore(); }
  if (Z.length) { const oben = tief + h * .062, frei = h * .965 - oben, H = min(frei / (1 + (Z.length - 1) * 1.45), h * .105); Z.forEach((z, i) => { const Hz = min(H, (w * (v > 2 ? .8 : .78)) / breite(z) * HOCH) * (i ? .8 : 1), y = oben + (frei - H * (1 + (Z.length - 1) * 1.45)) / 2 + i * H * 1.45; zeile(g, z, v > 2 ? w / 2 : w * .45, y, Hz, DUNKEL, { mitte: true }); }); }
  g.restore();
}

/* ---------- 8. Quallen: treiben durchs Bild und stupsen die Buchstaben an ---------- */
function qualle(g, t, c, k) { // Schirm um 0,0 mit Radius 1
  const puls = sin(t * 2.1 + k), br = 1 + .07 * puls, ho = 1 - .08 * puls; g.lineCap = 'round'; g.strokeStyle = mix(c, '#c2488f', .28); g.lineWidth = .075;
  for (let i = 0; i < 6; i++) { const x = (-.62 + i * .25) * br, l = 1.5 + .5 * hash(i, k); g.beginPath(); for (let j = 0; j <= 10; j++) { const q = j / 10, X = x * (1 - q * .25) + sin(q * 5 - t * 2.1 + i * .8 + k) * .16 * q, Y = .2 + q * l; j ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }
  g.fillStyle = c; g.beginPath(); g.moveTo(-br, .22); g.bezierCurveTo(-1.08 * br, -1.15 * ho, 1.08 * br, -1.15 * ho, br, .22); for (let i = 0; i < 4; i++) { const x = br - (i + .5) * br / 2; g.quadraticCurveTo(x, .48 + .06 * puls, x - br / 4, .24); } g.closePath(); g.fill();
  g.fillStyle = mix(c, '#ffffff', .45); g.beginPath(); g.ellipse(-.45 * br, -.42 * ho, .2, .1, -.7, 0, TAU); g.fill(); g.save(); g.translate(0, -.02); g.scale(.72, .72); gesicht(g, DUNKEL, t, k, { froh: .7 }); g.restore();
}
function clqualle(g, w, h, t, [a, b], st) {
  const m = min(w, h) * .09, c = auf(a), v = w / h, s = merke(st, w + '|' + h, () => { const q = setzen(NAME, w - 2 * m, h - 2.6 * m, { links: v < 1.6 }); q.P.forEach((p) => { p.x += (w - q.B) / 2; p.y += (h - q.hoch) / 2; }); return q; }), n = v > 2 ? 4 : 2, r = min(w, h) * .13;
  const Q = Array.from({ length: n }, (_, i) => { const T = 17 + 6 * hash(i, 1), z = t / T + i / n, k = floor(z), q = z - k, stoss = q + sin(t * 2.1 + i) * .008; return { k: i, x: w * ((i + .5) / n + (hash(k, i) - .5) * .6 / n) + sin(q * 7 + i) * r * .9, y: h + r * 1.6 - stoss * (h + r * 5.2), r: r * (.75 + .5 * hash(i, 5)), w: cos(q * 7 + i) * .22 }; });
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  g.fillStyle = mix(a, HIMMEL, .3); g.beginPath(); for (let i = 0; i < 18; i++) { const z = (t * (.03 + .03 * hash(i, 1)) + hash(i, 2)) % 1, R = max(1, min(w, h) * (.006 + .01 * hash(i, 3))), x = w * hash(i, 4) + sin(t * .8 + i) * R * 3, y = h * (1.05 - z * 1.1); g.moveTo(x + R, y); g.arc(x, y, R, 0, TAU); } g.fill();
  s.P.forEach((p, i) => { let dx = 0, dy = 0; for (const q of Q) { const X = p.x - q.x, Y = p.y - q.y, d = hypot(X, Y) || 1, R = q.r * 1.25 + s.H * .5, k = d < R * 1.5 ? ease((R * 1.5 - d) / R) : 0; dx += X / d * k * s.H * .5; dy += Y / d * k * s.H * .5; } rund(g, p.ch, p.x + dx, p.y + dy + sin(t * 1.1 + p.x / w * 5 + p.r) * s.H * .05, s.H, i < 5 ? b : c, eng(dx / s.H, -.6, .6) * .9 + sin(t * .9 + i) * .03); });
  for (const q of Q) { g.save(); g.translate(q.x, q.y); g.rotate(q.w); g.scale(q.r, q.r); qualle(g, t, b, q.k); g.restore(); } g.restore();
}

export default {
  clname: { name: 'Rakede im Namen', colors: [SAHNE, ROT], draw: clname },
  clfeuer: { name: 'Kalkgrund hebt ab', colors: [MEER, GELB], draw: clfeuer },
  clbeach: { name: 'Hacks on the Beach', colors: [HIMMEL, MEER], text: BEACH, label: 'Zeilen im Sand', draw: clbeach },
  clkurz: { name: 'Diebische Möwe', colors: [ROT, GELB], draw: clkurz },
  clpunkte: { name: 'Punkte in Flensburg', colors: [SAND, ROT], draw: clpunkte },
  clqualle: { name: 'Quallen', colors: [NACHT, ROSA], draw: clqualle },
  clopen: { name: 'Open Space', colors: [HIMMEL, MEER], text: OFFEN, label: 'Erste Zeile groß, die übrigen darunter', draw: clopen },
  clband: { name: 'Club-Laufbänder', colors: [MEER, ROT], text: BAND, label: 'Je Zeile ein Band', draw: clband },
};
