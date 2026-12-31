// Werft-Presse: Eine Hydraulikpresse mit Gesicht drückt am Förderband alles platt. Meistens.
// Film: Jedes Ding j hat seine eigene Uhr f = t - j * D (0 = Band fährt an); alles folgt allein daraus.
// Mitgespielt (ganz unten): Das Band läuft durch, jeder Druck lässt die Presse fallen.
import { TAU, fill, mix, hash } from './kit.js';
import { kalkgrund } from './kalkgrund.js';
import { spielbar } from '../spiel.js';

const INK = '#0b0d1c', WHITE = '#ffffff', GOLD = '#ffd21f', STEEL = '#b9c7d6', FONT = '"DIN Alternate", "Avenir Next", system-ui, sans-serif';
const { sin, cos, abs, min, max, floor, exp, sqrt, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const D = 5, HIT = 1.6, TB = 2.92, UP = 3.5; // Takt, Berührung, Platzen, Anheben
const GAP = 1.9; // Abstand auf dem Band
const EASE = { s: ease, i: (v) => v * v, o: (v) => 1 - (1 - v) ** 2, l: (v) => v };
/** Stützstellen [Zeit, Wert, Übergang dorthin] */
const kf = (f, K) => {
  if (f <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (f < K[i][0]) { const [t0, v0] = K[i - 1], [t1, v1, e = 's'] = K[i]; return v0 + (v1 - v0) * EASE[e]((f - t0) / (t1 - t0)); }
  return K[K.length - 1][1];
};
const pop = (v) => (v <= 0 ? 0 : 1 - exp(-7 * v) * cos(13 * v)); // Aufploppen mit Überschwingen

/** Zeichenstift in Ding-Einheiten (y nach oben); W verformt jeden Punkt, die Kontur bleibt gleich dick. */
function pen(g, ox, oy, U, lw, W = (x, y) => [x, y]) {
  const p = (x, y) => { const r = W(x, y); return [ox + r[0] * U, oy - r[1] * U]; };
  const o = {
    g, p, U, lw,
    M: (x, y) => g.moveTo(...p(x, y)), L: (x, y) => g.lineTo(...p(x, y)),
    Q: (a, b, x, y) => g.quadraticCurveTo(...p(a, b), ...p(x, y)),
    C: (a, b, c, d, x, y) => g.bezierCurveTo(...p(a, b), ...p(c, d), ...p(x, y)),
    E(x, y, rx, ry = rx) { const k = .5523; o.M(x + rx, y); o.C(x + rx, y + ry * k, x + rx * k, y + ry, x, y + ry); o.C(x - rx * k, y + ry, x - rx, y + ry * k, x - rx, y); o.C(x - rx, y - ry * k, x - rx * k, y - ry, x, y - ry); o.C(x + rx * k, y - ry, x + rx, y - ry * k, x + rx, y); g.closePath(); },
    /** Kasten, unten mittig bei (x, y); n Knicke je Seite */
    B(x, y, w, h, n = 1) { o.M(x - w / 2, y); for (let i = 1; i <= n; i++) o.L(x - w / 2, y + h * i / n); for (let i = n; i >= 0; i--) o.L(x + w / 2, y + h * i / n); g.closePath(); },
    S(c, path, l = 1) { g.beginPath(); path(); g.closePath(); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = lw * l; g.stroke(); } },
    T(c, l, path) { g.beginPath(); path(); g.strokeStyle = c; g.lineWidth = lw * l; g.stroke(); },
  };
  return o;
}

/** Fliegende Teile: fallen vorn aus dem Bild oder landen mit einem Hüpfer auf dem Band. */
function bits(f, t0, seed, n, { x0 = .4, y0 = .12, sp = 1, up = [1.4, 3], front = .5, gap = 0, grav = 6.5 }, draw) {
  for (let i = 0; i < n; i++) {
    let u = f - t0 - gap * i; if (u <= 0) continue;
    const s = i % 2 ? 1 : -1, vx = s * (.35 + hash(seed, i) * sp), vy = up[0] + hash(seed + 3, i) * (up[1] - up[0]), sx = s * x0 * (.3 + .7 * hash(seed + 7, i)), rot = (hash(seed + 11, i) - .5) * 14;
    if (hash(seed + 17, i) < front) { const y = y0 + vy * u - grav / 2 * u * u; if (y > -2.4) draw(sx + vx * 1.15 * u, y, rot * u, 1 + min(1, u) * .55, i, 0); continue; }
    const T1 = (vy + sqrt(vy * vy + 2 * grav * y0)) / grav, v2 = vy * .34, T2 = 2 * v2 / grav; let y, m;
    if (u < T1) { y = y0 + vy * u - grav / 2 * u * u; m = u; } else if (u < T1 + T2) { const q = u - T1; y = v2 * q - grav / 2 * q * q; m = T1 + q * .5; } else { y = 0; m = T1 + T2 * .5; }
    draw(.95 * Math.tanh((sx + vx * .8 * m) / .95), max(0, y), rot * m, 1, i, max(0, u - T1));
  }
}
/** Tropfen, je Farbe in einem Pfad (spart Zeichenzeit); dry = Sekunden, bis Gelandetes weggetrocknet ist */
const drops = (n, f, t0, seed, cnt, opt, cols, r = .05, dry = 2.5) => {
  if (f > t0) for (let c = 0; c < cols.length; c++) n.S(cols[c], () => bits(f, t0, seed, cnt, opt, (x, y, a, s, i, rest) => {
    if (i % cols.length !== c || rest >= dry) return;
    const q = r * s * (.6 + .8 * hash(seed + 23, i)) * min(1, (dry - rest) * 1.5), fl = clamp(rest * 9); n.E(x, y + q * (1 - fl * .7), q * (1 + fl * .7), q * (1.25 - fl * .9));
  }), .6);
};
/** Lache auf dem Band mit Nasen, die vorn herunterlaufen */
const puddle = (n, amt, c, wide = .8, seed = 1) => {
  if (amt <= .01) return;
  for (let i = 0; i < 4; i++) { const x = (-.75 + i * .5 + .16 * hash(seed, i)) * wide * amt, l = (.06 + .13 * hash(seed + 5, i)) * amt; n.S(c, () => { n.M(x - .05, -.02); n.L(x - .045, -.05 - l); n.Q(x, -.13 - l, x + .045, -.05 - l); n.L(x + .05, -.02); }, .6); }
  n.S(c, () => n.E(0, -.015, wide * amt, .055), .6);
};
/** Glubschaugen: ängstlich zur Presse, danach schwindelig */
function eyes(o, x, y, gap, r, z, dead = z.f > TB) {
  const { g, U, lw } = o, flat = clamp(z.r * 1.25, .5, 1), under = ease((z.f - .5) / .5), scare = 1 + .22 * ease((z.f - .9) / .5) * (dead ? .3 : 1);
  for (const e of [-1, 1]) {
    const [X, Y] = o.p(x + e * gap, y), R = r * U * scare, a = z.f * 3 * e + e;
    for (const [c, d] of [[INK, lw * .4], [WHITE, -lw * .4]]) { g.beginPath(); g.ellipse(X, Y, R + d, R * flat + d, 0, 0, TAU); g.fillStyle = c; g.fill(); }
    const lx = dead ? cos(a) * .5 : -.5 * (1 - under), ly = dead ? sin(a) * .5 : -.25 - .25 * under;
    g.beginPath(); g.ellipse(X + lx * R, Y + ly * R * flat, R * (dead ? .3 : .44), R * (dead ? .3 : .44) * flat, 0, 0, TAU); g.fillStyle = INK; g.fill();
  }
}
const mouth = (o, x, y, s, z) => { // Angst-Mund, wird unter Druck zum Schrei
  const q = clamp((z.f - HIT) * 1.6), dead = z.f > TB; o.S(INK, () => o.E(x, y, s * (.8 + .5 * q), s * (dead ? .25 : .3 + .8 * q)), .3);
};

// Bauart: h Höhe, hp platt, hr Ruhehöhe danach, dehn Breite, bauch Wölbung, knick Knitterfalten, federn [Dämpfung, Frequenz], tons
const THINGS = {
  ente: {
    name: 'Gummiente', danach: 'quietscht nicht mehr', wort: 'quiiietsch', h: .84, hp: .13, hr: .4, dehn: .95, bauch: .55, federn: [3, 17], tons: 3.7, weich: 1,
    body(o, z) {
      const Y = '#ffd21f', q = .035 * clamp((z.f - HIT) * 3) * (z.f < UP + .6 ? 1 + sin(z.f * 14) : 0);
      o.S(Y, () => { o.M(-.4, .28); o.C(-.44, -.03, -.2, 0, .05, 0); o.C(.36, 0, .5, .12, .54, .5); o.C(.4, .4, .28, .4, .12, .4); o.C(-.1, .46, -.36, .5, -.4, .28); });
      o.S('#ffb21f', () => { o.M(-.02, .3); o.C(.0, .1, .3, .08, .38, .26); o.C(.26, .24, .24, .34, -.02, .3); }, .8);
      o.S(Y, () => o.E(-.14, .6, .24, .24));
      o.S('#ff7a1a', () => { o.M(-.3, .55); o.Q(-.46, .52 - q * 2, -.52, .5 - q * 2); o.Q(-.42, .43 - q * 2, -.28, .47); }, .9);
      o.S('#ff8f2a', () => { o.M(-.3, .6); o.Q(-.45, .6 + q, -.56, .55 + q); o.Q(-.42, .5, -.28, .51); }, .9);
      eyes(o, -.15, .68, .1, .085, z);
    },
    fly(n, z) { // Quietsch-Bögen
      const v = clamp((z.f - HIT) * 3) * clamp((3.1 - z.f) * 4); if (v > 0) for (let i = 0; i < 3; i++) { const u = (z.f * 1.7 + i / 3) % 1, R = .15 + u * .4; for (const s of [-1, 1]) n.T(WHITE, 1.7 * v * sin(u * PI), () => { n.M(s * (.62 + R * .5), .1 + z.H * .4 + R * .55); n.Q(s * (.62 + R * 1.05), .1 + z.H * .4, s * (.62 + R * .5), .1 + z.H * .4 - R * .4); }); }
    },
  },
  melone: {
    name: 'Melone', danach: 'jetzt Smoothie', wort: 'platsch', h: .84, hp: .1, hr: .17, dehn: .5, bauch: .45, federn: [6, 16], tons: 0.9, goo: '#ff3b4e', weich: .3,
    back(n, z) { puddle(n, ease((z.f - TB) * 2.4), '#ff3b4e', .86, z.j); },
    body(o, z) {
      if (z.f < TB) {
        o.S('#35b558', () => o.E(0, .42, .47, .42));
        for (const x of [-.8, -.4, 0, .4, .8]) o.T('#14703a', 2.6, () => { o.M(x * .3, .81); o.C(x * .62, .66, x * .62, .2, x * .3, .03); });
        const c = clamp((z.f - 2) / .9); // Risse
        if (c > 0) for (const s of [-1, 1]) o.S('#ff3b4e', () => { o.M(s * .1, .84); o.L(s * (.1 + .13 * c), .84 - .2 * c); o.L(s * (.1 + .05 * c), .84 - .3 * c); o.L(s * (.1 + .16 * c), .84 - .62 * c); o.L(s * .1, .84 - .36 * c); o.L(s * (.1 + .02 * c), .84 - .2 * c); }, .8);
        eyes(o, 0, .5, .14, .1, z); mouth(o, 0, .3, .07, z);
      } else {
        o.S('#ff3b4e', () => { o.M(-.46, 0); o.C(-.5, .9, -.2, .7, -.12, .78); o.C(0, .98, .1, .66, .2, .82); o.C(.34, .9, .5, .6, .46, 0); });
        for (const s of [-1, 1]) o.S('#35b558', () => { o.M(s * .52, .9); o.C(s * .3, .8, s * .28, .1, s * .5, 0); o.C(s * .64, .2, s * .64, .7, s * .52, .9); });
        eyes(o, 0, .75, .12, .09, z);
      }
    },
    fly(n, z) {
      drops(n, z.f, TB, z.j, 26, { sp: 1.7, up: [1.2, 4], front: .62 }, ['#ff3b4e', '#ff6b74', '#ff3b4e'], .065);
      if (z.f > TB) n.S(INK, () => bits(z.f, TB, z.j + 50, 14, { sp: 1.3, up: [1.5, 3.8], front: .3 }, (x, y, a, s) => n.E(x, y + .02, .02 * s, .032 * s)), 0);
      bits(z.f, TB, z.j + 90, 5, { sp: .9, up: [2, 3.4], front: .2 }, (x, y, a, s) => spun(n, x, y + .05, a, () => { n.S('#35b558', () => { n.M(-.12 * s, 0); n.Q(0, -.13 * s, .12 * s, 0); }, .8); n.S('#ff6b74', () => { n.M(-.08 * s, 0); n.Q(0, -.07 * s, .08 * s, 0); }, .4); }));
    },
  },
  drucker: {
    name: 'Drucker', danach: 'Papierstau behoben', wort: 'krrrtsch', h: .66, hp: .12, hr: .19, dehn: .22, bauch: .06, knick: .1, federn: [8, 20], tons: 14, weich: 0,
    kopf: (R, h) => [[HIT, h, 'i'], [1.68, h * .74, 'o'], [1.98, h * 1.35], [2.2, h * .46, 'i'], [2.52, h * 1.25], [TB, .12, 'i'], [UP, .12]],
    frei: (f, h) => kf(f, [[1.68, h], [1.69, h * .74], [1.9, h * .8, 'o'], [2.2, h * .8], [2.21, h * .46], [2.4, h * .54, 'o'], [TB, h * .54]]),
    schlag: [HIT, 2.2, TB],
    body(o, z) {
      o.S('#7d8aa5', () => { o.M(-.3, .5); o.L(-.36, .66); o.L(.36, .66); o.L(.3, .5); });
      o.S('#e8ecf5', () => o.B(0, 0, 1, .52, 5)); o.S('#c3cbdc', () => o.B(0, .38, 1, .14, 2));
      o.S('#2a3150', () => o.B(0, .07, .66, .13, 1), .8);
      const out = .1 + .08 * clamp((z.f - HIT) * 2); o.S(WHITE, () => { o.M(-.25, .14); o.L(.25, .14); o.L(.3, .14 - out); o.L(-.3, .14 - out); }, .8);
      o.S(z.f > HIT ? '#ff2f3e' : '#2fdc7a', () => o.E(.4, .45, .035), .6);
      eyes(o, -.02, .33, .13, .095, z);
    },
    fly(n, z) {
      for (const [k, t0] of [HIT + .05, 2.2, TB].entries()) drops(n, z.f, t0, z.j + k * 9, 3 + k * 3, { sp: 1.4, up: [1.4, 3.4], front: .6 }, ['#00b7ea', '#ff2fa0', '#ffd21f', INK], .05);
      for (let i = 0; i < 11; i++) { // Blätter flattern
        const u = z.f - [HIT + .05, 2.2, TB][i < 2 ? 0 : i < 5 ? 1 : 2] - .02 * i; if (u <= 0) continue;
        const s = i % 2 ? 1 : -1, x = s * (.35 + .62 * hash(z.j, i) * (1 - exp(-3 * u)) * 1.3) + .12 * sin(u * 4 + i), y = .3 + 1.15 * (.4 + hash(z.j + 2, i)) * (1 - exp(-4 * u)) - .62 * u; if (y < -2) continue;
        spun(n, x, y, .6 * sin(u * 3.4 + i * 2) * s, () => { const k = .55 + .45 * abs(cos(u * 2.6 + i)); n.S(WHITE, () => { n.M(-.12, -.16 * k); n.Q(0, -.2 * k, .12, -.16 * k); n.L(.12, .16 * k); n.Q(0, .12 * k, -.12, .16 * k); }, .7); n.T('#7d8aa5', .7, () => { for (const q of [-.05, .02, .09]) { n.M(-.07, q * k); n.L(.07, q * k); } }); });
      }
    },
  },
  dose: {
    name: 'Fischdosen', danach: 'fangfrisch entkommen', wort: 'plopp', h: .64, hp: .1, hr: .13, dehn: .28, bauch: .1, knick: .14, federn: [8, 18], tons: 6.2, goo: '#ffcf4a', weich: .1,
    back(n, z) { puddle(n, ease((z.f - TB) * 2), '#ffcf4a', .78, z.j); },
    body(o, z) {
      for (const [y, c] of [[0, '#1f6fe0'], [.32, '#e5333c']]) {
        o.S(STEEL, () => o.B(0, y, .98, .3, 4)); o.S(c, () => o.B(0, y + .055, .98, .18, 2), .7);
        o.S(WHITE, () => { o.M(-.4, y + .145); o.Q(-.28, y + .24, -.12, y + .145); o.L(-.04, y + .2); o.L(-.04, y + .09); o.L(-.12, y + .145); o.Q(-.28, y + .05, -.4, y + .145); }, .5);
        o.S(STEEL, () => o.B(0, y + .27, 1.04, .05), .7);
      }
      eyes(o, .24, .48, .11, .09, z);
    },
    fly(n, z) {
      drops(n, z.f, TB - .02, z.j, 10, { sp: 1.4, up: [1, 2.8], front: .6 }, ['#ffcf4a'], .05);
      bits(z.f, TB - .06, z.j + 30, 7, { sp: 1, up: [2.6, 4.4], front: .28, gap: .03 }, (x, y, a, s, i, rest) => {
        const flop = rest > 0 ? abs(sin(rest * 9 + i)) * exp(-rest * .8) : 0, d = i % 2 ? 1 : -1;
        spun(n, x, y + .06 + flop * .14, rest > 0 ? .5 * sin(rest * 9 + i) * exp(-rest * .8) : a * .35, () => {
          n.S(i % 3 ? '#8fd3ff' : '#ff9d2e', () => { n.M(d * .2 * s, 0); n.Q(d * .05 * s, .12 * s, -d * .1 * s, .01 * s); n.L(-d * .2 * s, .08 * s); n.L(-d * .2 * s, -.08 * s); n.L(-d * .1 * s, -.01 * s); n.Q(d * .05 * s, -.12 * s, d * .2 * s, 0); }, .8);
          n.S(WHITE, () => n.E(d * .11 * s, .02 * s, .03 * s), .4); n.S(INK, () => n.E(d * .12 * s, .02 * s, .012 * s), 0);
        });
      });
      bits(z.f, TB - .06, z.j + 71, 1, { sp: .4, up: [4.4, 4.6], front: 1 }, (x, y, a, s) => n.S(STEEL, () => n.E(x, y, .3 * s, .3 * s * max(.12, abs(cos(a * .8))))));
    },
  },
  pudding: {
    name: 'Wackelpudding', danach: 'wackelt trotzdem', wort: 'flubb', h: .84, hp: .09, hr: .36, dehn: .85, bauch: .5, federn: [1.5, 15], tons: 0.1, goo: '#8df04a', weich: 2.4,
    back(n, z) { const v = clamp((z.f - 2.4) * 2); n.S(WHITE, () => n.E(0, .0, .62 + .2 * v, .05)); },
    body(o, z) {
      o.S('#6fdc35', () => { o.M(-.5, .06); o.C(-.46, .4, -.4, .7, -.3, .76); o.C(-.2, .86, .2, .86, .3, .76); o.C(.4, .7, .46, .4, .5, .06); for (let i = 0; i < 5; i++) { const x = .5 - i * .2; o.Q(x - .1, -.05, x - .2, .06); } });
      for (const x of [-.3, -.1, .1, .3]) o.T('#46b31c', 1.4, () => { o.M(x, .1); o.Q(x * .92, .5, x * .68, .7); });
      o.S('#c9ff8f', () => { o.M(-.38, .3); o.Q(-.33, .62, -.22, .7); o.Q(-.26, .5, -.29, .3); }, 0);
      eyes(o, 0, .46, .14, .1, z); mouth(o, 0, .26, .06, z);
      if (z.f < HIT) { o.S('#ff2f4e', () => o.E(0, .87, .085)); o.T(INK, .9, () => { o.M(0, .94); o.Q(.02, 1.04, .1, 1.06); }); }
    },
    fly(n, z) {
      bits(z.f, HIT, z.j + 5, 1, { x0: .1, y0: .85, sp: .2, up: [2.7, 2.8], front: 1 }, (x, y, a, s) => n.S('#ff2f4e', () => n.E(x, y, .085 * s)));
      bits(z.f, TB - .05, z.j, 16, { sp: 1.5, up: [1.2, 3.4], front: .5 }, (x, y, a, s, i, rest) => { const q = (.05 + .06 * hash(z.j, i)) * s, w = rest > 0 ? .35 * exp(-rest * 2) * sin(rest * 20) : .2 * sin(a); n.S('#8df04a', () => n.E(x, y + q * .8, q * (1 - w), q * (1 + w)), .7); });
    },
  },
  tastatur: {
    name: 'Tastatur', danach: 'Esc ist entkommen', wort: 'klackerdiklack', h: .56, hp: .08, hr: .14, dehn: .16, bauch: 0, federn: [7, 22], tons: 8.5, weich: .1,
    keys(z, draw) { for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const i = r * 9 + c; draw(i, r, c, HIT + .1 + hash(z.j, i) * 1.25); } },
    body(o, z) {
      o.S('#3b2f7d', () => { o.M(-.6, 0); o.L(-.6, .1); o.L(-.52, .56); o.L(.52, .56); o.L(.6, .1); o.L(.6, 0); });
      o.S('#5a49b8', () => { o.M(-.6, .1); o.L(-.52, .56); o.L(.52, .56); o.L(.6, .1); }, .7);
      ['#ff2f4e', '#fff3d6', '#19c5b5'].forEach((col, m) => o.S(col, () => this.keys(z, (i, r, c, t0) => { if (z.f <= t0 && m === (i === 27 ? 0 : (i * 7) % 5 ? 1 : 2)) { const s = 1 - r * .035; o.B((c - 4) * .124 * s, .13 + r * .105, .1, .09); } }), .55));
      eyes(o, 0, .36, .16, .11, z);
    },
    fly(n, z) {
      this.keys(z, (i, r, c, t0) => bits(z.f, t0, z.j * 3 + i, 1, { x0: 0, sp: 0, y0: .3, up: i === 27 ? [4, 4.1] : [2, 3.9], front: i === 27 ? 1 : .5 }, (x, y, a, s) => {
        const d = (hash(i, z.j) - .5) * 2.1, X = x + (c - 4) * .11 + d * min(1.1, z.f - t0) * .8, q = (i === 27 ? .1 : .058) * s;
        spun(n, X, y + q, y > 0 ? a : 0, () => { n.S(i === 27 ? '#ff2f4e' : (i * 7) % 5 ? '#fff3d6' : '#19c5b5', () => n.B(0, -q, q * 2, q * 2), .7); if (i === 27) { n.g.fillStyle = WHITE; n.g.font = `700 ${q * n.U}px ${FONT}`; n.g.textAlign = 'center'; n.g.textBaseline = 'middle'; n.g.fillText('Esc', ...n.p(0, 0)); } });
      }));
    },
  },
  fax: {
    name: 'Fax-Gerät', danach: 'kein Anschluss mehr', wort: 'piiiep', h: .66, hp: .11, hr: .17, dehn: .24, bauch: .06, knick: .12, federn: [7, 18], tons: 11, weich: .05,
    body(o, z) {
      o.S('#ecd9a4', () => { o.M(-.56, 0); o.L(-.55, .2); o.L(-.56, .38); o.L(-.2, .5); o.L(.5, .56); o.L(.54, .4); o.L(.53, .2); o.L(.56, 0); });
      o.S('#4b5a4a', () => o.B(.2, .33, .5, .13), .7); eyes(o, .2, .33, .13, .1, z);
      for (let i = 0; i < 9; i++) o.S(i === 8 ? '#ff4d3d' : WHITE, () => o.B(.05 + (i % 3) * .13, .05 + floor(i / 3) * .065, .085, .045), .45);
      if (z.f < HIT) hoerer(o, -.33, .5, 0, 1);
      o.S(INK, () => o.B(-.32, .12, .36, .05), .4);
    },
    fly(n, z) {
      const L = kf(z.f, [[.2, .1], [HIT, .28], [TB, .95, 'i'], [3.4, 1.35, 'o']]), k = .16; // Papierzunge aus dem Schlitz
      const at = (v) => [-.32 - .06 * v + .07 * sin(v * 5 - z.f * 3) * v, .13 * min(1, z.r + .1) - v];
      n.S(WHITE, () => { for (let i = 0; i <= 8; i++) { const [x, y] = at(L * i / 8); n[i ? 'L' : 'M'](x - k, y); } for (let i = 8; i >= 0; i--) { const [x, y] = at(L * i / 8); n.L(x + k, y); } }, .8);
      n.T(INK, .8, () => { for (let v = L - .07, i = 0; v > .06; v -= .075, i++) { const [x, y] = at(v); n.M(x - .11, y); n.L(x - .11 + .22 * (.4 + .6 * hash(i, z.j)), y); } });
      bits(z.f, HIT, z.j, 1, { x0: .33, y0: .6, sp: .1, up: [3.3, 3.5], front: 1 }, (x, y, a, s) => { n.T(INK, 1.3, () => { n.M(-.4, z.H * .7); for (let i = 1; i < 22; i++) { const m = i / 22; n.L(-.4 + (x + .4) * m + .04 * cos(i * 2), z.H * .7 + (y - z.H * .7) * m + .04 * sin(i * 2)); } }); hoerer(n, x, y, a * .5 + 2 * (z.f - HIT), s); });
      bits(z.f, TB, z.j + 40, 7, { sp: 1.3, up: [1.8, 3.8], front: .5 }, (x, y, a, s, i) => spun(n, x, y + .06, a, () => (i % 2 ? n.S(STEEL, () => { for (let q = 0; q < 12; q++) { const R = (q % 2 ? .06 : .095) * s; n[q ? 'L' : 'M'](R * cos(q * PI / 6), R * sin(q * PI / 6)); } }, .7) : n.T(INK, 1.4, () => { n.M(-.12, 0); for (let q = 1; q < 7; q++) n.L(-.12 + q * .035, q % 2 ? .06 : -.06); }))));
    },
  },
  hirn: {
    name: 'Schwammhirn', danach: 'saugt sich wieder voll', wort: 'schlüüürf', h: .8, hp: .15, hr: .8, dehn: .8, bauch: .5, federn: [2.1, 12], tons: 2.4, goo: '#35b6ff', weich: 1.1,
    back(n, z) { puddle(n, kf(z.f, [[HIT + .1, 0], [TB, .9], [3.6, 1], [4.7, .25]]), '#35b6ff', .92, z.j); },
    body(o, z) {
      o.S('#ff86b3', () => { const N = 10; for (let i = 0; i <= N; i++) { const a = -.12 + i / N * (PI + .24), x = .48 * cos(a), y = .3 + .44 * sin(a), am = a - (PI + .24) / N / 2; if (!i) o.M(x, y); else o.Q(.64 * cos(am), .3 + .6 * sin(am), x, y); } o.C(-.46, .02, -.3, 0, -.2, .02); o.Q(0, -.02, .2, .02); o.C(.3, 0, .46, .02, .48, .25); });
      o.T('#c43a78', 1.9, () => { o.M(0, .76); o.Q(.05, .68, 0, .58); for (const s of [-1, 1]) { o.M(s * .12, .72); o.C(s * .3, .72, s * .1, .56, s * .3, .56); o.M(s * .5, .42); o.C(s * .4, .5, s * .34, .34, s * .27, .42); o.M(s * .4, .16); o.Q(s * .3, .24, s * .22, .14); } });
      o.S('#c43a78', () => { for (const [x, y, r] of [[-.4, .6, .03], [.4, .62, .035], [-.22, .66, .025], [.2, .64, .028], [.42, .3, .032], [-.42, .28, .035], [-.3, .08, .025], [.3, .07, .03], [0, .1, .028]]) o.E(x, y, r); }, 0);
      const back = z.f > 3.9; eyes(o, 0, .42, .13, .105, z, z.f > TB && !back);
      if (back) o.S('#7a1340', () => { o.M(-.1, .26); o.Q(0, .24, .1, .26); o.Q(0, .1, -.1, .26); }, .7); else mouth(o, 0, .23, .06, z);
    },
    fly(n, z) { // Strahlen zu beiden Seiten
      drops(n, z.f, HIT + .1, z.j, 40, { x0: .55, y0: .16, sp: 1.3, up: [.8, 2.6], front: .8, gap: .034 }, ['#35b6ff', '#bdeaff', '#35b6ff'], .055, 1);
    },
  },
  flasche: {
    name: 'Mate-Flasche', danach: 'Pfand ist weg', wort: 'klirrr', h: 1.06, hp: .09, hr: .12, dehn: .9, bauch: .35, federn: [8, 20], tons: 5.1, goo: '#ffe9a8', weich: .1,
    back(n, z) { puddle(n, kf(z.f, [[1.8, 0], [TB, .4], [3.3, 1, 'o']]), '#ffdf8a', .85, z.j); },
    body(o, z) {
      if (z.f < TB) {
        o.S('#a4561a', () => { o.M(-.23, 0); o.L(-.23, .5); o.C(-.23, .7, -.09, .7, -.09, .86); o.L(-.09, 1); o.L(.09, 1); o.L(.09, .86); o.C(.09, .7, .23, .7, .23, .5); o.L(.23, 0); });
        o.S('#e08f3a', () => { o.M(-.18, .52); o.Q(-.16, .64, -.1, .7); o.L(-.08, .68); o.Q(-.13, .62, -.14, .52); }, 0);
        o.S('#19a5c5', () => o.B(0, .1, .46, .38), .8); o.S(GOLD, () => o.E(0, .29, .165), .6);
        eyes(o, 0, .32, .08, .07, z); mouth(o, 0, .2, .035, z);
        if (z.f < HIT) o.S('#ff2f4e', () => { o.M(-.12, .98); o.L(-.1, 1.06); o.L(.1, 1.06); o.L(.12, .98); }, .8);
      } else for (let i = 0; i < 9; i++) { const x = -.36 + i * .09, q = .4 + .6 * hash(z.j, i); o.S(i % 3 ? '#a4561a' : '#e08f3a', () => { o.M(x - .06, 0); o.L(x + (hash(i, 2) - .5) * .06, q); o.L(x + .06, 0); }, .7); }
    },
    fly(n, z) {
      bits(z.f, HIT, z.j + 8, 1, { x0: .1, y0: 1, sp: .5, up: [2.2, 2.3], front: 1 }, (x, y, a, s) => spun(n, x, y, a, () => n.S('#ff2f4e', () => { n.M(-.12 * s, -.04); n.L(-.1 * s, .05 * s); n.L(.1 * s, .05 * s); n.L(.12 * s, -.04); }, .8)));
      if (z.f < 4.9) drops(n, z.f, HIT + .04, z.j, 40, { x0: .5, y0: max(.3, z.f < TB ? z.H : .3), sp: 1, up: [.3, 1.9], front: 1, gap: .032 }, ['#ffe9a8', WHITE], .062);
      bits(z.f, TB, z.j + 60, 16, { sp: 1.5, up: [1.5, 3.8], front: .5 }, (x, y, a, s, i) => spun(n, x, y + .04, a, () => n.S(i % 3 ? '#a4561a' : '#e08f3a', () => { n.M(-.07 * s, -.04 * s); n.L(.02, .09 * s); n.L(.07 * s, -.03 * s); }, .7)));
    },
  },
  handy: {
    name: 'Uralt-Handy', danach: 'Akku noch bei 97 %', wort: 'klonk', h: .92, tons: 999, sieg: 1, weich: 0,
    body(o, z) {
      const { g, U } = o, won = z.f > TB;
      o.S('#26407a', () => o.B(.15, .86, .1, .09), .9);
      o.S('#3d63b5', () => { o.M(-.27, .06); o.Q(-.3, .5, -.27, .86); o.Q(0, .98, .27, .86); o.Q(.3, .5, .27, .06); o.Q(0, -.04, -.27, .06); });
      o.S('#b8e04a', () => o.B(0, .47, .42, .32), .9);
      const px = (x, y, w, h) => { const [X, Y] = o.p(x, y); g.fillRect(X, Y, w * U, h * U); }; g.fillStyle = INK; // Pixelgesicht
      const lx = won ? 0 : -.02 * (1 - ease(z.f)), e = won ? .035 : .07;
      for (const s of [-1, 1]) px(s * .1 - .03 + lx, .7, .06, e);
      if (won) { px(-.12, .61, .035, .035); px(.085, .61, .035, .035); px(-.085, .575, .17, .035); } else px(-.09, .57, .18, .035);
      px(.12, .775, .06, .022);
      o.S(WHITE, () => { for (let i = 0; i < 12; i++) o.E(-.15 + (i % 3) * .15, .1 + floor(i / 3) * .092, .053, .03); }, .55);
    },
  },
  brot: {
    name: 'Schwarzbrot', danach: 'von vorgestern', wort: 'knack', h: .62, tons: 740, sieg: 1, weich: 0,
    body(o, z) {
      o.S('#7a4522', () => { o.M(-.52, .1); o.C(-.62, .55, -.42, .62, -.2, .62); o.L(.2, .62); o.C(.42, .62, .62, .55, .52, .1); o.Q(.5, 0, .4, 0); o.L(-.4, 0); o.Q(-.5, 0, -.52, .1); });
      o.S('#a8683a', () => { o.M(-.42, .44); o.C(-.3, .6, .3, .6, .42, .44); o.C(.3, .52, -.3, .52, -.42, .44); }, 0);
      o.S('#f0c27a', () => { for (let i = 0; i < 12; i++) o.E(-.44 + .88 * hash(i, 5), .06 + .1 * hash(i, 9), .028, .015); }, 0);
      eyes(o, 0, .32, .15, .1, z, false);
      if (z.f > TB) o.T(INK, 1.4, () => { o.M(-.1, .19); o.Q(0, .09, .1, .19); }); else o.T(INK, 1.4, () => { o.M(-.07, .16); o.L(.07, .16); });
    },
  },
};
function spun(n, x, y, a, fn) { const { g } = n, [X, Y] = n.p(x, y), [X0, Y0] = n.p(0, 0); g.save(); g.translate(X, Y); g.rotate(a); g.translate(-X0, -Y0); fn(); g.restore(); }
function hoerer(o, x, y, a, s) { spun(o, 0, 0, 0, () => { const c = cos(a), d = sin(a), m = (u, v) => [x + (u * c - v * d) * s, y + (u * d + v * c) * s]; o.S('#5b4a3a', () => { o.M(...m(-.24, -.02)); o.C(...m(-.26, .16), ...m(.26, .16), ...m(.24, -.02)); o.L(...m(.12, -.02)); o.Q(...m(.1, .06), ...m(0, .06)); o.Q(...m(-.1, .06), ...m(-.12, -.02)); }); }); }

// Reihenfolge: je Durchgang 9 zerdrückbare Dinge gemischt, dazwischen zweimal etwas Unzerstörbares
const SOFT = Object.keys(THINGS).filter((k) => !THINGS[k].sieg), CYC = SOFT.length + 2, orders = new Map();
const shuffled = (P, c, q) => { const L = [...P]; for (let i = L.length - 1; i > 0; i--) { const j = floor(hash(c, i + q) * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
function order(c) {
  if (!orders.has(c)) {
    if (orders.size > 40) orders.clear();
    const L = [...shuffled(SOFT.slice(0, 5), c, 0), ...shuffled(SOFT.slice(5), c, 20)]; // zwei Töpfe: nichts wiederholt sich kurz hintereinander
    L.splice(3 + floor(hash(c, 41) * 2), 0, 'handy'); L.splice(8 + floor(hash(c, 42) * 2), 0, 'brot');
    orders.set(c, L);
  }
  return orders.get(c);
}
const thing = (j) => { const c = floor(j / CYC); return THINGS[order(c)[j - c * CYC]]; };
const flatBefore = (j) => { const c = floor(j / CYC); let n = c * SOFT.length; for (let i = c * CYC; i < j; i++) if (!thing(i).sieg) n++; return n; };

const headKeys = (d, R) => [[-1, R], [1, R], [1.32, R + .1], ...(d.sieg
  ? [[HIT, d.h, 'i'], [2.7, d.h], [2.88, d.h + .34, 'o'], [3.08, d.h, 'i'], [3.2, d.h + .1, 'o'], [3.32, d.h, 'i'], [3.6, d.h]]
  : d.kopf ? d.kopf(R, d.h) : [[HIT, d.h, 'i'], [2.76, d.h * .55, 'o'], [TB, d.hp, 'i'], [UP, d.hp]]), [4.15, R + .04], [4.5, R], [9, R]];
function height(d, f, R) {
  if (d.sieg || f < HIT) return d.h * (d.sieg ? 1 : 1 + .012 * d.weich * sin(f * 5));
  if (f < UP) return min(kf(f, headKeys(d, R)), d.frei ? d.frei(f, d.h) : d.h);
  const u = f - UP; return max(d.hp * .8, min(kf(f, headKeys(d, R)), d.hr + (d.hp - d.hr) * exp(-d.federn[0] * u) * cos(d.federn[1] * u)));
}

/** Halle mit Blick auf Förde, Kran und Kalkgrund; steht still und wird zwischengespeichert. */
function hall(w, h, a, U, cx, by, lw, high) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), n = pen(g, cx, by, U, lw), hz = .42;
  g.lineJoin = g.lineCap = 'round'; fill(g, w, h, a);
  const half = cx / U + 2, dark = mix(a, INK, .3);
  g.fillStyle = mix(a, WHITE, .1); for (let x = -half; x < half; x += .5) g.fillRect(cx + (floor(x * 2) / 2) * U, 0, U * .25, h);
  const top = min(2.02, by / U - .12), win = () => { for (let i = -Math.ceil(half / 2.3); i <= half / 2.3; i++) { const x = i * 2.3; n.M(x - 1, 0); n.L(x - 1, top - .3); n.Q(x - 1, top, x - .7, top); n.L(x + .7, top); n.Q(x + 1, top, x + 1, top - .3); n.L(x + 1, 0); n.L(x - 1, 0); } };
  g.save(); g.beginPath(); win(); g.clip();
  fill(g, w, h, mix(a, WHITE, .84)); g.fillStyle = mix(a, '#ffe3a3', .95); g.fillRect(0, by - (hz + .5) * U, w, U);
  n.S('#ffb347', () => n.E(.42, hz + .16, .3), 0);
  const kran = (x, s, col) => { n.T(col, 3.4 * s, () => { n.M(x - .3 * s, hz); n.L(x - .22 * s, hz + .95 * s); n.M(x + .3 * s, hz); n.L(x + .22 * s, hz + .95 * s); n.M(x - .27 * s, hz + .4 * s); n.L(x + .27 * s, hz + .4 * s); }); n.S(col, () => n.B(x, hz + .92 * s, 1.5 * s, .1 * s), 0); n.T(col, 1.6 * s, () => { n.M(x - .7 * s, hz + 1 * s); n.L(x, hz + 1.3 * s); n.L(x + .7 * s, hz + 1 * s); n.M(x - .5 * s, hz + .92 * s); n.L(x - .5 * s, hz + .55 * s); }); };
  for (let i = -4; i <= 4; i++) if (i) kran(i * 2.3 + (i % 2 ? .2 : -.3), .8 + .2 * hash(i, 4), i % 2 ? '#e5533c' : mix(a, INK, .25));
  g.save(); g.translate(cx - .52 * U, by - (hz - .03) * U); g.scale(U * .98, U * .98); kalkgrund(g, .012, { base: true }); g.restore();
  g.fillStyle = '#1f8fe0'; g.fillRect(0, by - hz * U, w, hz * U + 1);
  g.restore();
  n.T(INK, 1.6, win);
  g.fillStyle = dark; g.fillRect(0, by + .1 * U, w, h);
  for (const s of [-1, 1]) { n.S(STEEL, () => n.B(s * .87, -.1, .17, high + .4)); n.S(WHITE, () => n.B(s * .87 - .035, .02, .03, high - .1), 0); } // Säulen
  return c;
}

/** Unbewegtes im Vordergrund als ein Bild: oben Querbalken mit Zylinder, unten Sockel mit Manometer */
function frame(w, h, b, U, cx, by, lw, { steel, beam, py, ph, pw, rG, gx, gy, x1, x2, sw, sy, ohne }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), n = pen(g, cx, by, U, lw), P = pen(g, cx, py, U, lw);
  g.lineJoin = g.lineCap = 'round';
  n.S(steel, () => n.B(0, beam - .06, .52, .2)); n.S(b, () => n.B(0, beam + .06, 2.02, .34));
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = WHITE; g.font = `700 ${U * .19}px ${FONT}`; if (!ohne) g.fillText('Wi maakt platt', ...n.p(0, beam + .225)); // beim Mitspielen stehen dort die Punkte
  for (const s of [-1, 1]) for (const y of [.15, .31]) n.S(GOLD, () => n.E(s * .92, beam + y, .025), .5);
  n.S(steel, () => n.B(0, beam + .4, .6, 1.4)); for (let i = 0; i < 5; i++) n.S(b, () => n.B(0, beam + .52 + i * .24, .68, .09), .8);
  P.S(steel, () => P.B(0, -ph / U - .1, pw / U + .1, ph / U + .1)); P.S(b, () => P.B(0, -.06, pw / U + .1, .06), .8);
  P.S(WHITE, () => P.E(gx, gy, rG)); g.lineCap = 'butt';
  const [GX, GY] = P.p(gx, gy); for (const [c, u, v] of [['#22b573', 0, .5], ['#ffb21f', .5, .78], ['#e5202a', .78, 1]]) { g.beginPath(); g.arc(GX, GY, rG * U * .74, PI * (.8 + 1.4 * u), PI * (.8 + 1.4 * v)); g.strokeStyle = c; g.lineWidth = rG * U * .24; g.stroke(); }
  P.S(INK, () => P.B((x1 + x2) / 2, -.1 - sy, sw, sy));
  return c;
}

/** Förderband, off = zurückgelegter Weg in Ding-Einheiten */
function band(g, n, w, h, U, cx, by, off) {
  const wide = cx / U + .3;
  g.save(); g.beginPath(); g.rect(0, by - U * .1, w, U * .4); g.clip();
  n.S('#5d6b86', () => n.B(0, -.07, wide * 2, .13)); n.S('#2c3553', () => n.B(0, -.22, wide * 2, .15));
  g.fillStyle = '#46536f'; g.beginPath(); for (let x = -floor(wide / .19) * .19 - .19 - (off % .19); x < wide; x += .19) { const [X, Y] = n.p(x, .06); g.moveTo(X, Y); g.lineTo(X + U * .06, Y); g.lineTo(X + U * .045, Y + U * .125); g.lineTo(X - U * .02, Y + U * .125); } g.fill();
  g.fillStyle = GOLD; for (let x = -floor(wide / .38) * .38 - .38 - (off % .38); x < wide; x += .38) { const [X, Y] = n.p(x, -.11); g.fillRect(X, Y, U * .19, U * .055); }
  g.restore();
}

function kolben(g, n, t, jx, H, hh, R, beam) {
  for (const s of [-1, 1]) g.lineCap = 'butt', n.T(INK, 3.2, () => { n.M(s * .5, beam + .1); n.C(s * (.95 + .1 * sin(t * 2)), beam - .15, s * (.95 - .2 * clamp((R - H) / R)), H + hh + .1, s * .52, H + hh * .7); }), g.lineCap = 'round';
  n.S('#e9f1f8', () => n.B(jx, H + hh - .03, .3, max(.1, beam - H - hh + .1))); n.S(STEEL, () => n.B(jx + .08, H + hh, .1, max(.05, beam - H - hh)), 0);
}
/** Pressenkopf mit Gesicht; liefert Y(v) = Höhe im gestauchten Kopf */
function stempel(g, up, { b, hw, hh, sq, k, goo, gooC, glee, strain, evil, lost, px, blink, hurt, pf, fall }) {
  if (goo) for (let i = 0; i < 6; i++) { const x = (-.5 + i * .2) * hw, l = (.08 + .2 * hash(k, i)) * goo; up.S(gooC, () => { up.M(x - .07, .02); up.L(x - .045 * goo, -l * .7); up.Q(x, -l * 1.5, x + .045 * goo, -l * .7); up.L(x + .07, .02); }, .6); }
  const Y = (v) => v / .56 * hh; // Kopfhöhe mit Stauchung
  up.S(b, () => { const x = .6 * hw, y = Y(.1), z = hh, r = .1; up.M(-x, y); up.L(-x, z - r); up.Q(-x, z, -x + r, z); up.L(x - r, z); up.Q(x, z, x, z - r); up.L(x, y); }, 1.25);
  up.S(mix(b, WHITE, .35), () => up.B(0, hh - .075, 1.0 * hw, .035), 0);
  up.S(GOLD, () => up.B(0, 0, 1.3 * hw, Y(.13)), 1.25);
  g.fillStyle = INK; for (let i = -3; i <= 3; i++) { g.beginPath(); up.M((i * .18 - .06) * hw, .015); up.L((i * .18 + .02) * hw, .015); up.L((i * .18 + .08) * hw, Y(.13) - .015); up.L((i * .18) * hw, Y(.13) - .015); g.fill(); }
  for (const s of [-1, 1]) {
    const x = s * .25 * hw, y = Y(.36), r = .125 * (1 + .22 * lost), ry = r * (1 - sq * .8); up.S(WHITE, () => up.E(x, y, r, ry));
    const pr = r * (.48 - .26 * lost + .05 * evil); up.S(INK, () => up.E(x + px * r * .45, y - ry * (.38 - .3 * lost), pr, pr), 0); up.S(WHITE, () => up.E(x + px * r * .45 + pr * .3, y - ry * (.38 - .3 * lost) + pr * .35, pr * .3), 0);
    const lid = max(blink, evil * .36, strain * .5) * (1 - lost); // Lid von oben
    if (lid > .02) { g.save(); g.beginPath(); up.E(x, y, r, ry); g.clip(); const yy = y + ry - 2 * ry * lid, tilt = s * .05 * evil; up.S(mix(b, INK, .15), () => { up.M(x - .2, y + .2); up.L(x + .2, y + .2); up.L(x + .2, yy + tilt * 1.4); up.L(x - .2, yy - tilt * 1.4); }); g.restore(); up.T(INK, 1, () => up.E(x, y, r, ry)); }
    if (glee > .5) { up.S(b, () => up.E(x, y, r * 1.12, ry * 1.12), 0); up.T(INK, 2, () => { up.M(x - r * .9, y - ry * .2); up.Q(x, y + ry * 1.3 * glee, x + r * .9, y - ry * .2); }); }
    up.T(INK, 2.3, () => { const br = y + ry + .025 - .04 * evil + .05 * lost - .0 * glee; up.M(x - .12, br + s * (.05 * lost - .045 * evil) * -1 + .01); up.L(x + .12, br + s * (.05 * lost - .045 * evil) + .01); });
  }
  const my = Y(.2), mw = (.17 + .05 * glee + .04 * strain - .06 * lost) * hw, sm = .05 * (1 - strain) * (1 - lost) + .02 * glee - .06 * lost, op = .025 + .03 * evil + .035 * strain + .05 * glee + .07 * lost;
  const lips = () => { up.M(-mw, my + sm * .8); up.Q(0, my - sm * .7 + (lost ? .05 : 0), mw, my + sm * .8); up.Q(mw * .8, my - sm * .7 - op * 1.3, 0, my - sm * .7 - op * 1.3); up.Q(-mw * .8, my - sm * .7 - op * 1.3, -mw, my + sm * .8); };
  up.S(INK, lips); g.save(); g.beginPath(); lips(); g.clip();
  const th = lost > .1 ? .035 : op * (.75 + .8 * strain); up.S(WHITE, () => up.B(0, my - sm * .7 - th, .6, th + .1), .3);
  up.T(INK, .7, () => { for (let i = -3; i <= 3; i++) { up.M(i * .07, my + .1); up.L(i * .07, my - .16); } if (strain > .1) { up.M(-.3, my - op * .6); up.L(.3, my - op * .6); } });
  if (hurt > .5) up.S(INK, () => up.B(.035, my - .14, .07, .26), 0); g.restore(); // Zahn weg
  if (hurt > .01) { // Risse, am nächsten Tag ein Pflaster
    const crack = (pts) => { const m = hurt * (pts.length - 1); up.T(INK, 2.1, () => { up.M(pts[0][0] * hw, Y(pts[0][1])); for (let i = 1; i < pts.length; i++) { const v = clamp(m - i + 1); if (v) up.L((pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * v) * hw, Y(pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * v)); } }); };
    crack([[.12, .13], [.2, .2], [.3, .17], [.42, .27], [.47, .25], [.58, .36]]); crack([[.42, .27], [.4, .38], [.47, .45], [.43, .54]]); crack([[-.3, .13], [-.38, .2], [-.34, .26], [-.5, .33]]); crack([[-.05, .56], [0, .48], [-.05, .42], [.02, .36]]);
  }
  if (pf > 0 && fall < 1.2) spun(up, .43, Y(.24) - 4 * fall * fall, .5 + fall * 3, () => { up.S('#ffd9b0', () => up.B(0, -.05 * pf, .3 * pf, .1 * pf), .9); up.S('#ffb98a', () => up.B(0, -.05 * pf, .1 * pf, .1 * pf), .6); });
  return Y;
}

function press(g, w, h, t, [a, b], st, item) {
  const lv = spiel.mitspielen(t, item);
  if (lv) return gespielt(g, w, h, t, a, b, st, lv);
  const U = min(w * .5, h * .36), cx = w / 2, by = h * (h > w * 1.4 ? .73 : .765), lw = max(1.1, U * .03);
  const k = floor(t / D), f = t - k * D, d = thing(k), R = clamp(by / U - .66, 1.16, 1.62);
  const steel = mix(b, INK, .42), top = R + .56, beam = top + .1;
  const py = by + U * .24, ph = h - py + lw, pw = min(w * .96, U * 2.1), fs2 = ph > U * .55, sh = ph / U * (fs2 ? .62 : .84);
  const rG = min(sh * .46, .3), gx = -pw / U / 2 + rG + .1, gy = -.1 - rG;
  const x1 = gx + rG + .09, x2 = pw / U / 2 - .08, sw = x2 - x1, sy = min(sh - .04, rG * 2);
  const key = [w, h, a, b].join();
  if (st.key !== key) { st.key = key; st.bg = hall(w, h, a, U, cx, by, lw, top); st.front = frame(w, h, b, U, cx, by, lw, { steel, beam, py, ph, pw, rG, gx, gy, x1, x2, sw, sy }); }
  const pos = k - 1 + ease(f / .9), u0 = f - .9, vel = f < .9 ? 6 * (f / .9) * (1 - f / .9) : 0; // Band ruckt eine Stelle weiter
  const lean = f < .9 ? vel * .07 : -.13 * exp(-3.6 * u0) * sin(13 * u0);
  const force = d.sieg ? kf(f, [[HIT, 0], [2.7, 1, 'l'], [2.88, 0, 'o'], [3.08, .5, 'i'], [3.6, 0]]) : kf(f, [[HIT, 0], [2.76, .7, 'l'], [TB, 1, 'i'], [UP - .1, 1], [UP + .1, 0]]);
  const H = kf(f, headKeys(d, R)), hits = d.sieg ? [HIT, 3.08] : d.schlag || [HIT, TB];
  let shake = 0; for (const [i, s] of hits.entries()) if (f > s) shake += (i ? .05 : .03) * exp(-8 * (f - s)) * sin(34 * (f - s));
  const n = pen(g, cx, by, U, lw);

  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';
  g.drawImage(st.bg, 0, 0);
  { // Wellen vor dem Tor
    g.fillStyle = '#8fd6ff'; g.beginPath(); for (let i = 0; i < 7; i++) for (let m = -floor(cx / U / 2.3 + .6); m <= cx / U / 2.3 + .6; m++) { const x = m * 2.3 + ((i * .37 + t * .05 * (1 + i % 3)) % 1.7) - .85, y = .1 + (i % 4) * .085; g.rect(cx + (x - .09) * U, by - y * U, U * .18, max(1, U * .022)); } g.fill();
  }
  shake = Math.round(shake * U); g.translate(0, shake);

  // Förderband
  band(g, n, w, h, U, cx, by, pos * GAP);
  const shade = clamp(1 - H / (R + .2)); n.S('#1b2140', () => n.E(0, -.01, .34 + .34 * shade, .025 + .022 * shade), 0);

  // Dinge auf dem Band
  const parts = [], reach = Math.ceil(cx / U / GAP + .55);
  for (let j = k + reach; j >= k - reach; j--) {
    if (j < 0) continue;
    const x = (j - pos) * GAP; if (abs(x) > cx / U + 1.3) continue;
    const e = thing(j), q = t - j * D, eh = height(e, q, R), r = eh / e.h, c = 1 - r, z = { f: q, j, r, H: eh, t };
    const shiver = q < HIT && q > -D * 2 ? .009 * clamp(1 + q / 6) * sin(t * 26 + j) : e.sieg && j === k ? .006 * force * sin(t * 37) : 0;
    const wob = (e.federn && e.weich || 0) * (e.federn && q > UP ? .05 * exp(-(e.federn[0]) * .5 * (q - UP)) : 0), hop = e.sieg && q > 4.1 ? abs(sin((q - 4.1) * 7)) * .13 * clamp(D + .9 - q) : 0;
    const L = lean * (.35 + .75 * (e.weich || 0)) * (.4 + .6 * r), soft = min(1.6, e.weich || 0);
    const W = (X, Y) => {
      const v = clamp(Y / e.h), y = Y * r + hop;
      const zig = e.knick ? 1 - abs((v * 5 % 2) - 1) * 2 : 0; // Knitterfalten
      return [X * (1 + (e.dehn || 0) * c + (e.bauch || 0) * sin(PI * v) * c + (e.knick || 0) * zig * min(1, c * 1.6)) + shiver + L * Y + wob * sin(v * 5 - t * 14) + soft * .02 * sin(v * 4 + t * 4) * v, y];
    };
    const o = pen(g, cx + x * U, by, U, lw, W), m = pen(g, cx + x * U, by, U, lw);
    e.back?.(m, z); e.body(o, z); if (e.fly) parts.push([e, m, z]);
  }

  // Kolben, Schläuche, Pressenkopf
  const won = d.sieg, sq = force * (won ? .2 + .02 * sin(t * 37) : .07) + (f > HIT ? .12 * exp(-7 * (f - HIT)) * cos(20 * (f - HIT)) * min(1, (f - HIT) / .06) : 0) - .05 * clamp((f - 1.32) * 4) * clamp((HIT - f) * 9), hh = .56 * (1 - sq), hw = 1 + sq * .45, jx = .007 * force * sin(t * 33);
  const up = pen(g, cx + jx * U, by - H * U, U, lw);
  kolben(g, n, t, jx, H, hh, R, beam);
  const bh = Math.ceil(by - (beam - .1) * U); if (bh > 0) g.drawImage(st.front, 0, 0, w, bh, 0, 0, w, bh);
  // Dampf beim Entlasten
  if (f > UP && f < UP + 1.2) n.S(WHITE, () => { for (let i = 0; i < 10; i++) { const v = (f - UP - i * .035) / .8; if (v > 0 && v < 1) n.E((i % 2 ? 1 : -1) * (.3 + .75 * EASE.o(v) * (.6 + .4 * hash(i, 1))), beam - .1 + .3 * v * hash(i, 2), .13 * sin(PI * sqrt(v))); } }, .6);

  let ago = 0; while (ago < 4 && !thing(max(0, k - ago)).sieg) ago++;
  const hurt = ago === 0 ? ease((f - 2.66) / .25) : ago < 3 ? 1 : ago === 3 ? 1 - ease(f / .8) : 0, lost = won ? ease((f - 2.5) / .25) * (1 - ease((f - 4.6) / .35)) : 0;
  const goo = d.goo && f > UP ? kf(f, [[UP, 0], [3.7, 1], [4.95, 0]]) : 0; // was am Stempel kleben bleibt
  const pf = ago === 1 ? pop((f - .35) * 1.4) : ago === 2 || ago === 3 ? 1 : 0, fall = ago === 3 ? max(0, f - .1) : 0;
  // Gesicht
  const glee = won ? 0 : ease((f - TB) / .2) * (1 - ease((f - 4.7) / .3)), strain = f > HIT - .1 ? clamp(force * 1.6) * (1 - glee) * (1 - lost) : 0, evil = ease((f - .8) / .3) * (1 - ease((f - UP) / .3)) * (1 - lost);
  const px = kf(f, [[0, -.2], [.15, .75], [.9, .1], [4.4, 0], [5, -.2]]), blink = sin(PI * clamp((f - .32) / .22)) * .9;
  const Y = stempel(g, up, { b, hw, hh, sq, k, goo, gooC: d.goo, glee, strain, evil, lost, px, blink, hurt, pf, fall });
  // Schweiß unter Last
  if (won) for (let i = 0; i < 6; i++) { const v = (f - 1.9 - i * .17) / .5; if (v > 0 && v < 1) { const s = i % 2 ? 1 : -1; up.S('#8fd6ff', () => up.E(s * (.6 + .35 * v), Y(.45) + .25 * v - .5 * v * v, .04 * sin(PI * v) + .012, .055 * sin(PI * v) + .012), .6); } }
  if (won) { bits(f, 2.72, k, 9, { x0: .5, y0: d.h + .1, sp: 1.3, up: [1, 2.6], front: 1 }, (x, y, r, s, i) => spun(n, x, y, r, () => n.S(i ? b : WHITE, () => (i ? (n.M(-.06 * s, -.04 * s), n.L(.01, .07 * s), n.L(.07 * s, -.03 * s)) : n.B(0, -.05 * s, .09 * s, .11 * s)), .8))); }

  // Anzeige: Zeiger, Tonnen, Name
  const sh0 = max(0, floor(py - lw * 2)); g.drawImage(st.front, 0, sh0, w, h - sh0, 0, sh0, w, h - sh0);
  const P = pen(g, cx, py, U, lw), [GX, GY] = P.p(gx, gy);
  const load = d.sieg ? 1 : clamp(.35 + .6 * d.tons / 14), peak = kf(f, d.sieg ? [[HIT, 0], [2.7, 1, 'i'], [9, 1]] : [[HIT, 0], [TB, 1, 'i'], [9, 1]]), prev = thing(max(0, k - 1)).tons * (1 - ease(f / .7));
  const tons = f < HIT ? prev : d.tons * peak, txt = (tons < 10 ? tons.toFixed(1).replace('.', ',') : String(Math.round(tons))) + ' t';
  g.lineCap = 'round'; const na = PI * (.8 + 1.4 * clamp(force * load * (d.sieg ? 1.12 : 1) + .015 * force * sin(t * 30), 0, 1.15)); g.beginPath(); g.moveTo(GX, GY); g.lineTo(GX + cos(na) * rG * U * .78, GY + sin(na) * rG * U * .78); g.strokeStyle = INK; g.lineWidth = lw * 1.8; g.stroke(); P.S(INK, () => P.E(gx, gy, rG * .16), 0);
  g.font = `700 ${min(sy * .88, sw * .29) * U}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = d.sieg && f > 2.2 ? '#ff5a4a' : GOLD; g.fillText(txt, ...P.p(x2 - .07, -.1 - sy * .48));
  const label = (x, y, mw, size, align) => { const s = f > TB + .2 ? d.danach : d.name; g.font = `700 ${min(size, mw / (s.length * .64))}px ${FONT}`; g.textAlign = align; g.fillStyle = WHITE; g.fillText(s, x, y); };
  if (fs2) label(cx, py + (.1 + sy + (ph / U - .1 - sy) * .48) * U, pw * .96, U * .2, 'center'); else if (w > U * 4.6) label(cx + pw / 2 + U * .2, py + ph * .46, w / 2 - pw / 2 - U * .3, U * .24, 'left');

  for (const [e, m, z] of parts) e.fly(m, z);

  // Geräuschwort
  const wt = won ? 2.72 : TB, wv = f > wt && f < wt + 1.15 ? pop((f - wt) * 1.3) * (1 - ease((f - wt - .9) / .25)) : 0;
  const wy = max(U * .29, by - (H + hh + .36) * U); // bleibt auf der Kachel im Bild
  if (wv > .02) {
    const s = d.wort + '!', W = Math.ceil(U * 2.3), HH = Math.ceil(U * .8);
    if (st.word !== st.key + s) { // Schrift mit dicker Kontur nur einmal zeichnen
      st.word = st.key + s; const c = st.wordImg = document.createElement('canvas'), q = c.getContext('2d'); c.width = W; c.height = HH; q.translate(W / 2, HH / 2); q.lineJoin = 'round'; q.textAlign = 'center'; q.textBaseline = 'middle';
      q.font = `700 ${min(U * .46, U * 1.85 / (s.length * .56))}px ${FONT}`; q.lineWidth = U * .11; q.strokeStyle = INK; q.strokeText(s, 0, 0); q.fillStyle = d.goo && d.goo !== '#ffcf4a' ? mix(d.goo, WHITE, .35) : GOLD; q.fillText(s, 0, 0);
    }
    g.save(); g.translate(cx, wy); g.rotate(-.1 + .04 * sin(f * 9)); g.scale(wv, wv); g.drawImage(st.wordImg, -W / 2, -HH / 2); g.restore();
  }
  g.translate(0, -shake);

  // Zähler: heute platt gemacht
  const cnt = flatBefore(k) + (f > TB && !d.sieg ? 1 : 0), fs = max(9, min(w, h) * .085), bump = d.sieg ? 1 : 1 + .3 * sin(PI * clamp((f - TB) / .35));
  if (w < U * 3.6) g.globalAlpha = 1 - clamp(wv * 1.4) * clamp((fs * 1.7 + U * .3 - wy) / U / .15); // weicht dem Geräuschwort
  g.font = `700 ${fs * bump}px ${FONT}`; g.textAlign = 'right'; g.lineWidth = fs * .24; g.strokeStyle = INK; const ct = String(cnt).padStart(5, '0'); g.strokeText(ct, w - fs * .5, fs * .95); g.fillStyle = GOLD; g.fillText(ct, w - fs * .5, fs * .95);
  g.restore();
}

/* ---------- Mitspielen: stetiges Band, ein Druck = ein Stempelschlag. schritt() rechnet ohne Browser ---------- */
const DT = 1 / 60, FALL = .1, HALT = .17, OBEN = .34, WIEDER = .24, VOR = .6, NACH = .68, HEIKEL = .38, ABSTAND = 1.4;
const BOESE = ['mine', 'handy', 'brot'];
const tempo = (tau) => .72 + .017 * tau + .018 * max(0, tau - 75);
const hoehe = (key) => (key === 'mine' ? .72 : THINGS[key].h);

export function neueRunde(n) {
  const r = { n, tau: 0, tot: 0, total: 0, best: 0, leben: 3, serie: 0, weg: 0, dinge: [], k: 0, boese: 4, boeseNr: 0, beutel: [], u: 9, H: 9, von: 9, Z: 0, puffer: 0, ev: [], platt: 0, gehauen: 0, gesehen: 0, warum: '' };
  nachlegen(r); return r;
}
/** Neue Dinge rechts anstellen: gute aus gemischten Beuteln, ab und zu etwas, das man liegen lässt */
function nachlegen(r) {
  let x = r.dinge.length ? r.dinge[r.dinge.length - 1].x : null;
  while (x === null || x < 9) {
    const k = r.k++, iv = max(.55, 2.15 - .023 * r.tau);
    x = x === null ? 1.1 : x + max(ABSTAND, tempo(r.tau) * iv * (.85 + .35 * hash(r.n, k + 500)));
    let key; const bad = k === r.boese;
    if (bad) { key = BOESE[r.boeseNr++ % 3]; r.boese += 3 + floor(hash(r.n, k + 900) * (k < 20 ? 4 : 3)); }
    else {
      if (!r.beutel.length) r.beutel = k ? shuffled(SOFT, r.n + k, 7) : [...shuffled(SOFT.filter((q) => q !== 'ente'), r.n, 7), 'ente'];
      key = r.beutel.pop();
    }
    r.dinge.push({ k, key, bad, x, tp: 0, weg: false, perfekt: false });
  }
}
const sag = (r, art, x, text, d) => r.ev.push({ t: r.tau, art, x, text, key: d?.key });
/** Das Ding, das gerade unter dem Stempel liegt */
const unterm = (r) => r.dinge.find((d) => !d.tp && d.x <= (d.bad ? HEIKEL : VOR) && d.x >= -(d.bad ? HEIKEL : NACH));
function schaden(r, warum) {
  r.leben--; r.serie = 0; r.aua = r.tau; r.warum = warum;
  if (!r.leben) { r.tot = r.tau; r.totH = r.H; }
}

/** Ein Rechenschritt von 1/60 s */
export function schritt(r, druck) {
  r.tau += DT; if (r.tot) return;
  const R = 1.5, v = tempo(r.tau); r.v = v; r.weg += v * DT;
  for (const d of r.dinge) d.x -= v * DT;
  r.puffer = druck ? .16 : max(0, r.puffer - DT);
  if (r.puffer > 0 && r.u >= WIEDER) { r.von = min(R, r.H); r.u = 0; r.puffer = 0; r.schlag = false; }
  r.u += DT;
  if (!r.schlag && r.u <= FALL + DT / 2) {
    // Wohin fällt er? Auf den Treffer platt, auf alles bloß Angeschnittene nur obendrauf
    const d = unterm(r), rand_ = d ? null : r.dinge.find((q) => !q.tp && abs(q.x) < 1);
    r.ziel = d || null; r.Z = d ? (d.bad ? hoehe(d.key) * .85 : THINGS[d.key].hp) : rand_ ? hoehe(rand_.key) : .03;
    const m = clamp(r.u / FALL); r.H = r.von + (r.Z - r.von) * m * m;
    if (r.u >= FALL - DT / 2) {
      r.schlag = true; r.H = r.Z; r.tSchlag = r.tau;
      if (d && d.bad) { d.tp = r.tau; r.gehauen++; r.knall = r.tau; r.letzt = d.key; sag(r, 'autsch', d.x, { mine: 'BUMM!', handy: 'KLONK!', brot: 'KNACK!' }[d.key], d); r.u = HALT; r.von = r.Z; schaden(r, d.key); }
      else if (d) {
        d.tp = r.tau; r.platt++; r.serie++; r.letzt = d.key; d.perfekt = abs(d.x) <= max(.17, v * .1);
        const p = d.perfekt ? 25 : 10; r.total += p; sag(r, d.perfekt ? 'perfekt' : 'platt', d.x, d.perfekt ? 'PERFEKT!' : THINGS[d.key].wort + '!', d);
        if (r.serie % 5 === 0) { r.total += 50; r.tSerie = r.tau; }
      }
    }
  } else if (r.u < HALT) r.H = r.Z;
  else { const m = ease((r.u - HALT) / (OBEN - HALT)); r.H = r.u >= OBEN ? 9 : r.Z + (R - r.Z) * m; }
  for (const d of r.dinge) if (!d.tp && !d.weg && d.x < -(d.bad ? HEIKEL : NACH)) {
    d.weg = true;
    if (!d.bad) { sag(r, 'vorbei', d.x, 'VERPASST!', d); schaden(r, 'vorbei'); if (r.tot) break; } else r.gesehen++;
  }
  while (r.dinge.length && r.dinge[0].x < -9) r.dinge.shift();
  if (r.ev.length > 12) r.ev.shift();
  nachlegen(r);
}
const spiel = spielbar({ name: 'presse', tasten: 'a', knopf: 'Pressen', neu: neueRunde, schritt: (r, ein) => schritt(r, ein.druck), wieder: 2 });

/* ---------- Grafik zum Mitspielen ---------- */
const back = (v) => { v = clamp(v) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
/** Schrift mit dicker Kontur, passt sich in die Breite ein */
function schrift(g, s, x, y, size, col, mw, align = 'center') {
  g.font = `700 ${size}px ${FONT}`; const m = g.measureText(s).width; if (m > mw) { size *= mw / m; g.font = `700 ${size}px ${FONT}`; }
  g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .22; g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
}
/** Rotes Blinklicht: daran erkennt man, was liegen bleiben muss */
function warnlicht(o, y, t) {
  const an = sin(t * 11) > -.2, { g, U } = o, [X, Y] = o.p(0, y + .09);
  g.fillStyle = `rgba(255,30,40,${an ? .34 : .12})`; g.beginPath(); g.arc(X, Y, U * (an ? .25 : .18), 0, TAU); g.fill();
  if (an) o.T('#ff2030', 1.6, () => { for (let i = 0; i < 5; i++) { const a = PI * (.05 + i * .225); o.M(.14 * cos(a), y + .09 + .14 * sin(a)); o.L(.24 * cos(a), y + .09 + .24 * sin(a)); } });
  o.S(an ? '#ff1f30' : '#8d1020', () => { o.M(-.085, y + .045); o.C(-.085, y + .2, .085, y + .2, .085, y + .045); });
  o.S(STEEL, () => o.B(0, y, .23, .055), .8);
  if (an) o.S(WHITE, () => o.E(-.028, y + .125, .018, .028), 0);
}
function mine(o, t) {
  for (let i = 0; i < 7; i++) { const a = -.25 + i * (PI + .5) / 6, c = cos(a), s = sin(a); o.T(INK, 3.4, () => { o.M(c * .25, .32 + s * .25); o.L(c * .42, .32 + s * .42); }); o.S(STEEL, () => o.E(c * .43, .32 + s * .43, .042), .7); }
  o.S('#2b2f45', () => o.E(0, .32, .32)); o.S('#59607f', () => o.E(-.13, .46, .075, .05), 0);
  for (const s of [-1, 1]) { o.S(WHITE, () => o.E(s * .11, .35, .075, .065), .7); o.S(INK, () => o.E(s * .095, .34, .032), 0); o.T(INK, 2.4, () => { o.M(s * .2, .47); o.L(s * .04, .41); }); }
  o.T(WHITE, 1.3, () => { o.M(-.11, .17); o.L(-.055, .21); o.L(0, .17); o.L(.055, .21); o.L(.11, .17); });
}
/** Explosion/Aufschlag als Stern */
const zacken = (n, x, y, R, col, rot) => n.S(col, () => { for (let i = 0; i < 18; i++) { const a = rot + i * PI / 9, r = i % 2 ? R * .55 : R; n[i ? 'L' : 'M'](x + r * cos(a), y + r * sin(a)); } }, .8);
/** Kleiner Pressenkopf als Lebensanzeige */
function leben(g, x, y, s, b, heil) {
  g.fillStyle = heil ? b : '#59607a'; g.strokeStyle = INK; g.lineWidth = s * .12; g.beginPath(); g.rect(x - s / 2, y - s * .4, s, s * .8); g.fill(); g.stroke();
  g.fillStyle = heil ? GOLD : '#3a3f55'; g.fillRect(x - s / 2, y + s * .17, s, s * .2);
  g.strokeStyle = INK; g.lineWidth = s * .1; g.beginPath();
  if (heil) { g.fillStyle = INK; for (const q of [-1, 1]) g.fillRect(x + q * s * .2 - s * .07, y - s * .2, s * .14, s * .2); }
  else for (const q of [-1, 1]) { const X = x + q * s * .2, Y = y - s * .1, d = s * .11; g.moveTo(X - d, Y - d); g.lineTo(X + d, Y + d); g.moveTo(X + d, Y - d); g.lineTo(X - d, Y + d); g.stroke(); }
}
/** Der Geist, den die Presse aufgibt */
function geist(g, up, b) {
  g.globalAlpha *= .9;
  up.S('#eef8ff', () => { up.M(-.34, .16); up.C(-.4, .7, .4, .7, .34, .16); up.Q(.36, -.02, .44, -.1); up.Q(.26, -.04, .2, -.14); up.Q(.1, 0, 0, -.1); up.Q(-.1, .02, -.2, -.14); up.Q(-.26, -.04, -.42, -.06); up.Q(-.34, .02, -.34, .16); });
  for (const s of [-1, 1]) up.T(INK, 1.8, () => { up.M(s * .2, .3); up.Q(s * .12, .38, s * .05, .3); });
  up.T(INK, 1.8, () => { up.M(-.1, .17); up.Q(0, .09, .1, .17); });
  up.T(INK, 4.2, () => up.E(0, .74, .2, .055)); up.T(GOLD, 2.4, () => up.E(0, .74, .2, .055));
}

function gespielt(g, w, h, t, a, b, st, r) {
  const eng = w / 2 / min(w * .5, h * .36) < 2.1, U = eng ? min(w * .42, h * .36) : min(w * .5, h * .36), cx = eng ? max(w * .37, U * .9) : w / 2; // schmal: Presse links, mehr Vorschau
  const by = h * (h > w * 1.4 ? .73 : .765), lw = max(1.1, U * .03), R = clamp(by / U - .66, 1.16, 1.62);
  const steel = mix(b, INK, .42), top = R + .56, beam = top + .1;
  const py = by + U * .24, ph = h - py + lw, pw = min(w * .96, U * 2.1), fs2 = ph > U * .55, sh = ph / U * (fs2 ? .62 : .84);
  const rG = min(sh * .46, .3), gx = -pw / U / 2 + rG + .1, gy = -.1 - rG;
  const x1 = gx + rG + .09, x2 = pw / U / 2 - .08, sw = x2 - x1, sy = min(sh - .04, rG * 2);
  const key = ['live', w, h, a, b].join();
  if (st.key !== key) { st.key = key; st.bg = hall(w, h, a, U, cx, by, lw, top); st.front = frame(w, h, b, U, cx, by, lw, { steel, beam, py, ph, pw, rG, gx, gy, x1, x2, sw, sy, ohne: true }); }
  const tau = r.tau, s = r.tot ? tau - r.tot : -1, aus = s >= 0, n = pen(g, cx, by, U, lw), links = -cx / U, rechts = (w - cx) / U;
  const seit = r.tSchlag === undefined ? 9 : tau - r.tSchlag, aua = r.aua === undefined ? 9 : tau - r.aua, knall = r.knall === undefined ? 9 : tau - r.knall;

  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';
  g.drawImage(st.bg, 0, 0);
  g.fillStyle = '#8fd6ff'; g.beginPath(); for (let i = 0; i < 7; i++) for (let m = -floor(cx / U / 2.3 + .6); m <= rechts / 2.3 + .6; m++) { const x = m * 2.3 + ((i * .37 + t * .05 * (1 + i % 3)) % 1.7) - .85, y = .1 + (i % 4) * .085; g.rect(cx + (x - .09) * U, by - y * U, U * .18, max(1, U * .022)); } g.fill();
  const wumms = knall < .5 ? .09 * exp(-7 * knall) * sin(50 * knall) : seit < .4 ? .035 * exp(-10 * seit) * sin(40 * seit) : aus && s > .42 && s < 1.1 ? .08 * exp(-8 * (s - .42)) * sin(40 * (s - .42)) : 0;
  const shake = Math.round(wumms * U); g.translate(0, shake);
  band(g, n, w, h, U, cx, by, r.weg);
  // Zielmarke: Mitte = perfekt
  for (const q of [-1, 1]) n.S(GOLD, () => { n.M(q * .15, -.2); n.L(q * .24, -.07); n.L(q * .08, -.07); }, .7);

  let H = min(R, r.H), kippe = 0;
  if (aus) { const m = clamp(s / .42), h0 = min(R, r.totH); H = s < .42 ? h0 + (.04 - h0) * m * m : .04 + .22 * abs(sin((s - .42) * 8)) * exp(-4 * (s - .42)); kippe = .16 * ease((s - .35) / .25); }
  const shade = clamp(1 - H / (R + .2)); n.S('#1b2140', () => n.E(0, -.01, .34 + .34 * shade, .025 + .022 * shade), 0);

  // Dinge auf dem Band
  const parts = [];
  for (let i = r.dinge.length - 1; i >= 0; i--) {
    const d = r.dinge[i], x = d.x; if (x > rechts + .8 || x < links - 1.3) continue;
    const e = THINGS[d.key], u = d.tp ? tau - d.tp : -1, o0 = pen(g, cx + x * U, by, U, lw);
    // Bricht die Presse zusammen, fegt sie alles Ganze unter sich vom Band
    const weg = aus && s > .25 && abs(x) < .95 && (!d.tp || d.bad) ? s - .25 : 0; if (weg > 1.2) continue;
    g.save(); if (weg) g.translate((x < 0 ? -1 : 1) * weg * U * 1.4, (5 * weg * weg - 1.6 * weg) * U);
    if (d.bad) { // Warnpalette
      o0.S(GOLD, () => o0.B(0, -.05, .92, .09), .8);
      for (let q = -3; q <= 2; q++) o0.S(INK, () => { o0.M(q * .14, -.045); o0.L(q * .14 + .07, -.045); o0.L(q * .14 + .12, .035); o0.L(q * .14 + .05, .035); }, 0);
    }
    if (d.key === 'mine') {
      if (u < 0) { const o = pen(g, cx + x * U, by, U, lw, (X, Y) => [X, Y + .012 * sin(t * 20 + d.k)]); mine(o, t); warnlicht(o, .68, t); }
      g.restore(); continue; // nach dem Knall bleibt nur die Palette
    }
    const platt = u >= 0 && !d.bad, q = platt ? (d.key === 'ente' ? HIT + .35 + u : TB + u) : clamp(1.55 - x * .9, .2, 1.55); // eigene Uhr wie im Film
    let eh = e.h;
    if (platt) { const [fd, ff] = e.federn; eh = u < HALT - FALL ? e.hp : max(e.hp * .8, e.hr + (e.hp - e.hr) * exp(-fd * u) * cos(ff * u)); if (d.key === r.letzt && d.tp === r.tSchlag && r.u < OBEN) eh = min(eh, max(e.hp, H)); }
    else if (d === r.ziel && !d.tp && r.u < HALT) eh = min(e.h, max(e.hp || e.h, H));
    const rr = eh / e.h, c = 1 - rr, z = { f: q, j: d.k, r: rr, H: eh, t }, soft = min(1.6, e.weich || 0);
    const shiver = u >= 0 ? 0 : .007 * clamp(1 - x / 2) * sin(t * 26 + d.k);
    const wob = platt ? (e.weich || 0) * .05 * exp(-e.federn[0] * .5 * u) : 0, lean = u < 0 ? .02 * soft * sin(t * 6 + d.k) : 0;
    const W = (X, Y) => {
      const v = clamp(Y / e.h), y = Y * rr, zig = e.knick ? 1 - abs((v * 5 % 2) - 1) * 2 : 0;
      return [X * (1 + (e.dehn || 0) * c + (e.bauch || 0) * sin(PI * v) * c + (e.knick || 0) * zig * min(1, c * 1.6)) + shiver + lean * Y + wob * sin(v * 5 - t * 14) + soft * .02 * sin(v * 4 + t * 4) * v, y];
    };
    const o = pen(g, cx + x * U, by, U, lw, W), m = pen(g, cx + x * U, by, U, lw);
    if (platt) e.back?.(m, z); e.body(o, z); if (platt && u < 3 && e.fly) parts.push([e, m, z]);
    if (d.bad) warnlicht(o0, e.h + .08, t);
    g.restore();
  }

  // Kolben und Pressenkopf
  const ab = clamp(1 - H / R), sq = aus ? .14 * exp(-3 * max(0, s - .42)) * (s > .42) + .05 : seit < .5 ? .14 * exp(-12 * seit) * cos(24 * seit) + (r.u < HALT ? .05 : 0) : 0;
  const hh = .56 * (1 - sq), hw = 1 + sq * .45, jx = aus ? 0 : aua < .5 ? .05 * exp(-6 * aua) * sin(45 * aua) : 0;
  const up = pen(g, cx + jx * U, by - H * U, U, lw);
  kolben(g, n, t, jx, aus ? H + .1 * ease(s / .5) : H, hh, R, beam);
  const bh = Math.ceil(by - (beam - .1) * U); if (bh > 0) g.drawImage(st.front, 0, 0, w, bh, 0, 0, w, bh);
  const weh = 3 - r.leben, freu = !aus && seit < .7 && aua > .7 && r.letzt && !BOESE.includes(r.letzt);
  const gooC = r.letzt && THINGS[r.letzt]?.goo, goo = !aus && gooC && seit > .2 && seit < 1.4 ? 1 - (seit - .2) / 1.2 : 0;
  g.save(); if (kippe) { const [X, Y] = up.p(0, .2); g.translate(X, Y); g.rotate(kippe); g.translate(-X, -Y); }
  const stumpf = aus ? 1 : aua < .9 ? 1 - ease((aua - .6) / .3) : 0;
  const Y = stempel(g, up, { b, hw, hh, sq: max(0, sq), k: r.platt, goo, gooC, glee: freu ? ease(seit / .1) * (1 - ease((seit - .5) / .2)) : 0, strain: !aus && r.u < HALT ? ab : 0, evil: !aus && !stumpf && !freu && r.dinge.some((d) => !d.tp && !d.bad && d.x > -.3 && d.x < .9) ? 1 : 0,
    lost: stumpf, px: aus ? 0 : .7, blink: sin(PI * clamp((t % 3.7) / .22)) * .9, hurt: [0, .55, 1, 1][weh], pf: weh >= 2 ? 1 : 0, fall: 0 });
  if (knall < 1.3 && r.letzt === 'mine') { g.globalAlpha = .75 * (1 - ease((knall - .7) / .6)); for (const [x, y, q] of [[-.36, .14, .13], [.33, .42, .12], [.12, .08, .09], [-.2, .48, .08]]) up.S('#2b2f45', () => up.E(x, Y(y), q, q * .8), 0); g.globalAlpha = 1; }
  if (aus && s > .5) for (const q of [-1, 1]) { const x = q * .25 * hw, y = Y(.36); up.S(WHITE, () => up.E(x, y, .13)); up.T(INK, 2.6, () => { up.M(x - .07, y - .07); up.L(x + .07, y + .07); up.M(x - .07, y + .07); up.L(x + .07, y - .07); }); }
  g.restore();

  // Vorderplatte mit Manometer
  const sh0 = max(0, floor(py - lw * 2)); g.drawImage(st.front, 0, sh0, w, h - sh0, 0, sh0, w, h - sh0);
  const P = pen(g, cx, py, U, lw), [GX, GY] = P.p(gx, gy), na = PI * (.8 + 1.4 * (aus ? .02 * sin(t * 3) * sin(t * 1.3) + .02 : clamp(ab * .9)));
  g.beginPath(); g.moveTo(GX, GY); g.lineTo(GX + cos(na) * rG * U * .78, GY + sin(na) * rG * U * .78); g.strokeStyle = INK; g.lineWidth = lw * 1.8; g.stroke(); P.S(INK, () => P.E(gx, gy, rG * .16), 0);
  const tons = r.letzt ? THINGS[r.letzt]?.tons || 0 : 0, txt = aus ? '0,0 t' : (tons < 10 ? tons.toFixed(1).replace('.', ',') : String(Math.round(tons))) + ' t';
  g.font = `700 ${min(sy * .88, sw * .29) * U}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = GOLD; g.fillText(txt, ...P.p(x2 - .07, -.1 - sy * .48));

  for (const [e, m, z] of parts) e.fly(m, z);
  // Knall
  const boom = r.ev.findLast((e) => e.art === 'autsch');
  if (boom && tau - boom.t < .7) {
    const u = tau - boom.t, x = boom.x, q = ease(u / .12) * (1 - ease((u - .35) / .35));
    if (boom.key === 'mine') { zacken(n, x, .3, .9 * q, '#ff4d1f', u); zacken(n, x, .3, .62 * q, '#ffb21f', -u * 2); zacken(n, x, .3, .34 * q, '#fff3b0', u * 3); }
    else zacken(n, x, hoehe(boom.key), .5 * q * (1 - u), WHITE, u * 2);
    if (boom.key === 'mine') bits(u, 0, 77, 12, { sp: 1.8, up: [1.8, 3.8], front: .6 }, (X, Yy, ro, sz) => n.S('#2b2f45', () => n.B(x + X, Yy, .07 * sz, .06 * sz), .6));
  }
  if (aus) { // Schrauben, Feder, Qualm, Geist
    if (s > .42) bits(s, .42, 33, 9, { x0: .5, y0: .45, sp: 1.3, up: [1.6, 3.2], front: .3 }, (x, y, ro, sz, i) => spun(n, x, y + .06, ro, () => (i % 3 ? n.S(STEEL, () => n.E(0, 0, .055 * sz)) : n.T(STEEL, 2.4, () => { n.M(-.12, 0); for (let q = 1; q < 7; q++) n.L(-.12 + q * .04, q % 2 ? .07 : -.07); }))));
    if (s > .5) for (let i = 0; i < 7; i++) { const u = (s * .55 + i / 7) % 1; n.g.globalAlpha = .8 * (1 - u); n.S('#dfe6f2', () => n.E(.46 + .12 * sin(i * 3 + u * 4) + u * .2, .45 + u * 1.1, .05 + .11 * u), .5); n.g.globalAlpha = 1; }
    if (s > .9) {
      // steigt neben der Presse auf (schmal: rechts), bleibt aber unter der Schrift
      const m = ease((s - .9) / 1.4), platz = (by - min(h * .12, w * .12) * 4.4) / U, gs = clamp((platz - .25) / .85, .5, .8), x = m * (eng ? min(1.05, rechts - .45) : -min(1.15, cx / U - .42)), y = .25 + m * (clamp(platz - .85 * gs, .15, 1.3) - .25) + .05 * sin(t * 2.2);
      g.save(); geist(g, pen(g, cx + x * U + .03 * U * sin(t * 1.4), by - y * U, U * gs, lw), b); g.restore();
    }
  }
  g.translate(0, -shake);

  const fs = max(11, min(w, h) * .12), klein = fs * .62;
  if (!aus) {
    const hop = seit < .3 ? 1 + .25 * sin(PI * seit / .3) : 1;
    schrift(g, String(r.total), fs * .4, fs * .75, fs * 1.15 * hop, GOLD, w * .4, 'left');
    for (let i = 0; i < 3; i++) leben(g, w - fs * .5 - i * klein * 1.35, fs * .6, klein * (i === r.leben && aua < .6 ? 1 + .9 * (1 - aua / .6) : 1), b, i < r.leben);
    if (r.serie > 1) schrift(g, `SERIE ${r.serie}`, fs * .4, fs * 1.65, klein, WHITE, w * .4, 'left');
    // Wort zum letzten Schlag, Serienbonus
    const e = r.ev[r.ev.length - 1], wy = max(fs * 2.35, by - (R + .05) * U);
    if (e && tau - e.t < .8) {
      const u = tau - e.t, col = { perfekt: GOLD, platt: WHITE, autsch: '#ff5a4a', vorbei: '#ff5a4a' }[e.art], sc = pop(u * 2.5) * (1 - ease((u - .6) / .2));
      if (sc > .02) schrift(g, e.text, w / 2, wy, U * .34 * sc, col, w * .92);
    }
    const se = r.tSerie === undefined ? 9 : tau - r.tSerie; if (se < 1) schrift(g, '+50 SERIE!', w / 2, wy + U * .34, U * .24 * pop(se * 2.5), '#8fffb0', w * .9);
    // Anleitung auf der Vorderplatte
    const gut = unterm(r), boese = r.dinge.find((d) => d.bad && !d.tp && d.x > -.35 && d.x < 2.4);
    let z = null, col = WHITE, grund = INK;
    if (boese && r.gesehen + r.gehauen < 2) { z = ['ROTES LICHT:', 'NICHT PRESSEN!']; grund = '#d3121f'; }
    else if (r.platt < 2 && gut && !gut.bad) { z = ['JETZT!']; col = INK; grund = GOLD; }
    else if (r.platt < 3 && tau < 12) z = ['PRESSEN, WENN', 'ES DRUNTER IST'];
    if (z) {
      const y0 = max(py, by + U * .16), hoch = h - y0, zw = w > h * 1.2 && z.length > 1 ? [z.join(' ')] : z, size = min(hoch / (zw.length + .25), w * .14);
      g.fillStyle = grund; g.fillRect(0, y0, w, hoch);
      zw.forEach((q, i) => { g.font = `700 ${size}px ${FONT}`; const k = min(1, w * .94 / g.measureText(q).width); g.font = `700 ${size * k}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(q, w / 2, y0 + hoch / 2 + (i - (zw.length - 1) / 2) * size * 1.02); });
    } else if (r.letzt) {
      const d = THINGS[r.letzt], name = !d ? 'Seemine' : seit > .5 ? d.danach : d.name, mw = fs2 ? pw * .96 : w / 2 - pw / 2 - U * .3;
      if (fs2 || (!eng && w > U * 4.6)) schrift(g, name, fs2 ? cx : cx + pw / 2 + U * .2, fs2 ? py + (.1 + sy + (ph / U - .1 - sy) * .48) * U : py + ph * .46, U * .2, WHITE, mw, fs2 ? 'center' : 'left');
    }
  } else { // Endbild: oben, damit unten Platz bleibt
    const v = back(clamp((s - 1) / .4));
    if (v > 0) {
      const th = min(h * .12, w * .12), y0 = th * .9;
      schrift(g, 'AUSGEPRESST!', w / 2, y0, th * v, '#ff5a4a', w * .94);
      schrift(g, String(r.total), w / 2, y0 + th * 1.5, th * 2 * v * (1 + .03 * sin(t * 4)), GOLD, w * .9);
      const rek = r.hoch ? 'REKORD!' : `${r.platt} PLATT · REKORD ${max(r.best, r.total)}`;
      schrift(g, rek, w / 2, y0 + th * 2.9, th * (r.hoch ? .95 * (1 + .08 * sin(t * 7)) : .65) * v, r.hoch ? '#8fffb0' : WHITE, w * .94);
    }
  }
  g.restore();
}

export default { presse: { name: 'Werft-Presse', spiel, colors: ['#0c8391', '#ff5722'], draw: press } };
