/* Oberfläche: Startmenü, Hauptkarte (Gebiete I–IV), 2 Händler, Deck-Editor, Kampf-HUD mit Ortswirkung/Verfall/Ausrüstung, Mid-Combat-Save. */
(function (G) {
  'use strict';
  var D = G.AKDATA, C = D.CARDS, E = G.AKENGINE, Gm = G.AKGAME;

  var App = {
    meta: null, run: null, screen: 'menu', ovl: null, combat: null,
    ui: {
      origin: 'nebelwanderer', region: 'unterorten', pin: null, shopId: 'maera',
      sel: null, msg: '', deckFilter: 'all', deckSel: null, rulesTab: 'core', menuTab: 'main'
    }
  };

  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function img(n) { return 'img/' + n + '.webp'; }
  function fac(id) { return D.FACTIONS[id] || D.FACTIONS.n; }
  function hero() { return App.run ? (D.HEROES[App.run.heroId] || D.HEROES.nebelwanderer) : D.HEROES[App.ui.origin]; }

  /* ---------- Speichern & Laden (inkl. laufendem Kampf!) ---------- */
  function save() {
    try {
      var payload = { meta: App.meta, run: null, combat: null };
      if (App.run) {
        var r = Object.assign({}, App.run); delete r.rand;
        payload.run = r;
      }
      if (App.combat && App.combat.state && !App.combat.state.over) {
        payload.combat = {
          state: App.combat.state,
          encId: App.combat.enc.id,
          phase: App.combat.phase,
          incoming: App.combat.incoming || []
        };
      }
      localStorage.setItem(Gm.META_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function load() {
    try {
      var raw = localStorage.getItem(Gm.META_KEY);
      if (!raw) { App.meta = Gm.newMeta(); return; }
      var o = JSON.parse(raw);
      App.meta = Object.assign(Gm.newMeta(), o.meta || {});
      App.meta.prefs = Object.assign({ speed: 'normal', tooltips: true }, App.meta.prefs || {});
      if (o.run) App.run = Gm.restore(o.run);
      if (o.combat && o.combat.state && App.run && D.ENEMIES[o.combat.encId]) {
        App.combat = {
          state: o.combat.state, enc: D.ENEMIES[o.combat.encId],
          phase: o.combat.phase || 'p', sel: null, eqSel: null, tgtNeed: null,
          press: {}, blocks: {}, blkSel: null, incoming: o.combat.incoming || [],
          msg: 'Kampf aus Spielstand fortgesetzt.', pvUid: null, busy: false, locPick: false
        };
      }
    } catch (e) { App.meta = Gm.newMeta(); }
  }

  function animMs() {
    var sp = (App.meta && App.meta.prefs && App.meta.prefs.speed) || 'normal';
    return sp === 'off' ? 10 : (sp === 'fast' ? 120 : 280);
  }

  function screenOf() {
    if (App.screen === 'menu') return 'menu';
    if (!App.run) return 'menu';
    if (App.combat) return 'combat';
    if (App.run.reward) return 'reward';
    if (App.run.result) return 'pathend';
    return App.screen || 'map';
  }

  /* ---------- Karten- & Ornament-Helfer ---------- */
  var CORNER_SVG = '<svg class="orn tl" viewBox="0 0 28 28" aria-hidden="true"><path d="M1 26 V5 L5 1 H26" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5 20 V7 L7 5 H20" fill="none" stroke="currentColor" stroke-width=".7" opacity=".6"/><path d="M6 6 L10 6 L6 10 Z" fill="currentColor" opacity=".85"/></svg>';
  var ITEM_ART = /^(eq_|aschenklinge$|aschenschild$|glutphiole$|kronenring$|nebeltrank$|waldphiole$|brot$|wein$|muenze$|schriftrolle$)/;
  var ORN4 = '<span class="ornw">' + CORNER_SVG + CORNER_SVG.replace('tl', 'tr') + CORNER_SVG.replace('tl', 'bl') + CORNER_SVG.replace('tl', 'br') + '</span>';

  var TICO = {
    person: '<svg viewBox="0 0 16 16"><circle cx="8" cy="5" r="3"/><path d="M3 14c0-3 2.2-4.5 5-4.5s5 1.5 5 4.5z"/></svg>',
    ausruestung: '<svg viewBox="0 0 16 16"><path d="M12.5 2L7 7.5 5.5 6 4 7.5 6 9.5 2.5 13 3.5 14 7 10.5 9 12.5 10.5 11 9 9.5 14.5 4z"/></svg>',
    fund: '<svg viewBox="0 0 16 16"><path d="M8 1.5L13 8 8 14.5 3 8z"/></svg>',
    zeichen: '<svg viewBox="0 0 16 16"><path d="M9.5 1L3.5 9h4L6.5 15l6-8h-4z"/></svg>',
    geruecht: '<svg viewBox="0 0 16 16"><path d="M2 3h12v8H6l-3 3v-3H2z"/></svg>',
    bann: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4v8M4 8h8" stroke="currentColor" stroke-width="1.3"/></svg>'
  };
  var TLABEL = { person: 'Person', ausruestung: 'Ausrüstung', fund: 'Fund', zeichen: 'Zeichen', geruecht: 'Gerücht', bann: 'Bann' };
  var SUBLABEL = { mensch: 'Mensch', tier: 'Tier', monster: 'Monster', untoter: 'Untoter', daemon: 'Dämon' };

  function kwBadgeHtml(kws) {
    if (!kws || !kws.length) return '';
    return '<div class="kwrow">' + kws.map(function (k) {
      var info = D.KEYWORDS[k];
      var lbl = info ? info.name : k;
      var tip = info ? info.desc : '';
      return '<span class="kwpill" title="' + esc(tip) + '" data-tip="' + esc(tip) + '">' + esc(lbl) + '</span>';
    }).join('') + '</div>';
  }

  function card(inst, opts) {
    opts = opts || {};
    var b = C[inst.id], side = opts.side, st = opts.st;
    var s = E.stat(inst, side, st), cost = opts.cost != null ? opts.cost : s.cost;
    var effFac = E.facOf(inst), f = fac(effFac);
    var sz = opts.size || 'md';
    var cls = 'card ' + sz + ' f-' + effFac + (opts.cls ? ' ' + opts.cls : '');
    if (inst.lvl) cls += ' up';
    if (inst.verfall > 0) cls += ' vf-' + Math.min(4, inst.verfall);
    if (inst.sb) cls += ' sb-on';
    var taxed = opts.taxed;
    var artName = E.artOf(inst);
    var dispName = ((sz === 'xs' || sz === 'sm') && b.short) ? b.short : b.name;
    var kws = E.kwsOf(inst, side, st);
    var eqs = side ? E.equipsOn(side, inst.uid) : [];

    var h = '<div class="' + cls + '" ' + (opts.attrs || '') + '>';
    h += '<div class="cf">' + ORN4;
    if (ITEM_ART.test(artName)) h += '<div class="art itemart"><img class="bg" src="' + img(artName) + '" alt=""><img src="' + img(artName) + '" alt="' + esc(b.name) + '"></div>';
    else h += '<div class="art"><img src="' + img(artName) + '" alt="' + esc(b.name) + '"></div>';
    h += '<div class="cost' + (taxed ? ' taxc' : '') + '" title="Aschekosten">' + cost + '</div>';
    if (inst.lvl) h += '<div class="lv" title="Aufgewertet">★</div>';
    if (taxed) h += '<div class="tax">+1 Asche</div>';
    if (opts.count > 1) h += '<div class="cnt">×' + opts.count + '</div>';
    if (inst.verfall > 0) h += '<div class="vbadge" title="Verfall Stufe ' + inst.verfall + '">V' + inst.verfall + '</div>';
    if (inst.sb) h += '<div class="sbbadge" title="Seelenbann Stufe ' + inst.sb + '">SB ' + (inst.sb === 2 ? 'II' : 'I') + '</div>';
    if (eqs.length) h += '<div class="eqbadge" title="' + esc(eqs.map(function (e) { return C[e.id].name; }).join(', ')) + '">⚔' + eqs.length + '</div>';

    h += '<div class="banner' + (dispName.length > 15 ? ' long' : '') + '"><span>' + esc(dispName) + '</span></div>';

    if (sz === 'md' || sz === 'lg') {
      var subTxt = b.sub ? ' · ' + (SUBLABEL[E.subOf(inst)] || E.subOf(inst)) : '';
      h += '<div class="typ"><span class="ti">' + (TICO[b.type] || '') + '</span> ' + (TLABEL[b.type] || b.type) + subTxt + ' · ' + f.name + '</div>';
      h += '<div class="txt">' + esc(E.text(inst)) + '</div>';
      if (sz === 'lg' && b.flavor) h += '<div class="flav">' + esc(b.flavor) + '</div>';
      if (sz === 'lg' && kws.length) h += kwBadgeHtml(kws);
      if (sz === 'lg' && eqs.length) {
        h += '<div class="eqlist">Ausrüstung: ' + eqs.map(function (e) { return esc(C[e.id].name); }).join(', ') + '</div>';
      }
    } else if (sz === 'sm') {
      var kwLine = kws.slice(0, 2).map(function (k) { return D.KEYWORDS[k] ? D.KEYWORDS[k].name : k; }).join(' · ');
      if (b.type === 'ausruestung') kwLine = 'Ausr. ' + b.eqCost + ' · +' + s.eqAtk + '/+' + s.eqDef;
      if (kwLine) h += '<div class="kwline">' + esc(kwLine) + '</div>';
    }

    var rars = '';
    for (var ri = 0; ri < (b.rar || 1); ri++) rars += '<i></i>';
    h += '<div class="rars r' + (b.rar || 1) + '">' + rars + '</div>';

    if (b.type === 'person') {
      var curDef = Math.max(0, s.def - (inst.dmg || 0));
      var dCls = inst.dmg ? ' damaged' : (curDef > b.def ? ' buffed' : '');
      var aCls = s.atk > b.atk ? ' buffed' : (s.atk < b.atk ? ' debuffed' : '');
      h += '<div class="pl atk' + aCls + '" title="Druck">' + s.atk + '</div>';
      h += '<div class="pl def' + dCls + '" title="Stand">' + curDef + '</div>';
    } else if (b.type === 'ausruestung' && (sz === 'md' || sz === 'lg')) {
      h += '<div class="pl eqp" title="Ausrüsten-Kosten">⚔ ' + s.eqCost + '</div>';
    }
    if (opts.tag) h += '<div class="tagline">' + esc(opts.tag) + '</div>';
    h += '</div></div>';
    return h;
  }

  function chips(list) {
    return list.map(function (id) { return '<span class="chip f-' + id + '">' + fac(id).name + '</span>'; }).join(' ');
  }

  /* ---------- Topbar ---------- */
  function topbar(sc) {
    var r = App.run, h = hero();
    var who = r
      ? '<img src="' + img(h.art) + '" alt=""><div><div class="n">' + esc(r.name) + '</div><div class="m">' + h.name + ' · Leben ' + r.hp + ' · ' + r.gold + ' Gold · Stapel ' + r.deck.length + '</div></div>'
      : '<img src="' + img('logo') + '" alt=""><div><div class="n">Aschenkrone</div><div class="m">Sammelkartenspiel · Vollversion</div></div>';
    var nav = '';
    if (r) {
      var inC = sc === 'combat', done = !!r.result || !!r.reward;
      nav += '<button class="nav-btn' + (sc === 'map' ? ' on' : '') + '" data-act="nav" data-to="map"' + (inC || done ? ' disabled' : '') + '>Hauptkarte</button>';
      nav += '<button class="nav-btn' + (sc === 'shop' ? ' on' : '') + '" data-act="nav" data-to="shop"' + (inC || done ? ' disabled' : '') + '>Händler</button>';
      nav += '<button class="nav-btn' + (sc === 'deck' ? ' on' : '') + '" data-act="nav" data-to="deck"' + (inC || done ? ' disabled' : '') + '>Deck-Editor</button>';
    }
    nav += '<button class="nav-btn" data-act="ovl" data-o="rules">Regeln</button>';
    nav += '<button class="nav-btn" data-act="ovl" data-o="settings">Optionen</button>';
    nav += '<span class="spacer"></span>';
    nav += '<button class="nav-btn' + (sc === 'menu' ? ' on' : '') + '" data-act="nav" data-to="menu">Startmenü</button>';
    return '<div class="travel"><div class="travel-top"><div class="travel-who">' + who + '</div><div class="travel-mark">Aschenkrone · Kartenspiel<br>Designstand 1.1.2027</div></div><div class="travel-nav">' + nav + '</div></div>';
  }

  /* ---------- Startmenü ---------- */
  function sMenu() {
    var m = App.meta, hasSave = !!App.run, inCombat = !!(App.combat && App.combat.state && !App.combat.state.over);
    var h = '<div class="menu-wrap">';
    h += '<div class="menu-hero"><img class="menu-logo" src="' + img('logo') + '" alt=""><h1>Aschenkrone · Kartenspiel</h1>';
    h += '<p class="muted">Einzelspieler-Kartenspiel · 7 Hauptfraktionen · Ortswirkungen, Verfall & Ausrüstung</p></div>';

    // Hauptaktionen
    h += '<div class="menu-actions">';
    if (hasSave) {
      var stepTxt = inCombat ? 'Mitten im Kampf gegen ' + App.combat.enc.name : ('Pfad-Schritt ' + (App.run.step + 1) + ' von ' + D.STEPS.length + ' · ' + App.run.gold + ' Gold');
      h += '<button class="btn primary big" data-act="continue">' + (inCombat ? 'Kampf fortsetzen' : 'Pfad fortsetzen') + '<small>' + esc(App.run.name + ' · ' + stepTxt) + '</small></button>';
    }
    h += '<button class="btn' + (hasSave ? '' : ' primary') + '" data-act="ovl" data-o="collection">Sammlung (' + Object.keys(C).filter(function (id) { return C[id].pool; }).length + ' Karten)</button>';
    h += '<button class="btn" data-act="ovl" data-o="rules">Regeln & Mechaniken</button>';
    h += '<button class="btn" data-act="ovl" data-o="settings">Einstellungen</button>';
    h += '<button class="btn" data-act="ovl" data-o="credits">Credits</button>';
    h += '</div>';

    // Neuer Pfad: 4 Herkünfte
    h += '<div class="panel"><h2>Neuer Pfad: Herkunft & Startdeck wählen</h2><div class="origins four">';
    Object.keys(D.HEROES).forEach(function (id) {
      var o = D.HEROES[id], on = App.ui.origin === id;
      h += '<div class="origin' + (on ? ' on' : '') + '" data-act="origin" data-id="' + id + '">';
      h += '<img src="' + img(o.art) + '" alt=""><div>';
      h += '<h3>' + o.name + '</h3><div style="margin-bottom:5px">' + chips(o.facs) + '</div>';
      h += '<p>' + o.blurb + '</p>';
      h += '<p class="muted"><b>' + o.talentName + ':</b> ' + o.talentText + '</p>';
      h += '<p class="muted">Leben ' + (o.hp + (m.hp || 0)) + ' · Wille ' + o.startWill + ' · 30 Karten</p>';
      h += '</div></div>';
    });
    h += '</div><div class="btn-row" style="margin-top:14px"><label class="muted">Name</label><input id="inp-name" value="' + esc(App.ui.nameInput || 'Elja') + '" maxlength="24">';
    h += '<button class="btn primary" data-act="start">Neuen Pfad beginnen</button></div></div>';

    // Meta-Fortschritt
    h += '<div class="panel tight"><h2>Mitnahmen (bleiben nach jedem Pfad)</h2>';
    h += '<p>Karten: ' + ((m.cards && m.cards.length) ? m.cards.map(function (id) { return C[id] ? C[id].name : id; }).join(', ') : 'keine') + ' · Startgold +' + (m.gold || 0) + ' · Leben +' + (m.hp || 0) + '</p>';
    h += '<p class="muted">Pfade gespielt: ' + (m.paths || 0) + ' · gewonnen: ' + (m.wins || 0) + '</p></div>';
    h += '</div>';
    return h;
  }

  /* ---------- Hauptkarte mit Gebietsleiste I–IV ---------- */
  var REGIONS = [
    { id: 'unterorten', num: 'I', name: 'Unterorten & Umland', sub: 'Erster Abschnitt · 8 Kämpfe', open: true, art: 'map_unterorten',
      hint: 'Vom Nebelpfad über Maeras Schenke und das Knochenfeld bis in die Krypta.' },
    { id: 'aschenstadt', num: 'II', name: 'Aschenstadt', sub: 'Zweiter Abschnitt', open: false, art: 'loc_burg',
      hint: 'Öffnet sich nach dem Sieg über Morhild in Unterorten. Burg, Markt, Tempel und Bordell.' },
    { id: 'duesterwald', num: 'III', name: 'Düsterwald', sub: 'Dritter Abschnitt', open: false, art: 'loc_hexenhuette',
      hint: 'Öffnet sich nach Aschenstadt. Hellas Hütte, Nebelbund und alte Rituale.' },
    { id: 'berum', num: 'IV', name: 'Berum', sub: 'Späterer Ausbau', open: false, art: 'loc_nebelpfad',
      hint: 'Hafenstadt der Gilde, Fahrenden und Schmuggler.' }
  ];

  var MARKS = [
    { id: 'ev1',    kind: 'event', eventId: 'wolf_am_pfad', step: 0, x: 14, y: 40, name: 'Der Wolf am Pfad', place: 'Dorfzentrum' },
    { id: 'maera',  kind: 'shop',  shopId: 'maera',         step: -1, x: 26, y: 20, name: 'Maeras Schenke', place: 'Händlerin' },
    { id: 'f1',     kind: 'fight', enemy: 'taschendiebin',  step: 1, x: 24, y: 60, name: 'Gassenbande', place: 'Unterorten' },
    { id: 'f2',     kind: 'fight', enemy: 'russwolf',       step: 2, x: 36, y: 74, name: 'Der Rußwolf', place: 'Nebelpfad' },
    { id: 'f3',     kind: 'fight', enemy: 'tamsin',         step: 3, x: 43, y: 46, name: 'Tamsin', place: 'Unterorten' },
    { id: 'ev2',    kind: 'event', eventId: 'wegkreuz',     step: 4, x: 54, y: 30, name: 'Am Wegkreuz', place: 'Kreuzung' },
    { id: 'branna', kind: 'shop',  shopId: 'branna',        step: -2, x: 64, y: 16, name: 'Brannas Schmiede', place: 'Schmiedin' },
    { id: 'f4',     kind: 'fight', enemy: 'jorina',         step: 5, x: 56, y: 62, name: 'Jorina', place: 'Nebelpfad' },
    { id: 'f5',     kind: 'fight', enemy: 'rika',           step: 6, x: 68, y: 76, name: 'Rika Stahl', place: 'Knochenfeld' },
    { id: 'f6',     kind: 'fight', enemy: 'edrik',          step: 7, x: 74, y: 44, name: 'Hauptmann Edrik', place: 'Stadttor' },
    { id: 'f7',     kind: 'fight', enemy: 'graumann',       step: 8, x: 85, y: 62, name: 'Graumann', place: 'Krypta-Vorhalle' },
    { id: 'boss',   kind: 'boss',  enemy: 'morhild',        step: 9, x: 88, y: 28, name: 'Morhild Aschgebein', place: 'Die Krypta' }
  ];

  var ICON = {
    event: '<svg viewBox="0 0 24 24"><path d="M12 3l8 9-8 9-8-9z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
    shop:  '<svg viewBox="0 0 24 24"><circle cx="9.5" cy="12" r="4.8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="14.5" cy="12" r="4.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    fight: '<svg viewBox="0 0 24 24"><path d="M5 19L19 5M19 19L5 5M7 14l3 3M17 14l-3 3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    boss:  '<svg viewBox="0 0 24 24"><path d="M4 17l2-9 6 4 6-4 2 9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 20h16" stroke="currentColor" stroke-width="1.8"/></svg>',
    lock:  '<svg viewBox="0 0 16 16"><rect x="3.5" y="7" width="9" height="6.5" rx="1" fill="currentColor"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    check: '<svg viewBox="0 0 16 16"><path d="M3.5 8.5L6.5 11.5L12.5 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function markState(m) {
    var r = App.run;
    if (m.kind === 'shop') {
      if (m.shopId === 'branna' && r.step < 3) return 'locked';
      return 'open';
    }
    if (r.step > m.step) return 'done';
    if (r.step === m.step) return 'next';
    return 'locked';
  }
  function nextMark() {
    var m = MARKS.filter(function (x) { return markState(x) === 'next'; })[0];
    return m ? m.id : 'maera';
  }

  function regionBar() {
    var cur = App.ui.region || 'unterorten';
    var h = '<div class="regbar">';
    REGIONS.forEach(function (g) {
      var on = cur === g.id;
      h += '<button class="regtab' + (on ? ' on' : '') + (g.open ? '' : ' locked') + '" data-act="region" data-id="' + g.id + '">';
      h += '<span class="rnum">' + g.num + '</span>';
      h += '<span class="rtxt"><b>' + g.name + '</b><i>' + (g.open ? 'aktiv · spielbar' : 'gesperrt') + '</i></span>';
      if (!g.open) h += '<span class="rlock">' + ICON.lock + '</span>';
      h += '</button>';
    });
    return h + '</div>';
  }

  function detailHtml(m) {
    var r = App.run, st = markState(m);
    var stLabel = st === 'done' ? 'Erledigt' : (st === 'locked' ? 'Gesperrt' : 'Offen');
    var kLabel = m.kind === 'shop' ? 'Händler' : (m.kind === 'event' ? 'Ereignis' : (m.kind === 'boss' ? 'Endkampf' : 'Quest · Kampf'));
    var h = '<div class="detail-top"><span class="dkind">' + ICON[m.kind] + ' ' + kLabel + '</span><span class="dst ' + st + '">' + stLabel + '</span></div>';
    h += '<h3>' + esc(m.name) + '</h3><div class="dsub">' + esc(m.place) + '</div>';

    if (m.kind === 'shop') {
      var sc = D.SHOPS[m.shopId];
      h += '<div class="dart"><img src="' + img(sc.art) + '" alt=""></div>';
      h += '<p>' + esc(sc.quote) + '</p>';
      if (st === 'locked') {
        h += '<p class="muted">Öffnet sich nach Begegnung III (Tamsin).</p>';
      } else {
        var avail = (r.shops[m.shopId] || []).filter(function (w) { return !w.sold; }).length;
        h += '<p class="muted">' + sc.sub + ' · ' + avail + ' Karten im Angebot · ' + r.gold + ' Gold</p>';
        h += '<div class="btn-row"><button class="btn primary" data-act="goshop" data-shop="' + m.shopId + '">' + esc(sc.name) + ' besuchen</button></div>';
      }
    } else if (m.kind === 'event') {
      var ev = D.EVENTS[m.eventId];
      h += '<div class="dart"><img src="' + img(ev.art) + '" alt=""></div>';
      h += '<p>' + esc(ev.text) + '</p>';
      if (st === 'next') h += '<div class="btn-row"><button class="btn primary" data-act="goevent" data-ev="' + m.eventId + '">Ereignis öffnen</button></div>';
      else if (st === 'done') h += '<p class="muted">Bereits abgeschlossen.</p>';
      else h += '<p class="muted">Öffnet sich im weiteren Verlauf des Pfades.</p>';
    } else {
      var en = D.ENEMIES[m.enemy], locList = D.LOCATIONS[en.loc] || [];
      h += '<div class="dart"><img src="' + img(en.art) + '" alt=""></div>';
      h += '<p>' + esc(en.quote) + '</p>';
      h += '<p class="muted">' + esc(en.sub) + ' · Leben ' + en.hp + ' · Sieg: +' + en.gold + ' Gold & Kartenwahl</p>';
      h += '<p class="muted"><b>Kampfplatz (' + (locList[0] ? locList[0].place : en.loc) + '):</b> ' + locList.map(function (l) { return l.name; }).join(' / ') + '</p>';
      if (en.extraWin) h += '<p class="extrawin">' + esc(en.extraWin.text) + '</p>';
      if (st === 'next') h += '<div class="btn-row"><button class="btn primary" data-act="gofight">Kampf beginnen</button></div>';
      else if (st === 'done') h += '<p class="muted">Bereits besiegt.</p>';
      else h += '<p class="muted">Schließt erst die vorherigen Schritte ab.</p>';
    }

    var stand = E.standing(r.deck, hero().facs);
    h += '<div class="dfoot"><span class="muted">Fortschritt: ' + r.fights.length + ' / 8 Kämpfe · Stehend:</span> ' + chips(stand) + '</div>';
    return h;
  }

  function sMap() {
    var curReg = REGIONS.filter(function (g) { return g.id === (App.ui.region || 'unterorten'); })[0] || REGIONS[0];
    var h = '<div class="h-row"><h1>Hauptkarte</h1><span class="sub">Gebiet I: Unterorten & Umland · 8 Kämpfe, 2 Händler, 2 Ereignisse</span></div>';
    h += regionBar();
    if (!curReg.open) {
      h += '<div class="map-layout"><div class="mapframe locked-reg">';
      h += '<div class="map-art" style="background-image:url(\'' + img(curReg.art) + '\')"></div>';
      h += '<div class="reg-lock-ovl">' + ICON.lock + '<h3>' + esc(curReg.name) + '</h3><p>' + esc(curReg.sub) + ' · Gesperrt</p></div>';
      h += '</div><div class="panel detail">' + '<div class="detail-top"><span class="dkind">Gesperrtes Gebiet</span></div>';
      h += '<h3>' + esc(curReg.name) + '</h3><div class="dart locked-dart"><img src="' + img(curReg.art) + '" alt=""></div>';
      h += '<p>' + esc(curReg.hint) + '</p>';
      h += '<div class="btn-row"><button class="btn" data-act="region" data-id="unterorten">Zurück nach Unterorten</button></div></div></div>';
      return h;
    }

    if (!App.ui.pin || !MARKS.some(function (x) { return x.id === App.ui.pin; })) App.ui.pin = nextMark();
    var selM = MARKS.filter(function (x) { return x.id === App.ui.pin; })[0] || MARKS[0];

    h += '<div class="map-layout"><div class="mapframe">';
    h += '<div class="map-art" style="background-image:url(\'' + img('map_unterorten') + '\')"></div>';
    // Gezeichneter Pfad durch die 10 Pfad-Stationen
    h += '<svg class="mapsvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">';
    h += '<path class="road" d="M 14 40 Q 19 52, 24 60 T 36 74 Q 40 60, 43 46 Q 48 36, 54 30 Q 55 46, 56 62 Q 62 72, 68 76 Q 71 60, 74 44 Q 80 54, 85 62 Q 87 44, 88 28"/>';
    h += '<path class="road side" d="M 14 40 Q 20 28, 26 20 M 54 30 Q 60 22, 64 16"/>';
    h += '</svg>';

    MARKS.forEach(function (m) {
      var st = markState(m), isSel = m.id === selM.id;
      var badge = st === 'done' ? '<span class="mbadge done">' + ICON.check + '</span>' : (st === 'locked' ? '<span class="mbadge lock">' + ICON.lock + '</span>' : '');
      h += '<button class="mk k-' + m.kind + ' st-' + st + (isSel ? ' sel' : '') + '" style="left:' + m.x + '%;top:' + m.y + '%" data-act="pin" data-id="' + m.id + '">';
      h += '<span class="mdisc">' + ICON[m.kind] + badge + '</span>';
      h += '<span class="mlbl">' + esc(m.name) + '</span></button>';
    });
    h += '<div class="legend"><span><i class="ld open"></i>Offen</span><span><i class="ld done"></i>Erledigt</span><span><i class="ld locked"></i>Gesperrt</span></div>';
    h += '</div><div class="panel detail">' + detailHtml(selM) + '</div></div>';
    return h;
  }

  /* ---------- Händler (Maera & Branna, kompakt) ---------- */
  function sShop() {
    var r = App.run, shopId = App.ui.shopId || 'maera', sc = D.SHOPS[shopId] || D.SHOPS.maera;
    var wares = r.shops[shopId] || [];
    var stand = E.standing(r.deck, hero().facs);
    var h = '<div class="shopbar"><img src="' + img(sc.art) + '" alt=""><div><h2>' + esc(sc.name) + '</h2><p class="muted">' + esc(sc.quote) + '</p></div>';
    h += '<div class="shop-switch"><button class="btn' + (shopId === 'maera' ? ' primary' : '') + '" data-act="goshop" data-shop="maera">Maera</button>';
    h += '<button class="btn' + (shopId === 'branna' ? ' primary' : '') + '" data-act="goshop" data-shop="branna"' + (r.step < 3 ? ' disabled' : '') + '>Branna</button></div>';
    h += '<div class="gold">Gold <b>' + r.gold + '</b></div></div>';

    h += '<div class="shop3">';
    // Spalte 1: Ware
    h += '<div class="panel shopware">' + '<h2>Angebot</h2><div class="ware-grid">';
    wares.forEach(function (w, i) {
      if (w.sold) { h += '<div class="ware sold"><span class="muted">Verkauft</span></div>'; return; }
      var sel = App.ui.sel && App.ui.sel.kind === 'ware' && App.ui.sel.idx === i;
      h += '<div class="ware">' + card({ uid: 'w' + i, id: w.id, lvl: 0 }, { size: 'sm', taxed: E.taxed(w.id, stand), cls: sel ? 'sel' : '', attrs: 'data-act="selware" data-i="' + i + '"' });
      h += '<div class="wprice">' + Gm.price(w.id) + ' Gold</div></div>';
    });
    h += '</div></div>';

    // Spalte 2: Großansicht & Aktion
    h += '<div class="panel shopmid">' + '<h2>Auswahl</h2><div class="sdetail">';
    if (App.ui.sel && App.ui.sel.kind === 'ware') {
      var w = wares[App.ui.sel.idx];
      if (w && !w.sold) {
        var instW = { uid: 'pv', id: w.id, lvl: 0 };
        h += '<div class="sdcard">' + card(instW, { size: 'lg', taxed: E.taxed(w.id, stand) }) + '</div>';
        h += '<div class="sdprice"><span>Kaufpreis</span><b>' + Gm.price(w.id) + ' Gold</b></div>';
        h += '<div class="btn-row"><button class="btn primary" data-act="buy" data-i="' + App.ui.sel.idx + '"' + (r.gold < Gm.price(w.id) ? ' disabled' : '') + '>Kaufen</button></div>';
      }
    } else if (App.ui.sel && App.ui.sel.kind === 'deck') {
      var instD = r.deck.filter(function (c) { return c.uid === App.ui.sel.uid; })[0];
      if (instD) {
        var upC = Gm.upCost(instD), sellP = Gm.sellPrice(instD);
        h += '<div class="sdcard">' + card(instD, { size: 'lg', taxed: E.taxed(instD.id, stand) }) + '</div>';
        h += '<div class="sdprice"><span>Verkauf</span><b>+' + sellP + ' Gold</b></div>';
        if (!instD.lvl) h += '<div class="sdprice"><span>Aufwerten</span><b>' + upC + ' Gold</b></div>';
        h += '<div class="btn-row">';
        if (!instD.lvl) h += '<button class="btn primary" data-act="upgrade" data-uid="' + instD.uid + '"' + (r.gold < upC ? ' disabled' : '') + '>Aufwerten (' + upC + ' G)</button>';
        h += '<button class="btn" data-act="sell" data-uid="' + instD.uid + '"' + (r.deck.length <= 20 ? ' disabled' : '') + '>Verkaufen (+' + sellP + ' G)</button></div>';
      }
    } else {
      h += '<div class="sdempty"><p>Wählt links eine Ware zum Kaufen oder rechts eine eigene Karte zum Aufwerten oder Verkaufen.</p></div>';
    }
    if (App.ui.msg) h += '<div class="msgline" style="margin-top:8px">' + esc(App.ui.msg) + '</div>';
    h += '</div></div>';

    // Spalte 3: Eigener Stapel
    h += '<div class="panel shopdeck">' + '<h2>Euer Stapel (' + r.deck.length + ')</h2>';
    h += '<div class="stand-row">Stehend: ' + chips(stand) + '</div><div class="deck-xs">';
    var grouped = groupDeck(r.deck);
    grouped.forEach(function (g) {
      var sel = App.ui.sel && App.ui.sel.kind === 'deck' && g.uids.indexOf(App.ui.sel.uid) >= 0;
      h += card(g.inst, { size: 'xs', count: g.count, taxed: E.taxed(g.inst.id, stand), cls: sel ? 'sel' : '', attrs: 'data-act="seldeck" data-uid="' + g.inst.uid + '"' });
    });
    h += '</div></div></div>';
    h += '<div class="btn-row" style="justify-content:flex-end;margin-top:10px"><button class="btn primary" data-act="nav" data-to="map">Zurück zur Hauptkarte</button></div>';
    return h;
  }

  function groupDeck(deck) {
    var map = {}, out = [];
    deck.forEach(function (i) {
      var k = i.id + '_' + (i.lvl || 0);
      if (!map[k]) { map[k] = { inst: i, count: 0, uids: [] }; out.push(map[k]); }
      map[k].count++; map[k].uids.push(i.uid);
    });
    out.sort(function (a, b) { return E.stat(a.inst).cost - E.stat(b.inst).cost || C[a.inst.id].name.localeCompare(C[b.inst.id].name); });
    return out;
  }

  /* ---------- Deck-Editor zwischen Kämpfen ---------- */
  function sDeckEditor() {
    var r = App.run, stand = E.standing(r.deck, hero().facs);
    var flt = App.ui.deckFilter || 'all';
    var h = '<div class="h-row"><h1>Deck-Editor</h1><span class="sub">' + r.deck.length + ' Karten (min. 20) · ' + r.gold + ' Gold · Stehend: ' + stand.map(function (f) { return fac(f).name; }).join(', ') + '</span></div>';

    // Kostenkurve + Filter
    var curve = [0, 0, 0, 0, 0, 0];
    r.deck.forEach(function (c) { var k = Math.min(5, Math.max(0, E.stat(c).cost - 1)); curve[k]++; });
    var maxC = Math.max(1, Math.max.apply(null, curve));
    h += '<div class="panel tight de-top">';
    h += '<div class="de-filters">';
    [['all', 'Alle'], ['person', 'Personen'], ['ausruestung', 'Ausrüstung'], ['zeichen', 'Zeichen/Banne'], ['geruecht', 'Gerüchte']].forEach(function (f) {
      h += '<button class="btn' + (flt === f[0] ? ' primary' : '') + '" data-act="dfilter" data-f="' + f[0] + '">' + f[1] + '</button>';
    });
    h += '</div><div class="curve"><span class="muted">Kostenkurve:</span>';
    curve.forEach(function (n, idx) {
      h += '<div class="cbar"><div class="cfill" style="height:' + Math.round(n * 34 / maxC) + 'px"></div><span>' + (idx === 5 ? '6+' : (idx + 1)) + '</span><i>' + n + '</i></div>';
    });
    h += '</div></div>';

    // Grid + Detail
    h += '<div class="de-layout"><div class="panel de-grid-wrap">' + '<div class="de-grid">';
    var grouped = groupDeck(r.deck).filter(function (g) {
      if (flt === 'all') return true;
      var t = C[g.inst.id].type;
      if (flt === 'zeichen') return t === 'zeichen' || t === 'bann' || t === 'fund';
      return t === flt;
    });
    grouped.forEach(function (g) {
      var sel = App.ui.deckSel && g.uids.indexOf(App.ui.deckSel) >= 0;
      h += card(g.inst, { size: 'sm', count: g.count, taxed: E.taxed(g.inst.id, stand), cls: sel ? 'sel' : '', attrs: 'data-act="desel" data-uid="' + g.inst.uid + '"' });
    });
    h += '</div></div>';

    h += '<div class="panel de-side">' + '<h2>Karten-Detail</h2>';
    var selC = r.deck.filter(function (c) { return c.uid === App.ui.deckSel; })[0] || (grouped[0] && grouped[0].inst);
    if (selC) {
      var upC = Gm.upCost(selC);
      h += '<div class="sdcard">' + card(selC, { size: 'lg', taxed: E.taxed(selC.id, stand) }) + '</div>';
      h += '<div class="btn-row" style="margin-top:10px;justify-content:center">';
      if (!selC.lvl) h += '<button class="btn primary" data-act="deupgrade" data-uid="' + selC.uid + '"' + (r.gold < upC ? ' disabled' : '') + '>Aufwerten (' + upC + ' Gold)</button>';
      else h += '<span class="muted">★ Aufgewertet</span>';
      h += '<button class="btn" data-act="deremove" data-uid="' + selC.uid + '"' + (r.deck.length <= 20 ? ' disabled' : '') + '>Aus Deck entfernen</button>';
      h += '</div>';
    }
    if (App.ui.msg) h += '<div class="msgline" style="margin-top:8px">' + esc(App.ui.msg) + '</div>';
    h += '<div class="btn-row" style="margin-top:14px;justify-content:center"><button class="btn" data-act="nav" data-to="map">Zurück zur Hauptkarte</button></div>';
    h += '</div></div>';
    return h;
  }

  /* ---------- Ereignis ---------- */
  function sEvent() {
    var evId = App.ui.eventId || 'wolf_am_pfad', ev = D.EVENTS[evId] || D.EVENTS.wolf_am_pfad;
    var doneChoice = App.run.eventsDone[evId];
    var h = '<div class="h-row"><h1>' + esc(ev.title) + '</h1><span class="sub">' + esc(ev.place) + '</span></div>';
    h += '<div class="event-layout"><div class="event-art"><img src="' + img(ev.art) + '" alt=""></div><div>';
    h += '<div class="panel tight">' + '<p>' + esc(ev.text) + '</p></div>';
    if (!doneChoice) {
      h += '<div class="choices">';
      ev.choices.forEach(function (ch) {
        h += '<button class="choice" data-act="evpick" data-ev="' + evId + '" data-id="' + ch.id + '"><b>' + esc(ch.label) + '</b><div>' + esc(ch.desc) + '</div><div class="muted" style="font-size:12px;margin-top:2px">' + esc(ch.effect) + '</div></button>';
      });
      h += '</div>';
    } else {
      var ch = ev.choices.filter(function (c) { return c.id === doneChoice; })[0];
      h += '<div class="hint" style="margin-top:12px"><em>Ergebnis:</em> ' + esc(ch ? ch.res : '') + '</div>';
      h += '<div class="btn-row" style="margin-top:12px"><button class="btn primary" data-act="nav" data-to="map">Zur Hauptkarte</button></div>';
    }
    h += '</div></div>';
    return h;
  }

  /* ---------- Belohnung & Pfadende ---------- */
  function sReward() {
    var r = App.run, stand = E.standing(r.deck, hero().facs);
    var h = '<div class="h-row"><h1>' + (r.result === 'win' ? 'Der Pfad ist geschafft!' : 'Sieg') + '</h1><span class="sub">Wählt eine Karte für euren Stapel, oder keine.</span></div>';
    h += '<div class="rew-grid">';
    r.reward.forEach(function (id) {
      h += '<div class="rew-col">' + card({ uid: 'r_' + id, id: id, lvl: 0 }, { size: 'lg', taxed: E.taxed(id, stand) });
      h += '<button class="btn primary" data-act="pickrew" data-id="' + id + '">Nehmen</button></div>';
    });
    h += '</div><div class="btn-row" style="justify-content:center;margin-top:14px"><button class="btn" data-act="pickrew" data-id="">Keine Karte nehmen</button></div>';
    return h;
  }

  function sEnd() {
    var r = App.run, win = r.result === 'win', opts = Gm.metaOptions(r);
    var h = '<div class="end-wrap"><div class="h-row"><h1>' + (win ? 'Gebiet I bezwungen!' : 'Der Pfad endet hier') + '</h1><span class="sub">' + esc(r.name) + ', ' + hero().name + '</span></div>';
    h += '<img class="end-art" src="' + img(win ? 'loc_dorf' : 'loc_krypta') + '" alt="">';
    h += '<div class="panel tight">' + '<p>' + (win ? 'Morhilds Krypta ist gefallen. Das Umland von Unterorten atmet auf — und der Weg nach Aschenstadt liegt vor euch.' : 'Euer Leben ist aufgebraucht. Nehmt einen kleinen Trost mit für den nächsten Versuch.') + '</p>';
    h += '<p class="muted">Begegnungen gewonnen: ' + r.fights.length + ' von 8 · Stapel: ' + r.deck.length + ' Karten · Gold: ' + r.gold + '</p></div>';
    if (!r.metaDone) {
      h += '<h2 class="sub" style="margin:14px 0 0;font-family:Cinzel,Georgia,serif;letter-spacing:.1em">' + (win ? 'Eine Mitnahme wählen' : 'Trostpreis') + '</h2>';
      h += '<div class="take" style="grid-template-columns:repeat(' + opts.length + ',1fr)">';
      opts.forEach(function (o, i) {
        var art = o.kind === 'card' ? C[o.id].art : (o.kind === 'gold' ? 'muenze' : 'brot');
        h += '<button class="take-opt" data-act="meta" data-i="' + i + '"><span class="take-img"><img src="' + img(art) + '" alt=""></span><span class="take-txt"><b>' + (o.kind === 'card' ? 'Karte' : (o.kind === 'gold' ? 'Gold' : 'Leben')) + '</b><p>' + esc(o.text) + '</p></span></button>';
      });
      h += '</div>';
    } else {
      h += '<div class="hint" style="margin-top:12px"><em>Gespeichert:</em> ' + esc(r.metaText) + '</div>';
      h += '<div class="btn-row" style="margin-top:12px"><button class="btn primary" data-act="endmenu">Zurück zum Startmenü</button></div>';
    }
    return h + '</div>';
  }

  /* ---------- Kampf-HUD (Leben, Wille, Korruption, Phasen, Ortswirkung, Ausrüstung) ---------- */
  function pips(val, max, cls) {
    var s = '';
    for (var i = 0; i < max; i++) s += '<i class="pip ' + cls + (i < val ? ' on' : '') + '"></i>';
    return s;
  }

  function hud(c, k) {
    var st = c.state, s = st[k], pct = Math.max(0, Math.min(100, Math.round(s.hp * 100 / s.maxHp)));
    var art = k === 'e' ? c.enc.art : hero().art;
    var sub = k === 'e' ? c.enc.sub : hero().name;
    var h = '<div class="hud ' + k + '"><img src="' + img(art) + '" alt="">';
    h += '<div class="hud-id"><div class="hn">' + esc(s.name) + '</div><div class="hs">' + esc(sub) + '</div></div>';
    h += '<div class="hud-bars">';
    h += '<div class="hpbar"><div class="hpfill" style="width:' + pct + '%"></div><span>' + Math.max(0, s.hp) + ' / ' + s.maxHp + ' Leben</span></div>';
    h += '<div class="res-row">';
    h += '<span class="res" title="Asche zum Ausspielen"><b>Asche</b> ' + s.ash + '/' + s.maxAsh + ' ' + pips(s.ash, Math.max(s.maxAsh, 1), 'ashp') + '</span>';
    h += '<span class="res" title="Wille (0–5): geistiger Widerstand gegen Verführung, Betörung, Wankelmut & Seelenbann"><b>Wille</b> ' + s.will + '/5 ' + pips(s.will, 5, 'willp') + '</span>';
    h += '<span class="res' + (s.corr >= 3 ? ' warn' : '') + '" title="Korruption (0–6): ab 3 +1 Verfall; bei 6 −2 Leben & auf 4"><b>Korruption</b> ' + s.corr + '/6 ' + pips(s.corr, 6, 'corrp') + '</span>';
    if (s.debt) h += '<span class="tagt bad">Schuld ' + s.debt + '</span>';
    if (s.silence) h += '<span class="tagt">Stille ' + s.silence + '</span>';
    h += '</div></div>';
    h += '<div class="hud-cnt">Stapel ' + s.deck.length + '<br>Hand ' + s.hand.length + '<br>Ablage ' + s.discard.length + '</div></div>';
    return h;
  }

  function phaseBar(c) {
    var cur = c.phase === 'block' ? 'block' : (c.phase === 'e' ? 'enemy' : (Object.keys(c.press).length ? 'atk' : 'main'));
    var steps = [['start', 'Auftakt'], ['main', 'Hauptphase'], ['atk', 'Angriff'], ['block', 'Blocken'], ['enemy', 'Gegnerzug']];
    return '<div class="phasebar">' + steps.map(function (s) {
      return '<span class="ph' + (cur === s[0] ? ' on' : '') + '">' + s[1] + '</span>';
    }).join('<i class="pharr">›</i>') + '<span class="phturn">Runde ' + c.state.turn + '</span></div>';
  }

  function locBanner(c) {
    var st = c.state, loc = st.loc;
    if (!loc) return '';
    var canPay = c.phase === 'p' && !c.busy && E.canTriggerLoc(st, 'p').ok;
    var h = '<div class="locbar"><div class="loc-l"><b>Ort · ' + esc(loc.place) + ': ' + esc(loc.name) + '</b> <span class="loc-k">' + esc(loc.kind) + '</span> — ' + esc(loc.text) + '</div>';
    if (loc.paid) {
      h += '<button class="btn small' + (canPay ? ' primary' : '') + '" data-act="locact"' + (canPay ? '' : ' disabled') + '>' + esc(loc.paid.label) + '</button>';
    }
    h += '</div>';
    return h;
  }

  function equipRackHtml(c, k) {
    var s = c.state[k];
    if (!s.equips || !s.equips.length) return '';
    var h = '<div class="eqrack"><span class="eqrlbl">Ausrüstung:</span>';
    s.equips.forEach(function (eq) {
      var b = C[eq.id], es = E.stat(eq);
      var bearer = eq.bearer ? s.board.filter(function (u) { return u.uid === eq.bearer; })[0] : null;
      var sel = k === 'p' && c.eqSel === eq.uid;
      h += '<button class="eqchip' + (sel ? ' on' : '') + (bearer ? ' attached' : ' free') + '" ' + (k === 'p' ? 'data-act="seleq" data-uid="' + eq.uid + '"' : '') + ' data-pv="' + eq.uid + '" title="' + esc(E.text(eq)) + '">';
      h += '<img src="' + img(b.art) + '" alt=""><span><b>' + esc(b.short) + '</b> <i>' + (bearer ? 'an ' + C[bearer.id].short : 'frei · Ausr. ' + es.eqCost) + '</i></span></button>';
    });
    return h + '</div>';
  }

  function fieldHtml(c, k) {
    var st = c.state, s = st[k];
    var h = '<div class="field ' + k + '">';
    if (!s.board.length) h += '<span class="muted" style="font-size:12px;padding:6px">Keine Personen auf dem Feld</span>';
    s.board.forEach(function (i) {
      var cls = '', tag = '';
      if (i.fresh) { cls += ' fresh'; tag = 'frisch'; }
      if (i.exhausted) cls += ' exh';
      if (i.frozen) tag = 'Frost';
      if (i.charmed) tag = 'Betört';
      if (k === 'p' && c.press[i.uid]) { cls += ' atk-sel'; tag = 'greift an'; }
      if (k === 'p' && c.blkSel === i.uid) { cls += ' blk-sel'; tag = 'Blocker'; }
      if (k === 'e' && c.phase === 'block' && c.incoming.indexOf(i.uid) >= 0) { cls += ' inc'; tag = 'greift an'; }
      if (k === 'e' && c.blocks && c.blocks[i.uid]) {
        var bl = st.p.board.filter(function (x) { return x.uid === c.blocks[i.uid]; })[0];
        tag = 'geblockt: ' + (bl ? C[bl.id].short : '?');
      }
      if ((c.tgtNeed === 'own' && k === 'p') || (c.eqSel && k === 'p')) cls += ' tgt';
      if (c.tgtNeed === 'enemy' && k === 'e' && !E.hasKw(i, 'bannfest', s, st)) cls += ' tgt';
      h += card(i, { size: 'sm', side: s, st: st, cls: cls, tag: tag, attrs: 'data-act="unit" data-side="' + k + '" data-uid="' + i.uid + '" data-pv="' + i.uid + '"' });
    });
    h += '</div>' + equipRackHtml(c, k);
    return h;
  }

  function findCardByUid(st, uid) {
    var lists = [st.p.hand, st.p.board, st.p.equips, st.e.board, st.e.equips];
    for (var x = 0; x < lists.length; x++) {
      var found = (lists[x] || []).filter(function (i) { return i.uid === uid; })[0];
      if (found) return { inst: found, side: x < 3 ? st.p : st.e };
    }
    return null;
  }

  function sCombat() {
    var c = App.combat, st = c.state;
    var h = '<div class="combat"><div class="cb-main">';
    h += phaseBar(c) + locBanner(c);
    if (st.extraWin) h += '<div class="extrawin-bar">' + esc(st.extraWin.text) + '</div>';
    h += hud(c, 'e');
    // Gegner-Absicht oder Block-Banner
    if (c.phase === 'block') {
      var unb = c.incoming.filter(function (u) { return !c.blocks[u]; }).reduce(function (sum, u) {
        var a = st.e.board.filter(function (x) { return x.uid === u; })[0];
        return sum + (a ? E.stat(a, st.e, st).atk : 0);
      }, 0);
      h += '<div class="intent blk"><b>Angriff</b> ' + c.incoming.length + ' Angreifer · Blocker wählen, dann Angreifer · Ungeblockt: ' + unb + ' Schaden</div>';
    } else {
      var it = E.enemyIntent(st), parts = [];
      if (it.plays.length) parts.push('spielt evtl. ' + it.plays.join(', '));
      if (it.attackers) parts.push('droht mit ' + it.attackers + ' Angreifer(n) (Druck ' + it.power + ')');
      h += '<div class="intent"><b>Absicht</b> ' + (parts.length ? parts.join(' · ') : 'wartet ab') + '</div>';
    }
    h += fieldHtml(c, 'e');
    h += '<div class="mid"><span class="msgline" id="msg">' + esc(c.msg || '') + '</span></div>';
    h += fieldHtml(c, 'p') + hud(c, 'p');

    // Hand
    h += '<div class="hand" id="hand">';
    st.p.hand.forEach(function (i) {
      var chk = E.canPlay(st, 'p', i);
      var cls = (c.sel === i.uid ? 'sel ' : '') + (chk.ok && c.phase === 'p' ? '' : 'dim');
      h += card(i, { size: 'sm', cost: E.costOf(st, 'p', i), taxed: E.taxed(i.id, st.p.standing), cls: cls, attrs: 'data-act="hand" data-uid="' + i.uid + '" data-pv="' + i.uid + '"' });
    });
    h += '</div>';

    // Aktionsleiste
    h += '<div class="btn-row cb-acts">';
    if (c.phase === 'p') {
      var pCount = Object.keys(c.press).length;
      h += '<button class="btn primary" data-act="playbtn"' + (!c.sel ? ' disabled' : '') + '>Karte spielen</button>';
      h += '<button class="btn primary" data-act="attack"' + (!pCount ? ' disabled' : '') + '>Angreifen (' + pCount + ')</button>';
      // Sonderaktionen für ausgewählte eigene Einheit (Sold, Verfall aufhalten, Seelenbann II)
      var selU = st.p.board.filter(function (u) { return u.uid === c.pvUid; })[0];
      if (selU && E.hasKw(selU, 'sold', st.p, st) && !selU.soldUsed && st.p.ash >= 1) {
        h += '<button class="btn" data-act="sold" data-uid="' + selU.uid + '">Sold (+2/+0 · 1 Asche)</button>';
      }
      if (selU && selU.grabsold && !st.p.holdUsed && !selU.holdDecay && st.p.ash >= 1) {
        h += '<button class="btn" data-act="holdv" data-uid="' + selU.uid + '">Verfall aufhalten (1 Asche)</button>';
      }
      if (selU && selU.sb === 1 && st.p.ash >= 1) {
        h += '<button class="btn" data-act="deepensb" data-uid="' + selU.uid + '">Seelenbann II (1 Asche)</button>';
      }
      h += '<button class="btn" data-act="endturn">Zug beenden</button>';
    } else if (c.phase === 'block') {
      h += '<button class="btn primary" data-act="confirmblk">' + (Object.keys(c.blocks).length ? 'Blocken bestätigen' : 'Nicht blocken') + '</button>';
      h += '<button class="btn" data-act="clearblk">Zuordnung löschen</button>';
    }
    h += '</div></div>';

    // Rechte Spalte: Großansicht + Stehende Fraktionen + Log
    var pvObj = findCardByUid(st, c.pvUid || c.sel || (st.p.hand[0] && st.p.hand[0].uid) || (st.p.board[0] && st.p.board[0].uid));
    h += '<div class="cb-side"><div class="pv">';
    if (pvObj) h += card(pvObj.inst, { size: 'lg', side: pvObj.side, st: st, taxed: E.taxed(pvObj.inst.id, st.p.standing) });
    else h += '<div class="panel tight"><p class="muted">Karte berühren für Großansicht & Schlüsselwort-Erklärungen.</p></div>';
    h += '</div>';
    h += '<div class="panel tight standbox"><b>Stehend</b> ' + chips(st.p.standing) + (st.p.necroDeck ? '<div class="muted" style="margin-top:4px">Nekromanten-Deck (Grabsold aktiv)</div>' : '') + '</div>';
    h += '<div class="log">' + st.log.slice(-14).map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') + '</div>';
    h += '</div></div>';

    if (st.over) {
      h += '<div class="modal"><div class="box">' + '<h2>' + (st.over === 'win' ? 'Sieg!' : 'Niederlage') + '</h2>';
      h += '<p>' + (st.over === 'win' ? esc(c.enc.name) + ' ist bezwungen. Euer Leben füllt sich nach dem Kampf wieder auf.' : 'Euer Leben fiel auf 0.') + '</p>';
      h += '<div class="btn-row" style="justify-content:center"><button class="btn primary" data-act="aftercombat">Weiter</button></div></div></div>';
    }
    return h;
  }

  /* ---------- Overlays: Sammlung, Regeln & Mechaniken, Einstellungen, Credits ---------- */
  function overlayHtml() {
    var o = App.ovl; if (!o) return '';
    var inner = '';
    if (o === 'rules') {
      var tab = App.ui.rulesTab || 'core';
      inner += '<h2>Regeln & Mechaniken</h2><div class="btn-row" style="justify-content:center;margin-bottom:12px">';
      [['core', 'Grundregeln'], ['facs', '7 Fraktionen'], ['kws', 'Schlüsselwörter'], ['special', 'Verfall & Orte']].forEach(function (t) {
        inner += '<button class="btn small' + (tab === t[0] ? ' primary' : '') + '" data-act="rtab" data-t="' + t[0] + '">' + t[1] + '</button>';
      });
      inner += '</div><div class="rules-body">';
      if (tab === 'core') {
        inner += '<h3>Leben, Wille & Korruption</h3><p><b>Leben:</b> Wer das Leben des Gegners auf 0 bringt, gewinnt. <b>Wille (0–5, Start 3):</b> Geistiger Widerstand gegen Verführung, Betörung, Wankelmut (Stärke 3) und Seelenbann (Stärke 4). Steigt zu Beginn eures Zuges um +1. <i>Preis</i> senkt euren Willen, kein Leben. <b>Korruption (0–6):</b> Ab 3 erhalten eure Personen +1 extra Verfall; bei 6 verliert ihr zu Zugbeginn 2 Leben und sinkt auf 4.</p>';
        inner += '<h3>Asche & Stehende Fraktionen</h3><p>Asche steigt jede Runde um +1 bis 8. Eure zwei häufigsten Fraktionen im Stapel stehen frei (Neutral zählt nicht); Karten einer dritten Fraktion kosten +1 Asche.</p>';
        inner += '<h3>Ausrüstung</h3><p>Ausrüstung wird zuerst ausgelegt und dann gegen ihre <i>Ausrüsten</i>-Kosten an eine eigene Person angelegt (oder für dieselben Kosten umgerüstet). Fällt der Träger, fällt die Ausrüstung ab und bleibt frei liegen.</p>';
      } else if (tab === 'facs') {
        inner += '<h3>Die 7 Hauptfraktionen & ihre Mechaniken</h3><div class="fac-list">';
        ['krone', 'rat', 'nebel', 'gasse', 'tempel', 'nekro', 'soeldner', 'n'].forEach(function (id) {
          var f = fac(id);
          inner += '<div class="fac-item"><span class="chip f-' + id + '">' + f.name + '</span> <b>' + f.elem + '</b> · <i>' + f.mech + '</i><div class="muted">' + f.desc + '</div></div>';
        });
        inner += '</div>';
      } else if (tab === 'kws') {
        inner += '<div class="kw-grid">';
        Object.keys(D.KEYWORDS).forEach(function (k) {
          var kw = D.KEYWORDS[k];
          inner += '<div class="kw-item"><b>' + kw.name + ':</b> ' + kw.desc + '</div>';
        });
        inner += '</div>';
      } else {
        inner += '<h3>Verfall (Stufen 0–4) & Seelenbann</h3><p>Verfall betrifft Menschen und ändert das Kartenbild je Stufe: <b>1 Gezeichnet</b> (+1/0, Wort ruht), <b>2 Rissig</b> (+2/−1, keine Stand-Boni), <b>3 Verrottet</b> (+3/−2, wird Untoter/Nekromanten, erhält Durchbruch & Wiederkehr, 1 Leben Verlust + 1 Korruption; gegn. Verfall 3 übernimmt die Kontrolle!), <b>4 Gebein</b> (+4/−3, kein Wiederkehr, nächster Verfall = Zerfall mit −1 Leben). Decks mit ≥10 Nekromanten-Karten geben eigenen Menschen <b>Grabsold</b> (+1 Verfall/Zugende, 1×/Zug für 1 Asche aufhaltbar).</p>';
        inner += '<h3>Ortswirkungen</h3><p>Es gibt keine Ortskarten mehr. Jeder Kampfplatz hat 2–4 Varianten, die für beide Seiten gelten — manche mit bezahlter Aktion im Kampf-HUD.</p>';
      }
      inner += '</div>';
    } else if (o === 'collection') {
      var cf = App.ui.colFilter || 'all';
      inner += '<h2>Kartensammlung</h2><div class="btn-row" style="flex-wrap:wrap;justify-content:center;margin-bottom:10px">';
      [['all', 'Alle'], ['krone', 'Vael'], ['rat', 'Dorfrat'], ['nebel', 'Nebel'], ['gasse', 'Gasse'], ['tempel', 'Glocke'], ['nekro', 'Nekro'], ['soeldner', 'Söldner'], ['n', 'Neutral']].forEach(function (f) {
        inner += '<button class="btn small' + (cf === f[0] ? ' primary' : '') + '" data-act="cfilter" data-f="' + f[0] + '">' + f[1] + '</button>';
      });
      inner += '</div><div class="col-grid">';
      Object.keys(C).filter(function (id) { return C[id].pool && (cf === 'all' || C[id].fac === cf); }).forEach(function (id) {
        inner += card({ uid: 'col_' + id, id: id, lvl: 0 }, { size: 'md' });
      });
      inner += '</div>';
    } else if (o === 'settings') {
      var sp = (App.meta.prefs && App.meta.prefs.speed) || 'normal';
      inner += '<h2>Einstellungen</h2>';
      inner += '<div class="set-row"><span>Animationsgeschwindigkeit</span><div class="btn-row">';
      [['normal', 'Normal'], ['fast', 'Schnell'], ['off', 'Aus']].forEach(function (x) {
        inner += '<button class="btn small' + (sp === x[0] ? ' primary' : '') + '" data-act="setspeed" data-v="' + x[0] + '">' + x[1] + '</button>';
      });
      inner += '</div></div>';
      inner += '<div class="set-row"><span>Spielstand & Mitnahmen</span><button class="btn" data-act="wipe">Alles zurücksetzen</button></div>';
    } else if (o === 'credits') {
      inner += '<h2>Credits</h2><p><b>Aschenkrone · Kartenspiel</b> — Spielbare Vollversion (Designstand 1.1.2027).</p>';
      inner += '<p class="muted">Reines HTML/CSS/JS ohne externe Abhängigkeiten, offline spielbar über <code>index.html</code> und online über GitHub Pages. Illustrationen aus dem Aschenkrone-Fundus sowie eigens erstellte Kreatur-Artworks.</p>';
    }
    return '<div class="modal" data-act="closeovl"><div class="box wide" data-stop="1">' + inner + '<div class="btn-row" style="justify-content:center;margin-top:14px"><button class="btn primary" data-act="closeovl">Schließen</button></div></div></div>';
  }

  function render() {
    var sc = screenOf(), html = topbar(sc) + '<div class="wrap">';
    if (sc === 'menu') html += sMenu();
    else if (sc === 'map') html += sMap();
    else if (sc === 'shop') html += sShop();
    else if (sc === 'deck') html += sDeckEditor();
    else if (sc === 'event') html += sEvent();
    else if (sc === 'combat') html += sCombat();
    else if (sc === 'reward') html += sReward();
    else if (sc === 'pathend') html += sEnd();
    html += '</div>' + overlayHtml();
    el('app').innerHTML = html;
    save();
  }

  /* ---------- Kampf-Ablauf ---------- */
  function startCombat() {
    var r = App.run, en = Gm.enemyFor(r), h = hero();
    var edeck = [], u = 1;
    Object.keys(en.deck).forEach(function (id) { for (var q = 0; q < en.deck[id]; q++) edeck.push({ uid: 'e' + (u++), id: id, lvl: 0 }); });
    var st = E.newCombat({
      seed: (r.seed * 131 + r.step * 29 + Date.now() % 997) | 0,
      playerName: r.name, playerHp: r.hp, playerWill: r.startWill, playerDeck: r.deck, pref: h.facs, talent: h.talent,
      enemyName: en.name, enemyHp: en.hp, enemyDeck: edeck, aggr: en.aggr,
      locKey: en.loc, locIdx: Gm.pickLocIdx(r, en.loc), extraWin: en.extraWin || null
    });
    App.combat = { state: st, enc: en, phase: 'p', sel: null, eqSel: null, tgtNeed: null, press: {}, blocks: {}, blkSel: null, incoming: [], msg: '', pvUid: null, busy: false };
    E.startTurn(st, 'p');
    App.screen = 'combat';
    render();
  }

  function clearSel(c) { c.sel = null; c.eqSel = null; c.tgtNeed = null; }

  function tryPlay(c, uid, tgtUid) {
    var r = E.playCard(c.state, 'p', uid, tgtUid);
    if (r.need && !tgtUid) { c.tgtNeed = r.need; c.msg = r.need === 'own' ? 'Eigene Person als Ziel antippen.' : 'Gegnerische Person als Ziel antippen.'; render(); return; }
    if (!r.ok) { c.msg = r.why; render(); return; }
    clearSel(c); c.msg = ''; render();
  }

  function runEnemyTurn() {
    var c = App.combat, st = c.state;
    if (!c || st.over) return;
    c.phase = 'e'; c.busy = true; clearSel(c); c.press = {};
    E.startTurn(st, 'e');
    if (st.over) { c.busy = false; render(); return; }
    E.aiPlayAll(st, 'e');
    if (st.over) { c.busy = false; render(); return; }
    var atks = E.aiChooseAttackers(st, 'e', st.aggr);
    if (atks.length && st.p.board.some(function (u) { return !u.exhausted; })) {
      c.incoming = atks; c.blocks = {}; c.blkSel = null; c.phase = 'block'; c.busy = false;
      c.msg = 'Gegner greift an! Eigene Blocker wählen oder „Nicht blocken“.';
      render();
      return;
    }
    if (atks.length) E.resolveAttack(st, 'e', atks, {});
    finishEnemyTurn();
  }

  function finishEnemyTurn() {
    var c = App.combat, st = c.state;
    if (!c || st.over) { if (c) { c.busy = false; render(); } return; }
    E.endTurn(st, 'e');
    if (st.over) { c.busy = false; render(); return; }
    c.incoming = []; c.blocks = {}; c.blkSel = null; c.phase = 'p'; c.busy = false; c.msg = '';
    E.startTurn(st, 'p');
    render();
  }

  function blockedBy(c, bUid) {
    var ks = Object.keys(c.blocks);
    for (var i = 0; i < ks.length; i++) if (c.blocks[ks[i]] === bUid) return ks[i];
    return null;
  }

  /* ---------- Events ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act]');
    if (!t) return;
    if (t.hasAttribute('disabled')) return;
    if (t.dataset.stop) return;
    var act = t.dataset.act;

    if (act === 'closeovl') { if (ev.target.closest('[data-stop]') && t.classList.contains('modal')) return; App.ovl = null; render(); return; }
    if (act === 'ovl') { App.ovl = t.dataset.o; render(); return; }
    if (act === 'rtab') { App.ui.rulesTab = t.dataset.t; render(); return; }
    if (act === 'cfilter') { App.ui.colFilter = t.dataset.f; render(); return; }
    if (act === 'setspeed') { App.meta.prefs.speed = t.dataset.v; render(); return; }
    if (act === 'wipe') { localStorage.removeItem(Gm.META_KEY); App.meta = Gm.newMeta(); App.run = null; App.combat = null; App.ovl = null; App.screen = 'menu'; render(); return; }

    if (act === 'nav') {
      App.ui.msg = ''; App.ui.sel = null;
      if (t.dataset.to === 'map') { App.screen = 'map'; App.ui.pin = nextMark(); }
      else if (t.dataset.to === 'shop') { App.screen = 'shop'; }
      else if (t.dataset.to === 'deck') { App.screen = 'deck'; }
      else if (t.dataset.to === 'menu') { App.screen = 'menu'; }
      render(); return;
    }
    if (act === 'continue') {
      if (App.combat && App.combat.state && !App.combat.state.over) App.screen = 'combat';
      else App.screen = 'map';
      render(); return;
    }
    if (act === 'origin') { App.ui.origin = t.dataset.id; render(); return; }
    if (act === 'start') {
      var inp = el('inp-name'), nm = (inp && inp.value.trim()) || 'Elja';
      App.ui.nameInput = nm;
      App.combat = null;
      App.run = Gm.newRun(App.ui.origin, nm, App.meta, Date.now() % 100000 + 1);
      App.ui.region = 'unterorten'; App.ui.pin = 'ev1'; App.screen = 'map';
      render(); return;
    }
    if (act === 'region') { App.ui.region = t.dataset.id; render(); return; }
    if (act === 'pin') { App.ui.pin = t.dataset.id; render(); return; }
    if (act === 'goshop') { App.ui.shopId = t.dataset.shop || 'maera'; App.ui.sel = null; App.ui.msg = ''; App.screen = 'shop'; render(); return; }
    if (act === 'goevent') { App.ui.eventId = t.dataset.ev; App.screen = 'event'; render(); return; }
    if (act === 'gofight') { startCombat(); return; }

    // Händler
    if (act === 'selware') { App.ui.sel = { kind: 'ware', idx: +t.dataset.i }; App.ui.msg = ''; render(); return; }
    if (act === 'seldeck') { App.ui.sel = { kind: 'deck', uid: t.dataset.uid }; App.ui.msg = ''; render(); return; }
    if (act === 'buy') { var rb = Gm.buy(App.run, App.ui.shopId || 'maera', +t.dataset.i); App.ui.msg = rb.ok ? 'Gekauft!' : rb.why; if (rb.ok) App.ui.sel = null; render(); return; }
    if (act === 'sell') { var rs = Gm.sell(App.run, t.dataset.uid); App.ui.msg = rs.ok ? 'Verkauft (+' + rs.price + ' Gold).' : rs.why; if (rs.ok) App.ui.sel = null; render(); return; }
    if (act === 'upgrade') { var ru = Gm.upgrade(App.run, t.dataset.uid); App.ui.msg = ru.ok ? 'Aufgewertet!' : ru.why; render(); return; }

    // Deck-Editor
    if (act === 'dfilter') { App.ui.deckFilter = t.dataset.f; render(); return; }
    if (act === 'desel') { App.ui.deckSel = t.dataset.uid; App.ui.msg = ''; render(); return; }
    if (act === 'deupgrade') { var rdu = Gm.upgrade(App.run, t.dataset.uid); App.ui.msg = rdu.ok ? 'Karte aufgewertet!' : rdu.why; render(); return; }
    if (act === 'deremove') { var rdr = Gm.removeCard(App.run, t.dataset.uid); App.ui.msg = rdr.ok ? 'Karte aus dem Deck entfernt.' : rdr.why; if (rdr.ok) App.ui.deckSel = null; render(); return; }

    // Ereignis, Belohnung, Pfadende
    if (act === 'evpick') { Gm.applyEvent(App.run, t.dataset.ev, t.dataset.id); render(); return; }
    if (act === 'pickrew') { Gm.pickReward(App.run, t.dataset.id || null); App.screen = App.run.result ? 'pathend' : 'map'; App.ui.pin = nextMark(); render(); return; }
    if (act === 'meta') {
      var opts = Gm.metaOptions(App.run), opt = opts[+t.dataset.i];
      if (opt) { Gm.applyMeta(App.meta, opt, App.run); App.run.metaDone = true; App.run.metaText = opt.text; render(); }
      return;
    }
    if (act === 'endmenu') { App.run = null; App.combat = null; App.screen = 'menu'; render(); return; }

    // Kampf
    var c = App.combat; if (!c) return;
    var st = c.state;
    if (act === 'aftercombat') {
      var won = st.over === 'win';
      App.combat = null;
      if (won) { Gm.winFight(App.run); App.screen = 'reward'; }
      else { Gm.loseFight(App.run); App.screen = 'pathend'; }
      render(); return;
    }
    if (c.busy) return;

    if (act === 'hand' && c.phase === 'p') {
      var uid = t.dataset.uid;
      c.pvUid = uid; c.eqSel = null;
      if (c.sel === uid) { tryPlay(c, uid, null); return; }
      c.sel = uid; c.tgtNeed = null;
      var inst = st.p.hand.filter(function (x) { return x.uid === uid; })[0];
      var chk = inst ? E.canPlay(st, 'p', inst) : { ok: false, why: '' };
      c.msg = chk.ok ? 'Nochmal antippen oder „Karte spielen“.' : chk.why;
      render(); return;
    }
    if (act === 'playbtn' && c.phase === 'p' && c.sel) { tryPlay(c, c.sel, null); return; }

    if (act === 'seleq' && c.phase === 'p') {
      var eqUid = t.dataset.uid;
      c.pvUid = eqUid; c.sel = null; c.tgtNeed = null;
      c.eqSel = c.eqSel === eqUid ? null : eqUid;
      c.msg = c.eqSel ? 'Eigene Person zum Ausrüsten/Umrüsten antippen.' : '';
      render(); return;
    }

    if (act === 'unit') {
      var side = t.dataset.side, uUid = t.dataset.uid;
      c.pvUid = uUid;
      if (c.phase === 'p') {
        if (c.eqSel && side === 'p') {
          var req = E.equipTo(st, 'p', c.eqSel, uUid);
          c.msg = req.ok ? '' : req.why; c.eqSel = null; render(); return;
        }
        if (c.tgtNeed) {
          if ((c.tgtNeed === 'own' && side === 'p') || (c.tgtNeed === 'enemy' && side === 'e')) {
            tryPlay(c, c.sel, uUid); return;
          }
        }
        if (side === 'p') {
          var u = st.p.board.filter(function (x) { return x.uid === uUid; })[0];
          if (!u) return;
          if (!E.canAttack(st, 'p', u)) {
            c.msg = u.fresh ? 'Frisch gespielt: kann erst nächste Runde angreifen (blocken schon).' : (u.exhausted ? 'Erschöpft.' : 'Kann nicht angreifen.');
          } else {
            if (c.press[uUid]) delete c.press[uUid]; else c.press[uUid] = true;
            c.msg = '';
          }
          render(); return;
        }
      } else if (c.phase === 'block') {
        if (side === 'p') {
          var bp = st.p.board.filter(function (x) { return x.uid === uUid; })[0];
          if (!bp) return;
          if (blockedBy(c, uUid)) { delete c.blocks[blockedBy(c, uUid)]; c.blkSel = null; c.msg = ''; }
          else if (bp.exhausted) c.msg = 'Erschöpft: kann nicht blocken.';
          else { c.blkSel = c.blkSel === uUid ? null : uUid; c.msg = c.blkSel ? 'Jetzt den Angreifer antippen.' : ''; }
          render(); return;
        } else if (side === 'e') {
          if (c.incoming.indexOf(uUid) < 0) { c.msg = 'Diese Person greift nicht an.'; render(); return; }
          var att = st.e.board.filter(function (x) { return x.uid === uUid; })[0];
          if (c.blocks[uUid] && !c.blkSel) { delete c.blocks[uUid]; c.msg = ''; }
          else if (!c.blkSel) { c.msg = 'Erst einen eigenen Blocker antippen.'; }
          else {
            var blk = st.p.board.filter(function (x) { return x.uid === c.blkSel; })[0];
            if (!E.canBlock(st, 'p', blk, att)) { c.msg = 'Kann diesen Angreifer nicht blocken (Schleier / Schweben).'; }
            else {
              var old = blockedBy(c, c.blkSel); if (old) delete c.blocks[old];
              c.blocks[uUid] = c.blkSel; c.blkSel = null; c.msg = '';
            }
          }
          render(); return;
        }
      }
      render(); return;
    }

    if (act === 'attack' && c.phase === 'p') {
      var list = Object.keys(c.press); if (!list.length) return;
      c.press = {}; clearSel(c);
      E.resolveAttack(st, 'p', list, E.aiChooseBlocks(st, 'e', list));
      render(); return;
    }
    if (act === 'sold' && c.phase === 'p') { var rsold = E.activateSold(st, 'p', t.dataset.uid); c.msg = rsold.ok ? '' : rsold.why; render(); return; }
    if (act === 'holdv' && c.phase === 'p') { var rhv = E.holdVerfall(st, 'p', t.dataset.uid); c.msg = rhv.ok ? '' : rhv.why; render(); return; }
    if (act === 'deepensb' && c.phase === 'p') { var rds = E.deepenSeelenbann(st, 'p', t.dataset.uid); c.msg = rds.ok ? '' : rds.why; render(); return; }
    if (act === 'locact' && c.phase === 'p') { var rla = E.triggerLoc(st, 'p', c.pvUid); c.msg = rla.ok ? '' : rla.why; render(); return; }
    if (act === 'endturn' && c.phase === 'p') {
      clearSel(c); c.press = {};
      E.endTurn(st, 'p');
      if (st.over) { render(); return; }
      c.busy = true; render();
      setTimeout(runEnemyTurn, animMs());
      return;
    }
    if (act === 'confirmblk' && c.phase === 'block') {
      E.resolveAttack(st, 'e', c.incoming, c.blocks);
      finishEnemyTurn(); return;
    }
    if (act === 'clearblk' && c.phase === 'block') { c.blocks = {}; c.blkSel = null; c.msg = ''; render(); return; }
  });

  // Hover-Vorschau im Kampf & auf der Hauptkarte
  document.addEventListener('mouseover', function (ev) {
    if (App.combat && !App.combat.busy) {
      var pvEl = ev.target.closest('[data-pv]');
      if (pvEl && pvEl.dataset.pv !== App.combat.pvUid) {
        App.combat.pvUid = pvEl.dataset.pv;
        var pvBox = document.querySelector('.cb-side .pv');
        if (pvBox) {
          var found = findCardByUid(App.combat.state, pvEl.dataset.pv);
          if (found) pvBox.innerHTML = card(found.inst, { size: 'lg', side: found.side, st: App.combat.state, taxed: E.taxed(found.inst.id, App.combat.state.p.standing) });
        }
      }
    }
    if (screenOf() === 'map') {
      var mkEl = ev.target.closest('.mk[data-id]');
      if (mkEl && mkEl.dataset.id !== App.ui.pin) {
        App.ui.pin = mkEl.dataset.id;
        var mObj = MARKS.filter(function (x) { return x.id === App.ui.pin; })[0];
        var dBox = document.querySelector('.panel.detail');
        if (mObj && dBox) {
          dBox.innerHTML = detailHtml(mObj);
          document.querySelectorAll('.mk.sel').forEach(function (x) { x.classList.remove('sel'); });
          mkEl.classList.add('sel');
        }
      }
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      if (App.ovl) { App.ovl = null; render(); return; }
      if (App.combat) { clearSel(App.combat); App.combat.blkSel = null; App.combat.msg = ''; render(); }
    }
  });

  App.render = render;
  App.startCombat = startCombat;
  G.AKAPP = App;
  load();
  render();
})(window);
