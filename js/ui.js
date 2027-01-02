/* Oberfläche: Startmenü, Hauptkarte (Gebiete I–IV), 2 Händler, Deck-Editor, Kampf-HUD mit Ortswirkung/Verfall/Ausrüstung, Mid-Combat-Save. */
(function (G) {
  'use strict';
  var D = G.AKDATA, C = D.CARDS, E = G.AKENGINE, Gm = G.AKGAME;
  function FX() { return G.AKFX || null; }
  function PROF() { return G.AKPROFILE || null; }
  function AUD() { return G.AKAUDIO || null; }
  function TUT() { return G.AKTUT || null; }

  var App = {
    meta: null, run: null, screen: 'menu', ovl: null, combat: null,
    ui: {
      origin: 'nebelwanderer', region: 'unterorten', pin: null, shopId: 'maera',
      sel: null, msg: '', deckFilter: 'all', deckSel: null, rulesTab: 'core', menuTab: 'main',
      prevScreen: 'menu', inspectCard: null, tutStep: null,
      col: { fac: 'all', elem: 'all', type: 'all', cost: 'all', rar: 'all', found: 'all', q: '' },
      de: { fac: 'all', type: 'all', cost: 'all', elem: 'all', kw: 'all' }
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
        var r = Object.assign({}, App.run); delete r.rand; delete r._meta;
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

  function defaultPrefs() {
    return { speed: 'normal', fx: 'full', tooltips: true, autoAdvance: true, colShadow: true, muted: false, sfxVol: 0.55, musicVol: 0.35, tutDone: false };
  }
  function markSeen(ids) {
    if (!App.meta) return;
    if (!Array.isArray(App.meta.seen)) App.meta.seen = [];
    var arr = Array.isArray(ids) ? ids : [ids];
    arr.forEach(function (id) {
      if (id && C[id] && App.meta.seen.indexOf(id) < 0) App.meta.seen.push(id);
    });
  }
  function isSeen(id) {
    return !!(App.meta && Array.isArray(App.meta.seen) && App.meta.seen.indexOf(id) >= 0);
  }
  function ensureSeen() {
    if (!App.meta) return;
    if (!Array.isArray(App.meta.seen)) App.meta.seen = [];
    if (App.meta.seen.length === 0) {
      var h0 = D.HEROES[App.ui.origin] || D.HEROES.nebelwanderer;
      if (h0 && h0.deck) markSeen(Object.keys(h0.deck));
    }
    if (App.meta.cards) markSeen(App.meta.cards);
    if (App.run && App.run.deck) markSeen(App.run.deck.map(function (c) { return c.id; }));
  }

  function load() {
    try {
      var raw = localStorage.getItem(Gm.META_KEY);
      if (!raw) {
        App.meta = Gm.newMeta();
        App.meta.prefs = Object.assign(defaultPrefs(), App.meta.prefs || {});
        ensureSeen();
        return;
      }
      var o = JSON.parse(raw);
      App.meta = Object.assign(Gm.newMeta(), o.meta || {});
      App.meta.prefs = Object.assign(defaultPrefs(), App.meta.prefs || {});
      if (o.run) App.run = Gm.restore(o.run, App.meta);
      if (PROF()) PROF().ensure(App.meta);
      Gm.meta = App.meta;
      if (o.combat && o.combat.state && App.run && D.ENEMIES[o.combat.encId]) {
        App.combat = {
          state: o.combat.state, enc: D.ENEMIES[o.combat.encId],
          phase: o.combat.phase || 'p', sel: null, eqSel: null, tgtNeed: null,
          press: {}, blocks: {}, blkSel: null, incoming: o.combat.incoming || [],
          msg: 'Kampf aus Spielstand fortgesetzt.', pvUid: null, busy: false, locPick: false
        };
      }
      ensureSeen();
    } catch (e) {
      App.meta = Gm.newMeta();
      App.meta.prefs = Object.assign(defaultPrefs(), App.meta.prefs || {});
      ensureSeen();
    }
  }

  function animMs() {
    var sp = (App.meta && App.meta.prefs && App.meta.prefs.speed) || 'normal';
    return sp === 'off' ? 10 : (sp === 'fast' ? 120 : 280);
  }

  function screenOf() {
    if (App.screen === 'collection') return 'collection';
    if (App.screen === 'profile') return 'profile';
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
  var ORN4 = ['tl', 'tr', 'bl', 'br'].map(function (c) {
    return '<span class="ornw ' + c + '" aria-hidden="true">' + CORNER_SVG.replace('tl', c) + '</span>';
  }).join('');

  var TICO = {
    person: '<svg viewBox="0 0 16 16"><circle cx="8" cy="5" r="3"/><path d="M3 14c0-3 2.2-4.5 5-4.5s5 1.5 5 4.5z"/></svg>',
    ausruestung: '<svg viewBox="0 0 16 16"><path d="M12.5 2L7 7.5 5.5 6 4 7.5 6 9.5 2.5 13 3.5 14 7 10.5 9 12.5 10.5 11 9 9.5 14.5 4z"/></svg>',
    fund: '<svg viewBox="0 0 16 16"><path d="M8 1.5L13 8 8 14.5 3 8z"/></svg>',
    zeichen: '<svg viewBox="0 0 16 16"><path d="M9.5 1L3.5 9h4L6.5 15l6-8h-4z"/></svg>',
    geruecht: '<svg viewBox="0 0 16 16"><path d="M2 3h12v8H6l-3 3v-3H2z"/></svg>',
    bann: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4v8M4 8h8" stroke="currentColor" stroke-width="1.3"/></svg>'
  };
  var TLABEL = { person: 'Wesen', ausruestung: 'Ausrüstung', fund: 'Fund', zeichen: 'Zeichen', geruecht: 'Gerücht', bann: 'Bann' };
  var SUBLABEL = { mensch: 'Mensch', tier: 'Tier', monster: 'Monster', untoter: 'Untoter', daemon: 'Dämon' };

  function kwBadgeHtml(kws) {
    if (!kws || !kws.length) return '';
    return '<div class="kwrow">' + kws.map(function (k) {
      var info = D.KEYWORDS[k];
      var lbl = info ? info.name : k;
      var tip = info ? info.desc : '';
      return '<span class="kwpill" data-kw="' + esc(k) + '" data-tip="' + esc(tip) + '">' + esc(lbl) + '</span>';
    }).join('') + '</div>';
  }

  var KW_LOOKUP = {}, KW_NAMES = [];
  Object.keys(D.KEYWORDS).forEach(function (k) {
    var n = D.KEYWORDS[k].name;
    KW_LOOKUP[n] = k; KW_NAMES.push(n);
  });
  KW_NAMES.sort(function (a, b) { return b.length - a.length; });
  var KW_RE = new RegExp('(^|[^A-Za-zÀ-ÖØ-öø-ÿ0-9_])(' + KW_NAMES.join('|') + ')(?=$|[^A-Za-zÀ-ÖØ-öø-ÿ0-9_])', 'g');

  // Schlüsselwörter im Kartentext fett; in der Großansicht mit Tooltip
  function kwText(text, lg) {
    text = String(text == null ? '' : text);
    var out = '', last = 0, m;
    KW_RE.lastIndex = 0;
    while ((m = KW_RE.exec(text))) {
      var word = m[2], start = m.index + m[1].length, k = KW_LOOKUP[word];
      out += esc(text.slice(last, start));
      if (lg) out += '<strong class="kwb kwinline" data-kw="' + esc(k) + '" data-tip="' + esc(D.KEYWORDS[k].desc) + '">' + esc(word) + '</strong>';
      else out += '<strong class="kwb">' + esc(word) + '</strong>';
      last = start + word.length;
    }
    return out + esc(text.slice(last));
  }

  function card(inst, opts) {
    opts = opts || {};
    var b = C[inst.id], side = opts.side, st = opts.st;
    var s = E.stat(inst, side, st), cost = opts.cost != null ? opts.cost : s.cost;
    var effFac = E.facOf(inst), f = fac(effFac);
    var sz = opts.size || 'md';
    var unseen = !!opts.unseen;
    var cls = 'card ' + sz + ' f-' + effFac + (opts.cls ? ' ' + opts.cls : '') + (unseen ? ' unseen' : '');
    if (inst.lvl) cls += ' up';
    if (inst.verfall > 0) cls += ' vf-' + Math.min(4, inst.verfall);
    if (inst.sb) cls += ' sb-on';
    var kwsPre = E.kwsOf(inst, side, st);
    if (kwsPre.indexOf('unantastbar') >= 0) cls += ' kw-unant';
    if (kwsPre.indexOf('bannfest') >= 0) cls += ' kw-bann';
    var taxed = opts.taxed;
    var artName = E.artOf(inst);
    var dispName = unseen ? 'Unentdeckt' : (((sz === 'xs' || sz === 'sm') && b.short) ? b.short : b.name);
    var kws = E.kwsOf(inst, side, st);
    var eqs = side ? E.equipsOn(side, inst.uid) : [];

    var dataMeta = 'data-cid="' + esc(inst.id) + '" data-lvl="' + (inst.lvl || 0) + '"' + (unseen ? ' data-unseen="1"' : '');
    var h = '<div class="' + cls + '" ' + dataMeta + ' ' + (opts.attrs || '') + '>';
    h += '<div class="cf">' + ORN4;
    if (ITEM_ART.test(artName)) h += '<div class="art itemart"><img class="bg" src="' + img(artName) + '" alt=""><img src="' + img(artName) + '" alt="' + esc(b.name) + '"></div>';
    else h += '<div class="art"><img src="' + img(artName) + '" alt="' + esc(b.name) + '"></div>';
    h += '<div class="cost' + (taxed ? ' taxc' : '') + '" title="Aschekosten">' + cost + '</div>';
    if (inst.lvl) h += '<div class="lv" title="Aufgewertet">★</div>';
    if (taxed) h += '<div class="tax">+1 Asche</div>';
    if (opts.count > 1) h += '<div class="cnt">×' + opts.count + '</div>';
    if (inst.verfall > 0) h += '<div class="vbadge" title="Verfall Stufe ' + inst.verfall + '">V' + inst.verfall + '</div>';
    if (inst.sb) h += '<div class="sbbadge" title="Seelenbann Stufe ' + inst.sb + '">SB ' + (inst.sb === 2 ? 'II' : 'I') + '</div>';
    if (eqs.length && !opts.hideEqBadge) h += '<div class="eqbadge" title="' + esc(eqs.map(function (e) { return C[e.id].name; }).join(', ')) + '">⚔' + eqs.length + '</div>';

    h += '<div class="banner' + (dispName.length > 15 ? ' long' : '') + '"><span>' + esc(dispName) + '</span></div>';

    if (sz === 'md' || sz === 'lg') {
      var subTxt = b.sub ? ' · ' + (SUBLABEL[E.subOf(inst)] || E.subOf(inst)) : '';
      h += '<div class="typ"><span class="ti">' + (TICO[b.type] || '') + '</span> ' + (TLABEL[b.type] || b.type) + subTxt + ' · ' + f.name + (E.speedLabel(inst) ? ' · <span class="spd spd-' + (E.isFast(inst) ? 'fast' : 'slow') + '" data-kw="' + (E.isFast(inst) ? 'schnellzauber' : 'grosszauber') + '">' + E.speedLabel(inst) + '</span>' : '') + '</div>';
      var bodyText = E.text(inst);
      var bodyHtml = kwText(bodyText, sz === 'lg');
      if (sz === 'lg') {
        // Verliehene oder nicht ausdrücklich genannte Schlüsselwörter als Text ergänzen
        var extraKws = kws.filter(function (k) {
          var info = D.KEYWORDS[k];
          return info && bodyHtml.indexOf('data-kw="' + k + '"') < 0;
        });
        if (extraKws.length) {
          bodyHtml += (bodyHtml ? ' ' : '') + extraKws.map(function (k) {
            return '<strong class="kwb kwinline" data-kw="' + esc(k) + '" data-tip="' + esc(D.KEYWORDS[k].desc) + '">' + esc(D.KEYWORDS[k].name) + '</strong>.';
          }).join(' ');
        }
      }
      h += '<div class="txt"><span class="txt-inner">' + (unseen ? '<span class="muted">Noch nicht im Spiel begegnet.</span>' : bodyHtml) + '</span></div>';
      if (sz === 'lg' && b.flavor) h += '<div class="flav">' + esc(b.flavor) + '</div>';
      if (sz === 'lg' && b.eqSet && D.EQ_SETS && D.EQ_SETS[b.eqSet]) {
        h += '<div class="eqset-line"><b>' + esc(D.EQ_SETS[b.eqSet].name) + ':</b> ' + esc(D.EQ_SETS[b.eqSet].text) + '</div>';
      }
      if (sz === 'lg' && eqs.length) {
        var actSets = side ? E.activeEqSets(side, inst.uid) : [];
        h += '<div class="eqlist">Ausrüstung: ' + eqs.map(function (e) { return esc(C[e.id].name); }).join(', ') + (actSets.length ? ' · <b>' + actSets.map(function (x) { return esc(x.name); }).join(', ') + '</b>' : '') + '</div>';
      }
    } else if (sz === 'sm') {
      var kwLine = kws.slice(0, 2).map(function (k) { return D.KEYWORDS[k] ? D.KEYWORDS[k].name : k; }).join(' · ');
      if (b.type === 'ausruestung') kwLine = 'Ausr. ' + b.eqCost + ' · +' + s.eqAtk + '/+' + s.eqDef;
      if (E.speedLabel(inst)) h += '<div class="kwline spd spd-' + (E.isFast(inst) ? 'fast' : 'slow') + '" data-kw="' + (E.isFast(inst) ? 'schnellzauber' : 'grosszauber') + '">' + (E.isFast(inst) ? '⚡ Schnell' : '◆ Groß') + '</div>';
      else if (kwLine) h += '<div class="kwline">' + kwText(kwLine, false) + '</div>';
    } else if (sz === 'xs' && kws.length) {
      h += '<div class="kwline">' + kwText(kws.slice(0, 2).map(function (k) { return D.KEYWORDS[k] ? D.KEYWORDS[k].name : k; }).join(' · '), false) + '</div>';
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
    var activeSetsCard = (b.type === 'person' && side) ? E.activeEqSets(side, inst.uid) : [];
    if (activeSetsCard.length) h += '<div class="set-badge" title="' + esc(activeSetsCard.map(function (x) { return x.text; }).join(' ')) + '">SET</div>';
    if (opts.tag) h += '<div class="tagline">' + esc(opts.tag) + '</div>';
    h += '</div></div>';
    return h;
  }

  function chips(list) {
    return list.map(function (id) { return '<span class="chip f-' + id + '">' + fac(id).name + '</span>'; }).join(' ');
  }

  /* ---------- Topbar ---------- */
  var RAIL_ICONS = {
    map: '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
    shop: '<svg viewBox="0 0 24 24"><path d="M4 9l1.5-5h13L20 9"/><path d="M4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3"/><path d="M6 12v8h12v-8"/></svg>',
    deck: '<svg viewBox="0 0 24 24"><rect x="7" y="4" width="11" height="15" rx="1"/><path d="M4 7v13h11"/></svg>',
    profile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    collection: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="13" width="7" height="7" rx="1"/><rect x="14" y="13" width="7" height="7" rx="1"/></svg>',
    rules: '<svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 8h7M9 12h7"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    unfull: '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>',
    more: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
  };
  function fsSupported() { var d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); }
  function fsActive() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function toggleFullscreen() {
    try {
      if (fsActive()) { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) ex.call(document); }
      else if (fsSupported()) { var d = document.documentElement, rq = d.requestFullscreen || d.webkitRequestFullscreen; var pr = rq.call(d); if (pr && pr.catch) pr.catch(function () {}); }
    } catch (e) {}
  }
  function fsBtn(cls) {
    if (!fsSupported()) return '';
    var on = fsActive();
    return '<button class="' + cls + ' fs-btn" data-act="fullscreen" title="' + (on ? 'Vollbild verlassen' : 'Vollbild') + '" aria-label="Vollbild">' + (on ? RAIL_ICONS.unfull : RAIL_ICONS.full) + '<span class="rlbl">' + (on ? 'Vollbild aus' : 'Vollbild') + '</span></button>';
  }

  function topbar(sc) {
    var r = App.run, h = hero();
    var inC = sc === 'combat', done = !!(r && (r.result || r.reward));
    var totalSteps = D.STEPS ? D.STEPS.length : 10;
    var progPct = r ? Math.min(100, Math.round((r.step / totalSteps) * 100)) : 0;
    var curHp = (inC && App.combat && App.combat.state) ? App.combat.state.p.hp : (r ? r.hp : 0);
    var who = r
      ? '<img src="' + img(h.art) + '" alt=""><div class="rwho-t"><div class="n">' + esc(r.name) + '</div><div class="m">' + h.name + '</div><div class="m rstat">♥ ' + curHp + ' · ' + r.gold + ' Gold</div><div class="m rstat">Stapel ' + r.deck.length + ' · Pfad ' + Math.min(r.step + 1, totalSteps) + '/' + totalSteps + '</div><div class="rail-prog" title="Kampagnen-Fortschritt: ' + progPct + '%"><i style="width:' + progPct + '%"></i></div></div>'
      : '<img src="' + img('logo') + '" alt=""><div class="rwho-t"><div class="n">Aschenkrone</div><div class="m">Sammelkartenspiel</div></div>';
    var railStats = (!inC && r)
      ? '<div class="rail-stats" title="Leben, Gold, Deckgröße & Fortschritt"><span>♥ ' + curHp + '</span><span>' + r.gold + 'G</span><span>' + r.deck.length + 'K</span><span>' + Math.min(r.step + 1, totalSteps) + '/' + totalSteps + '</span></div>'
      : '';
    var items = [];
    if (r) {
      items.push(['nav', 'map', 'Hauptkarte', sc === 'map', inC || done]);
      items.push(['nav', 'shop', 'Händler', sc === 'shop', inC || done]);
      items.push(['nav', 'deck', 'Deck-Editor', sc === 'deck', inC || done]);
    }
    items.push(['nav', 'profile', 'Heldenprofil', sc === 'profile', inC]);
    items.push(['nav', 'collection', 'Sammlung', sc === 'collection', inC]);
    items.push(['ovl', 'rules', 'Regeln', false, false]);
    items.push(['ovl', 'settings', 'Optionen', false, false]);
    items.push(['nav', 'menu', 'Startmenü', sc === 'menu', false]);
    var nav = items.map(function (it) {
      var attrs = it[0] === 'nav' ? 'data-act="nav" data-to="' + it[1] + '"' : 'data-act="ovl" data-o="' + it[1] + '"';
      return '<button class="nav-btn rail-btn' + (it[3] ? ' on' : '') + '"' + (it[4] ? ' disabled' : '') + ' ' + attrs + ' title="' + it[2] + '">' + RAIL_ICONS[it[1]] + '<span class="rlbl">' + it[2] + '</span></button>';
    }).join('');
    var muted = !!(App.meta && App.meta.prefs && App.meta.prefs.muted);
    var muteBtn = '<button class="nav-btn rail-btn' + (muted ? ' muted-on' : '') + '" data-act="togglemute" title="' + (muted ? 'Ton einschalten' : 'Ton stumm') + '" aria-label="Ton">' + (muted ? RAIL_ICONS.soundOff : RAIL_ICONS.soundOn) + '<span class="rlbl">' + (muted ? 'Ton aus' : 'Ton an') + '</span></button>';
    var phases = '';
    if (inC && App.combat) {
      var c = App.combat;
      var cur = (c.phase === 'block' || (c.phase === 'e' && c.incoming && c.incoming.length)) ? 'block' : ((c.phase === 'e' || c.react) ? 'enemy' : (c.step === 'atk' ? 'atk' : 'main'));
      var steps = [['start', 'Auftakt'], ['main', 'Hauptphase'], ['atk', 'Angriff'], ['block', 'Blocken'], ['enemy', 'Gegnerzug']];
      phases = '<div class="phasebar rail-phases" aria-label="Phase">' + steps.map(function (x) {
        return '<span class="ph' + (cur === x[0] ? ' on' : '') + '" title="' + x[1] + '"><i class="phdot"></i><span class="rlbl">' + x[1] + '</span></span>';
      }).join('') + '<span class="phturn" title="Runde ' + c.state.turn + '"><b>' + c.state.turn + '</b><span class="rlbl">Runde</span></span></div>';
    }
    return '<aside class="rail' + (App.ui.railOpen ? ' open' : '') + (inC ? ' in-combat' : '') + '">' +
      '<button class="rail-toggle" data-act="railtoggle" title="Menü" aria-label="Menü">' + RAIL_ICONS.more + '</button>' +
      '<div class="rail-in"><div class="rail-who travel-who">' + who + '</div>' + railStats +
      '<nav class="travel-nav rail-nav">' + nav + muteBtn + fsBtn('nav-btn rail-btn') + '</nav>' + phases +
      '<div class="rail-mark">Aschenkrone</div></div></aside>';
  }

  /* ---------- Startmenü ---------- */
  function sMenu() {
    var m = App.meta, hasSave = !!App.run, inCombat = !!(App.combat && App.combat.state && !App.combat.state.over);
    var poolCount = Object.keys(C).filter(function (id) { return C[id].pool; }).length;
    var h = '<div class="menu-stage"><div class="menu-bg" aria-hidden="true"><div class="menu-bg-art" style="background-image:url(\'' + img('loc_nebelpfad') + '\')"></div><div class="menu-fog f1"></div><div class="menu-fog f2"></div><canvas id="menu-embers" class="menu-embers"></canvas></div>';
    h += '<div class="menu-wrap">';
    h += '<div class="menu-hero"><img class="menu-logo" src="' + img('logo') + '" alt=""><h1>Aschenkrone · Kartenspiel</h1>';
    h += '<p class="muted">Einzelspieler-Kartenspiel · 7 Hauptfraktionen · Ortswirkungen, Verfall & Ausrüstung</p></div>';

    // Großes Weiterspielen + Hauptaktionen
    h += '<div class="menu-cta">';
    if (hasSave) {
      var rh = D.HEROES[App.run.heroId] || D.HEROES.nebelwanderer;
      var stepTxt = inCombat ? ('Im Kampf gegen ' + App.combat.enc.name) : ('Pfad ' + (App.run.step + 1) + '/' + D.STEPS.length + ' · ' + App.run.gold + ' Gold · ♥ ' + App.run.hp);
      h += '<button class="btn primary menu-continue" data-act="continue"><img src="' + img(rh.art) + '" alt=""><span class="mc-t"><b>Weiterspielen</b><small>' + esc(App.run.name + ' · ' + stepTxt) + '</small></span></button>';
    }
    h += '<div class="menu-actions">';
    h += '<button class="btn' + (hasSave ? '' : ' primary') + '" data-act="newgame">Neues Spiel</button>';
    h += '<button class="btn" data-act="nav" data-to="collection">Sammlung (' + poolCount + ' Karten)</button>';
    h += '<button class="btn" data-act="ovl" data-o="settings">Optionen</button>';
    h += '<button class="btn" data-act="ovl" data-o="rules">Regeln</button>';
    h += '<button class="btn" data-act="ovl" data-o="credits">Credits</button>';
    h += '</div></div>';

    // Neuer Pfad: 4 Herkünfte
    h += '<div class="panel menu-origins" id="menu-origins"><h2>Neuer Pfad: Herkunft & Startdeck wählen</h2><div class="origins four">';
    Object.keys(D.HEROES).forEach(function (id) {
      var o = D.HEROES[id], on = App.ui.origin === id;
      h += '<div class="origin' + (on ? ' on' : '') + '" data-act="origin" data-id="' + id + '">';
      h += '<img src="' + img(o.art) + '" alt=""><div>';
      h += '<h3>' + o.name + '</h3><div style="margin-bottom:5px">' + chips(o.facs) + '</div>';
      h += '<p>' + o.blurb + '</p>';
      h += '<p class="muted"><b>' + o.talentName + ':</b> ' + o.talentText + '</p>';
      h += '<p class="muted">Leben ' + (D.START_HP || 25) + ' · Wille ' + o.startWill + ' · 30 Karten</p>';
      h += '</div></div>';
    });
    h += '</div><div class="btn-row" style="margin-top:14px"><label class="muted">Name</label><input id="inp-name" value="' + esc(App.ui.nameInput || 'Elja') + '" maxlength="24">';
    h += '<button class="btn primary" data-act="start">Neuen Pfad beginnen</button></div></div>';

    // Meta-Fortschritt
    h += '<div class="panel tight"><h2>Mitnahmen (bleiben nach jedem Pfad)</h2>';
    h += '<p>Karten: ' + ((m.cards && m.cards.length) ? m.cards.map(function (id) { return C[id] ? C[id].name : id; }).join(', ') : 'keine') + ' · Startgold +' + (m.gold || 0) + '</p>';
    h += '<p class="muted">Pfade gespielt: ' + (m.paths || 0) + ' · gewonnen: ' + (m.wins || 0) + '</p></div>';
    h += '</div></div>';
    return h;
  }

  /* ---------- Hauptkarte mit Gebietsleiste I–IV ---------- */
  var REGIONS = [
    { id: 'unterorten', num: 'I', name: 'Unterorten & Umland', sub: 'Erster Abschnitt · 8 Kämpfe', open: true, art: 'map_umland',
      hint: 'Vom Nebelpfad über Maeras Schenke und das Knochenfeld bis in die Krypta.' },
    { id: 'duesterwald', num: 'II', name: 'Düsterwald', sub: 'Zweiter Abschnitt', open: false, art: 'map_duesterwald',
      hint: 'Öffnet sich nach dem Sieg über Morhild in Unterorten & Umland. Hellas Hütte, Nebelbund und alte Rituale.' },
    { id: 'berum', num: 'III', name: 'Kreuzung (Berum)', sub: 'Dritter Abschnitt', open: false, art: 'map_kreuzung',
      hint: 'Öffnet sich nach dem Düsterwald. An der Kreuzung in den grünen Auen führen die Wege nach Berum, der Hafenstadt der Gilde, Fahrenden und Schmuggler.' },
    { id: 'aschenstadt', num: 'IV', name: 'Aschenstadt', sub: 'Vierter Abschnitt', open: false, art: 'map_aschenstadt',
      hint: 'Öffnet sich nach der Kreuzung (Berum). Burg, Markt, Tempel und Bordell.' }
  ];

  var MARKS = [
    { id: 'ev1',    kind: 'event', eventId: 'wolf_am_pfad', step: 0, x: 71, y: 11, name: 'Der Wolf am Pfad', place: 'Dorfzentrum' },
    { id: 'maera',  kind: 'shop',  shopId: 'maera',         step: -1, x: 88, y: 14, name: 'Maeras Schenke', place: 'Händlerin' },
    { id: 'f1',     kind: 'fight', enemy: 'taschendiebin',  step: 1, x: 86, y: 32, name: 'Gassenbande', place: 'Unterorten' },
    { id: 'f2',     kind: 'fight', enemy: 'russwolf',       step: 2, x: 58, y: 30, name: 'Der Rußwolf', place: 'Nebelpfad' },
    { id: 'f3',     kind: 'fight', enemy: 'tamsin',         step: 3, x: 70, y: 48, name: 'Tamsin', place: 'Unterorten' },
    { id: 'ev2',    kind: 'event', eventId: 'wegkreuz',     step: 4, x: 49, y: 40, name: 'Am Wegkreuz', place: 'Kreuzung' },
    { id: 'branna', kind: 'shop',  shopId: 'branna',        step: -2, x: 63, y: 63, name: 'Brannas Schmiede', place: 'Schmiedin' },
    { id: 'f4',     kind: 'fight', enemy: 'jorina',         step: 5, x: 48, y: 20, name: 'Jorina', place: 'Nebelpfad' },
    { id: 'f5',     kind: 'fight', enemy: 'rika',           step: 6, x: 25, y: 17, name: 'Rika Stahl', place: 'Knochenfeld' },
    { id: 'f6',     kind: 'fight', enemy: 'edrik',          step: 7, x: 48, y: 84, name: 'Hauptmann Edrik', place: 'Stadttor' },
    { id: 'f7',     kind: 'fight', enemy: 'graumann',       step: 8, x: 28, y: 67, name: 'Graumann', place: 'Krypta-Vorhalle' },
    { id: 'boss',   kind: 'boss',  enemy: 'morhild',        step: 9, x: 12, y: 52, name: 'Morhild Aschgebein', place: 'Die Krypta' }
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
      if (en.specialRule) h += '<p class="rule-box' + (en.boss ? ' boss-rule' : ' elite-rule') + '"><b>' + esc(en.specialRule.badge || (en.boss ? 'Boss-Regel' : 'Elite-Regel')) + ' · ' + esc(en.specialRule.name) + ':</b> ' + esc(en.specialRule.text) + '</p>';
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
      h += '<div class="reg-lock-ovl"><div class="reg-lock-box">' + ICON.lock + '<h3>' + esc(curReg.name) + '</h3><p>' + esc(curReg.sub) + ' · Gesperrt</p></div></div>';
      h += '</div><div class="panel detail">' + '<div class="detail-top"><span class="dkind">Gesperrtes Gebiet</span></div>';
      h += '<h3>' + esc(curReg.name) + '</h3><div class="dart locked-dart"><img src="' + img(curReg.art) + '" alt="">' + '<span class="thumb-lock">' + ICON.lock + '</span></div>';
      h += '<p>' + esc(curReg.hint) + '</p>';
      h += '<div class="btn-row"><button class="btn" data-act="region" data-id="unterorten">Zurück nach Unterorten</button></div></div></div>';
      return h;
    }

    if (!App.ui.pin || !MARKS.some(function (x) { return x.id === App.ui.pin; })) App.ui.pin = nextMark();
    var selM = MARKS.filter(function (x) { return x.id === App.ui.pin; })[0] || MARKS[0];

    h += '<div class="map-layout"><div class="mapframe">';
    h += '<div class="map-art" style="background-image:url(\'' + img(curReg.art) + '\')"></div>';
    // Gezeichneter Pfad durch die 10 Pfad-Stationen
    h += '<svg class="mapsvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">';
    h += '<path class="road" d="M 71 11 Q 80 22, 86 32 Q 72 28, 58 30 Q 69 36, 70 48 Q 60 47, 49 40 Q 44 30, 48 20 Q 36 12, 25 17 Q 29 40, 48 84 Q 37 76, 28 67 Q 18 63, 12 52"/>';
    h += '<path class="road side" d="M 71 11 Q 80 10, 88 14 M 49 40 Q 55 53, 63 63"/>';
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

  /* ---------- Händler (Maera & Branna) ---------- */
  function sShop() {
    var r = App.run, shopId = App.ui.shopId || 'maera';
    if (!D.SHOPS[shopId]) shopId = 'maera';
    var sc = D.SHOPS[shopId];
    var wares = r.shops[shopId] || [];
    var stand = E.standing(r.deck, hero().facs);
    var h = '<section class="shopwindow" aria-label="' + esc(sc.name) + '"><div class="bf-frame shop-frame" aria-hidden="true">' + cornerSvg('tl') + cornerSvg('tr') + cornerSvg('bl') + cornerSvg('br') + '</div>';
    h += '<header class="shopbar"><img class="shop-portrait" src="' + img(sc.art) + '" alt="' + esc(sc.keeper || sc.name) + '"><div class="shop-intro">';
    h += '<div class="shop-kicker">' + esc(sc.keeper ? sc.keeper + ' · ' : '') + esc(sc.sub || '') + '</div><h1>' + esc(sc.name) + '</h1>';
    h += '<p class="shop-greeting">' + esc(sc.greeting || sc.quote || '') + '</p></div>';
    h += '<div class="gold">Gold <b>' + r.gold + '</b></div></header>';
    if (PROF()) {
      var srep = PROF().shopRep(App.meta, shopId), pf = PROF().priceFactor(App.meta, shopId);
      if (srep >= 2) h += '<div class="shop-rep good">Ruf ' + (srep >= 3 ? 'verbündet' : 'freundlich') + ': ' + Math.round((1 - pf) * 100) + ' % Rabatt' + (srep >= 3 ? ' · Sonderangebot freigeschaltet' : '') + '</div>';
      else if (srep <= -2) h += '<div class="shop-rep bad">Ruf feindlich: Preise +' + Math.round((pf - 1) * 100) + ' %</div>';
    }
    h += '<nav class="shop-switch" aria-label="Händler wählen">';
    Object.keys(D.SHOPS).forEach(function (id) {
      var sh = D.SHOPS[id], locked = Gm.shopLocked(r, id), active = shopId === id;
      h += '<button class="btn shop-tab' + (active ? ' primary active' : '') + (locked ? ' locked' : '') + '" data-act="goshop" data-shop="' + esc(id) + '"' + (active ? ' aria-current="page"' : '') + (locked ? ' disabled' : '') + '>';
      if (locked) h += '<span class="shop-lock" aria-hidden="true">' + ICON.lock + '</span>';
      h += '<span class="shop-tab-text"><b>' + esc(sh.name) + '</b>' + (locked ? '<small>noch gesperrt – schalte den Pin auf der Karte frei</small>' : (sh.smith ? '<small>Handel &amp; Aufwerten</small>' : '<small>Handel</small>')) + '</span></button>';
    });
    h += '</nav><div class="shop3">';
    // Spalte 1: Ware
    h += '<div class="panel shopware">' + '<h2>Angebot</h2><div class="shop-legend"><span class="affordable">Bezahlbar</span><span class="unaffordable">Zu wenig Gold</span></div><div class="ware-grid">';
    wares.forEach(function (w, i) {
      if (w.sold) { h += '<div class="ware sold"><span class="muted">Verkauft</span></div>'; return; }
      var sel = App.ui.sel && App.ui.sel.kind === 'ware' && App.ui.sel.idx === i;
      var price = Gm.buyPrice(r, shopId, w.id), can = r.gold >= price;
      h += '<div class="ware ' + (can ? 'affordable' : 'unaffordable') + (sel ? ' selected' : '') + '">' + card({ uid: 'w' + i, id: w.id, lvl: 0 }, { size: 'sm', taxed: E.taxed(w.id, stand), cls: sel ? 'sel' : '', attrs: 'role="button" tabindex="0" data-act="selware" data-i="' + i + '"' });
      h += '<div class="wprice"><i class="coin" aria-hidden="true"></i><b>' + price + ' Gold</b></div>';
      h += '<div class="wstate">' + (can ? 'Bezahlbar' : 'Es fehlen ' + (price - r.gold) + ' Gold') + '</div></div>';
    });
    h += '</div></div>';

    // Spalte 2: Karte → Preis → Aktion
    h += '<div class="panel shopmid">' + '<h2>Auswahl</h2><div class="sdetail">';
    if (App.ui.sel && App.ui.sel.kind === 'ware') {
      var w = wares[App.ui.sel.idx];
      if (w && !w.sold) {
        var instW = { uid: 'pv', id: w.id, lvl: 0 }, wp = Gm.buyPrice(r, shopId, w.id);
        h += '<div class="sdcard">' + card(instW, { size: 'lg', taxed: E.taxed(w.id, stand) }) + '</div>';
        h += '<div class="sdprice' + (r.gold < wp ? ' insufficient' : '') + '"><span>Kaufpreis</span><b>' + wp + ' Gold</b></div>';
        h += '<div class="btn-row"><button class="btn primary" data-act="buy" data-i="' + App.ui.sel.idx + '"' + (r.gold < wp ? ' disabled' : '') + '>Kaufen</button></div>';
      }
    } else if (App.ui.sel && App.ui.sel.kind === 'deck') {
      var instD = r.deck.filter(function (c) { return c.uid === App.ui.sel.uid; })[0];
      if (instD) {
        var upC = Gm.upCost(instD, r, shopId), sellP = Gm.sellPrice(instD);
        h += '<div class="sdcard">' + card(instD, { size: 'lg', taxed: E.taxed(instD.id, stand) }) + '</div>';
        if (sc.smith) {
          if (!instD.lvl) {
            h += '<div class="sdprice' + (r.gold < upC ? ' insufficient' : '') + '"><span>Aufwerten</span><b>' + upC + ' Gold</b></div>';
            h += '<div class="btn-row"><button class="btn primary" data-act="upgrade" data-uid="' + instD.uid + '"' + (r.gold < upC ? ' disabled' : '') + '>Aufwerten (' + upC + ' G)</button></div>';
          } else h += '<div class="shop-note">★ Diese Karte ist bereits aufgewertet.</div>';
        } else if (!instD.lvl) {
          h += '<div class="shop-note">Aufwerten ist nur bei einem Schmied möglich, zum Beispiel in Brannas Schmiede.</div>';
        }
        h += '<div class="sdprice"><span>Verkauf</span><b>+' + sellP + ' Gold</b></div>';
        h += '<div class="btn-row"><button class="btn" data-act="sell" data-uid="' + instD.uid + '"' + (r.deck.length <= Gm.minDeck(r) ? ' disabled' : '') + '>Verkaufen (+' + sellP + ' G)</button></div>';
      }
    } else {
      h += '<div class="sdempty"><span class="sdempty-orn" aria-hidden="true">◇</span><p>Wählt eine Ware zum Kaufen oder eine eigene Karte zum ' + (sc.smith ? 'Aufwerten oder Verkaufen' : 'Verkaufen') + '.</p></div>';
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
    h += '<div class="btn-row shop-footer"><button class="btn" data-act="nav" data-to="map">Zurück zur Hauptkarte</button></div></section>';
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

  /* ---------- Sammlung (eigene Seite mit Filtern, Suche & Schatten) ---------- */
  function allElements() {
    var seen = {}, out = [];
    Object.keys(C).forEach(function (id) {
      var el = C[id].elem;
      if (el && !seen[el]) { seen[el] = true; out.push(el); }
    });
    return out.sort();
  }

  function sCollection() {
    var f = App.ui.col || (App.ui.col = { fac: 'all', elem: 'all', type: 'all', cost: 'all', rar: 'all', found: 'all', q: '' });
    var shadowOn = App.meta && App.meta.prefs ? App.meta.prefs.colShadow !== false : true;
    var pool = Object.keys(C).filter(function (id) { return C[id].pool; });
    var foundCount = pool.filter(function (id) { return isSeen(id); }).length;

    var q = (f.q || '').trim().toLowerCase();
    var list = pool.filter(function (id) {
      var b = C[id];
      var seen = isSeen(id);
      if (f.fac !== 'all' && b.fac !== f.fac) return false;
      if (f.elem !== 'all' && (b.elem || 'Kein') !== f.elem) return false;
      if (f.type !== 'all') {
        if (f.type === 'zeichen') { if (b.type !== 'zeichen' && b.type !== 'bann' && b.type !== 'fund') return false; }
        else if (b.type !== f.type) return false;
      }
      if (f.cost !== 'all') {
        if (f.cost === '6+') { if (b.cost < 6) return false; }
        else if (b.cost !== +f.cost) return false;
      }
      if (f.rar !== 'all' && (b.rar || 1) !== +f.rar) return false;
      if (f.found === 'found' && !seen) return false;
      if (f.found === 'missing' && seen) return false;
      if (q) {
        if (!seen && shadowOn) return false;
        var hay = (b.name + ' ' + (b.text || '') + ' ' + (b.kw || []).map(function (k) { return D.KEYWORDS[k] ? D.KEYWORDS[k].name : k; }).join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) { return C[a].cost - C[b].cost || C[a].name.localeCompare(C[b].name); });

    var h = '<div class="h-row"><h1>Kartensammlung</h1><span class="sub">' + foundCount + ' / ' + pool.length + ' entdeckt · ' + list.length + ' angezeigt</span>';
    h += '<div class="btn-row"><button class="btn small" data-act="setcolshadow" data-v="' + (shadowOn ? '0' : '1') + '">Schatten: ' + (shadowOn ? 'An' : 'Aus') + '</button>';
    h += '<button class="btn small" data-act="colback">Zurück</button></div></div>';

    h += '<div class="panel tight col-bar">';
    h += '<input id="col-search" class="flt-search" type="search" placeholder="Karte, Text oder Schlüsselwort suchen …" value="' + esc(f.q || '') + '">';
    h += '<div class="flt-selects">';
    h += '<select class="flt-sel" data-colf="fac" aria-label="Fraktion"><option value="all">Alle Fraktionen</option>';
    Object.keys(D.FACTIONS).forEach(function (k) { h += '<option value="' + k + '"' + (f.fac === k ? ' selected' : '') + '>' + esc(D.FACTIONS[k].name) + '</option>'; });
    h += '</select>';
    h += '<select class="flt-sel" data-colf="elem" aria-label="Element"><option value="all">Alle Elemente</option>';
    allElements().forEach(function (el) { h += '<option value="' + esc(el) + '"' + (f.elem === el ? ' selected' : '') + '>' + esc(el) + '</option>'; });
    h += '</select>';
    h += '<select class="flt-sel" data-colf="type" aria-label="Typ"><option value="all">Alle Typen</option>';
    [['person', 'Wesen'], ['ausruestung', 'Ausrüstung'], ['zeichen', 'Zeichen / Banne'], ['geruecht', 'Gerücht']].forEach(function (t) {
      h += '<option value="' + t[0] + '"' + (f.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>';
    });
    h += '</select>';
    h += '<select class="flt-sel" data-colf="cost" aria-label="Kosten"><option value="all">Alle Kosten</option>';
    ['1', '2', '3', '4', '5', '6+'].forEach(function (co) { h += '<option value="' + co + '"' + (f.cost === co ? ' selected' : '') + '>' + co + ' Asche</option>'; });
    h += '</select>';
    h += '<select class="flt-sel" data-colf="rar" aria-label="Seltenheit"><option value="all">Alle Seltenheiten</option>';
    [['1', 'Gewöhnlich (1)'], ['2', 'Ungewöhnlich (2)'], ['3', 'Selten (3)'], ['4', 'Legendär (4)']].forEach(function (ra) {
      h += '<option value="' + ra[0] + '"' + (f.rar === ra[0] ? ' selected' : '') + '>' + ra[1] + '</option>';
    });
    h += '</select>';
    h += '<select class="flt-sel" data-colf="found" aria-label="Status"><option value="all">Alle Karten</option>';
    h += '<option value="found"' + (f.found === 'found' ? ' selected' : '') + '>Gefunden</option>';
    h += '<option value="missing"' + (f.found === 'missing' ? ' selected' : '') + '>Unentdeckt</option>';
    h += '</select>';
    h += '<button class="btn small" data-act="colreset">Filter zurücksetzen</button>';
    h += '</div></div>';

    h += '<div class="panel col-wrap"><div class="col-grid">';
    if (!list.length) {
      h += '<p class="muted" style="grid-column:1/-1;text-align:center;padding:24px 0">Keine Karten passen zu diesen Filtern.</p>';
    } else {
      list.forEach(function (id) {
        var unseen = shadowOn && !isSeen(id);
        h += card({ uid: 'col_' + id, id: id, lvl: 0 }, { size: 'md', unseen: unseen, attrs: unseen ? '' : 'data-act="colinspect" data-cid="' + esc(id) + '"' });
      });
    }
    h += '</div></div>';
    return h;
  }

  /* ---------- Deck-Editor zwischen Kämpfen ---------- */
  function sDeckEditor() {
    var r = App.run, stand = E.standing(r.deck, hero().facs);
    var df = App.ui.de || (App.ui.de = { fac: 'all', type: App.ui.deckFilter || 'all', cost: 'all', elem: 'all', kw: 'all' });
    df.type = App.ui.deckFilter || df.type || 'all';
    var h = '<div class="h-row"><h1>Deck-Editor</h1><span class="sub">' + r.deck.length + ' Karten (min. ' + Gm.minDeck(r) + ') · ' + r.gold + ' Gold · Stehend: ' + stand.map(function (f) { return fac(f).name; }).join(', ') + '</span></div>';

    // Kostenkurve + Statistik berechnen
    var curve = [0, 0, 0, 0, 0, 0], costSum = 0;
    var typeCnt = { person: 0, ausruestung: 0, zeichen: 0, geruecht: 0 };
    var facCnt = {}, deckKws = {};
    r.deck.forEach(function (c) {
      var co = E.stat(c).cost;
      costSum += co;
      var k = Math.min(5, Math.max(0, co - 1)); curve[k]++;
      var b = C[c.id];
      if (b.type === 'person') typeCnt.person++;
      else if (b.type === 'ausruestung') typeCnt.ausruestung++;
      else if (b.type === 'geruecht') typeCnt.geruecht++;
      else typeCnt.zeichen++;
      facCnt[b.fac] = (facCnt[b.fac] || 0) + 1;
      (b.kw || []).forEach(function (kw) { deckKws[kw] = true; });
    });
    var maxC = Math.max(1, Math.max.apply(null, curve));
    var avgCost = r.deck.length ? (costSum / r.deck.length).toFixed(2).replace('.', ',') : '0,00';

    h += '<div class="panel tight de-top">';
    h += '<div class="de-filters">';
    [['all', 'Alle'], ['person', 'Wesen'], ['ausruestung', 'Ausrüstung'], ['zeichen', 'Zeichen/Banne'], ['geruecht', 'Gerüchte']].forEach(function (f) {
      h += '<button class="btn small' + (df.type === f[0] ? ' primary' : '') + '" data-act="dfilter" data-f="' + f[0] + '">' + f[1] + '</button>';
    });
    h += '</div>';
    h += '<div class="flt-selects de-selects">';
    h += '<select class="flt-sel" data-def="fac" aria-label="Fraktion"><option value="all">Alle Fraktionen</option>';
    Object.keys(facCnt).sort().forEach(function (fk) { h += '<option value="' + fk + '"' + (df.fac === fk ? ' selected' : '') + '>' + esc(fac(fk).name) + ' (' + facCnt[fk] + ')</option>'; });
    h += '</select>';
    h += '<select class="flt-sel" data-def="cost" aria-label="Kosten"><option value="all">Alle Kosten</option>';
    ['1', '2', '3', '4', '5', '6+'].forEach(function (co) { h += '<option value="' + co + '"' + (df.cost === co ? ' selected' : '') + '>' + co + ' Asche</option>'; });
    h += '</select>';
    h += '<select class="flt-sel" data-def="elem" aria-label="Element"><option value="all">Alle Elemente</option>';
    allElements().forEach(function (el) { h += '<option value="' + esc(el) + '"' + (df.elem === el ? ' selected' : '') + '>' + esc(el) + '</option>'; });
    h += '</select>';
    h += '<select class="flt-sel" data-def="kw" aria-label="Schlüsselwort"><option value="all">Alle Schlüsselwörter</option>';
    Object.keys(deckKws).sort().forEach(function (kw) {
      var lbl = D.KEYWORDS[kw] ? D.KEYWORDS[kw].name : kw;
      h += '<option value="' + esc(kw) + '"' + (df.kw === kw ? ' selected' : '') + '>' + esc(lbl) + '</option>';
    });
    h += '</select>';
    h += '<button class="btn small" data-act="dereset">Zurücksetzen</button>';
    h += '</div>';

    // Kostenkurve + Deck-Statistik
    h += '<div class="de-metrics"><div class="curve"><span class="muted">Kostenkurve:</span>';
    curve.forEach(function (n, idx) {
      h += '<div class="cbar"><div class="cfill" style="height:' + Math.round(n * 34 / maxC) + 'px"></div><span>' + (idx === 5 ? '6+' : (idx + 1)) + '</span><i>' + n + '</i></div>';
    });
    h += '</div>';
    h += '<div class="de-stats">';
    h += '<div class="destat"><span>Ø Kosten</span><b>' + avgCost + '</b></div>';
    h += '<div class="destat"><span>Wesen</span><b>' + typeCnt.person + '</b></div>';
    h += '<div class="destat"><span>Ausrüstung</span><b>' + typeCnt.ausruestung + '</b></div>';
    h += '<div class="destat"><span>Zeichen/Banne</span><b>' + typeCnt.zeichen + '</b></div>';
    h += '<div class="destat"><span>Gerüchte</span><b>' + typeCnt.geruecht + '</b></div>';
    h += '<div class="de-facs">' + Object.keys(facCnt).sort(function (a, b) { return facCnt[b] - facCnt[a]; }).map(function (fk) {
      var pct = Math.round(facCnt[fk] * 100 / Math.max(1, r.deck.length));
      return '<span class="chip f-' + fk + (stand.indexOf(fk) >= 0 ? ' standing' : '') + '">' + esc(fac(fk).name) + ' ' + facCnt[fk] + ' (' + pct + '%)</span>';
    }).join('') + '</div>';
    h += '</div></div></div>';

    // Grid + Detail
    h += '<div class="de-layout"><div class="panel de-grid-wrap">' + '<div class="de-grid">';
    var grouped = groupDeck(r.deck).filter(function (g) {
      var b = C[g.inst.id], co = E.stat(g.inst).cost;
      if (df.type !== 'all') {
        if (df.type === 'zeichen') { if (b.type !== 'zeichen' && b.type !== 'bann' && b.type !== 'fund') return false; }
        else if (b.type !== df.type) return false;
      }
      if (df.fac !== 'all' && b.fac !== df.fac) return false;
      if (df.elem !== 'all' && (b.elem || 'Kein') !== df.elem) return false;
      if (df.cost !== 'all') {
        if (df.cost === '6+') { if (co < 6) return false; }
        else if (co !== +df.cost) return false;
      }
      if (df.kw !== 'all' && (!b.kw || b.kw.indexOf(df.kw) < 0)) return false;
      return true;
    });
    if (!grouped.length) {
      h += '<p class="muted" style="grid-column:1/-1;text-align:center;padding:18px 0">Keine Deckkarten für diese Filter.</p>';
    }
    grouped.forEach(function (g) {
      var sel = App.ui.deckSel && g.uids.indexOf(App.ui.deckSel) >= 0;
      h += card(g.inst, { size: 'sm', count: g.count, taxed: E.taxed(g.inst.id, stand), cls: sel ? 'sel' : '', attrs: 'data-act="desel" data-uid="' + g.inst.uid + '"' });
    });
    h += '</div></div>';

    h += '<div class="panel de-side">' + '<h2>Karten-Detail</h2>';
    var selC = r.deck.filter(function (c) { return c.uid === App.ui.deckSel; })[0] || (grouped[0] && grouped[0].inst);
    if (selC) {
      h += '<div class="sdcard">' + card(selC, { size: 'lg', taxed: E.taxed(selC.id, stand) }) + '</div>';
      h += '<div class="btn-row" style="margin-top:10px;justify-content:center">';
      if (selC.lvl) h += '<span class="muted">★ Aufgewertet</span>';
      h += '<button class="btn" data-act="deremove" data-uid="' + selC.uid + '"' + (r.deck.length <= Gm.minDeck(r) ? ' disabled' : '') + '>Aus Deck entfernen</button>';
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
    h += '<div class="panel tight">' + '<p>' + (win ? 'Morhilds Krypta ist gefallen. Das Umland von Unterorten atmet auf — und der Weg in den Düsterwald liegt vor euch.' : 'Euer Leben ist aufgebraucht. Nehmt einen kleinen Trost mit für den nächsten Versuch.') + '</p>';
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
    var st = c.state, s = st[k], baseHp = D.START_HP || 25, refHp = Math.max(baseHp, s.hp), pct = Math.max(0, Math.min(100, Math.round(s.hp * 100 / refHp)));
    var art = k === 'e' ? c.enc.art : hero().art;
    var sub = k === 'e' ? c.enc.sub : hero().name;
    var h = '<div class="hud ' + k + '"><img src="' + img(art) + '" alt="">';
    h += '<div class="hud-id"><div class="hn">' + esc(s.name) + '</div><div class="hs">' + esc(sub) + '</div></div>';
    h += '<div class="hud-bars">';
    h += '<div class="hpbar' + (s.hp > baseHp ? ' over' : '') + '"><div class="hpfill" style="width:' + pct + '%"></div><span>Leben ' + Math.max(0, s.hp) + '</span></div>';
    h += '<div class="res-row">';
    h += '<span class="res" title="Asche zum Ausspielen"><b>Asche</b> ' + s.ash + '/' + s.maxAsh + ' ' + pips(s.ash, Math.max(s.maxAsh, 1), 'ashp') + '</span>';
    h += '<span class="res res-will" title="Wille (0–5): geistiger Widerstand gegen Verführung, Betörung, Wankelmut & Seelenbann"><b>Wille</b> ' + s.will + '/5 ' + pips(s.will, 5, 'willp') + '</span>';
    h += '<span class="res res-corr' + (s.corr >= 3 ? ' warn' : '') + '" title="Korruption (0–6): ab 3 +1 Verfall; bei 6 −2 Leben & auf 4"><b>Korruption</b> ' + s.corr + '/6 ' + pips(s.corr, 6, 'corrp') + '</span>';
    if (s.debt) h += '<span class="tagt bad">Schuld ' + s.debt + '</span>';
    if (s.silence) h += '<span class="tagt">Stille ' + s.silence + '</span>';
    h += '</div></div>';
    if (k === 'p' && App.run) h += '<div class="hud-cnt hero-meta">' + App.run.gold + ' Gold<br>Deck ' + App.run.deck.length + '</div>';
    h += '</div>';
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
    var loc = c.state.loc;
    if (!loc) return '';
    return '<div class="locline"><span class="loc-k">' + esc(loc.kind) + '</span> <b>' + esc(loc.place) + ' · ' + esc(loc.name) + '</b> <span class="locline-t">— ' + esc(loc.text) + '</span></div>';
  }

  var LOC_THEME = {
    loc_dorf: 'dorf', loc_feld: 'dorf', loc_nebelpfad: 'nebel', loc_hexenhuette: 'nebel', loc_kreuzung: 'nebel',
    loc_knochenfeld: 'knochen', loc_burg: 'burg', loc_garnison: 'burg', loc_ratshalle: 'burg', loc_gassen: 'gassen',
    loc_krypta: 'krypta', loc_friedhof: 'krypta', loc_tempel: 'tempel'
  };
  var THEME_ACCENT = { dorf: '#c9a66b', nebel: '#9fb4c8', knochen: '#cfc3a6', burg: '#c0564a', gassen: '#a06aa8', krypta: '#7fae86', tempel: '#e2dcc8' };
  function locTheme(loc) { return (loc && LOC_THEME[loc.art]) || 'dorf'; }

  /* Eckornament (Schnörkel) als SVG */
  function cornerSvg(cls) {
    return '<svg class="bf-corner ' + cls + '" viewBox="0 0 80 80" aria-hidden="true">' +
      '<path d="M4 76V22C4 12 12 4 22 4h54" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
      '<path d="M11 76V26c0-8 7-15 15-15h50" fill="none" stroke="currentColor" stroke-width="1" opacity=".7"/>' +
      '<path d="M18 40c0-12 8-20 20-20 8 0 13 5 13 11 0 5-4 8-8 8-3 0-5-2-5-5" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<path d="M40 18c12 0 20 8 20 20 0 8-5 13-11 13-5 0-8-4-8-8 0-3 2-5 5-5" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<path d="M30 30c-6-8-4-18 4-22M30 30c8-6 18-4 22 4" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
      '<circle cx="30" cy="30" r="3.2" fill="currentColor"/><circle cx="8" cy="8" r="2.4" fill="currentColor"/>' +
      '<path d="M4 60c8 0 12-4 12-10M60 4c0 8-4 12-10 12" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".8"/>' +
      '</svg>';
  }

  /* Orts-Medaillon mit Motiv je Thementyp */
  function medallionMotif(theme) {
    var m = {
      dorf: '<circle cx="32" cy="34" r="13" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="32" cy="34" rx="13" ry="5" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M22 22h20M25 22v-6h14v6M32 16v-4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M32 40c-3 3-3 6 0 8 3-2 3-5 0-8z" fill="currentColor"/>',
      nebel: '<path d="M14 26c8-5 14 3 22-1s12-4 16 0M12 34c10-4 16 4 24 0s12-3 17 1M16 42c8-4 14 3 22 0s10-3 14 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M32 12v6M20 16l3 4M44 16l-3 4" stroke="currentColor" stroke-width="1.4"/>',
      knochen: '<path d="M22 42L42 22" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="40" r="3.5" fill="currentColor"/><circle cx="24" cy="45" r="3.5" fill="currentColor"/><circle cx="40" cy="20" r="3.5" fill="currentColor"/><circle cx="45" cy="24" r="3.5" fill="currentColor"/><path d="M22 22l20 20" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="24" r="3.5" fill="currentColor"/><circle cx="24" cy="19" r="3.5" fill="currentColor"/><circle cx="40" cy="44" r="3.5" fill="currentColor"/><circle cx="45" cy="40" r="3.5" fill="currentColor"/>',
      burg: '<path d="M18 46V24h5v-5h5v5h8v-5h5v5h5v22z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M28 46V36a4 4 0 0 1 8 0v10" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M32 19v-7l7 3-7 3" fill="currentColor"/>',
      gassen: '<path d="M32 14c-7 0-11 5-11 11 0 8 11 25 11 25s11-17 11-25c0-6-4-11-11-11z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 20c3 4 4 7 0 11-4-4-3-7 0-11z" fill="currentColor"/>',
      krypta: '<path d="M20 46V30a12 12 0 0 1 24 0v16z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 25v14M27 30h10" stroke="currentColor" stroke-width="2.2"/><path d="M16 46h32" stroke="currentColor" stroke-width="2"/>',
      tempel: '<circle cx="32" cy="32" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 12v7M32 45v7M12 32h7M45 32h7M18 18l5 5M46 18l-5 5M18 46l5-5M46 46l-5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    };
    return m[theme] || m.dorf;
  }
  function medallionHtml(c) {
    var st = c.state, loc = st.loc;
    if (!loc) return '';
    var th = locTheme(loc), canPay = c.phase === 'p' && !c.busy && E.canTriggerLoc(st, 'p').ok;
    return '<button class="locmed th-' + th + (canPay ? ' ready' : '') + (c.locOpen ? ' open' : '') + '" data-act="locpanel" aria-label="Ortswirkung" style="--acc:' + THEME_ACCENT[th] + '">' +
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-width=".8" stroke-dasharray="2 3"/>' +
      '<circle cx="32" cy="32" r="22.5" fill="none" stroke="currentColor" stroke-width="1"/>' +
      '<path d="M32 2l3 4-3 4-3-4zM32 54l3 4-3 4-3-4zM2 32l4-3 4 3-4 3zM54 32l4-3 4 3-4 3z" fill="currentColor"/>' +
      medallionMotif(th) + '</svg>' +
      '<span class="locmed-tip"><b>Ort · ' + esc(loc.name) + '</b><span>' + esc(loc.text) + '</span><i>Klicken für Ortswirkungen</i></span>' +
      '</button>' + locPanelHtml(c);
  }
  function ruleMedallionHtml(c) {
    var st = c.state, sr = st.specialRule;
    if (!sr) return '';
    var isBoss = !!(c.enc && c.enc.boss);
    return '<button class="rulemed' + (isBoss ? ' boss' : ' elite') + (c.ruleOpen ? ' open' : '') + '" data-act="rulepanel" aria-label="Sonderregel">' +
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width=".9" stroke-dasharray="3 2"/>' +
      '<path d="M18 42l4-18 10 8 10-8 4 18zM18 46h28" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' +
      '<span class="rulemed-tip"><b>' + esc(sr.badge || (isBoss ? 'Boss-Regel' : 'Elite-Regel')) + ' · ' + esc(sr.name) + '</b><span>' + esc(sr.text) + '</span></span>' +
      '</button>' + (c.ruleOpen ? '<div class="rulepanel" data-stop="1"><div class="locpanel-h"><b>' + esc(sr.badge || 'Sonderregel') + '</b><button class="btn tiny" data-act="ruleclose" aria-label="Schließen">✕</button></div><h3>' + esc(sr.name) + '</h3><p>' + esc(sr.text) + '</p></div>' : '');
  }
  function locPanelHtml(c) {
    if (!c.locOpen) return '';
    var st = c.state, loc = st.loc; if (!loc) return '';
    var chk = E.canTriggerLoc(st, 'p');
    var canPay = c.phase === 'p' && !c.busy && chk.ok;
    var h = '<div class="locpanel" data-stop="1"><div class="locpanel-h"><b>' + esc(loc.place) + '</b><button class="btn tiny" data-act="locclose" aria-label="Schließen">✕</button></div>';
    h += '<h3>' + esc(loc.name) + ' <span class="loc-k">' + esc(loc.kind) + '</span></h3>';
    h += '<div class="locpanel-sec"><em>' + (loc.paid && loc.kind === 'bezahlt' ? 'Ortswirkung' : 'Passive Ortswirkung') + '</em><p>' + esc(loc.text) + '</p></div>';
    if (loc.paid) {
      var why = canPay ? '' : (st.p.locUsed ? 'In diesem Zug bereits genutzt.' : (c.phase !== 'p' || c.busy ? 'Nur in eurer Hauptphase.' : 'Voraussetzungen nicht erfüllt (Kosten oder Ziel fehlen).'));
      h += '<div class="locpanel-sec paid"><em>Bezahlbare Ortswirkung</em><p>' + esc(loc.paid.label) + '</p>' +
        '<button class="btn small' + (canPay ? ' primary' : '') + '" data-act="locact"' + (canPay ? '' : ' disabled') + '>' + esc(loc.paid.label) + '</button>' +
        (why ? '<div class="muted locwhy">' + esc(why) + '</div>' : '') + '</div>';
    } else {
      h += '<div class="locpanel-sec"><em>Bezahlbare Ortswirkung</em><p class="muted">Dieser Ort hat keine bezahlbare Wirkung.</p></div>';
    }
    return h + '</div>';
  }

  function cardBackHtml(cls) {
    return '<div class="cback ' + (cls || '') + '"><svg viewBox="0 0 60 86" aria-hidden="true" preserveAspectRatio="none">' +
      '<rect x="2.5" y="2.5" width="55" height="81" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
      '<rect x="6" y="6" width="48" height="74" fill="none" stroke="currentColor" stroke-width=".6" opacity=".7"/>' +
      '<path d="M6 16c6 0 10-4 10-10M54 16c-6 0-10-4-10-10M6 70c6 0 10 4 10 10M54 70c-6 0-10 4-10 10" fill="none" stroke="currentColor" stroke-width="1"/>' +
      '<path d="M30 20c9 6 12 14 12 23s-3 17-12 23c-9-6-12-14-12-23s3-17 12-23z" fill="none" stroke="currentColor" stroke-width="1.1"/>' +
      '<path d="M30 27c5 4 7 10 7 16s-2 12-7 16c-5-4-7-10-7-16s2-12 7-16z" fill="none" stroke="currentColor" stroke-width=".7" opacity=".8"/>' +
      '<path d="M30 34c-3 3-4 6-4 9s1 6 4 9c3-3 4-6 4-9s-1-6-4-9z" fill="currentColor" opacity=".85"/>' +
      '<circle cx="30" cy="14" r="1.6" fill="currentColor"/><circle cx="30" cy="72" r="1.6" fill="currentColor"/>' +
      '</svg></div>';
  }
  function enemyHandHtml(c) {
    var n = c.state.e.hand.length, h = '<div class="ehand" title="Handkarten des Gegners: ' + n + '"><div class="ehand-cards">';
    for (var i = 0; i < n; i++) h += cardBackHtml('ehand-card');
    if (!n) h += '<span class="pile-empty">keine Handkarten</span>';
    h += '</div><span class="ehand-n">Gegnerhand · ' + n + '</span></div>';
    return h;
  }
  function pilesHtml(c, k) {
    var s = c.state[k];
    var h = '<div class="piles ' + k + '">';
    h += '<div class="pile deck" title="Nachziehstapel: ' + s.deck.length + ' Karten">' + (s.deck.length ? cardBackHtml('pile-card') : '<div class="pile-card pile-none"></div>') + '<span class="pile-n">' + s.deck.length + '</span><span class="pile-l">Stapel</span></div>';
    var top = s.discard.length ? s.discard[s.discard.length - 1] : null;
    h += '<button class="pile grave" data-act="ablage" data-side="' + k + '" title="Ablage ansehen (' + s.discard.length + ')">';
    if (top) h += card(top, { size: 'sm', cls: 'pile-top' }); else h += '<div class="pile-card pile-none"></div>';
    h += '<span class="pile-n">' + s.discard.length + '</span><span class="pile-l">Ablage</span></button>';
    return h + '</div>';
  }

  function equipRackHtml(c, k) {
    var s = c.state[k];
    if (!s.equips || !s.equips.length) return '';
    var freeEqs = s.equips.filter(function (eq) { return !eq.bearer; });
    if (!freeEqs.length) return '';
    var h = '<div class="eqrack ' + k + '" aria-label="Freie Ausrüstung">';
    freeEqs.forEach(function (eq) {
      var b = C[eq.id];
      var sel = k === 'p' && c.eqSel === eq.uid;
      var dragAttr = (k === 'p' && c.phase === 'p' && !c.busy) ? ' draggable="true" data-drag="equip"' : '';
      h += card(eq, {
        size: 'sm', cls: 'free-eq' + (sel ? ' sel' : ''),
        attrs: 'role="button" tabindex="0" data-act="freeeq" data-side="' + k + '" data-uid="' + eq.uid + '" data-pv="' + eq.uid + '"' + dragAttr + ' title="' + esc(b.name + ' — Klick für Großansicht' + (k === 'p' ? ', auf ein eigenes Wesen ziehen zum Anlegen' : '')) + '"'
      });
    });
    return h + '</div>';
  }

  function underEquipsHtml(c, k, unit, eqs) {
    if (!eqs || !eqs.length) return '';
    var h = '<div class="eq-under-wrap" data-count="' + eqs.length + '">';
    eqs.forEach(function (eq, idx) {
      var b = C[eq.id], es = E.stat(eq), artName = E.artOf(eq);
      var isItem = ITEM_ART.test(artName);
      var bonus = '+' + es.eqAtk + '/+' + es.eqDef;
      h += '<div class="eq-under f-' + E.facOf(eq) + (c.eqSel === eq.uid ? ' sel' : '') + '" style="--ei:' + idx + '" data-act="eqinspect" data-uid="' + eq.uid + '" data-bearer="' + unit.uid + '" data-side="' + k + '" data-pv="' + eq.uid + '" title="' + esc(b.name + ' (' + bonus + ') — Klick für Großansicht') + '">';
      h += '<div class="equ-art' + (isItem ? ' itemart' : '') + '">';
      if (isItem) h += '<img class="bg" src="' + img(artName) + '" alt="">';
      h += '<img src="' + img(artName) + '" alt="' + esc(b.short) + '"></div>';
      h += '<div class="equ-lbl"><span>' + esc(b.short) + '</span><b>' + bonus + '</b></div>';
      h += '</div>';
    });
    return h + '</div>';
  }

  function orderedBoard(c, k) {
    var st = c.state, board = st[k].board.slice();
    if (c.phase !== 'block' || !c.incoming || !c.incoming.length) return board;
    // Block-Paare gegenüber ausrichten: zuerst geblockte Paare in gleicher Reihenfolge, dann ungeblockte Angreifer, dann Rest
    var pairs = [];
    c.incoming.forEach(function (aUid) { if (c.blocks && c.blocks[aUid]) pairs.push([aUid, c.blocks[aUid]]); });
    var orderIds = [];
    if (k === 'e') {
      pairs.forEach(function (pr) { orderIds.push(pr[0]); });
      c.incoming.forEach(function (aUid) { if (orderIds.indexOf(aUid) < 0) orderIds.push(aUid); });
    } else {
      pairs.forEach(function (pr) { orderIds.push(pr[1]); });
    }
    board.sort(function (a, b) {
      var ia = orderIds.indexOf(a.uid), ib = orderIds.indexOf(b.uid);
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return 0;
    });
    return board;
  }

  function pairColorFor(c, k, uid) {
    if (c.phase !== 'block' || !c.incoming || !c.blocks) return '';
    var idx = 0;
    for (var i = 0; i < c.incoming.length; i++) {
      var aUid = c.incoming[i], bUid = c.blocks[aUid];
      if (!bUid) continue;
      if ((k === 'e' && aUid === uid) || (k === 'p' && bUid === uid)) {
        return FX() ? FX().pairColor(idx) : '#e6a250';
      }
      idx++;
    }
    return '';
  }

  // Gemeinsame Spalten für Blockpaare, auch über Vorder- und Hinterreihe hinweg
  function blockLayout(c) {
    if (c.phase !== 'block' || !c.incoming || !c.incoming.length) return null;
    var st = c.state, slots = {}, next = 0;
    var exists = function (k, uid) { return st[k].board.some(function (u) { return u.uid === uid; }); };
    c.incoming.forEach(function (a) {
      var b = c.blocks && c.blocks[a];
      if (b && exists('e', a) && exists('p', b)) {
        slots['e:' + a] = next; slots['p:' + b] = next; next++;
      }
    });
    ['e','p'].forEach(function (k) {
      ['front','back'].forEach(function (r) {
        var units = st[k].board.filter(function (u) { return E.rowOf(u) === r; });
        if (k === 'e') {
          units = units.slice().sort(function (x, y) {
            return (c.incoming.indexOf(y.uid) >= 0 ? 1 : 0) - (c.incoming.indexOf(x.uid) >= 0 ? 1 : 0);
          });
        }
        var used = {};
        units.forEach(function (u) { if (slots[k + ':' + u.uid] != null) used[slots[k + ':' + u.uid]] = true; });
        units.forEach(function (u) {
          if (slots[k + ':' + u.uid] != null) return;
          var n = next;
          while (used[n]) n++;
          if (n >= 6) {
            n = 0;
            while (used[n]) n++;
          }
          slots[k + ':' + u.uid] = n; used[n] = true;
        });
      });
    });
    var count = 1;
    Object.keys(slots).forEach(function (u) { count = Math.max(count, slots[u] + 1); });
    return { slots: slots, count: count };
  }

  function fieldHtml(c, k) {
    var st = c.state, s = st[k];
    var board = orderedBoard(c, k);
    var layout = blockLayout(c);
    var dropReady = (k === 'p' && canPlayNow(c) && c.sel && !c.tgtNeed) ? ' drop-ready' : '';
    var h = '<div class="field ' + k + dropReady + '" data-field="' + k + '">';
    if (k === 'e') h += equipRackHtml(c, k);
    var rows = k === 'e' ? ['back','front'] : ['front','back'];
    rows.forEach(function (row) {
      var list = board.filter(function (i) { return E.rowOf(i) === row; });
      var key = row === 'front' ? 'vorderreihe' : 'hinterreihe';
      var info = D.KEYWORDS[key];
      h += '<div class="rowzone ' + row + '" data-row="' + row + '" data-side="' + k + '">';
      h += '<div class="zone-label kwpill" data-kw="' + key + '" data-tip="' + esc(info.desc) + '"><b>' + info.name + '</b><span>' + (row === 'front' ? 'Angriff & Block' : 'Schutz & Fernkampf') + '</span></div>';
      h += '<div class="zone-cards' + (layout ? ' aligned' : '') + '"' + (layout ? ' style="--cols:' + layout.count + '"' : '') + '>';
      if (!list.length) {
        var empty = '';
        if (k === 'p' && c.sel && !c.tgtNeed) empty = 'Hier klicken oder Karte ablegen zum Ausspielen';
        else if (!board.length && row === 'front') empty = 'Keine Wesen auf dem Feld';
        h += '<span class="field-empty">' + empty + '</span>';
      }
      list.forEach(function (i) {
        var cls = '', tag = '';
        if (i.fresh) { cls += ' fresh'; }
        if (i.exhausted) cls += ' exh';
        if (i.frozen) tag = 'Frost';
        if (i.charmed) tag = 'Betört';
        if (k === 'p' && c.press[i.uid]) { cls += ' atk-sel'; tag = 'greift an'; }
        if (k === 'p' && c.blkSel === i.uid) { cls += ' blk-sel'; tag = 'Blocker'; }
        if (k === 'e' && (c.phase === 'block' || c.phase === 'e') && c.incoming && c.incoming.indexOf(i.uid) >= 0) { cls += ' inc'; tag = 'greift an'; }
        if (k === 'e' && c.blocks && c.blocks[i.uid]) {
          var bl = st.p.board.filter(function (x) { return x.uid === c.blocks[i.uid]; })[0];
          tag = 'geblockt: ' + (bl ? C[bl.id].short : '?');
        }
        if ((c.tgtNeed === 'own' && k === 'p') || (c.eqSel && k === 'p')) cls += ' tgt';
        if (c.tgtNeed === 'enemy' && k === 'e' && !E.hasKw(i, 'bannfest', s, st)) cls += ' tgt';
        var pCol = pairColorFor(c, k, i.uid);
        if (pCol) cls += ' paired';

        var eqs = E.equipsOn(s, i.uid);
        var dragAttr = '';
        if (k === 'p' && !c.busy) {
          if (c.phase === 'p' && (E.canAttack(st, 'p', i) || E.canMoveRow(st, k, i.uid).ok)) dragAttr = ' draggable="true" data-drag="atk"';
          else if (c.phase === 'block' && !i.exhausted && E.rowOf(i) === 'front') dragAttr = ' draggable="true" data-drag="blk"';
        }
        var styleAttr = pCol ? ' style="--pair-col:' + pCol + '"' : '';
        var stackStyle = layout ? ' style="grid-column:' + (layout.slots[k + ':' + i.uid] + 1) + ';' + (pCol ? '--pair-col:' + pCol + ';' : '') + '"' : styleAttr;
        var fanCls = (c.fanUid === i.uid) ? ' fanned' : '';
        h += '<div class="unit-stack' + (eqs.length ? ' has-eq' : '') + fanCls + '"' + stackStyle + '>';
        h += underEquipsHtml(c, k, i, eqs);
        h += card(i, {
          size: 'sm', side: s, st: st, cls: cls, tag: tag, hideEqBadge: eqs.length > 0,
          attrs: 'data-act="unit" data-side="' + k + '" data-uid="' + i.uid + '" data-pv="' + i.uid + '"' + dragAttr + styleAttr
        });
        h += '</div>';
      });
      h += '</div></div>';
    });
    if (k === 'p') h += equipRackHtml(c, k);
    h += '</div>';
    return '<div class="bf-row ' + k + '">' + pilesHtml(c, k) + h + '</div>';
  }
  function findCardByUid(st, uid) {
    var lists = [st.p.hand, st.p.board, st.p.equips, st.e.board, st.e.equips];
    for (var x = 0; x < lists.length; x++) {
      var found = (lists[x] || []).filter(function (i) { return i.uid === uid; })[0];
      if (found) return { inst: found, side: x < 3 ? st.p : st.e };
    }
    return null;
  }

  /* Kann der Spieler diese Handkarte im aktuellen Zeitfenster spielen? */
  function handPlayable(c, i) {
    var chk = E.canPlay(c.state, 'p', i);
    if (!chk.ok) return chk;
    if (c.busy && !c.react) return { ok: false, why: 'Gegner handelt gerade …' };
    if (c.phase === 'p') {
      if (!E.isFast(i) && c.step !== 'main' && c.step !== 'main2') return { ok: false, why: 'Nur in der Hauptphase spielbar.' };
      return chk;
    }
    if (E.isFast(i) && (c.react || c.phase === 'block')) return chk;
    return { ok: false, why: E.isFast(i) ? 'Jetzt kein Reaktionsfenster.' : 'Nur in eurer Hauptphase spielbar.' };
  }
  function playerHasFast(c) {
    return c.state.p.hand.some(function (i) { return E.isFast(i) && E.canPlay(c.state, 'p', i).ok; });
  }
  function canPlayNow(c) { return !c.busy && (c.phase === 'p' || c.phase === 'block' || !!c.react); }

  function promptBannerHtml(c) {
    var st = c.state;
    if (c.react && !c.busy) {
      return '<div class="prompt-banner react"><b>Reagieren?</b> <span>' + esc(c.react.label) + ' — schnelle Zauber (Gerüchte) spielen oder weiter.</span> <button class="btn tiny primary" data-act="reactgo">Weiter</button></div>';
    }
    if (c.busy) {
      return '<div class="prompt-banner enemy"><b>Gegnerzug</b> <span>' + esc(c.msg || 'Gegner handelt …') + '</span> <i class="pb-tip">(Klick zum Beschleunigen)</i></div>';
    }
    if (c.phase === 'block') {
      var unb = c.incoming.filter(function (u) { return !c.blocks[u]; }).reduce(function (sum, u) {
        var a = st.e.board.filter(function (x) { return x.uid === u; })[0];
        return sum + (a ? E.stat(a, st.e, st).atk : 0);
      }, 0);
      var txt = c.blkSel
        ? 'Jetzt den gegnerischen Angreifer antippen oder darauf ziehen.'
        : 'Blocker auf einen Angreifer ziehen oder Blocker → Angreifer antippen.';
      return '<div class="prompt-banner block"><b>Blocken</b> <span>' + esc(txt) + '</span> <em class="pb-dmg">Ungeblockt: ' + unb + ' Schaden</em></div>';
    }
    if (c.tgtNeed) {
      return '<div class="prompt-banner target"><b>Ziel wählen</b> <span>' + (c.tgtNeed === 'own' ? 'Eigenes Wesen auf dem Feld antippen.' : 'Gegnerisches Wesen auf dem Feld antippen.') + '</span> <button class="btn tiny" data-act="cancelsel">Abbrechen</button></div>';
    }
    if (c.eqSel) {
      return '<div class="prompt-banner target"><b>Ausrüsten</b> <span>Eigenes Wesen zum Anlegen/Umrüsten antippen.</span> <button class="btn tiny" data-act="cancelsel">Abbrechen</button></div>';
    }
    var pCount = Object.keys(c.press).length;
    if (pCount) {
      return '<div class="prompt-banner atk"><b>Angriff bereit</b> <span>' + pCount + ' Angreifer vorgemerkt — weitere wählen oder Angriff bestätigen.</span></div>';
    }
    if (c.msg) {
      return '<div class="prompt-banner info"><span>' + esc(c.msg) + '</span></div>';
    }
    return '<div class="prompt-banner subtle"><span>Karten ziehen, doppelklicken oder aufs Feld tippen · Eigene Wesen für Angriff antippen</span></div>';
  }

  function sCombat() {
    var c = App.combat, st = c.state;
    var h = '<div class="combat' + (c.busy ? ' is-busy' : '') + '"><div class="cb-main">';
    if (st.extraWin) h += '<div class="extrawin-bar">' + esc(st.extraWin.text) + '</div>';
    h += hud(c, 'e') + enemyHandHtml(c);
    // Gegner-Absicht (kompakt)
    if (c.phase !== 'block') {
      var it = E.enemyIntent(st), parts = [];
      if (it.plays.length) parts.push('spielt evtl. ' + it.plays.join(', '));
      if (it.attackers) parts.push('droht mit ' + it.attackers + ' Angreifer(n) (Druck ' + it.power + ')');
      h += '<div class="intent"><b>Absicht</b> ' + (parts.length ? parts.join(' · ') : 'wartet ab') + '</div>';
    }
    var th = locTheme(st.loc), bgArt = (st.loc && st.loc.art) || 'kampf_bg';
    h += '<div class="bf th-' + th + '" style="--acc:' + THEME_ACCENT[th] + '">';
    h += '<div class="bf-bg" style="background-image:url(' + img(bgArt) + ')"></div><div class="bf-shade"></div>';
    h += '<div class="bf-frame" aria-hidden="true">' + cornerSvg('tl') + cornerSvg('tr') + cornerSvg('bl') + cornerSvg('br') + '</div>';
    h += medallionHtml(c) + ruleMedallionHtml(c);
    h += '<div class="bf-in">' + locBanner(c);
    h += fieldHtml(c, 'e');
    h += '<div class="mid" id="mid">' + promptBannerHtml(c) + '</div>';
    h += fieldHtml(c, 'p');
    h += '</div></div>' + hud(c, 'p');

    // Hand
    h += '<div class="hand" id="hand">';
    st.p.hand.forEach(function (i) {
      var chk = handPlayable(c, i);
      var playable = chk.ok;
      var cls = (c.sel === i.uid ? 'sel ' : '') + (playable ? 'playable' : 'dim');
      var tip = playable ? 'Ziehen, Doppelklick oder Feld antippen zum Ausspielen' : (chk.why || (c.phase !== 'p' ? 'Nicht in deiner Hauptphase' : ''));
      var dragAttr = playable ? ' draggable="true" data-drag="hand"' : '';
      h += card(i, {
        size: 'sm', cost: E.costOf(st, 'p', i), taxed: E.taxed(i.id, st.p.standing), cls: cls,
        attrs: 'data-act="hand" data-uid="' + i.uid + '" data-pv="' + i.uid + '" data-reason="' + esc(tip) + '" title="' + esc(tip) + '"' + dragAttr + (E.speedLabel(i) ? ' data-spd="' + (E.isFast(i) ? 'schnell' : 'gross') + '"' : '')
      });
    });
    h += '</div>';

    // Aktionsleiste
    h += '<div class="btn-row cb-acts">';
    if (c.react && !c.busy) {
      if (c.sel && !c.tgtNeed) h += '<button class="btn" data-act="playbtn">Ausspielen</button>';
      h += '<button class="btn primary" data-act="reactgo">Weiter</button>';
    } else if (c.phase === 'p') {
      var pCount = Object.keys(c.press).length;
      if (c.sel && !c.tgtNeed) {
        h += '<button class="btn" data-act="playbtn">Ausspielen</button>';
      }
      if (c.step === 'atk') {
        h += '<button class="btn primary' + (pCount ? ' atk-go' : '') + '" data-act="attack"' + (!pCount ? ' disabled' : '') + '>Angriff bestätigen (' + pCount + ')</button>';
      }
      // Sonderaktionen für ausgewählte eigene Einheit
      var selU = st.p.board.filter(function (u) { return u.uid === c.pvUid; })[0];
      if (selU && !c.sel && (st.phase === 'main' || st.phase === 'main2') && c.step !== 'atk') {
        var canMove = E.canMoveRow(st, 'p', selU.uid);
        h += '<button class="btn" data-act="moverow" data-uid="' + selU.uid + '" title="' + esc(canMove.ok ? 'Kostenlos, einmal pro Zug. Danach kann dieses Wesen in diesem Zug nicht mehr angreifen.' : canMove.why) + '"' + (canMove.ok ? '' : ' disabled') + '>' + esc(C[selU.id].short) + ' → ' + (E.rowOf(selU) === 'back' ? 'Vorderreihe' : 'Hinterreihe') + '</button>';
      }
      if (selU && E.hasKw(selU, 'sold', st.p, st) && !selU.soldUsed && st.p.ash >= 1) {
        h += '<button class="btn" data-act="sold" data-uid="' + selU.uid + '">Sold (+2/+0 · 1 Asche)</button>';
      }
      if (selU && selU.grabsold && !st.p.holdUsed && !selU.holdDecay && st.p.ash >= 1) {
        h += '<button class="btn" data-act="holdv" data-uid="' + selU.uid + '">Verfall aufhalten (1 Asche)</button>';
      }
      if (selU && selU.sb === 1 && st.p.ash >= 1) {
        h += '<button class="btn" data-act="deepensb" data-uid="' + selU.uid + '">Seelenbann II (1 Asche)</button>';
      }
      if (c.step === 'main') h += '<button class="btn" data-act="nextphase">Phase beenden › Angriff</button>';
      else if (c.step === 'atk') h += '<button class="btn" data-act="nextphase">' + (pCount ? 'Ohne Angriff weiter ›' : 'Phase beenden ›') + '</button>';
      else h += '<button class="btn" data-act="endturn">Zug beenden</button>';
    } else if (c.phase === 'block') {
      if (c.sel && !c.tgtNeed) h += '<button class="btn" data-act="playbtn">Ausspielen</button>';
      h += '<button class="btn primary" data-act="confirmblk">' + (Object.keys(c.blocks).length ? 'Blocken bestätigen' : 'Nicht blocken') + '</button>';
      h += '<button class="btn" data-act="clearblk">Zuordnung löschen</button>';
    }
    h += '</div></div>';

    // Rechte Spalte: Großansicht + Stehende Fraktionen + kompaktes Kampf-Log (sekundär)
    var pvObj = findCardByUid(st, c.pvUid || c.sel || (st.p.hand[0] && st.p.hand[0].uid) || (st.p.board[0] && st.p.board[0].uid));
    h += '<div class="cb-side"><div class="pv">';
    if (pvObj) h += card(pvObj.inst, { size: 'lg', side: pvObj.side, st: st, taxed: E.taxed(pvObj.inst.id, st.p.standing) });
    else h += '<div class="panel tight"><p class="muted">Karte berühren für Großansicht & Schlüsselwort-Erklärungen.</p></div>';
    h += '</div>';
    h += '<div class="panel tight standbox"><b>Stehend</b> ' + chips(st.p.standing) + (st.p.necroDeck ? '<div class="muted" style="margin-top:4px">Nekromanten-Deck (Grabsold aktiv)</div>' : '') + '</div>';
    h += '<details class="logbox" open><summary>Kampflog (' + st.log.length + ')</summary><div class="log">' + st.log.slice(-14).map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') + '</div></details>';
    h += '</div></div>';

    if (st.over) {
      h += '<div class="modal"><div class="box">' + '<h2>' + (st.over === 'win' ? 'Sieg!' : 'Niederlage') + '</h2>';
      h += '<p>' + (st.over === 'win' ? esc(c.enc.name) + ' ist bezwungen. Euer Leben füllt sich nach dem Kampf wieder auf.' : 'Euer Leben fiel auf 0.') + '</p>';
      h += '<div class="btn-row" style="justify-content:center"><button class="btn primary" data-act="aftercombat">Weiter</button></div></div></div>';
    }
    return h;
  }

  /* ---------- Heldenprofil (BP-12) ---------- */
  var PROF_TABS = [['bogen', 'Heldenbogen'], ['stufe', 'Stufe & EP'], ['ruf', 'Ruf'], ['titel', 'Titel & Erfolge'], ['talente', 'Talentbaum'], ['ausruestung', 'Ausrüstung'], ['statistik', 'Statistik'], ['staende', 'Spielstände']];
  function crestSvg(fid) {
    var col = fac(fid).color || '#c9a66b';
    return '<svg class="crest" viewBox="0 0 40 46" aria-hidden="true"><path d="M20 2 L37 8 V22 C37 33 30 41 20 44 C10 41 3 33 3 22 V8 Z" fill="' + col + '" fill-opacity=".22" stroke="' + col + '" stroke-width="2"/><path d="M20 11 L23.5 19 L32 19.5 L25.5 24.8 L27.6 33 L20 28.4 L12.4 33 L14.5 24.8 L8 19.5 L16.5 19 Z" fill="' + col + '" fill-opacity=".85"/></svg>';
  }
  function fmtPlay(ms) {
    var m = Math.floor((ms || 0) / 60000);
    return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min';
  }
  function fmtDate(t) { try { var d = new Date(t); return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }

  function sProfile() {
    var P = PROF(); if (!P) return '';
    var meta = App.meta, p = P.ensure(meta), run = App.run;
    var tab = App.ui.profTab || 'bogen';
    var heroId = p.portrait || (run ? run.heroId : App.ui.origin) || 'nebelwanderer';
    var h0 = D.HEROES[heroId] || D.HEROES.nebelwanderer;
    var originId = run ? run.heroId : heroId;
    var origin = D.HEROES[originId] || h0;
    var title = p.activeTitle && P.TITLES[p.activeTitle] ? P.TITLES[p.activeTitle] : null;
    var need = P.xpForNext(p.level);
    var pct = p.level >= P.MAX_LEVEL ? 100 : Math.round(p.xp * 100 / Math.max(1, need));
    var nm = p.name || (run ? run.name : '') || 'Namenlos';

    var h = '<div class="h-row"><h1>Heldenprofil</h1><span class="sub">Stufe ' + p.level + (title ? ' · ' + esc(title.name) : '') + '</span></div>';
    h += '<nav class="prof-tabs" aria-label="Profilbereiche">' + PROF_TABS.map(function (t) {
      var ph = (t[0] === 'talente' || t[0] === 'ausruestung') ? '<i class="bald">Bald</i>' : '';
      return '<button class="btn small' + (tab === t[0] ? ' primary' : '') + '" data-act="proftab" data-t="' + t[0] + '">' + t[1] + ph + '</button>';
    }).join('') + '</nav>';

    if (p.pending.length) {
      h += '<div class="panel tight prof-pending"><b>Stufenaufstieg offen!</b> Wählt einen Vorteil für Stufe ' + p.pending[0].level + '. <button class="btn small primary" data-act="lvlshow">Auswahl öffnen</button></div>';
    }

    h += '<div class="prof-layout"><aside class="panel prof-hero">';
    h += '<div class="prof-portrait"><img src="' + img(h0.art) + '" alt="' + esc(h0.name) + '"><span class="prof-lvl" title="Stufe">' + p.level + '</span></div>';
    h += '<div class="prof-name">' + esc(nm) + '</div>';
    h += '<div class="prof-title">' + (title ? esc(title.name) : '<span class="muted">Kein Titel</span>') + '</div>';
    h += '<div class="muted prof-origin">' + esc(origin.name) + '</div>';
    h += '<div class="prof-xp"><div class="prof-xpbar"><i style="width:' + pct + '%"></i></div><span>' + (p.level >= P.MAX_LEVEL ? 'Höchststufe' : p.xp + ' / ' + need + ' EP') + '</span></div>';
    h += '<div class="prof-mini"><span>Siege <b>' + p.stats.won + '</b></span><span>Titel <b>' + p.titles.length + '</b></span></div>';
    h += '</aside><section class="panel prof-main">';

    if (tab === 'bogen') {
      h += '<h2>Heldenbogen</h2><div class="prof-form">';
      h += '<label>Name <input id="prof-name" maxlength="24" value="' + esc(nm) + '"></label>';
      h += '<button class="btn small" data-act="profname">Namen übernehmen</button></div>';
      h += '<div class="prof-portraits"><span class="muted">Porträt</span>' + Object.keys(D.HEROES).map(function (id) {
        return '<button class="prof-pick' + (id === heroId ? ' on' : '') + '" data-act="profportrait" data-id="' + id + '" title="' + esc(D.HEROES[id].name) + '"><img src="' + img(D.HEROES[id].art) + '" alt="' + esc(D.HEROES[id].name) + '"></button>';
      }).join('') + '</div>';
      h += '<div class="prof-kv"><div><span>Herkunft</span><b>' + esc(origin.name) + '</b></div><div><span>Aktiver Titel</span><b>' + (title ? esc(title.name) : '—') + '</b></div><div><span>Stufe</span><b>' + p.level + '</b></div></div>';
      h += '<h3>Chronik</h3><div class="chronik">';
      if (!p.chronicle.length) h += '<p class="muted">Noch keine Einträge. Beginnt einen Pfad, dann schreibt die Chronik Entscheidungen und Meilensteine mit.</p>';
      p.chronicle.slice().reverse().slice(0, 14).forEach(function (c) { h += '<div class="chron-row"><time>' + fmtDate(c.t) + '</time><span>' + esc(c.text) + '</span></div>'; });
      h += '</div>';
    } else if (tab === 'stufe') {
      h += '<h2>Stufe &amp; EP</h2>';
      h += '<p>Stufe <b>' + p.level + '</b> von ' + P.MAX_LEVEL + (p.level >= P.MAX_LEVEL ? ' (Höchststufe)' : ' · noch ' + Math.max(0, need - p.xp) + ' EP bis Stufe ' + (p.level + 1)) + '</p>';
      h += '<div class="prof-xp wide"><div class="prof-xpbar"><i style="width:' + pct + '%"></i></div><span>' + (p.level >= P.MAX_LEVEL ? '' : p.xp + ' / ' + need + ' EP') + '</span></div>';
      h += '<p class="muted">EP: Sieg ' + P.XP.fight + ' · Elite-Sieg ' + P.XP.elite + ' · Boss-Sieg ' + P.XP.boss + ' · Niederlage ' + P.XP.loss + ' · Ereignis ' + P.XP.event + ' · Pfad abgeschlossen ' + P.XP.pathWin + '. Jeder Aufstieg bietet 3 Vorteile zur Wahl.</p>';
      h += '<h3>Gewählte Vorteile</h3><div class="perk-list">';
      var any = false;
      Object.keys(P.PERKS).forEach(function (id) {
        var n = p.perks[id] || 0; if (!n) return; any = true;
        h += '<div class="perk-item"><b>' + esc(P.PERKS[id].name) + (n > 1 ? ' ×' + n : '') + '</b><span>' + esc(P.PERKS[id].text) + '</span></div>';
      });
      if (!any) h += '<p class="muted">Noch keine Vorteile gewählt.</p>';
      h += '</div>';
    } else if (tab === 'ruf') {
      h += '<h2>Ruf bei den Fraktionen</h2><p class="muted">Ruf reicht von −3 bis +3. Ab +2 gibt es bei zugehörigen Händlern 10 % Rabatt, bei +3 20 % und ein Sonderangebot. Ab −2 gilt die Fraktion als feindlich (Preise +10 %; später Auslöser für Elitekämpfe). Siege gegen eine Fraktion senken ihren Ruf um 1, Ereignisentscheidungen verschieben ihn.</p>';
      h += '<div class="rep-grid">';
      P.FACS.forEach(function (f) {
        var v = p.rep[f] || 0, col = fac(f).color;
        h += '<div class="rep-card' + (v <= -2 ? ' hostile' : v >= 2 ? ' friendly' : '') + '" style="--fc:' + col + '">' + crestSvg(f);
        h += '<div class="rep-info"><b>' + esc(fac(f).name) + '</b><span class="rep-label">' + P.repLabel(v) + '</span>';
        h += '<div class="rep-meter">' + [-3, -2, -1, 0, 1, 2, 3].map(function (k) {
          var on = (k === 0) || (v > 0 && k > 0 && k <= v) || (v < 0 && k < 0 && k >= v);
          return '<i class="' + (k === 0 ? 'zero' : k < 0 ? 'neg' : 'pos') + (on ? ' on' : '') + '"></i>';
        }).join('') + '</div><span class="rep-val">' + (v > 0 ? '+' : '') + v + '</span></div></div>';
      });
      h += '</div>';
    } else if (tab === 'titel') {
      h += '<h2>Titel &amp; Erfolge</h2><div class="title-grid">';
      Object.keys(P.TITLES).forEach(function (id) {
        var t = P.TITLES[id], got = p.titles.indexOf(id) >= 0, act = p.activeTitle === id;
        h += '<div class="title-card' + (got ? ' got' : ' locked') + (act ? ' active' : '') + '"><div class="title-head"><b>' + (got ? esc(t.name) : '???') + '</b><i class="tkind ' + t.kind + '">' + (t.kind === 'bonus' ? 'kleiner Bonus' : 'kosmetisch') + '</i></div>';
        h += '<span>' + esc(t.desc) + '</span>' + (t.bonus ? '<span class="muted">Bonus: ' + esc(t.bonus) + '</span>' : '');
        if (got) h += '<button class="btn small' + (act ? ' primary' : '') + '" data-act="settitle" data-id="' + id + '">' + (act ? 'Aktiv' : 'Als Titel tragen') + '</button>';
        h += '</div>';
      });
      h += '</div>';
    } else if (tab === 'talente') {
      var pts = Math.max(0, p.level - 1);
      h += '<h2>Talentbaum <i class="bald big">Bald · Vorschau</i></h2><p class="muted">Talentpunkte: <b>' + pts + '</b> (1 je Stufe ab Stufe 2). Sie sammeln sich bereits, können aber noch nicht ausgegeben werden.</p><div class="talent-grid">';
      Object.keys(P.TALENTS).forEach(function (b) {
        var br = P.TALENTS[b];
        h += '<div class="talent-branch"><h3>' + br.name + '</h3>' + br.nodes.map(function (n, i) {
          return (i ? '<div class="talent-link"></div>' : '') + '<div class="talent-node locked"><span>' + esc(n[0]) + '</span><small>' + n[1] + ' P</small></div>';
        }).join('') + '</div>';
      });
      h += '</div>';
    } else if (tab === 'ausruestung') {
      h += '<h2>Heldenausrüstung <i class="bald big">Bald · Vorschau</i></h2><p class="muted">Amulett, Ring und Mantel begleiten den Helden außerhalb des Decks. Noch ohne Wirkung.</p><div class="gear-row">';
      [['amulett', 'Amulett'], ['ring', 'Ring'], ['mantel', 'Mantel']].forEach(function (s) {
        var it = p.gear[s[0]];
        h += '<div class="gear-slot' + (it ? ' filled' : '') + '"><div class="gear-ico">' + (it ? '<img src="' + img('kronenring') + '" alt="">' : '') + '</div><b>' + s[1] + '</b><span class="muted">' + (it ? 'Angelaufenes Amulett (Demo, ohne Wirkung)' : 'Leer') + '</span></div>';
      });
      h += '</div>';
    } else if (tab === 'statistik') {
      var mp = P.mostPlayed(meta), ff = P.favFaction(meta, run);
      h += '<h2>Statistik</h2><div class="stat-grid">';
      [['Kämpfe gewonnen', p.stats.won], ['Kämpfe verloren', p.stats.lost], ['Elite-Siege', p.stats.eliteWon], ['Boss-Siege', p.stats.bossWon],
       ['Pfade gespielt', p.stats.paths], ['Pfade abgeschlossen', p.stats.pathsWon],
       ['Meistgespielte Karte', mp ? C[mp].name + ' (' + p.stats.played[mp] + '×)' : '—'],
       ['Lieblingsfraktion', ff ? fac(ff).name : '—'],
       ['Höchstes Leben im Kampf', p.stats.maxHp || '—'], ['Spielzeit', fmtPlay(p.stats.playMs)]
      ].forEach(function (x) { h += '<div class="stat-cell"><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>'; });
      h += '</div>';
    } else if (tab === 'staende') {
      h += '<h2>Spielstände</h2><p class="muted">Drei Plätze. Speichern legt den aktuellen Stand in einen Platz, Laden stellt ihn wieder her.</p><div class="slot-grid">';
      readSlots().forEach(function (sl, i) {
        h += '<div class="slot-card' + (sl ? '' : ' empty') + '"><b>Platz ' + (i + 1) + '</b>';
        if (sl) {
          var sr = sl.run, sp = sl.meta && sl.meta.profile;
          h += '<span>' + esc((sp && sp.name) || (sr && sr.name) || 'Ohne Pfad') + '</span><span class="muted">' + (sr ? 'Pfad ' + Math.min(sr.step + 1, D.STEPS.length) + '/' + D.STEPS.length + ' · ' + sr.gold + ' Gold' : 'Kein laufender Pfad') + (sp ? ' · Stufe ' + sp.level : '') + '</span><span class="muted">' + fmtDate(sl.savedAt) + '</span>';
        } else h += '<span class="muted">Leer</span>';
        h += '<div class="btn-row"><button class="btn small" data-act="slotsave" data-i="' + i + '">Speichern</button>' + (sl ? '<button class="btn small primary" data-act="slotload" data-i="' + i + '">Laden</button><button class="btn small" data-act="slotdel" data-i="' + i + '">Löschen</button>' : '') + '</div></div>';
      });
      h += '</div>';
      if (App.ui.msg) h += '<div class="msgline">' + esc(App.ui.msg) + '</div>';
    }
    h += '</section></div>';
    return h;
  }

  /* ---------- Spielstände (3 Plätze) ---------- */
  var SLOTS_KEY = 'ak-kartenspiel-slots-v1';
  function readSlots() {
    try { var a = JSON.parse(localStorage.getItem(SLOTS_KEY) || '[]'); if (!Array.isArray(a)) a = []; while (a.length < 3) a.push(null); return a.slice(0, 3); } catch (e) { return [null, null, null]; }
  }
  function writeSlots(a) { try { localStorage.setItem(SLOTS_KEY, JSON.stringify(a)); } catch (e) {} }
  function currentPayload() {
    var r = App.run ? Object.assign({}, App.run) : null; if (r) { delete r.rand; delete r._meta; }
    var cb = null;
    if (App.combat && App.combat.state && !App.combat.state.over) cb = { state: App.combat.state, encId: App.combat.enc.id, phase: App.combat.phase, incoming: App.combat.incoming || [] };
    return { meta: App.meta, run: r, combat: cb, savedAt: Date.now() };
  }

  /* ---------- Profil-Ereignisse: EP, Ruf, Titel, Toasts, Stufenaufstieg ---------- */
  var profToasts = [], lvlOpen = false;
  function profToast(html, cls) {
    profToasts.push({ html: html, cls: cls || '' });
    flushToasts();
  }
  function flushToasts() {
    var box = document.getElementById('prof-toasts');
    if (!box) { box = document.createElement('div'); box.id = 'prof-toasts'; box.className = 'prof-toasts'; document.body.appendChild(box); }
    while (profToasts.length) {
      var t = profToasts.shift();
      var d = document.createElement('div');
      d.className = 'prof-toast ' + t.cls; d.innerHTML = t.html;
      box.appendChild(d);
      (function (el2) { setTimeout(function () { el2.classList.add('out'); setTimeout(function () { if (el2.parentNode) el2.parentNode.removeChild(el2); }, 500); }, 4200); })(d);
    }
  }
  function profAfter(res, xpLabel) {
    if (!res) return;
    if (res.xp) profToast('<b>+' + res.xp + ' EP</b>' + (xpLabel ? ' · ' + esc(xpLabel) : ''), 'xp');
    (res.titles || []).forEach(function (t) { profToast('<small>Erfolg freigeschaltet</small><b>' + esc(t.name) + '</b><span>' + esc(t.desc) + '</span>', 'title'); });
    if (res.ups && res.ups.length) lvlOpen = true;
  }
  function levelUpHtml() {
    var P = PROF(); if (!P || !lvlOpen) return '';
    var p = P.ensure(App.meta);
    if (!p.pending.length) { lvlOpen = false; return ''; }
    var cur = p.pending[0];
    var h = '<div class="modal lvl-modal" role="dialog" aria-label="Stufenaufstieg"><div class="lvl-burst" aria-hidden="true"></div><div class="box lvl-box">';
    h += '<div class="lvl-kicker">Stufenaufstieg</div><div class="lvl-num">' + cur.level + '</div><h2>Stufe ' + cur.level + ' erreicht!</h2><p class="muted">Wählt einen Vorteil:</p><div class="lvl-choices">';
    cur.offer.forEach(function (id) {
      var pk = P.PERKS[id], n = p.perks[id] || 0;
      h += '<button class="lvl-choice" data-act="perkpick" data-id="' + id + '"><b>' + esc(pk.name) + '</b><span>' + esc(pk.text) + '</span>' + (pk.max > 1 ? '<small>' + n + '/' + pk.max + '</small>' : '') + '</button>';
    });
    h += '</div></div></div>';
    return h;
  }

  /* Spielzeit zählen (nur bei sichtbarem Fenster) */
  var playTick = Date.now();
  setInterval(function () {
    var n = Date.now(), d = n - playTick; playTick = n;
    if (document.hidden || !App.meta || d > 60000) return;
    PROF() && (PROF().ensure(App.meta).stats.playMs += d);
  }, 15000);
  window.addEventListener('beforeunload', function () { try { save(); } catch (e) {} });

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
        inner += '<h3>Leben, Wille & Korruption</h3><p><b>Leben:</b> Beide Seiten starten mit <b>25 Leben</b> — ohne Obergrenze (Heilung und Lebensgewinn können über 25 steigen). Wer das Leben des Gegners auf 0 bringt, gewinnt. <b>Wille (0–5, Start 3):</b> Geistiger Widerstand gegen Verführung, Betörung, Wankelmut (Stärke 3) und Seelenbann (Stärke 4). Steigt zu Beginn eures Zuges um +1. <i>Preis</i> senkt euren Willen, kein Leben. <b>Korruption (0–6):</b> Ab 3 erhalten eure Wesen +1 extra Verfall; bei 6 verliert ihr zu Zugbeginn 2 Leben und sinkt auf 4.</p>';
        inner += '<h3>Asche & Stehende Fraktionen</h3><p>Asche steigt jede Runde um +1 bis 8. Eure zwei häufigsten Fraktionen im Stapel stehen frei (Neutral zählt nicht); Karten einer dritten Fraktion kosten +1 Asche.</p>';
        inner += '<h3>Ausrüstung</h3><p>Ausrüstung wird zuerst ausgelegt und dann gegen ihre <i>Ausrüsten</i>-Kosten an ein eigenes Wesen angelegt (oder für dieselben Kosten umgerüstet). Fällt der Träger, fällt die Ausrüstung ab und bleibt frei liegen.</p>';
        inner += '<p>Freie Ausrüstung liegt als eigene Karte am unteren Rand eures Feldes (beim Gegner am oberen Rand). Ein Klick darauf öffnet die Großansicht.</p>';
        inner += '<h3>Vorderreihe & Hinterreihe</h3><p>Beide Seiten haben eine <b>Vorderreihe</b> (zur Mitte) und eine <b>Hinterreihe</b>. Zieht ein Wesen auf die gewünschte Reihe oder tippt erst die Karte und dann die Reihe an. Doppelklick und „Ausspielen“ setzen es standardmäßig in die Vorderreihe. <b>Vorderreihe:</b> Wesen können angreifen und blocken. <b>Hinterreihe:</b> Wesen können nicht blocken und nur mit <b>Fernsicht</b> oder <b>Fernkampf</b> angreifen. Solange eine eigene Vorderreihe besteht, sind Wesen hinten kein Kampfziel und nehmen keinen Schaden durch ungeblockte Angriffe. Direkte Zauber treffen sie weiterhin, außer bei <b>Bannfest</b>; Unterstützungseffekte wirken in beiden Reihen. <b>Reihenwechsel:</b> Einmal pro Zug und Wesen, kostenlos in der eigenen Hauptphase – Wesen in die andere Reihe ziehen oder antippen und den Wechsel-Button nutzen. Nach einem Wechsel kann dieses Wesen in diesem Zug nicht mehr angreifen.</p>';
        inner += '<h3>Aufwerten</h3><p>Karten lassen sich nur bei einem Schmied aufwerten, derzeit in <b>Brannas Schmiede</b>. Jede Karte kann einmal aufgewertet werden. Die erste Aufwertung kostet je nach Seltenheit 20, 30, 44 oder 60 Gold; für jede weitere Aufwertung im selben Lauf kommen jeweils 5 Gold hinzu.</p>';
        inner += '<h3>Kartentypen & Zeitregeln</h3><p><b>Wesen</b>, <b>große Zauber</b> (Zeichen, Banne, Ausrüstung samt Anlegen) sind nur im eigenen Zug in einer <b>Hauptphase</b> spielbar. <b>Schnelle Zauber</b> (Gerüchte) dürft ihr jederzeit spielen, auch im gegnerischen Zug. Phasen beendet ihr selbst mit <b>Phase beenden</b>: Hauptphase → Angriff → zweite Hauptphase → Zug beenden. Im Gegnerzug hält das Spiel nach gegnerischen Karten, nach der Angreifer-Erklärung und nach dem Blocken vor dem Kampfschaden mit <b>Reagieren? / Weiter</b> an, wenn ihr einen spielbaren schnellen Zauber habt.</p>';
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
    } else if (o === 'inspect') {
      var foundI = (App.combat && App.ui.inspectUid) ? findCardByUid(App.combat.state, App.ui.inspectUid) : null;
      if (foundI) {
        inner += '<div class="inspect-wrap">' + card(foundI.inst, { size: 'lg', side: foundI.side, st: App.combat.state, taxed: E.taxed(foundI.inst.id, App.combat.state.p.standing) });
        if (C[foundI.inst.id].type === 'ausruestung' && foundI.side === App.combat.state.p && App.combat.phase === 'p' && !App.combat.busy) {
          inner += '<div class="btn-row" style="justify-content:center;margin-top:10px"><button class="btn primary" data-act="reequip" data-uid="' + foundI.inst.uid + '">' + (foundI.inst.bearer ? 'Umrüsten' : 'Anlegen') + ' (Ausr. ' + E.stat(foundI.inst).eqCost + ')</button></div>';
        }
        inner += '</div>';
      } else if (App.ui.inspectCard && C[App.ui.inspectCard.id]) {
        inner += '<div class="inspect-wrap">' + card(App.ui.inspectCard, { size: 'lg' }) + '</div>';
      }
    } else if (o === 'ablage' && App.combat) {
      var ak = App.ui.ablageSide === 'e' ? 'e' : 'p', asd = App.combat.state[ak];
      inner += '<h2>Ablage · ' + esc(asd.name) + ' (' + asd.discard.length + ')</h2>';
      if (!asd.discard.length) inner += '<p class="muted">Die Ablage ist leer.</p>';
      inner += '<div class="ablage-grid">';
      asd.discard.slice().reverse().forEach(function (d) { inner += card(d, { size: 'md', side: asd, st: App.combat.state }); });
      inner += '</div>';
    } else if (o === 'settings') {
      var pr = App.meta.prefs || {};
      var sp = pr.speed || 'normal';
      var fxm = pr.fx || 'full';
      var autoOn = pr.autoAdvance !== false;
      var shOn = pr.colShadow !== false;
      var muted = !!pr.muted;
      var musPct = Math.round((typeof pr.musicVol === 'number' ? pr.musicVol : 0.35) * 100);
      var sfxPct = Math.round((typeof pr.sfxVol === 'number' ? pr.sfxVol : 0.55) * 100);
      inner += '<h2>Optionen</h2>';
      inner += '<div class="set-row"><span>Automatisch weiter (wenn keine Aktion möglich)</span><div class="btn-row">';
      inner += '<button class="btn small' + (autoOn ? ' primary' : '') + '" data-act="setautoadv" data-v="1">An</button>';
      inner += '<button class="btn small' + (!autoOn ? ' primary' : '') + '" data-act="setautoadv" data-v="0">Aus</button>';
      inner += '</div></div>';
      inner += '<div class="set-row"><span>Sammlung: Unentdeckte als Schatten</span><div class="btn-row">';
      inner += '<button class="btn small' + (shOn ? ' primary' : '') + '" data-act="setcolshadow" data-v="1">An</button>';
      inner += '<button class="btn small' + (!shOn ? ' primary' : '') + '" data-act="setcolshadow" data-v="0">Aus</button>';
      inner += '</div></div>';
      inner += '<div class="set-row"><span>Ton (Stummschaltung)</span><button class="btn small' + (muted ? ' primary' : '') + '" data-act="togglemute">' + (muted ? 'Stumm (An)' : 'Ton aktiv') + '</button></div>';
      inner += '<div class="set-row"><span>Musik-Lautstärke (<b id="lbl-musvol">' + musPct + '%</b>)</span><input type="range" id="set-musvol" min="0" max="100" value="' + musPct + '"></div>';
      inner += '<div class="set-row"><span>Effekt-Lautstärke (<b id="lbl-sfxvol">' + sfxPct + '%</b>)</span><input type="range" id="set-sfxvol" min="0" max="100" value="' + sfxPct + '"></div>';
      inner += '<div class="set-row"><span>Animationsgeschwindigkeit</span><div class="btn-row">';
      [['normal', 'Normal'], ['fast', 'Schnell'], ['off', 'Aus']].forEach(function (x) {
        inner += '<button class="btn small' + (sp === x[0] ? ' primary' : '') + '" data-act="setspeed" data-v="' + x[0] + '">' + x[1] + '</button>';
      });
      inner += '</div></div>';
      inner += '<div class="set-row"><span>Kampf-Effekte</span><div class="btn-row">';
      [['full', 'Voll'], ['reduced', 'Reduziert'], ['off', 'Aus']].forEach(function (x) {
        inner += '<button class="btn small' + (fxm === x[0] ? ' primary' : '') + '" data-act="setfx" data-v="' + x[0] + '">' + x[1] + '</button>';
      });
      inner += '</div></div>';
      inner += '<div class="set-row"><span>Kampf-Tutorial</span><button class="btn small" data-act="tutrestart">Tutorial erneut starten</button></div>';
      if (fsSupported()) inner += '<div class="set-row"><span>Vollbild</span><button class="btn small" data-act="fullscreen">' + (fsActive() ? 'Vollbild verlassen' : 'Vollbild starten') + '</button></div>';
      inner += '<div class="set-row"><span>Spielstand & Mitnahmen</span><button class="btn small" data-act="wipe">Alles zurücksetzen</button></div>';
    } else if (o === 'credits') {
      inner += '<h2>Credits</h2><p><b>Aschenkrone · Kartenspiel</b> — Spielbare Vollversion (Designstand 1.1.2027).</p>';
      inner += '<p class="muted">Reines HTML/CSS/JS ohne externe Abhängigkeiten, offline spielbar über <code>index.html</code> und online über GitHub Pages. Illustrationen aus dem Aschenkrone-Fundus sowie eigens erstellte Kreatur-Artworks.</p>';
    }
    return '<div class="modal" data-act="closeovl"><div class="box wide" data-stop="1">' + inner + '<div class="btn-row" style="justify-content:center;margin-top:14px"><button class="btn primary" data-act="closeovl">Schließen</button></div></div></div>';
  }

  function fitPreview() {
    var side = document.querySelector('.shell.sc-combat .cb-side');
    if (!side) return;
    var preview = side.querySelector('.pv .card.lg');
    if (!preview) return;
    preview.style.zoom = '';
    if (window.innerWidth <= 900) return;
    var stand = side.querySelector('.standbox');
    var available = side.clientHeight - (stand ? stand.offsetHeight : 0) - 74;
    var natural = preview.offsetHeight;
    if (available > 0 && natural > available) {
      preview.style.zoom = (available / natural).toFixed(3);
    }
  }

  /* Karten an den tatsächlich freien Platz im Kampffenster anpassen */
  function fitCombat() {
    var combat = document.querySelector('.shell.sc-combat .combat');
    if (!combat) return;
    var main = combat.querySelector('.cb-main');
    var zones = Array.prototype.slice.call(combat.querySelectorAll('.rowzone'));
    if (!zones.length) return;
    var mobile = window.innerWidth <= 900;

    var rows = [], rowIndex = 0, combined = 0, handRow = 0;
    Array.prototype.forEach.call(main.children, function (ch) {
      if (ch.classList.contains('intent') && combined) {
        ch.style.gridRow = String(combined);
        return;
      }
      if (!mobile && ch.classList.contains('cb-acts') && handRow) {
        ch.style.gridRow = String(handRow);
        return;
      }
      rowIndex++;
      if (ch.id === 'hand') handRow = rowIndex;
      ch.style.gridRow = String(rowIndex);
      rows.push(ch.classList.contains('bf') ? 'minmax(0, 1fr)' : 'auto');
      if (ch.classList.contains('ehand')) combined = rowIndex;
    });
    main.style.gridTemplateRows = rows.join(' ');
    fitPreview();

    var fields = Array.prototype.slice.call(combat.querySelectorAll('.bf .field'));
    zones.forEach(function (zone) { zone.querySelector('.zone-cards').style.paddingLeft = ''; });
    fields.forEach(function (field) { field.classList.remove('eq-inline'); });

    function extraOf(root) {
      var extra = 0;
      root.querySelectorAll('.unit-stack.has-eq .eq-under').forEach(function (eq) {
        extra = Math.max(extra, 10 + (Number(eq.style.getPropertyValue('--ei')) || 0) * 5);
      });
      return extra;
    }

    var fd = fields.map(function (field) {
      var rack = field.querySelector('.eqrack');
      var label = field.querySelector('.zone-label');
      var gaps = parseFloat(getComputedStyle(field).rowGap) || 0;
      var base = field.clientHeight - gaps - 2 * (extraOf(field) + (mobile ? 5 : 10));
      var m = rack ? rack.querySelectorAll('.card.free-eq').length : 0;
      return {
        field: field, rack: rack, m: m,
        width: field.clientWidth - label.offsetWidth - 2,
        label: label.offsetWidth,
        full: base / 2 / 1.43,
        separate: rack ? (base - gaps - 4) / (2.78 * 1.43) : base / 2 / 1.43
      };
    });
    var zd = zones.map(function (zone) {
      var area = zone.querySelector('.zone-cards');
      var aligned = area.classList.contains('aligned');
      var n = aligned ? Number(area.style.getPropertyValue('--cols')) || 1 : area.querySelectorAll('.unit-stack').length;
      var gap = parseFloat(getComputedStyle(area).columnGap) || 0;
      var eqCount = area.querySelectorAll('.unit-stack.has-eq').length;
      var margin = mobile ? 7 : Math.min(26, Math.max(8, window.innerWidth * .013));
      return {
        zone: zone, area: area, n: n,
        fixed: n ? 10 + gap * (n - 1) + (aligned ? n * 4 : eqCount * margin) : 0
      };
    });

    var maxSize = Math.min(190, Math.max(130, window.innerHeight * .125));
    var hasRack = fd.some(function (f) { return f.rack; });

    function equipmentWidth(f, x) {
      if (!f.rack) return 0;
      var w = x * .78, gap = mobile ? 5 : 8;
      var full = f.m * w + Math.max(0, f.m - 1) * gap;
      var cap = Math.max(w, f.field.clientWidth * (mobile ? .30 : .28));
      return Math.min(full, cap) + 16;
    }
    function reserveFor(x) {
      return fd.reduce(function (r, f) { return Math.max(r, equipmentWidth(f, x)); }, 0);
    }
    function fits(mode, x) {
      var reserve = mode === 'shift' ? reserveFor(x) : 0;
      for (var i = 0; i < zd.length; i++) {
        var z = zd[i], f = fd[fields.indexOf(z.zone.parentElement)];
        if (!z.n) continue;
        var used = z.n * x + z.fixed;
        if (used > f.width - reserve) return false;
        if (mode === 'center' && f.rack && z.zone.dataset.row === 'back') {
          if ((f.width - used) / 2 < equipmentWidth(f, x)) return false;
        }
      }
      return true;
    }
    function solve(mode) {
      var hi = maxSize;
      fd.forEach(function (f) { hi = Math.min(hi, mode === 'separate' ? f.separate : f.full); });
      hi = Math.max(0, hi);
      if (fits(mode, hi)) return hi;
      var lo = 0;
      for (var i = 0; i < 18; i++) {
        var mid = (lo + hi) / 2;
        if (fits(mode, mid)) lo = mid; else hi = mid;
      }
      return lo;
    }

    var mode = 'separate', limit = solve('separate');
    if (hasRack) {
      ['center', 'shift'].forEach(function (candidate) {
        var size = solve(candidate);
        if (size > limit + .5) { mode = candidate; limit = size; }
      });
    }
    limit = Math.max(24, Math.floor(limit * 10) / 10);
    combat.style.setProperty('--fw', limit + 'px');
    combat.style.setProperty('--slot', Math.floor(limit + (mobile ? 1 : 4)) + 'px');

    if (mode !== 'separate') {
      fd.forEach(function (f) {
        if (!f.rack) return;
        f.field.classList.add('eq-inline');
        f.rack.style.left = (f.label + 4) + 'px';
      });
      if (mode === 'shift') {
        var reserve = Math.ceil(reserveFor(limit));
        zd.forEach(function (z) { z.area.style.paddingLeft = reserve + 'px'; });
      }
    }

    // Freie Ausrüstung: viele Karten leicht überlappen lassen statt die Karten zu verzerren
    fd.forEach(function (f) {
      if (!f.rack) return;
      var rack = f.rack, items = rack.querySelectorAll('.card.free-eq'), n = items.length;
      var gap = mobile ? 5 : 8;
      Array.prototype.forEach.call(items, function (it) { it.style.marginLeft = ''; it.style.flexShrink = '0'; });
      rack.style.width = '';
      if (n < 2) return;
      var w = limit * .78;
      var avail = mode === 'separate' ? f.field.clientWidth - 12 : equipmentWidth(f, limit) - 16;
      if (n * w + (n - 1) * gap > avail + .5) {
        var overlap = (avail - n * w) / (n - 1);
        Array.prototype.forEach.call(items, function (it, idx) {
          if (idx) it.style.marginLeft = (overlap - gap) + 'px';
        });
      }
    });

    var hand = combat.querySelector('#hand');
    if (hand) {
      var cards = hand.querySelectorAll('.card.sm'), n = cards.length;
      if (n) {
        Array.prototype.forEach.call(cards, function (it) { it.style.flexShrink = '0'; it.style.marginLeft = ''; });
        var hw = cards[0].getBoundingClientRect().width;
        var hg = parseFloat(getComputedStyle(hand).columnGap) || 0;
        var hcs = getComputedStyle(hand);
        var ha = hand.clientWidth - (parseFloat(hcs.paddingLeft) || 0) - (parseFloat(hcs.paddingRight) || 0) - 2;
        Array.prototype.forEach.call(cards, function (it, idx) {
          it.style.flexShrink = '0';
          it.style.marginLeft = '';
          if (idx && n * hw + (n - 1) * hg > ha) {
            it.style.marginLeft = ((ha - n * hw) / (n - 1) - hg) + 'px';
          }
        });
      }
    }
  }

  /* ---------- Startbildschirm-Glutpartikel ---------- */
  var emberRaf = null;
  function stopMenuEmbers() {
    if (emberRaf) { cancelAnimationFrame(emberRaf); emberRaf = null; }
  }
  function startMenuEmbers() {
    stopMenuEmbers();
    var cv = document.getElementById('menu-embers');
    if (!cv || !cv.getContext) return;
    if (App.meta && App.meta.prefs && (App.meta.prefs.fx === 'off' || App.meta.prefs.speed === 'off')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var ctx = cv.getContext('2d');
    var w = cv.width = cv.offsetWidth || window.innerWidth;
    var h = cv.height = cv.offsetHeight || window.innerHeight;
    var pts = [];
    var n = Math.min(36, Math.max(16, Math.round(w / 45)));
    for (var i = 0; i < n; i++) {
      pts.push({
        x: Math.random() * w, y: Math.random() * h,
        r: 1.1 + Math.random() * 2.2,
        vy: -0.25 - Math.random() * 0.55,
        vx: (Math.random() - 0.5) * 0.35,
        a: 0.25 + Math.random() * 0.55,
        ph: Math.random() * Math.PI * 2
      });
    }
    function tick() {
      if (!document.getElementById('menu-embers')) { emberRaf = null; return; }
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.ph += 0.025;
        p.x += p.vx + Math.sin(p.ph) * 0.18;
        p.y += p.vy;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        var alpha = p.a * (0.65 + 0.35 * Math.sin(p.ph * 1.4));
        ctx.fillStyle = 'rgba(235, 168, 86, ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      emberRaf = requestAnimationFrame(tick);
    }
    emberRaf = requestAnimationFrame(tick);
  }

  /* ---------- Automatisch weiter, wenn keine Aktion möglich ---------- */
  var autoAdvTimer = null;
  function clearAutoAdv() { if (autoAdvTimer) { clearTimeout(autoAdvTimer); autoAdvTimer = null; } }
  function hasPlayableCardOrEquip(c) {
    var st = c.state;
    if (st.p.hand.some(function (h) { return handPlayable(c, h).ok; })) return true;
    if (c.step !== 'atk' && st.p.board.length && (st.p.equips || []).some(function (eq) { return !eq.bearer && E.stat(eq).eqCost <= st.p.ash; })) return true;
    return false;
  }
  function hasPossibleAttacker(c) {
    var st = c.state;
    return st.p.board.some(function (u) { return E.canAttack(st, 'p', u); });
  }
  function doEndPlayerTurn(c) {
    var st = c.state;
    var s5 = FX() && FX().snapshot(st);
    clearSel(c); c.press = {}; c.step = 'main';
    E.endTurn(st, 'p');
    if (AUD()) AUD().play('phase');
    if (st.over) { render(); if (s5) FX().diffAndPlay(s5, st); return; }
    c.busy = true; render(); if (s5) FX().diffAndPlay(s5, st);
    setTimeout(runEnemyTurn, FX() ? FX().stepMs(220) : animMs());
  }
  function scheduleAutoAdvance() {
    clearAutoAdv();
    if (!App.meta || !App.meta.prefs || App.meta.prefs.autoAdvance === false) return;
    if (screenOf() !== 'combat' || !App.combat || App.ovl) return;
    if (TUT() && TUT().isActive()) return;
    var c = App.combat, st = c.state;
    if (c.phase !== 'p' || c.busy || c.react || st.over || c.sel || c.eqSel || c.tgtNeed) return;
    if (c.step === 'main') {
      if (hasPlayableCardOrEquip(c)) return;
      var canAtk = hasPossibleAttacker(c);
      var ms = (App.meta.prefs.speed === 'fast') ? 260 : 680;
      autoAdvTimer = setTimeout(function () {
        if (!App.combat || App.combat !== c || c.phase !== 'p' || c.busy || c.react || st.over || App.ovl) return;
        if (hasPlayableCardOrEquip(c)) return;
        if (canAtk && hasPossibleAttacker(c)) {
          c.step = 'atk'; st.phase = 'combat';
          if (AUD()) AUD().play('phase');
          if (FX()) FX().banner('Angriff', 'Angreifer wählen', 'atk');
          render();
        } else {
          doEndPlayerTurn(c);
        }
      }, ms);
    } else if (c.step === 'atk') {
      if (hasPossibleAttacker(c) || st.p.hand.some(function (h) { return handPlayable(c, h).ok; })) return;
      var ms2 = (App.meta.prefs.speed === 'fast') ? 240 : 620;
      autoAdvTimer = setTimeout(function () {
        if (!App.combat || App.combat !== c || c.phase !== 'p' || c.busy || c.react || st.over || App.ovl) return;
        if (hasPossibleAttacker(c)) return;
        c.step = 'main2'; st.phase = 'main2';
        if (hasPlayableCardOrEquip(c)) {
          if (AUD()) AUD().play('phase');
          render();
        } else {
          doEndPlayerTurn(c);
        }
      }, ms2);
    } else if (c.step === 'main2') {
      if (hasPlayableCardOrEquip(c)) return;
      var ms3 = (App.meta.prefs.speed === 'fast') ? 260 : 680;
      autoAdvTimer = setTimeout(function () {
        if (!App.combat || App.combat !== c || c.phase !== 'p' || c.busy || c.react || st.over || App.ovl) return;
        if (hasPlayableCardOrEquip(c)) return;
        doEndPlayerTurn(c);
      }, ms3);
    }
  }

  function render() {
    clearAutoAdv();
    if (PROF()) PROF().ensure(App.meta);
    Gm.meta = App.meta;
    if (App.run && !App.run._meta) App.run._meta = App.meta;
    if (PROF() && App.combat && App.combat.state && App.combat.state.p) { var pp = PROF().ensure(App.meta); if (App.combat.state.p.hp > pp.stats.maxHp) pp.stats.maxHp = App.combat.state.p.hp; }
    if (App.combat && !App.combat.step) App.combat.step = 'main'; // ältere Spielstände
    var sc = screenOf(), html = '<div class="shell sc-' + sc + '">' + topbar(sc) + '<div class="wrap">';
    if (sc === 'menu') html += sMenu();
    else if (sc === 'collection') html += sCollection();
    else if (sc === 'profile') html += sProfile();
    else if (sc === 'map') html += sMap();
    else if (sc === 'shop') html += sShop();
    else if (sc === 'deck') html += sDeckEditor();
    else if (sc === 'event') html += sEvent();
    else if (sc === 'combat') html += sCombat();
    else if (sc === 'reward') html += sReward();
    else if (sc === 'pathend') html += sEnd();
    html += '</div></div>' + levelUpHtml() + overlayHtml() + (sc === 'combat' && TUT() ? TUT().html() : '') + '<div class="kwtip" id="kwtip" hidden></div>';
    el('app').innerHTML = html;
    document.body.classList.toggle('is-combat', sc === 'combat');
    if (sc === 'menu') startMenuEmbers(); else stopMenuEmbers();
    if (sc === 'combat') fitCombat();
    if (sc === 'combat' && App.combat && FX()) {
      FX().drawArrows(App.combat, null);
    }
    if (sc === 'combat' && TUT() && TUT().isActive()) TUT().position();
    if (AUD()) {
      AUD().syncPrefs();
      var th = sc === 'menu' || sc === 'collection' ? 'menu' : (sc === 'combat' && App.combat ? locTheme(App.combat.state.loc) : (App.ui.region || 'unterorten'));
      AUD().setTheme(th);
    }
    if (sc === 'combat') scheduleAutoAdvance();
    flushToasts();
    save();
  }

  /* ---------- Kampf-Ablauf ---------- */
  function startCombat(fromMap) {
    var r = App.run, en = Gm.enemyFor(r), h = hero();
    var edeck = [], u = 1;
    Object.keys(en.deck).forEach(function (id) { for (var q = 0; q < en.deck[id]; q++) edeck.push({ uid: 'e' + (u++), id: id, lvl: 0 }); });
    var st = E.newCombat({
      seed: (r.seed * 131 + r.step * 29 + Date.now() % 997) | 0,
      playerName: r.name, playerHp: (D.START_HP || 25) + (r.startHpBonus || 0), playerWill: r.startWill, playerDeck: r.deck, pref: h.facs, talent: h.talent,
      enemyName: en.name, enemyHp: D.START_HP || 25, enemyDeck: edeck, aggr: en.aggr,
      locKey: en.loc, locIdx: Gm.pickLocIdx(r, en.loc), extraWin: en.extraWin || null, specialRule: en.specialRule || null
    });
    App.combat = { state: st, enc: en, phase: 'p', step: 'main', react: null, sel: null, eqSel: null, tgtNeed: null, press: {}, blocks: {}, blkSel: null, incoming: [], msg: '', pvUid: null, busy: false };
    E.startTurn(st, 'p');
    markSeen(r.deck.map(function (c) { return c.id; }));
    markSeen(st.p.hand.map(function (c) { return c.id; }));
    App.screen = 'combat';
    if (fromMap && TUT()) TUT().maybeStart();
    render();
  }

  function clearSel(c) { c.sel = null; c.eqSel = null; c.tgtNeed = null; c.playRow = null; }

  function cardRectInCombat(uid) {
    var root = document.querySelector('.combat');
    var cel = root && root.querySelector('[data-uid="' + uid + '"]');
    if (!root || !cel) return null;
    var r = cel.getBoundingClientRect(), rr = root.getBoundingClientRect();
    return { x: r.left - rr.left, y: r.top - rr.top, w: r.width, h: r.height, cx: r.left - rr.left + r.width / 2, cy: r.top - rr.top + r.height / 2 };
  }

  function zoneRow(ev) {
    var z = ev.target.closest && ev.target.closest('.field.p .rowzone');
    return z ? z.dataset.row : null;
  }
  function doMoveRow(c, uid, row) {
    if (c.phase !== 'p' || c.busy || c.react || c.step === 'atk') {
      c.msg = 'Reihenwechsel nur in der eigenen Hauptphase.'; render(); return;
    }
    var r = E.moveRow(c.state, 'p', uid, row);
    c.msg = r.ok ? '' : r.why;
    if (r.ok) { delete c.press[uid]; c.pvUid = uid; }
    render();
  }

  function tryPlay(c, uid, tgtUid, row) {
    var st = c.state;
    var inst = st.p.hand.filter(function (x) { return x.uid === uid; })[0];
    var fromRect = cardRectInCombat(uid);
    var snap = FX() ? FX().snapshot(st) : null;
    var playRow = row || ((c.sel === uid && c.playRow) ? c.playRow : 'front');
    var r = E.playCard(st, 'p', uid, tgtUid, playRow);
    var hp = inst ? handPlayable(c, inst) : { ok: false, why: 'Karte nicht auf der Hand.' };
    if (!hp.ok && !(r.need && tgtUid)) { c.msg = hp.why; clearSel(c); render(); return; }
    if (r.need && !tgtUid) {
      c.sel = uid; c.tgtNeed = r.need; c.playRow = playRow;
      c.msg = r.need === 'own' ? 'Eigenes Wesen als Ziel antippen.' : 'Gegnerisches Wesen als Ziel antippen.';
      render(); return;
    }
    if (!r.ok) { c.msg = r.why; render(); return; }
    if (PROF() && inst) PROF().onCardPlayed(App.meta, inst.id);
    var base = inst ? C[inst.id] : null;
    clearSel(c); c.msg = '';
    render();
    if (FX() && snap) {
      FX().diffAndPlay(snap, st, {
        fromRect: fromRect, playedUid: uid,
        spellElem: (base && base.type !== 'person' && base.type !== 'ausruestung') ? (base.elem || 'Kein') : null,
        tgtUid: tgtUid
      });
    }
  }

  function aiPlayOneStep(st, k) {
    var s = st[k];
    var playable = s.hand.filter(function (i) { return E.canPlay(st, k, i).ok; })
      .sort(function (a, b) { return E.costOf(st, k, b) - E.costOf(st, k, a); });
    for (var j = 0; j < playable.length; j++) {
      var pick = playable[j];
      var b = C[pick.id], tgt = null, opp = st[E.opp(k)];
      if (b.tgt === 'enemy') {
        var valid = opp.board.filter(function (u) { return !E.hasKw(u, 'bannfest', opp, st); });
        if (!valid.length) continue;
        valid.sort(function (a, d) { return E.stat(d, opp, st).atk - E.stat(a, opp, st).atk; });
        tgt = valid[0].uid;
      } else if (b.tgt === 'own') {
        if (!s.board.length) continue;
        var ow = s.board.slice().sort(function (a, d) { return E.stat(d, s, st).atk - E.stat(a, s, st).atk; });
        tgt = ow[0].uid;
      }
      var res = E.playCard(st, k, pick.uid, tgt, b.type === 'person' ? E.aiRowFor(st, k, pick) : null);
      if (res.ok) return { played: true, card: pick, base: b, tgt: tgt };
    }
    // Falls freie Ausrüstung da ist, anlegen
    var freeEq = (s.equips || []).filter(function (q) { return !q.bearer && E.stat(q).eqCost <= s.ash; });
    if (freeEq.length && s.board.length) {
      var best = s.board.slice().sort(function (a, d) { return E.stat(d, s, st).atk - E.stat(a, s, st).atk; })[0];
      if (E.equipTo(st, k, freeEq[0].uid, best.uid).ok) return { played: true, card: freeEq[0], base: C[freeEq[0].id], tgt: best.uid };
    }
    return { played: false };
  }

  function runEnemyTurn() {
    var c = App.combat, st = c.state;
    if (!c || st.over) return;
    c.phase = 'e'; c.busy = true; c.enemySkip = false; c.react = null; clearSel(c); c.press = {}; c.incoming = [];
    var delay = function (base) { return c.enemySkip ? 0 : (FX() ? FX().stepMs(base) : animMs()); };

    // Reaktionsfenster: nur anhalten, wenn ein schneller Zauber spielbar ist
    function reaction(label, next) {
      if (!App.combat || App.combat !== c || st.over) { c.busy = false; render(); return; }
      if (!playerHasFast(c)) { next(); return; }
      c.busy = false; clearSel(c);
      c.react = { label: label, next: function () { c.busy = true; next(); } };
      c.msg = '';
      render();
    }

    var step0 = FX() ? FX().snapshot(st) : null;
    E.startTurn(st, 'e');
    if (!st.over) E.aiArrangeRows(st, 'e');
    c.msg = st.e.name + ' beginnt den Zug …';
    render();
    if (FX()) { FX().banner('Gegnerzug', st.e.name, 'enemy'); FX().diffAndPlay(step0, st); }
    if (st.over) { c.busy = false; render(); return; }

    var maxPlays = 8;
    function nextPlay() {
      if (!App.combat || App.combat !== c || st.over) { c.busy = false; render(); return; }
      if (maxPlays-- <= 0) { doAttackStep(); return; }
      var snap = FX() ? FX().snapshot(st) : null;
      var acted = aiPlayOneStep(st, 'e');
      if (acted.played) {
        c.msg = st.e.name + ' spielt ' + acted.base.name + '.';
        render();
        if (FX() && snap) {
          FX().diffAndPlay(snap, st, {
            spellElem: (acted.base.type !== 'person' && acted.base.type !== 'ausruestung') ? (acted.base.elem || 'Kein') : null,
            tgtUid: acted.tgt
          });
        }
        if (st.over) { c.busy = false; render(); return; }
        var d = delay(800);
        var after = function () { reaction('Nach „' + acted.base.name + '“', nextPlay); };
        if (d <= 0) after();
        else c.enemyTimer = setTimeout(after, d);
      } else {
        doAttackStep();
      }
    }

    function doAttackStep() {
      if (!App.combat || App.combat !== c || st.over) { c.busy = false; render(); return; }
      var atks = E.aiChooseAttackers(st, 'e', st.aggr);
      if (!atks.length) { finishEnemyTurn(); return; }
      c.incoming = atks;
      st.phase = 'combat';
      c.msg = st.e.name + ' greift mit ' + atks.length + ' Wesen an!';
      render();
      if (FX()) FX().banner('Angriff!', atks.length + ' Angreifer', 'atk');
      var d2 = delay(760);
      var declared = function () {
        reaction('Nach der Angreifer-Erklärung', function () {
          if (st.p.board.some(function (u) { return !u.exhausted; }) && c.incoming.some(function (u) { return st.e.board.some(function (x) { return x.uid === u; }); })) {
            c.blocks = {}; c.blkSel = null; c.phase = 'block'; c.busy = false;
            c.msg = 'Gegner greift an!';
            render();
            if (FX()) FX().banner('Blocken!', c.incoming.length + ' Angreifer', 'block');
            return;
          }
          resolveEnemyAttack();
        });
      };
      if (d2 <= 0) declared(); else c.enemyTimer = setTimeout(declared, d2);
    }

    function resolveEnemyAttack() {
      if (!App.combat || App.combat !== c) return;
      c.phase = 'e'; c.busy = true;
      var snap = FX() ? FX().snapshot(st) : null;
      var atks = c.incoming.filter(function (u) { return st.e.board.some(function (x) { return x.uid === u; }); });
      var blocks = {};
      Object.keys(c.blocks || {}).forEach(function (a) { if (atks.indexOf(a) >= 0 && st.p.board.some(function (x) { return x.uid === c.blocks[a]; })) blocks[a] = c.blocks[a]; });
      if (atks.length) E.resolveAttack(st, 'e', atks, blocks);
      render();
      if (FX() && snap) FX().diffAndPlay(snap, st);
      var d3 = delay(640);
      if (d3 <= 0) finishEnemyTurn(); else c.enemyTimer = setTimeout(finishEnemyTurn, d3);
    }
    c.resolveEnemyAttack = resolveEnemyAttack;

    var d0 = delay(820);
    if (d0 <= 0) nextPlay(); else c.enemyTimer = setTimeout(nextPlay, d0);
  }

  function finishEnemyTurn() {
    var c = App.combat, st = c.state;
    if (!c || st.over) { if (c) { c.busy = false; render(); } return; }
    var snap = FX() ? FX().snapshot(st) : null;
    E.endTurn(st, 'e');
    if (st.over) { c.busy = false; render(); if (FX() && snap) FX().diffAndPlay(snap, st); return; }
    c.incoming = []; c.blocks = {}; c.blkSel = null; c.phase = 'p'; c.busy = false; c.msg = '';
    E.startTurn(st, 'p');
    render();
    if (FX()) { FX().diffAndPlay(snap, st); FX().banner('Euer Zug', 'Runde ' + st.turn, 'player'); }
  }

  function blockedBy(c, bUid) {
    var ks = Object.keys(c.blocks);
    for (var i = 0; i < ks.length; i++) if (c.blocks[ks[i]] === bUid) return ks[i];
    return null;
  }

  /* ---------- Events ---------- */
  document.addEventListener('click', function (ev) {
    // Klick während Gegnerzug beschleunigt sofort
    if (App.combat && App.combat.busy && ev.target.closest('.combat')) {
      App.combat.enemySkip = true;
      return;
    }
    var t = ev.target.closest('[data-act]');
    if (!t) {
      // Klick auf eigenes Feld mit ausgewählter Handkarte -> direkt ausspielen!
      if (App.combat && canPlayNow(App.combat) && App.combat.sel && !App.combat.tgtNeed && ev.target.closest('.field.p')) {
        tryPlay(App.combat, App.combat.sel, null, zoneRow(ev));
      }
      return;
    }
    if (t.hasAttribute('disabled')) return;
    if (t.dataset.stop) return;
    var act = t.dataset.act;

    clearAutoAdv();
    if (AUD() && act !== 'buy' && act !== 'sell' && act !== 'upgrade' && act !== 'nextphase' && act !== 'endturn') AUD().play('click');
    if (act === 'closeovl') { if (ev.target.closest('[data-stop]') && t.classList.contains('modal')) return; App.ovl = null; App.ui.inspectCard = null; render(); return; }
    if (act === 'ovl') {
      App.ui.railOpen = false;
      if (t.dataset.o === 'collection') { App.ui.prevScreen = screenOf(); App.screen = 'collection'; App.ovl = null; render(); return; }
      App.ovl = t.dataset.o; render(); return;
    }
    if (act === 'rtab') { App.ui.rulesTab = t.dataset.t; render(); return; }
    if (act === 'cfilter') { App.ui.col.fac = t.dataset.f; render(); return; }
    if (act === 'colreset') { App.ui.col = { fac: 'all', elem: 'all', type: 'all', cost: 'all', rar: 'all', found: 'all', q: '' }; render(); return; }
    if (act === 'proftab') { App.ui.profTab = t.dataset.t; App.ui.msg = ''; render(); return; }
    if (act === 'profname') {
      var pn = document.getElementById('prof-name'), nv = pn ? pn.value.trim().slice(0, 24) : '';
      if (nv && PROF()) { var pr0 = PROF().ensure(App.meta); if (pr0.name !== nv) { pr0.name = nv; PROF().log(App.meta, 'Name geändert zu „' + nv + '“.'); } if (App.run) App.run.name = nv; App.ui.nameInput = nv; }
      render(); return;
    }
    if (act === 'profportrait') { if (PROF() && D.HEROES[t.dataset.id]) PROF().ensure(App.meta).portrait = t.dataset.id; render(); return; }
    if (act === 'settitle') { if (PROF()) PROF().setTitle(App.meta, t.dataset.id); render(); return; }
    if (act === 'lvlshow') { lvlOpen = true; render(); return; }
    if (act === 'perkpick') {
      if (PROF()) { var pc = PROF().choosePerk(App.meta, t.dataset.id); if (pc.ok) profToast('<b>' + esc(pc.perk.name) + '</b><span>' + esc(pc.perk.text) + '</span>', 'xp'); }
      if (PROF() && !PROF().ensure(App.meta).pending.length) lvlOpen = false;
      render(); return;
    }
    if (act === 'slotsave') { var sa = readSlots(); sa[+t.dataset.i] = currentPayload(); writeSlots(sa); App.ui.msg = 'Spielstand in Platz ' + (+t.dataset.i + 1) + ' gespeichert.'; render(); return; }
    if (act === 'slotload') {
      var sl = readSlots()[+t.dataset.i];
      if (sl) {
        App.meta = Object.assign(Gm.newMeta(), sl.meta || {});
        App.meta.prefs = Object.assign(defaultPrefs(), App.meta.prefs || {});
        App.run = sl.run ? Gm.restore(sl.run, App.meta) : null;
        App.combat = null;
        if (sl.combat && sl.combat.state && App.run && D.ENEMIES[sl.combat.encId]) App.combat = { state: sl.combat.state, enc: D.ENEMIES[sl.combat.encId], phase: sl.combat.phase || 'p', sel: null, eqSel: null, tgtNeed: null, press: {}, blocks: {}, blkSel: null, incoming: sl.combat.incoming || [], msg: 'Kampf aus Spielstand fortgesetzt.', pvUid: null, busy: false };
        if (PROF()) PROF().ensure(App.meta);
        Gm.meta = App.meta; ensureSeen();
        App.screen = App.combat ? 'combat' : (App.run ? 'map' : 'menu');
        App.ui.msg = '';
      }
      render(); return;
    }
    if (act === 'slotdel') { var sd = readSlots(); sd[+t.dataset.i] = null; writeSlots(sd); App.ui.msg = 'Platz ' + (+t.dataset.i + 1) + ' gelöscht.'; render(); return; }
    if (act === 'colback') { App.screen = (App.ui.prevScreen && App.ui.prevScreen !== 'collection') ? App.ui.prevScreen : (App.run ? 'map' : 'menu'); render(); return; }
    if (act === 'colinspect') { var ccid = t.dataset.cid; if (ccid && C[ccid]) { App.ui.inspectUid = null; App.ui.inspectCard = { uid: 'col_' + ccid, id: ccid, lvl: 0 }; App.ovl = 'inspect'; render(); } return; }
    if (act === 'dereset') { App.ui.deckFilter = 'all'; App.ui.de = { fac: 'all', type: 'all', cost: 'all', elem: 'all', kw: 'all' }; render(); return; }
    if (act === 'newgame') { var org = document.getElementById('menu-origins'); if (org && org.scrollIntoView) org.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (act === 'fullscreen') { toggleFullscreen(); return; }
    if (act === 'railtoggle') { App.ui.railOpen = !App.ui.railOpen; render(); return; }
    if (act === 'ablage') { App.ui.ablageSide = t.dataset.side; App.ovl = 'ablage'; render(); return; }
    if (act === 'locpanel') { if (App.combat) { App.combat.locOpen = !App.combat.locOpen; App.combat.ruleOpen = false; render(); } return; }
    if (act === 'locclose') { if (App.combat) { App.combat.locOpen = false; render(); } return; }
    if (act === 'rulepanel') { if (App.combat) { App.combat.ruleOpen = !App.combat.ruleOpen; App.combat.locOpen = false; render(); } return; }
    if (act === 'ruleclose') { if (App.combat) { App.combat.ruleOpen = false; render(); } return; }
    if (act === 'setspeed') { App.meta.prefs.speed = t.dataset.v; render(); return; }
    if (act === 'setfx') { App.meta.prefs.fx = t.dataset.v; render(); return; }
    if (act === 'setautoadv') { App.meta.prefs.autoAdvance = t.dataset.v === '1'; render(); return; }
    if (act === 'setcolshadow') { App.meta.prefs.colShadow = t.dataset.v === '1'; render(); return; }
    if (act === 'togglemute') { App.meta.prefs.muted = !App.meta.prefs.muted; if (AUD()) AUD().syncPrefs(); render(); return; }
    if (act === 'tutnext') { if (TUT()) { TUT().next(); render(); } return; }
    if (act === 'tutprev') { if (TUT()) { TUT().prev(); render(); } return; }
    if (act === 'tutskip') { if (TUT()) { TUT().finish(); render(); } return; }
    if (act === 'tutrestart') {
      if (TUT()) TUT().restart();
      App.ovl = null;
      render(); return;
    }
    if (act === 'wipe') { localStorage.removeItem(Gm.META_KEY); App.meta = Gm.newMeta(); App.meta.prefs = Object.assign(defaultPrefs(), App.meta.prefs || {}); ensureSeen(); App.run = null; App.combat = null; App.ovl = null; App.screen = 'menu'; render(); return; }

    if (act === 'nav') {
      App.ui.railOpen = false; App.ui.msg = ''; App.ui.sel = null;
      if (t.dataset.to === 'collection') { if (screenOf() !== 'collection') App.ui.prevScreen = screenOf(); App.screen = 'collection'; }
      else if (t.dataset.to === 'map') { App.screen = 'map'; App.ui.pin = nextMark(); }
      else if (t.dataset.to === 'shop') { App.screen = 'shop'; if (App.run && App.run.shops) { var sh = App.run.shops[App.ui.shopId || 'maera'] || []; markSeen(sh.map(function (w) { return w.id; })); } }
      else if (t.dataset.to === 'deck') { App.screen = 'deck'; }
      else if (t.dataset.to === 'menu') { App.screen = 'menu'; }
      else if (t.dataset.to === 'profile') { if (screenOf() !== 'profile') App.ui.prevScreen = screenOf(); App.screen = 'profile'; App.ui.profTab = App.ui.profTab || 'bogen'; }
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
      markSeen(App.run.deck.map(function (c) { return c.id; }));
      if (PROF()) { var tStart = PROF().onRunStart(App.meta, App.run); (tStart || []).forEach(function (t) { profToast('<small>Erfolg freigeschaltet</small><b>' + esc(t.name) + '</b><span>' + esc(t.desc) + '</span>', 'title'); }); }
      App.ui.region = 'unterorten'; App.ui.pin = 'ev1'; App.screen = 'map';
      render(); return;
    }
    if (act === 'region') { App.ui.region = t.dataset.id; render(); return; }
    if (act === 'pin') { App.ui.pin = t.dataset.id; render(); return; }
    if (act === 'goshop') {
      if (Gm.shopLocked(App.run, t.dataset.shop || 'maera')) return;
      App.ui.shopId = t.dataset.shop || 'maera'; App.ui.sel = null; App.ui.msg = ''; App.screen = 'shop'; render(); return; }
    if (act === 'goevent') { App.ui.eventId = t.dataset.ev; App.screen = 'event'; render(); return; }
    if (act === 'gofight') { startCombat(true); return; }

    // Händler
    if (act === 'selware') { App.ui.sel = { kind: 'ware', idx: +t.dataset.i }; App.ui.msg = ''; render(); return; }
    if (act === 'seldeck') { App.ui.sel = { kind: 'deck', uid: t.dataset.uid }; App.ui.msg = ''; render(); return; }
    if (act === 'buy') { var rb = Gm.buy(App.run, App.ui.shopId || 'maera', +t.dataset.i); App.ui.msg = rb.ok ? 'Gekauft!' : rb.why; if (rb.ok) { App.ui.sel = null; markSeen(App.run.deck.map(function (c) { return c.id; })); if (AUD()) AUD().play('buy'); } render(); return; }
    if (act === 'sell') { var rs = Gm.sell(App.run, t.dataset.uid); App.ui.msg = rs.ok ? 'Verkauft (+' + rs.price + ' Gold).' : rs.why; if (rs.ok) { App.ui.sel = null; if (AUD()) AUD().play('buy'); } render(); return; }
    if (act === 'upgrade') { var ru = Gm.upgrade(App.run, t.dataset.uid, App.screen === 'shop' ? (App.ui.shopId || 'maera') : null); App.ui.msg = ru.ok ? 'Aufgewertet!' : ru.why; if (ru.ok && AUD()) AUD().play('buy'); render(); return; }

    // Deck-Editor
    if (act === 'dfilter') { App.ui.deckFilter = t.dataset.f; App.ui.de.type = t.dataset.f; render(); return; }
    if (act === 'desel') { App.ui.deckSel = t.dataset.uid; App.ui.msg = ''; render(); return; }
    if (act === 'deremove') { var rdr = Gm.removeCard(App.run, t.dataset.uid); App.ui.msg = rdr.ok ? 'Karte aus dem Deck entfernt.' : rdr.why; if (rdr.ok) App.ui.deckSel = null; render(); return; }

    // Ereignis, Belohnung, Pfadende
    if (act === 'evpick') { Gm.applyEvent(App.run, t.dataset.ev, t.dataset.id); if (PROF()) profAfter(PROF().onEvent(App.meta, App.run, t.dataset.ev, t.dataset.id), 'Ereignis'); render(); return; }
    if (act === 'pickrew') { Gm.pickReward(App.run, t.dataset.id || null); App.screen = App.run.result ? 'pathend' : 'map'; App.ui.pin = nextMark(); render(); return; }
    if (act === 'meta') {
      var opts = Gm.metaOptions(App.run), opt = opts[+t.dataset.i];
      if (opt) { Gm.applyMeta(App.meta, opt, App.run); App.run.metaDone = true; App.run.metaText = opt.text; if (PROF()) { var pe = PROF().onPathEnd(App.meta, App.run); profAfter({ ups: pe.ups, titles: pe.titles, xp: App.run.result === 'win' ? PROF().XP.pathWin : 0 }, 'Pfad abgeschlossen'); PROF().checkTitles(App.meta, {}).forEach(function (t) { profToast('<small>Erfolg freigeschaltet</small><b>' + esc(t.name) + '</b><span>' + esc(t.desc) + '</span>', 'title'); }); } render(); return; }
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
      if (PROF()) profAfter(PROF().onFight(App.meta, App.run, { won: won, enemy: c.enc, hp: st.p.hp }), won ? 'Sieg' : 'Niederlage');
      render(); return;
    }
    if (c.busy) return;
    if (act === 'reactgo' && c.react) { var nx = c.react.next; c.react = null; clearSel(c); c.msg = ''; nx(); return; }

    if (act === 'cancelsel') { clearSel(c); c.msg = ''; render(); return; }
    if (act === 'eqinspect') {
      var eqU = t.dataset.uid, bU = t.dataset.bearer;
      c.pvUid = eqU;
      // Auf schmalen Bildschirmen zuerst auffächern, beim zweiten Klick (oder auf Desktop) Großansicht öffnen
      if (window.innerWidth <= 720 && c.fanUid !== bU) {
        c.fanUid = bU; render(); return;
      }
      App.ui.inspectUid = eqU; App.ovl = 'inspect'; render(); return;
    }
    if (act === 'reequip') {
      App.ovl = null; c.eqSel = t.dataset.uid; c.sel = null; c.tgtNeed = null;
      c.msg = 'Eigenes Wesen zum Anlegen/Umrüsten antippen.'; render(); return;
    }

    if (act === 'hand' && canPlayNow(c)) {
      var uid = t.dataset.uid;
      c.pvUid = uid; c.eqSel = null;
      if (c.sel === uid) { tryPlay(c, uid, null); return; }
      c.sel = uid; c.tgtNeed = null;
      var inst = st.p.hand.filter(function (x) { return x.uid === uid; })[0];
      var chk = inst ? E.canPlay(st, 'p', inst) : { ok: false, why: '' };
      var base = inst ? C[inst.id] : null;
      if (chk.ok && base && base.tgt) {
        c.tgtNeed = base.tgt;
        c.msg = base.tgt === 'own' ? 'Eigenes Wesen als Ziel antippen.' : 'Gegnerisches Wesen als Ziel antippen.';
      } else {
        c.msg = chk.ok ? 'Nochmal antippen, aufs Feld tippen oder ziehen zum Ausspielen.' : chk.why;
      }
      render(); return;
    }
    if (act === 'playbtn' && canPlayNow(c) && c.sel) { tryPlay(c, c.sel, null); return; }

    if (act === 'freeeq') {
      var freeUid = t.dataset.uid;
      c.pvUid = freeUid;
      if (t.dataset.side === 'p' && c.phase === 'p') {
        c.sel = null; c.tgtNeed = null;
        c.eqSel = freeUid;
        c.msg = 'Eigenes Wesen zum Ausrüsten/Umrüsten antippen.';
      }
      App.ui.inspectUid = freeUid; App.ovl = 'inspect'; render(); return;
    }
    if (act === 'moverow') { doMoveRow(c, t.dataset.uid, null); return; }

    if (act === 'seleq' && c.phase === 'p') {
      var eqUid = t.dataset.uid;
      c.pvUid = eqUid; c.sel = null; c.tgtNeed = null;
      c.eqSel = c.eqSel === eqUid ? null : eqUid;
      c.msg = c.eqSel ? 'Eigenes Wesen zum Ausrüsten/Umrüsten antippen.' : '';
      render(); return;
    }

    if (act === 'unit') {
      var side = t.dataset.side, uUid = t.dataset.uid;
      c.pvUid = uUid;
      if (c.phase !== 'block' || c.tgtNeed) {
        if (c.eqSel && side === 'p') {
          var snapEq = FX() ? FX().snapshot(st) : null;
          var req = E.equipTo(st, 'p', c.eqSel, uUid);
          c.msg = req.ok ? '' : req.why; c.eqSel = null; render();
          if (req.ok && FX() && snapEq) FX().diffAndPlay(snapEq, st);
          return;
        }
        if (c.tgtNeed) {
          if ((c.tgtNeed === 'own' && side === 'p') || (c.tgtNeed === 'enemy' && side === 'e')) {
            tryPlay(c, c.sel, uUid); return;
          }
        }
        if (side === 'p') {
          var u = st.p.board.filter(function (x) { return x.uid === uUid; })[0];
          if (!u) return;
          if (c.phase !== 'p' || c.react) { render(); return; }
          if (c.step !== 'atk') {
            if (E.canAttack(st, 'p', u)) c.msg = 'Angreifer werden in der Angriffsphase gewählt: „Phase beenden › Angriff“.';
            render(); return;
          }
          if (!E.canAttack(st, 'p', u)) {
            c.msg = u.moved ? 'Reihe gewechselt: Dieses Wesen kann in diesem Zug nicht mehr angreifen.' : (E.rowOf(u) === 'back' && !E.isRanged(st, 'p', u)) ? 'Hinterreihe: Nur Wesen mit Fernsicht oder Fernkampf können von hier angreifen.' : u.fresh ? 'Frisch gespielt: kann erst nächste Runde angreifen (blocken schon).' : (u.exhausted ? 'Erschöpft.' : 'Kann nicht angreifen.');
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
          else if (E.rowOf(bp) === 'back') { c.blkSel = null; c.msg = 'Hinterreihe: Dieses Wesen kann nicht blocken.'; }
          else { c.blkSel = c.blkSel === uUid ? null : uUid; c.msg = c.blkSel ? 'Jetzt den Angreifer antippen.' : ''; }
          render(); return;
        } else if (side === 'e') {
          if (c.incoming.indexOf(uUid) < 0) { c.msg = 'Dieses Wesen greift nicht an.'; render(); return; }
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
      var snapA = FX() ? FX().snapshot(st) : null;
      if (c.step !== 'atk') return;
      c.press = {}; clearSel(c);
      E.resolveAttack(st, 'p', list, E.aiChooseBlocks(st, 'e', list));
      c.step = 'main2'; st.phase = 'main2';
      render();
      if (FX() && snapA) { FX().banner('Angriff!', list.length + ' Angreifer', 'atk'); FX().diffAndPlay(snapA, st); }
      return;
    }
    if (act === 'sold' && c.phase === 'p') { var s1 = FX() && FX().snapshot(st); var rsold = E.activateSold(st, 'p', t.dataset.uid); c.msg = rsold.ok ? '' : rsold.why; render(); if (rsold.ok && s1) FX().diffAndPlay(s1, st); return; }
    if (act === 'holdv' && c.phase === 'p') { var s2 = FX() && FX().snapshot(st); var rhv = E.holdVerfall(st, 'p', t.dataset.uid); c.msg = rhv.ok ? '' : rhv.why; render(); if (rhv.ok && s2) FX().diffAndPlay(s2, st); return; }
    if (act === 'deepensb' && c.phase === 'p') { var s3 = FX() && FX().snapshot(st); var rds = E.deepenSeelenbann(st, 'p', t.dataset.uid); c.msg = rds.ok ? '' : rds.why; render(); if (rds.ok && s3) FX().diffAndPlay(s3, st); return; }
    if (act === 'locact' && c.phase === 'p') { var s4 = FX() && FX().snapshot(st); var rla = E.triggerLoc(st, 'p', c.pvUid); c.msg = rla.ok ? '' : rla.why; if (rla.ok) c.locOpen = false; render(); if (rla.ok && FX()) { FX().locFlash(); if (s4) FX().diffAndPlay(s4, st); } return; }
    if (act === 'nextphase' && c.phase === 'p') {
      clearSel(c); c.msg = '';
      if (AUD()) AUD().play('phase');
      if (c.step === 'main') { c.step = 'atk'; st.phase = 'combat'; if (FX()) FX().banner('Angriff', 'Angreifer wählen', 'atk'); }
      else if (c.step === 'atk') { c.step = 'main2'; c.press = {}; st.phase = 'main2'; if (FX()) FX().banner('Hauptphase', 'Nach dem Kampf', 'player'); }
      render(); return;
    }
    if (act === 'endturn' && c.phase === 'p') {
      doEndPlayerTurn(c);
      return;
    }
    if (act === 'confirmblk' && c.phase === 'block') {
      clearSel(c);
      if (playerHasFast(c)) {
        c.phase = 'e'; c.busy = false;
        c.react = { label: 'Nach dem Blocken, vor dem Kampfschaden', next: function () { c.resolveEnemyAttack(); } };
        render();
        return;
      }
      c.resolveEnemyAttack();
      return;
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
          if (found) fitPreview();
        }
      }
    }
    // Karten-Pins werden nur per Klick/Tap gewählt, nicht per Hover.
  });


  // Doppelklick auf Handkarte -> sofort ausspielen
  document.addEventListener('dblclick', function (ev) {
    var c = App.combat; if (!c || !canPlayNow(c)) return;
    var hEl = ev.target.closest('[data-act="hand"]');
    if (hEl) { tryPlay(c, hEl.dataset.uid, null); }
  });

  // Live-Zielwahl-Pfeil beim Schweben über gültige Ziele
  document.addEventListener('mousemove', function (ev) {
    var c = App.combat; if (!c || c.busy || !FX()) return;
    if (!c.tgtNeed && !c.eqSel) return;
    var root = document.querySelector('.combat'); if (!root) return;
    var srcUid = c.tgtNeed ? c.sel : c.eqSel;
    var srcEl = root.querySelector('[data-uid="' + srcUid + '"]');
    if (!srcEl) return;
    var rr = root.getBoundingClientRect(), sr = srcEl.getBoundingClientRect();
    var from = { cx: sr.left - rr.left + sr.width / 2, cy: sr.top - rr.top + sr.height / 2 };
    var to = { cx: ev.clientX - rr.left, cy: ev.clientY - rr.top };
    FX().drawArrows(c, { from: from, to: to });
  });

  // Drag & Drop: Handkarte -> Feld/Ziel, Angreifer vorziehen, Blocker -> Angreifer, Ausrüstung -> Träger
  var dragInfo = null;
  document.addEventListener('dragstart', function (ev) {
    var c = App.combat; if (!c || c.busy) { ev.preventDefault(); return; }
    var elD = ev.target.closest('[data-drag]');
    if (!elD) return;
    dragInfo = { kind: elD.dataset.drag, uid: elD.dataset.uid };
    elD.classList.add('dragging');
    try { ev.dataTransfer.setData('text/plain', dragInfo.kind + ':' + dragInfo.uid); ev.dataTransfer.effectAllowed = 'move'; } catch (e) {}
  });
  document.addEventListener('dragend', function () {
    document.querySelectorAll('.dragging,.drop-hi').forEach(function (x) { x.classList.remove('dragging', 'drop-hi'); });
    dragInfo = null;
  });
  document.addEventListener('dragover', function (ev) {
    if (!dragInfo || !App.combat) return;
    var c = App.combat;
    var ok = false;
    if (dragInfo.kind === 'hand' && canPlayNow(c) && (ev.target.closest('.field.p') || ev.target.closest('[data-act="unit"]') || ev.target.closest('.mid'))) ok = true;
    if (dragInfo.kind === 'atk' && c.phase === 'p' && (ev.target.closest('.mid') || ev.target.closest('.field.e'))) ok = true;
    if (dragInfo.kind === 'atk' && c.phase === 'p' && zoneRow(ev) && E.canMoveRow(c.state, 'p', dragInfo.uid).ok) {
      var dragged = c.state.p.board.filter(function (x) { return x.uid === dragInfo.uid; })[0];
      if (dragged && E.rowOf(dragged) !== zoneRow(ev)) ok = true;
    }
    if (dragInfo.kind === 'blk' && c.phase === 'block' && ev.target.closest('.field.e [data-act="unit"]')) ok = true;
    if (dragInfo.kind === 'equip' && c.phase === 'p' && ev.target.closest('.field.p [data-act="unit"]')) ok = true;
    if (ok) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'move'; }
  });
  document.addEventListener('drop', function (ev) {
    if (!dragInfo || !App.combat) return;
    var c = App.combat, st = c.state, d = dragInfo;
    dragInfo = null;
    document.querySelectorAll('.dragging,.drop-hi').forEach(function (x) { x.classList.remove('dragging', 'drop-hi'); });
    if (d.kind === 'hand' && canPlayNow(c)) {
      ev.preventDefault();
      var tgtUnit = ev.target.closest('[data-act="unit"]');
      var dropRow = zoneRow(ev);
      // Ein Wesen ohne eigenes Angriffsziel: auf ein anderes Wesen abgelegt, gilt dessen Reihe.
      tryPlay(c, d.uid, tgtUnit ? tgtUnit.dataset.uid : null, dropRow);
      return;
    }
    if (d.kind === 'atk' && c.phase === 'p' && zoneRow(ev)) {
      ev.preventDefault();
      var moving = st.p.board.filter(function (x) { return x.uid === d.uid; })[0];
      if (moving && E.rowOf(moving) !== zoneRow(ev)) doMoveRow(c, d.uid, zoneRow(ev));
      return;
    }
    if (d.kind === 'atk' && c.phase === 'p' && (ev.target.closest('.mid') || ev.target.closest('.field.e'))) {
      ev.preventDefault();
      var u = st.p.board.filter(function (x) { return x.uid === d.uid; })[0];
      if (u && E.canAttack(st, 'p', u)) { c.press[d.uid] = true; c.msg = ''; render(); }
      return;
    }
    if (d.kind === 'blk' && c.phase === 'block') {
      var attEl = ev.target.closest('.field.e [data-act="unit"]');
      if (!attEl) return;
      ev.preventDefault();
      var aUid = attEl.dataset.uid;
      if (c.incoming.indexOf(aUid) < 0) { c.msg = 'Dieses Wesen greift nicht an.'; render(); return; }
      var att = st.e.board.filter(function (x) { return x.uid === aUid; })[0];
      var blk = st.p.board.filter(function (x) { return x.uid === d.uid; })[0];
      if (!blk || !att || !E.canBlock(st, 'p', blk, att)) { c.msg = 'Kann diesen Angreifer nicht blocken (Schleier / Schweben).'; render(); return; }
      var old = blockedBy(c, d.uid); if (old) delete c.blocks[old];
      c.blocks[aUid] = d.uid; c.blkSel = null; c.msg = ''; render();
      return;
    }
    if (d.kind === 'equip' && c.phase === 'p') {
      var bEl = ev.target.closest('.field.p [data-act="unit"]');
      if (!bEl) return;
      ev.preventDefault();
      var snapE = FX() ? FX().snapshot(st) : null;
      var req = E.equipTo(st, 'p', d.uid, bEl.dataset.uid);
      c.msg = req.ok ? '' : req.why; c.eqSel = null; render();
      if (req.ok && FX() && snapE) FX().diffAndPlay(snapE, st);
      return;
    }
  });
  window.addEventListener('resize', function () {
    fitCombat();
    if (App.combat && FX()) FX().drawArrows(App.combat, null);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      if (App.ovl) { App.ovl = null; render(); return; }
      if (App.combat) { clearSel(App.combat); App.combat.blkSel = null; App.combat.msg = ''; render(); }
    }
  });


  /* ---------- Schlüsselwort-Tooltip (Großansicht): Hover, Fokus & Tap ---------- */
  var kwTipFor = null, kwTipShownBy = null, kwTouchAt = 0;
  document.addEventListener('touchstart', function () { kwTouchAt = Date.now(); }, true);
  document.addEventListener('pointerdown', function (ev) { kwTouchAt = Date.now(); }, true);
  /* .cf der Karte liegt über dem Inhalt (pointer-events), daher Treffer über Position bestimmen */
  function kwPillAt(ev) {
    if (ev.target.closest && ev.target.closest('.kwpill, .kwinline, .spd[data-kw]')) return ev.target.closest('.kwpill, .kwinline, .spd[data-kw]');
    var cardEl = ev.target.closest && ev.target.closest('.card');
    if (!cardEl || ev.clientX == null) return null;
    var pills = cardEl.querySelectorAll('.kwpill, .kwinline, .spd[data-kw]');
    for (var i = 0; i < pills.length; i++) {
      var r = pills[i].getBoundingClientRect();
      if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) return pills[i];
    }
    return null;
  }
  function showKwTip(pill) {
    var tip = document.getElementById('kwtip'); if (!tip) return;
    var info = D.KEYWORDS[pill.dataset.kw];
    var name = info ? info.name : pill.textContent, desc = (info && info.desc) || pill.dataset.tip || '';
    tip.innerHTML = '<b>' + esc(name) + '</b><span>' + esc(desc) + '</span>';
    tip.hidden = false;
    var r = pill.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = Math.max(6, Math.min(window.innerWidth - tw - 6, r.left + r.width / 2 - tw / 2));
    var top = r.top - th - 8; if (top < 6) top = r.bottom + 8;
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
    kwTipFor = pill;
  }
  function hideKwTip() { var tip = document.getElementById('kwtip'); if (tip) tip.hidden = true; kwTipFor = null; }
  document.addEventListener('mouseover', function (ev) {
    var pill = kwPillAt(ev);
    if (pill) { if (pill !== kwTipFor) showKwTip(pill); }
    else if (kwTipFor && Date.now() - kwTouchAt > 1200 && !(ev.target.closest && ev.target.closest('.kwtip'))) hideKwTip();
  });
  document.addEventListener('click', function (ev) {
    var pill = kwPillAt(ev);
    // Eine ausgewählte Handkarte kann auch über die Beschriftung in die jeweilige Reihe gespielt werden.
    if (pill && pill.classList.contains('zone-label') && App.combat && App.combat.sel && !App.combat.tgtNeed &&
        pill.closest('.field.p') && canPlayNow(App.combat)) {
      hideKwTip();
      return;
    }
    if (pill) { ev.stopPropagation(); if (pill === kwTipFor && pill !== kwTipShownBy && Date.now() - kwTouchAt > 1200) hideKwTip(); else { showKwTip(pill); kwTipShownBy = pill; } return; }
    if (kwTipFor && kwTipFor !== kwTipShownBy) hideKwTip();
    kwTipShownBy = null;
    // Ortswirkungs-Panel schließen bei Klick außerhalb
    if (App.combat && App.combat.locOpen && !(ev.target.closest && (ev.target.closest('.locpanel') || ev.target.closest('.locmed')))) {
      App.combat.locOpen = false; render();
    }
  }, true);
  document.addEventListener('fullscreenchange', function () { render(); });
  document.addEventListener('webkitfullscreenchange', function () { render(); });
  window.addEventListener('scroll', function () { if (Date.now() - kwTouchAt > 1200) hideKwTip(); }, true);

  /* ---------- Rechtsklick & langes Drücken auf Karten -> Großansicht ---------- */
  function openInspectFromEl(cEl) {
    if (!cEl || cEl.dataset.unseen === '1') return false;
    var uid = cEl.dataset.uid;
    if (App.combat && uid && findCardByUid(App.combat.state, uid)) {
      App.ui.inspectUid = uid; App.ui.inspectCard = null; App.ovl = 'inspect'; render(); return true;
    }
    var cid = cEl.dataset.cid;
    if (cid && C[cid]) {
      App.ui.inspectUid = null;
      App.ui.inspectCard = { uid: 'pv_' + cid, id: cid, lvl: +(cEl.dataset.lvl || 0) };
      App.ovl = 'inspect'; render(); return true;
    }
    return false;
  }

  document.addEventListener('contextmenu', function (ev) {
    var cEl = ev.target && ev.target.closest ? ev.target.closest('.card') : null;
    if (!cEl) return; // Außerhalb von Karten bleibt das normale Browsermenü erhalten
    if (openInspectFromEl(cEl)) ev.preventDefault();
  });

  var lpTimer = null, lpStart = null, lpSuppressClick = false;
  document.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType !== 'touch') return;
    var cEl = ev.target && ev.target.closest ? ev.target.closest('.card') : null;
    if (!cEl || cEl.dataset.unseen === '1') return;
    lpStart = { x: ev.clientX, y: ev.clientY, el: cEl };
    clearTimeout(lpTimer);
    lpTimer = setTimeout(function () {
      if (lpStart && lpStart.el) {
        lpSuppressClick = true;
        openInspectFromEl(lpStart.el);
        setTimeout(function () { lpSuppressClick = false; }, 450);
      }
      lpStart = null;
    }, 480);
  }, { passive: true });
  document.addEventListener('pointermove', function (ev) {
    if (!lpStart) return;
    if (Math.hypot(ev.clientX - lpStart.x, ev.clientY - lpStart.y) > 10) { clearTimeout(lpTimer); lpStart = null; }
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(function (n) {
    document.addEventListener(n, function () { clearTimeout(lpTimer); lpStart = null; }, { passive: true });
  });
  document.addEventListener('click', function (ev) {
    if (lpSuppressClick) { ev.stopImmediatePropagation(); ev.preventDefault(); lpSuppressClick = false; }
  }, true);

  /* ---------- Filter-Selects, Sammlung-Suche & Lautstärkeregler ---------- */
  document.addEventListener('change', function (ev) {
    var t = ev.target; if (!t) return;
    if (t.dataset && t.dataset.colf) { App.ui.col[t.dataset.colf] = t.value; render(); return; }
    if (t.dataset && t.dataset.def) { App.ui.de[t.dataset.def] = t.value; render(); return; }
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!t) return;
    if (t.id === 'col-search') {
      App.ui.col.q = t.value;
      var pos = t.selectionStart;
      render();
      var inp2 = document.getElementById('col-search');
      if (inp2) { inp2.focus(); try { inp2.setSelectionRange(pos, pos); } catch (e) {} }
      return;
    }
    if (t.id === 'set-musvol') {
      var v = Math.max(0, Math.min(100, +t.value || 0));
      App.meta.prefs.musicVol = v / 100;
      var lm = document.getElementById('lbl-musvol'); if (lm) lm.textContent = v + '%';
      if (AUD()) AUD().syncPrefs();
      save(); return;
    }
    if (t.id === 'set-sfxvol') {
      var vs = Math.max(0, Math.min(100, +t.value || 0));
      App.meta.prefs.sfxVol = vs / 100;
      var ls = document.getElementById('lbl-sfxvol'); if (ls) ls.textContent = vs + '%';
      if (AUD()) { AUD().syncPrefs(); AUD().play('click'); }
      save(); return;
    }
  });
  window.addEventListener('resize', function () {
    if (screenOf() === 'combat' && TUT() && TUT().isActive()) TUT().position();
  });

  App.render = render;
  App.startCombat = startCombat;
  G.AKAPP = App;
  load();
  render();
})(window);
