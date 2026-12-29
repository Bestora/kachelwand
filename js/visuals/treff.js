// Motive aus den Logos des Chaostreffs Flensburg: Schriftzug, sechseckige Erde, Lötschirm.
import { TAU, rgb, mix, fill, hash, noise } from './kit.js';

const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
function layer(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

/* ---------- Schriftzug ---------- */
// Originalpfade aus ctfl-logo.svg (viewBox -176 170 488.1 255.3): Pfad, Mitte x/y
const ROWS = [[
  ['M-31.6,218.3l25.4-23.2h34.1v20.6H-8.9v20.5h36.8v20.7h-59.5V218.3z', -2, 226],
  ['M73,195.1h29.3v61.8H79.5v-41.1H57v41.1H34.3v-82.3H57v34.9L73,195.1z', 68, 216],
  ['M138,256.9h-29.5v-38.6l25.5-23.2h42.4v61.8h-22.7v-14.3L138,256.9z M153.9,215.8h-22.5v20.5h22.5V215.8z', 142, 226],
  ['M250.8,256.9H208l-25.2-23.1v-38.7h42.4l25.6,23.1V256.9z M205.7,236.3h22.5v-20.5h-22.5V236.3z', 217, 226],
  ['M280,226.1h27.7v28.1l-25.5,23.2h-17v-20.5H285v-10.3h-27.7v-28.4l25.4-23.1h25v20.6H280V226.1z', 282, 236],
], [
  ['M-86.8,273.4l9-8.2h13.5v20.6h-22.5v38.7h-22.7V260l25.5-23.2h19.7v20.6h-22.5V273.4z', -87, 281],
  ['M-37.1,242.2v82.3h-22.7v-82.3H-37.1z', -48, 283],
  ['M36,303.9v20.6h-52.3L-32,310.2v-24.4l25.4-23.1h42.5v26.7l-15.4,14.5H36z M13.2,283.4H-9.2v20.5h22.5V283.4z', 2, 294],
  ['M42.2,262.8H65v14.4l15.8-14.4h29.4v61.8H87.4v-41.1H64.9v41.1H42.2L42.2,262.8L42.2,262.8z', 76, 294],
  ['M139.4,293.7H167v28.1L141.5,345h-17v-20.5h19.8v-10.3h-27.7v-28.4l25.4-23.1h25v20.6h-27.7L139.4,293.7L139.4,293.7z', 142, 304],
], [
  ['M-133.4,330.4h29.4v38.7l-25.2,23.1h-42.8v-82.3h22.8v35L-133.4,330.4z M-149.2,351.1v20.5h22.5v-20.5H-149.2z', -138, 351],
  ['M-29.8,392.2h-22.7v-14.4l-15.8,14.4h-29.4v-61.8h22.7v41.1h22.5v-41.1h22.7L-29.8,392.2L-29.8,392.2z', -64, 361],
  ['M51.6,406.2l-16.2,14.4l-36.2-40.7v12.3h-22.6v-38.6L2,330.4h42.5v37.2l-16,14.3L51.6,406.2z M21.9,351.1H-0.6v20.5h22.5V351.1z', 14, 375],
  ['M80.5,392.2H51v-38.6l25.4-23.2h42.5v67.3l-22.4,20.4l-22.9,0.2v-20.4l22.5-0.2v-19.9L80.5,392.2z M96.1,351.1H73.6v20.5h22.5V351.1z', 85, 374],
]].map((row) => row.map(([d, x, y]) => ({ p: new Path2D(d), x, y })));

// Ein Gezeitenlauf dauert 24 s: 15,5 s Ebbe (Schriftzug steht), dann hebt die Flut die Buchstaben ab.
function adrift(q, r) {
  const out = smooth((q - 15.5 - r * 1.2) / 2.2), x = clamp((q - 20 - r * 1.3) / 2.6) - 1;
  return out * (1 - (1 + 2.2 * x * x * x + 1.2 * x * x)); // Rückweg mit kleinem Überschwinger
}

function bottle(g, x, y, s, turn) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s);
  g.fillStyle = '#ff9a24';
  g.beginPath(); g.moveTo(-.2, .5); g.lineTo(-.2, -.08); g.quadraticCurveTo(-.08, -.2, -.08, -.42); g.lineTo(.08, -.42); g.quadraticCurveTo(.08, -.2, .2, -.08); g.lineTo(.2, .5); g.closePath(); g.fill();
  g.fillStyle = '#fff4d6'; g.fillRect(-.2, 0, .4, .26); g.fillRect(-.12, -.56, .24, .12);
  g.restore();
}

function ctfl(g, w, h, t, [a, b]) {
  const q = (t + 22.5) % 24, m = Math.min(w, h);
  const s = Math.min(w * .92 / 488, h * .76 / 255), cx = w / 2, cy = Math.max(h * .43, 255 * s / 2 + h * .06);
  const base = cy + 127 * s + h * .05, tide = smooth((q - 14.3) / 3.6) * (1 - smooth((q - 20.6) / 3));
  const sea = ['#22b8ff', '#22b8ff', '#5fdcff'].map((c, k) => mix(a, c, [.32, .6, .85][k]));
  const len = Math.max(m * 1.1, w / 5);
  const level = (k, x) => {
    const low = base + (h - base) * k * .33, high = h * (.34 + k * .24);
    return low + (high - low) * tide + Math.sin(x / len * TAU + t * (.55 + k * .12) + k * 2.1) * m * (.018 + .022 * tide);
  };
  fill(g, w, h, a);
  // Der Mond zieht das Wasser hoch
  g.fillStyle = mix(a, b, .2); g.beginPath(); g.arc(w * .5 + s * 180, cy + s * (62 - 110 * tide), s * 92, 0, TAU); g.fill();

  const spots = ROWS.map((row, r) => row.map((c, j) => {
    const d = adrift(q, hash(r, j + 3)), wob = Math.sin(t * .8 - c.x * .012);
    const fx = w * ((j + .5) / row.length + .035 * Math.sin(t * .35 + r * 2 + j)), fy = level(r, fx) - 27 * s;
    const slope = (level(r, fx + 4) - level(r, fx - 4)) / 8;
    return { c, x: cx + (c.x - 68) * s * (1 - d) + (fx - cx) * d, y: (cy + (c.y - 297.6) * s + wob * s * 2.5) * (1 - d) + fy * d,
      turn: d * (Math.atan(slope) * 1.3 + (hash(j, r) - .5) * .5 + .12 * Math.sin(t * .9 + j * 1.7)) };
  }));
  const letters = (r, dx, color) => {
    g.fillStyle = color;
    for (const o of spots[r]) {
      g.save(); g.translate(o.x + dx, o.y); if (o.turn) g.rotate(o.turn); g.scale(s, s); g.translate(-o.c.x, -o.c.y); g.fill(o.c.p); g.restore();
    }
  };
  const bx = ((t * .018 + .3) % 1.3 - .15) * w;
  // Zweimal je Ebbe rutschen waagerechte Streifen kurz gegeneinander
  const gl = [6, 11.2].reduce((v, at) => v + (q > at && q < at + .9 ? Math.sin((q - at) / .9 * Math.PI) : 0), 0);
  if (gl) {
    const top = cy - 132 * s, sh = 264 * s / 6, seed = Math.floor(t / 8);
    for (let k = 0; k < 6; k++) {
      const dx = (hash(k, seed) - .5) * 52 * s * smooth(gl);
      g.save(); g.beginPath(); g.rect(0, top + k * sh, w, sh + .5); g.clip();
      for (let r = 0; r < 3; r++) letters(r, dx * 1.7, '#ff5a6a');
      for (let r = 0; r < 3; r++) letters(r, dx, b);
      g.restore();
    }
  }
  for (let r = 0; r < 3; r++) {
    if (!gl) letters(r, 0, b);
    if (r === 2) bottle(g, bx, level(2, bx) - m * .05, m * .21, .5 + .18 * Math.sin(t * .8));
    g.fillStyle = sea[r]; g.beginPath(); g.moveTo(0, h);
    for (let x = 0, st = Math.max(3, w / 90); x < w + st; x += st) g.lineTo(x, level(r, x));
    g.lineTo(w, h); g.fill();
  }
}

/* ---------- Sechseck-Erde ---------- */
const LAND = [
  [-168, 66, -156, 71, -125, 70, -95, 72, -82, 68, -92, 60, -80, 53, -76, 62, -64, 60, -56, 52, -66, 44, -75, 38, -81, 30, -80, 25, -83, 30, -90, 30, -97, 26, -97, 20, -88, 21, -84, 14, -78, 8, -85, 9, -95, 15, -105, 20, -112, 28, -118, 34, -124, 40, -124, 48, -135, 58, -150, 60, -165, 55],
  [-78, 8, -62, 11, -50, 1, -35, -6, -39, -17, -48, -27, -58, -36, -65, -43, -68, -54, -74, -52, -71, -30, -70, -18, -81, -5],
  [-17, 15, -16, 24, -6, 35, 10, 37, 20, 32, 33, 31, 43, 12, 51, 12, 40, -4, 40, -16, 33, -26, 26, -34, 18, -34, 12, -17, 9, -1, 9, 4, -7, 5],
  [-9, 37, -9, 43, -1, 44, -2, 48, 8, 54, 10, 57, 11, 54, 20, 55, 23, 59, 30, 60, 22, 61, 22, 65, 17, 62, 16, 56, 11, 59, 5, 60, 12, 67, 25, 71, 42, 67, 60, 69, 75, 73, 105, 78, 140, 73, 180, 69, 178, 63, 162, 58, 156, 52, 155, 60, 140, 58, 140, 50, 130, 43, 128, 36, 121, 39, 122, 31, 118, 24, 108, 20, 108, 11, 104, 9, 101, 13, 103, 2, 98, 9, 97, 17, 90, 22, 80, 15, 77, 8, 73, 18, 67, 25, 57, 26, 50, 30, 58, 22, 52, 16, 43, 13, 35, 29, 36, 36, 27, 37, 23, 37, 19, 41, 13, 45, 18, 40, 15, 38, 9, 44, 3, 42, -2, 37],
  [114, -22, 122, -17, 131, -12, 137, -17, 142, -11, 146, -19, 153, -26, 150, -37, 141, -38, 131, -32, 116, -35],
  [-6, 50, 2, 51, -2, 56, -5, 59, -7, 55], [44, -16, 50, -16, 47, -25, 44, -24], [131, 33, 140, 35, 142, 43, 137, 37],
  [95, 5, 106, -6, 115, -9, 104, 0], [109, 1, 117, 6, 118, -3, 111, -3], [131, -1, 141, -3, 150, -10, 139, -8], [167, -46, 173, -41, 178, -38, 174, -35, 172, -43],
];
const ICE = [[-55, 60, -42, 60, -22, 70, -18, 80, -35, 83, -60, 82, -70, 77, -54, 70]];
function inside(pts, x, y) {
  let r = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) if ((pts[i + 1] > y) !== (pts[j + 1] > y) && x < (pts[j] - pts[i]) * (y - pts[i + 1]) / (pts[j + 1] - pts[i + 1]) + pts[i]) r = !r;
  return r;
}
const GW = 120, GH = 60;
let world; // je 3°-Feld: Landanteil und Eisanteil, etwas geglättet
function buildWorld() {
  const grid = (polys) => {
    const hit = new Float32Array(GW * GH), out = new Float32Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) hit[y * GW + x] = polys.some((p) => inside(p, x * 3 - 178.5, 88.5 - y * 3)) ? 1 : 0;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let s = 0;
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) s += hit[Math.max(0, Math.min(GH - 1, y + v)) * GW + (x + u + GW) % GW];
      out[y * GW + x] = s / 9;
    }
    return out;
  };
  world = { land: grid(LAND), ice: grid(ICE) };
}
function sample(f, lon, lat) {
  const x = (((lon + 178.5) / 3) % GW + GW) % GW, y = Math.max(0, Math.min(GH - 1.01, (88.5 - lat) / 3)), xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, x2 = (xi + 1) % GW, r = yi * GW, r2 = r + GW;
  return (f[r + xi % GW] * (1 - u) + f[r + x2] * u) * (1 - v) + (f[r2 + xi % GW] * (1 - u) + f[r2 + x2] * u) * v;
}
const S3 = Math.sqrt(3), TILT = .36;
/** Dreiecksraster eines Sechsecks mit Ecken links und rechts, Radius 1, n Dreiecke je Kante. */
function hexRaster(n) {
  const out = [], P = (i, j) => [(i + j / 2) / n, j * S3 / 2 / n];
  for (let j = -n; j < n; j++) for (let i = -2 * n; i <= 2 * n; i++) for (let up = 0; up < 2; up++) {
    const pts = up ? [P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)] : [P(i, j), P(i + 1, j), P(i, j + 1)];
    const x = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, y = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    const rim = Math.max(Math.abs(y), Math.abs(y / 2 + x * S3 / 2), Math.abs(y / 2 - x * S3 / 2)) / (S3 / 2);
    if (rim > 1) continue;
    // Punkt auf der Kugel: der Rand des Sechsecks ist der Rand der sichtbaren Halbkugel
    const k = rim * .97 / Math.hypot(x, y), X = x * k, Y = -y * k, Z = Math.sqrt(Math.max(0, 1 - X * X - Y * Y));
    const face = Math.floor(((Math.atan2(y, x) / TAU + 1) % 1) * 3); // drei Flächen wie beim Würfel im alten Logo
    out.push({ pts, lat: Math.asin(Y * Math.cos(TILT) + Z * Math.sin(TILT)) * 360 / TAU, lon: Math.atan2(X, Z * Math.cos(TILT) - Y * Math.sin(TILT)) * 360 / TAU,
      tone: [.84, 1, 1.14][face] * (.94 + .12 * hash(i, j * 2 + up)), r: hash(j + 40, i * 2 + up) });
  }
  return out;
}
const tri = (g, p, x, y, R) => { g.beginPath(); g.moveTo(x + p[0][0] * R, y + p[0][1] * R); g.lineTo(x + p[1][0] * R, y + p[1][1] * R); g.lineTo(x + p[2][0] * R, y + p[2][1] * R); g.closePath(); };

/** Vereinslogo: ein Leuchtturm hebt als Rakete ab. Laterne und Antennen zeigen nach +x (Flugrichtung), Länge 1. */
function rocket(g, x, y, s, turn, t) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  const ink = '#12142e', f = .06 * Math.sin(t * 5);
  // Feuerstrahl als Tropfen wie im Logo
  const drop = (k, len) => { g.beginPath(); g.moveTo(-.13, -.075 * k); g.bezierCurveTo(-.22, -.125 * k, -.34, -.07 * k, -.13 - len, 0); g.bezierCurveTo(-.34, .07 * k, -.22, .125 * k, -.13, .075 * k); g.closePath(); };
  drop(1.25, .5 + f); g.fillStyle = '#ff7a1c'; g.strokeStyle = '#fff'; g.lineWidth = .07; g.stroke(); g.fill();
  drop(.85, .36 + f * .7); g.fillStyle = '#ffd83a'; g.fill();
  drop(.45, .2 + f * .4); g.fillStyle = '#fff'; g.fill();
  // Turm: unten breiter, oben die Laterne mit Galerie
  const tower = [[-.15, -.085], [.29, -.06], [.29, -.1], [.45, -.095], [.48, -.06], [.48, .06], [.45, .095], [.29, .1], [.29, .06], [-.15, .085]];
  const masts = () => { g.beginPath(); g.moveTo(.47, -.045); g.lineTo(.56, -.055); g.moveTo(.47, .03); g.lineTo(.6, .035); };
  masts(); g.strokeStyle = '#fff'; g.lineWidth = .075; g.stroke();
  poly(g, tower); g.stroke(); g.fillStyle = '#fff'; g.fill();
  masts(); g.strokeStyle = ink; g.lineWidth = .024; g.stroke();
  g.fillStyle = ink;
  poly(g, [[-.15, -.085], [-.07, -.08], [-.07, .08], [-.15, .085]]); g.fill();
  poly(g, [[.01, -.076], [.16, -.068], [.16, .068], [.01, .076]]); g.fill();
  g.fillRect(.01, -.1, .045, .2);
  poly(g, [[.29, -.1], [.45, -.095], [.48, -.06], [.48, .06], [.45, .095], [.29, .1]]); g.fill();
  g.fillStyle = '#ffe14a'; g.fillRect(.345, -.062, .06, .124); // Laterne leuchtet
  g.restore();
}

function hexwelt(g, w, h, t, [a, b], st) {
  if (!world) buildWorld();
  const R = Math.min(w * .42, h * .5), cx = w / 2, cy = h / 2, n = R < 45 ? 6 : R < 160 ? 9 : 11;
  if (st.n !== n) { st.n = n; st.raster = hexRaster(n); st.small = hexRaster(3); }
  fill(g, w, h, a);
  // Sterne sind kleine weiße Dreiecke wie im alten Logo
  const stars = Math.round(6 + w * h / (R * R) * 3);
  g.fillStyle = mix(a, '#ffffff', .75);
  for (let i = 0; i < stars; i++) {
    const s = R * (.025 + .03 * hash(i, 5)) * (.8 + .2 * Math.sin(t * .8 + i)), x = hash(i, 1) * w, y = hash(i, 2) * h, d = i % 2 ? 1 : -1;
    poly(g, [[x - s, y - s * d], [x + s, y - s * d], [x, y + s * .8 * d]]); g.fill();
  }
  // Breite Wände: weitere kleine Sechseckwelten
  for (let k = 1; cx - k * R * 2.75 > -R * .3; k++) for (const side of [-1, 1]) {
    const id = k * 2 + (side > 0), r = R * (.24 + .2 * hash(id, 9)), x = cx + side * (k * 2.75 - .15) * R, y = cy + (hash(id, 4) - .5) * R * .9 + Math.sin(t * .25 + id) * R * .05;
    const c = rgb(['#ff5d73', '#ffc23d', '#b9c6ff', '#ff8a3c'][id % 4]);
    for (const o of st.small) {
      const v = o.tone * (.72 + .36 * noise(o.r * 9 + t * .15, id));
      g.fillStyle = g.strokeStyle = `rgb(${c.map((q) => Math.min(255, Math.round(q * v))).join()})`; g.lineWidth = .6; tri(g, o.pts, x, y, r); g.fill(); g.stroke();
    }
  }

  const wide = Math.min(w * .44, R * 1.75), tall = Math.min(h * .36, R * .5), T = 14.4, tilt = -.32 * clamp(h / w);
  const orbit = (time) => {
    const p = time / T * TAU, x = Math.cos(p) * wide, y = Math.sin(p) * tall;
    return { x: cx + x * Math.cos(tilt) - y * Math.sin(tilt), y: cy + x * Math.sin(tilt) + y * Math.cos(tilt), z: Math.sin(p) };
  };
  const fly = (front) => {
    // Abgasspur aus Dreiecken
    for (let i = 9; i > 0; i--) {
      const o = orbit(t - .28 - i * .17); if ((o.z > 0) !== front) continue;
      const s = R * .055 * (1 - i / 11) * (1 + .3 * o.z); g.fillStyle = i % 2 ? '#ffc23d' : '#ff7a1c';
      const e = i % 2 ? 1 : -1; poly(g, [[o.x - s, o.y - s * e], [o.x + s, o.y - s * e], [o.x, o.y + s * e]]); g.fill();
    }
    const o = orbit(t), v = orbit(t + .05);
    if ((o.z > 0) === front) rocket(g, o.x, o.y, R * .62 * (1 + .25 * o.z), Math.atan2(v.y - o.y, v.x - o.x), t);
  };
  fly(false);
  // Eine Umdrehung in 48 s, über Europa langsam, über dem Pazifik schnell.
  // Jedes Dreieck blendet weich zwischen Meer, Land und Eis; neu gemalt wird nur, was die Farbe wechselt.
  const spin = 10 - t / 48 * 360 + 40 * Math.sin(t / 48 * TAU), green = rgb(b), sea = [22, 150, 232];
  if (st.R !== R || st.b !== b || st.of !== st.raster) {
    st.R = R; st.b = b; st.of = st.raster; st.globe = layer(R * 2 + 4, R * S3 + 4); st.raster.forEach((o) => { o.c = -1; });
  }
  const gg = st.globe.getContext('2d'), mx = R + 2, my = R * S3 / 2 + 2;
  gg.lineWidth = .7;
  st.turn = ((st.turn || 0) + 1) % 40; // reihum auffrischen, sonst bleiben an den Kanten Farbreste stehen
  for (const [i, o] of st.raster.entries()) {
    const lon = o.lon + spin % 360, land = smooth((sample(world.land, lon, o.lat) - .3) / .3);
    const ice = Math.max(smooth((sample(world.ice, lon, o.lat) - .3) / .3), smooth((Math.abs(o.lat + 2) + o.r * 8 - 76) / 5));
    const tone = o.tone * (1 - (o.r > .62 ? .24 : 0) * (.4 + .6 * land));
    const c = [0, 1, 2].map((i) => { const v = (sea[i] + (green[i] - sea[i]) * land) * tone; return Math.min(63, Math.round((v + (250 - v) * ice) / 4)) * 4; }), id = c[0] * 65536 + c[1] * 256 + c[2];
    if (o.c === id && i % 40 !== st.turn) continue;
    o.c = id; gg.fillStyle = gg.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`; tri(gg, o.pts, mx, my, R); gg.fill(); gg.stroke();
  }
  g.drawImage(st.globe, cx - mx, cy - my);
  // Flensburg (54,8° N, 9,4° O) leuchtet rot
  const la = 54.8 * TAU / 360, lo = (9.4 - spin) * TAU / 360, X = Math.cos(la) * Math.sin(lo), Y0 = Math.sin(la), Z0 = Math.cos(la) * Math.cos(lo);
  const Y = Y0 * Math.cos(TILT) - Z0 * Math.sin(TILT), Z = Y0 * Math.sin(TILT) + Z0 * Math.cos(TILT), see = smooth((Z - .1) / .25);
  if (see > 0) {
    const l = Math.hypot(X, Y) || 1, rim = Math.max(Math.abs(Y), Math.abs(Y / 2 + X * S3 / 2), Math.abs(Y / 2 - X * S3 / 2)) / (S3 / 2);
    const k = l / rim, x = cx + X * k * R, y = cy - Y * k * R, s = R * .1 * see;
    const pin = (q) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x - q * .8, y - q * 1.6); g.lineTo(x + q * .8, y - q * 1.6); g.closePath(); };
    g.lineJoin = 'round'; pin(s * (1.15 + .15 * Math.sin(t * 2.4))); g.strokeStyle = '#fff'; g.lineWidth = s * .5; g.stroke(); g.fillStyle = '#ff2f45'; g.fill();
  }
  fly(true);
}

/* ---------- Lötschirm ---------- */
const INK = '#1d1c1a', SAND = '#fbe749', GRAIN = '#cfac2c';
// Farbflächen aus loetschirm.svg; die Kontur (8 Einheiten) entsteht durch einen Strich dahinter. 'b' = Hauptfarbe
const SCREEN = [
  ['#cccccc', 'M257.75,702.66l-25.32-5.3-3.34-.71L275,477.49l16,3.34,16,3.37-46,219.16-3.34-.68Z'],
  ['#ebebeb', 'M252.1,709.8l-2.58,12.28a3.51,3.51,0,0,1-.19.6l-5.76,12.66a104.52,104.52,0,0,0-11.22-.89l-.22-15.35a2.56,2.56,0,0,1,.05-.63l2.59-12.28Z'],
  ['#ebebeb', 'M318.45,443.44 321.69,444.12 326.03,445.02 319.02,478.38 312.69,477.05 311.44,476.78ZM296.69,473.68 303.7,440.35 310.46,441.76 303.48,475.12ZM288.94,437.25 295.71,438.66 288.73,472.03 281.94,470.61ZM280.96,435.56 273.97,468.93 266.39,467.35 273.38,433.99Z'],
  ['#ffd94c', 'M317.77,334.51A4.12,4.12,0,0,0,321,338a4,4,0,0,0,4.32-1.87c10.57-17.28,31-33.5,53.66-40.35l-3.5,32.69a12.72,12.72,0,0,0,.41,6.06L382,354a17,17,0,0,1,.82,5.25,17.33,17.33,0,0,1-.19,2.58l-.14,1.11L254.68,336.17l.3-1.06a17.74,17.74,0,0,1,3.72-6.93l13.43-15.43a12.6,12.6,0,0,0,2.74-5.16l10-31.58a95.41,95.41,0,0,1,15.05,16.36C309.54,305.52,315.9,320.74,317.77,334.51Z'],
  ['#cccccc', 'M381.25,371.03 379.21,385.02 248.76,357.69 252.51,344.05Z'],
  ['#0f9bdb', 'M379.18,393.34a1.76,1.76,0,0,1,1.36,2.09l-10.22,48.75a1.75,1.75,0,0,1-2.09,1.35l-133.71-28a1.76,1.76,0,0,1-1.11-.76,1.71,1.71,0,0,1-.25-1.33l10.22-48.75a1.59,1.59,0,0,1,.76-1.11,1.54,1.54,0,0,1,1-.3,2.84,2.84,0,0,1,.38.05l49.45,10.36Z'],
  ['#ffffff', 'M395,34.89c82.52,19.43,152.49,62.74,197.86,122.66,46.19,61,64,133.68,52,211.17-10.63-24-35.9-42.58-68.75-49.48a91.94,91.94,0,0,0-18.83-1.93,95.19,95.19,0,0,0-25.59,3.51,90.62,90.62,0,0,0-41.2,24c.74-5.62,1.34-11.27,1.74-16.95.47-6,.74-12,.82-18C494.41,225.39,461.56,133.15,395,34.89Z'],
  ['b', 'M329.43,317.48,387.85,38.83c65.86,97.06,98.39,187.92,97.11,270.9-.11,5.9-.35,11.74-.79,17.55q-.53,6.64-1.3,13.21C471.78,313.75,446,292,415.7,285.63a73.43,73.43,0,0,0-26-.54C366.68,288.51,344.51,301.55,329.43,317.48Z'],
  ['#ffffff', 'M170.59,276.15c23.28-89,93.63-169.36,209.32-239.19L321.47,315.82a111.7,111.7,0,0,0-15.33-28.53c-12.6-17.09-30.32-31-50.86-35.3C224.39,245.53,191.45,255.5,170.59,276.15Z'],
  ['b', 'M144.42,63.56C210,26.93,291.36,15.36,374.62,30.63,257.15,101.79,185.86,184,162.41,275.25c-10.49-27.69-36.66-50.4-67.55-56.87-32.85-6.9-63.44,0-82.82,17.72C32.15,160.26,77.66,100.84,144.42,63.56Z'],
].map(([c, d]) => [c, new Path2D(d)]);
const FX = 236, FY = 742; // Spitze im Sand
const TIP = [487, 368];   // Schirmzipfel, an dem das Lötzinn hängt

function umbrella(b, s) {
  const c = layer(690 * s, 790 * s), g = c.getContext('2d');
  g.scale(s, s); g.translate(12, 6); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 16;
  const parts = (list) => { for (const [, p] of list) g.stroke(p); for (const [col, p] of list) { g.fillStyle = col === 'b' ? b : col; g.fill(p); } };
  parts(SCREEN.slice(0, 6)); parts(SCREEN.slice(6));
  g.lineWidth = 9; g.beginPath(); g.moveTo(390, 5); g.lineTo(385, 30); g.moveTo(288, 498); g.lineTo(280, 533); g.stroke();
  return c;
}

function loetschirm(g, w, h, t, [a, b], st) {
  const S = Math.min(h * .94 / FY, w * 1.02 / 662), U = 662 * S, line = Math.max(1.5, 8 * S);
  const dune = (x) => h * .74 - h * .09 * Math.sin(x / (U * 1.9) + .9) - h * .05 * noise(x / U * 2.1 + 3);
  const horizon = h * .5;
  const key = [w, h, b].join();
  if (st.key !== key) {
    st.key = key; st.big = umbrella(b, S); st.far = umbrella(b, S * .55);
    st.sand = layer(w, h); const q = st.sand.getContext('2d');
    const edge = (dy) => { q.beginPath(); q.moveTo(-20, h + 20); for (let x = -20; x <= w + 20; x += Math.max(2, U / 60)) q.lineTo(x, dune(x) + dy); q.lineTo(w + 20, h + 20); q.closePath(); };
    q.lineJoin = 'round'; edge(0); q.fillStyle = GRAIN; q.fill(); q.strokeStyle = INK; q.lineWidth = line * 1.7; q.stroke();
    edge(line * 2); q.fillStyle = SAND; q.fill(); q.clip();
    // Sandkörner als unregelmäßige Flecken wie auf der Postkarte
    q.fillStyle = GRAIN; const step = U * .1;
    for (let j = 0; j * step < h * .5; j++) for (let i = -1; i * step < w + step; i++) {
      const r = step * (.1 + .3 * hash(i, j) ** 2), x = (i + hash(i, j + 70)) * step, y = h * .55 + (j + hash(i + 50, j)) * step;
      q.beginPath();
      for (let k = 0; k < 7; k++) { const u = k / 7 * TAU, z = r * (.75 + .5 * hash(i * 7 + k, j)); q.lineTo(x + Math.cos(u) * z * 1.25, y + Math.sin(u) * z * .85); }
      q.fill();
    }
  }

  // Himmel mit langsam drehenden Strahlen, nur bis unter den Horizont
  g.save(); g.beginPath(); g.rect(0, 0, w, horizon + h * .05); g.clip(); fill(g, w, h, a);
  const sun = U * .17, sx = w > U * 1.9 ? w / 2 + U * .98 : w * .13, sy = w > U * 1.9 ? h * .25 : sun * .75, far = Math.hypot(w, h);
  g.fillStyle = mix(a, '#ffffff', .5); g.beginPath();
  for (let i = 0; i < 12; i++) { const u = (i + t * .06 % 1) / 12 * TAU; g.moveTo(sx, sy); g.lineTo(sx + Math.cos(u) * far, sy + Math.sin(u) * far); g.lineTo(sx + Math.cos(u + TAU / 24) * far, sy + Math.sin(u + TAU / 24) * far); g.closePath(); }
  g.fill(); g.restore();
  g.beginPath(); g.arc(sx, sy, sun, 0, TAU); g.fillStyle = '#ffd21f'; g.fill(); g.strokeStyle = INK; g.lineWidth = line; g.stroke();

  // Meer in drei Lagen
  const deep = h * .86;
  ['#3d5599', '#2f77c9', '#25a1da'].forEach((c, k) => {
    const y0 = horizon + h * k * .085, len = U * (.2 + k * .07), amp = h * (.006 + k * .006), dx = t * U * (.03 + k * .025) * (k % 2 ? -1 : 1);
    g.fillStyle = c; g.beginPath(); g.moveTo(0, deep);
    for (let x = 0, d = Math.max(2, len / 14); x < w + d; x += d) g.lineTo(x, y0 - Math.abs(Math.sin((x + dx) / len * Math.PI)) * amp * 2 + Math.sin(t * .9 + k) * amp);
    g.lineTo(w, deep); g.fill();
  });
  const top = Math.floor(h * .55), sh = st.sand.height - top;
  g.drawImage(st.sand, 0, top, st.sand.width, sh, 0, top, st.sand.width, sh);

  const stand = (x, y, k, id) => {
    const s = S * k, sway = (time) => .045 * Math.sin(time * 1.05 + id * 1.9) + .02 * Math.sin(time * 1.9 + id);
    const at = (time) => { const u = sway(time), X = (TIP[0] - FX) * s, Y = (TIP[1] - FY) * s; return [x + X * Math.cos(u) - Y * Math.sin(u), y + X * Math.sin(u) + Y * Math.cos(u)]; };
    const img = k === 1 ? st.big : st.far;
    g.save(); g.translate(x, y); g.rotate(sway(t)); g.translate(-(FX + 12) * s, -(FY + 6) * s);
    // Schirm und Griff getrennt, damit weniger durchsichtige Fläche gemalt wird
    const cut = Math.floor(400 * s), gx = Math.floor(200 * s), gw = Math.ceil(210 * s), gh = img.height - cut + 1;
    g.drawImage(img, 0, 0, img.width, cut, 0, 0, img.width, cut); g.drawImage(img, gx, cut - 1, gw, gh, gx, cut - 1, gw, gh); g.restore();
    // Sandhügel, in dem die heiße Spitze steckt
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = 8 * s; g.strokeStyle = INK; g.fillStyle = SAND;
    g.beginPath(); g.moveTo(x - 76 * s, y + 36 * s); g.quadraticCurveTo(x, y - 48 * s, x + 76 * s, y + 36 * s); g.fill(); g.stroke();
    // Lötzinn tropft vom Zipfel in den Sand und verzischt als Rauchkringel (Umlauf 7,2 s)
    const p = (t + id * 2.7) % 7.2, ground = y + 6 * s;
    const drop = (X, Y, r) => { g.beginPath(); g.moveTo(X, Y - r * 2.1); g.bezierCurveTo(X + r * .4, Y - r * 1.1, X + r, Y - r * .6, X + r, Y); g.arc(X, Y, r, 0, Math.PI); g.bezierCurveTo(X - r, Y - r * .6, X - r * .4, Y - r * 1.1, X, Y - r * 2.1); g.fillStyle = '#e4ebf2'; g.stroke(); g.fill(); };
    g.lineWidth = 14 * s;
    if (p < 2.4) { const [X, Y] = at(t), r = 21 * s * smooth(p / 2.2); if (r > .3) drop(X, Y + r * 2, r); return; }
    const [X, Y] = at(t - p + 2.4), fall = (p - 2.4) / .75;
    if (fall < 1) { drop(X, Y + 42 * s + (ground - Y - 42 * s) * fall * fall, 21 * s); return; }
    const z = (p - 3.15) / 4.05, blob = 1 - smooth((z - .55) / .4);
    if (blob > .02) { g.beginPath(); g.ellipse(X, ground, 36 * s * blob, 10 * s * blob, 0, 0, TAU); g.fillStyle = '#e4ebf2'; g.stroke(); g.fill(); }
    for (let i = 0; i < 2; i++) {
      const v = clamp((z - i * .3) / .7); if (v <= 0 || v >= 1) continue;
      const r = (22 + 62 * v) * s, lw = 20 * s * Math.sin(Math.PI * Math.min(1, v * .9 + .1)), ry = ground - (34 + 330 * v) * s, rx = X + Math.sin(v * 5 + i) * 16 * s;
      g.beginPath(); g.ellipse(rx, ry, r, r * .42, .12 * Math.sin(t + i), 0, TAU);
      g.strokeStyle = INK; g.lineWidth = lw + 11 * s * Math.min(1, lw / (6 * s)); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = lw; g.stroke();
    }
  };
  // Mitte der Schirmfläche statt der Spitze ausrichten; breite Wände bekommen eine zweite Reihe
  const mid = w / 2 - (331 - FX) * S, gap = U * 1.95;
  const cols = Math.ceil(w / gap / 2 + .2);
  if (w > U * 1.5) for (let i = -cols - 1; i <= cols; i++) { const x = mid + (i + .5) * gap; stand(x, Math.max(dune(x) + h * .1, h * .72), .55, i + 20); }
  const n = Math.max(0, Math.ceil((w / 2 - U * .35) / gap));
  for (let i = -n; i <= n; i++) stand(mid + i * gap, h * .955, 1, i + 9);
}

export default {
  ctfl: { name: 'Chaos Flensburg', colors: ['#1a2fb0', '#ffffff'], draw(g, w, h, t, c) { g.save(); ctfl(g, w, h, t, c); g.restore(); } },
  hexwelt: { name: 'Hex-Welt', colors: ['#232a6b', '#8fdc1f'], draw(g, w, h, t, c, st) { g.save(); hexwelt(g, w, h, t, c, st); g.restore(); } },
  loetschirm: { name: 'Lötschirm', colors: ['#b9e3f8', '#e73b4b'], draw(g, w, h, t, c, st) { g.save(); loetschirm(g, w, h, t, c, st); g.restore(); } },
};
