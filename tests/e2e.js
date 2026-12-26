const { chromium } = require('playwright-core');
const path = require('path');
const ROOT = '/workspace/aschekrone/kartenspiel-test';
const URL = 'file://' + ROOT + '/index.html';
const SHOT = ROOT + '/screens/';
const HERO = process.argv[2] || 'nebelwanderer';
const SEEDS = (process.argv[3] || '1,2,3,4,5,6,7,8').split(',').map(Number);
const SHOTS = process.argv[4] !== 'noshots';

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const errors = []; const report = { hero: HERO, attempts: [] };
  async function runSeed(seed, shots) {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 860 } });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push('console.' + m.type() + ': ' + m.text()); });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('requestfailed', r => errors.push('requestfailed: ' + r.url()));
    page.on('response', r => { if (r.status() >= 400) errors.push('http ' + r.status() + ' ' + r.url()); });
    await page.addInitScript(s => {
      window.AK_FAST = true;
      let a = s; Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    }, seed);
    await page.goto(URL);
    const shot = async n => { if (shots) { await page.evaluate(() => Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })))); await page.screenshot({ path: SHOT + n + '.png' }); } };
    await shot('01-menue');
    await page.click('[data-act=origin][data-id=' + HERO + ']');
    await page.fill('#hname', 'Elja');
    await page.click('[data-act=start]');
    await shot('02-hauptkarte');
    // Hauptkarte: Gebietsleiste, Marker, Detailfenster
    const mk = await page.evaluate(() => [...document.querySelectorAll('.mk')].map(b => b.dataset.id + ':' + [...b.classList].find(c => c.startsWith('s-'))));
    if (mk.join(',') !== 'event:s-open,shop:s-open,fight1:s-locked,fight2:s-locked,boss:s-locked') throw new Error('Marker-Status falsch: ' + mk.join(','));
    if (await page.locator('.regtab').count() !== 4 || await page.locator('.regtab.locked').count() !== 3) throw new Error('Gebietsleiste falsch');
    await page.click('.regtab[data-id=duesterwald]');
    if (!(await page.textContent('.detail')).includes('Gesperrtes Gebiet')) throw new Error('Gesperrtes Gebiet ohne Hinweis');
    await page.click('.regtab[data-id=unterorten]');
    // Händler über den Marker auf der Hauptkarte
    await page.click('.mk[data-id=shop]');
    await page.click('.detail [data-act=nav][data-to=shop]');
    for (let guard = 0; guard < 8; guard++) {
      const idx = await page.evaluate(() => {
        const r = AKAPP.run, D = AKDATA, C = D.CARDS, E = AKENGINE, G = AKGAME, h = D.HEROES[r.heroId];
        const stand = E.standing(r.deck, h.facs); let best = -1, bi = -1;
        r.shop.forEach((w, i) => { if (w.sold) return; const b = C[w.id]; if (r.gold < G.price(w.id)) return; const sc = b.rar * 2 + (stand.indexOf(b.fac) >= 0 ? 3 : (b.fac === 'n' ? 1 : -3)) + (b.type === 'person' ? 1 : 0); if (sc > best && sc > 2) { best = sc; bi = i; } });
        return bi;
      });
      if (idx < 0) break;
      await page.click('[data-act=pickw][data-i="' + idx + '"]');
      if (guard === 0) await shot('03-haendler');
      await page.click('[data-act=buy]');
    }
    // Aufwerten (beste Person mit Rar>=2)
    const upKey = await page.evaluate(() => {
      const r = AKAPP.run, C = AKDATA.CARDS, G = AKGAME;
      const cand = r.deck.filter(c => !c.lvl && C[c.id].type === 'person' && C[c.id].rar >= 2 && r.gold >= G.upCost(c)).sort((a, b) => C[b.id].rar - C[a.id].rar);
      return cand.length ? cand[0].id + ':0' : null;
    });
    if (upKey) { await page.click('[data-act=pickd][data-key="' + upKey + '"]'); await shot('03b-haendler-aufwerten'); await page.click('[data-act=upg]'); }
    // Verkaufen-Test: eine Reisender/Glutphiole verkaufen nur wenn vorhanden (prüft Verkaufsweg)
    const sellKey = await page.evaluate(() => { const r = AKAPP.run; const c = r.deck.find(c => c.id === 'reisender' && !c.lvl); return c ? 'reisender:0' : null; });
    if (sellKey) { await page.click('[data-act=pickd][data-key="' + sellKey + '"]'); await page.click('[data-act=sell]'); }
    await page.click('[data-act=nav][data-to=map]');
    // Reload-Test: Spielstand bleibt
    await page.reload();
    await page.waitForSelector('[data-act=continue]');
    await page.click('[data-act=continue]');
    // Ereignis über den Marker
    await page.click('.mk[data-id=event]');
    await page.click('.detail [data-act=goevent]');
    await shot('04-ereignis');
    const choice = ['harn', 'tamsin', 'allein'][seed % 3];
    await page.click('[data-act=choose][data-id=' + choice + ']');
    await shot('04b-ereignis-ergebnis');
    await page.click('[data-act=evdone]');
    const att = { seed, choice, fights: [], result: null, shots: [] };
    // Kämpfe
    let shotCombat = false, shotBlock = false;
    for (let f = 0; f < 3; f++) {
      const mid = ['fight1', 'fight2', 'boss'][f];
      await page.click('.mk[data-id=' + mid + ']');
      if (await page.locator('.detail [data-act=fight]').count() !== 1) throw new Error('Kampfmarker ' + mid + ' ohne Startknopf');
      await page.click('.detail [data-act=fight]');
      let turns = 0;
      while (true) {
        const ph = await page.evaluate(() => { const c = AKAPP.combat; return c ? c.phase + ':' + (c.busy ? 'b' : '-') : 'none'; });
        if (ph.startsWith('over')) break;
        if (ph === 'none') throw new Error('Kampf verschwunden');
        if (ph.startsWith('block')) {
          if (shots && !shotBlock) { shotBlock = true; }
          const pairs = await page.evaluate(() => { const c = AKAPP.combat, st = c.state; return E_blocks = AKENGINE.aiBlocks(st, 'p', c.incoming); });
          for (const a of Object.keys(pairs)) {
            await page.click('[data-act=card][data-uid="' + pairs[a] + '"][data-where=pb]');
            await page.click('[data-act=card][data-uid="' + a + '"][data-where=eb]');
          }
          if (shots && Object.keys(pairs).length && !att.blockShot) { await shot('06-kampf-blocken'); att.blockShot = true; }
          await page.click('[data-act=confirmblock]');
          await page.waitForFunction(() => { const c = AKAPP.combat; return !c || c.phase !== 'e' || c.busy === false; }, null, { timeout: 5000 });
          continue;
        }
        if (ph.endsWith('b')) { await page.waitForTimeout(20); continue; }
        // Spielerzug
        turns++; if (turns > 60) throw new Error('Kampf zu lang');
        if (shots && !shotCombat && turns >= 3 && f === 1) {
          const hv = await page.evaluate(() => { const h = AKAPP.combat.state.p.hand.filter(c => AKDATA.CARDS[c.id].type === 'person')[0] || AKAPP.combat.state.p.hand[0]; return h ? h.uid : null; });
          if (hv) await page.hover('[data-uid="' + hv + '"][data-where=hand]');
          await shot('05-kampf'); shotCombat = true;
        }
        for (let g = 0; g < 14; g++) {
          const bp = await page.evaluate(() => { const st = AKAPP.combat.state, b = AKENGINE.bestPlay(st, 'p'); return b ? { uid: b.inst.uid, tgt: b.tgt ? b.tgt.uid : null, need: b.need } : null; });
          if (!bp) break;
          await page.click('[data-act=card][data-uid="' + bp.uid + '"][data-where=hand]');
          await page.click('[data-act=card][data-uid="' + bp.uid + '"][data-where=hand]');
          if (bp.need) {
            const info = await page.evaluate(() => AKAPP.combat.tgtNeed);
            if (info) await page.click('[data-act=card][data-uid="' + bp.tgt + '"][data-where=' + (info === 'own' ? 'pb' : 'eb') + ']');
          }
          const still = await page.evaluate(u => !!AKAPP.combat.state.p.hand.find(c => c.uid === u), bp.uid);
          if (still) { await page.click('[data-act=cancel]'); break; }
        }
        const over = await page.evaluate(() => AKAPP.combat.phase === 'over');
        if (over) break;
        const atk = await page.evaluate(() => { const st = AKAPP.combat.state; return AKENGINE.aiAttackers(st, 'p', 0.6).map(i => i.uid); });
        if (atk.length) {
          for (const u of atk) await page.click('[data-act=card][data-uid="' + u + '"][data-where=pb]');
          await page.click('[data-act=attack]');
        }
        // nach Angriff nochmals spielen
        for (let g = 0; g < 14; g++) {
          const over2 = await page.evaluate(() => AKAPP.combat.phase === 'over'); if (over2) break;
          const bp = await page.evaluate(() => { const st = AKAPP.combat.state, b = AKENGINE.bestPlay(st, 'p'); return b ? { uid: b.inst.uid, tgt: b.tgt ? b.tgt.uid : null, need: b.need } : null; });
          if (!bp) break;
          await page.click('[data-act=card][data-uid="' + bp.uid + '"][data-where=hand]');
          await page.click('[data-act=card][data-uid="' + bp.uid + '"][data-where=hand]');
          if (bp.need) { const info = await page.evaluate(() => AKAPP.combat.tgtNeed); if (info) await page.click('[data-act=card][data-uid="' + bp.tgt + '"][data-where=' + (info === 'own' ? 'pb' : 'eb') + ']'); }
          const still = await page.evaluate(u => !!AKAPP.combat.state.p.hand.find(c => c.uid === u), bp.uid);
          if (still) { await page.click('[data-act=cancel]'); break; }
        }
        const over3 = await page.evaluate(() => AKAPP.combat.phase === 'over'); if (over3) break;
        await page.click('[data-act=end]');
        await page.waitForFunction(() => { const c = AKAPP.combat; return !c || (!c.busy && c.phase !== 'e'); }, null, { timeout: 8000 });
      }
      const res = await page.evaluate(() => ({ r: AKAPP.combat.state.over, t: AKAPP.combat.state.turn, w: AKAPP.combat.state.p.will }));
      att.fights.push(res);
      if (shots && f === 0 && res.r === 'win') await shot('05b-sieg');
      await page.click('[data-act=overdone]');
      if (res.r !== 'win') { att.result = 'lose'; break; }
      await shot('07-belohnung-' + f);
      // Belohnung wählen: erste passende
      const pick = await page.evaluate(() => { const r = AKAPP.run, D = AKDATA, C = D.CARDS, E = AKENGINE, h = D.HEROES[r.heroId], st = E.standing(r.deck, h.facs); let best = null, bs = -99; r.reward.forEach(id => { const b = C[id]; const sc = b.rar * 2 + (st.indexOf(b.fac) >= 0 ? 3 : (b.fac === 'n' ? .5 : -4)); if (sc > bs) { bs = sc; best = id; } }); return best; });
      await page.click('[data-act=rew][data-id="' + pick + '"]');
      const atEnd = await page.evaluate(() => !!AKAPP.run.result);
      if (atEnd) break;
    }
    if (!att.result) att.result = await page.evaluate(() => AKAPP.run.result);
    // Pfadende
    const scr = await page.evaluate(() => document.body.dataset.screen);
    att.screen = scr;
    await shot(att.result === 'win' ? '08-pfadende' : '08-pfadende-niederlage');
    await page.click('[data-act=meta][data-i="0"]');
    await shot('09-pfadende-gespeichert');
    // Reload: Meta bleibt
    await page.reload();
    att.metaAfterReload = await page.evaluate(() => JSON.stringify(AKAPP.meta));
    await page.click('[data-act=ovl][data-o=help]'); await page.keyboard.press('Escape');
    await page.click('[data-act=continue]');
    att.endAfterReload = await page.evaluate(() => document.body.dataset.screen + ':' + !!document.querySelector('[data-act=meta]'));
    await page.click('[data-act=newpath]');
    await page.fill('#hname', 'Zweitpfad'); await page.click('[data-act=start]');
    att.run2 = await page.evaluate(() => ({ gold: AKAPP.run.gold, will: AKAPP.run.will, deck: AKAPP.run.deck.length, meta: AKAPP.meta }));
    await ctx.close();
    return att;
  }
  let won = false;
  for (const seed of SEEDS) {
    const a = await runSeed(seed, SHOTS && !won);
    report.attempts.push(a);
    if (a.result === 'win') { won = true; if (!SHOTS || true) break; }
  }
  report.errors = errors; report.won = won;
  console.log(JSON.stringify(report, null, 1));
  await browser.close();
  process.exit(errors.length || !won ? 1 : 0);
})().catch(e => { console.error('E2E-FEHLER', e); process.exit(2); });
