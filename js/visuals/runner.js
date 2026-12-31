// Endlos-Runner auf der Mole: eine Möwe im Kapuzenpulli surft auf einer Tastatur. Läuft nahtlos und ohne Netz.
import { TAU, fill, mix, hash } from './kit.js';
import { kalkgrund } from './kalkgrund.js';
import { spielbar, DT } from '../spiel.js';

const INK = '#0b0d1c', WHITE = '#ffffff';
const { sin, cos, abs, min, max, floor, round, sign, exp, PI } = Math;
const FONT = '"DIN Alternate", "Avenir Next", system-ui, sans-serif';
const ease = (v) => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); };
const D = 11, SPEED = 13, F = 5.2; // Abstand der Hindernisreihen, Tempo, Brennweite
/** Freie Spur einer Reihe (-1, 0, 1) und ob dort eine flache Kiste zum Springen steht */
const lane = (k) => floor(hash(k, 3) * 3) - 1;
const hurdle = (k) => hash(k, 7) < .38;
const HERO = .9; // Abstand der Möwe zur Kamera
const turn = (f) => (f - .38) / .34; // Spurwechsel zwischen zwei Reihen
const CARGO = [['#ff4d3d', '#c42a2a'], ['#ffb21f', '#cc7a10'], ['#19b5a5', '#0d7f78'], ['#7a5cff', '#4a34c4']];

/* ---------- Mitspielen: eigene Reihen, live gerechnet. Gezeichnet mit denselben Kisten, Containern und Kronkorken wie der Film ---------- */
export const LANG = 4.2, SPRUNG = .72; // Länge eines Containers, Dauer eines Sprungs
export const tempo = (tau) => 10 + min(12, tau * .1);
// Sekunden von Reihe zu Reihe: fällt stetig, nach gut zwei Minuten kommt kein Mensch mehr mit
const TAKT = [[0, 2.2], [10, 1.8], [25, 1.4], [45, 1.08], [70, .84], [100, .66], [140, .5], [200, .34]];
const takt = (tau) => { const i = TAKT.findIndex(([x]) => x > tau); if (i < 0) return TAKT.at(-1)[1]; const [a, u] = TAKT[max(0, i - 1)], [b, v] = TAKT[i]; return b > a ? u + (v - u) * max(0, tau - a) / (b - a) : u; };
export const hoehe = (r) => (r.j < 0 ? 0 : 4 * (r.j / SPRUNG) * (1 - r.j / SPRUNG));

export function neueRunde(n) {
  const r = { n, tau: 0, tot: 0, total: 0, best: 0, s: 0, pos: 0, spur: 0, ziel: 0, lean: 0, j: -1, puffer: 0, k: 0, reihen: [], kron: [], ev: [], treffer: null };
  bauen(r); return r;
}
/** Reihen bis zum Horizont nachlegen. r.weg ist die Spur, auf der es immer weitergeht: dort steht nie ein Container. */
function bauen(r) {
  while (!r.reihen.length || r.reihen.at(-1).z < r.s + 80) {
    const k = r.k++, H = (i) => hash(r.n % 9973 + i * .71, k + i * 17), alt = r.reihen.at(-1);
    const an = alt ? r.tau + (alt.z - r.s - HERO) / tempo(r.tau) : 0, T = takt(an);
    const z = alt ? alt.z + T * tempo(an + T) * (k === 1 ? 1.25 : 1) : HERO + 32; // die erste Reihe kommt nach gut 3 s
    const vor = alt ? alt.weg : 0, tall = [0, 0, 0], low = [0, 0, 0];
    let weg = vor;
    if (k === 1) weg = H(1) < .5 ? -1 : 1; // wer nichts tut, steht jetzt vor dem Container
    else if (k > 1 && H(1) < .75) { const ziele = [-1, 0, 1].filter((x) => x !== vor && (abs(x - vor) === 1 || T > 1.05)); weg = ziele[floor(H(2) * ziele.length)]; }
    const frei = [-1, 0, 1].filter((x) => x !== weg);
    const farbe = (x) => 1 + floor(H(x + 8) * 4);
    if (k === 0) { const x = H(3) < .5 ? -1 : 1; tall[x + 1] = farbe(x); }
    else if (k === 1) tall[1] = farbe(0);
    else {
      const eine = k < 6 ? frei[floor(H(4) * 2)] : null; // am Anfang bleiben zwei Spuren frei
      for (const x of frei) {
        if ((eine === null || x === eine) && H(x + 5) < min(.92, .55 + k * .012)) tall[x + 1] = farbe(x);
        else if (k >= 3 && H(x + 12) < .45) low[x + 1] = 1;
      }
      const eng = T < .95 && alt.low[alt.weg + 1]; // zwei Sprünge dicht hintereinander gibt es nicht
      if (!eng && (k === 2 || H(15) < .28)) low[weg + 1] = 1;
      if (!eng && k > 5 && H(16) < .1) { tall.fill(0); low.fill(1); } // Kistenwand: springen
    }
    r.reihen.push({ k, z, tall, low, weg });
    // Kronkorken wie im Film: Schlangenlinie von der freien Spur zur nächsten
    if (alt) { const d = z - alt.z, a = min(.5, (LANG + .5) / d); for (let i = 0; i < 5; i++) { const p = .14 + i * .17; r.kron.push({ z: alt.z + p * d, x: vor + (weg - vor) * ease((p - a) / .34), t: 0 }); } }
    else for (let i = 0; i < 4; i++) r.kron.push({ z: HERO + 9 + i * 4.5, x: 0, t: 0 });
  }
  while (r.reihen.length > 2 && r.reihen[0].z + LANG < r.s - 6) r.reihen.shift();
  while (r.kron.length && r.kron[0].z < r.s - 4) r.kron.shift();
  while (r.ev.length && r.tau - r.ev[0].t > 2) r.ev.shift();
}
/** Fährt neben uns gerade ein Container auf dieser Spur? */
const belegt = (r, x) => r.reihen.some((q) => q.tall[x + 1] && r.s + HERO >= q.z && r.s + HERO < q.z + LANG);

export function schritt(r, ein) {
  r.tau += DT; if (r.tot) return;
  const alt = r.s + HERO; r.s += tempo(r.tau) * DT; const hier = r.s + HERO;
  if (ein.richtung === 'links') r.ziel = max(-1, r.ziel - 1);
  if (ein.richtung === 'rechts') r.ziel = min(1, r.ziel + 1);
  if (ein.a || ein.richtung === 'hoch') r.puffer = .2;
  if (r.puffer > 0 && r.j < 0) { r.j = 0; r.puffer = 0; }
  r.puffer -= DT;
  if (r.j >= 0) { r.j += DT * (ein.runter || ein.richtung === 'runter' ? (r.schnell = 3) : r.schnell || 1); if (r.j >= SPRUNG) { r.j = -1; r.schnell = 0; } }
  // Spur für Spur zum Ziel; neben einem Container wird nur angelehnt und gewechselt, sobald er vorbei ist
  let lehne = 0;
  if (r.ziel !== r.spur) { const d = sign(r.ziel - r.spur), x = r.spur + d; if (belegt(r, x)) lehne = d * .16; else if (abs(r.pos - x) <= 1.5) r.spur = x; }
  const soll = r.spur + lehne, vor = r.pos; r.pos += (soll - r.pos) * .27; if (abs(soll - r.pos) < .004) r.pos = soll;
  r.lean += (max(-1, min(1, (r.pos - vor) * 6)) - r.lean) * .35;
  for (const c of r.kron) if (!c.t && c.z <= hier && c.z > alt - 1.5 && abs(c.x - r.pos) < .65) { c.t = r.tau; r.total += 10; r.ev.push({ t: r.tau, e: 'kron' }); }
  for (const q of r.reihen) {
    if (q.durch || hier < q.z + .3) continue; // ein Wimpernschlag Gnade
    q.durch = true;
    for (let i = 0; i < 3; i++) if (abs(r.pos - (i - 1)) < .5 && (q.tall[i] || (q.low[i] && hoehe(r) < .2))) {
      r.tot = r.tau; r.treffer = { k: q.k, i, hoch: hoehe(r), tall: !!q.tall[i] }; r.s = q.z - HERO; return;
    }
    r.total += 50; r.ev.push({ t: r.tau, e: 'reihe' });
  }
  bauen(r);
}
const spiel = spielbar({ name: 'runner', tasten: 'kreuz', knopf: 'Springen', neu: neueRunde, schritt });

/** Die Möwe von vorn, platt an der Scheibe (Maß wie beim Surfen: 1 = Höhe) */
function vorn(g, b, t, A) {
  const shape = (c, path, l = .03) => { g.beginPath(); path(); g.closePath(); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
  const zapp = .05 * sin(t * 2.3) + .25 * exp(-A * 5) * sin(A * 30);
  for (const e of [-1, 1]) { g.save(); g.translate(e * .2, -.02); g.rotate(e * (-.25 + zapp)); shape(WHITE, () => { g.moveTo(0, -.12); g.quadraticCurveTo(e * .3, -.3, e * .55, -.14); g.lineTo(e * .42, -.06); g.lineTo(e * .53, .03); g.lineTo(e * .38, .06); g.lineTo(e * .44, .15); g.quadraticCurveTo(e * .2, .17, 0, .14); }); g.restore(); }
  for (const e of [-1, 1]) shape('#ff8a1f', () => { g.moveTo(e * .1, .3); g.lineTo(e * .3, .43); g.lineTo(e * .22, .43); g.lineTo(e * .2, .48); g.lineTo(e * .13, .43); g.lineTo(e * .06, .46); });
  shape(b, () => g.ellipse(0, .1, .27, .29, 0, 0, TAU));
  shape(WHITE, () => g.ellipse(0, .2, .14, .14, 0, 0, TAU), .022);
  shape(b, () => g.ellipse(0, -.22, .27, .24, 0, 0, TAU));
  shape(WHITE, () => g.ellipse(0, -.2, .205, .185, 0, 0, TAU), .022);
  const zu = (t + .3) % 2.7 < .13;
  g.strokeStyle = INK; g.lineCap = 'round';
  for (const e of [-1, 1]) {
    const x = e * .085, y = -.26;
    if (zu) { g.lineWidth = .026; g.beginPath(); g.moveTo(x - .05, y); g.lineTo(x + .05, y); g.stroke(); continue; }
    g.lineWidth = .017; g.beginPath(); for (let i = 0; i <= 30; i++) { const p = i / 30 * TAU * 1.7 + e * t * 4, q = .006 + i / 30 * .052; g[i ? 'lineTo' : 'moveTo'](x + cos(p) * q, y + sin(p) * q); } g.stroke();
  }
  // plattgedrückter Schnabel und Zunge
  shape('#ff5a7a', () => g.ellipse(.05 + .012 * sin(t * 3), -.075, .045, .07, -.25, 0, TAU), .02);
  shape('#ff9d2e', () => g.ellipse(0, -.15, .13, .065, 0, 0, TAU));
  g.fillStyle = INK; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * .035, -.165, .012, .016, 0, 0, TAU); g.fill(); }
}

function runner(g, w, h, t, [a, b], st, item) {
  const lv = spiel.mitspielen(t, item), ab = lv && lv.tot ? lv.tau - lv.tot : -1;
  const s = lv ? lv.s : t * SPEED, hz = h * .36, unit = min(w * .36, h * .27), cx = w / 2, lw = max(1.2, min(w, h) * .009);
  const k0 = floor(s / D), f = s / D - k0;
  const pos = lv ? lv.pos : lane(k0) + (lane(k0 + 1) - lane(k0)) * ease(turn(f)), lean = lv ? lv.lean : (lane(k0 + 1) - lane(k0)) * max(0, sin(PI * min(1, max(0, turn(f)))));
  const near = round((s + HERO) / D), dz = s + HERO - near * D, jump = lv ? (ab < 0 ? hoehe(lv) : lv.treffer.hoch * (1 - ease(ab / .4))) : hurdle(near) ? max(0, 1 - (dz / 4.1) ** 2) : 0;
  const cam = pos * .45;
  const P = (x, y, z) => { const q = F / (z + F); return [cx + (x - cam) * unit * 1.12 * q, hz + (h * 1.02 - hz) * q - y * unit * q, q]; };
  const quad = (c, pts, l = lw) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';
  if (ab >= 0 && ab < .5) g.translate(sin(ab * 70) * unit * .06 * (1 - ab * 2), 0);

  // Abendhimmel, Sonne, Kalkgrund am Horizont
  fill(g, w, h, a);
  [.55, .3, .12].forEach((p, i) => { g.fillStyle = mix(a, '#ffb36b', .3 + i * .28); g.fillRect(0, hz * (1 - p), w, hz * p + 1); });
  g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(cx - cam * unit * .2 - unit * .5, hz * .86, unit * .42, 0, TAU); g.fill();
  g.save(); g.translate(cx - cam * unit * .25 + unit * .72, hz + unit * .02); g.scale(unit * .72, unit * .72); kalkgrund(g, .012, { base: true }); g.restore();
  // See mit Wellenstreifen, die auf uns zukommen
  g.fillStyle = '#1479d1'; g.fillRect(0, hz, w, h - hz);
  const sm = s * .9 + max(0, ab) * 1.3; // nach dem Aufprall rollt die See weiter
  for (let i = 0; i < 26; i++) {
    const z = i * 2.6 - (sm % 2.6), side = i % 2 ? 1 : -1; if (z < -3.5) continue;
    for (const o of [2.3, 4.4, 7.5, 12, 19]) { const [x, y, q] = P(side * (o + 1.2 * hash(floor(sm / 2.6) + i, o)), 0, z); g.fillStyle = i % 3 ? '#4fb4f2' : '#d9f3ff'; g.beginPath(); g.ellipse(x, y, unit * .42 * q, unit * .045 * q, 0, 0, TAU); g.fill(); }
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
  const kiste = (x, z) => { const o = box(x * 1.13, z, .4, .4, .7, ['#c4783a', '#8a4d20']); if (o) { g.strokeStyle = INK; g.lineWidth = o.l; g.beginPath(); g.moveTo(...o.A); g.lineTo(...o.C); g.moveTo(...o.B); g.lineTo(...o.E); g.stroke(); } };
  const container = (x, z, lang, c, rippen) => {
    const o = box(x * 1.13, z, .5, 1.15, lang, c); if (!o || !rippen) return;
    g.strokeStyle = c[1]; g.lineWidth = max(.6, o.l * 1.3); g.beginPath();
    for (let i = 1; i < 7; i++) { const m = i / 7, X = o.A[0] + (o.B[0] - o.A[0]) * m; g.moveTo(X, o.A[1] + (o.E[1] - o.A[1]) * .1); g.lineTo(X, o.A[1] + (o.E[1] - o.A[1]) * .9); }
    g.stroke();
  };
  const row = (k) => {
    const z = k * D - s, free = lane(k);
    // Schlangenlinie aus Kronkorken zur nächsten freien Spur
    const items = [];
    for (let i = 0; i < 5; i++) { const p = .14 + i * .16, zz = z + p * D; items.push([zz, () => cap((free + (lane(k + 1) - free) * ease(turn(p - HERO / D))) * 1.13, .34, zz, i)]); }
    for (const x of [-1, 0, 1]) {
      if (x === free) {
        if (hurdle(k)) items.push([z, () => kiste(x, z - .3)]);
      } else if (hash(k, x + 20) < .8) items.push([z, () => container(x, z - .4, 5.2, CARGO[floor(hash(k, x + 40) * 4)], z >= -2.6)]);
    }
    return items;
  };
  /** Gespielte Reihen: sortiert wird nach der Vorderkante, bei Gleichstand von außen nach innen */
  const gespielt = () => {
    const items = [];
    for (const r of lv.reihen) {
      const z = r.z - s; if (z > 75 || z + LANG < -3.3) continue;
      for (const x of [-1, 0, 1].sort((p, q) => abs(q - cam) - abs(p - cam))) {
        const key = ab >= 0 && r.k === lv.treffer.k ? HERO + .01 : z; // woran sie klatscht, liegt hinter ihr
        // Ein vorbeigezogener Container steht dicht vor der Kamera: durchsichtig, damit die Möwe zu sehen bleibt
        if (r.tall[x + 1]) items.push([key, () => { g.globalAlpha = key > HERO ? 1 : 1 - .7 * ease((HERO - z) / 1.2); container(x, z, LANG, CARGO[r.tall[x + 1] - 1], z >= -2.2); g.globalAlpha = 1; }]);
        else if (r.low[x + 1]) items.push([key, () => kiste(x, z)]);
      }
    }
    lv.kron.forEach((c, i) => { const z = c.z - s; if (!c.t && z > -2 && z < 70) items.push([z, () => cap(c.x * 1.13, .34, z, i)]); });
    return items;
  };
  const all = []; if (lv) all.push(...gespielt()); else for (let k = k0 - 1; k < k0 + 6; k++) all.push(...row(k));
  all.sort((p, q) => q[0] - p[0]);
  for (const [z, draw] of all) if (z > HERO) draw();

  // Schatten und Möwe
  const X = pos * 1.13, [sx, sy, q] = P(X, 0, HERO), u = unit * q, bob = sin(t * 9) * .018;
  const platt = ab < 0 ? 0 : ease(ab / .07), flug = ab < 0 ? 0 : ease((ab - .55) / .4); // ab: Sekunden seit dem Aufprall
  if (flug < 1) {
  g.fillStyle = 'rgba(40,18,10,.35)'; g.beginPath(); g.ellipse(sx, sy, u * (.38 - .1 * jump), u * (.08 - .02 * jump), 0, 0, TAU); g.fill();
  g.save(); g.translate(sx, sy - u * (.1 + (ab < 0 ? bob : 0) + jump * .82)); g.rotate(lean * .22 * (1 - platt)); g.scale(u * (1 + .35 * platt + 2 * flug), u * (1 - .15 * platt + 2 * flug)); g.strokeStyle = INK; g.lineWidth = .034;
  const shape = (c, path) => { g.beginPath(); path(); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); };
  // Tastatur-Board
  shape('#e8ecf5', () => g.roundRect(-.4, -.07, .8, .13, .05));
  g.fillStyle = '#3a4060'; for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) g.fillRect(-.355 + i * .08, -.045 + j * .045, .058, .03);
  // Füße, Schwanz, Körper im Hoodie, Flügel, Kopf mit Kapuze
  for (const e of [-1, 1]) shape('#ff8a1f', () => g.ellipse(e * .12, -.1, .075, .04, 0, 0, TAU));
  const flap = platt ? -.45 : jump > 0 ? .55 * sin(t * 13) - .25 : .14 * sin(t * 4.5);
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
  }

  for (const [z, draw] of all) if (z <= HERO && (lv || z > -3)) draw();

  if (lv) { anzeige(g, w, h, t, b, lv, ab, sx, sy - u * (.5 + jump * .82), u); g.restore(); return; }

  // Zähler: gesammelte Kronkorken, jede Viertelstunde von vorn
  const n = floor((s % (SPEED * 900)) / D * 5), fs = max(9, min(w, h) * .085), txt = String(n).padStart(5, '0');
  g.font = `700 ${fs}px "DIN Alternate", "Avenir Next", system-ui, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'right';
  g.lineWidth = fs * .22; g.strokeStyle = INK; g.strokeText(txt, w - fs * .5, fs * .95); g.fillStyle = '#ffd21f'; g.fillText(txt, w - fs * .5, fs * .95);
  g.restore();
}

/** Alles, was es nur in der gespielten Runde gibt: Funken, Aufprall, Punkte, Hinweise */
function anzeige(g, w, h, t, b, r, q, hx, hy, u) {
  const m = min(w, h), mid = w / 2;
  const stern = (x, y, R, p, c = '#ffd21f') => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = p + i * PI / 5, d = i % 2 ? R * .45 : R; g.lineTo(x + cos(a) * d, y + sin(a) * d); } g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = max(1, R * .18); g.stroke(); };
  const feder = (x, y, L, p) => { g.save(); g.translate(x, y); g.rotate(p); g.fillStyle = WHITE; g.strokeStyle = INK; g.lineWidth = max(1, L * .08); g.beginPath(); g.ellipse(0, 0, L, L * .32, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-L * 1.3, 0); g.lineTo(L * .6, 0); g.stroke(); g.restore(); };
  const say = (txt, y, fs, c, sc = 1, rot = 0) => { if (sc <= .01) return; g.font = `800 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const z = min(1, w * .92 / (g.measureText(txt).width + fs * .3)) * sc; g.save(); g.translate(mid, y); g.rotate(rot); g.scale(z, z); g.lineWidth = fs * .24; g.strokeStyle = INK; g.strokeText(txt, 0, 0); g.fillStyle = c; g.fillText(txt, 0, 0); g.restore(); };
  let hop = 9; for (const e of r.ev) { const A = r.tau - e.t; if (e.e === 'kron' && A < .35) for (let i = 0; i < 4; i++) { const p = i * TAU / 4 + .7; g.globalAlpha = 1 - A / .35; stern(hx + cos(p) * u * (.3 + A * 1.5), hy + sin(p) * u * (.3 + A * 1.5), u * .07, A * 9); g.globalAlpha = 1; } hop = min(hop, A); }
  if (q >= 0) {
    if (q < .9) for (let i = 0; i < 14; i++) { const p = i / 14 * TAU + hash(i, r.n % 97), d = u * (.3 + 2.2 * (1 - exp(-q * 4)) * (.4 + hash(i, 72))); g.globalAlpha = 1 - ease((q - .5) / .4); feder(hx + cos(p) * d, hy + sin(p) * d * .7 + q * q * u * .8, u * .1, p + q * 5); g.globalAlpha = 1; }
    if (q < .55) for (let i = 0; i < 4; i++) { const p = t * 6 + i * TAU / 4; stern(hx + cos(p) * u * .55, hy - u * .45 + sin(p) * u * .14, u * .11, p); }
    if (q >= .7) { // an die Scheibe: groß, platt, rutscht ganz langsam
      const A = q - .7, R = min(w * .68, h * .36), pop = .35 + .65 * ease(A / .16), wob = .12 * exp(-A * 6) * sin(A * 28), y = h * .49 + h * .035 * (1 - exp(-A / 5)) + h * .004 * sin(t * 1.3);
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = max(1.5, m * .008);
      for (let i = 0; i < 11; i++) { const p = i / 11 * TAU + .2, d0 = R * .55, d1 = d0 + R * (.12 + .18 * hash(i, 5)) * ease(A / .2); g.beginPath(); g.moveTo(mid + cos(p) * d0, h * .49 + sin(p) * d0 * .8); g.lineTo(mid + cos(p + .07) * (d0 + d1) / 2, h * .49 + sin(p + .07) * (d0 + d1) * .4); g.lineTo(mid + cos(p - .03) * d1, h * .49 + sin(p - .03) * d1 * .8); g.stroke(); }
      g.save(); g.translate(mid, y); g.rotate(-.09 + .02 * sin(t * .9)); g.scale(R * pop * (1 + wob), R * pop * (1 - wob)); vorn(g, b, t, A); g.restore();
      for (let i = 0; i < 4; i++) { const p = t * 2.6 + i * TAU / 4; stern(mid + cos(p) * R * .36, y - R * .48 + sin(p) * R * .08, R * .055, p); }
      for (let i = 0; i < 5; i++) { const p = (t * .11 + i / 5) % 1; g.globalAlpha = min(1, 4 * p, 3 * (1 - p)); feder(mid + (i - 2) * R * .33 + sin(t * 1.7 + i * 2) * R * .09, h * .24 + p * h * .48, R * .055, sin(t * 2 + i) * .8 + i); g.globalAlpha = 1; }
    }
    if (q < 1.7) say('KLATSCH!', h * .27, m * .15, WHITE, ease(q / .18) * (1 - ease((q - 1.4) / .3)), -.06);
    else if (q > 1.9) say(r.hoch ? 'REKORD!' : r.treffer.tall ? 'CONTAINER!' : 'KISTE!', h * .25 + m * .008 * sin(t * 2.4), m * .13, r.hoch ? '#ffd21f' : WHITE, ease((q - 1.9) / .25), .03 * sin(t * 1.7));
  } else {
    const kiste = r.reihen.find((x) => x.k === 2), da = kiste ? kiste.z - r.s : 99;
    if (r.tau < 3.6) say('◀ ▶  AUSWEICHEN', h * .26, m * .09, WHITE, ease(r.tau / .25) * (1 - ease((r.tau - 3.3) / .3)));
    else if (kiste && da < 34 && da > 1) say('▲  SPRINGEN', h * .26, m * .09, WHITE, ease((34 - da) / 4) * ease((da - 1) / 4));
  }
  const fs = m * .13, z = hop < .4 ? 1 + .16 * exp(-hop * 9) : 1;
  say(String(r.total), fs * .72, fs, WHITE, z);
  if (r.best && !(q >= 0)) say('REKORD ' + max(r.best, r.total), fs * 1.55, m * .05, r.total > r.best ? '#ffd21f' : '#d5e6ff');
}

export default { runner: { name: 'Mole-Runner', spiel, colors: ['#5a2fc2', '#ff2f6e'], draw: runner } };
