/* Cute sound effects made with the Web Audio API — no sound files to download.
   SFX.play('pop'), etc. On by default; toggle lives in the music panel. */
(function () {
  var ctx = null, master = null;
  var on = (function () { try { var v = localStorage.getItem('cg_sfxOn'); return v === null ? true : JSON.parse(v); } catch (e) { return true; } })();
  function ac() {
    if (!ctx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // unlock audio on the first touch (mobile browsers require it)
  ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { ac(); }, { once: true, capture: true }); });

  function tone(f, dur, type, when, vol, slideTo) {
    var c = ac(); if (!c) return;
    var t0 = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.5, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, when, vol) {
    var c = ac(); if (!c) return;
    var t0 = c.currentTime + (when || 0), n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800;
    s.buffer = b; g.gain.value = vol || 0.3; s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  }
  var S = {
    click: function () { tone(880, .06, 'triangle', 0, .25); },
    pop: function () { tone(520, .09, 'sine', 0, .5, 980); },
    drop: function () { tone(700, .18, 'triangle', 0, .45, 180); tone(140, .08, 'sine', .16, .4); },
    flip: function () { noise(.06, 0, .25); tone(1200, .05, 'sine', 0, .15); },
    match: function () { tone(784, .1, 'sine', 0, .45); tone(1175, .16, 'sine', .08, .45); },
    miss: function () { tone(330, .12, 'triangle', 0, .35, 250); },
    catch: function () { tone(1046, .07, 'sine', 0, .4); tone(1568, .09, 'sine', .05, .3); },
    star: function () { [1046, 1318, 1568, 2093].forEach(function (f, i) { tone(f, .08, 'sine', i * .045, .3); }); },
    bad: function () { tone(220, .25, 'sawtooth', 0, .25, 110); },
    tick: function () { tone(1500, .03, 'square', 0, .12); },
    vote: function () { tone(660, .08, 'sine', 0, .4); tone(990, .1, 'sine', .07, .35); },
    connect: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, .14, 'sine', i * .08, .35); }); },
    start: function () { tone(523, .12, 'square', 0, .18); tone(523, .12, 'square', .25, .18); tone(1046, .3, 'square', .5, .2); },
    win: function () { [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) { tone(f, .16, 'triangle', i * .1, .4); }); },
    lose: function () { [392, 349, 311, 262].forEach(function (f, i) { tone(f, .22, 'triangle', i * .16, .35); }); },
    boom: function () { noise(.5, 0, .7); tone(90, .5, 'sine', 0, .6, 40); },
    dice: function () { for (var i = 0; i < 6; i++) noise(.03, i * .06, .3); },
    whoosh: function () { noise(.25, 0, .25); },
    draw: function () { tone(300 + Math.random() * 300, .03, 'sine', 0, .05); }
  };
  function button() {
    var b = document.createElement('button'); b.className = 'mu-btn'; b.setAttribute('aria-label', 'Sound effects');
    var paint = function () { b.textContent = on ? '🔔' : '🔕'; };
    b.onclick = function () { window.SFX.set(!on); paint(); if (on) S.pop(); };
    paint(); document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', button); else button();

  window.SFX = {
    play: function (n) { if (!on || !S[n]) return; try { S[n](); } catch (e) {} },
    on: function () { return on; },
    set: function (v) { on = !!v; try { localStorage.setItem('cg_sfxOn', JSON.stringify(on)); } catch (e) {} }
  };
})();
