/* Cầu nối game chủ (Tiệm Nét Cỏ) ↔ mini game trong khung nổi (iframe).
   Game quán net KHÔNG tạm dừng: khách vẫn vào, máy vẫn chạy, tiền vẫn tính. Chỉ âm thanh được nhường:
   - Mini game mở & đang hiện: nhạc nền quán hạ còn 15 %, tiếng nền (gõ phím, quạt) 10 %, hiệu ứng quán 30 %
     → vẫn nghe "quán đang sống" nhưng không đè nhạc/hiệu ứng mini game.
   - Mini game thu nhỏ / đóng / tab ẩn: trả nguyên âm lượng cũ (không ghi đè cài đặt người chơi).
   - Game chủ gửi xuống cài đặt Bật/Tắt tiếng + âm lượng tổng → mini game làm theo, không cần chỉnh 2 nơi.

   Dùng:  const h = NetcoArcadeHost({ audio: Sfx });            // Sfx của game: settings(), setVolume(key, v)
          h.open('arcade/caro/index.html');                      // mở khung
          h.close();  h.minimize(true|false);
   Giao thức postMessage:
     con → chủ  { src:'netco-arcade', type:'hello'|'who'|'bg'|'fg'|'bye' }
                { src:'netco-arcade', type:'busy', on, text }   // 15/11: đang trong ván → bấm ✕ hỏi lại (đóng = rời bàn, bị xử thua)
     chủ → con  { src:'netco-host', type:'audio', sound, music, master }
                { src:'netco-host', type:'identity', name, av }   // tên + nhân vật HD chủ quán (G.playerName, G.bag.outfit.av)
   Danh tính: NetcoArcadeHost({ identity: () => ({ name: G.playerName, av: G.bag.outfit.av }) }) — mini game không cho chọn lại. */
(function (root) {
  'use strict';
  const DUCK = { bgm: 0.15, ambience: 0.1, sfx: 0.3 };
  function NetcoArcadeHost(opts) {
    const o = opts || {}, A = o.audio || null;
    let ov = null, frame = null, saved = null, child = 'none', busy = false, busyText = '';   // child: none | fg | bg
    function duck(on) {
      if (!A || !A.setVolume || !A.settings) return;
      if (on && !saved) { saved = A.settings(); Object.keys(DUCK).forEach((k) => { if (saved[k] != null) A.setVolume(k, saved[k] * DUCK[k]); }); }
      else if (!on && saved) { const s = saved; saved = null; Object.keys(DUCK).forEach((k) => { if (s[k] != null) A.setVolume(k, s[k]); }); }
      if (o.onDuck) o.onDuck(on);
    }
    /* cài đặt hiện hành của người chơi (bản chưa hạ) */
    const prefs = () => { const s = saved || (A && A.settings ? A.settings() : {}); return { sound: s.sound !== false, music: s.music !== false, master: s.master == null ? 1 : s.master }; };
    function push() { if (frame && frame.contentWindow) frame.contentWindow.postMessage(Object.assign({ src: 'netco-host', type: 'audio' }, prefs()), '*'); }
    function pushVis() { if (frame && frame.contentWindow) try { frame.contentWindow.postMessage({ src: 'netco-host', type: 'vis', hidden: !!(ov && ov.hidden) }, '*'); } catch (e) { /* */ } }
    function pushId() {
      if (!o.identity || !frame || !frame.contentWindow) return;
      let id = null; try { id = o.identity(); } catch (e) { id = null; }
      if (id && (id.name || id.av || id.isAdmin != null)) frame.contentWindow.postMessage({ src: 'netco-host', type: 'identity', name: String(id.name || '').slice(0, 24), av: id.av || null, isAdmin: !!id.isAdmin }, '*');
    }
    function sync() {
      duck(!!ov && !ov.hidden && child !== 'bg' && !document.hidden);
      // Khung phủ kín màn hình: báo game chủ là quán đang bị che → quán vẫn mô phỏng nhưng vẽ thưa (8 hình/giây trên điện thoại).
      const cov = !!ov && !ov.hidden;
      if (root.__netcoArcadeCover !== cov) { root.__netcoArcadeCover = cov; try { root.dispatchEvent(new Event('netco-arcade-cover')); } catch (e) { /* */ } }   // 17/11 arcade-perf
    }
    function onMsg(e) {
      if (!frame || e.source !== frame.contentWindow) return;
      const m = e.data; if (!m || m.src !== 'netco-arcade') return;
      if (m.type === 'chatshare') {   // 17/11: Ma Sói nhờ game gửi thẻ "Mời vào làng" lên chat thế giới (cần phiên chơi của game, iframe không có)
        const reply = (x) => { try { frame.contentWindow.postMessage(Object.assign({ src: 'netco-host', type: 'chatshare', id: m.id }, x), '*'); } catch (err) { /* */ } };
        if (typeof root.NetcoChatShare !== 'function') { reply({ ok: false, error: 'Bản game này chưa hỗ trợ mời qua chat, tải lại game nhé.' }); return; }
        Promise.resolve().then(() => root.NetcoChatShare(m.share)).then(() => reply({ ok: true }), (err) => reply({ ok: false, error: (err && err.message) || 'Chưa gửi được lời mời.' }));
        return;
      }
      if (m.type === 'busy') { busy = !!m.on; busyText = String(m.text || '').slice(0, 40); if (!busy) unask(); return; }
      if (m.type === 'hello') { child = 'fg'; push(); pushId(); pushVis(); }
      else if (m.type === 'who') { pushId(); pushVis(); return; }   // mini game sẵn sàng nhận danh tính (hello có thể tới trước khi nó nghe)
      else if (m.type === 'bg') child = 'bg';
      else if (m.type === 'fg') child = 'fg';
      else if (m.type === 'bye') { child = 'none'; busy = false; unask(); }
      sync();
    }
    /* bấm ✕ lúc đang đấu: hỏi lại thay vì đóng ngay (đóng khung = trang Caro tắt = rời bàn sau 30 giây giữ chỗ) */
    function unask() { const a = ov && ov.querySelector('.nao-ask'); if (a) a.remove(); }
    function askClose() {
      if (!ov || ov.querySelector('.nao-ask')) return;
      const box = document.createElement('div'); box.className = 'nao-ask'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'Đóng Phố Trò Chơi?');
      box.innerHTML = '<div class="nao-ask-in"><b></b><p>Đóng khung là rời bàn: ván này bị xử thua. Thu nhỏ thì ván vẫn chạy (đồng hồ vẫn trừ giờ).</p>'
        + '<div class="nao-ask-acts"><button type="button" data-a="stay">Ở LẠI CHƠI</button><button type="button" data-a="min">THU NHỎ</button><button type="button" data-a="force">VẪN ĐÓNG</button></div></div>';
      box.querySelector('b').textContent = (busyText || 'Đang trong ván') + ' · đóng khung?';
      ov.appendChild(box); setTimeout(() => { const b = box.querySelector('[data-a="stay"]'); if (b) b.focus(); }, 30);
    }
    root.addEventListener('message', onMsg);
    document.addEventListener('visibilitychange', sync);
    const api = {
      open(url) {
        if (ov) { api.minimize(false); return api; }
        ov = document.createElement('div'); ov.className = 'netco-arcade-ov';
        ov.innerHTML = '<div class="nao-bar"><b>GÓC GIẢI TRÍ</b><span>Tiệm vẫn đang chạy · khách vẫn mua hàng</span><button type="button" data-a="min" aria-label="Thu nhỏ">▁</button><button type="button" data-a="close" aria-label="Đóng">✕</button></div>';
        frame = document.createElement('iframe'); frame.title = 'Mini game'; frame.setAttribute('allow', 'autoplay; microphone *; speaker-selection'); frame.allow = 'autoplay; microphone *; speaker-selection'; frame.src = url;
        ov.appendChild(frame); document.body.appendChild(ov);
        ov.addEventListener('click', (e) => {
          const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
          if (a === 'close') { if (busy) askClose(); else api.close(); }
          else if (a === 'force') api.close();
          else if (a === 'stay') unask();
          else { unask(); api.minimize(true); }
        });
        sync(); return api;
      },
      /* 17/11: mở/chuyển khung tới 1 trang mini game cụ thể (vd /ma-soi/?join=<mã> từ thẻ mời trong chat) */
      go(url) { if (!ov) return api.open(url); try { frame.src = url; } catch (e) { /* */ } api.minimize(false); return api; },
      minimize(on) { if (!ov) return; ov.hidden = !!on; pushVis(); if (o.onMinimize) o.onMinimize(!!on); sync(); },
      close() { if (!ov) return; ov.remove(); ov = frame = null; child = 'none'; busy = false; sync(); if (o.onClose) o.onClose(); },
      /* game chủ đổi cài đặt âm thanh lúc mini game đang mở → gọi lại để con làm theo */
      settingsChanged() { if (saved && A) { const cur = A.settings(); ['sound', 'music', 'master'].forEach((k) => { saved[k] = cur[k]; }); } push(); },
      /* chủ quán đổi tên / thay đồ lúc mini game đang mở */
      identityChanged() { pushId(); },
      get open_() { return !!ov && !ov.hidden; },
      destroy() { api.close(); root.removeEventListener('message', onMsg); document.removeEventListener('visibilitychange', sync); },
    };
    if (!document.getElementById('nao-css')) {
      const st = document.createElement('style'); st.id = 'nao-css';
      st.textContent = '.netco-arcade-ov{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;background:#0b0810}.netco-arcade-ov[hidden]{display:none}'
        + '.nao-bar{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 4px) calc(env(safe-area-inset-right,0px) + 6px) 4px calc(env(safe-area-inset-left,0px) + 10px);background:#1c1529;border-bottom:2px solid #000;color:#f4e6cc;font:600 12px system-ui,sans-serif}'
        + '.nao-bar b{color:#ffcf33;font-weight:800}.nao-bar span{flex:1;opacity:.7}.nao-bar button{min-width:40px;min-height:36px;border:2px solid #000;border-radius:3px;background:#3b2e48;color:#fff;font:800 14px system-ui;box-shadow:0 3px 0 #0b0810}'
        + '.nao-bar button:active{transform:translateY(2px);box-shadow:0 1px 0 #0b0810}.netco-arcade-ov iframe{flex:1;border:0;width:100%;background:#0b0810}'
        + '.nao-ask{position:absolute;inset:0;z-index:2;display:grid;place-items:center;padding:16px;background:rgba(11,8,16,.72)}'
        + '.nao-ask-in{width:min(360px,100%);background:#1c1529;border:2px solid #000;border-radius:4px;box-shadow:inset 2px 2px 0 #3b2e48,0 4px 0 #000;padding:14px;color:#f4e6cc;font:600 14px/1.4 system-ui,sans-serif}'
        + '.nao-ask-in b{display:block;color:#ffcf33;font-weight:800;font-size:15px;margin-bottom:6px}.nao-ask-in p{margin:0 0 12px;opacity:.9}'
        + '.nao-ask-acts{display:flex;flex-wrap:wrap;gap:8px}.nao-ask-acts button{flex:1 1 30%;min-height:44px;border:2px solid #000;border-radius:3px;background:#3b2e48;color:#fff;font:800 13px system-ui;box-shadow:0 3px 0 #0b0810}'
        + '.nao-ask-acts [data-a="stay"]{background:#ffcf33;color:#1a1020}.nao-ask-acts [data-a="force"]{background:#a8231a}'
        + '.nao-ask-acts button:focus-visible{outline:3px solid #3d8bff;outline-offset:2px}';
      document.head.appendChild(st);
    }
    return api;
  }
  root.NetcoArcadeHost = NetcoArcadeHost;
})(window);
