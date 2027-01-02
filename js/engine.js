/* Kampfregeln (Designstand 1.1.2027). Kein DOM, läuft in Browser und Node. */
(function (G) {
  'use strict';
  var D = G.AKDATA, C = D.CARDS;
  var E = {};
  var HAND_MAX = 9, BOARD_MAX = 6, ASH_MAX = 8, WILL_MAX = 5, CORR_MAX = 6, START_HP = D.START_HP || 25;

  function opp(k) { return k === 'p' ? 'e' : 'p'; }
  function mulberry(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  E.rng = mulberry;
  E.opp = opp;
  function rnd(st) {
    st.rState = (st.rState || st.seed || 1) + 0x6D2B79F5 | 0;
    var a = st.rState;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function shuffle(st, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd(st) * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function log(st, t) { st.log.push(t); if (st.log.length > 90) st.log.shift(); }

  /* ---------- Karten-Helfer ---------- */
  E.base = function (i) { return C[i.id]; };
  E.upOf = function (b) {
    if (b.up) return b.up;
    if (b.type === 'person') return { atk: 1, def: 1 };
    if (b.type === 'ausruestung') return { eqAtk: 1, eqDef: 0 };
    if (b.n != null) return { n: 1 };
    return { cost: -1 };
  };
  E.canUpgrade = function (i) { return !i.lvl; };

  E.artOf = function (i) {
    var b = C[i.id];
    if (i.sb && b.sbChain && b.sbChain[i.sb]) return b.sbChain[i.sb];
    if (i.verfall > 0 && b.vChain) {
      var v = Math.min(4, i.verfall);
      return b.vChain[v] || b.vChain[0] || b.art;
    }
    return b.art;
  };

  E.subOf = function (i) {
    if ((i.verfall || 0) >= 3) return 'untoter';
    return C[i.id].sub || null;
  };
  E.facOf = function (i) {
    if ((i.verfall || 0) >= 3) return 'nekro';
    return C[i.id].fac;
  };
  E.elemOf = function (i) {
    if ((i.verfall || 0) >= 3) return 'Verderbnis';
    return C[i.id].elem;
  };

  E.equipsOn = function (side, uid) {
    if (!side || !side.equips) return [];
    return side.equips.filter(function (eq) { return eq.bearer === uid; });
  };
  E.activeEqSets = function (side, uid) {
    if (!side || !D.EQ_SETS) return [];
    var cnt = {};
    E.equipsOn(side, uid).forEach(function (eq) {
      var sid = C[eq.id] && C[eq.id].eqSet;
      if (sid && D.EQ_SETS[sid]) cnt[sid] = (cnt[sid] || 0) + 1;
    });
    var out = [];
    Object.keys(cnt).forEach(function (sid) {
      if (cnt[sid] >= (D.EQ_SETS[sid].need || 2)) out.push(D.EQ_SETS[sid]);
    });
    return out;
  };

  E.kwsOf = function (i, side, st) {
    var b = C[i.id], out = (b.kw || []).slice();
    (i.kx || []).forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
    if (side) {
      E.equipsOn(side, i.uid).forEach(function (eq) {
        (C[eq.id].eqKw || []).forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
      });
      E.activeEqSets(side, i.uid).forEach(function (set) {
        (set.bonus && set.bonus.kw || []).forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
      });
    }
    var v = i.verfall || 0;
    if (v >= 1) out = out.filter(function (k) { return k !== 'wort'; });
    if (v >= 2) out = out.filter(function (k) { return k !== 'rueckhalt' && k !== 'geleit'; });
    if (v === 3) {
      if (out.indexOf('durchbruch') < 0) out.push('durchbruch');
      if (out.indexOf('wiederkehr') < 0 && !i.returned) out.push('wiederkehr');
    }
    if (v >= 4) {
      if (out.indexOf('durchbruch') < 0) out.push('durchbruch');
      out = out.filter(function (k) { return k !== 'wiederkehr'; });
    }
    if (i.tmpKw) i.tmpKw.forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
    if (st && st.loc && st.loc.id === 'vereister_boden' && E.elemOf(i) !== 'Eis/Wasser') {
      out = out.filter(function (k) { return k !== 'aufbruch'; });
    }
    return out;
  };
  E.hasKw = function (i, kw, side, st) { return E.kwsOf(i, side, st).indexOf(kw) >= 0; };
  E.hasSchleier = function (i, side, st) { return E.hasKw(i, 'schleier', side, st); };

  E.stat = function (i, side, st) {
    var b = C[i.id], u = i.lvl ? E.upOf(b) : {};
    var s = {
      cost: Math.max(1, (b.cost || 0) + (u.cost || 0)),
      atk: (b.atk || 0) + (u.atk || 0),
      def: (b.def || 0) + (u.def || 0),
      n: (b.n || 0) + (u.n || 0),
      eqCost: b.eqCost || 0,
      eqAtk: (b.eqAtk || 0) + (u.eqAtk || 0),
      eqDef: (b.eqDef || 0) + (u.eqDef || 0)
    };
    if (b.type === 'person') {
      var v = i.verfall || 0;
      s.atk += (i.ba || 0) + (i.ta || 0);
      var defBonus = (i.bd || 0) + (i.td || 0);
      if (side) {
        E.equipsOn(side, i.uid).forEach(function (eq) {
          var es = E.stat(eq);
          s.atk += es.eqAtk;
          defBonus += es.eqDef;
        });
        E.activeEqSets(side, i.uid).forEach(function (set) {
          if (set.bonus) { s.atk += (set.bonus.atk || 0); defBonus += (set.bonus.def || 0); }
        });
        var kws = E.kwsOf(i, side, st);
        if (kws.indexOf('rueckhalt') >= 0 && side.board.length > 1) defBonus += 1;
        if (kws.indexOf('rudel') >= 0) {
          var others = side.board.filter(function (o) { return o.uid !== i.uid && E.hasKw(o, 'rudel', side, st); }).length;
          s.atk += others;
        }
        // Reihen-Synergien (Schildwall, Flanke, Deckung)
        var myRow = E.rowOf(i);
        if (myRow === 'back') {
          var walls = side.board.filter(function (o) {
            return o.uid !== i.uid && E.rowOf(o) === 'front' && (C[o.id].kw || []).concat(o.kx || []).indexOf('schildwall') >= 0;
          }).length;
          if (walls > 0) defBonus += Math.min(2, walls);
          if (kws.indexOf('deckung') >= 0 && side.board.some(function (o) { return o.uid !== i.uid && E.rowOf(o) === 'front'; })) s.atk += 1;
        } else {
          if (kws.indexOf('flanke') >= 0 && side.board.some(function (o) { return o.uid !== i.uid && E.rowOf(o) === 'back'; })) s.atk += 1;
        }
      }
      if (v >= 2) defBonus = Math.min(0, defBonus); // Stufe 2+: keine Stand-Erhöhung
      s.def += defBonus;
      if (v === 1) { s.atk += 1; }
      else if (v === 2) { s.atk += 2; s.def -= 1; }
      else if (v === 3) { s.atk += 3; s.def -= 2; }
      else if (v >= 4) { s.atk += 4; s.def -= 3; }
      if (i.sb === 2) { s.atk += 1; s.def -= 1; }
      // Ortswirkungen (passiv)
      if (st && st.loc) {
        var el = E.elemOf(i), lid = st.loc.id;
        if (lid === 'lehmboden') { if (el === 'Erde') s.def += 1; if (el === 'Feuer' && !E.hasKw(i, 'weglos', side, st)) s.atk -= 1; }
        else if (lid === 'dichter_nebel') { if (el === 'Eis/Wasser') s.def += 1; else if (!E.hasKw(i, 'schweben', side, st) && !E.hasKw(i, 'schleier', side, st) && !E.hasKw(i, 'fernsicht', side, st) && !E.hasKw(i, 'weglos', side, st)) s.atk -= 1; }
        else if (lid === 'salziger_wind') { if (el === 'Luft' || E.hasKw(i, 'schweben', side, st)) s.atk += 1; if (el === 'Feuer' && !E.hasKw(i, 'weglos', side, st)) s.atk -= 1; }
        else if (lid === 'stadttor_zoll') { if (el === 'Stahl' || el === 'Feuer') s.def += 1; }
        else if (lid === 'katakomben_blut') { if (el === 'Blut') s.atk += 1; if (el === 'Licht') s.def += 1; }
        else if (lid === 'treibender_nebel' && el === 'Eis/Wasser') s.atk += 1;
        else if (lid === 'vereister_boden' && el === 'Eis/Wasser') s.def += 1;
        else if (lid === 'verstreute_gebeine' && el === 'Stahl') s.def += 1;
        else if (lid === 'enge_gassen') { if (el === 'Schatten') s.atk += 1; if ((b.atk || 0) >= 5) s.atk -= 1; }
        else if (lid === 'faulige_luft' && el === 'Verderbnis') s.def += 1;
        else if (lid === 'geweihte_nischen') { if (el === 'Licht') s.atk += 1; if (el === 'Verderbnis') s.def -= 1; }
        if (lid === 'offenes_feld' && i._attacking) s.atk += 1;
      }
      s.atk = Math.max(0, s.atk);
      s.def = Math.max(1, s.def);
    }
    return s;
  };
  E.text = function (i) { var b = C[i.id], s = E.stat(i); return (b.text || '').replace(/\{m\}/g, Math.max(0, s.n - 1)).replace(/\{n\}/g, s.n); };

  /* Stehende Fraktionen */
  E.counts = function (deck) { var c = {}; deck.forEach(function (i) { var f = C[i.id].fac; if (f !== 'n') c[f] = (c[f] || 0) + 1; }); return c; };
  E.standing = function (deck, pref) {
    var c = E.counts(deck), fs = Object.keys(c);
    fs.sort(function (a, b) { if (c[b] !== c[a]) return c[b] - c[a]; var pa = (pref || []).indexOf(a), pb = (pref || []).indexOf(b); return (pa < 0 ? 9 : pa) - (pb < 0 ? 9 : pb); });
    return fs.slice(0, 2);
  };
  E.taxed = function (id, standing) { var f = C[id].fac; return f !== 'n' && standing.indexOf(f) < 0; };
  E.isNecroDeck = function (deck) { return (E.counts(deck).nekro || 0) >= 10; };

  /* ---------- Aufbau ---------- */
  function mkSide(key, name, hp, will, deck, st, pref) {
    var s = {
      key: key, name: name, hp: hp, startHp: hp, will: will == null ? 3 : will, corr: 0,
      ash: 0, maxAsh: 0, deck: [], hand: [], discard: [], board: [], equips: [],
      debt: 0, silence: 0, played: 0, fireUsed: false, locUsed: false, holdUsed: false,
      graveUsed: false, boneAshUsed: false, necroDeck: E.isNecroDeck(deck), pref: pref || []
    };
    s.deck = deck.map(function (i) { return { uid: i.uid, id: i.id, lvl: i.lvl || 0 }; });
    shuffle(st, s.deck);
    s.standing = E.standing(s.deck, pref);
    return s;
  }

  E.newCombat = function (o) {
    var st = {
      seed: o.seed || 1, rState: o.seed || 1, log: [], over: null, turn: 0,
      active: 'p', phase: 'main', uidn: 500, extraWin: o.extraWin || null, specialRule: o.specialRule || null,
      aggr: o.aggr == null ? 0.55 : o.aggr, talent: o.talent || null,
      difficulty: o.difficulty || 'normal',
      regionIdx: o.regionIdx || 0,
      isElite: !!o.elite,
      isBoss: !!o.boss
    };
    var locList = D.LOCATIONS[o.locKey || 'unterorten'] || D.LOCATIONS.unterorten;
    var locIdx = o.locIdx != null ? o.locIdx % locList.length : Math.floor(rnd(st) * locList.length);
    st.loc = locList[locIdx];
    st.p = mkSide('p', o.playerName || 'Ihr', o.playerHp || START_HP, o.playerWill != null ? o.playerWill : 3, o.playerDeck, st, o.pref);
    st.e = mkSide('e', o.enemyName || 'Gegner', o.enemyHp || START_HP, o.enemyWill != null ? o.enemyWill : 3, o.enemyDeck, st, []);
    draw(st, 'p', 5 + (o.talent === 'wegkunde' ? 1 : 0));
    var eExtraDraw = (st.difficulty === 'schwer') ? 1 : ((st.difficulty === 'normal' && (st.regionIdx >= 1 || st.isElite || st.isBoss)) ? 1 : 0);
    draw(st, 'e', 4 + eExtraDraw);
    // Boss-Zusatzbedingung: z.B. Grabwächter auf Gegnerfeld
    if (st.extraWin && st.extraWin.kind === 'killUnit' && C[st.extraWin.cardId]) {
      st.e.board.push({ uid: 'boss_tgt', id: st.extraWin.cardId, lvl: 0, dmg: 0, fresh: false, exhausted: false, verfall: 0, origOwner: 'e' });
    }
    log(st, 'Kampf beginnt: ' + st.p.name + ' gegen ' + st.e.name + ' · Ort: ' + st.loc.name + '.');
    return st;
  };

  function draw(st, k, n) {
    var s = st[k], got = 0;
    for (var x = 0; x < n; x++) {
      if (!s.deck.length) { if (!s.discard.length) break; s.deck = shuffle(st, s.discard); s.discard = []; }
      var c = s.deck.pop(); got++;
      if (s.hand.length >= HAND_MAX) s.discard.push(c); else s.hand.push(c);
    }
    return got;
  }
  E.draw = draw;

  function healSide(st, k, v) {
    var s = st[k];
    if (st.loc && st.loc.id === 'faulige_luft') v = Math.max(0, v - 1);
    if (v > 0) { s.hp += v; log(st, s.name + ' erhält +' + v + ' Leben (jetzt ' + s.hp + ').'); }
  }

  function addCorr(st, k, v) {
    var s = st[k];
    var nv = Math.max(0, Math.min(CORR_MAX, s.corr + v));
    if (nv !== s.corr) {
      s.corr = nv;
      log(st, s.name + ': Korruption ' + (v > 0 ? '+' + v : v) + ' (jetzt ' + s.corr + '/' + CORR_MAX + ').');
    }
  }

  function check(st) {
    if (st.over) return;
    if (st.e.hp <= 0 && st.p.hp <= 0) {
      st.over = st.active === 'p' ? 'lose' : 'win';
      log(st, st.over === 'win' ? st.e.name + ' fällt zuerst.' : 'Beide fallen; euer Zug endet.');
    } else if (st.e.hp <= 0) {
      st.over = 'win'; log(st, st.e.name + ' fällt. Der Weg ist frei.');
    } else if (st.p.hp <= 0) {
      st.over = 'lose'; log(st, 'Euer Leben ist aufgebraucht.');
    }
  }
  E.check = check;

  function detachEquips(st, ownerKey, unitUid) {
    ['p', 'e'].forEach(function (k) {
      st[k].equips.forEach(function (eq) {
        if (eq.bearer === unitUid) {
          eq.bearer = null;
          log(st, C[eq.id].name + ' fällt ab und liegt frei bereit.');
        }
      });
    });
  }

  function isAdultMindTarget(i) {
    var sub = E.subOf(i);
    if (sub !== 'mensch' && sub !== 'daemon') return false;
    if (i.id === 'nebelkind') return false;
    return true;
  }

  /* ---------- Verfall ---------- */
  function applyVerfall(st, unit, ownerKey, amount, sourceKey) {
    var sub = E.subOf(unit);
    if (sub !== 'mensch' && !(unit.verfall > 0)) return false;
    if (unit.sb) return false; // Seelenbann schützt vor Verfall
    var s = st[ownerKey];
    var extra = (s.corr >= 3 && amount > 0) ? 1 : 0;
    var cap = Math.max(0, 2 - (unit.vTurn || 0));
    var add = Math.min(cap, amount + extra);
    if (add <= 0) return false;
    unit.vTurn = (unit.vTurn || 0) + add;
    var oldV = unit.verfall || 0;
    var newV = oldV + add;
    if (oldV < 3 && newV >= 3) {
      // Prüfe ob Gegner Verfall 3 verursacht hat -> Kontrollwechsel-Grenze
      var enemyCaused = sourceKey && sourceKey !== ownerKey;
      if (enemyCaused) {
        var nek = st[sourceKey];
        var alreadyStolen = nek.board.some(function (u) { return u.stolenVerfall; });
        if (alreadyStolen || nek.board.length >= BOARD_MAX) {
          newV = 2; // steigt nicht über 2 wenn Grenze erreicht
        }
      }
    }
    if (newV >= 5) {
      // Zerfall!
      unit.verfall = 4;
      log(st, C[unit.id].name + ' zerfällt endgültig! (' + s.name + ' −1 Leben)');
      s.hp -= 1;
      detachEquips(st, ownerKey, unit.uid);
      var ix = s.board.indexOf(unit);
      if (ix >= 0) s.board.splice(ix, 1);
      var orig = st[unit.origOwner || ownerKey];
      orig.discard.push({ uid: unit.uid, id: unit.id, lvl: unit.lvl || 0 });
      check(st);
      return true;
    }
    unit.verfall = newV;
    var stageNames = ['Mensch', 'Gezeichnet', 'Rissig', 'Verrottet', 'Gebein'];
    log(st, C[unit.id].name + ' erreicht Verfall ' + newV + ' (' + stageNames[newV] + ').');
    if (oldV < 3 && newV >= 3 && !unit.hitV3) {
      unit.hitV3 = true;
      var origKey = unit.origOwner || ownerKey;
      st[origKey].hp -= 1;
      addCorr(st, origKey, 1);
      log(st, st[origKey].name + ' verliert 1 Leben durch Verfall 3.');
      // Kontrollwechsel wenn Gegner es ausgelöst hat
      if (sourceKey && sourceKey !== ownerKey) {
        var src = st[sourceKey];
        var idx = s.board.indexOf(unit);
        if (idx >= 0 && src.board.length < BOARD_MAX) {
          s.board.splice(idx, 1);
          unit.exhausted = true; unit.fresh = false; unit.stolenVerfall = true; unit.grabsold = true;
          // Ausrüstung wechselt mit zum neuen Kontrolleur
          s.equips.forEach(function (eq) { if (eq.bearer === unit.uid) { src.equips.push(eq); } });
          s.equips = s.equips.filter(function (eq) { return eq.bearer !== unit.uid; });
          src.board.push(unit);
          log(st, src.name + ' übernimmt ' + C[unit.id].name + ' durch Verfall 3!');
        }
      }
      check(st);
    }
    return true;
  }
  E.applyVerfall = applyVerfall;

  function killUnit(st, k, i, banished) {
    var s = st[k];
    var isUndead = E.subOf(i) === 'untoter';
    var isBossTgt = st.extraWin && st.extraWin.kind === 'killUnit' && i.uid === 'boss_tgt';
    // Wiederkehr (nicht bei Verbannung)
    if (!banished && E.hasKw(i, 'wiederkehr', s, st) && !i.returned) {
      i.returned = true; i.dmg = Math.max(0, E.stat(i, s, st).def - 1); i.exhausted = true; i.fresh = false;
      if ((i.verfall || 0) === 3) i.verfall = 4;
      log(st, C[i.id].name + ' kehrt erschöpft zurück (Wiederkehr, 1 Stand).');
      return false;
    }
    // Ortswirkung: Offene Gräber (erster Untoter kehrt zurück)
    if (!banished && !isBossTgt && isUndead && st.loc && st.loc.id === 'offene_graeber' && !s.graveUsed) {
      s.graveUsed = true; i.dmg = Math.max(0, E.stat(i, s, st).def - 1); i.exhausted = true; i.fresh = false;
      log(st, 'Offene Gräber: ' + C[i.id].name + ' kehrt erschöpft zurück.');
      return false;
    }
    log(st, C[i.id].name + (banished ? ' wird verbannt.' : ' fällt.'));
    detachEquips(st, k, i.uid);
    // Ortswirkung: Verstreute Gebeine
    if (isUndead && st.loc && st.loc.id === 'verstreute_gebeine' && st.active === k && !s.boneAshUsed) {
      s.boneAshUsed = true; s.ash += 1;
      log(st, 'Verstreute Gebeine: ' + s.name + ' erhält +1 Asche.');
    }
    // Unterwandert (Gütige Hände Geheimkult)
    if (!banished && E.hasKw(i, 'unterwandert', s, st)) {
      healSide(st, k, 2);
      addCorr(st, opp(k), 1);
      log(st, 'Unterwandert: ' + C[i.id].name + ' heilt +2 Leben und gibt ' + st[opp(k)].name + ' +1 Korruption.');
    }
    // Letztes Wort (nicht bei Verbannung)
    if (!banished && C[i.id].onDeath) {
      runFx(st, k, C[i.id].onDeath, { inst: i });
    }
    if (st.specialRule && st.specialRule.id === 'vaelis_blutkreis') {
      healSide(st, 'e', 1);
    }
    if (!banished) {
      var orig = st[i.origOwner || k];
      if (C[i.id].pool !== false) orig.discard.push({ uid: i.uid, id: i.id, lvl: i.lvl || 0 });
    }
    if (isBossTgt) {
      st.over = 'win';
      log(st, 'Morhilds Grabwächter fällt! Das Siegel bricht — ihr gewinnt!');
    }
    return true;
  }

  function removeDead(st) {
    ['p', 'e'].forEach(function (k) {
      var s = st[k], keep = [];
      s.board.forEach(function (i) {
        if (i._banish) { killUnit(st, k, i, true); return; }
        var dead = !E.hasKw(i, 'unantastbar', s, st) && (i._lethal || (i.dmg || 0) >= E.stat(i, s, st).def);
        if (dead) {
          var fireBanish = !!((i._fireHit && (i.verfall || 0) >= 3) || (i._lightHit && E.elemOf(i) === 'Verderbnis'));
          if (!killUnit(st, k, i, fireBanish)) { i._lethal = false; i._fireHit = false; i._lightHit = false; keep.push(i); }
        } else {
          i._lethal = false; i._fireHit = false; i._lightHit = false;
          keep.push(i);
        }
      });
      s.board = keep;
    });
    check(st);
  }

  /* ---------- Effekte ---------- */
  function rv(v, ctx) { return v === 'n' ? E.stat(ctx.inst).n : v; }

  function runFx(st, k, fx, ctx) {
    var s = st[k], o = st[opp(k)], ok = opp(k);
    (fx || []).forEach(function (f) {
      var t = f[0], v = rv(f[1], ctx);
      switch (t) {
        case 'heal': healSide(st, k, v); break;
        case 'dmg': o.hp -= v; log(st, o.name + ' verliert ' + v + ' Leben.'); break;
        case 'draw': draw(st, k, v); break;
        case 'ash': s.ash += v; break;
        case 'will': s.will = Math.max(0, Math.min(WILL_MAX, s.will + v)); log(st, s.name + ': Wille ' + (v >= 0 ? '+' : '') + v + ' (jetzt ' + s.will + ').'); break;
        case 'oppWill': o.will = Math.max(0, Math.min(WILL_MAX, o.will + v)); log(st, o.name + ': Wille ' + (v >= 0 ? '+' : '') + v + ' (jetzt ' + o.will + ').'); break;
        case 'corrOpp': addCorr(st, ok, v); break;
        case 'corrSelf': addCorr(st, k, v); break;
        case 'pdmg': {
          var T = ctx.tgt, isFire = f[2] === 'fire';
          if (T) {
            var amt = v + (isFire && (T.verfall || 0) >= 3 ? 1 : 0);
            if (isFire && E.elemOf(T) === 'Eis/Wasser') { amt += 1; log(st, 'Element-Reaktion (Schmelze): Feuer fügt Eis/Wasser +1 Schaden zu.'); }
            if (isFire && T.frozen) { T.frozen = 0; log(st, 'Element-Reaktion (Schmelze): Feuer löst Frost auf ' + C[T.id].name + ' auf.'); }
            T.dmg = (T.dmg || 0) + amt;
            if (isFire) T._fireHit = true;
            log(st, C[T.id].name + ' nimmt ' + amt + (isFire ? ' Feuer' : '') + 'schaden.');
            removeDead(st);
          } else {
            var d = Math.max(1, v - 1);
            o.hp -= d; log(st, o.name + ' verliert ' + d + ' Leben.');
          }
          break;
        }
        case 'antiUndead': {
          var Tu = ctx.tgt;
          if (Tu) {
            var dmgU = E.subOf(Tu) === 'untoter' ? v : rv(f[2], ctx);
            if (E.elemOf(Tu) === 'Verderbnis') { dmgU += 1; Tu._lightHit = true; log(st, 'Element-Reaktion (Läuterung): Licht fügt Verderbnis +1 Schaden zu.'); }
            Tu.dmg = (Tu.dmg || 0) + dmgU;
            log(st, C[Tu.id].name + ' nimmt ' + dmgU + ' Lichtschaden.');
            removeDead(st);
          }
          break;
        }
        case 'attach': {
          var T2 = ctx.tgt;
          if (T2) { T2.ba = (T2.ba || 0) + v; T2.bd = (T2.bd || 0) + rv(f[2], ctx); log(st, C[T2.id].name + ' erhält +' + v + '/+' + rv(f[2], ctx) + '.'); }
          break;
        }
        case 'tempBuff': {
          var Tb = ctx.tgt;
          if (Tb) { Tb.ta = (Tb.ta || 0) + v; Tb.td = (Tb.td || 0) + rv(f[2], ctx); log(st, C[Tb.id].name + ' erhält +' + v + '/+' + rv(f[2], ctx) + ' bis Zugende.'); }
          break;
        }
        case 'debuff': {
          var Td = ctx.tgt;
          if (Td) { Td.ta = (Td.ta || 0) + v; Td.td = (Td.td || 0) + rv(f[2], ctx); log(st, C[Td.id].name + ' erhält ' + v + ' Druck bis Zugende.'); }
          break;
        }
        case 'buffAll': s.board.forEach(function (i) { i.ba = (i.ba || 0) + v; i.bd = (i.bd || 0) + rv(f[2], ctx); }); log(st, s.name + ': Wesen +' + v + '/+' + rv(f[2], ctx) + '.'); break;
        case 'tempBuffAll': s.board.forEach(function (i) { i.ta = (i.ta || 0) + v; i.td = (i.td || 0) + rv(f[2], ctx); }); log(st, s.name + ': Wesen +' + v + '/+' + rv(f[2], ctx) + ' bis Zugende.'); break;
        case 'buffSelf': if (ctx.inst) { ctx.inst.ba = (ctx.inst.ba || 0) + v; ctx.inst.bd = (ctx.inst.bd || 0) + rv(f[2], ctx); log(st, C[ctx.inst.id].name + ' wächst (+' + v + '/+' + rv(f[2], ctx) + ').'); } break;
        case 'debt': o.debt += v; log(st, o.name + ' erhält Schuld ' + v + ' (jetzt ' + o.debt + ').'); break;
        case 'debtOrDraw': if (o.debt > 0) { draw(st, k, v); log(st, s.name + ' zieht ' + v + ' Karte (Schuld).'); } else { o.debt += v; log(st, o.name + ' erhält Schuld ' + v + '.'); } break;
        case 'silence': s.silence = Math.min(2, s.silence + v); log(st, s.name + ' erhält Stille.'); break;
        case 'discard': {
          var c = 0;
          for (var q = 0; q < v; q++) { if (!o.hand.length) break; var ix = Math.floor(rnd(st) * o.hand.length); o.discard.push(o.hand.splice(ix, 1)[0]); c++; }
          if (c) log(st, o.name + ' wirft ' + c + ' Karte(n) ab.');
          break;
        }
        case 'cleanse':
          if (s.debt) { s.debt = 0; log(st, s.name + ' löst alle Schulden.'); }
          addCorr(st, k, -1);
          break;
        case 'grant':
          if (ctx.tgt) { ctx.tgt.kx = (ctx.tgt.kx || []).concat([f[1]]); log(st, C[ctx.tgt.id].name + ' erhält ' + (D.KEYWORDS[f[1]] ? D.KEYWORDS[f[1]].name : f[1]) + '.'); }
          break;
        case 'grantAll':
          s.board.forEach(function (i) { i.tmpKw = (i.tmpKw || []).concat([f[1]]); });
          break;
        case 'frost':
          if (ctx.tgt) { ctx.tgt.exhausted = true; ctx.tgt.frozen = 1; log(st, C[ctx.tgt.id].name + ' wird eingefroren (Frost).'); }
          break;
        case 'banish':
          if (ctx.tgt) { ctx.tgt._banish = true; removeDead(st); }
          break;
        case 'spawn':
          if (s.board.length < BOARD_MAX && C[f[1]]) {
            var sp = { uid: 'sp' + (st.uidn++), id: f[1], lvl: 0, dmg: 0, fresh: true, exhausted: false, verfall: 0, origOwner: k };
            s.board.push(sp);
            log(st, s.name + ' ruft ' + C[f[1]].name + '.');
          }
          break;
        case 'drawIfEq':
          if (s.equips.length > 0) { draw(st, k, v); log(st, s.name + ' zieht 1 Karte (Ausrüstung).'); }
          break;
        case 'comboDraw': {
          var cf = f[1];
          if (s.board.some(function (u) { return E.facOf(u) === cf; }) || (cf === 'gasse' && o.debt > 0)) {
            draw(st, k, 1); log(st, 'Kombo-Bonus: ' + s.name + ' zieht 1 Karte.');
          }
          break;
        }
        case 'comboBuffSelf': {
          var cf2 = f[1];
          if (ctx.inst && s.board.some(function (u) { return u.uid !== ctx.inst.uid && (E.facOf(u) === cf2 || (cf2 === 'soeldner' && E.elemOf(u) === 'Stahl')); })) {
            ctx.inst.ba = (ctx.inst.ba || 0) + rv(f[2], ctx);
            ctx.inst.bd = (ctx.inst.bd || 0) + rv(f[3], ctx);
            log(st, 'Kombo-Bonus: ' + C[ctx.inst.id].name + ' erhält +' + rv(f[2], ctx) + '/+' + rv(f[3], ctx) + '.');
          }
          break;
        }
        case 'comboBuffAll': {
          var cf3 = f[1];
          if (s.board.some(function (u) { return E.facOf(u) === cf3 || (cf3 === 'rat' && E.elemOf(u) === 'Erde'); })) {
            s.board.forEach(function (u) { u.ba = (u.ba || 0) + rv(f[2], ctx); u.bd = (u.bd || 0) + rv(f[3], ctx); });
            log(st, 'Kombo-Bonus: Alle eigenen Wesen erhalten +' + rv(f[2], ctx) + '/+' + rv(f[3], ctx) + '.');
          }
          break;
        }
        case 'comboFrost': {
          var cf4 = f[1];
          if (s.board.some(function (u) { return E.facOf(u) === cf4 || E.elemOf(u) === 'Eis/Wasser'; }) && o.board.length) {
            var ft = o.board.filter(function (u) { return !u.frozen; })[0] || o.board[0];
            ft.frozen = 1; ft.exhausted = true;
            log(st, 'Kombo-Bonus: Frost auf ' + C[ft.id].name + '.');
          }
          break;
        }
        case 'comboCorr': {
          var cf5 = f[1];
          if (s.board.some(function (u) { return E.facOf(u) === cf5 || E.elemOf(u) === 'Verderbnis'; })) {
            addCorr(st, ok, rv(f[2], ctx) || 1);
          }
          break;
        }
        case 'reinigung': {
          addCorr(st, k, -1);
          s.board.forEach(function (u) {
            if (u.verfall > 0 && u.verfall <= 3) {
              u.verfall = Math.max(0, u.verfall - v);
              u.holdDecay = true;
              log(st, C[u.id].name + ' wird gereinigt (Verfall ' + u.verfall + ').');
            }
          });
          // Beendet auch Seelenbann auf eigenen übernommenen Karten beim Gegner
          o.board.slice().forEach(function (u) {
            if (u.sb && u.origOwner === k && s.board.length < BOARD_MAX) {
              o.board.splice(o.board.indexOf(u), 1);
              u.sb = 0; u.sbTurns = 0; u.exhausted = true;
              s.board.push(u);
              log(st, 'Reinigung beendet Seelenbann auf ' + C[u.id].name + '.');
            }
          });
          break;
        }
        case 'verfallTgt': {
          var Tv = ctx.tgt;
          if (Tv) {
            if (E.subOf(Tv) === 'mensch' || (Tv.verfall || 0) > 0) applyVerfall(st, Tv, ok, v, k);
            else { Tv.dmg = (Tv.dmg || 0) + v; log(st, C[Tv.id].name + ' nimmt ' + v + ' Schaden.'); removeDead(st); }
          }
          break;
        }
        case 'verfallAny': {
          var hum = o.board.filter(function (u) { return E.subOf(u) === 'mensch' && !E.hasKw(u, 'bannfest', o, st); });
          if (hum.length) applyVerfall(st, hum[0], ok, v, k);
          break;
        }
        case 'verfallAllOpp':
          o.board.slice().forEach(function (u) { if (E.subOf(u) === 'mensch' && !E.hasKw(u, 'bannfest', o, st)) applyVerfall(st, u, ok, v, k); });
          break;
        case 'betoerung': {
          var Tbt = ctx.tgt, str = v || 3;
          if (!Tbt || !isAdultMindTarget(Tbt)) { log(st, 'Betörung wirkt nur auf erwachsene Menschen/Dämonen.'); break; }
          if (o.will >= str) { log(st, o.name + ' widersteht Betörung (Wille ' + o.will + ' ≥ ' + str + ').'); break; }
          o.will = Math.max(0, o.will - 1);
          Tbt.charmed = 1;
          log(st, C[Tbt.id].name + ' ist betört und kann im nächsten Zug nicht angreifen.');
          break;
        }
        case 'verfuehrung': {
          var Tvf = ctx.tgt, maxAtk = v || 3, strV = rv(f[2], ctx) || 3;
          if (!Tvf || !isAdultMindTarget(Tvf)) { log(st, 'Verführung wirkt nur auf erwachsene Menschen/Dämonen.'); break; }
          if (E.stat(Tvf, o, st).atk > maxAtk) { log(st, C[Tvf.id].name + ' hat zu viel Druck für Verführung.'); break; }
          if (s.board.length >= BOARD_MAX) { log(st, 'Kein freier Wesenplatz für Verführung.'); break; }
          if (o.will >= strV) { log(st, o.name + ' widersteht Verführung (Wille ' + o.will + ' ≥ ' + strV + ').'); break; }
          o.will = Math.max(0, o.will - 1);
          o.board.splice(o.board.indexOf(Tvf), 1);
          Tvf.seducedReturn = ok; Tvf.fresh = false; Tvf.exhausted = false;
          Tvf.tmpKw = (Tvf.tmpKw || []).concat(['aufbruch']);
          s.board.push(Tvf);
          log(st, s.name + ' verführt ' + C[Tvf.id].name + ' bis Zugende!');
          break;
        }
        case 'wankelmut': {
          var Twk = ctx.tgt, strW = v || 3;
          if (!Twk || !isAdultMindTarget(Twk)) { log(st, 'Wankelmut wirkt nur auf erwachsene Menschen/Dämonen.'); break; }
          if (o.will >= strW) { log(st, o.name + ' widersteht Wankelmut (Wille ' + o.will + ' ≥ ' + strW + ').'); break; }
          var others = o.board.filter(function (u) { return u.uid !== Twk.uid; });
          if (!others.length) { log(st, 'Kein zweites Ziel für Wankelmut.'); break; }
          o.will = Math.max(0, o.will - 1);
          var hit = others[0], pw = E.stat(Twk, o, st).atk;
          hit.dmg = (hit.dmg || 0) + pw;
          log(st, 'Wankelmut: ' + C[Twk.id].name + ' schlägt ' + C[hit.id].name + ' für ' + pw + ' Schaden!');
          removeDead(st);
          break;
        }
        case 'seelenbann': {
          var Tsb = ctx.tgt, strS = v || 4;
          if (!Tsb || E.subOf(Tsb) !== 'mensch' || Tsb.id === 'nebelkind' || (Tsb.verfall || 0) > 0 || Tsb.sbImmune) {
            log(st, 'Seelenbann wirkt nur auf lebende Menschen (Verfall 0).'); break;
          }
          if (E.stat(Tsb, o, st).atk > 3) { log(st, C[Tsb.id].name + ' hat mehr als 3 Druck.'); break; }
          if (s.board.length >= BOARD_MAX) { log(st, 'Kein Platz auf dem Feld für Seelenbann.'); break; }
          if (o.will >= strS) { log(st, o.name + ' widersteht Seelenbann (Wille ' + o.will + ' ≥ ' + strS + ').'); break; }
          o.will = Math.max(0, o.will - 1);
          o.board.splice(o.board.indexOf(Tsb), 1);
          Tsb.sb = 1; Tsb.sbTurns = 1; Tsb.exhausted = true; Tsb.fresh = false; Tsb.origOwner = Tsb.origOwner || ok;
          s.board.push(Tsb);
          log(st, s.name + ' bindet ' + C[Tsb.id].name + ' mit Seelenbann I!');
          break;
        }
      }
    });
    check(st);
  }

  /* ---------- Kosten & Spielbarkeit ---------- */
  E.costOf = function (st, k, inst) {
    var s = st[k], o = st[opp(k)], b = C[inst.id];
    var c = E.stat(inst).cost;
    if (E.taxed(inst.id, s.standing)) c += 1;
    if (s.played === 0 && o.board.some(function (i) { return E.hasKw(i, 'zoll', o, st); })) c += 1;
    if (st.loc) {
      if (st.loc.id === 'feuerschalen' && b.elem === 'Feuer' && !s.fireUsed) c = Math.max(0, c - 1);
      if ((st.loc.id === 'zoll_stadttor' || st.loc.id === 'stadttor_zoll') && s.played === 0 && (b.cost || 0) >= 4) c += 1;
    }
    if (k === 'e') {
      if (st.difficulty === 'schwer' && !s._diffDiscUsed) c = Math.max(0, c - 1);
      else if (st.difficulty === 'normal' && !s._diffDiscUsed && (st.regionIdx >= 2 || (st.regionIdx >= 1 && (st.isElite || st.isBoss)))) c = Math.max(0, c - 1);
    }
    if (false) {
    }
    return c;
  };

  E.validTargets = function (st, k, inst) {
    var b = C[inst.id], s = st[k], o = st[opp(k)];
    if (!b.tgt) return [];
    if (b.tgt === 'own') return s.board;
    if (b.tgt === 'enemy') return o.board.filter(function (u) { return !E.hasKw(u, 'bannfest', o, st); });
    return [];
  };

  /* Zeitregeln (MTG-artig): Gerüchte sind schnelle Zauber (jederzeit), alles andere ist langsam. */
  E.isFast = function (inst) { return C[inst.id].type === 'geruecht'; };
  E.speedLabel = function (inst) {
    var t = C[inst.id].type;
    if (t === 'person') return '';
    return E.isFast(inst) ? 'Schneller Zauber' : 'Großer Zauber';
  };
  E.timingOk = function (st, k, inst) {
    if (E.isFast(inst)) return { ok: true };
    if (st.active !== k) return { ok: false, why: 'Nur im eigenen Zug spielbar (großer Zauber / Wesen / Ausrüstung).' };
    if (st.phase !== 'main' && st.phase !== 'main2') return { ok: false, why: 'Nur in der Hauptphase spielbar.' };
    return { ok: true };
  };

  E.canPlay = function (st, k, inst) {
    var s = st[k], b = C[inst.id];
    if (st.over) return { ok: false, why: 'Kampf beendet.' };
    var tm = E.timingOk(st, k, inst);
    if (!tm.ok) return tm;
    var cost = E.costOf(st, k, inst);
    if (s.ash < cost) return { ok: false, why: 'Braucht ' + cost + ' Asche.' };
    if (b.type === 'person' && s.board.length >= BOARD_MAX) return { ok: false, why: 'Max. 6 Wesen auf dem Feld.' };
    var tgts = E.validTargets(st, k, inst);
    if (b.tgt === 'own' && !tgts.length) return { ok: false, why: 'Braucht ein eigenes Wesen.' };
    if ((b.id === 'seelenbann_card' || b.id === 'zwietracht' || b.id === 'laeuterung' || b.id === 'kussphiole' || b.id === 'suesses_gift' || b.id === 'hauch_verfalls') && !tgts.length) {
      return { ok: false, why: 'Kein gültiges Ziel.' };
    }
    return { ok: true, cost: cost, need: (b.tgt && tgts.length) ? b.tgt : null };
  };

  /* ---------- Vorderreihe & Hinterreihe ---------- */
  E.rowOf = function (i) { return i && i.row === 'back' ? 'back' : 'front'; };
  E.isRanged = function (st, k, i) {
    var kw = E.kwsOf(i, st[k], st);
    return kw.indexOf('fernsicht') >= 0 || kw.indexOf('fernkampf') >= 0 || kw.indexOf('schuetze') >= 0;
  };
  E.rowAllowsAttack = function (st, k, i) {
    return (!i.moved || E.hasKw(i, 'weglos', st[k], st)) && (E.rowOf(i) === 'front' || E.isRanged(st, k, i));
  };
  E.canCombatTarget = function (st, defKey, target) {
    if (!target || st[defKey].board.indexOf(target) < 0) return false;
    if (E.rowOf(target) === 'front') return true;
    return !st[defKey].board.some(function (u) { return E.rowOf(u) === 'front'; });
  };
  E.combatTargets = function (st, defKey) {
    return st[defKey].board.filter(function (u) { return E.canCombatTarget(st, defKey, u); });
  };
  E.canMoveRow = function (st, k, uid) {
    var s = st[k], i = s.board.filter(function (u) { return u.uid === uid; })[0];
    if (st.over) return { ok: false, why: 'Kampf beendet.' };
    if (!i) return { ok: false, why: 'Wesen nicht auf dem Feld.' };
    if (st.active !== k || (st.phase !== 'main' && st.phase !== 'main2')) return { ok: false, why: 'Reihenwechsel nur in der eigenen Hauptphase.' };
    if (i.moved) return { ok: false, why: 'Dieses Wesen hat in diesem Zug bereits die Reihe gewechselt.' };
    return { ok: true };
  };
  E.moveRow = function (st, k, uid, row) {
    var chk = E.canMoveRow(st, k, uid);
    if (!chk.ok) return chk;
    var i = st[k].board.filter(function (u) { return u.uid === uid; })[0];
    var to = row || (E.rowOf(i) === 'front' ? 'back' : 'front');
    if (to !== 'front' && to !== 'back') return { ok: false, why: 'Ungültige Reihe.' };
    if (to === E.rowOf(i)) return { ok: false, why: 'Das Wesen steht bereits in dieser Reihe.' };
    i.row = to; i.moved = true;
    log(st, C[i.id].name + ' wechselt in die ' + (to === 'back' ? 'Hinterreihe' : 'Vorderreihe') + ' und kann in diesem Zug nicht mehr angreifen.');
    return { ok: true };
  };
  E.aiRowFor = function (st, k, i) {
    var kws = (C[i.id].kw || []).concat(i.kx || []);
    if (kws.indexOf('schildwall') >= 0 || kws.indexOf('flanke') >= 0) return 'front';
    if (kws.indexOf('deckung') >= 0 || E.isRanged(st, k, i)) return 'back';
    var b = C[i.id], s = E.stat(i, st[k], st);
    var onPlay = b.onPlay || [];
    var support = onPlay.some(function (f) {
      return ['heal','draw','will','buffAll','tempBuffAll','attach','tempBuff','grant','grantAll','cleanse','reinigung','spawn','silence'].indexOf(f[0]) >= 0;
    }) || (b.kw || []).some(function (w) { return ['wort','rueckhalt','stille','geleit'].indexOf(w) >= 0; });
    if (s.def <= 2 && (support || s.atk <= 1)) {
      // Mindestens ein frontales Wesen bleibt als Schutz; Unterstützer ohne Mitstreiter warten hinten,
      // wenn sie ohnehin wenig angreifen.
      var hasFront = st[k].board.some(function (u) { return u.uid !== i.uid && E.rowOf(u) === 'front'; });
      if (hasFront || s.atk <= 1) return 'back';
    }
    return 'front';
  };
  E.aiArrangeRows = function (st, k) {
    var s = st[k];
    if (st.over || st.active !== k || (st.phase !== 'main' && st.phase !== 'main2')) return;
    s.board.forEach(function (u) {
      if (!E.canMoveRow(st, k, u.uid).ok) return;
      if (E.rowOf(u) === 'front' && E.aiRowFor(st, k, u) === 'back') {
        var otherFront = s.board.some(function (o) { return o !== u && E.rowOf(o) === 'front'; });
        if (otherFront && (u.fresh || !E.canAttack(st, k, u))) E.moveRow(st, k, u.uid, 'back');
      }
    });
    if (!s.board.some(function (u) { return E.rowOf(u) === 'front'; })) {
      var melee = s.board.filter(function (u) { return E.rowOf(u) === 'back' && !E.isRanged(st, k, u) && E.canMoveRow(st, k, u.uid).ok; });
      melee.sort(function (a, b) {
        var sa = E.stat(a, s, st), sb = E.stat(b, s, st);
        return (sb.atk + sb.def) - (sa.atk + sa.def);
      });
      if (melee.length) E.moveRow(st, k, melee[0].uid, 'front');
    }
  };

  E.playCard = function (st, k, uid, tgtUid, row) {
    var s = st[k], o = st[opp(k)], ix = s.hand.findIndex(function (i) { return i.uid === uid; });
    if (ix < 0) return { ok: false, why: 'Karte nicht auf der Hand.' };
    var inst = s.hand[ix], b = C[inst.id], chk = E.canPlay(st, k, inst);
    if (!chk.ok) return chk;
    var tgt = null;
    if (chk.need) {
      var pool = E.validTargets(st, k, inst);
      if (!tgtUid) return { ok: false, need: chk.need, why: 'Ziel wählen.' };
      tgt = pool.filter(function (i) { return i.uid === tgtUid; })[0];
      if (!tgt) return { ok: false, why: 'Ungültiges Ziel (evtl. Bannfest).' };
    }
    if (k === 'e' && !s._diffDiscUsed && (st.difficulty === 'schwer' || (st.difficulty === 'normal' && (st.regionIdx >= 2 || (st.regionIdx >= 1 && (st.isElite || st.isBoss)))))) s._diffDiscUsed = true;
    s.ash -= chk.cost; s.played++;
    if (b.elem === 'Feuer') s.fireUsed = true;
    s.hand.splice(ix, 1);
    log(st, s.name + ' spielt ' + b.name + ' (' + chk.cost + ' Asche).');
    // Preis senkt Willen (kein Leben!)
    if (b.price) {
      s.will = Math.max(0, s.will - b.price);
      log(st, s.name + ' zahlt Preis ' + b.price + ' (Wille jetzt ' + s.will + ').');
    }
    // Hingabe (Blut-Kult): kostet 2 eigenes Leben beim Ausspielen
    if (E.hasKw(inst, 'hingabe', s, st)) {
      s.hp -= 2;
      log(st, s.name + ' zahlt Hingabe (−2 Leben, jetzt ' + s.hp + ').');
    }
    // Pfand (Zahlhaus): sofort +2 Asche, nächster Zug −1 Asche Zins
    if (E.hasKw(inst, 'pfand', s, st)) {
      s.ash += 2;
      s.pfandDue = (s.pfandDue || 0) + 1;
      log(st, s.name + ' nutzt Pfand (+2 Asche jetzt, −1 Asche Zins im nächsten Zug).');
    }
    // Vorzeichen (Fahrende): ziehe 1 Karte; bei 5+ Handkarten +1/+0 bis Zugende
    if (E.hasKw(inst, 'vorzeichen', s, st)) {
      draw(st, k, 1);
      if (s.hand.length >= 5 && s.board.length) {
        s.board[0].ta = (s.board[0].ta || 0) + 1;
        log(st, 'Vorzeichen: ' + C[s.board[0].id].name + ' erhält +1/+0 bis Zugende.');
      }
    }
    // Vertrag (Gilde): ab der 2. gespielten Karte im Zug -> ziehe 1 Karte
    if (E.hasKw(inst, 'vertrag', s, st) && s.played >= 2) {
      draw(st, k, 1);
      log(st, 'Vertrag erfüllt: ' + s.name + ' zieht 1 Karte.');
    }
    // Stille fängt gegnerische Zeichen ab
    if (b.type === 'zeichen' && o.silence > 0) {
      o.silence--; s.discard.push(inst);
      log(st, 'Stille verhindert ' + b.name + '!');
      return { ok: true, silenced: true };
    }
    if (b.type === 'person') {
      var hasAufbruch = E.hasKw(inst, 'aufbruch', s, st);
      var obj = {
        uid: inst.uid, id: inst.id, lvl: inst.lvl || 0, dmg: 0,
        fresh: !hasAufbruch, exhausted: false, ba: 0, bd: 0, ta: 0, td: 0,
        kx: [], tmpKw: [], verfall: 0, vTurn: 0, origOwner: k,
        grabsold: !!(s.necroDeck && b.sub === 'mensch'),
        row: row === 'back' ? 'back' : 'front'
      };
      s.board.push(obj);
      if (obj.grabsold) log(st, b.name + ' trägt Grabsold (automatischer Verfall).');
      // Element-Reaktion (Schmelze): eigenes Feuer-Wesen taut eigene gefrorene Wesen auf
      if (E.elemOf(obj) === 'Feuer') {
        s.board.forEach(function (u) {
          if (u.frozen) { u.frozen = 0; u.exhausted = false; log(st, 'Element-Reaktion (Schmelze): ' + b.name + ' taut ' + C[u.id].name + ' auf.'); }
        });
      }
      // Elite-Sonderregel: Sturm
      if (k === 'e' && st.specialRule && st.specialRule.id === 'elite_sturm' && (b.cost || 0) <= 2) {
        obj.ta = (obj.ta || 0) + 1;
        log(st, 'Elite-Regel (Sturm): ' + b.name + ' erhält +1/+0 bis Zugende.');
      }
      runFx(st, k, b.onPlay, { inst: obj, tgt: tgt });
    } else if (b.type === 'ausruestung') {
      s.equips.push({ uid: inst.uid, id: inst.id, lvl: inst.lvl || 0, bearer: null });
      log(st, b.name + ' liegt bereit (Ausrüsten ' + b.eqCost + ').');
    } else {
      runFx(st, k, b.onPlay, { inst: inst, tgt: tgt });
      s.discard.push(inst);
    }
    check(st);
    return { ok: true };
  };

  /* ---------- Ausrüsten & Umrüsten ---------- */
  E.equipTo = function (st, k, eqUid, unitUid) {
    var s = st[k];
    var eq = s.equips.filter(function (e) { return e.uid === eqUid; })[0];
    var u = s.board.filter(function (x) { return x.uid === unitUid; })[0];
    if (!eq || !u) return { ok: false, why: 'Ausrüstung oder Träger fehlt.' };
    if (eq.bearer === u.uid) return { ok: false, why: 'Bereits dort angelegt.' };
    if (st.active !== k || (st.phase !== 'main' && st.phase !== 'main2')) return { ok: false, why: 'Ausrüstung nur in der eigenen Hauptphase anlegen.' };
    var cost = E.stat(eq).eqCost;
    if (s.ash < cost) return { ok: false, why: 'Ausrüsten kostet ' + cost + ' Asche.' };
    s.ash -= cost;
    var wasOn = eq.bearer ? ' (Umrüsten)' : '';
    eq.bearer = u.uid;
    log(st, C[eq.id].name + ' an ' + C[u.id].name + ' angelegt' + wasOn + ' (' + cost + ' Asche).');
    return { ok: true };
  };

  /* ---------- Sold (Söldner-Mechanik) ---------- */
  E.activateSold = function (st, k, uid) {
    var s = st[k], u = s.board.filter(function (x) { return x.uid === uid; })[0];
    if (!u || !E.hasKw(u, 'sold', s, st)) return { ok: false, why: 'Kein Sold.' };
    if (u.soldUsed) return { ok: false, why: 'Sold in diesem Zug bereits gezahlt.' };
    if (s.ash < 1) return { ok: false, why: 'Braucht 1 Asche.' };
    s.ash -= 1; u.soldUsed = true; u.ta = (u.ta || 0) + 2;
    log(st, 'Sold: ' + C[u.id].name + ' erhält +2/+0 bis Zugende.');
    return { ok: true };
  };

  /* ---------- Verfall aufhalten / Seelenbann vertiefen ---------- */
  E.holdVerfall = function (st, k, uid) {
    var s = st[k], u = s.board.filter(function (x) { return x.uid === uid; })[0];
    if (!u || !u.grabsold) return { ok: false, why: 'Kein Grabsold.' };
    if (s.holdUsed) return { ok: false, why: 'Aufhalten nur 1× pro Zug.' };
    if (s.ash < 1) return { ok: false, why: 'Braucht 1 Asche.' };
    s.ash -= 1; s.holdUsed = true; u.holdDecay = true;
    log(st, 'Aufhalten: Verfall von ' + C[u.id].name + ' für diesen Zug ausgesetzt.');
    return { ok: true };
  };

  E.deepenSeelenbann = function (st, k, uid) {
    var s = st[k], u = s.board.filter(function (x) { return x.uid === uid; })[0];
    if (!u || u.sb !== 1) return { ok: false, why: 'Kein Seelenbann I.' };
    if (s.ash < 1) return { ok: false, why: 'Braucht 1 Asche.' };
    s.ash -= 1; u.sb = 2; u.sbTurns = 1;
    log(st, 'Seelenbann II auf ' + C[u.id].name + ' (+1/−1, 1 weiterer Zug).');
    return { ok: true };
  };

  /* ---------- Bezahlte Ortswirkung ---------- */
  E.canTriggerLoc = function (st, k) {
    var s = st[k], loc = st.loc;
    if (!loc || !loc.paid || s.locUsed || st.over) return { ok: false };
    var p = loc.paid;
    if (loc.id === 'dorfbrunnen') {
      if (s.ash < 1 || !s.board.length) return { ok: false };
      return { ok: true };
    }
    if (loc.id === 'opferstein') {
      var hasIce = s.board.some(function (u) { return E.elemOf(u) === 'Eis/Wasser'; });
      var costHp = hasIce ? 1 : 2;
      if (s.hp <= costHp) return { ok: false };
      return { ok: true, hpCost: costHp };
    }
    if (loc.id === 'bergschmiede') {
      if (s.ash < 1 || !s.board.length) return { ok: false };
      return { ok: true };
    }
    if (loc.id === 'knochenaltar') {
      if (s.hp <= 1) return { ok: false };
      return { ok: true };
    }
    if (loc.id === 'hexenkreis' || loc.id === 'hafenhandel') {
      if (s.ash < 1) return { ok: false };
      return { ok: true };
    }
    if (loc.id === 'wilder_wal_ort') {
      if (s.hp <= 1) return { ok: false };
      return { ok: true };
    }
    return { ok: false };
  };

  E.triggerLoc = function (st, k, tgtUid) {
    var chk = E.canTriggerLoc(st, k);
    if (!chk.ok) return { ok: false, why: 'Ortswirkung nicht verfügbar.' };
    var s = st[k], loc = st.loc;
    s.locUsed = true;
    if (loc.id === 'dorfbrunnen') {
      var u = s.board.filter(function (x) { return x.uid === tgtUid; })[0] || s.board[0];
      s.ash -= 1; u.td = (u.td || 0) + 2;
      log(st, 'Dorfbrunnen: ' + C[u.id].name + ' erhält +0/+2.');
      if (E.elemOf(u) === 'Erde' || E.elemOf(u) === 'Eis/Wasser') healSide(st, k, 1);
    } else if (loc.id === 'opferstein') {
      s.hp -= chk.hpCost; draw(st, k, 1);
      log(st, 'Opferstein: ' + s.name + ' zahlt ' + chk.hpCost + ' Leben und zieht 1 Karte.');
    } else if (loc.id === 'bergschmiede') {
      var u2 = s.board.filter(function (x) { return x.uid === tgtUid; })[0] ||
               s.board.filter(function (x) { return E.elemOf(x) === 'Stahl' || E.equipsOn(s, x.uid).length; })[0] || s.board[0];
      s.ash -= 1; u2.ta = (u2.ta || 0) + 1; u2.td = (u2.td || 0) + 1;
      log(st, 'Feldschmiede: ' + C[u2.id].name + ' erhält +1/+1 bis Zugende.');
    } else if (loc.id === 'knochenaltar') {
      s.hp -= 1;
      var hasUnd = s.board.some(function (u) { return E.subOf(u) === 'untoter'; });
      var gain = hasUnd ? 2 : 1;
      s.ash += gain;
      log(st, 'Knochenaltar: ' + s.name + ' zahlt 1 Leben und erhält +' + gain + ' Asche.');
    } else if (loc.id === 'hexenkreis') {
      s.ash -= 1; draw(st, k, 1);
      if (s.board.length && s.board.some(function (u) { var el = E.elemOf(u); return el === 'Luft' || el === 'Erde'; })) s.board[0].td = (s.board[0].td || 0) + 1;
      log(st, 'Baumkreis: ' + s.name + ' zahlt 1 Asche und zieht 1 Karte.');
    } else if (loc.id === 'hafenhandel') {
      s.ash -= 1; draw(st, k, 1);
      if (s.board.some(function (u) { return E.elemOf(u) === 'Stahl'; })) s.ash += 1;
      log(st, 'Hafenhandel: ' + s.name + ' zieht 1 Karte.');
    } else if (loc.id === 'wilder_wal_ort') {
      s.hp -= 1;
      var g2 = s.board.some(function (u) { return E.elemOf(u) === 'Schatten'; }) ? 2 : 1;
      s.ash += g2;
      log(st, 'Würfeltisch im Wal: ' + s.name + ' zahlt 1 Leben und erhält +' + g2 + ' Asche.');
    }
    check(st);
    return { ok: true };
  };

  /* ---------- Zug-Phasen ---------- */
  E.startTurn = function (st, k) {
    var s = st[k];
    st.active = k; st.phase = 'start';
    if (k === 'p') st.turn++;
    s.played = 0; s.fireUsed = false; s.locUsed = false; s.holdUsed = false; s.boneAshUsed = false;
    s.maxAsh = Math.min(ASH_MAX, s.maxAsh + 1);
    s.ash = s.maxAsh + (k === 'p' && st.turn === 1 && st.talent === 'erbe' ? 1 : 0) + (k === 'e' && st.turn === 1 && st.difficulty === 'schwer' && (st.regionIdx >= 1 || st.isElite || st.isBoss) ? 1 : 0);
    // Wille regeneriert +1 (max 5)
    s.will = Math.min(WILL_MAX, s.will + 1);
    log(st, '— Zug ' + st.turn + ': ' + s.name + ' (Asche ' + s.ash + ', Wille ' + s.will + ') —');
    // Korruption Schwelle 6
    if (s.corr >= CORR_MAX) {
      s.hp -= 2; s.corr = 4;
      log(st, 'Korruption 6! ' + s.name + ' verliert 2 Leben (Korruption sinkt auf 4).');
    }
    // Schuld
    if (s.debt > 0) {
      s.hp -= s.debt;
      log(st, s.name + ' zahlt Schuld: −' + s.debt + ' Leben.');
      s.debt = Math.max(0, s.debt - 1);
    }
    // Pfand-Zins (Zahlhaus)
    if (s.pfandDue > 0) {
      var due = s.pfandDue; s.pfandDue = 0;
      if (s.ash >= due) { s.ash -= due; log(st, s.name + ' zahlt Pfand-Zins (−' + due + ' Asche).'); }
      else { s.hp -= 2 * due; log(st, s.name + ' kann Pfand-Zins nicht zahlen (−' + (2 * due) + ' Leben).'); }
    }
    // Ortswirkung: Dorfhilfe / Obsidianufer / Ratskammer
    if (st.loc && st.loc.id === 'dorfhilfe' && s.board.length >= 2) healSide(st, k, 1);
    if (st.loc && st.loc.id === 'obsidianufer' && s.board.some(function (u) { var el = E.elemOf(u); return el === 'Luft' || el === 'Eis/Wasser'; })) healSide(st, k, 1);
    if (st.loc && st.loc.id === 'ratskammer_ort' && s.board.length >= 2) {
      var bestR = s.board.slice().sort(function (a, b) { return E.stat(b, s, st).atk - E.stat(a, s, st).atk; })[0];
      if (bestR) { bestR.ta = (bestR.ta || 0) + 1; log(st, 'Ratskammer: ' + C[bestR.id].name + ' erhält +1/+0 bis Zugende.'); }
    }
    if (st.turn >= 16) { var fat = st.turn - 15; s.hp -= fat; log(st, 'Ermüdung (Runde ' + st.turn + '): ' + s.name + ' −' + fat + ' Leben.'); }
    check(st);
    if (st.over) return;
    // Board auffrischen & Wort auslösen
    s.board.forEach(function (i) {
      i.moved = false; i.dmg = 0; i.fresh = false; i.ta = 0; i.td = 0; i.tmpKw = []; i.soldUsed = false; i.vTurn = 0; i.holdDecay = false;
      if (i.sbImmune) i.sbImmune = 0;
      if (i.frozen) { i.frozen = 0; i.exhausted = true; } else { i.exhausted = false; }
      if (i.charmed) i.charmed = 0;
      if (E.hasKw(i, 'wort', s, st) && C[i.id].onWort) {
        log(st, 'Wort wirkt: ' + C[i.id].name + '.');
        runFx(st, k, C[i.id].onWort, { inst: i });
      }
    });
    if (!(k === 'p' && st.turn === 1)) draw(st, k, 1);
    // Boss- & Elite-Sonderregeln zu Beginn des Gegnerzuges
    if (k === 'e' && st.specialRule) {
      var sr = st.specialRule.id;
      if (sr === 'morhild_erhebung' && st.turn > 0 && st.turn % 3 === 0 && s.board.length < BOARD_MAX) {
        var ixM = s.discard.findIndex(function (c) { return C[c.id] && C[c.id].type === 'person'; });
        if (ixM >= 0) {
          var rc = s.discard.splice(ixM, 1)[0];
          var raised = { uid: 'rz' + (st.uidn++), id: rc.id, lvl: rc.lvl || 0, dmg: 0, fresh: true, exhausted: false, verfall: 0, origOwner: 'e', row: 'front' };
          raised.dmg = Math.max(0, E.stat(raised, s, st).def - 1);
          s.board.push(raised);
          log(st, 'Boss-Regel (Knochenruf): Morhild erhebt ' + C[rc.id].name + ' mit 1 Stand aus ihrer Ablage!');
        }
      } else if (sr === 'hella_nebelspiegel' && st.turn > 0 && st.turn % 2 === 0) {
        var readyP = st.p.board.filter(function (u) { return !u.frozen && !u.exhausted; })[0];
        if (readyP) { readyP.frozen = 1; readyP.exhausted = true; log(st, 'Boss-Regel (Nebelspiegel): Hella legt Frost auf ' + C[readyP.id].name + '!'); }
        else { draw(st, 'e', 1); log(st, 'Boss-Regel (Nebelspiegel): Hella zieht 1 Karte.'); }
      } else if (sr === 'brem_zins' && st.turn > 0 && st.turn % 2 === 0) {
        st.p.debt += 1; s.ash += 1;
        log(st, 'Boss-Regel (Zinsfälligkeit): Ihr erhaltet Schuld 1; Brem erhält +1 Asche.');
      } else if (sr === 'vaelis_blutkreis' && st.turn > 0 && st.turn % 3 === 0 && s.board.length >= 2) {
        var weak = s.board.slice().sort(function (a, b) { return E.stat(a, s, st).atk - E.stat(b, s, st).atk; })[0];
        if (weak) {
          s.board.splice(s.board.indexOf(weak), 1);
          detachEquips(st, 'e', weak.uid);
          var spId = C.blutdiener_kult ? 'blutdiener_kult' : 'gruftzombie';
          s.board.push({ uid: 'bk' + (st.uidn++), id: spId, lvl: 0, dmg: 0, fresh: false, exhausted: false, verfall: 0, origOwner: 'e', row: 'front' });
          log(st, 'Boss-Regel (Blutkreis): Vaelis opfert ' + C[weak.id].name + ' und ruft einen ' + C[spId].name + '!');
        }
      } else if (sr === 'elite_vorhut' && st.turn === 1) {
        s.ash += 1; draw(st, 'e', 1);
        log(st, 'Elite-Regel (Vorhut): ' + s.name + ' beginnt mit +1 Asche und +1 Karte.');
      } else if (sr === 'elite_schleier' && st.turn > 0 && st.turn % 3 === 0 && s.board.length) {
        s.board[0].tmpKw = (s.board[0].tmpKw || []).concat(['schleier']);
        log(st, 'Elite-Regel (Schattenmantel): ' + C[s.board[0].id].name + ' erhält Schleier bis Zugende.');
      } else if (sr === 'elite_schuld' && st.turn > 0 && st.turn % 2 === 0) {
        st.p.debt += 1;
        log(st, 'Elite-Regel (Zinsdruck): Ihr erhaltet Schuld 1.');
      }
    }
    st.phase = 'main';
    check(st);
  };

  E.endTurn = function (st, k) {
    var s = st[k], o = st[opp(k)];
    st.phase = 'end';
    // Verführte Wesen kehren erschöpft zurück
    s.board.slice().forEach(function (i) {
      if (i.seducedReturn) {
        var retSide = st[i.seducedReturn];
        s.board.splice(s.board.indexOf(i), 1);
        delete i.seducedReturn; i.exhausted = true; i.tmpKw = [];
        if (retSide.board.length < BOARD_MAX) retSide.board.push(i);
        else retSide.discard.push({ uid: i.uid, id: i.id, lvl: i.lvl || 0 });
        log(st, C[i.id].name + ' kehrt erschöpft zurück.');
      }
    });
    // Seelenbann läuft ab
    s.board.slice().forEach(function (i) {
      if (i.sb) {
        if (i.sbTurns > 0) { i.sbTurns--; }
        else {
          var orig = st[i.origOwner || opp(k)];
          s.board.splice(s.board.indexOf(i), 1);
          i.sb = 0; i.exhausted = true; i.sbImmune = 1;
          if (orig.board.length < BOARD_MAX) orig.board.push(i);
          else orig.discard.push({ uid: i.uid, id: i.id, lvl: i.lvl || 0 });
          log(st, 'Seelenbann endet: ' + C[i.id].name + ' kehrt erschöpft zurück.');
        }
      }
    });
    // Grabsold (automatischer Verfall am Zugende)
    s.board.slice().forEach(function (i) {
      if (i.grabsold && !i.holdDecay) {
        applyVerfall(st, i, k, 1, k);
      }
      i.dmg = 0; i.ta = 0; i.td = 0; i.tmpKw = []; i.vTurn = 0;
    });
    o.board.forEach(function (i) { i.dmg = 0; i.vTurn = 0; });
    check(st);
  };

  /* ---------- Kampf (Angriff & Block) ---------- */
  E.canAttack = function (st, k, i) {
    var s = st[k];
    return !i.fresh && !i.exhausted && !i.charmed && E.rowAllowsAttack(st, k, i) && E.stat(i, s, st).atk > 0;
  };
  E.canBlock = function (st, defKey, blocker, attacker) {
    var dSide = st[defKey], aSide = st[opp(defKey)];
    if (blocker.exhausted || E.rowOf(blocker) === 'back') return false;
    if (E.hasKw(attacker, 'schleier', aSide, st)) return false;
    if (E.hasKw(attacker, 'schweben', aSide, st)) {
      if (!E.hasKw(blocker, 'schweben', dSide, st) && !E.hasKw(blocker, 'fernsicht', dSide, st)) return false;
    }
    return true;
  };

  E.resolveAttack = function (st, atkKey, atkUids, blockMap, combatTargets) {
    var aSide = st[atkKey], dKey = opp(atkKey), dSide = st[dKey];
    var attackers = atkUids.map(function (u) { return aSide.board.filter(function (i) { return i.uid === u; })[0]; }).filter(function (i) { return i && E.rowAllowsAttack(st, atkKey, i); });
    if (!attackers.length) return;
    st.phase = 'combat';
    // Geleit auslösen
    attackers.forEach(function (A) {
      A._attacking = true;
      if (E.hasKw(A, 'geleit', aSide, st)) {
        var mate = aSide.board.filter(function (m) { return m.uid !== A.uid; })[0];
        if (mate) { mate.ta = (mate.ta || 0) + 1; log(st, 'Geleit: ' + C[mate.id].name + ' erhält +1/+0.'); }
      }
      if (!E.hasKw(A, 'wacht', aSide, st)) A.exhausted = true;
    });
    var unblockedDmg = 0, unblockedCount = 0;
    attackers.forEach(function (A) {
      var bUid = blockMap && blockMap[A.uid];
      var B = bUid ? dSide.board.filter(function (i) { return i.uid === bUid; })[0] : null;
      if (B && !E.canBlock(st, dKey, B, A)) B = null;
      var aStat = E.stat(A, aSide, st);
      if (B) {
        var bStat = E.stat(B, dSide, st);
        var aFirst = E.hasKw(A, 'vorgriff', aSide, st), bFirst = E.hasKw(B, 'vorgriff', dSide, st);
        var aPower = aStat.atk, bPower = bStat.atk;
        // Element-Reaktionen im Kampf (alle 9 Elemente)
        var elA = E.elemOf(A), elB = E.elemOf(B);
        if (elA === 'Feuer' && elB === 'Eis/Wasser') { aPower += 1; if (B.frozen) B.frozen = 0; log(st, 'Element-Reaktion (Schmelze): Feuer +1 Schaden gegen Eis/Wasser.'); }
        if (elB === 'Feuer' && elA === 'Eis/Wasser') { bPower += 1; if (A.frozen) A.frozen = 0; log(st, 'Element-Reaktion (Schmelze): Feuer +1 Schaden gegen Eis/Wasser.'); }
        if (elA === 'Eis/Wasser' && elB === 'Feuer') { B.ta = (B.ta || 0) - 1; bPower = Math.max(0, bPower - 1); log(st, 'Element-Reaktion (Schmelze): Eis/Wasser dämpft Feuer (−1 Druck).'); }
        if (elB === 'Eis/Wasser' && elA === 'Feuer') { A.ta = (A.ta || 0) - 1; aPower = Math.max(0, aPower - 1); log(st, 'Element-Reaktion (Schmelze): Eis/Wasser dämpft Feuer (−1 Druck).'); }
        if (elA === 'Licht' && elB === 'Verderbnis') { aPower += 1; B._lightHit = true; log(st, 'Element-Reaktion (Läuterung): Licht +1 Schaden & Bann gegen Verderbnis.'); }
        if (elB === 'Licht' && elA === 'Verderbnis') { bPower += 1; A._lightHit = true; log(st, 'Element-Reaktion (Läuterung): Licht +1 Schaden & Bann gegen Verderbnis.'); }
        if (elA === 'Verderbnis' && elB === 'Licht') { addCorr(st, dKey, 1); log(st, 'Element-Reaktion (Läuterung): Verderbnis gegen Licht (+1 Korruption).'); }
        if (elB === 'Verderbnis' && elA === 'Licht') { addCorr(st, atkKey, 1); log(st, 'Element-Reaktion (Läuterung): Verderbnis gegen Licht (+1 Korruption).'); }
        if (elA === 'Luft' && elB === 'Erde') { aPower += 1; log(st, 'Element-Reaktion (Böe & Boden): Luft überfliegt Erde (+1/+0).'); }
        if (elB === 'Erde' && elA === 'Luft') { B.td = (B.td || 0) + 1; bStat.def += 1; log(st, 'Element-Reaktion (Böe & Boden): Erde verankert gegen Luft (+0/+1).'); }
        if (elA === 'Stahl' && elB === 'Schatten') { aPower += 1; log(st, 'Element-Reaktion (Klinge & Trug): Stahl bricht Schatten (+1 Schaden).'); }
        if (elB === 'Stahl' && elA === 'Schatten') { bPower += 1; log(st, 'Element-Reaktion (Klinge & Trug): Stahl bricht Schatten (+1 Schaden).'); }
        if (elA === 'Schatten' && elB === 'Stahl') { dSide.hp -= 1; log(st, 'Element-Reaktion (Klinge & Trug): Schatten sticht durch Stahl (−1 Leben).'); }
        if (elB === 'Schatten' && elA === 'Stahl') { aSide.hp -= 1; log(st, 'Element-Reaktion (Klinge & Trug): Schatten sticht durch Stahl (−1 Leben).'); }
        if (elA === 'Blut' && elB === 'Stahl') { aPower += 1; log(st, 'Element-Reaktion (Blutzoll): Blut durchdringt Stahl (+1 Schaden).'); }
        if (elB === 'Blut' && elA === 'Stahl') { bPower += 1; log(st, 'Element-Reaktion (Blutzoll): Blut durchdringt Stahl (+1 Schaden).'); }
        if (elA === 'Licht' && elB === 'Blut') { healSide(st, atkKey, 1); log(st, 'Element-Reaktion (Blutzoll): Licht heilt gegen Blut (+1 Leben).'); }
        if (elB === 'Licht' && elA === 'Blut') { healSide(st, dKey, 1); log(st, 'Element-Reaktion (Blutzoll): Licht heilt gegen Blut (+1 Leben).'); }
        var aZehr = E.hasKw(A, 'zehrung', aSide, st), bZehr = E.hasKw(B, 'zehrung', dSide, st);
        var aSiech = E.hasKw(A, 'siechtum', aSide, st), bSiech = E.hasKw(B, 'siechtum', dSide, st);
        var aDurch = E.hasKw(A, 'durchbruch', aSide, st);
        log(st, C[B.id].name + ' blockt ' + C[A.id].name + '.');
        var bRem = bStat.def - (B.dmg || 0);
        if (aFirst && !bFirst) {
          B.dmg = (B.dmg || 0) + aPower;
          if (aSiech && aPower > 0) B._lethal = true;
          if (aZehr && aPower > 0) healSide(st, atkKey, aPower);
          if (aDurch && aPower > bRem) { var ov = aPower - bRem; dSide.hp -= ov; log(st, 'Durchbruch: ' + dSide.name + ' −' + ov + ' Leben.'); }
          var bDiesEarly = !E.hasKw(B, 'unantastbar', dSide, st) && (B._lethal || B.dmg >= bStat.def);
          if (!bDiesEarly) {
            A.dmg = (A.dmg || 0) + bPower;
            if (bSiech && bPower > 0) A._lethal = true;
            if (bZehr && bPower > 0) healSide(st, dKey, bPower);
          } else {
            log(st, 'Vorgriff: ' + C[B.id].name + ' fällt, bevor es zurückschlägt!');
          }
        } else if (bFirst && !aFirst) {
          A.dmg = (A.dmg || 0) + bPower;
          if (bSiech && bPower > 0) A._lethal = true;
          if (bZehr && bPower > 0) healSide(st, dKey, bPower);
          var aDiesEarly = !E.hasKw(A, 'unantastbar', aSide, st) && (A._lethal || A.dmg >= aStat.def);
          if (!aDiesEarly) {
            B.dmg = (B.dmg || 0) + aPower;
            if (aSiech && aPower > 0) B._lethal = true;
            if (aZehr && aPower > 0) healSide(st, atkKey, aPower);
            if (aDurch && aPower > bRem) { var ov2 = aPower - bRem; dSide.hp -= ov2; log(st, 'Durchbruch: ' + dSide.name + ' −' + ov2 + ' Leben.'); }
          }
        } else {
          B.dmg = (B.dmg || 0) + aPower;
          A.dmg = (A.dmg || 0) + bPower;
          if (aSiech && aPower > 0) B._lethal = true;
          if (bSiech && bPower > 0) A._lethal = true;
          if (aZehr && aPower > 0) healSide(st, atkKey, aPower);
          if (bZehr && bPower > 0) healSide(st, dKey, bPower);
          if (aDurch && aPower > bRem) { var ov3 = aPower - bRem; dSide.hp -= ov3; log(st, 'Durchbruch: ' + dSide.name + ' −' + ov3 + ' Leben.'); }
        }
      } else {
        var combatUid = combatTargets && combatTargets[A.uid];
        var combatUnit = combatUid ? dSide.board.filter(function (x) { return x.uid === combatUid; })[0] : null;
        if (combatUnit && E.canCombatTarget(st, dKey, combatUnit)) {
          combatUnit.dmg = (combatUnit.dmg || 0) + aStat.atk;
          if (E.hasKw(A, 'siechtum', aSide, st) && aStat.atk > 0) combatUnit._lethal = true;
          log(st, C[A.id].name + ' fügt ' + C[combatUnit.id].name + ' ' + aStat.atk + ' Kampfschaden zu.');
        } else {
          unblockedDmg += aStat.atk; unblockedCount++;
        }
        if (E.hasKw(A, 'zehrung', aSide, st) && aStat.atk > 0) healSide(st, atkKey, aStat.atk);
      }
      A._attacking = false;
      if (E.hasKw(A, 'vorstoss', aSide, st) && E.rowOf(A) === 'front') {
        A._vorstossBack = true;
      }
    });
    if (unblockedDmg > 0) {
      dSide.hp -= unblockedDmg;
      log(st, dSide.name + ' verliert ' + unblockedDmg + ' Leben durch ' + unblockedCount + ' Angriff(e).');
      if (atkKey === 'e' && st.specialRule && st.specialRule.id === 'elite_blutzoll') {
        healSide(st, 'e', unblockedCount);
      }
    }
    removeDead(st);
    aSide.board.forEach(function (u) {
      if (u._vorstossBack) {
        delete u._vorstossBack;
        u.row = 'back';
        log(st, 'Vorstoß: ' + C[u.id].name + ' weicht in die Hinterreihe aus.');
      }
    });
    st.phase = 'main';
    check(st);
  };

  /* ---------- KI (für Gegner & Bot-Simulation) ---------- */
  function aiQ(st, k) {
    if (k === 'p') return 2; // Kompetenter Spieler-Bot für Balance-Simulation
    if (st.difficulty === 'leicht') return 0;
    if (st.difficulty === 'schwer') return 3;
    return 2; // normal = kluge KI
  }

  E.aiPickTarget = function (st, k, inst) {
    var pool = E.validTargets(st, k, inst);
    if (!pool.length) return null;
    var b = C[inst.id], side = b.tgt === 'own' ? st[k] : st[opp(k)], q = aiQ(st, k);
    return pool.slice().sort(function (a, c) {
      var sa = E.stat(a, side, st), sc = E.stat(c, side, st);
      if (b.id === 'seelenbann_card') {
        var oa = (E.subOf(a) === 'mensch' && !a.verfall && sa.atk <= 3) ? 10 + sa.atk : -5;
        var oc = (E.subOf(c) === 'mensch' && !c.verfall && sc.atk <= 3) ? 10 + sc.atk : -5;
        return oc - oa;
      }
      if (q >= 2 && b.tgt === 'enemy' && b.n) {
        var remA = sa.def - (a.dmg || 0), remC = sc.def - (c.dmg || 0);
        var killA = remA <= b.n ? (12 + sa.atk * 2.5 + (E.hasKw(a, 'zehrung', side, st) ? 3 : 0)) : (sa.atk * 1.5);
        var killC = remC <= b.n ? (12 + sc.atk * 2.5 + (E.hasKw(c, 'zehrung', side, st) ? 3 : 0)) : (sc.atk * 1.5);
        return killC - killA;
      }
      if (q >= 2 && b.tgt === 'own') {
        var va = sa.atk * 1.5 + sa.def + (E.hasKw(a, 'zehrung', side, st) || E.hasKw(a, 'vorgriff', side, st) ? 3 : 0);
        var vc = sc.atk * 1.5 + sc.def + (E.hasKw(c, 'zehrung', side, st) || E.hasKw(c, 'vorgriff', side, st) ? 3 : 0);
        return vc - va;
      }
      return (sc.atk * 2 + sc.def) - (sa.atk * 2 + sa.def);
    })[0].uid;
  };

  E.aiReact = function (st, k, ctx) {
    var q = aiQ(st, k);
    if (q < 2 || st.over) return 0;
    var s = st[k], o = st[opp(k)], played = 0;
    var fasts = s.hand.filter(function (i) { return E.isFast(i) && E.canPlay(st, k, i).ok; });
    if (!fasts.length) return 0;
    var atkUids = (ctx && ctx.atkUids) || [];
    var incDmg = atkUids.reduce(function (sum, u) {
      var unit = o.board.filter(function (x) { return x.uid === u; })[0];
      return sum + (unit ? E.stat(unit, o, st).atk : 0);
    }, 0);
    fasts.sort(function (a, b) {
      function sc(i) {
        var c = C[i.id];
        if ((c.id === 'wein' || c.id === 'brot_dach') && (s.hp <= 12 || incDmg >= s.hp - 3)) return 25;
        if (c.id === 'steinhaut' && s.board.some(function (u) { return !u.exhausted && E.rowOf(u) === 'front'; }) && incDmg >= 3) return 22;
        if (c.id === 'rueckenwind' && s.board.length && incDmg >= 3) return 18;
        if (c.id === 'blutschwur' && s.hp > 8 && s.board.length) return 16;
        if (c.tgt === 'enemy' && atkUids.length) return 20;
        if (c.id === 'kreditbrief' && s.hand.length <= 5) return 10;
        return 4;
      }
      return sc(b) - sc(a);
    });
    var pick = fasts[0];
    if (pick) {
      var b = C[pick.id], tgt = null;
      if (b.tgt === 'own' && s.board.length) {
        var frontBlk = s.board.filter(function (u) { return !u.exhausted && E.rowOf(u) === 'front'; });
        tgt = (frontBlk[0] || s.board[0]).uid;
      } else if (b.tgt === 'enemy') {
        tgt = atkUids[0] || E.aiPickTarget(st, k, pick);
      }
      if (!b.tgt || tgt) {
        var res = E.playCard(st, k, pick.uid, tgt);
        if (res.ok) played++;
      }
    }
    return played;
  };

  E.aiPlayAll = function (st, k) {
    var s = st[k], o = st[opp(k)], q = aiQ(st, k), guard = 0;
    E.aiArrangeRows(st, k);
    if (q >= 2) {
      s.board.forEach(function (u) {
        if (E.rowOf(u) === 'back' && !u.fresh && !u.exhausted && !E.isRanged(st, k, u) && !E.hasKw(u, 'deckung', s, st) && !E.hasKw(u, 'weglos', s, st)) {
          if (s.board.filter(function (x) { return E.rowOf(x) === 'front'; }).length < 4) E.moveRow(st, k, u.uid, 'front');
        }
      });
    }
    var holdFastUid = null;
    if (q >= 2 && o.board.length >= 2) {
      var reactCand = s.hand.filter(function (i) {
        var b = C[i.id];
        return b.type === 'geruecht' && (b.id === 'steinhaut' || b.id === 'rueckenwind' || b.id === 'wein') && (b.cost || 1) <= 1;
      })[0];
      if (reactCand) holdFastUid = reactCand.uid;
    }
    while (guard++ < 14 && !st.over) {
      var freeEq = s.equips.filter(function (eq) { return !eq.bearer && s.ash >= E.stat(eq).eqCost; })[0];
      if (freeEq && s.board.length) {
        var eqSet = C[freeEq.id].eqSet;
        var bestU = s.board.slice().sort(function (a, b) {
          var sa = E.stat(a, s, st), sb = E.stat(b, s, st);
          var setA = eqSet && E.equipsOn(s, a.uid).some(function (x) { return C[x.id].eqSet === eqSet; }) ? 6 : 0;
          var setB = eqSet && E.equipsOn(s, b.uid).some(function (x) { return C[x.id].eqSet === eqSet; }) ? 6 : 0;
          return (sb.def + sb.atk * (q >= 2 ? 1.2 : 0) + setB) - (sa.def + sa.atk * (q >= 2 ? 1.2 : 0) + setA);
        })[0];
        if (E.equipTo(st, k, freeEq.uid, bestU.uid).ok) continue;
      }
      var best = null, bestSc = -999;
      s.hand.forEach(function (i) {
        if (holdFastUid && i.uid === holdFastUid && s.ash <= 2 && s.hp > 10) return;
        var chk = E.canPlay(st, k, i);
        if (!chk.ok) return;
        var b = C[i.id], sc = chk.cost * 2 + (b.rar || 1);
        if (b.type === 'person') sc += 4;
        if (b.type === 'ausruestung' && !s.board.length) sc -= 5;
        if (q >= 2) {
          if (E.hasKw(i, 'pfand', s, st) && s.hand.length >= 2) sc += 5;
          if (E.hasKw(i, 'vertrag', s, st) && s.played >= 1) sc += 4;
          if (E.hasKw(i, 'hingabe', s, st) && s.hp <= 6) sc -= 12;
          if (b.tgt === 'enemy' && b.n && o.board.length) {
            var canKill = o.board.some(function (u) { var su = E.stat(u, o, st); return (su.def - (u.dmg || 0)) <= b.n && su.atk >= 2; });
            if (canKill) sc += 6;
          }
          if (E.hasKw(i, 'schildwall', s, st) && s.board.some(function (u) { return E.rowOf(u) === 'back'; })) sc += 3;
          if (E.hasKw(i, 'flanke', s, st) && s.board.some(function (u) { return E.rowOf(u) === 'back'; })) sc += 2.5;
          if (E.hasKw(i, 'deckung', s, st) && s.board.some(function (u) { return E.rowOf(u) === 'front'; })) sc += 2.5;
        }
        if ((b.id === 'wein' || b.id === 'brot_dach') && s.hp >= START_HP + 3) sc -= 4;
        if (sc > bestSc) { bestSc = sc; best = i; }
      });
      if (!best) break;
      var tgt = C[best.id].tgt ? E.aiPickTarget(st, k, best) : null;
      var res = E.playCard(st, k, best.uid, tgt, C[best.id].type === 'person' ? E.aiRowFor(st, k, best) : null);
      if (!res.ok) break;
    }
    s.board.forEach(function (u) {
      if (s.ash >= 1 && E.hasKw(u, 'sold', s, st) && !u.soldUsed && E.canAttack(st, k, u)) {
        E.activateSold(st, k, u.uid);
      }
    });
    if (E.canTriggerLoc(st, k).ok && st.loc) {
      var lid = st.loc.id;
      if (lid === 'bergschmiede' || lid === 'dorfbrunnen' || lid === 'hexenkreis' || lid === 'hafenhandel') E.triggerLoc(st, k);
      else if ((lid === 'opferstein' || lid === 'knochenaltar' || lid === 'wilder_wal_ort') && s.hp > (q >= 2 ? 7 : 9) && (s.hand.length < 5 || q >= 2)) E.triggerLoc(st, k);
    }
  };

  E.aiChooseAttackers = function (st, k, aggr) {
    var aSide = st[k], dSide = st[opp(k)], q = aiQ(st, k);
    var ready = aSide.board.filter(function (i) { return E.canAttack(st, k, i); });
    if (!ready.length) return [];
    var dBlockers = dSide.board.filter(function (i) { return !i.exhausted && E.rowOf(i) === 'front'; });
    var maxBlkAtk = dBlockers.reduce(function (m, b) { return Math.max(m, E.stat(b, dSide, st).atk); }, 0);
    var maxBlkDef = dBlockers.reduce(function (m, b) { return Math.max(m, E.stat(b, dSide, st).def); }, 0);
    var totalReady = ready.reduce(function (sum, a) { return sum + E.stat(a, aSide, st).atk; }, 0);

    var unblockableDmg = ready.reduce(function (sum, a) {
      var canBeBlk = dBlockers.some(function (b) { return E.canBlock(st, opp(k), b, a); });
      return sum + (canBeBlk ? 0 : E.stat(a, aSide, st).atk);
    }, 0);
    if (unblockableDmg >= dSide.hp || totalReady >= dSide.hp) return ready.map(function (i) { return i.uid; });
    if (q >= 2) {
      var sortedPow = ready.map(function (a) { return E.stat(a, aSide, st).atk; }).sort(function (a, b) { return b - a; });
      var excess = sortedPow.slice(dBlockers.length).reduce(function (s, v) { return s + v; }, 0);
      if (excess >= dSide.hp || (dSide.hp <= 6 && excess >= dSide.hp - 2)) return ready.map(function (i) { return i.uid; });
    }

    var holdBackUids = {};
    if (q >= 2) {
      var oppThreat = dSide.board.filter(function (u) { return !u.frozen && !u.charmed; })
        .reduce(function (sum, u) { return sum + E.stat(u, dSide, st).atk; }, 0);
      if (oppThreat >= Math.max(6, Math.floor(aSide.hp * 0.42))) {
        var frontHold = ready.filter(function (u) {
          return E.rowOf(u) === 'front' && !E.hasKw(u, 'wacht', aSide, st) && !E.hasKw(u, 'schleier', aSide, st) && !E.hasKw(u, 'vorstoss', aSide, st);
        }).sort(function (a, b) {
          var sa = E.stat(a, aSide, st), sb = E.stat(b, aSide, st);
          var scoreA = sa.def * 2 - sa.atk * 0.5 + (E.hasKw(a, 'schildwall', aSide, st) ? 4 : 0) + (E.hasKw(a, 'siechtum', aSide, st) ? 3 : 0);
          var scoreB = sb.def * 2 - sb.atk * 0.5 + (E.hasKw(b, 'schildwall', aSide, st) ? 4 : 0) + (E.hasKw(b, 'siechtum', aSide, st) ? 3 : 0);
          return scoreB - scoreA;
        });
        var holdCount = oppThreat >= aSide.hp - 3 ? 2 : 1;
        for (var h = 0; h < Math.min(holdCount, frontHold.length); h++) holdBackUids[frontHold[h].uid] = true;
      }
    }

    return ready.filter(function (a) {
      if (holdBackUids[a.uid]) return false;
      var sa = E.stat(a, aSide, st);
      if (E.hasKw(a, 'schleier', aSide, st) || E.hasKw(a, 'wacht', aSide, st) || E.hasKw(a, 'unantastbar', aSide, st)) return true;
      if (E.hasKw(a, 'schweben', aSide, st) && !dBlockers.some(function (b) { return E.hasKw(b, 'schweben', dSide, st) || E.hasKw(b, 'fernsicht', dSide, st); })) return true;
      if (!dBlockers.length) return true;
      if (sa.def > maxBlkAtk) return true;
      if (E.hasKw(a, 'vorgriff', aSide, st) && sa.atk >= maxBlkDef) return true;
      if (q >= 2) {
        if (E.hasKw(a, 'unterwandert', aSide, st) || E.hasKw(a, 'siechtum', aSide, st) || E.hasKw(a, 'vorstoss', aSide, st)) return true;
        if (sa.atk < maxBlkDef && sa.def <= maxBlkAtk) return dSide.hp <= 8 && aggr >= 0.6;
        return sa.atk >= maxBlkDef || aggr >= 0.7;
      }
      return aggr >= 0.65 || (sa.atk >= maxBlkAtk && aggr >= 0.45);
    }).map(function (i) { return i.uid; });
  };

  E.aiChooseBlocks = function (st, defKey, atkUids) {
    var dSide = st[defKey], aSide = st[opp(defKey)], q = aiQ(st, defKey);
    var atks = atkUids.map(function (u) { return aSide.board.filter(function (i) { return i.uid === u; })[0]; }).filter(Boolean);
    atks.sort(function (a, b) {
      var sa = E.stat(a, aSide, st), sb = E.stat(b, aSide, st);
      var pa = sa.atk + (E.hasKw(a, 'zehrung', aSide, st) ? 1.5 : 0) + (E.hasKw(a, 'durchbruch', aSide, st) ? 1 : 0);
      var pb = sb.atk + (E.hasKw(b, 'zehrung', aSide, st) ? 1.5 : 0) + (E.hasKw(b, 'durchbruch', aSide, st) ? 1 : 0);
      return pb - pa;
    });
    var avail = dSide.board.filter(function (i) { return !i.exhausted && E.rowOf(i) === 'front'; });
    var map = {}, used = {};
    var incDmg = atks.reduce(function (s, a) { return s + E.stat(a, aSide, st).atk; }, 0);
    var lethal = incDmg >= dSide.hp || (q >= 2 && dSide.hp - incDmg <= 4);

    function blockScore(B, A) {
      var sa = E.stat(A, aSide, st), sb = E.stat(B, dSide, st);
      var aFirst = E.hasKw(A, 'vorgriff', aSide, st), bFirst = E.hasKw(B, 'vorgriff', dSide, st);
      var aSiech = E.hasKw(A, 'siechtum', aSide, st), bSiech = E.hasKw(B, 'siechtum', dSide, st);
      var bKillsA = (sb.atk >= sa.def || (bSiech && sb.atk > 0)) && !E.hasKw(A, 'unantastbar', aSide, st);
      var aKillsB = (sa.atk >= sb.def || (aSiech && sa.atk > 0)) && !E.hasKw(B, 'unantastbar', dSide, st);
      if (bFirst && !aFirst && bKillsA) aKillsB = false;
      if (aFirst && !bFirst && aKillsB) bKillsA = false;
      var sc = 0;
      if (!aKillsB && bKillsA) sc += 18 + sa.atk;
      else if (!aKillsB) sc += 10 + sa.atk * 0.8;
      else if (bKillsA) {
        var valA = (C[A.id].cost || 1) * 1.5 + sa.atk, valB = (C[B.id].cost || 1) * 1.5 + sb.atk;
        sc += 4 + (valA - valB);
      } else {
        sc += (lethal ? 6 : -4) - (C[B.id].cost || 1);
      }
      if (E.hasKw(B, 'unterwandert', dSide, st) && aKillsB) sc += 4;
      if (E.hasKw(A, 'zehrung', aSide, st) && bKillsA) sc += 2.5;
      if (E.hasKw(A, 'durchbruch', aSide, st)) sc += Math.min(sb.def, sa.atk) * 0.5;
      var elA = E.elemOf(A), elB = E.elemOf(B);
      if ((elB === 'Feuer' && elA === 'Eis/Wasser') || (elB === 'Licht' && (elA === 'Verderbnis' || elA === 'Blut')) ||
          (elB === 'Stahl' && elA === 'Schatten') || (elB === 'Blut' && elA === 'Stahl')) sc += 2;
      return sc;
    }

    atks.forEach(function (A) {
      var sa = E.stat(A, aSide, st);
      var cands = avail.filter(function (B) { return !used[B.uid] && E.canBlock(st, defKey, B, A); });
      if (!cands.length) return;
      if (q >= 2) {
        cands.sort(function (x, y) { return blockScore(y, A) - blockScore(x, A); });
        var bestB = cands[0], bestSc = blockScore(bestB, A);
        if (lethal || bestSc >= 3 || sa.atk >= 4) {
          map[A.uid] = bestB.uid; used[bestB.uid] = true;
          incDmg -= sa.atk;
          lethal = incDmg >= dSide.hp || (dSide.hp - incDmg <= 4);
        }
      } else {
        cands.sort(function (x, y) {
          var sx = E.stat(x, dSide, st), sy = E.stat(y, dSide, st);
          var xSurv = sx.def > sa.atk ? 1 : 0, ySurv = sy.def > sa.atk ? 1 : 0;
          var xKill = sx.atk >= sa.def || E.hasKw(x, 'siechtum', dSide, st) ? 1 : 0;
          var yKill = sy.atk >= sa.def || E.hasKw(y, 'siechtum', dSide, st) ? 1 : 0;
          return (ySurv * 4 + yKill * 2 - sy.atk * 0.1) - (xSurv * 4 + xKill * 2 - sx.atk * 0.1);
        });
        var B = cands[0], sb = E.stat(B, dSide, st);
        if (lethal || sb.def > sa.atk || sb.atk >= sa.def || E.hasKw(B, 'siechtum', dSide, st) || sa.atk >= 3) {
          map[A.uid] = B.uid; used[B.uid] = true;
        }
      }
    });
    return map;
  };

  E.enemyIntent = function (st) {
    var e = st.e, ash = Math.min(ASH_MAX, e.maxAsh + 1);
    var plays = [], rem = ash;
    e.hand.slice().sort(function (a, b) { return E.stat(b).cost - E.stat(a).cost; }).forEach(function (i) {
      var c = E.stat(i).cost;
      if (c <= rem && plays.length < 2) { plays.push(C[i.id].short + ' (' + c + ')'); rem -= c; }
    });
    var ready = e.board.filter(function (i) { return !i.frozen && !i.charmed && (E.rowOf(i) === 'front' || E.isRanged(st, 'e', i)) && E.stat(i, e, st).atk > 0; });
    var power = ready.reduce(function (s, i) { return s + E.stat(i, e, st).atk; }, 0);
    var schleier = ready.filter(function (i) { return E.hasKw(i, 'schleier', e, st); }).length;
    return { plays: plays, attackers: ready.length, power: power, schleier: schleier };
  };

  E.simCombat = function (o, maxTurns) {
    var st = E.newCombat(o), lim = maxTurns || 30;
    while (!st.over && st.turn < lim) {
      E.startTurn(st, 'p'); if (st.over) break;
      E.aiPlayAll(st, 'p'); if (st.over) break;
      var pa = E.aiChooseAttackers(st, 'p', 0.6);
      if (pa.length) { E.aiReact(st, 'e', { atkUids: pa }); E.resolveAttack(st, 'p', pa, E.aiChooseBlocks(st, 'e', pa)); }
      if (st.over) break;
      E.endTurn(st, 'p'); if (st.over) break;

      E.startTurn(st, 'e'); if (st.over) break;
      E.aiPlayAll(st, 'e'); if (st.over) break;
      var ea = E.aiChooseAttackers(st, 'e', st.aggr);
      if (ea.length) { E.aiReact(st, 'p', { atkUids: ea }); E.resolveAttack(st, 'e', ea, E.aiChooseBlocks(st, 'p', ea)); }
      if (st.over) break;
      E.endTurn(st, 'e');
    }
    return { result: st.over || 'timeout', turn: st.turn, hp: st.p.hp, ehp: st.e.hp, st: st };
  };

  G.AKENGINE = E;
})(typeof window !== 'undefined' ? window : global);
