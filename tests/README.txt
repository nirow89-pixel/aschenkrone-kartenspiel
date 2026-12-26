Testskripte (nicht Teil des Spiels, nicht im Zip). Brauchen Node und playwright-core (mit installiertem Chrome).
  node tests/rules.js                          Regeltests + 1500 Zufallskämpfe auf Invarianten
  node tests/sim.js 500                        Balance-Läufe (Bot spielt ganze Pfade)
  node tests/e2e.js <held> <seeds> [noshots]   kompletter Lauf im Browser über die Hauptkarte, schreibt screens/
  node tests/e2e-ui.js                         Klicktest für Hauptkarte, Zielwahl, Angriff, Overlays
Falls playwright-core woanders liegt: NODE_PATH=<ordner>/node_modules setzen.
