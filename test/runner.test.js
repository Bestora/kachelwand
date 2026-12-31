import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.addEventListener = () => {};
const { neueRunde, schritt, hoehe, LANG, SPRUNG, tempo } = await import('../js/visuals/runner.js');
const { DT } = await import('../js/spiel.js');
const NICHTS = { druck: false, a: false, richtung: '', links: false, rechts: false, hoch: false, runter: false, halten: false };
const HERO = .9;

/** Zielt auf die freie Spur der nächsten Reihe und springt über Kisten */
function bot(r) {
  const q = r.reihen.find((x) => !x.durch); if (!q) return NICHTS;
  if (r.ziel !== q.weg) return { ...NICHTS, richtung: q.weg < r.ziel ? 'links' : 'rechts' };
  const sek = (q.z + .3 - r.s - HERO) / tempo(r.tau);
  return q.low[q.weg + 1] && r.j < 0 && sek < .4 ? { ...NICHTS, a: true } : NICHTS;
}
const spiele = (n, wer, bis = 600) => { const r = neueRunde(n); while (!r.tot && r.tau < bis) schritt(r, wer(r)); return r; };

test('Runner: jede Runde ist 60 s lang lösbar', () => {
  for (let n = 1000; n < 1200; n++) { const r = spiele(n * 4999, bot, 60); assert.equal(r.tot, 0, `Runde ${n * 4999}: Ende nach ${r.tot.toFixed(1)} s`); assert.ok(Number.isInteger(r.total) && r.total > 500); }
});
test('Runner: am Anfang sind zwei Spuren frei, nie alle drei durch Container zu', () => {
  for (let n = 1; n < 30; n++) spiele(n * 7919, (r) => {
    for (const q of r.reihen) { assert.ok(!q.tall[q.weg + 1], 'freie Spur verstellt'); if (q.k < 6) assert.ok(q.tall.filter(Boolean).length <= 1); }
    return bot(r);
  }, 90);
});
test('Runner: ohne Eingabe endet die Runde von selbst, nicht vor 5 s', () => {
  for (let n = 1; n < 200; n++) { const r = spiele(n * 3571, () => NICHTS); assert.ok(r.tot >= 5 && r.tot < 12, `Runde ${n}: ${r.tot}`); }
});
test('Runner: auch wer alles richtig macht, aber 250 ms spät dran ist, kommt nicht ewig weiter', () => {
  for (let n = 1; n < 20; n++) { const alt = []; const r = spiele(n * 131, (x) => { alt.push(bot(x)); return alt.length > 15 ? alt[alt.length - 16] : NICHTS; }, 400); assert.ok(r.tot > 0, `läuft noch nach ${r.tau.toFixed(0)} s`); }
});
test('Runner: gleiche Eingaben, gleiche Runde; nach dem Ende steht alles', () => {
  const a = spiele(4711, bot, 45), b = spiele(4711, bot, 45);
  assert.deepEqual(a, b);
  const r = spiele(4711, () => NICHTS), { s, total, tau } = r;
  for (let i = 0; i < 300; i++) schritt(r, { ...NICHTS, a: true, richtung: 'links' });
  assert.deepEqual([r.s, r.total], [s, total]); assert.ok(r.tau > tau + 4.9);
});
test('Runner: Druck wirkt im selben Schritt, ein zweiter im Wechsel zählt auch', () => {
  const r = neueRunde(5); schritt(r, { ...NICHTS, richtung: 'links' });
  assert.ok(r.pos < -.2); schritt(r, { ...NICHTS, richtung: 'rechts' }); schritt(r, { ...NICHTS, richtung: 'rechts' });
  assert.equal(r.ziel, 1); for (let i = 0; i < 40; i++) schritt(r, NICHTS); assert.equal(r.pos, 1);
  schritt(r, { ...NICHTS, a: true }); assert.ok(hoehe(r) > 0);
  let lang = 1; while (r.j >= 0) { schritt(r, NICHTS); lang++; } assert.ok(Math.abs(lang * DT - SPRUNG) < .05);
  assert.ok(LANG > 0);
});
