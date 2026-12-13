/* Ma Sói – giao diện nhiều người thật. Kết nối qua ArcadeNet (BroadcastChannel giữa các tab khi chưa có máy chủ);
   tab tạo làng chạy trọng tài WerewolfRoom. Bot test chỉ để lấp ghế khi thử một mình.
   Thành phần: scene.js (làng động) · cards.js (thẻ bài + icon) · voice.js (WebRTC) · app.js (luồng game + UI). */
(function () {
  'use strict';
  const M = window.MaSoi, S = window.Sfx, A = window.MsAudio, C = window.MsCards, MV = window.MsVoice;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const qs = new URLSearchParams(location.search);
  const net = window.ArcadeNet.Net({ create: window.WerewolfRoom.create }, 'arcade-masoi', { path: '/api/masoi/socket', label: 'Ma Sói' });
  const SRV = !!net.server;   // gói game: máy chủ thật (DO MaSoiHall) làm trọng tài + giữ hồ sơ; bản demo: các tab cùng trình duyệt
  const ROLES = ['soi', 'tientri', 'baove', 'phuthuy', 'thosan', 'dan'];
  const OUT = { bite: 'bị Sói cắn', poison: 'trúng độc', shot: 'bị bắn', vote: 'bị treo cổ', dead: 'đã chết' };
  const TITLE = { wait: 'Chờ dân làng', night: 'Đêm', witch: 'Đêm', morning: 'Trời sáng', hunter: 'Thợ Săn nổ súng', day: 'Thảo luận', vote: 'Biểu quyết', verdict: 'Kết quả', end: 'Kết thúc' };
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let fast = false;

  /* icon vector phẳng (MsVec) – s: 1 nhỏ … 6 rất lớn */
  const ISZ = [0, 18, 28, 40, 56, 68, 84];
  const ico = (n, s, cls) => window.MsVec.icon(n, ISZ[s || 1] || 18);
  const avatar = (seed, px) => window.MsVec.avatar(seed, px);
  const card = (role, o) => (C && C.card ? C.card(role, o) : null);

  let V = null, recvAt = 0, inRoom = false, sel = null, lastChat = 0, lastNews = 0, lastStatus = '', lastPhase = '', witchSave = false, lastSend = 0;
  let msgs = [], tab = 'all', tabUser = 0, unread = { wolf: 0, dead: 0 }, lastNightPick = null, lastTick = -1, wasDead = false;
  let countedNews = 0, voice = null, vst = null, vlevel = {}, peersKey = '', policyKey = '', pttOn = false;

  if (window.MsBackdrop) window.MsBackdrop.install();
  /* ================================================================ SẢNH */
  const hero = $('heroWolf');
  hero.innerHTML = window.MsVec.art('soi');
  $('heroCrowd').innerHTML = [3, 7, 11, 19, 23].map((k) => avatar(9137 * k, 34)).join('');
  $('hero').insertAdjacentHTML('afterbegin', window.MsDecor.render(640, 5));
  const roleName = (k) => M.ROLE[k].n;
  function renderRoleStrip() {
    $('roleCards').innerHTML = ROLES.map((k) => `<button class="rs-fb" data-role="${k}" aria-label="Xem thẻ ${esc(roleName(k))}"></button>`).join('');
    $('roleCards').querySelectorAll('[data-role]').forEach((b) => {
      const el = card(b.dataset.role, { size: 'sm' });
      if (el) { b.className = 'rs-card'; b.style.cssText = 'background:none;border:0;padding:0;line-height:0'; b.appendChild(el); }
    });
  }
  renderRoleStrip();
  $('roleCards').addEventListener('click', (e) => { const b = e.target.closest('[data-role]'); if (b) { S.click(); roleSheet(b.dataset.role); } });
  /* hồ sơ + hub (xem meta.js / hub.js) */
  const slot = (qs.get('p') || '1').replace(/[^\w-]/g, '').slice(0, 8) || '1';
  let meta = SRV ? window.MsMeta.create(window.MsMeta.blank(0, net.self.name || 'Chủ tiệm', 1), {}) : window.MsMeta.load(slot, net.self.name, net.self.look);
  let hub = window.MsHub(meta), meReady = !SRV, board = null;
  /* máy chủ gửi hồ sơ (hello / sau mỗi ván / sau mua-trang bị): client chỉ hiển thị, mọi thay đổi đi qua máy chủ */
  function setMe(me) {
    if (!SRV || !me) return;
    meta = window.MsMeta.create(me, {}); hub = window.MsHub(meta); meReady = true;
    if (board) meta.rows = board;
    if (!inRoom) { const pn = document.querySelector('#lobby .pane.on'), y = pn ? pn.scrollTop : 0; renderHub(); if (pn) pn.scrollTop = y; }
  }
  /* BXH máy chủ (top 50 mùa này + hạng của mình), đệm 30 s ở máy chủ */
  function loadBoard() {
    if (!SRV || !net.rpc) return;
    net.rpc('board').then((r) => {
      const rows = (r.rows || []).map((x) => ({ name: x.name, mr: x.mr, games: x.games, look: x.look, eq: x.eq, me: !!x.me, rank: x.pos }));
      if (!rows.some((x) => x.me) && r.mine) rows.push({ name: meta.p.name, mr: meta.p.mr, games: meta.p.games, look: meta.p.look, eq: meta.p.eq, me: true, rank: r.mine });
      board = () => rows; meta.rows = board;
      if (!inRoom) $('pRank').innerHTML = rankHTML();
    }, (e) => toast(e && e.why ? e.why : 'Chưa tải được bảng xếp hạng'));
  }
  /* Ví Sói (tiền thưởng tiệm): nhận từ ván xếp hạng + rương ngày → "Nhận về tiệm" → cộng thẳng vào két tiền tiệm */
  const TICKET = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" fill="#ffc94a" stroke="#7a4a08" stroke-width="1.4"/><path d="M15 6v12" stroke="#7a4a08" stroke-width="1.2" stroke-dasharray="1.6 1.6"/></svg>';
  function walletHTML() {
    const C = window.MsMeta.COUPON, n = meta.p.coupons | 0, today = meta.p.cpDay && meta.p.cpDay.day === window.MsMeta.dayKey(Date.now()) ? meta.p.cpDay.n : 0;
    return `<div class="pc-wallet"><span class="pw-ic">${TICKET}</span><div class="pw-t"><b>Ví Sói: ${n.toLocaleString('vi-VN')}đ</b>
      <small>Hôm nay ${today.toLocaleString('vi-VN')}/${C.dayCap.toLocaleString('vi-VN')}đ · thắng +${C.win}đ, thua +${C.loss}đ</small></div>
      <button class="btn sm btn-yellow" data-claim ${n > 0 ? '' : 'disabled'}>NHẬN VỀ TIỆM</button></div>`;
  }
  $('profCard').addEventListener('click', (e) => {
    const b = e.target.closest('[data-claim]'); if (!b) return;
    b.disabled = true; S.click();
    if (!SRV) {
      const p = meta.claimCouponsAsync
        ? meta.claimCouponsAsync()
        : Promise.resolve(meta.claimCoupons ? meta.claimCoupons() : { ok: false, why: 'Chưa hỗ trợ' });
      Promise.resolve(p).then((r) => {
        renderHub();
        if (r && r.ok && r.amount) { S.pop(); toast(`Đã cộng +${(r.vnd || r.amount).toLocaleString('vi-VN')}đ vào tiền Tiệm Bán Trái Cây!`); }
        else toast((r && r.why) || 'Ví Sói đang trống');
      }, () => {
        b.disabled = false;
        toast('Chưa kết nối được máy chủ, thử lại sau nha!');
      });
      return;
    }
    net.rpc('claim').then((x) => { setMe(x.me); if (x.amount) { S.pop(); toast(`Đã cộng +${x.amount.toLocaleString('vi-VN')}đ vào tiền Tiệm Bán Trái Cây!`); } else toast('Ví Sói đang trống'); },
      (er) => { b.disabled = false; toast(er && er.why ? er.why : 'Chưa nhận được, thử lại sau'); });
  });
  let pendingSeasonRewards = [], claimingSeasonReward = false, lastSeasonRewardCheckAt = 0;
  const shownSeasonPopup = {};
  function getBridge() {
    try {
      if (window.parent && window.parent !== window && window.parent.__TTC_ARCADE_BRIDGE) return window.parent.__TTC_ARCADE_BRIDGE;
    } catch (e) {}
    return window.__TTC_ARCADE_BRIDGE || null;
  }
  function seasonRewardBannerHTML() {
    if (SRV || !pendingSeasonRewards.length) return '';
    return pendingSeasonRewards.map((r) => `<div class="pc-wallet" style="margin:0 0 10px"><span class="pw-ic">${ico('crown', 2)}</span><div class="pw-t"><b>Thưởng cuối Mùa ${r.season} · Hạng ${r.rank}</b><small>${Number(r.mr || 0).toLocaleString('vi-VN')} Điểm Sói · Tiền thưởng tiệm <b>+${Number(r.amount || 0).toLocaleString('vi-VN')}đ</b></small></div><button class="btn sm btn-yellow" data-ms-season-claim="${r.season}" ${claimingSeasonReward ? 'disabled' : ''}>NHẬN THƯỞNG</button></div>`).join('');
  }
  async function claimMasoiSeasonRewardUi(seasonNum, btnEl) {
    if (SRV || claimingSeasonReward) return;
    const br = getBridge();
    if (!br || typeof br.claimMasoiSeasonReward !== 'function') return;
    claimingSeasonReward = true;
    if (btnEl) btnEl.disabled = true;
    if (!inRoom) $('pRank').innerHTML = rankHTML();
    try {
      const res = await br.claimMasoiSeasonReward(Number(seasonNum));
      if (res && res.ok) {
        const amt = Math.max(0, Math.floor(Number(res.amount) || 0));
        if (amt > 0 && typeof br.claimCoupons === 'function') {
          br.claimCoupons('masoi', amt);
        }
        pendingSeasonRewards = Array.isArray(res.pending)
          ? res.pending.filter((x) => x && !x.claimed && Number(x.amount) > 0)
          : pendingSeasonRewards.filter((x) => Number(x.season) !== Number(seasonNum));
        S.pop();
        if (!$('ov').hidden) closeOv();
        toast(`Đã cộng +${amt.toLocaleString('vi-VN')}đ thưởng Mùa ${seasonNum} vào tiền Tiệm Bán Trái Cây!`);
      } else {
        toast((res && res.error) || 'Chưa nhận được thưởng mùa, thử lại sau nha!');
      }
    } catch (e) {
      toast('Chưa kết nối được máy chủ nhận thưởng!');
    } finally {
      claimingSeasonReward = false;
      if (!inRoom) $('pRank').innerHTML = rankHTML();
    }
  }
  async function checkMasoiSeasonRewards(force) {
    if (SRV) return;
    const now = Date.now();
    if (!force && lastSeasonRewardCheckAt > 0 && now - lastSeasonRewardCheckAt < 60000) return;
    const br = getBridge();
    if (!br || typeof br.getMasoiSeasonRewards !== 'function') return;
    try {
      const id = typeof br.getIdentity === 'function' ? br.getIdentity() : null;
      if (!id || !id.loggedIn) return;
      lastSeasonRewardCheckAt = now;
      const res = await br.getMasoiSeasonRewards();
      if (!res || !res.ok || !Array.isArray(res.pending)) return;
      pendingSeasonRewards = res.pending.filter((x) => x && !x.claimed && Number(x.amount) > 0);
      if (!inRoom) $('pRank').innerHTML = rankHTML();
      if (!inRoom && pendingSeasonRewards.length && $('ov').hidden) {
        const first = pendingSeasonRewards[0];
        if (!shownSeasonPopup[first.season]) {
          shownSeasonPopup[first.season] = 1;
          overlay(`<div class="kick">MÙA ${first.season} ĐÃ KẾT THÚC</div><div class="big-ic">${ico('crown', 4)}</div><h2>Hạng ${first.rank} mùa ${first.season}</h2><p>Tiền thưởng tiệm: <b>+${Number(first.amount || 0).toLocaleString('vi-VN')}đ</b></p><div class="acts" style="margin-top:10px"><button class="btn btn-yellow big" data-ms-season-claim="${first.season}">NHẬN VỀ TIỆM</button></div>`, 0, { ok: 'ĐỂ SAU' });
        }
      }
    } catch (e) {}
  }
  const rankHTML = () => {
    if (SRV && !board) return '<div class="empty dark">Đang tải bảng xếp hạng…</div>';
    return seasonRewardBannerHTML() + hub.rank();
  };
  const decoOf = () => ({ frame: meta.p.eq.frame, title: hub.title(meta.p.eq), tier: meta.tier().idx, mr: meta.p.mr });
  function applyTheme() { const t = meta.p.eq.theme; $('stage').dataset.theme = t; $('hero').dataset.theme = t; }
  function renderHub() {
    $('profCard').innerHTML = hub.prof(); $('quests').innerHTML = hub.quests();
    const left = meta.quests().filter((q) => !q.done).length; $('qLeft').textContent = left ? `còn ${left} nhiệm vụ` : 'xong hết!';
    $('ctaSub').textContent = 'Ghép với người thật · ≥ 3 người thật mới tính điểm';
    const nm = $('meName');
    if (nm) { nm.readOnly = true; nm.title = 'Tên lấy từ tài khoản tiệm'; }
    $('profCard').insertAdjacentHTML('beforeend', walletHTML());
    $('pRank').innerHTML = rankHTML(); $('pWard').innerHTML = hub.ward(); $('pProf').innerHTML = hub.stats();
    applyTheme();
  }
  let hostHidden = false, lobbyPauseTimer = 0, lobbyIdleSlept = false, lastUserActAt = Date.now();
  const LOBBY_GRACE_MS = 3000, IDLE_SLEEP_MS = 120000;
  if (!/[?&]t=/.test(location.search)) {
    try {
      const br = getBridge();
      if (br && typeof br.getIdentity === 'function') {
        const info = br.getIdentity();
        if (info && info.name && (/^Khách \d+$/.test(meta.p.name) || meta.p.name === 'Chủ quán' || meta.p.name === 'Chủ tiệm')) {
          net.setName(info.name);
          meta.p.name = net.self.name;
        }
      }
      meta.save();
      if (br && typeof br.onLeaderboardUpdate === 'function') {
        br.onLeaderboardUpdate('masoi', () => {
          if (!inRoom) $('pRank').innerHTML = rankHTML();
        });
      }
      checkMasoiSeasonRewards(true);
    } catch (e) { /* */ }
    if (S && S.embedded) {
      addEventListener('message', (e) => {
        const m = e.data;
        if (!m || m.src !== 'netco-host' || e.source !== parent) return;
        if (m.type === 'identity') {
          if (!m.name) return;
          if (/^Khách \d+$/.test(meta.p.name) || meta.p.name === 'Chủ quán' || meta.p.name === 'Chủ tiệm' || meta.p.name === net.self.name) {
            net.setName(String(m.name).slice(0, 18));
            meta.p.name = net.self.name;
            meta.save();
            if (!inRoom) renderHub();
          }
          checkMasoiSeasonRewards(false);
        } else if (m.type === 'vis') {
          hostHidden = !!m.hidden;
          if (!hostHidden) { lastUserActAt = Date.now(); lobbyIdleSlept = false; }
          syncLobbyActivity();
        }
      });
      S.tell('who');
    }
  }
  renderHub();
  document.querySelectorAll('#botnav [data-ic]').forEach((i) => { i.innerHTML = window.MsVec.icon(i.dataset.ic, 24); });
  function syncLobbyActivity(immediate) {
    if (SRV || typeof net.setLobbyActive !== 'function') return;
    const playTabEl = $('pPlay');
    const onPlayTab = !!(playTabEl && playTabEl.classList.contains('on'));
    const want = !inRoom && !hostHidden && !document.hidden && onPlayTab && !lobbyIdleSlept;
    if (want) {
      if (lobbyPauseTimer) { clearTimeout(lobbyPauseTimer); lobbyPauseTimer = 0; }
      net.setLobbyActive(true);
      return;
    }
    const delay = (inRoom || lobbyIdleSlept || immediate) ? 0 : LOBBY_GRACE_MS;
    if (delay === 0) {
      if (lobbyPauseTimer) { clearTimeout(lobbyPauseTimer); lobbyPauseTimer = 0; }
      net.setLobbyActive(false);
      return;
    }
    if (!lobbyPauseTimer) {
      lobbyPauseTimer = setTimeout(() => {
        lobbyPauseTimer = 0;
        syncLobbyActivity(true);
      }, delay);
    }
  }
  function wakeLobbyActivity() {
    lastUserActAt = Date.now();
    if (lobbyIdleSlept) {
      lobbyIdleSlept = false;
      syncLobbyActivity();
    }
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => {
    addEventListener(ev, wakeLobbyActivity, { passive: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { lastUserActAt = Date.now(); lobbyIdleSlept = false; }
    syncLobbyActivity();
  });
  setInterval(() => {
    const playTabEl = $('pPlay');
    const onPlayTab = !!(playTabEl && playTabEl.classList.contains('on'));
    if (SRV || hostHidden || document.hidden || inRoom || !onPlayTab || lobbyIdleSlept) return;
    if (Date.now() - lastUserActAt >= IDLE_SLEEP_MS) {
      lobbyIdleSlept = true;
      syncLobbyActivity(true);
    }
  }, 5000);
  function showTab(id) {
    document.querySelectorAll('#lobby .pane').forEach((x) => x.classList.toggle('on', x.id === id));
    document.querySelectorAll('#botnav [role=tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === id));
    const pn = document.querySelector('#lobby .pane.on'); if (pn) pn.scrollTop = 0;
    syncLobbyActivity();
  }
  $('botnav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    S.click();
    showTab(b.dataset.tab);
    if (b.dataset.tab === 'pRank') {
      if (SRV) loadBoard();
      else {
        const br = getBridge();
        if (br && typeof br.refreshLeaderboard === 'function') br.refreshLeaderboard('masoi', false).catch(() => {});
        checkMasoiSeasonRewards(false);
      }
    }
  });
  $('pRank').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ms-season-claim]');
    if (!b) return;
    S.click();
    claimMasoiSeasonRewardUi(b.dataset.msSeasonClaim, b);
  });
  $('pWard').addEventListener('click', (e) => {
    const eq = e.target.closest('[data-eq]'), by = e.target.closest('[data-buy]');
    const act = eq || by; if (!act) return;
    const [kind, id] = (act.dataset.eq || act.dataset.buy).split(':');
    if (SRV) {   // máy chủ kiểm Xu + điều kiện mở khoá
      act.disabled = true;
      const go = (op) => net.rpc('meta', { op, args: [kind, id] }).then((r) => { setMe(r.me); return r.ret; });
      (by ? go('buy') : Promise.resolve(true)).then((ok) => { if (!ok) { toast(by ? 'Chưa đủ Xu' : 'Chưa mở khoá'); return false; } return go('equip'); })
        .then((ok) => { if (ok) S.pop(); }, (e) => toast(e && e.why ? e.why : 'Chưa lưu được, thử lại'))
        .finally(() => { act.disabled = false; });
      return;
    }
    if (by && !meta.buy(kind, id)) { toast('Chưa đủ Xu'); return; }
    meta.equip(kind, id); S.pop(); const pn = $('pWard'), y = pn.scrollTop; renderHub(); pn.scrollTop = y;
  });
  let cap = 8;
  document.querySelectorAll('.seg-b').forEach((b) => b.addEventListener('click', () => { cap = Number(b.dataset.cap); document.querySelectorAll('.seg-b').forEach((x) => x.setAttribute('aria-checked', x === b)); S.click(); }));

  function renderLobby() {
    const list = net.rooms().filter((r) => !r.private).sort((a, b) => (a.status === 'wait' ? 0 : 1) - (b.status === 'wait' ? 0 : 1));
    const on = SRV && net.lobbyOnline ? net.lobbyOnline() : -1;
    $('online').textContent = [list.length ? `${list.length} làng` : '', on > 0 ? `${on} người online` : ''].filter(Boolean).join(' · ');
    if (!list.length) {
      $('rooms').innerHTML = `<div class="empty dark">${ico('paw', 3)}Chưa có làng nào đang mở.<br>Bấm <b>Tìm ván</b> để ghép nhanh (thiếu người sẽ có bot), hoặc <b>Lập làng mới</b> rồi rủ bạn bè vào.</div>`;
      return;
    }
    $('rooms').innerHTML = list.map((r) => {
      const open = r.status === 'wait' && r.n < r.cap;
      return `<div class="room-card dark">
        <div class="led lcd ${r.status === 'wait' ? '' : 'busy'}">${r.status === 'wait' ? 'CHỜ' : r.status === 'end' ? 'XONG' : 'N' + r.day}</div>
        <div class="rinfo"><b>${esc(r.name)}</b>
          <small>${r.status === 'wait' ? `Đang chờ ${r.n}/${r.cap} người${r.humans != null && r.humans !== r.n ? ` (${r.humans} người thật)` : ''}${r.quick ? ' · ghép nhanh' : ''}` : `Đang chơi · Ngày ${r.day}`}${r.spec ? ` · ${r.spec} xem` : ''}${r.voice ? `<span class="vtag">${ico('mic', 1)}VOICE</span>` : ''}</small>
          <div class="seats-dots">${Array.from({ length: r.cap }, (_, i) => `<i class="${i < r.n ? 'on' : ''}"></i>`).join('')}</div></div>
        <button class="btn ${open ? '' : 'btn-gray'} sm" data-join="${r.id}">${open ? 'VÀO' : 'XEM'}</button>
      </div>`;
    }).join('');
  }
  $('rooms').addEventListener('click', (e) => { const b = e.target.closest('[data-join]'); if (b) enter(b.dataset.join); });
  /* mã làng = mã phòng bỏ chữ 'b' đầu, viết hoa (vd B3K9X2) — dễ đọc qua Zalo/voice */
  const codeOf = (id) => String(id || '').replace(/^b/, '').toUpperCase();
  // mã gõ tay = 5-6 ký tự (thêm 'b'); đường dẫn ?join= mang mã phòng đủ 'b…'
  const idOf = (code) => { const c = String(code || '').trim().toLowerCase().replace(/[^a-z0-9]/g, ''); return !c ? '' : c.length >= 6 && c[0] === 'b' ? c : 'b' + c; };
  let joinWant = idOf(qs.get('join'));   // mở từ thẻ "Mời vào làng" hoặc đường dẫn ?join=<mã>
  if (joinWant && !/^b[a-z0-9]{4,10}$/.test(joinWant)) joinWant = '';
  if (qs.get('join')) try { history.replaceState(null, '', location.pathname); } catch (e) { /* */ }
  function joinCode(id) {
    if (!/^b[a-z0-9]{4,10}$/.test(id)) { toast('Mã làng chưa đúng'); return; }
    if (!SRV && !net.rooms().some((r) => r.id === id)) {
      toast('Không tìm thấy làng mã ' + codeOf(id) + ' (hoặc làng đã đóng)');
      return;
    }
    S.click(); enter(id);
  }
  if ($('mkSrv')) $('mkSrv').hidden = false;
  if ($('codeF')) $('codeF').addEventListener('submit', (e) => { e.preventDefault(); if (notReady()) return; joinCode(idOf($('codeIn').value)); $('codeIn').value = ''; });
  /* mời bạn qua kênh chat thế giới. Chat cần phiên chơi của GAME (iframe không có) → nhờ game gửi qua host-bridge (postMessage 'chatshare');
     máy chủ tự dựng thẻ (chat-share.mjs → MaSoiHall /invite), mỗi làng 1 lời mời / 2 phút. Mở Ma Sói ngoài game: gửi mã làng thay thế. */
  let invBusy = false, invSeq = 0;
  const embedded = (() => { try { return window.parent && window.parent !== window; } catch (e) { return false; } })();
  function askHost(share) {
    return new Promise((ok, no) => {
      const id = ++invSeq, t = setTimeout(() => { removeEventListener('message', on); no(new Error('Game chưa trả lời, thử lại nhé')); }, 12000);
      function on(e) { const m = e.data; if (e.source !== window.parent || !m || m.src !== 'netco-host' || m.type !== 'chatshare' || m.id !== id) return; clearTimeout(t); removeEventListener('message', on); if (m.ok) ok(); else no(new Error(m.error || 'Chưa gửi được lời mời')); }
      addEventListener('message', on);
      window.parent.postMessage({ src: 'netco-arcade', type: 'chatshare', id, share }, location.origin);
    });
  }
  async function inviteChat(btn) {
    if (!V || invBusy) return;
    if (!embedded) { toast('Mời qua chat cần mở Ma Sói trong game (nút TRÒ CHƠI). Đang mở chia sẻ mã làng…'); shareCode(); return; }
    invBusy = true; if (btn) btn.disabled = true;
    try { await askHost({ type: 'masoi', room: V.id }); S.pop(); toast('Đã gửi lời mời lên kênh chat · bạn bè bấm VÀO LÀNG là vào'); }
    catch (e) { toast(e && e.message ? e.message : 'Chưa gửi được lời mời'); }
    finally { invBusy = false; if (btn) setTimeout(() => { btn.disabled = false; }, 2000); }
  }
  async function shareCode() {
    const code = codeOf(V.id), url = location.origin + '/ma-soi/index.html?join=' + V.id, text = `Vào làng Ma Sói của mình nha! Mã làng: ${code}`;
    try { if (navigator.share) { await navigator.share({ title: 'Ma Sói · Tiệm Bán Trái Cây', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text + ' · ' + url); toast('Đã chép mã làng + đường dẫn'); } catch (e) { toast('Mã làng: ' + code); }
  }
  const notReady = () => { if (SRV && (!meReady || !net.online())) { toast(fatalWhy || 'Đang kết nối máy chủ…'); return true; } return false; };
  $('create').addEventListener('click', () => {
    if (notReady()) return;
    const id = net.create({ cap, fast, voice: $('voiceOn').checked, private: $('privOn') && $('privOn').checked, name: 'Làng của ' + (SRV ? meta.p.name : net.self.name) });
    S.click(); enter(id);
  });
  $('quick').addEventListener('click', () => {
    if (notReady()) return;
    S.click();
    if (SRV) { net.quick(); toast('Đang tìm làng…'); return; }   // máy chủ ghép rồi trả {t:'joined'}
    const r = net.rooms().filter((x) => !x.private && x.status === 'wait' && x.n < x.cap).sort((a, b) => b.n - a.n)[0];
    if (r) enter(r.id); else $('create').click();
  });

  /* ================================================================ VÀO / RA PHÒNG */
  let scene = null;
  /* âm thanh theo hiệu ứng hình – board.js gọi mỗi lần fx() */
  function sfxFor(name, o) {
    const q = A.sfx;
    if (name === 'howl') q.howl(); else if (name === 'night') q.night(); else if (name === 'dawn') q.dawn(); else if (name === 'gavel') q.gavel();
    else if (name === 'eye') q.eye(); else if (name === 'shield') q.shield(); else if (name === 'shot') q.shot();
    else if (name === 'bite') q.bite(); else if (name === 'potion') (o.kind === 'heal' ? q.heal : q.poison)(); else if (name === 'death') q.death(o.out);
  }
  /* nhạc nền theo pha */
  function moodOf() {
    if (!inRoom || !V) return 'lobby';
    if (V.status === 'end') return 'end';
    if (V.status === 'wait') return 'lobby';
    return V.phase === 'night' || V.phase === 'witch' ? 'night' : V.phase === 'vote' || V.phase === 'hunter' ? 'vote' : 'day';
  }
  function syncMusic() { A.music(moodOf()); A.tension(V && V.phase === 'vote' ? Math.max(0, Math.min(1, 1 - left() / Math.max(1, V.dur || 1))) : 0); }
  function enter(id, noJoin) {
    inRoom = true; V = null; sel = null; lastChat = 0; lastNews = 0; lastStatus = ''; lastPhase = ''; msgs = []; tab = 'all'; tabUser = 0; unread = { wolf: 0, dead: 0 }; lastNightPick = null; wasDead = false;
    syncLobbyActivity();
    $('chat').innerHTML = ''; $('dock').innerHTML = ''; $('labels').innerHTML = ''; nlEls.length = 0;
    $('lobby').classList.remove('on'); $('game').classList.add('on');
    if (!scene) { scene = window.MsBoard($('stage'), { reduce, onFx: sfxFor }); }
    scene.stop(); scene.start();
    applyTheme(); A.music('lobby');
    if (!noJoin) net.join(id, { deco: decoOf() });
  }
  function leave() {
    net.leave(); inRoom = false; V = null; closeOv(); closeSheet();
    killVoice();
    if (scene) scene.stop();
    A.music('lobby');
    $('game').classList.remove('on'); $('lobby').classList.add('on'); $('frame').classList.remove('night'); renderHub(); showTab('pPlay'); renderLobby(); syncLobbyActivity();
  }
  $('gBack').addEventListener('click', async () => {
    if (V && V.status === 'play' && V.you >= 0 && V.me && V.me.alive && !(await confirmBox('Rời làng?', SRV ? 'Đang chơi mà rời thì bot đánh thay và bạn bị tính THUA ván này. Quay lại trước khi ván xong thì lấy lại ghế.' : 'Đang chơi mà rời thì ván vẫn tính bạn trong làng (không ai điều khiển thay).', 'RỜI LÀNG'))) return;
    leave();
  });

  /* ================================================================ NHẬN TIN */
  let fatalWhy = '', netDown = false;
  const rwSeen = {};
  net.on((m) => {
    if (m.t === 'lobby') {
      if (!inRoom) {
        renderLobby();
        if (joinWant && net.rooms().some((r) => r.id === joinWant)) {
          const id = joinWant; joinWant = ''; enter(id);
        }
      }
      return;
    }
    if (m.t === 'rtc') return;   // voice.js tự lắng nghe
    if (m.t === 'hello') {   // máy chủ: hồ sơ + làng đang ngồi (nối lại giữa ván)
      fatalWhy = ''; setMe(m.me);
      if (m.ok === false && m.why && !rwSeen.warned) { rwSeen.warned = 1; toast(m.why + ' Vẫn chơi được, không lên bảng xếp hạng.'); }
      if (m.room && !inRoom) { enter(m.room); if (joinWant && joinWant !== m.room) toast('Bạn đang trong ván khác · xong ván rồi vào làng được mời nhé'); joinWant = ''; }
      else if (m.lost && inRoom) { toast('Làng đã đóng trong lúc mất kết nối'); leave(); }
      else if (joinWant && !inRoom) { const id = joinWant; joinWant = ''; enter(id); }
      return;
    }
    if (m.t === 'joined') { if (!inRoom || (V && V.id !== m.room)) enter(m.room, true); return; }
    if (m.t === 'net') { netDown = !m.up; netBanner(); return; }
    if (m.t === 'rw') { onRw(m); return; }
    if (m.t === 'season') {   // chốt mùa cũ: hạng + tiền thưởng tiệm
      setMe(m.me);
      if (!inRoom) overlay(`<div class="kick">MÙA ${m.n} ĐÃ KẾT THÚC</div><div class="big-ic">${ico('crown', 4)}</div><h2>Hạng ${m.pos} mùa ${m.n}</h2><p>${m.coupons ? `Tiền thưởng tiệm đã vào Ví Sói: <b>${m.coupons.toLocaleString('vi-VN')}đ</b>` : 'Lọt top 10 mùa sau để nhận tiền thưởng tiệm nhé!'}</p>`, 0);
      else toast(`Mùa ${m.n} kết thúc · bạn hạng ${m.pos}`);
      return;
    }
    if (m.t === 'err') {
      if (m.fatal || m.kicked) { fatalWhy = m.why; fatalBox(m); return; }
      if (m.lost && inRoom) { toast(m.why === 'Làng không còn' ? 'Làng này không còn (đã đóng hoặc sai mã)' : m.why); leave(); return; }
      if (m.why) toast(m.why);
      return;
    }
    if (!inRoom) return;
    if (m.t === 'evt' && m.evt && m.evt.k === 'sys') { toast(m.evt.text); return; }
    if (m.t === 'state') { V = m.state; recvAt = performance.now(); onState(); }
    else if (m.t === 'evt' && m.evt && m.evt.k === 'react' && scene) { scene.react(m.evt.seat, m.evt.e); }
  });

  function onState() {
    const prevPhase = lastPhase, prevStatus = lastStatus;
    if (V.status === 'wait' && prevStatus === 'end') { msgs = []; lastChat = 0; lastNews = 0; $('chat').innerHTML = ''; }
    if (V.news && V.news.id !== lastNews) {
      const n = V.news, hm = {};
      if (n.type === 'morning') n.deaths.forEach((d) => { hm[d.seat] = d.out; }); else if (n.type === 'verdict' && n.seat != null) hm[n.seat] = 'vote'; else if (n.type === 'shot') hm[n.seat] = 'shot';
      scene.hint(hm);
    }
    scene.update(V);
    const dead = !!(V.me && !V.me.alive) || V.spectating;
    if (V.phase !== lastPhase) {
      sel = null; witchSave = false; lastNightPick = null;
      phaseEnter(V.phase, prevPhase);
      lastPhase = V.phase;
    }
    if (dead && !wasDead && V.status === 'play' && V.me) { wasDead = true; if (tab === 'all') { tab = 'dead'; tabUser = 0; } toast('Bạn đã chết — chat với người chết trong nghĩa địa. Vai mọi người lật khi hết ván'); }
    if (!dead) wasDead = false;
    V.chat.forEach((c) => { if (c.n > lastChat) { post(c); lastChat = c.n; } });
    if (prevStatus === 'wait' && V.status === 'play' && V.me) showRole();
    else if (V.news && V.news.id !== lastNews && prevStatus) showNews(V.news);
    if (V.news) lastNews = V.news.id;
    lastStatus = V.status;
    // hiệu ứng riêng của vai khi vừa chọn mục tiêu
    if (V.me && V.phase === 'night' && V.me.pick != null && V.me.pick !== lastNightPick) {
      lastNightPick = V.me.pick;
      if (V.me.role === 'tientri') scene.fx('eye', { seat: V.me.pick }); else if (V.me.role === 'baove') scene.fx('shield', { seat: V.me.pick });
    }
    scene.setSel(sel != null ? sel : (V.me && V.phase === 'night' && V.me.pick != null ? V.me.pick : null));
    render();
    syncVoice();
    syncMusic();
  }
  function phaseEnter(ph, prev) {
    if (V.status === 'wait') { return; }
    const night = ph === 'night';
    if (ph === 'night') { scene.fx('night'); setTimeout(() => scene.fx('howl'), 900); banner(`ĐÊM ${V.day}`, 'Cả làng đi ngủ… Ma Sói thức dậy', 'wolf', 'moon'); if (V.me && V.me.role === 'soi' && V.me.alive && !tabUser) { tab = 'wolf'; } }
    else if (ph === 'morning') { scene.fx('dawn'); banner('TRỜI SÁNG', 'Gà gáy rồi, ai còn sống?', 'day', 'sun'); if (tab === 'wolf' && !tabUser) tab = 'all'; }
    else if (ph === 'day') { banner(`NGÀY ${V.day}`, 'Thảo luận — ai là Ma Sói?', 'day', 'chat'); if (tab === 'wolf' && !tabUser) tab = 'all'; }
    else if (ph === 'vote') { A.sfx.toll(); banner('BIỂU QUYẾT', 'Chạm 1 người để treo cổ', '', 'vote'); }
    else if (ph === 'hunter') { A.sfx.cock(); banner('THỢ SĂN', 'Đoàng! Một phát súng cuối cùng', 'wolf', 'shot'); }
    else if (ph === 'witch' && V.me && V.me.witch) { A.sfx.ping(); }
  }

  /* ================================================================ BANNER / TOAST / LỚP PHỦ / SHEET */
  let banT;
  function banner(t1, t2, cls, icn) {
    const b = $('banner'); b.className = 'banner' + (cls ? ' ' + cls : ''); b.innerHTML = `${icn ? `<div class="b0">${window.MsVec.icon(icn, 32)}</div>` : ''}<div class="b1">${esc(t1)}</div><div class="b2">${esc(t2 || '')}</div>`;
    b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(banT); banT = setTimeout(() => { b.hidden = true; }, reduce ? 1200 : 1900);
  }
  let toastT;
  function toast(msg) {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
    $('frame').appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2600);
  }
  let ovT, ovOnClose = null;
  function overlay(html, ms, opts) {
    const o = opts || {};
    $('ovbox').innerHTML = html + (o.noOk ? '' : `<button class="btn btn-yellow big" data-ok>${o.ok || 'ĐÃ RÕ'}</button>`);
    $('ov').hidden = false; ovOnClose = o.onClose || null;
    const ok = $('ovbox').querySelector('[data-ok]'); if (ok) { ok.onclick = closeOv; setTimeout(() => ok.focus(), 50); }
    clearTimeout(ovT); if (ms) ovT = setTimeout(closeOv, ms);
    return $('ovbox');
  }
  function closeOv() { clearTimeout(ovT); $('ov').hidden = true; if (ovOnClose) { const f = ovOnClose; ovOnClose = null; f(); } }
  function confirmBox(title, text, okLabel) {
    return new Promise((res) => {
      $('ovbox').innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="acts" style="margin-top:10px"><button class="btn btn-gray" data-v="0">Ở LẠI</button><button class="btn btn-red" data-v="1">${okLabel}</button></div>`;
      $('ov').hidden = false; ovOnClose = null;
      $('ovbox').querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { $('ov').hidden = true; res(b.dataset.v === '1'); }; });
    });
  }
  function sheet(html) { $('sheet').innerHTML = html; $('sheetWrap').hidden = false; const x = $('sheet').querySelector('.x'); if (x) { x.onclick = closeSheet; x.focus(); } }
  function closeSheet() { $('sheetWrap').hidden = true; sheetRender = null; }
  $('sheetWrap').addEventListener('click', (e) => { if (e.target === $('sheetWrap')) closeSheet(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('sheetWrap').hidden) closeSheet(); else if (!$('ov').hidden) closeOv(); } });
  let sheetRender = null;

  const lbl = (i) => (V && V.seats[i] ? `${V.seats[i].name} (${i + 1})` : '');
  const RD = { soi: 'Bầy sói biết nhau và chat riêng ban đêm.', tientri: 'Soi ra Sói hay không, nhưng đừng lộ quá sớm.', baove: 'Không giữ cùng 1 người 2 đêm liền.', phuthuy: '1 bình cứu + 1 bình độc cho cả ván.', thosan: 'Chết là được bắn kéo 1 người theo.', dan: 'Không có kỹ năng, nhưng lá phiếu rất quan trọng.' };
  function roleSheet(role) {
    const R = M.ROLE[role], el = card(role, { size: 'lg' });
    sheet(`<h3>${esc(R.n)}<button class="x" aria-label="Đóng">×</button></h3><div class="cardwrap" id="shc"></div><p class="note">${esc(R.d)} ${esc(RD[role])}</p>`);
    if (el) $('shc').appendChild(el); else $('shc').innerHTML = ico(role, 6);
  }
  function showRole() {
    const role = V.me.role, R = M.ROLE[role], wolf = role === 'soi';
    const mates = V.seats.map((s, i) => ({ s, i })).filter((x) => x.s.role === 'soi' && x.i !== V.you);
    const back = card(role, { size: 'lg', face: 'back' });
    const box = overlay(`<div class="kick">VAI CỦA BẠN</div><div class="cardwrap" id="rvc"></div>
      <h2 style="color:${wolf ? 'var(--bad)' : 'var(--gold)'}">${esc(R.n)}</h2>${card(role, { size: 'lg' }) ? '' : `<p>${esc(R.d)}</p>`}
      ${wolf && mates.length ? `<p>Bầy sói: <span class="mates">${mates.map((x) => `<span class="tag red">${esc(lbl(x.i))}</span>`).join(' ')}</span></p>` : ''}
      <p class="note" style="color:var(--bar-muted);font-size:12.5px">Bạn ngồi nhà số <b style="color:var(--gold)">${V.you + 1}</b>. Làng có ${V.counts.w} Ma Sói.</p>`, 0);
    if (back) {
      $('rvc').appendChild(back);
      setTimeout(() => { if (C.flip) C.flip(back, 'front', 520); A.sfx.flip(); setTimeout(A.sfx.seal, 380); const cw = $('rvc'); if (cw) cw.classList.add('rays', ...(wolf ? ['wolf'] : [])); }, 450);
    } else $('rvc').innerHTML = ico(role, 6);
  }
  /* người chết khi chưa lật bài: avatar xám + bia mộ, không có vai */
  const ghost = (k) => `<span class="ghost-av">${avatar(V.seats[k].look, 64)}<i>${ico('skull', 1)}</i></span>`;
  function showNews(n) {
    if (n.type === 'morning') {
      let h = `<div class="kick">TRỜI SÁNG · NGÀY ${n.day}</div>`;
      if (n.deaths.length) {
        h += `<h2 style="color:var(--bad)">Đêm qua có ${n.deaths.length} người chết</h2><div class="deaths" id="dths"></div>`;
        if (n.deaths.some((d) => d.seat === V.you)) h += '<p style="color:var(--bad)"><b>Bạn đã chết!</b> Bạn vẫn xem được và chat trong nghĩa địa.</p>';
      } else h += `<div class="big-ic">${ico('sun', 4)}</div><h2 style="color:var(--gold)">Đêm bình yên</h2><p>Không ai chết cả. Có người đã được cứu chăng?</p>`;
      const box = overlay(h, 6500);
      const wrap = box.querySelector('#dths');
      if (wrap) n.deaths.forEach((d) => {
        const col = document.createElement('div'); col.className = 'dcol';
        if (d.role) { const el = card(d.role, { size: 'sm', face: 'dead' }); if (el) col.appendChild(el); else col.innerHTML = ico(d.role, 3); }
        else col.insertAdjacentHTML('beforeend', ghost(d.seat));   // không lật bài: chỉ biết người này đã chết
        col.insertAdjacentHTML('beforeend', `<b>${esc(lbl(d.seat))}</b><span>${OUT[d.out] || 'đã chết'}</span>`);
        wrap.appendChild(col);
      });
    } else if (n.type === 'verdict') {
      if (n.seat != null) {   // không lật bài (kể cả khi người xem biết vai, vd Sói thấy đồng bọn): chỉ công bố ai bị treo + số phiếu
        const t = V.tally && V.tally[n.seat];
        overlay(`<div class="kick">KẾT QUẢ BIỂU QUYẾT</div><div class="cardwrap">${ghost(n.seat)}</div><h2 style="color:var(--bad)">${esc(lbl(n.seat))} bị treo cổ</h2><p>${t ? `${t} phiếu. ` : ''}Vai của người này sẽ lật khi hết ván — ván vẫn tiếp tục.</p>`, 5000);
        if (scene) scene.fx('gavel');
      } else if (n.seat != null) {
        const w = n.role === 'soi', back = card(n.role, { size: 'md', face: 'back' });
        const box = overlay(`<div class="kick">KẾT QUẢ BIỂU QUYẾT</div><div class="cardwrap" id="vdc"></div><h2 style="color:${w ? 'var(--gold)' : 'var(--bad)'}">${esc(lbl(n.seat))} bị treo cổ</h2><p>${w ? 'Đúng là <b>Ma Sói</b>! Làng đã tìm đúng kẻ.' : `Chỉ là <b>${esc(roleName(n.role))}</b>… làng đã sai lầm.`}</p>`, 6000);
        if (back) { $('vdc').appendChild(back); setTimeout(() => { C.flip && C.flip(back, 'front', 480); A.sfx.flip(); const cw = $('vdc'); if (cw && w) cw.classList.add('rays'); }, 350); } else $('vdc').innerHTML = ico(n.role, 5);
        if (scene) scene.fx('gavel');
      } else overlay(`<div class="kick">KẾT QUẢ BIỂU QUYẾT</div><div class="big-ic">${ico('vote', 4)}</div><h2>${n.tie ? 'Hoà phiếu' : 'Không ai bị treo'}</h2>`, 3500);
    } else if (n.type === 'shot') {
      if (scene) scene.fx('shot', { by: n.by, seat: n.seat });
      { overlay(`<div class="kick">THỢ SĂN NỔ SÚNG</div><div class="cardwrap">${ghost(n.seat)}</div><h2 style="color:var(--bad)">${esc(lbl(n.seat))} bị bắn chết</h2><p>Vai của người này sẽ lật khi hết ván.</p>`, 5000); return; }
      const back = card(n.role, { size: 'md', face: 'back' });
      overlay(`<div class="kick">THỢ SĂN NỔ SÚNG</div><div class="cardwrap" id="sdc"></div><h2 style="color:var(--bad)">${esc(lbl(n.seat))} bị bắn chết</h2><p>Vai: <span class="tag ${n.role === 'soi' ? 'red' : ''}">${esc(roleName(n.role))}</span></p>`, 5500);
      if (back) { $('sdc').appendChild(back); setTimeout(() => { C.flip && C.flip(back, 'front', 480); A.sfx.flip(); }, 300); }
    } else if (n.type === 'end') {
      const myTeam = V.me ? M.ROLE[V.me.role].team : null, win = myTeam && n.winner === myTeam;
      let res = null;
      if (!SRV && V.me && countedNews !== n.id) { countedNews = n.id; res = meta.result({ won: !!win, role: V.me.role, alive: !!V.me.alive, ranked: V.seats.filter((s) => !s.bot).length >= (V.rankedMin || 3) }); }
      // máy chủ chấm điểm rồi gửi {t:'rw'}; có thể tới trước hoặc sau tin kết thúc
      if (SRV && V.me) res = rwSeen[V.id + ':' + V.round] || null;
      const resHtml = SRV && V.me ? `<div id="mrbox">${res ? resBlock(res) : '<div class="mrres wait"><small>Đang chấm điểm…</small></div>'}</div>` : res ? resBlock(res) : '';
      const box = overlay(`<div class="kick">KẾT THÚC · NGÀY ${V.day}</div><div class="big-ic">${ico(n.winner === 'v' ? 'sun' : 'moon', 4)}</div>
        <h2 style="color:${win ? 'var(--gold)' : myTeam ? 'var(--bad)' : 'var(--ink)'}">${myTeam ? (win ? 'BẠN THẮNG!' : 'BẠN THUA') : n.winner === 'v' ? 'DÂN LÀNG THẮNG' : 'MA SÓI THẮNG'}</h2>
        <p>${n.winner === 'v' ? 'Dân làng đã treo cổ hết Ma Sói.' : 'Ma Sói đã chiếm ngôi làng.'}</p>
        ${resHtml}<div class="final" id="fin"></div>
        <div class="acts" style="margin-top:12px"><button class="btn btn-gray" data-x="leave">RỜI LÀNG</button>${V.isHost ? '<button class="btn btn-yellow" data-x="again">VÁN MỚI</button>' : '<button class="btn" data-x="close">Ở LẠI</button>'}</div>`, 0, { noOk: true });
      V.seats.forEach((s, i) => {
        const d = document.createElement('div'); d.className = s.alive ? '' : 'out';
        const el = card(n.roles[i], { size: 'sm', face: s.alive ? 'front' : 'dead' });
        if (el) d.appendChild(el); else d.innerHTML = ico(n.roles[i], 2);
        d.insertAdjacentHTML('beforeend', `<span class="nm">${i + 1}. ${esc(s.name)}</span>`);
        $('fin').appendChild(d);
      });
      if (myTeam && !win) A.sfx.lose(); else (n.winner === 'v' ? A.sfx.winVillage : A.sfx.winWolf)();
      if (scene) scene.confetti(n.winner === 'w' ? 'wolf' : 'village');
    }
  }
  function resBlock(res) {
    const pr = res.ranked === false;
    return `<div class="mrres ${res.d > 0 ? 'up' : res.d < 0 ? 'dn' : ''}"><div class="mr-d"><b>${pr ? '±0' : (res.d >= 0 ? '+' : '') + res.d}</b><small>${pr ? 'Ván luyện tập' : res.placing ? 'Điểm định vị' : 'Điểm Sói'}</small></div><div class="mr-x"><b>+${res.xu} Xu</b><small>${res.chest ? `Rương nhiệm vụ +${res.chest}!` : res.xuCut ? 'Chạm trần Xu hôm nay' : 'Phần thưởng ván'}</small></div>${res.coupons ? `<div class="mr-c"><b>+${res.coupons.toLocaleString('vi-VN')}đ</b><small>Tiền tiệm vào Ví Sói</small></div>` : ''}${res.up ? `<div class="mr-up">LÊN BẬC<br><b>${esc(res.after.label)}</b></div>` : res.down ? `<div class="mr-up dn">Xuống bậc<br><b>${esc(res.after.label)}</b></div>` : ''}</div>${pr ? `<div class="mr-q"><span>Dưới 3 người thật: không tính Điểm Sói, không thưởng tiền tiệm theo ván</span></div>` : ''}${res.cpCut ? '<div class="mr-q"><span>Đã chạm trần tiền thưởng tiệm hôm nay</span></div>' : ''}${res.cpNote ? `<div class="mr-q"><span>${esc(res.cpNote)}</span></div>` : ''}${res.left ? '<div class="mr-q"><span>Bạn rời làng giữa ván nên bị tính thua</span></div>' : ''}${res.quests && res.quests.length ? `<div class="mr-q">${res.quests.map((q) => `<span>Xong nhiệm vụ <b>${esc(q.name)}</b> +${q.xu} Xu</span>`).join('')}</div>` : ''}`;
  }
  function onRw(m) {
    rwSeen[m.room + ':' + m.round] = m.rep;
    setMe(m.me);
    const box = $('mrbox'); if (box && V && V.id === m.room && V.round === m.round) box.innerHTML = resBlock(m.rep);
  }
  /* mất mạng / lỗi chặn (chưa đủ cấp, mở ở tab khác…) */
  function netBanner() {
    let b = $('netb');
    if (!SRV) return;
    if (!b) { b = document.createElement('div'); b.id = 'netb'; b.className = 'netb'; b.setAttribute('role', 'status'); $('frame').appendChild(b); }
    b.hidden = !netDown || !!fatalWhy;
    b.textContent = 'Mất kết nối · đang nối lại…';
  }
  function fatalBox(m) {
    netBanner();
    overlay(`<div class="big-ic">${ico('moon', 4)}</div><h2>${esc(m.kicked ? 'Đang mở ở nơi khác' : 'Chưa vào được Ma Sói')}</h2><p>${esc(m.why || '')}</p>
      ${m.kicked ? '<div class="acts"><button class="btn btn-yellow" data-x="here">DÙNG Ở ĐÂY</button></div>' : `<div class="acts"><a class="btn btn-gray" href="../arcade/index.html">VỀ PHỐ TRÒ CHƠI</a></div>`}`, 0, { noOk: true });
  }
  $('ovbox').addEventListener('click', (e) => {
    const sc = e.target.closest('[data-ms-season-claim]');
    if (sc) { S.click(); claimMasoiSeasonRewardUi(sc.dataset.msSeasonClaim, sc); return; }
    if (e.target.closest('[data-x="here"]')) { closeOv(); fatalWhy = ''; net.reconnect(); return; }
    const b = e.target.closest('[data-x]'); if (!b) return;
    if (b.dataset.x === 'leave') { closeOv(); leave(); }
    if (b.dataset.x === 'again') { net.act({ a: 'again' }); closeOv(); }
    if (b.dataset.x === 'close') closeOv();
  });
  $('roleChip').addEventListener('click', () => { if (V && V.me) { S.click(); roleSheet(V.me.role); } });

  /* ================================================================ VẼ GIAO DIỆN */
  const left = () => (V ? Math.max(0, V.left - (performance.now() - recvAt)) : 0);
  const nightish = () => V && (V.phase === 'night' || V.phase === 'witch');
  function pickable(i) {
    if (!V || !V.seats[i] || !V.seats[i].alive) return false;
    const me = V.me;
    if (V.phase === 'hunter') return !!(me && me.canShoot) && i !== V.you;
    if (!me || !me.alive) return false;
    if (V.phase === 'night') return (me.targets || []).includes(i);
    if (V.phase === 'witch') return !!(me.witch && !me.witch.done && me.potions && me.potions.poison) && i !== V.you;
    if (V.phase === 'day') return i !== V.you;
    if (V.phase === 'vote') return me.vote === undefined && i !== V.you;
    return false;
  }
  function render() {
    if (!V) return;
    const me = V.me;
    $('frame').classList.toggle('night', nightish());
    $('phIc').innerHTML = ico(nightish() || V.status === 'wait' ? 'moon' : 'sun', 2);
    const PN = { night: `Đêm ${V.day}`, witch: `Đêm ${V.day}`, morning: `Sáng ngày ${V.day}`, day: `Ngày ${V.day}`, vote: 'Biểu quyết', hunter: 'Thợ Săn', verdict: 'Kết quả', end: 'Kết thúc' };
    $('phName').textContent = V.status === 'wait' ? V.name : PN[V.phase] || '';
    $('phSub').textContent = V.status === 'wait' ? (V.quick ? `${V.seats.length}/${V.cap} người · ghép nhanh, thiếu người thêm bot` : V.seats.length >= V.minPlayers ? `${V.seats.length}/${V.cap} người · đủ người, chờ chủ làng bắt đầu` : `${V.seats.length}/${V.cap} người · cần ít nhất ${V.minPlayers}`) : subText();
    $('aliveC').innerHTML = V.counts ? `<span class="chip-s cnt" title="${V.counts.all} người còn sống · ${V.counts.hidden ? `làng có ${V.counts.w} Ma Sói từ đầu ván (người chết không lật bài)` : `${V.counts.w} Ma Sói còn lại`}"><span class="cv">${ico('heart', 1)}<b>${V.counts.all}</b><small>sống</small></span><i class="cdv"></i><span class="cv red">${ico('paw', 1)}<b>${V.counts.w}</b><small>${V.counts.hidden ? 'sói/làng' : 'sói'}</small></span></span>` : (V.specCount ? `<span class="chip-s">${V.specCount} xem</span>` : '');
    // thẻ vai nhỏ trên sân khấu
    const chip = $('roleChip');
    if (me && V.status !== 'wait') {
      const k = me.role + '|' + me.alive;
      if (chip.dataset.k !== k) {
        chip.dataset.k = k;
        chip.className = 'rolechip' + (me.role === 'soi' ? ' w' : '') + (me.alive ? '' : ' d');
        chip.innerHTML = `<span class="rc-ic">${window.MsVec.art(me.role)}</span><span><small>VAI CỦA BẠN</small><span class="rc-n">${esc(roleName(me.role))}</span></span>`;
      }
      chip.hidden = false;
    } else chip.hidden = true;
    $('tip').innerHTML = tipText();
    renderLabels(); renderDock(); renderChatChrome(); drawClock(); voiceUI();
  }
  function subText() {
    return { night: 'Cả làng đi ngủ. Ma Sói thức dậy…', witch: 'Phù Thủy thức dậy pha thuốc…', morning: 'Công bố chuyện đêm qua', hunter: `${lbl(V.hunter)} đang ngắm bắn…`,
      day: 'Ai là Ma Sói? Bàn bạc đi!', vote: 'Treo cổ ai?', verdict: '', end: V.winner === 'v' ? 'Dân làng thắng' : 'Ma Sói thắng' }[V.phase] || '';
  }
  function tipText() {
    const me = V.me;
    if (V.status === 'wait') return '';
    if (false) return V.seats.length >= V.minPlayers ? (V.isHost ? 'Đủ người rồi — bấm <b>BẮT ĐẦU</b>' : 'Chờ chủ làng bắt đầu…') : `Cần thêm <b>${V.minPlayers - V.seats.length}</b> người để bắt đầu`;
    if (V.status === 'end') return V.winner === 'v' ? 'Dân làng thắng!' : 'Ma Sói thắng!';
    if (!me) return 'Bạn đang xem trận';
    if (V.phase === 'hunter') return me.canShoot ? 'Chạm 1 người để <b>bắn</b>' : '';
    if (!me.alive) return 'Bạn đã chết · vai lật khi hết ván';
    if (V.phase === 'night') return { soi: me.pick == null ? 'Chạm 1 người để <b>cắn</b>' : `Đã chọn cắn <b>${esc(lbl(me.pick))}</b>`, tientri: me.pick == null ? 'Chạm 1 người để <b>soi</b>' : `Đã soi <b>${esc(lbl(me.pick))}</b>`, baove: me.pick == null ? 'Chạm 1 người để <b>bảo vệ</b>' : `Đang giữ <b>${esc(lbl(me.pick))}</b>`, phuthuy: 'Chờ Sói ra tay rồi mới thức dậy…', thosan: 'Ngủ đi, chờ trời sáng… zzz', dan: 'Ngủ đi, chờ trời sáng… zzz' }[me.role] || '';
    if (V.phase === 'witch') return me.witch ? 'Dùng bình cứu / bình độc?' : '';
    if (V.phase === 'day') return me.role === 'soi' ? 'Giả làm dân, đổ tội người khác' : '';
    return '';
  }
  function drawClock() {
    if (!V || !V.dur || V.status !== 'play') { $('clock').textContent = ''; $('tbar').style.transform = 'scaleX(0)'; return; }
    const l = left() / 1000, s = Math.ceil(l);
    $('clock').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    $('clock').classList.toggle('low', s <= 5);
    $('tbar').style.transform = `scaleX(${Math.max(0, Math.min(1, (l * 1000) / V.dur))})`;
    if (s <= 5 && s > 0 && s !== lastTick && (V.phase === 'vote' || V.phase === 'day')) { lastTick = s; S.tick(s <= 2); }
    if (V.phase === 'vote') A.tension(1 - l * 1000 / Math.max(1, V.dur));
  }
  setInterval(() => { if (inRoom && V) { drawClock(); if (V.phase === 'day') renderSkip(); if (V.status === 'wait' && V.quick) renderDock(); } }, 500);

  /* ---------------------------------------------------------------- nhãn tên nổi trên cảnh làng */
  const nlEls = [];
  function renderLabels() {
    const box = $('labels'), n = V.seats.length;
    while (nlEls.length > n) nlEls.pop().remove();
    const me = V.me, checks = (me && me.checks) || [], victim = me && me.witch ? me.witch.victim : null;
    for (let i = 0; i < n; i++) {
      const s = V.seats[i];
      let el = nlEls[i];
      if (!el) { el = document.createElement('button'); el.type = 'button'; el.dataset.i = i; box.appendChild(el); nlEls[i] = el; }
      const pk = pickable(i), isSel = sel === i || (me && V.phase === 'night' && me.pick === i);
      const cls = ['nl'];
      if (i === V.you) cls.push('me'); if (!s.alive) cls.push('dead'); if (pk) cls.push('pick'); if (isSel) cls.push('sel');
      if (vSpeak[i]) cls.push('talk');
      const wolfMate = me && me.role === 'soi' && s.role === 'soi' && i !== V.you && V.status === 'play';
      if (wolfMate) cls.push('wolfmate');
      let st = '', bd = '';
      const ck = checks.find((c) => c.t === i);
      if (V.status === 'wait') st = s.host && !V.quick ? 'chủ làng' : '';
      else if (!s.alive) st = OUT[s.out] || 'đã chết';
      else if (ck) { st = ck.w ? 'là SÓI' : 'là dân'; cls.push(ck.w ? 'is-wolf' : 'is-good'); }
      else if (V.claims && V.claims.includes(i)) { st = 'nhận Tiên Tri'; bd += `<span class="bdg g">${ico('eye', 1)}</span>`; }
      else if (s.left) st = 'đã thoát';
      if (victim === i) { st = 'bị Sói cắn'; bd += `<span class="bdg">${ico('bite', 1)}</span>`; }
      if (me && me.wolfPicks && me.wolfPicks[i]) bd += `<span class="bdg">${ico('bite', 1)}${me.wolfPicks[i].length}</span>`;
      if (V.status === 'vote' && V.votes && V.votes[i] !== undefined) st = st || 'đã bỏ phiếu';
      if (vst && s.pid && vst.peers[s.pid] && vst.peers[s.pid].mutedByMe) bd += `<span class="bdg n">${ico('speaker-off', 1)}</span>`;
      const tok = s.role && (!s.alive || V.status === 'end' || wolfMate || V.spectating) ? `<span class="rtok ${s.role === 'soi' ? 'w' : ''}">${ico(s.role, 1)}</span>` : '';
      const dc = s.deco || null, fr = dc && dc.frame && dc.frame !== 'f_none' ? window.MsVec.frame(dc.frame) : '';
      const html = `<span class="av">${avatar(s.look, 96)}${fr ? `<span class="fr">${fr}</span>` : ''}${tok}${bd ? `<span class="bds">${bd}</span>` : ''}</span><span class="nm"><i class="nn">${i + 1}</i><span class="nt">${esc(s.name)}</span></span>${st ? `<span class="st">${esc(st)}</span>` : ''}`;
      const key = cls.join(' ') + '|' + html;
      if (el._k !== key) { el._k = key; el.className = cls.join(' '); el.innerHTML = html; el.setAttribute('aria-pressed', !!isSel); el.setAttribute('aria-label', `${lbl(i)}${s.alive ? '' : ', đã chết'}${pk ? ', chạm để chọn' : ''}`); }
      const an = scene && scene.anchor(i); if (an) { el.style.left = an.x + '%'; el.style.top = an.y + '%'; }
    }
  }

  $('labels').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) onPick(Number(b.dataset.i)); });
  function onPick(i) {
    if (!V || !V.seats[i]) return;
    if (!pickable(i)) {
      const s = V.seats[i];
      toast(!s.alive ? `${s.name} đã chết` : i === V.you && V.me ? 'Không chọn được chính mình' : V.me && V.me.role === 'soi' && V.phase === 'night' && s.role === 'soi' ? 'Không cắn đồng bọn' : 'Chưa chọn được người này lúc này');
      S.deny(); return;
    }
    if (V.phase === 'night') { net.act({ a: 'night', target: i }); S.click(); }
    else { sel = sel === i ? null : i; S.click(); scene.setSel(sel); render(); }
  }

  /* ---------------------------------------------------------------- bảng thao tác (thẻ hành động theo vai + pha) */
  const REACTS = ['👍', '😱', '🤔', '😂', '🔥', '🐺'];
  $('reactPop').innerHTML = REACTS.map((e) => `<button type="button" data-react="${e}" aria-label="Cảm xúc ${e}">${e}</button>`).join('');
  $('reactB').addEventListener('click', () => { $('reactPop').hidden = !$('reactPop').hidden; S.click(); });
  $('reactPop').addEventListener('click', (e) => { const b = e.target.closest('[data-react]'); if (b) { net.act({ a: 'react', e: b.dataset.react }); A.sfx.react(); $('reactPop').hidden = true; } });
  function renderSkip() { const b = $('dock').querySelector('.skipb .fill'); if (b && V && V.skipNeed) b.style.width = Math.min(100, ((V.skip || 0) / V.skipNeed) * 100) + '%'; }
  const head = (ic, t, sub, cls) => `<div class="act-h ${cls || ''}">${ic ? `<span class="act-ic">${ico(ic, 2)}</span>` : ''}<div><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  const tgtLine = (t, none) => (t == null ? none : `<span class="tg-av">${avatar(V.seats[t].look, 22)}</span> <b>${esc(lbl(t))}</b>`);
  function renderDock() {
    const me = V.me, t = sel;
    let h = '';
    if (V.status === 'wait' && V.quick) {
      const sLeft = Math.max(0, Math.ceil((V.autoLeft - (performance.now() - recvAt)) / 1000)), hs = V.seats.filter((x) => !x.bot).length;
      h = `${head('hourglass', 'Đang ghép làng…', `${V.seats.length}/${V.cap} người · tự bắt đầu sau <b>${sLeft}</b> giây`)}
           <div class="hint">${hs >= (V.rankedMin || 3) ? 'Đủ người thật · ván này tính Điểm Sói' : `Thiếu người sẽ thêm bot · dưới ${V.rankedMin || 3} người thật là ván luyện tập`}</div>
           ${sLeft > 4 ? '<div class="acts"><button class="btn btn-gray" data-a="quickgo">BẮT ĐẦU NGAY CÙNG BOT</button></div>' : ''}`;
    } else if (V.status === 'wait') {
      const ok = V.seats.length >= V.minPlayers, hs = V.seats.filter((x) => !x.bot).length;
      const rk = `<div class="hint">${hs >= (V.rankedMin || 3) ? `${hs} người thật · ván này tính Điểm Sói` : `${hs} người thật · cần ≥ ${V.rankedMin || 3} để tính Điểm Sói (thêm bot vẫn chơi được)`}</div>`;
      const inv = V.you >= 0 && V.seats.length < V.cap ? `<div class="inv-row">${SRV ? '<button class="btn btn-blue" data-x="invite">MỜI BẠN QUA CHAT</button>' : ''}<button class="btn btn-gray code-b" data-x="code" title="Chép / gửi mã làng">MÃ ${esc(codeOf(V.id))}</button></div>${V.private ? '<div class="hint">Làng riêng tư · không hiện ở sảnh, bạn bè vào bằng mã làng</div>' : ''}` : '';
      h = V.isHost
        ? `${head('paw', 'Chờ dân làng', `${V.seats.length}/${V.cap} người · ${ok ? 'đủ người, bắt đầu được!' : 'cần ít nhất ' + V.minPlayers}`)}${rk}
           <div class="acts"><button class="btn btn-yellow" data-a="start" ${ok ? '' : 'disabled'}>BẮT ĐẦU</button></div>
           <div class="acts mini"><button class="btn btn-gray sm" data-a="addbot">+ BOT</button><button class="btn btn-gray sm" data-a="fillbots">ĐỦ BOT</button><button class="btn btn-gray sm" data-a="kickbots">BỎ BOT</button></div>${inv}`
        : head('hourglass', 'Chờ chủ làng bắt đầu…', `${V.seats.length}/${V.cap} người trong làng`) + rk + inv;
    } else if (V.status === 'end') {
      h = `${head('crown', V.winner === 'v' ? 'Dân làng thắng!' : 'Ma Sói thắng!', 'Ván đã xong')}<div class="acts"><button class="btn btn-gray" data-x="leave">RỜI LÀNG</button>${V.isHost ? '<button class="btn btn-yellow" data-a="again">VÁN MỚI</button>' : ''}</div>`;
    } else if (!me) h = head('eye', 'Bạn đang xem trận', 'Chat với người xem và người chết · vai lật khi hết ván');
    else if (V.phase === 'hunter' && me.canShoot) {
      h = `${head('target', 'Bạn là Thợ Săn!', t == null ? 'Chạm 1 người trong làng để bắn' : `Bắn ${tgtLine(t)}?`, 'warn')}
        <div class="acts"><button class="btn btn-gray" data-a="noshoot">KHÔNG BẮN</button><button class="btn btn-red" data-a="shoot" ${t == null ? 'disabled' : ''}>BẮN${t == null ? '' : ' ' + (t + 1)}</button></div>`;
    } else if (!me.alive) h = head('skull', 'Bạn đã chết', 'Vẫn nghe voice người sống, chỉ nói với người chết. Vai lật khi hết ván', 'dead');
    else if (V.phase === 'night') {
      const R = { soi: ['bite', 'Chọn người để cắn', 'wolf'], tientri: ['eye', 'Chọn người để soi', ''], baove: ['shield', 'Chọn người để bảo vệ', ''] }[me.role];
      if (me.targets && me.targets.length && R) h = head(R[0], R[1], me.pick == null ? 'Chạm 1 người trong làng' : `Đang chọn ${tgtLine(me.pick)} · đổi ý được tới hết giờ`, R[2]) + (me.role === 'soi' ? '<div class="hint wolfh">Bầy sói thấy lựa chọn của nhau · chat + voice riêng đang mở</div>' : '');
      else h = head('moon', me.role === 'phuthuy' ? 'Phù Thủy đang chờ' : 'Cả làng đang ngủ', me.role === 'phuthuy' ? 'Sói ra tay xong bạn mới thức dậy' : 'Bạn không có chức năng ban đêm. Zzz…');
    } else if (V.phase === 'witch' && me.witch && !me.witch.done) {
      const v = me.witch.victim, P = me.potions;
      h = `${head(v == null ? 'moon' : 'bite', v == null ? 'Đêm nay Sói không cắn ai' : `Sói cắn ${esc(lbl(v))}`, P.poison ? (t == null ? 'Chạm 1 người nếu muốn đầu độc' : `Đầu độc ${tgtLine(t)}?`) : 'Bình độc đã dùng rồi', 'wolf')}
        <div class="acts">${P.save && v != null ? `<button class="btn ${witchSave ? 'btn-yellow' : 'btn-gray'} sm" data-a="wsave" aria-pressed="${witchSave}">${ico('potion-heal', 1)} ${witchSave ? '✓ ĐÃ CỨU' : 'CỨU'} ${v + 1}</button>` : ''}
          ${P.poison ? `<button class="btn btn-violet sm" data-a="wpoison" ${t == null ? 'disabled' : ''}>${ico('potion-poison', 1)} ĐỘC ${t == null ? '' : t + 1}</button>` : ''}
          <button class="btn sm" data-a="wdone">XONG</button></div>`;
    } else if (V.phase === 'day') {
      const T = t != null ? t + 1 : '?', dis = t == null ? 'disabled' : '', need = V.skipNeed || 1;
      h = `${head('chat', 'Thảo luận', t == null ? 'Chạm 1 người trong làng rồi bấm câu nói nhanh' : `Đang nói về ${tgtLine(t)}`)}
        <div class="chips">
          <button class="chip acc" data-say="accuse" ${dis}>Nghi số ${T}</button>
          <button class="chip clr" data-say="clear" ${dis}>Số ${T} là dân</button>
          <button class="chip cam" data-say="claimW" ${dis}>Tiên Tri: ${T} là SÓI</button>
          <button class="chip cam" data-say="claimV" ${dis}>Tiên Tri: ${T} là dân</button>
          <button class="chip" data-say="defend">Tui oan!</button>
        </div>
        <button class="btn btn-gray skipb" data-a="skipday" aria-pressed="${!!V.mySkip}"><span class="fill" style="width:${Math.min(100, ((V.skip || 0) / need) * 100)}%"></span><span class="sk">${ico('vote', 1)} ${V.mySkip ? '✓ ' : ''}ĐI BỎ PHIẾU · ${V.skip || 0}/${need}</span></button>`;
    } else if (V.phase === 'vote') {
      if (me.vote !== undefined) h = head('vote', 'Đã bỏ phiếu', me.vote === 'skip' ? 'Bạn chọn bỏ qua · chờ mọi người' : `Bạn chọn treo ${tgtLine(me.vote)} · chờ mọi người`);
      else h = `${head('rope', 'Biểu quyết', t == null ? 'Chạm 1 người để treo cổ' : `Treo cổ ${tgtLine(t)}?`, 'warn')}
        <div class="acts"><button class="btn btn-gray" data-a="vskip">BỎ QUA</button><button class="btn btn-red" data-a="vote" ${t == null ? 'disabled' : ''}>TREO CỔ${t == null ? '' : ' ' + (t + 1)}</button></div>`;
    } else if (V.phase === 'morning') h = head('sun', 'Trời sáng', 'Công bố chuyện xảy ra đêm qua');
    else if (V.phase === 'verdict') h = head('rope', 'Kết quả biểu quyết', '');
    else h = head('moon', V.phase === 'witch' ? 'Phù Thủy đang pha thuốc…' : '…', '');
    if ($('dock').dataset.h !== h) { $('dock').innerHTML = h; $('dock').dataset.h = h; }
  }
  $('dock').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !V) return;
    const a = b.dataset.a, x = b.dataset.x;
    if (x === 'tab') openTab();
    if (x === 'leave') leave();
    if (x === 'invite') inviteChat(b);
    if (x === 'code') shareCode();
    if (a === 'addbot' || a === 'fillbots' || a === 'kickbots' || a === 'start' || a === 'again' || a === 'skipday' || a === 'quickgo') net.act({ a });
    if (a === 'shoot' && sel != null) net.act({ a: 'shoot', target: sel });
    if (a === 'noshoot') net.act({ a: 'shoot', target: null });
    if (a === 'wsave') { witchSave = !witchSave; if (witchSave && V.me.witch) scene.fx('potion', { seat: V.me.witch.victim, kind: 'heal' }); render(); }
    if (a === 'wpoison' && sel != null) { scene.fx('potion', { seat: sel, kind: 'poison' }); net.act({ a: 'witch', save: witchSave, poison: sel }); }
    if (a === 'wdone') net.act({ a: 'witch', save: witchSave, poison: null });
    if (a === 'vote' && sel != null) net.act({ a: 'vote', target: sel });
    if (a === 'vskip') net.act({ a: 'vote', target: 'skip' });
    const k = b.dataset.say;
    if (k) {
      const T = sel == null ? '' : lbl(sel);
      const txt = { accuse: `Tui nghi ${T} lắm`, clear: `${T} là dân, tui tin`, claimW: `Tui là TIÊN TRI! Soi ${T}: là SÓI!`, claimV: `Tui là Tiên Tri, ${T} là dân lành`, defend: 'Oan quá, tui dân lành mà!' }[k];
      sendSay(txt, k.startsWith('claim') ? 'claim' : k, k === 'defend' ? null : sel, k === 'claimW');
    }
    if (a || k) S.click();
  });
  function openTab() {
    if (S && S.embedded) {
      if (inRoom && V && V.status === 'wait' && V.isHost) {
        net.act({ a: 'addbot' });
        toast('Đã thêm 1 Bot vào làng');
      } else {
        toast('Bạn bè ở thiết bị khác chỉ cần mở Ma Sói trong game là thấy làng của bạn!');
      }
      return;
    }
    window.open(location.pathname + '?t=' + Date.now() + (fast ? '&fast=1' : ''), '_blank');
  }

  /* ================================================================ CHAT */
  function sendSay(text, kind, target, w) {
    const now = performance.now();
    if (now - lastSend < 900) { toast('Từ từ thôi, nói chậm lại chút'); return; }
    lastSend = now;
    net.act({ a: 'say', text, kind: kind || null, target: target == null ? null : target, w: !!w });
  }
  $('sayf').addEventListener('submit', (e) => {
    e.preventDefault();
    const i = $('sayi'), v = i.value.trim(); if (!v || !V || i.disabled) return;
    i.value = '';
    const ev = M.parseChat({ n: V.seats.length }, V.you, v);   // hiểu "nghi 3", "tui là tiên tri 2 là sói"
    sendSay(v, ev.kind === 'chat' ? null : ev.kind, ev.t, ev.w);
    if (document.activeElement !== i) i.focus();
  });
  function tabsFor() {
    const t = [{ k: 'all', n: 'LÀNG' }];
    if (!V) return t;
    const me = V.me, see = V.spectating || V.status === 'end' || (me && !me.alive);
    if (V.status === 'play' && me && me.role === 'soi') t.push({ k: 'wolf', n: 'SÓI', c: 'wolf' });   // chỉ Sói (người chết / khán giả không xem kênh Sói)
    if (V.status === 'play' && see) t.push({ k: 'dead', n: 'NGHĨA ĐỊA', c: 'dead' });
    return t;
  }
  function renderChatChrome() {
    const ts = tabsFor(); if (!ts.some((x) => x.k === tab)) tab = 'all';
    const vOn = V && V.voice && !V.spectating && MV && MV.supported && MV.supported();
    const peers = vst ? Object.values(vst.peers).filter((p) => p.state === 'connected').length : 0;
    const vc = vOn ? `<button type="button" class="vchip ${vst && vst.mic === 'on' ? (vst.muted ? '' : 'live') : 'off'}" id="vchip" aria-label="Cài đặt voice">${ico(vst && vst.mic === 'on' && !vst.muted ? 'mic' : 'mic-off', 1)}VOICE${vst && vst.mic === 'on' ? ` · ${peers}` : ''}</button>` : (V && V.voice === false ? '<span class="vchip off" title="Làng này tắt voice">KHÔNG VOICE</span>' : '');
    const h = ts.map((x) => `<button class="ctab ${x.c || ''}" role="tab" data-tab="${x.k}" aria-selected="${tab === x.k}">${x.n}${unread[x.k] && tab !== x.k ? `<span class="dot">${Math.min(9, unread[x.k])}</span>` : ''}</button>`).join('') + vc;
    if ($('ctabs').dataset.h !== h) { $('ctabs').innerHTML = h; $('ctabs').dataset.h = h; }
    // ô nhập: khoá khi đêm mà không phải Sói; đổi gợi ý theo kênh gửi
    const i = $('sayi'), me = V && V.me;
    let ph = 'Nói với cả làng…', dis = false;
    if (!V) dis = true;
    else if (V.spectating) { ph = 'Chat với người xem / người chết…'; }
    else if (me && !me.alive) ph = 'Nói với hội người chết…';
    else if (nightish() && V.status === 'play') { if (me && me.role === 'soi') ph = 'Thì thầm với bầy sói…'; else { ph = 'Đêm rồi — im lặng nào 🤫'; dis = true; } }
    if (i.placeholder !== ph) i.placeholder = ph;
    if (i.disabled !== dis) i.disabled = dis;
    $('sayGo').disabled = dis;
  }
  $('ctabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) { tab = b.dataset.tab; tabUser = 1; unread[tab] = 0; S.tab && S.tab(); renderChatBody(); renderChatChrome(); return; }
    if (e.target.closest('#vchip')) openVoiceSheet();
  });
  const inTab = (c) => (tab === 'all' ? (c.ch === 'all' || c.ch === 'sys' || c.ch === 'priv') : tab === 'wolf' ? c.ch === 'wolf' : c.ch === 'dead');
  function msgHTML(c) {
    const seat = c.from != null ? V.seats[c.from] : null, name = seat ? seat.name : c.name || '';
    if (c.ch === 'sys') {
      const t = c.text;
      if (/^(Đêm|Ngày) \d+ ·/.test(t)) { const nt = t[0] === 'Đ'; return `<div class="msg sep ${nt ? 'night' : 'day'}"><i></i><span>${ico(nt ? 'moon' : 'sun', 1)}${esc(t)}</span><i></i></div>`; }
      if (/^Biểu quyết!/.test(t)) return `<div class="msg sep vote"><i></i><span>${ico('vote', 1)}${esc(t.split('!')[0])}</span><i></i></div>`;
      if (/THẮNG!$/.test(t)) return `<div class="msg sep win"><i></i><span>${ico('crown', 1)}${esc(t)}</span><i></i></div>`;
      if (/bị Sói cắn|trúng độc|bị bắn|bị treo cổ|đã chết/.test(t) && !/không ai/.test(t)) return `<div class="msg sys bad"><span>${ico('skull', 1)}${esc(t)}</span></div>`;
      if (/bình yên|không ai bị treo/.test(t)) return `<div class="msg sys good"><span>${esc(t)}</span></div>`;
      return `<div class="msg sys"><span>${esc(t)}</span></div>`;
    }
    if (c.ch === 'priv') return `<div class="msg priv">${ico('eye', 1)} <span>${esc(c.text)}</span></div>`;
    const k = c.kind === 'claim' ? ' claim' : c.kind === 'accuse' ? ' acc' : c.kind === 'vote' ? ' vote' : '';
    const av = seat ? `<span class="mav">${avatar(seat.look, 32)}</span>` : '<span class="mav"></span>';
    return `<div class="msg ch-${c.ch}${k}${c.from === V.you ? ' me' : ''}">${av}<div class="bub"><span class="who">${c.from != null ? c.from + 1 + '. ' : ''}${esc(name)}</span><span class="tx">${esc(c.text)}</span></div></div>`;
  }
  function renderChatBody() { const box = $('chat'); box.innerHTML = msgs.filter(inTab).slice(-120).map(msgHTML).join(''); box.scrollTop = box.scrollHeight; }
  function post(c) {
    msgs.push(c); if (msgs.length > 300) msgs.shift();
    if (c.from != null && scene && (c.ch === 'all' || c.ch === 'wolf')) scene.say(c.from);
    if (!inTab(c)) { if (c.ch === 'wolf' || c.ch === 'dead') { unread[c.ch]++; if (c.from !== V.you) A.sfx.chat(); } return; }
    const box = $('chat'), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    box.insertAdjacentHTML('beforeend', msgHTML(c));
    while (box.childElementCount > 150) box.firstChild.remove();
    if (stick) box.scrollTop = box.scrollHeight;
  }
  const origRender = renderChatBody;
  let tabShown = 'all';
  setInterval(() => { if (tab !== tabShown) { tabShown = tab; origRender(); } }, 150);

  /* ================================================================ VOICE */
  const vSpeak = {};
  function seatOfPid(pid) { return V ? V.seats.findIndex((s) => s.pid === pid) : -1; }
  function iAmOut() { return !!(V && (V.spectating || (V.me && !V.me.alive))); }
  /* Luật nói/nghe theo pha (xem docs trong lobby): đêm chỉ Sói thì thầm; người chết nghe tất cả, chỉ nói với người chết */
  function vSend(pid) {
    const j = seatOfPid(pid), p = V && V.seats[j]; if (!p) return false;
    if (V.status !== 'play') return true;
    if (iAmOut()) return !p.alive;
    if (nightish()) return V.me.role === 'soi' && p.role === 'soi' && p.alive;   // đêm: Sói chỉ thì thầm với Sói còn sống (trước đây gửi cả cho người chết → nghĩa địa nghe lén bầy Sói)
    return true;
  }
  function vHear(pid) {
    const j = seatOfPid(pid), p = V && V.seats[j]; if (!p) return false;
    if (V.status !== 'play') return true;
    if (iAmOut()) return true;
    if (nightish()) return V.me.role === 'soi' && p.role === 'soi' && p.alive;
    return p.alive;
  }
  function voiceRule() {
    if (!V || V.status !== 'play') return 'Chưa vào ván: ai cũng nói chuyện được với nhau.';
    if (iAmOut()) return nightish() ? 'Bạn đã chết: đêm chỉ nói chuyện với người chết.' : 'Bạn đã chết: nghe làng bàn luận, chỉ nói được với người chết.';
    if (nightish()) return V.me.role === 'soi' ? 'Đêm: chỉ bầy Sói nghe thấy nhau. Dân làng đang ngủ.' : 'Đêm: cả làng im lặng, bạn không nghe và không nói được.';
    return 'Ban ngày: người còn sống nói chuyện với nhau.';
  }
  /* máy chủ ICE (STUN + TURN nếu có) lấy 1 lần từ /api/masoi/ice; chưa có thì voice.js dùng STUN mặc định */
  let iceList = null;
  if (SRV) fetch('/api/masoi/ice', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.iceServers) iceList = j.iceServers; }, () => {});
  function ensureVoice() {
    if (voice || !MV || !MV.supported || !MV.supported() || !V || !V.voice || V.spectating) return;
    voice = MV.create({ net, onEvent: onVoiceEvent, iceServers: iceList || undefined });
    voice.setPolicy({ send: vSend, hear: vHear });
    vst = voice.getState();
  }
  function killVoice() { if (voice) { voice.destroy(); voice = null; } vst = null; peersKey = ''; policyKey = ''; Object.keys(vSpeak).forEach((k) => delete vSpeak[k]); vlevel = {}; }
  function syncVoice(force) {
    if (!V || !V.voice) { if (voice) killVoice(); return; }
    ensureVoice(); if (!voice) return;
    const ids = V.seats.filter((s) => s.pid && s.pid !== V.myPid && !s.left).map((s) => s.pid).sort();
    const key = ids.join(',');
    const pKey = `${V.status}|${V.phase}|${V.you}|${V.me ? V.me.alive : ''}|${V.me ? V.me.role : ''}|${V.spectating ? 1 : 0}|${V.seats.map((s) => (s.alive ? '1' : '0')).join('')}`;
    const peersChanged = key !== peersKey;
    if (peersChanged) { peersKey = key; voice.setPeers(ids); }
    if (force || peersChanged || pKey !== policyKey) { policyKey = pKey; voice.refresh(); }
  }
  function onVoiceEvent(ev) {
    if (!V) return;
    if (ev.type === 'speaking') {
      const seat = ev.id === 'self' ? V.you : seatOfPid(ev.id);
      vlevel[ev.id] = ev.speaking ? ev.level : 0;
      if (seat >= 0) { vSpeak[seat] = ev.speaking; if (scene) scene.speak(seat, ev.speaking ? Math.max(0.2, ev.level) : 0); const rc = $('labels').querySelector(`[data-i="${seat}"]`); if (rc) rc.classList.toggle('talk', !!ev.speaking); }
      if (ev.id === 'self') { const mb = $('micb'); if (mb) mb.classList.toggle('speaking', !!ev.speaking); }
      const m = document.querySelector(`.meter[data-p="${ev.id}"] i`); if (m) m.style.width = Math.round((ev.speaking ? ev.level : 0) * 100) + '%';
    } else if (ev.type === 'state') { vst = ev.state; voiceUI(); renderChatChrome(); if (sheetRender) sheetRender(); }
    else if (ev.type === 'error') {
      const t = { denied: 'Bạn đã chặn micro cho trang này — bấm biểu tượng ổ khoá cạnh địa chỉ web → Micro → Cho phép, rồi bấm mic lại',
        blocked: 'Trang đang không được phép dùng micro (chưa từng hỏi bạn). Tải lại trang thử; nếu vẫn vậy, chat chữ vẫn chơi được',
        inapp: 'Trình duyệt trong Zalo/Facebook không cho dùng micro — mở bằng Chrome hoặc Safari để nói chuyện',
        busy: 'Micro đang bị ứng dụng khác dùng (gọi điện, ghi âm…) — tắt ứng dụng đó rồi thử lại', nodevice: 'Không tìm thấy micro', insecure: 'Voice cần trang https (hoặc localhost)', unsupported: 'Trình duyệt chưa hỗ trợ voice', 'peer-failed': 'Có người không nối được voice (mạng chặn?)' }[ev.reason];
      if (t) toast(t);
    }
  }
  function voiceUI() {
    const b = $('micb'); if (!b) return;
    const on = V && V.voice && !V.spectating && MV && MV.supported && MV.supported();
    b.hidden = !on;
    if (!on) return;
    const st = vst || {};
    const state = st.mic === 'on' ? (st.muted ? 'muted' : st.ptt ? 'ptt' : 'on') : ['denied', 'blocked', 'inapp', 'insecure', 'nodevice', 'unsupported'].includes(st.mic) ? 'denied' : 'off';
    b.className = 'micb ' + (state === 'off' ? '' : state) + (b.classList.contains('speaking') ? ' speaking' : '') + (pttHeld ? ' hold' : '');
    const icn = state === 'on' || state === 'ptt' ? 'mic' : 'mic-off';
    const k = icn + state; if (b.dataset.k !== k) { b.dataset.k = k; $('micIc').innerHTML = ico(icn, 2); }
    b.setAttribute('aria-label', state === 'off' ? 'Bật mic' : state === 'muted' ? 'Bỏ tắt mic' : state === 'ptt' ? 'Giữ để nói' : state === 'denied' ? 'Mic không dùng được' : 'Tắt mic');
  }
  let pttHeld = false;
  $('micb').addEventListener('pointerdown', (e) => {
    if (voice && vst && vst.mic === 'on' && vst.ptt) { pttHeld = true; voice.pttDown(); voiceUI(); e.preventDefault(); $('micb').setPointerCapture && $('micb').setPointerCapture(e.pointerId); }
  });
  const pttEnd = () => { if (pttHeld) { pttHeld = false; if (voice) voice.pttUp(); voiceUI(); } };
  $('micb').addEventListener('pointerup', pttEnd); $('micb').addEventListener('pointercancel', pttEnd);
  $('micb').addEventListener('click', async () => {
    ensureVoice();
    if (!voice) return;
    vst = voice.getState();
    if (vst && vst.mic === 'on' && vst.ptt) return;
    S.click();
    if (!vst || vst.mic !== 'on') {
      const r = await voice.enableMic();
      if (r && r.ok) {
        if (voice.getState().muted) voice.setMuted(false);
        toast(voiceRule());
        syncVoice(true);
      }
    } else {
      voice.setMuted(!vst.muted);
    }
    if (!voice) return;
    vst = voice.getState(); voiceUI(); renderChatChrome();
  });
  function openVoiceSheet() {
    ensureVoice();
    if (!voice) return;
    const draw = () => {
      if (!voice || !V) return;
      const st = voice.getState(); vst = st;
      const peers = V.seats.map((s, i) => ({ s, i })).filter((x) => x.s.pid && x.s.pid !== V.myPid && !x.s.left);
      sheet(`<h3>${ico('mic', 2)} Voice chat<button class="x" aria-label="Đóng">×</button></h3>
        <p class="note"><b style="color:var(--gold)">${esc(voiceRule())}</b></p>
        <div class="row"><div class="grow"><b>Micro</b><small>${st.mic === 'on' ? (st.muted ? 'Đang tắt tiếng' : 'Đang bật') : st.mic === 'denied' ? 'Bạn đã chặn — ổ khoá cạnh địa chỉ web → Micro → Cho phép' : st.mic === 'blocked' ? 'Trang chưa được phép dùng micro — tải lại trang' : st.mic === 'inapp' ? 'Mở bằng Chrome/Safari (Zalo/Facebook chặn micro)' : st.mic === 'busy' ? 'Micro đang bị ứng dụng khác dùng' : st.mic === 'insecure' ? 'Cần trang https' : st.mic === 'nodevice' ? 'Không có micro' : 'Chưa bật'}</small></div>
          <button class="btn sm ${st.mic === 'on' && !st.muted ? 'btn-green' : 'btn-yellow'}" data-v="mic">${st.mic !== 'on' ? 'BẬT MIC' : st.muted ? 'BỎ TẮT' : 'TẮT TIẾNG'}</button></div>
        <div class="row"><div class="grow"><b>Nhấn giữ để nói (PTT)</b><small>Chỉ truyền tiếng khi giữ nút mic. Hợp khi ồn hoặc đang ở chỗ đông người.</small></div>
          <button class="btn sm ${st.ptt ? 'btn-yellow' : 'btn-gray'}" data-v="ptt" aria-pressed="${st.ptt}">${st.ptt ? 'ĐANG BẬT' : 'TẮT'}</button></div>
        <div class="row"><div class="grow"><b>Loa</b><small>Tắt để không nghe ai (chat chữ vẫn chạy)</small></div>
          <button class="btn sm ${st.speaker ? 'btn-gray' : 'btn-red'}" data-v="spk" aria-pressed="${st.speaker}">${ico(st.speaker ? 'speaker' : 'speaker-off', 1)} ${st.speaker ? 'ĐANG NGHE' : 'ĐÃ TẮT'}</button></div>
        <div class="sec" style="margin:8px 0 2px"><span class="ribbon">NGƯỜI TRONG LÀNG</span></div>
        ${peers.length ? peers.map((x) => { const p = st.peers[x.s.pid] || {}; return `<div class="row"><div class="grow"><b>${x.i + 1}. ${esc(x.s.name)}</b><small>${p.state === 'connected' ? (p.heard === false ? 'đang không nghe được lúc này (theo luật pha)' : 'đã nối voice') : p.state === 'failed' ? 'nối không được' : 'đang nối…'}</small></div>
          <span class="meter" data-p="${x.s.pid}"><i style="width:${Math.round((vlevel[x.s.pid] || 0) * 100)}%"></i></span>
          <button class="btn sm ${p.mutedByMe ? 'btn-red' : 'btn-gray'}" data-v="pm" data-id="${x.s.pid}" aria-pressed="${!!p.mutedByMe}">${ico(p.mutedByMe ? 'speaker-off' : 'speaker', 1)}</button></div>`; }).join('') : '<p class="note">Chưa có người chơi thật nào khác trong làng.</p>'}
        <p class="note">Voice truyền trực tiếp giữa các máy (WebRTC). Mạng công ty / 4G chặt có thể chặn kết nối — khi đó dùng chat chữ.</p>`);
      sheetRender = draw;
    };
    draw();
  }
  $('sheet').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    ensureVoice(); if (!voice) return;
    vst = voice.getState();
    const v = b.dataset.v; S.click();
    if (v === 'mic') {
      if (!vst || vst.mic !== 'on') {
        const r = await voice.enableMic();
        if (r && r.ok) {
          if (voice.getState().muted) voice.setMuted(false);
          syncVoice(true);
        }
      } else {
        voice.setMuted(!vst.muted);
      }
    }
    if (v === 'ptt') voice.setPtt(!vst.ptt);
    if (v === 'spk') voice.setSpeaker(!vst.speaker);
    if (v === 'pm') voice.setPeerMuted(b.dataset.id, !(vst.peers[b.dataset.id] || {}).mutedByMe);
    if (!voice) return;
    vst = voice.getState(); voiceUI(); renderChatChrome(); renderLabels(); if (sheetRender) sheetRender();
  });

  /* ================================================================ TOOLBAR */
  if ($('dTab')) $('dTab').hidden = true;
  if ($('dFast')) $('dFast').hidden = true;
  const dt = document.querySelector('.demobar b'); if (dt) dt.textContent = 'Ma Sói';
  const mb = $('dMute');
  const syncMute = () => { mb.setAttribute('aria-pressed', S.mute); mb.textContent = S.mute ? 'Bật tiếng' : 'Tắt tiếng'; };
  mb.onclick = () => { S.setMute(!S.mute); syncMute(); };
  syncMute();
  if (!SRV && !net.online()) toast('Mất kết nối mạng, thử tải lại trang');
  renderLobby();
  window.__ms = () => ({ V, net, scene, voice, showNews, showRole });
})();
