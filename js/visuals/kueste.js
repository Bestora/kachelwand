// Küste: Leuchtturm, Flensburger Förde, Unterwasserwelt. Flächen mit dicker Kontur wie im Stadtwappen.
import { TAU, rgb, fill, hash, asset } from './kit.js';

const INK = '#07070f', ROT = '#e31e24', WEISS = '#ffffff', GELB = '#ffd92e';
const { sin, cos, min, max, abs, floor, PI } = Math;
const mod = (x, m) => ((x % m) + m) % m;
/** Wie mix() aus dem Kit, liefert aber Hex und lässt sich schachteln. */
const mix = (a, b, m) => { const B = rgb(b); return '#' + rgb(a).map((v, i) => Math.round(v + (B[i] - v) * m).toString(16).padStart(2, '0')).join(''); };
const stufe = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Fläche füllen, bei lw > 0 mit Kontur. */
function form(g, farbe, lw, pfad) {
  g.beginPath(); pfad(); g.fillStyle = farbe; g.fill();
  if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
}
const poly = (g, p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
const oval = (g, x, y, rx, ry = rx, rot = 0) => { g.moveTo(x + rx * cos(rot), y + rx * sin(rot)); g.ellipse(x, y, rx, ry, rot, 0, TAU); };
/** Wasserfläche von der Kurve y(x) hinab bis tief. Kontur als gefülltes Band, das ist viel schneller als stroke(). */
function wasser(g, w, h, farbe, lw, schritt, y, tief = h) {
  const p = []; for (let x = -9; x < w + 9 + schritt; x += schritt) p.push(x, y(x));
  const n = p.length, u = min(h, tief) + 2;
  form(g, farbe, 0, () => { g.moveTo(-9, u); for (let i = 0; i < n; i += 2) g.lineTo(p[i], p[i + 1]); g.lineTo(p[n - 2], u); });
  if (lw) form(g, INK, 0, () => { for (let i = 0; i < n; i += 2) g.lineTo(p[i], p[i + 1] - lw * .55); for (let i = n - 2; i >= 0; i -= 2) g.lineTo(p[i], p[i + 1] + lw * .55); });
}
/** Zwischenspeicher st neu beginnen, sobald sich Größe oder Farben ändern. st.k = Pixel je Einheit. */
function frisch(g, st, ...schluessel) {
  const k = g.getTransform().a || 1, s = [k, ...schluessel].join();
  if (st.key === s) return false;
  for (const x in st) delete st[x];
  st.key = s; st.k = k; return true;
}
/** Vorgezeichnetes Band der Länge P (periodisch) und Höhe H; spart je Bild die teuren Konturen. */
function band(st, P, H, zeichne) {
  const c = document.createElement('canvas'), k = st.k; c.width = Math.ceil(P * k) + 3; c.height = Math.ceil(H * k);
  const q = c.getContext('2d'); q.scale(k, k); q.lineJoin = 'round'; zeichne(q); return { c, P, b: c.width / k, H: c.height / k };
}
/** Band ab x wiederholen, auf ganze Pixel gerundet (ohne Umrechnen der Pixel, daher schnell). */
function lege(g, w, { c, P, b, H }, k, x, y) {
  const rund = (v) => Math.round(v * k) / k;
  for (x = mod(x, P) - P; x < w; x += P) if (x + P > 0) g.drawImage(c, rund(x), rund(y), b, H);
}
function auge(g, x, y, r, dx = .3) {
  form(g, WEISS, r * .35, () => oval(g, x, y, r));
  form(g, INK, 0, () => oval(g, x + r * dx, y, r * .5));
}

/* ---------- Leuchtturm ---------- */
// Wesen stehen mit y = 0 auf der Wasserlinie, Höhe etwa 1.
const WESEN = {
  ungeheuer(g, l, farbe) {
    const c = farbe('#27c46b');
    for (const [x, r] of [[.42, .24], [.86, .17]]) form(g, c, l, () => oval(g, x, .04, r, r * 1.25));
    form(g, c, l, () => {
      g.moveTo(-.2, .4); g.bezierCurveTo(-.2, -.1, -.02, -.35, -.16, -.6);
      g.bezierCurveTo(-.3, -.58, -.56, -.5, -.6, -.66); g.bezierCurveTo(-.62, -.84, -.4, -.98, -.14, -.96);
      g.bezierCurveTo(.26, -.92, .16, -.3, .2, .4);
    });
    form(g, farbe('#ff9d2e'), l * .7, () => { for (const [x, y] of [[.1, -.86], [.19, -.62], [.17, -.36]]) poly(g, [x - .02, y - .08, x + .17, y - .02, x, y + .1]); });
    auge(g, -.24, -.8, .1, -.3);
  },
  rakete(g, l, farbe) {
    g.rotate(.2);
    form(g, farbe(ROT), l, () => { poly(g, [-.2, -.35, -.42, .1, -.1, 0]); poly(g, [.2, -.35, .42, .1, .1, 0]); });
    form(g, farbe(WEISS), l, () => { g.moveTo(-.2, .3); g.bezierCurveTo(-.26, -.5, -.16, -.85, 0, -1.08); g.bezierCurveTo(.16, -.85, .26, -.5, .2, .3); });
    form(g, farbe(ROT), l, () => { g.moveTo(-.165, -.72); g.quadraticCurveTo(-.1, -.95, 0, -1.08); g.quadraticCurveTo(.1, -.95, .165, -.72); g.closePath(); });
    auge(g, 0, -.46, .11, -.2);
  },
  ente(g, l, farbe) {
    const c = farbe('#ffd400');
    form(g, c, l, () => { g.moveTo(-.42, .3); g.bezierCurveTo(-.6, -.4, .1, -.42, .28, -.26); g.quadraticCurveTo(.5, -.3, .66, -.5); g.bezierCurveTo(.72, -.1, .6, .2, .4, .3); });
    form(g, farbe('#ff7a1a'), l, () => poly(g, [-.42, -.66, -.76, -.54, -.4, -.46]));
    form(g, c, l, () => oval(g, -.18, -.62, .29));
    auge(g, -.27, -.69, .09, -.3);
  },
};
const FOLGE = ['ungeheuer', 'rakete', 'ungeheuer', 'ente'];

function leuchtturm(g, w, h, t, [a, b], st) {
  const H = min(h * .76, w * 1.08), lw = max(1.2, H * .014);
  const hz = h * .7, by = h * .87, lx = w * .3, ly = by - H * .85;
  const R = w * (w > h * 1.6 ? .55 : .46), gross = min(h, w), dreh = t * TAU / 24;
  const see = mix(a, '#12a6e0', .6);
  fill(g, w, h, a);
  if (frisch(g, st, w, h)) {
    st.sterne = [];
    for (let i = 0, n = 14 + 14 * w / h; i < n; i++) st.sterne.push([hash(i, 1) * w, hash(i, 2) * hz * .9, gross * (.009 + .013 * hash(i, 3) ** 2)]);
  }
  g.beginPath();
  st.sterne.forEach(([x, y, r], i) => { r *= 1 + .3 * sin(t * .8 + i * 2); poly(g, [x, y - r * 1.8, x + r * .5, y - r * .5, x + r * 1.8, y, x + r * .5, y + r * .5, x, y + r * 1.8, x - r * .5, y + r * .5, x - r * 1.8, y, x - r * .5, y - r * .5]); });
  g.fillStyle = WEISS; g.fill();

  // Lichtfleck auf der See: umkreist den Turm auf einer flachen Ellipse
  const fleck = (th) => { const s = sin(th), rx = gross * (.2 + .07 * s) + w * .02; return { x: lx + R * cos(th), y: hz + (h - hz) * (.42 + .36 * s), rx, ry: rx * .3 }; };
  const kegel = (f, k, farbe) => {
    // Tangenten von der Lampe an die Ellipse (in Kreiskoordinaten)
    const rx = f.rx * k, q = rx / (f.ry * k), dx = f.x - lx, dy = (f.y - ly) * q, d = Math.hypot(dx, dy), r = Math.asin(min(.999, rx / max(d, 1e-6))), w0 = Math.atan2(dy, dx);
    form(g, farbe, 0, () => { g.moveTo(lx, ly); g.ellipse(f.x, f.y, rx, f.ry * k, 0, w0 - PI / 2 - r, w0 + PI / 2 + r); g.closePath(); });
  };
  const licht = [dreh, dreh + PI].map(fleck).sort((p, q) => p.y - q.y);
  const reihe = (i) => {
    const y0 = hz + (h - hz) * [0, .2, .46, .76][i], A = gross * (.008 + .005 * i), L = gross * (.2 + .07 * i), v = (i % 2 ? 1 : -1) * t * .5;
    return (x) => y0 - A * 2 * abs(sin(x / L * PI + v + i)) + A;
  };
  const s = max(2, gross / 60);
  for (let i = 0; i < 4; i++) wasser(g, w, h, mix(see, i % 2 ? WEISS : a, i % 2 ? .16 : .12), i ? 0 : lw, s, reihe(i));
  for (const f of licht) { kegel(f, 1, mix(a, WEISS, .45)); kegel(f, .7, mix(b, WEISS, .15)); }
  // Fleck in Streifen zerlegt, wie eine Spiegelung
  for (const f of licht) form(g, WEISS, 0, () => {
    for (let i = -3; i <= 3; i++) { const y = i / 3.6, r = f.rx * Math.sqrt(1 - y * y), d = f.ry / 3.6 * .36; oval(g, f.x + sin(t * 1.1 + i * 1.9) * f.rx * .07, f.y + y * f.ry, r, d); }
  });

  // Gag: Etwas schaut im Dunkeln heraus und wird vom Licht ertappt
  const plaetze = [[.32, .3]]; if (w > h * 1.9) plaetze.unshift([-.85, .24]); if (w > h * 3.4) plaetze.push([1.12, .27]);
  plaetze.forEach(([th, gr], i) => {
    const runde = floor((dreh - th) / PI + .5), d = abs(dreh - th - runde * PI);
    const hell = stufe(.55, .22, d), hoch = .38 * stufe(1.3, 1, d) + .62 * hell;
    if (hoch < .06) return;
    const f = fleck(th), e = gross * gr, art = FOLGE[mod(runde + i, 4)];
    g.save(); g.beginPath(); g.rect(0, 0, w, f.y); g.clip();
    g.translate(f.x + e * .05, f.y + e * 1.12 * (1 - hoch) + sin(t * 1.3 + i) * e * .025); g.scale(e, e); g.lineJoin = 'round';
    WESEN[art](g, lw / e * 1.1, (c) => mix(a, c, .22 + .78 * hell));
    g.restore();
    form(g, WEISS, 0, () => { oval(g, f.x + e * .1, f.y, e * .62 * min(1, hoch * 2.5), e * .035); });
  });

  // Zeigt ein Strahl zum Betrachter, blüht die Lampe auf
  const blick = abs(sin(dreh)) ** 6;
  form(g, mix(a, WEISS, .45), 0, () => oval(g, lx, ly, H * (.1 + .1 * blick)));
  // Düne und Turm (Falshöfter Ringel: rot, weiß, rot, weiß, rot)
  const br = H * .15, bo = H * .095, oben = by - H * .74;
  g.save(); g.lineJoin = 'round';
  form(g, '#ffcf4d', lw, () => { g.moveTo(lx - H * .46, h + 9); g.bezierCurveTo(lx - H * .36, by - H * .02, lx - H * .2, by - H * .05, lx, by - H * .05); g.bezierCurveTo(lx + H * .22, by - H * .05, lx + H * .32, by + H * .03, lx + H * .5, h + 9); });
  form(g, '#1fa552', lw * .7, () => { for (let i = 0; i < 7; i++) { const x = lx + H * [-.33, -.28, -.23, .22, .27, .32, .17][i], y = by + H * [.05, .015, .02, .01, .03, .07, .03][i], k = sin(t * .9 + i) * H * .012; poly(g, [x - H * .016, y, x + k, y - H * (.07 + .03 * (i % 3)), x + H * .016, y]); } });
  for (let i = 0; i < 5; i++) {
    const p = i / 5, q = (i + 1) / 5, r0 = br + (bo - br) * p, r1 = br + (bo - br) * q, y0 = by + (oben - by) * p, y1 = by + (oben - by) * q, c = H * .02;
    form(g, i % 2 ? WEISS : ROT, lw, () => { g.moveTo(lx - r0, y0); g.quadraticCurveTo(lx, y0 + c * 2, lx + r0, y0); g.lineTo(lx + r1, y1); g.quadraticCurveTo(lx, y1 + c * 2, lx - r1, y1); g.closePath(); });
  }
  form(g, INK, 0, () => { g.roundRect(lx - H * .035, by - H * .1, H * .07, H * .115, [H * .035, H * .035, 0, 0]); });
  form(g, b, lw * .8, () => { for (const y of [.33, .56]) g.rect(lx - H * .02, by - H * y, H * .04, H * .055); });
  form(g, b, lw, () => g.rect(lx - H * .062, oben - H * .15, H * .124, H * .15));
  form(g, INK, 0, () => g.rect(lx - H * .135, oben - H * .012, H * .27, H * .032));
  form(g, INK, 0, () => { for (const x of [-.13, -.075, .06, .115]) g.rect(lx + H * x, oben - H * .055, H * .015, H * .05); g.rect(lx - H * .13, oben - H * .06, H * .055, H * .012); g.rect(lx + H * .075, oben - H * .06, H * .055, H * .012); });
  form(g, ROT, lw, () => { g.moveTo(lx - H * .09, oben - H * .145); g.quadraticCurveTo(lx - H * .06, oben - H * .24, lx, oben - H * .245); g.quadraticCurveTo(lx + H * .06, oben - H * .24, lx + H * .09, oben - H * .145); g.closePath(); });
  form(g, WEISS, 0, () => oval(g, lx, ly, H * (.045 + .035 * blick)));
  g.restore();
}

/* ---------- Förde ---------- */
function moewe(g, x, y, s, t, i, beute) {
  const gleiten = stufe(-.2, .5, sin(t * .35 + i * 2.1)), f = sin(t * 4.2 + i * 2) * (1 - gleiten) + .35 * gleiten, l = .07;
  g.save(); g.translate(x, y - f * s * .06); g.scale(s, s); g.lineJoin = 'round';
  const fluegel = (dx, c) => {
    form(g, c, l, () => { g.moveTo(dx - .2, -.02); g.quadraticCurveTo(dx - .24, -.42 * f - .12, dx - .52, -.78 * f - .06); g.quadraticCurveTo(dx + .06, -.62 * f - .1, dx + .2, -.04); g.closePath(); });
    form(g, INK, 0, () => poly(g, [dx - .52, -.78 * f - .06, dx - .31, -.52 * f - .08, dx - .22, -.68 * f - .1]));
  };
  fluegel(.12, '#b9c4cf');
  if (beute) { // Fischbrötchen
    form(g, '#c9d3da', l * .8, () => { oval(g, .74, .24, .3, .07); poly(g, [.98, .24, 1.14, .12, 1.14, .36]); });
    form(g, '#e8973a', l * .8, () => { g.moveTo(.5, .2); g.bezierCurveTo(.5, .0, .96, .0, .96, .2); g.closePath(); });
    form(g, '#e8973a', l * .8, () => g.roundRect(.51, .28, .44, .12, .06));
  }
  form(g, WEISS, l, () => { g.moveTo(-.62, -.06); g.quadraticCurveTo(-.2, -.2, .18, -.16); g.bezierCurveTo(.3, -.34, .56, -.26, .54, -.08); g.bezierCurveTo(.46, .16, -.1, .24, -.62, .06); g.closePath(); });
  form(g, '#ff8a00', l * .8, () => poly(g, [.52, -.16, .76, -.06, .5, -.02]));
  form(g, INK, 0, () => oval(g, .41, -.14, .035));
  fluegel(-.02, WEISS);
  g.restore();
}

/** Stadtufer aus Backsteingiebeln, Kirchturm und Nordertor; Einheit e = Haushöhe. */
function ufer(g, w, y, e, lw) {
  let x = -e * .4;
  for (let i = 0; x < w + e; i++) {
    const art = i % 7, rot = ['#cc1417', '#a81219', '#e23b2e'][i % 3];
    if (art === 3) { // Kirche
      form(g, rot, lw, () => g.rect(x + e * .45, y - e * .85, e * 1.1, e));
      form(g, rot, lw, () => g.rect(x, y - e * 1.35, e * .5, e * 1.5));
      form(g, '#2fae8f', lw, () => poly(g, [x - e * .05, y - e * 1.35, x + e * .25, y - e * 2.5, x + e * .55, y - e * 1.35]));
      form(g, WEISS, 0, () => oval(g, x + e * .25, y - e * 1.05, e * .11));
      x += e * 1.55;
    } else { // Treppengiebel, das Nordertor mit Durchfahrt
      const tor = art === 1, b = e * (tor ? 1.25 : .72 + .25 * hash(i, 5)), H = e * (tor ? 1.35 : .8 + .4 * hash(i, 6)), n = tor ? 4 : 3;
      form(g, rot, lw, () => {
        g.moveTo(x, y + e * .2); g.lineTo(x, y - H * .55);
        for (let k = 0; k < n; k++) { const xs = x + b * .5 * (k + .55) / n, ys = y - H * (.55 + .45 * (k + 1) / n); g.lineTo(xs, y - H * (.55 + .45 * k / n)); g.lineTo(xs, ys); }
        for (let k = n - 1; k >= 0; k--) { const xs = x + b - b * .5 * (k + .55) / n, ys = y - H * (.55 + .45 * (k + 1) / n); g.lineTo(xs, ys); g.lineTo(xs, y - H * (.55 + .45 * k / n)); }
        g.lineTo(x + b, y - H * .55); g.lineTo(x + b, y + e * .2);
      });
      if (tor) form(g, INK, 0, () => { g.moveTo(x + b * .32, y + e); g.lineTo(x + b * .32, y - H * .25); g.arc(x + b * .5, y - H * .25, b * .18, PI, 0); g.lineTo(x + b * .68, y + e); });
      else form(g, WEISS, 0, () => { for (const p of [.24, .6]) g.rect(x + b * p, y - H * .5, b * .16, H * .2); });
      x += b;
    }
  }
}

function boot(g, s, lw, st, t) {
  const l = lw / s;
  g.scale(s, s); g.lineJoin = 'round';
  form(g, INK, 0, () => g.rect(-.02, -1.06, .04, 1));
  const k = .03 * sin(t * .9);
  // Mast mit Landesflagge
  [['#0a5fc4', 0], [WEISS, 1], [ROT, 2]].forEach(([c, i]) => form(g, c, l * .5, () => { const y = -1.07 + i * .055; g.moveTo(.02, y); g.quadraticCurveTo(.12, y + k, .24, y - k); g.lineTo(.24, y + .055 - k); g.quadraticCurveTo(.12, y + .055 + k, .02, y + .055); g.closePath(); }));
  form(g, WEISS, l, () => { g.moveTo(-.05, -.98); g.bezierCurveTo(-.2 - k, -.7, -.5 - k, -.5, -.72, -.2); g.quadraticCurveTo(-.3, -.13, -.05, -.17); g.closePath(); });
  form(g, ROT, l, () => { g.moveTo(.05, -.86); g.bezierCurveTo(.3 + k, -.66, .5 + k, -.4, .58, -.17); g.quadraticCurveTo(.3, -.13, .05, -.17); g.closePath(); });
  const bild = asset('ctfl-logo.svg');
  if (bild && !st.logo) {
    const c = st.logo = document.createElement('canvas'); c.width = 488; c.height = 255;
    const q = c.getContext('2d'); q.drawImage(bild, 0, 0, 488, 255); q.globalCompositeOperation = 'source-in'; q.fillStyle = INK; q.fillRect(0, 0, 488, 255);
  }
  if (st.logo) g.drawImage(st.logo, -.53, -.43, .46, .24);
  form(g, '#ff7a1a', l, () => { g.moveTo(-.76, -.1); g.lineTo(.76, -.13); g.quadraticCurveTo(.62, .24, .3, .26); g.lineTo(-.42, .26); g.quadraticCurveTo(-.68, .2, -.76, -.1); });
  form(g, WEISS, 0, () => poly(g, [-.69, -.04, .67, -.065, .64, .0, -.67, .02]));
}

function rumfass(g, s, lw) {
  const l = lw / s;
  g.scale(s, s); g.lineJoin = 'round';
  form(g, '#c8742a', l, () => { g.moveTo(-.5, -.36); g.quadraticCurveTo(0, -.52, .5, -.36); g.quadraticCurveTo(.6, 0, .5, .36); g.quadraticCurveTo(0, .52, -.5, .36); g.quadraticCurveTo(-.6, 0, -.5, -.36); });
  form(g, INK, 0, () => { for (const x of [-.4, .33]) g.rect(x, -.42, .07, .84); });
  g.fillStyle = WEISS; g.font = '900 .36px "Arial Black",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.scale(.01, .01); g.font = '900 30px "Arial Black",Arial,sans-serif'; g.fillText('RUM', 0, 1, 62); g.restore();
}

function foerde(g, w, h, t, [a, b], st) {
  const u = min(h, w * 1.1), lw = max(1.3, u * .013), hz = h * (h > w * 1.4 ? .5 : .47), L = u * 1.05;
  fill(g, w, h, a);
  g.save(); g.lineJoin = 'round';
  // n Wellenbänder, Nachbarn laufen gegeneinander; jedes ist blau mit einem weißen Streifen, der wie im Wappen an- und abschwillt
  const n = 5, tief = h - hz;
  const W = (i) => { const p = i / n; return { l: L * (.62 + .45 * p), A: u * (.014 + .04 * p + .012 * (i % 2)), y0: hz + tief * (.02 + .95 * p ** 1.15) + sin(t * .5 + i * 2) * u * .008, x: (i % 2 ? -1 : 1) * t * u * (.045 + .012 * i) + i * u * .37 }; };
  const kurve = (i, { l, A }) => (x) => { const q = x / l * TAU; return -A * (sin(q) + .32 * sin(2 * q + .9) + .3 * sin(q / 2 + i)); };
  if (frisch(g, st, w, h, b)) {
    st.ufer = band(st, w, u * .36, (q) => ufer(q, w, u * .32, u * .11, lw * .75));
    st.wellen = [...Array(n).keys()].map((i) => {
      const e = W(i), y = kurve(i, e), oben = e.A * 1.7 + lw, d = tief / n, P = e.l * 2, H = i < n - 1 ? oben + d + u * .13 : oben + h - e.y0 + u * .02;
      return { oben, ...band(st, P, H, (q) => {
        q.translate(0, oben);
        const o = (x) => y(x) + d * (.38 + .1 * sin(x / e.l * TAU + i)), o2 = (x) => o(x) + d * (.34 + .22 * sin(x / e.l * TAU * 1.5 - i * 1.7));
        for (const [c, f] of [[b, y], [WEISS, o], [b, o2]]) wasser(q, P + 9, H, c, lw, 4, f);
      }) };
    });
  }
  lege(g, w, st.ufer, st.k, 0, hz - u * .3);
  const paar = (i) => { const e = W(i); lege(g, w, st.wellen[i], st.k, e.x, e.y0 - st.wellen[i].oben); };
  const schwimmt = (i, x, tiefe, zeichne) => {
    const f = W(i), k = kurve(i, f), y = (x) => f.y0 + k(x - f.x), e = u * .16;
    g.save(); g.translate(x, (y(x - e) + y(x) + y(x + e)) / 3 + tiefe); g.rotate(Math.atan2(y(x + e) - y(x - e), 2 * e) * .7); zeichne(); g.restore();
  };
  const breit = w > h * 1.7, bs = u * .53;
  for (let i = 0; i < n; i++) {
    if (i === 2) schwimmt(2, w * (breit ? .36 : .5) + sin(t * .11) * w * .1, -u * .03, () => boot(g, bs, lw, st, t));
    if (i === 3 && breit) schwimmt(3, w * .76 + sin(t * .09 + 2) * w * .07, -u * .05, () => { g.rotate(sin(t * .6) * .16 - .1); rumfass(g, u * .27, lw); });
    paar(i);
  }
  const zahl = min(8, floor(2 + 1.3 * w / h)), weg = w + u * .6;
  for (let i = 0; i < zahl; i++) {
    const gr = u * (.17 - .025 * (i % 3)), x = mod(t * u * .055 + weg * (i / zahl + .08 * hash(i, 4)), weg) - u * .3;
    moewe(g, x, hz * (.17 + .3 * (i % 2) + .06 * hash(i, 8)) + sin(t * .5 + i * 3) * u * .025, gr, t, i, i === 0);
  }
  g.restore();
}

/* ---------- Unterwasser ---------- */
/** Schwarmfisch als Vorlage in 6 Schwanzstellungen und 5 Neigungen, damit viele davon wenig kosten. */
function fischbild(st, farbe, s, k, stellung, rot, lw) {
  const key = [farbe, s, stellung, rot].join();
  if (st.fische[key]) return st.fische[key];
  const c = st.fische[key] = document.createElement('canvas'), l = lw / s, wedel = sin(stellung / 6 * TAU);
  c.width = Math.ceil(s * k * 1.4); c.height = Math.ceil(s * k * 1.1);
  const g = c.getContext('2d'); g.scale(s * k, s * k); g.translate(.76, .55); g.rotate(rot * .1); g.lineJoin = 'round';
  form(g, farbe, l, () => poly(g, [-.3, 0, -.66, -.24 + wedel * .1, -.55, wedel * .07, -.66, .24 + wedel * .1]));
  form(g, farbe, l, () => { g.moveTo(.5, .02); g.bezierCurveTo(.3, -.32, -.1, -.28, -.38, 0); g.bezierCurveTo(-.1, .28, .3, .3, .5, .02); });
  form(g, WEISS, 0, () => { g.moveTo(.36, .1); g.bezierCurveTo(.2, .24, -.05, .22, -.24, .06); g.quadraticCurveTo(.1, .14, .36, .1); });
  auge(g, .26, -.05, .075, .2);
  return c;
}

/** Lötkolbenfisch: Lötspitze als Schwert, Schukostecker als Schwanz. */
function loetfisch(g, x, y, s, rot, wedel, lw, t) {
  const l = lw / s;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = 'round';
  form(g, WEISS, 0, () => { for (let i = 0; i < 3; i++) { const p = mod(t * .35 + i / 3, 1); oval(g, 1.12 + .05 * sin(p * 6 + i), -.08 - p * .5, .02 + .03 * p); } });
  g.lineCap = 'round';
  for (const [c, d] of [[INK, .1 + l], [ROT, .055]]) { g.strokeStyle = c; g.lineWidth = d; g.beginPath(); g.moveTo(-.4, 0); g.quadraticCurveTo(-.56, -.1 * wedel, -.68, .08 * wedel); g.stroke(); }
  g.save(); g.translate(-.72, .08 * wedel); g.rotate(-.35 * wedel);
  form(g, '#c9d3da', l * .8, () => { g.rect(-.25, -.12, .14, .06); g.rect(-.25, .06, .14, .06); });
  form(g, WEISS, l, () => g.roundRect(-.14, -.19, .22, .38, .06)); g.restore();
  form(g, '#c9d3da', l, () => { g.rect(.24, -.055, .62, .11); g.closePath(); });
  form(g, '#ff7a1a', l * .7, () => poly(g, [.86, -.055, 1.14, .01, .86, .055]));
  form(g, INK, 0, () => { for (let i = 0; i < 3; i++) g.rect(.38 + i * .07, -.11, .035, .22); });
  form(g, ROT, l, () => { g.moveTo(-.12, -.16); g.quadraticCurveTo(-.1, -.4, -.3, -.42); g.quadraticCurveTo(-.32, -.2, -.3, -.12); g.closePath(); });
  form(g, WEISS, l, () => { g.moveTo(.3, -.16); g.bezierCurveTo(.1, -.24, -.2, -.24, -.44, -.08); g.lineTo(-.44, .08); g.bezierCurveTo(-.2, .24, .1, .24, .3, .16); g.closePath(); });
  form(g, ROT, l * .8, () => { g.rect(-.24, -.185, .1, .37); });
  form(g, '#1296e0', l, () => g.rect(.2, -.17, .13, .34));
  auge(g, .06, -.05, .09, .25);
  form(g, ROT, l * .8, () => { g.moveTo(.02, .08); g.quadraticCurveTo(-.06, .26 + .04 * wedel, -.22, .28 + .05 * wedel); g.quadraticCurveTo(-.16, .1, .02, .08); });
  g.restore();
}

function qualle(g, x, y, r, t, farbe, lw) {
  const p = sin(t * 1.5), rx = r * (1 - .09 * p), ry = r * (1 + .1 * p), hell = mix(farbe, WEISS, .55);
  g.save(); g.translate(x, y + p * r * .1); g.lineCap = g.lineJoin = 'round';
  for (const d of [lw, 0]) for (let i = 0; i < 5; i++) {
    const x0 = (i - 2) * rx * .36, len = r * (i % 2 ? 1.75 : 1.3), m = (k) => x0 * (1 + k * .03) + sin(k * .9 - t * 1.5 + i) * r * .015 * k, b = r * .075 + d;
    form(g, d ? INK : i % 2 ? hell : farbe, 0, () => {
      for (let k = 0; k <= 8; k++) g.lineTo(m(k) - b, len * k / 8);
      g.quadraticCurveTo(m(8), len + b * 2, m(8) + b, len);
      for (let k = 7; k >= 0; k--) g.lineTo(m(k) + b, len * k / 8);
    });
  }
  form(g, farbe, lw, () => {
    g.moveTo(-rx, 0); g.bezierCurveTo(-rx * 1.06, -ry * 1.3, rx * 1.06, -ry * 1.3, rx, 0);
    for (let i = 0; i < 5; i++) { const q = rx - rx * .4 * i; g.quadraticCurveTo(q - rx * .2, r * .24, q - rx * .4, 0); }
  });
  form(g, hell, 0, () => oval(g, -rx * .42, -ry * .64, rx * .2, ry * .1, -.6));
  auge(g, -rx * .3, -ry * .3, r * .13, .25); auge(g, rx * .3, -ry * .3, r * .13, .25);
  g.strokeStyle = INK; g.lineWidth = r * .06; g.beginPath(); g.arc(0, -ry * .24, r * .13, .3, PI - .3); g.stroke();
  g.restore();
}

/** Einsiedlerkrebs, der eine Escape-Taste als Haus trägt. */
function krebs(g, x, y, s, t, lw) {
  const l = lw / s, lauf = cos(t * .16), k = t * 5 * abs(lauf);
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = INK; g.lineWidth = .075; g.beginPath();
  for (let i = 0; i < 4; i++) { const bx = -.26 + i * .17; g.moveTo(bx, -.1); g.lineTo(bx + .06 * sin(k + i * 2), .05 - .03 * max(0, cos(k + i * 2))); } g.stroke();
  form(g, '#ff7a1a', l, () => { g.moveTo(.2, -.05); g.bezierCurveTo(.2, -.38, .62, -.36, .58, -.1); g.quadraticCurveTo(.4, .04, .2, -.05); });
  form(g, '#ff7a1a', l, () => { const z = .06 * sin(t * 1.4); oval(g, .7, -.14 - z, .13, .1, -.5); });
  form(g, INK, 0, () => { const z = .06 * sin(t * 1.4); poly(g, [.68, -.14 - z, .9, -.3 - z, .84, -.12 - z]); });
  auge(g, .38, -.42, .07); auge(g, .53, -.4, .07);
  g.rotate(-.12 + .03 * sin(k));
  form(g, '#b9c4cf', l, () => { g.moveTo(-.5, -.05); g.lineTo(-.36, -.62); g.lineTo(.2, -.62); g.lineTo(.33, -.05); g.closePath(); });
  form(g, WEISS, l * .8, () => g.roundRect(-.37, -.62, .58, .4, .07));
  g.scale(.01, .01); g.fillStyle = INK; g.font = '900 20px Arial,Helvetica,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ESC', -8, -41);
  g.restore();
}

function unterwasser(g, w, h, t, [a, b], st) {
  const u = min(h, w), lw = max(1.2, u * .012), hell = '#8ff0f2';
  fill(g, w, h, mix(a, hell, .72));
  const boden = (x) => h - u * (.13 + .025 * sin(x / u * 3.1 + 1) + .012 * sin(x / u * 7)), P = u * TAU / 5, bh = h * .16 + u * .08;
  if (frisch(g, st, w, h, a)) {
    st.fische = {};
    st.tiefe = [1, 2, 3, 4].map((i) => band(st, P, bh, (q) => wasser(q, P + 9, bh, mix(a, hell, .72 - .18 * i), 0, 4, (x) => u * (.03 + .025 * sin(x / u * 5)))));
    st.sand = band(st, w, u * .2, (q) => {
      q.translate(0, u * .2 - h); wasser(q, w, h, '#ffe14a', lw, 4, boden);
      form(q, '#d9a820', 0, () => { for (let i = 0, m = 13 * w / u; i < m; i++) { const x = hash(i, 31) * w, y = boden(x) + u * (.03 + .1 * hash(i, 32)); oval(q, x, y, u * (.008 + .014 * hash(i, 33)), u * (.006 + .006 * hash(i, 34)), .2); } });
    });
  }
  const bahnen = h * .55;
  st.tiefe.forEach((s, i) => {
    if (i === 2) { // Schräge Lichtbahnen, die unteren Wasserschichten schneiden sie ab
      g.globalAlpha = .2;
      form(g, WEISS, 0, () => { for (let i = 0, n = floor(1.5 + 1.5 * w / h); i < n; i++) { const x = (i + .4) * w / n + sin(t * .17 + i * 2) * u * .1, d = u * (.07 + .05 * hash(i, 9)); poly(g, [x, 0, x + d, 0, x + d * 1.8 - u * .22, bahnen, x - d * .6 - u * .22, bahnen]); } });
      g.globalAlpha = 1;
    }
    lege(g, w, s, st.k, i * u * .5 + (i % 2 ? 1 : -1) * t * u * .06, h * (.19 + .16 * i) - u * .03);
  });
  form(g, a, 0, () => g.rect(0, h * .67 + bh - u * .04, w, h));
  g.save(); g.lineJoin = 'round';

  const tang = (x, H, br, farbe, ph) => {
    const N = 7, y0 = boden(x) + u * .05, p = [];
    for (let k = 0; k <= N; k++) p.push([x + sin(t * .9 - k * .8 + ph) * H * .024 * k, y0 - H * k / N, br * (.55 + .75 * sin(k / N * PI) - .5 * (k / N) ** 3)]);
    // Erst dunkel und etwas größer, dann farbig: billiger als stroke()
    for (const [c, d] of [[INK, lw * .9], [farbe, 0]]) form(g, c, 0, () => {
      g.moveTo(p[0][0] - p[0][2] - d, y0 + d);
      for (let k = 0; k <= N; k++) g.lineTo(p[k][0] - p[k][2] - d, p[k][1]);
      g.quadraticCurveTo(p[N][0], p[N][1] - br * 2.5 - d * 3, p[N][0] + p[N][2] + d, p[N][1]);
      for (let k = N; k >= 0; k--) g.lineTo(p[k][0] + p[k][2] + d, p[k][1]);
      g.lineTo(p[0][0] + p[0][2] + d, y0 + d);
    });
  };
  const wald = (von, dichte, hoch, farben) => { for (let i = 0, n = floor(dichte * w / u) + 1; i < n; i++) { const m = (i + .15 + .7 * hash(i, von)) / n * w; for (let k = -1; k < 2; k++) tang(m + k * u * .062, min(h * .75, u * hoch * (.65 + .6 * hash(i * 3 + k, von + 1)) * (k ? .7 : 1)), u * .024, farben[mod(i + k, farben.length)], i * 1.7 + k); } };
  wald(11, .95, .42, ['#0c9a68', '#1fc46f']);

  // Luftblasen
  g.strokeStyle = WEISS; g.lineWidth = lw * 1.2; g.beginPath();
  for (let i = 0, m = 5 * w / u; i < m; i++) { const p = mod(t * (.05 + .03 * hash(i, 41)) + hash(i, 42), 1); oval(g, hash(i, 43) * w + sin(t + i) * u * .015, h * (.88 - p), u * (.01 + .014 * hash(i, 44))); }
  g.stroke();

  const quallen = w > h * 1.6 ? [[.2, .36, .2, 0], [.8, .27, .13, 2], ...(w > h * 3.5 ? [[.5, .3, .17, 4]] : [])] : [[.66, h > w * 1.4 ? .24 : .33, .19, 0]];
  for (const [x, y, r, ph] of quallen) qualle(g, w * x + sin(t * .13 + ph) * u * .06, h * y + sin(t * .3 + ph) * u * .04, u * r, t + ph, ph === 2 ? mix(b, GELB, .7) : b, lw);

  // Schwarm folgt einer Schlangenlinie, der Lötkolben schwimmt voran
  const rand = u * .5, weg = w + rand * 2, kopf = t * u * .11, bahn = (x) => h * (h > w * 1.4 ? .6 : .6) + sin(x / u * 2.4 + t * .1) * u * .09, steig = (x) => cos(x / u * 2.4 + t * .1) * .2;
  const n = floor(8 + 5 * w / u), lang = min(weg * .68, u * 2.6);
  for (let i = 0; i < n; i++) {
    const x = mod(kopf - u * .46 - (i + .5) / n * lang, weg) - rand + sin(t * .4 + i * 2) * u * .02;
    const y = bahn(x) + (hash(i, 21) - .5) * u * .34 + sin(t * .7 + i) * u * .012;
    const e = u * (hash(i, 22) < .5 ? .115 : .145), c = fischbild(st, i % 4 === 2 ? '#ff8a1f' : GELB, e, st.k, floor(mod(t * .8 + i * .21, 1) * 6), Math.round(steig(x) * 10), lw);
    g.drawImage(c, Math.round((x - .76 * e) * st.k) / st.k, Math.round((y - .55 * e) * st.k) / st.k, c.width / st.k, c.height / st.k);
  }
  const lx = mod(kopf, weg) - rand;
  loetfisch(g, lx, bahn(lx), u * .35, steig(lx) * .7, sin(t * 2.6), lw * 1.1, t);

  lege(g, w, st.sand, st.k, 0, h - u * .2);
  wald(17, .7, .2, ['#54dd6b', '#1fc46f']);
  const kx = w * (w > h * 1.6 ? .6 : .42) + sin(t * .16) * u * .22;
  krebs(g, kx, boden(kx) + u * .05, u * .26, t, lw);
  g.restore();
}

export default {
  leuchtturm: { name: 'Leuchtturm', colors: ['#17348c', '#ffe03a'], draw: leuchtturm },
  foerde: { name: 'Flensburger Förde', colors: ['#ffe600', '#005d9c'], draw: foerde },
  unterwasser: { name: 'Unter Wasser', colors: ['#0b5fc0', '#ff4f6d'], draw: unterwasser },
};
