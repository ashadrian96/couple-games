/* Live mode on the home page: connect once with a QR, vote for a game, and play it together with both screens in sync. */
(function () {
  CG.addStrings({
    en: {
      lvTitle: 'Play live together', lvDesc: 'Connect our phones once. After that, whatever one of us taps, the other sees too 💞',
      lvCreate: 'Create room & show QR', lvScan: 'Scan with your phone camera or WeChat (long-press the screenshot), or send the link.',
      lvRoom: 'Room', lvCancel: 'Cancel', lvDisconnect: 'Disconnect', lvCopy: 'Copy link',
      st_connecting: 'Connecting…', st_waiting: 'Waiting for your partner to scan the QR…', st_connected: 'Connected with {n} 💞',
      st_lost: 'Signal lost, reconnecting…', st_offline: 'Can’t reach the connection server, retrying…',
      lvVote: 'Tap a game to vote 🗳️ It starts when you both pick the same one!', lvVoted: 'Waiting for {n} to pick…',
      lvMismatch: 'You picked different games! Agree on one 😆', lvStarting: 'Both picked {g}! Starting…',
      lvBack: 'Back to games', lvAgain: 'Play again', lvAgainWait: 'Waiting for {n} to press “Play again”…',
      lvPartner: 'your partner', lvLeft: '{n} went back to the games list',
      lvTurn: 'Your turn!', lvTheir: '{n}’s turn…', lvWin: '{n} wins! 🎉', lvDraw: 'Draw! 🤝',
      lvTheirScore: '{n}: {s}', lvWaitEnd: 'Waiting for {n} to finish…', lvHcRes: 'You {a} · {n} {b}',
      lvPts: 'points', lvPairsHow: 'Take turns flipping two cards. Find a pair = 1 point and go again!',
      lvLiveTag: 'LIVE', lvNeedConn: 'Connect our phones first (top card) 📡', lvRelay: 'via relay', lvDirect: 'direct', lvTeam: 'Team win! 💞', lvLiveOnly: 'Live games', lvLiveOnlyD: 'Connect first, then vote together'
    },
    zh: {
      lvTitle: '一起实时玩', lvDesc: '连接一次手机，之后一个人点什么，另一个人都能同步看到 💞',
      lvCreate: '创建房间并显示二维码', lvScan: '用手机相机或微信扫码（截图后长按识别），或者发送链接。',
      lvRoom: '房间', lvCancel: '取消', lvDisconnect: '断开连接', lvCopy: '复制链接',
      st_connecting: '连接中…', st_waiting: '等待对方扫码…', st_connected: '已和 {n} 连接 💞',
      st_lost: '信号断了，重新连接中…', st_offline: '连不上连接服务器，正在重试…',
      lvVote: '点一个游戏投票 🗳️ 两个人选同一个就开始！', lvVoted: '等 {n} 选择…',
      lvMismatch: '你们选的不一样！商量一下 😆', lvStarting: '都选了 {g}！开始啦…',
      lvBack: '返回游戏列表', lvAgain: '再玩一次', lvAgainWait: '等 {n} 按“再玩一次”…',
      lvPartner: '对方', lvLeft: '{n} 回到了游戏列表',
      lvTurn: '轮到你啦！', lvTheir: '轮到 {n}…', lvWin: '{n} 赢了！🎉', lvDraw: '平局！🤝',
      lvTheirScore: '{n}：{s}', lvWaitEnd: '等 {n} 玩完…', lvHcRes: '你 {a} · {n} {b}',
      lvPts: '分', lvPairsHow: '轮流翻两张牌。配对成功得1分，还能继续翻！',
      lvLiveTag: '实时', lvNeedConn: '先连接手机（最上面的卡片）📡', lvRelay: '经中转', lvDirect: '直连', lvTeam: '一起赢啦！💞', lvLiveOnly: '实时游戏', lvLiveOnlyD: '先连接，再一起投票'
    }
  });

  var $ = function (id) { return document.getElementById(id); };
  var t = CG.t;
  var partner = null;              // { name, av }
  var votes = { me: null, them: null };
  var game = null;                 // current live game object
  var startCount = CG.LS.get('lvStarts', 0);
  var GAMES = { c4: 'c4', hc: 'hc', mm: 'mm' };

  function pName() { return partner && partner.name ? partner.name : t('lvPartner'); }
  function pAv() { return partner && partner.av ? partner.av : '💞'; }
  function meP() { return CG.profile() || { name: t('you'), av: '🙂' }; }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }

  /* ---------------- connection card ---------------- */
  function renderConn() {
    var box = $('conn'); if (!box) return;
    var s = Net.status();
    if (s === 'off') {
      box.innerHTML = '<h2></h2><p class="hint" style="text-align:center"></p><div class="row"><button class="btn mk"></button></div>';
      box.querySelector('h2').textContent = '📡 ' + t('lvTitle');
      box.querySelector('p').textContent = t('lvDesc');
      var b = box.querySelector('.mk'); b.textContent = t('lvCreate'); b.onclick = function () { Net.host(); };
    } else if (s === 'connected') {
      box.innerHTML = '<div class="row" style="justify-content:space-between"><div class="lvst"><span class="dot on"></span><b></b></div><button class="btn ghost small dc"></button></div>';
      box.querySelector('b').textContent = t('st_connected', { n: pAv() + ' ' + pName() });
      var q = Net.info(); if (q.rtt) { var sm = document.createElement('small'); sm.className = 'qual'; sm.textContent = (q.rtt < 250 ? '📶 ' : q.rtt < 600 ? '📶 ' : '🐢 ') + q.rtt + ' ms' + (q.path ? ' · ' + (q.path === 'relay' ? t('lvRelay') : t('lvDirect')) : ''); box.querySelector('.lvst').appendChild(sm); }
      var d = box.querySelector('.dc'); d.textContent = t('lvDisconnect'); d.onclick = disconnect;
    } else {
      var showQr = Net.role() === 'host' && (s === 'waiting' || s === 'connecting');
      box.innerHTML = '<h2></h2><div class="qrw"></div><div class="lvst" style="justify-content:center"><span class="dot"></span><b></b></div>' +
        '<div class="row" style="margin-top:10px"></div>';
      box.querySelector('h2').textContent = '📡 ' + t('lvTitle');
      box.querySelector('b').textContent = t('st_' + s);
      if (showQr && Net.code()) {
        var link = Net.link();
        var q = qrcode(0, 'M'); q.addData(link); q.make();
        box.querySelector('.qrw').innerHTML = '<div class="qr">' + q.createImgTag(5, 8, 'QR') + '</div><p class="hint"></p><div class="code"></div>';
        box.querySelector('.qrw .hint').textContent = t('lvScan');
        box.querySelector('.code').textContent = t('lvRoom') + ' · ' + Net.code();
        var cp = el('<button class="btn blue small"></button>'); cp.textContent = t('lvCopy');
        cp.onclick = function () { CG.share(link, '📡 ' + t('lvTitle')); };
        box.querySelector('.row').appendChild(cp);
      }
      var cn = el('<button class="btn ghost small"></button>'); cn.textContent = t('lvCancel'); cn.onclick = disconnect;
      box.querySelector('.row').appendChild(cn);
    }
  }
  function disconnect() { Net.leave(); partner = null; votes = { me: null, them: null }; endGame(true); history.replaceState(null, '', location.pathname); render(); }

  /* ---------------- lobby voting ---------------- */
  function render() {
    renderConn();
    var live = Net.status() === 'connected' || (Net.status() === 'lost' && game);
    var inGame = !!game;
    document.querySelectorAll('.offline-only').forEach(function (x) { x.classList.toggle('hidden', inGame); });
    $('livegame').classList.toggle('hidden', !inGame);
    $('lobbyHint').classList.toggle('hidden', !(Net.status() === 'connected') || inGame);
    document.querySelectorAll('a.game').forEach(function (a) {
      var g = a.dataset.g, badge = a.querySelector('.votes');
      a.classList.toggle('voting', Net.status() === 'connected');
      a.classList.toggle('picked', votes.me === g);
      var s = '';
      if (Net.status() === 'connected') { if (votes.me === g) s += meP().av; if (votes.them === g) s += pAv(); }
      badge.textContent = s;
    });
    if (Net.status() === 'connected' && !inGame) {
      var h = $('lobbyHint');
      if (votes.me && votes.them && votes.me !== votes.them) h.textContent = t('lvMismatch');
      else if (votes.me && !votes.them) h.textContent = t('lvVoted', { n: pName() });
      else h.textContent = t('lvVote');
    }
    if (inGame && game.render) game.render();
  }

  function onCardClick(e) {
    if (Net.status() !== 'connected') {            // not connected: normal link to the take-turns version
      if (e.currentTarget.dataset.live) { e.preventDefault(); CG.toast(t('lvNeedConn')); var cb = $('conn'); cb.scrollIntoView({ behavior: 'smooth', block: 'center' }); cb.classList.add('nudge'); setTimeout(function () { cb.classList.remove('nudge'); }, 900); }
      return;
    }
    e.preventDefault();
    if (game) return;
    var g = e.currentTarget.dataset.g;
    votes.me = votes.me === g ? null : g; SFX.play('vote');
    Net.send({ t: 'vote', g: votes.me });
    checkVotes(); render();
  }

  function checkVotes() {
    if (Net.role() !== 'host' || game) return;
    if (votes.me && votes.me === votes.them) {
      startCount++; CG.LS.set('lvStarts', startCount);
      var msg = { t: 'start', g: votes.me, seed: (Math.random() * 4294967295) >>> 0, first: startCount % 2 ? 'host' : 'guest' };
      Net.send(msg); begin(msg);
    }
  }

  function begin(msg) {
    var gname = gName(msg.g);
    CG.toast(t('lvStarting', { g: gname })); SFX.play('start');
    votes = { me: null, them: null };
    var meFirst = (msg.first === Net.role());
    var box = $('livegame'); box.innerHTML = '';
    if (msg.g === 'c4') game = C4(box, meFirst);
    else if (msg.g === 'hc') game = HC(box, msg.seed);
    else if (msg.g === 'mm') game = MM(box, msg.seed, meFirst);
    else { var A = api(box, msg, meFirst); game = window.LiveGames[msg.g].make(A) || {}; var ownR = game.render;
      game.render = function () { if (ownR) ownR(); if (A.ended()) endButtons(A.F.act); }; }
    game.g = msg.g;
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function endGame(silent) {
    if (game && game.stop) game.stop();
    game = null; $('livegame').innerHTML = '';
    if (!silent) render();
  }
  function toLobby() { Net.send({ t: 'lobby' }); votes = { me: null, them: null }; endGame(); }
  function againVote() { votes.me = game.g; Net.send({ t: 'vote', g: game.g }); if (Net.role() === 'host' && votes.them === game.g) { var g = game.g; endGame(true); votes = { me: g, them: g }; checkVotes(); } render(); }

  // shared header for live games
  function frame(box, title) {
    box.innerHTML = '<div class="livebar"><span class="livetag"></span><b class="lt"></b><button class="btn ghost small bk"></button></div><div class="banner lvs"></div><div class="lvbody"></div><div class="row lvact" style="margin-top:14px"></div>';
    box.querySelector('.livetag').textContent = '● ' + t('lvLiveTag');
    box.querySelector('.lt').textContent = title;
    var bk = box.querySelector('.bk'); bk.textContent = t('lvBack'); bk.onclick = toLobby;
    return { s: box.querySelector('.lvs'), body: box.querySelector('.lvbody'), act: box.querySelector('.lvact') };
  }
  function endButtons(act) {
    act.innerHTML = '';
    var a = el('<button class="btn"></button>'); a.textContent = votes.me === (game && game.g) ? t('lvAgainWait', { n: pName() }) : t('lvAgain');
    if (votes.me === (game && game.g)) a.disabled = true;
    a.onclick = againVote; act.appendChild(a);
  }

  function gName(g) { return window.LiveGames && LiveGames[g] ? (CG.lang() === 'zh' ? LiveGames[g].name.zh : LiveGames[g].name.en) : t(g); }

  // toolkit handed to every game in live-games.js
  function api(box, msg, meFirst) {
    var L = window.LiveGames[msg.g];
    var F = frame(box, L.icon + ' ' + gName(msg.g));
    var A = {
      F: F, body: F.body, meFirst: meFirst, seed: msg.seed, rand: CG.rng(msg.seed), t: t, el: el,
      me: meP(), them: { name: pName(), av: pAv() },
      lang: CG.lang(),
      send: function (d) { Net.send({ t: 'g', g: msg.g, d: d }); },
      status: function (s) { F.s.textContent = s; },
      turnText: function (mine) { return mine ? meP().av + ' ' + t('lvTurn') : pAv() + ' ' + t('lvTheir', { n: pName() }); },
      // outcome: 'me' | 'them' | 'draw' | 'team'
      finish: function (outcome, line) {
        if (A._done) return; A._done = true;
        F.s.innerHTML = '<div class="big"></div><div></div>';
        F.s.firstChild.textContent = outcome === 'me' ? t('lvWin', { n: meP().av + ' ' + meP().name }) :
          outcome === 'them' ? t('lvWin', { n: pAv() + ' ' + pName() }) : outcome === 'team' ? t('lvTeam') : t('lvDraw');
        F.s.lastChild.textContent = line || '';
        if (outcome === 'me' || outcome === 'team') { CG.confetti(45); SFX.play('win'); } else if (outcome === 'them') { CG.confetti(12); SFX.play('lose'); } else SFX.play('pop');
        endButtons(F.act);
      },
      ended: function () { return !!A._done; }
    };
    return A;
  }

  /* ---------------- Live Kitty Four ---------------- */
  function C4(box, meFirst) {
    var R = 6, C = 7, F = frame(box, '🐱 ' + t('c4')), moves = [], over = false;
    var avA = meFirst ? meP().av : pAv(), avB = meFirst ? pAv() : meP().av;   // A = whoever moves first
    function grid() {
      var g = []; for (var r = 0; r < R; r++) g.push(new Array(C).fill(0));
      var last = null;
      moves.forEach(function (c, i) { for (var r = R - 1; r >= 0; r--) if (!g[r][c]) { g[r][c] = i % 2 ? 2 : 1; last = [r, c]; break; } });
      return { g: g, last: last };
    }
    function win(g) {
      var D = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) { var p = g[r][c]; if (!p) continue;
        for (var d = 0; d < 4; d++) { var cells = [[r, c]];
          for (var k = 1; k < 4; k++) { var rr = r + D[d][0] * k, cc = c + D[d][1] * k; if (rr < 0 || rr >= R || cc < 0 || cc >= C || g[rr][cc] !== p) break; cells.push([rr, cc]); }
          if (cells.length === 4) return { p: p, cells: cells }; } }
      return null;
    }
    function myTurn() { return (moves.length % 2 === 0) === meFirst; }
    function play(c, mine) {
      var G = grid(); if (over || G.g[0][c]) return false;
      moves.push(c); SFX.play('drop'); if (mine) Net.send({ t: 'c4', c: c, n: moves.length - 1 });
      draw(); return true;
    }
    function draw() {
      var G = grid(), W = win(G.g), full = moves.length >= R * C;
      over = !!W || full;
      F.body.innerHTML = '<div class="board"></div>';
      var b = F.body.firstChild, ws = {};
      if (W) W.cells.forEach(function (x) { ws[x[0] + ',' + x[1]] = 1; });
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
        var cell = document.createElement('div'), p = G.g[r][c];
        cell.className = 'cell' + (p ? ' p' + p : '') + (ws[r + ',' + c] ? ' win' : '');
        if (p) { var pc = document.createElement('span'); pc.className = 'pc'; pc.textContent = p === 1 ? avA : avB;
          if (!(G.last && G.last[0] === r && G.last[1] === c)) pc.style.animation = 'none'; cell.appendChild(pc); }
        (function (col) { cell.onclick = function () { if (myTurn() && !over) play(col, true); }; })(c);
        b.appendChild(cell);
      }
      if (W) {
        var iWon = (W.p === 1) === meFirst;
        F.s.textContent = t('lvWin', { n: iWon ? meP().av + ' ' + meP().name : pAv() + ' ' + pName() });
        if (!draw._c) { CG.confetti(iWon ? 45 : 15); SFX.play(iWon ? 'win' : 'lose'); draw._c = 1; }
        endButtons(F.act);
      } else if (full) { F.s.textContent = t('lvDraw'); endButtons(F.act); }
      else { F.s.textContent = myTurn() ? meP().av + ' ' + t('lvTurn') : pAv() + ' ' + t('lvTheir', { n: pName() }); F.act.innerHTML = ''; }
    }
    draw();
    return {
      onMsg: function (m) { if (m.t === 'c4' && m.n === moves.length && !myTurn()) play(m.c, false); },
      render: function () { if (over) endButtons(F.act); }
    };
  }

  /* ---------------- Live Heart Catcher (both play at once, see each other's score) ---------------- */
  function HC(box, seed) {
    var F = frame(box, '💖 ' + t('hc'));
    var W = 360, H = 480, TICKS = 1800, BW = 64;
    var ITEMS = [{ e: '💖', p: 1, w: 60 }, { e: '💝', p: 3, w: 18 }, { e: '⭐', p: 5, w: 7 }, { e: '💔', p: 0, w: 15, bad: 1 }];
    F.body.innerHTML = '<div class="hud"><span>💖 <span class="sc">0</span></span><span class="lv">❤️❤️❤️</span><span>⏱ <span class="tm">30</span></span></div>' +
      '<div class="ptner"></div><canvas id="game" width="360" height="480"></canvas>';
    var cv = F.body.querySelector('canvas'), ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var rand = CG.rng(seed), items = [], tick = 0, score = 0, lives = 3, bx = W / 2, tx = W / 2, keys = {}, pops = [];
    var running = true, acc = 0, last = performance.now(), sentAt = 0, them = { s: 0, l: 3, done: false }, myDone = false;
    var sprites = {};
    function spr(e, size) { var k = e + size; if (sprites[k]) return sprites[k]; var c = document.createElement('canvas'), d = Math.ceil(size * 1.3); c.width = c.height = d;
      var x = c.getContext('2d'); x.font = size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, d / 2, d / 2 + size * .05); return (sprites[k] = c); }
    function toX(ev) { var r = cv.getBoundingClientRect(); return (ev.clientX - r.left) / r.width * W; }
    cv.onpointerdown = cv.onpointermove = function (ev) { if (ev.type === 'pointermove' && ev.buttons === 0 && ev.pointerType === 'mouse') return; tx = toX(ev); ev.preventDefault(); };
    var kd = function (e) { keys[e.key] = 1; }, ku = function (e) { keys[e.key] = 0; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    function step() {
      tick++;
      if (keys.ArrowLeft) tx = bx - 9; if (keys.ArrowRight) tx = bx + 9;
      bx += (tx - bx) * .35; bx = Math.max(BW / 2, Math.min(W - BW / 2, bx));
      var rate = 1 / 36 + (tick / TICKS) * (1 / 15 - 1 / 36);
      if (rand() < rate) { var roll = rand() * 100, it = ITEMS[0]; for (var i = 0, s = 0; i < 4; i++) { s += ITEMS[i].w; if (roll < s) { it = ITEMS[i]; break; } }
        items.push({ it: it, x: 24 + rand() * (W - 48), y: -20, v: 1.6 + rand() * 1.4 + (tick / TICKS) * 2.2, wob: rand() * 6.28 }); }
      for (var j = items.length - 1; j >= 0; j--) { var o = items[j]; o.y += o.v;
        if (o.y > H - 70 && o.y < H - 30 && Math.abs(o.x - bx) < BW / 2 + 6) { items.splice(j, 1);
          if (o.it.bad) { SFX.play('bad'); lives--; pops.push({ x: o.x, y: o.y, t: 40, s: '💔' }); } else { SFX.play(o.it.p >= 5 ? 'star' : 'catch'); score += o.it.p; pops.push({ x: o.x, y: o.y, t: 40, s: '+' + o.it.p }); } }
        else if (o.y > H + 30) items.splice(j, 1); }
      for (var k = pops.length - 1; k >= 0; k--) { pops[k].t--; pops[k].y -= .8; if (pops[k].t <= 0) pops.splice(k, 1); }
      if (tick >= TICKS || lives <= 0) finish();
    }
    function drawFrame() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#ffe1ec'; ctx.beginPath(); ctx.ellipse(W / 2, H + 30, W * .8, 60, 0, 0, 6.29); ctx.fill();
      items.forEach(function (o) { var s = spr(o.it.e, 34); ctx.drawImage(s, o.x - s.width / 2 + Math.sin(o.y / 25 + o.wob) * 3, o.y - s.height / 2); });
      var bk = spr('🧺', 54), av = spr(meP().av, 34); ctx.drawImage(av, bx - av.width / 2, H - 92); ctx.drawImage(bk, bx - bk.width / 2, H - 70);
      ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
      pops.forEach(function (q) { ctx.globalAlpha = q.t / 40; ctx.fillStyle = '#f0628f'; ctx.fillText(q.s, q.x, q.y); }); ctx.globalAlpha = 1;
      F.body.querySelector('.sc').textContent = score;
      F.body.querySelector('.tm').textContent = Math.max(0, Math.ceil((TICKS - tick) / 60));
      F.body.querySelector('.lv').textContent = '❤️'.repeat(Math.max(lives, 0)) + '🤍'.repeat(3 - Math.max(lives, 0));
    }
    function showPartner() {
      F.body.querySelector('.ptner').textContent = pAv() + ' ' + t('lvTheirScore', { n: pName(), s: them.s }) + (them.done ? ' ✅' : ' · ' + '❤️'.repeat(Math.max(them.l, 0)));
    }
    function loop(now) {
      if (!running) return;
      acc += Math.min(now - last, 100); last = now;
      while (acc >= 1000 / 60 && running) { step(); acc -= 1000 / 60; }
      drawFrame();
      if (now - sentAt > 300) { sentAt = now; Net.send({ t: 'hcs', s: score, l: lives }); }
      if (running) requestAnimationFrame(loop);
    }
    function finish() {
      running = false; myDone = true; window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
      Net.send({ t: 'hcend', s: score }); result();
    }
    function result() {
      showPartner();
      if (!myDone) return;
      if (!them.done) { F.s.textContent = t('lvWaitEnd', { n: pName() }); return; }
      var a = score, b = them.s;
      F.s.innerHTML = '<div class="big"></div><div></div>';
      F.s.firstChild.textContent = a > b ? t('lvWin', { n: meP().av + ' ' + meP().name }) : a < b ? t('lvWin', { n: pAv() + ' ' + pName() }) : t('tie');
      F.s.lastChild.textContent = t('lvHcRes', { a: a, n: pName(), b: b });
      if (!result._c) { if (a > b) CG.confetti(45); SFX.play(a >= b ? 'win' : 'lose'); result._c = 1; }
      endButtons(F.act);
    }
    F.s.textContent = t('hcHow'); showPartner();
    window.__hcFinish = function (s) { score = s; finish(); };   // test hook
    requestAnimationFrame(loop);
    return {
      onMsg: function (m) {
        if (m.t === 'hcs') { them.s = m.s; them.l = m.l; showPartner(); }
        if (m.t === 'hcend') { them.s = m.s; them.done = true; result(); }
      },
      stop: function () { running = false; window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); },
      render: function () { if (myDone && them.done) endButtons(F.act); }
    };
  }

  /* ---------------- Live Pairs battle (one shared board, take turns) ---------------- */
  function MM(box, seed, meFirst) {
    var POOL = ['🐱', '🐰', '🐻', '🐼', '🐧', '🦊', '🐨', '🐹', '🐥', '🦄', '🍓', '🍑', '🧁', '🍩', '🍡', '🌸', '🌷', '🍀', '⭐', '🌙', '🎀', '🎈', '🧸', '🍰', '🐳', '🐙', '🦋', '🍉', '🥟'];
    var F = frame(box, '🃏 ' + t('mm'));
    var rand = CG.rng(seed), pool = POOL.slice(), pick = [];
    for (var i = 0; i < 8; i++) pick.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    var deck = pick.concat(pick);
    for (var j = deck.length - 1; j > 0; j--) { var k = Math.floor(rand() * (j + 1)); var tmp = deck[j]; deck[j] = deck[k]; deck[k] = tmp; }
    var myTurn = meFirst, open = [], done = {}, busy = false, pts = { me: 0, them: 0 }, flips = 0, over = false;
    F.body.innerHTML = '<div class="card stats"><div><b class="pm"></b><span class="nm1"></span></div><div><b class="pt"></b><span class="nm2"></span></div></div><div class="mgrid"></div>';
    var grid = F.body.querySelector('.mgrid'), cards = [];
    deck.forEach(function (e, idx) {
      var c = document.createElement('div'); c.className = 'mcard';
      c.innerHTML = '<div class="f">♡</div><div class="b"></div>'; c.querySelector('.b').textContent = e;
      c.onclick = function () { if (myTurn && !busy && !over) flip(idx, true); };
      grid.appendChild(c); cards.push(c);
    });
    function flip(idx, mine) {
      if (done[idx] || open.indexOf(idx) >= 0 || busy) return false;
      if (mine) Net.send({ t: 'mf', i: idx, n: flips });
      flips++;
      cards[idx].classList.add('flip'); open.push(idx); SFX.play('flip');
      if (open.length === 2) {
        var a = open[0], b = open[1];
        if (deck[a] === deck[b]) {
          SFX.play('match'); done[a] = done[b] = 1; cards[a].classList.add('done'); cards[b].classList.add('done'); open = [];
          if (myTurn) pts.me++; else pts.them++;
          if (Object.keys(done).length === 16) over = true;
        } else {
          busy = true; setTimeout(function () { SFX.play('miss'); }, 300);
          setTimeout(function () { cards[a].classList.remove('flip'); cards[b].classList.remove('flip'); open = []; busy = false; myTurn = !myTurn; status(); }, 900);
        }
      }
      status(); return true;
    }
    function status() {
      F.body.querySelector('.pm').textContent = pts.me; F.body.querySelector('.pt').textContent = pts.them;
      F.body.querySelector('.nm1').textContent = meP().av + ' ' + meP().name; F.body.querySelector('.nm2').textContent = pAv() + ' ' + pName();
      grid.classList.toggle('myturn', myTurn && !over);
      if (over) {
        var a = pts.me, b = pts.them;
        F.s.textContent = a > b ? t('lvWin', { n: meP().av + ' ' + meP().name }) : a < b ? t('lvWin', { n: pAv() + ' ' + pName() }) : t('tie');
        if (!status._c) { if (a > b) CG.confetti(45); SFX.play(a >= b ? 'win' : 'lose'); status._c = 1; }
        endButtons(F.act);
      } else F.s.textContent = (myTurn ? meP().av + ' ' + t('lvTurn') : pAv() + ' ' + t('lvTheir', { n: pName() })) + (flips === 0 ? ' · ' + t('lvPairsHow') : '');
    }
    status();
    return {
      onMsg: function (m) {
        if (m.t !== 'mf' || myTurn) return;
        if (busy) { setTimeout(function () { game && game.onMsg && game.onMsg(m); }, 950); return; }   // wait until the last miss flips back
        if (m.n === flips) flip(m.i, false);
      },
      render: function () { if (over) endButtons(F.act); }
    };
  }

  /* ---------------- wiring ---------------- */
  var wasConn = false;
  Net.on('status', function (s) { if (s === 'connected' && !wasConn) SFX.play('connect'); wasConn = s === 'connected'; render(); });
  Net.on('hello', function (m) { partner = m.who || null; render(); });
  var lastQ = 0; Net.on('quality', function () { if (Date.now() - lastQ > 5000 && !game) { lastQ = Date.now(); renderConn(); } });
  Net.on('vote', function (m) { votes.them = m.g || null; if (game && m.g === game.g && Net.role() === 'host' && votes.me === game.g) { var g = game.g; endGame(true); votes = { me: g, them: g }; } checkVotes(); render(); });
  Net.on('start', function (m) { if (Net.role() === 'guest') { endGame(true); begin(m); } });
  Net.on('lobby', function () { if (game) CG.toast(t('lvLeft', { n: pName() })); votes = { me: null, them: null }; endGame(); });
  Net.on('bye', function () { partner = null; votes = { me: null, them: null }; endGame(true); render(); });
  Net.on('msg', function (m) {
    if (!game || !game.onMsg) return;
    if (m.t === 'g' && m.g === game.g) game.onMsg(m.d);
    else if (['c4', 'hcs', 'hcend', 'mf'].indexOf(m.t) >= 0) game.onMsg(m);
  });
  document.addEventListener('langchange', render);

  function buildCards() {
    var wrap = $('liveCards'); if (!wrap || !window.LiveGames) return;
    wrap.innerHTML = '';
    Object.keys(LiveGames).forEach(function (k) {
      var g = LiveGames[k];
      var a = el('<a class="game mini" href="#"><span class="votes"></span><div class="ico"></div><div><h3></h3><p></p></div></a>');
      a.dataset.g = k; a.dataset.live = '1';
      a.querySelector('.ico').textContent = g.icon; a.querySelector('.ico').style.background = g.bg || '#ffe1ec';
      a.querySelector('h3').textContent = CG.lang() === 'zh' ? g.name.zh : g.name.en;
      a.querySelector('p').textContent = CG.lang() === 'zh' ? g.desc.zh : g.desc.en;
      a.addEventListener('click', onCardClick);
      wrap.appendChild(a);
    });
    var h = $('liveCardsH'); if (h) { h.querySelector('b').textContent = '📡 ' + t('lvLiveOnly'); h.querySelector('span').textContent = t('lvLiveOnlyD'); }
  }
  document.addEventListener('langchange', function () { buildCards(); render(); });

  window.Live = { render: render, start: function () {
    buildCards();
    document.querySelectorAll('a.game:not([data-live])').forEach(function (a) { a.addEventListener('click', onCardClick); });
    var room = new URLSearchParams(location.search).get('room');
    if (room && /^[a-z0-9]{3,12}$/.test(room)) { var r = CG.LS.get('room', null); if (!(r && r.code === room && r.role === 'host')) Net.join(room); else Net.resume(); }
    else Net.resume();
    render();
  } };
})();
