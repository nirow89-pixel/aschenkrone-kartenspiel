/* Lauf-Logik (Pfad, 2 Händler, 2 Ereignisse, Deckbau, Belohnung, Meta). Kein DOM. */
(function (G) {
  'use strict';
  var D = G.AKDATA, C = D.CARDS, E = G.AKENGINE;
  var Gm = {};
  Gm.META_KEY = 'ak-kartenspiel-v2';

  Gm.newMeta = function () { return { cards: [], gold: 0, hp: 0, paths: 0, wins: 0, prefs: { speed: 'normal', tooltips: true } }; };
  function R(run) { return run.rand(); }
  function PR() { return G.AKPROFILE || null; }
  /* Aktives Meta für Profil-Boni (Preise, Deckmindestgröße); von der Oberfläche gesetzt. */
  Gm.meta = null;
  function profMeta(run) { return (run && run._meta) || Gm.meta || null; }
  function mk(run, id, lvl) { return { uid: 'c' + (run.uidn++), id: id, lvl: lvl || 0 }; }
  Gm.mkCard = mk;

  Gm.newRun = function (heroId, name, meta, seed, difficulty) {
    var h = D.HEROES[heroId] || D.HEROES.nebelwanderer;
    var run = {
      heroId: h.id, name: name || 'Namenlos', seed: seed || 1, rs: seed || 1, uidn: 1,
      gold: D.START_GOLD + (meta.gold || 0),
      hp: D.START_HP || 25,
      startWill: h.startWill || 3,
      deck: [], region: 'unterorten', unlockedRegions: ['unterorten'],
      regionSteps: { unterorten: 0, duesterwald: 0, kreuzung: 0, aschenstadt: 0 },
      step: 0, shops: {}, reward: null, result: null, flags: {},
      difficulty: difficulty || (meta && meta.prefs && meta.prefs.difficulty) || 'normal',
      fights: [], eventsDone: {}, lastLoc: {}, metaDone: false, metaText: ''
    };
    run.rand = E.rng(run.seed);
    run._meta = meta;
    var P = PR();
    if (P && meta) {
      run.gold += P.startGoldBonus(meta);
      run.startHpBonus = P.startHpBonus(meta);
    }
    Object.keys(h.deck).forEach(function (id) { for (var i = 0; i < h.deck[id]; i++) run.deck.push(mk(run, id)); });
    (meta.cards || []).forEach(function (id) { if (C[id]) run.deck.push(mk(run, id)); });
    if (P && meta) P.startCards(meta).forEach(function (id) { if (C[id]) run.deck.push(mk(run, id)); });
    Object.keys(D.SHOPS).forEach(function (sid) { run.shops[sid] = Gm.makeShop(run, sid); });
    return run;
  };
  Gm.restore = function (run, meta) {
    run.rand = E.rng((run.rs || 1) + (run.uidn || 1) * 7919);
    if (meta) run._meta = meta;
    if (!run.region) run.region = 'unterorten';
    if (!run.unlockedRegions) run.unlockedRegions = ['unterorten'];
    if (!run.regionSteps) run.regionSteps = { unterorten: run.step || 0, duesterwald: 0, kreuzung: 0, aschenstadt: 0 };
    if (!run.flags) run.flags = {};
    Object.keys(D.SHOPS).forEach(function (sid) { if (!run.shops[sid]) run.shops[sid] = Gm.makeShop(run, sid); });
    return run;
  };
  Gm.minDeck = function (run) { var P = PR(), m = profMeta(run); return (P && m) ? P.minDeck(m) : 20; };
  Gm.regionUnlocked = function (run, regId) {
    if (regId === 'unterorten') return true;
    return !!(run && run.unlockedRegions && run.unlockedRegions.indexOf(regId) >= 0);
  };
  Gm.regionStep = function (run, regId) {
    var rid = regId || (run && run.region) || 'unterorten';
    if (!run) return 0;
    if (rid === (run.region || 'unterorten')) return run.step || 0;
    return (run.regionSteps && run.regionSteps[rid]) || 0;
  };
  Gm.setRegion = function (run, regId) {
    if (!D.REGIONS[regId] || !Gm.regionUnlocked(run, regId)) return false;
    if (!run.regionSteps) run.regionSteps = { unterorten: run.step || 0, duesterwald: 0, kreuzung: 0, aschenstadt: 0 };
    run.regionSteps[run.region || 'unterorten'] = run.step || 0;
    run.region = regId;
    run.step = run.regionSteps[regId] || 0;
    return true;
  };

  function weighted(run, ids, wfn) {
    var tot = 0; ids.forEach(function (id) { tot += wfn(id); });
    var x = R(run) * tot, i;
    for (i = 0; i < ids.length; i++) { x -= wfn(ids[i]); if (x <= 0) return ids[i]; }
    return ids[ids.length - 1];
  }
  function poolIds() { return Object.keys(C).filter(function (id) { return C[id].pool; }); }

  Gm.draftOffer = function (run, n, weights, shopCfg) {
    var pool = poolIds(), out = [], guard = 0;
    var hFacs = (D.HEROES[run.heroId] || D.HEROES.nebelwanderer).facs;
    while (out.length < n && guard++ < 300) {
      var id = weighted(run, pool, function (i) {
        var b = C[i], w = weights[b.rar] || 0.1;
        if (hFacs.indexOf(b.fac) >= 0 || b.fac === 'n') w *= 1.5;
        if (shopCfg && shopCfg.facs && shopCfg.facs.indexOf(b.fac) >= 0) w *= 1.8;
        if (shopCfg && shopCfg.equipBias && b.type === 'ausruestung') w *= 2.4;
        if (b.rar === 4 && run.deck.some(function (c) { return c.id === i; })) w = 0.01;
        return w;
      });
      if (out.indexOf(id) < 0) out.push(id);
    }
    return out;
  };

  Gm.makeShop = function (run, shopId) {
    var cfg = D.SHOPS[shopId] || D.SHOPS.maera;
    var items = Gm.draftOffer(run, 6, { 1: 5, 2: 3.5, 3: 1.5, 4: 0.4 }, cfg).map(function (id) { return { id: id, sold: false }; });
    var P = PR(), m = profMeta(run);
    if (P && m && P.shopRep(m, shopId) >= 3) {
      var spec = Gm.draftOffer(run, 1, { 1: 0, 2: 0, 3: 4, 4: 3 }, cfg)[0];
      if (spec) items.push({ id: spec, sold: false, special: true });
    }
    return items;
  };
  var HOSTILE_ELITES = {
    krone: 'dorian_elite', soeldner: 'dorian_elite', rat: 'dorian_elite', tempel: 'dorian_elite',
    nebel: 'glashexe_elite', fahrende: 'glashexe_elite', nekro: 'glashexe_elite',
    gasse: 'kael_elite', gilde: 'kael_elite', kult: 'kult_berum'
  };
  Gm.hostileEliteFor = function (run) {
    var P = PR(), m = profMeta(run);
    if (!P || !m) return null;
    var prof = P.ensure(m);
    for (var i = 0; i < P.FACS.length; i++) {
      var f = P.FACS[i];
      if ((prof.rep[f] || 0) <= -2 && HOSTILE_ELITES[f] && D.ENEMIES[HOSTILE_ELITES[f]]) {
        return { fac: f, enemyId: HOSTILE_ELITES[f], enemy: D.ENEMIES[HOSTILE_ELITES[f]] };
      }
    }
    return null;
  };

  Gm.price = function (id) { return D.PRICE[C[id].rar] || 9; };
  /* Kaufpreis inkl. Ruf beim Händler und Vorteil „Feilschen“ */
  Gm.buyPrice = function (run, shopId, id) {
    var P = PR(), base = Gm.price(id);
    return (P && profMeta(run)) ? P.adjustPrice(profMeta(run), shopId, base, 'buy') : base;
  };
  Gm.sellPrice = function (inst) { return Math.max(1, Math.floor(Gm.price(inst.id) / 2)) + (inst.lvl ? 2 : 0); };
  Gm.shopLocked = function (run, shopId) {
    var s = D.SHOPS[shopId];
    if (!s) return true;
    if (s.region && !Gm.regionUnlocked(run, s.region)) return true;
    var stp = s.region ? Gm.regionStep(run, s.region) : run.step;
    return s.unlockStep != null && stp < s.unlockStep;
  };
  Gm.upgradeCount = function (run) {
    if (!run) return 0;
    if (run.upgrades != null) return run.upgrades;
    return run.deck.filter(function (c) { return !!c.lvl; }).length; // ältere Spielstände
  };
  Gm.upCost = function (inst, run, shopId) {
    var base = (D.UPCOST[C[inst.id].rar] || 28) + Gm.upgradeCount(run) * D.UPSTEP;
    var P = PR();
    return (P && profMeta(run)) ? P.adjustPrice(profMeta(run), shopId || 'branna', base, 'up') : base;
  };

  Gm.buy = function (run, shopId, idx) {
    var arr = run.shops[shopId];
    var w = arr && arr[idx]; if (!w || w.sold) return { ok: false, why: 'Nicht mehr da.' };
    if (C[w.id].rar === 4 && run.deck.some(function (c) { return c.id === w.id; })) return { ok: false, why: 'Legendäre Karten sind auf 1 Kopie begrenzt.' };
    var p = Gm.buyPrice(run, shopId, w.id); if (run.gold < p) return { ok: false, why: 'Zu wenig Gold.' };
    run.gold -= p; w.sold = true; run.deck.push(mk(run, w.id)); return { ok: true, price: p };
  };

  Gm.sell = function (run, uid) {
    if (run.deck.length <= Gm.minDeck(run)) return { ok: false, why: 'Mindestens ' + Gm.minDeck(run) + ' Karten müssen im Stapel bleiben.' };
    var i = run.deck.findIndex(function (c) { return c.uid === uid; }); if (i < 0) return { ok: false, why: 'Unbekannte Karte.' };
    var p = Gm.sellPrice(run.deck[i]); run.gold += p; run.deck.splice(i, 1); return { ok: true, price: p };
  };

  Gm.removeCard = function (run, uid) {
    if (run.deck.length <= Gm.minDeck(run)) return { ok: false, why: 'Mindestens ' + Gm.minDeck(run) + ' Karten müssen im Stapel bleiben.' };
    var i = run.deck.findIndex(function (c) { return c.uid === uid; }); if (i < 0) return { ok: false, why: 'Unbekannte Karte.' };
    run.deck.splice(i, 1); return { ok: true };
  };

  Gm.upgrade = function (run, uid, shopId) {
    var s = D.SHOPS[shopId];
    if (!s || !s.smith) return { ok: false, why: 'Aufwerten ist nur bei einem Schmied möglich (Brannas Schmiede).' };
    if (Gm.shopLocked(run, shopId)) return { ok: false, why: 'Diese Schmiede ist noch gesperrt.' };
    var c = run.deck.filter(function (x) { return x.uid === uid; })[0]; if (!c) return { ok: false, why: 'Unbekannte Karte.' };
    if (c.lvl) return { ok: false, why: 'Schon aufgewertet.' };
    var p = Gm.upCost(c, run, shopId); if (run.gold < p) return { ok: false, why: 'Zu wenig Gold.' };
    var count = Gm.upgradeCount(run);
    run.gold -= p; c.lvl = 1; run.upgrades = count + 1; return { ok: true, price: p };
  };

  Gm.regionStepsList = function (run) {
    var reg = D.REGIONS[(run && run.region) || 'unterorten'] || D.REGIONS.unterorten;
    return reg.steps || D.STEPS;
  };
  Gm.currentStep = function (run) { return Gm.regionStepsList(run)[run.step] || null; };
  Gm.enemyFor = function (run) {
    var s = Gm.currentStep(run); if (!s || !s.enemy) return null;
    return D.ENEMIES[s.enemy];
  };

  Gm.pickLocIdx = function (run, locKey) {
    var list = D.LOCATIONS[locKey] || D.LOCATIONS.unterorten;
    var prev = run.lastLoc && run.lastLoc[locKey];
    var idx = Math.floor(R(run) * list.length);
    if (list.length > 1 && idx === prev) idx = (idx + 1) % list.length;
    if (!run.lastLoc) run.lastLoc = {};
    run.lastLoc[locKey] = idx;
    return idx;
  };

  Gm.applyEvent = function (run, eventId, choiceId) {
    var ev = D.EVENTS[eventId]; if (!ev) return null;
    var ch = ev.choices.filter(function (c) { return c.id === choiceId; })[0];
    if (!ch) return null;
    run.eventsDone[eventId] = choiceId;
    if (eventId === 'wolf_am_pfad') {
      if (choiceId === 'krone') { run.deck.push(mk(run, 'streitkolben')); run.gold += 5; }
      if (choiceId === 'rat') { run.deck.push(mk(run, 'brot_dach')); run.deck.push(mk(run, 'waldhueter')); }
      if (choiceId === 'allein') { run.gold += 14; }
    } else if (eventId === 'wegkreuz') {
      if (choiceId === 'schmiede') { run.deck.push(mk(run, 'glutring')); run.gold += 6; }
      if (choiceId === 'tempel') { run.deck.push(mk(run, 'geweihtes_licht')); run.deck.push(mk(run, 'brot_dach')); run.gold += 6; }
      if (choiceId === 'pakt') { run.deck.push(mk(run, 'hauch_verfalls')); run.gold += 12; }
    } else if (eventId === 'hildes_baum') {
      if (choiceId === 'fahrende') { run.deck.push(mk(run, 'windlaeufer')); run.deck.push(mk(run, 'rueckenwind')); run.gold += 8; run.flags.fahrendeGunst = true; }
      if (choiceId === 'nebel') { run.deck.push(mk(run, 'nebel_wind')); run.gold += 6; run.flags.waldPakt = true; }
      if (choiceId === 'gold') { run.gold += 16; }
    } else if (eventId === 'vergessene_kapelle') {
      if (choiceId === 'morwen_quest') { run.deck.push(mk(run, 'held_morwen')); run.flags.kultSpur = true; }
      if (choiceId === 'kult_schwur') { run.deck.push(mk(run, 'blutdiener_kult')); run.deck.push(mk(run, 'blutschwur')); run.gold += 10; run.flags.kultZeichen = true; }
    } else if (eventId === 'wilder_wal_ev') {
      if (choiceId === 'gilde_deal') { run.deck.push(mk(run, 'handelsvertrag')); run.deck.push(mk(run, 'kontorwaechter')); run.gold += 10; run.flags.gildeSiegel = true; }
      if (choiceId === 'schmuggler_deal') { run.deck.push(mk(run, 'schmuggler_vertrag')); run.gold += 14; }
    } else if (eventId === 'schmuggelkahn') {
      if (choiceId === 'kael_quest') { run.deck.push(mk(run, 'held_kael')); run.gold += 8; }
      if (choiceId === 'fenwick_quest') { run.deck.push(mk(run, 'held_fenwick')); run.gold += 8; run.flags.kultSpur = true; }
    } else if (eventId === 'ratskammer_ev') {
      if (choiceId === 'wache_bund') { run.deck.push(mk(run, 'zoll_sold')); run.deck.push(mk(run, 'aschenkrone_eq')); run.gold += 12 + (run.flags && run.flags.gildeSiegel ? 6 : 0); }
      if (choiceId === 'glocke_bund') { run.deck.push(mk(run, 'glocken_rueckhalt')); run.deck.push(mk(run, 'silberbrust')); run.gold += 12 + (run.flags && run.flags.kultSpur ? 6 : 0); }
    } else if (eventId === 'katakomben_ev') {
      if (choiceId === 'varus_quest') { run.deck.push(mk(run, 'held_varus')); }
      if (choiceId === 'blut_relikt') { run.deck.push(mk(run, 'blut_verderbnis')); run.deck.push(mk(run, 'blutkutte')); run.gold += 15; }
    }
    if (!run.flags) run.flags = {};
    if (eventId === 'wolf_am_pfad') run.flags.wolfChoice = choiceId;
    var cur = Gm.currentStep(run);
    if (cur && cur.kind === 'event' && cur.eventId === eventId) run.step++;
    return ch;
  };

  Gm.winFight = function (run) {
    var en = Gm.enemyFor(run), s = Gm.currentStep(run);
    run.gold += en.gold; run.fights.push(en.id);
    var last = s.kind === 'boss';
    var regId = run.region || 'unterorten';
    var rIdx = D.REGION_ORDER.indexOf(regId);
    var nextReg = rIdx >= 0 && rIdx + 1 < D.REGION_ORDER.length ? D.REGION_ORDER[rIdx + 1] : null;
    var regionCfg = D.REGIONS[regId] || D.REGIONS.unterorten;
    var shopBias = D.SHOPS[regionCfg.shops[0]];
    if (last) {
      if (nextReg) {
        if (!run.unlockedRegions) run.unlockedRegions = ['unterorten'];
        if (run.unlockedRegions.indexOf(nextReg) < 0) run.unlockedRegions.push(nextReg);
      } else {
        run.result = 'win';
      }
      run.reward = Gm.draftOffer(run, 3, { 1: 0, 2: 2.5, 3: 4, 4: 2.5 }, shopBias);
    } else if (en.elite) {
      run.reward = Gm.draftOffer(run, 3, { 1: 0, 2: 2, 3: 4.5, 4: 1.8 }, shopBias);
    } else {
      var w = run.step <= 3 ? { 1: 5, 2: 3, 3: 0.8, 4: 0.1 } : { 1: 2, 2: 4, 3: 2.5, 4: 0.6 };
      run.reward = Gm.draftOffer(run, 3, w, shopBias);
    }
    if (run.step === 5) {
      regionCfg.shops.forEach(function (sid) { run.shops[sid] = Gm.makeShop(run, sid); });
    }
    run.step++;
    if (!run.regionSteps) run.regionSteps = { unterorten: 0, duesterwald: 0, kreuzung: 0, aschenstadt: 0 };
    run.regionSteps[regId] = run.step;
    return { gold: en.gold, last: last, unlocked: last ? nextReg : null };
  };
  Gm.pickReward = function (run, id) { if (id) run.deck.push(mk(run, id)); run.reward = null; };
  Gm.loseFight = function (run) { run.result = 'lose'; run.reward = null; };

  Gm.metaOptions = function (run) {
    var opts = [];
    if (run.result === 'win') {
      var c = Gm.draftOffer(run, 2, { 1: 2, 2: 4, 3: 2, 4: 0.5 });
      opts.push({ kind: 'card', id: c[0], text: 'Eine Karte mitnehmen: ' + C[c[0]].name });
      opts.push({ kind: 'gold', n: 6, text: '+6 Startgold bei jedem neuen Pfad' });
      opts.push({ kind: 'card', id: c[1] || c[0], text: 'Zweite Kartenwahl: ' + C[c[1] || c[0]].name });
    } else {
      opts.push({ kind: 'gold', n: 2, text: 'Trostpreis: +2 Startgold bei jedem neuen Pfad' });
    }
    return opts;
  };

  Gm.applyMeta = function (meta, opt, run) {
    meta.paths++; if (run.result === 'win') meta.wins++;
    if (opt.kind === 'card') { meta.cards = (meta.cards || []).concat([opt.id]).slice(-3); }
    if (opt.kind === 'gold') meta.gold = Math.min(20, (meta.gold || 0) + opt.n);
    // Alle Seiten starten stets mit 25 Leben (kein Startleben-Bonus).
  };

  /* Für Tests: kompletter Lauf mit Bot */
  Gm.simRun = function (heroId, seed, difficulty) {
    var meta = Gm.newMeta(), run = Gm.newRun(heroId, 'Bot', meta, seed, difficulty), res = { fights: [], result: null };
    var h = D.HEROES[heroId];
    function visitShop(shopId) {
      var guard = 0;
      while (guard++ < 15) {
        var stand = E.standing(run.deck, h.facs), best = -1, bi = -1;
        run.shops[shopId].forEach(function (w, i) {
          if (w.sold) return; var b = C[w.id]; if (run.gold < Gm.price(w.id)) return;
          var sc = b.rar * 2 + (stand.indexOf(b.fac) >= 0 ? 3 : (b.fac === 'n' ? 1 : -3)) + (b.type === 'person' ? 1 : 0);
          if (sc > best && sc > 2) { best = sc; bi = i; }
        });
        if (bi >= 0) Gm.buy(run, shopId, bi); else break;
      }
      var cand = run.deck.filter(function (c) { return !c.lvl && C[c.id].type === 'person'; }).sort(function (a, b) { return C[b.id].rar - C[a.id].rar; });
      for (var q = 0; q < cand.length; q++) { if (D.SHOPS[shopId].smith && run.gold >= Gm.upCost(cand[q], run)) Gm.upgrade(run, cand[q].uid, shopId); }
    }
    visitShop('maera');
    var stepsList = Gm.regionStepsList(run);
    while (run.step < stepsList.length && !run.result) {
      var step = Gm.currentStep(run);
      if (step.kind === 'event') {
        var ev = D.EVENTS[step.eventId];
        Gm.applyEvent(run, step.eventId, ev.choices[Math.floor(R(run) * ev.choices.length)].id);
        if (step.eventId === 'wegkreuz') { visitShop('branna'); visitShop('maera'); }
        continue;
      }
      var en = Gm.enemyFor(run);
      var edeck = [], u = 1;
      Object.keys(en.deck).forEach(function (id) { for (var q = 0; q < en.deck[id]; q++) edeck.push({ uid: 'e' + (u++), id: id, lvl: 0 }); });
      var c = E.simCombat({
        seed: seed * 97 + run.step * 13 + 7,
        playerName: run.name, playerHp: run.hp, playerWill: run.startWill, playerDeck: run.deck, pref: h.facs, talent: h.talent,
        enemyName: en.name, enemyHp: en.hp, enemyDeck: edeck, aggr: en.aggr,
        locKey: en.loc, locIdx: Gm.pickLocIdx(run, en.loc), extraWin: en.extraWin || null, specialRule: en.specialRule || null,
        difficulty: run.difficulty || 'normal', regionIdx: D.REGION_ORDER.indexOf(run.region || 'unterorten'), elite: !!en.elite, boss: step.kind === 'boss'
      });
      res.fights.push({ enemy: en.id, r: c.result, t: c.turn, hp: c.hp });
      if (c.result === 'win') {
        Gm.winFight(run);
        if (run.reward && run.reward.length) {
          var stand2 = E.standing(run.deck, h.facs);
          var pick = run.reward.slice().sort(function (a, b) {
            return ((stand2.indexOf(C[b].fac) >= 0 ? 3 : 0) + C[b].rar) - ((stand2.indexOf(C[a].fac) >= 0 ? 3 : 0) + C[a].rar);
          })[0];
          Gm.pickReward(run, pick); if (run.fights.length === 6) { visitShop('branna'); visitShop('maera'); }
        }
      } else {
        Gm.loseFight(run);
      }
    }
    res.result = run.result || (run.step >= stepsList.length ? 'win' : 'lose');
    return res;
  };

  G.AKGAME = Gm;
})(typeof window !== 'undefined' ? window : global);
