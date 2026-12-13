/* Đuổi Hình Bắt Chữ (sự kiện 22:00) - launcher độc lập: nhắc/đăng ký, chip đếm ngược, mở khung sự kiện (iframe /draw/live.html), nhận thưởng.
   Không dùng biến toàn cục của game. Chèn: <link rel="stylesheet" href="draw.css"> và <script defer src="draw.js"></script>. Khung sự kiện: draw/live.html + live.js + live.css. */
(function () {
  'use strict';
  try {
    if (window.NetcoDraw) return;
    var CFG = window.__DQ_CFG || {};
    var API = CFG.api || '/api/draw';
    var LIVE_URL = CFG.live || '/draw/live.html';
    var D = { offset: 0, st: null, dead: false, day: '', startAt: 0, pollT: null, registered: false, overlayOn: false, minimized: false, autoOpened: false, closed: false, view: 'lobby', remindMode: '', remindBusy: false, frame: null, chipOn: false, chipLive: false, chipShopTxt: '', chipDockTxt: '' };
    var el = {};
    window.NetcoDraw = D;
    function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
    var dockCollapsed = ss('dq-dock-col') === '1';
    var liveUncollapsedDay = '';
    var liveToastDay = '';
    var lastChipHtml = '';
    var drag = { active: false, moved: false, startY: 0, startTop: 0, pointerId: null, suppressUntil: 0 };
    var fetch = function (u, opts) {
      if (window.__TTC_DRAW_BRIDGE && typeof window.__TTC_DRAW_BRIDGE.handleFetch === 'function') {
        return window.__TTC_DRAW_BRIDGE.handleFetch(String(u || ''), opts);
      }
      return window.fetch(u, opts);
    };

    function now() {
      try {
        if (window.__TTC_DRAW_BRIDGE && typeof window.__TTC_DRAW_BRIDGE.getServerNow === 'function') {
          var t = window.__TTC_DRAW_BRIDGE.getServerNow();
          if (typeof t === 'number' && t > 1704067200000) return t;
        }
      } catch (e) {}
      return Date.now() + D.offset;
    }
    function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
    function hhmm(ts) { var d = new Date(ts); return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); }
    function startSubLabel(ts) {
      var d = new Date(ts), cur = new Date(now()), dv = new Date(ts + 7 * 3600000);
      var loc = hhmm(ts);
      var vn = (dv.getUTCHours() < 10 ? '0' : '') + dv.getUTCHours() + ':' + (dv.getUTCMinutes() < 10 ? '0' : '') + dv.getUTCMinutes();
      var sameLocalDay = d.getFullYear() === cur.getFullYear() && d.getMonth() === cur.getMonth() && d.getDate() === cur.getDate();
      var dayPrefix = sameLocalDay ? (d.getHours() >= 18 ? 'Tối nay ' : 'Hôm nay ') : 'Ngày mai ';
      return dayPrefix + loc + (d.getTimezoneOffset() !== -420 ? ' (' + vn + ' GMT+7)' : '');
    }
    function safe(fn) { return function () { try { return fn.apply(this, arguments); } catch (e) { try { console.warn('[draw]', e); } catch (_) { } } }; }

    /* ---------- DOM gốc ---------- */
    function build() {
      var r = document.createElement('div');
      r.className = 'dq-root'; r.id = 'dq-root';
      r.innerHTML = '<button type="button" class="dq-chip" id="dq-chip" aria-label="Đuổi Hình Bắt Chữ"></button>' +
        '<div class="dq-remind" id="dq-remind" role="dialog" aria-label="Đuổi Hình Bắt Chữ"></div>' +
        '<div class="dq-ev" id="dq-ev" role="dialog" aria-modal="true" aria-label="Đuổi Hình Bắt Chữ"></div>';
      document.body.appendChild(r);
      /* 22/10: game (js/ui.js syncModalFocus) đặt inert lên MỌI phần tử con của <body> mỗi khi có hộp thoại mở (sự kiện ngẫu nhiên, quà, thông báo…),
         kể cả lớp phủ này → nhìn thấy nhưng KHÔNG bấm được, mà hộp thoại nằm dưới lớp phủ nên người chơi không thấy để đóng. Gỡ inert ngay khi bị đặt. */
      try {
        var keepLive = function () { if (r.inert) r.inert = false; };
        new MutationObserver(keepLive).observe(r, { attributes: true, attributeFilter: ['inert'] });
        keepLive();
      } catch (e) { }
      el.root = r; el.chip = r.querySelector('#dq-chip'); el.remind = r.querySelector('#dq-remind'); el.ev = r.querySelector('#dq-ev');
      bindChipEvents();
      el.remind.addEventListener('click', safe(onRemindClick));
      setInterval(safe(tick), 1000);
      window.addEventListener('message', safe(onFrameMsg));
      var wake = safe(function () { if (!document.hidden && D.overlayOn) post({ drawCmd: 'wake' }); });
      document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); window.addEventListener('online', wake);
      window.addEventListener('netco:draw-override', safe(function () { D.dead = false; D.remindBusy = false; poll(); }));
      var rafId = 0;
      var syncPos = safe(function () {
        if (rafId) return;
        rafId = requestAnimationFrame(function () { rafId = 0; placeChip(); });
      });
      window.addEventListener('resize', syncPos);
      window.addEventListener('orientationchange', syncPos);
      window.addEventListener('ttc:event-chip-layout', syncPos);
      try {
        if (typeof MutationObserver !== 'undefined') {
          var appRoot = document.getElementById('app');
          if (appRoot) new MutationObserver(syncPos).observe(appRoot, { childList: true, subtree: true });
          if (document.body) new MutationObserver(syncPos).observe(document.body, { childList: true });
        }
      } catch (e) { }
    }
    /* Vào sự kiện thì tạm dừng game bên dưới (script client/event-pause.js trong bundle game); thu nhỏ/đóng thì chạy tiếp. */
    function pauseGame(on) { try { window.dispatchEvent(new CustomEvent('netco:event-pause', { detail: { on: !!on } })); } catch (e) { } }
    function post(m) { try { if (D.frame && D.frame.contentWindow) D.frame.contentWindow.postMessage(m, location.origin); } catch (e) { } }

    /* ---------- trạng thái từ API ---------- */
    function die() { D.dead = true; clearTimeout(D.pollT); hideRemind(); setChip(''); closeOverlay(true); }
    function nextDelay() {
      var slow = CFG.pollSlow || 300000, fast = CFG.pollFast || 30000;
      if (!D.startAt) return slow;
      var t = now() - D.startAt, a = 1800000, b = 1500000;
      if (t >= -a && t <= b) return fast;
      if (t < -a) return Math.max(2000, Math.min(slow, -a - t + 1000));
      return slow;
    }
    function schedulePoll(delay) { clearTimeout(D.pollT); if (D.dead) return; D.pollT = setTimeout(poll, delay == null ? nextDelay() : delay); }
    function poll() {
      if (D.dead) return;
      var done = false;
      try {
        fetch(API + '/state', { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } })
          .then(function (r) { if (r.status === 403 || r.status === 404) { die(); return null; } if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
          .then(function (j) { if (j === null) return; done = true; applyState(j); })
          .catch(function () { })
          .then(function () { if (!D.dead) schedulePoll(done ? undefined : 60000); });
      } catch (e) { schedulePoll(60000); }
    }
    var applyState = safe(function (st) {
      if (!st || st.enabled === false) { die(); return; }
      if (typeof st.serverNow === 'number') D.offset = st.serverNow - Date.now();
      var nd = String(st.day || '');
      if (D.day && nd !== D.day) { closeOverlay(true); D.closed = false; D.autoOpened = false; D.view = 'lobby'; D.minimized = false; hideRemind(); }
      D.st = st; D.day = nd; D.registered = !!st.registered;
      if (st.startAt) D.startAt = st.startAt;
      if (D.day && ls('dq-done-' + D.day) === '1' && st.phase !== 'live') D.closed = true;
      refreshUI();
    });

    /* ---------- điều phối giao diện ---------- */
    function dismissKey(live) { return (live ? 'dq-dismissL-' : 'dq-dismiss-') + D.day; }
    function computePhase(st, t) {
      if (!st) return 'off';
      if (!D.startAt) return st.phase || 'off';
      var regOpenAt = typeof st.regOpenAt === 'number' && st.regOpenAt > 0 ? st.regOpenAt : (D.startAt - 1800000);
      var endAt = (typeof st.endAt === 'number' && st.endAt > 0 ? st.endAt : (D.startAt + 640000)) + 12000;
      if (t < regOpenAt) return 'off';
      if (t < D.startAt) return 'register';
      if (t < endAt) return 'live';
      return 'ended';
    }
    var refreshUI = safe(function () {
      var st = D.st; if (!st || D.dead) return;
      var t = now(), phase = computePhase(st, t), started = !!(D.startAt && t >= D.startAt);
      var live = phase === 'live' || (started && phase !== 'ended' && phase !== 'off');
      if (!D.registered && !st.eligible) {
        hideRemind(); setChip('');
        if (D.overlayOn || D.frame) closeOverlay(true);
        return;
      }
      if (phase === 'ended' || phase === 'off') { if (!D.overlayOn && !D.frame) { hideRemind(); setChip(''); } return; }
      if (D.closed) { hideRemind(); setChip(''); return; }
      if (D.registered) {
        hideRemind();
        if (D.startAt && t >= D.startAt - 90000 && !D.frame) ensureFrame();
        if (live && !D.autoOpened) { D.autoOpened = true; D.minimized = false; openOverlay(); }
        if (D.overlayOn) setChip('', '', false); else setChip(chipText(live), dockChipText(live), live);
      } else if (st.eligible) {
        if (D.overlayOn) setChip('', '', false); else setChip(chipText(live), dockChipText(live), live);
        if (live && ls(dismissKey(true)) !== '1') showRemind('live');
        else if (!live && phase === 'register' && ls(dismissKey(false)) !== '1') showRemind('reg');
        else hideRemind();
      } else { hideRemind(); setChip('', '', false); }
    });
    function chipText(live) {
      if (live || (D.startAt && now() >= D.startAt)) return '🎨 Đuổi hình · LIVE';
      return '🎨 Đuổi hình ' + mmss(D.startAt - now());
    }
    function dockChipText(live) {
      if (live || (D.startAt && now() >= D.startAt)) return '🎨 LIVE';
      return '🎨 ' + mmss(D.startAt - now());
    }
    function notifyChipLayout() { try { window.dispatchEvent(new CustomEvent('ttc:event-chip-layout')); } catch (e) { } }
    function hasVisibleEl(sel) {
      try {
        var els = document.querySelectorAll(sel);
        for (var i = 0; i < els.length; i++) { if (els[i].offsetHeight > 0) return true; }
      } catch (e) { }
      return false;
    }
    function getChipMode() {
      try {
        if (hasVisibleEl('.start-screen, .crash-wrap, .rotate-wrap, #rq-ev.on')) return 'hidden';
        if (hasVisibleEl('.serve-sheet, .serve-block, .pg-mg-modal')) return 'serve';
        if (hasVisibleEl('.sheet, .app-tablet, .sheet-backdrop, .ec-game-sheet, .xg-screen, .xg-game-sheet, .bk-screen, .vua-game-sheet, .modal-wrap, .ev-wrap, .cp-modal-backdrop, .ttc-lixi-backdrop, .lb-fixed-overlay, .modal-backdrop, [role="dialog"]:not(#dq-ev):not(#rq-ev):not(#dq-remind):not(#rq-remind), [aria-modal="true"]:not(#dq-ev):not(#rq-ev)')) return 'dock';
        var hud = document.getElementById('hud');
        if (hud && !hud.hidden && hud.offsetHeight > 0) return 'shop';
        if (hasVisibleEl('.mk-screen, .rp-screen, .vua-screen, .mk-topbar')) return 'dock';
      } catch (e) { }
      return 'hidden';
    }
    function getDockYRatio() {
      var v = parseFloat(ls('ttc_evt_dock_y'));
      return isFinite(v) ? Math.max(0.05, Math.min(0.92, v)) : 0.44;
    }
    function saveDockYRatio(r) {
      ls('ttc_evt_dock_y', String(Math.round(Math.max(0.05, Math.min(0.92, r)) * 1000) / 1000));
    }
    function showServeLiveToast() {
      if (!D.day || liveToastDay === D.day) return;
      liveToastDay = D.day;
      try {
        var d = document.createElement('div');
        d.className = 'dq-live-toast';
        d.setAttribute('role', 'status');
        d.textContent = '🎨 Đuổi Hình Bắt Chữ đang LIVE! Làm xong đơn nhớ vào chơi nhé';
        (el.root || document.body).appendChild(d);
        setTimeout(function () { try { d.remove(); } catch (e) {} }, 4000);
      } catch (e) {}
    }
    function bindChipEvents() {
      var c = el.chip; if (!c) return;
      c.addEventListener('pointerdown', safe(function (ev) {
        if (!c.classList.contains('is-dock')) return;
        if (ev.target && ev.target.closest && ev.target.closest('[data-dock-tog]')) return;
        drag.active = true; drag.moved = false; drag.startY = ev.clientY;
        drag.startTop = c.getBoundingClientRect().top; drag.pointerId = ev.pointerId;
        try { c.setPointerCapture(ev.pointerId); } catch (e) {}
      }));
      c.addEventListener('pointermove', safe(function (ev) {
        if (!drag.active || (drag.pointerId != null && ev.pointerId !== drag.pointerId)) return;
        var dy = ev.clientY - drag.startY;
        if (!drag.moved && Math.abs(dy) >= 8) { drag.moved = true; c.classList.add('is-dragging'); }
        if (!drag.moved) return;
        var h = c.offsetHeight || 28, minT = 62, maxT = Math.max(minT, window.innerHeight - h - 84);
        var top = Math.max(minT, Math.min(maxT, drag.startTop + dy));
        c.style.top = Math.round(top) + 'px';
        saveDockYRatio((top - minT) / Math.max(1, maxT - minT));
      }));
      var endDrag = safe(function () {
        if (!drag.active) return;
        var wasMoved = drag.moved;
        drag.active = false; drag.moved = false;
        c.classList.remove('is-dragging');
        if (drag.pointerId != null) { try { c.releasePointerCapture(drag.pointerId); } catch (e) {} drag.pointerId = null; }
        if (wasMoved) {
          drag.suppressUntil = Date.now() + 350;
          notifyChipLayout();
        }
      });
      c.addEventListener('pointerup', endDrag);
      c.addEventListener('pointercancel', endDrag);
      c.addEventListener('click', safe(function (ev) {
        if (Date.now() < drag.suppressUntil) { ev.preventDefault(); ev.stopPropagation(); return; }
        if (c.classList.contains('is-dock')) {
          var isTog = !!(ev.target && ev.target.closest && ev.target.closest('[data-dock-tog]'));
          if (isTog || c.classList.contains('is-collapsed')) {
            ev.preventDefault(); ev.stopPropagation();
            dockCollapsed = !dockCollapsed;
            ss('dq-dock-col', dockCollapsed ? '1' : '0');
            placeChip();
            notifyChipLayout();
            return;
          }
        }
        if (!D.registered) {
          fetch(API + '/register', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: '{}' })
            .then(function (r) { return r.json().catch(function () { return {}; }); })
            .then(function (j) { if (j && j.ok) { D.registered = true; if (D.st) D.st.registered = true; } })
            .catch(function () { });
          D.registered = true;
          if (D.st) D.st.registered = true;
        }
        D.minimized = false;
        openOverlay();
      }));
    }
    function setChip(shopTxt, dockTxt, isLive) {
      if (!el.chip) return;
      if (!shopTxt) {
        var wasOn = el.chip.classList.contains('on');
        D.chipOn = false; D.chipLive = false; D.chipShopTxt = ''; D.chipDockTxt = '';
        el.chip.classList.remove('on', 'is-dock', 'is-collapsed', 'is-live');
        if (wasOn) notifyChipLayout();
        return;
      }
      D.chipOn = true; D.chipLive = !!isLive; D.chipShopTxt = shopTxt; D.chipDockTxt = dockTxt || shopTxt;
      el.chip.classList.add('on');
      placeChip();
    }
    /* Quầy Tiệm chính: giữ nguyên vị trí mặt đường trên shop-bar. Khu vực khác (Chợ, Xưởng, Vựa, App Lẹ Lẹ, bảng chức năng): tự thu gọn thành nút mini bám mép kéo thả/thu gọn được. Đang làm đồ cho khách: ẩn nút + báo toast nhẹ khi LIVE. */
    function placeChip() {
      try {
        var c = el.chip; if (!c) return;
        var mode = getChipMode();
        if (el.remind) {
          var hideRem = mode !== 'shop';
          el.remind.style.visibility = hideRem ? 'hidden' : '';
          el.remind.style.pointerEvents = hideRem ? 'none' : '';
        }
        if (!c.classList.contains('on') || !D.chipOn) return;
        var prevTop = c.style.top, prevLeft = c.style.left, prevRight = c.style.right, prevVis = c.style.visibility;
        if (mode === 'serve') {
          c.style.visibility = 'hidden'; c.style.pointerEvents = 'none';
          if (prevVis !== 'hidden') notifyChipLayout();
          if (D.chipLive) showServeLiveToast();
          return;
        }
        if (mode === 'hidden') {
          c.style.visibility = 'hidden'; c.style.pointerEvents = 'none';
          if (prevVis !== 'hidden') notifyChipLayout();
          return;
        }
        c.style.visibility = ''; c.style.pointerEvents = '';
        var app = document.getElementById('app');
        var appR = (app && app.offsetWidth > 0) ? app.getBoundingClientRect() : { left: 0, right: window.innerWidth, top: 0, bottom: window.innerHeight };

        if (mode === 'dock') {
          if (D.chipLive && D.day && liveUncollapsedDay !== D.day) {
            liveUncollapsedDay = D.day;
            if (dockCollapsed) { dockCollapsed = false; ss('dq-dock-col', '0'); }
          }
          c.classList.add('is-dock');
          c.classList.toggle('is-live', !!D.chipLive);
          c.classList.toggle('is-collapsed', !!dockCollapsed);
          var html = dockCollapsed
            ? '<span class="dq-dock-tog" data-dock-tog="1" aria-hidden="true">‹</span><span class="dq-dock-lbl">🎨' + (D.chipLive ? '<span class="dq-dock-dot"></span>' : '') + '</span>'
            : '<span class="dq-dock-lbl">' + (D.chipLive ? '<span class="dq-dock-dot"></span>' : '') + D.chipDockTxt + '</span><span class="dq-dock-tog" data-dock-tog="1" title="Thu gọn" aria-hidden="true">›</span>';
          if (lastChipHtml !== html) { c.innerHTML = html; lastChipHtml = html; }
          if (drag.moved) return;
          var rightOffset = Math.max(0, Math.round(window.innerWidth - Math.min(window.innerWidth, appR.right)));
          var h = c.offsetHeight || 28, minT = 62, maxT = Math.max(minT, window.innerHeight - h - 84);
          var top = Math.round(minT + getDockYRatio() * Math.max(1, maxT - minT));
          c.style.top = top + 'px';
          c.style.left = 'auto';
          c.style.right = rightOffset + 'px';
          c.style.bottom = 'auto';
          if (c.style.top !== prevTop || c.style.right !== prevRight || prevVis === 'hidden') notifyChipLayout();
          return;
        }

        // mode === 'shop'
        c.classList.remove('is-dock', 'is-collapsed', 'is-live');
        if (lastChipHtml !== D.chipShopTxt) { c.textContent = D.chipShopTxt; lastChipHtml = D.chipShopTxt; }
        var hud = document.getElementById('hud');
        var hudR = hud ? hud.getBoundingClientRect() : { bottom: 52 };
        var bar = document.querySelector('.shop-bar');
        var anchorBottom = (bar && bar.offsetHeight > 0) ? bar.getBoundingClientRect().top : window.innerHeight;
        var dock = document.querySelector('.shop-overlay .arrange-dock');
        if (dock && dock.offsetHeight > 0) anchorBottom = Math.min(anchorBottom, dock.getBoundingClientRect().top);
        var warn = document.querySelector('.save-warn');
        if (warn && warn.offsetHeight > 0) anchorBottom = Math.min(anchorBottom, warn.getBoundingClientRect().top);
        var sh = c.offsetHeight || 28;
        var sTop = Math.max(Math.round(hudR.bottom + 6), Math.round(anchorBottom - sh - 8));
        var sLeft = Math.round(appR.left + 8);
        c.style.top = sTop + 'px';
        c.style.left = sLeft + 'px';
        c.style.bottom = 'auto';
        c.style.right = 'auto';
        if (c.style.top !== prevTop || c.style.left !== prevLeft || prevVis === 'hidden') notifyChipLayout();
      } catch (e) { }
    }
    function tick() {
      if (D.dead || !D.st) return;
      if (el.chip && el.chip.classList.contains('on')) {
        var isLive = !!(D.startAt && now() >= D.startAt);
        setChip(chipText(isLive), dockChipText(isLive), isLive);
      } else { placeChip(); }
      var tk = el.remind && el.remind.querySelector('#dq-rtick');
      if (tk && D.remindMode === 'reg') tk.textContent = mmss(D.startAt - now());
      /* Không đè popup Đố Vui (cùng góc dưới): đẩy popup này lên cao hơn khi popup Đố Vui đang hiện. */
      var q = document.getElementById('qz-remind');
      el.remind.classList.toggle('dq-above', !!(q && q.classList.contains('on')));
      /* Chống bị che: nếu phần tử trên cùng ở giữa màn hình KHÔNG thuộc lớp phủ thì nâng z-index lớp phủ lên rất cao (không dời DOM vì sẽ nạp lại iframe). */
      if (D.overlayOn) {
        try {
          var top = document.elementFromPoint(Math.round(window.innerWidth / 2), Math.round(window.innerHeight / 2));
          if (top && !el.ev.contains(top) && el.ev.style.zIndex !== '2147482000') { el.ev.style.zIndex = '2147482000'; try { console.warn('[draw] lớp phủ bị che bởi', top.tagName, top.className); } catch (e) { } }
        } catch (e) { }
      }
      refreshUI();
    }

    /* ---------- popup nhắc ---------- */
    function showRemind(mode) {
      if (D.remindMode !== mode) {
        D.remindMode = mode;
        var live = mode === 'live';
        el.remind.innerHTML =
          '<div class="dq-rh"><div class="dq-ic">🎨</div><div><div class="dq-nm">Đuổi Hình Bắt Chữ</div>' +
          '<div class="dq-sub">' + (live ? 'Buổi đang diễn ra' : esc(startSubLabel(D.startAt)) + ' · mọi cấp') + '</div></div>' +
          '<div class="dq-tick"><span id="dq-rtick">' + (live ? '🔴' : '--:--') + '</span><small>' + (live ? 'LIVE' : 'CÒN LẠI') + '</small></div></div>' +
          '<p>' + (live ? 'Vẫn kịp đăng ký, vào chơi ngay! Thưởng 🍓 Fruit.' : '20 hình vẽ dần, đoán càng sớm càng nhiều điểm · thưởng 🍓 Fruit · Top 10 có quà lớn 🏆') + '</p>' +
          '<div class="dq-err" id="dq-rerr" hidden></div>' +
          '<div class="dq-rb"><button type="button" class="dq-btn dq-gray" data-a="later">Để sau</button><button type="button" class="dq-btn dq-yellow" data-a="reg">' + (live ? 'Vào chơi' : 'Đăng ký') + '</button></div>';
      }
      el.remind.classList.add('on');
      placeChip();
    }
    function hideRemind() { if (el.remind) { el.remind.classList.remove('on'); D.remindMode = ''; } }
    function onRemindClick(e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'later') { ls(dismissKey(D.remindMode === 'live'), '1'); hideRemind(); return; }
      if (b.dataset.a === 'reg') register(b);
    }
    function register(btn) {
      if (D.remindBusy) return; D.remindBusy = true; btn.disabled = true;
      var err = el.remind.querySelector('#dq-rerr');
      function fail(msg) { D.remindBusy = false; btn.disabled = false; if (err) { err.hidden = false; err.textContent = msg; } }
      fetch(API + '/register', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: '{}' })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; }); })
        .then(safe(function (x) {
          if (x.r.ok && x.j && x.j.ok !== false && !x.j.error) { D.remindBusy = false; D.registered = true; if (D.st) D.st.registered = true; hideRemind(); refreshUI(); poll(); }
          else fail(x.j && x.j.error ? 'Chưa đăng ký được (' + x.j.error + '). Thử lại nhé.' : 'Chưa đăng ký được, thử lại nhé.');
        }))
        .catch(function () { fail('Mạng chập chờn, thử lại nhé.'); });
    }

    /* ---------- khung sự kiện ---------- */
    function ensureFrame() {
      if (D.frame) return D.frame;
      var f = document.createElement('iframe');
      f.className = 'dq-frame'; f.title = 'Đuổi Hình Bắt Chữ'; f.setAttribute('allow', 'autoplay');
      f.src = LIVE_URL + (LIVE_URL.indexOf('?') < 0 ? '?' : '&') + 'day=' + encodeURIComponent(D.day);
      el.ev.appendChild(f); D.frame = f; return f;
    }
    function openOverlay() {
      ensureFrame(); D.overlayOn = true; D.minimized = false;
      el.ev.classList.add('on'); document.documentElement.classList.add('dq-lock'); setChip(''); hideRemind();
      pauseGame(true);
      if (window.__TTC_DRAW_BRIDGE && typeof window.__TTC_DRAW_BRIDGE.setOverlayActive === 'function') window.__TTC_DRAW_BRIDGE.setOverlayActive(true);
      post({ drawCmd: 'wake' });
    }
    function minimizeOverlay() {
      D.overlayOn = false; D.minimized = true; el.ev.classList.remove('on'); document.documentElement.classList.remove('dq-lock'); pauseGame(false);
      if (window.__TTC_DRAW_BRIDGE && typeof window.__TTC_DRAW_BRIDGE.setOverlayActive === 'function') window.__TTC_DRAW_BRIDGE.setOverlayActive(false);
      refreshUI();
    }
    function closeOverlay(destroy) {
      D.overlayOn = false; if (el.ev) el.ev.classList.remove('on'); document.documentElement.classList.remove('dq-lock'); pauseGame(false);
      if (window.__TTC_DRAW_BRIDGE && typeof window.__TTC_DRAW_BRIDGE.setOverlayActive === 'function') window.__TTC_DRAW_BRIDGE.setOverlayActive(false);
      if (destroy && D.frame) { try { D.frame.remove(); } catch (e) { } D.frame = null; }
    }
    function onFrameMsg(ev) {
      if (ev.origin !== location.origin || !D.frame || ev.source !== D.frame.contentWindow) return;
      var m = ev.data; if (!m || typeof m !== 'object' || !m.drawEvent) return;
      if (m.drawEvent === 'minimize') minimizeOverlay();
      else if (m.drawEvent === 'close') { D.closed = true; ls('dq-done-' + D.day, '1'); closeOverlay(true); hideRemind(); setChip(''); try { window.dispatchEvent(new CustomEvent('netco:draw-claim-now')); } catch (e) {} }
      else if (m.drawEvent === 'state') D.view = String(m.view || '');
    }
    document.addEventListener('keydown', function (e) { if (D.overlayOn && e.key === 'Escape') { e.stopPropagation(); } }, true);

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', safe(function () { build(); poll(); }));
    else { build(); poll(); }
  } catch (e) { try { console.warn('[draw] init', e); } catch (_) { } }

  /* Nhận thưởng tiền game của Đuổi Hình Bắt Chữ (áp lười khi gọi claim). Sau 26 giây từ lúc tải trang rồi mỗi 10 phút. */
  try {
    var claimToast = function (text) {
      var d = document.createElement('div'); d.textContent = text; d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 112px);transform:translateX(-50%);z-index:9500;background:#fff8ea;color:#2a1c1c;border:2px solid #2a1c1c;border-radius:12px;box-shadow:0 3px 0 #2a1c1c;padding:8px 14px;font:700 13px system-ui,sans-serif;max-width:90vw;text-align:center';
      document.body.appendChild(d); setTimeout(function () { try { d.remove(); } catch (e) { } }, 7000);
    };
    var doClaim = function () {
      if (document.hidden) return;
      var fn = (window.__TTC_DRAW_BRIDGE && typeof window.__TTC_DRAW_BRIDGE.handleFetch === 'function')
        ? function (u, o) { return window.__TTC_DRAW_BRIDGE.handleFetch(u, o); }
        : window.fetch.bind(window);
      fn('/api/draw/claim', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: '{}' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (r) {
          if (!r || !r.applied) return;
          var amt = Number(r.fruit ?? r.coupon ?? r.money) || 0;
          if (amt > 0) {
            claimToast('🎁 Thưởng Đuổi Hình Bắt Chữ: +' + amt.toLocaleString('vi-VN') + ' Fruit 🍓');
            try { dispatchEvent(new CustomEvent('netco-wallet-refresh')); } catch (e) {}
          }
        }).catch(function () { });
    };
    setTimeout(doClaim, 26000); setInterval(doClaim, 600000);
    window.addEventListener('netco:draw-claim-now', function () { setTimeout(doClaim, 350); });
  } catch (e) { }
})();
