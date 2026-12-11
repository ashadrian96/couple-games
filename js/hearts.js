/* Heart Catcher — 30-second arcade game. The link carries a seed, so both players get the exact same falling pattern.
   Link: s = seed, sc = challenger score, n/a = challenger name/avatar. */
(function () {
  var W = 360, H = 480, TICKS = 30 * 60, BASKET_W = 64;
  var ITEMS = [
    { e: '💖', pts: 1, w: 60 }, { e: '💝', pts: 3, w: 18 }, { e: '⭐', pts: 5, w: 7 }, { e: '💔', pts: 0, w: 15, bad: true }
  ];
  var $ = function (id) { return document.getElementById(id); };
  var challenge = null, seed = 0, lastScore = 0;
  var sprites = {};

  function show(id) { ['setup', 'intro', 'stage', 'result'].forEach(function (x) { $(x).classList.toggle('hidden', x !== id); }); }

  function sprite(e, size) {
    var k = e + size; if (sprites[k]) return sprites[k];
    var c = document.createElement('canvas'); var d = Math.ceil(size * 1.3); c.width = c.height = d;
    var x = c.getContext('2d'); x.font = size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, d / 2, d / 2 + size * .05);
    return (sprites[k] = c);
  }

  function intro() {
    var h = CG.readHash();
    challenge = h.s ? { s: +h.s >>> 0, sc: +h.sc || 0, n: h.n || '?', a: h.a || '💖' } : null;
    seed = challenge ? challenge.s : (Math.random() * 4294967295) >>> 0;
    var tg = $('target');
    if (challenge) { tg.classList.remove('hidden'); tg.textContent = challenge.a + ' ' + CG.t('toBeat', { n: challenge.n, s: challenge.sc }); }
    else tg.classList.add('hidden');
    show('intro');
  }

  function play() {
    show('stage');
    var cv = $('game'), ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var p = CG.profile() || { av: '🐱' };
    var rand = CG.rng(seed);
    var items = [], tick = 0, score = 0, lives = 3, bx = W / 2, target = W / 2, keys = {}, pops = [];
    var acc = 0, last = performance.now(), running = true;

    function toX(ev) { var r = cv.getBoundingClientRect(); return (ev.clientX - r.left) / r.width * W; }
    cv.onpointerdown = cv.onpointermove = function (ev) { if (ev.type === 'pointermove' && ev.buttons === 0 && ev.pointerType === 'mouse') return; target = toX(ev); ev.preventDefault(); };
    var kd = function (e) { keys[e.key] = true; }, ku = function (e) { keys[e.key] = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);

    function spawn() {
      // spawn chance ramps from ~1 per 0.6s to ~1 per 0.25s; uses ONLY the seeded rng so both players match
      var rate = 1 / 36 + (tick / TICKS) * (1 / 15 - 1 / 36);
      if (rand() < rate) {
        var roll = rand() * 100, it = ITEMS[0];
        for (var i = 0, s = 0; i < ITEMS.length; i++) { s += ITEMS[i].w; if (roll < s) { it = ITEMS[i]; break; } }
        items.push({ it: it, x: 24 + rand() * (W - 48), y: -20, v: 1.6 + rand() * 1.4 + (tick / TICKS) * 2.2, wob: rand() * 6.28 });
      }
    }
    function step() {
      tick++;
      if (keys.ArrowLeft) target = bx - 9; if (keys.ArrowRight) target = bx + 9;
      bx += (target - bx) * .35; bx = Math.max(BASKET_W / 2, Math.min(W - BASKET_W / 2, bx));
      spawn();
      for (var i = items.length - 1; i >= 0; i--) {
        var o = items[i]; o.y += o.v;
        if (o.y > H - 70 && o.y < H - 30 && Math.abs(o.x - bx) < BASKET_W / 2 + 6) {
          items.splice(i, 1);
          if (o.it.bad) { SFX.play('bad'); lives--; pops.push({ x: o.x, y: o.y, t: 40, txt: '💔' }); if (navigator.vibrate) navigator.vibrate(80); }
          else { SFX.play(o.it.pts >= 5 ? 'star' : 'catch'); score += o.it.pts; pops.push({ x: o.x, y: o.y, t: 40, txt: '+' + o.it.pts }); }
        } else if (o.y > H + 30) items.splice(i, 1);
      }
      for (var j = pops.length - 1; j >= 0; j--) { pops[j].t--; pops[j].y -= .8; if (pops[j].t <= 0) pops.splice(j, 1); }
      if (tick >= TICKS || lives <= 0) end();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#ffe1ec'; ctx.beginPath(); ctx.ellipse(W / 2, H + 30, W * .8, 60, 0, 0, 6.29); ctx.fill();
      items.forEach(function (o) { var s = sprite(o.it.e, 34); ctx.drawImage(s, o.x - s.width / 2 + Math.sin(o.y / 25 + o.wob) * 3, o.y - s.height / 2); });
      var bk = sprite('🧺', 54), av = sprite(p.av, 34);
      ctx.drawImage(av, bx - av.width / 2, H - 92); ctx.drawImage(bk, bx - bk.width / 2, H - 70);
      ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
      pops.forEach(function (q) { ctx.globalAlpha = q.t / 40; ctx.fillStyle = '#f0628f'; ctx.fillText(q.txt, q.x, q.y); }); ctx.globalAlpha = 1;
      $('sc').textContent = score; $('tm').textContent = Math.max(0, Math.ceil((TICKS - tick) / 60));
      $('lv').textContent = '❤️'.repeat(Math.max(lives, 0)) + '🤍'.repeat(3 - Math.max(lives, 0));
    }
    function loop(now) {
      if (!running) return;
      acc += Math.min(now - last, 100); last = now;
      while (acc >= 1000 / 60 && running) { step(); acc -= 1000 / 60; }
      draw(); if (running) requestAnimationFrame(loop);
    }
    function end() {
      running = false; window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
      lastScore = score; setTimeout(result, 300);
    }
    // test hook: lets the automated check fast-forward the game
    window.__hcFinish = function (s) { score = s; end(); };
    requestAnimationFrame(loop);
  }

  function result() {
    show('result');
    var big = $('rbig'), sub = $('rsub');
    sub.textContent = CG.t('yourScore', { s: lastScore });
    var best = CG.LS.get('hcBest', 0); if (lastScore > best) CG.LS.set('hcBest', lastScore);
    if (challenge) {
      if (lastScore > challenge.sc) { big.textContent = CG.t('youWon', { n: challenge.n }); CG.confetti(45); SFX.play('win'); }
      else if (lastScore < challenge.sc) { big.textContent = CG.t('youLost', { n: challenge.n }); SFX.play('lose'); }
      else { big.textContent = CG.t('tie'); CG.confetti(20); }
    } else { big.textContent = '💖 ' + lastScore; SFX.play('win'); if (lastScore > best) CG.confetti(25); }
  }

  function sendChallenge() {
    var p = CG.profile() || { name: '?', av: '💖' };
    CG.share(CG.buildUrl({ s: seed, sc: lastScore, n: p.name, a: p.av }), '💖 ' + CG.t('toBeat', { n: p.name, s: lastScore }));
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('go').onclick = play;
    $('send').onclick = sendChallenge;
    $('again').onclick = play;
    var start = function () { intro(); };
    if (CG.profile()) start(); else { show('setup'); CG.profileForm($('setup'), start); }
  });
  window.addEventListener('hashchange', intro);
  document.addEventListener('langchange', function () { if (!$('intro').classList.contains('hidden')) intro(); });
})();
