// Eigenes Motiv für eine freie Kachel: großer QR-Code zum Mitspielen mit dem Handy.
import { fill } from './kit.js';
import { zeichneQr, qr } from './hinweis.js';
import { mitspieler } from '../leitung.js';

const FONT = '"DIN Alternate", "Avenir Next", system-ui, sans-serif';
function draw(g, w, h, t, [a, b]) {
  fill(g, w, h, a);
  const link = mitspieler.link || 'https://bestora.github.io/kachelwand/', n = qr(link).width, quer = w > h * 1.45, platz = quer ? Math.min(h * .86, w * .5) : Math.min(w * .86, h * .72), s = Math.max(1, Math.floor(platz / n)) * n;
  const x = quer ? h * .07 : (w - s) / 2, y = quer ? (h - s) / 2 : h * .96 - s;
  g.globalAlpha = mitspieler.link ? 1 : .35;
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y, s, s, s * .05); g.fill(); zeichneQr(g, x, y, s, link); g.globalAlpha = 1;
  const X = quer ? x + s + h * .07 : w * .06, B = quer ? w - X - h * .07 : w * .88, zeilen = quer ? ['HANDY', 'RAUS,', 'SPIELEN!'] : ['HANDY RAUS, SPIELEN!'], H = quer ? h * .8 : y * .8;
  g.font = `800 100px ${FONT}`; g.textBaseline = 'middle'; g.fillStyle = b;
  const f = Math.min(H / zeilen.length / 1.05, B / Math.max(...zeilen.map((z) => g.measureText(z).width)) * 100), mitte = quer ? h / 2 : y / 2;
  g.font = `800 ${f}px ${FONT}`; g.textAlign = quer ? 'left' : 'center';
  zeilen.forEach((z, i) => g.fillText(z, quer ? X : w / 2, mitte + (i - (zeilen.length - 1) / 2) * f * 1.05));
}
export default { spielqr: { name: 'QR zum Mitspielen', colors: ['#101a63', '#ffd21f'], draw } };
