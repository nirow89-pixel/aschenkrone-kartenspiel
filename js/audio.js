/* Prozedurales Web-Audio-System (SFX & Orts-Ambiente, CC0 / Eigenerzeugung ohne externe Dateien). */
(function (G) {
  'use strict';

  var A = {};
  var ctx = null;
  var masterGain = null, sfxGain = null, musGain = null;
  var noiseBuf = null;
  var unlocked = false;
  var curTheme = null;
  var musTimer = null;
  var droneNodes = [];

  function prefs() {
    var app = G.AKAPP;
    var p = (app && app.meta && app.meta.prefs) || {};
    return {
      muted: !!p.muted,
      sfxVol: typeof p.sfxVol === 'number' ? p.sfxVol : 0.55,
      musicVol: typeof p.musicVol === 'number' ? p.musicVol : 0.35
    };
  }

  function ensureCtx() {
    if (ctx) return ctx;
    var AC = G.AudioContext || G.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musGain = ctx.createGain();
      sfxGain.connect(masterGain);
      musGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      applyVolumes();
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function getNoiseBuffer() {
    if (noiseBuf || !ctx) return noiseBuf;
    var len = ctx.sampleRate * 2;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return noiseBuf;
  }

  function applyVolumes() {
    if (!ctx || !masterGain) return;
    var p = prefs();
    var now = ctx.currentTime;
    try {
      masterGain.gain.setTargetAtTime(p.muted ? 0.0001 : 1.0, now, 0.04);
      sfxGain.gain.setTargetAtTime(Math.max(0.0001, Math.min(1, p.sfxVol)), now, 0.04);
      musGain.gain.setTargetAtTime(Math.max(0.0001, Math.min(1, p.musicVol) * 0.42), now, 0.12);
    } catch (e) {}
  }

  A.syncPrefs = function () {
    applyVolumes();
    var p = prefs();
    if (p.muted || p.musicVol <= 0.005) {
      stopMusicNodes();
    } else if (unlocked && curTheme && !droneNodes.length) {
      startTheme(curTheme);
    }
  };

  A.unlock = function () {
    if (unlocked && ctx && ctx.state === 'running') return;
    var c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended') {
      try { c.resume().catch(function () {}); } catch (e) {}
    }
    unlocked = true;
    applyVolumes();
    if (curTheme && !droneNodes.length) {
      var p = prefs();
      if (!p.muted && p.musicVol > 0.005) startTheme(curTheme);
    }
  };

  /* ---------- Dezente SFX ---------- */
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!unlocked || !ctx || ctx.state !== 'running') return;
    var t = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol || 0.2, t + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function noiseBurst(dur, filterFreq, q, vol, delay) {
    if (!unlocked || !ctx || ctx.state !== 'running') return;
    var buf = getNoiseBuffer(); if (!buf) return;
    var t = ctx.currentTime + (delay || 0);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(filterFreq || 900, t);
    flt.Q.setValueAtTime(q || 1.4, t);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol || 0.14, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  A.play = function (name) {
    var p = prefs();
    if (p.muted || p.sfxVol <= 0.005) return;
    if (!unlocked || !ctx || ctx.state !== 'running') return;
    try {
      if (name === 'click') {
        tone(520, 0.045, 'triangle', 0.08, 360);
      } else if (name === 'draw') {
        noiseBurst(0.11, 1800, 1.2, 0.09);
        tone(340, 0.07, 'sine', 0.05, 480);
      } else if (name === 'play') {
        noiseBurst(0.08, 1200, 1.1, 0.14);
        tone(175, 0.13, 'triangle', 0.22, 92);
        tone(320, 0.07, 'sine', 0.08, 220, 0.01);
      } else if (name === 'hit') {
        noiseBurst(0.12, 420, 0.9, 0.24);
        tone(135, 0.16, 'sawtooth', 0.16, 48);
        tone(85, 0.18, 'triangle', 0.2, 42);
      } else if (name === 'death') {
        noiseBurst(0.42, 650, 0.8, 0.18);
        tone(190, 0.36, 'triangle', 0.18, 62);
        tone(128, 0.44, 'sine', 0.14, 46, 0.06);
      } else if (name === 'heal') {
        tone(392, 0.26, 'sine', 0.14, 415);
        tone(523.25, 0.32, 'sine', 0.12, 540, 0.06);
        tone(659.25, 0.38, 'triangle', 0.09, 660, 0.12);
      } else if (name === 'phase') {
        tone(440, 0.22, 'sine', 0.1, 438);
        tone(659.25, 0.28, 'triangle', 0.07, 655, 0.05);
      } else if (name === 'buy') {
        tone(1318, 0.11, 'sine', 0.13, 1340);
        tone(1760, 0.18, 'sine', 0.12, 1780, 0.06);
      } else if (name === 'spell') {
        noiseBurst(0.22, 2200, 2.0, 0.1);
        tone(330, 0.28, 'sine', 0.12, 495);
        tone(495, 0.32, 'triangle', 0.09, 660, 0.05);
      }
    } catch (e) {}
  };

  /* ---------- Orts-Ambiente (5 prozedurale Klanglandschaften) ---------- */
  var THEMES = {
    menu:       { base: 110.0, fifth: 164.81, scale: [220, 261.63, 293.66, 329.63, 392.0, 440], wind: 420, tempo: 2400, wave: 'sine' },
    dorf:       { base: 130.81, fifth: 196.0, scale: [261.63, 293.66, 311.13, 392.0, 440.0, 523.25], wind: 560, tempo: 2100, wave: 'triangle' },
    nebel:      { base: 98.0, fifth: 146.83, scale: [196.0, 233.08, 261.63, 293.66, 349.23, 392.0], wind: 360, tempo: 2700, wave: 'sine' },
    gassen:     { base: 116.54, fifth: 174.61, scale: [233.08, 261.63, 277.18, 349.23, 392.0, 466.16], wind: 680, tempo: 1850, wave: 'triangle' },
    aschenstadt:{ base: 87.31, fifth: 130.81, scale: [174.61, 207.65, 261.63, 293.66, 349.23, 415.3], wind: 310, tempo: 2600, wave: 'sine' }
  };

  function mapTheme(key) {
    if (!key) return 'menu';
    if (key === 'menu' || key === 'collection') return 'menu';
    if (key === 'unterorten' || key === 'dorf' || key === 'schenke' || key === 'hof') return 'dorf';
    if (key === 'duesterwald' || key === 'nebel' || key === 'hexenhuette' || key === 'nebelpfad') return 'nebel';
    if (key === 'berum' || key === 'gassen' || key === 'kreuzung') return 'gassen';
    if (key === 'aschenstadt' || key === 'tempel' || key === 'krypta' || key === 'friedhof' || key === 'ratshalle') return 'aschenstadt';
    return 'dorf';
  }

  function stopMusicNodes() {
    if (musTimer) { clearInterval(musTimer); musTimer = null; }
    droneNodes.forEach(function (n) {
      try { if (n.stop) n.stop(); } catch (e) {}
      try { if (n.disconnect) n.disconnect(); } catch (e) {}
    });
    droneNodes = [];
  }

  function startTheme(themeKey) {
    stopMusicNodes();
    if (!unlocked || !ctx || ctx.state !== 'running') return;
    var p = prefs();
    if (p.muted || p.musicVol <= 0.005) return;
    var th = THEMES[themeKey] || THEMES.menu;
    var now = ctx.currentTime;

    try {
      // Sanfter Bordun-Akkord (Grundton + Quinte, leicht verstimmt, Tiefpass)
      var flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(340, now);
      var padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.18, now + 1.8);
      flt.connect(padGain);
      padGain.connect(musGain);

      var o1 = ctx.createOscillator();
      o1.type = 'sine'; o1.frequency.setValueAtTime(th.base, now);
      var o2 = ctx.createOscillator();
      o2.type = 'triangle'; o2.frequency.setValueAtTime(th.fifth * 1.002, now);
      var o2g = ctx.createGain(); o2g.gain.setValueAtTime(0.35, now);

      // Langsame Atmung (LFO auf Filter)
      var lfo = ctx.createOscillator();
      lfo.type = 'sine'; lfo.frequency.setValueAtTime(0.08, now);
      var lfoG = ctx.createGain(); lfoG.gain.setValueAtTime(95, now);
      lfo.connect(lfoG); lfoG.connect(flt.frequency);

      o1.connect(flt);
      o2.connect(o2g); o2g.connect(flt);
      o1.start(now); o2.start(now); lfo.start(now);
      droneNodes.push(o1, o2, lfo, o2g, lfoG, flt, padGain);

      // Leises Wind-/Raumrauschen
      var buf = getNoiseBuffer();
      if (buf) {
        var ns = ctx.createBufferSource();
        ns.buffer = buf; ns.loop = true;
        var nf = ctx.createBiquadFilter();
        nf.type = 'bandpass'; nf.frequency.setValueAtTime(th.wind, now); nf.Q.setValueAtTime(1.8, now);
        var ng = ctx.createGain(); ng.gain.setValueAtTime(0.028, now);
        ns.connect(nf); nf.connect(ng); ng.connect(musGain);
        ns.start(now);
        droneNodes.push(ns, nf, ng);
      }

      // Sparsame gezupfte Melodienoten
      var step = 0;
      musTimer = setInterval(function () {
        if (!ctx || ctx.state !== 'running') return;
        var pr = prefs();
        if (pr.muted || pr.musicVol <= 0.005) return;
        if (Math.random() < 0.35) return; // bewusst Luft lassen
        var idx = (step + Math.floor(Math.random() * 3)) % th.scale.length;
        step = (step + 1) % th.scale.length;
        var freq = th.scale[idx];
        var t = ctx.currentTime;
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = th.wave;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
        osc.connect(g); g.connect(musGain);
        osc.start(t); osc.stop(t + 2.0);
      }, th.tempo);
    } catch (e) {}
  }

  A.setTheme = function (key) {
    var mapped = mapTheme(key);
    if (mapped === curTheme && droneNodes.length) return;
    curTheme = mapped;
    if (unlocked) startTheme(mapped);
  };

  A.currentTheme = function () { return curTheme; };
  A.isUnlocked = function () { return unlocked; };

  // Autoplay-sicher beim ersten Nutzerkontakt entsperren
  ['pointerdown', 'keydown'].forEach(function (evName) {
    document.addEventListener(evName, function () { A.unlock(); }, { passive: true });
  });

  G.AKAUDIO = A;
})(window);
