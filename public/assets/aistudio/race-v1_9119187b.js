/* Đua Thú Vui Nhộn (sự kiện 20:00) — launcher độc lập: popup nhắc từ 19:50, chip đếm ngược/LIVE, mở khung trường đua (iframe /race/live.html).
   Không cần đăng ký: vào xem là đặt vé được. Coupon thưởng về Hộp quà sau buổi (máy chủ phát), launcher không ghi save.
   Chèn: <link rel="stylesheet" href="race.css"> + <script defer src="race.js"></script>. */
(function () {
  'use strict';
  try {
    if (window.NetcoRace) return;
    var CFG = window.__RQ_CFG || {}, API = CFG.api || '/api/race', LIVE_URL = CFG.live || '/race/live.html';
    var D = { offset: 0, st: null, dead: false, day: '', startAt: 0, endAt: 0, lobbyFrom: 0, pollT: null, overlayOn: false, frame: null, remindMode: '', view: '' };
    var el = {};
    window.NetcoRace = D;
    function now() { return Date.now() + D.offset; }
    function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
    function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
    function safe(fn) { return function () { try { return fn.apply(this, arguments); } catch (e) { try { console.warn('[race]', e); } catch (_) { } } }; }
    function build() {
      var r = document.createElement('div'); r.className = 'rq-root'; r.id = 'rq-root';
      r.innerHTML = '<button type="button" class="rq-chip" id="rq-chip" aria-label="Đua Thú Vui Nhộn"></button>' +
        '<div class="rq-remind" id="rq-remind" role="dialog" aria-label="Đua Thú Vui Nhộn"></div>' +
        '<div class="rq-ev" id="rq-ev" role="dialog" aria-modal="true" aria-label="Đua Thú Vui Nhộn"></div>';
      document.body.appendChild(r);
      /* game đặt inert lên mọi con của <body> khi mở hộp thoại → gỡ ngay để lớp phủ vẫn bấm được (bài học Đố Vui 22/10) */
      try { var keep = function () { if (r.inert) r.inert = false; }; new MutationObserver(keep).observe(r, { attributes: true, attributeFilter: ['inert'] }); keep(); } catch (e) { }
      el.root = r; el.chip = r.querySelector('#rq-chip'); el.remind = r.querySelector('#rq-remind'); el.ev = r.querySelector('#rq-ev');
      el.chip.addEventListener('click', safe(openOverlay));
      el.remind.addEventListener('click', safe(function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'later') { ls('rq-dismiss-' + D.day, '1'); hideRemind(); refresh(); } else openOverlay(); }));
      setInterval(safe(tick), 1000);
      window.addEventListener('message', safe(onFrameMsg));
      var wake = safe(function () { if (!document.hidden) post({ raceCmd: 'wake' }); });
      document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); window.addEventListener('online', wake);
    }
    function pauseGame(on) { try { window.dispatchEvent(new CustomEvent('netco:event-pause', { detail: { on: !!on } })); } catch (e) { } }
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
      /* 10/11 racefix: khung đua đã thu nhỏ mà buổi đã xong (máy chủ đóng cửa sổ ~endAt+7') → gỡ hẳn, khỏi giữ kết nối nền */
      if (D.frame && !D.overlayOn && (ph === 'before' || (ph === 'ended' && now() > D.endAt + 8 * 60000))) closeOverlay(true);
      if (ph === 'before' || ph === 'ended') { hideRemind(); if (!D.overlayOn) setChip(''); return; }
      if (D.overlayOn) { setChip(''); hideRemind(); return; }
      setChip(ph === 'live' ? '🏁 Đua thú · LIVE' : '🏁 Đua thú ' + mmss(D.startAt - now()));
      /* chỉ nhắc khi đã vào quán (HUD hiện) — không đè màn đăng nhập/điều khoản */
      var hud = document.getElementById('hud'), inGame = !!(hud && !hud.hidden && hud.offsetHeight);
      if (inGame && ls('rq-dismiss-' + D.day) !== '1') showRemind(ph); else hideRemind();
    });
    function setChip(txt) { if (!el.chip) return; if (!txt) { el.chip.classList.remove('on'); return; } if (el.chip.textContent !== txt) el.chip.textContent = txt; el.chip.classList.add('on'); place(); }
    /* chip bên TRÁI dưới HUD (cùng chỗ chip Đuổi Hình — hai sự kiện không trùng giờ) */
    function place() { try { var c = el.chip, hud = document.getElementById('hud'); if (!hud || hud.hidden || !hud.offsetHeight) { c.style.visibility = 'hidden'; return; } c.style.visibility = ''; c.style.top = Math.round(hud.getBoundingClientRect().bottom + 7) + 'px'; c.style.left = (document.body.classList.contains('portrait') ? 8 : 10) + 'px'; } catch (e) { } }
    function showRemind(ph) {
      if (D.remindMode !== ph) {
        D.remindMode = ph; var live = ph === 'live', th = (D.st.themes || []).map(function (x) { return x.name; }).join(' · ');
        el.remind.innerHTML = '<div class="rq-rh"><div class="rq-ic">🏁</div><div><div class="rq-nm">Đua Thú Vui Nhộn</div><div class="rq-sub">' + (live ? 'Đang đua — vào ngay!' : '20:00 tối nay · mọi cấp · vé miễn phí') + '</div></div>' +
          '<div class="rq-tick"><span id="rq-tk">' + (live ? '🔴' : '--:--') + '</span><small>' + (live ? 'LIVE' : 'CÒN') + '</small></div></div>' +
          '<p>3 đợt đua 10 con · chọn 3 con · thưởng tới top 5 · XIÊN 3 tới 12.000 Coupon' + (th ? '<br><small>' + th.replace(/[<>&]/g, '') + '</small>' : '') + '</p>' +
          '<div class="rq-rb"><button type="button" class="rq-btn rq-gray" data-a="later">Để sau</button><button type="button" class="rq-btn rq-yellow" data-a="go">' + (live ? 'Vào xem' : 'Vào sảnh') + '</button></div>';
      }
      el.remind.classList.add('on');
    }
    function hideRemind() { if (el.remind) { el.remind.classList.remove('on'); D.remindMode = ''; } }
    function tick() { if (D.dead || !D.st) return; var tk = el.remind && el.remind.querySelector('#rq-tk'); if (tk && D.remindMode === 'lobby') tk.textContent = mmss(D.startAt - now()); refresh(); }
    function ensureFrame() { if (D.frame) return; var f = document.createElement('iframe'); f.className = 'rq-frame'; f.title = 'Đua Thú Vui Nhộn'; f.setAttribute('allow', 'autoplay'); f.src = LIVE_URL + '?day=' + encodeURIComponent(D.day) + '&s=' + (D.startAt || 0) + '&e=' + (D.endAt || 0); el.ev.appendChild(f); D.frame = f; }
    function openOverlay() { ensureFrame(); D.overlayOn = true; el.ev.classList.add('on'); document.documentElement.classList.add('rq-lock'); hideRemind(); setChip(''); pauseGame(true); post({ raceCmd: 'wake' }); }
    function closeOverlay(destroy) { D.overlayOn = false; if (el.ev) el.ev.classList.remove('on'); document.documentElement.classList.remove('rq-lock'); pauseGame(false); if (destroy && D.frame) { try { D.frame.remove(); } catch (e) { } D.frame = null; } refresh(); }
    function onFrameMsg(ev) {
      if (ev.origin !== location.origin || !D.frame || ev.source !== D.frame.contentWindow) return;
      var m = ev.data; if (!m || typeof m !== 'object' || !m.raceEvent) return;
      if (m.raceEvent === 'minimize') closeOverlay(false);
      else if (m.raceEvent === 'state') D.view = String(m.view || '');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', safe(function () { build(); poll(); })); else { build(); poll(); }
  } catch (e) { try { console.warn('[race] init', e); } catch (_) { } }
})();
