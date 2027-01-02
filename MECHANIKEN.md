# Mechaniken & Regelwerk — Aschenkrone Kartenspiel

Stand: 1. Januar 2027 (umgesetzt in der spielbaren Vollversion).

## 1. Grundwerte im Kampf

| Wert | Start | Bereich | Bedeutung |
|---|---|---|---|
| **Leben** | beide Seiten 25 | ≥ 0 (keine Obergrenze) | Einzige Standardsiegbedingung: Wer das Leben des Gegners auf 0 bringt, gewinnt. Heilung und Lebensgewinn können über 25 steigen. Schwierigkeit entsteht durch Decks und Sonderregeln, nicht durch Lebenspunkte. |
| **Wille** | 3 (Tempelwächter 4) | 0–5 | Geistiger Widerstand gegen Verführung, Betörung, Wankelmut (Stärke 3) und Seelenbann (Stärke 4). Steigt zu Beginn des eigenen Zuges um +1. **Preis** senkt den eigenen Willen (kein Leben). |
| **Korruption** | 0 | 0–6 | Verderbniszähler einer Seite. Ab **3** erhält jedes eigene Wesen +1 extra Verfall (max. 2/Zug). Bei **6** verliert die Seite zu Zugbeginn 2 Leben und sinkt auf 4. |
| **Asche** | 0 → +1/Zug | 0–8 | Bezahlressource. Eure zwei häufigsten Fraktionen im Stapel stehen frei; Karten einer dritten Fraktion kosten +1 Asche (Neutral zählt nicht). |

**Seltene Zusatzsiegbedingungen:** Nur auf besonderen Kämpfen (im Gebiet I bei Boss **Morhild Aschgebein**: fällt ihr 2/7-Bannfest-Grabwächter ODER sinkt ihr Leben auf 0, gewinnt ihr sofort).

## 2. Die 7 spielbaren Hauptfraktionen & ihre Eigenmechaniken

| Fraktion | Element | Eigenmechanik | Spielweise |
|---|---|---|---|
| **Haus Vael** (`krone`) | Feuer | **Zoll & Geleit** | Verlangsamt den Gegner (+1 Asche auf erste Karte), stärkt angreifende Kameraden (+1/+0), verbrennt Verfallene ab Stufe 3 endgültig. |
| **Dorfrat** (`rat`) | Erde | **Wort & Rückhalt** | Belohnt Überleben bis zum nächsten Zug (`Wort`) und gegenseitigen Schutz (`Rückhalt`: +0/+1 mit Nachbar). |
| **Nebelbund** (`nebel`) | Eis/Wasser | **Preis, Schleier & Frost** | Starke Effekte gegen eigenen Willen (`Preis`), unblockbare Wesen (`Schleier`) und Einfrieren (`Frost`). |
| **Gasse · Rote Tür** (`gasse`) | Schatten | **Schuld & Verführung** | Druck über Zeit (`Schuld`), Handstörung (`Griff`) sowie geistige Wirkungen (`Verführung`, `Betörung`, `Wankelmut`). |
| **Stille Glocke** (`tempel`) | Licht | **Stille & Reinigung** | Verhindert gegnerische Zeichen (`Stille`), heilt Leben, senkt Verfall (Stufe 1–3) und Korruption (`Reinigung`), verbannt Untote (`Läuterung`). |
| **Nekromanten** (`nekro`) | Verderbnis | **Verfall (0–4) & Seelenbann** | Soldaten-Verfall mit Bildwechsel je Stufe, `Grabsold` (automatischer Verfall bei ≥10 Nekro-Karten), Kontrollwechsel ab Stufe 3, `Seelenbann` I & II, `Wiederkehr` und `Siechtum`. |
| **Söldner** (`soeldner`) | Stahl | **Sold & Ausrüstung** | Einmal pro Zug 1 Asche als `Sold` für +2/+0 bis Zugende; starkes Zusammenspiel mit Ausrüstung, `Aufbruch` und `Durchbruch`. |

*(Spätere Ausbau-Fraktionen wie Fahrende/Luft, Gilde/Zahlhaus und Gütige Hände/Blut sind für die Gebiete II–IV vorgesehen.)*

## 3. Neutrale Mechaniken (für alle nutzbar)

- **8 Basis-Schlüsselwörter:** `Vorgriff` (Erstschlag), `Schweben` (nur von Schweben/Fernsicht blockbar), `Wacht` (beim Angreifen nicht erschöpft), `Durchbruch` (Überschussschaden auf Leben), `Zehrung` (Lebensraub), `Aufbruch` (sofort angreifen), `Wiederkehr` (kehrt 1× erschöpft mit 1 Stand zurück), `Rudel` (+1/+0 je anderem Rudel-Tier).
- **Schutz & Kampfzusätze:** `Fernsicht` (blockt aus der Vorderreihe Schweben; erlaubt Angriffe aus der Hinterreihe), `Fernkampf` (erlaubt Angriffe aus der Hinterreihe), `Bannfest` (nicht anzuzielen), `Unantastbar` (fällt nicht durch Schaden), `Letztes Wort` (Tod-Auslöser).
- **Ausrüstung (`ausruestung`):** Wird als freie Karte am unteren Rand des eigenen Felds ausgelegt (beim Gegner am oberen Rand; Klick öffnet die Großansicht) und gegen `Ausrüsten X` an ein eigenes Wesen angelegt oder für dieselben Kosten umgerüstet (`Umrüsten`). Fällt der Träger, fällt die Ausrüstung ab und bleibt frei liegen.
- **Ortswirkungen:** Es gibt keine Ortskarten mehr. Jeder Kampfplatz hat 2–4 Varianten, die immer für beide Seiten gelten — darunter bezahlte, einmal pro Zug auslösbare Ortswirkungen im Kampf-HUD.

## 3a. Kartentypen & Zeitregeln (MTG-artig)

- **Wesen** (Kartentyp, intern `person`): nur im eigenen Zug in einer **Hauptphase** spielbar.
- **Große Zauber:** *Zeichen*, *Bann* und *Ausrüstung* (inkl. Anlegen/Umrüsten) — nur im eigenen Zug in einer Hauptphase.
- **Schnelle Zauber:** *Gerüchte* — jederzeit spielbar, auch im gegnerischen Zug.
- **Phasen werden manuell beendet:** Hauptphase → „Phase beenden › Angriff“ → Angriffsphase (Angreifer wählen, „Angriff bestätigen“ oder ohne Angriff weiter) → zweite Hauptphase → „Zug beenden“. Es gibt keinen automatischen Wechsel aus einer Phase, in der ihr noch handeln könnt.
- **Reaktionsfenster im Gegnerzug:** Nach jeder vom Gegner gespielten Karte, nach der Angreifer-Erklärung und nach dem Blocken vor dem Kampfschaden hält das Spiel mit „Reagieren? / Weiter“ an — aber nur, wenn ihr einen spielbaren schnellen Zauber auf der Hand habt; sonst läuft es ohne Pause weiter.
- Die Gegner-KI folgt denselben Zeitregeln.
- Jede Zauberkarte ist als **Schnell** oder **Groß** markiert; Überfahren/Antippen zeigt die Erklärung.

## 3b. Vorderreihe & Hinterreihe

- Beide Seiten haben eine **Vorderreihe** (zur Mitte) und eine **Hinterreihe**. Zusammen gelten weiterhin höchstens 6 Wesen pro Seite.
- Beim Ausspielen eines Wesens wird die gewünschte Reihe gewählt, indem die Karte auf diese Reihe gezogen oder nach dem Auswählen auf die Reihe geklickt wird. Doppelklick, **Ausspielen** und das Ablegen auf der Mitte setzen das Wesen standardmäßig in die **Vorderreihe**.
- **Vorderreihe:** Wesen können angreifen und blocken.
- **Hinterreihe:** Wesen können nicht blocken. Angreifen können sie von dort nur mit **Fernsicht**, **Fernkampf** oder einem Schützenmerkmal. Der Skelett-Bogenschütze besitzt Fernkampf.
- **Schutz:** Solange eine Seite mindestens ein Wesen in ihrer Vorderreihe hat, können ihre Wesen in der Hinterreihe nicht als Kampfziel gewählt werden und erhalten keinen Kampfschaden durch ungeblockte Angriffe. Ist die Vorderreihe leer, kann auch die Hinterreihe im Kampf getroffen werden. Normale ungeblockte Angriffe treffen weiterhin das Leben des Gegners.
- **Zauber & Unterstützung:** Direkt zielende Zauber treffen auch die Hinterreihe, außer bei **Bannfest**. Unterstützungseffekte wirken in beiden Reihen und auch aus der Hinterreihe.
- **Reihenwechsel:** Jedes Wesen kann einmal pro Zug in der eigenen Hauptphase kostenlos die Reihe wechseln (in die andere Reihe ziehen oder Wesen antippen und den Wechsel-Button nutzen). Nach dem Wechsel kann dieses Wesen in diesem Zug nicht mehr angreifen.
- **Gegner-KI:** Stellt Fernkämpfer und schwache Unterstützer bevorzugt in die Hinterreihe und robuste Nahkämpfer nach vorn.

## 3c. Händler & Aufwerten

- **Aufwerten** ist nur bei Schmiede-Händlern möglich (derzeit **Brannas Schmiede**, freigeschaltet nach den ersten beiden Kämpfen). Maeras Schenke und der Deck-Editor bieten kein Aufwerten an. Jede Karte kann einmal aufgewertet werden.
- Kosten entsprechen etwa dem 2,5- bis 3-Fachen der bisherigen Werte. Jede weitere Aufwertung im selben Lauf kostet **+5 Gold** zusätzlich; der Zähler bleibt auch nach dem Verkauf aufgewerteter Karten erhalten.

| Seltenheit | Bisher | 1. Aufwertung | 2. Aufwertung | 3. Aufwertung |
|---|---:|---:|---:|---:|
| 1 (gewöhnlich) | 7 | 20 | 25 | 30 |
| 2 | 11 | 30 | 35 | 40 |
| 3 | 16 | 44 | 49 | 54 |
| 4 (legendär) | 22 | 60 | 65 | 70 |

- **Gold:** 20 Startgold. Alle 8 Kämpfe bringen zusammen 145 Gold, dazu höchstens 26 Gold aus den beiden Ereignissen (insgesamt bis zu 191 Gold ohne Kartenverkauf und Meta-Bonus). Beim Freischalten von Branna: 46 Gold plus das erste Ereignis (0–14 Gold). Kaufpreise der Karten: 5 / 9 / 15 / 22 Gold.
- **Simulation** (je 100 Läufe pro Startherkunft): durchschnittlich 86,5–106 Gold aus Kämpfen und etwa 10,6–11,5 Gold aus Ereignissen. Der Bot wertet im Schnitt 1,04–1,33 Karten pro Lauf auf (vorher 2,24–2,99). Die Siegquote liegt bei 29–53 % (vorher 32–58 %).


## 3d. Reihen-Synergien, Element-Reaktionen & Ausrüstungs-Sets

- **Reihen-Synergien:**
  - **Schildwall** (Vorderreihe): Alle eigenen Wesen in der Hinterreihe erhalten +0/+1 (bis +0/+2).
  - **Vorstoß**: Wechselt nach einem Angriff aus der Vorderreihe automatisch in die Hinterreihe.
  - **Flanke** (Vorderreihe): +1/+0, solange mindestens ein eigenes Wesen in der Hinterreihe steht.
  - **Deckung** (Hinterreihe): +1/+0, solange mindestens ein eigenes Wesen in der Vorderreihe steht.
- **Element-Reaktionen (alle 9 Elemente):**
  - **Feuer ↔ Eis/Wasser (Schmelze):** Feuer löst Frost sofort auf (beim Ausspielen auf eigenen Wesen, bei Treffern auf Zielen) und fügt Eis/Wasser +1 Schaden zu; Eis/Wasser senkt den Druck von Feuer bis Zugende um −1.
  - **Licht ↔ Verderbnis (Läuterung):** Licht fügt Verderbnis +1 Schaden zu und verbannt beim Todesstoß; Verderbnis fügt gegen Licht +1 Korruption zu.
  - **Luft ↔ Erde (Böe & Boden):** Luft erhält im Angriff gegen Erde +1/+0; Erde erhält als Blocker gegen Luft +0/+1.
  - **Stahl ↔ Schatten (Klinge & Trug):** Stahl fügt Schatten +1 Schaden zu; Schatten fügt gegen Stahl 1 Direktschaden ans gegnerische Leben zu.
  - **Blut ↔ Stahl / Licht (Blutzoll):** Blut durchdringt Stahl (+1 Schaden); Licht heilt im Kampf gegen Blut +1 Leben.
- **Ausrüstungs-Sets:** Trägt ein Wesen mindestens **2 Ausrüstungsteile desselben Schmieds**, erhält es einen zusätzlichen Set-Bonus (z. B. *Brannas Schmiedeset* +1/+1 & Durchbruch, *Garde-Rüstzeug* +1/+2 & Wacht, *Nebel-Relikte* +1/+1 & Schweben, *Silberweihe* +0/+2 & Bannfest, *Knochenschmiede* +2/+0 & Zehrung).
- **Boss- & Elite-Sonderregeln:** Jeder Boss und jeder Elite-Kampf trägt eine eigene Sonderregel (angezeigt im Begegnungsfenster und als Medaillon am rechten Rand des Schlachtfelds).

## 4. Verfall (Stufen 0–4) & Seelenbann

- **Stufe 0 · Mensch:** Gedruckte Karte.
- **Stufe 1 · Gezeichnet:** +1/0, `Wort` ruht. Bild wechselt.
- **Stufe 2 · Rissig:** +2/−1 (min. 1 Stand), `Wort`/`Rückhalt`/`Geleit` ruhen, keine Stand-Boni.
- **Stufe 3 · Verrottet:** +3/−2, wird Untoter (Nekromanten/Verderbnis), erhält `Durchbruch` & `Wiederkehr`. Ursprünglicher Kontrolleur verliert 1 Leben und erhält +1 Korruption. Verursacht ein Gegner Stufe 3, übernimmt er die Kontrolle (max. 1 übernommener Verfall-Soldat gleichzeitig).
- **Stufe 4 · Gebein:** +4/−3, verliert Verfall-Wiederkehr. Weiterer Verfall = **Zerfall** (Karte geht auf den Ablagestapel des Besitzers, Kontrolleur verliert 1 Leben).
- **Aufhalten:** Einmal pro Zug kann der Kontrolleur 1 Asche zahlen, um den automatischen Grabsold-Verfall einer eigenen Wesen auszusetzen.
- **Seelenbann (Stärke 4):** Übernimmt einen gegnerischen erwachsenen Menschen (Druck ≤ 3, Verfall 0) für 1 Zug (Stufe I), vertiefbar im nächsten Zug für 1 Asche auf Stufe II (+1/−1, 1 weiterer Zug, Bildwechsel).

---

## Erweiterung (BP-11 Meilenstein 3): Neue Fraktionen, Gebiete I–IV, Kombos & Schwierigkeitsgrade

### 1. Drei neue Fraktionen & 6 neue Schlüsselwörter
- **Fahrende** (*Luft*): **Vorzeichen** (zieht 1 Karte beim Ausspielen; bei 5+ Handkarten +1/+0 bis Zugende) & **Weglos** (ignoriert nachteilige Ortswirkungen und verliert durch Reihenwechsel keinen Angriff). Ausrüstungs-Set: `fahrende_wind` (*Windläufer-Gespann*).
- **Gilde & Zahlhaus** (*Stahl*): **Vertrag** (ab der 2. ausgespielten Karte im Zug: ziehe 1 Karte) & **Pfand** (sofort +2 Asche, zu Beginn des nächsten Zuges −1 Asche Zins, sonst −2 Leben). Ausrüstungs-Set: `gilde_messing` (*Kontor-Messing*).
- **Gütige Hände** (*Blut*, verborgener Kult): **Hingabe** (Blutopfer beim Ausspielen: −2 eigenes Leben für starke Effekte/Werte) & **Unterwandert** (heimlicher Kultist: beim Tod +2 eigenes Leben und +1 Korruption für den Gegner). Ausrüstungs-Set: `kult_blut` (*Blutkreis-Ornat*). Der Kult wirkt als schleichende Bedrohung über die Gebiete II–IV bis zum Katakomben-Finale unter Mutter Vaelis.

### 2. Vier spielbare Gebiete (I → IV)
- **I Unterorten & Umland:** Maera, Branna (Schmiedin), Boss *Morhild Aschgebein* (*Knochenruf*).
- **II Düsterwald:** Yara (Kräuterkundige), Brannoc (Schmied), Ereignisse *Hildes Baum* & *Vergessene Kapelle*, Elite *Die Glashexe*, Kult-Spur *Verborgener Kreis*, Boss *Hella, die Waldhexe* (*Nebelspiegel*).
- **III Kreuzung (Berum):** Fenwick (Hafenkrämer), Pell (Schmied), Ereignisse *Zum Wilden Wal* & *Schmuggelkahn*, Elite *Kael Morrow*, Kult-Spur *Unterwanderte Loge*, Boss *Vater Lothar Brem* (*Zins & Pfand*).
- **IV Aschenstadt:** Kassian (Schmied), Vessa (Rote Tür), Ereignisse *Ratskammer* & *Katakomben-Einstieg*, Stadtmächte (*Haus Vael / Aschenwacht*, *Gilde / Markt-Syndikat*, *Vessa / Rote Tür*, *Eld / Stille Glocke*, Elite *Ser Dorian Faulk*, *Burgvogt Harn*) sowie Kult-Finale (*Die Spiegelnde*, Boss *Mutter Vaelis* mit *Blutkreis*).

### 3. Zwei-Fraktionen-Kombos & Seltene Helden
- 6 Kombo-Karten (`grabesschuld`, `zoll_sold`, `glocken_rueckhalt`, `nebel_wind`, `schmuggler_vertrag`, `blut_verderbnis`) mit Bonus-Effekten bei passender Zweitfraktion.
- 4 seltene benannte Helden (`rar: 4`: *Morwen Nachtweyd*, *Kael Morrow*, *Fenwick*, *Priester Varus*) über Nebenquests/Ereignisketten.

### 4. Schwierigkeitsgrade & kluge Gegner-KI (immer 25 Leben)
- **Leicht:** Klassische Gegner-KI, keine Startboni.
- **Normal (Standard):** Kluge KI (Reihenwechsel, Blocker-Zurückhalten bei Gegenangriffsdrohung, Werttausche inkl. Vorgriff/Siechtum/Element-Reaktionen, Ortswirkungen, schnelle Zauber im Reaktionsfenster, gezielter Lethal-Fokus) + 1 Gegner-Startkarte ab Gebiet II / Elite / Boss (ab Gebiet III 1. Karte −1 Asche).
- **Schwer:** Schärfste KI, immer +1 Gegner-Startkarte & 1. Karte −1 Asche; ab Gebiet II / Elite / Boss zusätzlich +1 Start-Asche in Runde 1. Leben bleibt in allen Stufen unverändert bei 25.
