# Kachelwand

Projection Mapping im Browser, gebaut für ein iPad am Beamer: https://bestora.github.io/kachelwand/

Flächen über vier Ecken auf die Wand ziehen, optional als Kachelraster mit Fugen, und mit Bildern, GIFs, Videos, YouTube, Webseiten, Laufschrift oder Mustern füllen.

- Statische Seite ohne Build und ohne Server. Alles bleibt lokal auf dem Gerät.
- Nach dem ersten Laden startet sie auch offline. Bilder und Videos vom iPad sowie Muster brauchen kein Netz.
- Offene Geräte laden neue Versionen selbst: `js/version.js` und `version.json` gemeinsam hochzählen.

Tests: `npm test`. Lokal starten: `python3 -m http.server`.

## Fernsteuerung

`…/kachelwand/#fern=<privater Schlüssel>` öffnet dieselbe Oberfläche als Fernsteuerung. Die Übertragung läuft über öffentliche MQTT-Relays (`js/config.js`), Ende-zu-Ende verschlüsselt (ECDH + AES-GCM). Im Repo steht nur der öffentliche Schlüssel. Der private gehört nicht hierher.
