/* Cờ Caro – "trọng tài" của 1 bàn (thuần logic). Bây giờ chạy trong tab chủ bàn qua arcade/net-local.js,
   sau này chạy nguyên trong Durable Object `CaroRoom` mỗi bàn một con. Cần engine.js (window.Caro).
   Đồng hồ kiểu cờ vua: mỗi bên có quỹ giờ (base) + cộng thêm (inc) sau mỗi nước; hoặc cổ điển "mỗi nước N giây" (perMove). Hết giờ = thua. */
(function (root) {
  'use strict';
  const C = root.Caro;
  const N = 15, START_SEC = 3, EMO_GAP = 900, UNDO_MAX = 3;
  /* 15/11 từng có luật "mỗi nước tối đa 30 giây, quá là xử thua". 19/11 chủ game bỏ: đơ máy/rớt mạng 1 nhịp là thua trắng dù đang thắng thế.
     Nay CHỈ còn quỹ giờ kiểu cờ vua (xếp hạng 3 phút + 5 giây/nước): chậm thì tốn quỹ, hết quỹ mới thua. 0 = tắt. */
  const MOVE_LIMIT = 0;
  const TC = {
    blitz: { id: 'blitz', name: 'Chớp nhoáng', base: 60, inc: 3 },
    rapid: { id: 'rapid', name: 'Thường', base: 180, inc: 5 },
    slow: { id: 'slow', name: 'Chậm', base: 300, inc: 10 },
    classic: { id: 'classic', name: 'Cổ điển', perMove: 25 },
  };

  function create(opts, host) {
    const ranked = opts.mode === 'ranked';
    const R = {
      id: opts.id, name: opts.name || 'Bàn của ' + host.name, mode: ranked ? 'ranked' : 'casual', block2: ranked ? true : opts.block2 !== false,
      tc: TC[ranked ? 'rapid' : opts.tc] || TC.rapid,
      hostName: host.name, seats: [null, null], spec: new Map(), score: {}, round: 0,
      since: Date.now(), g: null, status: 'wait', startAt: 0, rematch: new Set(), drawOffer: null, undoReq: null, out: [], emoAt: {}, emptySince: 0, botAt: 0,
    };
    const push = (evt) => R.out.push(evt);
    const seatOf = (pid) => R.seats.findIndex((s) => s && s.id === pid);
    const humans = () => R.seats.filter((s) => s && !s.bot).length + R.spec.size;

    function newGame(firstSeat) {
      R.round++;
      const b = C.newBoard(N), bank = R.tc.perMove ? R.tc.perMove * 1000 : R.tc.base * 1000;
      // quân X luôn đi trước; firstSeat cầm X
      R.g = { b, side: { [firstSeat]: 1, [1 - firstSeat]: 2 }, turn: 1, winner: null, line: null, reason: '', last: null,
        clock: [bank, bank], turnAt: 0, undos: [0, 0], undoAsk: [0, 0], drawUsed: [0, 0], tags: [] };
      R.status = 'start'; R.startAt = Date.now() + START_SEC * 1000; R.rematch.clear(); R.drawOffer = null; R.undoReq = null;
      push({ k: 'sys', text: `Ván ${R.round}: ${R.seats[firstSeat].name} cầm X đi trước` });
    }
    // nhịp suy nghĩ: AI như người (1,2–4,5 s, đôi khi lâu hơn khi bàn đông), bot test nhanh
    function thinkMs(s) {
      if (!s.ai) return 500 + Math.random() * 900;
      const n = R.g ? R.g.b.moves.length : 0, base = 1200 + Math.random() * 3300 + (Math.random() < 0.15 ? 2500 : 0) + Math.min(1500, n * 40);
      const left = R.g ? R.g.clock[seatToMove()] : 99999;
      return Math.min(base, Math.max(400, left * 0.25));
    }
    const seatToMove = () => [0, 1].find((i) => R.g.side[i] === R.g.turn);
    // thời gian còn lại của 1 ghế tại thời điểm now
    function remain(seat, now) {
      const g = R.g; if (!g) return 0;
      if (R.status !== 'play' || seatToMove() !== seat) return g.clock[seat];
      return Math.max(0, g.clock[seat] - (now - g.turnAt));
    }
    function finish(winSeat, reason) {
      const g = R.g, now = Date.now();
      if (R.status === 'play') { const s = seatToMove(); g.clock[s] = remain(s, now); }
      R.status = 'end'; g.reason = reason; R.undoReq = null;
      if (winSeat >= 0) { const w = R.seats[winSeat]; g.winner = w.id; R.score[w.id] = (R.score[w.id] || 0) + 1; }
      const snap = R.seats.map((s, i) => s && { id: s.id, elo: s.elo || 1000, bot: !!s.bot, ai: !!s.ai, side: g.side[i] });
      push({ k: 'end', winner: g.winner, reason, line: g.line, moves: g.b.moves.map((m) => [m.x, m.y, m.p]), tags: g.tags.slice(), seats: snap, mode: R.mode, round: R.round, block2: R.block2 });
    }
    /* 15/11: rời trong 3 giây đếm ngược (chưa ai đi) → huỷ ván, không thắng/thua, không tính điểm. Hay gặp khi ghép trận
       vừa xong mà máy người kia chưa kịp biết (bấm Huỷ tìm / chuyển bàn đúng lúc) → trước đây bị xử thua + phạt bỏ trận oan. */
    function voidGame(text) {
      const g = R.g; R.status = 'end'; g.reason = text; R.undoReq = null; R.drawOffer = null;
      const snap = R.seats.map((s, i) => s && { id: s.id, elo: s.elo || 1000, bot: !!s.bot, ai: !!s.ai, side: g.side[i] });
      push({ k: 'end', void: true, winner: null, reason: text, line: null, moves: [], tags: [], seats: snap, mode: R.mode, round: R.round, block2: R.block2 });
    }
    function startTurn(now) { R.g.turnAt = now; if (R.tc.perMove) R.g.clock[seatToMove()] = R.tc.perMove * 1000; }

    function move(seat, x, y) {
      const g = R.g, now = Date.now();
      if (R.status !== 'play' || g.side[seat] !== g.turn) return false;
      if (!Number.isInteger(x) || !Number.isInteger(y) || !C.play(g.b, x, y, g.turn)) return false;
      g.clock[seat] = remain(seat, now) + (R.tc.inc || 0) * 1000;
      g.last = { x, y };
      const tags = C.moveTags(g.b, x, y, g.turn, R.block2);
      g.tags.push(tags);
      push({ k: 'move', x, y, p: g.turn, seat, tags });
      R.undoReq = null;
      const line = C.winLine(g.b, x, y, g.turn, R.block2);
      if (line) { g.line = line; finish(seat, '5 quân liền'); return true; }
      if (C.full(g.b)) { finish(-1, 'kín bàn'); return true; }
      g.turn = 3 - g.turn; R.drawOffer = null; startTurn(now);
      const nx = R.seats[seatToMove()];
      if (nx && nx.bot) R.botAt = now + thinkMs(nx);
      return true;
    }
    // xin đi lại: gỡ nước cuối của người xin (gỡ 2 nước nếu đối thủ đã đi tiếp)
    function doUndo(seat) {
      const g = R.g, mySide = g.side[seat], mv = g.b.moves;
      if (!mv.length) return;
      let n = mv[mv.length - 1].p === mySide ? 1 : 2;
      if (n > mv.length) n = mv.length;
      for (let i = 0; i < n; i++) { C.undo(g.b); g.tags.pop(); }
      const lastMv = g.b.moves[g.b.moves.length - 1];
      g.last = lastMv ? { x: lastMv.x, y: lastMv.y } : null;
      g.turn = mySide; g.undos[seat]++; startTurn(Date.now());
      push({ k: 'undo', seat, n });
    }

    R.handle = function (from, m) {
      const seat = seatOf(from);
      if (m.t === 'join') {
        if (seat >= 0 || R.spec.has(from)) return;
        const free = R.seats.indexOf(null);
        // 19/11: bàn xếp hạng đã đấu xong (đối thủ thoát) không nhận người mới vào ghế — trước đây người đang tìm trận bị ghép vào ngay,
        // ván mới bắt đầu khiến người vừa thắng không kịp thấy bảng THẮNG. Muốn đấu tiếp thì TÌM TRẬN MỚI.
        if (free >= 0 && R.status !== 'play' && R.status !== 'start' && !(R.mode === 'ranked' && R.round > 0)) {
          R.seats[free] = m.who; push({ k: 'sys', text: `${m.who.name} ngồi vào bàn` });
          if (R.seats[0] && R.seats[1]) newGame(Math.random() < 0.5 ? 0 : 1);
        } else { R.spec.set(from, m.who); push({ k: 'sys', text: `${m.who.name} vào xem` }); }
        return;
      }
      if (m.t === 'leave') {
        if (R.spec.delete(from)) return;
        if (seat < 0) return;
        const who = R.seats[seat];
        if (R.status === 'start') voidGame(`${who.name} rời bàn trước giờ đấu · ván huỷ, không tính điểm`);
        else if (R.status === 'play') finish(1 - seat, `${who.name} ${m.why || 'bỏ bàn'}`);
        R.seats[seat] = null; R.since = Date.now(); push({ k: 'sys', text: `${who.name} rời bàn` });
        if (R.seats.every((s) => !s || s.bot)) R.seats = [null, null];
        if (R.status === 'end') R.status = 'wait';
        return;
      }
      const a = m.a;
      if (a === 'emo') {
        const now = Date.now();
        if (now - (R.emoAt[from] || 0) < EMO_GAP) return;
        R.emoAt[from] = now;
        const who = seat >= 0 ? R.seats[seat] : R.spec.get(from);
        if (who) push({ k: 'emo', from, name: who.name, e: String(m.e).slice(0, 24), seat });
        return;
      }
      if (seat < 0) return; // khán giả chỉ được thả cảm xúc
      if (a === 'move') move(seat, m.x, m.y);
      else if (a === 'resign' && R.status === 'play') finish(1 - seat, `${R.seats[seat].name} đầu hàng`);
      else if (a === 'draw' && R.status === 'play') {
        /* 19/11: mỗi người chỉ được XIN hoà 1 lần/ván (đồng ý lời xin của đối thủ thì luôn được). Trước đây xin–bị từ chối–xin lại
           không giới hạn: người sắp thua spam xin hoà, hộp hỏi che bàn cờ đối thủ cho tới khi hết 30 giây/nước → người sắp thắng bị xử thua. */
        if (R.drawOffer != null && R.drawOffer !== seat) finish(-1, 'hai bên đồng ý hoà');
        else if (R.drawOffer == null && !R.g.drawUsed[seat]) { R.g.drawUsed[seat] = 1; R.drawOffer = seat; push({ k: 'drawoffer', seat });
          const o = R.seats[1 - seat]; if (o && o.bot) { R.drawOffer = null; push({ k: 'sys', text: 'Bot từ chối hoà' }); } }
      } else if (a === 'drawNo' && R.status === 'play' && R.drawOffer != null && R.drawOffer !== seat) {
        // 15/11: từ chối lời xin hoà (trước chỉ có đồng ý; muốn từ chối phải đi tiếp một nước)
        R.drawOffer = null; push({ k: 'sys', text: `${R.seats[seat].name} không đồng ý hoà` });
      } else if (a === 'undo' && R.status === 'play' && R.mode === 'casual') {
        const g = R.g;
        // 19/11: đếm theo số lần XIN (trước chỉ đếm lần được đồng ý → bị từ chối thì xin lại vô hạn, hộp hỏi che bàn đối thủ)
        if (R.undoReq != null) return;
        if (g.undoAsk[seat] >= UNDO_MAX) { push({ k: 'sys', text: `Hết lượt xin đi lại (${UNDO_MAX}/ván)` }); return; }
        if (!g.b.moves.some((x) => x.p === g.side[seat])) return;
        g.undoAsk[seat]++; R.undoReq = seat; push({ k: 'undoreq', seat });
        const o = R.seats[1 - seat]; if (o && o.bot) { R.undoReq = null; doUndo(seat); }
      } else if (a === 'undoAns' && R.status === 'play' && R.undoReq != null && R.undoReq !== seat) {
        const req = R.undoReq; R.undoReq = null;
        if (m.ok) doUndo(req); else push({ k: 'sys', text: `${R.seats[seat].name} không cho đi lại` });
      } else if (a === 'rematch' && R.status === 'end' && R.seats[0] && R.seats[1]) {
        R.rematch.add(seat);
        R.seats.forEach((s, i) => { if (s.bot) R.rematch.add(i); });
        push({ k: 'sys', text: `${R.seats[seat].name} muốn đấu lại` });
        if (R.rematch.size === 2) {
          const g = R.g, w = g.winner == null ? -1 : seatOf(g.winner);
          newGame(w < 0 ? (g.side[0] === 1 ? 1 : 0) : 1 - w); // người thua cầm X; hoà thì đổi lượt
        }
      } else if (a === 'ai' && R.mode === 'ranked' && R.status === 'wait' && R.round === 0 && R.seats.indexOf(null) >= 0) {
        // đối thủ AI lấp chỗ ở bậc thấp (ELO ≈ người chờ ± 40); máy chủ thật tự quyết, client chỉ xin
        const me = R.seats[seat], MM = root.CaroMM;
        if (!me || !MM || (me.elo || 1000) >= MM.BOT_MAX_ELO) return;
        const k = Math.floor(Math.random() * 1e6), elo = Math.max(0, Math.round((me.elo || 1000) + (Math.random() - 0.5) * 80));
        const av = root.CaroMeta && root.CaroMeta.presetAv ? root.CaroMeta.presetAv(k) : null;
        const free = R.seats.indexOf(null);
        R.seats[free] = { id: 'ai-' + R.id, name: MM.BOT_NAMES[k % MM.BOT_NAMES.length], look: k, av, bot: true, ai: true, elo, frame: elo >= 1000 ? 'f_go' : 'f_none', title: null, games: 10 + (k % 90) };
        newGame(Math.random() < 0.5 ? 0 : 1);
      } else if (a === 'addbot' && R.status === 'wait') {
        const free = R.seats.indexOf(null);
        if (free >= 0) { R.seats[free] = { id: 'bot-' + R.id, name: 'Bot', look: 777, av: root.CaroMeta ? root.CaroMeta.presetAv(17) : null, bot: true, elo: 1000, frame: 'f_none' }; push({ k: 'sys', text: 'Bot ngồi vào bàn' }); }
        if (R.seats[0] && R.seats[1]) newGame(Math.random() < 0.5 ? 0 : 1);
      }
    };

    R.tick = function (now) {
      let ch = false;
      if (R.status === 'start' && now >= R.startAt) {
        R.status = 'play'; startTurn(now); ch = true;
        const s = R.seats[seatToMove()]; if (s && s.bot) R.botAt = now + (s.ai ? 1500 + Math.random() * 1500 : 900);
      }
      if (R.status === 'play') {
        const si = seatToMove(), s = R.seats[si];
        if (s && s.bot && now >= R.botAt) { const lvl = s.ai && root.CaroMM ? root.CaroMM.botLevel(s.elo) : 'thuong'; const mv = C.bestMove(R.g.b, R.g.turn, lvl, Math.random, R.block2); move(si, mv.x, mv.y); ch = true; }
        else if (remain(si, now) <= 0) { finish(1 - si, `${s.name} hết giờ`); ch = true; }
        else if (MOVE_LIMIT && !(s && s.bot) && now - R.g.turnAt >= MOVE_LIMIT) { finish(1 - si, `${s.name} quá ${MOVE_LIMIT / 1000} giây không đi`); ch = true; }
      }
      if (humans() === 0) { if (!R.emptySince) R.emptySince = now; } else R.emptySince = 0;
      return ch;
    };
    R.dead = (now) => R.emptySince && now - R.emptySince > 8000;
    R.drain = () => R.out.splice(0);
    R.seatOf = seatOf;
    R.isSoloBot = () => R.seats.filter((s) => s && !s.bot).length === 1 && R.seats.some((s) => s && s.bot) && R.spec.size === 0;
    R.members = () => [...R.seats.filter((s) => s && !s.bot).map((s) => s.id), ...R.spec.keys()];
    R.summary = () => ({
      id: R.id, name: R.name, host: R.hostName, mode: R.mode, block2: R.block2, tc: R.tc, status: R.status,
      wait: R.seats[0] && !R.seats[1] && !(R.mode === 'ranked' && R.round > 0) ? { id: R.seats[0].id, elo: R.seats[0].elo || 1000, placing: (R.seats[0].games || 0) < 10, since: R.since } : null,
      players: R.seats.map((s) => s && { name: s.name, look: s.look, av: s.av || null, bot: !!s.bot, elo: s.elo || 1000, frame: s.frame }), spec: R.spec.size, round: R.round,
    });
    R.view = (pid) => {
      const now = Date.now(), g = R.g;
      return {
        ...R.summary(), you: seatOf(pid), spectating: R.spec.has(pid),
        seats: R.seats.map((s) => s && { id: s.id, name: s.name, look: s.look, av: s.av || null, bot: !!s.bot, ai: !!s.ai, wins: R.score[s.id] || 0, elo: s.elo || 1000, frame: s.frame || 'f_none', title: s.title || null, board: s.board || 'b_giay', room: s.room || 'r_quan_net', games: s.games || 0 }),
        specNames: [...R.spec.values()].map((w) => w.name).slice(0, 8),
        startIn: Math.max(0, R.startAt - now), drawOffer: R.drawOffer, undoReq: R.undoReq, rematch: [...R.rematch], undoMax: UNDO_MAX,
        g: g && { hist: g.b.moves.map((m) => [m.x, m.y, m.p]), cells: Array.from(g.b.cells), side: g.side, turn: g.turn, winner: g.winner, line: g.line, reason: g.reason,
          clock: [remain(0, now), remain(1, now)], running: R.status === 'play' ? seatToMove() : -1, last: g.last, moves: g.b.moves.length, undos: g.undos.slice(), undoAsk: g.undoAsk.slice(), drawUsed: g.drawUsed.slice(),
          moveLeft: !MOVE_LIMIT ? null : R.status === 'play' ? Math.max(0, MOVE_LIMIT - (now - g.turnAt)) : MOVE_LIMIT, moveLimit: MOVE_LIMIT },
      };
    };
    /* 15/11 giữ ván qua deploy: ảnh chụp đủ để dựng lại bàn sau khi máy chủ khởi động lại (DO lưu vào bộ nhớ riêng).
       Không chứa gì bí mật ngoài trường của ghế (đã có trong view). */
    R.snapshot = () => {
      const g = R.g;
      return { v: 1, id: R.id, name: R.name, mode: R.mode, block2: R.block2, tc: R.tc.id, hostName: R.hostName, seats: R.seats, spec: [...R.spec],
        score: R.score, round: R.round, since: R.since, status: R.status, startAt: R.startAt, rematch: [...R.rematch], drawOffer: R.drawOffer, undoReq: R.undoReq, botAt: R.botAt,
        g: g && { moves: g.b.moves.map((m) => [m.x, m.y, m.p]), side: g.side, turn: g.turn, winner: g.winner, line: g.line, reason: g.reason, last: g.last,
          clock: g.clock.slice(), turnAt: g.turnAt, undos: g.undos.slice(), undoAsk: g.undoAsk.slice(), drawUsed: g.drawUsed.slice(), tags: g.tags } };
    };
    return R;
  }
  /* dựng lại bàn từ ảnh chụp; paused = số ms máy chủ "ngủ" (khởi động lại) → cộng vào mốc giờ để đồng hồ không chạy trong lúc đó */
  function restore(s, paused, now) {
    const R = create({ id: s.id, name: s.name, mode: s.mode, tc: s.tc, block2: s.block2 }, { name: s.hostName });
    const d = Math.max(0, paused | 0);
    R.seats = s.seats || [null, null]; R.spec = new Map(s.spec || []); R.score = s.score || {}; R.round = s.round | 0;
    R.since = s.since || Date.now(); R.status = s.status || 'wait'; R.startAt = (s.startAt || 0) + d; R.rematch = new Set(s.rematch || []);
    R.drawOffer = s.drawOffer == null ? null : s.drawOffer; R.undoReq = s.undoReq == null ? null : s.undoReq; R.botAt = (s.botAt || 0) + d;
    if (s.g) {
      const b = C.newBoard(N); (s.g.moves || []).forEach(([x, y, p]) => C.play(b, x, y, p));
      R.g = { b, side: s.g.side, turn: s.g.turn, winner: s.g.winner, line: s.g.line, reason: s.g.reason || '', last: s.g.last,
        clock: s.g.clock.slice(), turnAt: Math.min(now || Date.now(), (s.g.turnAt || 0) + (R.status === 'play' ? d : 0)), undos: s.g.undos || [0, 0], undoAsk: s.g.undoAsk || (s.g.undos || [0, 0]).slice(), drawUsed: s.g.drawUsed || [0, 0], tags: s.g.tags || [] };
    }
    return R;
  }
  root.CaroRoom = { create, restore, N, TC, MOVE_LIMIT };
})(typeof window !== 'undefined' ? window : globalThis);
