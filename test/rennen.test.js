// Kronkorken-Rennen mitgespielt: ein guter Bot kommt unter die besten drei, ohne Eingabe ist schnell Schluss.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueRunde, schritt } from '../js/visuals/spiel_rennen.js';

/** Hält auf den nächsten Turbo zu und wackelt, wenn er hängt */
function bot() {
  let m = null, lauf = 0;
  return (r) => {
    const c = r.C[r.me], it = r.items.find((q) => q.t < 0 && q.y > c.y - .3);
    if (r.lauf !== lauf) { lauf = r.lauf; m = { y: 0, T: 0, d: 0, u: -9 }; }
    if (c.y > m.y + .6) { m.y = c.y; m.T = r.T; }
    if (r.T - m.T > .35 && r.T > m.u) { m.u = r.T + .45; m.d = m.d ? -m.d : (c.x > 3.8 ? -1 : 1); m.T = r.T; }
    let d = (it && it.y - c.y < 5 ? it.x : c.x) - (c.x + c.vx * .18); if (Math.abs(d) < .3) d = 0; if (r.T < m.u) d = m.d;
    return { links: d < 0, rechts: d > 0 };
  };
}
/** Spielt Runde n bis zum Ende; höchstens 5 Minuten */
function spiele(n, b) {
  const r = neueRunde(n); let alt = {}, hoch = 0, stand = 0;
  while (!r.tot && r.tau < 300) {
    const h = b ? b(r) : {}, richtung = h.links && !alt.links ? 'links' : h.rechts && !alt.rechts ? 'rechts' : ''; alt = h;
    const l = r.lauf; schritt(r, { ...h, richtung });
    // Niemand steckt fest: der eigene Korken kommt voran
    if (r.lauf !== l || r.T < 0 || r.ziel >= 0 || r.C[r.me].y > hoch + 1) { hoch = r.lauf !== l ? 0 : r.C[r.me].y; stand = r.tau; }
    assert.ok(r.tot || r.tau - stand < 8, `Runde ${n} hängt bei y=${r.C[r.me].y}`);
    assert.ok(Number.isInteger(r.total));
  }
  assert.ok(r.tot > 0, `Runde ${n} endet nicht`);
  return r;
}

test('ein guter Bot schafft in mindestens 20 Runden den ersten Lauf unter die besten drei', () => {
  let geschafft = 0;
  for (let n = 0; n < 30; n++) if (spiele(5000 + n, bot()).lauf > 1) geschafft++;
  assert.ok(geschafft >= 20, `nur ${geschafft}`);
});

test('ohne Eingabe endet jede Runde nach höchstens drei Läufen, meist hinten', () => {
  let hinten = 0;
  for (let n = 0; n < 150; n++) {
    const r = spiele(7000 + n);
    assert.ok(r.lauf <= 3 && r.tot >= 5, `Runde ${n}: Lauf ${r.lauf}, ${r.tot} s`);
    if (r.platz >= 5) hinten++;
  }
  assert.ok(hinten > 110, `nur ${hinten} hinten`);
});

test('gleiche Eingaben, gleiche Runde', () => {
  const a = spiele(42, bot()), b = spiele(42, bot()), was = (r) => [r.tot, r.total, r.lauf, r.platz, r.C.map((c) => [c.x, c.y])];
  assert.deepEqual(was(a), was(b));
});

test('ein Druck wirkt im selben Schritt', () => {
  const r = neueRunde(7); for (let i = 0; i < 300; i++) schritt(r, {});
  const x = r.C[r.me].x; schritt(r, { richtung: x > 3.8 ? 'links' : 'rechts' });
  assert.ok(Math.abs(r.C[r.me].x - x) > .02);
});
