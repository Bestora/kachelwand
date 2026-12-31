// Das Handy als Controller. Es zeigt nur Tasten, das Spiel selbst läuft an der Wand.
import { spielLink } from './link.js';
import * as rtc from './rtc.js';

const PFEIL = { links: 180, rechts: 0, hoch: -90, runter: 90 };
const pfeil = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${PFEIL[k]}deg)"><path d="M8 4l9 8-9 8z"/></svg>`;
const FELD = {
  a: '<button type="button" class="buzzer" data-k="a"><span></span></button>',
  lr: `<div class="lr"><button type="button" data-k="links" aria-label="links">${pfeil('links')}</button><button type="button" data-k="rechts" aria-label="rechts">${pfeil('rechts')}</button></div>`,
  kreuz: `<div class="kreuz" role="group" aria-label="Steuerkreuz">${Object.keys(PFEIL).map((k) => `<i class="${k}">${pfeil(k)}</i>`).join('')}</div>`,
};

export async function startHandy(code) {
  document.body.classList.add('spieler');
  const el = document.createElement('main'); el.id = 'handy'; document.body.append(el);
  el.innerHTML = '<header><h1></h1><p></p></header><div class="feld"></div><footer></footer>';
  const [titel, unter, feld, fuss] = ['h1', 'p', '.feld', 'footer'].map((q) => el.querySelector(q));
  const ich = Array.from(crypto.getRandomValues(new Uint8Array(5)), (v) => v.toString(36)).join('').slice(0, 10), start = Date.now();
  let lage = null, gehoert = 0, senden = null, online = false, leitung = null, pc = null, versuch = 0, n = 0, ansicht = '', seitAnsicht = 0;

  const schick = (m, kind) => { const text = { ...m, von: ich }; if (leitung?.readyState === 'open') leitung.send(JSON.stringify(text)); else senden?.(text, kind); };
  const gedrueckt = new Set();
  const taste = (k, an) => {
    if (an === gedrueckt.has(k)) return;
    gedrueckt[an ? 'add' : 'delete'](k); schick({ art: 'taste', k, an: an ? 1 : 0, n: ++n }, 'taste' + k + an);
    if (an) navigator.vibrate?.(12);
  };

  const setz = (name, html, unten = '') => { if (ansicht === name) return; ansicht = name; seitAnsicht = Date.now(); for (const k of [...gedrueckt]) taste(k, false); feld.innerHTML = html; fuss.innerHTML = unten; feld.classList.remove('aus'); fuss.classList.remove('weg'); };
  const text = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  const knopf = (k, s, art = '') => `<button type="button" class="wahl ${art}" data-einmal="${k}">${s}</button>`;

  function zeigen() {
    const l = lage, stumm = Date.now() - gehoert > 9000, platz = l ? l.reihe.indexOf(ich) : -1;
    if (!l || stumm) {
      text(titel, 'Kachelwand');
      text(unter, Date.now() - Math.max(start, gehoert) < 10000 ? 'Verbinde mit der Wand …' : online ? 'Die Wand antwortet nicht. Läuft die Show noch? Scanne sonst den Code neu.' : 'Keine Verbindung. Probier mobile Daten statt WLAN.');
      return setz('warten', '<div class="puls"></div>');
    }
    text(titel, l.name || 'Kachelwand');
    if (platz < 0) { text(unter, 'Du stellst dich an …'); return setz('warten', '<div class="puls"></div>'); }
    const meins = l.letzte?.von === ich ? `${l.letzte.punkte} Punkte${l.letzte.hoch ? ', neuer Rekord!' : ''}` : '';
    if (platz > 0) {
      text(unter, meins ? `${meins} Gleich nochmal?`.replace('Punkte ', 'Punkte. ') : 'Du bist in der Reihe. Schau solange auf die Wand.');
      return setz('reihe' + platz, `<div class="stand"><b>${platz}</b><span>${platz === 1 ? 'Mensch ist noch vor dir' : 'Leute sind noch vor dir'}</span></div>`);
    }
    if (!l.spiel) {
      text(unter, l.holen ? 'Du bist dran.' : 'Auf der Wand läuft gerade kein Spiel. Bleib hier, es kommt bestimmt wieder eins.');
      return l.holen ? setz('holen', knopf('a', 'Spiel auf die Wand holen', 'gross')) : setz('leer', '<div class="puls"></div>');
    }
    if (l.ph === 'ende') {
      text(unter, l.punkte >= l.rekord && l.punkte ? 'Neuer Rekord!' : `Rekord: ${l.rekord}`);
      return setz('ende' + l.punkte + l.naechstes + l.playlist, `<div class="stand"><b>${l.punkte}</b><span>Punkte</span></div>`,
        knopf('a', 'Nochmal', 'gross') + (l.naechstes ? knopf('b', 'Nächstes Spiel') : '') + (l.playlist ? knopf('y', 'Playlist weiter') : ''));
    }
    text(unter, l.ph === 'film' ? 'Du bist dran. Schau auf die Wand und drück zum Start.' : l.ph === 'aus' ? 'Vorbei!' : `${l.punkte} Punkte`);
    setz('feld' + l.spiel, FELD[l.tasten] || FELD.a, l.naechstes ? knopf('b', 'Nächstes Spiel') : '');
    feld.classList.toggle('aus', l.ph === 'aus'); fuss.classList.toggle('weg', l.ph !== 'film');
    const s = feld.querySelector('.buzzer span'); if (s) text(s, l.ph === 'film' ? 'Start' : l.knopf);
  }

  // Tasten: gelten ab der Berührung, nicht erst beim Loslassen
  const finger = new Map();
  const richtung = (e) => {
    const r = feld.querySelector('.kreuz').getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    return Math.hypot(x, y) < r.width * .08 ? '' : Math.abs(x) > Math.abs(y) ? (x < 0 ? 'links' : 'rechts') : (y < 0 ? 'hoch' : 'runter');
  };
  const malen = () => feld.querySelectorAll('[data-k], .kreuz i').forEach((b) => b.classList.toggle('an', gedrueckt.has(b.dataset.k || b.className.split(' ')[0])));
  el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-k]'), x = e.target.closest('.kreuz') || (feld.contains(e.target) && feld.querySelector('.kreuz'));
    if (!b && !x) return;
    e.preventDefault(); const k = b ? b.dataset.k : richtung(e); if (!k) return;
    finger.set(e.pointerId, k); if (x) el.setPointerCapture(e.pointerId); taste(k, true); malen();
  });
  el.addEventListener('pointermove', (e) => {
    const vor = finger.get(e.pointerId); if (!vor || !feld.querySelector('.kreuz')) return;
    const k = richtung(e); if (!k || k === vor) return;
    taste(vor, false); finger.set(e.pointerId, k); taste(k, true); malen();
  });
  for (const art of ['pointerup', 'pointercancel']) el.addEventListener(art, (e) => { const k = finger.get(e.pointerId); if (!k) return; finger.delete(e.pointerId); taste(k, false); malen(); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-einmal]'); if (!b || Date.now() - seitAnsicht < 450) return; // wer noch wild tippt, soll nichts auswählen
    taste(b.dataset.einmal, true); setTimeout(taste, 60, b.dataset.einmal, false);
  });
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  async function direkt() {
    if (!window.RTCPeerConnection || leitung?.readyState === 'open' || versuch >= 4 || Date.now() - (pc?.seit || 0) < 9000) return;
    versuch++; pc?.close(); const p = pc = rtc.neu(); p.seit = Date.now();
    const c = p.createDataChannel('t'); c.onopen = () => { leitung = c; versuch = 0; }; c.onclose = () => { if (leitung === c) leitung = null; }; c.onmessage = (e) => empfangen(JSON.parse(e.data));
    await p.setLocalDescription(await p.createOffer()); await rtc.gesammelt(p);
    senden({ art: 'angebot', sdp: p.localDescription.sdp, von: ich }, 'angebot');
  }
  function empfangen(m) {
    if (m.art === 'antwort') { if (m.fuer === ich && pc?.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {}); return; }
    if (m.art !== 'lage') return;
    lage = m; gehoert = Date.now(); zeigen();
  }

  zeigen();
  senden = await spielLink(code, { onMessage: empfangen, onState: (on) => { online = on; if (on) setTimeout(() => schick({ art: 'da' }, 'da'), 50); } });
  let schlag = 0;
  setInterval(() => {
    if (document.hidden) return;
    if (++schlag % (lage ? 3 : 1) === 0) schick({ art: 'da' }, 'da');
    if (lage) direkt().catch(() => {});
    zeigen();
  }, 1000);
  addEventListener('pagehide', () => schick({ art: 'weg' }, 'weg'));
  const wach = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); };
  wach(); document.addEventListener('visibilitychange', wach); el.addEventListener('pointerdown', wach, { once: true });
}
