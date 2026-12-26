const { chromium } = require('playwright-core');
const ROOT = '/workspace/aschekrone/kartenspiel-test';
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1024, height: 860 } });
  const errors = []; page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); }); page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.AK_FAST = true; });
  await page.goto('file://' + ROOT + '/index.html');
  const res = []; const ok = (c, m) => { res.push((c ? 'ok   ' : 'FAIL ') + m); };
  await page.click('[data-act=origin][data-id=ascheadel]'); await page.click('[data-act=start]');
  await page.click('[data-act=ovl][data-o=deck]'); ok(await page.isVisible('.modal .decklist'), 'Stapel-Overlay'); await page.keyboard.press('Escape');
  await page.click('[data-act=ovl][data-o=hero]'); ok(await page.isVisible('.hero-layout'), 'Helden-Overlay'); await page.click('.modal [data-act=closeovl]');
  await page.click('.mk[data-id=fight1]'); ok((await page.textContent('.detail')).includes('Erst das Ereignis'), 'Kampf vor Ereignis gesperrt'); ok(await page.locator('.detail [data-act=fight]').count() === 0, 'gesperrter Kampf ohne Startknopf');
  await page.hover('.mk[data-id=shop]'); ok((await page.textContent('.detail h2')).includes('Maera'), 'Hover zeigt Händler-Vorschau');
  await page.click('.regtab[data-id=berum]'); ok((await page.textContent('.detail')).includes('Gesperrtes Gebiet'), 'gesperrtes Gebiet zeigt Hinweis'); await page.click('.regtab[data-id=unterorten]');
  ok(await page.locator('.mk').count() === 5, 'fünf Marker auf der Hauptkarte');
  await page.click('.mk[data-id=event]'); await page.click('.detail [data-act=goevent]'); await page.click('[data-act=choose][data-id=allein]'); await page.click('[data-act=evdone]');
  const gold = await page.evaluate(() => AKAPP.run.gold); ok(gold === 32, 'Allein: +12 Gold (32), ist ' + gold);
  await page.click('.mk[data-id=fight1]'); await page.click('.detail [data-act=fight]');
  // Zustand präparieren
  await page.evaluate(() => {
    const st = AKAPP.combat.state, mk = (id, u) => ({ uid: u, id, lvl: 0, ba: 0, bd: 0, dmg: 0, fresh: false, exhausted: false });
    st.p.hand = [mk('aschenklinge', 'h1'), mk('glutphiole', 'h2'), mk('nebelkind', 'h3'), mk('burgwache', 'h4')];
    st.p.board = [mk('burgwache', 'pb1'), mk('zollreiter', 'pb2')]; st.e.board = [mk('raeuber', 'eb1'), mk('raeuber', 'eb2')];
    st.p.ash = 8; st.p.maxAsh = 8; st.p.standing = ['krone', 'rat']; st.e.will = 18; st.p.will = 20; st.e.hand = []; AKAPP.combat.pvUid = null; AKAPP.render();
  });
  await page.evaluate(() => { AKAPP.combat.msg = ''; }); await page.click('[data-act=cancel]').catch(() => {});
  // Fund: auswählen, zweiter Klick -> Zielmodus, Ziel
  await page.click('[data-uid=h1]'); ok(await page.evaluate(() => AKAPP.combat.sel === 'h1'), 'Karte auswählen');
  await page.click('[data-uid=h1]'); ok(await page.evaluate(() => AKAPP.combat.tgtNeed === 'own'), 'Fund: Zielmodus own');
  ok(await page.locator('.card.tgt').count() === 2, 'Zielmarken auf eigenen Personen');
  await page.click('[data-uid=pb2][data-where=pb]');
  ok(await page.evaluate(() => AKAPP.combat.state.p.board[1].ba === 2 && !AKAPP.combat.tgtNeed), 'Aschenklinge auf Zollreiter (+2)');
  // Glutphiole auf Gegner
  await page.click('[data-uid=h2]'); await page.click('[data-uid=h2]'); ok(await page.evaluate(() => AKAPP.combat.tgtNeed === 'enemy'), 'Zeichen: Zielmodus enemy');
  await page.click('[data-uid=eb1][data-where=eb]'); ok(await page.evaluate(() => AKAPP.combat.state.e.board.length === 1), 'Glutphiole tötet Räuber (3 Schaden)');
  // zu teuer / Fehlermeldung
  await page.evaluate(() => { AKAPP.combat.state.p.ash = 0; }); await page.click('[data-uid=h4]'); await page.click('[data-uid=h4]');
  ok((await page.textContent('#msg')).includes('Asche'), 'Meldung bei zu wenig Asche: ' + (await page.textContent('#msg')));
  await page.evaluate(() => { AKAPP.combat.state.p.ash = 8; }); 
  // Angriff vormerken und ausführen
  await page.click('[data-act=cancel]');
  await page.click('[data-uid=pb2][data-where=pb]'); ok(await page.locator('.card.press').count() === 1, 'Angriff vormerken');
  await page.click('[data-act=attack]'); ok(await page.evaluate(() => { const st = AKAPP.combat.state; return Object.keys(AKAPP.combat.press).length === 0 && (st.e.board.length < 1 || st.e.will < 18) && st.log.some(l => /blockt|Angriff/.test(l)); }), 'Angriff ausgeführt (Block oder Schaden)');
  // Neue Person spielen, ist frisch
  await page.click('[data-uid=h4]'); await page.click('[data-uid=h4]'); await page.click('[data-uid=pb1][data-where=pb]');
  const nb = await page.evaluate(() => AKAPP.combat.state.p.board.length); ok(nb >= 2, 'Person gespielt');
  ok(await page.locator('.card.fresh').count() === 1, 'Frisch-Markierung');
  // Zug beenden -> Gegner -> evtl. Block-Phase
  await page.click('[data-act=end]');
  await page.waitForFunction(() => AKAPP.combat && !AKAPP.combat.busy && AKAPP.combat.phase !== 'e', null, { timeout: 8000 });
  const ph = await page.evaluate(() => AKAPP.combat.phase); ok(['p', 'block', 'over'].includes(ph), 'Gegnerzug endet in Phase ' + ph);
  if (ph === 'block') { await page.click('[data-act=confirmblock]'); await page.waitForFunction(() => !AKAPP.combat.busy && AKAPP.combat.phase !== 'e', null, { timeout: 8000 }); ok(true, 'Blockphase bestätigt'); }
  // Niederlage-Modal erzwingen
  await page.evaluate(() => { const c = AKAPP.combat; c.state.p.will = 0; AKENGINE.check(c.state); c.phase = 'over'; });
  await page.evaluate(() => { const c = AKAPP.combat; c.state.over = 'lose'; }); 
  await page.click('[data-act=nav]', { timeout: 500 }).catch(() => {});
  await page.evaluate(() => { document.querySelector('#app').innerHTML = ''; }); 
  console.log(res.join('\n')); console.log('errors:', JSON.stringify(errors));
  await browser.close(); process.exit(res.some(r => r.startsWith('FAIL')) || errors.length ? 1 : 0);
})().catch(e => { console.error('FEHLER', e.message); process.exit(2); });
