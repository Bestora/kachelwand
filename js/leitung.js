// Spielleitung an der Wand: Welche Fläche wird gerade gespielt, wohin springt die Playlist, was steht als Hinweis im Bild?
import { store, change } from './store.js';
import { itemIndex } from './geometry.js';
import { VISUALS } from './visuals.js';
import { nimm, geraet } from './pad.js';
import { hinweise, code } from './visuals/hinweis.js';

let views = new Map(), ziel = null, vor = null, letzte = '';
export const spielVon = (i) => (i?.type === 'visual' ? VISUALS[i.src]?.spiel : undefined);
/** Einstellung der Fläche: 'aus' (nur Film), 'an' (Controller am Gerät) oder 'handy' (dazu Handys per QR-Code) */
export const modus = (s) => s.play || 'handy';
export const hatNaechstes = (s, src) => s.items.some((i) => spielVon(i) && i.src !== src) && s.items.some((i) => i.src === src);
export const hatPlaylist = (s) => s.items.length > 1 && s.every > 0;

/** Weiterblättern: 'spiel' sucht das nächste Spiel der Playlist, 'playlist' nimmt einfach das nächste Motiv. */
export function springen(id, was) {
  const s = store.state.surfaces.find((x) => x.id === id), n = s?.items.length;
  if (!n) return false;
  const jetzt = itemIndex(s, 0, 0, views.get(id)?.step || 0);
  let k = 1;
  if (was === 'spiel') { while (k <= n && !spielVon(s.items[(jetzt + k) % n])) k++; if (k > n) return false; }
  if (ziel?.s.id === id) ziel.spiel.beenden();
  letzte = id;
  change(() => { s.at = (jetzt + k) % n; s.los = (s.los || 0) + 1; }, { what: 'geometry', still: true });
  return true;
}

/** Je Bild vor dem Zeichnen */
export function leiten(v) {
  views = v;
  const an = store.state.surfaces.filter((s) => modus(s) !== 'aus' && v.has(s.id));
  const sicht = an.flatMap((s) => [...new Set(v.get(s.id).slots.map((x) => x.src))].filter((src) => VISUALS[src]?.spiel).map((src) => ({ s, src, spiel: VISUALS[src].spiel })));
  ziel = sicht.find((z) => z.spiel.phase() !== 'film') || sicht.find((z) => z.s.id === letzte) || sicht[0] || null;
  vor = ziel ? null : an.find((s) => s.items.some(spielVon)) || null; // Spiel steht in der Playlist, ist aber gerade nicht zu sehen
  if (vor) { if (nimm('a') || nimm('b')) springen(vor.id, 'spiel'); return; }
  if (!ziel) return;
  const { s, spiel, src } = ziel, ph = spiel.phase();
  if (nimm('ende')) { if (ph === 'spielt' || !hatPlaylist(s)) spiel.beenden(); else if (ph !== 'film') springen(s.id, 'playlist'); return; }
  if (ph === 'aus') { nimm('b'); nimm('y'); }
  else if (ph !== 'spielt' && hatNaechstes(s, src) && nimm('b')) springen(s.id, 'spiel');
  else if (ph === 'ende' && hatPlaylist(s) && nimm('y')) springen(s.id, 'playlist');
}
export const spielt = () => !!ziel && ziel.spiel.phase() !== 'film';
export const laeuftAuf = (s, src) => !!ziel && src === ziel.src && modus(s) !== 'aus' && !store.remote;
/** Solange gespielt wird oder jemand mit dem Handy an der Reihe ist, wechselt das Motiv nicht. */
export const haelt = (s) => ziel?.s.id === s.id && (spielt() || mitspieler.wartet());

/** Lage für die Handys */
export function lage() {
  const s = ziel?.s || vor;
  if (!s || modus(s) !== 'handy') return { spiel: '' };
  if (vor) return { spiel: '', holen: true };
  const { spiel, src } = ziel, r = spiel.stand(), ph = spiel.phase();
  return { spiel: src, name: VISUALS[src].name, tasten: spiel.tasten, knopf: spiel.knopf, ph, punkte: ph === 'film' ? 0 : r.total, hoch: !!r?.hoch, rekord: spiel.rekord(), naechstes: hatNaechstes(s, src), playlist: hatPlaylist(s) };
}

/** Handys, die gerade mitspielen. Setzt js/mitspieler.js, damit die Fernsteuerung ohne auskommt. */
export const mitspieler = { link: '', wartet: () => false, anzahl: () => 0 };

/** Aufforderungen über dem Spielbild */
export function zeichneHinweise(g, w, h, t, s, src) {
  if (!ziel || ziel.src !== src || modus(s) === 'aus') return;
  const ph = ziel.spiel.phase(), art = store.remote ? '' : geraet(), l = [];
  if (ph === 'spielt' || ph === 'aus') return;
  const breit = modus(s) === 'handy' && mitspieler.link ? code(g, w, h, mitspieler.link) : 0;
  if (mitspieler.wartet() && ph === 'film') l.push(['', 'START AM HANDY']);
  else if (art) {
    l.push(['a', ph === 'film' ? 'MITSPIELEN' : 'NOCHMAL']);
    if (hatNaechstes(ziel.s, src)) l.push(['b', 'NÄCHSTES SPIEL']);
    if (ph === 'ende' && hatPlaylist(ziel.s)) l.push(['y', 'PLAYLIST WEITER']);
  }
  hinweise(g, w, h, t, l, art, breit);
}
export const zumFilm = () => ziel?.spiel.beenden();
