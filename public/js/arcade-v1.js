/* Phố Trò Chơi (Góc Giải Trí / Arcade) — tích hợp nguyên bản 100% giao diện & logic minigame (Cờ Caro, Ma Sói, ...)
   kèm cầu nối NetcoArcadeHost và đồng bộ phòng đấu thời gian thực qua Firebase RTDB của Tiệm Bán Trái Cây Sài Gòn. */
(function () {
  'use strict';
  try {
    if (window.NetcoArcade) return;

    var ARCADE_URL = '/arcade/index.html';
    var buttonEnabled = true;
    var host = null;
    var btn = null;
    var isMin = false;
    var rafId = 0;

    function safe(fn) {
      return function () {
        try {
          return fn.apply(this, arguments);
        } catch (e) {
          try { console.warn('[arcade]', e); } catch (_) {}
        }
      };
    }

    function getIdentity() {
      try {
        if (window.__TTC_ARCADE_BRIDGE && typeof window.__TTC_ARCADE_BRIDGE.getIdentity === 'function') {
          return window.__TTC_ARCADE_BRIDGE.getIdentity();
        }
      } catch (e) {}
      return { name: 'Chủ tiệm', av: null };
    }

    function injectStyles() {
      if (document.getElementById('ttc-arcade-css')) return;
      var st = document.createElement('style');
      st.id = 'ttc-arcade-css';
      st.textContent =
        '#hl-arcade{' +
          'position:fixed;left:8px;top:68px;z-index:2600;' +
          'display:inline-flex;align-items:center;gap:5px;' +
          'padding:3px 9px 3px 6px;border-radius:9px;' +
          'border:2px solid #231130;' +
          'background:linear-gradient(180deg,#6b3699 0%,#3e1b5c 100%);' +
          'color:#fff7e6;font-family:"Baloo 2","Be Vietnam Pro",system-ui,-apple-system,sans-serif;' +
          'font-size:12.5px;font-weight:800;line-height:1.4;white-space:nowrap;' +
          'box-shadow:0 2px 0 #1b0c26,0 4px 10px rgba(17,7,28,.3);' +
          'cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none;' +
          'transition:transform .12s ease,opacity .15s ease,box-shadow .12s ease;' +
        '}' +
        '#hl-arcade:hover{filter:brightness(1.06)}' +
        '#hl-arcade:active{transform:translateY(1px);box-shadow:0 1px 0 #1b0c26}' +
        '#hl-arcade.is-dragging{cursor:grabbing;transform:scale(1.05);opacity:.94;transition:none;box-shadow:0 6px 16px rgba(17,7,28,.45)}' +
        '#hl-arcade[hidden]{display:none!important}' +
        '#hl-arcade .hla-ic{width:17px;height:17px;flex:none;display:grid;place-items:center}' +
        '#hl-arcade .hla-ic svg{width:17px;height:17px;display:block;image-rendering:pixelated}' +
        '#hl-arcade .hla-lbl{display:inline-flex;align-items:center;gap:4px;color:#ffe680;text-shadow:0 1px 0 #1a0926}' +
        '#hl-arcade .hla-dot{display:none;width:6px;height:6px;border-radius:50%;background:#4ade80;box-shadow:0 0 0 2px rgba(255,255,255,.85);flex:none}' +
        '#hl-arcade.min{' +
          'background:linear-gradient(180deg,#16a34a 0%,#14532d 100%);' +
          'border-color:#052e16;' +
          'animation:hlaPulse 1.6s ease-in-out infinite;' +
        '}' +
        '#hl-arcade.min .hla-dot{display:inline-block}' +
        '#hl-arcade.min .hla-lbl{color:#fff}' +
        '@keyframes hlaPulse{0%,100%{box-shadow:0 2px 0 #052e16,0 0 0 0 rgba(74,222,128,.45)}50%{box-shadow:0 2px 0 #052e16,0 0 0 5px rgba(74,222,128,0)}}' +
        '@media (max-width:420px){' +
          '#hl-arcade{padding:2px 8px 2px 5px;gap:4px;font-size:12px}' +
          '#hl-arcade .hla-ic,#hl-arcade .hla-ic svg{width:16px;height:16px}' +
        '}';
      document.head.appendChild(st);
    }

    function ensureHost() {
      if (host) return host;
      if (typeof window.NetcoArcadeHost !== 'function') return null;
      host = window.NetcoArcadeHost({
        identity: getIdentity,
        onMinimize: function (min) {
          isMin = !!min;
          if (btn) {
            btn.classList.toggle('min', isMin);
            var lbl = btn.querySelector('.hla-lbl');
            if (lbl) lbl.textContent = isMin ? 'Đang chơi' : 'Phố game';
          }
          schedulePlace();
        },
        onClose: function () {
          isMin = false;
          if (btn) {
            btn.classList.remove('min');
            var lbl = btn.querySelector('.hla-lbl');
            if (lbl) lbl.textContent = 'Phố game';
          }
          try {
            if (window.__TTC_ARCADE_BRIDGE && typeof window.__TTC_ARCADE_BRIDGE.disconnectAllChannels === 'function') {
              window.__TTC_ARCADE_BRIDGE.disconnectAllChannels();
            }
          } catch (e) {}
          schedulePlace();
        }
      });
      return host;
    }

    function fixOverlayBarCopy() {
      try {
        var span = document.querySelector('.netco-arcade-ov .nao-bar span');
        if (span && span.textContent === 'Quán vẫn đang chạy') {
          span.textContent = 'Tiệm vẫn đang chạy · khách vẫn mua hàng';
        }
      } catch (e) {}
    }

    function openArcade(customUrl) {
      var h = ensureHost();
      if (!h) return;
      if (typeof customUrl === 'string' && customUrl) {
        h.go(customUrl);
      } else {
        h.open(ARCADE_URL);
      }
      fixOverlayBarCopy();
      try { h.identityChanged(); } catch (e) {}
      schedulePlace();
    }

    function hasVisibleEl(sel) {
      try {
        var els = document.querySelectorAll(sel);
        for (var i = 0; i < els.length; i++) {
          if (els[i].offsetHeight > 0) return true;
        }
      } catch (e) {}
      return false;
    }

    function canAccessArcade() {
      try {
        var b = window.__TTC_ARCADE_BRIDGE;
        if (!b || typeof b.canAccessArcade !== 'function') return false;
        return !!b.canAccessArcade();
      } catch (e) {
        return false;
      }
    }

    function getDisplayMode() {
      try {
        if (!canAccessArcade()) return 'hidden';
        if (!buttonEnabled && !isMin) return 'hidden';
        if (host && host.open_) return 'hidden';
        if (hasVisibleEl('.start-screen, .crash-wrap, .rotate-wrap, #dq-ev.on, #rq-ev.on, #temple-root:not([hidden])')) return 'hidden';
        if (hasVisibleEl('.serve-sheet, .serve-block, .pg-mg-modal')) return 'hidden';
        if (hasVisibleEl('.sheet, .app-tablet, .sheet-backdrop, .ec-game-sheet, .xg-screen, .xg-game-sheet, .bk-screen, .vua-game-sheet, .modal-wrap, .ev-wrap, .wn-backdrop, .wn-modal, .kp-backdrop, .kp-modal, .xg-backdrop, .xg-modal, .cp-modal-backdrop, .cp-overlay, .ttc-lixi-backdrop, .lb-fixed-overlay, .modal-backdrop, .dp-modal, .sc-modal, .swap-modal, .meal-modal, .rp-celebrate-modal, .save-stale-wrap, [role="dialog"]:not(#dq-ev):not(#rq-ev):not(#dq-remind):not(#rq-remind):not(#temple-root), [aria-modal="true"]:not(#dq-ev):not(#rq-ev):not(#temple-root)')) {
          return isMin ? 'shop' : 'hidden';
        }
        var hud = document.getElementById('hud') || document.querySelector('header.shop-hud');
        if (hud && !hud.hidden && hud.offsetHeight > 0) return 'shop';
      } catch (e) {}
      return 'hidden';
    }

    function isChipVisible(el) {
      if (!el) return false;
      if (!el.classList.contains('on') || el.classList.contains('is-dock')) return false;
      if (el.style.visibility === 'hidden' || el.style.display === 'none') return false;
      return el.offsetHeight > 0;
    }

    var POS_KEY = 'ttc_arcade_chip_pos';
    var drag = { active: false, moved: false, startX: 0, startY: 0, startLeft: 0, startTop: 0, pointerId: null, suppressUntil: 0 };

    function getSavedPos() {
      try {
        var raw = localStorage.getItem(POS_KEY);
        if (!raw) return null;
        var p = JSON.parse(raw);
        if (p && typeof p.x === 'number' && typeof p.y === 'number' && isFinite(p.x) && isFinite(p.y)) {
          return { x: Math.max(0, Math.min(1, p.x)), y: Math.max(0, Math.min(1, p.y)) };
        }
      } catch (e) {}
      return null;
    }

    function savePos(rx, ry) {
      try {
        localStorage.setItem(POS_KEY, JSON.stringify({
          x: Math.round(Math.max(0, Math.min(1, rx)) * 1000) / 1000,
          y: Math.round(Math.max(0, Math.min(1, ry)) * 1000) / 1000
        }));
      } catch (e) {}
    }

    function getBounds() {
      var app = document.getElementById('app');
      var appR = (app && app.offsetWidth > 0)
        ? app.getBoundingClientRect()
        : { left: 0, right: window.innerWidth, top: 0, bottom: window.innerHeight, width: window.innerWidth };
      var hud = document.getElementById('hud') || document.querySelector('header.shop-hud');
      var hudR = (hud && hud.offsetHeight > 0) ? hud.getBoundingClientRect() : { bottom: 52 };
      var stage = document.querySelector('.shop-stage');
      var stageTop = (stage && stage.offsetHeight > 0) ? stage.getBoundingClientRect().top : hudR.bottom;
      var bar = document.querySelector('.shop-bar');
      var anchorBottom = (bar && bar.offsetHeight > 0) ? bar.getBoundingClientRect().top : window.innerHeight - 64;
      var bw = (btn && btn.offsetWidth) || 96;
      var bh = (btn && btn.offsetHeight) || 28;
      var minLeft = Math.round(appR.left + 6);
      var maxLeft = Math.max(minLeft, Math.round(appR.right - bw - 6));
      var minTop = Math.round(Math.max(hudR.bottom, stageTop) + 6);
      var maxTop = Math.max(minTop, Math.round(anchorBottom - bh - 6));
      return {
        appR: appR,
        bw: bw,
        bh: bh,
        minLeft: minLeft,
        maxLeft: maxLeft,
        minTop: minTop,
        maxTop: maxTop
      };
    }

    function place() {
      try {
        if (!btn) return;
        var mode = getDisplayMode();
        if (mode === 'hidden') {
          btn.hidden = true;
          return;
        }
        btn.hidden = false;
        if (drag.moved) return;

        var b = getBounds();
        var saved = getSavedPos();
        var baseLeft, baseTop;

        if (saved) {
          baseLeft = Math.round(b.minLeft + saved.x * Math.max(0, b.maxLeft - b.minLeft));
          baseTop = Math.round(b.minTop + saved.y * Math.max(0, b.maxTop - b.minTop));
        } else {
          baseTop = b.minTop + 2;
          baseLeft = Math.round(b.appR.left + 8);
          var rightLimit = Math.round(b.appR.right - 8);

          // Mặc định căn ngang với nút App LẹLẹ (.app-btn) ở phía trên bên phải
          var appBtn = document.querySelector('.app-btn');
          if (appBtn && appBtn.offsetHeight > 0) {
            var abR = appBtn.getBoundingClientRect();
            baseTop = Math.max(b.minTop, Math.round(abR.top + Math.max(0, (abR.height - b.bh) / 2)));
            rightLimit = Math.min(rightLimit, Math.round(abR.left - 8));
          }

          // Né nút Chùa Tâm An (#temple-hub) & các chip sự kiện (#dq-chip, #rq-chip) nếu có giao nhau ở góc trên
          var th = document.getElementById('temple-hub');
          var dq = document.getElementById('dq-chip');
          var rq = document.getElementById('rq-chip');
          var activeRects = [];
          if (th && !th.hidden && th.offsetHeight > 0) activeRects.push(th.getBoundingClientRect());
          if (isChipVisible(dq)) activeRects.push(dq.getBoundingClientRect());
          if (isChipVisible(rq)) activeRects.push(rq.getBoundingClientRect());

          for (var i = 0; i < activeRects.length; i++) {
            var r = activeRects[i];
            var overlapY = !(r.bottom <= baseTop - 4 || r.top >= baseTop + b.bh + 4);
            var overlapX = !(r.right <= baseLeft - 4 || r.left >= baseLeft + b.bw + 4);
            if (overlapY && overlapX) {
              if (Math.round(r.right + 8 + b.bw) <= rightLimit) {
                baseLeft = Math.round(r.right + 8);
              } else {
                baseTop = Math.max(baseTop, Math.round(r.bottom + 8));
              }
            }
          }
          baseLeft = Math.max(b.minLeft, Math.min(b.maxLeft, baseLeft));
          baseTop = Math.max(b.minTop, Math.min(b.maxTop, baseTop));
        }

        btn.style.left = baseLeft + 'px';
        btn.style.top = baseTop + 'px';
        btn.style.bottom = 'auto';
        btn.style.right = 'auto';
      } catch (e) {}
    }

    function schedulePlace() {
      if (rafId) return;
      rafId = requestAnimationFrame(function () {
        rafId = 0;
        place();
      });
    }

    function build() {
      injectStyles();
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'hl-arcade';
      btn.className = 'hud-launch hl-arcade';
      btn.hidden = true;
      btn.title = 'Phố mini game (kéo để di chuyển)';
      btn.innerHTML =
        '<span class="hla-ic" aria-hidden="true">' +
          '<svg viewBox="0 0 18 18" shape-rendering="crispEdges">' +
            '<rect x="2" y="9" width="14" height="6" fill="#2a1f3d"/>' +
            '<rect x="3" y="8" width="12" height="6" fill="#463366"/>' +
            '<rect x="3" y="8" width="12" height="1" fill="#6b5094"/>' +
            '<rect x="5" y="10" width="2" height="1" fill="#140e1f"/>' +
            '<rect x="8" y="3" width="2" height="6" fill="#b9c2d6"/>' +
            '<rect x="8" y="3" width="1" height="6" fill="#e6ecf7"/>' +
            '<rect x="6" y="1" width="6" height="4" fill="#ff3b5c"/>' +
            '<rect x="7" y="0" width="4" height="6" fill="#ff3b5c"/>' +
            '<rect x="7" y="1" width="2" height="2" fill="#ff9fb0"/>' +
            '<rect x="12" y="10" width="2" height="2" fill="#ffd866"/>' +
            '<rect x="4" y="11" width="2" height="2" fill="#48e5c2"/>' +
          '</svg>' +
        '</span>' +
        '<span class="hla-dot" aria-hidden="true"></span>' +
        '<span class="hla-lbl">Phố game</span>';

      document.body.appendChild(btn);

      /* Gỡ inert nếu hộp thoại khác trong game đặt inert lên con của body */
      try {
        var keep = function () { if (btn.inert) btn.inert = false; };
        new MutationObserver(keep).observe(btn, { attributes: true, attributeFilter: ['inert'] });
        keep();
      } catch (e) {}

      btn.addEventListener('pointerdown', safe(function (ev) {
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        var rect = btn.getBoundingClientRect();
        drag.active = true;
        drag.moved = false;
        drag.startX = ev.clientX;
        drag.startY = ev.clientY;
        drag.startLeft = rect.left;
        drag.startTop = rect.top;
        drag.pointerId = ev.pointerId;
        try { btn.setPointerCapture(ev.pointerId); } catch (e) {}
      }));

      btn.addEventListener('pointermove', safe(function (ev) {
        if (!drag.active || (drag.pointerId != null && ev.pointerId !== drag.pointerId)) return;
        var dx = ev.clientX - drag.startX;
        var dy = ev.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) >= 6) {
          drag.moved = true;
          btn.classList.add('is-dragging');
        }
        if (!drag.moved) return;
        var b = getBounds();
        var left = Math.max(b.minLeft, Math.min(b.maxLeft, Math.round(drag.startLeft + dx)));
        var top = Math.max(b.minTop, Math.min(b.maxTop, Math.round(drag.startTop + dy)));
        btn.style.left = left + 'px';
        btn.style.top = top + 'px';
        btn.style.bottom = 'auto';
        btn.style.right = 'auto';
        savePos(
          (left - b.minLeft) / Math.max(1, b.maxLeft - b.minLeft),
          (top - b.minTop) / Math.max(1, b.maxTop - b.minTop)
        );
      }));

      var endDrag = safe(function () {
        if (!drag.active) return;
        var wasMoved = drag.moved;
        drag.active = false;
        drag.moved = false;
        btn.classList.remove('is-dragging');
        if (drag.pointerId != null) {
          try { btn.releasePointerCapture(drag.pointerId); } catch (e) {}
          drag.pointerId = null;
        }
        if (wasMoved) {
          drag.suppressUntil = Date.now() + 350;
        }
      });
      btn.addEventListener('pointerup', endDrag);
      btn.addEventListener('pointercancel', endDrag);

      btn.addEventListener('click', safe(function (ev) {
        if (Date.now() < drag.suppressUntil) {
          ev.preventDefault();
          ev.stopPropagation();
          return;
        }
        openArcade();
      }));

      window.addEventListener('resize', schedulePlace);
      window.addEventListener('orientationchange', schedulePlace);
      window.addEventListener('ttc:event-chip-layout', schedulePlace);
      setInterval(safe(place), 1000);

      try {
        if (typeof MutationObserver !== 'undefined') {
          var appRoot = document.getElementById('app');
          if (appRoot) new MutationObserver(schedulePlace).observe(appRoot, { childList: true, subtree: true });
          if (document.body) new MutationObserver(schedulePlace).observe(document.body, { childList: true });
        }
      } catch (e) {}

      schedulePlace();
    }

    window.NetcoArcade = {
      open: openArcade,
      close: function () { if (host) host.close(); },
      minimize: function (on) { if (host) host.minimize(on); },
      setButtonEnabled: function (on) { buttonEnabled = !!on; schedulePlace(); },
      refreshPosition: function () {
        schedulePlace();
        try { if (host && host.open_) host.identityChanged(); } catch (e) {}
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', safe(build));
    } else {
      build();
    }
  } catch (e) {
    try { console.warn('[arcade] init', e); } catch (_) {}
  }
})();
