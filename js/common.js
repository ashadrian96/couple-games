/* Shared helpers: language, profile, share sheet with QR, toast, confetti, seeded random. */
(function () {
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('cg_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('cg_' + k, JSON.stringify(v)); } catch (e) {} }
  };

  var AVATARS = ['🐱', '🐰', '🐻', '🐼', '🐧', '🦊', '🐨', '🐹', '🐥', '🦄'];
  var PLAYERS = [{ name: 'Adrian', av: '👦🏻' }, { name: '冉冉', av: '👧🏻' }];

  var STR = {
    en: {
      title: "Adrian & 冉冉's Game Room", tagline: 'Cute games for two, across any distance 💌',
      you: 'You', yourName: 'Your name', pickAvatar: 'Pick your buddy', save: 'Save',
      edit: 'Switch', whoPlays: 'Who’s playing?', hello: 'Hi', back: '← Home', lang: '中文',
      c4: 'Kitty Four', c4d: 'Drop pieces, get 4 in a row. Take turns by sending a QR!',
      hc: 'Heart Catcher', hcd: 'Catch falling hearts in 30s. Beat each other’s score!',
      mm: 'Daily Pairs', mmd: 'Same cute board for both of you every day. Fewer moves wins!',
      turnbased: 'Take turns', challenge: 'Beat my score', daily: 'New every day',
      share: 'Send to your partner', shareHint: 'Screenshot this QR and send it on WeChat / WhatsApp. They long-press the image → “Scan QR code” (识别图中二维码).',
      copy: 'Copy link', copied: 'Link copied!', shareBtn: 'Share…', close: 'Close',
      newGame: 'New game', yourTurn: 'Your turn!', theirTurn: 'Waiting for {n}…',
      sendMove: 'Send my move ✓', undo: 'Undo', sentWait: 'Move sent! Waiting for {n}’s reply 💤',
      wins: '{n} wins! 🎉', draw: 'It’s a draw! 🤝', rematch: 'Rematch', join: 'Join this game as',
      tapCol: 'Tap a column to drop your piece', resend: 'Show QR again', whoAreYou: 'Who are you in this game?',
      start: 'Start', score: 'Score', time: 'Time', lives: 'Lives', play: 'Play!', playAgain: 'Play again',
      toBeat: '{n} scored {s} — can you beat it?', yourScore: 'Your score: {s}',
      youWon: 'You beat {n}! 🏆', youLost: '{n} wins this round 😝', tie: 'Exactly tied! 💞',
      sendChallenge: 'Send challenge 💌', hcHow: 'Drag or use ← → to move. 💖 +1 · 💝 +3 · ⭐ +5 · 💔 lose a life!',
      moves: 'Moves', best: 'Best', streak: 'Streak', mmDone: 'Board cleared in {m} moves!',
      mmTheirs: '{n} cleared today’s board in {m} moves ({t}s). Your turn!', sendResult: 'Send my result 💌',
      boardOf: 'Board of {d}', alreadyDone: 'You already finished this board: {m} moves.', tryAgain: 'Practice again',
      setupFirst: 'Set your name first ✨', partner: 'your partner'
    },
    zh: {
      title: 'Adrian 和 冉冉 的小游戏屋', tagline: '两个人的可爱小游戏，距离再远也能一起玩 💌',
      you: '你', yourName: '你的名字', pickAvatar: '选一个小伙伴', save: '保存',
      edit: '切换', whoPlays: '谁在玩？', hello: '嗨', back: '← 首页', lang: 'EN',
      c4: '喵喵四子棋', c4d: '轮流落子，连成四个就赢！用二维码传给对方。',
      hc: '接爱心', hcd: '30秒内接住掉下来的爱心，挑战对方的分数！',
      mm: '每日翻翻乐', mmd: '每天同一个可爱棋盘，步数少的人赢！',
      turnbased: '轮流玩', challenge: '挑战分数', daily: '每日更新',
      share: '发给你的另一半', shareHint: '截图这个二维码，用微信/WhatsApp发给对方。对方长按图片 → “识别图中二维码”。',
      copy: '复制链接', copied: '链接已复制！', shareBtn: '分享…', close: '关闭',
      newGame: '新游戏', yourTurn: '轮到你啦！', theirTurn: '等待 {n}…',
      sendMove: '发送这一步 ✓', undo: '撤回', sentWait: '已发送！等 {n} 回复 💤',
      wins: '{n} 赢了！🎉', draw: '平局！🤝', rematch: '再来一局', join: '加入游戏，名字是',
      tapCol: '点一列放下你的棋子', resend: '再显示二维码', whoAreYou: '这局你是谁？',
      start: '开始', score: '分数', time: '时间', lives: '生命', play: '开始玩！', playAgain: '再玩一次',
      toBeat: '{n} 得了 {s} 分 —— 你能超过吗？', yourScore: '你的分数：{s}',
      youWon: '你赢了 {n}！🏆', youLost: '这局 {n} 赢了 😝', tie: '完全平手！💞',
      sendChallenge: '发送挑战 💌', hcHow: '拖动或用 ← → 移动。💖 +1 · 💝 +3 · ⭐ +5 · 💔 扣一条命！',
      moves: '步数', best: '最佳', streak: '连续', mmDone: '用了 {m} 步完成！',
      mmTheirs: '{n} 今天用了 {m} 步（{t}秒）完成。轮到你啦！', sendResult: '发送我的成绩 💌',
      boardOf: '{d} 的棋盘', alreadyDone: '这个棋盘你已经完成了：{m} 步。', tryAgain: '再练一次',
      setupFirst: '先设置你的名字 ✨', partner: '对方'
    }
  };

  var lang = LS.get('lang', (navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en');

  function t(key, vars) {
    var s = (STR[lang] && STR[lang][key]) || STR.en[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }
  function applyI18n(root) {
    (root || document).querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }
  function toggleLang() { lang = lang === 'en' ? 'zh' : 'en'; LS.set('lang', lang); applyI18n(); document.dispatchEvent(new Event('langchange')); }

  // Profile
  function profile() {
    var p = LS.get('profile', null); if (!p) return null;
    for (var i = 0; i < PLAYERS.length; i++) if (PLAYERS[i].name === p.name) return { name: PLAYERS[i].name, av: PLAYERS[i].av };
    return null;   // old free-text profile → ask again
  }
  function setProfile(p) { LS.set('profile', p); }

  // Hash params (everything lives in the link, so no server is needed)
  function readHash() {
    var o = {}; var h = location.hash.replace(/^#/, '');
    if (!h) return o;
    h.split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) o[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    return o;
  }
  function buildUrl(params) {
    var base = location.href.split('#')[0];
    var parts = Object.keys(params).filter(function (k) { return params[k] !== undefined && params[k] !== ''; })
      .map(function (k) { return k + '=' + encodeURIComponent(params[k]); });
    return base + '#' + parts.join('&');
  }

  // Seeded random (same seed → same sequence on both phones)
  function rng(seed) {
    var a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // Today's date in Malaysia/China time (both UTC+8)
  function today8() { var d = new Date(Date.now() + 8 * 3600 * 1000); return d.toISOString().slice(0, 10); }

  // Toast + confetti
  function toast(msg) {
    var el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }
  function confetti(n) {
    var bits = ['💖', '💕', '✨', '🌸', '⭐', '💗', '🎀'];
    for (var i = 0; i < (n || 30); i++) {
      var c = document.createElement('div'); c.className = 'confetti';
      c.textContent = bits[i % bits.length];
      c.style.left = Math.random() * 100 + 'vw';
      c.style.animationDuration = (1.8 + Math.random() * 1.8) + 's';
      c.style.animationDelay = Math.random() * .6 + 's';
      document.body.appendChild(c);
      setTimeout(function (el) { el.remove(); }, 4500, c);
    }
  }

  // Share sheet with QR code (QR library is bundled locally, no CDN)
  function share(url, title) {
    var bg = document.querySelector('.sheet-bg');
    if (!bg) {
      bg = document.createElement('div'); bg.className = 'sheet-bg';
      bg.innerHTML = '<div class="sheet"><h2 class="st"></h2><div class="qr"></div>' +
        '<p class="hint" data-i18n="shareHint"></p><input class="linkbox" readonly>' +
        '<div class="row"><button class="btn blue small cp" data-i18n="copy"></button>' +
        '<button class="btn small sh" data-i18n="shareBtn"></button>' +
        '<button class="btn ghost small cl" data-i18n="close"></button></div></div>';
      document.body.appendChild(bg);
      bg.addEventListener('click', function (e) { if (e.target === bg) bg.classList.remove('show'); });
      bg.querySelector('.cl').onclick = function () { bg.classList.remove('show'); };
      bg.querySelector('.cp').onclick = function () {
        var u = bg._url;
        var done = function () { toast(t('copied')); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(u).then(done, fallback);
        else fallback();
        function fallback() { var i = bg.querySelector('.linkbox'); i.select(); try { document.execCommand('copy'); done(); } catch (e) {} }
      };
      bg.querySelector('.sh').onclick = function () {
        if (navigator.share) navigator.share({ title: t('title'), text: bg._title, url: bg._url }).catch(function () {});
        else bg.querySelector('.cp').click();
      };
    }
    bg._url = url; bg._title = title || '';
    applyI18n(bg);
    bg.querySelector('.st').textContent = title || t('share');
    bg.querySelector('.linkbox').value = url;
    var qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    bg.querySelector('.qr').innerHTML = qr.createImgTag(6, 8, 'QR');
    if (!navigator.share) bg.querySelector('.sh').classList.add('hidden');
    bg.classList.add('show');
  }

  // Profile editor (used on hub + when a game needs a name)
  function profileForm(container, onSave) {
    var cur = profile();
    container.innerHTML = '<h2 data-i18n="whoPlays"></h2><div class="who2"></div>';
    var box = container.querySelector('.who2');
    PLAYERS.forEach(function (pl) {
      var b = document.createElement('button'); b.type = 'button';
      b.className = 'whobtn' + (cur && cur.name === pl.name ? ' on' : '');
      b.innerHTML = '<span class="wav"></span><span class="wnm"></span>';
      b.querySelector('.wav').textContent = pl.av; b.querySelector('.wnm').textContent = pl.name;
      b.onclick = function () { setProfile({ name: pl.name, av: pl.av }); onSave && onSave(profile()); };
      box.appendChild(b);
    });
    applyI18n(container);
  }

  function wireHeader() {
    var box = document.querySelector('.lang');
    if (!box) return;
    box.innerHTML = '<button type="button" data-l="en">EN</button><button type="button" data-l="zh">中文</button>';
    function paint() { box.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.l === lang); b.setAttribute('aria-pressed', b.dataset.l === lang); }); }
    box.querySelectorAll('button').forEach(function (b) { b.onclick = function () { if (b.dataset.l !== lang) toggleLang(); }; });
    document.addEventListener('langchange', paint);
    paint();
  }

  function addStrings(o) { Object.keys(o).forEach(function (l) { STR[l] = STR[l] || {}; Object.assign(STR[l], o[l]); }); }

  window.CG = { addStrings: addStrings, t: t, applyI18n: applyI18n, LS: LS, profile: profile, setProfile: setProfile, AVATARS: AVATARS,
    readHash: readHash, buildUrl: buildUrl, rng: rng, hashStr: hashStr, today8: today8, toast: toast,
    confetti: confetti, share: share, profileForm: profileForm, PLAYERS: PLAYERS, wireHeader: wireHeader,
    lang: function () { return lang; } };

  document.addEventListener('DOMContentLoaded', function () { wireHeader(); applyI18n(); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.btn, .lang button, .whobtn, .avatars button, .mu-ctl button'); if (b && window.SFX) SFX.play('click'); }, true);
})();
