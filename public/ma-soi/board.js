/* Ma Sói – bàn chơi vector (thay scene.js pixel): nền trời/đất phẳng + bàn tròn, người chơi ngồi quanh.
   Chỉ vẽ nền, bàn và hiệu ứng. Ghế (avatar + tên) là các nút HTML do app.js dựng trong #labels, đặt theo anchor(i).
   API: update(V) · start() · stop() · anchor(i) → {x,y} (% của sân khấu) · fx(name,opts) [howl night dawn gavel confetti eye shield shot bite potion death] · hint({seat:out}) · react(seat,emoji) · say(seat) · speak() · setSel() · onPick() */
(function (root) {
  'use strict';
  var V = root.MsVec;
  function Board(stage, opts) {
    opts = opts || {};
    var reduce = !!opts.reduce, state = null, pos = [], alive = [], pick = null;
    stage.classList.add('bd');
    var bg = document.createElement('div'); bg.className = 'bd-bg';
    bg.innerHTML = '<div class="bd-art"></div><div class="bd-cap"></div>';
    stage.insertBefore(bg, stage.firstChild);
    var fxl = document.createElement('div'); fxl.className = 'bd-fx'; fxl.setAttribute('aria-hidden', 'true'); stage.appendChild(fxl);
    bg.insertAdjacentHTML('beforeend', '<div class="bd-fog f1"></div><div class="bd-fog f2"></div>');
    var art = bg.querySelector('.bd-art'), cap = bg.querySelector('.bd-cap'), lastAsp = 0, hints = {};
    var emit = typeof opts.onFx === 'function' ? opts.onFx : function () {};
    function paint() {
      var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      var asp = w / h; if (Math.abs(asp - lastAsp) < 0.03) return; lastAsp = asp;
      art.innerHTML = root.MsDecor.render(Math.round(400 * Math.min(2.2, Math.max(0.7, asp))), 11);
    }
    paint();
    if (root.ResizeObserver) new root.ResizeObserver(paint).observe(stage); else root.addEventListener('resize', paint);

    function layout(n, you) {
      pos = [];
      var tall = stage.clientWidth / Math.max(1, stage.clientHeight) < 1.3;   // sân dọc: kéo vòng ghế lên để tên ghế dưới không đụng bộ đếm
      var rx = n > 8 ? 39 : 38, ry = tall ? 23.5 : 25, cx = 50, cy = tall ? 50 : 52, base = Math.PI / 2, step = (Math.PI * 2) / Math.max(1, n), off = you >= 0 ? you : 0;
      for (var i = 0; i < n; i++) {
        var a = base + ((i - off + n) % n) * step;
        pos[i] = { x: +(cx + rx * Math.cos(a)).toFixed(2), y: +(cy + ry * Math.sin(a)).toFixed(2) };
      }
    }
    function update(S) {
      state = S;
      var n = S.seats.length;
      var tk = stage.clientWidth / Math.max(1, stage.clientHeight) < 1.3;
      if (pos.length !== n || layout.you !== S.you || layout.tall !== tk) { layout(n, S.you); layout.you = S.you; layout.tall = tk; }
      var night = S.phase === 'night' || S.phase === 'witch';
      stage.classList.toggle('is-night', night);
      paint();
      cap.textContent = S.status === 'wait' ? (n + '/' + S.cap) : S.status === 'end' ? (S.winner === 'v' ? 'Dân thắng' : 'Sói thắng') : (night ? 'Đêm ' : 'Ngày ') + S.day;
      // người vừa chết → hiệu ứng
      S.seats.forEach(function (s, i) { if (alive[i] === true && !s.alive && S.status === 'play') { fx('death', { seat: i, out: hints[i] || s.out || null }); delete hints[i]; } alive[i] = !!s.alive; });
      alive.length = n;
      stage.style.setProperty('--n', n);
    }
    function anchor(i) { return pos[i] || null; }

    function spawn(cls, i, html, ms) {
      var a = pos[i]; if (!a) return null;
      var e = document.createElement('div'); e.className = 'fx ' + cls; e.style.left = a.x + '%'; e.style.top = a.y + '%'; e.innerHTML = html || '';
      fxl.appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, ms || 1400); return e;
    }
    /* ---- hiệu ứng toàn sân ---- */
    var shakeT = 0;
    function shake(ms) { if (reduce) return; stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); clearTimeout(shakeT); shakeT = setTimeout(function () { stage.classList.remove('shake'); }, ms || 420); }
    function layer(cls, html, ms) {
      var e = document.createElement('div'); e.className = 'fxs ' + cls; e.innerHTML = html || ''; fxl.appendChild(e);
      setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, ms || 1600); return e;
    }
    var BAT = '<svg viewBox="-18 -10 36 20"><path d="M0 0q-6-8-16-6q4 3 5 8q-4-1-8 1q6 2 9 7q2-4 5-4q2 3 5 3q3 0 5-3q3 0 5 4q3-5 9-7q-4-2-8-1q1-5 5-8q-10-2-16 6z" fill="currentColor"/></svg>';
    function bats() {
      var h = ''; for (var i = 0; i < 6; i++) h += '<i style="--y:' + (6 + Math.random() * 40).toFixed(0) + '%;--d:' + (i * 0.16 + Math.random() * 0.2).toFixed(2) + 's;--s:' + (0.7 + Math.random() * 0.8).toFixed(2) + '">' + BAT + '</i>';
      return h;
    }
    function particles(n, cls, glyph) {
      var h = ''; for (var i = 0; i < n; i++) h += '<i class="' + cls + '" style="--a:' + ((Math.random() - 0.5) * 70).toFixed(0) + 'px;--r:' + (Math.random() * 40 - 20).toFixed(0) + 'deg;--d:' + (Math.random() * 0.35).toFixed(2) + 's;--s:' + (0.6 + Math.random() * 0.8).toFixed(2) + '">' + (glyph || '') + '</i>';
      return h;
    }
    var RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ';
    function circle() {
      var r = '', i; for (i = 0; i < 12; i++) { var a = i * 30; r += '<text transform="rotate(' + a + ' 50 50) translate(50 12)" text-anchor="middle" font-size="9" fill="currentColor">' + RUNES[i] + '</text>'; }
      return '<svg viewBox="0 0 100 100" class="mc"><g fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="33" stroke-dasharray="3 3"/><path d="M50 17l28.6 49.5H21.4z"/><path d="M50 83l-28.6-49.5h57.2z" opacity=".7"/></g>' + r + '</svg>';
    }
    function fx(name, o) {
      o = o || {};
      emit(name, o);
      if (name === 'howl') {
        stage.classList.remove('howl'); void stage.offsetWidth; stage.classList.add('howl'); setTimeout(function () { stage.classList.remove('howl'); }, 1700);
        if (!reduce) layer('s-bats', bats(), 2600);
        shake(500); return;
      }
      if (name === 'night') { layer('s-wipe night', '<b></b><span class="s-moon"></span>', 2000); return; }
      if (name === 'dawn') { layer('s-wipe dawn', '<b></b><span class="s-sun"></span><u></u>', 2000); return; }
      if (name === 'gavel') { layer('s-gavel', '<i></i><i></i>', 900); shake(380); return; }
      if (name === 'confetti') { confetti(o.kind); return; }
      if (o.seat == null) return;
      var by = null;
      if (name === 'eye') { spawn('f-ring f-eye', o.seat, '<span class="mcw">' + circle() + '</span>' + V.icon('eye', 30) + particles(8, 'p-spark', ''), 1700); }
      else if (name === 'shield') { spawn('f-ring f-shield', o.seat, '<span class="dome"></span>' + V.icon('shield', 30), 1700); }
      else if (name === 'shot') {
        if (o.by != null && o.by !== o.seat && pos[o.by]) spawn('f-muzzle', o.by, '<i></i>', 520);
        spawn('f-cross', o.seat, '<svg viewBox="0 0 60 60"><g fill="none" stroke="currentColor" stroke-width="3"><circle cx="30" cy="30" r="17"/><path d="M30 4v14M30 42v14M4 30h14M42 30h14"/></g></svg>', 900);
        spawn('f-ring f-shot', o.seat, V.icon('shot', 34), 1100); layer('s-flash', '', 420); shake(420);
      }
      else if (name === 'bite') { spawn('f-claw', o.seat, '<i></i><i></i><i></i>' + particles(7, 'p-blood', ''), 1200); layer('s-flash red', '', 500); shake(360); }
      else if (name === 'potion') {
        if (o.kind === 'heal') spawn('f-ring f-heal', o.seat, V.icon('potion-heal', 30) + particles(9, 'p-plus', '+'), 1700);
        else spawn('f-ring f-poison', o.seat, V.icon('potion-poison', 30) + particles(9, 'p-bub', ''), 1700);
      }
      else if (name === 'death') {
        spawn('f-ring f-death', o.seat, V.icon('skull', 30), 1500);
        spawn('f-soul', o.seat, '<svg viewBox="0 0 40 56"><path d="M20 2C10 2 4 10 4 20v22c0 4 3 4 5 1l4-4 3 6 4-6 4 6 3-6 4 4c2 3 5 3 5-1V20C36 10 30 2 20 2z" fill="currentColor"/><circle cx="14" cy="20" r="3" fill="#0b0f2e"/><circle cx="26" cy="20" r="3" fill="#0b0f2e"/><ellipse cx="20" cy="29" rx="3" ry="4" fill="#0b0f2e"/></svg>', 2600);
        if (o.out === 'bite') fx('bite', { seat: o.seat }); else if (o.out === 'vote') fx('gavel'); else if (o.out === 'poison') spawn('f-ring f-poison', o.seat, particles(10, 'p-bub', ''), 1500);
      }
    }
    /* mưa giấy cuối ván – lớp riêng trên cùng (trên cả hộp thoại kết quả) */
    var cfl = null, cfT = 0;
    function confetti(kind) {
      if (reduce) return;
      if (!cfl) { cfl = document.createElement('div'); cfl.className = 'ms-confetti'; cfl.setAttribute('aria-hidden', 'true'); document.body.appendChild(cfl); }
      var wolf = kind === 'wolf', cols = wolf ? ['#c8283a', '#8a1424', '#ff5a4d', '#3a0a14'] : ['#ffd45a', '#fff0b0', '#f0a82e', '#ffffff', '#ff9ab0'], h = '', n = wolf ? 46 : 64, i;
      for (i = 0; i < n; i++) h += '<i class="' + (wolf ? 'drop' : 'petal') + '" style="left:' + (Math.random() * 100).toFixed(1) + '%;--c:' + cols[i % cols.length] + ';--w:' + (6 + Math.random() * 9).toFixed(0) + 'px;--t:' + (3 + Math.random() * 2.6).toFixed(2) + 's;--dl:' + (Math.random() * 1.6).toFixed(2) + 's;--sw:' + ((Math.random() - 0.5) * 120).toFixed(0) + 'px;--rt:' + (180 + Math.random() * 540).toFixed(0) + 'deg"></i>';
      cfl.innerHTML = h; clearTimeout(cfT); cfT = setTimeout(function () { if (cfl) cfl.innerHTML = ''; }, 7000);
    }
    function hint(map) { for (var k in map) hints[k] = map[k]; }
    function react(seat, e) { spawn('f-react', seat, '<span>' + e + '</span>', 1800); }
    function say(seat) { spawn('f-say', seat, '<i></i><i></i><i></i>', 1300); }
    return {
      update: update, anchor: anchor, fx: fx, react: react, say: say,
      speak: function () {}, setSel: function (i) { pick = i; }, onPick: function () {}, start: function () {}, stop: function () {},
      snapAll: function () {}, redraw: function () {}, hint: hint, confetti: confetti,
    };
  }
  root.MsBoard = Board;
})(typeof window !== 'undefined' ? window : globalThis);
