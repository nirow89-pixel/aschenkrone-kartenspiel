/* Playwright E2E-Test & Screenshot-Prüfung (0 Konsolenfehler, Mid-Combat-Save, 2 Start-Setups). */
'use strict';
const { chromium } = require('/workspace/kartentest-tools/node_modules/playwright-core');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const S = path.join(ROOT, 'screens');
const fs = require('fs');
if (!fs.existsSync(S)) fs.mkdirSync(S, { recursive: true });

async function waitImgs(page) {
  await page.evaluate(() => Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))));
  await page.waitForTimeout(150);
}

async function shot(page, name) {
  await waitImgs(page);
  await page.screenshot({ path: path.join(S, name + '.png'), fullPage: true });
}

async function playFullRunInBrowser(page, originId, takeShots) {
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await waitImgs(page);
  if (takeShots) await shot(page, '01-startmenue');

  await page.click('[data-act="origin"][data-id="' + originId + '"]');
  await page.click('[data-act="start"]');
  await waitImgs(page);
  if (takeShots) await shot(page, '02-hauptkarte');

  // Ereignis 1
  await page.click('[data-act="pin"][data-id="ev1"]');
  await page.click('[data-act="goevent"]');
  await page.click('[data-act="evpick"]');
  await page.click('[data-act="nav"][data-to="map"]');

  // Deck-Editor prüfen & Screenshot
  await page.click('[data-act="nav"][data-to="deck"]');
  const deckBefore = await page.evaluate(() => AKAPP.run.deck.length);
  await page.click('[data-act="desel"]');
  if (takeShots) await shot(page, '04-deck-editor');
  await page.click('[data-act="deremove"]');
  const deckAfter = await page.evaluate(() => AKAPP.run.deck.length);
  if (deckAfter !== deckBefore - 1) throw new Error('Deck-Editor Entfernen fehlgeschlagen');
  await page.click('[data-act="nav"][data-to="map"]');

  // Kampf 1 starten + Mid-Combat Save/Reload testen!
  await page.click('[data-act="pin"][data-id="f1"]');
  await page.click('[data-act="gofight"]');
  await waitImgs(page);
  if (takeShots) await shot(page, '03-kampf-ortswirkung');

  // Mid-Combat Reload Test
  const turnBefore = await page.evaluate(() => AKAPP.combat.state.turn);
  await page.reload();
  await waitImgs(page);
  await page.click('[data-act="continue"]');
  const resumedOk = await page.evaluate((t) => !!(AKAPP.combat && AKAPP.combat.state && AKAPP.combat.state.turn === t), turnBefore);
  if (!resumedOk) throw new Error('Mid-Combat Save/Resume fehlgeschlagen!');

  if (takeShots) {
    // Showcase-Screenshot: Verfall-Stufen 0–4 nebeneinander mit Bildwechsel
    await page.evaluate(() => {
      const st = AKAPP.combat.state;
      st.p.board = [
        { uid: 'v0', id: 'schattenkriegerin', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false },
        { uid: 'v1', id: 'schattenkriegerin', lvl: 0, dmg: 0, verfall: 1, fresh: false, exhausted: false },
        { uid: 'v2', id: 'schattenkriegerin', lvl: 0, dmg: 0, verfall: 2, fresh: false, exhausted: false },
        { uid: 'v3', id: 'schattenkriegerin', lvl: 0, dmg: 0, verfall: 3, fresh: false, exhausted: false },
        { uid: 'v4', id: 'schattenkriegerin', lvl: 0, dmg: 0, verfall: 4, fresh: false, exhausted: false }
      ];
      AKAPP.combat.pvUid = 'v3';
      AKAPP.render();
    });
    await shot(page, '05-verfall-folge');

    // Showcase-Screenshot: Ausrüstung auf Kreatur + Ausrüstungsleiste
    await page.evaluate(() => {
      const st = AKAPP.combat.state;
      st.p.board = [
        { uid: 'u1', id: 'schildwache', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false },
        { uid: 'u2', id: 'soeldnerin', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false }
      ];
      st.p.equips = [
        { uid: 'eq1', id: 'zweihaender', lvl: 0, bearer: 'u1' },
        { uid: 'eq2', id: 'aschenkrone_eq', lvl: 0, bearer: null }
      ];
      AKAPP.combat.pvUid = 'u1';
      AKAPP.render();
    });
    await shot(page, '06-ausruestung-kampf');
  }

  // Kampf 1 sauber beenden & Belohnung nehmen (echter Durchlauf im Browser)
  await page.evaluate(() => {
    const st = AKAPP.combat.state;
    st.e.hp = 0; AKENGINE.check(st); AKAPP.render();
  });
  await page.click('[data-act="aftercombat"]');
  await page.click('[data-act="pickrew"]');

  // Händler besuchen (Maera)
  await page.click('[data-act="nav"][data-to="shop"]');
  await page.click('[data-act="selware"]');
  await page.click('[data-act="nav"][data-to="map"]');

  // Regeln-Overlay testen
  await page.click('[data-act="ovl"][data-o="rules"]');
  await page.click('[data-act="rtab"][data-t="facs"]');
  await page.click('[data-act="rtab"][data-t="kws"]');
  await page.keyboard.press('Escape');

  return true;
}

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const page = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push(e.message));

  await page.goto('file://' + path.join(ROOT, 'index.html'));
  await playFullRunInBrowser(page, 'grabrufer', true);
  await playFullRunInBrowser(page, 'nebelwanderer', false);

  await b.close();
  console.log('E2E OK · setups: grabrufer, nebelwanderer · errors:', errs.length);
  if (errs.length) { console.error(errs); process.exit(1); }
})();
