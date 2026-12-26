/* Lauf-Logik (Pfad, Händler, Belohnung, Meta). Kein DOM. */
(function (G) {
  'use strict';
  var D = G.AKDATA, C = D.CARDS, E = G.AKENGINE;
  var Gm = {};
  Gm.META_KEY = 'ak-kartentest-v1';

  Gm.newMeta = function () { return { cards: [], gold: 0, will: 0, paths: 0, wins: 0 }; };
  function R(run) { return run.rand(); }
  function mk(run, id, lvl) { return { uid: 'c' + (run.uidn++), id: id, lvl: lvl || 0 }; }
  Gm.mkCard = mk;

  Gm.newRun = function (heroId, name, meta, seed) {
    var h = D.HEROES[heroId];
    var run = { heroId: heroId, name: name || 'Namenlos', seed: seed, rs: seed, uidn: 1, gold: D.START_GOLD + (meta.gold || 0), will: h.will + (meta.will || 0), deck: [], step: 0, ruf: { krone: 0, rat: 0 }, boss: 'harn', shop: [], reward: null, result: null, fights: [], takeaway: null, eventPick: null };
    run.rand = E.rng(seed);
    Object.keys(h.deck).forEach(function (id) { for (var i = 0; i < h.deck[id]; i++) run.deck.push(mk(run, id)); });
    (meta.cards || []).forEach(function (id) { run.deck.push(mk(run, id)); });
    run.shop = Gm.makeShop(run);
    return run;
  };
  Gm.restore = function (run) { run.rand = E.rng((run.rs || 1) + run.uidn * 7919); return run; };

  function weighted(run, ids, wfn) {
    var tot = 0; ids.forEach(function (id) { tot += wfn(id); });
    var x = R(run) * tot, i; for (i = 0; i < ids.length; i++) { x -= wfn(ids[i]); if (x <= 0) return ids[i]; }
    return ids[ids.length - 1];
  }
  function poolIds() { return Object.keys(C).filter(function (id) { return C[id].pool; }); }
  Gm.draftOffer = function (run, n, weights) {
    var pool = poolIds(), out = [], guard = 0;
    while (out.length < n && guard++ < 200) {
      var id = weighted(run, pool, function (i) { return (weights[C[i].rar] || 0.1) * (D.HEROES[run.heroId].facs.indexOf(C[i].fac) >= 0 || C[i].fac === 'n' ? 1.4 : 1); });
      if (out.indexOf(id) < 0) out.push(id);
    }
    return out;
  };
  Gm.makeShop = function (run) { return Gm.draftOffer(run, 5, { 1: 5, 2: 3, 3: 1.2 }).map(function (id) { return { id: id, sold: false }; }); };
  Gm.price = function (id) { return D.PRICE[C[id].rar]; };
  Gm.sellPrice = function (inst) { return Math.max(1, Math.floor(D.PRICE[C[inst.id].rar] / 2)) + (inst.lvl ? 2 : 0); };
  Gm.upCost = function (inst) { return D.UPCOST[C[inst.id].rar]; };
  Gm.buy = function (run, idx) {
    var w = run.shop[idx]; if (!w || w.sold) return { ok: false, why: 'Nicht mehr da.' };
    var p = Gm.price(w.id); if (run.gold < p) return { ok: false, why: 'Zu wenig Gold.' };
    run.gold -= p; w.sold = true; run.deck.push(mk(run, w.id)); return { ok: true, price: p };
  };
  Gm.sell = function (run, uid) {
    if (run.deck.length <= 15) return { ok: false, why: 'Mindestens 15 Karten müsst ihr behalten.' };
    var i = run.deck.findIndex(function (c) { return c.uid === uid; }); if (i < 0) return { ok: false, why: 'Unbekannte Karte.' };
    var p = Gm.sellPrice(run.deck[i]); run.gold += p; run.deck.splice(i, 1); return { ok: true, price: p };
  };
  Gm.upgrade = function (run, uid) {
    var c = run.deck.filter(function (x) { return x.uid === uid; })[0]; if (!c) return { ok: false, why: 'Unbekannte Karte.' };
    if (c.lvl) return { ok: false, why: 'Schon aufgewertet.' };
    var p = Gm.upCost(c); if (run.gold < p) return { ok: false, why: 'Zu wenig Gold.' };
    run.gold -= p; c.lvl = 1; return { ok: true, price: p };
  };

  Gm.currentStep = function (run) { return D.STEPS[run.step] || null; };
  Gm.enemyFor = function (run) {
    var s = Gm.currentStep(run); if (!s) return null;
    return D.ENEMIES[s.id === 'boss' ? run.boss : s.enemy];
  };
  Gm.applyEvent = function (run, choice) {
    var ch = D.EVENT.choices.filter(function (c) { return c.id === choice; })[0];
    if (!ch) return null;
    run.eventPick = choice; run.boss = ch.boss;
    if (choice === 'harn') { run.ruf.krone++; run.ruf.rat--; run.deck.push(mk(run, 'koenigsring')); }
    if (choice === 'tamsin') { run.ruf.rat++; run.ruf.krone--; run.deck.push(mk(run, 'tamsin')); }
    if (choice === 'allein') { run.gold += 12; }
    run.step = 1; return ch;
  };
  Gm.winFight = function (run) {
    var en = Gm.enemyFor(run), s = Gm.currentStep(run);
    run.gold += en.gold; run.fights.push(en.id);
    var last = s.id === 'boss';
    if (last) { run.result = 'win'; run.reward = Gm.draftOffer(run, 3, { 1: 0, 2: 4, 3: 3 }); }
    else { run.reward = Gm.draftOffer(run, 3, s.id === 'fight1' ? { 1: 6, 2: 3, 3: 0.4 } : { 1: 3, 2: 4, 3: 1.5 }); }
    run.step++;
    return { gold: en.gold, last: last };
  };
  Gm.pickReward = function (run, id) { if (id) run.deck.push(mk(run, id)); run.reward = null; };
  Gm.loseFight = function (run) { run.result = 'lose'; run.reward = null; };

  Gm.metaOptions = function (run) {
    var opts = [];
    if (run.result === 'win') {
      var c = Gm.draftOffer(run, 2, { 1: 4, 2: 3, 3: 0.5 });
      opts.push({ kind: 'card', id: c[0], text: 'Eine Karte mitnehmen: ' + C[c[0]].name });
      opts.push({ kind: 'gold', n: 6, text: '+6 Startgold bei jedem neuen Pfad' });
      opts.push({ kind: 'will', n: 2, text: '+2 Wille bei jedem neuen Pfad' });
    } else {
      opts.push({ kind: 'gold', n: 2, text: 'Trostpreis: +2 Startgold bei jedem neuen Pfad' });
    }
    return opts;
  };
  Gm.applyMeta = function (meta, opt, run) {
    meta.paths++; if (run.result === 'win') meta.wins++;
    if (opt.kind === 'card') { meta.cards = (meta.cards || []).concat([opt.id]).slice(-3); }
    if (opt.kind === 'gold') meta.gold = Math.min(20, (meta.gold || 0) + opt.n);
    if (opt.kind === 'will') meta.will = Math.min(8, (meta.will || 0) + opt.n);
  };

  /* Für Tests: kompletter Lauf mit Bot */
  Gm.simRun = function (heroId, seed, log) {
    var meta = Gm.newMeta(), run = Gm.newRun(heroId, 'Bot', meta, seed), res = { fights: [], result: null };
    // Händler: Karten der stehenden Fraktionen kaufen, sonst neutrale; danach aufwerten
    var guard = 0;
    while (guard++ < 30) {
      var stand = E.standing(run.deck, D.HEROES[heroId].facs), bought = false, best = -1, bi = -1;
      run.shop.forEach(function (w, i) { if (w.sold) return; var b = C[w.id]; if (run.gold < Gm.price(w.id)) return; var sc = b.rar * 2 + (stand.indexOf(b.fac) >= 0 ? 3 : (b.fac === 'n' ? 1 : -3)) + (b.type === 'person' ? 1 : 0); if (sc > best && sc > 2) { best = sc; bi = i; } });
      if (bi >= 0) { Gm.buy(run, bi); bought = true; }
      if (!bought) break;
    }
    // Aufwerten: beste Person mit hoher Seltenheit
    var cand = run.deck.filter(function (c) { return !c.lvl && C[c.id].type === 'person'; }).sort(function (a, b) { return C[b.id].rar - C[a.id].rar || (C[b.id].atk + C[b.id].def) - (C[a.id].atk + C[a.id].def); });
    for (var q = 0; q < cand.length; q++) { if (run.gold >= Gm.upCost(cand[q]) && C[cand[q].id].rar >= 2) { Gm.upgrade(run, cand[q].uid); } }
    // Ereignis
    Gm.applyEvent(run, log && log.event || ['harn', 'tamsin', 'allein'][Math.floor(R(run) * 3)]);
    while (run.step < 4 && !run.result) {
      var en = Gm.enemyFor(run), h = D.HEROES[heroId];
      var sim = E.simulate({ seed: Math.floor(R(run) * 1e9) + 1, playerName: 'Bot', playerWill: run.will, playerDeck: run.deck, pref: h.facs, enemyName: en.name, enemyWill: en.will, enemyDeck: deckOf(en), aggr: en.aggr, talent: h.id === 'ascheadel' ? 'erbe' : 'wegkunde' });
      res.fights.push({ en: en.id, over: sim.over, turns: sim.turns, pWill: sim.pWill });
      if (sim.over !== 'win') { Gm.loseFight(run); res.result = 'lose'; break; }
      Gm.winFight(run);
      // Belohnung: beste Karte nach Passung
      var st2 = E.standing(run.deck, h.facs), pick = null, bs = -99;
      (run.reward || []).forEach(function (id) { var b = C[id]; var sc = b.rar * 2 + (st2.indexOf(b.fac) >= 0 ? 3 : (b.fac === 'n' ? 0.5 : -4)) + (b.type === 'person' ? 1 : 0); if (sc > bs) { bs = sc; pick = id; } });
      if (bs < 1) pick = null;
      if (run.result !== 'win') { Gm.pickReward(run, pick); } 
    }
    if (run.result === 'win') res.result = 'win';
    res.gold = run.gold; res.deck = run.deck.length;
    return res;
  };
  function deckOf(en) { var out = [], n = 0; Object.keys(en.deck).forEach(function (id) { for (var i = 0; i < en.deck[id]; i++) out.push({ uid: 'x' + (n++), id: id, lvl: 0 }); }); return out; }
  Gm.enemyDeck = deckOf;

  G.AKGAME = Gm;
  if (typeof module !== 'undefined') module.exports = Gm;
})(typeof window !== 'undefined' ? window : globalThis);
