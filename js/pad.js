// Eingabe für Spiele. Gamepad, Tastatur und Handy landen als dieselben Tasten hier:
// a (Hauptknopf), b (nächstes Spiel), y (Playlist), ende, links, rechts, hoch, runter.
const HALT = 180; // so lange gilt ein Druck, falls gerade kein Bild gezeichnet wurde
export const RICHTUNG = ['links', 'rechts', 'hoch', 'runter'];
let an = false, melden = () => {}, bereit = () => true, alt = new Map(), offen = [], tasteZuletzt = -1e9;
const gehalten = { pad: new Set(), tasten: new Set(), handy: new Set() };

/** Eine Taste geht runter oder hoch */
export function eingang(k, runter, quelle) {
  if (runter) offen.push({ k, at: performance.now() });
  gehalten[quelle][runter ? 'add' : 'delete'](k);
}
export const loslassen = (quelle) => gehalten[quelle].clear();
const frisch = () => { const jetzt = performance.now(); offen = offen.filter((e) => jetzt - e.at < HALT); return offen; };
/** War diese Taste gedrückt? Verbraucht den Druck. */
export const nimm = (k) => { const da = frisch().some((e) => e.k === k); if (da) offen = offen.filter((e) => e.k !== k); return da; };
/** Alles, was seit dem letzten Bild kam: irgendein Druck, der Hauptknopf, die letzte Richtung und was gerade gehalten wird */
export function nehmen() {
  const l = frisch().filter((e) => e.k !== 'ende'); offen = [];
  const h = (k) => gehalten.pad.has(k) || gehalten.tasten.has(k) || gehalten.handy.has(k);
  return { druck: l.length > 0, a: l.some((e) => !RICHTUNG.includes(e.k)), richtung: l.filter((e) => RICHTUNG.includes(e.k)).at(-1)?.k || '', links: h('links'), rechts: h('rechts'), hoch: h('hoch'), runter: h('runter'), halten: h('a') };
}

const alle = () => {
  for (const q of [navigator, top.navigator]) { // die App läuft in einem Rahmen, manche Browser geben Gamepads nur der Hülle
    try { const l = Array.from(q.getGamepads?.() || []).filter((p) => p && p.connected !== false); if (l.length) return l; } catch { /* dort nicht erlaubt */ }
  }
  return [];
};
/** Womit am Gerät gespielt wird: 'pad', 'tasten' oder leer. Danach richtet sich, was die Wand anzeigt. */
export const geraet = () => (an && alt.size ? 'pad' : an && performance.now() - tasteZuletzt < 600000 ? 'tasten' : '');

const KNOPF = ['a', 'b', 'a', 'y', 'a', 'a', 'a', 'a', 'ende', 'a', null, null, 'hoch', 'runter', 'links', 'rechts'];
/** Je Bildschirmbild aufrufen: erkennt frisch gedrückte Tasten */
export function abfragen() {
  if (!an) return;
  const neu = new Map();
  for (const p of alle()) {
    const id = p.index + p.id, jetzt = new Set(), [x = 0, y = 0] = p.axes || [];
    p.buttons.forEach((b, i) => { if (KNOPF[i] && (typeof b === 'object' ? b.pressed || b.value > .5 : b > .5)) jetzt.add(i); });
    if (Math.abs(x) > .55 && Math.abs(x) > Math.abs(y)) jetzt.add(x < 0 ? 14 : 15); else if (Math.abs(y) > .55) jetzt.add(y < 0 ? 12 : 13); // Stick
    const vor = alt.get(id);
    if (!vor) { if (!alt.size && !neu.size) melden(true); }
    else {
      for (const i of jetzt) if (!vor.has(i)) eingang(KNOPF[i], true, 'pad');
      for (const i of vor) if (!jetzt.has(i)) eingang(KNOPF[i], false, 'pad');
    }
    neu.set(id, vor ? jetzt : new Set(jetzt));
  }
  if (alt.size && !neu.size) { melden(false); loslassen('pad'); }
  alt = neu;
}

const TASTE = { Space: 'a', Enter: 'a', KeyN: 'b', KeyP: 'y', Escape: 'ende', ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'hoch', KeyW: 'hoch', ArrowDown: 'runter', KeyS: 'runter' };
export function starten(rueckruf, darf) {
  an = true; melden = rueckruf; bereit = darf;
  addEventListener('keydown', (e) => {
    const k = TASTE[e.code];
    if (!k || !bereit() || e.target.closest?.('input, textarea, select')) return;
    e.preventDefault();
    if (!e.repeat) { eingang(k, true, 'tasten'); tasteZuletzt = performance.now(); }
  });
  addEventListener('keyup', (e) => { if (TASTE[e.code]) eingang(TASTE[e.code], false, 'tasten'); });
  addEventListener('blur', () => loslassen('tasten'));
}
