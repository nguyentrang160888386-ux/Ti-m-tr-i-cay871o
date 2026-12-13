/* Cờ Caro – hệ thống phần thưởng (thuần logic + bảng số; máy chủ sau này dùng nguyên file này để tính, client chỉ hiển thị).
   Tầng thưởng:
   1. Mỗi trận  → Xu Caro (tiền riêng của Caro, chỉ mua đồ Caro → hào phóng được mà không lạm phát Coupon), điểm Cúp Tuần, XP Thẻ Mùa.
   2. Hằng ngày → trận thắng đầu ×2 Xu, 3 nhiệm vụ ngày, trần 300 Xu/ngày từ trận.
   3. Rương Thắng → mỗi 3 trận thắng xếp hạng được 1 rương (Gỗ/Bạc/Vàng/Kim Cương theo bậc), giữ tối đa 4.
   4. Thẻ Mùa (miễn phí, 30 cấp) → Xu, rương, Coupon nhỏ, đồ chỉ có ở Thẻ Mùa.
   5. Cúp Tuần (chốt Chủ nhật 21:00) → Top 3 nhận BỘ SKIN ĐỘC QUYỀN của tuần (khắc số tuần + hạng, không bao giờ bán); hạng 4–100 + người tham gia đủ trận có quà.
   6. Mùa ELO 4 tuần → thưởng theo bậc (docs/META_DESIGN.md §2.1). */
(function (root) {
  'use strict';
  const RW = {
    // Coupon theo yêu cầu chủ game 14/11: thắng 300, tối đa 10.000/ngày (AI = 0 để chặn cày AI ở bậc thấp)
    COUPON: { win: 300, draw: 100, loss: 0, dailyCap: 10000, minMoves: 10, ai: 0 },
    XU: { win: 20, draw: 10, loss: 6, firstWinMult: 2, streakStep: 5, streakMax: 25, upsetPer100: 5, upsetMax: 20, aiMult: 0.5, dailyCap: 300, minMoves: 10 },
    CUP: { win: 10, draw: 4, loss: 1, firstWin: 5, streakStep: 2, streakMax: 10, upsetPer40: 1, upsetMax: 10, aiMult: 0.5, minMoves: 10 },
    PASS: { levels: 30, xpPer: 400, win: 100, draw: 60, loss: 40, aiMult: 0.75 },
    CHEST: { winsNeeded: 3, maxHeld: 4 },
    WEEK_MIN_GAMES: 10,          // mọi mức thưởng tuần cần đủ số trận (chống vào đánh vài trận may rồi nghỉ)
    SEASON_MIN_GAMES: 20,        // thưởng cuối mùa cần đủ số trận xếp hạng trong mùa
    COUPON_SCALE: 1,             // núm admin: nhân mọi Coupon phát ra từ Caro (trận + tuần + mùa + Thẻ Mùa + rương)
    DUP_XU: 0.5,                 // đồ trùng khi mở rương → đổi Xu = 50% giá Xu
    DECAY: { minElo: 1800, idleDays: 7, perDay: 15, floor: 1800 },   // bậc cao nghỉ chơi bị trừ dần, không tụt dưới mốc
    ABANDON: { extraElo: 10, locks: [0, 5, 30, 1440], lockOn: false },   // bỏ trận xếp hạng: −10 ELO thêm; lần thứ 2/3/4+ trong 24h khoá tìm trận (phút)
    // 15/11 chủ game TẠM GỠ khoá tìm trận (người chơi kẹt mạng/đơ bị khoá oan): lockOn false → không khoá mới, khoá cũ bỏ ngay khi tải hồ sơ.
    // Rớt mạng quá hạn giữ chỗ cũng không còn tính là bỏ trận (caro-hall.mjs). Bật lại: lockOn true.
    // đánh lặp cùng 1 đối thủ người thật trong 24 h: giảm dần, KHÔNG chặn hẳn (chủ game 14/11). Chỉ số = số trận đã gặp trước đó.
    REPEAT: [1, 1, 1, 0.7, 0.5, 0.3, 0.1],
    SOFT_RESET: { pivot: 1000, factor: 0.8, cap: Infinity },   // 14/11 mùa 1 tuần: reset nhẹ, giữ 80% phần trên 1000, không trần
  };
  const cp = (n) => Math.round(n * RW.COUPON_SCALE);
  const repeatMult = (prior) => RW.REPEAT[Math.min(Math.max(0, prior | 0), RW.REPEAT.length - 1)];

  /* ------------------------------------------------------------ tuần (giờ Việt Nam, chốt Chủ nhật 21:00) */
  const VN = 7 * 3600e3;
  function weekOf(t) {
    // dời giờ VN thêm 3h → mốc chốt Chủ nhật 21:00 rơi đúng 00:00 thứ Hai; tuần = tuần ISO của mốc đã dời
    const SH = VN + 3 * 3600e3, v = new Date((t == null ? Date.now() : t) + SH);
    const day = (v.getUTCDay() + 6) % 7;
    const mon = Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate() - day);
    const start = mon - SH, end = start + 7 * 864e5;
    const th = new Date(mon + 3 * 864e5), y = th.getUTCFullYear(), jan1 = Date.UTC(y, 0, 1);
    const n = Math.floor((th - jan1) / 864e5 / 7) + 1;
    return { key: `${y}-W${String(n).padStart(2, '0')}`, n, y, start, end };
  }

  /* ------------------------------------------------------------ chủ đề skin độc quyền mỗi tuần (xoay vòng 8 chủ đề) */
  const THEMES = [
    { id: 'hoa_long', name: 'Hoả Long', a: '#ff5a2e', b: '#ffd34d', dark: '#2a0806', mid: '#7a1a0c', glow: '#ff9a3c' },
    { id: 'bang_tinh', name: 'Băng Tinh', a: '#7fd8ff', b: '#e8fbff', dark: '#06182a', mid: '#123a5e', glow: '#9be7ff' },
    { id: 'sen_hong', name: 'Sen Hồng', a: '#ff7fb0', b: '#fff0f6', dark: '#2a0816', mid: '#7a1e46', glow: '#ffb0d0' },
    { id: 'truc_xanh', name: 'Trúc Xanh', a: '#5ce08a', b: '#e0ffe8', dark: '#06200e', mid: '#14582c', glow: '#8affb0' },
    { id: 'da_quang', name: 'Dạ Quang', a: '#5cff7a', b: '#c8ffd2', dark: '#04100a', mid: '#0e3a22', glow: '#5cff7a' },
    { id: 'hoang_kim', name: 'Hoàng Kim', a: '#ffcf33', b: '#fff6c0', dark: '#1a1204', mid: '#5a3e0a', glow: '#ffe066' },
    { id: 'lam_ngoc', name: 'Lam Ngọc', a: '#3a8aff', b: '#d8e8ff', dark: '#060c2a', mid: '#14286e', glow: '#6ab6ff' },
    { id: 'tu_vi', name: 'Tử Vi', a: '#b46cff', b: '#f0e0ff', dark: '#14062a', mid: '#3e1a6e', glow: '#d0a0ff' },
  ];
  const themeOf = (weekN) => THEMES[((weekN % THEMES.length) + THEMES.length) % THEMES.length];
  const PLACE = { 1: { name: 'Vô Địch', metal: 'gold' }, 2: { name: 'Á Quân', metal: 'silver' }, 3: { name: 'Hạng Ba', metal: 'bronze' } };
  /* id đồ độc quyền: bàn b_w<tuần>_<hạng>, danh hiệu t_w<tuần>_<hạng>, khung (chỉ hạng 1) f_tuan@<tuần> */
  function exclusive(weekN, place) {
    const th = themeOf(weekN), P = PLACE[place];
    const out = [
      { cat: 'board', id: `b_w${weekN}_${place}`, name: `Bàn ${th.name} · ${P.name} Tuần ${weekN}`, rarity: 'unique' },
      { cat: 'title', id: `t_w${weekN}_${place}`, name: `${P.name} Tuần ${weekN}`, rarity: place === 1 ? 'unique' : 'legendary' },
    ];
    if (place === 1) out.push({ cat: 'frame', id: `f_tuan@${weekN}`, name: `Cúp Vô Địch Tuần ${weekN}`, rarity: 'unique' });
    return out;
  }

  /* ------------------------------------------------------------ thưởng cuối tuần theo hạng Cúp Tuần (chỉ tiền thưởng tiệm) */
  const WEEK_PAYOUT = [
    { from: 1, to: 1, label: 'Vô Địch', coupon: 50000 },
    { from: 2, to: 2, label: 'Á Quân', coupon: 20000 },
    { from: 3, to: 3, label: 'Hạng Ba', coupon: 15000 },
    { from: 4, to: 10, label: 'Top 10', coupon: 6000 },
    { from: 11, to: 50, label: 'Top 50', coupon: 2000 },
    { from: 51, to: 100, label: 'Top 100', coupon: 1000 },
  ];
  /* mọi mức đều cần ≥ WEEK_MIN_GAMES trận trong tuần; hạng tính trong số người đủ điều kiện */
  const payoutFor = (pos, games) => (games >= RW.WEEK_MIN_GAMES ? WEEK_PAYOUT.find((r) => pos >= r.from && pos <= r.to) || null : null);

  /* ------------------------------------------------------------ Mùa ELO: 1 TUẦN (chủ game 14/11)
     Mùa 1: từ lúc deploy bản mới (S1_START — đặt lại = giờ deploy bản thật) tới 24:00 đêm Chủ nhật 22/11/2026 giờ VN.
     Từ mùa 2: mỗi mùa thứ Hai 00:00 → Chủ nhật 24:00 (giờ VN). Tính theo số tuần tuyệt đối nên không vỡ khi sang năm. */
  const WEEK_MS = 7 * 864e5, SEASON_WEEKS = 1;
  const S1_END = Date.UTC(2026, 10, 22, 17);          // 23/11/2026 00:00 giờ VN
  // Mùa 1 bắt đầu LÚC DEPLOY (chủ game 15/11): máy chủ gán globalThis.CARO_S1_START từ biến CARO_S1_START (lệnh deploy đặt = giờ deploy).
  // Bản thử tĩnh (caro-test) không có máy chủ → mặc định 14/11/2026 00:00 VN.
  const S1_DEFAULT = Date.UTC(2026, 10, 13, 17);
  const s1Start = () => (Number(root.CARO_S1_START) > 0 ? Number(root.CARO_S1_START) : S1_DEFAULT);
  function seasonOf(t) {
    const now = t == null ? Date.now() : t;
    if (now < S1_END) return { n: 1, key: 'S1', weekInSeason: 1, weeks: SEASON_WEEKS, start: s1Start(), end: S1_END };
    const idx = Math.floor((now - S1_END) / WEEK_MS), start = S1_END + idx * WEEK_MS;
    return { n: idx + 2, key: 'S' + (idx + 2), weekInSeason: 1, weeks: SEASON_WEEKS, start, end: start + WEEK_MS };
  }
  /* Thẻ Mùa tách khỏi mùa ELO (14/11): chu kỳ 4 tuần. Thẻ 1 = lúc deploy (s1Start) → S1_END + 3 tuần (24:00 CN 13/12/2026 VN), sau đó 28 ngày/lần. */
  const PASS_WEEKS = 4, P1_END = S1_END + 3 * WEEK_MS;
  function passOf(t) {
    const now = t == null ? Date.now() : t;
    if (now < P1_END) return { n: 1, key: 'P1', start: s1Start(), end: P1_END };
    const idx = Math.floor((now - P1_END) / (PASS_WEEKS * WEEK_MS)), start = P1_END + idx * PASS_WEEKS * WEEK_MS;
    return { n: idx + 2, key: 'P' + (idx + 2), start, end: start + PASS_WEEKS * WEEK_MS };
  }
  /* Thưởng cuối mùa theo bậc: chỉ còn tiền thưởng tiệm */
  const SEASON_PAYOUT = [
    { tier: 'tan_thu', coupon: 500 },
    { tier: 'linh_phong_may', coupon: 1250 },
    { tier: 'dan_choi_net', coupon: 2500 },
    { tier: 'cao_thu_quan', coupon: 5000 },
    { tier: 'cao_thu', coupon: 10000 },
    { tier: 'dai_cao_thu', coupon: 17500 },
    { tier: 'ky_thanh', coupon: 25000 },
    { tier: 'ky_vuong', rank: [11, 50], coupon: 37500 },
    { tier: 'ky_vuong', rank: [2, 10], coupon: 50000 },
    { tier: 'ky_vuong', rank: [1, 1], coupon: 75000 },
  ];
  /* tierIdx: hàm của meta (thứ tự bậc); rankPos: hạng ELO mùa (chỉ dùng cho Kỳ Vương) */
  function seasonPayoutFor(peakTierId, games, rankPos, tierIdx) {
    if (games < RW.SEASON_MIN_GAMES) return null;
    const cand = SEASON_PAYOUT.filter((r) => tierIdx(peakTierId) >= tierIdx(r.tier) && (!r.rank || (rankPos >= r.rank[0] && rankPos <= r.rank[1])));
    return cand.length ? cand[cand.length - 1] : null;
  }
  const softReset = (elo) => { const S = RW.SOFT_RESET; return elo <= S.pivot ? elo : Math.min(S.cap, Math.round(S.pivot + (elo - S.pivot) * S.factor)); };

  /* ------------------------------------------------------------ nhiệm vụ tuần */
  const WEEKLY = [
    { id: 'w_play20', name: 'Đấu 20 trận xếp hạng', key: 'games', n: 20, xu: 300, xp: 400, chest: 'bac' },
    { id: 'w_win10', name: 'Thắng 10 trận xếp hạng', key: 'wins', n: 10, xu: 400, xp: 400, chest: 'vang' },
  ];

  /* ------------------------------------------------------------ cửa hàng rương bằng Xu (nơi tiêu Xu) — giới hạn/ngày */
  const CHEST_SHOP = [{ tier: 'bac', xu: 250, perDay: 3 }, { tier: 'vang', xu: 600, perDay: 2 }, { tier: 'kimcuong', xu: 1400, perDay: 1 }];

  /* Không phát skin vô địch bảng xếp hạng, giữ stub tương thích */
  const UR_POOL = [];
  const UR_DUP_COUPON = 0;
  const urFor = () => null;

  /* ------------------------------------------------------------ điểm Sưu Tầm của skin bàn cờ (cộng vào Sưu Tầm Skin của quán như skin PC) */
  const BOARD_POINTS = { b_giay: 0, b_bang_den: 15, b_via_he: 20, b_ban_phim: 35, b_man_crt: 40, b_go_do: 60, b_rong_vang: 90 };
  const WEEK_BOARD_POINTS = { 1: 80, 2: 55, 3: 40 };
  function boardPoints(id) { if (id in BOARD_POINTS) return BOARD_POINTS[id]; const m = /^b_w\d+_(\d)$/.exec(id); return m ? WEEK_BOARD_POINTS[+m[1]] || 0 : 0; }
  const boardScore = (ids) => [...new Set(ids || [])].reduce((n, id) => n + boardPoints(id), 0);

  /* ------------------------------------------------------------ rương */
  const CHESTS = {
    go: { name: 'Rương Gỗ', xu: [40, 90], couponP: 0.05, coupon: [50, 150], itemP: 0.05, color: '#a8703e' },
    bac: { name: 'Rương Bạc', xu: [80, 160], couponP: 0.1, coupon: [150, 400], itemP: 0.1, color: '#c9d1dc' },
    vang: { name: 'Rương Vàng', xu: [150, 280], couponP: 0.2, coupon: [400, 1000], itemP: 0.18, color: '#ffc400' },
    kimcuong: { name: 'Rương Kim Cương', xu: [260, 480], couponP: 0.35, coupon: [1000, 3000], itemP: 0.3, color: '#6ad8ff' },
  };
  const chestTierFor = (elo) => (elo < 1000 ? 'go' : elo < 1400 ? 'bac' : elo < 1800 ? 'vang' : 'kimcuong');
  /* pool: [{cat,id,name}] đồ có thể rơi (chưa sở hữu, không phải đồ độc quyền) */
  function rollChest(tier, pool, rnd) {
    const r = rnd || Math.random, C = CHESTS[tier] || CHESTS.go, out = [];
    out.push({ type: 'xu', n: Math.round(C.xu[0] + r() * (C.xu[1] - C.xu[0])) });
    if (r() < C.couponP) out.push({ type: 'coupon', n: cp(Math.round(C.coupon[0] + r() * (C.coupon[1] - C.coupon[0]))) });
    if (r() < C.itemP) { if (pool && pool.length) out.push(Object.assign({ type: 'item' }, pool[Math.floor(r() * pool.length)])); else out.push({ type: 'xu', n: 200, dup: true }); }
    return out;
  }

  /* ------------------------------------------------------------ Thẻ Mùa miễn phí (30 cấp × 400 XP) */
  const PASS_REWARDS = [];
  for (let lv = 1; lv <= 30; lv++) {
    let r;
    if (lv === 10) r = { type: 'item', cat: 'frame', id: 'f_neon_shop', name: 'Khung Bảng Hiệu Neon' };
    else if (lv === 15) r = { type: 'item', cat: 'title', id: 't_pass_s1', name: 'Danh hiệu: Dân Chơi Mùa 1' };
    else if (lv === 20) r = { type: 'item', cat: 'room', id: 'r_mua_dem', name: 'Phòng Mưa Đêm Mái Tôn' };
    else if (lv === 30) r = { type: 'item', cat: 'board', id: 'b_ban_phim', name: 'Bàn Phím Cơ' };
    else if (lv % 5 === 4) r = { type: 'coupon', n: cp([500, 1000, 1500, 2000, 2500, 3000][Math.floor(lv / 5)]) };
    else if (lv % 5 === 2) r = { type: 'chest', tier: lv < 12 ? 'bac' : lv < 22 ? 'vang' : 'kimcuong' };
    else r = { type: 'xu', n: 80 + lv * 10 };
    PASS_REWARDS.push(Object.assign({ lv }, r));
  }
  const passLevel = (xp) => { const lv = Math.min(RW.PASS.levels, Math.floor(xp / RW.PASS.xpPer)); return { lv, into: lv >= RW.PASS.levels ? RW.PASS.xpPer : xp % RW.PASS.xpPer, need: RW.PASS.xpPer }; };

  /* ------------------------------------------------------------ nhiệm vụ ngày */
  const DAILY = [
    { id: 'q_play3', name: 'Đấu 3 trận xếp hạng', key: 'games', n: 3, xu: 40, xp: 150 },
    { id: 'q_win2', name: 'Thắng 2 trận xếp hạng', key: 'wins', n: 2, xu: 60, xp: 200 },
    { id: 'q_block10', name: 'Chặn 10 nước nguy hiểm', key: 'blocks', n: 10, xu: 30, xp: 120 },
  ];

  /* ------------------------------------------------------------ thưởng 1 trận */
  /* s: { res:'W'|'D'|'L', ranked, ai, repeat (hệ số đánh lặp 0,1–1), moves, myElo, oppElo, streak (sau trận), firstWin (đây là trận thắng đầu ngày), xuToday } */
  function match(s) {
    const out = { coupon: 0, couponNote: '', xu: 0, xuParts: [], cup: 0, cupParts: [], xp: 0, xpParts: [] };
    if (!s.ranked) return out;
    const X = RW.XU, Cu = RW.CUP, PA = RW.PASS, enough = s.moves >= X.minMoves;
    // XP Thẻ Mùa: luôn có (khuyến khích chơi), AI giảm
    let xp = s.res === 'W' ? PA.win : s.res === 'D' ? PA.draw : PA.loss;
    if (s.ai) xp = Math.round(xp * PA.aiMult);
    out.xp = xp; out.xpParts.push([s.res === 'W' ? 'Thắng' : s.res === 'D' ? 'Hoà' : 'Tham gia', xp]);
    if (!enough) { out.couponNote = 'Trận dưới 10 nước: không thưởng'; return out; }
    const rm = s.repeat == null ? 1 : s.repeat, rmPct = Math.round(rm * 100);
    // Coupon
    const CP = RW.COUPON;
    let cpn = cp(s.ai ? CP.ai : s.res === 'W' ? CP.win : s.res === 'D' ? CP.draw : CP.loss);
    const cRoom = Math.max(0, CP.dailyCap - (s.couponToday || 0));
    if (s.ai) out.couponNote = 'Đối thủ AI: không thưởng Tiền tiệm';
    else if (cpn > cRoom) { out.couponNote = `Đã chạm trần ${CP.dailyCap.toLocaleString('vi-VN')}đ/ngày`; cpn = cRoom; }
    if (rm < 1 && cpn) { cpn = Math.round(cpn * rm); out.couponNote = (out.couponNote ? out.couponNote + ' · ' : '') + `Gặp lại cùng đối thủ: còn ${rmPct}%`; }
    out.coupon = cpn;
    // Xu
    let base = s.res === 'W' ? X.win : s.res === 'D' ? X.draw : X.loss;
    out.xuParts.push([s.res === 'W' ? 'Thắng' : s.res === 'D' ? 'Hoà' : 'Tham gia', base]);
    if (s.res === 'W' && s.firstWin) { out.xuParts.push(['Thắng đầu ngày ×2', base * (X.firstWinMult - 1)]); base *= X.firstWinMult; }
    if (s.res === 'W' && s.streak >= 2) { const b = Math.min(X.streakMax, X.streakStep * (s.streak - 1)); out.xuParts.push([`Chuỗi thắng ${s.streak}`, b]); base += b; }
    const up = (s.oppElo || 0) - (s.myElo || 0);
    if (s.res === 'W' && up >= 100) { const b = Math.min(X.upsetMax, Math.floor(up / 100) * X.upsetPer100); out.xuParts.push(['Hạ người mạnh hơn', b]); base += b; }
    if (s.ai) { const cut = Math.round(base * (1 - X.aiMult)); out.xuParts.push(['Đối thủ AI ×½', -cut]); base -= cut; }
    if (rm < 1) { const cut = base - Math.round(base * rm); out.xuParts.push([`Gặp lại đối thủ còn ${rmPct}%`, -cut]); base -= cut; }
    const room = Math.max(0, X.dailyCap - (s.xuToday || 0));
    if (base > room) { out.xuParts.push([`Chạm trần ${X.dailyCap} Xu/ngày`, room - base]); base = room; }
    out.xu = Math.max(0, base);
    // Cúp Tuần
    let cup = s.res === 'W' ? Cu.win : s.res === 'D' ? Cu.draw : Cu.loss;
    out.cupParts.push([s.res === 'W' ? 'Thắng' : s.res === 'D' ? 'Hoà' : 'Tham gia', cup]);
    if (s.res === 'W' && s.firstWin) { cup += Cu.firstWin; out.cupParts.push(['Thắng đầu ngày', Cu.firstWin]); }
    if (s.res === 'W' && s.streak >= 2) { const b = Math.min(Cu.streakMax, Cu.streakStep * (s.streak - 1)); cup += b; out.cupParts.push([`Chuỗi ${s.streak}`, b]); }
    if (s.res === 'W' && up >= 40) { const b = Math.min(Cu.upsetMax, Math.floor(up / 40) * Cu.upsetPer40); cup += b; out.cupParts.push(['Hạ người mạnh hơn', b]); }
    if (s.ai) { const c2 = Math.round(cup * Cu.aiMult); out.cupParts.push(['Đối thủ AI ×½', c2 - cup]); cup = c2; }
    if (rm < 1) { const c2 = Math.round(cup * rm); out.cupParts.push([`Gặp lại đối thủ còn ${rmPct}%`, c2 - cup]); cup = c2; }
    out.cup = cup;
    return out;
  }

  root.CaroRewards = { RW, cp, repeatMult, seasonOf, passOf, SEASON_PAYOUT, seasonPayoutFor, softReset, WEEKLY, CHEST_SHOP, weekOf, UR_POOL, UR_DUP_COUPON, urFor, BOARD_POINTS, boardPoints, boardScore, THEMES, themeOf, PLACE, exclusive, WEEK_PAYOUT, payoutFor, CHESTS, chestTierFor, rollChest, PASS_REWARDS, passLevel, DAILY, match };
})(typeof window !== 'undefined' ? window : globalThis);
