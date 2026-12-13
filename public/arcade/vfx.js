/* Hiệu ứng hạt dùng chung cho mini game — 1 canvas phủ màn hình, pointer-events: none.
   Chỉ chạy requestAnimationFrame khi còn hạt; hết hạt → dừng hẳn (0 CPU). Trần 260 hạt, DPR tối đa 2.
   Giảm chuyển động (prefers-reduced-motion) → chỉ giữ hiệu ứng nhỏ, không pháo giấy/tia sáng.
   API: Vfx.burst(x,y,o) · Vfx.ring(x,y,o) · Vfx.confetti(o) · Vfx.coins(from,to,o) · Vfx.rays(x,y,o) · Vfx.sparkle(el|{x,y},o)
   Toạ độ là px màn hình (clientX/Y). from/to có thể là phần tử DOM (lấy tâm). */
(function (root) {
  'use strict';
  const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cv = null, cx = null, bv = null, bx = null, W = 0, H = 0, dpr = 1, raf = 0, last = 0;
  const P = [], R = [], MAX = 260;
  function ensure() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:60';
    document.body.appendChild(cv); cx = cv.getContext('2d');
    // lớp sau: tia sáng / vòng nằm DƯỚI bảng popup (z 45) nhưng trên nền tối → không che chữ
    bv = document.createElement('canvas'); bv.setAttribute('aria-hidden', 'true');
    bv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:44';
    document.body.appendChild(bv); bx = bv.getContext('2d'); size();
    root.addEventListener('resize', size);
  }
  function size() { if (!cv) return; dpr = Math.min(2, root.devicePixelRatio || 1); W = root.innerWidth; H = root.innerHeight; [cv, bv].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }); }
  const pt = (a) => { if (!a) return { x: W / 2, y: H / 2 }; if (a.getBoundingClientRect) { const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } return a; };
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function add(p) { if (P.length >= MAX) P.shift(); P.push(p); }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    bx.setTransform(dpr, 0, 0, dpr, 0, 0); bx.clearRect(0, 0, W, H);
    const front = cx;
    for (let i = R.length - 1; i >= 0; i--) {   // vòng sóng + tia sáng
      const r = R[i]; r.t += dt; cx = r.back ? bx : front; const k = r.t / r.life; if (k >= 1) { R.splice(i, 1); continue; }
      if (r.kind === 'ring') { cx.globalAlpha = (1 - k) * r.a; cx.strokeStyle = r.color; cx.lineWidth = Math.max(0.5, r.w * (1 - k) + 1); cx.beginPath(); cx.arc(r.x, r.y, Math.max(0.5, r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 3))), 0, 6.283); cx.stroke(); }
      else { cx.save(); cx.translate(r.x, r.y); cx.rotate(r.rot + r.t * 0.6); cx.globalAlpha = Math.sin(Math.PI * k) * r.a; cx.fillStyle = r.color;
        for (let j = 0; j < r.n; j++) { cx.rotate(6.283 / r.n); cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(-r.wid, -r.len); cx.lineTo(r.wid, -r.len); cx.closePath(); cx.fill(); } cx.restore(); }
    }
    cx = front; cx.globalAlpha = 1; bx.globalAlpha = 1;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.t += dt;
      if (p.t >= p.life) { P.splice(i, 1); if (p.done) p.done(); continue; }
      if (p.path) {   // bay theo đường cong tới đích
        const k = Math.min(1, p.t / p.life), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const mx = (p.x0 + p.x1) / 2 + p.bend, my = Math.min(p.y0, p.y1) - 60;
        p.x = (1 - e) * (1 - e) * p.x0 + 2 * (1 - e) * e * mx + e * e * p.x1; p.y = (1 - e) * (1 - e) * p.y0 + 2 * (1 - e) * e * my + e * e * p.y1;
      } else { p.vy += p.g * dt; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
      const fade = p.path ? 1 : Math.min(1, (p.life - p.t) / (p.life * 0.35));
      cx.globalAlpha = fade; cx.fillStyle = p.color;
      if (p.shape === 'conf') { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, Math.abs(Math.cos(p.t * 9 + p.ph))); cx.fillRect(-p.s, -p.s * 0.45, p.s * 2, p.s * 0.9); cx.restore(); }
      else if (p.shape === 'coin') { const sx = Math.abs(Math.cos(p.t * 10 + p.ph)) * 0.8 + 0.2; cx.save(); cx.translate(p.x, p.y); cx.scale(sx, 1); cx.fillStyle = '#9c6a00'; cx.beginPath(); cx.arc(0, 1.2, Math.max(0.5, p.s), 0, 6.283); cx.fill(); cx.fillStyle = p.color; cx.beginPath(); cx.arc(0, 0, Math.max(0.5, p.s), 0, 6.283); cx.fill(); cx.fillStyle = '#fff6c0'; cx.fillRect(-p.s * 0.45, -p.s * 0.55, p.s * 0.4, p.s * 0.4); cx.restore(); }
      else if (p.shape === 'star') { const s = p.s * (0.6 + 0.4 * Math.sin(p.t * 14 + p.ph)); cx.fillRect(p.x - s, p.y - s * 0.22, s * 2, s * 0.44); cx.fillRect(p.x - s * 0.22, p.y - s, s * 0.44, s * 2); }
      else { cx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
    }
    cx.globalAlpha = 1;
    if (P.length || R.length) raf = requestAnimationFrame(loop); else { raf = 0; cx.clearRect(0, 0, W, H); bx.clearRect(0, 0, W, H); }
  }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const V = {
    reduce,
    /* chùm hạt nổ tung (đặt quân, chặn, mở khoá) */
    burst(x, y, o) {
      ensure(); o = o || {}; const n = reduce ? Math.min(6, o.n || 14) : o.n || 14, cols = o.colors || ['#ffd84a', '#fff'];
      for (let i = 0; i < n; i++) { const a = (o.angle != null ? o.angle : Math.random() * 6.283) + (Math.random() - 0.5) * (o.spread || 6.283), sp = (o.speed || 160) * (0.4 + Math.random() * 0.8);
        add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.g == null ? 260 : o.g, drag: o.drag || 0.92, s: (o.size || 4) * (0.6 + Math.random() * 0.8), color: pick(cols), shape: o.shape || 'sq', life: (o.life || 0.6) * (0.7 + Math.random() * 0.6), t: 0, rot: 0, vr: 0, ph: Math.random() * 6 }); }
      kick();
    },
    /* vòng sóng lan ra */
    ring(x, y, o) { ensure(); o = o || {}; R.push({ kind: 'ring', back: !!o.back, x, y, r0: o.r0 || 6, r1: o.r1 || 60, w: o.w || 6, color: o.color || '#fff', a: o.a || 0.9, life: o.life || 0.45, t: 0 }); kick(); },
    /* tia sáng xoay (mở rương, lên bậc) */
    rays(x, y, o) { if (reduce) return; ensure(); o = o || {}; R.push({ kind: 'rays', back: o.back !== false, x, y, n: o.n || 12, len: o.len || 160, wid: o.wid || 14, color: o.color || '#ffe27a', a: o.a || 0.35, life: o.life || 1.6, t: 0, rot: Math.random() * 6 }); kick(); },
    /* pháo giấy toàn màn hình (thắng, lên bậc) */
    confetti(o) {
      if (reduce) return; ensure(); o = o || {}; const n = o.n || 110, cols = o.colors || ['#ffd84a', '#ff5a6a', '#5cd0ff', '#7dff9a', '#c48cff', '#fff'];
      for (let i = 0; i < n; i++) { const left = i % 2 === 0, x = o.x != null ? o.x : left ? -10 : W + 10, y = o.y != null ? o.y : H * (0.55 + Math.random() * 0.2), a = o.x != null ? -Math.PI / 2 + (Math.random() - 0.5) * 1.8 : left ? -1.0 - Math.random() * 0.5 : -Math.PI + 1.0 + Math.random() * 0.5, sp = 380 + Math.random() * 420;
        add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 520, drag: 0.975, s: 4 + Math.random() * 4, color: pick(cols), shape: 'conf', life: 2.2 + Math.random() * 1.2, t: 0, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, ph: Math.random() * 6 }); }
      kick();
    },
    /* xu bay từ A về B (ví); onEach gọi khi từng đồng tới (đếm số + tiếng leng keng) */
    coins(from, to, o) {
      ensure(); o = o || {}; const a = pt(from), b = pt(to), n = reduce ? 1 : Math.min(o.n || 8, 14);
      for (let i = 0; i < n; i++) setTimeout(() => add({ path: true, x0: a.x + (Math.random() - 0.5) * 30, y0: a.y + (Math.random() - 0.5) * 20, x1: b.x, y1: b.y, bend: (Math.random() - 0.5) * 140, x: a.x, y: a.y, s: o.size || 7, color: o.color || '#ffcf33', shape: 'coin', life: 0.55 + Math.random() * 0.2, t: 0, ph: Math.random() * 6, done: () => { V.burst(b.x, b.y, { n: 4, size: 3, speed: 80, g: 0, life: 0.3, colors: ['#fff6c0', o.color || '#ffcf33'] }); if (o.onEach) o.onEach(i); } }), i * (reduce ? 0 : 55));
      kick();
    },
    /* lấp lánh quanh phần tử (món vừa mua/trang bị) */
    sparkle(el, o) {
      ensure(); o = o || {}; const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : { left: el.x - 20, top: el.y - 20, width: 40, height: 40 };
      const n = reduce ? 3 : o.n || 12;
      for (let i = 0; i < n; i++) add({ x: r.left + Math.random() * r.width, y: r.top + Math.random() * r.height, vx: 0, vy: -20 - Math.random() * 30, g: 0, drag: 1, s: 3 + Math.random() * 4, color: pick(o.colors || ['#fff6c0', '#ffd84a', '#fff']), shape: 'star', life: 0.5 + Math.random() * 0.6, t: 0, rot: 0, vr: 0, ph: Math.random() * 6 });
      kick();
    },
    /* rung phần tử (rương, lỗi) bằng Web Animations — không chạy khi giảm chuyển động */
    shake(el, px, ms) { if (reduce || !el || !el.animate) return; const d = px || 4; el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${d}px,-1px) rotate(2deg)` }, { transform: `translate(-${d}px,1px) rotate(-2deg)` }, { transform: `translate(${d / 2}px,0)` }, { transform: 'none' }], { duration: ms || 260, easing: 'steps(5)' }); },
    clear() { P.length = 0; R.length = 0; },
    get busy() { return P.length + R.length; },
  };
  root.Vfx = V;
})(window);
