// YouTube mit nahtloser Schleife und Aufsicht.
// Die eingebaute Schleife (loop=1) fordert das Video jede Runde neu an und bleibt bei kurzen Clips irgendwann hängen.
// Hier wechseln sich zwei Player ab: Der verdeckte springt vor dem Ende an den Anfang und läuft
// unsichtbar an, bis YouTube Titel und Knöpfe ausgeblendet hat (gut 3 s), dann wird übergeblendet.
const players = new Set();
addEventListener('message', (e) => {
  for (const p of players) if (p.frame.contentWindow === e.source) {
    let d; try { d = JSON.parse(e.data); } catch { return; }
    p.hear(d);
    return;
  }
});

const FADE = 350, LONG = 150; // ab LONG Sekunden wird der zweite Player erst gegen Ende geladen

function createPlayer(box, id, onError) {
  const frame = document.createElement('iframe');
  frame.allow = 'autoplay; encrypted-media; fullscreen';
  frame.referrerPolicy = 'strict-origin-when-cross-origin'; // ohne Referrer lehnt YouTube ab (Fehler 153)
  const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  let heard = false, moved = Date.now(), nudged = false, jumped = 0, tries = 0;
  const post = (msg) => frame.contentWindow?.postMessage(JSON.stringify(msg), '*');
  const call = (func, ...args) => post({ event: 'command', func, args });

  const p = {
    frame, time: 0, length: 0, live: false, state: -1, dead: false,
    load() { heard = nudged = false; p.time = p.length = 0; p.state = -1; moved = Date.now(); frame.src = src; },
    rewind() { jumped = Date.now(); p.time = 0; call('seekTo', 0, true); call('playVideo'); },
    get stuck() { return p.dead || Date.now() - moved > 2500; },
    /** Läuft wirklich weiter? Der gemeldete Zustand stimmt nicht immer. */
    get running() { return p.time > .05 && Date.now() - moved < 1600; },
    /** Restzeit; zwischen den Meldungen (alle 0,25 bis 1 s) wird weitergerechnet */
    get left() { return p.length - p.time - (p.time > .05 ? Math.min(1.2, (Date.now() - moved) / 1000) : 0); },
    hear(d) {
      heard = true;
      if (d.event === 'onError') { p.dead = true; onError(); return; } // gesperrt oder gelöscht: Neuladen hilft nicht
      const i = d.info; if (!i || typeof i !== 'object') return;
      if (i.playerState !== undefined) p.state = i.playerState;
      if (i.videoData?.isLive) p.live = true;
      if (i.duration) { if (p.length && i.duration > p.length + .5) p.live = true; p.length = i.duration; } // Livestreams wachsen
      if (i.currentTime !== undefined && Math.abs(i.currentTime - p.time) > .02) {
        if (Date.now() - jumped < 1500 && i.currentTime > 5) return; // Meldung von vor dem Sprung
        p.time = i.currentTime; moved = Date.now();
        if (p.state === 1) nudged = false;
        if (p.time > 5) tries = 0;
      }
    },
    watch() {
      const now = Date.now(), still = now - moved;
      if (p.dead || document.hidden) { moved = now; return; }
      if (!heard) post({ event: 'listening', id, channel: 'widget' });
      else if (now - jumped > 2000 && ((!p.live && p.length > 2 && p.left < .2) || p.state === 0)) p.rewind();
      else if (still > 6000 && !nudged) { nudged = true; call('seekTo', p.live ? p.time : Math.max(0, p.time - .5), true); call('playVideo'); }
      // Hängt: neu laden, aber mit schnell wachsenden Pausen. Bei der Bot-Abfrage von YouTube macht Drängeln es schlimmer.
      if (still > [20000, 60000, 180000, 600000][Math.min(3, tries)]) { tries++; p.load(); }
    },
    remove() { players.delete(p); frame.remove(); },
  };
  players.add(p);
  box.append(frame);
  p.load();
  return p;
}

export function youtube(id, onError) {
  const box = document.createElement('div');
  box.className = 'player';
  // Standbild über dem Player, solange nichts läuft: verdeckt Ladekreis und Anmelde-Abfrage
  const cover = new Image(); cover.className = 'cover'; cover.alt = ''; cover.src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`; box.append(cover);
  let front = createPlayer(box, id, onError), back = null, cued = 0, seen = false, fading = false;
  front.frame.classList.add('front');

  const timer = setInterval(() => {
    if (box.isConnected) seen = true;
    else if (seen) { clearInterval(timer); front.remove(); back?.remove(); return; }
    front.watch(); back?.watch();
    box.classList.toggle('stuck', front.stuck || front.time < .1);
    box.stuckSince = front.stuck ? box.stuckSince || Date.now() : 0;
    if (fading || front.dead || front.live || front.length < 4 || front.time < .5) return;

    if (!back) { if (front.time > 3 && (front.length < LONG || front.left < 25)) back = createPlayer(box, id, () => {}); return; }
    if (!cued && front.left < (front.length > 12 ? 5.2 : 1.3) && !back.stuck) { cued = Date.now(); back.rewind(); }
    if (cued && Date.now() - cued > 9000) cued = 0; // hat nicht geklappt: der vordere spult selbst zurück
    if (cued && front.left < .9 && back.running) {
      cued = 0; fading = true;
      const old = front; front = back; back = old;
      front.frame.classList.add('front'); back.frame.classList.remove('front');
      box.dataset.loops = +(box.dataset.loops || 0) + 1;
      setTimeout(() => { fading = false; if (front.length >= LONG) { back.remove(); back = null; } }, FADE + 100);
    }
  }, 100);
  return box;
}

/** Hängt seit über 30 s ein YouTube-Fenster? Die Fernsteuerung zeigt das an. */
export const youtubeStuck = () => [...document.querySelectorAll('.player')].some((b) => b.stuckSince && Date.now() - b.stuckSince > 30000);
