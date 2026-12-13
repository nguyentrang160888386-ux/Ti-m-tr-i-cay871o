/* Ma Sói – "trọng tài" của 1 phòng nhiều người (thuần logic, cần engine.js = window.MaSoi).
   Bây giờ chạy trong tab chủ phòng qua arcade/net-local.js; sau này chạy nguyên trong Durable Object `WerewolfRoom`.
   Mỗi người chỉ nhận góc nhìn của mình (view): vai bí mật, kết quả soi, nạn nhân cho Phù Thủy, kênh chat Sói/nghĩa địa.
   Bot dùng AI của engine.js (16/11): Sói phối hợp theo người Sói thật, Tiên Tri lên tiếng, bỏ phiếu theo nghi ngờ, ban ngày có bàn luận;
   bot đồng ý "ĐI BỎ PHIẾU" theo đa số người thật; người rời giữa ván được bot đánh thay. */
(function (root) {
  'use strict';
  const M = root.MaSoi;
  const PH = { night: 30, witch: 15, morning: 8, hunter: 12, day: 90, vote: 25, verdict: 7 };   // 16/11: ngày 90 s (có voice chat bàn luận lâu hơn); đa số bấm "ĐI BỎ PHIẾU" thì vào biểu quyết sớm
  const REACTS = ['👍', '😱', '🤔', '😂', '🔥', '🐺'];
  const MIN_PLAYERS = 6;
  const RANKED_HUMANS = 3;          // ván tính Điểm Sói khi có ≥ 3 người thật lúc bắt đầu (chặn cày điểm bằng bot)
  const QUICK_WAIT = 60000, QUICK_FULL = 5000;   // "Tìm ván": đủ người → 5 s; không thì 60 s sau người đầu tiên → thêm bot và bắt đầu

  /* trang trí hiển thị (khung, danh hiệu, bậc) do client gửi: chỉ để làm đẹp, lọc cứng; máy chủ thật sẽ tự tra từ hồ sơ */
  function cleanDeco(d) {
    if (!d || typeof d !== 'object') return null;
    const frame = /^f_[a-z]{2,8}$/.test(d.frame) ? d.frame : 'f_none';
    return { frame, title: String(d.title || '').slice(0, 24), tier: Math.max(0, Math.min(8, d.tier | 0)), mr: Math.max(0, Math.min(4000, d.mr | 0)) };
  }
  function botDeco(k) {
    const f = ['f_go', 'f_la', 'f_none', 'f_nanh', 'f_long'][k % 5], T = ['', 'Thính Tai', 'Tân Binh Làng', '', 'Lão Làng'][k % 5];
    return { frame: f, title: T, tier: 1 + (k % 5), mr: 900 + k * 60 };
  }

  function create(opts, host) {
    const R = {
      id: opts.id, name: String(opts.name || 'Làng của ' + host.name).slice(0, 32), cap: [6, 8, 10].includes(opts.cap) ? opts.cap : 8, fast: !!opts.fast && !opts.server, voice: opts.voice !== false, skip: new Set(), reactAt: {},
      quick: !!opts.quick, autoAt: 0, round: 0, ranked: false, server: !!opts.server, private: !!opts.private && !opts.quick,   // riêng tư: không hiện ở sảnh, vào bằng lời mời / mã làng
      speed: opts.server ? Math.max(1, Math.min(200, Number(opts.speed) || 1)) : (opts.fast ? 3 : 1),   // máy chủ: chỉ test/QA đặt MASOI_SPEED
      hostName: host.name, hostId: host.id, seats: [], spec: new Map(), status: 'wait', st: null,
      phase: 'wait', phaseEnd: 0, phaseDur: 0, acts: null, witch: null, votes: {}, hunters: [], after: null,
      chat: [], seq: 0, news: null, newsSeq: 0, out: [], emptySince: 0,
    };
    const now = () => Date.now();
    const sec = (k) => (PH[k] * 1000) / R.speed;
    const seatOf = (pid) => R.seats.findIndex((s) => s && s.id === pid);
    const P = (i) => R.st.players[i];
    const lbl = (i) => `${R.seats[i].name} (${i + 1})`;
    const say = (ch, text, from, extra) => { R.chat.push(Object.assign({ n: ++R.seq, ch, text, from: from == null ? null : from, day: R.st ? R.st.day : 0 }, extra || {})); if (R.chat.length > 200) R.chat.shift(); };
    const news = (o) => { R.news = Object.assign({ id: ++R.newsSeq }, o); };
    const rnd = (a) => a[Math.floor(Math.random() * a.length)];
    const humans = () => R.seats.filter((s) => s && !s.bot && !s.left).length + R.spec.size;
    /* người thật còn sống và còn trong phòng (bot + người đã rời không tính khi đếm đa số "ĐI BỎ PHIẾU") */
    const liveHumans = () => M.alive(R.st).filter((p) => !p.bot).length;
    const skipNeed = () => Math.floor(liveHumans() / 2) + 1;
    function botNightPick(p) { const t = M.botNight(R.st, p); return t != null ? t : rnd(M.nightTargets(R.st, p)); }

    const BOT_NAMES = ['Tèo', 'Bin', 'Su', 'Mập', 'Cò', 'Na', 'Bống', 'Khoa', 'Linh', 'Tũn', 'Ken', 'Mít'];
    function addBot() {
      let k = 1; while (R.seats.some((s) => s.id === `bot-${R.id}-${k}`)) k++;
      R.seats.push({ id: `bot-${R.id}-${k}`, name: (R.server ? 'Bot ' + BOT_NAMES[(k - 1) % BOT_NAMES.length] : 'Bot ' + k), look: 1000 + k * 7919, bot: true, deco: R.server ? null : botDeco(k) });   // máy chủ: bot không đeo khung (khung "Nanh Sói" trên bot dễ bị hiểu là lộ vai)
    }
    function setPhase(k) { if (k === 'day') { R.skip = new Set(); R.nextTalk = now() + 3500; } R.phase = k; R.phaseDur = sec(k); R.phaseEnd = now() + R.phaseDur; }

    /* ------------------------------------------------------------ bắt đầu */
    function start() {
      const seats = R.seats.filter(Boolean);
      R.seats = seats;
      R.round++; R.autoAt = 0;
      R.ranked = seats.filter((x) => !x.bot).length >= RANKED_HUMANS;
      R.st = M.newGame({ n: seats.length, seed: (now() ^ (Math.random() * 1e9)) >>> 0, you: -1, seats });
      R.status = 'play';
      say('sys', `Bắt đầu! ${seats.length} người, có ${M.counts(R.st).w} Ma Sói trong làng`);
      if (R.server) say('sys', R.ranked ? 'Ván xếp hạng · tính Điểm Sói' : `Ván luyện tập (dưới ${RANKED_HUMANS} người thật) · không tính Điểm Sói`);
      startNight();
    }
    function startNight() {
      R.acts = { bites: {}, protect: null, check: null, save: false, poison: null };
      R.votes = {};
      setPhase('night');
      say('sys', `Đêm ${R.st.day} · cả làng đi ngủ`);
      // bot chọn ngay theo AI (Sói bot sẽ đổi theo khi người Sói thật chọn)
      M.alive(R.st).forEach((p) => { if (p.bot) nightAct(p.id, botNightPick(p), true); });
    }
    const NIGHT_ROLES = ['soi', 'tientri', 'baove'];
    function nightAct(i, t, bot) {
      const p = P(i);
      if (R.phase !== 'night' || !p.alive || !NIGHT_ROLES.includes(p.role) || t == null || !M.nightTargets(R.st, p).includes(t)) return;
      if (p.role === 'soi') {
        R.acts.bites[i] = t;
        if (!bot) {
          say('wolf', `chọn cắn ${lbl(t)}`, i);
          // bầy Sói bot theo lựa chọn của người Sói thật (không bị bot bốc ngẫu nhiên lấn át)
          M.alive(R.st).forEach((q) => { if (q.bot && q.role === 'soi' && R.acts.bites[q.id] !== t) { R.acts.bites[q.id] = t; say('wolf', `đồng ý cắn ${lbl(t)}`, q.id); } });
        }
      }
      else if (p.role === 'baove') R.acts.protect = t;
      else R.acts.check = t;
    }
    function nightDone() {
      return M.alive(R.st).filter((p) => NIGHT_ROLES.includes(p.role) && M.nightTargets(R.st, p).length)
        .every((p) => (p.role === 'soi' ? R.acts.bites[p.id] != null : p.role === 'baove' ? R.acts.protect != null : R.acts.check != null));
    }
    function endNight() {
      // cả bầy Sói không ai chọn (người thật treo máy) → tự cắn theo AI, nếu không ván có thể kéo dài vô tận
      const wolves = M.alive(R.st).filter((p) => p.role === 'soi');
      if (wolves.length && !wolves.some((p) => R.acts.bites[p.id] != null)) {
        wolves.forEach((p) => { R.acts.bites[p.id] = botNightPick(p); });
        say('wolf', 'Hết giờ mà bầy chưa chọn · tự cắn ngẫu nhiên');
      }
      const w = M.alive(R.st).find((p) => p.role === 'phuthuy');
      const victim = M.biteTarget(R.st, R.acts.bites);
      R.acts.bites = victim == null ? {} : { x: victim };
      if (w && (R.st.potions.save || R.st.potions.poison)) {
        R.witch = { by: w.id, victim, save: false, poison: null, done: false };
        setPhase('witch');
        if (w.bot) botWitchAct();
        return;
      }
      resolveNight();
    }
    function botWitchAct() {
      const w = P(R.witch.by), d = M.botWitch(R.st, w, R.witch.victim);
      R.witch.save = !!d.save && R.witch.victim != null && R.st.potions.save;
      R.witch.poison = R.st.potions.poison && d.poison != null && P(d.poison).alive && d.poison !== w.id ? d.poison : null;
      R.witch.done = true;
    }
    function resolveNight() {
      if (R.witch) { R.acts.save = R.witch.save; R.acts.poison = R.witch.poison; R.witch = null; }
      const r = M.resolveNight(R.st, R.acts);
      if (r.check) say('priv', `Bạn soi ${lbl(r.check.t)}: ${r.check.w ? 'MA SÓI' : 'dân làng'}`, null, { to: r.check.by });
      if (r.saved === 'phuthuy') { const w = R.st.players.find((p) => p.role === 'phuthuy'); if (w) say('priv', 'Bình cứu đã dùng, nạn nhân sống sót', null, { to: w.id }); }
      const deaths = r.killed.map((i) => ({ seat: i, out: P(i).out, role: P(i).role }));
      deaths.forEach((d) => say('sys', `Đêm qua ${lbl(d.seat)} đã chết`));   // không lật bài, không nói cách chết (giữ bí mật Phù Thủy)
      if (!deaths.length) say('sys', 'Đêm qua bình yên, không ai chết');
      news({ type: 'morning', day: R.st.day, deaths });
      R.hunters = r.hunters.slice();
      R.after = 'day';
      setPhase('morning');
    }
    const OUTV = { bite: 'bị Sói cắn', poison: 'trúng độc', shot: 'bị Thợ Săn bắn', vote: 'bị treo cổ' };

    function afterDeaths() {
      if (R.st.winner) return finish();
      if (R.hunters.length) {
        R.hunter = R.hunters.shift();
        setPhase('hunter');
        say('sys', `${lbl(R.hunter)} là Thợ Săn! Được bắn 1 người`);
        if (P(R.hunter).bot) shoot(M.botShoot(R.st, P(R.hunter)));
        return;
      }
      if (R.after === 'day') { setPhase('day'); say('sys', `Ngày ${R.st.day} · thảo luận`); }
      else startNight();
    }
    function shoot(t) {
      const h = R.hunter; R.hunter = null;
      if (t != null && M.hunterShoot(R.st, h, t) != null) {
        say('sys', `Đoàng! ${lbl(t)} bị bắn chết`);
        news({ type: 'shot', by: h, seat: t, role: P(t).role });
        if (P(t).role === 'thosan') R.hunters.push(t);
        setPhase('verdict');
      } else { say('sys', `${lbl(h)} không bắn ai`); afterDeaths(); }
    }
    /* bot đánh thay người vừa rời cho pha đang diễn ra */
    function botTakeOver(i) {
      const p = P(i); if (R.status !== 'play') return;
      if (R.phase === 'night' && p.alive) nightAct(i, botNightPick(p), true);
      else if (R.phase === 'witch' && R.witch && R.witch.by === i && !R.witch.done) botWitchAct();
      else if (R.phase === 'hunter' && R.hunter === i) shoot(M.botShoot(R.st, p));
      else if (R.phase === 'vote' && p.alive && R.votes[i] === undefined) { const t = M.botVote(R.st, p); R.votes[i] = t; say('all', t === 'skip' ? 'bỏ qua' : `treo ${lbl(t)}`, i, { kind: 'vote' }); }
      else if (R.phase === 'day' && R.skip.size >= skipNeed() && liveHumans() > 0) { say('sys', 'Đa số muốn biểu quyết sớm'); startVote(); }
    }
    function startVote() {
      R.votes = {}; setPhase('vote');
      say('sys', 'Biểu quyết! Người nhiều phiếu nhất bị treo cổ');
      M.alive(R.st).forEach((p) => {
        if (!p.bot) return;
        const t = M.botVote(R.st, p);
        R.votes[p.id] = t; say('all', t === 'skip' ? 'bỏ qua' : `treo ${lbl(t)}`, p.id, { kind: 'vote' });
      });
    }
    function endVote() {
      const r = M.resolveVote(R.st, R.votes);
      const tallyNames = Object.entries(r.tally).map(([t, c]) => `${lbl(Number(t))}: ${c}`).join(', ');
      if (r.out != null) say('sys', `${lbl(r.out)} bị treo cổ${tallyNames ? ` · phiếu: ${tallyNames}` : ''}`);
      else say('sys', r.tie ? 'Hoà phiếu, không ai bị treo cổ' : 'Đa số bỏ qua, không ai bị treo cổ');
      news({ type: 'verdict', seat: r.out, role: r.out != null ? P(r.out).role : null, tie: r.tie });
      R.hunters = r.hunter != null ? [r.hunter] : [];
      R.after = 'night';
      setPhase('verdict');
    }
    function finish() {
      R.status = 'end'; R.phase = 'end'; R.phaseEnd = 0;
      say('sys', R.st.winner === 'v' ? 'DÂN LÀNG THẮNG!' : 'MA SÓI THẮNG!');
      news({ type: 'end', winner: R.st.winner, roles: R.st.players.map((p) => p.role) });
      R.out.push({ k: 'end', winner: R.st.winner, round: R.round, ranked: R.ranked, day: R.st.day,
        seats: R.seats.map((s, i) => ({ pid: s.bot ? null : s.id, name: s.name, role: P(i).role, alive: P(i).alive, bot: !!s.bot, left: !!s.left })) });
    }

    /* ------------------------------------------------------------ nhận lệnh */
    R.handle = function (from, m) {
      let i = seatOf(from);
      if (m.t === 'join') {
        if (i >= 0 && R.seats[i].left) {   // quay lại ghế cũ: lấy lại quyền điều khiển
          R.seats[i].left = false; if (R.st) P(i).bot = !!R.seats[i].bot; say('sys', `${R.seats[i].name} đã quay lại`); return;
        }
        if (i >= 0 || R.spec.has(from)) return;
        if (R.status === 'wait' && R.seats.length < R.cap) { R.seats.push(Object.assign({}, m.who, { deco: cleanDeco(m.who.deco) })); say('sys', `${m.who.name} vào làng`); }
        else { R.spec.set(from, Object.assign({}, m.who, { deco: null })); say('sys', `${m.who.name} vào xem`); }
        return;
      }
      if (m.t === 'leave') {
        if (R.spec.delete(from)) return;
        if (i < 0) return;
        if (R.status === 'wait') {
          say('sys', `${R.seats[i].name} rời làng`); R.seats.splice(i, 1);
          if (from === R.hostId && R.seats.some((s) => !s.bot)) R.hostId = R.seats.find((s) => !s.bot).id;
          if (!R.seats.some((s) => !s.bot)) R.seats = [];
        } else {
          R.seats[i].left = true; R.skip.delete(i); say('sys', `${R.seats[i].name} đã thoát · bot đánh thay`);
          if (R.st) { P(i).bot = true; botTakeOver(i); }
        }
        if (from === R.hostId) {   // chuyển chủ phòng cho người thật còn lại (để còn bấm VÁN MỚI)
          const nx = R.seats.find((s) => !s.bot && !s.left) || null;
          if (nx) { R.hostId = nx.id; R.hostName = nx.name; say('sys', `${nx.name} giờ là chủ làng`); }
          else if (R.spec.size) { const [sid, sw] = R.spec.entries().next().value; R.hostId = sid; R.hostName = sw.name; }
        }
        return;
      }
      const a = m.a;
      if (R.status === 'wait') {
        if (R.quick && a === 'quickgo' && i >= 0 && !R.seats[i].bot) { R.autoAt = Math.min(R.autoAt || Infinity, now() + 3000 / R.speed); say('sys', `${R.seats[i].name} muốn bắt đầu ngay · thêm bot sau 3 giây`); return; }
        if (R.quick && ['addbot', 'fillbots', 'kickbots', 'start', 'cap'].includes(a)) return;   // phòng "Tìm ván" tự chạy
        if (a === 'addbot' && R.seats.length < R.cap && from === R.hostId) addBot();
        else if (a === 'fillbots' && from === R.hostId) { while (R.seats.length < R.cap) addBot(); }
        else if (a === 'kickbots' && from === R.hostId) R.seats = R.seats.filter((s) => !s.bot);
        else if (a === 'start' && from === R.hostId && R.seats.length >= MIN_PLAYERS) start();
        else if (a === 'cap' && from === R.hostId && [6, 8, 10].includes(m.cap) && R.seats.length <= m.cap) R.cap = m.cap;
        else if (a === 'say' && (i >= 0 || R.spec.has(from))) say('all', String(m.text || '').slice(0, 120), i >= 0 ? i : null, i < 0 ? { name: R.spec.get(from).name } : null);
        return;
      }
      if (a === 'again' && R.status === 'end' && from === R.hostId) {
        R.seats = R.seats.filter((s) => !s.left).map((s) => ({ id: s.id, name: s.name, look: s.look, bot: s.bot, deco: s.deco }));
        R.status = 'wait'; R.phase = 'wait'; R.st = null; R.news = null; R.chat = []; say('sys', 'Ván mới! Chờ chủ phòng bắt đầu');
        return;
      }
      if (R.status !== 'play' || i < 0) {
        if (a === 'say' && R.spec.has(from)) say('dead', String(m.text || '').slice(0, 120), null, { name: R.spec.get(from).name });
        return;
      }
      const p = P(i);
      if (a === 'react') {   // cảm xúc nổi trên đầu nhân vật (công khai, mỗi ghế 1 lần / 1,2 s)
        if (!REACTS.includes(m.e) || !p.alive || now() - (R.reactAt[i] || 0) < 1200) return;
        R.reactAt[i] = now(); R.out.push({ k: 'react', seat: i, e: m.e }); return;
      }
      if (a === 'skipday' && R.phase === 'day' && p.alive) {   // đa số người sống đồng ý thì vào biểu quyết ngay
        if (R.skip.has(i)) R.skip.delete(i); else R.skip.add(i);
        if (R.skip.size >= skipNeed()) { say('sys', 'Đa số muốn biểu quyết sớm · bot đồng ý'); startVote(); }
        return;
      }
      if (a === 'say') {
        const text = String(m.text || '').slice(0, 120);
        if (!text) return;
        if (!p.alive) say('dead', text, i);
        else if (R.phase === 'night' || R.phase === 'witch') { if (p.role === 'soi') say('wolf', text, i); }
        else {
          say('all', text, i, { kind: m.kind || null });
          const t = Number.isInteger(m.target) && P(m.target) ? m.target : null;
          if (m.kind && ['accuse', 'clear', 'claim', 'defend'].includes(m.kind)) M.applyEvent(R.st, { from: i, kind: m.kind, t, w: !!m.w, text });
          else if (!m.kind) { const ev = M.parseChat(R.st, i, text); if (ev.kind !== 'chat') M.applyEvent(R.st, ev); }   // bot "nghe" chat tự do: "nghi 3", "5 là dân"…
        }
      } else if (a === 'night') nightAct(i, m.target, false);
      else if (a === 'witch' && R.phase === 'witch' && R.witch && R.witch.by === i && !R.witch.done) {
        R.witch.save = !!m.save && R.witch.victim != null && R.st.potions.save;
        R.witch.poison = R.st.potions.poison && m.poison != null && P(m.poison) && P(m.poison).alive && m.poison !== i ? m.poison : null;
        R.witch.done = true;
      } else if (a === 'shoot' && R.phase === 'hunter' && R.hunter === i) shoot(m.target == null ? null : m.target);
      else if (a === 'vote' && R.phase === 'vote' && p.alive && R.votes[i] === undefined) {
        const t = m.target === 'skip' ? 'skip' : m.target;
        if (t === 'skip' || (P(t) && P(t).alive && t !== i)) { R.votes[i] = t; say('all', t === 'skip' ? 'bỏ qua' : `treo ${lbl(t)}`, i, { kind: 'vote' }); }
      }
    };

    /* ------------------------------------------------------------ đồng hồ */
    R.tick = function (t) {
      if (humans() === 0) { if (!R.emptySince) R.emptySince = t; } else R.emptySince = 0;
      if (R.status === 'wait' && R.quick) {   // "Tìm ván": tự bắt đầu
        const hs = R.seats.filter((x) => !x.bot).length;
        if (!hs) { if (R.autoAt) { R.autoAt = 0; return true; } return false; }
        const want = R.seats.length >= R.cap ? Math.min(R.autoAt || Infinity, t + QUICK_FULL / R.speed) : (R.autoAt || t + QUICK_WAIT / R.speed);
        if (want !== R.autoAt) { R.autoAt = want; return true; }
        if (t >= R.autoAt) {
          while (R.seats.length < R.cap) addBot();
          R.hostId = (R.seats.find((x) => !x.bot) || {}).id || R.hostId;
          start(); return true;
        }
        return false;
      }
      if (R.status !== 'play') return false;
      const due = t >= R.phaseEnd;
      const ph = R.phase;
      if (ph === 'night' && (due || (nightDone() && t > R.phaseEnd - R.phaseDur + 4000 / R.speed))) { endNight(); return true; }
      if (ph === 'witch' && (due || R.witch.done)) { resolveNight(); return true; }
      if (ph === 'morning' && due) { afterDeaths(); return true; }
      if (ph === 'hunter' && due) { shoot(null); return true; }
      if (ph === 'day' && (due || (liveHumans() === 0 && t > R.phaseEnd - R.phaseDur + 8000 / R.speed))) { startVote(); return true; }
      if (ph === 'day' && t >= (R.nextTalk || 0)) {   // bot bàn luận: mỗi 2,5–5,5 s một câu
        R.nextTalk = t + 2500 + Math.random() * 3000;
        const bots = M.alive(R.st).filter((p) => p.bot);
        if (bots.length) {
          const p = rnd(bots), ev = M.botSay(R.st, p, (R.talkTick = (R.talkTick || 0) + 1));
          if (ev) { say('all', ev.text, p.id, { kind: ev.kind }); M.applyEvent(R.st, ev); return true; }
        }
      }
      if (ph === 'vote' && (due || M.alive(R.st).every((p) => R.votes[p.id] !== undefined))) { endVote(); return true; }
      if (ph === 'verdict' && due) { afterDeaths(); return true; }
      return false;
    };
    R.dead = (t) => R.emptySince && t - R.emptySince > 10000;
    R.drain = () => R.out.splice(0);
    R.members = () => [...R.seats.filter((s) => s && !s.bot && !s.left).map((s) => s.id), ...R.spec.keys()];
    R.summary = () => ({ id: R.id, name: R.name, host: R.hostName, voice: R.voice, cap: R.cap, n: R.seats.length, humans: R.seats.filter((x) => !x.bot).length, status: R.status, day: R.st ? R.st.day : 0, spec: R.spec.size, quick: R.quick, private: R.private, autoLeft: R.autoAt ? Math.max(0, R.autoAt - now()) : 0 });
    R.seatOf = seatOf;
    /* ghi/đọc toàn bộ ván (máy chủ giữ ván qua deploy) */
    const KEEP = ['name', 'cap', 'voice', 'quick', 'private', 'speed', 'autoAt', 'round', 'ranked', 'hostName', 'hostId', 'seats', 'status', 'phase', 'phaseEnd', 'phaseDur', 'acts', 'witch', 'votes', 'hunters', 'hunter', 'after', 'chat', 'seq', 'news', 'newsSeq', 'emptySince', 'reactAt', 'nextTalk', 'talkTick'];
    R.snapshot = () => {
      const o = { v: 1, id: R.id, skip: [...R.skip], spec: [...R.spec.entries()], st: R.st ? M.freeze(R.st) : null };
      KEEP.forEach((k) => { o[k] = R[k] === undefined ? null : R[k]; });
      return JSON.parse(JSON.stringify(o));
    };
    R.load = (o, gap) => {
      KEEP.forEach((k) => { if (o[k] !== null && o[k] !== undefined) R[k] = o[k]; });
      R.hunter = o.hunter == null ? null : o.hunter; R.witch = o.witch || null;
      R.skip = new Set(o.skip || []); R.spec = new Map(o.spec || []); R.st = o.st ? M.thaw(o.st) : null; R.out = [];
      const g = Math.max(0, gap || 0);   // máy chủ "ngủ" bao lâu thì cộng bấy nhiêu vào đồng hồ (không ai mất giờ)
      if (g) { if (R.phaseEnd) R.phaseEnd += g; if (R.autoAt) R.autoAt += g; if (R.nextTalk) R.nextTalk += g; if (R.emptySince) R.emptySince += g; }
      return R;
    };

    /* ------------------------------------------------------------ góc nhìn riêng */
    R.view = function (pid) {
      const i = seatOf(pid), st = R.st;
      const meP = st && i >= 0 ? P(i) : null;
      // 17/11 chủ game: giữ bí mật vai tới HẾT VÁN với mọi người — kể cả người đã chết và khán giả (tránh lộ ra ngoài / qua voice nghĩa địa)
      const allSee = !st || R.status === 'end';
      const ghost = R.status === 'play' && (i < 0 || (meP && !meP.alive));   // người chết / khán giả: chat + voice nghĩa địa
      // KHÔNG lật bài: người còn sống chỉ biết vai mình (+ đồng đội Sói). Người chết / khán giả / hết ván thấy hết.
      const seeRole = (k) => allSee || k === i || (meP && meP.role === 'soi' && P(k).role === 'soi');
      // cách chết: chỉ công khai treo cổ / bị Thợ Săn bắn (ai cũng thấy); bị cắn hay trúng độc thì chỉ biết "đã chết"
      const outFor = (p) => (p.alive ? null : allSee || p.out === 'vote' || p.out === 'shot' ? p.out : 'dead');
      const newsFor = (n) => {
        if (!n || allSee) return n;
        const o = Object.assign({}, n);
        if (o.deaths) o.deaths = o.deaths.map((d) => ({ seat: d.seat, out: outFor(P(d.seat)), role: seeRole(d.seat) ? d.role : null }));
        if (o.type === 'verdict' || o.type === 'shot') o.role = o.seat != null && seeRole(o.seat) ? o.role : null;
        return o;
      };
      const seats = R.seats.map((s, k) => {
        const p = st && P(k);
        const show = p && seeRole(k);
        return { pid: s.bot ? null : s.id, name: s.name, look: s.look, deco: s.deco || null, bot: !!s.bot, left: !!s.left, host: s.id === R.hostId, alive: p ? p.alive : true, out: p ? outFor(p) : null, role: show ? p.role : null };
      });
      const v = { id: R.id, name: R.name, cap: R.cap, status: R.status, phase: R.phase, isHost: pid === R.hostId, you: i, spectating: i < 0,
        left: R.phaseEnd ? Math.max(0, R.phaseEnd - now()) : 0, dur: R.phaseDur, day: st ? st.day : 0, seats, news: newsFor(R.news),
        counts: st ? (allSee ? M.counts(st) : { all: M.counts(st).all, w: st.players.filter((p) => p.role === 'soi').length, hidden: true }) : null, winner: st ? st.winner : null, specCount: R.spec.size, minPlayers: MIN_PLAYERS, voice: R.voice, myPid: pid,
        quick: R.quick, autoLeft: R.autoAt ? Math.max(0, R.autoAt - now()) : 0, ranked: R.ranked, rankedMin: RANKED_HUMANS, round: R.round, server: R.server, private: R.private };
      if (R.status === 'play' && R.phase === 'day' && st) { v.skip = R.skip.size; v.skipNeed = skipNeed(); v.mySkip = R.skip.has(i); }
      // (bỏ v.night: trước đây người chết / khán giả thấy Sói cắn ai, ai được bảo vệ → lộ vai)
      if (meP) {
        const role = meP.role;
        v.me = { role, alive: meP.alive };
        if (role === 'tientri') v.me.checks = st.minds[i].checks.map((c) => ({ t: c.t, w: c.w }));
        if (role === 'baove') v.me.lastProtect = st.lastProtect;
        if (role === 'phuthuy') v.me.potions = Object.assign({}, st.potions);
        if (R.phase === 'night' && meP.alive) {
          v.me.targets = NIGHT_ROLES.includes(role) ? M.nightTargets(st, meP) : [];
          v.me.pick = role === 'soi' ? R.acts.bites[i] : role === 'baove' ? R.acts.protect : role === 'tientri' ? R.acts.check : null;
          if (role === 'soi') { const wp = {}; Object.entries(R.acts.bites).forEach(([b, t]) => { (wp[t] = wp[t] || []).push(R.seats[b].name); }); v.me.wolfPicks = wp; }
        }
        if (R.phase === 'witch' && R.witch && R.witch.by === i) v.me.witch = { victim: R.witch.victim, done: R.witch.done };
        if (R.phase === 'hunter' && R.hunter === i) v.me.canShoot = true;
        if (R.phase === 'vote') v.me.vote = R.votes[i];
      }
      if (R.phase === 'hunter') v.hunter = R.hunter;
      if (R.phase === 'vote' || R.phase === 'verdict') v.votes = Object.assign({}, R.votes);   // phiếu bầu công khai (chat vốn đã báo "treo X")
      if (R.phase === 'vote' || R.phase === 'verdict') { const tally = {}; Object.values(R.votes).forEach((t) => { if (t !== 'skip') tally[t] = (tally[t] || 0) + 1; }); v.tally = tally; }
      if (st) v.claims = st.claims.filter((c) => st.players[c.from].alive).map((c) => c.from);
      // chat: lọc theo kênh
      const canWolf = meP && meP.role === 'soi', canDead = ghost;
      v.chat = R.chat.filter((c) => c.ch === 'all' || c.ch === 'sys' || (c.ch === 'wolf' && (canWolf || R.status === 'end')) || (c.ch === 'dead' && (canDead || R.status === 'end')) || (c.ch === 'priv' && c.to === i))
        .slice(-80).map((c) => ({ n: c.n, ch: c.ch, text: c.text, from: c.from, name: c.name, kind: c.kind }));
      return v;
    };
    return R;
  }
  /* dựng lại phòng từ ảnh chụp (máy chủ khởi động lại) */
  function restore(snap, gap) { const R = create({ id: snap.id, cap: snap.cap, server: true, quick: snap.quick, private: snap.private, voice: snap.voice, name: snap.name, speed: snap.speed }, { id: snap.hostId, name: snap.hostName }); return R.load(snap, gap); }
  root.WerewolfRoom = { create, restore, PH, MIN_PLAYERS, RANKED_HUMANS };
})(typeof window !== 'undefined' ? window : globalThis);
