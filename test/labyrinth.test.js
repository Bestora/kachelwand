import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueRunde, schritt, spiel } from '../js/visuals/spiel_labyrinth.js';

const WEG = { '-1,0': 'links', '1,0': 'rechts', '0,-1': 'hoch', '0,1': 'runter' };
/** Sucht per Breitensuche die nächste Beute und meidet Möwen */
function zug(r) {
  const { M, S } = r.R, C = S.crab, nc = M.nc;
  if (r.welle || C.flug) return '';
  const riese = r.R.power > r.T + 20;
  const feinde = S.gulls.filter((o) => o.mode === 'n' && !(o.n === M.nest && o.to === M.nest) && !(!o.i && r.T < o.raus - 30));
  const angst = riese ? S.gulls.filter((o) => o.mode === 'scared' && o.n !== M.nest) : [];
  // gefährlich ist ein Feld, wenn eine Möwe ungefähr so früh dort sein kann wie die Krabbe
  const gefahr = (m, d) => feinde.some((o) => Math.max(0, o.t1 - r.T) + M.dist[o.to][m] * Math.max(5, o.t1 - o.t0 > 30 ? 12 : o.t1 - o.t0) < Math.min(d, 6) * 8 + 4);
  const key = (a, b) => { const q = Math.abs(a - b); return q === 1 ? Math.min(a, b) * 3 + 1 : q === nc ? Math.min(a, b) * 3 + 2 : -1; };
  const da = (k) => k >= 0 && M.at[k] >= 0 && S.eaten[M.at[k]] > 1e8;
  // entschieden wird für die nächste Kreuzung; direkt hinter einer darf man dort noch abbiegen
  const K = C.to !== C.n && C.p >= .34 ? C.to : C.n;
  let best = null, bw = 1e9;
  const seen = new Set([K]), q = [[K, null, 0]];
  for (let i = 0; i < q.length; i++) {
    const [n, f, d] = q[i];
    if ((angst.some((o) => o.to === n) || S.treats.some((t) => t.n === n && !t.got && t.t1 > r.T + d * 8)) && f && d < bw) { bw = d; best = f; }
    for (const [m, dx, dy] of M.adj[n]) {
      const nf = f || WEG[[dx, dy]];
      if (da(key(n, m)) || da(m * 3)) { const w = d + (da(key(n, m)) ? .5 : 1) - (nf === r.want ? .3 : 0); if (w < bw && !gefahr(m, d + 1)) { bw = w; best = nf; } }
      if (!seen.has(m) && !gefahr(m, d + 1)) { seen.add(m); q.push([m, nf, d + 1]); }
    }
  }
  if (best) return best;
  let far = -1; for (const [m, dx, dy] of M.adj[K]) { const v = Math.min(99, ...feinde.map((o) => M.dist[o.to][m])); if (v > far) { far = v; best = WEG[[dx, dy]]; } }
  return best || '';
}

const FORMEN = [{ nc: 9, nr: 4 }, { nc: 5, nr: 5 }, { nc: 5, nr: 7 }, { nc: 13, nr: 4 }];
/** gut: entscheidet alle 50 ms. schlecht: 250 ms zu spät, jeder siebte Zug falsch */
function lauf(n, form, art, max = 400) {
  const r = neueRunde(n, form), schlange = []; let zahl = 0, leer = 0;
  for (let i = 0; i < max * 60 && !r.tot; i++) {
    let w = i % 3 ? '' : art === 'ohne' ? '' : zug(r);
    if (w === r.want) w = '';
    if (art === 'schlecht') { if (w && ++zahl % 7 === 0) w = ['links', 'rechts', 'hoch', 'runter'][(n + zahl) % 4]; schlange.push(w); w = schlange.length > 15 ? schlange.shift() : ''; }
    schritt(r, { richtung: w });
    if (r.b && !leer) leer = r.tau;
  }
  return { r, leer };
}
const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const bericht = (name, l) => console.log(name, 'Dauer', mittel(l.map((x) => x.r.tot)).toFixed(1), 's, min', Math.min(...l.map((x) => x.r.tot)).toFixed(1), 'max', Math.max(...l.map((x) => x.r.tot)).toFixed(1), '· Becken 1 leer', l.filter((x) => x.leer).length + '/' + l.length, 'nach', mittel(l.filter((x) => x.leer).map((x) => x.leer)).toFixed(1), 's · Punkte', mittel(l.map((x) => x.r.total)).toFixed(0));

test('labyrinth: guter Bot leert das erste Becken in mindestens 20 Runden, keine Runde läuft ewig', () => {
  for (const f of FORMEN) {
    const l = Array.from({ length: 40 }, (_, i) => lauf(1000 + i * 37, f, 'gut'));
    bericht(`gut ${f.nc}x${f.nr}`, l);
    assert.ok(l.filter((x) => x.leer).length >= 20);
    for (const x of l) { assert.ok(x.r.tot > 0 && x.r.tot < 240, 'Runde endet'); assert.ok(Number.isInteger(x.r.total)); }
  }
});

test('labyrinth: auch der schlechte Bot kommt über den Anfang', () => {
  for (const f of FORMEN) {
    const l = Array.from({ length: 40 }, (_, i) => lauf(5000 + i * 41, f, 'schlecht'));
    bericht(`schlecht ${f.nc}x${f.nr}`, l);
    for (const x of l) assert.ok(x.r.tot > 8 && x.r.tot < 240);
  }
});

test('labyrinth: ohne Eingabe endet die Runde von selbst, nicht vor 5 s', () => {
  for (const f of FORMEN) {
    const l = Array.from({ length: 60 }, (_, i) => lauf(77 + i * 13, f, 'ohne', 200));
    bericht(`ohne ${f.nc}x${f.nr}`, l);
    for (const x of l) assert.ok(x.r.tot > 8 && x.r.tot < 90, `${x.r.n}: ${x.r.tot}`);
  }
});

test('labyrinth: gleiche Eingaben, gleiche Runde', () => {
  const bild = () => { const { r } = lauf(4242, FORMEN[0], 'schlecht'); return JSON.stringify([r.tot, r.total, r.T, r.R.S.falls, r.R.S.pops]); };
  assert.equal(bild(), bild());
});

test('labyrinth: Umkehren wirkt sofort, Richtung wird gemerkt, Ende rechnet nur weiter', () => {
  const r = neueRunde(1, FORMEN[0]), C = r.R.S.crab;
  const d = r.R.M.adj[C.n][0], name = WEG[[d[1], d[2]]], gegen = WEG[[-d[1], -d[2]]];
  for (let i = 0; i < 6; i++) schritt(r, { richtung: i ? '' : name });
  const p = C.p; assert.ok(p > 0);
  schritt(r, { richtung: gegen });
  assert.deepEqual(C.dir, [-d[1], -d[2]].map((v) => v || 0));
  assert.equal(r.want, gegen);
  while (!r.tot) schritt(r, {});
  const punkte = r.total; for (let i = 0; i < 900; i++) schritt(r, { richtung: 'links' });
  assert.equal(r.total, punkte);
  assert.equal(spiel.tasten, 'kreuz');
});
