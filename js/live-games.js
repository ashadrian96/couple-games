/* 10 more live 2-player games. Each one gets a toolkit `A` from live.js:
   A.body (game area), A.send(d) / onMsg(d) (talk to the other phone), A.meFirst, A.seed + A.rand (same on both phones),
   A.me / A.them ({name, av}), A.status(text), A.turnText(mine), A.finish('me'|'them'|'draw'|'team', line). */
(function () {
  var zh = function () { return CG.lang() === 'zh'; };
  var L = function (en, cn) { return zh() ? cn : en; };
  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function shuffled(arr, rand) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  var G = {};

  /* 1 ─ Heart XO (tic-tac-toe) */
  G.xo = { icon: '⭕', bg: '#ffe1ec', name: { en: 'Heart XO', zh: '爱心井字棋' }, desc: { en: '3 in a row wins', zh: '三个连成一线就赢' },
    make: function (A) {
      var cells = Array(9).fill(0), n = 0, LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      var g = h('div', 'g3'); A.body.appendChild(g);
      var btns = cells.map(function (_, i) { var b = h('button'); b.onclick = function () { if (mine() && !cells[i] && !A.ended()) { put(i, true); } }; g.appendChild(b); return b; });
      function mine() { return (n % 2 === 0) === A.meFirst; }
      function put(i, me) { cells[i] = me ? 1 : 2; n++; SFX.play('pop'); if (me) A.send({ i: i }); draw(); }
      function draw() {
        cells.forEach(function (c, i) { btns[i].textContent = c === 1 ? A.me.av : c === 2 ? A.them.av : ''; });
        for (var k = 0; k < 8; k++) { var l = LINES[k], c = cells[l[0]]; if (c && c === cells[l[1]] && c === cells[l[2]]) { l.forEach(function (i) { btns[i].classList.add('win'); }); return A.finish(c === 1 ? 'me' : 'them'); } }
        if (n === 9) return A.finish('draw');
        A.status(A.turnText(mine()));
      }
      draw();
      return { onMsg: function (d) { if (!mine() && !cells[d.i]) put(d.i, false); } };
    } };

  /* 2 ─ Dots & Boxes */
  G.dots = { icon: '🔲', bg: '#e3f1ff', name: { en: 'Dots & Boxes', zh: '点点连方格' }, desc: { en: 'Close a box, go again', zh: '围成方格得分再走一次' },
    make: function (A) {
      var N = 3, lines = {}, owner = {}, myTurn = A.meFirst, pts = { me: 0, them: 0 }, total = 2 * N * (N + 1);
      var g = h('div', 'dots'); A.body.appendChild(g);
      var sc = h('div', 'small-note'); A.body.appendChild(sc);
      var els = {};
      for (var r = 0; r <= 2 * N; r++) for (var c = 0; c <= 2 * N; c++) {
        var e;
        if (r % 2 === 0 && c % 2 === 0) e = h('div', 'dt');
        else if (r % 2 === 0) { e = h('div', 'ln h'); e.dataset.id = 'h' + (r / 2) + '_' + ((c - 1) / 2); }
        else if (c % 2 === 0) { e = h('div', 'ln v'); e.dataset.id = 'v' + ((r - 1) / 2) + '_' + (c / 2); }
        else { e = h('div', 'bx'); e.dataset.b = ((r - 1) / 2) + '_' + ((c - 1) / 2); }
        if (e.dataset.id) { els[e.dataset.id] = e; (function (id) { e.onclick = function () { if (myTurn && !lines[id] && !A.ended()) play(id, true); }; })(e.dataset.id); }
        if (e.dataset.b) els['b' + e.dataset.b] = e;
        g.appendChild(e);
      }
      function boxDone(br, bc) { return lines['h' + br + '_' + bc] && lines['h' + (br + 1) + '_' + bc] && lines['v' + br + '_' + bc] && lines['v' + br + '_' + (bc + 1)]; }
      function play(id, me) {
        lines[id] = me ? 'me' : 'them'; els[id].classList.add(lines[id]); SFX.play('tick');
        if (me) A.send({ l: id });
        var p = id.slice(1).split('_').map(Number), cand = id[0] === 'h' ? [[p[0] - 1, p[1]], [p[0], p[1]]] : [[p[0], p[1] - 1], [p[0], p[1]]], got = 0;
        cand.forEach(function (b) { if (b[0] >= 0 && b[1] >= 0 && b[0] < N && b[1] < N && !owner[b[0] + '_' + b[1]] && boxDone(b[0], b[1])) {
          owner[b[0] + '_' + b[1]] = lines[id]; els['b' + b[0] + '_' + b[1]].textContent = me ? A.me.av : A.them.av; pts[lines[id]]++; got++; } });
        if (got) SFX.play('match'); else myTurn = !myTurn;
        draw();
      }
      function draw() {
        sc.textContent = A.me.av + ' ' + pts.me + '  ·  ' + A.them.av + ' ' + pts.them;
        if (Object.keys(lines).length === total) return A.finish(pts.me > pts.them ? 'me' : pts.me < pts.them ? 'them' : 'draw', pts.me + ' : ' + pts.them);
        A.status(A.turnText(myTurn));
      }
      draw();
      return { onMsg: function (d) { if (!myTurn && !lines[d.l]) play(d.l, false); } };
    } };

  /* 3 ─ Paw Rock-Paper-Scissors (first to 3) */
  G.rps = { icon: '✌️', bg: '#fff1c9', name: { en: 'Paw RPS', zh: '石头剪刀布' }, desc: { en: 'First to 3 wins', zh: '先赢三局' },
    make: function (A) {
      var P = ['✊', '✋', '✌️'], round = 1, mine = {}, theirs = {}, sc = { me: 0, them: 0 }, locked = false;
      var vs = h('div', 'vsrow'); var a = h('span', '', '❔'), mid = h('span', '', 'VS'), b = h('span', '', '❔'); mid.style.fontSize = '20px'; mid.style.fontWeight = '900';
      vs.appendChild(a); vs.appendChild(mid); vs.appendChild(b); A.body.appendChild(vs);
      var note = h('div', 'small-note'); A.body.appendChild(note);
      var row = h('div', 'rps'); A.body.appendChild(row);
      var bs = P.map(function (p, i) { var x = h('button', '', p); x.onclick = function () { if (mine[round] === undefined && !A.ended()) { mine[round] = i; x.classList.add('on'); SFX.play('pop'); A.send({ r: round, p: i }); check(); } }; row.appendChild(x); return x; });
      function check() {
        a.textContent = mine[round] !== undefined ? A.me.av + P[mine[round]] : A.me.av + '❔';
        b.textContent = theirs[round] !== undefined ? (mine[round] !== undefined ? P[theirs[round]] + A.them.av : '✅' + A.them.av) : '❔' + A.them.av;
        note.textContent = A.me.name + ' ' + sc.me + ' : ' + sc.them + ' ' + A.them.name;
        if (mine[round] === undefined || theirs[round] === undefined || locked) { A.status(L('Round ', '第 ') + round + L(' — pick one!', ' 局 — 出拳吧！')); return; }
        locked = true;
        var m = mine[round], t = theirs[round], res = m === t ? 0 : (m - t + 3) % 3 === 1 ? 1 : -1;
        if (res === 1) { sc.me++; SFX.play('match'); A.status(L('You win this round!', '这局你赢！')); }
        else if (res === -1) { sc.them++; SFX.play('miss'); A.status(L(A.them.name + ' wins this round', '这局 ' + A.them.name + ' 赢')); }
        else { SFX.play('tick'); A.status(L('Same! Again', '一样！再来')); }
        note.textContent = A.me.name + ' ' + sc.me + ' : ' + sc.them + ' ' + A.them.name;
        setTimeout(function () {
          if (sc.me === 3 || sc.them === 3) return A.finish(sc.me === 3 ? 'me' : 'them', sc.me + ' : ' + sc.them);
          round++; locked = false; bs.forEach(function (x) { x.classList.remove('on'); }); check();
        }, 1600);
      }
      check();
      return { onMsg: function (d) { theirs[d.r] = d.p; if (d.r === round) check(); } };
    } };

  /* 4 ─ Reaction Race (5 rounds, lowest total time) */
  G.react = { icon: '⚡', bg: '#e3f1ff', name: { en: 'Reaction Race', zh: '反应大比拼' }, desc: { en: 'Tap the moment it turns pink', zh: '变粉色的瞬间就点' },
    make: function (A) {
      var R = 5, times = [], r = 0, state = 'wait', goAt = 0, tm = null, theirs = { p: 0, total: null };
      var delays = []; for (var i = 0; i < R; i++) delays.push(1200 + Math.floor(A.rand() * 2800));
      var b = h('button', 'big-tap'); A.body.appendChild(b);
      var note = h('div', 'small-note'); A.body.appendChild(note);
      function next() {
        if (r >= R) { var total = times.reduce(function (x, y) { return x + y; }, 0); b.textContent = total + ' ms'; b.className = 'big-tap'; state = 'done'; A.send({ total: total }); done(); return; }
        state = 'wait'; b.className = 'big-tap'; b.textContent = L('Wait…', '等一下…');
        tm = setTimeout(function () { state = 'go'; goAt = performance.now(); b.className = 'big-tap go'; b.textContent = '💖 ' + L('TAP!', '点！'); SFX.play('pop'); }, delays[r]);
      }
      b.onpointerdown = function (e) {
        e.preventDefault();
        if (state === 'wait') { clearTimeout(tm); times.push(1000); state = 'pause'; b.className = 'big-tap foul'; b.textContent = L('Too early! +1s', '太早啦！+1秒'); SFX.play('bad'); r++; A.send({ p: r }); setTimeout(next, 1100); }
        else if (state === 'go') { var ms = Math.round(performance.now() - goAt); times.push(ms); state = 'pause'; b.className = 'big-tap'; b.textContent = ms + ' ms'; SFX.play('catch'); r++; A.send({ p: r }); setTimeout(next, 1000); }
        show();
      };
      function show() { note.textContent = L('Round ', '第 ') + Math.min(r + 1, R) + '/' + R + '  ·  ' + A.them.av + ' ' + (theirs.total !== null ? theirs.total + ' ms ✅' : theirs.p + '/' + R); }
      function done() {
        show();
        if (state !== 'done') return;
        if (theirs.total === null) { A.status(L('Waiting for ' + A.them.name + '…', '等 ' + A.them.name + '…')); return; }
        var me = times.reduce(function (x, y) { return x + y; }, 0);
        A.finish(me < theirs.total ? 'me' : me > theirs.total ? 'them' : 'draw', A.me.av + ' ' + me + ' ms  ·  ' + A.them.av + ' ' + theirs.total + ' ms');
      }
      A.status(L('5 rounds · fastest total wins · don’t tap early!', '共5局 · 总时间最短赢 · 别抢跑！'));
      show(); setTimeout(next, 800);
      return { onMsg: function (d) { if (d.p !== undefined) theirs.p = d.p; if (d.total !== undefined) theirs.total = d.total; done(); }, stop: function () { clearTimeout(tm); } };
    } };

  /* 5 ─ Doodle Guess (team game) */
  var WORDS = [['cat','猫','🐱'],['sun','太阳','☀️'],['house','房子','🏠'],['heart','爱心','❤️'],['fish','鱼','🐟'],['tree','树','🌳'],['car','汽车','🚗'],['flower','花','🌸'],
    ['star','星星','⭐'],['cake','蛋糕','🎂'],['rainbow','彩虹','🌈'],['umbrella','雨伞','☂️'],['moon','月亮','🌙'],['apple','苹果','🍎'],['rabbit','兔子','🐰'],['ice cream','冰淇淋','🍦'],
    ['balloon','气球','🎈'],['snowman','雪人','⛄'],['glasses','眼镜','👓'],['boat','船','⛵'],['pizza','披萨','🍕'],['butterfly','蝴蝶','🦋'],['mushroom','蘑菇','🍄'],['duck','鸭子','🦆'],
    ['dumpling','饺子','🥟'],['panda','熊猫','🐼'],['bicycle','自行车','🚲'],['clock','时钟','⏰']];
  G.doodle = { icon: '🎨', bg: '#fff1c9', name: { en: 'Doodle Guess', zh: '你画我猜' }, desc: { en: 'Draw it, they guess it', zh: '一个画一个猜' },
    make: function (A) {
      var ROUNDS = 4, rnd = 0, team = 0, tries = 0, tmr = null, left = 60, stopped = false;
      var order = shuffled(WORDS.map(function (_, i) { return i; }), A.rand).slice(0, ROUNDS);
      var opts = order.map(function (wi) { var others = shuffled(WORDS.map(function (_, i) { return i; }).filter(function (i) { return i !== wi; }), A.rand).slice(0, 3); return shuffled([wi].concat(others), A.rand); });
      var info = h('div', 'word'); A.body.appendChild(info);
      var cv = h('canvas', 'doodle'); cv.width = 640; cv.height = 640; A.body.appendChild(cv);
      var ctx = cv.getContext('2d'); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      var tools = h('div', 'pens'); A.body.appendChild(tools);
      var ob = h('div', 'opts'); A.body.appendChild(ob);
      var COLORS = ['#4a3b47', '#f0628f', '#5aa8f0', '#f5b800', '#3ccf7a'], color = COLORS[0], strokes = {}, cur = null, buf = [], sid = 0;
      function drawer() { return (rnd % 2 === 0) === A.meFirst; }
      function seg(s, pts) { ctx.strokeStyle = s.c; ctx.lineWidth = 10; ctx.beginPath(); var p0 = s.last || pts[0]; ctx.moveTo(p0[0] * 640, p0[1] * 640); pts.forEach(function (p) { ctx.lineTo(p[0] * 640, p[1] * 640); }); ctx.stroke(); s.last = pts[pts.length - 1]; }
      function clear() { ctx.clearRect(0, 0, 640, 640); strokes = {}; }
      function pt(e) { var r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))].map(function (v) { return Math.round(v * 1000) / 1000; }); }
      cv.onpointerdown = function (e) { if (!drawer() || A.ended()) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); sid++; cur = { c: color, last: null }; var p = pt(e); buf = [p]; seg(cur, [p]); A.send({ k: 's', id: sid, c: color, pts: [p] }); };
      cv.onpointermove = function (e) { if (!cur) return; e.preventDefault(); var p = pt(e); seg(cur, [p]); buf.push(p); if (buf.length > 4) flush(); };
      cv.onpointerup = cv.onpointercancel = function () { flush(); cur = null; };
      function flush() { if (cur && buf.length > 1) { A.send({ k: 's', id: sid, c: cur.c, pts: buf.slice(1) }); buf = [buf[buf.length - 1]]; } }
      function round() {
        clearInterval(tmr); clear(); tries = 0; ob.innerHTML = ''; tools.innerHTML = ''; left = 60;
        if (rnd >= ROUNDS) { info.textContent = ''; return A.finish('team', L('Team score ', '团队得分 ') + team + ' / ' + ROUNDS * 2); }
        var w = WORDS[order[rnd]];
        if (drawer()) {
          info.textContent = L('Draw: ', '画：') + w[2] + ' ' + (zh() ? w[1] : w[0]);
          COLORS.forEach(function (c) { var b = h('button'); b.style.background = c; if (c === color) b.className = 'on';
            b.onclick = function () { color = c; [].forEach.call(tools.children, function (x) { x.classList.toggle('on', x === b); }); }; tools.appendChild(b); });
          var cb = h('button'); cb.textContent = '🧽'; cb.style.background = '#fff'; cb.onclick = function () { clear(); A.send({ k: 'c' }); }; tools.appendChild(cb);
          A.status(L('You draw! ' + A.them.name + ' guesses', '你来画！' + A.them.name + ' 来猜') + ' (' + (rnd + 1) + '/' + ROUNDS + ')');
        } else {
          info.textContent = L('What is ' + A.them.name + ' drawing?', A.them.name + ' 在画什么？');
          opts[rnd].forEach(function (wi) {
            var b = h('button', '', zh() ? WORDS[wi][1] : WORDS[wi][0]);
            b.onclick = function () {
              if (wi === order[rnd]) { var pts = tries === 0 ? 2 : 1; A.send({ k: 'ok', pts: pts }); got(pts); }
              else { tries++; b.disabled = true; SFX.play('miss'); if (cv.classList) { cv.classList.add('shake'); setTimeout(function () { cv.classList.remove('shake'); }, 500); } }
            };
            ob.appendChild(b);
          });
          tmr = setInterval(function () { left--; A.status(L('Guess! ', '快猜！') + left + 's (' + (rnd + 1) + '/' + ROUNDS + ')'); if (left <= 0) { A.send({ k: 'to' }); timeout(); } }, 1000);
          A.status(L('Guess! ', '快猜！') + left + 's (' + (rnd + 1) + '/' + ROUNDS + ')');
        }
      }
      function got(pts) { clearInterval(tmr); team += pts; SFX.play('match'); CG.confetti(12); A.status('✅ ' + WORDS[order[rnd]][2] + ' +' + pts); rnd++; setTimeout(round, 1700); }
      function timeout() { clearInterval(tmr); SFX.play('miss'); A.status('⏰ ' + WORDS[order[rnd]][2] + ' ' + (zh() ? WORDS[order[rnd]][1] : WORDS[order[rnd]][0])); rnd++; setTimeout(round, 1700); }
      round();
      return {
        onMsg: function (d) {
          if (d.k === 's' && !drawer()) { var s = strokes[d.id] || (strokes[d.id] = { c: d.c, last: null }); seg(s, d.pts); if (Math.random() < .15) SFX.play('draw'); }
          else if (d.k === 'c' && !drawer()) clear();
          else if (d.k === 'ok' && drawer()) got(d.pts);
          else if (d.k === 'to' && drawer()) timeout();
        },
        stop: function () { clearInterval(tmr); }
      };
    } };

  /* 6 ─ Tug of War (tap fast for 15s) */
  G.tug = { icon: '🪢', bg: '#ffe1ec', name: { en: 'Tug of War', zh: '拔河' }, desc: { en: 'Tap as fast as you can!', zh: '拼命狂点！' },
    make: function (A) {
      var DUR = 15, mine = 0, theirs = 0, theirFinal = null, phase = 'count', endAt = 0, iv = null, sendIv = null;
      var rope = h('div', 'rope'); rope.innerHTML = '<div class="line"></div><div class="mid"></div>';
      var l = h('span', 'end', A.me.av); l.style.left = '2%'; var r = h('span', 'end', A.them.av); r.style.right = '2%';
      var knot = h('span', 'knot', '🎀'); knot.style.left = '50%';
      rope.appendChild(l); rope.appendChild(r); rope.appendChild(knot); A.body.appendChild(rope);
      var note = h('div', 'small-note'); A.body.appendChild(note);
      var b = h('button', 'big-tap', '3'); A.body.appendChild(b);
      b.onpointerdown = function (e) { e.preventDefault(); if (phase !== 'go') return; mine++; if (mine % 3 === 0) SFX.play('tick'); paint(); };
      function paint() {
        var d = Math.max(-1, Math.min(1, (mine - theirs) / 40));   // + = pulled to my side (left)
        knot.style.left = (50 - d * 40) + '%';
        note.textContent = A.me.av + ' ' + mine + '  ·  ' + A.them.av + ' ' + theirs;
      }
      var c = 3; SFX.play('tick');
      iv = setInterval(function () {
        c--;
        if (c > 0) { b.textContent = c; SFX.play('tick'); return; }
        clearInterval(iv); phase = 'go'; SFX.play('start'); b.className = 'big-tap go'; endAt = performance.now() + DUR * 1000;
        sendIv = setInterval(function () { A.send({ n: mine }); }, 120);
        iv = setInterval(function () {
          var left = Math.max(0, Math.ceil((endAt - performance.now()) / 1000)); b.textContent = '💪 ' + left;
          if (left <= 0) { clearInterval(iv); clearInterval(sendIv); phase = 'done'; b.className = 'big-tap'; b.textContent = mine; A.send({ final: mine }); end(); }
        }, 100);
      }, 800);
      A.status(L('Get ready… tap the big button!', '准备…狂点大按钮！'));
      function end() {
        paint();
        if (phase !== 'done') return;
        if (theirFinal === null) { A.status(L('Waiting for ' + A.them.name + '…', '等 ' + A.them.name + '…')); return; }
        theirs = theirFinal; paint();
        A.finish(mine > theirs ? 'me' : mine < theirs ? 'them' : 'draw', A.me.av + ' ' + mine + '  ·  ' + A.them.av + ' ' + theirs);
      }
      return { onMsg: function (d) { if (d.n !== undefined && theirFinal === null) { theirs = d.n; paint(); } if (d.final !== undefined) { theirFinal = d.final; end(); } },
        stop: function () { clearInterval(iv); clearInterval(sendIv); } };
    } };

  /* 7 ─ Hidden Hearts (mini battleship) */
  G.hide = { icon: '💌', bg: '#ffe1ec', name: { en: 'Hidden Hearts', zh: '寻找藏起的爱心' }, desc: { en: 'Hide 3 hearts, find theirs', zh: '藏3颗爱心，找对方的' },
    make: function (A) {
      var N = 25, K = 3, my = {}, ready = false, theyReady = false, myTurn = A.meFirst, found = 0, lost = 0, guessed = {}, incoming = {};
      var t1 = h('div', 'small-note'); A.body.appendChild(t1);
      var target = h('div', 'g5'); A.body.appendChild(target);
      var t2 = h('div', 'small-note'); t2.style.marginTop = '14px'; A.body.appendChild(t2);
      var mine = h('div', 'g5 small'); A.body.appendChild(mine);
      var rb = h('button', 'btn'); rb.style.margin = '12px auto 0'; rb.style.display = 'flex';
      var tb = [], mb = [];
      for (var i = 0; i < N; i++) {
        (function (i) {
          var a = h('button'); a.onclick = function () { if (ready && theyReady && myTurn && !guessed[i] && !A.ended()) { guessed[i] = 'wait'; myTurn = false; A.send({ k: 'g', i: i }); SFX.play('pop'); draw(); } }; target.appendChild(a); tb.push(a);
          var b = h('button'); b.onclick = function () { if (ready) return; if (my[i]) delete my[i]; else if (Object.keys(my).length < K) my[i] = 1; SFX.play('tick'); draw(); }; mine.appendChild(b); mb.push(b);
        })(i);
      }
      A.body.appendChild(rb);
      rb.onclick = function () { if (Object.keys(my).length !== K) return; ready = true; A.send({ k: 'ready' }); SFX.play('vote'); draw(); };
      function draw() {
        t1.textContent = '🔍 ' + L(A.them.name + '’s hiding spots', A.them.name + ' 的藏宝格') + '  ' + '💖'.repeat(found) + '🤍'.repeat(K - found);
        t2.textContent = '🏠 ' + L('My hearts', '我的爱心') + '  ' + '💔'.repeat(lost) + '💖'.repeat(K - lost);
        tb.forEach(function (b, i) { var gs = guessed[i]; b.textContent = gs === 'hit' ? '💖' : gs === 'miss' ? '·' : gs === 'wait' ? '…' : ''; b.className = gs === 'hit' ? 'hit' : gs === 'miss' ? 'miss' : ''; });
        mb.forEach(function (b, i) { var x = incoming[i]; b.textContent = my[i] ? (x ? '💔' : '💖') : x ? '·' : ''; b.className = my[i] ? 'sel' : x ? 'miss' : ''; });
        rb.classList.toggle('hidden', ready);
        rb.textContent = L('Ready ', '准备好了 ') + Object.keys(my).length + '/' + K;
        target.style.opacity = ready && theyReady ? 1 : .4;
        if (A.ended()) return;
        if (!ready) A.status(L('Tap 3 squares on YOUR board to hide your hearts 💖', '在你的格子上点3个格藏爱心 💖'));
        else if (!theyReady) A.status(L('Waiting for ' + A.them.name + ' to hide…', '等 ' + A.them.name + ' 藏好…'));
        else A.status(A.turnText(myTurn) + (myTurn ? ' ' + L('Tap a square above', '点上面的格子') : ''));
      }
      draw();
      return { onMsg: function (d) {
        if (d.k === 'ready') { theyReady = true; draw(); }
        else if (d.k === 'g') { var hit = !!my[d.i]; incoming[d.i] = 1; if (hit) { lost++; SFX.play('bad'); } else SFX.play('miss'); A.send({ k: 'r', i: d.i, hit: hit }); myTurn = true; draw(); if (lost === K) A.finish('them'); }
        else if (d.k === 'r') { guessed[d.i] = d.hit ? 'hit' : 'miss'; if (d.hit) { found++; SFX.play('match'); } else SFX.play('miss'); draw(); if (found === K) A.finish('me'); }
      } };
    } };

  /* 8 ─ Rainbow Dice Race (snakes & ladders) */
  G.dice = { icon: '🎲', bg: '#fff1c9', name: { en: 'Rainbow Dice Race', zh: '彩虹飞行棋' }, desc: { en: 'Roll, climb rainbows, avoid banana slips', zh: '掷骰子，爬彩虹，躲香蕉皮' },
    make: function (A) {
      var END = 30, JUMP = { 3: 11, 8: 16, 17: 25, 13: 4, 21: 9, 28: 19 }, pos = { me: 0, them: 0 }, myTurn = A.meFirst, rolling = false;
      var dv = h('div', 'dicev', '🎲'); A.body.appendChild(dv);
      var bd = h('div', 'board30'); A.body.appendChild(bd);
      var cells = {};
      for (var row = 4; row >= 0; row--) for (var col = 0; col < 6; col++) {
        var n = row * 6 + (row % 2 ? 5 - col : col) + 1, c = h('div');
        c.innerHTML = '<span class="nn"></span><span class="ic"></span>'; c.querySelector('.nn').textContent = n;
        if (JUMP[n]) c.querySelector('.ic').textContent = JUMP[n] > n ? '🌈' : '🍌';
        if (n === END) c.querySelector('.ic').textContent = '🏁';
        cells[n] = c; bd.appendChild(c);
      }
      var rb = h('button', 'btn', '🎲 ' + L('Roll', '掷骰子')); rb.style.margin = '14px auto 0'; rb.style.display = 'flex'; A.body.appendChild(rb);
      rb.onclick = function () { if (!myTurn || rolling || A.ended()) return; var v = 1 + Math.floor(Math.random() * 6); A.send({ v: v }); move('me', v); };
      var FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
      function move(who, v) {
        rolling = true; SFX.play('dice'); var k = 0;
        var spin = setInterval(function () { dv.textContent = FACES[k++ % 6]; if (k > 7) { clearInterval(spin); dv.textContent = FACES[v - 1] + ' ' + v;
          pos[who] = Math.min(END, pos[who] + v); draw(); SFX.play('pop');
          setTimeout(function () {
            if (JUMP[pos[who]]) { var up = JUMP[pos[who]] > pos[who]; pos[who] = JUMP[pos[who]]; SFX.play(up ? 'star' : 'whoosh'); }
            rolling = false;
            if (pos[who] >= END) { draw(); return A.finish(who); }
            myTurn = who !== 'me'; draw();
          }, 450); } }, 70);
      }
      function draw() {
        bd.querySelectorAll('.tk').forEach(function (x) { x.remove(); });
        if (pos.me) { var a = h('span', 'tk a', A.me.av); cells[pos.me].appendChild(a); }
        if (pos.them) { var b = h('span', 'tk b', A.them.av); cells[pos.them].appendChild(b); }
        rb.disabled = !myTurn || rolling;
        if (!A.ended()) A.status(A.turnText(myTurn) + '  ' + A.me.av + pos.me + ' · ' + A.them.av + pos.them);
      }
      draw();
      return { onMsg: function (d) { if (!myTurn && !rolling) move('them', d.v); } };
    } };

  /* 9 ─ Odd One Out (find the different emoji, 6 rounds, fastest total) */
  var ODD = [['😺', '😸'], ['🌸', '💮'], ['🍓', '🍒'], ['🐻', '🐨'], ['💖', '💗'], ['🌕', '🌝'], ['🐥', '🐤'], ['🍩', '🥯'], ['🐰', '🐇'], ['⭐', '🌟'], ['🍑', '🍊'], ['🐼', '🐻‍❄️'], ['🎀', '🍬'], ['🦋', '🐞']];
  G.odd = { icon: '🔎', bg: '#e3f1ff', name: { en: 'Odd One Out', zh: '找不同' }, desc: { en: 'Spot the different one fastest', zh: '最快找出不一样的' },
    make: function (A) {
      var R = 6, r = 0, total = 0, t0 = 0, them = { p: 0, total: null }, done = false;
      var rounds = shuffled(ODD, A.rand).slice(0, R).map(function (p) { return { a: p[0], b: p[1], i: Math.floor(A.rand() * 25) }; });
      var grid = h('div', 'g5'); A.body.appendChild(grid);
      var note = h('div', 'small-note'); A.body.appendChild(note);
      function show() { note.textContent = L('Round ', '第 ') + Math.min(r + 1, R) + '/' + R + ' · ' + (total / 1000).toFixed(1) + 's  ·  ' + A.them.av + ' ' + (them.total !== null ? (them.total / 1000).toFixed(1) + 's ✅' : them.p + '/' + R); }
      function round() {
        grid.innerHTML = '';
        if (r >= R) { done = true; A.send({ total: total }); return fin(); }
        var q = rounds[r];
        for (var i = 0; i < 25; i++) (function (i) { var b = h('button', '', i === q.i ? q.b : q.a);
          b.onclick = function () { if (i === q.i) { total += performance.now() - t0; r++; SFX.play('match'); A.send({ p: r }); show(); round(); }
            else { total += 2000; SFX.play('bad'); grid.classList.add('shake'); setTimeout(function () { grid.classList.remove('shake'); }, 500); show(); } };
          grid.appendChild(b); })(i);
        t0 = performance.now(); show();
      }
      function fin() {
        show(); if (!done) return;
        total = Math.round(total);
        if (them.total === null) { A.status(L('Waiting for ' + A.them.name + '…', '等 ' + A.them.name + '…')); return; }
        A.finish(total < them.total ? 'me' : total > them.total ? 'them' : 'draw', A.me.av + ' ' + (total / 1000).toFixed(2) + 's  ·  ' + A.them.av + ' ' + (them.total / 1000).toFixed(2) + 's');
      }
      A.status(L('Find the one that’s different! Wrong tap = +2s', '找出不一样的那个！点错 +2秒'));
      round();
      return { onMsg: function (d) { if (d.p !== undefined) them.p = d.p; if (d.total !== undefined) them.total = Math.round(d.total); fin(); } };
    } };

  /* 10 ─ Number Bomb 数字炸弹 */
  G.bomb = { icon: '💣', bg: '#fff1c9', name: { en: 'Number Bomb', zh: '数字炸弹' }, desc: { en: 'Don’t say the bomb number!', zh: '别踩到炸弹数字！' },
    make: function (A) {
      var lo = 0, hi = 101, bomb = 1 + Math.floor(A.rand() * 100), myTurn = A.meFirst, log = [];
      var rg = h('div', 'bombr'); A.body.appendChild(rg);
      var row = h('div', 'bombin'); var inp = h('input'); inp.type = 'number'; inp.inputMode = 'numeric'; var go = h('button', 'btn', L('Guess', '猜'));
      row.appendChild(inp); row.appendChild(go); A.body.appendChild(row);
      var lg = h('div', 'bomblog'); A.body.appendChild(lg);
      go.onclick = function () {
        var x = parseInt(inp.value, 10);
        if (!myTurn || A.ended()) return;
        if (!(x > lo && x < hi)) { inp.classList.add('shake'); SFX.play('miss'); setTimeout(function () { inp.classList.remove('shake'); }, 500); return; }
        inp.value = ''; A.send({ x: x }); apply(x, true);
      };
      inp.onkeydown = function (e) { if (e.key === 'Enter') go.onclick(); };
      function apply(x, me) {
        log.unshift((me ? A.me.av : A.them.av) + ' ' + x); lg.textContent = log.slice(0, 6).join('   ');
        if (x === bomb) { SFX.play('boom'); rg.textContent = '💥 ' + bomb + ' 💥'; return A.finish(me ? 'them' : 'me', L('The bomb was ', '炸弹是 ') + bomb); }
        if (x < bomb) lo = x; else hi = x; SFX.play('tick');
        myTurn = !me; draw();
      }
      function draw() {
        rg.textContent = (lo + 1) + ' ~ ' + (hi - 1);
        go.disabled = !myTurn; inp.disabled = !myTurn;
        A.status(A.turnText(myTurn) + (myTurn ? ' ' + L('Pick a number in the range', '在范围内选一个数') : ''));
        if (myTurn) setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 50);
      }
      draw();
      return { onMsg: function (d) { if (!myTurn) apply(d.x, false); } };
    } };

  /* 11 ─ Raket Juara 3.0: 3D badminton on its own page (raket.html). Both phones open it, the room stays connected. */
  G.rj = { icon: '🏸', bg: '#d8f3e4', name: { en: 'Raket Juara 3.0', zh: '羽毛球冠军 3.0' }, desc: { en: '3D badminton, tiger vs elephant', zh: '3D羽毛球 · 老虎对大象' },
    make: function (A) { A.status(L('Opening the court… 🏸', '正在打开球场… 🏸')); setTimeout(function () { location.href = 'raket.html'; }, 700); return {}; } };
  if (window.Net) Net.on('rj-invite', function () { if (window.CG) CG.toast(L('Opening Raket Juara… 🏸', '打开羽毛球… 🏸')); setTimeout(function () { location.href = 'raket.html'; }, 600); });

  window.LiveGames = G;
})();
