// Pfeile in verschiedenen Stilen. Richtung über item.dir in Grad: 0 = rechts, 90 = unten.
import { TAU, fill, mix, hash } from './kit.js';
import { kalkgrund, flame } from './kalkgrund.js';

const INK = '#0b0d1c', WHITE = '#ffffff';
const { sin, cos, abs, min, max, floor, round, PI } = Math;
const mod = (x, m) => ((x % m) + m) % m;
const angle = (item) => ((item?.dir || 0) * PI) / 180;
const poly = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };

/** Pfeil nach +x, passt in ein Quadrat der Seite 1 */
const ARROW = [[-.42, -.15], [.02, -.15], [.02, -.37], [.43, 0], [.02, .37], [.02, .15], [-.42, .15]];

/** Füllt die Fläche mit Quadraten und zeichnet in jedes gedreht: draw(Seite 1, laufende Nummer) */
function cells(g, w, h, item, draw) {
  const s = min(w, h), nx = max(1, round(w / s)), ny = max(1, round(h / s));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    g.save();
    g.translate((i + .5) * w / nx, (j + .5) * h / ny); g.rotate(angle(item)); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
    draw(i + j * nx);
    g.restore();
  }
}
/** Dreht die ganze Fläche: draw(Länge in Laufrichtung, Breite quer, Grundmaß) */
function field(g, w, h, item, draw) {
  const r = angle(item), c = abs(cos(r)), n = abs(sin(r));
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.translate(w / 2, h / 2); g.rotate(r);
  draw(w * c + h * n, w * n + h * c, min(w, h), c > .1 && n > .1);
  g.restore();
}

function winkel(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  const tones = [b, mix(b, '#ff2f6e', .75), mix(b, WHITE, .75)];
  field(g, w, h, item, (L, B, s, slanted) => {
    const lanes = slanted ? 1 : max(1, round(B / s)), H = B / lanes, p = s * .4, k = t * .8, tip = H * .5;
    for (let l = 0; l < lanes; l++) {
      const y = -B / 2 + (l + .5) * H, r = H * .47;
      for (let i = -3; i < L / p + 3; i++) {
        const x = -L / 2 + (i + mod(k, 1)) * p - tip / 2;
        g.fillStyle = tones[mod(i - floor(k), 3)];
        poly(g, [[x, y - r], [x + p * .55, y - r], [x + p * .55 + tip, y], [x + p * .55, y + r], [x, y + r], [x + tip, y]]); g.fill();
      }
    }
  });
}

function reklame(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  // Lampen gleichmäßig auf dem Umriss verteilen
  const pts = []; const P = ARROW.map(([x, y]) => [x * 1.02, y * 1.05]);
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = max(1, round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .092)); for (let k = 0; k < n; k++) pts.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
  cells(g, w, h, item, () => {
    poly(g, P); g.strokeStyle = mix(b, INK, .35); g.lineWidth = .13; g.stroke(); g.fillStyle = b; g.fill();
    poly(g, ARROW.map(([x, y]) => [x * .72 - .015, y * .62])); g.fillStyle = mix(b, '#ffd23a', .85); g.fill();
    pts.forEach(([x, y], i) => {
      const on = (.5 + .5 * cos(TAU * (i / 4 - t * .8))) ** 2;
      if (on > .3) { g.globalAlpha = .45 * on; g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(x, y, .06, 0, TAU); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = mix('#8a4a12', '#fffbe0', on); g.beginPath(); g.arc(x, y, .03, 0, TAU); g.fill();
    });
  });
}

function led(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  const lit = (u, v) => { const x = mod(u, 15), y = abs(v - 5.5); return (x < 6 && y < 2) || (x >= 5 && x < 11 && y < 11 - x) ? 1 : 0; };
  const off = mix(a, b, .16), mid = mix(a, b, .6), hot = mix(b, WHITE, .35);
  field(g, w, h, item, (L, B, s) => {
    const d = s / 12, nu = Math.ceil(L / d / 2) + 1, lanes = max(1, round(B / s)), nv = Math.ceil(B / d / 2) + 1, k = t * 5, f = k - floor(k);
    const paths = [[], [], []];
    for (let v = -nv; v < nv; v++) for (let u = -nu; u < nu; u++) {
      const vv = lanes % 2 ? mod(v + 6, 12) : mod(v, 12), on = lit(u - floor(k), vv) * (1 - f) + lit(u - floor(k) - 1, vv) * f;
      paths[on > .7 ? 2 : on > .25 ? 1 : 0].push([(u + .5) * d, (v + .5) * d]);
    }
    [off, mid, hot].forEach((c, i) => { g.fillStyle = c; g.beginPath(); for (const [x, y] of paths[i]) { g.moveTo(x + d * .4, y); g.arc(x, y, d * .4, 0, TAU); } g.fill(); });
  });
}

function huepfer(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  const r = angle(item), s = min(w, h);
  g.fillStyle = mix(a, WHITE, .16); // Punkte wie im Comic
  for (let y = 0, j = 0; y < h + s * .1; y += s * .1, j++) for (let x = (j % 2) * s * .05; x < w + s * .1; x += s * .1) { g.beginPath(); g.arc(x, y, s * .02, 0, TAU); g.fill(); }
  cells(g, w, h, item, (i) => {
    const p = abs(sin(t * 2.4 + i * .6)), go = -.1 + .15 * p, sq = 1 - .16 * (1 - p) ** 3;
    g.translate(go, 0); g.scale(sq, 2 - sq); g.scale(.86, .86);
    const sx = .05 * cos(-r) - .05 * sin(-r), sy = .05 * sin(-r) + .05 * cos(-r); // Schatten immer nach unten rechts
    g.save(); g.translate(sx, sy); poly(g, ARROW); g.fillStyle = g.strokeStyle = INK; g.lineWidth = .1; g.stroke(); g.fill(); g.restore();
    poly(g, ARROW); g.strokeStyle = INK; g.lineWidth = .1; g.stroke(); g.fillStyle = b; g.fill();
    poly(g, [[-.38, -.11], [.06, -.11], [.06, -.27], [.13, -.21], [.13, -.05], [-.38, -.05]]); g.fillStyle = mix(b, WHITE, .55); g.fill();
    const blink = mod(t + i, 4.2) < .14 ? .15 : 1;
    for (const y of [-.085, .085]) {
      g.fillStyle = WHITE; g.strokeStyle = INK; g.lineWidth = .025; g.beginPath(); g.ellipse(.14, y, .075 * blink, .075, 0, 0, TAU); g.fill(); g.stroke();
      if (blink === 1) { g.fillStyle = INK; g.beginPath(); g.arc(.175, y, .036, 0, TAU); g.fill(); }
    }
  });
}

function strom(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  const tones = [b, mix(b, '#7a1cff', .7), mix(b, '#19d3ff', .7), mix(b, WHITE, .6)];
  cells(g, w, h, item, () => {
    g.scale(1.08, 1.12);
    poly(g, ARROW); g.strokeStyle = WHITE; g.lineWidth = .09; g.stroke();
    g.save(); g.clip();
    const k = t * 1.1, p = .17;
    for (let i = -2; i < 9; i++) {
      const x = -.62 + (i + mod(k, 1)) * p; g.fillStyle = tones[mod(i - floor(k), 4)];
      g.beginPath(); g.moveTo(x, -.5);
      for (let y = -.5; y <= .51; y += .1) g.lineTo(x + .055 * sin(y * 9 + t * 1.6), y);
      for (let y = .5; y >= -.51; y -= .1) g.lineTo(x + p + .02 + .055 * sin(y * 9 + t * 1.6), y);
      g.fill();
    }
    g.restore();
  });
}

function echo(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  const tones = [b, mix(b, WHITE, .8), mix(b, '#ff2f6e', .8), a];
  const s = min(w, h), nx = max(1, round(w / s)), ny = max(1, round(h / s)), k = t * .5;
  let n = 0;
  cells(g, w, h, item, () => {
    const i = n % nx, j = floor(n / nx); n++;
    // auf die eigene Zelle beschneiden, dafür kurz zurückdrehen
    g.rotate(-angle(item)); g.beginPath(); g.rect(-w / nx / s / 2, -h / ny / s / 2, w / nx / s, h / ny / s); g.clip(); g.rotate(angle(item));
    for (let q = 7; q >= 0; q--) {
      const z = (q + mod(k, 1)) * .42; if (z < .03) continue;
      g.save(); g.scale(z, z); poly(g, ARROW); g.fillStyle = tones[mod(q - floor(k) + i + j, 4)]; g.fill(); g.restore();
    }
  });
}

const GRID = 13;
function pixel(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  const tones = ['#fff04d', '#ffb02e', '#ff6a3d', b, b, '#ff6a3d', '#ffb02e'], e = 1 / GRID;
  const on = (x, y) => { const v = abs(y - 6); return (x >= 1 && x < 7 && v <= 2) || (x >= 6 && x <= 11 && v <= 11 - x); };
  cells(g, w, h, item, () => {
    const hop = (floor(t * 2) % 2) * e * .5;
    g.translate(-.5 + hop - e * .25, -.5);
    g.fillStyle = INK; for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x * e, y * e, e * 1.03, e * 1.03);
    for (let x = 0; x < GRID; x++) {
      const q = mod(x - t * 2.5, tones.length), i = floor(q);
      g.fillStyle = mix(tones[i], tones[(i + 1) % tones.length], q - i < .7 ? 0 : (q - i - .7) / .3);
      for (let y = 0; y < GRID; y++) if (on(x, y)) g.fillRect(x * e, y * e, e * 1.03, e * 1.03);
    }
    g.fillStyle = '#ffffff'; for (const [x, y] of [[1, 4], [2, 4], [7, 2], [8, 3]]) g.fillRect(x * e, y * e, e, e);
  });
}

function schwarm(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  const s = min(w, h);
  for (let i = 0; i < 4; i++) { g.fillStyle = mix(a, WHITE, .05 + .05 * (3 - i)); g.beginPath(); g.moveTo(0, 0); const y = h * (.8 - i * .22); g.lineTo(0, y); for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, y + sin(x / s * 5 + t * .6 + i) * s * .025); g.lineTo(w + 20, 0); g.fill(); }
  const fish = [];
  for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) {
    const X = x + (y % 2 ? .5 : 0), v = abs(y); // Reihen auf Lücke, ergeben die Pfeilform
    if ((X < 0 && v <= 1) || (X >= 0 && v <= 4.2 - X)) fish.push([X * .1 - .03, y * .1]);
  }
  // Fische einmal vorzeichnen: zwei Farben, vier Schwanzstellungen
  const px = Math.ceil(s * .17), key = px + b;
  if (st.key !== key) {
    st.key = key;
    st.fish = [b, '#ff7a2e'].map((col) => [-1, -.33, .33, 1].map((tail) => {
      const c = document.createElement('canvas'); c.width = c.height = px; const q = c.getContext('2d');
      q.translate(px / 2, px / 2); q.scale(px / 2.9, px / 2.9); q.lineJoin = 'round'; q.strokeStyle = INK; q.lineWidth = .32; q.fillStyle = col;
      q.beginPath(); q.moveTo(-.5, 0); q.lineTo(-1.15, -.5 + tail * .22); q.lineTo(-1.15, .5 + tail * .22); q.closePath(); q.stroke(); q.fill();
      q.beginPath(); q.ellipse(.15, 0, .85, .52, 0, 0, TAU); q.stroke(); q.fill();
      q.fillStyle = WHITE; q.beginPath(); q.arc(.55, -.13, .22, 0, TAU); q.fill(); q.fillStyle = INK; q.beginPath(); q.arc(.62, -.13, .11, 0, TAU); q.fill();
      return c;
    }));
  }
  cells(g, w, h, item, (c) => {
    fish.forEach(([x, y], i) => {
      const wob = t * 2 + i * 1.7 + c, set = st.fish[i % 6 === 2 ? 1 : 0];
      g.drawImage(set[round(1.5 + 1.5 * sin(t * 6 + i))], x - .085 + .012 * sin(wob * .7) + .03 * sin(t * 1.3 + c), y - .085 + .008 * sin(wob), .17, .17);
    });
  });
}

function turmpfeil(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  field(g, w, h, item, (L, B, s) => { // Fahrtstreifen
    const n = round(L * B / (s * s) * 12);
    for (let i = 0; i < n; i++) {
      const len = s * (.12 + .3 * hash(i, 1)), y = (hash(i, 2) - .5) * B, x = L / 2 + len - mod(hash(i, 3) * L + t * s * (.5 + .7 * hash(i, 4)), L + len * 2);
      g.strokeStyle = i % 3 ? mix(a, WHITE, .45) : b; g.lineWidth = s * .018; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
    }
  });
  cells(g, w, h, item, (i) => {
    g.translate(.02 * sin(t * 1.7 + i), .015 * sin(t * 2.3 + i)); g.rotate(PI / 2); g.scale(.6, .6); g.translate(0, .32);
    flame(g, t + i, 1, .02); kalkgrund(g, .012, { halo: .05 });
  });
}

function baustelle(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, b);
  field(g, w, h, item, (L, B, s, slanted) => {
    const lanes = slanted ? 1 : max(1, round(B / s)), H = B / lanes, p = s * .82, k = mod(t * .38, 1), r = s * .11;
    for (let l = 0; l < lanes; l++) {
      g.save(); g.translate(0, -B / 2 + (l + .5) * H);
      for (let i = -1; i < L / p + 1; i++) {
        g.save(); g.translate(-L / 2 + (i + k) * p + p / 2, 0); g.scale(s * .72, s * .72); poly(g, ARROW); g.fillStyle = a; g.fill(); g.restore();
      }
      for (const side of [-1, 1]) { // Absperrband läuft gegenläufig
        const y0 = side < 0 ? -H / 2 : H / 2 - r;
        g.fillStyle = b; g.fillRect(-L / 2, y0, L, r); g.fillStyle = a;
        for (let x = -L / 2 - r * 4 + mod(t * .18 * side, 1) * r * 2; x < L / 2 + r; x += r * 2) { poly(g, [[x, y0 + r], [x + r, y0], [x + r * 2, y0], [x + r, y0 + r]]); g.fill(); }
      }
      g.restore();
    }
  });
}

export default {
  pfeilwinkel: { name: 'Winkel', colors: ['#1b1464', '#ffc22e'], arrow: true, draw: winkel },
  pfeilreklame: { name: 'Leuchtreklame', colors: ['#2a0f4f', '#ff2a4d'], arrow: true, draw: reklame },
  pfeilhuepfer: { name: 'Hüpfer', colors: ['#19b8e6', '#ffd21f'], arrow: true, draw: huepfer },
  pfeilturm: { name: 'Kalkgrund', colors: ['#1a2a8f', '#ffd21f'], arrow: true, draw: turmpfeil },
  pfeilschwarm: { name: 'Fischschwarm', colors: ['#0a5fc4', '#ffd21f'], arrow: true, draw: schwarm },
  pfeilled: { name: 'LED-Lauf', colors: ['#1d0508', '#ff3b2f'], arrow: true, draw: led },
  pfeilstrom: { name: 'Strömung', colors: ['#12105a', '#ff3d9a'], arrow: true, draw: strom },
  pfeilecho: { name: 'Echo', colors: ['#2413a8', '#ffc22e'], arrow: true, draw: echo },
  pfeilpixel: { name: '8-Bit', colors: ['#2b3bd6', '#ff3d6e'], arrow: true, draw: pixel },
  pfeilbau: { name: 'Baustelle', colors: ['#111111', '#ffd000'], arrow: true, draw: baustelle },
};
