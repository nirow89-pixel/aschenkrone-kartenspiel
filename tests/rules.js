/* Umfassende Regeltests für Designstand 1.1.2027 (Node, kein DOM). */
'use strict';
require('../js/data.js');
require('../js/engine.js');
require('../js/game.js');
var D = global.AKDATA, C = D.CARDS, E = global.AKENGINE;

var pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; }
  else { fail++; console.error('FAIL:', name); }
}

function mkDeck(ids) {
  return ids.map(function (id, i) { return { uid: 'u' + i + '_' + id, id: id, lvl: 0 }; });
}
function mkCombat(pIds, eIds, extra) {
  var st = E.newCombat(Object.assign({
    seed: 42, playerName: 'P', enemyName: 'E', playerHp: 20, enemyHp: 20,
    playerWill: 3, enemyWill: 3, playerDeck: mkDeck(pIds), enemyDeck: mkDeck(eIds),
    locKey: 'unterorten', locIdx: 0
  }, extra || {}));
  return st;
}

// 1. Leben, Wille, Korruption, Preis (Preis kostet Wille, NICHT Leben!)
(function () {
  var st = mkCombat(['nebelkind', 'nebelkind', 'nebelkind'], ['reisender', 'reisender']);
  st.p.hand = [{ uid: 'nk1', id: 'nebelkind', lvl: 0 }];
  E.startTurn(st, 'p');
  var hpBefore = st.p.hp, willBefore = st.p.will;
  var r = E.playCard(st, 'p', 'nk1');
  ok(r.ok && st.p.hp === hpBefore && st.p.will === willBefore - 1, 'Preis senkt Willen, nicht Leben');
})();

// 2. Korruption Schwelle 6 -> -2 Leben & Korruption auf 4
(function () {
  var st = mkCombat(['reisender'], ['reisender']);
  st.p.corr = 6;
  var hpBefore = st.p.hp;
  E.startTurn(st, 'p');
  ok(st.p.hp === hpBefore - 2 && st.p.corr === 4, 'Korruption 6 kostet 2 Leben und sinkt auf 4');
})();

// 3. Verführung, Betörung, Wankelmut prüfen Willen
(function () {
  var st = mkCombat(['kurtisane'], ['reisender']);
  st.e.board = [{ uid: 'er1', id: 'reisender', lvl: 0, dmg: 0, fresh: false, exhausted: false, verfall: 0, origOwner: 'e' }];
  st.p.hand = [{ uid: 'k1', id: 'kurtisane', lvl: 0 }];
  E.startTurn(st, 'p'); st.p.ash = 5;
  st.e.will = 3; // >= Stärke 3 -> widersteht!
  E.playCard(st, 'p', 'k1', 'er1');
  ok(!st.e.board[0].charmed, 'Wille 3 widersteht Betörung Stärke 3');

  st.e.will = 2; st.p.ash = 5; // < Stärke 3 -> wirkt!
  st.p.hand = [{ uid: 'k2', id: 'kurtisane', lvl: 0 }];
  E.playCard(st, 'p', 'k2', 'er1');
  ok(st.e.board[0].charmed === 1 && st.e.will === 1, 'Wille 2 unterliegt Betörung und sinkt auf 1');
})();

// 4. Verfall 0 -> 1 -> 2 -> 3 (Bildwechsel, Untoter, Kontrollwechsel, Korruption +1, -1 Leben) -> 4 -> Zerfall
(function () {
  var st = mkCombat(['hauch_verfalls'], ['schildwache']);
  var sw = { uid: 'sw1', id: 'schildwache', lvl: 0, dmg: 0, fresh: false, exhausted: false, verfall: 0, origOwner: 'e' };
  st.e.board = [sw];
  ok(E.artOf(sw) === 'soldat-speer-stufe0', 'Verfall 0 zeigt Stufe-0-Bild');
  E.applyVerfall(st, sw, 'e', 2, 'p');
  ok(sw.verfall === 2 && E.artOf(sw) === 'soldat-speer-stufe2', 'Verfall 2 wechselt Bild auf Stufe 2');
  sw.vTurn = 0; // neuer Zug
  var eHpBefore = st.e.hp;
  E.applyVerfall(st, sw, 'e', 1, 'p');
  ok(sw.verfall === 3 && E.subOf(sw) === 'untoter' && st.p.board.indexOf(sw) >= 0 && st.e.hp === eHpBefore - 1 && st.e.corr === 1, 'Verfall 3: Untoter, Kontrollwechsel, -1 Leben, +1 Korruption');
  sw.vTurn = 0;
  E.applyVerfall(st, sw, 'p', 1, 'p');
  ok(sw.verfall === 4 && E.artOf(sw) === 'soldat-speer-stufe4', 'Verfall 4 zeigt Stufe-4-Bild');
  sw.vTurn = 0;
  var pHpBefore = st.p.hp;
  E.applyVerfall(st, sw, 'p', 1, 'p');
  ok(st.p.board.indexOf(sw) < 0 && st.p.hp === pHpBefore - 1, 'Verfall 5 = Zerfall (-1 Leben, entfernt)');
})();

// 5. Seelenbann I & Vertiefung auf II mit Bildwechsel
(function () {
  var st = mkCombat(['seelenbann_card'], ['speerkaempferin']);
  var sp = { uid: 'sp1', id: 'speerkaempferin', lvl: 0, dmg: 0, fresh: false, exhausted: false, verfall: 0, origOwner: 'e' };
  st.e.board = [sp]; st.e.will = 3; // < Stärke 4
  st.p.hand = [{ uid: 'sb1', id: 'seelenbann_card', lvl: 0 }];
  E.startTurn(st, 'p'); st.p.ash = 5;
  E.playCard(st, 'p', 'sb1', 'sp1');
  ok(sp.sb === 1 && st.p.board.indexOf(sp) >= 0 && E.artOf(sp) === 'gebannte-violett-gruen', 'Seelenbann I übernimmt und wechselt Bild');
  E.deepenSeelenbann(st, 'p', 'sp1');
  ok(sp.sb === 2 && E.artOf(sp) === 'gebannte-violett-gruen-vertieft', 'Seelenbann II vertieft und wechselt Bild');
})();

// 6. Ausrüstung: Auslegen, Ausrüsten, Umrüsten, Abfallen bei Tod des Trägers
(function () {
  var st = mkCombat(['aschenklinge'], ['reisender']);
  var u1 = { uid: 'p1', id: 'reisender', lvl: 0, dmg: 0, fresh: false, exhausted: false, verfall: 0, origOwner: 'p' };
  var u2 = { uid: 'p2', id: 'reisender', lvl: 0, dmg: 0, fresh: false, exhausted: false, verfall: 0, origOwner: 'p' };
  st.p.board = [u1, u2];
  st.p.hand = [{ uid: 'ak1', id: 'aschenklinge', lvl: 0 }];
  E.startTurn(st, 'p'); st.p.ash = 5;
  E.playCard(st, 'p', 'ak1');
  ok(st.p.equips.length === 1 && !st.p.equips[0].bearer, 'Ausrüstung liegt frei bereit');
  E.equipTo(st, 'p', 'ak1', 'p1');
  ok(E.stat(u1, st.p, st).atk === 3 && st.p.equips[0].bearer === 'p1', 'Ausrüsten gibt +2 Druck');
  E.equipTo(st, 'p', 'ak1', 'p2');
  ok(E.stat(u1, st.p, st).atk === 1 && E.stat(u2, st.p, st).atk === 3, 'Umrüsten wechselt Träger sauber');
  // Träger stirbt -> Ausrüstung fällt ab!
  u2.dmg = 5;
  st.e.hand = [{ uid: 'gp1', id: 'glutphiole', lvl: 0 }]; st.e.ash = 5;
  st.active = 'e'; st.phase = 'main'; // Großer Zauber nur im eigenen Zug in der Hauptphase
  E.playCard(st, 'e', 'gp1', 'p2');
  ok(st.p.board.length === 1 && st.p.equips.length === 1 && !st.p.equips[0].bearer, 'Ausrüstung fällt beim Tod ab und bleibt frei liegen');
})();

// 7. Basis-Schlüsselwörter: Vorgriff, Schweben/Fernsicht, Wacht, Durchbruch, Zehrung, Aufbruch, Wiederkehr, Rudel, Bannfest, Unantastbar, Sold
(function () {
  var st = mkCombat(['zollreiter', 'soeldnerin', 'gruftzombie', 'junger_russwolf', 'russwolf'], ['reisender']);
  // Vorgriff: 3/2 Vorgriff schlägt 2/2 ohne Schaden zu nehmen
  var a = { uid: 'a1', id: 'zollreiter', lvl: 0, dmg: 0, fresh: false, exhausted: false };
  var b = { uid: 'b1', id: 'raeuber', lvl: 0, dmg: 0, fresh: false, exhausted: false };
  st.p.board = [a]; st.e.board = [b];
  E.resolveAttack(st, 'p', ['a1'], { a1: 'b1' });
  ok(st.p.board.length === 1 && st.p.board[0].dmg === 0 && st.e.board.length === 0, 'Vorgriff besiegt Blocker ohne Gegenschaden');

  // Schweben vs Nicht-Schweben vs Fernsicht
  var fl = { uid: 'fl', id: 'frostgeist', lvl: 0, dmg: 0, fresh: false, exhausted: false };
  var gr = { uid: 'gr', id: 'reisender', lvl: 0, dmg: 0, fresh: false, exhausted: false };
  var fs = { uid: 'fs', id: 'waldhueter', lvl: 0, dmg: 0, fresh: false, exhausted: false };
  st.p.board = [fl]; st.e.board = [gr, fs];
  ok(!E.canBlock(st, 'e', gr, fl) && E.canBlock(st, 'e', fs, fl), 'Schweben nur von Schweben/Fernsicht blockbar');

  // Durchbruch + Zehrung
  var db = { uid: 'db', id: 'kerrick', lvl: 0, dmg: 0, fresh: false, exhausted: false }; // 6/4 Durchbruch
  var bl = { uid: 'bl', id: 'reisender', lvl: 0, dmg: 0, fresh: false, exhausted: false }; // 1/2
  st.p.board = [db]; st.e.board = [bl]; st.e.hp = 20;
  E.resolveAttack(st, 'p', ['db'], { db: 'bl' });
  ok(st.e.hp === 16, 'Durchbruch überträgt 4 Überschussschaden auf Leben');

  // Wiederkehr
  var gz = { uid: 'gz', id: 'gruftzombie', lvl: 0, dmg: 0, fresh: false, exhausted: false };
  st.p.board = [gz]; st.e.hand = [{ uid: 'g', id: 'glutphiole', lvl: 0 }]; st.e.ash = 5;
  st.active = 'e'; st.phase = 'main';
  E.playCard(st, 'e', 'g', 'gz');
  ok(st.p.board.length === 1 && st.p.board[0].returned && st.p.board[0].exhausted, 'Wiederkehr bringt Gruftzombie erschöpft mit 1 Stand zurück');

  // Rudel
  var w1 = { uid: 'w1', id: 'junger_russwolf', lvl: 0 }, w2 = { uid: 'w2', id: 'russwolf', lvl: 0 };
  st.p.board = [w1, w2];
  ok(E.stat(w1, st.p, st).atk === 2 && E.stat(w2, st.p, st).atk === 3, 'Rudel gibt +1/+0 je anderem Rudel-Tier');

  // Unantastbar + Bannfest
  var el = { uid: 'el', id: 'eld', lvl: 0, dmg: 0 };
  var ha = { uid: 'ha', id: 'harn', lvl: 0, dmg: 0 };
  st.p.board = [el, ha];
  ok(E.validTargets(st, 'e', { id: 'glutphiole' }).every(function (u) { return u.uid !== 'ha'; }), 'Bannfest nicht anzuzielen');
  el.dmg = 99; E.playCard(st, 'e', 'nope'); // trigger check
  ok(st.p.board.indexOf(el) >= 0, 'Unantastbar fällt nicht durch Schaden');

  // Sold
  var sl = { uid: 'sl', id: 'speerkaempferin', lvl: 0, dmg: 0 };
  st.p.board = [sl]; st.p.ash = 2;
  E.activateSold(st, 'p', 'sl');
  ok(E.stat(sl, st.p, st).atk === 4 && st.p.ash === 1, 'Sold zahlt 1 Asche für +2/+0');
})();

// 8. Ortswirkung bezahlt (Dorfbrunnen) & Boss Zusatzsieg
(function () {
  var st = mkCombat(['reisender'], ['reisender'], { locKey: 'unterorten', locIdx: 2 });
  st.p.board = [{ uid: 'p1', id: 'bauer', lvl: 0, dmg: 0 }];
  st.p.ash = 2; st.p.hp = 15;
  var r = E.triggerLoc(st, 'p', 'p1');
  ok(r.ok && st.p.hp === 16 && E.stat(st.p.board[0], st.p, st).def === 4, 'Dorfbrunnen gibt +0/+2 und heilt bei Erde');

  var sb = E.newCombat({
    seed: 7, playerName: 'P', enemyName: 'Morhild', playerHp: 20, enemyHp: 20,
    playerDeck: mkDeck(['kerrick']), enemyDeck: mkDeck(['namenloser']),
    locKey: 'krypta', locIdx: 0, extraWin: D.ENEMIES.morhild.extraWin
  });
  var gw = sb.e.board.filter(function (u) { return u.uid === 'boss_tgt'; })[0];
  ok(!!gw, 'Boss startet mit Grabwächter');
  gw.dmg = 20;
  sb.p.board = [{ uid: 'a', id: 'kerrick', lvl: 0, fresh: false, exhausted: false }];
  E.resolveAttack(sb, 'p', ['a'], { a: 'boss_tgt' });
  ok(sb.over === 'win', 'Fällt der Grabwächter, gewinnt der Spieler sofort');
})();

// 9. 400 Zufallskämpfe auf Invarianten (kein Crash, kein NaN, kein Endlos)
var bad = 0;
var hIds = Object.keys(D.HEROES), eIds = Object.keys(D.ENEMIES);
for (var s = 1; s <= 400; s++) {
  var h = D.HEROES[hIds[s % hIds.length]], en = D.ENEMIES[eIds[s % eIds.length]];
  var pd = [], ed = [], u = 1;
  Object.keys(h.deck).forEach(function (id) { for (var q = 0; q < h.deck[id]; q++) pd.push({ uid: 'p' + (u++), id: id, lvl: 0 }); });
  Object.keys(en.deck).forEach(function (id) { for (var q = 0; q < en.deck[id]; q++) ed.push({ uid: 'e' + (u++), id: id, lvl: 0 }); });
  var r = E.simCombat({ seed: s * 31, playerHp: h.hp, playerWill: h.startWill, playerDeck: pd, pref: h.facs, talent: h.talent, enemyHp: en.hp, enemyDeck: ed, aggr: en.aggr, locKey: en.loc, extraWin: en.extraWin || null });
  if (isNaN(r.hp) || isNaN(r.ehp) || r.result === 'timeout') bad++;
}
ok(bad === 0, '400 Zufallskämpfe ohne NaN/Timeout (bad=' + bad + ')');

// Zeitregeln (MTG-artig): Wesen/große Zauber nur in der eigenen Hauptphase, schnelle Zauber (Gerüchte) jederzeit
(function () {
  var st = mkCombat(['bauer', 'spiegeltrank', 'wein'], ['reisender']);
  E.startTurn(st, 'p'); st.p.ash = 5;
  st.p.hand = [{ uid: 'tb', id: 'bauer', lvl: 0 }, { uid: 'tw', id: 'wein', lvl: 0 }, { uid: 'ts', id: 'spiegeltrank', lvl: 0 }];
  st.phase = 'combat';
  var r1 = E.playCard(st, 'p', 'tb');
  ok(!r1.ok && st.p.board.length === 0, 'Wesen außerhalb der Hauptphase wird abgelehnt');
  var r2 = E.playCard(st, 'p', 'tw');
  ok(!r2.ok, 'Großer Zauber außerhalb der Hauptphase wird abgelehnt');
  var r3 = E.playCard(st, 'p', 'ts');
  ok(r3.ok, 'Schneller Zauber in der eigenen Angriffsphase erlaubt');
  st.phase = 'main2';
  st.p.hand.push({ uid: 'tb2', id: 'bauer', lvl: 0 });
  ok(E.playCard(st, 'p', 'tb2').ok, 'Wesen in der zweiten Hauptphase erlaubt');
  // Gegnerzug
  E.endTurn(st, 'p'); E.startTurn(st, 'e');
  st.p.hand = [{ uid: 'tb3', id: 'bauer', lvl: 0 }, { uid: 'ts3', id: 'spiegeltrank', lvl: 0 }, { uid: 'tw3', id: 'wein', lvl: 0 }];
  st.p.ash = 5;
  ok(!E.playCard(st, 'p', 'tb3').ok, 'Wesen im gegnerischen Zug wird abgelehnt');
  ok(!E.playCard(st, 'p', 'tw3').ok, 'Großer Zauber im gegnerischen Zug wird abgelehnt');
  ok(E.playCard(st, 'p', 'ts3').ok, 'Schneller Zauber im gegnerischen Zug funktioniert');
  ok(E.speedLabel({ id: 'spiegeltrank' }) === 'Schneller Zauber' && E.speedLabel({ id: 'wein' }) === 'Großer Zauber', 'Tempo-Kennzeichnung groß/schnell');
})();

// Reihen: Vorderreihe, Hinterreihe, Wechsel, Ziele und KI
(function () {
  function unit(uid, id, row, side) {
    return { uid: uid, id: id, row: row, lvl: 0, dmg: 0, fresh: false, exhausted: false, verfall: 0, origOwner: side || 'p' };
  }
  function setup() {
    var st = mkCombat(['reisender', 'reisender', 'reisender'], ['reisender', 'reisender', 'reisender']);
    E.startTurn(st, 'p');
    st.p.ash = 10; st.e.hp = 20; st.p.hp = 20;
    return st;
  }
  var st = setup();
  st.p.hand = [{ uid: 'd', id: 'reisender', lvl: 0 }, { uid: 'b', id: 'reisender', lvl: 0 }];
  ok(E.playCard(st, 'p', 'd').ok && E.rowOf(st.p.board[0]) === 'front', 'Wesen kommt standardmäßig in die Vorderreihe');
  ok(E.playCard(st, 'p', 'b', null, 'back').ok && E.rowOf(st.p.board[1]) === 'back', 'Wesen kann direkt in die Hinterreihe gespielt werden');
  ok(E.rowOf({ id: 'reisender' }) === 'front', 'Wesen aus altem Spielstand ohne Reihe stehen vorn');

  st = setup();
  var f = unit('f', 'schildwache', 'front'), m = unit('m', 'schildwache', 'back');
  var r = unit('r', 'skelett_bogen', 'back'), k = unit('k', 'reisender', 'back');
  k.tmpKw = ['fernkampf'];
  st.p.board = [f, m, r, k];
  var enemy = unit('enemy', 'reisender', 'front', 'e');
  ok(E.canAttack(st, 'p', f) && E.canBlock(st, 'p', f, enemy), 'Vorderreihe kann angreifen und blocken');
  ok(!E.canAttack(st, 'p', m), 'Nahkämpfer in Hinterreihe kann nicht angreifen');
  ok(E.canAttack(st, 'p', r) && E.canAttack(st, 'p', k), 'Fernsicht und Fernkampf erlauben Angriff aus Hinterreihe');
  ok(!E.canBlock(st, 'p', m, enemy) && !E.canBlock(st, 'p', r, enemy), 'Hinterreihe kann nie blocken');
  st.e.board = [enemy];
  var aiMap = E.aiChooseBlocks(st, 'p', ['enemy']);
  ok(Object.keys(aiMap).every(function (x) { return aiMap[x] === 'f'; }), 'KI weist nur Wesen der Vorderreihe als Blocker zu');
  st.e.board = [];
  st = setup();
  f = unit('f', 'schildwache', 'front'); m = unit('m', 'schildwache', 'back');
  st.p.board = [f, m];
  var ash = st.p.ash;
  ok(E.moveRow(st, 'p', 'f', 'back').ok && f.row === 'back' && st.p.ash === ash, 'Reihenwechsel ist kostenlos');
  ok(!E.canAttack(st, 'p', f), 'Nach Reihenwechsel kein Angriff mehr');
  ok(!E.moveRow(st, 'p', 'f', 'front').ok && f.row === 'back', 'Nur ein Reihenwechsel pro Wesen und Zug');
  st.phase = 'combat';
  ok(!E.moveRow(st, 'p', 'm', 'front').ok, 'Kein Reihenwechsel in der Kampfphase');
  st.phase = 'main2';
  ok(E.moveRow(st, 'p', 'm', 'front').ok, 'Reihenwechsel in zweiter Hauptphase erlaubt');
  ok(!E.canAttack(st, 'p', m), 'Nach Wechsel nach vorn kein Angriff');
  E.startTurn(st, 'e');
  ok(!E.moveRow(st, 'p', 'f', 'front').ok, 'Kein Reihenwechsel im gegnerischen Zug');
  E.startTurn(st, 'p');
  ok(E.canAttack(st, 'p', m) && E.moveRow(st, 'p', 'f', 'front').ok, 'Im nächsten eigenen Zug wieder Angriff und Reihenwechsel möglich');

  st = setup();
  f = unit('f', 'reisender', 'front'); var back = unit('back', 'schildwache', 'front', 'e');
  var protectedUnit = unit('protected', 'waldhueter', 'back', 'e');
  var banned = unit('banned', 'harn', 'back', 'e');
  st.p.board = [f]; st.e.board = [back, protectedUnit, banned];
  ok(!E.canCombatTarget(st, 'e', protectedUnit) && E.combatTargets(st, 'e').map(function (u) { return u.uid; }).join() === 'back', 'Vorderreihe schützt Hinterreihe vor Kampfzielen');
  E.resolveAttack(st, 'p', ['f'], {}, { f: 'protected' });
  ok(protectedUnit.dmg === 0 && st.e.hp === 19, 'Ungeblockter Angriff schädigt geschützte Hinterreihe nicht');

  st.phase = 'main'; st.p.ash = 10;
  st.p.hand = [{ uid: 'spell', id: 'glutphiole', lvl: 0 }, { uid: 'spell2', id: 'glutphiole', lvl: 0 }];
  var targets = E.validTargets(st, 'p', st.p.hand[0]).map(function (u) { return u.uid; });
  ok(targets.indexOf('protected') >= 0 && targets.indexOf('banned') < 0, 'Direkter Zauber kann Hinterreihe anzielen, aber nicht Bannfest');
  ok(E.playCard(st, 'p', 'spell', 'protected').ok && protectedUnit.dmg === 2, 'Direkter Zauber schädigt geschützte Hinterreihe');

  st.e.board = [protectedUnit];
  f.exhausted = false;
  ok(E.canCombatTarget(st, 'e', protectedUnit), 'Ohne Vorderreihe ist Hinterreihe ein Kampfziel');
  E.resolveAttack(st, 'p', ['f'], {}, { f: 'protected' });
  ok(st.e.board.length === 0, 'Kampfschaden erreicht ungeschützte Hinterreihe');

  st = setup();
  f = unit('f', 'reisender', 'front'); m = unit('m', 'schildwache', 'back');
  st.p.board = [m]; st.e.board = [f]; f.origOwner = 'e';
  E.resolveAttack(st, 'e', ['f'], { f: 'm' });
  ok(st.p.hp === 19 && m.dmg === 0, 'Ungültiger Block aus der Hinterreihe verhindert keinen Schaden');

  st = setup();
  var w1 = unit('w1', 'junger_russwolf', 'front'), w2 = unit('w2', 'russwolf', 'back');
  st.p.board = [w1, w2];
  ok(E.stat(w1, st.p, st).atk === 2 && E.stat(w2, st.p, st).atk === 3, 'Unterstützung wirkt zwischen beiden Reihen');
  st.p.hand = [{ uid: 'support', id: 'nebeltrank', lvl: 0 }, { uid: 'h', id: 'harn', lvl: 0 }];
  ok(E.playCard(st, 'p', 'support', 'w2').ok && E.hasKw(w2, 'schleier', st.p, st), 'Unterstützender Zauber wirkt auf Hinterreihe');

  st = setup();
  st.e.board = [unit('ef', 'knochenwaechter', 'front', 'e')];
  ok(E.aiRowFor(st, 'e', { id: 'skelett_bogen' }) === 'back', 'KI stellt Fernkämpfer nach hinten');
  ok(E.aiRowFor(st, 'e', { id: 'junger_russwolf' }) === 'back', 'KI stellt schwache Unterstützer nach hinten');
  ok(E.aiRowFor(st, 'e', { id: 'knochenwaechter' }) === 'front', 'KI stellt robuste Nahkämpfer nach vorn');
  E.startTurn(st, 'e'); st.e.ash = 10;
  st.e.hand = [{ uid: 'aib', id: 'skelett_bogen', lvl: 0 }];
  E.aiPlayAll(st, 'e');
  var archer = st.e.board.filter(function (u) { return u.id === 'skelett_bogen'; })[0];
  ok(archer && archer.row === 'back', 'KI spielt Bogenschützen in die Hinterreihe');
})();

// BP-9: Aufwerten nur beim Schmied, Kosten nach Seltenheit und Anzahl
(function () {
  var G = global.AKGAME, run = G.newRun('nebelwanderer', 'T', G.newMeta(), 12);
  var cards = [1, 2, 3, 4, 1].map(function (rar, i) {
    var id = Object.keys(C).filter(function (x) { return C[x].rar === rar && C[x].pool; })[0];
    var c = { uid: 'up' + i, id: id, lvl: 0 };
    run.deck.push(c);
    return c;
  });
  run.gold = 500;
  ok(!G.upgrade(run, cards[0].uid).ok && !G.upgrade(run, cards[0].uid, 'maera').ok && run.gold === 500, 'Kein Aufwerten außerhalb einer Schmiede');
  ok(!G.upgrade(run, cards[0].uid, 'branna').ok, 'Kein Aufwerten in gesperrter Schmiede');
  run.step = 3;
  ok(cards.slice(0, 4).map(function (c) { return G.upCost(c, run); }).join() === '20,30,44,60', 'Aufwertungskosten nach Seltenheit');
  var r1 = G.upgrade(run, cards[0].uid, 'branna');
  ok(r1.ok && r1.price === 20 && run.gold === 480 && cards[0].lvl === 1, 'Schmied wertet Karte auf');
  ok(!G.upgrade(run, cards[0].uid, 'branna').ok && run.gold === 480, 'Karte nur einmal aufwertbar');
  ok(G.upCost(cards[4], run) === 25, 'Weitere Aufwertung wird teurer');
  G.sell(run, cards[0].uid);
  ok(G.upCost(cards[4], run) === 25, 'Verkauf setzt Aufwertungszuschlag nicht zurück');
  run.gold = 10;
  ok(!G.upgrade(run, cards[4].uid, 'branna').ok && !cards[4].lvl && run.gold === 10, 'Aufwerten ohne genug Gold abgelehnt');
})();


// BP-11: Leben 25 ohne Obergrenze
(function () {
  ok(D.START_HP === 25, 'START_HP ist 25');
  ok(Object.keys(D.HEROES).every(function (id) { return D.HEROES[id].hp === 25; }), 'Alle Helden starten mit 25 Leben');
  ok(Object.keys(D.ENEMIES).every(function (id) { return D.ENEMIES[id].hp === 25; }), 'Alle Gegner starten mit 25 Leben');
  var st = E.newCombat({ seed: 11, playerDeck: mkDeck(['brot_dach','brot_dach','brot_dach','brot_dach','brot_dach','brot_dach']), enemyDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender','reisender']) });
  ok(st.p.hp === 25 && st.e.hp === 25, 'Kampf startet mit 25 zu 25 Leben');
  st.p.ash = 5; st.p.maxAsh = 5;
  st.p.hand = [{ uid: 'h1', id: 'brot_dach', lvl: 0 }];
  E.playCard(st, 'p', 'h1');
  ok(st.p.hp === 29, 'Heilung steigt über 25 ohne Obergrenze (ist ' + st.p.hp + ')');
})();


// BP-11 Meilenstein 2: Boss-Regel, Reihen-Synergien, Element-Reaktionen, Ausrüstungs-Sets
(function () {
  var stB = E.newCombat({ seed: 21, playerDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender']), enemyDeck: mkDeck(['gruftzombie','gruftzombie','gruftzombie','gruftzombie','gruftzombie','gruftzombie']), specialRule: D.ENEMIES.morhild.specialRule });
  stB.e.board = []; stB.e.discard = [{ uid: 'dz1', id: 'gruftzombie', lvl: 0 }];
  stB.turn = 3;
  E.startTurn(stB, 'e');
  ok(stB.e.board.length === 1 && stB.e.board[0].id === 'gruftzombie' && (E.stat(stB.e.board[0], stB.e, stB).def - stB.e.board[0].dmg) === 1, 'Boss-Regel Knochenruf erhebt Wesen mit 1 Stand');

  var stR = E.newCombat({ seed: 22, locIdx: 0, playerDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender']), enemyDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender']) });
  var sw = { uid: 'sw1', id: 'schildtraeger_vael', lvl: 0, dmg: 0, fresh: false, row: 'front' };
  var sp = { uid: 'sp1', id: 'spaeher_rat', lvl: 0, dmg: 0, fresh: false, row: 'back' };
  var fl = { uid: 'fl1', id: 'lanzen_flanke', lvl: 0, dmg: 0, fresh: false, row: 'front' };
  var vs = { uid: 'vs1', id: 'pluenderer_gasse', lvl: 0, dmg: 0, fresh: false, row: 'front' };
  stR.p.board = [sw, sp, fl, vs];
  ok(E.stat(sp, stR.p, stR).def === C.spaeher_rat.def + 1, 'Schildwall gibt Hinterreihe +0/+1');
  ok(E.stat(sp, stR.p, stR).atk === C.spaeher_rat.atk + 1, 'Deckung gibt Hinterreihe +1/+0 bei Vorderreihe');
  ok(E.stat(fl, stR.p, stR).atk === C.lanzen_flanke.atk + 1, 'Flanke gibt Vorderreihe +1/+0 bei Hinterreihe');
  E.resolveAttack(stR, 'p', ['vs1'], {});
  ok(vs.row === 'back', 'Vorstoß wechselt nach Angriff in die Hinterreihe');

  var stE = E.newCombat({ seed: 23, playerDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender']), enemyDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender']) });
  var uFr = { uid: 'ufr', id: 'reisender', lvl: 0, dmg: 0, fresh: false, frozen: 1, exhausted: true, row: 'front' };
  stE.p.board = [uFr]; stE.p.ash = 5; stE.p.maxAsh = 5;
  stE.p.hand = [{ uid: 'f1', id: 'burgwache', lvl: 0 }];
  E.playCard(stE, 'p', 'f1');
  ok(!uFr.frozen && !uFr.exhausted, 'Element-Reaktion Schmelze: Feuer-Wesen taut eigenes gefrorenes Wesen auf');

  var stL = E.newCombat({ seed: 24, playerDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender']), enemyDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender']) });
  var lightU = { uid: 'lu', id: 'glockenwaechter', lvl: 0, dmg: 0, fresh: false, row: 'front' };
  var nekU = { uid: 'nu', id: 'namenloser', lvl: 0, dmg: 0, fresh: false, row: 'front' };
  stL.p.board = [lightU]; stL.e.board = [nekU];
  E.resolveAttack(stL, 'p', ['lu'], { lu: 'nu' });
  ok(stL.e.board.length === 0, 'Element-Reaktion Läuterung: Licht verbannt Verderbnis-Wesen statt Wiederkehr');

  var stS = E.newCombat({ seed: 25, playerDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender']), enemyDeck: mkDeck(['reisender','reisender','reisender','reisender','reisender']) });
  var tr = { uid: 'tr1', id: 'reisender', lvl: 0, dmg: 0, fresh: false, row: 'front' };
  stS.p.board = [tr];
  stS.p.equips = [
    { uid: 'eq1', id: 'aschenklinge', lvl: 0, bearer: 'tr1' },
    { uid: 'eq2', id: 'aschenschild', lvl: 0, bearer: 'tr1' }
  ];
  var sets = E.activeEqSets(stS.p, 'tr1');
  var stTr = E.stat(tr, stS.p, stS);
  ok(sets.length === 1 && sets[0].id === 'branna_stahl', 'Ausrüstungs-Set aktiv bei 2 Teilen');
  ok(stTr.atk === C.reisender.atk + 2 + 1 && stTr.def === C.reisender.def + 2 + 1 && E.hasKw(tr, 'durchbruch', stS.p, stS), 'Set-Bonus (+1/+1 & Durchbruch) wirkt auf Träger');
})();


/* ---------- BP-12: Heldenprofil ---------- */
(function () {
  require('../js/profile.js');
  var Gm = global.AKGAME, P = global.AKPROFILE;
  var meta = Gm.newMeta();
  var p = P.ensure(meta);
  ok(p.level === 1 && p.xp === 0 && P.FACS.every(function (f) { return p.rep[f] === 0; }), 'Profil: Standardwerte für altes Meta');
  var old = { cards: [], gold: 0 }; P.ensure(old); ok(old.profile && old.profile.level === 1, 'Profil: Migration ohne profile-Feld');

  var run = Gm.newRun('nebelwanderer', 'Test', meta, 5);
  P.onRunStart(meta, run);
  ok(p.titles.indexOf('wanderer') >= 0 && p.activeTitle === 'wanderer', 'Profil: Titel Wanderer beim Start');

  var res = P.onFight(meta, run, { won: true, enemy: D.ENEMIES.taschendiebin, hp: 25 });
  ok(p.xp === 20 && res.xp === 20, 'Profil: 20 EP für Sieg');
  ok(p.rep.gasse === -1, 'Profil: Sieg gegen Fraktion senkt deren Ruf');
  ok(p.titles.indexOf('ungebrochen') >= 0, 'Profil: Ungebrochen bei Sieg mit ≥25 Leben');
  P.onFight(meta, run, { won: true, enemy: D.ENEMIES.morhild, hp: 10 });
  ok(p.level === 2 && p.pending.length >= 1 && p.pending[0].offer.length === 3, 'Profil: Boss 60 EP → Stufe 2 mit 3 Vorteilen');
  ok(p.titles.indexOf('kryptenbrecher') >= 0, 'Profil: Kryptenbrecher nach Morhild');
  var pick = p.pending[0].offer[0];
  ok(P.choosePerk(meta, pick).ok && p.pending.length === 0 && p.perks[pick] === 1, 'Profil: Vorteilswahl wird übernommen');
  ok(!P.choosePerk(meta, pick).ok, 'Profil: keine Wahl ohne offenen Aufstieg');
  var xpBeforeLoss = p.xp; P.onFight(meta, run, { won: false, enemy: D.ENEMIES.russwolf, hp: 0 });
  ok(p.stats.lost === 1 && (p.xp === xpBeforeLoss + 5 || p.level > 2), 'Profil: 5 EP bei Niederlage');

  var repBefore = p.rep.krone;
  P.onEvent(meta, run, 'wolf_am_pfad', 'krone');
  ok(p.rep.krone === repBefore + 1, 'Profil: Ereigniswahl ändert Ruf');
  P.onEvent(meta, run, 'wolf_am_pfad', 'allein');
  ok(p.rep.gasse === 0 && p.rep.krone === repBefore, 'Profil: eigene Rechnung +Gasse −Vael');

  // Preise: Ruf & Vorteile
  p.rep.gasse = 2;
  ok(Gm.buyPrice(run, 'maera', 'wein') === Math.max(1, Math.round(Gm.price('wein') * 0.9)), 'Profil: Ruf +2 → 10 % Rabatt bei Maera');
  p.rep.gasse = 3; p.rep.nebel = 0; p.rep.nekro = 0;
  ok(P.priceFactor(meta, 'maera') === 0.8, 'Profil: Ruf +3 → 20 % Rabatt');
  p.rep.gasse = -2;
  ok(P.priceFactor(meta, 'maera') === 1.1, 'Profil: Ruf −2 → Preise +10 %');
  p.rep.gasse = 0;
  p.perks.feilschen = 1;
  ok(Gm.buyPrice(run, 'maera', 'wein') === Gm.price('wein') - 1, 'Profil: Feilschen −1 Gold');
  p.perks.schmied = 1;
  var inst = run.deck[0];
  ok(Gm.upCost(inst, run, 'branna') === (D.UPCOST[C[inst.id].rar] || 28) - 3, 'Profil: Schmiedekunde −3 Gold');
  p.perks.weiter = 1;
  ok(Gm.minDeck(run) === 19, 'Profil: Weiter Rucksack → Minimum 19');

  // Startboni
  p.perks.zaeh = 2; p.perks.wegzehrung = 1; p.perks.vorsorge = 1; p.activeTitle = 'kryptenbrecher';
  var run2 = Gm.newRun('nebelwanderer', 'Test', meta, 6);
  ok(run2.startHpBonus === 2, 'Profil: Zäh +2 Startleben-Bonus');
  ok(run2.gold === D.START_GOLD + 3 + 2, 'Profil: Wegzehrung +3 und Kryptenbrecher +2 Startgold');
  ok(run2.deck.length === run.deck.length + 1, 'Profil: Vorsorge +1 Startkarte');

  // Stufengrenze
  P.addXp(meta, 5000);
  ok(p.level === P.MAX_LEVEL && p.xp === 0, 'Profil: Höchststufe 10');
  ok(P.setTitle(meta, 'veteran') === (p.titles.indexOf('veteran') >= 0), 'Profil: nur erhaltene Titel aktivierbar');
})();

/* === 13. Neue Fraktionen, Schlüsselwörter, Kombos & Gebiete I–IV (BP-11) === */
(function () {
  var G = global.AKGAME;
  function mkD(ids) { return ids.map(function (id, n) { return { id: id, uid: 't' + n + '_' + id }; }); }
  ok(D.FACTIONS.fahrende && D.FACTIONS.gilde && D.FACTIONS.kult, '3 neue Fraktionen vorhanden');
  ok(D.FACTIONS.kult.elem === 'Blut' && /Blut-Kult/.test(D.FACTIONS.kult.desc), 'Gütige Hände als Blut-Kult angelegt');
  ok(D.REGION_ORDER.length === 4, '4 Gebiete in REGION_ORDER');
  D.REGION_ORDER.forEach(function (rid) {
    var reg = D.REGIONS[rid];
    ok(reg && reg.steps.length === 10 && reg.shops.length === 2, 'Gebiet ' + rid + ' hat 10 Schritte & 2 Händler');
  });

  // Vorzeichen (Fahrende): zieht 1 Karte
  var st = E.newCombat({ playerDeck: mkD(['reisender', 'reisender', 'reisender', 'reisender', 'reisender', 'reisender', 'reisender', 'reisender']), enemyDeck: mkD(['reisender', 'reisender']), seed: 501 });
  E.startTurn(st, 'p');
  st.p.ash = 6;
  var vm = { id: 'held_morwen', uid: 'vm_test' }; st.p.hand.push(vm);
  var hBefore = st.p.hand.length;
  E.playCard(st, 'p', vm.uid);
  ok(st.p.hand.length >= hBefore, 'Vorzeichen zieht 1 Karte (Hand >= vorher)');

  // Weglos (Fahrende): kann nach Positionswechsel noch angreifen
  var stW = E.newCombat({ playerDeck: mkD(['windlaeufer', 'reisender']), enemyDeck: mkD(['reisender']), seed: 502 });
  E.startTurn(stW, 'p'); stW.p.ash = 5;
  var wlC = { id: 'windlaeufer', uid: 'wl_test' }; stW.p.hand.push(wlC);
  E.playCard(stW, 'p', wlC.uid, null, 'back');
  var wl = stW.p.board.filter(function (u) { return u.uid === 'wl_test'; })[0];
  wl.fresh = false;
  E.moveRow(stW, 'p', wl.uid);
  ok(E.rowAllowsAttack(stW, 'p', wl), 'Weglos erlaubt Angriff trotz Reihenwechsel');

  // Pfand & Vertrag (Gilde)
  var stG = E.newCombat({ playerDeck: mkD(['pfandleiher', 'schuldschein_bote', 'reisender', 'reisender']), enemyDeck: mkD(['reisender']), seed: 503 });
  E.startTurn(stG, 'p'); stG.p.ash = 5;
  var pf = { id: 'pfandleiher', uid: 'pf_test' }; stG.p.hand.push(pf);
  var ashBefore = stG.p.ash;
  E.playCard(stG, 'p', pf.uid);
  ok(stG.p.ash === ashBefore - D.CARDS.pfandleiher.cost + 2 && stG.p.pfandDue === 1, 'Pfand gibt sofort +2 Asche & merkt 1 Zins');

  // Hingabe & Unterwandert (Gütige Hände Kult)
  var stK = E.newCombat({ playerDeck: mkD(['stiller_helfer', 'blutdiener_kult', 'reisender']), enemyDeck: mkD(['reisender']), seed: 504 });
  E.startTurn(stK, 'p'); stK.p.ash = 6;
  var bd = { id: 'blutdiener_kult', uid: 'bd_test' }; stK.p.hand.push(bd);
  var hpBefore = stK.p.hp;
  E.playCard(stK, 'p', bd.uid);
  ok(stK.p.hp === hpBefore - 2, 'Hingabe kostet 2 eigenes Leben beim Ausspielen');
  var sh = { id: 'stiller_helfer', uid: 'sh_test' }; stK.p.hand.push(sh);
  E.playCard(stK, 'p', sh.uid);
  var hpPreDeath = stK.p.hp, corrPre = stK.e.corr;
  E.startTurn(stK, 'e'); stK.phase = 'main'; stK.e.ash = 5; var spKill = { id: 'aderlass', uid: 'gk_test' }; stK.e.hand.push(spKill); E.playCard(stK, 'e', 'gk_test', 'sh_test');
  ok(stK.p.hp === hpPreDeath + 2 && stK.e.corr === corrPre + 1, 'Unterwandert heilt +2 Leben und gibt +1 Korruption bei Tod');

  // Kombo-Karten & Seltene Helden
  ['grabesschuld', 'zoll_sold', 'glocken_rueckhalt', 'nebel_wind', 'schmuggler_vertrag', 'blut_verderbnis'].forEach(function (cid) {
    ok(D.CARDS[cid] && D.CARDS[cid].comboFacs && D.CARDS[cid].comboFacs.length === 2, 'Kombo-Karte ' + cid + ' vorhanden');
  });
  ['held_morwen', 'held_kael', 'held_fenwick', 'held_varus'].forEach(function (cid) {
    ok(D.CARDS[cid] && D.CARDS[cid].rar === 4, 'Seltener Held ' + cid + ' (rar 4) vorhanden');
  });

  // Gebietsfreischaltung I -> II -> III -> IV & Ereignisketten
  var run = G.newRun('nebelwanderer', 'Test', G.newMeta(), 901);
  ok(G.regionUnlocked(run, 'unterorten') && !G.regionUnlocked(run, 'duesterwald'), 'Initial nur Gebiet I frei');
  run.step = 9;
  var win1 = G.winFight(run);
  ok(win1.unlocked === 'duesterwald' && G.regionUnlocked(run, 'duesterwald'), 'Sieg über Morhild schaltet Gebiet II (Düsterwald) frei');
  ok(G.setRegion(run, 'duesterwald') && run.region === 'duesterwald', 'Wechsel nach Düsterwald funktioniert');
  G.applyEvent(run, 'vergessene_kapelle', 'morwen_quest');
  ok(run.flags.kultSpur && run.deck.some(function (c) { return c.id === 'held_morwen'; }), 'Nebenquest vergibt Heldenkarte & setzt Kult-Spur');
  run.step = 9;
  var win2 = G.winFight(run);
  ok(win2.unlocked === 'kreuzung' && G.regionUnlocked(run, 'kreuzung'), 'Sieg über Hella schaltet Gebiet III (Kreuzung/Berum) frei');
  G.setRegion(run, 'kreuzung');
  run.step = 9;
  var win3 = G.winFight(run);
  ok(win3.unlocked === 'aschenstadt' && G.regionUnlocked(run, 'aschenstadt'), 'Sieg über Lothar Brem schaltet Gebiet IV (Aschenstadt) frei');
  G.setRegion(run, 'aschenstadt');
  run.step = 9;
  var win4 = G.winFight(run);
  ok(win4.last && run.result === 'win', 'Sieg über Mutter Vaelis beendet den Gesamtlauf siegreich');
})();

/* === 14. Schwierigkeitsgrade & KI-Reaktion === */
(function () {
  ok(D.DIFFICULTIES && D.DIFFICULTIES.leicht && D.DIFFICULTIES.normal && D.DIFFICULTIES.schwer, '3 Schwierigkeitsgrade definiert');
  var mk6 = function () { return ['reisender','reisender','reisender','reisender','reisender','reisender','reisender'].map(function (id, i) { return { uid: 'd' + i, id: id, lvl: 0 }; }); };
  var stL = E.newCombat({ playerDeck: mk6(), enemyDeck: mk6(), difficulty: 'leicht', seed: 11 });
  var stN = E.newCombat({ playerDeck: mk6(), enemyDeck: mk6(), difficulty: 'normal', regionIdx: 1, seed: 11 });
  var stS = E.newCombat({ playerDeck: mk6(), enemyDeck: mk6(), difficulty: 'schwer', regionIdx: 1, seed: 11 });
  ok(stL.e.hp === 25 && stN.e.hp === 25 && stS.e.hp === 25, 'Alle Schwierigkeitsgrade starten mit genau 25 Leben');
  ok(stL.e.hand.length === 4 && stN.e.hand.length === 5 && stS.e.hand.length === 5, 'Normal/Schwer geben Gegner +1 Startkarte statt HP');
  E.startTurn(stS, 'p'); E.startTurn(stS, 'e');
  ok(stS.e.ash === 2, 'Schwer gibt Gegner +1 Start-Asche in Runde 1');
})();


/* === 15. Heldenprofil-Verknüpfung (Elite-EP, Ruf +3 Sonderangebot, Ruf -2 Elite) === */
(function () {
  var P = global.AKPROFILE, G = global.AKGAME;
  var meta = G.newMeta();
  var p = P.ensure(meta);
  ok(P.FACS.indexOf('fahrende') >= 0 && P.FACS.indexOf('gilde') >= 0 && P.FACS.indexOf('kult') >= 0, 'Profil kennt alle 3 neuen Fraktionen');
  var rElite = P.onFight(meta, null, { enemy: D.ENEMIES.glashexe_elite, won: true, hp: 20 });
  ok(rElite.xp === P.XP.elite && p.stats.eliteWon === 1 && p.titles.indexOf('elitejaeger') >= 0, 'Elite-Gegner gibt 35 EP & Titel Elitejäger');
  p.rep.nebel = 3;
  var runRep = G.newRun('nebelwanderer', 'Ruf', meta, 77);
  var stock = G.makeShop(runRep, 'maera');
  ok(stock.length === 7 && stock[6].special === true, 'Ruf +3 schaltet Sonderangebot beim passenden Händler frei');
  p.rep.gasse = -2;
  var host = G.hostileEliteFor(runRep);
  ok(host && host.fac === 'gasse' && host.enemyId === 'kael_elite', 'Ruf -2 ermöglicht feindliche Elite-Begegnung');
})();

console.log('Regeltests:', pass, 'OK,', fail, 'FAIL');
if (fail > 0) process.exit(1);
console.log('ALLE REGELTESTS OK');

