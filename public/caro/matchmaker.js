/* Cờ Caro – ghép trận xếp hạng theo ELO (thuần logic, dùng được cả client demo lẫn máy chủ Durable Object sau này).
   Theo docs/META_DESIGN.md §1.7, bổ sung theo yêu cầu chủ game 14/11: bot AI lấp chỗ ở các bậc thấp.
   - Khoảng ghép: ±75 ELO, mỗi 5 s nới thêm ±50, trần ±400. Hai bên đều nới → hợp lệ nếu |Δ| ≤ max(cửa sổ hai bên).
   - Ưu tiên người chờ lâu nhất, rồi Δ nhỏ nhất; người đang định vị ưu tiên gặp người đang định vị.
   - Không ghép cặp đã gặp ≥ 3 trận xếp hạng trong 24 h.
   - ELO < BOT_MAX_ELO: chờ BOT_AFTER giây không ai → ghép với đối thủ AI (ELO ≈ mình, sức đánh theo ELO). Bậc cao không có bot;
     chờ SUGGEST_AFTER giây → gợi ý tạo bàn thường. */
(function (root) {
  'use strict';
  const MM = {
    W0: 75, STEP: 50, EVERY: 5, WMAX: 400, BOT_MAX_ELO: 1200, BOT_AFTER: 15, SUGGEST_AFTER: 60, PAIR_MAX: 3,
    window(sec) { return Math.min(MM.WMAX, MM.W0 + MM.STEP * Math.floor(Math.max(0, sec) / MM.EVERY)); },
    /* me: { id, elo, placing, since(ms) } ; pool: [{ room, id(người chờ), elo, placing, since }] ; pairs: { oppId: số trận 24h } ; now(ms)
       → ứng viên tốt nhất hoặc null */
    pick(me, pool, pairs, now) {
      const myW = MM.window((now - me.since) / 1000);
      const rep = (c) => (pairs || {})[c.id] || 0;   // 14/11: không cấm cặp đã gặp nhiều — chỉ ưu tiên người chưa gặp (thưởng tự giảm dần)
      const ok = pool.filter((c) => c.id !== me.id
        && Math.abs(c.elo - me.elo) <= Math.max(myW, MM.window((now - c.since) / 1000)));
      if (!ok.length) return null;
      ok.sort((a, b) => Math.min(rep(a), 3) - Math.min(rep(b), 3) || (me.placing ? (b.placing ? 1 : 0) - (a.placing ? 1 : 0) : 0) || a.since - b.since || Math.abs(a.elo - me.elo) - Math.abs(b.elo - me.elo));
      return ok[0];
    },
    /* Ai chuyển sang phòng ai khi cả hai cùng đang chờ: người vào sau (since lớn hơn) dời sang phòng người chờ trước */
    shouldMoveTo(me, cand) { return cand.since < me.since || (cand.since === me.since && String(cand.room) < String(me.room)); },
    botDue(me, now) { return me.elo < MM.BOT_MAX_ELO && (now - me.since) / 1000 >= MM.BOT_AFTER; },
    suggestCasual(me, now) { return me.elo >= MM.BOT_MAX_ELO && (now - me.since) / 1000 >= MM.SUGGEST_AFTER; },
    /* Sức đánh AI theo ELO: xác suất đi nước "thường" thay vì "dễ" tăng dần; trên 1100 thỉnh thoảng đi nước "khó" */
    botLevel(elo, rnd) {
      const r = (rnd || Math.random)();
      if (elo < 850) return r < 0.25 ? 'thuong' : 'de';
      if (elo < 1000) return r < 0.55 ? 'thuong' : 'de';
      if (elo < 1100) return r < 0.85 ? 'thuong' : 'de';
      return r < 0.2 ? 'kho' : 'thuong';
    },
    BOT_NAMES: ['Tí Rảnh Rỗi', 'Bé Na Ô Li', 'Cò Ca Đêm', 'Mít Tập Sự', 'Su Hay Quên', 'Tèo Bàn 7', 'Bin Mì Tôm', 'Lu Ghế Nhựa', 'Đậu Phím Cơ', 'Ken Trà Đá', 'Bống Mới Tới', 'Khoa Cày Rank'],
  };
  root.CaroMM = MM;
})(typeof window !== 'undefined' ? window : globalThis);
