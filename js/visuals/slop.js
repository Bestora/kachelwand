// Slop: zehn selbstironische Schriftzüge. Der Text (item.text, ein Spruch je Zeile) ist immer die Hauptsache.
import { TAU, rgb, fill, hash } from './kit.js';

const INK = '#10081f', WEISS = '#ffffff', GELB = '#ffd21f', ROT = '#e5202b';
const { sin, cos, min, max, abs, floor, round, ceil, PI, hypot } = Math;
const mod = (x, m) => ((x % m) + m) % m;
const klemm = (x) => min(1, max(0, x));
const mix = (a, b, m) => { const B = rgb(b); return '#' + rgb(a).map((v, i) => round(v + (B[i] - v) * m).toString(16).padStart(2, '0')).join(''); };
const hell = (c) => { const [r, g, b] = rgb(c); return .3 * r + .59 * g + .11 * b > 140; };
const stufe = (a, b, x) => { const k = klemm((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const feder = (x) => { const k = klemm(x) - 1; return 1 + 2.6 * k * k * k + 1.6 * k * k; };

function form(g, farbe, lw, pfad, rand = INK) {
  g.beginPath(); pfad(); g.fillStyle = farbe; g.fill();
  if (lw) { g.lineWidth = lw; g.strokeStyle = rand; g.stroke(); }
}
function linie(g, farbe, lw, pfad) { g.beginPath(); pfad(); g.strokeStyle = farbe; g.lineWidth = lw; g.stroke(); }
const poly = (g, p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
const oval = (g, x, y, rx, ry = rx, rot = 0) => { g.moveTo(x + rx * cos(rot), y + rx * sin(rot)); g.ellipse(x, y, rx, ry, rot, 0, TAU); };
const zacken = (g, x, y, r, n, innen, rot = 0, ry = r) => { for (let i = 0; i < n * 2; i++) { const q = i * PI / n + rot, k = i % 2 ? innen : 1; g[i ? 'lineTo' : 'moveTo'](x + r * k * cos(q), y + ry * k * sin(q)); } g.closePath(); };

/* ---------- Zwischenspeicher ---------- */
/** Neu beginnen, sobald sich Größe oder Farben ändern. st.k = Pixel je Einheit. */
function frisch(g, st, ...schluessel) {
  const k = g.getTransform().a || 1, s = [k, ...schluessel].join();
  if (st.key === s) return false;
  for (const x in st) delete st[x];
  st.key = s; st.k = k; st.m = new Map(); return true;
}
function leinwand(st, w, h, zeichne) {
  const c = document.createElement('canvas'), k = st.k; c.width = ceil(w * k) + 2; c.height = ceil(h * k) + 2;
  const q = c.getContext('2d'); q.scale(k, k); q.lineJoin = q.lineCap = 'round'; zeichne(q, c); return { c, w: c.width / k, h: c.height / k };
}
const lege = (g, { c, w, h }, k, x, y) => g.drawImage(c, round(x * k) / k, round(y * k) / k, w, h);
/** Bild je Spruch aufheben; nur die letzten vier, damit lange Listen keinen Speicher fressen. */
function merke(st, id, baue) {
  if (!st.m.has(id)) { st.m.set(id, baue()); if (st.m.size > 4) st.m.delete(st.m.keys().next().value); }
  return st.m.get(id);
}

/* ---------- Text: umbrechen und so groß wie möglich setzen ---------- */
const SCHWARZ = (s) => `900 ${s}px "Arial Black", "Avenir Next", system-ui, sans-serif`;
const SCHMAL = (s) => `800 ${s}px "Futura-CondensedExtraBold", Impact, "Avenir Next Condensed", "Arial Narrow Bold", sans-serif`;
const RUND = (s) => `800 ${s}px "Arial Rounded MT Bold", ui-rounded, "Avenir Next", system-ui, sans-serif`;
const STEMPEL = (s) => `700 ${s}px "American Typewriter", Rockwell, Georgia, serif`;
const COMIC = (s) => `700 ${s}px "Marker Felt", "Chalkboard SE", "Comic Sans MS", "Avenir Next", sans-serif`;
const MONO = (s) => `700 ${s}px Menlo, "Courier New", monospace`;
const DIALOG = (s) => `700 ${s}px Tahoma, Verdana, "Helvetica Neue", system-ui, sans-serif`;

const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter() : null;
const zeichen = (s) => (SEG ? [...SEG.segment(s)].map((x) => x.segment) : [...s]);
/** Lange Wörter in Stücke teilen: vor dem letzten Mitlaut (sch, ch, ck bleiben zusammen), notfalls stur alle sechs Zeichen. */
function silben(wort) {
  if (zeichen(wort).length < 13) return [wort];
  const roh = wort.replace(/([aeiouyäöü][^aeiouyäöü]*?)(?=(?:sch|ch|ck|ph|th|qu|[bcdfghjklmnpqrstvwxzß])[aeiouyäöü])/gi, '$1\u00ad').replace(/-(?=.)/g, '-\u00ad').split('\u00ad'), aus = [];
  for (const s of roh) { if (aus.length && aus[aus.length - 1].length < 3) aus[aus.length - 1] += s; else aus.push(s); }
  return aus.flatMap((s) => { const z = zeichen(s); if (z.length < 11) return [s]; const p = []; for (let i = 0; i < z.length; i += 6) p.push(z.slice(i, i + 6).join('')); return p; });
}
const mess = document.createElement('canvas').getContext('2d');
/**
 * Setzt text in B x H: { S: Schriftgröße, z: [{ s, b }], y: erste Grundlinie ab Mitte, zh: Zeilenhöhe, h: Blockhöhe }.
 * rand = Platz für Kontur und Tiefe rundum, in Schriftgrößen.
 */
function setze(st, text, B, H, schrift, rand = 0, zh = 1.02) {
  const id = [text, round(B), round(H), schrift(1), rand].join('|'), F = st.f ||= new Map();
  if (F.has(id)) return F.get(id);
  mess.font = schrift(100);
  const weiten = new Map(), weite = (s) => { let v = weiten.get(s); if (v === undefined) weiten.set(s, v = mess.measureText(s).width / 100); return v; };
  const worte = text.split(/[^\S\u00a0]+/).filter(Boolean), teile = worte.map(silben);
  const ober = /[^\x00-\x7f]/.test(text) ? .96 : .76, unter = /[a-zß,;()\[\]{}Q$|]|[^\x00-\xff]/.test(text) ? .22 : .03;
  const hoehe = (n) => (n - 1) * zh + ober + unter + rand * 2;
  const brich = (S, b, trennen) => {
    const aus = [], passt = (s) => (weite(s) + rand * 2) * S <= b; let z = '';
    for (let i = 0; i < worte.length; i++) {
      const p = z ? z + ' ' + worte[i] : worte[i];
      if (passt(p)) { z = p; continue; }
      if (passt(worte[i])) { aus.push(z); z = worte[i]; continue; }
      if (!trennen || teile[i].length < 2) return null;
      let akt = z ? z + ' ' : '', drin = false;
      for (let j = 0; j < teile[i].length; j++) {
        const s = teile[i][j], strich = j < teile[i].length - 1 && !s.endsWith('-') ? '-' : '';
        if (passt(akt + s + strich)) { akt += s; drin = true; continue; }
        if (!passt(s + strich)) return null;
        if (akt.trim()) aus.push(drin && !akt.endsWith('-') ? akt + '-' : akt.trim());
        akt = s; drin = true;
      }
      z = akt;
    }
    if (z) aus.push(z); return aus;
  };
  const suche = (trennen) => { let lo = 0, hi = H * 1.4; for (let i = 0; i < 16; i++) { const S = (lo + hi) / 2, z = brich(S, B, trennen); if (z && hoehe(z.length) * S <= H) lo = S; else hi = S; } return lo; };
  let S = suche(false), zeilen; const S2 = teile.some((p) => p.length > 1) ? suche(true) : 0;
  if (S2 > S * 1.25) { S = S2; zeilen = brich(S, B, true); } else {
    zeilen = brich(S, B, false) || [];
    let lo = 0, hi = B; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2, z = brich(S, m, false); if (z && z.length <= zeilen.length) { hi = m; } else lo = m; } // gleichmäßig lange Zeilen
    zeilen = brich(S, hi, false) || zeilen;
  }
  const n = max(1, zeilen.length), f = { S, zh: zh * S, h: hoehe(n) * S, z: zeilen.map((s) => ({ s, b: weite(s) * S })), y: (ober + rand - hoehe(n) / 2) * S, schrift: schrift(max(.1, S)), weite, b: 0 };
  f.b = max(0, ...f.z.map((z) => z.b));
  if (F.size > 24) F.clear(); F.set(id, f); return f;
}
/** Lagen übereinander: [Farbe, Strichbreite (0 = Füllung), dx, dy], Maße in Schriftgrößen. farbe darf Funktion (Zeile, y) sein. */
function schreib(g, f, x, y, lagen) {
  g.font = f.schrift; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (const [farbe, breit, dx = 0, dy = 0] of lagen) f.z.forEach(({ s }, i) => {
    const X = x + dx * f.S, Y = y + f.y + i * f.zh + dy * f.S, c = typeof farbe === 'function' ? farbe(i, Y) : farbe;
    if (breit) { g.strokeStyle = c; g.lineWidth = breit * f.S; g.strokeText(s, X, Y); } else { g.fillStyle = c; g.fillText(s, X, Y); }
  });
}
/** Kurzer, fester Text in einer Zeile, höchstens b breit */
function wort(g, s, x, y, groesse, b, farbe, schrift = SCHWARZ, ausr = 'center', kontur = 0, kfarbe = INK) {
  g.font = schrift(groesse); const m = g.measureText(s).width; if (m > b) g.font = schrift(groesse *= b / m);
  g.textAlign = ausr; g.textBaseline = 'alphabetic';
  if (kontur) { g.lineWidth = groesse * kontur; g.strokeStyle = kfarbe; g.strokeText(s, x, y + groesse * .36); }
  g.fillStyle = farbe; g.fillText(s, x, y + groesse * .36);
}

/** Nummer k des Spruchs, Sekunden u seit dem Wechsel, Dauer T */
function takt(t, item, dauer) { const T = dauer / min(3, max(.2, item?.speed ?? 1)), k = floor(t / T); return { k, u: t - k * T, T }; }
const TEXTE = {
  siegel: 'THIS IS CERTIFIED AI SLOP\nAMTLICH GEPRÜFTER QUATSCH\n0\u00a0% HANDARBEIT\nCERTIFIED BY ANOTHER AI\nGÜTEKLASSE: GEHT SO',
  welle: 'THIS IS CERTIFIED AI SLOP\nJETZT MIT NOCH MEHR SLOP\nWOW! SO GENERATED!\nDAS HAT NIEMAND BESTELLT\nNOW WITH 200\u00a0% MORE VIBES',
  schleim: 'THIS IS CERTIFIED AI SLOP\nFRISCH AUS DEM MODELL\nSLOP TILL YOU DROP\nVORSICHT, KLEBT\nSERVED LUKEWARM',
  neon: 'THIS IS CERTIFIED AI SLOP\nOPEN ALL NIGHT WRONG ALL DAY\nHEUTE: SLOP VOM FASS\nALL YOU CAN PROMPT\nKEIN MENSCH IM HAUS',
  etikett: 'THIS IS CERTIFIED AI SLOP\nKANN SPUREN VON WAHRHEIT ENTHALTEN\nCONTAINS NO ORIGINAL IDEAS\nVOR GEBRAUCH DENKEN\nBEST BEFORE: GESTERN',
  captcha: 'THIS IS CERTIFIED AI SLOP\nWÄHLE ALLE HÄNDE MIT SIEBEN FINGERN\nPROVE YOU ARE A ROBOT\nMENSCHEN BITTE HINTEN ANSTELLEN\nTRUST ME, I\u00a0AM A\u00a0MODEL',
  terminal: 'THIS IS CERTIFIED AI SLOP\nALLES GETESTET (GELOGEN)\nWORKS ON MY GPU\nQUELLE: SELBST GEDACHT\nYOU ARE ABSOLUTELY RIGHT!',
  fenster: 'THIS IS CERTIFIED AI SLOP\nES WURDE KEIN MENSCH GEFUNDEN\nTOO MUCH SLOP. ADD MORE?\nFEHLER: ZU VIEL SELBSTVERTRAUEN\nTASK FAILED SUCCESSFULLY',
  hand: 'THIS IS CERTIFIED AI SLOP\nHÄNDE KANN ICH!\nCOUNT MY FINGERS\nFAST RICHTIG IST AUCH FALSCH\nLOOKS GOOD TO ME',
  eilmeldung: 'THIS IS CERTIFIED AI SLOP\nKI GIBT ZU: WAR GERATEN\nLOCAL MODEL STILL VERY CONFIDENT\nSLOP-PEGEL STEIGT WEITER\nEXPERTEN SIND SICH GENERIERT',
};
function spruch(item, standard, k) { const l = String(item?.text ?? standard).split('\n').map((s) => s.trim()).filter(Boolean); return l.length ? l[mod(k, l.length)] : ''; }
const blinzel = (t, i) => { const p = mod(t + hash(i, 71) * 5, 3.7 + hash(i, 72) * 2); return stufe(0, .12, p) - stufe(.2, .34, p); };
function augen(g, x, y, d, r, l, bx, by, zu = 0) {
  for (const s of [-1, 1]) {
    if (zu > .85) { linie(g, INK, max(l, r * .3), () => { g.moveTo(x + s * d - r, y); g.quadraticCurveTo(x + s * d, y + r * .5, x + s * d + r, y); }); continue; }
    form(g, WEISS, l, () => oval(g, x + s * d, y, r, r * (1 - zu))); form(g, INK, 0, () => oval(g, x + s * d + bx * r * .42, y + by * r * .42 * (1 - zu), r * .5, r * .5 * (1 - zu)));
  }
}
function zeiger(g, x, y, s, druck = 0) { // Mauszeiger, Spitze bei x, y
  g.save(); g.translate(x, y); g.scale(s * (1 - druck * .16), s * (1 - druck * .16));
  form(g, WEISS, .09, () => poly(g, [0, 0, 0, .86, .2, .68, .34, 1, .5, .93, .36, .62, .62, .6])); g.restore();
}

/* ---------- 1. Gütesiegel mit Stempel ---------- */
function siegel(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 8), m = min(w, h), weit = w > h * 1.6, lw = max(1.2, m * .012), rot = (k % 2 ? -1 : 1) * .022;
  const R = weit ? min(h * .45, w * .165) : m * .56, sx = weit ? R * 1.1 : w / 2, sy = weit ? h * .5 : h * .5;
  const B = weit ? w - R * 2.3 - h * .05 : w * .92, H = weit ? h * .86 : min(h * .74, w * .95), cx = weit ? w - B / 2 - h * .045 : w / 2, cy = h / 2;
  if (frisch(g, st, w, h, a, b)) {
    const r = R * .76;
    st.siegel = leinwand(st, R * 2.1, R * 2.1, (q) => {
      q.translate(R * 1.05, R * 1.05); form(q, INK, 0, () => { for (let i = 0; i < 22; i++) { const x = i * TAU / 22; oval(q, cos(x) * R * .88, sin(x) * R * .88, R * .15); } oval(q, 0, 0, R * .9); });
      form(q, b, 0, () => { for (let i = 0; i < 22; i++) { const x = i * TAU / 22; oval(q, cos(x) * R * .88, sin(x) * R * .88, R * .15 - lw); } oval(q, 0, 0, R * .9); });
      linie(q, WEISS, R * .025, () => oval(q, 0, 0, R * .92)); q.font = SCHWARZ(R * .19); q.fillStyle = WEISS; q.textAlign = 'center'; q.textBaseline = 'middle';
      const s = [...'100 % GENERIERT ★ 0 % GEPRÜFT ★ ']; const br = s.map((z) => q.measureText(z).width), sum = br.reduce((x, y) => x + y, 0), f = min(1, TAU * r / sum); let x = 0;
      s.forEach((z, i) => { q.save(); q.rotate((x + br[i] / 2) / sum * TAU); q.translate(0, -r); q.scale(f, 1); q.fillText(z, 0, 0); q.restore(); x += br[i]; });
      form(q, WEISS, lw, () => oval(q, 0, 0, R * .6));
    });
  }
  fill(g, w, h, a);
  form(g, mix(a, WEISS, .42), 0, () => { const L = w + h; for (let i = 0; i < 14; i++) { const q = i * TAU / 14 + t * .05; poly(g, [sx, sy, sx + cos(q) * L, sy + sin(q) * L, sx + cos(q + .224) * L, sy + sin(q + .224) * L]); } });
  const wucht = u < .5 ? sin(u * 28) * (1 - u / .5) * m * .012 : 0;
  g.save(); g.translate(sx, sy + wucht); g.rotate(t * .16); g.drawImage(st.siegel.c, -R * 1.05, -R * 1.05, st.siegel.w, st.siegel.h); g.restore();
  if (weit) { // Prüfergesicht: der Mund ist das Häkchen
    const f = R * .6, y = sy + wucht; augen(g, sx, y - f * .26, f * .34, f * .22, lw, .8, sin(t * .7) * .4, blinzel(t, 3));
    linie(g, INK, f * .26, () => { g.moveTo(sx - f * .42, y + f * .26); g.lineTo(sx - f * .1, y + f * .54); g.lineTo(sx + f * .5, y + f * .08); }); linie(g, '#1fb653', f * .15, () => { g.moveTo(sx - f * .42, y + f * .26); g.lineTo(sx - f * .1, y + f * .54); g.lineTo(sx + f * .5, y + f * .08); });
  }
  const s = spruch(item, TEXTE.siegel, k), pad = m * .05 + B * .012, bild = merke(st, s + '|' + k % 2, () => leinwand(st, B + pad * 2, H + pad * 2, (q) => {
    q.translate(pad + B / 2, pad + H / 2); q.rotate(rot); q.translate(-B / 2, -H / 2); form(q, mix(a, INK, .3), 0, () => q.rect(m * .02, m * .025, B, H));
    const d = m * .018, f = setze(st, s, B - d * 8.5, H - d * 8.5, STEMPEL, .03, 1);
    form(q, WEISS, 0, () => q.rect(0, 0, B, H)); linie(q, INK, lw * 2, () => q.rect(0, 0, B, H));
    linie(q, b, d, () => q.roundRect(d * 2, d * 2, B - d * 4, H - d * 4, d * 2)); linie(q, b, d * .4, () => q.roundRect(d * 3.3, d * 3.3, B - d * 6.6, H - d * 6.6, d));
    schreib(q, f, B / 2, H / 2, [[b, .06], [b, 0]]);
    form(q, WEISS, 0, () => { for (let i = 0; i < B * H / m / m * 90; i++) { const r = m * (.002 + .0055 * hash(i, 3) ** 3); oval(q, hash(i, 1) * B, hash(i, 2) * H, r * 1.6, r, hash(i, 4) * 3); } }); // Farbe deckt nicht überall
  }));
  lege(g, bild, st.k, cx - B / 2 - pad, cy + wucht - H / 2 - pad); g.save(); g.translate(cx, cy + wucht); g.rotate(rot);
  if (u < .45) { const p = u / .45; linie(g, INK, lw * 1.6 * (1 - p), () => { for (let i = 0; i < 18; i++) { const q = i * TAU / 18, x = cos(q) * B * .52, y = sin(q) * H * .55, d = 1 + p * .12; g.moveTo(x * d, y * d); g.lineTo(x * (d + .06), y * (d + .06)); } }); }
  // Der Stempel deckt genau dann alles zu, wenn der Spruch wechselt
  const hoch = u < T / 2 ? stufe(.2, .85, u) : 1 - stufe(T - .3, T, u) ** 1.6;
  if (hoch < 1) {
    const P = B * 1.02, Q = H * 1.02, y = -hoch * (h * 1.25 + Q * .3); g.translate(0, y);
    form(g, '#8a4a1e', lw, () => { g.moveTo(-m * .1, -Q * .4); g.quadraticCurveTo(-m * .05, -Q * .62, -m * .13, -Q * .86); g.arc(0, -Q * .92, m * .15, PI * .85, PI * .15); g.quadraticCurveTo(m * .05, -Q * .62, m * .1, -Q * .4); });
    form(g, '#c9803c', lw * 1.4, () => g.roundRect(-P / 2, -Q / 2, P, Q * .9, m * .05)); form(g, '#e3a55f', 0, () => g.roundRect(-P / 2 + lw * 2, -Q / 2 + lw * 2, P - lw * 4, Q * .16, m * .03));
    linie(g, '#a8642a', lw * 1.2, () => { for (let i = 0; i < 4; i++) { const v = -Q * .2 + i * Q * .14; g.moveTo(-P * .4, v); g.bezierCurveTo(-P * .1, v + Q * .06, P * .1, v - Q * .06, P * (.2 + .06 * i), v); } });
    form(g, b, lw, () => g.rect(-P / 2 + m * .02, Q * .4, P - m * .04, Q * .11));
  }
  g.restore();
}

/* ---------- 2. Wortkunst der Neunziger ---------- */
function welle(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 7.5), m = min(w, h), lw = max(1.2, m * .011);
  frisch(g, st, w, h, a, b); fill(g, w, h, a);
  // Turnbeutel-Muster: Kringel, Dreiecke, Zickzack
  const zahl = round(8 + 3 * w / h), bunt = ['#16d9c5', '#ff4fa0', GELB, mix(a, WEISS, .35)];
  for (let i = 0; i < zahl; i++) {
    const s = m * (.09 + .07 * hash(i, 5)), x = mod(hash(i, 1) + t * .012 * (1 + hash(i, 6)) + i / zahl, 1) * (w + s * 4) - s * 2, y = mod(hash(i, 2) + i * .618, 1) * h, c = bunt[i % 4];
    g.save(); g.translate(x, y); g.rotate(t * .25 * (i % 2 ? 1 : -1) + i);
    if (i % 5 === 0) form(g, c, lw, () => poly(g, [0, -s, s * .87, s * .5, -s * .87, s * .5]));
    else if (i % 5 === 1) { for (const [f, q] of [[INK, s * .42], [c, s * .42 - lw * 2]]) linie(g, f, q, () => { g.moveTo(-s, 0); for (let j = 1; j < 5; j++) g.lineTo(-s + j * s * .5, j % 2 ? -s * .5 : 0); }); }
    else if (i % 5 === 2) { linie(g, INK, s * .4, () => oval(g, 0, 0, s * .6)); linie(g, c, s * .4 - lw * 2, () => oval(g, 0, 0, s * .6)); }
    else if (i % 5 === 3) form(g, c, 0, () => { for (let j = 0; j < 9; j++) oval(g, (j % 3 - 1) * s * .5, (floor(j / 3) - 1) * s * .5, s * .11); });
    else form(g, c, lw, () => { g.arc(0, 0, s * .8, 0, PI); g.closePath(); });
    g.restore();
  }
  const s = spruch(item, TEXTE.welle, k), amp = h * .045, B = w * .96, H = h * .96 - amp * 2;
  const bild = merke(st, s, () => leinwand(st, B, H, (q) => {
    const f = setze(st, s, B, H, SCHWARZ, .13, 1.08), n = max(6, ceil(f.S * .14 * st.k / 1.5)), tief = .15, x = B / 2 - f.S * .05, y = H / 2 - f.S * .05;
    const lagen = [[INK, .2, tief * .9, tief * .9], [INK, .2, tief * .45, tief * .45], [INK, .2]];
    for (let i = n; i > 0; i--) lagen.push([mix('#7a0d7e', '#ff3d8b', 1 - i / n), .07, tief * .9 * i / n, tief * .9 * i / n]);
    lagen.push([INK, .13], [WEISS, .045], [(i, Y) => { const v = q.createLinearGradient(0, Y - f.S * .76, 0, Y); [[0, mix(b, WEISS, .45)], [.35, b], [.55, '#ff8a1f'], [.8, '#ff2f7e'], [1, '#a62bff']].forEach(([o, c]) => v.addColorStop(o, c)); return v; }, 0]);
    schreib(q, f, x, y, lagen);
  }));
  // Beim Wechsel kippt das Ganze um die waagerechte Achse
  const kipp = max(.03, sin(PI / 2 * klemm(min(u, T - u) / .38))), kk = st.k, sp = round(min(16, max(3, w / amp / 4))) / kk, x0 = round((w - B) / 2 * kk) / kk, f = setze(st, s, B, H, SCHWARZ, .13, 1.08);
  const von = max(0, floor((B - f.b - f.S * .5) / 2 / sp)), n = ceil(min(B, (B + f.b + f.S * .6) / 2) / sp);
  if (kipp > .999) g.imageSmoothingEnabled = false; // reines Kopieren, wird am Ende zurückgesetzt
  for (let i = von; i < n; i++) {
    const px = round(i * sp * kk), pb = min(round(sp * kk), bild.c.width - px); if (pb <= 0) break;
    // Nur die Zeilen, die bis hierher reichen, und auf ganze Pixel: spart viel Zeit
    const da = f.z.map((z, j) => (abs(px / kk + sp / 2 - B / 2) < z.b / 2 + f.S * .3 + sp ? j : -1)).filter((j) => j >= 0); if (!da.length) continue;
    const q0 = floor(max(0, H / 2 + f.y + da[0] * f.zh - f.S * 1.15) * kk), qh = min(bild.c.height, ceil((H / 2 + f.y + da[da.length - 1] * f.zh + f.S * .5) * kk)) - q0;
    const y = h / 2 + sin(px / kk / w * 5.2 - t * 2.1) * amp + (q0 / kk - H / 2) * kipp;
    g.drawImage(bild.c, px, q0, pb, qh, x0 + px / kk, round(y * kk) / kk, pb / kk, qh / kk * kipp);
  }
  for (let i = 0; i < 4; i++) { // Glanzsterne
    const p = mod(t * .4 + i / 4, 1), n = floor(t * .4 + i / 4), r = m * .09 * sin(p * PI) * kipp; if (r < m * .025) continue;
    form(g, WEISS, lw * .8, () => zacken(g, w * (.1 + .8 * hash(n, i)), h * (.2 + .55 * hash(n, i + 9)), r, 4, .28, p * .8));
  }
}

/* ---------- 3. Schleim ---------- */
function schleim(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 8), m = min(w, h), lw = max(1.3, m * .014), dunkel = mix(b, INK, .34), glanz = mix(b, WEISS, .75);
  frisch(g, st, w, h, a, b); fill(g, w, h, a);
  form(g, mix(a, WEISS, .22), 0, () => { for (let i = 0; i < 6 + 3 * w / h; i++) oval(g, hash(i, 1) * w, mod(hash(i, 2) - t * .012 * (1 + hash(i, 4)), 1.4) * h - h * .2, m * (.05 + .13 * hash(i, 3))); });
  const oben = h * .1, unten = h * .1, B = w * .97, H = h - oben * 1.35 - unten * .95, ox = (w - B) / 2;
  // Schleim von der Decke: Rundung an Rundung, jede atmet für sich
  const decke = (d) => { const n = round(5 + 4 * w / h), s = w / n; g.beginPath(); g.moveTo(-9, -9); g.lineTo(-9, oben * .4); for (let i = 0; i < n; i++) { const l = oben * (.42 + .5 * hash(i, 11) + .16 * sin(t * .8 + i * 2)) + d, x = i * s; g.bezierCurveTo(x + s * .12, oben * .35 + d, x + s * .16, l + oben * .25, x + s * .42, l + oben * .25); g.bezierCurveTo(x + s * .72, l + oben * .25, x + s * .7, oben * .3 + d, x + s, oben * .34 + d); } g.lineTo(w + 9, -9); g.closePath(); };
  decke(0); g.fillStyle = b; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  const baue = (s) => merke(st, s, () => {
    const f = setze(st, s, B, H, RUND, .15, 1.12), tropfen = [];
    const fett = (q, c, dx = 0, dy = 0) => schreib(q, f, B / 2, H / 2 - f.S * .03, [[c, .13, dx, dy], [c, 0, dx, dy]]);
    const koerper = leinwand(st, B, H, (q, c) => {
      fett(q, dunkel); q.globalCompositeOperation = 'source-atop'; fett(q, b, -.035, -.05); q.globalCompositeOperation = 'source-over';
      const licht = leinwand(st, B, H, (z) => { fett(z, glanz, .012, .016); z.globalCompositeOperation = 'destination-out'; fett(z, INK, .04, .055); });
      q.globalCompositeOperation = 'source-atop'; q.drawImage(licht.c, 0, 0, licht.w, licht.h); q.globalCompositeOperation = 'source-over';
      if (!f.z.length) return;
      const D = q.getImageData(0, 0, c.width, c.height).data; // Unterkanten der Buchstaben suchen, dort hängen Tropfen
      f.z.forEach((z, i) => { const n = ceil(z.b / f.S * 1.1); for (let j = 0; j < n; j++) {
        const x = B / 2 - z.b / 2 + z.b * (j + .2 + .6 * hash(j + k % 1, i + 5)) / n, y0 = H / 2 + f.y + i * f.zh + f.S * .05; const X = round(x * st.k);
        for (let d = 0; d < f.S * .2; d += .5) { const Y = round((y0 - d) * st.k); if (Y < c.height && Y > 0 && X > 0 && X < c.width && D[(Y * c.width + X) * 4 + 3] > 200) { tropfen.push([x, Y / st.k - f.S * .06, hash(j, i + 8), hash(j, i + 18)]); break; } }
      } });
    });
    const kontur = leinwand(st, B, H, (q) => schreib(q, f, B / 2, H / 2 - f.S * .03, [[INK, .28]]));
    return { f, tropfen, koerper, kontur, ganz: leinwand(st, B, H, (q) => { for (const l of [kontur, koerper]) q.drawImage(l.c, 0, 0, l.w, l.h); }) };
  });
  const s = spruch(item, TEXTE.schleim, k), q = baue(s), S = q.f.S, y0 = oben * 1.35, weg = T - u, dauer = .95;
  const tropf = (d) => { // Tropfen wachsen, reißen ab und fallen
    const auf = stufe(.4, 1.6, u) * stupsAus;
    for (const [x, y, p, r] of q.tropfen) {
      const v = mod(t / (3.4 + 3 * r) + p, 1), L = S * (.12 + .3 * p) * (stufe(0, .7, v) - .6 * stufe(.74, .8, v)) * auf, br = S * (.075 + .05 * r);
      linie(g, d ? INK : b, br + d * 2, () => { g.moveTo(ox + x, y0 + y); g.lineTo(ox + x, y0 + y + L); });
      if (v > .74 && auf > .9) { const f = (v - .74) / .26, Y = y0 + y + L + S * .1 + f * f * h * .9; if (Y < h) form(g, d ? INK : b, 0, () => oval(g, ox + x, Y, br * .55 + d, br * .75 + d)); }
    }
  };
  const stupsAus = 1 - stufe(0, .3, dauer + .3 - weg);
  if (weg > dauer) { tropf(lw); lege(g, q.kontur, st.k, ox, y0); tropf(0); lege(g, q.koerper, st.k, ox, y0); } else {
    // Wechsel: Der alte Spruch läuft spaltenweise hinunter, der neue sickert von der Decke nach
    const neu = baue(spruch(item, TEXTE.schleim, k + 1)), p = 1 - weg / dauer, kk = st.k, n = round(26 * max(1, w / h * .7)), sb = B / n;
    for (const [bild, von] of [[q, 0], [neu, -1]]) for (let i = 0; i < n; i++) {
      const d = (hash(floor(i / 2), 31) * .6 + hash(i, 32) * .4) * .4, y = (von + stufe(d, d + .6, p)) * h * 1.05, px = round(i * sb * kk), pb = round((i + 1) * sb * kk) - px;
      g.drawImage(bild.ganz.c, px, 0, pb, bild.ganz.c.height, ox + px / kk, round((y0 + y) * kk) / kk, pb / kk, bild.ganz.h);
    }
  }
  // Pfütze mit Bewohner
  const see = (x) => h - unten * .62 + sin(x / m * 7 + t * 1.3) * unten * .13 + sin(x / m * 3.1 - t * .8) * unten * .12;
  g.beginPath(); g.moveTo(-9, h + 9); for (let x = -9; x < w + 12; x += 5) g.lineTo(x, see(x)); g.lineTo(w + 9, h + 9); g.closePath(); g.fillStyle = b; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  const ex = w * (.5 + .36 * sin(t * .13)), r = unten * .3, hub = stufe(.3, .7, .5 + .5 * sin(t * .5));
  form(g, b, 0, () => oval(g, ex, see(ex) + r * .4, r * 2.6, r * 1.1 * hub)); augen(g, ex, see(ex) - r * .7 * hub + r * .6, r * 1.05, r, lw * .8, sin(t * .6), -.8, blinzel(t, 4));
}

/* ---------- 4. Leuchtreklame mit müder Röhre ---------- */
function neon(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 9), m = min(w, h), lw = max(1.2, m * .012), B = w * .87, H = h * .8, x0 = (w - B) / 2, y0 = (h - H) / 2, zwei = '#37e6ff';
  const rohr = (q, c, s, pfad) => { for (const [r, al] of [[5.5, .07], [3.8, .1], [2.4, .16]]) { q.globalAlpha = al; linie(q, c, s * r, pfad); } q.globalAlpha = 1; linie(q, c, s, pfad); linie(q, mix(c, WEISS, .85), s * .42, pfad); };
  if (frisch(g, st, w, h, a, b)) st.wand = leinwand(st, w, h, (q) => {
    fill(q, w + 2, h + 2, mix(a, INK, .5)); const zh = m * .085, zb = zh * 2.3;
    for (let r = 0; r * zh < h; r++) for (let i = -1; i * zb < w; i++) { form(q, mix(a, hash(i, r) < .5 ? WEISS : INK, .16 * hash(i + 7, r)), 0, () => q.rect((i + (r & 1) / 2) * zb + lw * .5, r * zh + lw * .5, zb - lw, zh - lw)); }
    rohr(q, GELB, m * .018, () => q.roundRect(m * .045, m * .045, w - m * .09, h - m * .09, m * .1));
  });
  const s = spruch(item, TEXTE.neon, k), L = merke(st, s, () => {
    const f = setze(st, s, B, H, RUND, .16, 1.14), worte = []; f.z.forEach((z, i) => { let x = B / 2 - z.b / 2; z.s.split(' ').forEach((s) => { const b = f.weite(s) * f.S; worte.push({ s, i, x: x + b / 2, b, y: H / 2 + f.y + i * f.zh }); x += b + f.weite(' ') * f.S; }); });
    const lang = worte.filter((x) => x.s.length > 1), muede = lang.length ? lang[floor(hash(s.length, 3) * lang.length)] : worte[0], S = f.S;
    const an = (q, z) => { const c = z.i % 2 ? zwei : b; q.font = f.schrift; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.strokeStyle = c;
      for (const [r, al] of [[.46, .07], [.32, .1], [.2, .18]]) { q.globalAlpha = al; q.lineWidth = r * S; q.strokeText(z.s, z.x, z.y); }
      q.globalAlpha = .5; q.fillStyle = c; q.fillText(z.s, z.x, z.y); q.globalAlpha = 1; q.lineWidth = .105 * S; q.strokeText(z.s, z.x, z.y); q.strokeStyle = mix(c, WEISS, .85); q.lineWidth = .045 * S; q.strokeText(z.s, z.x, z.y); };
    const aus = leinwand(st, w, h, (q) => { q.drawImage(st.wand.c, 0, 0, st.wand.w, st.wand.h); q.translate(x0, y0); q.font = f.schrift; q.textAlign = 'center'; for (const z of worte) { q.strokeStyle = INK; q.lineWidth = .17 * S; q.strokeText(z.s, z.x, z.y); q.strokeStyle = mix(z.i % 2 ? zwei : b, INK, .62); q.lineWidth = .1 * S; q.strokeText(z.s, z.x, z.y); } });
    const rest = leinwand(st, B, H, (q) => worte.forEach((z) => z !== muede && an(q, z)));
    if (!muede) return { aus, rest };
    const p = S * .3, box = [muede.x - muede.b / 2 - p, muede.y - S * 1.2, muede.b + p * 2, S * 1.7];
    return { aus, rest, muede, box, S, wort: leinwand(st, box[2], box[3], (q) => { q.translate(-box[0], -box[1]); an(q, muede); }) };
  });
  g.drawImage(L.aus.c, 0, 0, L.aus.w, L.aus.h);
  const an = stufe(.12, .5, u) * (1 - stufe(T - .3, T - .05, u)); g.globalAlpha = an; if (an > .01) lege(g, L.rest, st.k, x0, y0);
  if (L.muede) {
    // Höchstens ein Aussetzer je 1,3 s, mit weichen Flanken
    const p = t / 1.3, n = floor(p), v = (p - n) * 1.3, aus = hash(n, 5) < .6 ? stufe(.1, .22, v) - stufe(.42 + .3 * hash(n, 6), .6 + .3 * hash(n, 6), v) : 0;
    g.globalAlpha = stufe(.7, 1.3, u) * (1 - .86 * aus) * (1 - stufe(T - .3, T - .05, u)); lege(g, L.wort, st.k, x0 + L.box[0], y0 + L.box[1]); g.globalAlpha = 1;
    // Nur die Motte hält noch zu ihr
    const M = max(m * .035, min(L.S * .16, m * .06)), mx = x0 + L.muede.x + cos(t * .9) * (L.muede.b * .5 + M) + sin(t * 2.3) * M, my = y0 + L.muede.y - L.S * .36 + sin(t * 1.3) * L.S * .62, f = .35 + .65 * abs(sin(t * 9));
    g.save(); g.translate(mx, my); g.rotate(sin(t * 1.7) * .5);
    for (const s of [-1, 1]) { g.save(); g.scale(s * f, 1); form(g, '#ffe9c4', lw * .7, () => { g.moveTo(0, -M * .1); g.bezierCurveTo(M * .5, -M * 1.1, M * 1.6, -M * .8, M * 1.15, 0); g.bezierCurveTo(M * 1.1, M * .7, M * .4, M * .8, 0, M * .3); }); g.restore(); }
    form(g, '#a9743c', lw * .7, () => oval(g, 0, 0, M * .24, M * .62)); g.restore();
  }
  g.globalAlpha = 1;
}

/* ---------- 5. Lebensmittel-Etikett ---------- */
const NAEHRWERT = [['Wahrscheinlichkeit', '100 %'], ['Halluzination', '42 g'], ['  davon frei erfunden', '42 g'], ['Selbstvertrauen', '9000 kJ'], ['Wahrheit', 'Spuren']];
const STUFEN = [['S', '#1f9d55'], ['L', '#9ccc3c'], ['O', '#ff9d1f'], ['P', ROT]];
function etikett(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 8), m = min(w, h), lw = max(1.2, m * .012), r = m * .05, B = w - r * 1.6, H = h - r * 1.6, i = r * .9;
  const weit = w > h * 1.7, tief = !weit && h > w * 1.35, fuss = weit ? H * .24 : tief ? B * .24 : H * .24, tb = weit ? min(B * .36, H * .95) : 0, th = tief ? H * .3 : 0;
  frisch(g, st, w, h, a, b); fill(g, w, h, a);
  const plan = { tx: i, ty: i, tB: B - i * 2 - (tb ? tb + i : 0), tH: H - fuss - th - i * 2.2 - (th ? i : 0) };
  const sb = min(plan.tB * .52, fuss * 3), fy = H - fuss - i * .4, by = [plan.tx + plan.tB - min(plan.tB * .4, fuss * 2), min(plan.tB * .4, fuss * 2)]; // Punktzahl links, Strichcode rechts
  const bild = (kk) => { const s = spruch(item, TEXTE.etikett, kk); return merke(st, s, () => leinwand(st, B, H, (q) => {
    form(q, WEISS, 0, () => q.roundRect(0, 0, B, H, r)); linie(q, INK, lw * 1.6, () => q.roundRect(lw, lw, B - lw * 2, H - lw * 2, r));
    const f = setze(st, s, plan.tB * .97, plan.tH * .96, SCHWARZ, .08, 1.02); form(q, b, 0, () => q.roundRect(plan.tx, plan.ty, plan.tB, plan.tH, r * .5));
    schreib(q, f, plan.tx + plan.tB / 2, plan.ty + plan.tH / 2, [[hell(b) ? INK : WEISS, 0]]);
    if (tb || th) { // Nährwerttabelle
      const x = tb ? B - tb - i : i, y = tb ? i : plan.ty + plan.tH + i, bw = tb || B - i * 2, bh = tb ? H - i * 2 : th - i * .6, zh = bh / 7.2;
      linie(q, INK, lw, () => q.rect(x, y, bw, bh)); form(q, INK, 0, () => q.rect(x, y, bw, zh * 1.9)); wort(q, 'NÄHRWERTE', x + bw / 2, y + zh * .68, zh * .92, bw * .9, WEISS); wort(q, 'je 100 g Slop', x + bw / 2, y + zh * 1.45, zh * .56, bw * .9, GELB, DIALOG);
      NAEHRWERT.forEach(([n, v], j) => { const Y = y + zh * (2.45 + j); wort(q, n, x + bw * .04, Y, zh * .56, bw * .56, INK, DIALOG, 'left'); wort(q, v, x + bw * .96, Y, zh * .62, bw * .3, j === 4 ? ROT : INK, SCHWARZ, 'right'); if (j < 4) form(q, INK, 0, () => q.rect(x, Y + zh * .48, bw, lw * .6)); });
    }
    form(q, INK, 0, () => { let x = by[0], j = 0; while (x < by[0] + by[1] - lw) { const d = max(1.2, fuss * (.02 + .035 * hash(j, 9))); q.rect(x, fy, min(d, by[0] + by[1] - x), fuss * .74); x += d + max(1.2, fuss * (.02 + .03 * hash(j++, 19))); } });
    wort(q, 'NUR FÜR ROBOTER', by[0] + by[1] / 2, fy + fuss * .86, fuss * .17, by[1], INK, MONO);
    if (weit) { const X = (plan.tx + sb + by[0]) / 2; if (by[0] - plan.tx - sb > fuss * 1.8) wort(q, 'Zutaten: Statistik,', X, fy + fuss * .22, fuss * .24, by[0] - plan.tx - sb - i * 2, INK, DIALOG), wort(q, 'Zucker, Emojis', X, fy + fuss * .58, fuss * .24, by[0] - plan.tx - sb - i * 2, INK, DIALOG); }
  })); };
  // Etiketten hängen auf einer Rolle; beim Wechsel rückt das nächste nach
  const zug = 1 - feder(u / .8), schritt = H + r, x0 = (w - B) / 2, y0 = (h - H) / 2;
  form(g, mix(a, WEISS, .3), 0, () => g.rect(x0 - r * .3, -9, B + r * .6, h + 18));
  if (abs(zug) > .001) { lege(g, bild(k - 1), st.k, x0, y0 + zug * schritt - schritt); if (zug < 0) form(g, WEISS, lw, () => g.roundRect(x0, y0 + zug * schritt + schritt, B, H, r)); }
  g.save(); g.translate(x0, y0 + zug * schritt); lege(g, bild(k), st.k, 0, 0);
  const wahl = min(3, floor(max(0, (u / T - .12) / .1))), c = sb / 4.5; // Slop-Score: fängt bei S an und rutscht immer durch bis P
  STUFEN.forEach(([z, f], j) => { if (j !== wahl) { form(g, f, lw * .7, () => g.rect(plan.tx + c * .25 + j * c, fy + fuss * .42 - c * .5, c, c)); wort(g, z, plan.tx + c * .75 + j * c, fy + fuss * .42, c * .55, c, mix(f, WEISS, .7)); } });
  const p = 1 + .1 * sin(t * 3), R = min(c * .72 * p, fuss * .5), [z, f] = STUFEN[wahl]; form(g, f, lw * 1.4, () => g.roundRect(plan.tx + c * (.75 + wahl) - R, fy + fuss * .42 - R, R * 2, R * 2, R * .4), INK); wort(g, z, plan.tx + c * (.75 + wahl), fy + fuss * .42, R * 1.45, R * 2, WEISS, SCHWARZ, 'center', .16);
  form(g, '#ff1f3d', 0, () => g.rect(by[0] - i * .4, fy + fuss * (.36 + .34 * sin(t * 1.6)), by[1] + i * .8, max(2, fuss * .05))); // Scanner
  g.restore();
}

/* ---------- 6. Captcha ---------- */
function captcha(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 9), p = u / T, m = min(w, h), lw = max(1.2, m * .012), r = m * .05, B = w - r * 1.6, H = h - r * 1.6, x0 = (w - B) / 2, y0 = (h - H) / 2, i = r;
  const hoch = h > w * 1.35, weit = w > h * 1.4, zeile = min(H * .3, B * .3), bilder = hoch ? min(H * .36, (B - i * 2) * .68) : 0, tH = H - zeile - bilder - i * 1.4 - (hoch ? i * .6 : 0), kasten = zeile * .56, kx = x0 + i * 1.4, ky = y0 + H - zeile / 2 - i * .1 - kasten / 2;
  frisch(g, st, w, h, a, b); fill(g, w, h, a);
  form(g, mix(a, WEISS, .4), 0, () => { const s = m * .16; for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) if ((x + y) % 2) g.rect(x * s, y * s, s, s); });
  form(g, WEISS, lw * 1.5, () => g.roundRect(x0, y0, B, H, r * .6));
  const kopf = (kk) => { const s = spruch(item, TEXTE.captcha, kk); return merke(st, s, () => leinwand(st, B - i * 1.4, tH, (q) => schreib(q, setze(st, s, B - i * 2.4, tH - i * .8, DIALOG, .04, 1.06), (B - i * 1.4) / 2, tH / 2, [[hell(b) ? INK : WEISS, .035], [hell(b) ? INK : WEISS, 0]]))); };
  g.save(); g.beginPath(); g.rect(x0 + i * .7, y0 + i * .7, B - i * 1.4, tH); g.clip(); fill(g, w, h, b);
  const v = 1 - stufe(0, .55, u), L = B - i * 1.4; if (v > 0) lege(g, kopf(k - 1), st.k, x0 + i * .7 - (1 - v) * L, y0 + i * .7); lege(g, kopf(k), st.k, x0 + i * .7 + v * L, y0 + i * .7); g.restore();
  const klick = .34, fertig = .52, ok = p > fertig;
  if (hoch) { // Bilderrätsel: lauter Hände, keine stimmt
    const s = (B - i * 2.2) / 3, y = y0 + tH + i * 1.1, bh = (bilder - i * .4) / 2;
    for (let j = 0; j < 6; j++) { const x = x0 + i * .7 + (j % 3) * (s + i * .4), Y = y + floor(j / 3) * (bh + i * .4), z = min(s, bh), an = p > .06 + .035 * j;
      form(g, ['#ffb52e', '#5fd0c0', '#ff7fa8', '#8f9bff', '#a6dd5a', '#ff8d55'][(j + k) % 6], 0, () => g.rect(x, Y, s, bh)); g.save(); g.translate(x + s / 2, Y + bh * .56); g.rotate(sin(t * 1.4 + j) * .12); finger(g, z * .8, 4 + floor(hash(j, k) * 5), max(1, z * .035)); g.restore();
      if (an) { form(g, b, lw * .6, () => oval(g, x + z * .2, Y + z * .2, z * .16)); linie(g, WEISS, z * .055, () => haken(g, x + z * .2, Y + z * .2, z * .09)); } }
  }
  form(g, ok ? '#d8f6df' : WEISS, lw * 1.6, () => g.roundRect(kx, ky, kasten, kasten, kasten * .12));
  if (p > klick && !ok) linie(g, b, kasten * .13, () => g.arc(kx + kasten / 2, ky + kasten / 2, kasten * .3, t * 5, t * 5 + 4.2));
  if (ok) { const f = feder((u - fertig * T) / .35); linie(g, INK, kasten * .3 * f, () => haken(g, kx + kasten * .52, ky + kasten * .46, kasten * .42 * f)); linie(g, '#1fb653', kasten * .19 * f, () => haken(g, kx + kasten * .52, ky + kasten * .46, kasten * .42 * f)); }
  const rx = x0 + B - i - zeile * .42, tx = kx + kasten + i * .8, tb = rx - zeile * .5 - tx, zf = setze(st, ok ? 'Stimmt. Willkommen!' : 'Ich bin kein Mensch', min(tb, zeile * 6), zeile * (weit ? .5 : .8), DIALOG, 0, 1.1); schreib(g, zf, tx + zf.b / 2, ky + kasten / 2, [[INK, 0]]);
  const R = zeile * .34, ry = ky + kasten / 2; // Wächter: ein Roboter, wer sonst
  linie(g, INK, lw * 1.4, () => { g.moveTo(rx, ry - R * .7); g.lineTo(rx, ry - R * 1.15); }); form(g, ok ? '#1fb653' : GELB, lw * .8, () => oval(g, rx, ry - R * 1.15, R * .16)); form(g, mix(b, WEISS, .35), lw, () => g.roundRect(rx - R, ry - R * .75, R * 2, R * 1.6, R * .35));
  const ruhe = [max(w * .5, min(w * .7, tx + zf.b + m * .2)), ky + kasten * .75], ziel = [kx + kasten * .5, ky + kasten * .55], hin = stufe(.12, klick - .03, p), zur = stufe(.58, .8, p), q = hin - zur, bogen = sin(PI * q) * zeile * .3;
  const zx = ruhe[0] + (ziel[0] - ruhe[0]) * q + sin(t * 1.1) * m * .02 * (1 - q), zy = ruhe[1] * (1 - q) + ziel[1] * q - bogen + cos(t * .9) * m * .02 * (1 - q), d = hypot(zx - rx, zy - ry) + 1;
  augen(g, rx, ry - R * .1, R * .45, R * .33, lw * .8, (zx - rx) / d, (zy - ry) / d, blinzel(t, 6)); linie(g, INK, lw * 1.2, () => { if (ok) g.arc(rx, ry + R * .28, R * .35, .3, PI - .3); else { g.moveTo(rx - R * .3, ry + R * .5); g.lineTo(rx + R * .3, ry + R * .5); } });
  zeiger(g, zx, zy, max(12, m * .17), stufe(klick - .025, klick - .01, p) - stufe(klick + .005, klick + .03, p));
}
const haken = (g, x, y, r) => { g.moveTo(x - r, y); g.lineTo(x - r * .25, y + r * .75); g.lineTo(x + r, y - r * .8); };
/** Offene Hand mit n Fingern (plus Daumen), Höhe etwa s, Mitte im Ursprung */
function finger(g, s, n, lw, c = '#ffe1bd') {
  for (const [f, d] of [[INK, lw], [c, 0]]) {
    linie(g, f, s * .46 / n * 1.25 + d * 2, () => { for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) - .5 : 0; g.moveTo(q * s * .4, s * .15); g.lineTo(q * s * .78, -s * (.4 - .3 * q * q)); } });
    linie(g, f, s * .15 + d * 2, () => { g.moveTo(-s * .12, s * .28); g.lineTo(-s * .44, s * .06); }); form(g, f, 0, () => g.roundRect(-s * .27 - d, -d, s * .54 + d * 2, s * .45 + d * 2, s * .14));
  }
}

/* ---------- 7. Terminal ---------- */
const LOB = ['Perfekt. Wie immer.', '10 von 10, sage ich.', 'Das war Absicht.', 'Selbst geprüft: genial.', 'Fertig. Bitte klatschen.'];
function terminal(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 10), p = u / T, m = min(w, h), rand = m * .055, klein = m < 90;
  const zl = klein ? 0 : min(h * .11, w * .075), B = w - rand * 3.4, H = h - rand * 3 - zl * 3.1, cx = w / 2, cy = rand * 1.5 + zl * 1.3 + H / 2;
  frisch(g, st, w, h, a, b); fill(g, w, h, mix(a, WEISS, .5)); form(g, a, 0, () => g.rect(rand, rand, w - rand * 2, h - rand * 2));
  g.save(); g.beginPath(); g.rect(rand, rand, w - rand * 2, h - rand * 2); g.clip(); g.translate(0, -stufe(T - .45, T, u) * h);
  const s = spruch(item, TEXTE.terminal, k), bild = merke(st, s, () => { const f = setze(st, s, B, H, MONO, .06, 1.1); return { f, ...leinwand(st, B, H, (q) => schreib(q, f, B / 2, H / 2, [[INK, .12, .035, .05], [WEISS, .03], [WEISS, 0]])) }; }), f = bild.f;
  // Tippen mit einem Vertipper: zwei falsche Zeichen, Pause, löschen, weiter
  const zz = f.z.map((z) => zeichen(z.s)), n = zz.reduce((x, z) => x + z.length, 0); let li = floor(hash(k, 41) * zz.length), fehler = -1, v = 0;
  for (let i = 0; i < zz.length && fehler < 0; i++, li = (li + 1) % zz.length) if (zz[li].length > 5) { v = 2 + floor(hash(k, 42) * (zz[li].length - 5)); fehler = zz.slice(0, li).reduce((x, z) => x + z.length, 0) + v; }
  const tick = floor(klemm((p - .03) / .27) * (n + (fehler < 0 ? 0 : 9))); let c = tick, falsch = 0;
  if (fehler >= 0 && tick > fehler) { const d = tick - fehler; if (d < 9) { c = fehler; falsch = d < 3 ? d : d < 7 ? 2 : 9 - d; } else c = tick - 9; }
  let rest = c, mx = cx - (f.z[0]?.b ?? 0) / 2, my = cy + f.y; const kk = st.k;
  f.z.forEach((z, i) => {
    const zahl = min(rest, zz[i].length); rest -= zahl; if (!zahl && i) return;
    const br = zahl === zz[i].length ? z.b : f.weite(zz[i].slice(0, zahl).join('')) * f.S, x = B / 2 - z.b / 2, y = H / 2 + f.y + i * f.zh; mx = cx - B / 2 + x + br; my = cy - H / 2 + y;
    const top = max(0, y - f.S * .97), hh = min(f.zh, H + 1 - top), sx = max(0, x - f.S * .06), sbr = min(B, x + br + (zahl === zz[i].length ? f.S * .06 : 0)) - sx; if (zahl) g.drawImage(bild.c, sx * kk, top * kk, sbr * kk, hh * kk, cx - B / 2 + sx, cy - H / 2 + top, sbr, hh);
  });
  if (falsch) { g.font = f.schrift; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const x = 'XQ'.slice(0, falsch); g.fillStyle = '#ff9aa8'; g.fillText(x, mx, my); mx += f.weite(x) * f.S; }
  const dran = p < .32, an = (dran && tick > 0 && tick < n) || mod(t, 1.4) < .8;
  if (dran && an) form(g, b, 0, () => g.rect(min(mx + f.S * .06, w - rand * 1.3 - f.S * .4), my - f.S * .78, f.S * .4, f.S * .86));
  if (zl) {
    wort(g, '$ slop --viel --sofort', rand * 1.8, rand * 1.3 + zl * .55, zl * .68, w - rand * 3.6, b, MONO, 'left');
    const y = h - rand * 1.3 - zl * 1.5, q = klemm((p - .33) / .22), lob = LOB[mod(k, LOB.length)], l = lob.slice(0, floor(klemm((p - .57) / .12) * lob.length)), bb = (w - rand * 3.6) * .72;
    if (p > .32) { // Selbsteinschätzung: der Balken hält sich nicht an seinen Rahmen
      form(g, mix(a, INK, .4), 0, () => g.rect(rand * 1.8, y - zl * .36, bb, zl * .72)); form(g, q < 1 ? b : '#7dff8a', 0, () => g.rect(rand * 1.8, y - zl * .28, bb * 1.06 * q, zl * .56)); linie(g, WEISS, max(1, zl * .07), () => g.rect(rand * 1.8, y - zl * .36, bb, zl * .72));
      wort(g, round(q * 104) + ' %', w - rand * 1.8, y, zl * .7, (w - rand * 3.6) * .2, WEISS, MONO, 'right');
    }
    wort(g, '> ' + l + (p > .55 && mod(t, 1.4) < .8 ? '_' : ''), rand * 1.8, y + zl * 1, zl * .68, w - rand * 3.6, '#7dff8a', MONO, 'left');
  }
  g.restore();
}

/* ---------- 8. Fehlerfenster ---------- */
function fenster(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 8), p = u / T, m = min(w, h), px = max(1, round(m / 160)), weit = w > h * 1.4, n = weit ? 7 : 5, B = w * (weit ? .8 : .86), H = h * (weit ? .76 : .74), dx = (w - B - px * 6) / (n - 1), dy = (h - H - px * 6) / (n - 1);
  const grau = '#c8cbd0', tl = H * .125, kn = H * .16, kb = min(B * .3, kn * 3.4);
  const kante = (q, x, y, bw, bh, rein) => { const c = rein ? ['#6d7078', WEISS] : [WEISS, '#6d7078']; form(q, INK, 0, () => q.rect(x - px, y - px, bw + px * 2, bh + px * 2)); form(q, grau, 0, () => q.rect(x, y, bw, bh)); form(q, c[0], 0, () => { q.rect(x, y, bw, px * 1.5); q.rect(x, y, px * 1.5, bh); }); form(q, c[1], 0, () => { q.rect(x, y + bh - px * 1.5, bw, px * 1.5); q.rect(x + bw - px * 1.5, y, px * 1.5, bh); }); };
  if (frisch(g, st, w, h, a, b)) st.tisch = leinwand(st, w, h, (q) => { fill(q, w + 2, h + 2, a); form(q, mix(a, WEISS, .16), 0, () => { const s = m * .09; for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) if ((x + y) % 2) q.rect(x * s, y * s, s, s); }); });
  lege(g, st.tisch, st.k, 0, 0);
  const s = spruch(item, TEXTE.fenster, k), bild = merke(st, s, () => leinwand(st, B + px * 6, H + px * 6, (q) => {
    form(q, 'rgba(0,0,0,.28)', 0, () => q.rect(px * 4, px * 4, B + px, H + px)); kante(q, px, px, B, H);
    form(q, b, 0, () => q.rect(px * 4, px * 4, B - px * 6, tl)); wort(q, 'slop.exe', px * 4 + tl * .3, px * 4 + tl * .5, tl * .62, B - tl * 3.1 - px * 14, hell(b) ? INK : WEISS, DIALOG, 'left');
    ['_', '□', '×'].forEach((z, i) => { const e = tl * .74, x = B - px * 3 - (3 - i) * (e + px * 2); kante(q, x, px * 4 + tl * .13, e, e); linie(q, INK, max(1, e * .12), () => { const c = x + e / 2, y = px * 4 + tl * .5, r = e * .22; if (i === 0) { q.moveTo(c - r, y + r); q.lineTo(c + r, y + r); } else if (i === 1) q.rect(c - r, y - r, r * 2, r * 2); else { q.moveTo(c - r, y - r); q.lineTo(c + r, y + r); q.moveTo(c + r, y - r); q.lineTo(c - r, y + r); } }); });
    const y = px * 6 + tl, bh = H - tl - kn - px * 14, ic = weit ? min(bh * .62, B * .17) : 0, tx = px * 6 + (ic ? ic * 1.25 : 0), tb = B - tx - px * 5;
    if (ic) { const X = px * 8 + ic / 2, Y = y + bh / 2; form(q, GELB, ic * .06, () => poly(q, [X, Y - ic * .46, X + ic * .5, Y + ic * .42, X - ic * .5, Y + ic * .42])); wort(q, '!', X, Y + ic * .1, ic * .66, ic, INK); }
    schreib(q, setze(st, s, tb, bh * .93, DIALOG, .03, 1.08), tx + tb / 2, y + bh / 2, [[INK, .03], [INK, 0]]);
    [['OK', -1], ['Auch OK', 1]].forEach(([z, e]) => { const x = px + B / 2 + e * kb * .56 - kb / 2, Y = H - kn - px * 4; kante(q, x, Y, kb, kn); wort(q, z, x + kb / 2, Y + kn / 2, min(kn * .56, kb * .2), kb * .88, INK, DIALOG); });
  }));
  // Fenster stapeln sich, bis jemand OK klickt; dann fallen alle bis auf das unterste zu
  const zu = .9, X = (i) => px * 2 + dx * i, Y = (i) => px * 2 + dy * i;
  for (let i = 0; i < n; i++) {
    const da = i ? klemm((p - .06 - i * .045) / .022) : 1, weg = i ? klemm((p - zu - (n - 1 - i) * .011) / .02) : 0; if (da <= 0 || weg >= 1) continue;
    const z = da < 1 ? .5 + .5 * feder(da) : 1 - weg; if (z === 1) lege(g, bild, st.k, X(i), Y(i)); else g.drawImage(bild.c, X(i) + bild.w / 2 * (1 - z), Y(i) + bild.h / 2 * (1 - z), bild.w * z, bild.h * z);
  }
  const ziel = [X(n - 1) + B / 2 - kb * .4, Y(n - 1) + H - kn * .7], hin = stufe(.62, .84, p) - stufe(.01, .16, p) * (p < .5 ? 1 : 0) + (p < .5 ? 1 : 0), ruhe = [X(n - 1) + B * .87 + sin(t * .8) * m * .02, Y(n - 1) + H - kn * .85 + sin(t) * m * .02];
  zeiger(g, ruhe[0] + (ziel[0] - ruhe[0]) * hin, ruhe[1] + (ziel[1] - ruhe[1]) * hin, max(12, m * .15), stufe(.87, .88, p) - stufe(.895, .91, p));
}

/* ---------- 9. Daumen hoch, Finger nach Gefühl ---------- */
const ZAHL = (j) => 3 + floor(hash(j, 51) * 6);
function hand(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 8), m = min(w, h), weit = w > h * 1.35, lw = max(1.3, m * .014), S = weit ? min(h * .92, w * .37) : min(h * .5, w * .72);
  const hx = weit ? S * .52 : w * .5, hy = weit ? h * .53 : h - S * .5, B = weit ? w - S * 1.12 : w * .95, H = weit ? h * .84 : h - S * .92, bx = weit ? w - B / 2 - m * .03 : w / 2, by = weit ? h * .49 : H / 2 + m * .02;
  if (frisch(g, st, w, h, a, b)) st.punkte = leinwand(st, w, h, (q) => {
    fill(q, w + 2, h + 2, a); form(q, mix(a, WEISS, .5), 0, () => { const s = m * .062; for (let y = 0; y * s * .5 < h + s; y++) for (let x = 0; x * s < w + s; x++) { const X = (x + (y & 1) / 2) * s, Y = y * s * .5, r = s * .33 * klemm(1.25 - hypot((X - hx) / S, (Y - hy) / S)); if (r > .5) oval(q, X, Y, r); } });
  });
  lege(g, st.punkte, st.k, 0, 0);
  form(g, GELB, lw, () => zacken(g, hx, hy, S * .53, 13, .8, t * .1));
  // Sprechblase, ploppt beim Wechsel zu und mit neuem Text auf
  const s = spruch(item, TEXTE.hand, k), rand = lw * 2, bild = merke(st, s, () => leinwand(st, B, H, (q) => {
    const sw = min(B, H) * .1, bb = B - rand * 2 - (weit ? sw : 0), bh = H - rand * 2 - (weit ? 0 : sw), x = weit ? sw + rand : rand, r = min(bb, bh) * .24;
    const blase = () => { q.roundRect(x, rand, bb, bh, r); }, zipfel = () => (weit ? poly(q, [x + 1, H * .4, rand, H * .56, x + 1, H * .62]) : poly(q, [B * .52, rand + bh - 1, B * .56, H - rand, B * .66, rand + bh - 1]));
    linie(q, INK, lw * 2.4, blase); linie(q, INK, lw * 2.4, zipfel); form(q, WEISS, 0, blase); form(q, WEISS, 0, zipfel);
    schreib(q, setze(st, s, bb - r * .36, bh - r * .4, COMIC, .09, 1.06), x + bb / 2, rand + bh / 2, [[INK, .16, .035, .045], [INK, .16], ['#ff2e55', 0]]);
  }));
  const auf = max(.02, u < T / 2 ? feder(u / .4) : 1 - stufe(T - .2, T, u)), ax = weit ? bx - B / 2 : bx + B * .06, ay = weit ? by + H * .06 : by + H / 2;
  if (auf < .1); else if (auf === 1) lege(g, bild, st.k, bx - B / 2, by - H / 2); else g.drawImage(bild.c, ax + (bx - B / 2 - ax) * auf, ay + (by - H / 2 - ay) * auf, bild.w * auf, bild.h * auf);
  // Hand: der Platz bleibt gleich, die Finger teilen ihn sich
  const j = floor(t / 3), n = ZAHL(j - 1) + (ZAHL(j) - ZAHL(j - 1)) * stufe(0, .5, t - j * 3), l = lw / S * 1.25, haut = b, hub = abs(sin(t * 2.1));
  g.save(); g.translate(hx, hy + S * .02 - hub * S * .02); g.rotate(-.07 + .05 * sin(t * 2.1)); g.scale(S * .92, S * .92);
  form(g, '#e8303f', l, () => g.roundRect(-.5, -.03, .2, .46, .04)); form(g, WEISS, l, () => g.roundRect(-.35, -.06, .09, .52, .03));
  form(g, haut, l, () => { g.moveTo(-.27, -.02); g.bezierCurveTo(-.16, -.08, -.12, -.2, -.1, -.38); g.bezierCurveTo(-.09, -.53, .13, -.52, .12, -.34); g.quadraticCurveTo(.11, -.2, .05, -.08); g.lineTo(.2, -.08); g.lineTo(.2, .44); g.lineTo(-.27, .4); g.closePath(); });
  form(g, mix(haut, WEISS, .6), l * .7, () => oval(g, .045, -.38, .042, .065, .08));
  let y = -.12; const zahl = ceil(n), raum = .6; for (let i = 0; i < zahl; i++) { const f = min(1, n - i), hh = raum / n * f; if (hh > .005) form(g, mix(haut, i % 2 ? WEISS : INK, .05), l * min(1, f * 2), () => g.roundRect(-.03 + .012 * sin(i * 2), y, .4 + .03 * sin(i * 1.7 + 1), hh, min(hh / 2, .08))); y += hh; }
  g.restore();
  const R = S * .15, ex = hx + S * .33, ey = hy - S * .3; form(g, WEISS, lw, () => oval(g, ex, ey, R)); wort(g, String(round(n)), ex, ey - R * .14, R * 1.15, R * 1.5, INK, COMIC); wort(g, 'FINGER', ex, ey + R * .55, R * .42, R * 1.4, '#ff2e55', DIALOG);
}

/* ---------- 10. Eilmeldung ---------- */
const TICKER = 'Modell bestätigt Modell +++ Quelle: vertrau mir +++ Wetter: 40 Grad, gefühlt 17 Finger +++ Sport: Slop gewinnt gegen Slop +++ Korrektur: alles davon +++ ';
function eilmeldung(g, w, h, t, [a, b], st, item) {
  const { k, u, T } = takt(t, item, 8), m = min(w, h), lw = max(1.2, m * .012), hoch = h > w * 1.35, H = h * (hoch ? .48 : .54), lauf = min(h * .13, w * .12), y0 = h - lauf - H, tag = min(h * .13, w * .13);
  if (frisch(g, st, w, h, a, b)) {
    const z = lauf * .6; mess.font = DIALOG(z); const L = mess.measureText(TICKER).width; st.L = L; st.band = leinwand(st, L, lauf, (q) => { q.font = DIALOG(z); q.textBaseline = 'alphabetic'; q.fillStyle = INK; q.fillText(TICKER, 0, lauf * .5 + z * .36); });
  }
  fill(g, w, h, a);
  // Studio: Weltkugel, deren Längengrade wandern
  const R = max(w * .36, y0 * .95), gx = w * .5, gy = y0 * .9; form(g, mix(a, WEISS, .2), 0, () => oval(g, gx, gy, R));
  linie(g, mix(a, WEISS, .42), lw * 1.2, () => { for (let i = 0; i < 6; i++) { const q = mod(i / 6 + t * .03, 1) * 2 - 1; g.moveTo(gx + R * sin(q * PI / 2), gy); g.ellipse(gx, gy, R * abs(sin(q * PI / 2)), R, 0, q < 0 ? PI : 0, q < 0 ? PI + TAU : TAU); } for (let i = -2; i < 1; i++) { const y = gy + i * R * .33, b = R * Math.sqrt(1 - (i * .33) ** 2); g.moveTo(gx - b, y); g.lineTo(gx + b, y); } });
  // Sprecher: Röhrenfernseher im Anzug
  const S = min(y0 * 1.02, w * .5), sx = w * (hoch ? .5 : .3), sy = y0 - S * .47 + sin(t * 1.3) * S * .012, rede = .35 + .65 * abs(sin(t * 4.1) * sin(t * 1.7 + 1));
  g.save(); g.translate(sx, sy); g.scale(S, S); const l = lw / S;
  form(g, INK, l, () => { g.moveTo(-.5, .6); g.quadraticCurveTo(-.48, .3, -.14, .24); g.lineTo(.14, .24); g.quadraticCurveTo(.48, .3, .5, .6); }); form(g, WEISS, 0, () => poly(g, [-.13, .24, .13, .24, 0, .56])); form(g, b, l * .6, () => poly(g, [-.04, .27, .04, .27, .06, .56, -.06, .56]));
  linie(g, INK, l * 1.8, () => { g.moveTo(-.16, -.47); g.lineTo(0, -.32); g.lineTo(.18, -.46); });
  form(g, '#ff9d2e', l * 1.4, () => g.roundRect(-.34, -.33, .68, .56, .08)); form(g, '#c9f7ff', l, () => g.roundRect(-.27, -.27, .54, .43, .1)); augen(g, 0, -.12, .12, .085, l, .5 * sin(t * .6), .1, blinzel(t, 8));
  form(g, INK, 0, () => oval(g, 0, .07, .1, .015 + .05 * rede)); g.restore();
  // Seine Hand winkt über den Rand, mit einem Finger zu viel
  g.save(); g.translate(sx + S * .52, y0 - S * .06); g.rotate(.15 + .14 * sin(t * 2.2)); finger(g, S * .42, 6, lw * .9, '#ff9d2e'); g.restore();
  if (!hoch) { // Einspieler rechts: der Slop-Pegel
    const x = w * .62, bw = w * .33, y = m * .06, bh = y0 - tag * .7 - y; if (bh > m * .12) {
      g.save(); form(g, WEISS, lw * 1.4, () => g.rect(x, y, bw, bh)); g.beginPath(); g.rect(x + lw, y + lw, bw - lw * 2, bh - lw * 2); g.clip();
      const n = 7, c = bw / n; form(g, '#7be01f', lw, () => { for (let i = 0; i < n; i++) { const v = .2 + .6 * i / n + .08 * sin(t * .9 + i); g.rect(x + (i + .18) * c, y + bh * (1 - v), c * .64, bh); } });
      linie(g, INK, bh * .13, () => { g.moveTo(x + bw * .1, y + bh * .62); g.lineTo(x + bw * .4, y + bh * .42); g.lineTo(x + bw * .56, y + bh * .5); g.lineTo(x + bw * .88, y + bh * .16); }); linie(g, b, bh * .075, () => { g.moveTo(x + bw * .1, y + bh * .62); g.lineTo(x + bw * .4, y + bh * .42); g.lineTo(x + bw * .56, y + bh * .5); g.lineTo(x + bw * .88, y + bh * .16); }); g.restore();
    }
  }
  form(g, WEISS, 0, () => g.rect(0, y0, w, H)); form(g, b, 0, () => { g.rect(0, y0, w, m * .022); g.rect(0, y0 + H - m * .022, w, m * .022); });
  const p = klemm((u + .4) / .8), q = klemm((u - T + .4) / .8), wisch = u < 1 ? p : q, s = spruch(item, TEXTE.eilmeldung, k), tr = m * .04, tH = H - m * .044 - tag * .5;
  const bild = merke(st, s, () => leinwand(st, w, tH, (z) => schreib(z, setze(st, s, w - tr * 2, tH - tr * .7, SCHMAL, .03, 1.04), w / 2, tH / 2, [[INK, .04], [INK, 0]])));
  lege(g, bild, st.k, 0, y0 + m * .022 + tag * .44);
  if (wisch > 0 && wisch < 1) { // Rote Blende wischt durch; der Text wechselt, wenn sie alles deckt
    const e = H * .4, von = wisch < .5 ? -e : (stufe(.5, 1, wisch)) * (w + e * 2) - e, bis = wisch < .5 ? stufe(0, .5, wisch) * (w + e * 2) : w + e; form(g, b, 0, () => poly(g, [von, y0 + H, von + e, y0, bis + e * .2, y0, bis - e * .8, y0 + H]));
  }
  const tb = tag * 5.2; form(g, b, lw * 1.2, () => poly(g, [w * .03, y0 - tag * .55, w * .03 + tb, y0 - tag * .55, w * .03 + tb - tag * .35, y0 + tag * .45, w * .03 - tag * .0, y0 + tag * .45]));
  form(g, WEISS, 0, () => oval(g, w * .03 + tag * .5, y0 - tag * .05, tag * (.17 + .04 * sin(t * 3)))); wort(g, 'EILMELDUNG', w * .03 + tag * .95, y0 - tag * .05, tag * .68, tb - tag * 1.5, hell(b) ? INK : WEISS, SCHWARZ, 'left');
  form(g, GELB, 0, () => g.rect(0, h - lauf, w, lauf + 1)); for (let x = -mod(t * h * .22, st.L); x < w; x += st.L) lege(g, st.band, st.k, x, h - lauf);
}

/** Zustand sichern und auf die Fläche begrenzen */
const motiv = (name, colors, zeichne, text) => ({ name, colors, text, draw(g, w, h, t, c, st, item) {
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round'; zeichne(g, w, h, t, c, st, item); g.restore();
} });
export default {
  slopSiegel: motiv('Slop-Gütesiegel', ['#ffc21f', '#d8152f'], siegel, TEXTE.siegel),
  slopWelle: motiv('Slop-Wortkunst', ['#6a2be8', '#ffe81f'], welle, TEXTE.welle),
  slopSchleim: motiv('Slop-Schleim', ['#ff5fa8', '#7be01f'], schleim, TEXTE.schleim),
  slopNeon: motiv('Slop-Leuchtreklame', ['#4b3396', '#ff3d8b'], neon, TEXTE.neon),
  slopEtikett: motiv('Slop-Etikett', ['#ff7a1a', '#0c8f4d'], etikett, TEXTE.etikett),
  slopCaptcha: motiv('Slop-Captcha', ['#a9bdf5', '#2b62ea'], captcha, TEXTE.captcha),
  slopTerminal: motiv('Slop-Terminal', ['#3b34cf', '#8df1ff'], terminal, TEXTE.terminal),
  slopFenster: motiv('Slop-Fehlerfenster', ['#0b9a94', '#1b27b5'], fenster, TEXTE.fenster),
  slopHand: motiv('Slop-Daumen', ['#1fa9ff', '#ffc083'], hand, TEXTE.hand),
  slopEilmeldung: motiv('Slop-Eilmeldung', ['#1546b8', '#e5202b'], eilmeldung, TEXTE.eilmeldung),
};
