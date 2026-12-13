/* Ma Sói – nền "Đêm Trăng Máu": bầu trời xanh đen, trăng tròn khổng lồ, dơi, đồi làng le lói đèn, 3 lớp rừng thông + sương,
   Sói tru trên vách đá. Hai khổ: dọc 400×800 (điện thoại) và ngang 1400×800 (máy tính). Dùng làm background CSS toàn app.
   API: MsBackdrop.svg(seed?, W?) · MsBackdrop.url(seed?, W?) (data-URI) · MsBackdrop.install(el?) gán biến --forest và tự đổi khổ khi xoay/đổi cỡ màn. */
(function (root) {
  'use strict';
  var rnd = function (s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  function pines(r, W, y0, y1, h0, h1, fill, step, jitter) {
    var out = '', f = function (n) { return n.toFixed(1); };
    for (var x = -20; x < W + 30; x += step * (0.7 + r() * 0.6)) {
      var h = h0 + r() * (h1 - h0), w = h * (0.32 + r() * 0.1), y = y0 + (r() - 0.5) * jitter, x0 = x;
      out += '<path d="M' + f(x0) + ' ' + f(y + 40) + 'L' + f(x0 - w * 0.5) + ' ' + f(y + 8) + 'L' + f(x0 - w * 0.28) + ' ' + f(y + 12) + 'L' + f(x0 - w * 0.4) + ' ' + f(y - h * 0.3) + 'L' + f(x0 - w * 0.2) + ' ' + f(y - h * 0.26) + 'L' + f(x0 - w * 0.28) + ' ' + f(y - h * 0.58) + 'L' + f(x0) + ' ' + f(y - h) + 'L' + f(x0 + w * 0.28) + ' ' + f(y - h * 0.58) + 'L' + f(x0 + w * 0.2) + ' ' + f(y - h * 0.26) + 'L' + f(x0 + w * 0.4) + ' ' + f(y - h * 0.3) + 'L' + f(x0 + w * 0.28) + ' ' + f(y + 12) + 'L' + f(x0 + w * 0.5) + ' ' + f(y + 8) + 'Z" fill="' + fill + '"/>';
    }
    return out + '<rect x="-10" y="' + (y0 + 20) + '" width="' + (W + 20) + '" height="' + (y1 - y0) + '" fill="' + fill + '"/>';
  }
  function house(x, y, s, lit) {
    return '<g transform="translate(' + x.toFixed(1) + ' ' + y + ') scale(' + s.toFixed(2) + ')"><path d="M-9 0v-11l9-8 9 8v11z" fill="#0b1b2e"/><path d="M-11 -10l11-10 11 10z" fill="#08141f"/>' +
      (lit ? '<rect x="-3" y="-8" width="5" height="6" rx="1" fill="#ffc760"/>' : '') + '</g>';
  }
  /* đường đồi nhấp nhô qua toàn bề ngang, tô kín xuống đáy */
  function ridge(r, W, y, amp, seg, fill) {
    var d = 'M-10 ' + y, x = -10;
    while (x < W + 10) { var dx = seg * (0.7 + r() * 0.6); d += 'Q' + (x + dx / 2).toFixed(1) + ' ' + (y - amp * (0.4 + r() * 0.9)).toFixed(1) + ' ' + (x + dx).toFixed(1) + ' ' + (y + (r() - 0.5) * amp * 0.6).toFixed(1); x += dx; }
    return '<path d="' + d + 'V800H-10z" fill="' + fill + '"/>';
  }
  function svg(seed, W) {
    W = W || 400;
    var r = rnd(seed || 17), g = '', k = W / 400, i, bx = (W - 400) * 0.78;
    g += '<defs>' +
      '<linearGradient id="bsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030816"/><stop offset=".38" stop-color="#0b1d3a"/><stop offset=".62" stop-color="#1c3d5e"/><stop offset=".78" stop-color="#386078"/><stop offset="1" stop-color="#4f7886"/></linearGradient>' +
      '<radialGradient id="bhalo"><stop offset="0" stop-color="#e6efff" stop-opacity=".5"/><stop offset=".35" stop-color="#9ec0ee" stop-opacity=".2"/><stop offset="1" stop-color="#9ec0ee" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="bmoon" cx=".38" cy=".35"><stop offset="0" stop-color="#fffbe9"/><stop offset=".7" stop-color="#f1ead0"/><stop offset="1" stop-color="#d9d0ae"/></radialGradient>' +
      '<linearGradient id="bmist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c7de" stop-opacity="0"/><stop offset=".6" stop-color="#a9c7de" stop-opacity=".22"/><stop offset="1" stop-color="#a9c7de" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="bvig" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#02060f" stop-opacity=".7"/></radialGradient>' +
      '</defs>';
    g += '<rect width="' + W + '" height="800" fill="url(#bsky)"/>';
    for (i = 0; i < Math.round(70 * k); i++) { var sx = r() * W, sy = r() * 430, sr = 0.4 + r() * 1.1; g += '<circle cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="' + sr.toFixed(2) + '" fill="#fff" opacity="' + (0.25 + r() * 0.6).toFixed(2) + '"/>'; }
    // trăng (màn rộng thì lệch về 3/4 bề ngang)
    g += '<g transform="translate(' + (14 + bx).toFixed(1) + ' -58)"><circle cx="282" cy="168" r="190" fill="url(#bhalo)"/><circle cx="282" cy="168" r="64" fill="url(#bmoon)"/>' +
      '<g fill="#cfc6a2" opacity=".55"><circle cx="262" cy="150" r="11"/><circle cx="298" cy="188" r="15"/><circle cx="276" cy="196" r="6"/><circle cx="304" cy="140" r="7"/><circle cx="252" cy="182" r="5"/></g></g>';
    // mây mỏng
    g += '<g fill="#17335a" opacity=".55"><path d="M170 150q40-14 80-4t60-2q30-6 60 4v10q-40 8-80 0t-70 4q-30 6-50-2z" transform="translate(' + bx.toFixed(1) + ' 0)"/><path d="M-10 236q60-12 120-2t90-4v8q-50 8-110 2t-100 4z"/>' +
      (W > 400 ? '<path d="M420 120q70-16 150-4t110-2v9q-80 10-150 2t-110 5z"/><path d="M880 250q60-12 130-2t90-4v8q-50 8-120 2t-100 4z"/>' : '') + '</g>';
    // dơi
    var bat = function (x, y, s) { return '<path transform="translate(' + x.toFixed(0) + ' ' + y + ') scale(' + s + ')" d="M0 0q-6-8-16-6q4 3 5 8q-4-1-8 1q6 2 9 7q2-4 5-4q2 3 5 3q3 0 5-3q3 0 5 4q3-5 9-7q-4-2-8-1q1-5 5-8q-10-2-16 6z" fill="#050b18"/>'; };
    g += bat(230 + bx, 105, 0.9) + bat(334 + bx, 232, 0.7) + bat(190 + bx, 190, 0.55) + bat(86, 160, 0.6);
    if (W > 400) g += bat(520, 120, 0.7) + bat(760, 200, 0.6) + bat(330, 90, 0.5);
    // núi xa + đồi làng
    g += ridge(r, W, 470, 54, 130, '#17344f');
    g += ridge(r, W, 520, 26, 150, '#102a43');
    for (i = 0; i < Math.round(6 * k); i++) g += house(30 + r() * (W - 60), 496 + Math.round(r() * 16), 0.7 + r() * 0.5, r() > 0.25 ? 1 : 0);
    // rừng giữa + sương, rừng gần
    g += pines(r, W, 560, 640, 54, 86, '#0d2237', 15, 14);
    g += '<rect y="548" width="' + W + '" height="90" fill="url(#bmist)"/>';
    g += pines(r, W, 610, 700, 80, 130, '#091a2b', 22, 16);
    g += '<rect y="600" width="' + W + '" height="110" fill="url(#bmist)" opacity=".8"/>';
    // Sói tru trên vách đá
    var wx = W > 400 ? W * 0.13 : 100;
    g += '<g fill="#030912" transform="translate(' + wx.toFixed(0) + ' 658) scale(1.25)"><path d="M-36 0C-40 -20 -26 -38 -2 -38C16 -38 30 -32 36 -22L44 -8L40 0Z"/><path d="M26 0L30 -24L40 -24L38 0Z"/><path d="M-34 0L-30 -22L-20 -22L-22 0Z"/><path d="M-20 0L-18 -22L-10 -22L-10 0Z"/>' +
      '<path d="M26 -30C34 -44 40 -60 44 -76L58 -80C54 -62 52 -46 46 -26Z"/><ellipse cx="55" cy="-84" rx="14" ry="8.5" transform="rotate(-38 55 -84)"/><path d="M60 -92L98 -124L91 -108L66 -82Z"/><path d="M62 -83L90 -102L85 -95L64 -77Z"/>' +
      '<path d="M46 -92L41 -110L57 -97Z"/><path d="M54 -96L55 -113L65 -100Z"/><path d="M-36 -26C-52 -30 -66 -22 -72 -4C-62 -14 -50 -16 -38 -12Z"/><path d="M34 -24L46 -14L36 -8Z"/></g>';
    g += ridge(r, W, 690, 14, 120, '#050d18');
    g += ridge(r, W, 748, 10, 140, '#040b14');
    // đom đóm
    for (i = 0; i < Math.round(16 * k); i++) { var fx = 20 + r() * (W - 40), fy = 560 + r() * 200; g += '<circle cx="' + fx.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="1.8" fill="#ffd982" opacity="' + (0.35 + r() * 0.5).toFixed(2) + '"/><circle cx="' + fx.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="5" fill="#ffd982" opacity=".12"/>'; }
    g += '<rect width="' + W + '" height="800" fill="url(#bvig)"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' 800" preserveAspectRatio="xMidYMax slice">' + g + '</svg>';
  }
  function url(seed, W) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg(seed, W)) + '")'; }
  var cur = 0;
  function install(el, seed) {
    var host = el || document.documentElement;
    var apply = function () { var wide = window.innerWidth / Math.max(1, window.innerHeight) > 1.05 ? 1400 : 400; if (wide === cur) return; cur = wide; host.style.setProperty('--forest', url(seed, wide)); };
    apply();
    var t = 0; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(apply, 150); });
  }
  root.MsBackdrop = { svg: svg, url: url, install: install };
})(typeof window !== 'undefined' ? window : globalThis);
