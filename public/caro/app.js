/* Cờ Caro – giao diện (docs/UI_REDESIGN.md + docs/META_DESIGN.md).
   Người thật đấu nhau qua ArcadeNet (BroadcastChannel giữa tab khi chưa có máy chủ). "Bot test" chỉ để thử một mình.
   Hồ sơ/ELO/đồ trang trí ở CaroMeta (demo lưu máy; máy chủ sẽ là nguồn thật). */
(function () {
  'use strict';
  const P = window.Px, S = window.Sfx, MT = window.CaroMeta, FX = window.Vfx;
  const COS = window.CaroCos || null, ROOMS = window.CaroRooms || null;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buzz = (p) => { try { if (!reduce && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* */ } };
  if (COS && COS.injectCSS) COS.injectCSS();
  const center = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  /* xu/coupon bay về ví trên thanh hồ sơ, số trong ví nhảy theo từng đồng */
  function flyCoins(from, kind, amount) {
    const to = document.querySelector(kind === 'xu' ? '#prof .coin.xu' : '#prof .coin:not(.xu)'); if (!from || !to || !amount) return;
    const n = Math.max(3, Math.min(12, Math.round(Math.log2(amount + 1) * 1.4)));
    FX.coins(from, to, { n, color: kind === 'xu' ? '#ffcf33' : '#7fe0d0', onEach: (i) => { S.coin(i); if (to.animate && !reduce) to.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 140, easing: 'steps(3)' }); } });
  }
  function celebrate(big) { FX.confetti({ n: big ? 140 : 70 }); }

  const net = window.ArcadeNet.Net({ create: window.CaroRoom.create }, 'arcade-caro');
  const prof = () => MT.P;
  net.self.name = prof().name; net.self.look = prof().look;
  /* Danh tính = chủ quán trong Tiệm Nét Cỏ: game chủ gửi qua cầu nối (host-bridge, type 'identity');
     cùng tên miền với game thì đọc thẳng save (playerName + bag.outfit.av). Không cho chọn lại ở đây. */
  let hostAdmin = false;
  function isAdminUser() {
    try {
      const br = (window.parent && window.parent !== window && window.parent.__TTC_ARCADE_BRIDGE) || window.__TTC_ARCADE_BRIDGE;
      if (br && typeof br.getIdentity === 'function') {
        const id = br.getIdentity();
        if (id && typeof id.isAdmin === 'boolean') return id.isAdmin;
      }
    } catch (e) { /* */ }
    return !!hostAdmin;
  }
  function syncAdminDemo() {
    const adm = isAdminUser();
    document.body.classList.toggle('admin-demo', adm);
    if (!adm) {
      document.body.classList.remove('demo');
      const db = $('demoBtn');
      if (db) db.setAttribute('aria-expanded', 'false');
      if (prof().demoAll) MT.demoAll(false);
    }
    const dAllBtn = $('dAll');
    if (dAllBtn) dAllBtn.setAttribute('aria-pressed', String(!!prof().demoAll));
  }
  function applyIdentity(name, av, isAdmin) {
    if (typeof isAdmin === 'boolean') hostAdmin = isAdmin;
    const changed = MT.setIdentity(name, av);
    if (changed) net.self.name = prof().name;
    syncAdminDemo();
    setTimeout(() => {
      syncAdminDemo();
      if (view === 'home' && changed) renderHome();
      if (view === 'match') ensureBotBtn();
    }, 0);
  }
  try {
    const br = (window.parent && window.parent !== window && window.parent.__TTC_ARCADE_BRIDGE) || window.__TTC_ARCADE_BRIDGE;
    if (br && typeof br.getIdentity === 'function') {
      const id = br.getIdentity();
      if (id) applyIdentity(id.name, id.av || null, !!id.isAdmin);
    } else {
      const raw = localStorage.getItem('netco_save_v1');
      if (raw && raw.charAt(0) === '{') { const g = JSON.parse(raw), o = g.bag && g.bag.outfit; applyIdentity(g.playerName, o && !o.off ? o.av : null, false); }
    }
  } catch (e) { /* không có save game / khác tên miền */ }
  let hostHidden = false, lobbyPauseTimer = 0, lobbyIdleSlept = false, lastUserActAt = Date.now();
  const LOBBY_GRACE_MS = 3000, IDLE_SLEEP_MS = 120000;
  addEventListener('message', (e) => {
    const m = e.data;
    if (!m || m.src !== 'netco-host' || e.source !== parent) return;
    if (m.type === 'identity') applyIdentity(m.name, m.av, !!m.isAdmin);
    else if (m.type === 'vis') {
      hostHidden = !!m.hidden;
      if (!hostHidden) { lastUserActAt = Date.now(); lobbyIdleSlept = false; }
      syncNetLobbyActivity();
      if (!hostHidden && !document.hidden && view === 'home' && tab === 'play') refreshTables();
    }
  });
  if (S.embedded) S.tell('who');
  /* ---------- MÁY CHỦ THẬT (arcade/net-ws.js): máy chủ giữ hồ sơ + chấm kết quả; client hiển thị, thao tác gửi rpc ---------- */
  const SRV = !!net.server;
  const srv = { rw: {}, shown: {}, boards: { elo: [], cup: [] }, boardAt: { elo: 0, cup: 0 }, ok: true };
  if (SRV) {
    document.body.classList.add('srv');
    ['equip', 'buy', 'claimQuest', 'claimWeekly', 'buyChest', 'claimPass'].forEach((op) => {
      const f = MT[op];
      MT[op] = (...a) => { const r = f(...a); if (r && r.ok !== false) net.rpc('meta', { op, args: a }).then((x) => { if (x && x.me) { MT.load(x.me); if (view === 'home') renderHome(); } }, (x) => { toast((x && x.why) || 'Chưa lưu được, thử lại'); net.rpc('board', { kind: 'cup' }).catch(() => {}); }); return r; };
    });
    MT.record = () => null;   // máy chủ chấm
    MT.board = () => srv.boards.elo.map((r) => Object.assign({ look: 1 }, r));
    MT.cupBoard = () => srv.boards.cup.map((r) => Object.assign({ look: 1 }, r));
  }
  function loadBoards(force) {
    if (!SRV) return;
    ['elo', 'cup'].forEach((k) => {
      if (!force && Date.now() - srv.boardAt[k] < 15000) return; srv.boardAt[k] = Date.now();
      net.rpc('board', { kind: k }).then((x) => { srv.boards[k] = x.rows || []; if (view === 'home' && tab === 'rank') renderHome(); }, () => { srv.boardAt[k] = 0; });
    });
  }
  function refreshLocalBoard(force) {
    if (SRV) return;
    try {
      const br = (window.parent && window.parent !== window && window.parent.__TTC_ARCADE_BRIDGE) || window.__TTC_ARCADE_BRIDGE;
      if (br && typeof br.refreshLeaderboard === 'function') {
        br.refreshLeaderboard('caro', !!force).catch(() => {});
      }
    } catch (e) { /* */ }
  }
  const extra = () => { const p = prof(); return { av: p.av, elo: p.elo, frame: p.eq.frame, title: p.eq.title, board: p.eq.board, room: p.eq.room, games: p.games }; };

  /* ------------------------------------------------------------ đồ hoạ trang trí (dùng bộ của hoạ sĩ nếu có) */
  const RC = { common: 'var(--r-common)', rare: 'var(--r-rare)', epic: 'var(--r-epic)', legendary: 'var(--r-legendary)', unique: 'var(--r-unique)' };
  const RN = { common: 'Thường', rare: 'Hiếm', epic: 'Sử thi', legendary: 'Huyền thoại', unique: 'Độc nhất' };
  const ava0 = (frame, look, scale, o) => (COS ? COS.avatar(frame || 'f_none', look, scale, o || {}) : `<span class="ava" style="display:inline-block;border:2px solid #000;background:#1e3a4a">${P.guest(look, { scale })}</span>`);
  const ava = (frame, look, scale, o) => { const m = /^f_tuan@(\d+)$/.exec(frame || ''); return m ? ava0('f_tuan', look, scale, Object.assign({}, o, { week: +m[1] })) : ava0(frame, look, scale, o); };
  const badge = (tier, scale) => (COS ? COS.badge(tier.id, tier.div, scale || 1) : P.icon('cup', scale || 1));
  const rankChip = (elo, scale) => { const t = MT.tierOf(elo); return `<span class="rank-chip">${badge(t, scale || 1)}${esc(t.label)}</span>`; };
  const ribbon = (id) => { if (!id) return ''; const known = COS && COS.TITLES && COS.TITLES.some((x) => x.id === id); if (COS && COS.ribbon && known) return COS.ribbon(id); const dt = MT.TITLES.find((x) => x.id === id); if (dt) return `<span class="dyn-ribbon ${/^t_w\d+_1$/.test(id) ? 'gold' : /^t_w/.test(id) ? 'silver' : ''}">${esc(dt.name)}</span>`; const t = MT.TITLES.find((x) => x.id === id); return t ? `<span class="tag gold">${esc(t.name)}</span>` : ''; };

  /* ------------------------------------------------------------ phông phòng */
  let bgCtl = null;
  function setRoomBg(id) {
    if (ROOMS && ROOMS.mount) { if (bgCtl) bgCtl.set(id); else bgCtl = ROOMS.mount($('bg'), id); return; }
    if (!bgCtl && window.CafeScene) { const sc = window.CafeScene($('bg')); sc.set({ time: 'night', seats: Array.from({ length: 8 }, (_, i) => ({ look: 7919 * (i + 3), state: 'idle' })) }); bgCtl = { set() {} }; }
  }
  setRoomBg(prof().eq.room);

  /* ================================================================ SẢNH */
  let tab = 'play', bagCat = 'frame', bagSel = null, view = 'home';
  /* icon vector HD (gradient + viền) cho thanh tab và trạng thái trống */
  const SVGI = {
    play: '<path d="M6 26 22 10M10 6l4 0 12 12 0 4M26 26 10 10M22 6l-4 0-12 12 0 4" stroke="#2a1c1c" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M6 26 22 10M26 26 10 10" stroke="url(#gs)" stroke-width="3" stroke-linecap="round"/><circle cx="7" cy="25" r="3" fill="#ffcf33" stroke="#2a1c1c" stroke-width="1.5"/><circle cx="25" cy="25" r="3" fill="#ffcf33" stroke="#2a1c1c" stroke-width="1.5"/>',
    rank: '<path d="M9 5h14v6a7 7 0 0 1-14 0z" fill="url(#gg)" stroke="#2a1c1c" stroke-width="1.6"/><path d="M9 7H5a4 4 0 0 0 4 6M23 7h4a4 4 0 0 1-4 6" fill="none" stroke="#2a1c1c" stroke-width="1.6"/><rect x="14" y="17" width="4" height="5" fill="#e0a000" stroke="#2a1c1c" stroke-width="1.4"/><rect x="10" y="22" width="12" height="5" rx="1.5" fill="url(#gg)" stroke="#2a1c1c" stroke-width="1.6"/><path d="M12 8h3v4" stroke="#fff8c0" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    bag: '<rect x="5" y="11" width="22" height="16" rx="3" fill="url(#gb)" stroke="#2a1c1c" stroke-width="1.6"/><path d="M5 16h22" stroke="#2a1c1c" stroke-width="1.6"/><path d="M11 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#2a1c1c" stroke-width="1.8"/><rect x="13" y="14" width="6" height="5" rx="1.2" fill="#ffcf33" stroke="#2a1c1c" stroke-width="1.4"/>',
    me: '<circle cx="16" cy="11" r="6" fill="url(#gk)" stroke="#2a1c1c" stroke-width="1.6"/><path d="M5 28a11 9 0 0 1 22 0z" fill="url(#gv)" stroke="#2a1c1c" stroke-width="1.6"/><path d="M11 9a5 4 0 0 1 10 0" stroke="#4b2e1f" stroke-width="3" fill="none"/>',
  };
  const DEFS = '<defs><linearGradient id="gs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f5f8"/><stop offset="1" stop-color="#8a94a4"/></linearGradient><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#ffcf33"/><stop offset="1" stop-color="#c88a00"/></linearGradient><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c48a52"/><stop offset="1" stop-color="#6b4528"/></linearGradient><linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2c4"/><stop offset="1" stop-color="#f2b98a"/></linearGradient><linearGradient id="gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ab6ff"/><stop offset="1" stop-color="#2f6fc4"/></linearGradient></defs>';
  const RWD = window.CaroRewards;
  const xuI = (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true">${DEFS}<circle cx="16" cy="16" r="13" fill="url(#gg)" stroke="#2a1c1c" stroke-width="1.6"/><circle cx="16" cy="16" r="9.5" fill="none" stroke="#c88a00" stroke-width="1.4"/><path d="M12 12l8 8M20 12l-8 8" stroke="#7a4a00" stroke-width="2.6" stroke-linecap="round"/><path d="M9 11a8 8 0 0 1 5-4" stroke="#fff8c0" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
  // 14/11: dùng đúng vé Coupon của quán (HUD #hud-coupon) — trước là vé hồng chữ C, khác icon trong game
  const cpI = (sz) => `<svg width="${sz}" height="${Math.round(sz * 0.75)}" viewBox="0 0 16 12" aria-hidden="true" shape-rendering="crispEdges"><path fill="#16504a" d="M1 1h14v3h-1v4h1v3H1V8h1V4H1z"/><path fill="#7fe0d0" d="M2 2h12v2h-1v4h1v2H2V8h1V4H2z"/><path fill="#16504a" d="M5 2h1v8H5z" opacity=".45"/><path fill="#ffe066" d="M8 4h4v4H8z"/></svg>`;
  function chestI(tier, sz, open) {
    const col = (RWD.CHESTS[tier] || RWD.CHESTS.go).color;
    return `<svg width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true">${DEFS}
      <ellipse cx="16" cy="29" rx="12" ry="2.2" fill="rgba(0,0,0,.35)"/>
      <rect x="4" y="15" width="24" height="12" rx="2" fill="${col}" stroke="#2a1c1c" stroke-width="1.6"/>
      <rect x="4" y="15" width="24" height="4" fill="rgba(0,0,0,.18)"/>
      ${open ? `<path d="M5 15l2-9h18l2 9z" fill="#fff6c0" opacity=".9"/><path d="M6 10L4 2h24l-2 8z" fill="${col}" stroke="#2a1c1c" stroke-width="1.6" transform="translate(0,-2)"/>`
        : `<path d="M4 15v-3a7 7 0 0 1 7-7h10a7 7 0 0 1 7 7v3z" fill="${col}" stroke="#2a1c1c" stroke-width="1.6"/><path d="M8 9a5 5 0 0 1 4-2.5" stroke="rgba(255,255,255,.7)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`}
      <rect x="9" y="5" width="3" height="22" fill="url(#gg)" stroke="#2a1c1c" stroke-width="1"/><rect x="20" y="5" width="3" height="22" fill="url(#gg)" stroke="#2a1c1c" stroke-width="1"/>
      <rect x="13.5" y="13" width="5" height="6" rx="1" fill="url(#gg)" stroke="#2a1c1c" stroke-width="1.2"/></svg>`;
  }
  const urImg = (id, w) => `<img class="urimg" src="../assets-src/skin-thumbs/${id}.webp" alt="" width="${w}" height="${Math.round(w * 0.625)}">`;
  const svgI = (k, sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true">${DEFS}${SVGI[k]}</svg>`;
  const TABS = [['play', 'CHƠI'], ['rank', 'XẾP HẠNG'], ['bag', 'TỦ ĐỒ'], ['me', 'HỒ SƠ']];
  $('tabbar').innerHTML = TABS.map(([k, n]) => `<button class="tab" role="tab" data-tab="${k}" aria-selected="${k === tab}">${svgI(k, 28)}${n}</button>`).join('');
  $('tabbar').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; if (tab === b.dataset.tab) return; tab = b.dataset.tab; S.tab(); renderHome(); $('tabbody').scrollTop = 0; });

  const LP = matchMedia('(orientation:landscape) and (max-height:560px)');
  LP.addEventListener && LP.addEventListener('change', () => { if (view === 'home') renderHome(); });
  function renderProf() {
    const p = prof(), t = MT.tierOf(p.elo);
    const pct = Math.max(0, Math.min(100, ((p.elo - t.lo) / Math.max(1, t.hi - t.lo)) * 100));
    $('prof').innerHTML = `${ava(p.eq.frame, p.av || p.look, LP.matches ? 2 : 3)}
      <div style="min-width:0"><div class="nm">${esc(p.name)}</div><div class="meta">${ribbon(p.eq.title)}${rankChip(p.elo, 1)}</div></div>
      <div class="wallet"><span class="coin" title="Tiền thưởng tiệm (Ví Caro)">${cpI(18)}${p.coupons.toLocaleString('vi-VN')}đ</span><span class="coin xu" title="Xu Caro">${xuI(18)}${p.xu.toLocaleString('vi-VN')}</span></div>
      <div class="elo"><span>${p.games < 10 ? `Định vị ${p.games}/10` : 'ELO'}</span><div class="elo-bar"><i style="width:${pct}%"></i></div><b class="v">${p.elo}</b><span>/ ${t.hi}</span></div>`;
  }
  const seasonN = () => RWD.seasonOf().n;
  function seasonLeft() { return Math.max(0, Math.ceil((RWD.seasonOf().end - Date.now()) / 864e5)); }

  function renderHome() {
    document.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
    renderProf();
    if (tab === 'rank') {
      if (SRV) loadBoards();
      else refreshLocalBoard(false);
    }
    const c = $('tabc');
    if (tab === 'play') c.innerHTML = playTab();
    else if (tab === 'rank') c.innerHTML = rankTab();
    else if (tab === 'bag') { c.innerHTML = bagTab(); mountBag(); }
    else c.innerHTML = meTab();
    syncNetLobbyActivity();
  }
  function playTab() {
    const p = prof();
    const tables = net.rooms().filter((r) => r.mode !== 'ranked').sort((a, b) => (a.status === 'wait' ? 0 : 1) - (b.status === 'wait' ? 0 : 1));
    const [hub, pass, cupc] = rewardHub().split('\u0001');
    return `<div class="playgrid"><div class="pcol"><div class="pn play-hero">
        <div class="season"><span><b>MÙA ${seasonN()}</b> · hết sau ${fmtLeft(RWD.seasonOf().end - Date.now())}</span>${rankChip(p.elo, 2)}</div>
        <button class="btn btn-yellow btn-xl" data-go="ranked">▶ TÌM TRẬN XẾP HẠNG<small>Chặn 2 đầu · 3 phút + 5 giây/nước · tính ELO</small></button>
        <div class="row2"><button class="btn btn-violet" data-go="create">TẠO BÀN THƯỜNG</button><button class="btn btn-violet" data-go="quick">VÀO BÀN NHANH</button></div>
      </div>
      ${pass}${cupc}
      <div class="pn tables"><div class="pn-hd">BÀN THƯỜNG ĐANG MỞ <small>${tables.length} bàn · không tính ELO</small></div>
        <div class="tlist" style="padding:8px">${tablesHTML(tables)}</div></div></div><div class="pcol">${hub}</div></div>`;
  }
  function tablesHTML(tables) {
    return tables.length ? tables.map((r) => {
          const free = r.players.some((x) => !x) && r.status === 'wait';
          const who = (x) => (x ? `<span class="who">${ava(x.frame, x.av || x.look, 1.5)}<span>${esc(x.name)}</span></span>` : '<span class="who" style="color:var(--bar-muted)">Chờ…</span>');
          return `<div class="trow pn"><div class="led lcd ${r.status === 'wait' ? '' : 'busy'}">${r.status === 'wait' ? 'CHỜ' : 'VÁN ' + r.round}</div>
            <div style="min-width:0;display:flex;gap:6px;align-items:center">${who(r.players[0])}<b style="color:var(--bar-muted)">VS</b>${who(r.players[1])}</div>
            <button class="btn ${free ? '' : 'btn-gray'} sm" data-join="${r.id}">${free ? 'VÀO' : 'XEM'}</button></div>`;
        }).join('') : `<div class="empty">${svgI('play', 44)}<br>Chưa có bàn thường nào.<br>Bấm <b>Tạo bàn thường</b> rồi rủ bạn vào.</div>`;
  }
  /* chỉ vẽ lại danh sách bàn (không dựng lại cả tab → không nháy ảnh, không mất vị trí cuộn) */
  function refreshTables() {
    const el = document.querySelector('#tabc .tables'); if (!el) return;
    const tables = net.rooms().filter((r) => r.mode !== 'ranked').sort((a, b) => (a.status === 'wait' ? 0 : 1) - (b.status === 'wait' ? 0 : 1));
    const html = tablesHTML(tables); const tl = el.querySelector('.tlist'); if (tl.innerHTML !== html) tl.innerHTML = html;
    el.querySelector('.pn-hd small').textContent = `${tables.length} bàn · không tính ELO`;
  }
  let rankMode = 'cup';
  function rankTab() {
    const seg = `<div class="ctabs two" role="tablist"><button class="ctab" data-rk="cup" aria-selected="${rankMode === 'cup'}">CÚP TUẦN</button><button class="ctab" data-rk="elo" aria-selected="${rankMode === 'elo'}">MÙA ELO</button></div>`;
    return seg + (rankMode === 'cup' ? cupTab() : eloTab());
  }
  function eloTab() {
    const rows = MT.board(), mine = rows.find((r) => r.me), se = MT.season(), p = prof(), t = MT.tierOf(p.elo), need = RWD.RW.SEASON_MIN_GAMES;
    const seasonMine = RWD.seasonPayoutFor(MT.tierOf(Math.max(se.peak, p.elo)).id, se.games, mine ? mine.pos : 0, MT.tierIdx);
    return `<div class="pn"><div class="pn-hd">MÙA ${seasonN()} <small>hết 24:00 CN · còn ${fmtLeft(RWD.seasonOf().end - Date.now())}</small></div>
        <div class="cw-me ${se.games >= need ? 'ok' : ''}"><div class="cw-pos"><small>HẠNG</small><b>${mine ? '#' + mine.pos : '—'}</b></div>
          <div class="cw-prog"><div>${badge(t, 1)} <b>${esc(t.label)}</b> · ${p.elo} ELO</div>${bar(Math.min(se.games, need), need, 'xp')}
          <small>${se.games}/${need} trận mùa · ${seasonMine ? `đang giữ thưởng <b>${RWD.cp(seasonMine.coupon).toLocaleString('vi-VN')}đ</b>` : 'chưa đủ điều kiện thưởng mùa'}</small></div></div>
        <div class="lb">${rows.slice(0, 40).map(lbRow).join('')}${mine && mine.pos > 40 ? lbRow(mine) : ''}</div>
        <details class="cw-more"><summary>Thưởng cuối mùa theo bậc</summary><div class="ladder">${RWD.SEASON_PAYOUT.slice().reverse().map((r) => `<div class="lrow ${seasonMine && seasonMine === r ? 'mine' : ''}">${badge(MT.tierOf(MT.TIERS[MT.tierIdx(r.tier)].min + 1), 1.5)}<b>${esc(MT.TIERS[MT.tierIdx(r.tier)].name)}${r.rank ? ` <small>${r.rank[0] === r.rank[1] ? 'top ' + r.rank[0] : 'hạng ' + r.rank[0] + '–' + r.rank[1]}</small>` : ''}</b><span>${cpI(16)} ${RWD.cp(r.coupon).toLocaleString('vi-VN')}đ</span></div>`).join('')}</div></details>
        <details class="cw-more"><summary>Luật mùa</summary><div class="howto">Nhận mức cao nhất đạt được, cần ≥ ${need} trận. Hết mùa (24:00 Chủ nhật) ELO về <b>1000 + (ELO − 1000) × 0,8</b>. Thẻ Mùa chạy riêng 4 tuần. Đại Cao Thủ+ nghỉ quá ${RWD.RW.DECAY.idleDays} ngày bị trừ ${RWD.RW.DECAY.perDay} ELO/ngày. Bảng xếp hạng chỉ hiển thị người chơi thật.</div></details></div>`;
  }
  const lbRow = (r) => { const t = MT.tierOf(r.elo); return `<div class="lbr ${r.me ? 'me mine-sticky' : ''} ${r.pos <= 3 ? 'top' + r.pos : ''}"><span class="pos">#${r.pos}</span>${ava(r.frame, r.av || r.look, 1.75)}
    <div style="min-width:0"><div class="nm">${esc(r.name)}</div><small class="note lb-tier">${badge(t, 1)}${esc(t.label)}</small></div>
    <div class="e">${r.elo}</div></div>`; };

  /* tủ đồ */
  const CATN = { frame: 'KHUNG', title: 'DANH HIỆU', board: 'BÀN CỜ', room: 'PHÒNG' };
  function rarityOf(cat, it) { if (it.rarity) return it.rarity; const t = COS && COS.TITLES && COS.TITLES.find((x) => x.id === it.id); return (t && t.rarity) || 'common'; }
  function bagTab() {
    const p = prof(), items = MT.CAT[bagCat];
    if (!bagSel || !items.find((x) => x.id === bagSel)) bagSel = p.eq[bagCat] || items[0].id;
    const it = items.find((x) => x.id === bagSel), own = MT.owns(bagCat, it), on = p.eq[bagCat] === it.id, rar = rarityOf(bagCat, it);
    return `<div class="pn preview"><div class="pv-room" id="pvRoom"><canvas id="pvBg"></canvas>
        <div class="pv-card">${ava(bagCat === 'frame' ? it.id : p.eq.frame, p.av || p.look, 2)}<div><div class="nm">${esc(p.name)}</div>${ribbon(bagCat === 'title' ? it.id : p.eq.title)}</div></div>
        ${bagCat === 'board' || bagCat === 'room' ? '<div class="pv-board" id="pvBoard"></div>' : ''}</div></div>
      ${bagCat === 'board' ? `<div class="colbar pn"><span>${svgI('bag', 20)} Sưu Tầm bàn cờ</span><b>${MT.boardScore()} điểm</b><small>bộ sưu tập bàn cờ Cờ Caro</small></div>` : ''}
      <div class="ctabs" role="tablist">${Object.keys(CATN).map((k) => `<button class="ctab" role="tab" data-cat="${k}" aria-selected="${k === bagCat}">${CATN[k]}</button>`).join('')}</div>
      ${bagCat === 'title' ? `<div class="ttl-list">${items.map((x) => { const o = MT.owns('title', x), r = rarityOf('title', x), on = p.eq.title === x.id;
          return `<button class="ttl-row ${x.id === bagSel ? 'sel' : ''} ${o ? '' : 'lock'}" data-item="${x.id}" style="--rc:${RC[r]}" aria-label="${esc(x.name)}${o ? '' : ', đang khoá'}"><i class="tr-dot"></i><span class="tr-nm">${esc(x.name)}<small>${on ? 'Đang dùng' : o ? 'Đã có' : esc(MT.needText(x))}</small></span>${on ? '<span class="tr-on">✓</span>' : o ? '' : `<span class="tr-lk">${P.icon('lock', 1.5)}</span>`}</button>`; }).join('')}</div>` : `<div class="grid">${items.map((x) => {
        const o = MT.owns(bagCat, x), r = rarityOf(bagCat, x);
        return `<button class="it ${x.id === bagSel ? 'sel' : ''} ${o ? '' : 'lock'}" data-item="${x.id}" style="--rc:${RC[r]}" aria-label="${esc(x.name)}${o ? '' : ', đang khoá'}">
          <span class="ic" data-ic="${x.id}"></span>${p.eq[bagCat] === x.id ? '<span class="on">✓</span>' : ''}${o ? '' : `<span class="lk">${P.icon('lock', 1.5)}</span>`}${!o && x.price ? `<span class="price">${x.xuPrice.toLocaleString('vi-VN')} Xu</span>` : ''}${bagCat === 'board' && RWD.boardPoints(x.id) ? `<span class="pts">+${RWD.boardPoints(x.id)}</span>` : ''}${x.exclusive ? '<span class="excl">ĐỘC QUYỀN</span>' : ''}</button>`;
      }).join('')}</div>`}
      <div class="pn detail"><div><b>${esc(it.name)}</b> <span class="rar" style="background:${RC[rar]}">${RN[rar]}</span><br><small>${own ? (on ? 'Đang dùng' : 'Đã sở hữu') : 'Mở khoá: ' + esc(MT.needText(it))}${bagCat === 'board' && RWD.boardPoints(it.id) ? ` · <b style="color:var(--crt)">+${RWD.boardPoints(it.id)} điểm Sưu Tầm</b>` : ''}</small></div>
        ${own ? `<button class="btn ${on ? 'btn-gray' : ''}" data-equip="${it.id}" ${on ? 'disabled' : ''}>${on ? 'ĐANG DÙNG' : 'TRANG BỊ'}</button>`
          : it.price ? `<div class="buy2"><button class="btn btn-yellow sm" data-buy="${it.id}" data-cur="xu">${xuI(16)} ${it.xuPrice.toLocaleString('vi-VN')}</button><button class="btn btn-violet sm" data-buy="${it.id}" data-cur="coupon">${cpI(16)} ${it.price.toLocaleString('vi-VN')}đ</button></div>` : `<button class="btn btn-gray" disabled>${it.exclusive ? 'ĐỘC QUYỀN' : 'CHƯA MỞ'}</button>`}</div>`;
  }
  let pvBgCtl = null;
  function mountBag() {
    const p = prof();
    const roomId = bagCat === 'room' ? bagSel : p.eq.room;
    if (pvBgCtl && pvBgCtl.stop) pvBgCtl.stop();
    pvBgCtl = ROOMS && ROOMS.mount ? ROOMS.mount($('pvBg'), roomId) : null;
    const boardId = bagCat === 'board' ? bagSel : p.eq.board;
    if ($('pvBoard')) $('pvBoard').appendChild(window.CaroBoard.thumb(boardId, 196));
    document.querySelectorAll('[data-ic]').forEach((el) => {
      const id = el.dataset.ic;
      if (bagCat === 'frame') el.innerHTML = ava(id, p.av || p.look, 2);
      else if (bagCat === 'title') el.innerHTML = `<span style="display:block;max-width:74px;font-size:10px">${ribbon(id)}</span>`;
      else if (bagCat === 'board') el.appendChild(window.CaroBoard.thumb(id, 98));
      else if (ROOMS && ROOMS.paint) { const c = document.createElement('canvas'); c.className = 'rbg'; c.width = 64; c.height = 64; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; ROOMS.paint(x, id, 64, 64, 0); el.appendChild(c); }
      else el.textContent = MT.ROOMS.find((r) => r.id === id).name;
    });
  }
  const CARO_CLAIM_DISABLED = true;
  function meTab() {
    const p = prof(), wr = p.games ? Math.round((p.wins / p.games) * 100) : 0;
    return `<div class="pn me-top">${ava(p.eq.frame, p.av || p.look, 4)}<div style="min-width:0"><div class="nm">${esc(p.name)}</div><div>${ribbon(p.eq.title)}</div><div style="margin-top:4px">${rankChip(p.elo, 2)}</div></div></div>
      <div class="pn wallet-pn"><div class="wl-l">${cpI(30)}<div><b>${(p.coupons || 0).toLocaleString('vi-VN')}đ</b><small>${CARO_CLAIM_DISABLED ? 'Ví Caro · tạm khóa rút tiền về tiệm, số dư trong ví vẫn được giữ nguyên' : 'Ví Caro · bấm nhận lúc nào cũng được, tiền thưởng cộng thẳng vào <b>két tiền tiệm</b>'}</small></div></div>
        <button class="btn ${CARO_CLAIM_DISABLED ? 'btn-gray' : 'btn-yellow'} sm" data-go="claim" ${!CARO_CLAIM_DISABLED && p.coupons > 0 && (!SRV || srv.ok) ? '' : 'disabled'}${CARO_CLAIM_DISABLED ? ' aria-disabled="true" title="Tính năng rút tiền Caro về tiệm đang tạm khóa"' : ''}>NHẬN VỀ TIỆM</button></div>
      <div class="pn id-src"><small>${p.linked ? 'Tên chủ tiệm lấy từ Tiệm Bán Trái Cây của bạn. Toàn bộ hồ sơ, ELO, vật phẩm và Ví Caro được tự động lưu đầy đủ.' : 'Đang mở riêng ngoài tiệm: mở Cờ Caro từ nút Trò Chơi trong Tiệm Bán Trái Cây để đồng bộ tên chủ tiệm và nhận tiền thưởng về két.'}</small></div>
      <div class="stats">${[['ELO', p.elo], ['Cao nhất', p.peak], ['Trận xếp hạng', p.games], ['Tỉ lệ thắng', wr + '%'], ['Chuỗi thắng', p.streak], ['Chuỗi dài nhất', p.bestStreak], ['Nước chặn', p.blocks], ['Thắng cầm O', p.winsAsO], ['Lật kèo', p.comebacks]].map(([n, v]) => `<div class="pn stat"><b>${v}</b><small>${n}</small></div>`).join('')}</div>
      <div class="pn" style="padding:10px"><div class="sec-t" style="margin-bottom:6px"><span class="ribbon">10 TRẬN GẦN NHẤT</span></div><div class="wl">${p.recent.length ? p.recent.map((r) => `<i class="${r}">${r === 'W' ? 'T' : r === 'L' ? 'B' : 'H'}</i>`).join('') : '<span class="empty" style="padding:0">Chưa đấu trận xếp hạng nào</span>'}</div></div>
      <div class="pn"><div class="pn-hd">SỔ THƯỞNG <small>${MT.ledger().length} dòng gần nhất</small></div>
        <div class="ledger">${MT.ledger().length ? MT.ledger().slice(0, 30).map((e) => `<div class="lgr"><span class="t">${new Date(e.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span><span class="src">${esc(e.src)}${e.things.length ? `<small>${esc(e.things.join(' · '))}</small>` : ''}</span><span class="v">${e.coupon ? `<i class="${e.coupon < 0 ? 'neg' : ''}">${cpI(13)}${e.coupon > 0 ? '+' : ''}${e.coupon.toLocaleString('vi-VN')}đ</i>` : ''}${e.xu ? `<i class="${e.xu < 0 ? 'neg' : ''}">${xuI(13)}${e.xu > 0 ? '+' : ''}${e.xu.toLocaleString('vi-VN')}</i>` : ''}${e.elo ? `<i class="${e.elo < 0 ? 'neg' : 'elo'}">${e.elo > 0 ? '+' : ''}${e.elo} ELO</i>` : ''}</span></div>`).join('') : '<div class="empty">Chưa có khoản thưởng nào. Đấu xếp hạng để bắt đầu!</div>'}</div></div>
      <button class="btn btn-violet sm" data-go="sound">ÂM THANH: nhạc ${S.settings().music ? 'bật' : 'tắt'} · hiệu ứng ${S.settings().sound ? 'bật' : 'tắt'}</button>`;
  }

  $('tabc').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go === 'claim') {
      if (CARO_CLAIM_DISABLED) { b.disabled = true; S.deny(); toast('Tính năng rút tiền Caro về tiệm đang tạm khóa'); return; }
      b.disabled = true; S.click();
      if (SRV) {
        try { const x = await net.rpc('claim'); if (x.me) MT.load(x.me); if (x.amount) { S.claim(); flyCoins(b, 'coupon', Math.min(40, Math.ceil(x.amount / 300))); toast(`Đã chuyển +${x.amount.toLocaleString('vi-VN')}đ về két tiền tiệm`); } else toast('Ví Caro đang trống'); }
        catch (err) { toast((err && err.why) || 'Chưa nhận được, thử lại'); }
      } else {
        const res = MT.claimCoupons();
        if (res && res.ok && res.amount) { S.claim(); flyCoins(b, 'coupon', Math.min(40, Math.ceil(res.amount / 300))); toast(`Đã chuyển +${res.amount.toLocaleString('vi-VN')}đ vào két tiền tiệm!`); }
        else toast((res && res.why) || 'Ví Caro đang trống');
      }
      return renderHome();
    }
    if (b.dataset.go === 'ranked') { S.click(); return quickRanked(); }
    if (b.dataset.go === 'create') { S.click(); return createSheet(); }
    if (b.dataset.go === 'quick') { S.click(); const r = net.rooms().find((x) => x.mode !== 'ranked' && x.status === 'wait' && x.players.some((y) => !y) && x.players.some((y) => y && !y.bot)); /* chỉ bàn đang có người chờ, bỏ bàn cả hai đã rời (chưa kịp dọn 8 s) */ return r ? enterTable(r.id) : createSheet(); }
    if (b.dataset.rk) { rankMode = b.dataset.rk; S.tab(); return renderHome(); }
    if (b.dataset.chest != null) return openChest(Number(b.dataset.chest));
    if (b.dataset.quest) { const q = MT.claimQuest(b.dataset.quest); if (q) { S.claim(); flyCoins(b, 'xu', q.xu); toast(`+${q.xu} Xu · +${q.xp} XP Thẻ Mùa`); renderHome(); } return; }
    if (b.dataset.wq) { const r = MT.claimWeekly(b.dataset.wq); if (r) { S.claim(); celebrate(); bigPop(`<div class="kick">NHIỆM VỤ TUẦN</div><h2 class="cer">${esc(r.q.name)}</h2><div class="gifts">${r.items.map(itemLine).join('')}<div class="gi"><span class="plv sm"><b>+${r.q.xp}</b></span><span>XP Thẻ Mùa</span></div></div><button class="btn btn-yellow big" data-close>NHẬN</button>`); } return; }
    if (b.dataset.cbuy) { const c = RWD.CHEST_SHOP.find((x) => x.tier === b.dataset.cbuy); if (await ask(`Mua ${RWD.CHESTS[c.tier].name}?`, `Giá ${c.xu.toLocaleString('vi-VN')} Xu Caro. Bạn có ${prof().xu.toLocaleString('vi-VN')} Xu.`, 'MUA')) { const r = MT.buyChest(c.tier); if (r.ok) { S.buy(); toast('Rương đã lên kệ'); renderHome(); const sl = document.querySelectorAll('.cslot:not(.empty)'); if (sl.length) { FX.sparkle(sl[sl.length - 1]); FX.shake(sl[sl.length - 1], 3); } } else { S.deny(); toast(r.why); renderHome(); } } return; }
    if (b.dataset.go === 'pass') return passSheet();
    if (b.dataset.go === 'sound') return soundSheet();
    if (b.dataset.go === 'cup') { tab = 'rank'; rankMode = 'cup'; return renderHome(); }
    if (b.dataset.join) return enterTable(b.dataset.join);
    if (b.dataset.cat) { bagCat = b.dataset.cat; bagSel = null; S.tab(); return renderHome(); }
    if (b.dataset.item) { bagSel = b.dataset.item; S.click(); return renderHome(); }
    if (b.dataset.equip) { if (MT.equip(bagCat, b.dataset.equip)) { S.equip(); toast('Đã trang bị'); if (bagCat === 'room') setRoomBg(b.dataset.equip); renderHome(); FX.sparkle($('pvRoom') || b, { n: 16 }); } return; }
    if (b.dataset.buy) {
      const it = MT.CAT[bagCat].find((x) => x.id === b.dataset.buy);
      const cur = b.dataset.cur || 'coupon', price = cur === 'xu' ? `${it.xuPrice.toLocaleString('vi-VN')} Xu Caro` : `${it.price.toLocaleString('vi-VN')}đ (Ví Caro)`, have = cur === 'xu' ? `${prof().xu.toLocaleString('vi-VN')} Xu` : `${prof().coupons.toLocaleString('vi-VN')}đ`;
      if (await ask(`Mua ${it.name}?`, `Giá ${price}. Bạn đang có ${have}.`, 'MUA')) {
        const r = MT.buy(bagCat, it.id, cur); if (r.ok) { S.buy(); toast('Đã mua!'); MT.equip(bagCat, it.id); if (bagCat === 'room') setRoomBg(it.id); renderHome(); FX.sparkle($('pvRoom') || document.body, { n: 22 }); FX.ring(innerWidth / 2, innerHeight * 0.3, { r1: 120, color: '#ffd84a' }); } else { S.deny(); toast(r.why); renderHome(); }
      }
    }
  });

  /* ================================================================ TÌM TRẬN XẾP HẠNG */
  let srT0 = 0, srIv = 0, roomId = null, V = null, recvAt = 0, found = false;
  function syncNetLobbyActivity(immediate) {
    if (SRV || typeof net.setLobbyActive !== 'function') return;
    const soloBot = !!(typeof net.isSoloBot === 'function' && net.isSoloBot());
    const inLiveSearch = view === 'search';
    const want = inLiveSearch || (!hostHidden && !document.hidden && view === 'home' && tab === 'play' && !lobbyIdleSlept);
    if (want) {
      if (lobbyPauseTimer) { clearTimeout(lobbyPauseTimer); lobbyPauseTimer = 0; }
      net.setLobbyActive(true);
      return;
    }
    const delay = (soloBot || lobbyIdleSlept || immediate || view === 'match' || view === 'vs') ? 0 : LOBBY_GRACE_MS;
    if (delay === 0) {
      if (lobbyPauseTimer) { clearTimeout(lobbyPauseTimer); lobbyPauseTimer = 0; }
      net.setLobbyActive(false);
      return;
    }
    if (!lobbyPauseTimer) {
      lobbyPauseTimer = setTimeout(() => {
        lobbyPauseTimer = 0;
        syncNetLobbyActivity(true);
      }, delay);
    }
  }
  function wakeLobbyActivity() {
    lastUserActAt = Date.now();
    if (lobbyIdleSlept) {
      lobbyIdleSlept = false;
      syncNetLobbyActivity();
      if (view === 'home' && tab === 'play' && !hostHidden && !document.hidden) refreshTables();
    }
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => {
    addEventListener(ev, wakeLobbyActivity, { passive: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { lastUserActAt = Date.now(); lobbyIdleSlept = false; }
    syncNetLobbyActivity();
    if (!document.hidden && !hostHidden && view === 'home' && tab === 'play') refreshTables();
  });
  setInterval(() => {
    if (SRV || hostHidden || document.hidden || view !== 'home' || tab !== 'play' || lobbyIdleSlept) return;
    if (Date.now() - lastUserActAt >= IDLE_SLEEP_MS) {
      lobbyIdleSlept = true;
      syncNetLobbyActivity(true);
    }
  }, 5000);
  function show(v) { if (v !== 'search') clearInterval(srIv); if (v !== 'match') { cancelAutoBot(true); if (v === 'home' || v === 'search') autoBotOn = false; } if (v === 'match' || v === 'vs') { document.body.classList.remove('demo'); const db = $('demoBtn'); if (db) db.setAttribute('aria-expanded', 'false'); } view = v; syncAdminDemo(); syncBusy(); if (bgCtl && bgCtl.pause) bgCtl.pause(v === 'match'); document.querySelectorAll('.view').forEach((x) => x.classList.toggle('on', x.id === v)); if (v === 'home') renderHome(); else syncNetLobbyActivity(); S.music(v === 'match' ? 'match' : 'lobby'); if (v !== 'match') S.tension(0); document.body.dataset.view = v; }
  /* Tìm trận xếp hạng: ai cũng mở 1 phòng chờ của mình; quét phòng chờ khác theo CaroMM (cửa sổ ELO nới dần),
     thấy hợp lệ thì người vào sau dời sang phòng người chờ trước. Bậc thấp chờ lâu → xin đối thủ AI. */
  let mmSince = 0, mmAsked = false, mmMoved = false;
  function quickRanked() {
    const MM = window.CaroMM, lock = MT.lockLeft();
    if (lock) { ask('Đang bị khoá tìm trận', `Bạn bỏ trận xếp hạng nhiều lần trong 24 giờ. Mở lại sau <b>${fmtLeft(lock)}</b>. Bàn thường vẫn chơi được.`, 'TẠO BÀN THƯỜNG').then((ok) => ok && createSheet()); return; }
    const dec = MT.decay(); if (dec) toast(`Nghỉ đấu lâu: ${dec} ELO`);
    roomId = net.create({ mode: 'ranked', name: 'Xếp hạng' });
    found = false; V = null; mmSince = Date.now(); mmAsked = false; mmMoved = false;
    net.join(roomId, extra());
    show('search');
    $('srTitle').textContent = 'ĐANG TÌM ĐỐI THỦ'; $('srOpN').textContent = '???';
    $('srMe').innerHTML = ava(prof().eq.frame, prof().av || prof().look, 4); $('srMeN').textContent = prof().name;
    $('srBot').hidden = true; srT0 = performance.now();
    $('srHint').textContent = prof().elo < MM.BOT_MAX_ELO ? `Bậc thấp: chờ quá ${MM.BOT_AFTER} giây sẽ ghép với đối thủ AI luyện tập (tính ELO, không thưởng Tiền tiệm)` : 'Chỉ ghép người thật cùng tầm ELO';
    clearInterval(srIv);
    let look = 1, tick = 0;
    srIv = setInterval(() => {
      if (!found && tick % 10 === 0) S.searchPing();
      const now = Date.now(), sec = (now - mmSince) / 1000, me = { id: net.self.id, elo: prof().elo, placing: prof().games < 10, since: mmSince, room: roomId };
      const pool = net.rooms().filter((r) => r.mode === 'ranked' && r.status === 'wait' && r.wait && r.id !== roomId)
        .map((r) => ({ room: r.id, id: r.wait.id, elo: r.wait.elo, placing: r.wait.placing, since: r.wait.since }));
      const w = MM.window(sec), near = pool.filter((c) => Math.abs(c.elo - me.elo) <= w).length;
      $('srTime').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')} · ${near} người trong tầm · ${pool.length} đang tìm`;
      $('srRange').textContent = `ELO ${me.elo} · tìm trong ±${w}`;
      if (!found && !reduce && (tick++ % 1 === 0)) { look = (look * 1103515245 + 12345) >>> 0; $('srOp').innerHTML = ava('f_none', MT.presetAv(look % 997) || look % 1e6, 4); }
      if (found || mmMoved) return;
      const cand = MM.pick(me, pool, MT.pairs24(), now);
      if (cand && MM.shouldMoveTo(me, cand)) { mmMoved = true; net.leave(); roomId = cand.room; net.join(roomId, extra()); return; }
      if (!mmAsked && MM.botDue(me, now)) { mmAsked = true; $('srTitle').textContent = 'GHÉP ĐỐI THỦ AI…'; net.act({ a: 'ai' }); }
      if (MM.suggestCasual(me, now)) { $('srBot').hidden = false; }
    }, 300);
  }
  $('srCancel').onclick = () => { clearInterval(srIv); net.leave(); roomId = null; V = null; show('home'); };
  $('srTab').onclick = () => { if (!isAdminUser()) return; openTab(); };
  $('srBot').onclick = () => { clearInterval(srIv); net.leave(); roomId = null; V = null; show('home'); createSheet(); };
  function onFound() {
    found = true; clearInterval(srIv);
    const op = V.seats[1 - V.you];
    $('srOp').innerHTML = ava(op.frame, op.av || op.look, 4); $('srOpN').textContent = op.name; $('srTitle').textContent = 'ĐÃ TÌM THẤY!';
    S.found(); buzz(20); FX.ring(...Object.values(center($('srOp'))), { r1: 140, color: '#ffd84a', w: 8 }); FX.burst(...Object.values(center($('srOp'))), { n: 18, colors: ['#ffd84a', '#fff', '#ff8a73'] });
    setTimeout(() => vsIntro(), reduce ? 100 : 450);
  }
  function vsIntro() {
    const me = V.seats[V.you], op = V.seats[1 - V.you], mySide = V.g ? V.g.side[V.you] : 1;
    const band = (s, side) => `${ava(s.frame, s.av || s.look, 4, { side: side === 1 ? 'x' : 'o' })}<div><div class="nm">${esc(s.name)}${s.ai ? ' <span class="tag violet">AI</span>' : ''}</div><div class="meta">${ribbon(s.title)}</div><div class="meta">${rankChip(s.elo, 2)} <b style="font:800 14px var(--display)">${s.elo}</b></div></div>`;
    $('vsA').innerHTML = band(me, mySide); $('vsB').innerHTML = band(op, 3 - mySide);
    $('vsFoot').innerHTML = `${mySide === 1 ? 'BẠN CẦM X, ĐI TRƯỚC' : 'BẠN CẦM O, ĐỐI THỦ ĐI TRƯỚC'} · ${tcText(V.tc)}`;
    show('vs');
    let done = false;
    const go = () => { if (done || view !== 'vs' || !roomId) return; done = true; enterMatch(); };
    $('vs').onclick = go;
    setTimeout(go, reduce ? 600 : 1800);
  }

  /* ================================================================ BÀN THƯỜNG */
  async function createSheet() {
    let block2 = true, tc = 'rapid';
    const ok = await ask('Tạo bàn thường', `<div style="display:flex;flex-direction:column;gap:8px;text-align:left">
      <div class="tcpick" role="radiogroup" aria-label="Nhịp chơi">${Object.values(window.CaroRoom.TC).map((t) => `<label><input type="radio" name="tc" value="${t.id}" ${t.id === 'rapid' ? 'checked' : ''}><span><b>${t.name}</b><small>${tcText(t)}</small></span></label>`).join('')}</div>
      <label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" id="cb2" checked style="width:22px;height:22px;flex:none"> Luật chặn 2 đầu (5 quân bị chặn cả 2 đầu không tính)</label>
      <small style="color:var(--bar-muted)">Bàn thường không tính ELO. Rủ bạn vào từ sảnh để cùng đấu.</small></div>`, 'TẠO BÀN', false, () => { block2 = $('cb2').checked; tc = (document.querySelector('input[name=tc]:checked') || {}).value || 'rapid'; });
    if (!ok) return;
    enterTable(net.create({ mode: 'casual', block2, tc, name: 'Bàn của ' + prof().name }));
  }
  function enterTable(id) { roomId = id; V = null; found = true; net.join(id, extra()); enterMatch(); }

  /* ================================================================ TRẬN ĐẤU */
  const B = window.CaroBoard($('cv'), { skin: prof().eq.board });
  let lastThr = 0, lastThrMine = 0, lastCount = -1;
  let ghost = null, pending = null, lastPtr = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse', lastTick = -1, tray = null, lastTurnMine = false, seenRound = 0;
  function enterMatch() { show('match'); B.setSkin(prof().eq.board); fit(); render(); }
  /* Phóng bàn cờ trên điện thoại dọc (14/11): đầu ván chỉ thấy ~9×9 ô quanh các quân cho dễ chạm, quân lan ra thì thu dần
     tới đủ 15×15 (chỉ thu ra, không phóng lại trong ván). Canvas vẽ sẵn ở cỡ phóng lớn nhất, thu bằng CSS transform
     trong khung cắt → cellAt/cellCenter dùng getBoundingClientRect nên chạm vẫn đúng ô. Nút ⤢ xem toàn bàn bất cứ lúc nào. */
  const ZMIN = 9, Z = { on: false, span: 15, x0: 0, y0: 0, full: false, key: '', win: null, btn: null, css: 0, big: 0 };
  const zoomable = () => matchMedia('(orientation: portrait) and (max-width: 959px)').matches;
  function zoomSetup() {
    const want = zoomable();
    if (want === Z.on) return; Z.on = want;
    const cvEl = $('cv'), desk = $('desk');
    if (want) {
      Z.win = document.createElement('div'); Z.win.className = 'zwin'; cvEl.before(Z.win); Z.win.appendChild(cvEl);
      Z.btn = document.createElement('button'); Z.btn.type = 'button'; Z.btn.className = 'zbtn'; Z.btn.setAttribute('aria-label', 'Xem toàn bàn cờ');
      Z.btn.textContent = '⤢'; Z.btn.addEventListener('click', (e) => { e.stopPropagation(); Z.full = !Z.full; Z.btn.classList.toggle('on', Z.full); zoomApply(true); });
      desk.appendChild(Z.btn);
    } else {
      if (Z.win) { Z.win.before(cvEl); Z.win.remove(); Z.win = null; }
      if (Z.btn) { Z.btn.remove(); Z.btn = null; }
      cvEl.style.transform = ''; cvEl.style.transformOrigin = '';
    }
  }
  // khung nhìn theo các quân hiện có: bao quanh mọi quân + 2 ô mỗi bên, tối thiểu ZMIN ô, chỉ được nới ra trong ván
  function zoomTrack() {
    if (!Z.on) return;
    const g = V && V.g, cells = g ? g.cells : null, k = (V && V.round || 0) + '|' + (V && V.id || roomId || '');
    if (k !== Z.key || !g || !g.moves) { Z.key = k; Z.span = ZMIN; Z.x0 = Z.y0 = (15 - ZMIN) >> 1; Z.full = false; if (Z.btn) Z.btn.classList.remove('on'); }
    if (cells) {
      let x1 = 15, y1 = 15, x2 = -1, y2 = -1;
      for (let i = 0; i < 225; i++) if (cells[i]) { const x = i % 15, y = (i / 15) | 0; if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
      if (x2 >= 0) {
        let span = Math.max(Z.span, x2 - x1 + 5, y2 - y1 + 5, ZMIN);
        if (span >= 13) span = 15;
        Z.span = Math.min(15, span);
        const fitIn = (lo, hi, o) => (lo - 2 >= o || o === 0) && (hi + 2 < o + Z.span || o + Z.span === 15);
        const at = (lo, hi) => Math.max(0, Math.min(15 - Z.span, Math.round((lo + hi + 1) / 2 - Z.span / 2)));
        if (!fitIn(x1, x2, Z.x0) || Z.x0 + Z.span > 15) Z.x0 = at(x1, x2);
        if (!fitIn(y1, y2, Z.y0) || Z.y0 + Z.span > 15) Z.y0 = at(y1, y2);
      }
    }
    zoomApply(false);
  }
  function zoomApply(anim) {
    if (!Z.on || !Z.win || !Z.css) return;
    const cvEl = $('cv'), span = Z.full ? 15 : Z.span, x0 = Z.full ? 0 : Z.x0, y0 = Z.full ? 0 : Z.y0;
    // vị trí ô (0,0) và cỡ ô theo px CSS của canvas khi chưa thu (cỡ Z.big)
    const r = cvEl.getBoundingClientRect(), sc0 = r.width ? Z.big / r.width : 1, a = B.cellCenter(0, 0), cellBig = a.cell * sc0;
    const left0 = (a.x - r.left) * sc0 - cellBig / 2, top0 = (a.y - r.top) * sc0 - cellBig / 2;
    const mBig = left0;                                            // lề bàn (cạnh tới ô đầu)
    const s = span === 15 ? Z.css / Z.big : Z.css / (span * cellBig + mBig * 0.6);
    const ox = span === 15 ? 0 : (left0 + x0 * cellBig - mBig * 0.3) * s, oy = span === 15 ? 0 : (top0 + y0 * cellBig - mBig * 0.3) * s;
    cvEl.style.transformOrigin = '0 0';
    cvEl.style.transition = anim || Z.anim ? 'transform .45s cubic-bezier(.2,.8,.2,1)' : 'none';
    cvEl.style.transform = `translate(${-ox.toFixed(1)}px,${-oy.toFixed(1)}px) scale(${s.toFixed(4)})`;
    Z.anim = true;
  }
  function fit() {
    const st = $('stage'); if (!st.clientWidth) return;
    zoomSetup();
    const pad = Z.on ? 14 : 24, w = st.clientWidth - pad, h = st.clientHeight - pad;
    if (!Z.on) { B.fit(w, h); return; }
    // canvas vẽ ở cỡ phóng lớn nhất (15/ZMIN), khung cắt giữ cỡ bàn cờ gốc
    Z.css = Math.max(120, Math.floor(Math.min(w, h)));
    Z.big = B.fit(Z.css * 15 / ZMIN, Z.css * 15 / ZMIN);
    Z.win.style.width = Z.win.style.height = Z.css + 'px';
    Z.anim = false; zoomTrack();
  }
  addEventListener('resize', fit);
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe($('stage'));

  net.on((m) => {
    if (SRV) {
      if (m.t === 'net') { netState(m.up); return; }
      if (m.t === 'sync') { if (!m.pending && sentMv && net.online()) { sentMv = null; S.deny(); } if (view === 'match' && V) render(); return; }   // máy chủ đã nhận mà không có nước đi → nước sai (ô vừa có quân / hết lượt)
      if (m.t === 'hello' && m.lost && roomId) {
        const wasLive = V && (V.status === 'play' || V.status === 'start'), wasSearch = view === 'search';
        roomId = null; V = null; found = false; sentMv = null; $('sheet').hidden = true; closeTray();
        if (wasSearch) {   // đang tìm trận thì rớt mạng: chỗ chờ đã bị dọn → tự tìm lại, không đá về sảnh
          show('home'); toast('Mạng chập chờn nên mất chỗ chờ · đang tìm lại');
          setTimeout(() => { if (view === 'home' && !roomId) quickRanked(); }, 500);
        } else {
          if (view === 'match' || view === 'vs') show('home');
          if (wasLive) lostPop = bigPop(`<div class="kick">CỜ CARO</div><h2 style="margin:6px 0">Đã rời bàn</h2><p class="note">Mạng bị gián đoạn quá 30 giây (hoặc máy chủ vừa cập nhật) nên bạn không còn ở bàn này. Ván đang đấu tính thua nhưng <b>không bị phạt bỏ trận</b>; máy chủ cập nhật thì ván bị huỷ.</p><button class="btn btn-yellow" data-close="1">ĐÃ HIỂU</button>`);
          else toast('Bàn đã đóng, mời vào bàn khác');
        }
      }
      if (m.t === 'hello') { if (m.me) MT.load(m.me); srv.ok = m.ok !== false; srv.why = m.why || ''; net.self.name = prof().name; if (m.room && !roomId) { roomId = m.room; found = true; enterMatch(); } if (view === 'home') renderHome(); renderProf(); return; }
      if (m.t === 'rw') {   // kết quả máy chủ chấm, khoá theo bàn + ván (mỗi bàn xếp hạng đều bắt đầu từ ván 1 → trước đây lấy nhầm kết quả ván trước)
        if (m.me) MT.load(m.me);
        const key = rk(m.room, m.round); srv.rw[key] = m.rep;
        if (srv.shown[key] === 'prov' && m.room === roomId && lastEnd && rk(m.room, lastEnd.round) === key) {   // bảng tạm đang/đã hiện → điền ELO + thưởng
          srv.shown[key] = 1;
          if (!$('sheet').hidden && V && V.status !== 'play' && V.status !== 'start') showResult(lastEnd, m.rep, key, false, true);
          else if (m.rep) toast(`Ván vừa rồi: ELO ${m.rep.delta >= 0 ? '+' : ''}${m.rep.delta}${m.rep.coupons ? ` · +${m.rep.coupons.toLocaleString('vi-VN')}đ` : ''}`);
        }
        else if (m.replay && m.room !== roomId && !srv.shown[key] && !rwSeen(key)) missedResult(m, key);   // rớt mạng đúng lúc ván xong, bàn đã đóng
        renderProf(); srv.boardAt.elo = srv.boardAt.cup = 0; return;   // BXH đọc lại khi mở tab (máy chủ đệm 30 s)
      }
      if (m.t === 'closed') { if (m.me) MT.load(m.me); if (m.week && !m.week.already) setTimeout(() => weekCeremony(m.week), 400); if (m.season) setTimeout(() => seasonCeremony(m.season), m.week ? 4000 : 600); return; }
      if (m.t === 'err' && m.kicked) { kickedPop(); return; }
      if (m.t === 'err') { if (m.fatal) { if (view !== 'home') show('home'); bigPop(`<div class="kick">PHỐ TRÒ CHƠI</div><h2 style="margin:6px 0">Chưa vào được</h2><p class="note">${esc(m.why || 'Không kết nối được máy chủ')}</p><button class="btn btn-yellow big" data-close>ĐÃ HIỂU</button>`); return; } toast(m.why || 'Lỗi máy chủ'); if (m.lock && view === 'search') show('home'); return; }
    }
    if (m.t === 'lobby') { if (view === 'home' && tab === 'play' && !document.hidden && !hostHidden) refreshTables(); return; }
    if (!roomId) return;
    if (m.t === 'state') {
      const prev = V; V = m.state; recvAt = performance.now();
      syncNetLobbyActivity();
      if (view === 'search' && !found && V.seats[0] && V.seats[1]) onFound();
      if (prev && prev.status === 'start' && V.status === 'play') S.start();
      if (V.status === 'start' && V.round !== seenRound) { seenRound = V.round; $('sheet').hidden = true; pending = null; if (RP) stopReplay(); }
      if (view === 'match') render();
    } else if (m.t === 'evt') onEvt(m.evt, m.replay);
  });
  function onEvt(e, replay) {
    if (e.k === 'move') {
      const mineMv = V && V.you >= 0 && V.g && V.g.side[V.you] === e.p;
      B.drop(e.x, e.y, e.p); S.place(e.p, !mineMv); buzz(8); pending = null; if (mineMv) sentMv = null;
      if (view === 'match' && !RP) { const c = B.cellCenter(e.x, e.y); FX.burst(c.x, c.y, { n: mineMv ? 8 : 5, size: Math.max(2, c.cell * 0.12), speed: c.cell * 4, g: 0, life: 0.35, colors: e.p === 1 ? ['#ff8a73', '#ffd2c4'] : ['#8fd0ff', '#d6efff'] }); }
      if (e.tags && e.tags.length) floatTag(e);
    }
    else if (e.k === 'undo') { toast(`Đã đi lại ${e.n} nước`); S.undo(); }
    else if (e.k === 'undoreq' && V && e.seat !== V.you && V.you >= 0) { S.pop(); ask('Đối thủ xin đi lại', 'Cho đối thủ gỡ nước vừa đánh?', 'ĐỒNG Ý').then((ok) => net.act({ a: 'undoAns', ok })); }
    else if (e.k === 'undoreq' && V && e.seat === V.you) toast('Đã gửi lời xin đi lại');
    else if (e.k === 'emo') bubble(e.seat, e.e);
    else if (e.k === 'sys') {
      toast(e.text);
      // đối thủ rớt mạng giữa ván: giữ lời báo ở dòng trạng thái (toast chỉ 1,8 s, máy chủ chờ tới 30 s)
      const gm = /mất kết nối · chờ tối đa (\d+)/.exec(e.text);
      if (gm) oppGone = { text: e.text.split(' · ')[0], until: Date.now() + gm[1] * 1000 };
      else if (/kết nối lại/.test(e.text)) oppGone = null;
      if (view === 'match') render();
    }
    else if (e.k === 'drawoffer' && V && e.seat !== V.you && V.you >= 0) { S.notify(); askDraw(e.seat); }
    else if (e.k === 'end') {
      cancelAutoBot(true);
      const ek = rk(roomId, e.round); if (endSeen.has(ek) || (replay && rwSeen(ek))) { endSeen.add(ek); return; } endSeen.add(ek);   // máy chủ gửi lại sự kiện kết thúc khi nối lại (đã xem thì thôi)
      oppGone = null; sentMv = null;
      if (e.void) {   // đối thủ rời lúc đếm ngược: ván huỷ, không ai bị trừ điểm → xếp hạng thì tự tìm trận khác
        S.pop(); toast(e.reason);
        if (V && V.you >= 0 && e.mode === 'ranked') setTimeout(() => { if (roomId && (!V || (V.status !== 'play' && V.status !== 'start'))) { net.leave(); roomId = null; V = null; $('sheet').hidden = true; show('home'); quickRanked(); } }, 900);
        if (view === 'match') render();
        return;
      }
      B.win();
      const mine = V && V.you >= 0 ? V.seats[V.you] : null;
      const win = mine && e.winner === mine.id;
      if (!e.winner) S.draw(); else if (!mine) S.pop(); else if (win) { S.win(); buzz([20, 40, 20]); } else S.lose();
      S.tension(0);
      if (e.line && e.line.length && view === 'match') {   // chạy dọc 5 quân thắng
        e.line.forEach(([lx, ly], i) => setTimeout(() => { const c = B.cellCenter(lx, ly); FX.burst(c.x, c.y, { n: win || !mine ? 10 : 4, size: c.cell * 0.14, speed: c.cell * 5, g: 120, life: 0.6, colors: win || !mine ? ['#ffd84a', '#fff6c0', '#fff'] : ['#9a8fb0', '#5d5470'] }); }, reduce ? 0 : i * 90));
      }
      if (win) setTimeout(() => FX.confetti(), reduce ? 0 : 500);
      const rep = mine && !SRV ? MT.record(e, net.self.id) : null;
      lastEnd = e;
      if (!reduce && win && document.body.animate) document.body.animate([{ transform: 'translate(2px,0)' }, { transform: 'translate(-2px,1px)' }, { transform: 'none' }], { duration: 160, easing: 'steps(3)' });
      setTimeout(() => {
        if (!V || V.status === 'play' || V.status === 'start') return;   // đối thủ rời/rớt mạng: bàn đã về 'wait' nhưng ván vừa xong vẫn phải hiện kết quả
        if (!SRV || !mine || e.mode !== 'ranked') return showResult(e, rep, ek);   // máy chủ chỉ gửi 'rw' cho ván xếp hạng: bàn thường hiện ngay
        if (srv.rw[ek]) { srv.shown[ek] = 1; return showResult(e, srv.rw[ek], ek); }
        // 19/11: chưa có ELO/thưởng từ máy chủ vẫn hiện THẮNG/THUA ngay (trước chờ 'rw' — máy chủ ghi D1 lỗi là không bao giờ hiện); 'rw' tới thì điền vào
        srv.shown[ek] = 'prov'; showResult(e, null, ek, true);
      }, reduce ? 200 : e.line && e.line.length ? 1400 : 350);   // thắng do đối thủ thoát/hết giờ/đầu hàng: không có tia 5 quân → hiện gần như ngay
    }
  }

  let oppGone = null, drawAsk = null;
  /* ---------- kết nối (15/11): báo rõ mất mạng / đang gửi thay vì để người chơi bấm mà không thấy gì ---------- */
  let sentMv = null, netDownAt = 0, lostPop = null, busyOn = false;
  const endSeen = new Set(), rk = (room, round) => room + ':' + round;
  const SEEN_KEY = 'caro.rwSeen';
  function rwSeen(key, mark) {
    let a = []; try { a = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch (e) { a = []; }
    if (!mark) return a.includes(key);
    if (!a.includes(key)) { a.push(key); try { localStorage.setItem(SEEN_KEY, JSON.stringify(a.slice(-20))); } catch (e) { /* tuỳ chọn */ } }
    return true;
  }
  let autoBotOn = false, autoBotTimer = 0, autoBotTurnKey = '', autoBotReqId = 0, workerMsgSeq = 0;
  let masterWorker = null, masterWorkerBroken = false;
  const masterWorkerCbs = new Map();
  function ensureMasterWorker() {
    if (masterWorkerBroken || typeof Worker === 'undefined') return null;
    if (masterWorker) return masterWorker;
    try {
      masterWorker = new Worker('master-worker.js');
      masterWorker.onmessage = (e) => {
        const d = e.data;
        if (!d || !masterWorkerCbs.has(d.id)) return;
        const cb = masterWorkerCbs.get(d.id);
        masterWorkerCbs.delete(d.id);
        cb(d.move || null);
      };
      masterWorker.onerror = () => {
        masterWorkerBroken = true;
        try { if (masterWorker) masterWorker.terminate(); } catch (_) { /* ignore */ }
        masterWorker = null;
        const pendingCbs = [...masterWorkerCbs.values()];
        masterWorkerCbs.clear();
        for (const cb of pendingCbs) cb(null);
      };
      return masterWorker;
    } catch (_) {
      masterWorkerBroken = true;
      masterWorker = null;
      return null;
    }
  }
  function runMasterBotAsync(b, side, block2, budget, cb) {
    const C = window.Caro;
    const w = ensureMasterWorker();
    if (!w) {
      const mv = C && typeof C.masterMove === 'function'
        ? C.masterMove(b, side, block2, budget)
        : (C ? C.bestMove(b, side, 'kho', Math.random, block2) : null);
      cb(mv);
      return;
    }
    const id = ++workerMsgSeq;
    let settled = false;
    const guardTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      masterWorkerCbs.delete(id);
      const mv = C && typeof C.masterMove === 'function'
        ? C.masterMove(b, side, block2, Math.min(240, budget))
        : (C ? C.bestMove(b, side, 'kho', Math.random, block2) : null);
      cb(mv);
    }, budget + 900);
    masterWorkerCbs.set(id, (mv) => {
      if (settled) return;
      settled = true;
      clearTimeout(guardTimer);
      if (mv && Number.isInteger(mv.x) && Number.isInteger(mv.y)) { cb(mv); return; }
      const fb = C && typeof C.masterMove === 'function'
        ? C.masterMove(b, side, block2, Math.min(220, budget))
        : (C ? C.bestMove(b, side, 'kho', Math.random, block2) : null);
      cb(fb);
    });
    try {
      w.postMessage({
        id,
        board: { n: b.n || 15, cells: Array.from(b.cells), moves: b.moves || [] },
        side,
        block2,
        budget,
      });
    } catch (_) {
      if (settled) return;
      settled = true;
      clearTimeout(guardTimer);
      masterWorkerCbs.delete(id);
      const mv = C && typeof C.masterMove === 'function'
        ? C.masterMove(b, side, block2, budget)
        : (C ? C.bestMove(b, side, 'kho', Math.random, block2) : null);
      cb(mv);
    }
  }
  function botBudgetAndDelay(rem, tc, mc) {
    if (rem > 0 && rem < 9000) return { budget: 110, targetMs: 180 + Math.random() * 140 };
    if (rem > 0 && rem < 18000) return { budget: 240, targetMs: 360 + Math.random() * 240 };
    if (mc <= 1) return { budget: 160, targetMs: 420 + Math.random() * 340 };
    const id = tc && tc.id ? tc.id : 'rapid';
    if (id === 'blitz' || (tc && tc.base && tc.base <= 75)) {
      return {
        budget: (rem > 0 && rem < 25000) ? 280 : 440,
        targetMs: 560 + Math.random() * 480,
      };
    }
    if (id === 'classic' || (tc && tc.perMove)) {
      return {
        budget: (rem > 0 && rem < 14000) ? 300 : 720,
        targetMs: 740 + Math.random() * 540,
      };
    }
    if (id === 'slow' || (tc && tc.base && tc.base >= 240)) {
      return {
        budget: (rem > 0 && rem < 45000) ? 460 : 1080,
        targetMs: 920 + Math.random() * 680 + (Math.random() < 0.12 ? 320 : 0),
      };
    }
    return {
      budget: (rem > 0 && rem < 35000) ? 380 : 840,
      targetMs: 800 + Math.random() * 620 + (Math.random() < 0.12 ? 260 : 0),
    };
  }
  function cancelAutoBot(clearTurn) {
    if (autoBotTimer) { clearTimeout(autoBotTimer); autoBotTimer = 0; }
    autoBotReqId++;
    if (clearTurn) autoBotTurnKey = '';
  }
  function ensureBotBtn() {
    const mtop = document.querySelector('#match .mtop');
    if (!mtop) return null;
    let el = $('mBotAssist');
    if (!isAdminUser() || (V && V.you < 0)) {
      if (el) el.remove();
      if (!isAdminUser() && autoBotOn) { autoBotOn = false; cancelAutoBot(true); }
      return null;
    }
    if (!el) {
      el = document.createElement('button');
      el.type = 'button';
      el.id = 'mBotAssist';
      el.className = 'btn sm bot-assist-btn';
      el.onclick = () => { S.click(); setAutoBot(!autoBotOn); };
      mtop.appendChild(el);
    }
    el.classList.toggle('on', autoBotOn);
    el.setAttribute('aria-pressed', String(autoBotOn));
    el.textContent = autoBotOn ? 'BOT HỘ: BẬT' : 'BOT HỘ: TẮT';
    return el;
  }
  function setAutoBot(on, silent) {
    if (!isAdminUser()) on = false;
    autoBotOn = !!on;
    cancelAutoBot(true);
    ensureBotBtn();
    if (!autoBotOn) {
      if (!silent) toast('Đã tắt Bot đánh hộ');
      return;
    }
    if (!silent) toast('Đã bật Bot Đại Kiện Tướng đánh hộ');
    maybeScheduleAutoBot();
  }
  function maybeScheduleAutoBot() {
    if (!autoBotOn || !isAdminUser()) { cancelAutoBot(true); return; }
    if (view !== 'match' || RP || !V || V.status !== 'play' || V.you < 0 || !V.g) { cancelAutoBot(true); return; }
    if (!myTurn()) { cancelAutoBot(true); return; }
    if (sentMv || (SRV && netDownAt)) return;
    const turnKey = [roomId, V.round, V.g.moves, V.g.turn].join(':');
    if (autoBotTurnKey === turnKey) return;
    cancelAutoBot(false);
    autoBotTurnKey = turnKey;
    const reqTicket = autoBotReqId;
    const myClock = clockOf(V.you);
    const mc = V.g.moves || 0;
    const { budget, targetMs } = botBudgetAndDelay(myClock, V.tc, mc);
    const startJitter = (myClock > 0 && myClock < 9000) ? 16 : (36 + Math.random() * 44);
    autoBotTimer = setTimeout(() => {
      autoBotTimer = 0;
      if (reqTicket !== autoBotReqId || !autoBotOn || !isAdminUser() || view !== 'match' || RP || !V || V.status !== 'play' || !myTurn() || sentMv) return;
      const curKey = [roomId, V.round, V.g.moves, V.g.turn].join(':');
      if (curKey !== turnKey) return;
      const C = window.Caro;
      if (!C) return;
      const b = C.newBoard(15);
      if (Array.isArray(V.g.hist) && V.g.hist.length) {
        for (const [hx, hy, hp] of V.g.hist) C.play(b, hx, hy, hp);
      } else if (V.g.cells) {
        for (let i = 0; i < 225; i++) {
          if (V.g.cells[i]) {
            b.cells[i] = V.g.cells[i];
            b.moves.push({ x: i % 15, y: (i / 15) | 0, p: V.g.cells[i] });
          }
        }
      }
      const mySide = V.g.side[V.you];
      if (!mySide) return;
      const block2 = V.mode === 'ranked' ? true : V.block2 !== false;
      const thinkStart = performance.now();
      runMasterBotAsync(b, mySide, block2, budget, (mv) => {
        if (reqTicket !== autoBotReqId || !autoBotOn || !isAdminUser() || view !== 'match' || RP || !V || V.status !== 'play' || !myTurn() || sentMv) return;
        if ([roomId, V.round, V.g.moves, V.g.turn].join(':') !== turnKey) return;
        if (!mv || !Number.isInteger(mv.x) || !Number.isInteger(mv.y) || mv.x < 0 || mv.y < 0 || mv.x >= 15 || mv.y >= 15 || V.g.cells[mv.y * 15 + mv.x] !== 0) {
          autoBotTurnKey = '';
          return;
        }
        const remainWait = Math.max(0, targetMs - (performance.now() - thinkStart));
        const commitMove = () => {
          autoBotTimer = 0;
          if (reqTicket !== autoBotReqId || !autoBotOn || !isAdminUser() || view !== 'match' || RP || !V || V.status !== 'play' || !myTurn() || sentMv) return;
          if ([roomId, V.round, V.g.moves, V.g.turn].join(':') !== turnKey) return;
          if (V.g.cells[mv.y * 15 + mv.x] !== 0) { autoBotTurnKey = ''; return; }
          sendMove(mv.x, mv.y);
        };
        if (remainWait > 20) autoBotTimer = setTimeout(commitMove, remainWait);
        else commitMove();
      });
    }, startJitter);
  }
  function sendMove(x, y) { cancelAutoBot(false); pending = null; sentMv = { x, y, at: performance.now() }; net.act({ a: 'move', x, y }); render(); }
  function netState(up) {
    if (!up) { if (!netDownAt) netDownAt = Date.now(); }
    else { const was = netDownAt; netDownAt = 0; if (was && Date.now() - was > 1500) toast('Đã kết nối lại máy chủ'); }
    netPill(); if (view === 'match' && V) render();
  }
  // viên báo nhỏ ở mép trên (sảnh / tìm trận); trong ván dùng dòng trạng thái trên bàn cờ
  function netPill() {
    let el = $('netPill');
    const on = SRV && netDownAt && Date.now() - netDownAt > 1200 && view !== 'match';
    if (!on) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.id = 'netPill'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = view === 'search' ? 'Mất mạng · đang nối lại…' : 'Mất kết nối · đang nối lại…';
    el.hidden = false;
  }
  setInterval(netPill, 1000);
  // báo game chủ đang trong ván: bấm ✕ khung Phố Trò Chơi sẽ hỏi lại (đóng = rời bàn)
  function syncBusy() {
    const on = !!(view === 'match' && V && V.you >= 0 && (V.status === 'play' || V.status === 'start'));
    if (on !== busyOn) { busyOn = on; if (S.embedded) S.tell('busy', { on, text: on ? (V.mode === 'ranked' ? 'Đang đấu xếp hạng' : 'Đang đấu Cờ Caro') : '' }); }
  }
  function missedResult(m, key) {
    const r = m.rep; if (!r) return;
    rwSeen(key, true); srv.shown[key] = 1;
    if (lostPop) { lostPop.remove(); lostPop = null; }
    const cls = r.res === 'W' ? 'THẮNG' : r.res === 'L' ? 'THUA' : 'HOÀ';
    bigPop(`<div class="kick">CỜ CARO · VÁN VỪA RỒI</div><h2 class="cer">${cls}</h2><p class="note">${esc(m.reason || '')}</p>
      <p class="note"><b>ELO ${r.delta >= 0 ? '+' : ''}${r.delta}</b>${r.coupons ? ` · +${r.coupons.toLocaleString('vi-VN')}đ vào Ví Caro` : ''}</p>${r.note ? `<p class="note">${esc(r.note)}</p>` : ''}
      <p class="note">Mạng bị gián đoạn đúng lúc ván kết thúc nên bạn chưa xem kết quả.</p><button class="btn btn-yellow big" data-close>ĐÃ HIỂU</button>`);
  }
  function kickedPop() {
    if (view !== 'home') { roomId = null; V = null; $('sheet').hidden = true; show('home'); }
    const ov = bigPop(`<div class="kick">PHỐ TRÒ CHƠI</div><h2 style="margin:6px 0">Đang mở ở nơi khác</h2><p class="note">Cờ Caro của tài khoản này vừa được mở ở tab hoặc thiết bị khác nên ở đây đã tạm ngắt. Mỗi tài khoản chỉ chơi ở một nơi.</p>
      <div class="acts"><button class="btn btn-gray" data-close>ĐỂ SAU</button><button class="btn btn-yellow" data-retake>DÙNG Ở ĐÂY</button></div>`);
    ov.addEventListener('click', (e) => { if (e.target.closest('[data-retake]')) { ov.remove(); toast('Đang kết nối lại…'); net.reconnect(); } });
  }
  // đối thủ xin hoà → hộp hỏi ĐỒNG Ý / KHÔNG; lời xin hết hạn khi có người đi quân → hộp tự đóng, bấm muộn không thành lời xin mới
  /* 19/11: đối thủ xin hoà → KHÔNG mở hộp thoại che bàn cờ nữa (người sắp thua từng spam xin hoà để hộp hỏi che bàn tới khi
     người sắp thắng hết 30 giây/nước). Trả lời bằng 2 nút ở thanh dưới bàn cờ; cứ đánh tiếp = từ chối. Máy chủ cho xin 1 lần/ván. */
  function askDraw() { toast('Đối thủ xin hoà · trả lời ở nút dưới bàn cờ (đánh tiếp = từ chối)'); if (view === 'match') render(); }
  const myTurn = () => V && V.status === 'play' && V.you >= 0 && V.g && V.g.side[V.you] === V.g.turn;
  // người đang tới lượt: quỹ giờ còn lại (19/11 bỏ trần 30 giây/nước; máy chủ cũ còn gửi moveLeft thì vẫn lấy hạn gần nhất)
  const clockOf = (seat) => { if (!V || !V.g) return 0; const c = V.g.clock[seat]; if (V.g.running !== seat) return c; const el = performance.now() - recvAt, bank = Math.max(0, c - el); return V.g.moveLeft != null && !(V.seats[seat] && V.seats[seat].bot) ? Math.min(bank, Math.max(0, V.g.moveLeft - el)) : bank; };
  const fmt = (ms) => { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };
  const tcText = (t) => (!t ? '' : t.perMove ? `${t.perMove} giây/nước` : `${t.base / 60} phút + ${t.inc} giây/nước`);
  /* Thế nguy: 4 quân còn 1 đầu mở, hoặc 3 quân mở 2 đầu (chỉ báo, không chỉ ô chặn) */
  function threats(cells, p) {
    const out = [];
    for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
      if (cells[y * 15 + x] !== p) continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        const px = x - dx, py = y - dy;
        if (px >= 0 && py >= 0 && px < 15 && py < 15 && cells[py * 15 + px] === p) continue;
        const run = []; let i = 0;
        while (x + dx * i >= 0 && y + dy * i >= 0 && x + dx * i < 15 && y + dy * i < 15 && cells[(y + dy * i) * 15 + x + dx * i] === p) { run.push([x + dx * i, y + dy * i]); i++; }
        const end = (ax, ay) => ax >= 0 && ay >= 0 && ax < 15 && ay < 15 && cells[ay * 15 + ax] === 0;
        const open = (end(px, py) ? 1 : 0) + (end(x + dx * i, y + dy * i) ? 1 : 0);
        if ((run.length === 4 && open >= 1) || (run.length === 3 && open === 2)) out.push(...run);
      }
    }
    return out;
  }

  function hud(el, seat) {
    const s = V && V.seats[seat];
    if (!s) { el.classList.remove('turn', 'low'); el.classList.add('idle'); el.innerHTML = `<div class="ava">${ava('f_none', 1, 2)}</div><div><div class="nm" style="color:var(--bar-muted)">Ghế trống</div><div class="sub"><small style="font:600 12px var(--font);color:var(--bar-muted)">Chờ người vào bàn…</small></div></div><div></div><div></div>`; return; }
    const g = V.g, side = g ? g.side[seat] : 0, turn = V.status === 'play' && side === g.turn;
    el.classList.toggle('turn', !!turn); el.classList.toggle('idle', !turn);
    const own = g && V.status === 'play' ? threats(g.cells, side) : [];
    const warn = own.length ? (seat === V.you ? '<span class="tag gold tagwarn">SẮP THẮNG</span>' : '<span class="tag red tagwarn">NGUY!</span>') : '';
    el.innerHTML = `<div class="ava">${ava(s.frame, s.av || s.look, seat === mySeat() ? 3 : 2, { side: side === 1 ? 'x' : side === 2 ? 'o' : null, anim: Math.floor(performance.now() / 125) })}</div>
      <div style="min-width:0"><div class="nm">${esc(s.name)}${seat === V.you ? ' <span class="tag gold">BẠN</span>' : ''}${s.ai ? ' <span class="tag violet">AI</span>' : s.bot ? ' <span class="tag">bot</span>' : ''}</div>
        <div class="sub">${ribbon(s.title)}${rankChip(s.elo, 1)}${V.mode !== 'ranked' ? `<span class="tag">Thắng ${s.wins}</span>` : ''}</div></div>
      <div class="side">${side ? P.icon(side === 1 ? 'x' : 'o', 2) : ''}</div>
      <div class="clock lcd" data-clock="${seat}">${fmt(clockOf(seat))}</div>
      <div class="tbar"><i data-bar="${seat}"></i></div>${warn}`;
  }
  const mySeat = () => (V && V.you >= 0 ? V.you : 1);
  let hudKey = '';
  function render() {
    if (!V || RP) return;
    const me = mySeat(), op = 1 - me, g = V.g;
    $('mTitle').innerHTML = V.mode === 'ranked' ? `<b>XẾP HẠNG</b> · Ván ${V.round || 1}` : `<b>BÀN THƯỜNG</b> · ${V.block2 ? 'chặn 2 đầu' : 'không chặn'}${V.seats[0] && V.seats[1] ? ` · ${V.seats[me].wins}–${V.seats[op].wins}` : ''}`;
    $('mSpec').innerHTML = V.spec ? `<span class="tag">${V.spec} xem</span>` : '';
    const k = [V.status, g && g.turn, g && g.moves, V.seats.map((s) => s && s.id).join(), V.round].join('|');
    if (k !== hudKey) { hud($('hTop'), op); hud($('hMe'), me); hudKey = k; }
    const cells = g ? g.cells : null, hist = g ? g.hist : [];
    const last = g && g.last ? { x: g.last.x, y: g.last.y, p: cells[g.last.y * 15 + g.last.x] } : null;
    const prev = hist.length > 1 ? { x: hist[hist.length - 2][0], y: hist[hist.length - 2][1] } : null;
    const mine = V.you >= 0 && g ? g.side[V.you] : 0;
    const winMine = g && g.winner ? g.winner === (V.seats[V.you] || {}).id : null;
    const thr = g && V.status === 'play' && mine ? threats(cells, 3 - mine) : [];
    const thrMine = g && V.status === 'play' && mine ? threats(cells, mine) : [];
    zoomTrack();
    if (sentMv && (!myTurn() || (cells && cells[sentMv.y * 15 + sentMv.x]) || performance.now() - sentMv.at > 25000)) sentMv = null;   // đã vào bàn / hết lượt / quá lâu
    const mark = pending || sentMv;
    B.set({ cells, last, prev, line: g && g.line, winMine: V.you < 0 ? true : winMine, myTurn: myTurn(), ghost: ghost && { ...ghost, p: mine }, pending: mark && { x: mark.x, y: mark.y, p: mine },
      threat: thr.length ? thr : thrMine, threatMine: !thr.length && thrMine.length > 0 });
    $('desk').classList.toggle('wait', !myTurn());
    const ban = $('banner'), turnMine = myTurn();
    if (turnMine && !lastTurnMine && V.g && V.g.moves) { S.turn(); buzz(10); }
    if (thr.length > lastThr && V.status === 'play') S.threat(false); else if (thrMine.length > lastThrMine && V.status === 'play') S.threat(true);
    lastThr = thr.length; lastThrMine = thrMine.length;
    lastTurnMine = turnMine;
    ban.className = 'banner' + (turnMine ? ' go' : '') + (oppGone && V.status === 'play' ? ' warn' : '');
    ban.textContent = V.status === 'wait' ? 'Chờ đối thủ…' : V.status === 'start' ? 'Chuẩn bị…' : V.status === 'end' ? 'Ván đã xong' : V.you < 0 ? 'Đang xem trận' : turnMine ? (pending ? (lastPtr === 'mouse' ? '▼ Bấm để đánh' : '▼ Chạm lại ô đó hoặc bấm ĐÁNH') : `▼ LƯỢT BẠN · ${lastPtr === 'mouse' ? 'bấm để đánh' : 'chạm hoặc giữ-kéo để chọn ô'}`) : 'Đối thủ đang nghĩ…';
    const n = V.status === 'start' ? Math.ceil(V.startIn / 1000 - (performance.now() - recvAt) / 1000) : 0;
    if (oppGone && V.status === 'play') ban.textContent = `⚠ ${oppGone.text} · còn ${Math.max(0, Math.ceil((oppGone.until - Date.now()) / 1000))} giây`;
    const down = SRV && netDownAt && Date.now() - netDownAt > 800;
    if (down && V.status !== 'end') { ban.className = 'banner warn'; ban.textContent = V.you >= 0 && (V.status === 'play' || V.status === 'start') ? '⚠ Mất kết nối · đang nối lại (máy chủ giữ chỗ 30 giây)…' : '⚠ Mất kết nối · đang nối lại…'; }
    else if (sentMv && V.status === 'play' && performance.now() - sentMv.at > 700) ban.textContent = `Đang gửi nước ${'ABCDEFGHIJKLMNO'[sentMv.x]}${15 - sentMv.y}…`;
    syncBusy();
    $('count').textContent = V.status === 'start' ? (n > 0 ? n : 'ĐÁNH!') : '';
    if (V.status === 'start' && n !== lastCount) { lastCount = n; if (n > 0) S.count(); }
    $('waitmsg').innerHTML = V.status === 'wait' ? '<div class="pn" style="padding:10px 14px;font:800 15px var(--display)">Chờ đối thủ vào bàn…</div>' : '';
    $('hist').innerHTML = `<div class="pn-hd" style="margin:-8px -8px 6px">NƯỚC ĐI</div>` + (hist.length ? hist.slice(-16).map((m, i, a) => `<div>${hist.length - a.length + i + 1}. <b style="color:${m[2] === 1 ? '#ff8a73' : '#8fd0ff'}">${m[2] === 1 ? 'X' : 'O'}</b> ${'ABCDEFGHIJKLMNO'[m[0]]}${15 - m[1]}</div>`).join('') : '<div>Chưa có nước nào</div>');
    if (drawAsk && !(V.status === 'play' && V.drawOffer != null && V.drawOffer !== V.you)) { drawAsk.remove(); drawAsk = null; }
    renderDock(); tickClocks(); ensureBotBtn(); maybeScheduleAutoBot();
  }
  let dockKey = '';
  function renderDock() {
    const used = !!(V.g && V.g.drawUsed && V.you >= 0 && V.g.drawUsed[V.you]);
    const key = [V.status, V.you, V.seats.map((s) => !!s).join(), V.drawOffer, V.mode, !!(pending && myTurn()), used].join('|');
    if (key === dockKey) return; dockKey = key;
    let h = '';
    if (V.status === 'wait' && V.you >= 0) h = `<button class="ibtn" data-m="more" aria-label="Thêm">⋯</button>`;
    else if (V.you < 0) h = `<button class="btn btn-violet" data-m="emo">CẢM XÚC</button><button class="btn btn-gray" data-m="leave">VỀ SẢNH</button>`;
    else {
      const offered = V.drawOffer != null && V.drawOffer !== V.you;
      h = pending && myTurn()
        ? `<button class="btn btn-gray" data-m="cancelmv">HUỶ</button><button class="btn btn-yellow go-mv" data-m="play">ĐÁNH ${'ABCDEFGHIJKLMNO'[pending.x]}${15 - pending.y} ✓</button><button class="ibtn" data-m="more" aria-label="Thêm">⋯</button>`
        : `${offered ? '<button class="btn btn-gray" data-m="drawNo">TỪ CHỐI HOÀ</button>' : '<button class="btn btn-violet" data-m="emo">CẢM XÚC</button>'}<button class="btn ${offered ? 'btn-yellow' : 'btn-gray'}" data-m="draw" ${V.status !== 'play' || (!offered && used) ? 'disabled' : ''}>${offered ? 'ĐỒNG Ý HOÀ' : V.drawOffer === V.you || used ? 'ĐÃ XIN HOÀ' : 'XIN HOÀ'}</button><button class="ibtn" data-m="more" aria-label="Thêm">⋯</button>`;
    }
    $('mdock').innerHTML = h;
  }
  function tickClocks() {
    if (!V) return;
    const full = V.tc ? (V.tc.perMove || V.tc.base) * 1000 : 1;
    document.querySelectorAll('[data-clock]').forEach((el) => {
      const i = Number(el.dataset.clock), ms = clockOf(i), sec = Math.ceil(ms / 1000), active = V.status === 'play' && V.g && V.g.running === i;
      el.textContent = fmt(ms);
      const bar = document.querySelector(`[data-bar="${i}"]`);
      const fullI = active && V.g.moveLimit ? Math.min(full, V.g.moveLimit) : full;
      if (bar) { bar.style.transform = `scaleX(${Math.min(1, ms / fullI)})`; bar.className = sec <= 10 ? 'bad' : sec <= 30 ? 'warn' : ''; }
      const h = el.closest('.hud'); if (h) h.classList.toggle('low', active && sec <= 10);
      if (active && i === V.you && sec <= 10 && sec !== lastTick) { lastTick = sec; S.tick(sec <= 3); if (sec <= 3) buzz(10); }
      if (active && i === V.you) S.tension(sec <= 10 ? 1 : sec <= 30 ? 0.55 : 0);
    });
  }
  setInterval(() => { if (view === 'match' && V) { tickClocks(); if (V.status === 'start' || (oppGone && V.status === 'play') || netDownAt || sentMv) render(); } }, 250);

  /* ---------------------------------------------------------------- bàn cờ: thao tác */
  const cv = $('cv');
  /* Điện thoại: ô cờ nhỏ hơn đầu ngón tay → giữ & kéo để ngắm (kính lúp hiện phía trên ngón), thả ra là chọn ô,
     rồi chạm lại ô đó hoặc bấm nút ĐÁNH ở dưới. Chạm nhanh vẫn như cũ: chạm 1 lần chọn, chạm lần 2 đánh. */
  const loupe = document.createElement('canvas'); loupe.className = 'loupe'; loupe.hidden = true; loupe.setAttribute('aria-hidden', 'true'); document.body.appendChild(loupe);
  let aim = null, skipClick = false;
  function drawLoupe(px, py) {
    const r = cv.getBoundingClientRect(), k = cv.width / r.width, sz = 128, d = Math.min(2, devicePixelRatio || 1);
    if (loupe.width !== sz * d) { loupe.width = loupe.height = sz * d; loupe.style.width = loupe.style.height = sz + 'px'; }
    const cell = B.cellCenter(0, 0).cell, span = cell * 3.4 * k, sx = (px - r.left) * k - span / 2, sy = (py - r.top) * k - span / 2;
    const x = loupe.getContext('2d'); x.imageSmoothingEnabled = true; x.clearRect(0, 0, loupe.width, loupe.height);
    x.save(); x.beginPath(); x.arc(loupe.width / 2, loupe.height / 2, loupe.width / 2 - 2 * d, 0, 6.283); x.clip();
    x.fillStyle = '#efe6cf'; x.fillRect(0, 0, loupe.width, loupe.height); x.drawImage(cv, sx, sy, span, span, 0, 0, loupe.width, loupe.height); x.restore();
    const above = py - sz - 34 < 8 ? py + 40 : py - sz - 34;
    loupe.style.left = Math.max(6, Math.min(innerWidth - sz - 6, px - sz / 2)) + 'px'; loupe.style.top = above + 'px';
  }
  cv.addEventListener('pointerdown', (e) => {
    lastPtr = e.pointerType || 'mouse';
    if (e.pointerType === 'mouse' || !myTurn()) return;
    aim = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), on: false };
  });
  cv.addEventListener('pointermove', (e) => {
    if (!aim || e.pointerId !== aim.id) return;
    if (!aim.on && (Math.hypot(e.clientX - aim.x, e.clientY - aim.y) > 8 || performance.now() - aim.t > 220)) { aim.on = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } loupe.hidden = false; }
    if (!aim.on) return;
    e.preventDefault();
    const c = B.cellAt(e.clientX, e.clientY);
    if (c && !V.g.cells[c.y * 15 + c.x] && (!pending || pending.x !== c.x || pending.y !== c.y)) { pending = c; S.click(); buzz(4); render(); }
    drawLoupe(e.clientX, e.clientY);
  });
  const endAim = (e) => { if (!aim || (e && e.pointerId !== aim.id)) return; if (aim.on) { skipClick = performance.now(); loupe.hidden = true; render(); } aim = null; };
  cv.addEventListener('pointerup', endAim); cv.addEventListener('pointercancel', (e) => { endAim(e); loupe.hidden = true; });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !myTurn()) return;
    const c = B.cellAt(e.clientX, e.clientY);
    if ((c && c.x + ',' + c.y) !== (ghost && ghost.x + ',' + ghost.y)) { ghost = c; render(); }
  });
  cv.addEventListener('pointerleave', () => { ghost = null; if (V) render(); });
  cv.addEventListener('click', (e) => {
    if (skipClick && performance.now() - skipClick < 450) { skipClick = 0; return; }   // click do thả kính lúp (trước đây cờ treo → nuốt lần chạm kế tiếp)
    skipClick = 0;
    if (!myTurn() || sentMv) { if (V && V.status === 'play' && V.you >= 0) S.deny(); return; }
    const c = B.cellAt(e.clientX, e.clientY); if (!c || V.g.cells[c.y * 15 + c.x]) return;
    if (lastPtr === 'mouse' || (pending && pending.x === c.x && pending.y === c.y)) sendMove(c.x, c.y);
    else { pending = c; S.click(); render(); renderDock(true); }
  });
  cv.tabIndex = 0;
  cv.addEventListener('keydown', (e) => {
    if (!myTurn()) return;
    const c = pending || ghost || { x: 7, y: 7 };
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (mv) { e.preventDefault(); pending = { x: Math.max(0, Math.min(14, c.x + mv[0])), y: Math.max(0, Math.min(14, c.y + mv[1])) }; render(); }
    if (e.key === 'Enter' && pending && !sentMv && !V.g.cells[pending.y * 15 + pending.x]) sendMove(pending.x, pending.y);
  });

  /* ---------------------------------------------------------------- dock: cảm xúc, hoà, menu ⋯ */
  const EMOS = ['Hay!', 'GG', 'Nhanh lên!', 'Ăn may thôi', 'Cay quá', 'Hihi', 'Đợi tí…', 'Chặn nè!'];
  function closeTray() { if (tray) { tray.remove(); tray = null; } }
  $('mdock').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const m = b.dataset.m;
    if (b.dataset.emo) { net.act({ a: 'emo', e: b.dataset.emo }); closeTray(); return; }
    if (m === 'emo' || m === 'more') {
      const was = tray && tray.dataset.k === m; closeTray(); if (was) return;
      tray = document.createElement('div'); tray.dataset.k = m;
      if (m === 'emo') { tray.className = 'pn emo-tray'; tray.innerHTML = EMOS.map((x) => `<button data-emo="${x}">${x}</button>`).join(''); }
      else { tray.className = 'pn menu'; tray.innerHTML = `${isAdminUser() && V.status === 'wait' && V.you >= 0 ? `<button class="btn btn-blue sm" data-act="bot">THÊM BOT TEST</button><button class="btn btn-gray sm" data-act="tab">+ MỞ TAB ĐỐI THỦ</button>` : ''}${V.mode === 'casual' && V.you >= 0 ? `<button class="btn btn-blue sm" data-act="undo" ${V.status !== 'play' ? 'disabled' : ''}>XIN ĐI LẠI (${Math.max(0, V.undoMax - ((V.g && (V.g.undoAsk || V.g.undos)[V.you]) || 0))})</button>` : ''}<button class="btn btn-red sm" data-act="resign" ${V.status !== 'play' || V.you < 0 ? 'disabled' : ''}>ĐẦU HÀNG</button><button class="btn btn-gray sm" data-act="leave">RỜI BÀN</button><button class="btn btn-gray sm" data-act="sound">ÂM THANH</button>`; }
      $('mdock').style.position = 'relative'; $('mdock').appendChild(tray); S.click(); return;
    }
    const act = b.dataset.act || m;
    closeTray();
    if (act === 'tab' && isAdminUser()) openTab();
    if (act === 'bot' && isAdminUser()) net.act({ a: 'addbot' });
    if (act === 'undo') net.act({ a: 'undo' });
    if (act === 'draw' && V.status === 'play' && V.drawOffer !== V.you) {   // 19/11: tự xin hoà chỉ 1 lần/ván → hỏi lại cho khỏi bấm nhầm
      if (V.drawOffer == null && !(await ask('Xin hoà?', 'Gửi lời xin hoà tới đối thủ. Họ đồng ý thì ván kết thúc với kết quả <b>hoà</b>. Mỗi ván chỉ xin được <b>1 lần</b>.', 'XIN HOÀ'))) return;
      if (V && V.status === 'play' && V.drawOffer !== V.you) net.act({ a: 'draw' });
    }
    if (act === 'drawNo' && V.drawOffer != null && V.drawOffer !== V.you) { if (drawAsk) { drawAsk.remove(); drawAsk = null; } net.act({ a: 'drawNo' }); }
    if (act === 'resign' && await ask('Đầu hàng ván này?', V.mode === 'ranked' ? 'Bạn sẽ bị tính thua và mất ELO.' : 'Ván này tính thua.', 'ĐẦU HÀNG', true)) net.act({ a: 'resign' });
    if (act === 'leave') leaveMatch();
    if (act === 'sound') soundSheet();
    if (act === 'play' && pending && myTurn() && !sentMv && !V.g.cells[pending.y * 15 + pending.x]) sendMove(pending.x, pending.y);
    if (act === 'cancelmv') { pending = null; S.close(); render(); }
  });
  $('mBack').onclick = () => leaveMatch();
  async function leaveMatch() {
    if (V && V.you >= 0 && (V.status === 'play' || V.status === 'start') && !(await ask('Rời bàn?', 'Đang đấu mà rời là bị xử thua' + (V.mode === 'ranked' ? `, trừ thêm ${RWD.RW.ABANDON.extraElo} ELO${RWD.RW.ABANDON.lockOn ? `; bỏ trận lần 2 trong 24 giờ bị khoá tìm trận ${RWD.RW.ABANDON.locks[1]} phút` : ''}.` : '.') + (V.status === 'start' ? ' (Đang đếm ngược: rời bây giờ thì huỷ ván, không ai bị trừ điểm.)' : ''), 'RỜI BÀN', true))) return;
    if (!SRV && V && V.you >= 0 && V.mode === 'ranked' && (V.status === 'play' || V.status === 'start') && V.seats[1 - V.you]) {
      // người bỏ bàn không còn nhận sự kiện kết thúc → tự ghi thua + phạt ở đây (máy chủ thật xử ở phòng)
      const me = V.seats[V.you], op = V.seats[1 - V.you];
      const rep = MT.record({ winner: op.id, reason: 'bỏ bàn', moves: [], seats: V.seats, mode: 'ranked' }, me.id, { abandon: true });
      if (rep) toast(`Bỏ trận: ${rep.delta} ELO${rep.lockMin ? ` · khoá tìm trận ${rep.lockMin >= 60 ? rep.lockMin / 60 + ' giờ' : rep.lockMin + ' phút'}` : ''}`);
    }
    if (RP) stopReplay(); net.leave(); roomId = null; V = null; $('sheet').hidden = true; closeTray(); show('home');
  }

  /* ---------------------------------------------------------------- kết quả */
  function showResult(e, rep, key, prov, upd) {
    if (key) rwSeen(key, true);
    const mineSeat = V.seats[V.you];
    const cls = !mineSeat || !e.winner ? 'D' : e.winner === mineSeat.id ? 'W' : 'L';
    const wn = e.winner && V.seats.find((s) => s && s.id === e.winner);
    const title = !mineSeat ? (wn ? `${esc(wn.name)} THẮNG` : 'HOÀ') : cls === 'W' ? 'CHIẾN THẮNG!' : cls === 'L' ? 'THUA RỒI' : 'HOÀ CỜ';
    const p = prof(), ranked = rep && rep.ranked;
    const tb = rep ? rep.before.tier : MT.tierOf(p.elo), ta = rep ? rep.after.tier : tb;
    const pctOf = (elo, t) => Math.max(0, Math.min(100, ((elo - t.lo) / Math.max(1, t.hi - t.lo)) * 100));
    const rewards = rep ? [rewardBlock(rep),
      ...rep.newly.map((n) => `<span class="rw" style="--rc:${RC[rarityOf(n.cat, n.it)]}">MỞ KHOÁ: ${esc(n.it.name)}</span>`)].join('') : '';
    $('sheet').innerHTML = `<div class="pn result" role="dialog" aria-modal="true">
      <div class="ribbon-big ${cls}">${title}</div>
      <div class="res-body">
        <div class="res-who">${ava(p.eq.frame, p.av || p.look, 3)}<div><div class="nm">${esc(p.name)}</div><small>${esc(e.reason)} · ${(e.moves || []).length} nước${rep && rep.streak > 1 && cls === 'W' ? ` · chuỗi thắng ${rep.streak}` : ''}</small></div></div>
        ${ranked ? `<div class="res-elo"><span>ELO</span><span class="num" id="eloNum">${rep.before.elo}</span><span class="d ${rep.delta >= 0 ? 'up' : 'down'}">${rep.delta >= 0 ? '+' : ''}${rep.delta} ${rep.delta >= 0 ? '▲' : '▼'}</span></div>
          <div class="elo">${badge(ta, 2)}<b style="font:800 13px var(--display);color:#fff">${esc(ta.label)}</b><div class="elo-bar ${rep.delta < 0 ? 'loss' : ''}"><i id="eloFill" style="width:${pctOf(rep.before.elo, tb)}%"></i></div><span>${ta.hi}</span></div>
          ${ta.idx > tb.idx ? `<div class="tag gold" style="align-self:center;font-size:14px">LÊN BẬC ${esc(ta.name.toUpperCase())}!</div>` : ''}` : `<div class="note">${esc(rep ? rep.note : prov ? 'Đang tính ELO và phần thưởng…' : mineSeat ? 'Bàn thường · không tính ELO, không có thưởng' : 'Bạn đang xem trận này')}</div>`}
        ${rewards ? `<div class="rewards">${rewards}</div>` : ''}
        ${rep && rep.note && ranked ? `<div class="note">${esc(rep.note)}</div>` : ''}
        <div class="acts">${ranked || prov ? '<button class="btn btn-yellow" data-r="next">TÌM TRẬN MỚI</button>' : ''}<button class="btn ${ranked ? 'btn-violet' : 'btn-yellow'}" data-r="again" ${!mineSeat || !V.seats[1 - V.you] ? 'disabled' : ''}>ĐẤU LẠI</button></div>
        <div class="acts"><button class="btn btn-blue sm" data-r="replay">XEM LẠI & PHÂN TÍCH</button><button class="btn btn-gray sm" data-r="look">XEM BÀN</button><button class="btn btn-gray sm" data-r="home">VỀ SẢNH</button></div>
      </div></div>`;
    $('sheet').hidden = false;
    if (!upd) S.open();
    resultFx(rep, ta, tb);
    if (ranked) {
      const a = rep.before.elo, bE = rep.after.elo, t0 = performance.now(), dur = reduce ? 0 : 600;
      const step = () => {
        const k = dur ? Math.min(1, (performance.now() - t0) / dur) : 1;
        const v = Math.round(a + (bE - a) * k);
        if ($('eloNum')) $('eloNum').textContent = v;
        if ($('eloFill')) $('eloFill').style.width = pctOf(v, ta) + '%';
        if (k < 1) requestAnimationFrame(step);
      };
      setTimeout(step, 250);
    }
  }
  /* hiệu ứng bảng kết quả: số thưởng chạy lên, xu bay về, lên/xuống bậc có tiếng + tia sáng riêng */
  function resultFx(rep, ta, tb) {
    if (!rep) return;
    const cards = document.querySelectorAll('#sheet .rwh > b');
    cards.forEach((el, k) => {
      const m = /([+-]?)([\d.]+)/.exec(el.textContent); if (!m) return;
      const to = Number(m[2].replace(/\./g, '')); if (!to) return;
      const t0 = performance.now() + 500 + k * 160, dur = reduce ? 0 : Math.min(900, 300 + to);
      el.textContent = '+0';
      let lastS = 0;
      const step = (now) => { const kk = dur ? Math.max(0, Math.min(1, (now - t0) / dur)) : 1, v = Math.round(to * (1 - Math.pow(1 - kk, 3)));
        el.textContent = '+' + v.toLocaleString('vi-VN'); if (kk > 0 && now - lastS > 70 && kk < 1) { lastS = now; S.countUp(); }
        if (kk < 1) requestAnimationFrame(step); else if (k === 0) FX.burst(...Object.values(center(el)), { n: 10, colors: ['#ff7fa8', '#fff'], speed: 120, size: 4 }); };
      requestAnimationFrame(step);
    });
    if (rep.ranked && ta.idx > tb.idx) setTimeout(() => { S.tierUp(); celebrate(true); const t = document.querySelector('#sheet .elo'); if (t) { const c = center(t); FX.rays(c.x, c.y, { len: 200, n: 12, back: false, a: 0.18 }); } }, reduce ? 0 : 900);
    else if (rep.ranked && ta.idx < tb.idx) setTimeout(() => S.tierDown(), 900);
    if (rep.rw && rep.rw.chest) setTimeout(() => { const ch = document.querySelector('#sheet .rwc.chest'); if (ch) { S.chestOpen(false); FX.sparkle(ch, { n: 16 }); FX.shake(ch, 4); } }, reduce ? 0 : 1300);
  }
  $('sheet').addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    const r = b.dataset.r;
    if (r === 'again') { net.act({ a: 'rematch' }); b.disabled = true; b.textContent = 'CHỜ ĐỐI THỦ…'; }
    if (r === 'look') $('sheet').hidden = true;
    if (r === 'replay') { $('sheet').hidden = true; startReplay(); }
    if (r === 'home') { net.leave(); roomId = null; V = null; $('sheet').hidden = true; show('home'); }
    if (r === 'next') { net.leave(); roomId = null; V = null; $('sheet').hidden = true; quickRanked(); }
    S.click();
  });


  /* ---------------------------------------------------------------- chữ nổi báo nước hay */
  const TAGTXT = { block4: ['CHẶN ĐẸP!', '#ffcf33'], open4: ['TỨ MỞ!', '#ff6b5a'], double: ['THẾ ĐÔI!', '#ff9a2a'], block3: ['Chặn kịp', '#9be7ff'] };
  function floatTag(e) {
    const key = ['open4', 'double', 'block4', 'block3'].find((k) => e.tags.includes(k)); if (!key) return;
    const [txt, col] = TAGTXT[key], c = B.cellCenter(e.x, e.y);
    const d = document.createElement('div'); d.className = 'ftag'; d.textContent = txt; d.style.color = col;
    d.style.left = c.x + 'px'; d.style.top = (c.y - c.cell * 0.6) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1300);
    if (key === 'block4' || key === 'block3') { S.block(); FX.ring(c.x, c.y, { r1: c.cell * 2.2, color: '#8fd0ff', w: 5 }); if (key === 'block4') buzz(15); }
    else { S.pop(); FX.ring(c.x, c.y, { r1: c.cell * 1.8, color: col, w: 4 }); buzz(15); }
  }

  /* ---------------------------------------------------------------- xem lại & phân tích ván */
  let lastEnd = null, RP = null, rpTimer = 0;
  const NOTE = { missBlock: 'HỚ: không chặn nước thắng của đối thủ', missWin: 'HỚ: bỏ lỡ nước thắng ngay' };
  const TAGN = { block4: 'Chặn đẹp', block3: 'Chặn kịp', open4: 'Tạo 4 mở', double: 'Tạo thế đôi' };
  function startReplay() {
    if (!lastEnd || !lastEnd.moves) return;
    cancelAutoBot(true);
    RP = { moves: lastEnd.moves, ana: window.Caro.analyse(lastEnd.moves, lastEnd.block2 !== false), k: lastEnd.moves.length, line: lastEnd.line };
    document.body.classList.add('replay'); drawReplay();
  }
  function stopReplay() { clearInterval(rpTimer); RP = null; document.body.classList.remove('replay'); dockKey = ''; render(); }
  function drawReplay() {
    const { moves, ana, k } = RP, cells = new Array(225).fill(0);
    moves.slice(0, k).forEach(([x, y, p]) => { cells[y * 15 + x] = p; });
    const m = moves[k - 1], a = ana[k - 1];
    B.set({ cells, last: m ? { x: m[0], y: m[1], p: m[2] } : null, prev: null, line: k === moves.length ? RP.line : null, ghost: null, pending: null, threat: [], myTurn: false });
    const lbl = m ? `Nước ${k}/${moves.length} · ${m[2] === 1 ? 'X' : 'O'} ${'ABCDEFGHIJKLMNO'[m[0]]}${15 - m[1]}` : `Bắt đầu · ${moves.length} nước`;
    const note = a ? (a.note ? `<b class="bad">${NOTE[a.note]}</b>` : a.won ? '<b class="good">Nước thắng!</b>' : a.tags.length ? `<b class="good">${a.tags.map((t) => TAGN[t]).join(' · ')}</b>` : '') : '';
    $('banner').innerHTML = `${lbl} ${note}`;
    const keys = ana.filter((x) => x.note || x.tags.includes('block4') || x.tags.includes('double') || x.tags.includes('open4') || x.won);
    $('mdock').innerHTML = `<div class="rpbar pn"><button class="ibtn" data-rp="0" aria-label="Về đầu">⏮</button><button class="ibtn" data-rp="-1" aria-label="Lùi">◀</button>
      <button class="ibtn" data-rp="play" aria-label="Tự chạy">${rpTimer ? '❚❚' : '▶'}</button><button class="ibtn" data-rp="1" aria-label="Tới">▶</button><button class="ibtn" data-rp="end" aria-label="Về cuối">⏭</button>
      <input type="range" min="0" max="${moves.length}" value="${k}" data-rp="seek" aria-label="Tua"><button class="btn btn-gray sm" data-rp="close">ĐÓNG</button></div>`;
    $('hist').innerHTML = `<div class="pn-hd" style="margin:-8px -8px 6px">KHOẢNH KHẮC ĐÁNG CHÚ Ý</div>` + (keys.length ? keys.map((x) => `<button class="km ${x.note ? 'bad' : 'good'} ${x.i === k - 1 ? 'on' : ''}" data-rp="go" data-k="${x.i + 1}">#${x.i + 1} ${x.p === 1 ? 'X' : 'O'} · ${x.note ? NOTE[x.note] : x.won ? 'Nước thắng' : x.tags.map((t) => TAGN[t]).join(', ')}</button>`).join('') : '<div>Ván này không có khoảnh khắc đặc biệt.</div>');
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rp]'); if (!b || !RP) return;
    const v = b.dataset.rp;
    if (v === 'close') return stopReplay();
    if (v === 'play') { if (rpTimer) { clearInterval(rpTimer); rpTimer = 0; } else { if (RP.k >= RP.moves.length) RP.k = 0; rpTimer = setInterval(() => { if (!RP) return; RP.k++; S.place(RP.moves[RP.k - 1][2]); if (RP.k >= RP.moves.length) { clearInterval(rpTimer); rpTimer = 0; } drawReplay(); }, 650); } }
    else if (v === 'go') RP.k = Number(b.dataset.k);
    else if (v === '0') RP.k = 0; else if (v === 'end') RP.k = RP.moves.length;
    else if (v === '1' || v === '-1') RP.k = Math.max(0, Math.min(RP.moves.length, RP.k + Number(v)));
    else return;
    drawReplay();
  });
  document.addEventListener('input', (e) => { if (e.target.dataset && e.target.dataset.rp === 'seek' && RP) { RP.k = Number(e.target.value); drawReplay(); } });


  /* ================================================================ PHẦN THƯỞNG */
  const fmtLeft = (ms) => { const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60; return d ? `${d} ngày ${h} giờ` : h ? `${h} giờ ${m} phút` : `${m} phút`; };
  const bar = (v, max, cls) => `<div class="bar ${cls || ''}"><i style="width:${Math.max(0, Math.min(100, (v / max) * 100))}%"></i></div>`;
  function rewardHub() {
    const p = prof(), D = MT.daily(), CP = RWD.RW.COUPON, X = RWD.RW.XU, need = RWD.RW.CHEST.winsNeeded;
    const pl = RWD.passLevel(p.pass.xp), claimable = RWD.PASS_REWARDS.filter((r) => r.lv <= pl.lv && !p.pass.claimed.includes(r.lv)).length;
    const nx = RWD.PASS_REWARDS[Math.min(29, pl.lv)];
    const wk = RWD.weekOf(), cup = MT.cup(), rows = MT.cupBoard(), me = rows.find((r) => r.me), th = RWD.themeOf(wk.n);
    return `<div class="pn rw-hub"><div class="pn-hd">PHẦN THƯỞNG HÔM NAY <small>làm mới 0:00</small></div>
      <div class="rw-rows">
        <div class="rwl ${D.firstWin ? 'done' : 'hot'}"><span>${xuI(20)} Thắng trận đầu ngày: <b>×2 Xu + 5 điểm Cúp</b></span><b>${D.firstWin ? '✓ Đã nhận' : 'Chưa'}</b></div>
        <div class="rwl"><span>${cpI(20)} Tiền thưởng tiệm (thắng ${CP.win}đ · hoà ${CP.draw}đ)</span><b>${D.coupon.toLocaleString('vi-VN')} / ${CP.dailyCap.toLocaleString('vi-VN')}đ</b>${bar(D.coupon, CP.dailyCap)}</div>${SRV && !srv.ok ? `<div class="note" style="color:#ffb35c;margin:2px 0 6px">⚠ ${esc(srv.why || 'Tài khoản đang bị hạn chế')} Vẫn chơi được, nhưng không nhận thưởng tiệm.</div>` : ''}
        <div class="rwl"><span>${xuI(20)} Xu Caro từ trận</span><b>${D.xu} / ${X.dailyCap}</b>${bar(D.xu, X.dailyCap)}</div>
        ${RWD.DAILY.map((q) => { const v = Math.min(q.n, D[q.key] || 0), ok = v >= q.n, got = D.claimed[q.id];
          return `<div class="rwl q ${got ? 'done' : ''}"><span>${esc(q.name)} <small>+${q.xu} Xu · +${q.xp} XP</small></span>${got ? '<b>✓</b>' : ok ? `<button class="btn btn-yellow sm" data-quest="${q.id}">NHẬN</button>` : `<b>${v}/${q.n}</b>`}${bar(v, q.n)}</div>`; }).join('')}
      </div>
      <div class="rw-sub">NHIỆM VỤ TUẦN <small>làm mới Chủ nhật 21:00</small></div>
      <div class="rw-rows">${RWD.WEEKLY.map((q) => { const W = MT.weekQ(), v = Math.min(q.n, W[q.key] || 0), ok = v >= q.n, got = W.claimed[q.id];
          return `<div class="rwl q ${got ? 'done' : ''}"><span>${esc(q.name)} <small>+${q.xu} Xu · +${q.xp} XP · ${esc(RWD.CHESTS[q.chest].name)}</small></span>${got ? '<b>✓</b>' : ok ? `<button class="btn btn-yellow sm" data-wq="${q.id}">NHẬN</button>` : `<b>${v}/${q.n}</b>`}${bar(v, q.n)}</div>`; }).join('')}</div>
      <div class="shelf"><div class="shelf-t"><b>RƯƠNG THẮNG</b><small>${p.chests.length >= RWD.RW.CHEST.maxHeld ? 'Kệ đầy — mở bớt để nhận rương mới' : `Thắng thêm ${need - p.chestWins} trận xếp hạng để nhận rương`}</small>
        <span class="dots">${Array.from({ length: need }, (_, i) => `<i class="${i < p.chestWins ? 'on' : ''}"></i>`).join('')}</span></div>
        <div class="slots4">${Array.from({ length: RWD.RW.CHEST.maxHeld }, (_, i) => { const c = p.chests[i]; return c ? `<button class="cslot" data-chest="${i}" aria-label="Mở ${esc(RWD.CHESTS[c.tier].name)}">${chestI(c.tier, 46)}<small>${esc(RWD.CHESTS[c.tier].name.replace('Rương ', ''))}</small><span class="open">MỞ</span></button>` : '<div class="cslot empty"></div>'; }).join('')}</div>
        <div class="cshop">${RWD.CHEST_SHOP.map((c) => { const used = (D.chestBuy && D.chestBuy[c.tier]) || 0, left = c.perDay - used;
          return `<button class="cbuy" data-cbuy="${c.tier}" ${left <= 0 || p.chests.length >= RWD.RW.CHEST.maxHeld ? 'disabled' : ''}>${chestI(c.tier, 30)}<span>${esc(RWD.CHESTS[c.tier].name)}</span><b>${xuI(14)} ${c.xu.toLocaleString('vi-VN')}</b><small>còn ${left}/${c.perDay} hôm nay</small></button>`; }).join('')}</div></div>
    </div>
    \u0001<div class="pn pass-card"><div class="pn-hd">THẺ MÙA ${RWD.passOf().n} · MIỄN PHÍ <small>còn ${fmtLeft(RWD.passOf().end - Date.now())}</small></div>
      <div class="pass-row"><div class="plv"><b>${pl.lv}</b><small>/30</small></div><div style="flex:1;min-width:0"><div class="note">Cấp tiếp: ${esc(passName(nx))}</div>${bar(pl.into, pl.need, 'xp')}<small class="note">${pl.into}/${pl.need} XP · thắng +100, hoà +60, thua +40</small></div>
      <button class="btn ${claimable ? 'btn-yellow' : 'btn-violet'} sm" data-go="pass">${claimable ? `NHẬN (${claimable})` : 'XEM'}</button></div></div>
    \u0001<div class="pn cup-card" style="--th:${th.a}"><div class="pn-hd">CÚP TUẦN ${wk.n} <small>chốt sau ${fmtLeft(wk.end - Date.now())}</small></div>
      <div class="cup-row"><div class="cup-me"><b>#${me ? me.pos : '-'}</b><small>${cup.pts} điểm · ${cup.games} trận</small></div>
        <div class="cup-prize"><small>Top 1 nhận <b>${RWD.cp(RWD.WEEK_PAYOUT[0].coupon).toLocaleString('vi-VN')}đ</b> tiền thưởng tiệm</small></div>
        <button class="btn btn-violet sm" data-go="cup">BẢNG CÚP</button></div></div>`;
  }
  const passName = (r) => (!r ? 'Đã tối đa' : r.type === 'xu' ? `${r.n} Xu` : r.type === 'coupon' ? `${r.n.toLocaleString('vi-VN')}đ` : r.type === 'chest' ? RWD.CHESTS[r.tier].name : r.name);
  const thumbHTML = (id, px) => `<span class="th" data-thumb="${id}" data-px="${px}"></span>`;
  function hydrateThumbs(root2) { (root2 || document).querySelectorAll('[data-thumb]').forEach((el) => { if (el.firstChild) return; el.appendChild(window.CaroBoard.thumb(el.dataset.thumb, Number(el.dataset.px) || 64)); }); }
  new MutationObserver(() => hydrateThumbs()).observe(document.body, { childList: true, subtree: true });

  function cupTab() {
    const wk = RWD.weekOf(), rows = MT.cupBoard(), me = rows.find((r) => r.me), cp = MT.cup();
    const need = RWD.RW.WEEK_MIN_GAMES, ok = cp.games >= need, W = RWD.WEEK_PAYOUT, c = (n) => RWD.cp(n).toLocaleString('vi-VN');
    const top = (k, extra) => `<div class="cw-top t${k}"><span class="medal m${k}">${k}</span><b>${esc(W[k - 1].label)}</b><span class="chip">${cpI(15)}${c(W[k - 1].coupon)}đ</span>${extra || ''}</div>`;
    return `<div class="pn cup-hero"><div class="pn-hd">CÚP TUẦN ${wk.n} <small>còn ${fmtLeft(wk.end - Date.now())}</small></div>
        <div class="cw-me ${ok ? 'ok' : ''}"><div class="cw-pos"><small>HẠNG</small><b>${me && ok ? '#' + me.pos : '—'}</b></div>
          <div class="cw-prog"><div><b>${cp.pts}</b> điểm · <b>${cp.games}/${need}</b> trận</div>${bar(Math.min(cp.games, need), need, 'xp')}<small>${ok ? 'Đủ điều kiện nhận thưởng tuần' : `Cần thêm ${need - cp.games} trận để được xét thưởng`}</small></div></div>
        <div class="cw-tops">${top(1)}${top(2)}${top(3)}</div>
        <details class="cw-more"><summary>Chi tiết thưởng và luật</summary><div class="howto">
          <b>Top 1–3:</b> ${W.slice(0, 3).map((r) => `${esc(r.label)} <b>${c(r.coupon)}đ</b>`).join(' · ')} tiền thưởng tiệm.<br>
          <b>Hạng khác:</b> ${W.slice(3).map((r) => `${esc(r.label)} ${c(r.coupon)}đ`).join(' · ')}.<br>
          <b>Điểm:</b> thắng 10 · hoà 4 · thua 1 · thắng đầu ngày +5 · chuỗi thắng +2 · đấu AI ×½. Chốt Chủ nhật 21:00.</div></details></div>
      <div class="pn"><div class="pn-hd">BẢNG CÚP <small>${rows.length} người chơi</small></div>
        <div class="lb">${rows.slice(0, 40).map((r) => `<div class="lbr ${r.me ? 'me mine-sticky' : ''} ${r.pos <= 3 ? 'top' + r.pos : ''}"><span class="pos">#${r.pos}</span>${ava(r.frame, r.av || r.look, 1.75)}
          <div style="min-width:0"><div class="nm">${esc(r.name)}</div><small class="note">${r.games} trận</small></div>
          <div style="text-align:right"><div class="e">${r.pts}</div><small class="note">điểm</small></div></div>`).join('')}</div></div>`;
  }

  function rewardBlock(rep) {
    const rw = rep.rw; if (!rw) return rep.coupons ? `<span class="rw">${cpI(18)} +${rep.coupons.toLocaleString('vi-VN')}đ</span>` : '';
    const parts = (L) => L.map(([n, v]) => `<span class="part ${v < 0 ? 'neg' : ''}">${esc(n)} ${v > 0 ? '+' : ''}${v}</span>`).join('');
    const before = RWD.passLevel(rw.passBefore), after = RWD.passLevel(rw.passBefore + rw.xp);
    return `<div class="rwgrid">
      <div class="rwc"><div class="rwh">${cpI(22)}<b>+${rw.coupon.toLocaleString('vi-VN')}đ</b><span>Tiền tiệm</span></div>${rw.couponNote ? `<small class="note">${esc(rw.couponNote)}</small>` : ''}</div>
      <div class="rwc"><div class="rwh">${xuI(22)}<b>+${rw.xu}</b><span>Xu Caro</span></div><div class="parts">${parts(rw.xuParts)}</div></div>
      <div class="rwc"><div class="rwh">${svgI('rank', 22)}<b>+${rw.cup}</b><span>điểm Cúp Tuần</span></div><div class="parts">${parts(rw.cupParts)}</div></div>
      <div class="rwc"><div class="rwh"><span class="plv sm"><b>${after.lv}</b></span><b>+${rw.xp}</b><span>XP Thẻ Mùa</span></div>${bar(after.into, after.need, 'xp')}${after.lv > before.lv ? `<div class="lvup">LÊN CẤP ${after.lv}! Vào Thẻ Mùa để nhận quà</div>` : ''}</div>
      <div class="rwc chest">${rw.chest ? `${chestI(rw.chest, 40, false)}<b>NHẬN ${esc(RWD.CHESTS[rw.chest].name.toUpperCase())}!</b>` : rw.chestFull ? '<b>Kệ rương đầy</b><small class="note">mở bớt rương để nhận tiếp</small>' : `<span class="dots">${Array.from({ length: RWD.RW.CHEST.winsNeeded }, (_, i) => `<i class="${i < rw.chestWins ? 'on' : ''}"></i>`).join('')}</span><small class="note">${RWD.RW.CHEST.winsNeeded - rw.chestWins} trận thắng nữa → rương</small>`}</div>
    </div>`;
  }

  /* lớp phủ lớn dùng chung cho mở rương / Thẻ Mùa / chốt tuần */
  function bigPop(html, cls) {
    const ov = document.createElement('div'); ov.className = 'ov big ' + (cls || ''); ov.style.position = 'fixed'; ov.style.zIndex = 45;
    ov.innerHTML = `<div class="pn bigpop" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-close]')) { S.close(); ov.remove(); renderHome(); } });
    return ov;
  }
  const itemLine = (it) => it.type === 'xu' ? `<div class="gi">${xuI(36)}<b>+${it.n}</b><span>Xu Caro</span></div>`
    : it.type === 'coupon' ? `<div class="gi">${cpI(36)}<b>+${it.n.toLocaleString('vi-VN')}đ</b><span>Tiền tiệm</span></div>`
    : it.type === 'chest' ? `<div class="gi">${chestI(it.tier, 36)}<b>${esc(RWD.CHESTS[it.tier].name)}</b><span>vào kệ rương</span></div>`
    : it.cat === 'board' ? `<div class="gi wide">${thumbHTML(it.id, 110)}<b>${esc(it.name)}</b><span>${it.exclusive ? 'Bàn độc quyền · ' : ''}+${RWD.boardPoints(it.id)} điểm Sưu Tầm</span></div>`
    : it.cat === 'frame' ? `<div class="gi">${ava(it.id, prof().av || prof().look, 2)}<b>${esc(it.name)}</b><span>Khung avatar</span></div>`
    : it.cat === 'title' ? `<div class="gi">${ribbon(it.id)}<span>Danh hiệu</span></div>`
    : `<div class="gi"><b>${esc(it.name)}</b><span>${esc(CATN[it.cat] || '')}</span></div>`;
  function openChest(i) {
    const c = prof().chests[i]; if (!c) return;
    const ov = bigPop(`<div class="kick">${esc(RWD.CHESTS[c.tier].name.toUpperCase())}</div><div class="chest-anim">${chestI(c.tier, 140)}</div><div class="note">Chạm để mở…</div>`, 'chestpop');
    S.open();
    let opened = false, shakes = 0;
    const box = ov.querySelector('.chest-anim');
    const shakeT = reduce ? 0 : setInterval(() => { shakes++; S.chestShake(); FX.shake(box, 3 + shakes * 1.5, 220); }, 330);
    const doOpen = async () => {
      if (opened) return; opened = true; clearInterval(shakeT);
      let r;
      if (SRV) { try { const x = await net.rpc('meta', { op: 'openChest', args: [i] }); if (x.me) MT.load(x.me); r = x.ret; } catch (err) { toast((err && err.why) || 'Chưa mở được rương'); ov.remove(); return; } }
      else r = MT.openChest(i);
      if (!r) return;
      const rare = r.items.some((x) => x.type === 'item') || ['vang', 'kimcuong'].includes(r.tier), col = RWD.CHESTS[r.tier].color || '#ffd84a';
      const p0 = center(box);
      S.chestOpen(rare); buzz([20, 30, 20]);
      FX.rays(p0.x, p0.y, { color: col, len: 220, n: rare ? 16 : 10, life: 2 }); FX.ring(p0.x, p0.y, { r1: 180, color: col, w: 10, back: true });
      FX.burst(p0.x, p0.y, { n: rare ? 40 : 22, speed: 320, size: 6, colors: [col, '#fff', '#ffd84a'], life: 0.9 });
      ov.querySelector('.bigpop').innerHTML = `<div class="kick">${esc(RWD.CHESTS[r.tier].name.toUpperCase())}</div><div class="chest-anim opened">${chestI(r.tier, 120, true)}</div>
        <div class="gifts reveal">${r.items.map(itemLine).join('')}</div><button class="btn btn-yellow big" data-close>NHẬN</button>`;
      ov.querySelectorAll('.gifts.reveal > *').forEach((g, k) => { g.style.animationDelay = (reduce ? 0 : 0.25 + k * 0.22) + 's'; setTimeout(() => { const it = r.items[k]; S.reveal(it && it.type === 'item' ? (MT.CAT[it.cat] && (MT.CAT[it.cat].find((z) => z.id === it.id) || {}).rarity) || 'rare' : it && it.type === 'coupon' ? 'epic' : 'common'); FX.sparkle(g, { n: 8 }); }, reduce ? 0 : 250 + k * 220); });
    };
    box.addEventListener('click', doOpen);
    setTimeout(doOpen, reduce ? 50 : 1150);
  }
  function passSheet() {
    const draw = () => {
      const p = prof(), pl = RWD.passLevel(p.pass.xp);
      return `<div class="kick">THẺ MÙA ${RWD.passOf().n} · MIỄN PHÍ · 4 tuần, còn ${fmtLeft(RWD.passOf().end - Date.now())}</div><h2 style="margin:4px 0">Cấp ${pl.lv}/30</h2>${bar(pl.into, pl.need, 'xp')}<div class="note">${pl.into}/${pl.need} XP tới cấp sau · chơi trận xếp hạng và làm nhiệm vụ ngày để lên cấp</div>
        <div class="passgrid">${RWD.PASS_REWARDS.map((r) => { const got = p.pass.claimed.includes(r.lv), can = r.lv <= pl.lv && !got;
          const ic = r.type === 'xu' ? xuI(30) : r.type === 'coupon' ? cpI(30) : r.type === 'chest' ? chestI(r.tier, 30) : r.cat === 'board' ? thumbHTML(r.id, 40) : r.cat === 'frame' ? ava(r.id, p.av || p.look, 1.5) : svgI('rank', 30);
          return `<button class="pcell ${got ? 'got' : can ? 'can' : 'lock'} ${r.type === 'item' ? 'big' : ''}" data-pl="${r.lv}" ${can ? '' : 'disabled'}><small>Cấp ${r.lv}</small>${ic}<span>${esc(passName(r))}</span>${got ? '<i>✓</i>' : ''}</button>`; }).join('')}</div>
        <div class="acts"><button class="btn btn-gray" data-close>ĐÓNG</button><button class="btn btn-yellow" data-plall>NHẬN TẤT CẢ</button></div>`;
    };
    const ov = bigPop(draw(), 'passpop');
    ov.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pl],[data-plall]'); if (!b) return;
      const lvs = b.dataset.plall != null ? RWD.PASS_REWARDS.map((r) => r.lv) : [Number(b.dataset.pl)];
      const got = []; lvs.forEach((lv) => { const r = MT.claimPass(lv); if (r) got.push(...r); });
      if (got.length) { S.claim(); FX.sparkle(b, { n: 14 }); FX.burst(...Object.values(center(b)), { n: 16, colors: ['#ffd84a', '#c48cff', '#fff'] }); toast(`Đã nhận ${got.length} phần thưởng`); } else S.deny();
      ov.querySelector('.bigpop').innerHTML = draw();
    });
  }
  function weekCeremony(r) {
    if (r.already) { toast('Tuần này đã chốt rồi'); return; }
    const place = r.pos && r.pos <= 3 ? r.pos : 0, th = RWD.themeOf(r.week);
    if (place) { S.tierUp(); celebrate(true); FX.rays(innerWidth / 2, innerHeight * 0.32, { color: th.glow, len: 260, n: 14 }); } else if (r.items && r.items.length) { S.claim(); celebrate(); } else S.lose();
    buzz([30, 50, 30]);
    bigPop(`<div class="kick">KẾT QUẢ CÚP TUẦN ${r.week}</div>
      ${place ? `<div class="medal big m${place}">${place}</div><h2 class="cer">${esc(RWD.PLACE[place].name.toUpperCase())}!</h2><div class="note">Tiền thưởng tiệm đã vào Ví Caro của bạn</div>` : `${r.pos ? `<h2 class="cer">Hạng #${r.pos}</h2>` : `<h2 class="cer">Chưa đủ điều kiện</h2><div class="note">Đấu ${r.games}/${r.needGames} trận xếp hạng — cần đủ ${r.needGames} trận mới được xếp hạng nhận quà.</div>`}`}
      <div class="note">${r.pts} điểm Cúp</div>
      ${r.items && r.items.length ? `<div class="gifts">${r.items.map(itemLine).join('')}</div>` : '<div class="note">Tuần sau cố lên!</div>'}
      <button class="btn btn-yellow big" data-close>TUYỆT VỜI</button>`, place ? 'cer' + place : '');
  }

  /* Cài đặt âm thanh: bật/tắt + âm lượng riêng nhạc nền và hiệu ứng (lưu máy; nhúng trong game thì còn theo cài đặt game) */
  function soundSheet() {
    const st = S.settings();
    const row = (k, on, vol, label, hint) => `<div class="snd-row"><div><b>${label}</b><small>${hint}</small></div>
      <button class="tgl" role="switch" aria-checked="${on}" data-snd="${k}"><i></i><span>${on ? 'BẬT' : 'TẮT'}</span></button>
      <input type="range" min="0" max="100" step="5" value="${Math.round(vol * 100)}" data-vol="${k === 'sound' ? 'sfx' : 'bgm'}" aria-label="Âm lượng ${label}" ${on ? '' : 'disabled'}></div>`;
    const ov = bigPop(`<div class="kick">ÂM THANH</div>
      <div class="snd">${row('music', st.music, st.bgm, 'Nhạc nền', 'Lo-fi thư giãn, đổi nhịp khi vào trận')}${row('sound', st.sound, st.sfx, 'Hiệu ứng', 'Đặt quân, đồng hồ, phần thưởng')}</div>
      ${S.embedded ? '<div class="note">Đang chơi trong Tiệm Bán Trái Cây: tắt tiếng/nhạc ở tiệm thì mini game cũng tắt theo; nhạc tiệm tự nhỏ lại khi bạn đang chơi.</div>' : ''}
      <button class="btn btn-yellow big" data-close>XONG</button>`, 'sndpop');
    ov.addEventListener('click', (e) => { const b = e.target.closest('[data-snd]'); if (!b) return; const k = b.dataset.snd, on = !(b.getAttribute('aria-checked') === 'true'); S.set(k, on); b.setAttribute('aria-checked', on); b.querySelector('span').textContent = on ? 'BẬT' : 'TẮT'; b.parentElement.querySelector('input').disabled = !on; if (on) S.click(); syncMute(); });
    ov.addEventListener('input', (e) => { const r = e.target.closest('[data-vol]'); if (!r) return; S.set(r.dataset.vol, r.value / 100); });
    ov.addEventListener('change', (e) => { if (e.target.dataset.vol === 'sfx') S.place(1); });
  }
  function seasonCeremony(r) {
    if (r.already) { toast('Mùa này đã chốt rồi'); return; }
    if (r.pay) { S.tierUp(); celebrate(true); FX.rays(innerWidth / 2, innerHeight * 0.3, { len: 260, n: 14 }); } else S.lose();
    buzz([30, 50, 30]);
    bigPop(`<div class="kick">KẾT THÚC MÙA ${r.n}</div><div class="cer-badge">${badge(r.peakTier, 4)}</div><h2 class="cer">${esc(r.peakTier.name.toUpperCase())}</h2>
      <div class="note">Bậc cao nhất mùa · ${r.games} trận · hạng ELO #${r.pos}</div>
      ${r.pay ? `<div class="gifts">${r.items.map(itemLine).join('')}</div>` : `<div class="note">Cần ≥ ${r.needGames} trận xếp hạng trong mùa để nhận thưởng (bạn ${r.games}).</div>`}
      <div class="note">ELO reset nhẹ: <b>${r.eloBefore} → ${r.eloAfter}</b></div>
      <button class="btn btn-yellow big" data-close>VÀO MÙA MỚI</button>`, 'cer1');
  }

  /* ---------------------------------------------------------------- tiện ích UI */
  function bubble(seat, text) {
    const el = seat === mySeat() ? $('hMe') : $('hTop');
    el.querySelectorAll('.bubble').forEach((x) => x.remove());
    const b = document.createElement('div'); b.className = 'bubble'; b.textContent = text;
    el.appendChild(b); setTimeout(() => b.remove(), 2300); S.emote();
  }
  let toastT;
  function toast(msg) {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
    document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 1800);
  }
  /* Hộp xác nhận kiểu game thay confirm() của trình duyệt */
  function ask(title, body, okLabel, danger, beforeOk) {
    return new Promise((res) => {
      const ov = document.createElement('div'); ov.className = 'ov'; ov.style.position = 'fixed'; ov.style.zIndex = 40;
      ov.innerHTML = `<div class="pn pop" role="dialog" aria-modal="true"><div class="pn-hd">${esc(title)}</div><div class="bd"><div>${body}</div>
        <div class="acts"><button class="btn btn-gray" data-v="0">HUỶ</button><button class="btn ${danger ? 'btn-red' : 'btn-yellow'}" data-v="1">${esc(okLabel)}</button></div></div></div>`;
      document.body.appendChild(ov);
      setTimeout(() => ov.querySelector('[data-v="0"]').focus(), 30);
      const done = (v) => { if (v && beforeOk) beforeOk(); ov.remove(); S.click(); res(v); };
      ov.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v === '1'); else if (e.target === ov) done(false); });
      ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') done(false); });
    });
  }
  function openTab() {
    if (S.embedded) {
      if (view === 'search' && roomId) { mmAsked = true; $('srTitle').textContent = 'GHÉP ĐỐI THỦ AI…'; net.act({ a: 'ai' }); return; }
      if (view === 'match' && V && V.status === 'wait') { net.act({ a: 'addbot' }); return; }
      toast('Người chơi khác mở Cờ Caro trong game sẽ thấy bàn của bạn!');
      return;
    }
    const n = Number(MT.SLOT) + 1 + Math.floor(Math.random() * 4);
    try { window.open(location.pathname + '?p=' + n + '&t=' + Date.now(), '_blank'); } catch (e) { /* */ }
  }

  /* ================================================================ CÔNG CỤ DEMO (CHỈ ADMIN) & KHỞI TẠO */
  const demoBtn = $('demoBtn'), demoClose = $('dClose');
  const setDemoOpen = (open) => {
    const on = !!open && isAdminUser();
    document.body.classList.toggle('demo', on);
    if (demoBtn) demoBtn.setAttribute('aria-expanded', String(on));
  };
  if (demoBtn) demoBtn.onclick = () => { if (!isAdminUser()) return; S.click(); setDemoOpen(!document.body.classList.contains('demo')); };
  if (demoClose) demoClose.onclick = () => { S.click(); setDemoOpen(false); };
  const dTab = $('dTab');
  if (dTab) dTab.onclick = () => { if (!isAdminUser()) return; S.click(); openTab(); };
  const dAll = $('dAll');
  if (dAll) dAll.onclick = () => {
    if (!isAdminUser()) return;
    const next = !prof().demoAll;
    MT.demoAll(next);
    dAll.setAttribute('aria-pressed', String(next));
    S.click();
    if (view === 'home') renderHome();
    toast(next ? 'Demo: đã mở toàn bộ đồ trang trí' : 'Demo: đã tắt mở hết đồ');
  };
  const dCoin = $('dCoin');
  if (dCoin) dCoin.onclick = () => {
    if (!isAdminUser()) return;
    MT.demoCoupons(5000); S.coin();
    if (view === 'home') renderHome();
    toast('Demo: +5.000đ vào Ví Caro');
  };
  const dCup = $('dCup');
  if (dCup) dCup.onclick = () => {
    if (!isAdminUser()) return;
    MT.demoCup(200); S.coin();
    if (view === 'home') renderHome();
    toast('Demo: +200 điểm Cúp Tuần');
  };
  const dWeek = $('dWeek');
  if (dWeek) dWeek.onclick = () => {
    if (!isAdminUser()) return;
    S.click();
    weekCeremony(MT.closeWeek(true));
    if (view === 'home') renderHome();
  };
  const dSeason = $('dSeason');
  if (dSeason) dSeason.onclick = () => {
    if (!isAdminUser()) return;
    S.click();
    MT.demoSeason(20);
    seasonCeremony(MT.closeSeason(true));
    if (view === 'home') renderHome();
  };
  const dIdle = $('dIdle');
  if (dIdle) dIdle.onclick = () => {
    if (!isAdminUser()) return;
    S.click();
    const d = MT.demoIdle(10);
    if (view === 'home') renderHome();
    toast(d ? `Demo nghỉ 10 ngày: ${d} ELO` : 'Demo nghỉ 10 ngày: không trừ ELO (chỉ trừ từ 1800+)');
  };
  document.querySelectorAll('#demobar [data-elo]').forEach((el) => {
    el.onclick = () => {
      if (!isAdminUser()) return;
      const v = Number(el.dataset.elo) || 900;
      MT.setElo(v); S.click();
      if (view === 'home') renderHome();
      toast(`Demo: đã đặt ELO ${v}`);
    };
  });

  const mb = $('dMute');
  const syncMute = () => { if (mb) { mb.setAttribute('aria-pressed', S.mute); mb.textContent = 'Âm thanh'; } };
  if (mb) mb.onclick = () => { if (!isAdminUser()) return; soundSheet(); };
  syncMute();
  syncAdminDemo();
  if (!SRV && !net.online()) toast('Mất kết nối mạng, thử tải lại trang');
  try {
    MT.save();
    const br = (window.parent && window.parent !== window && window.parent.__TTC_ARCADE_BRIDGE) || window.__TTC_ARCADE_BRIDGE;
    if (br && typeof br.onLeaderboardUpdate === 'function') {
      br.onLeaderboardUpdate('caro', () => {
        if (view === 'home' && tab === 'rank') renderHome();
      });
    }
  } catch (e) { /* */ }
  renderHome();
  if (!SRV && prof().pendingSeason) setTimeout(() => seasonCeremony(MT.closeSeason()), 600);
  setInterval(() => { syncAdminDemo(); if (view === 'home' && tab === 'play' && !document.hidden && !hostHidden) refreshTables(); }, 3000);
  window.__caro = () => ({ V, net, MT, B });
})();
