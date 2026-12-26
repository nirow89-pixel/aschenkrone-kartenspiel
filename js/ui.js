/* Oberfläche. Vanilla JS, ohne Module, läuft per Doppelklick (file://). */
(function () {
  'use strict';
  var D = AKDATA, C = D.CARDS, E = AKENGINE, G = AKGAME;
  var app = document.getElementById('app');
  var App = { meta: null, run: null, screen: 'menu', ovl: null, combat: null, ui: { origin: 'nebelwanderer', pin: null, sel: null, msg: '', metaDone: false } };
  window.AKAPP = App;
  App.render = function () { render(); };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, window.AK_FAST ? 0 : ms); }); }
  function img(k) { return 'img/' + k + '.webp'; }

  /* ---------- Speicher ---------- */
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(G.META_KEY) || 'null');
      if (s) { App.meta = s.meta; App.run = s.run ? G.restore(s.run) : null; }
    } catch (e) { App.meta = null; App.run = null; }
    if (!App.meta) App.meta = G.newMeta();
  }
  function save() {
    try {
      var r = App.run ? JSON.parse(JSON.stringify(App.run, function (k, v) { return k === 'rand' ? undefined : v; })) : null;
      localStorage.setItem(G.META_KEY, JSON.stringify({ meta: App.meta, run: r }));
    } catch (e) { /* Speicher voll oder gesperrt: Spiel läuft trotzdem */ }
  }

  /* ---------- Karten-HTML ---------- */
  function kwNames(b) { return b.kw.map(function (k) { return k.charAt(0).toUpperCase() + k.slice(1); }).join(' · '); }
  var ORN = '<svg class="orn" viewBox="0 0 26 26" aria-hidden="true"><path d="M1.5 24.5V9.5C1.5 5 5 1.5 9.5 1.5H24.5" /><path class="o2" d="M5 24.5V11C5 7.7 7.7 5 11 5H24.5"/><path class="o3" d="M8.5 8.5l2.6-2.6 2.6 2.6-2.6 2.6z"/><circle class="o3" cx="3.2" cy="22.8" r="1.1"/><circle class="o3" cx="22.8" cy="3.2" r="1.1"/></svg>';
  var TYPE_ICON = {
    person: '<svg viewBox="0 0 16 16"><circle cx="8" cy="5" r="3"/><path d="M2.5 15c.6-3.6 2.6-5.2 5.5-5.2s4.9 1.6 5.5 5.2z"/></svg>',
    ort: '<svg viewBox="0 0 16 16"><path d="M2 7.5 8 2l6 5.5V15H2z"/><path d="M6.5 15v-4h3v4" fill="#0d0e12"/></svg>',
    fund: '<svg viewBox="0 0 16 16"><path d="M8 1.5 14.5 8 8 14.5 1.5 8z"/></svg>',
    zeichen: '<svg viewBox="0 0 16 16"><path d="M9.2 1 3 9h4.2L6.4 15 13 6.6H8.6z"/></svg>',
    geruecht: '<svg viewBox="0 0 16 16"><path d="M2 3h12v8H8l-3.5 3v-3H2z"/></svg>'
  };
  function facEmblem(f) {
    var inner = {
      krone: '<path d="M3 11.5 2 5l3.2 2.6L8 3.5l2.8 4.1L14 5l-1 6.5z"/>',
      rat: '<path d="M8 2.2c3 2.2 4.2 4.6 3.4 7.2-.6 2-2 3.2-3.4 4.4-1.4-1.2-2.8-2.4-3.4-4.4C3.8 6.8 5 4.4 8 2.2z"/>',
      nebel: '<path d="M11.5 2.6a5.6 5.6 0 1 0 1.9 9.6A6.4 6.4 0 0 1 11.5 2.6z"/>',
      gasse: '<circle cx="8" cy="8" r="4.6"/><circle cx="8" cy="8" r="1.8" fill="#0d0e12"/>',
      tempel: '<path d="M5.2 3.2h5.6l-.6 5.2c1.4.6 2 1.6 2 2.6H3.8c0-1 .6-2 2-2.6z"/><rect x="7.3" y="11.6" width="1.4" height="2.2"/>',
      n: '<path d="M8 2.5 13.5 8 8 13.5 2.5 8z"/>'
    }[f] || '';
    return '<svg viewBox="0 0 16 16" aria-hidden="true">' + inner + '</svg>';
  }
  function card(inst, o) {
    o = o || {};
    var b = C[inst.id], st = E.stat(inst, o.side || null), sz = o.sz || 'md', cost = st.cost, tax = false, cc = '';
    if (o.cs) { var ci = E.costInfo(o.cs.state, o.cs.k, inst); cost = ci.cost; tax = ci.tax; cc = cost > ci.base ? 'up' : (cost < ci.base ? 'down' : ''); }
    else if (o.standing) { tax = E.taxed(inst.id, o.standing); if (tax) { cost += 1; cc = 'up'; } }
    var fk = b.fac === 'n' ? 'neutral' : b.fac;
    var cls = ['card', sz, fk, 'rar' + b.rar, 't-' + b.type];
    if (o.cls) cls.push(o.cls);
    var attrs = o.attrs || '';
    var h = '<div class="' + cls.join(' ') + '" ' + attrs + '>';
    h += '<span class="cf" aria-hidden="true"></span>';
    h += '<span class="ornw tl">' + ORN + '</span><span class="ornw tr">' + ORN + '</span><span class="ornw bl">' + ORN + '</span><span class="ornw br">' + ORN + '</span>';
    h += '<div class="art"><img src="' + img(b.art) + '" alt=""></div>';
    h += '<div class="cost ' + cc + '"><b>' + cost + '</b></div>';
    if (inst.lvl) h += '<span class="lv" title="Aufgewertet">✦</span>';
    if (tax) h += '<span class="tax">+1 Asche</span>';
    if (o.count > 1) h += '<span class="cnt">×' + o.count + '</span>';
    var nm = ((sz === 'xs' || sz === 'sm') && b.short) ? b.short : b.name;
    h += '<div class="banner' + (nm.length > 13 ? ' long' : '') + '"><span>' + esc(nm) + '</span></div>';
    h += '<div class="typ"><span class="ti">' + TYPE_ICON[b.type] + '</span>' + D.TYPES[b.type] + '<i>·</i><span class="fe">' + facEmblem(b.fac) + '</span>' + D.FACS[b.fac].name + '</div>';
    var txt = E.text(inst);
    h += '<div class="txt">' + (txt ? esc(txt) : '<span class="flav">—</span>') + '</div>';
    if (sz === 'lg') {
      var kd = b.kw.map(function (k) { return D.KW[k]; }).filter(Boolean);
      if (tax) kd.push('Fremde Fraktion: kostet 1 Asche mehr, weil sie nicht zu den zwei stehenden Fraktionen eures Stapels gehört.');
      if (b.p) kd.push('Preis ' + b.p + ': ' + b.p + ' Wille beim Ausspielen.');
      if (kd.length) h += '<div class="kwd">' + kd.map(esc).join('<br>') + '</div>';
    } else if (sz === 'sm' && b.kw.length) {
      h += '<div class="kws">' + esc(kwNames(b)) + '</div>';
    }
    if (b.type === 'person') {
      var da = st.atk > (b.atk + (inst.lvl ? 1 : 0)) ? 'hi' : '', defNow = st.def - (inst.dmg || 0);
      var dd = (inst.dmg || 0) > 0 ? 'lo' : (st.def > (b.def + (inst.lvl ? 1 : 0)) ? 'hi' : '');
      h += '<span class="pl atk ' + da + '" title="Druck">' + st.atk + '</span><span class="pl def ' + dd + '" title="Stand">' + defNow + '</span>';
      if (inst.kx && inst.kx.indexOf('schleier') >= 0) h += '<span class="schl">Schleier</span>';
    }
    h += '<span class="rars" aria-hidden="true">' + new Array(b.rar + 1).join('<i></i>') + '</span>';
    if (o.tag) h += '<span class="tagline">' + esc(o.tag) + '</span>';
    return h + '</div>';
  }
  function chips(facs) { return facs.map(function (f) { return '<span class="chip ' + f + '">' + D.FACS[f].name + '</span>'; }).join(''); }

  /* ---------- Rahmen ---------- */
  function hero() { return App.run ? D.HEROES[App.run.heroId] : null; }
  function topbar(scr) {
    var r = App.run, h = hero(), inC = !!App.combat;
    var who = r ? '<div class="travel-who"><img src="' + img(h.art) + '" alt=""><div><strong>' + esc(r.name) + '</strong><span>' + h.name + ' · Wille ' + r.will + ' · <span id="goldv">' + r.gold + '</span> Gold · Stapel ' + r.deck.length + '</span></div></div>'
      : '<div class="travel-who"><div><strong>' + D.TITLE + '</strong><span>' + D.SUB + '</span></div></div>';
    var nav = '';
    if (r) {
      nav += '<button class="nav-btn' + (scr === 'map' ? ' on' : '') + '" data-act="nav" data-to="map"' + (inC || r.result ? ' disabled' : '') + '>Karte</button>';
      nav += '<button class="nav-btn' + (scr === 'shop' ? ' on' : '') + '" data-act="nav" data-to="shop"' + (inC || r.result || r.step >= 4 ? ' disabled' : '') + '>Händler</button>';
      nav += '<button class="nav-btn" data-act="ovl" data-o="deck">Stapel</button><button class="nav-btn" data-act="ovl" data-o="hero">Held</button>';
    }
    nav += '<button class="nav-btn" data-act="ovl" data-o="help">Regeln</button><span class="sp"></span>';
    if (r) nav += '<button class="nav-btn" data-act="menu">Menü</button>';
    return '<header class="travel"><div class="travel-top">' + who + '<div class="dummy-note">' + D.TITLE + '<br>' + D.SUB + ' · kein Kanon</div></div><nav class="travel-nav">' + nav + '</nav></header>';
  }

  function screenOf() {
    if (App.combat) return 'combat';
    if (!App.run || App.screen === 'menu') return 'menu';
    if (App.run.reward) return 'reward';
    if (App.run.result) return 'pathend';
    return App.screen;
  }

  function render() {
    var y = window.scrollY, scr = screenOf(), body = '';
    if (scr === 'menu') body = sMenu();
    else if (scr === 'map') body = sMap();
    else if (scr === 'shop') body = sShop();
    else if (scr === 'event') body = sEvent();
    else if (scr === 'combat') body = sCombat();
    else if (scr === 'reward') body = sReward();
    else if (scr === 'pathend') body = sEnd();
    var top = scr === 'menu' ? '' : topbar(scr);
    app.innerHTML = top + '<div class="page-body" data-scr="' + scr + '">' + body + '</div>' + overlays();
    window.scrollTo(0, y);
    document.body.dataset.screen = scr;
    var lg = document.getElementById('log'); if (lg) lg.scrollTop = lg.scrollHeight;
  }

  /* ---------- Menü ---------- */
  function sMenu() {
    var m = App.meta, o = App.ui.origin, h = '<div class="menu-wrap"><div class="menu-title"><img src="' + img('logo') + '" alt=""><h1>' + D.TITLE + '</h1><div class="sub">' + D.SUB + ' · ein kurzer Pfad, Kämpfe von Hand, kein Autokampf</div></div>';
    if (App.run) h += '<div class="panel"><h2>Laufender Pfad</h2><p>' + esc(App.run.name) + ', ' + D.HEROES[App.run.heroId].name + ' · Schritt ' + Math.min(App.run.step + 1, 4) + ' von 4 · ' + App.run.gold + ' Gold</p><div class="btn-row"><button class="btn primary" data-act="continue">Pfad fortsetzen</button></div></div><div style="height:12px"></div>';
    h += '<div class="panel"><h2>Neuer Pfad: Herkunft wählen</h2><div class="origins">';
    Object.keys(D.HEROES).forEach(function (id) {
      var x = D.HEROES[id], cnt = Object.keys(x.deck).reduce(function (a, k) { return a + x.deck[k]; }, 0);
      h += '<button class="origin' + (o === id ? ' on' : '') + '" data-act="origin" data-id="' + id + '"><img src="' + img(x.art) + '" alt=""><div><b>' + x.name + '</b>' + chips(x.facs) + '<p>' + x.blurb + '</p><p class="muted">' + x.talent + ': ' + x.talentText + '</p><p class="muted">Wille ' + (x.will + (m.will || 0)) + ' · ' + cnt + ' Karten</p></div></button>';
    });
    h += '</div><div class="btn-row" style="align-items:center"><label class="muted">Name&nbsp;<input class="namefield" id="hname" maxlength="18" value="' + esc(App.ui.name || 'Elja') + '"></label><button class="btn primary" data-act="start">Pfad beginnen</button></div></div>';
    h += '<div class="panel" style="margin-top:12px"><h2>Mitnahmen (bleiben nach jedem Pfad)</h2>';
    var mc = (m.cards || []).map(function (id) { return C[id].name; }).join(', ') || 'keine';
    h += '<p>Karten: ' + esc(mc) + ' · Startgold +' + (m.gold || 0) + ' · Wille +' + (m.will || 0) + '</p><p class="muted">Pfade gegangen: ' + m.paths + ' · gewonnen: ' + m.wins + '</p>';
    h += '<div class="btn-row"><button class="btn" data-act="ovl" data-o="help">Regeln</button><button class="btn" data-act="wipe">Spielstand löschen</button></div></div></div>';
    return h;
  }

  /* ---------- Hauptkarte (Gebiete) ---------- */
  var REGIONS = [
    { id: 'unterorten', num: 'I', name: 'Unterorten', sub: 'Erster Kampagnenabschnitt', open: true, art: 'map_unterorten',
      hint: 'Das Dorf, die Schenke und der Nebelpfad. Hier beginnt der erste Pfad.' },
    { id: 'aschenstadt', num: 'II', name: 'Aschenstadt', sub: 'Zweiter Abschnitt', open: false, art: 'loc_burg',
      hint: 'Öffnet sich, wenn der erste Pfad in Unterorten bestanden ist und die Kampagne weitergeht. Burg, Markt, Tempel und Gassen.' },
    { id: 'duesterwald', num: 'III', name: 'Düsterwald', sub: 'Dritter Abschnitt', open: false, art: 'loc_hexenhuette',
      hint: 'Öffnet sich nach dem Abschnitt in Aschenstadt. Hella nennt dort ihren Preis.' },
    { id: 'berum', num: 'IV', name: 'Berum', sub: 'Späterer Ausbau', open: false, art: 'loc_nebelpfad',
      hint: 'Spätere Region am Hafen. Öffnet sich erst in einem späteren Kampagnenabschnitt.' }
  ];
  /* Marker: kind = event | shop | fight | boss. Positionen in % der Kartenfläche. */
  var MARKS = [
    { id: 'event', kind: 'event', x: 30, y: 47, name: 'Der Wolf am Pfad', place: 'Dorfzentrum' },
    { id: 'shop', kind: 'shop', x: 66, y: 57, name: 'Maeras Schenke', place: 'Händlerin' },
    { id: 'fight1', kind: 'fight', x: 41, y: 70, name: 'Räuber am Pfad', place: 'Begegnung I', enemy: 'raeuber', step: 1 },
    { id: 'fight2', kind: 'fight', x: 53, y: 82, name: 'Der Rußwolf', place: 'Begegnung II', enemy: 'russwolf', step: 2 },
    { id: 'boss', kind: 'boss', x: 76, y: 80, name: 'Wer fragt am Ende', place: 'Endkampf', step: 3 }
  ];
  var ICON = {
    event: '<svg viewBox="0 0 24 24"><path d="M12 3.2 20.8 12 12 20.8 3.2 12z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.3 2.4c-.6.3-.9.7-.9 1.4v.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="16.3" r="1" fill="currentColor"/></svg>',
    shop: '<svg viewBox="0 0 24 24"><circle cx="9.4" cy="12.4" r="4.6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="14.8" cy="10.6" r="4.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M14.8 8.4v4.4M13.4 10.6h2.8" stroke="currentColor" stroke-width="1.1"/></svg>',
    fight: '<svg viewBox="0 0 24 24"><path d="M5 4.5 15.5 15M19 4.5 8.5 15" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M4 14.5 9.5 20M20 14.5 14.5 20" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M6.6 17.2 8 18.6M17.4 17.2 16 18.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    boss: '<svg viewBox="0 0 24 24"><path d="M4.5 16.5 3.6 7.6l4.6 3.4L12 5.2l3.8 5.8 4.6-3.4-.9 8.9z" fill="currentColor"/><path d="M5 18.8h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="6" y="10.5" width="12" height="9" rx="1.2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function markState(r, m) {
    if (m.kind === 'shop') return 'open';
    if (m.kind === 'event') return r.step === 0 ? 'open' : 'done';
    if (r.step > m.step) return 'done';
    if (r.step === m.step) return 'open';
    return 'locked';
  }
  function markName(r, m) {
    if (m.id === 'boss') return r.step > 0 ? (r.boss === 'harn' ? 'Harn, Burgvogt' : 'Tamsin, Jägerin') : 'Wer fragt am Ende';
    return m.name;
  }
  function nextMark(r) { return r.step === 0 ? 'event' : ['', 'fight1', 'fight2', 'boss'][r.step] || 'shop'; }
  function regionBar(r) {
    var sel = App.ui.region || 'unterorten', h = '<nav class="regbar" aria-label="Hauptgebiete">';
    REGIONS.forEach(function (g) {
      h += '<button class="regtab' + (sel === g.id ? ' on' : '') + (g.open ? '' : ' locked') + '" data-act="region" data-id="' + g.id + '">' +
        '<span class="rn">' + g.num + '</span><span class="rt"><b>' + g.name + '</b><i>' + (g.open ? 'aktiv · spielbar' : 'gesperrt') + '</i></span>' +
        (g.open ? '' : '<span class="rl">' + ICON.lock + '</span>') + '</button>';
    });
    return h + '</nav>';
  }
  function mapArt() {
    /* Stilisierte Landkarte: gemaltes Regionsbild, darüber Pergament-Schleier, gezeichnete Pfade, Gebietsnamen, Rahmen. */
    var h = '<svg class="mapsvg" viewBox="0 0 1000 670" preserveAspectRatio="none" aria-hidden="true">';
    h += '<defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .75  0 0 0 0 .68  0 0 0 0 .55  0 0 0 .16 0"/></filter>' +
      '<radialGradient id="vig" cx="50%" cy="48%" r="72%"><stop offset="55%" stop-color="#07080b" stop-opacity="0"/><stop offset="100%" stop-color="#07080b" stop-opacity=".82"/></radialGradient>' +
      '<linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1712" stop-opacity=".42"/><stop offset="1" stop-color="#0b0c10" stop-opacity=".55"/></linearGradient></defs>';
    h += '<rect width="1000" height="670" fill="url(#wash)"/><rect width="1000" height="670" filter="url(#grain)"/><rect width="1000" height="670" fill="url(#vig)"/>';
    /* Pfade */
    var P = 'M300 318 C 330 380, 360 420, 410 470 S 480 520, 530 550 S 610 585, 660 610';
    h += '<path d="' + P + '" fill="none" stroke="#0a0b0e" stroke-width="9" stroke-linecap="round" opacity=".55"/>';
    h += '<path d="' + P + '" fill="none" stroke="#d9c39a" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".85"/>';
    h += '<path d="M470 400 C 540 380, 600 372, 660 382" fill="none" stroke="#d9c39a" stroke-width="2.2" stroke-dasharray="1 8" stroke-linecap="round" opacity=".55"/>';
    /* Rahmenlinien der Karte */
    h += '<rect x="10" y="10" width="980" height="650" fill="none" stroke="#c9a66b" stroke-opacity=".55" stroke-width="1.5"/><rect x="17" y="17" width="966" height="636" fill="none" stroke="#c4b8a4" stroke-opacity=".22" stroke-width="1"/>';
    /* Kompass */
    h += '<g transform="translate(905 92)" opacity=".8" stroke="#d9c39a" fill="none"><circle r="30" stroke-opacity=".6"/><circle r="22" stroke-opacity=".3"/><path d="M0 -28 5 0 0 28 -5 0z" fill="#d9c39a" fill-opacity=".55" stroke="none"/><path d="M-28 0 0 -5 28 0 0 5z" fill="#d9c39a" fill-opacity=".3" stroke="none"/><text y="-36" text-anchor="middle" fill="#d9c39a" stroke="none" font-family="Cinzel,Georgia,serif" font-size="13" letter-spacing="2">N</text></g>';
    h += '</svg>';
    /* Gebietsnamen als HTML, damit die Schrift nicht verzerrt */
    h += '<div class="rlabel l1">Die Unterorte</div><div class="rlabel l2">Nebelpfad</div><div class="rlabel l3">Der Düsterwald</div><div class="rlabel l4">nach Aschenstadt</div>';
    return h;
  }
  function detailHtml(r, sel) {
    var g = REGIONS.filter(function (x) { return x.id === (App.ui.region || 'unterorten'); })[0];
    var h = '<aside class="detail panel">';
    if (!g.open) {
      h += '<div class="dhead"><span class="dk">Gesperrtes Gebiet</span><h2>' + g.name + '</h2></div><div class="dart locked"><img src="' + img(g.art) + '" alt=""><span class="dlock">' + ICON.lock + '</span></div>';
      h += '<p>' + g.hint + '</p><p class="muted small">Vorschlag und Ausblick: In der Testversion ist nur Unterorten spielbar.</p>';
      h += '<div class="btn-row"><button class="btn" data-act="region" data-id="unterorten">Zurück nach Unterorten</button></div>';
      return h + '</aside>';
    }
    var m = MARKS.filter(function (x) { return x.id === sel; })[0] || MARKS[0], stt = markState(r, m);
    var kindName = { event: 'Ereignis', shop: 'Händler', fight: 'Quest · Kampf', boss: 'Endkampf' }[m.kind];
    var art = 'loc_dorf', title = markName(r, m), txt = '', meta = '', btn = '';
    var stName = { open: 'offen', done: 'erledigt', locked: 'gesperrt' }[stt];
    if (m.kind === 'event') {
      art = 'loc_nebelpfad'; txt = D.EVENT.text;
      meta = stt === 'done' ? 'Entschieden: ' + (D.EVENT.choices.filter(function (c) { return c.id === r.eventPick; })[0] || {}).title : 'Drei Entscheidungen, jede mit Folgen.';
      btn = stt === 'open' ? '<button class="btn primary" data-act="goevent">Ereignis öffnen</button>' : '';
    } else if (m.kind === 'shop') {
      art = 'maera'; txt = 'Maera steht hinter dem Schanktisch. Karten, Wein und Gerüchte haben ihren Preis.';
      meta = 'Kaufen, verkaufen, aufwerten · ' + r.gold + ' Gold · ' + r.shop.filter(function (w) { return !w.sold; }).length + ' Karten im Angebot';
      btn = '<button class="btn primary" data-act="nav" data-to="shop">Maera besuchen</button>';
    } else {
      var en = m.kind === 'boss' ? (r.step > 0 ? D.ENEMIES[r.boss] : null) : D.ENEMIES[m.enemy];
      art = en ? en.art : 'loc_nebelpfad';
      if (en) { txt = m.kind === 'boss' ? 'Am Ende des Pfades fragt ' + (r.boss === 'harn' ? 'Harn, der Burgvogt' : 'Tamsin, die Jägerin') + ', wem ihr zuerst gedient habt.' : (m.id === 'fight1' ? 'Wegelagerer lauern am Rand des Nebelpfads. Sie wollen den Beutel, nicht das Gespräch.' : 'Der Rußwolf treibt am Nebelpfad. Wer ihn vertreibt, macht den Weg wieder frei.'); meta = esc(en.sub) + ' · Wille ' + en.will + ' · Sieg: +' + en.gold + ' Gold und eine Karte zur Wahl'; }
      else { txt = 'Wer euch am Ende fragt, hängt von eurer Entscheidung im Ereignis ab.'; meta = 'Erst das Ereignis im Dorfzentrum.'; }
      if (stt === 'open' && en) btn = '<button class="btn primary" data-act="fight">Kampf beginnen</button>';
      if (stt === 'locked') meta = r.step === 0 ? 'Erst das Ereignis im Dorfzentrum.' : 'Erst die vorherige Begegnung bestehen.';
      if (stt === 'done') meta = 'Bestanden.';
    }
    h += '<div class="dhead"><span class="dk k-' + m.kind + '"><span class="dki">' + ICON[m.kind] + '</span>' + kindName + '</span><span class="dstat s-' + stt + '">' + stName + '</span><h2>' + esc(title) + '</h2><span class="dplace">' + esc(m.place) + '</span></div>';
    h += '<div class="dart"><img src="' + img(art) + '" alt=""></div><p>' + esc(txt) + '</p><p class="dmeta">' + meta + '</p>';
    if (btn) h += '<div class="btn-row">' + btn + '</div>';
    h += '<div class="dsep"></div><h3 class="dsub">Pfad</h3><ul class="steps">';
    D.STEPS.forEach(function (s, i) {
      var lab = s.label; if (s.id === 'boss') lab = 'Am Ende fragt ' + (r.step > 0 ? (r.boss === 'harn' ? 'Harn' : 'Tamsin') : 'jemand');
      h += '<li class="' + (i < r.step ? 'done' : (i === r.step ? 'now' : '')) + '"><i>' + (i < r.step ? '✓' : (i === r.step ? '›' : '')) + '</i>' + esc(lab) + '</li>';
    });
    h += '</ul><div class="stand muted">' + standLine(r) + '</div></aside>';
    return h;
  }
  function sMap() {
    var r = App.run, region = App.ui.region || 'unterorten', g = REGIONS.filter(function (x) { return x.id === region; })[0];
    var sel = App.ui.pin && MARKS.some(function (m) { return m.id === App.ui.pin; }) ? App.ui.pin : nextMark(r);
    var h = '<div class="h-row maphead"><h1>Hauptkarte</h1><span class="sub">Wählt einen Marker auf der Karte: Quest, Händler oder Ereignis.</span></div>';
    h += regionBar(r);
    h += '<div class="map-layout"><div class="mapframe"><div class="map-art' + (g.open ? '' : ' islocked') + '"><img class="mapbg" src="' + img(g.open ? 'map_unterorten' : g.art) + '" alt="">';
    if (g.open) {
      h += mapArt();
      MARKS.forEach(function (m) {
        var stt = markState(r, m), cls = 'mk k-' + m.kind + ' s-' + stt + (sel === m.id ? ' on' : '') + (stt === 'open' && m.id === nextMark(r) ? ' next' : '');
        h += '<button class="' + cls + '" style="left:' + m.x + '%;top:' + m.y + '%" data-act="pin" data-id="' + m.id + '" aria-label="' + esc(markName(r, m)) + '">' +
          '<span class="mk-ico">' + ICON[m.kind] + (stt === 'done' ? '<span class="mk-badge done">' + ICON.check + '</span>' : '') + (stt === 'locked' ? '<span class="mk-badge lock">' + ICON.lock + '</span>' : '') + '</span>' +
          '<span class="mk-lab">' + esc(markName(r, m)) + '</span></button>';
      });
      h += '<div class="legend"><span><i class="lg-open"></i>offen</span><span><i class="lg-done"></i>erledigt</span><span><i class="lg-locked"></i>gesperrt</span></div>';
    } else {
      h += '<div class="lockedveil"><span class="lv-ico">' + ICON.lock + '</span><b>' + g.name + '</b><span>' + g.sub + ' · gesperrt</span></div>';
    }
    h += '</div></div>' + detailHtml(r, sel) + '</div>';
    return h;
  }
  function standLine(r) {
    var s = E.standing(r.deck, hero().facs);
    return 'Stehende Fraktionen: ' + chips(s) + '<br>Karten einer dritten Fraktion kosten +1 Asche.';
  }

  /* ---------- Ereignis ---------- */
  function sEvent() {
    var ev = D.EVENT, r = App.run, res = App.ui.eventRes, h = '<div class="h-row"><h1>' + ev.title + '</h1><span class="sub">Ereignis</span></div><div class="event"><div class="event-art"><img src="' + img(ev.art) + '" alt=""></div><div>';
    h += '<div class="panel tight"><p>' + esc(ev.text) + '</p></div>';
    if (!res) {
      h += '<div class="choices">';
      ev.choices.forEach(function (c) {
        var eff = c.id === 'harn' ? 'Folge: Königsring in den Stapel, Ruf Haus Vael +1, Dorfrat −1' : (c.id === 'tamsin' ? 'Folge: Tamsin in den Stapel, Ruf Dorfrat +1, Haus Vael −1' : 'Folge: +12 Gold, kein Ruf');
        h += '<button class="choice" data-act="choose" data-id="' + c.id + '"><b>' + c.title + '</b>' + esc(c.text) + '<div class="muted" style="font-size:12px;margin-top:3px">' + eff + '</div></button>';
      });
      h += '</div>';
    } else {
      h += '<div class="hint" style="margin-top:12px"><em>Ergebnis:</em> ' + esc(res.result) + '</div><div class="btn-row"><button class="btn primary" data-act="evdone">Zur Karte</button></div>';
    }
    return h + '</div></div>';
  }

  /* ---------- Händler ---------- */
  function selCard(r) {
    var s = App.ui.sel; if (!s) return null;
    if (s.kind === 'w') { var w = r.shop[s.i]; return w ? { kind: 'w', inst: { id: w.id, lvl: 0 }, w: w } : null; }
    var inst = r.deck.filter(function (c) { return c.id + ':' + c.lvl === s.key; })[0];
    return inst ? { kind: 'd', inst: inst } : null;
  }
  function shopDetail(r) {
    var st = E.standing(r.deck, hero().facs), sc = selCard(r), h = '<div class="sdetail">';
    if (!sc) {
      h += '<div class="sdempty"><span class="sdempty-orn">❖</span><b>Karte wählen</b><p>Tippt eine Karte an, links bei Maeras Ware oder rechts in eurem Stapel. Hier seht ihr sie groß und könnt kaufen, verkaufen oder aufwerten.</p><p class="muted small">Aufwerten: Person +1/+1, Gerücht oder Zeichen stärker, Ort oder Fund etwas billiger.</p></div></div>';
      return h;
    }
    var inst = sc.inst, b = C[inst.id];
    h += '<div class="sdcard">' + card(inst, { sz: 'lg', standing: st }) + '</div><div class="sdinfo">';
    if (sc.kind === 'w') {
      h += '<div class="sdprice"><span>Preis</span><b>' + (sc.w.sold ? 'verkauft' : G.price(b.id) + ' Gold') + '</b></div>';
      if (E.taxed(b.id, st)) h += '<div class="chip warn">fremde Fraktion: +1 Asche</div>';
      h += '<div class="btn-row"><button class="btn primary" data-act="buy" ' + (sc.w.sold || r.gold < G.price(b.id) ? 'disabled' : '') + '>Kaufen</button></div>';
    } else {
      var n = r.deck.filter(function (c) { return c.id === inst.id && c.lvl === inst.lvl; }).length;
      h += '<div class="sdprice"><span>Im Stapel</span><b>×' + n + '</b></div><div class="sdprice"><span>Verkauf</span><b>+' + G.sellPrice(inst) + ' Gold</b></div>';
      h += '<div class="btn-row sdacts"><button class="btn" data-act="sell">Verkaufen</button><button class="btn primary" data-act="upg" ' + (inst.lvl || r.gold < G.upCost(inst) ? 'disabled' : '') + '>' + (inst.lvl ? 'Aufgewertet' : 'Aufwerten (' + G.upCost(inst) + ')') + '</button></div>';
    }
    if (App.ui.msg) h += '<div class="msgline">' + esc(App.ui.msg) + '</div>';
    return h + '</div></div>';
  }
  function groups(deck) {
    var g = {}, order = [];
    deck.forEach(function (c) { var k = c.id + ':' + c.lvl; if (!g[k]) { g[k] = { key: k, inst: c, n: 0 }; order.push(k); } g[k].n++; });
    var arr = order.map(function (k) { return g[k]; });
    var tr = { person: 0, ort: 1, fund: 2, zeichen: 3, geruecht: 4 };
    arr.sort(function (a, b) { var A = C[a.inst.id], B = C[b.inst.id]; return (tr[A.type] - tr[B.type]) || (A.cost - B.cost) || A.name.localeCompare(B.name); });
    return arr;
  }
  function sShop() {
    var r = App.run, st = E.standing(r.deck, hero().facs), h = '';
    h += '<div class="shop-head"><img src="' + img('maera') + '" alt=""><div><h1>Maeras Schenke</h1><div class="sub">„Alles hat seinen Preis. Rechnet nach, bevor ihr trinkt.“</div></div><div class="gold">Gold <b id="gold">' + r.gold + '</b></div></div>';
    h += '<div class="shop3"><div class="panel shopware"><h2>Maeras Ware</h2><div class="shopgrid">';
    r.shop.forEach(function (w, i) {
      var sel = App.ui.sel && App.ui.sel.kind === 'w' && App.ui.sel.i === i;
      h += '<div class="item">' + card({ id: w.id, lvl: 0 }, { sz: 'sm', standing: st, cls: (w.sold ? 'sold ' : '') + (sel ? 'sel' : ''), attrs: 'data-act="pickw" data-i="' + i + '"' }) + '<div class="pr">' + (w.sold ? 'verkauft' : G.price(w.id) + ' Gold') + '</div></div>';
    });
    h += '</div></div><div class="panel shopmid"><h2>Auswahl</h2>' + shopDetail(r) + '</div>';
    h += '<div class="panel shopdeck"><h2>Euer Stapel <span class="h2n">' + r.deck.length + '</span></h2><div class="standline muted">Stehend: ' + chips(st) + '</div><div class="decklist">';
    groups(r.deck).forEach(function (g) {
      var sel = App.ui.sel && App.ui.sel.kind === 'd' && App.ui.sel.key === g.key;
      h += card(g.inst, { sz: 'xs', standing: st, count: g.n, cls: sel ? 'sel' : '', attrs: 'data-act="pickd" data-key="' + g.key + '"' });
    });
    h += '</div></div></div><div class="btn-row shopback"><button class="btn primary" data-act="nav" data-to="map">Zurück zur Hauptkarte</button></div>';
    return h;
  }

  /* ---------- Belohnung ---------- */
  function sReward() {
    var r = App.run, st = E.standing(r.deck, hero().facs), last = r.result === 'win';
    var h = '<div class="h-row"><h1>' + (last ? 'Der Pfad ist geschafft' : 'Sieg') + '</h1><span class="sub">Wählt eine Karte für euren Stapel, oder keine.</span></div>';
    h += '<div class="res-line">+ ' + (App.ui.lastGold || 0) + ' Gold</div><div class="rewrow">';
    r.reward.forEach(function (id) { h += '<div class="item">' + card({ id: id, lvl: 0 }, { sz: 'lg', standing: st }) + '<button class="btn primary" data-act="rew" data-id="' + id + '">Nehmen</button></div>'; });
    h += '</div><div class="btn-row" style="justify-content:center"><button class="btn" data-act="rew" data-id="">Keine Karte nehmen</button></div>';
    return h;
  }

  /* ---------- Pfadende ---------- */
  function sEnd() {
    var r = App.run, win = r.result === 'win', opts = G.metaOptions(r), h = '<div class="end-wrap">';
    var bossName = r.boss === 'harn' ? 'Harn' : 'Tamsin';
    h += '<div class="h-row"><h1>' + (win ? 'Pfad zu Ende' : 'Der Pfad endet hier') + '</h1><span class="sub">' + esc(r.name) + ', ' + hero().name + '</span></div>';
    h += '<img class="end-art" src="' + img(win ? 'loc_dorf' : 'loc_nebelpfad') + '" alt="">';
    h += '<div class="panel tight"><p>' + (win ? esc(bossName + ' hat gefragt und eure Antwort gehört. Der Pfad ist offen, der Wolf weicht, und das Dorf redet.') : 'Euer Wille ist aufgebraucht. Der Nebel nimmt, was ihr nicht halten konntet.') + '</p>';
    h += '<p class="muted">Begegnungen gewonnen: ' + r.fights.length + ' von 3 · Stapel: ' + r.deck.length + ' Karten · Gold übrig: ' + r.gold + '</p></div>';
    if (!r.metaDone) {
      h += '<h2 class="sub" style="margin:14px 0 0;font-family:Cinzel,Georgia,serif;letter-spacing:.1em">' + (win ? 'Eine Sache nehmt ihr mit' : 'Ein kleiner Trost') + '</h2><div class="take" style="grid-template-columns:repeat(' + opts.length + ',1fr)">';
      opts.forEach(function (o, i) {
        var art = o.kind === 'card' ? C[o.id].art : (o.kind === 'gold' ? 'muenze' : 'brot');
        h += '<button class="take-opt" data-act="meta" data-i="' + i + '"><span class="take-img"><img src="' + img(art) + '" alt=""></span><span class="take-txt"><b>' + (o.kind === 'card' ? 'Karte' : (o.kind === 'gold' ? 'Gold' : 'Wille')) + '</b><p>' + esc(o.text) + '</p></span></button>';
      });
      h += '</div>';
    } else {
      h += '<div class="hint" style="margin-top:12px"><em>Gespeichert.</em> ' + esc(r.metaText || '') + ' Das bleibt für jeden neuen Pfad.</div><div class="btn-row"><button class="btn primary" data-act="newpath">Neuer Pfad</button></div>';
    }
    return h + '</div>';
  }

  /* ---------- Overlays ---------- */
  function overlays() {
    var o = App.ovl, c = App.combat, h = '';
    if (o === 'help') h += '<div class="modal" data-act="closeovl"><div class="box rules" data-stop="1"><h2>Regeln in Kürze</h2>' + rulesHtml() + '<div class="btn-row"><button class="btn primary" data-act="closeovl">Schließen</button></div></div></div>';
    if (o === 'deck' && App.run) h += '<div class="modal" data-act="closeovl"><div class="box" data-stop="1"><h2>Euer Stapel</h2>' + deckHtml() + '<div class="btn-row"><button class="btn primary" data-act="closeovl">Schließen</button></div></div></div>';
    if (o === 'hero' && App.run) h += '<div class="modal" data-act="closeovl"><div class="box" data-stop="1">' + heroHtml() + '<div class="btn-row"><button class="btn primary" data-act="closeovl">Schließen</button></div></div></div>';
    if (c && c.phase === 'over') {
      var win = c.state.over === 'win';
      h += '<div class="modal small"><div class="box" id="overbox"><h2>' + (win ? 'Sieg' : 'Niederlage') + '</h2><p>' + (win ? esc(c.enc.name) + ' weicht. Euer Wille: ' + c.state.p.will + ' von ' + c.state.p.maxWill + ' (er füllt sich nach dem Kampf wieder auf).' : 'Euer Wille ist aufgebraucht. Der Pfad endet hier.') + '</p><div class="btn-row" style="justify-content:center"><button class="btn primary" data-act="overdone">' + (win ? 'Weiter' : 'Zum Pfadende') + '</button></div></div></div>';
    }
    return h;
  }
  function rulesHtml() {
    return '<h3>Ziel</h3><p>Bringt den Willen des Gegners auf 0, bevor euer eigener fällt. Es gibt keinen Autokampf und keine Zeitgrenze.</p>' +
      '<h3>Asche</h3><p>Jede Runde steigt eure Asche um 1 (bis 8). Karten kosten Asche. Eine dritte Fraktion im Stapel kostet +1 Asche (stehend sind die zwei häufigsten Fraktionen; Neutral zählt nicht).</p>' +
      '<h3>Karten</h3><p><b>Person</b>: bleibt liegen, kann angreifen und blocken (max. 6). <b>Ort</b>: dauerhafte Wirkung (max. 2, der älteste geht). <b>Fund</b>: wird an eine eigene Person gelegt. <b>Zeichen</b> und <b>Gerücht</b>: wirken sofort.</p>' +
      '<h3>Kampf</h3><p>Frisch gespielte Personen können nicht angreifen, aber blocken. Wer angreift, ist erschöpft und blockt erst wieder nach dem nächsten eigenen Zug. Bei Angriffen des Gegners wählt ihr selbst die Blocker. Schaden an Personen heilt am Rundenende.</p>' +
      '<h3>Schlüsselwörter</h3>' + Object.keys(D.KW).map(function (k) { return '<p>' + esc(D.KW[k]) + '</p>'; }).join('') +
      '<h3>Bedienung</h3><p>Karte antippen = auswählen, nochmal antippen = spielen (Ziel wird danach angetippt). Eigene Person antippen = zum Angriff vormerken. Dann „Angreifen“. „Zug beenden“ beendet die Runde. Der Gegner zeigt oben seine Absicht.</p>';
  }
  function deckHtml() {
    var r = App.run, st = E.standing(r.deck, hero().facs), cnt = E.counts(r.deck), tot = 0, h = '';
    Object.keys(cnt).forEach(function (k) { tot += cnt[k]; });
    var neutral = r.deck.length - tot;
    h += '<p>' + r.deck.length + ' Karten · Stehende Fraktionen: ' + chips(st) + (Object.keys(cnt).length > 2 ? ' <span class="chip warn">dritte Fraktion kostet +1 Asche</span>' : '') + '</p><div class="facbar">';
    Object.keys(cnt).forEach(function (k) { h += '<i style="width:' + (cnt[k] / r.deck.length * 100) + '%;background:' + D.FACS[k].col + '" title="' + D.FACS[k].name + ' ' + cnt[k] + '"></i>'; });
    h += '<i style="width:' + (neutral / r.deck.length * 100) + '%;background:' + D.FACS.n.col + '"></i></div><div class="muted" style="font-size:12px;margin-bottom:8px">' + Object.keys(cnt).map(function (k) { return D.FACS[k].name + ' ' + cnt[k]; }).join(' · ') + ' · Neutral ' + neutral + '</div><div class="decklist" style="max-height:none">';
    groups(r.deck).forEach(function (g) { h += card(g.inst, { sz: 'md', standing: st, count: g.n }); });
    return h + '</div>';
  }
  function heroHtml() {
    var r = App.run, x = hero(), m = App.meta;
    return '<h2>' + esc(r.name) + ', ' + x.name + '</h2><div class="hero-layout"><img class="hero-port" src="' + img(x.art) + '" alt=""><div><div class="stat-grid"><div class="stat"><b>' + r.will + '</b><span>Wille</span></div><div class="stat"><b>' + r.gold + '</b><span>Gold</span></div><div class="stat"><b>' + r.deck.length + '</b><span>Karten</span></div></div>' +
      '<p><b>' + x.talent + '.</b> ' + x.talentText + '</p><h2>Ruf</h2><ul class="ruf"><li><b>Haus Vael</b><span>' + (r.ruf.krone > 0 ? '+' : '') + r.ruf.krone + '</span></li><li><b>Dorfrat</b><span>' + (r.ruf.rat > 0 ? '+' : '') + r.ruf.rat + '</span></li></ul>' +
      '<h2 style="margin-top:12px">Mitnahmen</h2><p>' + esc((m.cards || []).map(function (id) { return C[id].name; }).join(', ') || 'keine Karten') + ' · Startgold +' + (m.gold || 0) + ' · Wille +' + (m.will || 0) + '</p></div></div>';
  }

  /* ---------- Kampf: Darstellung ---------- */
  function findInst(c, uid) {
    var st = c.state, k, i, s, arr;
    for (k = 0; k < 2; k++) {
      var key = k ? 'e' : 'p'; s = st[key];
      arr = s.hand.map(function (x) { return [x, null, 'hand']; }).concat(s.board.map(function (x) { return [x, key, 'board']; }), s.orts.map(function (x) { return [x, null, 'ort']; }));
      for (i = 0; i < arr.length; i++) if (arr[i][0].uid === uid) return { inst: arr[i][0], side: arr[i][1] ? s : null, where: arr[i][2], k: key };
    }
    return null;
  }
  function hud(c, k) {
    var s = c.state[k], isP = k === 'p', pct = Math.max(0, Math.min(100, s.will / s.maxWill * 100));
    var art = isP ? hero().art : c.enc.art, nm = isP ? App.run.name : c.enc.name, sub = isP ? hero().name : c.enc.sub;
    var pips = ''; for (var i = 0; i < s.maxAsh; i++) pips += '<span class="pip ' + (i < s.ash ? 'f' : '') + '"></span>';
    var tags = '';
    if (s.debt) tags += '<span class="tagt bad" title="' + esc(D.KW.schuld) + '">Schuld ' + s.debt + '</span>';
    if (s.silence) tags += '<span class="tagt" title="' + esc(D.KW.stille) + '">Stille ' + s.silence + '</span>';
    s.curses.forEach(function (x) { tags += '<span class="tagt bad" title="Fluch: verliert Wille zu Beginn des Zuges">Fluch ' + x.n + '×' + x.t + '</span>'; });
    return '<div class="hud" data-k="' + k + '"><img src="' + img(art) + '" alt=""><div class="who"><b>' + esc(nm) + '</b><span>' + esc(sub) + '</span></div><div class="res"><div class="meter"><i style="width:' + pct + '%"></i><em class="wv">' + Math.max(0, s.will) + ' / ' + s.maxWill + ' Wille</em></div><div class="ashp"><span>Asche ' + s.ash + '/' + s.maxAsh + '</span><span>' + pips + '</span>' + tags + '</div></div><div class="meta">Stapel ' + s.deck.length + '<br>Hand ' + s.hand.length + '<br>Ablage ' + s.discard.length + '</div></div>';
  }
  function fieldHtml(c, k) {
    var s = c.state[k], st = c.state, h = '<div class="field"><div class="orts">';
    s.orts.forEach(function (o) {
      var b = C[o.id];
      h += '<div class="ortc ' + (b.fac === 'n' ? '' : b.fac) + '" data-act="card" data-uid="' + o.uid + '" data-where="ort"><img src="' + img(b.art) + '" alt=""><span>' + esc(b.name) + '</span></div>';
    });
    if (!s.orts.length) h += '<div class="empty-slot">kein Ort</div>';
    h += '</div><div class="persons">';
    s.board.forEach(function (p) {
      var cls = [];
      if (p.exhausted) cls.push('exh'); if (p.fresh) cls.push('fresh');
      var tag = '';
      if (k === 'p') {
        if (c.press[p.uid]) cls.push('press');
        if (c.tgtNeed === 'own') cls.push('tgt');
        if (c.phase === 'block') { if (c.blkSel === p.uid) cls.push('blk'); if (blockedBy(c, p.uid)) { cls.push('asg'); tag = 'blockt ' + C[c.state.e.board.filter(function (x) { return x.uid === blockedBy(c, p.uid); })[0].id].name; } }
      } else {
        if (c.tgtNeed === 'enemy') cls.push('tgt');
        if (c.phase === 'block' && c.incoming.indexOf(p.uid) >= 0) { cls.push('att'); if (c.blocks[p.uid]) tag = 'geblockt'; else if (E.hasSchleier(p)) tag = 'Schleier'; }
      }
      h += card(p, { sz: 'sm', side: s, cls: cls.join(' '), tag: tag, attrs: 'data-act="card" data-uid="' + p.uid + '" data-where="' + (k === 'p' ? 'pb' : 'eb') + '"' });
    });
    if (!s.board.length) h += '<div class="empty-slot">keine Personen</div>';
    return h + '</div></div>';
  }
  function blockedBy(c, bUid) { for (var a in c.blocks) if (c.blocks[a] === bUid) return a; return null; }
  function intentHtml(c) {
    var st = c.state;
    if (st.over) return '<b>Ende</b>' + (st.over === 'win' ? 'Der Gegner ist besiegt.' : 'Ihr seid besiegt.');
    if (c.phase === 'e') return '<b>Gegner am Zug</b>' + esc(c.enc.name) + ' handelt …';
    if (c.phase === 'block') {
      var tot = 0; c.incoming.forEach(function (u) { if (!c.blocks[u]) { var p = st.e.board.filter(function (x) { return x.uid === u; })[0]; tot += E.stat(p, st.e).atk; } });
      return '<b>Angriff</b>' + c.incoming.length + ' Angreifer. Blocker wählen, dann den Angreifer. Ungeblockt: ' + tot + ' Schaden.';
    }
    var it = E.intent(st, 'e'), parts = [];
    if (it.plays.length) parts.push('spielt ' + it.plays.map(function (p) { return esc(p.name) + ' (' + p.cost + ')'; }).join(', '));
    if (it.attackers) parts.push('greift mit ' + it.attackers + ' Person' + (it.attackers > 1 ? 'en' : '') + ' an (Druck ' + it.power + (it.schleier ? ', davon ' + it.schleier + ' mit Schleier' : '') + ')');
    return '<b>Absicht</b>' + (parts.length ? parts.join(' · ') : 'wartet ab') + ' <span class="muted">· ' + st.e.hand.length + ' Karten auf der Hand</span>';
  }
  function sCombat() {
    var c = App.combat, st = c.state, h = '<div class="combat"><div class="cb-main">';
    h += hud(c, 'e') + '<div class="intent" id="intent">' + intentHtml(c) + '</div>' + fieldHtml(c, 'e');
    h += '<div class="mid"><span class="msgline" id="msg">' + esc(c.msg || '') + '</span><span class="muted" style="font-size:12px">Runde ' + st.turn + '</span></div>';
    h += fieldHtml(c, 'p') + hud(c, 'p');
    h += '<div class="hand" id="hand">';
    st.p.hand.forEach(function (i) {
      var chk = E.canPlay(st, 'p', i), cls = (c.sel === i.uid ? 'sel ' : '') + (chk.ok && c.phase === 'p' ? '' : 'dim');
      h += card(i, { sz: 'sm', cs: { state: st, k: 'p' }, cls: cls, attrs: 'data-act="card" data-uid="' + i.uid + '" data-where="hand"' });
    });
    if (!st.p.hand.length) h += '<div class="empty-slot">keine Karten auf der Hand</div>';
    h += '</div><div class="actions">' + actionsHtml(c) + '</div></div>';
    h += '<aside class="cb-side"><div class="pv" id="pv">' + pvHtml(c) + '</div><div class="panel stand">' + standCombat(c) + '</div><div class="log" id="log">' + logHtml(c) + '</div></aside></div>';
    return h;
  }
  function actionsHtml(c) {
    var st = c.state, b = '', my = c.phase === 'p' && !c.busy && !st.over;
    if (c.phase === 'block') {
      var n = Object.keys(c.blocks).length;
      return '<button class="btn primary" data-act="confirmblock">' + (n ? 'Blocken bestätigen (' + n + ')' : 'Nicht blocken') + '</button><button class="btn" data-act="clearblock">Zuordnung löschen</button>';
    }
    var sel = c.sel ? findInst(c, c.sel) : null, canP = sel && E.canPlay(st, 'p', sel.inst).ok;
    var np = Object.keys(c.press).length;
    b += '<button class="btn primary" data-act="play" ' + (my && canP ? '' : 'disabled') + '>' + (c.tgtNeed ? 'Ziel antippen …' : 'Karte spielen') + '</button>';
    b += '<button class="btn" data-act="attack" ' + (my && np ? '' : 'disabled') + '>Angreifen (' + np + ')</button>';
    b += '<button class="btn" data-act="end" ' + (my ? '' : 'disabled') + '>Zug beenden</button>';
    if (c.sel || c.tgtNeed || np) b += '<button class="btn" data-act="cancel">Auswahl aufheben</button>';
    return b;
  }
  function pvHtml(c) {
    var f = c.pvUid ? findInst(c, c.pvUid) : null;
    if (!f) return '<div class="muted" style="align-self:center;font-size:12px;text-align:center;padding:20px">Karte berühren, um sie groß zu sehen.</div>';
    var o = { sz: 'lg', side: f.side };
    if (f.where === 'hand' && f.k === 'p') o.cs = { state: c.state, k: 'p' };
    return card(f.inst, o);
  }
  function standCombat(c) {
    var s = c.state.p, cnt = E.counts(App.run.deck);
    return '<b>Stehend</b> ' + chips(s.standing) + '<br><span class="muted">Dritte Fraktion: +1 Asche.</span>' + (Object.keys(cnt).length > 2 ? ' <span class="tagt bad">im Stapel</span>' : '');
  }
  function logHtml(c) {
    var l = c.state.log.slice(-14), h = '';
    l.forEach(function (t, i) { h += '<div' + (i === l.length - 1 ? ' class="last"' : '') + '>' + esc(t) + '</div>'; });
    return h;
  }

  /* ---------- Kampf: Ablauf ---------- */
  function startCombat() {
    var r = App.run, en = G.enemyFor(r), h = hero();
    var seed = Math.floor(r.rand() * 1e9) + 1;
    var st = E.newCombat({ seed: seed, playerName: 'Ihr', playerWill: r.will, playerDeck: r.deck, pref: h.facs, enemyName: en.name, enemyWill: en.will, enemyDeck: G.enemyDeck(en), aggr: en.aggr, talent: r.heroId === 'ascheadel' ? 'erbe' : 'wegkunde' });
    App.combat = { state: st, enc: en, phase: 'p', sel: null, tgtNeed: null, press: {}, blocks: {}, blkSel: null, incoming: [], msg: '', pvUid: null, busy: false };
    E.startTurn(st, 'p');
    afterAction();
  }
  function afterAction() {
    var c = App.combat; if (!c) return;
    if (c.state.over) { c.phase = 'over'; c.busy = false; }
    render();
  }
  function clearSel(c) { c.sel = null; c.tgtNeed = null; }
  function doPlay(c, tgtUid) {
    var r = E.play(c.state, 'p', c.sel, tgtUid || null);
    if (r.need && !tgtUid) { c.tgtNeed = r.need; c.msg = r.need === 'own' ? 'Eigene Person als Ziel antippen.' : 'Gegnerische Person als Ziel antippen.'; render(); return; }
    if (!r.ok) { c.msg = r.why; render(); return; }
    clearSel(c); c.msg = ''; afterAction();
  }
  function onCard(uid, where) {
    var c = App.combat; if (!c) return;
    c.pvUid = uid;
    if (c.busy || c.phase === 'e' || c.phase === 'over') { updatePv(); return; }
    var st = c.state;
    if (c.phase === 'block') { blockClick(c, uid, where); return; }
    if (where === 'hand') {
      if (c.sel === uid) { doPlay(c, null); return; }
      c.sel = uid; c.tgtNeed = null;
      var f = findInst(c, uid), chk = E.canPlay(st, 'p', f.inst);
      c.msg = chk.ok ? 'Nochmal antippen oder „Karte spielen“.' : chk.why;
      render(); return;
    }
    if (c.tgtNeed === 'enemy' && where === 'eb') { doPlay(c, uid); return; }
    if (c.tgtNeed === 'own' && where === 'pb') { doPlay(c, uid); return; }
    if (where === 'pb') {
      var p = st.p.board.filter(function (x) { return x.uid === uid; })[0];
      if (p.fresh) { c.msg = 'Frisch gespielt: kann in diesem Zug nicht angreifen (blocken schon).'; }
      else if (p.exhausted) { c.msg = 'Erschöpft.'; }
      else if (E.stat(p, st.p).atk <= 0) { c.msg = 'Ohne Druck kein Angriff.'; }
      else { if (c.press[uid]) delete c.press[uid]; else c.press[uid] = true; c.msg = ''; }
      render(); return;
    }
    render();
  }
  function updatePv() { var el = document.getElementById('pv'); if (el && App.combat) el.innerHTML = pvHtml(App.combat); }
  function blockClick(c, uid, where) {
    var st = c.state;
    if (where === 'pb') {
      var p = st.p.board.filter(function (x) { return x.uid === uid; })[0];
      if (blockedBy(c, uid)) { delete c.blocks[blockedBy(c, uid)]; c.blkSel = null; c.msg = ''; }
      else if (p.exhausted) c.msg = 'Erschöpft: kann nicht blocken.';
      else { c.blkSel = c.blkSel === uid ? null : uid; c.msg = c.blkSel ? 'Jetzt den Angreifer antippen.' : ''; }
    } else if (where === 'eb') {
      if (c.incoming.indexOf(uid) < 0) { c.msg = 'Diese Person greift nicht an.'; }
      else {
        var A = st.e.board.filter(function (x) { return x.uid === uid; })[0];
        if (c.blocks[uid] && !c.blkSel) { delete c.blocks[uid]; c.msg = ''; }
        else if (E.hasSchleier(A)) c.msg = 'Schleier: kann nicht geblockt werden.';
        else if (!c.blkSel) c.msg = 'Erst einen eigenen Blocker antippen.';
        else { var o = blockedBy(c, c.blkSel); if (o) delete c.blocks[o]; c.blocks[uid] = c.blkSel; c.blkSel = null; c.msg = ''; }
      }
    }
    render();
  }
  function playerAttack() {
    var c = App.combat, st = c.state, ids = Object.keys(c.press);
    if (!ids.length) return;
    var blocks = E.aiBlocks(st, 'e', ids);
    E.resolve(st, 'p', ids, blocks);
    c.press = {}; c.msg = ''; afterAction();
  }
  async function enemyTurn() {
    var c = App.combat, st = c.state; c.busy = true; c.phase = 'e'; clearSel(c); c.press = {}; c.msg = '';
    E.endTurn(st, 'p'); render(); await wait(500);
    if (App.combat !== c) return;
    E.startTurn(st, 'e'); if (st.over) { afterAction(); return; } render(); await wait(450);
    for (var pass = 0; pass < 2; pass++) {
      var guard = 0, bp;
      while (!st.over && guard++ < 12 && (bp = E.bestPlay(st, 'e'))) {
        var r = E.play(st, 'e', bp.inst.uid, bp.tgt ? bp.tgt.uid : null); if (!r.ok) break;
        render(); await wait(650); if (App.combat !== c) return;
      }
      if (st.over) { afterAction(); return; }
      if (pass === 0) {
        var att = E.aiAttackers(st, 'e', st.aggr);
        if (att.length) {
          c.incoming = att.map(function (i) { return i.uid; }); c.blocks = {}; c.blkSel = null;
          var can = E.possibleBlockers(st, 'p'), open = att.filter(function (a) { return !E.hasSchleier(a); });
          if (can.length && open.length) { c.phase = 'block'; c.busy = false; c.msg = 'Der Gegner greift an. Ihr entscheidet, wer blockt.'; render(); return; }
          E.resolve(st, 'e', c.incoming, {}); render(); await wait(700); if (App.combat !== c) return;
          if (st.over) { afterAction(); return; }
        }
      }
    }
    finishEnemy(c);
  }
  function finishEnemy(c) {
    var st = c.state;
    E.endTurn(st, 'e'); if (st.over) { afterAction(); return; }
    E.startTurn(st, 'p'); c.phase = 'p'; c.busy = false; c.incoming = []; c.blocks = {}; c.blkSel = null; c.msg = '';
    afterAction();
  }
  async function confirmBlock() {
    var c = App.combat, st = c.state; c.busy = true;
    E.resolve(st, 'e', c.incoming, c.blocks); c.phase = 'e'; c.msg = ''; render(); await wait(600);
    if (App.combat !== c) return;
    if (st.over) { afterAction(); return; }
    // zweite Runde Karten des Gegners nach dem Angriff
    var guard = 0, bp;
    while (!st.over && guard++ < 12 && (bp = E.bestPlay(st, 'e'))) { var r = E.play(st, 'e', bp.inst.uid, bp.tgt ? bp.tgt.uid : null); if (!r.ok) break; render(); await wait(650); if (App.combat !== c) return; }
    if (st.over) { afterAction(); return; }
    finishEnemy(c);
  }

  /* ---------- Aktionen ---------- */
  function act(a, el) {
    var d = el.dataset, r = App.run, c = App.combat;
    switch (a) {
      case 'origin': App.ui.origin = d.id; var nf = document.getElementById('hname'); if (nf) App.ui.name = nf.value; render(); return;
      case 'start': {
        var nm = (document.getElementById('hname').value || 'Elja').trim() || 'Elja'; App.ui.name = nm;
        App.run = G.newRun(App.ui.origin, nm, App.meta, Math.floor(Math.random() * 1e9) + 1);
        App.screen = 'map'; App.ui.pin = null; App.ui.sel = null; App.ui.metaDone = false; App.combat = null; save(); render(); return; }
      case 'continue': App.screen = 'map'; if (App.run.step >= 1) App.ui.pin = null; App.combat = null; render(); return;
      case 'wipe': if (window.confirm('Alle Mitnahmen und den laufenden Pfad löschen?')) { App.meta = G.newMeta(); App.run = null; save(); render(); } return;
      case 'menu': App.combat = null; App.screen = 'menu'; App.ui.origin = r ? r.heroId : App.ui.origin; App.run = r; save(); renderMenu(); return;
      case 'nav': if (c) return; App.screen = d.to; App.ui.sel = null; App.ui.msg = ''; render(); return;
      case 'ovl': App.ovl = d.o; render(); return;
      case 'closeovl': App.ovl = null; render(); return;
      case 'pin': App.ui.pin = d.id; render(); return;
      case 'region': App.ui.region = d.id; render(); return;
      case 'goevent': App.ui.eventRes = null; App.screen = 'event'; render(); return;
      case 'choose': App.ui.eventRes = G.applyEvent(r, d.id); save(); render(); return;
      case 'evdone': App.screen = 'map'; App.ui.pin = 'pfad'; App.ui.eventRes = null; render(); return;
      case 'fight': startCombat(); return;
      case 'pickw': App.ui.sel = { kind: 'w', i: +d.i }; App.ui.msg = ''; render(); return;
      case 'pickd': App.ui.sel = { kind: 'd', key: d.key }; App.ui.msg = ''; render(); return;
      case 'buy': { var res = G.buy(r, App.ui.sel.i); App.ui.msg = res.ok ? '' : res.why; save(); render(); return; }
      case 'sell': { var inst = r.deck.filter(function (x) { return x.id + ':' + x.lvl === App.ui.sel.key; })[0]; var rs = G.sell(r, inst.uid); App.ui.msg = rs.ok ? '' : rs.why; if (!r.deck.some(function (x) { return x.id + ':' + x.lvl === App.ui.sel.key; })) App.ui.sel = null; save(); render(); return; }
      case 'upg': { var i2 = r.deck.filter(function (x) { return x.id + ':' + x.lvl === App.ui.sel.key; })[0]; var ru = G.upgrade(r, i2.uid); App.ui.msg = ru.ok ? '' : ru.why; App.ui.sel = ru.ok ? { kind: 'd', key: i2.id + ':1' } : App.ui.sel; save(); render(); return; }
      case 'card': onCard(d.uid, d.where); return;
      case 'play': if (c && c.sel) doPlay(c, null); return;
      case 'attack': playerAttack(); return;
      case 'end': if (c && c.phase === 'p' && !c.busy) enemyTurn(); return;
      case 'cancel': if (c) { clearSel(c); c.press = {}; c.msg = ''; render(); } return;
      case 'confirmblock': confirmBlock(); return;
      case 'clearblock': c.blocks = {}; c.blkSel = null; render(); return;
      case 'overdone': {
        var won = c.state.over === 'win'; App.combat = null;
        if (won) { var w = G.winFight(r); App.ui.lastGold = w.gold; } else G.loseFight(r);
        App.ui.metaDone = false; save(); render(); return; }
      case 'rew': G.pickReward(r, d.id || null); App.ui.pin = 'pfad'; App.screen = 'map'; save(); render(); return;
      case 'meta': { var opts = G.metaOptions(r), o = opts[+d.i]; G.applyMeta(App.meta, o, r); r.metaDone = true; r.metaText = o.text + '.'; save(); render(); return; }
      case 'newpath': App.run = null; App.screen = 'menu'; App.ui.metaDone = false; save(); render(); return;
    }
  }
  function renderMenu() { render(); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    if (t.classList.contains('modal') && e.target.closest('[data-stop]')) return;
    if (t.disabled) return;
    act(t.dataset.act, t);
  });
  document.addEventListener('mouseover', function (e) {
    var t = e.target.closest && e.target.closest('[data-uid]'); var c = App.combat;
    if (!t || !c || c.pvUid === t.dataset.uid) return;
    c.pvUid = t.dataset.uid; updatePv();
  });
  document.addEventListener('mouseover', function (e) {
    var t = e.target.closest && e.target.closest('.mk[data-id]');
    if (!t || document.body.dataset.screen !== 'map' || App.ui.pin === t.dataset.id) return;
    App.ui.pin = t.dataset.id; render();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (App.ovl) { App.ovl = null; render(); } else if (App.combat) act('cancel', document.body); }
  });

  load(); render();
})();
