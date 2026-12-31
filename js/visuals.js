// Jedes Muster: draw(ctx, w, h, t, colors, state, item). state bleibt je Fläche und Inhalt erhalten.

import { fill } from './visuals/kit.js';
import kueste from './visuals/kueste.js';
import treff from './visuals/treff.js';
import labor from './visuals/labor.js';
import norden from './visuals/norden.js';
import muster from './visuals/muster.js';
import club from './visuals/club.js';
import club2 from './visuals/club2.js';
import zwoelf from './visuals/zwoelf.js';
import slop from './visuals/slop.js';
import congress from './visuals/congress.js';
import runner from './visuals/runner.js';
import schwarm from './visuals/spiel_schwarm.js';
import strudel from './visuals/spiel_strudel.js';
import stapel from './visuals/spiel_stapel.js';
import rennen from './visuals/spiel_rennen.js';
import presse from './visuals/spiel_presse.js';
import anker from './visuals/spiel_anker.js';
import labyrinth from './visuals/spiel_labyrinth.js';
import flatter from './visuals/spiel_flatter.js';
import spielqr from './visuals/spiel_qr.js';
import pfeile from './visuals/pfeile.js';

const BASIC = {
  ...muster,
  solid: { name: 'Farbe', colors: ['#000000', '#000000'], single: true, draw(g, w, h, t, [a]) { fill(g, w, h, a); } },
};

export const GROUPS = [['CCC Flensburg', { ...club, ...club2 }], ['Spiele', { ...runner, ...schwarm, ...strudel, ...stapel, ...rennen, ...presse, ...anker, ...labyrinth, ...flatter, ...spielqr }], ['AI Slop', slop], ['40C3', congress], ['12min.me', zwoelf], ['Flensburg', { ...treff, ...kueste, ...norden, ...labor }], ['Pfeile', pfeile], ['Muster', BASIC]];
export const VISUALS = Object.assign({}, ...GROUPS.map(([, v]) => v));

export const TEXT = { name: 'Laufschrift', colors: ['#000000', '#ffb75e'], draw(g, w, h, t, [a, b], st, item) {
  fill(g, w, h, a);
  const text = (item.src || ' ') + '     ';
  g.font = `700 ${h * .72}px "DIN Alternate", "Avenir Next", system-ui, sans-serif`;
  g.textBaseline = 'middle'; g.fillStyle = b;
  const len = Math.max(20, g.measureText(text).width);
  for (let x = -((t * h * (item.speed ?? .8)) % len); x < w; x += len) g.fillText(text, x, h * .53);
} };

export const visualFor = (item) => (item.type === 'text' ? TEXT : VISUALS[item.src] || VISUALS.solid);

/** Ein Fehler in einem Muster darf nie die ganze Show anhalten. */
export function paint(v, g, w, h, t, colors, st, item) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  try { v.draw(g, w, h, t, colors, st, item); }
  catch (e) { if (!st.failed) { st.failed = true; console.error(v.name, e); } }
}

// Vor der Überarbeitung platzierte Muster: unveränderte alte Standardfarben durch die neuen ersetzen
const OLD = { clpunkte: '#12404a#ffb02e', clname: ['#1a2fb0#ffffff', '#12404a#ffb02e'], clkurz: ['#0d1238#ffe03a', '#12404a#ffb02e'], clfeuer: ['#101a63#ffe03a', '#12404a#ffb02e'], clopen: ['#eeeeee#fb7185', '#12404a#ffb02e'], clband: ['#1a2fb0#ffffff', '#12404a#ffb02e'], clbeach: ['#ffcf4d#1f6fd0', '#ffb02e#1d6675'], rings: '#5d5470#fff0d2', camo: '#6f82ff#ffffff', waves: '#000000#ffb75e', plasma: '#2b1a8a#ff7a59', stars: '#000000#dfe5ff', rain: '#000000#5dffa0', life: '#17122b#ff9ad5', stripes: '#ffb75e#3a2a6b', sun: '#1c1a6e#ff8a5c' };
export const colorsOf = (item) => (item.type === 'visual' && [].concat(OLD[item.src]).includes(item.colors.join('')) ? VISUALS[item.src].colors : item.colors);

/** Countdown gilt 14 Minuten (12 plus Applaus), sonst liefe er am nächsten Tag zur selben Zeit wieder los. */
export const timerRuns = (item) => !!item.startedAt && Date.now() - item.startedAt < 14 * 60000;
