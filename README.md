# Aschenkrone · Kartenspiel (Testversion)

Schlanke, spielbare Browser-Testversion eines Einzelspieler-Kartenspiels im Stil von Aschenkrone. Sie ist nicht Teil des Hauptspiels. Alle Inhalte sind Vorschläge, nichts davon ist Kanon.

## Starten

`index.html` doppelklicken. Das Spiel läuft offline direkt im Browser über `file://`, ohne Server, Build-Schritt oder Installation. Der Spielstand liegt im `localStorage` des Browsers.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Einstieg, lädt Stil und Skripte |
| `style.css` | Stil „Asche und Schiefer“: Kartenränder, Fenster, Hauptkarte, Händler |
| `js/data.js` | Karten, Herkünfte, Gegner, Ereignis, Texte |
| `js/engine.js` | Kampfregeln, ohne DOM (läuft auch in Node) |
| `js/game.js` | Pfad, Händler, Belohnung, Mitnahmen, ohne DOM |
| `js/ui.js` | Oberfläche und Ablauf |
| `img/` | verkleinerte WebP-Bilder aus den Aschenkrone-Assets |
| `LIESMICH.md` | Kurzfassung für Spielerinnen und Spieler |

Reine HTML/CSS/JS-Umsetzung ohne Module und ohne `fetch`, damit `file://` funktioniert. Es gibt keine externen Schriften oder Netzabrufe.

## Ablauf eines Pfades

1. Herkunft wählen: Nebelwanderer oder Ascheadel, mit Namen.
2. **Hauptkarte** mit Gebietsleiste. Gebiet I „Unterorten“ ist spielbar. Die Gebiete II Aschenstadt, III Düsterwald und IV Berum sind als gesperrter Ausblick sichtbar.
3. Auf der Hauptkarte Marker wählen: **Ereignis** „Der Wolf am Pfad“, **Händler** Maeras Schenke, **Quests/Kämpfe** Räuber und Rußwolf, **Endkampf** gegen Harn oder Tamsin.
4. Nach jedem Sieg eine Karte zur Wahl. Am **Pfadende** genau eine Mitnahme, die für weitere Pfade bleibt.

## Steuerung

- Marker auf der Hauptkarte: darüberfahren zeigt die Vorschau, anklicken wählt, der Knopf im Detailfenster startet.
- Handkarte antippen wählt sie aus, nochmal antippen spielt sie. Bei Zielen danach das Ziel antippen.
- Eigene Person antippen merkt sie zum Angriff vor, dann „Angreifen“. „Zug beenden“ übergibt an den Gegner.
- Greift der Gegner an: eigenen Blocker antippen, dann den Angreifer, dann bestätigen. `Esc` hebt die Auswahl auf.

## Tests (optional, nicht zum Spielen nötig)

Der Ordner `tests/` gehört nicht zum Spiel. Die Skripte brauchen Node und `playwright-core` mit einem installierten Chrome:

```
node tests/rules.js          # Regeltests und Zufallskämpfe
node tests/sim.js 500        # Balance-Läufe
node tests/e2e.js nebelwanderer 1,2,3   # ganzer Pfad im Browser
node tests/e2e-ui.js         # Klicktest
```

## Stand

Testversion. Nur ein Pfad, keine Fluchkarten, kein Ton. Ein laufender Kampf wird nicht gespeichert.
