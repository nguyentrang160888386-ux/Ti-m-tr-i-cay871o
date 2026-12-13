/* Cờ Caro – đồ trang trí hồ sơ bản HD (vector minh hoạ, cel-shading).
   Thay cho cosmetics.js (cùng API window.CaroCos). Vẽ Canvas 2D ở độ phân giải thiết bị
   (css × devicePixelRatio), cache theo khoá, trả <img src="data:..."> dùng được trong innerHTML.
   Phong cách: viền tối mảnh, mảng phẳng + gradient nhẹ, highlight sắc, phát sáng mềm,
   ánh sáng trên-trái — khớp các skin quán HD (hextech, y2k, trang_bang, long_kim...).
   Phụ thuộc: arcade/pixel.js (window.Px.lookOf) để lấy màu da/tóc/áo/kiểu tóc từ lookSeed.
   Thiết kế: caro/docs/META_DESIGN.md (mục 1.4, 3, 4). */
(function (root) {
  'use strict';

  const SIDE = { x: '#e8432f', o: '#2f86e0' };
  const RARITY = { common: '#9a9aa8', rare: '#3d8bff', epic: '#a05cf0', legendary: '#ffc400', unique: '#ff5a2e' };
  const TAU = Math.PI * 2;
  const U = 96; // hệ toạ độ khung avatar (24 css px × 4)
  const HAS_DOC = typeof document !== 'undefined';
  const FONT = "'Be Vietnam Pro','Baloo 2',system-ui,sans-serif";

  let K = 1;   // device px trên mỗi đơn vị (cho shadowBlur)
  let LW = 1;  // nét viền chuẩn theo đơn vị hiện tại

  /* ------------------------------------------------------------ tiện ích màu + hình */
  function rgbOf(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    const A = rgbOf(a), B = rgbOf(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  const lt = (h, t) => mix(h, '#ffffff', t);
  const dk = (h, t) => mix(h, '#000000', t);
  function rgba(h, a) { const [r, g, b] = rgbOf(h); return `rgba(${r},${g},${b},${a})`; }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function lg(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / Math.max(1, stops.length - 1), s)));
    return g;
  }
  function rg(c, x, y, r0, r1, stops, fx, fy) {
    const g = c.createRadialGradient(fx == null ? x : fx, fy == null ? y : fy, r0, x, y, r1);
    stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / Math.max(1, stops.length - 1), s)));
    return g;
  }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function fs(c, fill, ol, w) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (ol) { c.strokeStyle = ol; c.lineWidth = w || LW; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  }
  function glow(c, col, blur) { c.shadowColor = col; c.shadowBlur = blur * K; }
  function noGlow(c) { c.shadowBlur = 0; c.shadowColor = 'rgba(0,0,0,0)'; }
  function poly(c, pts, close) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (close !== false) c.closePath(); }
  function setScale(px, units) {
    K = px / units;
    LW = Math.max(0.85, Math.min(2.3, K * 1.25)) / K;
  }
  function sparkle(c, x, y, r, col) {
    c.save();
    glow(c, col || '#fff2a8', r * 1.6);
    const q = r * 0.2;
    c.beginPath(); c.moveTo(x, y - r);
    c.quadraticCurveTo(x + q, y - q, x + r, y); c.quadraticCurveTo(x + q, y + q, x, y + r);
    c.quadraticCurveTo(x - q, y + q, x - r, y); c.quadraticCurveTo(x - q, y - q, x, y - r);
    c.fillStyle = col || '#fff2a8'; c.fill();
    noGlow(c); circ(c, x, y, r * 0.22); c.fillStyle = '#ffffff'; c.fill();
    c.restore();
  }
  function desat(cv, amt, dim) {
    const c = cv.getContext('2d');
    const d = c.getImageData(0, 0, cv.width, cv.height), a = d.data, m = dim == null ? 1 : dim;
    for (let i = 0; i < a.length; i += 4) {
      const l = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11;
      a[i] = (a[i] + (l - a[i]) * amt) * m; a[i + 1] = (a[i + 1] + (l - a[i + 1]) * amt) * m; a[i + 2] = (a[i + 2] + (l - a[i + 2]) * amt) * m;
    }
    c.putImageData(d, 0, 0);
  }
  function spline(P, per) {
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < per; j++) {
        const t = j / per, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    out.push(P[P.length - 1].slice());
    return out;
  }
  function hash(n) { let s = (n >>> 0) ^ 0x5bd1e995; s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d); s = Math.imul(s ^ (s >>> 12), 0x297a2d39); return (s ^ (s >>> 15)) >>> 0; }
  function text(c, str, x, y, size, fill, ol, weight) {
    c.font = `${weight || 900} ${size}px ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (ol) { c.lineWidth = size * 0.28; c.strokeStyle = ol; c.lineJoin = 'round'; c.strokeText(str, x, y); }
    c.fillStyle = fill; c.fillText(str, x, y);
  }
  function plate(c, str, cx, cy, P) {
    const size = P.size || 8.5;
    c.font = `900 ${size}px ${FONT}`;
    const w = Math.max(size * 1.4, c.measureText(str).width + size * 1.1), h = size * 1.45;
    c.beginPath(); rr(c, cx - w / 2, cy - h / 2, w, h, h * 0.32);
    fs(c, lg(c, 0, cy - h / 2, 0, cy + h / 2, [P.hi, P.face, P.sh]), P.ol, LW);
    c.beginPath(); rr(c, cx - w / 2 + 1.1, cy - h / 2 + 1.1, w - 2.2, h - 2.2, h * 0.25);
    c.strokeStyle = P.rim || 'rgba(255,255,255,.35)'; c.lineWidth = LW * 0.8; c.stroke();
    text(c, str, cx, cy + size * 0.06, size, P.ink, P.inkOl);
  }

  /* ------------------------------------------------------------ chân dung chibi (hệ 64) */
  const INK = '#1d1424';
  function portraitLook(seed) {
    const P = root.Px;
    if (P && P.lookOf) return P.lookOf(seed >>> 0);
    return { skin: '#f2c08f', hair: '#2a1c1c', shirt: '#1e88e5', style: 'short', cap: '#e53935', phone: true };
  }
  function locks(c, pts) { // pts xen kẽ đỉnh lọn (xuống) / khe (lên); vẽ cong
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const down = b[1] > a[1];
      const cx = down ? b[0] + (a[0] - b[0]) * 0.15 : a[0] + (b[0] - a[0]) * 0.85;
      const cy = down ? a[1] + (b[1] - a[1]) * 0.35 : b[1] + (a[1] - b[1]) * 0.55;
      c.quadraticCurveTo(cx, cy, b[0], b[1]);
    }
  }
  function drawPortrait(c, seed, dead, lw) {
    const L = portraitLook(seed), hs = hash(seed + 7);
    const skin = L.skin, hair = L.hair, shirt = L.shirt;
    const sk1 = lt(skin, 0.3), sk3 = mix(skin, '#7a3424', 0.3), skO = mix(skin, '#3a1410', 0.62);
    const h1 = lt(hair, hair === '#2a1c1c' || hair === '#1f2a44' ? 0.42 : 0.38), h3 = dk(hair, 0.42);
    const hairOl = dk(hair, 0.7);
    const IRIS = ['#7a4a2a', '#3d6ab0', '#6a3fa0', '#2f8a5a', '#a0522d'];
    const iris = IRIS[hs % 5];
    const ACC = ['#4fe3ff', '#ff5fb0', '#7dff6a', '#ffb02e'];
    const acc = ACC[(hs >>> 3) % 4];
    const expr = (hs >>> 6) % 4, detail = (hs >>> 9) % 4;

    // nền phòng máy tối + ánh màn hình xanh hắt từ dưới
    c.fillStyle = lg(c, 0, 0, 0, 64, ['#2a2350', '#171b3a', '#0b1226']); c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(140,160,255,.08)';
    c.beginPath(); rr(c, 3, 3, 16, 11, 2); rr(c, 22, 3, 16, 11, 2); rr(c, 41, 3, 20, 11, 2); c.fill();
    c.fillStyle = rg(c, 32, 76, 2, 54, [[0, 'rgba(120,230,255,.75)'], [0.42, 'rgba(60,150,255,.25)'], [1, 'rgba(40,90,220,0)']]);
    c.fillRect(0, 0, 64, 64);
    [[8, 20, 2.2, 'rgba(255,110,200,.22)'], [56, 24, 2.6, 'rgba(90,220,255,.22)'], [52, 8, 1.6, 'rgba(255,220,120,.25)']].forEach(([x, y, r, col]) => { circ(c, x, y, r); c.fillStyle = col; c.fill(); });

    // tóc sau
    if (L.style !== 'cap') {
      ell(c, 32, 27, 19.3, 18); fs(c, lg(c, 0, 9, 0, 45, [hair, h3]), hairOl, lw);
    }
    if (L.style === 'long') {
      [1, -1].forEach((s) => {
        c.save(); if (s < 0) { c.translate(64, 0); c.scale(-1, 1); }
        c.beginPath(); c.moveTo(14, 24); c.bezierCurveTo(9, 36, 9, 50, 12, 60); c.quadraticCurveTo(17, 62, 23, 57);
        c.bezierCurveTo(19, 49, 18, 38, 20, 28); c.closePath();
        fs(c, lg(c, 10, 0, 22, 0, [h3, hair]), hairOl, lw);
        c.restore();
      });
    }
    // cổ + thân
    c.beginPath(); rr(c, 27, 37, 10, 12, 3); fs(c, sk3, skO, lw);
    c.beginPath(); c.moveTo(1, 65); c.bezierCurveTo(2, 54, 9, 48.5, 21, 46.2); c.lineTo(43, 46.2); c.bezierCurveTo(55, 48.5, 62, 54, 63, 65); c.closePath();
    fs(c, lg(c, 0, 46, 0, 64, [lt(shirt, 0.18), shirt, dk(shirt, 0.28)]), dk(shirt, 0.7), lw);
    c.save(); c.clip();
    c.fillStyle = lg(c, 10, 0, 62, 0, ['rgba(255,255,255,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.28)']); c.fillRect(0, 44, 64, 22);
    if (detail === 0) { circ(c, 42.5, 56.5, 2.6); fs(c, 'rgba(255,255,255,.85)', null); circ(c, 42.5, 56.5, 1.2); fs(c, shirt, null); }
    if (detail === 1) { c.fillStyle = rgba(lt(shirt, 0.55), 0.85); c.fillRect(0, 56, 64, 2.6); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, 58.6, 64, 0.8); }
    if (detail === 2) { c.strokeStyle = dk(shirt, 0.45); c.lineWidth = lw; c.beginPath(); c.moveTo(32, 52); c.lineTo(32, 65); c.stroke(); c.fillStyle = '#d8dce6'; c.fillRect(31.2, 53, 1.6, 2.4); }
    if (detail === 3) { c.beginPath(); rr(c, 38, 54, 7, 6, 1); fs(c, null, dk(shirt, 0.45), lw * 0.8); }
    // ánh màn hình viền vai trái
    c.beginPath(); c.moveTo(2, 64); c.bezierCurveTo(3, 54, 9.5, 49, 21, 46.8);
    c.strokeStyle = 'rgba(150,235,255,.7)'; c.lineWidth = lw * 1.4; c.stroke();
    c.restore();
    // cổ áo chữ V + ve áo
    c.beginPath(); c.moveTo(26.5, 46); c.lineTo(32, 52.5); c.lineTo(37.5, 46); c.closePath(); fs(c, sk3, skO, lw);
    const col = lt(shirt, 0.42);
    [1, -1].forEach((s) => {
      c.save(); if (s < 0) { c.translate(64, 0); c.scale(-1, 1); }
      c.beginPath(); c.moveTo(25.5, 45); c.lineTo(32, 53); c.lineTo(27.5, 56); c.lineTo(21.5, 47); c.closePath();
      fs(c, lg(c, 22, 45, 30, 56, [lt(col, 0.3), col]), dk(shirt, 0.7), lw);
      c.restore();
    });

    // tai
    [[14.5, 31], [49.5, 31]].forEach(([x, y]) => { ell(c, x, y, 3.2, 4.2); fs(c, skin, skO, lw); ell(c, x, y + 0.3, 1.4, 2.2); fs(c, sk3, null); });
    // đầu
    c.beginPath(); c.moveTo(14.2, 27); c.bezierCurveTo(14.2, 15, 22, 10, 32, 10); c.bezierCurveTo(42, 10, 49.8, 15, 49.8, 27);
    c.bezierCurveTo(49.8, 37, 42.5, 44.6, 32, 44.6); c.bezierCurveTo(21.5, 44.6, 14.2, 37, 14.2, 27); c.closePath();
    fs(c, rg(c, 32, 30, 4, 24, [sk1, skin, sk3], 26, 22), skO, lw);
    // ánh màn hình dưới cằm
    c.save(); c.clip();
    c.fillStyle = lg(c, 0, 36, 0, 46, ['rgba(120,230,255,0)', 'rgba(120,230,255,.35)']); c.fillRect(10, 36, 44, 10);
    // bóng tóc trên trán
    ell(c, 32, 17, 19, 9.5); c.fillStyle = rgba(sk3, 0.55); c.fill();
    c.restore();

    // mặt
    const ex = [25, 39], ey = 32.6;
    if (dead) {
      ex.forEach((x) => {
        c.beginPath(); c.moveTo(x - 2.8, ey - 2.8); c.lineTo(x + 2.8, ey + 2.8); c.moveTo(x + 2.8, ey - 2.8); c.lineTo(x - 2.8, ey + 2.8);
        c.strokeStyle = INK; c.lineWidth = lw * 1.9; c.lineCap = 'round'; c.stroke();
      });
      c.beginPath(); c.moveTo(27.5, 40); c.quadraticCurveTo(29.2, 38.6, 30.8, 40); c.quadraticCurveTo(32.4, 41.4, 34, 40); c.quadraticCurveTo(35.4, 38.8, 36.6, 40);
      c.strokeStyle = INK; c.lineWidth = lw * 1.2; c.stroke();
      // giọt mồ hôi
      c.beginPath(); c.moveTo(45, 22); c.quadraticCurveTo(47.6, 26.5, 45, 27.5); c.quadraticCurveTo(42.4, 26.5, 45, 22); fs(c, '#bfe8ff', '#3a5a7a', lw * 0.8);
    } else {
      // má hồng
      [[20.3, 38], [43.7, 38]].forEach(([x, y]) => { ell(c, x, y, 3.6, 2.1); c.fillStyle = 'rgba(255,110,130,.42)'; c.fill(); });
      ex.forEach((x) => {
        ell(c, x, ey, 3.4, 4.5); fs(c, lg(c, 0, ey - 4.5, 0, ey + 4.5, ['#120a18', dk(iris, 0.35), lt(iris, 0.15)]), null);
        ell(c, x, ey + 1.6, 2.1, 2.2); c.fillStyle = rgba(lt(iris, 0.45), 0.55); c.fill();
        c.beginPath(); c.ellipse(x, ey, 3.75, 4.75, 0, Math.PI * 1.08, Math.PI * 1.92);
        c.strokeStyle = INK; c.lineWidth = lw * 1.7; c.lineCap = 'round'; c.stroke();
        circ(c, x - 1.15, ey - 1.6, 1.45); c.fillStyle = '#ffffff'; c.fill();
        circ(c, x + 1.35, ey + 1.7, 0.7); c.fill();
      });
      // lông mày
      [[22, 26.9, 28, 26.1], [42, 26.9, 36, 26.1]].forEach(([a, b, d, e]) => {
        c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2, b - 1.6, d, e); c.strokeStyle = h3; c.lineWidth = lw * 1.5; c.lineCap = 'round'; c.stroke();
      });
      // mũi
      c.beginPath(); c.moveTo(31.4, 36.2); c.quadraticCurveTo(32.3, 36.9, 33, 36.3); c.strokeStyle = rgba(skO, 0.6); c.lineWidth = lw * 0.9; c.stroke();
      // miệng
      c.lineCap = 'round';
      if (expr === 1) {
        c.beginPath(); c.moveTo(28.6, 39.3); c.quadraticCurveTo(32, 39.8, 35.4, 39.3); c.quadraticCurveTo(34.8, 43.4, 32, 43.4); c.quadraticCurveTo(29.2, 43.4, 28.6, 39.3); c.closePath();
        fs(c, '#7a1f2e', INK, lw * 0.9);
        ell(c, 32, 42.2, 2, 1); c.fillStyle = '#ff7f92'; c.fill();
        c.fillStyle = '#fff'; c.fillRect(29.6, 39.4, 4.8, 0.9);
      } else if (expr === 2) {
        c.beginPath(); c.moveTo(29, 39.6); c.quadraticCurveTo(30.5, 41.6, 32, 39.8); c.quadraticCurveTo(33.5, 41.6, 35, 39.6);
        c.strokeStyle = INK; c.lineWidth = lw * 1.1; c.stroke();
      } else if (expr === 3) {
        c.beginPath(); c.moveTo(29.2, 40.4); c.quadraticCurveTo(32.5, 41.6, 35.4, 39); c.strokeStyle = INK; c.lineWidth = lw * 1.1; c.stroke();
      } else {
        c.beginPath(); c.moveTo(29.4, 39.6); c.quadraticCurveTo(32, 42.2, 34.6, 39.6); c.strokeStyle = INK; c.lineWidth = lw * 1.1; c.stroke();
      }
    }

    // tóc trước
    const hairFill = lg(c, 0, 6, 0, 32, [lt(hair, 0.12), hair, dk(hair, 0.18)]);
    const shine = (cx, cy, r, a0, a1, w) => { c.beginPath(); c.arc(cx, cy, r, a0, a1); c.strokeStyle = rgba(h1, 0.95); c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
    if (L.style === 'short' || L.style === 'long') {
      c.beginPath(); c.moveTo(13.8, 32); c.bezierCurveTo(12, 18, 20, 8.5, 32, 8.5); c.bezierCurveTo(44, 8.5, 52, 18, 50.2, 32);
      if (L.style === 'short') locks(c, [[50.2, 32], [47.6, 26.4], [44.6, 19.5], [40.6, 25.6], [36.4, 18.6], [31.8, 25.4], [27.4, 18.8], [23.2, 25.8], [19.8, 19.8], [16.4, 26.6], [13.8, 32]]);
      else locks(c, [[50.2, 32], [48, 25], [44, 17.5], [38.5, 25.6], [32.5, 17], [27, 24.8], [22.5, 17.5], [17.5, 26.5], [13.8, 32]]);
      c.closePath(); fs(c, hairFill, hairOl, lw);
      // lớp lọn tối + tia sáng
      c.save(); c.clip();
      [[24, 10, 21, 22], [33, 10, 33, 20], [42, 11, 45, 21]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + (d - a) * 0.2, (b + e) / 2, d, e); c.strokeStyle = rgba(h3, 0.75); c.lineWidth = lw * 0.9; c.stroke(); });
      c.restore();
      shine(32, 26, 14.5, Math.PI * 1.15, Math.PI * 1.42, 2.3); shine(32, 26, 14.5, Math.PI * 1.5, Math.PI * 1.58, 2.3);
      if (L.style === 'long') {
        [1, -1].forEach((s) => {
          c.save(); if (s < 0) { c.translate(64, 0); c.scale(-1, 1); }
          c.beginPath(); c.moveTo(14.2, 27); c.bezierCurveTo(12, 36, 12.4, 44, 15.5, 51); c.quadraticCurveTo(17.5, 49, 19, 50.5);
          c.bezierCurveTo(17.2, 43, 17.4, 35, 19.6, 27.5); c.closePath();
          fs(c, lg(c, 12, 0, 20, 0, [hair, lt(hair, 0.1)]), hairOl, lw);
          c.restore();
        });
      }
    } else if (L.style === 'spiky') {
      poly(c, [[13.8, 32], [12.4, 23], [6.5, 18.5], [13.6, 15.6], [12.6, 7.2], [20.8, 10.2], [23.6, 1.6], [29.8, 8.2], [36, 0.6], [39.8, 8.4], [47.8, 3.4], [46.8, 12], [56, 12.6], [51, 19.2], [55.6, 24.2], [50.2, 32],
        [47.4, 26.4], [45.5, 18.8], [41.2, 25.2], [37.2, 18.4], [32.6, 25.4], [28.4, 18.8], [24, 25.6], [20.2, 19.4], [16.8, 26.4]]);
      fs(c, hairFill, hairOl, lw);
      c.save(); c.clip();
      [[22, 4, 22, 20], [33, 3, 32, 20], [43, 6, 44, 19]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.strokeStyle = rgba(h3, 0.7); c.lineWidth = lw * 0.9; c.stroke(); });
      c.restore();
      poly(c, [[19.5, 12.5], [24, 4.5], [25.6, 11.5]]); c.fillStyle = rgba(h1, 0.95); c.fill();
      poly(c, [[30.5, 10.5], [35.6, 3.6], [36.2, 10.2]]); c.fill();
      shine(32, 26, 14.5, Math.PI * 1.17, Math.PI * 1.32, 2);
    } else { // cap
      [1, -1].forEach((s) => {
        c.save(); if (s < 0) { c.translate(64, 0); c.scale(-1, 1); }
        poly(c, [[13.6, 22], [13.8, 33], [16, 30], [17.4, 34], [19.4, 26], [20, 22]]); fs(c, hairFill, hairOl, lw);
        c.restore();
      });
      const cap = L.cap;
      // bóng vành mũ trên trán
      c.save(); c.beginPath(); c.moveTo(14.2, 27); c.bezierCurveTo(14.2, 15, 22, 10, 32, 10); c.bezierCurveTo(42, 10, 49.8, 15, 49.8, 27); c.closePath(); c.clip();
      ell(c, 32, 28.5, 18, 5); c.fillStyle = rgba(sk3, 0.7); c.fill(); c.restore();
      c.beginPath(); c.moveTo(12.8, 25); c.bezierCurveTo(12.8, 12.5, 21.5, 7.2, 32, 7.2); c.bezierCurveTo(42.5, 7.2, 51.2, 12.5, 51.2, 25); c.closePath();
      fs(c, rg(c, 32, 18, 2, 22, [lt(cap, 0.32), cap, dk(cap, 0.32)], 25, 10), dk(cap, 0.72), lw);
      c.save(); c.clip();
      [[32, 7.5, 23, 25], [32, 7.5, 41, 25]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + (d < a ? -3 : 3), 14, d, e); c.strokeStyle = rgba(dk(cap, 0.5), 0.6); c.lineWidth = lw * 0.9; c.stroke(); });
      c.restore();
      circ(c, 32, 7.6, 1.6); fs(c, lt(cap, 0.25), dk(cap, 0.72), lw * 0.8);
      // logo
      circ(c, 32, 16.2, 3.6); fs(c, '#ffffff', dk(cap, 0.72), lw * 0.8);
      poly(c, [[32, 13.6], [32.8, 15.5], [34.6, 15.6], [33.2, 16.9], [33.7, 18.8], [32, 17.8], [30.3, 18.8], [30.8, 16.9], [29.4, 15.6], [31.2, 15.5]]); fs(c, cap, null);
      // vành
      c.beginPath(); c.moveTo(9, 24.6); c.quadraticCurveTo(32, 17.2, 55, 24.6); c.quadraticCurveTo(58, 30.5, 53, 33); c.quadraticCurveTo(32, 26.4, 11, 33); c.quadraticCurveTo(6, 30.5, 9, 24.6); c.closePath();
      fs(c, lg(c, 0, 19, 0, 33, [lt(cap, 0.28), cap, dk(cap, 0.3)]), dk(cap, 0.72), lw);
      c.save(); c.clip();
      [0.35, 0.6].forEach((k) => { c.beginPath(); c.moveTo(9 + k * 1.5, 24.6 + k * 6.5); c.quadraticCurveTo(32, 17.2 + k * 7.6, 55 - k * 1.5, 24.6 + k * 6.5); c.strokeStyle = rgba(dk(cap, 0.55), 0.55); c.lineWidth = lw * 0.6; c.stroke(); });
      c.restore();
      c.beginPath(); c.moveTo(11, 25.4); c.quadraticCurveTo(32, 18.6, 53, 25.4); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = lw * 0.8; c.stroke();
      shine(32, 24, 15.5, Math.PI * 1.17, Math.PI * 1.36, 2);
    }

    // tai nghe gaming
    if (L.phone) {
      c.beginPath(); c.ellipse(32, 27, 20.6, 19.4, 0, Math.PI * 1.04, Math.PI * 1.96);
      c.strokeStyle = '#141620'; c.lineWidth = 4.4; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#3b4054'; c.lineWidth = 2.4; c.stroke();
      c.beginPath(); c.ellipse(32, 27, 20.6, 19.4, 0, Math.PI * 1.25, Math.PI * 1.55); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.9; c.stroke();
      // mic
      c.beginPath(); c.moveTo(13, 36); c.quadraticCurveTo(14.5, 43.5, 23.5, 42.4); c.strokeStyle = '#141620'; c.lineWidth = 2.2; c.stroke();
      c.strokeStyle = '#3b4054'; c.lineWidth = 1; c.stroke();
      ell(c, 24.6, 42.2, 2.1, 1.7); fs(c, '#2a2e3e', '#0c0d14', lw * 0.8);
      [[8.6, 1], [55.4, -1]].forEach(([x]) => {
        c.beginPath(); rr(c, x - 4.3, 23.5, 8.6, 14.5, 3.6); fs(c, lg(c, 0, 23.5, 0, 38, ['#4a5068', '#262a3a', '#12141e']), '#0a0b12', lw);
        c.save(); glow(c, acc, 3);
        c.beginPath(); rr(c, x - 2.2, 26, 4.4, 9.5, 2.2); c.strokeStyle = acc; c.lineWidth = 1.1; c.stroke();
        c.restore();
        c.beginPath(); c.moveTo(x - 3, 25); c.lineTo(x - 1, 24.4); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.8; c.stroke();
      });
    }
  }
  const portraitCache = new Map();
  // look: số (chibi tự vẽ) HOẶC ngoại hình chủ quán { sex, skin, wear, dye, … } → chân dung vẽ tay của game (AvatarAssets.portrait)
  const lookKey = (l) => (l && typeof l === 'object' ? JSON.stringify(l) : String(l >>> 0));
  function ownerPortrait(av, px, dead) {
    // avatar-hd.js khai báo `const AvatarAssets` ở cấp script → là biến toàn cục nhưng không gắn vào window
    const A = root.AvatarAssets || (typeof AvatarAssets !== 'undefined' ? AvatarAssets : null); if (!A || !A.portrait) return null;
    let p = null; try { p = A.portrait(av, px); } catch (e) { p = null; }
    if (!p) return null;
    const cv = mk(px, px), c = cv.getContext('2d');
    // nền màn hình xanh như chibi cũ, rồi đặt chân dung chủ quán
    c.fillStyle = rg(c, px * 0.5, px * 0.35, px * 0.05, px * 0.75, [[0, '#3a4f86'], [0.6, '#1f2747'], [1, '#121628']]); c.fillRect(0, 0, px, px);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(p, 0, 0, px, px);
    if (dead) desat(cv, 0.92, 0.82);
    return cv;
  }
  function portraitCanvas(seed, px, dead) {
    const key = lookKey(seed) + '|' + px + '|' + (dead ? 1 : 0);
    let cv = portraitCache.get(key);
    if (cv) return cv;
    if (seed && typeof seed === 'object') {
      cv = ownerPortrait(seed, px, dead);
      if (cv) { if (portraitCache.size > 300) portraitCache.clear(); portraitCache.set(key, cv); return cv; }
      seed = 1;
    }
    cv = mk(px, px);
    const c = cv.getContext('2d');
    const k = px / 64, lwd = Math.max(0.8, Math.min(2.1, k * 1.15));
    c.scale(k, k);
    const sK = K; K = k;
    drawPortrait(c, seed >>> 0, dead, lwd / k);
    K = sK;
    if (dead) desat(cv, 0.92, 0.82);
    if (portraitCache.size > 300) portraitCache.clear();
    portraitCache.set(key, cv);
    return cv;
  }

  /* ------------------------------------------------------------ vòng khung dùng chung (hệ 96) */
  function ringPath(c, o, i, ro, ri) { c.beginPath(); rr(c, o, o, U - 2 * o, U - 2 * o, ro); rr(c, i, i, U - 2 * i, U - 2 * i, ri); }
  function bevelRing(c, P, g) {
    const o = (g && g.o) || 1.5, i = (g && g.i) || 14, ro = (g && g.ro) || 14, ri = (g && g.ri) || 8;
    ringPath(c, o, i, ro, ri);
    c.fillStyle = P.fill || lg(c, 0, 0, U, U, [P.hi, P.mid, P.sh]); c.fill('evenodd');
    c.save(); ringPath(c, o, i, ro, ri); c.clip('evenodd');
    if (P.tex) P.tex(c);
    c.beginPath(); rr(c, o + 1.7, o + 1.7, U - 2 * o - 3.4, U - 2 * o - 3.4, ro - 1.7);
    const gl = P.gloss == null ? 1 : P.gloss;
    c.strokeStyle = lg(c, 0, 0, U, U, [`rgba(255,255,255,${0.8 * gl})`, `rgba(255,255,255,${0.18 * gl})`, 'rgba(255,255,255,0)']); c.lineWidth = 1.5; c.stroke();
    c.beginPath(); rr(c, i - 1.6, i - 1.6, U - 2 * i + 3.2, U - 2 * i + 3.2, ri + 1.6);
    c.strokeStyle = lg(c, 0, 0, U, U, ['rgba(0,0,0,.4)', 'rgba(0,0,0,.1)', 'rgba(255,255,255,.4)']); c.lineWidth = 1.5; c.stroke();
    if (P.groove !== false) {
      const m = (o + i) / 2;
      c.beginPath(); rr(c, m + 0.4, m + 0.4, U - 2 * m, U - 2 * m, (ro + ri) / 2); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.7; c.stroke();
      c.beginPath(); rr(c, m, m, U - 2 * m, U - 2 * m, (ro + ri) / 2); c.strokeStyle = rgba(P.ol, 0.45); c.lineWidth = 0.8; c.stroke();
    }
    c.restore();
    c.beginPath(); rr(c, o, o, U - 2 * o, U - 2 * o, ro); c.strokeStyle = P.ol; c.lineWidth = LW * 1.15; c.stroke();
    c.beginPath(); rr(c, i, i, U - 2 * i, U - 2 * i, ri); c.lineWidth = LW; c.stroke();
  }
  function rivet(c, x, y, r, P) {
    P = P || { hi: '#ffffff', mid: '#c4c8d4', sh: '#5a5e6e', ol: '#22242c' };
    circ(c, x + 0.5, y + 0.7, r); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill();
    circ(c, x, y, r); fs(c, rg(c, x, y, 0.2, r, [P.hi, P.mid, P.sh], x - r * 0.4, y - r * 0.45), P.ol, LW * 0.85);
    circ(c, x - r * 0.35, y - r * 0.38, r * 0.28); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill();
  }
  const GOLD = { hi: '#fff6c4', mid: '#ffc81e', sh: '#9c6400', ol: '#3a2400' };

  /* ------------------------------------------------------------ rồng (dùng cho Long Ngai, Độc Tôn, huy hiệu Kỳ Vương) */
  function tuft(c, bx, by, tx, ty, w) {
    const nx = -(ty - by), ny = tx - bx, l = Math.hypot(nx, ny) || 1, ux = nx / l * w, uy = ny / l * w;
    c.moveTo(bx + ux, by + uy);
    c.quadraticCurveTo((bx + tx) / 2 + ux * 0.9, (by + ty) / 2 + uy * 0.9, tx, ty);
    c.quadraticCurveTo((bx + tx) / 2 - ux * 0.3, (by + ty) / 2 - uy * 0.3, bx - ux, by - uy);
  }
  function dragonHead(c, x, y, ang, s, P) {
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
    const lw = LW / s;
    // bờm lửa phía sau
    c.beginPath();
    [[-0.5, -6, -9.5, -10], [-1.5, -2.5, -11.5, -3.5], [-1, 1.5, -10.5, 3.5], [1, 4, -6.5, 9], [4, 5, 1.5, 10.5]].forEach(([a, b, d, e]) => tuft(c, a, b, d, e, 2.1));
    fs(c, lg(c, -10, 0, 2, 0, [P.mane2, P.mane]), P.ol, lw);
    // sừng (gạc nai)
    const horn = (ox, col) => {
      c.beginPath(); c.moveTo(5 + ox, -8); c.bezierCurveTo(1 + ox, -11, -3 + ox, -13, -9.5 + ox, -13.4); c.bezierCurveTo(-4 + ox, -11.2, 0 + ox, -10, 2.6 + ox, -7.2); c.closePath();
      c.moveTo(-2 + ox, -11.6); c.bezierCurveTo(-2 + ox, -14, -0.6 + ox, -15.6, 1.6 + ox, -16.4); c.bezierCurveTo(0.2 + ox, -14.6, -0.2 + ox, -13, 0 + ox, -11.2); c.closePath();
      fs(c, col, P.ol, lw);
    };
    horn(3.2, lg(c, 0, -18, 0, -7, [P.hornSh, dk(P.hornSh, 0.15)]));
    horn(0, lg(c, 0, -18, 0, -7, [P.horn, P.hornSh]));
    // miệng
    poly(c, [[10.5, 0.2], [20.2, 0.1], [19.2, 2.8], [10, 2]]); fs(c, '#7a0e14', null);
    // hàm dưới
    c.beginPath(); c.moveTo(9.5, 1.4); c.lineTo(19.4, 2.4); c.bezierCurveTo(19.9, 4.2, 18.3, 5.7, 15.6, 5.7); c.lineTo(8, 5.5); c.bezierCurveTo(5, 5.1, 3, 4.1, 2, 3.2); c.closePath();
    fs(c, lg(c, 0, 1, 0, 6, [P.belly, dk(P.belly, 0.25)]), P.ol, lw);
    // đầu + mõm
    c.beginPath(); c.moveTo(-1, -4); c.bezierCurveTo(0, -8.2, 5, -10, 9, -9.2); c.bezierCurveTo(11, -8.8, 12, -7.6, 13, -6.6);
    c.lineTo(18, -5.6); c.bezierCurveTo(20.6, -5.3, 21.6, -3.5, 21.1, -1.5); c.lineTo(20.2, 0.1); c.lineTo(11, 0.5);
    c.bezierCurveTo(8, 2, 4, 3.6, 0, 3.1); c.bezierCurveTo(-1.6, 2, -2, -1, -1, -4); c.closePath();
    fs(c, lg(c, 0, -10, 0, 3, [P.hi, P.mid, P.sh]), P.ol, lw);
    // vảy gò má + gờ mũi
    c.beginPath(); c.moveTo(2.5, -2); c.quadraticCurveTo(5, 0.6, 8.2, -0.6); c.moveTo(13.5, -6.4); c.quadraticCurveTo(16, -7.6, 18.6, -5.6);
    c.strokeStyle = rgba(P.ol, 0.6); c.lineWidth = lw * 0.8; c.stroke();
    // răng nanh
    poly(c, [[18.6, 0.1], [17.6, 2.4], [17, 0.2]]); fs(c, '#ffffff', null);
    poly(c, [[13.2, 1.9], [13.8, -0.2], [14.4, 1.95]]); fs(c, '#ffffff', null);
    // mắt
    c.beginPath(); c.moveTo(7.2, -5); c.quadraticCurveTo(9.6, -7.6, 12.2, -5.6); c.quadraticCurveTo(9.8, -3.8, 7.2, -5); c.closePath(); fs(c, P.eye, P.ol, lw * 0.8);
    ell(c, 10, -5.3, 0.55, 1.15); c.fillStyle = '#1a0606'; c.fill();
    // mày
    c.beginPath(); c.moveTo(6, -7.4); c.quadraticCurveTo(9.8, -10.4, 13.6, -7.1); c.strokeStyle = P.ol; c.lineWidth = lw * 1.6; c.stroke();
    circ(c, 19.4, -3.6, 0.6); c.fillStyle = P.ol; c.fill();
    // râu rồng
    c.beginPath(); c.moveTo(20.4, -1.4); c.bezierCurveTo(25.5, -0.2, 26.4, 5, 22.4, 7.8); c.bezierCurveTo(19.6, 10, 21, 13, 25.2, 13);
    c.moveTo(18.4, -5.6); c.bezierCurveTo(22, -9.6, 27, -9.8, 29.4, -6.4);
    c.strokeStyle = P.ol; c.lineWidth = lw * 1.9; c.stroke();
    c.strokeStyle = P.whisker; c.lineWidth = lw * 0.9; c.stroke();
    // chòm râu cằm
    c.beginPath(); tuft(c, 9, 5.4, 6, 10.5, 1.6); fs(c, P.mane, P.ol, lw);
    // highlight sắc
    c.beginPath(); c.moveTo(1.5, -6); c.quadraticCurveTo(5, -8.8, 9, -8.4); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = lw * 0.9; c.stroke();
    c.restore();
  }
  function dragonBody(c, pts, wMax, P, opt) {
    opt = opt || {};
    const n = pts.length, Lp = [], Rp = [], NN = [], TT = [], W = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const nx = -ty, ny = tx, t = i / (n - 1);
      const w = wMax * (0.16 + 0.84 * Math.pow(t, 0.5)) / 2;
      TT.push([tx, ty]); NN.push([nx, ny]); W.push(w);
      Lp.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); Rp.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    const sd = opt.spikeSide || -1;
    // vây lưng (phía ngoài)
    c.beginPath();
    for (let i = 3; i < n - 2; i += 3) {
      const p = pts[i], [nx, ny] = NN[i], [tx, ty] = TT[i], w = W[i];
      const bx = p[0] + nx * w * sd * 0.7, by = p[1] + ny * w * sd * 0.7, h = 2 + w * 0.55;
      c.moveTo(bx + tx * 1.6, by + ty * 1.6);
      c.quadraticCurveTo(bx + nx * sd * h * 0.7 + tx * 0.6, by + ny * sd * h * 0.7 + ty * 0.6, bx + nx * sd * h - tx * 1.8, by + ny * sd * h - ty * 1.8);
      c.lineTo(bx - tx * 1.6, by - ty * 1.6); c.closePath();
    }
    fs(c, P.mane, P.ol, LW * 0.85);
    // thân
    const outline = () => { c.beginPath(); Lp.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); for (let i = n - 1; i >= 0; i--) c.lineTo(Rp[i][0], Rp[i][1]); c.closePath(); };
    c.save(); glow(c, 'rgba(30,8,0,.85)', 2.2); outline(); c.fillStyle = P.ol; c.fill(); c.restore();
    outline(); c.fillStyle = P.mid; c.fill();
    c.save(); outline(); c.clip();
    c.lineCap = 'round';
    for (let i = 0; i < n - 1; i++) {
      const p = pts[i], q = pts[i + 1], [nx, ny] = NN[i], w = W[i];
      c.beginPath(); c.moveTo(p[0] + nx * sd * w * 0.62, p[1] + ny * sd * w * 0.62); c.lineTo(q[0] + nx * sd * w * 0.62, q[1] + ny * sd * w * 0.62);
      c.strokeStyle = P.hi; c.lineWidth = w * 0.45; c.stroke();
      c.beginPath(); c.moveTo(p[0] - nx * sd * w * 0.05, p[1] - ny * sd * w * 0.05); c.lineTo(q[0] - nx * sd * w * 0.05, q[1] - ny * sd * w * 0.05);
      c.strokeStyle = rgba(P.sh, 0.55); c.lineWidth = w * 0.35; c.stroke();
    }
    // bụng (phía trong)
    c.beginPath();
    for (let i = 0; i < n; i++) { const p = pts[i], [nx, ny] = NN[i], w = W[i] * -sd; const q = [p[0] + nx * w, p[1] + ny * w]; i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
    for (let i = n - 1; i >= 0; i--) { const p = pts[i], [nx, ny] = NN[i], w = W[i] * -sd * 0.25; c.lineTo(p[0] + nx * w, p[1] + ny * w); }
    c.closePath(); c.fillStyle = P.belly; c.fill();
    c.strokeStyle = rgba(dk(P.belly, 0.45), 0.85); c.lineWidth = LW * 0.6;
    c.beginPath();
    for (let i = 1; i < n; i += 1) { const p = pts[i], [nx, ny] = NN[i], w = W[i] * -sd; c.moveTo(p[0] + nx * w * 0.25, p[1] + ny * w * 0.25); c.lineTo(p[0] + nx * w, p[1] + ny * w); }
    c.stroke();
    // vảy hình chữ V lồng nhau
    c.strokeStyle = rgba(P.scale, 0.6); c.lineWidth = LW * 0.65;
    for (let i = 2; i < n - 1; i += 1) {
      const p = pts[i], [nx, ny] = NN[i], [tx, ty] = TT[i], w = W[i];
      for (const f of [0.75, 0.15]) {
        const cx = p[0] + nx * sd * w * f * 0.7, cy = p[1] + ny * sd * w * f * 0.7, r = w * 0.42;
        c.beginPath(); c.moveTo(cx + nx * r - tx * r * 0.2, cy + ny * r - ty * r * 0.2);
        c.quadraticCurveTo(cx - tx * r * 1.1, cy - ty * r * 1.1, cx - nx * r - tx * r * 0.2, cy - ny * r - ty * r * 0.2); c.stroke();
      }
    }
    // dải sáng sống lưng
    c.beginPath();
    for (let i = 0; i < n; i++) { const p = pts[i], [nx, ny] = NN[i], w = W[i] * sd * 0.55; i ? c.lineTo(p[0] + nx * w, p[1] + ny * w) : c.moveTo(p[0] + nx * w, p[1] + ny * w); }
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = LW * 0.8; c.stroke();
    c.restore();
    outline(); c.strokeStyle = P.ol; c.lineWidth = LW; c.lineJoin = 'round'; c.stroke();
    // chân + vuốt
    (opt.legs || []).forEach((t) => {
      const i = Math.round(t * (n - 1)), p = pts[i], [nx, ny] = NN[i], w = W[i];
      const fx = p[0] - nx * sd * (w + 3.2), fy = p[1] - ny * sd * (w + 3.2);
      c.beginPath(); c.moveTo(p[0] - nx * sd * w * 0.3 - TT[i][0] * 1.6, p[1] - ny * sd * w * 0.3 - TT[i][1] * 1.6);
      c.quadraticCurveTo(fx - TT[i][0] * 2, fy - TT[i][1] * 2, fx, fy);
      c.strokeStyle = P.ol; c.lineWidth = 3.4; c.lineCap = 'round'; c.stroke(); c.strokeStyle = P.mid; c.lineWidth = 2; c.stroke();
      c.beginPath();
      [-0.7, 0, 0.7].forEach((a) => {
        const ca = Math.cos(a), sa = Math.sin(a), dx = (-nx * sd) * ca - (-ny * sd) * sa, dy = (-nx * sd) * sa + (-ny * sd) * ca;
        c.moveTo(fx, fy); c.quadraticCurveTo(fx + dx * 2.2, fy + dy * 2.2, fx + dx * 2.4 + TT[i][0], fy + dy * 2.4 + TT[i][1]);
      });
      c.strokeStyle = P.ol; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = '#fff8e0'; c.lineWidth = 0.6; c.stroke();
    });
    const a = pts[n - 2], b = pts[n - 1];
    return { x: b[0], y: b[1], ang: Math.atan2(b[1] - a[1], b[0] - a[0]), w: W[n - 1] };
  }
  const DRAGON_GOLD = { hi: '#ffe680', mid: '#f2b010', sh: '#9a5c00', ol: '#3a2000', belly: '#fff0b0', scale: '#8a5600', mane: '#e8402a', mane2: '#ff9a3a', horn: '#fff8e4', hornSh: '#d8b878', eye: '#ffe66a', whisker: '#fff4c0' };
  function pearl(c, x, y, r, f) {
    c.save();
    glow(c, '#ff7a2e', r * 1.6);
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + (f || 0) * 0.5, l = r * (1.9 + 0.25 * Math.sin(i * 2.1 + (f || 0) * 2));
      tuft(c, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l, r * 0.42);
    }
    fs(c, '#ff8a2e', '#5a1008', LW * 0.8);
    noGlow(c);
    circ(c, x, y, r); fs(c, rg(c, x, y, 0.2, r, ['#ffffff', '#ffd0a0', '#ff5a2e', '#a8231a'], x - r * 0.35, y - r * 0.4), '#4a0a06', LW);
    ell(c, x - r * 0.35, y - r * 0.38, r * 0.32, r * 0.2, -0.6); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill();
    c.restore();
  }
  function cloud(c, x, y, s, flip, col, ol) {
    c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
    c.beginPath(); c.moveTo(-6, 2); c.bezierCurveTo(-7, -2, -3, -4, -1.5, -1.6); c.bezierCurveTo(-1, -5, 4, -5, 4.5, -1.5); c.bezierCurveTo(7, -2.5, 8.5, 1.5, 6, 3); c.closePath();
    fs(c, col, ol, LW / s);
    c.beginPath(); c.arc(-1.5, 0.5, 1.6, Math.PI * 0.8, Math.PI * 2.3); c.moveTo(4.6, 0.8); c.arc(3.2, 0.8, 1.4, 0, Math.PI * 1.4);
    c.strokeStyle = ol; c.lineWidth = LW * 0.7 / s; c.stroke();
    c.restore();
  }

  /* ------------------------------------------------------------ 11 khung */
  const FRAME_DEF = {
    f_none: { n: 1, inset: 6, r: 9 },
    f_go: { n: 1 }, f_tra_da: { n: 1 }, f_led: { n: 6 }, f_kinh_can: { n: 8 }, f_tuan: { n: 1 },
    f_chuoi: { n: 4 }, f_hoi: { n: 4 }, f_long_ngai: { n: 2 }, f_doc_ton: { n: 8 }, f_neon_shop: { n: 8 },
  };
  const INSET = 14, WR = 8;

  const DRAW = {
    f_none: {
      under(c) {
        c.beginPath(); rr(c, 1.5, 1.5, U - 3, U - 3, 13);
        fs(c, lg(c, 0, 0, U, U, ['#5a5478', '#3a3552', '#221e33']), '#0d0b14', LW * 1.1);
        c.beginPath(); rr(c, 3, 3, U - 6, U - 6, 11.5); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1; c.stroke();
      },
    },
    f_go: {
      under(c) {
        const P = { hi: '#e6ad70', mid: '#a86c3a', sh: '#5e3a1e', ol: '#2a1608' };
        const sides = [
          [[1.5, 1.5], [94.5, 1.5], [82, 14], [14, 14]],
          [[94.5, 1.5], [94.5, 94.5], [82, 82], [82, 14]],
          [[94.5, 94.5], [1.5, 94.5], [14, 82], [82, 82]],
          [[1.5, 94.5], [1.5, 1.5], [14, 14], [14, 82]],
        ];
        sides.forEach((q, si) => {
          c.save(); poly(c, q); c.clip();
          const horiz = si % 2 === 0;
          const tone = [0, -0.12, -0.2, 0.06][si];
          c.fillStyle = horiz ? lg(c, 0, si === 0 ? 0 : 96, 0, si === 0 ? 14 : 82, [lt(P.mid, 0.25 + tone), P.mid, dk(P.mid, 0.25 - tone)])
            : lg(c, si === 3 ? 0 : 96, 0, si === 3 ? 14 : 82, 0, [lt(P.mid, 0.2 + tone), P.mid, dk(P.mid, 0.28 - tone)]);
          c.fillRect(0, 0, U, U);
          // vân gỗ
          for (let g = 0; g < 6; g++) {
            const off = 2.6 + g * 1.95 + Math.sin(g * 3.7 + si) * 0.5;
            c.beginPath();
            for (let t = 0; t <= 96; t += 3) {
              const wv = Math.sin(t * 0.09 + g * 1.3 + si * 2) * 0.9 + Math.sin(t * 0.23 + g) * 0.35;
              const a = horiz ? t : (si === 1 ? 96 - off - wv : off + wv), b = horiz ? (si === 0 ? off + wv : 96 - off - wv) : t;
              t ? c.lineTo(a, b) : c.moveTo(a, b);
            }
            c.strokeStyle = g % 2 ? 'rgba(70,36,12,.42)' : 'rgba(255,220,170,.22)'; c.lineWidth = g % 2 ? 0.7 : 0.5; c.stroke();
          }
          // mắt gỗ
          const kx = [62, 88, 34, 8][si], ky = [7.5, 40, 88.5, 60][si];
          ell(c, kx, ky, horiz ? 4.2 : 2.4, horiz ? 2.4 : 4.2); fs(c, 'rgba(90,46,16,.55)', 'rgba(60,28,8,.7)', 0.6);
          ell(c, kx, ky, horiz ? 1.6 : 0.9, horiz ? 0.9 : 1.6); c.fillStyle = 'rgba(40,18,6,.7)'; c.fill();
          c.restore();
        });
        // vết xước sáng
        c.beginPath(); [[24, 5, 31, 6.5], [70, 4, 74, 5], [5, 30, 6.2, 37], [89, 64, 90.5, 70], [40, 89, 47, 91]].forEach(([a, b, d, e]) => { c.moveTo(a, b); c.lineTo(d, e); });
        c.strokeStyle = 'rgba(255,236,200,.75)'; c.lineWidth = 0.55; c.stroke();
        // mộng góc + viền
        c.beginPath(); c.moveTo(1.5, 1.5); c.lineTo(14, 14); c.moveTo(94.5, 1.5); c.lineTo(82, 14); c.moveTo(94.5, 94.5); c.lineTo(82, 82); c.moveTo(1.5, 94.5); c.lineTo(14, 82);
        c.strokeStyle = P.ol; c.lineWidth = LW * 0.8; c.stroke();
        c.beginPath(); rr(c, 3.2, 3.2, U - 6.4, U - 6.4, 2); c.strokeStyle = 'rgba(255,220,170,.45)'; c.lineWidth = 0.8; c.stroke();
        c.beginPath(); rr(c, 1.5, 1.5, U - 3, U - 3, 3); c.strokeStyle = P.ol; c.lineWidth = LW * 1.15; c.stroke();
        c.beginPath(); rr(c, 14, 14, U - 28, U - 28, 3); c.lineWidth = LW; c.stroke();
        [[7.6, 7.6], [88.4, 7.6], [7.6, 88.4], [88.4, 88.4]].forEach(([x, y]) => rivet(c, x, y, 3.1));
      },
      r: 3,
    },
    f_tra_da: {
      under(c) {
        bevelRing(c, {
          hi: '#a8fbe8', mid: '#2fbfa6', sh: '#13705f', ol: '#07302a',
          tex(cc) { // gân nhựa đúc
            cc.strokeStyle = 'rgba(8,70,60,.45)'; cc.lineWidth = 1.1;
            cc.beginPath();
            for (let i = 22; i <= 74; i += 6.5) { cc.moveTo(i, 3); cc.lineTo(i, 12); cc.moveTo(i, 84); cc.lineTo(i, 93); cc.moveTo(3, i); cc.lineTo(12, i); cc.moveTo(84, i); cc.lineTo(93, i); }
            cc.stroke();
            cc.strokeStyle = 'rgba(255,255,255,.35)'; cc.lineWidth = 0.6; cc.beginPath();
            for (let i = 22; i <= 74; i += 6.5) { cc.moveTo(i + 1, 3.5); cc.lineTo(i + 1, 11.5); cc.moveTo(3.5, i + 1); cc.lineTo(11.5, i + 1); }
            cc.stroke();
          },
        }, { ro: 16, ri: 9 });
        c.beginPath(); c.moveTo(8, 30); c.quadraticCurveTo(8, 8, 30, 7.5); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.stroke();
      },
      over(c) {
        // ống hút
        c.save();
        c.beginPath(); c.moveTo(80.5, 72); c.lineTo(88, 47); c.strokeStyle = '#3a0c18'; c.lineWidth = 3.6; c.lineCap = 'round'; c.stroke();
        c.strokeStyle = '#ff4f7a'; c.lineWidth = 2.2; c.stroke();
        c.setLineDash([2, 2]); c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.lineCap = 'butt'; c.stroke(); c.setLineDash([]);
        c.restore();
        // cốc thuỷ tinh
        const glass = () => { c.beginPath(); c.moveTo(63.5, 62); c.lineTo(92.5, 62); c.lineTo(89.5, 92); c.quadraticCurveTo(89.2, 94.5, 86.5, 94.5); c.lineTo(69.5, 94.5); c.quadraticCurveTo(66.8, 94.5, 66.5, 92); c.closePath(); };
        c.save(); glass(); c.clip();
        c.fillStyle = 'rgba(200,240,255,.28)'; c.fillRect(60, 60, 36, 36);
        // trà
        c.beginPath(); c.moveTo(60, 70.5); c.quadraticCurveTo(78, 68.8, 96, 70.5); c.lineTo(96, 96); c.lineTo(60, 96); c.closePath();
        c.fillStyle = lg(c, 0, 70, 0, 95, ['rgba(240,170,70,.92)', 'rgba(205,120,40,.95)', 'rgba(150,72,20,.98)']); c.fill();
        // đá viên
        [[70.5, 70, 0.3, 7], [80, 71.5, -0.25, 7.4], [87.5, 69.5, 0.5, 6], [75, 79, 0.15, 6.4]].forEach(([x, y, a, s]) => {
          c.save(); c.translate(x, y); c.rotate(a);
          c.beginPath(); rr(c, -s / 2, -s / 2, s, s, 1.6); fs(c, 'rgba(236,252,255,.78)', 'rgba(110,170,190,.9)', 0.6);
          c.beginPath(); c.moveTo(-s / 2 + 1.2, -s / 2 + 1.6); c.lineTo(s / 2 - 1.8, -s / 2 + 1.2); c.strokeStyle = '#ffffff'; c.lineWidth = 0.8; c.stroke();
          c.restore();
        });
        c.fillStyle = 'rgba(255,240,200,.35)'; c.fillRect(60, 69.4, 36, 1.2);
        // phản quang
        c.fillStyle = lg(c, 66, 0, 72, 0, ['rgba(255,255,255,0)', 'rgba(255,255,255,.75)', 'rgba(255,255,255,0)']); c.fillRect(66.5, 63, 4.6, 30);
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(86, 64, 1.4, 26);
        // giọt nước đọng
        [[74, 66, 0.9], [84, 76, 1.1], [79, 86, 0.8], [71, 84, 1.2], [88.5, 84, 0.7], [76, 90.5, 0.9]].forEach(([x, y, r]) => {
          ell(c, x, y, r, r * 1.25); fs(c, 'rgba(225,250,255,.7)', 'rgba(60,120,140,.6)', 0.4); circ(c, x - r * 0.35, y - r * 0.4, r * 0.35); c.fillStyle = '#fff'; c.fill();
        });
        c.restore();
        glass(); c.strokeStyle = '#0e3a40'; c.lineWidth = LW; c.lineJoin = 'round'; c.stroke();
        ell(c, 78, 62, 14.5, 2.2); fs(c, 'rgba(230,250,255,.5)', '#0e3a40', LW * 0.9);
        c.beginPath(); c.ellipse(78, 62, 13.5, 1.4, 0, Math.PI * 1.05, Math.PI * 1.6); c.strokeStyle = '#ffffff'; c.lineWidth = 0.8; c.stroke();
        // giọt chảy xuống viền
        c.beginPath(); c.moveTo(64.2, 82); c.quadraticCurveTo(66.4, 86.6, 64.2, 87.6); c.quadraticCurveTo(62, 86.6, 64.2, 82); fs(c, 'rgba(210,248,255,.9)', '#0e3a40', LW * 0.7);
        circ(c, 63.7, 85.6, 0.5); c.fillStyle = '#fff'; c.fill();
      },
      r: 9,
    },
    f_led: {
      under(c, o) {
        ringPath(c, 1.5, 14, 13, 7); c.fillStyle = lg(c, 0, 0, U, U, ['#26262f', '#101016']); c.fill('evenodd');
        const m = 7.6, step = (U - 2 * m) / 6, pos = [];
        for (let j = 0; j < 6; j++) pos.push([m + j * step, m]);
        for (let j = 0; j < 6; j++) pos.push([U - m, m + j * step]);
        for (let j = 0; j < 6; j++) pos.push([U - m - j * step, U - m]);
        for (let j = 0; j < 6; j++) pos.push([m, U - m - j * step]);
        const sz = 11.6;
        // quầng RGB: vẽ thấp phân giải rồi phóng to (mềm như blur nhưng rẻ)
        const gl = mk(32, 32), gc = gl.getContext('2d');
        pos.forEach(([x, y], i) => {
          gc.fillStyle = `hsl(${(i * 15 + 360 - (o.anim % 6) * 60) % 360},100%,60%)`;
          gc.fillRect((x - sz / 2 - 1) / 3, (y - sz / 2 - 1) / 3, (sz + 2) / 3, (sz + 2) / 3);
        });
        c.save(); ringPath(c, 1.5, 14, 13, 7); c.clip('evenodd'); c.imageSmoothingEnabled = true;
        c.drawImage(gl, -1.5, -1.5, 99, 99); c.drawImage(gl, 0, 0, 96, 96); c.restore();
        pos.forEach(([x, y], i) => {
          const hue = (i * 15 + 360 - (o.anim % 6) * 60) % 360;
          const accent = i === 0 ? '#ff8a2e' : i === 12 ? '#3fd8ff' : null;
          c.beginPath(); rr(c, x - sz / 2 + 1.1, y - sz / 2 + 1.1, sz - 2.2, sz - 2.2, 2.2);
          fs(c, lg(c, 0, y - sz / 2, 0, y + sz / 2, accent ? [lt(accent, 0.1), dk(accent, 0.35), dk(accent, 0.6)] : ['#4c4e62', '#2c2d3a', '#17171f']), '#05050a', LW * 0.8);
          c.beginPath(); c.moveTo(x - sz / 2 + 1.6, y + sz / 2 - 1.1); c.lineTo(x + sz / 2 - 1.6, y + sz / 2 - 1.1); c.strokeStyle = `hsla(${hue},100%,70%,.9)`; c.lineWidth = 0.8; c.stroke();
          c.beginPath(); rr(c, x - sz / 2 + 2, y - sz / 2 + 1.5, sz - 4, sz - 4.6, 1.6);
          fs(c, lg(c, x - 3, y - 4, x + 3, y + 3, accent ? [lt(accent, 0.45), accent] : ['#6a6c84', '#45475a']), null);
          c.beginPath(); c.moveTo(x - sz / 2 + 2.6, y - sz / 2 + 1.9); c.lineTo(x + sz / 2 - 2.6, y - sz / 2 + 1.9); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.6; c.stroke();
          // chữ in phím xuyên đèn
          c.fillStyle = `hsla(${hue},100%,80%,1)`; c.fillRect(x - 2.8, y - 2.6, 2.8, 1.2);
        });
        // dải LED trong
        c.save();
        let g;
        if (c.createConicGradient) {
          g = c.createConicGradient(-(o.anim % 6) * TAU / 6 - Math.PI / 2, 48, 48);
          for (let h = 0; h <= 6; h++) g.addColorStop(h / 6, `hsl(${(h * 60) % 360},100%,62%)`);
        } else g = lg(c, 0, 0, U, U, ['#ff3b5c', '#ffe14d', '#3bff7a', '#3bc8ff', '#b46cff']);
        glow(c, 'rgba(255,255,255,.6)', 3);
        c.beginPath(); rr(c, 14.2, 14.2, U - 28.4, U - 28.4, 7); c.strokeStyle = g; c.lineWidth = 2.6; c.stroke(); c.stroke();
        c.restore();
        c.beginPath(); rr(c, 1.5, 1.5, U - 3, U - 3, 13); c.strokeStyle = '#000'; c.lineWidth = LW * 1.15; c.stroke();
      },
      r: 7,
    },
    f_kinh_can: {
      under(c) {
        bevelRing(c, { hi: '#e2c4ff', mid: '#9050dc', sh: '#3e1c66', ol: '#16082a' }, { ro: 15, ri: 8 });
        // hoạ tiết ô cờ khắc chìm
        c.save(); ringPath(c, 1.5, 14, 15, 8); c.clip('evenodd');
        c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 0.6; c.beginPath();
        for (let i = -96; i < 96; i += 6) { c.moveTo(i, 0); c.lineTo(i + 96, 96); }
        c.stroke(); c.restore();
        [[48, 89], [7.8, 52], [88.2, 52]].forEach(([x, y]) => rivet(c, x, y, 2.6, GOLD));
      },
      over(c, o) {
        const F = '#17111f';
        // càng kính ôm xuống hai bên
        c.beginPath(); c.moveTo(19, 8.5); c.bezierCurveTo(9, 7.5, 4.5, 9, 4, 24); c.moveTo(77, 8.5); c.bezierCurveTo(87, 7.5, 91.5, 9, 92, 24);
        c.strokeStyle = F; c.lineWidth = 3.4; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#4a3a5c'; c.lineWidth = 1.3; c.stroke();
        // cầu kính
        c.beginPath(); c.moveTo(44, 10); c.quadraticCurveTo(48, 6, 52, 10); c.strokeStyle = F; c.lineWidth = 3.2; c.stroke(); c.strokeStyle = '#5a4870'; c.lineWidth = 1; c.stroke();
        const f = o.anim % 8;
        [[18.5, 0], [52, 1]].forEach(([x, li]) => {
          const lens = () => { c.beginPath(); c.ellipse(x + 12.75, 11.3, 12.6, 9.4, 0, 0, TAU); };
          lens(); c.fillStyle = lg(c, x, 2, x + 22, 20, ['rgba(200,236,255,.55)', 'rgba(120,180,230,.35)', 'rgba(90,140,210,.5)']); c.fill();
          c.save(); lens(); c.clip();
          // vân đít chai (kính cận dày)
          [0.72, 0.45].forEach((s) => { c.beginPath(); c.ellipse(x + 12.75, 11.3, 12.6 * s, 9.4 * s, 0, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.7; c.stroke(); });
          c.beginPath(); c.moveTo(x + 3, 15); c.lineTo(x + 10, 3); c.lineTo(x + 13, 3); c.lineTo(x + 6, 15); c.closePath(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill();
          if (li === 0 && f < 5) {
            const gx = x - 8 + f * 8;
            c.beginPath(); c.moveTo(gx, 20); c.lineTo(gx + 9, 2); c.lineTo(gx + 13, 2); c.lineTo(gx + 4, 20); c.closePath();
            c.fillStyle = 'rgba(255,255,255,.9)'; c.fill();
          }
          c.restore();
          lens(); c.strokeStyle = F; c.lineWidth = 2.8; c.stroke();
          c.beginPath(); c.ellipse(x + 12.75, 11.3, 12.6, 9.4, 0, Math.PI * 1.1, Math.PI * 1.45); c.strokeStyle = 'rgba(220,200,255,.75)'; c.lineWidth = 0.9; c.stroke();
        });
        if (f === 5 || f === 6) sparkle(c, 70, 5, f === 5 ? 5 : 3, '#ffffff');
      },
      r: 8,
    },
    f_tuan: {
      under(c, o) {
        bevelRing(c, {
          hi: '#ffffff', mid: '#c4ccd8', sh: '#5c6474', ol: '#1e222c',
          tex(cc) {
            cc.fillStyle = lg(cc, 0, 0, U, U, [[0, 'rgba(255,255,255,0)'], [0.28, 'rgba(255,255,255,0)'], [0.3, 'rgba(255,255,255,.75)'], [0.34, 'rgba(255,255,255,0)'], [0.62, 'rgba(255,255,255,0)'], [0.64, 'rgba(255,255,255,.5)'], [0.66, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]);
            cc.fillRect(0, 0, U, U);
          },
        }, { ro: 14, ri: 8 });
        // cành nguyệt quế
        [1, -1].forEach((s) => {
          c.save(); if (s < 0) { c.translate(U, 0); c.scale(-1, 1); }
          c.beginPath(); c.moveTo(30, 90); c.quadraticCurveTo(10, 88, 7.5, 62); c.strokeStyle = '#3a2400'; c.lineWidth = 1.8; c.stroke(); c.strokeStyle = '#d8a018'; c.lineWidth = 0.8; c.stroke();
          for (let k = 0; k < 6; k++) {
            const t = k / 5, x = 30 - 22 * t - 2 * Math.sin(t * 3), y = 90 - 2 * t - 26 * t * t;
            [-1, 1].forEach((sd) => { ell(c, x + sd * 2.2, y - 1, 1.3, 2.8, sd * 0.8 + (s > 0 ? 0.3 : 0.3)); fs(c, lg(c, x - 2, y - 3, x + 2, y + 2, ['#fff2a8', '#e0a810']), '#3a2400', LW * 0.6); });
          }
          c.restore();
        });
      },
      over(c, o) {
        const g = o.gray;
        // cúp
        c.save(); c.translate(48, 64);
        c.beginPath(); c.ellipse(-11.2, 7, 4.8, 5.6, 0, Math.PI * 0.45, Math.PI * 1.55); c.moveTo(11.2 + 0, 1.4); c.ellipse(11.2, 7, 4.8, 5.6, 0, -Math.PI * 0.55, Math.PI * 0.55);
        c.strokeStyle = GOLD.ol; c.lineWidth = 3.6; c.lineCap = 'round'; c.stroke(); c.strokeStyle = GOLD.mid; c.lineWidth = 1.8; c.stroke();
        c.beginPath(); c.moveTo(-11, 0); c.lineTo(11, 0); c.bezierCurveTo(11, 11, 6.5, 16, 0, 16); c.bezierCurveTo(-6.5, 16, -11, 11, -11, 0); c.closePath();
        fs(c, lg(c, -11, 0, 11, 0, [GOLD.hi, GOLD.mid, '#e09a00', GOLD.sh]), GOLD.ol, LW);
        poly(c, [[0, 3.2], [1.4, 6.2], [4.6, 6.4], [2.2, 8.4], [3, 11.5], [0, 9.8], [-3, 11.5], [-2.2, 8.4], [-4.6, 6.4], [-1.4, 6.2]]); fs(c, '#fff8d0', '#a06a00', LW * 0.6);
        ell(c, 0, 0, 11, 2.2); fs(c, lg(c, -11, 0, 11, 0, ['#fff8d8', '#ffd84a']), GOLD.ol, LW * 0.9);
        c.beginPath(); c.moveTo(-7.5, 3); c.quadraticCurveTo(-8, 10, -3.5, 13.5); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.1; c.stroke();
        c.beginPath(); rr(c, -2.2, 15.5, 4.4, 5, 1); fs(c, lg(c, -2, 0, 2, 0, [GOLD.hi, GOLD.sh]), GOLD.ol, LW * 0.9);
        poly(c, [[-6, 20.5], [6, 20.5], [7.5, 24.5], [-7.5, 24.5]]); fs(c, lg(c, -7, 0, 7, 0, [GOLD.hi, GOLD.mid, GOLD.sh]), GOLD.ol, LW * 0.9);
        c.beginPath(); rr(c, -10, 24.5, 20, 5.5, 1.4); fs(c, lg(c, 0, 24.5, 0, 30, ['#3d4a6a', '#1e2638']), '#0c1018', LW * 0.9);
        c.fillStyle = '#ffd84a'; c.fillRect(-6, 26.6, 12, 1.2);
        c.restore();
        if (o.week != null) plate(c, '#' + String(o.week).slice(-2), 80, 9.5, g ? { hi: '#8e8898', face: '#6a6474', sh: '#4a4652', ol: '#22202a', ink: '#f0eef4', size: 9 }
          : { hi: '#5a74b0', face: '#2e3d66', sh: '#1a2440', ol: '#0c1020', ink: '#ffffff', rim: 'rgba(220,230,255,.55)', size: 9 });
        if (!g) { sparkle(c, 9, 9, 3.6, '#ffffff'); sparkle(c, 40, 67, 2.6, '#ffffff'); }
      },
      r: 8,
    },
    f_chuoi: {
      under(c, o) {
        const f = o.anim % 4;
        bevelRing(c, {
          hi: '#5a3c34', mid: '#2a1a16', sh: '#100605', ol: '#060202', groove: false, gloss: 0.35,
          tex(cc) {
            // than củi: mảng khối + mạch lửa phân nhánh
            let r = 97;
            const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
            const pulse = [1, 0.75, 0.9, 0.6][f];
            for (let i = 0; i < 22; i++) {
              const a = rnd(), d = rnd();
              const side = Math.floor(a * 4), t = 6 + d * 84, depth = 2 + rnd() * 10;
              const x = side === 0 ? t : side === 1 ? 96 - depth : side === 2 ? t : depth, y = side === 0 ? depth : side === 1 ? t : side === 2 ? 96 - depth : t;
              cc.fillStyle = rg(cc, x, y, 0.2, 4.5, [`rgba(255,${120 + Math.round(rnd() * 80)},40,${(0.5 * pulse).toFixed(2)})`, 'rgba(255,80,20,0)']);
              cc.fillRect(x - 5, y - 5, 10, 10);
            }
            const hot = ['#ffd23a', '#ffb02a', '#ffe680', '#ff9a2a'][f];
            cc.save(); glow(cc, '#ff5a10', 3); cc.lineJoin = 'round'; cc.lineCap = 'round';
            for (let i = 0; i < 12; i++) {
              const side = i % 4, t = 14 + rnd() * 68;
              let x = side === 0 ? t : side === 1 ? 95 : side === 2 ? t : 1, y = side === 0 ? 1 : side === 1 ? t : side === 2 ? 95 : t;
              const ix = side === 1 ? -1 : side === 3 ? 1 : 0, iy = side === 0 ? 1 : side === 2 ? -1 : 0;
              cc.beginPath(); cc.moveTo(x, y);
              for (let k = 0; k < 4; k++) {
                x += ix * (2 + rnd() * 2.2) + iy * (rnd() - 0.5) * 4.5; y += iy * (2 + rnd() * 2.2) + ix * (rnd() - 0.5) * 4.5; cc.lineTo(x, y);
                if (k === 1) { cc.moveTo(x, y); cc.lineTo(x + (iy ? 3 : ix * 2), y + (ix ? 3 : iy * 2)); cc.moveTo(x, y); }
              }
              cc.strokeStyle = i % 3 ? '#ff6a1a' : hot; cc.lineWidth = 0.6 + rnd() * 0.9 * pulse; cc.stroke();
            }
            cc.restore();
          },
        }, { ro: 14, ri: 8 });
      },
      over(c, o) {
        const f = o.anim % 4, ph = f * Math.PI / 2;
        // hơi nóng hắt lên đáy ô
        c.save(); c.beginPath(); rr(c, 14, 14, 68, 68, 8); c.clip();
        c.fillStyle = lg(c, 0, 82, 0, 52, ['rgba(255,110,30,.5)', 'rgba(255,110,30,0)']); c.fillRect(14, 50, 68, 34); c.restore();
        const H = [32, 27, 22, 17, 15, 13, 12, 12, 13, 15, 17, 22, 27, 32];
        const tongues = (sc, wsc) => {
          c.beginPath();
          c.moveTo(0, 97); c.lineTo(0, 97 - 8 * sc); c.lineTo(96, 97 - 8 * sc); c.lineTo(96, 97); c.closePath();
          H.forEach((h0, i) => {
            const x = 3.5 + i * 6.85, h = h0 * (1 + 0.16 * Math.sin(i * 1.7 + ph)) * sc + 4, sw = 2.4 * Math.sin(i * 2.3 + ph) * sc, w = 9.5 * wsc;
            c.moveTo(x - w / 2, 97); c.bezierCurveTo(x - w / 2, 97 - h * 0.5, x + sw * 0.4 - w * 0.12, 97 - h * 0.72, x + sw, 97 - h);
            c.bezierCurveTo(x + sw * 0.3 + w * 0.16, 97 - h * 0.66, x + w / 2, 97 - h * 0.45, x + w / 2, 97); c.closePath();
          });
        };
        c.save(); glow(c, '#ff5a10', 5); tongues(1, 1); c.fillStyle = lg(c, 0, 60, 0, 96, ['#ff4a24', '#d82a14']); c.fill(); c.restore();
        tongues(1, 1); c.strokeStyle = '#4a0a04'; c.lineWidth = LW * 0.9; c.lineJoin = 'round'; c.stroke();
        tongues(0.7, 0.72); c.fillStyle = lg(c, 0, 70, 0, 96, ['#ff9a2a', '#ff6a12']); c.fill();
        tongues(0.44, 0.5); c.fillStyle = '#ffd23a'; c.fill();
        tongues(0.2, 0.3); c.fillStyle = '#fff6c8'; c.fill();
        // tàn lửa
        [[12, 58, 0], [84, 54, 1], [30, 66, 2], [66, 63, 3], [48, 70, 1]].forEach(([x, y, k]) => {
          const yy = y - ((f + k) % 4) * 5, xx = x + Math.sin((f + k) * 1.4) * 1.5;
          c.save(); glow(c, '#ff8a1f', 2.5); circ(c, xx, yy, 1 + (k % 2) * 0.4); c.fillStyle = (f + k) % 2 ? '#ffe680' : '#ff9a2a'; c.fill(); c.restore();
        });
      },
      r: 8,
    },
    f_hoi: {
      under(c, o) {
        const c0 = o.color || '#43a047';
        bevelRing(c, { hi: lt(c0, 0.5), mid: c0, sh: dk(c0, 0.5), ol: dk(c0, 0.8) }, { ro: 14, ri: 8 });
        // đường chỉ thêu
        c.save(); c.setLineDash([2.2, 1.6]); c.beginPath(); rr(c, 4.6, 4.6, U - 9.2, U - 9.2, 11); c.strokeStyle = 'rgba(255,248,224,.6)'; c.lineWidth = 0.7; c.stroke(); c.restore();
        [[7.8, 88.2], [88.2, 88.2], [88.2, 52]].forEach(([x, y]) => rivet(c, x, y, 2.9, GOLD));
      },
      over(c, o) {
        const c0 = o.color || '#43a047', f = o.anim % 4, ph = f * Math.PI / 2;
        // cán cờ
        c.beginPath(); rr(c, 5.2, 4, 3.6, 46, 1.8); fs(c, lg(c, 5, 0, 9, 0, ['#e0a870', '#9a6234', '#5a3418']), '#24140a', LW * 0.9);
        circ(c, 7, 3.6, 3.2); fs(c, rg(c, 7, 3.6, 0.3, 3.2, [GOLD.hi, GOLD.mid, GOLD.sh], 6, 2.4), GOLD.ol, LW * 0.9);
        // lá cờ đuôi én bay
        const x0 = 9, x1 = 60, top = 5.5, H = 18, N = 26;
        const yo = (t) => Math.sin(t * TAU * 1.15 - ph) * 2.8 * t + t * 2;
        const T = [], B = [];
        for (let i = 0; i <= N; i++) { const t = i / N, x = x0 + (x1 - x0) * t; T.push([x, top + yo(t)]); B.push([x, top + H * (1 - 0.15 * t) + yo(t)]); }
        const flag = () => {
          c.beginPath(); T.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
          const e = T[N], be = B[N]; c.lineTo(e[0] - 8, (e[1] + be[1]) / 2); c.lineTo(be[0], be[1]);
          for (let i = N; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath();
        };
        flag(); c.fillStyle = lg(c, x0, 0, x1, 0, [lt(c0, 0.18), c0, dk(c0, 0.12)]); c.fill();
        c.save(); flag(); c.clip();
        // sọc trắng giữa
        c.beginPath();
        for (let i = 0; i <= N; i++) { const t = i / N, y = top + H * (1 - 0.15 * t) * 0.4 + yo(t); i ? c.lineTo(T[i][0], y) : c.moveTo(T[i][0], y); }
        for (let i = N; i >= 0; i--) { const t = i / N, y = top + H * (1 - 0.15 * t) * 0.6 + yo(t); c.lineTo(T[i][0], y); }
        c.closePath(); c.fillStyle = '#fff8e0'; c.fill();
        // nếp gấp sáng/tối theo sóng
        for (let i = 0; i < N; i++) {
          const t = (i + 0.5) / N, d = Math.cos(t * TAU * 1.15 - ph) * Math.min(1, t * 2.2);
          c.fillStyle = d > 0 ? `rgba(255,255,255,${(d * 0.32).toFixed(3)})` : `rgba(0,0,0,${(-d * 0.3).toFixed(3)})`;
          c.fillRect(T[i][0], 0, T[i + 1][0] - T[i][0] + 0.3, 40);
        }
        c.fillStyle = 'rgba(255,255,255,.45)';
        c.beginPath(); for (let i = 0; i <= N; i++) { i ? c.lineTo(T[i][0], T[i][1] + 1) : c.moveTo(T[i][0], T[i][1] + 1); } c.lineTo(T[N][0], T[N][1]); c.lineTo(T[0][0], T[0][1]); c.fill();
        c.restore();
        flag(); c.strokeStyle = dk(c0, 0.75); c.lineWidth = LW; c.lineJoin = 'round'; c.stroke();
        // biểu tượng Hội: thoi vàng
        const ey = top + H * 0.5 + yo(0.12), ex = 16;
        poly(c, [[ex, ey - 5.2], [ex + 4.4, ey], [ex, ey + 5.2], [ex - 4.4, ey]]); fs(c, lg(c, ex - 4, ey - 5, ex + 4, ey + 5, [GOLD.hi, GOLD.mid, GOLD.sh]), GOLD.ol, LW * 0.9);
        poly(c, [[ex, ey - 2.4], [ex + 2, ey], [ex, ey + 2.4], [ex - 2, ey]]); fs(c, '#fff8e0', null);
        // dây buộc
        c.beginPath(); c.moveTo(5.5, 7); c.lineTo(9.5, 8); c.moveTo(5.5, 21); c.lineTo(9.5, 21.5); c.strokeStyle = '#f0e0b0'; c.lineWidth = 1.1; c.stroke();
      },
      r: 8,
    },
    f_long_ngai: {
      under(c) {
        bevelRing(c, {
          hi: '#ffe89a', mid: '#e8a810', sh: '#7a4a00', ol: '#3a2000',
          tex(cc) { // vảy rồng khắc chìm
            cc.lineWidth = 0.65;
            for (let y = 0, r = 0; y < 100; y += 3.6, r++) {
              cc.beginPath();
              for (let x = (r % 2) * 2.6 - 2.6; x < 100; x += 5.2) { cc.moveTo(x + 2.6, y); cc.arc(x, y, 2.6, 0, Math.PI); }
              cc.strokeStyle = 'rgba(120,70,0,.5)'; cc.stroke();
            }
          },
        }, { ro: 14, ri: 8 });
        c.beginPath(); rr(c, 12, 12, 72, 72, 9.5); c.strokeStyle = '#b8231a'; c.lineWidth = 1.6; c.stroke();
        cloud(c, 15, 86.5, 1.1, false, lg(c, 0, 82, 0, 90, ['#fff6c4', '#e0a800']), '#3a2000');
        cloud(c, 81, 86.5, 1.1, true, lg(c, 0, 82, 0, 90, ['#fff6c4', '#e0a800']), '#3a2000');
      },
      over(c, o) {
        const pts = spline([[10, 88], [12.5, 76], [5.5, 64], [11.5, 52], [5, 40], [9, 29], [14.5, 20], [22.5, 15.5]], 5);
        [1, -1].forEach((s) => {
          c.save(); if (s < 0) { c.translate(U, 0); c.scale(-1, 1); }
          const h = dragonBody(c, pts, 8.6, DRAGON_GOLD, { spikeSide: -1, legs: [0.55] });
          dragonHead(c, h.x, h.y, h.ang + 0.15, 0.82, DRAGON_GOLD);
          c.restore();
        });
        pearl(c, 48, 9.5, 4.6, o.anim % 2);
        plate(c, String(o.season != null ? o.season : 1), 48, 88, { hi: '#e8483a', face: '#b8231a', sh: '#6e0e0a', ol: '#3a0804', ink: '#ffe066', rim: 'rgba(255,214,90,.8)', size: 8.5 });
        if (o.anim % 2) { sparkle(c, 25, 40, 3.4); sparkle(c, 72, 66, 2.6); } else { sparkle(c, 74, 30, 3.4); sparkle(c, 20, 70, 2.4); }
      },
      r: 9.5, inset: 14,
    },
    f_doc_ton: {
      under(c) {
        bevelRing(c, {
          hi: '#ff7a5a', mid: '#d0281c', sh: '#5a0806', ol: '#240302',
          tex(cc) { // hoa văn mây vàng chìm
            cc.strokeStyle = 'rgba(255,200,80,.45)'; cc.lineWidth = 0.6;
            for (let i = 0; i < 12; i++) { const x = 10 + (i % 6) * 15.5, y = i < 6 ? 7.5 : 88.5; cc.beginPath(); cc.arc(x, y, 2.4, Math.PI * 0.2, Math.PI * 1.7); cc.stroke(); }
          },
        }, { ro: 14, ri: 8 });
        c.beginPath(); rr(c, 3.4, 3.4, U - 6.8, U - 6.8, 12); c.strokeStyle = '#ffd23a'; c.lineWidth = 1.2; c.stroke();
        c.beginPath(); rr(c, 12.2, 12.2, U - 24.4, U - 24.4, 9.5); c.strokeStyle = '#ffd23a'; c.lineWidth = 1.4; c.stroke();
      },
      over(c, o) {
        const f = o.anim % 8;
        // thân rồng quấn quanh khung (theo chiều kim đồng hồ từ góc trên-phải)
        const m = 7.5, side = U - 2 * m, per = side * 4;
        const at = (u) => {
          let d = ((u % 1) + 1) % 1 * per, x, y;
          if (d < side / 2) { x = 48 + d; y = m; } else if ((d -= side / 2) < side) { x = U - m; y = m + d; } else if ((d -= side) < side) { x = U - m - d; y = U - m; }
          else if ((d -= side) < side) { x = m; y = U - m - d; } else { d -= side; x = m + d; y = m; }
          return [x, y];
        };
        const raw = [];
        for (let i = 0; i <= 64; i++) {
          const u = 0.14 + (0.92 - 0.14) * i / 64, p = at(u), q = at(u + 0.004);
          let tx = q[0] - p[0], ty = q[1] - p[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
          const wv = Math.sin(u * TAU * 7) * 2.6;
          raw.push([p[0] - ty * wv, p[1] + tx * wv + Math.max(0, u - 0.86) * 150]);
        }
        const pts = spline(raw.filter((_, i) => i % 2 === 0), 2);
        const h = dragonBody(c, pts, 10, DRAGON_GOLD, { spikeSide: -1, legs: [0.18, 0.45, 0.72] });
        dragonHead(c, h.x, h.y, h.ang - 0.05, 0.9, DRAGON_GOLD);
        pearl(c, 66, 8.5, 4.4, f);
        plate(c, 'S' + (o.season != null ? o.season : 1), 48, 88.5, { hi: '#fff6c4', face: '#ffc81e', sh: '#9c6400', ol: '#3a1400', ink: '#8c1410', rim: 'rgba(255,255,255,.6)', size: 8.5 });
        const SP = [[4, 30], [92, 22], [92, 60], [84, 92], [30, 93], [4, 70], [60, 4], [20, 4]];
        sparkle(c, SP[f][0], SP[f][1], 4.6, '#fff2a8');
        const b = SP[(f + 3) % 8]; sparkle(c, b[0], b[1], 3, '#ffe14d');
        const d = SP[(f + 5) % 8]; sparkle(c, d[0], d[1], 2, '#ffffff');
      },
      r: 8,
    },
    f_neon_shop: {
      under(c, o) {
        const f = o.anim % 8;
        const pinkOn = [1, 1, 1, 0, 1, 1, 0, 1][f], cyanOn = [1, 0, 1, 1, 1, 1, 1, 0][f];
        ringPath(c, 1.5, 14, 13, 7); c.fillStyle = lg(c, 0, 0, 0, U, ['#241a30', '#120c1a']); c.fill('evenodd');
        c.save(); ringPath(c, 1.5, 14, 13, 7); c.clip('evenodd');
        // tường gạch tối
        c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 0.6; c.beginPath();
        for (let y = 0, r = 0; y < 96; y += 4.5, r++) { c.moveTo(0, y); c.lineTo(96, y); for (let x = (r % 2) * 4.5; x < 96; x += 9) { c.moveTo(x, y); c.lineTo(x, y + 4.5); } }
        c.stroke();
        if (pinkOn) { c.fillStyle = 'rgba(255,79,168,.16)'; c.fillRect(0, 0, 96, 96); }
        if (cyanOn) { c.fillStyle = rg(c, 48, 48, 30, 50, ['rgba(63,232,255,.18)', 'rgba(63,232,255,0)']); c.fillRect(0, 0, 96, 96); }
        c.restore();
        const tube = (ins, r, on, col, dim) => {
          c.save();
          c.beginPath(); rr(c, ins, ins, U - 2 * ins, U - 2 * ins, r);
          c.lineCap = 'round';
          c.strokeStyle = '#06040a'; c.lineWidth = 4; c.stroke();
          if (on) { glow(c, col, 6); c.strokeStyle = col; c.lineWidth = 2.6; c.stroke(); c.stroke(); noGlow(c); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.9; c.stroke(); }
          else { c.strokeStyle = dim; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 0.7; c.stroke(); }
          c.restore();
        };
        tube(5, 11, pinkOn, '#ff4fa8', '#6a2452');
        tube(10.4, 6.4, cyanOn, '#3fe8ff', '#1f5a6a');
        // đầu điện cực + kẹp ống
        [[42, 89.2], [50, 89.2]].forEach(([x, y]) => { c.beginPath(); rr(c, x, y, 4, 3.6, 1); fs(c, lg(c, 0, y, 0, y + 3.6, ['#c8c8d4', '#5a5a6a']), '#06040a', LW * 0.7); });
        [[48, 1.8, 0], [1.8, 48, 1], [94.2, 48, 1], [26, 1.8, 0], [70, 1.8, 0]].forEach(([x, y, v]) => {
          c.beginPath(); v ? rr(c, x - 1.6, y - 4, 3.2, 8, 1) : rr(c, x - 4, y - 1.6, 8, 3.2, 1);
          fs(c, lg(c, 0, y - 4, 0, y + 4, ['#d8d8e4', '#6a6a7a']), '#06040a', LW * 0.7);
        });
        c.beginPath(); rr(c, 1.5, 1.5, U - 3, U - 3, 13); c.strokeStyle = '#000'; c.lineWidth = LW * 1.15; c.stroke();
      },
      r: 7,
    },
  };

  const FRAMES = [
    { id: 'f_none', name: 'Không khung', rarity: 'common', frames: 1 },
    { id: 'f_go', name: 'Khung Gỗ Bàn Cờ', rarity: 'common', frames: 1 },
    { id: 'f_tra_da', name: 'Cốc Trà Đá', rarity: 'common', frames: 1 },
    { id: 'f_led', name: 'Phím Cơ Đèn LED', rarity: 'rare', frames: 6 },
    { id: 'f_kinh_can', name: 'Kính Cận Cao Thủ', rarity: 'epic', frames: 8 },
    { id: 'f_tuan', name: 'Cúp Tuần', rarity: 'epic', frames: 1 },
    { id: 'f_chuoi', name: 'Chuỗi Lửa', rarity: 'epic', frames: 4 },
    { id: 'f_hoi', name: 'Cờ Hiệu Hội', rarity: 'epic', frames: 4 },
    { id: 'f_long_ngai', name: 'Long Ngai Kỳ Vương', rarity: 'legendary', frames: 2 },
    { id: 'f_doc_ton', name: 'Kỳ Vương Độc Tôn', rarity: 'unique', frames: 8 },
    { id: 'f_neon_shop', name: 'Bảng Hiệu Neon', rarity: 'rare', frames: 8 },
  ];

  function dprNow() { return Math.min(3, Math.max(1, Math.round(((root.devicePixelRatio || 1)) * 2) / 2)); }
  const cache = new Map();
  const layerCache = new Map();
  function avatar(frameId, lookSeed, scale, opts) {
    if (!HAS_DOC) return '';
    const o = Object.assign({ side: null, anim: 0, dead: false }, opts || {});
    const id = DRAW[frameId] ? frameId : 'f_none';
    const def = FRAME_DEF[id], n = def.n, F = DRAW[id];
    o.anim = ((o.anim | 0) % n + n) % n;
    const s = Math.max(1, Math.round(scale || 3)), css = 24 * s, dpr = dprNow(), px = Math.round(css * dpr);
    const key = [id, lookKey(lookSeed), s, dpr, o.side || '', o.anim, o.dead ? 1 : 0, o.gray ? 1 : 0, o.week, o.season, o.color].join('|');
    let url = cache.get(key);
    if (!url) {
      const cv = mk(px, px), c = cv.getContext('2d');
      setScale(px, U);
      const I = def.inset || INSET, R = F.r != null ? F.r : (def.r || WR);
      const lkey = [id, px, o.anim, o.gray ? 1 : 0, o.week, o.season, o.color].join('|');
      let LY = layerCache.get(lkey);
      if (!LY) {
        LY = {};
        const u = mk(px, px), uc = u.getContext('2d'); uc.scale(K, K); F.under(uc, o);
        if (o.gray) desat(u, 1, 0.92);
        LY.u = u;
        if (F.over) { const v = mk(px, px), vc = v.getContext('2d'); vc.scale(K, K); F.over(vc, o); if (o.gray) desat(v, 1, 0.92); LY.v = v; }
        if (layerCache.size > 160) layerCache.clear();
        layerCache.set(lkey, LY);
      }
      c.drawImage(LY.u, 0, 0);
      // chân dung
      const wpx = Math.round((U - 2 * I) * K);
      const pc = portraitCanvas(lookSeed && typeof lookSeed === "object" ? lookSeed : lookSeed >>> 0, wpx, o.dead);
      c.save(); c.scale(K, K);
      c.beginPath(); rr(c, I, I, U - 2 * I, U - 2 * I, R); c.clip();
      c.drawImage(pc, I, I, U - 2 * I, U - 2 * I);
      // bóng đổ trong mép ô
      c.beginPath(); rr(c, I - 6, I - 6, U - 2 * I + 12, U - 2 * I + 12, R + 6); rr(c, I, I, U - 2 * I, U - 2 * I, R);
      glow(c, 'rgba(0,0,0,.75)', 3.2); c.fillStyle = '#000'; c.fill('evenodd'); noGlow(c);
      c.restore();
      c.save(); c.scale(K, K);
      c.beginPath(); rr(c, I, I, U - 2 * I, U - 2 * I, R); c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = LW; c.stroke();
      if (o.side && SIDE[o.side]) {
        const col = SIDE[o.side];
        glow(c, col, 4); c.beginPath(); rr(c, I + 1.2, I + 1.2, U - 2 * I - 2.4, U - 2 * I - 2.4, Math.max(1, R - 1.2));
        c.strokeStyle = col; c.lineWidth = 2.4; c.stroke(); c.stroke(); noGlow(c);
        c.strokeStyle = lt(col, 0.6); c.lineWidth = 0.7; c.stroke();
      }
      c.restore();
      if (LY.v) c.drawImage(LY.v, 0, 0);
      url = cv.toDataURL('image/png');
      if (cache.size > 300) cache.clear();
      cache.set(key, url);
    }
    return `<img class="cos-ava ava-frame-svg fr-${id}" src="${url}" width="${css}" height="${css}" alt="" aria-hidden="true" draggable="false">`;
  }

  /* ------------------------------------------------------------ bậc hạng */
  const TIERS = [
    { id: 'ga_mo', name: 'Gà Mờ', min: 0, divisions: 1 },
    { id: 'tan_thu', name: 'Tân Thủ', min: 800, divisions: 3 },
    { id: 'linh_phong_may', name: 'Tập Sự Tiệm', min: 1000, divisions: 3 },
    { id: 'dan_choi_net', name: 'Khách Quen Phố', min: 1200, divisions: 3 },
    { id: 'cao_thu_quan', name: 'Cao Thủ Tiệm', min: 1400, divisions: 3 },
    { id: 'cao_thu', name: 'Cao Thủ', min: 1600, divisions: 3 },
    { id: 'dai_cao_thu', name: 'Đại Cao Thủ', min: 1800, divisions: 3 },
    { id: 'ky_thanh', name: 'Kỳ Thánh', min: 2000, divisions: 1 },
    { id: 'ky_vuong', name: 'Kỳ Vương', min: 2200, divisions: 1, topN: 50 },
  ];
  const ROMAN = ['', 'I', 'II', 'III'];
  function tierOf(elo, rankPos) {
    const e = Math.max(0, Number(elo) || 0);
    let i = 0;
    for (let k = 0; k < TIERS.length; k++) if (e >= TIERS[k].min) i = k;
    if (TIERS[i].topN && !(rankPos >= 1 && rankPos <= TIERS[i].topN)) i--; // ≥2200 ngoài top 50 vẫn là Kỳ Thánh
    const t = TIERS[i], nxt = TIERS[i + 1];
    if (t.divisions <= 1) return { tier: t, div: 0, label: t.name, next: nxt ? nxt.min : null, prevMin: t.min };
    const span = nxt.min - t.min, step = span / t.divisions;
    const idx = Math.min(t.divisions - 1, Math.floor((e - t.min) / step));
    const lo = t.min + Math.round(step * idx), hi = idx + 1 < t.divisions ? t.min + Math.round(step * (idx + 1)) : nxt.min;
    const div = t.divisions - idx;
    return { tier: t, div, label: `${t.name} ${ROMAN[div]}`, next: hi, prevMin: lo };
  }

  // vật liệu kim loại [sáng, giữa, tối, viền]
  const MAT = {
    wood: ['#eab47a', '#a86c3a', '#5a3418', '#2a1608'],
    iron: ['#e4e8f0', '#8a92a4', '#3c4250', '#14181f'],
    bronze: ['#ffd8a8', '#c8783a', '#6a3412', '#2a1204'],
    silver: ['#ffffff', '#c8d0dc', '#68707f', '#1e222c'],
    gold: ['#fff6c4', '#ffc81e', '#9c6400', '#3a2000'],
    plat: ['#ffffff', '#dbe8f4', '#7c94ae', '#1c2838'],
  };
  function heater(c, cx, top, w, h) {
    c.beginPath(); c.moveTo(cx - w / 2, top); c.quadraticCurveTo(cx, top + h * 0.08, cx + w / 2, top);
    c.lineTo(cx + w / 2, top + h * 0.42); c.bezierCurveTo(cx + w / 2, top + h * 0.78, cx + w * 0.16, top + h * 0.92, cx, top + h);
    c.bezierCurveTo(cx - w * 0.16, top + h * 0.92, cx - w / 2, top + h * 0.78, cx - w / 2, top + h * 0.42); c.closePath();
  }
  function metalShield(c, cx, top, w, h, M, field, rim) {
    rim = rim || 4.6;
    heater(c, cx, top, w, h); fs(c, lg(c, cx - w / 2, top, cx + w / 2, top + h, [M[0], M[1], M[2]]), M[3], LW * 1.1);
    const k = 1 - rim * 2 / w;
    heater(c, cx, top + rim, w - rim * 2, h - rim * 2.1);
    fs(c, lg(c, cx - w / 2, top, cx + w / 4, top + h, [lt(field, 0.35), field, dk(field, 0.45)]), M[3], LW * 0.9);
    c.save(); heater(c, cx, top + rim, w - rim * 2, h - rim * 2.1); c.clip();
    c.beginPath(); c.moveTo(cx - w / 2, top); c.lineTo(cx + w * 0.1, top); c.lineTo(cx - w * 0.3, top + h * 0.75); c.lineTo(cx - w / 2, top + h * 0.75); c.closePath();
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fill();
    c.restore();
    heater(c, cx, top + 1.3, w - 2.6, h - 2.8); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.9; c.stroke();
    return k;
  }
  function wing(c, side, x, y, s, M) {
    c.save(); c.translate(x, y); c.scale(side * s, s);
    const F = [[25, -1.0, 9], [27, -0.62, 9.5], [25, -0.24, 9], [20, 0.14, 8], [14, 0.5, 6.5]];
    F.forEach(([len, ang, w], i) => {
      c.save(); c.rotate(ang);
      c.beginPath(); c.moveTo(0, -w / 2); c.quadraticCurveTo(len * 0.6, -w * 0.95, len, 0); c.quadraticCurveTo(len * 0.55, w * 0.7, 0, w / 2); c.closePath();
      fs(c, lg(c, 0, -w / 2, len, w / 2, [M[0], M[1], M[2]]), M[3], LW / s);
      c.beginPath(); c.moveTo(2, 0); c.quadraticCurveTo(len * 0.55, -w * 0.25, len * 0.9, 0); c.strokeStyle = rgba(M[3], 0.45); c.lineWidth = 0.7 / s; c.stroke();
      c.restore();
    });
    c.restore();
  }
  function crown(c, cx, by, w, h, M, gem) {
    const x0 = cx - w / 2;
    c.beginPath(); c.moveTo(x0, by); c.lineTo(x0 - w * 0.06, by - h * 0.72); c.lineTo(x0 + w * 0.26, by - h * 0.38); c.lineTo(cx, by - h);
    c.lineTo(x0 + w * 0.74, by - h * 0.38); c.lineTo(x0 + w * 1.06, by - h * 0.72); c.lineTo(x0 + w, by); c.closePath();
    fs(c, lg(c, x0, by - h, x0 + w, by, [M[0], M[1], M[2]]), M[3], LW);
    c.beginPath(); rr(c, x0 - 0.5, by - h * 0.3, w + 1, h * 0.32, 1.2); fs(c, lg(c, 0, by - h * 0.3, 0, by, [M[1], M[2]]), M[3], LW * 0.9);
    [[x0 - w * 0.06, by - h * 0.72], [cx, by - h], [x0 + w * 1.06, by - h * 0.72]].forEach(([x, y]) => { circ(c, x, y, w * 0.07 + 0.9); fs(c, rg(c, x, y, 0.2, 2.6, ['#ffffff', M[0], M[1]], x - 0.6, y - 0.6), M[3], LW * 0.8); });
    if (gem) gemAt(c, cx, by - h * 0.14, h * 0.2, gem);
  }
  function gemAt(c, x, y, r, col, rot) {
    c.save(); c.translate(x, y); if (rot) c.rotate(rot);
    poly(c, [[0, -r], [r * 0.85, 0], [0, r], [-r * 0.85, 0]]);
    fs(c, rg(c, 0, 0, 0.1, r, [lt(col, 0.7), col, dk(col, 0.45)], -r * 0.3, -r * 0.4), dk(col, 0.75), LW * 0.8);
    poly(c, [[0, -r], [r * 0.85, 0], [0, 0]]); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill();
    circ(c, -r * 0.25, -r * 0.35, r * 0.18); c.fillStyle = '#fff'; c.fill();
    c.restore();
  }
  function rays(c, cx, cy, r0, r1, n, col) {
    c.save(); c.beginPath();
    for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + TAU / n / 2.6; c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos((a + b) / 2) * r1, cy + Math.sin((a + b) / 2) * r1); c.lineTo(cx + Math.cos(b) * r0, cy + Math.sin(b) * r0); }
    c.fillStyle = col; c.fill(); c.restore();
  }

  const BADGE = {
    ga_mo(c) {
      // gà con
      c.beginPath(); c.moveTo(42, 18); c.quadraticCurveTo(44, 8, 50, 10); c.quadraticCurveTo(48, 14, 52, 13); c.quadraticCurveTo(56, 11, 56, 19); c.closePath();
      fs(c, '#ffd23a', '#5a3a00', LW);
      circ(c, 50, 44, 24); fs(c, rg(c, 50, 44, 2, 26, ['#fff6b0', '#ffd23a', '#e09a10'], 42, 34), '#5a3a00', LW * 1.1);
      ell(c, 41, 41, 3.4, 4.6); fs(c, '#1a1020', null); ell(c, 59, 41, 3.4, 4.6); fs(c, '#1a1020', null);
      circ(c, 40, 39.4, 1.5); c.fillStyle = '#fff'; c.fill(); circ(c, 58, 39.4, 1.5); c.fill();
      ell(c, 36, 50, 4, 2.4); c.fillStyle = 'rgba(255,110,120,.5)'; c.fill(); ell(c, 64, 50, 4, 2.4); c.fill();
      poly(c, [[45.5, 47], [54.5, 47], [50, 54]]); fs(c, lg(c, 0, 47, 0, 54, ['#ffb060', '#e8641a']), '#5a2400', LW * 0.9);
      // nắp vỏ trên đầu
      c.save(); c.translate(56, 22); c.rotate(0.35);
      c.beginPath(); c.moveTo(-14, 4); c.bezierCurveTo(-14, -10, 14, -10, 14, 4); c.lineTo(10, 1); c.lineTo(6, 5); c.lineTo(1, 0.5); c.lineTo(-4, 5); c.lineTo(-9, 1); c.closePath();
      fs(c, lg(c, 0, -8, 0, 5, ['#ffffff', '#e2dcea']), '#4a3e52', LW);
      c.restore();
      // vỏ trứng dưới
      c.beginPath(); c.moveTo(18, 56); c.lineTo(26, 50); c.lineTo(32, 57); c.lineTo(40, 49); c.lineTo(48, 57); c.lineTo(56, 49); c.lineTo(64, 57); c.lineTo(72, 50); c.lineTo(82, 56);
      c.bezierCurveTo(84, 82, 66, 96, 50, 96); c.bezierCurveTo(34, 96, 16, 82, 18, 56); c.closePath();
      fs(c, lg(c, 18, 50, 82, 96, ['#ffffff', '#ece6f2', '#a89eb8']), '#4a3e52', LW * 1.1);
      [[30, 72, 2.2], [62, 80, 2.8], [46, 88, 1.6], [70, 64, 1.8]].forEach(([x, y, r]) => { ell(c, x, y, r, r * 0.8); c.fillStyle = 'rgba(200,150,170,.55)'; c.fill(); });
      c.beginPath(); c.moveTo(24, 64); c.quadraticCurveTo(26, 80, 38, 89); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.6; c.stroke();
    },
    tan_thu(c) {
      // khiên tròn gỗ ván dọc + vành sắt
      const cx = 50, cy = 44, R = 37;
      circ(c, cx, cy, R); fs(c, '#5a3418', '#1a0c04', LW * 1.1);
      c.save(); circ(c, cx, cy, R - 4.4); c.clip();
      const pl = ['#b77a44', '#a06634', '#c08650', '#9a6030', '#b07440'];
      for (let i = 0; i < 5; i++) {
        const x = cx - R + i * (2 * R / 5);
        c.fillStyle = lg(c, x, 0, x + 2 * R / 5, 0, [lt(pl[i], 0.2), pl[i], dk(pl[i], 0.2)]); c.fillRect(x, 0, 2 * R / 5 + 0.3, 100);
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 100); c.strokeStyle = '#3a1e08'; c.lineWidth = 1; c.stroke();
        c.beginPath(); for (let y = 6; y < 90; y += 4) { c.moveTo(x + 3 + Math.sin(y * 0.2 + i) * 1.5, y); c.lineTo(x + 3 + Math.sin((y + 4) * 0.2 + i) * 1.5, y + 4); } c.strokeStyle = 'rgba(60,30,10,.35)'; c.lineWidth = 0.6; c.stroke();
      }
      c.fillStyle = rg(c, cx, cy, 10, R, ['rgba(255,220,170,.25)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.35)'], cx - 12, cy - 14); c.fillRect(0, 0, 100, 100);
      c.restore();
      c.beginPath(); c.arc(cx, cy, R - 2.2, 0, TAU); c.strokeStyle = lg(c, 0, 8, 0, 82, MAT.iron.slice(0, 3)); c.lineWidth = 4.4; c.stroke();
      circ(c, cx, cy, R - 4.4); c.strokeStyle = '#1a0c04'; c.lineWidth = LW * 0.8; c.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rivet(c, cx + Math.cos(a) * (R - 2.2), cy + Math.sin(a) * (R - 2.2), 1.7, { hi: '#fff', mid: '#aab', sh: '#445', ol: '#111' }); }
      circ(c, cx, cy, 9); fs(c, rg(c, cx, cy, 0.5, 9, MAT.iron.slice(0, 3), cx - 3, cy - 3), '#14181f', LW);
      circ(c, cx - 2.6, cy - 3, 2.2); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
    },
    linh_phong_may(c) {
      metalShield(c, 50, 6, 66, 78, MAT.iron, '#43a047', 6);
      // chữ V lính
      poly(c, [[28, 34], [50, 52], [72, 34], [72, 44], [50, 62], [28, 44]]); fs(c, lg(c, 0, 34, 0, 62, ['#ffffff', '#c8ccd8']), '#14181f', LW * 0.9);
      gemAt(c, 50, 26, 7.5, '#7dff6a');
      [[17, 12], [83, 12], [17, 44], [83, 44], [50, 80]].forEach(([x, y]) => rivet(c, x, y, 2.4, { hi: '#fff', mid: '#b8bccc', sh: '#4a505e', ol: '#14181f' }));
    },
    dan_choi_net(c) {
      // khiên đồng có răng thành trên
      c.save();
      c.beginPath(); c.moveTo(18, 4); c.lineTo(28, 4); c.lineTo(28, 10); c.lineTo(40, 10); c.lineTo(40, 4); c.lineTo(60, 4); c.lineTo(60, 10); c.lineTo(72, 10); c.lineTo(72, 4); c.lineTo(82, 4);
      c.lineTo(82, 40); c.bezierCurveTo(82, 66, 62, 78, 50, 86); c.bezierCurveTo(38, 78, 18, 66, 18, 40); c.closePath();
      fs(c, lg(c, 18, 4, 82, 86, MAT.bronze.slice(0, 3)), MAT.bronze[3], LW * 1.1);
      c.restore();
      heater(c, 50, 15, 52, 64); fs(c, lg(c, 24, 15, 70, 80, ['#8fd0ff', '#2f86e0', '#123c80']), MAT.bronze[3], LW * 0.9);
      c.save(); heater(c, 50, 15, 52, 64); c.clip(); c.beginPath(); c.moveTo(20, 10); c.lineTo(56, 10); c.lineTo(28, 70); c.lineTo(20, 70); c.closePath(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill(); c.restore();
      // ngôi sao vàng
      const st = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7.6 : 17; st.push([50 + Math.cos(a) * r, 43 + Math.sin(a) * r]); }
      poly(c, st); fs(c, lg(c, 36, 28, 64, 58, MAT.gold.slice(0, 3)), MAT.gold[3], LW);
      poly(c, [st[0], st[1], [50, 43], st[9]]); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
      [[23, 18], [77, 18]].forEach(([x, y]) => rivet(c, x, y, 2.3, { hi: '#fff4e0', mid: '#d89a60', sh: '#6a3412', ol: '#2a1204' }));
    },
    cao_thu_quan(c) {
      wing(c, -1, 28, 32, 0.9, MAT.silver); wing(c, 1, 72, 32, 0.9, MAT.silver);
      metalShield(c, 50, 8, 56, 74, MAT.silver, '#a05cf0', 5.5);
      gemAt(c, 50, 40, 13, '#ff4fa8');
      c.beginPath(); c.moveTo(50, 18); c.lineTo(50, 24); c.moveTo(50, 56); c.lineTo(50, 70); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.6; c.stroke();
    },
    cao_thu(c) {
      wing(c, -1, 26, 32, 1, MAT.gold); wing(c, 1, 74, 32, 1, MAT.gold);
      metalShield(c, 50, 14, 54, 70, MAT.gold, '#ff8a1f', 5.5);
      crown(c, 50, 19, 34, 18, MAT.gold, '#3fd8ff');
      // kiếm vàng giữa khiên
      poly(c, [[50, 26], [54, 32], [53, 60], [47, 60], [46, 32]]); fs(c, lg(c, 46, 0, 54, 0, ['#ffffff', '#c8d0dc', '#68707f']), '#1e222c', LW * 0.9);
      c.beginPath(); rr(c, 40, 59, 20, 4, 1.5); fs(c, lg(c, 0, 59, 0, 63, MAT.gold.slice(0, 3)), MAT.gold[3], LW * 0.9);
      c.beginPath(); rr(c, 48, 63, 4, 9, 1.2); fs(c, '#6a3412', '#2a1204', LW * 0.8);
    },
    dai_cao_thu(c) {
      // kiếm chéo sau lưng
      [[-1], [1]].forEach(([s]) => {
        c.save(); c.translate(50, 46); c.rotate(s * 0.75);
        poly(c, [[0, -44], [3.2, -38], [3, 20], [-3, 20], [-3.2, -38]]); fs(c, lg(c, -3, 0, 3, 0, MAT.plat.slice(0, 3)), MAT.plat[3], LW * 0.9);
        c.beginPath(); rr(c, -8, 20, 16, 3.6, 1.4); fs(c, lg(c, 0, 20, 0, 24, MAT.gold.slice(0, 3)), MAT.gold[3], LW * 0.9);
        c.beginPath(); rr(c, -2, 24, 4, 9, 1.2); fs(c, '#5a1010', '#200404', LW * 0.8);
        c.restore();
      });
      wing(c, -1, 27, 34, 1.08, MAT.plat); wing(c, 1, 73, 34, 1.08, MAT.plat);
      metalShield(c, 50, 15, 54, 70, MAT.plat, '#e53935', 6);
      crown(c, 50, 20, 36, 19, MAT.plat, '#3fd8ff');
      gemAt(c, 50, 47, 13, '#ffe14d');
      c.beginPath(); c.moveTo(37, 47); c.lineTo(28, 47); c.moveTo(63, 47); c.lineTo(72, 47); c.strokeStyle = rgba('#ffffff', 0.7); c.lineWidth = 1.4; c.stroke();
    },
    ky_thanh(c) {
      rays(c, 50, 44, 22, 48, 16, 'rgba(255,214,90,.55)');
      wing(c, -1, 26, 36, 1.12, MAT.gold); wing(c, 1, 74, 36, 1.12, MAT.gold);
      metalShield(c, 50, 18, 56, 70, MAT.plat, '#ffc400', 6);
      crown(c, 50, 22, 36, 20, MAT.gold, '#ff3b5c');
      // kim cương lớn nhiều mặt
      const cx = 50, cy = 52;
      poly(c, [[cx - 15, cy - 6], [cx - 8, cy - 14], [cx + 8, cy - 14], [cx + 15, cy - 6], [cx, cy + 16]]);
      fs(c, lg(c, cx - 15, cy - 14, cx + 15, cy + 16, ['#ffffff', '#b8f4ff', '#3fb8e8', '#1a6a9a']), '#0c2a44', LW);
      c.beginPath(); c.moveTo(cx - 15, cy - 6); c.lineTo(cx + 15, cy - 6); c.moveTo(cx - 8, cy - 14); c.lineTo(cx - 5, cy - 6); c.lineTo(cx, cy + 16); c.lineTo(cx + 5, cy - 6); c.lineTo(cx + 8, cy - 14);
      c.moveTo(cx - 5, cy - 6); c.lineTo(cx, cy - 14); c.lineTo(cx + 5, cy - 6); c.moveTo(cx - 15, cy - 6); c.lineTo(cx, cy + 16); c.lineTo(cx + 15, cy - 6);
      c.strokeStyle = 'rgba(12,42,68,.6)'; c.lineWidth = 0.7; c.stroke();
      poly(c, [[cx - 8, cy - 14], [cx - 5, cy - 6], [cx - 15, cy - 6]]); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill();
      gemAt(c, 33, 38, 4.4, '#3ccf7a'); gemAt(c, 67, 38, 4.4, '#3ccf7a');
      sparkle(c, 64, 42, 5.4, '#ffffff'); sparkle(c, 22, 14, 3.6, '#fff2a8');
    },
    ky_vuong(c, anim) {
      const on = anim & 1;
      // hào quang lửa
      c.save(); glow(c, on ? '#ff8a1f' : '#ff3b2e', 6);
      c.beginPath();
      for (let i = 0; i < 11; i++) { const a = -Math.PI * 1.08 + i / 10 * Math.PI * 1.16, r = 47 + (i % 2) * 3; tuft(c, 50 + Math.cos(a) * 24, 54 + Math.sin(a) * 24, 50 + Math.cos(a + 0.14) * r, 54 + Math.sin(a + 0.14) * r, 6.5); }
      fs(c, on ? '#ffa02a' : '#ff6a1a', '#4a0a04', LW * 0.8); c.restore();
      wing(c, -1, 25, 40, 1.12, MAT.gold); wing(c, 1, 75, 40, 1.12, MAT.gold);
      c.save(); glow(c, on ? '#ffd23a' : '#ff5a2e', on ? 5 : 2);
      metalShield(c, 50, 22, 58, 72, MAT.gold, '#b8201a', 6);
      c.restore();
      metalShield(c, 50, 22, 58, 72, MAT.gold, '#b8201a', 6);
      crown(c, 50, 25, 38, 22, MAT.gold, '#3ccf7a');
      [[36, 18], [64, 18]].forEach(([x, y]) => gemAt(c, x, y, 3, '#3ccf7a'));
      // rồng vàng trong khiên
      c.save(); heater(c, 50, 28, 46, 60); c.clip();
      const sv = K; const pts = spline([[64, 84], [70, 72], [56, 66], [40, 64], [34, 54], [42, 46]], 5);
      const h = dragonBody(c, pts, 9, DRAGON_GOLD, { spikeSide: 1 });
      dragonHead(c, h.x, h.y, h.ang + 0.1, 0.95, DRAGON_GOLD);
      K = sv;
      c.restore();
    },
  };
  const BADGE_W = 100;
  function badgeUrl(id, div, s, anim) {
    const dpr = dprNow(), css = 20 * s, px = Math.round(css * dpr);
    const key = ['b', id, div, s, dpr, anim & 1].join('|');
    let url = cache.get(key);
    if (url) return { url, css };
    const cv = mk(px, px), c = cv.getContext('2d');
    setScale(px, BADGE_W);
    c.scale(K, K);
    const t = TIERS.find((x) => x.id === id);
    const hasDots = t && t.divisions > 1;
    if (hasDots) { c.save(); c.translate(50, 0); c.scale(0.92, 0.92); c.translate(-50, -1); }
    BADGE[id](c, anim);
    if (hasDots) c.restore();
    if (hasDots) {
      const lit = Math.max(1, Math.min(3, 4 - (div || 3)));
      [33, 50, 67].forEach((x, i) => {
        const on = i < lit;
        if (on) { c.save(); glow(c, '#ffd23a', 2.5); }
        poly(c, [[x, 85.5], [x + 6, 91.5], [x, 97.5], [x - 6, 91.5]]);
        fs(c, on ? rg(c, x, 91.5, 0.3, 6.5, ['#fff6c0', '#ffbf10', '#9a5e00'], x - 1.6, 89.2) : lg(c, 0, 86, 0, 97, ['#5a5070', '#2a2238']), '#120c18', LW * 0.9);
        if (on) c.restore();
      });
    }
    url = cv.toDataURL('image/png');
    cache.set(key, url);
    return { url, css };
  }
  function badge(tierId, div, scale, anim) {
    if (!HAS_DOC) return '';
    const id = BADGE[tierId] ? tierId : 'ga_mo';
    const s = Math.max(1, Math.round(scale || 2));
    const { url, css } = badgeUrl(id, div, s, anim | 0);
    return `<img class="cos-badge rank-badge-svg rb-${id}" src="${url}" width="${css}" height="${css}" alt="" aria-hidden="true" draggable="false">`;
  }

  /* ------------------------------------------------------------ danh hiệu */
  const TITLES = [
    { id: 't_khai_bat', name: 'Khai Cuộc Mở Tiệm', rarity: 'common' },
    { id: 't_than_chan', name: 'Thánh Chặn Đầu', rarity: 'rare' },
    { id: 't_lat_keo', name: 'Vua Lật Kèo', rarity: 'epic' },
    { id: 't_chop_nhoang', name: 'Tốc Chiến Chớp Nhoáng', rarity: 'rare' },
    { id: 't_ben_bi', name: 'Thủ Thành Lì Đòn', rarity: 'rare' },
    { id: 't_khong_run', name: 'Tay Không Run', rarity: 'rare' },
    { id: 't_than_toc', name: 'Thần Tốc Ra Quân', rarity: 'epic' },
    { id: 't_chuoi10', name: 'Chuỗi Mười Không Gãy', rarity: 'epic' },
    { id: 't_san_cao_thu', name: 'Kẻ Săn Cao Thủ', rarity: 'epic' },
    { id: 't_cam_o', name: 'Cầm O Vẫn Thắng', rarity: 'epic' },
    { id: 't_hoa_vuong', name: 'Hoà Bình Chủ Nghĩa', rarity: 'rare' },
    { id: 't_tram_tran', name: 'Ông Trùm Ngồi Lì', rarity: 'epic' },
    { id: 't_ngan_tran', name: 'Chủ Ghế Caro', rarity: 'legendary' },
    { id: 't_chieu_doc', name: 'Kỳ Thủ Đêm Khuya', rarity: 'rare' },
    { id: 't_chat_tay', name: 'Thầy Giáo Làng', rarity: 'common' },
    { id: 't_ky_vuong_n', name: 'Kỳ Thánh Mùa N', rarity: 'legendary' },
  ];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function ribbon(titleId, season) {
    const t = TITLES.find((x) => x.id === titleId);
    if (!t) return '';
    const name = t.id === 't_ky_vuong_n' ? t.name.replace(/N$/, season != null ? String(season) : 'N') : t.name;
    return `<span class="title-ribbon r-${t.rarity}" title="${esc(name)}"><span class="tr-in">${esc(name)}</span></span>`;
  }
  function chip(tierOrElo, div, scale, rankPos) {
    let id = tierOrElo, d = div, label;
    if (typeof tierOrElo === 'number') { const r = tierOf(tierOrElo, rankPos); id = r.tier.id; d = r.div; label = r.label; }
    if (!label) { const t = TIERS.find((x) => x.id === id) || TIERS[0]; label = t.name + (t.divisions > 1 && d ? ' ' + ROMAN[d] : ''); }
    return `<span class="rank-chip rc-${id}">${badge(id, d, scale || 1)}<span class="rc-nm">${esc(label)}</span></span>`;
  }

  /* Ribbon: dải lụa gắn 2 đinh tán, đuôi én gấp phía sau; màu theo độ hiếm. */
  const TAIL = 'polygon(0 0,100% 0,100% 100%,0 100%,6px 50%)';
  const TAIL_R = 'polygon(0 0,100% 0,calc(100% - 6px) 50%,100% 100%,0 100%)';
  const CSS = `
.title-ribbon{--a:#eef0f6;--b:#b4b8c8;--c:#7c8094;--tail:#5c6074;--ink:#1c1a26;--ol:#1a1824;--stud:#ffffff;--studm:#9aa0b4;--stitch:rgba(255,255,255,.55);--glint:rgba(255,255,255,.6);
  position:relative;display:inline-flex;vertical-align:middle;max-width:100%;height:24px;padding:0 9px;box-sizing:border-box;isolation:isolate;
  filter:drop-shadow(1px 0 0 var(--ol)) drop-shadow(-1px 0 0 var(--ol)) drop-shadow(0 1px 0 var(--ol)) drop-shadow(0 -1px 0 var(--ol)) drop-shadow(0 2px 1.5px rgba(0,0,0,.35))}
.title-ribbon::before,.title-ribbon::after{content:"";position:absolute;top:6px;width:16px;height:18px;z-index:-1;background:linear-gradient(180deg,var(--c),var(--tail))}
.title-ribbon::before{left:0;clip-path:${TAIL}}
.title-ribbon::after{right:0;clip-path:${TAIL_R}}
.title-ribbon .tr-in{position:relative;display:block;height:20px;min-width:0;max-width:calc(18ch + 34px);padding:0 17px;box-sizing:border-box;border-radius:3px;
  overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:800 11.5px/20px 'Be Vietnam Pro',system-ui,sans-serif;letter-spacing:.01em;color:var(--ink);
  text-shadow:0 1px 0 rgba(255,255,255,.45);
  background:
    radial-gradient(circle at 7px 50%,var(--stud) 0 1px,var(--studm) 1.6px 2.4px,var(--ol) 2.6px 3.1px,transparent 3.3px),
    radial-gradient(circle at calc(100% - 7px) 50%,var(--stud) 0 1px,var(--studm) 1.6px 2.4px,var(--ol) 2.6px 3.1px,transparent 3.3px),
    linear-gradient(180deg,rgba(255,255,255,.5) 0,rgba(255,255,255,.12) 42%,rgba(255,255,255,0) 50%,rgba(0,0,0,.14) 100%),
    linear-gradient(105deg,transparent 18%,rgba(255,255,255,.2) 32%,transparent 46%,transparent 62%,rgba(255,255,255,.12) 74%,transparent 86%),
    linear-gradient(180deg,var(--a),var(--b) 55%,var(--c));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.7),inset 0 -1px 0 rgba(0,0,0,.3)}
.title-ribbon .tr-in::before{content:"";position:absolute;left:12px;right:12px;top:2.5px;bottom:2.5px;border-top:1px dashed var(--stitch);border-bottom:1px dashed var(--stitch);pointer-events:none}
.title-ribbon.r-rare,.title-ribbon.r-epic,.title-ribbon.r-unique{--ink:#ffffff}
.title-ribbon.r-rare .tr-in,.title-ribbon.r-epic .tr-in,.title-ribbon.r-unique .tr-in{text-shadow:0 1px 0 rgba(0,0,0,.55),0 0 2px rgba(0,0,0,.35)}
.title-ribbon.r-common{--a:#f2f3f8;--b:#c2c5d2;--c:#868a9c;--tail:#5e6274;--ol:#20202a;--ink:#24222e}
.title-ribbon.r-rare{--a:#8cc6ff;--b:#2f7ae8;--c:#1a4aa0;--tail:#122f6a;--ol:#07173a;--stud:#ffffff;--studm:#b8d4f4;--stitch:rgba(200,228,255,.55)}
.title-ribbon.r-epic{--a:#d6a8ff;--b:#8a46d8;--c:#4e2090;--tail:#33125e;--ol:#16062e;--stud:#fff8d0;--studm:#ffc81e;--stitch:rgba(255,214,120,.6)}
.title-ribbon.r-legendary{--a:#fff8d0;--b:#ffcc2a;--c:#c08400;--tail:#8a5600;--ol:#3a2000;--ink:#3a1c00;--stud:#ffffff;--studm:#e8483a;--stitch:rgba(140,80,0,.45)}
.title-ribbon.r-unique{--a:#ff8a6a;--b:#d0281c;--c:#7a0c08;--tail:#4e0604;--ol:#240302;--stud:#fff8d0;--studm:#ffc81e;--stitch:rgba(255,214,90,.75)}
.title-ribbon.r-legendary .tr-in::after,.title-ribbon.r-unique .tr-in::after{content:"";position:absolute;top:0;bottom:0;left:-40%;width:30%;pointer-events:none;
  background:linear-gradient(100deg,transparent,rgba(255,255,255,.7),transparent);animation:caroRbShine 3.2s ease-in-out infinite}
@keyframes caroRbShine{0%,55%{left:-40%}100%{left:120%}}
@media (prefers-reduced-motion:reduce){.title-ribbon .tr-in::after{animation:none;display:none}}
.rank-chip{display:inline-flex;align-items:center;gap:4px;vertical-align:middle;font:800 11px/1 'Baloo 2','Be Vietnam Pro',system-ui,sans-serif;color:inherit;white-space:nowrap}
.rank-chip svg,.rank-chip img{display:block;flex:none}
.rank-chip.rc-ky_thanh .rc-nm,.rank-chip.rc-ky_vuong .rc-nm{color:var(--rc-gold,#ffe14d)}
.cos-ava,.cos-badge{display:inline-block;vertical-align:middle;image-rendering:auto;-webkit-user-drag:none;user-select:none}
.px{image-rendering:pixelated}
`;
  let injected = false;
  function injectCSS() {
    if (injected || !HAS_DOC) return;
    const old = document.getElementById('caro-cos-css');
    if (old) { old.textContent = CSS; injected = true; return; }
    const el = document.createElement('style');
    el.id = 'caro-cos-css';
    el.textContent = CSS;
    document.head.appendChild(el);
    injected = true;
  }

  root.CaroCos = { RARITY, SIDE, FRAMES, avatar, TIERS, tierOf, badge, TITLES, ribbon, chip, CSS, injectCSS, HD: true };
})(window);
