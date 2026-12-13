/* Đua Thú Vui Nhộn (sự kiện 20:00) — launcher độc lập: popup nhắc từ 19:50, chip đếm ngược/LIVE, mở khung trường đua (iframe /race/live.html), nhận thưởng tiền về két tiệm. */
(function () {
  'use strict';
  try {
    if (window.NetcoRace) return;
    var CFG = window.__RQ_CFG || {}, API = CFG.api || '/api/race', LIVE_URL = CFG.live || '/race/live.html';
    var D = { offset: 0, st: null, dead: false, day: '', startAt: 0, endAt: 0, lobbyFrom: 0, pollT: null, overlayOn: false, frame: null, remindMode: '', view: '', chipOn: false, chipLive: false, chipShopTxt: '', chipDockTxt: '' };
    var el = {};
    window.NetcoRace = D;
    function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
    var dockCollapsed = ss('rq-dock-col') === '1';
    var liveUncollapsedDay = '';
    var liveToastDay = '';
    var lastChipHtml = '';
    var drag = { active: false, moved: false, startY: 0, startTop: 0, pointerId: null, suppressUntil: 0 };
    var fetch = function (u, opts) {
      if (window.__TTC_RACE_BRIDGE && typeof window.__TTC_RACE_BRIDGE.handleFetch === 'function') {
        return window.__TTC_RACE_BRIDGE.handleFetch(String(u || ''), opts);
      }
      return window.fetch(u, opts);
    };

    function now() {
      try {
        if (window.__TTC_RACE_BRIDGE && typeof window.__TTC_RACE_BRIDGE.getServerNow === 'function') {
          var t = window.__TTC_RACE_BRIDGE.getServerNow();
          if (typeof t === 'number' && t > 1704067200000) return t;
        }
      } catch (e) {}
      return Date.now() + D.offset;
    }
    function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
    function getLang() {
      try {
        var dl = document.documentElement && document.documentElement.lang;
        var l = ls('tiemtraicay.lang') || dl || 'vi';
        return l === 'en' ? 'en' : (l === 'id' || l === 'fr') ? 'id' : 'vi';
      } catch (e) { return 'vi'; }
    }
    var curLang = getLang();
    var THEME_NAMES = {
      vit: { vi: 'Đua Vịt Sông Quê', en: 'Duck River Race', id: 'Balap Bebek Sungai' },
      cho: { vi: 'Đua Chó Ngõ Xóm', en: 'Alley Dog Dash', id: 'Balap Anjing Gang' },
      ngua: { vi: 'Đua Ngựa Vượt Rào', en: 'Steeplechase Horse', id: 'Balap Kuda Rintangan' },
      bo: { vi: 'Đua Bò Ruộng Lúa', en: 'Paddy Cow Sprint', id: 'Balap Sapi Sawah' },
      heo: { vi: 'Đua Heo Ụt Ịt', en: 'Oink Piggy Dash', id: 'Balap Babi Gemoy' },
      ga: { vi: 'Đua Gà Chạy Bộ', en: 'Barnyard Chicken Run', id: 'Balap Ayam Kampung' },
      rua: { vi: 'Đua Rùa Thần Tốc', en: 'Turbo Turtle Race', id: 'Balap Kura-Kura Turbo' },
      meo: { vi: 'Đua Mèo Mái Nhà', en: 'Rooftop Cat Dash', id: 'Balap Kucing Atap' },
      ech: { vi: 'Đua Ếch Lá Sen', en: 'Lotus Frog Hop', id: 'Balap Katak Teratai' },
      cua: { vi: 'Đua Cua Bò Ngang', en: 'Sideways Crab Dash', id: 'Balap Kepiting Pantai' }
    };
    var TR = {
      vi: {
        title: 'Đua Thú Vui Nhộn',
        tonight: 'Tối nay ',
        today: 'Hôm nay ',
        tomorrow: 'Ngày mai ',
        chipLive: '🏁 Đua thú · LIVE',
        chipWait: '🏁 Đua thú ',
        collapse: 'Thu gọn',
        serveToast: '🏁 Đua Thú Vui Nhộn đang LIVE! Làm xong đơn nhớ vào xem nhé',
        remindLive: 'Đang đua — vào ngay!',
        remindSubSuffix: ' · mọi cấp · vé miễn phí',
        left: 'CÒN',
        remindDesc: '3 đợt đua 10 con · chọn 3 con · thưởng tới top 5 · XIÊN 3 tới 12.000 Fruit',
        later: 'Để sau',
        watch: 'Vào xem',
        lobby: 'Vào sảnh'
      },
      en: {
        title: 'Fun Pet Race',
        tonight: 'Tonight ',
        today: 'Today ',
        tomorrow: 'Tomorrow ',
        chipLive: '🏁 Pet Race · LIVE',
        chipWait: '🏁 Pet Race ',
        collapse: 'Collapse',
        serveToast: '🏁 Pet Race is LIVE! Finish your order and come watch!',
        remindLive: 'Racing now — join in!',
        remindSubSuffix: ' · all levels · free tickets',
        left: 'LEFT',
        remindDesc: '3 rounds of 10 pets · pick 3 · top 5 win · TRIO JACKPOT up to 12,000 Fruit',
        later: 'Later',
        watch: 'Watch',
        lobby: 'Lobby'
      },
      id: {
        title: 'Balap Hewan Seru',
        tonight: 'Malam ini ',
        today: 'Hari ini ',
        tomorrow: 'Besok ',
        chipLive: '🏁 Balap Hewan · LIVE',
        chipWait: '🏁 Balap ',
        collapse: 'Ciutkan',
        serveToast: '🏁 Balap Hewan sedang LIVE! Selesaikan pesanan lalu tonton ya!',
        remindLive: 'Sedang balapan — ayo masuk!',
        remindSubSuffix: ' · semua level · tiket gratis',
        left: 'SISA',
        remindDesc: '3 ronde 10 hewan · pilih 3 · hadiah top 5 · JACKPOT TRIO s/d 12.000 Fruit',
        later: 'Nanti',
        watch: 'Tonton',
        lobby: 'Ke Lobi'
      }
    };
    function tr() { return TR[getLang()] || TR.vi; }
    function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
    function hhmm(ts) { var d = new Date(ts); return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); }
    function startSubLabel(ts) {
      var t = tr();
      var d = new Date(ts), cur = new Date(now()), dv = new Date(ts + 7 * 3600000);
      var loc = hhmm(ts);
      var vn = (dv.getUTCHours() < 10 ? '0' : '') + dv.getUTCHours() + ':' + (dv.getUTCMinutes() < 10 ? '0' : '') + dv.getUTCMinutes();
      var sameLocalDay = d.getFullYear() === cur.getFullYear() && d.getMonth() === cur.getMonth() && d.getDate() === cur.getDate();
      var dayPrefix = sameLocalDay ? (d.getHours() >= 18 ? t.tonight : t.today) : t.tomorrow;
      return dayPrefix + loc + (d.getTimezoneOffset() !== -420 ? ' (' + vn + ' GMT+7)' : '');
    }
    function safe(fn) { return function () { try { return fn.apply(this, arguments); } catch (e) { try { console.warn('[race]', e); } catch (_) { } } }; }

    function build() {
      var t = tr();
      var r = document.createElement('div'); r.className = 'rq-root'; r.id = 'rq-root';
      r.innerHTML = '<button type="button" class="rq-chip" id="rq-chip" aria-label="' + t.title + '"></button>' +
        '<div class="rq-remind" id="rq-remind" role="dialog" aria-label="' + t.title + '"></div>' +
        '<div class="rq-ev" id="rq-ev" role="dialog" aria-modal="true" aria-label="' + t.title + '"></div>';
      document.body.appendChild(r);
      /* game đặt inert lên mọi con của <body> khi mở hộp thoại → gỡ ngay để lớp phủ vẫn bấm được */
      try { var keep = function () { if (r.inert) r.inert = false; }; new MutationObserver(keep).observe(r, { attributes: true, attributeFilter: ['inert'] }); keep(); } catch (e) { }
      el.root = r; el.chip = r.querySelector('#rq-chip'); el.remind = r.querySelector('#rq-remind'); el.ev = r.querySelector('#rq-ev');
      bindChipEvents();
      el.remind.addEventListener('click', safe(function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'later') { ls((D.remindMode === 'live' ? 'rq-dismissL-' : 'rq-dismiss-') + D.day, '1'); hideRemind(); refresh(); } else openOverlay(); }));
      setInterval(safe(tick), 1000);
      window.addEventListener('message', safe(onFrameMsg));
      var wake = safe(function () {
        if (document.hidden) post({ raceCmd: 'pause' });
        else if (D.overlayOn) post({ raceCmd: 'wake' });
      });
      document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); window.addEventListener('online', wake);
      window.addEventListener('netco:race-override', safe(function () { D.dead = false; poll(); }));
      var rafId = 0;
      var syncPos = safe(function () {
        if (rafId) return;
        rafId = requestAnimationFrame(function () { rafId = 0; place(); });
      });
      window.addEventListener('resize', syncPos);
      window.addEventListener('orientationchange', syncPos);
      window.addEventListener('ttc:event-chip-layout', safe(place));
      try {
        if (typeof MutationObserver !== 'undefined') {
          var appRoot = document.getElementById('app');
          if (appRoot) new MutationObserver(syncPos).observe(appRoot, { childList: true, subtree: true });
          if (document.body) new MutationObserver(syncPos).observe(document.body, { childList: true });
          if (document.documentElement) {
            new MutationObserver(safe(function () {
              var nl = getLang();
              if (nl !== curLang) {
                curLang = nl;
                D.remindMode = '';
                lastChipHtml = '';
                refresh();
                post({ raceCmd: 'lang', lang: nl });
              }
            })).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
          }
        }
      } catch (e) { }
    }

    function pauseGame(on) {
      try {
        if (!on && window.NetcoDraw && window.NetcoDraw.overlayOn) return;
        window.dispatchEvent(new CustomEvent('netco:event-pause', { detail: { on: !!on } }));
      } catch (e) { }
    }
    function post(m) { try { if (D.frame && D.frame.contentWindow) D.frame.contentWindow.postMessage(m, location.origin); } catch (e) { } }
    function die() { D.dead = true; clearTimeout(D.pollT); hideRemind(); setChip(''); closeOverlay(true); }
    function nextDelay() { if (!D.startAt) return 300000; var t = now(); if (t >= D.lobbyFrom - 120000 && t <= D.endAt + 60000) return 30000; if (t < D.lobbyFrom) return Math.max(2000, Math.min(300000, D.lobbyFrom - 120000 - t)); return 300000; }
    function poll() {
      if (D.dead) return; var ok = false;
      fetch(API + '/state', { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } })
        .then(function (r) { if (r.status === 403 || r.status === 404) { die(); return null; } if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
        .then(function (j) { if (j === null) return; ok = true; apply(j); })
        .catch(function () { })
        .then(function () { if (!D.dead) { clearTimeout(D.pollT); D.pollT = setTimeout(poll, ok ? nextDelay() : 60000); } });
    }
    var apply = safe(function (st) {
      if (!st || st.enabled === false) { die(); return; }
      if (typeof st.serverNow === 'number') D.offset = st.serverNow - Date.now();
      if (D.day && st.day !== D.day) { closeOverlay(true); hideRemind(); }
      D.st = st; D.day = st.day; D.startAt = st.startAt; D.endAt = st.endAt; D.lobbyFrom = st.lobbyFrom;
      refresh();
    });
    function phase() { var t = now(); if (!D.startAt || t < D.lobbyFrom) return 'before'; if (t < D.startAt) return 'lobby'; if (t < D.endAt) return 'live'; return 'ended'; }
    var refresh = safe(function () {
      if (D.dead || !D.st) return; var ph = phase();
      var nl = getLang();
      if (nl !== curLang) {
        curLang = nl;
        D.remindMode = '';
        lastChipHtml = '';
        post({ raceCmd: 'lang', lang: nl });
      }
      /* khung đua đã thu nhỏ mà buổi đã xong (~endAt+15s) → chốt thưởng và gỡ hẳn iframe, không giữ nhạc hay tài nguyên nền */
      if (D.frame && !D.overlayOn && (ph === 'before' || (ph === 'ended' && now() > D.endAt + 15000))) {
        if (ph === 'ended') { try { window.dispatchEvent(new CustomEvent('netco:race-claim-now')); } catch (e) {} }
        closeOverlay(true);
      }
      if (ph === 'before' || ph === 'ended') { hideRemind(); if (!D.overlayOn) setChip('', '', false); return; }
      if (D.overlayOn) { setChip('', '', false); hideRemind(); return; }
      var isLive = ph === 'live';
      var remTxt = mmss(D.startAt - now());
      var t = tr();
      setChip(isLive ? t.chipLive : t.chipWait + remTxt, isLive ? '🏁 LIVE' : '🏁 ' + remTxt, isLive);
      /* chỉ nhắc khi đã vào tiệm (HUD hiện và không ở chế độ dock) — không đè màn đăng nhập/điều khoản/khu vực phụ */
      var mode = getChipMode();
      var dismissKey = (isLive ? 'rq-dismissL-' : 'rq-dismiss-') + D.day;
      if (mode === 'shop' && ls(dismissKey) !== '1') showRemind(ph); else hideRemind();
    });
    function hasVisibleEl(sel) {
      try {
        var els = document.querySelectorAll(sel);
        for (var i = 0; i < els.length; i++) { if (els[i].offsetHeight > 0) return true; }
      } catch (e) { }
      return false;
    }
    function getChipMode() {
      try {
        if (hasVisibleEl('.start-screen, .crash-wrap, .rotate-wrap, #dq-ev.on')) return 'hidden';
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
        d.className = 'rq-live-toast';
        d.setAttribute('role', 'status');
        d.textContent = tr().serveToast;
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
      var endDrag = safe(function (ev) {
        if (!drag.active) return;
        var wasMoved = drag.moved;
        drag.active = false; drag.moved = false;
        c.classList.remove('is-dragging');
        if (drag.pointerId != null) { try { c.releasePointerCapture(drag.pointerId); } catch (e) {} drag.pointerId = null; }
        if (wasMoved) {
          drag.suppressUntil = Date.now() + 350;
          try { window.dispatchEvent(new CustomEvent('ttc:event-chip-layout')); } catch (e) {}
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
            ss('rq-dock-col', dockCollapsed ? '1' : '0');
            place();
            return;
          }
        }
        openOverlay();
      }));
    }
    function setChip(shopTxt, dockTxt, isLive) {
      if (!el.chip) return;
      if (!shopTxt) {
        D.chipOn = false; D.chipLive = false; D.chipShopTxt = ''; D.chipDockTxt = '';
        el.chip.classList.remove('on', 'is-dock', 'is-collapsed', 'is-live');
        return;
      }
      D.chipOn = true; D.chipLive = !!isLive; D.chipShopTxt = shopTxt; D.chipDockTxt = dockTxt || shopTxt;
      el.chip.classList.add('on');
      place();
    }
    /* Quầy Tiệm chính: giữ nguyên vị trí mặt đường trên shop-bar. Khu vực khác (Chợ, Xưởng, Vựa, App Lẹ Lẹ, bảng chức năng): tự thu gọn thành nút mini bám mép kéo thả/thu gọn được. Đang làm đồ cho khách: ẩn nút + báo toast nhẹ khi LIVE. */
    function place() {
      try {
        var c = el.chip; if (!c) return;
        var mode = getChipMode();
        if (el.remind) {
          var hideRem = mode !== 'shop';
          el.remind.style.visibility = hideRem ? 'hidden' : '';
          el.remind.style.pointerEvents = hideRem ? 'none' : '';
        }
        if (!c.classList.contains('on') || !D.chipOn) return;
        if (mode === 'serve') {
          c.style.visibility = 'hidden'; c.style.pointerEvents = 'none';
          if (D.chipLive) showServeLiveToast();
          return;
        }
        if (mode === 'hidden') {
          c.style.visibility = 'hidden'; c.style.pointerEvents = 'none';
          return;
        }
        c.style.visibility = ''; c.style.pointerEvents = '';
        var app = document.getElementById('app');
        var appR = (app && app.offsetWidth > 0) ? app.getBoundingClientRect() : { left: 0, right: window.innerWidth, top: 0, bottom: window.innerHeight };

        if (mode === 'dock') {
          if (D.chipLive && D.day && liveUncollapsedDay !== D.day) {
            liveUncollapsedDay = D.day;
            if (dockCollapsed) { dockCollapsed = false; ss('rq-dock-col', '0'); }
          }
          c.classList.add('is-dock');
          c.classList.toggle('is-live', !!D.chipLive);
          c.classList.toggle('is-collapsed', !!dockCollapsed);
          var html = dockCollapsed
            ? '<span class="rq-dock-tog" data-dock-tog="1" aria-hidden="true">‹</span><span class="rq-dock-lbl">🏁' + (D.chipLive ? '<span class="rq-dock-dot"></span>' : '') + '</span>'
            : '<span class="rq-dock-lbl">' + (D.chipLive ? '<span class="rq-dock-dot"></span>' : '') + D.chipDockTxt + '</span><span class="rq-dock-tog" data-dock-tog="1" title="' + tr().collapse + '" aria-hidden="true">›</span>';
          if (lastChipHtml !== html) { c.innerHTML = html; lastChipHtml = html; }
          if (drag.moved) return;
          var rightOffset = Math.max(0, Math.round(window.innerWidth - Math.min(window.innerWidth, appR.right)));
          var h = c.offsetHeight || 28, minT = 62, maxT = Math.max(minT, window.innerHeight - h - 84);
          var top = Math.round(minT + getDockYRatio() * Math.max(1, maxT - minT));
          var dq = document.getElementById('dq-chip');
          if (dq && dq.classList.contains('on') && dq.classList.contains('is-dock') && dq.offsetHeight > 0 && dq.style.visibility !== 'hidden') {
            var dqR = dq.getBoundingClientRect();
            if (Math.abs(top - dqR.top) < h + 6) {
              top = dqR.bottom + 8 <= maxT ? Math.round(dqR.bottom + 8) : Math.max(minT, Math.round(dqR.top - h - 8));
            }
          }
          c.style.top = top + 'px';
          c.style.left = 'auto';
          c.style.right = rightOffset + 'px';
          c.style.bottom = 'auto';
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
        var sh = c.offsetHeight || 28, sw = c.offsetWidth || 126;
        var sTop = Math.max(Math.round(hudR.bottom + 6), Math.round(anchorBottom - sh - 8));
        var sLeft = Math.round(appR.left + 8);
        var dqShop = document.getElementById('dq-chip');
        if (dqShop && dqShop.classList.contains('on') && !dqShop.classList.contains('is-dock') && dqShop.offsetHeight > 0 && dqShop.style.visibility !== 'hidden') {
          var dqSR = dqShop.getBoundingClientRect();
          if (dqSR.right + 6 + sw <= appR.right - 8) {
            sLeft = Math.round(dqSR.right + 6);
            sTop = Math.round(dqSR.top);
          } else {
            sTop = Math.max(Math.round(hudR.bottom + 6), Math.round(dqSR.top - sh - 6));
          }
        }
        c.style.top = sTop + 'px';
        c.style.left = sLeft + 'px';
        c.style.bottom = 'auto';
        c.style.right = 'auto';
      } catch (e) { }
    }
    function showRemind(ph) {
      if (D.remindMode !== ph) {
        D.remindMode = ph;
        var t = tr(), lg = getLang();
        var live = ph === 'live';
        var th = (D.st.themes || []).map(function (x) {
          var id = x && x.id;
          if (id && THEME_NAMES[id] && THEME_NAMES[id][lg]) return THEME_NAMES[id][lg];
          return x.name;
        }).join(' · ');
        var subTxt = live ? t.remindLive : (startSubLabel(D.startAt) + t.remindSubSuffix);
        el.remind.innerHTML = '<div class="rq-rh"><div class="rq-ic">🏁</div><div><div class="rq-nm">' + t.title + '</div><div class="rq-sub">' + subTxt + '</div></div>' +
          '<div class="rq-tick"><span id="rq-tk">' + (live ? '🔴' : '--:--') + '</span><small>' + (live ? 'LIVE' : t.left) + '</small></div></div>' +
          '<p>' + t.remindDesc + (th ? '<br><small>' + th.replace(/[<>&]/g, '') + '</small>' : '') + '</p>' +
          '<div class="rq-rb"><button type="button" class="rq-btn rq-gray" data-a="later">' + t.later + '</button><button type="button" class="rq-btn rq-yellow" data-a="go">' + (live ? t.watch : t.lobby) + '</button></div>';
      }
      el.remind.classList.add('on');
      place();
    }
    function hideRemind() { if (el.remind) { el.remind.classList.remove('on'); D.remindMode = ''; } }
    function tick() {
      if (D.dead || !D.st) return;
      var tk = el.remind && el.remind.querySelector('#rq-tk');
      if (tk && D.remindMode === 'lobby') tk.textContent = mmss(D.startAt - now());
      if (el.remind) {
        var dqr = document.getElementById('dq-remind');
        el.remind.classList.toggle('rq-above', !!(dqr && dqr.classList.contains('on')));
      }
      if (D.overlayOn) {
        try {
          var top = document.elementFromPoint(Math.round(window.innerWidth / 2), Math.round(window.innerHeight / 2));
          if (top && !el.ev.contains(top) && el.ev.style.zIndex !== '2147482000') { el.ev.style.zIndex = '2147482000'; }
        } catch (e) { }
      }
      place();
      refresh();
    }
    function ensureFrame() { if (D.frame) return; var f = document.createElement('iframe'); f.className = 'rq-frame'; f.title = tr().title; f.setAttribute('allow', 'autoplay'); f.src = LIVE_URL + '?day=' + encodeURIComponent(D.day) + '&s=' + (D.startAt || 0) + '&e=' + (D.endAt || 0); el.ev.appendChild(f); D.frame = f; }
    function openOverlay() { ensureFrame(); D.overlayOn = true; el.ev.classList.add('on'); document.documentElement.classList.add('rq-lock'); hideRemind(); setChip('', '', false); pauseGame(true); if (window.__TTC_RACE_BRIDGE && typeof window.__TTC_RACE_BRIDGE.setOverlayActive === 'function') window.__TTC_RACE_BRIDGE.setOverlayActive(true); post({ raceCmd: 'wake' }); post({ raceCmd: 'lang', lang: getLang() }); }
    function closeOverlay(destroy) {
      post({ raceCmd: 'pause' });
      D.overlayOn = false; if (el.ev) el.ev.classList.remove('on'); document.documentElement.classList.remove('rq-lock'); pauseGame(false);
      if (window.__TTC_RACE_BRIDGE && typeof window.__TTC_RACE_BRIDGE.setOverlayActive === 'function') window.__TTC_RACE_BRIDGE.setOverlayActive(false);
      if (destroy && D.frame) { try { D.frame.remove(); } catch (e) { } D.frame = null; }
      refresh();
    }
    function onFrameMsg(ev) {
      if (ev.origin !== location.origin || !D.frame || ev.source !== D.frame.contentWindow) return;
      var m = ev.data; if (!m || typeof m !== 'object' || !m.raceEvent) return;
      if (m.raceEvent === 'minimize') {
        var finished = (D.view === 'final' || (D.endAt && now() >= D.endAt));
        closeOverlay(finished);
        if (finished) {
          try { window.dispatchEvent(new CustomEvent('netco:race-claim-now')); } catch (e) {}
        }
      }
      else if (m.raceEvent === 'state') {
        D.view = String(m.view || '');
        if (D.view === 'final' && !D.overlayOn) {
          try { window.dispatchEvent(new CustomEvent('netco:race-claim-now')); } catch (e) {}
        }
      }
    }
    document.addEventListener('keydown', function (e) { if (D.overlayOn && e.key === 'Escape') { e.stopPropagation(); } }, true);

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', safe(function () { build(); poll(); })); else { build(); poll(); }
  } catch (e) { try { console.warn('[race] init', e); } catch (_) { } }

  /* Nhận thưởng tiền game của Đua Thú Vui Nhộn về két tiệm. Sau 28 giây từ lúc tải trang rồi mỗi 10 phút, hoặc ngay khi đóng khung tổng kết. */
  try {
    var claimToast = function (text) {
      var d = document.createElement('div'); d.textContent = text; d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 112px);transform:translateX(-50%);z-index:9500;background:#fff8ea;color:#2a1c1c;border:2px solid #2a1c1c;border-radius:12px;box-shadow:0 3px 0 #2a1c1c;padding:8px 14px;font:700 13px system-ui,sans-serif;max-width:90vw;text-align:center';
      document.body.appendChild(d); setTimeout(function () { try { d.remove(); } catch (e) { } }, 7000);
    };
    var fmtRewardToast = function (fruit) {
      var n = Number(fruit) || 0;
      var lg = 'vi';
      try {
        var dl = document.documentElement && document.documentElement.lang;
        var l = localStorage.getItem('tiemtraicay.lang') || dl || 'vi';
        lg = l === 'en' ? 'en' : (l === 'id' || l === 'fr') ? 'id' : 'vi';
      } catch (e) {}
      if (lg === 'en') return '🎁 Pet Race Reward: +' + n.toLocaleString('en-US') + ' Fruit 🍓';
      if (lg === 'id') return '🎁 Hadiah Balap Hewan: +' + n.toLocaleString('id-ID') + ' Fruit 🍓';
      return '🎁 Thưởng Đua Thú Vui Nhộn: +' + n.toLocaleString('vi-VN') + ' Fruit 🍓';
    };
    var doClaim = function () {
      if (document.hidden) return;
      if (window.NetcoRace && window.NetcoRace.overlayOn) return;
      var fn = (window.__TTC_RACE_BRIDGE && typeof window.__TTC_RACE_BRIDGE.handleFetch === 'function')
        ? function (u, o) { return window.__TTC_RACE_BRIDGE.handleFetch(u, o); }
        : window.fetch.bind(window);
      fn('/api/race/claim', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: '{}' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (r) {
          if (!r || !r.applied) return;
          var amt = Number(r.fruit ?? r.coupon ?? r.money) || 0;
          if (amt > 0) {
            claimToast(fmtRewardToast(amt));
            try { dispatchEvent(new CustomEvent('netco-wallet-refresh')); } catch (e) {}
          }
        }).catch(function () { });
    };
    setTimeout(doClaim, 28000); setInterval(doClaim, 600000);
    window.addEventListener('netco:race-claim-now', function () { setTimeout(doClaim, 350); });
  } catch (e) { }
})();
