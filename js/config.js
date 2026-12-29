// Öffentlicher Teil des Fernsteuerungs-Schlüssels. Der private Teil steht nur im Fernsteuerungs-Link.
export const REMOTE_PUB = { x: 'cmfSb5CAbhlu9IrogtK7fREhmE8WR3HKwUzmPc7dKt4', y: 'wqW4i9KOBLmndFPSF3p8DonmbGi4EYKEN-OyxQnP-74' };
export const CHANNEL = '3b368fd1cac608eb9850a632';
export const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
// Port 443, kommt auch durch Netze, die alles außer Webseiten sperren
export const NOSTR = ['wss://relay.primal.net', 'wss://nos.lol', 'wss://relay.snort.social'];
