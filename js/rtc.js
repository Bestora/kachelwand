// Direkte Leitung zwischen Handy und Wand (WebRTC). Die Relays vermitteln nur; klappt es nicht, laufen die Tasten weiter über sie.
export const neu = () => new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.nextcloud.com:443' }] });
/** Wartet, bis die eigenen Adressen bekannt sind, höchstens 1,5 s */
export const gesammelt = (pc) => new Promise((ok) => {
  const fertig = () => pc.iceGatheringState === 'complete' && ok();
  pc.addEventListener('icegatheringstatechange', fertig); fertig(); setTimeout(ok, 1500);
});
