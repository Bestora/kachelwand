// Eingabe am Gerät, das die Projektion zeigt: Gamepad (Bluetooth oder USB) oder Tastatur. Alles wird zu einer Taste.
const HALT = 180; // so lange gilt ein Druck, falls gerade kein Bild gezeichnet wurde
let an = false, melden = () => {}, spielbereit = () => true, alt = new Map(), druck = -1e9, ende = false, tasteZuletzt = -1e9;

const alle = () => {
  for (const q of [navigator, top.navigator]) { // die App läuft in einem Rahmen, manche Browser geben Gamepads nur der Hülle
    try { const l = Array.from(q.getGamepads?.() || []).filter((p) => p && p.connected !== false); if (l.length) return l; } catch { /* dort nicht erlaubt */ }
  }
  return [];
};
export const verbunden = () => an && alt.size > 0;
/** Was die Aufforderung nennen soll, oder leer */
export const taste = () => (verbunden() ? 'A' : an && performance.now() - tasteZuletzt < 600000 ? 'LEERTASTE' : '');

/** Je Bildschirmbild aufrufen: erkennt frisch gedrückte Tasten */
export function abfragen() {
  if (!an) return;
  const pads = alle(), neu = new Map();
  for (const p of pads) {
    const id = p.index + p.id, b = p.buttons.map((x) => (typeof x === 'object' ? x.pressed || x.value > .5 : x > .5)); // Knöpfe, Schultertasten, Steuerkreuz hoch
    const hoch = [0, 1, 2, 3, 4, 5, 6, 7, 9, 12].some((i) => b[i]), aus = !!b[8], vor = alt.get(id);
    if (!vor) { if (!alt.size && !neu.size) melden(true); } else { if (hoch && !vor.hoch) druck = performance.now(); if (aus && !vor.aus) ende = true; }
    neu.set(id, { hoch, aus });
  }
  if (alt.size && !neu.size) melden(false);
  alt = neu;
}
/** Liefert einen Druck genau einmal */
export const gedrueckt = () => { const ja = performance.now() - druck < HALT; druck = -1e9; return ja; };
export const abbruch = () => { const ja = ende; ende = false; return ja; };

export function starten(rueckruf, bereit) {
  an = true; melden = rueckruf; spielbereit = bereit;
  addEventListener('keydown', (e) => {
    if (!spielbereit() || e.target.closest?.('input, textarea, select')) return;
    if (['Space', 'ArrowUp', 'Enter', 'KeyW'].includes(e.code)) { e.preventDefault(); if (!e.repeat) druck = tasteZuletzt = performance.now(); }
    if (e.code === 'Escape') ende = true;
  });
}
