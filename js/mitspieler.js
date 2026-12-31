// Handys an der Wand: Wer den QR-Code scannt, stellt sich an. Der Erste in der Reihe spielt, nach der Runde ist der Nächste dran.
import { mitspieler, lage, zumFilm } from './leitung.js';
import { eingang, loslassen, RICHTUNG } from './pad.js';
import * as rtc from './rtc.js';

const WEG = 10000, BEDENKZEIT = 15000, TASTEN = new Set(['a', 'b', 'y', ...RICHTUNG]);
const leute = new Map();
let reihe = [], senden = () => {}, dran = null, dranSeit = 0, gespielt = false, vorbei = 0, letzte = null, alt = '', gesendet = 0;

const raus = (von) => { leute.get(von)?.pc?.close(); leute.delete(von); reihe = reihe.filter((v) => v !== von); };
const aktiv = () => Math.max(dranSeit, leute.get(dran)?.aktiv || 0);
mitspieler.wartet = () => !!dran && Date.now() - aktiv() < BEDENKZEIT;
mitspieler.anzahl = () => reihe.length;

function taste(p, { k, an, n }) {
  if (p.von !== reihe[0] || !TASTEN.has(k)) return;
  const l = lage(); if (!l.spiel && !l.holen) return;
  const spaet = n < p.n; p.n = Math.max(p.n, +n || 0); // über Relays kann sich die Reihenfolge drehen
  if (an) { eingang(k, true, 'handy'); p.aktiv = Date.now(); if (spaet) eingang(k, false, 'handy'); } else if (!spaet) eingang(k, false, 'handy');
}

export function nachricht(m) {
  const von = String(m.von || '').slice(0, 12); if (!von) return;
  if (m.art === 'weg') { raus(von); return takt(); }
  let p = leute.get(von);
  if (!p) { if (leute.size >= 40) return; leute.set(von, p = { von, n: 0, aktiv: 0 }); reihe.push(von); }
  p.at = Date.now();
  if (m.art === 'taste') taste(p, m); else if (m.art === 'angebot') annehmen(p, m.sdp).catch(() => {}); else if (!p.da) { p.da = true; takt(); }
}

async function annehmen(p, sdp) {
  p.pc?.close(); const pc = p.pc = rtc.neu();
  pc.ondatachannel = ({ channel: c }) => {
    c.onopen = () => { p.leitung = c; alt = ''; };
    c.onclose = () => { if (p.leitung === c) p.leitung = null; };
    c.onmessage = (e) => { try { nachricht({ ...JSON.parse(e.data), von: p.von }); } catch { /* unlesbar */ } };
    if (c.readyState === 'open') c.onopen();
  };
  await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); await rtc.gesammelt(pc);
  senden({ art: 'antwort', fuer: p.von, sdp: pc.localDescription.sdp }, 'antwort' + p.von);
}

/** Viermal je Sekunde: Reihe pflegen und Lage melden */
function takt() {
  const jetzt = Date.now(), l = lage();
  for (const p of [...leute.values()]) if (jetzt - p.at > WEG) raus(p.von);
  if (dran && dran === reihe[0]) {
    if (l.ph === 'spielt' && leute.get(dran).aktiv > dranSeit) { gespielt = true; vorbei = 0; }
    if (gespielt && l.ph !== 'spielt' && !vorbei) { vorbei = jetzt; letzte = { von: dran, punkte: l.punkte, hoch: l.hoch }; }
    if (reihe.length > 1 && (gespielt ? vorbei && jetzt - vorbei > 3500 : l.ph !== 'spielt' && l.spiel && jetzt - aktiv() > BEDENKZEIT)) { reihe.push(reihe.shift()); if (l.ph !== 'spielt') zumFilm(); }
  }
  if (dran !== (reihe[0] || null)) { dran = reihe[0] || null; dranSeit = jetzt; gespielt = false; vorbei = 0; loslassen('handy'); }
  if (!reihe.length) { alt = ''; return; }
  const m = { art: 'lage', ...lage(), reihe, letzte }, text = JSON.stringify(m);
  if ((text === alt || jetzt - gesendet < 240) && jetzt - gesendet < 3000) return;
  alt = text; gesendet = jetzt;
  for (const p of leute.values()) if (p.leitung?.readyState === 'open') try { p.leitung.send(text); } catch { p.leitung = null; }
  if ([...leute.values()].some((p) => p.leitung?.readyState !== 'open')) senden(m, 'lage');
}

export function oeffnen(send) { senden = send; setInterval(takt, 250); }
