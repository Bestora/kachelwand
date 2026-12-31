import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.addEventListener = () => {};
const { neueRunde, schritt } = await import('../js/visuals/spiel_anker.js');

/** Sucht den billigsten Weg durch die nächsten Zeilen: liefert -1 (links), 0 oder 1 */
function wahl(r) {
  const c0 = Math.floor(r.ziel); let row = Math.floor(r.y + .5); while (row < r.y + 8 && !r.rows[row]?.[c0]) row++;
  const kost = (q) => (!q ? 0 : q.m === 'barrel' ? 9 : q.m === 'chest' ? .2 : q.m === 'power' ? -2 : q.hp), memo = new Map();
  const weg = (c, y) => {
    if (y > row + 7) return 0; const k = y * 10 + c; if (memo.has(k)) return memo.get(k);
    let best = 1e9; for (const d of [0, -1, 1]) { const n = c + d; if (n < 0 || n > 5) continue; best = Math.min(best, (d ? kost(r.rows[y - 1]?.[n]) * .8 + .15 : 0) + kost(r.rows[y]?.[n]) + weg(n, y + 1)); }
    memo.set(k, best); return best;
  };
  let best = 1e9, to = 0; for (const d of [0, -1, 1]) {
    const n = c0 + d; if (n < 0 || n > 5) continue; const q = r.rows[Math.floor(r.y)]?.[n];
    const v = (d ? (q ? (q.m === 'barrel' ? 9 : q.hp * .8) : 0) + .15 : 0) + kost(r.rows[row]?.[n]) + weg(n, row + 1); if (v < best - .01) { best = v; to = d; }
  }
  return to;
}
function spiele(n, bot, bis = 600) {
  const r = neueRunde(n); let f = 0;
  while (!r.tot && r.tau < bis) { const d = bot(r, f++); schritt(r, { richtung: d < 0 ? 'links' : d > 0 ? 'rechts' : '' }); }
  return r;
}
const bot = (r, f) => (f % 6 ? 0 : wahl(r));
const RUNDEN = Array.from({ length: 30 }, (_, i) => 1000 + i * 7919);

test('Anker: ein Bot schafft in jeder Runde 60 s', () => {
  for (const n of RUNDEN) { const r = spiele(n, bot, 60); assert.ok(!r.tot, `Runde ${n} endet nach ${r.tot.toFixed(1)} s`); }
});
test('Anker: ohne Eingabe endet die Runde von selbst, aber nicht vor 5 s', () => {
  for (const n of RUNDEN) { const r = spiele(n, () => 0); assert.ok(r.tot > 5 && r.tot < 120, `Runde ${n}: ${r.tot}`); }
});
test('Anker: auch der beste Bot wird irgendwann geschnappt', () => {
  for (const n of RUNDEN.slice(0, 5)) assert.ok(spiele(n, bot).tot > 0);
});
test('Anker: gleiche Eingaben ergeben die gleiche Runde, Punkte sind ganzzahlig', () => {
  const a = spiele(4711, bot, 45), b = spiele(4711, bot, 45);
  assert.deepEqual([a.total, a.x, a.y, a.J, a.tau], [b.total, b.x, b.y, b.J, b.tau]);
  assert.ok(a.total > 0 && Number.isInteger(a.total));
});
test('Anker: ein kurzer Druck rückt eine Spalte, Halten fährt weiter', () => {
  const r = neueRunde(1), still = { richtung: '' };
  schritt(r, { richtung: 'links' }); assert.ok(r.x < 3.4, 'wirkt im selben Schritt');
  for (let i = 0; i < 20; i++) schritt(r, still);
  assert.ok(Math.abs(r.x - 2.5) < .05);
  const s = neueRunde(1); for (let i = 0; i < 40; i++) schritt(s, { richtung: '', rechts: true });
  assert.ok(s.x > 4.9, 'aus der Mitte bis nach rechts außen');
});
test('Anker: nach dem Ende bewegt sich nur noch die Uhr', () => {
  const r = spiele(5, () => 0), vor = [r.total, r.x, r.y, r.J];
  for (let i = 0; i < 300; i++) schritt(r, { richtung: 'links', links: true });
  assert.deepEqual([r.total, r.x, r.y, r.J], vor); assert.ok(r.tau > r.tot + 4.9);
});
