// Zweiter Weg über Nostr-Relays auf Port 443, falls ein Netz die MQTT-Ports sperrt.
// Kurzlebige Events (Kind 2xxxx) werden nur durchgereicht und nicht gespeichert.
import { schnorr } from './vendor/secp256k1.js';

const KIND = 23242;
const hex = (b) => Array.from(b, (v) => v.toString(16).padStart(2, '0')).join('');
const secret = crypto.getRandomValues(new Uint8Array(32)); // Wegwerf-Kennung je Sitzung
const pubkey = hex(schnorr.getPublicKey(secret));

async function event(topic, content) {
  const e = { pubkey, created_at: Math.floor(Date.now() / 1000), kind: KIND, tags: [['t', topic]], content };
  const id = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]))));
  return JSON.stringify(['EVENT', { ...e, id: hex(id), sig: hex(await schnorr.signAsync(id, secret)) }]);
}

/** Verbindet mehrere Relays gemeinsam: einmal signieren, überall senden. */
export function connect(urls, topics, onMessage, onState) {
  const socks = new Map(), queue = new Map();
  let timer = null, up = false;
  const open = () => [...socks.values()].filter((s) => s.readyState === 1);
  const check = () => { const now = open().length > 0; if (now !== up) { up = now; onState(up); } };

  const dial = (url) => {
    const ws = new WebSocket(url);
    socks.set(url, ws);
    ws.onopen = () => {
      ws.send(JSON.stringify(['REQ', 'k', { kinds: [KIND], '#t': topics, since: Math.floor(Date.now() / 1000) - 120 }]));
      setTimeout(check, 250); // Abo erst wirksam werden lassen
    };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m[0] !== 'EVENT' || m[2]?.kind !== KIND) return;
      const topic = m[2].tags?.find((t) => t[0] === 't')?.[1];
      if (topics.includes(topic)) onMessage(topic, m[2].content);
    };
    ws.onclose = () => { check(); setTimeout(dial, 5000 + Math.random() * 5000, url); };
  };
  urls.forEach(dial);
  // Ein stilles Relay merkt man sonst nicht: Abo regelmäßig erneuern hält die Verbindung wach.
  setInterval(() => open().forEach((ws) => ws.send(JSON.stringify(['REQ', 'k', { kinds: [KIND], '#t': topics, since: Math.floor(Date.now() / 1000) - 5 }]))), 40000);

  // Öffentliche Relays drosseln: höchstens rund 3 Nachrichten je Sekunde, je Art zählt nur die neueste.
  const flush = async () => {
    const [slot, [topic, text]] = queue.entries().next().value;
    queue.delete(slot);
    timer = setTimeout(() => { timer = null; if (queue.size) flush(); }, 330);
    const msg = await event(topic, text);
    open().forEach((ws) => ws.send(msg));
  };
  return {
    get ready() { return up; },
    send(topic, text, kind = '') { if (!up) return; queue.set(topic + kind, [topic, text]); if (!timer) flush(); },
  };
}
