import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueRunde, schritt } from '../js/visuals/spiel_presse.js';

/** Bot: drückt, wenn das nächste Ding beim Aufschlag (0,1 s später) in der Mitte liegt. spaet = Reaktionszeit, falsch = jedes n-te Ding verkehrt */
function spiele(n, { sek = 60, spaet = 0, falsch = 0 } = {}) {
  const r = neueRunde(n), fertig = new Set();
  let fehlgriffe = 0;
  while (!r.tot && r.tau < sek) {
    const v = r.v || .72, d = r.dinge.find((q) => !q.tp && !fertig.has(q.k) && q.x > -.6);
    let druck = false;
    if (d && d.x - v * (.1 - spaet) <= .02) {
      const verkehrt = !!falsch && d.k % falsch === falsch - 1;
      if (d.bad === verkehrt) druck = r.u >= .24;
      if (druck || d.bad !== verkehrt) fertig.add(d.k);
      if (verkehrt) fehlgriffe++;
    }
    schritt(r, druck);
  }
  return r;
}

test('Presse: ein guter Bot hält in 40 Runden 60 s durch, ohne ein Leben zu verlieren', () => {
  for (let i = 0; i < 40; i++) {
    const r = spiele(1000 + i * 7919);
    assert.equal(r.tot, 0, `Runde ${i} endet nach ${r.tot.toFixed(1)} s (${r.warum})`);
    assert.equal(r.leben, 3, `Runde ${i}: ${r.warum}`);
    assert.ok(Number.isInteger(r.total) && r.total > 0);
  }
});

test('Presse: auch mit 100 ms Verzögerung sind 60 s schaffbar', () => {
  for (let i = 0; i < 20; i++) assert.equal(spiele(5000 + i * 31, { spaet: .1 }).tot, 0);
});

test('Presse: ohne Eingabe endet die Runde von selbst, aber nicht vor 5 s', () => {
  for (let i = 0; i < 40; i++) {
    const r = neueRunde(i * 97 + 3);
    while (!r.tot && r.tau < 60) schritt(r, false);
    assert.ok(r.tot > 5 && r.tot < 15, `Runde ${i}: ${r.tot}`);
    assert.equal(r.total, 0);
    const { total, weg } = r, tau = r.tau; schritt(r, true); // danach läuft nur noch die Uhr
    assert.deepEqual([r.total, r.weg], [total, weg]); assert.ok(r.tau > tau);
  }
});

test('Presse: gleiche Eingaben ergeben gleiche Runde', () => {
  const a = spiele(4711, { sek: 90, spaet: .25, falsch: 7 }), b = spiele(4711, { sek: 90, spaet: .25, falsch: 7 });
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('Presse: die Dinge liegen nie so dicht, dass zwei gleichzeitig unter dem Stempel sind', () => {
  const r = neueRunde(12);
  for (let i = 0; i < 200 * 60; i++) {
    schritt(r, false); r.leben = 3; r.tot = 0;
    for (let j = 1; j < r.dinge.length; j++) assert.ok(r.dinge[j].x - r.dinge[j - 1].x >= 1.39);
  }
});
