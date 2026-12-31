import test from 'node:test';
import assert from 'node:assert/strict';
import { neueRunde, schritt } from '../js/visuals/spiel_strudel.js';

const RICHTUNGEN = ['links', 'rechts', 'hoch', 'runter'];
/** Hält auf den lohnendsten Happen zu, mit bis zu zwei Richtungen */
function bot(r) {
  let best = null, bq = -1e9;
  for (const o of r.items) {
    if (o.tc < 1e8 || o.s > r.R * .82 || Math.abs(o.x) > 15.5 || o.y > 31 || o.y < -6.5) continue;
    const q = (1 + .5 * o.s) / (Math.hypot(o.x - r.x, o.y - r.y) + 1.5); if (q > bq) { bq = q; best = o; }
  }
  if (!best) return {};
  const dx = best.x - r.x, dy = best.y - r.y, m = Math.max(Math.abs(dx), Math.abs(dy)) * .42;
  return { links: dx < -m, rechts: dx > m, runter: dy < -m, hoch: dy > m };
}
function lauf(n, spieler, bis = 300) {
  const r = neueRunde(n); let ein = {}, f = 0;
  while (!r.tot && r.tau < bis) { if (f++ % 6 === 0) ein = spieler(r); schritt(r, { richtung: '', ...ein }); }
  return r;
}
const RUNDEN = Array.from({ length: 24 }, (_, i) => 1000 + i * 7919);

test('Strudel: der Bot hält in jeder Runde 50 s durch, und jede Runde endet', () => {
  for (const n of RUNDEN) {
    const r = lauf(n, bot);
    assert.ok(r.tot >= 50 && r.tot < 135, `Runde ${n}: ${r.tot}`);
    assert.ok(Number.isInteger(r.total) && r.total > 0);
  }
});
test('Strudel: ohne Eingabe endet die Runde von selbst, aber nicht vor 10 s', () => {
  for (const n of RUNDEN) { const r = lauf(n, () => ({})); assert.ok(r.tot >= 10 && r.tot < 40, `Runde ${n}: ${r.tot}`); }
});
test('Strudel: gleiche Eingaben, gleiche Runde', () => {
  const bild = () => { const r = lauf(4242, bot, 40); return [r.x, r.y, r.R, r.total, r.zeit, r.items.length]; };
  assert.deepEqual(bild(), bild());
});
test('Strudel: ein kurzer Druck gleitet weiter, der Hafen hält ihn fest, nach dem Ende zählen die Punkte nicht mehr', () => {
  for (const d of RICHTUNGEN) {
    const r = neueRunde(7); schritt(r, { richtung: d });
    assert.ok(r.vx || r.vy, 'wirkt im selben Schritt');
    for (let i = 0; i < 600; i++) schritt(r, { richtung: '' });
    assert.ok(Math.abs(r.x) <= 13.01 && r.y >= -5.51 && r.y <= 30.01);
    assert.ok(Math.abs(d === 'links' || d === 'rechts' ? r.x : r.y) > 4, d);
  }
  const r = lauf(7, () => ({})), total = r.total, tau = r.tau;
  for (let i = 0; i < 600; i++) schritt(r, { richtung: 'links', links: true });
  assert.equal(r.total, total); assert.ok(r.tau > tau + 9.9);
});
