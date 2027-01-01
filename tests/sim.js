/* Balance-Simulation über alle 4 Start-Herkünfte. */
'use strict';
require('../js/data.js');
require('../js/engine.js');
require('../js/game.js');
var Gm = global.AKGAME;
var N = +(process.argv[2] || 200);
Object.keys(global.AKDATA.HEROES).forEach(function (h) {
  var wins = 0, byE = {};
  for (var s = 1; s <= N; s++) {
    var r = Gm.simRun(h, s);
    if (r.result === 'win') wins++;
    r.fights.forEach(function (f) {
      if (!byE[f.enemy]) byE[f.enemy] = { n: 0, w: 0, t: 0 };
      byE[f.enemy].n++; if (f.r === 'win') byE[f.enemy].w++; byE[f.enemy].t += f.t;
    });
  }
  console.log(h.padEnd(14), 'Pfad-Sieg:', Math.round(wins * 100 / N) + '% (n=' + N + ')');
  Object.keys(byE).forEach(function (k) {
    var v = byE[k];
    console.log('  ', k.padEnd(14), 'n', String(v.n).padStart(3), 'Sieg', String(Math.round(v.w * 100 / v.n)).padStart(3) + '%', 'Ø Züge', (v.t / v.n).toFixed(1));
  });
});
