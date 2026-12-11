/* Kitty Four — Connect Four played by passing links / QR codes.
   Link holds: g = game id, m = moves (column digits), n1/a1 + n2/a2 = names/avatars. Player 1 always moves first. */
(function () {
  var ROWS = 6, COLS = 7;
  var st = null;        // { g, m, n1, a1, n2, a2 }
  var me = 0;           // 1 or 2 on this device
  var pending = null;   // column chosen but not sent yet

  var $ = function (id) { return document.getElementById(id); };
  function mem() { return CG.LS.get('c4', {}); }
  function remember(g, data) { var all = mem(); all[g] = Object.assign(all[g] || {}, data); CG.LS.set('c4', all); }

  function grid(moves) {
    var g = []; for (var r = 0; r < ROWS; r++) { g.push(new Array(COLS).fill(0)); }
    var last = null;
    for (var i = 0; i < moves.length; i++) {
      var c = +moves[i];
      for (var r2 = ROWS - 1; r2 >= 0; r2--) { if (!g[r2][c]) { g[r2][c] = (i % 2) + 1; last = [r2, c]; break; } }
    }
    return { g: g, last: last };
  }
  function winner(g) {
    var dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var p = g[r][c]; if (!p) continue;
      for (var d = 0; d < 4; d++) {
        var cells = [[r, c]];
        for (var k = 1; k < 4; k++) {
          var rr = r + dirs[d][0] * k, cc = c + dirs[d][1] * k;
          if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || g[rr][cc] !== p) break;
          cells.push([rr, cc]);
        }
        if (cells.length === 4) return { p: p, cells: cells };
      }
    }
    return null;
  }
  function colFull(g, c) { return g[0][c] !== 0; }

  function show(id) { ['setup', 'play', 'who'].forEach(function (x) { $(x).classList.toggle('hidden', x !== id); }); }

  function needProfile(then) {
    var p = CG.profile(); if (p) return then(p);
    show('setup'); CG.profileForm($('setup'), function (p2) { then(p2); });
  }

  function newGame(p) {
    st = { g: Math.random().toString(36).slice(2, 8), m: '', n1: p.name, a1: p.av, n2: '', a2: '' };
    me = 1; remember(st.g, { me: 1 });
    history.replaceState(null, '', CG.buildUrl(st));
    render();
  }

  function load() {
    var h = CG.readHash();
    if (!h.g) { needProfile(newGame); return; }
    st = { g: h.g, m: (h.m || '').replace(/[^0-6]/g, ''), n1: h.n1 || '?', a1: h.a1 || '🐱', n2: h.n2 || '', a2: h.a2 || '' };
    pending = null;
    var known = mem()[st.g];
    if (known && known.me) { me = known.me; render(); return; }
    if (!st.n2) {  // second player joining for the first time
      needProfile(function (p) {
        if (p.name === st.n1) { me = 1; remember(st.g, { me: 1 }); render(); return; }
        st.n2 = p.name; st.a2 = p.av; me = 2;
        remember(st.g, { me: 2 }); history.replaceState(null, '', CG.buildUrl(st)); render();
      });
      return;
    }
    // Both names known but this device is new → ask
    show('who'); var box = $('whoBtns'); box.innerHTML = '';
    [1, 2].forEach(function (n) {
      var b = document.createElement('button'); b.className = 'btn ' + (n === 1 ? '' : 'blue');
      b.textContent = st['a' + n] + ' ' + st['n' + n];
      b.onclick = function () { me = n; remember(st.g, { me: n }); render(); };
      box.appendChild(b);
    });
  }

  function render() {
    show('play');
    var moves = st.m + (pending !== null ? String(pending) : '');
    var G = grid(moves), W = winner(G.g);
    var full = moves.length >= ROWS * COLS;
    var turn = (st.m.length % 2) + 1;   // whose turn in the SENT state
    var done = !!W || full;

    // players
    [1, 2].forEach(function (n) {
      var el = $('pl' + n);
      el.querySelector('.av').textContent = st['a' + n] || '❔';
      el.querySelector('.nm').textContent = (st['n' + n] || '…') + (me === n ? ' (' + CG.t('you') + ')' : '');
      el.classList.toggle('turn', !done && turn === n);
    });

    // board
    var b = $('board'); b.innerHTML = '';
    var winSet = {}; if (W) W.cells.forEach(function (x) { winSet[x[0] + ',' + x[1]] = 1; });
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var cell = document.createElement('div'); var p = G.g[r][c];
      cell.className = 'cell' + (p ? ' p' + p : '') + (winSet[r + ',' + c] ? ' win' : '');
      if (p) {
        var pc = document.createElement('span'); pc.className = 'pc'; pc.textContent = st['a' + p] || (p === 1 ? '🐱' : '🐰');
        var isLast = G.last && G.last[0] === r && G.last[1] === c;
        if (!isLast) pc.style.animation = 'none';
        cell.appendChild(pc);
        if (pending !== null && isLast) cell.classList.add('pending');
      }
      cell.dataset.c = c;
      cell.onclick = onTap;
      b.appendChild(cell);
    }

    // status + actions
    var s = $('status'), a = $('actions'); a.innerHTML = '';
    var sentCount = (mem()[st.g] || {}).sent;
    if (W) {
      s.innerHTML = '<div class="big"></div>'; s.firstChild.textContent = CG.t('wins', { n: st['a' + W.p] + ' ' + st['n' + W.p] });
      if (!render._celebrated) { CG.confetti(W.p === me ? 45 : 15); SFX.play(W.p === me ? 'win' : 'lose'); render._celebrated = true; }
      if (pending !== null) addBtn(CG.t('sendMove'), '', send);
      else if (sentCount === st.m.length) addBtn(CG.t('resend'), 'blue', function () { shareCurrent(); });
      addBtn(CG.t('rematch'), 'ghost', rematch);
    } else if (full) {
      s.textContent = CG.t('draw');
      if (pending !== null) addBtn(CG.t('sendMove'), '', send);
      addBtn(CG.t('rematch'), 'ghost', rematch);
    } else if (turn === me) {
      if (pending === null) { s.textContent = CG.t('yourTurn') + ' ' + CG.t('tapCol'); }
      else { s.textContent = CG.t('yourTurn'); addBtn(CG.t('undo'), 'ghost', function () { pending = null; render(); }); addBtn(CG.t('sendMove'), '', send); }
    } else {
      var other = st['n' + (me === 1 ? 2 : 1)] || CG.t('partner');
      if (sentCount === st.m.length) { s.textContent = CG.t('sentWait', { n: other }); addBtn(CG.t('resend'), 'blue', function () { shareCurrent(); }); }
      else if (!st.m.length && me === 2) { s.textContent = CG.t('theirTurn', { n: other }); }
      else { s.textContent = CG.t('theirTurn', { n: other }); }
      addBtn(CG.t('newGame'), 'ghost', function () { needProfile(newGame); });
    }
    function addBtn(label, cls, fn) { var x = document.createElement('button'); x.className = 'btn ' + cls; x.textContent = label; x.onclick = fn; a.appendChild(x); }
  }

  function onTap(e) {
    var c = +e.currentTarget.dataset.c;
    var turn = (st.m.length % 2) + 1;
    var G = grid(st.m);
    if (winner(G.g) || turn !== me) return;
    if (colFull(G.g, c)) { CG.toast('🙅'); return; }
    pending = c; render(); SFX.play('drop');
  }

  function send() {
    if (pending === null) return;
    st.m += String(pending); pending = null;
    remember(st.g, { sent: st.m.length });
    history.replaceState(null, '', CG.buildUrl(st));
    render(); shareCurrent();
  }
  function shareCurrent() {
    var other = st['n' + (me === 1 ? 2 : 1)];
    CG.share(CG.buildUrl(st), '🐱 ' + CG.t('c4') + (other ? ' → ' + other : ''));
  }
  function rematch() { render._celebrated = false; needProfile(function (p) { newGame(p); }); }

  window.addEventListener('hashchange', function () { render._celebrated = false; load(); });
  document.addEventListener('langchange', function () { if (st) render(); });
  document.addEventListener('DOMContentLoaded', load);
})();
