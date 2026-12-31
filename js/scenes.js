// Fertige Bühnenbilder: füllen vorhandene Flächen, lassen Ecken und Raster unverändert.
import { VISUALS } from './visuals.js';
import { makeItem } from './store.js';

export const SCENES = {
  spielhalle: { name: 'Spielhalle zum Mitspielen', flat: ['flatter', 'stapel', 'runner', 'labyrinth', 'strudel', 'schwarm', 'anker', 'presse', 'rennen'], tiles: ['spielqr'], spread: 'same', every: 40 },
  club: { name: 'Chaos Computer Club Flensburg', flat: ['clname'], tiles: ['clbeach', 'clpunkte', 'clfeuer', 'clkurz', 'clqualle', 'clopen'], spread: 'columns', every: 25 },
  clubspass: { name: 'CCC Flensburg: Werkstatt', flat: ['clwellen'], tiles: ['clloeten', 'cldruck', 'clrolle', 'cleinhorn', 'cltage', 'clpavillon'], spread: 'columns', every: 30 },
  congress: { name: '40C3', flat: ['c3kurs'], tiles: ['c3logo', 'c3buerger', 'c3rohrpost', 'c3zeitreise'], spread: 'columns', every: 25 },
  slop: { name: 'Certified AI Slop', flat: ['slopNeon'], tiles: ['slopSiegel', 'slopHand', 'slopFenster', 'slopEtikett', 'slopCaptcha'], spread: 'columns', every: 30 },
  zwoelf: { name: '12min.me', flat: ['zwlogo'], tiles: ['zwecho', 'zwablauf', 'zwspruch', 'zwbuehne', 'zwraster'], spread: 'columns', every: 24 },
  hafen: { name: 'Hafen', flat: ['foerde'], tiles: ['leuchtturm', 'foerde', 'ctfl', 'loetschirm'], spread: 'columns', every: 25 },
  schwamm: { name: 'Schwammhirn', flat: ['schwammhirn'], tiles: ['hirnflut', 'schwammhirn'], spread: 'checker', every: 0 },
  meer: { name: 'Unter Wasser', flat: ['hirnflut'], tiles: ['unterwasser'], spread: 'span', every: 0 },
  polar: { name: 'Polarnacht', flat: ['nordlicht'], tiles: ['leuchtturm', 'hexwelt'], spread: 'columns', every: 0 },
  moin: { name: 'Moin', flat: ['moin'], tiles: ['flagge'], spread: 'span', every: 0 },
  strand: { name: 'Strand', flat: ['loetschirm'], tiles: ['loetschirm', 'flagge'], spread: 'checker', every: 0 },
  treff: { name: 'Chaostreff', flat: ['ctfl'], tiles: ['hexwelt', 'schwammhirn', 'loetschirm', 'leuchtturm', 'moin'], spread: 'columns', every: 20 },
  alles: { name: 'Alles im Wechsel', flat: ['ctfl', 'foerde', 'schwammhirn', 'nordlicht', 'unterwasser', 'hirnflut', 'moin'], tiles: ['leuchtturm', 'hexwelt', 'loetschirm', 'hirnflut', 'foerde', 'unterwasser'], spread: 'columns', every: 30 },
};

export const visualItem = (key, dir = 0) => makeItem({ ...(VISUALS[key].arrow && { dir }), type: 'visual', src: key, name: VISUALS[key].name, colors: [...VISUALS[key].colors] });

export function applyScene(state, key) {
  const sc = SCENES[key];
  for (const s of state.surfaces) {
    const grid = s.cols * s.rows > 1;
    s.items = (grid ? sc.tiles : sc.flat).map((k) => visualItem(k));
    s.at = 0; s.every = sc.every; s.cells = {}; s.pool = [];
    if (grid) s.spread = sc.spread;
  }
}
