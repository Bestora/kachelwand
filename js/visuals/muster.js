// Grundmuster: satte Flächen, scharfe Kanten, alles allein aus t berechnet.
import { TAU, mix, fill, hash } from './kit.js';

const mod = (x, n) => ((x % n) + n) % n;
/** Farbe an Stelle m (0..1) auf einer Reihe von Hex-Farben. */
const ramp = (cols, m) => {
  const p = Math.max(0, Math.min(1, m)) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(p));
  return mix(cols[i], cols[i + 1], p - i);
};
const gradient = (g, y0, y1, ...cols) => {
  const l = g.createLinearGradient(0, y0, 0, y1);
  cols.forEach((c, i) => l.addColorStop(i / (cols.length - 1), c));
  return l;
};

/** Höhenfeld auf grobem Raster, zwei Zellen über den Rand hinaus; der äußerste Rand liegt immer tief, damit jede Linie geschlossen ist. */
function field(st, w, h, fn) {
  const m = Math.min(w, h), s = Math.max(2, m / 26), W = Math.ceil(w / s) + 5, H = Math.ceil(h / s) + 5;
  if (!st.f || st.f.length !== W * H) { st.f = new Float32Array(W * H); st.next = new Int32Array(W * H * 2); }
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++) st.f[i++] = x && y && x < W - 1 && y < H - 1 ? fn((x - 2) * s / m, (y - 2) * s / m) : -99;
  return { f: st.f, next: st.next, W, H, s };
}
/** Fläche über der Höhe L: Umrisslinien verfolgen (Marching Squares) und als weiche Kurven ausgeben. */
function above({ f, next, W, H, s }, L) {
  const p = new Path2D(), pts = [];
  next.fill(-1);
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const i = y * W + x, a = f[i] > L, b = f[i + 1] > L, c = f[i + W + 1] > L, d = f[i + W] > L;
    if (a === b && b === c && c === d) continue;
    // Kanten: gerade Nummer = waagerecht, ungerade = senkrecht; im Uhrzeigersinn von "hinaus" zum nächsten "hinein"
    const E = [i * 2, (i + 1) * 2 + 1, (i + W) * 2, i * 2 + 1], v = [a, b, c, d];
    for (let k = 0; k < 4; k++) if (v[k] && !v[(k + 1) % 4]) { let q = k + 1; while (v[q % 4] || !v[(q + 1) % 4]) q++; next[E[k]] = E[q % 4]; }
  }
  for (let e = 0; e < next.length; e++) {
    if (next[e] < 0) continue;
    pts.length = 0;
    for (let q = e; next[q] >= 0;) {
      const i = q >> 1, x = i % W - 2, y = Math.floor(i / W) - 2, u = (L - f[i]) / (f[q & 1 ? i + W : i + 1] - f[i]), n = next[q];
      q & 1 ? pts.push(x * s, (y + u) * s) : pts.push((x + u) * s, y * s);
      next[q] = -1; q = n;
    }
    const n = pts.length; p.moveTo((pts[n - 2] + pts[0]) / 2, (pts[n - 1] + pts[1]) / 2);
    for (let k = 0; k < n; k += 2) p.quadraticCurveTo(pts[k], pts[k + 1], (pts[k] + pts[(k + 2) % n]) / 2, (pts[k + 1] + pts[(k + 3) % n]) / 2);
    p.closePath();
  }
  return p;
}

// Eigene Zeichen, 5x5: Invader, Anker, Herz, Fisch, Leuchtturm, Welle, Schlüssel, Gesicht, Pfeil, Raute, C, 0, 1, Klammer
const GLYPHS = ['01010 11111 10101 11111 10001', '00100 01110 00100 10101 01110', '01010 11111 11111 01110 00100', '01101 11111 10111 11111 01101', '01110 01010 01110 01110 11111',
  '01001 10110 00000 01001 10110', '01100 10010 01100 00100 01110', '01010 01010 00000 10001 01110', '00100 01110 10101 00100 00100', '01010 11111 01010 11111 01010',
  '01111 11000 11000 11000 01111', '01110 11011 11011 11011 01110', '01100 11100 01100 01100 11110', '00110 01100 11000 01100 00110'].map((s) => s.split(' '));

export default {
  rings: { name: 'Ringe', colors: ['#1a22b8', '#fff0d2'], draw(g, w, h, t, [a, b]) {
    const m = Math.min(w, h), R = Math.hypot(w, h) * .62, cols = [a, b, '#ff3b2f', b], shade = [mix(a, '#000000', .35), mix(b, '#ff9a5c', .55), '#c4123c', mix(b, '#ff9a5c', .55)];
    const p = t * .45, k = Math.floor(p), rad = (u) => m * .065 * u ** 1.45;
    // Kleine Ringe wandern weiter aus der Mitte als große: Blick in einen schwankenden Trichter
    const mid = (r) => { const q = m * .16 * Math.exp(-r / m * 2.2); return [w / 2 + Math.cos(t * .5) * q, h / 2 + Math.sin(t * .37) * q]; };
    let n = 1; while (rad(n) < R) n++;
    for (let i = n; i >= 0; i--) {
      const r = rad(i + p - k), r0 = rad(Math.max(0, i - 1 + p - k)), c = mod(i - k, 4), [x, y] = mid(r);
      g.fillStyle = shade[c]; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      const q = r - (r - r0) * .2, d = (r - r0) * .1;
      g.fillStyle = cols[c]; g.beginPath(); g.arc(x + d, y + d, q, 0, TAU); g.fill();
    }
  } },

  camo: { name: 'Wolken', colors: ['#0b6b62', '#fff2a8'], draw(g, w, h, t, [a, b], st) {
    const F = field(st, w, h, (x, y) => {
      const u = x * 4.4 + t * .1, v = y * 4.4;
      return Math.sin(u + 1.5 * Math.sin(v * .8 + t * .17)) + Math.sin(v * 1.25 + 1.4 * Math.sin(u * .75 - t * .13)) + .7 * Math.sin(u * 1.7 + v * 1.2 + 1.2 * Math.sin(v * 1.4 - t * .21));
    });
    const cols = [a, '#12a876', '#8fd63a', '#ffb52e', b], d = Math.max(1, Math.min(w, h) * .017);
    fill(g, w, h, a);
    for (let i = 1; i < 5; i++) {
      const p = above(F, -1.75 + i * .72);
      g.save(); g.translate(d, d * 1.5); g.fillStyle = mix(cols[i - 1], '#04302f', .5); g.fill(p); g.restore();
      g.fillStyle = cols[i]; g.fill(p);
    }
  } },

  waves: { name: 'Wellen', colors: ['#1540d6', '#ffd166'], draw(g, w, h, t, [a, b]) {
    const m = Math.min(w, h), N = 5, foam = '#f4fffb', step = Math.max(2, m / 44);
    fill(g, w, h * .45, b);
    const wave = (i, x) => {
      const u = i / (N - 1), L = m * (.34 + u * .5), A = h * (.04 + u * .07);
      const s = Math.sin((x / L + t * (.1 + u * .08) * (i % 2 ? -1 : 1) + hash(i, 3)) * Math.PI + .5 * Math.sin(x / L * 1.3 + i * 2 + t * .4));
      return h * (.26 + u * .56) + Math.sin(t * .8 + i * 1.7) * h * .018 + A * (2 * Math.sqrt(s * s + .012) - 1.25);
    };
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), ys = [], base = h * (.26 + u * .56), d1 = h * (.012 + u * .014), d2 = d1 + h * (.018 + u * .022);
      for (let x = -step; x <= w + step; x += step) ys.push(wave(i, x));
      // Streifen unter dem Kamm; nur so tief füllen, wie es die nächste Welle nicht verdeckt
      const band = (y0, y1, c) => {
        g.fillStyle = c; g.beginPath(); ys.forEach((y, k) => g.lineTo((k - 1) * step, y + y0));
        if (y1) for (let k = ys.length - 1; k >= 0; k--) g.lineTo((k - 1) * step, ys[k] + y1); else { const y = i === N - 1 ? h + 1 : base + h * .31; g.lineTo(w + step, y); g.lineTo(-step, y); }
        g.fill();
      };
      if (i === 2) { // Quietscheente
        const x = mod(t * .022 * m + w * .3, w + m * .4) - m * .2, s = m * .085, sl = Math.atan((wave(2, x + s) - wave(2, x - s)) / s / 2) * .7;
        g.save(); g.translate(x, wave(2, x) - s * .35); g.rotate(sl);
        g.fillStyle = '#ffd400'; g.beginPath(); g.ellipse(0, 0, s * 1.15, s * .72, 0, 0, TAU); g.moveTo(-s * .7, 0); g.lineTo(-s * 1.55, -s * .75); g.lineTo(-s * .3, -s * .5); g.fill();
        g.beginPath(); g.arc(s * .6, -s * .95, s * .58, 0, TAU); g.fill();
        g.fillStyle = '#ff5a1f'; g.beginPath(); g.moveTo(s * 1.05, -s * 1.2); g.lineTo(s * 1.75, -s * .85); g.lineTo(s * 1.05, -s * .65); g.fill();
        g.fillStyle = '#16205c'; g.beginPath(); g.arc(s * .75, -s * 1.08, s * .12, 0, TAU); g.fill(); g.restore();
      }
      band(0, d1 + 1, foam); band(d1, d2 + 1, ramp(['#c9f7dc', '#4fe0e0', '#5aa2ff'], u));
      band(d2, 0, ramp(['#7fe3c4', '#1fc0cc', '#1284dc', a], u));
    }
  } },

  plasma: { name: 'Lavalampe', colors: ['#5a14c8', '#ff6a2b'], draw(g, w, h, t, [a, b], st) {
    const m = Math.min(w, h), W = w / m, H = h / m, n = Math.max(4, Math.round(W * H * 3.4)), B = [];
    for (let i = 0; i < n; i++) {
      const r = .1 + hash(i, 1) * .09;
      B.push((i + .5 + (hash(i, 2) - .5) * .7) / n * W + Math.sin(t * .23 + i * 2) * .07, H * (.5 + .56 * Math.sin(t * (.13 + hash(i, 3) * .1) + hash(i, 4) * TAU)), r * r);
    }
    const F = field(st, w, h, (x, y) => {
      const lo = Math.max(.05, H - y + .07) + .03 * Math.sin(x * 5 + t * .4), hi = Math.max(.05, y + .09) + .03 * Math.sin(x * 4 - t * .3);
      let s = .011 / (lo * lo) + .008 / (hi * hi);
      for (let i = 0; i < B.length; i += 3) { const dx = x - B[i], dy = (y - B[i + 1]) * .88; s += B[i + 2] / (dx * dx + dy * dy + .002); }
      return s;
    });
    g.fillStyle = gradient(g, 0, h, a, mix(a, '#ff1f8f', .55)); g.fillRect(0, 0, w, h);
    [[1, '#ff2a78'], [1.28, b], [2, '#ffc52e'], [4.4, '#fff3b8']].forEach(([L, c], i) => {
      g.save(); g.translate(-m * .008 * i, -m * .008 * i); g.fillStyle = c; g.fill(above(F, L)); g.restore();
    });
  } },

  stars: { name: 'Warp-Flug', colors: ['#10107a', '#ffffff'], draw(g, w, h, t, [a, b], st) {
    const m = Math.min(w, h), R = Math.hypot(w, h) / 2, cx = w / 2 + Math.sin(t * .21) * m * .07, cy = h / 2 + Math.cos(t * .17) * m * .07;
    const o = Math.ceil(m * .08), key = [w, h, a].join();
    if (st.key !== key) {
      const c = st.c = document.createElement('canvas'), W = c.width = Math.ceil(w) + 2 * o, H = c.height = Math.ceil(h) + 2 * o, G = c.getContext('2d'); st.key = key;
      const l = G.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.min(R, m * 1.1));
      l.addColorStop(0, '#ff4fb0'); l.addColorStop(.16, '#a02cf0'); l.addColorStop(.5, mix(a, '#4a2cf0', .55)); l.addColorStop(1, a);
      fill(G, W, H, l);
    }
    g.drawImage(st.c, Math.round(cx - st.c.width / 2), Math.round(cy - st.c.height / 2));
    const cols = [b, '#26e0ff', '#ffd530', '#ff4f9a'], P = cols.map(() => new Path2D());
    for (let i = 0; i < 150; i++) {
      const q = hash(i, 1) + t * .15, z = 1 - q % 1, id = i + Math.floor(q) % 97 * 151;
      const x = (hash(id, 2) - .5) * w * .85, y = (hash(id, 3) - .5) * h * .85, d = Math.hypot(x, y);
      if (d < m * .035) continue;
      const r1 = d / (z + .12 + .1 * (1 - z)) - d * .8, r2 = d / Math.max(.02, z) - d * .8;
      if (r1 > R * 1.15) continue;
      const nx = x / d, ny = y / d, s = Math.min(m * .034, m * .0055 / z) * Math.min(1, (1 - z) * 5), e = Math.min(r2, R * 1.4), p = P[i % 4];
      const X = cx + nx * e, Y = cy + ny * e;
      // Tropfenform: spitz zur Mitte, runder Kopf
      p.moveTo(cx + nx * r1, cy + ny * r1); p.lineTo(X - ny * s, Y + nx * s);
      p.quadraticCurveTo(X + nx * s * 2, Y + ny * s * 2, X + ny * s, Y - nx * s); p.closePath();
    }
    P.forEach((p, i) => { g.fillStyle = cols[i]; g.fill(p); });
  } },

  rain: { name: 'Code-Regen', colors: ['#03261f', '#2bff8f'], draw(g, w, h, t, [a, b], st) {
    const m = Math.min(w, h), p = Math.max(1, Math.round(m / (5 + m / 200) / 6)), s = p * 6, key = [w, h, a, b].join(), n = GLYPHS.length;
    const cols = Math.ceil(w / s), rows = Math.ceil(h / s), x0 = Math.round((w - cols * s + p) / 2);
    const put = (G, k, y, c, r) => G.drawImage(st.c, k * s, y * s, s, s, x0 + c * s, r * s, s, s);
    if (st.key !== key) {
      const c = st.c = document.createElement('canvas'), G = c.getContext('2d'); st.key = key;
      c.width = GLYPHS.length * s; c.height = 6 * s; fill(G, c.width, c.height, a);
      [mix(a, b, .13), '#ffffff', b, mix(b, '#00d0e8', .7), mix(b, '#2f8bff', .92), mix(a, '#4a5cff', .85)].forEach((col, y) => {
        G.fillStyle = col;
        GLYPHS.forEach((q, i) => q.forEach((row, r) => { for (let x = 0; x < 5; x++) if (row[x] === '1') G.fillRect(i * s + x * p, y * s + r * p, p, p); }));
      });
      st.bg = document.createElement('canvas'); st.bg.width = Math.ceil(w); st.bg.height = Math.ceil(h);
      const B = st.bg.getContext('2d'); fill(B, w + 1, h + 1, a);
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) put(B, Math.floor(hash(c, r + 9) * n), 0, c, r);
    }
    g.drawImage(st.bg, 0, 0);
    for (let c = 0; c < cols; c++) {
      const len = 5 + rows * (.3 + hash(c, 4) * .8), all = rows + len + 1, q = (t * (2.2 + hash(c, 5) * 2.6) + hash(c, 6) * 90) / all, run = Math.floor(q), head = (q - run) * all;
      for (let r = 0; r < rows; r++) {
        const d = head - r, k = Math.floor(hash(c * 7 + r * 31, run % 500) * n);
        if (d <= 0 || d >= len) continue;
        // Von Farbe zu Farbe überblenden statt umschalten
        const e = d < 1.6 ? 1 + Math.max(0, d - 1) / .6 : 2 + (d - 1.6) / (len - 1.6) * 3, lo = Math.floor(e), end = Math.min(1, d * 2, (len - d) / 1.5);
        g.globalAlpha = end; put(g, k, lo, c, r);
        if (e - lo > .08 && lo < 5) { g.globalAlpha = end * (e - lo); put(g, k, lo + 1, c, r); }
        g.globalAlpha = 1;
      }
    }
  } },

  life: { name: 'Game of Life', colors: ['#2a1a86', '#ff4fa3'], draw(g, w, h, t, [a, b], st) {
    const s = Math.min(w, h) / Math.min(13, 8 + Math.min(w, h) / 75), W = Math.ceil(w / s), H = Math.ceil(h / s), STEP = .5, N = 90;
    const n = Math.floor(t / STEP), era = Math.floor(n / N), gen = n % N;
    // Startbild und Nachschub aus hash(): jedes Gerät rechnet dieselbe Runde nach
    if (st.W !== W || st.H !== H || st.era !== era || st.gen > gen)
      Object.assign(st, { W, H, era, gen: 0, age: Uint8Array.from({ length: W * H }, (_, i) => hash(i, era % 977) < .38 ? 1 : 0), glow: new Uint8Array(W * H), old: st.W === W && st.H === H ? st.age : new Uint8Array(W * H) });
    while (st.gen < gen) {
      const A = st.age, B = new Uint8Array(W * H); st.gen++;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let k = 0;
        for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if ((dx || dy) && A[((y + dy + H) % H) * W + (x + dx + W) % W]) k++;
        const v = A[y * W + x];
        B[y * W + x] = k === 3 || (k === 2 && v) ? Math.min(20, v + 1) : 0;
      }
      if (st.gen % 5 === 0) for (let j = 0; j <= W * H / 260; j++) {
        const x = Math.floor(hash(st.gen + j * 50, era % 977) * W), y = Math.floor(hash(st.gen + j * 50, era % 977 + .5) * H);
        for (const [dx, dy] of [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]]) { const i = (y + dy) % H * W + (x + dx) % W; B[i] ||= 1; }
      }
      for (let i = 0; i < W * H; i++) st.glow[i] = A[i] ? 5 : Math.max(0, st.glow[i] - 1);
      st.old = A; st.age = B;
    }
    const f = Math.min(1, (t / STEP - n) * 1.15), e = f * f * (3 - 2 * f), x0 = (w - W * s) / 2, y0 = (h - H * s) / 2;
    const cols = [mix(a, b, .2), '#fff6c2', '#ffc933', '#ff8a3a', b, '#b04dff', '#2fb4ff', mix(a, '#8a3dff', .6)], tone = (v) => v < 4 ? v : v < 6 ? 4 : v < 11 ? 5 : 6;
    const P = cols.map(() => new Path2D()), dot = (p, i, r) => { const x = x0 + (i % W + .5) * s, y = y0 + (Math.floor(i / W) + .5) * s; p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); };
    for (let i = 0; i < W * H; i++) {
      const v = st.age[i], o = st.old[i], k = v ? (o ? 1 : e) : o ? 1 - e : 0;
      if (k < .9) { const q = st.glow[i], z = q ? (q - f) / 5 : 0; dot(P[z > 0 ? 7 : 0], i, s * (.17 + .24 * Math.max(0, z))); }
      if (k > .05) dot(P[tone(v || o)], i, s * .46 * Math.sqrt(k)); // Wurzel: Gesamthelligkeit bleibt beim Wechsel gleich
    }
    fill(g, w, h, a);
    for (const i of [0, 7, 6, 5, 4, 3, 2, 1]) { g.fillStyle = cols[i]; g.fill(P[i]); }
  } },

  stripes: { name: 'Streifen', colors: ['#ffc22e', '#2a1fb0'], draw(g, w, h, t, [a, b]) {
    const m = Math.min(w, h), bw = m / 7, cols = [a, b, '#ff3d7f', b, '#fff4dc', b], p = t * .3, k = Math.floor(p), dy = Math.max(3, m / 40), amp = m * .13;
    // Schräge Bänder, die sich an wandernden Wellen bauchen und verjüngen
    const edge = (i, y) => {
      const x = (i + p - k) * bw, v = y / m;
      return x - y * .45 + amp * Math.sin(v * 5.2 + t * .5 + x / m * .9) + bw * .85 * Math.sin(x / m * 3.1 + v * 2.6 - t * .35);
    };
    const n0 = -4, n1 = Math.ceil((w + h * .45) / bw) + 4;
    fill(g, w, h, b);
    for (let i = n0; i < n1; i++) {
      const c = mod(i - k, 6); if (c % 2) continue;
      for (const [q, col] of [[0, mix(cols[c], c === 2 ? '#7a0fd0' : '#ff5a2e', .6)], [.3, cols[c]]]) {
        g.fillStyle = col; g.beginPath();
        for (let y = -dy; y <= h + dy; y += dy) g.lineTo(edge(i + q, y), y);
        for (let y = h + dy; y >= -dy; y -= dy) g.lineTo(edge(i + 1.12, y), y);
        g.fill();
      }
    }
  } },

  sun: { name: 'Sonne', colors: ['#3a1fb8', '#ff5a3c'], draw(g, w, h, t, [a, b]) {
    const m = Math.min(w, h), hy = Math.round(h * .66), R = Math.min(h * .36, w * .37), cx = w / 2, cy = hy - R * .66, pink = '#ff3d94', gold = '#ffd84a';
    g.fillStyle = gradient(g, 0, hy, a, mix(a, pink, .55), mix(pink, '#ff9a5c', .45)); g.fillRect(0, 0, w, hy);
    const bar = (x, y, l, d) => { g.moveTo(x, y); g.arc(x + l, y + d / 2, d / 2, -Math.PI / 2, Math.PI / 2); g.arc(x, y + d / 2, d / 2, Math.PI / 2, Math.PI * 1.5); };
    g.fillStyle = mix(a, pink, .75); g.beginPath();
    for (let i = 0; i < 3 + w / m * 2; i++) {
      const l = m * (.16 + hash(i, 2) * .25), W = w + m;
      bar(mod(hash(i, 1) * W + t * m * (.006 + hash(i, 3) * .008), W) - m * .5, hy * (.1 + hash(i, 4) * .55), l, m * .035);
    }
    g.fill();
    // Sonne in Streifen; die Lücken wachsen nach unten und wandern
    g.save(); g.beginPath(); g.rect(0, 0, w, cy - R * .12);
    const n = 5, top = cy - R * .12, H = hy - top, f = (t * .22) % 1;
    let y = top;
    for (let i = 0; i < n; i++) { const u = (i + f) / n, yy = top + u * H, gap = u * H * .19; if (yy > y) g.rect(0, y, w, yy - y); y = yy + gap; }
    if (y < hy) g.rect(0, y, w, hy - y);
    g.clip(); g.fillStyle = gradient(g, cy - R, hy, '#fff0a0', gold, b, pink); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.restore();
    if (w > h * 1.5) { // Küste links und rechts
      g.fillStyle = mix(a, '#8a1fb0', .45); g.beginPath(); g.moveTo(0, hy);
      for (let x = 0; x <= w + m / 40; x += m / 40) { const d = Math.abs(x - cx) / m - .62; g.lineTo(x, hy - (d > 0 ? m * .13 * (1 - Math.exp(-d * 3)) * (.75 + .25 * Math.sin(x / m * 9) + .15 * Math.sin(x / m * 21)) : 0)); }
      g.lineTo(w + m / 40, hy); g.fill();
    }
    g.fillStyle = gradient(g, hy, h, '#1fb6e8', '#2456e0', a); g.fillRect(0, hy, w, h - hy);
    const S = h - hy, q = t * .35, k = Math.floor(q), N = 9;
    for (const lit of [0, 1]) {
      g.fillStyle = lit ? gradient(g, hy, h, '#fff0a0', gold, b) : '#5fe3f5'; g.beginPath();
      for (let i = 0; i < N; i++) {
        const v = (i + q - k) / N, id = mod(i - k, 512), yy = hy + S * v ** 1.6, d = S * (.018 + v * .075);
        if (lit) { const l = R * (1.5 - v * .55 + .35 * Math.sin(id * 2.4 + t * .9)); bar(cx - l / 2 + Math.sin(id * 1.7 + t * .7) * R * .12, yy, l, d); }
        else for (let j = 0; j < w / m * 2.5; j++) { const W = w + m; bar(mod(hash(id, j) * W + t * m * .02 * (j % 2 ? 1 : -1), W) - m * .5, yy + d * .3, m * (.05 + v * .16) * (.6 + hash(j, id)), d * .45); }
      }
      g.fill();
    }
    // Segler auf dem Horizont
    const s = m * .16, x = mod(t * m * .012 + w * .2, w + s * 3) - s * 1.5;
    g.save(); g.translate(x, hy + s * .1); g.rotate(Math.sin(t * .9) * .05);
    g.fillStyle = '#fff6e0'; g.beginPath(); g.moveTo(0, -s * 1.15); g.lineTo(s * .52, -s * .2); g.lineTo(0, -s * .2); g.moveTo(-s * .06, -s * .95); g.lineTo(-s * .06, -s * .2); g.lineTo(-s * .42, -s * .2); g.fill();
    g.fillStyle = '#2a0f6e'; g.beginPath(); g.moveTo(-s * .52, -s * .13); g.lineTo(s * .62, -s * .13); g.lineTo(s * .4, s * .1); g.lineTo(-s * .36, s * .1); g.fill(); g.restore();
  } },
};
