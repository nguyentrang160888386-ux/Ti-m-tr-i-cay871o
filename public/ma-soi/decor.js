/* Ma Sói – sân làng "Đêm Trăng Máu" (tranh vector cùng ngôn ngữ với nền sảnh backdrop.js):
   trời xanh đen + trăng lớn (đêm) / bình minh sương (ngày), đồi xa có làng và tháp chuông, 2 lớp rừng thông + sương,
   sân lát đá cuội có vòng phù văn quanh đống lửa, nhà gỗ khung xà, đèn lồng, hàng rào, cỏ tiền cảnh, đom đóm, quạ.
   MsDecor.render(W, seed) → chuỗi SVG (cao 400, rộng W theo tỉ lệ sân khấu). Màu lấy từ biến CSS trên .bd / .bd.is-night
   (giữ tên biến cũ để các skin sân làng [data-theme] vẫn đổi màu được). */
(function (root) {
  'use strict';
  var H = 400, HZ = 168, uid = 0;
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6d2b79f5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var f = function (n) { return Math.round(n * 10) / 10; };

  /* hàng thông răng cưa (giống nền sảnh) */
  function pines(R, W, y0, h0, h1, cls, step, jitter) {
    var o = '';
    for (var x = -20; x < W + 30; x += step * (0.7 + R() * 0.6)) {
      var h = h0 + R() * (h1 - h0), w = h * (0.34 + R() * 0.1), y = y0 + (R() - 0.5) * jitter;
      o += 'M' + f(x) + ' ' + f(y + 30) + 'L' + f(x - w * 0.5) + ' ' + f(y + 6) + 'L' + f(x - w * 0.28) + ' ' + f(y + 9) + 'L' + f(x - w * 0.4) + ' ' + f(y - h * 0.3) + 'L' + f(x - w * 0.2) + ' ' + f(y - h * 0.26) + 'L' + f(x - w * 0.28) + ' ' + f(y - h * 0.58) + 'L' + f(x) + ' ' + f(y - h) +
        'L' + f(x + w * 0.28) + ' ' + f(y - h * 0.58) + 'L' + f(x + w * 0.2) + ' ' + f(y - h * 0.26) + 'L' + f(x + w * 0.4) + ' ' + f(y - h * 0.3) + 'L' + f(x + w * 0.28) + ' ' + f(y + 9) + 'L' + f(x + w * 0.5) + ' ' + f(y + 6) + 'Z';
    }
    return '<path class="' + cls + '" d="' + o + '"/>';
  }
  function ridge(R, W, y, amp, seg, cls, bottom) {
    var d = 'M-10 ' + y, x = -10;
    while (x < W + 10) { var dx = seg * (0.7 + R() * 0.6); d += 'Q' + f(x + dx / 2) + ' ' + f(y - amp * (0.4 + R() * 0.9)) + ' ' + f(x + dx) + ' ' + f(y + (R() - 0.5) * amp * 0.6); x += dx; }
    return '<path class="' + cls + '" d="' + d + 'V' + (bottom || H) + 'H-10z"/>';
  }
  /* nhà xa trên đồi: khối bóng + cửa sổ sáng */
  function farHouse(x, y, s, lit) {
    return '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(s) + ')"><path class="k-far" d="M-9 0v-10l9-9 9 9v10z"/><path class="k-far2" d="M-11 -9l11-11 11 11z"/>' + (lit ? '<rect class="k-win k-lit" x="-3" y="-8" width="5" height="5" rx="1"/>' : '') + '</g>';
  }
  function bellTower(x, y, s) {
    return '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(s) + ')"><path class="k-far" d="M-7 0V-40H7V0z"/><path class="k-far2" d="M-10 -40L0 -62L10 -40z"/><path class="k-far" d="M-0.8 -62v-8h1.6v8z"/><path class="k-far" d="M-4 -68h8v1.6h-8z"/>' +
      '<path class="k-win k-lit" d="M-3.5 -34v-5a3.5 3.5 0 0 1 7 0v5z"/><rect class="k-win k-lit" x="-2" y="-20" width="4" height="6" rx="1"/></g>';
  }
  function wolf(x, y, k) {
    return '<g class="k-wolf" transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + k + ')"><path d="M-36 0C-40 -20 -26 -38 -2 -38C16 -38 30 -32 36 -22L44 -8L40 0Z"/><path d="M26 0L30 -24L40 -24L38 0Z"/><path d="M-34 0L-30 -22L-20 -22L-22 0Z"/>' +
      '<path d="M26 -30C34 -44 40 -60 44 -76L58 -80C54 -62 52 -46 46 -26Z"/><ellipse cx="55" cy="-84" rx="14" ry="8.5" transform="rotate(-38 55 -84)"/><path d="M60 -92L98 -124L91 -108L66 -82Z"/>' +
      '<path d="M46 -92L41 -110L57 -97Z"/><path d="M54 -96L55 -113L65 -100Z"/><path d="M-36 -26C-52 -30 -66 -22 -72 -4C-62 -14 -50 -16 -38 -12Z"/><path d="M-60 2C-30 -6 40 -6 70 4z"/></g>';
  }
  /* nhà gỗ khung xà, mái dốc lợp rạ */
  function cottage(x, b, s, roof, R, flip) {
    var w = s, h = s * 0.52, k = flip ? -1 : 1, o = '<ellipse class="k-shadow" cx="' + f(x) + '" cy="' + f(b + 2) + '" rx="' + f(w * 0.66) + '" ry="' + f(s * 0.08) + '"/>';
    o += '<rect class="k-wall" x="' + f(x - w / 2) + '" y="' + f(b - h) + '" width="' + f(w) + '" height="' + f(h) + '"/>';
    // xà gỗ
    o += '<path class="k-beam" d="M' + f(x - w / 2) + ' ' + f(b - h) + 'h' + f(w) + 'v' + f(s * 0.05) + 'h' + f(-w) + 'zM' + f(x - w / 2) + ' ' + f(b - s * 0.06) + 'h' + f(w) + 'v' + f(s * 0.06) + 'h' + f(-w) + 'zM' + f(x - w / 2) + ' ' + f(b - h) + 'h' + f(s * 0.05) + 'v' + f(h) + 'h' + f(-s * 0.05) + 'zM' + f(x + w / 2 - s * 0.05) + ' ' + f(b - h) + 'h' + f(s * 0.05) + 'v' + f(h) + 'h' + f(-s * 0.05) + 'z"/>';
    o += '<path class="k-beam" d="M' + f(x - w / 2 + s * 0.05) + ' ' + f(b - h + s * 0.05) + 'L' + f(x - s * 0.18) + ' ' + f(b - s * 0.06) + '" stroke-width="' + f(s * 0.035) + '" style="fill:none;stroke:var(--beam)"/>';
    // ống khói
    o += '<rect class="k-chim" x="' + f(x + k * s * 0.2 - s * 0.06) + '" y="' + f(b - s * 1.1) + '" width="' + f(s * 0.12) + '" height="' + f(s * 0.34) + '"/>';
    // mái rạ
    var ry = b - h + s * 0.02, ax = x, ay = b - s * 1.08;
    o += '<path class="' + roof + '" d="M' + f(x - w * 0.66) + ' ' + f(ry) + 'L' + f(ax) + ' ' + f(ay) + 'L' + f(x + w * 0.66) + ' ' + f(ry) + 'Q' + f(x) + ' ' + f(ry + s * 0.05) + ' ' + f(x - w * 0.66) + ' ' + f(ry) + 'Z"/>';
    o += '<path class="k-roofd" d="M' + f(ax) + ' ' + f(ay) + 'L' + f(x + k * w * 0.66) + ' ' + f(ry) + 'Q' + f(x + k * w * 0.3) + ' ' + f(ry + s * 0.03) + ' ' + f(ax) + ' ' + f(ry + s * 0.02) + 'Z"/>';
    var th = ''; for (var i = 1; i < 6; i++) { var t = i / 6; th += 'M' + f(ax + (x - w * 0.66 - ax) * t) + ' ' + f(ay + (ry - ay) * t) + 'l' + f(w * 0.12) + ' ' + f(-s * 0.01) + 'M' + f(ax + (x + w * 0.66 - ax) * t) + ' ' + f(ay + (ry - ay) * t) + 'l' + f(-w * 0.12) + ' ' + f(-s * 0.01); }
    o += '<path class="k-thatch" d="' + th + '"/>';
    // cửa + cửa sổ có song
    o += '<path class="k-door" d="M' + f(x - k * s * 0.2 - s * 0.09) + ' ' + f(b) + 'v' + f(-s * 0.26) + 'a' + f(s * 0.09) + ' ' + f(s * 0.09) + ' 0 0 1 ' + f(s * 0.18) + ' 0v' + f(s * 0.26) + 'z"/>';
    var wx = x + k * s * 0.16;
    o += '<circle class="k-glow" cx="' + f(wx) + '" cy="' + f(b - s * 0.3) + '" r="' + f(s * 0.32) + '"/><rect class="k-win" x="' + f(wx - s * 0.09) + '" y="' + f(b - s * 0.39) + '" width="' + f(s * 0.18) + '" height="' + f(s * 0.17) + '" rx="1.5"/>';
    o += '<path class="k-beam" d="M' + f(wx - 0.6) + ' ' + f(b - s * 0.39) + 'h1.2v' + f(s * 0.17) + 'h-1.2zM' + f(wx - s * 0.09) + ' ' + f(b - s * 0.31) + 'h' + f(s * 0.18) + 'v1.2h' + f(-s * 0.18) + 'z"/>';
    o += '<circle class="k-smoke" cx="' + f(x + k * s * 0.2) + '" cy="' + f(b - s * 1.16) + '" r="' + f(s * 0.07) + '"/><circle class="k-smoke s2" cx="' + f(x + k * s * 0.23) + '" cy="' + f(b - s * 1.16) + '" r="' + f(s * 0.09) + '"/>';
    return o;
  }
  function lamp(x, b, h) {
    return '<circle class="k-glow" cx="' + f(x) + '" cy="' + f(b - h + 4) + '" r="30"/><rect class="k-post" x="' + f(x - 1.8) + '" y="' + f(b - h) + '" width="3.6" height="' + h + '"/>' +
      '<path class="k-post" d="M' + f(x - 8) + ' ' + f(b - h - 1) + 'h16l-4 -7h-8z"/><rect class="k-lamp" x="' + f(x - 5.5) + '" y="' + f(b - h) + '" width="11" height="13" rx="2"/><path class="k-post" d="M' + f(x - 0.6) + ' ' + f(b - h) + 'h1.2v13h-1.2z"/>';
  }
  function campfire(cx, cy) {
    var o = '<ellipse class="k-shadow" cx="' + cx + '" cy="' + (cy + 4) + '" rx="30" ry="9"/>';
    for (var i = 0; i < 12; i++) { var a = (i / 12) * Math.PI * 2; o += '<ellipse class="k-stone' + (i % 2 ? ' b' : '') + '" cx="' + f(cx + Math.cos(a) * 26) + '" cy="' + f(cy + Math.sin(a) * 9.5) + '" rx="6" ry="4.2"/>'; }
    o += '<rect class="k-log" x="' + (cx - 21) + '" y="' + (cy - 5) + '" width="42" height="7" rx="3.5" transform="rotate(-16 ' + cx + ' ' + cy + ')"/><rect class="k-log b" x="' + (cx - 21) + '" y="' + (cy - 5) + '" width="42" height="7" rx="3.5" transform="rotate(16 ' + cx + ' ' + cy + ')"/>';
    var fl = 'M0 0C-11 -4 -12 -20 0 -38C12 -20 11 -4 0 0Z';
    o += '<g transform="translate(' + cx + ' ' + (cy - 2) + ')"><g class="fl"><path d="' + fl + '" fill="#e8462a"/></g><g class="fl f2"><path d="' + fl + '" fill="#ffa12e" transform="scale(.72)"/></g><g class="fl f3"><path d="' + fl + '" fill="#fff0a8" transform="scale(.4)"/></g></g>';
    for (var s = 0; s < 5; s++) o += '<circle class="k-spark" cx="' + (cx - 10 + s * 5) + '" cy="' + (cy - 28) + '" r="1.5" style="animation-delay:' + (s * 0.55) + 's"/>';
    return o;
  }
  /* sân lát đá cuội theo vòng elip */
  function cobbles(R, cx, cy, rx, ry) {
    var a1 = '', a2 = '', rings = [0.95, 0.84, 0.74, 0.64, 0.55], k, i;
    for (k = 0; k < rings.length; k++) {
      var r = rings[k], n = Math.round((Math.PI * (rx + ry) * r) / (k === 0 ? 15 : 12));
      for (i = 0; i < n; i++) {
        var a = (i + (k % 2) * 0.5) / n * Math.PI * 2, x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
        var w = (k === 0 ? 11 : 8.5) * (0.8 + R() * 0.35), h = w * 0.62 * (0.7 + 0.3 * Math.abs(Math.sin(a)));
        var rot = Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx) * 180 / Math.PI;
        var e = '<rect x="' + f(x - w / 2) + '" y="' + f(y - h / 2) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + f(h * 0.45) + '" transform="rotate(' + f(rot) + ' ' + f(x) + ' ' + f(y) + ')"/>';
        if (R() < 0.5) a1 += e; else a2 += e;
      }
    }
    return '<g class="k-cob1">' + a1 + '</g><g class="k-cob2">' + a2 + '</g>';
  }
  function runeRing(cx, cy, rx, ry) {
    var o = '<g class="k-rune"><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + f(rx * 0.86) + '" ry="' + f(ry * 0.86) + '" stroke-dasharray="2 5"/>';
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2, x = cx + Math.cos(a) * rx * 0.93, y = cy + Math.sin(a) * ry * 0.93;
      o += i % 3 === 0 ? '<path class="k-runef" d="M' + f(x) + ' ' + f(y - 4) + 'l3 4l-3 4l-3 -4z"/>' : '<path d="M' + f(x - 2) + ' ' + f(y - 2.5) + 'l4 5M' + f(x + 2) + ' ' + f(y - 2.5) + 'v5"/>';
    }
    return o + '</g>';
  }
  function crow(x, y, k) {
    return '<g class="k-crow" transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + k + ')"><path d="M-7 0c0-5 4-8 9-7l4-3l-1 4c3 2 3 6 0 8l-10 1z"/><path d="M-7 1l-6 3l6-1z"/><path d="M0 2v4M3 2v4" stroke="currentColor" stroke-width="1"/></g>';
  }
  function fence(x0, x1, b) {
    var o = '<path class="k-fence" d="M' + f(x0) + ' ' + (b - 14) + 'H' + f(x1) + 'v3H' + f(x0) + 'zM' + f(x0) + ' ' + (b - 7) + 'H' + f(x1) + 'v3H' + f(x0) + 'z"/>';
    for (var x = x0 + 2; x < x1; x += 10) o += '<path class="k-fence" d="M' + f(x) + ' ' + (b + 1) + 'v-18l2 -3l2 3v18z"/>';
    return o;
  }

  function render(W, seed) {
    var R = rng(seed || 7), o = '', cx = W / 2, i, x;
    o += '<defs>' +
      '<linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop class="k-s1" offset="0"/><stop class="k-s2" offset=".55"/><stop class="k-s3" offset="1"/></linearGradient>' +
      '<radialGradient id="dhalo"><stop offset="0" stop-color="#e6efff" stop-opacity=".55"/><stop offset=".4" stop-color="#9ec0ee" stop-opacity=".18"/><stop offset="1" stop-color="#9ec0ee" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="dmoon" cx=".38" cy=".35"><stop offset="0" stop-color="#fffbe9"/><stop offset=".7" stop-color="#f1ead0"/><stop offset="1" stop-color="#d4caa6"/></radialGradient>' +
      '<radialGradient id="dsun"><stop offset="0" stop-color="#fff6dc"/><stop offset=".35" stop-color="#ffe2a6" stop-opacity=".8"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="dgl"><stop offset="0" stop-color="#ff9a3a" stop-opacity=".7"/><stop offset=".5" stop-color="#ff7a2a" stop-opacity=".22"/><stop offset="1" stop-color="#ff7a2a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="dgw"><stop offset="0" stop-color="#ffc760" stop-opacity=".75"/><stop offset="1" stop-color="#ffc760" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="dmist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="k-m0"/><stop offset=".55" class="k-m1"/><stop offset="1" class="k-m0"/></linearGradient>' +
      '<radialGradient id="dvig" cx=".5" cy=".55" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#02060f" stop-opacity=".55"/></radialGradient>' +
      '</defs>';
    o += '<rect width="' + f(W) + '" height="' + H + '" fill="url(#dsky)"/>';
    // sao
    o += '<g class="k-stars">';
    for (i = 0; i < Math.round(W / 9); i++) o += '<circle cx="' + f(R() * W) + '" cy="' + f(R() * 140) + '" r="' + f(0.5 + R() * 1.1) + '" style="animation-delay:' + f(R() * 3) + 's"/>';
    o += '</g>';
    // trăng (đêm) · mặt trời mờ sau sương (ngày)
    var mx = W * 0.94, my = 92;   // lệch mép phải, dưới thanh HUD
    o += '<g class="k-moon"><circle cx="' + f(mx) + '" cy="' + my + '" r="96" fill="url(#dhalo)"/><circle cx="' + f(mx) + '" cy="' + my + '" r="31" fill="url(#dmoon)"/>' +
      '<g fill="#cfc6a2" opacity=".55"><circle cx="' + f(mx - 9) + '" cy="' + (my - 8) + '" r="6"/><circle cx="' + f(mx + 8) + '" cy="' + (my + 9) + '" r="7.5"/><circle cx="' + f(mx - 2) + '" cy="' + (my + 13) + '" r="3"/><circle cx="' + f(mx + 11) + '" cy="' + (my - 12) + '" r="3.5"/></g></g>';
    var sx = W * 0.1, sy = 128;
    o += '<g class="k-sun"><circle cx="' + f(sx) + '" cy="' + sy + '" r="90" fill="url(#dsun)"/><circle cx="' + f(sx) + '" cy="' + sy + '" r="22" fill="#fff4d8" opacity=".9"/>';
    for (i = 0; i < 9; i++) { var ra = -Math.PI * (0.08 + i * 0.105); o += '<path d="M' + f(sx) + ' ' + sy + 'L' + f(sx + Math.cos(ra - 0.03) * 260) + ' ' + f(sy + Math.sin(ra - 0.03) * 260) + 'L' + f(sx + Math.cos(ra + 0.03) * 260) + ' ' + f(sy + Math.sin(ra + 0.03) * 260) + 'Z" fill="#fff2cc" opacity=".08"/>'; }
    o += '</g>';
    // mây sợi
    o += '<g class="k-cloud">';
    [[0.08, 74, 1], [0.46, 40, 0.8], [0.62, 104, 1.1], [0.9, 128, 0.7]].forEach(function (c) {
      var x0 = W * c[0], y0 = c[1], s = c[2];
      o += '<path transform="translate(' + f(x0) + ' ' + y0 + ') scale(' + s + ')" d="M-60 0q30-12 70-4t60-3q22-3 40 3v7q-36 7-70 0t-62 4q-24 4-38-2z"/>';
    });
    o += '</g>';
    // dơi xa
    var bat = function (bx, by, s) { return '<path transform="translate(' + f(bx) + ' ' + by + ') scale(' + s + ')" d="M0 0q-6-8-16-6q4 3 5 8q-4-1-8 1q6 2 9 7q2-4 5-4q2 3 5 3q3 0 5-3q3 0 5 4q3-5 9-7q-4-2-8-1q1-5 5-8q-10-2-16 6z"/>'; };
    o += '<g class="k-bats">' + bat(mx - 52, 40, 0.5) + bat(mx + 40, 98, 0.4) + bat(W * 0.36, 70, 0.42) + '</g>';
    // đồi xa + làng + tháp chuông
    o += ridge(R, W, 132, 30, 120, 'k-mtn2', 200);
    var tx = W * 0.2;
    o += bellTower(tx, 136, 0.9);
    for (i = 0; i < Math.max(4, Math.round(W / 70)); i++) { var hx = W * (0.08 + R() * 0.84); if (Math.abs(hx - tx) < 16) continue; o += farHouse(hx, 140 + R() * 8, 0.55 + R() * 0.35, R() > 0.3); }
    o += ridge(R, W, 150, 16, 140, 'k-mtn1', 200);
    o += wolf(W * 0.9, 150, 0.32);
    o += '<rect y="118" width="' + f(W) + '" height="60" fill="url(#dmist)"/>';
    // rừng thông 2 lớp + sương
    o += pines(R, W, HZ - 6, 30, 52, 'k-pb', 13, 8);
    o += '<rect y="' + (HZ - 26) + '" width="' + f(W) + '" height="44" fill="url(#dmist)" opacity=".8"/>';
    o += pines(R, W, HZ + 8, 26, 44, 'k-pf', 17, 10);
    // mặt đất
    o += '<path class="k-grass" d="M0 ' + (HZ + 10) + 'Q' + f(W * 0.25) + ' ' + (HZ + 2) + ' ' + f(W * 0.5) + ' ' + (HZ + 8) + 'T' + f(W) + ' ' + (HZ + 6) + 'L' + f(W) + ' ' + H + 'L0 ' + H + 'Z"/>';
    o += '<ellipse class="k-grass2" cx="' + f(W * 0.1) + '" cy="350" rx="' + f(W * 0.24) + '" ry="60"/><ellipse class="k-grass2" cx="' + f(W * 0.92) + '" cy="320" rx="' + f(W * 0.2) + '" ry="50"/>';
    for (i = 0; i < Math.round(W / 12); i++) { var gx = R() * W, gy = 196 + R() * 196; o += '<path class="k-tuft" d="M' + f(gx) + ' ' + f(gy) + 'l-2.5 -6M' + f(gx) + ' ' + f(gy) + 'l0 -7.5M' + f(gx) + ' ' + f(gy) + 'l2.5 -6"/>'; }
    // lối đá vào sân
    o += '<path class="k-plazad" d="M' + f(cx - 30) + ' ' + H + 'L' + f(cx - 22) + ' 300H' + f(cx + 22) + 'L' + f(cx + 30) + ' ' + H + 'Z" opacity=".75"/>';
    // sân làng lát đá
    var prx = Math.min(W * 0.47, 330), pcy = 224, pry = 100;
    o += '<ellipse class="k-plazad" cx="' + f(cx) + '" cy="' + (pcy + 8) + '" rx="' + f(prx + 4) + '" ry="' + (pry + 4) + '"/><ellipse class="k-plaza" cx="' + f(cx) + '" cy="' + pcy + '" rx="' + f(prx) + '" ry="' + pry + '"/>';
    o += cobbles(R, cx, pcy, prx, pry);
    o += '<ellipse class="k-curb" cx="' + f(cx) + '" cy="' + pcy + '" rx="' + f(prx) + '" ry="' + pry + '"/>';
    o += '<ellipse class="k-glowg" cx="' + f(cx) + '" cy="' + (pcy - 6) + '" rx="' + f(Math.min(prx * 0.8, 200)) + '" ry="84"/>';
    o += runeRing(f(cx), pcy + 2, 82, 34);
    o += campfire(f(cx), pcy + 2);
    // nhà hai bên + quạ + sói
    o += fence(-4, W * 0.2, HZ + 56) + fence(W * 0.8, W + 4, HZ + 58);
    o += cottage(W * 0.1 + 4, HZ + 42, 60, 'k-roof', R, false) + cottage(W * 0.9 - 4, HZ + 46, 54, 'k-roof2', R, true);
    o += crow(W * 0.16, HZ + 39, 1) + crow(W * 0.85, HZ + 41, 0.9);
    // đèn lồng 2 rìa
    o += lamp(W * 0.035, 268, 62) + lamp(W * 0.965, 276, 62);
    // tiền cảnh: bụi tối + cỏ cao
    var fg = '';
    for (x = -10; x < W + 20; x += 9 + R() * 8) { var hh = 8 + R() * 16, yy = H - R() * 4; fg += 'M' + f(x) + ' ' + f(yy) + 'q' + f(1 + R() * 3) + ' ' + f(-hh * 0.6) + ' ' + f(-2 + R() * 6) + ' ' + f(-hh) + 'q' + f(R() * 2) + ' ' + f(hh * 0.5) + ' ' + f(3 + R() * 2) + ' ' + f(hh) + 'z'; }
    o += '<path class="k-fg" d="' + fg + '"/>';
    o += '<ellipse class="k-fgb" cx="' + f(W * 0.02) + '" cy="' + (H + 6) + '" rx="' + f(W * 0.14) + '" ry="34"/><ellipse class="k-fgb" cx="' + f(W * 0.98) + '" cy="' + (H + 8) + '" rx="' + f(W * 0.13) + '" ry="30"/>';
    // đom đóm
    for (i = 0; i < 16; i++) o += '<circle class="k-ff" cx="' + f(R() * W) + '" cy="' + f(180 + R() * 210) + '" r="1.8" style="animation-delay:' + f(R() * 5) + 's;animation-duration:' + f(5 + R() * 5) + 's"/>';
    o += '<rect class="k-vig" width="' + f(W) + '" height="' + H + '" fill="url(#dvig)"/>';
    // id riêng cho mỗi lần vẽ (sảnh cũng có 1 bản ẩn → trùng id làm gradient trăng/trời không hiện)
    var P = 'msd' + (++uid) + '-';
    o = o.replace(/class="k-glow"/g, 'class="k-glow" style="fill:url(#dgw)"').replace(/class="k-glowg"/g, 'class="k-glowg" style="fill:url(#dgl)"')
      .replace(/id="d(\w+)"/g, 'id="' + P + '$1"').replace(/url\(#d(\w+)\)/g, 'url(#' + P + '$1)');
    return '<svg class="bd-svg" viewBox="0 0 ' + f(W) + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + o + '</svg>';
  }
  root.MsDecor = { render: render, H: H };
})(typeof window !== 'undefined' ? window : globalThis);
