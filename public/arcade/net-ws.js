/* Góc Giải Trí – lớp kết nối MÁY CHỦ THẬT (WebSocket tới DO CaroHall, /api/caro/socket). Cùng API với net-local.js
   nên app.js không phải đổi luồng; chỉ bật khi trang được phát từ máy chủ game (window.ARCADE_SERVER = true, đặt bởi
   arcade/config.js trong gói game). Bản thử tĩnh (caro-test) không có file đó → vẫn dùng net-local.js (BroadcastChannel).
   Khác net-local: máy chủ tự tra hồ sơ (không tin `extra` của client), tự chấm kết quả (tin 'rw'), có rpc() cho
   thao tác hồ sơ (trang bị, mua, mở rương…), nhận Coupon về quán và bảng xếp hạng. Tự nối lại khi rớt mạng.

   Giữ kết nối v2 (15/11, sau báo lỗi "trong trận ấn không được"): mạng điện thoại hay làm socket CHẾT NGẦM (đổi wifi/4G,
   NAT hết hạn, app về nền) mà trình duyệt vẫn báo đang mở → nước đi gửi vào hư không, bản cũ 45–65 giây mới phát hiện
   trong khi luật 30 giây/nước đã xử thua. Bây giờ:
   - đang ở bàn: ping 4 giây/lần, ping không được trả lời sau 6 giây → bỏ socket, nối lại ngay (máy chủ giữ chỗ 30 giây);
   - mỗi thao tác trong ván kèm 1 ping: pong về = máy chủ đã nhận (TCP giữ thứ tự). 3 giây chưa có → nối lại và GỬI LẠI
     nước đi chưa được nhận (máy chủ tự bỏ nước sai lượt/ô đã có quân nên gửi lại không bao giờ thành 2 nước);
   - báo cho app: {t:'net', up} khi mất/có mạng, {t:'sync', pending} số thao tác đang chờ máy chủ nhận → hiện "Đang gửi…";
   - không bao giờ mở 2 socket cùng lúc (trước đây hẹn giờ nối lại + sự kiện 'online' có thể mở socket thứ hai). */
(function (root) {
  'use strict';
  if (!root.ARCADE_SERVER || !root.ArcadeNet || !('WebSocket' in root)) return;
  const uid = () => Math.random().toString(36).slice(2, 10);
  const HB = { table: 4000, lobby: 20000 }, PONG_WAIT = { table: 6000, lobby: 25000 }, QUIET = { table: 10000, lobby: 45000 };
  const ACK_MS = 3000, RESEND_MAX_AGE = 20000, RESEND = new Set(['move', 'resign']);   // chỉ gửi lại thao tác không gây trùng lặp khó chịu

  function Net(game, channelName, opts) {
    const o = opts || {}, path = (o.path || '/api/caro/socket') + '?v=2';
    const statePath = o.statePath || (o.path || '/api/caro/socket').replace(/\/socket$/, '/state');   // Caro: /api/caro/state · Ma Sói: /api/masoi/state
    const label = o.label || 'Caro';
    const self = { id: null, name: '', look: 1, av: null };
    const listeners = new Set(), pend = new Map();
    let ws = null, open = false, rooms = [], onlineN = -1, joined = null, outQ = [], retry = 0, closedByUs = false, rid = 0, fatal = '';
    let lastIn = 0, firstHello = false, everOpened = false, fails = 0;
    let pingTimes = [], pings = 0, pongs = 0, lastPing = 0, inflight = [];   // inflight: [{ s, k, at, act }] — k = số ping gửi ngay sau
    const emit = (m) => listeners.forEach((f) => { try { f(m); } catch (e) { console.error(e); } });
    const sync = () => emit({ t: 'sync', pending: inflight.length });
    const mode = () => (joined ? 'table' : 'lobby');
    function ping() { if (!open || !ws) return; pings++; lastPing = Date.now(); pingTimes.push(lastPing); try { ws.send('ping'); } catch (e) { /* onclose lo */ } }
    function put(s, a) {   // gửi 1 tin đã mã hoá; thao tác trong ván thì theo dõi tới khi máy chủ nhận
      try { ws.send(s); } catch (e) { return; }
      if (!a) return;
      ping(); const it = { s, k: pings, at: Date.now(), act: a }; inflight.push(it); sync();
      const me = ws;
      setTimeout(() => { if (ws === me && open && inflight.includes(it)) drop('ack'); }, ACK_MS);
    }
    const send = (m) => {
      const s = JSON.stringify(m), a = m.t === 'act' ? String(m.a || '') : '';
      if (open) put(s, a); else if (outQ.length < 40) outQ.push({ s, a, at: Date.now() });
    };
    // socket vừa mất: thao tác chưa được nhận → xếp lên đầu hàng gửi lại khi nối được (bỏ cảm xúc/xin hoà để khỏi lặp)
    function requeue() {
      const now = Date.now(), back = inflight.filter((x) => RESEND.has(x.act) && now - x.at < RESEND_MAX_AGE).map((x) => ({ s: x.s, a: x.act, at: x.at }));
      if (inflight.length) { inflight = []; sync(); }
      if (back.length) outQ = back.concat(outQ).slice(0, 40);
    }

    function connect() {
      if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;   // đã có socket đang nối/đang mở: không mở cái thứ hai
      const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + path;
      let opened = false;
      let me;
      try { me = ws = new WebSocket(url); } catch (e) { return later(); }
      ws.onopen = () => {
        if (ws !== me) return;
        open = opened = everOpened = true; retry = 0; fails = 0; lastIn = Date.now(); firstHello = true;
        pingTimes = []; pings = 0; pongs = 0; lastPing = Date.now();
        const now = Date.now();
        outQ.splice(0).forEach((x) => { if (x.a && now - x.at > RESEND_MAX_AGE) return; put(x.s, x.a); });   // nước đi quá cũ thì bỏ
        emit({ t: 'net', up: true });
      };
      ws.onmessage = (e) => {
        if (ws !== me) return;   // socket cũ đã bị bỏ (xem drop)
        lastIn = Date.now();
        if (e.data === 'pong') {
          pongs++; pingTimes.shift();
          const n = inflight.length; inflight = inflight.filter((x) => x.k > pongs); if (inflight.length !== n) sync();
          return;
        }
        let m; try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m.t === 'hello') {
          Object.assign(self, m.self || {});
          // nối lại mà máy chủ không còn bàn (vừa khởi động lại / bàn đã dọn) → báo app thoát ván thay vì kẹt
          const lost = !!(firstHello && joined && !m.room); firstHello = false;
          if (lost) joined = null;
          if (m.room && !joined) joined = m.room;
          emit({ t: 'hello', me: m.me, ok: m.ok, why: m.why, room: m.room || null, lost });
        } else if (m.t === 'lobby') { rooms = m.rooms || []; if (typeof m.online === 'number') onlineN = m.online; emit({ t: 'lobby' }); }
        else if (m.t === 'joined') { joined = m.room; emit(m); }   // máy chủ xếp vào làng ("Tìm ván" ghép nhanh)
        else if (m.t === 'state') { if (m.room === joined) emit(m); }
        else if (m.t === 'evt') { if (m.room === joined) emit(m); }
        else if ((m.t === 'meta' || m.t === 'claimed' || m.t === 'board') && pend.has(m.id)) { pend.get(m.id).ok(m); pend.delete(m.id); }
        else if (m.t === 'err' && m.id != null && pend.has(m.id)) { pend.get(m.id).no(m); pend.delete(m.id); }
        else if (m.t === 'rtc') { if (joined && m.from && m.data != null) emit({ t: 'rtc', from: m.from, data: m.data }); }   // báo hiệu WebRTC (voice)
        else emit(m);   // rw, closed, err
      };
      ws.onclose = (e) => {
        if (ws !== me) return;
        open = false; requeue(); emit({ t: 'net', up: false, code: e.code });
        pend.forEach((p) => p.no({ why: 'Mất kết nối' })); pend.clear();
        if (e.code === 4000) { fatal = label + ' đang mở ở thiết bị/tab khác'; outQ = []; emit({ t: 'err', why: fatal, kicked: true }); return; }
        if (!opened && !everOpened && ++fails >= 8) {   // chỉ lần vào đầu: đã từng vào được thì cứ thử lại (mạng điện thoại chập chờn)
          fatal = 'Không kết nối được máy chủ, mở lại sau'; emit({ t: 'err', why: fatal, fatal: true }); return; }
        if (!closedByUs) later();
      };
      ws.onerror = () => { /* onclose sẽ chạy */ };
    }
    // socket "chết ngầm": ws.close() phải chờ máy chủ bắt tay đóng (mạng chết thì chờ rất lâu) → bỏ socket cũ, nối lại ngay
    function drop(why) {
      if (!ws) return;
      const old = ws; ws = null; open = false;
      try { old.close(4001, String(why || 'stale').slice(0, 20)); } catch (e) { /* */ }
      requeue(); emit({ t: 'net', up: false, code: 4001, why: why || 'stale' });
      pend.forEach((p) => p.no({ why: 'Mất kết nối' })); pend.clear();
      if (!closedByUs && !fatal) { retry = 0; connect(); }
    }
    /* nhịp 1 giây: quyết định gửi ping theo chỗ đang đứng (bàn 4 s / sảnh 20 s) và phát hiện socket chết */
    function beat() {
      if (!open || !ws || ws.readyState !== 1) return;
      if (!joined && document.hidden) return;   // tab ẩn ngoài bàn: không ping nên cũng không xét "im lâu" (tự ngủ sau 2 phút)
      const now = Date.now(), k = mode();
      if ((pingTimes.length && now - pingTimes[0] > PONG_WAIT[k]) || now - lastIn > QUIET[k]) { drop('silent'); return; }
      if (now - lastPing >= HB[k]) ping();
    }
    setInterval(beat, 1000);
    // thử ngay xem socket còn sống không (quay lại tab, đổi mạng): 2,5 giây không có pong → nối lại
    function probe() {
      if (!open || !ws || ws.readyState !== 1) return;
      const me = ws, k = pings + 1; ping();
      setTimeout(() => { if (ws === me && open && pongs < k) drop('probe'); }, 2500);
    }
    function later() { const ms = Math.min(15000, 600 * Math.pow(1.8, retry++)); setTimeout(() => { if (open || fatal) return; if (!closedByUs && !(document.hidden && retry > 3)) connect(); else if (!closedByUs) later(); }, ms); }
    // có mạng lại / đổi mạng → nối ngay nếu đang rớt, còn đang "mở" thì thử xem socket cũ còn sống không
    addEventListener('online', () => { if (fatal || closedByUs) return; if (!open) { retry = 0; connect(); } else probe(); });
    // tiết kiệm máy chủ: tab ẩn quá 2 phút mà không ở trong ván → tự ngắt; mở lại tab → nối lại ngay
    let hideT = 0, sleeping = false;
    document.addEventListener('visibilitychange', () => {
      clearTimeout(hideT);
      if (document.hidden) { hideT = setTimeout(() => { if (document.hidden && !joined && open) { sleeping = true; closedByUs = true; try { ws.close(1000, 'sleep'); } catch (e) { /* */ } } }, 120000); return; }
      if (sleeping) { sleeping = false; closedByUs = false; retry = 0; connect(); return; }
      if (!open && !fatal) { retry = 0; connect(); return; }
      probe();   // quay lại sau khi điện thoại ngủ / chuyển app: socket có thể đã chết ngầm
    });
    // 19/11: lý do 'bye' = người chơi chủ động thoát (đóng tab / đóng khung / tải lại) → máy chủ Caro xử thua ngay, đối thủ thấy THẮNG luôn
    addEventListener('pagehide', () => { closedByUs = true; try { ws && ws.close(1000, 'bye'); } catch (e) { /* */ } });
    addEventListener('pageshow', (e) => { if (e.persisted && !fatal) { closedByUs = false; retry = 0; connect(); } });   // quay lại từ bộ nhớ đệm trang
    // hỏi 1 lần trước khi mở socket: chưa đủ cấp / chưa mở / chưa đăng nhập → báo và DỪNG (không thử lại vô ích)
    fetch(statePath, { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((s) => {
      if (!s.enabled) { fatal = s.reason || 'Phố Trò Chơi chưa mở'; emit({ t: 'err', why: fatal, fatal: true }); return; }
      if (s.open === false) { fatal = `Phố Trò Chơi mở ở cấp tiệm ${s.minLevel} (tiệm bạn đang cấp ${s.level})`; emit({ t: 'err', why: fatal, fatal: true }); return; }
      connect();
    }, (st) => { fatal = st === 401 ? 'Hãy đăng nhập trong tiệm rồi mở lại' : 'Không kết nối được máy chủ'; emit({ t: 'err', why: fatal, fatal: true }); });

    const api = {
      self, server: true,
      setName() { /* tên lấy từ tài khoản game */ },
      on(f) { listeners.add(f); return () => listeners.delete(f); },
      rooms: () => rooms,
      lobbyOnline: () => onlineN,   // tổng số người đang online (máy chủ gửi kèm sảnh), -1 nếu chưa biết
      create(opts2) { const id = 'b' + uid().slice(0, 6); send({ t: 'create', room: id, opts: opts2 || {} }); return id; },
      join(roomId) { joined = roomId; send({ t: 'join', room: roomId }); },
      quick() { send({ t: 'quick' }); },   // máy chủ chọn/lập làng rồi trả {t:'joined', room}
      act(msg) { if (joined) send(Object.assign({ t: 'act' }, msg)); },
      /* báo hiệu WebRTC cho voice chat: gửi {t:'rtc', to, data}; fire-and-forget (không xếp hàng gửi lại, không vào bộ RESEND),
         JSON > ~8KB bị bỏ im lặng. MÁY CHỦ (DO) phải chuyển tin 'rtc' CHỈ giữa các thành viên cùng 1 bàn, gắn thêm `from` = pid
         người gửi và bỏ nếu `to` không ở cùng bàn. Người nhận thấy {t:'rtc', from, data}. */
      signal(to, data) {
        if (!joined || !open || !to) return;
        try { if (JSON.stringify(data).length > 8192) return; } catch (e) { return; }
        send({ t: 'rtc', to, data });
      },
      leave() { if (!joined) return; send({ t: 'leave' }); joined = null; },
      /* thao tác cần máy chủ trả lời: rpc('meta',{op,args}) · rpc('claim') · rpc('board',{kind}) → Promise */
      rpc(t, payload, ms) {
        return new Promise((ok, no) => {
          const id = ++rid; pend.set(id, { ok, no }); send(Object.assign({ t, id }, payload || {}));
          setTimeout(() => { if (pend.has(id)) { pend.delete(id); no({ why: 'Máy chủ chưa trả lời, thử lại' }); } }, ms || 10000);
        });
      },
      /* bị tab/máy khác chiếm (4000) → người chơi bấm "Dùng ở đây" để giành lại */
      reconnect() { fatal = ''; closedByUs = false; retry = 0; if (ws && ws.readyState === 1) return; ws = null; connect(); },
      hosting: () => false, hostedRoom: () => null,
      online: () => open,
      pending: () => inflight.length,
    };
    return api;
  }
  root.ArcadeNet = Object.assign({}, root.ArcadeNet, { Net, server: true });
})(typeof window !== 'undefined' ? window : globalThis);
