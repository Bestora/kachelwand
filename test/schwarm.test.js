import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { neueRunde, schritt } = await import('../js/visuals/spiel_schwarm.js');

const NICHTS = { druck: false, a: false, richtung: '', links: false, rechts: false };
const druck = (richtung) => ({ ...NICHTS, druck: true, richtung });
/** Liest das nächste Tor und drückt zum besseren. spaet: Verzögerung in Schritten, patzer: jeder wievielte Zug falsch ist */
function bot({ spaet = 0, patzer = 0 } = {}) {
  let zug = 0, key = '', ab = 0, seite = 0;
  return (r) => {
    const p = r.plan(r.sec), e = p.gates[r.gi];
    if (!e) return NICHTS;
    if (key !== r.sec + '/' + r.gi) { key = r.sec + '/' + r.gi; ab = spaet; seite = e.ops[0].f(p.n) > e.ops[1].f(p.n) ? -1 : 1; if (patzer && ++zug % patzer === 0) seite = -seite; }
    if (ab-- > 0 || r.ziel * seite > .5) return NICHTS;
    return druck(seite < 0 ? 'links' : 'rechts');
  };
}
function lauf(seed, spieler, bis = 300) {
  const r = neueRunde(seed);
  for (let i = 0; i < bis * 60 && !r.tot; i++) schritt(r, spieler(r));
  return r;
}
const runden = Array.from({ length: 40 }, (_, i) => 1000 + i * 7919);
const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;

test('Schwarm: guter Bot schafft in jeder Runde 60 s, auch mit 150 ms Verzögerung', () => {
  for (const spaet of [0, 9]) for (const seed of runden) { const r = lauf(seed, bot({ spaet }), 61); assert.ok(!r.tot, `Runde ${seed}: Ende nach ${r.tot.toFixed(1)} s in Abschnitt ${r.sec}`); }
});
test('Schwarm: der beste Weg reicht in jedem Abschnitt, der erste verzeiht Fehler', () => {
  for (const seed of runden) { const r = neueRunde(seed); for (let k = 0; k < 30; k++) { const p = r.plan(k); assert.ok(p.zahl <= p.best && p.zahl > p.next, `Runde ${seed}, Abschnitt ${k}`); } }
});
test('Schwarm: ohne Eingabe endet die Runde im ersten Abschnitt, nicht vor 5 s', () => {
  for (const seed of runden) { const r = lauf(seed, () => NICHTS); assert.ok(r.tot > 5 && r.tot < 25 && r.sec === 0, `${seed}: ${r.tot}`); }
});
test('Schwarm: nach dem Ende bleiben Punkte stehen, Punkte sind ganzzahlig', () => {
  const r = lauf(1000, () => NICHTS), p = r.total;
  for (let i = 0; i < 900; i++) schritt(r, druck('rechts'));
  assert.equal(r.total, p); assert.ok(Number.isInteger(p) && p > 0); assert.ok(r.tau - r.tot > 14.9);
});
test('Schwarm: ein Druck wirkt im selben Schritt, Halten schiebt weiter', () => {
  const r = neueRunde(5); schritt(r, druck('rechts')); assert.ok(r.X > .2);
  schritt(r, druck('links')); for (let i = 0; i < 60; i++) schritt(r, { ...NICHTS, links: true }); assert.ok(r.X < -1.1);
});
test('Schwarm: gleiche Eingaben ergeben gleiche Runde', () => {
  const a = lauf(4242, bot({ spaet: 12, patzer: 5 })), b = lauf(4242, bot({ spaet: 12, patzer: 5 }));
  assert.deepEqual([a.tot, a.total, a.hist], [b.tot, b.total, b.hist]);
});
test('Schwarm: Dauer je Können', (t) => {
  const dauer = (o) => mittel(runden.map((s) => lauf(s, bot(o)).tot || 300));
  const schwach = dauer({ spaet: 15, patzer: 7 });
  t.diagnostic(`gut ${dauer({}).toFixed(0)} s, 250 ms spät ${dauer({ spaet: 15 }).toFixed(0)} s, spät und jeder 7. falsch ${schwach.toFixed(0)} s, jeder 4. falsch ${dauer({ spaet: 15, patzer: 4 }).toFixed(0)} s`);
  assert.ok(schwach > 15 && schwach < 60);
});
