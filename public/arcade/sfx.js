/* Âm thanh mini game (WebAudio tổng hợp, không tải file) — bản 2 (14/11).
   - Bộ trộn: hiệu ứng → sfxBus, nhạc nền → musicBus → master → limiter → loa. Nhạc tự hạ khi có hiệu ứng lớn.
   - Hiệu ứng: âm mỗi loại có biến thể (lệch cao độ nhẹ) + thời gian chờ riêng + trần 12 tiếng cùng lúc → không ồn, không gắt.
   - Nhạc nền: nhạc lo-fi tự sinh theo nhịp (lên lịch trước ~0,4 s mỗi 120 ms), dừng hẳn khi tắt nhạc / ẩn tab → 0 CPU.
   - Nhúng trong game Tiệm Nét Cỏ (iframe): báo cho game chủ "đang chơi" để game hạ nhạc/tiếng của mình,
     và theo cài đặt âm thanh của game chủ gửi xuống. Giao thức ở arcade/host-bridge.js.
   API cũ giữ nguyên: Sfx.place/tick/click/start/win/lose/pop/night/day, Sfx.mute, Sfx.setMute(). */
(function (root) {
  'use strict';
  const KEY = 'arcade.audio';
  const st = { sound: true, music: true, sfx: 0.8, bgm: 0.45 };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); if (localStorage.getItem('arcade.mute') === '1') st.sound = st.music = false; } catch (e) { /* riêng tư */ }
  const host = { on: false, sound: true, music: true, vol: 1 };   // cài đặt do game chủ áp xuống khi nhúng
  let ac = null, master, limiter, sfxBus, musicBus, noiseBuf = null, unlocked = false;
  let voices = 0, duckT = 0;
  const hooks = { run: [], halt: [], mix: [] };   // cổng cho module nhạc/tiếng riêng của từng game (Ma Sói…)
  const fire = (k) => hooks[k].forEach((f) => { try { f(); } catch (e) { /* */ } });
  const last = new Map();
  const embedded = root.parent && root.parent !== root;

  function ctx() {
    if (ac) return ac;
    const A = root.AudioContext || root.webkitAudioContext; if (!A) return null;
    ac = new A({ latencyHint: 'interactive' });
    limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -10; limiter.knee.value = 6; limiter.ratio.value = 8; limiter.attack.value = 0.003; limiter.release.value = 0.18;
    master = ac.createGain(); master.connect(limiter); limiter.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.connect(master);
    const n = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate), d = n.getChannelData(0);
    let s = 1; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    noiseBuf = n;
    mix(true); watchState();
    return ac;
  }
  const sOn = () => st.sound && (!host.on || host.sound);
  const mOn = () => st.music && (!host.on || host.music);
  function mix(now) {
    if (!ac) return;
    const t = ac.currentTime, hidden = root.document && document.hidden;
    const ramp = (g, v, k) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, now ? 0.001 : k || 0.08); };
    ramp(master, hidden ? 0 : host.on ? host.vol : 1);
    ramp(sfxBus, sOn() ? st.sfx : 0);
    ramp(musicBus, mOn() ? st.bgm * 0.55 * (t < duckT ? 0.35 : 1) : 0, 0.25);
  }
  /* hạ nhạc khi có âm lớn (thắng, lên bậc, mở rương) */
  function duck(sec) { if (!ac) return; duckT = Math.max(duckT, ac.currentTime + sec); mix(); setTimeout(() => mix(), sec * 1000 + 40); }
  /* mở khoá trên iOS/Chrome. iOS: resume() chỉ có hiệu lực trong touchend/click (pointerdown không đủ), lần đầu có thể hỏng
     → thử lại ở MỌI lần chạm cho tới khi ctx 'running'. Nút gạt im lặng của iPhone tắt Web Audio ("ambient")
     → xin phiên âm "playback" (Safari 16.4+) + phát một <audio> im lặng lặp để iOS cũ cũng chuyển sang phát. */
  let silentEl = null;
  function silentWav() {
    const n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  function iosSession() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) { /* */ }
    if (navigator.audioSession) return;   // iOS 17+: đủ rồi, khỏi phát <audio> (tránh hiện trình phát ở màn khoá)
    if (silentEl || !root.document || !/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
    try { silentEl = new Audio(silentWav()); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); silentEl.setAttribute('x-webkit-airplay', 'deny'); silentEl.preload = 'auto'; silentEl.play().catch(() => { silentEl = null; }); } catch (e) { silentEl = null; }
  }
  function onRunning() { if (!unlocked && ac && ac.state === 'running') { unlocked = true; mix(true); fire('run'); if (Music.want) Music.play(Music.want, true); } }
  function unlock() {
    const c = ctx(); if (!c) return;
    iosSession();
    if (c.state === 'running') return onRunning();
    if (root.document && document.hidden) return;
    try { const src = c.createBufferSource(); src.buffer = c.createBuffer(1, 1, 22050); src.connect(c.destination); src.start(0); } catch (e) { /* */ }
    const p = c.resume(); if (p && p.then) p.then(onRunning, () => {}); else onRunning();
  }
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => root.addEventListener(ev, unlock, { capture: true, passive: true }));
  if (root.document) document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) { mix(true); fire('halt'); ac.suspend().catch(() => {}); Music.halt(); if (silentEl) silentEl.pause(); }
    else { if (silentEl) silentEl.play().catch(() => {}); ac.resume().then(() => { mix(); fire('run'); if (Music.want) Music.play(Music.want, true); }, () => { unlocked = false; }); }
  });
  /* iOS: cuộc gọi/Siri/chuyển app làm ctx 'interrupted' → lần chạm sau mở lại */
  function watchState() { if (ac && !ac._w) { ac._w = 1; ac.addEventListener('statechange', () => { if (ac.state === 'running') onRunning(); else if (!document.hidden) unlocked = false; }); } }

  /* ---------------------------------------------------------------- khối tổng hợp */
  const cool = (k, ms) => { const n = performance.now(); if (n - (last.get(k) || -1e9) < ms) return false; last.set(k, n); return true; };
  function voice(dur) { if (voices >= 12) return false; voices++; setTimeout(() => { voices--; }, dur * 1000 + 80); return true; }
  const vary = (f, cents) => f * Math.pow(2, ((Math.random() * 2 - 1) * (cents || 20)) / 1200);
  /* nốt: f Hz, bắt đầu t0 (s, tương đối), dài d, kiểu sóng, âm lượng, tuỳ chọn: slide (Hz đích), lp (lọc thông thấp), atk, out (bus) */
  function tone(f, t0, d, type, vol, o) {
    const c = ctx(); if (!c || c.state !== 'running') return;
    o = o || {};
    const t = c.currentTime + t0, osc = c.createOscillator(), g = c.createGain();
    osc.type = type || 'triangle'; osc.frequency.setValueAtTime(f, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + d);
    if (o.detune) osc.detune.value = o.detune;
    const atk = o.atk || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let node = osc;
    if (o.lp) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp; node.connect(lp); node = lp; }
    node.connect(g).connect(o.out || sfxBus);
    osc.start(t); osc.stop(t + d + 0.03);
  }
  /* tiếng ồn qua lọc: tiếng gõ gỗ, gió vút, xào xạc */
  function noise(t0, d, vol, o) {
    const c = ctx(); if (!c || c.state !== 'running') return;
    o = o || {};
    const t = c.currentTime + t0, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf; src.playbackRate.value = o.rate || 1;
    f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); f.Q.value = o.q || 1.2;
    if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.atk || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f).connect(g).connect(o.out || sfxBus);
    src.start(t, Math.random() * 0.3); src.stop(t + d + 0.03);
  }
  const play = (k, ms, dur, fn) => { if (!sOn() || !ctx() || ac.state !== 'running' || !cool(k, ms) || !voice(dur)) return; fn(); };
  const arp = (notes, step, d, type, vol, o) => notes.forEach((f, i) => tone(f, i * step, d, type, vol, o));

  const S = {
    get mute() { return !st.sound && !st.music; },
    set mute(v) { S.setMute(v); },
    settings: () => ({ ...st }),
    /* đặt quân: tiếng "cạch" quân nhựa xuống bàn — X cao, O trầm; quân đối thủ nhỏ hơn */
    place(p, theirs) {
      play('place', 40, 0.2, () => {
        const hi = p === 1, v = theirs ? 0.6 : 1;
        noise(0, 0.05, 0.5 * v, { f: hi ? 3200 : 2300, q: 2.4 });
        tone(vary(hi ? 210 : 165, 30), 0, 0.09, 'sine', 0.45 * v, { slide: hi ? 120 : 95 });
        tone(vary(hi ? 1320 : 990, 15), 0.004, 0.06, 'triangle', 0.08 * v);
      });
    },
    /* đồng hồ sắp hết: tick gỗ; dưới 3 giây cao hơn */
    tick(urgent) { play('tick', 200, 0.08, () => { noise(0, 0.03, urgent ? 0.5 : 0.35, { f: urgent ? 4200 : 3000, q: 6 }); if (urgent) tone(1760, 0, 0.05, 'square', 0.04); }); },
    click() { play('click', 45, 0.06, () => { noise(0, 0.02, 0.25, { f: 3600, q: 3 }); tone(vary(880, 10), 0, 0.04, 'triangle', 0.08); }); },
    tab() { play('tab', 60, 0.08, () => { tone(660, 0, 0.05, 'triangle', 0.07); tone(990, 0.035, 0.06, 'triangle', 0.06); }); },
    open() { play('open', 120, 0.2, () => { noise(0, 0.16, 0.18, { type: 'bandpass', f: 600, sweep: 2600, q: 0.9 }); }); },
    close() { play('close', 120, 0.16, () => { noise(0, 0.12, 0.14, { type: 'bandpass', f: 2400, sweep: 500, q: 0.9 }); }); },
    deny() { play('deny', 250, 0.2, () => { tone(220, 0, 0.09, 'square', 0.06, { lp: 1200 }); tone(196, 0.09, 0.12, 'square', 0.06, { lp: 1200 }); }); },
    pop() { play('pop', 60, 0.12, () => { tone(vary(320), 0, 0.06, 'sine', 0.22, { slide: 620 }); noise(0, 0.03, 0.12, { f: 1800 }); }); },
    emote() { play('emote', 300, 0.25, () => { arp([vary(784), vary(1047)], 0.07, 0.12, 'sine', 0.14); }); },
    turn() { play('turn', 400, 0.2, () => { tone(1047, 0, 0.12, 'sine', 0.12); tone(1568, 0.06, 0.16, 'sine', 0.07); }); },
    /* thế nguy: hai nốt cảnh báo nhẹ, tối đa 1 lần / 2,5 s */
    threat(mine) { play('threat', 2500, 0.4, () => { mine ? arp([659, 880, 1175], 0.06, 0.16, 'triangle', 0.1) : arp([494, 466], 0.13, 0.2, 'sawtooth', 0.05, { lp: 1600 }); }); },
    /* chặn được thế nguy: tiếng "khiên" */
    block() { play('block', 300, 0.35, () => { noise(0, 0.12, 0.35, { f: 900, q: 1.6 }); tone(392, 0, 0.22, 'square', 0.06, { lp: 2200 }); tone(587, 0.03, 0.25, 'triangle', 0.09); }); },
    undo() { play('undo', 300, 0.3, () => { tone(880, 0, 0.22, 'triangle', 0.09, { slide: 330 }); noise(0, 0.2, 0.08, { f: 3000, sweep: 800 }); }); },
    searchPing() { play('ping', 1500, 0.8, () => { tone(1320, 0, 0.6, 'sine', 0.06); tone(1980, 0, 0.35, 'sine', 0.02); }); },
    found() { play('found', 500, 0.6, () => { duck(0.8); arp([523, 784, 1047, 1568], 0.06, 0.22, 'triangle', 0.1); noise(0, 0.3, 0.12, { f: 5000, q: 0.7, sweep: 9000 }); }); },
    count() { play('count', 600, 0.2, () => { tone(880, 0, 0.12, 'square', 0.05, { lp: 3000 }); }); },
    start() { play('start', 600, 0.9, () => { duck(0.9); tone(1047, 0, 0.18, 'square', 0.06, { lp: 3500 }); tone(262, 0, 0.7, 'triangle', 0.18); tone(392, 0.02, 0.7, 'triangle', 0.12); noise(0, 0.5, 0.1, { f: 400, q: 0.6 }); }); },
    win() { play('win', 1500, 1.4, () => { duck(2.2); arp([523, 659, 784, 1047], 0.09, 0.22, 'square', 0.06, { lp: 4200 }); arp([784, 1047, 1319, 1568], 0.09, 0.5, 'triangle', 0.08); tone(1047, 0.42, 0.9, 'triangle', 0.1); tone(523, 0.42, 0.9, 'sine', 0.12); noise(0.4, 0.8, 0.07, { f: 7000, q: 0.5 }); }); },
    lose() { play('lose', 1500, 1.2, () => { duck(1.6); arp([392, 349, 311], 0.18, 0.3, 'triangle', 0.1); tone(262, 0.54, 0.7, 'triangle', 0.12, { slide: 220 }); }); },
    draw() { play('draw', 1500, 1, () => { duck(1.2); arp([523, 659, 523], 0.14, 0.24, 'triangle', 0.09); tone(392, 0.42, 0.5, 'sine', 0.1); }); },
    /* xu / coupon rơi: tiếng leng keng, cao dần theo chuỗi */
    coin(i) { play('coin' + (i || 0) % 3, 35, 0.2, () => { const f = 1568 * Math.pow(2, Math.min(12, i || 0) / 24); tone(vary(f, 8), 0, 0.12, 'square', 0.035, { lp: 6000 }); tone(f * 1.5, 0.03, 0.14, 'sine', 0.05); }); },
    countUp() { play('countup', 55, 0.05, () => { tone(vary(2093, 10), 0, 0.03, 'square', 0.02, { lp: 5000 }); }); },
    xp() { play('xp', 200, 0.3, () => { arp([880, 1109, 1319], 0.05, 0.16, 'sine', 0.08); }); },
    claim() { play('claim', 150, 0.5, () => { duck(0.6); arp([784, 988, 1175, 1568], 0.05, 0.2, 'triangle', 0.09); noise(0.1, 0.3, 0.06, { f: 8000, q: 0.5 }); }); },
    buy() { play('buy', 300, 0.5, () => { noise(0, 0.05, 0.3, { f: 2500, q: 3 }); tone(1319, 0.05, 0.12, 'square', 0.04, { lp: 5000 }); tone(1760, 0.12, 0.3, 'sine', 0.09); }); },
    equip() { play('equip', 200, 0.3, () => { noise(0, 0.08, 0.2, { f: 1400, q: 1.5 }); tone(587, 0.02, 0.18, 'triangle', 0.1); tone(880, 0.08, 0.2, 'triangle', 0.08); }); },
    /* rương: rung (nhiều lần) → bật nắp + lấp lánh; hiếm thì thêm hợp âm */
    chestShake() { play('shake', 140, 0.15, () => { noise(0, 0.08, 0.3, { f: 500, q: 2 }); tone(vary(140, 40), 0, 0.08, 'sine', 0.2); }); },
    chestOpen(rare) { play('chest', 800, 1.4, () => { duck(1.6); noise(0, 0.25, 0.4, { f: 700, q: 0.8, sweep: 3000 }); tone(196, 0, 0.3, 'sine', 0.3, { slide: 392 });
      arp(rare ? [784, 988, 1175, 1568, 1976, 2349] : [1047, 1319, 1568], 0.06, 0.3, 'triangle', 0.08); if (rare) tone(523, 0.3, 1, 'triangle', 0.12); noise(0.2, 0.9, 0.06, { f: 9000, q: 0.5 }); }); },
    reveal(r) { const k = { common: 0, rare: 1, epic: 2, legendary: 3, unique: 4 }[r] || 0; play('reveal', 120, 0.6, () => { arp([880, 1109, 1319, 1760, 2217].slice(0, 2 + k), 0.05, 0.25, 'triangle', 0.07 + k * 0.01); }); },
    levelUp() { play('lvl', 800, 1.2, () => { duck(1.5); arp([523, 659, 784, 1047, 1319], 0.07, 0.3, 'triangle', 0.1); tone(1047, 0.35, 0.8, 'sine', 0.1); noise(0.3, 0.6, 0.05, { f: 8000, q: 0.5 }); }); },
    tierUp() { play('tier', 1500, 2, () => { duck(2.4); arp([392, 523, 659, 784], 0.12, 0.5, 'square', 0.05, { lp: 3000 }); arp([784, 1047, 1319, 1568, 2093], 0.08, 0.6, 'triangle', 0.08); tone(196, 0.5, 1.4, 'triangle', 0.2); tone(392, 0.5, 1.4, 'triangle', 0.1); noise(0.5, 1.2, 0.08, { f: 6000, q: 0.4 }); }); },
    tierDown() { play('tierd', 1500, 1, () => { arp([523, 466, 392], 0.15, 0.35, 'triangle', 0.09); }); },
    fanfare() { S.tierUp(); },
    notify() { play('notify', 1200, 0.3, () => { tone(1568, 0, 0.1, 'sine', 0.09); tone(2093, 0.09, 0.2, 'sine', 0.07); }); },
    /* Ma Sói */
    night() { play('night', 800, 1, () => { arp([392, 311, 262], 0.18, 0.4, 'triangle', 0.08); noise(0, 1, 0.04, { f: 400, q: 0.5 }); }); },
    day() { play('day', 800, 0.8, () => { arp([523, 659, 784], 0.1, 0.3, 'triangle', 0.08); }); },
    duck,
    setMute(m) { st.sound = st.music = !m; save(); },
    set(k, v) { if (k in st) { st[k] = typeof st[k] === 'boolean' ? !!v : Math.max(0, Math.min(1, +v)); save(); } },
  };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); localStorage.removeItem('arcade.mute'); } catch (e) { /* */ } mix(); fire('mix'); if (mOn()) { if (Music.want) Music.play(Music.want, true); } else Music.halt(); }

  /* ---------------------------------------------------------------- nhạc nền tự sinh */
  /* Mỗi bài: tempo, vòng hợp âm (nốt MIDI), mẫu trống 16 bước. Rhodes = 2 sóng sine lệch + lọc; bass sine; trống = ồn qua lọc. */
  const SONGS = {
    lobby: { bpm: 80, swing: 0.12, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]], bass: [48, 45, 50, 43],
      kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0],
      lead: [76, 0, 74, 0, 72, 0, 0, 0, 71, 0, 72, 74, 0, 0, 0, 0], leadEvery: 2 },
    match: { bpm: 92, swing: 0.06, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 64]], bass: [45, 41, 43, 40],
      kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
      lead: null },
  };
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const Music = {
    want: null, cur: null, timer: 0, step: 0, next: 0, tension: 0, gain: null,
    /* đổi bài: mờ dần bài cũ, vào bài mới đầu nhịp */
    play(name, force) {
      Music.want = name;
      if (!name) return Music.halt();
      if (!ac || !unlocked || !mOn() || (root.document && document.hidden)) return;
      if (Music.cur === name && Music.timer && !force) return;
      if (Music.cur === name && Music.timer) return;
      Music.halt(true);
      Music.cur = name; Music.step = 0; Music.next = ac.currentTime + 0.12;
      Music.gain = ac.createGain(); Music.gain.gain.setValueAtTime(0.0001, ac.currentTime); Music.gain.gain.linearRampToValueAtTime(1, ac.currentTime + 1.5); Music.gain.connect(musicBus);
      Music.timer = setInterval(Music.pump, 120); Music.pump();
    },
    halt(fade) {
      if (Music.timer) { clearInterval(Music.timer); Music.timer = 0; }
      if (Music.gain && ac) { const g = Music.gain; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0.0001, ac.currentTime, fade ? 0.3 : 0.05); setTimeout(() => g.disconnect(), 1600); }
      Music.gain = null; Music.cur = null;
    },
    /* lên lịch các nốt trong 0,4 s tới */
    pump() {
      const s = SONGS[Music.cur]; if (!s || !ac) return;
      const sp = 60 / s.bpm / 4, out = Music.gain;
      while (Music.next < ac.currentTime + 0.4) {
        const i = Music.step % 16, bar = Math.floor(Music.step / 16), ci = bar % s.chords.length;
        const t = Music.next + (i % 2 ? s.swing * sp : 0) - ac.currentTime;
        if (t >= 0) {
          if (i === 0) { s.chords[ci].forEach((n, k) => { tone(midi(n), t + k * 0.012, sp * 15, 'sine', 0.035, { out, atk: 0.04, lp: 1800 }); tone(midi(n) * 2.001, t + k * 0.012, sp * 6, 'sine', 0.008, { out, atk: 0.02 }); }); }
          if (i === 8 && s === SONGS.lobby) s.chords[ci].slice(1).forEach((n) => tone(midi(n), t, sp * 6, 'sine', 0.018, { out, atk: 0.03, lp: 1500 }));
          if (i === 0 || i === 10) tone(midi(s.bass[ci]), t, sp * (i ? 5 : 8), 'sine', 0.09, { out, atk: 0.01, lp: 400 });
          if (s.kick[i]) tone(110, t, 0.18, 'sine', 0.14, { out, slide: 45 });
          if (s.snare[i]) noise(t, 0.14, 0.05, { out, f: 1700, q: 0.7 });
          const hatOn = s.hat[i] || (Music.tension > 0.5 && i % 2 === 1);
          if (hatOn) noise(t, 0.03, 0.018 + Music.tension * 0.02, { out, f: 8000, q: 1.2, type: 'highpass' });
          if (s.lead && bar % s.leadEvery === 1 && s.lead[i]) tone(midi(s.lead[i]), t, sp * 3, 'triangle', 0.025, { out, atk: 0.02, lp: 2400 });
          if (Music.tension > 0.7 && i % 4 === 0) tone(midi(81), t, 0.05, 'sine', 0.02, { out });
        }
        Music.next += sp; Music.step++;
      }
    },
  };
  S.music = (name) => Music.play(name);
  S.tension = (v) => { Music.tension = Math.max(0, Math.min(1, v || 0)); };

  /* ---------------------------------------------------------------- cầu nối với game chủ */
  function tell(type, extra) { if (embedded) try { root.parent.postMessage(Object.assign({ src: 'netco-arcade', type }, extra || {}), '*'); } catch (e) { /* */ } }
  if (embedded) {
    root.addEventListener('message', (e) => {
      const m = e.data; if (!m || m.src !== 'netco-host') return;
      if (m.type === 'audio') { host.on = true; host.sound = m.sound !== false; host.music = m.music !== false; host.vol = m.master == null ? 1 : Math.max(0, Math.min(1, m.master)); mix(); fire('mix'); if (!mOn()) Music.halt(); else if (Music.want) Music.play(Music.want, true); }
    });
    tell('hello', { audio: true });
    if (root.document) document.addEventListener('visibilitychange', () => tell(document.hidden ? 'bg' : 'fg'));
    root.addEventListener('pagehide', () => tell('bye'));
  }
  /* bộ dụng cụ cho game có nhạc/tiếng riêng: dùng chung ctx, bộ trộn, bộ giới hạn và công tắc âm thanh */
  S.kit = {
    ctx: () => ctx(), ready: () => !!ac && ac.state === 'running' && unlocked, nodes: () => ({ ac, master, sfxBus, musicBus, noiseBuf }),
    tone, noise, vary, midi, duck, play, cool, sOn, mOn, hooks,
  };
  S.embedded = embedded; S.tell = tell;
  S.status = () => ({ sound: sOn(), music: mOn(), playing: Music.cur, host: { ...host }, ctx: ac ? ac.state : 'none' });
  root.Sfx = S;
})(window);
