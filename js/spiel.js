// Macht aus einem Motiv ein Spiel: verwaltet die gespielte Runde, rechnet sie in festen 60-Hz-Schritten und merkt sich den Rekord.
// Spielt niemand, liefert mitspielen() null und das Motiv zeigt seinen vorberechneten Film.
import { nehmen } from './pad.js';

export const DT = 1 / 60;
const uhr = () => (Date.now() % 86400000) / 1000;

/**
 * neu(n) legt eine Runde an: mindestens { tau: 0, tot: 0, total: 0 }.
 * schritt(r, ein) rechnet 1/60 s weiter, zählt r.tau und r.total hoch und setzt r.tot = r.tau, wenn die Runde vorbei ist.
 * ein: { druck, a, richtung, links, rechts, hoch, runter, halten }; druck, a und richtung gelten nur für einen Schritt.
 * tasten: 'a' (ein Knopf), 'lr' (links/rechts) oder 'kreuz' (vier Richtungen). knopf: Aufschrift auf dem Handy.
 * wieder: so viele Sekunden nach dem Ende bleibt die Eingabe gesperrt, damit niemand aus Versehen neu startet.
 */
export function spielbar({ name, tasten = 'a', knopf = 'Drücken', neu, schritt, wieder = 1.2, danach = 14 }) {
  let live = null, zuletzt = -1e9, wartet = null;
  const KEY = `kachelwand.${name}.rekord`;
  const rekord = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } };
  return {
    tasten, knopf, rekord,
    /** film: niemand spielt · spielt · aus: gerade vorbei, Eingabe gesperrt · ende: wartet auf die nächste Entscheidung */
    phase: () => (!live || Math.abs(uhr() - zuletzt) > 1.5 ? 'film' : !live.tot ? 'spielt' : live.tau - live.tot < wieder ? 'aus' : 'ende'),
    stand: () => live,
    beenden: () => { live = null; },
    /** Einmal je Bild aus draw() aufrufen. Liefert die gespielte Runde oder null. */
    mitspielen(t, item) {
      if (!item?.mit) return null; // Vorschaubild, Fernsteuerung oder eine Fläche, auf der nicht gespielt wird
      if (t === zuletzt) return live;
      const pause = Math.abs(t - zuletzt), dt = Math.min(.1, Math.max(0, t - zuletzt)); zuletzt = t;
      const ein = nehmen();
      if (live && (pause > 1.5 || (live.tot && live.tau - live.tot > danach))) live = null;
      const start = !live ? ein.druck : live.tot && live.tau - live.tot >= wieder && (tasten === 'a' ? ein.druck : ein.a);
      if (start) { live = neu(1000 + Math.floor(Math.random() * 1e6)); live.rest = 0; wartet = null; live.best = rekord(); return live; }
      if (live) {
        // Bei 120 Hz fällt nicht in jedes Bild ein Schritt: Drücke aufheben, bis sie verrechnet sind
        let e = wartet ? { ...ein, druck: ein.druck || wartet.druck, a: ein.a || wartet.a, richtung: ein.richtung || wartet.richtung } : ein;
        live.rest += dt; wartet = live.rest < DT ? e : null;
        while (live.rest >= DT) {
          live.rest -= DT; schritt(live, e); e = { ...ein, druck: false, a: false, richtung: '' };
          if (live.tot && live.hoch === undefined) { live.hoch = live.total > live.best; if (live.hoch) try { localStorage.setItem(KEY, live.total); } catch { /* dann eben ohne Rekord */ } }
        }
      }
      return live;
    },
  };
}
