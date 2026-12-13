/* Ma Sói – giao diện hub (sảnh có tab) theo mô hình caro: thẻ hồ sơ, nhiệm vụ, xếp hạng, tủ đồ, hồ sơ.
   Chỉ dựng HTML từ MsMeta + MsVec; app.js gắn sự kiện. API: MsHub(meta) → { prof, quests, rank, ward, stats, avatar(look,px,eq), left(ms) } */
(function (root) {
  'use strict';
  var Mt = root.MsMeta, V = root.MsVec;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var RAR = { common: 'Thường', rare: 'Hiếm', epic: 'Sử Thi', legendary: 'Huyền Thoại' };
  var fmt = function (n) { return Number(n).toLocaleString('vi-VN'); };
  function left(ms) {
    var d = Math.floor(ms / 86400000), h = Math.floor(ms % 86400000 / 3600000), m = Math.floor(ms % 3600000 / 60000);
    return d > 0 ? d + ' ngày ' + h + ' giờ' : h + ' giờ ' + m + ' phút';
  }
  /* avatar + khung đã trang bị */
  function avatar(look, px, frameId) {
    var f = frameId && frameId !== 'f_none' ? V.frame(frameId) : '';
    return '<span class="pav" style="width:' + px + 'px;height:' + px + 'px">' + V.avatar(look, px) + (f ? '<span class="fr">' + f + '</span>' : '') + '</span>';
  }
  function badge(tier, px) { return V.badge(tier.idx, px, tier.col, tier.div); }
  function bar(tier, mr) { var pct = Math.max(2, Math.min(100, Math.round((mr - tier.lo) / Math.max(1, tier.hi - tier.lo) * 100))); return '<div class="mrbar"><i style="width:' + pct + '%;background:' + tier.col + '"></i></div>'; }
  var title = function (eq) { var t = Mt.TITLES.find(function (x) { return x.id === eq.title; }); return t && t.id !== 't_none' ? t.name : ''; };

  function MsHub(meta) {
    var p = meta.p;
    var self = {};
    self.avatar = avatar; self.left = left; self.title = title;

    self.prof = function () {
      var t = meta.tier(), s = meta.season(), pl = meta.placing(), ti = title(p.eq);
      return '<div class="pc-top"><div class="pc-av">' + avatar(p.look, 64, p.eq.frame) + '</div>' +
        '<div class="pc-id"><label class="pc-nm"><span class="sr">Tên của bạn</span><input type="text" id="meName" maxlength="16" value="' + esc(p.name) + '" aria-label="Tên của bạn" autocomplete="off"></label>' +
        '<small class="pc-ti">' + (ti ? esc(ti) : 'Chưa có danh hiệu') + '</small></div>' +
        '<div class="pc-rank">' + badge(t, 52) + '</div></div>' +
        '<div class="pc-mr"><div class="pc-l"><b style="color:' + t.col + '">' + esc(t.label) + '</b><span>' + (pl ? 'Định vị ' + p.seasonGames + '/5' : fmt(p.mr) + ' điểm') + '</span></div>' + bar(t, p.mr) +
        '<div class="pc-s"><span>' + (pl ? 'Chơi đủ 5 ván để chốt bậc' : (t.next ? 'Còn ' + Math.max(0, t.hi - p.mr) + ' điểm lên ' + (t.div > 1 && t.hi < Mt.TIERS[t.idx + 1].min ? 'hạng kế' : esc(t.next)) : 'Bậc cao nhất')) + '</span>' +
        '<span class="pc-xu">' + V.icon('crown', 14) + fmt(p.xu) + ' Xu</span></div></div>' +
        '<div class="pc-season"><b>MÙA ' + s.n + '</b><span>hết sau ' + left(s.left) + '</span></div>';
    };

    self.quests = function () {
      var qs = meta.quests(), done = qs.filter(function (q) { return q.done; }).length;
      return qs.map(function (q) {
        var pct = Math.round(q.prog / q.goal * 100);
        return '<div class="qrow' + (q.done ? ' done' : '') + '"><span class="q-ic">' + V.icon(q.done ? 'crown' : 'target', 18) + '</span>' +
          '<div class="q-tx"><b>' + esc(q.name) + '</b><small>' + esc(q.desc) + '</small><div class="mrbar sm"><i style="width:' + pct + '%"></i></div></div>' +
          '<span class="q-r">' + (q.done ? 'XONG' : q.prog + '/' + q.goal) + '<em>+' + q.xu + ' Xu</em></span></div>';
      }).join('') + '<div class="qchest' + (p.q.chest ? ' done' : '') + '">' + V.icon('shield', 20) + '<span>Hoàn thành cả 4: <b>Rương +' + Mt.CHEST + ' Xu + ' + fmt(Mt.COUPON.chest) + 'đ</b></span><em>' + done + '/4</em></div>';
    };

    self.rank = function () {
      var rows = meta.rows(), t = meta.tier(), s = meta.season();
      var top = rows.slice(0, 3), me = rows.find(function (r) { return r.me; });
      var podium = [1, 0, 2].map(function (i) {
        var r = top[i]; if (!r) return '';
        var tr = Mt.tierOf(r.mr);
        return '<div class="pod p' + (i + 1) + '">' + avatar(r.look, i === 0 ? 62 : 50, r.eq && r.eq.frame) + '<b>' + esc(r.name) + '</b><small>' + fmt(r.mr) + '</small><span class="pod-b">' + badge(tr, 30) + '</span><span class="pod-n">' + (i + 1) + '</span></div>';
      }).join('');
      var list = rows.slice(3, 30).map(function (r) {
        var tr = Mt.tierOf(r.mr);
        return '<div class="lrow' + (r.me ? ' me' : '') + '"><span class="l-n">' + r.rank + '</span>' + avatar(r.look, 34, r.eq && r.eq.frame) + '<div class="l-i"><b>' + esc(r.name) + (r.me ? ' (bạn)' : '') + '</b><small>' + esc(tr.label) + ' · ' + r.games + ' ván</small></div><span class="l-b">' + badge(tr, 26) + '</span><span class="l-s">' + fmt(r.mr) + '</span></div>';
      }).join('');
      return '<div class="rk-head dark"><div><b>BẢNG XẾP HẠNG MÙA ' + s.n + '</b><small>Hết sau ' + left(s.left) + ' · reset mềm về giữa</small></div>' + badge(t, 44) + '</div>' +
        '<div class="podium">' + podium + '</div><div class="lboard dark">' + list + '</div>' +
        '<div class="rk-me dark"><span class="l-n">' + (me ? me.rank : '-') + '</span>' + avatar(p.look, 34, p.eq.frame) + '<div class="l-i"><b>' + esc(p.name) + '</b><small>' + esc(t.label) + '</small></div><span class="l-s">' + fmt(p.mr) + '</span></div>' +
        '<p class="rk-note">Cuối mùa: top 3 nhận <b>5.000đ</b>, top 10 nhận <b>2.000đ</b> tiền thưởng tiệm. Bảng xếp hạng chỉ hiển thị người chơi thật.</p>';
    };

    var KIND_NAME = { frame: 'KHUNG AVATAR', title: 'DANH HIỆU', theme: 'SÂN LÀNG' };
    function item(kind, it) {
      var un = meta.unlocked(kind, it.id), eq = p.eq[kind] === it.id, canBuy = !un && it.price != null && !it.need;
      var pv = kind === 'frame' ? '<div class="w-pv">' + avatar(p.look, 44, it.id) + '</div>' : kind === 'theme' ? '<div class="w-pv th th-' + it.id + '"></div>' : '<div class="w-pv tt"><b>' + esc(it.name) + '</b></div>';
      var btn = eq ? '<button class="btn sm btn-gray" disabled>ĐANG DÙNG</button>' : un ? '<button class="btn sm" data-eq="' + kind + ':' + it.id + '">DÙNG</button>' :
        canBuy ? '<button class="btn sm btn-yellow" data-buy="' + kind + ':' + it.id + '"' + (p.xu < it.price ? ' disabled' : '') + '>' + fmt(it.price) + ' Xu</button>' : '<button class="btn sm btn-gray" disabled>KHOÁ</button>';
      return '<div class="wcard r-' + (it.rarity || 'common') + (eq ? ' on' : '') + (un ? '' : ' lock') + '">' + pv + '<b class="w-n">' + esc(it.name) + '</b><small class="w-d">' + (un ? (it.note || RAR[it.rarity || 'common'] || 'Đã mở') : esc(meta.needText(it))) + '</small>' + btn + '</div>';
    }
    self.ward = function () {
      return '<div class="wd-head dark"><div class="wd-av">' + avatar(p.look, 72, p.eq.frame) + '</div><div><b>' + esc(p.name) + '</b><small>' + (title(p.eq) || 'Chưa có danh hiệu') + '</small><span class="pc-xu">' + V.icon('crown', 14) + fmt(p.xu) + ' Xu</span></div></div>' +
        ['frame', 'theme', 'title'].map(function (k) {
          return '<div class="sec"><span class="ribbon">' + KIND_NAME[k] + '</span></div><div class="wgrid k-' + k + '">' + Mt.KINDS[k].map(function (it) { return item(k, it); }).join('') + '</div>';
        }).join('');
    };

    self.stats = function () {
      var t = meta.tier(), wr = p.games ? Math.round(p.wins / p.games * 100) : 0;
      var ROLE_N = { soi: 'Ma Sói', tientri: 'Tiên Tri', baove: 'Bảo Vệ', phuthuy: 'Phù Thủy', thosan: 'Thợ Săn', dan: 'Dân Làng' };
      var cell = function (v, l) { return '<div class="stc"><b>' + v + '</b><small>' + l + '</small></div>'; };
      var roles = Object.keys(ROLE_N).map(function (k) {
        var r = p.roles[k] || { g: 0, w: 0 }, pc = r.g ? Math.round(r.w / r.g * 100) : 0;
        return '<div class="rrow"><span class="r-ic">' + V.icon(k, 22) + '</span><b>' + ROLE_N[k] + '</b><div class="mrbar sm"><i style="width:' + pc + '%"></i></div><span class="r-v">' + (r.g ? pc + '% · ' + r.g + ' ván' : '—') + '</span></div>';
      }).join('');
      var log = p.log.slice(0, 8).map(function (x) {
        return '<div class="grow ' + (x.won ? 'w' : 'l') + '"><span>' + V.icon(x.role, 18) + '</span><b>' + (x.won ? 'Thắng' : 'Thua') + '</b><small>' + ROLE_N[x.role] + '</small><em>' + (x.d > 0 ? '+' : '') + x.d + '</em></div>';
      }).join('') || '<div class="empty dark">Chưa có ván nào. Chơi ván đầu để lên bảng!</div>';
      return '<div class="pf-top dark"><div class="pf-av">' + avatar(p.look, 84, p.eq.frame) + '</div><div class="pf-id"><b>' + esc(p.name) + '</b><small>' + (title(p.eq) || 'Chưa có danh hiệu') + '</small>' +
        '<span class="pf-t" style="color:' + t.col + '">' + esc(t.label) + ' · ' + fmt(p.mr) + '</span></div>' + badge(t, 60) + '</div>' +
        '<div class="stgrid">' + cell(p.games, 'Số ván') + cell(wr + '%', 'Tỉ lệ thắng') + cell(p.bestStreak, 'Chuỗi thắng') + cell(p.survived, 'Sống sót') + '</div>' +
        '<div class="sec"><span class="ribbon">THEO VAI</span></div><div class="rroles dark">' + roles + '</div>' +
        '<div class="sec"><span class="ribbon">VÁN GẦN ĐÂY</span></div><div class="glog dark">' + log + '</div>';
    };
    return self;
  }
  root.MsHub = MsHub;
})(typeof window !== 'undefined' ? window : globalThis);
