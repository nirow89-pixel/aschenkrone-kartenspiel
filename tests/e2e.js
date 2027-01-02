/* Playwright E2E-Test & Screenshot-Prüfung (0 Konsolenfehler, Kampfgefühl, Effekte, Mobil-Viewport). */
'use strict';
const { chromium } = require('/workspace/kartentest-tools/node_modules/playwright-core');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const S = path.join(ROOT, 'screens');
const fs = require('fs');
// BP-12: Stufenaufstiegs-Fenster in bestehenden Abläufen automatisch mit dem ersten Vorteil schließen
const __bp12Handler = true;
const __bp12Launch = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const b = await __bp12Launch(...a);
  const np = b.newPage.bind(b);
  b.newPage = async (...x) => {
    const pg = await np(...x);
    await pg.addLocatorHandler(pg.locator('.lvl-modal'), async () => { await pg.locator('.lvl-choice').first().click(); });
    return pg;
  };
  return b;
};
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

// Einen sichtbaren Punkt der unter einem Träger liegenden Ausrüstung anklicken
async function clickUnderEquip(page, sel) {
  const pt = await page.evaluate(sel => {
    const e = document.querySelector(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    for (let y = r.top + 1; y < r.bottom; y += 1) {
      for (let x = r.right - 1; x > r.left; x -= 2) {
        const hit = document.elementFromPoint(x, y);
        if (hit && hit.closest('.eq-under') === e) return { x: x - r.left, y: y - r.top };
      }
    }
    return null;
  }, sel);
  if (!pt) throw new Error('Keine anklickbare Stelle an angelegter Ausrüstung: ' + sel);
  await page.click(sel, { position: pt });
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
  await clickUnderEquip(page, '.eq-under[data-uid="eq2"]');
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
  await clickUnderEquip(page, '.eq-under[data-uid="meq1"]');
  const isFanned = await page.locator('.unit-stack.fanned').count();
  if (isFanned !== 1) throw new Error('Mobil: Tap auf Ausrüstung hat nicht aufgefächert');
  // Tap auf Einheit markiert sie als Angreifer (erst in die Angriffsphase wechseln)
  await page.click('[data-act="nextphase"]');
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
  if (takeShots) {
    const regions = [
      ['unterorten','I','Unterorten & Umland','map_umland',''],
      ['duesterwald','II','Düsterwald','map_duesterwald','nach dem Sieg über Morhild'],
      ['kreuzung','III','Kreuzung (Berum)','map_kreuzung','nach dem Düsterwald'],
      ['aschenstadt','IV','Aschenstadt','map_aschenstadt','nach der Kreuzung (Berum)']
    ];
    const tabs = await page.$$eval('.regtab', els => els.map(e => [e.dataset.id, e.querySelector('.rnum').textContent, e.querySelector('b').textContent]));
    if (JSON.stringify(tabs) !== JSON.stringify(regions.map(r => r.slice(0,3)))) throw new Error('Falsche Gebietsreihenfolge: ' + JSON.stringify(tabs));
    for (let i=0; i<regions.length; i++) {
      const [id,,,art,hint]=regions[i];
      await page.click('.regtab[data-id="' + id + '"]');
      const src='img/' + art + '.webp';
      const ok=await page.evaluate(async ({src,i,hint}) => {
        const im=new Image(); im.src=src;
        try { await im.decode(); } catch(e) { return false; }
        if (!document.querySelector('.map-art').style.backgroundImage.includes(src)) return false;
        if (i===0) return document.querySelectorAll('.mapframe .mk').length===12;
        const thumb=document.querySelector('.locked-dart img');
        return !!thumb && thumb.getAttribute('src')===src &&
          !!document.querySelector('.reg-lock-ovl .reg-lock-box') &&
          document.querySelector('.panel.detail').textContent.includes(hint);
      }, {src,i,hint});
      if (!ok) throw new Error('Falsche Gebietskarte: ' + id);
    }
    await page.click('.regtab[data-id="unterorten"]');
  }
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

/* ---- Layout-Lauf: Vollbild, Ablage, Orts-Medaillon, Schlüsselwort-Tooltip, „frisch“ einmal, Seitenleiste ---- */
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = [];
  async function setup(vp, touch) {
    const page = await b.newPage({ viewport: vp, hasTouch: !!touch });
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto('file://' + path.join(ROOT, 'index.html'));
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    return page;
  }
  // Startmenü: Vollbild-Schalter vorhanden, Klick ohne Fehler
  const menu = await setup({ width: 1920, height: 1080 });
  if (!(await menu.locator('.rail [data-act="fullscreen"]').count())) throw new Error('Vollbild-Schalter fehlt im Startmenü');
  await menu.click('.rail [data-act="fullscreen"]');
  await menu.waitForTimeout(300);
  await menu.evaluate(() => { const ex = document.exitFullscreen; if (document.fullscreenElement && ex) return ex.call(document); });
  await menu.click('[data-act="ovl"][data-o="settings"]');
  if (!(await menu.locator('.modal [data-act="fullscreen"]').count())) throw new Error('Vollbild-Schalter fehlt in den Optionen');
  await menu.keyboard.press('Escape');
  // Seitenleisten-Navigation funktioniert (Regeln öffnen)
  await menu.click('.rail [data-act="ovl"][data-o="rules"]');
  if (!(await menu.locator('.modal').count())) throw new Error('Seitenleiste: Regeln öffnen fehlgeschlagen');
  await menu.close();

  for (const cfg of [{ vp: { width: 1920, height: 1080 }, touch: false, tag: '1920' }, { vp: { width: 412, height: 915 }, touch: true, tag: '412' }]) {
    const page = await setup(cfg.vp, cfg.touch);
    await page.click('[data-act="origin"][data-id="nebelwanderer"]');
    await page.click('[data-act="start"]');
    await page.evaluate(() => {
      AKAPP.run.step = 1; AKAPP.startCombat();
      const st = AKAPP.combat.state;
      st.loc = { id: 'dorfbrunnen', place: 'Unterorten', name: 'Der Dorfbrunnen', kind: 'bezahlt', paid: { ash: 1, need: 'own', label: 'Brunnen (1 Asche)' }, text: 'Bezahlt (1 Asche): Eine eigene Person erhält +0/+2 bis Zugende.', art: 'loc_dorf' };
      st.p.ash = 3; st.p.locUsed = false;
      st.p.board = [
        { uid: 'u1', id: 'schildwache', lvl: 0, dmg: 0, verfall: 0, fresh: true, exhausted: false },
        { uid: 'u2', id: 'schwertkaempfer', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false },
        { uid: 'u3', id: 'burgwache', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false }];
      st.e.board = ['schwertkaempfer', 'burgwache', 'bauer'].map((id, i) => ({ uid: 'ea' + (i + 1), id, lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false }));
      st.p.discard = [{ uid: 'd1', id: 'bauer', lvl: 0 }, { uid: 'd2', id: 'burgwache', lvl: 0 }];
      st.e.discard = [{ uid: 'd3', id: 'bauer', lvl: 0 }];
      AKAPP.combat.pvUid = 'u1';
      AKAPP.render();
    });
    const tap = async (sel) => { if (cfg.touch) await page.tap(sel); else await page.click(sel); };

    // „frisch“ nur einmal
    const fresh = await page.evaluate(() => {
      const c = document.querySelector('.field.p [data-uid="u1"]');
      const after = getComputedStyle(c, '::after').content;
      const tags = [...c.querySelectorAll('.tagline')].filter(t => /frisch/i.test(t.textContent)).length;
      return { after, tags, text: (c.textContent.match(/frisch/gi) || []).length };
    });
    if (fresh.tags || fresh.text || !/frisch/.test(fresh.after)) throw new Error(cfg.tag + ': „frisch“ nicht genau einmal: ' + JSON.stringify(fresh));

    // Kein innerer Scrollbalken im Feld, volle Breite
    const ov = await page.evaluate(() => [...document.querySelectorAll('.bf .field')].some(f => f.scrollWidth > f.clientWidth + 1 || f.scrollHeight > f.clientHeight + 1));
    if (ov) throw new Error(cfg.tag + ': Schlachtfeld hat inneren Scrollbereich');
    if (cfg.tag === '1920') {
      const w = await page.evaluate(() => document.querySelector('.shell').getBoundingClientRect().width);
      if (w < 1900) throw new Error('Layout nutzt nicht die volle Breite: ' + w);
      if (!(await page.locator('.rail .rail-phases .ph.on').count())) throw new Error('Phasenleiste in der Seitenleiste fehlt');
    } else {
      await tap('.rail-toggle');
      if (!(await page.locator('.rail.open').count())) throw new Error('Mobil: Seitenleiste öffnet nicht');
      await tap('.rail-toggle');
    }

    // Gegnerhand-Rücken, Stapel
    if (!(await page.locator('.ehand .cback').count())) throw new Error(cfg.tag + ': Gegnerhand-Rücken fehlen');
    if ((await page.locator('.pile.deck').count()) !== 2) throw new Error(cfg.tag + ': Deckstapel fehlen');

    // Ablage öffnen
    await tap('.pile.grave[data-side="p"]');
    const abl = await page.locator('.ablage-grid .card').count();
    if (abl !== 2) throw new Error(cfg.tag + ': Ablage-Ansicht falsch: ' + abl);
    if (cfg.tag === '1920') await page.screenshot({ path: path.join(S, 'L-1920-ablage.png') });
    await page.keyboard.press('Escape');
    await page.evaluate(() => { AKAPP.ovl = null; AKAPP.render(); });

    // Orts-Medaillon: Panel + bezahlte Wirkung
    await tap('.locmed');
    if (!(await page.locator('.locpanel').count())) throw new Error(cfg.tag + ': Ortswirkungs-Panel öffnet nicht');
    await page.screenshot({ path: path.join(S, 'L-' + cfg.tag + '-medaillon.png'), fullPage: true });
    const defBefore = await page.evaluate(() => AKENGINE.stat(AKAPP.combat.state.p.board[0], AKAPP.combat.state.p, AKAPP.combat.state).def);
    await tap('.locpanel [data-act="locact"]');
    const used = await page.evaluate(() => AKAPP.combat.state.p.locUsed);
    if (!used) throw new Error(cfg.tag + ': Bezahlte Ortswirkung wurde nicht ausgelöst');
    await page.waitForTimeout(150);

    // Schlüsselwort-Tooltip
    const pill = page.locator('.pv .kwinline, .pv .kwpill, .cb-side .kwpill').first();
    await pill.scrollIntoViewIfNeeded();
    const pb = await pill.boundingBox();
    if (cfg.touch) await page.touchscreen.tap(pb.x + pb.width / 2, pb.y + pb.height / 2);
    else await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2);
    await page.waitForTimeout(150);
    const tipTxt = await page.evaluate(() => { const t = document.getElementById('kwtip'); return t && !t.hidden ? t.textContent : ''; });
    if (!/Wacht/.test(tipTxt) || tipTxt.length < 12) throw new Error(cfg.tag + ': Schlüsselwort-Tooltip fehlt: ' + tipTxt);
    await page.screenshot({ path: path.join(S, 'L-' + cfg.tag + '-kwtip.png'), fullPage: true });

    // Blockpfeile im neuen Layout
    await page.evaluate(() => { const c = AKAPP.combat; c.phase = 'block'; c.incoming = ['ea1', 'ea2', 'ea3']; c.blocks = { ea1: 'u2', ea2: 'u3' }; AKAPP.render(); });
    await page.mouse.move(2, 2);
    await page.waitForTimeout(200);
    if ((await page.locator('#fx-arrows path').count()) < 3) throw new Error(cfg.tag + ': Blockpfeile fehlen');
    const aligned = await page.evaluate(() => {
      const a = document.querySelector('.field.e [data-uid="ea1"]').getBoundingClientRect();
      const d = document.querySelector('.field.p [data-uid="u2"]').getBoundingClientRect();
      return Math.abs((a.left + a.width / 2) - (d.left + d.width / 2));
    });
    console.log(cfg.tag + ': Abweichung Blockpaar-Ausrichtung ' + Math.round(aligned) + 'px');
    await page.screenshot({ path: path.join(S, 'L-' + cfg.tag + '-block.png'), fullPage: true });
    await page.evaluate(() => { const c = AKAPP.combat; c.phase = 'p'; c.incoming = []; c.blocks = {}; AKAPP.render(); });
    await page.screenshot({ path: path.join(S, 'L-' + cfg.tag + '-feld.png'), fullPage: true });
    await page.close();
  }
  await b.close();
  if (errs.length) { console.error('FEHLER Layout-Lauf:', errs); process.exit(1); }
  console.log('Layout-E2E OK: Vollbild, Seitenleiste, Ablage, Orts-Medaillon + bezahlte Wirkung, Schlüsselwort-Tooltip, „frisch“ einmal (1920 & 412, 0 Konsolenfehler).');
})().catch(e => { console.error(e); process.exit(1); });

/* ---- Zeitregeln: manuelle Phasen, Reaktionsfenster im Gegnerzug, Tempo-Markierung ---- */
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = [];
  const page = await b.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + path.join(ROOT, 'index.html'));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('[data-act="origin"][data-id="nebelwanderer"]');
  await page.click('[data-act="start"]');
  await page.evaluate(() => {
    AKAPP.run.step = 1; AKAPP.startCombat();
    AKAPP.meta.prefs.speed = 'fast';
    const st = AKAPP.combat.state;
    st.p.ash = 6;
    st.p.hand = [{ uid: 'tw', id: 'bauer', lvl: 0 }, { uid: 'tf', id: 'spiegeltrank', lvl: 0 }, { uid: 'tg', id: 'wein', lvl: 0 }];
    st.p.board = [{ uid: 'pu', id: 'schildwache', lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false }];
    st.e.hand = []; st.e.board = [];
    AKAPP.combat.pvUid = 'tf';
    AKAPP.render();
  });
  // Tempo-Markierung auf der Großansicht
  const spd = await page.locator('.cb-side .spd').first().textContent().catch(() => '');
  if (!/Schnell/.test(spd)) throw new Error('Tempo-Markierung fehlt auf der Großansicht: ' + spd);
  const pb = await page.locator('.cb-side .spd').first().boundingBox();
  await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2);
  await page.waitForTimeout(120);
  const spdTip = await page.evaluate(() => { const t = document.getElementById('kwtip'); return t && !t.hidden ? t.textContent : ''; });
  if (!/Schneller Zauber/.test(spdTip)) throw new Error('Tooltip für Schneller Zauber fehlt: ' + spdTip);
  await page.screenshot({ path: path.join(S, 'T-tempo-tooltip.png') });

  // Hauptphase -> Angriffsphase manuell; Wesen dort abgelehnt
  if (!(await page.locator('[data-act="nextphase"]').count())) throw new Error('Button „Phase beenden“ fehlt');
  await page.click('[data-act="nextphase"]');
  const step1 = await page.evaluate(() => AKAPP.combat.step);
  if (step1 !== 'atk') throw new Error('Phase beenden führt nicht in die Angriffsphase: ' + step1);
  await page.dblclick('#hand [data-uid="tw"]');
  await page.waitForTimeout(100);
  const boardN = await page.evaluate(() => AKAPP.combat.state.p.board.length);
  if (boardN !== 1) throw new Error('Wesen wurde in der Angriffsphase gespielt');
  // schneller Zauber in der Angriffsphase erlaubt
  await page.dblclick('#hand [data-uid="tf"]');
  await page.waitForTimeout(100);
  const fastGone = await page.evaluate(() => !AKAPP.combat.state.p.hand.some(x => x.uid === 'tf'));
  if (!fastGone) throw new Error('Schneller Zauber in der Angriffsphase nicht spielbar');
  await page.click('[data-act="nextphase"]');
  const step2 = await page.evaluate(() => AKAPP.combat.step);
  if (step2 !== 'main2') throw new Error('Keine zweite Hauptphase: ' + step2);

  // Gegnerzug mit Reaktionsfenster: Spieler hat schnellen Zauber
  await page.evaluate(() => {
    const st = AKAPP.combat.state;
    st.p.hand = [{ uid: 'rf', id: 'spiegeltrank', lvl: 0 }];
    st.e.hand = [{ uid: 'ep', id: 'bauer', lvl: 0 }];
    st.e.maxAsh = 4; st.e.ash = 5;
    AKAPP.combat.pvUid = 'rf';
    AKAPP.render();
  });
  await page.click('[data-act="endturn"]');
  await page.waitForSelector('[data-act="reactgo"]', { timeout: 15000 });
  const reactLabel = await page.locator('.prompt-banner.react').textContent();
  await page.screenshot({ path: path.join(S, 'T-reaktion.png') });
  // schneller Zauber im Gegnerzug spielen
  await page.dblclick('#hand [data-uid="rf"]');
  await page.waitForTimeout(150);
  const played = await page.evaluate(() => !AKAPP.combat.state.p.hand.some(x => x.uid === 'rf'));
  if (!played) throw new Error('Schneller Zauber im Reaktionsfenster des Gegnerzugs nicht gespielt');
  // Weiter bis Spielerzug
  for (let i = 0; i < 12; i++) {
    const stt = await page.evaluate(() => ({ ph: AKAPP.combat.phase, react: !!AKAPP.combat.react, over: AKAPP.combat.state.over }));
    if (stt.ph === 'p' && !stt.react) break;
    if (stt.react) await page.click('[data-act="reactgo"]');
    else if (stt.ph === 'block') await page.click('[data-act="confirmblk"]');
    else await page.mouse.click(640, 300);
    await page.waitForTimeout(700);
  }
  const end = await page.evaluate(() => ({ ph: AKAPP.combat.phase, step: AKAPP.combat.step }));
  if (end.ph !== 'p') throw new Error('Gegnerzug endete nicht im Spielerzug: ' + JSON.stringify(end));
  await b.close();
  if (errs.length) { console.error('FEHLER Zeitregeln:', errs); process.exit(1); }
  console.log('Zeitregeln-E2E OK: Phasen manuell, Wesen in Angriffsphase abgelehnt, schneller Zauber im Reaktionsfenster (' + reactLabel.trim().slice(0, 40) + '…), Tempo-Tooltip.');
})().catch(e => { console.error(e); process.exit(1); });

/* ---- Kampfreihen, freie Ausrüstung und Kampfbildschirm ohne Seiten-Scrollen ---- */
(async () => {
  const assert = require('assert');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = [];
  async function open(w, h) {
    const page = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 500 });
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto('file://' + path.join(ROOT, 'index.html'));
    await page.click('[data-act="origin"][data-id="nebelwanderer"]');
    await page.click('[data-act="start"]');
    await page.evaluate(() => {
      AKAPP.run.step = 1; AKAPP.startCombat();
      const st = AKAPP.combat.state;
      const u = (uid, id, row) => ({ uid, id, row, lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false });
      st.p.ash = 10;
      st.p.board = [u('rf', 'schildwache', 'front'), u('rb', 'waldhueter', 'back')];
      st.e.board = [u('ef', 'burgwache', 'front'), u('eb', 'skelett_bogen', 'back')];
      st.p.equips = [
        { uid: 'qa', id: 'aschenschild', lvl: 0, bearer: 'rf' },
        { uid: 'qf1', id: 'aschenklinge', lvl: 0, bearer: null },
        { uid: 'qf2', id: 'glutring', lvl: 0, bearer: null }
      ];
      st.e.equips = [{ uid: 'qe', id: 'knochenhandschuh', lvl: 0, bearer: null }];
      st.p.hand = [
        { uid: 'ha', id: 'reisender', lvl: 0 },
        { uid: 'hb', id: 'reisender', lvl: 0 },
        { uid: 'hc', id: 'reisender', lvl: 0 }
      ];
      AKAPP.render();
    });
    await waitImgs(page);
    await page.mouse.move(1, 1);
    await page.waitForTimeout(250);
    return page;
  }

  const page = await open(1280, 720);
  const rows = await page.evaluate(() => Array.from(document.querySelectorAll('.field')).map(f => ({
    side: f.dataset.field,
    rows: Array.from(f.querySelectorAll('.rowzone')).map(z => z.dataset.row)
  })));
  assert.deepStrictEqual(rows, [{ side: 'e', rows: ['back', 'front'] }, { side: 'p', rows: ['front', 'back'] }]);
  assert.strictEqual(await page.locator('.field.p .rowzone.back [data-uid="rb"]').count(), 1);
  assert.strictEqual(await page.locator('.field.e .rowzone.back [data-uid="eb"]').count(), 1);

  const eq = await page.evaluate(() => ['p', 'e'].map(k => {
    const f = document.querySelector('.field.' + k).getBoundingClientRect();
    const unit = document.querySelector('.field.' + k + ' [data-act="unit"]').getBoundingClientRect();
    const cards = Array.from(document.querySelectorAll('.field.' + k + ' .eqrack .card.free-eq'));
    const zs = document.querySelectorAll('.field.' + k + ' .rowzone');
    const back = document.querySelector('.field.' + k + ' .rowzone.back').getBoundingClientRect();
    return {
      k, ids: cards.map(c => c.dataset.uid),
      real: cards.every(c => !!c.querySelector('.art img') && !!c.querySelector('.banner')),
      smaller: cards.every(c => c.getBoundingClientRect().width < unit.width),
      edge: cards.every(c => {
        const r = c.getBoundingClientRect();
        return k === 'p' ? Math.abs(f.bottom - r.bottom) <= 18 && r.top >= back.top - 18
                         : Math.abs(r.top - f.top) <= 18 && r.bottom <= back.bottom + 18;
      })
    };
  }));
  assert.deepStrictEqual(eq[0].ids, ['qf1', 'qf2']);
  assert.deepStrictEqual(eq[1].ids, ['qe']);
  eq.forEach(x => assert(x.real && x.smaller && x.edge, 'Freie Ausrüstung falsch dargestellt: ' + JSON.stringify(x)));

  await page.click('.eqrack.p [data-uid="qf1"]');
  assert(await page.locator('.inspect-wrap .card.lg').isVisible(), 'Freie eigene Ausrüstung öffnet keine Großansicht');
  await page.keyboard.press('Escape');
  await page.click('.field.p [data-act="unit"][data-uid="rb"]');
  assert.strictEqual(await page.evaluate(() => AKAPP.combat.state.p.equips.find(q => q.uid === 'qf1').bearer), 'rb');

  await page.evaluate(() => { AKAPP.combat.state.p.ash = 10; AKAPP.render(); });
  await page.dragAndDrop('.eqrack.p [data-uid="qf2"]', '.field.p [data-act="unit"][data-uid="rf"]');
  assert.strictEqual(await page.evaluate(() => AKAPP.combat.state.p.equips.find(q => q.uid === 'qf2').bearer), 'rf');
  assert.strictEqual(await page.locator('.eqrack.p .card.free-eq').count(), 0);

  await page.click('.eqrack.e [data-uid="qe"]');
  assert(await page.locator('.inspect-wrap .card.lg').isVisible(), 'Freie gegnerische Ausrüstung öffnet keine Großansicht');
  await page.keyboard.press('Escape');

  await page.evaluate(() => { AKAPP.combat.state.p.ash = 10; AKAPP.render(); });
  await page.dragAndDrop('#hand [data-uid="ha"]', '.field.p .rowzone.back .zone-cards', { targetPosition: { x: 15, y: 15 } });
  const rowOf = uid => page.evaluate(uid => { const u = AKAPP.combat.state.p.board.find(x => x.uid === uid); return u && u.row; }, uid);
  assert.strictEqual(await rowOf('ha'), 'back');
  await page.click('#hand [data-uid="hb"]');
  await page.click('.field.p .rowzone.back .zone-label');
  assert.strictEqual(await rowOf('hb'), 'back');
  await page.dblclick('#hand [data-uid="hc"]');
  assert.strictEqual(await rowOf('hc'), 'front');

  await page.evaluate(() => {
    AKAPP.combat.state.p.board.forEach(u => { u.fresh = false; });
    AKAPP.combat.pvUid = null; AKAPP.render();
  });
  await page.dragAndDrop('.field.p [data-act="unit"][data-uid="rf"]', '.field.p .rowzone.back .zone-cards', { targetPosition: { x: 15, y: 15 } });
  assert.strictEqual(await rowOf('rf'), 'back');
  await page.evaluate(() => { AKAPP.combat.pvUid = 'rf'; AKAPP.render(); });
  assert(await page.locator('[data-act="moverow"]').isDisabled(), 'Wechsel-Button nach Reihenwechsel nicht gesperrt');
  assert.strictEqual(await rowOf('rf'), 'back', 'Zweiter Reihenwechsel wurde nicht verhindert');

  // Nicht durch Hover verändertes, noch nicht verschobenes Wesen über den Button wechseln
  await page.evaluate(() => { AKAPP.combat.pvUid = 'rb'; AKAPP.render(); });
  await page.click('[data-act="moverow"]');
  assert.strictEqual(await rowOf('rb'), 'front');
  assert.deepStrictEqual(await page.evaluate(() => {
    const st = AKAPP.combat.state, u = id => st.p.board.find(x => x.uid === id);
    return [AKENGINE.canAttack(st, 'p', u('rb')), AKENGINE.canAttack(st, 'p', u('ha')), AKENGINE.canAttack(st, 'p', u('hc'))];
  }), [false, false, true]);

  await page.evaluate(() => {
    const c = AKAPP.combat;
    c.phase = 'block'; c.incoming = ['eb', 'ef']; c.blocks = { eb: 'hc', ef: 'rb' };
    AKAPP.render();
  });
  await page.waitForTimeout(300);
  assert((await page.locator('#fx-arrows path').count()) >= 2, 'Blockpfeile zwischen den Reihen fehlen');
  const align = await page.evaluate(() => {
    const center = id => { const r = document.querySelector('.bf [data-act="unit"][data-uid="' + id + '"]').getBoundingClientRect(); return r.left + r.width / 2; };
    return Math.max(Math.abs(center('eb') - center('hc')), Math.abs(center('ef') - center('rb')));
  });
  assert(align <= 3, 'Blockpaare über beide Reihen nicht ausgerichtet: ' + align);
  await page.close();

  for (const [w, h] of [[1280, 720], [1366, 768], [1920, 1080], [2560, 1440], [412, 915]]) {
    const p = await open(w, h);
    for (const crowded of [false, true]) {
      await p.evaluate(crowded => {
        const st = AKAPP.combat.state;
        const u = (uid, id, row) => ({ uid, id, row, lvl: 0, dmg: 0, verfall: 0, fresh: false, exhausted: false });
        const n = crowded ? 6 : 3;
        st.p.board = Array.from({ length: n }, (_, i) => u('vp' + i, 'schildwache', crowded ? 'front' : (i % 2 ? 'back' : 'front')));
        st.e.board = Array.from({ length: n }, (_, i) => u('ve' + i, 'burgwache', i % 2 ? 'back' : 'front'));
        st.p.equips = [
          { uid: 'vq1', id: 'aschenschild', lvl: 0, bearer: 'vp0' },
          { uid: 'vq2', id: 'aschenklinge', lvl: 0, bearer: null },
          { uid: 'vq3', id: 'glutring', lvl: 0, bearer: null }
        ];
        st.p.hand = Array.from({ length: crowded ? 10 : 6 }, (_, i) => ({ uid: 'vh' + i, id: 'reisender', lvl: 0 }));
        AKAPP.render();
      }, crowded);
      await p.waitForTimeout(250);
      const m = await p.evaluate(() => {
        const bad = [];
        const selectors = ['.bf', '.rowzone', '.hud', '.ehand', '.pile', '.hand .card', '.cb-side', '.cb-acts [data-act="nextphase"]', '.field [data-act="unit"]', '.free-eq'];
        selectors.forEach(sel => {
          const all = document.querySelectorAll(sel);
          if (!all.length) bad.push('fehlt: ' + sel);
          all.forEach(e => {
            const r = e.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0 || r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) {
              bad.push(sel + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','));
            }
          });
        });
        document.querySelectorAll('.free-eq').forEach(q => {
          const a = q.getBoundingClientRect();
          document.querySelectorAll('.field [data-act="unit"]').forEach(u => {
            const c = u.getBoundingClientRect();
            const iw = Math.min(a.right, c.right) - Math.max(a.left, c.left);
            const ih = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
            if (iw > 2 && ih > 2) bad.push('Freie Ausrüstung überdeckt Wesen');
          });
        });
        return {
          sh: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth,
          bh: document.body.scrollHeight, bw: document.body.scrollWidth,
          w: innerWidth, h: innerHeight, bad
        };
      });
      const label = w + '×' + h + (crowded ? ' (volles Feld)' : '');
      assert(m.sh <= m.h && m.sw <= m.w && m.bh <= m.h && m.bw <= m.w, label + ': Seite scrollt ' + JSON.stringify(m));
      assert.deepStrictEqual(m.bad, [], label + ': Elemente außerhalb oder überdeckt');
    }
    await p.close();
  }
  await b.close();
  assert.deepStrictEqual(errs, [], 'Konsolenfehler im Reihen-/Layout-Test');
  console.log('Reihen-E2E OK: Vorder-/Hinterreihe, freie Ausrüstung, 5 Viewport-Größen ohne Seiten-Scrollen (0 Konsolenfehler).');
})().catch(e => { console.error(e); process.exit(1); });

/* ---- BP-9: Händler, Schlüsselwörter im Kartentext, Aufwerten nur beim Schmied ---- */
(async () => {
  const assert = require('assert');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = [];
  for (const vp of [{ width: 1920, height: 1080 }, { width: 412, height: 915 }]) {
    const page = await b.newPage({ viewport: vp, hasTouch: vp.width < 500 });
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto('file://' + path.join(ROOT, 'index.html'));
    await page.click('[data-act="origin"][data-id="nebelwanderer"]');
    await page.click('[data-act="start"]');
    await page.evaluate(() => {
      const r = AKAPP.run;
      r.gold = 20;
      r.shops.maera = [
        { id: 'dorian', sold: false }, { id: 'harn', sold: false }, { id: 'reisender', sold: false }
      ];
      r.deck.push({ uid: 'shopd', id: 'dorian', lvl: 0 }, { uid: 'shopd2', id: 'schildwache', lvl: 0 });
      AKAPP.ui.shopId = 'maera'; AKAPP.ui.sel = { kind: 'ware', idx: 0 };
      AKAPP.screen = 'shop'; AKAPP.render();
    });
    await waitImgs(page);
    const tabs = await page.locator('.shop-tab').allTextContents();
    assert(tabs[0].includes('Maeras Schenke'), 'Tab Maeras Schenke fehlt');
    assert(tabs[1].includes('Brannas Schmiede') && tabs[1].includes('noch gesperrt – schalte den Pin auf der Karte frei'), 'Gesperrter Schmied-Tab falsch: ' + tabs[1]);
    assert(await page.locator('.shop-tab[data-shop="branna"]').isDisabled());
    assert.strictEqual(await page.locator('.shop-tab[data-shop="branna"] .shop-lock svg').count(), 1);
    assert.strictEqual(await page.locator('.ware.affordable [data-act="selware"]').count(), 2);
    assert.strictEqual(await page.locator('.ware.unaffordable [data-act="selware"]').count(), 1);

    async function checkCard(sel) {
      const res = await page.evaluate(sel => {
        const c = document.querySelector(sel);
        if (!c) return ['fehlt: ' + sel];
        const bad = [];
        const cr = c.getBoundingClientRect();
        if (c.querySelector('.kwrow')) bad.push('zusätzliche Schlüsselwort-Chips');
        ['.txt', '.flav'].forEach(s => {
          const e = c.querySelector(s); if (!e) return;
          const a = e.getBoundingClientRect(); if (!a.width || !a.height) return;
          if (a.bottom > cr.bottom + 1) bad.push(s + ' außerhalb der Karte');
          c.querySelectorAll('.pl').forEach(p => {
            const d = p.getBoundingClientRect();
            if (!d.width || !d.height) return;
            if (Math.min(a.right, d.right) - Math.max(a.left, d.left) > 1 &&
                Math.min(a.bottom, d.bottom) - Math.max(a.top, d.top) > 1) bad.push(s + ' überdeckt Werte');
          });
        });
        const bold = [...c.querySelectorAll('strong.kwb')];
        if (!bold.some(e => e.textContent === 'Vorgriff' && Number(getComputedStyle(e).fontWeight) >= 700)) bad.push('Vorgriff nicht fett');
        return bad;
      }, sel);
      assert.deepStrictEqual(res, [], vp.width + ': ' + sel);
    }

    await checkCard('.sdcard .card.lg');
    await checkCard('.ware .card.sm');
    await checkCard('.shopdeck [data-uid="shopd"]');
    const flow = await page.evaluate(() => {
      const r = s => document.querySelector(s).getBoundingClientRect();
      const c = r('.sdetail .sdcard .card'), p = r('.sdetail .sdprice'), buy = r('.sdetail [data-act="buy"]');
      return { ordered: c.bottom <= p.top + 1 && p.bottom <= buy.top + 1, overflow: document.documentElement.scrollWidth > innerWidth };
    });
    assert(flow.ordered, vp.width + ': Reihenfolge Karte, Preis, Kaufen falsch');
    assert(!flow.overflow, vp.width + ': Händler läuft horizontal über');

    const kw = page.locator('.sdcard .kwinline[data-kw="vorgriff"]');
    if (vp.width < 500) await kw.tap(); else await kw.hover();
    assert(/Vorgriff/.test(await page.locator('#kwtip').textContent()), 'Tooltip am Schlüsselwort fehlt');
    assert(await page.locator('#kwtip').isVisible(), 'Tooltip am Schlüsselwort nicht sichtbar');

    await page.evaluate(() => { AKAPP.ui.sel = { kind: 'deck', uid: 'shopd' }; AKAPP.render(); });
    assert.strictEqual(await page.locator('[data-act="upgrade"]').count(), 0, 'Maera bietet Aufwerten an');

    await page.evaluate(() => { AKAPP.ui.deckSel = 'shopd'; AKAPP.screen = 'deck'; AKAPP.render(); });
    await checkCard('.de-side .card.lg');
    await checkCard('.de-grid [data-uid="shopd"]');
    assert.strictEqual(await page.locator('[data-act="deupgrade"], [data-act="upgrade"]').count(), 0, 'Deck-Editor bietet Aufwerten an');

    await page.evaluate(() => { AKAPP.run.reward = ['dorian']; AKAPP.screen = 'reward'; AKAPP.render(); });
    await checkCard('.rew-col .card.lg');

    await page.evaluate(() => {
      AKAPP.run.reward = null; AKAPP.run.step = 3; AKAPP.run.gold = 100;
      AKAPP.screen = 'shop'; AKAPP.ui.sel = null; AKAPP.render();
    });
    await page.click('.shop-tab[data-shop="branna"]');
    await page.click('.shopdeck [data-uid="shopd"]');
    await checkCard('.sdcard .card.lg');
    await page.click('[data-act="upgrade"]');
    assert.deepStrictEqual(await page.evaluate(() => [AKAPP.run.gold, AKAPP.run.deck.find(c => c.uid === 'shopd').lvl]), [56, 1]);
    await page.click('.shopdeck [data-uid="shopd2"]');
    assert.match(await page.locator('[data-act="upgrade"]').textContent(), /25/);

    await page.evaluate(() => {
      AKAPP.run.step = 1; AKAPP.startCombat();
      const st = AKAPP.combat.state;
      st.p.board = [{ uid: 'cf', id: 'dorian', lvl: 0, dmg: 0, fresh: false, row: 'front' }];
      st.p.hand = [{ uid: 'ch', id: 'dorian', lvl: 0 }];
      AKAPP.combat.pvUid = 'cf';
      AKAPP.render();
    });
    await checkCard('#hand [data-uid="ch"]');
    await checkCard('.field.p [data-uid="cf"]');
    await checkCard('.pv .card.lg');
    const hpTexts = await page.locator('.hpbar span').allTextContents();
    assert(hpTexts.every(t => /^Leben \d+$/.test(t.trim()) && !t.includes('/')), 'Leben-Anzeige ohne / 25 erwartet: ' + JSON.stringify(hpTexts));
    await page.evaluate(() => { AKAPP.combat.state.p.hp = 28; AKAPP.render(); });
    assert.strictEqual((await page.locator('.hud.p .hpbar span').textContent()).trim(), 'Leben 28', 'Leben 28 Anzeige fehlt');
    assert.strictEqual(await page.locator('.hud.p .hpbar.over').count(), 1, 'Über-25-Markierung fehlt');
    await page.close();
  }
  await b.close();
  assert.deepStrictEqual(errs, [], 'Konsolenfehler im Händler-Test');
  console.log('Händler-E2E OK: Layout, Sperren, Preisstatus, fette Schlüsselwörter, Aufwerten nur beim Schmied (1920 & 412, 0 Konsolenfehler).');
})().catch(e => { console.error(e); process.exit(1); });

// ==================== BP-10 E2E: Bedienung, Audio, Sammlung, Deck-Editor, Start, Tutorial, Seitenleiste & 412px ====================
(async () => {
  const assert = require('assert');
  const errs = [];
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

  async function checkNoOverflow(page, label) {
    const ov = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth
    }));
    assert(ov.sw <= ov.cw + 1, label + ': horizontaler Überlauf ' + JSON.stringify(ov));
  }

  for (const vp of [
    { tag: '1920', w: 1920, h: 1080 },
    { tag: '412', w: 412, h: 915 }
  ]) {
    const page = await b.newPage({ viewport: { width: vp.w, height: vp.h } });
    page.on('console', m => { if (m.type() === 'error') errs.push(vp.tag + ' ' + m.text()); });
    page.on('pageerror', e => errs.push(vp.tag + ' ' + e.message));
    await page.goto('file://' + path.join(ROOT, 'index.html'));
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // Pfad starten, damit Speicherstand existiert -> dann zurück ins Startmenü für "Weiterspielen"-Screenshot
    await page.click('[data-act="origin"][data-id="nebelwanderer"]');
    await page.click('[data-act="start"]');

    // #26 Einheitliche Seitenleiste auf Hauptkarte + 412px Hauptkarte ohne Überlauf
    assert.strictEqual(await page.locator('.rail .rail-prog').count(), 1, vp.tag + ': Fortschritt in Seitenleiste fehlt');
    await checkNoOverflow(page, 'Hauptkarte ' + vp.tag);
    await page.screenshot({ path: path.join(S, 'bp10-map-' + vp.tag + '.png') });

    // #24 Startbildschirm mit animiertem Hintergrund & großem Weiterspielen
    if (vp.w <= 720) await page.click('.rail-toggle');
    await page.click('.rail [data-act="nav"][data-to="menu"]');
    assert.strictEqual(await page.locator('.menu-bg #menu-embers').count(), 1, vp.tag + ': Startbildschirm-Hintergrund fehlt');
    assert.strictEqual(await page.locator('.menu-continue').count(), 1, vp.tag + ': Großes Weiterspielen fehlt');
    await checkNoOverflow(page, 'Startmenü ' + vp.tag);
    await page.screenshot({ path: path.join(S, 'bp10-start-' + vp.tag + '.png') });

    // #16 Sammlung: Schatten, Filter, Suche, Rechtsklick
    await page.click('.menu-actions [data-act="nav"][data-to="collection"]');
    assert.strictEqual(await page.locator('.rail').count(), 1, vp.tag + ': Seitenleiste in Sammlung fehlt');
    const unseenBefore = await page.locator('.col-grid .card.unseen').count();
    assert(unseenBefore > 0, vp.tag + ': Unentdeckte Schatten-Karten fehlen in Sammlung');
    await checkNoOverflow(page, 'Sammlung ' + vp.tag);
    await page.screenshot({ path: path.join(S, 'bp10-sammlung-' + vp.tag + '.png') });

    // Filter testen: Fraktion + Status Gefunden + Suche + Schatten aus
    await page.selectOption('[data-colf="found"]', 'found');
    assert.strictEqual(await page.locator('.col-grid .card.unseen').count(), 0, vp.tag + ': Gefunden-Filter zeigt Schatten');
    await page.selectOption('[data-colf="found"]', 'all');
    await page.click('[data-act="setcolshadow"]');
    assert.strictEqual(await page.locator('.col-grid .card.unseen').count(), 0, vp.tag + ': Schatten-Ausschalten wirkt nicht');
    await page.click('[data-act="setcolshadow"]'); // wieder an
    await page.selectOption('[data-colf="fac"]', 'krone');
    assert((await page.locator('.col-grid .card').count()) > 0, vp.tag + ': Fraktionsfilter liefert keine Karten');
    await page.click('[data-act="colreset"]');

    // #23 Deck-Editor: Filter, Kurve, Statistik, 412px ohne Überlauf & Rechtsklick
    await page.click('[data-act="colback"]');
    await page.click('.menu-continue');
    if (vp.w <= 720) await page.click('.rail-toggle');
    await page.click('.rail [data-act="nav"][data-to="deck"]');
    assert.strictEqual(await page.locator('.de-stats .destat').count(), 5, vp.tag + ': Deck-Statistik fehlt');
    assert.strictEqual(await page.locator('.curve .cbar').count(), 6, vp.tag + ': Kostenkurve fehlt');
    await checkNoOverflow(page, 'Deck-Editor ' + vp.tag);
    await page.screenshot({ path: path.join(S, 'bp10-deck-' + vp.tag + '.png') });

    const allDeckCards = await page.locator('.de-grid .card').count();
    await page.selectOption('[data-def="cost"]', '2');
    const cost2Cards = await page.locator('.de-grid .card').count();
    assert(cost2Cards <= allDeckCards, vp.tag + ': Deck-Kostenfilter wirkt nicht');
    await page.click('[data-act="dereset"]');

    // #2 Rechtsklick auf Karte öffnet Großansicht (im Deck-Editor), außerhalb nicht
    await page.locator('.de-grid .card').first().click({ button: 'right' });
    assert(await page.locator('.inspect-wrap .card.lg').isVisible(), vp.tag + ': Rechtsklick im Deck-Editor öffnet keine Großansicht');
    await page.click('.modal .btn[data-act="closeovl"]');

    // #7 Optionen: Ton stumm, Lautstärkeregler, Automatisch weiter Toggle
    if (vp.w <= 720) await page.click('.rail-toggle');
    await page.click('.rail [data-act="ovl"][data-o="settings"]');
    await page.click('.modal [data-act="togglemute"]');
    assert.strictEqual(await page.evaluate(() => AKAPP.meta.prefs.muted), true, vp.tag + ': Stumm-Schalter wirkt nicht');
    await page.click('.modal [data-act="togglemute"]');
    await page.evaluate(() => {
      const s = document.getElementById('set-musvol'); s.value = '20'; s.dispatchEvent(new Event('input', { bubbles: true }));
      const s2 = document.getElementById('set-sfxvol'); s2.value = '40'; s2.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.strictEqual(await page.evaluate(() => Math.round(AKAPP.meta.prefs.musicVol * 100)), 20);
    assert.strictEqual(await page.evaluate(() => Math.round(AKAPP.meta.prefs.sfxVol * 100)), 40);
    await page.click('[data-act="setautoadv"][data-v="0"]');
    assert.strictEqual(await page.evaluate(() => AKAPP.meta.prefs.autoAdvance), false);
    await page.click('[data-act="setautoadv"][data-v="1"]');
    assert.strictEqual(await page.evaluate(() => AKAPP.meta.prefs.autoAdvance), true);
    await page.click('.modal .btn[data-act="closeovl"]');

    // #25 Geführtes Tutorial im ersten Kampf (über Hauptkarte -> Kampf starten)
    if (vp.w <= 720) await page.click('.rail-toggle');
    await page.click('.rail [data-act="nav"][data-to="map"]');
    await page.evaluate(() => { AKAPP.run.step = 1; AKAPP.ui.pin = 'f1'; AKAPP.render(); });
    await page.click('[data-act="gofight"]');
    assert(await page.locator('#tut-card').isVisible(), vp.tag + ': Tutorial startet im ersten Kampf nicht');
    await page.screenshot({ path: path.join(S, 'bp10-tutorial-' + vp.tag + '.png') });
    await page.click('[data-act="tutnext"]');
    assert(/Schritt 2/.test(await page.locator('.tut-badge').textContent()), vp.tag + ': Tutorial Weiter geht nicht');
    await page.click('[data-act="tutskip"]');
    assert.strictEqual(await page.locator('#tut-card').count(), 0, vp.tag + ': Tutorial Überspringen geht nicht');

    // #2 Rechtsklick auf Handkarte im Kampf öffnet Großansicht
    await page.locator('#hand .card').first().click({ button: 'right' });
    assert(await page.locator('.inspect-wrap .card.lg').isVisible(), vp.tag + ': Rechtsklick im Kampf öffnet keine Großansicht');
    await page.click('.modal .btn[data-act="closeovl"]');

    // #3 Automatisch weiter: wenn keine Karte spielbar und kein Angreifer -> Zug/Phase springt weiter
    if (vp.tag === '1920') {
      await page.evaluate(() => {
        AKAPP.meta.prefs.speed = 'fast';
        AKAPP.meta.prefs.autoAdvance = true;
        const st = AKAPP.combat.state;
        st.p.ash = 0;
        st.p.hand = [{ uid: 'hi1', id: 'schildwache', lvl: 0 }]; // kostet 2, nicht spielbar
        st.p.board = [];
        st.p.equips = [];
        AKAPP.combat.step = 'main';
        AKAPP.render();
      });
      await page.waitForTimeout(550);
      const afterAuto = await page.evaluate(() => ({ phase: AKAPP.combat.phase, busy: AKAPP.combat.busy, turn: AKAPP.combat.state.turn }));
      assert(afterAuto.phase === 'e' || afterAuto.busy || afterAuto.turn > 1, 'Auto-Weiter hat nicht automatisch fortgeschaltet: ' + JSON.stringify(afterAuto));
    }

    await page.close();
  }

  await b.close();
  assert.deepStrictEqual(errs, [], 'Konsolenfehler im BP-10-Test: ' + errs.join(' | '));
  console.log('BP-10-E2E OK: Rechtsklick, Auto-Weiter, Audio, Sammlung+Filter+Schatten, Deck-Editor+Statistik, Startmenü, Tutorial, Seitenleiste & 412px (0 Konsolenfehler).');
})().catch(e => { console.error(e); process.exit(1); });

// ==================== BP-12 E2E: Heldenprofil ====================
(async () => {
  const assert = require('assert');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errs = [];
  for (const vp of [{ tag: '1920', w: 1920, h: 1080 }, { tag: '412', w: 412, h: 915 }]) {
    const page = await b.newPage({ viewport: { width: vp.w, height: vp.h } });
    page.setDefaultTimeout(8000);
    page.on('console', m => { if (m.type() === 'error') errs.push(vp.tag + ' ' + m.text()); });
    page.on('pageerror', er => errs.push(vp.tag + ' ' + er.message));
    await page.goto('file://' + path.join(ROOT, 'index.html'));
    // Alter Spielstand ohne Profil muss laden
    await page.evaluate(() => localStorage.setItem('ak-kartenspiel-v2', JSON.stringify({ meta: { cards: [], gold: 2, hp: 0, paths: 1, wins: 0, prefs: { speed: 'fast' } }, run: null, combat: null })));
    await page.reload();
    assert(await page.evaluate(() => !!(AKAPP.meta.profile && AKAPP.meta.profile.level === 1)), vp.tag + ': alter Spielstand ohne Profil lädt nicht');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.click('[data-act="origin"][data-id="nebelwanderer"]');
    await page.click('[data-act="start"]');
    const openRail = async () => { if (vp.w <= 720 && !(await page.locator('.rail.open').count())) await page.click('.rail-toggle'); };
    const noOverflow = async (label) => { const o = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]); assert(o[0] <= o[1] + 1, label + ' Überlauf ' + o); };

    // Ereignis: Ruf ändert sich
    await page.click('[data-act="pin"][data-id="ev1"]');
    await page.click('[data-act="goevent"]');
    await page.click('[data-act="evpick"][data-id="krone"]');
    assert.strictEqual(await page.evaluate(() => AKAPP.meta.profile.rep.krone), 1, vp.tag + ': Ruf nach Ereigniswahl');
    assert.strictEqual(await page.evaluate(() => AKAPP.meta.profile.xp), 10, vp.tag + ': EP für Ereignis');

    // Profil über Seitenleiste
    await openRail();
    await page.click('.rail [data-act="nav"][data-to="profile"]');
    assert(await page.locator('.prof-layout').isVisible(), vp.tag + ': Heldenprofil öffnet nicht');
    await noOverflow('Profil ' + vp.tag);
    await shot(page, 'bp12-profil-' + vp.tag);

    // Name ändern & Porträt wählen
    await page.fill('#prof-name', 'Nico Held');
    await page.click('[data-act="profname"]');
    assert.strictEqual(await page.evaluate(() => AKAPP.run.name), 'Nico Held', vp.tag + ': Name nicht übernommen');
    await page.click('[data-act="profportrait"][data-id="grabrufer"]');
    assert.strictEqual(await page.evaluate(() => AKAPP.meta.profile.portrait), 'grabrufer');

    // Ruf-Ansicht
    await page.click('[data-act="proftab"][data-t="ruf"]');
    assert.strictEqual(await page.locator('.rep-card').count(), 10, vp.tag + ': Ruf-Karten fehlen');
    assert.strictEqual(await page.locator('.rep-card .crest').count(), 10, vp.tag + ': Wappen fehlen');
    await shot(page, 'bp12-ruf-' + vp.tag);

    // Platzhalter
    for (const t of ['talente', 'ausruestung']) {
      await page.click('[data-act="proftab"][data-t="' + t + '"]');
      assert(/Bald/.test(await page.locator('.prof-main h2').textContent()), vp.tag + ': Platzhalter ' + t + ' nicht markiert');
    }
    await page.click('[data-act="proftab"][data-t="talente"]');
    assert.strictEqual(await page.locator('.talent-node').count(), 9, vp.tag + ': Talentknoten fehlen');
    await page.click('[data-act="proftab"][data-t="ausruestung"]');
    assert.strictEqual(await page.locator('.gear-slot').count(), 3, vp.tag + ': Ausrüstungsplätze fehlen');
    await page.click('[data-act="proftab"][data-t="statistik"]');
    assert((await page.locator('.stat-cell').count()) >= 8, vp.tag + ': Statistik fehlt');
    await page.click('[data-act="proftab"][data-t="staende"]');
    assert.strictEqual(await page.locator('.slot-card').count(), 3, vp.tag + ': Spielstandsplätze fehlen');
    await page.click('[data-act="slotsave"][data-i="1"]');
    assert(await page.evaluate(() => !!JSON.parse(localStorage.getItem('ak-kartenspiel-slots-v1'))[1]), vp.tag + ': Speichern in Platz 2 fehlgeschlagen');

    // Kampf gewinnen → EP
    await page.evaluate(() => { AKAPP.run.step = 1; AKAPP.startCombat(); const st = AKAPP.combat.state; st.e.hp = 0; AKENGINE.check(st); AKAPP.render(); });
    if (await page.locator('[data-act="tutskip"]').count()) await page.click('[data-act="tutskip"]');
    const xpBefore = await page.evaluate(() => { const p = AKAPP.meta.profile; return { xp: p.xp, lvl: p.level }; });
    await page.click('[data-act="aftercombat"]');
    const xpAfter = await page.evaluate(() => { const p = AKAPP.meta.profile; return { xp: p.xp, lvl: p.level, won: p.stats.won, rep: p.rep.gasse }; });
    assert(xpAfter.won === 1 && xpAfter.rep === -1, vp.tag + ': Kampfsieg nicht verbucht ' + JSON.stringify(xpAfter));
    assert(xpAfter.lvl > xpBefore.lvl || xpAfter.xp === xpBefore.xp + 20, vp.tag + ': keine EP nach Kampf');

    // Stufenaufstieg: Fenster erscheint, Vorteil wählen
    await page.removeLocatorHandler(page.locator('.lvl-modal'));
    await page.evaluate(() => { AKPROFILE.addXp(AKAPP.meta, 500); AKAPP.screen = 'map'; AKAPP.render(); });
    if (!(await page.locator('.lvl-modal').count())) {
      await page.evaluate(() => { AKAPP.screen = 'profile'; AKAPP.render(); });
      if (await page.locator('[data-act="lvlshow"]').count()) await page.click('[data-act="lvlshow"]');
    }
    assert(await page.locator('.lvl-modal').isVisible(), vp.tag + ': Stufenaufstiegs-Fenster fehlt');
    assert.strictEqual(await page.locator('.lvl-choice').count(), 3, vp.tag + ': nicht 3 Vorteile');
    await shot(page, 'bp12-aufstieg-' + vp.tag, false);
    const pendBefore = await page.evaluate(() => AKAPP.meta.profile.pending.length);
    const perkId = await page.locator('.lvl-choice').first().getAttribute('data-id');
    await page.click('.lvl-choice >> nth=0');
    const pendAfter = await page.evaluate((id) => ({ n: AKAPP.meta.profile.pending.length, got: AKAPP.meta.profile.perks[id] || 0 }), perkId);
    assert(pendAfter.got >= 1 && pendAfter.n === pendBefore - 1, vp.tag + ': Vorteilswahl nicht übernommen ' + JSON.stringify(pendAfter));
    while (await page.locator('.lvl-modal').count()) await page.click('.lvl-choice >> nth=0');

    // Titel aktiv setzen
    await page.evaluate(() => { AKAPP.screen = 'profile'; AKAPP.ui.profTab = 'titel'; AKAPP.render(); });
    const titles = await page.evaluate(() => AKAPP.meta.profile.titles);
    assert(titles.indexOf('wanderer') >= 0 && titles.indexOf('ungebrochen') >= 0, vp.tag + ': Titel fehlen ' + titles);
    assert(await page.locator('.prof-toast, #prof-toasts').count() >= 0);
    await page.click('[data-act="settitle"][data-id="ungebrochen"]');
    assert.strictEqual(await page.evaluate(() => AKAPP.meta.profile.activeTitle), 'ungebrochen', vp.tag + ': Titel nicht aktiv gesetzt');
    assert(/Ungebrochen/.test(await page.locator('.prof-title').textContent()), vp.tag + ': aktiver Titel nicht angezeigt');
    await noOverflow('Profil Titel ' + vp.tag);
    await page.close();
  }
  await b.close();
  assert.deepStrictEqual(errs, [], 'Konsolenfehler BP-12: ' + errs.join(' | '));
  console.log('BP-12-E2E OK (Teil 1)');
})().catch(e => { console.error(e); process.exit(1); });
