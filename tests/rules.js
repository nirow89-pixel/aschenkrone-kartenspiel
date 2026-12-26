global.window = undefined;
const R='/workspace/aschekrone/kartenspiel-test/js/';
require(R+'data.js'); require(R+'engine.js'); require(R+'game.js');
const G=globalThis, D=G.AKDATA, E=G.AKENGINE, Gm=G.AKGAME, C=D.CARDS;
let fails=0; const ok=(c,m)=>{ if(!c){fails++; console.log('FAIL',m);} else console.log('ok  ',m); };
function mk(ids,pre){ return ids.map((id,i)=>({uid:(pre||'u')+i,id,lvl:0})); }
function setup(pIds,eIds,opt){ opt=opt||{}; const st=E.newCombat({seed:5,playerWill:20,playerDeck:mk(pIds.concat(Array(10).fill('reisender')),'p'),pref:opt.pref||['krone','rat'],enemyName:'E',enemyWill:20,enemyDeck:mk(eIds.concat(Array(10).fill('reisender')),'e'),aggr:.5,talent:opt.talent});
  // Hand setzen
  ['p','e'].forEach(k=>{ const ids=(k==='p'?pIds:eIds); st[k].deck=st[k].deck.concat(st[k].hand); st[k].hand=[]; ids.forEach(id=>{ const i=st[k].deck.findIndex(c=>c.id===id&&!c.taken); const c=st[k].deck.splice(i,1)[0]; st[k].hand.push(c); }); });
  return st; }
// Asche steigt
let st=setup(['burgwache'],['reisender']); E.startTurn(st,'p'); ok(st.p.ash===1&&st.p.maxAsh===1,'Asche Runde 1 = 1'); 
st.p.maxAsh=3; E.startTurn(st,'p'); ok(st.p.ash===4,'Asche steigt +1 je Zug');
// Zoll
st=setup(['burgwache'],['zollreiter','reisender']); E.startTurn(st,'p'); st.p.ash=5; st.e.board.push({uid:'z',id:'zollreiter',lvl:0,ba:0,bd:0,dmg:0});
let ci=E.costInfo(st,'p',st.p.hand[0]); ok(ci.cost===3&&ci.zoll,'Zoll: erste Karte +1 (Kosten 3)');
st.p.played=1; ci=E.costInfo(st,'p',st.p.hand[0]); ok(ci.cost===2,'Zoll nur für die erste Karte');
// Fremde Fraktion
st=setup(['burgwache','nebelkind'],['reisender'],{pref:['krone','rat']}); st.p.standing=['krone','rat'];
ok(E.costInfo(st,'p',st.p.hand.find(c=>c.id==='nebelkind')).cost===2,'Fremde Fraktion +1 Asche');
ok(E.costInfo(st,'p',st.p.hand.find(c=>c.id==='burgwache')).cost===2,'Stehende Fraktion normal');
// Standing aus Stapel
const deck=mk(['burgwache','burgwache','burgwache','bauer','bauer','nebelkind','nebelkind','reisender']);
ok(JSON.stringify(E.standing(deck,['rat','nebel']))==='["krone","rat"]'||JSON.stringify(E.standing(deck,['rat','nebel']))==='["krone","rat"]','Stehende = häufigste zwei');
const deck2=mk(['nebelkind','bauer']); ok(E.standing(deck2,['nebel','rat'])[0]==='nebel','Gleichstand: Herkunft zuerst');
// Preis
st=setup(['nebelkind'],['reisender']); E.startTurn(st,'p'); st.p.standing=['nebel','gasse']; let w=st.p.will; let r=E.play(st,'p',st.p.hand[0].uid); ok(r.ok&&st.p.will===w-1,'Preis kostet 1 Wille');
// Schuld
st=setup(['schuldbuch'],['reisender']); E.startTurn(st,'p'); st.p.standing=['gasse','nebel']; st.p.ash=3; r=E.play(st,'p',st.p.hand[0].uid); ok(st.e.debt===2,'Schuld 2 gelegt'); 
E.endTurn(st,'p'); let ew=st.e.will; E.startTurn(st,'e'); ok(st.e.will===ew-2&&st.e.debt===1,'Schuld zahlt 2, dann sinkt auf 1');
// Stille
st=setup(['wein'],['glocke','glutphiole']); E.startTurn(st,'e'); st.e.standing=['tempel']; st.e.ash=5; E.play(st,'e',st.e.hand.find(c=>c.id==='glocke').uid); E.endTurn(st,'e'); E.startTurn(st,'p'); E.endTurn(st,'p'); E.startTurn(st,'e'); ok(st.e.silence===1,'Ort Stille liefert Marke');
st.active='p'; st.p.ash=5; const hb=st.p.will; r=E.play(st,'p',st.p.hand.find(c=>c.id==='wein').uid); ok(r.countered&&st.p.will===hb,'Stille verhindert Zeichen');
// Gerücht nicht von Stille betroffen
st=setup(['geruecht'],['reisender']); E.startTurn(st,'p'); st.e.silence=1; st.p.ash=2; const hh=st.p.hand.length; E.play(st,'p',st.p.hand[0].uid); ok(st.p.hand.length===hh,'Gerücht wirkt trotz Stille (zog 1)'); 
// Wort
st=setup(['bauer'],['reisender']); E.startTurn(st,'p'); st.p.standing=['rat','krone']; E.play(st,'p',st.p.hand[0].uid); const b=st.p.board[0]; ok(E.stat(b,st.p).atk===1,'Bauer 1 Druck'); E.endTurn(st,'p'); E.startTurn(st,'e'); E.endTurn(st,'e'); E.startTurn(st,'p'); ok(E.stat(b,st.p).atk===2,'Wort: +1/+0 zum nächsten Zug');
// Frisch kann nicht angreifen; Erschöpft kann nicht blocken
st=setup(['burgwache'],['burgwache']); E.startTurn(st,'p'); st.p.standing=['krone','rat']; st.p.ash=3; E.play(st,'p',st.p.hand[0].uid); ok(E.readyAttackers(st,'p').length===0,'Frisch: kein Angriff');
E.endTurn(st,'p'); E.startTurn(st,'e'); E.endTurn(st,'e'); E.startTurn(st,'p'); ok(E.readyAttackers(st,'p').length===1,'Nächster Zug: bereit'); 
st.e.board.push({uid:'eb1',id:'burgwache',lvl:0,ba:0,bd:0,dmg:0}); const pw=st.e.will; E.resolve(st,'p',[st.p.board[0].uid],{}); ok(st.e.will===pw-2,'Ungeblockt: Wille −2'); ok(st.p.board[0].exhausted,'Angreifer erschöpft');
// Block
st=setup(['burgwache'],['burgwache']); E.startTurn(st,'p'); st.p.board.push({uid:'pb',id:'burgwache',lvl:0,ba:0,bd:0,dmg:0}); st.e.board.push({uid:'eb',id:'zollreiter',lvl:0,ba:0,bd:0,dmg:0}); st.e.board.push({uid:'eb2',id:'burgwache',lvl:0,ba:0,bd:0,dmg:0});
E.startTurn(st,'e'); const pww=st.p.will; E.resolve(st,'e',['eb'],{eb:'pb'}); ok(st.p.will===pww&&st.p.board.length===0&&st.e.board.length===1,'Block: Zollreiter 3/2 gegen Burgwache 2/3 – beide fallen, kein Willensschaden');
// Schleier
st=setup(['burgwache'],['nebelkind']); E.startTurn(st,'e'); st.e.board.push({uid:'nk',id:'nebelkind',lvl:0,ba:0,bd:0,dmg:0}); st.p.board.push({uid:'pb',id:'burgwache',lvl:0,ba:0,bd:0,dmg:0}); E.startTurn(st,'e'); const pw2=st.p.will; E.resolve(st,'e',['nk'],{nk:'pb'}); ok(st.p.will===pw2-1,'Schleier: Block wirkungslos');
// Fund-Rabatt
st=setup(['aschenklinge','branna'],['reisender']); E.startTurn(st,'p'); st.p.standing=['rat','krone']; st.p.board.push({uid:'br',id:'branna',lvl:0,ba:0,bd:0,dmg:0}); ok(E.costInfo(st,'p',st.p.hand.find(c=>c.id==='aschenklinge')).cost===1,'Branna: Fund −1 (min 1)');
// Fund-Anlegen
st.p.ash=3; r=E.play(st,'p',st.p.hand.find(c=>c.id==='aschenklinge').uid,'br'); ok(r.ok&&E.stat(st.p.board[0],st.p).atk===5,'Aschenklinge +2 Druck');
// Zeichen ohne Ziel (Glutphiole)
st=setup(['glutphiole'],['reisender']); E.startTurn(st,'p'); const ew2=st.e.will; r=E.play(st,'p',st.p.hand[0].uid); ok(r.ok&&st.e.will===ew2-2,'Glutphiole ohne Person: n−1 an Willen');
// Ort-Limit
st=setup(['ratshalle','burg','glocke'],['reisender']); E.startTurn(st,'p'); st.p.ash=9; st.p.standing=['rat','krone','tempel']; ['ratshalle','burg','glocke'].forEach(id=>E.play(st,'p',st.p.hand.find(c=>c.id===id).uid)); ok(st.p.orts.length===2,'Max. 2 Orte');
// Preis nicht tödlich
st=setup(['nebelkind'],['reisender']); E.startTurn(st,'p'); st.p.will=1; ok(!E.canPlay(st,'p',st.p.hand[0]).ok,'Preis nicht tödlich');
// Upgrade
const up={id:'burgwache',lvl:1}; ok(E.stat(up).atk===3&&E.stat(up).def===4,'Aufwerten Person +1/+1');
// Fuzz
let bad=0, to=0; for(let s=1;s<=1500;s++){ const hero=s%2?'ascheadel':'nebelwanderer', h=D.HEROES[hero]; const run=Gm.newRun(hero,'x',Gm.newMeta(),s); const en=D.ENEMIES[['raeuber','russwolf','harn','tamsin'][s%4]];
  const res=E.simulate({seed:s,playerName:'B',playerWill:20,playerDeck:run.deck,pref:h.facs,enemyName:en.name,enemyWill:en.will,enemyDeck:Gm.enemyDeck(en),aggr:en.aggr,talent:hero==='ascheadel'?'erbe':'wegkunde'});
  const st2=res.st; ['p','e'].forEach(k=>{ const x=st2[k]; if(x.hand.length>9||x.board.length>6||x.orts.length>2||x.ash>12||!isFinite(x.will)||x.ash<0) bad++; });
  if(res.over==='timeout') to++; }
ok(bad===0,'Fuzz 1500 Kämpfe: keine Invariante verletzt'); ok(to===0,'Fuzz: keine Endlos-Kämpfe ('+to+')');
console.log(fails?('FEHLER: '+fails):'ALLE REGELTESTS OK'); process.exit(fails?1:0);
