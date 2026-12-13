/* Ma Sói – luật + bot test (thuần logic, không DOM).
   Dùng chung cho app.js (trình duyệt) và validate.mjs (giả lập); máy chủ thật sau này chạy nguyên các hàm này trong DO mỗi phòng.
   Vai: Ma Sói, Tiên Tri, Bảo Vệ, Phù Thủy (1 bình cứu + 1 bình độc), Thợ Săn (chết thì bắn 1 người), Dân Làng. */
(function (root) {
  'use strict';

  const ROLE = {
    soi: { n: 'Ma Sói', team: 'w', d: 'Mỗi đêm cùng bầy sói chọn 1 người để cắn. Ban ngày giả làm dân làng.' },
    tientri: { n: 'Tiên Tri', team: 'v', d: 'Mỗi đêm soi 1 người, biết người đó có phải Sói hay không.' },
    baove: { n: 'Bảo Vệ', team: 'v', d: 'Mỗi đêm bảo vệ 1 người khỏi Sói (được chọn chính mình). Không bảo vệ cùng người 2 đêm liền.' },
    phuthuy: { n: 'Phù Thủy', team: 'v', d: 'Biết ai bị Sói cắn mỗi đêm. Có 1 bình cứu và 1 bình độc, mỗi bình dùng 1 lần cả ván.' },
    thosan: { n: 'Thợ Săn', team: 'v', d: 'Khi chết (bị cắn, bị độc hay bị treo cổ) được bắn chết ngay 1 người.' },
    dan: { n: 'Dân Làng', team: 'v', d: 'Không có chức năng. Lắng nghe, bắt lỗi và biểu quyết treo cổ Sói.' },
  };
  const NAMES = ['Tèo', 'Bin', 'Su', 'Mập', 'Cò', 'Na', 'Bống', 'Khoa', 'Linh', 'Tũn', 'Ken', 'Mít', 'Lu', 'Đậu'];

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* rng có trạng thái nằm trong 1 object thường ({s}) → ván ghi ra JSON được (máy chủ giữ ván qua deploy) */
  function rngOn(box) {
    return function () {
      box.s = (box.s + 0x6d2b79f5) >>> 0;
      let t = box.s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* trạng thái ván ↔ JSON: bỏ hàm rng khi ghi, gắn lại khi đọc */
  function freeze(st) { const o = Object.assign({}, st); delete o.r; return JSON.parse(JSON.stringify(o)); }
  function thaw(o) { const st = JSON.parse(JSON.stringify(o)); st.rs = st.rs || { s: 1 }; st.r = rngOn(st.rs); return st; }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function shuffle(r, a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function roleList(n) {
    const w = n >= 10 ? 3 : n >= 7 ? 2 : 1;
    const out = ['tientri', 'baove'];
    if (n >= 7) out.push('phuthuy');   // 16/11: 7 người có Phù Thủy (trước đó Sói thắng ~70%)
    if (n >= 10) out.push('thosan');
    while (out.length + w < n) out.push('dan');
    for (let i = 0; i < w; i++) out.push('soi');
    return out;
  }

  /* opts: { n, seed, you (ghế người chơi, -1 = toàn bot), youRole } */
  function newGame(opts) {
    const n = opts.n || 8;
    const box = { s: (opts.seed || 1) >>> 0 };
    const r = rngOn(box);
    const roles = shuffle(r, roleList(n));
    const you = opts.you == null ? 0 : opts.you;
    if (opts.youRole && you >= 0) {
      const j = roles.indexOf(opts.youRole);
      if (j >= 0) [roles[you], roles[j]] = [roles[j], roles[you]];
    }
    const names = shuffle(r, NAMES.slice());
    // opts.seats: người chơi thật [{name, look, bot}] theo thứ tự ghế (phòng nhiều người); không có thì sinh tên giả (giả lập)
    const players = roles.map((role, i) => {
      const s = opts.seats && opts.seats[i];
      return { id: i, name: s ? s.name : i === you ? 'Bạn' : names[i], role, alive: true, out: null, outDay: 0, bot: s ? !!s.bot : i !== you,
        look: s ? s.look : Math.floor(r() * 1e6) };
    });
    const st = { n, r, rs: box, reveal: !!opts.reveal, you, players, day: 1, phase: 'night', winner: null, acc: {}, claims: [], lastProtect: null,
      potions: { save: true, poison: true }, history: [] };
    st.minds = players.map((p) => newMind(st, p));
    return st;
  }
  function newMind(st, p) {
    const m = { id: p.id, sus: {}, known: {}, checks: [], claimed: false, saidAt: -9, lastAccusedBy: null, threat: {} };
    st.players.forEach((q) => { m.sus[q.id] = 0; });
    m.known[p.id] = ROLE[p.role].team;
    if (p.role === 'soi') st.players.forEach((q) => { m.known[q.id] = q.role === 'soi' ? 'w' : 'v'; });
    return m;
  }

  const alive = (st) => st.players.filter((p) => p.alive);
  const team = (p) => ROLE[p.role].team;
  const isWolf = (st, id) => st.players[id].role === 'soi';
  function counts(st) {
    const a = alive(st);
    const w = a.filter((p) => p.role === 'soi').length;
    return { w, v: a.length - w, all: a.length };
  }
  function winner(st) {
    const c = counts(st);
    if (c.w === 0) return 'v';
    if (c.w >= c.v) return 'w';
    return null;
  }
  const label = (st, id) => `${st.players[id].name} (${id + 1})`;

  /* ------------------------------------------------------------ ĐÊM */
  function nightTargets(st, p) {
    const a = alive(st);
    if (p.role === 'soi') return a.filter((q) => q.role !== 'soi').map((q) => q.id);
    if (p.role === 'baove') return a.filter((q) => q.id !== st.lastProtect).map((q) => q.id);
    if (p.role === 'tientri') return a.filter((q) => q.id !== p.id && !st.minds[p.id].checks.some((c) => c.t === q.id)).map((q) => q.id);
    if (p.role === 'phuthuy') return st.potions.poison ? a.filter((q) => q.id !== p.id).map((q) => q.id) : [];
    return [];
  }
  function argmax(ids, score, r, noise) {
    let best = null, bs = -1e9;
    ids.forEach((id) => { const s = score(id) + (r() - 0.5) * (noise || 0); if (s > bs) { bs = s; best = id; } });
    return best;
  }
  const claimedSeer = (st) => st.claims.filter((c) => st.players[c.from].alive).map((c) => c.from);

  /* Sói / Tiên Tri / Bảo Vệ chọn mục tiêu (Phù Thủy dùng botWitch sau khi biết nạn nhân) */
  function botNight(st, p) {
    const r = st.r, m = st.minds[p.id];
    const ts = nightTargets(st, p);
    if (!ts.length) return null;
    if (p.role === 'soi') return argmax(ts, (id) => (claimedSeer(st).includes(id) ? 4 : 0) + (m.threat[id] || 0), r, 2.5);
    if (p.role === 'baove') {
      const cs = claimedSeer(st).filter((id) => ts.includes(id) && (m.sus[id] || 0) < 2);
      if (cs.length && r() < 0.65) return cs[cs.length - 1];
      if (ts.includes(p.id) && r() < 0.25) return p.id;
      return argmax(ts, (id) => -(m.sus[id] || 0), r, 3);
    }
    if (p.role === 'tientri') return argmax(ts, (id) => m.sus[id] || 0, r, 2);
    return null;
  }
  /* Sói cắn ai: theo đa số, hoà thì bốc ngẫu nhiên */
  function biteTarget(st, bites) {
    const votes = {};
    Object.values(bites || {}).forEach((t) => { if (t != null) votes[t] = (votes[t] || 0) + 1; });
    let target = null, top = 0;
    shuffle(st.r, Object.keys(votes).map(Number)).forEach((t) => { if (votes[t] > top) { top = votes[t]; target = t; } });
    return target;
  }
  /* Phù Thủy bot: { save:boolean, poison:id|null } */
  function botWitch(st, p, victim) {
    const r = st.r, m = st.minds[p.id];
    const out = { save: false, poison: null };
    if (st.potions.save && victim != null) {
      const key = victim === p.id || (claimedSeer(st).includes(victim) && (m.sus[victim] || 0) < 2);
      if (key || r() < (st.day === 1 ? 0.45 : 0.3)) out.save = true;
    }
    if (st.potions.poison) {
      const cand = alive(st).filter((q) => q.id !== p.id && q.id !== victim).map((q) => q.id);
      const t = argmax(cand, (id) => m.sus[id] + (m.known[id] === 'w' ? 30 : 0), r, 0.5);
      if (t != null && (m.known[t] === 'w' || (m.sus[t] > 2.6 && r() < 0.5))) out.poison = t;
    }
    return out;
  }
  /* Thợ Săn bot bắn ai khi chết */
  function botShoot(st, p) {
    const r = st.r, m = st.minds[p.id];
    const cand = alive(st).filter((q) => q.id !== p.id && m.known[q.id] !== 'v').map((q) => q.id);
    if (!cand.length) return null;
    const t = argmax(cand, (id) => m.sus[id] + (m.known[id] === 'w' ? 30 : 0), r, 1);
    return m.sus[t] > 0.3 || m.known[t] === 'w' || r() < 0.5 ? t : null;
  }

  /* acts: { bites:{id:target}, protect, check, save:boolean, poison } */
  function resolveNight(st, acts) {
    const victim = biteTarget(st, acts.bites);
    const res = { victim, killed: [], saved: null, check: null, day: st.day, hunters: [] };
    st.lastProtect = acts.protect == null ? null : acts.protect;
    const seer = st.players.find((p) => p.role === 'tientri');
    if (seer && seer.alive && acts.check != null) {
      res.check = { by: seer.id, t: acts.check, w: isWolf(st, acts.check) };
      st.minds[seer.id].checks.push(res.check);
      st.minds[seer.id].known[acts.check] = res.check.w ? 'w' : 'v';
    }
    if (victim != null) {
      if (acts.protect === victim) res.saved = 'baove';
      else if (acts.save && st.potions.save) { res.saved = 'phuthuy'; }
      else { kill(st, victim, 'bite'); res.killed.push(victim); }
    }
    if (acts.save && st.potions.save && victim != null) st.potions.save = false;
    if (acts.poison != null && st.potions.poison && st.players[acts.poison].alive) {
      st.potions.poison = false;
      kill(st, acts.poison, 'poison'); res.killed.push(acts.poison);
    }
    res.hunters = res.killed.filter((id) => st.players[id].role === 'thosan');
    st.history.push({ type: 'night', ...res });
    st.phase = 'day';
    st.acc = {};
    st.winner = winner(st);
    return res;
  }
  function hunterShoot(st, hunter, target) {
    if (target == null || !st.players[target] || !st.players[target].alive) return null;
    kill(st, target, 'shot');
    st.history.push({ type: 'shot', by: hunter, t: target, day: st.day });
    st.winner = winner(st);
    return target;
  }
  function kill(st, id, how) {
    const p = st.players[id];
    p.alive = false; p.out = how; p.outDay = st.day;
    // 16/11: mặc định KHÔNG lật bài người chết (chủ game: "lộ role tùm lum") → bot cũng không biết vai người chết; opts.reveal = luật lật bài
    if (st.reveal) st.minds.forEach((m) => { m.known[id] = team(p); });
  }

  /* ------------------------------------------------------------ BAN NGÀY: thảo luận */
  /* ev: {from, kind:'accuse'|'clear'|'claim'|'defend'|'chat', t, w, text} — claim = tự nhận Tiên Tri, w = soi ra Sói */
  function applyEvent(st, ev) {
    const from = ev.from;
    if (ev.kind === 'accuse' && ev.t != null) st.acc[ev.t] = (st.acc[ev.t] || 0) + 1;
    if (ev.kind === 'claim') st.claims.push({ from, t: ev.t, w: ev.w, day: st.day });
    st.minds.forEach((m) => {
      if (m.id === from || !st.players[m.id].alive) return;
      const me = st.players[m.id];
      const trust = m.known[from] === 'v' ? 1.6 : m.known[from] === 'w' ? -1 : 1 - Math.min(0.6, Math.max(0, m.sus[from]) * 0.15);
      if (ev.kind === 'accuse') {
        if (ev.t === m.id) { m.sus[from] += me.role === 'soi' ? 0.4 : 1.4; m.lastAccusedBy = from; }
        else m.sus[ev.t] += 0.9 * trust;
        if (me.role === 'soi' && isWolf(st, ev.t)) m.threat[from] = (m.threat[from] || 0) + 1.5;
      } else if (ev.kind === 'clear') {
        m.sus[ev.t] -= 0.8 * trust;
        if (m.known[ev.t] === 'w') m.sus[from] += 2.5; // bênh Sói đã lộ
      } else if (ev.kind === 'defend') {
        m.sus[from] += 0.15;
      } else if (ev.kind === 'claim') {
        if (me.role === 'tientri') { m.sus[from] += 12; return; } // chỉ có 1 Tiên Tri thật
        if (me.role === 'soi') { m.threat[from] = (m.threat[from] || 0) + 4; return; }
        const others = st.claims.filter((c) => c.from !== from && st.players[c.from].alive);
        if (others.length) { m.sus[from] += 2.2; others.forEach((c) => { m.sus[c.from] += 1.2; }); return; }
        if (ev.w) m.sus[ev.t] += 4 * trust; else m.sus[ev.t] -= 3 * trust;
        m.sus[from] -= 1;
      }
    });
  }

  const LINES = {
    accuse: ['{t} nãy giờ im im, nghi là Sói lắm', 'Đêm qua thấy {t} lảng vảng ở bìa rừng', '{t} nói chuyện vòng vo quá', 'Treo {t} đi bà con',
      '{t} bênh người kia dữ vậy, đồng bọn hả?', 'Mắt {t} đỏ đỏ sao á, nghi!', 'Tui nghe tiếng hú từ nhà {t}', '{t} cứ đổi ý hoài, đáng nghi'],
    counter: ['{t} tố tui vì {t} có tật giật mình', 'Tui ngủ say cả đêm, {t} mới đáng nghi', 'Ủa {t}? Nhắm tui chi vậy, Sói hả'],
    defend: ['Oan quá, tui dân lành mà!', 'Tui ở làng này từ nhỏ đó!', 'Treo tui là Sói mừng đó nha', 'Tui mà là Sói thì đêm qua tui cắn ông rồi'],
    clear: ['{t} là dân, tui tin', 'Tha {t} đi, nhìn hiền khô', '{t} nói có lý, không phải Sói đâu'],
    claimW: ['Tui là TIÊN TRI! Đêm qua soi {t}: là SÓI!', 'Tiên Tri đây. {t} là Sói, treo ngay!'],
    claimV: ['Tui là Tiên Tri, soi {t} rồi: dân lành', 'Tiên Tri đây, {t} là người tốt nha'],
    fakeVs: ['{t} nhận Tiên Tri là xạo, Tiên Tri thật là tui!'],
    chat: ['Lạnh quá, thêm củi vô lửa đi', 'Nghe tiếng hú ghê quá', 'Ai nấu cháo chưa?', 'Trăng tròn rồi kìa', 'Hú hồn, tưởng tui bị cắn', 'Đêm nay khoá cửa kỹ nha', 'Bà con bình tĩnh', 'Ai thấy con gà tui đâu không?'],
  };
  const fill = (s, lbl) => s.replace(/\{t\}/g, lbl);

  function botSay(st, p, tick) {
    const r = st.r, m = st.minds[p.id];
    if (!p.alive) return null;
    if (tick - m.saidAt < 2 && r() < 0.8) return null;
    const others = alive(st).filter((q) => q.id !== p.id);
    const say = (kind, t, pool, w) => { m.saidAt = tick; return { from: p.id, kind, t, w, text: fill(pick(r, pool), t == null ? '' : label(st, t)) }; };

    if (p.role === 'tientri') {
      const hit = m.checks.find((c) => c.w && st.players[c.t].alive);
      const fake = st.claims.find((c) => c.from !== p.id && st.players[c.from].alive && c.day === st.day);
      if (fake && !m.claimedVs) { m.claimedVs = true; m.claimed = true; return say('claim', fake.from, LINES.fakeVs, true); }
      if (hit && !m.claimedHit && r() < 0.75) { m.claimedHit = true; m.claimed = true; return say('claim', hit.t, LINES.claimW, true); }
      const clean = m.checks.filter((c) => !c.w && st.players[c.t].alive);
      if (st.day >= 2 && !m.claimed && clean.length && r() < 0.3) { m.claimed = true; return say('claim', clean[clean.length - 1].t, LINES.claimV, false); }
    }
    if (p.role === 'soi') {
      const mates = others.filter((q) => q.role === 'soi');
      const civ = others.filter((q) => q.role !== 'soi');
      if (!m.claimed && r() < 0.07 && civ.length) {
        m.claimed = true;
        return say('claim', argmax(civ.map((q) => q.id), (id) => (st.acc[id] || 0), r, 2), LINES.claimW, true);
      }
      if (m.lastAccusedBy != null && st.players[m.lastAccusedBy].alive && !isWolf(st, m.lastAccusedBy) && r() < 0.6) {
        const t = m.lastAccusedBy; m.lastAccusedBy = null; return say('accuse', t, LINES.counter);
      }
      const accMate = mates.find((q) => (st.acc[q.id] || 0) >= 2);
      if (accMate && r() < 0.25) return say('clear', accMate.id, LINES.clear);
      if (r() < 0.55 && civ.length) {
        const t = argmax(civ.map((q) => q.id), (id) => (st.acc[id] || 0) * 1.2 + (m.threat[id] || 0) * 0.5, r, 2.2);
        return say('accuse', t, LINES.accuse);
      }
      return r() < 0.4 ? say('chat', null, LINES.chat) : null;
    }
    if (m.lastAccusedBy != null && st.players[m.lastAccusedBy].alive && r() < 0.55) {
      const t = m.lastAccusedBy; m.lastAccusedBy = null;
      return r() < 0.5 ? say('accuse', t, LINES.counter) : say('defend', null, LINES.defend);
    }
    const cand = others.filter((q) => m.known[q.id] !== 'v');
    if (cand.length) {
      const t = argmax(cand.map((q) => q.id), (id) => m.sus[id] + (m.known[id] === 'w' ? 20 : 0), r, 1.2);
      if ((m.sus[t] > 0.7 || m.known[t] === 'w') && r() < 0.75) return say('accuse', t, LINES.accuse);
      if (r() < 0.25) return say('accuse', t, LINES.accuse);
    }
    return r() < 0.35 ? say('chat', null, LINES.chat) : null;
  }

  /* ------------------------------------------------------------ BIỂU QUYẾT TREO CỔ */
  function botVote(st, p) {
    const r = st.r, m = st.minds[p.id];
    const others = alive(st).filter((q) => q.id !== p.id);
    if (p.role === 'soi') {
      const civ = others.filter((q) => q.role !== 'soi').map((q) => q.id);
      if (!civ.length) return 'skip';
      return argmax(civ, (id) => (st.acc[id] || 0) + (m.threat[id] || 0) * 0.4, r, 1.6);
    }
    const cand = others.filter((q) => m.known[q.id] !== 'v').map((q) => q.id);
    if (!cand.length) return 'skip';
    const t = argmax(cand, (id) => m.sus[id] + (m.known[id] === 'w' ? 30 : 0), r, 1.1);
    if (m.sus[t] < 0.6 && m.known[t] !== 'w' && r() < 0.45) return 'skip';
    return t;
  }
  /* Người nhiều phiếu nhất bị treo cổ nếu hơn số phiếu bỏ qua và không hoà */
  function resolveVote(st, votes) {
    const tally = {}; let skip = 0;
    Object.entries(votes).forEach(([v, t]) => {
      if (!st.players[v] || !st.players[v].alive) return;
      if (t === 'skip' || t == null) skip++; else tally[t] = (tally[t] || 0) + 1;
    });
    let top = 0, who = [];
    Object.entries(tally).forEach(([t, c]) => { if (c > top) { top = c; who = [Number(t)]; } else if (c === top) who.push(Number(t)); });
    const res = { tally, skip, out: null, tie: false, day: st.day, hunter: null };
    if (who.length === 1 && top > skip) { kill(st, who[0], 'vote'); res.out = who[0]; if (st.players[who[0]].role === 'thosan') res.hunter = who[0]; }
    else if (who.length > 1) res.tie = true;
    if (res.out != null) {
      const wasW = isWolf(st, res.out);
      st.minds.forEach((m) => {
        Object.entries(votes).forEach(([v, t]) => {
          if (Number(v) === m.id) return;
          if (wasW) m.sus[v] += t === res.out ? -0.8 : 0.5;
          else m.sus[v] += t === res.out ? 0.6 : -0.2;
        });
      });
    }
    st.history.push({ type: 'vote', ...res });
    st.day++;
    st.phase = 'night';
    st.winner = winner(st);
    return res;
  }

  /* Chat tự do của người chơi → sự kiện bot hiểu được ("nghi 3", "5 là dân", "tui là tiên tri, 2 là sói") */
  function parseChat(st, from, text) {
    const t0 = text.toLowerCase();
    const m = t0.match(/(?:số|so|#)?\s*(\d{1,2})\b/);
    const seat = m ? Number(m[1]) - 1 : -1;
    const valid = seat >= 0 && seat < st.n && seat !== from;
    if (valid && /tiên tri|tien tri/.test(t0)) return { from, kind: 'claim', t: seat, w: !/dân|dan\b|tốt|tot\b|lành|không phải|ko phải/.test(t0), text };
    if (valid && /dân|tốt|lành|tha|không phải|ko phải|hiền/.test(t0)) return { from, kind: 'clear', t: seat, text };
    if (valid && /nghi|sói|soi|treo|vote|xạo|xao|tố|cắn/.test(t0)) return { from, kind: 'accuse', t: seat, text };
    if (/oan|không phải tui|ko phải tui|tui không|tui ko/.test(t0)) return { from, kind: 'defend', text };
    return { from, kind: 'chat', text };
  }

  root.MaSoi = { ROLE, NAMES, rng, freeze, thaw, roleList, newGame, alive, counts, winner, label, nightTargets, botNight, biteTarget, botWitch, botShoot,
    resolveNight, hunterShoot, applyEvent, botSay, botVote, resolveVote, parseChat, fill, LINES };
})(typeof window !== 'undefined' ? window : globalThis);
