// Leuchtturm Kalkgrund in der Flensburger Förde, Vorbild der Rakete im Vereinslogo.
// Turmfuß bei (0, 0), Dach bei y = -1, Breite wie am Original etwa 1 : 4,7.
const INK = '#0b0d1c', RED = '#e0202a', WHITE = '#ffffff', PLATE = '#4a4650';

function shape(g, color, l, path) {
  g.beginPath(); path(); g.closePath(); g.fillStyle = color;
  if (l) { g.strokeStyle = INK; g.lineWidth = l * 2; g.stroke(); }
  g.fill();
}
const box = (g, x, y, w, h) => g.rect(x - w / 2, y - h, w, h);

/** l = Konturbreite, lamp = Farbe der Laterne, halo = weißer Rand für dunklen Grund, base = Betonfundament */
export function kalkgrund(g, l, { lamp = '#ffe03a', halo = 0, base = false } = {}) {
  g.save(); g.lineJoin = 'round';
  if (halo) {
    g.beginPath(); box(g, 0, 0, .23, .93); box(g, 0, -.17, .34, .05); box(g, 0, -.71, .33, .2); g.rect(-.13, -1, .26, .1);
    g.strokeStyle = WHITE; g.lineWidth = halo * 2; g.stroke();
  }
  if (base) shape(g, '#8a8578', l, () => { g.moveTo(-.15, 0); g.lineTo(.15, 0); g.lineTo(.155, .2); g.lineTo(-.155, .2); });
  shape(g, INK, 0, () => { box(g, -.02, -1, .016, .06); box(g, .06, -1, .012, .035); });
  shape(g, WHITE, l, () => box(g, 0, 0, .225, .17));
  shape(g, RED, l, () => box(g, 0, -.17, .215, .28));
  shape(g, WHITE, l, () => box(g, 0, -.45, .215, .26));
  shape(g, RED, l, () => box(g, 0, -.71, .215, .205));
  shape(g, lamp, l, () => { g.moveTo(-.1, -.915); g.lineTo(.1, -.915); g.lineTo(.122, -.98); g.lineTo(-.122, -.98); });
  g.strokeStyle = INK; g.lineWidth = Math.max(.008, l * .7);
  g.beginPath(); for (const x of [-.055, 0, .055]) { g.moveTo(x - .03, -.918); g.lineTo(x, -.978); g.lineTo(x + .03, -.918); } g.stroke();
  shape(g, RED, l, () => { g.moveTo(-.135, -.978); g.lineTo(.135, -.978); g.lineTo(.1, -1.005); g.lineTo(-.1, -1.005); });
  // drei Galerien mit Geländer
  for (const y of [-.17, -.71, -.852]) {
    shape(g, y === -.17 ? WHITE : PLATE, l, () => box(g, 0, y, .325, .018));
    g.strokeStyle = RED; g.lineWidth = .012; g.beginPath();
    for (const s of [-1, 1]) { g.moveTo(s * .115, y - .058); g.lineTo(s * .156, y - .058); g.lineTo(s * .156, y - .018); g.moveTo(s * .134, y - .058); g.lineTo(s * .134, y - .018); }
    g.stroke();
  }
  shape(g, INK, 0, () => { for (const y of [-.22, -.355, -.5, -.63]) box(g, 0, y, .032, .045); });
  shape(g, INK, 0, () => { g.moveTo(-.115, -.01); g.lineTo(-.095, -.01); g.lineTo(-.005, -.155); g.lineTo(-.03, -.155); }); // Außentreppe
  g.restore();
}

/** Feuerstrahl als Tropfen wie im Logo, hängt am Turmfuß; p = Schub 0..1 */
export function flame(g, t, p, l = 0) {
  if (p <= 0) return;
  const f = 1 + .12 * Math.sin(t * 5) + .05 * Math.sin(t * 8.3);
  for (const [c, w, len] of [['#ff6a14', 1, .62], ['#ffcf2e', .66, .43], ['#ffffff', .34, .24]]) {
    const L = len * p * f, W = .15 * w * (.6 + .4 * p);
    shape(g, c, c === '#ff6a14' ? l : 0, () => { g.moveTo(-.1 * w, .005); g.bezierCurveTo(-W * 1.5, L * .3, -W * .8, L * .62, 0, L); g.bezierCurveTo(W * .8, L * .62, W * 1.5, L * .3, .1 * w, .005); });
  }
}
