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
    fahrende: { id: 'fahrende', name: 'Fahrende',           elem: 'Luft',       color: '#c79b57', mech: 'Vorzeichen & Weglos',  desc: 'Reisende, Späher und Barden der Straßen: Kartenzug, Beweglichkeit zwischen Reihen und Wind-Tempo.' },
    gilde:    { id: 'gilde',    name: 'Gilde & Zahlhaus',   elem: 'Stahl',      color: '#bfa460', mech: 'Vertrag & Pfand',      desc: 'Kaufleute, Kontorwächter und Geldverleiher: Asche auf Kredit (Pfand) und Kartenvorteil durch Verträge.' },
    kult:     { id: 'kult',     name: 'Gütige Hände',       elem: 'Blut',       color: '#9e3a48', mech: 'Hingabe & Unterwandert', desc: 'Verborgener Blut-Kult: heimliche Mitglieder, Blutopfer für starke Effekte und Lebensentzug.' },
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
    vorzeichen:  { name: 'Vorzeichen',  desc: 'Beim Ausspielen: Ziehe 1 Karte; hast du danach 5 oder mehr Handkarten, erhält ein eigenes Wesen +1/+0 bis Zugende.' },
    weglos:      { name: 'Weglos',      desc: 'Ignoriert nachteilige Ortswirkungen und darf die Reihe wechseln, ohne den Angriff für diesen Zug zu verlieren.' },
    vertrag:     { name: 'Vertrag',     desc: 'Wenn du in diesem Zug bereits mindestens 2 Karten gespielt hast, ziehe 1 Karte.' },
    pfand:       { name: 'Pfand',       desc: 'Du erhältst sofort +2 Asche; zu Beginn deines nächsten Zuges zahlst du 1 Asche Zins (sonst −2 Leben).' },
    hingabe:     { name: 'Hingabe',     desc: 'Blutopfer beim Ausspielen: Kostet 2 eigenes Leben für überdurchschnittliche Stärke oder Effekte.' },
    unterwandert:{ name: 'Unterwandert',desc: 'Verborgener Kultist: Fällt dieses Wesen, erhältst du +2 Leben und dein Gegner +1 Korruption.' },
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
  LOCATIONS.duesterwald = [
    { id: 'dichter_nebel', place: 'Düsterwald', name: 'Dichter Nebel', kind: 'beides',
      text: 'Wesen mit Eis/Wasser erhalten +0/+1. Wesen ohne Schweben, Schleier, Fernsicht oder Eis/Wasser erhalten −1/+0.', art: 'loc_duesterwald' },
    { id: 'hexenkreis', place: 'Düsterwald', name: 'Alter Baumkreis', kind: 'bezahlt', paid: { ash: 1, label: 'Baumkreis (1 Asche → 1 Karte)' },
      text: 'Bezahlt (1 Asche): Ziehe 1 Karte. Bei Luft oder Erde erhält ein eigenes Wesen +0/+1 bis Zugende.', art: 'loc_hexenhuette' },
    { id: 'obsidianufer', place: 'Obsidiansee', name: 'Obsidianufer', kind: 'vorteil',
      text: 'Zu Beginn des eigenen Zuges: Kontrollierst du ein Wesen mit Luft oder Eis/Wasser, erhältst du +1 Leben.', art: 'loc_obsidiansee' }
  ];
  LOCATIONS.kreuzung = [
    { id: 'hafenhandel', place: 'Berum · Docks', name: 'Hafenhandel', kind: 'bezahlt', paid: { ash: 1, label: 'Hafenhandel (1 Asche → 1 Karte)' },
      text: 'Bezahlt (1 Asche): Ziehe 1 Karte. Bei Stahl erhältst du +1 Asche zurück (einmal pro Zug).', art: 'loc_berum_docks' },
    { id: 'salziger_wind', place: 'Berum · Zentralplatz', name: 'Salziger Wind', kind: 'beides',
      text: 'Wesen mit Luft oder Schweben erhalten +1/+0. Wesen mit Feuer erhalten −1/+0.', art: 'loc_berum_platz' },
    { id: 'wilder_wal_ort', place: 'Gasthaus zum Wilden Wal', name: 'Würfeltisch im Wal', kind: 'bezahlt', paid: { hp: 1, label: 'Einsatz (1 Leben → +1 Asche)' },
      text: 'Bezahlt (1 Leben): Erhalte +1 Asche für diesen Zug (bei Schatten +2 Asche).', art: 'loc_wilder_wal' }
  ];
  LOCATIONS.palast = [
    { id: 'stadttor_zoll', place: 'Aschenstadt · Markt', name: 'Zoll am Stadttor', kind: 'nachteil',
      text: 'Die erste Karte jedes Zuges mit Grundkosten 4 oder mehr kostet 1 Asche mehr. Stahl- und Feuer-Wesen erhalten +0/+1.', art: 'loc_markt' },
    { id: 'ratskammer_ort', place: 'Aschenstadt · Palast', name: 'Ratskammer der Krone', kind: 'vorteil',
      text: 'Zu Beginn des eigenen Zuges: Kontrollierst du mindestens 2 Wesen, erhält dein stärkstes Wesen +1/+0 bis Zugende.', art: 'loc_ratskammer' },
    { id: 'katakomben_blut', place: 'Katakomben unter Aschenstadt', name: 'Verborgener Blutkreis', kind: 'beides',
      text: 'Wesen mit Blut erhalten +1/+0. Licht-Wesen erhalten +0/+1.', art: 'loc_katakomben' }
  ];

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

    /* ==================== FAHRENDE (Luft · 11 Karten) ==================== */
    windlaeufer: mk({ id: 'windlaeufer', name: 'Windläufer', short: 'Windläufer', type: 'person', sub: 'mensch', fac: 'fahrende', rar: 1, cost: 1, atk: 1, def: 2, kw: ['weglos', 'vorstoss'], art: 'fahrende_windlaeufer',
      text: 'Weglos. Vorstoß.', flavor: 'Kein Schlagbaum steht so breit wie der Wind.' }),
    fahrender_spaeher: mk({ id: 'fahrender_spaeher', name: 'Straßenspäher', short: 'Späher', type: 'person', sub: 'mensch', fac: 'fahrende', rar: 1, cost: 2, atk: 2, def: 2, kw: ['fernkampf', 'vorzeichen'], art: 'fips',
      text: 'Fernkampf. Vorzeichen.', flavor: 'Er kennt den Regen, bevor die Wolke die Hügel erreicht.' }),
    kartenlegerin: mk({ id: 'kartenlegerin', name: 'Kartenlegerin', short: 'Legerin', type: 'person', sub: 'mensch', fac: 'fahrende', rar: 2, cost: 2, atk: 1, def: 3, kw: ['vorzeichen'], art: 'morwen',
      text: 'Vorzeichen. Beim Ausspielen: Heile 1 Leben.', onPlay: [['heal', 1]], flavor: '„Die erste Karte nennt den Weg. Die zweite den Preis.“' }),
    seiltaenzer: mk({ id: 'seiltaenzer', name: 'Seiltänzer', short: 'Seiltänzer', type: 'person', sub: 'mensch', fac: 'fahrende', rar: 1, cost: 2, atk: 2, def: 2, kw: ['schweben', 'vorstoss'], art: 'ailsa',
      text: 'Schweben. Vorstoß.', flavor: 'Wer unten wartet, schlägt ins Leere.' }),
    wagenfuehrer: mk({ id: 'wagenfuehrer', name: 'Wagenführer', short: 'Wagenführer', type: 'person', sub: 'mensch', fac: 'fahrende', rar: 2, cost: 3, atk: 2, def: 4, kw: ['schildwall', 'weglos'], art: 'hannes',
      text: 'Schildwall. Weglos.', flavor: 'Im Kreis gestellt, ersetzt ein Planwagen jede Stadtmauer.' }),
    sturmfalke: mk({ id: 'sturmfalke', name: 'Sturmfalke', short: 'Sturmfalke', type: 'person', sub: 'tier', fac: 'fahrende', rar: 2, cost: 3, atk: 3, def: 2, kw: ['schweben', 'aufbruch'], art: 'elfenwacht',
      text: 'Schweben. Aufbruch.', flavor: 'Sein Schatten fällt erst, wenn die Krallen schon greifen.' }),
    geschichtenerzaehler: mk({ id: 'geschichtenerzaehler', name: 'Geschichtenerzähler', short: 'Erzähler', type: 'person', sub: 'mensch', fac: 'fahrende', rar: 2, cost: 3, atk: 2, def: 3, kw: ['vorzeichen'], art: 'goldkehle',
      text: 'Vorzeichen. Beim Ausspielen: Alle eigenen Wesen erhalten +1/+0 bis Zugende.', onPlay: [['tempBuffAll', 1, 0]], flavor: 'Am Feuer wächst jeder Mut um eine Handbreit.' }),
    falkner_fahrende: mk({ id: 'falkner_fahrende', name: 'Wald-Falkner', short: 'Falkner', type: 'person', sub: 'mensch', fac: 'fahrende', rar: 3, cost: 4, atk: 3, def: 4, kw: ['fernsicht', 'deckung', 'vorzeichen'], art: 'tarsa',
      text: 'Fernsicht. Deckung. Vorzeichen.', flavor: 'Zwei Augen im Laub, zwei über den Wipfeln.' }),
    rueckenwind: mk({ id: 'rueckenwind', name: 'Rückenwind', short: 'Rückenwind', type: 'geruecht', fac: 'fahrende', rar: 1, cost: 1, n: 2, tgt: 'own', art: 'schriftrolle',
      text: 'Eigenes Wesen erhält +{n}/+1 bis Zugende. Ziehe 1 Karte.', onPlay: [['tempBuff', 'n', 1], ['draw', 1]], flavor: 'Ein guter Wind spart eine halbe Tagesreise.' }),
    sturmboee: mk({ id: 'sturmboee', name: 'Sturmböe', short: 'Sturmböe', type: 'zeichen', fac: 'fahrende', rar: 2, cost: 2, n: 2, tgt: 'enemy', art: 'waldphiole',
      text: 'Fügt einem gegn. Wesen {n} Schaden zu. Ziehe 1 Karte.', onPlay: [['pdmg', 'n'], ['draw', 1]], flavor: 'Was nicht wurzelt, weicht.' }),
    windstiefel: mk({ id: 'windstiefel', name: 'Windstiefel', short: 'Windstiefel', type: 'ausruestung', fac: 'fahrende', rar: 2, cost: 2, eqCost: 1, eqAtk: 1, eqDef: 1, eqKw: ['schweben'], eqSet: 'fahrende_wind', art: 'eq_windstiefel',
      text: 'Ausrüsten 1. Träger erhält +1/+1 und Schweben.', flavor: 'Die Sohlen kennen keinen Schlamm.' }),
    glutarmbrust_eq: mk({ id: 'glutarmbrust_eq', name: 'Reise-Armbrust', short: 'Armbrust', type: 'ausruestung', fac: 'fahrende', rar: 2, cost: 2, eqCost: 1, eqAtk: 2, eqDef: 0, eqKw: ['fernkampf'], eqSet: 'fahrende_wind', art: 'eq_glutarmbrust',
      text: 'Ausrüsten 1. Träger erhält +2/+0 und Fernkampf.', flavor: 'Gespannt am Sattel, gelöst im Ritt.' }),

    /* ==================== GILDE & ZAHLHAUS (Stahl · 12 Karten) ==================== */
    schuldschein_bote: mk({ id: 'schuldschein_bote', name: 'Kontor-Bote', short: 'Bote', type: 'person', sub: 'mensch', fac: 'gilde', rar: 1, cost: 1, atk: 1, def: 2, kw: ['vertrag'], art: 'oke',
      text: 'Vertrag (bei 2+ gespielten Karten im Zug: ziehe 1 Karte).', flavor: 'Zwei Siegel am selben Tag bedeuten doppelten Lohn.' }),
    kontorwaechter: mk({ id: 'kontorwaechter', name: 'Kontorwächter', short: 'Kontorwacht', type: 'person', sub: 'mensch', fac: 'gilde', rar: 1, cost: 2, atk: 2, def: 3, kw: ['schildwall'], art: 'gilde_kontorwaechter',
      text: 'Schildwall.', flavor: 'Er fragt nicht nach Namen, nur nach der Quittung.' }),
    zollpruefer: mk({ id: 'zollpruefer', name: 'Zollprüfer', short: 'Zollprüfer', type: 'person', sub: 'mensch', fac: 'gilde', rar: 1, cost: 2, atk: 2, def: 2, kw: ['zoll', 'vertrag'], art: 'anselm',
      text: 'Zoll. Vertrag.', flavor: 'Jede Kiste hat ein Gewicht — und eine Gebühr.' }),
    pfandleiher: mk({ id: 'pfandleiher', name: 'Pfandleiher', short: 'Pfandleiher', type: 'person', sub: 'mensch', fac: 'gilde', rar: 2, cost: 2, atk: 2, def: 3, kw: ['pfand'], art: 'kragenherr',
      text: 'Pfand (+2 Asche jetzt; nächster Zug −1 Asche Zins).', flavor: '„Nehmt heute, was ihr braucht. Morgen reden wir über den Aufschlag.“' }),
    hafenmeister: mk({ id: 'hafenmeister', name: 'Hafenmeister', short: 'Hafenmeister', type: 'person', sub: 'mensch', fac: 'gilde', rar: 2, cost: 3, atk: 2, def: 4, kw: ['wacht', 'vertrag'], art: 'fenwick',
      text: 'Wacht. Vertrag.', flavor: 'Kein Kiel verlässt Berum ohne seinen Federstrich.' }),
    kontor_armbrust: mk({ id: 'kontor_armbrust', name: 'Speicher-Schütze', short: 'Schütze', type: 'person', sub: 'mensch', fac: 'gilde', rar: 2, cost: 3, atk: 3, def: 2, kw: ['fernkampf', 'deckung'], art: 'brannoc',
      text: 'Fernkampf. Deckung.', flavor: 'Vom Speicherbalken sieht man jeden Dieb zuerst.' }),
    eintreiber_gilde: mk({ id: 'eintreiber_gilde', name: 'Zins-Eintreiber', short: 'Eintreiber', type: 'person', sub: 'mensch', fac: 'gilde', rar: 2, cost: 4, atk: 4, def: 4, kw: ['durchbruch'], art: 'lothar_brem',
      text: 'Durchbruch. Beim Ausspielen: Gegner erhält Schuld 1.', onPlay: [['debt', 1]], flavor: 'Wenn das Buch sich schließt, bleibt nichts offen.' }),
    zahlmeister: mk({ id: 'zahlmeister', name: 'Oberzahlmeister', short: 'Zahlmeister', type: 'person', sub: 'mensch', fac: 'gilde', rar: 3, cost: 4, atk: 3, def: 5, kw: ['wacht', 'vertrag'], art: 'beraterin',
      text: 'Wacht. Vertrag. Beim Ausspielen: Erhalte 1 Asche.', onPlay: [['ash', 1]], flavor: 'Gold gewinnt keine Schlacht. Es kauft die bessere.' }),
    kreditbrief: mk({ id: 'kreditbrief', name: 'Kreditbrief', short: 'Kreditbrief', type: 'geruecht', fac: 'gilde', rar: 1, cost: 1, kw: ['pfand'], art: 'muenze',
      text: 'Pfand (+2 Asche jetzt; nächster Zug −1 Asche Zins). Ziehe 1 Karte.', onPlay: [['draw', 1]], flavor: 'Unterschrieben in Eile, bezahlt mit Geduld.' }),
    handelsvertrag: mk({ id: 'handelsvertrag', name: 'Handelsvertrag', short: 'Vertrag', type: 'zeichen', fac: 'gilde', rar: 2, cost: 2, n: 2, kw: ['vertrag'], art: 'siegelband',
      text: 'Ziehe {n} Karten. Vertrag.', onPlay: [['draw', 'n']], flavor: 'Beide Seiten lächeln — ein Zeichen, dass jemand sich verrechnet hat.' }),
    messinghammer: mk({ id: 'messinghammer', name: 'Kontor-Kriegshammer', short: 'Hammer', type: 'ausruestung', fac: 'gilde', rar: 2, cost: 2, eqCost: 1, eqAtk: 2, eqDef: 1, eqKw: ['durchbruch'], eqSet: 'gilde_messing', art: 'eq_kriegshammer',
      text: 'Ausrüsten 1. Träger erhält +2/+1 und Durchbruch.', flavor: 'Geeicht auf ein halbes Pfund — und einen ganzen Schädel.' }),
    kontorpanzer: mk({ id: 'kontorpanzer', name: 'Messing-Brustpanzer', short: 'Brustpanzer', type: 'ausruestung', fac: 'gilde', rar: 2, cost: 2, eqCost: 1, eqAtk: 0, eqDef: 3, eqKw: ['wacht'], eqSet: 'gilde_messing', art: 'eq_brust_gold',
      text: 'Ausrüsten 1. Träger erhält +0/+3 und Wacht.', flavor: 'Schwer genug für den Hafen, fein genug für das Kontor.' }),

    /* ==================== GÜTIGE HÄNDE · GEHEIMKULT (Blut · 11 Karten) ==================== */
    stiller_helfer: mk({ id: 'stiller_helfer', name: 'Stiller Helfer', short: 'Helfer', type: 'person', sub: 'mensch', fac: 'kult', rar: 1, cost: 1, atk: 1, def: 2, kw: ['unterwandert'], art: 'lene',
      text: 'Unterwandert (beim Ableben: +2 Leben, Gegner +1 Korruption).', flavor: 'Er trägt Suppe in die Gassen — und das rote Zeichen unterm Hemd.' }),
    blutdiener_kult: mk({ id: 'blutdiener_kult', name: 'Blutdiener', short: 'Blutdiener', type: 'person', sub: 'mensch', fac: 'kult', rar: 1, cost: 2, atk: 3, def: 3, kw: ['zehrung', 'hingabe'], art: 'blutdiener',
      text: 'Zehrung. Hingabe (−2 eigenes Leben beim Ausspielen).', flavor: 'Wer sein eigenes Blut gibt, fürchtet kein fremdes Schwert.' }),
    keller_akolyth: mk({ id: 'keller_akolyth', name: 'Katakomben-Akolyth', short: 'Akolyth', type: 'person', sub: 'mensch', fac: 'kult', rar: 1, cost: 2, atk: 2, def: 2, kw: ['unterwandert', 'zehrung'], art: 'daemonin1',
      text: 'Unterwandert. Zehrung.', flavor: 'Unter jedem Pflasterstein hört jemand mit.' }),
    blutprediger: mk({ id: 'blutprediger', name: 'Blutprediger', short: 'Prediger', type: 'person', sub: 'mensch', fac: 'kult', rar: 2, cost: 3, atk: 2, def: 3, kw: ['hingabe'], art: 'vaelis',
      text: 'Hingabe (−2 Leben). Beim Ausspielen: Ziehe 2 Karten.', onPlay: [['draw', 2]], flavor: '„Die Hände nehmen nur, was euch ohnehin zu schwer ist.“' }),
    schleier_schwester: mk({ id: 'schleier_schwester', name: 'Schleier-Schwester', short: 'Schwester', type: 'person', sub: 'mensch', fac: 'kult', rar: 2, cost: 3, atk: 3, def: 2, kw: ['schleier', 'unterwandert'], art: 'cerise',
      text: 'Schleier. Unterwandert.', flavor: 'Man erinnert sich an ihre Güte, nie an ihr Gesicht.' }),
    opferwaechter: mk({ id: 'opferwaechter', name: 'Opferwächter', short: 'Opferwächter', type: 'person', sub: 'mensch', fac: 'kult', rar: 2, cost: 3, atk: 2, def: 5, kw: ['schildwall', 'zehrung'], art: 'daemonin3',
      text: 'Schildwall. Zehrung.', flavor: 'Niemand verlässt den Kreis vor dem letzten Tropfen.' }),
    roter_kelchtraeger: mk({ id: 'roter_kelchtraeger', name: 'Roter Kelchträger', short: 'Kelchträger', type: 'person', sub: 'mensch', fac: 'kult', rar: 3, cost: 4, atk: 4, def: 4, kw: ['zehrung', 'hingabe'], art: 'blutdiener',
      text: 'Zehrung. Hingabe (−2 Leben). Beim Ausspielen: Alle eigenen Wesen +1/+0.', onPlay: [['buffAll', 1, 0]], flavor: 'Ein Schluck bindet fester als jeder Schwur.' }),
    blutschwur: mk({ id: 'blutschwur', name: 'Blutschwur', short: 'Blutschwur', type: 'geruecht', fac: 'kult', rar: 1, cost: 1, kw: ['hingabe'], art: 'eq_kussphiole',
      text: 'Hingabe (−2 Leben). Ziehe 2 Karten.', onPlay: [['draw', 2]], flavor: 'Mit Tinte bricht man Verträge. Mit Blut nicht.' }),
    aderlass: mk({ id: 'aderlass', name: 'Aderlass', short: 'Aderlass', type: 'zeichen', fac: 'kult', rar: 2, cost: 2, n: 3, tgt: 'enemy', art: 'eq_aschesalbe',
      text: 'Fügt einem gegn. Wesen {n} Schaden zu und heilt 2 Leben.', onPlay: [['pdmg', 'n'], ['heal', 2]], flavor: 'Was dir fehlt, wärmt die Hände.' }),
    blutkutte: mk({ id: 'blutkutte', name: 'Kult-Gewand', short: 'Kult-Gewand', type: 'ausruestung', fac: 'kult', rar: 2, cost: 2, eqCost: 1, eqAtk: 1, eqDef: 2, eqKw: ['zehrung'], eqSet: 'kult_blut', art: 'eq_blutkutte',
      text: 'Ausrüsten 1. Träger erhält +1/+2 und Zehrung.', flavor: 'Schwarz für die Straße, rot auf der Innenseite.' }),
    kultmaske: mk({ id: 'kultmaske', name: 'Kapuzenmaske', short: 'Maske', type: 'ausruestung', fac: 'kult', rar: 2, cost: 2, eqCost: 1, eqAtk: 2, eqDef: 0, eqKw: ['schleier'], eqSet: 'kult_blut', art: 'eq_kultmaske',
      text: 'Ausrüsten 1. Träger erhält +2/+0 und Schleier.', flavor: 'Hinter derselben Maske steht jeder Nachbar.' }),

    /* ==================== ZWEIFRAKTIONS-KOMBOS (6 Karten) ==================== */
    grabesschuld: mk({ id: 'grabesschuld', name: 'Grabesschuld', short: 'Grabesschuld', type: 'zeichen', fac: 'nekro', comboFacs: ['nekro', 'gasse'], rar: 2, cost: 2, tgt: 'enemy', art: 'siegelband',
      text: 'Kombo (Nekro + Gasse): Gegnerisches Wesen +1 Verfall, Gegner erhält Schuld 1. Bei Schuld > 0 oder eigenem Schatten-Wesen: ziehe 1 Karte.', onPlay: [['verfall', 1], ['debt', 1], ['comboDraw', 'gasse']], flavor: 'Der Tod tilgt keine Schulden. Er wechselt nur den Gläubiger.' }),
    zoll_sold: mk({ id: 'zoll_sold', name: 'Söldner-Zöllner', short: 'Zöllner', type: 'person', sub: 'mensch', fac: 'krone', comboFacs: ['krone', 'soeldner'], rar: 2, cost: 3, atk: 3, def: 3, kw: ['zoll', 'sold'], art: 'varus',
      text: 'Kombo (Haus Vael + Söldner): Zoll. Sold. Beim Ausspielen: Kontrollierst du ein Stahl-Wesen, erhält dieses Wesen +1/+1.', onPlay: [['comboBuffSelf', 'soeldner', 1, 1]], flavor: 'Der Zoll zahlt den Sold — und der Sold treibt den Zoll ein.' }),
    glocken_rueckhalt: mk({ id: 'glocken_rueckhalt', name: 'Dorf-Glöcknerin', short: 'Glöcknerin', type: 'person', sub: 'mensch', fac: 'tempel', comboFacs: ['tempel', 'rat'], rar: 2, cost: 3, atk: 2, def: 4, kw: ['wacht', 'rueckhalt'], art: 'tempelstimme',
      text: 'Kombo (Glocke + Dorfrat): Wacht. Rückhalt. Beim Ausspielen: Reinigung 2, heile 2 Leben; bei eigenem Erde-Wesen erhalten alle eigenen Wesen +0/+1.', onPlay: [['reinigung', 2], ['heal', 2], ['comboBuffAll', 'rat', 0, 1]], flavor: 'Wenn die Dorfglocke klingt, rücken die Nachbarn enger.' }),
    nebel_wind: mk({ id: 'nebel_wind', name: 'Sturm-Nebelreiter', short: 'Sturmreiter', type: 'person', sub: 'mensch', fac: 'fahrende', comboFacs: ['fahrende', 'nebel'], rar: 2, cost: 3, atk: 2, def: 3, kw: ['schweben', 'vorzeichen'], art: 'nebelreiterin',
      text: 'Kombo (Fahrende + Nebelbund): Schweben. Vorzeichen. Kontrollierst du ein Eis/Wasser-Wesen: friere ein gegn. Wesen ein (Frost).', onPlay: [['comboFrost', 'nebel']], flavor: 'Wo der Wind den Nebel treibt, gefriert selbst der Atem.' }),
    schmuggler_vertrag: mk({ id: 'schmuggler_vertrag', name: 'Hafenschmuggler', short: 'Schmuggler', type: 'person', sub: 'mensch', fac: 'gilde', comboFacs: ['gilde', 'gasse'], rar: 2, cost: 2, atk: 2, def: 2, kw: ['vertrag', 'vorstoss'], art: 'kael',
      text: 'Kombo (Gilde + Gasse): Vertrag. Vorstoß. Beim Ausspielen: Gegner erhält Schuld 1; bei eigenem Schatten-Wesen ziehe 1 Karte.', onPlay: [['debt', 1], ['comboDraw', 'gasse']], flavor: 'Zwei Bücher im Kontor: eins für den Zoll, eins für die Nacht.' }),
    blut_verderbnis: mk({ id: 'blut_verderbnis', name: 'Blut-Nekromantin', short: 'Blutruferin', type: 'person', sub: 'mensch', fac: 'kult', comboFacs: ['kult', 'nekro'], rar: 2, cost: 3, atk: 3, def: 3, kw: ['zehrung', 'hingabe'], art: 'morhild',
      text: 'Kombo (Kult + Nekro): Zehrung. Hingabe (−2 Leben). Kontrollierst du ein Verderbnis-Wesen: erhält +1/+1 und Gegner +1 Korruption.', onPlay: [['comboBuffSelf', 'nekro', 1, 1], ['comboCorr', 'nekro', 1]], flavor: 'Frisches Blut weckt, was die Erde längst vergessen hatte.' }),

    /* ==================== SELTENE BENANNTE HELDEN (Nebenquest-Belohnungen · rar 4) ==================== */
    held_morwen: mk({ id: 'held_morwen', name: 'Morwen Nachtweyd', short: 'Morwen', type: 'person', sub: 'mensch', fac: 'fahrende', rar: 4, cost: 4, atk: 3, def: 5, kw: ['fernsicht', 'vorzeichen', 'weglos'], art: 'morwen',
      text: 'Fernsicht. Vorzeichen. Weglos. Beim Ausspielen: Ziehe 2 Karten und heile 2 Leben.', onPlay: [['draw', 2], ['heal', 2]], flavor: '„Ich sage nicht voraus, wer gewinnt. Nur, wer es bereut.“' }),
    held_kael: mk({ id: 'held_kael', name: 'Kael Morrow', short: 'Kael Morrow', type: 'person', sub: 'mensch', fac: 'gasse', rar: 4, cost: 4, atk: 4, def: 3, kw: ['schleier', 'vorstoss'], art: 'kael',
      text: 'Schleier. Vorstoß. Beim Ausspielen: Gegner erhält Schuld 2; ziehe 1 Karte.', onPlay: [['debt', 2], ['draw', 1]], flavor: 'Jede Mauer in Berum hat eine Tür, deren Schlüssel er trägt.' }),
    held_fenwick: mk({ id: 'held_fenwick', name: 'Meister Fenwick Hollar', short: 'Fenwick', type: 'person', sub: 'mensch', fac: 'gilde', rar: 4, cost: 4, atk: 3, def: 5, kw: ['vertrag', 'schildwall'], art: 'fenwick',
      text: 'Vertrag. Schildwall. Beim Ausspielen: Erhalte 2 Asche und ziehe 1 Karte.', onPlay: [['ash', 2], ['draw', 1]], flavor: 'Ein Handschlag von Fenwick gilt mehr als drei Kronensiegel.' }),
    held_varus: mk({ id: 'held_varus', name: 'Varus Hagen, Aschenwacht', short: 'Varus Hagen', type: 'person', sub: 'mensch', fac: 'krone', rar: 4, cost: 5, atk: 4, def: 5, kw: ['vorgriff', 'wacht', 'zoll'], art: 'varus',
      text: 'Vorgriff. Wacht. Zoll. Beim Ausspielen: Alle eigenen Wesen erhalten +1/+1.', onPlay: [['buffAll', 1, 1]], flavor: 'Am Pass kennt man seinen Namen — und weicht einen Schritt zurück.' }),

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
        gruftzombie: 3, skelett_bogen: 3, knochenwaechter: 3, seuchentraeger: 1,
        schattenkriegerin: 2, hauch_verfalls: 2, knochenhandschuh: 1,
        soeldnerin: 3, speerkaempferin: 2, ausbilder: 2, schildbrecher: 2,
        eisenschlag: 3, zweihaender: 1, beinschienen: 1,
        glutphiole: 1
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
    krypta_knochen: { id: 'krypta_knochen', name: 'Knochenschmiede',     smith: 'Krypta',  need: 2, bonus: { atk: 2, def: 0, kw: ['zehrung'] },    text: 'Set (2 · Knochen): +2/+0 und Zehrung.' },
    fahrende_wind:  { id: 'fahrende_wind',  name: 'Windläufer-Zeug',     smith: 'Brannoc', need: 2, bonus: { atk: 1, def: 1, kw: ['vorstoss'] },   text: 'Set (2 · Wind): +1/+1 und Vorstoß.' },
    gilde_messing:  { id: 'gilde_messing',  name: 'Kontor-Beschlag',     smith: 'Pell',    need: 2, bonus: { atk: 1, def: 2, kw: ['wacht'] },      text: 'Set (2 · Gilde): +1/+2 und Wacht.' },
    kult_blut:      { id: 'kult_blut',      name: 'Blutweihe-Ornat',     smith: 'Kult',    need: 2, bonus: { atk: 2, def: 1, kw: ['zehrung'] },    text: 'Set (2 · Blut): +2/+1 und Zehrung.' }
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
      deck: { nebelkind: 3, nebellaeufer: 2, nebelreiterin: 1, frostgeist: 1, nebelpakt: 2, eisbann: 1, spiegeltrank: 2, reisender: 8, geruecht: 2, wein: 2 }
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
    },

    /* ---- GEBIET II: DÜSTERWALD (8 Begegnungen inkl. Elite & Boss Hella) ---- */
    fahrende_trupp: {
      id: 'fahrende_trupp', name: 'Fahrende Wegelagerer', sub: 'Fahrende · Luft', fac: 'fahrende', art: 'fahrende_windlaeufer',
      hp: 25, gold: 16, aggr: 0.58, loc: 'duesterwald',
      quote: '„Wer durch den Wald zieht, zahlt mit einer Geschichte — oder mit seinem Stapel.“',
      deck: { windlaeufer: 4, fahrender_spaeher: 3, seiltaenzer: 3, kartenlegerin: 2, wagenfuehrer: 2, rueckenwind: 3, sturmboee: 2, reisender: 3, wein: 2 }
    },
    nebelrudel: {
      id: 'nebelrudel', name: 'Nebelrudel', sub: 'Nebelbund & Tiere', fac: 'nebel', art: 'russwolf',
      hp: 25, gold: 17, aggr: 0.65, loc: 'duesterwald',
      quote: 'Im kalten Dunst jagen Wölfe und Nebelgeister Seite an Seite.',
      deck: { junger_russwolf: 4, russwolf: 3, nebelkind: 3, nebellaeufer: 3, sturmfalke: 2, nebelbogen: 2, eisbann: 2, spiegeltrank: 2, reisender: 3 }
    },
    elfenwacht_duell: {
      id: 'elfenwacht_duell', name: 'Wächter im Dickicht', sub: 'Nebelbund · Eis/Wasser', fac: 'nebel', art: 'elfenwacht',
      hp: 25, gold: 18, aggr: 0.52, loc: 'duesterwald',
      quote: '„Der Wald vergisst keinen Schritt. Kehrt um, solange ihr den Pfad noch seht.“',
      deck: { nebelkind: 3, nebellaeufer: 3, nebelbogen: 3, frostgeist: 2, nebelreiterin: 2, nebel_wind: 2, eisbann: 2, nebelpakt: 2, reisender: 3, wein: 2 }
    },
    gorm_kettler: {
      id: 'gorm_kettler', name: 'Gorm Kettler', sub: 'Söldner · Stahl', fac: 'soeldner', art: 'gorm',
      hp: 25, gold: 20, aggr: 0.60, loc: 'duesterwald',
      quote: '„Im Wald zählt kein Adel. Nur wer zuletzt noch steht.“',
      deck: { soeldnerin: 3, speerkaempferin: 3, lanzen_flanke: 3, ausbilder: 2, schildbrecher: 2, eisenschlag: 2, beinschienen: 2, zweihaender: 1, reisender: 4, wein: 2 }
    },
    glashexe_elite: {
      id: 'glashexe_elite', name: 'Die Glashexe', sub: 'Elite · Nebelbund & Monster', fac: 'nebel', art: 'glashexe',
      hp: 25, gold: 28, aggr: 0.58, loc: 'duesterwald', elite: true,
      specialRule: { id: 'elite_schleier', name: 'Schattenmantel', badge: 'Elite-Regel · Alle 3 Runden', text: 'Alle 3 Runden erhält ein Wesen der Glashexe Schleier bis Zugende.' },
      quote: '„Sie sammelt, was zerbricht. Schwerter, Versprechen, Leute.“',
      deck: { nebelkind: 3, frostgeist: 3, nebelbogen: 3, eisweberin: 2, nebel_wind: 2, eisbann: 2, spiegeltrank: 2, nebelklinge: 1, nebelamulett: 1, reisender: 3, wein: 2 }
    },
    kult_wald: {
      id: 'kult_wald', name: 'Verborgener Waldzirkel', sub: 'Gütige Hände (Kult) · Blut', fac: 'kult', art: 'blutdiener',
      hp: 25, gold: 21, aggr: 0.56, loc: 'duesterwald',
      quote: '„Ihr habt die Kapelle gefunden. Niemand verlässt sie ohne das Zeichen der Hände.“',
      deck: { stiller_helfer: 4, blutdiener_kult: 3, keller_akolyth: 3, blutprediger: 2, schleier_schwester: 2, blutschwur: 2, aderlass: 2, blutkutte: 1, reisender: 3, wein: 2 }
    },
    ailsa_wind: {
      id: 'ailsa_wind', name: 'Ailsa, Windläuferin', sub: 'Fahrende · Luft', fac: 'fahrende', art: 'ailsa',
      hp: 25, gold: 22, aggr: 0.60, loc: 'duesterwald',
      quote: '„Versucht ruhig, mich zu stellen. Ich bin längst drei Schritte weiter.“',
      deck: { windlaeufer: 3, fahrender_spaeher: 3, seiltaenzer: 3, sturmfalke: 3, geschichtenerzaehler: 2, falkner_fahrende: 2, rueckenwind: 3, sturmboee: 2, windstiefel: 1, glutarmbrust_eq: 1, wein: 1 }
    },
    hella_boss: {
      id: 'hella_boss', name: 'Hella, Frau im Wald', sub: 'Boss · Nebelbund · Eis/Wasser', fac: 'nebel', art: 'hella',
      hp: 25, gold: 35, aggr: 0.55, loc: 'duesterwald', boss: true,
      specialRule: { id: 'hella_nebelspiegel', name: 'Nebelspiegel', badge: 'Boss-Regel · Alle 2 Runden', text: 'Alle 2 Runden legt Hella zu Beginn ihres Zuges Frost auf ein bereites Spieler-Wesen (sonst zieht sie 1 Karte).' },
      quote: '„Der Wald verlangt keinen Dank. Er verlangt nur, was ihm zusteht.“',
      deck: { nebelkind: 3, nebellaeufer: 3, nebelreiterin: 2, frostgeist: 3, eisweberin: 2, nebelbogen: 2, nebel_wind: 2, eisbann: 2, nebelpakt: 2, nebelklinge: 1, nebelamulett: 1, wein: 1 }
    },

    /* ---- GEBIET III: KREUZUNG / BERUM (8 Begegnungen inkl. Elite & Boss Lothar Brem) ---- */
    berum_schmuggler: {
      id: 'berum_schmuggler', name: 'Fischmarkt-Schmuggler', sub: 'Schmuggler (Gasse) · Schatten', fac: 'gasse', art: 'taschendiebin',
      hp: 25, gold: 18, aggr: 0.62, loc: 'kreuzung',
      quote: '„Keine Fragen bei den Kisten, dann bleiben alle Finger heil.“',
      deck: { taschendiebin: 3, falschspieler: 3, pluenderer_gasse: 3, schmuggler_vertrag: 3, schuldeintreiber: 2, fluestern: 3, schuldbuch: 2, reisender: 3, wein: 2 }
    },
    fips_bande: {
      id: 'fips_bande', name: 'Fips Lerchenbande', sub: 'Fahrende · Luft', fac: 'fahrende', art: 'fips',
      hp: 25, gold: 19, aggr: 0.60, loc: 'kreuzung',
      quote: '„Ein schnelles Spiel am Hafen — wer blinzelt, verliert!“',
      deck: { windlaeufer: 3, fahrender_spaeher: 3, seiltaenzer: 3, kartenlegerin: 2, geschichtenerzaehler: 2, sturmfalke: 2, rueckenwind: 3, sturmboee: 2, reisender: 2, wein: 2 }
    },
    nessa_kuehn: {
      id: 'nessa_kuehn', name: 'Nessa Kühn', sub: 'Gasse · Schatten', fac: 'gasse', art: 'nessa',
      hp: 25, gold: 21, aggr: 0.58, loc: 'kreuzung',
      quote: '„Im Wilden Wal würfelt man nicht um Kupfer. Man würfelt um den nächsten Morgen.“',
      deck: { falschspieler: 3, pluenderer_gasse: 3, schuldeintreiber: 3, torbeobachterin: 2, schmuggler_vertrag: 2, fluestern: 3, schuldbuch: 2, kurtisane: 1, reisender: 3, wein: 2 }
    },
    hafenwache_berum: {
      id: 'hafenwache_berum', name: 'Hafenwache von Berum', sub: 'Gilde · Stahl', fac: 'gilde', art: 'gilde_kontorwaechter',
      hp: 25, gold: 22, aggr: 0.52, loc: 'kreuzung',
      quote: '„Frachtpapiere vorzeigen. Wer keine hat, zahlt in Stahl.“',
      deck: { schuldschein_bote: 3, kontorwaechter: 4, zollpruefer: 3, hafenmeister: 3, kontor_armbrust: 3, handelsvertrag: 2, messinghammer: 1, kontorpanzer: 1, reisender: 2, wein: 2 }
    },
    kael_elite: {
      id: 'kael_elite', name: 'Kael Morrows Kapercrew', sub: 'Elite · Schmuggler & Gilde', fac: 'gasse', art: 'kael',
      hp: 25, gold: 30, aggr: 0.64, loc: 'kreuzung', elite: true,
      specialRule: { id: 'elite_vorhut', name: 'Vorhut', badge: 'Elite-Regel · Zug 1', text: 'Kael Morrows Mannschaft startet in Zug 1 mit +1 Asche und +1 Handkarte.' },
      quote: '„Zu langsam für die Docks, zu ehrlich für Berum.“',
      deck: { pluenderer_gasse: 3, schmuggler_vertrag: 3, zollpruefer: 3, kontor_armbrust: 2, pfandleiher: 2, kreditbrief: 2, fluestern: 3, schuldbuch: 2, held_kael: 1, wein: 2, reisender: 1 }
    },
    zins_eintreiber_enc: {
      id: 'zins_eintreiber_enc', name: 'Kontor-Eintreiber', sub: 'Zahlhaus · Stahl', fac: 'gilde', art: 'kragenherr',
      hp: 25, gold: 23, aggr: 0.56, loc: 'kreuzung',
      quote: '„Jeder Kredit läuft ab. Heute ist euer Stichtag.“',
      deck: { schuldschein_bote: 3, kontorwaechter: 3, pfandleiher: 3, eintreiber_gilde: 3, zahlmeister: 2, kreditbrief: 3, handelsvertrag: 2, messinghammer: 1, kontorpanzer: 1, reisender: 3 }
    },
    kult_berum: {
      id: 'kult_berum', name: 'Unterwanderte Loge', sub: 'Gütige Hände (Kult) · Blut', fac: 'kult', art: 'cerise',
      hp: 25, gold: 24, aggr: 0.58, loc: 'kreuzung',
      quote: '„Hinter den Kontorbüchern von Berum tragen viele bereits das rote Band.“',
      deck: { stiller_helfer: 3, blutdiener_kult: 3, keller_akolyth: 3, blutprediger: 3, schleier_schwester: 2, opferwaechter: 2, blutschwur: 2, aderlass: 2, blutkutte: 1, kultmaske: 1, wein: 2 }
    },
    lothar_brem_boss: {
      id: 'lothar_brem_boss', name: 'Vater Lothar Brem', sub: 'Boss · Zahlhaus · Stahl', fac: 'gilde', art: 'lothar_brem',
      hp: 25, gold: 38, aggr: 0.56, loc: 'kreuzung', boss: true,
      specialRule: { id: 'brem_zins', name: 'Zinsfälligkeit', badge: 'Boss-Regel · Alle 2 Runden', text: 'Alle 2 Runden zu Beginn seines Zuges erhaltet ihr Schuld 1 und Brem erhält +1 Asche.' },
      quote: '„Macht ist nur eine geliehene Münze. Und mir gehört das Zahlhaus.“',
      deck: { schuldschein_bote: 3, kontorwaechter: 3, zollpruefer: 3, pfandleiher: 3, hafenmeister: 2, eintreiber_gilde: 3, zahlmeister: 2, kreditbrief: 2, handelsvertrag: 2, messinghammer: 1, kontorpanzer: 1 }
    },

    /* ---- GEBIET IV: ASCHENSTADT (Stadtmächte + verborgener Kult · 8 Begegnungen) ---- */
    stadtwache_nordtor: {
      id: 'stadtwache_nordtor', name: 'Aschenwacht am Nordtor', sub: 'Haus Vael · Feuer', fac: 'krone', art: 'varus',
      hp: 25, gold: 22, aggr: 0.56, loc: 'palast',
      quote: '„Niemand betritt Aschenstadt ungemustert. Zeigt eure Stärke.“',
      deck: { burgwache: 3, schildtraeger_vael: 3, schildwache: 3, schwertkaempfer: 3, zoll_sold: 2, zollreiter: 2, kronenbrand: 2, streitkolben: 1, reisender: 3, wein: 2 }
    },
    markt_syndikat: {
      id: 'markt_syndikat', name: 'Markt-Syndikat', sub: 'Gilde & Zahlhaus · Stahl', fac: 'gilde', art: 'beraterin',
      hp: 25, gold: 23, aggr: 0.55, loc: 'palast',
      quote: '„Der Große Markt gehört den Kontoren — nicht den Straßenläufern.“',
      deck: { schuldschein_bote: 3, kontorwaechter: 3, zollpruefer: 3, pfandleiher: 2, hafenmeister: 2, kontor_armbrust: 2, eintreiber_gilde: 2, zahlmeister: 2, handelsvertrag: 2, messinghammer: 1, kontorpanzer: 1, wein: 1 }
    },
    vessa_duell: {
      id: 'vessa_duell', name: 'Vessa, Dirnenwirtin', sub: 'Gasse · Rote Tür · Schatten', fac: 'gasse', art: 'vessa',
      hp: 25, gold: 24, aggr: 0.58, loc: 'palast',
      quote: '„Hinter der Roten Tür kostet ein Blick mehr als anderswo ein Schwert.“',
      deck: { falschspieler: 3, pluenderer_gasse: 3, schuldeintreiber: 3, kurtisane: 3, sabeth: 1, schmuggler_vertrag: 2, fluestern: 3, schuldbuch: 2, grabesschuld: 2, wein: 2 }
    },
    eld_tempel: {
      id: 'eld_tempel', name: 'Eld, Glöckner der Stadt', sub: 'Stille Glocke · Licht', fac: 'tempel', art: 'eld',
      hp: 25, gold: 25, aggr: 0.48, loc: 'palast',
      quote: '„Wer unreinen Herzens in die Stadt tritt, muss vor der Glocke bestehen.“',
      deck: { novizin: 3, glockenwaechter: 3, tempelwaechter_wall: 3, glocken_rueckhalt: 3, lichttraeger: 2, ilwe: 2, beichte: 2, geweihtes_licht: 2, silberschloss: 1, silberbrust: 1, reisender: 2 }
    },
    dorian_elite: {
      id: 'dorian_elite', name: 'Ser Dorian Faulk', sub: 'Elite · Haus Vael · Feuer', fac: 'krone', art: 'dorian',
      hp: 25, gold: 34, aggr: 0.62, loc: 'palast', elite: true,
      specialRule: { id: 'elite_sturm', name: 'Garde-Sturm', badge: 'Elite-Regel · Alle Züge', text: 'Alle gegnerischen Wesen mit Kosten ≤ 2 erhalten beim Ausspielen +1/+0 bis Zugende.' },
      quote: '„Ich kündige mich selten an. Das spart uns beiden eine Lüge.“',
      deck: { burgwache: 3, schildtraeger_vael: 3, schwertkaempfer: 3, zoll_sold: 3, wachposten: 2, grenzwaechter: 2, dorian: 2, kronenbrand: 2, streitkolben: 1, aschenkrone_eq: 1, glutring: 1, wein: 1 }
    },
    harn_palast: {
      id: 'harn_palast', name: 'Burgvogt Harn', sub: 'Haus Vael · Stadtgarde', fac: 'krone', art: 'harn',
      hp: 25, gold: 28, aggr: 0.56, loc: 'palast',
      quote: '„Ihr steht auf der Straße des Königs. Versucht, sie nicht schmutzig zu machen.“',
      deck: { burgwache: 3, schildtraeger_vael: 3, schildwache: 3, zoll_sold: 3, zollreiter: 2, grenzwaechter: 2, harn: 2, kronenbrand: 2, streitkolben: 1, aschenkrone_eq: 1, reisender: 2 }
    },
    spiegelnde_katakomben: {
      id: 'spiegelnde_katakomben', name: 'Die Spiegelnde', sub: 'Katakomben · Geheimkult-Schwelle', fac: 'kult', art: 'spiegelnde',
      hp: 25, gold: 28, aggr: 0.58, loc: 'palast',
      quote: '„Unter dem Tempel, unter der Burg, unter jedem Eid — dort warten die Hände.“',
      deck: { stiller_helfer: 3, blutdiener_kult: 3, keller_akolyth: 3, blutprediger: 2, schleier_schwester: 3, blut_verderbnis: 2, blutschwur: 2, aderlass: 2, blutkutte: 1, kultmaske: 1, wein: 2 }
    },
    vaelis_boss: {
      id: 'vaelis_boss', name: 'Mutter Vaelis', sub: 'Boss · Gütige Hände (Blut-Kult)', fac: 'kult', art: 'vaelis',
      hp: 25, gold: 45, aggr: 0.58, loc: 'palast', boss: true,
      specialRule: { id: 'vaelis_blutkreis', name: 'Blutkreis', badge: 'Boss-Regel · Opfer & Zehrung', text: 'Jedes gefallene Wesen heilt Vaelis +1 Leben. Alle 3 Runden opfert sie ihr schwächstes Wesen (ab 2 Wesen) und ruft einen 3/3 Blutdiener.' },
      quote: '„Die Stadt gehört dem Feuer nur bei Tag. In der Nacht gehören alle Hände uns.“',
      deck: { stiller_helfer: 3, blutdiener_kult: 3, keller_akolyth: 3, blutprediger: 3, schleier_schwester: 2, opferwaechter: 2, roter_kelchtraeger: 2, blut_verderbnis: 2, blutschwur: 2, aderlass: 2, blutkutte: 1, kultmaske: 1 }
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
    },
    /* ---- GEBIET II: DÜSTERWALD (Ereigniskette + Nebenquest) ---- */
    hildes_baum: {
      id: 'hildes_baum', title: 'Mutter Hildes Baum', place: 'Düsterwald · Alter Baum', art: 'loc_duesterwald',
      text: 'Am großen Baum im Düsterwald hängt eure Spur aus Unterorten bereits in den Zweigen. Mutter Hilde Rinn prüft euer Wort und bietet Gastrecht der Fahrenden.',
      choices: [
        { id: 'fahrende', label: 'Gastrecht der Fahrenden', desc: 'Wind und Wege teilen.', effect: 'Erhaltet Windläufer + Rückenwind · +8 Gold (Kette: Fahrende-Gunst)',
          res: 'Hilde knüpft ein ockerfarbenes Band an euren Mantel — die Straßen merken sich euren Namen.' },
        { id: 'nebel', label: 'Dem Wald lauschen', desc: 'Stille Pakte im Nebel.', effect: 'Erhaltet Nebel-Wind (Kombo) + 6 Gold (Kette: Wald-Pakt)',
          res: 'Zwischen den Wurzeln liegt eine kalte Klinge aus Nebel und Wind.' },
        { id: 'gold', label: 'Weiterziehen ohne Bund', desc: 'Unabhängig bleiben.', effect: '+16 Gold',
          res: 'Ihr nickt knapp und zieht weiter, den Beutel fester geschnürt.' }
      ]
    },
    vergessene_kapelle: {
      id: 'vergessene_kapelle', title: 'Die verborgene Kapelle', place: 'Düsterwald · Nebenzweig', art: 'loc_hexenhuette',
      text: 'Abseits des Pfads entdeckt ihr rote Zeichen in altem Stein — ein heimlicher Zirkel der Gütigen Hände. Die Seherin Morwen Nachtweyd bittet euch, die Spur zu sichern.',
      choices: [
        { id: 'morwen_quest', label: 'Morwens Auftrag annehmen', desc: 'Die Kult-Spur aufdecken (Nebenquest).', effect: 'Seltener Held: Morwen Nachtweyd (Legendär) in den Stapel · Kette: Kult-Spur',
          res: 'Morwen neigt den Kopf und legt ihre eigene Karte auf euren Stapel: „Sie reichen bis unter die Stadt.“' },
        { id: 'kult_schwur', label: 'Das rote Zeichen untersuchen', desc: 'Verbotenes Wissen der Hände.', effect: 'Erhaltet Blutdiener + Blutschwur · +10 Gold',
          res: 'Die Schrift brennt kurz in den Fingern — stark, doch ihr spürt kalte Blicke im Rücken.' }
      ]
    },
    /* ---- GEBIET III: KREUZUNG / BERUM (Ereigniskette + Nebenquest) ---- */
    wilder_wal_ev: {
      id: 'wilder_wal_ev', title: 'Würfel im Wilden Wal', place: 'Berum · Gasthaus zum Wilden Wal', art: 'loc_wilder_wal',
      text: 'Im Wilden Wal mischt Nessa Kühn die Becher, während Kontor-Agenten und Fahrende über eure Taten im Düsterwald flüstern.',
      choices: [
        { id: 'gilde_deal', label: 'Vertrag mit dem Kontor', desc: 'Sicheres Stahl-Bündnis.', effect: 'Erhaltet Handelsvertrag + Kontorwächter · +10 Gold (Kette: Gilde-Siegel)',
          res: 'Ein Messingsiegel drückt sich ins Wachs — in Berum öffnen sich Türen schneller.' },
        { id: 'schmuggler_deal', label: 'Mit den Schmugglern setzen', desc: 'Hoher Einsatz an den Docks.', effect: 'Erhaltet Hafenschmuggler (Kombo) + 14 Gold',
          res: 'Die Würfel fallen leise, und eine versteckte Kiste wandert in euren Besitz.' }
      ]
    },
    schmuggelkahn: {
      id: 'schmuggelkahn', title: 'Der Schmuggelkahn an den Docks', place: 'Berum · Docks bei Nacht', art: 'loc_berum_docks',
      text: 'Ein lautloser Kahn legt im Nebel an. Kael Morrow und Meister Fenwick streiten um eine versiegelte Kiste mit rotem Wachs — Lieferung für einen unbekannten Empfänger in Aschenstadt.',
      choices: [
        { id: 'kael_quest', label: 'Kael beim Abfangen helfen', desc: 'Nebenquest der Schleichwege.', effect: 'Seltener Held: Kael Morrow (Legendär) in den Stapel · +8 Gold',
          res: 'Kael grinst aus dem Schatten: „Wenn ihr nach Aschenstadt geht, braucht ihr jemanden, der die Hintertüren kennt.“' },
        { id: 'fenwick_quest', label: 'Die Kiste an Fenwick übergeben', desc: 'Nebenquest der Gilde.', effect: 'Seltener Held: Meister Fenwick Hollar (Legendär) in den Stapel · +8 Gold',
          res: 'Fenwick bricht das rote Siegel und erblasst: „Die Gütigen Hände finanzieren sich über Berum.“' }
      ]
    },
    /* ---- GEBIET IV: ASCHENSTADT (Ereigniskette Finale + Nebenquest) ---- */
    ratskammer_ev: {
      id: 'ratskammer_ev', title: 'Audienz in der Ratskammer', place: 'Aschenstadt · Palast', art: 'loc_ratskammer',
      text: 'Die Stadtmächte von Aschenstadt — Aschenwacht, Stille Glocke und die Kontore — beraten über die verschwundenen Bürger. Eure früheren Entscheidungen aus Unterorten, Düsterwald und Berum wiegen hier schwer.',
      choices: [
        { id: 'wache_bund', label: 'Mit der Aschenwacht vorgehen', desc: 'Ordnung und Stahl gegen die Unterwanderung.', effect: 'Erhaltet Söldner-Zöllner (Kombo) + Aschenkrone (Ausrüstung) · +12 Gold',
          res: 'Die Hauptleute salutieren knapp. Das Stadttor steht hinter euch.' },
        { id: 'glocke_bund', label: 'Mit der Stillen Glocke läutern', desc: 'Schutz und Reinigung gegen den Kult.', effect: 'Erhaltet Dorf-Glöcknerin (Kombo) + Silberharnisch · +12 Gold',
          res: 'Eld schlägt die kleine Handglocke an; ihr Klang legt sich schützend über euren Stapel.' }
      ]
    },
    katakomben_ev: {
      id: 'katakomben_ev', title: 'Flüstern in den Katakomben', place: 'Aschenstadt · Unter dem Tempel', art: 'loc_katakomben',
      text: 'Unter dem Pflaster von Aschenstadt öffnen sich rote Kerzenkreise. Hauptmann Varus Hagen wartet am Eingang — bereit, den verborgenen Kult der Gütigen Hände ein für alle Mal zu stellen.',
      choices: [
        { id: 'varus_quest', label: 'Mit Varus hinabsteigen', desc: 'Nebenquest der Aschenwacht.', effect: 'Seltener Held: Varus Hagen, Aschenwacht (Legendär) in den Stapel',
          res: 'Varus zieht die Klinge: „Zeigen wir Mutter Vaelis, dass Aschenstadt nicht dem Blut gehört.“' },
        { id: 'blut_relikt', label: 'Das Kult-Ornat an sich nehmen', desc: 'Feuer mit Blut bekämpfen.', effect: 'Erhaltet Blut-Nekromantin (Kombo) + Kult-Gewand · +15 Gold',
          res: 'Ihr nutzt die eigenen Mittel des Kults gegen seine Anführerin.' }
      ]
    }
  };

  /* Händler aller 4 Gebiete */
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
      equipBias: true, region: 'unterorten'
    },
    yara: {
      id: 'yara', keeper: 'Yara Dunkelquell', greeting: 'Kräuter, Geschichten und Karten der Straßen — sucht euch aus, was euch trägt.', name: 'Yaras Kräuterkarren', sub: 'Händlerin · Fahrende, Nebel & Dorfrat', art: 'tarsa',
      quote: '„Im Düsterwald überlebt, wer leicht reist und früh sieht.“',
      facs: ['fahrende', 'nebel', 'rat', 'n'], region: 'duesterwald'
    },
    brannoc: {
      id: 'brannoc', keeper: 'Brannoc', smith: true, unlockStep: 3, greeting: 'Waldstahl und geschärfte Karten — legt auf den Amboss, was besser werden soll.', name: 'Brannocs Waldschmiede', sub: 'Schmied · Ausrüstung, Fahrende & Stahl', art: 'brannoc',
      quote: '„Ein guter Schmied folgt den Straßen, nicht den Mauern.“',
      facs: ['fahrende', 'soeldner', 'rat', 'n'], equipBias: true, region: 'duesterwald'
    },
    fenwick_shop: {
      id: 'fenwick_shop', keeper: 'Meister Fenwick', greeting: 'Willkommen im Kontor von Berum. Solide Verträge, faire Preise.', name: 'Fenwicks Kontor', sub: 'Händler · Gilde, Fahrende & Neutral', art: 'fenwick',
      quote: '„Ein kluger Handel spart drei Kämpfe.“',
      facs: ['gilde', 'fahrende', 'n'], region: 'kreuzung'
    },
    pell: {
      id: 'pell', keeper: 'Pell Wurz', smith: true, unlockStep: 3, greeting: 'Verpfändeter Stahl und geschliffene Klingen — gegen gutes Gold werte ich auf.', name: 'Pells Pfandschmiede', sub: 'Schmied · Gilde, Gasse & Ausrüstung', art: 'kragenherr',
      quote: '„Alles hat einen Wert. Manches erst, wenn man es härtet.“',
      facs: ['gilde', 'gasse', 'soeldner', 'n'], equipBias: true, region: 'kreuzung'
    },
    kassian: {
      id: 'kassian', keeper: 'Kassian', smith: true, greeting: 'Der beste Stahl von Aschenstadt — und ein Amboss für eure stärksten Karten.', name: 'Kassians Waffenmarkt', sub: 'Waffenmeister & Schmied · Haus Vael, Stahl & Licht', art: 'kassian',
      quote: '„Für die Stadt oder gegen das Dunkel — guter Stahl fragt nicht.“',
      facs: ['krone', 'soeldner', 'tempel', 'gilde', 'n'], equipBias: true, region: 'aschenstadt'
    },
    vessa_shop: {
      id: 'vessa_shop', keeper: 'Vessa', unlockStep: 3, greeting: 'Tretet ein. Hinter der Roten Tür gibt es Karten, die kein Markt führt.', name: 'Vessas Salon', sub: 'Händlerin · Gasse, Blut-Kult & Seltenes', art: 'vessa',
      quote: '„Geheimnisse sind die einzige Währung, die nie an Wert verliert.“',
      facs: ['gasse', 'kult', 'nekro', 'nebel'], region: 'aschenstadt'
    }
  };
  SHOPS.maera.region = 'unterorten';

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

  var REGION_ORDER = ['unterorten', 'duesterwald', 'kreuzung', 'aschenstadt'];
  var REGIONS = {
    unterorten: {
      id: 'unterorten', num: 'I', name: 'Unterorten & Umland', sub: 'Dorf, Nebelpfad & Krypta', art: 'map_umland',
      hint: 'Startgebiet — 8 Begegnungen, 2 Händler, 2 Ereignisse.',
      shops: ['maera', 'branna'], steps: STEPS,
      road: 'M 71 11 Q 80 22, 86 32 Q 72 28, 58 30 Q 69 36, 70 48 Q 60 47, 49 40 Q 44 30, 48 20 Q 36 12, 25 17 Q 29 40, 48 84 Q 37 76, 28 67 Q 18 63, 12 52',
      marks: [
        { id: 'ev1',    kind: 'event', eventId: 'wolf_am_pfad',   step: 0, x: 71, y: 11, name: 'Der Wolf am Pfad', place: 'Unterorten' },
        { id: 'maera',  kind: 'shop',  shopId: 'maera',           step: -1, x: 78, y: 55, name: 'Maeras Schenke', place: 'Händlerin' },
        { id: 'f1',     kind: 'fight', enemy: 'taschendiebin',    step: 1, x: 86, y: 32, name: 'Gassenbande', place: 'Dorfweg' },
        { id: 'f2',     kind: 'fight', enemy: 'russwolf',         step: 2, x: 58, y: 30, name: 'Der Rußwolf', place: 'Nebelpfad' },
        { id: 'f3',     kind: 'fight', enemy: 'tamsin',           step: 3, x: 70, y: 48, name: 'Tamsin', place: 'Unterorten' },
        { id: 'ev2',    kind: 'event', eventId: 'wegkreuz',       step: 4, x: 49, y: 40, name: 'Am Wegkreuz', place: 'Kreuzung' },
        { id: 'branna', kind: 'shop',  shopId: 'branna',          step: -2, x: 63, y: 63, name: 'Brannas Schmiede', place: 'Schmiedin' },
        { id: 'f4',     kind: 'fight', enemy: 'jorina',           step: 5, x: 48, y: 20, name: 'Jorina', place: 'Nebelpfad' },
        { id: 'f5',     kind: 'fight', enemy: 'rika',             step: 6, x: 25, y: 17, name: 'Rika Stahl', place: 'Knochenfeld' },
        { id: 'f6',     kind: 'fight', enemy: 'edrik',            step: 7, x: 48, y: 84, name: 'Hauptmann Edrik', place: 'Stadttor' },
        { id: 'f7',     kind: 'fight', enemy: 'graumann',         step: 8, x: 28, y: 67, name: 'Graumann', place: 'Krypta-Vorhalle' },
        { id: 'boss',   kind: 'boss',  enemy: 'morhild',          step: 9, x: 12, y: 52, name: 'Morhild Aschgebein', place: 'Die Krypta' }
      ]
    },
    duesterwald: {
      id: 'duesterwald', num: 'II', name: 'Düsterwald', sub: 'Fahrende, Nebelbund & verborgener Zirkel', art: 'map_duesterwald',
      hint: 'Wird nach dem Sieg über Morhild Aschgebein (Gebiet I) freigeschaltet.',
      shops: ['yara', 'brannoc'],
      steps: [
        { id: 'd_ev1',  kind: 'event', eventId: 'hildes_baum',        label: 'Ereignis I: Mutter Hildes Baum' },
        { id: 'd_f1',   kind: 'fight', enemy: 'fahrende_trupp',       label: 'Begegnung I: Fahrende Wegelagerer' },
        { id: 'd_f2',   kind: 'fight', enemy: 'nebelrudel',           label: 'Begegnung II: Nebelrudel' },
        { id: 'd_f3',   kind: 'fight', enemy: 'elfenwacht_duell',     label: 'Begegnung III: Wächter im Dickicht' },
        { id: 'd_ev2',  kind: 'event', eventId: 'vergessene_kapelle', label: 'Ereignis II: Die verborgene Kapelle' },
        { id: 'd_f4',   kind: 'fight', enemy: 'gorm_kettler',         label: 'Begegnung IV: Gorm Kettler' },
        { id: 'd_f5',   kind: 'fight', enemy: 'glashexe_elite',       label: 'Elite: Die Glashexe' },
        { id: 'd_f6',   kind: 'fight', enemy: 'kult_wald',            label: 'Begegnung VI: Verborgener Waldzirkel' },
        { id: 'd_f7',   kind: 'fight', enemy: 'ailsa_wind',           label: 'Begegnung VII: Ailsa, Windläuferin' },
        { id: 'd_boss', kind: 'boss',  enemy: 'hella_boss',           label: 'Endkampf: Hella, Frau im Wald' }
      ],
      road: 'M 14 78 Q 25 68, 32 58 Q 42 66, 52 54 Q 44 42, 36 30 Q 52 24, 65 32 Q 72 46, 62 64 Q 76 70, 84 52 Q 86 34, 78 18',
      marks: [
        { id: 'd_ev1',  kind: 'event', eventId: 'hildes_baum',        step: 0, x: 14, y: 78, name: 'Mutter Hildes Baum', place: 'Waldrand' },
        { id: 'yara',   kind: 'shop',  shopId: 'yara',                step: -1, x: 24, y: 46, name: 'Yaras Kräuterkarren', place: 'Händlerin' },
        { id: 'd_f1',   kind: 'fight', enemy: 'fahrende_trupp',       step: 1, x: 32, y: 58, name: 'Fahrende Wegelagerer', place: 'Waldstraße' },
        { id: 'd_f2',   kind: 'fight', enemy: 'nebelrudel',           step: 2, x: 52, y: 54, name: 'Nebelrudel', place: 'Moospfad' },
        { id: 'd_f3',   kind: 'fight', enemy: 'elfenwacht_duell',     step: 3, x: 36, y: 30, name: 'Wächter im Dickicht', place: 'Tiefenwald' },
        { id: 'd_ev2',  kind: 'event', eventId: 'vergessene_kapelle', step: 4, x: 52, y: 24, name: 'Verborgene Kapelle', place: 'Nebenpfad' },
        { id: 'brannoc',kind: 'shop',  shopId: 'brannoc',             step: -2, x: 46, y: 72, name: 'Brannocs Waldschmiede', place: 'Schmied' },
        { id: 'd_f4',   kind: 'fight', enemy: 'gorm_kettler',         step: 5, x: 65, y: 32, name: 'Gorm Kettler', place: 'Lichtung' },
        { id: 'd_f5',   kind: 'fight', enemy: 'glashexe_elite',       step: 6, x: 62, y: 64, name: 'Elite: Glashexe', place: 'Scherbenmoor' },
        { id: 'd_f6',   kind: 'fight', enemy: 'kult_wald',            step: 7, x: 84, y: 52, name: 'Verborgener Zirkel', place: 'Obsidianufer' },
        { id: 'd_f7',   kind: 'fight', enemy: 'ailsa_wind',           step: 8, x: 86, y: 34, name: 'Ailsa, Windläuferin', place: 'Wipfelweg' },
        { id: 'd_boss', kind: 'boss',  enemy: 'hella_boss',           step: 9, x: 78, y: 18, name: 'Hella, Frau im Wald', place: 'Hexenhütte' }
      ]
    },
    kreuzung: {
      id: 'kreuzung', num: 'III', name: 'Kreuzung (Berum)', sub: 'Gilde, Zahlhaus & Schmuggler', art: 'map_kreuzung',
      hint: 'Öffnet sich nach dem Düsterwald (Sieg über Hella, Gebiet II).',
      shops: ['fenwick_shop', 'pell'],
      steps: [
        { id: 'k_ev1',  kind: 'event', eventId: 'wilder_wal_ev',       label: 'Ereignis I: Würfel im Wilden Wal' },
        { id: 'k_f1',   kind: 'fight', enemy: 'berum_schmuggler',      label: 'Begegnung I: Fischmarkt-Schmuggler' },
        { id: 'k_f2',   kind: 'fight', enemy: 'fips_bande',            label: 'Begegnung II: Fips Lerchenbande' },
        { id: 'k_f3',   kind: 'fight', enemy: 'nessa_kuehn',           label: 'Begegnung III: Nessa Kühn' },
        { id: 'k_ev2',  kind: 'event', eventId: 'schmuggelkahn',       label: 'Ereignis II: Der Schmuggelkahn' },
        { id: 'k_f4',   kind: 'fight', enemy: 'hafenwache_berum',      label: 'Begegnung IV: Hafenwache von Berum' },
        { id: 'k_f5',   kind: 'fight', enemy: 'kael_elite',            label: 'Elite: Kael Morrows Kapercrew' },
        { id: 'k_f6',   kind: 'fight', enemy: 'zins_eintreiber_enc',   label: 'Begegnung VI: Kontor-Eintreiber' },
        { id: 'k_f7',   kind: 'fight', enemy: 'kult_berum',            label: 'Begegnung VII: Unterwanderte Loge' },
        { id: 'k_boss', kind: 'boss',  enemy: 'lothar_brem_boss',      label: 'Endkampf: Vater Lothar Brem' }
      ],
      road: 'M 18 28 Q 30 34, 38 46 Q 50 38, 60 30 Q 68 44, 58 58 Q 44 64, 32 72 Q 52 78, 70 72 Q 82 60, 84 40 Q 78 24, 86 18',
      marks: [
        { id: 'k_ev1',  kind: 'event', eventId: 'wilder_wal_ev',       step: 0, x: 18, y: 28, name: 'Wilder Wal', place: 'Gasthaus' },
        { id: 'fenwick_shop', kind: 'shop', shopId: 'fenwick_shop',    step: -1, x: 46, y: 22, name: 'Fenwicks Kontor', place: 'Händler' },
        { id: 'k_f1',   kind: 'fight', enemy: 'berum_schmuggler',      step: 1, x: 38, y: 46, name: 'Fischmarkt-Schmuggler', place: 'Fischmarkt' },
        { id: 'k_f2',   kind: 'fight', enemy: 'fips_bande',            step: 2, x: 60, y: 30, name: 'Fips Lerchenbande', place: 'Zentralplatz' },
        { id: 'k_f3',   kind: 'fight', enemy: 'nessa_kuehn',           step: 3, x: 58, y: 58, name: 'Nessa Kühn', place: 'Hafengasse' },
        { id: 'k_ev2',  kind: 'event', eventId: 'schmuggelkahn',       step: 4, x: 32, y: 72, name: 'Schmuggelkahn', place: 'Docks' },
        { id: 'pell',   kind: 'shop',  shopId: 'pell',                 step: -2, x: 22, y: 56, name: 'Pells Pfandschmiede', place: 'Schmied' },
        { id: 'k_f4',   kind: 'fight', enemy: 'hafenwache_berum',      step: 5, x: 52, y: 78, name: 'Hafenwache', place: 'Kai' },
        { id: 'k_f5',   kind: 'fight', enemy: 'kael_elite',            step: 6, x: 70, y: 72, name: 'Elite: Kapercrew', place: 'Schmugglerbucht' },
        { id: 'k_f6',   kind: 'fight', enemy: 'zins_eintreiber_enc',   step: 7, x: 84, y: 40, name: 'Kontor-Eintreiber', place: 'Handelshof' },
        { id: 'k_f7',   kind: 'fight', enemy: 'kult_berum',            step: 8, x: 78, y: 24, name: 'Unterwanderte Loge', place: 'Anwesen' },
        { id: 'k_boss', kind: 'boss',  enemy: 'lothar_brem_boss',      step: 9, x: 86, y: 18, name: 'Vater Lothar Brem', place: 'Zahlhaus-Kontor' }
      ]
    },
    aschenstadt: {
      id: 'aschenstadt', num: 'IV', name: 'Aschenstadt', sub: 'Stadtmächte & verborgener Blut-Kult', art: 'map_aschenstadt',
      hint: 'Öffnet sich nach der Kreuzung (Berum) (Sieg über Vater Lothar Brem, Gebiet III).',
      shops: ['kassian', 'vessa_shop'],
      steps: [
        { id: 'a_ev1',  kind: 'event', eventId: 'ratskammer_ev',         label: 'Ereignis I: Audienz in der Ratskammer' },
        { id: 'a_f1',   kind: 'fight', enemy: 'stadtwache_nordtor',      label: 'Begegnung I: Aschenwacht am Nordtor' },
        { id: 'a_f2',   kind: 'fight', enemy: 'markt_syndikat',          label: 'Begegnung II: Markt-Syndikat' },
        { id: 'a_f3',   kind: 'fight', enemy: 'vessa_duell',             label: 'Begegnung III: Vessa, Dirnenwirtin' },
        { id: 'a_ev2',  kind: 'event', eventId: 'katakomben_ev',         label: 'Ereignis II: Flüstern in den Katakomben' },
        { id: 'a_f4',   kind: 'fight', enemy: 'eld_tempel',              label: 'Begegnung IV: Eld, Glöckner' },
        { id: 'a_f5',   kind: 'fight', enemy: 'dorian_elite',            label: 'Elite: Ser Dorian Faulk' },
        { id: 'a_f6',   kind: 'fight', enemy: 'harn_palast',             label: 'Begegnung VI: Burgvogt Harn' },
        { id: 'a_f7',   kind: 'fight', enemy: 'spiegelnde_katakomben',   label: 'Begegnung VII: Die Spiegelnde' },
        { id: 'a_boss', kind: 'boss',  enemy: 'vaelis_boss',             label: 'Endkampf: Mutter Vaelis (Gütige Hände)' }
      ],
      road: 'M 16 74 Q 28 66, 36 56 Q 48 64, 56 50 Q 44 38, 34 26 Q 52 20, 66 28 Q 76 42, 68 62 Q 82 70, 86 50 Q 84 30, 74 16',
      marks: [
        { id: 'a_ev1',  kind: 'event', eventId: 'ratskammer_ev',         step: 0, x: 16, y: 74, name: 'Ratskammer', place: 'Palast' },
        { id: 'kassian',kind: 'shop',  shopId: 'kassian',                step: -1, x: 26, y: 44, name: 'Kassians Waffenmarkt', place: 'Schmied' },
        { id: 'a_f1',   kind: 'fight', enemy: 'stadtwache_nordtor',      step: 1, x: 36, y: 56, name: 'Aschenwacht', place: 'Nordtor' },
        { id: 'a_f2',   kind: 'fight', enemy: 'markt_syndikat',          step: 2, x: 56, y: 50, name: 'Markt-Syndikat', place: 'Großer Markt' },
        { id: 'a_f3',   kind: 'fight', enemy: 'vessa_duell',             step: 3, x: 34, y: 26, name: 'Vessa', place: 'Rote Tür' },
        { id: 'a_ev2',  kind: 'event', eventId: 'katakomben_ev',         step: 4, x: 52, y: 20, name: 'Katakomben-Spur', place: 'Unter dem Tempel' },
        { id: 'vessa_shop', kind: 'shop', shopId: 'vessa_shop',          step: -2, x: 46, y: 74, name: 'Vessas Salon', place: 'Händlerin' },
        { id: 'a_f4',   kind: 'fight', enemy: 'eld_tempel',              step: 5, x: 66, y: 28, name: 'Eld, Glöckner', place: 'Tempel' },
        { id: 'a_f5',   kind: 'fight', enemy: 'dorian_elite',            step: 6, x: 68, y: 62, name: 'Elite: Ser Dorian', place: 'Garde-Hof' },
        { id: 'a_f6',   kind: 'fight', enemy: 'harn_palast',             step: 7, x: 86, y: 50, name: 'Burgvogt Harn', place: 'Aschenburg' },
        { id: 'a_f7',   kind: 'fight', enemy: 'spiegelnde_katakomben',   step: 8, x: 84, y: 30, name: 'Die Spiegelnde', place: 'Spiegelkammer' },
        { id: 'a_boss', kind: 'boss',  enemy: 'vaelis_boss',             step: 9, x: 74, y: 16, name: 'Mutter Vaelis', place: 'Blutkreis-Gewölbe' }
      ]
    }
  };

  var START_HP = 25;
  var DIFFICULTIES = {
    leicht: { id: 'leicht', name: 'Leicht', desc: 'Klassische Gegner-KI, keine Startboni für Gegner. Entspricht dem bisherigen Einstieg.' },
    normal: { id: 'normal', name: 'Normal', desc: 'Kluge Gegner-KI (Reihen, Blocker, Ortswirkung, schnelle Zauber); +1 Startkarte ab Gebiet II / Elite / Boss; ab Gebiet III 1. Karte −1 Asche.' },
    schwer: { id: 'schwer', name: 'Schwer', desc: 'Schärfste KI, immer +1 Gegner-Startkarte & 1. Karte −1 Asche; ab Gebiet II/Elite/Boss zusätzlich +1 Asche in Runde 1. Leben bleibt immer 25.' }
  };
  var PRICE  = { 1: 5, 2: 9, 3: 15, 4: 22 };
  var UPCOST = { 1: 20, 2: 30, 3: 44, 4: 60 };
  var UPSTEP = 5;

  G.AKDATA = {
    FACTIONS: FACTIONS, KEYWORDS: KEYWORDS, LOCATIONS: LOCATIONS,
    VCHAINS: VCHAINS, SBCHAIN: SBCHAIN,
    CARDS: CARDS, HEROES: HEROES, ENEMIES: ENEMIES,
    EVENTS: EVENTS, SHOPS: SHOPS, STEPS: STEPS, REGIONS: REGIONS, REGION_ORDER: REGION_ORDER,
    EQ_SETS: EQ_SETS, ELEM_REACTIONS: ELEM_REACTIONS,
    DIFFICULTIES: DIFFICULTIES, PRICE: PRICE, UPCOST: UPCOST, UPSTEP: UPSTEP, START_GOLD: 20, START_HP: START_HP
  };
})(typeof window !== 'undefined' ? window : global);
