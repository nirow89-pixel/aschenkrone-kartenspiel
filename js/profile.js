/* Heldenprofil (RPG): Stufe & EP, Vorteile, Ruf bei Fraktionen, Titel & Erfolge, Chronik, Statistik, Spielstände. Kein DOM. */
(function (G) {
  'use strict';
  var D = G.AKDATA, C = D.CARDS;
  var P = {};
  P.MAX_LEVEL = 10;
  P.REP_MIN = -3; P.REP_MAX = 3;
  P.FACS = ['krone', 'rat', 'nebel', 'gasse', 'tempel', 'nekro', 'soeldner', 'fahrende', 'gilde', 'kult'];

  /* EP-Quellen */
  P.XP = { fight: 20, elite: 35, boss: 60, loss: 5, event: 10, pathWin: 30 };
  /* EP, die für den Aufstieg von Stufe n auf n+1 nötig sind */
  P.XP_NEXT = [0, 40, 60, 80, 100, 120, 140, 160, 180, 200];

  P.PERKS = {
    zaeh:       { id: 'zaeh',       name: 'Zäh',              text: 'Beginnt jeden Kampf mit +1 Leben (über 25 möglich).', max: 3 },
    wegzehrung: { id: 'wegzehrung', name: 'Wegzehrung',       text: '+3 Startgold bei jedem neuen Pfad.', max: 3 },
    feilschen:  { id: 'feilschen',  name: 'Feilschen',        text: 'Karten beim Händler kosten 1 Gold weniger.', max: 3 },
    vorsorge:   { id: 'vorsorge',   name: 'Vorsorge',         text: 'Eine zusätzliche Startkarte (Reisender) im Startdeck.', max: 2 },
    schmied:    { id: 'schmied',    name: 'Schmiedekunde',    text: 'Aufwerten beim Schmied kostet 3 Gold weniger.', max: 2 },
    weiter:     { id: 'weiter',     name: 'Weiter Rucksack',  text: 'Ein zusätzlicher Decksteckplatz: Das Deck darf bis auf 19 statt 20 Karten schrumpfen.', max: 1 }
  };

  P.TITLES = {
    wanderer:      { id: 'wanderer',      name: 'Wanderer',              desc: 'Den ersten Pfad begonnen.', kind: 'kosmetisch' },
    kryptenbrecher:{ id: 'kryptenbrecher', name: 'Kryptenbrecher',        desc: 'Morhild Aschgebein bezwungen.', kind: 'bonus', bonus: '+2 Startgold je Pfad' },
    elitejaeger:   { id: 'elitejaeger',   name: 'Elitejäger',            desc: 'Ersten Elitekampf gewonnen.', kind: 'kosmetisch' },
    veteran:       { id: 'veteran',       name: 'Veteran der Unterlande', desc: '10 Kämpfe gewonnen.', kind: 'kosmetisch' },
    sammler:       { id: 'sammler',       name: 'Sammler',               desc: '40 verschiedene Karten entdeckt.', kind: 'kosmetisch' },
    ungebrochen:   { id: 'ungebrochen',   name: 'Ungebrochen',           desc: 'Einen Kampf mit mindestens 25 Leben gewonnen.', kind: 'kosmetisch' },
    bundestreu:    { id: 'bundestreu',    name: 'Bundestreu',            desc: 'Ruf +3 bei einer Fraktion erreicht.', kind: 'kosmetisch' }
  };

  P.TALENTS = {
    kriegsherr: { name: 'Kriegsherr', nodes: [['Schildwall', 1], ['Vorhut', 2], ['Feldherrnruf', 3]] },
    okkultist:  { name: 'Okkultist',  nodes: [['Grabflüstern', 1], ['Seelenband', 2], ['Aschenpakt', 3]] },
    haendler:   { name: 'Händler',    nodes: [['Feilscher', 1], ['Karawanenweg', 2], ['Goldwaage', 3]] }
  };

  function now() { return Date.now(); }

  P.ensure = function (meta) {
    if (!meta) return null;
    var p = meta.profile;
    if (!p || typeof p !== 'object') p = meta.profile = {};
    if (typeof p.xp !== 'number') p.xp = 0;
    if (typeof p.level !== 'number') p.level = 1;
    if (!Array.isArray(p.pending)) p.pending = [];
    if (!p.perks || typeof p.perks !== 'object') p.perks = {};
    if (!p.rep || typeof p.rep !== 'object') p.rep = {};
    P.FACS.forEach(function (f) { if (typeof p.rep[f] !== 'number') p.rep[f] = 0; });
    if (!Array.isArray(p.titles)) p.titles = [];
    if (p.activeTitle === undefined) p.activeTitle = null;
    if (!Array.isArray(p.chronicle)) p.chronicle = [];
    if (!p.stats || typeof p.stats !== 'object') p.stats = {};
    var s = p.stats;
    ['won', 'lost', 'eliteWon', 'bossWon', 'paths', 'pathsWon', 'events'].forEach(function (k) { if (typeof s[k] !== 'number') s[k] = 0; });
    if (typeof s.maxHp !== 'number') s.maxHp = 0;
    if (typeof s.playMs !== 'number') s.playMs = 0;
    if (!s.played || typeof s.played !== 'object') s.played = {};
    if (!p.gear || typeof p.gear !== 'object') p.gear = { amulett: 'demo_amulett', ring: null, mantel: null };
    if (!p.name) p.name = '';
    if (!p.portrait) p.portrait = '';
    return p;
  };

  P.perkCount = function (meta, id) { var p = P.ensure(meta); return (p && p.perks[id]) || 0; };

  P.xpForNext = function (level) { return level >= P.MAX_LEVEL ? 0 : P.XP_NEXT[level]; };

  function offer(meta, level) {
    var p = P.ensure(meta);
    var avail = Object.keys(P.PERKS).filter(function (id) { return (p.perks[id] || 0) < P.PERKS[id].max; });
    // deterministisch gemischt aus Stufe und bisherigem Verlauf
    var seed = (level * 7919 + p.xp * 31 + p.chronicle.length) >>> 0;
    avail.sort(function (a, b) {
      seed = (seed * 1103515245 + 12345) >>> 0; var ra = seed;
      seed = (seed * 1103515245 + 12345) >>> 0; return ra - seed;
    });
    return avail.slice(0, 3);
  }

  P.log = function (meta, text) {
    var p = P.ensure(meta); if (!p) return;
    p.chronicle.push({ t: now(), text: text });
    if (p.chronicle.length > 40) p.chronicle = p.chronicle.slice(-40);
  };

  /* EP gutschreiben; liefert Liste neuer Stufen (mit Angeboten) */
  P.addXp = function (meta, n, why) {
    var p = P.ensure(meta), ups = [];
    if (!p || !(n > 0)) return ups;
    p.xp += n;
    while (p.level < P.MAX_LEVEL && p.xp >= P.XP_NEXT[p.level]) {
      p.xp -= P.XP_NEXT[p.level];
      p.level++;
      var off = offer(meta, p.level);
      p.pending.push({ level: p.level, offer: off });
      ups.push(p.level);
      P.log(meta, 'Stufe ' + p.level + ' erreicht.');
    }
    if (p.level >= P.MAX_LEVEL) p.xp = 0;
    return ups;
  };

  P.choosePerk = function (meta, perkId) {
    var p = P.ensure(meta);
    if (!p.pending.length) return { ok: false, why: 'Kein Stufenaufstieg offen.' };
    var cur = p.pending[0];
    if (cur.offer.indexOf(perkId) < 0) return { ok: false, why: 'Dieser Vorteil steht nicht zur Wahl.' };
    p.perks[perkId] = (p.perks[perkId] || 0) + 1;
    p.pending.shift();
    P.log(meta, 'Vorteil gewählt: ' + P.PERKS[perkId].name + ' (Stufe ' + cur.level + ').');
    return { ok: true, perk: P.PERKS[perkId] };
  };

  P.addRep = function (meta, fac, d) {
    var p = P.ensure(meta);
    if (!p || P.FACS.indexOf(fac) < 0 || !d) return 0;
    var before = p.rep[fac];
    p.rep[fac] = Math.max(P.REP_MIN, Math.min(P.REP_MAX, before + d));
    return p.rep[fac] - before;
  };

  /* Ereigniswahl -> Ruf */
  P.EVENT_REP = {
    wolf_am_pfad: { krone: { krone: 1 }, rat: { rat: 1 }, allein: { gasse: 1, krone: -1 } },
    wegkreuz: { schmiede: { soeldner: 1 }, tempel: { tempel: 1 }, pakt: { nekro: 1, tempel: -1 } }
  };

  P.onEvent = function (meta, run, eventId, choiceId) {
    var p = P.ensure(meta), ups = P.addXp(meta, P.XP.event, 'event');
    p.stats.events++;
    var ev = D.EVENTS[eventId], ch = ev && ev.choices.filter(function (c) { return c.id === choiceId; })[0];
    P.log(meta, 'Ereignis „' + (ev ? ev.title : eventId) + '“: ' + (ch ? ch.label : choiceId) + ' (+' + P.XP.event + ' EP).');
    var m = (P.EVENT_REP[eventId] || {})[choiceId] || {};
    Object.keys(m).forEach(function (f) { P.addRep(meta, f, m[f]); });
    return { xp: P.XP.event, ups: ups, rep: m };
  };

  function enemyKind(en) {
    if (!en) return 'fight';
    if (en.boss) return 'boss';
    if (en.elite || (en.specialRule && /^elite/.test(en.specialRule.id || ''))) return 'elite';
    return 'fight';
  }
  P.enemyKind = enemyKind;

  /* Kampfergebnis: info = { won, enemy, hp } */
  P.onFight = function (meta, run, info) {
    var p = P.ensure(meta), en = info.enemy || {}, kind = enemyKind(en);
    var xp = info.won ? P.XP[kind] : P.XP.loss;
    var ups = P.addXp(meta, xp, 'fight');
    if (info.won) {
      p.stats.won++;
      if (kind === 'elite') p.stats.eliteWon++;
      if (kind === 'boss') p.stats.bossWon++;
    } else p.stats.lost++;
    if (typeof info.hp === 'number' && info.hp > p.stats.maxHp) p.stats.maxHp = info.hp;
    if (en.fac && en.fac !== 'n') P.addRep(meta, en.fac, info.won ? -1 : 0);
    P.log(meta, (info.won ? 'Sieg gegen ' : 'Niederlage gegen ') + (en.name || 'Gegner') + (kind === 'boss' ? ' (Boss)' : kind === 'elite' ? ' (Elite)' : '') + ' (+' + xp + ' EP).');
    var titles = P.checkTitles(meta, { won: info.won, kind: kind, enemyId: en.id, hp: info.hp });
    return { xp: xp, ups: ups, titles: titles, kind: kind };
  };

  P.onPathEnd = function (meta, run) {
    var p = P.ensure(meta);
    p.stats.paths++;
    var ups = [];
    if (run && run.result === 'win') { p.stats.pathsWon++; ups = P.addXp(meta, P.XP.pathWin, 'path'); P.log(meta, 'Pfad abgeschlossen (+' + P.XP.pathWin + ' EP).'); }
    else P.log(meta, 'Pfad gescheitert.');
    return { ups: ups, titles: P.checkTitles(meta, {}) };
  };

  P.onRunStart = function (meta, run) {
    var p = P.ensure(meta);
    if (!p.name && run) p.name = run.name;
    if (!p.portrait && run) p.portrait = run.heroId;
    P.log(meta, 'Neuer Pfad als ' + (D.HEROES[run.heroId] ? D.HEROES[run.heroId].name : run.heroId) + ' begonnen.');
    return P.checkTitles(meta, { started: true });
  };

  P.onCardPlayed = function (meta, id) {
    var p = P.ensure(meta); if (!p || !C[id]) return;
    p.stats.played[id] = (p.stats.played[id] || 0) + 1;
  };

  P.checkTitles = function (meta, ctx) {
    var p = P.ensure(meta), got = [];
    ctx = ctx || {};
    function give(id) { if (p.titles.indexOf(id) < 0) { p.titles.push(id); got.push(P.TITLES[id]); P.log(meta, 'Titel erhalten: ' + P.TITLES[id].name + '.'); } }
    if (ctx.started) give('wanderer');
    if (ctx.won && ctx.enemyId === 'morhild') give('kryptenbrecher');
    if (p.stats.eliteWon >= 1) give('elitejaeger');
    if (p.stats.won >= 10) give('veteran');
    if (Array.isArray(meta.seen) && meta.seen.length >= 40) give('sammler');
    if (ctx.won && typeof ctx.hp === 'number' && ctx.hp >= 25) give('ungebrochen');
    if (P.FACS.some(function (f) { return p.rep[f] >= 3; })) give('bundestreu');
    if (!p.activeTitle && p.titles.length) p.activeTitle = p.titles[0];
    return got;
  };

  P.setTitle = function (meta, id) {
    var p = P.ensure(meta);
    if (id && p.titles.indexOf(id) < 0) return false;
    p.activeTitle = id || null; return true;
  };

  /* ---------- Wirkung der Vorteile & Titel auf den Lauf ---------- */
  P.startHpBonus = function (meta) { return P.perkCount(meta, 'zaeh'); };
  P.startGoldBonus = function (meta) {
    var p = P.ensure(meta);
    return P.perkCount(meta, 'wegzehrung') * 3 + (p.activeTitle === 'kryptenbrecher' ? 2 : 0);
  };
  P.startCards = function (meta) { var n = P.perkCount(meta, 'vorsorge'), out = []; for (var i = 0; i < n; i++) out.push('reisender'); return out; };
  P.minDeck = function (meta) { return 20 - Math.min(1, P.perkCount(meta, 'weiter')); };

  /* Händler-Ruf: bester Ruf unter den Fraktionen des Händlers */
  P.shopRep = function (meta, shopId) {
    var p = P.ensure(meta), sh = D.SHOPS[shopId];
    if (!sh) return 0;
    var best = 0, worst = 0;
    (sh.facs || []).forEach(function (f) { if (f === 'n') return; best = Math.max(best, p.rep[f] || 0); worst = Math.min(worst, p.rep[f] || 0); });
    return best >= 2 ? best : (worst <= -2 && best < 2 ? worst : 0);
  };
  /* Preisfaktor: Ruf ≥ +2 → −10 %, Ruf ≥ +3 → −20 %; Ruf ≤ −2 → +10 % */
  P.priceFactor = function (meta, shopId) {
    var r = P.shopRep(meta, shopId);
    if (r >= 3) return 0.8;
    if (r >= 2) return 0.9;
    if (r <= -2) return 1.1;
    return 1;
  };
  P.adjustPrice = function (meta, shopId, base, kind) {
    if (!meta || !shopId) return base;
    var v = base * P.priceFactor(meta, shopId) - (kind === 'buy' ? P.perkCount(meta, 'feilschen') : 0) - (kind === 'up' ? P.perkCount(meta, 'schmied') * 3 : 0);
    return Math.max(1, Math.round(v));
  };
  P.repLabel = function (v) {
    return v >= 3 ? 'Verbündet' : v >= 2 ? 'Freundlich' : v >= 1 ? 'Wohlgesonnen' : v <= -3 ? 'Verhasst' : v <= -2 ? 'Feindlich' : v <= -1 ? 'Misstrauisch' : 'Neutral';
  };

  P.mostPlayed = function (meta) {
    var p = P.ensure(meta), best = null;
    Object.keys(p.stats.played).forEach(function (id) { if (C[id] && (!best || p.stats.played[id] > p.stats.played[best])) best = id; });
    return best;
  };
  P.favFaction = function (meta, run) {
    var cnt = {};
    if (run && run.deck) run.deck.forEach(function (c) { var f = C[c.id] && C[c.id].fac; if (f && f !== 'n') cnt[f] = (cnt[f] || 0) + 1; });
    var best = null;
    Object.keys(cnt).forEach(function (f) { if (!best || cnt[f] > cnt[best]) best = f; });
    return best;
  };

  G.AKPROFILE = P;
})(typeof window !== 'undefined' ? window : global);
