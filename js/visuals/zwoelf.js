// 12MIN.ME: Logo, Vortrags-Countdown, Rednerkarte, Programm, Uhrzeit, Ablauf und Typografie in Bewegung.
import { TAU, fill, mix, hash, noise } from './kit.js';
import { KORALLE, GRAU, WEISS, GELB, LUFT, STRICH, eng, ease, zeichen, lettern, breite, letter, zeile, satz, umriss, logo, restuhr } from './zwoelf_schrift.js';

const { sin, cos, abs, min, max, floor, ceil, round, hypot, atan2, PI } = Math;
/** Breite einer Zeile bei Versalhöhe H, und größte Höhe bis H, mit der sie in w passt */
const weite = (s, H, st = STRICH) => breite(s, st) * H / (28 + st), passt = (s, w, H, st = STRICH) => min(H, w / breite(s, st) * (28 + st));
/** Lesbare Schriftfarbe auf einem Grund */
const auf = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 165 ? GRAU : WEISS; };
/** 60 Striche rund um die Fläche, Beginn oben in der Mitte */
function rahmen(g, w, h, farbe) {
  const m = min(w, h) * .05, B = w - 2 * m, Hh = h - 2 * m, um = 2 * (B + Hh); g.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    let d = (i / 60 * um + B / 2) % um, x, y, dx = 0, dy = 0; const l = m * (i % 5 ? .5 : 1.1);
    if (d < B) { x = m + d; y = m; dy = l; } else if ((d -= B) < Hh) { x = w - m; y = m + d; dx = -l; } else if ((d -= Hh) < B) { x = w - m - d; y = h - m; dy = -l; } else { d -= B; x = m; y = h - m - d; dx = l; }
    g.strokeStyle = farbe(i); g.lineWidth = m * (i % 5 ? .2 : .32); g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke();
  }
}
/** Zwölf Felder für zwölf Minuten, f = Anteil 0..1 */
function zwoelfer(g, x, y, B, H, f, an, aus) {
  const s = B / 12; for (let i = 0; i < 12; i++) { const q = eng(f * 12 - i), b = s * .8; g.fillStyle = aus; g.fillRect(x + i * s, y, b, H); if (q) { g.fillStyle = an; g.fillRect(x + i * s, y, b * q, H); } }
}
const zeilenVon = (item, vorgabe) => String(item?.text ?? vorgabe).split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 40);

/* ---------- 1. Logo ---------- */
function zwlogo(g, w, h, t, [a, b]) {
  const T = 12, f = t % T, breit = w / h > 1.9, hoch = h / w > 1.5, W = breite('12MIN.ME'), ges = 4.14 + 6.58 + W * 4.66 / 32.3;
  fill(g, w, h, a); g.save();
  // Ein Klick startet die Runde: beide Zeiger sausen einmal herum, danach tickt der lange zwölfmal
  const klick = max(0, 1 - abs(f - .25) / .22), saus = ease((f - .3) / 1.5) * TAU, tick = floor(f) + ease((f % 1 - .6) / .4);
  const reden = ease((f - 3) / .4) * ease((10 - f) / .6), plapper = reden * .06 * (sin(t * 7.3) * .6 + sin(t * 11.9) * .4), wackel = f > .3 ? sin((f - .3) * 11) * .06 * Math.exp(-(f - .3) * 2.6) : 0;
  const o = { klick, plapper, kurz: saus, lang: saus + tick / 12 * TAU };
  if (min(w, h) >= 200) rahmen(g, w, h, (i) => mix(a, b, .2 + .8 * eng(f / T * 60 - i))); // Die ganze Fläche ist ein Zifferblatt
  const welle = (i) => { g.translate(0, -reden * 1.6 * max(0, sin(t * 3 - i * .55)) ** 3); };
  const m = breit ? min(w * .84 / ges, h * (w / h > 3.5 ? .8 : .64) / 9) : hoch ? min(w * .8 / 8.3, h * .6 / 9) : min(w * .86 / 8.3, h * .86 / 9) * (min(w, h) >= 200 ? .84 : 1);
  if (breit) g.translate(w / 2 - ges * m / 2 + 4.14 * m, h / 2 + .37 * m); else if (hoch) g.translate(w / 2, h * .42); else g.translate(w / 2, h / 2 + .37 * m);
  g.save(); g.scale(m, m); g.rotate(wackel); logo(g, b, o); g.restore();
  if (breit) zeile(g, '12MIN.ME', 6.58 * m, -2.23 * m, 4.66 * m, b, { je: welle });
  else if (hoch) { const H = w * .8 / W * 32.3; zeile(g, '12MIN.ME', 0, 5.6 * m, H, b, { mitte: true, je: welle }); }
  g.restore();
}

/* ---------- 2. Vortrags-Countdown ---------- */
const ZS = 5.3; // Ziffern etwas fetter als im Logo, für die Entfernung
/** Ziffern mit fester Breite, damit nichts wandert */
function ziffern(g, s, x, y, H, c, st = ZS) {
  const m = H / (28 + st); g.save(); g.translate(x, y); g.scale(m, m); g.translate(st / 2, st / 2);
  for (const ch of s) { const fest = ch === ':' ? 0 : 11.1, w = zeichen(ch, st).w; g.save(); g.translate((fest - w) / 2, 0); letter(g, ch, st, c); g.restore(); g.translate(fest + st + LUFT, 0); }
  g.restore();
}
const zifferB = (n, dp, st = ZS) => n * (11.1 + st + LUFT) + dp * (st + LUFT) - LUFT;
function uhrzeit(g, w, h, t, rest, cz, cr, matt, wartet) {
  const sek = ceil(rest - 1e-6), mm = String(floor(sek / 60)).padStart(2, '0'), ss = String(sek % 60).padStart(2, '0'), v = w / h, atem = wartet ? 1 + .035 * sin(t * TAU / 6) : 1;
  const uhr = (x, y, m, o) => { g.save(); g.translate(x, y); g.scale(m * atem, m * atem); if (wartet) logo(g, cr, o); else restuhr(g, cr, matt, rest / 720, o); g.restore(); };
  const HU = 28 + ZS;
  if (v >= 1.45) { // Uhr links, Ziffern rechts
    const Bz = zifferB(4, 1) / HU, gap = .22, H = min(h * .74, w * .93 / (Bz + gap + 1.0)), m = H * 1.0 / 8.3, ges = H * (Bz + gap + 1), x = (w - ges) / 2;
    uhr(x + 4.15 * m, h / 2 + .37 * m, m); ziffern(g, `${mm}:${ss}`, x + H * (1 + gap), (h - H) / 2, H, cz);
  } else if (v <= .7) { // Minuten über Sekunden
    const H = min(w * .86 / (zifferB(2, 0) / HU), h * .325), B = H * zifferB(2, 0) / HU, m = min(h * .19 / 9, w * .5 / 8.3), oben = (h - 9 * m - 2.26 * H) / 2;
    uhr(w / 2, oben + 4.87 * m, m); ziffern(g, mm, (w - B) / 2, oben + 9 * m + H * .14, H, cz); ziffern(g, ss, (w - B) / 2, oben + 9 * m + H * 1.26, H, cz);
  } else { // Uhr über den Ziffern, Ziffern über die volle Breite
    const B = min(w * .92, h * .9), H = B / (zifferB(4, 1) / HU), m = (h * .9 - H * 1.16) / 9, oben = h * .05;
    uhr(w / 2, oben + 4.87 * m, m); ziffern(g, `${mm}:${ss}`, (w - B) / 2, oben + 9 * m + H * .16, H, cz);
  }
}
function zwtimer(g, w, h, t, [a, b], st, item) {
  const start = item?.start, e = Number.isFinite(start) ? (((t - start) % 86400) + 86400) % 86400 : 1e9, rest = 720 - e, tief = mix(b, '#6b0f14', .2);
  g.save();
  if (rest > 0) {
    const m5 = ease((300 - rest) / 6), m2 = ease((120 - rest) / 6), grund = m2 ? mix(a, b, m2 * .82) : a, ring = m2 ? mix(GELB, WEISS, m2) : mix(b, GELB, m5);
    fill(g, w, h, grund);
    if (rest <= 12) { // Die letzten zwölf: eine Zahl, so groß es geht
      const n = String(ceil(rest)), f = 1 - (ceil(rest) - rest), puls = 1 + .07 * (1 - ease((1 - f) / .35)), S6 = 6, B = zifferB(n.length, 0, S6) / (28 + S6), H = min(h * .84, w * .84 / B) * puls;
      g.save(); g.translate(w / 2, h / 2); const mu = min(w * .96, h * 1.75) / 8.3; g.save(); g.scale(mu, mu); g.lineWidth = .8; g.strokeStyle = tief; g.beginPath(); g.arc(0, 0, 3.73, -PI / 2, -PI / 2 + max(.001, f) * TAU); g.stroke(); g.restore();
      ziffern(g, n, -B * H / 2, -H / 2, H, WEISS, S6); g.restore();
    } else uhrzeit(g, w, h, t, rest, m5 && !m2 ? mix(WEISS, GELB, m5) : m2 ? mix(GELB, WEISS, m2) : WEISS, ring, mix(a, b, m2 ? .82 - .3 * m2 : .22), false);
  } else {
    const p = -rest, k = ease((60 - p) / 3);
    if (k < 1) { fill(g, w, h, a); uhrzeit(g, w, h, t, 720, WEISS, b, b, true); }
    if (k > 0) {
      g.globalAlpha = k; fill(g, w, h, mix(a, b, .82)); const key = w + '|' + h; if (st.ende !== key) { st.ende = key; st.satz = satz('KEINE SEKUNDE LÄNGER!', w * .84, h * .72); }
      const s = st.satz, auf = .94 + .06 * ease(p / .6), R = hypot(w, h) / 2;
      for (let j = 0; j < 4; j++) { const q = (p / 8 + j / 4) % 1; if (p / 8 + j / 4 < q + (j ? 1 : 0)) continue; g.globalAlpha = k * .3 * (1 - q); g.strokeStyle = WEISS; g.lineWidth = min(w, h) * .05 * (1 - q * .5); g.beginPath(); g.arc(w / 2, h / 2, R * q, 0, TAU); g.stroke(); }
      g.globalAlpha = k; g.save(); g.translate(w / 2, h / 2); g.scale(auf, auf); for (const z of s.zeilen) zeile(g, z.s, -z.b / 2, z.y, s.H, WEISS); g.restore();
    }
  }
  g.restore();
}

/* ---------- 3. Rednerkarte: je Zeile „Thema | Name“ ---------- */
const REDNER = 'HIER STEHT DEIN THEMA | DEIN NAME';
function zwredner(g, w, h, t, [a, b], st, item) {
  const L = zeilenVon(item, REDNER), T = 12, n = L.length, k = floor(t / T), f = t - k * T, key = w + '|' + h + L.join('\n'), m = min(w, h) * .1, B = w - 2 * m;
  if (st.key !== key) {
    st.key = key;
    st.s = L.map((z) => { const [thema, ...r] = z.split('|').map((x) => x.trim()), name = r.join(' '), NH = name ? passt(name, B, min(h * .13, w * .13)) : 0, s = satz(thema || name, B, h - 2 * m - NH * 2.1); return { s, name, NH, hoch: s.zeilen.length ? s.zeilen[s.zeilen.length - 1].y + s.H - s.zeilen[0].y : 0 }; });
  }
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a); const farbe = auf(a);
  if (!n) { const z = min(w / 10, h / 11); g.translate(w / 2, h / 2 + .37 * z); g.scale(z, z); logo(g, b, { lang: t / 12 * TAU }); g.restore(); return; }
  const karte = (k, f) => {
    const { s, name, NH, hoch } = st.s[k % n], frei = n > 1 ? f : 9, y0 = (h - hoch - NH * 2.1) / 2 - (s.zeilen[0]?.y ?? 0), yn = y0 + (s.zeilen[0]?.y ?? 0) + hoch + NH * 1.1;
    s.zeilen.forEach((z, i) => { const q = ease((frei - .5 - i * .14) / .8); g.save(); g.beginPath(); g.rect(0, y0 + z.y - s.H * .24, w, s.H * 1.32); g.clip(); zeile(g, z.s, m, y0 + z.y + (1 - q) * s.H * 1.4, s.H, farbe); g.restore(); });
    if (name) { const q = ease((frei - .9) / .8); g.save(); g.beginPath(); g.rect(0, yn - NH * .3, m + (B + m) * q, NH * 1.6); g.clip(); zeile(g, name, m, yn, NH, b); g.restore(); }
  };
  if (n > 1 && f > T - .7) { const q = ease((f - T + .7) / .7); g.save(); g.translate(0, -q * h * .25); g.globalAlpha = 1 - q; karte(k, f); g.restore(); } else karte(k, f);
  // Zeitlinie am unteren Rand: läuft, solange die Karte steht
  g.fillStyle = b; g.fillRect(0, h - max(2, h * .02), w * (f / T), h); g.restore();
}

/* ---------- 4. Programm: je Zeile „18:30 | Titel“. Mit Uhrzeiten ist der laufende Punkt markiert ---------- */
const PROGRAMM = '12 MIN | REDEN\n12 MIN | FRAGEN\n12 MIN | PAUSE';
const ortszeit = (t) => (((t - new Date().getTimezoneOffset() * 60) % 86400) + 86400) % 86400;
function zwprogramm(g, w, h, t, [a, b], st, item) {
  const L = zeilenVon(item, PROGRAMM).map((z) => { const [l, ...r] = z.split('|').map((x) => x.trim()); return r.length ? [l, r.join(' ')] : ['', l]; }), n = L.length, v = w / h, je = v < .7 ? 7 : v < 1.45 ? 4 : 5, seiten = max(1, ceil(n / je)), T = 10;
  g.save(); fill(g, w, h, a); const farbe = auf(a), uhr = L.map(([l]) => { const z = /^(\d{1,2})[:.](\d\d)$/.exec(l); return z ? z[1] * 3600 + z[2] * 60 : -1; }), jetzt = ortszeit(t);
  let dran = -1; if (n && uhr.every((x) => x >= 0)) uhr.forEach((x, i) => { if (x <= jetzt) dran = i; }); else if (n) dran = floor(t / 4) % n;
  const mitUhr = uhr.every((x) => x >= 0), s = seiten === 1 ? 0 : mitUhr ? floor(t / T) % seiten : floor(max(0, dran) / je), teil = L.slice(s * je, s * je + je);
  const m = min(w, h) * .07, zh = (h - 2 * m) / max(1, teil.length), H0 = min(zh * .5, h * .2), links = max(0, ...L.map(([l]) => breite(l))), rechts = max(1, ...L.map(([, r]) => breite(r))), B = w - 2 * m;
  const luecke = links ? 22 : 0, H = min(H0, B * .94 / (links + luecke + rechts) * 32.3), z = H / 32.3, eng1 = H < H0 * .5 && links; // zu schmal: Zeit über den Titel
  teil.forEach(([l, r], i) => {
    const y = m + i * zh, an = s * je + i === dran, q = an ? (mitUhr ? 1 : ease((t % 4) / .5)) : 0;
    if (q) { g.fillStyle = b; g.fillRect(0, y, w * q, zh); }
    if (i) { g.fillStyle = mix(a, farbe, .28); g.fillRect(m, y - 1, B, max(1.5, h * .004)); }
    const c = an && q > .5 ? auf(b) : farbe, x = m + B * .03;
    if (eng1) { const Hl = zh * .2, z2 = satz(r, B * .94, zh * .54), hr = min(z2.H, zh * .42), k2 = hr / z2.H; zeile(g, l, x, y + zh * .1, Hl, an ? c : b); for (const q2 of z2.zeilen) zeile(g, q2.s, x, y + zh * .65 + q2.y * k2, hr, c); }
    else { if (l) zeile(g, l, x, y + (zh - H) / 2, H, an ? c : b); zeile(g, r, x + (links + luecke) * z * (links ? 1 : 0), y + (zh - H) / 2, H, c); }
  });
  g.restore();
}

/* ---------- 5. Uhrzeit ---------- */
function zwuhr(g, w, h, t, [a, b]) {
  const j = ortszeit(t), hh = String(floor(j / 3600)).padStart(2, '0'), mm = String(floor(j / 60) % 60).padStart(2, '0'), s = j % 60, c = auf(a), HU = 28 + ZS;
  g.save(); fill(g, w, h, a); rahmen(g, w, h, (i) => mix(a, b, .22 + .78 * eng((s - i) * 2)));
  if (w / h < .85) { const H = min(w * .66 / (zifferB(2, 0) / HU), h * .36), B = H * zifferB(2, 0) / HU; ziffern(g, hh, (w - B) / 2, h / 2 - H * 1.08, H, c); ziffern(g, mm, (w - B) / 2, h / 2 + H * .08, H, b); }
  else { const H = min(w * .7 / (zifferB(4, 1) / HU), h * .62), B = H * zifferB(4, 1) / HU; ziffern(g, `${hh}:${mm}`, (w - B) / 2, (h - H) / 2, H, c); }
  g.restore();
}

/* ---------- 6. Ablauf 12 - 12 - 12: der laufende Teil macht sich breit ---------- */
function zwablauf(g, w, h, t, [a, b]) {
  const AKT = 8, f = t / AKT % 3, k = floor(f), q = f - k, um = ease((q - .88) / .12), v = w / h, quer = v > 1.45, L = quer ? w : h, hoch = v < .7;
  const an = [0, 1, 2].map((i) => (i === k ? 1 - um : i === (k + 1) % 3 ? um : 0)), sum = 3 + 1.5; let p = 0; g.save();
  ['REDEN', 'FRAGEN', 'PAUSE'].forEach((wort, i) => {
    const lang = L * (1 + 1.5 * an[i]) / sum, x = quer ? p : 0, y = quer ? 0 : p, B = quer ? lang : w, H = quer ? h : lang; p += lang;
    const grund = [b, a, WEISS][i], c = i === 2 ? b : auf(grund), m = min(w, h) * (quer ? .08 : .06), fort = i === k ? eng(q / .88) : i < k ? 1 : 0, Hb = min(w, h) * .03;
    g.save(); g.beginPath(); g.rect(x, y, B + 1, H + 1); g.clip(); g.translate(x, y); g.fillStyle = grund; g.fillRect(0, 0, B + 1, H + 1);
    if (quer || hoch) {
      const wh = passt(wort, B - 2 * m, H * .2), zh = min(passt('12', B - 2 * m, 1e4, 5.3), H - 3.4 * m - wh - Hb);
      zeile(g, '12', m, m, zh, c, { st: 5.3 }); zeile(g, wort, m, H - m - Hb - m * .7 - wh, wh, c);
    } else {
      const zh = H - 2 * m - (Hb + m * .8) * an[i], xw = m + weite('12', zh, 5.3) + zh * .22, wh = passt(wort, w - m - xw, zh * .78);
      zeile(g, '12', m, m, zh, c, { st: 5.3 }); zeile(g, wort, xw, m + zh - wh, wh, c);
    }
    if (!quer && !hoch) g.globalAlpha = an[i];
    zwoelfer(g, m, H - m - Hb, (B - 2 * m) * 12 / 11.8, Hb, fort, c, i === 2 ? mix(WEISS, b, .25) : mix(grund, c, .28)); g.restore();
  });
  g.restore();
}

/* ---------- 7. Vortrag: Person im Zeitring, die Tonspur füllt sich ---------- */
function zwbuehne(g, w, h, t, [a, b]) {
  const T = 24, k = floor(t / T), f = t - k * T, breit = w / h > 1.45, R = breit ? h * .36 : min(w * .34, h * .29), x = w / 2, y = breit ? h / 2 : h * .39, lauf = eng((f - 1) / 21), da = ease(f / .9) * ease((T - f) / .9), hell = auf(a), matt = mix(a, hell, .24);
  g.save(); fill(g, w, h, a); g.lineCap = 'round';
  // Tonspur
  const my = breit ? y : h * .84, A = breit ? h * .3 : h * .1, s = max(4, breit ? R * .13 : w / 34), n = floor(w * .94 / s), x0 = (w - (n - 1) * s) / 2; g.lineWidth = s * .52;
  for (const seite of [0, 1]) {
    g.strokeStyle = seite ? b : matt; g.beginPath();
    for (let i = 0; i < n; i++) {
      const X = x0 + i * s, q = i / (n - 1); if ((q <= lauf) !== !!seite || (breit && abs(X - x) < R * 1.28)) continue;
      const nah = Math.exp(-(((q - lauf) * 9) ** 2)) * (f > 1 && f < 22 ? 1 : 0), e = (.12 + .88 * noise(i * .55, k * 7) * (.45 + .55 * noise(i * .13, k + 50))) * (1 + nah * .45 * sin(t * 5 + i * 1.3)), l = max(.5, A * e * (.3 + .7 * da)); g.moveTo(X, my - l); g.lineTo(X, my + l);
    }
    g.stroke();
  }
  // Ring und Figur
  g.translate(x, y); g.lineWidth = R * .13; g.strokeStyle = matt; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
  g.strokeStyle = b; if (lauf < 1) { g.beginPath(); g.arc(0, 0, R, -PI / 2 + lauf * TAU, PI * 1.5); g.stroke(); }
  g.beginPath(); g.arc(0, 0, R * .8, 0, TAU); g.clip(); g.fillStyle = b; g.fillRect(-R, -R, 2 * R, 2 * R);
  g.translate(0, (1 - da) * R * 1.7); const r = R * .3, ky = -R * .16 + sin(t * 1.3) * R * .012, art = k % 4; g.fillStyle = hell; g.beginPath();
  g.arc(0, ky, r, 0, TAU); if (art === 1) { g.moveTo(r * .42, ky - r * 1.12); g.arc(0, ky - r * 1.12, r * .42, 0, TAU); } if (art === 2) g.roundRect(-r * 1.2, ky - r * 1.12, r * 2.4, r * 2.3, [r * 1.2, r * 1.2, r * .3, r * .3]); if (art === 3) for (let i = 0; i < 7; i++) { const z = PI + i * PI / 6, X = cos(z) * r * .85, Y = ky + sin(z) * r * .85; g.moveTo(X + r * .42, Y); g.arc(X, Y, r * .42, 0, TAU); }
  g.fill(); g.beginPath(); g.ellipse(0, R * .92, R * .6, R * .68, 0, 0, TAU); g.lineWidth = R * .07; g.strokeStyle = b; g.stroke(); g.fill(); g.restore();
}

/* ---------- 8. Ignite: ein Licht zieht vorbei und zündet Buchstabe für Buchstabe ---------- */
function schein(g, x, y, rx, ry, c, kraft) {
  if (kraft <= .004) return; const [r, gr, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), v = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [s, q] of [[0, 1], [.25, .72], [.5, .36], [.75, .1], [1, 0]]) v.addColorStop(s, `rgba(${r},${gr},${b},${q * kraft})`);
  g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = v; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
}
function zwignite(g, w, h, t, [a, b]) {
  const T = 18, f = t % T, v = w / h, S = 5, mitUhr = v < 1.5, H = passt('IGNITE', w * .84, h * (mitUhr ? .3 : .46), S), W = weite('IGNITE', H, S), x = (w - W) / 2, mu = mitUhr ? min(h * (v < .7 ? .34 : .4) / 9, w * .5 / 8.3) : 0, ges = H + (mitUhr ? 9 * mu + H * .4 : 0), y = (h + ges) / 2 - H - (mitUhr ? 0 : h * .02);
  const aus = ease((T - f) / 2), ly = y + H * 1.3, lauf = eng((f - 1) / 6), X = x - w * .1 + lauf * (W + w * .2), hell = auf(a), matt = mix(a, hell, .2), z = H / (28 + S); let bx = x, alle = 0;
  const T1 = lettern('IGNITE').map((ch) => { const bw = (zeichen(ch, S).w + S) * z, q = ease((X - bx - bw / 2) / (w * .1)) * aus; const r = { x: bx + bw / 2, q }; bx += bw + LUFT * z; alle += q / 6; return r; });
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a); schein(g, w / 2, y + H * .5, w * .75, h * .8, b, alle * (.62 + .06 * sin(t * 1.4)));
  const an = lauf > 0 && lauf < 1 ? ease(lauf * 12) * ease((1 - lauf) * 12) : 0; schein(g, X, y + H * .6, H * 1.5, H * 1.5, b, an * .85);
  // Glut steigt auf
  const n = round(eng(w * h / 9000, 8, 44)); for (let i = 0; i < n; i++) { const p = (t * (.06 + .06 * hash(i, 1)) + hash(i, 2)) % 1, gx = x + W * hash(i, 3) + sin(t * .8 + i) * H * .12, q = T1[min(5, floor(hash(i, 3) * 6))].q; g.globalAlpha = q * sin(PI * p) * .9; g.fillStyle = i % 3 ? mix(b, WEISS, .45) : WEISS; g.beginPath(); g.arc(gx, y + H * .6 - p * (y + H * .3), max(1, H * (.012 + .018 * hash(i, 4))), 0, TAU); g.fill(); } g.globalAlpha = 1;
  if (mitUhr) { g.save(); g.translate(w / 2 + mu * .2, y - H * .4 - 4.13 * mu); g.scale(mu, mu); g.globalAlpha = 1; logo(g, mix(a, b, .35 + .65 * alle), { lang: lauf * TAU }); g.restore(); }
  zeile(g, 'IGNITE', x, y, H, matt, { st: S, je: (i) => mix(a, hell, .2 + .8 * T1[i].q) });
  if (!mitUhr) { const d = max(2, H * .035); g.fillStyle = matt; g.fillRect(x, ly, W, d); g.fillStyle = b; g.globalAlpha = aus; g.fillRect(x, ly, W * eng((X - x) / W), d); g.globalAlpha = 1; }
  g.restore();
}

/* ---------- 9. Sprüche ---------- */
const SPRUCH = "DON'T WASTE YOUR TIME!\nKEINE SEKUNDE LÄNGER!\n12 MINUTEN REDEN\n12 MINUTEN FRAGEN\n12 MINUTEN PAUSE\nDANACH NETZWERKEN";
function zwspruch(g, w, h, t, [a, b], st, item) {
  const text = String(item?.text ?? SPRUCH), key = `${w}|${h}|${text}`, T = 6, W = 1.5;
  if (st.key !== key) { st.key = key; st.s = text.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 40).map((s) => satz(s, w * .88, h * .82)); }
  const k = floor(t / T), f = t - k * T, n = st.s.length;
  const bild = (k, f) => {
    const [bg, fg] = k % 2 ? [b, a] : [a, b]; fill(g, w, h, bg);
    if (!n) { const m = min(w / 10, h / 11); g.save(); g.translate(w / 2, h / 2 + .37 * m); g.scale(m, m); logo(g, fg, { lang: t / 12 * TAU }); g.restore(); return; }
    const s = st.s[k % n], ges = s.zeilen.reduce((q, z) => q + lettern(z.s).length, 0); let nr = 0;
    g.save(); g.translate(w / 2, h / 2);
    for (const z of s.zeilen) { const ab = nr; zeile(g, z.s, -z.b / 2, z.y, s.H, fg, { je: (i) => { const q = (f - .5) * 1.25 - (ab + i) / ges * 2.2, s = q > 0 && q < 1 ? sin(q * PI) : 0; g.translate(0, -2.6 * s); g.rotate(-.13 * s); } }); nr += lettern(z.s).length; }
    g.restore();
  };
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); bild(k, f);
  if (f > T - W) { // Der Zeiger wischt den nächsten Spruch auf
    const q = ease((f - T + W) / W), w0 = -PI / 2 + q * TAU, R = hypot(w, h), d = min(w, h) * .05, fg = GRAU;
    g.save(); g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, R, -PI / 2, w0); g.closePath(); g.clip(); bild(k + 1, f - T); g.restore();
    const zu = ease(q * 8) * ease((1 - q) * 8); g.lineCap = 'round'; g.strokeStyle = g.fillStyle = fg; g.lineWidth = d * zu; if (zu > .02) { g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + cos(w0) * R, h / 2 + sin(w0) * R); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, d * 1.5 * zu, 0, TAU); g.fill(); }
  }
  g.restore();
}

/* ---------- 10. Laufbänder ---------- */
const BAND = "12MIN.ME\nDON'T WASTE YOUR TIME\nREDEN FRAGEN PAUSE";
function zwband(g, w, h, t, [a, b], st, item) {
  const L = zeilenVon(item, BAND), v = w / h, n = v > 3.2 ? 2 : v > 1.3 ? 3 : v > .7 ? 4 : 6, rh = h / n, key = [w, h, a, b, ...L].join('|'), dunkel = a === GRAU || b === GRAU ? mix(a, b, .5) : GRAU;
  if (st.key !== key) { st.key = key; st.s = []; }
  g.save();
  for (let i = 0; i < n; i++) {
    const [bg, fg] = [[a, b], [b, a], [dunkel, WEISS]][i % 3], y0 = round(i * rh), hh = round((i + 1) * rh) - y0, H = rh * .56, s = L.length ? L[i % L.length].slice(0, 60) : '';
    if (!st.s[i]) { // eine Periode je Band: Spruch und Stoppuhr
      const m = H / 9, W = (s ? weite(s, H) : 0) + H * 1.9, c = document.createElement('canvas'); c.width = ceil(W); c.height = max(1, hh); const z = c.getContext('2d'); fill(z, c.width, hh, bg);
      if (s) zeile(z, s, H * .35, (hh - H) / 2, H, fg); z.translate(W - H * .775, hh / 2 + .37 * m); z.scale(m, m); logo(z, fg); st.s[i] = c;
    }
    const c = st.s[i], P = c.width, weg = t * rh * (.42 + .1 * hash(i, 5)); let x = -(((i % 2 ? -weg : weg) % P) + P) % P;
    for (; x < w; x += P) g.drawImage(c, x, y0);
  }
  g.restore();
}

/* ---------- 11. Große Zwölf: die Ziffern schlagen Wellen ---------- */
function zwecho(g, w, h, t, [a, b]) {
  const S = 6, W = breite('12', S), m = min(w * .56 / W, h * .52 / (28 + S)), R = hypot(w, h) / 2 / m, ph = t / 5, n = 13, d = R / n ** 1.35, eins = zeichen('1', S), zwei = zeichen('2', S), dx = eins.w + S + LUFT, runde = floor(ph), q = ph - runde;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fill(g, w, h, a); g.translate(w / 2, h / 2); g.scale(m, m); g.translate(-W / 2 + S / 2, -14); g.lineJoin = g.lineCap = 'round';
  const zug = (c, l) => { g.strokeStyle = c; g.lineWidth = l; g.stroke(eins.p); g.translate(dx, 0); g.stroke(zwei.p); g.translate(-dx, 0); };
  for (let i = n; i >= 0; i--) { const r = i + q, hell = max(0, 1 - r / n) ** 1.4 * .55; if ((i - runde) % 2 === 0) zug(mix(a, b, hell), S + 2 * d * (r + .5) ** 1.35 + 1.5); else zug(a, S + 2 * d * (r + .5) ** 1.35 + 1.5); }
  letter(g, '1', S, b); g.translate(dx, 0); letter(g, '2', S, b); g.restore();
}

/* ---------- 12. Punktraster: zwölf Reihen, der Zeiger schreibt die nächste Zahl ---------- */
function zwraster(g, w, h, t, [a, b], st) {
  const v = w / h, reihen = min(w, h) < 90 ? 16 : v < .7 ? round(20 / v) : 24, c = h / reihen, sp = max(1, min(96, floor(w / c + .01))), x0 = (w - sp * c) / 2, key = [w, h].join('|');
  const worte = v > 2.2 ? ['12MIN.ME', 'REDEN', 'FRAGEN', 'PAUSE'] : Array.from({ length: 12 }, (_, i) => String(i + 1)), T = v > 2.2 ? 7 : 3, U = v > 2.2 ? 1.8 : 1.1;
  if (st.key !== key) { st.key = key; st.b = new Map(); st.w = []; for (let y = 0; y < reihen; y++) for (let x = 0; x < sp; x++) st.w.push(((atan2(x + .5 - sp / 2, -(y + .5 - reihen / 2)) / TAU) + 1) % 1); }
  const bild = (s) => {
    if (st.b.has(s)) return st.b.get(s);
    const F = 6, k = document.createElement('canvas'); k.width = sp * F; k.height = reihen * F; const z = k.getContext('2d', { willReadFrequently: true }), H = passt(s, k.width * .86, k.height * .84, 6.5); zeile(z, s, k.width / 2, (k.height - H) / 2, H, '#fff', { mitte: true, st: 6.5 });
    const d = z.getImageData(0, 0, k.width, k.height).data, r = new Float32Array(sp * reihen); for (let y = 0; y < k.height; y++) for (let x = 0; x < k.width; x++) r[floor(y / F) * sp + floor(x / F)] += d[(y * k.width + x) * 4 + 3] / 255 / F / F; st.b.set(s, r); return r;
  };
  const k = floor(t / T), f = t - k * T, A = bild(worte[k % worte.length]), Z = bild(worte[(k + 1) % worte.length]), q = (f - T + U) / U * 1.25;
  g.save(); fill(g, w, h, a); g.fillStyle = b; g.beginPath();
  for (let i = 0; i < st.w.length; i++) { const e = ease((q - st.w[i]) / .25), an = A[i] + (Z[i] - A[i]) * e, puls = 1 + .5 * sin(PI * e) * (1 - an), x = x0 + (i % sp + .5) * c, y = (floor(i / sp) + .5) * c, r = c * (.09 * puls + .38 * ease((an - .12) / .55)); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
  g.fill(); g.restore();
}

/* ---------- 13. Zwölf Umläufe: jeder Ring hat sein Tempo, alle 144 Sekunden stehen sie in einer Linie ---------- */
function zwkreise(g, w, h, t, [a, b]) {
  const R = max(w, h) * .5, r0 = min(w, h) * .17, d = (R * .98 - r0) / 12, hell = auf(a), H = r0 * 1.02;
  g.save(); fill(g, w, h, a); g.translate(w / 2, h / 2); g.lineCap = 'round'; g.lineWidth = d * .56;
  for (let i = 0; i < 12; i++) { const r = r0 + (i + .75) * d, w0 = -PI / 2 + t * (12 - i) / 144 * TAU * (i % 2 ? -1 : 1), l = TAU * (.3 + .035 * i), c = [b, hell, mix(a, b, .5)][i % 3]; g.strokeStyle = mix(a, hell, .09); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.strokeStyle = c; g.beginPath(); if (i % 2) g.arc(0, 0, r, w0, w0 + l); else g.arc(0, 0, r, w0 - l, w0); g.stroke(); }
  zeile(g, '12', 0, -H / 2, H, hell, { mitte: true, st: 5.3 }); g.restore();
}

/* ---------- 14. Netzwerk: aus Gesprächen wird die Stoppuhr ---------- */
/** n Punkte gleichmäßig auf dem Umriss der Stoppuhr */
function umrissPunkte(n) {
  const P = []; umriss({ arc(x, y, r, s, e, ccw) { let d = e - s; if (ccw) { while (d > 0) d -= TAU; } else while (d < 0) d += TAU; const k = ceil(abs(d) * r * 12); for (let i = 0; i < k; i++) P.push([x + cos(s + d * i / k) * r, y + sin(s + d * i / k) * r]); }, closePath() {} });
  return Array.from({ length: n }, (_, i) => P[floor(i * P.length / n)]);
}
function zwnetz(g, w, h, t, [a, b], st) {
  const T = 28, f = t % T, form = ease((f - 14) / 3.2) * ease((T - f) / 3), fest = ease((f - 17) / 1.2) * ease((T - 2.6 - f) / 1), v = w / h, n = round(eng(26 + w * h / 9000, 30, 60)), key = w + '|' + h, m = min(w / 11, h / 11.4), hell = auf(a);
  if (st.key !== key) { // Heimatplätze im Raster, Ziel ist der nächste freie Punkt nach Winkel
    st.key = key; const sp = max(1, round(Math.sqrt(n * v))), z = ceil(n / sp), H = Array.from({ length: n }, (_, i) => [(i % sp + .5 + (hash(i, 1) - .5) * .8) / sp * w, (floor(i / sp) + .5 + (hash(i, 2) - .5) * .8) / z * h]);
    const w0 = ([x, y]) => atan2(y, x), Z = umrissPunkte(n).sort((p, q) => w0(p) - w0(q)); H.sort((p, q) => w0([p[0] - w / 2, p[1] - h / 2]) - w0([q[0] - w / 2, q[1] - h / 2])); st.P = H.map((p, i) => [...p, w / 2 + Z[i][0] * m, h / 2 + .37 * m + Z[i][1] * m]);
  }
  const D = Math.sqrt(w * h / n), amp = D * .32, P = st.P.map(([x, y, X, Y], i) => { const px = x + sin(t * (.25 + .2 * hash(i, 6)) + i) * amp, py = y + cos(t * (.22 + .2 * hash(i, 7)) + i * 2) * amp; return [px + (X - px) * form, py + (Y - py) * form]; }), nah = D * 1.55, dick = max(1.4, min(w, h) * .012);
  g.save(); fill(g, w, h, a); g.lineCap = 'round'; g.lineWidth = dick; const F = [[], [], []];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const e = hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) / nah; if (e < 1) F[min(2, floor((1 - e) * 4))].push(i, j); }
  F.forEach((l, s) => { g.strokeStyle = mix(a, b, [.22, .5, .85][s]); g.beginPath(); for (let i = 0; i < l.length; i += 2) { g.moveTo(...P[l[i]]); g.lineTo(...P[l[i + 1]]); } g.stroke(); });
  const r = max(2, min(w, h) * .02) * (1 - fest); if (r > .1) for (const s of [0, 1]) { g.fillStyle = s ? b : hell; g.beginPath(); P.forEach(([x, y], i) => { if ((i % 4 === 0) !== !!s) return; const q = r * (s ? 1.7 : 1); g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU); }); g.fill(); }
  if (fest > 0) { g.globalAlpha = fest; g.translate(w / 2, h / 2 + .37 * m); g.scale(m, m); logo(g, b, { lang: (f - 17) / 12 * TAU, innen: a }); }
  g.restore();
}

export default {
  zwlogo: { name: '12MIN.ME Logo', colors: [WEISS, KORALLE], draw: zwlogo },
  zwtimer: { name: '12-Minuten-Timer', colors: [GRAU, KORALLE], timer: true, draw: zwtimer },
  zwredner: { name: 'Rednerkarte', colors: [GRAU, KORALLE], text: REDNER, label: 'Je Zeile: Thema | Name', draw: zwredner },
  zwprogramm: { name: 'Programm', colors: [GRAU, KORALLE], text: PROGRAMM, label: 'Je Zeile: 18:30 | Titel', draw: zwprogramm },
  zwuhr: { name: 'Uhrzeit', colors: [GRAU, KORALLE], draw: zwuhr },
  zwablauf: { name: 'Ablauf 12-12-12', colors: [GRAU, KORALLE], draw: zwablauf },
  zwbuehne: { name: 'Vortrag läuft', colors: [GRAU, KORALLE], draw: zwbuehne },
  zwspruch: { name: '12MIN.ME Sprüche', colors: [KORALLE, WEISS], text: SPRUCH, draw: zwspruch },
  zwband: { name: 'Laufbänder', colors: [KORALLE, WEISS], text: BAND, draw: zwband },
  zwecho: { name: 'Große Zwölf', colors: [KORALLE, WEISS], draw: zwecho },
  zwraster: { name: 'Punktraster', colors: [KORALLE, WEISS], draw: zwraster },
  zwkreise: { name: 'Zwölf Umläufe', colors: [GRAU, KORALLE], draw: zwkreise },
  zwnetz: { name: 'Netzwerk', colors: [GRAU, KORALLE], draw: zwnetz },
  zwignite: { name: 'Ignite', colors: ['#1f1a1a', KORALLE], draw: zwignite },
};
