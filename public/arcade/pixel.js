/* Góc Giải Trí – bộ vẽ pixel dùng chung (SVG cho UI, Canvas cho cảnh).
   Sprite = bản đồ ký tự, mỗi ký tự là 1 pixel nguồn; luôn crispEdges / nearest-neighbor. */
(function (root) {
  'use strict';
  const INK = '#2a1c1c';

  /* ------------------------------------------------------------ nền tảng */
  function rects(map, pal, ox, oy) {
    let out = '';
    map.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        const ch = row[x];
        if (ch === '.' || !pal[ch]) { x++; continue; }
        let e = x + 1;
        while (e < row.length && row[e] === ch) e++;
        out += `<rect x="${x + (ox || 0)}" y="${y + (oy || 0)}" width="${e - x}" height="1" fill="${pal[ch]}"/>`;
        x = e;
      }
    });
    return out;
  }
  const svg = (w, h, body, s, cls) => `<svg class="px ${cls || ''}" viewBox="0 0 ${w} ${h}" width="${w * s}" height="${h * s}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  function draw(ctx, map, pal, x, y) {
    map.forEach((row, j) => {
      for (let i = 0; i < row.length;) {
        const ch = row[i];
        if (ch === '.' || !pal[ch]) { i++; continue; }
        let e = i + 1;
        while (e < row.length && row[e] === ch) e++;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(x + i, y + j, e - i, 1);
        i = e;
      }
    });
  }

  /* ------------------------------------------------------------ khách: mặt trước (UI) */
  const FRONT = [
    '................',
    '................',
    '....oooooooo....',
    '...oSSSSSSSSo...',
    '..oSSSSSSSSSSo..',
    '..oSSSSSSSSSSo..',
    '..oSkkSSSSkkSo..',
    '..oSkwSSSSkwSo..',
    '.ooSSSSSSSSSSoo.',
    '..oSSSSmmSSSSo..',
    '...oSSSSSSSSo...',
    '....ooSSSSoo....',
    '..ooTTTSSTTToo..',
    '.oTTTTTTTTTTTTo.',
    '.oTTlTTTTTTlTTo.',
    '.oTTTTTTTTTTTTo.',
  ];
  const DEAD = FRONT.slice();
  DEAD[6] = '..oSSSSSSSSSSo..';
  DEAD[7] = '..oSkkSSSSkkSo..';
  DEAD[9] = '..oSSSmmmmSSSo..';
  const HAIR = {
    short: ['................', '....oooooooo....', '...oHHHHHHHHo...', '..oHHHHHHHHHHo..', '..oHHhHHHHHHHo..', '..oHH......HHo..', '..oH........Ho..'],
    spiky: ['....o.o..o.o....', '...oHoHooHoHo...', '...oHHHHHHHHo...', '..oHHHHHHHHHHo..', '..oHhHHHHHHHHo..', '..oHHH....HHHo..'],
    long: ['................', '....oooooooo....', '...oHHHHHHHHo...', '..oHHHHHHHHHHo..', '..oHhHHHHHHHHo..', '.oHHH......HHHo.', '.oHH........HHo.', '.oHH........HHo.', '.oHH........HHo.', '.oHH........HHo.', '.oHH........HHo.', '..oo........oo..'],
    cap: ['................', '....oooooooo....', '...oCCCCCCCCo...', '..oCCCCwwCCCCo..', '..oCCCCCCCCCCo..', '.oCCCCCCCCCCCo..', '..oo........o...'],
  };
  const PHONE = ['................', '....EEEEEEEE....', '..E..........E..', '..E..........E..', '..E..........E..', '..E..........E..', '.EE..........EE.', '.EE..........EE.', '.EE..........EE.', '.EEE............'];

  /* ------------------------------------------------------------ khách: sau lưng (cảnh quán) 16×12 */
  const BACK = {
    short: ['.....oooooo.....', '....oHHHHHHo....', '...oHhHHHHHHo...', '...oHHHHHHHHo...', '..ooHHHHHHHHoo..', '..oSoHHHHHHoSo..', '...ooHHHHHHoo...', '.....oSSSSo.....', '..ooTTTTTTTToo..', '.oTTTTTTTTTTTTo.', '.oTTTTTTTTTTTTo.', '.oTTTTTTTTTTTTo.'],
    spiky: ['....o.o.o.o.....', '....oHoHoHHo....', '...oHhHHHHHHo...', '...oHHHHHHHHo...', '..ooHHHHHHHHoo..', '..oSoHHHHHHoSo..', '...ooHHHHHHoo...', '.....oSSSSo.....', '..ooTTTTTTTToo..', '.oTTTTTTTTTTTTo.', '.oTTTTTTTTTTTTo.', '.oTTTTTTTTTTTTo.'],
    long: ['.....oooooo.....', '....oHHHHHHo....', '...oHhHHHHHHo...', '...oHHHHHHHHo...', '..ooHHHHHHHHoo..', '..oSHHHHHHHHSo..', '...oHHHHHHHHo...', '...oHHHHHHHHo...', '..oTHHHHHHHHTo..', '.oTTHHHHHHHHTTo.', '.oTTTHHHHHHTTTo.', '.oTTTTTTTTTTTTo.'],
    cap: ['.....oooooo.....', '....oCCCCCCo....', '...oCCCCCCCCo...', '...oCCCwwCCCo...', '..ooHHCCCCHHoo..', '..oSoHHHHHHoSo..', '...ooHHHHHHoo...', '.....oSSSSo.....', '..ooTTTTTTTToo..', '.oTTTTTTTTTTTTo.', '.oTTTTTTTTTTTTo.', '.oTTTTTTTTTTTTo.'],
  };
  const PHONE_BACK = ['....EEEEEEEE....', '...E........E...', '..E..........E..', '................', '.EE..........EE.', '.EE..........EE.'];

  const SKIN = ['#ffd7b0', '#f2c08f', '#e0a476', '#c98b5e'];
  const HAIRC = ['#2a1c1c', '#4b2e1f', '#7a4a2a', '#1f2a44', '#8a2b4d', '#d9a33a'];
  const SHIRT = ['#e53935', '#1e88e5', '#43a047', '#ff8f1f', '#8346c9', '#00a2a8', '#f06292', '#6d7c8a'];
  const CAPC = ['#e53935', '#1e88e5', '#ffbf1a', '#2a2a2a'];
  const STYLES = ['short', 'spiky', 'long', 'cap'];
  const lighten = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + (k > 0 ? (255 - v) * k : v * k))));
    return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((v) => v.toString(16).padStart(2, '0')).join('');
  };

  function lookOf(seed) {
    let s = seed >>> 0;
    const nx = (n) => { s = (Math.imul(s ^ (s >>> 13), 2654435761) + 0x9e37) >>> 0; return s % n; };
    return { skin: SKIN[nx(4)], hair: HAIRC[nx(6)], shirt: SHIRT[nx(8)], style: STYLES[nx(4)], cap: CAPC[nx(4)], phone: nx(3) !== 0 };
  }
  function palOf(L, gray) {
    const g = (c) => (gray ? '#7a7484' : c);
    return { o: INK, S: g(L.skin), k: INK, w: '#fff', m: gray ? '#5a5060' : '#b8505a', T: g(L.shirt), l: g(lighten(L.shirt, -0.25)),
      H: g(L.hair), h: g(lighten(L.hair, 0.28)), C: g(L.cap), E: gray ? '#4a4452' : '#2f2f3a' };
  }

  function guest(seed, opts) {
    const o = opts || {}, L = lookOf(seed), pal = palOf(L, o.gray);
    let body = rects(o.dead ? DEAD : FRONT, pal) + rects(HAIR[L.style], pal);
    if (L.phone) body += rects(PHONE, pal);
    return svg(16, 16, body, o.scale || 4, o.cls);
  }
  function drawFront(ctx, seed, x, y, opts) {
    const o = opts || {}, L = lookOf(seed), pal = palOf(L, o.gray);
    draw(ctx, o.dead ? DEAD : FRONT, pal, x, y);
    draw(ctx, HAIR[L.style], pal, x, y);
    if (L.phone) draw(ctx, PHONE, pal, x, y);
    if (o.wolfEyes) { ctx.fillStyle = '#ff2a2a'; ctx.fillRect(x + 4, y + 6, 2, 2); ctx.fillRect(x + 10, y + 6, 2, 2); ctx.fillStyle = '#ffd0d0'; ctx.fillRect(x + 4, y + 6, 1, 1); ctx.fillRect(x + 10, y + 6, 1, 1); }
  }
  function drawBack(ctx, seed, x, y, opts) {
    const o = opts || {}, L = lookOf(seed), pal = palOf(L, o.gray);
    draw(ctx, BACK[L.style], pal, x, y);
    if (L.phone) draw(ctx, PHONE_BACK, pal, x, y);
  }

  /* ------------------------------------------------------------ icon 12×12 */
  const ICON = {
    hacker: { pal: { o: INK, D: '#3b2e48', d: '#55446a', K: '#120d18', G: '#5cff7a' }, map: ['....oooo....', '..ooDDDDoo..', '.oDdDDDDDDo.', '.oDdooooDDo.', 'oDDoKKKKoDDo', 'oDDoGKKGoDDo', 'oDDoKKKKoDDo', 'oDDDoKKoDDDo', 'oDDDDooDDDDo', 'oDDDDDDDDDDo', 'oDDDDDDDDDDo', 'oooooooooooo'] },
    ktv: { pal: { o: INK, G: '#43a047', g: '#7ad27e', w: '#fff' }, map: ['.oooooooooo.', 'oggGGGGGGGGo', 'ogGGGwwGGGGo', 'oGGGGwwGGGGo', 'oGGwwwwwwGGo', 'oGGwwwwwwGGo', 'oGGGGwwGGGGo', '.oGGGwwGGGo.', '.oGGGGGGGGo.', '..oGGGGGGo..', '...oGGGGo...', '....oooo....'] },
    cam: { pal: { o: INK, W: '#e8e4ee', w: '#ffffff', L: '#56b8ff', R: '#e53935' }, map: ['............', 'oooooooooo..', 'owwwwwwwWoo.', 'oRWWWWWWWoLo', 'oWWWWWWWWoLo', 'oooooooooo..', '....oo......', '....oo......', '..oooooo....', '..oWWWWo....', '..oooooo....', '............'] },
    khach: { pal: { o: INK, Y: '#ffcf33', R: '#e53935', r: '#ff7b76', w: '#fff', s: '#c9b6e4' }, map: ['...s.s.s....', '..s.s.s.....', 'oooooooooooo', 'oYYYYYYYYYYo', '.orRRRRRRRo.', '.orwwwwwwRo.', '.orRRRRRRRo.', '..orRRRRRo..', '..oRwwwwRo..', '..oRRRRRRo..', '...oRRRRo...', '...oooooo...'] },
    moon: { pal: { o: INK, Y: '#ffe14d' }, map: ['....oooo....', '..ooYYYYo...', '.oYYYYYo....', '.oYYYYo.....', 'oYYYYo......', 'oYYYYo......', 'oYYYYo......', 'oYYYYYo.....', '.oYYYYYo..o.', '.oYYYYYYoo..', '..ooYYYYYo..', '....oooo....'] },
    sun: { pal: { o: INK, Y: '#ffcf33', O: '#ff8f1f' }, map: ['.....oo.....', '..o..OO..o..', '...ooooo....', '..oYYYYYo...', 'ooYYYYYYYooo', 'OoYYYYYYYoOO', '.oYYYYYYYo..', '..oYYYYYo...', '...ooooo....', '..o..OO..o..', '.....oo.....', '............'] },
    x: { pal: { o: INK, R: '#e53935', r: '#ff7b76' }, map: ['oo........oo', 'orRo....oRRo', 'oRrRo..oRRRo', '.oRRRooRRRo.', '..oRRRRRRo..', '...oRRRRo...', '...oRRRRo...', '..oRRRRRRo..', '.oRRRooRRRo.', 'oRRRo..oRRRo', 'oRRo....oRRo', 'oo........oo'] },
    o: { pal: { o: INK, B: '#1e6fc4', b: '#58a8f5' }, map: ['...oooooo...', '..obbbbbBo..', '.obBooooBBo.', 'obBo....oBBo', 'oBo......oBo', 'oBo......oBo', 'oBo......oBo', 'oBo......oBo', 'oBBo....oBBo', '.oBBooooBBo.', '..oBBBBBBo..', '...oooooo...'] },
    cup: { pal: { o: INK, Y: '#ffcf33', y: '#fff2a8', O: '#cf9800' }, map: ['oooooooooooo', 'oYyyYYYYYYOo', 'oYyYYYYYYYOo', '.oYyYYYYYOo.', '.oYYYYYYYOo.', '..oYYYYYOo..', '...oYYYOo...', '....oYOo....', '....oYOo....', '...oooooo...', '..oYYYYYOo..', '..oooooooo..'] },
    swords: { pal: { o: INK, W: '#e8e4ee', B: '#8a5a2a', Y: '#ffcf33' }, map: ['o..........o', 'oWo......oWo', '.oWo....oWo.', '..oWo..oWo..', '...oWooWo...', '....oWWo....', '....oWWo....', '...oWooWo...', '.oYoo..ooYo.', '.oBYo..oYBo.', 'oBBo....oBBo', 'ooo......ooo'] },
    soi: { pal: { o: INK, G: '#7a7484', g: '#ff9bb0', Y: '#ffe14d', k: INK, W: '#d8d0e0' }, map: ['oo........oo', 'oGo......oGo', 'oGgo....ogGo', 'oGGGooooGGGo', 'oGGGGGGGGGGo', 'oGYYGGGGYYGo', 'oGGkGGGGkGGo', '.oGGGWWGGGo.', '..oGWWWWGo..', '..oGWkkWGo..', '...oWWWWo...', '....oooo....'] },
    tientri: { pal: { o: INK, B: '#8346c9', b: '#c9a2f2', w: '#ffffff', Y: '#ffbf1a', y: '#ffe066' }, map: ['....oooo....', '..ooBBBBoo..', '.oBBwwBBBBo.', '.oBwwBBBBBo.', 'oBBwBBBBBBBo', 'oBBBBBbBBBBo', 'oBBBBbbbBBBo', '.oBBBBbBBBo.', '..ooBBBBoo..', '..oYYYYYYo..', '.oYyyyyyyYo.', '.oooooooooo.'] },
    baove: { pal: { o: INK, G: '#1e6fc4', g: '#6ab6ff', w: '#ffe14d' }, map: ['.oooooooooo.', 'oggGGGGGGGGo', 'ogGGGwwGGGGo', 'oGGGGwwGGGGo', 'oGGwwwwwwGGo', 'oGGwwwwwwGGo', 'oGGGGwwGGGGo', '.oGGGwwGGGo.', '.oGGGGGGGGo.', '..oGGGGGGo..', '...oGGGGo...', '....oooo....'] },
    phuthuy: { pal: { o: INK, C: '#8a5a33', W: '#e8f4ff', G: '#8346c9', g: '#c9a2f2' }, map: ['....oooo....', '....oCCo....', '....oooo....', '....oWWo....', '....oWWo....', '..ooWWWWoo..', '.oWGGGGGGWo.', 'oGGgGGGGGGGo', 'oGgGGGGGGGGo', 'oGGGGGGGGGGo', '.oGGGGGGGGo.', '..oooooooo..'] },
    thosan: { pal: { o: INK, R: '#e53935' }, map: ['....oooo....', '..ooRRRRoo..', '.oRRo..oRRo.', '.oRo.oo.oRo.', 'oRo..oo..oRo', 'oRoooRRoooRo', 'oRoooRRoooRo', 'oRo..oo..oRo', '.oRo.oo.oRo.', '.oRRo..oRRo.', '..ooRRRRoo..', '....oooo....'] },
    dan: { pal: { o: INK, Y: '#e8c872', y: '#b08a3a', S: '#f2c08f', T: '#8a5a33' }, map: ['.....oo.....', '....oYYo....', '...oYyYYo...', '..oYYyYYYo..', '.oYYYYyYYYo.', 'oYYYYYYyYYYo', 'oooooooooooo', '...oSSSSo...', '...oSSSSo...', '...oSSSSo...', '..oTTTTTTo..', '..oooooooo..'] },
    grave: { pal: { o: INK, G: '#9a94a4', g: '#c4bfcc', k: '#5a5466', N: '#3f7a3a' }, map: ['...oooooo...', '..oGgGGGGo..', '.oGgGGkGGGo.', '.oGgGkkkGGo.', '.oGgGGkGGGo.', '.oGgGGkGGGo.', '.oGgGGGGGGo.', '.oGgGGGGGGo.', '.oGGGGGGGGo.', 'oNNNNNNNNNNo', 'oNNNNNNNNNNo', 'oooooooooooo'] },
    lock: { pal: { o: INK, G: '#a8a8b3', Y: '#ffcf33', y: '#fff2a8' }, map: ['...oooooo...', '..oGGGGGGo..', '..oGo..oGo..', '..oGo..oGo..', '.oooooooooo.', '.oyYYYYYYYo.', '.oYYYooYYYo.', '.oYYYooYYYo.', '.oYYYYoYYYo.', '.oYYYYYYYYo.', '.oYYYYYYYYo.', '.oooooooooo.'] },
  };
  const icon = (k, s, cls) => svg(12, 12, rects(ICON[k].map, ICON[k].pal), s || 2, cls);
  const drawIcon = (ctx, k, x, y) => draw(ctx, ICON[k].map, ICON[k].pal, x, y);

  /* ------------------------------------------------------------ chữ pixel 3×5 (biển LED, bảng giá) */
  const G = {
    A: ['.#.', '#.#', '###', '#.#', '#.#'], C: ['###', '#..', '#..', '#..', '###'], E: ['###', '#..', '##.', '#..', '###'],
    G: ['###', '#..', '#.#', '#.#', '###'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
    K: ['#.#', '##.', '#..', '##.', '#.#'], M: ['#.#', '###', '###', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'],
    O: ['###', '#.#', '#.#', '#.#', '###'], R: ['##.', '#.#', '##.', '#.#', '#.#'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
    U: ['#.#', '#.#', '#.#', '#.#', '###'], P: ['##.', '#.#', '##.', '#..', '#..'], L: ['#..', '#..', '#..', '#..', '###'],
    X: ['#.#', '#.#', '.#.', '#.#', '#.#'], Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], S: ['###', '#..', '###', '..#', '###'],
    0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'],
    3: ['##.', '..#', '.#.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '##.', '..#', '##.'],
    6: ['.##', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'],
    9: ['###', '#.#', '###', '..#', '##.'], ':': ['...', '.#.', '...', '.#.', '...'], '-': ['...', '...', '###', '...', '...'],
    '.': ['...', '...', '...', '...', '.#.'], '/': ['..#', '..#', '.#.', '#..', '#..'], ' ': ['...', '...', '...', '...', '...'],
  };
  const MARK = { acute: [[2, -3], [1, -2]], grave: [[0, -3], [1, -2]], circ: [[0, -2], [1, -3], [2, -2]], hook: [[0, -3], [1, -3], [1, -2]], dot: [[1, 6]], horn: [[3, -1], [3, 0]] };
  const VN = { 'É': ['E', 'acute'], 'Ệ': ['E', 'circ', 'dot'], 'Ỏ': ['O', 'hook'], 'Ờ': ['O', 'horn', 'grave'], 'Ì': ['I', 'grave'], 'Ư': ['U', 'horn'], 'Ớ': ['O', 'horn', 'acute'], 'Á': ['A', 'acute'], 'À': ['A', 'grave'], 'Â': ['A', 'circ'], 'Ó': ['O', 'acute'], 'Ố': ['O', 'circ', 'acute'], 'Đ': ['D'] };
  G.D = ['##.', '#.#', '#.#', '#.#', '##.'];
  function text(ctx, str, x, y, color) {
    ctx.fillStyle = color;
    let cx = x;
    for (const raw of String(str).toUpperCase()) {
      const v = VN[raw] || [raw];
      const gl = G[v[0]] || G[' '];
      gl.forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '#') ctx.fillRect(cx + i, y + j, 1, 1); });
      if (raw === 'Đ') ctx.fillRect(cx - 1, y + 2, 2, 1);
      v.slice(1).forEach((m) => MARK[m].forEach(([i, j]) => ctx.fillRect(cx + i, y + j, 1, 1)));
      cx += 4;
    }
    return cx - x - 1;
  }
  const textW = (s) => String(s).length * 4 - 1;

  root.Px = { INK, rects, svg, draw, guest, drawFront, drawBack, lookOf, lighten, icon, drawIcon, text, textW, ICON };
  root.MSArt = root.Px; // tên cũ trong ma-soi/app.js
})(window);
