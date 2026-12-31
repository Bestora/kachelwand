// Möwen-Masse: ein Schwarm stürmt über die Mole durch Rechentore und futtert am Ende jeder Runde einen Gegner weg.
// Jede Runde dauert gleich lang und wird aus hash() vorberechnet, die Lage folgt dann direkt aus t.
// Mitspielen: links/rechts lenkt den Schwarm durchs Tor. Jeder Abschnitt ist eine solche Runde, nur schneller und mit echtem Gegner.
import { TAU, fill, mix, hash } from './kit.js';
import { spielbar, DT } from '../spiel.js';
import { kalkgrund } from './kalkgrund.js';

const INK = '#0b0d1c', WHITE = '#ffffff', GOOD = '#8cf03c', BAD = '#ff2e74';
const FONT = '"DIN Alternate", "Avenir Next", system-ui, sans-serif';
const { sin, cos, abs, min, max, floor, round, ceil, sqrt, log, PI } = Math;
const clamp = (v) => min(1, max(0, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const back = (v) => { v = clamp(v) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
const area = (u) => (u <= 0 ? 0 : u >= 1 ? u - .5 : u * u * u - u ** 4 / 2); // Fläche unter ease()

const R = 21, V = 9, GATES = [2.2, 4.7, 7.2, 9.7, 12.2];
const STOP = 14.2, EAT0 = 15.2, EAT1 = 19.4, GO = 19.3, RAMP = 1.2;
const F = 6, SZ = 2.5, EDGE = 2.25, BOSS_Z = SZ + 4.1, BOSS = 1.25, BITES = 30;
const way = (u) => V * (u - RAMP * area((u - STOP) / RAMP) + RAMP * area((u - GO) / RAMP));
const LEN = way(R), BOSS_AT = way(STOP + RAMP) + BOSS_Z - SZ;
/** So viele Möwen werden für die Zahl n gezeichnet */
const shown = (n) => (n <= 50 ? n : min(90, 50 + (n - 50) * .2));

const add = (v, l = '+' + v) => ({ l, f: (n) => n + v }), mul = (v, l = '×' + v) => ({ l, f: (n) => n * v });
const sub = (v) => ({ bad: 1, l: '−' + v, f: (n) => max(1, n - v) }), div = (v, l = ':' + v) => ({ bad: 1, l, f: (n) => max(1, ceil(n / v)) });
const PLUS = [add(10), add(15), add(23), add(42), add(16, '+0x10'), mul(2), mul(3), mul(2, '<<1'), mul(2), add(30)];
const MINUS = [sub(5), sub(10), sub(23), div(2), div(3), div(2, '>>1'), sub(42), div(2)];
const start = (r) => 1 + floor(hash(r, 1) * 9);

/** Eine Runde ausspielen: fünf Torpaare, Wahl des Schwarms, Gegner. Sucht den ersten Verlauf mit ordentlicher Masse. */
function plan(r) {
  let best;
  for (let k = 0; k < 60; k++) {
    let n = start(r); const gates = [];
    for (let i = 0; i < 5; i++) {
      const H = (j) => hash(r * 5 + i, 10 + j + k * 13), pick = (l, j) => l[floor(H(j) * l.length)];
      const jackpot = i > 0 && H(0) < .07;
      let up = jackpot ? add(1337) : pick(PLUS, 1), down = H(3) < .2 ? add(1 + floor(H(4) * 4)) : pick(MINUS, 2);
      if (up.f(n) < down.f(n)) [up, down] = [down, up];
      const wrong = jackpot || H(5) < .27, side = H(6) < .5 ? -1 : 1, op = wrong ? down : up, n0 = n; n = op.f(n);
      gates.push({ t: GATES[i], n0, n1: n, side: wrong ? -side : side, wrong, tease: jackpot || H(7) < .55, ops: side < 0 ? [up, down] : [down, up], from: n0 });
    }
    best = { gates, n, next: start(r + 1), boss: r % 3 };
    if (n >= 80 && n <= 800) break;
  }
  return best;
}

/* ---------- Mitspielen ---------- */
const WAND = 1.2, SCHRITT = 1.7, URTEIL = EAT0 - .3, ENDE = STOP + RAMP, NMAX = 9999;
/** So viele der 32 Wege durch fünf Tore reichen im Abschnitt: erst fast jeder, später nur der beste */
const REICHT = [.7, .38, .14, .06, .03];
export const tempo = (k) => min(6, .95 + .22 * k);
const anfang = (seed, k) => 4 + floor(hash(seed % 9973, k + 900) * 6);

/** Abschnitt k: fünf Torpaare [links, rechts] und ein Gegner, den der beste Weg immer schafft */
function abschnitt(seed, k) {
  const start = anfang(seed, k), next = anfang(seed, k + 1);
  for (let v = 0; ; v++) {
    const gates = [];
    for (let i = 0; i < 5; i++) {
      const H = (j) => hash(seed % 9973 + k * 31.7 + i * 5.3 + v * 71.9, j), pick = (l, j) => l[floor(H(j) * l.length)];
      let a = pick(PLUS, 1), b = pick(MINUS, 2);
      if (k > 1 && i && H(0) < .06) a = add(1337);
      else if (k && H(3) < min(.45, .15 + k * .07)) b = pick(PLUS, 4); // zweimal grün: rechnen!
      else if (k > 1 && H(3) > max(.7, .95 - k * .05)) a = pick(MINUS, 4); // zweimal rot
      const rechts = k ? H(5) < .5 : i % 2 === 0 || H(5) < .5; // im ersten Abschnitt liegt das Gute meist rechts
      gates.push({ t: GATES[i], ops: rechts ? [b, a] : [a, b], side: 0 });
    }
    const wege = Array.from({ length: 32 }, (_, m) => gates.reduce((n, e, i) => min(NMAX, e.ops[(m >> i) & 1].f(n)), start)), links = wege[0];
    wege.sort((p, q) => q - p);
    let zahl = wege[max(0, ceil((REICHT[k] ?? .03) * 32) - 1)];
    if (!k) zahl = max(zahl, links + 1); // wer nichts drückt, verliert gleich
    zahl = max(zahl, next + 4);
    if (zahl <= wege[0] || v > 40) return { gates, start, next, n: start, zahl: min(zahl, wege[0]), boss: k % 3, best: wege[0], knapp: false };
  }
}

export function neueRunde(seed) {
  const r = { seed, tau: 0, tot: 0, total: 0, best: 0, sec: 0, u: 0, gi: 0, X: 0, ziel: 0, halt: 0, ruhig: true, bank: 0, siege: 0, urteil: false, hist: [0], plans: new Map() };
  r.plan = (k) => { let p = r.plans.get(k); if (!p) r.plans.set(k, p = abschnitt(seed, k)); return p; };
  r.total = r.plan(0).start;
  return r;
}

/** Ein Rechenschritt von 1/60 s */
export function schritt(r, ein) {
  r.tau += DT;
  if (r.tot) { r.u = min(ENDE, r.u + DT); return; }
  // Lenken: ein Druck ist ein deutlicher Schritt, Halten schiebt weiter
  const dir = ein.richtung === 'links' ? -1 : ein.richtung === 'rechts' ? 1 : 0, gehalten = (ein.rechts ? 1 : 0) - (ein.links ? 1 : 0);
  if (dir) { r.ziel = min(WAND, max(-WAND, r.ziel + dir * SCHRITT)); r.halt = 0; r.ruhig = false; }
  r.halt = gehalten ? r.halt + DT : 0;
  if (r.halt > .2) { r.ziel = min(WAND, max(-WAND, r.ziel + gehalten * 5 * DT)); r.ruhig = false; }
  if (r.ruhig && r.u > 1.1 && !r.sec) r.ziel = -WAND; // ohne Lenkung treibt der Schwarm nach links ab
  r.X += (r.ziel - r.X) * .22; r.hist.push(r.X);

  const p = r.plan(r.sec);
  r.u += DT * (r.urteil ? max(2.7, tempo(r.sec)) : tempo(r.sec)); // Festmahl im Zeitraffer
  while (r.gi < 5 && r.u >= GATES[r.gi]) {
    const e = p.gates[r.gi++], n0 = p.n, L = e.ops[0].f(n0), R2 = e.ops[1].f(n0), gut = L > R2 ? -1 : 1;
    // knapp zählt fürs bessere Tor: Mittelkante oder gerade noch dorthin gedrückt
    const side = r.ruhig ? -1 : L === R2 ? (r.X < 0 ? -1 : 1) : r.X * gut > -.25 || r.ziel * gut > 0 ? gut : -gut;
    p.n = min(NMAX, side < 0 ? L : R2); Object.assign(e, { side, n0, n1: p.n, wrong: L !== R2 && side !== gut });
  }
  if (!r.urteil && r.u >= URTEIL) {
    if (p.n < p.zahl) { r.tot = r.tau; r.total = r.bank + p.n; return; }
    r.urteil = true; r.siege++; r.bank += p.n; p.knapp = p.n - p.zahl < p.zahl * .1;
  }
  if (r.u >= R) { r.u -= R; r.sec++; r.gi = 0; r.urteil = false; }
  r.total = r.bank + (r.urteil ? 0 : r.plan(r.sec).n);
}
const spiel = spielbar({ name: 'schwarm', tasten: 'lr', knopf: 'Lenken', neu: neueRunde, schritt, wieder: 1.8 });

const path = (g, c, l, f) => { g.beginPath(); f(); g.closePath(); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = max(2, ceil(w)); c.height = max(2, ceil(h)); return c; };

/** Möwe schräg von hinten oben, Flügelschlag -1..1, Maße rund um (0, 0), Spannweite 1 */
function gull(g, lift, scarf) {
  g.lineJoin = g.lineCap = 'round';
  for (const e of [-1, 1]) {
    const y = -.05 - lift * .2;
    path(g, WHITE, .045, () => { g.moveTo(e * .05, -.13); g.quadraticCurveTo(e * .24, -.2 - lift * .12, e * .47, y); g.quadraticCurveTo(e * .26, .06 - lift * .04, e * .06, .1); });
    path(g, '#b9c8e8', 0, () => { g.moveTo(e * .06, -.09); g.quadraticCurveTo(e * .2, -.14 - lift * .1, e * .31, -.09 - lift * .12); g.lineTo(e * .22, -.02 - lift * .06); g.lineTo(e * .06, .02); });
    path(g, INK, 0, () => { g.moveTo(e * .47, y); g.lineTo(e * .33, -.12 - lift * .14); g.lineTo(e * .32, .0 - lift * .1); });
  }
  path(g, WHITE, .04, () => { g.moveTo(-.05, .14); g.lineTo(-.11, .31); g.lineTo(.11, .31); g.lineTo(.05, .14); });
  path(g, WHITE, .045, () => g.ellipse(0, .02, .125, .2, 0, 0, TAU));
  path(g, '#ff9d2e', .035, () => { g.moveTo(-.045, -.3); g.lineTo(0, -.41); g.lineTo(.045, -.3); });
  path(g, WHITE, .045, () => g.arc(0, -.23, .105, 0, TAU));
  path(g, scarf, .035, () => { g.moveTo(-.115, -.17); g.quadraticCurveTo(0, -.09, .115, -.17); g.lineTo(.1, -.1); g.lineTo(.02, .06); g.lineTo(-.1, -.1); });
}

/** Krabbe, Breite etwa 1, steht auf y = 0 */
function crab(g, king) {
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .07; g.beginPath();
  for (const e of [-1, 1]) for (const i of [0, 1, 2]) { g.moveTo(e * (.16 + i * .06), -.16); g.lineTo(e * (.24 + i * .09), 0); } g.stroke();
  for (const e of [-1, 1]) {
    path(g, '#ff7a2b', .045, () => { g.moveTo(e * .28, -.34); g.lineTo(e * .42, -.5); g.lineTo(e * .34, -.55); g.lineTo(e * .22, -.4); });
    path(g, '#ff7a2b', .045, () => { g.arc(e * .4, -.62, .12, 0, TAU); }); path(g, INK, 0, () => { g.moveTo(e * .4, -.62); g.lineTo(e * .34, -.77); g.lineTo(e * .46, -.77); });
  }
  path(g, '#ff7a2b', .05, () => g.ellipse(0, -.27, .33, .21, 0, 0, TAU)); path(g, '#ffb070', 0, () => g.ellipse(-.06, -.36, .18, .06, -.1, 0, TAU));
  for (const e of [-1, 1]) { path(g, WHITE, .035, () => g.arc(e * .12, -.49, .085, 0, TAU)); path(g, INK, 0, () => g.arc(e * .1, -.47, .04, 0, TAU)); }
  g.lineWidth = .035; g.beginPath(); g.arc(0, -.12, .09, PI * 1.2, PI * 1.8); g.stroke();
  if (king) path(g, '#ffe14d', .04, () => { g.moveTo(-.17, -.58); g.lineTo(-.2, -.82); g.lineTo(-.09, -.7); g.lineTo(0, -.88); g.lineTo(.09, -.7); g.lineTo(.2, -.82); g.lineTo(.17, -.58); });
}

function broetchen(g) {
  const l = .075;
  path(g, '#e8a04a', l, () => { g.moveTo(-1.75, -.75); g.lineTo(1.75, -.75); g.bezierCurveTo(1.9, -.1, 1.4, 0, .9, 0); g.lineTo(-.9, 0); g.bezierCurveTo(-1.4, 0, -1.9, -.1, -1.75, -.75); });
  path(g, '#5fd13a', l, () => { g.moveTo(-1.9, -.95); for (let i = 0; i < 8; i++) g.quadraticCurveTo(-1.66 + i * .475, -.35 - (i % 2) * .14, -1.42 + i * .475, -.78); g.lineTo(1.9, -1.05); });
  // Fisch mit besorgtem Blick, Schwanz rechts
  path(g, '#6fa8dc', l, () => { g.moveTo(1.5, -1.1); g.lineTo(2.15, -1.6); g.lineTo(2.05, -1.1); g.lineTo(2.15, -.65); });
  path(g, '#9ecbf2', l, () => { g.moveTo(-2.15, -1.02); g.bezierCurveTo(-1.9, -1.6, -1.2, -1.6, 0, -1.5); g.lineTo(1.7, -1.3); g.lineTo(1.7, -.95); g.bezierCurveTo(.4, -.7, -1.5, -.55, -2.15, -1.02); });
  for (const x of [-.5, .25, 1]) { g.strokeStyle = '#f04fa0'; g.lineWidth = .13; g.beginPath(); g.ellipse(x, -1.38, .36, .16, 0, 0, TAU); g.stroke(); }
  path(g, '#f8c777', l, () => { g.moveTo(-1.45, -1.45); g.bezierCurveTo(-1.7, -2.35, -.9, -2.75, .1, -2.75); g.bezierCurveTo(1.2, -2.75, 1.95, -2.3, 1.75, -1.45); g.quadraticCurveTo(.2, -1.7, -1.45, -1.45); });
  path(g, '#ffe3ad', 0, () => g.ellipse(-.35, -2.42, .6, .13, -.12, 0, TAU));
  for (const [x, y] of [[.5, -2.4], [.95, -2.1], [.2, -2.05], [-.6, -2], [1.35, -1.8], [-1, -1.85]]) path(g, '#a8642a', 0, () => g.ellipse(x, y, .09, .05, .5, 0, TAU));
  path(g, WHITE, l * .8, () => g.arc(-1.6, -1.2, .2, 0, TAU)); path(g, INK, 0, () => g.arc(-1.56, -1.14, .09, 0, TAU));
  g.strokeStyle = INK; g.lineWidth = .07; g.beginPath(); g.moveTo(-1.86, -1.5); g.lineTo(-1.5, -1.6); g.stroke();
}

function drucker(g) {
  const l = .075;
  path(g, WHITE, l, () => { g.moveTo(-.95, -2); g.lineTo(-1.1, -2.95); g.lineTo(.85, -2.95); g.lineTo(1, -2); });
  g.fillStyle = '#9fb0cc'; for (let i = 0; i < 3; i++) g.fillRect(-.8, -2.75 + i * .22, 1.4 - i * .3, .09);
  path(g, '#cfc7b0', l, () => g.roundRect(-1.95, -2.15, 3.9, .75, .15));
  path(g, '#f3ecd8', l, () => g.roundRect(-2.05, -1.6, 4.1, 1.6, .14));
  path(g, INK, 0, () => g.roundRect(-1.35, -.72, 2.7, .3, .08));
  path(g, WHITE, l, () => { g.moveTo(-1.1, -.58); g.lineTo(1.1, -.58); g.lineTo(1.3, .0); g.lineTo(.7, -.12); g.lineTo(.2, .0); g.lineTo(-.4, -.12); g.lineTo(-1.3, 0); });
  path(g, '#ff2e4a', l * .8, () => g.roundRect(-.95, -1.32, 1.9, .42, .08));
  g.fillStyle = WHITE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(0, -1.1); g.scale(.01, .01); g.font = `700 29px ${FONT}`; g.fillText('PAPIERSTAU', 0, 0, 175); g.restore();
  for (const e of [-1, 1]) { path(g, WHITE, l * .8, () => { g.moveTo(e * .55, -1.72); g.lineTo(e * 1.35, -2.02); g.quadraticCurveTo(e * 1.4, -1.55, e * .95, -1.5); g.quadraticCurveTo(e * .6, -1.5, e * .55, -1.72); }); path(g, '#ff2e4a', 0, () => g.arc(e * .92, -1.7, .11, 0, TAU)); }
  for (const [x, c] of [[1.35, GOOD], [1.65, '#ffb21f']]) path(g, c, l * .6, () => g.arc(x, -1.12, .09, 0, TAU));
}

/** Bissstellen von oben nach unten, decken die ganze Figur ab */
const bites = Array.from({ length: BITES }, (_, i) => ({ x: -1.95 + (i % 6) * .78 + (hash(i, 61) - .5) * .25, y: -.25 - floor(i / 6) * .62 + (hash(i, 62) - .5) * .2 }))
  .sort((p, q) => p.y - abs(p.x) * .55 + hash(p.x, 63) * .9 - (q.y - abs(q.x) * .55 + hash(q.x, 63) * .9));
/** Krabbenberg, von unten nach oben gestapelt */
const pile = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 6 - y; x++) pile.push([(x - (5 - y) / 2) * .72, y * .42]);
const CRUMB = [['#f8c777', '#5fd13a', '#9ecbf2'], ['#ff7a2b', '#ffb070', '#ff7a2b'], ['#ffffff', '#cfc7b0', '#ff2e4a']];

function schwarm(g, w, h, t, [a, b], st, item) {
  // T ist die Zeit der Handlung: im Film die Uhr, beim Mitspielen der Stand der Runde. t bewegt nur noch Wellen und Flügel.
  const lv = spiel.mitspielen(t, item), T = lv ? lv.sec * R + lv.u : t;
  const aus = lv && lv.tot ? lv.tau - lv.tot : -1, verloren = aus >= 0;
  const r = lv ? lv.sec : floor(t / R), u = lv ? lv.u : t - r * R, hz = h * .17, unit = min(w * .212, h * .2), cx = w / 2, lw = max(1, min(w, h) * .008);
  // Zwischenspeicher: Runden und Figuren
  if (st.key !== `${w}|${h}|${b}`) {
    st.key = `${w}|${h}|${b}`; st.plans = new Map(); st.labels = new Map(); st.digits = new Map(); st.bite = null;
    const s = max(14, unit * .8);
    st.gulls = Array.from({ length: 8 }, (_, i) => { const c = canvas(s * 1.04, s * .8), k = c.getContext('2d'); k.translate(c.width / 2, s * .45); k.scale(s, s); gull(k, sin(i / 8 * TAU), b); return c; });
    const sprite = (sw, sh, ox, oy, m, f) => { const c = canvas(sw * m, sh * m), k = c.getContext('2d'); k.lineJoin = k.lineCap = 'round'; k.scale(m, m); k.translate(ox, oy); f(k); return { c, sw, sh, ox, oy }; };
    st.boat = sprite(1.9, 2.2, .95, 2.05, unit * 1.2, (k) => { path(k, WHITE, .06, () => { k.moveTo(.06, -.35); k.lineTo(.06, -1.9); k.lineTo(.8, -.45); }); path(k, b, .06, () => { k.moveTo(-.06, -.4); k.lineTo(-.06, -1.6); k.lineTo(-.6, -.45); }); path(k, '#ffe14d', .06, () => { k.moveTo(-.8, -.3); k.lineTo(.85, -.3); k.lineTo(.55, .05); k.lineTo(-.55, .05); }); });
    st.buoy = sprite(.8, 1.3, .4, 1.2, unit * 1.2, (k) => { path(k, '#e0202a', .06, () => { k.moveTo(-.3, 0); k.lineTo(-.1, -.9); k.lineTo(.1, -.9); k.lineTo(.3, 0); }); path(k, WHITE, .05, () => { k.moveTo(-.23, -.3); k.lineTo(-.165, -.6); k.lineTo(.165, -.6); k.lineTo(.23, -.3); }); path(k, '#ffe14d', .05, () => k.arc(0, -1, .12, 0, TAU)); });
    st.tower = sprite(.5, 1.32, .25, 1.09, unit * .95, (k) => kalkgrund(k, .014, { base: true }));
    st.crabs = [0, 1].map((king) => { const c = canvas(s * 1.2, s * 1.1), k = c.getContext('2d'); k.translate(c.width / 2, s * 1.05); k.scale(s, s); crab(k, king); return c; });
  }
  const get = (k) => { if (lv) return lv.plan(k); if (!st.plans.has(k)) { if (st.plans.size > 8) st.plans.clear(); st.plans.set(k, plan(k)); } return st.plans.get(k); };
  const me = get(r);
  /** Seitliche Lage des Schwarms zur Zeit x: gern erst zum falschen Tor, dann im letzten Moment hinüber */
  const steer = (x) => {
    const k = floor(x / R), v = x - k * R, p = get(k); let X = 0;
    for (const e of p.gates) { const T = e.side * 1.08; X += ((e.tease ? -T * .8 : T * .55) - X) * ease((v - e.t + 2.15) / .8); X += (T - X) * ease((v - e.t + 1.02) / .62); }
    return X * (1 - ease((v - STOP + 1.4) / 1.2));
  };
  /** Lage vor `alter` Sekunden (gespielt) */
  const damals = (alter) => lv.hist[max(0, lv.hist.length - 1 - max(0, round(alter * 60)))];
  const s = r * LEN + way(u), X0 = lv ? lv.X : steer(t), cam = X0 * .3 * (verloren ? 1 - ease(aus) : 1);
  const close = ease((u - STOP + .4) / 1.6) - ease((u - GO) / 1.5); // Kamera rückt beim Gegner heran
  const att = (v) => (verloren ? 0 : ease((v - EAT0 + .3) / .8) - ease((v - EAT1) / .6));
  const P = (x, y, z) => { const q = F / (z + F); return [cx + (x - cam) * unit * q, hz + (h * 1.02 - hz) * q - y * unit * q, q]; };
  const trace = (pts) => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const quad = (c, pts, l = 0) => { g.beginPath(); trace(pts); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } };
  const strip = (x0, x1, z0, z1) => [P(x0, 0, z0), P(x0, 0, z1), P(x1, 0, z1), P(x1, 0, z0)];
  /** Zahl aus fertigen Ziffernbildern: erst alle Umrisse, dann die Füllung; k mischt Farbe c über Weiß */
  const number = (str, x, y, fs, c, k = 1) => {
    const res = min(110, max(12, unit * 1.1)), z = fs / res, one = (ch, col) => {
      const key = ch + col; let o = st.digits.get(key);
      if (!o) { o = canvas(res, res * 1.3); const q = o.getContext('2d'); q.font = `700 ${res}px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; o.adv = q.measureText(ch).width; if (col === INK) { q.lineWidth = res * .24; q.strokeStyle = INK; q.strokeText(ch, res / 2, res * .65); } else { q.fillStyle = col; q.fillText(ch, res / 2, res * .65); } st.digits.set(key, o); }
      return o;
    };
    const sum = [...str].reduce((v, ch) => v + one(ch, INK).adv, 0) * z;
    const row = (col, m) => { g.globalAlpha = m; let X = x - sum / 2; for (const ch of str) { const o = one(ch, col), v = o.adv * z; g.drawImage(o, X + v / 2 - fs / 2, y - fs * .65, o.width * z, o.height * z); X += v; } };
    row(INK, 1); if (k < 1) row(WHITE, 1); if (k > 0) row(c, k); g.globalAlpha = 1;
  };
  /** Feste Beschriftung aus dem Zwischenspeicher, in Größe fs um (x, y) */
  const label = (str, x, y, fs, res, col = WHITE) => {
    let c = st.labels.get(str + (col === WHITE ? '' : col));
    if (!c) {
      if (st.labels.size > 40) st.labels.clear();
      const f = `700 ${res}px ${FONT}`, m = document.createElement('canvas').getContext('2d'); m.font = f;
      c = canvas(m.measureText(str).width + res * .3, res * 1.3); const k = c.getContext('2d'); k.font = f; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round';
      k.lineWidth = res * .24; k.strokeStyle = INK; k.strokeText(str, c.width / 2, c.height / 2); k.fillStyle = col; k.fillText(str, c.width / 2, c.height / 2); c.res = res; st.labels.set(str + (col === WHITE ? '' : col), c);
    }
    const W = c.width * fs / c.res, H = c.height * fs / c.res; g.drawImage(c, x - W / 2, y - H / 2, W, H); return W;
  };

  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fill(g, w, h * .3, a);
  g.save(); const zoom = 1 + .3 * close * (verloren ? 1 - ease(aus / .8) : 1); g.translate(cx, h * .52); g.scale(zoom, zoom); g.translate(-cx, -h * .52);

  // Mittagshimmel mit Wolken, Steilküste und Kalkgrund
  g.fillStyle = mix(a, WHITE, .45); g.fillRect(0, hz * .62, w, hz * .4);
  g.fillStyle = WHITE; g.beginPath();
  for (let i = 0, n = ceil(w / unit / 2.6) + 1; i < n; i++) { const x = ((i * 2.6 + hash(i, 4) + t * .03) % (n * 2.6) - 1) * unit, y = hz * (.5 + .3 * hash(i, 5)), c = unit * .2; for (const [dx, k] of [[-1.3, .6], [0, 1], [1.3, .7]]) { g.moveTo(x + dx * c + c * k, y); g.arc(x + dx * c, y, c * k, 0, TAU); } }
  g.fill();
  const far = cx - cam * unit * .12;
  g.fillStyle = '#2fa84f'; g.beginPath(); const hills = ceil(cx / unit) + 2; g.moveTo(far - unit * hills, hz + 1); for (let i = 9 - hills; i <= 9 + hills; i++) g.lineTo(far + (i - 9) * unit, hz - unit * (.1 + .16 * hash(i, 8)) * (i > 9 && i < 13 ? .2 : 1)); g.lineTo(far + unit * hills, hz + 1); g.fill();
  g.save(); g.translate(far + unit * 1.45, hz + unit * .03); g.scale(unit * .72, unit * .72); g.drawImage(st.tower.c, -.25, -1.09, .5, 1.32); g.restore();

  // Türkise See
  g.fillStyle = '#0fbfae'; g.fillRect(0, hz, w, h);
  const wide = ceil(cx / unit) + 2, ws = s * .9;
  for (const [c, m] of [['#7ff0dc', 0], ['#078f8c', 1]]) {
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i < 11; i++) { const k = floor(ws / 2.6) + i, z = k * 2.6 - ws - 1; if (((k % 2) + 2) % 2 !== m) continue;
      for (let o = 3; o < wide * (1 + z * .12); o += 3 + z * .2) for (const e of [-1, 1]) { const [x, y, q] = P(e * (o + 1.7 * hash(k, floor(o * 3) + e)), 0, z), rx = unit * .42 * q; if (x < -rx || x > w + rx) continue; g.moveTo(x + rx, y); g.ellipse(x, y, rx, max(.6, unit * .05 * q), 0, 0, TAU); } }
    g.fill();
  }
  // Boote und Tonnen
  for (let k = floor(s / 11) + 4; k >= floor(s / 11); k--) for (const e of [-1, 1]) {
    const z = k * 11 + hash(k, e + 30) * 8 - s; if (z < -3) continue;
    const [x, y, q] = P(e * (3.7 + hash(k, e + 33) * 4), .06 * sin(t * 1.8 + k), z), m = unit * q; g.save(); g.translate(x, y); g.scale(m, m); g.rotate(.06 * sin(t * 1.4 + k * 2));
    const o = hash(k, e + 36) < .5 ? st.boat : st.buoy; g.drawImage(o.c, -o.ox, -o.oy, o.sw, o.sh);
    g.restore();
  }

  // Mole aus blauen Betonplatten mit gestreifter Kante
  const zn = -2.6, zf = 90;
  quad('#3437ae', strip(-EDGE, EDGE, zn, zf));
  g.fillStyle = '#4a4fd0'; g.beginPath();
  for (let i = 15; i >= -2; i--) { const z = i * 3 - s % 6, z1 = z + 3; for (const e of [0, 1]) if ((i + e) % 2 === 0 && z1 > zn) trace(strip(e ? 0 : -EDGE, e ? EDGE : 0, max(zn, z), z1)); }
  g.fill();
  for (const e of [-1, 1]) {
    quad(WHITE, strip(e * (EDGE - .02), e * (EDGE + .17), zn, zf), lw * .8); g.fillStyle = b; g.beginPath();
    for (let i = 9; i >= -1; i--) { const z = i * 3.4 - s % 3.4; if (z + 1.7 > zn) trace(strip(e * (EDGE - .02), e * (EDGE + .17), max(zn, z), z + 1.7)); } g.fill();
  }

  const items = [], put = (z, f) => items.push([z, f]);
  /** Krabben am Rand hüpfen vor dem Schwarm ins Wasser */
  for (const k of [r, r + 1]) GATES.forEach((T, i) => {
    const z = k * LEN + way(T - 1.2) - s + SZ, e = hash(k * 5 + i, 71) < .5 ? -1 : 1; if (z < -2 || z > 40) return;
    const j = clamp((5.5 - z) / 4.5); if (j >= 1) return;
    put(z, () => { const [x, y, q] = P(e * (1.75 + j * 2.6) + .1 * sin(t * 5 + i) * (j ? 0 : 1), 1.7 * sin(PI * j), z), m = unit * q * .75 * (j > .9 ? (1 - j) * 10 : 1); g.save(); g.translate(x, y); g.rotate(e * j * 5); g.drawImage(st.crabs[0], -m * .6, -m * 1.05, m * 1.2, m * 1.1); g.restore(); });
  });

  // Tore
  for (const k of verloren ? [] : [r + 1, r]) for (const e of get(k).gates) {
    const z = k * LEN + way(e.t) - s + SZ, age = (T - k * R) - e.t; if (z > 46 || age > .75) continue;
    put(z, () => [-1, 1].forEach((side) => {
      const op = e.ops[side < 0 ? 0 : 1], c = op.bad ? BAD : GOOD, mine = side === e.side;
      const x0 = side < 0 ? -2.14 : .06, x1 = x0 + 2.08, H = 1.55, q = F / (z + F), l = max(.7, lw * 1.5 * q);
      if (age > 0 && mine) { // gewähltes Tor zerspringt
        g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = l; const p = age / .75;
        for (let i = 0; i < 14; i++) { const A = hash(i, 81) * TAU, d = p * (1 + hash(i, 82) * 1.6), [x, y] = P(x0 + 2.08 * hash(i, 83) + cos(A) * d, .2 + H * hash(i, 84) + abs(sin(A)) * d * 1.6 - p * p * 2, SZ), m = unit * .15 * (1 - p) * (.6 + hash(i, 85)); g.beginPath(); g.moveTo(x + m * cos(A + p * 6), y + m * sin(A + p * 6)); g.lineTo(x + m * cos(A + p * 6 + 2.2), y + m * sin(A + p * 6 + 2.2)); g.lineTo(x + m * cos(A + p * 6 + 4), y + m * sin(A + p * 6 + 4)); g.closePath(); g.fill(); }
        return;
      }
      const fold = 1 - ease(age / .2), y = H * fold; if (fold <= .02) return;
      const A = P(x0, .12 * fold, z), C = P(x1, y, z);
      g.globalAlpha = .86; g.fillStyle = c; g.fillRect(A[0], C[1], C[0] - A[0], A[1] - C[1]); g.globalAlpha = 1;
      g.fillStyle = mix(c, WHITE, .55); g.fillRect(A[0], C[1], C[0] - A[0], (A[1] - C[1]) * .12);
      g.strokeStyle = INK; g.lineWidth = l; g.strokeRect(A[0], C[1], C[0] - A[0], A[1] - C[1]);
      for (const x of [x0, x1]) { const o = P(x, 0, z), p = P(x, y + .22 * fold, z), m = unit * .07 * q; g.fillStyle = WHITE; g.beginPath(); g.roundRect(p[0] - m, p[1], m * 2, o[1] - p[1], m); g.fill(); g.stroke(); }
      const fs = unit * q * min(1, 2.05 / (.64 * op.l.length + .3)); if (fs < 2) return;
      g.save(); g.translate((A[0] + C[0]) / 2, (A[1] + C[1]) / 2); g.scale(1, fold); label(op.l, 0, fs * .05, fs, max(12, unit * .9)); g.restore();
    }));
  }

  // Gegner: Fischbrötchen, Krabbenberg oder Drucker
  const eaten = verloren ? 0 : clamp((u - EAT0) / (EAT1 - EAT0)), crumbs = CRUMB[me.boss];
  let bossTop = 0;
  const boss = (k) => {
    const p = get(k), z = k * LEN + BOSS_AT - s + SZ, d = k === r ? eaten : 0; if (z > 46 || z < -2 || d >= 1) return;
    const sieg = k === r && verloren ? ease(aus / .55) : 0; // der Gegner springt in den Schwarm und bleibt Sieger
    const fight = k === r ? att(u) : 0, hop = abs(sin(t * 3.4)) * (.16 + .14 * sieg) * (1 - fight) + sin(PI * sieg) * 1.3, sq = 1 - .05 * cos(t * 6.8) * (1 - fight) + .035 * sin(t * 15) * fight, rest = d > .88 ? 1 - ease((d - .88) / .12) : 1;
    if (k === r) bossTop = p.boss === 1 ? .9 + 2.1 * sqrt(1 - d) : 2.95 - 1.7 * d * d;
    const zz = z - (BOSS_Z - SZ - .9) * sieg;
    put(zz, () => {
      const [x, y, q] = P(.05 * sin(t * 17) * fight + .25 * sin(t * 1.7) * sieg, hop, zz), G = P(0, 0, zz), m = unit * q * BOSS * (1 - .15 * sieg);
      g.fillStyle = 'rgba(8,8,60,.45)'; g.beginPath(); g.ellipse(G[0], G[1], m * 2.1 * rest, m * .28 * rest, 0, 0, TAU); g.fill();
      g.save(); g.translate(x, y); g.rotate(.07 * sin(t * 3.4) * sieg); g.scale(m / sq, m * sq);
      if (p.boss === 1) {
        const N = pile.length, left = (1 - d) * N, n = ceil(left);
        for (let i = 0; i < N; i++) {
          const age = (N - i - 1 - d * N) * -(EAT1 - EAT0) / N, [px, py] = pile[i]; if (age > .55) continue;
          const f = max(0, age), wig = sin(t * 4 + i * 2.1) * .03;
          g.save(); g.translate(px + (px || .3) * f * 3 + wig, -py - f * 5 + f * f * 5); g.rotate(f * 7 + wig); g.drawImage(st.crabs[0], -.6 * .95, -1.05 * .95, 1.2 * .95, 1.1 * .95); g.restore();
        }
        const top = pile[max(0, n - 1)], prev = pile[max(0, n - 2)], v = ease((left % 1 || 1) * 2), kx = prev[0] + (top[0] - prev[0]) * v, ky = prev[1] + (top[1] - prev[1]) * v;
        g.save(); g.translate(kx * .5, -ky - .42 * rest); g.rotate(.08 * sin(t * 5)); g.scale(1.5 * rest, 1.5 * rest); g.drawImage(st.crabs[1], -.6, -1.05, 1.2, 1.1); g.restore();
      } else {
        const n = floor(d * BITES), res = max(12, unit * .75), key = p.boss + '|' + n;
        if (st.bite !== key) {
          const c = st.bossC && st.bossC.width === ceil(res * 4.6) ? st.bossC : (st.bossC = canvas(res * 4.6, res * 3.3)), k2 = c.getContext('2d'); st.bite = key;
          k2.setTransform(1, 0, 0, 1, 0, 0); k2.globalCompositeOperation = 'source-over'; k2.clearRect(0, 0, c.width, c.height); k2.translate(c.width / 2, res * 3.15); k2.scale(res, res); k2.lineJoin = k2.lineCap = 'round';
          (p.boss ? drucker : broetchen)(k2);
          for (const [mode, R2] of [['source-atop', .57], ['destination-out', .5]]) { k2.globalCompositeOperation = mode; k2.fillStyle = INK; k2.beginPath(); for (let i = 0; i < n; i++) { const o = bites[i]; for (const [dx, dy, k3] of [[0, 0, 1], [.3, .16, .62], [-.28, .2, .62]]) { k2.moveTo(o.x + dx + R2 * k3, o.y + dy); k2.arc(o.x + dx, o.y + dy, R2 * k3, 0, TAU); } } k2.fill(); }
        }
        g.scale(rest, rest); g.drawImage(st.bossC, -2.3, -3.15, st.bossC.width / res, st.bossC.height / res);
      }
      g.restore();
    });
    // Krümel jeder frischen Bissstelle
    if (d > 0) put(z - .5, () => { for (let i = max(0, floor(d * BITES) - 5); i <= d * BITES; i++) { const age = (d * BITES - i) / BITES * (EAT1 - EAT0), o = bites[min(i, BITES - 1)]; for (let j = 0; j < 4; j++) { const [x, y, q] = P((o.x + (hash(i, j + 90) - .5) * 5 * age) * BOSS, (-o.y + age * (2 + 3 * hash(i, j + 94)) - age * age * 8) * BOSS, z - .5), m = unit * q * .13 * (1 - age / .9); if (m > 0) path(g, crumbs[j % 3], lw * .5, () => g.arc(x, y, m, 0, TAU)); } } });
  };
  if (u < R - 1) boss(r); else boss(r + 1);
  // Der letzte Happen platzt
  const pop = (u - EAT1) / 1.1;
  if (pop > 0 && pop < 1) put(BOSS_Z - .6, () => { const z = r * LEN + BOSS_AT - s + SZ; if (z < -2) return; for (let i = 0; i < 26; i++) { const A = hash(i, 101) * TAU, d = sqrt(pop) * (1.2 + 2.2 * hash(i, 102)), [x, y, q] = P(cos(A) * d, .6 + abs(sin(A)) * d * 1.3 - pop * pop * 2.5, z), m = unit * q * .2 * (1 - pop); path(g, i % 4 ? crumbs[i % 3] : '#ffe14d', lw * .6, () => g.arc(x, y, m, 0, TAU)); } });

  // Schwarm: letztes Ereignis bestimmt, wer da ist, gerade schlüpft oder abhaut
  let ev = null; for (const e of me.gates) if (u >= e.t && (!lv || e.side)) ev = e;
  const n0 = ev ? ev.n0 : me.start ?? start(r), n1 = ev ? ev.n1 : n0, step = ev ? ease((u - ev.t) / .6) : 1;
  const D0 = shown(n0), D1 = shown(n1), DN = shown(me.next), flown = u >= EAT0 && !verloren, bird = flown ? D1 + (DN - D1) * eaten : D0 + (D1 - D0) * step;
  const count = flown ? round(me.n + (me.next - me.n) * eaten) : round(n0 + (n1 - n0) * step);
  const gs = 1.5 - .62 * min(1, log(1 + bird) / log(150)), fat = 1 + .4 * ease((u - EAT0) / 3) * (1 - ease((u - EAT1 - .3) / 1.2)), pts = [];
  for (let i = 0; i < max(D0, D1); i++) {
    const H = hash(i, 5), A = i * 2.39996, rad = .165 * sqrt(i + .25) * gs * 1.08, dz = -sin(A) * rad * 1.08; let sc = 1, gone = -1;
    if (flown) { if (i >= DN) gone = u - (EAT0 + (D1 - i) / (D1 - DN) * (EAT1 - EAT0)); if (i >= D1) continue; }
    else if (ev && i >= min(D0, D1)) { if (D1 > D0) sc = back((u - ev.t - .4 * (i - D0) / (D1 - D0)) / .35); else gone = u - ev.t - .25 * H; }
    if (verloren && gone < 0 && aus > .3 + .3 * H) gone = aus - .3 - .3 * H; // alle hauen ab
    if (gone > 1.4 || sc <= 0) continue;
    const tt = gone > 0 ? t - gone : t, fightNow = att(u - max(0, gone));
    let x = (lv ? damals(max(0, gone) - dz / V) : steer(tt + dz / V)) + cos(A) * rad * .62 + .05 * sin(t * 2.3 + H * 40), y = .3 + .35 * hash(i, 6) + .07 * sin(t * 3 + H * 20), z = SZ + dz, turn = 0;
    if (fightNow > 0) { const m = fightNow * (.5 - .5 * cos(tt * 3.1 + H * TAU)); x += ((hash(i, 11) - .5) * 4.2 - x) * m; y += (.2 + hash(i, 12) * bossTop * 1.1 - y) * m + sin(PI * m) * .9; z += (BOSS_Z - .55 - z) * m; }
    if (gone > 0) { const e = hash(i, 13) < .5 ? -1 : 1; if (flown) { x += e * gone * (1 + 2 * H); y += gone * 3 + gone * gone; z += gone * gone * 7; turn = e * gone * .3; } else { x += e * gone * (2 + 2 * H); y += gone * 2.6; z -= gone * .8; turn = e * gone * 6; } sc = min(1, (1.4 - gone) * 2.6); }
    if (gone < 0 && i > bird * .45) pts.push([x, y, z]); // innen verdecken sie den Schatten ohnehin
    put(z, () => {
      const [px, py, q] = P(x, y, z), m = unit * q * gs * .82 * sc, im = st.gulls[floor((t * 2.3 + H) * 8) % 8], W = m * 1.04 * (gone > 0 ? 1 : fat);
      if (turn) { g.save(); g.translate(px, py); g.rotate(turn); g.drawImage(im, -W / 2, -m * .45, W, m * .8); if (flown) path(g, crumbs[i % 3], m > 14 ? lw * .5 : 0, () => g.arc(0, -m * .42, m * .13, 0, TAU)); g.restore(); } else g.drawImage(im, px - W / 2, py - m * .45, W, m * .8);
    });
  }
  g.fillStyle = 'rgba(8,8,60,.42)'; g.beginPath();
  for (const [x, y, z] of pts) if (abs(x) < EDGE && y < 2.5) { const [px, py, q] = P(x, 0, z), m = unit * q * gs * .17; g.moveTo(px + m, py); g.ellipse(px, py, m, m * .45, 0, 0, TAU); }
  g.fill();
  items.sort((p, q) => q[0] - p[0]); for (const [, f] of items) f();

  // Zahlen: Schwarm, Gegner, Veränderung
  const big = max(unit * .66, min(w, h) * .13), hit = ev ? max(0, 1 - (u - ev.t) / .9) : 0, up = n1 > n0;
  const [nx, ny] = P(X0, 0, SZ - .178 * sqrt(bird) * gs), nfs = big * (1 + .35 * hit * (up ? 1 : -.4)), base = min(ny + big * .75, (h * .985 - h * .52) / zoom + h * .52 - big * .6), shake = up ? 0 : sin(u * 26) * hit * big * .12;
  if (!verloren) number(String(count), nx + shake, base, nfs, up ? GOOD : BAD, flown ? 0 : min(1, hit * 2));
  const say = (str, x, y, v, c, fs) => { if (v <= 0 || v >= 1) return; const k = back(v * 5) * (1 - ease((v - .75) / .25)); if (k > .05) { g.save(); g.translate(x, y - v * big * .5); g.rotate(-.07); label(str, 0, 0, fs * k, min(110, max(12, fs)), c); g.restore(); } };
  if (ev && !verloren) say(ev.wrong ? ['Schiet!', 'Nee!', 'Och nö!'][floor(hash(r, ev.t) * 3)] : ['Jo!', 'Moin!', 'Läuft!'][floor(hash(r, ev.t) * 3)], cx - (nx - cx) * .8, base - big * .85, (u - ev.t - .1) / 1.3, ev.wrong ? BAD : GOOD, big * .72);
  let bossZahl = false; // steht die Zahl schon groß über dem Gegner?
  if (u < R - 1 && eaten < 1 && !verloren) { const z = r * LEN + BOSS_AT - s + SZ; if (z < 30) { bossZahl = true; const [x, y, q] = P(0, bossTop * BOSS + .55, z), fs = max(big * .8, unit * q * 1.3) * ease((30 - z) / 8); if (fs > 2) number(String(round((lv ? me.zahl : me.n - me.next) * (1 - eaten))), x, max(y, (min(w, h) * (lv ? .19 : .17) - h * .52) / zoom + h * .52 + fs * .5), fs, '#ffe14d'); } }
  if (!verloren) say((lv ? me.knapp : me.next < 3) ? 'Knapp!' : 'Satt!', cx, h * .4, (u - EAT1 - .1) / 1.45, '#ffe14d', big * 1.25);
  g.restore();

  // Rundenanzeige: fünf Tore und der Gegner
  const fs = max(8, min(w, h) * .075), my = fs * .95, vis = ease(u / .5) * (1 - ease((u - R + .5) / .5));
  /** Zeile in der Mitte, passt sich der Breite an */
  const zeile = (str, y, groesse, col = WHITE, k = 1) => { g.font = `700 100px ${FONT}`; const z = min(groesse, w * 94 / (g.measureText(str).width + 30)); if (k > .05) label(str, cx, y, z * k, max(12, round(z)), col); };
  if (verloren) {
    // Endbild: Punkte groß, darunter wer gewonnen hat
    number(String(lv.total), cx, fs * 1.6, fs * 2.3 * (1 + .2 * max(0, 1 - aus / .3)), '#ffe14d');
    const wer = [['FISCHBRÖTCHEN', 'GEWINNT!'], ['KRABBEN', 'GEWINNEN!'], ['DRUCKER', 'GEWINNT!']][me.boss];
    const zeilen = aus < 2.2 ? [`${me.n} ${me.n === 1 ? 'MÖWE' : 'MÖWEN'} < ${me.zahl}`] : lv.hoch && floor(aus / 1.1) % 2 === 0 ? ['REKORD!'] : w < h * 1.3 ? wer : [wer.join(' ')];
    zeilen.forEach((z, i) => zeile(z, fs * (3.4 + i * 1.25), fs * 1.3, aus < 2.2 ? BAD : z === 'REKORD!' ? '#ffe14d' : WHITE, aus < 2.2 ? back(aus / .3) : 1 + .05 * sin(t * 5)));
    // der Ausruf ist weg, bevor unten die Aufforderung erscheint
    if (aus > .45 && aus < 1.75) zeile(['HAPS!', 'ZWICK!', 'MAMPF!'][me.boss], h * .8, fs * 2.2, '#ffe14d', back((aus - .45) / .25) * (1 - ease((aus - 1.5) / .25)));
    g.restore(); return;
  }
  if (lv) {
    number(String(lv.total), cx, my, fs * 1.45, '#ffe14d');
    const y = fs * 2.5;
    if (!r && u < 3) zeile('◀  ▶  LENKEN!', y, fs * 1.45, WHITE, 1 + .06 * sin(t * 7));
    else if (!r && u < 6.5) zeile('MEHR ALS DER GEGNER!', y, fs * 1.15);
    else if (!bossZahl && !me.gates.some((e) => u > e.t - .1 && u < e.t + .1) && !lv.urteil) zeile('GEGNER: ' + me.zahl, y, fs, '#ffe14d');
  }
  { const s1 = (lv ? 'Stufe ' : 'Runde ') + (r + 1), c = st.labels.get(s1); if (!c) label(s1, -w, my, fs, fs); g.drawImage(st.labels.get(s1), round(fs * .4), round(my - fs * .65)); }
  g.strokeStyle = INK; g.lineWidth = max(1, fs * .14);
  for (let i = 0; i < 6; i++) { const e = me.gates[i], T = e ? e.t : EAT1, on = u >= T && (!lv || !e || !!e.side), m = fs * (i > 4 ? .4 : .25) * (1 + .6 * max(0, 1 - abs(u - T - .2) / .3)), x = w - fs * (.75 + (5 - i) * .68 + (i < 5 ? .12 : 0)); g.fillStyle = WHITE; g.beginPath(); g.arc(x, my, m, 0, TAU); g.fill(); g.stroke(); const k = on ? vis : i > 4 ? eaten : 0; if (k > 0) { g.fillStyle = e ? (e.wrong ? BAD : GOOD) : '#ff8a1f'; g.beginPath(); g.arc(x, my, max(0, m - fs * .05) * k, 0, TAU); g.fill(); } }
  g.restore();
}

export default { schwarm: { name: 'Möwen-Masse', spiel, colors: ['#ffcf33', '#ff5a2b'], draw: schwarm } };
