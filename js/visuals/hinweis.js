// Hinweise im Spielbild: Tastensymbole und QR-Code zum Mitspielen.
import { encode } from '../vendor/uqr.js';
import { TAU } from './kit.js';

const FONT = '"DIN Alternate", "Avenir Next", system-ui, sans-serif', INK = '#0b0d1c', LAMPE = '#ffd21f';
const TASTE = { a: 'LEERTASTE', b: 'N', y: 'P' };
const LAGE = { a: [0, 1], b: [1, 0], y: [0, -1] }; // Platz im Tastenkreuz, gilt so auf Xbox, PlayStation und Nintendo

const codes = new Map();
/** QR-Code als Bild, ein Pixel je Modul, mit Ruhezone */
export function qr(text) {
  if (!codes.has(text)) {
    const { data, size } = encode(text, { ecc: 'M', border: 3 }), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = size; g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#000';
    data.forEach((row, y) => row.forEach((on, x) => { if (on) g.fillRect(x, y, 1, 1); }));
    codes.set(text, c);
  }
  return codes.get(text);
}
/** Ganze Pixel je Modul, sonst verschwimmen die Kanten und Kameras lesen schlechter */
export function zeichneQr(g, x, y, platz, text) {
  const c = qr(text), k = Math.max(1, Math.floor(platz / c.width)), s = k * c.width;
  g.imageSmoothingEnabled = false; g.drawImage(c, x, y, s, s); g.imageSmoothingEnabled = true;
  return s;
}

/** QR-Code unten rechts im Spiel. Liefert die belegte Breite, 0 wenn die Fläche zu klein ist. */
export function code(g, w, h, text) {
  const s0 = Math.min(w * .42, h * .44), n = qr(text).width;
  if (s0 < n * 2) return 0;
  const s = Math.floor(s0 / n) * n, rand = Math.round(Math.min(w, h) * .035), f = s * .15, x = w - rand - s, y = h - rand - s - f;
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y, s, s + f, s * .06); g.fill();
  zeichneQr(g, x, y, s, text);
  g.fillStyle = INK; g.font = `800 ${f * .86}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('MITSPIELEN', x + s / 2, y + s + f * .3, s * .86);
  return s + rand * 2;
}

/** Zeilen wie [Taste, Text] unten im Bild, nebeneinander oder gestapelt */
export function hinweise(g, w, h, t, liste, art, breit) {
  if (!liste.length) return;
  const platz = w - breit, fs = Math.min(w / 5, h / 7.9) * .6;
  g.save(); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `800 ${fs}px ${FONT}`;
  const teile = liste.map(([k, s]) => { const text = art === 'pad' || !k ? s : `${TASTE[k]} = ${s}`, symbol = k && art === 'pad' ? fs * 1.35 : 0; return { k, text, symbol, b: symbol + g.measureText(text).width }; });
  const summe = teile.reduce((a, p) => a + p.b, 0) + (teile.length - 1) * fs, neben = summe < platz * .94;
  const z = Math.min(1, platz * .92 / (neben ? summe : Math.max(...teile.map((p) => p.b)))), zeile = fs * 1.2 * z;
  let x = (platz - summe * z) / 2;
  teile.forEach((p, i) => {
    const y = h - fs * .75 - (neben ? 0 : (teile.length - 1 - i) * zeile);
    g.save(); g.translate(neben ? x : (platz - p.b * z) / 2, y); g.scale(z, z); x += (p.b + fs) * z;
    if (p.symbol) for (const [q, [dx, dy]] of Object.entries({ x: [-1, 0], ...LAGE })) {
      const an = q === p.k, r = fs * (an ? .25 + .03 * Math.sin(t * 4) : .15);
      g.beginPath(); g.arc(fs * .5 + dx * fs * .33, dy * fs * .33, r, 0, TAU); g.strokeStyle = INK; g.lineWidth = fs * .16; g.stroke(); g.fillStyle = an ? LAMPE : '#fff'; g.fill();
    }
    g.lineWidth = fs * .24; g.strokeStyle = INK; g.strokeText(p.text, p.symbol, 0); g.fillStyle = i ? '#fff' : LAMPE; g.fillText(p.text, p.symbol, 0);
    g.restore();
  });
  g.restore();
}
