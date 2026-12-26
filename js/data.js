/* Kartendaten, Gegner, Texte. Alles hier ist ein Vorschlag (kein Kanon).
   Der Arbeitstitel steht nur in TITLE; nichts im Regelkern hängt daran. */
(function (G) {
  'use strict';
  var TITLE = 'Aschenkrone · Kartenspiel';
  var SUB = 'Testversion';

  var FACS = {
    krone:  { name: 'Haus Vael',     col: '#c9a66b', kw: 'Zoll' },
    rat:    { name: 'Dorfrat',       col: '#8fa56e', kw: 'Wort' },
    nebel:  { name: 'Nebelbund',     col: '#8a7aa0', kw: 'Preis' },
    gasse:  { name: 'Rote Tür',      col: '#b04058', kw: 'Schuld' },
    tempel: { name: 'Stille Glocke', col: '#c9ccd3', kw: 'Stille' },
    n:      { name: 'Neutral',       col: '#8a7a68', kw: '' }
  };
  var TYPES = { person: 'Person', ort: 'Ort', fund: 'Fund', zeichen: 'Zeichen', geruecht: 'Gerücht' };
  var KW = {
    zoll:     'Zoll: Die erste Karte des Gegners in jedem seiner Züge kostet 1 Asche mehr.',
    wort:     'Wort: Liegt die Person zu Beginn deines nächsten Zuges noch, wirkt der Bonus.',
    preis:    'Preis: Beim Ausspielen verlierst du Wille.',
    schuld:   'Schuld: Marken auf dem Gegner. Zu Beginn seines Zuges verliert er Wille je Marke, dann sinkt die Schuld um 1.',
    stille:   'Stille: Verhindert das nächste Zeichen des Gegners.',
    schleier: 'Schleier: Kann nicht von Personen geblockt werden.'
  };

  /* Felder: type, fac, rar(1-3), cost, atk, def, n (Zahl für {n}), kw, fx, word, start, pass, auraDef, tgt, p (Preis), text, art, pool(false = nur Gegner)
     fx: ['heal',x] ['dmg',x] ['draw',x] ['ash',x] ['pdmg',x] ['attach',a,d] ['buffAll',a,d] ['buffSelf',a,d]
         ['debt',x] ['silence',x] ['curse',x,runden] ['discard',x] ['selfdmg',x] ['cleanse'] ['grant','schleier']  (x = Zahl oder 'n')
     Aufwertung: Person +1/+1, Karten mit n: n+1, sonst 1 Asche billiger (oder eigene Angabe up) */
  var C = {
    /* Neutral */
    reisender:    { name: 'Reisender', type: 'person', fac: 'n', rar: 1, cost: 1, atk: 1, def: 2, text: 'Ein Gast, der weiterzieht.', art: 'siluette' },
    aschenklinge: { name: 'Aschenklinge', short: 'Klinge', type: 'fund', fac: 'n', rar: 1, cost: 2, n: 2, tgt: 'own', fx: [['attach', 'n', 0]], text: 'Anlegen: +{n} Druck.', art: 'aschenklinge' },
    aschenschild: { name: 'Aschenschild', short: 'Schild', type: 'fund', fac: 'n', rar: 1, cost: 2, n: 3, tgt: 'own', fx: [['attach', 0, 'n']], text: 'Anlegen: +{n} Stand.', art: 'aschenschild' },
    wein:         { name: 'Wein der Stunde', short: 'Wein', type: 'zeichen', fac: 'n', rar: 1, cost: 1, n: 2, fx: [['heal', 'n'], ['draw', 1]], text: 'Heile {n} Wille, ziehe 1 Karte.', art: 'wein' },
    geruecht:     { name: 'Gerücht vom Pfad', short: 'Gerücht', type: 'geruecht', fac: 'n', rar: 1, cost: 1, n: 1, fx: [['draw', 'n']], text: 'Ziehe {n} Karte(n). Gerüchte sind schnell und leise.', art: 'schriftrolle' },
    glutphiole:   { name: 'Glutphiole', type: 'zeichen', fac: 'n', rar: 1, cost: 1, n: 3, tgt: 'enemy', fx: [['pdmg', 'n']], text: '{n} Schaden an einer gegnerischen Person, sonst {m} an den Willen.', art: 'glutphiole' },
    /* Haus Vael */
    burgwache:    { name: 'Burgwache', type: 'person', fac: 'krone', rar: 1, cost: 2, atk: 2, def: 3, text: 'Steht, wo man sie hinstellt.', art: 'loc_burg' },
    zollreiter:   { name: 'Zollreiter', type: 'person', fac: 'krone', rar: 1, cost: 3, atk: 3, def: 2, kw: ['zoll'], text: 'Zoll.', art: 'loc_nebelpfad' },
    harn:         { name: 'Harn, Burgvogt', short: 'Harn', type: 'person', fac: 'krone', rar: 3, cost: 4, atk: 3, def: 5, kw: ['zoll'], text: 'Zoll. Wer ihn anspricht, spricht mit der Stadt.', art: 'harn' },
    koenigsring:  { name: 'Königsring', type: 'fund', fac: 'krone', rar: 2, cost: 1, n: 1, tgt: 'own', fx: [['attach', 1, 'n']], text: 'Anlegen: +1 Druck, +{n} Stand.', art: 'kronenring' },
    burg:         { name: 'Die Burg', type: 'ort', fac: 'krone', rar: 2, cost: 3, kw: ['zoll'], auraDef: 1, text: 'Zoll. Eure Personen haben +0/+1.', art: 'loc_burg' },
    kronenbrand:  { name: 'Kronenbrand', type: 'zeichen', fac: 'krone', rar: 3, cost: 3, n: 2, fx: [['curse', 'n', 2]], text: 'Fluch: Der Gegner verliert {n} Wille zu Beginn seiner nächsten 2 Züge.', art: 'logo' },
    /* Dorfrat */
    bauer:        { name: 'Bauer vom Hof', short: 'Bauer', type: 'person', fac: 'rat', rar: 1, cost: 1, atk: 1, def: 2, kw: ['wort'], word: [['buffSelf', 1, 0]], text: 'Wort: erhält +1/+0.', art: 'loc_feld' },
    enno:         { name: 'Enno, Zimmermann', short: 'Enno', type: 'person', fac: 'rat', rar: 2, cost: 2, atk: 2, def: 3, kw: ['wort'], word: [['buffAll', 0, 1]], text: 'Wort: Eure Personen erhalten +0/+1.', art: 'enno' },
    tamsin:       { name: 'Tamsin, Jägerin', short: 'Tamsin', type: 'person', fac: 'rat', rar: 3, cost: 3, atk: 4, def: 3, pass: ['ortAtk'], text: 'Solange ihr einen Ort kontrolliert: +1 Druck.', art: 'tamsin' },
    branna:       { name: 'Branna, Schmiedin', short: 'Branna', type: 'person', fac: 'rat', rar: 2, cost: 3, atk: 3, def: 3, pass: ['fundDisc'], text: 'Funde kosten 1 Asche weniger (mindestens 1).', art: 'branna' },
    ratshalle:    { name: 'Ratshalle', type: 'ort', fac: 'rat', rar: 2, cost: 2, n: 1, start: [['heal', 'n']], text: 'Zu Beginn eures Zuges: Heile {n} Wille.', art: 'loc_ratshalle' },
    brot:         { name: 'Brot und Dach', type: 'zeichen', fac: 'rat', rar: 1, cost: 2, n: 4, fx: [['heal', 'n'], ['buffAll', 0, 1]], text: 'Heile {n} Wille. Eure Personen erhalten +0/+1.', art: 'brot' },
    /* Nebelbund */
    nebelkind:    { name: 'Nebelkind', type: 'person', fac: 'nebel', rar: 1, cost: 1, atk: 1, def: 2, kw: ['preis', 'schleier'], p: 1, text: 'Preis 1. Schleier.', art: 'nebelkind' },
    nebellaeufer: { name: 'Nebelläufer', type: 'person', fac: 'nebel', rar: 2, cost: 3, atk: 3, def: 2, kw: ['schleier'], text: 'Schleier.', art: 'nebelmantel' },
    hella:        { name: 'Hella, Stimme des Nebels', short: 'Hella', type: 'person', fac: 'nebel', rar: 3, cost: 4, atk: 2, def: 5, kw: ['preis'], p: 1, n: 2, fx: [['discard', 'n']], text: 'Preis 1. Gegner wirft {n} Karten ab.', art: 'hella' },
    huette:       { name: 'Hellas Hütte', type: 'ort', fac: 'nebel', rar: 2, cost: 3, start: [['draw', 1], ['selfdmg', 1]], up: { cost: -1 }, text: 'Zu Beginn eures Zuges: Ziehe 1 Karte, verliere 1 Wille.', art: 'loc_hexenhuette' },
    nebelpakt:    { name: 'Nebelpakt', type: 'zeichen', fac: 'nebel', rar: 2, cost: 2, n: 2, kw: ['preis'], p: 2, fx: [['draw', 'n'], ['ash', 1]], text: 'Preis 2. Ziehe {n} Karten, gewinne 1 Asche.', art: 'waldphiole' },
    nebeltrank:   { name: 'Nebeltrank', type: 'zeichen', fac: 'nebel', rar: 2, cost: 2, tgt: 'own', fx: [['grant', 'schleier']], text: 'Eine eigene Person erhält dauerhaft Schleier.', art: 'nebeltrank' },
    /* Rote Tür / Gasse */
    maera:        { name: 'Maera, Wirtin', short: 'Maera', type: 'person', fac: 'gasse', rar: 3, cost: 3, atk: 3, def: 4, pass: ['fundDraw'], text: 'Fund gespielt: ziehe 1 Karte (1× pro Zug).', art: 'maera' },
    schenke:      { name: 'Maeras Schenke', type: 'ort', fac: 'gasse', rar: 2, cost: 2, pass: ['fundDisc'], text: 'Funde kosten 1 Asche weniger (mindestens 1).', art: 'loc_schenke' },
    schuldeintreiber: { name: 'Schuldeintreiber', short: 'Eintreiber', type: 'person', fac: 'gasse', rar: 1, cost: 2, atk: 2, def: 2, kw: ['schuld'], n: 1, fx: [['debt', 'n']], text: 'Schuld 1 beim Ausspielen.', art: 'gassenlicht' },
    taschendiebin:{ name: 'Taschendiebin', short: 'Diebin', type: 'person', fac: 'gasse', rar: 2, cost: 2, atk: 2, def: 1, n: 1, fx: [['discard', 'n']], text: 'Der Gegner wirft 1 zufällige Karte ab.', art: 'taschendiebin' },
    schuldbuch:   { name: 'Schuldbuch', type: 'zeichen', fac: 'gasse', rar: 2, cost: 2, n: 2, kw: ['schuld'], fx: [['debt', 'n']], text: 'Schuld {n}.', art: 'siegelband' },
    hinterzimmer: { name: 'Flüstern im Hinterzimmer', short: 'Flüstern', type: 'geruecht', fac: 'gasse', rar: 1, cost: 1, n: 1, kw: ['schuld'], fx: [['debt', 'n'], ['draw', 1]], text: 'Schuld {n}, ziehe 1 Karte.', art: 'loc_gassen' },
    /* Stille Glocke */
    eld:          { name: 'Eld, Glöckner', short: 'Eld', type: 'person', fac: 'tempel', rar: 3, cost: 3, atk: 1, def: 6, kw: ['stille'], start: [['silence', 1]], text: 'Zu Beginn eures Zuges: Stille.', art: 'eld' },
    glocke:       { name: 'Die Stille Glocke', short: 'Glocke', type: 'ort', fac: 'tempel', rar: 2, cost: 2, kw: ['stille'], start: [['silence', 1]], text: 'Zu Beginn eures Zuges: Stille.', art: 'loc_tempel' },
    ilwe:         { name: 'Schwester Ilwe', short: 'Ilwe', type: 'person', fac: 'tempel', rar: 2, cost: 2, atk: 1, def: 4, n: 3, fx: [['heal', 'n']], text: 'Beim Ausspielen: Heile {n} Wille.', art: 'ilwe' },
    beichte:      { name: 'Beichte', type: 'zeichen', fac: 'tempel', rar: 1, cost: 2, n: 3, fx: [['heal', 'n'], ['cleanse']], text: 'Heile {n} Wille. Schuld und Flüche auf euch fallen ab.', art: 'schriftrolle' },
    /* Gegner (nicht kaufbar) */
    raeuber:      { name: 'Räuber', type: 'person', fac: 'n', rar: 1, cost: 2, atk: 2, def: 2, pool: false, text: 'Will den Beutel, nicht das Gespräch.', art: 'raeuber' },
    jungwolf:     { name: 'Junger Rußwolf', type: 'person', fac: 'n', rar: 1, cost: 1, atk: 2, def: 1, pool: false, text: '', art: 'russwolf' },
    russwolf:     { name: 'Rußwolf', type: 'person', fac: 'n', rar: 1, cost: 2, atk: 3, def: 2, pool: false, text: '', art: 'russwolf' },
    alpha:        { name: 'Der Alte Rußwolf', type: 'person', fac: 'n', rar: 3, cost: 5, atk: 5, def: 4, pool: false, n: 1, fx: [['buffAll', 1, 0]], text: 'Beim Ausspielen: Eure Personen erhalten +1/+0.', art: 'russwolf' }
  };
  Object.keys(C).forEach(function (id) { C[id].id = id; C[id].kw = C[id].kw || []; if (C[id].pool === undefined) C[id].pool = true; });

  var HEROES = {
    nebelwanderer: {
      id: 'nebelwanderer', name: 'Nebelwanderer', art: 'nebelwanderer', facs: ['nebel', 'gasse'], will: 20,
      talent: 'Wegkunde', talentText: 'Ihr beginnt jeden Kampf mit 1 zusätzlichen Karte.',
      blurb: 'Kennt die Wege, die auf keiner Karte stehen. Spielt mit Preis und Schuld.',
      deck: { nebelkind: 3, nebellaeufer: 2, hella: 1, nebelpakt: 1, nebeltrank: 1, huette: 1,
              schuldeintreiber: 3, taschendiebin: 2, maera: 1, schenke: 1, schuldbuch: 2, hinterzimmer: 2,
              aschenklinge: 2, wein: 2, geruecht: 1, glutphiole: 2, reisender: 2, aschenschild: 1 }
    },
    ascheadel: {
      id: 'ascheadel', name: 'Ascheadel', art: 'ascheadel', facs: ['krone', 'rat'], will: 20,
      talent: 'Erbe des Hauses', talentText: 'In eurem ersten Zug habt ihr 1 Asche mehr.',
      blurb: 'Hat Namen und Rang, aber wenig Gold. Spielt mit Zoll und Wort.',
      deck: { burgwache: 4, zollreiter: 2, harn: 1, koenigsring: 2, burg: 1, kronenbrand: 1,
              bauer: 3, enno: 2, tamsin: 1, ratshalle: 1, brot: 2,
              aschenklinge: 2, aschenschild: 1, wein: 2, geruecht: 2, glutphiole: 3 }
    }
  };

  var ENEMIES = {
    raeuber: { id: 'raeuber', name: 'Räuber am Pfad', sub: 'Wegelagerer', art: 'raeuber', will: 18, aggr: 0.7, gold: 12,
      deck: { raeuber: 7, reisender: 4, aschenklinge: 3, glutphiole: 2, geruecht: 3, wein: 3, aschenschild: 2 } },
    russwolf: { id: 'russwolf', name: 'Der Rußwolf', sub: 'treibt am Nebelpfad', art: 'russwolf', will: 15, aggr: 0.8, gold: 14,
      deck: { jungwolf: 6, russwolf: 5, alpha: 1, geruecht: 3, wein: 3, glutphiole: 2, aschenklinge: 2 } },
    harn: { id: 'harn', name: 'Harn, Burgvogt', sub: 'Haus Vael', art: 'harn', will: 30, aggr: 0.4, gold: 20,
      deck: { burgwache: 5, zollreiter: 4, harn: 1, burg: 1, koenigsring: 2, kronenbrand: 2, aschenschild: 3, aschenklinge: 2, wein: 2, geruecht: 2 } },
    tamsin: { id: 'tamsin', name: 'Tamsin, Jägerin', sub: 'Dorfrat', art: 'tamsin', will: 18, aggr: 0.5, gold: 20,
      deck: { tamsin: 1, enno: 2, bauer: 5, branna: 2, ratshalle: 1, brot: 3, aschenklinge: 3, glutphiole: 3, wein: 2, geruecht: 2 } }
  };

  var EVENT = {
    title: 'Der Wolf am Pfad',
    art: 'loc_nebelpfad',
    text: 'Der Rußwolf treibt am Nebelpfad. Harn will Ordnung und einen Bericht auf der Burg. Tamsin, die Jägerin, will, dass die Leute ohne Angst über den Pfad kommen. Wem ihr zuerst dient, merkt sich das.',
    choices: [
      { id: 'harn', title: 'Zu Harn gehen', text: 'Der Burgvogt soll den Pfad zuerst hören.',
        result: 'Harn nimmt den Bericht an und gibt euch den Königsring mit. Tamsin erfährt, wer zuerst gefragt wurde. Sie wird euch am Ende des Pfades danach fragen.',
        boss: 'tamsin' },
      { id: 'tamsin', title: 'Mit Tamsin sprechen', text: 'Die Jägerin will Ruhe für den Pfad, nicht den ersten Ruhm.',
        result: 'Tamsin schließt sich euch an. Harn vermerkt, dass die Burg nicht zuerst gehört wurde. Er wird am Ende des Pfades nachfragen.',
        boss: 'harn' },
      { id: 'allein', title: 'Den Pfad allein gehen', text: 'Kein Versprechen, bevor der Wolf wirklich weicht.',
        result: 'Ihr nehmt 12 Gold aus der Wegekasse und versprecht nichts. Beide werden fragen, warum. Harn fragt zuerst.',
        boss: 'harn' }
    ]
  };

  var PRICE = { 1: 5, 2: 9, 3: 15 };
  var UPCOST = { 1: 6, 2: 9, 3: 14 };
  var STEPS = [
    { id: 'event', label: 'Ereignis: Der Wolf am Pfad', pin: 'dorf' },
    { id: 'fight1', label: 'Begegnung I: Räuber', pin: 'pfad', enemy: 'raeuber' },
    { id: 'fight2', label: 'Begegnung II: Der Rußwolf', pin: 'pfad', enemy: 'russwolf' },
    { id: 'boss', label: 'Wer fragt am Ende', pin: 'pfad', enemy: null }
  ];

  G.AKDATA = { TITLE: TITLE, SUB: SUB, FACS: FACS, TYPES: TYPES, KW: KW, CARDS: C, HEROES: HEROES, ENEMIES: ENEMIES, EVENT: EVENT, PRICE: PRICE, UPCOST: UPCOST, STEPS: STEPS, START_GOLD: 20 };
})(typeof window !== 'undefined' ? window : globalThis);
