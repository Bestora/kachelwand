// Verbindung zwischen Wand (iPad) und Fernsteuerung über öffentliche Relays (MQTT, dazu Nostr auf Port 443).
// Beide leiten per ECDH denselben AES-Schlüssel ab. Relays sehen nur verschlüsselte Daten,
// und nur wer den privaten Teil aus dem Link hat, kann eine Wand steuern.
import { REMOTE_PUB, CHANNEL, RELAYS, NOSTR } from './config.js';
import { connect } from './mqtt.js';
import { connect as connectNostr } from './nostr.js';

const EC = { name: 'ECDH', namedCurve: 'P-256' };
const b64 = (buf) => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const jwk = (o) => ({ kty: 'EC', crv: 'P-256', ...o });
const importPub = (p) => crypto.subtle.importKey('jwk', jwk({ x: p.x, y: p.y }), EC, false, []);
const importPriv = (p) => crypto.subtle.importKey('jwk', jwk(p), EC, false, ['deriveKey']);
const shared = async (priv, pub) => crypto.subtle.deriveKey({ name: 'ECDH', public: await importPub(pub) }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export const wallId = (pub) => pub.x.replace(/[^a-z0-9]/gi, '').slice(0, 10).toLowerCase();

async function seal(key, to, msg) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify({ ...msg, to, ts: Date.now() })));
  return { iv: b64(iv), data: b64(data) };
}

const seen = new Set();
async function unseal(key, to, { iv, data }) {
  if (seen.has(iv)) return null; // kommt über mehrere Relays oder wurde wiederholt
  const msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(data))));
  if (seen.has(iv) || msg.to !== to || Math.abs(Date.now() - msg.ts) > 600000) return null;
  seen.add(iv);
  if (seen.size > 5000) seen.delete(seen.values().next().value);
  return msg;
}

function open(topics, onMessage, onState) {
  const receive = (t, text) => {
    let msg; try { msg = JSON.parse(text); } catch { return; }
    onMessage(t, msg).catch(() => {}); // Fremdes oder nicht entschlüsselbares ignorieren
  };
  const relays = [];
  const state = () => onState(relays.some((r) => r.ready));
  RELAYS.forEach((url) => relays.push(connect(url, topics, receive, state)));
  relays.push(connectNostr(NOSTR, topics, receive, state));
  return (topic, msg, kind) => relays.forEach((r) => r.send(topic, JSON.stringify(msg), kind));
}

/** Zugang für Mitspielende: eigener Schlüssel aus dem QR-Code, der nur Spieltasten senden kann, nie die Wand steuern. */
async function spielZugang(code) {
  const hash = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const id = Array.from((await hash('id ' + code)).slice(0, 8), (v) => v.toString(16).padStart(2, '0')).join('');
  return { rein: `${CHANNEL}/p/${id}`, raus: `${CHANNEL}/q/${id}`, key: await crypto.subtle.importKey('raw', await hash('key ' + code), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
export const neuerCode = () => b64(crypto.getRandomValues(new Uint8Array(12))).replaceAll('+', '-').replaceAll('/', '_');

/** Seite des Handys */
export async function spielLink(code, { onMessage, onState }) {
  const z = await spielZugang(code);
  const send = open([z.raus], async (topic, msg) => { const m = await unseal(z.key, 'handy', msg); if (m) onMessage(m); }, onState);
  return async (msg, kind) => send(z.rein, await seal(z.key, 'wand', msg), kind);
}

export async function wallLink({ onCommand, onState, describe, code, onSpiel }) {
  let me = JSON.parse(localStorage.getItem('kachelwand.key') || 'null');
  if (!me) {
    const pair = await crypto.subtle.generateKey(EC, true, ['deriveKey']);
    const { x, y, d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
    localStorage.setItem('kachelwand.key', JSON.stringify(me = { x, y, d }));
  }
  const pub = { x: me.x, y: me.y }, id = wallId(pub);
  const key = await shared(await importPriv(me), REMOTE_PUB);
  let last = 0;
  const z = await spielZugang(code);
  const report = async (kind) => send(`${CHANNEL}/w`, { pub, ...(await seal(key, 'remote', { kind, ...describe(kind === 'state') })) }, kind);
  const send = open([`${CHANNEL}/ping`, `${CHANNEL}/r/${id}`, z.rein], async (topic, msg) => {
    if (topic.endsWith('/ping')) {
      if (Date.now() - last > 1000) { last = Date.now(); await report('state'); }
      return;
    }
    if (topic === z.rein) { const m = await unseal(z.key, 'wand', msg); if (m) onSpiel(m); return; }
    const cmd = await unseal(key, 'wall', msg);
    if (cmd) onCommand(cmd);
  }, (on) => { onState(on); if (on) report('state'); });
  setInterval(() => report('alive'), 15000);
  return { id, report, spiel: async (msg, kind) => send(z.raus, await seal(z.key, 'handy', msg), kind) };
}

export async function remoteLink(secret, { onWall, onState }) {
  const priv = await importPriv({ ...REMOTE_PUB, d: secret });
  const keys = new Map();
  const send = open([`${CHANNEL}/w`], async (topic, msg) => {
    const id = wallId(msg.pub);
    let k = keys.get(id);
    if (!k) keys.set(id, k = { x: msg.pub.x, key: await shared(priv, msg.pub) });
    if (k.x !== msg.pub.x) return;
    const info = await unseal(k.key, 'remote', msg);
    if (info) onWall(id, info);
  }, (on) => { onState(on); if (on) ping(); });
  const ping = () => send(`${CHANNEL}/ping`, {});
  return { ping, command: async (id, msg) => keys.has(id) && send(`${CHANNEL}/r/${id}`, await seal(keys.get(id).key, 'wall', msg)) };
}
