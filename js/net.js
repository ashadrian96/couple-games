/* Live link between our two phones — same idea as the SRSC phone remote: PeerJS (WebRTC).
   One phone "hosts" a room code and shows a QR; the other scans it and joins. After that, messages go phone-to-phone.
   The room is remembered, so if a page reloads or the signal drops, both sides reconnect by themselves. */
(function () {
  var PREFIX = 'adrian-ranran-cg-';
  // STUN servers: two inside China (Xiaomi, Tencent) + Google for Malaysia; PeerJS's free TURN relays as a fallback.
  var ICE = [
    { urls: 'stun:stun.miwifi.com:3478' },
    { urls: 'stun:stun.qq.com:3478' },
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }
  ];
  var peer = null, conn = null, role = null, code = null, status = 'off';
  var handlers = {}, lastSeen = 0, pingT = null, retryT = null, retries = 0, rtt = 0, path = '';
  var SILENCE = 45000;   // China ↔ Malaysia relays can stall for a while: be patient before calling it dropped

  function emit(type, data) { (handlers[type] || []).forEach(function (f) { try { f(data); } catch (e) { console.error(e); } }); }
  function setStatus(s) { if (s !== status) { status = s; emit('status', s); } }
  function save() { CG.LS.set('room', code ? { code: code, role: role } : null); }

  function peerOpts() {
    var o = { config: { iceServers: ICE }, debug: 0 };
    var h = new URLSearchParams(location.search).get('peerhost');   // only for local testing
    if (h) { var p = h.split(':'); o.host = p[0]; o.port = +(p[1] || 9000); o.path = '/'; o.secure = false; }
    return o;
  }

  function wire(c) {
    if (conn && conn !== c) { try { conn.close(); } catch (e) {} }
    conn = c;
    c.on('open', function () { retries = 0; lastSeen = Date.now(); clearTimeout(retryT); setStatus('connected'); send({ t: 'hello', who: CG.profile() }); send({ t: 'ping', ts: Date.now() }); setTimeout(checkPath, 1500); });
    c.on('data', function (m) {
      lastSeen = Date.now();
      if (!m || typeof m !== 'object') return;
      if (m.t === 'ping') { send({ t: 'pong', ts: m.ts }); return; }
      if (m.t === 'pong') { if (m.ts) { rtt = Date.now() - m.ts; emit('quality', info()); } return; }
      if (m.t === 'bye') { emit('bye'); return; }
      emit('msg', m); emit(m.t, m);
    });
    c.on('close', function () { if (conn === c) { conn = null; lost(); } });
    c.on('error', function () { if (conn === c) { conn = null; lost(); } });
  }

  function lost() {
    if (!code) return;
    setStatus(role === 'host' ? 'waiting' : 'lost');
    if (role === 'guest') schedule(join, 2500);
  }
  function schedule(fn, ms) { clearTimeout(retryT); retryT = setTimeout(fn, ms); }

  function host(c) {
    stopPeer(); role = 'host'; code = c || (Math.random().toString(36).slice(2, 6) + Math.floor(Math.random() * 90 + 10));
    save(); setStatus('connecting');
    peer = new Peer(PREFIX + code, peerOpts());
    peer.on('open', function () { retries = 0; if (!conn) setStatus('waiting'); });
    peer.on('connection', function (c2) { wire(c2); });
    peer.on('disconnected', function () { try { peer.reconnect(); } catch (e) {} });
    peer.on('error', function (e) {
      // the old room id may still be held for a few seconds after a reload: try again
      if (e.type === 'unavailable-id') { retries++; setStatus(retries > 3 ? 'lost' : 'connecting'); schedule(function () { host(code); }, Math.min(2000 + retries * 500, 6000)); return; }
      if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') { setStatus('offline'); schedule(function () { host(code); }, 4000); }
    });
  }

  function join(c) {
    if (c) code = c;
    role = 'guest'; save();
    if (status !== 'lost') setStatus('connecting');
    var go = function () {
      var c2 = peer.connect(PREFIX + code, { reliable: true });
      wire(c2);
      // cross-border connections can take a while to find a route: wait up to ~45s while it's still trying
      var t0 = Date.now();
      (function waitOpen() {
        schedule(function () {
          if (status === 'connected') return;
          var pc = c2.peerConnection, ice = pc ? pc.iceConnectionState : 'new';
          if ((ice === 'checking' || ice === 'new') && Date.now() - t0 < 45000) return waitOpen();
          try { c2.close(); } catch (e) {} setStatus('lost'); join();
        }, 8000);
      })();
    };
    if (peer && peer.open && !peer.destroyed) { go(); return; }
    stopPeer();
    peer = new Peer(peerOpts());
    peer.on('open', go);
    peer.on('disconnected', function () { try { peer.reconnect(); } catch (e) {} });
    peer.on('error', function (e) {
      if (e.type === 'peer-unavailable') { setStatus('lost'); schedule(join, 3000); return; }   // host not online yet
      if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') { setStatus('offline'); stopPeer(); schedule(join, 4000); }
    });
  }

  function stopPeer() { clearTimeout(retryT); if (conn) { try { conn.close(); } catch (e) {} } conn = null; if (peer) { try { peer.destroy(); } catch (e) {} } peer = null; }

  function send(m) { if (conn && conn.open) { try { conn.send(m); return true; } catch (e) {} } return false; }

  function leave() {
    send({ t: 'bye' }); var c = code; code = null; role = null; save(); stopPeer(); setStatus('off');
    return c;
  }

  // keep-alive: notice a silent drop (e.g. phone screen locked) and reconnect
  pingT = setInterval(function () {
    if (status !== 'connected' || document.hidden) return;   // timers freeze in the background: don't judge then
    send({ t: 'ping', ts: Date.now() });
    if (Date.now() - lastSeen > SILENCE) { try { conn && conn.close(); } catch (e) {} conn = null; lost(); }
  }, 4000);

  // coming back to the page (after WeChat, locking the phone…): give it a grace period, then reconnect fast if needed
  document.addEventListener('visibilitychange', function () {
    if (document.hidden || !code) return;
    lastSeen = Date.now();
    if (status === 'connected' && conn && conn.open) { send({ t: 'ping', ts: Date.now() }); return; }
    if (peer && peer.disconnected && !peer.destroyed) { try { peer.reconnect(); } catch (e) {} }
    if (role === 'guest') { clearTimeout(retryT); join(); }
    else if (!peer || peer.destroyed) host(code);
  });

  function checkPath() {
    try {
      var pc = conn && conn.peerConnection; if (!pc) return;
      pc.getStats().then(function (st) {
        var pair = null, loc = {};
        st.forEach(function (r) { if (r.type === 'candidate-pair' && (r.nominated || r.selected) && r.state === 'succeeded') pair = r; if (r.type === 'local-candidate' || r.type === 'remote-candidate') loc[r.id] = r; });
        if (!pair) return;
        var a = loc[pair.localCandidateId], b = loc[pair.remoteCandidateId];
        path = (a && a.candidateType === 'relay') || (b && b.candidateType === 'relay') ? 'relay' : 'direct';
        emit('quality', info());
      });
    } catch (e) {}
  }
  function info() { return { rtt: rtt, path: path }; }

  function resume() {
    var r = CG.LS.get('room', null);
    if (!r || !r.code) return false;
    if (r.role === 'host') host(r.code); else join(r.code);
    return true;
  }

  window.Net = {
    host: host, join: join, send: send, leave: leave, resume: resume,
    on: function (t, f) { (handlers[t] = handlers[t] || []).push(f); },
    status: function () { return status; }, info: info, role: function () { return role; }, code: function () { return code; },
    link: function () {
      var u = location.href.split('#')[0].split('?')[0];
      var q = new URLSearchParams(location.search); var ph = q.get('peerhost');
      return u + '?room=' + code + (ph ? '&peerhost=' + ph : '');
    }
  };
  window.addEventListener('pagehide', function () { if (peer) { try { peer.destroy(); } catch (e) {} } });
})();
