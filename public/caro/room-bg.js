/* Phông phòng Cờ Caro (Canvas 2D, pixel art, chỉ fillRect + globalAlpha theo bậc).
   Mỗi phông vẽ theo kích thước nguồn W×H bất kỳ (90..520, dọc hoặc ngang): nền/sàn neo đáy,
   trời/tường ở trên, chi tiết dồn ra mép, góc và nửa trên; vùng giữa (bàn cờ) để yên.
   Ánh sáng chính trên-trái, không gradient, không ảnh ngoài. frame tăng ~8 lần/giây.
   API: CaroRooms.paint(ctx, id, W, H, frame); CaroRooms.mount(canvas, id) → { set(id), stop() }. */
(function (root) {
  'use strict';
  let C = null;
  const R = (x, y, w, h, col) => { C.fillStyle = col; C.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const A = (a) => { C.globalAlpha = a; };
  const rnd = (i, k) => { let s = (i * 374761393 + k * 668265263) >>> 0; s = Math.imul(s ^ (s >>> 13), 1274126177); return ((s ^ (s >>> 16)) >>> 0) / 4294967296; };
  const TW = (s) => String(s).length * 4 - 1;
  function T(s, x, y, col, k) {
    if (!root.Px) return;
    if (k > 1) { C.save(); C.translate(x | 0, y | 0); C.scale(k, k); root.Px.text(C, s, 0, 0, col); C.restore(); }
    else root.Px.text(C, s, x | 0, y | 0, col);
  }
  function disc(x, y, r, col, sy) {
    sy = sy || 1;
    for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); R(x - w, y + Math.round(j * sy), w * 2 + 1, Math.max(1, Math.ceil(sy)), col); }
  }
  // quầng sáng bậc pixel: các hình chữ thập bo góc chồng nhau
  function halo(x, y, w, h, col, steps, a, gap) {
    gap = gap || 3; A(a);
    for (let s = steps; s >= 1; s--) {
      const e = s * gap;
      R(x - e, y - e + 2, w + e * 2, h + e * 2 - 4, col); R(x - e + 2, y - e, w + e * 2 - 4, h + e * 2, col);
    }
    A(1);
  }
  // dây võng: gom từng đoạn cùng y để ít lệnh vẽ
  function wire(x0, x1, y0, sag, col) {
    let sx = x0, py = null;
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / Math.max(1, x1 - x0) * 2 - 1, y = Math.round(y0 + sag * (1 - t * t));
      if (py === null) py = y;
      if (y !== py || x === x1) { R(sx, py, x - sx + (x === x1 ? 1 : 0), 1, col); sx = x; py = y; }
    }
  }
  // khối kẻ ô sàn
  function tiles(y0, W, H, ts, a, b, line) {
    for (let y = y0, r = 0; y < H; y += ts, r++) for (let x = -(r % 2) * (ts >> 1), i = 0; x < W; x += ts, i++) R(x, y, ts, ts, (i + r) % 2 ? a : b);
    for (let y = y0; y < H; y += ts) R(0, y, W, 1, line);
  }
  const portrait = (W, H) => H > W * 1.15;

  /* ================================================================ 1. Quán Net Đêm */
  function crt(x, y, i, f) {
    const w = 17, h = 14;
    // quầng xanh hắt lên tường
    halo(x + 2, y + 1, w - 4, h - 4, '#3f9cff', 3, 0.07, 3);
    R(x + 3, y - 3, w - 6, 3, '#9a917a'); R(x + 4, y - 3, w - 8, 1, '#b8b098');
    R(x, y, w, h, '#2e2a24');
    R(x + 1, y, w - 2, h - 1, '#c9c0a8'); R(x + 1, y, w - 2, 1, '#e6dfc8'); R(x + 1, y + 1, 1, h - 3, '#ddd5bd');
    R(x + w - 2, y + 1, 1, h - 2, '#9a917a'); R(x + 1, y + h - 2, w - 2, 1, '#9a917a');
    R(x + 3, y + 2, w - 6, h - 5, '#3a3a40');
    const sx = x + 4, sy = y + 3, sw = w - 8, sh = h - 7;
    const kind = i % 4;
    R(sx, sy, sw, sh, kind === 3 ? '#0f3a1c' : '#1556a8');
    if (kind === 0) { // game xếp hình
      for (let k = 0; k < 3; k++) R(sx + 1 + ((k * 3 + (f >> 1)) % (sw - 2)), sy + sh - 2 - k, 2, 1, ['#ffcf33', '#ff6a5a', '#7cff8a'][k]);
      R(sx + 2, sy + 1, 1, 1, '#ffffff');
    } else if (kind === 1) { // desktop + taskbar
      R(sx, sy + sh - 1, sw, 1, '#c9c0a8'); R(sx, sy + sh - 1, 2, 1, '#3fbf4f');
      R(sx + 1, sy + 1, 1, 1, '#ffe066'); R(sx + 1, sy + 3, 1, 1, '#ffe066');
      if ((f + i) % 16 < 10) R(sx + 4, sy + 1, 4, 3, '#e8e4ee');
    } else if (kind === 2) { // bắn súng: tia chớp
      R(sx, sy + 3, sw, 2, '#3a6a2a');
      if ((f + i * 3) % 6 < 2) R(sx + 3 + (f % 3), sy + 2, 2, 1, '#fff2a8');
      R(sx + (f % sw), sy + 1, 1, 1, '#ff5a4f');
    } else { // chat xanh lá
      for (let r = 0; r < sh; r += 2) R(sx + 1, sy + r, 1 + Math.floor(rnd(i * 7 + r, f >> 2) * (sw - 2)), 1, '#4fdc6a');
    }
    R(sx, sy, 1, 1, '#bfe6ff');
    R(x + w - 4, y + h - 3, 1, 1, '#3fdc5c');
  }
  function plasticChair(cx, y, col, hi, sh) {
    // nhìn sau lưng, hơi cao: lưng ghế có khe
    R(cx - 7, y, 14, 11, '#1a1414');
    R(cx - 6, y, 12, 10, col); R(cx - 6, y, 12, 1, hi); R(cx - 6, y + 1, 1, 8, hi);
    R(cx - 3, y + 3, 6, 1, sh); R(cx - 3, y + 5, 6, 1, sh); R(cx + 5, y + 1, 1, 9, sh);
    R(cx - 7, y + 11, 14, 3, sh); R(cx - 7, y + 11, 14, 1, col);
    R(cx - 6, y + 14, 2, 4, sh); R(cx + 4, y + 14, 2, 4, sh);
  }
  function quanNet(W, H, f) {
    const P = portrait(W, H);
    const fy = Math.round(H * (P ? 0.74 : 0.68));
    R(0, 0, W, fy, '#232838');
    for (let x = 5; x < W; x += 12) R(x, 4, 1, fy, '#282e42');
    R(0, 0, W, 3, '#14171f'); R(0, 3, W, 1, '#3a4058');
    const dy = fy - Math.max(12, Math.round(H * 0.07));
    R(0, dy, W, fy - dy, '#3a2a24'); R(0, dy, W, 1, '#6a4c38');
    for (let x = 3; x < W; x += 10) R(x, dy + 2, 1, fy - dy - 2, '#2e201b');
    A(0.07); R(0, dy - 16, W, 16, '#3f7cff'); R(0, dy - 8, W, 8, '#3f7cff'); A(1);
    for (let x = Math.round(W * 0.3); x < W * 0.75; x += Math.max(60, Math.round(W * 0.22))) { R(x, 4, 24, 3, '#3a3e4e'); R(x + 1, 5, 22, 1, '#8a90a8'); }
    // dây điện chạy dọc tường
    R(0, dy - 6, W, 1, '#1a1d2a');

    const wide = W >= 170;
    // biển LED
    const txt = wide ? 'TIỆM TRÁI CÂY' : 'TRÁI CÂY';
    const sw = TW(txt) + 10, sh = 13;
    const sx = wide ? 8 : ((W - sw) >> 1), sy = wide ? 9 : 15;
    R(sx + 6, 0, 1, sy, '#454a5e'); R(sx + sw - 7, 0, 1, sy, '#454a5e');
    halo(sx, sy, sw, sh, '#ff4a3f', 3, 0.06, 3);
    R(sx - 1, sy - 1, sw + 2, sh + 2, '#0a0608'); R(sx, sy, sw, sh, '#3a2226'); R(sx + 1, sy + 1, sw - 2, sh - 2, '#150a0c');
    for (let i = 0; i < sw; i += 3) {
      const on = (i / 3 + f) % 4 === 0;
      R(sx + i, sy, 1, 1, on ? '#ffe14d' : '#6a4a1a'); R(sx + sw - 1 - i, sy + sh - 1, 1, 1, on ? '#ffe14d' : '#6a4a1a');
    }
    A(0.35); T(txt, sx + 5, sy + 5, '#ff9b8a'); A(1);
    T(txt, sx + 5, sy + 4, '#ff4a3f');

    // bảng giá
    const bw = 36, bh = 30;
    const bx = wide ? W - bw - 8 : 6, by = wide ? 8 : sy + sh + 10;
    R(bx - 2, by - 2, bw + 4, bh + 4, '#4a2e1a'); R(bx - 2, by - 2, bw + 4, 1, '#8a5a33');
    R(bx, by, bw, bh, '#1f4a33'); R(bx, by, bw, 1, '#2d6046'); R(bx, by, 1, bh, '#2d6046');
    T('XOÀI 20', bx + 4, by + 5, '#ffffff'); T('CAM 15K', bx + 4, by + 13, '#ffe066'); T('ÉP 18K', bx + 4, by + 22, '#9be7ff');
    // đồng hồ + poster
    const ckx = wide ? bx - 14 : W - 16, cky = wide ? 10 : by + 2;
    R(ckx + 1, cky, 7, 9, '#14100c'); R(ckx, cky + 1, 9, 7, '#14100c'); R(ckx + 1, cky + 1, 7, 7, '#e8e0cc');
    R(ckx + 4, cky + 2, 1, 3, '#14100c'); R(ckx + 4, cky + 4, 2, 1, '#14100c');
    const px = wide ? sx + sw + 10 : W - 18, py = wide ? 10 : cky + 14;
    if (!wide || px + 12 < W / 2 - 30) {
      R(px, py, 12, 17, '#0e0a12'); R(px + 1, py + 1, 10, 15, '#8346c9'); R(px + 1, py + 10, 10, 6, '#3b2e48');
      R(px + 4, py + 3, 4, 4, '#ffcf33'); R(px + 5, py + 12, 2, 3, '#ff7b76'); R(px + 2, py + 14, 8, 1, '#e8e4ee');
    }
    if (W >= 300) { // thêm poster bên phải
      const qx = W - bw - 40, qy = 12;
      R(qx, qy, 12, 17, '#0e0a12'); R(qx + 1, qy + 1, 10, 15, '#1e6fc4'); R(qx + 1, qy + 11, 10, 5, '#0f2a4a');
      R(qx + 3, qy + 3, 6, 2, '#ff8f1f'); R(qx + 5, qy + 5, 2, 5, '#ffe14d'); R(qx + 2, qy + 13, 8, 1, '#e8e4ee');
    }

    // quạt trần (4 khung)
    const fcx = W >> 1, fhy = 6, L = Math.min(26, Math.round(W * 0.2));
    R(fcx, 0, 1, fhy - 1, '#5a5e70');
    for (let b = 0; b < 3; b++) {
      const a = (f % 4) * (Math.PI * 2 / 3) / 4 + b * Math.PI * 2 / 3;
      const ca = Math.cos(a), sa = Math.sin(a) * 0.3;
      const col = sa < 0 ? '#6a523a' : '#4a3828';
      for (let t = 3; t <= L; t++) R(fcx + ca * t, fhy + sa * t, 2, t > L * 0.35 ? 2 : 1, col);
      R(fcx + ca * L, fhy + sa * L, 2, 1, '#8a6c4c');
    }
    R(fcx - 3, fhy - 2, 7, 4, '#2a2420'); R(fcx - 2, fhy - 2, 5, 1, '#8a8478'); R(fcx - 2, fhy + 2, 5, 1, '#1a1612');

    // sàn
    tiles(fy, W, H, 8, '#3b3640', '#332e38', '#29242e');
    // bàn + dãy máy
    const sp = 24, n = Math.max(1, Math.floor((W - 4) / sp)), off = Math.round((W - n * sp) / 2);
    R(0, fy - 4, W, 4, '#8a5a33'); R(0, fy - 4, W, 1, '#c08850');
    R(0, fy, W, 7, '#4a2e1a'); R(0, fy, W, 1, '#2a1a10'); R(0, fy + 7, W, 2, '#1a1216');
    for (let i = 0; i < n; i++) {
      const x = off + i * sp + 3;
      A(0.1); R(x - 2, fy + 9, 21, 6, '#3f9cff'); A(1);
      crt(x, fy - 18, i, f);
      R(x + 2, fy - 3, 13, 2, '#3a3a44'); R(x + 3, fy - 3, 11, 1, '#5a5a66');
      R(x + 17, fy - 3, 3, 2, '#2a2a30');
    }
    // ghế nhựa, xếp so le
    const cols = [['#d63330', '#ff6a5a', '#8a1e1c'], ['#1e6fc4', '#58a8f5', '#103e70'], ['#2f8034', '#5fbf5f', '#184a1c']];
    const cy = Math.min(H - 20, fy + 13 + Math.round((H - fy) * 0.12));
    for (let i = 0; i < n; i++) {
      const c3 = cols[i % 3];
      plasticChair(off + i * sp + 12, cy, c3[0], c3[1], c3[2]);
    }
  }

  /* ================================================================ 2. Vỉa Hè Trà Đá */
  function moto(x, y, dir, body, helmet, shirt) {
    // xe số nhìn ngang, 20×12; dir 1 = sang phải
    const P1 = (dx, dy, w, h, c) => R(dir > 0 ? x + dx : x + 20 - dx - w, y + dy, w, h, c);
    // đèn pha
    A(0.16); for (let k = 0; k < 14; k++) P1(20 + k, 5 - (k >> 2), 1, 3 + (k >> 1), '#ffe9a0'); A(1);
    P1(2, 8, 5, 4, '#0e0e12'); P1(14, 8, 5, 4, '#0e0e12'); P1(3, 9, 3, 2, '#6a6a74'); P1(15, 9, 3, 2, '#6a6a74');
    P1(5, 5, 11, 4, body); A(0.4); P1(6, 5, 9, 1, '#ffffff'); A(1);
    P1(15, 3, 3, 3, body); P1(17, 2, 2, 2, '#c9c9d4'); P1(19, 4, 1, 2, '#fff2a8');
    P1(4, 6, 2, 1, '#ff3a3a');
    P1(6, 4, 7, 2, '#1a1a1e');
    // người lái
    P1(8, -4, 5, 8, shirt); A(0.3); P1(8, -4, 1, 8, '#000000'); A(1);
    P1(11, 0, 4, 2, shirt); P1(9, -9, 5, 5, helmet); P1(9, -9, 5, 1, '#ffffff'); P1(13, -7, 1, 2, '#f2c08f');
    P1(10, 4, 3, 4, '#2a3048');
  }
  function stool(x, y, s) {
    // ghế nhựa xanh thấp, nhìn chính diện hơi cao
    R(x, y, 14, 4, '#123a6e'); R(x + 1, y, 12, 3, '#2d7ad6'); R(x + 1, y, 12, 1, '#7ab8ff'); R(x + 3, y + 1, 8, 1, '#1e5aa8');
    R(x + 1, y + 4, 2, s, '#1e5aa8'); R(x + 11, y + 4, 2, s, '#123a6e'); R(x + 3, y + 4, 8, 2, '#1a4c8e');
    A(0.35); R(x, y + 4 + s, 14, 2, '#000'); A(1);
  }
  function glassTea(x, y) {
    R(x, y, 5, 7, '#3a2a20'); R(x + 1, y, 3, 6, '#c8862a'); R(x + 1, y, 3, 2, '#e8d8b0'); R(x + 2, y + 2, 1, 2, '#f8e8c0');
    R(x + 1, y + 1, 1, 5, '#f4e2b8'); R(x, y + 7, 5, 1, '#1a120c');
  }
  function traDa(W, H, f) {
    const P = portrait(W, H);
    const shopB = Math.round(H * (P ? 0.62 : 0.6));
    const roadH = Math.max(14, Math.round(H * 0.12));
    const curb = shopB + 3 + roadH;
    // trời đêm
    const sk = ['#0a0e24', '#0f1430', '#141a3a'];
    for (let i = 0; i < 3; i++) R(0, Math.round(i * H * 0.06), W, Math.round(H * 0.06) + 1, sk[i]);
    R(0, Math.round(H * 0.18), W, shopB, '#18204a');
    for (let i = 0; i < Math.round(W / 14); i++) if ((f + i * 5) % 23 > 1) R(rnd(i, 1) * W, rnd(i, 2) * H * 0.14, 1, 1, '#c9d0ff');
    // dãy nhà phố: mỗi căn cao/màu khác nhau
    const facades = [['#5a4a3a', '#6e5c48'], ['#3a4a52', '#4a5c66'], ['#5a3a48', '#6e4a5a'], ['#4a4a36', '#5e5e44'], ['#3e3a56', '#4e4a6a']];
    let x = -6, k = 0;
    while (x < W) {
      const uw = 34 + Math.floor(rnd(k, 3) * 20), top = Math.round(H * (P ? 0.12 : 0.06) + rnd(k, 4) * H * 0.1);
      const fc = facades[k % 5];
      R(x, top, uw, shopB - top, fc[0]); R(x, top, uw, 1, fc[1]); R(x, top, 1, shopB - top, fc[1]); R(x + uw - 1, top, 1, shopB - top, '#14121c');
      R(x - 1, top - 2, uw + 2, 2, '#14121c');
      // cửa sổ tầng trên + ban công
      const wy = top + 4, gH = shopB - 26 - wy;
      for (let fl = wy + 18; fl < shopB - 40; fl += 18) { // tầng trên nữa
        const lit2 = rnd(k * 5 + fl, 8) > 0.45;
        R(x + 6, fl, uw - 12, 9, '#0e0c16');
        if (lit2) { R(x + 7, fl + 1, uw - 14, 7, rnd(k, fl) > 0.5 ? '#c88a4a' : '#7a9ac8'); R(x + 7 + ((uw - 14) >> 1), fl + 1, 1, 7, '#0e0c16'); }
        R(x + 4, fl + 9, uw - 8, 1, fc[1]);
      }
      if (gH > 6) {
        const lit = rnd(k, 5) > 0.35;
        R(x + 5, wy, uw - 10, Math.min(10, gH), '#0e0c16');
        if (lit) { R(x + 6, wy + 1, uw - 12, Math.min(8, gH - 2), '#e8a84a'); R(x + 6, wy + 1, uw - 12, 1, '#ffd88a'); }
        for (let r = x + 6; r < x + uw - 6; r += 3) R(r, wy + Math.min(10, gH) - 4, 1, 4, '#1a1622');
        R(x + 4, wy + Math.min(10, gH) - 5, uw - 8, 1, '#2a2632');
        if (rnd(k, 9) > 0.5) { R(x + uw - 12, wy + Math.min(10, gH) + 2, 8, 5, '#c9c4cc'); R(x + uw - 12, wy + Math.min(10, gH) + 2, 8, 1, '#eeeaf0'); R(x + uw - 10, wy + Math.min(10, gH) + 4, 4, 1, '#8a8690'); }
      }
      // biển hiệu + cửa hàng
      const sY = shopB - 24;
      const signC = ['#c8322e', '#2a7a3a', '#c88a1a', '#1e5aa8', '#8a2a8a'][Math.floor(rnd(k, 6) * 5)];
      R(x + 2, sY, uw - 4, 6, signC); R(x + 2, sY, uw - 4, 1, '#ffffff'); A(0.5); R(x + 2, sY, uw - 4, 1, signC); A(1);
      for (let r = x + 5; r < x + uw - 6; r += 4) R(r, sY + 2, 2, 2, '#fff2c8');
      const open = rnd(k, 7) > 0.3;
      if (open) {
        halo(x + 4, sY + 8, uw - 8, 16, '#ffb84a', 2, 0.07, 3);
        R(x + 3, sY + 7, uw - 6, 17, '#ffc86a'); R(x + 3, sY + 7, uw - 6, 2, '#fff0b8');
        R(x + 6, sY + 13, 6, 11, '#8a5a33'); R(x + 6, sY + 13, 6, 1, '#c08850');
        for (let r = x + 14; r < x + uw - 6; r += 5) { R(r, sY + 10, 3, 4, ['#e53935', '#2a9a4a', '#ffe14d'][r % 3]); }
        R(x + uw - 12, sY + 16, 5, 8, '#5a3a2a');
      } else {
        R(x + 3, sY + 7, uw - 6, 17, '#5a5e6a');
        for (let r = sY + 8; r < shopB; r += 2) R(x + 3, r, uw - 6, 1, '#454852');
        R(x + 3, sY + 7, uw - 6, 1, '#8a8e9a');
      }
      x += uw; k++;
    }
    // dây điện chằng chịt
    wire(0, W, Math.round(H * 0.15), Math.round(H * 0.05), '#0a0a12');
    wire(0, W, Math.round(H * 0.17), Math.round(H * 0.07), '#14141e');
    wire(0, Math.round(W * 0.6), Math.round(H * 0.13), Math.round(H * 0.04), '#0a0a12');
    // vỉa hè xa + đường
    R(0, shopB, W, 3, '#5a5260'); R(0, shopB, W, 1, '#7a7280');
    R(0, shopB + 3, W, roadH, '#26262e');
    for (let xx = 4; xx < W; xx += 18) R(xx, shopB + 3 + (roadH >> 1), 8, 1, '#8a8a7a');
    A(0.08); R(0, shopB + 3, W, 2, '#ffc86a'); A(1);
    // xe máy chạy ngang thỉnh thoảng
    const c1 = W + 260, x1 = ((f * 3) % c1) - 24;
    if (x1 < W + 4) moto(x1, shopB + roadH - 9, 1, '#c8322e', '#ffe14d', '#3a7ad6');
    const c2 = W + 420, x2 = W - ((f * 2 + 140) % c2);
    if (x2 > -24) moto(x2, shopB + 1, -1, '#2a2a34', '#e53935', '#e8e4ee');
    // bó vỉa + vỉa hè gần
    R(0, curb, W, 3, '#8a8690'); R(0, curb, W, 1, '#b8b4bc'); R(0, curb + 3, W, 1, '#3a3640');
    tiles(curb + 4, W, H, 10, '#6a4a40', '#5e4038', '#4a322c');
    // đèn đường
    const lx = P ? W - 12 : Math.round(W * 0.86), ly = Math.round(H * (P ? 0.22 : 0.16));
    A(0.06);
    for (let s = 0; s < 3; s++) for (let y = ly + 3; y < H; y += 2) { const sp = Math.round((y - ly) * (0.25 + s * 0.12)); R(lx - 8 - sp, y, sp * 2 + 4, 2, '#ffd36a'); }
    A(1);
    R(lx + 1, ly - 2, 2, H, '#2a2a34'); R(lx + 1, ly - 2, 1, H, '#4a4a56');
    R(lx - 8, ly - 3, 11, 2, '#2a2a34'); R(lx - 11, ly - 2, 7, 3, '#1e1e26');
    halo(lx - 10, ly + 1, 5, 1, '#ffd36a', 4, 0.1, 2);
    R(lx - 10, ly + 1, 5, 1, '#fff2b0');
    A(0.18); R(lx - 22, H - 8, 30, 4, '#ffd36a'); A(1);
    // bàn trà: ghế + ấm + ly, đặt ở hai bên đáy
    const fy = curb + 4, room = H - fy;
    const sY = fy + Math.max(4, Math.round(room * 0.35)), legH = Math.max(4, Math.min(8, H - sY - 8));
    const lx0 = Math.round(W * 0.06);
    stool(lx0, sY, legH);
    // khay trà trên ghế thấp
    const tx = lx0 + 18;
    stool(tx, sY + 2, legH - 2);
    R(tx + 1, sY - 1, 12, 1, '#c9c4cc');
    R(tx + 2, sY - 8, 6, 7, '#e8e0d0'); R(tx + 2, sY - 8, 6, 1, '#ffffff'); R(tx + 3, sY - 6, 3, 2, '#2a5ab8');
    R(tx + 3, sY - 10, 4, 2, '#c9c0ae'); R(tx + 8, sY - 6, 2, 1, '#e8e0d0'); R(tx + 9, sY - 7, 1, 1, '#e8e0d0'); R(tx, sY - 6, 2, 3, '#c9c0ae');
    glassTea(tx + 9, sY - 7);
    // hơi nước
    const st = f % 8; A(0.4); R(tx + 4 + ((f >> 2) & 1), sY - 12 - (st >> 1), 1, 2, '#e8e4ee'); A(1);
    // ghế bên phải + ly trà đá
    const rx = W - 16 - (P ? 14 : Math.round(W * 0.18));
    stool(rx, sY + 1, legH - 1);
    glassTea(rx + 2, sY - 7); glassTea(rx + 8, sY - 6);
    if (W >= 260) { stool(Math.round(W * 0.62), sY + 3, legH - 2); R(Math.round(W * 0.62) + 3, sY, 8, 3, '#c8a050'); R(Math.round(W * 0.62) + 4, sY, 6, 1, '#e8c870'); }
  }

  /* ================================================================ 3. Sân Thượng Hoàng Hôn */
  function shirt(x, y, col, hi, dx, w, h) {
    // phơi: hàng trên cố định, hàng dưới lệch theo gió
    for (let j = 0; j < h; j++) {
      const o = Math.round(dx * j / h);
      const sleeve = j < 3;
      R(x + o - (sleeve ? 2 : 0), y + j, w + (sleeve ? 4 : 0), 1, j === 0 ? hi : col);
    }
    R(x + 1, y, 1, h, hi);
  }
  function sanThuong(W, H, f) {
    const P = portrait(W, H);
    const hz = Math.round(H * (P ? 0.56 : 0.6));
    const sky = ['#2e2156', '#3e2866', '#58307a', '#7a3a80', '#a8487e', '#d05e6e', '#ec7a58', '#f8a04e', '#ffc466'];
    const bh = hz / sky.length;
    for (let i = 0; i < sky.length; i++) {
      const y0 = Math.round(i * bh), y1 = Math.round((i + 1) * bh);
      R(0, y0, W, y1 - y0, sky[i]);
      if (i > 0) for (let x = (i % 2) * 2; x < W; x += 4) R(x, y0 - 1, 2, 1, sky[i]); // mép răng cưa bậc
    }
    // mặt trời sát chân trời
    const sx = Math.round(W * (P ? 0.7 : 0.66)), sy = hz - Math.round(H * 0.06), sr = Math.max(7, Math.min(14, Math.round(W * 0.05)));
    [[sr + 10, 0.08], [sr + 6, 0.1], [sr + 3, 0.14]].forEach(([r, a]) => { A(a); disc(sx, sy, r, '#ffe0a0'); });
    A(1); disc(sx, sy, sr, '#ffd27a'); disc(sx - 1, sy - 1, sr - 3, '#fff0c0');
    // mây mảnh ánh hồng
    for (let i = 0; i < 4; i++) {
      const cw = 20 + Math.round(rnd(i, 3) * 30), cy = Math.round(H * (0.1 + 0.08 * i) * (P ? 0.8 : 1));
      const cx = Math.round(((rnd(i, 4) * (W + 60)) + (f >> 3) * (i % 2 ? 1 : 0.5)) % (W + 60)) - 40;
      R(cx, cy, cw, 2, '#f3a0a0'); R(cx + 4, cy - 1, cw - 10, 1, '#ffd0b0'); R(cx + 2, cy + 2, cw - 4, 1, '#8a3a7a');
    }
    // chim bay
    for (let i = 0; i < 4; i++) {
      const bx = Math.round(((f * 0.5 + rnd(i, 5) * W * 1.5 + i * 30) % (W + 40)) - 20), by = Math.round(H * (0.06 + rnd(i, 6) * 0.16)) + ((f + i) % 8 < 4 ? 0 : 1);
      const up = ((f + i * 2) >> 1) % 2;
      R(bx, by, 1, 1, '#2a1830'); R(bx + 4, by, 1, 1, '#2a1830'); R(bx + 2, by + 1, 1, 1, '#2a1830');
      if (up) { R(bx - 1, by - 1, 1, 1, '#2a1830'); R(bx + 5, by - 1, 1, 1, '#2a1830'); R(bx + 1, by + 1, 1, 1, '#2a1830'); R(bx + 3, by + 1, 1, 1, '#2a1830'); }
      else { R(bx + 1, by, 1, 1, '#2a1830'); R(bx + 3, by, 1, 1, '#2a1830'); }
    }
    // phố xa 2 lớp
    for (let x = 0, k = 0; x < W; k++) {
      const w = 10 + Math.floor(rnd(k, 7) * 16), h = Math.round(H * 0.05 + rnd(k, 8) * H * 0.1);
      R(x, hz - h, w, h + 2, '#6a3a6e'); R(x, hz - h, w, 1, '#a85a74');
      for (let j = hz - h + 3; j < hz - 1; j += 4) for (let i = x + 2; i < x + w - 2; i += 4) if (rnd(i * 3 + j, k) > 0.75) R(i, j, 1, 2, '#ffcf73');
      x += w + 1;
    }
    const fy = Math.round(H * (P ? 0.74 : 0.72));
    for (let x = -4, k = 0; x < W; k++) {
      const w = 16 + Math.floor(rnd(k, 9) * 22), h = Math.round(H * 0.04 + rnd(k, 10) * H * 0.09);
      const top = fy - Math.round(H * 0.06) - h;
      R(x, top, w, fy - top, '#3a2246'); R(x, top, w, 1, '#c86a5a'); R(x + w - 1, top, 1, fy - top, '#2a1834');
      if (rnd(k, 11) > 0.6) { R(x + 3, top - 5, 7, 5, '#4a2e56'); R(x + 3, top - 5, 7, 1, '#e88a6a'); } // bồn nước xa
      if (rnd(k, 12) > 0.7) { R(x + w - 5, top - 9, 1, 9, '#2a1834'); R(x + w - 7, top - 7, 5, 1, '#2a1834'); } // ăng ten
      for (let j = top + 3; j < fy - 2; j += 4) for (let i = x + 2; i < x + w - 2; i += 4) if (rnd(i + j * 7, k + 3) > 0.82) R(i, j, 2, 1, '#ffb85a');
      x += w;
    }
    // dây phơi + quần áo bay nhẹ
    const ly = Math.round(H * (P ? 0.2 : 0.2)), sag = Math.max(3, Math.round(H * 0.025));
    wire(0, W, ly, sag, '#1e1428');
    const gust = [0, 1, 2, 2, 1, 0, -1, 0];
    const items = [[0.08, '#e8e4ee', '#ffffff', 9, 11], [0.22, '#d63330', '#ff7a6a', 8, 12], [0.36, '#2d7ad6', '#7ab8ff', 6, 14], [0.64, '#ffcf33', '#fff2a8', 9, 10], [0.8, '#3fa860', '#8ae0a0', 8, 12], [0.93, '#c86ad6', '#f0b0ff', 7, 9]];
    items.forEach(([t, c1, c2, w, h], i) => {
      if (W < 200 && (i === 2 || i === 3)) return;
      const ix = Math.round(t * W), tt = t * 2 - 1, iy = Math.round(ly + sag * (1 - tt * tt)) + 1;
      const dx = gust[((f >> 1) + i * 3) % 8];
      shirt(ix - (w >> 1), iy, c1, c2, dx, w, h);
      R(ix - (w >> 1), iy - 1, 1, 2, '#8a6a4a'); R(ix + (w >> 1) - 1, iy - 1, 1, 2, '#8a6a4a');
    });
    // lan can sân thượng + sàn
    const ph = Math.max(10, Math.round(H * 0.07));
    R(0, fy - ph, W, ph, '#b8907a'); R(0, fy - ph, W, 2, '#e8c0a0'); R(0, fy - ph + 2, W, 1, '#8a6a5a');
    for (let x = 6; x < W; x += 14) { R(x, fy - ph + 4, 1, ph - 5, '#a07a66'); if (rnd(x, 13) > 0.6) { A(0.3); R(x + 3, fy - ph + 3, 3, ph - 3, '#5a4a4a'); A(1); } }
    R(0, fy, W, 2, '#5a3e3a');
    tiles(fy + 2, W, H, 12, '#a86a58', '#9a5e4e', '#7a4a3e');
    A(0.12); for (let y = fy + 2; y < H; y += 12) R(0, y + 1, W, 1, '#ffd0a0'); A(1);
    // bồn nước inox bên trái
    const tw = Math.max(34, Math.min(56, Math.round(W * (P ? 0.4 : 0.2)))), th = Math.round(tw * 0.5);
    const tx = 3, ty = fy - Math.round(th * 0.75);
    R(tx + 4, ty + th, 2, fy + 6 - ty - th, '#3a3a46'); R(tx + tw - 6, ty + th, 2, fy + 6 - ty - th, '#3a3a46'); R(tx + 2, fy + 5, tw - 4, 2, '#2a2a34');
    A(0.3); R(tx + 2, fy + 7, tw, 3, '#2a1820'); A(1);
    R(tx, ty, tw, th, '#4a4656');
    const bands = [['#f4f2f8', 0.12], ['#d4d2dc', 0.28], ['#b0aebc', 0.52], ['#8e8a9c', 0.78], ['#6a6678', 1]];
    let yy = ty + 1;
    bands.forEach(([c, e]) => { const y2 = ty + Math.round(th * e) - 1; R(tx + 1, yy, tw - 2, y2 - yy + 1, c); yy = y2 + 1; });
    R(tx + tw - 8, ty + 2, 6, th - 4, '#e88a5a'); A(0.45); R(tx + tw - 12, ty + 2, 4, th - 4, '#e88a5a'); A(1);
    for (let i = 1; i < 4; i++) R(tx + Math.round(tw * i / 4), ty + 1, 1, th - 2, '#7a768a');
    R(tx + 1, ty + 1, 4, th - 2, '#ffffff'); R(tx + 2, ty + 2, 2, th - 4, '#e4e2ec');
    R(tx + Math.round(tw * 0.55), ty - 3, 5, 3, '#8e8a9c'); R(tx + Math.round(tw * 0.55), ty - 3, 5, 1, '#f4f2f8');
    // chậu cây trên lan can bên phải
    const pots = W >= 200 ? [0.74, 0.86, 0.95] : [0.84];
    pots.forEach((t, i) => {
      const px = Math.round(W * t) - 4, py = fy - ph - 6;
      R(px, py, 9, 6, '#8a3a2a'); R(px, py, 9, 1, '#c86a4a'); R(px + 1, py + 1, 1, 4, '#b0503a');
      const lc = ['#3f8a3a', '#2f6b2a', '#5aa850'];
      R(px + 1, py - 4, 3, 4, lc[i % 3]); R(px + 4, py - 6, 2, 6, lc[(i + 1) % 3]); R(px + 6, py - 4, 3, 4, lc[i % 3]); R(px + 4, py - 7, 1, 1, '#ffcf73');
    });
    // đồ trên sàn: chậu cây lớn + ghế nhựa đỏ ở góc phải, bóng đổ về phải-dưới
    const gy = fy + 2 + Math.round((H - fy) * 0.45);
    if (gy < H - 8) {
      const gx = W - 26;
      A(0.3); R(gx + 2, gy + 12, 18, 3, '#3a1a1a'); A(1);
      R(gx, gy, 16, 12, '#6a2a1e'); R(gx + 1, gy, 14, 11, '#b0503a'); R(gx + 1, gy, 14, 2, '#d8784a'); R(gx + 2, gy + 2, 1, 8, '#c86a4a');
      const lc = ['#2f6b2a', '#3f8a3a', '#5aa850'];
      for (let i = 0; i < 6; i++) { const lx = gx + 1 + i * 2 + (i % 2), lh = 6 + ((i * 5) % 7); R(lx, gy - lh, 2, lh, lc[i % 3]); R(lx, gy - lh, 1, 1, '#8ad070'); }
      if (W >= 200) {
        const cx = W - 52;
        A(0.3); R(cx + 2, gy + 11, 14, 2, '#3a1a1a'); A(1);
        R(cx, gy + 1, 13, 3, '#8a1e1c'); R(cx, gy + 1, 13, 1, '#ff7a5a'); R(cx + 1, gy + 4, 2, 7, '#c8322e'); R(cx + 10, gy + 4, 2, 7, '#8a1e1c'); R(cx + 3, gy + 6, 7, 1, '#8a1e1c');
      }
    }
  }

  /* ================================================================ 4. Lớp Học Giờ Ra Chơi */
  function windowSchool(x, y, w, h, f) {
    R(x - 2, y - 2, w + 4, h + 4, '#2e5a80'); R(x - 2, y - 2, w + 4, 1, '#6aa0c8');
    R(x, y, w, h, '#8fd0ff'); R(x, y + Math.round(h * 0.55), w, h - Math.round(h * 0.55), '#a8dcff');
    const cx = x + ((f >> 3) % (w + 14)) - 10;
    const l = Math.max(x, cx), r = Math.min(x + w, cx + 10); if (r > l) R(l, y + 3, r - l, 2, '#ffffff');
    // tán cây phượng/bàng
    for (let i = 0; i < 4; i++) { const bx = x + Math.round(rnd(i, 21) * w) - 4, by = y + h - 7 - Math.round(rnd(i, 22) * 5); R(bx, by, 10, 7, '#3f8a3a'); R(bx + 1, by, 6, 2, '#6ab85a'); }
    R(x, y + h - 2, w, 2, '#2f6b2a');
    if (rnd(x, 23) > 0.3) for (let i = 0; i < 3; i++) R(x + 3 + i * 6, y + h - 6 - i, 2, 1, '#e8433a'); // hoa phượng
    for (let i = 4; i < w; i += 5) R(x + i, y, 1, h, '#3a3a46');
    R(x, y + (h >> 1), w, 1, '#3a3a46');
    R(x - 4, y + h + 2, w + 8, 2, '#b8a070'); R(x - 4, y + h + 2, w + 8, 1, '#d8c890');
  }
  function wallFan(x, y, f) {
    R(x + 7, y - 6, 3, 7, '#c9c0a8'); R(x + 5, y - 8, 7, 3, '#8a8478');
    disc(x + 8, y + 8, 9, '#2a2a34'); disc(x + 8, y + 8, 8, '#e8e4ee');
    disc(x + 8, y + 8, 7, '#3a6ab0');
    const a0 = (f % 4) * Math.PI / 8;
    for (let b = 0; b < 3; b++) {
      const a = a0 + b * Math.PI * 2 / 3;
      for (let t = 2; t <= 6; t++) R(x + 8 + Math.cos(a) * t, y + 8 + Math.sin(a) * t, 2, 2, t < 4 ? '#8ac0ff' : '#c8e0ff');
    }
    for (let j = -7; j <= 7; j += 3) R(x + 1, y + 8 + j, 15, 1, '#e8e4ee');
    R(x + 7, y + 7, 3, 3, '#ffcf33'); R(x + 7, y + 7, 1, 1, '#fff2a8');
  }
  function desk(x, y, w) {
    R(x, y, w, 4, '#5a3820'); R(x, y, w, 3, '#b8804a'); R(x, y, w, 1, '#e0a868');
    R(x + 1, y + 4, w - 2, 5, '#8a5a33'); R(x + 1, y + 4, w - 2, 1, '#6a4428');
    R(x + 1, y + 9, 2, 6, '#5a3820'); R(x + w - 3, y + 9, 2, 6, '#4a2e1a');
    R(x - 1, y + 11, w + 2, 3, '#9a6a3c'); R(x - 1, y + 11, w + 2, 1, '#c08850'); // ghế băng
    R(x, y + 14, 2, 3, '#4a2e1a'); R(x + w - 2, y + 14, 2, 3, '#4a2e1a');
  }
  function lopHoc(W, H, f) {
    const P = portrait(W, H);
    const fy = Math.round(H * (P ? 0.72 : 0.68));
    const wy = fy - Math.max(14, Math.round(H * 0.12));
    R(0, 0, W, fy, '#e9dca2'); R(0, 0, W, 3, '#c8b880'); R(0, 3, W, 1, '#f8f0c8');
    R(0, wy, W, fy - wy, '#4f8a5a'); R(0, wy, W, 1, '#7ab884'); R(0, wy + 1, W, 1, '#3a6a44');
    // bảng đen
    const bw = Math.min(190, Math.round(W * (P ? 0.84 : 0.46)));
    const bh = Math.max(22, Math.min(50, Math.round(H * (P ? 0.18 : 0.24))));
    const bx = (W - bw) >> 1, by = P ? 9 : 8;
    R(bx - 3, by - 3, bw + 6, bh + 6, '#6a4428'); R(bx - 3, by - 3, bw + 6, 1, '#a87a48'); R(bx - 3, by - 3, 1, bh + 6, '#a87a48');
    R(bx, by, bw, bh, '#1f3d2c'); R(bx, by, bw, 1, '#2a5038');
    A(0.08); R(bx + 6, by + 4, Math.round(bw * 0.4), bh - 10, '#e8f0e0'); R(bx + Math.round(bw * 0.5), by + bh - 9, Math.round(bw * 0.4), 5, '#e8f0e0'); A(1);
    T('CỜ CARO', bx + 5, by + 6, '#f4f4ec');
    R(bx + 5, by + 12, TW('CỜ CARO'), 1, '#c8d8c0');
    T('14-11', bx + bw - TW('14-11') - 5, by + 6, '#e8e0a8');
    // ô 3×3 phấn với X O
    const gs = Math.max(4, Math.min(7, Math.round((bh - 18) / 3)));
    const gx = bx + bw - gs * 3 - 8, gy = by + bh - gs * 3 - 4;
    if (gy > by + 12) {
      for (let i = 1; i < 3; i++) { R(gx + i * gs, gy, 1, gs * 3, '#c8d8c0'); R(gx, gy + i * gs, gs * 3, 1, '#c8d8c0'); }
      const marks = 'XO.OX..XO';
      for (let i = 0; i < 9; i++) {
        const mx = gx + (i % 3) * gs + 1, my = gy + Math.floor(i / 3) * gs + 1, m = marks[i], q = gs - 3;
        if (m === 'X') { for (let t = 0; t <= q; t++) { R(mx + t, my + t, 1, 1, '#ff9a8a'); R(mx + q - t, my + t, 1, 1, '#ff9a8a'); } }
        else if (m === 'O') { R(mx, my, q + 1, 1, '#9ad0ff'); R(mx, my + q, q + 1, 1, '#9ad0ff'); R(mx, my, 1, q + 1, '#9ad0ff'); R(mx + q, my, 1, q + 1, '#9ad0ff'); }
      }
    }
    if (bh >= 30) { T('X - O', bx + 5, by + 17, '#c8d8c0'); }
    R(bx + 2, by + bh, bw - 4, 2, '#8a5a33'); R(bx + 8, by + bh - 1, 4, 1, '#ffffff'); R(bx + 14, by + bh - 1, 3, 1, '#ffe066'); R(bx + bw - 14, by + bh - 1, 6, 1, '#d8d0c8');
    // cửa sổ + nắng xiên + quạt tường
    let wins;
    if (P) {
      const ww = Math.round(W * 0.3), wh = Math.round(H * 0.11);
      wins = [[5, by + bh + 14, ww, wh]];
      wallFan(W - 24, by + bh + 16, f);
    } else {
      const ww = Math.max(18, Math.min(54, bx - 30)), wh = Math.round(Math.min(wy - 18, H * 0.3));
      const rwx = W - 6 - ww;
      wins = [[6, 10, ww, wh], [rwx, 10, ww, wh]];
      wallFan(bx + bw + Math.max(3, ((rwx - bx - bw - 17) >> 1)), by + 8, f);
    }
    wins.forEach(([x, y, w, h]) => windowSchool(x, y, w, h, f));
    // sàn gạch
    tiles(fy, W, H, 10, '#c9b48a', '#bba67c', '#a8946c');
    R(0, fy, W, 2, '#6a5a3a');
    // vệt nắng xiên từ cửa sổ trái: các dải bậc xuống-phải
    const w0 = wins[0];
    const y0 = w0[1] + w0[3] + 4;
    for (let s = 0; s < 2; s++) {
      A(0.1 + s * 0.06);
      const inset = s * 3;
      for (let y = w0[1] + inset; y < H; y += 2) {
        const dx = Math.round((y - w0[1]) * 0.55);
        if (y < w0[1] + w0[3]) continue;
        R(w0[0] + dx + inset, y, w0[2] - inset * 2, 2, '#fff4c0');
      }
    }
    A(1);
    void y0;
    // bàn ghế học sinh: 2 hàng, nhìn từ sau lưng
    const dw = 34, gap = 10, n = Math.max(1, Math.floor((W + gap) / (dw + gap))), off = Math.round((W - (n * dw + (n - 1) * gap)) / 2);
    const r1 = fy + Math.max(3, Math.round((H - fy) * 0.12)), r2 = H - 17;
    [r1, r2].forEach((ry, row) => {
      if (row === 1 && r2 - r1 < 20) return;
      for (let i = 0; i < n; i++) {
        const x = off + i * (dw + gap) + (row ? -(gap >> 1) : 0);
        desk(x, ry, dw);
        if ((i + row) % 2 === 0) { R(x + 4, ry - 1, 8, 2, '#f4f0e8'); R(x + 8, ry - 1, 1, 2, '#c8c0b8'); }
        if ((i + row) % 3 === 1) { R(x + dw - 10, ry - 2, 6, 3, '#e53935'); R(x + dw - 10, ry - 2, 6, 1, '#ff7b76'); }
        if ((i + row) % 3 === 2) { R(x + 14, ry, 9, 1, '#ffcf33'); R(x + 22, ry, 1, 1, '#2a1c1c'); }
      }
    });
  }

  /* ================================================================ 5. Mưa Đêm Mái Tôn */
  function muaDem(W, H, f) {
    const P = portrait(W, H);
    const gy = Math.round(H * (P ? 0.76 : 0.72));
    const sky = ['#0a0f24', '#0e142e', '#121a38', '#162042'];
    for (let i = 0; i < 4; i++) R(0, Math.round(i * gy / 4), W, Math.round(gy / 4) + 1, sky[i]);
    // nhà bên kia đường
    for (let x = -3, k = 0; x < W; k++) {
      const w = 26 + Math.floor(rnd(k, 31) * 24), top = Math.round(H * (P ? 0.16 : 0.14) + rnd(k, 32) * H * 0.14);
      R(x, top, w, gy - top, k % 2 ? '#161c34' : '#1a2140'); R(x, top, w, 1, '#2a3458'); R(x + w - 1, top, 1, gy - top, '#0c1022');
      for (let j = top + 4; j < gy - 12; j += 7) for (let i = x + 3; i < x + w - 5; i += 7) {
        const v = rnd(i * 13 + j, k);
        if (v > 0.72) { const on = !(v > 0.93 && ((f >> 3) + k) % 5 === 0); R(i, j, 4, 4, on ? (v > 0.8 ? '#d89a4a' : '#8a7a5a') : '#20263e'); R(i, j + 2, 4, 1, '#0c1022'); }
      }
      x += w;
    }
    // biển neon NET 24H nhấp nháy chậm
    const big = W >= 160 && H >= 130;
    const sc = big ? 2 : 1, txt = 'TIỆM 24H', tw = TW(txt) * sc;
    const nw = tw + 8 * sc, nh = 5 * sc + 8;
    const nx = P ? ((W - nw) >> 1) : Math.round(W * 0.62 - nw / 2), ny = Math.round(H * (P ? 0.2 : 0.2));
    const cyc = f % 64;
    const on = !(cyc >= 50 && cyc < 53) && cyc !== 55 && !(cyc >= 57 && cyc < 59);
    R(nx + 4, ny - 6, 1, 6, '#0c1022'); R(nx + nw - 5, ny - 6, 1, 6, '#0c1022');
    R(nx, ny, nw, nh, '#0a0c18');
    if (on) {
      halo(nx, ny, nw, nh, '#ff4fa8', 3, 0.08, 3);
      R(nx, ny, nw, 1, '#4ff0ff'); R(nx, ny + nh - 1, nw, 1, '#4ff0ff'); R(nx, ny, 1, nh, '#4ff0ff'); R(nx + nw - 1, ny, 1, nh, '#4ff0ff');
      A(0.4); T(txt, nx + 4 * sc, ny + 5, '#ffb0d8', sc); A(1);
      T(txt, nx + 4 * sc, ny + 4, '#ff4fa8', sc);
    } else {
      R(nx, ny, nw, 1, '#1a4a54'); R(nx, ny + nh - 1, nw, 1, '#1a4a54');
      T(txt, nx + 4 * sc, ny + 4, '#4a1a34', sc);
    }
    // mặt đường ướt
    R(0, gy, W, 2, '#3a4058'); R(0, gy, W, 1, '#5a6280');
    R(0, gy + 2, W, H - gy - 2, '#10131e');
    for (let y = gy + 5; y < H; y += 5) for (let x = (y * 7) % 23; x < W; x += 23) R(x, y, 6, 1, '#1a1f30');
    // vũng nước phản chiếu neon + cửa sổ
    const puddles = [[0.1, 0.4, 0.22], [0.55, 0.65, 0.3], [0.85, 0.85, 0.14]];
    puddles.forEach(([px, py, pw], pi) => {
      const cx = Math.round(W * px), cy = Math.round(gy + 4 + (H - gy - 8) * py), rx = Math.round(W * pw / 2), ry = Math.max(2, Math.round((H - gy) * 0.1));
      for (let j = -ry; j <= ry; j++) {
        const w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry)));
        R(cx - w, cy + j, w * 2, 1, '#1a2240');
        const ox = ((j + f) & 3) === 0 ? 1 : 0;
        if (on && Math.abs(cx - (nx + nw / 2)) < rx + nw / 2) { A(0.45); R(Math.max(cx - w, nx) + ox, cy + j, Math.max(0, Math.min(cx + w, nx + nw) - Math.max(cx - w, nx)), 1, (j & 1) ? '#ff4fa8' : '#4ff0ff'); A(1); }
      }
      R(cx - rx + 2, cy - ry, Math.max(1, rx - 2), 1, '#3a4a78');
      // vòng gợn
      for (let q = 0; q < 2; q++) {
        const r = (f + q * 4 + pi * 3) % 8, ex = cx + Math.round((rnd(pi * 9 + q, (f + q * 4 + pi * 3) >> 3) - 0.5) * rx);
        if (r < 6) { A(0.5 - r * 0.07); R(ex - r, cy, 1, 1, '#9ab8f0'); R(ex + r, cy, 1, 1, '#9ab8f0'); R(ex - (r >> 1), cy - 1, r + 1, 1, '#9ab8f0'); R(ex - (r >> 1), cy + 1, r + 1, 1, '#9ab8f0'); A(1); }
      }
    });
    // đồ dưới mái hiên: chồng ghế đỏ trái, xô hứng nước phải
    const sx = 6, sy = H - 22;
    for (let i = 0; i < 4; i++) { R(sx, sy - i * 3, 14, 3, '#8a1e1c'); R(sx + 1, sy - i * 3, 12, 1, '#e8433a'); }
    R(sx + 1, sy + 3, 2, 7, '#8a1e1c'); R(sx + 11, sy + 3, 2, 7, '#5a1210'); R(sx + 3, sy + 3, 8, 1, '#5a1210');
    const bx = W - 18, by = H - 14;
    R(bx, by, 11, 9, '#1e5aa8'); R(bx, by, 11, 1, '#7ab8ff'); R(bx + 1, by + 1, 1, 7, '#3a7ad6'); R(bx + 1, by + 1, 9, 2, '#0e1a3a');
    if (f % 6 < 2) { R(bx + 3, by + 1, 1, 1, '#c8e0ff'); R(bx + 7, by + 1, 1, 1, '#c8e0ff'); }
    // mưa rơi chéo
    const n = Math.round(W * H / 260);
    for (let i = 0; i < n; i++) {
      const sp = 5 + Math.floor(rnd(i, 41) * 4);
      const y = Math.round((rnd(i, 42) * (H + 20) + f * sp) % (H + 20)) - 10;
      const x = Math.round(((rnd(i, 43) * (W + 40) - y * 0.3) % (W + 40) + W + 40) % (W + 40)) - 10;
      const mid = y > H * 0.3 && y < H * 0.7 && i % 2;
      A(mid ? 0.25 : 0.55);
      const col = i % 5 ? '#8aa8dc' : '#c8dcff';
      R(x, y, 1, 2, col); if (sp > 6) R(x - 1, y + 2, 1, 2, col);
      if (y > gy + 2 && y < H && (i % 7 === 0)) { R(x - 1, y + 1, 1, 1, '#c8dcff'); R(x + 1, y + 1, 1, 1, '#c8dcff'); }
    }
    A(1);
    // mái hiên tôn ở đỉnh + nước nhỏ giọt
    const ah = Math.max(8, Math.round(H * (P ? 0.06 : 0.09)));
    const rib = ['#8a94a6', '#6a7488', '#4a5468', '#6a7488'];
    for (let x = 0; x < W; x++) R(x, 0, 1, ah, rib[x & 3]);
    for (let i = 0; i < W; i += 9) if (rnd(i, 44) > 0.55) { A(0.55); R(i, Math.round(rnd(i, 45) * (ah - 3)), 2 + Math.round(rnd(i, 46) * 4), 2, '#8a4a2a'); A(1); }
    R(0, ah, W, 2, '#2a3040'); R(0, ah, W, 1, '#b8c4d8');
    for (let x = 1; x < W; x += 8) {
      const len = Math.round(H * 0.22), d = (f * 4 + Math.round(rnd(x, 47) * len)) % len;
      R(x, ah + 2, 1, 1, '#a8c8f0');
      if (d < len - 2) { A(0.7); R(x, ah + 2 + d, 1, 2, '#a8c8f0'); A(1); }
    }
    // bóng đèn treo dưới hiên
    const lx = P ? 14 : Math.round(W * 0.12);
    R(lx, ah + 2, 1, 5, '#1a1a22');
    halo(lx - 1, ah + 7, 3, 3, '#ffc86a', 4, 0.07, 3);
    R(lx - 1, ah + 7, 3, 3, '#ffe9a8'); R(lx - 1, ah + 7, 1, 1, '#ffffff');
    // cột đỡ mái hai mép
    R(0, ah, 3, H, '#2a3040'); R(1, ah, 1, H, '#5a6480');
    R(W - 3, ah, 3, H, '#1a1f2c');
  }

  /* ================================================================ 6. Điện Kỳ Vương */
  function lantern(x, y, f, i) {
    const sw = [0, 1, 1, 1, 0, -1, -1, -1][((f >> 1) + i * 3) % 8];
    const ry = y - 2;
    // dây treo nghiêng nhẹ
    for (let j = 0; j < ry; j++) R(x + Math.round(sw * j / ry), j, 1, 1, '#3a1a0c');
    const lx = x + sw - 5, ly = y;
    halo(lx + 1, ly + 2, 9, 8, '#ffb43a', 4, 0.06, 3);
    R(lx + 2, ly - 2, 7, 2, '#c9962e'); R(lx + 2, ly - 2, 7, 1, '#ffe07a');
    R(lx + 1, ly, 9, 11, '#7a0e10'); R(lx, ly + 2, 11, 7, '#7a0e10');
    R(lx + 1, ly + 1, 9, 9, '#d8302a'); R(lx + 2, ly + 1, 2, 8, '#ff7a5a'); R(lx + 7, ly + 2, 2, 7, '#a8181a');
    R(lx + 5, ly + 1, 1, 9, '#ffcf5a'); A(0.5); R(lx + 3, ly + 3, 5, 5, '#ffe07a'); A(1);
    R(lx + 2, ly + 11, 7, 2, '#c9962e'); R(lx + 2, ly + 11, 7, 1, '#ffe07a');
    R(lx + 5, ly + 13, 1, 3, '#d8302a'); R(lx + 4, ly + 16, 3, 3, '#e8433a'); R(lx + 4, ly + 16, 1, 3, '#ff7a5a');
  }
  function column(x, top, bot, w) {
    R(x - 1, top, w + 2, 4, '#8a5a12'); R(x - 2, top, w + 4, 2, '#e0b040'); R(x - 2, top, w + 4, 1, '#fff0a0');
    R(x, top + 4, w, bot - top - 8, '#a81c1c');
    R(x, top + 4, Math.max(1, w >> 2), bot - top - 8, '#e0463a'); R(x + (w >> 2), top + 4, 1, bot - top - 8, '#c82a26');
    R(x + w - Math.max(1, w >> 2), top + 4, Math.max(1, w >> 2), bot - top - 8, '#6a0e10');
    // rồng vàng quấn: dải chéo bậc
    for (let y = top + 12; y < bot - 14; y += 24) for (let t = 0; t < w; t++) { R(x + t, y + (t >> 1), 1, 2, '#c9962e'); R(x + t, y + (t >> 1), 1, 1, t < (w >> 1) ? '#ffe07a' : '#e0b040'); }
    R(x - 2, bot - 4, w + 4, 4, '#8a7a6a'); R(x - 2, bot - 4, w + 4, 1, '#c8b8a0'); R(x - 3, bot - 1, w + 6, 1, '#4a3a2a');
  }
  function cungDien(W, H, f) {
    const P = portrait(W, H);
    const fy = Math.round(H * (P ? 0.76 : 0.72));
    R(0, 0, W, fy, '#5e0e12');
    // ô tường viền vàng
    const pw = 22;
    for (let x = 3; x < W; x += pw + 4) { R(x, 18, pw, fy - 24, '#6e1216'); R(x, 18, pw, 1, '#a8782a'); R(x, 18, 1, fy - 24, '#a8782a'); R(x + pw - 1, 18, 1, fy - 24, '#3a080a'); }
    // xà ngang chạm vàng
    const bh = Math.max(7, Math.round(H * 0.05));
    R(0, 0, W, bh, '#2e0608'); R(0, bh - 1, W, 1, '#c9962e');
    for (let x = 0; x < W; x += 8) { R(x + 1, 2, 3, bh - 5, '#c9962e'); R(x + 1, 2, 3, 1, '#ffe07a'); R(x + 5, (bh >> 1), 2, 1, '#8a5a12'); }
    // diềm rèm vàng có rủ múi
    const vy = bh, vh = Math.max(5, Math.round(H * 0.03));
    R(0, vy, W, vh, '#d8a02a'); R(0, vy, W, 1, '#ffe07a');
    for (let x = 0; x < W; x += 12) { R(x + 1, vy + vh, 10, 2, '#d8a02a'); R(x + 3, vy + vh + 2, 6, 1, '#b8801e'); R(x + 11, vy, 1, vh + 1, '#8a5a12'); }
    // hoành phi
    const hw = Math.min(120, Math.round(W * (P ? 0.66 : 0.4))), hh = Math.max(11, Math.min(18, Math.round(H * 0.07)));
    const hx = (W - hw) >> 1, hy = vy + vh + 6;
    R(hx - 2, hy - 2, hw + 4, hh + 4, '#c9962e'); R(hx - 2, hy - 2, hw + 4, 1, '#fff0a0'); R(hx - 2, hy + hh + 1, hw + 4, 1, '#6a4410');
    R(hx, hy, hw, hh, '#1a0606'); R(hx, hy, hw, 1, '#3a1010');
    const ng = Math.max(2, Math.min(4, Math.floor((hw - 8) / 14)));
    const gw = Math.floor((hw - 8) / ng);
    for (let g = 0; g < ng; g++) { // chữ triện vàng cách điệu
      const gx = hx + 4 + g * gw + ((gw - 9) >> 1), gyy = hy + ((hh - 9) >> 1);
      const s = Math.floor(rnd(g, 51) * 3);
      R(gx, gyy, 9, 1, '#ffd24a'); R(gx + 4, gyy, 1, 9, '#ffd24a'); R(gx + 1, gyy + 8, 7, 1, '#ffd24a');
      if (s === 0) { R(gx + 1, gyy + 3, 7, 1, '#ffd24a'); R(gx + 1, gyy + 5, 1, 3, '#ffd24a'); R(gx + 7, gyy + 5, 1, 3, '#ffd24a'); }
      else if (s === 1) { R(gx, gyy + 4, 9, 1, '#ffd24a'); R(gx + 2, gyy + 2, 1, 2, '#ffd24a'); R(gx + 6, gyy + 6, 1, 2, '#ffd24a'); }
      else { R(gx + 2, gyy + 2, 5, 1, '#ffd24a'); R(gx + 2, gyy + 2, 1, 4, '#ffd24a'); R(gx + 6, gyy + 4, 1, 4, '#ffd24a'); }
    }
    // rèm hai góc trên
    const cw = Math.max(16, Math.round(W * (P ? 0.2 : 0.12))), ch = Math.round(H * (P ? 0.36 : 0.5));
    const fold = ['#f4c848', '#e0a82a', '#b8801e', '#e0a82a'];
    for (let side = 0; side < 2; side++) {
      for (let j = 0; j < ch; j++) {
        const t = j / ch, w = Math.round(cw * (1 - t * 0.75)) + (j > ch * 0.55 ? Math.round((j - ch * 0.55) * 0.3) : 0);
        for (let s = 0; s < w; s += 3) {
          const x = side ? W - s - 3 : s, col = fold[((s / 3) | 0) % 4];
          R(x, vy + j, 3, 1, side ? (col === '#f4c848' ? '#e0a82a' : col) : col);
        }
      }
      const ty = vy + Math.round(ch * 0.55), tx = side ? W - Math.round(cw * 0.6) - 2 : Math.round(cw * 0.6) - 2;
      R(tx - 1, ty, 5, 3, '#c8201e'); R(tx, ty, 3, 1, '#ff6a5a'); R(tx + 1, ty + 3, 1, 4, '#c8201e'); R(tx, ty + 7, 3, 3, '#e8433a');
    }
    // cột son
    const colW = Math.max(8, Math.round(W * 0.05));
    const cols = [Math.round(W * 0.03) + cw - 6, W - Math.round(W * 0.03) - cw + 6 - colW];
    if (W >= 280) cols.push(Math.round(W * 0.27) - (colW >> 1), Math.round(W * 0.73) - (colW >> 1));
    cols.forEach((x) => column(x, vy + vh + 2, fy + 2, colW));
    // sàn gạch hoa + bậc
    R(0, fy, W, 3, '#c9962e'); R(0, fy, W, 1, '#fff0a0'); R(0, fy + 3, W, 2, '#5a3a0e');
    const ts = 16, y0 = fy + 5;
    for (let y = y0, r = 0; y < H; y += ts, r++) for (let x = -((r % 2) * 8), i = 0; x < W; x += ts, i++) {
      R(x, y, ts, ts, '#e8d3a0'); R(x, y, ts, 1, '#f8ecc8'); R(x, y, 1, ts, '#c8b07a');
      R(x + 6, y + 3, 4, 10, '#b02a22'); R(x + 3, y + 6, 10, 4, '#b02a22'); R(x + 7, y + 6, 2, 4, '#e0b040'); R(x + 6, y + 7, 4, 2, '#e0b040');
      R(x + 1, y + 1, 2, 2, '#2a6a5a'); R(x + ts - 2, y + ts - 2, 2, 2, '#2a6a5a');
    }
    A(0.25); R(0, y0, W, Math.min(ts, H - y0), '#3a0a0c'); A(1);
    // thảm đỏ chạy giữa
    const cwid = Math.round(W * (P ? 0.36 : 0.26)), cx = (W - cwid) >> 1;
    R(cx, y0, cwid, H - y0, '#9a1418'); R(cx, y0, 2, H - y0, '#e0b040'); R(cx + cwid - 2, y0, 2, H - y0, '#a87a20');
    for (let y = y0 + 6; y < H; y += 10) R(cx + 5, y, cwid - 10, 1, '#b8282a');
    // đỉnh đồng + khói hương hai bên đáy
    [Math.round(W * 0.1), W - Math.round(W * 0.1) - 12].forEach((x, i) => {
      const y = H - 18;
      R(x + 1, y, 10, 2, '#e0b040'); R(x, y + 2, 12, 6, '#a8782a'); R(x, y + 2, 12, 1, '#ffe07a'); R(x + 1, y + 3, 2, 5, '#e0b040');
      R(x + 1, y + 8, 2, 4, '#6a4410'); R(x + 9, y + 8, 2, 4, '#6a4410'); R(x + 3, y - 3, 1, 3, '#a8782a'); R(x + 8, y - 3, 1, 3, '#a8782a');
      for (let k = 0; k < 4; k++) { const t = (f + k * 5 + i * 3) % 20; A(0.45 - t * 0.02); R(x + 5 + [0, 1, 1, 0, -1, -1][(t >> 1) % 6], y - 3 - t, 2, 2, '#e8dcc8'); }
      A(1);
    });
    // đèn lồng đung đưa
    const lp = W >= 280 ? [0.14, 0.38, 0.62, 0.86] : [0.24, 0.76];
    const ly = vy + vh + Math.round(H * (P ? 0.12 : 0.22));
    lp.forEach((t, i) => lantern(Math.round(W * t), ly + (i % 2) * 3, f, i));
  }

  /* ================================================================ đăng ký + mount */
  const PAINT = { r_quan_net: quanNet, r_tra_da: traDa, r_san_thuong: sanThuong, r_lop_hoc: lopHoc, r_mua_dem: muaDem, r_cung_dien: cungDien };
  const LIST = [
    { id: 'r_quan_net', name: 'Tiệm Đêm Sài Gòn' }, { id: 'r_tra_da', name: 'Vỉa Hè Trà Đá' }, { id: 'r_san_thuong', name: 'Sân Thượng Hoàng Hôn' },
    { id: 'r_lop_hoc', name: 'Lớp Học Giờ Ra Chơi' }, { id: 'r_mua_dem', name: 'Mưa Đêm Mái Tôn' }, { id: 'r_cung_dien', name: 'Điện Kỳ Vương' },
  ];

  function paint(ctx, id, W, H, frame) {
    W = Math.max(1, W | 0); H = Math.max(1, H | 0);
    const fn = PAINT[id] || quanNet;
    const prev = C; C = ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
    try { fn(W, H, Math.max(0, frame | 0)); } finally { ctx.restore(); C = prev; }
  }

  function mount(canvas, id) {
    let cur = PAINT[id] ? id : 'r_quan_net', frame = 0, timer = null, ro = null, W = 0, H = 0, stopped = false;
    const ctx = canvas.getContext('2d');
    const mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (!canvas.style.imageRendering) canvas.style.imageRendering = 'pixelated';
    function fit() {
      const r = canvas.getBoundingClientRect();
      const cw = r.width || canvas.clientWidth || 390, ch = r.height || canvas.clientHeight || 844;
      let k = Math.max(cw, ch) >= 1500 ? 4 : 3;
      const clamp = (v) => Math.max(90, Math.min(520, v));
      const w = clamp(Math.round(cw / k)), h = clamp(Math.round(ch / k));
      if (w !== W || h !== H) { W = w; H = h; canvas.width = W; canvas.height = H; return true; }
      return false;
    }
    const visible = () => !document.hidden && canvas.isConnected && (canvas.offsetParent !== null || getComputedStyle(canvas).position === 'fixed');
    function draw() { if (!stopped) paint(ctx, cur, W, H, frame); }
    function tick() { if (!visible()) return; frame++; fit(); draw(); }
    function start() {
      if (timer) { clearInterval(timer); timer = null; }
      if (stopped) return;
      if (!(mq && mq.matches)) timer = setInterval(tick, 125);
    }
    fit(); draw(); start();
    if (root.ResizeObserver) { ro = new ResizeObserver(() => { if (fit()) draw(); }); ro.observe(canvas); }
    const onVis = () => { if (!document.hidden) { fit(); draw(); } };
    document.addEventListener('visibilitychange', onVis);
    const onMq = () => { draw(); start(); };
    if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }
    return {
      set(nid) { if (PAINT[nid]) { cur = nid; fit(); draw(); } },
      stop() {
        stopped = true; if (timer) clearInterval(timer); timer = null;
        if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
        if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onMq); else if (mq.removeListener) mq.removeListener(onMq); }
      },
    };
  }

  root.CaroRooms = { list: LIST, paint, mount };
})(window);
