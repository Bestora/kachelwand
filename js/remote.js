// Fernsteuerung: dieselbe Oberfläche, aber der Stand kommt vom iPad und Änderungen gehen dorthin.
import { store, adopt } from './store.js';
import { ui, layoutAll } from './stage.js';
import { render } from './panel.js';
import { remoteLink } from './link.js';
import { mitspieler } from './leitung.js';

const PIN = 'kachelwand.wall';

export async function startRemote(secret, toast) {
  store.remote = true;
  store.undo = [];
  document.body.classList.add('remote', 'waiting');
  const r = ui.remote = { status: 'Suche die Wand …', walls: {}, active: null, size: null, show: false, ok: false };
  let known = '', editedAt = 0, sentAt = 0, timer = null, link = null, relay = false, want = null;
  let pinned = localStorage.getItem(PIN);

  const paint = () => { const el = document.getElementById('linkState'); if (el) { el.textContent = r.status; el.className = r.ok ? 'ok' : ''; } };
  const status = () => {
    const w = r.walls[r.active];
    r.ok = relay && !!w && Date.now() - w.at < 40000 && !w.stuck;
    r.status = !relay ? 'Verbinde … Wenn das so bleibt, sperrt dein Netz die Verbindung. Probier mobile Daten oder schalte VPN und Blocker aus.'
      : !w ? (Object.keys(r.walls).length ? 'Welche Wand willst du steuern?' : 'Suche die Wand … Die Seite muss auf dem iPad offen sein.')
      : Date.now() - w.at > 40000 ? `${w.device} antwortet nicht mehr. Ist die Seite dort noch offen?`
      : w.stuck ? 'YouTube spielt am iPad gerade nicht. Oft hilft ein anderes Netz oder ein eigenes Video.'
      : sentAt > w.applied + 1500 && Date.now() - sentAt > 2500 ? 'Wird übertragen …' : `Verbunden mit ${w.device}`;
    paint();
  };

  const take = (w) => {
    r.size = w.size; r.show = w.show; mitspieler.link = w.spiel || '';
    known = JSON.stringify(w.state);
    adopt(structuredClone(w.state));
  };
  r.choose = (id) => {
    r.active = id; pinned = id;
    localStorage.setItem(PIN, id);
    document.body.classList.remove('waiting');
    store.undo = [];
    take(r.walls[id]); status(); render();
  };

  const push = () => {
    timer = null;
    if (!r.active) return;
    known = JSON.stringify(store.state);
    sentAt = Date.now();
    link.command(r.active, { kind: 'state', state: store.state, show: r.show, grid: ui.grid });
  };
  const queue = () => { editedAt = Date.now(); timer ??= setTimeout(push, 90); };

  r.sync = queue;
  // Weiterblättern macht die Wand selbst, denn nur sie weiß, welches Motiv gerade läuft. Der neue Stand kommt zurück.
  ui.springen = (id, was) => link.command(r.active, { kind: 'springen', id, was });

  store.listeners.add(() => { if (r.active && JSON.stringify(store.state) !== known) queue(); });
  ui.start = () => { r.show = !r.show; want = { show: r.show, at: Date.now() }; queue(); render(); };
  ui.onError = (item) => { if (!item.src.startsWith('idb:')) toast(`„${item.name}“ lädt hier nicht. Prüfe den Link.`); };

  try {
    link = await remoteLink(secret, {
      onState: (on) => { relay = on; status(); },
      onWall: (id, info) => {
        const old = r.walls[id];
        const w = r.walls[id] = { ...old, ...info, at: Date.now(), label: `${info.device} ${info.size.join('×')} (${id.slice(0, 4)})` };
        const idle = Date.now() - editedAt > 1500;
        if (r.active === id) {
          if (idle && info.kind === 'state') take(w);
          else if (idle && r.show !== info.show && !(want && Date.now() - want.at < 4000)) { r.show = info.show; render(); }
        } else if (!old) render();
        if (!r.active && w.state && id === pinned) r.choose(id);
        status();
      },
    });
  } catch { r.status = 'Dieser Link ist ungültig. Öffne den vollständigen Fernsteuerungs-Link.'; paint(); return; }

  // Genau eine Wand oder genau ein iPad: direkt verbinden. Sonst entscheidet die Person.
  setInterval(() => {
    for (const [id, w] of Object.entries(r.walls)) if (id !== r.active && Date.now() - w.at > 40000) { delete r.walls[id]; render(); }
    const ids = Object.keys(r.walls).filter((id) => r.walls[id].state);
    const pads = ids.filter((id) => r.walls[id].device === 'iPad');
    if (!r.active) { if (ids.length === 1 || pads.length === 1) r.choose(pads[0] || ids[0]); else link.ping(); }
    status();
  }, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) link.ping(); });
  layoutAll(); render();
}
