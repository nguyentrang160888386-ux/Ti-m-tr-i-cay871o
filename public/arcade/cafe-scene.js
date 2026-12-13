/* Cảnh quán net pixel (Canvas 2D, 224×152 px nguồn, phóng nearest-neighbor).
   Góc nhìn: chính diện hơi cao, đứng sau lưng khách nhìn vào dãy máy CRT kê sát tường.
   Ánh sáng chính trên-trái (cửa sổ); ban đêm phủ tối rồi vẽ lại màn hình + biển LED để chúng phát sáng.
   API: const sc = CafeScene(canvas); sc.set({ time:'day'|'night', seats:[{look,state,sel,code,talk}] }); sc.slot(i) → % vùng ghế. */
(function (root) {
  'use strict';
  const P = root.Px;
  const W = 224, H = 152, WALL = 62;
  const ROWY = [86, 130];
  const CHAIR = ['#d63330', '#1e6fc4', '#2f8034', '#ff8f1f'];

  function CafeScene(canvas, opts) {
    const o = opts || {};
    canvas.width = W; canvas.height = H;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    let st = { time: 'day', seats: [] };
    let dark = 0, frame = 0, timer = null;
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); };
    const rnd = (i, k) => { let s = (i * 374761393 + k * 668265263) >>> 0; s = Math.imul(s ^ (s >>> 13), 1274126177); return ((s ^ (s >>> 16)) >>> 0) / 4294967296; };

    function layout(n) {
      const per = Math.ceil(Math.max(n, 2) / 2), sw = W / per, dw = Math.min(46, sw - 6);
      const out = [];
      for (let i = 0; i < n; i++) {
        const row = i < per ? 0 : 1, col = row ? i - per : i;
        const cnt = row ? n - per : per;
        const off = (W - cnt * sw) / 2;
        out.push({ cx: Math.round(off + sw * col + sw / 2), y: ROWY[row], dw: Math.round(dw), row });
      }
      return out;
    }

    /* ------------------------------------------------------------ tường */
    function wall() {
      R(0, 0, W, WALL, '#d9c7a0');
      for (let x = 3; x < W; x += 8) R(x, 0, 1, 46, '#cdb98f');
      R(0, 0, W, 2, '#bfa97e');
      R(0, 46, W, 1, '#b07a48'); R(0, 47, W, 14, '#8a5a33');
      for (let x = 0; x < W; x += 12) R(x, 47, 1, 14, '#6b4528');
      R(0, 61, W, 2, '#4a2e1a');
      // ổ điện + dây điện chạy dọc tường
      R(0, 40, W, 1, '#5a4a3a');
      // đèn tuýp
      R(96, 2, 32, 3, '#8a8a96'); R(97, 3, 30, 1, dark > 0.5 ? '#6a6a7a' : '#fffbe8');
    }
    function windowBox(night) {
      const x = 8, y = 8, w = 44, h = 32;
      R(x - 2, y - 2, w + 4, h + 4, '#6b4528'); R(x - 1, y - 1, w + 2, 1, '#8a5a33');
      if (night) {
        R(x, y, w, h, '#16204a'); R(x, y + h - 8, w, 8, '#1c2a5c');
        for (let i = 0; i < 9; i++) { const sx = x + 2 + rnd(i, 1) * (w - 4), sy = y + 2 + rnd(i, 2) * (h - 12); if ((frame + i * 3) % 14 > 1) R(sx, sy, 1, 1, '#fff6c8'); }
        P.drawIcon(c, 'moon', x + w - 16, y + 3);
        // mái nhà phố
        R(x, y + h - 6, 14, 6, '#0d1430'); R(x + 16, y + h - 9, 12, 9, '#0d1430'); R(x + 30, y + h - 5, 14, 5, '#0d1430');
        R(x + 19, y + h - 6, 2, 2, '#ffcf33'); R(x + 34, y + h - 3, 2, 1, '#ffcf33');
      } else {
        R(x, y, w, h, '#9fd3ff'); R(x, y + h - 9, w, 9, '#c4e6ff');
        const cx = x + ((frame >> 2) % (w + 16)) - 12;
        [[0, 0, 10, 3], [2, -2, 6, 2], [14, 6, 8, 2]].forEach(([a, b, ww, hh]) => {
          const xx = cx + a; const l = Math.max(x, xx), r = Math.min(x + w, xx + ww); if (r > l) R(l, y + 8 + b, r - l, hh, '#fff');
        });
        R(x, y + h - 6, 14, 6, '#7a8a9a'); R(x + 16, y + h - 9, 12, 9, '#8a9aaa'); R(x + 30, y + h - 5, 14, 5, '#7a8a9a');
      }
      // song sắt cửa sổ
      for (let i = 1; i < 7; i++) R(x + i * 6, y, 1, h, '#2f2f3a');
      R(x, y + 14, w, 1, '#2f2f3a');
      R(x - 3, y + h + 2, w + 6, 2, '#8a5a33');
    }
    function sign(lit) {
      const x = 68, y = 4, w = 88, h = 19;
      R(x, y, w, h, '#3a2a2a'); R(x + 1, y + 1, w - 2, h - 2, '#140c0e');
      for (let i = 0; i < w; i += 3) {
        const on = ((i / 3 + frame) % 4 === 0) && lit;
        R(x + i, y, 1, 1, on ? '#ffe14d' : '#5a3a1a'); R(x + w - 1 - i, y + h - 1, 1, 1, on ? '#ffe14d' : '#5a3a1a');
      }
      const t = 'TIỆM TRÁI CÂY';
      P.text(c, t, x + ((w - P.textW(t)) >> 1), y + 8, lit ? '#ff5a4f' : '#a8403a');
      if (lit) { c.globalAlpha = 0.25; P.text(c, t, x + ((w - P.textW(t)) >> 1), y + 9, '#ff9b8a'); c.globalAlpha = 1; }
      // dây treo
      R(x + 10, 0, 1, y, '#3a3a44'); R(x + w - 11, 0, 1, y, '#3a3a44');
    }
    function prices() {
      const x = 172, y = 8, w = 46, h = 34;
      R(x - 2, y - 2, w + 4, h + 4, '#6b4528');
      R(x, y, w, h, '#1f4a33'); R(x, y, w, 1, '#2d6046');
      P.text(c, 'XOÀI 20K', x + 4, y + 5, '#ffffff');
      P.text(c, 'CAM 15K', x + 4, y + 14, '#ffe066');
      P.text(c, 'ÉP 18K', x + 4, y + 24, '#9be7ff');
    }
    function clock() {
      const x = 160, y = 8;
      R(x + 1, y, 5, 7, '#2a1c1c'); R(x, y + 1, 7, 5, '#2a1c1c'); R(x + 1, y + 1, 5, 5, '#fff8ea');
      R(x + 3, y + 2, 1, 2, '#2a1c1c'); R(x + 3, y + 3, 2, 1, '#2a1c1c');
    }
    function poster() {
      const x = 56, y = 24;
      R(x, y, 10, 16, '#2a1c1c'); R(x + 1, y + 1, 8, 14, '#8346c9'); R(x + 1, y + 9, 8, 6, '#3b2e48');
      R(x + 3, y + 3, 4, 4, '#ffcf33'); R(x + 4, y + 11, 2, 3, '#ff7b76'); R(x + 2, y + 13, 6, 1, '#fff');
    }
    function floor() {
      for (let y = WALL + 1; y < H; y += 8) for (let x = 0; x < W; x += 8) R(x, y, 8, 8, ((x + y) >> 3) % 2 ? '#bda983' : '#ab9670');
      for (let y = WALL + 1; y < H; y += 8) R(0, y, W, 1, '#9a8560');
    }

    /* ------------------------------------------------------------ máy + khách */
    const GAMES = 3;
    function screen(s, i, x, y, w, h) {
      const k = s.state;
      if (k === 'out' || k === 'empty') { R(x, y, w, h, '#0b0b10'); R(x + 1, y + 1, 3, 1, '#2a2a36'); return; }
      if (k === 'hacked') {
        R(x, y, w, h, '#1240a8');
        R(x + 3, y + 3, 1, 1, '#fff'); R(x + 3, y + 6, 1, 1, '#fff'); R(x + 6, y + 3, 1, 4, '#fff'); R(x + 7, y + 2, 1, 1, '#fff'); R(x + 7, y + 7, 1, 1, '#fff');
        for (let r = 0; r < 3; r++) R(x + 10, y + 3 + r * 2, w - 13, 1, '#9ec5ff');
        return;
      }
      if (s.code) {
        R(x, y, w, h, '#05140a');
        for (let r = 0; r < h - 1; r += 2) { const len = 3 + Math.floor(rnd(i * 31 + r, frame >> 1) * (w - 5)); R(x + 1, y + 1 + r, len, 1, r === ((frame >> 1) % (h - 1)) - (((frame >> 1) % (h - 1)) % 2) ? '#c8ffd2' : '#3ddc5c'); }
        return;
      }
      const g = (s.look >>> 3) % GAMES, f = frame + i * 5;
      if (g === 0) { // game nông trại / phiêu lưu
        R(x, y, w, h, '#7cc7ff'); R(x, y + h - 4, w, 4, '#43a047'); R(x, y + h - 4, w, 1, '#7ad27e');
        R(x + 2 + (f % (w - 5)), y + h - 7, 3, 3, '#ff8f1f'); R(x + w - 5, y + 2, 3, 3, '#ffe14d');
      } else if (g === 1) { // bắn súng
        R(x, y, w, h, '#2a2430'); R(x, y + h - 4, w, 4, '#4a3a2a');
        R(x + 2 + ((f * 3) % (w - 4)), y + 3, 2, 3, '#b0b0c0');
        R(x + (w >> 1), y + (h >> 1) - 2, 1, 5, '#ff4f4f'); R(x + (w >> 1) - 2, y + (h >> 1), 5, 1, '#ff4f4f');
      } else { // MOBA
        R(x, y, w, h, '#1d3a24'); R(x + 1, y + h - 2, w - 2, 1, '#3f6a42'); R(x + 1, y + 1, 1, h - 2, '#3f6a42');
        R(x + 2 + (f % 6), y + h - 4 - (f % 6), 2, 2, '#56b8ff'); R(x + w - 5 - (f % 5), y + 2 + (f % 5), 2, 2, '#ff5a4f');
      }
    }
    function monitor(s, i, cx, y) {
      const mw = 22, mh = 17, x = cx - (mw >> 1), my = y - mh;
      R(x - 1, my - 1, mw + 2, mh + 2, '#3a3328');
      R(x, my, mw, mh, '#d8d0c0'); R(x, my, mw, 1, '#f0ead8'); R(x, my, 1, mh, '#ece4d0'); R(x, my + mh - 1, mw, 1, '#b0a690');
      R(x + mw - 5, my + mh - 3, 2, 1, s.state === 'out' || s.state === 'empty' ? '#5a1a18' : '#5cff7a');
      R(cx - 4, y, 8, 2, '#b0a690');
      screen(s, i, x + 2, my + 2, mw - 4, mh - 5);
      if (s.sel && (frame >> 1) % 2 === 0) { c.strokeStyle = '#ffe14d'; c.lineWidth = 1; c.strokeRect(x - 1.5, my - 1.5, mw + 3, mh + 3); }
    }
    function desk(cx, y, dw) {
      const x = cx - (dw >> 1);
      R(x, y, dw, 3, '#c08850'); R(x, y, dw, 1, '#d9a06a');
      R(x, y + 3, dw, 9, '#8a5a33'); R(x, y + 11, dw, 1, '#5a3a20');
      R(x + 2, y + 1, 4, 1, '#3a3328'); // con chuột
      // ly trà đá / mì ly
      if ((cx * 7) % 3 === 0) { R(x + dw - 6, y - 4, 4, 5, '#e8f4ff'); R(x + dw - 6, y - 4, 4, 1, '#b0d0e8'); R(x + dw - 5, y - 2, 2, 2, '#c08850'); }
      else if ((cx * 7) % 3 === 1) { R(x + dw - 6, y - 4, 4, 5, '#e53935'); R(x + dw - 6, y - 4, 4, 1, '#ffcf33'); }
    }
    function person(s, i, cx, y) {
      if (s.state === 'empty' || s.state === 'out') return;
      const slump = s.state === 'hacked' ? 2 : 0;
      P.drawBack(c, s.look, cx - 8, y - 3 + slump, { gray: s.state === 'hacked' });
    }
    function talkBubble(cx, y) {
      const bx = cx + 6, by = y - 27;
      R(bx, by, 11, 7, '#2a1c1c'); R(bx + 1, by + 1, 9, 5, '#fff'); R(bx + 2, by + 7, 2, 2, '#2a1c1c'); R(bx + 2, by + 6, 1, 2, '#fff');
      const d = (frame >> 1) % 4;
      for (let k = 0; k < 3; k++) R(bx + 2 + k * 3, by + 3, 1, 1, k < d ? '#2a1c1c' : '#c9b6e4');
    }
    function chair(i, cx, y, empty) {
      const col = CHAIR[i % CHAIR.length], x = cx - 7, cy = y + (empty ? 2 : 7);
      R(x + 1, cy, 12, 1, '#2a1c1c'); R(x, cy + 1, 14, 7, '#2a1c1c');
      R(x + 1, cy + 1, 12, 6, col); R(x + 2, cy + 1, 10, 1, P.lighten(col, 0.35));
      R(x + 3, cy + 3, 8, 1, P.lighten(col, -0.3));
      if (empty) { R(x + 1, cy + 8, 2, 5, '#2a1c1c'); R(x + 11, cy + 8, 2, 5, '#2a1c1c'); }
    }
    function arrow(cx, y) {
      const b = (frame >> 1) % 2, x = cx - 3, ay = y - 33 + b;
      R(x, ay, 7, 1, '#2a1c1c'); R(x + 1, ay + 1, 5, 1, '#ffe14d'); R(x + 2, ay + 2, 3, 1, '#ffe14d'); R(x + 3, ay + 3, 1, 1, '#ffe14d');
      R(x - 1, ay + 1, 1, 1, '#2a1c1c'); R(x + 7, ay + 1, 1, 1, '#2a1c1c'); R(x + 1, ay + 2, 1, 1, '#2a1c1c'); R(x + 5, ay + 2, 1, 1, '#2a1c1c'); R(x + 2, ay + 3, 1, 1, '#2a1c1c'); R(x + 4, ay + 3, 1, 1, '#2a1c1c'); R(x + 3, ay + 4, 1, 1, '#2a1c1c');
    }
    const glowCol = (s) => (s.state === 'hacked' ? '#3a78ff' : s.code ? '#3ddc5c' : s.state === 'out' || s.state === 'empty' ? null : '#9fd3ff');

    function render() {
      const target = st.time === 'night' ? 1 : 0;
      dark += (target - dark) * (reduce ? 1 : 0.25);
      if (Math.abs(target - dark) < 0.02) dark = target;
      const night = dark > 0.5;
      wall(); windowBox(night); sign(true); clock(); prices(); poster(); floor();
      const L = layout(st.seats.length);
      const draw = (row) => L.forEach((p, i) => { if (p.row !== row) return; const s = st.seats[i]; desk(p.cx, p.y, p.dw); monitor(s, i, p.cx, p.y); person(s, i, p.cx, p.y); chair(i, p.cx, p.y, s.state === 'empty' || s.state === 'out'); });
      draw(0); draw(1);
      if (dark > 0) {
        c.fillStyle = `rgba(10,8,36,${0.66 * dark})`; c.fillRect(0, 0, W, H);
        // nguồn sáng: màn hình, biển LED, đèn ngoài cửa sổ
        sign(true);
        c.globalAlpha = 0.5 * dark; windowBox(true); c.globalAlpha = 1;
        L.forEach((p, i) => {
          const s = st.seats[i], g = glowCol(s);
          if (g) {
            // quầng sáng bậc pixel: 3 lớp thu hẹp dần, hắt xuống bàn + người
            [[22, 4, 0.07], [16, 2, 0.09], [11, 0, 0.12]].forEach(([hw, up, a]) => {
              c.globalAlpha = a * dark;
              R(p.cx - hw, p.y - 17 - up, hw * 2, 14 + up * 2, g);
              R(p.cx - hw + 3, p.y - 3, hw * 2 - 6, 12 - up, g);
            });
            c.globalAlpha = 1;
          }
          monitor(s, i, p.cx, p.y);
          if (g) { c.globalAlpha = 0.55 * dark; person(s, i, p.cx, p.y); c.globalAlpha = 1; }
        });
      }
      L.forEach((p, i) => { const s = st.seats[i]; if (s.sel) arrow(p.cx, p.y); if (s.talk && s.state === 'idle') talkBubble(p.cx, p.y); });
    }

    function loop() { frame++; render(); }
    const api = {
      set(next) { st = Object.assign({}, st, next); if (reduce || !timer) render(); },
      slot(i) {
        const L = layout(st.seats.length), p = L[i]; if (!p) return null;
        const top = p.y - 27, bot = p.y + 16;
        return { left: ((p.cx - p.dw / 2) / W) * 100, top: (top / H) * 100, width: (p.dw / W) * 100, height: ((bot - top) / H) * 100, row: p.row };
      },
      start() { if (!timer && !reduce) timer = setInterval(loop, 125); render(); },
      stop() { clearInterval(timer); timer = null; },
      W, H,
    };
    if (o.autostart !== false) api.start();
    return api;
  }
  root.CafeScene = CafeScene;
})(window);
