// Endlos-Runner auf der Mole: eine Möwe im Kapuzenpulli surft auf einer Tastatur. Läuft nahtlos und ohne Netz.
import { TAU, fill, mix, hash } from './kit.js';
import { kalkgrund } from './kalkgrund.js';

const INK = '#0b0d1c', WHITE = '#ffffff';
const { sin, cos, abs, min, max, floor, round, PI } = Math;
const ease = (v) => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); };
const D = 11, SPEED = 13, F = 5.2; // Abstand der Hindernisreihen, Tempo, Brennweite
/** Freie Spur einer Reihe (-1, 0, 1) und ob dort eine flache Kiste zum Springen steht */
const lane = (k) => floor(hash(k, 3) * 3) - 1;
const hurdle = (k) => hash(k, 7) < .38;
const HERO = .9; // Abstand der Möwe zur Kamera
const turn = (f) => (f - .38) / .34; // Spurwechsel zwischen zwei Reihen
const CARGO = [['#ff4d3d', '#c42a2a'], ['#ffb21f', '#cc7a10'], ['#19b5a5', '#0d7f78'], ['#7a5cff', '#4a34c4']];

function runner(g, w, h, t, [a, b]) {
  const s = t * SPEED, hz = h * .36, unit = min(w * .36, h * .27), cx = w / 2, lw = max(1.2, min(w, h) * .009);
  const k0 = floor(s / D), f = s / D - k0;
  const pos = lane(k0) + (lane(k0 + 1) - lane(k0)) * ease(turn(f)), lean = (lane(k0 + 1) - lane(k0)) * max(0, sin(PI * min(1, max(0, turn(f)))));
  const near = round((s + HERO) / D), dz = s + HERO - near * D, jump = hurdle(near) ? max(0, 1 - (dz / 4.1) ** 2) : 0;
  const cam = pos * .45;
  const P = (x, y, z) => { const q = F / (z + F); return [cx + (x - cam) * unit * 1.12 * q, hz + (h * 1.02 - hz) * q - y * unit * q, q]; };
  const quad = (c, pts, l = lw) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';

  // Abendhimmel, Sonne, Kalkgrund am Horizont
  fill(g, w, h, a);
  [.55, .3, .12].forEach((p, i) => { g.fillStyle = mix(a, '#ffb36b', .3 + i * .28); g.fillRect(0, hz * (1 - p), w, hz * p + 1); });
  g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(cx - cam * unit * .2 - unit * .5, hz * .86, unit * .42, 0, TAU); g.fill();
  g.save(); g.translate(cx - cam * unit * .25 + unit * .72, hz + unit * .02); g.scale(unit * .72, unit * .72); kalkgrund(g, .012, { base: true }); g.restore();
  // See mit Wellenstreifen, die auf uns zukommen
  g.fillStyle = '#1479d1'; g.fillRect(0, hz, w, h - hz);
  for (let i = 0; i < 26; i++) {
    const z = i * 2.6 - (s * .9 % 2.6), side = i % 2 ? 1 : -1; if (z < -3.5) continue;
    for (const o of [2.3, 4.4, 7.5, 12, 19]) { const [x, y, q] = P(side * (o + 1.2 * hash(floor(s * .9 / 2.6) + i, o)), 0, z); g.fillStyle = i % 3 ? '#4fb4f2' : '#d9f3ff'; g.beginPath(); g.ellipse(x, y, unit * .42 * q, unit * .045 * q, 0, 0, TAU); g.fill(); }
  }
  // Mole aus Planken
  const edge = 1.72, far = 75;
  quad('#c98a4b', [P(-edge, 0, -3.6), P(-edge, 0, far), P(edge, 0, far), P(edge, 0, -3.6)]);
  const plank = 1.5, off = s % (plank * 2);
  for (let i = 26; i >= -3; i--) { const z = i * plank * 2 - off; if (z + plank < -3.6) continue; quad('#e0a45f', [P(-edge, 0, max(-3.6, z)), P(-edge, 0, z + plank), P(edge, 0, z + plank), P(edge, 0, max(-3.6, z))], 0); }
  for (const x of [-.56, .56]) quad('#8f5a2a', [P(x - .025, 0, -3.6), P(x - .025, 0, far), P(x + .025, 0, far), P(x + .025, 0, -3.6)], 0);
  for (const x of [-edge, edge]) quad('#fff3d6', [P(x - .06, 0, -3.6), P(x - .06, 0, far), P(x + .06, 0, far), P(x + .06, 0, -3.6)], lw * .6);

  /** Quader auf einer Spur: Deckel, Seite, Front */
  const box = (x, z, bw, bh, deep, [c, dark]) => {
    const z0 = max(-3.4, z), z1 = z + deep; if (z1 < -3.3) return null;
    const A = P(x - bw, 0, z0), B = P(x + bw, 0, z0), C = P(x + bw, bh, z0), E = P(x - bw, bh, z0), Q = [P(x - bw, bh, z1), P(x + bw, bh, z1)], l = min(lw * 1.4, max(.6, lw * A[2] * 1.6));
    if (x > cam + bw) quad(dark, [A, P(x - bw, 0, z1), Q[0], E], l); else if (x < cam - bw) quad(dark, [B, P(x + bw, 0, z1), Q[1], C], l);
    if (E[1] > Q[0][1]) quad(mix(c, WHITE, .35), [E, C, Q[1], Q[0]], l);
    quad(c, [A, B, C, E], l);
    return { A, B, C, E, l };
  };
  const cap = (x, y, z, i) => { // Kronkorken statt Münzen
    const [X, Y, q] = P(x, y, z), r = unit * .15 * q, spin = abs(cos(t * 3.2 + i)); if (r < 1) return;
    g.fillStyle = '#ffd21f'; g.strokeStyle = INK; g.lineWidth = max(.6, lw * q * 1.2); g.beginPath(); g.ellipse(X, Y, r * max(.18, spin), r, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#fff3a8'; g.beginPath(); g.ellipse(X, Y, r * .55 * max(.12, spin), r * .55, 0, 0, TAU); g.fill();
  };
  const row = (k) => {
    const z = k * D - s, free = lane(k);
    // Schlangenlinie aus Kronkorken zur nächsten freien Spur
    const items = [];
    for (let i = 0; i < 5; i++) { const p = .14 + i * .16, zz = z + p * D; items.push([zz, () => cap((free + (lane(k + 1) - free) * ease(turn(p - HERO / D))) * 1.13, .34, zz, i)]); }
    for (const x of [-1, 0, 1]) {
      if (x === free) {
        if (hurdle(k)) items.push([z, () => { const o = box(x * 1.13, z - .3, .4, .4, .7, ['#c4783a', '#8a4d20']); if (o) { g.strokeStyle = INK; g.lineWidth = o.l; g.beginPath(); g.moveTo(...o.A); g.lineTo(...o.C); g.moveTo(...o.B); g.lineTo(...o.E); g.stroke(); } }]);
      } else if (hash(k, x + 20) < .8) items.push([z, () => {
        const c = CARGO[floor(hash(k, x + 40) * 4)], o = box(x * 1.13, z - .4, .5, 1.15, 5.2, c); if (!o || z < -2.6) return;
        g.strokeStyle = c[1]; g.lineWidth = max(.6, o.l * 1.3); g.beginPath();
        for (let i = 1; i < 7; i++) { const m = i / 7, X = o.A[0] + (o.B[0] - o.A[0]) * m; g.moveTo(X, o.A[1] + (o.E[1] - o.A[1]) * .1); g.lineTo(X, o.A[1] + (o.E[1] - o.A[1]) * .9); }
        g.stroke();
      }]);
    }
    return items;
  };
  const all = []; for (let k = k0 - 1; k < k0 + 6; k++) all.push(...row(k));
  all.sort((p, q) => q[0] - p[0]);
  for (const [z, draw] of all) if (z > HERO) draw();

  // Schatten und Möwe
  const X = pos * 1.13, [sx, sy, q] = P(X, 0, HERO), u = unit * q, bob = sin(t * 9) * .018;
  g.fillStyle = 'rgba(40,18,10,.35)'; g.beginPath(); g.ellipse(sx, sy, u * (.38 - .1 * jump), u * (.08 - .02 * jump), 0, 0, TAU); g.fill();
  g.save(); g.translate(sx, sy - u * (.1 + bob + jump * .82)); g.rotate(lean * .22); g.scale(u, u); g.strokeStyle = INK; g.lineWidth = .034;
  const shape = (c, path) => { g.beginPath(); path(); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); };
  // Tastatur-Board
  shape('#e8ecf5', () => g.roundRect(-.4, -.07, .8, .13, .05));
  g.fillStyle = '#3a4060'; for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) g.fillRect(-.355 + i * .08, -.045 + j * .045, .058, .03);
  // Füße, Schwanz, Körper im Hoodie, Flügel, Kopf mit Kapuze
  for (const e of [-1, 1]) shape('#ff8a1f', () => g.ellipse(e * .12, -.1, .075, .04, 0, 0, TAU));
  const flap = jump > 0 ? .55 * sin(t * 13) - .25 : .14 * sin(t * 4.5);
  for (const e of [-1, 1]) { g.save(); g.translate(e * .19, -.47); g.rotate(e * (.35 + flap)); shape(WHITE, () => { g.moveTo(0, -.09); g.quadraticCurveTo(e * .26, -.13, e * .4, .06); g.quadraticCurveTo(e * .2, .15, 0, .12); }); g.fillStyle = INK; g.beginPath(); g.moveTo(e * .4, .06); g.lineTo(e * .27, -.05); g.lineTo(e * .25, .1); g.fill(); g.restore(); }
  shape(b, () => { g.moveTo(-.2, -.12); g.bezierCurveTo(-.3, -.42, -.2, -.64, 0, -.64); g.bezierCurveTo(.2, -.64, .3, -.42, .2, -.12); });
  shape(WHITE, () => { g.moveTo(-.1, -.13); g.lineTo(0, -.03); g.lineTo(.1, -.13); });
  // Rückendruck: kleine Rakete
  g.fillStyle = WHITE; g.beginPath(); g.moveTo(0, -.47); g.lineTo(.05, -.38); g.lineTo(.05, -.27); g.lineTo(-.05, -.27); g.lineTo(-.05, -.38); g.fill(); g.fillStyle = '#ffd21f'; g.beginPath(); g.moveTo(-.035, -.25); g.lineTo(0, -.18); g.lineTo(.035, -.25); g.fill();
  const look = lean * .07;
  shape('#ff9d2e', () => { g.moveTo(look + .13, -.78); g.lineTo(look + .3, -.74); g.lineTo(look + .13, -.69); });
  shape(mix(b, INK, .18), () => g.ellipse(look, -.75, .19, .18, 0, 0, TAU));
  shape(b, () => { g.moveTo(look - .15, -.68); g.quadraticCurveTo(look - .15, -.95, look, -.97); g.quadraticCurveTo(look + .15, -.95, look + .15, -.68); g.quadraticCurveTo(look, -.6, look - .15, -.68); });
  g.restore();

  for (const [z, draw] of all) if (z <= HERO && z > -3) draw();

  // Zähler: gesammelte Kronkorken, jede Viertelstunde von vorn
  const n = floor((s % (SPEED * 900)) / D * 5), fs = max(9, min(w, h) * .085), txt = String(n).padStart(5, '0');
  g.font = `700 ${fs}px "DIN Alternate", "Avenir Next", system-ui, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'right';
  g.lineWidth = fs * .22; g.strokeStyle = INK; g.strokeText(txt, w - fs * .5, fs * .95); g.fillStyle = '#ffd21f'; g.fillText(txt, w - fs * .5, fs * .95);
  g.restore();
}

export default { runner: { name: 'Mole-Runner', colors: ['#5a2fc2', '#ff2f6e'], draw: runner } };
