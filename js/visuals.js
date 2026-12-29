// Jedes Muster: draw(ctx, w, h, t, colors, state, item). state bleibt je Fläche und Inhalt erhalten.

import { rgb, fill, hash, noise } from './visuals/kit.js';
import kueste from './visuals/kueste.js';
import treff from './visuals/treff.js';
import labor from './visuals/labor.js';
import norden from './visuals/norden.js';

/** Rechnet pro Pixel in kleiner Auflösung und zieht das Ergebnis groß. */
function pixels(g, w, h, st, short, smooth, fn) {
  const k = short / Math.min(w, h);
  const pw = Math.min(400, Math.max(2, Math.round(w * k))), ph = Math.min(400, Math.max(2, Math.round(h * k)));
  if (!st.c || st.c.width !== pw || st.c.height !== ph) {
    st.c = document.createElement('canvas'); st.c.width = pw; st.c.height = ph;
    st.g = st.c.getContext('2d'); st.d = st.g.createImageData(pw, ph); st.d.data.fill(255);
  }
  const d = st.d.data;
  for (let y = 0, i = 0; y < ph; y++) for (let x = 0; x < pw; x++, i += 4) fn(x, y, d, i, pw, ph);
  st.g.putImageData(st.d, 0, 0);
  g.imageSmoothingEnabled = smooth;
  g.drawImage(st.c, 0, 0, w, h);
}

const BASIC = {
  rings: { name: 'Ringe', colors: ['#5d5470', '#fff0d2'], draw(g, w, h, t, [a, b]) {
    fill(g, w, h, a);
    const R = Math.min(w, h) * .46, gap = R / 3.5;
    g.strokeStyle = b; g.lineWidth = gap * .52;
    for (let r = ((t * .35) % 1) * gap; r < R; r += gap) {
      g.globalAlpha = Math.min(1, (R - r) / (gap * .6));
      g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke();
    }
    g.globalAlpha = 1;
  } },
  camo: { name: 'Wolken', colors: ['#6f82ff', '#ffffff'], draw(g, w, h, t, [a, b], st) {
    const A = rgb(a), B = rgb(b);
    pixels(g, w, h, st, 44, false, (x, y, d, i) => {
      const n = noise(x * .11 + t * .35, y * .11) * .65 + noise(x * .24 - t * .2, y * .24 + 9) * .35;
      const m = n > .56 ? 0 : n > .43 ? .5 : 1;
      for (let k = 0; k < 3; k++) d[i + k] = A[k] * (1 - m) + B[k] * m;
    });
  } },
  waves: { name: 'Wellen', colors: ['#000000', '#ffb75e'], draw(g, w, h, t, [a, b]) {
    fill(g, w, h, a);
    const lines = 16, step = h / (lines + 3);
    g.strokeStyle = b; g.fillStyle = a; g.lineWidth = Math.max(1.5, h / 190); g.lineJoin = 'round';
    for (let l = 0; l < lines; l++) {
      const y0 = step * (l + 3);
      g.beginPath(); g.moveTo(-9, y0);
      for (let i = 0; i <= 90; i++) {
        const u = i / 90, env = Math.exp(-(((u - .5) * 3.2) ** 2));
        g.lineTo(u * w, y0 - env * step * 3.4 * noise(u * 13 + l * 5.3, t * .7 + l * 2));
      }
      g.lineTo(w + 9, y0); g.lineTo(w + 9, y0 + step); g.lineTo(-9, y0 + step); g.closePath();
      g.fill(); g.stroke();
    }
  } },
  plasma: { name: 'Plasma', colors: ['#2b1a8a', '#ff7a59'], draw(g, w, h, t, [a, b], st) {
    const A = rgb(a), B = rgb(b);
    pixels(g, w, h, st, 60, true, (x, y, d, i, pw, ph) => {
      const u = x / ph * 6, v = y / ph * 6;
      const n = Math.sin(u + t) + Math.sin(v * 1.3 - t * .7) + Math.sin((u + v) * .8 + t * .5) + Math.sin(Math.hypot(u - 4, v - 3) * 1.7 - t * 1.2);
      const m = (Math.sin(n * 1.4) + 1) / 2;
      for (let k = 0; k < 3; k++) d[i + k] = A[k] * (1 - m) + B[k] * m;
    });
  } },
  stars: { name: 'Sterne', colors: ['#000000', '#dfe5ff'], draw(g, w, h, t, [a, b]) {
    fill(g, w, h, a); g.fillStyle = b;
    const R = Math.hypot(w, h) / 2;
    for (let i = 0; i < 260; i++) {
      const z = 1 - ((hash(i, 1) + t * .13) % 1), ang = hash(i, 2) * 6.283, r = (hash(i, 3) * .25 + .02) * R / z;
      if (r > R) continue;
      const s = Math.max(1, (1 - z) * h / 70);
      g.globalAlpha = Math.min(1, (1 - z) * 2);
      g.fillRect(w / 2 + Math.cos(ang) * r, h / 2 + Math.sin(ang) * r, s, s);
    }
    g.globalAlpha = 1;
  } },
  rain: { name: 'Code-Regen', colors: ['#000000', '#5dffa0'], draw(g, w, h, t, [a, b]) {
    fill(g, w, h, a);
    const s = Math.max(9, Math.min(w, h) / 13), cols = Math.ceil(w / s), rows = Math.ceil(h / s), abc = 'アイウエオカキクケコサシスセソ0123456789';
    g.font = `${s}px monospace`; g.textBaseline = 'top'; g.fillStyle = b;
    for (let c = 0; c < cols; c++) {
      const len = 6 + hash(c, 4) * rows, head = (t * (4 + hash(c, 5) * 9) + hash(c, 6) * 90) % (rows + len);
      for (let k = 0; k < len; k++) {
        const r = Math.floor(head) - k;
        if (r < 0 || r >= rows) continue;
        g.globalAlpha = 1 - k / len;
        g.fillText(abc[Math.floor(hash(c + r * 31, Math.floor(t * 2 + hash(c, r) * 5)) * abc.length)], c * s, r * s);
      }
    }
    g.globalAlpha = 1;
  } },
  life: { name: 'Game of Life', colors: ['#17122b', '#ff9ad5'], draw(g, w, h, t, [a, b], st) {
    const s = Math.min(w, h) / 24, W = Math.ceil(w / s), H = Math.ceil(h / s);
    if (st.W !== W || st.H !== H || st.gen > 260) Object.assign(st, { W, H, gen: 0, last: t, cells: Uint8Array.from({ length: W * H }, () => Math.random() < .3) });
    if (t - st.last > .13) {
      const n = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let k = 0;
        for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if (dx || dy) k += st.cells[((y + dy + H) % H) * W + (x + dx + W) % W];
        n[y * W + x] = k === 3 || (k === 2 && st.cells[y * W + x]) ? 1 : 0;
      }
      st.cells = n; st.gen++; st.last = t;
    }
    fill(g, w, h, a); g.fillStyle = b;
    st.cells.forEach((v, i) => v && g.fillRect((i % W) * s, Math.floor(i / W) * s, s * .86, s * .86));
  } },
  stripes: { name: 'Streifen', colors: ['#ffb75e', '#3a2a6b'], draw(g, w, h, t, [a, b]) {
    fill(g, w, h, a); g.fillStyle = b;
    const s = Math.min(w, h) / 3;
    for (let x = -h - 2 * s + ((t * .3) % 1) * 2 * s; x < w; x += 2 * s) {
      g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.lineTo(x + h + s, 0); g.lineTo(x + s, h); g.fill();
    }
  } },
  sun: { name: 'Sonne', colors: ['#1c1a6e', '#ff8a5c'], draw(g, w, h, t, [a, b]) {
    fill(g, w, h, a);
    const R = Math.min(w, h) * .32, cy = h * .46, hy = h * .66;
    g.fillStyle = b; g.beginPath(); g.arc(w / 2, cy, R, 0, 7); g.fill();
    g.fillStyle = a;
    for (let i = 0; i < 6; i++) { const u = (i + (t * .25) % 1) / 6; g.fillRect(0, cy + u * R, w, u * R * .13); }
    g.fillRect(0, hy, w, h - hy);
    g.strokeStyle = b; g.lineWidth = Math.max(1, h / 220); g.beginPath();
    for (let i = 0; i < 9; i++) { const y = hy + (h - hy) * ((i + (t * .6) % 1) / 9) ** 2; g.moveTo(0, y); g.lineTo(w, y); }
    for (let i = -14; i <= 14; i++) { g.moveTo(w / 2 + i * h * .045, hy); g.lineTo(w / 2 + i * h * .3, h); }
    g.stroke();
  } },
  solid: { name: 'Farbe', colors: ['#000000', '#000000'], single: true, draw(g, w, h, t, [a]) { fill(g, w, h, a); } },
};

export const GROUPS = [['Flensburg und Küste', { ...treff, ...kueste, ...norden, ...labor }], ['Muster', BASIC]];
export const VISUALS = Object.assign({}, ...GROUPS.map(([, v]) => v));

export const TEXT = { name: 'Laufschrift', colors: ['#000000', '#ffb75e'], draw(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  const text = (item.src || ' ') + '     ';
  g.font = `700 ${h * .72}px "DIN Alternate", "Avenir Next", system-ui, sans-serif`;
  g.textBaseline = 'middle'; g.fillStyle = b;
  const len = Math.max(20, g.measureText(text).width);
  for (let x = -((t * h * (item.speed ?? .8)) % len); x < w; x += len) g.fillText(text, x, h * .53);
} };

export const visualFor = (item) => (item.type === 'text' ? TEXT : VISUALS[item.src] || VISUALS.solid);

/** Ein Fehler in einem Muster darf nie die ganze Show anhalten. */
export function paint(v, g, w, h, t, colors, st, item) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  try { v.draw(g, w, h, t, colors, st, item); }
  catch (e) { if (!st.failed) { st.failed = true; console.error(v.name, e); } }
}
