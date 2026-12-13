/* Ma Sói – âm thanh "Đêm Trăng Máu" (WebAudio tổng hợp, không tải file; dùng bộ trộn/giới hạn/công tắc của ../arcade/sfx.js qua Sfx.kit).
   NHẠC NỀN sinh tự động theo tâm trạng, chuyển mượt khi đổi pha:
     lobby = hợp âm trầm + đàn hạc thưa + gió + sói tru xa · day = sáo gỗ + chim + nhịp mõ nhẹ · night = drone tối + dế + cú + sói tru + celesta lẻ
     vote = hợp âm căng + tim đập + dây rung · end = lắng.
   HIỆU ỨNG: lật thẻ, dấu sáp, sói tru, gà gáy, chuông, vuốt cắn, khiên, mắt Tiên Tri, cứu/độc, súng, búa phán xử, hồn bay, fanfare thắng/thua.
   API: MsAudio.music(name|null) · MsAudio.tension(0..1) · MsAudio.sfx.<tên>() · MsAudio.stop() · MsAudio.probe() (đo mức tín hiệu để kiểm tra) */
(function (root) {
  'use strict';
  var S = root.Sfx, K = S && S.kit;
  if (!K) { root.MsAudio = { music: function () {}, tension: function () {}, stop: function () {}, probe: function () { return null; }, sfx: new Proxy({}, { get: function () { return function () {}; } }) }; return; }
  var tone = K.tone, noise = K.noise, vary = K.vary, midi = K.midi;
  var N = function () { return K.nodes(); };
  var rnd = Math.random, pick = function (a) { return a[(rnd() * a.length) | 0]; };

  /* ---------------------------------------------------------------- tiện ích */
  var echoIn = null;
  function echo() {           // vang dội xa: delay 0.34s phản hồi 0.38, lọc trầm dần
    var n = N(); if (!n.ac) return null;
    if (echoIn && echoIn.ctx === n.ac) return echoIn.node;
    var ac = n.ac, i = ac.createGain(), d = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(), w = ac.createGain();
    d.delayTime.value = 0.34; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 1700; w.gain.value = 0.5;
    i.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(w); w.connect(n.sfxBus);
    echoIn = { ctx: ac, node: i }; return i;
  }
  /* giọng trượt nhiều đoạn: pts = [[giây, Hz], …]; o: type vol lp vib:[Hz,độ sâu] atk rel send(0..1) t0 */
  function glide(pts, o) {
    var n = N(), ac = n.ac; if (!ac || ac.state !== 'running') return;
    var t = ac.currentTime + (o.t0 || 0), end = pts[pts.length - 1][0];
    var osc = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    osc.type = o.type || 'sawtooth'; osc.frequency.setValueAtTime(pts[0][1], t);
    for (var i = 1; i < pts.length; i++) osc.frequency.linearRampToValueAtTime(pts[i][1], t + pts[i][0]);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + (o.atk || 0.12)); g.gain.setValueAtTime(o.vol, t + Math.max(0.13, end - (o.rel || 0.4))); g.gain.exponentialRampToValueAtTime(0.0001, t + end);
    lp.type = 'lowpass'; lp.frequency.value = o.lp || 1400; lp.Q.value = o.q || 0.7;
    if (o.vib) { var l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + end + 0.1); }
    osc.connect(lp); lp.connect(g); g.connect(o.out || n.sfxBus);
    if (o.send) { var e = echo(), s = ac.createGain(); s.gain.value = o.send; g.connect(s); s.connect(e); }
    osc.start(t); osc.stop(t + end + 0.1);
  }
  /* chuông kim loại (hài không nguyên): f cơ bản */
  function bell(f, t0, vol, d, out) {
    d = d || 1.8; var r = [1, 2.76, 5.4, 8.9], v = [1, 0.5, 0.25, 0.1];
    r.forEach(function (m, i) { tone(f * m, t0, d / (1 + i * 0.6), 'sine', vol * v[i], { atk: 0.003, out: out }); });
  }
  function thump(t0, vol) { tone(vary(66, 30), t0, 0.16, 'sine', vol, { slide: 38, atk: 0.004 }); noise(t0, 0.07, vol * 0.4, { type: 'lowpass', f: 220, q: 0.7 }); }

  /* ---------------------------------------------------------------- HIỆU ỨNG */
  function P(key, ms, dur, fn) { K.play('ms_' + key, ms, dur, fn); }
  var sfx = {
    flip() { P('flip', 90, 0.25, function () { noise(0, 0.13, 0.22, { f: 1600, sweep: 5200, q: 0.9 }); tone(vary(240, 20), 0.02, 0.08, 'sine', 0.12, { slide: 160 }); noise(0.1, 0.04, 0.1, { f: 3200, q: 2 }); }); },
    seal() { P('seal', 300, 0.6, function () { K.duck(0.8); tone(88, 0, 0.3, 'sine', 0.42, { slide: 46, atk: 0.004 }); noise(0, 0.1, 0.3, { type: 'lowpass', f: 700, q: 0.7 }); noise(0.07, 0.03, 0.12, { f: 4000, q: 3 }); noise(0.12, 0.03, 0.1, { f: 3200, q: 3 }); bell(523, 0.08, 0.04, 1.4); }); },
    howl(far) {
      P('howl', 3000, 3.2, function () {
        var v = far ? 0.045 : 0.1, f0 = vary(300, 80);
        glide([[0, f0], [0.55, f0 * 1.7], [1.7, f0 * 1.85], [2.5, f0 * 1.45]], { vol: v, lp: 1300, vib: [5.2, 10], atk: 0.25, rel: 0.9, send: far ? 1 : 0.7 });
        glide([[0, f0 * 2], [0.55, f0 * 3.4], [1.7, f0 * 3.7], [2.5, f0 * 2.9]], { type: 'sine', vol: v * 0.45, lp: 2600, vib: [5.2, 20], atk: 0.3, rel: 0.9, send: far ? 1 : 0.7 });
        noise(0, 2.4, v * 0.35, { type: 'bandpass', f: 900, q: 0.6, atk: 0.4 });
      });
    },
    rooster() {
      P('rooster', 1500, 1.6, function () {
        var f = 520;
        glide([[0, f], [0.18, f * 1.35]], { type: 'sawtooth', vol: 0.07, lp: 2600, atk: 0.02, rel: 0.05, t0: 0 });
        glide([[0, f * 1.25], [0.12, f * 1.15]], { type: 'sawtooth', vol: 0.06, lp: 2600, atk: 0.01, rel: 0.04, t0: 0.22 });
        glide([[0, f * 1.35], [0.2, f * 1.7], [0.34, f * 1.55]], { type: 'sawtooth', vol: 0.075, lp: 2800, atk: 0.02, rel: 0.1, t0: 0.38, vib: [14, 22] });
        glide([[0, f * 1.55], [0.5, f * 1.15], [0.62, f * 0.9]], { type: 'sawtooth', vol: 0.08, lp: 2600, atk: 0.02, rel: 0.3, t0: 0.78, vib: [11, 18], send: 0.4 });
      });
    },
    birds() { P('birds', 800, 1.4, function () { for (var i = 0; i < 4; i++) { var f = vary(3200 + i * 220, 90), t = i * 0.13 + rnd() * 0.04; tone(f, t, 0.08, 'sine', 0.025, { slide: f * 1.3 }); tone(f * 1.3, t + 0.05, 0.06, 'sine', 0.02, { slide: f * 0.95 }); } }); },
    owl() { P('owl', 1500, 1.3, function () { tone(410, 0, 0.42, 'sine', 0.07, { atk: 0.08, slide: 370 }); tone(400, 0.55, 0.22, 'sine', 0.06, { atk: 0.05, slide: 380 }); tone(400, 0.85, 0.35, 'sine', 0.06, { atk: 0.05, slide: 350 }); }); },
    night() {
      P('night', 1200, 3, function () {
        K.duck(1.4);
        tone(73.4, 0, 2.6, 'sine', 0.18, { atk: 1.2 }); tone(110, 0, 2.6, 'triangle', 0.08, { atk: 1.3, lp: 600 }); tone(116.5, 0.2, 2.4, 'triangle', 0.05, { atk: 1.2, lp: 500 });
        noise(0, 2.2, 0.16, { type: 'bandpass', f: 400, sweep: 1800, q: 0.7, atk: 0.9 });
        bell(293.7, 0.5, 0.03, 2.4, null);
        sfx.owl(); setTimeout(function () { sfx.howl(true); }, 900);
      });
    },
    dawn() { P('dawn', 1200, 2.4, function () { K.duck(1.2); bell(784, 0, 0.05, 2.2); bell(1175, 0.3, 0.035, 1.8); noise(0, 1.2, 0.07, { f: 2000, sweep: 6000, q: 0.6, atk: 0.4 }); sfx.rooster(); setTimeout(sfx.birds, 800); }); },
    toll() { P('toll', 1000, 2.2, function () { K.duck(0.8); bell(146.8, 0, 0.12, 2.4); bell(220, 0.02, 0.05, 1.6); thump(0.1, 0.18); }); },   // biểu quyết: chuông trầm
    gavel() { P('gavel', 200, 0.4, function () { noise(0, 0.07, 0.4, { f: 900, q: 1.6 }); tone(150, 0, 0.14, 'sine', 0.5, { slide: 80, atk: 0.003 }); tone(310, 0, 0.06, 'triangle', 0.12); tone(60, 0.01, 0.22, 'sine', 0.2, { slide: 35 }); }); },
    bite() {
      P('bite', 250, 0.9, function () {
        noise(0, 0.22, 0.4, { type: 'highpass', f: 2800, sweep: 8000, q: 0.7 }); noise(0.07, 0.2, 0.35, { type: 'highpass', f: 2600, sweep: 7600, q: 0.7 }); noise(0.14, 0.24, 0.33, { type: 'highpass', f: 2400, sweep: 7000, q: 0.7 });
        thump(0.2, 0.4); tone(vary(180, 40), 0.18, 0.4, 'sawtooth', 0.07, { slide: 70, lp: 600 });
      });
    },
    death(out) {
      P('death', 160, 1.8, function () {
        glide([[0, 440], [1.6, 170]], { type: 'sine', vol: 0.09, lp: 1800, vib: [6, 5], atk: 0.1, rel: 0.9, send: 0.8 });
        noise(0, 1.4, 0.07, { type: 'bandpass', f: 1600, sweep: 280, q: 0.8, atk: 0.2 }); thump(0.02, 0.28);
        if (out === 'bite') sfx.bite(); else if (out === 'shot') sfx.shot(); else if (out === 'poison') sfx.poison(); else if (out === 'vote') sfx.gavel();
      });
    },
    shield() { P('shield', 200, 1.4, function () { noise(0, 0.05, 0.3, { f: 4200, q: 3 }); [1180, 1760, 2790, 3560].forEach(function (f, i) { tone(f, 0, 1.0 / (1 + i * 0.5), 'sine', [0.1, 0.07, 0.04, 0.02][i], { atk: 0.002 }); }); tone(392, 0.04, 0.5, 'triangle', 0.05); noise(0.1, 0.8, 0.04, { f: 7000, q: 0.6 }); }); },
    eye() { P('eye', 250, 1.6, function () { noise(0, 0.5, 0.08, { type: 'bandpass', f: 700, sweep: 6000, q: 0.8, atk: 0.4 }); [1568, 2093, 2637, 3136].forEach(function (f, i) { tone(f, 0.35 + i * 0.07, 1.1, 'sine', 0.05, { atk: 0.01 }); }); bell(1047, 0.45, 0.03, 1.8); }); },
    heal() { P('heal', 250, 1.6, function () { var sc = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81]; sc.forEach(function (n, i) { tone(midi(n + 12), i * 0.05, 0.7, 'triangle', 0.06, { atk: 0.004, lp: 4000 }); tone(midi(n + 24), i * 0.05, 0.4, 'sine', 0.02); }); noise(0.3, 0.8, 0.04, { f: 8000, q: 0.5 }); }); },
    poison() { P('poison', 250, 1.6, function () { for (var i = 0; i < 6; i++) { noise(i * 0.09, 0.07, 0.16, { type: 'lowpass', f: vary(420, 300), q: 3 }); tone(vary(220, 400), i * 0.09, 0.08, 'sine', 0.07, { slide: 90 }); } tone(1480, 0.2, 0.9, 'sine', 0.03); tone(1568, 0.22, 0.8, 'sine', 0.03); tone(150, 0.1, 1, 'sawtooth', 0.05, { slide: 70, lp: 500 }); }); },
    cock() { P('cock', 300, 0.3, function () { noise(0, 0.03, 0.3, { f: 3000, q: 4 }); noise(0.09, 0.04, 0.35, { f: 2000, q: 4 }); tone(260, 0.09, 0.08, 'square', 0.04, { lp: 1200 }); }); },
    shot() { P('shot', 300, 1.4, function () { K.duck(0.7); noise(0, 0.32, 0.7, { type: 'lowpass', f: 7000, sweep: 260, q: 0.5 }); tone(150, 0, 0.35, 'sine', 0.55, { slide: 30, atk: 0.002 }); noise(0.06, 1.1, 0.12, { f: 1800, sweep: 300, q: 0.5 }); var e = echo(); if (e) noise(0, 0.2, 0.2, { type: 'lowpass', f: 2500, out: e }); }); },
    ping() { P('ping', 250, 0.3, function () { tone(1175, 0, 0.12, 'triangle', 0.05); tone(1568, 0.05, 0.2, 'sine', 0.04); }); },
    winVillage() { P('winv', 2500, 3.4, function () { K.duck(3.2);
        [[293.7, 0], [370, 0.16], [440, 0.32], [587.3, 0.5]].forEach(function (a) { tone(a[0], a[1], 0.5, 'sawtooth', 0.045, { lp: 2200, atk: 0.02 }); tone(a[0] * 2, a[1], 0.4, 'triangle', 0.03); });
        [587.3, 740, 880, 1175, 1480].forEach(function (f, i) { bell(f, 0.9 + i * 0.1, 0.05, 2.2); }); tone(146.8, 0.5, 2, 'triangle', 0.1, { lp: 700, atk: 0.1 }); noise(0.9, 1.4, 0.05, { f: 9000, q: 0.5 }); sfx.birds(); }); },
    winWolf() { P('winw', 2500, 4, function () { K.duck(3.6);
        tone(73.4, 0, 3.4, 'sawtooth', 0.09, { lp: 500, atk: 0.3 }); tone(87.3, 0, 3.4, 'sawtooth', 0.07, { lp: 500, atk: 0.3 }); tone(110, 0, 3.4, 'sawtooth', 0.06, { lp: 500, atk: 0.3 });
        bell(207.7, 0.3, 0.06, 3); bell(146.8, 0.9, 0.05, 3); thump(0.8, 0.3); thump(1.0, 0.25); setTimeout(function () { sfx.howl(false); }, 250); }); },
    lose() { P('lose', 2500, 2.6, function () { K.duck(2.4); [392, 349, 311, 262].forEach(function (f, i) { tone(f, i * 0.28, 0.7, 'triangle', 0.08, { lp: 1500 }); }); bell(130.8, 0.9, 0.06, 2.4); }); },
    chat() { P('chat', 180, 0.1, function () { tone(vary(1400, 10), 0, 0.05, 'sine', 0.05); tone(vary(1900, 10), 0.04, 0.05, 'sine', 0.035); }); },
    react() { P('react', 120, 0.2, function () { tone(vary(880, 20), 0, 0.1, 'sine', 0.06, { slide: 1320 }); }); },
  };

  /* ---------------------------------------------------------------- NHẠC NỀN sinh tự động */
  var D = 2;   // hệ số nâng quãng tám: tăng để nhạc sáng hơn
  var MOODS = {
    lobby: { chords: [[38, 45, 50, 53], [34, 41, 46, 50], [36, 43, 48, 52], [31, 38, 43, 46]], hold: 9, pad: 0.05, lp: 760, wind: 0.045, beat: 0.62,
      mel: { kind: 'harp', p: 0.5, sc: [62, 65, 67, 69, 72, 74, 77, 79], oct: 0 }, howlP: 0.012, owlP: 0.006 },
    day: { chords: [[41, 48, 53, 57], [36, 43, 48, 52], [38, 45, 50, 53], [34, 41, 46, 50]], hold: 8, pad: 0.04, lp: 1000, wind: 0.02, beat: 0.5,
      mel: { kind: 'flute', p: 0.42, sc: [65, 67, 69, 72, 74, 77, 79], oct: 0 }, birdP: 0.16, wood: true },
    night: { chords: [[38, 45, 50], [39, 46, 51], [38, 44, 50], [36, 43, 48]], hold: 10, pad: 0.06, lp: 420, wind: 0.085, beat: 0.7,
      mel: { kind: 'celesta', p: 0.24, sc: [74, 77, 79, 81, 84, 86], oct: 0 }, cricket: true, howlP: 0.02, owlP: 0.025, heart: 0.5 },
    vote: { chords: [[38, 44, 50], [37, 44, 49], [38, 43, 50], [37, 42, 49]], hold: 6, pad: 0.07, lp: 640, wind: 0.05, beat: 0.74,
      mel: { kind: 'celesta', p: 0.14, sc: [74, 75, 79, 81], oct: 0 }, heart: 1, trem: true },
    end: { chords: [[38, 45, 50, 53], [34, 41, 46, 50]], hold: 10, pad: 0.04, lp: 600, wind: 0.04, beat: 0.8, mel: { kind: 'harp', p: 0.25, sc: [62, 65, 69, 72], oct: 0 }, howlP: 0.01 },
  };
  /* LỚP NHẠC THẬT (CC0, xem audio/LICENSES.txt): phát vòng lặp qua musicBus, chuyển mượt theo tâm trạng; lỗi tải thì chỉ còn nhạc sinh tự động */
  var TRACKS = { lobby: ['audio/passages.ogg', 0.55], day: ['audio/passages.ogg', 0.42], night: ['audio/insistent.ogg', 0.7], vote: ['audio/horror.mp3', 0.6], end: ['audio/passages.ogg', 0.5] };
  var FILES = { bufs: {}, cur: null };
  function loadFile(url, cb) {
    var n = N(), ac = n.ac, hit = FILES.bufs[url];
    if (hit && hit.ac === ac && hit.buf) return cb(hit.buf);
    if (hit && hit.ac === ac && hit.wait) return hit.wait.push(cb);
    var rec = FILES.bufs[url] = { ac: ac, wait: [cb], buf: null };
    fetch(url).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (ab) { return new Promise(function (ok, no) { ac.decodeAudioData(ab, ok, no); }); })
      .then(function (buf) { rec.buf = buf; var w = rec.wait; rec.wait = null; w.forEach(function (f) { f(buf); }); }).catch(function () { rec.wait = null; });
  }
  function fileFade(name) {
    var n = N(), ac = n.ac, t = ac.currentTime, def = TRACKS[name];
    if (FILES.cur && FILES.cur.url !== (def && def[0])) { var old = FILES.cur; old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0.0001, t, 1.1); setTimeout(function () { try { old.src.stop(); old.g.disconnect(); } catch (e) { /* */ } }, 6000); FILES.cur = null; }
    if (!def) return;
    if (FILES.cur) { FILES.cur.g.gain.setTargetAtTime(def[1], t, 1.2); return; }
    loadFile(def[0], function (buf) {
      if (B.mood !== name || FILES.cur || ac !== N().ac) return;
      var src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf; src.loop = true; g.gain.value = 0.0001; src.connect(g); g.connect(n.musicBus); src.start(0, Math.random() * Math.max(0, buf.duration - 1));
      g.gain.setTargetAtTime(def[1], ac.currentTime, 1.4); FILES.cur = { url: def[0], src: src, g: g };
    });
  }
  var B = { want: null, mood: null, ac: null, timer: 0, beat: 0, next: 0, chordAt: 0, ci: 0, tension: 0, up: false, brown: null };
  function brownBuf(ac) {
    if (B.brown && B.brown.ctx === ac) return B.brown.buf;
    var len = ac.sampleRate * 3, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { last = (last + 0.02 * (rnd() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    // nối vòng mượt
    for (var k = 0; k < 2000; k++) { var a = k / 2000; d[len - 2000 + k] = d[len - 2000 + k] * (1 - a) + d[k] * a; }
    B.brown = { ctx: ac, buf: buf }; return buf;
  }
  function build() {
    var n = N(), ac = n.ac; if (!ac || ac.state !== 'running') return false;
    if (B.up && B.ac === ac) return true;
    destroy(true);
    B.ac = ac; B.out = ac.createGain(); B.out.gain.value = 0.0001; B.out.connect(n.musicBus);
    // vang dội
    var dl = ac.createDelay(1.5), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain();
    dl.delayTime.value = 0.47; fb.gain.value = 0.42; lp.type = 'lowpass'; lp.frequency.value = 1500; wet.gain.value = 0.55;
    dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(B.out);
    B.send = ac.createGain(); B.send.connect(dl);
    B.mel = ac.createGain(); B.mel.connect(B.out); B.mel.connect(B.send);
    // pad: 3 giọng + lọc + lắc chậm
    B.pad = [0, 1, 2].map(function (i) {
      var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = i === 2 ? 'sine' : 'triangle'; o.detune.value = (i - 1) * 6; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0.0001;
      o.connect(f); f.connect(g); g.connect(B.out); g.connect(B.send); o.start(); return { o: o, g: g, f: f };
    });
    var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 140; B.lfo = lfo; lfo.connect(lg); B.pad.forEach(function (p) { lg.connect(p.f.frequency); }); lfo.start();
    // gió
    var src = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain();
    src.buffer = brownBuf(ac); src.loop = true; wf.type = 'bandpass'; wf.frequency.value = 520; wf.Q.value = 0.6; wg.gain.value = 0.0001;
    src.connect(wf); wf.connect(wg); wg.connect(B.out); src.start(); B.wind = { src: src, f: wf, g: wg };
    var wl = ac.createOscillator(), wlg = ac.createGain(); wl.frequency.value = 0.06; wlg.gain.value = 260; wl.connect(wlg); wlg.connect(wf.frequency); wl.start(); B.wl = wl;
    // dây rung (cho biểu quyết)
    var so = ac.createOscillator(), sg = ac.createGain(), tl = ac.createOscillator(), tg = ac.createGain(), sf = ac.createBiquadFilter();
    so.type = 'sawtooth'; so.frequency.value = 293.7; sf.type = 'lowpass'; sf.frequency.value = 900; sg.gain.value = 0.0001; tl.frequency.value = 6.5; tg.gain.value = 0.012; tl.connect(tg); tg.connect(sg.gain);
    so.connect(sf); sf.connect(sg); sg.connect(B.out); so.start(); tl.start(); B.str = { o: so, g: sg, tl: tl };
    B.up = true; return true;
  }
  function destroy(now) {
    var ac = B.ac, nodes = B;
    if (B.timer) { clearInterval(B.timer); B.timer = 0; }
    if (!ac || !B.up) { B.up = false; return; }
    var out = B.out, stopAll = function () {
      try { (nodes.pad || []).forEach(function (p) { p.o.stop(); }); nodes.lfo.stop(); nodes.wind.src.stop(); nodes.wl.stop(); nodes.str.o.stop(); nodes.str.tl.stop(); } catch (e) { /* đã dừng */ }
      try { out.disconnect(); } catch (e) { /* */ }
    };
    B.up = false;
    if (FILES.cur) { var fc = FILES.cur; FILES.cur = null; try { fc.g.gain.cancelScheduledValues(ac.currentTime); fc.g.gain.setTargetAtTime(0.0001, ac.currentTime, now ? 0.02 : 0.4); } catch (e) { /* */ } setTimeout(function () { try { fc.src.stop(); fc.g.disconnect(); } catch (e) { /* */ } }, now ? 100 : 2200); }
    if (now) stopAll(); else { try { out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4); } catch (e) { /* */ } setTimeout(stopAll, 2200); }
  }
  function setMood(name) {
    var m = MOODS[name]; if (!m || !build()) return;
    var ac = B.ac, t = ac.currentTime, k = 1.2;
    B.mood = name; B.m = m; B.beat = 0; B.next = t + 0.15; B.ci = 0; B.chordAt = 0;
    B.out.gain.cancelScheduledValues(t); B.out.gain.setTargetAtTime(1, t, 0.8);
    B.pad.forEach(function (p, i) { p.g.gain.setTargetAtTime(m.pad * (i === 2 ? 0.7 : 1), t, k); p.f.frequency.setTargetAtTime(m.lp, t, k); });
    B.wind.g.gain.setTargetAtTime(m.wind, t, k);
    B.str.g.gain.setTargetAtTime(m.trem ? 0.03 + B.tension * 0.04 : 0.0001, t, 0.8);
    B.str.o.frequency.setTargetAtTime(midi(m.chords[0][2] + 24), t, 0.5);
    if (!B.timer) B.timer = setInterval(pump, 150);
    chord(t); fileFade(name);
  }
  function chord(t) {
    var m = B.m, c = m.chords[B.ci % m.chords.length];
    B.pad.forEach(function (p, i) { p.o.frequency.setTargetAtTime(midi(c[i % c.length] + (i === 2 ? 12 : 0)), t, 1.6); });
    if (m.trem) B.str.o.frequency.setTargetAtTime(midi(c[c.length - 1] + 24), t, 0.7);
    B.chordAt = t + m.hold; B.ci++;
  }
  function pump() {
    var ac = B.ac, m = B.m; if (!ac || !m || !B.up) return;
    if (ac.state !== 'running') return;
    var now = ac.currentTime;
    if (now >= B.chordAt) chord(now);
    var bl = m.beat * (m.heart === 1 ? 1 - B.tension * 0.3 : 1);
    while (B.next < now + 0.45) { beat(B.next - now, m); B.next += bl; B.beat++; }
  }
  function beat(t, m) {
    t = Math.max(0, t);
    var mel = m.mel, i = B.beat;
    if (mel && rnd() < mel.p * (i % 4 === 0 ? 1.2 : 0.8)) {
      var n = pick(mel.sc) + mel.oct, f = midi(n);
      if (mel.kind === 'harp') { tone(f, t, 1.8, 'triangle', 0.05, { atk: 0.004, lp: 2600, out: B.mel }); tone(f * 2, t, 0.8, 'sine', 0.012, { out: B.mel }); }
      else if (mel.kind === 'flute') { tone(f, t, 0.9, 'triangle', 0.05, { atk: 0.07, lp: 2000, out: B.mel, detune: 4 }); noise(t, 0.3, 0.01, { f: f * 2, q: 4, out: B.mel }); }
      else { tone(f, t, 1.6, 'sine', 0.04, { atk: 0.003, out: B.mel }); tone(f * 2.76, t, 0.5, 'sine', 0.01, { out: B.mel }); tone(f * 4.1, t, 0.3, 'sine', 0.005, { out: B.mel }); }
    }
    if (m.wood && i % 4 === 0) { noise(t, 0.04, 0.03, { f: 1300, q: 4, out: B.out }); tone(540, t, 0.06, 'sine', 0.03, { out: B.out, slide: 420 }); }
    if (m.wood && i % 4 === 2 && rnd() < 0.6) { noise(t, 0.03, 0.02, { f: 1700, q: 4, out: B.out }); }
    if (m.cricket && i % 2 === 0 && rnd() < 0.5) { for (var k = 0; k < 3; k++) tone(4300 + rnd() * 120, t + k * 0.06, 0.03, 'sine', 0.006, { out: B.out, atk: 0.004 }); }
    if (m.birdP && rnd() < m.birdP) { var bf = vary(3300, 300); tone(bf, t, 0.08, 'sine', 0.012, { slide: bf * 1.25, out: B.out }); tone(bf * 1.25, t + 0.09, 0.07, 'sine', 0.01, { slide: bf, out: B.out }); }
    if (m.heart) {
      var hv = (0.1 + B.tension * 0.14) * m.heart;
      if (i % 2 === 0) { thump(t, hv); thump(t + 0.2, hv * 0.7); }
    }
    if (m.howlP && rnd() < m.howlP) sfx.howl(true);
    if (m.owlP && rnd() < m.owlP) sfx.owl();
  }
  var A = {
    music: function (name) {
      B.want = name;
      if (!name) return A.stop();
      if (!K.mOn()) return;
      if (!K.ready()) return;                // sẽ được gọi lại khi ctx chạy (hook run)
      if (B.up && B.mood === name) return;
      setMood(name);
    },
    tension: function (v) { B.tension = Math.max(0, Math.min(1, v || 0)); if (B.up && B.m && B.m.trem) B.str.g.gain.setTargetAtTime(0.03 + B.tension * 0.04, B.ac.currentTime, 0.5); },
    stop: function () { B.want = null; B.mood = null; B.m = null; destroy(false); },
    probe: function () {   // đo mức tín hiệu RMS ở master để kiểm tra có tiếng
      var n = N(); if (!n.ac || !n.master) return null;
      if (!A._an) { A._an = n.ac.createAnalyser(); A._an.fftSize = 2048; n.master.connect(A._an); }
      var d = new Float32Array(A._an.fftSize); A._an.getFloatTimeDomainData(d); var s = 0, pk = 0; for (var i = 0; i < d.length; i++) { s += d[i] * d[i]; pk = Math.max(pk, Math.abs(d[i])); }
      return { rms: Math.sqrt(s / d.length), peak: pk, state: n.ac.state, mood: B.mood };
    },
    sfx: sfx,
  };
  K.hooks.run.push(function () { if (B.want) { B.mood = null; A.music(B.want); } });
  K.hooks.halt.push(function () { destroy(true); B.mood = null; });
  K.hooks.mix.push(function () { if (!K.mOn()) { destroy(false); B.mood = null; } else if (B.want && !B.up) A.music(B.want); });
  root.MsAudio = A;
})(window);
