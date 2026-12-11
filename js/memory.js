/* Daily Pairs — one shared memory board per day (Malaysia/China time, UTC+8).
   Link: d = date, mv = moves, t = seconds, n/a = name/avatar of the sender. */
(function () {
  var POOL = ['🐱', '🐰', '🐻', '🐼', '🐧', '🦊', '🐨', '🐹', '🐥', '🦄', '🍓', '🍑', '🧁', '🍩', '🍡', '🌸', '🌷', '🍀', '⭐', '🌙', '☁️', '🎀', '🎈', '🧸', '🍰', '🐳', '🐙', '🦋', '🍉', '🥟'];
  var $ = function (id) { return document.getElementById(id); };
  var date, theirs, cards, open, moves, matched, t0, timer, busy, practice;

  function show(id) { ['setup', 'main'].forEach(function (x) { $(x).classList.toggle('hidden', x !== id); }); }
  function results() { return CG.LS.get('mm', {}); }

  function streak() {
    var r = results(), n = 0, d = new Date(CG.today8() + 'T00:00:00Z');
    if (!r[d.toISOString().slice(0, 10)]) d.setUTCDate(d.getUTCDate() - 1);   // today not played yet: count from yesterday
    while (r[d.toISOString().slice(0, 10)]) { n++; d.setUTCDate(d.getUTCDate() - 1); }
    return n;
  }

  function board(dateStr) {
    var rand = CG.rng(CG.hashStr('pairs-' + dateStr));
    var pool = POOL.slice(), pick = [];
    for (var i = 0; i < 8; i++) pick.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    var deck = pick.concat(pick);
    for (var j = deck.length - 1; j > 0; j--) { var k = Math.floor(rand() * (j + 1)); var tmp = deck[j]; deck[j] = deck[k]; deck[k] = tmp; }
    return deck;
  }

  function start(isPractice) {
    show('main');
    var h = CG.readHash();
    date = /^\d{4}-\d{2}-\d{2}$/.test(h.d || '') ? h.d : CG.today8();
    theirs = h.mv ? { mv: +h.mv, t: +h.t || 0, n: h.n || '?', a: h.a || '💌' } : null;
    practice = !!isPractice;
    $('dateline').textContent = CG.t('boardOf', { d: date });
    var tb = $('theirs');
    if (theirs) { tb.classList.remove('hidden'); tb.textContent = theirs.a + ' ' + CG.t('mmTheirs', { n: theirs.n, m: theirs.mv, t: theirs.t }); }
    else tb.classList.add('hidden');
    $('streak').textContent = streak() + '🔥';
    $('done').classList.add('hidden'); $('doneBtns').classList.add('hidden');

    var deck = board(date);
    cards = []; open = []; moves = 0; matched = 0; busy = false; t0 = null; clearInterval(timer);
    $('mv').textContent = '0'; $('tm').textContent = '0s';
    var g = $('grid'); g.innerHTML = '';
    deck.forEach(function (e, i) {
      var c = document.createElement('div'); c.className = 'mcard';
      c.innerHTML = '<div class="f">♡</div><div class="b"></div>'; c.querySelector('.b').textContent = e;
      c.onclick = function () { flip(i); };
      g.appendChild(c); cards.push({ e: e, el: c, done: false });
    });

    var mine = results()[date];
    if (mine && !practice) { finish(mine.m, mine.t, true); }
  }

  function flip(i) {
    var c = cards[i];
    if (busy || c.done || open.indexOf(i) >= 0 || !$('done').classList.contains('hidden')) return;
    if (!t0) { t0 = Date.now(); timer = setInterval(function () { $('tm').textContent = Math.round((Date.now() - t0) / 1000) + 's'; }, 500); }
    c.el.classList.add('flip'); open.push(i); SFX.play('flip');
    if (open.length === 2) {
      moves++; $('mv').textContent = moves;
      var a = cards[open[0]], b = cards[open[1]];
      if (a.e === b.e) {
        SFX.play('match'); a.done = b.done = true; a.el.classList.add('done'); b.el.classList.add('done'); open = []; matched++;
        if (matched === 8) { clearInterval(timer); var secs = Math.round((Date.now() - t0) / 1000); setTimeout(function () { finish(moves, secs, false); }, 450); }
      } else {
        busy = true; setTimeout(function () { SFX.play('miss'); }, 300);
        setTimeout(function () { a.el.classList.remove('flip'); b.el.classList.remove('flip'); open = []; busy = false; }, 750);
      }
    }
  }

  function finish(m, secs, already) {
    if (!already && !practice) {
      var r = results(); if (!r[date]) { r[date] = { m: m, t: secs }; CG.LS.set('mm', r); }
    }
    var mine = results()[date] || { m: m, t: secs };
    if (already) cards.forEach(function (c) { c.done = true; c.el.classList.add('done'); });
    $('mv').textContent = mine.m; $('tm').textContent = mine.t + 's'; $('streak').textContent = streak() + '🔥';
    $('done').classList.remove('hidden'); $('doneBtns').classList.remove('hidden');
    var big = $('dbig'), sub = $('dsub');
    big.textContent = already ? CG.t('alreadyDone', { m: mine.m }) : CG.t('mmDone', { m: m });
    sub.textContent = '';
    if (theirs) {
      var better = mine.m < theirs.mv || (mine.m === theirs.mv && mine.t < theirs.t);
      var same = mine.m === theirs.mv && mine.t === theirs.t;
      sub.textContent = same ? CG.t('tie') : better ? CG.t('youWon', { n: theirs.n }) : CG.t('youLost', { n: theirs.n });
      if (better && !already) CG.confetti(45);
    } else if (!already) CG.confetti(25);
    if (!already) SFX.play(theirs && !(mine.m < theirs.mv || (mine.m === theirs.mv && mine.t <= theirs.t)) ? 'lose' : 'win');
  }

  function send() {
    var p = CG.profile() || { name: '?', av: '💌' }, mine = results()[date];
    if (!mine) return;
    CG.share(CG.buildUrl({ d: date, mv: mine.m, t: mine.t, n: p.name, a: p.av }), '🃏 ' + CG.t('mm') + ' · ' + mine.m + ' ' + CG.t('moves'));
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('send').onclick = send;
    $('again').onclick = function () { start(true); };
    if (CG.profile()) start(false); else { show('setup'); CG.profileForm($('setup'), function () { start(false); }); }
  });
  window.addEventListener('hashchange', function () { start(false); });
  document.addEventListener('langchange', function () { if (date) { $('dateline').textContent = CG.t('boardOf', { d: date }); } });
})();
