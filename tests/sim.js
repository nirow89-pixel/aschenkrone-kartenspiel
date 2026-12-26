global.window = undefined;
require('/workspace/aschekrone/kartenspiel-test/js/data.js');
require('/workspace/aschekrone/kartenspiel-test/js/engine.js');
require('/workspace/aschekrone/kartenspiel-test/js/game.js');
const G=globalThis, D=G.AKDATA, Gm=G.AKGAME;
const N=+process.argv[2]||200;
for (const hero of ['ascheadel','nebelwanderer']) {
  const stats={}; let wins=0; const turns=[]; const timeouts=[];
  for (let s=1;s<=N;s++){
    const r=Gm.simRun(hero,s*37+5);
    if(r.result==='win') wins++;
    r.fights.forEach(f=>{const k=f.en; stats[k]=stats[k]||{n:0,w:0,t:0}; stats[k].n++; if(f.over==='win')stats[k].w++; if(f.over==='timeout') stats[k].t++; stats[k].turns=(stats[k].turns||0)+f.turns;});
  }
  console.log(hero,'Pfad-Sieg',(wins/N*100).toFixed(0)+'%');
  Object.keys(stats).forEach(k=>console.log('  ',k,'n',stats[k].n,'Sieg',(stats[k].w/stats[k].n*100).toFixed(0)+'%','Ø Züge',(stats[k].turns/stats[k].n).toFixed(1),'timeout',stats[k].t));
}
