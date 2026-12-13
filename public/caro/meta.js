/* Cờ Caro – hệ thống phụ: hồ sơ, ELO, bậc, thống kê, mở khoá, Coupon, bảng xếp hạng.
   Số liệu theo docs/META_DESIGN.md. Bản demo lưu hồ sơ trong localStorage theo "ô" (?p=1,2… mỗi tab một người);
   máy chủ thật sẽ tự tính ELO/thưởng từ kết quả trọng tài, client chỉ hiển thị. */
(function (root) {
  'use strict';
  const C = root.Caro;
  const ELO = { start: 1000, kBy: [[10, 48], [40, 32], [Infinity, 24]], kHigh: [2000, 16], maxDelta: 40, oBonus: 0.03 };
  const TIERS = [
    { id: 'ga_mo', name: 'Gà Mờ', min: 0, div: 1 }, { id: 'tan_thu', name: 'Tân Thủ', min: 800, div: 3 },
    { id: 'linh_phong_may', name: 'Tập Sự Tiệm', min: 1000, div: 3 }, { id: 'dan_choi_net', name: 'Khách Quen Phố', min: 1200, div: 3 },
    { id: 'cao_thu_quan', name: 'Cao Thủ Tiệm', min: 1400, div: 3 }, { id: 'cao_thu', name: 'Cao Thủ', min: 1600, div: 3 },
    { id: 'dai_cao_thu', name: 'Đại Cao Thủ', min: 1800, div: 3 }, { id: 'ky_thanh', name: 'Kỳ Thánh', min: 2000, div: 1 },
    { id: 'ky_vuong', name: 'Kỳ Vương', min: 2200, div: 1 },
  ];
  const tierIdx = (id) => TIERS.findIndex((t) => t.id === id);
  function tierOf(elo) {
    let i = 0; TIERS.forEach((t, k) => { if (elo >= t.min) i = k; });
    const t = TIERS[i], nx = TIERS[i + 1];
    const span = nx ? nx.min - t.min : 200;
    let div = 0, label = t.name, lo = t.min, hi = nx ? nx.min : t.min + 200;
    if (t.div === 3) { const step = span / 3, k = Math.min(2, Math.floor((elo - t.min) / step)); div = 3 - k; label = `${t.name} ${['I', 'II', 'III'][div - 1]}`; lo = t.min + k * step; hi = lo + step; }
    return { id: t.id, idx: i, name: t.name, div, label, lo: Math.round(lo), hi: Math.round(hi), next: nx ? nx.name : null };
  }

  /* ------------------------------------------------------------ danh mục đồ (khớp JSON trong META_DESIGN) */
  const R = (o) => o;
  const FRAMES = [
    R({ id: 'f_none', name: 'Không khung', rarity: 'common', need: null }),
    R({ id: 'f_go', name: 'Khung Gỗ Bàn Cờ', rarity: 'common', need: ['games', 1] }),
    R({ id: 'f_tra_da', name: 'Cốc Trà Đá', rarity: 'common', need: ['games', 50] }),
    R({ id: 'f_led', name: 'Phím Cơ Đèn LED', rarity: 'rare', need: ['tier', 'dan_choi_net'] }),
    R({ id: 'f_neon_shop', name: 'Bảng Hiệu Neon', rarity: 'rare', price: 12000 }),
    R({ id: 'f_kinh_can', name: 'Kính Cận Cao Thủ', rarity: 'epic', need: ['tier', 'cao_thu'] }),
    R({ id: 'f_chuoi', name: 'Chuỗi Lửa', rarity: 'epic', need: ['bestStreak', 10] }),
    R({ id: 'f_long_ngai', name: 'Long Ngai Kỳ Vương', rarity: 'legendary', need: ['tier', 'ky_vuong'] }),
  ];
  const TITLES = [
    R({ id: 't_khai_bat', name: 'Khai Cuộc Mở Tiệm', need: ['wins', 1] }), R({ id: 't_than_chan', name: 'Thánh Chặn Đầu', need: ['blocks', 300] }),
    R({ id: 't_lat_keo', name: 'Vua Lật Kèo', need: ['comebacks', 20] }), R({ id: 't_chop_nhoang', name: 'Tốc Chiến Chớp Nhoáng', need: ['fastWins', 30] }),
    R({ id: 't_ben_bi', name: 'Thủ Thành Lì Đòn', need: ['longWins', 30] }), R({ id: 't_khong_run', name: 'Tay Không Run', need: ['noTimeoutStreak', 50] }),
    R({ id: 't_than_toc', name: 'Thần Tốc Ra Quân', need: ['quickWins', 20] }), R({ id: 't_chuoi10', name: 'Chuỗi Mười Không Gãy', need: ['bestStreak', 10] }),
    R({ id: 't_san_cao_thu', name: 'Kẻ Săn Cao Thủ', need: ['upsets', 15] }), R({ id: 't_cam_o', name: 'Cầm O Vẫn Thắng', need: ['winsAsO', 100] }),
    R({ id: 't_hoa_vuong', name: 'Hoà Bình Chủ Nghĩa', need: ['longDraws', 20] }), R({ id: 't_tram_tran', name: 'Ông Trùm Ngồi Lì', need: ['games', 500] }),
    R({ id: 't_ngan_tran', name: 'Chủ Ghế Caro', need: ['games', 2000] }), R({ id: 't_chieu_doc', name: 'Kỳ Thủ Đêm Khuya', need: ['nightWins', 50] }),
    R({ id: 't_chat_tay', name: 'Thầy Giáo Làng', need: ['never', '100 trận với Hội khác'] }), R({ id: 't_pass_s1', name: 'Dân Chơi Mùa 1', need: ['never', 'Thẻ Mùa cấp 15'] }), R({ id: 't_ky_vuong_n', name: 'Kỳ Thánh Mùa 1', need: ['tier', 'ky_thanh'] }),
  ];
  const BOARDS = [
    R({ id: 'b_giay', name: 'Vở Ô Li Học Trò', rarity: 'common', need: null }),
    R({ id: 'b_bang_den', name: 'Bảng Đen Lớp Học', rarity: 'rare', need: ['games', 100], price: 8000 }),
    R({ id: 'b_via_he', name: 'Mặt Bàn Nhựa Vỉa Hè', rarity: 'rare', price: 15000 }),
    R({ id: 'b_ban_phim', name: 'Bàn Phím Cơ', rarity: 'epic', price: 25000 }),
    R({ id: 'b_man_crt', name: 'Tivi Cổ Sài Gòn 2005', rarity: 'epic', price: 35000 }),
    R({ id: 'b_go_do', name: 'Bàn Gỗ Đỏ Đại Cao Thủ', rarity: 'legendary', need: ['tier', 'dai_cao_thu'] }),
    R({ id: 'b_rong_vang', name: 'Bàn Rồng Vàng Kỳ Vương', rarity: 'unique', need: ['tier', 'ky_vuong'] }),
  ];
  const ROOMS = [
    R({ id: 'r_quan_net', name: 'Tiệm Đêm Sài Gòn', rarity: 'common', need: null }),
    R({ id: 'r_tra_da', name: 'Vỉa Hè Trà Đá', rarity: 'rare', need: ['games', 50], price: 6000 }),
    R({ id: 'r_lop_hoc', name: 'Lớp Học Giờ Ra Chơi', rarity: 'common', need: null }),   // 14/11: phông mặc định, concept UI Caro
    R({ id: 'r_san_thuong', name: 'Sân Thượng Hoàng Hôn', rarity: 'epic', price: 25000 }),
    R({ id: 'r_mua_dem', name: 'Mưa Đêm Mái Tôn', rarity: 'epic', need: ['tier', 'cao_thu'] }),
    R({ id: 'r_cung_dien', name: 'Điện Kỳ Vương', rarity: 'legendary', need: ['tier', 'ky_thanh'] }),
  ];
  const CAT = { frame: FRAMES, title: TITLES, board: BOARDS, room: ROOMS };
  // giá Xu Caro = Coupon / 5 (đồ bán được mua bằng 1 trong 2 loại)
  [FRAMES, BOARDS, ROOMS].forEach((L) => L.forEach((it) => { if (it.price) it.xuPrice = Math.round(it.price / 5); }));
  // đồ độc quyền theo tuần (Top 3 Cúp Tuần) đăng ký động khi sở hữu
  function registerExclusive(id) {
    const RWD = root.CaroRewards; if (!RWD) return;
    let m = /^b_w(\d+)_(\d)$/.exec(id) || /^t_w(\d+)_(\d)$/.exec(id) || /^f_tuan@(\d+)$/.exec(id); if (!m) return;
    const w = +m[1], place = +(m[2] || 1), ex = RWD.exclusive(w, place).find((e) => e.id === id); if (!ex) return;
    const L = CAT[ex.cat]; if (!L.some((x) => x.id === id)) L.push({ id, name: ex.name, rarity: ex.rarity, need: ['never', 'Top ' + place + ' Cúp Tuần ' + w], exclusive: true, week: w, place });
  }
  const STAT_NAME = { games: 'trận xếp hạng', wins: 'trận thắng', blocks: 'nước chặn', comebacks: 'trận lật kèo', fastWins: 'trận thắng ≤ 25 nước',
    longWins: 'trận thắng ≥ 80 nước', noTimeoutStreak: 'trận liền không thua giờ', quickWins: 'trận thắng nhanh tay (TB ≤ 4 giây/nước)', bestStreak: 'trận thắng liên tiếp',
    upsets: 'trận thắng người hơn 200 ELO', winsAsO: 'trận thắng khi cầm O', longDraws: 'trận hoà ≥ 40 nước', nightWins: 'trận thắng lúc 0–5 giờ' };

  /* ------------------------------------------------------------ hồ sơ: LÕI DÙNG CHUNG (trình duyệt + máy chủ Durable Object)
     CaroMetaCore.create(hồSơ, { save(p), seasonPos(), cupPos() }) → API. Trình duyệt: hồ sơ localStorage (CaroMeta bên dưới);
     máy chủ: hồ sơ D1 (caro_profiles), save ghi D1, seasonPos/cupPos lấy từ BXH thật. */
  const HAS_LS = (() => { try { return typeof localStorage !== 'undefined' && typeof location !== 'undefined'; } catch (e) { return false; } })();
  const SLOT = HAS_LS ? (new URLSearchParams(location.search).get('p') || '1') : '1';
  const KEY = 'caro.profile.' + SLOT;
  const NAMES = ['Tí Ô Li', 'Bin Chặn Đầu', 'Su Bàn Cuối', 'Mập Xoài', 'Cò Đêm', 'Na Dâu'];
  function blank() {
    return { v: 1, name: SLOT === '1' ? 'Khách ' + (100 + Math.floor(Math.random() * 900)) : NAMES[(Number(SLOT) - 2) % NAMES.length] || 'Khách ' + SLOT,
      look: Math.floor(Math.random() * 1e6), elo: ELO.start, peak: ELO.start, games: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0,
      blocks: 0, comebacks: 0, fastWins: 0, longWins: 0, quickWins: 0, upsets: 0, winsAsO: 0, longDraws: 0, nightWins: 0, noTimeoutStreak: 0,
      recent: [], hist: [], coupons: 0, xu: 0, today: { d: '', n: 0 }, daily: null, chestWins: 0, chests: [], pass: { xp: 0, claimed: [] }, cup: null, weekDone: {}, owned: {}, eq: { frame: 'f_none', title: null, board: 'b_giay', room: 'r_lop_hoc' }, demoAll: false };
  }
  // Ngoại hình chủ tiệm: bản thật lấy từ save
  const PRESETS = (root.NETCO_HD && root.NETCO_HD.PRESETS) || [];
  const presetAv = (k) => (PRESETS.length ? JSON.parse(JSON.stringify(PRESETS[((k % PRESETS.length) + PRESETS.length) % PRESETS.length].look)) : null);
  /* chuẩn hoá hồ sơ (cũ/thiếu trường) — dùng chung */
  function normalize(P) {
    if (!P || P.v !== 1) P = blank();
    P.demoAll = false;
    ['xu', 'chestWins'].forEach((k) => { if (P[k] == null) P[k] = 0; });
    if (!P.chests) P.chests = []; if (!P.pass) P.pass = { xp: 0, claimed: [] }; if (!P.weekDone) P.weekDone = {};
    ['seasonDone', 'expire'].forEach((k) => { if (!P[k]) P[k] = {}; });
    ['ledger', 'abandons'].forEach((k) => { if (!P[k]) P[k] = []; });
    if (P.searchLock && root.CaroRewards && !root.CaroRewards.RW.ABANDON.lockOn) P.searchLock = 0;   // đang tạm gỡ khoá bỏ trận: bỏ khoá cũ (client cũ đọc thẳng searchLock)
    if (!P.owned) P.owned = {};
    if (!P.lastRankedAt) P.lastRankedAt = Date.now();
    if (!P.schoolV) { P.schoolV = 1; if (P.eq && P.eq.room === 'r_quan_net') P.eq.room = 'r_lop_hoc'; }   // chuyển hồ sơ cũ sang phông Lớp Học 1 lần
    if (P.pass && !P.pass.key && root.CaroRewards) P.pass.key = root.CaroRewards.passOf().key;   // hồ sơ cũ: giữ XP đang có
    Object.keys(P.owned).forEach(registerExclusive);
    if (P.eq && P.eq.frame && !FRAMES.some((f) => f.id === P.eq.frame) && !P.owned[P.eq.frame]) P.eq.frame = 'f_none';
    return P;
  }
  function create(P0, io) {
  io = io || {};
  let P = normalize(P0);
  if (!P.av && HAS_LS) P.av = presetAv(Math.floor(Math.random() * 1000));
  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  /* Thẻ Mùa theo chu kỳ 4 tuần riêng (passOf), không reset khi chốt mùa ELO */
  function pass() { const k = root.CaroRewards.passOf().key; if (!P.pass || P.pass.key !== k) P.pass = { key: k, xp: 0, claimed: [] }; return P.pass; }
  pass();
  function daily() { const d = today(); if (!P.daily || P.daily.d !== d) P.daily = { d, games: 0, wins: 0, blocks: 0, xu: 0, coupon: 0, firstWin: false, claimed: {} }; return P.daily; }
  function cup() { const RWD = root.CaroRewards, w = RWD.weekOf().key; if (!P.cup || P.cup.week !== w) P.cup = { week: w, n: RWD.weekOf().n, pts: 0, games: 0, wins: 0 }; return P.cup; }
  /* Mùa ELO hiện tại: bậc cao nhất trong mùa + số trận (để chốt thưởng cuối mùa) */
  function season() {
    const S = root.CaroRewards.seasonOf();
    if (!P.season || P.season.key !== S.key) {
      const prev = P.season;
      P.season = { key: S.key, n: S.n, peak: P.elo, games: 0, wins: 0 };
      // sang mùa mới mà chưa chốt mùa trước (máy chủ chốt; demo: chốt bù khi mở lại) → giữ lại để chốt
      if (prev && !P.seasonDone[prev.key]) P.pendingSeason = prev;
    }
    return P.season;
  }
  /* Nhiệm vụ tuần (theo tuần Cúp) */
  function weekQ() { const w = root.CaroRewards.weekOf().key; if (!P.weekQ || P.weekQ.week !== w) P.weekQ = { week: w, games: 0, wins: 0, claimed: {} }; return P.weekQ; }
  /* Sổ thưởng: mọi khoản Xu/Coupon/đồ vào–ra, để người chơi tự đối soát (máy chủ thật ghi ledger riêng) */
  function log(src, items, extra) {
    const e = { at: Date.now(), src, xu: 0, coupon: 0, elo: 0, things: [] };
    (items || []).forEach((it) => {
      if (it.type === 'xu') e.xu += it.n; else if (it.type === 'coupon') e.coupon += it.n;
      else if (it.type === 'chest') e.things.push(root.CaroRewards.CHESTS[it.tier].name);
      else if (it.name) e.things.push(it.name);
    });
    Object.assign(e, extra || {});
    if (!e.xu && !e.coupon && !e.elo && !e.things.length) return;
    P.ledger.unshift(e); if (P.ledger.length > 80) P.ledger.length = 80;
  }
  /* ELO bậc cao nghỉ lâu bị trừ dần (−15/ngày sau 7 ngày, không dưới 1800) — chạy lúc mở game và trước khi tìm trận */
  function decay(now) {
    const DC = root.CaroRewards.RW.DECAY; now = now || Date.now();
    const over = Math.floor((now - P.lastRankedAt) / 864e5) - DC.idleDays;
    if (over <= 0 || P.elo < DC.minElo) return 0;
    const days = over - (P.decayDays || 0); if (days <= 0) return 0;
    const before = P.elo; P.elo = Math.max(DC.floor, P.elo - days * DC.perDay); P.decayDays = over;
    const d = P.elo - before; if (d) log('Nghỉ đấu quá ' + DC.idleDays + ' ngày', [], { elo: d });
    return d;
  }
  /* khoá tìm trận do bỏ trận: trả số ms còn lại */
  function lockLeft() { return root.CaroRewards.RW.ABANDON.lockOn ? Math.max(0, (P.searchLock || 0) - Date.now()) : 0; }
  /* giữ khung Cúp Tuần 7 ngày cho top 4–10: hết hạn thì thu lại, gỡ nếu đang đeo */
  function sweepExpire(now) {
    now = now || Date.now();
    Object.entries(P.expire).forEach(([id, t]) => { if (now > t) { delete P.owned[id]; delete P.expire[id]; Object.keys(P.eq).forEach((c) => { if (P.eq[c] === id) P.eq[c] = c === 'frame' ? 'f_none' : P.eq[c]; }); } });
  }
  const save = () => { if (io.save) try { io.save(P); } catch (e) { /* riêng tư / lỗi ghi */ } };
  season(); weekQ(); decay(); sweepExpire();
  save();

  function owns(cat, item) {
    if (P.demoAll) return true;
    if (P.owned[item.id]) return !(P.expire[item.id] && Date.now() > P.expire[item.id]);
    if (!item.need && !item.price) return true; // món mặc định
    return !!(item.need && meets(item.need));
  }
  function meets(need) {
    if (!need) return true;
    const [k, v] = need;
    if (k === 'never') return false;
    if (k === 'tier') return tierIdx(tierOf(P.peak).id) >= tierIdx(v);
    return (P[k] || 0) >= v;
  }
  function needText(item) {
    const parts = [];
    if (item.need) {
      const [k, v] = item.need;
      if (k === 'never') parts.push(v);
      else if (k === 'tier') parts.push(`Đạt bậc ${TIERS[tierIdx(v)].name}`);
      else parts.push(`${Math.min(P[k] || 0, v)}/${v} ${STAT_NAME[k] || k}`);
    }
    if (item.price) parts.push(`${item.price.toLocaleString('vi-VN')}đ (Ví Caro)`);
    return parts.join(' hoặc ') || 'Mặc định';
  }
  function buy(cat, id, cur) {
    const it = CAT[cat].find((x) => x.id === id);
    if (!it || !it.price || owns(cat, it)) return { ok: false, why: 'Không mua được' };
    if (cur === 'xu') {
      if (P.xu < it.xuPrice) return { ok: false, why: `Thiếu ${(it.xuPrice - P.xu).toLocaleString('vi-VN')} Xu Caro` };
      P.xu -= it.xuPrice; P.owned[id] = true; log('Mua ' + it.name, [{ type: 'xu', n: -it.xuPrice }]); save(); return { ok: true };
    }
    if (P.coupons < it.price) return { ok: false, why: `Thiếu ${(it.price - P.coupons).toLocaleString('vi-VN')}đ trong Ví Caro` };
    P.coupons -= it.price; P.owned[id] = true; log('Mua ' + it.name, [{ type: 'coupon', n: -it.price }]); save();
    return { ok: true };
  }
  function equip(cat, id) {
    const it = CAT[cat].find((x) => x.id === id);
    if (!it || !owns(cat, it)) return false;
    P.eq[cat] = id; save(); return true;
  }

  function grant(items) {
    items.forEach((it) => {
      if (it.type === 'xu') P.xu += it.n;
      else if (it.type === 'coupon') P.coupons += it.n;
      else if (it.type === 'item') { P.owned[it.id] = true; registerExclusive(it.id); if (it.days) P.expire[it.id] = Math.max(P.expire[it.id] || 0, Date.now()) + it.days * 864e5; else delete P.expire[it.id]; }
    });
  }
  /* ------------------------------------------------------------ ELO */
  function kFactor(games, elo) {
    if (elo >= ELO.kHigh[0]) return ELO.kHigh[1];
    return ELO.kBy.find(([n]) => games < n)[1];
  }
  /* myElo, oppElo, score 1/0.5/0, mySide 1=X 2=O, games đã chơi trước trận */
  function eloDelta(myElo, oppElo, score, mySide, games) {
    let E = 1 / (1 + Math.pow(10, (oppElo - myElo) / 400));
    if (mySide === 2) E -= ELO.oBonus; else E += ELO.oBonus; // X đi trước được kỳ vọng cao hơn
    E = Math.min(0.99, Math.max(0.01, E));
    let d = Math.round(kFactor(games, myElo) * (score - E));
    d = Math.max(-ELO.maxDelta, Math.min(ELO.maxDelta, d));
    if (myElo - oppElo > 400 && d > 4) d = 4;
    return d;
  }

  /* ------------------------------------------------------------ thống kê từ nước đi */
  function analyse(moves, side) {
    const b = C.newBoard(15);
    let blocks = 0, oppHad4 = false;
    for (const [x, y, p] of moves) {
      if (p === side) {
        const opp = 3 - side;
        b.cells[y * 15 + x] = opp;
        if ([[1, 0], [0, 1], [1, 1], [1, -1]].some(([dx, dy]) => runLen(b, x, y, dx, dy, opp) >= 4)) blocks++;
        b.cells[y * 15 + x] = 0;
      }
      C.play(b, x, y, p);
      if (p !== side && [[1, 0], [0, 1], [1, 1], [1, -1]].some(([dx, dy]) => runLen(b, x, y, dx, dy, p) >= 4)) oppHad4 = true;
    }
    return { blocks, oppHad4, mine: moves.filter((m) => m[2] === side).length, total: moves.length };
  }
  function runLen(b, x, y, dx, dy, p) {
    let n = 1;
    for (let i = 1; C.at(b, x + dx * i, y + dy * i) === p; i++) n++;
    for (let i = 1; C.at(b, x - dx * i, y - dy * i) === p; i++) n++;
    return n;
  }

  /* Ghi kết quả 1 trận. evt = sự kiện 'end' của trọng tài. Trả về báo cáo để vẽ màn kết quả. */
  function record(evt, myId, opts) {
    const me = evt.seats.find((s) => s && s.id === myId), op = evt.seats.find((s) => s && s.id !== myId);
    if (!me || !op) return null;
    const ranked = evt.mode === 'ranked' && (!op.bot || op.ai);
    const abandon = !!(opts && opts.abandon) && ranked;
    // đánh lặp cùng 1 đối thủ người thật trong 24 h: ELO + thưởng giảm dần (100/100/100/70/50/30/10%), không chặn hẳn (chủ game 14/11)
    P.pairs = P.pairs || {};
    const day = 864e5, nowT = Date.now();
    const pairList = (P.pairs[op.id] || []).filter((t) => nowT - t < day);
    const repeat = ranked && !op.ai ? root.CaroRewards.repeatMult(pairList.length) : 1;
    const res = !evt.winner ? 'D' : evt.winner === myId ? 'W' : 'L';
    const score = res === 'W' ? 1 : res === 'D' ? 0.5 : 0;
    const st = analyse(evt.moves || [], me.side);
    const before = { elo: P.elo, tier: tierOf(P.elo), coupons: P.coupons };
    let delta = 0, coupons = 0, note = '', rw = null;
    if (abandon) { delta = eloDelta(P.elo, op.elo || 1000, 0, me.side, P.games) - root.CaroRewards.RW.ABANDON.extraElo; note = `Bỏ trận xếp hạng: xử thua, trừ thêm ${root.CaroRewards.RW.ABANDON.extraElo} ELO, không nhận thưởng`; }
    else if (!ranked) note = op.bot ? 'Trận với bot: không tính ELO, không thưởng' : 'Trận thường: không tính ELO';
    else if (res === 'D' && st.total < 20) note = 'Hoà dưới 20 nước: không tính ELO';
    else {
      delta = eloDelta(P.elo, op.elo || 1000, score, me.side, P.games);
      if (repeat < 1) { delta = Math.round(delta * repeat); note = `Gặp lại đối thủ lần ${pairList.length + 1} trong 24 giờ: ELO và thưởng còn ${Math.round(repeat * 100)}%`; }
      if (res === 'W' && st.total < 10) { delta = Math.round(delta / 2); note = 'Thắng dưới 10 nước: nửa điểm'; }
    }
    if (ranked) {
      P.elo = Math.max(0, P.elo + delta); P.peak = Math.max(P.peak, P.elo); P.games++;
      if (res === 'W') { P.wins++; P.streak++; P.bestStreak = Math.max(P.bestStreak, P.streak); } else { P.streak = 0; }
      if (res === 'L') P.losses++; if (res === 'D') { P.draws++; if (st.total >= 40) P.longDraws++; }
      P.blocks += st.blocks;
      if (res === 'W') {
        if (st.total <= 25) P.fastWins++; if (st.total >= 80) P.longWins++; if (me.side === 2) P.winsAsO++;
        if (st.oppHad4) P.comebacks++; if ((op.elo || 1000) - before.elo >= 200) P.upsets++;
        const h = new Date().getHours(); if (h < 5) P.nightWins++;
      }
      P.noTimeoutStreak = /hết giờ/.test(evt.reason || '') && res === 'L' ? 0 : P.noTimeoutStreak + 1;
      const SE = season(); SE.games++; if (res === 'W') SE.wins++; SE.peak = Math.max(SE.peak, P.elo);
      P.lastRankedAt = nowT; P.decayDays = 0;
      if (abandon) {
        const AB = root.CaroRewards.RW.ABANDON; P.abandons = P.abandons.filter((t) => nowT - t < 864e5).concat(nowT);
        const mins = AB.lockOn ? AB.locks[Math.min(P.abandons.length - 1, AB.locks.length - 1)] : 0; if (mins) P.searchLock = nowT + mins * 6e4;
        P.recent = ['L'].concat(P.recent).slice(0, 10); P.hist = [{ res: 'L', delta, opp: op.id, at: nowT, abandon: true }].concat(P.hist).slice(0, 30);
        log('Bỏ trận xếp hạng', [], { elo: delta });
        save();
        return { res: 'L', ranked, delta, coupons: 0, note, before, after: { elo: P.elo, tier: tierOf(P.elo) }, newly: [], stats: st, streak: 0, rw: null, abandon: true, lockMin: mins };
      }
      // Thưởng trận: Coupon (300/thắng, trần 10k/ngày), Xu Caro, Cúp Tuần, Thẻ Mùa, Rương Thắng — số liệu ở rewards.js
      const D = daily(), CU = cup();
      const firstWin = res === 'W' && !D.firstWin;
      rw = root.CaroRewards.match({ res, ranked, ai: !!op.ai, repeat, moves: st.total, myElo: before.elo, oppElo: op.elo || 1000, streak: P.streak, firstWin, xuToday: D.xu, couponToday: D.coupon });
      coupons = rw.coupon; P.coupons += coupons; D.coupon += coupons; P.today = { d: D.d, n: D.coupon };
      P.xu += rw.xu; D.xu += rw.xu;
      CU.pts += rw.cup; CU.games++; if (res === 'W') { CU.wins++; D.firstWin = true; }
      D.games++; if (res === 'W') D.wins++; D.blocks += st.blocks;
      rw.passBefore = pass().xp; pass().xp += rw.xp;
      if (res === 'W' && st.total >= 10) {
        P.chestWins++;
        if (P.chestWins >= root.CaroRewards.RW.CHEST.winsNeeded) { P.chestWins = 0; if (P.chests.length < root.CaroRewards.RW.CHEST.maxHeld) { const t = root.CaroRewards.chestTierFor(P.elo); P.chests.push({ tier: t, at: Date.now() }); rw.chest = t; } else rw.chestFull = true; }
      }
      rw.chestWins = P.chestWins;
      if (st.total >= 10) { const WQ = weekQ(); WQ.games++; if (res === 'W') WQ.wins++; }
      log((res === 'W' ? 'Thắng' : res === 'D' ? 'Hoà' : 'Thua') + ' xếp hạng' + (op.ai ? ' (AI)' : ''), [{ type: 'xu', n: rw.xu }, { type: 'coupon', n: rw.coupon }].concat(rw.chest ? [{ type: 'chest', tier: rw.chest }] : []), { elo: delta });
      if (op.ai) note = note || 'Đối thủ AI luyện tập (bậc thấp): tính ELO, không thưởng Tiền tiệm';
      if (!op.ai) P.pairs[op.id] = pairList.concat(nowT).slice(-10);
      P.recent = [res].concat(P.recent).slice(0, 10);
      P.hist = [{ res, delta, opp: op.id, at: Date.now() }].concat(P.hist).slice(0, 30);
    }
    const newly = [];
    for (const cat of ['frame', 'title', 'board', 'room']) CAT[cat].forEach((it) => { if (it.need && !P.owned[it.id] && meets(it.need) && !(opts && opts.had && opts.had[it.id])) { P.owned[it.id] = true; newly.push({ cat, it }); } });
    save();
    return { res, ranked, delta, coupons, note, before, after: { elo: P.elo, tier: tierOf(P.elo) }, newly, stats: st, streak: P.streak, rw };
  }

  function getBridge() {
    try {
      if (root.parent && root.parent !== root && root.parent.__TTC_ARCADE_BRIDGE) return root.parent.__TTC_ARCADE_BRIDGE;
    } catch (e) { /* */ }
    return root.__TTC_ARCADE_BRIDGE || null;
  }

  /* ------------------------------------------------------------ bảng xếp hạng: chỉ hiển thị người chơi thật (0 người chơi ảo) */
  function board() {
    const rows = [];
    const seen = new Set();
    const br = getBridge();
    const myUid = (br && typeof br.getIdentity === 'function' && br.getIdentity().uid) || ('local_' + SLOT);
    for (let i = 0; HAS_LS && i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('caro.profile.')) continue;
      try {
        const p = JSON.parse(localStorage.getItem(k));
        if (p && p.v === 1) {
          const isMe = k === KEY;
          const uid = isMe ? myUid : ('local_' + k);
          seen.add(uid);
          rows.push({ uid, name: p.name, elo: p.elo, look: p.look, av: p.av, frame: p.eq && p.eq.frame, title: p.eq && p.eq.title, games: p.games || 0, me: isMe, real: true });
        }
      } catch (e) { /* bỏ */ }
    }
    if (br && typeof br.getLeaderboardEntries === 'function') {
      const remote = br.getLeaderboardEntries('caro') || [];
      remote.forEach((r) => {
        if (!r || !r.uid || seen.has(r.uid)) return;
        if (r.uid === myUid) return;
        seen.add(r.uid);
        rows.push({
          uid: r.uid,
          name: r.name || 'Chủ tiệm',
          elo: Number(r.elo) || ELO.start,
          look: Number(r.look) || 1,
          av: r.av || null,
          frame: r.frame || 'f_none',
          title: r.title || null,
          games: Number(r.games) || 0,
          me: false,
          real: true,
        });
      });
    }
    rows.sort((a, b) => b.elo - a.elo || (b.games || 0) - (a.games || 0));
    rows.forEach((r, i) => { r.pos = i + 1; });
    return rows;
  }

  const CARO_CLAIM_DISABLED = true;
  const RWD0 = () => root.CaroRewards;
  return { load(p) { P = normalize(p); return P; }, ELO, TIERS, tierOf, tierIdx, FRAMES, TITLES, BOARDS, ROOMS, CAT, get P() { return P; }, save, owns, meets, needText, buy, equip, eloDelta, analyse, record, board, SLOT,
    daily, cup,
    claimCoupons() {
      if (CARO_CLAIM_DISABLED) return { ok: false, amount: 0, why: 'Tính năng rút tiền Caro về tiệm đang tạm khóa' };
      const amount = Math.floor(Number(P.coupons) || 0);
      if (amount <= 0) return { ok: false, amount: 0, why: 'Ví Caro đang trống' };
      const br = getBridge();
      if (br && typeof br.claimCoupons === 'function') {
        const res = br.claimCoupons('caro', amount);
        if (!res || !res.ok) return { ok: false, amount: 0, why: (res && res.why) || 'Chưa chuyển được về tiệm' };
      }
      P.coupons = 0;
      log('Nhận thưởng về két tiền tiệm', [{ type: 'coupon', n: -amount }]);
      save();
      return { ok: true, amount };
    },
    /* nhận nhiệm vụ ngày */
    claimQuest(id) { const q = root.CaroRewards.DAILY.find((x) => x.id === id), D = daily(); if (!q || D.claimed[id] || (D[q.key] || 0) < q.n) return null; D.claimed[id] = 1; P.xu += q.xu; pass().xp += q.xp; log('Nhiệm vụ ngày: ' + q.name, [{ type: 'xu', n: q.xu }]); save(); return q; },
    weekQ,
    /* nhận nhiệm vụ tuần: Xu + XP Thẻ Mùa + rương (kệ đầy → đổi Xu) */
    claimWeekly(id) {
      const RWD = root.CaroRewards, q = RWD.WEEKLY.find((x) => x.id === id), W = weekQ();
      if (!q || W.claimed[id] || (W[q.key] || 0) < q.n) return null;
      W.claimed[id] = 1; pass().xp += q.xp;
      const items = [{ type: 'xu', n: q.xu }];
      if (P.chests.length < RWD.RW.CHEST.maxHeld) { P.chests.push({ tier: q.chest, at: Date.now() }); items.push({ type: 'chest', tier: q.chest }); } else items.push({ type: 'xu', n: RWD.CHEST_SHOP.find((c) => c.tier === q.chest).xu });
      grant(items.filter((x) => x.type !== 'chest')); log('Nhiệm vụ tuần: ' + q.name, items); save(); return { q, items };
    },
    /* cửa hàng rương bằng Xu — giới hạn mỗi ngày, cần chỗ trống trên kệ */
    buyChest(tier) {
      const RWD = root.CaroRewards, c = RWD.CHEST_SHOP.find((x) => x.tier === tier), D = daily();
      if (!c) return { ok: false, why: 'Không có rương này' };
      D.chestBuy = D.chestBuy || {};
      if ((D.chestBuy[tier] || 0) >= c.perDay) return { ok: false, why: `Hôm nay đã mua đủ ${c.perDay} ${RWD.CHESTS[tier].name}` };
      if (P.chests.length >= RWD.RW.CHEST.maxHeld) return { ok: false, why: 'Kệ rương đầy — mở bớt trước' };
      if (P.xu < c.xu) return { ok: false, why: `Thiếu ${(c.xu - P.xu).toLocaleString('vi-VN')} Xu Caro` };
      P.xu -= c.xu; D.chestBuy[tier] = (D.chestBuy[tier] || 0) + 1; P.chests.push({ tier, at: Date.now() });
      log('Mua ' + RWD.CHESTS[tier].name, [{ type: 'xu', n: -c.xu }]); save(); return { ok: true };
    },
    /* mở rương thứ i → danh sách vật phẩm đã nhận */
    openChest(i) {
      const c = P.chests[i]; if (!c) return null;
      const pool = []; ['frame', 'board', 'room'].forEach((cat) => CAT[cat].forEach((it) => { if (it.price && !owns(cat, it)) pool.push({ cat, id: it.id, name: it.name }); }));
      const items = root.CaroRewards.rollChest(c.tier, pool);
      grant(items); P.chests.splice(i, 1); log('Mở ' + root.CaroRewards.CHESTS[c.tier].name, items); save(); return { tier: c.tier, items };
    },
    /* nhận mốc Thẻ Mùa */
    claimPass(lv) {
      const RWD = root.CaroRewards, L = RWD.passLevel(pass().xp).lv, r = RWD.PASS_REWARDS[lv - 1];
      if (!r || lv > L || pass().claimed.includes(lv)) return null;
      pass().claimed.push(lv);
      const items = r.type === 'chest' ? (P.chests.length < RWD.RW.CHEST.maxHeld ? (P.chests.push({ tier: r.tier, at: Date.now() }), [{ type: 'chest', tier: r.tier }]) : [{ type: 'xu', n: 150 }]) : [r];
      if (r.type !== 'chest') grant(items);
      log('Thẻ Mùa cấp ' + lv, items); save(); return items;
    },
    /* bảng Cúp Tuần: chỉ hiển thị người chơi thật (0 người chơi ảo) */
    cupBoard() {
      const RWD = root.CaroRewards, wk = RWD.weekOf(), rows = [];
      const seen = new Set();
      const br = getBridge();
      const myUid = (br && typeof br.getIdentity === 'function' && br.getIdentity().uid) || ('local_' + SLOT);
      for (let i = 0; HAS_LS && i < localStorage.length; i++) {
        const k = localStorage.key(i); if (!k || !k.startsWith('caro.profile.')) continue;
        try {
          const p = JSON.parse(localStorage.getItem(k));
          if (p && p.v === 1) {
            const isMe = k === KEY;
            const uid = isMe ? myUid : ('local_' + k);
            seen.add(uid);
            const c = p.cup && p.cup.week === wk.key ? p.cup : { pts: 0, games: 0 };
            rows.push({ uid, name: p.name, pts: c.pts, games: c.games, elo: p.elo, look: p.look, av: p.av, frame: p.eq && p.eq.frame, title: p.eq && p.eq.title, me: isMe, real: true });
          }
        } catch (e) { /* bỏ */ }
      }
      if (br && typeof br.getLeaderboardEntries === 'function') {
        const remote = br.getLeaderboardEntries('caro') || [];
        remote.forEach((r) => {
          if (!r || !r.uid || seen.has(r.uid) || r.uid === myUid) return;
          seen.add(r.uid);
          const sameWk = r.cupWeek === wk.key;
          rows.push({
            uid: r.uid,
            name: r.name || 'Chủ tiệm',
            pts: sameWk ? (Number(r.cupPts) || 0) : 0,
            games: sameWk ? (Number(r.cupGames) || 0) : 0,
            elo: Number(r.elo) || ELO.start,
            look: Number(r.look) || 1,
            av: r.av || null,
            frame: r.frame || 'f_none',
            title: r.title || null,
            me: false,
            real: true,
          });
        });
      }
      rows.sort((a, b) => b.pts - a.pts || b.elo - a.elo); rows.forEach((r, i) => { r.pos = i + 1; });
      return rows;
    },
    /* chốt tuần (máy chủ làm lúc CN 21:00; demo bấm tay): trả phần thưởng theo hạng của hồ sơ này */
    /* old: Cúp tuần cũ (máy chủ chốt bù khi người chơi quay lại tuần sau); máy chủ cấp hạng qua io.cupPos(c) */
    closeWeek(demo, old) {
      const RWD = root.CaroRewards, c = old || cup(), srv = !!io.cupPos, rows = srv ? [] : this.cupBoard(), mine = srv ? null : rows.find((r) => r.me);
      if (P.weekDone[c.week] && !demo) return { already: true };
      // hạng chỉ tính trong số người đủ ≥ WEEK_MIN_GAMES trận (người chưa đủ không chiếm chỗ thưởng)
      const elig = rows.filter((r) => r.games >= RWD.RW.WEEK_MIN_GAMES), pos = c.games >= RWD.RW.WEEK_MIN_GAMES ? (srv ? io.cupPos(c) : elig.findIndex((r) => r.me) + 1) : 0;
      const pay = pos ? RWD.payoutFor(pos, c.games) : null, items = [];
      if (pay && pay.coupon) {
        items.push({ type: 'coupon', n: RWD.cp(pay.coupon) });
        grant(items);
        log('Chốt Cúp Tuần ' + c.n + ' · hạng ' + pos, items);
      }
      P.weekDone[c.week] = { pos, pts: c.pts }; save();
      return { pos, rawPos: mine ? mine.pos : pos, pts: c.pts, games: c.games, needGames: RWD.RW.WEEK_MIN_GAMES, week: c.n, pay, items };
    },
    season, decay, lockLeft, ledger: () => P.ledger,
    /* hạng ELO trong mùa (bảng ELO) */
    seasonPos() { const rows = this.board(); const m = rows.find((r) => r.me); return m ? m.pos : 0; },
    /* chốt mùa: thưởng tiền thưởng tiệm theo bậc CAO NHẤT trong mùa, rồi reset nhẹ ELO */
    closeSeason(demo) {
      const RWD = root.CaroRewards, SE = P.pendingSeason || season();
      if (P.seasonDone[SE.key] && !demo) return { already: true, key: SE.key };
      const peakTier = tierOf(Math.max(SE.peak, P.elo)), pos = io.seasonPos ? io.seasonPos(SE) : this.seasonPos();
      const pay = RWD.seasonPayoutFor(peakTier.id, SE.games, pos, tierIdx), items = [];
      if (pay && pay.coupon) {
        items.push({ type: 'coupon', n: RWD.cp(pay.coupon) });
        grant(items);
      }
      const eloBefore = P.elo; P.elo = RWD.softReset(P.elo);
      const passLv = RWD.passLevel(pass().xp).lv;   // Thẻ Mùa không reset theo mùa ELO nữa
      P.seasonDone[SE.key] = { peak: peakTier.id, games: SE.games, pos, at: Date.now() };
      log('Chốt ' + (SE.key === 'S' + SE.n ? 'Mùa ' + SE.n : SE.key) + ' · bậc ' + peakTier.name, items, { elo: P.elo - eloBefore });
      delete P.pendingSeason;
      if (demo) P.season = { key: SE.key, n: SE.n, peak: P.elo, games: 0, wins: 0 }; // demo: bắt đầu lại "mùa" ngay
      save();
      return { key: SE.key, n: SE.n, peakTier, games: SE.games, needGames: RWD.RW.SEASON_MIN_GAMES, pos, pay, items, eloBefore, eloAfter: P.elo, passLv };
    },
    /* điểm Sưu Tầm từ skin bàn cờ đang sở hữu */
    boardScore() { return root.CaroRewards.boardScore(BOARDS.filter((b) => owns('board', b)).map((b) => b.id)); },
    demoCup(n) { const c = cup(); c.pts += n; c.games = Math.max(c.games, RWD0().RW.WEEK_MIN_GAMES); save(); },
    demoSeason(n) { const S = season(); S.games = Math.max(S.games, n || 20); save(); },
    demoIdle(days) { P.lastRankedAt = Date.now() - days * 864e5; P.decayDays = 0; const d = decay(); save(); return d; },
    pairs24() { const out = {}, t = Date.now(); Object.entries(P.pairs || {}).forEach(([k, v]) => { const n = v.filter((x) => t - x < 864e5).length; if (n) out[k] = n; }); return out; },
    setElo(e) { P.elo = Math.max(0, e | 0); P.peak = Math.max(P.peak, P.elo); save(); },
    PRESETS, presetAv, setAv(av) { P.av = av; save(); },
    setName(n) { P.name = String(n).trim().slice(0, 24) || P.name; save(); },
    /* danh tính từ game quán net (tên + nhân vật HD chủ quán) — có rồi thì không cho chọn lại trong Caro */
    setIdentity(name, av) { let ch = false; const nm = String(name || '').trim().slice(0, 24); if (nm && nm !== P.name) { P.name = nm; ch = true; } if (av && typeof av === 'object' && JSON.stringify(av) !== JSON.stringify(P.av)) { P.av = JSON.parse(JSON.stringify(av)); ch = true; } if (!P.linked) { P.linked = true; ch = true; } if (ch) save(); return ch; },
    demoAll(on) { P.demoAll = !!on; save(); }, demoCoupons(n) { P.coupons += n; save(); },
    reset() { P = normalize(blank()); if (HAS_LS) P.av = presetAv(Math.floor(Math.random() * 1000)); save(); } };
  }

  root.CaroMetaCore = { create, blank, normalize, ELO, TIERS, tierOf, tierIdx, FRAMES, TITLES, BOARDS, ROOMS, CAT, STAT_NAME };
  if (HAS_LS) {
    let P0 = null;
    try { P0 = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { P0 = null; }
    root.CaroMeta = create(P0, {
      save: (p) => {
        localStorage.setItem(KEY, JSON.stringify(p));
        try {
          const br = (root.parent && root.parent !== root && root.parent.__TTC_ARCADE_BRIDGE) || root.__TTC_ARCADE_BRIDGE;
          if (br && typeof br.publishLeaderboardEntry === 'function' && SLOT === '1') {
            const wk = root.CaroRewards ? root.CaroRewards.weekOf().key : '';
            const c = p.cup && p.cup.week === wk ? p.cup : { pts: 0, games: 0 };
            br.publishLeaderboardEntry('caro', {
              name: p.name,
              elo: p.elo,
              games: p.games || 0,
              look: p.look,
              av: p.av || null,
              frame: p.eq && p.eq.frame,
              title: p.eq && p.eq.title,
              cupWeek: wk,
              cupPts: c.pts || 0,
              cupGames: c.games || 0,
            });
          }
        } catch (e) { /* */ }
      },
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
