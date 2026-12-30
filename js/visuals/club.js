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

/* ---------- 7. Hacks on the Beach nach hotb.c3fl.de: Logo mit Lötschirm und Strandpavillon auf der Düne, Wind, Wellen, Tonnen und Rakeden ---------- */
/** Tonne, Wasserlinie bei 0, etwa 1 hoch. art 0 = rote Stumpftonne, 1 = grüne Spitztonne, 2 = rot-weiße Kugel */
function boje(g, art, t, l) {
  const f = [ROT, '#1f9d57', ROT][art], form = (c, weg) => { g.beginPath(); weg(); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); }; g.strokeStyle = DUNKEL; g.lineWidth = l; g.lineJoin = g.lineCap = 'round';
  if (art === 2) { form(SAHNE, () => g.arc(0, -.2, .36, 0, TAU)); form(ROT, () => { g.moveTo(-.35, -.28); g.quadraticCurveTo(0, -.16, .35, -.28); g.lineTo(.35, -.1); g.quadraticCurveTo(0, .02, -.35, -.1); }); form(DUNKEL, () => g.roundRect(-.06, -.66, .12, .12, .03)); return; }
  form(f, () => { g.moveTo(-.4, .25); g.lineTo(-.4, -.1); g.quadraticCurveTo(0, -.18, .4, -.1); g.lineTo(.4, .25); });
  if (art) form(f, () => { g.moveTo(-.25, -.14); g.lineTo(0, -.8); g.lineTo(.25, -.14); }); else form(f, () => { g.moveTo(-.24, -.14); g.lineTo(-.19, -.72); g.lineTo(.19, -.72); g.lineTo(.24, -.14); });
  g.fillStyle = SAHNE; g.beginPath(); if (art) { g.moveTo(-.165, -.36); g.lineTo(-.115, -.49); g.lineTo(.115, -.49); g.lineTo(.165, -.36); } else g.rect(-.2, -.52, .4, .16); g.fill();
  const an = ease(sin(t * 1.6 + art * 2) * 3 - 1.4); form(mix('#8a7a45', GELB, an), () => g.arc(0, art ? -.88 : -.82, .09, 0, TAU));
}
/** Strandpavillon Solitüde nach Foto: rund, Säulen, blau spiegelndes Fensterband, weißer Streifen, verglastes Erdgeschoss, oben ein kleiner Aufbau mit ausladendem Dach.
    Mitte unten bei 0,0, halbe Breite 1, Höhe etwa .95. Nachts leuchten die Säulen farbig wie im Video von hotb.c3fl.de. */
const LICHTER = ['#ff4fc3', '#35b8ff', '#ffffff', '#ff4fc3', '#8a5bff'];
function pavillon(g, t, nacht, l) {
  const V = PI / 2, SAEULEN = [-80, -49, -22, 4.5, 31, 55, 80].map((v) => v * PI / 180), Y = (v) => (w) => v + (-.1 + (v + .6) * .28) * cos(w), glas = nacht ? '#ffd98a' : '#4aa8ea', glas2 = nacht ? '#ffe9b8' : '#9bd4f7', wand = nacht ? '#3c4673' : SAHNE, rand = DUNKEL, akt = floor(t / 7);
  const band = (a, b, f1, f2, R = 1) => { g.beginPath(); for (let i = 0; i <= 12; i++) { const w = a + (b - a) * i / 12; g.lineTo(sin(w) * R, f1(w)); } for (let i = 12; i >= 0; i--) { const w = a + (b - a) * i / 12; g.lineTo(sin(w) * R, f2(w)); } g.closePath(); }, strich = (f, R = 1) => { for (let i = 0; i <= 16; i++) { const w = -V + PI * i / 16; i ? g.lineTo(sin(w) * R, f(w)) : g.moveTo(sin(w) * R, f(w)); } };
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = rand; g.lineWidth = l;
  // kleiner Aufbau
  const K = (v, c = .05) => (w) => v - c * cos(w); band(-V, V, K(-.76), K(-.64), .39); g.fillStyle = glas; g.fill(); g.stroke(); g.lineWidth = l * .5; g.beginPath(); for (let v = -75; v <= 75; v += 15) { const w = v * PI / 180; g.moveTo(sin(w) * .39, K(-.76)(w)); g.lineTo(sin(w) * .39, K(-.64)(w)); } g.stroke();
  g.lineWidth = l; g.fillStyle = nacht ? '#4a5278' : '#dfe5ec'; g.beginPath(); g.moveTo(-.36, -.765); g.lineTo(-.47, -.855); g.quadraticCurveTo(0, -.935, .47, -.855); g.lineTo(.36, -.765); g.quadraticCurveTo(0, -.835, -.36, -.765); g.fill(); g.stroke();
  // Rumpf
  band(-V, V, Y(-.6), Y(0)); g.fillStyle = wand; g.fill(); g.stroke();
  const fenster = (o, u, leute) => {
    band(-V, V, Y(o), Y(u)); g.fillStyle = glas; g.fill(); g.save(); g.clip();
    if (nacht) for (let i = 0; i < 6; i++) { g.fillStyle = mix(glas, LICHTER[(i + akt) % 5], .42); g.beginPath(); g.arc(-.9 + i * .36, o - .02, .17, 0, TAU); g.fill(); }
    else { g.fillStyle = glas2; for (let i = 0; i < 6; i++) { const x = -1.02 + i * .4 + sin(t * .12 + i) * .05; g.beginPath(); g.moveTo(x, u + .1); g.lineTo(x + .16, o - .15); g.lineTo(x + .27, o - .15); g.lineTo(x + .11, u + .1); g.fill(); } } // Himmel spiegelt sich
    if (leute) { g.fillStyle = nacht ? DUNKEL : mix(DUNKEL, glas, .45); for (let i = 0; i < 11; i++) { const x = -.92 + i * .185 + sin(t * .22 + i * 2.4) * .05, y = u - .075 - .03 * cos(x * 1.4) * 0 - .03 * hash(i, 1) - abs(sin(t * (1.6 + hash(i, 2)) + i)) * .013; g.beginPath(); g.arc(x, y, .026, 0, TAU); g.fill(); g.beginPath(); g.roundRect(x - .034, y + .022, .068, .3, .03); g.fill(); } }
    g.restore();
  };
  fenster(-.535, -.335, true); fenster(-.15, 0, false);
  band(-V, V, Y(-.335), Y(-.275)); g.fillStyle = nacht ? '#262f57' : '#8b93a3'; g.fill(); // graue Brüstung
  g.strokeStyle = nacht ? '#2a3260' : '#3f4a5c'; g.lineWidth = l * .5; g.beginPath(); for (let k = 0; k < SAEULEN.length - 1; k++) for (let i = 1; i < 5; i++) { const w = SAEULEN[k] + (SAEULEN[k + 1] - SAEULEN[k]) * i / 5; g.moveTo(sin(w), Y(-.535)(w)); g.lineTo(sin(w), Y(-.275)(w)); if (i % 2) { g.moveTo(sin(w), Y(-.15)(w)); g.lineTo(sin(w), Y(0)(w)); } } strich(Y(-.475)); strich(Y(-.335)); g.stroke();
  g.lineWidth = l * .7; g.strokeStyle = rand; g.beginPath(); for (const v of [-.535, -.275, -.15]) strich(Y(v)); g.stroke();
  if (!nacht) { g.fillStyle = '#5a6b8c'; g.beginPath(); for (let k = 0; k < 6; k++) { const w = (SAEULEN[k] + SAEULEN[k + 1]) / 2, x = sin(w), q = cos(w); for (const d of [-.6, 0, .6]) { const X = x + d * .16 * q, r1 = .021; g.moveTo(X + r1 * q, Y(-.212)(w)); g.ellipse(X, Y(-.212)(w), r1 * max(.2, q), r1, 0, 0, TAU); } } g.fill(); } // Zeichen auf dem Streifen
  for (const w of [-.12, .3]) { band(w - .07, w + .07, (q) => Y(-.12)(q), Y(0)); g.fillStyle = nacht ? '#141b3a' : '#5a6b8c'; g.fill(); g.lineWidth = l * .5; g.stroke(); }
  SAEULEN.forEach((w, i) => { const b = .034 * (.35 + .65 * cos(w)), q = ease((t % 7 - 5.4) / 1.6), licht = mix16(LICHTER[(i + akt) % 5], LICHTER[(i + akt + 1) % 5], q); band(w - b, w + b, Y(-.6), Y(.005), 1.012); g.fillStyle = nacht ? mix(licht, '#1b2447', .2) : SAHNE; g.fill(); g.lineWidth = l * .7; g.stroke(); if (nacht) { g.fillStyle = SAHNE; g.beginPath(); g.arc(sin(w) * 1.012, Y(-.2)(w), .028, 0, TAU); g.fill(); } });
  // Dachscheibe: weiße Untersicht, dunkler Rand
  band(-V, V, (w) => -.585 - .125 * cos(w), Y(-.565), 1.085); g.fillStyle = nacht ? '#4a5278' : '#eef2f6'; g.fill(); g.lineWidth = l; g.stroke(); g.lineWidth = l * 2; g.strokeStyle = nacht ? '#1a2146' : '#59616e'; g.beginPath(); strich((w) => -.585 - .125 * cos(w), 1.085); g.stroke();
}
/** Der Pavillon besteht aus vielen Linien: fünfmal je Sekunde zeichnen genügt, dazwischen kommt er als Bild */
function pavillonBild(g, st, x, y, ph, t, nacht, l) {
  const B = ceil(ph * 2.3), H = ceil(ph * 1.12), takt = floor(t * 5), key = B + '|' + H; if (st.pav?.key !== key) { const c = document.createElement('canvas'); c.width = max(1, B); c.height = max(1, H); st.pav = { key, c, takt: -1 }; }
  const P = st.pav; if (P.takt !== takt) { P.takt = takt; const k = P.c.getContext('2d'); k.clearRect(0, 0, B, H); k.save(); k.translate(B / 2, ph); k.scale(ph, ph); pavillon(k, takt / 5, nacht, l); k.restore(); } g.drawImage(P.c, x - B / 2, y - ph);
}
/** Wald hinter dem Pavillon, x0..x1 auf Höhe y(x), H = Baumhöhe */
function wald(g, x0, x1, y, H, t, boe, farben, l) {
  const n = max(3, round((x1 - x0) / (H * .34))); g.strokeStyle = DUNKEL; g.lineWidth = l; for (let lage = 0; lage < 2; lage++) for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * (i + (lage ? .5 : 0)) / n, k = H * (lage ? .5 : .78) * (.75 + .45 * hash(i, lage + 3)), Y = y(min(x1, x)), dx = (sin(t * 1.3 + i * 1.1) * .02 + boe * .05) * k, R = H * (lage ? .23 : .27); g.fillStyle = farben[(i + lage) % farben.length]; g.beginPath(); // Krone aus drei Ballen
    g.moveTo(x - R, Y + 4); g.bezierCurveTo(x - R * 1.5, Y - k * .5, x - R * .9 + dx, Y - k, x - R * .15 + dx, Y - k); g.bezierCurveTo(x + R * .5 + dx, Y - k * 1.12, x + R * 1.25 + dx, Y - k * .8, x + R * 1.05 + dx * .6, Y - k * .5); g.quadraticCurveTo(x + R * 1.4, Y - k * .2, x + R, Y + 4); g.closePath(); if (l) g.stroke(); g.fill(); }
}
/** Strandhafer, biegt sich mit den Böen */
function hafer(g, x0, x1, y, H, t, boe, n, l) {
  for (const s of [0, 1]) { g.strokeStyle = s ? '#7fb069' : '#3f7d45'; g.lineCap = 'round'; g.lineWidth = l; g.beginPath(); for (let i = s; i < n; i += 2) { const x = x0 + (x1 - x0) * (i + hash(i, 1) * .8) / n, k = H * (.55 + .6 * hash(i, 2)), b = ((hash(i, 3) - .45) * .55 + boe * .55 + sin(t * 2.6 - x / H * .7 + hash(i, 4)) * (.05 + .13 * boe)) * k, Y = y(x) + l; g.moveTo(x, Y); g.quadraticCurveTo(x + b * .15, Y - k * .65, x + b, Y - k * (1 - .25 * abs(b / k))); } g.stroke(); }
}
const BEACH = '08.-10.10.2027\nSTRANDPAVILLON SOLITÜDE';
function clbeach(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, BEACH), v = w / h, e = min(w, h), B = min(w * .92, h * (v < .7 ? 1 : 1.26)), m = B / 682, x0 = (w - B) * (v > 1.9 ? .3 : .5), sx = x0 + 528 * m, hoehe = h * (v < .7 ? .54 : .61), tief = h * (v < .7 ? .66 : .75), wasser = hoehe - 12 * m, y0 = hoehe - 297 * m; // Logo 682 x 300 Einheiten, Lötschirm steckt oben in der Düne
  const ph = min(h * .4, (w - sx - B * .19) / 2.45), px = sx + B * .175 + ph * 1.12; // Pavillon rechts vom Schirm
  const duene = (x) => { const q = ease((x - sx + B * .62) / (B * .52)), z = ease((x - (v > 1.9 ? px + ph * 1.4 : sx + B * .1)) / (w * .16)); return tief + (hoehe - tief) * q * (1 - z * (v > 3 ? .9 : .3)) + sin(x / h * 6.1) * h * .006; };
  const boe = ease(.5 + .42 * sin(t * .47) + .3 * sin(t * .29 + 1.7)), lw = 3.2 * m; // Wind kommt von links, boe 0..1
  // Spitze Wellenkämme mit Schaumkronen, die nach rechts ziehen
  const see = (y, len, amp, tempo, k, c, schaum) => {
    const A = amp * (.75 + .5 * boe), u = (x) => x / len * TAU - t * tempo + k, f = (x) => y - A * (cos(u(x)) + .28 * cos(2 * u(x))), n = min(220, ceil(w / len * 14)); g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= n; i++) g.lineTo(w * i / n, f(w * i / n)); g.lineTo(w, h); g.fill();
    if (schaum) { g.strokeStyle = SAHNE; g.lineCap = 'round'; g.lineWidth = lw * schaum; g.beginPath(); for (let i = floor(-t * tempo / TAU + k / TAU) - 1, e = ceil(u(w) / TAU) + 1; i <= e; i++) { const x = (i * TAU + t * tempo - k) / TAU * len, b = len * (.09 + .1 * hash(i, k) * boe); for (let j = 0; j <= 6; j++) { const X = x - b * .8 + b * 1.8 * j / 6; j ? g.lineTo(X, f(X) + lw * .3) : g.moveTo(X, f(X) + lw * .3); } } g.stroke(); }
    return f;
  };
  const tonne = (x, y, gr, art, f) => { g.save(); g.translate(x, f(x) + y); g.rotate((f(x + gr * .4) - f(x - gr * .4)) / (gr * .8) * .8 + .05 + boe * .12 + sin(t * 1.3 + x) * .05); g.scale(gr, gr); boje(g, art, t, lw / gr); g.restore(); };
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a);
  const n = v > 2 ? 6 : 2, RH = h * (v < .7 ? .1 : .16); for (let i = 0; i < n; i++) { // Rakeden steigen in Bögen aus dem Wasser
    const T = 11 + 5 * hash(i, 1), z = t / T + hash(i, 2), k = floor(z), q = z - k, rand = min(.3, x0 / w), X = w * (rand > .1 ? (i % 2 ? 1 - rand * (.15 + .75 * hash(k, i + 3)) : rand * (.15 + .75 * hash(k, i + 3))) : .05 + .9 * hash(k, i + 3)), dx = w * .22 * (hash(k, i + 9) - .5), P = (q) => [X + dx * q * q * 2 + sin(q * 6 + i) * w * .015, h * 1.1 - q * h * 1.45], [px, py] = P(q), [nx, ny] = P(q + .01);
    g.save(); g.translate(px, py); g.rotate(atan2(ny - py, nx - px) + PI / 2); rakede(g, t + i, RH, 1); g.restore();
  }
  // Windstriche mit Kringel
  g.strokeStyle = SAHNE; g.lineCap = 'round'; g.lineWidth = lw * 1.25;
  for (let i = 0; i < (v > 2 ? 5 : 3); i++) { const T = 4.6 + 2 * hash(i, 1), z = t / T + hash(i, 2), k = floor(z), q = z - k, L = e * (.5 + .3 * hash(k, i)), x = w * (hash(k, i + 5) * 1.05 - .15) + q * e * .3, y = hoehe * (.1 + .75 * hash(k, i + 11)), r = L * .1, bis = ease(q * 1.7), ab = ease(q * 1.7 - .7); g.globalAlpha = .55 + .45 * boe; g.beginPath(); let los = true;
    for (let j = 0; j <= 44; j++) { const p = j / 44; if (p > bis || p < ab) continue; let X, Y; if (p < .62) { X = x + L * p / .62; Y = y + sin(p * 9) * r * .22 * (1 - p / .62); } else { const w1 = PI / 2 - (p - .62) / .38 * 4.9, R = r * (1 - (p - .62) / .38 * .55); X = x + L + cos(w1) * R; Y = y - r + sin(w1) * R; } los ? g.moveTo(X, Y) : g.lineTo(X, Y); los = false; } g.stroke(); } g.globalAlpha = 1;
  const kante = max(0, sx - B * .38), BG = min(h * .15, e * .17);
  const f1 = see(wasser + h * .004, h * .19, h * .008, .8, 1, mix(a, b, .42), .55); if (v > 2) tonne(x0 * .9, 0, BG * .55, 1, f1); if (v > 3) tonne(w * .965, 0, BG * .62, 0, f1);
  const f2 = see(wasser + h * .042, h * .28, h * .0125, 1.05, 3, mix(a, b, .74), .8); if (v > 2) tonne(x0 * .2, h * .004, BG * .95, 0, f2); if (v > 3) tonne(w * .9, 0, BG * .8, 1, f2);
  const f3 = see(wasser + h * .088, h * .38, h * .015, 1.25, 5, b, 1.1); if (v > 2) tonne(x0 * .66, h * .012, BG * .62, 2, f3); else { tonne(w * .09, h * .012, BG * .62, 0, f3); tonne(w * .24, h * .018, BG * .56, 1, f3); }
  if (v > 1.9) { const x1 = v > 3 ? px + ph * 1.75 : w + ph * .3; wald(g, px - ph * 1.0, x1, (x) => duene(x) + h * .02, min(ph * 1.15, h * .4), t, boe, ['#3f7d45', '#2f6a3f', '#569450'], lw); pavillonBild(g, st, px, duene(px) - ph * .03, ph, t, false, lw / ph); }
  const schirm = grafik('hotb-schirm.svg', 300 * m); // Der Lötkolben steckt direkt im Sand, der Sandhaufen der Vorlage fällt weg
  if (schirm) { g.save(); g.translate(sx, duene(sx) + 10 * m); g.rotate(boe * .055 - .012 + sin(t * 2.1) * .012 + sin(t * 7.3) * .007 * boe); g.drawImage(schirm, 0, 0, schirm.width, schirm.height * .927, -97 * m, -278 * m, 262 * m, 278 * m); g.restore(); }
  // Strand mit Flecken wie auf der Postkarte
  const N = 48, rand = (f) => { for (let i = 0; i <= N; i++) { const x = w * i / N; g.lineTo(x, f(x)); } };
  const sandKey = [w, h, ...Z].join('|'), sand = st.sand?.key === sandKey ? st.sand.c : (() => { const c = document.createElement('canvas'); c.width = max(1, ceil(w)); c.height = max(1, ceil(h)); const k = c.getContext('2d');
  k.fillStyle = STRAND; k.beginPath(); k.moveTo(-9, h + 9); k.lineTo(-9, duene(0)); for (let i = 0; i <= N; i++) k.lineTo(w * i / N, duene(w * i / N)); k.lineTo(w + 9, duene(w)); k.lineTo(w + 9, h + 9); k.closePath(); k.fill(); k.strokeStyle = DUNKEL; k.lineWidth = 3.2 * m; k.lineJoin = 'round'; k.stroke();
  k.fillStyle = '#e6b83f'; k.beginPath(); const sp = max(5, round(w / e * 9)), d = w / sp; for (let x = 0; x < sp; x++) for (let y = 0; y < ceil(h * .5 / (e * .042)); y++) { const X = (x + hash(x, y)) * d, Y = duene(X) + (y + .75 + hash(y, x + 7) * .7) * e * .042, kk = d * (.07 + .15 * hash(x + 3, y + 1)); k.moveTo(X + kk, Y); k.ellipse(X, Y, kk, kk * .55, (hash(y, x) - .5) * .8, 0, TAU); } k.fill();
  if (Z.length) { const oben = tief + h * .055, frei = h * .965 - oben, H = min(frei / (1 + (Z.length - 1) * 1.45), h * .105); Z.forEach((z, i) => { const Hz = min(H, (w * (v > 2 ? .8 : .78)) / breite(z) * HOCH) * (i ? .8 : 1), y = oben + (frei - H * (1 + (Z.length - 1) * 1.45)) / 2 + i * H * 1.45; zeile(k, z, v > 2 ? w / 2 : w * .45, y, Hz, DUNKEL, { mitte: true }); }); }
  st.sand = { key: sandKey, c }; return c; })(); g.drawImage(sand, 0, 0);
  if (v > 1.9) hafer(g, px - ph * 1.2, v > 3 ? px + ph * 1.7 : w, (x) => duene(x) + h * .012, h * .06, t, boe, round(ph * (v > 3 ? 2.9 : 2.4) / (h * .0125)), lw * .8);
  hafer(g, w * .955, w * 1.01, () => h, h * .15, t, boe, 16, lw); hafer(g, -w * .01, w * (v > 1.9 ? .09 : .045), () => h, h * .12, t, boe, v > 1.9 ? 22 : 10, lw);
  // Die Förde schwappt flach auf den Strand und zieht sich zurück
  const lauf = (.35 + .65 * (.5 + .5 * sin(t * .55))) * h * .04, saum = (x) => duene(x) + lauf * (1 - ease((x - sx + B * .62) / (B * .3))) * (1 + .35 * sin(x / h * 9 + t * .5)) - ease((x - sx + B * .5) / (B * .2)) * h * .03;
  const ufer = max(0, sx - B * .38); g.save(); g.beginPath(); g.rect(0, 0, ufer, h); g.clip(); g.fillStyle = b; g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(w * i / N, wasser + h * .115); for (let i = N; i >= 0; i--) { const x = w * i / N; g.lineTo(x, max(wasser + h * .115, saum(x))); } g.closePath(); g.fill(); g.strokeStyle = SAHNE; g.lineWidth = 5 * m; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= N * 3; i++) { const x = w * i / N / 3; if (saum(x) < duene(x) + 1.5 * m) break; g.lineTo(x, saum(x)); } g.stroke(); g.restore();
  // Böen treiben Sand über die Düne
  g.strokeStyle = '#d9a732'; g.lineWidth = lw * .8; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 26; i++) { const z = (t * (.22 + .16 * hash(i, 1)) + hash(i, 2)) % 1, x = sx - B * .3 + z * (w - sx + B * .4), y = duene(x) - e * (.006 + .055 * hash(i, 3) * sin(z * PI)), l = e * .03 * boe * sin(z * PI) * (.4 + hash(i, 4)); if (l > .8) { g.moveTo(x, y); g.lineTo(x + l, y - l * .12); } } g.stroke();
  // Seestern
  const stx = w * (v > 2 ? .93 : .9), sty = min(h * .9, duene(stx) + e * .15), sr = e * .045; g.save(); g.translate(stx, sty); g.rotate(.3); g.fillStyle = ROT; g.strokeStyle = DUNKEL; g.lineWidth = 2.4 * m; g.beginPath(); for (let i = 0; i < 10; i++) { const z = i * PI / 5 - PI / 2, q = i % 2 ? sr * .46 : sr; g.lineTo(cos(z) * q, sin(z) * q); } g.closePath(); g.stroke(); g.fill(); g.restore();
  const schrift = grafik('hotb-schrift.svg', 156 * m); if (schrift) g.drawImage(schrift, x0, y0 + 120 * m, 500 * m, 156 * m);
  g.restore();
}

/* ---------- 7b. Strandpavillon bei Nacht ---------- */
const PAVILLON = 'STRANDPAVILLON\nSOLITÜDE';
function clpavillon(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, PAVILLON), v = w / h, breit = v > 1.7 && Z.length, m = min(w, h) * .08, ph = breit ? min(h * .66, w * .21) : min(w * .42, h * .42), boden = h * .8, px = breit ? w - m - ph * 1.15 : w / 2, c = auf(a);
  const s = merke(st, [w, h, ...Z].join('|'), () => { const q = Z.length ? setzen([Z, [Z.join(' ')]], breit ? w - 3 * m - ph * 2.3 : w - 2 * m, breit ? h * .5 : boden - ph * 1.02 - 2 * m, { links: breit }) : { P: [], H: 1, B: 0, hoch: 0 }; q.x = breit ? m : (w - q.B) / 2; q.y = breit ? (boden - q.hoch) / 2 : m + max(0, boden - ph * 1.02 - 2 * m - q.hoch) / 2; return q; });
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a); g.fillStyle = mix(a, c, .6); g.beginPath(); for (let i = 0; i < 40; i++) { const x = hash(i, 1) * w, y = hash(i, 2) * boden * .8, r = max(.6, min(w, h) * .004 * (.5 + hash(i, 3))) * (.8 + .3 * sin(t * .8 + i)); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill();
  schein(g, px, boden - ph * .45, ph * 1.9, ph * 1.15, ROSA, .3 + .06 * sin(t * .9)); s.P.forEach((p, i) => rund(g, p.ch, s.x + p.x, s.y + p.y - max(0, sin(t * 1.6 - i * .33)) ** 6 * s.H * .1, s.H, p.r === 0 ? c : b));
  wald(g, breit ? px - ph * 1.7 : 0, breit ? w + ph * .3 : w, () => boden + h * .02, ph * .92, t, .3, [mix(a, '#0c2a2a', .5), mix(a, '#0c2a2a', .68)], 0);
  g.fillStyle = mix(a, STRAND, .42); g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 30; i++) { const x = w * i / 30, d = (x - px) / ph; g.lineTo(x, boden + (1 - Math.exp(-d * d * .3)) * h * .055 - h * .005); } g.lineTo(w, h); g.fill();
  pavillonBild(g, st, px, boden, ph, t, true, max(1.2, min(w, h) * .006) / ph);
  hafer(g, px - ph * 1.3, min(w, px + ph * 1.3), () => boden + h * .012, h * .045, t, .35, 70, max(1, min(w, h) * .005));
  // Förde im Vordergrund, darin spiegeln sich die Lichter
  const F = LICHTER, y0 = h * .885, W = (x) => y0 + (sin(x / h * 6 + t * .9) + .4 * sin(x / h * 11 - t)) * h * .008; g.fillStyle = mix(a, MEER, .55); g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 40; i++) g.lineTo(w * i / 40, W(w * i / 40)); g.lineTo(w, h); g.fill(); g.save(); g.clip(); g.lineCap = 'round';
  [-80, -49, -22, 4.5, 31, 55, 80].forEach((g0, i) => { const x = px + sin(g0 * PI / 180) * ph, k = floor(t / 7); g.strokeStyle = mix(F[(i + k) % 5], F[(i + k + 1) % 5], ease((t % 7 - 5.4) / 1.6)); g.globalAlpha = .65; g.lineWidth = max(1.4, h * .009); g.beginPath(); for (let j = 0; j < 4; j++) { const y = y0 + h * (.022 + j * .027), l = ph * (.075 - j * .012), dx = sin(t * 1.7 + j * 1.9 + i) * ph * .03; g.moveTo(x + dx - l, y); g.lineTo(x + dx + l, y); } g.stroke(); }); g.restore(); g.restore();
}
function schein(g, x, y, rx, ry, c, kraft) { const [r, gr, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), v = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [s, q] of [[0, 1], [.4, .5], [.75, .12], [1, 0]]) v.addColorStop(s, `rgba(${r},${gr},${b},${q * kraft})`); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = v; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }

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
  clpavillon: { name: 'Strandpavillon bei Nacht', colors: [NACHT, ROSA], text: PAVILLON, label: 'Schriftzug', draw: clpavillon },
  clkurz: { name: 'Diebische Möwe', colors: [ROT, GELB], draw: clkurz },
  clpunkte: { name: 'Punkte in Flensburg', colors: [SAND, ROT], draw: clpunkte },
  clqualle: { name: 'Quallen', colors: [NACHT, ROSA], draw: clqualle },
  clopen: { name: 'Open Space', colors: [HIMMEL, MEER], text: OFFEN, label: 'Erste Zeile groß, die übrigen darunter', draw: clopen },
  clband: { name: 'Club-Laufbänder', colors: [MEER, ROT], text: BAND, label: 'Je Zeile ein Band', draw: clband },
};
