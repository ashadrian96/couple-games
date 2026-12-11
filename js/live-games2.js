/* 15 more live games (same toolkit `A` as live-games.js). */
(function () {
  var zh = function () { return CG.lang() === 'zh'; };
  var L = function (en, cn) { return zh() ? cn : en; };
  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function shuffled(arr, rand) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function ri(rand, n) { return Math.floor(rand() * n); }
  function waitTxt(A) { return L('Waiting for ' + A.them.name + '…', '等 ' + A.them.name + '…'); }

  /* Score duel: both play at the same time, then compare. better = 'high' | 'low'. fmt(v) formats a score. */
  function duel(A, better, fmt) {
    var mine = null, theirs = null, prog = null, note = h('div', 'small-note');
    fmt = fmt || function (v) { return v; };
    function paint() { note.textContent = A.them.av + ' ' + A.them.name + ': ' + (theirs !== null ? fmt(theirs) + ' ✅' : prog !== null ? prog : '…'); }
    function check() {
      paint(); if (mine === null) return;
      if (theirs === null) { A.status(waitTxt(A)); return; }
      var w = mine === theirs ? 'draw' : (better === 'high' ? mine > theirs : mine < theirs) ? 'me' : 'them';
      A.finish(w, A.me.av + ' ' + fmt(mine) + '  ·  ' + A.them.av + ' ' + fmt(theirs));
    }
    paint();
    return {
      note: note,
      progress: function (p) { A.send({ prog: p }); },
      done: function (v) { if (mine !== null) return; mine = v; A.send({ fin: v }); check(); },
      onMsg: function (d) { if (d.prog !== undefined) { prog = d.prog; paint(); } if (d.fin !== undefined) { theirs = d.fin; check(); } },
      isDone: function () { return mine !== null; }
    };
  }

  var G = {};

  /* 1 ─ Gomoku 五子棋 */
  G.gomoku = { icon: '⚫', bg: '#e3f1ff', name: { en: 'Five in a Row', zh: '五子棋' }, desc: { en: 'Get 5 in a line', zh: '五子连珠就赢' },
    make: function (A) {
      var N = 11, cells = Array(N * N).fill(0), n = 0;
      var g = h('div', 'gN'); g.style.gridTemplateColumns = 'repeat(' + N + ', 1fr)'; A.body.appendChild(g);
      var bs = cells.map(function (_, i) { var b = h('button'); b.onclick = function () { if (mine() && !cells[i] && !A.ended()) put(i, true); }; g.appendChild(b); return b; });
      function mine() { return (n % 2 === 0) === A.meFirst; }
      function line(i) {
        var p = cells[i], r = Math.floor(i / N), c = i % N;
        return [[0, 1], [1, 0], [1, 1], [1, -1]].some(function (d) {
          var cnt = 1;
          [1, -1].forEach(function (s) { for (var k = 1; k < 5; k++) { var rr = r + d[0] * k * s, cc = c + d[1] * k * s; if (rr < 0 || rr >= N || cc < 0 || cc >= N || cells[rr * N + cc] !== p) break; cnt++; } });
          return cnt >= 5;
        });
      }
      function put(i, me) {
        cells[i] = me ? 1 : 2; n++; bs[i].textContent = me ? '🩷' : '💛'; SFX.play('pop'); if (me) A.send({ i: i });
        bs.forEach(function (b) { b.classList.remove('last'); }); bs[i].classList.add('last');
        if (line(i)) return A.finish(me ? 'me' : 'them');
        if (n === N * N) return A.finish('draw');
        A.status(A.turnText(mine()) + '  ' + A.me.av + '🩷 · ' + A.them.av + '💛');
      }
      A.status(A.turnText(mine()) + '  ' + A.me.av + '🩷 · ' + A.them.av + '💛');
      return { onMsg: function (d) { if (!mine() && !cells[d.i]) put(d.i, false); } };
    } };

  /* 2 ─ Reversi 黑白棋 */
  G.reversi = { icon: '🔄', bg: '#fff1c9', name: { en: 'Flip Hearts', zh: '黑白棋' }, desc: { en: 'Reversi: trap and flip', zh: '夹住对方翻转' },
    make: function (A) {
      var N = 8, b = Array(N * N).fill(0), turn = 1;            // 1 = first player, 2 = second
      var meP = A.meFirst ? 1 : 2, ICON = { 1: '🩷', 2: '💛' };
      b[27] = b[36] = 2; b[28] = b[35] = 1;
      var g = h('div', 'gN rev'); g.style.gridTemplateColumns = 'repeat(8, 1fr)'; A.body.appendChild(g);
      var sc = h('div', 'small-note'); A.body.appendChild(sc);
      var bs = b.map(function (_, i) { var x = h('button'); x.onclick = function () { if (turn === meP && !A.ended() && flips(i, meP).length) move(i, true); }; g.appendChild(x); return x; });
      function flips(i, p) {
        if (b[i]) return [];
        var r = Math.floor(i / N), c = i % N, out = [];
        [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function (d) {
          var run = [], rr = r + d[0], cc = c + d[1];
          while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === 3 - p) { run.push(rr * N + cc); rr += d[0]; cc += d[1]; }
          if (run.length && rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === p) out = out.concat(run);
        });
        return out;
      }
      function canMove(p) { for (var i = 0; i < N * N; i++) if (flips(i, p).length) return true; return false; }
      function move(i, me) {
        var f = flips(i, turn); b[i] = turn; f.forEach(function (k) { b[k] = turn; }); SFX.play(f.length > 2 ? 'match' : 'pop');
        if (me) A.send({ i: i });
        turn = 3 - turn;
        if (!canMove(turn)) { turn = 3 - turn; if (!canMove(turn)) return draw(true); CG.toast(L('No moves, pass!', '没地方下，跳过！')); }
        draw(false);
      }
      function draw(over) {
        var cm = 0, ct = 0;
        bs.forEach(function (x, i) { x.textContent = b[i] ? ICON[b[i]] : ''; x.classList.toggle('hint', !over && turn === meP && !b[i] && flips(i, meP).length > 0); if (b[i] === meP) cm++; else if (b[i]) ct++; });
        sc.textContent = A.me.av + ICON[meP] + ' ' + cm + '  ·  ' + A.them.av + ICON[3 - meP] + ' ' + ct;
        if (over) return A.finish(cm > ct ? 'me' : cm < ct ? 'them' : 'draw', cm + ' : ' + ct);
        A.status(A.turnText(turn === meP));
      }
      draw(false);
      return { onMsg: function (d) { if (turn !== meP && flips(d.i, turn).length) move(d.i, false); } };
    } };

  /* 3 ─ Copy Cat (Simon) */
  G.simon = { icon: '🐾', bg: '#ffe1ec', name: { en: 'Copy Cat', zh: '模仿喵' }, desc: { en: 'Repeat the growing pattern', zh: '记住越来越长的顺序' },
    make: function (A) {
      var P = ['🐱', '🐰', '🐻', '🐼'], seq = []; for (var i = 0; i < 40; i++) seq.push(ri(A.rand, 4));
      var D = duel(A, 'high', function (v) { return v + ' ' + L('steps', '步'); });
      var pad = h('div', 'pads'); A.body.appendChild(pad); A.body.appendChild(D.note);
      var lvl = 1, pos = 0, input = false;
      var bs = P.map(function (p, i) { var b = h('button', 'pad p' + i, p); b.onclick = function () { if (!input) return; flash(i); if (seq[pos] === i) { pos++; if (pos === lvl) { input = false; SFX.play('match'); lvl++; D.progress(lvl - 1); setTimeout(show, 700); } } else { input = false; SFX.play('bad'); A.status(L('Oops!', '错啦！')); D.done(lvl - 1); } }; pad.appendChild(b); return b; });
      function flash(i) { bs[i].classList.add('lit'); SFX.play('tick'); setTimeout(function () { bs[i].classList.remove('lit'); }, 280); }
      function show() {
        if (A.ended()) return;
        A.status(L('Watch… ', '看好… ') + lvl); var k = 0;
        var iv = setInterval(function () { if (k >= lvl) { clearInterval(iv); pos = 0; input = true; A.status(L('Your turn! Repeat ', '轮到你！重复 ') + lvl); return; } flash(seq[k++]); }, Math.max(330, 620 - lvl * 15));
      }
      setTimeout(show, 900);
      return { onMsg: D.onMsg };
    } };

  /* 4 ─ Quick Maths */
  G.math = { icon: '➕', bg: '#e3f1ff', name: { en: 'Quick Maths', zh: '口算比赛' }, desc: { en: '40 seconds, most right wins', zh: '40秒，答对最多赢' },
    make: function (A) {
      var Q = []; for (var i = 0; i < 80; i++) {
        var t = ri(A.rand, 3), a, b, ans, s;
        if (t === 0) { a = 2 + ri(A.rand, 40); b = 2 + ri(A.rand, 40); ans = a + b; s = a + ' + ' + b; }
        else if (t === 1) { a = 10 + ri(A.rand, 50); b = 1 + ri(A.rand, a - 1); ans = a - b; s = a + ' − ' + b; }
        else { a = 2 + ri(A.rand, 11); b = 2 + ri(A.rand, 9); ans = a * b; s = a + ' × ' + b; }
        var opts = [ans]; while (opts.length < 4) { var o = ans + (ri(A.rand, 2) ? 1 : -1) * (1 + ri(A.rand, 10)); if (o >= 0 && opts.indexOf(o) < 0) opts.push(o); }
        Q.push({ s: s, ans: ans, opts: shuffled(opts, A.rand) });
      }
      var D = duel(A, 'high'), q = 0, score = 0, left = 40, lock = false;
      var big = h('div', 'qbig'); var ob = h('div', 'opts'); var tm = h('div', 'small-note');
      A.body.appendChild(tm); A.body.appendChild(big); A.body.appendChild(ob); A.body.appendChild(D.note);
      function show() { var x = Q[q % Q.length]; big.textContent = x.s + ' = ?'; ob.innerHTML = '';
        x.opts.forEach(function (o) { var b = h('button', '', o); b.onclick = function () { if (lock || D.isDone()) return;
          if (o === x.ans) { score++; SFX.play('catch'); q++; D.progress(score); show(); } else { SFX.play('bad'); lock = true; b.disabled = true; setTimeout(function () { lock = false; }, 800); } paint(); }; ob.appendChild(b); }); }
      function paint() { tm.textContent = '⏱ ' + left + 's  ·  ✅ ' + score; }
      var iv = setInterval(function () { left--; paint(); if (left <= 0) { clearInterval(iv); ob.innerHTML = ''; big.textContent = '✅ ' + score; D.done(score); } }, 1000);
      A.status(L('Tap the right answer!', '点正确答案！')); show(); paint();
      return { onMsg: D.onMsg, stop: function () { clearInterval(iv); } };
    } };

  /* 5 ─ Pixel Together (co-op drawing) */
  var PROMPTS = [['a cat', '一只猫'], ['a heart', '一颗爱心'], ['a flower', '一朵花'], ['a house', '一座房子'], ['us two', '我们俩'], ['a cake', '一个蛋糕'], ['a rainbow', '彩虹'], ['a fish', '一条鱼'], ['our favourite food', '我们最爱的食物'], ['a star', '星星']];
  G.pixel = { icon: '🖼️', bg: '#fff1c9', name: { en: 'Pixel Together', zh: '一起画像素画' }, desc: { en: 'Paint one picture together', zh: '一起完成一幅画' },
    make: function (A) {
      var N = 12, COLORS = ['#ffffff', '#4a3b47', '#ff8fb1', '#ffd66b', '#8fc8ff', '#8fe3b0', '#c9a7ff', '#ff6b5b'], col = 2, grid = Array(N * N).fill(0);
      var p = PROMPTS[ri(A.rand, PROMPTS.length)], left = 120, doneMe = false, doneThem = false;
      var w = h('div', 'word', '🎨 ' + L('Draw: ', '画：') + (zh() ? p[1] : p[0])); A.body.appendChild(w);
      var g = h('div', 'pix'); g.style.gridTemplateColumns = 'repeat(' + N + ', 1fr)'; A.body.appendChild(g);
      var pens = h('div', 'pens'); A.body.appendChild(pens);
      var fin = h('button', 'btn', '✓ ' + L('We’re done', '画好啦')); fin.style.margin = '10px auto 0'; fin.style.display = 'flex'; A.body.appendChild(fin);
      var down = false;
      var cells = grid.map(function (_, i) { var c = h('div'); c.onpointerdown = function (e) { e.preventDefault(); down = true; paint(i, col, true); }; c.onpointerenter = function () { if (down) paint(i, col, true); }; g.appendChild(c); return c; });
      document.addEventListener('pointerup', function () { down = false; });
      g.addEventListener('pointermove', function (e) { if (!down) return; var el = document.elementFromPoint(e.clientX, e.clientY); var i = cells.indexOf(el); if (i >= 0) paint(i, col, true); });
      COLORS.forEach(function (c, i) { var b = h('button'); b.style.background = c; if (i === col) b.className = 'on'; b.onclick = function () { col = i; [].forEach.call(pens.children, function (x) { x.classList.toggle('on', x === b); }); }; pens.appendChild(b); });
      function paint(i, c, me) { if (A.ended() || grid[i] === c) return; grid[i] = c; cells[i].style.background = COLORS[c]; if (me) { A.send({ i: i, c: c }); if (Math.random() < .3) SFX.play('draw'); } }
      fin.onclick = function () { if (doneMe) return; doneMe = true; fin.disabled = true; A.send({ done: 1 }); check(); };
      var iv = setInterval(function () { left--; check(); if (left <= 0) { clearInterval(iv); A.finish('team', L('Our masterpiece! 🖼️ Screenshot it!', '我们的大作！🖼️ 截图留念！')); } }, 1000);
      function check() {
        if (A.ended()) return;
        if (doneMe && doneThem) { clearInterval(iv); return A.finish('team', L('Our masterpiece! 🖼️ Screenshot it!', '我们的大作！🖼️ 截图留念！')); }
        A.status('⏱ ' + left + 's  ·  ' + (doneMe ? waitTxt(A) : doneThem ? A.them.name + L(' is done ✓', ' 画好了 ✓') : L('Paint together!', '一起画！')));
      }
      check();
      return { onMsg: function (d) { if (d.i !== undefined) paint(d.i, d.c, false); if (d.done) { doneThem = true; check(); } }, stop: function () { clearInterval(iv); } };
    } };

  /* 6 ─ Whack-a-Bunny */
  G.whack = { icon: '🔨', bg: '#ffe1ec', name: { en: 'Whack-a-Bunny', zh: '打地鼠' }, desc: { en: 'Same bunnies for both, 30s', zh: '同样的兔子，30秒' },
    make: function (A) {
      var DUR = 30000, ev = [], tcur = 600;
      while (tcur < DUR - 400) { var r = A.rand(); ev.push({ at: tcur, hole: ri(A.rand, 9), k: r < .12 ? 'gold' : r < .27 ? 'bee' : 'bun', life: 1000 - Math.min(450, tcur / 70) }); tcur += 480 + ri(A.rand, 420) - Math.min(250, tcur / 120); }
      var D = duel(A, 'high'), score = 0, t0 = 0, iv = null, active = {}, holes = [];
      var hud = h('div', 'small-note'); A.body.appendChild(hud);
      var g = h('div', 'g3 holes'); A.body.appendChild(g); A.body.appendChild(D.note);
      for (var i = 0; i < 9; i++) (function (i) { var b = h('button'); b.onpointerdown = function (e) { e.preventDefault(); var a = active[i]; if (!a || D.isDone()) return; delete active[i];
        var pts = a.k === 'gold' ? 3 : a.k === 'bee' ? -2 : 1; score += pts; SFX.play(pts > 0 ? (pts > 1 ? 'star' : 'catch') : 'bad'); b.textContent = pts > 0 ? '💥' : '😵'; D.progress(score); }; g.appendChild(b); holes.push(b); })(i);
      var next = 0;
      t0 = performance.now();
      iv = setInterval(function () {
        var t = performance.now() - t0;
        while (next < ev.length && ev[next].at <= t) { var e = ev[next++]; active[e.hole] = { k: e.k, until: t + e.life }; holes[e.hole].textContent = e.k === 'gold' ? '🐹' : e.k === 'bee' ? '🐝' : '🐰'; }
        Object.keys(active).forEach(function (k) { if (active[k].until <= t) { delete active[k]; holes[k].textContent = ''; } });
        holes.forEach(function (b, i) { if (!active[i] && b.textContent && b.textContent !== '💥' && b.textContent !== '😵') b.textContent = ''; });
        hud.textContent = '⏱ ' + Math.max(0, Math.ceil((DUR - t) / 1000)) + 's  ·  ' + L('Score ', '分数 ') + score;
        if (t >= DUR) { clearInterval(iv); holes.forEach(function (b) { b.textContent = ''; }); D.done(score); }
      }, 50);
      var iv2 = setInterval(function () { holes.forEach(function (b, i) { if (!active[i] && (b.textContent === '💥' || b.textContent === '😵')) b.textContent = ''; }); }, 400);
      A.status('🐰 +1 · 🐹 +3 · 🐝 −2');
      return { onMsg: D.onMsg, stop: function () { clearInterval(iv); clearInterval(iv2); } };
    } };

  /* 7 ─ Tower Stack */
  G.stack = { icon: '🧁', bg: '#fff1c9', name: { en: 'Cake Tower', zh: '叠蛋糕' }, desc: { en: 'Stack layers as high as you can', zh: '叠得越高越好' },
    make: function (A) {
      var W = 320, H = 440, LH = 22, D = duel(A, 'high', function (v) { return v + ' ' + L('layers', '层'); });
      var cv = h('canvas', 'stackcv'); cv.width = W * 2; cv.height = H * 2; A.body.appendChild(cv); A.body.appendChild(D.note);
      var ctx = cv.getContext('2d'); ctx.scale(2, 2);
      if (!ctx.roundRect) ctx.roundRect = function (x, y, w, hh) { this.rect(x, y, w, hh); };
      var COL = ['#ff8fb1', '#ffd66b', '#8fc8ff', '#8fe3b0', '#c9a7ff', '#ffb38f'];
      var stack = [{ x: 80, w: 160 }], cur = { x: 0, w: 160, dir: 1 }, speed = 2.2, over = false, raf;
      function y(i) { var top = Math.max(0, stack.length - 14); return H - 20 - (i - top + 1) * LH; }
      function draw() {
        ctx.clearRect(0, 0, W, H);
        var top = Math.max(0, stack.length - 14);
        for (var i = top; i < stack.length; i++) { ctx.fillStyle = COL[i % COL.length]; ctx.beginPath(); ctx.roundRect(stack[i].x, y(i), stack[i].w, LH - 3, 6); ctx.fill(); }
        if (!over) { ctx.fillStyle = COL[stack.length % COL.length]; ctx.beginPath(); ctx.roundRect(cur.x, y(stack.length), cur.w, LH - 3, 6); ctx.fill(); }
        ctx.font = 'bold 22px sans-serif'; ctx.fillStyle = '#4a3b47'; ctx.textAlign = 'center'; ctx.fillText(stack.length - 1 + (stack.length - 1 ? ' 🍰' : ''), W / 2, 30);
      }
      function loop() { if (over) return; cur.x += cur.dir * speed; if (cur.x < -cur.w * .4 || cur.x + cur.w > W + cur.w * .4) cur.dir *= -1; draw(); raf = requestAnimationFrame(loop); }
      cv.onpointerdown = function (e) { e.preventDefault(); if (over) return;
        var last = stack[stack.length - 1], l = Math.max(last.x, cur.x), r = Math.min(last.x + last.w, cur.x + cur.w);
        if (r - l <= 2) { over = true; SFX.play('bad'); draw(); A.status(L('Topple! ', '倒啦！') + (stack.length - 1)); D.done(stack.length - 1); return; }
        if (Math.abs(cur.x - last.x) < 4) { l = last.x; r = last.x + last.w; SFX.play('star'); } else SFX.play('pop');
        stack.push({ x: l, w: r - l }); cur = { x: stack.length % 2 ? -(r - l) * .4 : W - (r - l) * .6, w: r - l, dir: stack.length % 2 ? 1 : -1 }; speed = Math.min(6, speed + .18); D.progress(stack.length - 1);
      };
      A.status(L('Tap to drop each layer!', '点一下放下一层！')); loop();
      return { onMsg: D.onMsg, stop: function () { over = true; cancelAnimationFrame(raf); } };
    } };

  /* 8 ─ Higher or Lower */
  G.hilo = { icon: '🃏', bg: '#e3f1ff', name: { en: 'Higher or Lower', zh: '比大小' }, desc: { en: 'Guess the next card, first to 5', zh: '猜下一张，先得5分' },
    make: function (A) {
      var SU = ['♥️', '♦️', '♣️', '♠️'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], deck = [];
      SU.forEach(function (s) { RK.forEach(function (r, v) { deck.push({ s: s, r: r, v: v }); }); }); deck = shuffled(deck, A.rand);
      var k = 0, myTurn = A.meFirst, sc = { me: 0, them: 0 }, busy = false;
      var card = h('div', 'pcard'); A.body.appendChild(card);
      var row = h('div', 'row'); var hi = h('button', 'btn', '⬆️ ' + L('Higher', '大')), lo = h('button', 'btn blue', '⬇️ ' + L('Lower', '小'));
      row.appendChild(hi); row.appendChild(lo); A.body.appendChild(row);
      var note = h('div', 'small-note'); A.body.appendChild(note);
      hi.onclick = function () { go('hi', true); }; lo.onclick = function () { go('lo', true); };
      function show() { var c = deck[k]; card.textContent = c.r + c.s; card.classList.toggle('red', c.s === '♥️' || c.s === '♦️'); note.textContent = A.me.av + ' ' + sc.me + '  ·  ' + A.them.av + ' ' + sc.them; hi.disabled = lo.disabled = !myTurn || busy; if (!A.ended()) A.status(A.turnText(myTurn)); }
      function go(g, me) {
        if (busy || A.ended() || (me && !myTurn)) return;
        if (me) A.send({ g: g });
        if (k >= deck.length - 2) deck = deck.concat(shuffled(deck.slice(0, 52), A.rand));
        busy = true; var a = deck[k], b = deck[k + 1]; k++;
        var ok = b.v === a.v ? null : (g === 'hi') === (b.v > a.v);
        card.classList.add('flipc'); SFX.play('flip');
        setTimeout(function () {
          card.classList.remove('flipc');
          if (ok === true) { sc[me ? 'me' : 'them']++; SFX.play('match'); } else if (ok === false) SFX.play('miss');
          busy = false; myTurn = !myTurn; show();
          if (sc.me === 5 || sc.them === 5) A.finish(sc.me === 5 ? 'me' : 'them', sc.me + ' : ' + sc.them);
        }, 450);
      }
      show();
      return { onMsg: function (d) { if (!myTurn) go(d.g, false); } };
    } };

  /* 9 ─ Last Candy (Nim) */
  G.candy = { icon: '🍬', bg: '#ffe1ec', name: { en: 'Last Candy', zh: '别拿最后一颗糖' }, desc: { en: 'Take 1–3, don’t take the last!', zh: '每次拿1-3颗，别拿最后一颗！' },
    make: function (A) {
      var left = 17 + ri(A.rand, 8), myTurn = A.meFirst;
      var jar = h('div', 'jar'); A.body.appendChild(jar);
      var row = h('div', 'row'); A.body.appendChild(row);
      var log = h('div', 'small-note'); A.body.appendChild(log);
      [1, 2, 3].forEach(function (n) { var b = h('button', 'btn', L('Take ', '拿 ') + n); b.onclick = function () { if (myTurn && !A.ended() && n <= left) take(n, true); }; row.appendChild(b); });
      function take(n, me) {
        left -= n; SFX.play('pop'); if (me) A.send({ n: n });
        log.textContent = (me ? A.me.av : A.them.av) + ' −' + n;
        if (left <= 0) { draw(); return A.finish(me ? 'them' : 'me', L('took the last candy 🍬', '拿了最后一颗糖 🍬')); }
        myTurn = !me; draw();
      }
      function draw() { jar.textContent = '🍬'.repeat(Math.max(left, 0)); [].forEach.call(row.children, function (b, i) { b.disabled = !myTurn || i + 1 > left; }); if (!A.ended()) A.status(A.turnText(myTurn) + ' · ' + left + ' 🍬'); }
      draw();
      return { onMsg: function (d) { if (!myTurn) take(d.n, false); } };
    } };

  /* 10 ─ Mini Sudoku 4×4 race */
  G.sudoku = { icon: '🔢', bg: '#e3f1ff', name: { en: 'Fruit Sudoku', zh: '水果数独' }, desc: { en: '4×4 race, fastest wins', zh: '4×4 比速度' },
    make: function (A) {
      var S = ['🍓', '🍋', '🫐', '🍏'], base = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]];
      var sym = shuffled([0, 1, 2, 3], A.rand), sol = base.map(function (r) { return r.map(function (v) { return sym[v]; }); });
      if (ri(A.rand, 2)) sol = [sol[1], sol[0], sol[2], sol[3]]; if (ri(A.rand, 2)) sol = [sol[2], sol[3], sol[0], sol[1]];
      if (ri(A.rand, 2)) sol = sol.map(function (r) { return [r[1], r[0], r[2], r[3]]; }); if (ri(A.rand, 2)) sol = sol.map(function (r, i) { return sol.map(function (x) { return x[i]; }); });
      var hide = shuffled([].concat.apply([], [0, 1, 2, 3].map(function (r) { return [0, 1, 2, 3].map(function (c) { return r * 4 + c; }); })), A.rand).slice(0, 9);
      var val = [], given = []; for (var i = 0; i < 16; i++) { var gv = hide.indexOf(i) < 0; given.push(gv); val.push(gv ? sol[Math.floor(i / 4)][i % 4] : -1); }
      var D = duel(A, 'low', function (v) { return (v / 1000).toFixed(1) + 's'; }), t0 = performance.now(), sel = -1;
      var g = h('div', 'sudo'); A.body.appendChild(g);
      var pick = h('div', 'rps'); A.body.appendChild(pick); A.body.appendChild(D.note);
      var cells = val.map(function (v, i) { var c = h('button', given[i] ? 'given' : ''); c.onclick = function () { if (given[i] || D.isDone()) return; sel = i; draw(); }; g.appendChild(c); return c; });
      S.forEach(function (s, k) { var b = h('button', '', s); b.onclick = function () { if (sel < 0 || D.isDone()) return; val[sel] = k; SFX.play('pop'); check(); draw(); }; pick.appendChild(b); });
      function ok() { for (var i = 0; i < 4; i++) { var r = {}, c = {}, bx = {}; for (var j = 0; j < 4; j++) { var a = val[i * 4 + j], b2 = val[j * 4 + i], q = val[(Math.floor(i / 2) * 2 + Math.floor(j / 2)) * 4 + (i % 2) * 2 + j % 2];
        if (a < 0 || r[a] || c[b2] || bx[q]) return false; r[a] = c[b2] = bx[q] = 1; } } return true; }
      function check() { var filled = val.filter(function (v) { return v >= 0; }).length; D.progress(filled + '/16'); if (filled === 16 && ok()) { SFX.play('win'); A.status('✅ ' + ((performance.now() - t0) / 1000).toFixed(1) + 's'); D.done(Math.round(performance.now() - t0)); } else if (filled === 16) { A.status(L('Something clashes, check rows/columns/boxes', '有重复，检查行/列/宫')); SFX.play('miss'); } }
      function draw() { cells.forEach(function (c, i) { c.textContent = val[i] >= 0 ? S[val[i]] : ''; c.classList.toggle('sel', i === sel); }); }
      A.status(L('Each row, column and 2×2 box has all 4 fruits', '每行、每列、每个2×2宫都有4种水果')); draw();
      return { onMsg: D.onMsg };
    } };

  /* 11 ─ Color Trick (Stroop) */
  G.color = { icon: '🌈', bg: '#fff1c9', name: { en: 'Color Trick', zh: '颜色陷阱' }, desc: { en: 'Tap the INK colour, not the word', zh: '点字的颜色，不是字的意思' },
    make: function (A) {
      var C = [['#f0628f', 'PINK', '粉'], ['#3a8ee6', 'BLUE', '蓝'], ['#2fb35b', 'GREEN', '绿'], ['#f5b800', 'YELLOW', '黄']];
      var seq = []; for (var i = 0; i < 120; i++) { var w = ri(A.rand, 4), c = ri(A.rand, 4); if (A.rand() < .7 && c === w) c = (c + 1) % 4; seq.push([w, c]); }
      var D = duel(A, 'high'), k = 0, score = 0, left = 30;
      var tm = h('div', 'small-note'), big = h('div', 'stroop'), row = h('div', 'colbtns');
      A.body.appendChild(tm); A.body.appendChild(big); A.body.appendChild(row); A.body.appendChild(D.note);
      C.forEach(function (c, i) { var b = h('button'); b.style.background = c[0]; b.onclick = function () { if (D.isDone()) return; if (seq[k][1] === i) { score++; SFX.play('catch'); } else { score = Math.max(0, score - 1); SFX.play('bad'); } k++; D.progress(score); show(); }; row.appendChild(b); });
      function show() { var q = seq[k % seq.length]; big.textContent = zh() ? C[q[0]][2] : C[q[0]][1]; big.style.color = C[q[1]][0]; tm.textContent = '⏱ ' + left + 's  ·  ✅ ' + score; }
      var iv = setInterval(function () { left--; show(); if (left <= 0) { clearInterval(iv); big.textContent = '✅ ' + score; big.style.color = '#4a3b47'; D.done(score); } }, 1000);
      A.status(L('Right +1 · wrong −1', '对 +1 · 错 −1')); show();
      return { onMsg: D.onMsg, stop: function () { clearInterval(iv); } };
    } };

  /* 12 ─ Slide Puzzle race */
  G.slide = { icon: '🧩', bg: '#ffe1ec', name: { en: 'Slide Puzzle', zh: '数字华容道' }, desc: { en: 'Same shuffle, fastest wins', zh: '同样的打乱，最快的赢' },
    make: function (A) {
      var b = [1, 2, 3, 4, 5, 6, 7, 8, 0], e = 8, prev = -1;
      for (var s = 0; s < 120; s++) { var nb = [e - 3, e + 3, e % 3 ? e - 1 : -1, e % 3 < 2 ? e + 1 : -1].filter(function (x) { return x >= 0 && x < 9 && x !== prev; }); var m = nb[ri(A.rand, nb.length)]; b[e] = b[m]; b[m] = 0; prev = e; e = m; }
      var D = duel(A, 'low', function (v) { return (v / 1000).toFixed(1) + 's'; }), t0 = performance.now(), moves = 0;
      var g = h('div', 'g3 slide'); A.body.appendChild(g); A.body.appendChild(D.note);
      var bs = b.map(function (_, i) { var x = h('button'); x.onclick = function () { if (D.isDone()) return; var z = b.indexOf(0);
        if ((Math.abs(z - i) === 3) || (Math.abs(z - i) === 1 && Math.floor(z / 3) === Math.floor(i / 3))) { b[z] = b[i]; b[i] = 0; moves++; SFX.play('tick'); draw();
          if (b.join() === '1,2,3,4,5,6,7,8,0') { SFX.play('win'); D.done(Math.round(performance.now() - t0)); } else if (moves % 5 === 0) D.progress(moves + L(' moves', ' 步')); } }; g.appendChild(x); return x; });
      function draw() { bs.forEach(function (x, i) { x.textContent = b[i] || ''; x.classList.toggle('empty', !b[i]); }); if (!D.isDone()) A.status(L('Order 1–8! Moves: ', '排成1–8！步数：') + moves); }
      draw();
      return { onMsg: D.onMsg };
    } };

  /* 13 ─ Emoji Flash */
  G.flash = { icon: '⚡', bg: '#e3f1ff', name: { en: 'Emoji Flash', zh: '闪现记忆' }, desc: { en: 'Remember what flashed by', zh: '记住闪过的表情' },
    make: function (A) {
      var POOL = ['🐱', '🐰', '🐻', '🐼', '🐧', '🦊', '🐨', '🐹', '🐥', '🦄', '🍓', '🍑', '🧁', '🍩', '🌸', '🍀', '⭐', '🌙', '🎀', '🎈', '🧸', '🍰', '🐳', '🦋', '🍉', '🥟'];
      var R = 4, rounds = []; for (var i = 0; i < R; i++) { var p = shuffled(POOL, A.rand).slice(0, 12); rounds.push({ show: p.slice(0, 5 + i), opts: shuffled(p, A.rand) }); }
      var D = duel(A, 'high'), r = 0, score = 0, picked = {};
      var box = h('div', 'flashbox'); A.body.appendChild(box);
      var btn = h('button', 'btn', '✓ ' + L('Check', '确定')); btn.style.margin = '12px auto 0'; btn.style.display = 'flex'; A.body.appendChild(btn); A.body.appendChild(D.note);
      function round() {
        if (r >= R) { box.textContent = '⭐ ' + score; btn.classList.add('hidden'); return D.done(score); }
        var q = rounds[r]; picked = {}; btn.classList.add('hidden'); box.className = 'flashbox show'; box.textContent = q.show.join(' ');
        A.status(L('Memorise! ', '记住！') + (r + 1) + '/' + R); SFX.play('whoosh');
        setTimeout(function () {
          box.className = 'flashbox g4'; box.textContent = '';
          q.opts.forEach(function (o) { var b = h('button', '', o); b.onclick = function () { if (picked[o]) delete picked[o]; else picked[o] = 1; b.classList.toggle('sel', !!picked[o]); SFX.play('tick'); }; box.appendChild(b); });
          btn.classList.remove('hidden'); A.status(L('Pick the ', '选出 ') + q.show.length + L(' you saw', ' 个你看到的'));
        }, 2200 + r * 400);
      }
      btn.onclick = function () { var q = rounds[r], got = 0; Object.keys(picked).forEach(function (o) { got += q.show.indexOf(o) >= 0 ? 1 : -1; }); score += Math.max(0, got);
        [].forEach.call(box.children, function (b) { if (q.show.indexOf(b.textContent) >= 0) b.classList.add('ans'); }); SFX.play(got >= q.show.length ? 'match' : 'pop'); r++; D.progress(score); btn.classList.add('hidden'); setTimeout(round, 1300); };
      setTimeout(round, 600);
      return { onMsg: D.onMsg };
    } };

  /* 14 ─ Love Lock (Mastermind) */
  G.lock = { icon: '🔐', bg: '#fff1c9', name: { en: 'Love Lock', zh: '爱心密码锁' }, desc: { en: 'Crack their 4-fruit code', zh: '破解对方的4位水果密码' },
    make: function (A) {
      var F = ['🍓', '🍋', '🫐', '🍏', '🍑', '🍇'], code = [], ready = false, theyReady = false, myTurn = A.meFirst, cur = [], hist = [], tries = { me: 0, them: 0 }, MAX = 10;
      var info = h('div', 'small-note'); A.body.appendChild(info);
      var slots = h('div', 'slots'); A.body.appendChild(slots);
      var pal = h('div', 'rps fr'); A.body.appendChild(pal);
      var act = h('div', 'row'); var del = h('button', 'btn ghost small', '⌫'), ok = h('button', 'btn small', '✓'); act.appendChild(del); act.appendChild(ok); A.body.appendChild(act);
      var hl = h('div', 'hist'); A.body.appendChild(hl);
      F.forEach(function (f, i) { var b = h('button', '', f); b.onclick = function () { if (cur.length < 4 && canType()) { cur.push(i); SFX.play('tick'); draw(); } }; pal.appendChild(b); });
      del.onclick = function () { cur.pop(); draw(); };
      ok.onclick = function () {
        if (cur.length !== 4 || !canType()) return;
        if (!ready) { code = cur.slice(); ready = true; cur = []; A.send({ k: 'ready' }); SFX.play('vote'); }
        else { A.send({ k: 'g', g: cur.slice() }); hist.push({ g: cur.slice(), b: '…', w: '…' }); cur = []; myTurn = false; tries.me++; SFX.play('pop'); }
        draw();
      };
      function canType() { return !A.ended() && (!ready || (theyReady && myTurn)); }
      function score(g, c) { var b = 0, w = 0, cg = {}, cc = {}; g.forEach(function (x, i) { if (x === c[i]) b++; else { cg[x] = (cg[x] || 0) + 1; cc[c[i]] = (cc[c[i]] || 0) + 1; } }); Object.keys(cg).forEach(function (k) { w += Math.min(cg[k], cc[k] || 0); }); return { b: b, w: w }; }
      function draw() {
        slots.innerHTML = ''; for (var i = 0; i < 4; i++) slots.appendChild(h('span', '', cur[i] !== undefined ? F[cur[i]] : '·'));
        hl.innerHTML = ''; hist.slice().reverse().forEach(function (x) { var d = h('div'); d.textContent = x.g.map(function (k) { return F[k]; }).join('') + '   ' + (x.b === '…' ? '…' : '🟢'.repeat(x.b) + '🟡'.repeat(x.w) + (x.b + x.w ? '' : '✖️')); hl.appendChild(d); });
        info.textContent = ready ? '🔐 ' + L('My code: ', '我的密码：') + code.map(function (k) { return F[k]; }).join('') + '  ·  🟢 ' + L('right spot', '位置对') + ' 🟡 ' + L('wrong spot', '位置不对') : '';
        act.style.opacity = canType() ? 1 : .4;
        if (A.ended()) return;
        if (!ready) A.status(L('Set your secret 4-fruit code', '设置你的4位水果密码'));
        else if (!theyReady) A.status(waitTxt(A));
        else A.status(A.turnText(myTurn) + (myTurn ? L(' Guess their code', ' 猜对方的密码') : '') + ' (' + tries.me + '/' + MAX + ')');
      }
      draw();
      return { onMsg: function (d) {
        if (d.k === 'ready') theyReady = true;
        else if (d.k === 'g') { var s = score(d.g, code); tries.them++; A.send({ k: 'r', b: s.b, w: s.w }); myTurn = true; SFX.play(s.b === 4 ? 'bad' : 'tick');
          if (s.b === 4) { draw(); return A.finish('them', L('cracked your code', '破解了你的密码')); }
          if (tries.me >= MAX && tries.them >= MAX) { draw(); return A.finish('draw'); } }
        else if (d.k === 'r') { var x = hist[hist.length - 1]; x.b = d.b; x.w = d.w; SFX.play(d.b === 4 ? 'win' : d.b + d.w ? 'match' : 'miss');
          if (d.b === 4) { draw(); return A.finish('me', L('Cracked in ', '用了 ') + tries.me + L(' tries', ' 次破解')); }
          if (tries.me >= MAX && tries.them >= MAX) { draw(); return A.finish('draw'); } }
        draw();
      } };
    } };

  /* 15 ─ Sheep Count */
  G.sheep = { icon: '🐑', bg: '#e3f1ff', name: { en: 'Count the Sheep', zh: '数绵羊' }, desc: { en: 'Count 🐑 running past, closest wins', zh: '数跑过的🐑，最接近的赢' },
    make: function (A) {
      var R = 3, rounds = [];
      for (var r = 0; r < R; r++) { var list = [], t = 300; while (t < 7000) { var isS = A.rand() < .6; list.push({ at: t, e: isS ? '🐑' : ['🐐', '🐄', '🐖', '🐩', '🐏'][ri(A.rand, 5)], y: 30 + ri(A.rand, 220), v: 2.2 + A.rand() * 2.8 + r * .6 }); t += 220 + ri(A.rand, 420) - r * 40; }
        rounds.push({ list: list, n: list.filter(function (x) { return x.e === '🐑'; }).length }); }
      var D = duel(A, 'low', function (v) { return L('off by ', '差 ') + v; }), ri2 = 0, err = 0, guess = 0, raf;
      var cv = h('canvas', 'sheepcv'); cv.width = 720; cv.height = 560; A.body.appendChild(cv);
      var ctl = h('div', 'row hidden'); var minus = h('button', 'btn ghost', '−'), num = h('b', 'cnt', '0'), plus = h('button', 'btn ghost', '+'), okb = h('button', 'btn', '✓');
      [minus, num, plus, okb].forEach(function (x) { ctl.appendChild(x); }); A.body.appendChild(ctl); A.body.appendChild(D.note);
      var ctx = cv.getContext('2d'); ctx.scale(2, 2); ctx.textBaseline = 'middle';
      minus.onclick = function () { guess = Math.max(0, guess - 1); num.textContent = guess; }; plus.onclick = function () { guess++; num.textContent = guess; SFX.play('tick'); };
      okb.onclick = function () { var q = rounds[ri2]; err += Math.abs(guess - q.n); A.status('🐑 = ' + q.n + '  ·  ' + L('you said ', '你说 ') + guess); SFX.play(guess === q.n ? 'match' : 'pop'); ri2++; ctl.classList.add('hidden'); D.progress(ri2 + '/' + R); setTimeout(play, 1500); };
      function play() {
        if (ri2 >= R) { ctx.clearRect(0, 0, 360, 280); return D.done(err); }
        var q = rounds[ri2], t0 = performance.now(); guess = 0; num.textContent = 0; A.status(L('Count the 🐑! Round ', '数 🐑！第 ') + (ri2 + 1) + '/' + R);
        (function frame() {
          var t = performance.now() - t0; ctx.clearRect(0, 0, 360, 280); ctx.fillStyle = '#dff5e3'; ctx.fillRect(0, 230, 360, 50); ctx.font = '30px sans-serif';
          var alive = false;
          q.list.forEach(function (s) { if (t < s.at) { alive = true; return; } var x = 380 - (t - s.at) / 16 * s.v; if (x > -40) { alive = true; ctx.fillText(s.e, x, s.y); } });
          if (alive) raf = requestAnimationFrame(frame); else { ctx.font = 'bold 26px sans-serif'; ctx.fillStyle = '#4a3b47'; ctx.textAlign = 'center'; ctx.fillText('🐑 ?', 180, 130); ctx.textAlign = 'left'; ctl.classList.remove('hidden'); A.status(L('How many 🐑?', '有几只 🐑？')); }
        })();
      }
      setTimeout(play, 800);
      return { onMsg: D.onMsg, stop: function () { cancelAnimationFrame(raf); } };
    } };

  Object.assign(window.LiveGames, G);
})();
