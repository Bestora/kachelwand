// Kleiner MQTT-3.1.1-Client über WebSocket: nur QoS 0, mehr braucht die Fernsteuerung nicht.
const enc = new TextEncoder(), dec = new TextDecoder();
const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };

function packet(head, body) {
  const len = [];
  let n = body.length;
  do { const b = n % 128; n = Math.floor(n / 128); len.push(n ? b | 128 : b); } while (n);
  const out = new Uint8Array(1 + len.length + body.length);
  out[0] = head; out.set(len, 1); out.set(body, 1 + len.length);
  return out;
}

export function connect(url, topics, onMessage, onState) {
  let ws, buf = new Uint8Array(0), ready = false, heard = Date.now();

  const handle = (type, body) => {
    if (type === 2 && body[1] === 0) {
      topics.forEach((t, i) => ws.send(packet(0x82, [0, i + 1, ...str(t), 0])));
    } else if (type === 9 && !ready) { ready = true; onState(true); }
    else if (type === 3) {
      const n = body[0] * 256 + body[1];
      onMessage(dec.decode(body.subarray(2, 2 + n)), dec.decode(body.subarray(2 + n)));
    }
  };
  const read = (data) => {
    const all = new Uint8Array(buf.length + data.byteLength);
    all.set(buf); all.set(new Uint8Array(data), buf.length); buf = all;
    for (;;) {
      let len = 0, mul = 1, i = 1, b;
      do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
      if (buf.length < i + len) return;
      const type = buf[0] >> 4, body = buf.slice(i, i + len);
      buf = buf.slice(i + len);
      handle(type, body);
    }
  };
  const open = () => {
    buf = new Uint8Array(0); heard = Date.now();
    ws = new WebSocket(url, 'mqtt');
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str('c' + crypto.getRandomValues(new Uint32Array(2)).join(''))]));
    ws.onmessage = (e) => { heard = Date.now(); read(e.data); };
    ws.onclose = () => { if (ready) { ready = false; onState(false); } setTimeout(open, 3000 + Math.random() * 2000); };
  };
  open();
  setInterval(() => {
    if (ws.readyState !== 1) return;
    if (Date.now() - heard > 65000) ws.close(); else if (ready) ws.send(packet(0xc0, []));
  }, 25000);
  return {
    get ready() { return ready; },
    send(topic, text) { if (ready) ws.send(packet(0x30, new Uint8Array([...str(topic), ...enc.encode(text)]))); },
  };
}
