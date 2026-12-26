# Aschenkrone · Kartenspiel (Testversion)

Schlanke, spielbare Testversion eines Einzelspieler-Kartenspiels. Nicht Teil des Hauptspiels, alles Vorschlag, nichts davon ist Kanon.

**Starten:** `index.html` doppelklicken. Das Spiel läuft offline im Browser, ohne Server und ohne Installation. Der Spielstand liegt im localStorage des Browsers.

## Ablauf eines Pfades
Herkunft wählen (Nebelwanderer oder Ascheadel). Danach kommt die **Hauptkarte**. Oben liegt die Gebietsleiste: Unterorten ist spielbar, Aschenstadt, Düsterwald und Berum sind gesperrte Ausblicke. Auf der Karte wählt ihr Marker: das **Ereignis** mit drei Entscheidungen (es bestimmt, wer am Ende fragt), **Maeras Schenke** (kaufen, verkaufen, aufwerten), zwei **Kämpfe** (Räuber, Rußwolf) und den **Endkampf**. Darüberfahren zeigt die Vorschau, der Knopf im Detailfenster startet. Am **Pfadende** nehmt ihr eine Sache mit (eine Karte, +6 Startgold oder +2 Wille). Sie bleibt für alle weiteren Pfade.

## Regeln in Kürze
- Ziel: Bringt den Willen des Gegners auf 0. Euer Wille: 20. Kein Autokampf, keine Zeitgrenze.
- **Asche** steigt jede Runde um 1 (bis 8). Karten kosten Asche.
- Eine **dritte Fraktion** im Stapel kostet **+1 Asche**. Stehend sind die zwei häufigsten Fraktionen, Neutral zählt nicht.
- Kartenarten: Person (max. 6), Ort (max. 2), Fund (an eine eigene Person), Zeichen, Gerücht.
- Frisch gespielte Personen greifen nicht an, blocken aber. Wer angreift, ist erschöpft. Beim Angriff des Gegners wählt ihr die Blocker selbst.
- Stichworte: Zoll, Wort, Preis, Schuld, Stille, Schleier (siehe „Regeln“ im Spiel).

## Bedienung
- Handkarte **antippen = auswählen, nochmal = spielen** (oder „Karte spielen“). Bei Funden und gezielten Zeichen danach das Ziel antippen.
- Eigene Person antippen = zum Angriff vormerken, dann „Angreifen“. „Zug beenden“ übergibt an den Gegner. Oben im Kampf steht seine **Absicht**.
- Greift der Gegner an: erst eigenen Blocker, dann den Angreifer antippen, dann bestätigen. `Esc` hebt die Auswahl auf.
- Karten berühren zeigt sie rechts groß.

## Bekannte Lücken
Nur ein Pfad und ein spielbares Gebiet, keine Fluchkarten, kein Ton. Ein Kampf wird nicht gespeichert: Neuladen mitten im Kampf startet ihn neu.
