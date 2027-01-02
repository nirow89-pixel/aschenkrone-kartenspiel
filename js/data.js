/* Spieldaten (Designstand 1.1.2027). Keine externen Fetches, file://-tauglich. */
(function (G) {
  'use strict';

  var FACTIONS = {
    krone:    { id: 'krone',    name: 'Haus Vael',          elem: 'Feuer',      color: '#c9a66b', mech: 'Zoll & Geleit',        desc: 'Soldaten, Ordnung und Feuer: verlangsamt den Gegner und stärkt angreifende Kameraden.' },
    rat:      { id: 'rat',      name: 'Dorfrat',            elem: 'Erde',       color: '#7da16b', mech: 'Wort & Rückhalt',      desc: 'Gemeinschaft und Ausdauer: Wesen wachsen beim Bleiben und schützen einander.' },
    nebel:    { id: 'nebel',    name: 'Nebelbund',          elem: 'Eis/Wasser', color: '#8a85b8', mech: 'Preis, Schleier & Frost', desc: 'Mystik gegen geistigen Preis: starker Kartenzug, Frost und schwer zu blockende Wesen.' },
    gasse:    { id: 'gasse',    name: 'Gasse · Rote Tür',   elem: 'Schatten',   color: '#b85c6b', mech: 'Schuld & Verführung',  desc: 'Druck über Zeit, Handstörung sowie Verführung, Betörung und Wankelmut.' },
    tempel:   { id: 'tempel',   name: 'Stille Glocke',      elem: 'Licht',      color: '#c4cad6', mech: 'Stille & Reinigung',   desc: 'Heilung, Schutz und Läuterung: verhindert Zeichen und reinigt Verfall sowie Korruption.' },
    nekro:    { id: 'nekro',    name: 'Nekromanten',        elem: 'Verderbnis', color: '#6ca87a', mech: 'Verfall & Seelenbann', desc: 'Untote, Wiederkehr, Soldaten-Verfall (Stufen 0–4) und Seelenbann.' },
    soeldner: { id: 'soeldner', name: 'Söldner',            elem: 'Stahl',      color: '#a88a73', mech: 'Sold & Ausrüstung',    desc: 'Bezahlte Härte: Sold stärkt im Zug, dazu Durchbruch, Aufbruch und schwere Waffen.' },
    n:        { id: 'n',        name: 'Neutral',            elem: 'Kein',       color: '#9e978b', mech: 'Rudel & Ausrüstung',   desc: 'Tiere, Monster, Reisende und freie Gegenstände ohne Fraktionsaufpreis.' }
  };

  var KEYWORDS = {
    vorgriff:    { name: 'Vorgriff',    desc: 'Fügt Kampfschaden vor Wesen ohne Vorgriff zu. Fällt der Gegner dadurch, schlägt er nicht zurück.' },
    schweben:    { name: 'Schweben',    desc: 'Kann nur von Wesen mit Schweben oder Fernsicht geblockt werden.' },
    fernsicht:   { name: 'Fernsicht',   desc: 'Kann aus der Vorderreihe Wesen mit Schweben blocken. Erlaubt Angriffe auch aus der Hinterreihe.' },
    fernkampf:   { name: 'Fernkampf',   desc: 'Kann auch aus der Hinterreihe angreifen. In der Hinterreihe kann das Wesen nicht blocken.' },
    schildwall:  { name: 'Schildwall',  desc: 'In der Vorderreihe: Alle eigenen Wesen in der Hinterreihe erhalten +0/+1 (bis +0/+2).' },
    vorstoss:    { name: 'Vorstoß',     desc: 'Wechselt nach einem Angriff aus der Vorderreihe automatisch in die Hinterreihe.' },
    flanke:      { name: 'Flanke',      desc: 'In der Vorderreihe: Erhält +1/+0, solange mindestens ein eigenes Wesen in der Hinterreihe steht.' },
    deckung:     { name: 'Deckung',     desc: 'In der Hinterreihe: Erhält +1/+0, solange mindestens ein eigenes Wesen in der Vorderreihe steht.' },
    elementreaktion: { name: 'Element-Reaktion', desc: 'Feuer löst Frost/schlägt Eis (+1), Eis dämpft Feuer (−1 Druck); Licht schlägt Verderbnis (+1 & Bann), Verderbnis korrumpiert Licht (+1 Korr.); Luft überfliegt Erde (+1/+0), Erde verankert gegen Luft (+0/+1); Stahl bricht Schatten (+1), Schatten sticht durch Stahl (1 Direktschaden); Blut durchdringt Stahl (+1), Licht heilt gegen Blut (+1 Leben).' },
    vorderreihe: { name: 'Vorderreihe', desc: 'Wesen in der Vorderreihe können angreifen und blocken. Neu ausgespielte Wesen kommen standardmäßig hierher. Reihenwechsel: einmal pro Zug und Wesen, kostenlos in der eigenen Hauptphase; danach kann dieses Wesen in diesem Zug nicht mehr angreifen.' },
    hinterreihe: { name: 'Hinterreihe', desc: 'Wesen in der Hinterreihe können nicht blocken und nur mit Fernsicht oder Fernkampf angreifen. Solange eine eigene Vorderreihe besteht, sind sie kein Kampfziel und nehmen keinen Schaden durch ungeblockte Angriffe. Direkte Zauber wirken weiterhin, außer bei Bannfest. Unterstützungseffekte wirken auch von hier. Reihenwechsel: einmal pro Zug und Wesen, kostenlos in der eigenen Hauptphase; danach in diesem Zug kein Angriff.' },
    wacht:       { name: 'Wacht',       desc: 'Wird beim Angreifen nicht erschöpft und kann danach noch blocken.' },
    durchbruch:  { name: 'Durchbruch',  desc: 'Überschüssiger Kampfschaden am Blocker geht direkt auf das Leben des Gegners.' },
    zehrung:     { name: 'Zehrung',     desc: 'Heilt dem Besitzer Leben in Höhe des zugefügten Kampfschadens.' },
    aufbruch:    { name: 'Aufbruch',    desc: 'Kann bereits im Zug angreifen, in dem sie ausgespielt wurde.' },
    wiederkehr:  { name: 'Wiederkehr',  desc: 'Kehrt beim ersten Tod erschöpft mit 1 Stand auf das Feld zurück.' },
    rudel:       { name: 'Rudel',       desc: 'Erhält +1/+0 für jede andere eigenes Wesen mit Rudel.' },
    bannfest:    { name: 'Bannfest',    desc: 'Kann nicht Ziel gegnerischer Zeichen, Gerüchte oder geistiger Fähigkeiten sein.' },
    unantastbar: { name: 'Unantastbar', desc: 'Fällt nicht durch Schaden (nur durch Verbannen oder Zerfall).' },
    zoll:        { name: 'Zoll',        desc: 'Die erste Karte des Gegners in jedem seiner Züge kostet 1 Asche mehr.' },
    wort:        { name: 'Wort',        desc: 'Liegt das Wesen zu Beginn deines nächsten Zuges noch, wirkt ihr Bonus.' },
    preis:       { name: 'Preis',       desc: 'Senkt beim Ausspielen deinen eigenen Willen (geistiger Widerstand), kostet kein Leben.' },
    schuld:      { name: 'Schuld',      desc: 'Gegner verliert zu Beginn seines Zuges Leben je Marke, danach sinkt Schuld um 1.' },
    stille:      { name: 'Stille',      desc: 'Verhindert das nächste Zeichen des Gegners.' },
    schleier:    { name: 'Schleier',    desc: 'Kann von keinem Wesen geblockt werden.' },
    rueckhalt:   { name: 'Rückhalt',    desc: 'Solange eine andere eigenes Wesen liegt, hat dieses Wesen +0/+1.' },
    geleit:      { name: 'Geleit',      desc: 'Beim Angreifen erhält eine andere eigenes Wesen +1/+0 bis Zugende.' },
    siechtum:    { name: 'Siechtum',    desc: 'Jede anderes Wesen, die Kampfschaden von diesem Wesen nimmt, fällt sofort.' },
    sold:        { name: 'Sold',        desc: 'Einmal pro Zug: Zahle 1 Asche für +2/+0 bis Zugende.' },
    verfuehrung: { name: 'Verführung',  desc: 'Geistig (Stärke 3): Prüft gegnerischen Willen (<3). Übernimmt Wesen mit Druck ≤ X bis Zugende mit Aufbruch.' },
    betoerung:   { name: 'Betörung',    desc: 'Geistig (Stärke 3): Prüft gegnerischen Willen (<3). Ziel kann im nächsten Zug nicht angreifen.' },
    wankelmut:   { name: 'Wankelmut',   desc: 'Geistig (Stärke 3): Prüft gegnerischen Willen (<3). Eine gegnerisches Wesen schlägt eine andere.' },
    seelenbann:  { name: 'Seelenbann',  desc: 'Geistig (Stärke 4): Prüft gegnerischen Willen (<4). Übernimmt Menschen (Druck ≤ 3, Verfall 0) für 1–2 Züge.' },
    verfall:     { name: 'Verfall',     desc: 'Stufen 0–4 auf Menschen: +1/0 → +2/-1 → +3/-2 (Untoter, Durchbruch, Wiederkehr, Kontrollwechsel) → +4/-3 → Zerfall.' },
    reinigung:   { name: 'Reinigung',   desc: 'Senkt Verfall auf Stufe 1–3, beendet Seelenbann und senkt Korruption um 1.' },
    frost:       { name: 'Frost',       desc: 'Erschöpft das Ziel und verhindert dessen Angriff im nächsten Zug.' },
    griff:       { name: 'Griff',       desc: 'Der Gegner wirft beim Ausspielen eine zufällige Handkarte ab.' },
    letzteswort: { name: 'Letztes Wort', desc: 'Löst einen Effekt aus, wenn dieses Wesen fällt.' },
    schnellzauber: { name: 'Schneller Zauber', desc: 'Gerücht: darf jederzeit gespielt werden, auch im gegnerischen Zug und in Reaktionsfenstern (nach gegnerischen Karten, nach der Angreifer-Erklärung, nach dem Blocken vor dem Kampfschaden).' },
    grosszauber:   { name: 'Großer Zauber',   desc: 'Zeichen, Bann und Ausrüstung: nur im eigenen Zug in einer Hauptphase spielbar, nicht im gegnerischen Zug.' },
  };

  /* Ortswirkungen: 2–4 Varianten je Kampfplatz, gelten für beide Seiten */
  var LOCATIONS = {
    unterorten: [
      { id: 'dorfhilfe', place: 'Unterorten', name: 'Dorfhilfe', kind: 'vorteil',
        text: 'Zu Beginn des eigenen Zuges heilt der aktive Spieler 1 Leben, wenn er mindestens 2 Wesen kontrolliert.', art: 'loc_dorf' },
      { id: 'lehmboden', place: 'Unterorten', name: 'Fester Lehmboden', kind: 'beides',
        text: 'Wesen mit Erde erhalten +0/+1. Wesen mit Feuer erhalten −1/−0.', art: 'loc_feld' },
      { id: 'dorfbrunnen', place: 'Unterorten', name: 'Der Dorfbrunnen', kind: 'bezahlt', paid: { ash: 1, need: 'own', label: 'Brunnen (1 Asche)' },
        text: 'Bezahlt (1 Asche): Eine eigenes Wesen erhält +0/+2 bis Zugende. Bei Erde oder Eis/Wasser heilst du 1 Leben.', art: 'loc_dorf' }
    ],
    nebelpfad: [
      { id: 'treibender_nebel', place: 'Nebelpfad', name: 'Treibender Nebel', kind: 'vorteil',
        text: 'Wesen mit Eis/Wasser erhalten +1/+0.', art: 'loc_nebelpfad' },
      { id: 'vereister_boden', place: 'Nebelpfad', name: 'Vereister Boden', kind: 'beides',
        text: 'Wesen mit Eis/Wasser erhalten +0/+1. Wesen ohne Eis/Wasser verlieren Aufbruch.', art: 'loc_nebelpfad' },
      { id: 'opferstein', place: 'Nebelpfad', name: 'Opferstein am Pfad', kind: 'bezahlt', paid: { hp: 2, label: 'Opferstein (2 Leben → 1 Karte)' },
        text: 'Bezahlt (2 Leben, mit Eis/Wasser nur 1 Leben): Ziehe 1 Karte.', art: 'loc_hexenhuette' }
    ],
    knochenfeld: [
      { id: 'offenes_feld', place: 'Knochenfeld', name: 'Offenes Feld', kind: 'vorteil',
        text: 'Angreifende Wesen erhalten während des Angriffs +1/+0.', art: 'loc_knochenfeld' },
      { id: 'bergschmiede', place: 'Knochenfeld', name: 'Feldschmiede', kind: 'bezahlt', paid: { ash: 1, label: 'Schmieden (1 Asche → +1/+1)' },
        text: 'Bezahlt (1 Asche): Eine eigenes Wesen mit Stahl oder Ausrüstung (sonst beliebig) erhält +1/+1 bis Zugende.', art: 'loc_knochenfeld' },
      { id: 'verstreute_gebeine', place: 'Knochenfeld', name: 'Verstreute Gebeine', kind: 'beides',
        text: 'Wesen mit Stahl erhalten +0/+1. Fällt ein Untoter im eigenen Zug, erhält sein Besitzer +1 Asche (1×/Zug).', art: 'loc_knochenfeld' }
    ],
    aschenstadt: [
      { id: 'feuerschalen', place: 'Aschenstadt-Tor', name: 'Feuerschalen der Garde', kind: 'vorteil',
        text: 'Die erste Feuer-Karte jeder Seite im eigenen Zug kostet 1 Asche weniger (mindestens 0).', art: 'loc_burg' },
      { id: 'zoll_stadttor', place: 'Aschenstadt-Tor', name: 'Zoll am Stadttor', kind: 'nachteil',
        text: 'Die erste Karte jedes Zuges mit Grundkosten 4 oder mehr kostet 1 Asche mehr.', art: 'loc_garnison' },
      { id: 'enge_gassen', place: 'Aschenstadt-Tor', name: 'Enge Gassen', kind: 'beides',
        text: 'Wesen mit Schatten erhalten +1/+0. Wesen mit Grunddruck 5 oder mehr erhalten −1/−0.', art: 'loc_gassen' }
    ],
    krypta: [
      { id: 'offene_graeber', place: 'Die Krypta', name: 'Offene Gräber', kind: 'vorteil',
        text: 'Der erste Untote jeder Seite, der im Kampf fällt, kehrt erschöpft mit 1 Stand zurück.', art: 'loc_krypta' },
      { id: 'faulige_luft', place: 'Die Krypta', name: 'Faulige Luft', kind: 'beides',
        text: 'Jede Lebensheilung wird um 1 verringert. Wesen mit Verderbnis erhalten +0/+1.', art: 'loc_friedhof' },
      { id: 'geweihte_nischen', place: 'Die Krypta', name: 'Geweihte Nischen', kind: 'beides',
        text: 'Wesen mit Licht erhalten +1/+0. Wesen mit Verderbnis erhalten −0/−1 (mindestens 1 Stand).', art: 'loc_tempel' },
      { id: 'knochenaltar', place: 'Die Krypta', name: 'Knochenaltar', kind: 'bezahlt', paid: { hp: 1, label: 'Knochenaltar (1 Leben → Asche)' },
        text: 'Bezahlt (1 Leben): Erhalte 1 Asche (2 Asche, wenn du einen Untoten kontrollierst).', art: 'loc_krypta' }
    ]
  };

  /* Verfall- & Seelenbann-Bildreihen */
  var VCHAINS = {
    speer:   ['soldat-speer-stufe0', 'soldat-speer-stufe1', 'soldat-speer-stufe2', 'soldat-speer-stufe2', 'soldat-speer-stufe4'],
    schwert: ['soldat-schwert-stufe0', 'soldat-schwert-stufe1', 'soldat-schwert-stufe2', 'soldat-schwert-stufe3', 'soldat-schwert-stufe3'],
    weiss:   ['kriegerin-schwarz-stufe0', 'kriegerin-schwarz-stufe1', 'kriegerin-weiss-stufe2', 'kriegerin-weiss-stufe3', 'kriegerin-weiss-stufe4'],
    rot:     ['kriegerin-schwarz-stufe0', 'kriegerin-schwarz-stufe1', 'kriegerin-rot-stufe2', 'kriegerin-rot-stufe3', 'kriegerin-rot-stufe4']
  };
  var SBCHAIN = ['kriegerin-violett-stufe0', 'gebannte-violett-gruen', 'gebannte-violett-gruen-vertieft'];

  function mk(o) {
    o.kw = o.kw || [];
    o.elem = o.elem || FACTIONS[o.fac].elem;
    o.short = o.short || o.name;
    if (o.pool == null) o.pool = true;
    return o;
  }

  /* ~95 Karten: 7 Hauptfraktionen (je 11–12) + Neutral (14) */
  var CARDS = {
    /* ==================== HAUS VAEL (Feuer · 11 Karten) ==================== */
    schildwache: mk({ id: 'schildwache', name: 'Schildwache', short: 'Schildwache', type: 'person', sub: 'mensch', fac: 'krone', rar: 1, cost: 2, atk: 2, def: 3, kw: ['wacht'], vChain: VCHAINS.speer, art: 'soldat-speer-stufe0',
      text: 'Wacht.', flavor: '„Die Mauer bröckelt erst, wenn niemand mehr davor steht.“' }),
    schwertkaempfer: mk({ id: 'schwertkaempfer', name: 'Schwertkämpfer', short: 'Schwertkämpfer', type: 'person', sub: 'mensch', fac: 'krone', rar: 1, cost: 2, atk: 3, def: 2, kw: ['geleit'], vChain: VCHAINS.schwert, art: 'soldat-schwert-stufe0',
      text: 'Geleit: Beim Angriff erhält eine andere eigenes Wesen +1/+0 bis Zugende.', flavor: 'Erst die Klinge, dann der Schritt, nie allein.' }),
    burgwache: mk({ id: 'burgwache', name: 'Burgwache', short: 'Burgwache', type: 'person', sub: 'mensch', fac: 'krone', rar: 1, cost: 1, atk: 1, def: 3, kw: ['wacht'], art: 'varus',
      text: 'Wacht.', flavor: 'Zehn Winter am Tor, und noch immer trocken im Ton.' }),
    wachposten: mk({ id: 'wachposten', name: 'Wachposten', short: 'Wachposten', type: 'person', sub: 'mensch', fac: 'krone', rar: 2, cost: 3, atk: 3, def: 3, kw: ['wacht', 'zoll'], art: 'edrik',
      text: 'Wacht. Zoll.', flavor: '„Seit zwölf Wintern nichts gesehen. Bezahlt wird er trotzdem.“ — Soldbuch' }),
    zollreiter: mk({ id: 'zollreiter', name: 'Zollreiter', short: 'Zollreiter', type: 'person', sub: 'mensch', fac: 'krone', rar: 2, cost: 3, atk: 3, def: 2, kw: ['zoll', 'vorgriff'], art: 'kronenbruch',
      text: 'Vorgriff. Zoll.', flavor: 'Wer den Pass nicht zahlt, zahlt am Sattel.' }),
    grenzwaechter: mk({ id: 'grenzwaechter', name: 'Grenzwächter', short: 'Grenzwächter', type: 'person', sub: 'mensch', fac: 'krone', rar: 2, cost: 4, atk: 3, def: 4, kw: ['zoll', 'fernsicht'], art: 'soldat-speer-stufe0', vChain: VCHAINS.speer,
      text: 'Zoll. Fernsicht. Beim Ausspielen: Fügt einer gegnerischen Wesen 1 Feuerschaden zu.', onPlay: [['pdmg', 1, 'fire']], flavor: '„Nennt Euren Namen.“ — „Und wenn ich keinen habe?“ — „Dann bleibt Ihr hier.“' }),
    dorian: mk({ id: 'dorian', name: 'Ser Dorian Faulk', short: 'Ser Dorian', type: 'person', sub: 'mensch', fac: 'krone', rar: 3, cost: 5, atk: 5, def: 5, kw: ['vorgriff', 'geleit'], art: 'dorian',
      text: 'Vorgriff. Geleit. Beim Ausspielen: Gegnerisches Wesen erhält −2 Druck bis Zugende.', onPlay: [['debuff', -2, 0]], tgt: 'enemy', flavor: '„Ich kündige mich selten an. Das spart uns beiden eine Lüge.“' }),
    harn: mk({ id: 'harn', name: 'Harn, Burgvogt', short: 'Harn', type: 'person', sub: 'mensch', fac: 'krone', rar: 4, cost: 5, atk: 4, def: 6, kw: ['zoll', 'wacht', 'bannfest'], art: 'harn',
      text: 'Zoll. Wacht. Bannfest. Beim Ausspielen: Eigene Wesen erhalten +1/+0.', onPlay: [['buffAll', 1, 0]], flavor: 'Wer ihn anspricht, spricht mit der Mauer hinter ihm.' }),
    kronenbrand: mk({ id: 'kronenbrand', name: 'Kronenbrand', short: 'Kronenbrand', type: 'zeichen', fac: 'krone', rar: 2, cost: 2, n: 3, tgt: 'enemy', elem: 'Feuer', art: 'eq_glutring',
      text: 'Fügt einem Wesen {n} Feuerschaden zu (sonst {m} ans Leben). Verbannt Verfallene (Stufe 3–4).', onPlay: [['pdmg', 'n', 'fire']], flavor: 'Feuer fragt nicht nach Rang, nur nach Trockenheit.' }),
    streitkolben: mk({ id: 'streitkolben', name: 'Streitkolben', short: 'Streitkolben', type: 'ausruestung', fac: 'krone', rar: 2, cost: 2, eqCost: 1, eqAtk: 2, eqDef: 0, eqKw: ['durchbruch'], eqSet: 'vael_garde', art: 'eq_streitkolben',
      text: 'Ausrüsten 1. Träger erhält +2/+0 und Durchbruch.', flavor: 'Kein Schnitt. Ein Ende.' }),
    aschenkrone_eq: mk({ id: 'aschenkrone_eq', name: 'Aschenkrone', short: 'Aschenkrone', type: 'ausruestung', fac: 'krone', rar: 3, cost: 3, eqCost: 2, eqAtk: 2, eqDef: 2, eqKw: ['wacht'], eqSet: 'vael_garde', art: 'eq_aschenkrone',
      text: 'Ausrüsten 2. Träger erhält +2/+2 und Wacht.', flavor: 'Sie sitzt niemandem leicht. Das ist Absicht.' }),

    /* ==================== DORFRAT (Erde · 11 Karten) ==================== */
    bauer: mk({ id: 'bauer', name: 'Bauer vom Hof', short: 'Bauer', type: 'person', sub: 'mensch', fac: 'rat', rar: 1, cost: 1, atk: 1, def: 2, kw: ['wort'], art: 'bauer',
      text: 'Wort: Erhält dauerhaft +1/+1.', onWort: [['buffSelf', 1, 1]], flavor: 'Wer den ersten Frost übersteht, bleibt bis zur Ernte.' }),
    brunnenbauer: mk({ id: 'brunnenbauer', name: 'Brunnenbauer', short: 'Brunnenbauer', type: 'person', sub: 'mensch', fac: 'rat', rar: 1, cost: 1, atk: 1, def: 2, kw: ['rueckhalt'], art: 'hart',
      text: 'Rückhalt (+0/+1 solange eine andere eigenes Wesen liegt).', flavor: '„Erst gräbt man. Dann redet man darüber.“' }),
    waldhueter: mk({ id: 'waldhueter', name: 'Waldhüter', short: 'Waldhüter', type: 'person', sub: 'mensch', fac: 'rat', rar: 1, cost: 2, atk: 2, def: 3, kw: ['fernsicht', 'rueckhalt'], art: 'enno',
      text: 'Fernsicht. Rückhalt.', flavor: 'Er hört den Flügelschlag noch vor dem Wind.' }),
    enno: mk({ id: 'enno', name: 'Zimmermann', short: 'Zimmermann', type: 'person', sub: 'mensch', fac: 'rat', rar: 2, cost: 3, atk: 2, def: 4, kw: ['wort'], art: 'enno',
      text: 'Wort: Alle eigenen Wesen erhalten +0/+1.', onWort: [['buffAll', 0, 1]], flavor: 'Ein gerader Balken hält länger als ein großer Schwur.' }),
    dorfsprecher: mk({ id: 'dorfsprecher', name: 'Dorfsprecher', short: 'Dorfsprecher', type: 'person', sub: 'mensch', fac: 'rat', rar: 2, cost: 4, atk: 2, def: 5, kw: ['wort', 'rueckhalt'], art: 'rorik',
      text: 'Rückhalt. Wort: Alle eigenen Wesen erhalten +1/+1.', onWort: [['buffAll', 1, 1]], flavor: 'Drei Abende stritten sie über die Brücke. Am vierten stand sie.' }),
    schmiedin_rat: mk({ id: 'schmiedin_rat', name: 'Dorfschmiedin', short: 'Schmiedin', type: 'person', sub: 'mensch', fac: 'rat', rar: 2, cost: 3, atk: 2, def: 4, kw: ['rueckhalt'], art: 'branna',
      text: 'Rückhalt. Beim Ausspielen: Eine eigenes Wesen erhält +1/+1.', onPlay: [['attach', 1, 1]], tgt: 'own', flavor: 'Eisen merkt sich jeden Schlag, der sauber saß.' }),
    tamsin: mk({ id: 'tamsin', name: 'Tamsin, Jägerin', short: 'Tamsin', type: 'person', sub: 'mensch', fac: 'rat', rar: 4, cost: 4, atk: 4, def: 4, kw: ['fernsicht', 'vorgriff', 'wort'], art: 'tamsin',
      text: 'Fernsicht. Vorgriff. Wort: Heile 2 Leben und ziehe 1 Karte.', onWort: [['heal', 2], ['draw', 1]], flavor: 'Sie verfolgt keine Spuren, die noch warm sind. Sie wartet am Ende.' }),
    brot_dach: mk({ id: 'brot_dach', name: 'Brot und Dach', short: 'Brot & Dach', type: 'zeichen', fac: 'rat', rar: 1, cost: 2, n: 4, art: 'brot',
      text: 'Heile {n} Leben und erhöhe deinen Willen um 1.', onPlay: [['heal', 'n'], ['will', 1]], flavor: 'Ein warmer Herd nimmt mehr Furcht als jedes Schwert.' }),
    erntesegen: mk({ id: 'erntesegen', name: 'Erntesegen', short: 'Erntesegen', type: 'zeichen', fac: 'rat', rar: 2, cost: 3, n: 2, art: 'waldphiole',
      text: 'Alle eigenen Wesen erhalten +1/+1. Heile {n} Leben.', onPlay: [['buffAll', 1, 1], ['heal', 'n']], flavor: 'Was das Land gibt, teilt man vor dem Winter.' }),
    steinhaut: mk({ id: 'steinhaut', name: 'Steinhaut', short: 'Steinhaut', type: 'geruecht', fac: 'rat', rar: 1, cost: 1, n: 3, tgt: 'own', art: 'eq_aschesalbe',
      text: 'Eine eigenes Wesen erhält +0/+{n} und Bannfest bis Zugende.', onPlay: [['tempBuff', 0, 'n'], ['grant', 'bannfest']], flavor: 'Die Rinde spürt das Beil nicht mehr.' }),
    dorfstahl: mk({ id: 'dorfstahl', name: 'Dorfstahl', short: 'Dorfstahl', type: 'ausruestung', fac: 'rat', rar: 2, cost: 2, eqCost: 1, eqAtk: 1, eqDef: 2, eqKw: ['rueckhalt'], eqSet: 'branna_stahl', art: 'eq_dorfstahl',
      text: 'Ausrüsten 1. Träger erhält +1/+2 und Rückhalt.', flavor: 'Nicht schön, aber schwer genug für drei Winter.' }),

    /* ==================== NEBELBUND (Eis/Wasser · 11 Karten) ==================== */
    nebelkind: mk({ id: 'nebelkind', name: 'Nebelkind', short: 'Nebelkind', type: 'person', sub: 'monster', fac: 'nebel', rar: 1, cost: 1, atk: 2, def: 2, kw: ['preis', 'schleier'], price: 1, art: 'nebelkind',
      text: 'Preis 1 (Wille). Schleier.', flavor: 'Man sieht es erst, wenn die Laterne flackert.' }),
    nebellaeufer: mk({ id: 'nebellaeufer', name: 'Nebelläufer', short: 'Nebelläufer', type: 'person', sub: 'mensch', fac: 'nebel', rar: 1, cost: 3, atk: 3, def: 2, kw: ['schleier'], art: 'nebelwanderer',
      text: 'Schleier.', flavor: 'Er kennt drei Wege aus jedem Dorf, und keiner steht auf einer Karte.' }),
    nebelreiterin: mk({ id: 'nebelreiterin', name: 'Nebelreiterin', short: 'Nebelreiterin', type: 'person', sub: 'mensch', fac: 'nebel', rar: 2, cost: 3, atk: 3, def: 2, kw: ['aufbruch', 'schweben'], art: 'nebelreiterin',
      text: 'Aufbruch. Schweben.', flavor: 'Ihre Hufe hinterlassen keinen Matsch, nur Reif.' }),
    frostgeist: mk({ id: 'frostgeist', name: 'Frostgeist', short: 'Frostgeist', type: 'person', sub: 'monster', fac: 'nebel', rar: 2, cost: 3, atk: 2, def: 3, kw: ['schweben', 'frost'], tgt: 'enemy', art: 'frostgeist',
      text: 'Schweben. Beim Ausspielen: Frost auf eine gegnerisches Wesen.', onPlay: [['frost', 1]], flavor: 'Ein Atemzug über dem Eis, und die Klinge klebt an der Hand.' }),
    eisweberin: mk({ id: 'eisweberin', name: 'Eisweberin', short: 'Eisweberin', type: 'person', sub: 'mensch', fac: 'nebel', rar: 2, cost: 4, atk: 3, def: 4, kw: ['preis', 'zehrung'], price: 1, art: 'spiegelnde',
      text: 'Preis 1 (Wille). Zehrung. Beim Ausspielen: Ziehe 1 Karte.', onPlay: [['draw', 1]], flavor: 'Sie friert nicht im Sturm; der Sturm weicht ihr aus.' }),
    hella: mk({ id: 'hella', name: 'Hella, Frau im Wald', short: 'Hella', type: 'person', sub: 'mensch', fac: 'nebel', rar: 4, cost: 4, atk: 3, def: 5, kw: ['preis', 'schweben'], price: 1, art: 'hella',
      text: 'Preis 1 (Wille). Schweben. Beim Ausspielen: Gegner wirft 2 Karten ab; du ziehst 1.', onPlay: [['discard', 2], ['draw', 1]], flavor: 'Sie nennt den Preis immer vorher. Niemand hört richtig zu.' }),
    nebelpakt: mk({ id: 'nebelpakt', name: 'Nebelpakt', short: 'Nebelpakt', type: 'zeichen', fac: 'nebel', rar: 2, cost: 2, n: 2, kw: ['preis'], price: 1, art: 'waldphiole',
      text: 'Preis 1 (Wille). Ziehe {n} Karten, erhalte 1 Asche.', onPlay: [['draw', 'n'], ['ash', 1]], flavor: 'Unterschrieben im Dampf über kaltem Wasser.' }),
    nebeltrank: mk({ id: 'nebeltrank', name: 'Nebeltrank', short: 'Nebeltrank', type: 'zeichen', fac: 'nebel', rar: 2, cost: 2, tgt: 'own', art: 'nebeltrank',
      text: 'Eine eigenes Wesen erhält dauerhaft Schleier und +1/+0.', onPlay: [['grant', 'schleier'], ['attach', 1, 0]], flavor: 'Ein Tropfen auf die Augen, und die Wachen sehen nur Luft.' }),
    eisbann: mk({ id: 'eisbann', name: 'Eisbann', short: 'Eisbann', type: 'zeichen', fac: 'nebel', rar: 1, cost: 2, n: 2, tgt: 'enemy', art: 'nebelmantel',
      text: 'Frost auf eine gegnerisches Wesen und {n} Schaden an ihr.', onPlay: [['frost', 1], ['pdmg', 'n']], flavor: 'Stillstand ist nur ein langsamerer Tod.' }),
    spiegeltrank: mk({ id: 'spiegeltrank', name: 'Spiegeltrank', short: 'Spiegeltrank', type: 'geruecht', fac: 'nebel', rar: 1, cost: 1, n: 1, art: 'eq_spiegeltrank',
      text: 'Ziehe {n} Karte(n) und erhöhe deinen Willen um 1.', onPlay: [['draw', 'n'], ['will', 1]], flavor: 'Wer hineinsieht, sieht zuerst, wer zurücksieht.' }),
    nebelklinge: mk({ id: 'nebelklinge', name: 'Nebelklinge', short: 'Nebelklinge', type: 'ausruestung', fac: 'nebel', rar: 3, cost: 2, eqCost: 1, eqAtk: 1, eqDef: 0, eqKw: ['schleier'], eqSet: 'nebel_relikt', art: 'eq_nebelklinge',
      text: 'Ausrüsten 1. Träger erhält +1/+0 und Schleier.', flavor: 'Man zieht sie nicht. Man lässt sie verschwinden.' }),

    /* ==================== GASSE / ROTE TÜR (Schatten · 12 Karten) ==================== */
    taschendiebin: mk({ id: 'taschendiebin', name: 'Taschendiebin', short: 'Diebin', type: 'person', sub: 'mensch', fac: 'gasse', rar: 1, cost: 2, atk: 2, def: 2, kw: ['griff'], art: 'taschendiebin',
      text: 'Griff: Beim Ausspielen wirft der Gegner 1 zufällige Karte ab.', onPlay: [['discard', 1]], flavor: 'Sie lächelt noch, da ist der Beutel schon zwei Gassen weiter.' }),
    schuldeintreiber: mk({ id: 'schuldeintreiber', name: 'Schuldeintreiber', short: 'Eintreiber', type: 'person', sub: 'mensch', fac: 'gasse', rar: 1, cost: 2, atk: 2, def: 3, kw: ['schuld'], art: 'gassenlicht',
      text: 'Beim Ausspielen: Gegner erhält Schuld 1.', onPlay: [['debt', 1]], flavor: 'Zinsen wachsen auch dann, wenn niemand hinsieht.' }),
    falschspieler: mk({ id: 'falschspieler', name: 'Falschspieler', short: 'Falschspieler', type: 'person', sub: 'mensch', fac: 'gasse', rar: 1, cost: 1, atk: 2, def: 1, kw: ['aufbruch'], art: 'falschspieler',
      text: 'Aufbruch.', flavor: '„Glück ist etwas für Leute, die nicht üben.“ — Randnotiz auf einem Würfelbecher' }),
    torbeobachterin: mk({ id: 'torbeobachterin', name: 'Torbeobachterin', short: 'Beobachterin', type: 'person', sub: 'mensch', fac: 'gasse', rar: 1, cost: 1, atk: 1, def: 2, kw: [], art: 'torbeobachterin',
      text: 'Beim Ausspielen: Ziehe 1 Karte, wenn der Gegner Schuld trägt; sonst Schuld 1.', onPlay: [['debtOrDraw', 1]], flavor: 'Sie verkauft Kastanien am Tor. Ihre Auskünfte sind kälter.' }),
    nachtklinge: mk({ id: 'nachtklinge', name: 'Nachtklinge', short: 'Nachtklinge', type: 'person', sub: 'mensch', fac: 'gasse', rar: 2, cost: 3, atk: 3, def: 2, kw: ['siechtum'], art: 'seelauscherin',
      text: 'Siechtum (jede getroffene Wesen fällt sofort).', flavor: 'Ein Kratzer genügt, wenn die Klinge zuvor im Schatten lag.' }),
    kurtisane: mk({ id: 'kurtisane', name: 'Kurtisane der Roten Tür', short: 'Kurtisane', type: 'person', sub: 'mensch', fac: 'gasse', rar: 2, cost: 3, atk: 2, def: 3, kw: ['betoerung'], tgt: 'enemy', art: 'kurtisane',
      text: 'Betörung (Stärke 3): Ziel kann im nächsten Zug nicht angreifen.', onPlay: [['betoerung', 3]], flavor: 'Er legte das Schwert ab, noch bevor sie ihren Namen nannte.' }),
    sabeth: mk({ id: 'sabeth', name: 'Sabeth, Hausmutter', short: 'Sabeth', type: 'person', sub: 'mensch', fac: 'gasse', rar: 4, cost: 5, atk: 3, def: 5, kw: ['verfuehrung', 'schuld'], tgt: 'enemy', art: 'sabeth',
      text: 'Verführung 4 (Stärke 3): Übernimmt gegn. Erwachsenen (Druck ≤ 4) bis Zugende mit Aufbruch. Gegner erhält Schuld 1.', onPlay: [['verfuehrung', 4, 3], ['debt', 1]], flavor: 'In ihrem Haus schuldet jeder jemandem einen Gefallen.' }),
    schuldbuch: mk({ id: 'schuldbuch', name: 'Schuldbuch', short: 'Schuldbuch', type: 'zeichen', fac: 'gasse', rar: 2, cost: 2, n: 2, kw: ['schuld'], art: 'siegelband',
      text: 'Gegner erhält Schuld {n}.', onPlay: [['debt', 'n']], flavor: 'Tinte trocknet schnell. Schulden trocknen nie.' }),
    fluestern: mk({ id: 'fluestern', name: 'Flüstern im Hinterzimmer', short: 'Flüstern', type: 'geruecht', fac: 'gasse', rar: 1, cost: 1, n: 1, kw: ['schuld'], art: 'loc_gassen',
      text: 'Gegner erhält Schuld {n}. Ziehe 1 Karte.', onPlay: [['debt', 'n'], ['draw', 1]], flavor: 'Niemand hat es gesagt, und doch weiß es die ganze Straße.' }),
    kussphiole: mk({ id: 'kussphiole', name: 'Kussphiole', short: 'Kussphiole', type: 'zeichen', fac: 'gasse', rar: 2, cost: 2, kw: ['verfuehrung'], tgt: 'enemy', art: 'eq_kussphiole',
      text: 'Senkt gegn. Willen um 2. Übernimmt dann einen gegn. Erwachsenen (Druck ≤ 3) bis Zugende mit Aufbruch.', onPlay: [['oppWill', -2], ['verfuehrung', 3, 5]], flavor: 'Ein Schluck, und der Name auf der Zunge ist nicht mehr der eigene.' }),
    suesses_gift: mk({ id: 'suesses_gift', name: 'Süßes Versprechen', short: 'Versprechen', type: 'zeichen', fac: 'gasse', rar: 2, cost: 2, kw: ['betoerung'], tgt: 'enemy', art: 'eq_lackchoker',
      text: 'Senkt gegn. Willen um 1. Betörung (Stärke 3) auf das Ziel und ziehe 1 Karte.', onPlay: [['oppWill', -1], ['betoerung', 3], ['draw', 1]], flavor: 'Kein Befehl — nur ein Blick, der länger blieb als nötig.' }),
    zwietracht: mk({ id: 'zwietracht', name: 'Zwietracht', short: 'Zwietracht', type: 'zeichen', fac: 'gasse', rar: 3, cost: 3, kw: ['wankelmut'], tgt: 'enemy', art: 'daemonin2',
      text: 'Wankelmut (Stärke 3): Ziel schlägt eine andere gegnerisches Wesen mit seinem Druck.', onPlay: [['wankelmut', 3]], flavor: 'Zwei Freunde, ein Gerücht, und ein einziges Schwert.' }),

    /* ==================== STILLE GLOCKE (Licht · 11 Karten) ==================== */
    novizin: mk({ id: 'novizin', name: 'Glockennovizin', short: 'Novizin', type: 'person', sub: 'mensch', fac: 'tempel', rar: 1, cost: 1, atk: 2, def: 2, kw: [], art: 'ilwe',
      text: 'Beim Ausspielen: Heile 2 Leben.', onPlay: [['heal', 2]], flavor: 'Sie läutet nicht für die Lebenden, sondern für die Stille danach.' }),
    glockenwaechter: mk({ id: 'glockenwaechter', name: 'Glockenwächter', short: 'Wächter', type: 'person', sub: 'mensch', fac: 'tempel', rar: 1, cost: 2, atk: 2, def: 4, kw: ['wacht'], art: 'selwyn',
      text: 'Wacht.', flavor: 'Der Turm schweigt, solange seine Hand am Seil ruht.' }),
    lichttraeger: mk({ id: 'lichttraeger', name: 'Lichtträger', short: 'Lichtträger', type: 'person', sub: 'mensch', fac: 'tempel', rar: 2, cost: 3, atk: 3, def: 4, kw: ['wacht', 'reinigung'], art: 'lichttraeger',
      text: 'Wacht. Beim Ausspielen: Reinigung 2 (senkt Verfall/Korruption, heilt 2 Leben).', onPlay: [['reinigung', 2], ['heal', 2]], flavor: 'Wo sein Rauch zieht, hält kein falscher Eid.' }),
    totenordner: mk({ id: 'totenordner', name: 'Totenordner', short: 'Totenordner', type: 'person', sub: 'mensch', fac: 'tempel', rar: 2, cost: 4, atk: 4, def: 4, kw: ['bannfest'], tgt: 'enemy', art: 'graumann',
      text: 'Bannfest. Beim Ausspielen: Fügt Untotem 5 Schaden (sonst 2) zu.', onPlay: [['antiUndead', 5, 2]], flavor: 'Salz, Feuer, Gebet. Die Reihenfolge steht im Handbuch.' }),
    ilwe: mk({ id: 'ilwe', name: 'Tempelhüterin', short: 'Hüterin', type: 'person', sub: 'mensch', fac: 'tempel', rar: 2, cost: 3, atk: 3, def: 4, kw: ['stille'], art: 'ilwe',
      text: 'Beim Ausspielen: Erhalte Stille und +1 Wille.', onPlay: [['silence', 1], ['will', 1]], flavor: 'Manche Worte fallen zu Boden, bevor sie das Ohr erreichen.' }),
    eld: mk({ id: 'eld', name: 'Eld, Glöckner', short: 'Eld', type: 'person', sub: 'mensch', fac: 'tempel', rar: 4, cost: 5, atk: 3, def: 6, kw: ['wacht', 'stille', 'unantastbar'], art: 'eld',
      text: 'Wacht. Unantastbar. Beim Ausspielen: Stille, Reinigung 3 und heile 3 Leben.', onPlay: [['silence', 1], ['reinigung', 3], ['heal', 3]], flavor: 'Die Glocke schlägt nur noch, wenn die Stadt es vergisst.' }),
    beichte: mk({ id: 'beichte', name: 'Beichte', short: 'Beichte', type: 'zeichen', fac: 'tempel', rar: 2, cost: 2, n: 4, kw: ['reinigung'], art: 'schriftrolle',
      text: 'Heile {n} Leben. Entfernt Schuld, senkt Korruption um 1 und +1 Wille.', onPlay: [['heal', 'n'], ['cleanse', 1], ['will', 1]], flavor: 'Ausgesprochene Schuld verliert ihr Gewicht.' }),
    laeuterung: mk({ id: 'laeuterung', name: 'Läuterung', short: 'Läuterung', type: 'zeichen', fac: 'tempel', rar: 3, cost: 3, tgt: 'enemy', art: 'loc_tempel',
      text: 'Verbannt eine gegnerisches Wesen (Wiederkehr wirkt nicht). Senkt eigene Korruption um 1.', onPlay: [['banish', 1], ['corrSelf', -1]], flavor: 'Asche bleibt nicht. Nur Stille.' }),
    geweihtes_licht: mk({ id: 'geweihtes_licht', name: 'Geweihtes Licht', short: 'Licht', type: 'zeichen', fac: 'tempel', rar: 1, cost: 1, n: 2, kw: ['reinigung'], art: 'eq_brust_silber',
      text: 'Reinigung {n} auf alle eigenen Wesen. Heile 2 Leben.', onPlay: [['reinigung', 'n'], ['heal', 2]], flavor: 'Kein Schatten hält dem ersten Morgen stand.' }),
    stille_mahnung: mk({ id: 'stille_mahnung', name: 'Stille Mahnung', short: 'Mahnung', type: 'geruecht', fac: 'tempel', rar: 1, cost: 1, kw: ['stille'], art: 'loc_tempel',
      text: 'Erhalte Stille und ziehe 1 Karte.', onPlay: [['silence', 1], ['draw', 1]], flavor: 'Ein einziger Schlag, und der Saal hält den Atem an.' }),
    silberschloss: mk({ id: 'silberschloss', name: 'Silberschließe', short: 'Schließe', type: 'ausruestung', fac: 'tempel', rar: 2, cost: 2, eqCost: 1, eqAtk: 0, eqDef: 3, eqKw: ['bannfest'], eqSet: 'tempel_silber', art: 'eq_silberschloss',
      text: 'Ausrüsten 1. Träger erhält +0/+3 und Bannfest.', flavor: 'Verschlossen gegen Flüstern, Blick und Bann.' }),

    /* ==================== NEKROMANTEN (Verderbnis · 12 Karten) ==================== */
    namenloser: mk({ id: 'namenloser', name: 'Namenloser Toter', short: 'Namenloser', type: 'person', sub: 'untoter', fac: 'nekro', rar: 1, cost: 1, atk: 1, def: 1, kw: ['letzteswort'], art: 'gruftzombie',
      text: 'Letztes Wort: Legt einen 1/1-Untoten-Spielstein.', onDeath: [['spawn', 'knochenspielstein']], flavor: 'Auf dem Stein steht kein Name. Trotzdem kommt jemand.' }),
    knochenspielstein: mk({ id: 'knochenspielstein', name: 'Knochendiener', short: 'Diener', type: 'person', sub: 'untoter', fac: 'nekro', rar: 1, cost: 1, atk: 1, def: 1, kw: [], pool: false, art: 'gruftzombie',
      text: 'Spielstein.', flavor: 'Knochen erinnern sich an den Griff.' }),
    gruftzombie: mk({ id: 'gruftzombie', name: 'Gruftzombie', short: 'Gruftzombie', type: 'person', sub: 'untoter', fac: 'nekro', rar: 1, cost: 2, atk: 2, def: 2, kw: ['wiederkehr'], art: 'gruftzombie',
      text: 'Wiederkehr (kehrt einmal erschöpft mit 1 Stand zurück).', flavor: 'Die zweite Beerdigung ist teurer. Manche verlangen einen Riegel.' }),
    skelett_bogen: mk({ id: 'skelett_bogen', name: 'Skelett-Bogenschütze', short: 'Bogenschütze', type: 'person', sub: 'untoter', fac: 'nekro', rar: 1, cost: 2, atk: 2, def: 1, kw: ['fernsicht', 'fernkampf', 'vorgriff'], art: 'skelett_bogenschuetze',
      text: 'Fernsicht. Fernkampf. Vorgriff.', flavor: 'Er zittert nicht mehr beim Zielen.' }),
    knochenwaechter: mk({ id: 'knochenwaechter', name: 'Knochenwächter', short: 'Knochenwacht', type: 'person', sub: 'untoter', fac: 'nekro', rar: 2, cost: 3, atk: 2, def: 5, kw: ['wacht', 'wiederkehr'], art: 'knochenwaechter',
      text: 'Wacht. Wiederkehr.', flavor: 'Das Tor hat seit hundert Jahren keine Angeln. Er steht trotzdem davor.' }),
    seuchentraeger: mk({ id: 'seuchentraeger', name: 'Seuchenträger', short: 'Seuchenträger', type: 'person', sub: 'untoter', fac: 'nekro', rar: 2, cost: 3, atk: 3, def: 2, kw: ['wiederkehr', 'siechtum'], art: 'soldat-speer-stufe4',
      text: 'Wiederkehr. Siechtum.', flavor: 'Er hustete noch, als man ihn begrub. Er hustete auch danach.' }),
    totenleser: mk({ id: 'totenleser', name: 'Totenleser', short: 'Totenleser', type: 'person', sub: 'mensch', fac: 'nekro', rar: 2, cost: 3, atk: 2, def: 3, kw: ['zehrung'], art: 'ondine',
      text: 'Zehrung. Beim Ausspielen: Ziehe 1 Karte; Gegner erhält +1 Korruption.', onPlay: [['draw', 1], ['corrOpp', 1]], flavor: '„Die Lebenden lügen. Die Toten vergessen nur manches.“' }),
    schattenkriegerin: mk({ id: 'schattenkriegerin', name: 'Gefallene Kriegerin', short: 'Kriegerin', type: 'person', sub: 'mensch', fac: 'nekro', rar: 2, cost: 3, atk: 3, def: 4, kw: ['verfall'], vChain: VCHAINS.weiss, art: 'kriegerin-schwarz-stufe0',
      text: 'Verfall-Reihe (0–4). Im Nekromanten-Deck steigt ihr Verfall jedes Zugende um +1.', flavor: 'Zuerst verblasst der Eid. Dann der Blick.' }),
    morhild: mk({ id: 'morhild', name: 'Morhild Aschgebein', short: 'Morhild', type: 'person', sub: 'mensch', fac: 'nekro', rar: 4, cost: 5, atk: 4, def: 6, kw: ['zehrung', 'verfall'], art: 'morhild',
      text: 'Zehrung. Beim Ausspielen: Ruft einen 2/2 Gruftzombie und gibt einem gegn. Menschen Verfall 2.', onPlay: [['spawn', 'gruftzombie'], ['verfallAny', 2]], flavor: '„Steht auf. Nein, nicht so hastig. Wir haben alle Zeit.“' }),
    hauch_verfalls: mk({ id: 'hauch_verfalls', name: 'Hauch des Verfalls', short: 'Verfallhauch', type: 'zeichen', fac: 'nekro', rar: 2, cost: 2, n: 2, kw: ['verfall'], tgt: 'enemy', art: 'kriegerin-rot-stufe3',
      text: 'Verfall {n} auf einen gegnerischen Menschen (oder {n} Schaden an Nicht-Menschen). +1 Korruption beim Gegner.', onPlay: [['verfallTgt', 'n'], ['corrOpp', 1]], flavor: 'Unter dem Eisen wird die Haut zuerst grau, dann rissig.' }),
    grabessog: mk({ id: 'grabessog', name: 'Grabessog', short: 'Grabessog', type: 'zeichen', fac: 'nekro', rar: 2, cost: 2, n: 1, kw: ['verfall'], art: 'loc_krypta',
      text: 'Ziehe 1 Karte. Alle gegn. Menschen erhalten Verfall {n}.', onPlay: [['draw', 1], ['verfallAllOpp', 'n']], flavor: 'Die Krypta holt zurück, was zu lange aufrecht ging.' }),
    seelenbann_card: mk({ id: 'seelenbann_card', name: 'Seelenbann', short: 'Seelenbann', type: 'bann', fac: 'nekro', rar: 3, cost: 3, kw: ['seelenbann'], tgt: 'enemy', art: 'gebannte-violett-gruen',
      text: 'Seelenbann (Stärke 4): Übernimmt gegn. Menschen (Druck ≤ 3, Verfall 0) für 1 Zug (vertiefbar für 1 Asche).', onPlay: [['seelenbann', 4]], flavor: 'Grünes Licht in den Augen — die Hand gehorcht einem anderen Namen.' }),
    knochenhandschuh: mk({ id: 'knochenhandschuh', name: 'Knochenhandschuh', short: 'Knochenhand', type: 'ausruestung', fac: 'nekro', rar: 2, cost: 2, eqCost: 1, eqAtk: 2, eqDef: 1, eqKw: ['zehrung'], eqSet: 'krypta_knochen', art: 'eq_knochenhandschuh',
      text: 'Ausrüsten 1. Träger erhält +2/+1 und Zehrung.', flavor: 'Die Finger schließen sich fester, als es lebende Muskeln könnten.' }),

    /* ==================== SÖLDNER (Stahl · 11 Karten) ==================== */
    soeldnerin: mk({ id: 'soeldnerin', name: 'Söldnerin', short: 'Söldnerin', type: 'person', sub: 'mensch', fac: 'soeldner', rar: 1, cost: 2, atk: 3, def: 2, kw: ['aufbruch'], art: 'rika',
      text: 'Aufbruch.', flavor: 'Im Voraus bezahlt. Im Nachhinein hat sie noch niemand bezahlt.' }),
    speerkaempferin: mk({ id: 'speerkaempferin', name: 'Speerkämpferin', short: 'Speerkämpferin', type: 'person', sub: 'mensch', fac: 'soeldner', rar: 1, cost: 2, atk: 2, def: 3, kw: ['vorgriff', 'sold'], sbChain: SBCHAIN, art: 'kriegerin-violett-stufe0',
      text: 'Vorgriff. Sold (1 Asche → +2/+0 bis Zugende).', flavor: 'Sie hält den Speer auf Herzeshöhe, auch im Gespräch.' }),
    ausbilder: mk({ id: 'ausbilder', name: 'Ausbilder', short: 'Ausbilder', type: 'person', sub: 'mensch', fac: 'soeldner', rar: 2, cost: 3, atk: 3, def: 3, kw: ['sold'], art: 'gorm',
      text: 'Sold. Beim Ausspielen: Alle eigenen Wesen erhalten +1/+0.', onPlay: [['buffAll', 1, 0]], flavor: '„Noch einmal. Der Gegner wartet auch nicht, bis ihr ausgeruht seid.“' }),
    schildbrecher: mk({ id: 'schildbrecher', name: 'Schildbrecher', short: 'Schildbrecher', type: 'person', sub: 'mensch', fac: 'soeldner', rar: 2, cost: 3, atk: 4, def: 3, kw: ['durchbruch', 'sold'], vChain: VCHAINS.rot, art: 'kriegerin-speer-dunkel-stufe0',
      text: 'Durchbruch. Sold.', flavor: 'Holz splittert. Eisen biegt sich. Beides geht vorbei.' }),
    lanzenreiter: mk({ id: 'lanzenreiter', name: 'Lanzenreiter', short: 'Lanzenreiter', type: 'person', sub: 'mensch', fac: 'soeldner', rar: 2, cost: 4, atk: 4, def: 3, kw: ['aufbruch', 'durchbruch'], art: 'soldat-schwert-stufe0', vChain: VCHAINS.schwert,
      text: 'Aufbruch. Durchbruch.', flavor: 'Der erste Stoß entscheidet; der zweite ist nur noch Ordnung.' }),
    kerrick: mk({ id: 'kerrick', name: 'Kerrick Dahl', short: 'Kerrick Dahl', type: 'person', sub: 'mensch', fac: 'soeldner', rar: 4, cost: 5, atk: 6, def: 4, kw: ['aufbruch', 'durchbruch', 'sold'], art: 'kerrick_dahl',
      text: 'Aufbruch. Durchbruch. Sold (1 Asche → +2/+0).', flavor: 'Wenn ihr die Pferde hört, ist es zu spät zum Satteln.' }),
    eisenschlag: mk({ id: 'eisenschlag', name: 'Eisenschlag', short: 'Eisenschlag', type: 'zeichen', fac: 'soeldner', rar: 1, cost: 2, n: 3, tgt: 'enemy', art: 'eq_axt_lang',
      text: 'Fügt einer gegnerischen Wesen {n} Schaden zu. Kontrollierst du eine Ausrüstung, ziehe 1 Karte.', onPlay: [['pdmg', 'n'], ['drawIfEq', 1]], flavor: 'Kein Zauber, nur Gewicht und Schwung.' }),
    kriegsgeschrei: mk({ id: 'kriegsgeschrei', name: 'Kriegsgeschrei', short: 'Kriegsgeschrei', type: 'zeichen', fac: 'soeldner', rar: 2, cost: 2, n: 2, art: 'loc_knochenfeld',
      text: 'Alle eigenen Wesen erhalten +{n}/+0 bis Zugende und Durchbruch.', onPlay: [['tempBuffAll', 'n', 0], ['grantAll', 'durchbruch']], flavor: 'Ein einziger Ruf, und die Reihe bricht vorwärts.' }),
    zweihaender: mk({ id: 'zweihaender', name: 'Zweihänder', short: 'Zweihänder', type: 'ausruestung', fac: 'soeldner', rar: 2, cost: 2, eqCost: 2, eqAtk: 3, eqDef: 0, eqKw: ['vorgriff'], eqSet: 'branna_stahl', art: 'eq_zweihaender',
      text: 'Ausrüsten 2. Träger erhält +3/+0 und Vorgriff.', flavor: 'Wer ihn hebt, braucht keinen Schild mehr.' }),
    aschepanzer: mk({ id: 'aschepanzer', name: 'Aschepanzer', short: 'Aschepanzer', type: 'ausruestung', fac: 'soeldner', rar: 3, cost: 3, eqCost: 2, eqAtk: 1, eqDef: 3, eqKw: ['wacht'], eqSet: 'branna_stahl', art: 'eq_brust_aschepanzer',
      text: 'Ausrüsten 2. Träger erhält +1/+3 und Wacht.', flavor: 'Geschwärzter Stahl, gehärtet im letzten Brand.' }),
    beinschienen: mk({ id: 'beinschienen', name: 'Eisen-Beinschienen', short: 'Beinschienen', type: 'ausruestung', fac: 'soeldner', rar: 1, cost: 1, eqCost: 1, eqAtk: 0, eqDef: 2, eqKw: [], eqSet: 'branna_stahl', art: 'eq_eisen_beinschienen',
      text: 'Ausrüsten 1. Träger erhält +0/+2.', flavor: 'Schwer genug, um stehen zu bleiben. Leicht genug, um nicht zu fallen.' }),

    /* ==================== NEUTRAL (15 Karten) ==================== */
    reisender: mk({ id: 'reisender', name: 'Reisender', short: 'Reisender', type: 'person', sub: 'mensch', fac: 'n', rar: 1, cost: 1, atk: 1, def: 2, kw: [], art: 'siluette',
      text: 'Ein Gast, der weiterzieht.', flavor: 'Er zahlt mit Kupfer und geht vor dem Morgengrauen.' }),
    raeuber: mk({ id: 'raeuber', name: 'Wegelagerer', short: 'Räuber', type: 'person', sub: 'mensch', fac: 'n', rar: 1, cost: 2, atk: 2, def: 2, kw: ['aufbruch'], art: 'raeuber',
      text: 'Aufbruch.', flavor: 'Er fragt nicht nach dem Ziel, nur nach dem Gewicht der Tasche.' }),
    junger_russwolf: mk({ id: 'junger_russwolf', name: 'Junger Rußwolf', short: 'Jungwolf', type: 'person', sub: 'tier', fac: 'n', rar: 1, cost: 1, atk: 1, def: 1, kw: ['rudel', 'aufbruch'], art: 'russwolf',
      text: 'Rudel (+1/+0 je anderem Rudel-Tier). Aufbruch.', flavor: 'Allein ein Schatten; zu dritt ein Hunger.' }),
    russwolf: mk({ id: 'russwolf', name: 'Rußwolf', short: 'Rußwolf', type: 'person', sub: 'tier', fac: 'n', rar: 2, cost: 2, atk: 2, def: 2, kw: ['rudel'], art: 'russwolf',
      text: 'Rudel (+1/+0 je anderem Rudel-Tier).', flavor: 'Sein Fell riecht nach kaltem Rauch und nasser Rinde.' }),
    alter_russwolf: mk({ id: 'alter_russwolf', name: 'Leitwolf vom Pfad', short: 'Leitwolf', type: 'person', sub: 'tier', fac: 'n', rar: 3, cost: 4, atk: 4, def: 4, kw: ['rudel', 'durchbruch'], art: 'russwolf',
      text: 'Rudel. Durchbruch.', flavor: 'Wo er heult, schließen die Höfe die Läden.' }),
    glashexe: mk({ id: 'glashexe', name: 'Glashexe', short: 'Glashexe', type: 'person', sub: 'monster', fac: 'n', rar: 3, cost: 4, atk: 3, def: 3, kw: ['schweben', 'bannfest'], art: 'glashexe',
      text: 'Schweben. Bannfest.', flavor: 'Ihr Lachen klingt wie springendes Eis.' }),
    thronassel: mk({ id: 'thronassel', name: 'Thronassel', short: 'Thronassel', type: 'person', sub: 'monster', fac: 'n', rar: 2, cost: 3, atk: 2, def: 5, kw: ['wacht'], art: 'thronassel',
      text: 'Wacht.', flavor: 'Unter altem Stein wächst alles gepanzert.' }),
    glutdaemon: mk({ id: 'glutdaemon', name: 'Glutdämon', short: 'Glutdämon', type: 'person', sub: 'daemon', fac: 'n', elem: 'Feuer', rar: 3, cost: 5, atk: 5, def: 5, kw: ['durchbruch', 'preis'], price: 2, art: 'glutdaemon',
      text: 'Preis 2 (Wille). Durchbruch. Beim Ausspielen: Fügt dem Gegner 2 Feuerschaden zu.', onPlay: [['dmg', 2]], flavor: 'Aus kalter Asche steigt nichts — außer dem, was darin schlief.' }),
    wein: mk({ id: 'wein', name: 'Wein der Stunde', short: 'Wein', type: 'zeichen', fac: 'n', rar: 1, cost: 1, n: 2, art: 'wein',
      text: 'Heile {n} Leben und ziehe 1 Karte.', onPlay: [['heal', 'n'], ['draw', 1]], flavor: 'Ein Becher für die Nerven, keiner für die Wahrheit.' }),
    glutphiole: mk({ id: 'glutphiole', name: 'Glutphiole', short: 'Glutphiole', type: 'zeichen', fac: 'n', elem: 'Feuer', rar: 1, cost: 1, n: 2, tgt: 'enemy', art: 'glutphiole',
      text: 'Fügt einer gegn. Wesen {n} Feuerschaden zu (sonst {n} ans Leben).', onPlay: [['pdmg', 'n', 'fire']], flavor: 'Warm in der Tasche, heiß auf dem Stein.' }),
    geruecht: mk({ id: 'geruecht', name: 'Gerücht vom Pfad', short: 'Gerücht', type: 'geruecht', fac: 'n', rar: 1, cost: 1, n: 1, art: 'schriftrolle',
      text: 'Ziehe {n} Karte(n) und +1 Wille.', onPlay: [['draw', 'n'], ['will', 1]], flavor: 'Auf der Straße reist kein Wort allein.' }),
    aschenklinge: mk({ id: 'aschenklinge', name: 'Aschenklinge', short: 'Aschenklinge', type: 'ausruestung', fac: 'n', rar: 1, cost: 1, eqCost: 1, eqAtk: 2, eqDef: 0, eqKw: [], eqSet: 'branna_stahl', art: 'aschenklinge',
      text: 'Ausrüsten 1. Träger erhält +2/+0.', flavor: 'Stumpf im Licht, scharf im Staub.' }),
    aschenschild: mk({ id: 'aschenschild', name: 'Aschenschild', short: 'Aschenschild', type: 'ausruestung', fac: 'n', rar: 1, cost: 1, eqCost: 1, eqAtk: 0, eqDef: 2, eqKw: [], eqSet: 'branna_stahl', art: 'aschenschild',
      text: 'Ausrüsten 1. Träger erhält +0/+2.', flavor: 'Vernarbt von zehn fremden Kämpfen.' }),
    glutring: mk({ id: 'glutring', name: 'Glutring', short: 'Glutring', type: 'ausruestung', fac: 'n', elem: 'Feuer', rar: 2, cost: 2, eqCost: 1, eqAtk: 1, eqDef: 1, eqKw: ['aufbruch'], eqSet: 'vael_garde', art: 'eq_glutring',
      text: 'Ausrüsten 1. Träger erhält +1/+1 und Aufbruch.', flavor: 'Er brennt nicht — er drängt.' }),
    nebelamulett: mk({ id: 'nebelamulett', name: 'Nebelamulett', short: 'Amulett', type: 'ausruestung', fac: 'n', elem: 'Eis/Wasser', rar: 2, cost: 2, eqCost: 1, eqAtk: 1, eqDef: 1, eqKw: ['zehrung'], eqSet: 'nebel_relikt', art: 'eq_nebelamulett',
      text: 'Ausrüsten 1. Träger erhält +1/+1 und Zehrung.', flavor: 'Kalt wie Morgenwasser — und schwer wie ein Versprechen.' }),
    /* Neue Reihen-Synergie-Karten & Set-Ausrüstung */
    schildtraeger_vael: mk({ id: 'schildtraeger_vael', name: 'Schildträger der Garde', short: 'Schildträger', type: 'person', sub: 'mensch', fac: 'krone', rar: 1, cost: 2, atk: 1, def: 4, kw: ['schildwall'], art: 'soldat-speer-stufe0',
      text: 'Schildwall (eigene Hinterreihe erhält +0/+1).', flavor: 'Er tritt nicht vor, um zu siegen. Er tritt vor, damit die Bogen stehen.' }),
    spaeher_rat: mk({ id: 'spaeher_rat', name: 'Feldspäher', short: 'Feldspäher', type: 'person', sub: 'mensch', fac: 'rat', rar: 1, cost: 2, atk: 2, def: 2, kw: ['fernkampf', 'deckung'], art: 'tamsin',
      text: 'Fernkampf. Deckung (+1/+0 in der Hinterreihe bei eigener Vorderreihe).', flavor: 'Zwischen zwei Hecken ist ein Bogen doppelt so lang.' }),
    pluenderer_gasse: mk({ id: 'pluenderer_gasse', name: 'Gassenstürmer', short: 'Gassenstürmer', type: 'person', sub: 'mensch', fac: 'gasse', rar: 2, cost: 2, atk: 3, def: 2, kw: ['vorstoss'], art: 'raeuber',
      text: 'Vorstoß (wechselt nach dem Angriff in die Hinterreihe).', flavor: 'Ein Schnitt am Eck, dann schluckt ihn die Nebengasse.' }),
    lanzen_flanke: mk({ id: 'lanzen_flanke', name: 'Flankenlanze', short: 'Flankenlanze', type: 'person', sub: 'mensch', fac: 'soeldner', rar: 2, cost: 3, atk: 3, def: 3, kw: ['flanke', 'durchbruch'], art: 'kriegerin-speer-dunkel-stufe0',
      text: 'Flanke (+1/+0 vorn, wenn hinten ein eigenes Wesen steht). Durchbruch.', flavor: 'Wer den Rücken gedeckt weiß, stößt doppelt tief.' }),
    nebelbogen: mk({ id: 'nebelbogen', name: 'Nebelschütze', short: 'Nebelschütze', type: 'person', sub: 'mensch', fac: 'nebel', rar: 2, cost: 3, atk: 2, def: 3, kw: ['fernsicht', 'deckung'], art: 'nebelmantel',
      text: 'Fernsicht. Deckung (+1/+0 hinten bei eigener Vorderreihe).', flavor: 'Der Pfeil verlässt den Dunst erst auf Armeslänge.' }),
    tempelwaechter_wall: mk({ id: 'tempelwaechter_wall', name: 'Torhüter der Glocke', short: 'Torhüter', type: 'person', sub: 'mensch', fac: 'tempel', rar: 2, cost: 3, atk: 2, def: 5, kw: ['schildwall'], art: 'selwyn',
      text: 'Schildwall (eigene Hinterreihe erhält +0/+1).', flavor: 'Hinter seinem Schild wird selbst das Gebet lauter.' }),
    silberbrust: mk({ id: 'silberbrust', name: 'Silberharnisch', short: 'Silberharnisch', type: 'ausruestung', fac: 'tempel', rar: 2, cost: 2, eqCost: 1, eqAtk: 1, eqDef: 2, eqKw: ['wacht'], eqSet: 'tempel_silber', art: 'eq_brust_silber',
      text: 'Ausrüsten 1. Träger erhält +1/+2 und Wacht.', flavor: 'Geweihtes Silber trägt kein Rost, nur Narben.' }),
    knochenaxt: mk({ id: 'knochenaxt', name: 'Knochenbeil', short: 'Knochenbeil', type: 'ausruestung', fac: 'nekro', rar: 2, cost: 2, eqCost: 1, eqAtk: 2, eqDef: 0, eqKw: ['durchbruch'], eqSet: 'krypta_knochen', art: 'eq_axt_lang',
      text: 'Ausrüsten 1. Träger erhält +2/+0 und Durchbruch.', flavor: 'Aus alten Rippen geschmiedet, hungrig auf neue.' }),

    /* Spezialkarte für Boss-Zusatzbedingung */
    grabwaechter_boss: mk({ id: 'grabwaechter_boss', name: 'Morhilds Grabwächter', short: 'Grabwächter', type: 'person', sub: 'untoter', fac: 'nekro', rar: 4, cost: 4, atk: 2, def: 7, kw: ['wacht', 'bannfest'], pool: false, art: 'knochenwaechter',
      text: 'Bannfest. Wacht. Fällt der Grabwächter, endet der Kampf sofort als Sieg!', flavor: 'Solange er steht, hält das Siegel der Krypta.' })
  };

  /* 4 Start-Herkünfte (decken alle 7 Hauptfraktionen ab) */
  var HEROES = {
    nebelwanderer: {
      id: 'nebelwanderer', name: 'Nebelwanderer', art: 'nebelwanderer', hp: 25, startWill: 3,
      facs: ['nebel', 'gasse'], talent: 'wegkunde',
      talentName: 'Wegkunde', talentText: 'Ihr beginnt jeden Kampf mit 1 zusätzlichen Handkarte.',
      blurb: 'Eis/Wasser & Schatten: Preis, Schleier, Schuld und Verführung.',
      deck: {
        nebelkind: 2, nebellaeufer: 3, nebelreiterin: 2, frostgeist: 2, eisweberin: 1, hella: 1,
        nebelpakt: 2, nebeltrank: 1, eisbann: 2,
        taschendiebin: 2, schuldeintreiber: 2, falschspieler: 2, nachtklinge: 1, kurtisane: 1,
        schuldbuch: 1, fluestern: 1, kussphiole: 1,
        glutphiole: 1, aschenklinge: 1, nebelamulett: 1
      }
    },
    ascheadel: {
      id: 'ascheadel', name: 'Ascheadel', art: 'ascheadel', hp: 25, startWill: 3,
      facs: ['krone', 'rat'], talent: 'erbe',
      talentName: 'Erbe des Hauses', talentText: 'In eurem ersten Zug habt ihr 1 Asche mehr.',
      blurb: 'Feuer & Erde: Soldaten, Zoll, Wacht, Wort und Rückhalt.',
      deck: {
        burgwache: 2, schildwache: 2, schwertkaempfer: 2, wachposten: 2, zollreiter: 1, harn: 1,
        kronenbrand: 2, streitkolben: 1,
        bauer: 2, brunnenbauer: 2, waldhueter: 2, enno: 2, dorfsprecher: 1, tamsin: 1,
        brot_dach: 2, steinhaut: 1, dorfstahl: 1,
        wein: 1, glutphiole: 2
      }
    },
    grabrufer: {
      id: 'grabrufer', name: 'Grabrufer', art: 'morhild', hp: 25, startWill: 3,
      facs: ['nekro', 'soeldner'], talent: 'grabsold',
      talentName: 'Grabsold', talentText: 'Mindestens 10 Nekromanten-Karten: Eigene Menschen erhalten automatisch Verfall (+1/Zug).',
      blurb: 'Verderbnis & Stahl: Untote, Wiederkehr, Verfall, Sold und schwere Waffen.',
      deck: {
        namenloser: 2, gruftzombie: 2, skelett_bogen: 2, knochenwaechter: 2, seuchentraeger: 1,
        schattenkriegerin: 2, hauch_verfalls: 2, grabessog: 1, seelenbann_card: 1, knochenhandschuh: 1,
        soeldnerin: 2, speerkaempferin: 2, ausbilder: 2, schildbrecher: 2,
        eisenschlag: 2, zweihaender: 1, beinschienen: 1,
        wein: 1, glutphiole: 1
      }
    },
    lichtwaechter: {
      id: 'lichtwaechter', name: 'Tempelwächter', art: 'lichttraeger', hp: 25, startWill: 4,
      facs: ['tempel', 'krone'], talent: 'segen',
      talentName: 'Geweihter Geist', talentText: 'Ihr beginnt jeden Kampf mit Wille 4 (statt 3) gegen geistige Wirkungen.',
      blurb: 'Licht & Feuer: Stille, Reinigung, Heilung, Wacht und Zoll.',
      deck: {
        novizin: 2, glockenwaechter: 2, lichttraeger: 2, totenordner: 2, ilwe: 2, eld: 1,
        beichte: 1, geweihtes_licht: 1, laeuterung: 1, silberschloss: 1,
        burgwache: 2, schildwache: 2, schwertkaempfer: 3, wachposten: 2, zollreiter: 2,
        kronenbrand: 2, streitkolben: 1, glutphiole: 1
      }
    }
  };

  /* Ausrüstungs-Sets (2 Teile desselben Schmieds auf demselben Träger) */
  var EQ_SETS = {
    branna_stahl:   { id: 'branna_stahl',   name: 'Brannas Schmiedeset', smith: 'Branna', need: 2, bonus: { atk: 1, def: 1, kw: ['durchbruch'] }, text: 'Set (2 · Branna): +1/+1 und Durchbruch.' },
    vael_garde:     { id: 'vael_garde',     name: 'Garde-Rüstzeug',      smith: 'Kassian', need: 2, bonus: { atk: 1, def: 2, kw: ['wacht'] },      text: 'Set (2 · Garde): +1/+2 und Wacht.' },
    nebel_relikt:   { id: 'nebel_relikt',   name: 'Nebel-Relikte',       smith: 'Hella',   need: 2, bonus: { atk: 1, def: 1, kw: ['schweben'] },   text: 'Set (2 · Nebel): +1/+1 und Schweben.' },
    tempel_silber:  { id: 'tempel_silber',  name: 'Silberweihe',         smith: 'Tempel',  need: 2, bonus: { atk: 0, def: 2, kw: ['bannfest'] },   text: 'Set (2 · Silber): +0/+2 und Bannfest.' },
    krypta_knochen: { id: 'krypta_knochen', name: 'Knochenschmiede',     smith: 'Krypta',  need: 2, bonus: { atk: 2, def: 0, kw: ['zehrung'] },    text: 'Set (2 · Knochen): +2/+0 und Zehrung.' }
  };

  /* Element-Reaktionen (alle 9 Elemente) */
  var ELEM_REACTIONS = [
    { a: 'Feuer',      b: 'Eis/Wasser', name: 'Schmelze',      desc: 'Feuer löst Frost sofort auf und fügt gegen Eis/Wasser +1 Schaden zu; Eis/Wasser senkt den Druck von Feuer bis Zugende um −1.' },
    { a: 'Licht',      b: 'Verderbnis', name: 'Läuterung',     desc: 'Licht fügt gegen Verderbnis +1 Schaden zu und verbannt beim Todesstoß; Verderbnis fügt gegen Licht +1 Korruption zu.' },
    { a: 'Luft',       b: 'Erde',       name: 'Böe & Boden',   desc: 'Luft erhält im Angriff gegen Erde +1/+0; Erde erhält als Blocker gegen Luft +0/+1.' },
    { a: 'Stahl',      b: 'Schatten',   name: 'Klinge & Trug', desc: 'Stahl fügt gegen Schatten +1 Schaden zu; Schatten fügt gegen Stahl 1 Direktschaden ans gegnerische Leben zu.' },
    { a: 'Blut',       b: 'Stahl',      name: 'Blutzoll',      desc: 'Blut durchdringt Stahl (+1 Schaden); Licht heilt im Kampf gegen Blut +1 Leben.' }
  ];

  /* 8 Gegner-Decks (1 je Hauptfraktion + Neutral Rußwolf) */
  var ENEMIES = {
    taschendiebin: {
      id: 'taschendiebin', name: 'Gassenbande', sub: 'Gasse · Schatten', fac: 'gasse', art: 'taschendiebin',
      hp: 25, gold: 12, aggr: 0.65, loc: 'unterorten',
      quote: '„Zwei Münzen Wegzoll — oder wir nehmen einfach den ganzen Beutel.“',
      deck: { taschendiebin: 4, falschspieler: 4, schuldeintreiber: 3, torbeobachterin: 3, fluestern: 3, schuldbuch: 2, wein: 2, aschenklinge: 1, reisender: 2 }
    },
    russwolf: {
      id: 'russwolf', name: 'Der Rußwolf', sub: 'Neutral · Rudel', fac: 'n', art: 'russwolf',
      hp: 25, gold: 14, aggr: 0.75, loc: 'nebelpfad',
      quote: 'Ein tiefes Knurren aus dem Nebel — und hinter ihm zwei weitere Augenpaare.',
      deck: { junger_russwolf: 5, russwolf: 3, alter_russwolf: 1, raeuber: 3, wein: 2, glutphiole: 1, geruecht: 3, aschenklinge: 1, reisender: 5 }
    },
    tamsin: {
      id: 'tamsin', name: 'Tamsin, Jägerin', sub: 'Dorfrat · Erde', fac: 'rat', art: 'tamsin',
      hp: 25, gold: 15, aggr: 0.48, loc: 'unterorten',
      quote: '„Zeigt, ob euer Stapel im Sturm steht — oder beim ersten Wind bricht.“',
      deck: { bauer: 4, brunnenbauer: 4, waldhueter: 2, enno: 1, brot_dach: 2, steinhaut: 1, reisender: 6, geruecht: 2, wein: 2 }
    },
    jorina: {
      id: 'jorina', name: 'Jorina, Nebelreiterin', sub: 'Nebelbund · Eis/Wasser', fac: 'nebel', art: 'nebelreiterin',
      hp: 25, gold: 16, aggr: 0.58, loc: 'nebelpfad',
      quote: '„Der Nebel gibt jedem, was er trägt. Und nimmt den Rest.“',
      deck: { nebelkind: 4, nebellaeufer: 3, nebelreiterin: 1, frostgeist: 1, nebelpakt: 2, eisbann: 1, spiegeltrank: 2, reisender: 6, geruecht: 2, wein: 2 }
    },
    rika: {
      id: 'rika', name: 'Rika Stahl', sub: 'Söldner · Stahl', fac: 'soeldner', art: 'rika',
      hp: 25, gold: 18, aggr: 0.62, loc: 'knochenfeld',
      quote: '„Nichts Persönliches. Ihr steht auf der falschen Seite meines Soldbuchs.“',
      deck: { soeldnerin: 4, speerkaempferin: 3, ausbilder: 1, schildbrecher: 1, eisenschlag: 2, beinschienen: 2, reisender: 6, geruecht: 3, wein: 2 }
    },
    edrik: {
      id: 'edrik', name: 'Hauptmann Edrik', sub: 'Haus Vael · Feuer', fac: 'krone', art: 'edrik',
      hp: 25, gold: 20, aggr: 0.52, loc: 'aschenstadt',
      quote: '„Die Garde hält das Tor. Zeigt eure Papiere oder eure Klinge.“',
      deck: { burgwache: 4, schildwache: 3, schwertkaempfer: 3, wachposten: 2, zollreiter: 2, grenzwaechter: 1, kronenbrand: 2, streitkolben: 1, reisender: 4, wein: 2 }
    },
    graumann: {
      id: 'graumann', name: 'Graumann, Totenordner', sub: 'Stille Glocke · Licht', fac: 'tempel', art: 'graumann',
      hp: 25, gold: 20, aggr: 0.45, loc: 'krypta',
      quote: '„Alles Unreine bleibt vor der Schwelle. Auch ihr, wenn es sein muss.“',
      deck: { novizin: 4, glockenwaechter: 3, lichttraeger: 2, totenordner: 2, ilwe: 2, beichte: 2, geweihtes_licht: 2, stille_mahnung: 2, silberschloss: 1, reisender: 4 }
    },
    morhild: {
      id: 'morhild', name: 'Morhild Aschgebein', sub: 'Boss · Nekromanten · Verderbnis', fac: 'nekro', art: 'morhild',
      hp: 25, gold: 30, aggr: 0.55, loc: 'krypta', boss: true,
      specialRule: { id: 'morhild_erhebung', name: 'Knochenruf', badge: 'Boss-Regel · Alle 3 Runden', text: 'Alle 3 Runden erhebt Morhild zu Beginn ihres Zuges ein gefallenes Wesen aus ihrer Ablage mit 1 Stand.' },
      extraWin: { kind: 'killUnit', cardId: 'grabwaechter_boss', text: 'Zusatzsieg: Fällt Morhilds Grabwächter (2/8 Bannfest) oder sinkt ihr Leben auf 0, gewinnt ihr sofort!' },
      quote: '„Die Lebenden sind nur geliehene Knochen. Legt ab, was euch schwer wird.“',
      deck: { namenloser: 4, gruftzombie: 3, skelett_bogen: 3, knochenwaechter: 2, seuchentraeger: 1, totenleser: 2, schattenkriegerin: 2, morhild: 1, hauch_verfalls: 2, grabessog: 2, seelenbann_card: 1, knochenhandschuh: 1 }
    }
  };

  /* 2 Ereignisse im Gebiet I */
  var EVENTS = {
    wolf_am_pfad: {
      id: 'wolf_am_pfad', title: 'Der Wolf am Pfad', place: 'Unterorten · Dorfzentrum', art: 'loc_nebelpfad',
      text: 'Am Nebelpfad mehren sich die Spuren. Hauptmann Edrik verlangt Ordnung für die Burg, Tamsin sorgt sich um die Höfe, und in Maeras Schenke tuschelt man von alten Gräbern. Wem gebt ihr euer Wort?',
      choices: [
        { id: 'krone', label: 'Der Garde berichten', desc: 'Ordnung am Tor, ein scharfer Blick.', effect: 'Erhaltet Streitkolben (Ausrüstung) in den Stapel · +5 Gold',
          res: 'Edrik nickt knapp und lässt euch einen geschmiedeten Streitkolben reichen.' },
        { id: 'rat', label: 'Mit Tamsin ziehen', desc: 'Die Höfe zuerst, nicht der Ruhm.', effect: 'Erhaltet Brot und Dach + Waldhüter in den Stapel',
          res: 'Tamsin teilt Proviant und zeigt euch die sicheren Pfade durchs Unterholz.' },
        { id: 'allein', label: 'Auf eigene Rechnung', desc: 'Keine Versprechen vor dem ersten Kampf.', effect: '+14 Gold',
          res: 'Ihr bleibt ungebunden — und euer Beutel ist schwerer für Maeras Tisch.' }
      ]
    },
    wegkreuz: {
      id: 'wegkreuz', title: 'Am alten Wegkreuz', place: 'Kreuzung vor dem Knochenfeld', art: 'loc_kreuzung',
      text: 'Drei Zeichen stehen am Wegkreuz: ein kalter Schmiedestein, ein silbernes Glockenband und ein gesprungener Grabstein, aus dem dünner Rauch zieht.',
      choices: [
        { id: 'schmiede', label: 'Den Stahl schleifen', desc: 'Bereit für schwere Gegner.', effect: 'Erhaltet Glutring (Ausrüstung) in den Stapel · +6 Gold',
          res: 'Ein fahrender Schmied überlässt euch einen warmen Glutring gegen ein Versprechen.' },
        { id: 'tempel', label: 'An der Glocke rasten', desc: 'Klarer Geist vor der Krypta.', effect: 'Erhaltet Geweihtes Licht + Brot und Dach in den Stapel · +6 Gold',
          res: 'Der helle Klang legt sich über eure Schultern. Euer Atem wird ruhiger.' },
        { id: 'pakt', label: 'Am Grabstein lauschen', desc: 'Macht aus der Tiefe.', effect: 'Erhaltet Hauch des Verfalls + 12 Gold',
          res: 'Kalte Worte bleiben in eurem Kopf — stark, doch nicht ohne Preis.' }
      ]
    }
  };

  /* 2 Händler im Gebiet I */
  var SHOPS = {
    maera: {
      id: 'maera', keeper: 'Maera', greeting: 'Seid willkommen, Reisende. Wärmt euch und seht euch in Ruhe um.', name: 'Maeras Schenke', sub: 'Händlerin · Gasse, Nebel & Neutral', art: 'maera',
      quote: '„Alles hat seinen Preis. Rechnet nach, bevor ihr trinkt.“',
      facs: ['gasse', 'nebel', 'n', 'nekro']
    },
    branna: {
      id: 'branna', keeper: 'Branna', smith: true, unlockStep: 3, greeting: 'Tretet ans Feuer. Ich schärfe eure Karten und biete guten Stahl.', name: 'Brannas Schmiede', sub: 'Schmiedin · Ausrüstung, Stahl, Feuer & Erde', art: 'branna',
      quote: '„Guter Stahl verzeiht keinen Zauderer. Legt an, was euch trägt.“',
      facs: ['soeldner', 'krone', 'rat', 'tempel', 'n'],
      equipBias: true
    }
  };

  /* Pfad-Schritte in Gebiet I: 2 Ereignisse, 7 Kämpfe + Boss = 8 Begegnungen (ca. 30–45 Min) */
  var STEPS = [
    { id: 'ev1',  kind: 'event', eventId: 'wolf_am_pfad', label: 'Ereignis I: Der Wolf am Pfad' },
    { id: 'f1',   kind: 'fight', enemy: 'taschendiebin',  label: 'Begegnung I: Gassenbande (Gasse)' },
    { id: 'f2',   kind: 'fight', enemy: 'russwolf',       label: 'Begegnung II: Der Rußwolf (Rudel)' },
    { id: 'f3',   kind: 'fight', enemy: 'tamsin',         label: 'Begegnung III: Tamsin (Dorfrat)' },
    { id: 'ev2',  kind: 'event', eventId: 'wegkreuz',     label: 'Ereignis II: Am alten Wegkreuz' },
    { id: 'f4',   kind: 'fight', enemy: 'jorina',         label: 'Begegnung IV: Jorina (Nebelbund)' },
    { id: 'f5',   kind: 'fight', enemy: 'rika',           label: 'Begegnung V: Rika Stahl (Söldner)' },
    { id: 'f6',   kind: 'fight', enemy: 'edrik',          label: 'Begegnung VI: Hauptmann Edrik (Haus Vael)' },
    { id: 'f7',   kind: 'fight', enemy: 'graumann',       label: 'Begegnung VII: Graumann (Stille Glocke)' },
    { id: 'boss', kind: 'boss',  enemy: 'morhild',        label: 'Endkampf: Morhild Aschgebein (Nekromanten)' }
  ];

  var START_HP = 25;
  var PRICE  = { 1: 5, 2: 9, 3: 15, 4: 22 };
  var UPCOST = { 1: 20, 2: 30, 3: 44, 4: 60 };
  var UPSTEP = 5;

  G.AKDATA = {
    FACTIONS: FACTIONS, KEYWORDS: KEYWORDS, LOCATIONS: LOCATIONS,
    VCHAINS: VCHAINS, SBCHAIN: SBCHAIN,
    CARDS: CARDS, HEROES: HEROES, ENEMIES: ENEMIES,
    EVENTS: EVENTS, SHOPS: SHOPS, STEPS: STEPS,
    EQ_SETS: EQ_SETS, ELEM_REACTIONS: ELEM_REACTIONS,
    PRICE: PRICE, UPCOST: UPCOST, UPSTEP: UPSTEP, START_GOLD: 20, START_HP: START_HP
  };
})(typeof window !== 'undefined' ? window : global);
