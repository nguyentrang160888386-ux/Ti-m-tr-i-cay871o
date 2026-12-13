/* Ma Sói – hệ thống phụ (theo mô hình caro/meta.js): hồ sơ, Điểm Sói (MR), bậc, mùa, nhiệm vụ ngày, tủ đồ, bảng xếp hạng.
   Bản demo lưu hồ sơ trong localStorage theo ô (?p=1,2…). Máy chủ thật sẽ tự chấm từ kết quả trọng tài; client chỉ hiển thị.
   API: MsMeta.load(slot) → { p, save(), result(r), tier(), quests(), season(), shop(id), equip(kind,id), owned(id), unlocked(id), rows() }  (+ hằng số) */
(function (root) {
  'use strict';
  var TIERS = [
    { id: 'ga_mo', name: 'Gà Mờ', min: 0, div: 1, col: '#9aa0b4' },
    { id: 'dan_thuong', name: 'Dân Thường', min: 800, div: 3, col: '#b9885a' },
    { id: 'dan_lang', name: 'Dân Làng', min: 1000, div: 3, col: '#4fc27a' },
    { id: 'tho_san', name: 'Thợ Săn', min: 1200, div: 3, col: '#4f9cff' },
    { id: 'tien_tri', name: 'Tiên Tri', min: 1400, div: 3, col: '#a184ff' },
    { id: 'phu_thuy', name: 'Phù Thủy', min: 1600, div: 3, col: '#ff8a3d' },
    { id: 'truong_lang', name: 'Trưởng Làng', min: 1800, div: 3, col: '#ff5d6c' },
    { id: 'soi_gia', name: 'Sói Già', min: 2000, div: 1, col: '#ffc247' },
    { id: 'soi_vuong', name: 'Sói Vương', min: 2200, div: 1, col: '#ffe27a' },
  ];
  var ROMAN = ['I', 'II', 'III'];
  function tierOf(mr) {
    var i = 0; TIERS.forEach(function (t, k) { if (mr >= t.min) i = k; });
    var t = TIERS[i], nx = TIERS[i + 1], span = nx ? nx.min - t.min : 200, div = 0, lo = t.min, hi = nx ? nx.min : t.min + 200, label = t.name;
    if (t.div === 3) { var step = span / 3, k = Math.min(2, Math.floor((mr - t.min) / step)); div = 3 - k; label = t.name + ' ' + ROMAN[div - 1]; lo = t.min + k * step; hi = lo + step; }
    return { id: t.id, idx: i, name: t.name, col: t.col, div: div, label: label, lo: Math.round(lo), hi: Math.round(hi), next: nx ? nx.name : null };
  }

  /* ---------------- danh mục đồ ---------------- */
  var FRAMES = [
    { id: 'f_none', name: 'Không khung', rarity: 'common', need: null },
    { id: 'f_go', name: 'Gỗ Cổng Làng', rarity: 'common', need: ['games', 1] },
    { id: 'f_la', name: 'Vòng Lá Cỏ', rarity: 'common', need: ['games', 25] },
    { id: 'f_long', name: 'Đèn Lồng Hội Làng', rarity: 'rare', price: 900 },
    { id: 'f_nanh', name: 'Nanh Sói Bạc', rarity: 'rare', need: ['tier', 'tho_san'] },
    { id: 'f_trang', name: 'Vầng Trăng Bạc', rarity: 'epic', need: ['tier', 'phu_thuy'] },
    { id: 'f_vuong', name: 'Vương Miện Trưởng Làng', rarity: 'legendary', need: ['tier', 'truong_lang'] },
  ];
  var TITLES = [
    { id: 't_none', name: 'Không danh hiệu', need: null },
    { id: 't_tan', name: 'Tân Binh Làng', need: ['games', 1] },
    { id: 't_thinh', name: 'Thính Tai', need: ['survived', 10] },
    { id: 't_doi_lot', name: 'Sói Đội Lốt', need: ['winsAsWolf', 5] },
    { id: 't_chuoi3', name: 'Ba Đêm Không Ngã', need: ['bestStreak', 3] },
    { id: 't_mat_than', name: 'Mắt Thần Soi Sói', need: ['games', 50] },
    { id: 't_dia', name: 'Sống Dai Như Đỉa', need: ['survived', 30] },
    { id: 't_lao_lang', name: 'Lão Làng', need: ['games', 100] },
    { id: 't_chua_soi', name: 'Chúa Sói', need: ['tier', 'soi_gia'] },
  ];
  var THEMES = [
    { id: 'th_trang', name: 'Làng Trăng', rarity: 'common', need: null, note: 'Sân làng đống lửa, mặc định' },
    { id: 'th_tuyet', name: 'Đêm Tuyết Rơi', rarity: 'rare', price: 1500, note: 'Làng phủ tuyết, bông tuyết rơi' },
    { id: 'th_anhdao', name: 'Làng Anh Đào', rarity: 'epic', price: 2500, note: 'Hoa anh đào hồng bay quanh sân' },
    { id: 'th_gat', name: 'Mùa Gặt Vàng', rarity: 'epic', price: 2500, note: 'Đồng lúa chín, hoàng hôn cam' },
    { id: 'th_hoadang', name: 'Đêm Hội Hoa Đăng', rarity: 'legendary', need: ['tier', 'truong_lang'], note: 'Lồng đèn bay lên trời đêm' },
  ];
  var KINDS = { frame: FRAMES, title: TITLES, theme: THEMES };
  var DEF_EQ = { frame: 'f_go', title: 't_none', theme: 'th_trang' };

  /* ---------------- nhiệm vụ ngày ---------------- */
  var QUESTS = [
    { id: 'q_play', name: 'Ghé Làng', desc: 'Chơi 3 ván', goal: 3, xu: 30, key: 'play' },
    { id: 'q_win', name: 'Ra Đòn', desc: 'Thắng 2 ván', goal: 2, xu: 40, key: 'win' },
    { id: 'q_live', name: 'Còn Hơi Thở', desc: 'Sống đến cuối 1 ván', goal: 1, xu: 20, key: 'live' },
    { id: 'q_role', name: 'Đổi Vai', desc: 'Chơi 1 ván có chức năng (không phải Dân Làng)', goal: 1, xu: 20, key: 'role' },
  ];
  var CHEST = 50;

  /* ngày/mùa theo GIỜ VIỆT NAM (máy chủ chạy UTC, client có thể ở múi khác → cùng một mốc) */
  var VN = 7 * 3600000;
  var dayKey = function (now) { return new Date(now + VN).toISOString().slice(0, 10); };
  /* mùa 4 tuần, mốc 00:00 giờ VN; số mùa tính từ 05/10/2026 */
  var EPOCH = Date.UTC(2026, 9, 5) - VN, SEASON_MS = 28 * 86400000;
  var XU_DAY_CAP = 600;   // Xu nhận từ ván (gồm nhiệm vụ) tối đa mỗi ngày — chặn cày bằng ván bot
  /* Coupon (tiền thật của quán, chủ game 16/11 "cho 1 chút coupon"): CHỈ ván xếp hạng (≥ 3 người thật) mới có Coupon theo ván;
     ván luyện tập/bot = 0, rời giữa ván = 0. Rương nhiệm vụ ngày +100 (1 lần/ngày). Trần 3.000/ngày. Cuối mùa top 3 / top 10.
     Coupon vào Ví Sói (p.coupons) → "Nhận về quán" → Hộp quà (máy chủ). */
  var COUPON = { win: 200, loss: 50, alive: 20, chest: 100, dayCap: 3000, top3: 5000, top10: 2000 };
  function season(now) { var n = Math.max(1, Math.floor((now - EPOCH) / SEASON_MS) + 1); return { n: n, endsAt: EPOCH + n * SEASON_MS, left: EPOCH + n * SEASON_MS - now }; }

  function blank(slot, name, look) {
    return { v: 1, slot: slot, name: name, look: look, mr: 1000, games: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, survived: 0, asWolf: 0, winsAsWolf: 0, xu: 0, season: 0, seasonGames: 0,
      eq: Object.assign({}, DEF_EQ), own: [], roles: {}, q: { day: '', prog: {}, done: {}, chest: false }, log: [], xuDay: { day: '', n: 0 }, practice: 0, coupons: 0, cpDay: { day: '', n: 0 }, claimDay: '', claimN: 0 };
  }
  /* hồ sơ cũ/thiếu trường (hoặc dữ liệu lạ từ D1) → đủ trường, đúng kiểu */
  function fix(p, slot, name, look) {
    var b = blank(slot, name, look);
    if (!p || typeof p !== 'object' || p.v !== 1) return b;
    Object.keys(b).forEach(function (k) { if (p[k] === undefined || p[k] === null || typeof p[k] !== typeof b[k]) p[k] = b[k]; });
    p.eq = Object.assign({}, DEF_EQ, p.eq); p.own = p.own.filter(function (x) { return typeof x === 'string'; }).slice(0, 60);
    if (!p.q.prog || typeof p.q.prog !== 'object') p.q = b.q;
    if (!Array.isArray(p.log)) p.log = []; p.log.length = Math.min(p.log.length, 20);
    return p;
  }
  var tierRank = function (id) { return TIERS.findIndex(function (t) { return t.id === id; }); };

  function create(p, io) {
    io = io || {};
    p = fix(p, p && p.slot, p && p.name, p && p.look);
    var now = function () { return io.now ? io.now() : Date.now(); };
    var self = { p: p };
    function refresh() {
      var s = season(now());
      if (p.season !== s.n) { if (p.season) p.mr = Math.min(1500, Math.round(1000 + (p.mr - 1000) * 0.5)); p.season = s.n; p.seasonGames = 0; }
      var d = dayKey(now()); if (p.q.day !== d) p.q = { day: d, prog: {}, done: {}, chest: false };
    }
    self.save = function () { if (io.save) io.save(p); };
    self.tier = function () { return tierOf(p.mr); };
    self.season = function () { return season(now()); };
    self.placing = function () { return p.seasonGames < 5; };
    self.stat = function (k) { return k === 'tier' ? tierRank(tierOf(p.mr).id) : p[k] || 0; };
    self.unlocked = function (kind, id) {
      var it = KINDS[kind].find(function (x) { return x.id === id; }); if (!it) return false;
      if (!it.need && it.price == null) return true;
      if (p.own.indexOf(id) >= 0) return true;
      if (!it.need) return false;
      if (it.need[0] === 'tier') return self.stat('tier') >= tierRank(it.need[1]);
      if (it.need[0] === 'never') return false;
      return self.stat(it.need[0]) >= it.need[1];
    };
    self.needText = function (it) {
      if (it.price != null && !it.need) return it.price.toLocaleString('vi-VN') + ' Xu';
      if (!it.need) return 'Mặc định';
      if (it.need[0] === 'tier') return 'Đạt bậc ' + TIERS[tierRank(it.need[1])].name;
      var L = { games: 'Chơi %n ván', wins: 'Thắng %n ván', survived: 'Sống đến cuối %n ván', winsAsWolf: 'Thắng %n ván khi là Sói', bestStreak: 'Thắng liên tiếp %n ván' };
      return (L[it.need[0]] || '%n').replace('%n', it.need[1]);
    };
    self.buy = function (kind, id) {
      var it = KINDS[kind].find(function (x) { return x.id === id; });
      if (!it || it.price == null || self.unlocked(kind, id) || p.xu < it.price) return false;
      p.xu -= it.price; p.own.push(id); self.save(); return true;
    };
    self.equip = function (kind, id) { if (!self.unlocked(kind, id)) return false; p.eq[kind] = id; self.save(); return true; };
    self.quests = function () {
      refresh();
      return QUESTS.map(function (q) { return { id: q.id, name: q.name, desc: q.desc, goal: q.goal, xu: q.xu, prog: Math.min(q.goal, p.q.prog[q.key] || 0), done: !!p.q.done[q.id] }; });
    };
    /* kết quả 1 ván người thật: { won, role, alive, bot } */
    /* r.ranked === false: ván luyện tập (ít người thật) → không đổi Điểm Sói, không tính ván định vị */
    self.result = function (r) {
      refresh();
      var ranked = r.ranked !== false;
      var before = tierOf(p.mr), placing = self.placing(), wolf = r.role === 'soi';
      var d = 0;
      if (ranked) {
        if (r.won) { d = 20 + (wolf ? 8 : 0) + (r.alive ? 4 : 0) + Math.min(10, Math.max(0, p.streak - 1) * 2); if (placing) d = Math.round(d * 1.5); }
        else { d = -(16 - (r.alive ? 3 : 0) - (wolf ? 4 : 0)); if (placing) d = Math.round(d / 2); }
        var newMr = Math.max(0, p.mr + d); d = newMr - p.mr; p.mr = newMr;
      } else p.practice = (p.practice || 0) + 1;
      var xu = (r.won ? 30 : 10) + (r.alive ? 5 : 0);
      p.games++; if (ranked) p.seasonGames++;
      if (ranked) { if (r.won) { p.wins++; p.streak++; p.bestStreak = Math.max(p.bestStreak, p.streak); } else { p.losses++; p.streak = 0; } }
      else if (r.won) p.wins++; else p.losses++;
      if (r.alive) p.survived++; if (wolf) { p.asWolf++; if (r.won) p.winsAsWolf++; }
      var ro = p.roles[r.role] || (p.roles[r.role] = { g: 0, w: 0 }); ro.g++; if (r.won) ro.w++;
      var bump = function (k) { p.q.prog[k] = (p.q.prog[k] || 0) + 1; };
      bump('play'); if (r.won) bump('win'); if (r.alive) bump('live'); if (r.role !== 'dan') bump('role');
      var newly = [];
      QUESTS.forEach(function (q) { if (!p.q.done[q.id] && (p.q.prog[q.key] || 0) >= q.goal) { p.q.done[q.id] = true; xu += q.xu; newly.push(q); } });
      var chest = 0; if (!p.q.chest && QUESTS.every(function (q) { return p.q.done[q.id]; })) { p.q.chest = true; chest = CHEST; xu += CHEST; }
      var cp = 0;
      if (ranked && !r.left) cp = (r.won ? COUPON.win : COUPON.loss) + (r.alive ? COUPON.alive : 0);
      if (chest) cp += COUPON.chest;
      var dk = dayKey(now()); if (!p.xuDay || p.xuDay.day !== dk) p.xuDay = { day: dk, n: 0 };
      if (!p.cpDay || p.cpDay.day !== dk) p.cpDay = { day: dk, n: 0 };
      var cpGot = Math.max(0, Math.min(cp, COUPON.dayCap - p.cpDay.n)), cpCut = cp - cpGot; p.cpDay.n += cpGot; p.coupons += cpGot;
      var capped = Math.max(0, Math.min(xu, XU_DAY_CAP - p.xuDay.n)), cut = xu - capped; xu = capped; p.xuDay.n += xu;
      p.xu += xu;
      var after = tierOf(p.mr);
      p.log.unshift({ t: now(), won: !!r.won, role: r.role, d: d, pr: ranked ? 0 : 1 }); p.log.length = Math.min(p.log.length, 20);
      self.save();
      return { d: d, xu: xu, xuCut: cut, coupons: cpGot, cpCut: cpCut, chest: chest, quests: newly, before: before, after: after, up: after.idx > before.idx, down: after.idx < before.idx, placing: ranked && placing, ranked: ranked };
    };
    /* bảng xếp hạng: chỉ hiển thị người chơi thật (localStorage + đồng bộ RTDB) */
    self.rows = function () {
      var rows = io.others ? io.others().slice() : [];
      try {
        var br = typeof window !== 'undefined' && window.parent && window.parent !== window && window.parent.__TTC_ARCADE_BRIDGE;
        if (br && typeof br.getLeaderboardEntries === 'function') {
          var myUid = '';
          try {
            var idInfo = typeof br.getIdentity === 'function' ? br.getIdentity() : null;
            if (idInfo && idInfo.uid) myUid = String(idInfo.uid);
          } catch (e) {}
          var remote = br.getLeaderboardEntries('masoi') || [];
          remote.forEach(function (r) {
            if (!r || !r.name) return;
            if (myUid && r.uid && String(r.uid) === myUid) return;
            if (!r.uid && r.name === p.name) return;
            var dup = rows.some(function (x) {
              return (r.uid && x.uid && String(x.uid) === String(r.uid)) || x.name === r.name;
            });
            if (!dup) {
              rows.push({
                uid: r.uid ? String(r.uid) : '',
                name: String(r.name),
                mr: Number(r.mr) || 1000,
                games: Number(r.games) || 0,
                look: Number(r.look) || 1,
                eq: r.eq || DEF_EQ,
                real: true
              });
            }
          });
        }
      } catch (e) { /* */ }
      rows.push({ name: p.name, mr: p.mr, games: p.games, look: p.look, me: true, eq: p.eq, real: true });
      rows.sort(function (a, b) { return b.mr - a.mr || (b.games || 0) - (a.games || 0); });
      return rows.map(function (x, i) { x.rank = i + 1; return x; });
    };
    self.claimCoupons = function () {
      var amount = p.coupons | 0;
      if (amount <= 0) return { ok: false, amount: 0, why: 'Ví Sói đang trống' };
      var br = null;
      try { br = typeof window !== 'undefined' && window.parent && window.parent !== window && window.parent.__TTC_ARCADE_BRIDGE; } catch (e) { br = null; }
      if (br && typeof br.claimCoupons === 'function') {
        var res = br.claimCoupons('masoi', amount);
        if (!res || !res.ok) return { ok: false, amount: 0, why: (res && res.why) || 'Chưa chuyển được tiền về tiệm' };
        p.coupons = 0;
        self.save();
        return { ok: true, amount: amount, vnd: res.vnd || amount };
      }
      p.coupons = 0;
      self.save();
      return { ok: true, amount: amount, vnd: amount };
    };
    self.claimCouponsAsync = async function () {
      var amount = p.coupons | 0;
      if (amount <= 0) return { ok: false, amount: 0, why: 'Ví Sói đang trống' };
      var br = null;
      try { br = typeof window !== 'undefined' && window.parent && window.parent !== window && window.parent.__TTC_ARCADE_BRIDGE; } catch (e) { br = null; }
      if (br && typeof br.claimMasoiWallet === 'function') {
        var res = await br.claimMasoiWallet(amount);
        if (!res || !res.ok) return { ok: false, amount: 0, why: (res && res.why) || 'Chưa chuyển được tiền về tiệm' };
        var granted = Math.max(0, Math.min(amount, Math.floor(Number(res.amount) || 0)));
        p.coupons = Math.max(0, (p.coupons | 0) - granted);
        self.save();
        return { ok: true, amount: granted, vnd: res.vnd || granted };
      }
      return self.claimCoupons();
    };
    refresh();
    return self;
  }

  /* ---------------- trình duyệt: hồ sơ localStorage theo ô ---------------- */
  function load(slot, name, look) {
    var key = 'masoi.profile.' + slot, p = null;
    try { p = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { p = null; }
    p = fix(p, slot, name, look);
    p.name = name || p.name; p.look = look || p.look;
    return create(p, {
      save: function (x) {
        try { localStorage.setItem(key, JSON.stringify(x)); } catch (e) { /* riêng tư */ }
        try {
          if (String(slot) === '1') {
            var br = typeof window !== 'undefined' && window.parent && window.parent !== window && window.parent.__TTC_ARCADE_BRIDGE;
            if (br && typeof br.publishLeaderboardEntry === 'function') {
              br.publishLeaderboardEntry('masoi', {
                name: x.name,
                mr: x.mr,
                games: x.games,
                look: x.look,
                eq: x.eq,
                season: x.season || season(Date.now()).n,
              });
            }
          }
        } catch (e) { /* */ }
      },
      others: function () {
        var out = [];
        try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('masoi.profile.') === 0 && k !== key) { var o = JSON.parse(localStorage.getItem(k)); if (o && o.v === 1) out.push({ name: o.name, mr: o.mr, games: o.games, look: o.look, eq: o.eq, real: true }); } } } catch (e) { /* */ }
        return out;
      },
    });
  }

  root.MsMeta = { fix: fix, dayKey: dayKey, XU_DAY_CAP: XU_DAY_CAP, COUPON: COUPON, TIERS: TIERS, tierOf: tierOf, FRAMES: FRAMES, TITLES: TITLES, THEMES: THEMES, KINDS: KINDS, QUESTS: QUESTS, CHEST: CHEST, season: season, create: create, load: load, blank: blank, DEF_EQ: DEF_EQ };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MsMeta;
})(typeof window !== 'undefined' ? window : globalThis);
