# Aschenkrone · Kartenspiel

Spielbare Browser-Vollversion eines Einzelspieler-Kartenspiels (Designstand 1.1.2027). Läuft offline direkt per Doppelklick auf `index.html` (`file://`) sowie live auf GitHub Pages:

**Live spielen:** https://nirow89-pixel.github.io/aschenkrone-kartenspiel/

## Umfang

- **94 sammelbare Karten** (+ Spielsteine/Boss-Wächter) über **7 spielbare Hauptfraktionen** (Haus Vael, Dorfrat, Nebelbund, Gasse · Rote Tür, Stille Glocke, Nekromanten, Söldner) + Neutral und Ausrüstung.
- **Vollständige Mechaniken** (siehe [`MECHANIKEN.md`](MECHANIKEN.md)): Leben / Wille / Korruption, Ortswirkungen (keine Ortskarten), Ausrüstung mit Ausrüsten/Umrüsten/Abfallen, Verfall 0–4 mit dynamischem Bildwechsel, Seelenbann I & II, alle 8 Basis-Schlüsselwörter + Bannfest/Unantastbar/Verführung/Betörung/Wankelmut.
- **Gebiet I (Unterorten & Umland):** 8 Kämpfe (alle 7 Hauptfraktionen + Rußwolf-Rudel inkl. Boss Morhild Aschgebein), 2 Händler (Maeras Schenke, Brannas Schmiede), 2 Ereignisse — ausgelegt auf ca. 30–45 Minuten pro Lauf. Gebiete II–IV (Düsterwald, Kreuzung (Berum), Aschenstadt) sind als Ausblick in der Gebietsleiste sichtbar.
- **Komfort:** Startmenü (4 Start-Herkünfte, Fortsetzen inkl. **Speichern/Laden mitten im Kampf**, Kartensammlung, Regeln & Mechaniken, Einstellungen, Credits), Deck-Editor zwischen Kämpfen (Entfernen, Kostenkurve), Aufwerten nur beim Schmied, lesbares Kampf-HUD mit Phasenleiste und Schlüsselwort-Tooltips.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Einstieg, ohne Build-Schritt oder externe Abhängigkeiten |
| `style.css` | Stil „Asche und Schiefer“ mit Kartenrahmen, Ornamenten und Kampf-HUD |
| `js/data.js` | 94 Pool-Karten, 7 Fraktionen, 5 Kampfplätze mit Ortswirkungen, 8 Gegner, 4 Herkünfte |
| `js/engine.js` | DOM-freie Kampf-Engine (läuft im Browser und in Node) |
| `js/game.js` | Pfad-, Händler-, Deckbau- und Meta-Logik |
| `js/ui.js` | Oberfläche, Startmenü, Hauptkarte, Deck-Editor, Mid-Combat-Speicherung |
| `MECHANIKEN.md` | Vollständige Übersicht aller Fraktions- und Basismechaniken |
| `img/` | Kompakte WebP-Illustrationen (wiederverwendete Aschenkrone-Assets + 6 neue Kreatur-Artworks) |

## Tests (Node & Playwright)

```bash
node tests/rules.js     # Regel- & Mechaniktests + 500 Zufallskämpfe
node tests/sim.js 200   # Balance-Simulation über alle 4 Start-Herkünfte
node tests/e2e.js       # Browser-End-to-End-Test (0 Konsolenfehler)
```
