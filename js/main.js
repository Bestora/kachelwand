import { store, dropUnusedFiles, adopt } from './store.js';
import { ui, layoutAll, tick, initGestures } from './stage.js';
import { render, initPanel, toast } from './panel.js';
import { VERSION } from './version.js';
import { wallLink, neuerCode } from './link.js';
import { startRemote } from './remote.js';
import { youtubeStuck } from './youtube.js';
import { starten } from './pad.js';
import { spielt, springen, mitspieler } from './leitung.js';
import { startHandy } from './handy.js';
import { oeffnen, nachricht } from './mitspieler.js';

const ziel = new URLSearchParams(location.hash.slice(1)), secret = ziel.get('fern'), spielCode = ziel.get('spiel');

const body = document.body;
const SHOW = 'kachelwand.show';
const standalone = top.navigator.standalone || top.matchMedia('(display-mode: standalone)').matches;

/** Vollbild gehört der Hülle (index.html), damit es ein Neuladen der App übersteht. Geht nur direkt nach einem Tipp. */
function goFullscreen() {
  const doc = top.document, el = doc.documentElement;
  // Home-Bildschirm und Kiosk-Apps füllen den Schirm schon; das Browser-Vollbild würde dort nur ein Kreuz einblenden.
  const sides = (a, b) => [Math.min(a, b), Math.max(a, b)];
  const [ws, wl] = sides(top.innerWidth, top.innerHeight), [ss, sl] = sides(screen.width, screen.height);
  if (ws >= ss && wl >= sl) return;
  if (standalone || doc.fullscreenElement || doc.webkitFullscreenElement) return;
  try { (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {}); } catch { /* ohne Vollbild weiter */ }
}
const safeTop = () => document.documentElement.style.setProperty('--safe-top', getComputedStyle(top.document.documentElement).getPropertyValue('--safe-top') || '0px');
safeTop();
addEventListener('resize', safeTop);
let link = null, lock = null, lastTouch = Date.now();

async function stayAwake() {
  try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch { /* dann gilt die iPad-Einstellung */ }
}

function setShow(on) {
  ui.show = on;
  body.classList.toggle('show', on);
  localStorage.setItem(SHOW, on ? '1' : '');
  document.body.classList.remove('grid'); ui.grid = false;
  if (on) { stayAwake(); toast('Doppelt tippen zum Bearbeiten', 2500); }
  layoutAll(); render();
  link?.report('state');
}

ui.start = () => {
  setShow(true);
  goFullscreen();
};
ui.onError = (item) => { if (!ui.show) toast(`„${item.name}“ lädt nicht. Prüfe den Link oder das Netz.`); };

let lastTap = 0;
document.getElementById('showLayer').addEventListener('pointerup', () => {
  const now = Date.now();
  if (now - lastTap < 400) setShow(false);
  else goFullscreen(); // ein Tipp holt das Vollbild zurück, falls es verloren ging
  lastTap = now;
});
document.getElementById('openPanel').addEventListener('click', () => body.classList.remove('panel-off'));
addEventListener('pointerdown', () => { lastTouch = Date.now(); stayAwake(); }, true);
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  stayAwake();
  document.querySelectorAll('video').forEach((v) => v.play().catch(() => {}));
});

ui.springen = springen;
if (spielCode) startHandy(spielCode);
else startApp();

function startApp() {
store.listeners.add((what) => { layoutAll(); if (what === 'all' && !ui.show) render(); });
initGestures();
initPanel();
layoutAll();
render();
requestAnimationFrame(tick);
if (secret) startRemote(secret, toast);
else {
  if (localStorage.getItem(SHOW)) setShow(true);
  starten((da) => toast(da ? 'Controller verbunden' : 'Controller getrennt', 2500), () => ui.show);
  dropUnusedFiles().catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
  startWall().catch(() => { ui.link = 'Fernsteuerung: geht in diesem Browser nicht'; render(); });
}
}

/** Code für die Mitspielenden. Gilt einen Tag, damit niemand noch Wochen später von zu Hause drückt. */
function codeFuerHeute() {
  try { const c = JSON.parse(localStorage.getItem('kachelwand.spiel')); if (Date.now() - c.at < 86400000) return c.code; } catch { /* noch keiner da */ }
  const code = neuerCode(); localStorage.setItem('kachelwand.spiel', JSON.stringify({ code, at: Date.now() })); return code;
}

async function startWall() {
  let applied = 0, known = JSON.stringify(store.state), timer;
  const ipad = /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const status = (on) => {
    ui.link = on ? `Fernsteuerung: bereit${link ? ', Kennung ' + link.id : ''}` : 'Fernsteuerung: keine Verbindung';
    const el = document.getElementById('linkState'); if (el) el.textContent = ui.link;
  };
  status(false);
  let online = false;
  const code = codeFuerHeute(), spielUrl = new URL('./', top.location.href).href + '#spiel=' + code;
  link = await wallLink({
    code, onSpiel: nachricht,
    onState: (on) => { online = on; mitspieler.link = on ? spielUrl : ''; status(on); },
    describe: (full) => ({ size: [innerWidth, innerHeight], show: ui.show, device: ipad ? 'iPad' : 'Browser', version: VERSION, applied, stuck: youtubeStuck(), spiel: mitspieler.link, ...(full && { state: store.state }) }),
    onCommand: (cmd) => {
      if (cmd.kind === 'reload') return location.reload();
      if (cmd.kind === 'springen') return void springen(cmd.id, cmd.was);
      if (cmd.kind !== 'state' || cmd.ts <= applied || !Array.isArray(cmd.state?.surfaces)) return;
      applied = cmd.ts;
      known = JSON.stringify(cmd.state);
      if (known !== JSON.stringify(store.state)) adopt(cmd.state);
      if (cmd.show !== ui.show) setShow(cmd.show);
      if (!!cmd.grid !== ui.grid) { ui.grid = !!cmd.grid; document.body.classList.toggle('grid', ui.grid); layoutAll(); if (!ui.show) render(); }
      link.report('alive');
    },
  });
  status(online);
  oeffnen(link.spiel);
  store.listeners.add(() => {
    if (JSON.stringify(store.state) === known) return;
    clearTimeout(timer);
    timer = setTimeout(() => { known = JSON.stringify(store.state); link.report('state'); }, 250);
  });
  let sizer;
  addEventListener('resize', () => { clearTimeout(sizer); sizer = setTimeout(() => link.report('state'), 400); });
}

// Das iPad hängt unbeaufsichtigt: Neue Versionen holt es sich selbst und läuft danach weiter.
// Neu geladen wird erst, wenn der Service Worker das neue Paket vollständig hat.
const sw = navigator.serviceWorker;
let registration = null, updated = false;
const hadWorker = !!sw?.controller;
sw?.addEventListener('controllerchange', () => { if (hadWorker) updated = true; });
if (!spielCode) sw?.register('sw.js', { updateViaCache: 'none' }).then((r) => { registration = r; }).catch(() => {});
// Eigene Adresse je Neustart, damit auch Kiosk-Apps ohne Service Worker nichts Altes aus dem Zwischenspeicher holen
const restart = () => location.replace('app.html?t=' + Date.now() + location.hash);
if (!spielCode) setInterval(async () => {
  const busy = spielt() || (!ui.show && Date.now() - lastTouch < 60000); // nie mitten in einer Runde neu laden
  if (updated && !busy) return restart();
  try {
    const { version } = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json();
    if (version === VERSION) return;
    if (registration?.active && registration.active !== sw.controller) updated = true;
    else if (registration) {
      await registration.update();
      if (!registration.installing && !registration.waiting && !busy && sessionStorage.getItem('tried') !== version) {
        sessionStorage.setItem('tried', version); restart();
      }
    } else if (!busy && sessionStorage.getItem('tried') !== version) { sessionStorage.setItem('tried', version); restart(); }
  } catch { /* offline: einfach weiterlaufen */ }
}, 20000);

top.appReady = true; // meldet der Hülle: Start geglückt
