// Gemeinsames Werkzeug für alle Muster.
export const TAU = Math.PI * 2;
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, m) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * m)).join(',')})`; };
export const fill = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
/** Fester Zufallswert 0..1 zu zwei Zahlen, überall gleich (Wand und Fernsteuerung zeigen dasselbe). */
export const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const top = hash(xi, yi) * (1 - a) + hash(xi + 1, yi) * a;
  const bot = hash(xi, yi + 1) * (1 - a) + hash(xi + 1, yi + 1) * a;
  return top * (1 - b) + bot * b;
}
const images = new Map();
/** Lädt assets/ctfl/<name> einmal. Liefert das Bild oder null, solange es noch lädt. */
export function asset(name) {
  if (!images.has(name)) { const i = new Image(); i.src = new URL('../../assets/ctfl/' + name, import.meta.url).href; images.set(name, i); }
  const i = images.get(name);
  return i.complete && i.naturalWidth ? i : null;
}
