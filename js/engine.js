/* Kampfregeln. Kein DOM, läuft auch in Node (für Balance-Läufe). */
(function (G) {
  'use strict';
  var D = G.AKDATA, C = D.CARDS;
  var E = {};
  var HAND_MAX = 9, BOARD_MAX = 6, ASH_MAX = 8;

  function opp(k) { return k === 'p' ? 'e' : 'p'; }
  function mulberry(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  E.rng = mulberry;
  E.opp = opp;
  function rnd(st) { return st.rand(); }
  function shuffle(st, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd(st) * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function log(st, t) { st.log.push(t); if (st.log.length > 80) st.log.shift(); }

  /* ---------- Karten ---------- */
  E.base = function (i) { return C[i.id]; };
  E.upOf = function (b) { if (b.up) return b.up; if (b.type === 'person') return { atk: 1, def: 1 }; if (b.n != null && b.type !== 'ort') return { n: 1 }; if (b.n != null) return { n: 1 }; return { cost: -1 }; };
  E.canUpgrade = function (i) { return !i.lvl; };
  function auraDef(side) { var a = 0; side.orts.forEach(function (o) { a += C[o.id].auraDef || 0; }); return a; }
  function hasPass(side, p) { return side.board.concat(side.orts).some(function (i) { return (C[i.id].pass || []).indexOf(p) >= 0; }); }
  E.stat = function (i, side) {
    var b = C[i.id], u = i.lvl ? E.upOf(b) : {};
    var s = { cost: Math.max(1, (b.cost || 0) + (u.cost || 0)), atk: (b.atk || 0) + (u.atk || 0), def: (b.def || 0) + (u.def || 0), n: (b.n || 0) + (u.n || 0) };
    if (b.type === 'person') {
      s.atk += (i.ba || 0); s.def += (i.bd || 0);
      if (side) { if ((b.pass || []).indexOf('ortAtk') >= 0 && side.orts.length) s.atk += 1; s.def += auraDef(side); }
    }
    return s;
  };
  E.text = function (i) { var b = C[i.id], s = E.stat(i); return (b.text || '').replace(/\{m\}/g, Math.max(0, s.n - 1)).replace(/\{n\}/g, s.n); };
  E.hasSchleier = function (i) { return C[i.id].kw.indexOf('schleier') >= 0 || !!(i.kx && i.kx.indexOf('schleier') >= 0); };

  /* Stehende Fraktionen: die zwei häufigsten (Neutral zählt nicht); bei Gleichstand die der Herkunft */
  E.counts = function (deck) { var c = {}; deck.forEach(function (i) { var f = C[i.id].fac; if (f !== 'n') c[f] = (c[f] || 0) + 1; }); return c; };
  E.standing = function (deck, pref) {
    var c = E.counts(deck), fs = Object.keys(c);
    fs.sort(function (a, b) { if (c[b] !== c[a]) return c[b] - c[a]; var pa = (pref || []).indexOf(a), pb = (pref || []).indexOf(b); return (pa < 0 ? 9 : pa) - (pb < 0 ? 9 : pb); });
    return fs.slice(0, 2);
  };
  E.taxed = function (id, standing) { var f = C[id].fac; return f !== 'n' && standing.indexOf(f) < 0; };

  /* ---------- Aufbau ---------- */
  function mkSide(key, name, will, deck, st, pref) {
    var s = { key: key, name: name, will: will, maxWill: will, ash: 0, maxAsh: 0, deck: [], hand: [], discard: [], board: [], orts: [], debt: 0, silence: 0, curses: [], played: 0, fdUsed: false, pref: pref || [] };
    s.deck = deck.map(function (i) { return { uid: i.uid, id: i.id, lvl: i.lvl || 0 }; });
    shuffle(st, s.deck);
    s.standing = E.standing(s.deck, pref);
    return s;
  }
  E.newCombat = function (o) {
    var st = { seed: o.seed, rand: mulberry(o.seed || 1), log: [], over: null, turn: 0, active: 'p', hero: o.hero || {} };
    st.p = mkSide('p', o.playerName || 'Ihr', o.playerWill, o.playerDeck, st, o.pref);
    st.e = mkSide('e', o.enemyName, o.enemyWill, o.enemyDeck, st, []);
    st.aggr = o.aggr == null ? 0.5 : o.aggr;
    st.talent = o.talent || null;
    draw(st, 'p', 5 + (o.talent === 'wegkunde' ? 1 : 0));
    draw(st, 'e', 6);
    log(st, 'Der Kampf beginnt: ' + st.p.name + ' gegen ' + st.e.name + '.');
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

  function check(st) {
    if (st.over) return;
    if (st.e.will <= 0) { st.over = 'win'; log(st, st.e.name + ' gibt auf. Der Weg ist frei.'); }
    else if (st.p.will <= 0) { st.over = 'lose'; log(st, 'Euer Wille ist verbraucht.'); }
  }
  E.check = check;

  function removeDead(st) {
    ['p', 'e'].forEach(function (k) {
      var s = st[k], keep = [];
      s.board.forEach(function (i) {
        if ((i.dmg || 0) >= E.stat(i, s).def) { log(st, C[i.id].name + ' fällt.'); s.discard.push({ uid: i.uid, id: i.id, lvl: i.lvl }); }
        else keep.push(i);
      });
      s.board = keep;
    });
  }

  /* ---------- Effekte ---------- */
  function rv(v, ctx) { return v === 'n' ? E.stat(ctx.inst).n : v; }
  function runFx(st, k, fx, ctx) {
    var s = st[k], o = st[opp(k)];
    (fx || []).forEach(function (f) {
      var t = f[0], v = rv(f[1], ctx);
      switch (t) {
        case 'heal': { var h = Math.min(v, s.maxWill - s.will); if (h > 0) { s.will += h; log(st, s.name + ' heilt ' + h + ' Wille.'); } break; }
        case 'dmg': o.will -= v; log(st, o.name + ' verliert ' + v + ' Wille.'); break;
        case 'draw': draw(st, k, v); break;
        case 'ash': s.ash += v; break;
        case 'pdmg': {
          var T = ctx.tgt;
          if (T) { T.dmg = (T.dmg || 0) + v; log(st, C[T.id].name + ' nimmt ' + v + ' Schaden.'); removeDead(st); }
          else { var d = Math.max(0, v - 1); o.will -= d; log(st, o.name + ' verliert ' + d + ' Wille.'); }
          break; }
        case 'attach': { var T2 = ctx.tgt; if (T2) { T2.ba = (T2.ba || 0) + v; T2.bd = (T2.bd || 0) + rv(f[2], ctx); log(st, C[T2.id].name + ' erhält +' + v + '/+' + rv(f[2], ctx) + '.'); } break; }
        case 'buffAll': s.board.forEach(function (i) { i.ba = (i.ba || 0) + v; i.bd = (i.bd || 0) + rv(f[2], ctx); }); log(st, s.name + ': Personen +' + v + '/+' + rv(f[2], ctx) + '.'); break;
        case 'buffSelf': if (ctx.inst) { ctx.inst.ba = (ctx.inst.ba || 0) + v; ctx.inst.bd = (ctx.inst.bd || 0) + rv(f[2], ctx); log(st, C[ctx.inst.id].name + ' wächst (+' + v + '/+' + rv(f[2], ctx) + ').'); } break;
        case 'debt': o.debt += v; log(st, o.name + ' erhält Schuld ' + v + ' (jetzt ' + o.debt + ').'); break;
        case 'silence': s.silence = Math.min(2, s.silence + v); break;
        case 'curse': o.curses.push({ n: v, t: rv(f[2], ctx) }); log(st, o.name + ' trägt einen Fluch (' + v + ' Wille, ' + rv(f[2], ctx) + ' Züge).'); break;
        case 'discard': { var c = 0; for (var q = 0; q < v; q++) { if (!o.hand.length) break; var ix = Math.floor(rnd(st) * o.hand.length); o.discard.push(o.hand.splice(ix, 1)[0]); c++; } if (c) log(st, o.name + ' wirft ' + c + ' Karte(n) ab.'); break; }
        case 'selfdmg': s.will -= v; break;
        case 'cleanse': if (s.debt || s.curses.length) log(st, s.name + ' wird frei von Schuld und Fluch.'); s.debt = 0; s.curses = []; break;
        case 'grant': if (ctx.tgt) { ctx.tgt.kx = (ctx.tgt.kx || []).concat([f[1]]); log(st, C[ctx.tgt.id].name + ' erhält Schleier.'); } break;
      }
    });
  }

  /* ---------- Kosten und Spielbarkeit ---------- */
  function hasZoll(side) { return side.board.concat(side.orts).some(function (i) { return C[i.id].kw.indexOf('zoll') >= 0; }); }
  E.costInfo = function (st, k, inst, played) {
    var s = st[k], o = st[opp(k)], b = C[inst.id], base = E.stat(inst).cost, c = base, info = { base: base, disc: false, tax: false, zoll: false };
    if (b.type === 'fund' && hasPass(s, 'fundDisc') && c > 1) { c--; info.disc = true; }
    if (b.fac !== 'n' && s.standing.indexOf(b.fac) < 0) { c++; info.tax = true; }
    if ((played == null ? s.played : played) === 0 && hasZoll(o)) { c++; info.zoll = true; }
    info.cost = c; return info;
  };
  /* opts: {ash, played, virtual} für die Absichtsvorschau */
  E.canPlay = function (st, k, inst, opts) {
    opts = opts || {};
    var s = st[k], o = st[opp(k)], b = C[inst.id];
    if (st.over) return { ok: false, why: 'Der Kampf ist vorbei.' };
    if (!opts.virtual && st.active !== k) return { ok: false, why: 'Nicht euer Zug.' };
    var ci = E.costInfo(st, k, inst, opts.played), ash = opts.ash == null ? s.ash : opts.ash;
    if (ash < ci.cost) return { ok: false, why: 'Zu wenig Asche (' + ci.cost + ' nötig).', cost: ci.cost };
    if (b.type === 'person' && s.board.length >= BOARD_MAX) return { ok: false, why: 'Kein Platz für eine weitere Person.' };
    if (b.p && s.will <= b.p) return { ok: false, why: 'Zu wenig Wille für den Preis.' };
    var need = null;
    if (b.tgt === 'own') { if (!s.board.length) return { ok: false, why: 'Keine eigene Person als Ziel.' }; need = 'own'; }
    if (b.tgt === 'enemy' && o.board.length) need = 'enemy';
    return { ok: true, need: need, cost: ci.cost };
  };

  E.play = function (st, k, uid, tgtUid) {
    var s = st[k], o = st[opp(k)], idx = -1;
    for (var x = 0; x < s.hand.length; x++) if (s.hand[x].uid === uid) idx = x;
    if (idx < 0) return { ok: false, why: 'Karte nicht auf der Hand.' };
    var inst = s.hand[idx], b = C[inst.id], chk = E.canPlay(st, k, inst);
    if (!chk.ok) return chk;
    var tgt = null;
    if (chk.need) {
      if (!tgtUid) return { ok: false, why: 'Ziel wählen.', need: chk.need };
      tgt = (chk.need === 'own' ? s.board : o.board).filter(function (i) { return i.uid === tgtUid; })[0];
      if (!tgt) return { ok: false, why: 'Ungültiges Ziel.', need: chk.need };
    }
    s.ash -= chk.cost; s.hand.splice(idx, 1); s.played++;
    log(st, s.name + ' spielt ' + b.name + ' (' + chk.cost + ' Asche).');
    if (b.type === 'zeichen' && o.silence > 0) {
      o.silence--; s.discard.push(inst); log(st, 'Stille: ' + b.name + ' verhallt ungehört.');
      return { ok: true, countered: true };
    }
    if (b.p) { s.will -= b.p; log(st, s.name + ' zahlt ' + b.p + ' Wille als Preis.'); }
    var ctx = { inst: inst, tgt: tgt };
    if (b.type === 'person') {
      inst.fresh = true; inst.exhausted = false; inst.dmg = 0; inst.ba = 0; inst.bd = 0; inst.wordPending = !!b.word;
      s.board.push(inst); runFx(st, k, b.fx, ctx);
    } else if (b.type === 'ort') {
      s.orts.push(inst);
      if (s.orts.length > 2) { var old = s.orts.shift(); s.discard.push({ uid: old.uid, id: old.id, lvl: old.lvl }); log(st, C[old.id].name + ' wird aufgegeben.'); }
    } else {
      runFx(st, k, b.fx, ctx); s.discard.push({ uid: inst.uid, id: inst.id, lvl: inst.lvl });
    }
    if (b.type === 'fund' && hasPass(s, 'fundDraw') && !s.fdUsed) { s.fdUsed = true; draw(st, k, 1); log(st, s.name + ' zieht durch Maeras Netz 1 Karte.'); }
    removeDead(st); check(st);
    return { ok: true };
  };
  /* Funde bleiben an der Person: beim Tod der Person gehen sie verloren (vereinfacht). Karte selbst wandert auf den Ablagestapel. */

  /* ---------- Zugablauf ---------- */
  E.startTurn = function (st, k) {
    var s = st[k]; st.active = k;
    if (k === 'p') st.turn++;
    s.maxAsh = Math.min(ASH_MAX, s.maxAsh + 1); s.ash = s.maxAsh; s.played = 0; s.fdUsed = false;
    if (k === 'p' && st.turn === 1 && st.talent === 'erbe') { s.ash += 1; log(st, 'Erbe des Hauses: 1 Asche mehr.'); }
    s.board.forEach(function (i) { i.fresh = false; i.exhausted = false; });
    log(st, '— ' + (k === 'p' ? 'Euer Zug ' + st.turn : 'Zug von ' + s.name) + ' (Asche ' + s.ash + ') —');
    // Schuld, Flüche
    if (s.debt > 0) { s.will -= s.debt; log(st, s.name + ' zahlt Schuld: −' + s.debt + ' Wille.'); s.debt--; }
    s.curses = s.curses.filter(function (c) { s.will -= c.n; log(st, 'Fluch: ' + s.name + ' verliert ' + c.n + ' Wille.'); c.t--; return c.t > 0; });
    check(st); if (st.over) return;
    // Orte
    s.orts.forEach(function (ort) { var b = C[ort.id]; if (b.start) runFx(st, k, b.start, { inst: ort }); });
    // Personen: Wort, Startwirkung
    s.board.slice().forEach(function (i) {
      var b = C[i.id];
      if (i.wordPending && b.word) { runFx(st, k, b.word, { inst: i }); i.wordPending = false; }
      if (b.start) runFx(st, k, b.start, { inst: i });
    });
    check(st); if (st.over) return;
    if (!(k === 'p' && st.turn === 1)) { if (k === 'p') draw(st, k, 1); }
  };
  E.endTurn = function (st, k) {
    st.p.board.concat(st.e.board).forEach(function (i) { i.dmg = 0; });
    if (k === 'e') { /* Gegner zieht am Ende seines Zuges, damit die Absicht sichtbar bleibt */ draw(st, 'e', 1); }
    check(st);
  };

  /* ---------- Angriff ---------- */
  E.readyAttackers = function (st, k) { return st[k].board.filter(function (i) { return !i.fresh && !i.exhausted && E.stat(i, st[k]).atk > 0; }); };
  E.possibleBlockers = function (st, k) { return st[k].board.filter(function (i) { return !i.exhausted; }); };
  E.resolve = function (st, ak, atkUids, blocks) {
    var a = st[ak], d = st[opp(ak)], used = {}, atk = [], pairs = [], dmg = 0;
    atkUids.forEach(function (u) { var A = a.board.filter(function (i) { return i.uid === u; })[0]; if (A && !A.fresh && !A.exhausted) atk.push(A); });
    if (!atk.length) return { ok: false };
    atk.forEach(function (A) { A.exhausted = true; });
    blocks = blocks || {};
    atk.forEach(function (A) {
      var B = null, bu = blocks[A.uid];
      if (bu) B = d.board.filter(function (i) { return i.uid === bu; })[0] || null;
      if (B && (B.exhausted || used[B.uid] || E.hasSchleier(A))) B = null;
      var sa = E.stat(A, a);
      if (B) { used[B.uid] = 1; pairs.push([A, B]); }
      else { dmg += sa.atk; }
    });
    pairs.forEach(function (p) {
      var A = p[0], B = p[1], sa = E.stat(A, a), sb = E.stat(B, d);
      B.dmg = (B.dmg || 0) + sa.atk; A.dmg = (A.dmg || 0) + sb.atk;
      log(st, C[B.id].name + ' blockt ' + C[A.id].name + '.');
    });
    if (dmg > 0) { d.will -= dmg; log(st, d.name + ' verliert ' + dmg + ' Wille durch ' + atk.length + ' Angriff(e).'); }
    removeDead(st); check(st);
    return { ok: true, dmg: dmg, pairs: pairs.length };
  };

  /* ---------- KI (für Gegner, Absicht und Test-Bot) ---------- */
  function pickOwn(s, fund) {
    var best = null, bv = -99;
    s.board.forEach(function (i) { var st = E.stat(i, s); var v = st.atk * 1.0 + st.def * 0.5 + (i.fresh ? 0 : 0.7) - (i.ba || 0) * 0.2; if (v > bv) { bv = v; best = i; } });
    return best;
  }
  function pickEnemy(o, v) {
    var best = null, bv = -99;
    o.board.forEach(function (i) { var st = E.stat(i, o), kill = v >= st.def - (i.dmg || 0); var val = (kill ? 4 : 0.5) + st.atk * 0.6 + st.def * 0.3; if (val > bv) { bv = val; best = i; } });
    return best;
  }
  function fxScore(st, k, b, inst, ctxn) {
    var s = st[k], o = st[opp(k)], sc = 0, tgt = null, n = ctxn;
    (b.fx || []).forEach(function (f) {
      var v = f[1] === 'n' ? n : f[1];
      switch (f[0]) {
        case 'heal': if (s.will <= s.maxWill - 2) sc += Math.min(v, s.maxWill - s.will) * (s.will < 10 ? 0.9 : 0.5); else sc -= 2; break;
        case 'dmg': sc += o.will <= v ? 100 : 2 + v * 0.4; break;
        case 'draw': sc += s.hand.length < 7 ? 1.4 * v : 0.2; break;
        case 'ash': sc += 0.5; break;
        case 'pdmg': { if (o.board.length) { var T = pickEnemy(o, v); tgt = T; var ts = E.stat(T, o); sc += (v >= ts.def - (T.dmg || 0)) ? 3 + ts.atk * 0.5 + ts.def * 0.3 : 0.4; } else sc += (v - 1) * 0.6 + 0.5; break; }
        case 'buffAll': sc += s.board.length * 0.9; break;
        case 'buffSelf': sc += 0.8; break;
        case 'debt': sc += 1.8 + v * 0.5; break;
        case 'silence': sc += 0.7; break;
        case 'curse': sc += o.will > 8 ? 3.5 : 1; break;
        case 'discard': sc += o.hand.length ? 1.3 * v : 0; break;
        case 'cleanse': sc += (s.debt || s.curses.length) ? 3.5 : -2; break;
        case 'grant': sc += s.board.length ? 1.3 : -3; break;
        case 'selfdmg': sc -= v * 0.8; break;
      }
    });
    return { sc: sc, tgt: tgt };
  }
  /* opts: {ash, played, excl:{uid:1}, virtual} */
  function bestPlay(st, k, opts) {
    opts = opts || {};
    var s = st[k], best = null;
    s.hand.forEach(function (inst) {
      if (opts.excl && opts.excl[inst.uid]) return;
      var chk = E.canPlay(st, k, inst, { ash: opts.ash, played: opts.played, virtual: opts.virtual });
      if (!chk.ok) return;
      var b = C[inst.id], stt = E.stat(inst), sc = 0, tgt = null;
      if (b.p && s.will - b.p < 7) return;
      if (b.type === 'person') {
        sc = 3 + stt.atk * 0.6 + stt.def * 0.4 + (s.board.length < 2 ? 2 : 0) + (b.pass ? 1 : 0) - (b.p || 0) * 0.5;
        if (b.fx) { var r = fxScore(st, k, b, inst, stt.n); sc += Math.min(2, r.sc * 0.6); }
        if (b.word) sc += 0.8; if (b.start) sc += 1;
      } else if (b.type === 'ort') {
        sc = s.orts.length >= 2 ? -1 : 2.6; if (b.start || b.auraDef || b.pass) sc += 0.8;
      } else if (b.type === 'fund') {
        if (!s.board.length) return; tgt = pickOwn(s); sc = 2.3 + (b.fx[0][1] === 'n' ? stt.n : b.fx[0][1]) * 0.2 + (hasPass(s, 'fundDraw') && !s.fdUsed ? 1.5 : 0);
      } else {
        var rr = fxScore(st, k, b, inst, stt.n); sc = rr.sc; tgt = rr.tgt;
        if (b.tgt === 'own') { tgt = pickOwn(s); }
        if (rr.sc < 0.5 && b.type !== 'geruecht') return;
      }
      sc += chk.cost * 0.2;
      if (!best || sc > best.sc) best = { inst: inst, tgt: tgt, sc: sc, cost: chk.cost, need: chk.need };
    });
    if (best && best.sc <= 0.3) return null;
    return best;
  }
  E.bestPlay = function (st, k) { return bestPlay(st, k, {}); };

  E.aiAttackers = function (st, k, aggr, list) {
    var s = st[k], o = st[opp(k)], ready = list || E.readyAttackers(st, k);
    if (aggr == null) aggr = 0.5;
    var blockers = o.board.filter(function (b) { return !b.exhausted; });
    var total = ready.reduce(function (a, i) { return a + E.stat(i, s).atk; }, 0);
    var lethal = total >= o.will, out = [];
    ready.forEach(function (A) {
      var a = E.stat(A, s);
      if (E.hasSchleier(A) || !blockers.length || lethal) { out.push(A); return; }
      var bad = false, trade = false;
      blockers.forEach(function (B) { var b = E.stat(B, o), kills = b.atk >= a.def, dies = a.atk >= b.def; if (kills && !dies) bad = true; else if (kills && dies) trade = true; });
      if (!bad && !trade) out.push(A);
      else if (!bad && trade && aggr >= 0.5) out.push(A);
      else if (bad && aggr >= 1 && o.will <= a.atk * 3) out.push(A);
    });
    // Verteidiger zurückhalten, wenn die Gegenseite stark ist
    if (!lethal && out.length && out.length >= s.board.length) {
      var power = o.board.reduce(function (a, i) { return a + E.stat(i, o).atk; }, 0);
      if (power >= s.will * 0.45 && s.will < 14 + 0) {
        var hi = null; out.forEach(function (i) { if (!hi || E.stat(i, s).def > E.stat(hi, s).def) hi = i; });
        out = out.filter(function (i) { return i !== hi; });
      }
    }
    return out;
  };
  E.aiBlocks = function (st, dk, attUids) {
    var d = st[dk], a = st[opp(dk)], map = {}, used = {};
    var atk = attUids.map(function (u) { return a.board.filter(function (i) { return i.uid === u; })[0]; }).filter(Boolean);
    var blockers = d.board.filter(function (i) { return !i.exhausted; });
    var total = atk.reduce(function (x, i) { return x + E.stat(i, a).atk; }, 0);
    atk.sort(function (x, y) { return E.stat(y, a).atk - E.stat(x, a).atk; });
    atk.forEach(function (A) {
      if (E.hasSchleier(A)) return;
      var sa = E.stat(A, a), best = null, score = -99;
      blockers.forEach(function (B) {
        if (used[B.uid]) return;
        var sb = E.stat(B, d), kills = sb.atk >= sa.def, dies = sa.atk >= sb.def;
        var v = (kills ? 3 + sa.atk * 0.3 : 0) - (dies ? 2 + sb.atk * 0.25 + sb.def * 0.2 : 0) + sa.atk * 0.6;
        if (v > score) { score = v; best = B; }
      });
      var danger = d.will - total <= 6;
      if (best && (score > 1.6 || (danger && score > -4.5))) { map[A.uid] = best.uid; used[best.uid] = 1; total -= sa.atk; }
    });
    return map;
  };
  /* Absichtsvorschau des Gegners: pure Planung ohne Zustandsänderung */
  E.intent = function (st, k) {
    var s = st[k], ash = Math.min(ASH_MAX, s.maxAsh + 1), excl = {}, plays = [], guard = 0;
    while (guard++ < 8) {
      var bp = bestPlay(st, k, { ash: ash, played: plays.length, excl: excl, virtual: true });
      if (!bp) break;
      plays.push({ name: C[bp.inst.id].name, type: C[bp.inst.id].type, cost: bp.cost, id: bp.inst.id });
      ash -= bp.cost; excl[bp.inst.uid] = 1;
    }
    var list = s.board.filter(function (i) { return E.stat(i, s).atk > 0; });
    var att = E.aiAttackers(st, k, st.aggr, list);
    var power = att.reduce(function (a, i) { return a + E.stat(i, s).atk; }, 0);
    return { plays: plays, attackers: att.length, power: power, schleier: att.filter(E.hasSchleier).length, ids: att.map(function (i) { return i.uid; }) };
  };

  /* Vollautomatischer Zug (nur für Tests/Balance, mit derselben KI wie der Gegner) */
  E.botTurn = function (st, k, aggr) {
    var guard = 0, bp;
    while (!st.over && guard++ < 20 && (bp = bestPlay(st, k, {}))) {
      var r = E.play(st, k, bp.inst.uid, bp.tgt ? bp.tgt.uid : null);
      if (!r.ok) break;
    }
    if (st.over) return;
    var att = E.aiAttackers(st, k, aggr);
    if (att.length) {
      var dk = opp(k), blocks = E.aiBlocks(st, dk, att.map(function (i) { return i.uid; }));
      E.resolve(st, k, att.map(function (i) { return i.uid; }), blocks);
    }
    guard = 0;
    while (!st.over && guard++ < 20 && (bp = bestPlay(st, k, {}))) {
      var r2 = E.play(st, k, bp.inst.uid, bp.tgt ? bp.tgt.uid : null);
      if (!r2.ok) break;
    }
  };
  E.simulate = function (cfg) {
    var st = E.newCombat(cfg), guard = 0;
    while (!st.over && guard++ < 70) {
      E.startTurn(st, 'p'); if (st.over) break;
      E.botTurn(st, 'p', cfg.playerAggr == null ? 0.6 : cfg.playerAggr); if (st.over) break;
      E.endTurn(st, 'p'); if (st.over) break;
      E.startTurn(st, 'e'); if (st.over) break;
      E.botTurn(st, 'e', st.aggr); if (st.over) break;
      E.endTurn(st, 'e');
    }
    return { over: st.over || 'timeout', turns: st.turn, pWill: st.p.will, eWill: st.e.will, st: st };
  };

  G.AKENGINE = E;
  if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
