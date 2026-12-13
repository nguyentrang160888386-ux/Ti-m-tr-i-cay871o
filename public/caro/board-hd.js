/* Cờ Caro – bộ vẽ bàn cờ HD (vẽ vector ở đúng pixel thiết bị, không phóng pixel).
   Cùng API với board-render.js: const B = CaroBoard(canvas); B.setSkin(id); B.set({...}); B.drop(x,y); B.win(); B.fit(w,h); B.cellAt(x,y); CaroBoard.thumb(id,px)
   Lớp tĩnh (mặt bàn + lưới + chất liệu thủ tục) vẽ 1 lần vào canvas đệm; quân cờ vẽ 1 lần vào sprite đệm theo (skin, cỡ ô, phe, biến thể);
   lớp động (hiệu ứng, ánh RGB, lấp lánh) vẽ lại theo rAF chỉ khi có chuyển động.
   Phong cách: cel-shading, viền tối mảnh, highlight sắc, vật liệu thật (gỗ có thớ, đá có vân, kim loại xước, kính phản chiếu). */
(function (root) {
  'use strict';
  const N = 15;
  const TAU = Math.PI * 2;
  const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (i, k) => { let h = (i * 374761393 + (k || 0) * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return [c, c.getContext('2d')]; };
  const ease = { out: (t) => 1 - Math.pow(1 - t, 3), back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
  function rad(c, x, y, r0, r1, stops, x1, y1) { const g = c.createRadialGradient(x, y, r0, x1 == null ? x : x1, y1 == null ? y : y1, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
  function noise(c, x, y, w, h, n, col, a, size, seed) { c.fillStyle = col; for (let i = 0; i < n; i++) { c.globalAlpha = a * (0.4 + rnd(i, seed) * 0.6); const s = size * (0.5 + rnd(i, seed + 1)); c.fillRect(x + rnd(i, seed + 2) * w, y + rnd(i, seed + 3) * h, s, s); } c.globalAlpha = 1; }
  function poly(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ------------------------------------------------------------ nhiễu thủ tục + kết cấu cache toàn cục (dựng 1 lần / phiên) */
  const hash2 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s, o) { let t = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { t += a * vnoise(x * f, y * f, s + i * 17); f *= 2.03; a *= 0.5; } return t / (1 - Math.pow(0.5, o)); }
  const TEX = {};
  function procTex(key, w, h, fn) {
    if (TEX[key]) return TEX[key];
    const [cv, x] = mk(w, h), im = x.createImageData(w, h), d = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) fn(i / w, j / h, d, (j * w + i) * 4);
    x.putImageData(im, 0, 0); TEX[key] = cv; return cv;
  }
  const mix3 = (d, o, A, B, t, a) => { d[o] = A[0] + (B[0] - A[0]) * t; d[o + 1] = A[1] + (B[1] - A[1]) * t; d[o + 2] = A[2] + (B[2] - A[2]) * t; d[o + 3] = a == null ? 255 : a; };
  function ramp(d, o, pal, t, a) { t = Math.max(0, Math.min(0.9999, t)) * (pal.length - 1); const k = Math.floor(t); mix3(d, o, pal[k], pal[k + 1], t - k, a); }
  /* gỗ: thớ chạy theo trục x, vân xoắn quanh mắt gỗ */
  function woodTex(key, w, h, seed, pal, rings, knots) {
    return procTex(key, w, h, (u, v, d, o) => {
      const wq = fbm(u * 1.6, v * 5, seed, 3);
      let g = v * rings + wq * 0.9 + fbm(u * 0.6, v * 2.0, seed + 7, 2) * 1.1, kd = 9;
      for (let k = 0; k < knots.length; k++) { const [kx, ky, kr] = knots[k], dx = (u - kx) * Math.max(0.25, Math.min(2.7, w / h)), dy = v - ky, dd = Math.sqrt(dx * dx + dy * dy); g += (kr / (dd + 0.012)) * Math.exp(-dd / (kr * 3)); kd = Math.min(kd, dd / kr); }
      const band = 0.5 + 0.5 * Math.sin(g * TAU), pore = vnoise(u * 7, v * h * 0.7, seed + 3), rib = 0.5 + 0.5 * Math.sin(v * rings * 3.1 + wq * 4);
      let t = Math.pow(band, 1.6) * 0.62 + pore * 0.26 + rib * 0.12;
      if (kd < 1.4) t *= 0.35 + 0.65 * Math.min(1, kd / 1.4);
      ramp(d, o, pal, t);
    });
  }
  const cloudTex = () => procTex('cloud', 192, 192, (u, v, d, o) => { const n = fbm(u * 5, v * 5, 41, 4); d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.max(0, Math.min(255, (n - 0.25) * 420)); });
  function tintCloud(key, rgb, seed, sc, lo, hi) { return procTex(key, 192, 192, (u, v, d, o) => { const n = fbm(u * sc, v * sc, seed, 4); d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = Math.max(0, Math.min(255, ((n - lo) / (hi - lo)) * 255)); }); }
  function hsl2rgb(h, s, l) { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
  const nacreTex = () => procTex('nacre', 128, 128, (u, v, d, o) => { const n = fbm(u * 3, v * 3, 77, 3), n2 = fbm(u * 9, v * 9, 78, 2); const c = hsl2rgb((n * 520 + n2 * 80) % 360, 0.55, 0.8 + n2 * 0.12); d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; });
  const marbleTex = () => procTex('marble', 384, 384, (u, v, d, o) => {
    const w = fbm(u * 3, v * 3, 91, 4), w2 = fbm(u * 7 + 3, v * 7, 93, 3);
    const v1 = Math.abs(Math.sin((u * 1.1 + v * 1.9) * TAU * 1.15 + w * 8.5)), v2 = Math.abs(Math.sin((u * 2.3 - v * 0.9) * TAU * 1.6 + w2 * 7));
    const gold = Math.pow(1 - v1, 28) * 0.75 + Math.pow(1 - v2, 40) * 0.3, cl = fbm(u * 4, v * 4, 95, 4);
    const base = 10 + cl * 24, haze = Math.pow(1 - v1, 8) * 12;
    d[o] = Math.min(255, base + haze + gold * 220); d[o + 1] = Math.min(255, base + haze * 0.9 + gold * 165); d[o + 2] = Math.min(255, base * 1.12 + haze * 0.7 + gold * 60); d[o + 3] = 255;
  });
  /* hạt bụi/đốm: tile lặp */
  function speck(key, size, n, rgb, amin, amax, seed) { return procTex(key, size, size, (u, v, d, o) => { const h = hash2((u * size) | 0, (v * size) | 0, seed); const on = h < n; d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = on ? (amin + (amax - amin) * (h / n)) * 255 : 0; }); }
  function patFill(c, tex, x, y, w, h, alpha, op, sc) {
    c.save(); c.globalAlpha = alpha; if (op) c.globalCompositeOperation = op;
    c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); if (sc) c.scale(sc, sc);
    c.fillStyle = c.createPattern(tex, 'repeat'); c.fillRect(0, 0, w / (sc || 1), h / (sc || 1)); c.restore();
  }
  function drawTex(c, tex, x, y, w, h, alpha, op) { c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; if (alpha != null) c.globalAlpha = alpha; if (op) c.globalCompositeOperation = op; c.drawImage(tex, x, y, w, h); c.restore(); }
  function fibers(c, x, y, w, h, n, seed, cols, len, lw) {
    c.lineWidth = lw; c.lineCap = 'round';
    cols.forEach((col, k) => { c.strokeStyle = col; c.beginPath(); for (let i = k; i < n; i += cols.length) { const px = x + rnd(i, seed) * w, py = y + rnd(i, seed + 1) * h, a = rnd(i, seed + 2) * TAU, l = len * (0.3 + rnd(i, seed + 3)); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(a + 0.7) * l * 0.5, py + Math.sin(a + 0.7) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); } c.stroke(); });
  }
  /* nổi khối: bóng dưới-phải, sáng trên-trái, rồi màu giữa */
  function relief(c, build, w, hi, lo, mid, o) {
    c.save(); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.translate(o, o); c.strokeStyle = lo; build(); c.stroke();
    c.translate(-2 * o, -2 * o); c.strokeStyle = hi; build(); c.stroke();
    c.translate(o, o); if (mid) { c.strokeStyle = mid; c.lineWidth = w * 0.8; build(); c.stroke(); }
    c.restore();
  }
  function emboss(c, build, o, hi, lo) { c.save(); c.translate(-o, -o); c.fillStyle = hi; build(); c.fill(); c.translate(2 * o, 2 * o); c.fillStyle = lo; build(); c.fill(); c.restore(); }
  /* 4 thanh khung vát góc, kết cấu gỗ chạy dọc thanh */
  function plankFrame(c, D, f, tex, seed, tint) {
    const sides = [
      { p: [[0, 0], [D, 0], [D - f, f], [f, f]], v: false, o: 0, shade: 'rgba(255,235,200,0.10)' },
      { p: [[0, D], [D, D], [D - f, D - f], [f, D - f]], v: false, o: D - f, shade: 'rgba(0,0,0,0.22)' },
      { p: [[0, 0], [f, f], [f, D - f], [0, D]], v: true, o: 0, shade: 'rgba(255,235,200,0.04)' },
      { p: [[D, 0], [D - f, f], [D - f, D - f], [D, D]], v: true, o: D - f, shade: 'rgba(0,0,0,0.16)' },
    ];
    sides.forEach((s, k) => {
      c.save(); poly(c, s.p); c.clip(); c.imageSmoothingQuality = 'high';
      const sy = rnd(k, seed) * tex.height * 0.6, sh = tex.height * 0.35;
      if (!s.v) c.drawImage(tex, 0, sy, tex.width, sh, 0, s.o, D, f);
      else { c.translate(s.o + f, 0); c.rotate(Math.PI / 2); c.drawImage(tex, 0, sy, tex.width, sh, 0, 0, D, f); }
      c.restore();
      c.save(); poly(c, s.p); c.fillStyle = s.shade; c.fill(); if (tint) { c.fillStyle = tint; c.fill(); } c.restore();
    });
    const lw = Math.max(1, D / 900);
    c.lineWidth = lw; c.strokeStyle = 'rgba(20,8,2,0.55)'; c.beginPath(); [[0, 0, f, f], [D, 0, D - f, f], [0, D, f, D - f], [D, D, D - f, D - f]].forEach(([a, b, x, y]) => { c.moveTo(a, b); c.lineTo(x, y); }); c.stroke();
    // vát cạnh trong: sáng ở mép dưới-phải (đón sáng), tối ở mép trên-trái
    c.lineWidth = Math.max(1.5, f * 0.07);
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.moveTo(f, D - f); c.lineTo(f, f); c.lineTo(D - f, f); c.stroke();
    c.strokeStyle = 'rgba(255,230,190,0.28)'; c.beginPath(); c.moveTo(D - f, f); c.lineTo(D - f, D - f); c.lineTo(f, D - f); c.stroke();
    c.lineWidth = Math.max(1, f * 0.05); c.strokeStyle = 'rgba(255,235,200,0.35)'; c.beginPath(); c.moveTo(lw, D - lw); c.lineTo(lw, lw); c.lineTo(D - lw, lw); c.stroke();
  }
  function nail(c, x, y, r) {
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(x + r * 0.35, y + r * 0.45, r * 1.05, 0, TAU); c.fill();
    c.fillStyle = '#1a1410'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.fillStyle = rad(c, x - r * 0.35, y - r * 0.4, r * 0.05, r * 1.1, [[0, '#f4f2ee'], [0.35, '#a7a29a'], [0.8, '#5d564d'], [1, '#3a332b']]); c.beginPath(); c.arc(x, y, r * 0.84, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(140,70,30,0.45)'; c.lineWidth = r * 0.18; c.beginPath(); c.arc(x, y, r * 0.72, 0.4, 2.6); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.32, r * 0.18, 0, TAU); c.fill();
  }

  /* ------------------------------------------------------------ hình học: G = { D, m, u } — D cạnh px, m lề, u cạnh ô */
  const geo = (D, mr) => { const m = D * (mr || 0.055), u = (D - 2 * m) / N; return { D, m, u, cx: (i) => m + (i + 0.5) * u, cy: (j) => m + (j + 0.5) * u }; };
  function gridLines(c, G, col, w, col5, every) {
    c.lineCap = 'butt';
    for (let i = 0; i <= N; i++) {
      const p = Math.round(G.m + i * G.u) + 0.5;
      c.strokeStyle = every && i % every === 0 ? col5 : col; c.lineWidth = every && i % every === 0 ? w * 1.6 : w;
      c.beginPath(); c.moveTo(p, G.m); c.lineTo(p, G.D - G.m); c.moveTo(G.m, p); c.lineTo(G.D - G.m, p); c.stroke();
    }
  }
  const STARS = [[3, 3], [3, 11], [7, 7], [11, 3], [11, 11]];
  function starPts(c, G, col, r) { c.fillStyle = col; STARS.forEach(([a, b]) => { c.beginPath(); c.arc(G.m + (a + 0.5) * G.u, G.m + (b + 0.5) * G.u, r, 0, TAU); c.fill(); }); }

  /* ------------------------------------------------------------ quân cờ dùng chung */
  // nét bút có độ đậm nhạt: viền mực loang + thân + lõi đậm + giọt mực cuối nét
  function curvePts(x0, y0, cx, cy, x1, y1, t, n) { const out = []; for (let i = 0; i <= n; i++) { const s = (i / n) * t, a = lerp(x0, cx, s), b = lerp(y0, cy, s), e = lerp(cx, x1, s), f = lerp(cy, y1, s); out.push([lerp(a, e, s), lerp(b, f, s)]); } return out; }
  function strokePts(c, pts, a, b) { c.beginPath(); for (let i = a; i <= b; i++) (i === a ? c.moveTo : c.lineTo).call(c, pts[i][0], pts[i][1]); c.stroke(); }
  function penLine(c, pts, w, col, dark, done) {
    const n = pts.length - 1; if (n < 1) return;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.globalAlpha = 0.16; c.strokeStyle = col; c.lineWidth = w * 1.9; strokePts(c, pts, 0, n);
    c.globalAlpha = 0.92; c.lineWidth = w; strokePts(c, pts, 0, n);
    c.globalAlpha = 1; c.strokeStyle = dark; c.lineWidth = w * 0.42; strokePts(c, pts, Math.round(n * 0.3), n);
    c.globalAlpha = 0.5; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = w * 0.18; strokePts(c, pts, Math.round(n * 0.12), Math.round(n * 0.6));
    c.globalAlpha = 1;
    if (done) { const [x, y] = pts[n], [px, py] = pts[n - 1], a = Math.atan2(y - py, x - px); c.fillStyle = dark; c.beginPath(); c.ellipse(x + Math.cos(a) * w * 0.15, y + Math.sin(a) * w * 0.15, w * 0.68, w * 0.56, a, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(x - w * 0.18, y - w * 0.2, w * 0.16, 0, TAU); c.fill(); }
  }
  function inkX(c, x, y, r, col, dark, seed, prog) {
    const p = prog == null ? 1 : prog, w = (k) => (rnd(seed, k) - 0.5) * r * 0.16, lw = r * 0.27;
    const s1 = Math.min(1, p * 2), s2 = Math.max(0, p * 2 - 1);
    if (s1 > 0) penLine(c, curvePts(x - r * 0.7 + w(1), y - r * 0.7 + w(2), x + w(5), y + w(6), x + r * 0.7 + w(3), y + r * 0.72 + w(4), s1, 14), lw, col, dark, s1 >= 1);
    if (s2 > 0) penLine(c, curvePts(x + r * 0.7 + w(7), y - r * 0.7 + w(8), x + w(11), y + w(12), x - r * 0.72 + w(9), y + r * 0.7 + w(10), s2, 14), lw, col, dark, s2 >= 1);
  }
  function inkO(c, x, y, r, col, dark, seed, prog) {
    const p = prog == null ? 1 : prog, a0 = -Math.PI / 2 - 0.5 + (rnd(seed, 1) - 0.5) * 0.6, rot = (rnd(seed, 2) - 0.5) * 0.4, sp = TAU * 1.07 * p, n = 28, pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (sp * i) / n, rx = r * 0.66 * (1 - 0.06 * i / n), ry = r * 0.62; const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry; pts.push([x + ex * Math.cos(rot) - ey * Math.sin(rot), y + ex * Math.sin(rot) + ey * Math.cos(rot)]); }
    penLine(c, pts, r * 0.25, col, dark, p >= 1);
  }
  function contact(c, x, y, r, a, dx, dy, sx, sy) { c.fillStyle = rad(c, x + r * (dx || 0.1), y + r * (dy || 0.26), 0, r * 1.15, [[0, `rgba(0,0,0,${a})`], [0.55, `rgba(0,0,0,${a * 0.55})`], [1, 'rgba(0,0,0,0)']]); c.beginPath(); c.ellipse(x + r * (dx || 0.1), y + r * (dy || 0.26), r * (sx || 1.12), r * (sy || 1.0), 0, 0, TAU); c.fill(); }
  function glyphPath(c, p, x, y, k) { c.beginPath(); if (p === 1) { c.moveTo(x - k, y - k); c.lineTo(x + k, y + k); c.moveTo(x + k, y - k); c.lineTo(x - k, y + k); } else c.arc(x, y, k, 0, TAU); }
  // glyph có viền tối mảnh + highlight (cel)
  function glyph(c, p, x, y, k, w, col, ol, hi) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (ol) { c.strokeStyle = ol; c.lineWidth = w + Math.max(1.2, w * 0.45); glyphPath(c, p, x, y, k); c.stroke(); }
    c.strokeStyle = col; c.lineWidth = w; glyphPath(c, p, x, y, k); c.stroke();
    if (hi) { c.strokeStyle = hi; c.lineWidth = w * 0.3; glyphPath(c, p, x - w * 0.15, y - w * 0.18, k); c.stroke(); }
    c.restore();
  }

  /* ------------------------------------------------------------ 7 skin HD */
  const OL = '#1b0f08';
  const SKINS = {
    /* ====================================================== Vở ô li */
    b_giay: {
      name: 'Vở Ô Li', margin: 0.07, win: '#ffb300', mark: { 1: '#d8322a', 2: '#1f5fbf' },
      board(c, G) {
        const D = G.D, m = G.m, s = D * 0.009, P = D - s, top = m * 0.3, R = D * 0.014, lw = Math.max(1, D / 1100);
        // tập giấy bên dưới
        c.fillStyle = '#b9a578'; rr(c, s, top + s, P, P - top, R); c.fill();
        c.fillStyle = '#e2d3ac'; rr(c, s * 0.5, top + s * 0.5, P, P - top, R); c.fill();
        c.strokeStyle = 'rgba(110,85,40,0.45)'; c.lineWidth = lw; c.stroke();
        c.save(); rr(c, 0, top, P, P - top, R); c.clip();
        c.fillStyle = lin(c, 0, top, P * 0.3, P, [[0, '#fffbf0'], [0.55, '#fbf3dd'], [1, '#f1e4c2']]); c.fillRect(0, 0, P, P);
        drawTex(c, cloudTex(), 0, 0, P, P, 0.07, 'multiply');
        fibers(c, 0, top, P, P - top, Math.round(P * P / 200), 5, ['rgba(255,255,255,0.65)', 'rgba(150,118,62,0.11)', 'rgba(170,140,90,0.07)'], D * 0.012, Math.max(0.7, D / 1800));
        patFill(c, speck('pgrain', 96, 0.18, [120, 95, 50], 0.04, 0.12, 3), 0, top, P, P - top, 1, null, Math.max(1, D / 900));
        // dòng kẻ ô li tím: lưới 1/4 ô + lưới ô + đường 5 ô
        c.strokeStyle = 'rgba(128,112,205,0.24)'; c.lineWidth = Math.max(0.8, D / 1500); c.beginPath();
        for (let i = 0; i <= N * 4; i++) { const p = Math.round(G.m + i * G.u / 4) + 0.5; c.moveTo(p, G.m); c.lineTo(p, D - G.m); c.moveTo(G.m, p); c.lineTo(D - G.m, p); }
        c.stroke();
        gridLines(c, G, 'rgba(92,78,182,0.58)', Math.max(1, D / 720), 'rgba(70,52,165,0.8)', 5);
        // lề đỏ đôi
        c.strokeStyle = 'rgba(222,60,70,0.78)'; c.lineWidth = Math.max(1.4, D / 560); c.beginPath(); c.moveTo(m * 0.5, top); c.lineTo(m * 0.5, P); c.stroke();
        c.strokeStyle = 'rgba(222,60,70,0.38)'; c.lineWidth = Math.max(1, D / 1000); c.beginPath(); c.moveTo(m * 0.62, top); c.lineTo(m * 0.62, P); c.stroke();
        starPts(c, G, 'rgba(70,52,165,0.8)', D / 300);
        // độ cong của trang: bóng cạnh gáy + dải sáng + góc dưới-phải hơi vểnh
        c.fillStyle = lin(c, 0, top, 0, top + m * 1.5, [[0, 'rgba(110,80,30,0.26)'], [0.45, 'rgba(110,80,30,0.06)'], [0.7, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, top, P, m * 1.5);
        c.fillStyle = lin(c, 0, 0, P, 0, [[0, 'rgba(255,255,255,0.0)'], [0.06, 'rgba(255,255,255,0.18)'], [0.2, 'rgba(255,255,255,0)'], [0.85, 'rgba(0,0,0,0)'], [1, 'rgba(90,60,20,0.10)']]); c.fillRect(0, 0, P, P);
        c.fillStyle = rad(c, P, P, 0, D * 0.3, [[0, 'rgba(90,60,20,0.2)'], [1, 'rgba(90,60,20,0)']]); c.fillRect(0, 0, P, P);
        // vết bút chì mờ: đếm ván, nháp nước đi, vòng xoáy vẽ bậy ở lề
        const gr = 'rgba(70,72,84,0.30)'; c.strokeStyle = gr; c.lineCap = 'round'; c.lineWidth = Math.max(1, D / 900);
        const tx = m * 0.62 + G.u * 0.3, ty = D - m + m * 0.42;
        for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i < 4; i++) { const x = tx + i * G.u * 0.12 + k; c.moveTo(x, ty - m * 0.22); c.lineTo(x + D * 0.002, ty + m * 0.18); } c.moveTo(tx - G.u * 0.06, ty + m * 0.12); c.lineTo(tx + G.u * 0.48, ty - m * 0.14); c.stroke(); }
        c.beginPath(); for (let a = 0; a < TAU * 2.6; a += 0.2) { const rr2 = m * 0.04 + a * m * 0.018; const x = m * 0.25 + Math.cos(a) * rr2, y = D * 0.3 + Math.sin(a) * rr2; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
        c.font = `600 ${Math.round(m * 0.3)}px 'Bradley Hand','Comic Sans MS',cursive`; c.fillStyle = gr; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.save(); c.translate(m * 0.26, D * 0.55); c.rotate(-Math.PI / 2); c.fillText('ván 3 — thắng!', 0, 0); c.restore();
        c.restore();
        // lỗ đục + lò xo xoắn kim loại
        const nC = 21, wl = m * 0.12, hy = top + m * 0.36;
        for (let i = 0; i < nC; i++) { const x = m * 0.75 + (i + 0.5) * (P - m * 1.5) / nC;
          c.fillStyle = '#3d3226'; c.beginPath(); c.ellipse(x, hy, m * 0.1, m * 0.075, 0, 0, TAU); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x, hy + m * 0.018, m * 0.1, m * 0.075, 0, 0.15, Math.PI - 0.15); c.ellipse(x, hy, m * 0.1, m * 0.075, 0, Math.PI - 0.15, 0.15, true); c.fill(); }
        const coil = (x, dx, dy) => { c.beginPath(); c.moveTo(x + m * 0.04 + dx, hy + dy); c.bezierCurveTo(x + m * 0.1 + dx, top - m * 0.34 + dy, x - m * 0.3 + dx, top - m * 0.3 + dy, x - m * 0.2 + dx, top + m * 0.02 + dy); };
        for (let i = 0; i < nC; i++) { const x = m * 0.75 + (i + 0.5) * (P - m * 1.5) / nC;
          c.lineCap = 'round'; c.strokeStyle = 'rgba(70,50,20,0.22)'; c.lineWidth = wl * 1.2; coil(x, wl * 0.7, wl * 0.9); c.stroke();
          c.strokeStyle = '#22262c'; c.lineWidth = wl + Math.max(2, D / 500); coil(x, 0, 0); c.stroke();
          c.strokeStyle = lin(c, x - m * 0.25, 0, x + m * 0.1, 0, [[0, '#59616c'], [0.35, '#c5ccd5'], [0.5, '#ffffff'], [0.62, '#aeb6c0'], [1, '#4b525c']]); c.lineWidth = wl; coil(x, 0, 0); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = wl * 0.25; coil(x, -wl * 0.18, -wl * 0.1); c.stroke(); }
        // nhãn vở góc dưới phải
        const lw2 = G.u * 5.4, lh = m * 0.66, lx = P - m * 0.6 - lw2, ly = D - m + m * 0.12;
        c.save(); c.translate(lx + lw2 / 2, ly + lh / 2); c.rotate(-0.012);
        c.fillStyle = 'rgba(80,60,20,0.22)'; rr(c, -lw2 / 2 + 2, -lh / 2 + 3, lw2, lh, lh * 0.18); c.fill();
        c.fillStyle = '#fffefa'; rr(c, -lw2 / 2, -lh / 2, lw2, lh, lh * 0.18); c.fill();
        c.strokeStyle = '#2f62b8'; c.lineWidth = Math.max(1.2, lh * 0.05); c.stroke();
        c.strokeStyle = 'rgba(47,98,184,0.6)'; c.lineWidth = Math.max(0.8, lh * 0.025); rr(c, -lw2 / 2 + lh * 0.1, -lh / 2 + lh * 0.1, lw2 - lh * 0.2, lh * 0.8, lh * 0.12); c.stroke();
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { c.fillStyle = '#e8443a'; c.beginPath(); c.arc(a * (lw2 / 2 - lh * 0.1), b * lh * 0.4, lh * 0.06, 0, TAU); c.fill(); });
        c.fillStyle = '#2f62b8'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(lh * 0.27)}px system-ui,sans-serif`;
        c.fillText('VỞ Ô LI', -lw2 / 2 + lh * 0.25, -lh * 0.13);
        c.font = `500 ${Math.round(lh * 0.2)}px system-ui,sans-serif`; c.fillStyle = 'rgba(47,98,184,0.85)'; c.fillText('Môn:', -lw2 / 2 + lh * 0.25, lh * 0.2);
        c.font = `600 ${Math.round(lh * 0.3)}px 'Bradley Hand','Comic Sans MS',cursive`; c.fillStyle = '#1f3f9a'; c.fillText('Cờ Caro', -lw2 / 2 + lh * 0.95, lh * 0.18);
        c.strokeStyle = 'rgba(47,98,184,0.5)'; c.lineWidth = Math.max(0.8, lh * 0.02); c.setLineDash([lh * 0.04, lh * 0.05]); c.beginPath(); c.moveTo(-lw2 / 2 + lh * 0.9, lh * 0.33); c.lineTo(lw2 / 2 - lh * 0.2, lh * 0.33); c.stroke(); c.setLineDash([]);
        c.restore();
      },
      piece(c, p, x, y, r, seed, prog) {
        if (p === 1) inkX(c, x, y, r, '#de3328', '#9c1410', seed, prog); else inkO(c, x, y, r, '#2563c8', '#0e3184', seed, prog);
      },
    },

    /* ====================================================== Bảng đen */
    b_bang_den: {
      name: 'Bảng Đen', margin: 0.07, win: '#fff27a', mark: { 1: '#ffffff', 2: '#ffe066' },
      board(c, G) {
        const D = G.D, m = G.m, f = m * 0.8, lw = Math.max(1, D / 900);
        c.fillStyle = OL; rr(c, 0, 0, D, D, D * 0.012); c.fill();
        // mặt bảng
        c.fillStyle = rad(c, D * 0.45, D * 0.4, 0, D * 0.75, [[0, '#2c4f43'], [0.7, '#1d382f'], [1, '#132820']]); c.fillRect(f, f, D - 2 * f, D - 2 * f);
        c.save(); c.beginPath(); c.rect(f, f, D - 2 * f, D - 2 * f); c.clip();
        drawTex(c, cloudTex(), f, f, D - 2 * f, D - 2 * f, 0.07);
        // vệt giẻ lau loang (bụi phấn hạt)
        const dust = speck('dust', 128, 0.28, [255, 255, 255], 0.15, 0.7, 9);
        c.save(); c.strokeStyle = c.createPattern(dust, 'repeat'); c.lineCap = 'round';
        for (let i = 0; i < 9; i++) { c.globalAlpha = 0.12 + rnd(i, 21) * 0.14; c.lineWidth = D * (0.05 + rnd(i, 22) * 0.07); const cx = D * (0.15 + rnd(i, 23) * 0.7), cy = D * (0.15 + rnd(i, 24) * 0.7), R = D * (0.08 + rnd(i, 25) * 0.18), a = rnd(i, 26) * TAU; c.beginPath(); c.arc(cx, cy, R, a, a + 1.2 + rnd(i, 27) * 2.4); c.stroke(); }
        for (let i = 0; i < 4; i++) { c.globalAlpha = 0.1; c.lineWidth = D * 0.06; const y = D * (0.2 + i * 0.2 + rnd(i, 31) * 0.05); c.beginPath(); c.moveTo(f, y); c.bezierCurveTo(D * 0.3, y - D * 0.03, D * 0.6, y + D * 0.04, D - f, y - D * 0.01); c.stroke(); }
        c.restore();
        for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(230,245,235,${0.02 + rnd(i, 4) * 0.025})`; c.beginPath(); c.ellipse(f + rnd(i, 5) * (D - 2 * f), f + rnd(i, 6) * (D - 2 * f), D * (0.06 + rnd(i, 7) * 0.1), D * 0.03, rnd(i, 8) * 3, 0, TAU); c.fill(); }
        // bóng lõm sát khung
        c.fillStyle = lin(c, 0, f, 0, f + D * 0.03, [[0, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(f, f, D - 2 * f, D * 0.03);
        c.fillStyle = lin(c, f, 0, f + D * 0.025, 0, [[0, 'rgba(0,0,0,0.4)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(f, f, D * 0.025, D - 2 * f);
        c.restore();
        // nét phấn (vẽ lên lớp riêng rồi đục lỗ hạt cho ra chất phấn)
        const [tc, t] = mk(D, D);
        t.strokeStyle = '#eef6ee'; t.lineCap = 'round';
        for (let i = 0; i <= N; i++) {
          const p = G.m + i * G.u, five = i % 5 === 0; t.globalAlpha = five ? 0.75 : 0.5; t.lineWidth = Math.max(1.2, D / (five ? 380 : 560));
          for (const hor of [0, 1]) { t.beginPath(); const n = 30; for (let k = 0; k <= n; k++) { const q = G.m + (k / n) * (D - 2 * G.m), j = (rnd(i * 97 + k, hor + 3) - 0.5) * D * 0.0016; hor ? (k ? t.lineTo(q, p + j) : t.moveTo(q, p + j)) : (k ? t.lineTo(p + j, q) : t.moveTo(p + j, q)); } t.stroke(); }
        }
        t.globalAlpha = 1; t.fillStyle = '#f4faf2'; STARS.forEach(([a, b]) => { t.beginPath(); t.arc(G.cx(a), G.cy(b), D / 240, 0, TAU); t.fill(); });
        // chữ phấn mờ góc
        t.save(); t.globalAlpha = 0.3; t.translate(G.m + G.u * 0.25, G.m + G.u * 0.72); t.rotate(-0.05);
        t.font = `700 ${Math.round(G.u * 0.95)}px 'Chalkboard SE','Comic Sans MS','Bradley Hand',cursive`; t.textAlign = 'left'; t.textBaseline = 'middle'; t.fillText('CỜ CARO', 0, 0);
        t.lineWidth = Math.max(1.5, D / 500); t.beginPath(); t.moveTo(0, G.u * 0.55); t.quadraticCurveTo(G.u * 2, G.u * 0.7, G.u * 4.4, G.u * 0.45); t.stroke(); t.restore();
        t.save(); t.globalAlpha = 0.18; t.font = `600 ${Math.round(G.u * 0.6)}px 'Chalkboard SE','Comic Sans MS',cursive`; t.textAlign = 'right'; t.fillText('X : 3   O : 2', D - G.m - G.u * 0.3, D - G.m - G.u * 0.35); t.restore();
        t.globalCompositeOperation = 'destination-out'; patFill(t, speck('chalkholes', 96, 0.4, [0, 0, 0], 0.4, 1, 13), 0, 0, D, D, 0.75, 'destination-out', Math.max(1, D / 1000));
        c.drawImage(tc, 0, 0);
        // khung gỗ sồi + đinh
        plankFrame(c, D, f, woodTex('oak', 512, 192, 5, [[86, 52, 26], [128, 82, 42], [168, 116, 64], [196, 148, 92]], 16, [[0.3, 0.45, 0.025], [0.78, 0.6, 0.02]]), 3);
        c.strokeStyle = OL; c.lineWidth = lw * 1.4; rr(c, lw * 0.7, lw * 0.7, D - lw * 1.4, D - lw * 1.4, D * 0.012); c.stroke(); c.strokeRect(f, f, D - 2 * f, D - 2 * f);
        [[f * 0.5, f * 0.5], [D - f * 0.5, f * 0.5], [f * 0.5, D - f * 0.5], [D - f * 0.5, D - f * 0.5], [D / 2, f * 0.5], [f * 0.5, D / 2], [D - f * 0.5, D / 2]].forEach(([x, y]) => nail(c, x, y, f * 0.13));
        // máng phấn
        const tx0 = f * 0.5, tw = D - f, ty = D - f * 0.98, th = f * 0.42, fh = f * 0.5;
        c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(tx0, ty - f * 0.12, tw, f * 0.14);
        c.fillStyle = '#a06c3a'; rr(c, tx0, ty, tw, th + fh, f * 0.08); c.fill();
        c.save(); rr(c, tx0, ty, tw, th + fh, f * 0.08); c.clip();
        c.drawImage(woodTex('oak', 512, 192, 5, [[86, 52, 26], [128, 82, 42], [168, 116, 64], [196, 148, 92]], 16, [[0.3, 0.45, 0.025], [0.78, 0.6, 0.02]]), 0, 40, 512, 60, tx0, ty, tw, th + fh);
        c.fillStyle = 'rgba(255,230,190,0.18)'; c.fillRect(tx0, ty, tw, th);
        c.fillStyle = lin(c, 0, ty + th, 0, ty + th + fh, [[0, 'rgba(0,0,0,0.2)'], [1, 'rgba(0,0,0,0.5)']]); c.fillRect(tx0, ty + th, tw, fh);
        c.fillStyle = '#3d2614'; rr(c, tx0 + f * 0.25, ty + th * 0.22, tw - f * 0.5, th * 0.58, th * 0.25); c.fill();
        patFill(c, dust, tx0 + f * 0.25, ty + th * 0.22, tw - f * 0.5, th * 0.58, 0.55);
        c.restore();
        c.strokeStyle = OL; c.lineWidth = lw * 1.3; rr(c, tx0, ty, tw, th + fh, f * 0.08); c.stroke();
        c.strokeStyle = 'rgba(255,235,200,0.45)'; c.lineWidth = lw; c.beginPath(); c.moveTo(tx0 + f * 0.1, ty + lw); c.lineTo(tx0 + tw - f * 0.1, ty + lw); c.stroke();
        c.strokeStyle = 'rgba(20,8,2,0.5)'; c.beginPath(); c.moveTo(tx0 + f * 0.05, ty + th); c.lineTo(tx0 + tw - f * 0.05, ty + th); c.stroke();
        // viên phấn
        const chalk = (x, len, col, sh) => { const yy = ty + th * 0.18, hh = th * 0.6;
          c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, x + hh * 0.2, yy + hh * 0.3, len, hh, hh / 2); c.fill();
          c.fillStyle = lin(c, 0, yy, 0, yy + hh, [[0, '#ffffff'], [0.35, col], [1, sh]]); rr(c, x, yy, len, hh, hh / 2); c.fill();
          c.strokeStyle = 'rgba(40,30,20,0.6)'; c.lineWidth = lw; c.stroke();
          c.fillStyle = col; c.beginPath(); c.ellipse(x + len - hh * 0.3, yy + hh / 2, hh * 0.28, hh * 0.48, 0, 0, TAU); c.fill(); c.stroke();
          noise(c, x, yy, len, hh, 14, '#fff', 0.6, lw * 1.3, len | 0); };
        chalk(D * 0.16, D * 0.075, '#f2f0e6', '#b9b6aa'); chalk(D * 0.26, D * 0.06, '#ffe46a', '#c9a62a'); chalk(D * 0.345, D * 0.035, '#ff9fa0', '#c76064'); chalk(D * 0.4, D * 0.015, '#f2f0e6', '#b9b6aa');
        // giẻ lau vắt qua mép máng
        const ex = D * 0.66, ew = D * 0.15;
        c.save(); c.translate(ex, ty);
        const rag = () => { c.beginPath(); c.moveTo(0, th * 0.1); c.bezierCurveTo(ew * 0.2, -th * 0.5, ew * 0.55, th * 0.1, ew * 0.8, -th * 0.35); c.bezierCurveTo(ew * 0.95, -th * 0.3, ew * 1.05, th * 0.4, ew * 0.92, th + fh * 0.7); c.bezierCurveTo(ew * 0.7, th + fh * 1.1, ew * 0.55, th + fh * 0.6, ew * 0.35, th + fh * 0.95); c.bezierCurveTo(ew * 0.2, th + fh * 1.15, ew * 0.05, th + fh * 0.4, 0, th * 0.1); c.closePath(); };
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.translate(f * 0.08, f * 0.1); rag(); c.fill(); c.translate(-f * 0.08, -f * 0.1);
        c.fillStyle = lin(c, 0, -th * 0.4, ew, th + fh, [[0, '#9fb0bf'], [0.5, '#6f8496'], [1, '#4a5c6c']]); rag(); c.fill();
        c.save(); rag(); c.clip(); patFill(c, dust, -ew, -th, ew * 3, th * 4, 0.7);
        c.strokeStyle = 'rgba(30,40,55,0.55)'; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(ew * 0.3, 0); c.quadraticCurveTo(ew * 0.42, th * 0.8, ew * 0.38, th + fh * 0.6); c.moveTo(ew * 0.62, -th * 0.1); c.quadraticCurveTo(ew * 0.7, th, ew * 0.66, th + fh * 0.7); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(ew * 0.33, -th * 0.05); c.quadraticCurveTo(ew * 0.46, th * 0.7, ew * 0.42, th + fh * 0.5); c.stroke(); c.restore();
        c.strokeStyle = 'rgba(230,236,245,0.7)'; c.lineWidth = lw; c.setLineDash([lw * 3, lw * 2.5]); c.beginPath(); c.moveTo(ew * 0.06, th * 0.02); c.bezierCurveTo(ew * 0.22, -th * 0.38, ew * 0.55, th * 0.0, ew * 0.78, -th * 0.22); c.stroke(); c.setLineDash([]);
        c.strokeStyle = OL; c.lineWidth = lw * 1.3; rag(); c.stroke();
        c.strokeStyle = '#8a9cad'; c.lineWidth = lw; c.beginPath(); for (let k = 0; k < 14; k++) { const q = k / 13, x = lerp(ew * 0.38, ew * 0.9, q), y = th + fh * (0.9 + Math.sin(q * 6) * 0.12) - (q > 0.6 ? fh * 0.2 : 0); c.moveTo(x, y); c.lineTo(x + (rnd(k, 3) - 0.5) * lw * 4, y + fh * (0.15 + rnd(k, 4) * 0.2)); } c.stroke();
        c.restore();
      },
      piece(c, p, x, y, r, seed, prog) {
        const col = p === 1 ? '#f6f8f2' : '#ffe36a', pr = prog == null ? 1 : prog, w = (k) => (rnd(seed, k) - 0.5) * r * 0.14;
        c.fillStyle = rad(c, x, y, 0, r * 1.05, [[0, p === 1 ? 'rgba(255,255,255,0.13)' : 'rgba(255,230,100,0.13)'], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.arc(x, y, r * 1.05, 0, TAU); c.fill();
        c.save(); c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = r * 0.34;
        if (p === 1) {
          const s1 = Math.min(1, pr * 2), s2 = Math.max(0, pr * 2 - 1);
          if (s1 > 0) strokePts(c, curvePts(x - r * 0.68 + w(1), y - r * 0.68 + w(2), x + w(5), y + w(6), x + r * 0.68 + w(3), y + r * 0.7 + w(4), s1, 10), 0, 10);
          if (s2 > 0) strokePts(c, curvePts(x + r * 0.68 + w(7), y - r * 0.68 + w(8), x + w(9), y + w(10), x - r * 0.7 + w(11), y + r * 0.68 + w(12), s2, 10), 0, 10);
        } else { c.beginPath(); c.ellipse(x, y, r * 0.64, r * 0.6, w(3), -Math.PI / 2, -Math.PI / 2 + TAU * 1.05 * pr); c.stroke(); }
        c.restore();
        // chất phấn: đục lỗ hạt + mép nét sần
        patFill(c, speck('chalkp', 64, 0.35, [0, 0, 0], 0.5, 1, 17 + (seed % 3)), x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4, 0.85, 'destination-out', Math.max(1, r / 18));
        // hạt phấn rơi
        for (let i = 0; i < 7; i++) { c.fillStyle = col; c.globalAlpha = 0.35 + rnd(seed, i + 40) * 0.4; const s = r * (0.04 + rnd(seed, i + 50) * 0.05); c.fillRect(x + (rnd(seed, i + 60) - 0.5) * r * 1.4, y + r * (0.75 + rnd(seed, i + 70) * 0.4), s, s); }
        c.globalAlpha = 1;
      },
    },

    /* ====================================================== Bàn nhựa vỉa hè */
    b_via_he: {
      name: 'Bàn Nhựa Vỉa Hè', margin: 0.06, win: '#ffffff', mark: { 1: '#ffe066', 2: '#c8ffb0' },
      board(c, G) {
        const D = G.D, m = G.m, R = D * 0.05, lw = Math.max(1, D / 900);
        c.fillStyle = '#4a0604'; rr(c, 0, 0, D, D, R); c.fill();
        // gờ viền đúc
        c.fillStyle = lin(c, 0, 0, D, D, [[0, '#ff7a64'], [0.25, '#ec3b2c'], [0.7, '#c8241a'], [1, '#8e120c']]); rr(c, lw * 1.5, lw * 1.5, D - lw * 3, D - lw * 3, R); c.fill();
        c.strokeStyle = 'rgba(255,215,200,0.75)'; c.lineWidth = D * 0.004; c.beginPath(); c.moveTo(D * 0.03, D * 0.6); c.lineTo(D * 0.03, R); c.arcTo(D * 0.03, D * 0.03, R, D * 0.03, R * 0.6); c.lineTo(D * 0.6, D * 0.03); c.stroke();
        const ins = m * 0.42;
        c.fillStyle = 'rgba(90,0,0,0.6)'; rr(c, ins - lw, ins - lw, D - 2 * ins + 2 * lw, D - 2 * ins + 2 * lw, R * 0.7); c.fill();
        c.fillStyle = rad(c, D * 0.35, D * 0.3, D * 0.05, D * 0.85, [[0, '#ea3a2c'], [0.6, '#d02a1f'], [1, '#a91910']]); rr(c, ins, ins, D - 2 * ins, D - 2 * ins, R * 0.7); c.fill();
        c.save(); rr(c, ins, ins, D - 2 * ins, D - 2 * ins, R * 0.7); c.clip();
        // da cam nhựa đúc (hạt sần)
        patFill(c, speck('peelL', 64, 0.3, [255, 200, 190], 0.05, 0.16, 5), ins, ins, D, D, 1, null, Math.max(1, D / 700));
        patFill(c, speck('peelD', 64, 0.3, [90, 0, 0], 0.05, 0.18, 6), ins, ins, D, D, 1, null, Math.max(1, D / 700));
        // gân đúc nổi: vòng vuông bo + hoa văn tâm
        const ribs = (k) => () => { const e = ins + m * (0.12 + k * 0.14); rr(c, e, e, D - 2 * e, D - 2 * e, R * (0.6 - k * 0.1)); };
        for (let k = 0; k < 2; k++) relief(c, ribs(k), Math.max(1.5, D / 380), 'rgba(255,190,175,0.55)', 'rgba(80,0,0,0.5)', '#d52b20', Math.max(1, D / 900));
        const cx = D / 2;
        for (let k = 0; k < 3; k++) relief(c, () => { c.beginPath(); c.arc(cx, cx, D * (0.11 + k * 0.075), 0, TAU); }, Math.max(1.5, D / 420), 'rgba(255,190,175,0.4)', 'rgba(80,0,0,0.38)', null, Math.max(1, D / 900));
        for (let k = 0; k < 12; k++) relief(c, () => { const a = (k / 12) * TAU; c.beginPath(); c.ellipse(cx + Math.cos(a) * D * 0.06, cx + Math.sin(a) * D * 0.06, D * 0.05, D * 0.018, a, 0, TAU); }, Math.max(1.2, D / 600), 'rgba(255,190,175,0.35)', 'rgba(80,0,0,0.32)', null, Math.max(1, D / 1000));
        // gân chéo mảnh khắp mặt
        c.strokeStyle = 'rgba(120,6,0,0.12)'; c.lineWidth = Math.max(1, D / 1100); c.beginPath(); for (let k = -D; k < D * 2; k += G.u * 0.5) { c.moveTo(k, 0); c.lineTo(k - D, D); } c.stroke();
        // ánh bóng nhựa
        c.fillStyle = lin(c, 0, 0, D, D, [[0, 'rgba(255,255,255,0.20)'], [0.3, 'rgba(255,255,255,0.03)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.12)']]); c.fillRect(0, 0, D, D);
        c.restore();
        // lưới sơn trắng (có bóng dày sơn)
        c.save(); c.translate(lw, lw * 1.2); gridLines(c, G, 'rgba(90,0,0,0.35)', Math.max(1.2, D / 560), 'rgba(90,0,0,0.4)', 5); c.restore();
        gridLines(c, G, 'rgba(255,244,240,0.72)', Math.max(1.2, D / 560), 'rgba(255,255,255,0.95)', 5);
        starPts(c, G, '#ffffff', D / 230);
        // vệt nước: vòng đáy ly + giọt
        const ring = (x, y, R2, a0, a1) => { c.lineCap = 'round'; c.strokeStyle = 'rgba(110,0,0,0.3)'; c.lineWidth = D * 0.007; c.beginPath(); c.arc(x + lw, y + lw, R2, a0, a1); c.stroke(); c.strokeStyle = 'rgba(255,210,200,0.45)'; c.lineWidth = D * 0.003; c.beginPath(); c.arc(x, y, R2, a0, a1); c.stroke(); };
        ring(D * 0.24, D * 0.76, D * 0.068, 0.5, 5.6); ring(D * 0.265, D * 0.745, D * 0.066, 2.6, 4.2);
        const drop = (x, y, s, k) => { c.fillStyle = 'rgba(100,0,0,0.3)'; c.beginPath(); c.ellipse(x + s * 0.25, y + s * 0.3, s, s * 0.8, k, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,120,100,0.35)'; c.beginPath(); c.ellipse(x, y, s, s * 0.8, k, 0, TAU); c.fill(); c.strokeStyle = 'rgba(120,0,0,0.45)'; c.lineWidth = lw; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(x - s * 0.35, y - s * 0.3, s * 0.22, 0, TAU); c.fill(); };
        for (let i = 0; i < 9; i++) drop(D * (0.72 + rnd(i, 81) * 0.2), D * (0.1 + rnd(i, 82) * 0.22), D * (0.004 + rnd(i, 83) * 0.007), rnd(i, 84) * 3);
        // vũng nước cạnh ly
        // ly trà đá đặt mép (cắt góc)
        c.save(); rr(c, 0, 0, D, D, R); c.clip();
        const gx = D - m * 0.32, gy = m * 0.3, gR = m * 1.2;
        c.fillStyle = 'rgba(70,0,0,0.42)'; c.beginPath(); c.arc(gx - gR * 0.22, gy + gR * 0.32, gR * 1.02, 0, TAU); c.fill();
        c.fillStyle = rad(c, gx - gR * 0.3, gy + gR * 0.55, 0, gR * 0.9, [[0, 'rgba(255,190,80,0.55)'], [1, 'rgba(255,150,40,0)']]); c.beginPath(); c.arc(gx - gR * 0.3, gy + gR * 0.55, gR * 0.9, 0, TAU); c.fill();
        c.fillStyle = OL; c.beginPath(); c.arc(gx, gy, gR, 0, TAU); c.fill();
        c.fillStyle = 'rgba(235,245,240,0.9)'; c.beginPath(); c.arc(gx, gy, gR - lw * 1.5, 0, TAU); c.fill();
        c.fillStyle = rad(c, gx + gR * 0.1, gy + gR * 0.15, gR * 0.1, gR * 0.9, [[0, '#f2b45a'], [0.6, '#c87424'], [1, '#7e3c10']]); c.beginPath(); c.arc(gx, gy, gR * 0.87, 0, TAU); c.fill();
        c.save(); c.beginPath(); c.arc(gx, gy, gR * 0.87, 0, TAU); c.clip();
        [[-0.4, 0.3, 0.32, 0.4], [0.05, 0.5, 0.3, -0.3], [-0.55, -0.15, 0.28, 0.9], [-0.15, -0.05, 0.3, 0.1]].forEach(([dx, dy, s, a], k) => {
          c.save(); c.translate(gx + dx * gR, gy + dy * gR); c.rotate(a); const S = s * gR;
          c.fillStyle = 'rgba(120,50,10,0.45)'; rr(c, -S / 2 + S * 0.12, -S / 2 + S * 0.15, S, S, S * 0.25); c.fill();
          c.fillStyle = 'rgba(255,240,215,0.78)'; rr(c, -S / 2, -S / 2, S, S, S * 0.25); c.fill(); c.strokeStyle = 'rgba(160,80,20,0.6)'; c.lineWidth = lw; c.stroke();
          c.fillStyle = 'rgba(255,255,255,0.9)'; rr(c, -S * 0.38, -S * 0.38, S * 0.45, S * 0.16, S * 0.08); c.fill();
          c.fillStyle = 'rgba(240,170,90,0.4)'; rr(c, -S * 0.1, -S * 0.05, S * 0.45, S * 0.4, S * 0.15); c.fill(); c.restore(); void k; });
        for (let i = 0; i < 7; i++) { c.strokeStyle = 'rgba(255,240,210,0.7)'; c.lineWidth = lw; c.beginPath(); c.arc(gx + (rnd(i, 91) - 0.5) * gR * 1.2, gy + (rnd(i, 92) - 0.2) * gR, gR * (0.02 + rnd(i, 93) * 0.03), 0, TAU); c.stroke(); }
        c.restore();
        const sw = gR * 0.13, straw = () => { c.beginPath(); c.moveTo(gx + gR * 0.15, gy + gR * 0.2); c.lineTo(gx - gR * 2.3, gy - gR * 0.32); };
        c.lineCap = 'round'; c.strokeStyle = 'rgba(60,0,0,0.35)'; c.lineWidth = sw; c.save(); c.translate(sw * 0.5, sw * 1.0); straw(); c.stroke(); c.restore();
        c.strokeStyle = OL; c.lineWidth = sw + lw * 2; straw(); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = sw; straw(); c.stroke();
        c.strokeStyle = '#2fb06a'; c.setLineDash([sw * 0.7, sw * 0.7]); straw(); c.stroke(); c.setLineDash([]);
        c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = sw * 0.25; c.save(); c.translate(-sw * 0.2, -sw * 0.2); straw(); c.stroke(); c.restore();
        c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = gR * 0.06; c.lineCap = 'round'; c.beginPath(); c.arc(gx, gy, gR * 0.93, Math.PI * 0.95, Math.PI * 1.45); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = gR * 0.03; c.beginPath(); c.arc(gx, gy, gR * 0.8, Math.PI * 1.0, Math.PI * 1.3); c.stroke();
        for (let i = 0; i < 16; i++) { const a = Math.PI * 0.5 + rnd(i, 95) * Math.PI, rr2 = gR * (0.96 + rnd(i, 96) * 0.06), s = gR * (0.025 + rnd(i, 97) * 0.03), x = gx + Math.cos(a) * rr2, y = gy + Math.sin(a) * rr2; c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(x - s * 0.3, y - s * 0.3, s * 0.35, 0, TAU); c.fill(); }
        c.restore();
      },
      piece(c, p, x, y, r, seed) {
        contact(c, x, y, r, 0.55, 0.12, 0.22, 1.08, 1.0);
        const teeth = 21, L = -Math.PI * 0.75;
        // váy nắp răng cưa: mỗi răng 2 mặt sáng/tối theo hướng sáng trên-trái
        c.fillStyle = OL; c.beginPath(); for (let i = 0; i <= teeth * 2; i++) { const a = (i / (teeth * 2)) * TAU, q = i % 2 ? r * 0.9 : r * 1.02; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill();
        const met = p === 1 ? ['#fff3b8', '#e2ae2e', '#9a6410', '#5a3a08'] : ['#ffffff', '#c8d2d6', '#7d8a90', '#3c474c'];
        for (let i = 0; i < teeth * 2; i++) {
          const a0 = (i / (teeth * 2)) * TAU, a1 = ((i + 1) / (teeth * 2)) * TAU, am = (a0 + a1) / 2, lit = Math.cos(am - L) * (i % 2 ? 0.7 : 1);
          c.fillStyle = lit > 0.55 ? met[0] : lit > 0 ? met[1] : lit > -0.55 ? met[2] : met[3];
          c.beginPath(); c.moveTo(x + Math.cos(a0) * r * 0.78, y + Math.sin(a0) * r * 0.78); c.lineTo(x + Math.cos(a0) * r * (i % 2 ? 0.95 : 0.86), y + Math.sin(a0) * r * (i % 2 ? 0.95 : 0.86)); c.lineTo(x + Math.cos(a1) * r * (i % 2 ? 0.86 : 0.95), y + Math.sin(a1) * r * (i % 2 ? 0.86 : 0.95)); c.lineTo(x + Math.cos(a1) * r * 0.78, y + Math.sin(a1) * r * 0.78); c.closePath(); c.fill();
        }
        // mặt nắp in
        c.fillStyle = OL; c.beginPath(); c.arc(x, y, r * 0.8, 0, TAU); c.fill();
        const face = p === 1 ? ['#ff6a56', '#d4261c', '#8a0c08'] : ['#5ee08a', '#1d9a46', '#0a5424'];
        c.fillStyle = rad(c, x - r * 0.3, y - r * 0.35, r * 0.05, r * 0.85, [[0, face[0]], [0.55, face[1]], [1, face[2]]]); c.beginPath(); c.arc(x, y, r * 0.76, 0, TAU); c.fill();
        c.strokeStyle = p === 1 ? '#ffe28a' : '#ffffff'; c.lineWidth = r * 0.045; c.beginPath(); c.arc(x, y, r * 0.66, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y, r * 0.48, 0, TAU); c.stroke();
        c.fillStyle = p === 1 ? '#ffe28a' : '#ffffff'; c.font = `800 ${Math.max(4, r * 0.15)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const txt = p === 1 ? '★ TRÀ ĐÁ ★ SÀI GÒN ' : '★ SINH TỐ ★ SÀI GÒN ';
        for (let i = 0; i < txt.length; i++) { const a = -Math.PI / 2 + (i / txt.length) * TAU; c.save(); c.translate(x + Math.cos(a) * r * 0.57, y + Math.sin(a) * r * 0.57); c.rotate(a + Math.PI / 2); c.fillText(txt[i], 0, 0); c.restore(); }
        glyph(c, p, x, y, r * 0.27, r * 0.15, '#ffffff', 'rgba(60,0,0,0.75)');
        // ánh kim trên mặt
        c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(x - r * 0.32, y - r * 0.42, r * 0.3, r * 0.12, -0.6, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(x - r * 0.5, y - r * 0.5, r * 0.06, 0, TAU); c.fill();
        void seed;
      },
    },

    /* ====================================================== Bàn phím cơ */
    b_ban_phim: {
      name: 'Bàn Phím Cơ', margin: 0.06, win: 'rgb', mark: { 1: '#ff5a4a', 2: '#56b8ff' }, anim: true,
      board(c, G) {
        const D = G.D, m = G.m, lw = Math.max(1, D / 900), R = D * 0.035;
        c.fillStyle = '#16181c'; rr(c, 0, 0, D, D, R); c.fill();
        // vỏ nhôm phay xước
        c.fillStyle = lin(c, 0, 0, D * 0.3, D, [[0, '#e4e8ee'], [0.45, '#b4bac3'], [1, '#868c96']]); rr(c, lw * 1.5, lw * 1.5, D - lw * 3, D - lw * 3, R); c.fill();
        c.save(); rr(c, lw * 1.5, lw * 1.5, D - lw * 3, D - lw * 3, R); c.clip();
        [['rgba(255,255,255,0.22)', 0], ['rgba(40,45,55,0.14)', 1], ['rgba(255,255,255,0.1)', 2]].forEach(([col, k]) => { c.strokeStyle = col; c.lineWidth = Math.max(0.6, D / 2400); c.beginPath(); for (let i = 0; i < D * 0.7; i++) { const y = rnd(i, 11 + k) * D, x = rnd(i, 14 + k) * D; c.moveTo(x - D * 0.3, y); c.lineTo(x + D * (0.1 + rnd(i, 17 + k) * 0.5), y); } c.stroke(); });
        c.fillStyle = lin(c, 0, 0, D, D, [[0, 'rgba(255,255,255,0)'], [0.42, 'rgba(255,255,255,0.0)'], [0.5, 'rgba(255,255,255,0.22)'], [0.58, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.1)']]); c.fillRect(0, 0, D, D);
        c.restore();
        // vát kim cương sáng ở mép
        c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = D * 0.003; rr(c, D * 0.006, D * 0.006, D - D * 0.012, D - D * 0.012, R * 0.85); c.stroke();
        // hốc plate
        const e = m * 0.55, pw = D - 2 * e;
        c.fillStyle = '#5b616b'; rr(c, e - D * 0.004, e - D * 0.004, pw + D * 0.008, pw + D * 0.008, D * 0.02); c.fill();
        c.fillStyle = '#08080c'; rr(c, e, e, pw, pw, D * 0.016); c.fill();
        // ánh RGB tĩnh dưới phím (lớp động thêm sóng màu chạy)
        c.save(); rr(c, e, e, pw, pw, D * 0.016); c.clip();
        c.globalAlpha = 0.32; c.fillStyle = lin(c, e, e, D - e, D - e, [[0, '#ff3a6a'], [0.2, '#ff9a2a'], [0.4, '#f4ff3a'], [0.6, '#2affb0'], [0.8, '#3a8aff'], [1, '#c43aff']]); c.fillRect(e, e, pw, pw);
        c.globalAlpha = 1; c.fillStyle = rad(c, D / 2, D / 2, D * 0.1, D * 0.7, [[0, 'rgba(0,0,0,0.35)'], [1, 'rgba(0,0,0,0.6)']]); c.fillRect(e, e, pw, pw);
        c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(e, e, pw, D * 0.006);
        c.restore();
        // sprite keycap rồi rải 225 phím
        const s = G.u * 0.88, pad = (G.u - s) / 2;
        const cap = (body, top, top2) => { const [kc, k] = mk(Math.ceil(s + 4), Math.ceil(s + 4)); k.translate(2, 2);
          k.fillStyle = '#030305'; rr(k, -1, -0.5, s + 2, s + 2, s * 0.17); k.fill();
          k.fillStyle = lin(k, 0, 0, 0, s, body); rr(k, 0, 0, s, s, s * 0.16); k.fill();
          k.fillStyle = lin(k, 0, 0, s, 0, [[0, 'rgba(255,255,255,0.10)'], [0.15, 'rgba(255,255,255,0)'], [0.85, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.25)']]); rr(k, 0, 0, s, s, s * 0.16); k.fill();
          const tx = s * 0.13, ty = s * 0.06, tw = s * 0.74, th = s * 0.7;
          k.fillStyle = 'rgba(0,0,0,0.45)'; rr(k, tx - 0.5, ty + 0.5, tw + 1, th + 1, s * 0.13); k.fill();
          k.fillStyle = lin(k, 0, ty, 0, ty + th, top); rr(k, tx, ty, tw, th, s * 0.12); k.fill();
          k.fillStyle = rad(k, tx + tw / 2, ty + th * 0.85, tw * 0.05, tw * 0.75, [[0, top2 || 'rgba(255,255,255,0.10)'], [0.7, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.12)']]); rr(k, tx, ty, tw, th, s * 0.12); k.fill();
          k.strokeStyle = 'rgba(255,255,255,0.2)'; k.lineWidth = Math.max(0.8, s / 40); k.beginPath(); k.moveTo(tx + s * 0.1, ty + 0.8); k.lineTo(tx + tw - s * 0.1, ty + 0.8); k.stroke();
          return kc; };
        const dark = cap([[0, '#3d3e49'], [1, '#1b1c23']], [[0, '#4d4e5b'], [1, '#393a46']]);
        const acc = cap([[0, '#f08a3c'], [1, '#9a3e10']], [[0, '#ffae5c'], [1, '#e8742a']], 'rgba(255,240,200,0.25)');
        const legends = 'QWERTYUIOPASDFGHJKLZXCVBNM1234567890';
        c.font = `600 ${Math.max(5, Math.round(s * 0.19))}px system-ui,sans-serif`; c.textAlign = 'left'; c.textBaseline = 'top';
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const x = G.m + i * G.u + pad, y = G.m + j * G.u + pad, star = STARS.some(([a, b]) => a === i && b === j);
          c.drawImage(star ? acc : dark, x - 2, y - 2);
          c.fillStyle = star ? 'rgba(80,25,0,0.6)' : 'rgba(190,200,225,0.42)'; c.fillText(legends[(i * 7 + j * 11) % legends.length], x + s * 0.22, y + s * 0.12);
          if (star) { c.fillStyle = 'rgba(80,25,0,0.55)'; rr(c, x + s * 0.38, y + s * 0.6, s * 0.24, s * 0.05, s * 0.025); c.fill(); }
        }
        // ốc lục giác 4 góc vỏ
        [[e * 0.5, e * 0.5], [D - e * 0.5, e * 0.5], [e * 0.5, D - e * 0.5], [D - e * 0.5, D - e * 0.5]].forEach(([x, y]) => { const r = e * 0.26; c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(x + r * 0.2, y + r * 0.3, r * 1.1, 0, TAU); c.fill(); c.fillStyle = rad(c, x - r * 0.3, y - r * 0.3, 0, r * 1.2, [[0, '#ffffff'], [0.5, '#9aa0aa'], [1, '#4b5058']]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#2a2d33'; c.lineWidth = lw; c.stroke(); c.fillStyle = '#25282e'; poly(c, Array.from({ length: 6 }, (_, k) => [x + Math.cos(k * TAU / 6) * r * 0.45, y + Math.sin(k * TAU / 6) * r * 0.45])); c.fill(); });
        // cáp bện + đầu aviator cắm cạnh trên
        const px = D * 0.8, cw = e * 0.42;
        c.fillStyle = '#1b1d22'; rr(c, px - e * 0.45, 0, e * 0.9, e * 0.32, e * 0.08); c.fill();
        const cable = () => { c.beginPath(); c.moveTo(px, e * 0.1); c.bezierCurveTo(px, -e * 0.4, px + e * 2.4, e * 0.9, D + e, -e * 0.2); };
        c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = cw * 1.2; c.save(); c.translate(cw * 0.3, cw * 0.5); cable(); c.stroke(); c.restore();
        c.strokeStyle = '#120a20'; c.lineWidth = cw + lw * 2.5; cable(); c.stroke();
        c.strokeStyle = '#7b4dff'; c.lineWidth = cw; cable(); c.stroke();
        c.strokeStyle = '#b89cff'; c.setLineDash([cw * 0.3, cw * 0.35]); c.lineWidth = cw * 0.55; cable(); c.stroke(); c.setLineDash([]);
        c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = cw * 0.18; c.save(); c.translate(-cw * 0.15, -cw * 0.15); cable(); c.stroke(); c.restore();
        c.fillStyle = '#0d0e11'; rr(c, px - cw * 0.85, -e * 0.2, cw * 1.7, e * 0.62, cw * 0.3); c.fill();
        c.fillStyle = lin(c, px - cw * 0.8, 0, px + cw * 0.8, 0, [[0, '#7d838d'], [0.4, '#ffffff'], [0.6, '#c9ced6'], [1, '#5b616b']]); rr(c, px - cw * 0.75, -e * 0.2, cw * 1.5, e * 0.56, cw * 0.25); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = lw; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(px - cw * 0.75, -e * 0.2 + k * e * 0.13); c.lineTo(px + cw * 0.75, -e * 0.2 + k * e * 0.13); c.stroke(); }
        c.strokeStyle = '#0c0d10'; c.lineWidth = lw * 1.4; rr(c, lw * 0.7, lw * 0.7, D - lw * 1.4, D - lw * 1.4, R); c.stroke();
      },
      overlay(c, G, t) {
        const D = G.D, m = G.m, e = m * 0.55, pw = D - 2 * e;
        // sóng RGB chạy qua khe phím: mặt nạ khe (độ phân giải 1/3) dựng 1 lần theo D
        const sk = SKINS.b_ban_phim;
        if (!sk._gm || sk._gm.D !== D) {
          const L = Math.max(64, Math.round(D / 3)), k = L / D, [mc, mx] = mk(L, L), [tc] = mk(L, L);
          mx.fillStyle = '#fff'; rr(mx, e * k, e * k, pw * k, pw * k, D * 0.016 * k); mx.fill();
          mx.globalCompositeOperation = 'destination-out'; const s = G.u * 0.84;
          for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) mx.fillRect((G.m + i * G.u + (G.u - s) / 2) * k, (G.m + j * G.u + (G.u - s) / 2) * k, s * k, s * k);
          sk._gm = { D, L, mc, tc };
        }
        const { L, mc, tc } = sk._gm, tx = tc.getContext('2d'), h = (t / 14) % 360;
        tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, L, L);
        const g = tx.createLinearGradient(0, 0, L, L); for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, `hsl(${(h + k * 60) % 360},100%,62%)`);
        tx.fillStyle = g; tx.fillRect(0, 0, L, L); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mc, 0, 0);
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.42; c.imageSmoothingEnabled = true; c.drawImage(tc, 0, 0, D, D);
        // dải LED viền trong
        const w = Math.max(2, m * 0.12), seg = 40;
        c.globalAlpha = 0.6;
        for (let k = 0; k < seg * 4; k++) {
          const side = Math.floor(k / seg), q = (k % seg) / seg, hh = ((k / (seg * 4)) * 360 + t / 12) % 360;
          c.fillStyle = `hsl(${hh},100%,60%)`;
          const sx = side === 0 ? e + q * pw : side === 1 ? D - e - w : side === 2 ? D - e - q * pw : e;
          const sy = side === 0 ? e : side === 1 ? e + q * pw : side === 2 ? D - e - w : D - e - q * pw;
          c.fillRect(sx, sy, side % 2 ? w : pw / seg + 1, side % 2 ? pw / seg + 1 : w);
        }
        c.restore();
      },
      piece(c, p, x, y, r) {
        const s = r * 2.2, x0 = x - s / 2, y0 = y - s / 2;
        const body = p === 1 ? [[0, '#ff7a68'], [1, '#8e140c']] : [[0, '#7cc8ff'], [1, '#0f3f86']];
        const top = p === 1 ? [[0, '#ff8f7c'], [1, '#e2382a']] : [[0, '#8ad2ff'], [1, '#2f7ad8']];
        c.fillStyle = 'rgba(0,0,0,0.55)'; rr(c, x0 + s * 0.04, y0 + s * 0.1, s, s, s * 0.17); c.fill();
        c.fillStyle = '#07070a'; rr(c, x0 - 1, y0 - 1, s + 2, s + 2, s * 0.18); c.fill();
        c.fillStyle = lin(c, 0, y0, 0, y0 + s, body); rr(c, x0, y0, s, s, s * 0.16); c.fill();
        c.fillStyle = lin(c, x0, 0, x0 + s, 0, [[0, 'rgba(255,255,255,0.18)'], [0.15, 'rgba(255,255,255,0)'], [0.85, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.25)']]); rr(c, x0, y0, s, s, s * 0.16); c.fill();
        const tx = x0 + s * 0.13, ty = y0 + s * 0.06, tw = s * 0.74, th = s * 0.7;
        c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, tx - 0.5, ty + 0.5, tw + 1, th + 1, s * 0.13); c.fill();
        c.fillStyle = lin(c, 0, ty, 0, ty + th, top); rr(c, tx, ty, tw, th, s * 0.12); c.fill();
        c.fillStyle = rad(c, tx + tw / 2, ty + th * 0.9, tw * 0.05, tw * 0.75, [[0, 'rgba(255,255,255,0.28)'], [0.7, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.15)']]); rr(c, tx, ty, tw, th, s * 0.12); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); c.moveTo(tx + s * 0.08, ty + 1); c.lineTo(tx + tw - s * 0.08, ty + 1); c.stroke();
        // legend xuyên sáng
        const gy = ty + th * 0.5, col = p === 1 ? '255,220,200' : '210,240,255';
        c.save(); c.lineCap = 'round'; c.strokeStyle = `rgba(${col},0.35)`; c.lineWidth = r * 0.4; glyphPath(c, p, x, gy, r * 0.36); c.stroke(); c.restore();
        glyph(c, p, x, gy, r * 0.36, r * 0.17, '#fffaf2', p === 1 ? 'rgba(90,10,5,0.7)' : 'rgba(5,30,80,0.7)');
      },
    },

    /* ====================================================== Màn CRT */
    b_man_crt: {
      name: 'Tivi Cổ 2005', margin: 0.085, win: '#c8ffd2', mark: { 1: '#c8ffd2', 2: '#cdeaff' },
      board(c, G) {
        const D = G.D, m = G.m, b = m * 0.75, lw = Math.max(1, D / 900), SR = D * 0.06;
        c.fillStyle = '#3a3222'; rr(c, 0, 0, D, D, D * 0.05); c.fill();
        c.fillStyle = lin(c, 0, 0, D * 0.4, D, [[0, '#f3ead2'], [0.5, '#ddd0ab'], [1, '#c1b088']]); rr(c, lw * 1.5, lw * 1.5, D - lw * 3, D - lw * 3, D * 0.05); c.fill();
        c.save(); rr(c, lw * 1.5, lw * 1.5, D - lw * 3, D - lw * 3, D * 0.05); c.clip();
        drawTex(c, tintCloud('yellowing', [196, 160, 70], 51, 3, 0.35, 1.1), 0, 0, D, D, 0.55);
        patFill(c, speck('plast', 64, 0.12, [90, 70, 40], 0.1, 0.35, 8), 0, 0, D, D, 1, null, Math.max(1, D / 800));
        c.restore();
        c.strokeStyle = 'rgba(255,252,240,0.9)'; c.lineWidth = D * 0.004; c.beginPath(); c.moveTo(D * 0.012, D * 0.7); c.lineTo(D * 0.012, D * 0.06); c.quadraticCurveTo(D * 0.012, D * 0.012, D * 0.06, D * 0.012); c.lineTo(D * 0.7, D * 0.012); c.stroke();
        c.strokeStyle = 'rgba(90,70,30,0.45)'; c.beginPath(); c.moveTo(D * 0.988, D * 0.3); c.lineTo(D * 0.988, D * 0.94); c.quadraticCurveTo(D * 0.988, D * 0.988, D * 0.94, D * 0.988); c.lineTo(D * 0.3, D * 0.988); c.stroke();
        // khe tản nhiệt cạnh trên
        const nV = 22, vw = (D * 0.62) / nV;
        for (let i = 0; i < nV; i++) { const x = D * 0.19 + i * vw, y = b * 0.22, h = b * 0.36; c.fillStyle = 'rgba(255,255,255,0.7)'; rr(c, x, y + lw, vw * 0.55, h, vw * 0.27); c.fill(); c.fillStyle = '#4a4030'; rr(c, x, y, vw * 0.55, h, vw * 0.27); c.fill(); c.fillStyle = '#211b12'; rr(c, x + vw * 0.08, y + h * 0.15, vw * 0.4, h * 0.55, vw * 0.2); c.fill(); }
        // vành lõm quanh màn
        c.fillStyle = lin(c, 0, b * 0.65, 0, D - b * 0.65, [[0, '#6f6248'], [0.05, '#9d8f6c'], [0.95, '#d6c9a2'], [1, '#efe4c4']]); rr(c, b * 0.62, b * 0.62, D - b * 1.24, D - b * 1.24, SR * 1.12); c.fill();
        c.strokeStyle = 'rgba(60,48,28,0.6)'; c.lineWidth = lw; c.stroke();
        c.fillStyle = '#0d0f0b'; rr(c, b * 0.9, b * 0.9, D - b * 1.8, D - b * 1.8, SR * 1.03); c.fill();
        // màn hình phosphor
        c.save(); rr(c, b, b, D - 2 * b, D - 2 * b, SR); c.clip();
        c.fillStyle = rad(c, D * 0.5, D * 0.48, D * 0.05, D * 0.72, [[0, '#164a2a'], [0.6, '#0b2a17'], [1, '#030b05']]); c.fillRect(0, 0, D, D);
        drawTex(c, tintCloud('crtcloud', [60, 220, 110], 61, 4, 0.3, 1.4), 0, 0, D, D, 0.12, 'lighter');
        c.globalCompositeOperation = 'lighter';
        gridLines(c, G, 'rgba(60,220,100,0.07)', Math.max(3, D / 190), 'rgba(90,255,130,0.1)', 5);
        gridLines(c, G, 'rgba(60,210,100,0.32)', Math.max(1, D / 700), 'rgba(110,255,150,0.55)', 5);
        STARS.forEach(([a, bb]) => { c.fillStyle = rad(c, G.cx(a), G.cy(bb), 0, D / 70, [[0, 'rgba(150,255,170,0.9)'], [0.25, 'rgba(90,255,130,0.35)'], [1, 'rgba(60,220,100,0)']]); c.fillRect(G.cx(a) - D / 70, G.cy(bb) - D / 70, D / 35, D / 35); });
        // chữ terminal ở lề màn
        const fs = Math.max(6, Math.round((m - b) * 0.62)); c.font = `600 ${fs}px ui-monospace,Menlo,Consolas,monospace`; c.textBaseline = 'middle'; c.textAlign = 'left';
        c.fillStyle = 'rgba(120,255,150,0.7)'; c.fillText('C:\\CARO> run caro.exe /15x15', b + SR * 0.55, (b + m) / 2 + lw);
        c.textAlign = 'right'; c.fillStyle = 'rgba(120,255,150,0.45)'; c.fillText('READY_', D - b - SR * 0.55, D - (b + m) / 2);
        c.globalCompositeOperation = 'source-over';
        // nhiễu + scanline + lưới điểm phosphor
        patFill(c, speck('static', 96, 0.5, [200, 255, 210], 0.02, 0.12, 21), b, b, D - 2 * b, D - 2 * b, 1, 'lighter', Math.max(1, D / 1000));
        const [sl, sx] = mk(1, 3); sx.fillStyle = 'rgba(0,0,0,0.42)'; sx.fillRect(0, 2, 1, 1); patFill(c, sl, 0, 0, D, D, 1, null, Math.max(1, D / 900));
        const [ap, ax] = mk(3, 1); ax.fillStyle = 'rgba(255,0,0,0.05)'; ax.fillRect(0, 0, 1, 1); ax.fillStyle = 'rgba(0,255,0,0.05)'; ax.fillRect(1, 0, 1, 1); ax.fillStyle = 'rgba(0,0,255,0.06)'; ax.fillRect(2, 0, 1, 1); patFill(c, ap, 0, 0, D, D, 1, 'lighter');
        // kính cong: tối bốn góc + phản chiếu khung cửa sổ + vệt sáng cong
        c.fillStyle = rad(c, D / 2, D / 2, D * 0.3, D * 0.72, [[0, 'rgba(0,0,0,0)'], [0.7, 'rgba(0,0,0,0.3)'], [1, 'rgba(0,0,0,0.75)']]); c.fillRect(0, 0, D, D);
        c.save(); c.translate(D * 0.2, D * 0.16); c.transform(1, 0.08, -0.18, 1, 0, 0);
        const ww = D * 0.26, wh = D * 0.2; c.fillStyle = lin(c, 0, 0, ww, wh, [[0, 'rgba(230,255,240,0.10)'], [1, 'rgba(230,255,240,0.015)']]);
        [[0, 0], [ww * 0.52, 0], [0, wh * 0.53], [ww * 0.52, wh * 0.53]].forEach(([a, bb]) => { c.fillRect(a, bb, ww * 0.48, wh * 0.47); }); c.restore();
        c.strokeStyle = 'rgba(255,255,255,0.045)'; c.lineWidth = D * 0.03; c.lineCap = 'round'; c.beginPath(); c.moveTo(b + D * 0.06, D * 0.55); c.quadraticCurveTo(b + D * 0.03, b + D * 0.03, D * 0.55, b + D * 0.045); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.13)'; c.lineWidth = D * 0.005; c.beginPath(); c.moveTo(b + D * 0.035, D * 0.35); c.quadraticCurveTo(b + D * 0.02, b + D * 0.02, D * 0.35, b + D * 0.025); c.stroke();
        c.restore();
        c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = lw * 1.5; rr(c, b, b, D - 2 * b, D - 2 * b, SR); c.stroke();
        // logo + nút nguồn ở cằm màn
        const by = D - b * 0.42, bs = b * 0.36;
        ['#e8403a', '#f5a524', '#3fb34f', '#2f7be0'].forEach((col, k) => { c.fillStyle = col; c.fillRect(D * 0.08 + k * bs * 0.2, by - bs * 0.4, bs * 0.17, bs * 0.8); });
        c.font = `800 ${Math.round(bs * 0.85)}px system-ui,sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle';
        const lx = D * 0.08 + bs; c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillText('SÀI·GÒN', lx - lw, by - lw); c.fillStyle = 'rgba(70,55,30,0.65)'; c.fillText('SÀI·GÒN', lx + lw, by + lw); c.fillStyle = '#a8996f'; c.fillText('SÀI·GÒN', lx, by);
        c.font = `600 ${Math.round(bs * 0.5)}px system-ui,sans-serif`; c.fillStyle = 'rgba(90,75,45,0.7)'; c.fillText('VGA 14" COLOR', lx + bs * 4.2, by + lw);
        const pxB = D - D * 0.1; c.fillStyle = 'rgba(80,65,40,0.55)'; rr(c, pxB - bs * 1.1, by - bs * 0.55, bs * 1.6, bs * 1.1, bs * 0.25); c.fill(); c.fillStyle = lin(c, 0, by - bs * 0.45, 0, by + bs * 0.45, [[0, '#f0e6c8'], [1, '#b6a57c']]); rr(c, pxB - bs, by - bs * 0.45, bs * 1.4, bs * 0.9, bs * 0.2); c.fill(); c.strokeStyle = 'rgba(60,48,28,0.6)'; c.lineWidth = lw; c.stroke();
        c.fillStyle = rad(c, pxB + bs * 1.1, by, 0, bs * 0.9, [[0, 'rgba(120,255,140,0.7)'], [1, 'rgba(120,255,140,0)']]); c.fillRect(pxB + bs * 0.2, by - bs, bs * 1.8, bs * 2);
        c.fillStyle = '#3a6a3a'; c.beginPath(); c.arc(pxB + bs * 1.1, by, bs * 0.2, 0, TAU); c.fill(); c.fillStyle = '#9cff9c'; c.beginPath(); c.arc(pxB + bs * 1.1, by, bs * 0.14, 0, TAU); c.fill();
        c.strokeStyle = OL; c.lineWidth = lw * 1.4; rr(c, lw * 0.7, lw * 0.7, D - lw * 1.4, D - lw * 1.4, D * 0.05); c.stroke();
      },
      piece(c, p, x, y, r, seed, prog) {
        const pr = prog == null ? 1 : prog, col = p === 1 ? [92, 255, 122] : [86, 200, 255], core = p === 1 ? '#eaffee' : '#eaf8ff';
        const path = () => { c.beginPath(); if (p === 1) { const k = r * 0.58 * pr; c.moveTo(x - k, y - k); c.lineTo(x + k, y + k); if (pr > 0.5) { const k2 = r * 0.58 * (pr - 0.5) * 2; c.moveTo(x + r * 0.58, y - r * 0.58); c.lineTo(x + r * 0.58 - k2 * 2, y - r * 0.58 + k2 * 2); } } else c.arc(x, y, r * 0.56, -Math.PI / 2, -Math.PI / 2 + TAU * pr); };
        c.save(); c.lineCap = 'square'; c.lineJoin = 'miter';
        c.fillStyle = rad(c, x, y, 0, r * 1.2, [[0, `rgba(${col},0.22)`], [1, `rgba(${col},0)`]]); c.beginPath(); c.arc(x, y, r * 1.2, 0, TAU); c.fill();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = `rgba(${col},0.18)`; c.lineWidth = r * 0.62; path(); c.stroke();
        c.strokeStyle = `rgba(${col},0.55)`; c.lineWidth = r * 0.34; path(); c.stroke();
        c.globalCompositeOperation = 'source-over';
        c.strokeStyle = core; c.lineWidth = r * 0.17; path(); c.stroke();
        c.restore();
        // scanline cắt qua glyph
        c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,0.38)'; const st = Math.max(2, Math.round(r / 6)); for (let yy = Math.floor(y - r * 1.3); yy < y + r * 1.3; yy += st) c.fillRect(x - r * 1.3, yy, r * 2.6, Math.max(1, st / 3)); c.restore();
        void seed;
      },
    },

    /* ====================================================== Bàn gỗ gụ khảm xà cừ */
    b_go_do: {
      name: 'Bàn Gỗ Đỏ', margin: 0.075, win: '#fff0d0', mark: { 1: '#b8201a', 2: '#1a7a3a' },
      board(c, G) {
        const D = G.D, m = G.m, f = m * 0.8, lw = Math.max(1, D / 900);
        const MAH = [[40, 8, 4], [78, 20, 10], [118, 38, 20], [156, 62, 34]];
        c.fillStyle = '#140402'; rr(c, 0, 0, D, D, D * 0.02); c.fill();
        // mặt gỗ gụ vân xoắn + mắt gỗ
        const field = woodTex('mahog2', 256, 1024, 11, MAH, 15, [[0.28, 0.32, 0.02], [0.7, 0.74, 0.026], [0.82, 0.22, 0.014]]);
        c.save(); c.beginPath(); c.rect(f, f, D - 2 * f, D - 2 * f); c.clip();
        drawTex(c, field, f, f, D - 2 * f, D - 2 * f);
        [['rgba(20,4,0,0.22)', 0], ['rgba(255,190,150,0.07)', 1]].forEach(([col, k]) => { c.strokeStyle = col; c.lineWidth = Math.max(0.6, D / 1800); c.beginPath(); for (let i = 0; i < D * 1.1; i++) { const y = f + rnd(i, 3 + k) * D, x = f + rnd(i, 4 + k) * D - D * 0.05, L = D * (0.02 + rnd(i, 5 + k) * 0.08); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y + (rnd(i, 6 + k) - 0.5) * D * 0.004, x + L, y + (rnd(i, 7 + k) - 0.5) * D * 0.003); } c.stroke(); });
        // sơn mài bóng: dải phản chiếu chéo + tối viền
        c.fillStyle = lin(c, 0, 0, D, D, [[0, 'rgba(255,200,160,0.16)'], [0.3, 'rgba(255,200,160,0.03)'], [0.36, 'rgba(255,220,190,0.10)'], [0.42, 'rgba(255,200,160,0.0)'], [1, 'rgba(0,0,0,0.18)']]); c.fillRect(0, 0, D, D);
        c.fillStyle = rad(c, D / 2, D / 2, D * 0.25, D * 0.75, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(10,0,0,0.5)']]); c.fillRect(0, 0, D, D);
        c.fillStyle = lin(c, 0, f, 0, f + D * 0.02, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, f, D, D * 0.02);
        c.restore();
        // lưới chỉ vàng khảm
        c.save(); c.translate(lw * 0.8, lw * 0.8); gridLines(c, G, 'rgba(20,4,0,0.55)', Math.max(1, D / 760), 'rgba(20,4,0,0.6)', 5); c.restore();
        gridLines(c, G, 'rgba(232,192,104,0.72)', Math.max(1, D / 760), 'rgba(255,214,120,0.95)', 5);
        STARS.forEach(([a, b]) => { const x = G.cx(a), y = G.cy(b), s = G.u * 0.2; c.fillStyle = OL; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * Math.PI / 2) * s * 0.5, y + Math.sin(k * Math.PI / 2) * s * 0.5, s * 0.58, s * 0.3, k * Math.PI / 2, 0, TAU); c.fill(); }
          c.fillStyle = c.createPattern(nacreTex(), 'repeat'); for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * Math.PI / 2) * s * 0.5, y + Math.sin(k * Math.PI / 2) * s * 0.5, s * 0.46, s * 0.2, k * Math.PI / 2, 0, TAU); c.fill(); }
          c.fillStyle = '#e8c068'; c.beginPath(); c.arc(x, y, s * 0.18, 0, TAU); c.fill(); });
        // khung gỗ gụ đậm
        plankFrame(c, D, f, woodTex('mahogP', 512, 192, 13, [[30, 6, 3], [62, 14, 8], [96, 30, 16], [130, 50, 28]], 14, [[0.4, 0.5, 0.02]]), 7, 'rgba(30,0,0,0.12)');
        // khảm xà cừ: dây leo + lá + hoa mai dọc khung, hoa lớn ở 4 góc
        const nac = c.createPattern(nacreTex(), 'repeat');
        const pearl = (build) => { c.fillStyle = OL; c.save(); c.translate(lw * 0.6, lw * 0.8); build(); c.fill(); c.restore(); c.fillStyle = nac; build(); c.fill(); c.strokeStyle = 'rgba(40,8,4,0.85)'; c.lineWidth = lw; c.stroke(); };
        const flower = (x, y, R2, n, rot) => {
          pearl(() => { c.beginPath(); for (let k = 0; k < n; k++) { const a = rot + (k / n) * TAU; c.moveTo(x, y); c.bezierCurveTo(x + Math.cos(a - 0.5) * R2 * 1.1, y + Math.sin(a - 0.5) * R2 * 1.1, x + Math.cos(a + 0.5) * R2 * 1.1, y + Math.sin(a + 0.5) * R2 * 1.1, x, y); } });
          c.strokeStyle = 'rgba(120,60,90,0.45)'; c.lineWidth = Math.max(0.7, lw * 0.7); c.beginPath(); for (let k = 0; k < n; k++) { const a = rot + (k / n) * TAU; c.moveTo(x + Math.cos(a) * R2 * 0.2, y + Math.sin(a) * R2 * 0.2); c.lineTo(x + Math.cos(a) * R2 * 0.6, y + Math.sin(a) * R2 * 0.6); } c.stroke();
          c.fillStyle = '#e9b850'; c.beginPath(); c.arc(x, y, R2 * 0.2, 0, TAU); c.fill(); c.strokeStyle = OL; c.lineWidth = Math.max(0.7, lw * 0.6); c.stroke();
        };
        const leaf = (x, y, L, a) => { pearl(() => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a - 0.6) * L * 0.6, y + Math.sin(a - 0.6) * L * 0.6, x + Math.cos(a) * L, y + Math.sin(a) * L); c.quadraticCurveTo(x + Math.cos(a + 0.6) * L * 0.6, y + Math.sin(a + 0.6) * L * 0.6, x, y); }); c.strokeStyle = 'rgba(70,110,110,0.5)'; c.lineWidth = Math.max(0.6, lw * 0.6); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L * 0.8, y + Math.sin(a) * L * 0.8); c.stroke(); };
        const vine = (x0, y0, x1, y1) => {
          const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = -uy, ny = ux, A = f * 0.18, per = f * 2.4, n = Math.round(len / (f * 0.15));
          const pt = (s) => { const w = Math.sin((s / per) * TAU) * A; return [x0 + ux * s + nx * w, y0 + uy * s + ny * w]; };
          c.lineCap = 'round'; c.strokeStyle = OL; c.lineWidth = f * 0.1; c.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = pt((i / n) * len); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
          c.strokeStyle = nac; c.lineWidth = f * 0.065; c.stroke();
          for (let s = per * 0.25; s < len - per * 0.2; s += per / 2) { const [x, y] = pt(s), side = Math.sin((s / per) * TAU) > 0 ? 1 : -1; flower(x, y, f * 0.24, 5, s * 0.01); const [lx, ly] = pt(s + per * 0.24); leaf(lx, ly, f * 0.34, Math.atan2(uy, ux) - side * 1.1); const [lx2, ly2] = pt(s - per * 0.2); leaf(lx2, ly2, f * 0.28, Math.atan2(uy, ux) + Math.PI + side * 1.2); }
        };
        vine(f * 1.3, f * 0.5, D - f * 1.3, f * 0.5); vine(f * 1.3, D - f * 0.5, D - f * 1.3, D - f * 0.5); vine(f * 0.5, f * 1.3, f * 0.5, D - f * 1.3); vine(D - f * 0.5, f * 1.3, D - f * 0.5, D - f * 1.3);
        [[f * 0.5, f * 0.5], [D - f * 0.5, f * 0.5], [f * 0.5, D - f * 0.5], [D - f * 0.5, D - f * 0.5]].forEach(([x, y], k) => { flower(x, y, f * 0.42, 8, k * 0.4); flower(x, y, f * 0.2, 6, 0.3); });
        // chỉ vàng chạm: dây đôi + hàng hạt
        const gold = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.strokeRect(f - w / 2, f - w / 2, D - 2 * f + w, D - 2 * f + w); };
        gold(D * 0.007, OL); gold(D * 0.004, lin(c, 0, 0, D, D, [[0, '#fff0b0'], [0.3, '#d8a840'], [0.6, '#ffe08a'], [1, '#9a6a18']]));
        c.strokeStyle = 'rgba(255,250,220,0.8)'; c.lineWidth = Math.max(0.7, D / 2000); c.strokeRect(f - D * 0.0025, f - D * 0.0025, D - 2 * f + D * 0.005, D - 2 * f + D * 0.005);
        const bead = (x, y) => { c.fillStyle = OL; c.beginPath(); c.arc(x, y, D * 0.0033, 0, TAU); c.fill(); c.fillStyle = '#e2b250'; c.beginPath(); c.arc(x, y, D * 0.0024, 0, TAU); c.fill(); c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(x - D * 0.0008, y - D * 0.0008, D * 0.0009, 0, TAU); c.fill(); };
        const bi = f + D * 0.011; for (let q = bi; q <= D - bi; q += D * 0.0115) { bead(q, bi); bead(q, D - bi); bead(bi, q); bead(D - bi, q); }
        c.strokeStyle = OL; c.lineWidth = lw * 1.4; rr(c, lw * 0.7, lw * 0.7, D - lw * 1.4, D - lw * 1.4, D * 0.02); c.stroke();
      },
      piece(c, p, x, y, r, seed) {
        contact(c, x, y, r, 0.6, 0.12, 0.3, 1.08, 1.0);
        c.fillStyle = OL; c.beginPath(); c.arc(x, y + r * 0.13, r * 1.01, 0, TAU); c.fill();
        c.fillStyle = '#a88a5c'; c.beginPath(); c.arc(x, y + r * 0.12, r * 0.96, 0, TAU); c.fill();
        c.fillStyle = OL; c.beginPath(); c.arc(x, y, r * 1.0, 0, TAU); c.fill();
        c.fillStyle = rad(c, x - r * 0.35, y - r * 0.4, r * 0.05, r * 1.1, [[0, '#fffcf2'], [0.45, '#f0e2bf'], [0.85, '#d9c393'], [1, '#bfa572']]); c.beginPath(); c.arc(x, y, r * 0.95, 0, TAU); c.fill();
        // vân ngà: vòng đồng tâm lệch + đường Schreger chéo
        c.save(); c.beginPath(); c.arc(x, y, r * 0.95, 0, TAU); c.clip();
        c.lineWidth = Math.max(0.6, r * 0.025);
        for (let k = 0; k < 7; k++) { c.strokeStyle = `rgba(150,115,60,${0.07 + (k % 2) * 0.05})`; c.beginPath(); c.arc(x + r * 0.12 + rnd(seed, k) * r * 0.05, y + r * 0.08, r * (0.18 + k * 0.13), 0, TAU); c.stroke(); }
        c.strokeStyle = 'rgba(150,115,60,0.06)'; for (let k = -4; k <= 4; k++) { c.beginPath(); c.arc(x + k * r * 0.35, y - r * 1.4, r * 1.6, 0.9, 2.2); c.stroke(); }
        c.restore();
        // rãnh viền khắc
        c.strokeStyle = 'rgba(110,80,40,0.5)'; c.lineWidth = r * 0.05; c.beginPath(); c.arc(x, y, r * 0.78, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = r * 0.03; c.beginPath(); c.arc(x + r * 0.02, y + r * 0.03, r * 0.81, 0.2, 2.6); c.stroke();
        // ký tự khắc chìm + sơn mài
        const k = p === 1 ? r * 0.36 : r * 0.38, w = r * 0.22;
        c.save(); c.lineCap = 'round';
        c.strokeStyle = 'rgba(70,40,15,0.85)'; c.lineWidth = w; glyphPath(c, p, x - r * 0.03, y - r * 0.035, k); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = w; glyphPath(c, p, x + r * 0.035, y + r * 0.04, k); c.stroke();
        c.strokeStyle = p === 1 ? '#b3201a' : '#16703a'; c.lineWidth = w * 0.78; glyphPath(c, p, x, y, k); c.stroke();
        c.strokeStyle = p === 1 ? 'rgba(255,140,120,0.5)' : 'rgba(140,255,170,0.4)'; c.lineWidth = w * 0.2; glyphPath(c, p, x + w * 0.12, y + w * 0.14, k); c.stroke();
        c.restore();
        c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(x - r * 0.4, y - r * 0.5, r * 0.26, r * 0.1, -0.7, 0, TAU); c.fill();
      },
    },

    /* ====================================================== Bàn rồng vàng: cẩm thạch đen vân vàng + khung vàng chạm rồng */
    b_rong_vang: {
      name: 'Bàn Rồng Vàng', margin: 0.08, win: '#ffe14d', mark: { 1: '#ff4a5a', 2: '#3ae07a' }, anim: true,
      board(c, G) {
        const D = G.D, m = G.m, f = m * 0.8, lw = Math.max(1, D / 900);
        const goldG = (x0, y0, x1, y1) => lin(c, x0, y0, x1, y1, [[0, '#fff2b0'], [0.18, '#f0c24a'], [0.4, '#a8721a'], [0.55, '#ffe08a'], [0.75, '#c8901e'], [1, '#6e4608']]);
        c.fillStyle = '#1e1202'; rr(c, 0, 0, D, D, D * 0.02); c.fill();
        // cẩm thạch đen vân vàng
        c.save(); c.beginPath(); c.rect(f, f, D - 2 * f, D - 2 * f); c.clip();
        drawTex(c, marbleTex(), f, f, D - 2 * f, D - 2 * f);
        // vân vàng sắc (vector) đè lên vân mềm
        for (let i = 0; i < 2; i++) {
          let x = f + rnd(i, 3) * (D - 2 * f), y = f, a = Math.PI / 2 + (rnd(i, 4) - 0.5) * 0.9; const pts = [[x, y]];
          while (y < D - f && x > f - D * 0.1 && x < D) { a += (rnd(i * 131 + pts.length, 5) - 0.5) * 0.7; a = Math.max(0.5, Math.min(2.6, a)); x += Math.cos(a) * D * 0.025; y += Math.sin(a) * D * 0.025; pts.push([x, y]); }
          const wd = D * (0.0012 + rnd(i, 6) * 0.0016);
          c.lineJoin = 'round'; c.lineCap = 'round';
          c.strokeStyle = 'rgba(214,160,50,0.05)'; c.lineWidth = wd * 5; strokePts(c, pts, 0, pts.length - 1);
          c.strokeStyle = 'rgba(232,180,70,0.5)'; c.lineWidth = wd; strokePts(c, pts, 0, pts.length - 1);
          c.strokeStyle = 'rgba(255,240,190,0.7)'; c.lineWidth = wd * 0.35; strokePts(c, pts, Math.floor(pts.length * 0.2), Math.floor(pts.length * 0.7));
          for (let k = 3; k < pts.length - 4; k += 7) { const br = [pts[k]]; let bx = pts[k][0], by = pts[k][1], ba = a + (rnd(i, k) - 0.5) * 2; for (let q = 0; q < 5; q++) { ba += (rnd(k, q + i) - 0.5) * 0.8; bx += Math.cos(ba) * D * 0.016; by += Math.sin(ba) * D * 0.016; br.push([bx, by]); } c.strokeStyle = 'rgba(232,180,70,0.3)'; c.lineWidth = wd * 0.45; strokePts(c, br, 0, br.length - 1); }
        }
        c.fillStyle = lin(c, 0, 0, D, D, [[0, 'rgba(255,255,255,0.10)'], [0.28, 'rgba(255,255,255,0.0)'], [0.33, 'rgba(255,255,255,0.06)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, D, D);
        c.fillStyle = rad(c, D / 2, D / 2, D * 0.25, D * 0.72, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.55)']]); c.fillRect(0, 0, D, D);
        c.restore();
        c.save(); c.translate(lw, lw); gridLines(c, G, 'rgba(0,0,0,0.6)', Math.max(1, D / 760), 'rgba(0,0,0,0.6)', 5); c.restore();
        gridLines(c, G, 'rgba(214,170,74,0.6)', Math.max(1, D / 760), 'rgba(255,214,110,0.9)', 5);
        STARS.forEach(([a, b]) => { const x = G.cx(a), y = G.cy(b), s = G.u * 0.16; c.fillStyle = OL; poly(c, [[x, y - s * 1.3], [x + s * 1.3, y], [x, y + s * 1.3], [x - s * 1.3, y]]); c.fill(); c.fillStyle = goldG(x - s, y - s, x + s, y + s); poly(c, [[x, y - s], [x + s, y], [x, y + s], [x - s, y]]); c.fill(); });
        // khung vàng
        c.save(); c.beginPath(); c.rect(0, 0, D, D); c.rect(f, f, D - 2 * f, D - 2 * f); c.clip('evenodd');
        c.fillStyle = goldG(0, 0, D, D); rr(c, lw, lw, D - 2 * lw, D - 2 * lw, D * 0.02); c.fill();
        c.fillStyle = '#2a1a04'; c.fillRect(f * 0.13, f * 0.13, D - f * 0.26, D - f * 0.26);
        c.fillStyle = rad(c, D * 0.4, D * 0.3, D * 0.1, D * 0.8, [[0, '#1c1a20'], [1, '#08070a']]); c.fillRect(f * 0.16, f * 0.16, D - f * 0.32, D - f * 0.32);
        patFill(c, speck('lacq', 64, 0.2, [255, 220, 150], 0.02, 0.08, 4), f * 0.16, f * 0.16, D - f * 0.32, D - f * 0.32, 1);
        c.fillStyle = '#2a1a04'; c.fillRect(f * 0.84, f * 0.84, D - f * 1.68, D - f * 1.68);
        c.fillStyle = goldG(0, D, D, 0); c.fillRect(f * 0.87, f * 0.87, D - f * 1.74, D - f * 1.74);
        c.restore();
        c.lineWidth = Math.max(1, D / 1100); c.strokeStyle = 'rgba(255,250,220,0.9)'; c.strokeRect(f * 0.87, f * 0.87, D - f * 1.74, D - f * 1.74);
        c.strokeStyle = 'rgba(255,240,190,0.55)'; c.strokeRect(f * 0.16, f * 0.16, D - f * 0.32, D - f * 0.32);
        // hồi văn (meander) chạm nổi ở cạnh dưới
        const meander = (x0, y0, len, h) => { const n = Math.floor(len / (h * 1.15)); for (let i = 0; i < n; i++) { const x = x0 + i * h * 1.15; c.moveTo(x, y0 + h); c.lineTo(x, y0); c.lineTo(x + h * 0.85, y0); c.lineTo(x + h * 0.85, y0 + h * 0.7); c.lineTo(x + h * 0.35, y0 + h * 0.7); c.lineTo(x + h * 0.35, y0 + h * 0.32); c.moveTo(x, y0 + h); c.lineTo(x + h * 1.15, y0 + h); } };
        const mh = f * 0.36;
        relief(c, () => { c.beginPath(); meander(f * 1.6, D - f * 0.5 - mh / 2, D - f * 3.2, mh); }, Math.max(1.2, f * 0.07), 'rgba(255,248,210,0.95)', 'rgba(70,40,4,0.85)', '#e0a838', Math.max(0.8, lw * 0.8));
        relief(c, () => { c.beginPath(); const L = D * 0.5 - f * 2.4 - f * 1.4; meander(f * 2.4, f * 0.5 - mh / 2, L, mh); meander(D / 2 + f * 1.4, f * 0.5 - mh / 2, L, mh); }, Math.max(1.2, f * 0.07), 'rgba(255,248,210,0.95)', 'rgba(70,40,4,0.85)', '#e0a838', Math.max(0.8, lw * 0.8));
        // viền hạt vàng trong
        for (let q = f; q <= D - f; q += D * 0.012) [[q, f - D * 0.004], [q, D - f + D * 0.004], [f - D * 0.004, q], [D - f + D * 0.004, q]].forEach(([x, y]) => { c.fillStyle = OL; c.beginPath(); c.arc(x, y, D * 0.0034, 0, TAU); c.fill(); c.fillStyle = '#f0c24a'; c.beginPath(); c.arc(x, y, D * 0.0025, 0, TAU); c.fill(); c.fillStyle = '#fff8d8'; c.beginPath(); c.arc(x - D * 0.0008, y - D * 0.0009, D * 0.0009, 0, TAU); c.fill(); });
        // hai rồng: đầu ở 2 góc trên chầu ngọc giữa cạnh trên, thân uốn dọc 2 cạnh bên
        drawDragon(c, D, f, goldG, lw, false); drawDragon(c, D, f, goldG, lw, true);
        flamePearl(c, D / 2, f * 0.5, f * 0.42, lw);
        c.strokeStyle = OL; c.lineWidth = lw * 1.4; rr(c, lw * 0.7, lw * 0.7, D - lw * 1.4, D - lw * 1.4, D * 0.02); c.stroke();
        c.strokeStyle = 'rgba(40,24,2,0.9)'; c.lineWidth = lw * 1.2; c.strokeRect(f, f, D - 2 * f, D - 2 * f);
      },
      piece(c, p, x, y, r) {
        contact(c, x, y, r, 0.65, 0.1, 0.24, 1.1, 1.0);
        const gem = p === 1 ? ['#ffe0e4', '#ff4058', '#c00c26', '#5a000c'] : ['#e0ffea', '#34e07c', '#0c8a44', '#03341a'];
        // chấu vàng 4 góc
        c.fillStyle = OL; for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, r * 0.2, 0, TAU); c.fill(); }
        c.fillStyle = OL; c.beginPath(); c.arc(x, y, r * 0.98, 0, TAU); c.fill();
        c.fillStyle = lin(c, x - r, y - r, x + r, y + r, [[0, '#fff2b0'], [0.3, '#f0c24a'], [0.55, '#a8721a'], [0.75, '#ffe08a'], [1, '#7a4e0a']]); c.beginPath(); c.arc(x, y, r * 0.93, 0, TAU); c.fill();
        for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; c.fillStyle = rad(c, x + Math.cos(a) * r * 0.86 - r * 0.05, y + Math.sin(a) * r * 0.86 - r * 0.05, 0, r * 0.18, [[0, '#fff6d0'], [1, '#c8901e']]); c.beginPath(); c.arc(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, r * 0.15, 0, TAU); c.fill(); }
        c.strokeStyle = 'rgba(70,40,4,0.7)'; c.lineWidth = r * 0.04; c.beginPath(); c.arc(x, y, r * 0.78, 0, TAU); c.stroke();
        // ngọc cabochon
        c.fillStyle = gem[3]; c.beginPath(); c.arc(x, y, r * 0.74, 0, TAU); c.fill();
        c.fillStyle = rad(c, x - r * 0.25, y - r * 0.3, r * 0.04, r * 0.8, [[0, gem[0]], [0.3, gem[1]], [0.8, gem[2]], [1, gem[3]]]); c.beginPath(); c.arc(x, y, r * 0.7, 0, TAU); c.fill();
        c.fillStyle = rad(c, x + r * 0.25, y + r * 0.32, 0, r * 0.4, [[0, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.arc(x, y, r * 0.7, 0, TAU); c.fill();
        glyph(c, p, x, y, r * 0.32, r * 0.17, '#ffe48a', 'rgba(40,14,0,0.95)', 'rgba(255,255,240,0.95)');
        c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.38, r * 0.22, r * 0.1, -0.7, 0, TAU); c.fill();
      },
      glint(c, p, x, y, r, seed, t) {
        const tw = (Math.sin(t / 380 + seed * 1.7) + 1) / 2; if (tw < 0.55) return;
        const a = (tw - 0.55) / 0.45, s = r * (0.18 + a * 0.22), gx = x - r * 0.38, gy = y - r * 0.4;
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = '#fffbe8';
        c.beginPath(); c.moveTo(gx, gy - s); c.quadraticCurveTo(gx, gy, gx + s, gy); c.quadraticCurveTo(gx, gy, gx, gy + s); c.quadraticCurveTo(gx, gy, gx - s, gy); c.quadraticCurveTo(gx, gy, gx, gy - s); c.fill(); c.restore();
      },
    },
  };

  /* ------------------------------------------------------------ rồng chạm vàng (Lý-Trần cách điệu) */
  function drawDragon(c, D, f, goldG, lw, mirror) {
    c.save(); if (mirror) { c.translate(D, 0); c.scale(-1, 1); }
    const olw = Math.max(1.2, D / 700), ink = '#2a1600', shade = 'rgba(90,50,0,0.55)';
    // thân: sống lưng uốn dọc cạnh trái, từ gáy (góc trên) xuống đuôi (góc dưới)
    const y0 = f * 1.05, y1 = D - f * 1.0, K = 140, sp = [];
    for (let i = 0; i <= K; i++) { const s = i / K, y = lerp(y0, y1, s), x = f * 0.5 + Math.sin(s * TAU * 3.2 + 0.4) * f * 0.2 * (0.4 + 0.6 * Math.min(1, s * 4)); sp.push([x, y]); }
    const width = (s) => f * (0.46 - 0.26 * s) * (s < 0.04 ? 0.8 + s * 5 : 1);
    const side = (sg) => sp.map(([x, y], i) => { const a = sp[Math.min(K, i + 1)], b = sp[Math.max(0, i - 1)], tx = a[0] - b[0], ty = a[1] - b[1], L = Math.hypot(tx, ty) || 1, w = width(i / K) / 2; return [x - (ty / L) * w * sg, y + (tx / L) * w * sg]; });
    const L1 = side(1), R1 = side(-1);
    // vây lưng (phía ngoài mép bàn)
    c.fillStyle = goldG(0, 0, f, D); c.strokeStyle = ink; c.lineWidth = olw * 0.8;
    for (let i = 4; i < K - 6; i += 5) { const [x, y] = R1[i], [x2, y2] = R1[i + 5], s = i / K, h = f * (0.17 - s * 0.1); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - h * 1.3, y + h * 0.2, x2 - h * 0.3, y2 + h * 0.2); c.lineTo(x2, y2); c.closePath(); c.fill(); c.stroke(); }
    // chân + vuốt
    [0.28, 0.66].forEach((s) => { const i = Math.round(s * K), [x, y] = L1[i], h = f * 0.22; c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-h * 0.1, -h * 0.3); c.quadraticCurveTo(h * 0.7, -h * 0.1, h * 0.75, h * 0.55); c.lineTo(h * 0.25, h * 0.5); c.quadraticCurveTo(h * 0.2, h * 0.1, -h * 0.1, h * 0.25); c.closePath(); c.fillStyle = goldG(0, -h, h, h); c.fill(); c.lineWidth = olw * 0.8; c.stroke();
      c.lineCap = 'round'; [[0.75, 0.55, 1.05, 0.62], [0.6, 0.6, 0.78, 0.92], [0.4, 0.55, 0.42, 0.88]].forEach(([a, b, cc, d]) => { c.strokeStyle = ink; c.lineWidth = olw * 1.6; c.beginPath(); c.moveTo(a * h, b * h); c.quadraticCurveTo(cc * h, b * h, cc * h, d * h); c.stroke(); c.strokeStyle = '#fff2b0'; c.lineWidth = olw * 0.6; c.stroke(); }); c.restore(); });
    // khối thân
    c.beginPath(); L1.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); for (let i = K; i >= 0; i--) c.lineTo(R1[i][0], R1[i][1]); c.closePath();
    c.fillStyle = goldG(0, 0, f, f * 3); c.fill();
    c.save(); c.clip();
    // vảy: hàng vảy bán nguyệt so le, bóng tối nửa dưới-phải
    for (let i = 3; i < K - 2; i += 3) { const [x, y] = sp[i], a = sp[i + 1], b = sp[i - 1], ang = Math.atan2(a[1] - b[1], a[0] - b[0]), w = width(i / K), sr = w * 0.27;
      for (const o of [-0.5, 0, 0.5]) { const ox = x - Math.sin(ang) * w * o * 0.62 + Math.cos(ang) * (i % 6 ? sr * 0.5 : 0), oy = y + Math.cos(ang) * w * o * 0.62 + Math.sin(ang) * (i % 6 ? sr * 0.5 : 0);
        c.beginPath(); c.arc(ox, oy, sr, ang - Math.PI / 2, ang + Math.PI / 2); c.strokeStyle = shade; c.lineWidth = Math.max(0.8, olw * 0.7); c.stroke();
        c.beginPath(); c.arc(ox - sr * 0.12, oy - sr * 0.12, sr * 0.75, ang - Math.PI / 2.4, ang); c.strokeStyle = 'rgba(255,248,210,0.7)'; c.lineWidth = Math.max(0.6, olw * 0.4); c.stroke(); } }
    c.fillStyle = lin(c, 0, 0, f, 0, [[0, 'rgba(255,240,180,0.0)'], [0.5, 'rgba(255,240,180,0.0)'], [1, 'rgba(60,30,0,0.35)']]); c.fillRect(0, 0, f, D);
    c.restore();
    c.strokeStyle = ink; c.lineWidth = olw; c.stroke();
    // bụng có đốt (phía trong)
    c.strokeStyle = 'rgba(70,40,4,0.6)'; c.lineWidth = Math.max(0.8, olw * 0.6); c.beginPath(); for (let i = 6; i < K - 4; i += 4) { const [x, y] = L1[i], [cx2, cy2] = sp[i]; c.moveTo(x, y); c.lineTo(lerp(x, cx2, 0.35), lerp(y, cy2, 0.35)); } c.stroke();
    // đuôi lửa
    const [tx, ty] = sp[K]; c.save(); c.translate(tx, ty); c.fillStyle = goldG(-f, 0, f, f); c.strokeStyle = ink; c.lineWidth = olw;
    [[-0.55, 0.15], [0.05, 0.55], [0.5, 0.25]].forEach(([a, b]) => { c.beginPath(); c.moveTo(-f * 0.08, 0); c.quadraticCurveTo(f * a * 0.5, f * b * 0.2, f * a, f * b * 0.6 + f * 0.1); c.quadraticCurveTo(f * a * 0.3, f * b * 0.3, f * 0.08, 0); c.closePath(); c.fill(); c.stroke(); }); c.restore();
    // đầu rồng ở góc, quay vào giữa
    dragonHead(c, f * 0.98, f * 0.6, f * 0.7, goldG, ink, olw);
    c.restore();
  }
  function dragonHead(c, hx, hy, U, goldG, ink, olw) {
    c.save(); c.translate(hx, hy);
    const P = (x, y) => [x * U, y * U], gfill = goldG(-U, -U, U, U);
    const shape = (fn, fill, w) => { c.beginPath(); fn(); c.fillStyle = fill || gfill; c.fill(); c.strokeStyle = ink; c.lineWidth = w || olw; c.stroke(); };
    // bờm lửa phía sau đầu
    [[-0.55, -0.55, -1.25, -0.6], [-0.65, -0.2, -1.35, -0.05], [-0.6, 0.15, -1.15, 0.5], [-0.35, -0.62, -0.95, -0.85]].forEach(([a, b, x2, y2]) => shape(() => { c.moveTo(...P(a + 0.25, b + 0.1)); c.quadraticCurveTo(...P((a + x2) / 2, b - 0.25), ...P(x2, y2)); c.quadraticCurveTo(...P((a + x2) / 2 + 0.05, (b + y2) / 2 + 0.2), ...P(a + 0.3, b + 0.32)); c.closePath(); }, goldG(-U * 1.3, -U, 0, U)));
    // sừng hươu vuốt ngược
    c.lineCap = 'round'; [[-0.1, -0.45, -0.6, -0.9, -1.0, -0.8], [-0.25, -0.38, -0.85, -0.62, -1.18, -0.66]].forEach(([a, b, cx, cy, x2, y2]) => { c.strokeStyle = ink; c.lineWidth = U * 0.17; c.beginPath(); c.moveTo(...P(a, b)); c.quadraticCurveTo(...P(cx, cy), ...P(x2, y2)); c.stroke(); c.strokeStyle = gfill; c.lineWidth = U * 0.1; c.stroke(); c.strokeStyle = 'rgba(255,250,220,0.8)'; c.lineWidth = U * 0.03; c.stroke(); });
    // hàm dưới mở
    shape(() => { c.moveTo(...P(-0.1, 0.18)); c.quadraticCurveTo(...P(0.4, 0.32), ...P(0.86, 0.3)); c.quadraticCurveTo(...P(0.92, 0.42), ...P(0.78, 0.47)); c.quadraticCurveTo(...P(0.3, 0.55), ...P(-0.25, 0.42)); c.closePath(); });
    // miệng trong + răng nanh
    shape(() => { c.moveTo(...P(0.05, 0.12)); c.quadraticCurveTo(...P(0.5, 0.06), ...P(0.9, 0.08)); c.lineTo(...P(0.84, 0.3)); c.quadraticCurveTo(...P(0.4, 0.3), ...P(0.05, 0.2)); c.closePath(); }, '#7a0e08', olw * 0.8);
    c.fillStyle = '#fffbea'; [[0.3, 0.09, 1], [0.62, 0.08, 1], [0.45, 0.3, -1], [0.75, 0.29, -1]].forEach(([a, b, d]) => { c.beginPath(); c.moveTo(...P(a - 0.05, b)); c.lineTo(...P(a + 0.05, b)); c.lineTo(...P(a, b + 0.13 * d)); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = olw * 0.5; c.stroke(); });
    // sọ + mõm dài, mũi cuộn
    shape(() => { c.moveTo(...P(-0.55, -0.15)); c.bezierCurveTo(...P(-0.5, -0.55), ...P(0.05, -0.62), ...P(0.35, -0.38)); c.quadraticCurveTo(...P(0.65, -0.3), ...P(0.95, -0.24)); c.bezierCurveTo(...P(1.12, -0.24), ...P(1.12, 0.0), ...P(0.98, 0.04)); c.quadraticCurveTo(...P(0.5, 0.14), ...P(0.05, 0.14)); c.quadraticCurveTo(...P(-0.3, 0.3), ...P(-0.55, 0.15)); c.closePath(); });
    c.save(); c.beginPath(); c.moveTo(...P(-0.6, 0.0)); c.lineTo(...P(1.2, -0.05)); c.lineTo(...P(1.2, 0.6)); c.lineTo(...P(-0.6, 0.6)); c.closePath(); c.clip(); c.fillStyle = 'rgba(90,50,0,0.35)'; c.beginPath(); c.moveTo(...P(-0.55, -0.15)); c.quadraticCurveTo(...P(0.5, 0.14), ...P(1.0, 0.04)); c.lineTo(...P(0.98, 0.04)); c.quadraticCurveTo(...P(0.5, 0.14), ...P(0.05, 0.14)); c.quadraticCurveTo(...P(-0.3, 0.3), ...P(-0.55, 0.15)); c.closePath(); c.fill(); c.restore();
    // cuộn mũi
    c.strokeStyle = ink; c.lineWidth = olw; c.beginPath(); c.arc(...P(0.95, -0.12), U * 0.11, Math.PI * 0.9, Math.PI * 2.6); c.stroke();
    c.beginPath(); c.arc(...P(0.95, -0.12), U * 0.045, 0, TAU); c.fillStyle = ink; c.fill();
    // gờ mày + mắt
    shape(() => { c.moveTo(...P(-0.15, -0.38)); c.quadraticCurveTo(...P(0.15, -0.6), ...P(0.45, -0.45)); c.lineTo(...P(0.3, -0.33)); c.quadraticCurveTo(...P(0.1, -0.42), ...P(-0.08, -0.28)); c.closePath(); }, goldG(-U, -U, U, 0), olw * 0.8);
    c.fillStyle = '#fff8d8'; c.beginPath(); c.ellipse(...P(0.15, -0.22), U * 0.15, U * 0.1, -0.15, 0, TAU); c.fill(); c.strokeStyle = ink; c.lineWidth = olw * 0.9; c.stroke();
    c.fillStyle = '#c0180c'; c.beginPath(); c.arc(...P(0.19, -0.22), U * 0.075, 0, TAU); c.fill(); c.fillStyle = ink; c.beginPath(); c.ellipse(...P(0.2, -0.22), U * 0.025, U * 0.065, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(...P(0.15, -0.26), U * 0.025, 0, TAU); c.fill();
    // nếp nhăn mõm + vảy má
    c.strokeStyle = 'rgba(70,40,4,0.7)'; c.lineWidth = olw * 0.6; c.beginPath(); c.moveTo(...P(0.42, -0.3)); c.quadraticCurveTo(...P(0.5, -0.2), ...P(0.45, -0.1)); c.moveTo(...P(0.56, -0.28)); c.quadraticCurveTo(...P(0.64, -0.18), ...P(0.6, -0.08)); c.moveTo(...P(-0.3, -0.05)); c.quadraticCurveTo(...P(-0.15, 0.0), ...P(-0.2, 0.12)); c.stroke();
    c.strokeStyle = 'rgba(255,250,220,0.85)'; c.lineWidth = olw * 0.5; c.beginPath(); c.moveTo(...P(-0.4, -0.35)); c.quadraticCurveTo(...P(0.0, -0.58), ...P(0.3, -0.42)); c.moveTo(...P(0.4, -0.33)); c.lineTo(...P(0.9, -0.22)); c.stroke();
    // râu dài cuộn
    c.lineCap = 'round'; [[0.9, 0.0, 1.35, -0.25, 1.15, -0.65, 0.95, -0.55], [0.7, 0.42, 1.0, 0.75, 0.6, 1.0, 0.45, 0.82]].forEach(([a, b, c1, d1, c2, d2, e, g]) => { c.strokeStyle = ink; c.lineWidth = olw * 2.2; c.beginPath(); c.moveTo(...P(a, b)); c.bezierCurveTo(...P(c1, d1), ...P(c2, d2), ...P(e, g)); c.stroke(); c.strokeStyle = '#ffd86a'; c.lineWidth = olw * 0.9; c.stroke(); });
    // chòm râu cằm
    [[0.1, 0.45, -0.1, 0.95], [0.3, 0.5, 0.25, 0.92]].forEach(([a, b, x2, y2]) => shape(() => { c.moveTo(...P(a - 0.1, b)); c.quadraticCurveTo(...P(a - 0.15, (b + y2) / 2), ...P(x2, y2)); c.quadraticCurveTo(...P(a + 0.05, (b + y2) / 2), ...P(a + 0.1, b)); c.closePath(); }, goldG(0, 0, U, U), olw * 0.8));
    c.restore();
  }
  function flamePearl(c, x, y, R, lw) {
    const ink = '#2a1600';
    c.save(); c.translate(x, y);
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.36, L = R * (k === 4 ? 1.45 : 1.15 - Math.abs(k - 4) * 0.04); c.beginPath(); c.moveTo(Math.cos(a - 0.22) * R * 0.6, Math.sin(a - 0.22) * R * 0.6); c.quadraticCurveTo(Math.cos(a - 0.1) * L * 0.95, Math.sin(a - 0.1) * L * 0.95, Math.cos(a + 0.12) * L, Math.sin(a + 0.12) * L); c.quadraticCurveTo(Math.cos(a + 0.15) * R * 0.85, Math.sin(a + 0.15) * R * 0.85, Math.cos(a + 0.22) * R * 0.6, Math.sin(a + 0.22) * R * 0.6); c.closePath(); c.fillStyle = k % 2 ? '#ffb02e' : '#ff7a1a'; c.fill(); c.strokeStyle = ink; c.lineWidth = lw; c.stroke(); }
    [-1, 1].forEach((sg) => { c.beginPath(); c.moveTo(sg * R * 0.55, R * 0.2); c.quadraticCurveTo(sg * R * 1.4, R * 0.1, sg * R * 1.55, -R * 0.35); c.quadraticCurveTo(sg * R * 1.1, R * 0.05, sg * R * 0.6, -R * 0.15); c.closePath(); c.fillStyle = '#ff9a24'; c.fill(); c.strokeStyle = ink; c.stroke(); });
    c.fillStyle = ink; c.beginPath(); c.arc(0, 0, R * 0.62, 0, TAU); c.fill();
    c.fillStyle = rad(c, -R * 0.2, -R * 0.22, R * 0.04, R * 0.62, [[0, '#ffffff'], [0.35, '#fff1c0'], [0.8, '#f2b84a'], [1, '#b8761a']]); c.beginPath(); c.arc(0, 0, R * 0.56, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(170,100,20,0.6)'; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, R * 0.32, -0.4, 2.6); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(-R * 0.22, -R * 0.26, R * 0.16, R * 0.08, -0.6, 0, TAU); c.fill();
    c.restore();
  }

  /* ------------------------------------------------------------ bàn độc quyền Cúp Tuần: b_w<tuần>_<hạng> (chủ đề xoay vòng + kim loại theo hạng) */
  const METAL = { 1: ['#fff6c0', '#ffd34d', '#c8920e', '#5a3e0a'], 2: ['#ffffff', '#dfe5ee', '#9aa4b4', '#3a4250'], 3: ['#ffe0c0', '#e8a06a', '#a0602e', '#4a2410'] };
  const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  // hoạ tiết chủ đề nhỏ (dùng trên khung + làm nền mờ)
  function motif(c, id, x, y, s, fill, ink, lw, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.fillStyle = fill; c.strokeStyle = ink; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round';
    const done = () => { c.fill(); c.stroke(); };
    if (id === 'hoa_long') { c.beginPath(); c.moveTo(0, s); c.bezierCurveTo(-s * 0.9, s * 0.5, -s * 0.4, -s * 0.2, -s * 0.1, -s); c.quadraticCurveTo(0, -s * 0.3, s * 0.25, -s * 0.45); c.bezierCurveTo(s * 0.2, -s * 0.1, s * 0.95, s * 0.2, 0, s); done(); c.fillStyle = 'rgba(255,240,170,0.85)'; c.beginPath(); c.moveTo(0, s * 0.8); c.quadraticCurveTo(-s * 0.4, s * 0.3, 0, -s * 0.1); c.quadraticCurveTo(s * 0.35, s * 0.35, 0, s * 0.8); c.fill(); }
    else if (id === 'bang_tinh') { for (let k = 0; k < 6; k++) { c.save(); c.rotate((k * TAU) / 6); c.beginPath(); c.moveTo(-s * 0.09, 0); c.lineTo(0, -s); c.lineTo(s * 0.09, 0); c.closePath(); done(); c.beginPath(); c.moveTo(0, -s * 0.55); c.lineTo(-s * 0.25, -s * 0.75); c.moveTo(0, -s * 0.55); c.lineTo(s * 0.25, -s * 0.75); c.stroke(); c.restore(); } c.beginPath(); c.arc(0, 0, s * 0.16, 0, TAU); done(); }
    else if (id === 'sen_hong') { [[-0.9, 0.55], [0.9, 0.55], [-0.5, 0.9], [0.5, 0.9], [0, 1]].forEach(([a, h]) => { c.save(); c.rotate(a * 0.9); c.beginPath(); c.moveTo(0, s * 0.35); c.quadraticCurveTo(-s * 0.38, -s * 0.2 * h, 0, -s * h); c.quadraticCurveTo(s * 0.38, -s * 0.2 * h, 0, s * 0.35); done(); c.restore(); }); }
    else if (id === 'truc_xanh') { c.beginPath(); rr(c, -s * 0.16, -s, s * 0.32, s * 2, s * 0.1); done(); c.beginPath(); c.moveTo(-s * 0.2, -s * 0.3); c.lineTo(s * 0.2, -s * 0.3); c.moveTo(-s * 0.2, s * 0.4); c.lineTo(s * 0.2, s * 0.4); c.stroke(); [[0.15, -0.3, -0.6], [0.15, -0.35, 0.5], [-0.15, 0.4, 2.6]].forEach(([a, b, ang]) => { c.save(); c.translate(a * s, b * s); c.rotate(ang); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.35, -s * 0.18, s * 0.9, 0); c.quadraticCurveTo(s * 0.35, s * 0.18, 0, 0); done(); c.restore(); }); }
    else if (id === 'da_quang') { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, q = k % 2 ? s * 0.42 : s; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); done(); }
    else if (id === 'hoang_kim') { c.beginPath(); c.arc(-s * 0.35, s * 0.1, s * 0.42, Math.PI * 0.6, Math.PI * 2.1); c.arc(s * 0.3, -s * 0.05, s * 0.5, Math.PI * 1.0, Math.PI * 2.35); c.quadraticCurveTo(s * 0.4, s * 0.6, -s * 0.1, s * 0.55); c.closePath(); done(); c.beginPath(); c.arc(-s * 0.35, s * 0.1, s * 0.18, 0, Math.PI * 1.5); c.moveTo(s * 0.5, -s * 0.05); c.arc(s * 0.3, -s * 0.05, s * 0.2, 0, Math.PI * 1.5); c.stroke(); }
    else if (id === 'lam_ngoc') { for (let k = 3; k >= 1; k--) { c.beginPath(); c.arc(0, s * 0.5, s * k * 0.33, Math.PI, TAU); c.closePath(); c.fillStyle = k % 2 ? fill : ink; done(); } }
    else { c.beginPath(); for (let a = 0; a < TAU * 2.2; a += 0.15) { const q = s * 0.08 + a * s * 0.07; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); c.beginPath(); c.arc(0, 0, s * 0.18, 0, TAU); done(); }
    c.restore();
  }
  // nền chủ đề mờ trên mặt bàn
  function themeBackdrop(c, T, x0, y0, W) {
    const id = T.id, s = W / 30;
    c.save(); c.beginPath(); c.rect(x0, y0, W, W); c.clip();
    if (id === 'hoa_long') { const ga = c.globalAlpha; c.globalAlpha = ga * 0.1; for (let i = 0; i < 26; i++) motif(c, id, x0 + rnd(i, 1) * W, y0 + W * (0.55 + rnd(i, 2) * 0.5), s * (2 + rnd(i, 3) * 4), T.a, T.b, s * 0.15, (rnd(i, 4) - 0.5) * 0.4); c.globalAlpha = ga; for (let i = 0; i < 60; i++) { c.fillStyle = hexA(T.b, 0.2 + rnd(i, 5) * 0.3); c.fillRect(x0 + rnd(i, 6) * W, y0 + rnd(i, 7) * W, s * 0.2, s * 0.2); } }
    else if (id === 'bang_tinh') { c.strokeStyle = hexA(T.a, 0.07); c.lineWidth = s * 0.08; c.beginPath(); for (let k = -W; k < W * 2; k += s * 3) { c.moveTo(x0 + k, y0); c.lineTo(x0 + k + W * 0.58, y0 + W); c.moveTo(x0 + k, y0); c.lineTo(x0 + k - W * 0.58, y0 + W); } c.stroke(); for (let i = 0; i < 14; i++) motif(c, id, x0 + rnd(i, 1) * W, y0 + rnd(i, 2) * W, s * (0.8 + rnd(i, 3) * 2.2), hexA(T.b, 0.1), hexA(T.a, 0.14), s * 0.1, rnd(i, 4)); }
    else if (id === 'sen_hong') { for (let k = 1; k < 7; k++) { c.strokeStyle = hexA(T.a, 0.08); c.lineWidth = s * 0.12; c.beginPath(); c.arc(x0 + W / 2, y0 + W * 0.62, k * s * 2.4, 0, TAU); c.stroke(); } motif(c, id, x0 + W / 2, y0 + W * 0.52, s * 7, hexA(T.a, 0.1), hexA(T.b, 0.12), s * 0.15); for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(80,200,120,0.06)'; c.beginPath(); c.arc(x0 + rnd(i, 8) * W, y0 + rnd(i, 9) * W, s * (1.2 + rnd(i, 3) * 1.5), 0.12 + rnd(i, 5) * 6, rnd(i, 5) * 6 + TAU - 0.12); c.lineTo(x0 + rnd(i, 8) * W, y0 + rnd(i, 9) * W); c.fill(); } }
    else if (id === 'truc_xanh') { [0.08, 0.2, 0.82, 0.93].forEach((q, i) => { c.fillStyle = hexA(T.a, 0.07); c.fillRect(x0 + q * W - s * 0.5, y0, s, W); for (let k = 0; k < 8; k++) { c.fillStyle = hexA(T.b, 0.08); c.fillRect(x0 + q * W - s * 0.6, y0 + (k + rnd(i, k) * 0.3) * W / 7, s * 1.2, s * 0.25); } }); for (let i = 0; i < 12; i++) motif(c, id, x0 + (rnd(i, 1) < 0.5 ? 0.1 : 0.88) * W, y0 + rnd(i, 2) * W, s * 2.2, hexA(T.a, 0.06), hexA(T.b, 0.07), s * 0.1, rnd(i, 3) * 3); }
    else if (id === 'da_quang') { for (let i = 0; i < 140; i++) { c.fillStyle = hexA(T.b, 0.12 + rnd(i, 1) * 0.35); const q = s * (0.08 + rnd(i, 2) * 0.18); c.fillRect(x0 + rnd(i, 3) * W, y0 + rnd(i, 4) * W, q, q); } c.strokeStyle = hexA(T.a, 0.14); c.lineWidth = s * 0.06; c.beginPath(); [[0.2, 0.25], [0.32, 0.18], [0.45, 0.3], [0.6, 0.22], [0.72, 0.35]].forEach(([a, b], k) => (k ? c.lineTo(x0 + a * W, y0 + b * W) : c.moveTo(x0 + a * W, y0 + b * W))); c.stroke(); for (let i = 0; i < 9; i++) motif(c, id, x0 + rnd(i, 5) * W, y0 + rnd(i, 6) * W, s * (0.4 + rnd(i, 7) * 0.8), hexA(T.b, 0.25), hexA(T.a, 0.2), s * 0.05); }
    else if (id === 'hoang_kim') { for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = x0 + (i + (j % 2) * 0.5) * W / 8, y = y0 + j * W / 8; c.strokeStyle = hexA(T.a, 0.08); c.lineWidth = s * 0.1; c.beginPath(); c.arc(x, y, W / 16, 0, Math.PI); c.stroke(); } for (let i = 0; i < 8; i++) motif(c, id, x0 + rnd(i, 1) * W, y0 + rnd(i, 2) * W, s * (2 + rnd(i, 3) * 2), hexA(T.a, 0.06), hexA(T.b, 0.1), s * 0.12); }
    else if (id === 'lam_ngoc') { const R = W / 12; for (let j = 0; j < 14; j++) for (let i = -1; i < 13; i++) { const x = x0 + (i + (j % 2) * 0.5) * R * 1.5, y = y0 + j * R * 0.55 + R * 0.5; for (let k = 3; k >= 1; k--) { c.fillStyle = k % 2 ? hexA(T.mid, 0.5) : hexA(T.dark, 0.5); c.beginPath(); c.arc(x, y, R * 0.75 * k / 3, Math.PI, TAU); c.fill(); c.strokeStyle = hexA(T.a, 0.12); c.lineWidth = s * 0.06; c.stroke(); } } }
    else { drawTex(c, tintCloud('neb_a_' + id, [255, 255, 255], 71, 3, 0.35, 1.0), x0, y0, W, W, 0.12, 'lighter'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, x0 + W * 0.3, y0 + W * 0.35, 0, W * 0.45, [[0, hexA(T.a, 0.22)], [1, hexA(T.a, 0)]]); c.fillRect(x0, y0, W, W); c.fillStyle = rad(c, x0 + W * 0.7, y0 + W * 0.7, 0, W * 0.4, [[0, hexA(T.glow, 0.16)], [1, hexA(T.glow, 0)]]); c.fillRect(x0, y0, W, W); c.restore(); for (let i = 0; i < 90; i++) { c.fillStyle = hexA(T.b, 0.15 + rnd(i, 1) * 0.4); const q = s * (0.06 + rnd(i, 2) * 0.14); c.fillRect(x0 + rnd(i, 3) * W, y0 + rnd(i, 4) * W, q, q); } }
    c.restore();
  }
  const weeklyCache = {};
  function weeklySkin(id) {
    if (weeklyCache[id]) return weeklyCache[id];
    const m = /^b_w(\d+)_(\d)$/.exec(id); if (!m || !root.CaroRewards) return null;
    const w = +m[1], place = Math.min(3, Math.max(1, +m[2])), T = root.CaroRewards.themeOf(w), M = METAL[place], PL = root.CaroRewards.PLACE[place].name.toUpperCase();
    const metal = (c, x0, y0, x1, y1) => lin(c, x0, y0, x1, y1, [[0, M[0]], [0.2, M[1]], [0.42, M[2]], [0.52, M[1]], [0.7, M[0]], [0.85, M[1]], [1, M[2]]]);
    const sk = {
      name: `${T.name} · ${PL} T${w}`, margin: 0.095, win: T.glow, mark: { 1: T.a, 2: T.b }, anim: place === 1,
      board(c, G) {
        const D = G.D, mm = G.m, f = mm * 0.8, lw = Math.max(1, D / 900);
        c.fillStyle = M[3]; rr(c, 0, 0, D, D, D * 0.03); c.fill();
        // khung kim loại 3 bậc: gờ ngoài → dải chạm → gờ trong
        c.fillStyle = metal(c, 0, 0, D, D); rr(c, lw * 1.5, lw * 1.5, D - lw * 3, D - lw * 3, D * 0.03); c.fill();
        c.fillStyle = hexA(M[3], 0.55); rr(c, f * 0.16, f * 0.16, D - f * 0.32, D - f * 0.32, D * 0.022); c.fill();
        c.fillStyle = metal(c, D, 0, 0, D); rr(c, f * 0.2, f * 0.2, D - f * 0.4, D - f * 0.4, D * 0.02); c.fill();
        c.strokeStyle = hexA(M[0], 0.9); c.lineWidth = lw; rr(c, f * 0.2, f * 0.2, D - f * 0.4, D - f * 0.4, D * 0.02); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = D * 0.003; c.beginPath(); c.moveTo(D * 0.01, D * 0.6); c.lineTo(D * 0.01, D * 0.04); c.quadraticCurveTo(D * 0.01, D * 0.01, D * 0.04, D * 0.01); c.lineTo(D * 0.6, D * 0.01); c.stroke();
        // dây cuốn chạm (scroll) nổi dọc dải khung
        const band = (fn) => { [[f * 0.6, f * 0.58, D - f * 0.6, f * 0.58], [f * 0.6, D - f * 0.58, D - f * 0.6, D - f * 0.58], [f * 0.58, f * 0.6, f * 0.58, D - f * 0.6], [D - f * 0.58, f * 0.6, D - f * 0.58, D - f * 0.6]].forEach((s) => fn(...s)); };
        relief(c, () => { c.beginPath(); band((x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, per = f * 1.25, A = f * 0.17; for (let s = 0; s < L - per * 0.5; s += per) { for (let q = 0; q <= 1.0001; q += 0.1) { const ss = s + q * per, wv = Math.sin(q * TAU) * A; const X = x0 + ux * ss - uy * wv, Y = y0 + uy * ss + ux * wv; q ? c.lineTo(X, Y) : c.moveTo(X, Y); } const cx2 = x0 + ux * (s + per * 0.25) - uy * A * 0.55, cy2 = y0 + uy * (s + per * 0.25) + ux * A * 0.55; c.moveTo(cx2 + A * 0.45, cy2); c.arc(cx2, cy2, A * 0.45, 0, Math.PI * 1.6); const cx3 = x0 + ux * (s + per * 0.75) + uy * A * 0.55, cy3 = y0 + uy * (s + per * 0.75) - ux * A * 0.55; c.moveTo(cx3 + A * 0.45, cy3); c.arc(cx3, cy3, A * 0.45, 0, Math.PI * 1.6); } }); }, Math.max(1.2, f * 0.055), hexA(M[0], 0.95), hexA(M[3], 0.8), M[1], Math.max(0.8, lw * 0.8));
        // hoạ tiết chủ đề men màu trên khung
        band((x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0); for (let q = 0.5; q < L / (f * 1.25) - 0.4; q += 2) { const s = q * f * 1.25, X = x0 + ((x1 - x0) / L) * s, Y = y0 + ((y1 - y0) / L) * s; if (Math.abs(X - D / 2) < D * 0.24 && Y < f) continue; motif(c, T.id, X, Y, f * 0.3, T.a, M[3], Math.max(1, lw * 0.9)); } });
        // mặt bàn chủ đề
        c.fillStyle = M[3]; c.fillRect(f - D * 0.006, f - D * 0.006, D - 2 * f + D * 0.012, D - 2 * f + D * 0.012);
        c.save(); c.beginPath(); c.rect(f, f, D - 2 * f, D - 2 * f); c.clip();
        c.fillStyle = rad(c, D * 0.45, D * 0.4, D * 0.05, D * 0.8, [[0, T.mid], [1, T.dark]]); c.fillRect(0, 0, D, D);
        themeBackdrop(c, T, f, f, D - 2 * f); c.save(); c.globalAlpha = 0.6; themeBackdrop(c, T, f, f, D - 2 * f); c.restore();
        c.fillStyle = rad(c, D / 2, D / 2, D * 0.22, D * 0.72, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.5)']]); c.fillRect(0, 0, D, D);
        c.fillStyle = lin(c, 0, f, 0, f + D * 0.025, [[0, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, f, D, D * 0.025);
        c.restore();
        // gờ trong: viền hạt kim loại
        c.strokeStyle = M[3]; c.lineWidth = D * 0.006; c.strokeRect(f, f, D - 2 * f, D - 2 * f);
        for (let q = f; q <= D - f; q += D * 0.0125) [[q, f], [q, D - f], [f, q], [D - f, q]].forEach(([x, y]) => { c.fillStyle = M[2]; c.beginPath(); c.arc(x, y, D * 0.0028, 0, TAU); c.fill(); c.fillStyle = M[0]; c.beginPath(); c.arc(x - D * 0.0007, y - D * 0.0008, D * 0.0012, 0, TAU); c.fill(); });
        c.save(); c.globalCompositeOperation = 'lighter'; gridLines(c, G, hexA(T.glow, 0.1), Math.max(3, D / 220), hexA(T.glow, 0.14), 5); c.restore();
        gridLines(c, G, hexA(T.a, 0.4), Math.max(1, D / 720), hexA(T.a, 0.75), 5);
        STARS.forEach(([a, b]) => motif(c, 'da_quang', G.cx(a), G.cy(b), G.u * 0.2, T.b, M[3], lw * 0.8));
        // 4 góc huy chương: viền hoa thị + men chủ đề + số hạng
        [[f * 0.6, f * 0.6], [D - f * 0.6, f * 0.6], [f * 0.6, D - f * 0.6], [D - f * 0.6, D - f * 0.6]].forEach(([x, y]) => {
          const R = f * 0.62;
          c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.arc(x + R * 0.08, y + R * 0.12, R * 1.05, 0, TAU); c.fill();
          c.beginPath(); for (let k = 0; k <= 48; k++) { const a = (k / 48) * TAU, q = R * (0.92 + 0.08 * Math.cos(a * 12)); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = M[3]; c.fill();
          c.beginPath(); for (let k = 0; k <= 48; k++) { const a = (k / 48) * TAU, q = R * (0.86 + 0.08 * Math.cos(a * 12)); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = metal(c, x - R, y - R, x + R, y + R); c.fill();
          c.fillStyle = M[3]; c.beginPath(); c.arc(x, y, R * 0.64, 0, TAU); c.fill();
          c.fillStyle = rad(c, x - R * 0.2, y - R * 0.25, R * 0.05, R * 0.62, [[0, T.a], [0.6, T.mid], [1, T.dark]]); c.beginPath(); c.arc(x, y, R * 0.58, 0, TAU); c.fill();
          c.font = `900 ${Math.round(R * 0.82)}px 'Baloo 2',system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = M[3]; c.fillText(place, x + R * 0.04, y + R * 0.1); c.fillStyle = M[0]; c.fillText(place, x - R * 0.02, y + R * 0.04); c.fillStyle = M[1]; c.fillText(place, x, y + R * 0.06);
          c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(x - R * 0.25, y - R * 0.32, R * 0.22, R * 0.08, -0.6, 0, TAU); c.fill();
        });
        // biển khắc nổi tên tuần (có đuôi ruy băng)
        const pw = D * 0.44, ph = f * 0.86, px = (D - pw) / 2, py = (f - ph) / 2 + f * 0.04;
        [-1, 1].forEach((sg) => { const x = sg < 0 ? px : px + pw; c.fillStyle = hexA(T.mid, 1); c.beginPath(); c.moveTo(x, py + ph * 0.18); c.lineTo(x + sg * ph * 0.9, py + ph * 0.18); c.lineTo(x + sg * ph * 0.6, py + ph * 0.55); c.lineTo(x + sg * ph * 0.9, py + ph * 0.92); c.lineTo(x, py + ph * 0.92); c.closePath(); c.fill(); c.strokeStyle = M[3]; c.lineWidth = lw; c.stroke(); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x + (sg < 0 ? -ph * 0.15 : 0), py + ph * 0.18, ph * 0.15, ph * 0.74); });
        c.fillStyle = 'rgba(0,0,0,0.45)'; rr(c, px + D * 0.003, py + D * 0.005, pw, ph, ph * 0.3); c.fill();
        c.fillStyle = M[3]; rr(c, px - lw, py - lw, pw + 2 * lw, ph + 2 * lw, ph * 0.3); c.fill();
        c.fillStyle = metal(c, 0, py, 0, py + ph); rr(c, px, py, pw, ph, ph * 0.28); c.fill();
        c.strokeStyle = hexA(M[3], 0.6); c.lineWidth = lw; rr(c, px + ph * 0.12, py + ph * 0.12, pw - ph * 0.24, ph * 0.76, ph * 0.2); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.75)'; rr(c, px + ph * 0.12 + lw, py + ph * 0.12 + lw, pw - ph * 0.24, ph * 0.76, ph * 0.2); c.stroke();
        c.font = `800 ${Math.round(ph * 0.5)}px 'Baloo 2',system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const label = `TUẦN ${w} · ${PL}`, ty = py + ph * 0.56;
        const mw = pw - ph * 0.5; c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillText(label, D / 2 + lw, ty + lw, mw); c.fillStyle = M[3]; c.fillText(label, D / 2, ty, mw);
        // biển nhỏ tên chủ đề ở cạnh dưới
        const qw = D * 0.24, qh = f * 0.6, qx = (D - qw) / 2, qy = D - f / 2 - qh / 2;
        c.fillStyle = M[3]; rr(c, qx - lw, qy - lw, qw + 2 * lw, qh + 2 * lw, qh * 0.4); c.fill();
        c.fillStyle = rad(c, D / 2, qy, qw * 0.05, qw * 0.6, [[0, T.mid], [1, T.dark]]); rr(c, qx, qy, qw, qh, qh * 0.38); c.fill();
        c.font = `800 ${Math.round(qh * 0.55)}px 'Baloo 2',system-ui,sans-serif`; c.fillStyle = T.b; c.fillText(T.name.toUpperCase(), D / 2, qy + qh * 0.56, qw - qh * 0.6);
        c.strokeStyle = OL; c.lineWidth = lw * 1.4; rr(c, lw * 0.7, lw * 0.7, D - lw * 1.4, D - lw * 1.4, D * 0.03); c.stroke();
      },
      overlay: place !== 1 ? undefined : function (c, G, t) {
        // lấp lánh chạy quanh khung (chỉ Vô Địch)
        const D = G.D, k = (t / 3200) % 1, per = 4 * D, d = k * per;
        const x = d < D ? d : d < 2 * D ? D : d < 3 * D ? 3 * D - d : 0, y = d < D ? 0 : d < 2 * D ? d - D : d < 3 * D ? D : 4 * D - d;
        const ix = Math.min(D - G.m * 0.4, Math.max(G.m * 0.4, x)), iy = Math.min(D - G.m * 0.4, Math.max(G.m * 0.4, y)), s = D * 0.03;
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, ix, iy, 0, D * 0.06, [[0, 'rgba(255,255,255,0.7)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(ix - D * 0.06, iy - D * 0.06, D * 0.12, D * 0.12);
        c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.moveTo(ix, iy - s); c.quadraticCurveTo(ix, iy, ix + s, iy); c.quadraticCurveTo(ix, iy, ix, iy + s); c.quadraticCurveTo(ix, iy, ix - s, iy); c.quadraticCurveTo(ix, iy, ix, iy - s); c.fill(); c.restore();
      },
      piece(c, p, x, y, r) {
        contact(c, x, y, r, 0.6, 0.1, 0.24, 1.1, 1.0);
        c.fillStyle = M[3]; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.fillStyle = metal(c, x - r, y - r, x + r, y + r); c.beginPath(); c.arc(x, y, r * 0.93, 0, TAU); c.fill();
        // khía răng mép đồng xu
        c.strokeStyle = hexA(M[3], 0.55); c.lineWidth = Math.max(0.7, r * 0.04); c.beginPath(); for (let k = 0; k < 36; k++) { const a = (k / 36) * TAU; c.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); c.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); } c.stroke();
        c.fillStyle = M[3]; c.beginPath(); c.arc(x, y, r * 0.74, 0, TAU); c.fill();
        const g = p === 1 ? T.a : T.b, gd = p === 1 ? T.mid : T.dark;
        c.fillStyle = rad(c, x - r * 0.25, y - r * 0.3, r * 0.05, r * 0.78, [[0, '#ffffff'], [0.25, g], [1, gd]]); c.beginPath(); c.arc(x, y, r * 0.69, 0, TAU); c.fill();
        c.fillStyle = rad(c, x + r * 0.25, y + r * 0.3, 0, r * 0.4, [[0, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.arc(x, y, r * 0.69, 0, TAU); c.fill();
        glyph(c, p, x, y, r * 0.3, r * 0.15, p === 1 ? '#ffffff' : M[3], p === 1 ? hexA(M[3], 0.9) : 'rgba(255,255,255,0.75)');
        c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.38, r * 0.24, r * 0.1, -0.6, 0, TAU); c.fill();
      },
    };
    weeklyCache[id] = sk; return sk;
  }
  const getSkin = (id) => SKINS[id] || weeklySkin(id);

  /* sprite quân: vẽ quân vào canvas đệm (cho phép dùng composite tự do), cache khi đã vẽ xong */
  const PV = 5; // số biến thể nét (seed) mỗi phe
  function pieceSprite(sk, cache, p, r, seed, prog) {
    const sd = seed % PV, done = prog >= 1, key = p + ':' + sd;
    if (done && cache.has(key)) return cache.get(key);
    const R = Math.ceil(r * 1.75) + 2, [cv, x] = mk(R * 2, R * 2);
    sk.piece(x, p, R, R, r, sd, done ? 1 : prog, 0);
    const s = { cv, R };
    if (done) cache.set(key, s);
    return s;
  }

  /* ------------------------------------------------------------ bộ vẽ */
  function CaroBoard(canvas, opts) {
    const o = opts || {};
    const ctx = canvas.getContext('2d');
    let skinId = 'b_giay', skin = SKINS.b_giay, G = geo(512, skin.margin), st = {}, raf = 0, bg = null, css = 300, dpr = 1;
    const anims = [], parts = [], pcache = new Map();
    let pkey = '';
    const now = () => performance.now();

    function buildBg() { const [c, x] = mk(G.D, G.D); skin.board(x, G); bg = c; pcache.clear(); }
    function setSkin(id) { skinId = getSkin(id) ? id : 'b_giay'; skin = getSkin(skinId); G = geo(G.D, skin.margin); buildBg(); kick(); }
    function drawPiece(v, x, y, r, seed, prog, t) {
      const k = skinId + '|' + r; if (k !== pkey) { pcache.clear(); pkey = k; }
      const s = pieceSprite(skin, pcache, v, r, seed, prog);
      ctx.drawImage(s.cv, Math.round(x - s.R), Math.round(y - s.R));
      if (skin.glint && !reduce) skin.glint(ctx, v, x, y, r, seed % PV + seed, t);
    }

    function ring(x, y, col, a, rad2, w) { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, rad2, 0, TAU); ctx.stroke(); ctx.restore(); }
    function paint() {
      const t = now();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bg, 0, 0);
      if (skin.overlay) skin.overlay(ctx, G, reduce ? 0 : t);
      const cells = st.cells, r = G.u * 0.4;
      // nguy: quầng nhấp dưới quân
      if (st.threat && st.threat.length) {
        const pulse = 0.62;   // 19/11: quầng đứng yên (trước nhấp nháy → bàn cờ vẽ lại liên tục suốt lúc sắp thắng, máy yếu giật/bấm không ăn)
        st.threat.forEach(([i, j]) => { ctx.fillStyle = rad(ctx, G.cx(i), G.cy(j), 0, G.u * 0.62, [[0, st.threatMine ? `rgba(255,200,40,${pulse})` : `rgba(255,40,40,${pulse})`], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(G.cx(i) - G.u, G.cy(j) - G.u, G.u * 2, G.u * 2); });
      }
      // nước trước: vòng mờ
      if (st.prev) ring(G.cx(st.prev.x), G.cy(st.prev.y), '#000', 0.18, r * 1.18, G.u * 0.05);
      // quân
      const drops = new Map(anims.filter((a) => a.type === 'drop').map((a) => [a.x + ',' + a.y, a]));
      const hop = anims.find((a) => a.type === 'hop');
      const lineSet = st.line ? new Map(st.line.map(([a, b], k) => [a + ',' + b, k])) : null;
      if (cells) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const v = cells[j * N + i]; if (!v) continue;
        let x = G.cx(i), y = G.cy(j), sc = 1, prog = 1;
        const d = drops.get(i + ',' + j);
        if (d) { const k = Math.min(1, (t - d.t) / 220); sc = 0.4 + 0.6 * ease.back(k); prog = Math.min(1, (t - d.t) / 200); y -= (1 - ease.out(k)) * G.u * 0.25; }
        const lk = lineSet && lineSet.get(i + ',' + j);
        if (hop && lk != null) { const f = (t - hop.t) / 90 - lk; if (f > 0 && f < 2.2) y -= Math.sin((f / 2.2) * Math.PI) * G.u * 0.22; }
        ctx.save();
        if (st.line && lk == null) ctx.globalAlpha = 0.45;
        if (sc !== 1) { ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y); }
        drawPiece(v, x, y, r, i * 31 + j, prog, t);
        ctx.restore();
      }
      // nước vừa đánh: vòng sáng màu phe
      if (st.last && !st.line) { const p = st.last.p || 1; ring(G.cx(st.last.x), G.cy(st.last.y), skin.mark[p], 0.85, r * 1.22, G.u * 0.06); }
      // gợn sóng khi đặt quân
      anims.filter((a) => a.type === 'drop').forEach((a) => { const k = (t - a.t) / 420; if (k > 0 && k < 1) ring(G.cx(a.x), G.cy(a.y), skin.mark[a.p || 1], (1 - k) * 0.7, r * (1 + k * 1.4), G.u * 0.05 * (1 - k) + 1); });
      // quân ma / chờ xác nhận
      const g = st.pending || st.ghost;
      if (g && st.myTurn && cells && !cells[g.y * N + g.x]) {
        const x = G.cx(g.x), y = G.cy(g.y);
        if (st.pending) {
          const b = reduce ? 0 : Math.sin(t / 160) * G.u * 0.05;
          ctx.save(); ctx.globalAlpha = 0.9; drawPiece(g.p, x, y + b, r, 7, 1, t); ctx.restore();
          ring(x, y, '#ff8f1f', reduce ? 0.85 : 0.6 + 0.4 * Math.sin(t / 160), r * 1.3, G.u * 0.07);
        } else {
          ctx.save(); ctx.globalAlpha = 0.38; drawPiece(g.p, x, y, r, 7, 1, t); ctx.restore();
          ctx.save(); ctx.strokeStyle = 'rgba(255,207,51,0.7)'; ctx.lineWidth = G.u * 0.04; rr(ctx, x - G.u / 2 + 1, y - G.u / 2 + 1, G.u - 2, G.u - 2, G.u * 0.12); ctx.stroke(); ctx.restore();
        }
      }
      // tia thắng
      if (st.line && st.line.length) {
        const la = anims.find((a) => a.type === 'line');
        const k = reduce || !la ? 1 : ease.out(Math.min(1, (t - la.t) / 450));
        const a = st.line[0], b = st.line[st.line.length - 1];
        const x0 = G.cx(a[0]), y0 = G.cy(a[1]), x1 = G.cx(b[0]), y1 = G.cy(b[1]), xe = x0 + (x1 - x0) * k, ye = y0 + (y1 - y0) * k;
        const col = skin.win === 'rgb' ? (reduce ? '#7ad8ff' : `hsl(${(t / 8) % 360},100%,65%)`) : st.winMine === false ? '#ff5a4a' : skin.win;
        ctx.save(); ctx.lineCap = 'round';
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = col; ctx.globalAlpha = 0.35; ctx.lineWidth = G.u * 0.5; ctx.shadowColor = col; ctx.shadowBlur = G.u * 0.6;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(xe, ye); ctx.stroke();
        ctx.shadowBlur = 0; ctx.globalAlpha = 0.95; ctx.lineWidth = G.u * 0.12; ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = G.u * 0.04; ctx.stroke();
        ctx.restore();
        if (!reduce && la && t - la.t < 1800 && Math.random() < 0.6) { const q = Math.random(); parts.push({ x: x0 + (x1 - x0) * q * k, y: y0 + (y1 - y0) * q * k, vx: (Math.random() - 0.5) * G.u * 0.06, vy: -Math.random() * G.u * 0.06, t, life: 700, col }); }
      }
      // hạt lấp lánh
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i], k = (t - p.t) / p.life;
        if (k >= 1) { parts.splice(i, 1); continue; }
        p.x += p.vx; p.y += p.vy; p.vy += G.u * 0.002;
        ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = p.col; ctx.translate(p.x, p.y); ctx.rotate(k * 3);
        const s = G.u * 0.08 * (1 - k * 0.5); ctx.fillRect(-s / 2, -s * 1.5, s, s * 3); ctx.fillRect(-s * 1.5, -s / 2, s * 3, s);
        ctx.restore();
      }
    }
    let lastPaint = 0;
    function loop() {
      const t = now();
      for (let i = anims.length - 1; i >= 0; i--) if (t - anims[i].t > anims[i].dur) anims.splice(i, 1);
      // Chỉ còn hiệu ứng nền (viền nhấp nháy, nước nguy hiểm, skin động): 30 hình/giây là đủ, đỡ nóng máy.
      // Quân đang rơi / hạt / đường thắng vẫn vẽ mỗi khung cho mượt.
      const hot = anims.length || parts.length;
      if (hot || t - lastPaint >= AMB - 4) { lastPaint = t; paint(); }
      const busy = hot || (!reduce && (st.pending || skin.anim || (st.line && skin.win === 'rgb')));
      if (!busy || document.hidden) { raf = 0; return; }
      if (hot) { raf = requestAnimationFrame(loop); return; }
      // chỉ còn hiệu ứng nền: ngủ tới khung kế tiếp, không thức 60 lần/giây
      raf = -1; ambT = setTimeout(() => { ambT = 0; raf = requestAnimationFrame(loop); }, AMB);
    }
    const AMB = root.matchMedia && root.matchMedia('(pointer: coarse)').matches ? 100 : 33;   // 17/11 arcade-perf: điện thoại 10 hình/giây
    let ambT = 0;
    // có hoạt ảnh mới (quân rơi, hạt) lúc đang ngủ → dậy ngay
    const kick = () => { if (raf === -1 && ambT) { clearTimeout(ambT); ambT = 0; raf = 0; } if (!raf) raf = requestAnimationFrame(loop); };

    const api = {
      setSkin, get skin() { return skinId; },
      set(next) { st = Object.assign({}, st, next); kick(); },
      drop(x, y, p) { if (!reduce) anims.push({ type: 'drop', x, y, p, t: now(), dur: 480 }); kick(); },
      win() { if (!reduce) { const t = now(); anims.push({ type: 'line', t, dur: 2000 }); anims.push({ type: 'hop', t: t + 380, dur: 1200 }); } kick(); },
      fit(w, h) {
        dpr = Math.min(root.matchMedia && root.matchMedia('(pointer: coarse)').matches ? 1.5 : 2, root.devicePixelRatio || 1);   // 17/11 arcade-perf
        css = Math.max(120, Math.floor(Math.min(w, h)));
        const D = Math.round(css * dpr);
        canvas.width = D; canvas.height = D; canvas.style.width = canvas.style.height = css + 'px';
        G = geo(D, skin.margin); buildBg(); paint(); kick();
        return css;
      },
      cellAt(clientX, clientY) {
        const r2 = canvas.getBoundingClientRect(), k = G.D / r2.width;
        const x = Math.floor(((clientX - r2.left) * k - G.m) / G.u), y = Math.floor(((clientY - r2.top) * k - G.m) / G.u);
        return x >= 0 && y >= 0 && x < N && y < N ? { x, y } : null;
      },
      cellCenter(i, j) { const r2 = canvas.getBoundingClientRect(), k = r2.width / G.D; return { x: r2.left + G.cx(i) * k, y: r2.top + G.cy(j) * k, cell: G.u * k }; },
    };
    canvas.width = canvas.height = 512;
    setSkin(o.skin || 'b_giay');
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    return api;
  }

  /* Ảnh xem trước: góc 6×6 ô có vài quân, vẽ HD ở px thiết bị (cache theo id + cỡ) */
  const thumbCache = new Map();
  CaroBoard.thumb = function (id, px) {
    const sk = getSkin(id) || SKINS.b_giay, dpr = Math.min(2, root.devicePixelRatio || 1);
    const D = Math.round(px * dpr * 2.5), G = geo(D, sk.margin), key = id + '|' + D;
    let src = thumbCache.get(key);
    if (!src) {
      const [b, bc] = mk(D, D); sk.board(bc, G); const pc = new Map();
      [[6, 6, 1], [7, 7, 2], [7, 6, 1], [8, 8, 2], [8, 6, 1], [6, 8, 2]].forEach(([i, j, p]) => { const s = pieceSprite(sk, pc, p, G.u * 0.4, i * 31 + j, 1); bc.drawImage(s.cv, Math.round(G.cx(i) - s.R), Math.round(G.cy(j) - s.R)); });
      src = { b, G }; thumbCache.set(key, src);
    }
    const cut = src.G.u * 6, sx = src.G.m + src.G.u * 4;
    const [o, oc] = mk(px * dpr, px * dpr); oc.imageSmoothingQuality = 'high';
    oc.drawImage(src.b, sx, sx, cut, cut, 0, 0, px * dpr, px * dpr);
    o.style.width = o.style.height = px + 'px'; o.className = 'thumb';
    return o;
  };
  CaroBoard.SKINS = Object.keys(SKINS);
  CaroBoard.NAMES = Object.fromEntries(Object.entries(SKINS).map(([k, v]) => [k, v.name]));
  root.CaroBoard = CaroBoard;
})(window);
