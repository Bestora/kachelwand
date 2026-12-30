// Mehr vom Chaos Computer Club Flensburg: Lötschirm als Stift, 3D-Drucker, Einhorn-Schwimmreifen, Wellen, Countdown, Mitmachen.
import { TAU, fill, mix, hash } from './kit.js';
import { eng, ease, lettern, ZEICHEN, zeichen } from './zwoelf_schrift.js';
import { HIMMEL, MEER, ROT, SAND, GELB, NACHT, ROSA, SAHNE, DUNKEL, HOCH, NAME, auf, feder, hops, zeilenVon, merke, breite, rund, zeile, setzen, gesicht, grafik, rakede, papier } from './club.js';

const { sin, cos, abs, min, max, floor, ceil, round, hypot, atan2, PI } = Math;
const clip = (g, w, h, c) => { g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, c); };
const meer = (g, w, h, y, c, f) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 40; i++) { const x = w * i / 40; g.lineTo(x, y + f(x)); } g.lineTo(w, h); g.fill(); };

/* ---------- 9. Der Lötschirm schreibt mit flüssigem Zinn ---------- */
const LOETEN = 'MOIN\nCHAOS';
/** Striche eines Zeichens als Punktfolgen, in Schreibrichtung */
function striche(ch) {
  const d = ZEICHEN[ch], K = .5523; if (!d) return [];
  return d.split(/(?=[Mm])/).map((teil) => { let X, Y; const P = []; teil.slice(1).trim().split(' ').forEach((k, i) => { const [x, y] = (i ? k.slice(1) : k).split(',').map(Number); if (!i) P.push([x, y]); else if (k[0] === 'L') { const n = ceil(hypot(x - X, y - Y) / 1.6); for (let j = 1; j <= n; j++) P.push([X + (x - X) * j / n, Y + (y - Y) * j / n]); } else { const [a, b, c, e] = k[0] === 'V' ? [X, Y + (y - Y) * K, x - (x - X) * K, y] : [X + (x - X) * K, Y, x, y - (y - Y) * K]; for (let j = 1; j <= 6; j++) { const q = j / 6, r = 1 - q; P.push([r ** 3 * X + 3 * r * r * q * a + 3 * r * q * q * c + q ** 3 * x, r ** 3 * Y + 3 * r * r * q * b + 3 * r * q * q * e + q ** 3 * y]); } } X = x; Y = y; }); return P; });
}
function clloeten(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, LOETEN).slice(0, 4), m = min(w, h) * .1;
  const s = merke(st, [w, h, ...Z].join('|'), () => {
    const q = setzen([Z, [Z.join(' ')]], w - 2 * m, h * .72 - m, {}), x0 = (w - q.B) / 2, y0 = h - m - q.hoch - max(0, h - 2 * m - q.hoch) * .3, e = q.H / HOCH, W = []; let zeit = 0, vor;
    for (const p of q.P) for (const S of striche(p.ch)) { const P = S.map(([x, y]) => [x0 + p.x + (x - zeichen(p.ch, 2).w / 2) * e, y0 + p.y + (y - 14) * e]); if (vor) zeit += .1 + hypot(P[0][0] - vor[0], P[0][1] - vor[1]) / q.H * .22; P.forEach((o, i) => { if (i) zeit += hypot(o[0] - P[i - 1][0], o[1] - P[i - 1][1]) / q.H; o.push(zeit); }); W.push(P); vor = P[P.length - 1]; }
    const f = zeit ? min(1.1, 15 / zeit) : 1; for (const P of W) for (const o of P) o[2] = 1.2 + o[2] * f; return { W, dick: 7 * e, ende: 1.2 + zeit * f, H: q.H };
  }), T = s.ende + 6.5, f = t % T, weg = ease((T - f) / .8), kalt = auf(a) === SAHNE ? '#e4ebf3' : '#5b6673';
  g.save(); clip(g, w, h, a); g.globalAlpha = weg; g.lineCap = g.lineJoin = 'round'; g.lineWidth = s.dick;
  const farbe = (alter) => (alter < .35 ? mix('#fff7d6', b, alter / .35) : alter < 1.2 ? mix(b, '#f0603a', (alter - .35) / .85) : mix('#f0603a', kalt, eng((alter - 1.2) / 1.6)));
  let spitze = null, warte = null, vorher = [0, 0, 0];
  for (const P of s.W) {
    if (f < P[0][2]) { warte ||= P[0]; continue; } const n = P.length; g.strokeStyle = kalt; g.beginPath(); let i = 0; for (; i < n && f - P[i][2] > 2.8; i++) i ? g.lineTo(P[i][0], P[i][1]) : g.moveTo(P[i][0], P[i][1]); if (i === 1) g.lineTo(P[0][0], P[0][1]); if (i) g.stroke();
    for (let j = max(1, i); j < n; j++) { const [x0, y0, t0] = P[j - 1], [x, y, t1] = P[j]; if (f < t0) break; const q = eng((f - t0) / (t1 - t0 || 1)), X = x0 + (x - x0) * q, Y = y0 + (y - y0) * q; g.strokeStyle = farbe(f - t0); g.beginPath(); g.moveTo(x0, y0); g.lineTo(X, Y); g.stroke(); if (q < 1) spitze = [X, Y]; }
    vorher = P[n - 1];
  }
  g.globalAlpha = 1; let auf1 = 0; const start = [w * .9, -h * .1], raus = [w * 1.1, -h * .2];
  if (!spitze) { if (!s.W.length) spitze = [w * .5, h * .6]; else if (f < s.W[0][0][2]) { const q = ease(f / 1.2), P = s.W[0][0]; spitze = [start[0] + (P[0] - start[0]) * q, start[1] + (P[1] - start[1]) * q]; } else if (warte) { const v = vorher, q = ease((f - v[2]) / max(.01, warte[2] - v[2])); spitze = [v[0] + (warte[0] - v[0]) * q, v[1] + (warte[1] - v[1]) * q]; auf1 = sin(q * PI); } else { const v = vorher, q = ease((f - s.ende - .3) / 1.6); spitze = [v[0] + (raus[0] - v[0]) * q, v[1] + (raus[1] - v[1]) * q]; auf1 = q; } }
  const [X, Y] = spitze, SH = max(h * .34, min(w, h) * .44), img = grafik('hotb-schirm.svg', SH), heiss = f > 1.2 && f < s.ende;
  if (heiss) for (let i = 0; i < 5; i++) { const z = (t * .5 + i / 5) % 1; g.globalAlpha = .28 * sin(z * PI); g.fillStyle = auf(a); g.beginPath(); g.arc(X + sin(z * 6 + i) * s.dick * .8, Y - s.dick * (1 + z * 7), s.dick * (.3 + z * .7), 0, TAU); g.fill(); } g.globalAlpha = 1;
  if (img) { g.translate(X, Y - auf1 * s.H * .08); g.rotate(.12 + sin(t * 2.3) * .03); const k = .927; g.drawImage(img, 0, 0, img.width, img.height * k, -SH * .327, -SH * k, SH * img.width / img.height, SH * k); } // ohne den Sandhaufen
  g.restore();
}
/* ---------- 10. 3D-Drucker: Schicht für Schicht, jedes vierte Mal Spaghetti ---------- */
function cldruck(g, w, h, t, [a, b], st) {
  const T = 21, k = floor(t / T), f = t - k * T, art = k % 4, v = w / h, B = min(w * .9, h * 2.6), x0 = (w - B) / 2, bett = h * .86, m = B * .07, F = [b, GELB, SAHNE, HIMMEL][k % 4], sp = min(w, h);
  const turm = art === 2, s = merke(st, w + '|' + h, () => { const q = setzen([[v > 2 ? 'FLENSBURG' : 'C3FL']], B - 3.4 * m, h * .52); q.P.forEach((p) => { p.x += (w - q.B) / 2; p.y += bett - q.H; }); return q; }), hoch = turm ? h * .58 : s.H, panne = art === 3 ? .55 : 2;
  const p = eng((f - 1.2) / 13), stand = min(p, panne), y = bett - hoch * stand, fertig = p >= 1 ? f - 14.2 : 0, kopfY = p < 1 ? bett - hoch * min(p, panne + .12) : bett - hoch * min(1, panne + .12) - ease(fertig / 1.2) * h * .1, raus = ease((f - T + 1.5) / 1.4), schritt = max(2, hoch / 34);
  const breitO = turm ? hoch * .3 : s.B, mitte = w / 2, kx = p > 0 && p < 1 ? mitte + breitO / 2 * sin(f * 5.2) * .98 : mitte - B * .3 * ease(fertig / 1.2); const metall = mix(a, auf(a), .3), hell = mix(a, auf(a), .62);
  g.save(); clip(g, w, h, a); g.fillStyle = metall; for (const q of [0, 1]) { g.beginPath(); g.roundRect(q ? x0 + B - m * .55 : x0, h * .07, m * .55, bett - h * .07 + sp * .05, m * .2); g.fill(); } g.beginPath(); g.roundRect(x0 - m * .1, bett + sp * .012, B + m * .2, sp * .05, sp * .02); g.fill(); // Rahmen und Bett
  // Werkstück
  g.save(); g.translate(-raus * w, 0); g.beginPath(); g.rect(0, floor(y / schritt) * schritt, w, h); g.clip();
  if (turm) { g.save(); g.translate(mitte, bett); rakede(g, t, hoch, 0); g.restore(); } else s.P.forEach((q, i) => rund(g, q.ch, q.x, q.y - hops((fertig - .2 - i * .08) / .5) * s.H * .12 * (art === 3 ? 0 : 1), s.H, F));
  g.globalAlpha = .16; g.fillStyle = a; for (let Y = bett - schritt; Y > bett - hoch * 1.02; Y -= schritt) g.fillRect(mitte - B / 2, Y, B, schritt * .34); g.globalAlpha = 1; g.restore();
  if (art === 3 && p > panne) { // Spaghetti
    const n = floor(eng((p - panne) / .42) * 420), r = s.H; g.save(); g.translate(mitte - raus * w, y); g.strokeStyle = F; g.lineWidth = max(1.2, s.H * .035); g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= n; i++) { const q = i * .21, X = (sin(q * .83) * .9 + sin(q * 2.17 + 1) * .5) * min(s.B * .33, r), Y = -r * .16 - abs(sin(q * .31) * .22 + sin(q * 1.7) * .13) * r * (.4 + i / 420) + r * .12; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.restore();
  }
  // Achse und Druckkopf mit Filament
  const u = sp * .055; g.strokeStyle = F; g.lineWidth = max(1.2, u * .14); g.beginPath(); g.moveTo(mitte + B * .2, 0); g.bezierCurveTo(mitte + B * .2, kopfY * .5, kx, max(0, kopfY - u * 6), kx, kopfY - u * 2.6); g.stroke();
  g.fillStyle = metall; g.fillRect(x0, kopfY - u * 1.75, B, u * .45); g.fillStyle = hell; g.beginPath(); g.roundRect(kx - u, kopfY - u * 2.7, u * 2, u * 1.9, u * .35); g.fill(); g.beginPath(); g.moveTo(kx - u * .5, kopfY - u * .85); g.lineTo(kx + u * .5, kopfY - u * .85); g.lineTo(kx + u * .14, kopfY - u * .08); g.lineTo(kx - u * .14, kopfY - u * .08); g.fill();
  g.save(); g.translate(kx, kopfY - u * 1.75); g.scale(u * .85, u * .85); gesicht(g, DUNKEL, t, 4, { x: sin(f * 5.2), y: art === 3 && p > panne ? 1 : .6, froh: art === 3 && p > panne ? -.55 : .8 }); g.restore(); // der Druckkopf schaut besorgt, wenn es schiefgeht
  if (p >= 1) { const q = ease(fertig / .6) * (1 - raus), txt = art === 3 ? 'SPAGHETTI!' : 'FERTIG!', H = min(h * .09, B * .5 / breite(txt) * HOCH); g.globalAlpha = q; zeile(g, txt, w / 2, h * .05, H, auf(a), { mitte: true, je: (i) => ({ y: -abs(sin(t * 4 - i * .4)) * H * .14 }) }); g.globalAlpha = 1; }
  g.restore();
}

/* ---------- 11. Einhorn-Schwimmreifen mit Fahrgast ---------- */
function einhorn(g, t, vorn) { // Mitte des Reifens bei 0,0, Breite etwa 3
  const weiss = SAHNE, grau = '#dfe6f2';
  if (!vorn) { g.fillStyle = grau; g.beginPath(); g.ellipse(0, -.12, 1.4, .42, 0, 0, TAU); g.fill(); g.fillStyle = mix(MEER, NACHT, .5); g.beginPath(); g.ellipse(0, -.1, .85, .2, 0, 0, TAU); g.fill(); const F = [ROSA, GELB, HIMMEL]; for (let i = 0; i < 3; i++) { g.fillStyle = F[i]; g.beginPath(); g.ellipse(1.5 + i * .06, -.42 - i * .13, .36, .11, -.75 + i * .28 + sin(t * 1.7 + i) * .07, 0, TAU); g.fill(); } return; }
  g.fillStyle = weiss; g.beginPath(); g.moveTo(-1.42, -.12); g.bezierCurveTo(-1.45, .62, 1.45, .62, 1.42, -.12); g.bezierCurveTo(1.0, .22, -1.0, .22, -1.42, -.12); g.fill();
  g.strokeStyle = weiss; g.lineCap = 'round'; g.lineWidth = .52; g.beginPath(); g.moveTo(-1.18, .02); g.quadraticCurveTo(-1.36, -.6, -1.12, -1.12); g.stroke();
  const F = [ROSA, GELB, HIMMEL, ROSA]; for (let i = 0; i < 4; i++) { g.fillStyle = F[i]; g.beginPath(); g.arc(-.87 - (i > 2 ? .02 : 0) + sin(t * 1.5 + i) * .015, -1.32 + i * .3, .19, 0, TAU); g.fill(); }
  g.fillStyle = weiss; g.beginPath(); g.ellipse(-1.3, -1.2, .46, .3, -.32, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-1.08, -1.44); g.lineTo(-.92, -1.72); g.lineTo(-.88, -1.36); g.fill();
  g.fillStyle = GELB; g.beginPath(); g.moveTo(-1.36, -1.44); g.lineTo(-1.5, -2.05); g.lineTo(-1.17, -1.5); g.fill(); g.fillStyle = ROSA; g.beginPath(); g.arc(-1.16, -1.53, .15, 0, TAU); g.fill(); g.beginPath(); g.arc(-1.44, -.99, .07, 0, TAU); g.fill();
  const zu = t % 4.1 < .16 ? .15 : 1; g.fillStyle = DUNKEL; g.beginPath(); g.ellipse(-1.28, -1.24, .055, .075 * zu, 0, 0, TAU); g.fill(); g.strokeStyle = DUNKEL; g.lineWidth = .035; g.beginPath(); g.arc(-1.5, -1.08, .11, .3, 1.6); g.stroke();
}
function cleinhorn(g, w, h, t, [a, b], st) {
  const v = w / h, breit = v > 1.5, m = min(w, h) * .08, u = breit ? h * .185 : min(w * .22, h * .14), c = auf(a), pegel = h * .8, s = merke(st, w + '|' + h, () => { const q = breit ? setzen(NAME, w - u * 4.4 - 2 * m, h * .66 - m) : setzen(NAME, w - 2 * m, h * .74 - u * 3.1 - m); q.P.forEach((p) => { p.x += breit ? m + (w - u * 4.4 - 2 * m - q.B) / 2 : (w - q.B) / 2; p.y += breit ? (pegel - h * .04 - q.hoch) / 2 : m + max(0, h * .74 - u * 3.1 - m - q.hoch) / 2; }); return q; });
  const W = (x, k = 0) => (sin(x / h * 4.4 + t * 1.1 + k) + .45 * sin(x / h * 8 - t * .8 + k)) * h * .018, x = breit ? w - m - u * 2 + sin(t * .3) * u * .25 : w / 2 + sin(t * .3) * w * .06, y = pegel + W(x) - u * .16, dreh = (W(x + u) - W(x - u)) / (2 * u) + sin(t * .9) * .03;
  g.save(); clip(g, w, h, a); s.P.forEach((p, i) => rund(g, p.ch, p.x, p.y + sin(t * 1.2 - p.x / h * 3) * s.H * .05, s.H, i < 5 ? ROT : c, sin(t * 1.2 - p.x / h * 3 + 1) * .03));
  meer(g, w, h, pegel - h * .035, mix(a, b, .5), (X) => W(X, 2)); g.save(); g.translate(x, y); g.rotate(dreh); g.scale(u, u); einhorn(g, t, false); g.save(); g.translate(.3, .12); g.rotate(.1 + sin(t * 1.4) * .05); g.scale(1 / u, 1 / u); rakede(g, t, 2.5 * u, 0); g.restore(); einhorn(g, t, true); g.restore();
  meer(g, w, h, pegel + h * .012, b, (X) => W(X)); meer(g, w, h, h * .93, mix(b, NACHT, .5), (X) => W(X, 4) * .7); g.restore();
}

/* ---------- 12. Wellen schlagen: Schrift, die auf Wellen läuft ---------- */
const WELLEN = 'WELLEN SCHLAGEN\nCHAOS COMPUTER CLUB FLENSBURG\nMOIN MOIN';
function clwellen(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, WELLEN), v = w / h, n = v > 3.2 ? 2 : v > 1.3 ? 3 : v > .7 ? 4 : 6, rh = h / (n + .35), H = rh * .42, F = [b, ROT, NACHT, SAND, b, ROT], L = max(h * 1.1, w * .42); g.save(); clip(g, w, h, a);
  g.fillStyle = GELB; g.beginPath(); g.arc(w * .82, rh * .52, rh * .3, 0, TAU); g.fill();
  for (let i = 0; i < n; i++) {
    const y0 = rh * (.42 + i), A = rh * .17 * (1 + .2 * sin(t * .4 + i)), W = (x) => sin(x / L * TAU + t * .75 * (i % 2 ? -1 : 1) + i * 1.9) * A; meer(g, w, h, y0, F[i % 6], W);
    const s = Z.length ? Z[i % Z.length] : '', c = auf(F[i % 6]); if (!s) continue; const z = lettern(s + '  ').map((ch) => ({ ch, b: (zeichen(ch, 2).w + 11.2) * H / HOCH })), P = z.reduce((q, o) => q + o.b, 0), weg = t * rh * .38 * (i % 2 ? 1 : -1); let x = -(((-weg % P) + P) % P);
    for (let k = 0; x < w + H; k++) { const o = z[k % z.length], X = x + o.b / 2; if (X > -H && o.ch !== ' ') rund(g, o.ch, X, y0 + rh * .42 + W(X), H, c, atan2(W(X + 4) - W(X - 4), 8)); x += o.b; }
  }
  g.restore();
}

/* ---------- 13. Noch so viele Tage ---------- */
const TAGE = '08.10.2027\nHACKS ON THE BEACH';
function cltage(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, TAGE), d = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(Z[0] || ''), heute = new Date(), rest = d ? round((Date.UTC(d[3], d[2] - 1, d[1]) - Date.UTC(heute.getFullYear(), heute.getMonth(), heute.getDate())) / 864e5) : null, titel = Z.slice(d ? 1 : 0).join(' ');
  const zahl = rest === null ? '?' : rest > 0 ? String(rest) : rest === 0 ? 'HEUTE' : 'VORBEI', v = w / h, breit = v > 1.7, m = min(w, h) * .09, c = auf(a), pegel = h * .87, unten = rest > 0 ? (rest === 1 ? 'TAG BIS' : 'TAGE BIS') : '';
  const s = merke(st, [w, h, zahl, unten, titel].join('|'), () => { const o = titel.split(/\s+/).filter(Boolean), n = o.length, V = []; if (n) { V.push([o.join(' ')]); if (n > 1) V.push([o.slice(0, ceil(n / 2)).join(' '), o.slice(ceil(n / 2)).join(' ')]); if (n > 2) V.push([o[0], o.slice(1).join(' ')]); } const F = V.map((q) => (unten ? [unten, ...q] : q)); if (!F.length && unten) F.push([unten]);
    if (breit) { const z = setzen([[zahl]], w * .4, pegel - 2 * m), r = setzen(F, w - z.B - 3.2 * m, min(z.H, pegel - 2 * m), { links: true }), x = (w - z.B - r.B - m) / 2; return { z, r, zx: x, zy: (pegel - z.H) / 2, rx: x + z.B + m, ry: (pegel - r.hoch) / 2 }; }
    const r = setzen(F, w - 2 * m, (pegel - 2 * m) * .46), z = setzen([[zahl]], w - 2 * m, pegel - 2.6 * m - r.hoch), y = (pegel - z.H - r.hoch - m * .6) / 2; return { z, r, zx: (w - z.B) / 2, zy: y, rx: (w - r.B) / 2, ry: y + z.H + m * .6 }; });
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); papier(g, w, h, a); const T = 13, q = (t % T) / 6, RH = min(w, h) * .3; // Rakede fliegt hinter der Zahl vorbei, die Ziffern hüpfen
  const rx = -RH + (w + 2 * RH) * q, ry = s.zy + s.z.H * .5 + sin(q * 7) * h * .08; if (q < 1.1) { g.save(); g.translate(rx, ry); g.rotate(PI / 2 + cos(q * 7) * .2); rakede(g, t, RH, 1); g.restore(); }
  s.z.P.forEach((p, i) => { const X = s.zx + p.x, n = Math.exp(-(((X - rx) / (RH * .7)) ** 2)); rund(g, p.ch, X, s.zy + p.y - n * s.z.H * .1 + sin(t * 1.3 + i) * s.z.H * .012, s.z.H, b, n * .12 + sin(t * 1.1 + i * 2) * .02); }); s.r.P.forEach((p) => rund(g, p.ch, s.rx + p.x, s.ry + p.y, s.r.H, c));
  const W = (x, k) => (sin(x / h * 5 + t * .9 + k) + .4 * sin(x / h * 9 - t * .7)) * h * .012; meer(g, w, h, pegel + h * .015, HIMMEL, (x) => W(x, 2)); meer(g, w, h, pegel + h * .05, MEER, (x) => W(x, 0)); g.restore();
}

/* ---------- 14. Komm zum … ---------- */
const ROLLE = 'KOMM ZUM\nHACKEN\nLÖTEN\nBASTELN\nSCHNACKEN\nTÜFTELN\n3D-DRUCKEN';
function clrolle(g, w, h, t, [a, b], st, item) {
  const Z = zeilenVon(item, ROLLE), kopf = Z[0] || '', R = Z.length > 1 ? Z.slice(1) : [' '], n = R.length, v = w / h, breit = v > 2.6, m = min(w, h) * .09, c = auf(a), T = 2.6, k = floor(t / T), q = feder((t % T) / .75), d = t % T;
  const s = merke(st, [w, h, ...Z].join('|'), () => { const lang = max(...R.map((x) => breite(x) + 14)); if (breit) { const H = min(h * .34, (w - 2.4 * m) / (breite(kopf) + 26 + lang) * HOCH), e = H / HOCH, ges = (breite(kopf) + 26 + lang) * e; return { K: H, H, kx: (w - ges) / 2, ky: (h - H) / 2, fx: (w - ges) / 2 + (breite(kopf) + 26) * e, fb: lang * e, my: h / 2 }; } const H = min(h * .2, (w - 2 * m) / lang * HOCH), K = min(h * .15, (w - 2 * m) / (breite(kopf) || 1) * HOCH, H * 1.3); return { K, H, kx: (w - breite(kopf, K)) / 2, ky: h * .1, fx: (w - lang * H / HOCH) / 2, fb: lang * H / HOCH, my: h * .1 + K + (h * .9 - K) / 2 + h * .01 }; });
  const zh = s.H * 1.85; g.save(); clip(g, w, h, a); zeile(g, kopf, s.kx, s.ky, s.K, c, { je: (i) => ({ y: -hops((d - .1 - i * .03) / .4) * s.K * .1 }) });
  const wort = (farbe) => { for (let i = -3; i <= 3; i++) { const x = R[(((k + i) % n) + n) % n], y = s.my + (i + 1 - q) * zh; if (y > h + zh || y < s.ky + (breit ? -zh : s.K)) continue; zeile(g, x, s.fx + s.fb / 2, y - s.H / 2, s.H, farbe, { mitte: true, je: (j) => (i === 0 && farbe === b ? { y: -hops((d - .6 - j * .05) / .35) * s.H * .14 } : {}) }); } };
  g.save(); g.beginPath(); if (!breit) g.rect(0, s.ky + s.K * 1.25, w, h); else g.rect(0, 0, w, h); g.clip(); wort(mix(a, c, .34)); g.restore(); g.fillStyle = SAHNE; g.beginPath(); g.roundRect(s.fx - s.H * .1, s.my - zh * .46, s.fb + s.H * .2, zh * .92, zh * .3); g.fill(); g.save(); g.clip(); wort(b); g.restore(); g.restore();
}

export default {
  clloeten: { name: 'Lötschirm schreibt', colors: [NACHT, GELB], text: LOETEN, label: 'Was der Lötkolben schreibt', draw: clloeten },
  cldruck: { name: '3D-Drucker', colors: [MEER, ROT], draw: cldruck },
  cleinhorn: { name: 'Einhorn-Reifen', colors: [HIMMEL, MEER], draw: cleinhorn },
  clwellen: { name: 'Wellen schlagen', colors: [HIMMEL, MEER], text: WELLEN, label: 'Je Zeile eine Welle', draw: clwellen },
  cltage: { name: 'Noch … Tage', colors: [SAHNE, ROT], text: TAGE, label: 'Erste Zeile Datum, darunter der Anlass', draw: cltage },
  clrolle: { name: 'Komm zum …', colors: [ROT, MEER], text: ROLLE, label: 'Erste Zeile fest, die übrigen wechseln', draw: clrolle },
};
