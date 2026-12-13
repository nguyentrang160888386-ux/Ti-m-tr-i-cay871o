/* Cờ Caro – đồ trang trí hồ sơ: khung avatar, huy hiệu bậc hạng, ribbon danh hiệu.
   Vẽ pixel bằng SVG <rect> (crispEdges), cạnh sắc, sáng trên-trái, không gradient/blur.
   Phụ thuộc: arcade/pixel.js (window.Px) cho avatar khách 16×16.
   Thiết kế: caro/docs/META_DESIGN.md (mục 1.4, 3, 4) + caro/docs/UI_REDESIGN.md (mục 2, 6). */
(function (root) {
  'use strict';

  const OUT = '#0b0810';
  const SIDE = { x: '#e8432f', o: '#2f86e0' };
  const RARITY = { common: '#9a9aa8', rare: '#3d8bff', epic: '#a05cf0', legendary: '#ffc400', unique: '#ff5a2e' };

  /* ------------------------------------------------------------ lưới màu */
  function Grid(w, h) {
    const c = new Array(w * h).fill(null);
    return {
      w, h, c,
      ok: (x, y) => x >= 0 && y >= 0 && x < w && y < h,
      set(x, y, v) { if (this.ok(x, y)) c[y * w + x] = v; },
      get(x, y) { return this.ok(x, y) ? c[y * w + x] : null; },
      rect(x, y, ww, hh, v) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) this.set(i, j, v); },
      body() {
        let s = '';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w;) {
            const v = c[y * w + x];
            if (!v) { x++; continue; }
            let e = x + 1;
            while (e < w && c[y * w + e] === v) e++;
            s += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${v}"/>`;
            x = e;
          }
        }
        return s;
      },
    };
  }
  const K = (x, y) => (y + 16) * 128 + (x + 16);
  const UK = (k) => [(k % 128) - 16, Math.floor(k / 128) - 16];

  /* Bản đồ ký tự → ô vật liệu. mirror: hàng là nửa trái, tự lật sang phải. */
  function cellsOf(rows, ox, oy, mirror, flip) {
    const m = new Map();
    rows.forEach((r, y) => {
      let row = mirror ? r + r.split('').reverse().join('') : r;
      if (flip) row = row.split('').reverse().join('');
      for (let x = 0; x < row.length; x++) if (row[x] !== '.') m.set(K(x + (ox || 0), y + (oy || 0)), row[x]);
    });
    return m;
  }
  /* Đóng dấu cụm vật liệu lên lưới: vật liệu [sáng, giữa, tối] tự đổ bóng theo cạnh
     (cạnh trên/trái sáng, dưới/phải tối), chuỗi '#hex' là màu phẳng; 'o' = viền.
     ol: viền ngoài tự động 1 px (4 hướng) quanh cụm. */
  function stamp(g, cells, pals, ol) {
    const at = (x, y) => cells.get(K(x, y));
    for (const [k, m] of cells) {
      const [x, y] = UK(k);
      const p = m === 'o' ? (pals.o || ol || OUT) : pals[m];
      if (!p) continue;
      let col = p;
      if (Array.isArray(p)) {
        const u = at(x, y - 1) !== m, l = at(x - 1, y) !== m, d = at(x, y + 1) !== m, r = at(x + 1, y) !== m;
        col = (u || l) ? p[0] : (d || r) ? p[2] : p[1];
      }
      g.set(x, y, col);
    }
    if (ol) {
      for (const [k] of cells) {
        const [x, y] = UK(k);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (!cells.has(K(x + dx, y + dy))) g.set(x + dx, y + dy, ol); });
      }
    }
  }
  /* Các điểm trên vòng thứ k (0 = mép ngoài), đi theo chiều kim đồng hồ từ góc trên-trái. */
  function ringPts(k, n) {
    const a = k, b = n - 1 - k, p = [];
    for (let x = a; x <= b; x++) p.push([x, a, 't']);
    for (let y = a + 1; y <= b; y++) p.push([b, y, 'r']);
    for (let x = b - 1; x >= a; x--) p.push([x, b, 'b']);
    for (let y = b - 1; y > a; y--) p.push([a, y, 'l']);
    return p;
  }
  const isCorner = (x, y, k, n) => (x === k || x === n - 1 - k) && (y === k || y === n - 1 - k);
  const NORM = { t: [0, 1], r: [-1, 0], b: [0, -1], l: [1, 0] };

  /* chữ số 3×5 để khắc số mùa / số tuần */
  const DIG = {
    0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'],
    3: ['##.', '..#', '.#.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '##.', '..#', '##.'],
    6: ['.##', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'],
    9: ['###', '#.#', '###', '..#', '##.'], S: ['###', '#..', '###', '..#', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  };
  function digits(g, str, x, y, col) {
    String(str).split('').forEach((ch, i) => {
      const gl = DIG[ch]; if (!gl) return;
      gl.forEach((r, j) => { for (let q = 0; q < 3; q++) if (r[q] === '#') g.set(x + i * 4 + q, y + j, col); });
    });
  }
  /* Bảng khắc: nền + viền + chữ, căn giữa theo cx */
  function plate(g, str, cx, y, P) {
    const tw = String(str).length * 4 - 1, w = tw + 4, x = Math.round(cx - w / 2);
    g.rect(x, y, w, 7, P.ol);
    g.rect(x + 1, y + 1, w - 2, 5, P.face);
    g.rect(x + 1, y + 1, w - 2, 1, P.hi);
    g.rect(x + 1, y + 5, w - 2, 1, P.sh);
    digits(g, str, x + 2, y + 1, P.ink);
  }
  /* lấp lánh hình chữ thập: size 1 (5 px) hoặc 2 (9 px) */
  function sparkle(g, x, y, size, col, core) {
    for (let i = 1; i <= size; i++) { g.set(x - i, y, col); g.set(x + i, y, col); g.set(x, y - i, col); g.set(x, y + i, col); }
    g.set(x, y, core || '#ffffff');
  }

  /* ------------------------------------------------------------ khung nền dùng chung 24×24 */
  // P: ol (viền ngoài), hi/mid (vòng 1 sáng/tối), mid2/sh (vòng 2), inner (vòng 3), back + backSh (ô avatar)
  function baseFrame(g, P, chamfer) {
    const N = 24;
    ringPts(0, N).forEach(([x, y]) => g.set(x, y, chamfer && isCorner(x, y, 0, N) ? null : P.ol));
    ringPts(1, N).forEach(([x, y, s]) => g.set(x, y, chamfer && isCorner(x, y, 1, N) ? P.ol : (s === 't' || s === 'l') ? P.hi : P.mid));
    ringPts(2, N).forEach(([x, y, s]) => g.set(x, y, (s === 't' || s === 'l') ? (P.mid2 || P.mid) : P.sh));
    ringPts(3, N).forEach(([x, y]) => g.set(x, y, P.inner || P.ol));
    g.rect(4, 4, 16, 16, P.back || '#3b2e48');
    g.rect(4, 4, 16, 1, P.backSh || '#271f30');
    g.rect(4, 4, 1, 16, P.backSh || '#271f30');
  }
  const BACK = { back: '#3b2e48', backSh: '#271f30' };

  /* ------------------------------------------------------------ họa tiết từng khung */
  const CUP = [ // cốc trà đá 8×10
    'oooooooo',
    'ohwwwwwo',
    'ohIIiTto',
    'ohIiTTto',
    'oTTTTTto',
    'odTTTTto',
    '.ohTTto.',
    '.odTTto.',
    '.oTTtto.',
    '..oooo..',
  ];
  const CUP_PAL = { o: '#1c2a2e', h: '#ffffff', w: '#d8f0ff', I: '#f4fbff', i: '#a8d8f0', T: '#d9892b', t: '#9c5a14', d: '#bff0ff' };
  const LENS = ['.oooooo.', 'oLwwLLLo', 'owLLLLLo', 'oLLLLLlo', '.oLLLlo.', '..oooo..'];
  const TROPHY = ['oooooooo', 'oyyYYYOo', 'oyYYYYOo', '.oyYYOo.', '..oYOo..', '..oYOo..', '.oooooo.', '.oyYYOo.', 'oooooooo'];
  const TROPHY_PAL = { o: '#3a2400', y: '#fff2a8', Y: '#ffcf33', O: '#c88a00' };
  const DRAGON_R = [ // đầu rồng nhìn sang phải 8×6
    '..HH....',
    '.RDDDD..',
    'RDDkDDDD',
    'RDDDDDWW',
    '.RDDRRR.',
    '..DDDD..',
  ];
  const DRAGON_F = [ // đầu rồng chính diện, nửa trái 6×7
    'H.....',
    'HH.DDD',
    '.RDDDD',
    'RDwkDD',
    'RDDDDD',
    '.DDDDN',
    '..WDRR',
  ];
  const PEARL = ['.PP.', 'PPPP', 'PPPP', '.PP.'];

  const FRAME_DEF = {
    f_none: { n: 1 },
    f_go: { n: 1 }, f_tra_da: { n: 1 }, f_led: { n: 6 }, f_kinh_can: { n: 8 }, f_tuan: { n: 1 },
    f_chuoi: { n: 4 }, f_hoi: { n: 4 }, f_long_ngai: { n: 2 }, f_doc_ton: { n: 8 }, f_neon_shop: { n: 8 },
  };

  const DRAW = {
    f_none(u) {
      ringPts(3, 24).forEach(([x, y]) => u.set(x, y, OUT));
      u.rect(4, 4, 16, 16, BACK.back);
      u.rect(4, 4, 16, 1, BACK.backSh); u.rect(4, 4, 1, 16, BACK.backSh);
    },
    f_go(u, o) {
      baseFrame(u, { ol: '#2a1810', hi: '#d8a066', mid: '#8a5a33', mid2: '#a86c3a', sh: '#5a3820', inner: '#2a1810', ...BACK });
      // vân gỗ + vết xước
      [[6, 1, '#b07a44'], [7, 1, '#b07a44'], [14, 2, '#6b4528'], [15, 2, '#6b4528'], [1, 8, '#b07a44'], [2, 14, '#6b4528'],
        [21, 7, '#6b4528'], [22, 15, '#5a3820'], [9, 21, '#6b4528'], [10, 21, '#6b4528'], [16, 22, '#5a3820'],
        [11, 1, '#f0c890'], [12, 2, '#f0c890'], [1, 17, '#f0c890'], [2, 18, '#a86c3a']].forEach(([x, y, c]) => u.set(x, y, c));
      // đinh bạc 4 góc
      [[1, 1], [21, 1], [1, 21], [21, 21]].forEach(([x, y]) => {
        u.set(x, y, '#ffffff'); u.set(x + 1, y, '#b8b8c8'); u.set(x, y + 1, '#b8b8c8'); u.set(x + 1, y + 1, '#5a5a6a');
      });
    },
    f_tra_da(u, o, ov) {
      baseFrame(u, { ol: '#0e2e2c', hi: '#8ff0de', mid: '#2fb8a0', mid2: '#3fcab0', sh: '#1a7464', inner: '#0e2e2c', ...BACK }, true);
      // gân nhựa đúc
      for (let i = 5; i < 20; i += 4) { u.set(i, 2, '#1a7464'); u.set(2, i, '#1a7464'); u.set(i, 21, '#145a4e'); u.set(21, i, '#145a4e'); }
      stamp(ov, cellsOf(CUP, 15, 13), CUP_PAL);
      ov.set(14, 19, '#bff0ff'); ov.set(14, 20, '#7ac8e8'); // giọt đọng chảy
    },
    f_led(u, o) {
      const N = 24, RGB = ['#ff3b5c', '#ff9a2e', '#ffe14d', '#3bff7a', '#3bc8ff', '#b46cff'];
      ringPts(0, N).forEach(([x, y]) => u.set(x, y, isCorner(x, y, 0, N) ? null : '#05040a'));
      // phím cơ: mỗi phím 4 px, khe 1 px
      const r1 = ringPts(1, N), r2 = ringPts(2, N);
      r1.forEach(([x, y, s], i) => u.set(x, y, isCorner(x, y, 1, N) ? '#05040a' : (i % 5 === 4) ? '#05040a' : (i % 5 === 0) ? '#9a9ab4' : (s === 't' || s === 'l') ? '#5a5a70' : '#3a3a4a'));
      r2.forEach(([x, y, s]) => u.set(x, y, (s === 't' || s === 'l') ? '#34344a' : '#1c1c26'));
      // dải LED chạy (vòng trong) + hắt lên khe phím
      const r3 = ringPts(3, N);
      r3.forEach(([x, y], i) => u.set(x, y, RGB[(Math.floor(i / 5) + 6 - (o.anim % 6)) % 6]));
      r1.forEach(([x, y], i) => { if (i % 5 === 4 && !isCorner(x, y, 1, N)) u.set(x, y, RGB[(Math.floor(i / 5) + 6 - (o.anim % 6)) % 6]); });
      u.rect(4, 4, 16, 16, '#1c1422'); u.rect(4, 4, 16, 1, '#120d18'); u.rect(4, 4, 1, 16, '#120d18');
    },
    f_kinh_can(u, o, ov) {
      baseFrame(u, { ol: '#1c0c2c', hi: '#d0a8ff', mid: '#8346c9', mid2: '#a05cf0', sh: '#4a2470', inner: '#1c0c2c', ...BACK }, true);
      // đinh vàng giữa các cạnh
      [[1, 11], [21, 11], [11, 21]].forEach(([x, y]) => { u.set(x, y, '#fff2a8'); u.set(x + 1, y, '#ffc400'); u.set(x, y + 1, '#ffc400'); u.set(x + 1, y + 1, '#9c7000'); });
      // gọng kính vắt qua đỉnh: càng kính ôm xuống hai bên
      const G = '#1a1420';
      for (let x = 0; x <= 3; x++) ov.set(x, 2, G);
      for (let x = 20; x <= 23; x++) ov.set(x, 2, G);
      ov.set(0, 3, G); ov.set(0, 4, G); ov.set(23, 3, G); ov.set(23, 4, G);
      const LP = { o: G, L: '#a8dcf8', l: '#6aaad8', w: '#ffffff' };
      stamp(ov, cellsOf(LENS, 3, 0), LP);
      stamp(ov, cellsOf(LENS, 13, 0), LP);
      ov.set(11, 1, G); ov.set(12, 1, G); ov.set(11, 2, G); ov.set(12, 2, G); // cầu kính
      ov.set(11, 1, '#4a3a58');
      // ánh loé quét chéo qua tròng trái
      const f = o.anim % 8;
      if (f < 5) { const gx = 4 + f; [[gx, 4], [gx + 1, 3], [gx + 2, 2], [gx + 3, 1]].forEach(([x, y]) => { if (x >= 4 && x <= 9) ov.set(x, y, '#ffffff'); }); }
      if (f === 5) sparkle(ov, 18, 1, 1, '#ffffff');
    },
    f_tuan(u, o, ov) {
      const g = o.gray;
      baseFrame(u, g ? { ol: '#2a2830', hi: '#b8b4c0', mid: '#7a7484', mid2: '#8e8898', sh: '#4a4652', inner: '#2a2830', ...BACK }
        : { ol: '#262a34', hi: '#ffffff', mid: '#aab2c0', mid2: '#c8d0dc', sh: '#6c7484', inner: '#262a34', ...BACK }, true);
      // vạch bạc đánh bóng
      if (!g) { u.set(5, 1, '#ffffff'); u.set(6, 1, '#e8eef6'); u.set(1, 5, '#ffffff'); }
      const TP = g ? { o: '#2a2830', y: '#d8d4dc', Y: '#a8a2b0', O: '#6a6474' } : TROPHY_PAL;
      // bệ đỡ cúp
      stamp(ov, cellsOf(TROPHY, 8, 15), TP);
      if (!g) { ov.set(9, 16, '#ffffff'); }
      // tai cúp
      [[7, 16], [7, 17], [16, 16], [16, 17]].forEach(([x, y]) => ov.set(x, y, TP.o));
      ov.set(6, 16, TP.o); ov.set(17, 16, TP.o); ov.set(6, 17, TP.Y); ov.set(17, 17, TP.O); ov.set(6, 18, TP.o); ov.set(17, 18, TP.o);
      if (o.week != null) plate(ov, String(o.week).slice(-2), 18, 0, g
        ? { ol: '#2a2830', face: '#6a6474', hi: '#8e8898', sh: '#4a4652', ink: '#e8e4ee' }
        : { ol: '#262a34', face: '#3d4a66', hi: '#56688a', sh: '#26304a', ink: '#ffffff' });
    },
    f_chuoi(u, o, ov) {
      baseFrame(u, { ol: '#120808', hi: '#7a4a3a', mid: '#3a2220', mid2: '#4a2a26', sh: '#241412', inner: '#120808', ...BACK }, true);
      const f = o.anim % 4;
      // vết nứt than hồng: đổi sáng theo nhịp
      const hot = f % 2 ? '#ffcf33' : '#ff7a1a', warm = f % 2 ? '#ff7a1a' : '#c8401a';
      [[5, 1, hot], [6, 2, warm], [13, 1, warm], [14, 2, hot], [19, 2, warm], [1, 6, hot], [2, 7, warm], [2, 12, hot], [1, 13, warm],
        [21, 5, warm], [22, 6, hot], [21, 11, hot], [22, 12, warm]].forEach(([x, y, c]) => u.set(x, y, c));
      // lửa bốc từ cạnh dưới (4 khung)
      const H = [9, 8, 6, 4, 5, 3, 4, 6, 5, 3, 2, 3, 5, 6, 4, 3, 5, 4, 3, 5, 6, 8, 9, 7];
      const cells = new Map();
      for (let x = 1; x <= 22; x++) {
        const w = [0, 1, 0, -1][(x + f) % 4] + [0, 0, 1, 1][(x * 3 + f) % 4];
        const h = Math.max(1, H[(x + 24) % 24] + w);
        for (let d = 0; d < h; d++) {
          const y = 22 - d; const depth = h - 1 - d; // 0 = đỉnh lưỡi lửa
          cells.set(K(x, y), depth === 0 ? 'r' : depth === 1 ? 'O' : (depth >= 4 && x > 2 && x < 21) ? 'w' : 'Y');
        }
      }
      stamp(ov, cells, { r: '#d8341e', O: '#ff8a1f', Y: '#ffd23a', w: '#fff2a8' });
      for (const [k] of cells) { const [x, y] = UK(k); if (!cells.has(K(x, y - 1)) && y - 1 >= 0) ov.set(x, y - 1, '#5a1008'); }
      // tàn lửa bay lên
      [[4, 12 - f * 2], [18, 13 - ((f + 2) % 4) * 2], [11, 14 - ((f + 1) % 4) * 2]].forEach(([x, y]) => ov.set(x, y, f % 2 ? '#ffd23a' : '#ff8a1f'));
    },
    f_hoi(u, o, ov) {
      const c = o.color || '#43a047', Lt = root.Px.lighten;
      baseFrame(u, { ol: Lt(c, -0.8), hi: Lt(c, 0.1), mid: Lt(c, -0.4), mid2: Lt(c, -0.25), sh: Lt(c, -0.6), inner: Lt(c, -0.8), ...BACK }, true);
      // đinh tán vàng 2 góc dưới
      [[1, 21], [21, 21]].forEach(([x, y]) => { u.set(x, y, '#fff2a8'); u.set(x + 1, y, '#ffc400'); u.set(x, y + 1, '#ffc400'); u.set(x + 1, y + 1, '#9c7000'); });
      // cán cờ gỗ + núm vàng ở góc trên-trái
      for (let y = 1; y <= 13; y++) { ov.set(1, y, '#2a1810'); ov.set(2, y, y % 4 === 1 ? '#c48a52' : '#8a5a33'); ov.set(3, y, '#2a1810'); }
      ov.set(2, 14, '#2a1810');
      ov.set(2, 0, '#ffe14d'); ov.set(1, 0, '#9c7000'); ov.set(3, 0, '#9c7000');
      // dải cờ đuôi én bay: dải trắng giữa, sóng 2 cột một bậc
      const f = o.anim % 4, cells = new Map();
      for (let i = 0; i < 13; i++) {
        const x = 4 + i, wv = (Math.floor(i / 3) + f) % 2, y0 = 1 + wv;
        for (let j = 0; j < 5; j++) {
          if (i >= 11 && j === 2) continue;
          if (i === 12 && (j === 1 || j === 3)) continue;
          cells.set(K(x, y0 + j), j === 0 ? 'h' : j === 2 ? 'w' : j === 4 ? 's' : 'm');
        }
      }
      stamp(ov, cells, { h: Lt(c, 0.5), m: Lt(c, 0.15), w: '#fff8e0', s: Lt(c, -0.3) }, Lt(c, -0.8));
      // hình thoi vàng gần cán (biểu tượng Hội)
      const wv0 = (0 + f) % 2;
      [[5, 2], [6, 1], [6, 2], [6, 3], [7, 2]].forEach(([x, y]) => ov.set(x, y + 1 + wv0, '#ffcf33'));
      ov.set(6, 2 + wv0, '#fff2a8');
    },
    f_long_ngai(u, o, ov) {
      baseFrame(u, { ol: '#3a2400', hi: '#fff2a8', mid: '#e0a800', mid2: '#ffc400', sh: '#9c6a00', inner: '#3a2400', ...BACK }, true);
      // chạm vảy rồng dọc thân khung
      ringPts(2, 24).forEach(([x, y], i) => { if (i % 3 === 0) u.set(x, y, '#b88600'); });
      ringPts(1, 24).forEach(([x, y], i) => { if (i % 3 === 1 && !isCorner(x, y, 1, 24)) u.set(x, y, '#ffe680'); });
      // mây cuộn 2 góc dưới
      [[1, 20], [20, 20]].forEach(([x, y]) => { u.set(x + 1, y, '#9c6a00'); u.set(x + 2, y + 1, '#9c6a00'); u.set(x + 1, y + 2, '#9c6a00'); u.set(x + 1, y + 1, '#fff2a8'); });
      // lưỡng long chầu ngọc trên đỉnh
      const DP = { H: ['#fff8d0', '#f0dca0', '#b89a50'], D: ['#ffe680', '#ffc400', '#b87800'], R: '#d8341e', k: '#1a0a00', W: '#ffffff' };
      stamp(ov, cellsOf(DRAGON_R, 1, 0), DP, '#3a2400');
      stamp(ov, cellsOf(DRAGON_R, 15, 0, false, true), DP, '#3a2400');
      stamp(ov, cellsOf(PEARL, 10, 1), { P: ['#ffb08a', '#ff5a2e', '#a8231a'] }, '#3a2400');
      ov.set(10, 2, '#ffffff'); ov.set(11, 1, '#ffffff');
      // số mùa khắc dưới
      plate(ov, o.season != null ? o.season : 1, 12, 17, { ol: '#3a2400', face: '#a8231a', hi: '#d8341e', sh: '#6e0e0a', ink: '#ffe14d' });
      if (o.anim % 2) { sparkle(ov, 3, 9, 1, '#fff8d0'); sparkle(ov, 20, 15, 1, '#fff8d0'); }
      else { sparkle(ov, 21, 7, 1, '#fff8d0'); }
    },
    f_doc_ton(u, o, ov) {
      // khung sơn son, rồng vàng quấn quanh (vòng 1–2), vòng trong son đỏ
      const N = 24;
      ringPts(0, N).forEach(([x, y]) => u.set(x, y, isCorner(x, y, 0, N) ? null : '#2a0a06'));
      ringPts(3, N).forEach(([x, y]) => u.set(x, y, '#2a0a06'));
      u.rect(4, 4, 16, 16, BACK.back); u.rect(4, 4, 16, 1, BACK.backSh); u.rect(4, 4, 1, 16, BACK.backSh);
      const r1 = ringPts(1, N), r2 = ringPts(2, N);
      r1.forEach(([x, y, s], i) => u.set(x, y, isCorner(x, y, 1, N) ? '#c8281e' : (i % 4 === 0) ? '#ffc400' : (s === 't' || s === 'l') ? '#fff2a8' : '#ffd23a'));
      r2.forEach(([x, y, s], i) => u.set(x, y, (i % 3 === 1) ? '#e8a800' : (s === 't' || s === 'l') ? '#e03424' : '#9c1810'));
      // vây đỏ son nhô ra mép ngoài
      ringPts(0, N).forEach(([x, y], i) => { if (i % 6 === 3 && !isCorner(x, y, 0, N)) u.set(x, y, '#ff5a2e'); });
      // vuốt rồng bám vào mép ô avatar
      [[3, 9], [4, 9], [4, 10], [20, 13], [19, 13], [19, 14], [9, 20], [9, 19], [10, 19], [3, 15], [4, 15]].forEach(([x, y]) => ov.set(x, y, '#ffd23a'));
      [[4, 11], [19, 15], [11, 19], [5, 15]].forEach(([x, y]) => ov.set(x, y, '#2a0a06'));
      // đầu rồng chính diện trên đỉnh
      stamp(ov, cellsOf(DRAGON_F, 6, 0, true), { H: ['#fff8d0', '#f0dca0', '#b89a50'], D: ['#fff2a8', '#ffc400', '#b87800'], R: '#e8432f', k: '#1a0a00', w: '#ffffff', W: '#ffffff', N: '#5a2a00' }, '#2a0a06');
      // tên mùa
      plate(ov, 'S' + (o.season != null ? o.season : 1), 12, 17, { ol: '#2a0a06', face: '#ffc400', hi: '#fff2a8', sh: '#9c6a00', ink: '#8c1410' });
      // lấp lánh 8 khung
      const SP = [[2, 4], [21, 3], [22, 11], [21, 20], [5, 22], [2, 19], [1, 12], [18, 22]];
      const a = o.anim % 8;
      sparkle(ov, SP[a][0], SP[a][1], 2, '#fff2a8');
      const b = SP[(a + 3) % 8]; sparkle(ov, b[0], b[1], 1, '#ffe14d');
    },
    f_neon_shop(u, o) {
      const N = 24, f = o.anim % 8;
      const pinkOn = [1, 1, 1, 0, 1, 1, 0, 1][f], cyanOn = [1, 0, 1, 1, 1, 1, 1, 0][f];
      ringPts(0, N).forEach(([x, y]) => u.set(x, y, isCorner(x, y, 0, N) ? null : '#05040a'));
      ringPts(2, N).forEach(([x, y]) => u.set(x, y, '#1a0f22'));
      const PK = pinkOn ? ['#ffd0ec', '#ff4fa8'] : ['#8a3a6a', '#6a2452'];
      const CY = cyanOn ? ['#d8fbff', '#3fe8ff'] : ['#2a7a8a', '#1f5a6a'];
      ringPts(1, N).forEach(([x, y, s], i) => u.set(x, y, isCorner(x, y, 1, N) ? '#1a0f22' : (s === 't' && x < 12) || (s === 'l' && y < 12) ? PK[0] : PK[1]));
      ringPts(3, N).forEach(([x, y, s]) => u.set(x, y, isCorner(x, y, 3, N) ? '#1a0f22' : (s === 't' && x < 12) || (s === 'l' && y < 12) ? CY[0] : CY[1]));
      // đầu điện cực + kẹp ống
      [[11, 22], [12, 22]].forEach(([x, y]) => u.set(x, y, '#1a0f22')); u.set(10, 22, '#9a9aa8'); u.set(13, 22, '#9a9aa8');
      [[1, 6], [22, 6], [1, 17], [22, 17]].forEach(([x, y]) => u.set(x, y, '#6a6a80'));
      // hắt sáng xuống bảng (không blur: chấm dither)
      if (pinkOn) for (let i = 4; i < 20; i += 2) { u.set(i, 2, '#4a1838'); u.set(2, i, '#4a1838'); }
      if (cyanOn) for (let i = 5; i < 20; i += 2) { u.set(i, 21, '#123a48'); u.set(21, i, '#123a48'); }
      u.rect(4, 4, 16, 16, '#1c1422'); u.rect(4, 4, 16, 1, '#120d18'); u.rect(4, 4, 1, 16, '#120d18');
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

  function guestBody(seed, dead) {
    const P = root.Px;
    if (!P) return '';
    return P.guest(seed >>> 0, { scale: 1, dead: !!dead, gray: !!dead }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  }
  const cache = new Map();
  function avatar(frameId, lookSeed, scale, opts) {
    const o = Object.assign({ side: null, anim: 0, dead: false }, opts || {});
    const id = DRAW[frameId] ? frameId : 'f_none';
    const n = FRAME_DEF[id].n;
    o.anim = ((o.anim | 0) % n + n) % n;
    const s = Math.max(1, Math.round(scale || 3));
    const key = [id, lookSeed, s, o.side, o.anim, o.dead ? 1 : 0, o.gray ? 1 : 0, o.week, o.season, o.color].join('|');
    if (cache.has(key)) return cache.get(key);
    const under = Grid(24, 24), over = Grid(24, 24);
    DRAW[id](under, o, over);
    if (o.side && SIDE[o.side]) {
      const c = SIDE[o.side];
      ringPts(3, 24).forEach(([x, y]) => under.set(x, y, c));
      if (id === 'f_none') ringPts(2, 24).forEach(([x, y]) => under.set(x, y, OUT));
    }
    const body = under.body() + `<g transform="translate(4 4)">${guestBody(lookSeed, o.dead)}</g>` + over.body();
    const out = `<svg class="px ava-frame-svg fr-${id}" viewBox="0 0 24 24" width="${24 * s}" height="${24 * s}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
    if (cache.size > 600) cache.clear();
    cache.set(key, out);
    return out;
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
    if (t.divisions <= 1) {
      return { tier: t, div: 0, label: t.name, next: nxt ? nxt.min : null, prevMin: t.min };
    }
    const span = nxt.min - t.min, step = span / t.divisions;
    const idx = Math.min(t.divisions - 1, Math.floor((e - t.min) / step));
    const lo = t.min + Math.round(step * idx), hi = idx + 1 < t.divisions ? t.min + Math.round(step * (idx + 1)) : nxt.min;
    const div = t.divisions - idx;
    return { tier: t, div, label: `${t.name} ${ROMAN[div]}`, next: hi, prevMin: lo };
  }

  /* Huy hiệu 20×20: dáng khiên đổi theo bậc (trứng → gỗ → sắt → cánh → vương miện → rồng). */
  const BADGE_PAL = {
    ga_mo: { E: ['#ffffff', '#e4e0e8', '#a8a2b4'], K: ['#fff2a8', '#ffd23a', '#d89a10'], R: ['#ffb060', '#ff8a1f', '#c8601a'], p: '#ff9bb0' },
    tan_thu: { P: ['#e0a870', '#a86c3a', '#6b4528'], Q: ['#d09a60', '#94602f', '#5a3820'], I: ['#e8e8f0', '#9a9aa8', '#5a5a6a'] },
    linh_phong_may: { M: ['#8ae08e', '#43a047', '#24602a'], B: ['#d8dce6', '#8a90a0', '#4a505e'], G: ['#d8fbff', '#5cd8f0', '#1f7a9a'] },
    dan_choi_net: { M: ['#8fd0ff', '#2f86e0', '#1a4f99'], B: ['#ffffff', '#c0c8d4', '#6a7282'], G: ['#fff2a8', '#ffcf33', '#c88a00'] },
    cao_thu_quan: { M: ['#d0a8ff', '#a05cf0', '#5e2ea0'], B: ['#fff2a8', '#ffcf33', '#a87800'], G: ['#ffd0ec', '#ff4fa8', '#a8236a'], W: ['#ffffff', '#e4dcf0', '#9a8cb4'], V: ['#ffffff', '#d8cee8', '#8c7ea8'] },
    cao_thu: { M: ['#ffc080', '#ff8a1f', '#b0501a'], B: ['#fff2a8', '#ffcf33', '#a87800'], G: ['#d8fbff', '#3fd8ff', '#1a7a9a'], W: ['#ffffff', '#ece4dc', '#a89a8c'], V: ['#ffffff', '#e0d8ce', '#9a8c7e'], C: ['#fff2a8', '#ffcf33', '#a87800'] },
    dai_cao_thu: { M: ['#ff8a73', '#e53935', '#8c1c18'], B: ['#fff2a8', '#ffcf33', '#a87800'], G: ['#fff2a8', '#ffe14d', '#b88a00'], W: ['#ffffff', '#ece6ea', '#a89aa4'], V: ['#ffffff', '#e0d8dc', '#9a8c96'], C: ['#fff2a8', '#ffcf33', '#a87800'] },
    ky_thanh: { M: ['#fff2a8', '#ffc400', '#a87800'], B: ['#ffffff', '#e8e4ee', '#9a94aa'], G: ['#ff9a8a', '#e8243a', '#8c0c1c'], W: ['#ffffff', '#fff2c8', '#c8a868'], V: ['#ffffff', '#ffeab0', '#b8985a'], C: ['#fff8d0', '#ffd23a', '#b88a00'] },
    ky_vuong: { M: ['#ff7a5a', '#c8281e', '#6e0e0a'], B: ['#fff2a8', '#ffc400', '#9c6a00'], G: ['#ffe680', '#ff9a1a', '#a84800'], N: ['#ff7a8a', '#d83a50', '#7a1428'], b: ['#fff2a8', '#ffc400', '#9c6a00'], C: ['#fff8d0', '#ffd23a', '#b88a00'] },
  };
  const BADGE_OL = { ga_mo: '#3a2c2c', tan_thu: '#2a1810', linh_phong_may: '#14241a', dan_choi_net: '#0b1f45', cao_thu_quan: '#1c0c2c', cao_thu: '#2e1404', dai_cao_thu: '#2e0808', ky_thanh: '#3a2400', ky_vuong: '#2a0606' };

  const BADGE_SHAPE = {
    ga_mo: [
      '.........K', '........KK', '......KKKK', '.....KKKKK', '....KKKKKK', '....KKKoKK', '....KpKKKR', '....KKKKKR',
      '...EE.KKKK', '...EEEoEEE', '..EEEEEEEE', '..EEEEEEEE', '..EEEEEEEE', '..EEEEEEEE', '..EEEEEEEE', '...EEEEEEE',
      '...EEEEEEE', '....EEEEEE', '......EEEE',
    ],
    tan_thu: [
      '..........', '.......PPP', '.....QQPPP', '....PQQPPP', '...PPQQPPP', '...PPQQPII', '..QPPQQPII',
      '..QPPQQIII', '..QPPQQIII', '..QPPQQPII', '...PPQQPII', '...PPQQPPP', '....PQQPPP', '.....QQPPP', '.......PPP',
    ],
    linh_phong_may: [
      '..........', '...MMMMMMM', '...MMMMMMM', '...MMMMMMM', '...MMMMMMM', '...MMMMMMM', '...MMMMMMM',
      '...MMMMMMM', '...MMMMMMM', '....MMMMMM', '....MMMMMM', '.....MMMMM', '......MMMM', '.......MMM', '........MM',
    ],
    dan_choi_net: [
      '..M......M', '..MM....MM', '..MMMMMMMM', '..MMMMMMMM', '..MMMMMMMM', '..MMMMMMMM', '..MMMMMMMM',
      '..MMMMMMMM', '...MMMMMMM', '...MMMMMMM', '....MMMMMM', '.....MMMMM', '......MMMM', '.......MMM', '........MM',
    ],
    cao_thu_quan: [
      '..........', '..........', '.....MMMMM', '...WWMMMMM', '..WWWMMMMM', '...VVMMMMM', '....VMMMMM',
      '.....MMMMM', '.....MMMMM', '.....MMMMM', '......MMMM', '......MMMM', '.......MMM', '........MM', '.........M',
    ],
    cao_thu: [
      '.........C', '........CC', '..WWWMMMMM', '.WWWWMMMMM', '...VVMMMMM', '..VVVMMMMM', '....WMMMMM',
      '...WWMMMMM', '.....MMMMM', '.....MMMMM', '......MMMM', '......MMMM', '.......MMM', '........MM', '.........M',
    ],
    dai_cao_thu: [
      '......C..C', '......CCCC', '......CCCC', '..WWWMMMMM', '.WWWWMMMMM', '...VVMMMMM', '..VVVMMMMM',
      '....WMMMMM', '...WWMMMMM', '.....MMMMM', '......MMMM', '......MMMM', '.......MMM', '........MM', '.........M',
    ],
    ky_thanh: [
      '....C..C.C', '....CC.CCC', '....CCCCCC', '.WWWWCCCCC', 'WWWWMMMMMM', '..VVVMMMMM', '.VVVVMMMMM',
      '...WWMMMMM', '..WWWMMMMM', '....VMMMMM', '......MMMM', '......MMMM', '.......MMM', '........MM', '.........M',
    ],
    ky_vuong: [
      '.....C.C.C', '.b...CCCCC', '.bb..CCCCC', '.Nbb.MMMMM', '.NNbbMMMMM', '.NNNbMMMMM', '.NNNNMMMMM',
      '.N.NNMMMMM', '...N.MMMMM', '.....MMMMM', '......MMMM', '......MMMM', '.......MMM', '........MM', '.........M',
    ],
  };
  const RIMMED = { linh_phong_may: 1, dan_choi_net: 1, cao_thu_quan: 1, cao_thu: 1, dai_cao_thu: 1, ky_thanh: 1, ky_vuong: 1 };
  const GEM_Y = { linh_phong_may: 5, dan_choi_net: 5, cao_thu_quan: 6, cao_thu: 6, dai_cao_thu: 7, ky_thanh: 7, ky_vuong: 6 };

  function badge(tierId, div, scale, anim) {
    const id = BADGE_SHAPE[tierId] ? tierId : 'ga_mo';
    const s = Math.max(1, Math.round(scale || 2));
    const key = ['b', id, div, s, anim & 1].join('|');
    if (cache.has(key)) return cache.get(key);
    const g = Grid(20, 20), pal = BADGE_PAL[id], ol = BADGE_OL[id];
    const cells = cellsOf(BADGE_SHAPE[id], 0, 0, true);
    if (RIMMED[id]) { // viền kim loại 1 px quanh mặt khiên
      const rim = [];
      for (const [k, m] of cells) {
        if (m !== 'M') continue;
        const [x, y] = UK(k);
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cells.get(K(x + dx, y + dy)) !== 'M')) rim.push(k);
      }
      rim.forEach((k) => cells.set(k, 'B'));
    }
    if (GEM_Y[id] != null) { // đá quý giữa khiên (hình thoi)
      const gy = GEM_Y[id];
      [[9, 0], [10, 0], [8, 1], [9, 1], [10, 1], [11, 1], [8, 2], [9, 2], [10, 2], [11, 2], [9, 3], [10, 3]].forEach(([x, dy]) => cells.set(K(x, gy + dy), 'G'));
    }
    stamp(g, cells, pal, id === 'ky_vuong' && (anim & 1) ? '#ff8a1f' : ol); // Kỳ Vương: viền nhấp nháy 2 bước
    // chi tiết vẽ tay sau khi đổ bóng
    const gy = GEM_Y[id];
    if (gy != null) g.set(9, gy, '#ffffff');
    if (id === 'ga_mo') { // vết nứt + đốm vỏ trứng, ánh mắt
      [[5, 12], [6, 13], [5, 14], [6, 15]].forEach(([x, y]) => g.set(x, y, '#8a8496'));
      g.set(13, 12, '#ffd0d8'); g.set(14, 14, '#ffd0d8'); g.set(12, 16, '#ffd0d8');
      g.set(7, 4, '#ffffff'); g.set(12, 4, '#ffffff'); }
    if (id === 'tan_thu') { g.set(8, 6, '#ffffff'); g.set(9, 1, '#5a5a6a'); g.set(10, 1, '#5a5a6a'); g.set(9, 14, '#5a5a6a'); g.set(10, 14, '#5a5a6a'); }
    if (id === 'linh_phong_may') { [[4, 2], [15, 2], [4, 8], [15, 8]].forEach(([x, y]) => g.set(x, y, '#ffffff')); }
    if (id === 'dan_choi_net') { // ngôi sao vàng thay hình thoi
      [[9, 4], [10, 4], [7, 6], [12, 6]].forEach(([x, y]) => g.set(x, y, '#ffcf33'));
      g.set(9, 3, '#fff2a8'); g.set(10, 3, '#ffcf33');
    }
    if (id === 'dai_cao_thu' || id === 'ky_thanh' || id === 'cao_thu') { // đá đỏ trên vương miện / chóp
      if (id === 'cao_thu') { g.set(9, 1, '#ff4fa8'); g.set(10, 1, '#a8236a'); }
      if (id === 'dai_cao_thu') { g.set(9, 1, '#3fd8ff'); g.set(10, 1, '#1a7a9a'); }
      if (id === 'ky_thanh') { g.set(6, 2, '#3fd8ff'); g.set(13, 2, '#3fd8ff'); g.set(9, 2, '#5cff7a'); g.set(10, 2, '#2a9a4a'); }
    }
    if (id === 'ky_vuong') { // mắt rồng: đồng tử dọc
      g.set(9, gy + 1, '#2a0606'); g.set(10, gy + 1, '#2a0606'); g.set(9, gy + 2, '#2a0606'); g.set(10, gy + 2, '#2a0606');
      g.set(9, gy, '#ffffff'); g.set(6, 1, '#5cff7a'); g.set(13, 1, '#5cff7a'); g.set(9, 0, '#ff4fa8'); g.set(10, 0, '#ff4fa8');
    }
    // chấm phân bậc: 3 ô, sáng = 4 - div (III = 1 chấm, I = 3 chấm)
    const t = TIERS.find((x) => x.id === id);
    if (t && t.divisions > 1) {
      const lit = Math.max(1, Math.min(3, 4 - (div || 3)));
      const dots = new Map();
      [5, 9, 13].forEach((x, i) => { const m = i < lit ? 'Y' : 'n'; dots.set(K(x, 17), m); dots.set(K(x + 1, 17), m); dots.set(K(x, 18), m); dots.set(K(x + 1, 18), m); });
      stamp(g, dots, { Y: ['#fff8d0', '#ffd23a', '#b88a00'], n: ['#5a4a6e', '#3b2e48', '#271f30'] }, OUT);
    }
    const out = `<svg class="px rank-badge-svg rb-${id}" viewBox="0 0 20 20" width="${20 * s}" height="${20 * s}" shape-rendering="crispEdges" aria-hidden="true">${g.body()}</svg>`;
    cache.set(key, out);
    return out;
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

  // đuôi cắt chữ V bậc 4 px (cao 20 px): 0-4 / 4-8 / 8-12 / 12-16 / 16-20
  const NOTCH = 'polygon(0 0,100% 0,100% 4px,calc(100% - 4px) 4px,calc(100% - 4px) 8px,calc(100% - 8px) 8px,calc(100% - 8px) 12px,calc(100% - 4px) 12px,calc(100% - 4px) 16px,100% 16px,100% 100%,0 100%,0 16px,4px 16px,4px 12px,8px 12px,8px 8px,4px 8px,4px 4px,0 4px)';
  const CSS = `
.title-ribbon{--rb:#9a9aa8;--rb-hi:#c8c8d2;--rb-sh:#6a6a78;--rb-ink:#1a1020;--rb-pip:transparent;display:inline-flex;vertical-align:middle;max-width:100%;
  filter:drop-shadow(1px 0 0 #0b0810) drop-shadow(-1px 0 0 #0b0810) drop-shadow(0 -1px 0 #0b0810) drop-shadow(0 1px 0 #0b0810) drop-shadow(0 2px 0 #0b0810)}
.title-ribbon .tr-in{display:block;height:20px;padding:0 14px;box-sizing:border-box;max-width:calc(18ch + 28px);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;
  font:800 11px/20px 'Be Vietnam Pro',system-ui,sans-serif;letter-spacing:.01em;color:var(--rb-ink);background:var(--rb);
  box-shadow:inset 0 2px 0 var(--rb-hi),inset 0 -2px 0 var(--rb-sh);clip-path:${NOTCH}}
.title-ribbon.r-rare,.title-ribbon.r-epic,.title-ribbon.r-unique{--rb-ink:#fff}
.title-ribbon.r-rare .tr-in,.title-ribbon.r-epic .tr-in,.title-ribbon.r-unique .tr-in{text-shadow:1px 1px 0 #0b0810,-1px 0 0 #0b0810,0 -1px 0 #0b0810,1px 0 0 #0b0810,0 1px 0 #0b0810}
.title-ribbon.r-common{--rb:#a8a8b6;--rb-hi:#d4d4de;--rb-sh:#74747f}
.title-ribbon.r-rare{--rb:#2f7ae8;--rb-hi:#7ab4ff;--rb-sh:#1a4f99}
.title-ribbon.r-epic{--rb:#8a46d8;--rb-hi:#c08cff;--rb-sh:#4e2088}
.title-ribbon.r-legendary{--rb:#ffc400;--rb-hi:#fff2a8;--rb-sh:#a87800;--rb-ink:#3a2400}
.title-ribbon.r-unique{--rb:#e8482a;--rb-hi:#ff9a7a;--rb-sh:#8c1c10}
.title-ribbon.r-rare .tr-in,.title-ribbon.r-epic .tr-in,.title-ribbon.r-legendary .tr-in,.title-ribbon.r-unique .tr-in{padding-left:20px}
.title-ribbon.r-rare .tr-in::before,.title-ribbon.r-epic .tr-in::before,.title-ribbon.r-legendary .tr-in::before,.title-ribbon.r-unique .tr-in::before{content:"";position:absolute}
.title-ribbon .tr-in{position:relative}
.title-ribbon.r-rare .tr-in::before{left:10px;top:8px;width:4px;height:4px;background:#fff;box-shadow:1px 1px 0 #0b0810}
.title-ribbon.r-epic .tr-in::before{left:10px;top:6px;width:4px;height:8px;background:#fff;box-shadow:-2px 2px 0 #fff,2px 2px 0 #fff,1px 3px 0 #0b0810}
.title-ribbon.r-legendary .tr-in::before{left:10px;top:6px;width:4px;height:8px;background:#fff8d0;box-shadow:-2px 2px 0 #fff8d0,2px 2px 0 #fff8d0,1px 3px 0 #a87800}
.title-ribbon.r-unique .tr-in::before{left:10px;top:6px;width:4px;height:8px;background:#ffe14d;box-shadow:-2px 2px 0 #ffe14d,2px 2px 0 #ffe14d,1px 3px 0 #0b0810}
.rank-chip{display:inline-flex;align-items:center;gap:4px;vertical-align:middle;font:800 11px/1 'Baloo 2','Be Vietnam Pro',system-ui,sans-serif;color:inherit;white-space:nowrap}
.rank-chip svg{display:block;flex:none}
.rank-chip.rc-ky_thanh .rc-nm,.rank-chip.rc-ky_vuong .rc-nm{color:var(--rc-gold,#ffe14d)}
.px{image-rendering:pixelated}
`;
  let injected = false;
  function injectCSS() {
    if (injected || typeof document === 'undefined') return;
    if (document.getElementById('caro-cos-css')) { injected = true; return; }
    const el = document.createElement('style');
    el.id = 'caro-cos-css';
    el.textContent = CSS;
    document.head.appendChild(el);
    injected = true;
  }

  root.CaroCos = { RARITY, SIDE, FRAMES, avatar, TIERS, tierOf, badge, TITLES, ribbon, chip, CSS, injectCSS };
})(window);
