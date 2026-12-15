/* Phông phòng Cờ Caro — bản minh hoạ HD (Canvas 2D vector: path, gradient, quầng sáng, texture thủ tục).
   Thay thế room-bg.js với cùng API:
     CaroRooms.list
     CaroRooms.paint(ctx, id, W, H, frame)   W,H = pixel thiết bị thật; frame ≈ 24 khung/giây
     CaroRooms.mount(canvas, id) → { set(id), stop() }
   Bố cục: chi tiết dồn lên dải trên, dải dưới (sàn/bàn gần) và hai mép; vùng giữa (bàn cờ) để yên và tối hơn nhẹ.
   window.CaroRoomsNoSign = true trước khi vẽ: ẩn biển LED mặc định trên tường (màn đăng nhập v3.0 đặt logo riêng ở đó).
  mount(): lớp tĩnh vẽ 1 lần vào canvas đệm; mỗi khung chỉ chép đệm + vẽ lớp động (quạt, mưa, xe, đèn lồng…). */
(function (root) {
  'use strict';
  let c = null, OL = 1, INK = '#120c16';
  const TAU = Math.PI * 2;
  const rnd = (i, k) => { let s = (i * 374761393 + k * 668265263 + 1013904223) >>> 0; s = Math.imul(s ^ (s >>> 13), 1274126177); s = Math.imul(s ^ (s >>> 16), 2246822519); return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (a, n) => ((a % n) + n) % n;

  /* ------------------------------------------------------------------ công cụ vẽ */
  function hexA(h, a) {
    if (a == null || a >= 1 || h[0] !== '#') return h;
    const n = parseInt(h.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, a).toFixed(3) + ')';
  }
  function stops(g, arr) { const n = arr.length - 1; arr.forEach((s, i) => { if (Array.isArray(s)) g.addColorStop(s[0], s[1]); else g.addColorStop(n ? i / n : 0, s); }); return g; }
  const lin = (x0, y0, x1, y1, arr) => stops(c.createLinearGradient(x0, y0, x1, y1), arr);
  const rad = (x, y, r0, r1, arr) => stops(c.createRadialGradient(x, y, r0, x, y, Math.max(r0 + 0.01, r1)), arr);
  function rr(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function poly(p) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }
  function fs(fill, stroke, lw) {
    if (fill != null) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || OL; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); }
  }
  function box(x, y, w, h, r, fill, stroke, lw) { rr(x, y, w, h, r); fs(fill, stroke, lw); }
  function ell(x, y, rx, ry, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, TAU); fs(fill, stroke, lw); }
  function line(x0, y0, x1, y1, col, lw) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); }
  function wire(x0, y0, x1, y1, sag, col, lw) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); }
  // quầng sáng mềm (radial gradient), sy = nén dọc
  function glow(x, y, r, col, a, sy) {
    if (!(r > 0.5) || a <= 0) return;
    c.save(); c.translate(x, y); if (sy) c.scale(1, sy);
    c.fillStyle = rad(0, 0, 0, r, [[0, hexA(col, a)], [0.35, hexA(col, a * 0.5)], [0.7, hexA(col, a * 0.15)], [1, hexA(col, 0)]]);
    c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
  }
  function add(fn) { c.save(); c.globalCompositeOperation = 'lighter'; fn(); c.restore(); }
  function clip(pathFn, fn) { c.save(); pathFn(); c.clip(); fn(); c.restore(); }
  function font(px, w) { return (w || 800) + ' ' + Math.max(1, px).toFixed(1) + "px 'Baloo 2', 'Be Vietnam Pro', system-ui, sans-serif"; }
  function txt(s, x, y, px, fill, o) {
    o = o || {}; c.save();
    c.font = font(px, o.w);
    if (o.maxW) { const m = c.measureText(s).width; if (m > o.maxW) { px *= o.maxW / m; c.font = font(px, o.w); } }
    c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
    if (o.rot) { c.translate(x, y); c.rotate(o.rot); x = 0; y = 0; }
    if (o.shadow) { c.fillStyle = o.shadow; c.fillText(s, x + px * 0.04, y + px * 0.07); }
    if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.blur || px * 0.5; }
    if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.lw || px * 0.14; c.strokeStyle = o.stroke; c.strokeText(s, x, y); }
    c.fillStyle = fill; c.fillText(s, x, y);
    if (o.glow && o.twice) c.fillText(s, x, y);
    c.restore(); return px;
  }
  // sàn phối cảnh: ô vuông hội tụ về (vx, vy), y0 = mép xa, y1 = đáy
  function floorGrid(W, y0, y1, vx, vy, cols, rows, colA, colB, lineCol, lw, spanK) {
    const X = (xb, y) => vx + (xb - vx) * (y - vy) / (y1 - vy);
    const span = W * (spanK || 1.9), xs = [];
    for (let i = 0; i <= cols; i++) xs.push(vx - span / 2 + span * i / cols);
    const ys = [];
    for (let j = 0; j <= rows; j++) { const t = j / rows; ys.push(y0 + (y1 - y0) * (t * t * 0.55 + t * 0.45)); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      poly([X(xs[i], ys[j]), ys[j], X(xs[i + 1], ys[j]), ys[j], X(xs[i + 1], ys[j + 1]), ys[j + 1], X(xs[i], ys[j + 1]), ys[j + 1]]);
      c.fillStyle = (i + j) % 2 ? colA : colB; c.fill();
    }
    if (lineCol) {
      c.beginPath();
      for (let j = 0; j <= rows; j++) { c.moveTo(0, ys[j]); c.lineTo(W, ys[j]); }
      for (let i = 0; i <= cols; i++) { c.moveTo(X(xs[i], y0), y0); c.lineTo(xs[i], y1); }
      c.strokeStyle = lineCol; c.lineWidth = lw; c.stroke();
    }
    return { X, ys, xs };
  }
  // làm yên vùng giữa: tối nhẹ hình elip + vignette mép
  function calm(L, a) {
    const { W, H, P } = L;
    c.save(); c.translate(W / 2, H * (P ? 0.49 : 0.5));
    const rx = P ? W * 0.75 : H * 0.85, ry = P ? H * 0.3 : H * 0.55;
    c.scale(rx, ry);
    c.fillStyle = rad(0, 0, 0, 1, [[0, 'rgba(6,4,12,' + a + ')'], [0.55, 'rgba(6,4,12,' + a * 0.7 + ')'], [1, 'rgba(6,4,12,0)']]);
    c.fillRect(-1, -1, 2, 2); c.restore();
    const R = Math.hypot(W, H) / 2;
    c.fillStyle = rad(W / 2, H / 2, R * 0.55, R, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.38)']]);
    c.beginPath(); c.rect(0, 0, W, H); c.moveTo(W / 2 + R * 0.55, H / 2); c.arc(W / 2, H / 2, R * 0.55, 0, TAU); c.fill('evenodd');
  }
  function layout(W, H) {
    const P = H > W * 1.15;
    const s = Math.min(W, H * 0.78) / 400;
    return { W, H, P, s, cx: W / 2 };
  }

  /* ------------------------------------------------------------------ vật liệu thủ tục: tile nhiễu cache 1 lần → pattern (rẻ) */
  const TEX = {};
  const mkCanvas = (w, h) => { const v = document.createElement('canvas'); v.width = Math.max(1, Math.ceil(w)); v.height = Math.max(1, Math.ceil(h)); return v; };
  function tile(key, fill) { if (!TEX[key]) { const v = mkCanvas(128, 128); fill(v.getContext('2d'), 128); TEX[key] = v; } return TEX[key]; }
  // hạt mịn: điểm sáng/tối ngẫu nhiên (dùng 'overlay')
  const GRAIN = () => tile('g', (x, n) => {
    const im = x.createImageData(n, n), d = im.data;
    for (let i = 0; i < n * n; i++) { const v = rnd(i, 977), g = v > 0.5 ? 255 : 0; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g; d[i * 4 + 3] = Math.abs(v - 0.5) * 2 * (rnd(i, 978) > 0.55 ? 255 : 90); }
    x.putImageData(im, 0, 0);
  });
  // loang tần số thấp (sơn loang, ố, đá), liền mép
  function blotch(key, cells, seed) {
    return tile(key, (x, n) => {
      const sm = mkCanvas(cells, cells), sx = sm.getContext('2d'), im = sx.createImageData(cells, cells), d = im.data;
      for (let i = 0; i < cells * cells; i++) { const v = rnd(i, seed); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v > 0.5 ? 255 : 0; d[i * 4 + 3] = Math.abs(v - 0.5) * 2 * 255; }
      sx.putImageData(im, 0, 0);
      const big = mkCanvas(cells * 3, cells * 3), bx = big.getContext('2d');
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) bx.drawImage(sm, a * cells, b * cells);
      x.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
      x.drawImage(big, -n, -n, n * 3, n * 3);
    });
  }
  const MOTTLE = () => blotch('m', 12, 979), MOTTLE2 = () => blotch('m2', 24, 983);
  // tile đã phóng sẵn theo tỉ lệ (cache) → pattern không cần lọc mỗi lần tô (nhanh hơn nhiều trên CPU)
  function scaledTile(t, key, sc, smooth) {
    const k = key + '@' + sc.toFixed(2);
    if (!TEX[k]) {
      const n = Math.max(1, Math.round(128 * sc)), v = mkCanvas(n, n), x = v.getContext('2d');
      x.imageSmoothingEnabled = !!smooth;
      const p = x.createPattern(t, 'repeat');
      if (p && p.setTransform && root.DOMMatrix) { p.setTransform(new DOMMatrix([n / 128, 0, 0, n / 128, 0, 0])); x.fillStyle = p; x.fillRect(0, 0, n, n); }
      else x.drawImage(t, 0, 0, n, n);
      TEX[k] = v;
    }
    return TEX[k];
  }
  // phủ texture lên vùng (tuỳ chọn clip theo path)
  function tex(t, x, y, w, h, a, op, path) {
    if (!(a > 0) || w <= 0 || h <= 0) return;
    c.save();
    if (path) { path(); c.clip(); }
    const p = c.createPattern(t, 'repeat');
    if (p && p.setTransform && root.DOMMatrix) p.setTransform(new DOMMatrix([1, 0, 0, 1, Math.round(x), Math.round(y)]));
    c.imageSmoothingEnabled = false;
    c.globalAlpha = Math.min(1, a); c.globalCompositeOperation = op || 'source-over'; c.fillStyle = p; c.fillRect(x, y, w, h);
    c.restore();
  }
  const grain = (x, y, w, h, a, s, path) => tex(scaledTile(GRAIN(), 'g', Math.max(1, Math.round(s * 0.45)), false), x, y, w, h, a * 0.45, 'source-over', path);
  const mottle = (x, y, w, h, a, s, path, op) => tex(scaledTile(MOTTLE(), 'm', Math.max(0.5, Math.round(s * 2.2 * 2) / 2), true), x, y, w, h, a * 0.3, op || 'source-over', path);
  // vết ố tròn loang + vệt ố chảy từ mép trên
  function stains(x, y, w, h, n, col, a, seed) {
    for (let i = 0; i < n; i++) glow(x + w * rnd(i, seed), y + h * rnd(i, seed + 1), Math.min(w, h * 2, 900) * (0.05 + rnd(i, seed + 2) * 0.12), col, a * (0.5 + rnd(i, seed + 3) * 0.6), 0.45 + rnd(i, seed + 4) * 0.6);
  }
  function drips(x, y, w, len, n, dw, col, a, seed) {
    for (let i = 0; i < n; i++) {
      const px = x + w * rnd(i, seed), ww = dw * (0.5 + rnd(i, seed + 1)), ll = len * (0.3 + rnd(i, seed + 2) * 0.7);
      c.fillStyle = lin(0, y, 0, y + ll, [hexA(col, a), hexA(col, a * 0.5), hexA(col, 0)]); rr(px, y, ww, ll, ww / 2); c.fill();
    }
  }
  function crack(x, y, len, ang, col, lw, seed) {
    c.beginPath(); c.moveTo(x, y); let px = x, py = y; const n = 7;
    for (let i = 1; i <= n; i++) {
      const a = ang + (rnd(i, seed) - 0.5) * 1.1; px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; c.lineTo(px, py);
      if (rnd(i, seed + 1) > 0.72) { const b = a + (rnd(i, seed + 2) > 0.5 ? 0.9 : -0.9); c.lineTo(px + Math.cos(b) * len * 0.14, py + Math.sin(b) * len * 0.14); c.moveTo(px, py); }
    }
    c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  // vết xước kim loại/nhựa: cặp sáng + tối
  function scratches(x, y, w, h, n, lw, seed, light, dark, ang) {
    const A = ang == null ? 0 : ang;
    for (const [col, off] of [[dark || 'rgba(0,0,0,0.25)', lw], [light || 'rgba(255,255,255,0.28)', 0]]) {
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const px = x + w * rnd(i, seed), py = y + h * rnd(i, seed + 1), l = Math.min(w, h * 3) * (0.05 + rnd(i, seed + 2) * 0.2), a = A + (rnd(i, seed + 3) - 0.5) * 0.7;
        c.moveTo(px, py + off); c.lineTo(px + Math.cos(a) * l, py + off + Math.sin(a) * l);
      }
      c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke();
    }
  }
  // ván gỗ: màu từng tấm, thớ lượn, mắt gỗ, khe ván. vertical = tấm dựng đứng
  function wood(x, y, w, h, pw, cols, vertical, seed, s, grainCol) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    const LEN = vertical ? h : w, ACR = vertical ? w : h, n = Math.ceil(ACR / pw);
    const P = (u, v) => vertical ? [x + v, y + u] : [x + u, y + v];
    for (let i = 0; i < n; i++) {
      const v0 = i * pw, col = cols[Math.floor(rnd(i, seed) * cols.length)];
      const a = P(0, v0); c.fillStyle = col; if (vertical) c.fillRect(a[0], a[1], pw + 0.5, LEN); else c.fillRect(a[0], a[1], LEN, pw + 0.5);
      // thớ
      c.beginPath();
      const k = 4 + Math.floor(rnd(i, seed + 1) * 3), seg = 10;
      for (let j = 0; j < k; j++) {
        const vv = v0 + pw * (j + 0.5) / k, ph = rnd(i * 7 + j, seed + 2) * TAU, amp = pw * (0.05 + rnd(i * 7 + j, seed + 3) * 0.08), f = (1 + rnd(j, seed + 4) * 2) / LEN * TAU;
        for (let q = 0; q <= seg; q++) { const u = LEN * q / seg, p = P(u, vv + Math.sin(u * f + ph) * amp); q ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
      }
      c.strokeStyle = grainCol || 'rgba(40,16,4,0.22)'; c.lineWidth = Math.max(0.6, s * 0.55); c.stroke();
      // mắt gỗ
      if (rnd(i, seed + 5) > 0.45) {
        const p = P(LEN * rnd(i, seed + 6), v0 + pw * (0.3 + rnd(i, seed + 7) * 0.4)), r = pw * 0.12;
        for (let q = 0; q < 3; q++) { c.beginPath(); c.ellipse(p[0], p[1], vertical ? r * (1 + q * 0.6) : r * (2.4 + q * 1.2), vertical ? r * (2.4 + q * 1.2) : r * (1 + q * 0.6), 0, 0, TAU); c.strokeStyle = 'rgba(40,16,4,' + (0.35 - q * 0.08) + ')'; c.lineWidth = Math.max(0.5, s * 0.5); c.stroke(); }
      }
      // khe ván: bóng + mép sáng
      const e0 = P(0, v0), e1 = P(LEN, v0);
      line(e0[0], e0[1], e1[0], e1[1], 'rgba(0,0,0,0.45)', Math.max(0.7, s * 0.9));
      const f0 = P(0, v0 + s), f1 = P(LEN, v0 + s);
      line(f0[0], f0[1], f1[0], f1[1], 'rgba(255,230,190,0.12)', Math.max(0.5, s * 0.5));
    }
    c.restore();
    grain(x, y, w, h, 0.35, s);
  }
  // gạch xây: màu từng viên, mạch vữa, cạnh sáng/tối
  function bricks(x, y, w, h, bw, bh, cols, mortar, seed, s) {
    c.fillStyle = mortar; c.fillRect(x, y, w, h);
    const g = Math.max(1, s * 0.9);
    for (let r = 0, yy = y; yy < y + h; r++, yy += bh) {
      for (let xx = x - (r % 2 ? bw / 2 : 0), k = 0; xx < x + w; xx += bw, k++) {
        c.fillStyle = cols[Math.floor(rnd(k + r * 31, seed) * cols.length)]; c.fillRect(xx + g, yy + g, bw - g * 2, bh - g * 2);
        c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(xx + g, yy + g, bw - g * 2, g);
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(xx + g, yy + bh - g * 2, bw - g * 2, g);
      }
    }
    grain(x, y, w, h, 0.5, s); mottle(x, y, w, h, 0.35, s * 2);
  }
  // lớp kính: dải phản chiếu chéo
  function sheen(x, y, w, h, a) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = 'rgba(255,255,255,' + a + ')';
    poly([x + w * 0.18, y, x + w * 0.46, y, x + w * 0.1, y + h, x - w * 0.18, y + h]); c.fill();
    c.fillStyle = 'rgba(255,255,255,' + a * 0.6 + ')';
    poly([x + w * 0.56, y, x + w * 0.64, y, x + w * 0.28, y + h, x + w * 0.2, y + h]); c.fill();
    c.restore();
  }
  // bóng tiếp đất mềm
  function shadow(cx, cy, rx, ry, a, col) {
    if (!(rx > 0.5)) return;
    c.save(); c.translate(cx, cy); c.scale(1, Math.max(0.01, ry / rx));
    const k = col || '#000000';
    c.fillStyle = rad(0, 0, 0, rx, [[0, hexA(k, a)], [0.55, hexA(k, a * 0.55)], [1, hexA(k, 0)]]); c.fillRect(-rx, -rx, 2 * rx, 2 * rx); c.restore();
  }
  // ambient occlusion: dải tối mềm theo cạnh (dir: 'down' tối ở trên, 'up' tối ở dưới, 'right' tối bên trái, 'left' tối bên phải)
  function ao(x, y, w, h, dir, a, col) {
    const k = col || '#000000', A = [[0, hexA(k, a)], [0.45, hexA(k, a * 0.35)], [1, hexA(k, 0)]];
    c.fillStyle = dir === 'down' ? lin(0, y, 0, y + h, A) : dir === 'up' ? lin(0, y + h, 0, y, A) : dir === 'right' ? lin(x, 0, x + w, 0, A) : lin(x + w, 0, x, 0, A);
    c.fillRect(x, y, w, h);
  }
  // tiền cảnh mờ: vẽ vào canvas nhỏ, làm mờ, phóng lên (rẻ hơn filter toàn khung)
  function fgBlur(x, y, w, h, blur, fn) {
    x = Math.floor(x); y = Math.floor(y); w = Math.ceil(w); h = Math.ceil(h);
    const k = 0.25, a = mkCanvas(w * k, h * k), prev = c, pOL = OL, pINK = INK;
    c = a.getContext('2d'); c.scale(k, k); c.translate(-x, -y);
    try { fn(); } finally { c = prev; OL = pOL; INK = pINK; }
    let src = a;
    const bctx = mkCanvas(1, 1).getContext('2d');
    if (bctx && 'filter' in bctx) { const b = mkCanvas(a.width, a.height), bx = b.getContext('2d'); bx.filter = 'blur(' + Math.max(0.5, blur * k).toFixed(1) + 'px)'; bx.drawImage(a, 0, 0); src = b; }
    c.save(); c.imageSmoothingEnabled = true; c.drawImage(src, x, y, w, h); c.restore();
  }
  // phản chiếu cảnh phía trên mép y0 xuống vùng dưới (sàn bóng, đường ướt, vũng nước), gợn theo hàng
  function reflect(x, w, y0, depth, dstH, alpha, wave, path, phase) {
    const cv = c.canvas; if (!cv || depth < 2 || dstH < 2) return;
    const sh = Math.min(depth, y0), div = 3, tmp = mkCanvas(w / div, sh / div);
    tmp.getContext('2d').drawImage(cv, x, y0 - sh, w, sh, 0, 0, tmp.width, tmp.height);
    c.save(); if (path) { path(); c.clip(); }
    c.globalAlpha = alpha; c.imageSmoothingEnabled = true;
    const rows = wave ? Math.max(8, Math.ceil(dstH / Math.max(2, wave.row))) : 1, rh = dstH / rows;
    for (let j = 0; j < rows; j++) {
      const d0 = j * rh, sq = sh / dstH;
      const sy = (sh - (d0 + rh) * sq) / div, shh = rh * sq / div;
      const off = wave ? Math.sin(j * wave.f + (phase || 0)) * wave.amp * (0.4 + 0.6 * j / rows) : 0;
      c.drawImage(tmp, 0, Math.max(0, sy), tmp.width, Math.max(0.5, shh), x + off, y0 + d0, w, rh + 0.6);
    }
    c.restore();
  }

  /* ================================================================== 1. QUÁN NET ĐÊM */
  function screenArt(k, x, y, w, h, s) {
    c.save(); rr(x, y, w, h, 2 * s); c.clip();
    if (k === 0) { // MOBA
      c.fillStyle = lin(x, y, x + w, y + h, ['#1f5a3a', '#2f7a46', '#1b4a35']); c.fillRect(x, y, w, h);
      c.beginPath(); c.moveTo(x - 5, y + h * 0.95); c.bezierCurveTo(x + w * 0.35, y + h * 0.55, x + w * 0.6, y + h * 0.6, x + w + 5, y + h * 0.1);
      c.strokeStyle = '#3aa0d8'; c.lineWidth = h * 0.12; c.stroke(); c.strokeStyle = '#7fd4ff'; c.lineWidth = h * 0.03; c.stroke();
      c.beginPath(); c.moveTo(x, y + h * 0.15); c.lineTo(x + w, y + h * 0.85); c.strokeStyle = 'rgba(214,190,120,0.55)'; c.lineWidth = h * 0.06; c.stroke();
      for (let i = 0; i < 9; i++) ell(x + w * rnd(i, 3), y + h * rnd(i, 4) * 0.8, w * 0.035, w * 0.035, i % 2 ? '#ff5a4a' : '#5ab0ff', '#0a0a0a', s * 0.5);
      for (let i = 0; i < 14; i++) ell(x + w * rnd(i, 7), y + h * rnd(i, 8), w * 0.05, w * 0.035, '#1a4a2a');
      c.fillStyle = 'rgba(8,10,18,0.85)'; c.fillRect(x, y + h * 0.82, w, h * 0.18);
      for (let i = 0; i < 4; i++) box(x + w * (0.32 + i * 0.09), y + h * 0.85, w * 0.07, h * 0.12, s, ['#e0b040', '#4fc0ff', '#ff6a8a', '#8aff6a'][i], '#000', s * 0.4);
      c.fillStyle = '#0a1a12'; c.fillRect(x + w * 0.78, y + h * 0.6, w * 0.2, h * 0.36); c.strokeStyle = '#c9a65a'; c.lineWidth = s * 0.5; c.strokeRect(x + w * 0.78, y + h * 0.6, w * 0.2, h * 0.36);
    } else if (k === 1) { // bắn súng
      c.fillStyle = lin(x, y, x, y + h, ['#ffb35a', '#e0603a', '#3a2440']); c.fillRect(x, y, w, h);
      c.fillStyle = '#2a1a2e';
      for (let i = 0; i < 7; i++) { const bw = w * (0.1 + rnd(i, 1) * 0.12), bh = h * (0.25 + rnd(i, 2) * 0.35); c.fillRect(x + w * i / 6 - bw / 2, y + h * 0.7 - bh, bw, bh); }
      c.fillStyle = '#4a3a3a'; c.fillRect(x, y + h * 0.7, w, h * 0.3);
      c.fillStyle = '#262020'; poly([x + w * 0.62, y + h, x + w * 0.72, y + h * 0.66, x + w * 0.86, y + h * 0.7, x + w * 0.9, y + h]); c.fill();
      c.strokeStyle = '#7dff9a'; c.lineWidth = s * 0.6;
      const cx = x + w * 0.5, cy = y + h * 0.48, r = h * 0.07; c.beginPath(); c.moveTo(cx - r * 2, cy); c.lineTo(cx - r * 0.6, cy); c.moveTo(cx + r * 0.6, cy); c.lineTo(cx + r * 2, cy); c.moveTo(cx, cy - r * 2); c.lineTo(cx, cy - r * 0.6); c.moveTo(cx, cy + r * 0.6); c.lineTo(cx, cy + r * 2); c.stroke();
      c.fillStyle = '#ff4a4a'; c.fillRect(x + w * 0.05, y + h * 0.88, w * 0.25, h * 0.05); c.fillStyle = '#fff'; c.fillRect(x + w * 0.05, y + h * 0.88, w * 0.18, h * 0.05);
    } else if (k === 2) { // nhảy
      c.fillStyle = lin(x, y, x, y + h, ['#2a0f5a', '#7a2aa8', '#ff5ab4']); c.fillRect(x, y, w, h);
      add(() => { for (let i = 0; i < 3; i++) { const sx = x + w * (0.2 + i * 0.3); c.fillStyle = lin(sx, y, sx, y + h, ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']); poly([sx - w * 0.03, y, sx + w * 0.03, y, sx + w * 0.14, y + h, sx - w * 0.14, y + h]); c.fill(); } });
      ell(x + w * 0.5, y + h * 0.75, w * 0.35, h * 0.06, 'rgba(255,255,255,0.25)');
      ell(x + w * 0.5, y + h * 0.42, w * 0.04, w * 0.04, '#ffd2b0'); c.fillStyle = '#1a1030'; c.fillRect(x + w * 0.47, y + h * 0.48, w * 0.06, h * 0.2);
      const cols = ['#ff4f7a', '#ffd84a', '#4fe0ff', '#7aff6a'];
      for (let i = 0; i < 6; i++) { const ax = x + w * (0.18 + i * 0.13), ay = y + h * 0.16; c.save(); c.translate(ax, ay); c.rotate([0, 1.57, 3.14, -1.57, 0, 3.14][i]); poly([-w * 0.04, 0, w * 0.02, -w * 0.035, w * 0.02, w * 0.035]); fs(cols[i % 4], '#fff', s * 0.4); c.restore(); }
    } else { // màn hình nền + cửa sổ chat
      c.fillStyle = lin(x, y, x + w, y + h, ['#2a8cff', '#1a4ab0', '#0a1f5a']); c.fillRect(x, y, w, h);
      add(() => glow(x + w * 0.7, y + h * 0.35, w * 0.5, '#7ad8ff', 0.4));
      for (let i = 0; i < 4; i++) { box(x + w * 0.04, y + h * (0.06 + i * 0.19), w * 0.07, w * 0.07, s, ['#ffd84a', '#ff6a5a', '#5aff9a', '#ffffff'][i]); }
      box(x + w * 0.3, y + h * 0.12, w * 0.6, h * 0.66, s * 1.5, '#f4f6fb', '#0a1a3a', s * 0.5);
      c.fillStyle = '#1e7bff'; c.fillRect(x + w * 0.3, y + h * 0.12, w * 0.6, h * 0.1);
      for (let i = 0; i < 4; i++) box(x + w * (i % 2 ? 0.5 : 0.34), y + h * (0.28 + i * 0.11), w * 0.36, h * 0.07, h * 0.03, i % 2 ? '#bfe0ff' : '#e2e6ee');
      c.fillStyle = 'rgba(10,20,40,0.85)'; c.fillRect(x, y + h * 0.9, w, h * 0.1);
    }
    c.restore();
  }
  const QN_GLOW = ['#3cff9a', '#ff8a4a', '#c86aff', '#4aa8ff'];
  function qnMonitor(L, mx, fy, w, k) {
    const s = L.s, h = w * 0.62, st = h * 0.24, top = fy - st - h, left = mx - w / 2;
    // chân
    poly([mx - w * 0.05, top + h - 2, mx + w * 0.05, top + h - 2, mx + w * 0.07, fy - 3 * s, mx - w * 0.07, fy - 3 * s]); fs(lin(mx - w * 0.07, 0, mx + w * 0.07, 0, ['#2a2e3a', '#151820']), INK, OL);
    box(mx - w * 0.24, fy - 4.5 * s, w * 0.48, 6 * s, 3 * s, lin(0, fy - 4.5 * s, 0, fy + 1.5 * s, ['#3a3f4c', '#14161c']), INK, OL);
    // vỏ
    box(left, top, w, h, 4 * s, lin(left, top, left, top + h, ['#20242e', '#0b0d12']), INK, OL * 1.2);
    const pad = 3.6 * s, sx = left + pad, sy = top + pad, sw = w - 2 * pad, sh = h - 2 * pad - 2.6 * s;
    screenArt(k % 4, sx, sy, sw, sh, s);
    clip(() => rr(sx, sy, sw, sh, 2 * s), () => {
      poly([sx + sw * 0.5, sy, sx + sw * 0.68, sy, sx + sw * 0.3, sy + sh, sx + sw * 0.12, sy + sh]); c.fillStyle = 'rgba(255,255,255,0.09)'; c.fill();
      c.fillStyle = lin(0, sy, 0, sy + sh, ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.25)']); c.fillRect(sx, sy, sw, sh);
    });
    line(left + 4 * s, top + 1.1 * s, left + w - 4 * s, top + 1.1 * s, 'rgba(255,255,255,0.18)', s * 0.9);
    grain(left, top, w, pad, 0.5, s); grain(left, top + h - pad - 2.6 * s, w, pad + 2.6 * s, 0.5, s);
    scratches(left, top + h - 3 * s, w, 2.5 * s, 6, 0.5 * s, 401);
    ell(left + w - 6 * s, top + h - 1.6 * s, s * 0.9, s * 0.9, '#4aff8a');
    return { top, h, sx, sy, sw, sh };
  }
  function gamingChair(cx, y, w, H, main, acc, s, rim) {
    const u = w, h = Math.min(H - y + 20 * s, u * 3), yb = y + h;
    // tay vịn hai bên (trụ + đệm tay), chân đế lấp ló
    for (const d of [-1, 1]) {
      const ax = cx + d * u * 0.6;
      box(ax - u * 0.035, y + u * 0.9, u * 0.07, yb - y, u * 0.02, lin(ax - u * 0.04, 0, ax + u * 0.04, 0, ['#3a3c46', '#101116']), INK, OL * 0.8);
      box(ax - u * 0.085, y + u * 0.74, u * 0.17, u * 0.26, u * 0.07, lin(ax - u * 0.09, 0, ax + u * 0.09, 0, d < 0 ? ['#4a4c58', '#1a1b22'] : ['#2a2b34', '#0c0c10']), INK, OL);
      line(ax - u * 0.05, y + u * 0.77, ax - u * 0.05, y + u * 0.96, 'rgba(255,255,255,0.18)', 1.2 * s);
      add(() => line(ax - u * 0.07, y + u * 0.76, ax + u * 0.05, y + u * 0.75, hexA(rim, 0.5), 1.4 * s));
    }
    // mặt ngồi rộng hơn lưng (lộ hai bên)
    box(cx - u * 0.58, y + u * 1.08, u * 1.16, u * 0.36, u * 0.12, lin(0, y + u * 1.08, 0, y + u * 1.44, ['#2c2d36', '#0a0a0e']), INK, OL);
    // lưng ghế: tai vai, eo, đáy
    const back = () => {
      c.beginPath(); c.moveTo(cx - u * 0.43, yb); c.lineTo(cx - u * 0.4, y + u * 0.8);
      c.quadraticCurveTo(cx - u * 0.53, y + u * 0.52, cx - u * 0.5, y + u * 0.3); c.quadraticCurveTo(cx - u * 0.47, y + u * 0.03, cx - u * 0.28, y);
      c.lineTo(cx + u * 0.28, y); c.quadraticCurveTo(cx + u * 0.47, y + u * 0.03, cx + u * 0.5, y + u * 0.3);
      c.quadraticCurveTo(cx + u * 0.53, y + u * 0.52, cx + u * 0.4, y + u * 0.8); c.lineTo(cx + u * 0.43, yb); c.closePath();
    };
    back(); c.fillStyle = main; c.fill();
    c.save(); back(); c.clip();
    // đệm hông (màu nhấn) — khối phồng có bóng
    for (const d of [-1, 1]) {
      poly([cx + d * u * 0.6, y + u * 0.18, cx + d * u * 0.33, y + u * 0.24, cx + d * u * 0.27, y + u * 0.82, cx + d * u * 0.3, yb, cx + d * u * 0.6, yb]);
      c.fillStyle = acc; c.fill(); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = OL * 0.8; c.stroke();
      c.setLineDash([2.2 * s, 2 * s]); c.beginPath(); c.moveTo(cx + d * u * 0.36, y + u * 0.27); c.lineTo(cx + d * u * 0.305, y + u * 0.82); c.lineTo(cx + d * u * 0.33, yb);
      c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 0.9 * s; c.stroke(); c.setLineDash([]);
    }
    // ô trần trám giữa lưng
    c.save(); c.beginPath(); c.rect(cx - u * 0.3, y + u * 0.42, u * 0.6, h); c.clip();
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.1 * s; c.beginPath();
    const st = u * 0.12;
    for (let k = -6; k <= 10; k++) { c.moveTo(cx - u * 0.4, y + u * 0.42 + k * st); c.lineTo(cx + u * 0.4, y + u * 0.42 + k * st + u * 0.8); c.moveTo(cx + u * 0.4, y + u * 0.42 + k * st); c.lineTo(cx - u * 0.4, y + u * 0.42 + k * st + u * 0.8); }
    c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.07)'; c.translate(0, 1.2 * s); c.stroke(); c.restore();
    c.restore();
    // khối sáng trái → tối phải (đèn chính trên trái) + bóng dưới: tô thẳng theo path (không clip)
    back(); c.fillStyle = lin(cx - u / 2, 0, cx + u / 2, 0, ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.42)']); c.fill();
    back(); c.fillStyle = lin(0, y + u * 0.6, 0, Math.min(yb, y + u * 2), ['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']); c.fill();
    ell(cx - u * 0.22, y + u * 0.3, u * 0.12, u * 0.2, 'rgba(255,255,255,0.08)');
    // viền sáng màn hình hắt lên mép trên
    add(() => { c.beginPath(); c.moveTo(cx - u * 0.5, y + u * 0.32); c.quadraticCurveTo(cx - u * 0.47, y + u * 0.03, cx - u * 0.28, y); c.lineTo(cx + u * 0.28, y); c.quadraticCurveTo(cx + u * 0.47, y + u * 0.03, cx + u * 0.5, y + u * 0.32); c.strokeStyle = hexA(rim, 0.55); c.lineWidth = 3 * s; c.stroke(); });
    back(); c.strokeStyle = INK; c.lineWidth = OL * 1.3; c.lineJoin = 'round'; c.stroke();
    // đường may vai + logo thêu giữa lưng (nhìn từ sau: lưng trơn, không khoét lỗ)
    c.setLineDash([2 * s, 1.8 * s]); c.beginPath(); c.moveTo(cx - u * 0.46, y + u * 0.3); c.quadraticCurveTo(cx, y + u * 0.36, cx + u * 0.46, y + u * 0.3);
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 0.9 * s; c.stroke(); c.setLineDash([]);
    const ly = y + u * 0.62, lr = u * 0.16;
    c.beginPath(); c.moveTo(cx, ly - lr); c.lineTo(cx + lr * 0.9, ly - lr * 0.55); c.lineTo(cx + lr * 0.75, ly + lr * 0.5); c.lineTo(cx, ly + lr); c.lineTo(cx - lr * 0.75, ly + lr * 0.5); c.lineTo(cx - lr * 0.9, ly - lr * 0.55); c.closePath();
    fs(lin(0, ly - lr, 0, ly + lr, ['#3a3a44', '#101014']), acc, 1.6 * s);
    c.beginPath(); c.moveTo(cx, ly + lr * 0.55); c.quadraticCurveTo(cx - lr * 0.55, ly, cx, ly - lr * 0.6); c.quadraticCurveTo(cx + lr * 0.55, ly, cx, ly + lr * 0.55); fs(acc);
    line(cx, ly + lr * 0.5, cx, ly - lr * 0.45, 'rgba(0,0,0,0.5)', 0.9 * s);
    // dây gối + gối đầu
    box(cx - u * 0.44, y + u * 0.13, u * 0.88, u * 0.035, u * 0.01, '#050507');
    box(cx - u * 0.25, y + u * 0.05, u * 0.5, u * 0.2, u * 0.1, lin(0, y + u * 0.05, 0, y + u * 0.25, ['#3a3a44', '#16161c']), INK, OL);
    ell(cx - u * 0.1, y + u * 0.1, u * 0.1, u * 0.035, 'rgba(255,255,255,0.18)');
    c.setLineDash([1.6 * s, 1.6 * s]); rr(cx - u * 0.22, y + u * 0.075, u * 0.44, u * 0.15, u * 0.075); c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 0.8 * s; c.stroke(); c.setLineDash([]);
    txt('CỎ', cx, y + u * 0.155, u * 0.11, acc === '#1c1c22' ? '#ff4a3a' : acc, { w: 800, stroke: 'rgba(0,0,0,0.6)', lw: u * 0.02 });
  }
  function plasticChairBack(cx, y, w, H, col, dk, s) {
    const h = H - y + 10 * s;
    c.beginPath(); c.moveTo(cx - w * 0.42, y + h); c.lineTo(cx - w * 0.5, y + w * 0.12); c.quadraticCurveTo(cx, y - w * 0.08, cx + w * 0.5, y + w * 0.12); c.lineTo(cx + w * 0.42, y + h); c.closePath();
    fs(lin(cx - w / 2, 0, cx + w / 2, 0, [col, dk]), INK, OL * 1.3);
    // khe lưng ghế nhựa
    for (let i = 0; i < 4; i++) { const yy = y + w * (0.22 + i * 0.12); box(cx - w * 0.3, yy, w * 0.6, w * 0.05, w * 0.025, 'rgba(0,0,0,0.45)'); }
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(cx - w * 0.4, y + w * 0.12); c.quadraticCurveTo(cx - w * 0.1, y - w * 0.01, cx + w * 0.15, y + w * 0.01); c.stroke();
  }
  function priceBoard(x, y, w, h, s) {
    box(x + 3 * s, y + 4 * s, w, h, 5 * s, 'rgba(0,0,0,0.4)');
    box(x, y, w, h, 5 * s, lin(x, y, x, y + h, ['#fffaf0', '#efe4cc']), INK, OL * 1.2);
    box(x, y, w, h * 0.2, 5 * s, lin(x, y, x, y + h * 0.2, ['#ff5a4a', '#c8231a']), INK, OL);
    txt('BẢNG GIÁ', x + w / 2, y + h * 0.105, h * 0.13, '#fff7d0', { maxW: w * 0.86, stroke: '#7a1010', lw: h * 0.02 });
    const rows = [['Xoài cát', '25K'], ['Cam sành', '18K'], ['Dưa hấu', '15K'], ['Sinh tố bơ', '22K'], ['Trà đá', '3K']];
    const lh = (h * 0.76) / rows.length;
    rows.forEach((r, i) => {
      const yy = y + h * 0.24 + lh * (i + 0.5);
      txt(r[0], x + w * 0.08, yy, lh * 0.5, '#2a2030', { align: 'left', w: 700, maxW: w * 0.6 });
      txt(r[1], x + w * 0.92, yy, lh * 0.58, '#d2281a', { align: 'right', w: 800 });
      if (i < rows.length - 1) { c.setLineDash([1.5 * s, 2 * s]); line(x + w * 0.08, yy + lh * 0.5, x + w * 0.92, yy + lh * 0.5, 'rgba(60,40,40,0.3)', 0.7 * s); c.setLineDash([]); }
    });
    grain(x, y, w, h, 0.4, s); stains(x, y + h * 0.3, w, h * 0.7, 3, '#a07a30', 0.12, 397);
    // băng dính góc
    [[x - 2 * s, y - 2 * s, -0.6], [x + w - 10 * s, y - 2 * s, 0.6]].forEach(([tx, ty, r]) => { c.save(); c.translate(tx + 6 * s, ty + 3 * s); c.rotate(r); box(-7 * s, -2.5 * s, 14 * s, 5 * s, s, 'rgba(255,240,180,0.75)'); c.restore(); });
  }
  function poster(x, y, w, h, kind, s) {
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(kind ? 0.03 : -0.025); c.translate(-w / 2, -h / 2);
    box(2 * s, 3 * s, w, h, 2 * s, 'rgba(0,0,0,0.45)');
    rr(0, 0, w, h, 2 * s);
    if (kind === 0) {
      fs(lin(0, 0, 0, h, ['#2a0c3a', '#8a1a3a', '#ff6a2a']), INK, OL);
      clip(() => rr(0, 0, w, h, 2 * s), () => {
        add(() => glow(w * 0.5, h * 0.55, w * 0.7, '#ffb04a', 0.5));
        // anh hùng cầm kiếm (bóng đen + viền sáng)
        c.fillStyle = '#12061a';
        c.beginPath(); c.moveTo(w * 0.28, h); c.lineTo(w * 0.36, h * 0.55); c.lineTo(w * 0.3, h * 0.42); c.lineTo(w * 0.42, h * 0.34); c.arc(w * 0.5, h * 0.3, w * 0.09, Math.PI * 0.9, Math.PI * 0.1); c.lineTo(w * 0.7, h * 0.42); c.lineTo(w * 0.64, h * 0.56); c.lineTo(w * 0.74, h); c.closePath(); c.fill();
        c.save(); c.translate(w * 0.66, h * 0.44); c.rotate(-0.7); c.fillStyle = lin(0, 0, 0, -h * 0.4, ['#9adfff', '#ffffff']); c.fillRect(-w * 0.025, -h * 0.42, w * 0.05, h * 0.42); c.fillStyle = '#e0b040'; c.fillRect(-w * 0.08, -2 * s, w * 0.16, 4 * s); c.restore();
        add(() => glow(w * 0.82, h * 0.18, w * 0.25, '#9adfff', 0.5));
      });
      txt('ĐẤU TRƯỜNG', w / 2, h * 0.1, h * 0.085, '#ffe08a', { maxW: w * 0.88, stroke: '#2a0a10', lw: h * 0.02 });
      txt('HUYỀN THOẠI', w / 2, h * 0.88, h * 0.1, '#ffffff', { maxW: w * 0.9, stroke: '#5a0a1a', lw: h * 0.025 });
    } else {
      fs(lin(0, 0, w, h, ['#0a3a6a', '#0a1a3a']), INK, OL);
      clip(() => rr(0, 0, w, h, 2 * s), () => {
        add(() => { for (let i = 0; i < 9; i++) { c.save(); c.translate(w / 2, h * 0.5); c.rotate(i / 9 * TAU); c.fillStyle = 'rgba(80,200,255,0.12)'; poly([0, 0, -w * 0.08, -h, w * 0.08, -h]); c.fill(); c.restore(); } glow(w / 2, h * 0.48, w * 0.5, '#4ad0ff', 0.5); });
        // cúp
        c.fillStyle = lin(w * 0.3, 0, w * 0.7, 0, ['#ffe07a', '#c88a1a']);
        c.beginPath(); c.moveTo(w * 0.32, h * 0.32); c.lineTo(w * 0.68, h * 0.32); c.quadraticCurveTo(w * 0.68, h * 0.55, w * 0.5, h * 0.58); c.quadraticCurveTo(w * 0.32, h * 0.55, w * 0.32, h * 0.32); c.fill(); c.strokeStyle = INK; c.lineWidth = OL * 0.8; c.stroke();
        c.fillRect(w * 0.46, h * 0.58, w * 0.08, h * 0.08); box(w * 0.36, h * 0.65, w * 0.28, h * 0.06, s, '#8a5a10', INK, OL * 0.8);
        c.strokeStyle = '#e0a020'; c.lineWidth = 2 * s; c.beginPath(); c.arc(w * 0.3, h * 0.4, w * 0.07, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(w * 0.7, h * 0.4, w * 0.07, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
      });
      txt('GIẢI CỎ', w / 2, h * 0.12, h * 0.11, '#ffffff', { maxW: w * 0.88, stroke: '#04203a', lw: h * 0.025 });
      txt('MỞ RỘNG', w / 2, h * 0.8, h * 0.085, '#ffd84a', { maxW: w * 0.88, stroke: '#04203a', lw: h * 0.02 });
      txt('CN • 20:00', w / 2, h * 0.91, h * 0.06, '#9adfff', { maxW: w * 0.8, w: 700 });
    }
    grain(0, 0, w, h, 0.45, s);
    line(w * 0.02, h * 0.48, w * 0.98, h * 0.52, 'rgba(255,255,255,0.12)', 0.8 * s); line(w * 0.02, h * 0.49 + s, w * 0.98, h * 0.53 + s, 'rgba(0,0,0,0.25)', 0.8 * s);
    // ghim
    ell(w / 2, 3 * s, 2.2 * s, 2.2 * s, '#ff4a4a', INK, OL * 0.6);
    c.restore();
  }
  function aircon(x, y, w, s) {
    const h = w * 0.3;
    box(x + 2 * s, y + 3 * s, w, h, 5 * s, 'rgba(0,0,0,0.35)');
    box(x, y, w, h, 5 * s, lin(0, y, 0, y + h, ['#f2f4f8', '#c4cad4']), INK, OL);
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x + w * 0.05, y + h * 0.66, w * 0.9, h * 0.06);
    for (let i = 0; i < 6; i++) line(x + w * 0.08, y + h * (0.78 + i * 0.035), x + w * 0.92, y + h * (0.78 + i * 0.035), 'rgba(40,50,70,0.25)', 0.6 * s);
    ell(x + w * 0.85, y + h * 0.4, 1.2 * s, 1.2 * s, '#4aff9a');
    txt('24°C', x + w * 0.72, y + h * 0.4, h * 0.22, '#3aa0ff', { w: 700 });
    line(x + w * 0.04, y + h * 0.12, x + w * 0.96, y + h * 0.12, 'rgba(255,255,255,0.9)', 1 * s);
  }
  function neonSign(cx, cy, w, h, s, title, sub, col, sub2) {
    // xích treo
    const bx = cx - w / 2, by = cy - h / 2;
    box(bx + 4 * s, by + 6 * s, w, h, 8 * s, 'rgba(0,0,0,0.45)');
    box(bx - 3 * s, by - 3 * s, w + 6 * s, h + 6 * s, 10 * s, lin(0, by, 0, by + h, ['#8a93a6', '#3a4050', '#6a7286']), INK, OL * 1.3);
    box(bx, by, w, h, 7 * s, lin(0, by, 0, by + h, ['#0c0f1c', '#151a2e']), INK, OL);
    for (const [ox, oy] of [[0.035, 0.12], [0.965, 0.12], [0.035, 0.88], [0.965, 0.88]]) ell(bx + w * ox, by + h * oy, 1.6 * s, 1.6 * s, '#c8cfdc', INK, OL * 0.5);
    add(() => glow(cx, cy, w * 0.6, col, 0.35, h / w * 2.2));
    const px = txt(title, cx, cy - h * (sub ? 0.08 : 0), h * 0.5, '#f2fff8', { maxW: w * 0.86, glow: col, blur: h * 0.25, stroke: col, lw: h * 0.05, twice: true });
    if (sub) txt(sub, cx, cy + h * 0.32, h * 0.17, '#ffe6f6', { maxW: w * 0.8, glow: sub2, blur: h * 0.12, w: 700 });
    return px;
  }
  // đồ vặt quán net
  function cupNoodle(x, by, h, s) { // mì ly bóc nắp, nĩa cắm
    const w = h * 0.9;
    shadow(x, by, w * 0.6, w * 0.14, 0.5);
    poly([x - w / 2, by - h, x + w / 2, by - h, x + w * 0.38, by, x - w * 0.38, by]); fs(lin(x - w / 2, 0, x + w / 2, 0, ['#fff8ec', '#e8dcc8', '#b8ac98']), INK, OL * 0.7);
    c.fillStyle = '#e0302a'; poly([x - w * 0.47, by - h * 0.72, x + w * 0.47, by - h * 0.72, x + w * 0.44, by - h * 0.42, x - w * 0.44, by - h * 0.42]); c.fill();
    txt('MÌ', x, by - h * 0.57, h * 0.24, '#ffe24a', { w: 800 });
    ell(x, by - h, w / 2, w * 0.12, '#f0d8a0', INK, OL * 0.6); ell(x, by - h, w * 0.4, w * 0.08, '#d8a050');
    c.save(); c.translate(x + w * 0.2, by - h); c.rotate(-0.35); poly([-w * 0.42, -h * 0.5, w * 0.02, -h * 0.55, w * 0.06, 0, -w * 0.3, 0]); fs('#f4ecd8', INK, OL * 0.5); c.restore(); // nắp bóc
    line(x - w * 0.1, by - h * 0.95, x - w * 0.3, by - h * 1.55, '#f4f4f4', 1.8 * s);
    add(() => { for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(x - w * 0.05 + k * w * 0.2, by - h * 1.05); c.bezierCurveTo(x - w * 0.25 + k * w * 0.2, by - h * 1.3, x + w * 0.1 + k * w * 0.2, by - h * 1.45, x - w * 0.05 + k * w * 0.2, by - h * 1.75); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2 * s; c.stroke(); } });
  }
  function canDrink(x, by, h, s, kind) { // lon: 0 Sting đỏ, 1 bò húc vàng-xanh, 2 trà xanh
    const w = h * 0.52, cols = [['#ff5a4a', '#a8160e', '#ffd84a', 'S'], ['#3a5ad8', '#16226a', '#ffd84a', '★'], ['#5ad06a', '#1a6a2a', '#ffffff', 'O']][kind];
    shadow(x, by, w * 0.8, w * 0.22, 0.5);
    box(x - w / 2, by - h, w, h, w * 0.18, lin(x - w / 2, 0, x + w / 2, 0, [cols[1], cols[0], cols[0], cols[1]]), INK, OL * 0.7);
    line(x - w * 0.18, by - h * 0.85, x - w * 0.18, by - h * 0.15, 'rgba(255,255,255,0.55)', 1.2 * s);
    txt(cols[3], x + w * 0.06, by - h * 0.5, h * 0.36, cols[2], { w: 800 });
    ell(x, by - h + 1 * s, w * 0.42, w * 0.13, lin(x - w / 2, 0, x + w / 2, 0, ['#f0f2f6', '#8a909c']), INK, OL * 0.4);
  }
  function plush(x, by, h, s, kind) { // thú bông ngồi trên màn hình: 0 gấu, 1 mèo trắng
    const col = kind ? '#f4f0ea' : '#b8783a', dk = kind ? '#b8b0c4' : '#7a4a20';
    shadow(x, by, h * 0.45, h * 0.08, 0.5);
    ell(x, by - h * 0.3, h * 0.34, h * 0.3, lin(x - h * 0.3, 0, x + h * 0.3, 0, [col, dk]), INK, OL * 0.7);
    for (const d of [-1, 1]) ell(x + d * h * 0.18, by - h * 0.06, h * 0.12, h * 0.08, col, INK, OL * 0.5);
    if (kind) for (const d of [-1, 1]) { poly([x + d * h * 0.28, by - h * 0.78, x + d * h * 0.08, by - h * 0.86, x + d * h * 0.26, by - h * 1.04]); fs(col, INK, OL * 0.6); }
    else for (const d of [-1, 1]) { ell(x + d * h * 0.22, by - h * 0.9, h * 0.1, h * 0.1, col, INK, OL * 0.6); ell(x + d * h * 0.22, by - h * 0.9, h * 0.05, h * 0.05, dk); }
    ell(x, by - h * 0.7, h * 0.3, h * 0.26, lin(x - h * 0.3, 0, x + h * 0.3, 0, [col, dk]), INK, OL * 0.7);
    ell(x - h * 0.1, by - h * 0.72, h * 0.035, h * 0.045, '#1a1018'); ell(x + h * 0.1, by - h * 0.72, h * 0.035, h * 0.045, '#1a1018');
    ell(x, by - h * 0.63, h * 0.07, h * 0.05, kind ? '#ff9ab0' : '#e8c89a');
    if (kind) { c.fillStyle = '#ff5a8a'; poly([x - h * 0.12, by - h * 0.47, x, by - h * 0.43, x - h * 0.12, by - h * 0.39]); c.fill(); poly([x + h * 0.12, by - h * 0.47, x, by - h * 0.43, x + h * 0.12, by - h * 0.39]); c.fill(); }
    ell(x - h * 0.12, by - h * 0.82, h * 0.08, h * 0.04, 'rgba(255,255,255,0.35)');
  }
  function sticky(x, y, w, s, col, t, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    box(1 * s, 1.5 * s, w, w, 0.5 * s, 'rgba(0,0,0,0.35)');
    box(0, 0, w, w, 0.5 * s, col);
    c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(0, 0, w, w * 0.18);
    if (t) txt(t, w / 2, w * 0.58, w * 0.3, '#2a2030', { w: 700, maxW: w * 0.9 });
    c.restore();
  }
  function paperNote(x, y, w, h, s, lines, rot, head) {
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot || 0); c.translate(-w / 2, -h / 2);
    box(2 * s, 3 * s, w, h, s, 'rgba(0,0,0,0.4)');
    box(0, 0, w, h, s, lin(0, 0, 0, h, ['#fbf6ea', '#e6dcc4']), INK, OL * 0.6);
    if (head) { c.fillStyle = head; c.fillRect(0, 0, w, h * 0.26); }
    lines.forEach((t, i) => txt(t, w / 2, h * (head ? 0.14 : 0.28) + i * h * (head ? 0.36 : 0.32) + (head && i ? h * 0.08 : 0), h * (i ? 0.2 : 0.21), i || !head ? '#2a2030' : '#ffffff', { w: i ? 700 : 800, maxW: w * 0.88 }));
    grain(0, 0, w, h, 0.4, s);
    box(w * 0.36, -2 * s, w * 0.28, 5 * s, s, 'rgba(255,240,180,0.7)');
    c.restore();
  }
  // bó dây điện treo (dùng cho tiền cảnh)
  function cableBundle(x0, y0, x1, y1, sag, n, s, seed) {
    const cols = ['#0a0a0e', '#1a1a22', '#2a1414', '#14182a'];
    for (let i = 0; i < n; i++) { const o = (rnd(i, seed) - 0.5) * 14 * s; wire(x0 + o, y0, x1 + o * 0.5, y1 + o, sag * (0.8 + rnd(i, seed + 1) * 0.5), cols[i % 4], (2 + rnd(i, seed + 2) * 2.5) * s); }
  }
  function tubeLight(x, y, w, s, on) {
    box(x - w / 2, y, w, 6 * s, 2 * s, lin(0, y, 0, y + 6 * s, ['#c8ccd4', '#6a707c']), INK, OL * 0.8);
    box(x - w * 0.47, y + 5 * s, w * 0.94, 4.5 * s, 2.2 * s, on ? '#f4fbff' : '#8a9098', INK, OL * 0.5);
    if (on) add(() => { glow(x, y + 7 * s, w * 0.75, '#bfe0ff', 0.55, 0.22); glow(x, y + 40 * s, w * 1.3, '#9ac8ff', 0.12, 0.6); });
  }
  function quanNetBg(L) {
    const { W, H, P, s } = L; INK = '#06070d'; OL = Math.max(0.6, 1.5 * s);
    const fy = P ? H * 0.80 : H * 0.76;
    L.fy = fy;
    const ch = P ? H * 0.03 : H * 0.055, wy = fy - 150 * s;
    // tường sơn xanh than: loang, ố ẩm chảy từ trần, nứt
    c.fillStyle = lin(0, 0, 0, fy, ['#0b0f1e', '#131a31', '#1a233f']); c.fillRect(0, 0, W, H);
    grain(0, 0, W, wy, 0.4, s);
    c.fillStyle = 'rgba(120,150,255,0.03)'; for (let x = 0, i = 0; x < W; x += 22 * s, i++) if (i % 2) c.fillRect(x, ch, 11 * s, wy - ch);
    drips(0, ch, W, 150 * s, P ? 10 : 18, 9 * s, '#020308', 0.35, 301);
    stains(0, ch, W, wy * 0.6, P ? 6 : 10, '#5a4a20', 0.08, 311);
    crack(W * 0.04, ch + 40 * s, 70 * s, 1.3, 'rgba(0,0,0,0.5)', 1 * s, 321); crack(W * 0.93, wy - 30 * s, 60 * s, -1.9, 'rgba(0,0,0,0.5)', 1 * s, 331);
    // ốp gỗ chân tường + nẹp
    wood(0, wy, W, fy - wy, 30 * s, ['#2a1e2c', '#241a27', '#2f2231', '#211826'], true, 341, s, 'rgba(0,0,0,0.3)');
    ao(0, wy, W, 30 * s, 'down', 0.45);
    box(-5, wy - 5 * s, W + 10, 8 * s, 0, lin(0, wy - 5 * s, 0, wy + 3 * s, ['#6a5470', '#2a1f2e']), INK, OL * 0.7);
    line(0, wy - 4 * s, W, wy - 4 * s, 'rgba(255,220,255,0.25)', 1 * s);
    // ổ cắm nối dài + phích cắm trên ốp
    for (let k = 0; k < (P ? 2 : 4); k++) {
      const px = W * (P ? 0.2 + k * 0.55 : 0.12 + k * 0.255), py = wy + 18 * s;
      box(px, py, 46 * s, 11 * s, 3 * s, lin(0, py, 0, py + 11 * s, ['#f4f4f0', '#b8bcc4']), INK, OL * 0.6);
      for (let q = 0; q < 3; q++) { box(px + (5 + q * 13) * s, py + 2.5 * s, 8 * s, 6 * s, 1.5 * s, q === 1 ? '#1a1a1a' : '#2a2a2a'); line(px + (9 + q * 13) * s, py + 8 * s, px + (9 + q * 13 + (q - 1) * 6) * s, fy - 4 * s, '#0a0a0e', 2 * s); }
      ell(px + 42 * s, py + 5.5 * s, 1.4 * s, 1.4 * s, '#ff3a2a');
    }
    // trần tấm nhựa: ô + 1 tấm ố nước
    c.fillStyle = lin(0, 0, 0, ch, ['#05060b', '#11152a']); c.fillRect(0, 0, W, ch);
    const tw = 60 * s;
    c.strokeStyle = 'rgba(120,130,170,0.18)'; c.lineWidth = 1 * s; c.beginPath(); for (let x = (W / 2) % tw; x < W; x += tw) { c.moveTo(x, 0); c.lineTo(x, ch); } c.stroke();
    stains(0, 0, W, ch, 3, '#7a5a20', 0.18, 351);
    ao(0, ch, W, 26 * s, 'down', 0.55);
    line(0, ch, W, ch, '#262c44', 2 * s);
    // đèn tuýp: nguồn sáng chính trên trái
    const tl = P ? [W * 0.2] : [W * 0.22, W * 0.79];
    tl.forEach((x, k) => tubeLight(x, ch + 2 * s, Math.min(W * 0.2, 120 * s), s, k === 0));
    L.tube = { x: tl[0], y: ch + 2 * s, w: Math.min(W * 0.2, 120 * s) };
    add(() => { const k = tl[0]; c.fillStyle = lin(0, ch, 0, fy, ['rgba(160,200,255,0.12)', 'rgba(160,200,255,0)']); poly([k - 60 * s, ch + 8 * s, k + 60 * s, ch + 8 * s, k + 260 * s, fy, k - 260 * s, fy]); c.fill(); });
    // máng cáp kim loại xước + dây điện chằng chịt
    const tr = ch + 4 * s;
    box(-5, tr, W + 10, 7 * s, s, lin(0, tr, 0, tr + 7 * s, ['#9aa0ac', '#4a4e5a', '#2a2e38']), INK, OL * 0.7);
    scratches(0, tr + s, W, 5 * s, 40, 0.6 * s, 361, 'rgba(255,255,255,0.35)', 'rgba(0,0,0,0.3)');
    for (let x = 30 * s; x < W; x += 90 * s) ell(x, tr + 3.5 * s, 1.4 * s, 1.4 * s, '#d8dce4', INK, 0.5 * s);
    const wc = ['#d23a3a', '#1a1a1a', '#3a7ae0', '#e0c040', '#222', '#f0f0f0', '#1a1a1a'];
    for (let i = 0; i < (P ? 9 : 14); i++) {
      const x0 = W * rnd(i, 11) - 20 * s, x1 = x0 + W * (0.12 + rnd(i, 12) * 0.35);
      wire(x0, tr + 9 * s, x1, tr + 9 * s, (6 + rnd(i, 13) * 26) * s, wc[i % wc.length], (1.2 + rnd(i, 14) * 1.2) * s);
    }
    // bó dây rủ xuống giữa các máy (có dây rút)
    const n = P ? 3 : 6, gap = W / n;
    L.mon = [];
    for (let i = 0; i <= n; i++) {
      const x = gap * i;
      for (let q = 0; q < 3; q++) { c.strokeStyle = ['#08090e', '#1c1f2a', '#2a1418'][q]; c.lineWidth = (3.2 - q * 0.8) * s; c.beginPath(); c.moveTo(x + (2 + q * 3) * s, tr + 10 * s); c.bezierCurveTo(x - (6 - q * 2) * s, H * 0.3, x + (8 + q) * s, wy - 30 * s, x + q * 2 * s, fy - 10 * s); c.stroke(); }
      for (let q = 0; q < 3; q++) { const yy = lerp(tr + 30 * s, wy, (q + 1) / 4); box(x - 3 * s, yy, 9 * s, 2 * s, s, '#5a6070'); }
    }
    // biển LED (khổ dọc hạ xuống chừa chỗ quạt trần)
    const sgW = P ? Math.min(W * 0.84, 330 * s) : Math.min(W * 0.27, 300 * s), sgH = sgW * 0.3;
    const sgX = P ? W * 0.5 : W * 0.165, sgY = P ? H * (root.CaroRoomsNoSign ? 0.275 : 0.145) : H * 0.19;
    if (!root.CaroRoomsNoSign) for (const d of [-1, 1]) { line(sgX + d * sgW * 0.32, tr + 8 * s, sgX + d * sgW * 0.32, sgY - sgH / 2, '#5a6070', 1.6 * s); }
    L.sign = { x: sgX, y: sgY, w: sgW, h: sgH };
    // bảng giá + poster + máy lạnh + giấy dán
    if (P) {
      const pw = W * 0.31, ph = pw * 0.82;
      priceBoard(W * 0.05, sgY + sgH * 0.66, pw, ph, s);
      poster(W * 0.62, sgY + sgH * 0.68, W * 0.14, W * 0.195, 0, s);
      poster(W * 0.81, sgY + sgH * 0.62, W * 0.14, W * 0.195, 1, s);
      paperNote(W * 0.4, sgY + sgH * 0.78, W * 0.17, W * 0.11, s, ['PASS WIFI', 'traicaysg24'], 0.04, '#2a7ae0');
    } else {
      const pw = Math.min(W * 0.16, 180 * s);
      priceBoard(W * 0.065, sgY + sgH * 0.68, pw, Math.max(pw * 0.6, Math.min(pw * 0.82, wy - sgY - sgH * 0.68 - 12 * s)), s);
      aircon(W * 0.79, ch + 26 * s, Math.min(W * 0.17, 150 * s), s);
      poster(W * 0.765, H * 0.3, W * 0.085, W * 0.12, 0, s);
      poster(W * 0.875, H * 0.28, W * 0.085, W * 0.12, 1, s);
      paperNote(W * 0.2, wy - W * 0.05, W * 0.06, W * 0.042, s, ['PASS WIFI', 'traicaysg24'], -0.05, '#2a7ae0');
    }
    if (!root.CaroRoomsNoSign) neonSign(sgX, sgY, sgW, sgH, s, 'TIỆM TRÁI CÂY', 'SÀI GÒN • CARO • 24/7', '#2bff8f', '#ff4ab0');
    // quạt trần (cánh quay ở lớp động): cần treo + chụp trần
    L.fan = P ? { x: W * 0.5, y: ch + 24 * s, r: W * 0.2 } : { x: W * (root.CaroRoomsNoSign ? 0.2 : 0.6), y: ch + 32 * s, r: Math.min(W * 0.11, 110 * s) };
    box(L.fan.x - 9 * s, ch - 2 * s, 18 * s, 6 * s, 3 * s, '#8a8478', INK, OL * 0.6);
    box(L.fan.x - 2 * s, ch, 4 * s, L.fan.y - ch, s, lin(L.fan.x - 2 * s, 0, L.fan.x + 2 * s, 0, ['#d8d2c4', '#5a564e']), INK, OL * 0.5);
    // quầng sáng màn hình trên tường
    const mw = Math.min(gap * 0.78, 120 * s);
    add(() => { for (let i = 0; i < n; i++) glow(gap * (i + 0.5), fy - mw * 0.55, mw * 1.3, QN_GLOW[(i + 1) % 4], 0.3, 0.8); });
    // mặt bàn gỗ công nghiệp + nẹp
    const dt = fy + 2 * s, dh = 16 * s, df = 26 * s;
    c.fillStyle = lin(0, fy - 4 * s, 0, dt + dh, ['#3e3242', '#2a2230']); c.fillRect(0, fy - 4 * s, W, dh + 6 * s);
    grain(0, fy - 4 * s, W, dh + 6 * s, 0.5, s);
    line(0, fy - 4 * s, W, fy - 4 * s, '#6a5a72', 1.2 * s);
    wood(0, dt + dh, W, df, 9 * s, ['#4a3450', '#553c5c', '#3e2c44'], false, 371, s, 'rgba(20,0,20,0.3)');
    c.fillStyle = lin(0, dt + dh, 0, dt + dh + df, ['rgba(255,200,255,0.1)', 'rgba(0,0,0,0.35)']); c.fillRect(0, dt + dh, W, df);
    line(0, dt + dh, W, dt + dh, '#9a7aa2', 1.4 * s); line(0, dt + dh + df, W, dt + dh + df, INK, OL);
    // gầm bàn + sàn gạch tối bóng
    const fl = dt + dh + df;
    c.fillStyle = '#07070c'; c.fillRect(0, fl, W, H - fl);
    floorGrid(W, fl + 40 * s, H + 4 * s, W / 2, fl - 200 * s, 16, 5, '#13151f', '#0e0f18', 'rgba(70,90,140,0.2)', 0.8 * s);
    grain(0, fl + 40 * s, W, H - fl, 0.4, s);
    add(() => { for (let i = 0; i < n; i++) glow(gap * (i + 0.5), fl + 70 * s, mw * 0.9, QN_GLOW[(i + 1) % 4], 0.14, 0.25); });
    ao(0, fl, W, 60 * s, 'down', 0.9, '#030305');
    // case máy dưới gầm: lưới mặt trước + kính hông (đèn RGB vẽ ở lớp động)
    L.cases = [];
    for (let i = 0; i < n; i++) {
      const x = gap * (i + 0.5) + gap * 0.32, cw = 30 * s, chh = 62 * s;
      shadow(x, fl + 6 * s + chh, cw * 0.9, 4 * s, 0.7);
      box(x - cw / 2, fl + 6 * s, cw, chh, 3 * s, lin(x - cw / 2, 0, x + cw / 2, 0, ['#22242f', '#0a0b10']), INK, OL);
      clip(() => rr(x - cw * 0.36, fl + 12 * s, cw * 0.72, chh * 0.78, 2 * s), () => {
        c.fillStyle = 'rgba(120,160,255,0.08)'; c.fillRect(x - cw, fl, cw * 2, chh * 2);
        c.fillStyle = 'rgba(0,0,0,0.45)'; for (let a = 0; a < 6; a++) for (let b = 0; b < 12; b++) c.fillRect(x - cw * 0.32 + a * cw * 0.12 + (b % 2) * cw * 0.06, fl + 13 * s + b * chh * 0.065, cw * 0.05, cw * 0.05);
        sheen(x - cw * 0.36, fl + 12 * s, cw * 0.72, chh * 0.78, 0.07);
      });
      rr(x - cw * 0.36, fl + 12 * s, cw * 0.72, chh * 0.78, 2 * s); c.strokeStyle = '#2a3050'; c.lineWidth = 0.8 * s; c.stroke();
      L.cases.push({ x, y: fl + 6 * s, w: cw, h: chh });
    }
    // dãy máy + phím + đồ trên bàn
    for (let i = 0; i < n; i++) {
      const mx = gap * (i + 0.5);
      shadow(mx, fy - 1 * s, mw * 0.45, 5 * s, 0.55);
      const m = qnMonitor(L, mx, fy, mw, i + (P ? 0 : 1));
      L.mon.push({ x: mx, ...m, k: i + (P ? 0 : 1) });
      // nhãn số máy + giấy nhớ
      box(mx - 13 * s, m.top + m.h - 2.4 * s, 26 * s, 7 * s, 1.5 * s, '#ffd84a', INK, OL * 0.4);
      txt('MÁY 0' + (i + 1), mx, m.top + m.h + 1.2 * s, 5.2 * s, '#2a1a10', { w: 800 });
      if (i % 2 === 0) sticky(mx + mw * 0.36, m.top + m.h * 0.55, 13 * s, '#ffe46a', i ? 'nạp 50k' : 'đừng tắt', 0.12);
      // thú bông / webcam trên màn
      if (i % 3 === 0) plush(mx - mw * 0.28, m.top + 1 * s, 24 * s, s, (i / 3) % 2);
      else if (i % 3 === 1) { box(mx - 8 * s, m.top - 6 * s, 16 * s, 7 * s, 3 * s, '#1a1b22', INK, OL * 0.5); ell(mx, m.top - 2.5 * s, 2.2 * s, 2.2 * s, '#3a5aa0'); ell(mx - 0.6 * s, m.top - 3 * s, 0.7 * s, 0.7 * s, '#cfe0ff'); }
      else plush(mx + mw * 0.3, m.top + 1 * s, 20 * s, s, 1);
      add(() => glow(mx, dt + dh * 0.4, mw * 0.7, QN_GLOW[(i + 1) % 4], 0.22, 0.25));
      // bàn phím + chuột + lót chuột
      const ky = dt + dh * 0.25, kw = mw * 0.62;
      poly([mx + kw * 0.5, ky + 1 * s, mx + kw * 0.95, ky + 1 * s, mx + kw * 1.0, ky + 8 * s, mx + kw * 0.48, ky + 8 * s]); fs('#1a1426', INK, OL * 0.5);
      poly([mx - kw / 2, ky + 7 * s, mx - kw / 2 + 4 * s, ky, mx + kw / 2 - 4 * s, ky, mx + kw / 2, ky + 7 * s]); fs('#14151c', INK, OL * 0.8);
      add(() => { line(mx - kw / 2 + 2 * s, ky + 6.5 * s, mx + kw / 2 - 2 * s, ky + 6.5 * s, QN_GLOW[(i + 2) % 4], 1 * s); });
      for (let r = 0; r < 3; r++) line(mx - kw / 2 + (5 + r) * s, ky + (1.8 + r * 1.7) * s, mx + kw / 2 - (5 + r) * s, ky + (1.8 + r * 1.7) * s, 'rgba(160,170,200,0.25)', 0.9 * s);
      ell(mx + kw * 0.72, ky + 4 * s, 3.2 * s, 4.4 * s, '#1a1b22', INK, OL * 0.7); ell(mx + kw * 0.71, ky + 2.6 * s, 1 * s, 1.4 * s, 'rgba(255,255,255,0.25)');
      // đồ ăn uống bên máy
      const ox = mx - mw * 0.5 + 8 * s, oy = fy - 2 * s, kind = i % 3;
      if (kind === 0) { cupNoodle(ox, oy, 18 * s, s); canDrink(mx + mw * 0.5 - 6 * s, oy, 19 * s, s, 0); }
      else if (kind === 1) { canDrink(ox, oy, 19 * s, s, 1); canDrink(ox + 11 * s, oy + 0.5 * s, 18 * s, s, 2); }
      else {
        const lx = mx + mw * 0.5 - 4 * s, ly = oy;
        shadow(lx, ly, 7 * s, 2 * s, 0.5);
        poly([lx - 6 * s, ly - 20 * s, lx + 6 * s, ly - 20 * s, lx + 4.6 * s, ly, lx - 4.6 * s, ly]); fs('rgba(220,240,255,0.25)', '#cfe6ff', OL * 0.6);
        poly([lx - 5.6 * s, ly - 14 * s, lx + 5.6 * s, ly - 14 * s, lx + 4.6 * s, ly - 0.5 * s, lx - 4.6 * s, ly - 0.5 * s]); c.fillStyle = 'rgba(200,110,40,0.85)'; c.fill();
        box(lx - 3 * s, ly - 17 * s, 4 * s, 4 * s, s, 'rgba(230,250,255,0.7)'); box(lx, ly - 13 * s, 4 * s, 4 * s, s, 'rgba(230,250,255,0.55)');
        line(lx + 2 * s, ly - 24 * s, lx - 1 * s, ly - 6 * s, '#ff5a8a', 1.4 * s);
        cupNoodle(ox, oy, 17 * s, s);
      }
      // tai nghe treo
      if (i % 3 === 1) {
        const hx = mx - mw / 2 + 2 * s, hy = m.top + 2 * s;
        c.beginPath(); c.arc(hx, hy + 10 * s, 10 * s, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = '#222'; c.lineWidth = 3 * s; c.stroke();
        box(hx - 13 * s, hy + 8 * s, 7 * s, 12 * s, 3 * s, '#e0302a', INK, OL * 0.7); box(hx + 6 * s, hy + 8 * s, 7 * s, 12 * s, 3 * s, '#e0302a', INK, OL * 0.7);
      }
    }
    // ghế trước (gần người xem)
    const cy0 = fl - (P ? 6 : 18) * s, cw = Math.min(gap * 0.66, 110 * s);
    for (let i = 0; i < n; i++) {
      const x = gap * (i + 0.5) - gap * 0.06;
      if ((i + (P ? 1 : 0)) % 3 === 2) plasticChairBack(x, cy0 + 22 * s, cw * 0.9, H, '#2e7ae0', '#123a7a', s);
      else gamingChair(x, cy0, cw, H, i % 2 ? '#b81e16' : '#26262e', i % 2 ? '#1c1c22' : '#d82820', s, QN_GLOW[(i + 1) % 4]);
    }
    calm(L, P ? 0.4 : 0.34);
    // tiền cảnh mờ: bó dây rủ ở hai mép trên
    fgBlur(0, 0, W * 0.2, H * (P ? 0.2 : 0.45), 9 * s, () => cableBundle(-30 * s, -10 * s, W * 0.12, H * (P ? 0.06 : 0.14), 60 * s, 5, s, 381));
    fgBlur(W * 0.8, 0, W * 0.2, H * (P ? 0.2 : 0.45), 9 * s, () => cableBundle(W * 0.88, -10 * s, W + 40 * s, H * (P ? 0.05 : 0.1), 50 * s, 4, s, 391));
  }
  function quanNetFx(L, t) {
    const { s } = L;
    // biển: LED chạy quanh khung + nhấp nháy nhẹ
    const sg = L.sign, n = 34, per = 2 * (sg.w + sg.h);
    if (!root.CaroRoomsNoSign) add(() => {
      const fl = 0.18 + 0.06 * Math.sin(t * 7) + (Math.sin(t * 23) > 0.97 ? -0.1 : 0);
      glow(sg.x, sg.y, sg.w * 0.55, '#2bff8f', fl, sg.h / sg.w * 2.4);
      for (let i = 0; i < n; i++) {
        let d = (i / n) * per, x, y;
        const bx = sg.x - sg.w / 2 - 1.5 * s, by = sg.y - sg.h / 2 - 1.5 * s, bw = sg.w + 3 * s, bh = sg.h + 3 * s;
        d = d * (2 * (bw + bh)) / per;
        if (d < bw) { x = bx + d; y = by; } else if (d < bw + bh) { x = bx + bw; y = by + d - bw; } else if (d < 2 * bw + bh) { x = bx + bw - (d - bw - bh); y = by + bh; } else { x = bx; y = by + bh - (d - 2 * bw - bh); }
        const on = (Math.floor(t * 10) + i) % 6 < 2;
        c.fillStyle = on ? '#ffe680' : 'rgba(255,200,120,0.18)';
        c.beginPath(); c.arc(x, y, (on ? 1.5 : 1) * s, 0, TAU); c.fill();
        if (on) glow(x, y, 5 * s, '#ffcc40', 0.5);
      }
    });
    // màn hình: dải quét + nhân vật nhảy
    L.mon.forEach((m, i) => {
      const yy = m.sy + mod(t * 0.35 + i * 0.27, 1) * m.sh;
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(m.sx, yy, m.sw, m.sh * 0.06);
      if (m.k % 4 === 2) { const b = Math.abs(Math.sin(t * 5 + i)) * m.sh * 0.06; c.fillStyle = '#ffd2b0'; c.beginPath(); c.arc(m.sx + m.sw * 0.5, m.sy + m.sh * 0.42 - b, m.sw * 0.04, 0, TAU); c.fill(); }
      if (m.k % 4 === 0) { const px = m.sx + m.sw * (0.2 + 0.6 * mod(t * 0.08 + i * 0.3, 1)); c.fillStyle = '#ffe24a'; c.beginPath(); c.arc(px, m.sy + m.sh * (0.62 - 0.3 * mod(t * 0.08 + i * 0.3, 1)), m.sw * 0.025, 0, TAU); c.fill(); }
    });
    // quạt RGB trên case
    add(() => L.cases.forEach((cs, i) => {
      for (let k = 0; k < 2; k++) {
        const hue = (t * 60 + i * 90 + k * 40) % 360, cy = cs.y + cs.h * (0.3 + k * 0.36), r = cs.w * 0.26;
        c.strokeStyle = 'hsla(' + hue + ',100%,60%,0.9)'; c.lineWidth = 1.6 * s; c.beginPath(); c.arc(cs.x, cy, r, 0, TAU); c.stroke();
        glow(cs.x, cy, r * 2.2, '#8a6aff', 0.12);
      }
    }));
    // quạt trần
    ceilingFan(L.fan.x, L.fan.y, L.fan.r, t * 4.6, s, '#e8e0cc', '#8a8270');
  }
  function ceilingFan(x, y, R, a, s, col, dk) {
    const tilt = 0.26;
    // quầng mờ của cánh đang quay + đèn chụp
    c.fillStyle = 'rgba(210,200,180,0.07)'; c.beginPath(); c.ellipse(x, y, R * 1.02, R * 1.02 * tilt, 0, 0, TAU); c.fill();
    const blade = (an, g) => {
      const d = [Math.cos(an), Math.sin(an)], n = [-d[1], d[0]];
      const P = (u, v) => [x + d[0] * u + n[0] * v, y + (d[1] * u + n[1] * v) * tilt];
      const p1 = P(R * 0.18, -R * 0.07), p2 = P(R * 0.92, -R * 0.15), p3 = P(R * 1.0, 0), p4 = P(R * 0.92, R * 0.14), p5 = P(R * 0.18, R * 0.06);
      c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.quadraticCurveTo(p3[0] + d[0] * R * 0.06, p3[1] + d[1] * R * 0.06 * tilt, p4[0], p4[1]); c.lineTo(p5[0], p5[1]); c.closePath();
      if (g) { c.fillStyle = hexA(dk, 0.16 / g); c.fill(); return; }
      const lit = Math.sin(an) > 0;
      c.fillStyle = lin(p1[0], p1[1], p3[0], p3[1], lit ? [col, '#fff6e0'] : [dk, col]); c.fill();
      c.strokeStyle = INK; c.lineWidth = OL * 0.8; c.lineJoin = 'round'; c.stroke();
      const q1 = P(R * 0.3, -R * 0.02), q2 = P(R * 0.88, -R * 0.04); line(q1[0], q1[1], q2[0], q2[1], 'rgba(120,80,40,0.35)', 0.8 * s);
      const b0 = P(R * 0.08, 0), b1 = P(R * 0.3, 0); line(b0[0], b0[1], b1[0], b1[1], '#3a3630', 2.6 * s);
    };
    for (let k = 0; k < 3; k++) for (let g = 2; g >= 1; g--) blade(a + k * TAU / 3 - g * 0.17, g);
    // cánh phía sau trước, rồi mô-tơ, rồi cánh phía trước
    const ord = [0, 1, 2].map((k) => a + k * TAU / 3).sort((p, q) => Math.sin(p) - Math.sin(q));
    ord.forEach((an) => { if (Math.sin(an) <= 0) blade(an, 0); });
    const mr = R * 0.2;
    ell(x, y + mr * 0.15, mr, mr * 0.5, lin(x - mr, 0, x + mr, 0, ['#f4eedc', '#c8c0aa', '#6a6458']), INK, OL);
    box(x - mr * 0.75, y - mr * 0.55, mr * 1.5, mr * 0.55, mr * 0.2, lin(x - mr, 0, x + mr, 0, ['#e8e2d0', '#8a8478']), INK, OL * 0.8);
    line(x - mr * 0.7, y - mr * 0.22, x + mr * 0.7, y - mr * 0.22, '#c8a050', 1.6 * s);
    line(x - mr * 0.5, y - mr * 0.45, x - mr * 0.1, y - mr * 0.45, 'rgba(255,255,255,0.7)', 1 * s);
    ord.forEach((an) => { if (Math.sin(an) > 0) blade(an, 0); });
    // chụp đèn kính mờ dưới mô-tơ
    ell(x, y + mr * 0.6, mr * 0.45, mr * 0.32, lin(0, y + mr * 0.3, 0, y + mr * 0.9, ['#fff8e0', '#e8c890']), INK, OL * 0.7);
    add(() => glow(x, y + mr * 0.7, mr * 1.6, '#ffe2a0', 0.35));
  }

  /* ================================================================== 2. VỈA HÈ TRÀ ĐÁ */
  const SHOP = [['TẠP HÓA CÔ BA', '#1a6ad0', '#fff3a0'], ['CƠM TẤM', '#d0281a', '#ffffff'], ['PHỞ BÒ 24H', '#f0b020', '#7a1010'], ['SỬA XE', '#1a8a4a', '#ffffff'], ['TRÀ SỮA', '#e05a9a', '#ffffff'], ['BÁNH MÌ', '#f07a1a', '#ffffff']];
  const HOUSE_COL = [['#d9b25e', '#a8803a'], ['#7fae9c', '#4f7e6c'], ['#c98a92', '#9a5a64'], ['#7c92b8', '#4f6288'], ['#e2d4b2', '#b0a07c'], ['#b9a0c8', '#7f6a92']];
  function house(L, x, w, top, gy, i) {
    const s = L.s, [base, dk] = HOUSE_COL[i % HOUSE_COL.length];
    // thân nhà: vữa sơn loang, ố mưa, chân tường bẩn
    rr(x, top, w, gy - top + 2, 0);
    fs(lin(x, top, x + w, gy, [base, dk]), INK, OL);
    c.fillStyle = 'rgba(10,8,30,0.38)'; c.fillRect(x, top, w, gy - top);
    c.fillStyle = lin(x, 0, x + w, 0, ['rgba(255,190,120,0.10)', 'rgba(0,0,0,0)', 'rgba(0,0,20,0.25)']); c.fillRect(x, top, w, gy - top);
    stains(x, top, w, gy - top, 4, '#1a1008', 0.14, 501 + i);
    grain(x, top, w, gy - top, 0.5, s);
    // mái + lan can mái + đồ trên mái
    box(x - 3 * s, top - 6 * s, w + 6 * s, 9 * s, 2 * s, lin(0, top - 6 * s, 0, top + 3 * s, ['#e8e0d0', '#9a9488']), INK, OL);
    drips(x, top + 3 * s, w, 40 * s, 5, 4 * s, '#000000', 0.22, 511 + i);
    if (i % 3 === 0) { for (let k = 0; k < 4; k++) { const bx = x + w * 0.1 + k * w * 0.08; ell(bx, top - 10 * s, 4 * s, 5 * s, '#2f6a3a', INK, OL * 0.6); } }
    if (i % 3 === 1) { // bồn nước inox
      const tx = x + w * 0.62; box(tx, top - 30 * s, 22 * s, 24 * s, 4 * s, lin(tx, 0, tx + 22 * s, 0, ['#f4f8fc', '#9aa4b4', '#5a6474']), INK, OL);
      scratches(tx + 2 * s, top - 28 * s, 18 * s, 20 * s, 5, 0.5 * s, 521 + i);
    }
    if (i % 3 === 2) { line(x + w * 0.3, top - 6 * s, x + w * 0.3, top - 40 * s, '#2a2a30', 1.4 * s); for (let k = 0; k < 4; k++) line(x + w * 0.3 - (12 - k * 2) * s, top - (38 - k * 6) * s, x + w * 0.3 + (12 - k * 2) * s, top - (38 - k * 6) * s, '#2a2a30', 1.2 * s); }
    // tầng trên
    const gh = 80 * s, fh = 66 * s;
    for (let fyb = gy - gh - 26 * s, k = 0; fyb - fh > top + 4 * s; fyb -= fh, k++) {
      const wy = fyb - fh + 12 * s, wh = fh - 26 * s, ww = w * 0.56, wx = x + (w - ww) / 2;
      const lit = rnd(i, k * 7 + 1) > 0.35;
      // ô cửa lõm: khung tối + bóng trong mép trên/trái
      box(wx - 3 * s, wy - 3 * s, ww + 6 * s, wh + 6 * s, 2 * s, '#2a2230', INK, OL * 0.8);
      if (lit) {
        box(wx, wy, ww, wh, s, lin(0, wy, 0, wy + wh, ['#ffe6a8', '#f0a050']));
        // rèm hai bên có nếp + bóng người
        const cc = ['#c84a4a', '#4a7ac8', '#e8c060', '#7ab86a'][(i + k) % 4];
        for (const d of [0, 1]) {
          const cx0 = d ? wx + ww * 0.72 : wx, cw = ww * 0.28;
          c.fillStyle = lin(cx0, 0, cx0 + cw, 0, [hexA(cc, 0.9), cc, hexA(cc, 0.75), cc]); c.fillRect(cx0, wy, cw, wh);
          for (let q = 1; q < 4; q++) line(cx0 + cw * q / 4, wy, cx0 + cw * q / 4 + (d ? -1 : 1) * s, wy + wh, 'rgba(0,0,0,0.22)', 1.1 * s);
        }
        if (rnd(i, k * 7 + 2) > 0.5) { ell(wx + ww * 0.45, wy + wh * 0.5, ww * 0.07, wh * 0.13, 'rgba(70,30,20,0.55)'); c.fillStyle = 'rgba(70,30,20,0.5)'; rr(wx + ww * 0.36, wy + wh * 0.62, ww * 0.18, wh * 0.4, ww * 0.06); c.fill(); }
        add(() => glow(wx + ww / 2, wy + wh / 2, ww * 0.9, '#ffb050', 0.18));
      } else {
        box(wx, wy, ww, wh, s, lin(0, wy, 0, wy + wh, ['#2a3a64', '#141c34']));
        c.fillStyle = 'rgba(160,140,200,0.18)'; c.fillRect(wx, wy + wh * 0.55, ww, wh * 0.45);
      }
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(wx, wy, ww, 3 * s); c.fillRect(wx, wy, 3 * s, wh);
      sheen(wx, wy, ww, wh, 0.1);
      line(wx + ww / 2, wy, wx + ww / 2, wy + wh, '#2a2230', 1.6 * s);
      // khung sắt bảo vệ + vòm hoa sắt
      c.strokeStyle = '#1c1820'; c.lineWidth = 1.2 * s; c.beginPath();
      for (let b = 1; b < 7; b++) { c.moveTo(wx + ww * b / 7, wy + wh * 0.18); c.lineTo(wx + ww * b / 7, wy + wh); }
      for (let b = 0; b < 3; b++) { c.moveTo(wx + ww * (0.08 + b * 0.32) + ww * 0.14, wy + wh * 0.18); c.arc(wx + ww * (0.08 + b * 0.32) + ww * 0.08, wy + wh * 0.18, ww * 0.06, 0, Math.PI, true); }
      c.moveTo(wx, wy + wh * 0.18); c.lineTo(wx + ww, wy + wh * 0.18); c.stroke();
      // bậu cửa + vệt ố chảy dưới bậu
      box(wx - 5 * s, wy + wh + 2 * s, ww + 10 * s, 4 * s, s, lin(0, wy + wh, 0, wy + wh + 6 * s, ['#f0e8d8', '#a09888']), INK, OL * 0.6);
      drips(wx - 2 * s, wy + wh + 6 * s, ww + 4 * s, 26 * s, 2, 4 * s, '#000000', 0.22, 531 + i * 9 + k);
      // cửa chớp xanh
      const lw2 = ww * 0.24;
      for (const sx of [wx - lw2 - 3 * s, wx + ww + 3 * s]) {
        box(sx, wy, lw2, wh, s, lin(sx, 0, sx + lw2, 0, ['#4f8a6a', '#2f6a4a']), INK, OL * 0.7);
        for (let r = 1; r < 7; r++) { line(sx + 1.5 * s, wy + wh * r / 7, sx + lw2 - 1.5 * s, wy + wh * r / 7, 'rgba(0,0,0,0.4)', 0.9 * s); line(sx + 1.5 * s, wy + wh * r / 7 + s, sx + lw2 - 1.5 * s, wy + wh * r / 7 + s, 'rgba(255,255,255,0.12)', 0.6 * s); }
      }
      // ban công
      const by = fyb - 12 * s;
      box(x + w * 0.08, by + 9 * s, w * 0.84, 4 * s, s, '#d8d0c0', INK, OL * 0.7);
      shadow(x + w / 2, by + 16 * s, w * 0.42, 5 * s, 0.35);
      c.strokeStyle = '#1a1820'; c.lineWidth = 1.2 * s; c.beginPath();
      c.moveTo(x + w * 0.1, by - 6 * s); c.lineTo(x + w * 0.9, by - 6 * s);
      for (let b = 0; b <= 12; b++) { const bx = x + w * (0.1 + 0.8 * b / 12); c.moveTo(bx, by - 6 * s); c.lineTo(bx, by + 9 * s); }
      c.stroke();
      if (rnd(i, k * 7 + 3) > 0.45) { // chậu cây
        const px = x + w * (0.18 + rnd(i, k) * 0.6);
        box(px - 5 * s, by - 2 * s, 10 * s, 10 * s, 2 * s, '#b0582a', INK, OL * 0.6);
        for (let l = 0; l < 5; l++) ell(px + (l - 2) * 3 * s, by - 6 * s - (l % 2) * 3 * s, 4 * s, 3.5 * s, l % 2 ? '#3f8a4a' : '#2f6a3a');
        if (rnd(i, k * 7 + 4) > 0.5) for (let l = 0; l < 4; l++) ell(px + (l - 1.5) * 4 * s, by - 9 * s, 1.6 * s, 1.6 * s, '#ff5aa0');
      } else if (rnd(i, k * 7 + 6) > 0.4) { // khăn phơi vắt lan can
        const px = x + w * (0.2 + rnd(i, k + 5) * 0.5);
        box(px, by - 7 * s, 14 * s, 15 * s, s, ['#ff8ac0', '#5ab0f0', '#ffe46a'][(i + k) % 3], INK, OL * 0.5);
      }
      if (rnd(i, k * 7 + 5) > 0.55) { // cục nóng máy lạnh
        const ax = x + w * 0.74, ay = wy + wh * 0.4;
        box(ax, ay, 22 * s, 16 * s, 2 * s, lin(0, ay, 0, ay + 16 * s, ['#f0f2f4', '#a8acb4']), INK, OL * 0.7);
        ell(ax + 13 * s, ay + 8 * s, 5.5 * s, 5.5 * s, '#5a606a', INK, OL * 0.5);
        c.strokeStyle = 'rgba(220,224,230,0.8)'; c.lineWidth = 0.6 * s; c.beginPath(); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; c.moveTo(ax + 13 * s, ay + 8 * s); c.lineTo(ax + 13 * s + Math.cos(a) * 5 * s, ay + 8 * s + Math.sin(a) * 5 * s); } c.stroke();
        drips(ax + 4 * s, ay + 16 * s, 14 * s, 34 * s, 2, 3 * s, '#000000', 0.25, 541 + i);
      }
    }
    // biển hiệu hộp đèn: vít + bóng nhựa
    const [nm, bg, fg] = SHOP[i % SHOP.length];
    const sy = gy - gh - 22 * s;
    shadow(x + w / 2, sy + 24 * s, w * 0.46, 4 * s, 0.5);
    box(x + w * 0.04, sy, w * 0.92, 22 * s, 3 * s, lin(0, sy, 0, sy + 22 * s, [bg, hexA(bg, 1)]), INK, OL);
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x + w * 0.04 + 2 * s, sy + 2 * s, w * 0.92 - 4 * s, 3 * s);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + w * 0.04 + 2 * s, sy + 17 * s, w * 0.92 - 4 * s, 3 * s);
    for (const ox of [0.07, 0.93]) ell(x + w * ox, sy + 11 * s, 1.3 * s, 1.3 * s, '#e0e4ea', INK, 0.5 * s);
    txt(nm, x + w / 2, sy + 11.5 * s, 14 * s, fg, { maxW: w * 0.8, stroke: 'rgba(0,0,0,0.45)', lw: 2 * s });
    // tầng trệt: hàng hoá trong cửa + cửa cuốn kéo lửng
    const ix = x + w * 0.06, iw = w * 0.88, iy = gy - gh, ih = gh;
    box(ix, iy, iw, ih, 0, lin(0, iy, 0, gy, ['#ffe0a0', '#e8943e', '#7a4020']), INK, OL);
    for (let r = 0; r < 3; r++) {
      const ry = iy + ih * (0.45 + r * 0.18);
      c.fillStyle = 'rgba(90,50,20,0.75)'; c.fillRect(ix + iw * 0.06, ry, iw * 0.88, 2 * s);
      for (let k = 0; k < 9; k++) { const hh = (4 + rnd(i * 9 + k, r) * 6) * s; c.fillStyle = ['#d23a3a', '#3a7ae0', '#f0c030', '#3aa05a', '#ffffff'][(k + r + i) % 5]; c.globalAlpha = 0.75; c.fillRect(ix + iw * (0.08 + k * 0.095), ry - hh, iw * 0.06, hh); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(ix + iw * (0.08 + k * 0.095), ry - hh, iw * 0.015, hh); c.globalAlpha = 1; }
    }
    ao(ix, gy - ih * 0.2, iw, ih * 0.2, 'up', 0.4);
    const shut = ih * (0.32 + rnd(i, 99) * 0.12);
    c.fillStyle = lin(0, iy, 0, iy + shut, ['#a8aeb8', '#6a707a']); c.fillRect(ix, iy, iw, shut);
    for (let k = 1; k * 3.2 * s < shut; k++) { line(ix, iy + k * 3.2 * s, ix + iw, iy + k * 3.2 * s, 'rgba(30,30,40,0.5)', 0.8 * s); line(ix, iy + k * 3.2 * s + 0.9 * s, ix + iw, iy + k * 3.2 * s + 0.9 * s, 'rgba(255,255,255,0.14)', 0.5 * s); }
    drips(ix, iy, iw, shut, 4, 2.5 * s, '#7a3a10', 0.3, 551 + i);
    box(ix - 1, iy + shut - 3 * s, iw + 2, 4 * s, s, '#4a4e58', INK, OL * 0.6);
    // bóng đèn tuýp trong nhà
    box(ix + iw * 0.3, iy + shut + 2 * s, iw * 0.4, 2.4 * s, s, '#fffbe8');
    add(() => glow(ix + iw / 2, iy + shut + 6 * s, iw * 0.7, '#ffcf80', 0.35, 0.6));
    return { x: ix + iw / 2, w: iw };
  }
  // xe tay ga nhìn ngang (đơn vị ≈ px@s=1, đầu xe theo +x)
  function moto(x, y, dir, s, body, helmet, shirt, parked) {
    c.save(); c.translate(x, y); c.scale(dir * s, s);
    const ink = INK, lw = 1.4;
    ell(0, 1, 32, 3.5, 'rgba(0,0,0,0.45)');
    // bánh: lốp + mâm 5 chấu + đùm
    for (const wx of [-20, 20]) {
      ell(wx, -9, 9.5, 9.5, '#0c0c10', ink, lw); ell(wx, -9, 6, 6, '#7a808c'); ell(wx, -9, 5, 5, '#3a3e48');
      c.strokeStyle = '#a8aeb8'; c.lineWidth = 1.3; c.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3; c.moveTo(wx, -9); c.lineTo(wx + Math.cos(a) * 5, -9 + Math.sin(a) * 5); } c.stroke();
      ell(wx, -9, 1.6, 1.6, '#e0e4ea');
    }
    // ống pô
    box(-30, -12, 20, 3.4, 1.7, '#c8ccd4', ink, 1); line(-28, -11.4, -14, -11.4, 'rgba(255,255,255,0.7)', 0.8);
    // dè sau + thân sau (cốp)
    c.beginPath(); c.moveTo(-32, -13); c.quadraticCurveTo(-31, -27, -20, -28); c.lineTo(-3, -27); c.lineTo(1, -17); c.lineTo(-3, -12.5); c.lineTo(-28, -12); c.closePath(); fs(body, ink, lw);
    c.fillStyle = 'rgba(255,255,255,0.32)'; c.beginPath(); c.moveTo(-28, -24); c.quadraticCurveTo(-24, -27, -12, -26.5); c.lineTo(-12, -25); c.quadraticCurveTo(-22, -25, -27, -22); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-28, -16, 26, 3);
    // sàn để chân
    box(-4, -14, 16, 3, 1, '#2a2a30', ink, 1);
    // yên
    box(-27, -33, 27, 6, 3, lin(0, -33, 0, -27, ['#3a3a42', '#121216']), ink, 1); line(-24, -31.6, -6, -31.6, 'rgba(255,255,255,0.25)', 0.8);
    // yếm trước + dè trước
    c.beginPath(); c.moveTo(9, -12); c.lineTo(12, -15); c.quadraticCurveTo(16, -31, 13, -41); c.lineTo(19, -42); c.quadraticCurveTo(25, -29, 27, -16); c.lineTo(23, -12); c.closePath(); fs(body, ink, lw);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.moveTo(12, -15); c.quadraticCurveTo(16, -31, 13, -41); c.lineTo(15, -41); c.quadraticCurveTo(18, -30, 15, -14); c.fill();
    c.beginPath(); c.arc(20, -9, 11.5, Math.PI * 1.08, Math.PI * 1.9); c.strokeStyle = ink; c.lineWidth = 4.2; c.stroke(); c.strokeStyle = body; c.lineWidth = 2.6; c.stroke();
    // đèn pha + xi nhan + đèn hậu
    ell(25.5, -27, 2.4, 3.2, '#fff6c0', ink, 0.8); ell(-31.5, -19, 1.6, 2.2, '#ff3a2a', ink, 0.6); ell(22, -35, 1.4, 1.2, '#ffb030');
    if (parked) { // xe đậu: chân chống + áo mưa trùm yên
      line(-6, -12, -10, 0, '#2a2a30', 1.6);
      c.beginPath(); c.moveTo(-30, -30); c.quadraticCurveTo(-14, -40, 2, -31); c.quadraticCurveTo(6, -20, 2, -12); c.lineTo(-6, -16); c.lineTo(-14, -11); c.lineTo(-22, -16); c.lineTo(-31, -13); c.closePath();
      c.fillStyle = 'rgba(60,140,230,0.72)'; c.fill(); c.strokeStyle = ink; c.lineWidth = 1; c.stroke();
      line(-26, -33, -6, -34, 'rgba(255,255,255,0.6)', 1); line(-20, -24, -18, -14, 'rgba(0,0,40,0.3)', 0.8); line(-8, -26, -9, -16, 'rgba(0,0,40,0.3)', 0.8);
      ell(12, -46, 6.5, 6.5, helmet, ink, 1); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(8, -50, 4, 1.5);
      box(-33, -21, 3.5, 6, 0.6, '#f4f4f0', ink, 0.6); c.restore(); return;
    }
    // người lái: chân, thân, tay, mũ bảo hiểm
    const limb = (pts, col, wdt) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [cl, ww] of [[ink, wdt + 2], [col, wdt]]) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let k = 2; k < pts.length; k += 2) c.lineTo(pts[k], pts[k + 1]); c.strokeStyle = cl; c.lineWidth = ww; c.stroke(); } };
    limb([-12, -36, 3, -35, 5, -16], '#24305a', 6);
    box(2, -17, 8, 3.4, 1.5, '#1a1a1a', ink, 0.8);
    c.beginPath(); c.moveTo(-17, -33); c.lineTo(-13, -56); c.quadraticCurveTo(-7, -60, -2, -56); c.lineTo(-3, -36); c.closePath(); fs(shirt, ink, 1.2);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-8, -56, 5, 20);
    limb([-5, -53, 6, -45, 13, -43], shirt, 4.2);
    ell(13.5, -43, 2, 2, '#e8b890', ink, 0.6);
    line(11, -42, 17, -45, '#1a1a1a', 2); line(17, -45, 17, -51, '#5a606a', 0.9); ell(17.5, -52, 2, 1.4, '#c8d8e8', ink, 0.6);
    ell(-6, -63, 7.5, 7.5, helmet, ink, 1.2); c.fillStyle = 'rgba(20,30,50,0.85)'; c.beginPath(); c.moveTo(-3, -66); c.quadraticCurveTo(3, -66, 2, -60); c.lineTo(-3, -60); c.closePath(); c.fill();
    ell(-9, -67, 3, 1.4, 'rgba(255,255,255,0.5)');
    ell(-6, -55.5, 3, 1.5, '#e8b890');
    // biển số
    box(-33, -21, 3.5, 6, 0.6, '#f4f4f0', ink, 0.6);
    c.restore();
  }
  function stool(cx, by, w, col, dk, s) {
    const h = w * 0.9;
    poly([cx - w * 0.42, by - h, cx + w * 0.42, by - h, cx + w * 0.5, by, cx + w * 0.3, by, cx + w * 0.22, by - h * 0.55, cx - w * 0.22, by - h * 0.55, cx - w * 0.3, by, cx - w * 0.5, by]);
    fs(lin(cx - w / 2, 0, cx + w / 2, 0, [col, dk]), INK, OL);
    ell(cx, by - h * 0.32, w * 0.12, w * 0.12, 'rgba(0,0,0,0.35)');
    ell(cx, by - h, w * 0.46, w * 0.16, lin(0, by - h - w * 0.16, 0, by - h + w * 0.16, [hexA('#ffffff', 0.9), col]), INK, OL);
    ell(cx - w * 0.1, by - h - w * 0.02, w * 0.18, w * 0.05, 'rgba(255,255,255,0.4)');
  }
  function teaGlass(x, by, h, s) {
    const w = h * 0.55;
    ell(x, by, w * 0.55, w * 0.14, 'rgba(0,0,0,0.3)');
    poly([x - w / 2, by - h, x + w / 2, by - h, x + w * 0.42, by, x - w * 0.42, by]); fs('rgba(220,240,255,0.18)', '#e8f4ff', OL * 0.7);
    c.save(); poly([x - w * 0.48, by - h * 0.82, x + w * 0.48, by - h * 0.82, x + w * 0.42, by - 1, x - w * 0.42, by - 1]); c.clip();
    c.fillStyle = lin(0, by - h, 0, by, ['#e8a050', '#a8561a', '#7a3a10']); c.fillRect(x - w, by - h, w * 2, h);
    for (let k = 0; k < 4; k++) { const ix = x + (k % 2 ? 0.12 : -0.18) * w, iy = by - h * (0.82 - k * 0.12); c.save(); c.translate(ix, iy); c.rotate(k * 0.5); box(-w * 0.17, -w * 0.15, w * 0.34, w * 0.3, w * 0.06, 'rgba(240,250,255,0.6)', 'rgba(255,255,255,0.8)', OL * 0.4); c.restore(); }
    c.restore();
    for (let k = 1; k < 5; k++) line(x - w / 2 + k * w / 5, by - h * 0.95, x - w * 0.42 + k * w * 0.84 / 5, by - 2 * s, 'rgba(255,255,255,0.18)', 0.7 * s);
    ell(x, by - h, w / 2, w * 0.12, 'rgba(255,255,255,0.15)', '#ffffff', OL * 0.6);
    line(x - w * 0.36, by - h * 0.9, x - w * 0.3, by - h * 0.2, 'rgba(255,255,255,0.7)', 1.2 * s);
  }
  function leafCluster(x, y, r, n, seed, cols, s) { // tán lá (dùng cho tiền cảnh)
    for (let i = 0; i < n; i++) {
      const a = rnd(i, seed) * TAU, d = Math.sqrt(rnd(i, seed + 1)) * r, lx = x + Math.cos(a) * d, ly = y + Math.sin(a) * d * 0.8, lr = r * (0.12 + rnd(i, seed + 2) * 0.1);
      c.save(); c.translate(lx, ly); c.rotate(a + rnd(i, seed + 3)); c.beginPath(); c.ellipse(0, 0, lr, lr * 0.45, 0, 0, TAU); c.fillStyle = cols[i % cols.length]; c.fill(); c.restore();
    }
  }
  function traDaBg(L) {
    const { W, H, P, s } = L; INK = '#0a0812'; OL = Math.max(0.6, 1.4 * s);
    const gy = P ? H * 0.68 : H * 0.6, sy = gy + (P ? H * 0.11 : H * 0.15);
    L.gy = gy; L.sy = sy;
    // trời đêm + trăng
    c.fillStyle = lin(0, 0, 0, gy, ['#070b22', '#16204a', '#4a3a6a', '#a86a5a']); c.fillRect(0, 0, W, gy);
    for (let i = 0; i < 70; i++) { const a = rnd(i, 5); c.fillStyle = 'rgba(255,255,240,' + (0.3 + a * 0.6) + ')'; c.beginPath(); c.arc(W * rnd(i, 1), gy * 0.6 * rnd(i, 2), (0.5 + a) * s, 0, TAU); c.fill(); }
    const mx = W * (P ? 0.2 : 0.42), my = P ? H * 0.06 : H * 0.12, mr = 18 * s;
    add(() => glow(mx, my, mr * 5, '#c8d8ff', 0.25));
    ell(mx, my, mr, mr, '#fff8de'); ell(mx + mr * 0.45, my - mr * 0.2, mr * 0.9, mr * 0.9, '#1a2450');
    // dãy nhà phố bên kia đường
    const hs = [];
    let x = -12 * s, i = 0;
    while (x < W) {
      const w = (P ? (W * 0.3 + rnd(i, 3) * W * 0.12) : (100 + rnd(i, 3) * 50) * s);
      const top = P ? gy - H * (0.5 + rnd(i, 4) * 0.14) : gy - (220 + rnd(i, 4) * 110) * s;
      hs.push([x, w, Math.max(top, 14 * s), i]); x += w; i++;
    }
    hs.forEach(([hx, w, top, k]) => house(L, hx, w, top, gy, k + (P ? 1 : 0)));
    hs.forEach(([hx]) => { if (hx > 0) { c.fillStyle = lin(hx - 6 * s, 0, hx + 6 * s, 0, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0)']); c.fillRect(hx - 6 * s, 0, 12 * s, gy); } });
    // cột điện bê tông + hộp công tơ + dây điện chằng chịt + giấy quảng cáo dán cột
    const poleX = P ? W * 0.07 : W * 0.06, ph = P ? H * 0.5 : 300 * s;
    box(poleX - 6 * s, gy - ph, 12 * s, ph + 4 * s, 2 * s, lin(poleX - 6 * s, 0, poleX + 6 * s, 0, ['#a8a49c', '#6a6660', '#3a3834']), INK, OL);
    grain(poleX - 6 * s, gy - ph, 12 * s, ph, 0.7, s); mottle(poleX - 6 * s, gy - ph, 12 * s, ph, 0.4, s);
    const pt = gy - (P ? H * 0.47 : 285 * s);
    box(poleX - 24 * s, pt, 48 * s, 4 * s, s, '#3a3a3a', INK, OL * 0.6);
    for (const d of [-1, 1]) { box(poleX + d * 20 * s - 2 * s, pt - 7 * s, 4 * s, 7 * s, 1.5 * s, '#e8e8e0', INK, OL * 0.4); }
    box(poleX + 6 * s, pt + 18 * s, 15 * s, 22 * s, 3 * s, lin(0, pt + 18 * s, 0, pt + 40 * s, ['#7a8088', '#3a4048']), INK, OL * 0.7);
    box(poleX + 8 * s, pt + 21 * s, 11 * s, 6 * s, s, 'rgba(200,230,255,0.4)');
    for (let k = 0; k < 4; k++) { // hộp công tơ xếp chồng
      const bx = poleX - 20 * s + (k % 2) * 13 * s, by = pt + 50 * s + Math.floor(k / 2) * 16 * s;
      box(bx, by, 12 * s, 14 * s, 1.5 * s, lin(0, by, 0, by + 14 * s, ['#e0e4ea', '#9aa0aa']), INK, OL * 0.5); box(bx + 2.5 * s, by + 3 * s, 7 * s, 4 * s, s, '#2a3440');
    }
    for (let k = 0; k < 13; k++) {
      const x1 = W * (0.1 + rnd(k, 21) * 1.0), y1 = pt + (rnd(k, 22) * 70 - 14) * s;
      wire(poleX + (rnd(k, 23) * 40 - 20) * s, pt + 2 * s, x1, y1, (10 + rnd(k, 24) * 34) * s, '#0a0a10', (0.9 + rnd(k, 25) * 1.2) * s);
    }
    for (let k = 0; k < 5; k++) { c.strokeStyle = '#0a0a10'; c.lineWidth = 1.4 * s; c.beginPath(); c.ellipse(poleX + 2 * s, pt + (38 + k * 7) * s, (8 + k * 2.4) * s, 5 * s, 0.3, 0, TAU); c.stroke(); }
    const ads = [['KHOAN CẮT', 'BÊ TÔNG'], ['CHO THUÊ', 'PHÒNG'], ['THÔNG', 'CỐNG'], ['HÚT', 'HẦM CẦU']];
    ads.forEach((a, k) => {
      const ay = gy - ph * (0.42 - k * 0.075), aw = 20 * s, ahh = 13 * s;
      c.save(); c.translate(poleX, ay); c.rotate((rnd(k, 26) - 0.5) * 0.25);
      box(-aw / 2, -ahh / 2, aw, ahh, 0.5 * s, ['#fbf6ea', '#fff2a0', '#ffd8d8', '#e8f4ff'][k], 'rgba(0,0,0,0.4)', 0.5 * s);
      txt(a[0], 0, -ahh * 0.17, 3.2 * s, '#c8231a', { w: 800, maxW: aw * 0.92 }); txt(a[1], 0, ahh * 0.24, 3 * s, '#1a1a40', { w: 800, maxW: aw * 0.92 });
      c.restore();
    });
    // mặt đường nhựa: hạt, mảng vá, nắp cống
    c.fillStyle = lin(0, gy, 0, sy, ['#1a1a22', '#2a2a34']); c.fillRect(0, gy, W, sy - gy);
    for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(0,0,0,0.22)'; rr(W * rnd(k, 27), gy + (sy - gy) * (0.1 + rnd(k, 28) * 0.7), (40 + rnd(k, 29) * 90) * s, (6 + rnd(k, 30) * 10) * s, 3 * s); c.fill(); }
    grain(0, gy, W, sy - gy, 0.8, s);
    ao(0, gy, W, 14 * s, 'down', 0.5);
    add(() => hs.forEach(([hx, w]) => { c.fillStyle = lin(0, gy, 0, sy, ['rgba(255,170,80,0.26)', 'rgba(255,170,80,0)']); c.fillRect(hx + w * 0.15, gy, w * 0.7, sy - gy); }));
    c.setLineDash([22 * s, 18 * s]); line(0, (gy + sy) / 2, W, (gy + sy) / 2, 'rgba(240,240,220,0.45)', 2 * s); c.setLineDash([]);
    const mhx = P ? W * 0.62 : W * 0.48; ell(mhx, sy - (sy - gy) * 0.12, 24 * s, 5 * s, '#15151c', INK, OL * 0.6); ell(mhx, sy - (sy - gy) * 0.12 - 0.8 * s, 20 * s, 3.6 * s, null, 'rgba(160,160,170,0.3)', 0.8 * s);
    // lề đường + vỉa hè gạch con sâu
    box(-2, sy, W + 4, 7 * s, 0, lin(0, sy, 0, sy + 7 * s, ['#c0b8ac', '#6a645c']), INK, OL);
    grain(0, sy, W, 7 * s, 0.6, s);
    const vy = sy + 7 * s;
    c.fillStyle = '#4a3a36'; c.fillRect(0, vy, W, H - vy);
    for (let r = 0, y = vy; y < H; r++) {
      const rh = (10 + r * 3.5) * s;
      for (let xx = -(r % 2) * 14 * s, k = 0; xx < W; xx += 28 * s, k++) {
        const v = rnd(k, r * 3);
        if (v > 0.97) continue; // viên gạch mất
        box(xx + 1, y + 1, 28 * s - 2, rh - 2, 2 * s, v > 0.66 ? '#7e665a' : v > 0.33 ? '#725e54' : '#6a5650');
        c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(xx + 2, y + 2, 28 * s - 4, 1.5 * s);
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(xx + 2, y + rh - 3 - 1.5 * s, 28 * s - 4, 1.5 * s);
      }
      y += rh;
    }
    grain(0, vy, W, H - vy, 0.6, s);
    for (let k = 0; k < 4; k++) crack(W * rnd(k, 31), vy + (H - vy) * rnd(k, 32), 50 * s, rnd(k, 33) * TAU, 'rgba(20,10,10,0.5)', 1 * s, 561 + k);
    ao(0, vy, W, 16 * s, 'down', 0.45);
    // đèn đường cong: nguồn sáng chính
    const lx = P ? W * 0.9 : W * 0.86, lh = (P ? H * 0.55 : 340 * s);
    L.lamp = { x: lx, y0: sy + 4 * s, y1: sy + 4 * s - lh };
    box(lx - 4 * s, sy + 4 * s - lh, 8 * s, lh, 2 * s, lin(lx - 4 * s, 0, lx + 4 * s, 0, ['#6a7a8a', '#2a323c']), INK, OL);
    scratches(lx - 3 * s, sy - lh, 6 * s, lh, 12, 0.5 * s, 571, 'rgba(255,255,255,0.2)', 'rgba(0,0,0,0.2)', Math.PI / 2);
    c.beginPath(); c.moveTo(lx, sy + 4 * s - lh); c.quadraticCurveTo(lx, sy - lh - 30 * s, lx - 60 * s, sy - lh - 20 * s); c.strokeStyle = '#2a323c'; c.lineWidth = 6 * s; c.stroke(); c.strokeStyle = INK; c.lineWidth = OL * 0.6; c.stroke();
    const hx = lx - 66 * s, hy = sy - lh - 18 * s;
    poly([hx - 18 * s, hy, hx + 14 * s, hy - 4 * s, hx + 18 * s, hy + 4 * s, hx - 16 * s, hy + 7 * s]); fs('#3a424c', INK, OL);
    ell(hx, hy + 6 * s, 14 * s, 3.5 * s, '#fff2b0');
    add(() => {
      c.fillStyle = lin(0, hy, 0, H, ['rgba(255,200,90,0.32)', 'rgba(255,190,80,0.08)']);
      poly([hx - 12 * s, hy + 6 * s, hx + 12 * s, hy + 6 * s, hx + 140 * s, H, hx - 160 * s, H]); c.fill();
      glow(hx, hy + 6 * s, 50 * s, '#ffd27a', 0.7);
      glow(hx, sy + 20 * s, 150 * s, '#ffb050', 0.22, 0.35);
    });
    L.lampHead = { x: hx, y: hy };
    // quán trà đá: ghế đẩu, bàn nhựa, ấm, ly, bình đá, hướng dương
    const tx = P ? W * 0.5 : W * 0.165, ty = H * 0.985, tw = P ? W * 0.46 : Math.min(W * 0.23, 300 * s);
    const k = tw / (200 * s);
    shadow(tx, ty + 6 * k * s, tw * 0.75, 14 * k * s, 0.55);
    add(() => glow(tx, ty - 40 * k * s, tw * 0.9, '#ffb050', 0.12, 0.5));
    stool(tx - tw * 0.64, ty + 8 * k * s, 52 * k * s, '#e0302a', '#8a1410', s);
    stool(tx + tw * 0.64, ty + 8 * k * s, 52 * k * s, '#2a7ae0', '#123a8a', s);
    for (let q = 0; q < 18; q++) ell(tx + (rnd(q, 35) - 0.5) * tw * 1.4, ty + (rnd(q, 36) * 10 - 2) * k * s, 1.6 * k * s, 0.8 * k * s, q % 3 ? '#1a1410' : '#cfc6b4'); // vỏ hạt rơi
    const tt = ty - 62 * k * s;
    poly([tx - tw * 0.4, tt + 14 * k * s, tx - tw * 0.36, ty, tx - tw * 0.3, ty, tx - tw * 0.3, tt + 14 * k * s]); fs('#1a5ab0', INK, OL);
    poly([tx + tw * 0.4, tt + 14 * k * s, tx + tw * 0.36, ty, tx + tw * 0.3, ty, tx + tw * 0.3, tt + 14 * k * s]); fs('#123a7a', INK, OL);
    poly([tx - tw * 0.42, tt, tx + tw * 0.42, tt, tx + tw * 0.46, tt + 16 * k * s, tx - tw * 0.46, tt + 16 * k * s]); fs(lin(0, tt, 0, tt + 16 * k * s, ['#5aa6ff', '#1a5ab0']), INK, OL);
    scratches(tx - tw * 0.4, tt + 2 * k * s, tw * 0.8, 12 * k * s, 14, 0.6 * s, 581, 'rgba(255,255,255,0.25)', 'rgba(0,0,40,0.2)');
    poly([tx - tw * 0.46, tt + 16 * k * s, tx + tw * 0.46, tt + 16 * k * s, tx + tw * 0.46, tt + 24 * k * s, tx - tw * 0.46, tt + 24 * k * s]); fs('#123a7a', INK, OL);
    const g = 30 * k * s;
    // bình đá nhựa có vòi cạnh bàn
    const jx = P ? tx + tw * 0.98 : W * 0.875, jb = ty + 4 * k * s, jw = 40 * k * s, jh = 58 * k * s;
    {
      shadow(jx, jb, jw * 0.7, jw * 0.16, 0.5);
      box(jx - jw / 2, jb - jh, jw, jh, jw * 0.2, lin(jx - jw / 2, 0, jx + jw / 2, 0, ['#ff8a5a', '#e8402a', '#9a1a10']), INK, OL);
      box(jx - jw * 0.46, jb - jh * 0.72, jw * 0.92, jh * 0.3, jw * 0.06, lin(jx - jw / 2, 0, jx + jw / 2, 0, ['#ffffff', '#c8ccd8']), INK, OL * 0.6);
      txt('ĐÁ', jx, jb - jh * 0.57, jh * 0.17, '#1a5ab0', { w: 800 });
      box(jx - jw * 0.42, jb - jh * 1.08, jw * 0.84, jh * 0.12, jw * 0.06, '#f4f4f0', INK, OL * 0.7);
      box(jx - jw * 0.62, jb - jh * 0.3, jw * 0.16, jh * 0.08, jw * 0.03, '#f4f4f0', INK, OL * 0.6);
      line(jx - jw * 0.32, jb - jh * 0.92, jx - jw * 0.32, jb - jh * 0.15, 'rgba(255,255,255,0.45)', 1.6 * s);
    }
    teaGlass(tx - tw * 0.27, tt + 12 * k * s, g, s); teaGlass(tx + tw * 0.04, tt + 11 * k * s, g * 0.95, s); teaGlass(tx + tw * 0.31, tt + 12 * k * s, g, s);
    // ấm trà sứ
    const kx = tx - tw * 0.08, ky = tt + 9 * k * s, kr = 17 * k * s;
    shadow(kx, ky + 1 * s, kr * 1.2, kr * 0.25, 0.4);
    c.beginPath(); c.moveTo(kx + kr * 0.8, ky - kr * 0.6); c.quadraticCurveTo(kx + kr * 1.6, ky - kr * 0.8, kx + kr * 1.7, ky - kr * 1.3); c.lineTo(kx + kr * 1.5, ky - kr * 1.3); c.quadraticCurveTo(kx + kr * 1.3, ky - kr * 0.6, kx + kr * 0.8, ky - kr * 0.3); c.closePath(); fs('#f0f2f6', INK, OL * 0.8);
    c.beginPath(); c.arc(kx - kr * 1.05, ky - kr * 0.7, kr * 0.4, Math.PI * 0.5, Math.PI * 1.5); c.strokeStyle = INK; c.lineWidth = 3.4 * k * s; c.stroke(); c.strokeStyle = '#f0f2f6'; c.lineWidth = 2 * k * s; c.stroke();
    c.beginPath(); c.ellipse(kx, ky - kr * 0.7, kr, kr * 0.75, 0, Math.PI, 0); c.lineTo(kx + kr * 0.8, ky); c.lineTo(kx - kr * 0.8, ky); c.closePath(); fs(lin(kx - kr, 0, kx + kr, 0, ['#ffffff', '#c8d0dc']), INK, OL);
    c.strokeStyle = '#2a5ab0'; c.lineWidth = 1.2 * k * s; c.beginPath(); c.ellipse(kx, ky - kr * 0.55, kr * 0.85, kr * 0.25, 0, 0.2, Math.PI - 0.2); c.stroke();
    for (let q = 0; q < 3; q++) ell(kx - kr * 0.4 + q * kr * 0.4, ky - kr * 0.45, kr * 0.08, kr * 0.08, '#2a5ab0');
    ell(kx - kr * 0.45, ky - kr * 1.05, kr * 0.22, kr * 0.08, 'rgba(255,255,255,0.8)');
    ell(kx, ky - kr * 1.45, kr * 0.45, kr * 0.14, '#e8ecf2', INK, OL * 0.7); ell(kx, ky - kr * 1.58, kr * 0.12, kr * 0.1, '#2a5ab0', INK, OL * 0.5);
    // dĩa hướng dương + gói kẹo lạc
    const dx = tx + tw * 0.2, dy = tt + 6 * k * s;
    ell(dx, dy, 15 * k * s, 4.5 * k * s, '#f4f4f0', INK, OL * 0.6);
    for (let q = 0; q < 16; q++) ell(dx + (rnd(q, 31) - 0.5) * 22 * k * s, dy - rnd(q, 32) * 3 * k * s, 1.6 * k * s, 0.9 * k * s, q % 3 ? '#2a2420' : '#d8d0c0');
    c.save(); c.translate(tx - tw * 0.33, tt + 4 * k * s); c.rotate(-0.12); box(-9 * k * s, -4 * k * s, 18 * k * s, 8 * k * s, 1.5 * k * s, lin(0, -4 * k * s, 0, 4 * k * s, ['#ffe46a', '#e8a020']), INK, OL * 0.5); txt('KẸO LẠC', 0, 0, 3.4 * k * s, '#a8160e', { w: 800, maxW: 16 * k * s }); c.restore();
    // thùng đá đỏ + bảng giá bìa các-tông
    const bx = P ? W * 0.11 : W * 0.79, bb = P ? H * 0.97 : H * 0.965, bw = 48 * s * (P ? 1.1 : 0.95);
    shadow(bx, bb, bw * 0.8, bw * 0.15, 0.55);
    box(bx - bw / 2, bb - bw * 1.2, bw, bw * 1.2, bw * 0.12, lin(bx - bw / 2, 0, bx + bw / 2, 0, ['#ff5a4a', '#c8231a', '#8a1410']), INK, OL);
    scratches(bx - bw * 0.45, bb - bw * 1.1, bw * 0.9, bw, 10, 0.6 * s, 591, 'rgba(255,220,220,0.35)', 'rgba(60,0,0,0.3)');
    box(bx - bw * 0.55, bb - bw * 1.32, bw * 1.1, bw * 0.18, bw * 0.08, lin(0, bb - bw * 1.32, 0, bb - bw * 1.14, ['#ffffff', '#c8ccd4']), INK, OL);
    box(bx - bw * 0.12, bb - bw * 0.45, bw * 0.24, bw * 0.14, bw * 0.03, '#f0f0f0', INK, OL * 0.6);
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(bx - bw * 0.38, bb - bw * 1.08, bw * 0.08, bw * 0.9);
    txt('ĐÁ VIÊN', bx, bb - bw * 0.8, bw * 0.17, '#ffffff', { w: 800, maxW: bw * 0.8, stroke: 'rgba(80,0,0,0.6)', lw: bw * 0.03 });
    const cx2 = P ? W * 0.86 : W * 0.945, cy2 = P ? H * 0.9 : H * 0.93, cw2 = 64 * s * (P ? 1 : 0.85);
    c.save(); c.translate(cx2, cy2); c.rotate(0.06);
    shadow(0, 2 * s, cw2 * 0.5, 4 * s, 0.4);
    box(-cw2 / 2, -cw2 * 0.6, cw2, cw2 * 0.62, 2 * s, lin(0, -cw2 * 0.6, 0, 0, ['#d8b07a', '#b08850']), INK, OL);
    grain(-cw2 / 2, -cw2 * 0.6, cw2, cw2 * 0.62, 0.6, s);
    for (let q = 1; q < 4; q++) line(-cw2 / 2 + 2 * s, -cw2 * 0.6 + q * cw2 * 0.15, cw2 / 2 - 2 * s, -cw2 * 0.6 + q * cw2 * 0.15, 'rgba(120,80,30,0.15)', 0.8 * s);
    txt('TRÀ ĐÁ', 0, -cw2 * 0.4, cw2 * 0.2, '#2a1a10', { maxW: cw2 * 0.85 });
    txt('3K', 0, -cw2 * 0.17, cw2 * 0.24, '#c8231a', { w: 800 });
    c.restore();
    calm(L, P ? 0.36 : 0.3);
    // tiền cảnh mờ: tán cây sao góc trên trái, lá rủ góc trên phải
    const lc = ['#050a07', '#08100a', '#0c160e', '#142012'];
    fgBlur(0, 0, W * (P ? 0.5 : 0.3), H * (P ? 0.2 : 0.4), 3.5 * s, () => { leafCluster(W * (P ? 0.04 : 0.03), H * (P ? 0.02 : 0.04), (P ? W * 0.26 : W * 0.14), 70, 601, lc, s); line(-10 * s, H * (P ? 0.1 : 0.2), W * (P ? 0.12 : 0.08), H * 0.02, '#0a0806', 7 * s); });
    fgBlur(W * (P ? 0.6 : 0.78), 0, W * (P ? 0.4 : 0.22), H * (P ? 0.12 : 0.26), 3.5 * s, () => leafCluster(W * (P ? 0.98 : 0.98), H * (P ? 0.01 : 0.02), (P ? W * 0.2 : W * 0.1), 60, 611, lc, s));
  }
  function traDaFx(L, t) {
    const { W, s, gy, sy, lamp } = L;
    // 2 làn, mỗi làn 2 xe cùng chiều cùng tốc, lệch nửa vòng → không bao giờ chồng; làn xa nhỏ hơn và vẽ trước
    // phố một chiều: mọi xe cùng tốc độ, 4 xe so le 1/4 vòng → khoảng cách luôn ≥ 1/4 bề ngang, không bao giờ chồng
    const lanes = [[gy + (sy - gy) * 0.42, 1, 0.075, 0.82, [['#e0302a', '#ffd84a', '#3a8ae0'], ['#2a6ae0', '#ffffff', '#e08a3a']]],
      [gy + (sy - gy) * 0.9, 1, 0.075, 1.0, [['#f0f0f0', '#e0302a', '#2a2a2a'], ['#1a1a1a', '#3ae08a', '#c84a8a']]]];
    const base = s * (L.P ? 0.78 : 0.9);
    lanes.forEach(([y, dir, sp, ps, bikes], ln) => {
      const sc = base * ps;
      bikes.forEach(([body, hel, sh], j) => {
        const span = W + 220 * base, u = mod(t * sp + j * 0.5 + ln * 0.25, 1);
        const x = dir > 0 ? -110 * base + u * span : W + 110 * base - u * span;
        add(() => {
          c.fillStyle = lin(x, 0, x + dir * 170 * sc, 0, ['rgba(255,240,180,0.35)', 'rgba(255,240,180,0)']);
          poly([x + dir * 26 * sc, y - 27 * sc, x + dir * 180 * sc, y - 50 * sc, x + dir * 180 * sc, y + 4 * sc]); c.fill();
          glow(x - dir * 31 * sc, y - 19 * sc, 12 * sc, '#ff3a2a', 0.6);
        });
        moto(x, y, dir, sc, body, hel, sh);
      });
    });
    // cột đèn che trước xe
    c.fillStyle = lin(lamp.x - 4 * s, 0, lamp.x + 4 * s, 0, ['#6a7a8a', '#2a323c']); c.fillRect(lamp.x - 4 * s, gy - 2 * s, 8 * s, sy - gy + 8 * s);
    // bướm đêm quanh đèn
    const h = L.lampHead;
    c.fillStyle = 'rgba(255,240,200,0.85)';
    for (let i = 0; i < 4; i++) { const a = t * (1.5 + i * 0.4) + i * 2; c.beginPath(); c.arc(h.x + Math.cos(a) * (14 + i * 6) * s, h.y + 14 * s + Math.sin(a * 1.3) * 8 * s, 1.2 * s, 0, TAU); c.fill(); }
  }

  /* ================================================================== 3. SÂN THƯỢNG HOÀNG HÔN */
  function cloud(x, y, w, a) {
    const h = w * 0.32;
    c.save(); c.globalAlpha = a;
    c.beginPath();
    const puffs = [[-0.38, 0.1, 0.2], [-0.18, -0.12, 0.26], [0.08, -0.22, 0.3], [0.32, -0.04, 0.22], [0.0, 0.08, 0.3]];
    puffs.forEach(([px, py, r]) => { c.moveTo(x + px * w + r * w, y + py * w); c.arc(x + px * w, y + py * w, r * w, 0, TAU); });
    c.moveTo(x + w * 0.5, y + h * 0.2); c.ellipse(x, y + h * 0.2, w * 0.5, h * 0.3, 0, 0, TAU);
    c.fillStyle = lin(0, y - w * 0.5, 0, y + h * 0.42, ['#b7a0e0', '#e890b0', '#ffb07a']); c.fill();
    c.restore();
    c.save(); c.globalAlpha = a * 0.7; c.beginPath(); c.ellipse(x - w * 0.02, y + h * 0.3, w * 0.4, h * 0.14, 0, 0, Math.PI); c.fillStyle = '#ffd09a'; c.fill();
    c.restore();
  }
  function tank(cx, by, w, h, s) {
    // chân sắt
    const sh = h * 0.28, ty = by - sh;
    c.strokeStyle = '#3a2a30'; c.lineWidth = 4 * s; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(cx - w * 0.42, ty); c.lineTo(cx - w * 0.48, by); c.moveTo(cx + w * 0.42, ty); c.lineTo(cx + w * 0.48, by); c.moveTo(cx - w * 0.45, by - sh * 0.45); c.lineTo(cx + w * 0.45, by - sh * 0.45); c.moveTo(cx - w * 0.45, by - sh * 0.45); c.lineTo(cx + w * 0.2, ty); c.stroke();
    box(cx - w * 0.52, ty - 5 * s, w * 1.04, 6 * s, s, '#4a3a40', INK, OL * 0.8);
    const top = ty - h + sh;
    const metal = lin(cx - w / 2, 0, cx + w / 2, 0, [[0, '#ff9a6a'], [0.12, '#ffd8b8'], [0.22, '#c8b4c0'], [0.45, '#8a7a94'], [0.62, '#e8dce8'], [0.7, '#9a8aa4'], [1, '#4a3a5a']]);
    c.beginPath(); c.moveTo(cx - w / 2, top + w * 0.12); c.lineTo(cx - w / 2, ty - 6 * s); c.ellipse(cx, ty - 6 * s, w / 2, w * 0.1, 0, Math.PI, 0, true); c.lineTo(cx + w / 2, top + w * 0.12); c.closePath();
    fs(metal, INK, OL);
    for (let k = 1; k < 4; k++) { const yy = top + w * 0.12 + (ty - top - w * 0.12) * k / 4; c.beginPath(); c.ellipse(cx, yy, w / 2, w * 0.08, 0, 0, Math.PI); c.strokeStyle = 'rgba(40,20,40,0.45)'; c.lineWidth = 1.4 * s; c.stroke(); c.beginPath(); c.ellipse(cx, yy - 1.5 * s, w / 2, w * 0.08, 0, 0.1, Math.PI - 0.1); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.8 * s; c.stroke(); }
    c.beginPath(); c.ellipse(cx, top + w * 0.12, w / 2, w * 0.14, 0, 0, TAU); fs(lin(cx - w / 2, 0, cx + w / 2, 0, ['#ffc8a0', '#b8a4c0', '#5a4a6a']), INK, OL);
    ell(cx, top + w * 0.06, w * 0.16, w * 0.06, '#d8c8d8', INK, OL * 0.7);
    box(cx - w * 0.22, top + (ty - top) * 0.42, w * 0.44, w * 0.2, 3 * s, '#1a5ab0', INK, OL * 0.7);
    txt('INOX', cx, top + (ty - top) * 0.42 + w * 0.1, w * 0.13, '#ffffff', { maxW: w * 0.38 });
    scratches(cx - w * 0.45, top + w * 0.15, w * 0.9, ty - top - w * 0.2, 12, 0.6 * s, 761, 'rgba(255,255,255,0.4)', 'rgba(40,20,40,0.3)');
    drips(cx - w * 0.4, ty - (ty - top) * 0.25, w * 0.8, (ty - top) * 0.25, 4, 2.5 * s, '#8a3a10', 0.4, 762);
    // ống nước
    c.strokeStyle = '#6a5a6a'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(cx + w * 0.3, ty - 2 * s); c.lineTo(cx + w * 0.3, by - sh * 0.2); c.lineTo(cx + w * 0.7, by - sh * 0.2); c.stroke();
  }
  function bougainvillea(cx, by, w, s, flip) {
    const pw = w * 0.5, ph = w * 0.38;
    // tán lá + hoa
    for (let i = 0; i < 26; i++) {
      const a = rnd(i, 41), b = rnd(i, 42);
      const x = cx + (a - 0.5) * w * 1.1 + flip * b * w * 0.2, y = by - ph - b * w * 0.7 + (i > 18 ? w * 0.35 * a : 0);
      ell(x, y, w * (0.1 + a * 0.08), w * (0.08 + b * 0.06), i % 3 ? '#2f6a3a' : '#3f8a4a', INK, OL * 0.4);
    }
    for (let i = 0; i < 40; i++) {
      const a = rnd(i, 43), b = rnd(i, 44);
      const x = cx + (a - 0.5) * w * 1.15, y = by - ph - b * w * 0.75 + (a > 0.7 ? w * 0.4 * b : 0);
      ell(x, y, w * 0.035, w * 0.03, i % 4 ? '#ff4aa8' : '#ff9ad0');
    }
    poly([cx - pw / 2, by - ph, cx + pw / 2, by - ph, cx + pw * 0.38, by, cx - pw * 0.38, by]); fs(lin(cx - pw / 2, 0, cx + pw / 2, 0, ['#e88a5a', '#a8502a']), INK, OL);
    box(cx - pw * 0.56, by - ph - 4 * s, pw * 1.12, 8 * s, 2 * s, '#c8683a', INK, OL);
  }
  function sleepCat(x, by, w, s) { // mèo cam cuộn tròn ngủ
    shadow(x, by, w * 0.6, w * 0.1, 0.45);
    c.beginPath(); c.ellipse(x, by - w * 0.22, w * 0.5, w * 0.24, 0, Math.PI, 0); c.lineTo(x + w * 0.5, by); c.lineTo(x - w * 0.5, by); c.closePath();
    fs(lin(x - w / 2, 0, x + w / 2, 0, ['#ffc070', '#e88a3a', '#a8561a']), INK, OL);
    c.save(); c.clip(); c.strokeStyle = 'rgba(140,60,10,0.6)'; c.lineWidth = w * 0.05; c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(x - w * 0.1 + k * w * 0.12, by - w * 0.45); c.quadraticCurveTo(x + k * w * 0.12, by - w * 0.3, x - w * 0.05 + k * w * 0.12, by - w * 0.18); } c.stroke(); c.restore();
    c.beginPath(); c.moveTo(x + w * 0.45, by - w * 0.04); c.quadraticCurveTo(x + w * 0.1, by + w * 0.05, x - w * 0.3, by - w * 0.04); c.strokeStyle = INK; c.lineWidth = w * 0.13; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#e88a3a'; c.lineWidth = w * 0.09; c.stroke();
    ell(x - w * 0.36, by - w * 0.17, w * 0.2, w * 0.17, lin(x - w * 0.5, 0, x - w * 0.2, 0, ['#ffd090', '#e88a3a']), INK, OL);
    for (const d of [-1, 1]) { poly([x - w * 0.36 + d * w * 0.15, by - w * 0.26, x - w * 0.36 + d * w * 0.04, by - w * 0.32, x - w * 0.36 + d * w * 0.16, by - w * 0.4]); fs('#e88a3a', INK, OL * 0.7); }
    for (const d of [-1, 1]) { c.beginPath(); c.arc(x - w * 0.36 + d * w * 0.07, by - w * 0.17, w * 0.03, 0.2, Math.PI - 0.2); c.strokeStyle = '#3a1a08'; c.lineWidth = 1 * s; c.stroke(); }
    ell(x - w * 0.36, by - w * 0.11, w * 0.025, w * 0.018, '#ff8aa0');
    ell(x - w * 0.05, by - w * 0.38, w * 0.15, w * 0.04, 'rgba(255,240,200,0.5)');
  }
  function plasticChair(x, by, w, col, dk, s) { // ghế nhựa tựa nhìn chéo
    shadow(x, by, w * 0.6, w * 0.1, 0.45);
    for (const [dx, dy] of [[-0.4, 0], [0.4, 0], [-0.3, -0.12], [0.3, -0.12]]) { poly([x + dx * w - w * 0.05, by - w * 0.55 + dy * w, x + dx * w + w * 0.05, by - w * 0.55 + dy * w, x + dx * w * 1.15 + w * 0.04, by + dy * w, x + dx * w * 1.15 - w * 0.05, by + dy * w]); fs(dy ? dk : col, INK, OL * 0.8); }
    poly([x - w * 0.46, by - w * 0.6, x + w * 0.46, by - w * 0.6, x + w * 0.38, by - w * 0.72, x - w * 0.38, by - w * 0.72]); fs(lin(0, by - w * 0.72, 0, by - w * 0.6, [col, dk]), INK, OL);
    c.beginPath(); c.moveTo(x - w * 0.36, by - w * 0.7); c.lineTo(x - w * 0.42, by - w * 1.28); c.quadraticCurveTo(x, by - w * 1.42, x + w * 0.42, by - w * 1.28); c.lineTo(x + w * 0.36, by - w * 0.7); c.closePath(); fs(lin(x - w / 2, 0, x + w / 2, 0, [col, dk]), INK, OL);
    for (let k = 0; k < 3; k++) box(x - w * 0.24, by - w * (1.18 - k * 0.13), w * 0.48, w * 0.05, w * 0.025, 'rgba(0,0,0,0.4)');
    line(x - w * 0.36, by - w * 1.26, x + w * 0.05, by - w * 1.36, 'rgba(255,255,255,0.45)', 1.4 * s);
  }
  function sanThuongBg(L) {
    const { W, H, P, s } = L; INK = '#1a0c1c'; OL = Math.max(0.6, 1.4 * s);
    const hy = P ? H * 0.70 : H * 0.62;
    L.hy = hy;
    c.fillStyle = lin(0, 0, 0, hy, [[0, '#2a1a5a'], [0.35, '#6a3a8a'], [0.62, '#d0587a'], [0.82, '#ff8a4a'], [1, '#ffd27a']]); c.fillRect(0, 0, W, hy + 2);
    const sx = W * (P ? 0.32 : 0.3), sy = hy - 22 * s, sr = 46 * s;
    L.sun = { x: sx, y: sy };
    add(() => { glow(sx, sy, sr * 9, '#ff9a4a', 0.35, 0.55); glow(sx, sy, sr * 3, '#ffe0a0', 0.6); });
    ell(sx, sy, sr, sr, lin(0, sy - sr, 0, sy + sr, ['#fff8d0', '#ffd27a']));
    for (let i = 0; i < 6; i++) {
      const y = hy * (0.55 + rnd(i, 51) * 0.3), x = W * rnd(i, 52), w = (120 + rnd(i, 53) * 160) * s;
      c.fillStyle = lin(0, y - 4 * s, 0, y + 6 * s, ['rgba(255,190,150,0.55)', 'rgba(180,80,120,0.4)']);
      rr(x - w / 2, y, w, 5 * s, 3 * s); c.fill();
    }
    // thành phố xa: 3 lớp, lớp xa nhạt dần vào sương chiều
    for (let layer = 0; layer < 3; layer++) {
      const col = ['#9a5a86', '#6a3a6e', '#3a2448'][layer], hi = [0.5, 0.75, 1][layer];
      let x = -10 * s, i = 0;
      while (x < W) {
        const w = (26 + rnd(i + layer * 50, 61) * 46) * s, h = (40 + rnd(i + layer * 50, 62) * (layer === 2 ? 120 : 100)) * s * hi + [50, 30, 10][layer] * s;
        c.fillStyle = col; c.fillRect(x, hy - h, w + 1, h + 2);
        if (layer === 2) {
          c.fillStyle = 'rgba(255,150,120,0.35)'; c.fillRect(x, hy - h, w * 0.12, h);
          for (let wy = hy - h + 8 * s; wy < hy - 6 * s; wy += 10 * s) for (let wx = x + 5 * s; wx < x + w - 6 * s; wx += 9 * s) if (rnd(Math.round(wx), Math.round(wy)) > 0.72) { c.fillStyle = '#ffd27a'; c.fillRect(wx, wy, 3.5 * s, 4.5 * s); }
          if (rnd(i, 63) > 0.7) line(x + w * 0.5, hy - h, x + w * 0.5, hy - h - 26 * s, col, 1.5 * s);
          if (rnd(i, 64) > 0.75) { box(x + w * 0.2, hy - h - 14 * s, 14 * s, 14 * s, 2 * s, col); }
        } else if (layer === 1 && rnd(i, 65) > 0.6) { box(x + w * 0.3, hy - h - 8 * s, 10 * s, 8 * s, 2 * s, col); }
        x += w; i++;
      }
      if (layer < 2) { c.fillStyle = lin(0, hy - 200 * s, 0, hy, ['rgba(255,150,120,0)', 'rgba(255,170,130,' + (0.28 - layer * 0.1) + ')']); c.fillRect(0, hy - 200 * s, W, 200 * s); }
    }
    // tường lan can: vữa trát loang, rêu chân, nứt, gạch thông gió
    const py = hy, ph = 42 * s;
    c.fillStyle = lin(0, py, 0, py + ph, ['#e8986a', '#b8603a']); c.fillRect(0, py, W, ph);
    mottle(0, py, W, ph, 0.5, s); grain(0, py, W, ph, 0.6, s);
    stains(0, py, W, ph, 10, '#4a2010', 0.18, 701);
    const bw = 26 * s, bx0 = P ? W * 0.56 : W * 0.6, bn = P ? 6 : 8;
    for (let k = 0; k < bn; k++) {
      const x = bx0 + k * bw;
      box(x, py + 4 * s, bw - 2 * s, ph - 8 * s, 2 * s, '#d88a5a', INK, OL * 0.5);
      c.save(); rr(x + 3 * s, py + 7 * s, bw - 8 * s, ph - 14 * s, 2 * s); c.clip();
      c.fillStyle = lin(0, py, 0, py + ph, ['#ffb070', '#e06a5a']); c.fillRect(x, py, bw, ph);
      c.fillStyle = '#c8784a'; c.beginPath(); c.arc(x + bw / 2 - s, py + ph / 2, bw * 0.28, 0, TAU); c.fill();
      c.fillStyle = '#ffb070'; c.beginPath(); c.arc(x + bw / 2 - s, py + ph / 2, bw * 0.16, 0, TAU); c.fill();
      c.fillStyle = 'rgba(80,20,10,0.3)'; c.fillRect(x, py + 7 * s, bw, 3 * s);
      c.restore();
    }
    drips(0, py + 2 * s, W, ph * 0.9, P ? 10 : 16, 4 * s, '#4a1a10', 0.3, 711);
    c.fillStyle = lin(0, py + ph * 0.6, 0, py + ph, ['rgba(60,90,30,0)', 'rgba(60,90,30,0.55)']); c.fillRect(0, py + ph * 0.6, W, ph * 0.4);
    for (let k = 0; k < (P ? 14 : 24); k++) ell(W * rnd(k, 712), py + ph - rnd(k, 713) * 6 * s, (4 + rnd(k, 714) * 9) * s, (2 + rnd(k, 715) * 3) * s, rnd(k, 716) > 0.5 ? 'rgba(70,110,40,0.6)' : 'rgba(40,80,30,0.55)');
    crack(W * 0.08, py + 6 * s, 30 * s, 1.2, 'rgba(70,20,10,0.6)', 1 * s, 721); crack(W * 0.47, py + 4 * s, 26 * s, 1.6, 'rgba(70,20,10,0.6)', 1 * s, 722);
    box(-4, py - 7 * s, W + 8, 9 * s, 2 * s, lin(0, py - 7 * s, 0, py + 2 * s, ['#ffd8b0', '#b8704a']), INK, OL);
    grain(0, py - 7 * s, W, 9 * s, 0.6, s);
    line(0, py + ph, W, py + ph, INK, OL);
    // ống thoát nước gỉ
    const dpx = P ? W * 0.94 : W * 0.56;
    box(dpx - 4 * s, py - 4 * s, 8 * s, ph + 12 * s, 3 * s, lin(dpx - 4 * s, 0, dpx + 4 * s, 0, ['#a8a0a0', '#5a5050']), INK, OL * 0.7);
    drips(dpx - 3 * s, py, 6 * s, ph, 2, 3 * s, '#8a3a10', 0.5, 723);
    // sàn gạch tàu: màu từng viên, mòn, rêu mạch
    floorGrid(W, py + ph, H + 2, sx, hy - 60 * s, 32, 7, '#c8643a', '#b85a34', 'rgba(70,30,20,0.6)', 1.2 * s, 3.4);
    mottle(0, py + ph, W, H - py - ph, 0.2, s * 0.8); grain(0, py + ph, W, H - py - ph, 0.55, s);
    for (let k = 0; k < 5; k++) crack(W * rnd(k, 731), py + ph + (H - py - ph) * (0.2 + rnd(k, 732) * 0.7), 60 * s, rnd(k, 733) * TAU, 'rgba(60,20,10,0.5)', 1.1 * s, 741 + k);
    add(() => { c.fillStyle = lin(sx, py + ph, sx, H, ['rgba(255,200,120,0.32)', 'rgba(255,180,100,0)']); poly([sx - 60 * s, py + ph, sx + 60 * s, py + ph, sx + 260 * s, H, sx - 260 * s, H]); c.fill(); });
    ao(0, py + ph, W, 36 * s, 'down', 0.55, '#280a14');
    // ăng-ten TV
    const ax = P ? W * 0.84 : W * 0.93, ay = py - 7 * s;
    line(ax, ay, ax, ay - 130 * s, '#2a1a2a', 2.4 * s);
    for (let k = 0; k < 6; k++) { const yy = ay - 128 * s + k * 9 * s, ww = (26 - k * 3) * s; line(ax - ww, yy, ax + ww, yy, '#2a1a2a', 1.6 * s); }
    wire(ax, ay - 40 * s, ax - 70 * s, ay + 4 * s, 10 * s, '#2a1a2a', 1 * s);
    // bồn nước inox
    const tw = P ? W * 0.22 : Math.min(W * 0.11, 120 * s), tb = P ? hy + 70 * s : hy + 64 * s, tcx = P ? W * 0.16 : W * 0.11;
    shadow(tcx + tw * 0.15, tb, tw * 0.8, tw * 0.12, 0.5);
    tank(tcx, tb, tw, tw * 1.75, s);
    // mèo ngủ trên lan can
    sleepCat(P ? W * 0.72 : W * 0.205, py - 7 * s, (P ? 46 : 40) * s, s);
    // dây phơi: cột + dây (đồ phơi vẽ ở lớp động)
    const l0 = P ? W * 0.04 : W * 0.03, l1 = P ? W * 0.96 : W * 0.33, ly = P ? H * 0.765 : H * 0.42;
    const r0 = P ? 0 : W * 0.67, r1 = W * 0.97;
    L.lines = [];
    const pole = (x) => { const yb = P ? H * 0.95 : hy + 120 * s; shadow(x, yb, 12 * s, 3 * s, 0.4); line(x, ly - 8 * s, x, yb, '#4a3a3a', 3.4 * s); line(x - 0.8 * s, ly - 8 * s, x - 0.8 * s, yb, 'rgba(255,200,160,0.35)', 0.9 * s); line(x - 12 * s, ly - 6 * s, x + 12 * s, ly - 6 * s, '#4a3a3a', 3 * s); };
    const mk = (a, b) => { pole(a); pole(b); wire(a, ly - 5 * s, b, ly - 5 * s, 14 * s, '#2a1a2a', 1.2 * s); L.lines.push([a, b, ly - 5 * s, 14 * s]); };
    if (P) mk(l0, l1); else { mk(l0, l1); mk(r0, r1); }
    // dây đèn trang trí (bóng tròn) — chỉ ngang, ở hai mép trên
    L.bulbs = [];
    if (!P) {
      for (const [a, b] of [[[-10 * s, H * 0.06], [W * 0.27, H * 0.16]], [[W * 0.73, H * 0.16], [W + 10 * s, H * 0.06]]]) {
        const sag = 40 * s; wire(a[0], a[1], b[0], b[1], sag / 2, '#1a0c1c', 1.2 * s);
        for (let k = 1; k < 9; k++) { const u = k / 9, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) + sag * 2 * u * (1 - u) + 3 * s; L.bulbs.push([x, y]); }
      }
      L.bulbs.forEach(([x, y]) => { line(x, y - 4 * s, x, y, '#1a0c1c', 1 * s); ell(x, y + 3 * s, 3.2 * s, 4 * s, '#fff2c0', INK, OL * 0.5); });
    }
    // chậu hoa giấy, thùng xốp hành, ghế nhựa, bình tưới
    if (P) {
      bougainvillea(W * 0.86, H * 0.97, W * 0.3, s, -1);
      bougainvillea(W * 0.36, H * 0.995, W * 0.2, s, 1);
      plasticChair(W * 0.13, H * 0.995, 54 * s, '#3a8ae0', '#1a4a90', s);
    } else {
      bougainvillea(W * 0.9, H * 0.97, Math.min(W * 0.14, 150 * s), s, -1);
      bougainvillea(W * 0.24, H * 0.99, Math.min(W * 0.09, 100 * s), s, 1);
      plasticChair(W * 0.065, H * 0.99, 56 * s, '#e0302a', '#8a1410', s);
    }
    const fxp = P ? W * 0.6 : W * 0.74, fb = P ? H * 0.985 : H * 0.98, fw = 70 * s;
    shadow(fxp, fb, fw * 0.6, fw * 0.1, 0.5);
    box(fxp - fw / 2, fb - fw * 0.5, fw, fw * 0.5, 3 * s, lin(0, fb - fw * 0.5, 0, fb, ['#ffffff', '#c8ccd8']), INK, OL);
    grain(fxp - fw / 2, fb - fw * 0.5, fw, fw * 0.5, 0.6, s);
    txt('CÁ BIỂN', fxp, fb - fw * 0.22, fw * 0.12, '#3a6ad0', { w: 800 });
    for (let k = 0; k < 16; k++) { const xx = fxp - fw * 0.42 + k * fw * 0.056; c.beginPath(); c.moveTo(xx, fb - fw * 0.48); c.quadraticCurveTo(xx + (rnd(k, 81) - 0.5) * 10 * s, fb - fw * 0.9, xx + (rnd(k, 82) - 0.5) * 14 * s, fb - fw * (0.95 + rnd(k, 83) * 0.3)); c.strokeStyle = k % 2 ? '#4aa04a' : '#2f7a3a'; c.lineWidth = 2.2 * s; c.stroke(); }
    // bình tưới
    const wx = fxp + fw * 0.72, wb = fb, ww = 26 * s;
    shadow(wx, wb, ww * 0.7, ww * 0.12, 0.45);
    box(wx - ww / 2, wb - ww * 0.8, ww, ww * 0.8, ww * 0.14, lin(wx - ww / 2, 0, wx + ww / 2, 0, ['#7ad07a', '#2f8a4a']), INK, OL * 0.8);
    c.beginPath(); c.moveTo(wx + ww * 0.4, wb - ww * 0.3); c.lineTo(wx + ww * 1.1, wb - ww * 0.95); c.strokeStyle = INK; c.lineWidth = 4.4 * s; c.stroke(); c.strokeStyle = '#4aa860'; c.lineWidth = 2.6 * s; c.stroke();
    c.beginPath(); c.arc(wx - ww * 0.05, wb - ww * 0.8, ww * 0.3, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 3.4 * s; c.stroke(); c.strokeStyle = '#4aa860'; c.lineWidth = 2 * s; c.stroke();
    calm(L, P ? 0.3 : 0.24);
    // tiền cảnh mờ: cành hoa giấy rủ từ góc trên phải
    fgBlur(W * (P ? 0.55 : 0.75), 0, W * (P ? 0.45 : 0.25), H * (P ? 0.16 : 0.32), 3 * s, () => {
      const ox = W * 1.0, oy = 0, R = P ? W * 0.32 : W * 0.15;
      leafCluster(ox, oy, R, 70, 751, ['#1a3a1a', '#24482a', '#163018'], s);
      for (let k = 0; k < 40; k++) { const a = rnd(k, 752) * Math.PI * 0.5 + Math.PI * 0.5, d = Math.sqrt(rnd(k, 753)) * R; ell(ox + Math.cos(a) * d, oy + Math.sin(a) * d * 0.8, R * 0.05, R * 0.04, k % 3 ? '#c8287a' : '#e85aa0'); }
    });
  }
  const CLOTHES = [['shirt', '#e0302a'], ['pants', '#2a4a8a'], ['towel', '#ffd84a'], ['shirt', '#f4f4f0'], ['shirt', '#3aa07a'], ['pants', '#3a3a44'], ['towel', '#ff8ac0'], ['shirt', '#4a8ae0']];
  function garment(kind, col, w, s) {
    c.beginPath();
    if (kind === 'shirt') { c.moveTo(-w * 0.5, 0); c.lineTo(-w * 0.85, w * 0.25); c.lineTo(-w * 0.65, w * 0.45); c.lineTo(-w * 0.42, w * 0.32); c.lineTo(-w * 0.42, w * 1.05); c.lineTo(w * 0.42, w * 1.05); c.lineTo(w * 0.42, w * 0.32); c.lineTo(w * 0.65, w * 0.45); c.lineTo(w * 0.85, w * 0.25); c.lineTo(w * 0.5, 0); c.lineTo(w * 0.16, 0); c.quadraticCurveTo(0, w * 0.14, -w * 0.16, 0); c.closePath(); }
    else if (kind === 'pants') { c.moveTo(-w * 0.4, 0); c.lineTo(w * 0.4, 0); c.lineTo(w * 0.46, w * 1.4); c.lineTo(w * 0.1, w * 1.4); c.lineTo(0, w * 0.4); c.lineTo(-w * 0.1, w * 1.4); c.lineTo(-w * 0.46, w * 1.4); c.closePath(); }
    else { c.moveTo(-w * 0.45, 0); c.lineTo(w * 0.45, 0); c.lineTo(w * 0.45, w * 1.1); c.lineTo(-w * 0.45, w * 1.1); c.closePath(); }
    fs(col, INK, OL);
    c.save(); c.clip(); c.fillStyle = 'rgba(40,10,40,0.28)'; c.fillRect(w * 0.1, -w, w, w * 3);
    if (kind === 'towel') { c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-w, w * 0.85, w * 2, w * 0.08); c.fillRect(-w, w * 0.15, w * 2, w * 0.05); }
    c.restore();
    box(-w * 0.05 - 2 * s, -3 * s, 4 * s, 7 * s, s, '#a8783a', INK, OL * 0.5);
    if (kind !== 'towel') box(w * 0.3 - 2 * s, -3 * s, 4 * s, 7 * s, s, '#a8783a', INK, OL * 0.5);
  }
  function sanThuongFx(L, t) {
    const { W, H, s, hy, P } = L;
    // mây trôi
    for (let i = 0; i < 4; i++) {
      const w = (P ? L.W * (0.26 + rnd(i, 91) * 0.16) : (120 + rnd(i, 91) * 90) * s), sp = 6 + rnd(i, 92) * 6;
      const x = mod(W * rnd(i, 93) + t * sp * s, W + w * 1.4) - w * 0.7, y = hy * (P ? 0.1 + rnd(i, 94) * 0.22 : 0.2 + rnd(i, 94) * 0.22);
      cloud(x, y, w, 0.9);
    }
    // bóng đèn dây nhấp nháy nhẹ
    if (L.bulbs && L.bulbs.length) add(() => L.bulbs.forEach(([x, y], i) => glow(x, y + 3 * s, (9 + 2 * Math.sin(t * 2 + i * 1.3)) * s, '#ffcf70', 0.55)));
    // chim
    c.strokeStyle = '#2a1430'; c.lineWidth = 1.6 * s; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const u = mod(t * 0.035 + rnd(i, 95) * 0.15, 1.25), x = -40 * s + u * (W + 80 * s) + (i % 3) * 16 * s, y = hy * (0.32 + (i % 3) * 0.04) + Math.sin(u * 9 + i) * 10 * s + (i >> 1) * 7 * s;
      const fl = Math.sin(t * 9 + i * 1.7) * 4 * s, b = 7 * s;
      c.beginPath(); c.moveTo(x - b, y - fl); c.quadraticCurveTo(x - b * 0.4, y - fl * 0.2 - 2 * s, x, y); c.quadraticCurveTo(x + b * 0.4, y - fl * 0.2 - 2 * s, x + b, y - fl); c.stroke();
    }
    // đồ phơi bay
    let gi = 0;
    L.lines.forEach(([a, b, y0, sag]) => {
      const n = Math.max(2, Math.floor((b - a) / (44 * s)));
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n, x = lerp(a, b, u), y = y0 + sag * 4 * u * (1 - u) * 2 * 0.5 + 2 * s;
        const [kind, col] = CLOTHES[(gi++) % CLOTHES.length];
        const w = (kind === 'pants' ? 22 : 26) * s * (P ? 1.1 : 1);
        c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.8 + k * 1.3) * 0.12 + 0.06); c.transform(1, 0, Math.sin(t * 2.3 + k) * 0.12, 1, 0, 0);
        garment(kind, col, w, s); c.restore();
      }
    });
  }

  /* ================================================================== 4. LỚP HỌC */
  function tree(x, y, w, s) {
    const cols = ['#2f7a3a', '#3f9a4a', '#5ab85a', '#8ad86a'];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) {
      const a = rnd(i, 101 + k), b = rnd(i, 111 + k);
      ell(x + (a - 0.5) * w * (1 - k * 0.15) - k * w * 0.04, y + (b - 0.5) * w * 0.7 - k * w * 0.05, w * (0.16 - k * 0.02), w * (0.13 - k * 0.02), cols[k]);
    }
    for (let i = 0; i < 18; i++) ell(x + (rnd(i, 121) - 0.5) * w, y + (rnd(i, 122) - 0.5) * w * 0.6, w * 0.02, w * 0.02, '#ff4a2a');
  }
  function windowSchool(x, y, w, h, s) {
    shadow(x + w / 2, y + h + 16 * s, w * 0.6, 5 * s, 0.25);
    box(x - 6 * s, y - 6 * s, w + 12 * s, h + 12 * s, 3 * s, '#8a5428', INK, OL);
    wood(x - 6 * s, y - 6 * s, w + 12 * s, h + 12 * s, 6 * s, ['#a8703a', '#94602e', '#b07a42'], true, 901, s);
    rr(x - 6 * s, y - 6 * s, w + 12 * s, h + 12 * s, 3 * s); c.strokeStyle = INK; c.lineWidth = OL; c.stroke();
    clip(() => rr(x, y, w, h, 2 * s), () => {
      c.fillStyle = lin(0, y, 0, y + h, ['#8ad0ff', '#d8f0ff', '#fffbe0']); c.fillRect(x, y, w, h);
      tree(x + w * 0.35, y + h * 0.35, w * 1.1, s); tree(x + w * 1.0, y + h * 0.25, w * 0.9, s);
      c.fillStyle = '#c8b090'; c.fillRect(x, y + h * 0.85, w, h * 0.15);
      add(() => glow(x + w * 0.1, y, w, '#fffbe0', 0.5));
      sheen(x, y, w, h, 0.12);
    });
    // chậu cây trên bậu cửa
    const px = x + w * 0.78, pb = y + h + 4 * s;
    leafCluster(px, pb - 16 * s, 14 * s, 14, 911, ['#2f7a3a', '#3f9a4a', '#5ab85a'], s);
    box(px - 7 * s, pb - 10 * s, 14 * s, 10 * s, 2 * s, '#c86a3a', INK, OL * 0.6);
    // song sắt xanh
    c.strokeStyle = '#2f6a5a'; c.lineWidth = 2.4 * s;
    c.beginPath(); for (let k = 1; k < 6; k++) { c.moveTo(x + w * k / 6, y); c.lineTo(x + w * k / 6, y + h); } c.moveTo(x, y + h * 0.5); c.lineTo(x + w, y + h * 0.5); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 0.8 * s; c.beginPath(); for (let k = 1; k < 6; k++) { c.moveTo(x + w * k / 6 - 0.8 * s, y); c.lineTo(x + w * k / 6 - 0.8 * s, y + h); } c.stroke();
    // cánh cửa chớp mở
    for (const sx of [x - 6 * s - w * 0.26, x + w + 6 * s]) {
      box(sx, y - 4 * s, w * 0.26, h + 8 * s, 2 * s, lin(sx, 0, sx + w * 0.26, 0, ['#4a9a7a', '#2f6a5a']), INK, OL);
      for (let r = 1; r < 12; r++) line(sx + 3 * s, y + h * r / 12, sx + w * 0.26 - 3 * s, y + h * r / 12, 'rgba(0,0,0,0.3)', 1 * s);
    }
    box(x - 10 * s, y + h + 4 * s, w + 20 * s, 6 * s, s, '#c88a4a', INK, OL);
  }
  function chalk(s0, x, y, px, o) { txt(s0, x, y, px, 'rgba(244,244,232,0.92)', Object.assign({ w: 700 }, o || {})); }
  // bàn học 2 chỗ nhìn từ sau lưng: mặt gỗ, ngăn bàn có sách, khung sắt sơn xanh, ghế băng phía trước
  function desk(cx, ty, w, s, items, seed) {
    seed = seed || 0;
    const d = w * 0.17, fh = w * 0.2, x0 = cx - w / 2, legC = ['#3f8a6a', '#24584a'];
    // bóng tiếp đất
    shadow(cx, ty + d + fh * 2.05, w * 0.55, w * 0.05, 0.45);
    // chân khung sắt
    for (const dx of [0.06, 0.94]) {
      const lx = x0 + w * dx;
      box(lx - w * 0.018, ty + d * 0.6, w * 0.036, fh * 2.1, w * 0.01, lin(lx - w * 0.02, 0, lx + w * 0.02, 0, legC), INK, OL * 0.7);
      box(lx - w * 0.05, ty + d + fh * 1.98, w * 0.1, w * 0.02, w * 0.01, legC[1], INK, OL * 0.6);
    }
    line(x0 + w * 0.06, ty + d + fh * 1.6, x0 + w * 0.94, ty + d + fh * 1.6, legC[1], w * 0.014);
    // ngăn bàn (hộp tối) + sách vở bên trong
    box(x0 + w * 0.04, ty + d, w * 0.92, fh, w * 0.01, '#2a1608', INK, OL);
    for (let k = 0; k < 14; k++) {
      const bx = x0 + w * (0.08 + k * 0.06), bh = fh * (0.45 + rnd(k, 801 + seed) * 0.4);
      if (rnd(k, 802 + seed) > 0.8) continue;
      box(bx, ty + d + fh - bh - 2 * s, w * 0.045, bh, w * 0.005, ['#e8302a', '#2a7ae0', '#f0c030', '#3aa05a', '#f4f0e8', '#a84ac0'][Math.floor(rnd(k, 803 + seed) * 6)], 'rgba(0,0,0,0.5)', 0.6 * s);
    }
    ao(x0 + w * 0.04, ty + d, w * 0.92, fh * 0.5, 'down', 0.6);
    // mặt bàn: gỗ dán sáng + cạnh dày
    const top = () => poly([x0 + w * 0.025, ty, x0 + w * 0.975, ty, x0 + w, ty + d, x0, ty + d]);
    top(); c.fillStyle = '#d8a46a'; c.fill();
    c.save(); top(); c.clip(); wood(x0, ty, w, d, d * 0.34, ['#e0ac72', '#d8a066', '#e6b47c'], false, 811 + seed, s, 'rgba(110,50,10,0.22)');
    c.fillStyle = lin(x0, 0, x0 + w, 0, ['rgba(255,240,200,0.18)', 'rgba(0,0,0,0)', 'rgba(60,20,0,0.15)']); c.fillRect(x0, ty, w, d);
    scratches(x0, ty, w, d, 10, 0.6 * s, 821 + seed, 'rgba(255,240,210,0.35)', 'rgba(80,30,0,0.25)');
    c.restore(); top(); c.strokeStyle = INK; c.lineWidth = OL; c.lineJoin = 'round'; c.stroke();
    box(x0, ty + d, w, w * 0.025, w * 0.008, lin(0, ty + d, 0, ty + d + w * 0.025, ['#a8703a', '#6a4018']), INK, OL);
    // ghế băng phía trước (gần người xem)
    const by = ty + d + fh * 1.25;
    for (const dx of [0.1, 0.9]) box(x0 + w * dx - w * 0.015, by + w * 0.04, w * 0.03, fh * 1.4, w * 0.008, legC[0], INK, OL * 0.7);
    box(x0 + w * 0.04, by, w * 0.92, w * 0.05, w * 0.012, '#c88a4a', INK, OL);
    wood(x0 + w * 0.04, by, w * 0.92, w * 0.035, w * 0.036, ['#d09656', '#c88a4a'], false, 831 + seed, s, 'rgba(90,40,0,0.25)');
    box(x0 + w * 0.04, by + w * 0.035, w * 0.92, w * 0.017, w * 0.005, '#8a5428');
    if (!items) return;
    // vở mở, bút chì, thước, hộp bút, chai nước, khăn quàng đỏ
    const bx = cx - w * 0.28, bby = ty + d * 0.5;
    shadow(bx + 2 * s, bby + d * 0.32, w * 0.15, d * 0.08, 0.3);
    poly([bx - w * 0.14, bby - d * 0.35, bx, bby - d * 0.3, bx + w * 0.14, bby - d * 0.35, bx + w * 0.15, bby + d * 0.3, bx, bby + d * 0.36, bx - w * 0.15, bby + d * 0.3]); fs('#fdfaf0', INK, OL * 0.6);
    line(bx, bby - d * 0.3, bx, bby + d * 0.36, 'rgba(0,0,0,0.25)', 0.8 * s);
    for (let k = 0; k < 4; k++) { line(bx - w * 0.12, bby - d * 0.15 + k * d * 0.12, bx - w * 0.02, bby - d * 0.13 + k * d * 0.12, 'rgba(60,90,200,0.5)', 0.7 * s); line(bx + w * 0.02, bby - d * 0.13 + k * d * 0.12, bx + w * 0.12, bby - d * 0.15 + k * d * 0.12, 'rgba(60,90,200,0.5)', 0.7 * s); }
    c.save(); c.translate(cx + w * 0.02, ty + d * 0.55); c.rotate(-0.18); box(-w * 0.09, -1.6 * s, w * 0.18, 3.2 * s, s, '#ffd84a', INK, OL * 0.5); poly([w * 0.09, -1.6 * s, w * 0.11, 0, w * 0.09, 1.6 * s]); fs('#2a2a2a'); c.restore();
    c.save(); c.translate(cx + w * 0.16, ty + d * 0.3); c.rotate(0.06); box(-w * 0.12, -2.2 * s, w * 0.24, 4.4 * s, s, 'rgba(200,240,255,0.75)', INK, OL * 0.5); for (let k = 0; k < 12; k++) line(-w * 0.11 + k * w * 0.02, -2.2 * s, -w * 0.11 + k * w * 0.02, -2.2 * s + (k % 5 ? 1.5 : 2.6) * s, '#2a4a6a', 0.5 * s); c.restore();
    box(cx - w * 0.06, ty + d * 0.12, w * 0.13, d * 0.2, d * 0.08, lin(0, ty, 0, ty + d * 0.3, ['#ff8ac0', '#c84a8a']), INK, OL * 0.5);
    const bwx = cx + w * 0.42, bwy = ty + d * 0.6;
    shadow(bwx, bwy, w * 0.03, d * 0.06, 0.4);
    box(bwx - w * 0.018, bwy - d * 1.1, w * 0.036, d * 1.1, w * 0.012, lin(bwx - w * 0.02, 0, bwx + w * 0.02, 0, ['rgba(200,235,255,0.75)', 'rgba(120,180,230,0.6)']), INK, OL * 0.5);
    box(bwx - w * 0.012, bwy - d * 1.25, w * 0.024, d * 0.16, w * 0.004, '#2a7ae0', INK, OL * 0.4);
    line(bwx - w * 0.008, bwy - d * 0.95, bwx - w * 0.008, bwy - d * 0.2, 'rgba(255,255,255,0.8)', 0.9 * s);
    const kx = cx + w * 0.3, ky = ty + d * 0.55, kw = w * 0.09;
    poly([kx - kw, ky - d * 0.18, kx + kw * 0.9, ky - d * 0.25, kx + kw * 1.1, ky + d * 0.1, kx - kw * 0.9, ky + d * 0.2]); fs(lin(0, ky - d * 0.25, 0, ky + d * 0.2, ['#ff5a3a', '#d8231a']), INK, OL * 0.7);
    c.beginPath(); c.moveTo(kx - kw * 0.2, ty + d); c.quadraticCurveTo(kx - kw * 0.05, ty + d + fh * 0.5, kx - kw * 0.5, ty + d + fh * 1.1); c.lineTo(kx + kw * 0.2, ty + d + fh * 0.95); c.quadraticCurveTo(kx + kw * 0.25, ty + d + fh * 0.4, kx + kw * 0.35, ty + d); c.closePath();
    fs(lin(kx - kw, 0, kx + kw, 0, ['#e8302a', '#a8160e']), INK, OL * 0.7);
    line(kx - kw * 0.8, ky - d * 0.08, kx + kw * 0.8, ky - d * 0.14, 'rgba(255,220,200,0.5)', 0.9 * s);
    // cặp sách treo móc bên hông bàn
    const sbx = x0 - w * 0.02, sby = ty + d + fh * 0.2, sbw = w * 0.13;
    c.beginPath(); c.moveTo(sbx + sbw * 0.25, sby); c.quadraticCurveTo(sbx + sbw * 0.5, sby - sbw * 0.35, sbx + sbw * 0.75, sby); c.strokeStyle = INK; c.lineWidth = 3 * s; c.stroke(); c.strokeStyle = '#1a3a8a'; c.lineWidth = 1.8 * s; c.stroke();
    box(sbx, sby, sbw, sbw * 1.15, sbw * 0.2, lin(sbx, 0, sbx + sbw, 0, ['#4a8aff', '#1a4ab0']), INK, OL);
    box(sbx + sbw * 0.12, sby + sbw * 0.55, sbw * 0.76, sbw * 0.45, sbw * 0.12, '#2a5ad0', INK, OL * 0.6);
    ell(sbx + sbw * 0.5, sby + sbw * 0.3, sbw * 0.12, sbw * 0.12, '#ffd84a', INK, OL * 0.5);
    line(sbx + sbw * 0.15, sby + sbw * 0.15, sbx + sbw * 0.15, sby + sbw * 0.9, 'rgba(255,255,255,0.35)', 1.2 * s);
  }
  function bookshelf(x, y, w, h, s) {
    shadow(x + w / 2, y + h, w * 0.6, 6 * s, 0.4);
    box(x, y, w, h, 2 * s, '#8a5428', INK, OL);
    wood(x, y, w, h, w * 0.25, ['#9a6030', '#8a5428', '#a06a36'], true, 841, s);
    const n = 3, ih = (h - 8 * s) / n;
    for (let r = 0; r < n; r++) {
      const ry = y + 4 * s + r * ih;
      box(x + 4 * s, ry, w - 8 * s, ih - 4 * s, s, '#3a2010');
      ao(x + 4 * s, ry, w - 8 * s, ih * 0.4, 'down', 0.5);
      let bx = x + 6 * s;
      for (let k = 0; bx < x + w - 10 * s; k++) {
        const bw = (5 + rnd(k + r * 20, 851) * 5) * s, bh = (ih - 6 * s) * (0.6 + rnd(k + r * 20, 852) * 0.35), tilt = rnd(k + r * 20, 853) > 0.85;
        const col = ['#e8302a', '#2a7ae0', '#f0c030', '#3aa05a', '#f4f0e8', '#a84ac0', '#ff8a3a'][Math.floor(rnd(k + r * 20, 854) * 7)];
        c.save(); c.translate(bx, ry + ih - 4 * s); if (tilt) c.rotate(0.25); box(0, -bh, bw, bh, 0.8 * s, col, 'rgba(0,0,0,0.55)', 0.6 * s); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(bw * 0.15, -bh * 0.8, bw * 0.7, 1 * s); c.restore();
        bx += bw + (tilt ? 4 : 0.5) * s;
      }
      box(x + 2 * s, ry + ih - 4 * s, w - 4 * s, 4 * s, s, '#a06a36', INK, OL * 0.6);
    }
    box(x - 3 * s, y - 6 * s, w + 6 * s, 7 * s, 2 * s, '#a06a36', INK, OL);
    plush(x + w * 0.75, y - 5 * s, 18 * s, s, 1);
    box(x + w * 0.06, y - 17 * s, w * 0.5, 12 * s, 2 * s, '#fffaf0', INK, OL * 0.6);
    txt('TỦ SÁCH LỚP', x + w * 0.31, y - 10.6 * s, 7 * s, '#c8231a', { w: 800, maxW: w * 0.46 });
  }
  function schoolSpeaker(x, y, r, s) { // loa phát thanh trường
    line(x, y - r * 0.6, x + r * 0.9, y - r * 1.4, '#5a5a5a', 2 * s);
    c.save(); c.translate(x, y); c.rotate(-0.35);
    poly([-r * 0.3, -r * 0.25, r * 0.6, -r * 0.7, r * 0.6, r * 0.7, -r * 0.3, r * 0.25]); fs(lin(0, -r * 0.7, 0, r * 0.7, ['#e8ecf0', '#9aa0aa', '#6a707a']), INK, OL);
    ell(r * 0.6, 0, r * 0.18, r * 0.7, '#3a3e48', INK, OL * 0.8);
    box(-r * 0.6, -r * 0.2, r * 0.32, r * 0.4, r * 0.06, '#c8ccd4', INK, OL * 0.8);
    c.restore();
  }
  function lopHocBg(L) {
    const { W, H, P, s } = L; INK = '#22160e'; OL = Math.max(0.6, 1.4 * s);
    const fy = P ? H * 0.82 : H * 0.79, dy = fy - (P ? 46 : 56) * s;
    L.fy = fy;
    // tường vôi vàng: loang, ố, vữa bong, nứt
    c.fillStyle = lin(0, 0, 0, dy, ['#f6e8bc', '#efd99c']); c.fillRect(0, 0, W, dy);
    mottle(0, 0, W, dy, 0.18, s * 1.4); grain(0, 0, W, dy, 0.35, s);
    stains(0, 0, W, dy, P ? 6 : 10, '#a07830', 0.12, 861);
    drips(0, 0, W, dy * 0.25, P ? 6 : 10, 10 * s, '#a07830', 0.12, 862);
    for (let k = 0; k < (P ? 3 : 5); k++) { // mảng vữa bong
      const px = W * rnd(k, 863), py = dy * (0.15 + rnd(k, 864) * 0.75), pr = (10 + rnd(k, 865) * 16) * s;
      c.beginPath(); for (let q = 0; q <= 9; q++) { const a = q / 9 * TAU, rr0 = pr * (0.6 + rnd(q + k * 10, 866) * 0.5); q ? c.lineTo(px + Math.cos(a) * rr0, py + Math.sin(a) * rr0 * 0.6) : c.moveTo(px + Math.cos(a) * rr0, py + Math.sin(a) * rr0 * 0.6); } c.closePath();
      c.save(); c.translate(1.5 * s, 2 * s); c.fillStyle = 'rgba(120,80,30,0.18)'; c.fill(); c.restore();
      fs('#f6e8c2', 'rgba(140,100,40,0.35)', 0.7 * s);
      c.save(); c.clip(); grain(px - pr, py - pr, pr * 2, pr * 2, 0.4, s); c.restore();
    }
    crack(W * 0.95, dy * 0.3, 70 * s, 1.9, 'rgba(110,80,40,0.55)', 1 * s, 867); crack(W * 0.02, dy * 0.7, 50 * s, -0.3, 'rgba(110,80,40,0.55)', 1 * s, 868);
    // chân tường sơn xanh: vết giày, tróc
    c.fillStyle = lin(0, dy, 0, fy, ['#5fa088', '#3f7a64']); c.fillRect(0, dy, W, fy - dy);
    mottle(0, dy, W, fy - dy, 0.3, s); grain(0, dy, W, fy - dy, 0.45, s);
    for (let k = 0; k < (P ? 8 : 14); k++) { c.save(); c.translate(W * rnd(k, 871), dy + (fy - dy) * (0.5 + rnd(k, 872) * 0.4)); c.rotate(rnd(k, 873) - 0.5); ell(0, 0, (6 + rnd(k, 874) * 10) * s, (1.5 + rnd(k, 875) * 2) * s, 'rgba(20,30,25,0.3)'); c.restore(); }
    for (let k = 0; k < 4; k++) { const qx = W * rnd(k, 876), qy = dy + (fy - dy) * (0.2 + rnd(k, 877) * 0.6), qr = (2 + rnd(k, 878) * 3) * s; poly([qx - qr, qy, qx - qr * 0.2, qy - qr * 0.7, qx + qr * 1.2, qy - qr * 0.3, qx + qr * 0.6, qy + qr * 0.6]); fs('#cfe0c8', 'rgba(30,60,50,0.4)', 0.6 * s); }
    ao(0, dy + 3 * s, W, 12 * s, 'down', 0.3);
    box(-4, dy - 3 * s, W + 8, 5 * s, 0, '#2f6a54', INK, OL * 0.7);
    // sàn gạch bông: hoạ tiết từng viên
    const flo = floorGrid(W, fy, H + 2, W * 0.5, fy - 220 * s, 18, 6, '#ddc8a2', '#cbb38c', 'rgba(110,80,50,0.4)', 1 * s);
    for (let j = 0; j < flo.ys.length - 1; j++) for (let i = 0; i < flo.xs.length - 1; i++) {
      const ym = (flo.ys[j] + flo.ys[j + 1]) / 2, xm = flo.X((flo.xs[i] + flo.xs[i + 1]) / 2, ym), ry = (flo.ys[j + 1] - flo.ys[j]) * 0.3, rx = (flo.X(flo.xs[i + 1], ym) - flo.X(flo.xs[i], ym)) * 0.3;
      if (xm < -rx || xm > W + rx) continue;
      c.beginPath(); c.moveTo(xm, ym - ry); c.lineTo(xm + rx, ym); c.lineTo(xm, ym + ry); c.lineTo(xm - rx, ym); c.closePath(); c.fillStyle = (i + j) % 2 ? '#b8503a' : '#3f7a64'; c.globalAlpha = 0.55; c.fill();
      c.beginPath(); c.ellipse(xm, ym, rx * 0.35, ry * 0.35, 0, 0, TAU); c.fillStyle = '#f4e8c8'; c.fill(); c.globalAlpha = 1;
    }
    grain(0, fy, W, H - fy, 0.4, s); mottle(0, fy, W, H - fy, 0.25, s);
    ao(0, fy, W, 30 * s, 'down', 0.4, '#3a2410');
    line(0, fy, W, fy, INK, OL);
    // khẩu hiệu
    const bnW = P ? W * 0.9 : Math.min(W * 0.46, 520 * s), bnH = 26 * s, bnX = W / 2 - bnW / 2, bnY = P ? H * 0.028 : H * 0.035;
    shadow(W / 2, bnY + bnH + 3 * s, bnW * 0.5, 4 * s, 0.25);
    box(bnX, bnY, bnW, bnH, 2 * s, lin(0, bnY, 0, bnY + bnH, ['#e8302a', '#a8160e']), INK, OL);
    for (let k = 1; k < 8; k++) line(bnX + bnW * k / 8, bnY + 2 * s, bnX + bnW * k / 8 + 3 * s, bnY + bnH - 2 * s, 'rgba(0,0,0,0.12)', 1 * s);
    txt('TIÊN HỌC LỄ – HẬU HỌC VĂN', W / 2, bnY + bnH * 0.54, bnH * 0.62, '#ffe05a', { maxW: bnW * 0.92, shadow: 'rgba(80,0,0,0.6)' });
    // cửa sổ + bảng đen
    let wX, wY, wW, wH, bX, bY, bW, bH;
    if (P) { wX = W * 0.07; wY = bnY + bnH + 22 * s; wW = W * 0.22; wH = H * 0.15; bX = W * 0.38; bY = bnY + bnH + 12 * s; bW = W * 0.58; bH = H * 0.17; }
    else { wX = W * 0.05; wY = H * 0.17; wW = W * 0.15; wH = H * 0.36; bX = W * 0.27; bY = bnY + bnH + 14 * s; bW = W * 0.46; bH = H * 0.42; }
    windowSchool(wX, wY, wW, wH, s);
    L.win = { x: wX, y: wY, w: wW, h: wH };
    // bảng: khung gỗ thớ + mặt bảng vết lau phấn
    shadow(bX + bW / 2, bY + bH + 14 * s, bW * 0.55, 6 * s, 0.3);
    box(bX - 8 * s, bY - 8 * s, bW + 16 * s, bH + 16 * s, 3 * s, '#9a6430', INK, OL);
    wood(bX - 8 * s, bY - 8 * s, bW + 16 * s, bH + 16 * s, 8 * s, ['#a8703a', '#9a6430', '#b07a42'], false, 881, s);
    rr(bX - 8 * s, bY - 8 * s, bW + 16 * s, bH + 16 * s, 3 * s); c.strokeStyle = INK; c.lineWidth = OL; c.stroke();
    box(bX, bY, bW, bH, 2 * s, lin(bX, bY, bX + bW, bY + bH, ['#2f5a46', '#234a3a', '#1c3e30']), INK, OL);
    clip(() => rr(bX, bY, bW, bH, 2 * s), () => {
      mottle(bX, bY, bW, bH, 0.35, s);
      for (let i = 0; i < 14; i++) { const x = bX + bW * rnd(i, 141), y = bY + bH * rnd(i, 142), r = (30 + rnd(i, 143) * 60) * s; c.beginPath(); c.arc(x, y + r * 0.6, r, Math.PI * 1.15, Math.PI * 1.85); c.strokeStyle = 'rgba(230,240,230,0.06)'; c.lineWidth = (8 + rnd(i, 144) * 10) * s; c.stroke(); }
      grain(bX, bY, bW, bH, 0.4, s);
      const cs = Math.min(bW, bH * 2.1) / 260;
      chalk('Thứ Hai, ngày 14 tháng 11', bX + 10 * s, bY + 13 * cs, 11 * cs, { align: 'left', maxW: bW * 0.6 });
      chalk('Lớp 6A', bX + bW - 10 * s, bY + 13 * cs, 11 * cs, { align: 'right' });
      chalk('CỜ CARO', bX + bW * 0.5, bY + bH * 0.36, 28 * cs, { w: 800, maxW: bW * 0.5 });
      c.beginPath(); for (let k = 0; k <= 30; k++) { const x = bX + bW * (0.3 + 0.4 * k / 30), y = bY + bH * 0.36 + 16 * cs + Math.sin(k * 0.9) * 1.5 * s; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = 'rgba(244,244,232,0.8)'; c.lineWidth = 1.6 * s; c.stroke();
      chalk('• 5 quân liền nhau là thắng', bX + 12 * s, bY + bH * (P ? 0.7 : 0.6), 11 * cs, { align: 'left', maxW: bW * 0.55 });
      chalk('• Không đi lại nước!', bX + 12 * s, bY + bH * (P ? 0.86 : 0.72), 11 * cs, { align: 'left', maxW: bW * 0.55 });
      const gx = bX + bW * 0.72, gy = bY + bH * (P ? 0.62 : 0.55), gs = Math.min(bW * 0.22, bH * 0.36), g = gs / 4;
      c.strokeStyle = 'rgba(244,244,232,0.65)'; c.lineWidth = 1.1 * s; c.beginPath();
      for (let k = 0; k <= 4; k++) { c.moveTo(gx + k * g, gy); c.lineTo(gx + k * g, gy + gs); c.moveTo(gx, gy + k * g); c.lineTo(gx + gs, gy + k * g); } c.stroke();
      [[0, 0], [1, 1], [2, 2]].forEach(([a, b]) => { c.strokeStyle = 'rgba(255,170,170,0.9)'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(gx + a * g + g * 0.25, gy + b * g + g * 0.25); c.lineTo(gx + a * g + g * 0.75, gy + b * g + g * 0.75); c.moveTo(gx + a * g + g * 0.75, gy + b * g + g * 0.25); c.lineTo(gx + a * g + g * 0.25, gy + b * g + g * 0.75); c.stroke(); });
      [[2, 0], [3, 1]].forEach(([a, b]) => { c.strokeStyle = 'rgba(170,220,255,0.9)'; c.beginPath(); c.arc(gx + a * g + g / 2, gy + b * g + g / 2, g * 0.28, 0, TAU); c.stroke(); });
      c.fillStyle = 'rgba(255,255,255,0.05)'; poly([bX + bW * 0.05, bY, bX + bW * 0.25, bY, bX + bW * 0.12, bY + bH, bX - bW * 0.08, bY + bH]); c.fill();
    });
    // máng phấn + phấn + giẻ lau
    box(bX - 4 * s, bY + bH + 6 * s, bW + 8 * s, 6 * s, s, '#8a5a2a', INK, OL * 0.8);
    c.fillStyle = 'rgba(240,240,230,0.35)'; c.fillRect(bX, bY + bH + 6 * s, bW, 1.6 * s);
    box(bX + bW * 0.1, bY + bH + 3 * s, 12 * s, 4 * s, s, '#ffffff', INK, OL * 0.4); box(bX + bW * 0.13, bY + bH + 3.5 * s, 10 * s, 3.5 * s, s, '#ffd0e0', INK, OL * 0.4);
    box(bX + bW * 0.78, bY + bH, 26 * s, 8 * s, 2 * s, '#3a3a5a', INK, OL * 0.6); c.fillStyle = '#d8c8a0'; c.fillRect(bX + bW * 0.78 + 1 * s, bY + bH + 5 * s, 24 * s, 3 * s);
    // đồng hồ + thời khoá biểu + loa trường
    const ck = P ? { x: W * 0.15, y: wY + wH + 46 * s, r: 18 * s } : { x: W * 0.84, y: H * 0.13, r: 22 * s };
    L.clock = ck;
    shadow(ck.x + 3 * s, ck.y + 4 * s, ck.r * 1.05, ck.r, 0.25);
    ell(ck.x, ck.y, ck.r, ck.r, '#e8302a', INK, OL); ell(ck.x, ck.y, ck.r * 0.84, ck.r * 0.84, '#fffcf2', INK, OL * 0.6);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; line(ck.x + Math.cos(a) * ck.r * 0.66, ck.y + Math.sin(a) * ck.r * 0.66, ck.x + Math.cos(a) * ck.r * 0.76, ck.y + Math.sin(a) * ck.r * 0.76, '#2a2a2a', (k % 3 ? 0.8 : 1.6) * s); }
    c.save(); c.beginPath(); c.arc(ck.x, ck.y, ck.r * 0.84, 0, TAU); c.clip(); sheen(ck.x - ck.r, ck.y - ck.r, ck.r * 2, ck.r * 2, 0.18); c.restore();
    if (!P) {
      const tx = W * 0.79, ty = H * 0.25, tw = W * 0.1, th = tw * 1.25;
      shadow(tx + tw / 2 + 3 * s, ty + th, tw * 0.5, 4 * s, 0.25);
      box(tx, ty, tw, th, 2 * s, '#fffcf0', INK, OL);
      box(tx, ty, tw, th * 0.16, 2 * s, '#2a7ae0', INK, OL * 0.7);
      txt('THỜI KHOÁ BIỂU', tx + tw / 2, ty + th * 0.085, th * 0.08, '#fff', { maxW: tw * 0.9 });
      for (let r = 0; r < 6; r++) for (let k = 0; k < 3; k++) box(tx + tw * (0.06 + k * 0.31), ty + th * (0.22 + r * 0.12), tw * 0.27, th * 0.09, s, ['#ffe08a', '#bfe0ff', '#ffd0d8', '#d8f0c0'][(r + k) % 4]);
      grain(tx, ty, tw, th, 0.4, s);
      ell(tx + tw / 2, ty + 2 * s, 2 * s, 2 * s, '#2a7ae0', INK, OL * 0.5);
      schoolSpeaker(W * 0.935, H * 0.12, 24 * s, s);
      bookshelf(W * 0.035, H * 0.575, W * 0.16, fy - H * 0.575, s);
    } else schoolSpeaker(W * 0.36, wY + wH + 34 * s, 17 * s, s);
    // quạt treo tường (giá đỡ)
    L.fan = P ? { x: W * 0.88, y: wY + wH + 64 * s, r: 30 * s } : { x: W * 0.9, y: H * 0.5, r: Math.min(42 * s, W * 0.045) };
    shadow(L.fan.x + 6 * s, L.fan.y + L.fan.r * 1.8, L.fan.r * 0.7, 4 * s, 0.2);
    box(L.fan.x - 6 * s, L.fan.y + L.fan.r * 0.8, 12 * s, L.fan.r * 0.9, 3 * s, lin(L.fan.x - 6 * s, 0, L.fan.x + 6 * s, 0, ['#f4f4ec', '#b8b8b0']), INK, OL);
    box(L.fan.x - 10 * s, L.fan.y + L.fan.r * 1.6, 20 * s, 8 * s, 2 * s, '#c8c8c0', INK, OL);
    // tia nắng xiên từ cửa sổ: nguồn sáng chính
    const w0 = L.win;
    add(() => {
      for (let k = 0; k < 3; k++) {
        const x0 = w0.x + w0.w * (0.1 + k * 0.3), x1 = x0 + w0.w * 0.22, len = P ? H * 0.55 : W * 0.55;
        c.fillStyle = lin(x0, w0.y, x0 + len * 0.6, w0.y + len * 0.8, ['rgba(255,240,190,0.22)', 'rgba(255,240,190,0)']);
        poly([x0, w0.y + w0.h * 0.1, x1, w0.y + w0.h * 0.05, x1 + len * 0.62, w0.y + len * 0.85, x0 + len * 0.5, w0.y + len * 0.9]); c.fill();
      }
      c.fillStyle = 'rgba(255,230,160,0.2)';
      poly([w0.x + w0.w * 0.6, fy + 6 * s, w0.x + w0.w * 1.9, fy + 6 * s, w0.x + w0.w * 2.4, fy + 40 * s, w0.x + w0.w * 1.1, fy + 40 * s]); c.fill();
    });
    // bàn học: dãy sau nhỏ, dãy trước lớn — chừa lối đi giữa
    if (P) {
      desk(W * 0.26, H * 0.838, W * 0.4, s, false, 1); desk(W * 0.74, H * 0.838, W * 0.4, s, false, 2);
      desk(W * 0.24, H * 0.905, W * 0.5, s, true, 3); desk(W * 0.79, H * 0.905, W * 0.5, s, false, 4);
    } else {
      desk(W * 0.12, H * 0.81, W * 0.2, s, false, 1); desk(W * 0.88, H * 0.81, W * 0.2, s, false, 2);
      desk(W * 0.135, H * 0.885, W * 0.26, s, true, 3); desk(W * 0.865, H * 0.885, W * 0.26, s, false, 4);
    }
    calm(L, P ? 0.28 : 0.22);
    // tiền cảnh mờ: chậu trầu bà treo góc trên trái
    fgBlur(0, 0, W * (P ? 0.3 : 0.16), H * (P ? 0.14 : 0.3), 3 * s, () => {
      const px = W * (P ? 0.06 : 0.04), py = H * (P ? 0.03 : 0.07), pr = P ? W * 0.12 : W * 0.06;
      line(px, 0, px, py, '#3a2a1a', 2 * s);
      leafCluster(px, py + pr * 0.4, pr, 40, 891, ['#1f4a24', '#2f6a30', '#3a7a3a'], s);
      for (let k = 0; k < 6; k++) { const vx = px + (rnd(k, 892) - 0.5) * pr * 1.4; c.beginPath(); c.moveTo(vx, py + pr * 0.5); c.quadraticCurveTo(vx + pr * 0.2, py + pr * 1.5, vx - pr * 0.1, py + pr * (1.6 + rnd(k, 893) * 1.6)); c.strokeStyle = '#2f6a30'; c.lineWidth = 2 * s; c.stroke(); }
      box(px - pr * 0.3, py - pr * 0.1, pr * 0.6, pr * 0.35, pr * 0.1, '#4a2410');
    });
  }
  function wallFan(x, y, R, t, s) {
    const osc = Math.sin(t * 0.7) * 0.55, sx = Math.cos(osc) * 0.85 + 0.15;
    // thân motor
    box(x - R * 0.25 - osc * R * 0.4, y - R * 0.2, R * 0.5, R * 0.5, R * 0.15, '#d8d8d0', INK, OL);
    c.save(); c.translate(x + osc * R * 0.25, y); c.scale(sx, 1);
    ell(0, 0, R, R, 'rgba(200,220,240,0.15)', INK, OL * 1.2);
    for (let k = 0; k < 3; k++) {
      for (let g = 1; g >= 0; g--) {
        const a = t * 14 + k * TAU / 3 - g * 0.3;
        c.save(); c.rotate(a); c.beginPath(); c.ellipse(R * 0.48, 0, R * 0.42, R * 0.22, 0, 0, TAU); c.fillStyle = g ? 'rgba(80,160,230,0.25)' : '#5ab0f0'; c.fill(); if (!g) { c.strokeStyle = '#1a4a8a'; c.lineWidth = OL * 0.6; c.stroke(); } c.restore();
      }
    }
    // lồng quạt
    c.strokeStyle = 'rgba(60,60,70,0.7)'; c.lineWidth = 0.8 * s; c.beginPath();
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; c.moveTo(Math.cos(a) * R * 0.18, Math.sin(a) * R * 0.18); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.stroke();
    c.beginPath(); c.arc(0, 0, R * 0.6, 0, TAU); c.stroke();
    ell(0, 0, R * 0.2, R * 0.2, '#e8e8e0', INK, OL);
    ell(0, 0, R, R, null, '#c8c8c0', 2 * s);
    c.restore();
  }
  function lopHocFx(L, t) {
    const { s } = L;
    wallFan(L.fan.x, L.fan.y, L.fan.r, t, s);
    // kim giây
    const ck = L.clock, sec = t % 60, mn = 42 + sec / 60;
    line(ck.x, ck.y, ck.x + Math.cos(mn / 60 * TAU - Math.PI / 2) * ck.r * 0.66, ck.y + Math.sin(mn / 60 * TAU - Math.PI / 2) * ck.r * 0.66, '#2a2a2a', 1.4 * s);
    line(ck.x, ck.y, ck.x + Math.cos((9.7) / 12 * TAU - Math.PI / 2) * ck.r * 0.45, ck.y + Math.sin(9.7 / 12 * TAU - Math.PI / 2) * ck.r * 0.45, '#2a2a2a', 2 * s);
    const a = Math.floor(sec) / 60 * TAU - Math.PI / 2;
    line(ck.x, ck.y, ck.x + Math.cos(a) * ck.r * 0.74, ck.y + Math.sin(a) * ck.r * 0.74, '#e8302a', 0.8 * s);
    ell(ck.x, ck.y, 1.6 * s, 1.6 * s, '#2a2a2a');
    // bụi bay trong nắng
    const w = L.win, len = L.P ? L.H * 0.5 : L.W * 0.5;
    c.fillStyle = 'rgba(255,248,220,0.8)';
    for (let i = 0; i < 28; i++) {
      const u = mod(rnd(i, 151) + t * 0.012 * (0.5 + rnd(i, 152)), 1), v = rnd(i, 153);
      const x = w.x + w.w * (0.2 + v * 0.6) + len * 0.55 * u + Math.sin(t * 0.8 + i) * 6 * s, y = w.y + w.h * 0.2 + len * 0.8 * u + Math.cos(t * 0.6 + i) * 5 * s;
      c.globalAlpha = 0.25 + 0.5 * Math.sin(u * Math.PI); c.beginPath(); c.arc(x, y, (0.7 + rnd(i, 154)) * s, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }

  /* ================================================================== 5. MƯA ĐÊM MÁI TÔN */
  function muaDemBg(L) {
    const { W, H, P, s } = L; INK = '#05060c'; OL = Math.max(0.6, 1.4 * s);
    const gy = P ? H * 0.74 : H * 0.68;
    L.gy = gy;
    c.fillStyle = lin(0, 0, 0, gy, ['#0a0e1a', '#141c30', '#22283e']); c.fillRect(0, 0, W, gy);
    // nhà xa trong mưa (lớp xa mờ bằng sương)
    for (let layer = 0; layer < 2; layer++) {
      let x = -10 * s, i = 0;
      const col = layer ? '#141826' : '#1e2436';
      while (x < W) {
        const w = (P ? W * (0.22 + rnd(i + layer * 30, 161) * 0.18) : (70 + rnd(i + layer * 30, 161) * 80) * s);
        const h = layer ? (P ? H * (0.32 + rnd(i, 162) * 0.2) : (150 + rnd(i, 162) * 140) * s) : (P ? H * (0.45 + rnd(i, 163) * 0.15) : (220 + rnd(i, 163) * 120) * s);
        c.fillStyle = col; c.fillRect(x, gy - h, w + 1, h);
        if (layer) { c.fillStyle = 'rgba(255,255,255,0.03)'; c.fillRect(x, gy - h, w * 0.08, h); }
        for (let wy = gy - h + 14 * s; wy < gy - 30 * s; wy += 22 * s) for (let wx = x + 8 * s; wx < x + w - 14 * s; wx += 18 * s) {
          const r = rnd(Math.round(wx / s), Math.round(wy / s) + layer);
          if (r > (layer ? 0.74 : 0.88)) { c.fillStyle = r > 0.9 ? 'rgba(120,200,255,0.55)' : 'rgba(255,190,110,' + (layer ? 0.6 : 0.3) + ')'; c.fillRect(wx, wy, 9 * s, 11 * s); if (layer) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(wx, wy + 5 * s, 9 * s, 1 * s); } }
        }
        if (layer && rnd(i, 164) > 0.5) { line(x + w * 0.3, gy - h, x + w * 0.3, gy - h - 20 * s, col, 2 * s); }
        if (layer && rnd(i, 165) > 0.6) box(x + w * 0.55, gy - h - 12 * s, 16 * s, 12 * s, 2 * s, col);
        x += w; i++;
      }
      if (!layer) { c.fillStyle = 'rgba(60,72,100,0.25)'; c.fillRect(0, 0, W, gy); }
    }
    grain(0, 0, W, gy, 0.35, s);
    c.fillStyle = lin(0, gy * 0.25, 0, gy, ['rgba(60,72,100,0)', 'rgba(60,72,100,0.3)', 'rgba(70,82,110,0.5)']); c.fillRect(0, gy * 0.25, W, gy * 0.75);
    // biển NET 24H
    const nx = P ? W * 0.68 : W * 0.82, ny = P ? H * 0.2 : H * 0.3, nw = P ? W * 0.5 : Math.min(W * 0.22, 240 * s), nh = nw * 0.36;
    L.neon = { x: nx, y: ny, w: nw, h: nh };
    line(nx - nw * 0.3, ny + nh / 2 + 4 * s, nx - nw * 0.3, gy, '#1a1c26', 3 * s);
    line(nx + nw * 0.3, ny + nh / 2 + 4 * s, nx + nw * 0.3, gy, '#1a1c26', 3 * s);
    box(nx - nw / 2 - 4 * s, ny - nh / 2 - 4 * s, nw + 8 * s, nh + 8 * s, 6 * s, lin(0, ny - nh / 2, 0, ny + nh / 2, ['#3a404e', '#1a1e28']), INK, OL);
    scratches(nx - nw / 2, ny - nh / 2 - 3 * s, nw, 3 * s, 10, 0.5 * s, 1001);
    box(nx - nw / 2, ny - nh / 2, nw, nh, 4 * s, '#0a0a14', INK, OL * 0.6);
    add(() => { glow(nx, ny, nw * 0.9, '#ff3a8a', 0.35, 0.6); });
    txt('TIỆM', nx - nw * 0.2, ny + nh * 0.04, nh * 0.62, '#ffe0f0', { glow: '#ff2a7a', blur: nh * 0.3, stroke: '#ff3a8a', lw: nh * 0.06, twice: true, maxW: nw * 0.48 });
    txt('24H', nx + nw * 0.26, ny + nh * 0.04, nh * 0.52, '#e0fbff', { glow: '#2ad8ff', blur: nh * 0.3, stroke: '#2ad8ff', lw: nh * 0.05, twice: true, maxW: nw * 0.4 });
    // biển cà phê dọc
    const vx = P ? W * 0.16 : W * 0.66, vy = P ? H * 0.34 : H * 0.18, vw = 26 * s, vh = 110 * s;
    box(vx - vw / 2, vy, vw, vh, 3 * s, '#0c1410', INK, OL);
    add(() => glow(vx, vy + vh / 2, vh * 0.6, '#5aff9a', 0.18, 1.5));
    ['C', 'À', ' ', 'P', 'H', 'Ê'].forEach((ch, k) => { if (ch !== ' ') txt(ch, vx, vy + vh * (0.12 + k * 0.155), vw * 0.66, '#d8ffe4', { glow: '#3ae07a', blur: 6 * s }); });
    // đèn đường: nguồn sáng chính
    const lx = P ? W * 0.36 : W * 0.2, lt = P ? H * 0.32 : H * 0.14;
    L.lamp = { x: lx - 40 * s, y: lt + 6 * s };
    box(lx - 4 * s, lt, 8 * s, gy - lt + 6 * s, 2 * s, lin(lx - 4 * s, 0, lx + 4 * s, 0, ['#4a5a6a', '#1a222c']), INK, OL);
    line(lx - 2 * s, lt, lx - 2 * s, gy, 'rgba(180,200,255,0.25)', 0.8 * s);
    c.beginPath(); c.moveTo(lx, lt + 4 * s); c.quadraticCurveTo(lx, lt - 16 * s, lx - 38 * s, lt - 6 * s); c.strokeStyle = '#1a222c'; c.lineWidth = 5 * s; c.stroke();
    poly([lx - 54 * s, lt - 6 * s, lx - 26 * s, lt - 10 * s, lx - 24 * s, lt - 2 * s, lx - 52 * s, lt + 4 * s]); fs('#2a323c', INK, OL);
    ell(lx - 40 * s, lt + 3 * s, 12 * s, 3 * s, '#fff0b0');
    add(() => {
      c.fillStyle = lin(0, lt, 0, gy, ['rgba(255,210,120,0.3)', 'rgba(255,200,100,0.06)']);
      poly([lx - 50 * s, lt + 4 * s, lx - 30 * s, lt + 4 * s, lx + 60 * s, gy + 30 * s, lx - 150 * s, gy + 30 * s]); c.fill();
      glow(lx - 40 * s, lt + 4 * s, 46 * s, '#ffd27a', 0.7);
    });
    // mặt đường ướt: phản chiếu cả cảnh phía trên, gợn sóng theo hàng
    c.fillStyle = lin(0, gy, 0, H, ['#161a26', '#0a0c14']); c.fillRect(0, gy, W, H - gy);
    reflect(0, W, gy, gy * 0.85, H - gy, 0.55, { row: 2.5 * s, f: 1.7, amp: 3.5 * s });
    c.fillStyle = lin(0, gy, 0, H, ['rgba(10,12,22,0.35)', 'rgba(8,10,18,0.75)']); c.fillRect(0, gy, W, H - gy);
    grain(0, gy, W, H - gy, 0.25, s);
    line(0, gy, W, gy, '#2a3044', 1.5 * s);
    // vệt sáng kéo dài của đèn trên mặt ướt (dọc, mềm, lượn)
    add(() => {
      const streak = (x, w, col, a) => {
        c.save(); c.translate(x, gy);
        c.fillStyle = lin(0, 0, 0, H - gy, [[0, hexA(col, a)], [0.6, hexA(col, a * 0.35)], [1, hexA(col, 0)]]);
        c.beginPath(); const n = 24, ph0 = x * 0.01;
        const off = (u) => Math.sin(u * 9 + ph0) * w * 0.1 + Math.sin(u * 23 + ph0 * 2) * w * 0.04;
        for (let k = 0; k <= n; k++) { const u = k / n, yy = (H - gy) * u, ww = w * (0.35 + 0.4 * u) + Math.sin(u * 17 + ph0) * w * 0.05; k ? c.lineTo(off(u) + ww, yy) : c.moveTo(off(u) + ww, 0); }
        for (let k = n; k >= 0; k--) { const u = k / n, yy = (H - gy) * u, ww = w * (0.35 + 0.4 * u) + Math.cos(u * 13 + ph0) * w * 0.05; c.lineTo(off(u) - ww, yy); }
        c.closePath(); c.fill(); c.restore();
      };
      streak(nx - nw * 0.2, nw * 0.4, '#ff3a8a', 0.22); streak(nx + nw * 0.26, nw * 0.3, '#2ad8ff', 0.2);
      streak(lx - 40 * s, 44 * s, '#ffd27a', 0.28); streak(vx, vw * 1.2, '#3ae07a', 0.14);
    });
    // vũng nước: phản chiếu rõ hơn, méo theo gợn
    L.puddles = [];
    const pn = P ? 3 : 4;
    for (let k = 0; k < pn; k++) {
      const px = W * (0.12 + (k + 0.2 + rnd(k, 171) * 0.5) / pn * 0.8), py = gy + (H - gy) * (k % 2 ? 0.62 : 0.32) + rnd(k, 172) * 10 * s, pw = Math.min(W * 0.8 / pn * 0.5, (55 + rnd(k, 173) * 50) * s), ph = pw * 0.2;
      const path = () => { c.beginPath(); for (let q = 0; q <= 18; q++) { const a = q / 18 * TAU, r = 1 + (rnd(q + k * 20, 174) - 0.5) * 0.22; q ? c.lineTo(px + Math.cos(a) * pw * r, py + Math.sin(a) * ph * r) : c.moveTo(px + Math.cos(a) * pw * r, py + Math.sin(a) * ph * r); } c.closePath(); };
      path(); c.fillStyle = 'rgba(6,8,16,0.6)'; c.fill();
      reflect(px - pw * 1.2, pw * 2.4, gy, gy * 0.85, H - gy, 0.85, { row: 1.6 * s, f: 2.3, amp: 5 * s }, path, k * 1.3);
      c.save(); path(); c.clip(); c.fillStyle = lin(0, py - ph, 0, py + ph, ['rgba(120,150,220,0.12)', 'rgba(0,0,0,0.25)']); c.fillRect(px - pw * 1.3, py - ph * 1.3, pw * 2.6, ph * 2.6); c.restore();
      c.beginPath(); c.ellipse(px, py, pw, ph, 0, Math.PI * 1.05, Math.PI * 1.95); c.strokeStyle = 'rgba(180,200,255,0.3)'; c.lineWidth = 1 * s; c.stroke();
      c.beginPath(); c.ellipse(px, py + 1.5 * s, pw, ph, 0, Math.PI * 0.1, Math.PI * 0.9); c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.4 * s; c.stroke();
      L.puddles.push([px, py, pw, ph]);
    }
    // cột hiên bên trái dán tờ rơi
    const cw = P ? W * 0.06 : W * 0.04;
    box(-4 * s, 0, cw + 4 * s, H, 0, lin(0, 0, cw, 0, ['#4a4440', '#2a2624']), INK, OL);
    mottle(0, 0, cw, H, 0.6, s); grain(0, 0, cw, H, 0.6, s);
    drips(0, H * 0.08, cw, H * 0.5, 4, 3 * s, '#000000', 0.35, 1011);
    const flyers = [['CHO THUÊ', 'NHÀ'], ['KHOAN CẮT', 'BÊ TÔNG'], ['DẠY KÈM', 'TOÁN-LÝ'], ['SỬA ỐNG', 'NƯỚC']];
    flyers.forEach((f, k) => {
      const fwd = cw * 0.9, fh2 = fwd * 0.75, fx = cw * 0.05, fy2 = (P ? H * 0.3 : H * 0.22) + k * fh2 * 1.15;
      c.save(); c.translate(fx + fwd / 2, fy2 + fh2 / 2); c.rotate((rnd(k, 1012) - 0.5) * 0.18); c.translate(-fwd / 2, -fh2 / 2);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(fwd, 0); c.lineTo(fwd, fh2 * (0.7 + rnd(k, 1013) * 0.3)); c.lineTo(fwd * 0.7, fh2); c.lineTo(fwd * 0.4, fh2 * 0.85); c.lineTo(0, fh2); c.closePath();
      fs(['#e8e4d8', '#f0e08a', '#d8e8f0', '#f0d0d0'][k], 'rgba(0,0,0,0.5)', 0.6 * s);
      c.fillStyle = 'rgba(20,24,40,0.35)'; c.fill();
      txt(f[0], fwd / 2, fh2 * 0.32, fh2 * 0.2, '#a8160e', { w: 800, maxW: fwd * 0.9 }); txt(f[1], fwd / 2, fh2 * 0.6, fh2 * 0.2, '#1a1a40', { w: 800, maxW: fwd * 0.9 });
      c.restore();
    });
    // xe máy đậu trùm áo mưa
    const mbx = P ? W * 0.24 : W * 0.115, mby = H * 0.985;
    moto(mbx, mby, 1, s * (P ? 1.25 : 1.15), '#c8231a', '#f0f0f0', '#000', true);
    // chồng ghế nhựa đỏ + xô hứng nước
    const sx = P ? W * 0.82 : W * 0.9, sb = H * 0.985, sw2 = 70 * s;
    shadow(sx, sb, sw2 * 0.75, sw2 * 0.1, 0.6);
    for (const d of [-1, 1]) { poly([sx + d * sw2 * 0.34, sb - sw2 * 0.55, sx + d * sw2 * 0.44, sb - sw2 * 0.55, sx + d * sw2 * 0.52, sb, sx + d * sw2 * 0.38, sb]); fs('#a81a10', INK, OL); }
    const st0 = sb - sw2 * 0.55;
    for (let k = 0; k < 5; k++) {
      const yy = st0 - k * 7 * s;
      box(sx - sw2 * 0.42, yy - sw2 * 0.95, sw2 * 0.84, sw2 * 0.7, sw2 * 0.14, lin(sx - sw2 / 2, 0, sx + sw2 / 2, 0, ['#ff4a3a', '#c81e14', '#7a100a']), INK, OL);
      if (k === 4) { for (let r = 0; r < 3; r++) box(sx - sw2 * 0.28, yy - sw2 * (0.82 - r * 0.15), sw2 * 0.56, sw2 * 0.07, sw2 * 0.035, 'rgba(40,0,0,0.55)'); c.strokeStyle = 'rgba(255,200,190,0.45)'; c.lineWidth = 1.3 * s; c.beginPath(); c.moveTo(sx - sw2 * 0.34, yy - sw2 * 0.9); c.lineTo(sx + sw2 * 0.1, yy - sw2 * 0.9); c.stroke(); }
      box(sx - sw2 * 0.5, yy - sw2 * 0.25, sw2, sw2 * 0.1, sw2 * 0.04, lin(0, yy - sw2 * 0.25, 0, yy - sw2 * 0.15, ['#ff6a4a', '#b81a10']), INK, OL);
    }
    for (let k = 0; k < 8; k++) ell(sx - sw2 * 0.3 + rnd(k, 1021) * sw2 * 0.6, st0 - sw2 * (0.3 + rnd(k, 1022) * 0.9), 1.2 * s, 2 * s, 'rgba(220,235,255,0.7)');
    const bx = P ? W * 0.52 : W * 0.3, bw = 46 * s;
    L.bucket = { x: bx, y: H * 0.975 - bw * 0.8 };
    shadow(bx, H * 0.975, bw * 0.6, bw * 0.1, 0.5);
    poly([bx - bw / 2, H * 0.975 - bw * 0.8, bx + bw / 2, H * 0.975 - bw * 0.8, bx + bw * 0.4, H * 0.975, bx - bw * 0.4, H * 0.975]); fs(lin(bx - bw / 2, 0, bx + bw / 2, 0, ['#4a9aff', '#1a4aa0']), INK, OL);
    scratches(bx - bw * 0.4, H * 0.975 - bw * 0.7, bw * 0.8, bw * 0.6, 8, 0.6 * s, 1031);
    ell(bx, H * 0.975 - bw * 0.8, bw / 2, bw * 0.12, '#2a3a5a', INK, OL); ell(bx, H * 0.975 - bw * 0.8, bw * 0.42, bw * 0.08, '#4a6a9a');
    // mái tôn gỉ trên cùng (nhìn từ dưới)
    const rh = P ? H * 0.065 : H * 0.1, pitch = 18 * s;
    L.roof = { h: rh, pitch };
    c.fillStyle = '#2a2e38'; c.fillRect(0, 0, W, rh);
    for (let x = 0, k = 0; x < W + pitch; x += pitch, k++) {
      c.fillStyle = lin(x, 0, x + pitch, 0, ['#5a6070', '#8a92a4', '#3a3e4a']);
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + pitch, 0); c.lineTo(x + pitch, rh); c.quadraticCurveTo(x + pitch / 2, rh + 5 * s, x, rh); c.closePath(); c.fill();
      if (rnd(k, 181) > 0.55) { const rx = x + pitch * (0.25 + rnd(k, 182) * 0.3), ry = rh * (0.1 + rnd(k, 183) * 0.4); c.fillStyle = lin(0, ry, 0, rh, ['rgba(170,80,30,0)', 'rgba(170,80,30,0.45)', 'rgba(120,50,20,0.2)']); rr(rx, ry, pitch * 0.3, rh - ry, pitch * 0.15); c.fill(); }
    }
    grain(0, 0, W, rh, 0.3, s); mottle(0, 0, W, rh, 0.6, s);
    for (let x = 6 * s, k = 0; x < W; x += pitch * 4, k++) ell(x, rh * 0.62 + 3.5 * s, 1.6 * s, 1.6 * s, '#c8ccd4', INK, 0.5 * s);
    c.beginPath(); for (let x = 0; x < W + pitch; x += pitch) { c.moveTo(x, rh); c.quadraticCurveTo(x + pitch / 2, rh + 5 * s, x + pitch, rh); } c.strokeStyle = INK; c.lineWidth = OL; c.stroke();
    box(-4, rh * 0.62, W + 8, 7 * s, 0, lin(0, rh * 0.62, 0, rh * 0.62 + 7 * s, ['#5a4a3a', '#2a1e14']), INK, OL * 0.8);
    wood(0, rh * 0.62 + s, W, 5 * s, 5 * s, ['#4a3a2a', '#3a2c1e'], false, 1041, s);
    ao(0, rh + 2 * s, W, 30 * s, 'down', 0.5);
    calm(L, P ? 0.36 : 0.3);
    // tiền cảnh mờ: bạt xanh rủ góc trên phải + chậu lưỡi hổ góc dưới phải
    fgBlur(W * (P ? 0.7 : 0.82), 0, W * (P ? 0.3 : 0.18), H * (P ? 0.2 : 0.35), 4 * s, () => {
      const x0 = W * (P ? 0.78 : 0.88), y0 = rh;
      c.beginPath(); c.moveTo(x0, 0); c.lineTo(W + 20 * s, 0); c.lineTo(W + 20 * s, H * (P ? 0.17 : 0.3)); c.quadraticCurveTo(W * 0.96, H * (P ? 0.13 : 0.22), x0 + 30 * s, y0 + 50 * s); c.closePath();
      c.fillStyle = '#0c2440'; c.fill(); c.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 4; k++) { c.fillRect(x0 + k * 30 * s, 0, 6 * s, H * 0.3); }
    });
    fgBlur(W * (P ? 0.84 : 0.92), H * (P ? 0.84 : 0.72), W * (P ? 0.16 : 0.08), H * (P ? 0.16 : 0.28), 4 * s, () => {
      const px = W * (P ? 0.97 : 0.985);
      for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.16; c.save(); c.translate(px + (k - 3) * 5 * s, H); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, -H * 0.08, 7 * s, H * (P ? 0.08 : 0.12), 0, 0, TAU); c.fillStyle = k % 2 ? '#0e2410' : '#163418'; c.fill(); c.restore(); }
      box(px - 30 * s, H * 0.96, 60 * s, H * 0.06, 6 * s, '#3a1a10');
    });
  }
  function muaDemFx(L, t) {
    const { W, H, s, gy, P } = L;
    // chớp xa thỉnh thoảng
    const lt = mod(t, 13.7);
    if (lt < 0.35) { const a = (lt < 0.08 || (lt > 0.16 && lt < 0.24)) ? 0.16 : 0.05; c.fillStyle = 'rgba(190,210,255,' + a + ')'; c.fillRect(0, 0, W, gy); }
    // neon chập chờn
    const ne = L.neon, fl = mod(t, 9.3) < 0.12 || (mod(t, 9.3) > 0.2 && mod(t, 9.3) < 0.28);
    add(() => glow(ne.x, ne.y, ne.w * 0.7, '#ff3a8a', fl ? 0.05 : 0.2 + 0.05 * Math.sin(t * 5), 0.55));
    if (fl) { c.fillStyle = 'rgba(10,10,20,0.5)'; c.fillRect(ne.x - ne.w * 0.44, ne.y - ne.h * 0.38, ne.w * 0.46, ne.h * 0.76); }
    // gợn vũng nước
    c.strokeStyle = 'rgba(200,220,255,0.35)'; c.lineWidth = 0.9 * s;
    L.puddles.forEach(([px, py, pw, ph], k) => {
      for (let j = 0; j < 3; j++) {
        const u = mod(t * 0.9 + j / 3 + k * 0.17, 1), rx = px + (rnd(k * 3 + j, Math.floor(t * 0.9 + j / 3 + k * 0.17)) - 0.5) * pw * 1.2;
        c.globalAlpha = (1 - u) * 0.7; c.beginPath(); c.ellipse(rx, py + (rnd(j, k) - 0.5) * ph, 3 * s + u * 16 * s, (3 * s + u * 16 * s) * 0.25, 0, 0, TAU); c.stroke();
      }
    });
    c.globalAlpha = 1;
    // tia nước bắn trên mặt đường
    c.strokeStyle = 'rgba(200,220,255,0.5)'; c.lineWidth = 0.8 * s; c.beginPath();
    for (let i = 0; i < 26; i++) {
      const cyc = Math.floor(t * 3 + rnd(i, 191)), u = mod(t * 3 + rnd(i, 191), 1);
      const x = W * rnd(i, cyc), y = gy + (H - gy) * (0.05 + rnd(i + 50, cyc) * 0.95), r = (2 + u * 5) * s;
      c.moveTo(x - r, y); c.quadraticCurveTo(x - r * 0.6, y - r * 1.2 * (1 - u), x, y - r * 0.2); c.moveTo(x + r, y); c.quadraticCurveTo(x + r * 0.6, y - r * 1.2 * (1 - u), x, y - r * 0.2);
    }
    c.stroke();
    // mưa: 2 lớp
    const slant = 0.28;
    for (let layer = 0; layer < 2; layer++) {
      const n = layer ? (P ? 70 : 110) : (P ? 120 : 180), len = (layer ? 34 : 18) * s, sp = (layer ? 1.6 : 1.05) * H;
      c.strokeStyle = layer ? 'rgba(200,215,255,0.38)' : 'rgba(170,190,240,0.22)'; c.lineWidth = (layer ? 1.4 : 0.8) * s; c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const y = mod(rnd(i, 200 + layer) * H + t * sp * (0.85 + rnd(i, 210) * 0.3), H + len) - len;
        const x = mod(rnd(i, 220 + layer) * W * 1.2 - y * slant, W * 1.2) - W * 0.1;
        c.moveTo(x, y); c.lineTo(x + len * slant, y + len);
      }
      c.stroke();
    }
    // mưa sáng trong quầng đèn
    const lp = L.lamp;
    add(() => {
      c.strokeStyle = 'rgba(255,220,150,0.45)'; c.lineWidth = 1.1 * s; c.beginPath();
      for (let i = 0; i < 26; i++) {
        const hgt = gy - lp.y, y = lp.y + mod(rnd(i, 230) * hgt + t * H * 1.3, hgt), spread = (y - lp.y) / hgt;
        const x = lp.x + (rnd(i, 231) - 0.5) * (30 * s + spread * 190 * s) - 10 * s * spread;
        c.moveTo(x, y); c.lineTo(x + 6 * s, y + 22 * s);
      }
      c.stroke();
    });
    // nước nhỏ giọt từ máng tôn
    const rf = L.roof;
    c.fillStyle = 'rgba(200,220,255,0.7)';
    for (let x = rf.pitch / 2, k = 0; x < W; x += rf.pitch * 2, k++) {
      const u = mod(t * 1.4 + rnd(k, 240), 1), y = rf.h + 4 * s + u * u * (gy - rf.h) * 1.4;
      if (y < H) { c.beginPath(); c.ellipse(x, y, 1.3 * s, 3.2 * s, 0, 0, TAU); c.fill(); }
      ell(x, rf.h + 4 * s, 1.6 * s, 1.6 * s + Math.sin(t * 6 + k) * 0.6 * s, 'rgba(200,220,255,0.7)');
    }
    // giọt rơi vào xô
    const b = L.bucket, u = mod(t * 1.7, 1);
    c.strokeStyle = 'rgba(200,220,255,' + (1 - u) * 0.6 + ')'; c.lineWidth = 0.9 * s; c.beginPath(); c.ellipse(b.x, b.y, u * 18 * s, u * 4 * s, 0, 0, TAU); c.stroke();
  }

  /* ================================================================== 6. ĐIỆN KỲ VƯƠNG */
  /* rồng cuộn cột: thân ống thuôn có vảy, bụng đốt, vây lưng, 4 chân vuốt, đầu sừng-bờm-râu */
  function dragonSamples(cx, top, h, w) {
    const N = 150, turns = 2.2, R0 = w * 0.21, pts = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, ang = u * turns * TAU;
      const r = R0 * (u < 0.06 ? 0.75 + u * 4 : u > 0.55 ? Math.max(0.12, 1 - (u - 0.55) / 0.45 * 0.88) : 1);
      pts.push({ x: cx + Math.sin(ang) * w * 0.68, y: top + h * 0.1 + u * h * 0.8 + Math.cos(ang) * w * 0.13, r, front: Math.cos(ang) > 0, u });
    }
    for (let i = 0; i <= N; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; pts[i].tx = dx / L; pts[i].ty = dy / L; }
    return { pts, R0 };
  }
  function dragonTube(run, front, s) {
    if (run.length < 2) return;
    const nx = (p) => -p.ty, ny = (p) => p.tx;
    const edge = (k) => { c.beginPath(); run.forEach((p, i) => { const x = p.x + nx(p) * p.r * k, y = p.y + ny(p) * p.r * k; i ? c.lineTo(x, y) : c.moveTo(x, y); }); };
    const outline = () => {
      c.beginPath(); run.forEach((p, i) => { const x = p.x + nx(p) * p.r, y = p.y + ny(p) * p.r; i ? c.lineTo(x, y) : c.moveTo(x, y); });
      const e = run[run.length - 1]; c.arc(e.x, e.y, e.r, Math.atan2(ny(e), nx(e)), Math.atan2(-ny(e), -nx(e)), true);
      for (let i = run.length - 1; i >= 0; i--) { const p = run[i]; c.lineTo(p.x - nx(p) * p.r, p.y - ny(p) * p.r); }
      const b = run[0]; c.arc(b.x, b.y, b.r, Math.atan2(-ny(b), -nx(b)), Math.atan2(ny(b), nx(b)), true); c.closePath();
    };
    // phía bụng = phía có pháp tuyến hướng xuống
    const bs = (p) => (ny(p) > 0 ? 1 : -1);
    outline(); c.fillStyle = front ? lin(0, run[0].y - 40 * s, 0, run[run.length - 1].y + 40 * s, ['#ffe680', '#e8a828', '#b8780e']) : '#4a2c08'; c.fill();
    c.save(); outline(); c.clip();
    if (front) {
      // bóng khối: mép xa tối
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); run.forEach((p, i) => { const k = -bs(p) * 0.75, x = p.x + nx(p) * p.r * k, y = p.y + ny(p) * p.r * k; i ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.strokeStyle = 'rgba(255,250,210,0.55)'; c.lineWidth = Math.max(1, run[0].r * 0.35); c.stroke();
      // vảy: hàng cung chồng lớp
      c.beginPath();
      for (let i = 1; i < run.length - 1; i += 2) {
        const p = run[i], rr0 = p.r * 0.32;
        for (const k of [-0.5, -0.05, 0.4]) {
          if (k * bs(p) > 0.3) continue;
          const cxp = p.x + nx(p) * p.r * k, cyp = p.y + ny(p) * p.r * k, a = Math.atan2(p.ty, p.tx);
          c.moveTo(cxp + Math.cos(a + 1.9) * rr0, cyp + Math.sin(a + 1.9) * rr0); c.arc(cxp, cyp, rr0, a + 1.9, a - 1.9 + TAU * 0, true);
        }
      }
      c.strokeStyle = 'rgba(110,60,0,0.6)'; c.lineWidth = Math.max(0.6, 0.8 * s); c.stroke();
      // bụng đốt màu kem
      c.beginPath(); run.forEach((p, i) => { const x = p.x + nx(p) * p.r * bs(p) * 0.45, y = p.y + ny(p) * p.r * bs(p) * 0.45; i ? c.lineTo(x, y) : c.moveTo(x, y); });
      for (let i = run.length - 1; i >= 0; i--) { const p = run[i]; c.lineTo(p.x + nx(p) * p.r * bs(p) * 1.05, p.y + ny(p) * p.r * bs(p) * 1.05); }
      c.closePath(); c.fillStyle = lin(0, run[0].y, 0, run[run.length - 1].y, ['#fff4c8', '#f0d090']); c.fill();
      c.beginPath(); for (let i = 1; i < run.length; i += 3) { const p = run[i]; c.moveTo(p.x + nx(p) * p.r * bs(p) * 0.45, p.y + ny(p) * p.r * bs(p) * 0.45); c.lineTo(p.x + nx(p) * p.r * bs(p) * 1.05, p.y + ny(p) * p.r * bs(p) * 1.05); }
      c.strokeStyle = 'rgba(150,90,20,0.65)'; c.lineWidth = Math.max(0.6, 0.9 * s); c.stroke();
    } else {
      c.beginPath(); for (let i = 1; i < run.length - 1; i += 3) { const p = run[i]; c.moveTo(p.x + nx(p) * p.r * 0.6, p.y + ny(p) * p.r * 0.6); c.lineTo(p.x - nx(p) * p.r * 0.6, p.y - ny(p) * p.r * 0.6); }
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = s; c.stroke();
    }
    c.restore();
    outline(); c.strokeStyle = INK; c.lineWidth = OL; c.lineJoin = 'round'; c.stroke();
  }
  function dragonFins(run, front, s) { // vây lưng răng cưa phía trên thân
    for (let i = 3; i < run.length - 2; i += 5) {
      const p = run[i], side = -(-p.ty > 0 ? 1 : -1) * 1, nxv = -p.ty * side, nyv = p.tx * side;
      if (nyv > 0.2) continue;
      const bx = p.x + nxv * p.r * 0.9, by = p.y + nyv * p.r * 0.9, L = p.r * 1.1;
      poly([bx - p.tx * p.r * 0.45, by - p.ty * p.r * 0.45, bx + nxv * L - p.tx * L * 0.5, by + nyv * L - p.ty * L * 0.5, bx + p.tx * p.r * 0.45, by + p.ty * p.r * 0.45]);
      fs(front ? lin(bx, by, bx + nxv * L, by + nyv * L, ['#ff7a2a', '#d8301a']) : '#5a1a08', INK, OL * 0.6);
    }
  }
  function dragonLeg(p, front, s, face, R0) { // chân + 4 vuốt bám cột
    const dir = p.x > p.cx ? -1 : 1, sx = p.x, sy = p.y + p.r * 0.3;
    const ex = sx + dir * R0 * 0.4, ey = sy + R0 * 1.05, hx = ex + dir * R0 * 0.75, hy = ey + R0 * 0.35;
    const col = front ? '#e8a828' : '#4a2c08';
    const seg = (x0, y0, x1, y1, wd) => { line(x0, y0, x1, y1, INK, wd + OL * 2); line(x0, y0, x1, y1, col, wd); };
    seg(sx, sy, ex, ey, R0 * 0.8); seg(ex, ey, hx, hy, R0 * 0.58);
    if (front) { c.strokeStyle = 'rgba(120,60,0,0.5)'; c.lineWidth = 0.8 * s; c.beginPath(); for (let k = 1; k < 4; k++) { const u = k / 4, mx2 = lerp(sx, ex, u), my2 = lerp(sy, ey, u); c.moveTo(mx2 - R0 * 0.3, my2); c.lineTo(mx2 + R0 * 0.3, my2 - R0 * 0.1); } c.stroke(); }
    if (front) { // lông khuỷu dạng lửa
      for (let k = 0; k < 3; k++) { poly([ex - dir * R0 * 0.2, ey - R0 * 0.1 + k * R0 * 0.15, ex - dir * R0 * (0.9 + k * 0.2), ey - R0 * (0.2 - k * 0.3), ex - dir * R0 * 0.1, ey + R0 * 0.2 + k * R0 * 0.1]); fs('#ff6a2a', INK, OL * 0.5); }
      line(sx - dir * R0 * 0.15, sy, ex - dir * R0 * 0.15, ey, 'rgba(255,250,210,0.5)', R0 * 0.14);
    }
    for (let k = 0; k < 4; k++) { // vuốt
      const a = (dir > 0 ? 0 : Math.PI) + (k - 1.5) * 0.45 * dir + 0.5 * dir, L = R0 * (0.75 + (k === 1 || k === 2 ? 0.15 : 0));
      const bx = hx + Math.cos(a) * R0 * 0.2, by = hy + Math.sin(a) * R0 * 0.2;
      c.beginPath(); c.moveTo(bx - Math.sin(a) * R0 * 0.12, by + Math.cos(a) * R0 * 0.12);
      c.quadraticCurveTo(bx + Math.cos(a) * L * 0.7, by + Math.sin(a) * L * 0.7, bx + Math.cos(a + 0.7 * dir) * L, by + Math.sin(a + 0.7 * dir) * L);
      c.quadraticCurveTo(bx + Math.cos(a) * L * 0.5, by + Math.sin(a) * L * 0.5, bx + Math.sin(a) * R0 * 0.12, by - Math.cos(a) * R0 * 0.12); c.closePath();
      fs(front ? '#fff4d8' : '#3a2408', INK, OL * 0.6);
    }
    ell(hx, hy, R0 * 0.32, R0 * 0.28, col, INK, OL * 0.6);
  }
  function dragonHead(hx, hy, k, face, s) { // k ≈ bán kính thân; đầu nhìn theo face (±1)
    c.save(); c.translate(hx, hy); c.scale(face, 1);
    const ol = OL;
    // bờm lửa phía sau đầu
    for (let i = 0; i < 7; i++) {
      const a = -2.2 + i * 0.42, L = k * (2.0 + (i % 2) * 0.6);
      c.beginPath(); c.moveTo(-k * 0.4, -k * 0.2); c.quadraticCurveTo(-k * 0.6 + Math.cos(a) * L * 0.6, -k * 0.4 + Math.sin(a) * L * 0.6 - k * 0.3, -k * 0.4 + Math.cos(a) * L, -k * 0.2 + Math.sin(a) * L);
      c.quadraticCurveTo(-k * 0.3 + Math.cos(a) * L * 0.5, -k * 0.1 + Math.sin(a) * L * 0.5 + k * 0.3, k * 0.1, k * 0.2); c.closePath();
      fs(lin(0, -k * 2, 0, k, i % 2 ? ['#ff9a3a', '#c8231a'] : ['#ffd24a', '#e8501a']), INK, ol * 0.6);
    }
    // sừng hươu 2 nhánh
    for (const [ox, sc] of [[0.1, 0.85], [0.45, 1]]) {
      const bx = k * ox, by = -k * 0.75;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx - k * 0.6 * sc, by - k * 1.2 * sc, bx - k * 1.7 * sc, by - k * 1.6 * sc);
      c.strokeStyle = INK; c.lineWidth = k * 0.34 + ol * 2; c.lineCap = 'round'; c.stroke(); c.strokeStyle = sc === 1 ? '#fff0c8' : '#d8c090'; c.lineWidth = k * 0.34; c.stroke();
      const tx = bx - k * 0.75 * sc, ty = by - k * 1.05 * sc;
      c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + k * 0.1, ty - k * 0.5 * sc, tx - k * 0.1, ty - k * 0.9 * sc); c.strokeStyle = INK; c.lineWidth = k * 0.22 + ol * 2; c.stroke(); c.strokeStyle = sc === 1 ? '#fff0c8' : '#d8c090'; c.lineWidth = k * 0.22; c.stroke();
    }
    // hàm dưới mở + lưỡi + răng
    c.beginPath(); c.moveTo(-k * 0.3, k * 0.35); c.quadraticCurveTo(k * 1.0, k * 1.15, k * 2.2, k * 0.95); c.lineTo(k * 2.3, k * 0.7); c.quadraticCurveTo(k * 1.2, k * 0.7, k * 0.4, k * 0.25); c.closePath();
    fs(lin(0, k * 0.3, 0, k * 1.2, ['#f0b030', '#a8700e']), INK, ol);
    c.beginPath(); c.moveTo(k * 0.5, k * 0.4); c.quadraticCurveTo(k * 1.5, k * 0.9, k * 2.6, k * 0.55); c.quadraticCurveTo(k * 2.9, k * 0.4, k * 2.75, k * 0.75); c.quadraticCurveTo(k * 1.4, k * 1.0, k * 0.5, k * 0.5); fs('#e8304a', INK, ol * 0.5);
    for (let i = 0; i < 4; i++) { const tx = k * (1.0 + i * 0.32); poly([tx, k * 0.78 - i * k * 0.02, tx + k * 0.1, k * 0.52, tx + k * 0.2, k * 0.78 - i * k * 0.03]); fs('#ffffff', INK, ol * 0.4); }
    // sọ + mõm trên hếch, mũi tròn
    c.beginPath(); c.moveTo(-k * 0.7, k * 0.2); c.quadraticCurveTo(-k * 0.8, -k * 0.9, k * 0.3, -k * 0.95); c.quadraticCurveTo(k * 1.1, -k * 0.9, k * 1.5, -k * 0.45); c.lineTo(k * 2.35, -k * 0.35);
    c.quadraticCurveTo(k * 2.85, -k * 0.35, k * 2.75, k * 0.1); c.quadraticCurveTo(k * 2.5, k * 0.45, k * 2.1, k * 0.35); c.quadraticCurveTo(k * 1.2, k * 0.3, k * 0.6, k * 0.45); c.quadraticCurveTo(-k * 0.1, k * 0.6, -k * 0.7, k * 0.2); c.closePath();
    fs(lin(0, -k, 0, k * 0.5, ['#fff2a0', '#f0b830', '#b8780e']), INK, ol);
    for (let i = 0; i < 4; i++) { const tx = k * (1.1 + i * 0.32); poly([tx, k * 0.33, tx + k * 0.1, k * 0.58, tx + k * 0.2, k * 0.32]); fs('#ffffff', INK, ol * 0.4); }
    poly([k * 0.75, k * 0.38, k * 0.9, k * 0.9, k * 1.02, k * 0.36]); fs('#ffffff', INK, ol * 0.5);
    ell(k * 2.55, -k * 0.2, k * 0.32, k * 0.26, '#ffe070', INK, ol * 0.7); ell(k * 2.65, -k * 0.16, k * 0.09, k * 0.06, '#5a2a08');
    // gờ mày + mắt dữ
    c.beginPath(); c.moveTo(k * 0.3, -k * 0.55); c.quadraticCurveTo(k * 0.9, -k * 1.05, k * 1.45, -k * 0.55); c.strokeStyle = INK; c.lineWidth = k * 0.2 + ol * 2; c.stroke(); c.strokeStyle = '#ff7a2a'; c.lineWidth = k * 0.2; c.stroke();
    ell(k * 0.95, -k * 0.38, k * 0.3, k * 0.22, '#ffffff', INK, ol * 0.7); ell(k * 1.03, -k * 0.37, k * 0.15, k * 0.17, '#e8301a'); ell(k * 1.05, -k * 0.37, k * 0.05, k * 0.14, '#1a0404'); ell(k * 0.98, -k * 0.45, k * 0.05, k * 0.04, '#ffffff');
    // vảy má + vây tai
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(k * (-0.2 + i * 0.3), k * 0.0, k * 0.16, 0.2, Math.PI - 0.2); c.strokeStyle = 'rgba(120,60,0,0.6)'; c.lineWidth = 0.9 * s; c.stroke(); }
    poly([-k * 0.3, -k * 0.2, -k * 1.3, -k * 0.4, -k * 1.0, k * 0.05, -k * 1.35, k * 0.35, -k * 0.4, k * 0.3]); fs(lin(-k * 1.3, 0, -k * 0.3, 0, ['#d8301a', '#ff8a3a']), INK, ol * 0.6);
    // râu dài uốn lượn từ mũi + râu cằm
    for (const [oy, cy, ey] of [[-0.1, -1.6, -1.0], [0.2, 0.9, 1.6]]) {
      c.beginPath(); c.moveTo(k * 2.6, k * oy); c.bezierCurveTo(k * 3.6, k * cy, k * 2.2, k * (cy * 1.6), k * 3.4, k * (ey * 1.7));
      c.strokeStyle = INK; c.lineWidth = k * 0.13 + ol * 1.6; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#fff0b0'; c.lineWidth = k * 0.13; c.stroke();
    }
    for (let i = 0; i < 4; i++) { poly([k * (0.3 + i * 0.22), k * 0.9, k * (0.15 + i * 0.22), k * (1.6 + (i % 2) * 0.3), k * (0.45 + i * 0.22), k * 0.95]); fs(i % 2 ? '#ff8a3a' : '#ffd24a', INK, ol * 0.5); }
    c.restore();
  }
  function dragonPass(cx, top, h, w, s, front, face) {
    const { pts, R0 } = dragonSamples(cx, top, h, w);
    const runs = []; let run = null;
    pts.forEach((p) => { p.cx = cx; if (p.front === front) { if (!run) { run = []; runs.push(run); } run.push(p); } else run = null; });
    if (!front) runs.forEach((rn) => { dragonFins(rn, false, s); dragonTube(rn, false, s); });
    const legs = [0.05, 0.4, 0.52, 0.86].map((u) => pts[Math.round(u * (pts.length - 1))]);
    legs.forEach((p) => { if (p.front === front && !front) dragonLeg(p, false, s, face, R0); });
    if (front) {
      runs.forEach((rn) => { dragonFins(rn, true, s); dragonTube(rn, true, s); });
      legs.forEach((p) => { if (p.front) dragonLeg(p, true, s, face, R0); });
      // đuôi lửa
      const e = pts[pts.length - 1];
      if (e.front) for (let i = 0; i < 3; i++) { poly([e.x, e.y, e.x + face * R0 * (0.6 + i * 0.3), e.y + R0 * (0.9 + i * 0.4), e.x - face * R0 * 0.2, e.y + R0 * (0.5 + i * 0.5)]); fs('#ff7a2a', INK, OL * 0.5); }
      const hd = pts[0];
      dragonHead(hd.x + face * R0 * 0.4, hd.y - R0 * 0.2, R0 * 1.25, face, s);
      // ngọc rồng
      const gx = hd.x + face * R0 * 5.2, gy = hd.y + R0 * 0.4, gr = R0 * 0.55;
      add(() => glow(gx, gy, gr * 3.5, '#ffb050', 0.55));
      ell(gx, gy, gr, gr, rad(gx - gr * 0.3, gy - gr * 0.3, 0, gr * 1.3, ['#fffbe0', '#ffc860', '#e8501a']), INK, OL * 0.7);
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(gx, gy, gr * (1.3 + i * 0.25), -1.2 + i * 1.6, -0.4 + i * 1.6); c.strokeStyle = '#ff8a3a'; c.lineWidth = 1.4 * s; c.stroke(); }
    }
  }
  function column(cx, top, bot, w, s, dragon, dim, face) {
    const h = bot - top;
    face = face || (cx < (c.canvas ? c.canvas.width / 2 : 1e9) ? 1 : -1);
    if (dragon) dragonPass(cx, top, h, w, s, false, face);
    // chân tảng đá
    box(cx - w * 0.75, bot - w * 0.32, w * 1.5, w * 0.32, w * 0.06, lin(0, bot - w * 0.32, 0, bot, ['#d8c8aa', '#7a6a5a']), INK, OL);
    grain(cx - w * 0.75, bot - w * 0.32, w * 1.5, w * 0.32, 0.6, s); mottle(cx - w * 0.75, bot - w * 0.32, w * 1.5, w * 0.32, 0.5, s);
    // thân cột sơn son: thớ dọc + bóng sơn mài
    c.beginPath(); c.rect(cx - w / 2, top, w, h - w * 0.3);
    fs(lin(cx - w / 2, 0, cx + w / 2, 0, [[0, '#6a0c0c'], [0.25, '#e8402a'], [0.4, '#ff7a5a'], [0.55, '#c8231a'], [1, '#4a0606']]), INK, OL);
    c.save(); c.beginPath(); c.rect(cx - w / 2, top, w, h - w * 0.3); c.clip();
    c.strokeStyle = 'rgba(60,0,0,0.18)'; c.lineWidth = Math.max(0.6, 0.7 * s); c.beginPath();
    for (let k = 0; k < 9; k++) { const xx = cx - w * 0.45 + k * w * 0.11; c.moveTo(xx, top); c.bezierCurveTo(xx + w * 0.03, top + h * 0.3, xx - w * 0.03, top + h * 0.6, xx + w * 0.01, bot); } c.stroke();
    grain(cx - w / 2, top, w, h, 0.35, s);
    c.restore();
    c.fillStyle = 'rgba(255,230,190,0.32)'; c.fillRect(cx - w * 0.17, top, w * 0.05, h - w * 0.3);
    c.fillStyle = 'rgba(255,230,190,0.15)'; c.fillRect(cx - w * 0.1, top, w * 0.02, h - w * 0.3);
    // đai vàng chạm hoa văn
    for (const yy of [top + w * 0.1, bot - w * 0.52]) {
      box(cx - w * 0.56, yy, w * 1.12, w * 0.2, w * 0.04, lin(cx - w / 2, 0, cx + w / 2, 0, ['#9a6a10', '#ffe080', '#c8902a', '#7a5008']), INK, OL);
      c.strokeStyle = 'rgba(90,50,0,0.6)'; c.lineWidth = 0.9 * s; c.beginPath();
      for (let k = 0; k < 6; k++) { const xx = cx - w * 0.45 + k * w * 0.18; c.moveTo(xx, yy + w * 0.1); c.arc(xx + w * 0.045, yy + w * 0.1, w * 0.045, Math.PI, 0); } c.stroke();
    }
    if (dragon) dragonPass(cx, top, h, w, s, true, face);
    if (dim) { c.fillStyle = 'rgba(20,0,8,' + dim + ')'; c.fillRect(cx - w * 0.8, top, w * 1.6, h + 2); }
  }
  function vase(x, by, h, s) { // bình gốm men lam cắm hoa
    const w = h * 0.5;
    shadow(x, by, w * 0.7, w * 0.12, 0.5);
    c.beginPath(); c.moveTo(x - w * 0.18, by - h); c.lineTo(x + w * 0.18, by - h); c.quadraticCurveTo(x + w * 0.14, by - h * 0.78, x + w * 0.5, by - h * 0.5); c.quadraticCurveTo(x + w * 0.62, by - h * 0.2, x + w * 0.3, by); c.lineTo(x - w * 0.3, by); c.quadraticCurveTo(x - w * 0.62, by - h * 0.2, x - w * 0.5, by - h * 0.5); c.quadraticCurveTo(x - w * 0.14, by - h * 0.78, x - w * 0.18, by - h); c.closePath();
    fs(lin(x - w / 2, 0, x + w / 2, 0, ['#ffffff', '#e8eef8', '#9aa8c8']), INK, OL);
    c.save(); c.clip();
    c.strokeStyle = '#2a4ab0'; c.lineWidth = 1.4 * s; c.beginPath();
    c.moveTo(x - w, by - h * 0.62); c.lineTo(x + w, by - h * 0.62); c.moveTo(x - w, by - h * 0.12); c.lineTo(x + w, by - h * 0.12); c.stroke();
    for (let k = 0; k < 3; k++) { const fx = x - w * 0.3 + k * w * 0.3, fy2 = by - h * 0.38; c.beginPath(); for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; c.moveTo(fx, fy2); c.ellipse(fx + Math.cos(a) * w * 0.07, fy2 + Math.sin(a) * w * 0.07, w * 0.06, w * 0.03, a, 0, TAU); } c.fillStyle = 'rgba(42,74,176,0.75)'; c.fill(); }
    c.beginPath(); c.moveTo(x - w, by - h * 0.25); for (let q = 0; q <= 8; q++) c.quadraticCurveTo(x - w + (q + 0.5) * w * 0.25, by - h * (q % 2 ? 0.2 : 0.3), x - w + (q + 1) * w * 0.25, by - h * 0.25); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(x - w * 0.32, by - h * 0.7, w * 0.06, h * 0.6);
    c.restore();
    // cành đào
    c.strokeStyle = '#3a1a10'; c.lineWidth = 2 * s; c.lineCap = 'round'; c.beginPath();
    c.moveTo(x, by - h); c.quadraticCurveTo(x - w * 0.6, by - h * 1.4, x - w * 0.9, by - h * 1.7); c.moveTo(x, by - h); c.quadraticCurveTo(x + w * 0.4, by - h * 1.5, x + w * 0.8, by - h * 1.8); c.moveTo(x - w * 0.3, by - h * 1.3); c.lineTo(x + w * 0.1, by - h * 1.6); c.stroke();
    for (let k = 0; k < 18; k++) { const u = rnd(k, 1101), side = k % 2 ? 1 : -1; ell(x + side * w * (0.2 + u * 0.7), by - h * (1.15 + rnd(k, 1102) * 0.6), w * 0.07, w * 0.07, k % 3 ? '#ff8ab0' : '#ffc8d8', 'rgba(120,20,40,0.5)', 0.5 * s); }
  }
  function curtain(x0, x1, top, bot, s, flip) {
    const w = x1 - x0, n = 7;
    c.beginPath(); c.moveTo(x0, top); c.lineTo(x1, top);
    if (!flip) { c.quadraticCurveTo(x0 + w * 0.6, top + (bot - top) * 0.45, x0 + w * 0.15, bot); c.lineTo(x0, bot); }
    else { c.lineTo(x1, bot); c.lineTo(x1 - w * 0.15, bot); c.quadraticCurveTo(x1 - w * 0.6, top + (bot - top) * 0.45, x0, top); }
    c.closePath();
    const g = c.createLinearGradient(x0, 0, x1, 0);
    for (let k = 0; k <= n; k++) { g.addColorStop(k / n, k % 2 ? '#c8902a' : '#ffe08a'); }
    fs(g, INK, OL);
    c.save(); c.clip(); c.fillStyle = lin(0, top, 0, bot, ['rgba(80,30,0,0)', 'rgba(80,30,0,0.35)']); c.fillRect(x0, top, w, bot - top); c.restore();
    // dây buộc + tua
    const tx = flip ? x1 - w * 0.12 : x0 + w * 0.12, ty = top + (bot - top) * 0.62;
    box(tx - 8 * s, ty - 4 * s, 16 * s, 8 * s, 3 * s, '#c8231a', INK, OL * 0.7);
    poly([tx - 4 * s, ty + 3 * s, tx + 4 * s, ty + 3 * s, tx + 6 * s, ty + 24 * s, tx - 6 * s, ty + 24 * s]); fs('#c8231a', INK, OL * 0.6);
  }
  function lantern(x, y, r, s, sw) {
    c.save(); c.translate(x, y); c.rotate(sw);
    line(0, -r * 3, 0, -r * 1.05, '#2a1408', 1.2 * s);
    box(-r * 0.4, -r * 1.12, r * 0.8, r * 0.22, r * 0.05, '#e8b030', INK, OL * 0.6);
    ell(0, 0, r * 1.05, r, lin(-r, 0, r, 0, ['#8a0a0a', '#ff4a2a', '#ffb070', '#e8302a', '#6a0606']), INK, OL);
    c.strokeStyle = 'rgba(100,10,0,0.5)'; c.lineWidth = 0.8 * s;
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(0, 0, Math.abs(k) * r * 0.32 + 0.1, r * 0.98, 0, 0, TAU); c.stroke(); }
    txt('福', 0, r * 0.05, r * 0.7, '#ffe08a', { w: 700 });
    box(-r * 0.4, r * 0.9, r * 0.8, r * 0.22, r * 0.05, '#e8b030', INK, OL * 0.6);
    for (let k = -2; k <= 2; k++) line(k * r * 0.12, r * 1.12, k * r * 0.14, r * 1.7, '#e8302a', 1 * s);
    c.restore();
  }
  function cungDienBg(L) {
    const { W, H, P, s } = L; INK = '#1a0606'; OL = Math.max(0.6, 1.5 * s);
    const fy = P ? H * 0.8 : H * 0.75;
    L.fy = fy;
    // tường son
    c.fillStyle = lin(0, 0, 0, fy, ['#2a0608', '#5a0c10', '#3a0608']); c.fillRect(0, 0, W, fy);
    wood(0, 0, W, fy, 46 * s, ['#4a0a0c', '#520c0e', '#440808'], true, 1201, s, 'rgba(20,0,0,0.25)');
    mottle(0, 0, W, fy, 0.4, s);
    // cửa bức bàn (lưới hoa văn vàng)
    const pw = 70 * s;
    for (let x = W / 2 - Math.ceil(W / 2 / pw) * pw, k = 0; x < W; x += pw, k++) {
      const top = P ? H * 0.2 : H * 0.18, bot = fy - 40 * s;
      box(x + 4 * s, top, pw - 8 * s, bot - top, 2 * s, 'rgba(40,4,6,0.7)', '#8a5a1a', 1.4 * s);
      c.strokeStyle = 'rgba(200,150,50,0.35)'; c.lineWidth = 1 * s; c.beginPath();
      for (let yy = top + 10 * s; yy < top + (bot - top) * 0.62; yy += 14 * s) { c.moveTo(x + 8 * s, yy); c.lineTo(x + pw - 8 * s, yy); }
      for (let xx = x + 8 * s; xx < x + pw - 6 * s; xx += 14 * s) { c.moveTo(xx, top + 6 * s); c.lineTo(xx, top + (bot - top) * 0.62); }
      c.stroke();
      box(x + 10 * s, top + (bot - top) * 0.68, pw - 20 * s, (bot - top) * 0.26, 2 * s, 'rgba(120,20,10,0.6)', '#a8782a', 1 * s);
      const mx = x + pw / 2, my = top + (bot - top) * 0.81, mr = Math.min(pw * 0.22, (bot - top) * 0.09);
      c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.moveTo(mx + mr * 0.55, my); c.arc(mx, my, mr * 0.55, 0, TAU); c.strokeStyle = 'rgba(220,170,70,0.5)'; c.lineWidth = 1 * s; c.stroke();
      line(x + 4 * s, top, x + 4 * s, bot, 'rgba(255,200,120,0.18)', 0.8 * s);
    }
    ao(0, 0, W, 60 * s, 'down', 0.5);
    // xà ngang trên
    const bh = P ? H * 0.04 : H * 0.06;
    c.fillStyle = lin(0, 0, 0, bh, ['#1a0204', '#4a0a0c']); c.fillRect(0, 0, W, bh);
    box(-4, bh, W + 8, 10 * s, 0, lin(0, bh, 0, bh + 10 * s, ['#ffe080', '#a8701a']), INK, OL);
    for (let x = 0; x < W; x += 30 * s) { c.beginPath(); c.arc(x + 15 * s, bh + 5 * s, 3 * s, 0, TAU); c.fillStyle = '#7a1010'; c.fill(); }
    // sàn gạch hoa phản chiếu
    const flo = floorGrid(W, fy, H + 2, W / 2, fy - 260 * s, 16, 6, '#7a2a20', '#a8503a', 'rgba(255,200,120,0.25)', 1 * s);
    c.save(); c.globalAlpha = 0.5;
    for (let j = 0; j < flo.ys.length - 1; j++) for (let i = 0; i < flo.xs.length - 1; i++) {
      const ym = (flo.ys[j] + flo.ys[j + 1]) / 2, xm = flo.X((flo.xs[i] + flo.xs[i + 1]) / 2, ym), ry = (flo.ys[j + 1] - flo.ys[j]) * 0.28, rx = (flo.X(flo.xs[i + 1], ym) - flo.X(flo.xs[i], ym)) * 0.28;
      c.beginPath(); c.moveTo(xm, ym - ry); c.lineTo(xm + rx, ym); c.lineTo(xm, ym + ry); c.lineTo(xm - rx, ym); c.closePath(); c.fillStyle = '#e8b030'; c.fill();
    }
    c.restore();
    add(() => { c.fillStyle = lin(0, fy, 0, H, ['rgba(255,140,60,0.18)', 'rgba(255,140,60,0)']); c.fillRect(0, fy, W, H - fy); });
    L.floorY = fy;
    line(0, fy, W, fy, INK, OL);
    // bậc thềm + ngai vàng
    const tx = W / 2, tw = P ? W * 0.36 : Math.min(W * 0.2, 240 * s), tb = P ? H * 0.3 : fy;
    const ty = P ? H * 0.135 : H * 0.36;
    if (P) { // khổ dọc: ngai nhỏ dưới hoành phi
      throne(tx, tb, tw, s);
    } else {
      for (let k = 0; k < 3; k++) box(tx - tw * (0.9 - k * 0.12), fy - (k + 1) * 10 * s, tw * (1.8 - k * 0.24), 10 * s, s, lin(0, fy - (k + 1) * 10 * s, 0, fy - k * 10 * s, ['#c8a060', '#7a5a2a']), INK, OL * 0.8);
      throne(tx, fy - 30 * s, tw, s);
    }
    // cột rồng trong (mờ, đầu rồng quay ra ngoài) → rèm → cột rồng ngoài (đầu quay vào giữa)
    if (!P) {
      column(W * 0.26, bh + 10 * s, fy - 6 * s, W * 0.05, s, true, 0.35, -1);
      column(W * 0.74, bh + 10 * s, fy - 6 * s, W * 0.05, s, true, 0.35, 1);
    }
    const cw = P ? W * 0.2 : W * 0.2;
    curtain(-2, cw, bh + 10 * s, P ? H * 0.3 : H * 0.55, s, false);
    curtain(W - cw, W + 2, bh + 10 * s, P ? H * 0.3 : H * 0.55, s, true);
    if (P) {
      column(W * 0.07, bh + 10 * s, fy + 4 * s, W * 0.11, s, true, 0, 1);
      column(W * 0.93, bh + 10 * s, fy + 4 * s, W * 0.11, s, true, 0, -1);
    } else {
      column(W * 0.07, bh + 10 * s, fy + 14 * s, W * 0.075, s, true, 0, 1);
      column(W * 0.93, bh + 10 * s, fy + 14 * s, W * 0.075, s, true, 0, -1);
    }
    // hoành phi
    const hw = P ? W * 0.62 : Math.min(W * 0.36, 440 * s), hh = hw * 0.2, hx = W / 2 - hw / 2, hy = P ? H * 0.055 : H * 0.085;
    box(hx - 8 * s, hy - 8 * s, hw + 16 * s, hh + 16 * s, 6 * s, lin(0, hy, 0, hy + hh, ['#ffe080', '#a8701a', '#e8b030']), INK, OL);
    box(hx, hy, hw, hh, 3 * s, lin(0, hy, 0, hy + hh, ['#1a0a08', '#2a1008']), INK, OL);
    for (let k = 0; k < 2; k++) { const ox = k ? hx + hw - 14 * s : hx + 14 * s; c.beginPath(); c.arc(ox, hy + hh / 2, hh * 0.28, 0, TAU); c.strokeStyle = '#c8902a'; c.lineWidth = 1.4 * s; c.stroke(); c.beginPath(); c.arc(ox, hy + hh / 2, hh * 0.14, 0, TAU); c.stroke(); }
    txt('KỲ VƯƠNG ĐIỆN', W / 2, hy + hh * 0.55, hh * 0.62, '#ffe08a', { maxW: hw * 0.8, stroke: '#5a3008', lw: hh * 0.06, glow: 'rgba(255,190,80,0.6)', blur: hh * 0.2 });
    // lư hương
    const lx = P ? W * 0.5 : W * 0.6, ly = P ? H * 0.97 : fy + 4 * s;
    if (!P) {
      const r = 22 * s;
      L.smoke = { x: lx, y: ly - r * 1.6 };
      ell(lx, ly, r * 1.2, r * 0.3, 'rgba(0,0,0,0.4)');
      c.beginPath(); c.moveTo(lx - r, ly - r * 1.2); c.quadraticCurveTo(lx - r * 1.1, ly - r * 0.2, lx - r * 0.4, ly - r * 0.15); c.lineTo(lx + r * 0.4, ly - r * 0.15); c.quadraticCurveTo(lx + r * 1.1, ly - r * 0.2, lx + r, ly - r * 1.2); c.closePath(); fs(lin(lx - r, 0, lx + r, 0, ['#7a5010', '#ffe080', '#9a6a10', '#4a3008']), INK, OL);
      ell(lx, ly - r * 1.2, r, r * 0.25, '#4a3008', INK, OL * 0.7);
      for (const k of [-0.6, 0.6]) line(lx + k * r, ly - r * 0.2, lx + k * r * 1.1, ly, '#7a5010', 3 * s);
      for (let k = -1; k <= 1; k++) line(lx + k * 4 * s, ly - r * 1.2, lx + k * 5 * s, ly - r * 1.6, '#c8231a', 1.2 * s);
    } else L.smoke = null;
    // đèn lồng (vẽ ở lớp động) — vị trí
    L.lan = P ? [[0.24, 0.29], [0.76, 0.29], [0.38, 0.8], [0.62, 0.8]] : [[0.165, 0.27], [0.835, 0.27], [0.165, 0.66], [0.835, 0.66]];
    L.lanR = P ? W * 0.07 : Math.min(H * 0.055, 34 * s);
    add(() => L.lan.forEach(([u, v]) => glow(W * u, H * v, L.lanR * 6, '#ff7a2a', 0.22)));
    // bình gốm lam hai bên (khổ ngang)
    if (!P) { vase(W * 0.205, fy + 8 * s, H * 0.12, s); vase(W * 0.795, fy + 8 * s, H * 0.12, s); }
    // sàn đá bóng: phản chiếu cột, ngai, rồng (mờ dần)
    reflect(0, W, fy, fy * 0.6, H - fy, 0.22, null);
    c.fillStyle = lin(0, fy, 0, H, ['rgba(40,6,4,0)', 'rgba(40,6,4,0.45)']); c.fillRect(0, fy, W, H - fy);
    grain(0, fy, W, H - fy, 0.35, s);
    ao(0, fy, W, 24 * s, 'down', 0.45);
    calm(L, P ? 0.36 : 0.3);
    // tiền cảnh mờ: tua rua đỏ treo hai góc trên
    if (!P) for (const d of [0, 1]) {
      const tx = d ? W * (P ? 0.95 : 0.97) : W * (P ? 0.05 : 0.03), th = H * (P ? 0.16 : 0.32);
      fgBlur(tx - W * 0.08, 0, W * 0.16, th + 40 * s, 3.5 * s, () => {
        line(tx, 0, tx, th * 0.55, '#7a0a0a', 4 * s);
        ell(tx, th * 0.58, 12 * s, 10 * s, '#e8b030');
        for (let k = 0; k < 9; k++) line(tx + (k - 4) * 2.4 * s, th * 0.62, tx + (k - 4) * 3.4 * s, th, k % 2 ? '#a8100a' : '#d8201a', 3 * s);
        box(tx - 9 * s, th * 0.6, 18 * s, 8 * s, 3 * s, '#c8902a');
      });
    }
  }
  function throne(cx, by, w, s) {
    const h = w * 0.85;
    // bình phong sau ngai
    box(cx - w * 0.6, by - h * 1.25, w * 1.2, h * 1.05, w * 0.1, lin(0, by - h * 1.25, 0, by, ['#e8b030', '#7a4a08']), INK, OL);
    box(cx - w * 0.5, by - h * 1.15, w, h * 0.9, w * 0.08, lin(0, by - h * 1.15, 0, by, ['#8a1010', '#4a0606']), INK, OL * 0.8);
    c.beginPath(); c.arc(cx, by - h * 0.78, w * 0.22, 0, TAU); c.strokeStyle = '#e8b030'; c.lineWidth = 2 * s; c.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; line(cx + Math.cos(a) * w * 0.25, by - h * 0.78 + Math.sin(a) * w * 0.25, cx + Math.cos(a) * w * 0.36, by - h * 0.78 + Math.sin(a) * w * 0.36, '#c8902a', 1.6 * s); }
    // lưng ngai
    c.beginPath(); c.moveTo(cx - w * 0.32, by - h * 0.3); c.lineTo(cx - w * 0.34, by - h * 0.9); c.quadraticCurveTo(cx, by - h * 1.15, cx + w * 0.34, by - h * 0.9); c.lineTo(cx + w * 0.32, by - h * 0.3); c.closePath();
    fs(lin(cx - w * 0.34, 0, cx + w * 0.34, 0, ['#9a6a10', '#ffe080', '#e8b030', '#7a5008']), INK, OL);
    box(cx - w * 0.2, by - h * 0.86, w * 0.4, h * 0.5, w * 0.06, lin(0, by - h * 0.86, 0, by - h * 0.36, ['#e8302a', '#8a0a0a']), INK, OL * 0.8);
    // tay vịn cuộn
    for (const d of [-1, 1]) {
      c.beginPath(); c.moveTo(cx + d * w * 0.3, by - h * 0.42); c.lineTo(cx + d * w * 0.48, by - h * 0.5); c.arc(cx + d * w * 0.48, by - h * 0.42, w * 0.08, -Math.PI / 2, Math.PI / 2, d < 0); c.lineTo(cx + d * w * 0.3, by - h * 0.28); c.closePath();
      fs(lin(0, by - h * 0.5, 0, by - h * 0.28, ['#ffe080', '#9a6a10']), INK, OL * 0.8);
    }
    // mặt ngồi + chân
    box(cx - w * 0.42, by - h * 0.34, w * 0.84, h * 0.12, w * 0.03, lin(0, by - h * 0.34, 0, by - h * 0.22, ['#ff5a3a', '#a81a10']), INK, OL);
    box(cx - w * 0.4, by - h * 0.22, w * 0.8, h * 0.22, w * 0.03, lin(0, by - h * 0.22, 0, by, ['#e8b030', '#7a5008']), INK, OL);
    for (let k = 0; k < 5; k++) ell(cx - w * 0.3 + k * w * 0.15, by - h * 0.11, w * 0.03, w * 0.03, '#c8231a', INK, OL * 0.4);
  }
  function cungDienFx(L, t) {
    const { W, H, s } = L;
    L.lan.forEach(([u, v], i) => {
      const sw = Math.sin(t * 1.3 + i * 1.1) * 0.06;
      add(() => glow(W * u + sw * L.lanR * 4, H * v, L.lanR * (2.4 + 0.15 * Math.sin(t * 3 + i)), '#ffb050', 0.35));
      lantern(W * u, H * v, L.lanR, s, sw);
    });
    if (L.smoke) {
      const sm = L.smoke;
      for (let k = 0; k < 7; k++) {
        const u = mod(t * 0.18 + k / 7, 1), y = sm.y - u * 120 * s, x = sm.x + Math.sin(u * 7 + t * 0.6) * 10 * s * u;
        c.fillStyle = 'rgba(230,220,210,' + (0.22 * (1 - u)) + ')'; c.beginPath(); c.ellipse(x, y, (4 + u * 16) * s, (3 + u * 6) * s, Math.sin(u * 5) * 0.5, 0, TAU); c.fill();
      }
    }
    // bụi vàng lấp lánh
    add(() => {
      for (let i = 0; i < 18; i++) {
        const x = W * rnd(i, 251), y = H * (0.1 + rnd(i, 252) * 0.6) + Math.sin(t * 0.5 + i) * 10 * s, a = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.7);
        c.fillStyle = 'rgba(255,220,120,' + a * 0.6 + ')'; c.beginPath(); c.arc(x, y, (0.8 + a) * s, 0, TAU); c.fill();
      }
    });
  }

  /* ================================================================== đăng ký + mount */
  const SCENES = {
    r_quan_net: [quanNetBg, quanNetFx], r_tra_da: [traDaBg, traDaFx], r_san_thuong: [sanThuongBg, sanThuongFx],
    r_lop_hoc: [lopHocBg, lopHocFx], r_mua_dem: [muaDemBg, muaDemFx], r_cung_dien: [cungDienBg, cungDienFx],
  };
  const LIST = [
    { id: 'r_quan_net', name: 'Tiệm Đêm Sài Gòn' }, { id: 'r_tra_da', name: 'Vỉa Hè Trà Đá' }, { id: 'r_san_thuong', name: 'Sân Thượng Hoàng Hôn' },
    { id: 'r_lop_hoc', name: 'Lớp Học Giờ Ra Chơi' }, { id: 'r_mua_dem', name: 'Mưa Đêm Mái Tôn' }, { id: 'r_cung_dien', name: 'Điện Kỳ Vương' },
  ];
  function withCtx(ctx, fn) {
    const prev = c, pOL = OL, pINK = INK; c = ctx; ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    try { return fn(); } finally { ctx.restore(); c = prev; OL = pOL; INK = pINK; }
  }
  // vẽ lớp tĩnh, trả về layout (dùng lại cho lớp động)
  function paintStatic(ctx, id, W, H) {
    const sc = SCENES[id] || SCENES.r_quan_net, L = layout(W, H);
    withCtx(ctx, () => sc[0](L));
    L.ol = OL; L.ink = INK; L.id = id;
    return L;
  }
  function paintFx(ctx, L, frame) {
    const sc = SCENES[L.id] || SCENES.r_quan_net;
    withCtx(ctx, () => { OL = L.ol; INK = L.ink; sc[1](L, Math.max(0, frame) / 24); });
  }
  function paint(ctx, id, W, H, frame) {
    W = Math.max(1, W | 0); H = Math.max(1, H | 0);
    const L = paintStatic(ctx, id, W, H);
    paintFx(ctx, L, frame || 0);
  }

  function mount(canvas, id) {
    let cur = SCENES[id] ? id : 'r_quan_net', W = 0, H = 0, cache = null, L = null, raf = 0, stopped = false, last = 0, ro = null, paused = false;
    const t0 = performance.now();
    const ctx = canvas.getContext('2d');
    canvas.style.imageRendering = 'auto';
    const mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const still = () => !!(mq && mq.matches);
    function fit() {
      const r = canvas.getBoundingClientRect();
      const cw = r.width || canvas.clientWidth || 390, ch = r.height || canvas.clientHeight || 844;
      // Nền nằm sau các bảng: điện thoại (cảm ứng) tối đa DPR 1.5 → ít hơn ~45% điểm ảnh phải vẽ lại mỗi hình.
      const touch = !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
      const dpr = Math.min(root.devicePixelRatio || 1, touch ? 1.5 : 2);
      let w = cw * dpr, h = ch * dpr;
      const k = Math.min(1, 2048 / Math.max(w, h));
      w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
      if (w !== W || h !== H) { W = w; H = h; canvas.width = W; canvas.height = H; cache = null; return true; }
      return false;
    }
    function build() {
      if (!cache) cache = document.createElement('canvas');
      cache.width = W; cache.height = H;
      L = paintStatic(cache.getContext('2d'), cur, W, H);
    }
    function frameNow() { return still() ? 0 : (performance.now() - t0) / 1000 * 24; }
    function draw() {
      if (stopped || !W) return;
      if (!cache || !L || L.id !== cur || cache.width !== W || cache.height !== H) build();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(cache, 0, 0);
      paintFx(ctx, L, frameNow());
    }
    const visible = () => !document.hidden && canvas.isConnected && (canvas.offsetParent !== null || getComputedStyle(canvas).position === 'fixed');
    // Nền chậm (đèn, mưa, quạt): điện thoại 6 hình/giây, máy tính 12. Hẹn giờ tới khung kế tiếp thay vì thức dậy mỗi
    // khung rAF (60 lần/giây) chỉ để bỏ qua. raf giữ id của setTimeout hoặc rAF (cờ "đang chạy").
    const STEP = root.matchMedia && root.matchMedia('(pointer: coarse)').matches ? 166 : 83;
    let tmr = 0;
    function loop() {
      raf = 0;
      if (stopped || paused || still() || document.hidden) return;
      last = performance.now();
      if (visible()) { fit(); draw(); }
      raf = -1;
      tmr = setTimeout(() => { tmr = 0; if (raf === -1) raf = requestAnimationFrame(loop); }, STEP);
    }
    function start() { if (!raf && !tmr && !stopped && !paused && !still() && !document.hidden) raf = requestAnimationFrame(loop); }
    function invalidate() { L = null; fit(); draw(); }
    fit(); draw(); start();
    if (document.fonts && document.fonts.load) {
      // 17/11 arcade-perf: trước đây vẽ lại cả nền 2 lần (load + ready) kể cả khi font đã có → khựng lúc vào Caro.
      let fontOk = false; try { fontOk = document.fonts.check(font(40)); } catch (e) { /* */ }
      if (!fontOk) Promise.all([document.fonts.load(font(40)).catch(() => {}), document.fonts.ready]).then(() => { if (!stopped) invalidate(); }, () => {});
    }
    if (root.ResizeObserver) { ro = new ResizeObserver(() => { if (fit()) draw(); }); ro.observe(canvas); }
    const onVis = () => { if (!document.hidden) { fit(); draw(); start(); } };
    document.addEventListener('visibilitychange', onVis);
    const onMq = () => { draw(); start(); };
    if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }
    return {
      set(nid) { if (SCENES[nid] && nid !== cur) { cur = nid; L = null; fit(); draw(); } },
      // Đang đánh: nền nằm sau bàn cờ → đứng yên (vẽ 1 lần), 0 khung/giây. Về sảnh thì chạy lại hiệu ứng.
      pause(on) { on = !!on; if (on === paused) return; paused = on; if (on) { if (raf > 0) cancelAnimationFrame(raf); clearTimeout(tmr); tmr = 0; raf = 0; } else start(); },
      stop() {
        stopped = true; if (raf > 0) cancelAnimationFrame(raf); clearTimeout(tmr); tmr = 0; raf = 0;
        if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
        if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onMq); else if (mq.removeListener) mq.removeListener(onMq); }
        cache = null; L = null;
      },
    };
  }

  root.CaroRooms = { list: LIST, paint, mount, paintStatic, paintFx };
})(window);
