// Norden: Polarlicht über der Küste, LED-Laufschrift op Platt, Strandflagge von „Hacks on the Beach“.
import { TAU, rgb, mix, fill, hash, noise } from './kit.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const ease = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
/** Baut Zwischenbilder neu, sobald sich Größe oder Farben ändern. */
const cached = (st, key, build) => { if (st.key !== key) { st.key = key; st.c = build(); } return st.c; };

/* ---------- Nordlicht ---------- */
const NIGHT = '#02030c', LAMP = '#ffd23f';
/** Farbverlauf eines Lichtstrahls von oben nach unten: 65 Stufen zu [r, g, b, Deckkraft]. */
const ray = (stops) => {
  const out = new Float32Array(65 * 4);
  for (let j = 0; j < 65; j++) {
    const p = j / 64, k = Math.max(1, stops.findIndex((s) => s[0] >= p)), [p0, c0, a0] = stops[k - 1], [p1, c1, a1] = stops[k], m = (p - p0) / (p1 - p0), A = rgb(c0), B = rgb(c1);
    for (let i = 0; i < 3; i++) out[j * 4 + i] = A[i] + (B[i] - A[i]) * m;
    out[j * 4 + 3] = a0 + (a1 - a0) * m;
  }
  return out;
};
function nightScene(w, h, a, b) {
  const H = h * .7, step = Math.max(1, h / 108), sky = canvas(w / step, H / step), land = canvas(w, h), g = land.getContext('2d');
  // Nachthimmel als Bilddaten; die Strahlen werden je Bild hineingerechnet
  const s = sky.getContext('2d'), img = s.createImageData(sky.width, sky.height), base = new Uint8ClampedArray(img.data.length), A = rgb(a);
  for (let i = 0; i < base.length; i += 4) { const m = Math.floor(i / 4 / sky.width) / sky.height * .38; base[i] = A[0] + (47 - A[0]) * m; base[i + 1] = A[1] + (79 - A[1]) * m; base[i + 2] = A[2] + (224 - A[2]) * m; base[i + 3] = 255; }
  const top = (x) => H - h * (.025 + .06 * noise(x / h * 1.7 + 3));
  const n = Math.max(1, Math.round(w / h * 1.15)), mills = [], lamps = [];
  g.fillStyle = NIGHT; g.beginPath(); g.moveTo(0, H + h * .012);
  for (let x = 0; x <= w + 4; x += 4) g.lineTo(x, top(x));
  g.lineTo(w, H + h * .012); g.fill();
  for (let i = 0; i < n; i++) {
    const x = (i + .3 + .12 * (hash(i, 1) - .5)) / n * w, s = h * (.33 + .1 * hash(i, 2)), y = top(x) - s;
    g.beginPath(); g.moveTo(x - h * .008, y); g.lineTo(x + h * .008, y); g.lineTo(x + h * .015, H); g.lineTo(x - h * .015, H); g.fill();
    mills.push([x, y, s * .52]);
    // Häuschen mit Licht im Fenster
    for (let k = 0; k < (w / n > h * .8 ? 2 : 1); k++) {
      const bw = h * (.15 - .03 * k), bh = h * .06, hx = (i + .74) / n * w + k * h * .17 - bw / 2, hy = top(hx + bw / 2) - bh;
      g.fillStyle = NIGHT; g.fillRect(hx, hy, bw, bh + h * .05); g.fillRect(hx + bw * .68, hy - h * .075, h * .02, h * .06);
      g.beginPath(); g.moveTo(hx - h * .014, hy); g.lineTo(hx + bw * .22, hy - h * .06); g.lineTo(hx + bw * .78, hy - h * .06); g.lineTo(hx + bw + h * .014, hy); g.fill();
      g.fillStyle = LAMP;
      for (const f of [.16, .6]) g.fillRect(hx + bw * f, hy + bh * .25, bw * .24, bh * .55);
      lamps.push(hx + bw / 2);
    }
    g.fillStyle = NIGHT;
  }
  return { H, step, sky, s, img, base, land, mills, lamps, rays: [
    ray([[0, '#7a1cff', 0], [.28, '#9a2bff', .7], [.55, b, .9], [.84, b, 1], [.92, '#d8ffdc', 1], [1, b, 0]]),
    ray([[0, '#ff2bd0', 0], [.35, '#d226ff', .8], [.75, '#8a34ff', .95], [.92, '#e0a8ff', 1], [1, '#7d3cff', 0]]),
  ] };
}
function nordlicht(g, w, h, t, [a, b], st) {
  const c = cached(st, [w, h, a, b].join(), () => nightScene(w, h, a, b)), { H, step, sky, img } = c, px = img.data, sw = sky.width, sh = sky.height;
  px.set(c.base);
  for (let i = 0; i < w / h * 16; i++) { const o = (Math.floor(hash(i, 8) * sh * .9) * sw + Math.floor(hash(i, 7) * sw)) * 4, v = 170 + 70 * Math.sin(t * .8 + i * 2); px[o] = px[o + 1] = v; px[o + 2] = 255; }
  // Eine Spalte Licht mit weicher Oberkante einrechnen
  const beam = (x, y, l, al, tab) => {
    for (let j = Math.max(0, Math.ceil(y - l)), end = Math.min(sh - 1, y); j <= end; j++) {
      const k = Math.round((j - y + l) / l * 64) * 4, m = tab[k + 3] * al, o = (j * sw + x) * 4;
      for (let i = 0; i < 3; i++) px[o + i] += (tab[k + i] - px[o + i]) * m;
    }
  };
  // Vorhänge: Falten stauchen den Stoff, dort leuchtet er dichter
  for (const [i, tab, yb, amp, len] of [[3, 0, .42, .07, .32], [1, 1, .55, .1, .46], [2, 0, .85, .1, .55]]) {
    for (let x = 0; x < sw; x++) {
      const p = x * step / h * 4.2 + t * .16 + i * 2, u = x * step / h - .13 * Math.sin(p);
      const y = yb + amp * Math.sin(u * 2.3 - t * .13 + i * 2.4) + .035 * Math.sin(u * 7 + t * .23 + i);
      const glow = ease(noise(u * 1.3 - t * .06, i + 40) * 1.7 - .1), n = noise(u * 24 + t * .5, i * 7);
      const l = sh * len * (.55 + .5 * noise(u * 7 - t * .22, i + 20) + .3 * n), al = Math.min(1, (.55 + .7 * glow) * (.62 + .6 * n) * (1 - .25 * Math.cos(p))) * (i === 3 ? .75 : 1);
      beam(x, y * sh, l, al, c.rays[tab]);
    }
  }
  c.s.putImageData(img, 0, 0);
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.drawImage(sky, 0, 0, w, H);
  // Wasser: gespiegelte Streifen, die nach vorn breiter werden und schwanken
  g.fillStyle = mix(a, NIGHT, .45); g.fillRect(0, H, w, h - H);
  const K = 11, deep = h - H;
  for (let k = 0; k < K; k++) {
    const p = (k + .15) / K, y = H + deep * p ** 1.35, y2 = H + deep * ((k + 1) / K) ** 1.35, hh = (y2 - y) * (.78 + .16 * Math.sin(t * .9 + k * 1.9));
    const m = h * (.01 + .05 * p), dx = m * Math.sin(t * .7 + k * 2.1), sy = sh * (1 - p * .8);
    g.globalAlpha = 1 - .1 * p; g.drawImage(sky, 0, Math.max(0, sy - sh * .06), sw, sh * .06, dx - m, y, w + 2 * m, hh);
    if (k > 0 && k < 6) { g.fillStyle = LAMP; for (const x of c.lamps) g.fillRect(x - h * .03 + dx, y, h * .06 * (1 - k * .1), hh * .8); }
  }
  g.globalAlpha = 1; g.drawImage(c.land, 0, 0, w, h);
  g.fillStyle = NIGHT;
  c.mills.forEach(([x, y, r], i) => {
    const q = t * .9 * (.8 + .4 * hash(i, 5)) + i;
    g.beginPath();
    for (let k = 0; k < 3; k++) {
      const f = q + k * TAU / 3, X = Math.cos(f), Y = Math.sin(f), d = h * .015;
      g.moveTo(x - Y * d * .6, y + X * d * .6); g.lineTo(x + X * r * .25 - Y * d * 1.3, y + Y * r * .25 + X * d * 1.3); g.lineTo(x + X * r, y + Y * r); g.lineTo(x + Y * d * .6, y - X * d * .6);
    }
    g.arc(x, y, h * .018, 0, TAU); g.fill();
  });
  g.fillStyle = '#ff2f3c'; g.globalAlpha = .5 + .5 * Math.sin(t * TAU / 4);
  for (const [x, y] of c.mills) { g.beginPath(); g.arc(x, y, h * .013, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  // Gag: Eine Robbe taucht auf und schaut sich das Schauspiel an
  const slot = Math.floor(t / 30), z = t % 30, up = ease((z - 6) / 2) * ease((21 - z) / 2);
  if (up > 0) {
    const r = h * .062, x = w * (.2 + .6 * hash(slot, 3)), y0 = H + deep * .72, y = y0 + r * 2.2 * (1 - up) + r * .08 * Math.sin(t * 1.6), look = Math.sin(t * .6) * r * .22;
    g.strokeStyle = b; g.lineWidth = h * .008; g.beginPath(); g.ellipse(x, y0 + r * .75, r * (1.5 + .15 * Math.sin(t * 1.6)) * up, r * .3 * up, 0, 0, TAU); g.stroke();
    g.save(); g.beginPath(); g.rect(x - r * 2, y0 - r * 3, r * 4, r * 3.75); g.clip();
    const blob = (col, X, Y, rx, ry = rx) => { g.fillStyle = col; g.beginPath(); for (const e of X ? [-1, 1] : [1]) { g.moveTo(x + e * X * r + look + rx * r, y + Y * r); g.ellipse(x + e * X * r + look, y + Y * r, rx * r, ry * r, 0, 0, TAU); } g.fill(); };
    g.fillStyle = '#9db4d8'; g.beginPath(); g.moveTo(x - r * 1.45, y + r * 1.8); g.bezierCurveTo(x - r * .9, y + r * .6, x - r * 1.15, y - r * 1.15, x, y - r * 1.15); g.bezierCurveTo(x + r * 1.15, y - r * 1.15, x + r * .9, y + r * .6, x + r * 1.45, y + r * 1.8); g.fill();
    blob(NIGHT, .42, -.3, .2, .23); blob('#fff', .36, -.38, .07); blob('#eef4ff', .2, .2, .29, .22); blob(NIGHT, 0, .04, .15, .1);
    g.strokeStyle = NIGHT; g.lineWidth = r * .06; g.beginPath();
    for (const e of [-1, 1]) for (const k of [0, 1]) { g.moveTo(x + look + e * r * .4, y + r * (.18 + k * .12)); g.lineTo(x + look + e * r * .95, y + r * (.08 + k * .24)); }
    g.stroke();
    g.restore();
  }
  g.restore();
}

/* ---------- LED-Laufschrift ---------- */
// Schrift: sieben Zeilen je Zeichen, '#' = LED an. Kleinbuchstaben sind schmale Fassungen für Kacheln.
const FONT = {
  A: '.##./#..#/#..#/####/#..#/#..#/#..#', B: '###./#..#/#..#/###./#..#/#..#/###.', C: '.##./#..#/#.../#.../#.../#..#/.##.', D: '###./#..#/#..#/#..#/#..#/#..#/###.',
  E: '####/#.../#.../###./#.../#.../####', F: '####/#.../#.../###./#.../#.../#...', G: '.##./#..#/#.../#.##/#..#/#..#/.###', H: '#..#/#..#/#..#/####/#..#/#..#/#..#',
  I: '#/#/#/#/#/#/#', K: '#..#/#..#/#.#./##../#.#./#..#/#..#', L: '#.../#.../#.../#.../#.../#.../####', M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
  N: '#...#/##..#/##..#/#.#.#/#..##/#..##/#...#', O: '.##./#..#/#..#/#..#/#..#/#..#/.##.', R: '###./#..#/#..#/###./#.#./#..#/#..#', S: '.###/#.../#.../.##./...#/...#/###.',
  T: '#####/..#../..#../..#../..#../..#../..#..', U: '#..#/#..#/#..#/#..#/#..#/#..#/.##.', W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', 'Ü': '#..#/..../#..#/#..#/#..#/#..#/.##.',
  J: '..##/...#/...#/...#/...#/#..#/.##.', P: '###./#..#/#..#/###./#.../#.../#...', Q: '.##./#..#/#..#/#..#/#..#/#.##/.###', V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#', Y: '#...#/#...#/.#.#./..#../..#../..#../..#..', Z: '####/...#/..#./..#./.#../#.../####', 'Ä': '#..#/..../.##./#..#/####/#..#/#..#', 'Ö': '#..#/..../.##./#..#/#..#/#..#/.##.',
  0: '.##./#..#/#.##/##.#/#..#/#..#/.##.', 1: '.#./##./.#./.#./.#./.#./###', 2: '.##./#..#/...#/..#./.#../#.../####', 3: '###./...#/...#/.##./...#/...#/###.', 4: '#..#/#..#/#..#/####/...#/...#/...#',
  5: '####/#.../###./...#/...#/#..#/.##.', 6: '.##./#.../#.../###./#..#/#..#/.##.', 7: '####/...#/...#/..#./.#../.#../.#..', 8: '.##./#..#/#..#/.##./#..#/#..#/.##.', 9: '.##./#..#/#..#/.###/...#/...#/.##.',
  '.': '././././././#', '!': '#/#/#/#/#/./#', '?': '.##./#..#/...#/..#./.#../..../.#..', '-': '.../.../.../###/.../.../...', ':': './#/./././#/.', '+': '...../..#../..#../#####/..#../..#../.....',
  '#': '.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.', '/': '...#/...#/..#./..#./.#../#.../#...', '&': '.#../#.#./#.#./.#../#.##/#.#./.#.#', "'": '#/#/././././.', '(': '.#/#./#./#./#./#./.#', ')': '#./.#/.#/.#/.#/.#/#.',
  '@': '.###./#...#/#.###/#.#.#/#.###/#..../.###.', '"': '#.#/#.#/.../.../.../.../...', '=': '..../..../####/..../####/..../....',
  ',': '../../../../../.#/#.', ' ': '../../../../../../..', t: '###/.#./.#./.#./.#./.#./.#.', 'ü': '#.#/.../#.#/#.#/#.#/#.#/###',
};
const BIG = {
  M: '##...##/###.###/#######/##.#.##/##...##/##...##/##...##', O: '.#####./#######/##...##/##...##/##...##/#######/.#####.', I: '.######/.######/...##../...##../...##../.######/.######',
  N: '##...##/###..##/####.##/#######/##.####/##..###/##...##', C: '.######/#######/##...../##...../##...../#######/.######', T: '#######/#######/..###../..###../..###../..###../..###..',
  F: '#######/#######/##...../#####../#####../##...../##.....', L: '##...../##...../##...../##...../##...../#######/#######', J: '.######/.######/....##./....##./##..##./######./.####..',
};
const SMALL = {
  anker: '...##.../..#..#../...##.../.######./...##.../#..##..#/##.##.##/.######.', fisch: '......../..###..#/.#####.#/#.######/########/.#####.#/..###..#/........',
  rakete: '...##.../..####../..#..#../..#..#../.######./##.##.##/#..33..#/...33...',
};
SMALL.herz = '.##..##./########/########/########/.######./..####../...##.../........';
const LARGE = {
  anker: '.......##......./......#..#....../......#..#....../.......##......./....########..../.......##......./.......##......./.......##......./.#.....##.....#./###....##....###/.##....##....##./.##....##....##./..##...##...##../...###.##.###.../....########..../......####......',
  fisch: '................/................/.....####......./...########....#/..##########..##/.##..########.##/###..###########/################/################/.###############/..##########..##/...########...##/.....####......#/................/................/................',
  rakete: '.......##......./......####....../.....######...../.....######...../....###..###..../....##....##..../....##....##..../....###..###..../....########..../...##########.../..############../..###.####.###../..##..3333..##../......3333....../.......33......./.......33.......',
};
const RED = 1, SEA = 2, SUN = 3, ICE = 4;
/** Zeichnung zu Farbnummern je LED: [Zeile][Spalte]. */
const bits = (s, col) => s.split('/').map((r) => [...r].map((c) => c === '#' ? col : c === '3' ? SUN : 0));
const put = (m, x, y, d) => d.forEach((r, j) => r.forEach((v, i) => { if (v && m[y + j] && x + i >= 0) m[y + j][x + i] = v; }));
const blank = (n) => Array.from({ length: n }, () => []);
const glyphW = (c) => FONT[c].indexOf('/');
const print = (m, s, x, y) => { for (const c of s) { put(m, x, y, bits(FONT[c], RED)); x += glyphW(c) + 1; } return x; };
const words = (...lines) => { const m = blank(16); lines.forEach((s, j) => print(m, s, Math.floor((17 - [...s].reduce((n, c) => n + glyphW(c) + 1, 0)) / 2), j * 9)); return m; };
const big = (s) => { const m = blank(16); [...s].forEach((c, i) => put(m, i % 2 * 9, i > 1 ? 9 : 0, bits(BIG[c], RED))); return m; };
/** Helligkeit der laufenden Pixelwelle. */
const swell = (x, y, t) => { const d = (((y - 2 * Math.sin(x * TAU / 16 + t * 1.1)) % 5.34) + 5.34) % 5.34; return Math.max(0, 1 - Math.abs(d - 2) / 1.8); };
const SAYINGS = 'MOIN\nMOIN MOIN IS GESABBEL\nWAT MUTT, DAT MUTT\nNICH LANG SCHNACKEN\nCHAOSTREFF FLENSBURG\nRÜTÜTA';
const PICS = ['anker', 'fisch', 'rakete'];
/** Doppelte Größe mit geglätteten Schrägen (Scale2x). */
function twice(d) {
  const out = [], at = (x, y) => d[y]?.[x] || 0, wide = Math.max(...d.map((r) => r.length));
  d.forEach((row, y) => {
    const p = [], q = [];
    for (let x = 0; x < wide; x++) {
      const e = at(x, y), n = at(x, y - 1), v = at(x, y + 1), l = at(x - 1, y), o = at(x + 1, y), free = n !== v && l !== o;
      p.push(free && l === n ? l : e, free && n === o ? o : e); q.push(free && l === v ? l : e, free && v === o ? o : e);
    }
    out.push(p, q);
  });
  return out;
}
const bold = (d) => d.map((r) => [...r, 0].map((v, i) => v || r[i - 1] || 0));
/** Text zu LED-Zeichnungen. :anker: :fisch: :rakete: :herz: werden Symbole, Unbekanntes wird zur Lücke. */
function glyphs(text, style) {
  return text.toUpperCase().split(/(:(?:ANKER|FISCH|RAKETE|HERZ):)/).flatMap((part) => {
    const pic = part.match(/^:(\w+):$/)?.[1].toLowerCase();
    if (pic) return [bits(SMALL[pic], pic === 'herz' ? RED : ICE)];
    return [...part].map((c) => bits(FONT[c] || FONT[c.normalize('NFD')[0]] || FONT[' '], RED)).map((d) => (style === 'fett' ? bold(d) : d));
  });
}
const lengthOf = (list) => list.reduce((n, d) => n + d[0].length + 1, -1);
const lay = (m, list, x, y) => { for (const d of list) { put(m, x, y, d); x += d[0].length + 1; } return x; };

/** Kachelbild: Spruch umbrechen und mittig setzen. Liefert null, wenn er in n×n LEDs nicht passt. */
function slide(text, style, n) {
  const lines = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (lengthOf(glyphs(word, style)) > n) return null;
    const joined = lines.length && lines.at(-1) + ' ' + word;
    if (joined && lengthOf(glyphs(joined, style)) <= n) lines[lines.length - 1] = joined; else lines.push(word);
  }
  const tall = lines.length * 9 - 2; if (tall > n) return null;
  const m = blank(n);
  lines.forEach((l, i) => { const list = glyphs(l, style); lay(m, list, Math.round((n - lengthOf(list)) / 2), Math.round((n - tall) / 2) + i * 9); });
  return m;
}
const built = new Map();
function texts(text, style) {
  const key = style + '|' + text; if (built.has(key)) return built.get(key);
  if (built.size > 30) built.clear();
  const list = (text.split('\n').map((l) => l.trim()).filter(Boolean)), big2 = style === 'gross';
  let tape = blank(8), x = 0; if (!list.length) list.push(' ');
  list.forEach((l, i) => { x = lay(tape, glyphs(l, style), x, 0) + 3; put(tape, x, 0, bits(SMALL[PICS[i % 3]], ICE)); x += 12; });
  for (const row of tape) for (let k = 0; k < x; k++) row[k] = row[k] || 0;
  if (big2) { tape = twice(tape); x *= 2; }
  tape.len = x;
  let slides, size = 16;
  if (text === SAYINGS && style === 'normal') slides = [big('MOIN'), 'welle', words('ACH', 'WAt'), bits(LARGE.fisch, ICE), big('CTFL'), bits(LARGE.anker, ICE), words('RÜ', 'tütA'), bits(LARGE.rakete, ICE), words('NA', 'DU'), 'jo'];
  else {
    // Das kleinste Raster, in das jeder Spruch passt; zu lange Sprüche werden wortweise gezeigt
    const fit = (parts) => [16, 20, 24, 32, 40, 48].find((n) => parts.every((p) => slide(p, style, n)));
    let parts = list; size = fit(parts);
    if (!size || size > 32) { parts = list.flatMap((l) => l.split(/\s+/)).flatMap((q) => (q.length > 9 && !q.startsWith(':') ? q.match(/.{1,8}/g) : q)); size = fit(parts) || 48; }
    const pic = (name) => { const m = blank(size), d = Math.floor((size - 16) / 2); put(m, d, d, bits(LARGE[name], ICE)); return m; };
    slides = parts.flatMap((q, i) => (i % 3 === 2 || i === parts.length - 1 ? [slide(q, style, size) || blank(size), pic(PICS[i % 3])] : [slide(q, style, size) || blank(size)]));
  }
  const out = { tape, slides, size }; built.set(key, out); return out;
}
function moin(g, w, h, t, [a, b], st, item) {
  const style = item?.style || 'normal', speed = item?.speed ?? 1, { tape, slides, size: N } = texts(item?.text ?? SAYINGS, style);
  // Breit: Laufschrift (sehr breit eine Modulreihe, sonst zwei mit Hafen darunter). Sonst Blöcke zu 2x2 Modulen.
  const wide = w / h >= 1.8, rows = wide ? (w / h >= 4 && style !== 'gross' ? 8 : 16) : 0, cell = wide ? h / rows : Math.min(w, h) / N;
  const nx = 2 * Math.ceil(w / cell / 2), ny = wide ? rows : 2 * Math.ceil(h / cell / 2), ox = (w - nx * cell) / 2, oy = (h - ny * cell) / 2;
  const c = cached(st, [w, h, a, b, nx, ny].join(), () => {
    const back = canvas(w, h), k = back.getContext('2d'), x0 = (nx / 2) % 8, y0 = wide ? 0 : (ny / 2) % 8;
    fill(k, w, h, a); k.fillStyle = mix(a, b, .1);
    for (let y = y0 ? y0 - 8 : 0; y < ny; y += 8) for (let x = x0 ? x0 - 8 : 0; x < nx; x += 8) k.fillRect(ox + (x + .06) * cell, oy + (y + .06) * cell, 7.88 * cell, 7.88 * cell);
    k.fillStyle = mix(a, b, .24);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { k.beginPath(); k.arc(ox + (x + .5) * cell, oy + (y + .5) * cell, cell * .36, 0, TAU); k.fill(); }
    const led = ['', b, '#1f8bff', '#ffc21a', '#e9fbff'].map((col) => {
      if (!col) return null;
      const q = canvas(cell * 2, cell * 2), l = q.getContext('2d'), r = q.width / 2, z = l.createRadialGradient(r, r, 0, r, r, r * .92);
      z.addColorStop(0, mix(col, '#ffffff', .55)); z.addColorStop(.5, col); z.addColorStop(1, col);
      l.fillStyle = z; l.beginPath(); l.arc(r, r, r * .92, 0, TAU); l.fill(); return q;
    });
    return { back, led };
  });
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.drawImage(c.back, 0, 0, w, h);
  const dot = (x, y, col, v) => { if (v > .04 && x >= 0 && y >= 0 && x < nx && y < ny) { g.globalAlpha = Math.min(1, v); g.drawImage(c.led[col], ox + x * cell, oy + y * cell, cell, cell); } };
  if (wide) {
    // Zwischen zwei LED-Schritten wird überblendet, damit nichts flackert
    const p = t * 6 * speed * (style === 'gross' ? 2 : 1), i0 = Math.floor(p), f = ease(p - i0);
    for (let x = 0; x < nx; x++) {
      const i = (i0 + x) % tape.len, j = (i + 1) % tape.len;
      for (let y = 0; y < tape.length; y++) { const u = tape[y][i] || 0, v = tape[y][j] || 0; if (u || v) dot(x, y, v || u, (u ? 1 - f : 0) + (v ? f : 0)); }
    }
    if (rows === 16 && style !== 'gross') harbour(dot, nx, t);
  } else {
    const n = Math.max(1, Math.floor(ny / N)), x0 = nx / 2 - N / 2, T = 5 / Math.max(.3, speed), k = Math.floor(t / T), z = t % T;
    for (let q = 0; q < n; q++) {
      const y0 = Math.round((ny - n * N) / 2) + q * N, now = slides[(k + q) % slides.length], old = slides[(k + q + slides.length - 1) % slides.length];
      for (let y = 0; y < N; y++) for (let x = nx > N ? -x0 : 0; x < nx - (nx > N ? x0 : 0); x++) {
        // Übergang: jede LED kippt einmal, von links nach rechts gestreut
        const m = ease((z - .7 * (x + 1) / N - .4 * hash(x, y)) / .4), A = cellOf(old, x, y, t), B = cellOf(now, x, y, t);
        if (A && m < 1) dot(x0 + x, y0 + y, A[0], A[1] * (1 - m)); if (B && m > 0) dot(x0 + x, y0 + y, B[0], B[1] * m);
      }
    }
  }
  g.globalAlpha = 1; g.restore();
}
const JO = blank(16); [...'JO'].forEach((c, i) => put(JO, i * 9, 0, bits(BIG[c], RED)));
function cellOf(s, x, y, t) {
  if (s === 'welle' || (s === 'jo' && y > 8)) return [y < 5 && s === 'welle' ? ICE : SEA, swell(x, s === 'jo' ? y - 1 : y, t)];
  const v = (s === 'jo' ? JO : s)[y]?.[x]; return v ? [v, 1] : null;
}
const BOAT = bits('.....#..../.....##.../..#..##3../..####..../##########/.########.', ICE), FISH = bits('.##..#/######/######/.##..#', SUN);
/** Untere Modulreihe: Wellen, ein Kutter und ab und zu ein springender Fisch. */
function harbour(dot, nx, t) {
  const top = (x) => 13.4 + .9 * Math.sin(x * .42 + t * .9) + .5 * Math.sin(x * .19 - t * .6);
  // Zeichnung an gebrochener Position, Helligkeit auf die Nachbar-LEDs verteilt
  const sprite = (d, X, Y) => {
    const xi = Math.floor(X), yi = Math.floor(Y), fx = X - xi, fy = Y - yi, at = (r, q) => d[r]?.[q] || 0;
    for (let r = 0; r <= d.length; r++) for (let q = 0; q <= d[0].length; q++) {
      const s = [at(r, q), at(r, q - 1), at(r - 1, q), at(r - 1, q - 1)], col = s.find(Boolean);
      if (col) dot(xi + q, yi + r, col, (s[0] ? (1 - fx) * (1 - fy) : 0) + (s[1] ? fx * (1 - fy) : 0) + (s[2] ? (1 - fx) * fy : 0) + (s[3] ? fx * fy : 0));
    }
  };
  const z = t % 11, fx = (.15 + .7 * hash(Math.floor(t / 11), 4)) * nx;
  if (z < 2.4) sprite(FISH, fx + 4 - z * 4, 14.5 - 5 * Math.sin(z / 2.4 * Math.PI));
  const bx = nx + 2 - (t * 1.6) % (nx + 14); sprite(BOAT, bx, top(bx + 5) - 5.4);
  for (let x = 0; x < nx; x++) for (let y = 11; y < 16; y++) { const d = y - top(x) + 1; dot(x, y, SEA, Math.min(1, d) * (d > 2 ? .6 : 1)); }
}

/* ---------- Strandflagge ---------- */
const SAND = '#ffe7b0', INK = '#10193f';
function flagge(g, w, h, t, [a, b]) {
  const L = Math.min(h * 1.05, w * 1.3), A = h * .055, dx = Math.max(3, h / 40);
  const q = (x, y) => x / L - .16 * y / h + .05 * Math.sin(y / h * 3.4 + t * .4) - t * .2;
  const edge = (x, f) => { const p = q(x, f * h) * TAU; return f * h + A * Math.sin(p) + A * .35 * Math.sin(p * .5 + 1 + f); };
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  // Falten: harte Licht- und Schattenbänder wie im Siebdruck, wandern mit der Stoffwelle
  const n0 = Math.floor(q(0, h)) - 2, n1 = Math.ceil(q(w, 0)) + 1;
  const bands = (from, to, col) => {
    g.fillStyle = col; g.beginPath();
    for (let n = n0; n <= n1; n++) {
      const side = (c, s) => (y) => L * (n + c + s * .05 * Math.sin(y / h * 4.5 + n * 2.3) + .07 * (hash(n, s + 3) - .5) + .16 * y / h - .05 * Math.sin(y / h * 3.4 + t * .4) + t * .2);
      const l = side(from, 1), r = side(to, -1);
      for (let i = 0; i <= 10; i++) g[i ? 'lineTo' : 'moveTo'](l(h * i / 10), h * i / 10);
      for (let i = 10; i >= 0; i--) g.lineTo(r(h * i / 10), h * i / 10);
      g.closePath();
    }
    g.fill();
  };
  const cloth = (shade) => { bands(.24, .74, shade); bands(.36, .62, shade); bands(.88, 1.12, 'rgba(255,255,255,.4)'); bands(.96, 1.05, 'rgba(255,255,255,.6)'); };
  const stripe = (f, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w + dx; x += dx) g.lineTo(x, edge(x, f)); g.lineTo(w + dx, 0); g.closePath(); g.fill(); };
  // Sand bekommt warme Schatten, die blauen Bahnen kühle
  fill(g, w, h, SAND); cloth('rgba(226,142,38,.36)');
  g.save(); stripe(2 / 3, b); g.clip(); stripe(1 / 3, a); cloth('rgba(14,24,96,.3)'); g.restore();
  // Gag: abwechselnd ein Schwarm Möwen und eine Krabbe
  const S = 24 + 6 * Math.floor(w / h), slot = Math.floor(t / S), z = t % S, u = Math.min(w, h);
  if (slot % 2) {
    for (let i = 0; i < 4; i++) { const s = u * (.3 - .035 * i); gull(g, -s + (z - 1 - i * 1.1) * h * .2, h * (.24 + .13 * (i % 2) + .05 * hash(slot, i)) + u * .03 * Math.sin(t * 1.3 + i), s, t * 1.1 + i * .3); }
  } else {
    const x = w + u * .3 - (z - 1) * h * .11; crab(g, x, edge(x, .87), u * .36, t);
  }
  g.restore();
}
function gull(g, x, y, s, f) {
  const up = Math.sin(f * TAU) * .28;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = .055; g.lineJoin = 'round'; g.strokeStyle = INK;
  const shape = (col, d) => { g.fillStyle = col; g.beginPath(); d(); g.closePath(); g.stroke(); g.fill(); };
  shape('#c9d6e6', () => { g.moveTo(.02, 0); g.quadraticCurveTo(.02, -.25 - up, -.2, -.42 - up); g.quadraticCurveTo(-.16, -.15, -.14, .02); });
  shape('#ff9d1c', () => { g.moveTo(.4, -.08); g.lineTo(.56, -.01); g.lineTo(.4, .02); });
  shape('#ffffff', () => { g.moveTo(-.46, -.06); g.quadraticCurveTo(-.1, -.1, .2, -.09); g.quadraticCurveTo(.3, -.2, .41, -.11); g.quadraticCurveTo(.46, 0, .32, .06); g.quadraticCurveTo(.02, .22, -.44, .06); });
  shape('#ffffff', () => { g.moveTo(.16, -.03); g.quadraticCurveTo(.1, -.3 - up, -.28, -.5 - up); g.quadraticCurveTo(-.2, -.2, -.16, .03); });
  g.fillStyle = INK; g.beginPath(); g.moveTo(-.28, -.5 - up); g.lineTo(-.02, -.36 - up); g.lineTo(-.22, -.28 - up * .7); g.fill();
  g.beginPath(); g.arc(.33, -.07, .026, 0, TAU); g.fill();
  g.restore();
}
function crab(g, x, y, s, t) {
  const step = t * TAU * .9;
  g.save(); g.translate(x, y + s * .02 * Math.sin(step * 2)); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  // Beine und Arme erst breit in Tinte, dann schmaler in Rot: ergibt die Umrisslinie
  for (const [col, wd] of [[INK, .11], ['#e8364a', .055]]) {
    g.strokeStyle = col; g.lineWidth = wd; g.beginPath();
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++) { const m = Math.sin(step + i * 2.1 + d) * .04; g.moveTo(d * .2, .04 + i * .03); g.lineTo(d * (.42 - i * .07), .04 + i * .05); g.lineTo(d * (.46 - i * .08) + m, .24 + i * .02); }
      g.moveTo(d * .22, -.04); g.lineTo(d * .4, -.14 - .03 * Math.sin(t * 2.2 + d));
    }
    g.stroke();
  }
  g.strokeStyle = INK; g.lineWidth = .045; g.fillStyle = '#e8364a';
  for (const d of [-1, 1]) {
    const o = .35 + .25 * Math.sin(t * 2.2 + d), cy = -.27 - .03 * Math.sin(t * 2.2 + d);
    g.beginPath(); g.moveTo(d * .41, cy + .03); g.arc(d * .41, cy, .12, -Math.PI / 2 + o, -Math.PI / 2 - o + TAU); g.closePath(); g.stroke(); g.fill();
    g.beginPath(); g.moveTo(d * .09, -.1); g.lineTo(d * .1, -.25); g.stroke();
  }
  g.beginPath(); g.ellipse(0, .02, .28, .17, 0, 0, TAU); g.fill(); g.stroke();
  for (const d of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(d * .1, -.27, .065, 0, TAU); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(d * .1 - .02, -.27, .03, 0, TAU); g.fill(); }
  g.beginPath(); g.arc(0, .02, .1, .3, Math.PI - .3); g.stroke();
  g.restore();
}

export default {
  nordlicht: { name: 'Nordlicht', colors: ['#0b1450', '#22ff7a'], draw: nordlicht },
  moin: { name: 'Moin-Laufschrift', colors: ['#12040a', '#ff3b22'], text: SAYINGS, led: true, draw: moin },
  flagge: { name: 'Strandflagge', colors: ['#8fd6ff', '#2f58b8'], draw: flagge },
};
