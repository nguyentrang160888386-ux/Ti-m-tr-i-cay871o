/* Ma Sói – VOICE CHAT (WebRTC mesh, chỉ âm thanh, ≤12 người).
   window.MsVoice.create({ net, selfId, iceServers, relayOnly, onEvent }) → controller.
   - Báo hiệu đi qua net.signal(toPid, data) / sự kiện {t:'rtc', from, data} của lớp mạng (net-local.js | net-ws.js).
   - Người có id nhỏ hơn (so chuỗi) là bên gửi offer → không bao giờ đụng offer (glare). Bên kia gửi 'h' (hello) khi tạo xong.
   - Bên GỬI được ép theo từng người: mỗi peer có 1 track nhân bản riêng (track.clone()), bật/tắt `.enabled` theo
     policy.send(peerId) && !muted && (!ptt || đang giữ phím). Bên NHẬN: 1 thẻ <audio> ẩn mỗi peer, `.muted`/volume + tắt hẳn
     track thu theo policy.hear(peerId) && loa bật && không bị mình tắt tiếng riêng.
   - Phát hiện tiếng nói (VAD) bằng AnalyserNode lấy mẫu setInterval 100 ms (KHÔNG dùng rAF: khung xem trước có thể đóng băng rAF).
   Quyền riêng tư: không bao giờ log SDP/candidate. Lưu ý: ứng viên ICE "host" (và srflx) có thể lộ IP cục bộ/công cộng cho những
   người cùng bàn; đặt opts.relayOnly = true (kèm TURN trong opts.iceServers) để chỉ đi qua relay (iceTransportPolicy:'relay').
   Tin báo hiệu gói trong data = { k:'o'|'a'|'c'|'h'|'r', s: <id phiên của peer>, n?, sdp?, cs?: [candidate…] }. */
(function (root) {
  'use strict';

  const DEFAULT_ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
  const MAX_PEERS = 12;
  const KINDS = { o: 1, a: 1, c: 1, h: 1, r: 1 };   // offer · answer · candidates · hello · xin ICE restart
  const Q_MAX = 20, Q_TTL = 30000, Q_SENDERS = 16;    // hàng đợi tin của người chưa có trong setPeers
  const OPEN = 0.035, CLOSE = 0.02, HANG = 200, TICK = 100, LEVEL_EMIT = 150;
  const RECOVER_MS = 4000, CONNECT_MS = 12000, MAX_RESTARTS = 6, MAX_BITRATE = 24000;
  const AC = root.AudioContext || root.webkitAudioContext;
  const noop = () => {};
  const rand = () => Math.random().toString(36).slice(2, 10);
  const ALLOW = () => true;

  function create(opts) {
    opts = opts || {};
    const net = opts.net;
    const iceServers = opts.iceServers || DEFAULT_ICE;
    const relayOnly = !!opts.relayOnly;
    // selfId có thể chưa có lúc tạo (net-ws chỉ biết id sau 'hello') → đọc lười
    const myId = () => String(opts.selfId || (net && net.self && net.self.id) || '');

    let destroyed = false;
    let ctx = null;                       // AudioContext (VAD)
    let micState = 'off';                 // 'off'|'requesting'|'on'|'denied'|'nodevice'|'insecure'|'unsupported'|'error'
    let micToken = 0, micPending = null;
    let muted = false, ptt = false, pttHeld = false, speaker = true;
    let policy = { send: ALLOW, hear: ALLOW };
    let wanted = [], needReconcile = false;
    const local = { stream: null, track: null, owned: false, meter: null };
    const peers = new Map();              // id → peer
    const prefs = new Map();              // id → { muted, vol } (sống lâu hơn peer)
    const pre = new Map();                // id → [{at, d}] tin tới trước khi setPeers có người đó
    const retired = new Map();            // id → [phiên cũ của peer đã bỏ] để bỏ qua tin muộn
    const docEvents = ['pointerdown', 'touchend', 'keydown', 'click', 'visibilitychange'];
    let unsubNet = null, timer = 0, stQueued = false;

    /* ---------- sự kiện ra ngoài ---------- */
    const emit = (e) => { if (destroyed) return; try { if (opts.onEvent) opts.onEvent(e); } catch (err) { /* lỗi của người nghe không được làm hỏng voice */ } };
    const changed = () => {   // gộp nhiều thay đổi liên tiếp thành 1 sự kiện 'state'
      if (stQueued || destroyed) return;
      stQueued = true;
      Promise.resolve().then(() => { stQueued = false; emit({ type: 'state', state: getState() }); });
    };
    const fail = (reason) => { emit({ type: 'error', reason }); return reason; };
    const safe = (fn, id) => { try { return !!fn(id); } catch (e) { return false; } };   // policy lỗi → chặn (an toàn)
    const pref = (id) => { let p = prefs.get(id); if (!p) { p = { muted: false, vol: 1 }; prefs.set(id, p); } return p; };

    /* ---------- AudioContext + đo mức ---------- */
    function ensureCtx() {
      if (ctx || destroyed || !AC) return ctx;
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; } }
      return ctx;
    }
    function resumeCtx() {
      if (!ctx || (ctx.state !== 'suspended' && ctx.state !== 'interrupted')) return;
      try { const r = ctx.resume(); if (r && r.catch) r.catch(noop); } catch (e) { /* */ }
    }
    function makeMeter(stream) {
      if (!ensureCtx()) return null;
      try {
        const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
        an.fftSize = 256; an.smoothingTimeConstant = 0;
        src.connect(an);   // KHÔNG nối ra destination: chỉ đo, không phát lại
        return { src, an, buf: new Uint8Array(an.fftSize), s: 0, level: 0, speaking: false, hang: 0, lastEmit: 0 };
      } catch (e) { return null; }
    }
    function closeMeter(m) { if (!m) return; try { m.src.disconnect(); } catch (e) { /* */ } try { m.an.disconnect(); } catch (e) { /* */ } }
    // active=false (đang bị tắt/ép câm) → về 0 ngay, không đợi suy giảm
    function stepMeter(m, now, active) {
      let rms = 0;
      if (active && ctx && ctx.state === 'running') {
        m.an.getByteTimeDomainData(m.buf);
        let sum = 0;
        for (let i = 0; i < m.buf.length; i++) { const v = (m.buf[i] - 128) / 128; sum += v * v; }
        rms = Math.sqrt(sum / m.buf.length);
      }
      const was = m.speaking;
      if (!active) { m.s = 0; m.speaking = false; m.hang = 0; }
      else {
        m.s = rms > m.s ? rms * 0.6 + m.s * 0.4 : rms * 0.35 + m.s * 0.65;   // lên nhanh, xuống chậm
        if (!m.speaking) { if (m.s >= OPEN) { m.speaking = true; m.hang = now + HANG; } }
        else if (m.s > CLOSE) m.hang = now + HANG;
        else if (now >= m.hang) m.speaking = false;
      }
      m.level = Math.min(1, m.s * 4);
      return was !== m.speaking;
    }
    function meterEvent(id, m, now, edge) {
      if (edge || (m.speaking && now - m.lastEmit >= LEVEL_EMIT)) {
        m.lastEmit = now;
        emit({ type: 'speaking', id, speaking: m.speaking, level: Math.round(m.level * 1000) / 1000 });
      }
    }
    function tick() {
      if (destroyed) return;
      if (needReconcile && myId()) reconcile();
      const now = Date.now();
      if (local.meter) meterEvent('self', local.meter, now, stepMeter(local.meter, now, selfTransmitting()));
      peers.forEach((p) => { if (p.meter) meterEvent(p.id, p.meter, now, stepMeter(p.meter, now, hearOK(p.id))); });
    }

    /* ---------- chính sách gửi / nghe ---------- */
    const selfTransmitting = () => micState === 'on' && !muted && (!ptt || pttHeld);
    const canSend = (id) => selfTransmitting() && safe(policy.send, id);
    const hearOK = (id) => speaker && !pref(id).muted && safe(policy.hear, id);

    function applySend(p) {
      if (!p.sender || p.closed) return;
      const src = local.track;
      if (src && src.readyState === 'live') {
        if (!p.track || p.track.readyState !== 'live') {
          if (p.track && p.trackOwned) { try { p.track.stop(); } catch (e) { /* */ } }
          let tr = null, owned = false;
          try {
            const cloned = src.clone();
            if (cloned && cloned.readyState === 'live') { tr = cloned; owned = true; }
          } catch (e) { /* iOS/Safari đôi khi không clone được track mic */ }
          if (!tr) { tr = src; owned = false; }
          p.track = tr;
          p.trackOwned = owned;
          try { const r = p.sender.replaceTrack(p.track); if (r && r.catch) r.catch(noop); } catch (e) { /* */ }
        }
        if (p.trackOwned) {
          p.track.enabled = canSend(p.id);
        } else {
          // Fallback dùng chung track gốc: nếu không được gửi tới peer này thì tháo track khỏi sender thay vì tắt track gốc
          const ok = canSend(p.id);
          if (ok) {
            p.track.enabled = selfTransmitting();
            try { if (p.sender.track !== p.track) { const r = p.sender.replaceTrack(p.track); if (r && r.catch) r.catch(noop); } } catch (e) { /* */ }
          } else {
            try { if (p.sender.track) { const r = p.sender.replaceTrack(null); if (r && r.catch) r.catch(noop); } } catch (e) { /* */ }
          }
        }
      } else if (p.track) {
        if (p.trackOwned) { try { p.track.stop(); } catch (e) { /* */ } }
        p.track = null;
        p.trackOwned = false;
        try { const r = p.sender.replaceTrack(null); if (r && r.catch) r.catch(noop); } catch (e) { /* */ }
      }
    }
    function applyHear(p) {
      if (p.closed) return;
      const hear = hearOK(p.id);
      if (p.rtrack) p.rtrack.enabled = hear;   // tắt hẳn phía nhận: câm thật, kể cả với bộ đo mức
      p.el.muted = !hear;
      try { p.el.volume = pref(p.id).vol; } catch (e) { /* iOS bỏ qua volume */ }
    }
    function playEl(p) {
      if (!p.el.srcObject || !p.el.paused) return;
      try { const r = p.el.play(); if (r && r.catch) r.catch(noop); } catch (e) { /* chờ cử chỉ người dùng */ }
    }
    function refresh() {
      if (destroyed) return;
      peers.forEach((p) => { applySend(p); applyHear(p); });
      changed();
    }

    /* ---------- tín hiệu ---------- */
    const sig = (p, d) => { if (p.closed || destroyed || !net || typeof net.signal !== 'function') return; d.s = p.ps; try { net.signal(p.id, d); } catch (e) { /* */ } };
    const enqueue = (p, fn) => { p.busy = p.busy.then(fn).catch(noop); return p.busy; };   // mỗi peer xử lý tuần tự, không bao giờ ném lỗi

    function tuneSdp(sdp) {   // ưu tiên mono, FEC, giới hạn bitrate Opus (tuỳ chọn tốt nhất)
      try {
        const m = /a=rtpmap:(\d+) opus\/48000\/2/i.exec(sdp);
        if (!m) return sdp;
        return sdp.replace(new RegExp('(a=fmtp:' + m[1] + ' )([^\\r\\n]*)'), (all, h, params) => {
          const ps = params.split(';').filter(Boolean), has = (k) => ps.some((x) => x.indexOf(k + '=') === 0);
          if (!has('stereo')) ps.push('stereo=0');
          if (!has('sprop-stereo')) ps.push('sprop-stereo=0');
          if (!has('useinbandfec')) ps.push('useinbandfec=1');
          if (!has('maxaveragebitrate')) ps.push('maxaveragebitrate=' + MAX_BITRATE);
          return h + ps.join(';');
        });
      } catch (e) { return sdp; }
    }
    async function setLocal(pc, desc) {   // SDP đã chỉnh bị từ chối → dùng bản gốc
      try { await pc.setLocalDescription({ type: desc.type, sdp: tuneSdp(desc.sdp) }); } catch (e) { await pc.setLocalDescription(desc); }
    }
    function tuneSender(p) {
      if (p.tuned || !p.sender) return;
      p.tuned = true;
      try {
        const prm = p.sender.getParameters();
        if (!prm.encodings || !prm.encodings.length) prm.encodings = [{}];
        prm.encodings[0].maxBitrate = MAX_BITRATE;
        const r = p.sender.setParameters(prm); if (r && r.catch) r.catch(noop);
      } catch (e) { /* trình duyệt không hỗ trợ */ }
    }

    function flushCands(p) {
      if (p.cTimer) { clearTimeout(p.cTimer); p.cTimer = 0; }
      while (p.cbuf.length) sig(p, { k: 'c', cs: p.cbuf.splice(0, 12) });
    }
    function offer(p, restart) {
      p.hasOffered = true;
      return enqueue(p, async () => {
        if (p.closed) return;
        const pc = p.pc;
        const o = await pc.createOffer(restart ? { iceRestart: true } : undefined);
        await setLocal(pc, o);
        p.n++; p.offerSdp = pc.localDescription.sdp;
        sig(p, { k: 'o', n: p.n, sdp: p.offerSdp });
      });
    }
    function adoptTransceiver(p) {   // bên trả lời: lấy sender từ transceiver do offer tạo ra
      if (p.sender) return;
      const t = p.pc.getTransceivers().find((x) => x.receiver && x.receiver.track && x.receiver.track.kind === 'audio');
      if (!t) return;
      try { t.direction = 'sendrecv'; } catch (e) { /* */ }
      p.sender = t.sender;
    }
    function onOffer(p, m) {
      if (p.initiator || typeof m.sdp !== 'string' || m.sdp.length > 12000 || !(m.n > p.lastN)) return;
      p.lastN = m.n;
      enqueue(p, async () => {
        if (p.closed) return;
        const pc = p.pc;
        await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
        adoptTransceiver(p);
        applySend(p);
        await addQueuedCands(p);
        const a = await pc.createAnswer();
        await setLocal(pc, a);
        sig(p, { k: 'a', n: m.n, sdp: pc.localDescription.sdp });
      });
    }
    function onAnswer(p, m) {
      if (!p.initiator || typeof m.sdp !== 'string' || m.sdp.length > 12000 || m.n !== p.n) return;
      enqueue(p, async () => {
        if (p.closed || p.pc.signalingState !== 'have-local-offer') return;
        await p.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp });
        await addQueuedCands(p);
      });
    }
    async function addQueuedCands(p) {
      const q = p.cq.splice(0);
      for (const c of q) { try { await p.pc.addIceCandidate(c); } catch (e) { /* ứng viên cũ/không hợp */ } }
    }
    function onCands(p, m) {
      if (!Array.isArray(m.cs)) return;
      const cs = m.cs.slice(0, 16).filter((c) => c && typeof c === 'object' && typeof c.candidate === 'string' && c.candidate.length < 500);
      if (!cs.length) return;
      enqueue(p, async () => {   // xếp sau offer đang xử lý để candidate không tới trước remoteDescription
        if (p.closed) return;
        if (!p.pc.remoteDescription) { for (const c of cs) if (p.cq.length < 40) p.cq.push(c); return; }
        for (const c of cs) { try { await p.pc.addIceCandidate(c); } catch (e) { /* */ } }
      });
    }

    /* ---------- hàng đợi cho người chưa có trong setPeers ---------- */
    function queueSignal(from, d) {
      const now = Date.now();
      pre.forEach((q, id) => { const keep = q.filter((x) => now - x.at < Q_TTL); if (keep.length) pre.set(id, keep); else pre.delete(id); });
      let q = pre.get(from);
      if (!q) { if (pre.size >= Q_SENDERS) return; q = []; pre.set(from, q); }
      if (d.k === 'o' || d.k === 'h') { for (let i = q.length - 1; i >= 0; i--) if (q[i].d.k === d.k) q.splice(i, 1); }   // chỉ giữ bản mới nhất
      if (q.length >= Q_MAX) { const i = q.findIndex((x) => x.d.k === 'c'); if (i < 0) return; q.splice(i, 1); }
      q.push({ at: now, d });
    }
    function flushPre(id) {
      const q = pre.get(id); if (!q) return;
      pre.delete(id);
      const now = Date.now();
      q.forEach((x) => { if (now - x.at < Q_TTL) handleSignal(id, x.d); });
    }

    function handleSignal(from, d) {
      let p = peers.get(from);
      if (!p) { queueSignal(from, d); return; }
      const dead = retired.get(from);
      if (dead && dead.indexOf(d.s) >= 0) return;   // tin muộn của phiên cũ
      if (p.rs && p.rs !== d.s) {                    // bên kia dựng lại kết nối (tải lại trang / bỏ rồi thêm lại)
        if (d.k !== 'o' && d.k !== 'h') return;
        const old = p.rs; destroyPeer(p, old);
        p = createPeer(from); if (!p) return;
      }
      p.rs = d.s;
      switch (d.k) {
        case 'h':   // bên trả lời đã sẵn sàng: gửi lại offer nếu bên đó chưa nhận được
          if (p.initiator && p.hasOffered && p.offerSdp && !p.pc.remoteDescription) sig(p, { k: 'o', n: p.n, sdp: p.offerSdp });
          break;
        case 'o': onOffer(p, d); break;
        case 'a': onAnswer(p, d); break;
        case 'c': onCands(p, d); break;
        case 'r':   // bên trả lời xin ICE restart
          if (p.initiator && Date.now() - p.lastRestartAt > 2000) { p.lastRestartAt = Date.now(); offer(p, true); }
          break;
      }
    }
    function onNet(m) {
      try {
        if (destroyed || !m || m.t !== 'rtc') return;
        const from = String(m.from || ''), d = m.data;
        if (!from || from === myId() || !d || typeof d !== 'object' || !KINDS[d.k] || typeof d.s !== 'string' || d.s.length > 32) return;
        handleSignal(from, d);
      } catch (e) { /* không spam console */ }
    }

    /* ---------- vòng đời peer ---------- */
    function setPeerState(p, st) {
      if (p.state === st) return;
      p.state = st; changed();
    }
    function scheduleRecover(p, ms) {
      if (p.rTimer) clearTimeout(p.rTimer);
      p.rTimer = setTimeout(() => { p.rTimer = 0; if (!p.closed && !destroyed && p.state !== 'connected') recover(p); }, ms);
    }
    function recover(p) {
      if (p.restarts >= MAX_RESTARTS) { setPeerState(p, 'failed'); fail('peer-failed'); return; }
      p.restarts++;
      if (p.initiator) { p.lastRestartAt = Date.now(); offer(p, true); } else sig(p, { k: 'r' });
      scheduleRecover(p, CONNECT_MS);
    }
    function onConn(p) {
      if (p.closed || destroyed) return;
      const pc = p.pc, cs = pc.connectionState, is = pc.iceConnectionState;
      if (cs === 'closed') return;
      if (cs === 'failed' || is === 'failed') { setPeerState(p, 'failed'); scheduleRecover(p, RECOVER_MS); }
      else if (cs === 'disconnected' || is === 'disconnected') { setPeerState(p, 'connecting'); scheduleRecover(p, RECOVER_MS); }
      else if (cs === 'connected' || (!cs && (is === 'connected' || is === 'completed'))) {
        if (p.rTimer) { clearTimeout(p.rTimer); p.rTimer = 0; }
        p.restarts = 0; setPeerState(p, 'connected'); tuneSender(p);
      } else setPeerState(p, 'connecting');
    }

    function createPeer(id) {
      let pc;
      try {
        pc = new root.RTCPeerConnection({ iceServers, bundlePolicy: 'max-bundle', iceTransportPolicy: relayOnly ? 'relay' : 'all' });
      } catch (e) { fail('unsupported'); return null; }
      const el = document.createElement('audio');
      el.autoplay = true; el.playsInline = true; el.muted = true;
      el.setAttribute('playsinline', ''); el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-ms-voice', id);
      el.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      (document.body || document.documentElement).appendChild(el);
      const p = {
        id, pc, el, ps: rand(), rs: null, initiator: myId() < id, state: 'connecting',
        sender: null, track: null, trackOwned: false, rtrack: null, stream: null, meter: null, n: 0, lastN: 0,
        cq: [], cbuf: [], cTimer: 0, rTimer: 0, restarts: 0, lastRestartAt: 0, busy: Promise.resolve(),
        hasOffered: false, offerSdp: null, tuned: false, closed: false,
      };
      peers.set(id, p);
      pc.onicecandidate = (e) => {
        if (p.closed) return;
        if (e.candidate) {
          p.cbuf.push(e.candidate.toJSON ? e.candidate.toJSON() : { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex });
          if (!p.cTimer) p.cTimer = setTimeout(() => flushCands(p), 60);   // gom vài candidate/tin cho nhẹ
        } else flushCands(p);
      };
      pc.ontrack = (e) => {
        if (p.closed) return;
        p.rtrack = e.track; p.stream = new MediaStream([e.track]);
        p.el.srcObject = p.stream;
        closeMeter(p.meter); p.meter = makeMeter(p.stream);
        applyHear(p); playEl(p);
      };
      pc.onconnectionstatechange = () => onConn(p);
      pc.oniceconnectionstatechange = () => onConn(p);
      applyHear(p);
      if (p.initiator) {
        p.sender = pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;   // m-line luôn có, mic bật sau chỉ cần replaceTrack
        applySend(p);
        offer(p, false);
      } else sig(p, { k: 'h' });
      scheduleRecover(p, CONNECT_MS);
      return p;
    }
    function destroyPeer(p, retiredRs) {
      if (p.closed) return;
      p.closed = true;
      if (p.cTimer) clearTimeout(p.cTimer);
      if (p.rTimer) clearTimeout(p.rTimer);
      p.cTimer = p.rTimer = 0;
      if (retiredRs) { const l = retired.get(p.id) || []; l.push(retiredRs); retired.set(p.id, l.slice(-4)); }
      if (p.meter && p.meter.speaking) emit({ type: 'speaking', id: p.id, speaking: false, level: 0 });
      closeMeter(p.meter); p.meter = null;
      const pc = p.pc;
      pc.onicecandidate = pc.ontrack = pc.onconnectionstatechange = pc.oniceconnectionstatechange = null;
      try { pc.close(); } catch (e) { /* */ }
      if (p.track) { if (p.trackOwned) { try { p.track.stop(); } catch (e) { /* */ } } p.track = null; p.trackOwned = false; }
      try { p.el.pause(); } catch (e) { /* */ }
      p.el.srcObject = null;
      if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
      p.stream = p.rtrack = null; p.cq = []; p.cbuf = [];
      if (peers.get(p.id) === p) peers.delete(p.id);
    }

    function reconcile() {
      if (destroyed) return;
      if (!myId()) { needReconcile = true; return; }   // chưa biết id mình (net-ws chưa hello) → tick() thử lại
      needReconcile = false;
      const me = myId(), want = new Set(wanted.filter((id) => id !== me));
      peers.forEach((p, id) => { if (!want.has(id)) destroyPeer(p); });
      want.forEach((id) => { if (!peers.has(id) && createPeer(id)) flushPre(id); });
      changed();
    }
    function setPeers(ids) {
      if (destroyed) return;
      const seen = new Set();
      wanted = (Array.isArray(ids) ? ids : []).map(String).filter((id) => id && !seen.has(id) && seen.add(id));
      if (wanted.length > MAX_PEERS) { wanted = wanted.slice(0, MAX_PEERS); fail('toomany'); }
      reconcile();
    }

    /* ---------- micro ---------- */
    function detachLocal() {
      if (local.meter) { if (local.meter.speaking) emit({ type: 'speaking', id: 'self', speaking: false, level: 0 }); closeMeter(local.meter); local.meter = null; }
      const tr = local.track, st = local.stream, owned = local.owned;
      local.track = null; local.stream = null; local.owned = false;
      if (tr) tr.onended = null;
      if (owned && st) st.getTracks().forEach((t) => { try { t.stop(); } catch (e) { /* */ } });
      peers.forEach(applySend);   // track gốc không còn → huỷ bản nhân bản, replaceTrack(null)
    }
    function attachLocal(stream, owned) {
      detachLocal();
      const tr = stream.getAudioTracks()[0];
      local.stream = stream; local.track = tr; local.owned = owned;
      tr.onended = () => { if (local.track === tr) { detachLocal(); micState = 'off'; fail('ended'); refresh(); } };
      local.meter = makeMeter(new MediaStream([tr]));
      micState = 'on';
      peers.forEach(applySend);
    }
    function micFail(reason) { micState = reason; fail(reason); changed(); return Promise.resolve({ ok: false, reason }); }
    function enableMic() {
      if (destroyed) return Promise.resolve({ ok: false, reason: 'error' });
      ensureCtx(); resumeCtx();
      if (local.track && local.track.readyState === 'live') return Promise.resolve({ ok: true });
      if (micPending) return micPending;
      if (!root.RTCPeerConnection) return micFail('unsupported');
      const md = root.navigator && root.navigator.mediaDevices;
      if (!md || !md.getUserMedia) return micFail(root.isSecureContext === false ? 'insecure' : inApp() ? 'inapp' : 'unsupported');
      micState = 'requesting'; changed();
      const tok = ++micToken;
      const acquire = () => md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).catch((err) => {
        const n = err && err.name;
        if (n === 'OverconstrainedError' || n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'TypeError' || n === 'NotReadableError' || n === 'AbortError') {
          return md.getUserMedia({ audio: true });
        }
        throw err;
      });
      micPending = acquire().then((stream) => {
        if (destroyed || tok !== micToken || !stream.getAudioTracks().length) {   // bị huỷ giữa chừng
          stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) { /* */ } });
          return { ok: false, reason: 'error' };
        }
        attachLocal(stream, true);
        resumeCtx();
        peers.forEach(playEl);
        refresh();
        return { ok: true };
      }, async (err) => {
        const n = err && err.name;
        let reason = 'error';
        if (n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError') {
          if (n === 'SecurityError' && root.isSecureContext === false) reason = 'insecure';
          else {
            // phân biệt: người chơi từ chối/chặn ↔ chính sách trang/iframe hoặc webview Zalo/Facebook
            const st = await permState();
            reason = st === 'denied' ? 'denied' : policyBlocked() ? 'blocked' : inApp() ? 'inapp' : 'denied';
          }
        } else if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') reason = 'nodevice';
        else if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') reason = 'busy';
        if (tok === micToken && !destroyed) { micState = reason; fail(reason); changed(); }
        return { ok: false, reason };
      }).then((r) => { micPending = null; return r; });
      return micPending;
    }
    /* trạng thái quyền micro ('granted'|'denied'|'prompt'|'') — Safari cũ không hỗ trợ query 'microphone' → '' */
    function permState() {
      try { const q = root.navigator.permissions && root.navigator.permissions.query({ name: 'microphone' }); return q ? q.then((r) => r.state, () => '') : Promise.resolve(''); } catch (e) { return Promise.resolve(''); }
    }
    function policyBlocked() {
      try {
        const d = root.document, pp = d && (d.permissionsPolicy || d.featurePolicy);
        return !!(pp && pp.allowsFeature && pp.allowsFeature('microphone') === false);
      } catch (e) { return false; }
    }
    function inApp() { const ua = (root.navigator && root.navigator.userAgent) || ''; return /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly/i.test(ua); }
    function disableMic() {
      if (destroyed) return;
      micToken++; micPending = null;
      detachLocal(); micState = 'off'; refresh();
    }
    // Móc thử nghiệm (công khai nhưng không thuộc API chính): dùng MediaStream có sẵn thay cho getUserMedia
    function _useStream(stream) {
      if (destroyed || !stream || !stream.getAudioTracks || !stream.getAudioTracks().length) return { ok: false, reason: 'nodevice' };
      ensureCtx(); resumeCtx();
      micToken++;
      attachLocal(stream, false); refresh();
      return { ok: true };
    }

    /* ---------- điều khiển ---------- */
    function setMuted(b) { muted = !!b; refresh(); }
    function setPtt(b) { ptt = !!b; if (!ptt) pttHeld = false; refresh(); }
    function pttDown() { resumeCtx(); pttHeld = true; refresh(); }
    function pttUp() { pttHeld = false; refresh(); }
    function setPolicy(pl) {
      pl = pl || {};
      policy = { send: typeof pl.send === 'function' ? pl.send : ALLOW, hear: typeof pl.hear === 'function' ? pl.hear : ALLOW };
      refresh();
    }
    function setSpeaker(b) { speaker = !!b; resumeCtx(); peers.forEach(playEl); refresh(); }
    function setPeerMuted(id, b) { pref(String(id)).muted = !!b; refresh(); }
    function setPeerVolume(id, v) { v = Number(v); pref(String(id)).vol = isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; refresh(); }
    function getState() {
      const ps = {};
      peers.forEach((p, id) => {
        const m = p.meter, pf = pref(id);
        ps[id] = {
          state: p.state, speaking: !!(m && m.speaking), level: m ? Math.round(m.level * 1000) / 1000 : 0, mutedByMe: pf.muted,
          volume: pf.vol, heard: hearOK(id), sending: !!(p.track && p.track.enabled),   // phần thêm: đang nghe / đang gửi cho người này
        };
      });
      const lm = local.meter;
      return { mic: micState, muted, ptt, pttHeld, speaker, self: { speaking: !!(lm && lm.speaking), level: lm ? Math.round(lm.level * 1000) / 1000 : 0 }, peers: ps };
    }

    /* ---------- mở khoá âm thanh (iOS/Safari/Chrome autoplay) ---------- */
    function unlock() { if (destroyed) return; resumeCtx(); peers.forEach(playEl); }
    docEvents.forEach((ev) => document.addEventListener(ev, unlock, { capture: true, passive: true }));

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (timer) clearInterval(timer); timer = 0;
      if (unsubNet) { try { unsubNet(); } catch (e) { /* */ } unsubNet = null; }
      docEvents.forEach((ev) => document.removeEventListener(ev, unlock, true));
      micToken++; micPending = null;
      Array.from(peers.values()).forEach((p) => destroyPeer(p));
      const tr = local.track, st = local.stream, owned = local.owned;
      closeMeter(local.meter); local.meter = null; local.track = local.stream = null;
      if (tr) tr.onended = null;
      if (owned && st) st.getTracks().forEach((t) => { try { t.stop(); } catch (e) { /* */ } });
      pre.clear(); retired.clear(); prefs.clear(); wanted = [];
      if (ctx) { try { const r = ctx.close(); if (r && r.catch) r.catch(noop); } catch (e) { /* */ } ctx = null; }
      micState = 'off';
    }

    if (net && typeof net.on === 'function') unsubNet = net.on(onNet);
    timer = setInterval(tick, TICK);
    if (!net || typeof net.signal !== 'function' || typeof net.on !== 'function') Promise.resolve().then(() => fail('nosignal'));

    return {
      setPeers, enableMic, disableMic, setMuted, setPtt, pttDown, pttUp, setPolicy, refresh, setSpeaker,
      setPeerMuted, setPeerVolume, getState, destroy, _useStream,
      _pcs: () => Array.from(peers.values()).map((p) => p.pc),   // móc thử nghiệm
    };
  }

  root.MsVoice = { create, supported: () => !!root.RTCPeerConnection, DEFAULT_ICE };
})(window);
