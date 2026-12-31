import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { neueRunde, schritt, fang } = await import('../js/visuals/spiel_stapel.js');
const { hash } = await import('../js/visuals/kit.js');

/** druck(r, frame) → boolean; liefert die Runde nach dem Ende oder nach max Sekunden */
function spiele(n, druck, sek = 600) {
  const r = neueRunde(n);
  for (let f = 0; f < sek * 60 && !r.tot; f++) schritt(r, { druck: druck(r, f) });
  return r;
}
// Guter Bot: drückt, wenn der Container gerade über der Spitze ist
const gut = () => (r) => { const q = r.hang; return q.rel === null && q.age > .2 && Math.abs(q.off) <= Math.max(.05, Math.abs(q.vel) / 90); };
// Schlechter Bot: 250 ms zu spät, jeder siebte Druck irgendwann
function schlecht() {
  let an = -1, i = 0, war = 9;
  return (r, f) => {
    const q = r.hang;
    if (q.rel !== null) { an = -1; war = 9; return false; }
    if (i !== q.i) { i = q.i; an = -1; war = 9; if (q.i % 7 === 0) an = f + 20 + Math.floor(hash(r.n, q.i) * 120); }
    if (an < 0 && q.age > .2 && Math.sign(q.off) !== Math.sign(war) && war !== 9) an = f + 15;
    war = q.off; return f === an;
  };
}
const mittel = (a) => a.reduce((p, q) => p + q, 0) / a.length;
const runden = [...Array(40)].map((_, i) => 1000 + i * 7919);

test('Stapel: ein guter Bot schafft 60 s', () => {
  const l = runden.map((n) => spiele(n, gut(), 180));
  for (const r of l) assert.ok(!r.tot || r.tot > 60, `Runde ${r.n} nach ${r.tot} s vorbei`);
  for (const r of l) { assert.ok(Number.isInteger(r.total) && r.total > 30); assert.ok(r.c.every((e) => e.wd >= .6 && e.wd <= 3.2)); }
});
test('Stapel: ohne Eingabe endet die Runde von selbst, aber nicht vor 5 s', () => {
  for (const n of runden) { const r = spiele(n, () => false, 60); assert.ok(r.tot > 5 && r.tot < 40, `Runde ${n}: ${r.tot}`); }
});
test('Stapel: gleiche Eingaben, gleiche Runde', () => {
  assert.deepEqual(spiele(4711, schlecht()), spiele(4711, schlecht()));
});
test('Stapel: der erste Druck kann nicht verlieren, ein Volltreffer rastet ein', () => {
  for (let f = 12; f < 400; f += 3) { const r = spiele(5, (_, i) => i === f, f / 60 + .5); assert.ok(!r.tot && r.c.length === 2, `Druck bei Bild ${f}`); }
  const r = spiele(5, gut(), 30);
  assert.ok(r.c.slice(1).every((e) => e.combo && e.miss === 0 && fang(e.i) > 0));
  assert.ok(r.total > r.c.length - 1, 'Bonus zählt');
});
test('Stapel: schlechter Bot kommt ein Stück weit', (t) => {
  const d = runden.map((n) => spiele(n, schlecht()).tot), g = runden.map((n) => spiele(n, gut()).tot || 600);
  t.diagnostic(`schlechter Bot: ${mittel(d).toFixed(1)} s (${Math.min(...d).toFixed(1)}–${Math.max(...d).toFixed(1)}), guter Bot: ${mittel(g).toFixed(1)} s (${Math.min(...g).toFixed(1)}–${Math.max(...g).toFixed(1)})`);
  assert.ok(mittel(d) > 8);
});
