/* Cờ Caro – luật + AI (thuần logic, không DOM). Dùng chung cho app.js và validate.mjs.
   Bàn N×N, 5 quân liền thắng; luật "chặn 2 đầu" (tuỳ chọn): 5 quân bị quân đối thủ chặn cả 2 đầu thì không tính. */
(function (root) {
  'use strict';
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

  function newBoard(n) { return { n, cells: new Int8Array(n * n), moves: [] }; }
  const at = (b, x, y) => (x < 0 || y < 0 || x >= b.n || y >= b.n ? -1 : b.cells[y * b.n + x]);

  function play(b, x, y, p) {
    if (at(b, x, y) !== 0) return false;
    b.cells[y * b.n + x] = p; b.moves.push({ x, y, p });
    return true;
  }
  function undo(b) { const m = b.moves.pop(); if (m) b.cells[m.y * b.n + m.x] = 0; return m; }

  /* Trả về mảng ô thắng nếu nước (x,y) của p tạo 5 liền hợp lệ, ngược lại null */
  function winLine(b, x, y, p, block2) {
    for (const [dx, dy] of DIRS) {
      const line = [[x, y]];
      let i = 1; while (at(b, x + dx * i, y + dy * i) === p) { line.push([x + dx * i, y + dy * i]); i++; }
      const endA = at(b, x + dx * i, y + dy * i);
      let j = 1; while (at(b, x - dx * j, y - dy * j) === p) { line.unshift([x - dx * j, y - dy * j]); j++; }
      const endB = at(b, x - dx * j, y - dy * j);
      if (line.length < 5) continue;
      const opp = 3 - p;
      if (block2 && line.length === 5 && endA === opp && endB === opp) continue;
      return line;
    }
    return null;
  }
  const full = (b) => b.moves.length >= b.n * b.n;

  /* ------------------------------------------------------------ AI */
  // Điểm theo số quân trong cửa sổ 5 ô không lẫn quân đối phương
  const ATK = [0, 2, 18, 200, 4000, 1e7];
  const DEF = [0, 1, 14, 160, 3000, 5e6];

  function evalCell(b, x, y, p) {
    const opp = 3 - p;
    let atk = 0, def = 0, atk3 = 0, def3 = 0;
    for (const [dx, dy] of DIRS) {
      let bestA = 0, bestD = 0;
      for (let s = -4; s <= 0; s++) {
        let mine = 0, theirs = 0, ok = true;
        for (let k = 0; k < 5; k++) {
          const cx = x + dx * (s + k), cy = y + dy * (s + k);
          const v = at(b, cx, cy);
          if (v === -1) { ok = false; break; }
          if (cx === x && cy === y) continue;
          if (v === p) mine++; else if (v === opp) theirs++;
        }
        if (!ok) continue;
        if (theirs === 0) { atk += ATK[mine + 1]; bestA = Math.max(bestA, mine + 1); }
        if (mine === 0) { def += DEF[theirs + 1]; bestD = Math.max(bestD, theirs + 1); }
      }
      // Đường liền mở: ưu tiên "4 mở" và nhận diện thế đôi
      const runA = openRun(b, x, y, dx, dy, p), runD = openRun(b, x, y, dx, dy, opp);
      if (runA.len >= 4 && runA.open === 2) atk += 60000;
      if (runD.len >= 4 && runD.open >= 1) def += 30000;
      if (bestA >= 4 || (runA.len >= 3 && runA.open === 2)) atk3++;
      if (bestD >= 4 || (runD.len >= 3 && runD.open === 2)) def3++;
    }
    if (atk3 >= 2) atk += 20000; // thế đôi tấn công
    if (def3 >= 2) def += 9000;
    return { atk, def, score: atk * 1.08 + def };
  }
  function openRun(b, x, y, dx, dy, p) {
    let len = 1, open = 0;
    let i = 1; while (at(b, x + dx * i, y + dy * i) === p) { len++; i++; }
    if (at(b, x + dx * i, y + dy * i) === 0) open++;
    let j = 1; while (at(b, x - dx * j, y - dy * j) === p) { len++; j++; }
    if (at(b, x - dx * j, y - dy * j) === 0) open++;
    return { len, open };
  }

  function candidates(b, r) {
    const n = b.n, out = [];
    if (!b.moves.length) return [[n >> 1, n >> 1]];
    const seen = new Uint8Array(n * n);
    for (const m of b.moves) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = m.x + dx, y = m.y + dy;
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const k = y * n + x;
        if (seen[k] || b.cells[k]) continue;
        seen[k] = 1; out.push([x, y]);
      }
    }
    return out;
  }

  /* Bot TEST (chỉ để tự thử khi chưa có người): level 'de' | 'thuong' | 'kho' ; rnd: () => [0,1) */
  function bestMove(b, p, level, rnd, block2) {
    rnd = rnd || Math.random;
    const opp = 3 - p;
    const cand = candidates(b, 2);
    // 1) thắng ngay  2) chặn thua ngay (bot "Dễ" đôi khi quên chặn)
    for (const [x, y] of cand) { b.cells[y * b.n + x] = p; const w = winLine(b, x, y, p, block2); b.cells[y * b.n + x] = 0; if (w) return { x, y }; }
    if (level !== 'de' || rnd() < 0.7) {
      for (const [x, y] of cand) { b.cells[y * b.n + x] = opp; const w = winLine(b, x, y, opp, block2); b.cells[y * b.n + x] = 0; if (w) return { x, y }; }
    }
    const scored = cand.map(([x, y]) => ({ x, y, s: evalCell(b, x, y, p).score }));
    scored.sort((a, c) => c.s - a.s);
    if (level === 'de') {
      const top = scored.slice(0, 6);
      return top[Math.floor(rnd() * top.length)];
    }
    if (level === 'thuong') {
      const top = scored.filter((m) => m.s >= scored[0].s * 0.8).slice(0, 3);
      return top[Math.floor(rnd() * top.length)];
    }
    // Khó: nhìn trước 1 lượt phản đòn của đối thủ trên 8 nước tốt nhất
    let best = scored[0], bs = -Infinity;
    for (const m of scored.slice(0, 8)) {
      b.cells[m.y * b.n + m.x] = p;
      const reply = candidates(b, 2).reduce((mx, [x, y]) => Math.max(mx, evalCell(b, x, y, opp).score), 0);
      b.cells[m.y * b.n + m.x] = 0;
      const v = m.s - reply * 0.3;
      if (v > bs) { bs = v; best = m; }
    }
    return best;
  }

  /* ------------------------------------------------------------ nhãn nước đi (phản hồi game feel + phân tích ván) */
  function runAt(b, x, y, dx, dy, p) {
    let len = 1, open = 0, i = 1, j = 1;
    while (at(b, x + dx * i, y + dy * i) === p) { len++; i++; }
    if (at(b, x + dx * i, y + dy * i) === 0) open++;
    while (at(b, x - dx * j, y - dy * j) === p) { len++; j++; }
    if (at(b, x - dx * j, y - dy * j) === 0) open++;
    return { len, open };
  }
  /* Gọi SAU khi quân p đã đặt ở (x,y). Trả mảng nhãn: 'block4' chặn đứng 4 quân, 'block3' chặn 3 mở,
     'open4' tạo 4 mở (gần như thắng), 'double' tạo thế đôi (≥ 2 hướng đe doạ) */
  function moveTags(b, x, y, p, block2) {
    const tags = [], opp = 3 - p, k = y * b.n + x;
    b.cells[k] = opp;
    const oppWin = winLine(b, x, y, opp, block2);
    let opp3 = false;
    if (!oppWin) for (const [dx, dy] of DIRS) { const r = runAt(b, x, y, dx, dy, opp); if (r.len >= 4 && r.open === 2) opp3 = true; }
    b.cells[k] = p;
    if (oppWin) tags.push('block4'); else if (opp3) tags.push('block3');
    let threats = 0;
    for (const [dx, dy] of DIRS) {
      const r = runAt(b, x, y, dx, dy, p);
      if (r.len === 4 && r.open === 2) tags.push('open4');
      if ((r.len === 4 && r.open >= 1) || (r.len === 3 && r.open === 2)) threats++;
    }
    if (threats >= 2) tags.push('double');
    return [...new Set(tags)];
  }
  /* Phân tích cả ván: với mỗi nước, đánh dấu 'good' (chặn 4 / thế đôi / 4 mở) hoặc 'miss' (bỏ lỡ: đối thủ đang có nước thắng ngay mà không chặn,
     hoặc mình có nước thắng ngay mà không đi). Trả [{i, x, y, p, tags, note}] */
  function analyse(moves, block2) {
    const b = newBoard(15), out = [];
    moves.forEach(([x, y, p], i) => {
      const opp = 3 - p;
      let mustBlock = null, canWin = null;
      for (const [cx, cy] of candidates(b, 1)) {
        b.cells[cy * 15 + cx] = p; if (!canWin && winLine(b, cx, cy, p, block2)) canWin = [cx, cy];
        b.cells[cy * 15 + cx] = opp; if (!mustBlock && winLine(b, cx, cy, opp, block2)) mustBlock = [cx, cy];
        b.cells[cy * 15 + cx] = 0;
      }
      play(b, x, y, p);
      const tags = moveTags(b, x, y, p, block2);
      const won = !!winLine(b, x, y, p, block2);
      let note = null;
      if (canWin && !won) note = 'missWin';
      else if (mustBlock && !won && !(mustBlock[0] === x && mustBlock[1] === y)) note = 'missBlock';
      out.push({ i, x, y, p, tags, note, won });
    });
    return out;
  }

  /* ------------------------------------------------------------ MASTER AI (Admin auto-play bot — Grandmaster v2)
     Thuật toán hoàn toàn độc lập với bestMove để không ảnh hưởng tới các bot hiện có trong game.
     Nâng cấp:
     - Bảng băm Zobrist 52-bit chính xác + lưu nước tốt nhất (TT Move) + phân biệt lượt đi chính xác.
     - Khai cuộc chuẩn Caro/Gomoku (Hoa Nguyệt / Phố Nguyệt / Ngân Nguyệt / phòng thủ trung tâm).
     - VCF (chiếu tứ thắng tuyệt đối) + VCT (chiếu tam mở / thế đôi liên hoàn thắng sâu).
     - Phát hiện & chấm điểm chuyên sâu các mẫu nhảy (XXX_X, XX_XX, X_X_X, XX_X) cho cả 2 chế độ block2 (chặn 2 đầu / tự do).
     - PVS (Principal Variation Search) + Killer Moves + Forced-Block Extension (chống horizon effect) + bỏ qua các đường trống để duyệt sâu 6–8 nước. */
  const ZOB_LO = new Int32Array(225 * 2);
  const ZOB_HI = new Int32Array(225 * 2);
  let TURN_LO = 0, TURN_HI = 0;
  {
    let s = 0x9e3779b9 | 0;
    const nxt = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0; };
    for (let i = 0; i < 450; i++) {
      ZOB_LO[i] = nxt();
      ZOB_HI[i] = nxt() & 0xfffff; // 20 bit cao + 32 bit thấp = 52 bit nguyên chính xác tuyệt đối trong IEEE-754
    }
    TURN_LO = nxt();
    TURN_HI = nxt() & 0xfffff;
  }
  const zobKey = (hHi, hLo, turnSide) => {
    const hi = (turnSide === 2 ? (hHi ^ TURN_HI) : hHi) & 0xfffff;
    const lo = (turnSide === 2 ? (hLo ^ TURN_LO) : hLo) >>> 0;
    return hi * 4294967296 + lo;
  };

  const LINE_CACHE = new Map();
  function getBoardLines(n) {
    if (LINE_CACHE.has(n)) return LINE_CACHE.get(n);
    const lines = [];
    for (let y = 0; y < n; y++) {
      const L = []; for (let x = 0; x < n; x++) L.push(y * n + x);
      lines.push(L);
    }
    for (let x = 0; x < n; x++) {
      const L = []; for (let y = 0; y < n; y++) L.push(y * n + x);
      lines.push(L);
    }
    for (let k = -(n - 5); k <= n - 5; k++) {
      const L = [];
      for (let x = 0; x < n; x++) { const y = x - k; if (y >= 0 && y < n) L.push(y * n + x); }
      if (L.length >= 5) lines.push(L);
    }
    for (let k = 4; k <= 2 * n - 6; k++) {
      const L = [];
      for (let x = 0; x < n; x++) { const y = k - x; if (y >= 0 && y < n) L.push(y * n + x); }
      if (L.length >= 5) lines.push(L);
    }
    LINE_CACHE.set(n, lines);
    return lines;
  }

  function mIsWinAt(cells, n, x, y, side, block2) {
    const opp = 3 - side;
    for (let d = 0; d < 4; d++) {
      const dx = DIRS[d][0], dy = DIRS[d][1];
      let len = 1;
      let ax = x + dx, ay = y + dy;
      while (ax >= 0 && ay >= 0 && ax < n && ay < n && cells[ay * n + ax] === side) { len++; ax += dx; ay += dy; }
      const endA = (ax < 0 || ay < 0 || ax >= n || ay >= n) ? -1 : cells[ay * n + ax];
      let bx = x - dx, by = y - dy;
      while (bx >= 0 && by >= 0 && bx < n && by < n && cells[by * n + bx] === side) { len++; bx -= dx; by -= dy; }
      const endB = (bx < 0 || by < 0 || bx >= n || by >= n) ? -1 : cells[by * n + bx];
      if (len < 5) continue;
      if (block2 && len === 5 && endA === opp && endB === opp) continue;
      return true;
    }
    return false;
  }

  function mIsWinOnAxis(cells, n, x, y, dx, dy, side, block2) {
    const opp = 3 - side;
    let len = 1;
    let ax = x + dx, ay = y + dy;
    while (ax >= 0 && ay >= 0 && ax < n && ay < n && cells[ay * n + ax] === side) { len++; ax += dx; ay += dy; }
    const endA = (ax < 0 || ay < 0 || ax >= n || ay >= n) ? -1 : cells[ay * n + ax];
    let bx = x - dx, by = y - dy;
    while (bx >= 0 && by >= 0 && bx < n && by < n && cells[by * n + bx] === side) { len++; bx -= dx; by -= dy; }
    const endB = (bx < 0 || by < 0 || bx >= n || by >= n) ? -1 : cells[by * n + bx];
    if (len < 5) return false;
    if (block2 && len === 5 && endA === opp && endB === opp) return false;
    return true;
  }

  function mCollectCands(cells, n, r) {
    const seen = new Uint8Array(n * n), out = [];
    for (let idx = 0; idx < n * n; idx++) {
      if (!cells[idx]) continue;
      const mx = idx % n, my = (idx / n) | 0;
      const y0 = Math.max(0, my - r), y1 = Math.min(n - 1, my + r);
      const x0 = Math.max(0, mx - r), x1 = Math.min(n - 1, mx + r);
      for (let y = y0; y <= y1; y++) {
        const row = y * n;
        for (let x = x0; x <= x1; x++) {
          const k = row + x;
          if (!cells[k] && !seen[k]) { seen[k] = 1; out.push(k); }
        }
      }
    }
    return out;
  }

  function mFindImmediateWins(cells, n, cands, side, block2) {
    const wins = [];
    for (let i = 0; i < cands.length; i++) {
      const k = cands[i], x = k % n, y = (k / n) | 0;
      if (cells[k] !== 0) continue;
      cells[k] = side;
      const w = mIsWinAt(cells, n, x, y, side, block2);
      cells[k] = 0;
      if (w) wins.push(k);
    }
    return wins;
  }

  function mWinThreatsOfMove(cells, n, x, y, side, block2) {
    const opp = 3 - side, threats = [];
    for (let d = 0; d < 4; d++) {
      const dx = DIRS[d][0], dy = DIRS[d][1];
      for (let sgn = -1; sgn <= 1; sgn += 2) {
        const sx = dx * sgn, sy = dy * sgn;
        for (let step = 1; step <= 4; step++) {
          const cx = x + sx * step, cy = y + sy * step;
          if (cx < 0 || cy < 0 || cx >= n || cy >= n) break;
          const ck = cy * n + cx, v = cells[ck];
          if (v === opp) break;
          if (v === 0) {
            cells[ck] = side;
            const win = mIsWinOnAxis(cells, n, cx, cy, dx, dy, side, block2);
            cells[ck] = 0;
            if (win && !threats.includes(ck)) threats.push(ck);
          }
        }
      }
    }
    return threats;
  }

  // Phân tích chính xác tất cả các trục bị đe doạ Tam Mở (tạo thành Tứ Mở ở nước sau) khi `side` đặt quân tại (x, y)
  // Trả mảng [{ d, defs: number[] }] — để chặn 1 trục Tam Mở, đối phương bắt buộc đặt vào một ô trong `defs`
  function mLive3AxesOfMove(cells, n, x, y, side, block2) {
    const opp = 3 - side, axes = [];
    for (let d = 0; d < 4; d++) {
      const dx = DIRS[d][0], dy = DIRS[d][1];
      let lo = 0, hi = 0;
      while (lo > -6) {
        const cx = x + dx * (lo - 1), cy = y + dy * (lo - 1);
        if (cx < 0 || cy < 0 || cx >= n || cy >= n || cells[cy * n + cx] === opp) break;
        lo--;
      }
      while (hi < 6) {
        const cx = x + dx * (hi + 1), cy = y + dy * (hi + 1);
        if (cx < 0 || cy < 0 || cx >= n || cy >= n || cells[cy * n + cx] === opp) break;
        hi++;
      }
      const segLen = hi - lo + 1;
      if (segLen < 6) continue;

      const empties = [];
      for (let off = lo; off <= hi; off++) {
        const ek = (y + dy * off) * n + (x + dx * off);
        if (cells[ek] === 0) empties.push(ek);
      }
      if (empties.length < 3) continue;

      const hasOpen4Threat = () => {
        for (let i = 0; i < empties.length; i++) {
          const ek = empties[i];
          if (cells[ek] !== 0) continue;
          cells[ek] = side;
          let winCnt = 0;
          for (let j = 0; j < empties.length; j++) {
            const wk = empties[j];
            if (wk === ek || cells[wk] !== 0) continue;
            cells[wk] = side;
            const w = mIsWinOnAxis(cells, n, wk % n, (wk / n) | 0, dx, dy, side, block2);
            cells[wk] = 0;
            if (w && ++winCnt >= 2) break;
          }
          cells[ek] = 0;
          if (winCnt >= 2) return true;
        }
        return false;
      };

      if (!hasOpen4Threat()) continue;

      const defs = [];
      for (let i = 0; i < empties.length; i++) {
        const dk = empties[i];
        cells[dk] = opp;
        if (!hasOpen4Threat()) defs.push(dk);
        cells[dk] = 0;
      }
      axes.push({ d, defs });
    }
    return axes;
  }

  function mQuickLineScore(cells, n, x, y, p, block2) {
    const opp = 3 - p;
    let atk = 0, def = 0, aFours = 0, aLive3 = 0, dFours = 0, dLive3 = 0;
    const freeBonus = block2 ? 1.0 : 1.16;
    for (let d = 0; d < 4; d++) {
      const dx = DIRS[d][0], dy = DIRS[d][1];
      for (let pass = 0; pass < 2; pass++) {
        const s = pass === 0 ? p : opp, e = 3 - s;
        let lo = 0, hi = 0;
        while (lo > -5) {
          const cx = x + dx * (lo - 1), cy = y + dy * (lo - 1);
          if (cx < 0 || cy < 0 || cx >= n || cy >= n || cells[cy * n + cx] === e) break;
          lo--;
        }
        while (hi < 5) {
          const cx = x + dx * (hi + 1), cy = y + dy * (hi + 1);
          if (cx < 0 || cy < 0 || cx >= n || cy >= n || cells[cy * n + cx] === e) break;
          hi++;
        }
        const segLen = hi - lo + 1;
        if (segLen < 5) continue;
        const leftWall = (x + dx * (lo - 1) < 0 || y + dy * (lo - 1) < 0 || x + dx * (lo - 1) >= n || y + dy * (lo - 1) >= n)
          ? -1 : cells[(y + dy * (lo - 1)) * n + (x + dx * (lo - 1))];
        const rightWall = (x + dx * (hi + 1) < 0 || y + dy * (hi + 1) < 0 || x + dx * (hi + 1) >= n || y + dy * (hi + 1) >= n)
          ? -1 : cells[(y + dy * (hi + 1)) * n + (x + dx * (hi + 1))];
        if (segLen === 5 && block2 && leftWall === e && rightWall === e) continue;

        let cont = 1, i = 1;
        while (i <= hi && cells[(y + dy * i) * n + (x + dx * i)] === s) { cont++; i++; }
        const openR = i <= hi ? (cells[(y + dy * i) * n + (x + dx * i)] === 0 ? 1 : 0) : 0;
        let j = 1;
        while (-j >= lo && cells[(y - dy * j) * n + (x - dx * j)] === s) { cont++; j++; }
        const openL = -j >= lo ? (cells[(y - dy * j) * n + (x - dx * j)] === 0 ? 1 : 0) : 0;

        let bestWinCnt = 0, bestOpenWin = 0;
        const wStartMin = Math.max(lo, -4), wStartMax = Math.min(0, hi - 4);
        for (let ws = wStartMin; ws <= wStartMax; ws++) {
          let cnt = 1;
          for (let off = 0; off < 5; off++) {
            const pIdx = ws + off;
            if (pIdx === 0) continue;
            if (cells[(y + dy * pIdx) * n + (x + dx * pIdx)] === s) cnt++;
          }
          if (cnt > bestWinCnt) {
            bestWinCnt = cnt;
            const lOpen = ws - 1 >= lo && cells[(y + dy * (ws - 1)) * n + (x + dx * (ws - 1))] === 0;
            const rOpen = ws + 5 <= hi && cells[(y + dy * (ws + 5)) * n + (x + dx * (ws + 5))] === 0;
            bestOpenWin = (lOpen && rOpen) ? 2 : (lOpen || rOpen) ? 1 : 0;
          }
        }

        let sc = 0;
        if (cont >= 5) {
          sc = 50000000;
        } else if ((cont === 4 && openL && openR) || (bestWinCnt === 4 && bestOpenWin === 2 && cont === 4)) {
          sc = 620000;
          if (pass === 0) aFours += 2; else dFours += 2;
        } else if (cont === 4 || bestWinCnt === 4) {
          sc = pass === 0 ? Math.round(30000 * freeBonus) : 2400;
          if (pass === 0) aFours++; else dFours++;
        } else if ((cont === 3 && openL && openR && segLen >= 6) || (bestWinCnt === 3 && bestOpenWin === 2 && segLen >= 6)) {
          sc = Math.round((cont === 3 ? 7200 : 5400) * freeBonus);
          if (pass === 0) aLive3++; else dLive3++;
        } else if (cont === 3 || bestWinCnt === 3) {
          sc = block2 ? 520 : 720;
        } else if (cont === 2 && openL && openR && segLen >= 6) {
          sc = 230;
        } else if (bestWinCnt === 2 && segLen >= 5) {
          sc = 55;
        } else {
          sc = 4;
        }
        if (pass === 0) atk += sc; else def += sc;
      }
    }
    if (aFours >= 2) atk += 280000;
    else if (aFours >= 1 && aLive3 >= 1) atk += 140000;
    else if (aLive3 >= 2) atk += 54000;

    if (dFours >= 2) def += 160000;
    else if (dFours >= 1 && dLive3 >= 1) def += 85000;
    else if (dLive3 >= 2) def += 36000;

    const mid = (n - 1) * 0.5;
    const centerBonus = 20 - (Math.abs(x - mid) + Math.abs(y - mid));
    const atkBias = block2 ? 1.12 : 1.18;
    return atk * atkBias + def + centerBonus;
  }

  function mEvalSideLine(cells, line, side, block2, isTurn) {
    const opp = 3 - side, len = line.length;
    let score = 0, fours = 0, live3 = 0, i = 0;
    const freeMult = block2 ? 1 : 1.14;
    while (i < len) {
      if (cells[line[i]] === opp) { i++; continue; }
      const segStart = i;
      while (i < len && cells[line[i]] !== opp) i++;
      const segEnd = i - 1, S = segEnd - segStart + 1;
      if (S < 5) continue;
      const leftWall = segStart > 0 ? opp : -1;
      const rightWall = i < len ? opp : -1;
      if (S === 5 && block2 && leftWall === opp && rightWall === opp) continue;

      let k = segStart;
      let p1Start = -1, p1End = -2, p1Len = 0, p1OpenL = false;
      let p2Start = -1, p2End = -2, p2Len = 0, p2OpenL = false;
      while (k <= segEnd) {
        if (cells[line[k]] !== side) { k++; continue; }
        const rStart = k;
        while (k <= segEnd && cells[line[k]] === side) k++;
        const rEnd = k - 1, rLen = rEnd - rStart + 1;
        const openL = rStart > segStart;
        const openR = rEnd < segEnd;

        if (rLen >= 5) {
          score += 10000000;
        } else if (rLen === 4) {
          if (openL && openR) {
            score += isTurn ? 1500000 : 250000;
            fours += 2;
          } else {
            score += isTurn ? 950000 : Math.round(14500 * freeMult);
            fours++;
          }
        } else if (rLen === 3) {
          if (openL && openR && S >= 6) {
            score += isTurn ? 45000 : Math.round(5600 * freeMult);
            live3++;
          } else {
            score += block2 ? 480 : 680;
          }
        } else if (rLen === 2) {
          score += (openL && openR && S >= 6) ? 205 : 38;
        } else {
          score += (openL && openR && S >= 6) ? 15 : 3;
        }

        // Cặp cụm cách nhau đúng 1 ô trống (XX_XX, XXX_X, XX_X, X_XX, X_X)
        if (p1End >= segStart && rStart === p1End + 2) {
          const sumLen = p1Len + rLen;
          if (sumLen >= 4) {
            score += isTurn ? 900000 : Math.round(13500 * freeMult);
            fours++;
          } else if (sumLen === 3) {
            if (p1OpenL && openR && S >= 6) {
              score += isTurn ? 34000 : Math.round(4400 * freeMult);
              live3++;
            } else {
              score += block2 ? 380 : 540;
            }
          } else if (sumLen === 2 && p1OpenL && openR && S >= 6) {
            score += 130;
          }
          // Mẫu nhảy 2 khoảng trắng X_X_X trong đoạn 5 ô: rất nguy hiểm (1 nước thành XX_XX / XXX_X)
          if (p2End >= segStart && p1Start === p2End + 2 && (rEnd - p2Start + 1) <= 5) {
            if (p2Len + p1Len + rLen >= 3 && p2OpenL && openR && S >= 6) {
              score += isTurn ? 22000 : 2800;
              live3++;
            }
          }
        }
        p2Start = p1Start; p2End = p1End; p2Len = p1Len; p2OpenL = p1OpenL;
        p1Start = rStart; p1End = rEnd; p1Len = rLen; p1OpenL = openL;
      }
    }
    return { score, fours, live3 };
  }

  function mEvalBoard(cells, n, mySide, turnSide, block2) {
    const opp = 3 - mySide, lines = getBoardLines(n);
    let myTotal = 0, oppTotal = 0, myFours = 0, myLive3 = 0, oppFours = 0, oppLive3 = 0;
    const myTurn = turnSide === mySide;
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i];
      let hasStone = false;
      for (let j = 0; j < L.length; j++) {
        if (cells[L[j]]) { hasStone = true; break; }
      }
      if (!hasStone) continue;
      const a = mEvalSideLine(cells, L, mySide, block2, myTurn);
      myTotal += a.score; myFours += a.fours; myLive3 += a.live3;
      const d = mEvalSideLine(cells, L, opp, block2, !myTurn);
      oppTotal += d.score; oppFours += d.fours; oppLive3 += d.live3;
    }
    if (myFours >= 2) myTotal += 280000;
    else if (myFours >= 1 && myLive3 >= 1) myTotal += 175000;
    else if (myLive3 >= 2) myTotal += 72000;

    if (oppFours >= 2) oppTotal += 280000;
    else if (oppFours >= 1 && oppLive3 >= 1) oppTotal += 175000;
    else if (oppLive3 >= 2) oppTotal += 72000;

    return myTotal - oppTotal;
  }

  function mHasNearSide(cells, n, x, y, side, dist) {
    for (let d = 0; d < 4; d++) {
      const dx = DIRS[d][0], dy = DIRS[d][1];
      for (let s = -dist; s <= dist; s++) {
        if (s === 0) continue;
        const cx = x + dx * s, cy = y + dy * s;
        if (cx >= 0 && cy >= 0 && cx < n && cy < n && cells[cy * n + cx] === side) return true;
      }
    }
    return false;
  }

  function mSolveVCF(cells, n, side, block2, depth, maxDepth, zHi, zLo, deadline, ttFail) {
    if (depth > maxDepth || Date.now() >= deadline) return -1;
    const key = zobKey(zHi, zLo, side);
    const prevD = ttFail.get(key);
    if (prevD !== undefined && prevD >= (maxDepth - depth)) return -1;

    const opp = 3 - side;
    const cands = mCollectCands(cells, n, 2);
    const oppWins = mFindImmediateWins(cells, n, cands, opp, block2);
    if (oppWins.length >= 2) return -1;

    const oppWinSet = oppWins.length === 1 ? oppWins[0] : -1;
    const checks = [];
    for (let i = 0; i < cands.length; i++) {
      const k = cands[i], x = k % n, y = (k / n) | 0;
      if (!mHasNearSide(cells, n, x, y, side, 4)) continue;
      cells[k] = side;
      if (mIsWinAt(cells, n, x, y, side, block2)) { cells[k] = 0; return k; }
      if (oppWinSet >= 0 && k !== oppWinSet) { cells[k] = 0; continue; }
      const th = mWinThreatsOfMove(cells, n, x, y, side, block2);
      cells[k] = 0;
      if (th.length > 0) checks.push({ k, th });
    }
    checks.sort((a, b) => b.th.length - a.th.length);
    for (let i = 0; i < checks.length; i++) {
      const ch = checks[i], k = ch.k;
      if (ch.th.length >= 2) return k;
      const bk = ch.th[0], bx = bk % n, by = (bk / n) | 0;
      cells[k] = side;
      cells[bk] = opp;
      const oppCounterWin = mIsWinAt(cells, n, bx, by, opp, block2);
      if (!oppCounterWin) {
        const sIdx = (side - 1) * 225, oIdx = (opp - 1) * 225;
        const nHi = zHi ^ ZOB_HI[sIdx + k] ^ ZOB_HI[oIdx + bk];
        const nLo = zLo ^ ZOB_LO[sIdx + k] ^ ZOB_LO[oIdx + bk];
        const winNext = mSolveVCF(cells, n, side, block2, depth + 1, maxDepth, nHi, nLo, deadline, ttFail);
        if (winNext >= 0) {
          cells[bk] = 0; cells[k] = 0;
          return k;
        }
      }
      cells[bk] = 0; cells[k] = 0;
      if (Date.now() >= deadline) break;
    }
    ttFail.set(key, maxDepth - depth);
    return -1;
  }

  // VCT (Victory by Continuous Threats): Tìm chuỗi đòn ép thắng bằng Tứ, Tam Mở, hoặc Thế Đôi (3+3 / 4+3)
  function mSolveVCT(cells, n, side, block2, depth, maxDepth, zHi, zLo, deadline, ttFail, vcfTT) {
    if (Date.now() >= deadline) return -1;
    // Ở tầng cuối chỉ cho phép kết thúc bằng VCF thuần
    if (depth >= maxDepth) {
      return mSolveVCF(cells, n, side, block2, 0, 7, zHi, zLo, deadline, vcfTT);
    }

    const key = zobKey(zHi, zLo, side);
    const prevD = ttFail.get(key);
    if (prevD !== undefined && prevD >= (maxDepth - depth)) return -1;

    const vcfWin = mSolveVCF(cells, n, side, block2, 0, 7, zHi, zLo, deadline, vcfTT);
    if (vcfWin >= 0) return vcfWin;

    const opp = 3 - side;
    const cands = mCollectCands(cells, n, 2);
    const oppWins = mFindImmediateWins(cells, n, cands, opp, block2);
    if (oppWins.length >= 2) return -1;
    const oppWinSet = oppWins.length === 1 ? oppWins[0] : -1;

    const threats = [];
    for (let i = 0; i < cands.length; i++) {
      const k = cands[i], x = k % n, y = (k / n) | 0;
      if (!mHasNearSide(cells, n, x, y, side, 4)) continue;
      if (oppWinSet >= 0 && k !== oppWinSet) continue;

      cells[k] = side;
      const win4 = mWinThreatsOfMove(cells, n, x, y, side, block2);
      if (win4.length >= 2) { cells[k] = 0; return k; }

      const live3 = mLive3AxesOfMove(cells, n, x, y, side, block2);
      cells[k] = 0;

      if (win4.length === 1) {
        threats.push({ k, prio: live3.length > 0 ? 4 : 3, win4, live3 });
      } else if (live3.length >= 2) {
        threats.push({ k, prio: 5, win4, live3 });
      } else if (live3.length === 1) {
        threats.push({ k, prio: 2, win4, live3 });
      }
    }

    // Ưu tiên nước tạo Thế Đôi (3+3, 4+3) -> Chiếu 4 -> Tam mở đơn
    threats.sort((a, b) => b.prio - a.prio);
    const tryLimit = Math.min(threats.length, depth === 0 ? 12 : 7);
    const sIdx = (side - 1) * 225, oIdx = (opp - 1) * 225;

    for (let i = 0; i < tryLimit; i++) {
      if (Date.now() >= deadline) break;
      const th = threats[i], k = th.k;
      cells[k] = side;

      let replyList = null;
      let defenderInstantWin = false;

      if (th.win4.length === 1) {
        const bk = th.win4[0];
        cells[bk] = opp;
        if (mIsWinAt(cells, n, bk % n, (bk / n) | 0, opp, block2)) defenderInstantWin = true;
        cells[bk] = 0;
        replyList = [bk];
      } else {
        // Phải gom cả nước chặn Tam Mở (giao của các trục bị đe doạ) + nước phản công Chiếu 4 của đối phương
        let passiveSet = new Set(th.live3[0].defs);
        for (let ai = 1; ai < th.live3.length; ai++) {
          const nextSet = new Set(th.live3[ai].defs);
          passiveSet = new Set([...passiveSet].filter((x) => nextSet.has(x)));
        }
        const replies = new Set(passiveSet);

        // Kiểm tra phản đòn Chiếu 4 / thắng ngay của đối thủ
        const oppCands = mCollectCands(cells, n, 2);
        for (let oi = 0; oi < oppCands.length; oi++) {
          const ok = oppCands[oi], ox = ok % n, oy = (ok / n) | 0;
          if (!mHasNearSide(cells, n, ox, oy, opp, 4)) continue;
          cells[ok] = opp;
          if (mIsWinAt(cells, n, ox, oy, opp, block2)) {
            cells[ok] = 0;
            defenderInstantWin = true;
            break;
          }
          const o4 = mWinThreatsOfMove(cells, n, ox, oy, opp, block2);
          cells[ok] = 0;
          if (o4.length >= 2) {
            defenderInstantWin = true;
            break;
          }
          if (o4.length === 1) replies.add(ok);
        }
        replyList = [...replies];
      }

      if (defenderInstantWin) {
        cells[k] = 0;
        continue;
      }

      // Nếu không có nước chặn bị động lẫn phản đòn -> đối thủ thua chắc
      if (replyList.length === 0) {
        cells[k] = 0;
        return k;
      }

      // Quá nhiều nhánh đỡ hợp lệ -> bỏ qua để tránh nổ cây ở các nước 3 yếu
      if (replyList.length > 7) {
        cells[k] = 0;
        continue;
      }

      let allDefensesLose = true;
      for (let ri = 0; ri < replyList.length; ri++) {
        const bk = replyList[ri];
        cells[bk] = opp;
        const nHi = zHi ^ ZOB_HI[sIdx + k] ^ ZOB_HI[oIdx + bk];
        const nLo = zLo ^ ZOB_LO[sIdx + k] ^ ZOB_LO[oIdx + bk];
        const nextWin = mSolveVCT(cells, n, side, block2, depth + 1, maxDepth, nHi, nLo, deadline, ttFail, vcfTT);
        cells[bk] = 0;
        if (nextWin < 0) { allDefensesLose = false; break; }
      }

      cells[k] = 0;
      if (allDefensesLose) return k;
    }

    ttFail.set(key, maxDepth - depth);
    return -1;
  }

  function mOpeningBookBonus(cells, n, totalMoves, p) {
    if (totalMoves < 2 || totalMoves > 3) return null;
    const mid = n >> 1;
    if (cells[mid * n + mid] !== 1) return null; // Quân đi trước X ở tâm (7,7)
    const opp2 = [];
    for (let y = mid - 1; y <= mid + 1; y++) {
      for (let x = mid - 1; x <= mid + 1; x++) {
        if ((x !== mid || y !== mid) && cells[y * n + x] === 2) opp2.push([x - mid, y - mid]);
      }
    }
    if (totalMoves === 2 && p === 1 && opp2.length === 1) {
      const [ox, oy] = opp2[0];
      const map = new Map();
      if (Math.abs(ox) === 1 && Math.abs(oy) === 1) {
        // O đi chéo (I9): Hoa Nguyệt (chính vuông góc) & Phố Nguyệt / Du Tinh
        map.set((mid - oy) * n + (mid + ox), 320); // cùng phía x, đối diện y (Hoa Nguyệt)
        map.set((mid + oy) * n + (mid - ox), 320); // đối diện x, cùng phía y
        map.set((mid - oy) * n + mid, 210);
        map.set(mid * n + (mid - ox), 210);
      } else {
        // O đi thẳng (H9): chéo hướng mở (Ngân Nguyệt / Khuê Nguyệt)
        const sx = ox === 0 ? 1 : -ox, sy = oy === 0 ? 1 : -oy;
        if (ox === 0) {
          map.set((mid + sy) * n + (mid + 1), 320);
          map.set((mid + sy) * n + (mid - 1), 320);
        } else {
          map.set((mid + 1) * n + (mid + sx), 320);
          map.set((mid - 1) * n + (mid + sx), 320);
        }
      }
      return map;
    }
    return null;
  }

  function masterMove(b, p, block2, timeBudgetMs) {
    if (!b || !b.cells) return null;
    const n = b.n || 15, opp = 3 - p, blk = block2 !== false;
    const cells = new Int8Array(b.cells);
    const totalMoves = b.moves ? b.moves.length : 0;

    // 1) Khai cuộc chuẩn trung tâm
    if (totalMoves === 0) return { x: n >> 1, y: n >> 1 };
    if (totalMoves === 1) {
      let fx = n >> 1, fy = n >> 1;
      for (let i = 0; i < cells.length; i++) if (cells[i]) { fx = i % n; fy = (i / n) | 0; break; }
      const mid = n >> 1;
      if (fx === mid && fy === mid) {
        const diag = [[mid - 1, mid - 1], [mid + 1, mid - 1], [mid - 1, mid + 1], [mid + 1, mid + 1]];
        const pick = diag[(Math.random() * diag.length) | 0];
        return { x: pick[0], y: pick[1] };
      }
      const dx = Math.sign(mid - fx) || 1, dy = Math.sign(mid - fy) || 1;
      const nx = Math.max(0, Math.min(n - 1, fx + dx)), ny = Math.max(0, Math.min(n - 1, fy + dy));
      if (!cells[ny * n + nx]) return { x: nx, y: ny };
    }

    const cands = mCollectCands(cells, n, 2);
    if (!cands.length) {
      for (let i = 0; i < cells.length; i++) if (cells[i] === 0) return { x: i % n, y: (i / n) | 0 };
      return null;
    }

    // 2) Thắng ngay trong 1 nước
    const myWins = mFindImmediateWins(cells, n, cands, p, blk);
    if (myWins.length) return { x: myWins[0] % n, y: (myWins[0] / n) | 0 };

    // 3) Chặn thua ngay trong 1 nước
    const oppWins = mFindImmediateWins(cells, n, cands, opp, blk);
    if (oppWins.length === 1) return { x: oppWins[0] % n, y: (oppWins[0] / n) | 0 };
    if (oppWins.length >= 2) {
      let bestK = oppWins[0], bestS = -Infinity;
      for (let i = 0; i < oppWins.length; i++) {
        const k = oppWins[i], s = mQuickLineScore(cells, n, k % n, (k / n) | 0, p, blk);
        if (s > bestS) { bestS = s; bestK = k; }
      }
      return { x: bestK % n, y: (bestK / n) | 0 };
    }

    let zHi = 0, zLo = 0;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i]) {
        const off = (cells[i] - 1) * 225 + i;
        zHi ^= ZOB_HI[off]; zLo ^= ZOB_LO[off];
      }
    }

    const budget = Math.max(80, Math.min(1600, Number(timeBudgetMs) || 260));
    const t0 = Date.now();
    const vcfTT = new Map();

    // 4) Tìm chuỗi chiếu tứ thắng tuyệt đối (VCF) hoặc Tam mở / Thế đôi liên hoàn (VCT)
    const vcfMove = mSolveVCF(cells, n, p, blk, 0, 12, zHi, zLo, t0 + Math.round(budget * 0.22), vcfTT);
    if (vcfMove >= 0) return { x: vcfMove % n, y: (vcfMove / n) | 0 };

    const vctDepth = budget >= 500 ? 4 : 3;
    const vctMove = mSolveVCT(cells, n, p, blk, 0, vctDepth, zHi, zLo, t0 + Math.round(budget * 0.42), new Map(), vcfTT);
    if (vctMove >= 0) return { x: vctMove % n, y: (vctMove / n) | 0 };

    // 5) Sắp xếp ứng viên & kiểm tra chống VCF / VCT của đối thủ
    const book = mOpeningBookBonus(cells, n, totalMoves, p);
    const scored = [];
    for (let i = 0; i < cands.length; i++) {
      const k = cands[i], x = k % n, y = (k / n) | 0;
      const bonus = book ? (book.get(k) || 0) : 0;
      scored.push({ k, x, y, s: mQuickLineScore(cells, n, x, y, p, blk) + bonus });
    }
    scored.sort((a, c) => c.s - a.s);

    const oppHasVcfNow = mSolveVCF(cells, n, opp, blk, 0, 8, zHi, zLo, t0 + Math.round(budget * 0.48), new Map()) >= 0;
    const oppVctNow = !oppHasVcfNow && budget >= 350
      && mSolveVCT(cells, n, opp, blk, 0, 3, zHi, zLo, t0 + Math.round(budget * 0.56), new Map(), new Map()) >= 0;

    const rootLimit = Math.min(scored.length, budget >= 500 ? 18 : 15);
    const rootList = [];
    const threatCheckDeadline = t0 + Math.round(budget * 0.64);
    for (let i = 0; i < rootLimit; i++) {
      const m = scored[i];
      let vcfBad = false, vctBad = false;
      if (oppHasVcfNow || i < 8) {
        cells[m.k] = p;
        const off = (p - 1) * 225 + m.k;
        const nHi = zHi ^ ZOB_HI[off], nLo = zLo ^ ZOB_LO[off];
        const oVcf = mSolveVCF(cells, n, opp, blk, 0, 7, nHi, nLo, threatCheckDeadline, new Map());
        if (oVcf >= 0) vcfBad = true;
        else if ((oppVctNow || i < 5) && Date.now() < threatCheckDeadline) {
          const oVct = mSolveVCT(cells, n, opp, blk, 0, 2, nHi, nLo, threatCheckDeadline, new Map(), new Map());
          if (oVct >= 0) vctBad = true;
        }
        cells[m.k] = 0;
      }
      const penalty = vcfBad ? 2600000 : vctBad ? 1300000 : 0;
      rootList.push({ k: m.k, x: m.x, y: m.y, s: m.s - penalty, penalty });
    }
    rootList.sort((a, c) => c.s - a.s);

    // 6) Tìm kiếm PVS (Principal Variation Search) + Killer Heuristic + Forced Extension + TT
    const deadline = t0 + budget;
    const tt = new Map();
    const killers = Array.from({ length: 24 }, () => [-1, -1]);
    let bestMove = rootList[0];
    let timedOut = false;
    let nodes = 0;

    function pvs(depth, ply, alpha, beta, turnSide, hHi, hLo) {
      if ((++nodes & 31) === 0 && Date.now() >= deadline) { timedOut = true; return 0; }
      const ttKey = zobKey(hHi, hLo, turnSide);
      const entry = tt.get(ttKey);
      let ttMove = -1;
      if (entry) {
        ttMove = entry.move;
        if (entry.depth >= depth) {
          if (entry.flag === 0) return entry.val;
          if (entry.flag === 1 && entry.val >= beta) return entry.val;
          if (entry.flag === -1 && entry.val <= alpha) return entry.val;
        }
      }

      if (depth <= 0) {
        return mEvalBoard(cells, n, p, turnSide, blk);
      }

      const cs = mCollectCands(cells, n, 2);
      if (!cs.length) return 0;

      const myWinsNow = mFindImmediateWins(cells, n, cs, turnSide, blk);
      if (myWinsNow.length) {
        const wScore = 9000000 - ply * 1000;
        return turnSide === p ? wScore : -wScore;
      }

      const fo = 3 - turnSide;
      const oppWinsNow = mFindImmediateWins(cells, n, cs, fo, blk);
      let moveKeys;
      let forcedExt = 0;
      if (oppWinsNow.length >= 2) {
        const lScore = 8000000 - ply * 1000;
        return turnSide === p ? -lScore : lScore;
      } else if (oppWinsNow.length === 1) {
        moveKeys = [oppWinsNow[0]];
        if (ply < 12) forcedExt = 1; // Kéo dài miễn phí khi chỉ có 1 nước chặn bắt buộc -> chống horizon effect
      } else {
        const k0 = killers[ply] ? killers[ply][0] : -1;
        const k1 = killers[ply] ? killers[ply][1] : -1;
        const loc = [];
        for (let i = 0; i < cs.length; i++) {
          const k = cs[i];
          let sc = mQuickLineScore(cells, n, k % n, (k / n) | 0, turnSide, blk);
          if (k === ttMove) sc += 200000000;
          else if (k === k0) sc += 90000;
          else if (k === k1) sc += 45000;
          loc.push({ k, s: sc });
        }
        loc.sort((a, c) => c.s - a.s);
        const cap = depth >= 5 ? 11 : depth >= 3 ? 10 : 8;
        moveKeys = [];
        for (let i = 0; i < Math.min(loc.length, cap); i++) moveKeys.push(loc[i].k);
      }

      const maximizing = turnSide === p;
      const offBase = (turnSide - 1) * 225;
      let bestVal = maximizing ? -Infinity : Infinity;
      let bestK = moveKeys[0];
      const origAlpha = alpha, origBeta = beta;
      const nextDepth = depth - 1 + forcedExt;

      for (let i = 0; i < moveKeys.length; i++) {
        const k = moveKeys[i];
        cells[k] = turnSide;
        const nHi = hHi ^ ZOB_HI[offBase + k], nLo = hLo ^ ZOB_LO[offBase + k];
        let val;
        if (i === 0) {
          val = pvs(nextDepth, ply + 1, alpha, beta, fo, nHi, nLo);
        } else {
          if (maximizing) {
            val = pvs(nextDepth, ply + 1, alpha, alpha + 1, fo, nHi, nLo);
            if (!timedOut && val > alpha && val < beta) {
              val = pvs(nextDepth, ply + 1, alpha, beta, fo, nHi, nLo);
            }
          } else {
            val = pvs(nextDepth, ply + 1, beta - 1, beta, fo, nHi, nLo);
            if (!timedOut && val > alpha && val < beta) {
              val = pvs(nextDepth, ply + 1, alpha, beta, fo, nHi, nLo);
            }
          }
        }
        cells[k] = 0;
        if (timedOut) return 0;

        if (maximizing) {
          if (val > bestVal) { bestVal = val; bestK = k; }
          if (val > alpha) alpha = val;
        } else {
          if (val < bestVal) { bestVal = val; bestK = k; }
          if (val < beta) beta = val;
        }
        if (alpha >= beta) {
          if (killers[ply] && killers[ply][0] !== k) {
            killers[ply][1] = killers[ply][0];
            killers[ply][0] = k;
          }
          break;
        }
      }

      const flag = bestVal <= origAlpha ? -1 : bestVal >= origBeta ? 1 : 0;
      if (tt.size < 45000) tt.set(ttKey, { depth, val: bestVal, flag, move: bestK });
      return bestVal;
    }

    const maxAllowedDepth = budget >= 650 ? 8 : budget >= 280 ? 6 : 4;
    for (let maxD = 2; maxD <= maxAllowedDepth; maxD += 2) {
      if (Date.now() >= deadline) break;
      let curBest = rootList[0], curBestVal = -Infinity;
      const offBase = (p - 1) * 225;
      let alpha = -Infinity;
      for (let i = 0; i < rootList.length; i++) {
        const m = rootList[i];
        if (Date.now() >= deadline) { timedOut = true; break; }
        cells[m.k] = p;
        const nHi = zHi ^ ZOB_HI[offBase + m.k], nLo = zLo ^ ZOB_LO[offBase + m.k];
        let val;
        if (i === 0) {
          val = pvs(maxD - 1, 1, alpha, Infinity, opp, nHi, nLo);
        } else {
          val = pvs(maxD - 1, 1, alpha, alpha + 1, opp, nHi, nLo);
          if (!timedOut && val > alpha) {
            val = pvs(maxD - 1, 1, alpha, Infinity, opp, nHi, nLo);
          }
        }
        cells[m.k] = 0;
        if (timedOut) break;
        val -= m.penalty;
        m.searchScore = val;
        if (val > curBestVal) { curBestVal = val; curBest = m; }
        if (val > alpha) alpha = val;
      }
      if (!timedOut) {
        bestMove = curBest;
        rootList.sort((a, c) => (c.searchScore ?? -Infinity) - (a.searchScore ?? -Infinity));
        if (curBestVal >= 7000000) break;
      } else {
        break;
      }
    }

    return { x: bestMove.x, y: bestMove.y };
  }

  root.Caro = { newBoard, at, play, undo, winLine, full, bestMove, masterMove, evalCell, candidates, moveTags, analyse };
})(typeof window !== 'undefined' ? window : globalThis);
