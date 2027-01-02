/* Playwright E2E-Test & Screenshot-Prüfung (0 Konsolenfehler, Kampfgefühl, Effekte, Mobil-Viewport). */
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

async function shot(page, name, full) {
  await waitImgs(page);
  await page.screenshot({ path: path.join(S, name + '.png'), fullPage: full !== false });
}

async function testMapPinClickOnly(page) {
  // Pin ev1 anklicken -> Detail-Panel zeigt ev1; Hover über anderen Pin darf Auswahl NICHT ändern!
  await page.click('[data-act="pin"][data-id="ev1"]');
  const pinBefore = await page.evaluate(() => AKAPP.ui.pin);
  const titleBefore = await page.locator('.panel.detail h3').textContent();
  await page.hover('[data-act="pin"][data-id="f1"]');
  await page.waitForTimeout(120);
  const pinAfterHover = await page.evaluate(() => AKAPP.ui.pin);
  const titleAfterHover = await page.locator('.panel.detail h3').textContent();
  if (pinBefore !== pinAfterHover || titleBefore !== titleAfterHover) {
    throw new Error('Karten-Pin wurde durch Hover umgestellt! Erwartet: nur Klick/Tap.');
  }
}

async function testCombatFeel(page) {
  // Hand-Hover & Unspielbar-Tooltip prüfen
  await page.evaluate(() => {
    const st = AKAPP.combat.state;
    st.p.ash = 2; st.p.maxAsh = 2;
    st.p.hand = [
      { uid: 'h1', id: 'bauer', lvl: 0 },
      { uid: 'h2', id: 'schildwache', lvl: 0 },
      { uid: 'h3', id: 'dorfstahl', lvl: 0 },
      { uid: 'h4', id: 'dorian', lvl: 0 } // teuer -> gedimmt mit Grund
    ];
    AKAPP.render();
  });
  await page.hover('#hand [data-uid="h1"]');
  await page.waitForTimeout(200);
  const dimTip = await page.getAttribute('#hand [data-uid="h4"]', 'data-reason');
  if (!dimTip || dimTip.indexOf('Asche') < 0) throw new Error('Unspielbar-Tooltip fehlt: ' + dimTip);
  await shot(page, '07-hand-hover', false);

  // 1. Ausspielen per Doppelklick
  const boardBefore = await page.evaluate(() => AKAPP.combat.state.p.board.length);
  await page.dblclick('#hand [data-uid="h1"]');
  await page.waitForTimeout(180);
  const boardAfterDbl = await page.evaluate(() => AKAPP.combat.state.p.board.length);
  if (boardAfterDbl !== boardBefore + 1) throw new Error('Doppelklick-Ausspielen fehlgeschlagen');

  // 2. Ausspielen per Klick auf Karte -> Klick auf eigenes Feld
  await page.evaluate(() => { AKAPP.combat.state.p.ash = 5; AKAPP.render(); });
  await page.click('#hand [data-uid="h2"]');
  await page.click('.field.p', { position: { x: 10, y: 10 } });
  await page.waitForTimeout(180);
  const boardAfterFieldClick = await page.evaluate(() => AKAPP.combat.state.p.board.length);
  if (boardAfterFieldClick !== boardAfterDbl + 1) throw new Error('Klick-auf-Feld-Ausspielen fehlgeschlagen');

  // 3. Ausspielen per Drag & Drop
  await page.evaluate(() => {
    AKAPP.combat.state.p.ash = 5;
    AKAPP.combat.state.p.hand.push({ uid: 'hdrag', id: 'bauer', lvl: 0 });
    AKAPP.render();
  });
  await page.dragAndDrop('#hand [data-uid="hdrag"]', '.field.p');
  await page.waitForTimeout(180);
  const boardAfterDrag = await page.evaluate(() => AKAPP.combat.state.p.board.length);
  if (boardAfterDrag !== boardAfterFieldClick + 1) throw new Error('Drag&Drop-Ausspielen fehlgeschlagen');

  // 4. Ausrüstung unter Träger (2 Gegenstände stapeln, bei Hover auffächern, Klick -> Großansicht)
  await page.evaluate(() => {
    const st = AKAPP.combat.state;
    st.p.board = [
      { uid: 'u1', id: 'schildwache', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false },
      { uid: 'u2', id: 'schwertkaempfer', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false }
    ];
    st.p.equips = [
      { uid: 'eq1', id: 'streitkolben', lvl: 0, bearer: 'u1' },
      { uid: 'eq2', id: 'dorfstahl', lvl: 0, bearer: 'u1' },
      { uid: 'eq3', id: 'aschenkrone_eq', lvl: 0, bearer: null }
    ];
    AKAPP.combat.pvUid = 'u1';
    AKAPP.render();
  });
  const underCount = await page.locator('.unit-stack.has-eq .eq-under').count();
  if (underCount !== 2) throw new Error('Ausrüstung unter Träger fehlt, gefunden: ' + underCount);
  await page.hover('.unit-stack.has-eq');
  await page.waitForTimeout(240);
  await shot(page, '08-ausruestung-faecher', false);
  await page.click('.eq-under[data-uid="eq2"]', { position: { x: 75, y: 12 } });
  const inspectVisible = await page.locator('.inspect-wrap .card.lg').isVisible();
  if (!inspectVisible) throw new Error('Klick auf Ausrüstung öffnet keine Großansicht');
  await page.keyboard.press('Escape');

  // 5. Angriff + Block-Phase mit farbcodierten SVG-Pfeilen & Gegenüber-Ausrichtung
  await page.evaluate(() => {
    const st = AKAPP.combat.state;
    st.e.board = [
      { uid: 'ea1', id: 'schwertkaempfer', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false },
      { uid: 'ea2', id: 'burgwache', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false },
      { uid: 'ea3', id: 'bauer', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false }
    ];
    AKAPP.combat.phase = 'block';
    AKAPP.combat.incoming = ['ea1', 'ea2', 'ea3'];
    AKAPP.combat.blocks = { ea2: 'u1' };
    AKAPP.combat.blkSel = null;
    AKAPP.render();
  });
  // Zweiten Blocker per Klick zuordnen (u2 -> ea1), ea3 bleibt ungeblockt (-> Pfeil auf Leben)
  await page.click('.field.p [data-uid="u2"]');
  await page.click('.field.e [data-uid="ea1"]');
  await page.waitForTimeout(180);
  const arrowCount = await page.locator('#fx-arrows path').count();
  if (arrowCount < 3) throw new Error('SVG-Blockpfeile unvollständig: ' + arrowCount);
  await shot(page, '09-blocken-pfeile', false);

  // 6. Zauber- & Tod-Effekt-Frame (Element-Burst + Asche-Partikel + Schadenszahl)
  await page.evaluate(() => {
    const st = AKAPP.combat.state;
    AKAPP.combat.phase = 'p';
    AKAPP.combat.incoming = [];
    AKAPP.combat.blocks = {};
    st.p.ash = 6;
    st.p.hand = [{ uid: 'sp1', id: 'kronenbrand', lvl: 0 }];
    st.e.board = [{ uid: 'edead', id: 'bauer', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false }];
    AKAPP.render();
  });
  await page.click('#hand [data-uid="sp1"]');
  await page.click('.field.e [data-uid="edead"]');
  await page.waitForTimeout(160);
  const fxCount = await page.locator('#fx-layer .fx-spell, #fx-layer .fx-ash, #fx-layer .fx-death-ghost').count();
  if (fxCount < 1) throw new Error('Zauber-/Tod-Effekte wurden nicht ausgelöst');
  await shot(page, '10-zauber-tod-effekt', false);

  // 7. Einstellungen -> Effekte umschalten
  await page.click('[data-act="ovl"][data-o="settings"]');
  await page.click('[data-act="setfx"][data-v="reduced"]');
  const fxPref = await page.evaluate(() => AKAPP.meta.prefs.fx);
  if (fxPref !== 'reduced') throw new Error('Effekte-Einstellung wurde nicht gespeichert');
  await page.click('[data-act="setfx"][data-v="full"]');
  await page.keyboard.press('Escape');
}

async function testMobileViewport(browser, errs) {
  const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
  page.on('console', m => { if (m.type() === 'error') errs.push('[mobile] ' + m.text()); });
  page.on('pageerror', e => errs.push('[mobile] ' + e.message));
  await page.goto('file://' + path.join(ROOT, 'index.html'));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await waitImgs(page);
  await page.click('[data-act="origin"][data-id="nebelwanderer"]');
  await page.click('[data-act="start"]');
  await page.waitForTimeout(150);
  await page.evaluate(() => { AKAPP.run.step = 1; AKAPP.startCombat(); });
  await waitImgs(page);
  await page.evaluate(() => {
    const st = AKAPP.combat.state;
    st.p.ash = 4;
    st.p.board = [{ uid: 'mu1', id: 'schildwache', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false }];
    st.p.equips = [{ uid: 'meq1', id: 'streitkolben', lvl: 0, bearer: 'mu1' }];
    AKAPP.render();
  });
  // Erster Tap auf Ausrüstung fächert mobil auf
  await page.click('.eq-under[data-uid="meq1"]', { position: { x: 60, y: 6 } });
  const isFanned = await page.locator('.unit-stack.fanned').count();
  if (isFanned !== 1) throw new Error('Mobil: Tap auf Ausrüstung hat nicht aufgefächert');
  // Tap auf Einheit markiert sie als Angreifer
  await page.click('.field.p [data-uid="mu1"]');
  const atkSel = await page.locator('.field.p .card.atk-sel').count();
  if (atkSel !== 1) throw new Error('Mobil: Tap auf Kreatur hat Angriff nicht aktiviert');
  await shot(page, '11-mobil-kampf', false);
  await page.close();
}

async function playFullRunInBrowser(page, originId, takeShots) {
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await waitImgs(page);
  if (takeShots) await shot(page, '01-startmenue');

  await page.click('[data-act="origin"][data-id="' + originId + '"]');
  await page.click('[data-act="start"]');
  await waitImgs(page);
  if (takeShots) await testMapPinClickOnly(page);
  if (takeShots) await shot(page, '02-hauptkarte');

  // Ereignis 1
  await page.click('[data-act="pin"][data-id="ev1"]');
  await page.click('[data-act="goevent"]');
  await page.click('[data-act="evpick"]');
  await page.click('[data-act="nav"][data-to="map"]');

  // Deck-Editor prüfen
  await page.click('[data-act="nav"][data-to="deck"]');
  const deckBefore = await page.evaluate(() => AKAPP.run.deck.length);
  await page.click('[data-act="desel"]');
  if (takeShots) await shot(page, '04-deck-editor');
  await page.click('[data-act="deremove"]');
  const deckAfter = await page.evaluate(() => AKAPP.run.deck.length);
  if (deckAfter !== deckBefore - 1) throw new Error('Deck-Editor Entfernen fehlgeschlagen');
  await page.click('[data-act="nav"][data-to="map"]');

  // Kampf 1 starten + Mid-Combat Save/Reload testen
  await page.evaluate(() => { AKAPP.run.step = 1; AKAPP.startCombat(); });
  await waitImgs(page);
  if (takeShots) await shot(page, '03-kampf-ortswirkung');

  const turnBefore = await page.evaluate(() => AKAPP.combat.state.turn);
  await page.reload();
  await waitImgs(page);
  await page.click('[data-act="continue"]');
  const resumedOk = await page.evaluate((t) => !!(AKAPP.combat && AKAPP.combat.state && AKAPP.combat.state.turn === t), turnBefore);
  if (!resumedOk) throw new Error('Mid-Combat Save/Resume fehlgeschlagen!');

  if (takeShots) await testCombatFeel(page);

  // Kampf 1 sauber beenden & Belohnung nehmen
  await page.evaluate(() => {
    const st = AKAPP.combat.state;
    st.e.hp = 0; AKENGINE.check(st); AKAPP.render();
  });
  await page.click('[data-act="aftercombat"]');
  await page.click('[data-act="pickrew"]');

  // Händler & Regeln-Overlay testen
  await page.click('[data-act="nav"][data-to="shop"]');
  await page.click('[data-act="selware"]');
  await page.click('[data-act="nav"][data-to="map"]');
  await page.click('[data-act="ovl"][data-o="rules"]');
  await page.click('[data-act="rtab"][data-t="facs"]');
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
  await playFullRunInBrowser(page, 'nebelwanderer', true);
  await playFullRunInBrowser(page, 'grabrufer', false);
  await testMobileViewport(b, errs);

  await b.close();
  if (errs.length) { console.error('FEHLER:', errs); process.exit(1); }
  console.log('E2E OK: 0 Konsolenfehler, Klick-Pin, Drag/Dblclick/Feld-Play, Ausrüstung unter Trägern, Block-SVG-Pfeile, Effekte & Mobil-Viewport bestanden.');
})();
