import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.indexedDB = { open: () => ({}) };
const { homography, project, isConvex, tileRects, itemIndex, itemFor } = await import('../js/geometry.js');
const { parseUrl } = await import('../js/content.js');

test('Homographie trifft alle vier Ecken', () => {
  const pts = [[10, 20], [300, 60], [280, 240], [30, 200]];
  const m = homography(200, 100, pts);
  [[0, 0], [200, 0], [200, 100], [0, 100]].forEach(([x, y], i) => {
    const p = project(m, x, y);
    assert.ok(Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) < 1e-6);
  });
});
test('Überschlagene Vierecke werden abgelehnt', () => {
  assert.ok(isConvex([[0, 0], [100, 0], [100, 100], [0, 100]]));
  assert.ok(!isConvex([[0, 0], [100, 100], [100, 0], [0, 100]]));
});
test('Kacheln füllen die Fläche samt Fugen', () => {
  const last = tileRects(500, 200, { cols: 5, rows: 2, gapX: .1, gapY: .2 }).at(-1);
  assert.ok(Math.abs(last.x + last.w - 500) < 1e-9 && Math.abs(last.y + last.h - 200) < 1e-9);
});
test('Verteilung auf Kacheln', () => {
  const s = { items: [1, 2], at: 0, spread: 'columns' };
  assert.equal(itemIndex(s, 1, 1, 0), 1);
  assert.equal(itemIndex({ ...s, spread: 'checker' }, 1, 1, 0), 0);
  assert.equal(itemIndex({ ...s, items: [] }, 0, 0, 3), -1);
});
test('Links werden erkannt', () => {
  for (const u of ['https://youtu.be/dQw4w9WgXcQ?t=3', 'youtube.com/watch?list=a&v=dQw4w9WgXcQ', 'https://www.youtube.com/shorts/dQw4w9WgXcQ'])
    assert.deepEqual([parseUrl(u).type, parseUrl(u).src], ['youtube', 'dQw4w9WgXcQ']);
  assert.equal(parseUrl('https://giphy.com/gifs/cat-fun-abc123').src, 'https://media.giphy.com/media/abc123/giphy.gif');
  assert.equal(parseUrl('http://x.de/a.GIF?b=1').src, 'https://x.de/a.GIF?b=1');
  assert.equal(parseUrl('https://x.de/clip.mp4').type, 'video');
  assert.equal(parseUrl('https://x.de/seite').type, 'probe');
  assert.equal(parseUrl('javascript:alert(1)'), null);
});
test('Einzelne Kacheln gehen vor', () => {
  const s = { items: [{ id: 'a' }], pool: [{ id: 'b' }], cells: { '1,0': 'b', '2,0': 'off', '3,0': 'weg' }, at: 0, spread: 'same' };
  assert.deepEqual([0, 1, 2, 3].map((c) => itemFor(s, c, 0, 0)?.id), ['a', 'b', undefined, 'a']);
  assert.equal(itemFor({ ...s, spread: 'span' }, 1, 0, 0).id, 'a');
});

const { neueRunde, schritt } = await import('../js/visuals/spiel_flatter.js');
/** Bot tippt, sobald die Möwe unter die Mitte der nächsten Lücke sinkt. */
function bot(n, sekunden, { traege = 0, zittern = 0 } = {}) {
  const r = neueRunde(n), plan = [];
  for (let i = 0; i < sekunden * 60 && !r.tot; i++) {
    const o = r.obs.find((q) => q.x > r.x - .95), soll = o.aim + .35 + zittern * Math.sin(i * 1.7 + n);
    if (r.y > soll && r.v > -1.5 && r.tau > .8 && !(plan.at(-1) > i - 9)) plan.push(i + traege);
    schritt(r, plan.includes(i));
  }
  return r;
}
test('Flatter-Möwe: jede Runde ist schaffbar', () => {
  for (let n = 1; n <= 40; n++) { const r = bot(n, 90); assert.equal(r.tot, 0, `Runde ${n} endet nach ${r.tot} s`); assert.ok(r.total > 300); }
});
test('Flatter-Möwe: wer nichts drückt, landet im Wasser', () => {
  const r = neueRunde(3); for (let i = 0; i < 600; i++) schritt(r, false);
  assert.ok(r.tot > 1 && r.tot < 3 && r.nass);
});
