// Punkte immer in der Reihenfolge oben links, oben rechts, unten rechts, unten links.

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Homographie vom Rechteck w×h auf das Viereck pts: x' = (a x + b y + c) / (g x + h y + 1) */
export function homography(w, h, pts) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = pts;
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den;
  const k = (dx1 * sy - sx * dy1) / den;
  return {
    a: (x1 - x0 + g * x1) / w, b: (x3 - x0 + k * x3) / h, c: x0,
    d: (y1 - y0 + g * y1) / w, e: (y3 - y0 + k * y3) / h, f: y0,
    g: g / w, h: k / h,
  };
}

export function project(m, x, y) {
  const q = m.g * x + m.h * y + 1;
  return [(m.a * x + m.b * y + m.c) / q, (m.d * x + m.e * y + m.f) / q];
}

export const toCss = (m) =>
  `matrix3d(${[m.a, m.d, 0, m.g, m.b, m.e, 0, m.h, 0, 0, 1, 0, m.c, m.f, 0, 1].map((n) => +n.toFixed(9)).join(',')})`;

/** Nur konvexe Vierecke lassen sich sauber abbilden. */
export function isConvex(pts, minArea = 40) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [a, b, c] = [pts[i], pts[(i + 1) % 4], pts[(i + 2) % 4]];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cross) < minArea) return false;
    if (sign && Math.sign(cross) !== sign) return false;
    sign = Math.sign(cross);
  }
  return true;
}

/** Größe des flachen Rechtecks. aspect = Breite/Höhe der echten Fläche oder 0 für automatisch. */
export function baseSize(pts, aspect = 0) {
  const w = Math.max(8, (dist(pts[0], pts[1]) + dist(pts[3], pts[2])) / 2);
  const h = Math.max(8, (dist(pts[0], pts[3]) + dist(pts[1], pts[2])) / 2);
  return aspect ? [w, w / aspect] : [w, h];
}

/** Kachel-Rechtecke; gapX/gapY sind Anteile der Kachelbreite bzw. -höhe. */
export function tileRects(w, h, { cols, rows, gapX, gapY }) {
  const tw = w / (cols + (cols - 1) * gapX);
  const th = h / (rows + (rows - 1) * gapY);
  const out = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      out.push({ c, r, x: c * tw * (1 + gapX), y: r * th * (1 + gapY), w: tw, h: th });
  return out;
}

/** Welcher Inhalt der Playlist gehört in diese Kachel? */
export function itemIndex(surface, c, r, step) {
  const n = surface.items.length;
  if (!n) return -1;
  const offset = surface.spread === 'columns' ? c : surface.spread === 'checker' ? c + r : 0;
  return (surface.at + step + offset) % n;
}

/** Alle Inhalte einer Fläche: Playlist und einzeln belegte Kacheln. */
export const allItems = (s) => [...s.items, ...(s.pool || [])];

/** Inhalt einer Kachel. Eine eigene Belegung (s.cells) geht vor; 'off' lässt die Kachel dunkel. */
export function itemFor(s, c, r, step) {
  const own = s.spread === 'span' ? undefined : s.cells?.[c + ',' + r];
  if (own === 'off') return undefined;
  return (own && s.pool?.find((i) => i.id === own)) || s.items[itemIndex(s, c, r, step)];
}
