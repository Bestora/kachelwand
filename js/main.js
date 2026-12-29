import { store, dropUnusedFiles } from './store.js';
import { ui, layoutAll, tick, initGestures } from './stage.js';
import { render, initPanel, toast } from './panel.js';
import { VERSION } from './version.js';

const body = document.body;
const SHOW = 'kachelwand.show';
const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
let lock = null, lastTouch = Date.now();

async function stayAwake() {
  try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch { /* dann gilt die iPad-Einstellung */ }
}

function setShow(on) {
  ui.show = on;
  body.classList.toggle('show', on);
  localStorage.setItem(SHOW, on ? '1' : '');
  if (on) { ui.grid = false; stayAwake(); toast('Doppelt tippen zum Bearbeiten', 2500); }
  layoutAll(); render();
}

ui.start = () => {
  setShow(true);
  const el = document.documentElement;
  if (!standalone && !document.fullscreenElement) {
    try { (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {}); } catch { /* ohne Vollbild weiter */ }
  }
};
ui.onError = (item) => { if (!ui.show) toast(`„${item.name}“ lädt nicht. Prüfe den Link oder das Netz.`); };

let lastTap = 0;
document.getElementById('showLayer').addEventListener('pointerup', () => {
  const now = Date.now();
  if (now - lastTap < 400) setShow(false);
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

store.listeners.add((what) => { layoutAll(); if (what === 'all') render(); });
initGestures();
initPanel();
layoutAll();
render();
requestAnimationFrame(tick);
if (localStorage.getItem(SHOW)) setShow(true);
dropUnusedFiles().catch(() => {});
navigator.storage?.persist?.().catch(() => {});

// Das iPad hängt unbeaufsichtigt: Neue Versionen holt es sich selbst und läuft danach weiter.
navigator.serviceWorker?.register('sw.js').catch(() => {});
setInterval(async () => {
  try {
    const { version } = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json();
    const busy = !ui.show && Date.now() - lastTouch < 60000;
    if (version === VERSION || busy || sessionStorage.getItem('tried') === version + '@' + Math.floor(Date.now() / 600000)) return;
    sessionStorage.setItem('tried', version + '@' + Math.floor(Date.now() / 600000));
    location.reload();
  } catch { /* offline: einfach weiterlaufen */ }
}, 30000);
