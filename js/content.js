import { blobUrl, store } from './store.js';
import { youtube } from './youtube.js';

const YT = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/;

/** Erkennt den Typ an der URL. type 'probe' heißt: erst ausprobieren. */
export function parseUrl(raw) {
  let text = raw.trim();
  if (!text) return null;
  if (!/^[a-z]+:/i.test(text)) text = 'https://' + text;
  let url;
  try { url = new URL(text); } catch { return null; }
  if (url.protocol === 'http:') url.protocol = 'https:'; // http wird auf https-Seiten blockiert
  if (url.protocol !== 'https:' || !url.hostname.includes('.')) return null;

  const yt = url.href.match(YT);
  if (yt) return { type: 'youtube', src: yt[1], name: 'YouTube ' + yt[1], tall: /\/shorts\//.test(url.pathname) };

  const giphy = url.href.match(/giphy\.com\/(?:gifs|stickers|embed)\/(?:[\w-]*-)?(\w+)/);
  if (giphy) return { type: 'image', src: `https://media.giphy.com/media/${giphy[1]}/giphy.gif`, name: 'Giphy ' + giphy[1] };

  let last = url.pathname.split('/').filter(Boolean).pop() || url.hostname;
  try { last = decodeURIComponent(last); } catch { /* kaputte Kodierung: roh anzeigen */ }
  const base = { src: url.href, name: last };
  if (/\.(gif|png|jpe?g|webp|avif|svg|apng|bmp|heic)$/i.test(url.pathname)) return { type: 'image', ...base };
  if (/\.(mp4|m4v|mov|webm)$/i.test(url.pathname)) return { type: 'video', ...base };
  return { type: 'probe', ...base };
}

const settles = (setup, ms = 7000) => new Promise((resolve) => {
  setTimeout(() => resolve(false), ms);
  setup(() => resolve(true), () => resolve(false));
});

/** URLs ohne Endung: als Bild, dann als Video versuchen, sonst als Webseite einbetten. */
export async function resolveUrl(raw) {
  const item = parseUrl(raw);
  if (!item || item.type !== 'probe') return item;
  if (await settles((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = item.src; })) return { ...item, type: 'image' };
  if (await settles((ok, no) => {
    const v = document.createElement('video');
    v.muted = true; v.preload = 'metadata'; v.onloadedmetadata = ok; v.onerror = no; v.src = item.src;
  }, 4000)) return { ...item, type: 'video' };
  return { ...item, type: 'web' };
}

/** Erzeugt das DOM-Element zu einem Inhalt. onSize meldet, sobald die echte Größe bekannt ist. */
export function createLayer(item, onSize, onError) {
  const layer = { itemId: item.id, type: item.type, natural: null, node: null };
  const setSrc = async (el) => {
    const src = item.src.startsWith('idb:') ? await blobUrl(item.src) : item.src;
    if (src) el.src = src; else onError();
  };
  if (item.type === 'image') {
    const img = layer.node = new Image();
    img.draggable = false; img.alt = '';
    img.onload = () => { layer.natural = [img.naturalWidth || 400, img.naturalHeight || 400]; onSize(); };
    img.onerror = onError;
    setSrc(img);
  } else if (item.type === 'video') {
    const v = layer.node = document.createElement('video');
    v.muted = v.loop = v.autoplay = v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.onloadedmetadata = () => { layer.natural = [v.videoWidth || 16, v.videoHeight || 9]; onSize(); v.play().catch(() => {}); };
    v.onerror = onError;
    setSrc(v);
  } else if (item.type === 'youtube' && store.remote) {
    // Die Fernsteuerung zeigt nur das Standbild, damit das Netz dem iPad gehört
    layer.node = new Image(); layer.node.alt = ''; layer.natural = [320, 180];
    layer.node.src = `https://i.ytimg.com/vi/${item.src}/mqdefault.jpg`;
  } else if (item.type === 'youtube') {
    layer.natural = [960, 540]; layer.node = youtube(item.src, onError);
  } else if (item.type === 'web') {
    const f = layer.node = document.createElement('iframe');
    f.sandbox = 'allow-scripts allow-same-origin';
    f.src = item.src;
  } else {
    layer.node = document.createElement('canvas');
  }
  layer.node.classList.add('media');
  return layer;
}

/** Größe und Ausschnitt eines Inhalts in seiner Kachel (bw×bh). */
export function fitLayer(layer, item, bw, bh) {
  const st = layer.node.style;
  const quarter = (item.turn || 0) % 2 === 1;
  const [fw, fh] = quarter ? [bh, bw] : [bw, bh];
  const web = layer.type === 'web';
  // YouTube wählt die Bitrate nach Fenstergröße: kleine Flächen brauchen kein großes Video
  const framed = layer.node.tagName === 'IFRAME' || layer.node.classList.contains('player');
  if (layer.type === 'youtube' && framed) layer.natural = (Math.max(bw, bh) * item.zoom > 620 ? [960, 540] : [640, 360]).sort((p, q) => (item.tall ? p - q : q - p));
  const [nw, nh] = web ? [1280, (1280 * fh) / fw] : layer.natural || [fw, fh];
  let sx = fw / nw, sy = fh / nh;
  if (item.fit === 'cover') sx = sy = Math.max(sx, sy);
  else if (item.fit === 'contain') sx = sy = Math.min(sx, sy);

  let ex = 1, ey = 1;
  if (framed) { st.width = nw + 'px'; st.height = nh + 'px'; ex = sx; ey = sy; }
  else { st.width = nw * sx + 'px'; st.height = nh * sy + 'px'; }

  if (layer.node.tagName === 'CANVAS') {
    const k = Math.min(1, 1100 / Math.max(fw, fh));
    const cw = Math.max(8, Math.round(fw * k)), ch = Math.max(8, Math.round(fh * k));
    if (layer.node.width !== cw || layer.node.height !== ch) { layer.node.width = cw; layer.node.height = ch; }
  }
  st.transform = `translate(-50%,-50%) translate(${item.x * bw}px,${item.y * bh}px) rotate(${(item.turn || 0) * 90}deg) scale(${ex * item.zoom},${ey * item.zoom})`;
}
