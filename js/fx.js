/* Kampf-Effekte, SVG-Pfeile, Partikel & Zustands-Diff (reines CSS/JS, keine Bibliotheken). */
(function (G) {
  'use strict';
  var D = G.AKDATA, C = D.CARDS, E = G.AKENGINE;
  var FX = {};
  var PAIR_COLORS = ['#e6a250', '#6fb9ed', '#8de08b', '#d97ce0', '#ed7b7b', '#7be0d2'];

  function prefs() {
    var a = G.AKAPP;
    var p = (a && a.meta && a.meta.prefs) || {};
    return { speed: p.speed || 'normal', fx: p.fx || 'full' };
  }
  function fxMode() {
    var p = prefs();
    if (p.speed === 'off' || p.fx === 'off') return 'off';
    if (p.fx === 'reduced') return 'reduced';
    return 'full';
  }
  FX.mode = fxMode;
  function sfx(name) { if (G.AKAUDIO && G.AKAUDIO.play) G.AKAUDIO.play(name); }
  FX.stepMs = function (base) {
    var p = prefs();
    if (p.speed === 'off') return 0;
    if (p.speed === 'fast') return Math.round((base || 420) * 0.6);
    return Math.round((base || 420) * 1.75);
  };

  function combatRoot() { return document.querySelector('.combat'); }
  function fxLayer() {
    var root = combatRoot(); if (!root) return null;
    var l = root.querySelector('#fx-layer');
    if (!l) { l = document.createElement('div'); l.id = 'fx-layer'; l.className = 'fx-layer'; root.appendChild(l); }
    return l;
  }
  function relRect(el, root) {
    if (!el || !root) return null;
    var r = el.getBoundingClientRect(), rr = root.getBoundingClientRect();
    return { x: r.left - rr.left, y: r.top - rr.top, w: r.width, h: r.height, cx: r.left - rr.left + r.width / 2, cy: r.top - rr.top + r.height / 2 };
  }

  /* ---------- Snapshot vor Aktion ---------- */
  FX.snapshot = function (st) {
    var root = combatRoot();
    var pHand = {};
    (st.p.hand || []).forEach(function (c) { pHand[c.uid] = true; });
    var snap = {
      pHp: st.p.hp, eHp: st.e.hp, pWill: st.p.will, eWill: st.e.will, pCorr: st.p.corr, eCorr: st.e.corr,
      pHand: pHand, eHandCount: (st.e.hand || []).length,
      pBoard: {}, eBoard: {}, pEq: {}, eEq: {}
    };
    ['p', 'e'].forEach(function (k) {
      var bm = k === 'p' ? snap.pBoard : snap.eBoard;
      st[k].board.forEach(function (u) {
        var el = root && root.querySelector('.field.' + k + ' [data-uid="' + u.uid + '"]');
        bm[u.uid] = { id: u.id, dmg: u.dmg || 0, def: E.stat(u, st[k], st).def, verfall: u.verfall || 0, sb: u.sb || 0, rect: relRect(el, root) };
      });
      var em = k === 'p' ? snap.pEq : snap.eEq;
      (st[k].equips || []).forEach(function (eq) { em[eq.uid] = { bearer: eq.bearer }; });
    });
    return snap;
  };

  /* ---------- Schwebende Zahlen ---------- */
  FX.floatAt = function (rect, text, cls) {
    if (fxMode() === 'off' || !rect) return;
    var l = fxLayer(); if (!l) return;
    var d = document.createElement('div');
    d.className = 'fx-float ' + (cls || 'dmg');
    d.textContent = text;
    d.style.left = rect.cx + 'px';
    d.style.top = (rect.y + Math.min(26, rect.h * 0.3)) + 'px';
    l.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 950);
  };

  /* ---------- Asche-Tod-Partikel ---------- */
  FX.glide = function (fromRect, toRect, cls) {
    if (fxMode() === 'off' || !fromRect || !toRect) return;
    var l = fxLayer(); if (!l) return;
    var g = document.createElement('div');
    g.className = 'fx-glide ' + (cls || '');
    var w = Math.max(36, Math.min(76, fromRect.w || 54));
    var h = Math.max(50, Math.min(106, fromRect.h || 76));
    g.style.width = w + 'px'; g.style.height = h + 'px';
    g.style.left = (fromRect.cx - w / 2) + 'px';
    g.style.top = (fromRect.cy - h / 2) + 'px';
    l.appendChild(g);
    void g.offsetWidth;
    var dx = toRect.cx - fromRect.cx, dy = toRect.cy - fromRect.cy;
    var sc = cls === 'to-discard' ? 0.55 : 0.92;
    g.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(' + sc + ')';
    g.style.opacity = cls === 'to-discard' ? '0.15' : '0.85';
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, fxMode() === 'reduced' ? 240 : 420);
  };

  FX.impact = function (rect) {
    if (fxMode() !== 'full' || !rect) return;
    var l = fxLayer(); if (!l) return;
    var ring = document.createElement('div');
    ring.className = 'fx-impact-ring';
    ring.style.left = rect.cx + 'px'; ring.style.top = rect.cy + 'px';
    l.appendChild(ring);
    setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 420);
  };

  FX.death = function (rect, sideKey) {
    sfx('death');
    if (fxMode() === 'off' || !rect) return;
    var root = combatRoot(), l = fxLayer(); if (!l) return;
    if (root && sideKey) {
      var disc = root.querySelector('.piles.' + sideKey + ' .pile.discard');
      if (disc) FX.glide(rect, relRect(disc, root), 'to-discard');
    }
    var ghost = document.createElement('div');
    ghost.className = 'fx-death-ghost';
    ghost.style.left = rect.x + 'px'; ghost.style.top = rect.y + 'px';
    ghost.style.width = rect.w + 'px'; ghost.style.height = rect.h + 'px';
    l.appendChild(ghost);
    setTimeout(function () { if (ghost.parentNode) ghost.parentNode.removeChild(ghost); }, 680);
    if (fxMode() === 'reduced') return;
    var count = 14;
    for (var i = 0; i < count; i++) {
      var pt = document.createElement('span');
      pt.className = 'fx-ash' + (i % 3 === 0 ? ' ember' : '');
      pt.style.left = (rect.x + Math.random() * rect.w) + 'px';
      pt.style.top = (rect.y + Math.random() * rect.h) + 'px';
      pt.style.setProperty('--dx', ((Math.random() - 0.5) * 64).toFixed(1) + 'px');
      pt.style.setProperty('--dy', (-24 - Math.random() * 54).toFixed(1) + 'px');
      pt.style.animationDelay = (Math.random() * 120).toFixed(0) + 'ms';
      l.appendChild(pt);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 820); })(pt);
    }
  };

  /* ---------- Element-Zauber-Effekt ---------- */
  FX.spell = function (elem, targetEl, fallbackRect) {
    if (fxMode() === 'off') return;
    var root = combatRoot(), l = fxLayer(); if (!root || !l) return;
    var rect = fallbackRect || (targetEl ? relRect(targetEl, root) : { cx: root.clientWidth * 0.4, cy: root.clientHeight * 0.42, w: 120, h: 120 });
    if (!rect) return;
    var key = 'neutral';
    var elStr = (elem || '').toLowerCase();
    if (elStr.indexOf('feuer') >= 0) key = 'fire';
    else if (elStr.indexOf('eis') >= 0 || elStr.indexOf('wasser') >= 0) key = 'ice';
    else if (elStr.indexOf('schatten') >= 0) key = 'shadow';
    else if (elStr.indexOf('licht') >= 0) key = 'light';
    else if (elStr.indexOf('verderb') >= 0) key = 'rot';
    else if (elStr.indexOf('blut') >= 0) key = 'blood';
    else if (elStr.indexOf('erde') >= 0) key = 'earth';
    else if (elStr.indexOf('stahl') >= 0 || elStr.indexOf('luft') >= 0) key = 'steel';

    var b = document.createElement('div');
    b.className = 'fx-spell fx-sp-' + key;
    b.style.left = rect.cx + 'px'; b.style.top = rect.cy + 'px';
    l.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 720);
  };

  /* ---------- Zug- & Phasen-Banner ---------- */
  FX.banner = function (title, sub, tone) {
    if (fxMode() === 'off') return;
    var l = fxLayer(); if (!l) return;
    var old = l.querySelector('.fx-banner'); if (old) old.remove();
    var b = document.createElement('div');
    b.className = 'fx-banner ' + (tone || 'neutral');
    b.innerHTML = '<b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : '');
    l.appendChild(b);
    var bd = prefs().speed === 'fast' ? 1100 : 1850;
    b.style.animationDuration = bd + 'ms';
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, bd);
  };

  /* ---------- Ortswirkung-Aufblitzen ---------- */
  FX.locFlash = function () {
    if (fxMode() === 'off') return;
    var lb = document.querySelector('.locmed') || document.querySelector('.locbar'); if (!lb) return;
    lb.classList.remove('fx-loc-flash');
    void lb.offsetWidth;
    lb.classList.add('fx-loc-flash');
    var root = combatRoot(), l = fxLayer();
    if (root && l && fxMode() === 'full') {
      var r = relRect(lb, root);
      var ring = document.createElement('div');
      ring.className = 'fx-loc-ring';
      ring.style.left = r.cx + 'px'; ring.style.top = r.cy + 'px';
      l.appendChild(ring);
      setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 900);
    }
  };

  /* ---------- Treffer-Shake & Clash ---------- */
  FX.hit = function (el) {
    if (fxMode() === 'off' || !el) return;
    el.classList.remove('fx-hit'); void el.offsetWidth; el.classList.add('fx-hit');
  };

  FX.flyTo = function (fromRect, toEl) {
    if (fxMode() === 'off' || !fromRect || !toEl) return;
    var root = combatRoot(); if (!root) return;
    var toRect = relRect(toEl, root); if (!toRect) return;
    var dx = fromRect.cx - toRect.cx, dy = fromRect.cy - toRect.cy;
    toEl.style.transition = 'none';
    toEl.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(1.08)';
    void toEl.offsetWidth;
    var dur = fxMode() === 'reduced' ? 180 : 320;
    toEl.style.transition = 'transform ' + dur + 'ms cubic-bezier(.22,.8,.32,1)';
    toEl.style.transform = '';
    setTimeout(function () {
      toEl.style.transition = '';
      toEl.classList.add('fx-land');
      FX.impact(relRect(toEl, root));
      setTimeout(function () { toEl.classList.remove('fx-land'); }, 260);
    }, dur);
  };

  /* ---------- Automatisches Diff & Abspielen ---------- */
  FX.diffAndPlay = function (prev, st, opts) {
    if (!prev) return;
    opts = opts || {};
    var off = fxMode() === 'off';
    var root = combatRoot();
    if (!root) return;

    // Ziehen-Animationen: Deck -> Hand (Spieler & Gegner)
    var drewAny = false;
    if (prev.pHand) {
      var pDeckEl = root.querySelector('.piles.p .pile.deck');
      var pDeckR = pDeckEl ? relRect(pDeckEl, root) : null;
      (st.p.hand || []).forEach(function (cardInst, idx) {
        if (!prev.pHand[cardInst.uid]) {
          drewAny = true;
          if (!off && pDeckR) {
            var hEl = root.querySelector('.hand [data-uid="' + cardInst.uid + '"]');
            if (hEl) {
              var toR = relRect(hEl, root);
              setTimeout(function () {
                FX.glide(pDeckR, toR, 'draw-card');
                hEl.classList.add('fx-draw-in');
                setTimeout(function () { hEl.classList.remove('fx-draw-in'); }, 360);
              }, Math.min(idx * 55, 240));
            }
          }
        }
      });
    }
    if (typeof prev.eHandCount === 'number' && (st.e.hand || []).length > prev.eHandCount) {
      drewAny = true;
      if (!off) {
        var eDeckEl = root.querySelector('.piles.e .pile.deck');
        var eHandEl = root.querySelector('.ehand');
        if (eDeckEl && eHandEl) FX.glide(relRect(eDeckEl, root), relRect(eHandEl, root), 'draw-card back');
      }
    }
    if (drewAny) sfx('draw');
    if (off) {
      // Auch bei Effekte=Aus passende SFX abspielen
      if (st.p.hp < prev.pHp || st.e.hp < prev.eHp) sfx('hit');
      else if (st.p.hp > prev.pHp || st.e.hp > prev.eHp) sfx('heal');
      if (opts.spellElem) sfx('spell');
      return;
    }

    // Leben / Wille / Korruption Deltas
    ['p', 'e'].forEach(function (k) {
      var hpD = st[k].hp - (k === 'p' ? prev.pHp : prev.eHp);
      var willD = st[k].will - (k === 'p' ? prev.pWill : prev.eWill);
      var corrD = st[k].corr - (k === 'p' ? prev.pCorr : prev.eCorr);
      var hud = root.querySelector('.hud.' + k);
      var hpBar = hud && hud.querySelector('.hpbar');
      if (hpD !== 0 && hpBar) {
        FX.floatAt(relRect(hpBar, root), (hpD > 0 ? '+' : '') + hpD + ' Leben', hpD > 0 ? 'heal' : 'dmg');
        hpBar.classList.add(hpD > 0 ? 'fx-heal-glow' : 'fx-hit');
        sfx(hpD > 0 ? 'heal' : 'hit');
      }
      if (willD !== 0 && hud) {
        var wp = hud.querySelector('.res-will');
        if (wp) { wp.classList.add('fx-pulse'); FX.floatAt(relRect(wp, root), (willD > 0 ? '+' : '') + willD + ' Wille', 'will'); }
      }
      if (corrD !== 0 && hud) {
        var cp = hud.querySelector('.res-corr');
        if (cp) { cp.classList.add('fx-pulse'); FX.floatAt(relRect(cp, root), (corrD > 0 ? '+' : '') + corrD + ' Korr.', 'corr'); }
      }
    });

    // Kreaturen: Tod, Schaden, Verfall, Übernahme, Neu auf Feld
    ['p', 'e'].forEach(function (k) {
      var oldMap = k === 'p' ? prev.pBoard : prev.eBoard;
      var otherMap = k === 'p' ? prev.eBoard : prev.pBoard;
      var nowIds = {};
      st[k].board.forEach(function (u) {
        nowIds[u.uid] = true;
        var el = root.querySelector('.field.' + k + ' [data-uid="' + u.uid + '"]');
        var o = oldMap[u.uid];
        if (!o) {
          if (otherMap[u.uid]) {
            // Kontrollwechsel (Verführung / Seelenbann / Verfall 3)
            if (el) {
              el.classList.add(u.sb ? 'fx-takeover-sb' : 'fx-takeover-vf');
              FX.floatAt(relRect(el, root), u.sb ? 'Seelenbann!' : (u.verfall >= 3 ? 'Übernommen!' : 'Verführt!'), u.sb ? 'corr' : 'mind');
            }
          } else if (el) {
            sfx('play');
            if (opts.fromRect && opts.playedUid === u.uid) FX.flyTo(opts.fromRect, el);
            else if (k === 'e') {
              var ehEl = root.querySelector('.ehand');
              if (ehEl) FX.flyTo(relRect(ehEl, root), el);
              else el.classList.add('fx-enter');
            } else {
              el.classList.add('fx-enter');
              FX.impact(relRect(el, root));
            }
          }
        } else {
          if ((u.dmg || 0) > o.dmg && el) {
            sfx('hit');
            FX.hit(el);
            FX.floatAt(relRect(el, root), '-' + ((u.dmg || 0) - o.dmg), 'dmg');
          }
          if ((u.verfall || 0) > o.verfall && el) {
            el.classList.add('fx-verfall-pulse');
            FX.floatAt(relRect(el, root), 'Verfall ' + u.verfall, 'corr');
          }
        }
      });
      // Gestorbene Kreaturen (nicht auf der anderen Seite wiederaufgetaucht)
      Object.keys(oldMap).forEach(function (uid) {
        var switched = st[E.opp(k)].board.some(function (u) { return u.uid === uid; });
        if (!nowIds[uid] && !switched && oldMap[uid].rect) {
          FX.death(oldMap[uid].rect, k);
        }
      });
      // Abgefallene Ausrüstung
      var oldEq = k === 'p' ? prev.pEq : prev.eEq;
      (st[k].equips || []).forEach(function (eq) {
        if (oldEq[eq.uid] && oldEq[eq.uid].bearer && !eq.bearer) {
          var chip = root.querySelector('.eqrack [data-uid="' + eq.uid + '"]');
          if (chip) chip.classList.add('fx-eq-return');
        }
      });
    });

    if (opts.spellElem) {
      sfx('spell');
      var tgtEl = opts.tgtUid ? root.querySelector('[data-uid="' + opts.tgtUid + '"]') : root.querySelector('.hud.e .hpbar');
      var tgtRect = tgtEl ? relRect(tgtEl, root) : (opts.tgtUid && ((prev.eBoard[opts.tgtUid] && prev.eBoard[opts.tgtUid].rect) || (prev.pBoard[opts.tgtUid] && prev.pBoard[opts.tgtUid].rect)));
      FX.spell(opts.spellElem, tgtEl, tgtRect);
    }
  };

  /* ---------- SVG-Kampfpfeile (Blocken, Angriff, Zielwahl) ---------- */
  FX.drawArrows = function (c, liveDrag) {
    var root = combatRoot(); if (!root) return;
    var old = root.querySelector('#fx-arrows'); if (old) old.remove();
    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.id = 'fx-arrows'; svg.setAttribute('class', 'fx-arrows');
    svg.setAttribute('width', root.clientWidth); svg.setAttribute('height', root.clientHeight);
    var defs = document.createElementNS(svgNS, 'defs');
    svg.appendChild(defs);

    var arrows = [];
    // 1. Block-Phase: Blocker -> Angreifer (farbcodiert) & Ungeblockt -> Spieler-Leben
    if (c.phase === 'block' && c.incoming && c.incoming.length) {
      var pairIdx = 0;
      c.incoming.forEach(function (aUid) {
        var aEl = root.querySelector('.field.e [data-uid="' + aUid + '"]');
        var bUid = c.blocks && c.blocks[aUid];
        if (bUid) {
          var bEl = root.querySelector('.field.p [data-uid="' + bUid + '"]');
          if (aEl && bEl) {
            arrows.push({ from: relRect(bEl, root), to: relRect(aEl, root), color: PAIR_COLORS[pairIdx % PAIR_COLORS.length], kind: 'block', idx: pairIdx });
            pairIdx++;
          }
        } else {
          var hpEl = root.querySelector('.hud.p .hpbar');
          if (aEl && hpEl) {
            arrows.push({ from: relRect(aEl, root), to: relRect(hpEl, root), color: '#d9534f', kind: 'unblocked' });
          }
        }
      });
    }
    // 2. Spieler-Angriff vorgemerkt: Angreifer -> Gegner-Leben
    if (c.phase === 'p' && c.press && Object.keys(c.press).length) {
      var eHp = root.querySelector('.hud.e .hpbar');
      Object.keys(c.press).forEach(function (uUid) {
        var uEl = root.querySelector('.field.p [data-uid="' + uUid + '"]');
        if (uEl && eHp) arrows.push({ from: relRect(uEl, root), to: relRect(eHp, root), color: '#df8b4a', kind: 'atk' });
      });
    }
    // 3. Live-Zielwahl-Pfeil (Drag oder ausgewählte Zielkarte)
    if (liveDrag && liveDrag.from && liveDrag.to) {
      arrows.push({ from: liveDrag.from, to: liveDrag.to, color: '#f0cf88', kind: 'target' });
    }

    if (!arrows.length) return;

    arrows.forEach(function (ar, i) {
      var mid = 'ah_' + i;
      var mk = document.createElementNS(svgNS, 'marker');
      mk.setAttribute('id', mid); mk.setAttribute('markerWidth', '9'); mk.setAttribute('markerHeight', '9');
      mk.setAttribute('refX', '7'); mk.setAttribute('refY', '3.5'); mk.setAttribute('orient', 'auto');
      var poly = document.createElementNS(svgNS, 'polygon');
      poly.setAttribute('points', '0 0, 8 3.5, 0 7'); poly.setAttribute('fill', ar.color);
      mk.appendChild(poly); defs.appendChild(mk);

      var x1 = ar.from.cx, y1 = ar.from.cy, x2 = ar.to.cx, y2 = ar.to.cy;
      var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      var bend = ar.kind === 'unblocked' ? -18 : (ar.kind === 'block' ? 0 : -14);
      var path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', 'M ' + x1 + ' ' + y1 + ' Q ' + (mx + bend) + ' ' + my + ' ' + x2 + ' ' + y2);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', ar.color);
      path.setAttribute('stroke-width', ar.kind === 'block' ? '3.4' : '2.8');
      path.setAttribute('stroke-linecap', 'round');
      if (ar.kind === 'unblocked' || ar.kind === 'target') path.setAttribute('stroke-dasharray', '7 5');
      path.setAttribute('marker-end', 'url(#' + mid + ')');
      path.setAttribute('class', 'fx-arrow-path ' + ar.kind);
      svg.appendChild(path);

      if (ar.kind === 'block') {
        var dot = document.createElementNS(svgNS, 'circle');
        dot.setAttribute('cx', mx); dot.setAttribute('cy', my); dot.setAttribute('r', '5.5');
        dot.setAttribute('fill', '#12141a'); dot.setAttribute('stroke', ar.color); dot.setAttribute('stroke-width', '2.5');
        svg.appendChild(dot);
      }
    });
    root.appendChild(svg);
  };

  FX.pairColor = function (idx) { return PAIR_COLORS[idx % PAIR_COLORS.length]; };
  G.AKFX = FX;
})(window);
