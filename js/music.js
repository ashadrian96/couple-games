/* Background music: each phone adds its own songs once (saved in this browser with IndexedDB, never uploaded).
   On by default, volume 50%, always shuffles every song. Keeps playing from the same spot when you change page. */
(function () {
  CG.addStrings({
    en: { muTitle: 'Our music', muAdd: 'Add songs from this phone', muNone: 'No songs yet: add your MP3s (they stay on this phone only).',
      muVol: 'Volume', muClear: 'Remove all', muTapStart: 'Tap anywhere to start the music 🎵', muAdded: '{n} songs added 🎶', muShuffle: 'Shuffle all' },
    zh: { muTitle: '我们的音乐', muAdd: '从手机添加歌曲', muNone: '还没有歌曲：添加你的MP3（只保存在这台手机上）。',
      muVol: '音量', muClear: '全部删除', muTapStart: '点一下任意地方开始播放音乐 🎵', muAdded: '已添加 {n} 首歌 🎶', muShuffle: '随机播放全部' }
  });
  var t = CG.t;
  var DB = 'cg-music', ST = 'songs';
  var audio = new Audio(); audio.preload = 'auto';
  var songs = [];            // [{ id, name }]
  var order = [], pos = 0, curUrl = null, curId = null;
  var on = CG.LS.get('musicOn', true);
  var vol = CG.LS.get('musicVol', 0.5);
  audio.volume = vol;

  function db() {
    return new Promise(function (ok, no) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST, { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var x = d.transaction(ST, mode); var res = fn(x.objectStore(ST)); x.oncomplete = function () { ok(res && res.result !== undefined ? res.result : res); }; x.onerror = function () { no(x.error); }; }); }); }
  function listSongs() { return tx('readonly', function (s) { return s.getAll(); }).then(function (all) { return (all || []).map(function (x) { return { id: x.id, name: x.name }; }).sort(function (a, b) { return a.name.localeCompare(b.name); }); }); }
  function getBlob(id) { return tx('readonly', function (s) { return s.get(id); }).then(function (x) { return x && x.blob; }); }

  function clean(n) {
    return n.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/^[0-9a-f]{8}-/, '').replace(/_/g, ' ')
      .replace(/[\(\[]?\s*(official\s+)?(music\s+video|lyric\s+video|lyrics?|visualizer|audio|mv)\s*[\)\]]?/ig, '')
      .replace(/\s+-\s*$/, '').replace(/\s{2,}/g, ' ').trim() || n;
  }

  function shuffle() {
    order = songs.map(function (s) { return s.id; });
    for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = order[i]; order[i] = order[j]; order[j] = x; }
    if (curId && order.length > 1 && order[0] === curId) { order.push(order.shift()); }   // don't repeat the same song right away
    pos = 0;
  }

  function load(id, at) {
    return getBlob(id).then(function (blob) {
      if (!blob) return;
      if (curUrl) URL.revokeObjectURL(curUrl);
      curUrl = URL.createObjectURL(blob); curId = id;
      audio.src = curUrl;
      if (at) audio.addEventListener('loadedmetadata', function f() { audio.removeEventListener('loadedmetadata', f); try { audio.currentTime = at; } catch (e) {} });
      paint();
    });
  }
  function play() {
    if (!on || !songs.length) return;
    var p = audio.play();
    if (p && p.catch) p.catch(function () { waitForTap(); });
  }
  var waiting = false;
  function waitForTap() {
    if (waiting) return; waiting = true;
    var hint = document.querySelector('.mu-hint'); if (hint) hint.classList.remove('hidden');
    var go = function (e) { if (e && e.target && e.target.closest && e.target.closest('.mu-panel')) { waiting = false; document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); if (hint) hint.classList.add('hidden'); return; } waiting = false; document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true);
      if (hint) hint.classList.add('hidden'); if (on) audio.play().catch(function () {}); };
    document.addEventListener('pointerdown', go, true); document.addEventListener('keydown', go, true);
  }
  function next() { if (!songs.length) return; pos++; if (pos >= order.length) shuffle(); load(order[pos]).then(play); }
  function prev() { if (!songs.length) return; if (audio.currentTime > 4) { audio.currentTime = 0; return; } pos = Math.max(0, pos - 1); load(order[pos]).then(play); }
  audio.addEventListener('ended', next);
  audio.addEventListener('play', paint); audio.addEventListener('pause', paint);

  // remember where we are so the next page carries on
  function remember() { if (curId) try { sessionStorage.setItem('cg_mu', JSON.stringify({ id: curId, t: audio.currentTime, order: order, pos: pos })); } catch (e) {} }
  setInterval(remember, 1500); window.addEventListener('pagehide', remember);

  function addFiles(files) {
    var list = [].slice.call(files || []).filter(function (f) { return /^audio\//.test(f.type) || /\.(mp3|m4a|aac|ogg|wav|flac)$/i.test(f.name); });
    if (!list.length) return;
    tx('readwrite', function (s) { list.forEach(function (f) { s.put({ id: f.name + ':' + f.size, name: clean(f.name), blob: f }); }); })
      .then(refresh).then(function () { CG.toast(t('muAdded', { n: list.length })); if (!audio.src || audio.paused) { shuffle(); load(order[0]).then(play); } });
  }
  function clearAll() {
    audio.pause(); audio.removeAttribute('src'); curId = null;
    tx('readwrite', function (s) { s.clear(); }).then(refresh);
  }
  function refresh() { return listSongs().then(function (l) { songs = l; paint(); }); }

  /* ---------- UI: floating button + panel ---------- */
  var btn, panel;
  function build() {
    btn = document.createElement('button'); btn.className = 'mu-btn'; btn.setAttribute('aria-label', 'Music');
    btn.onclick = function () { panel.classList.toggle('hidden'); paint(); };
    panel = document.createElement('div'); panel.className = 'mu-panel hidden';
    panel.innerHTML = '<div class="mu-head"><b class="mu-t"></b><span class="mu-sh"></span></div>' +
      '<div class="mu-now"></div>' +
      '<div class="mu-ctl"><button class="mu-pv">⏮</button><button class="mu-pp">▶</button><button class="mu-nx">⏭</button></div>' +
      '<label class="mu-vol"><span class="mu-vl"></span><span class="mu-ic">🔉</span><input type="range" min="0" max="100" step="1"><span class="mu-vn"></span></label>' +
      '<div class="mu-row"><label class="btn small blue mu-add"><span></span><input type="file" accept="audio/*,.mp3,.m4a" multiple hidden></label>' +
      '<button class="btn ghost small mu-clr"></button></div><p class="hint mu-none"></p>';
    var hint = document.createElement('div'); hint.className = 'mu-hint hidden';
    document.body.appendChild(btn); document.body.appendChild(panel); document.body.appendChild(hint);
    panel.querySelector('.mu-pp').onclick = function () {
      if (!songs.length) return;
      if (audio.paused) { on = true; CG.LS.set('musicOn', true); if (!audio.src) { shuffle(); load(order[0]).then(play); } else play(); }
      else { on = false; CG.LS.set('musicOn', false); audio.pause(); }
    };
    panel.querySelector('.mu-nx').onclick = function () { on = true; CG.LS.set('musicOn', true); next(); };
    panel.querySelector('.mu-pv').onclick = function () { on = true; CG.LS.set('musicOn', true); prev(); };
    var r = panel.querySelector('input[type=range]'); r.value = Math.round(vol * 100);
    r.oninput = function () { vol = r.value / 100; audio.volume = vol; CG.LS.set('musicVol', vol); paint(); };
    panel.querySelector('.mu-add input').onchange = function (e) { addFiles(e.target.files); e.target.value = ''; };
    panel.querySelector('.mu-clr').onclick = clearAll;
    document.addEventListener('langchange', paint);
  }
  function paint() {
    if (!btn) return;
    btn.textContent = audio.paused || !songs.length ? '🎵' : '🎶';
    btn.classList.toggle('playing', !audio.paused);
    panel.querySelector('.mu-t').textContent = '🎵 ' + t('muTitle');
    panel.querySelector('.mu-sh').textContent = '🔀 ' + t('muShuffle');
    var cur = songs.filter(function (s) { return s.id === curId; })[0];
    panel.querySelector('.mu-now').textContent = cur ? cur.name : '—';
    panel.querySelector('.mu-pp').textContent = audio.paused ? '▶' : '⏸';
    panel.querySelector('.mu-vl').textContent = t('muVol');
    panel.querySelector('.mu-ic').textContent = vol === 0 ? '🔇' : vol < .5 ? '🔈' : vol < .8 ? '🔉' : '🔊';
    panel.querySelector('.mu-vn').textContent = Math.round(vol * 100);
    panel.querySelector('.mu-add span').textContent = '＋ ' + t('muAdd');
    panel.querySelector('.mu-clr').textContent = t('muClear');
    panel.querySelector('.mu-clr').classList.toggle('hidden', !songs.length);
    var none = panel.querySelector('.mu-none'); none.textContent = t('muNone'); none.classList.toggle('hidden', !!songs.length);
    document.querySelector('.mu-hint').textContent = t('muTapStart');
  }

  function init() {
    build();
    refresh().then(function () {
      if (!songs.length) { paint(); return; }
      var saved = null; try { saved = JSON.parse(sessionStorage.getItem('cg_mu') || 'null'); } catch (e) {}
      var ids = songs.map(function (s) { return s.id; });
      if (saved && ids.indexOf(saved.id) >= 0 && saved.order && saved.order.every(function (x) { return ids.indexOf(x) >= 0; }) && saved.order.length === ids.length) {
        order = saved.order; pos = saved.pos || 0; load(saved.id, saved.t).then(play);
      } else { shuffle(); load(order[0]).then(play); }
    }).catch(function () { paint(); });
  }
  window.Music = { audio: audio, addFiles: addFiles, songs: function () { return songs; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
