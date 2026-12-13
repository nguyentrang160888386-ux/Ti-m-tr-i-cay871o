/* Ma Sói – thẻ bài vector (thay cards.js pixel). API giữ nguyên:
   MsCards.ROLES, card(role,{size:'lg'|'md'|'sm', face:'front'|'back'|'dead'}), flip(el,face,ms), setFace(el,face), info(role), icon(name,px) */
(function (root) {
  'use strict';
  var V = root.MsVec;
  var ROLES = ['soi', 'tientri', 'baove', 'phuthuy', 'thosan', 'dan'];
  var FALLBACK = {
    soi: { n: 'Ma Sói', team: 'w', d: 'Mỗi đêm cùng bầy sói chọn 1 người để cắn. Ban ngày giả làm dân làng.' },
    tientri: { n: 'Tiên Tri', team: 'v', d: 'Mỗi đêm soi 1 người, biết người đó có phải Sói hay không.' },
    baove: { n: 'Bảo Vệ', team: 'v', d: 'Mỗi đêm bảo vệ 1 người khỏi Sói.' },
    phuthuy: { n: 'Phù Thủy', team: 'v', d: 'Có 1 bình cứu và 1 bình độc.' },
    thosan: { n: 'Thợ Săn', team: 'v', d: 'Khi chết được bắn chết ngay 1 người.' },
    dan: { n: 'Dân Làng', team: 'v', d: 'Không có chức năng. Treo cổ Sói.' },
  };
  var SHORT = { soi: 'Mỗi đêm cùng bầy cắn 1 người.', tientri: 'Mỗi đêm soi 1 người có phải Sói.', baove: 'Mỗi đêm che chắn cho 1 người.', phuthuy: '1 bình cứu và 1 bình độc.', thosan: 'Khi chết, bắn chết 1 người.', dan: 'Không có chức năng. Treo cổ Sói.' };
  function info(role) {
    var R = root.MaSoi && root.MaSoi.ROLE && root.MaSoi.ROLE[role], F = FALLBACK[role] || FALLBACK.dan;
    return { n: (R && R.n) || F.n, team: (R && R.team) || F.team, d: (R && R.d) || F.d };
  }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var reduced = function () { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); };

  function backHTML() {
    return '<div class="vc-b"><div class="vc-bmark">' + V.icon('moon', 40) + '</div><div class="vc-bpaw">' + V.icon('paw', 20) + '</div></div>';
  }
  function setFace(el, face) {
    if (!el) return el;
    var back = face === 'back', dead = face === 'dead';
    el.classList.toggle('is-back', back); el.classList.toggle('is-dead', dead);
    var inf = info(el.dataset.role);
    el.setAttribute('aria-label', back ? 'Thẻ bài úp' : inf.n + ', ' + (inf.team === 'w' ? 'phe Sói' : 'phe Dân') + (dead ? ', đã chết' : ''));
    return el;
  }
  function flip(el, to, ms) {
    return new Promise(function (res) {
      if (!el) return res();
      ms = reduced() ? 0 : (ms == null ? 520 : ms);
      el.style.setProperty('--ft', ms + 'ms');
      el.classList.add('flipping');
      setFace(el, to || 'front');
      setTimeout(function () { el.classList.remove('flipping'); res(); }, ms + 30);
    });
  }
  function card(role, o) {
    o = o || {};
    if (!V) return null;
    var size = o.size === 'lg' || o.size === 'sm' ? o.size : 'md', inf = info(role), wolf = inf.team === 'w';
    var el = document.createElement('div');
    el.className = 'vc vc-' + size + ' role-' + role + (wolf ? ' team-w' : ' team-v');
    el.dataset.role = role; el.setAttribute('role', 'img');
    el.innerHTML = '<div class="vc-in"><div class="vc-f"><div class="vc-art">' + V.art(role) + '</div>' +
      '<div class="vc-body"><span class="vc-badge">' + V.icon(role, 20) + '</span><b class="vc-n">' + esc(inf.n) + '</b><i class="vc-t">' + (wolf ? 'PHE SÓI' : 'PHE DÂN') + '</i><p class="vc-d">' + esc(SHORT[role] || inf.d) + '</p></div></div>' + backHTML() + '</div>' +
      '<div class="vc-x">' + V.icon('skull', 34) + '</div>';
    setFace(el, o.face || 'front');
    el.msFlip = function (to, ms) { return flip(el, to, ms); };
    el.msSetFace = function (f) { return setFace(el, f); };
    return el;
  }
  root.MsCards = { ROLES: ROLES, ICONS: V ? V.names : [], card: card, flip: flip, setFace: setFace, info: info, icon: V ? V.icon : function () { return ''; } };
})(typeof window !== 'undefined' ? window : globalThis);
