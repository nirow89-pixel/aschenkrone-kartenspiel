/* Geführtes Kampf-Tutorial (Schritt-für-Schritt-Overlay, überspringbar & aus Optionen wiederholbar). */
(function (G) {
  'use strict';
  var T = {};

  T.STEPS = [
    {
      title: 'Phasen & Zugablauf',
      selector: '.rail-phases, .phasebar',
      body: 'Jeder Zug läuft in klaren Phasen ab: <b>Hauptphase</b> (Karten spielen), <b>Angriff</b> (Angreifer wählen) und <b>zweite Hauptphase</b>. Die glühende Raute links zeigt deine aktuelle Phase — beende sie über den Knopf rechts unten.'
    },
    {
      title: 'Wesen & Karten ausspielen',
      selector: '.hand',
      body: 'Unten liegt deine Hand. Ziehe eine Karte aufs Feld, klicke sie doppelt an oder tippe erst die Karte und dann das Feld an. <b>Wesen</b>, <b>Ausrüstung</b> und <b>große Zauber</b> gehen nur in deiner Hauptphase. Ein Rechtsklick (oder langes Drücken) öffnet jederzeit die Großansicht.'
    },
    {
      title: 'Vorderreihe & Hinterreihe',
      selector: '.field.p',
      body: 'Dein Feld hat zwei Zonen: In der <b>Vorderreihe</b> wird angegriffen und geblockt. In der <b>Hinterreihe</b> sind Wesen vor Angriffen geschützt, solange vorne jemand steht — dort greifen nur Wesen mit <b>Fernsicht</b> oder <b>Fernkampf</b> an. Einmal pro Zug darfst du kostenlos umstellen.'
    },
    {
      title: 'Angreifen & Blocken',
      selector: '[data-act="nextphase"], [data-act="endturn"], .cact',
      body: 'Wechsle in die <b>Angriffsphase</b>, wähle kampfbereite Wesen aus und bestätige den Angriff. Im Gegnerzug bestimmst du Blocker: Erst dein Wesen, dann den Angreifer antippen. Ungeblockter Schaden trifft direkt dein Leben.'
    },
    {
      title: 'Schnelle Zauber & Reaktion',
      selector: '.hand',
      body: '<b>Gerüchte</b> sind <b>schnelle Zauber</b> — du kannst sie jederzeit spielen, sogar mitten im gegnerischen Zug! Hast du einen spielbaren schnellen Zauber auf der Hand, hält das Spiel automatisch kurz an und fragt dich, ob du reagieren möchtest.'
    },
    {
      title: 'Das Orts-Medaillon',
      selector: '.loc-medallion',
      body: 'Links am Schlachtfeld sitzt das <b>Orts-Medaillon</b>. Jeder Schauplatz hat eigene Regeln für beide Seiten — manche bieten zusätzlich eine bezahlbare Aktion. Fahre drüber für eine Vorschau oder klicke darauf, um alle Details zu sehen.'
    }
  ];

  function app() { return G.AKAPP; }

  T.isActive = function () {
    var a = app();
    return !!(a && a.combat && a.combat.state && !a.combat.state.over && a.ui && typeof a.ui.tutStep === 'number' && a.ui.tutStep >= 0 && a.ui.tutStep < T.STEPS.length);
  };

  T.maybeStart = function () {
    var a = app();
    if (!a) return;
    if (!a.meta.prefs) a.meta.prefs = {};
    if (!a.meta.prefs.tutDone) {
      a.ui.tutStep = 0;
    }
  };

  T.restart = function () {
    var a = app();
    if (!a) return;
    if (!a.meta.prefs) a.meta.prefs = {};
    a.meta.prefs.tutDone = false;
    a.ui.tutStep = 0;
  };

  T.finish = function () {
    var a = app();
    if (!a) return;
    if (!a.meta.prefs) a.meta.prefs = {};
    a.meta.prefs.tutDone = true;
    a.ui.tutStep = null;
  };

  T.next = function () {
    var a = app();
    if (!T.isActive()) return;
    if (a.ui.tutStep + 1 >= T.STEPS.length) T.finish();
    else a.ui.tutStep++;
  };

  T.prev = function () {
    var a = app();
    if (!T.isActive()) return;
    if (a.ui.tutStep > 0) a.ui.tutStep--;
  };

  T.html = function () {
    if (!T.isActive()) return '';
    var a = app();
    var idx = a.ui.tutStep;
    var step = T.STEPS[idx];
    var isLast = idx === T.STEPS.length - 1;
    var h = '<div class="tut-ovl" id="tut-ovl" role="dialog" aria-label="Tutorial">';
    h += '<div class="tut-spot" id="tut-spot" hidden></div>';
    h += '<div class="tut-card" id="tut-card">';
    h += '<div class="tut-head"><span class="tut-badge">Einführung · Schritt ' + (idx + 1) + ' / ' + T.STEPS.length + '</span>';
    h += '<button class="tut-x" data-act="tutskip" title="Tutorial überspringen" aria-label="Tutorial überspringen">×</button></div>';
    h += '<h3>' + step.title + '</h3>';
    h += '<p>' + step.body + '</p>';
    h += '<div class="tut-foot">';
    h += '<button class="btn small" data-act="tutskip">Überspringen</button>';
    h += '<div class="btn-row">';
    if (idx > 0) h += '<button class="btn small" data-act="tutprev">Zurück</button>';
    h += '<button class="btn small primary" data-act="tutnext">' + (isLast ? 'Verstanden' : 'Weiter ›') + '</button>';
    h += '</div></div></div></div>';
    return h;
  };

  T.position = function () {
    if (!T.isActive()) return;
    var a = app();
    var step = T.STEPS[a.ui.tutStep];
    var spot = document.getElementById('tut-spot');
    var card = document.getElementById('tut-card');
    if (!spot || !card) return;
    var target = step.selector ? document.querySelector(step.selector) : null;
    var vw = window.innerWidth, vh = window.innerHeight;
    if (target) {
      var r = target.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) {
        var pad = 6;
        spot.hidden = false;
        spot.style.left = Math.max(2, r.left - pad) + 'px';
        spot.style.top = Math.max(2, r.top - pad) + 'px';
        spot.style.width = Math.min(vw - 4, r.width + pad * 2) + 'px';
        spot.style.height = Math.min(vh - 4, r.height + pad * 2) + 'px';
      } else {
        spot.hidden = true;
      }
    } else {
      spot.hidden = true;
    }
    // Karte sauber mittig-oben oder unten platzieren, ohne das Ziel zu verdecken
    var cw = Math.min(390, vw - 24);
    card.style.width = cw + 'px';
    var left = Math.round((vw - cw) / 2);
    var top = Math.round(vh * 0.16);
    if (target) {
      var tr = target.getBoundingClientRect();
      if (tr.top < vh * 0.45 && tr.bottom < vh - 210) {
        top = Math.min(vh - 215, Math.max(16, Math.round(tr.bottom + 14)));
      } else if (tr.top > 220) {
        top = Math.max(16, Math.round(tr.top - 205));
      }
      if (tr.left < 140 && vw > 720) {
        left = Math.min(vw - cw - 16, Math.round(tr.right + 18));
        top = Math.max(24, Math.min(vh - 220, Math.round(tr.top)));
      }
    }
    card.style.left = Math.max(12, Math.min(vw - cw - 12, left)) + 'px';
    card.style.top = Math.max(12, Math.min(vh - 190, top)) + 'px';
  };

  G.AKTUT = T;
})(window);
