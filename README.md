# Kachelwand

Projection Mapping im Browser, gebaut für ein iPad am Beamer: https://bestora.github.io/kachelwand/

Flächen über vier Ecken auf die Wand ziehen, optional als Kachelraster mit Fugen, und mit Bildern, GIFs, Videos, YouTube, Webseiten, Laufschrift oder Mustern füllen.

- Statische Seite ohne Server. Alles bleibt lokal auf dem Gerät.
- Nach dem ersten Laden startet sie auch offline. Bilder und Videos vom iPad sowie Muster brauchen kein Netz.
- Offene Geräte laden neue Versionen selbst. Nach jeder Änderung in `js/` oder `css/` vor dem Commit `npm run build` ausführen: Das packt `app.js` und zählt die Version hoch.

Tests: `npm test`. Lokal starten: `python3 -m http.server`.

## Fernsteuerung

`…/kachelwand/#fern=<privater Schlüssel>` öffnet dieselbe Oberfläche als Fernsteuerung. Die Übertragung läuft über öffentliche MQTT- und Nostr-Relays (`js/config.js`), Ende-zu-Ende verschlüsselt (ECDH + AES-GCM). Im Repo steht nur der öffentliche Schlüssel. Der private gehört nicht hierher.

## Motive und Grafiken

**Mitspielen:** Die Flatter-Möwe lässt sich mit einem Gamepad spielen, das mit dem Gerät am Beamer gekoppelt ist (jede Knopftaste flattert, Select/Teilen beendet). Mit Tastatur: Leertaste und Escape. Spielt niemand, läuft der vorberechnete Film (`js/pad.js`, `js/visuals/spiel_flatter.js`).

Eigene Motive liegen in `js/visuals/`. Der Leuchtturm ist Kalkgrund in der Flensburger Förde, das Vorbild der Rakete im Vereinslogo. Die 40C3-Motive folgen dem [offiziellen Styleguide](https://events.ccc.de/congress/2026/infos/styleguide/) (CC0). Die Grafiken in `assets/ctfl/` und der Schriftzug stammen vom Chaostreff Flensburg / CCC Flensburg e. V.: [website](https://github.com/chaostreff-flensburg/website) und [digital-signage](https://github.com/chaostreff-flensburg/digital-signage) (MIT). Im Schriftzug ist das „e“ zur besseren Lesbarkeit weiter geöffnet als im Original. Die Rakede und das Hacks-on-the-Beach-Logo stammen von [hotb.c3fl.de](https://hotb.c3fl.de/de/). Das Schwammhirn kommt aus [badge-schwammintelligenz](https://github.com/chaostreff-flensburg/badge-schwammintelligenz). `js/vendor/secp256k1.js` ist [noble-secp256k1](https://github.com/paulmillr/noble-secp256k1) (MIT).
