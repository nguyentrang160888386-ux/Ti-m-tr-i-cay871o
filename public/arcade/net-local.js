/* Góc Giải Trí – lớp kết nối thời gian thực (BroadcastChannel giữa các tab + Firebase RTDB của Tiệm Bán Trái Cây Sài Gòn).
   Tab/máy tạo bàn chạy "trọng tài" (CaroRoom / WerewolfRoom), giữ nguyên 100% giao thức:
     client → room : {t:'join'|'leave'|'act', room, from, ...}
     room → client : {t:'state', room, state} · {t:'evt', room, evt}
     sảnh          : danh sách bàn đang mở đồng bộ tức thì qua RTDB + BroadcastChannel */
(function (root) {
  'use strict';
  const uid = () => Math.random().toString(36).slice(2, 10);

  function getBridge() {
    try {
      if (root.__TTC_ARCADE_BRIDGE) return root.__TTC_ARCADE_BRIDGE;
      if (root.parent && root.parent !== root && root.parent.__TTC_ARCADE_BRIDGE) {
        return root.parent.__TTC_ARCADE_BRIDGE;
      }
    } catch (e) { /* khác origin */ }
    return null;
  }

  function me() {
    const id = uid();
    const isTestTab = /[?&]t=/.test(location.search);
    let name = '';
    let look = parseInt(id.slice(0, 7), 36) || 1;
    if (!isTestTab) {
      const br = getBridge();
      if (br && typeof br.getIdentity === 'function') {
        try {
          const info = br.getIdentity();
          if (info && info.name) name = String(info.name).slice(0, 20);
          if (info && info.look) look = Number(info.look) || look;
        } catch (e) { /* */ }
      }
      if (!name) {
        try { name = localStorage.getItem('arcade.name') || ''; } catch (e) { /* */ }
      }
    }
    if (!name || isTestTab) {
      name = 'Khách ' + (100 + Math.floor(Math.random() * 900));
    }
    return { id, name, look };
  }

  /* game: { create(opts, host) → room ; room.handle(from, msg, now) ; room.tick(now) ; room.summary() ; room.view(forId) } */
  function Net(game, channelName) {
    const ch = 'BroadcastChannel' in root ? new BroadcastChannel(channelName) : null;
    const br = getBridge();
    const self = me();
    const lobby = new Map();         // roomId → {sum, host, seen, via:'self'|'bc'|'rtdb'}
    const hosted = new Map();        // roomId → room (máy này làm trọng tài)
    const pendingEvts = new Map();   // roomId → evt[] chờ gửi kèm state lên RTDB
    const pendingRtc = new Map();    // roomId → [{from,to,data}] chờ gửi kèm state lên RTDB
    const hadRemote = new Set();     // roomId từng có người chơi từ máy khác tham gia
    const publishedToRtdb = new Set(); // roomId đang/đã phát lên RTDB
    const listeners = new Set();
    let joined = null;
    let rtdbSession = null;
    let lobbyPaused = false;

    const emit = (m) => listeners.forEach((f) => { try { f(m); } catch (e) { /* */ } });
    const sendBc = (m) => { if (ch) try { ch.postMessage(m); } catch (e) { /* */ } };

    function isSoloBotRoom(roomId) {
      if (!hosted.has(roomId) || joined !== roomId || hadRemote.has(roomId)) return false;
      const room = hosted.get(roomId);
      return !!(room && typeof room.isSoloBot === 'function' && room.isSoloBot());
    }

    function syncHostedToRtdb(force) {
      if (!rtdbSession) return;
      const rooms = [];
      for (const [id, r] of hosted) {
        if (isSoloBotRoom(id)) continue;
        rooms.push(r.summary());
        publishedToRtdb.add(id);
      }
      if (!rooms.length) return;
      rtdbSession.publishRooms(self.id, rooms, !!force);
    }

    function flushEvents(roomId) {
      const room = hosted.get(roomId); if (!room) return;
      const list = room.drain();
      if (!list || !list.length) return;
      let q = pendingEvts.get(roomId);
      if (!q) { q = []; pendingEvts.set(roomId, q); }
      list.forEach((evt) => {
        q.push(evt);
        const m = { t: 'evt', room: roomId, evt };
        sendBc(m);
        if (room.members().includes(self.id)) emit(m);
      });
    }

    function deliver(roomId) {
      const room = hosted.get(roomId); if (!room) return;
      const members = room.members();
      const viewsByPid = {};
      let hasRemoteMember = false;

      members.forEach((pid) => {
        const st = room.view(pid);
        viewsByPid[pid] = st;
        const m = { t: 'state', room: roomId, to: pid, state: st };
        if (pid === self.id) emit(m);
        else {
          hasRemoteMember = true;
          sendBc(m);
        }
      });

      if (hasRemoteMember) hadRemote.add(roomId);
      const evts = pendingEvts.get(roomId) || [];
      const rtcs = pendingRtc.get(roomId) || [];
      pendingEvts.delete(roomId);
      pendingRtc.delete(roomId);

      if (isSoloBotRoom(roomId)) {
        if (rtdbSession && publishedToRtdb.has(roomId)) {
          publishedToRtdb.delete(roomId);
          rtdbSession.unpublishRooms([roomId]);
        }
        return;
      }

      if (rtdbSession && (hasRemoteMember || hadRemote.has(roomId))) {
        publishedToRtdb.add(roomId);
        rtdbSession.publishState(roomId, viewsByPid, evts, rtcs);
      }
      if (members.length > 0) syncHostedToRtdb(false);
    }

    function deliverRtc(roomId) {
      if (!hosted.has(roomId) || !rtdbSession) return;
      const rtcs = pendingRtc.get(roomId) || [];
      pendingRtc.delete(roomId);
      if (!rtcs.length) return;
      publishedToRtdb.add(roomId);
      rtdbSession.publishState(roomId, null, [], rtcs);
    }

    function closeHostedRoom(roomId) {
      if (!hosted.has(roomId)) return;
      const wasPublished = publishedToRtdb.has(roomId);
      publishedToRtdb.delete(roomId);
      hosted.delete(roomId);
      lobby.delete(roomId);
      pendingEvts.delete(roomId);
      pendingRtc.delete(roomId);
      hadRemote.delete(roomId);
      sendBc({ t: 'bye', rooms: [roomId] });
      if (rtdbSession && wasPublished) rtdbSession.unpublishRooms([roomId]);
      emit({ t: 'lobby' });
    }

    function hostAct(roomId, from, msg) {
      const room = hosted.get(roomId); if (!room) return;
      if (from && from !== self.id) hadRemote.add(roomId);
      // Thứ tự chuẩn cho cả Cờ Caro & Ma Sói: cập nhật state trước rồi phát sự kiện để V luôn khớp
      room.handle(from, msg, Date.now());
      const drained = room.drain();
      if (drained && drained.length) {
        let q = pendingEvts.get(roomId);
        if (!q) { q = []; pendingEvts.set(roomId, q); }
        q.push(...drained);
      }
      deliver(roomId);
      if (drained && drained.length) {
        drained.forEach((evt) => {
          const m = { t: 'evt', room: roomId, evt };
          sendBc(m);
          if (room.members().includes(self.id)) emit(m);
        });
      }
    }

    if (br && typeof br.connectChannel === 'function') {
      rtdbSession = br.connectChannel(channelName, {
        onLobby(entries) {
          const now = Date.now();
          for (const [id, r] of lobby) {
            if (r.via === 'rtdb' && !hosted.has(id)) lobby.delete(id);
          }
          entries.forEach((e) => {
            if (!e || !e.sum || !e.sum.id) return;
            if (hosted.has(e.sum.id) || e.host === self.id) return;
            lobby.set(e.sum.id, { sum: e.sum, host: e.host, seen: now, via: 'rtdb' });
          });
          emit({ t: 'lobby' });
        },
        onInbox(roomId, m) {
          if (!m || !hosted.has(roomId)) return;
          if (m.t === 'join' || m.t === 'leave' || m.t === 'act') {
            hostAct(roomId, m.from, m);
            // Nếu bàn chờ chưa đánh ván nào mà không còn người thật nào trong bàn → đóng bàn ngay
            const room = hosted.get(roomId);
            if (m.t === 'leave' && room && room.members().length === 0) {
              closeHostedRoom(roomId);
            }
          } else if (m.t === 'rtc') {
            if (m.to === self.id && joined === roomId) {
              emit({ t: 'rtc', from: m.from, data: m.data });
            } else if (m.to && m.to !== self.id) {
              let rq = pendingRtc.get(roomId);
              if (!rq) { rq = []; pendingRtc.set(roomId, rq); }
              rq.push({ from: m.from, to: m.to, data: m.data });
              deliverRtc(roomId);
            }
          }
        },
        onRemoteState(roomId, state) {
          if (joined === roomId && !hosted.has(roomId)) {
            emit({ t: 'state', room: roomId, to: self.id, state });
          }
        },
        onRemoteEvent(roomId, evt) {
          if (joined === roomId && !hosted.has(roomId)) {
            emit({ t: 'evt', room: roomId, evt });
          }
        },
        onRemoteRtc(roomId, fromPid, data) {
          if (joined === roomId && !hosted.has(roomId)) {
            emit({ t: 'rtc', from: fromPid, data });
          }
        },
      });
    }

    if (ch) ch.onmessage = (e) => {
      const m = e.data;
      if (!m) return;
      if (m.t === 'hello') {
        m.rooms.forEach((s) => {
          if (!hosted.has(s.id)) lobby.set(s.id, { sum: s, host: m.who, seen: Date.now(), via: 'bc' });
        });
        emit({ t: 'lobby' });
      } else if (m.t === 'bye') {
        m.rooms.forEach((id) => lobby.delete(id)); emit({ t: 'lobby' });
      } else if ((m.t === 'join' || m.t === 'leave' || m.t === 'act') && hosted.has(m.room)) {
        // Nếu đã có rtdbSession thì tin từ máy khác/tab khác đi qua RTDB hoặc BroadcastChannel:
        // Chỉ xử lý qua BroadcastChannel nếu không có rtdbSession để tránh xử lý lặp 2 lần cùng 1 hành động
        if (!rtdbSession) hostAct(m.room, m.from, m);
      } else if (!rtdbSession && m.t === 'state' && m.to === self.id && joined === m.room) emit(m);
      else if (!rtdbSession && m.t === 'evt' && joined === m.room) emit(m);
      else if (!rtdbSession && m.t === 'rtc' && m.to === self.id && joined === m.room) emit({ t: 'rtc', from: m.from, data: m.data });
    };

    function hello() {
      const now = Date.now();
      const rooms = [];
      for (const [id, r] of hosted) {
        if (isSoloBotRoom(id)) {
          lobby.delete(id);
          continue;
        }
        const s = r.summary();
        rooms.push(s);
        if (!s.private) lobby.set(s.id, { sum: s, host: self.id, seen: now, via: 'self' });
        else lobby.delete(s.id);
      }
      sendBc({ t: 'hello', who: self.id, rooms: rooms.filter((s) => !s.private) });
      syncHostedToRtdb(false);
      for (const [id, r] of lobby) {
        if (lobbyPaused && r.via === 'rtdb') continue;
        const ttl = r.via === 'rtdb' ? 55000 : 5000;
        if (r.via !== 'self' && now - r.seen > ttl) lobby.delete(id);
      }
      if (!lobbyPaused) emit({ t: 'lobby' });
    }

    setInterval(hello, 1500);
    setInterval(() => {
      const now = Date.now();
      for (const [id, room] of hosted) {
        if (room.tick(now)) {
          const drained = room.drain();
          if (drained && drained.length) {
            let q = pendingEvts.get(id);
            if (!q) { q = []; pendingEvts.set(id, q); }
            q.push(...drained);
          }
          deliver(id);
          if (drained && drained.length) {
            drained.forEach((evt) => {
              const m = { t: 'evt', room: id, evt };
              sendBc(m);
              if (room.members().includes(self.id)) emit(m);
            });
          }
        }
        if (room.dead && room.dead(now)) {
          closeHostedRoom(id);
        }
      }
    }, 250);

    const onUnload = () => {
      const ids = [...hosted.keys()];
      if (ids.length) sendBc({ t: 'bye', rooms: ids });
      if (joined && !hosted.has(joined) && rtdbSession) {
        rtdbSession.sendToRoom(joined, { t: 'leave', room: joined, from: self.id });
      }
      if (rtdbSession) rtdbSession.disconnect();
    };
    addEventListener('pagehide', onUnload);
    addEventListener('beforeunload', onUnload);
    setTimeout(hello, 50);

    const api = {
      self,
      setName(n) {
        self.name = String(n).slice(0, 20) || self.name;
        try { localStorage.setItem('arcade.name', self.name); } catch (e) { /* */ }
      },
      on(f) { listeners.add(f); return () => listeners.delete(f); },
      rooms() { return [...lobby.values()].filter((r) => r.sum && !r.sum.private).map((r) => r.sum); },
      create(opts) {
        const id = 'b' + uid().slice(0, 5);
        hosted.set(id, game.create(Object.assign({ id }, opts), self));
        hello();
        return id;
      },
      join(roomId, extra) {
        if (joined && joined !== roomId && !hosted.has(joined) && rtdbSession) {
          rtdbSession.unwatchRoomState();
        }
        joined = roomId;
        const m = { t: 'join', room: roomId, from: self.id, who: Object.assign({}, extra || {}, { id: self.id, name: self.name, look: self.look }) };
        if (hosted.has(roomId)) {
          hostAct(roomId, self.id, m);
        } else {
          if (rtdbSession) {
            rtdbSession.watchRoomState(roomId, self.id);
            rtdbSession.sendToRoom(roomId, m);
          } else {
            sendBc(m);
          }
        }
      },
      act(msg) {
        if (!joined) return;
        const m = Object.assign({ t: 'act', room: joined, from: self.id }, msg);
        if (hosted.has(joined)) {
          hostAct(joined, self.id, m);
        } else if (rtdbSession) {
          rtdbSession.sendToRoom(joined, m);
        } else {
          sendBc(m);
        }
      },
      leave() {
        if (!joined) return;
        const prevRoom = joined;
        joined = null;
        const m = { t: 'leave', room: prevRoom, from: self.id };
        if (hosted.has(prevRoom)) {
          hostAct(prevRoom, self.id, m);
          const room = hosted.get(prevRoom);
          if (room && room.members().length === 0) {
            closeHostedRoom(prevRoom);
          }
        } else {
          if (rtdbSession) {
            rtdbSession.sendToRoom(prevRoom, m);
            rtdbSession.unwatchRoomState();
          } else {
            sendBc(m);
          }
        }
      },
      signal(toPid, data) {
        if (!joined || !toPid) return;
        try { if (JSON.stringify(data).length > 16384) return; } catch (e) { return; }
        const m = { t: 'rtc', room: joined, from: self.id, to: toPid, data };
        if (hosted.has(joined)) {
          if (rtdbSession) {
            let rq = pendingRtc.get(joined);
            if (!rq) { rq = []; pendingRtc.set(joined, rq); }
            rq.push({ from: self.id, to: toPid, data });
            deliverRtc(joined);
          } else {
            sendBc(m);
          }
        } else if (rtdbSession) {
          rtdbSession.sendToRoom(joined, m);
        } else {
          sendBc(m);
        }
      },
      hosting: (id) => hosted.has(id),
      hostedRoom: (id) => hosted.get(id),
      isSoloBot: () => !!(joined && isSoloBotRoom(joined)),
      setLobbyActive(active) {
        const want = !!active;
        if (want) {
          const wasPaused = lobbyPaused;
          lobbyPaused = false;
          if (rtdbSession && typeof rtdbSession.setLobbyActive === 'function') rtdbSession.setLobbyActive(true);
          if (wasPaused) emit({ t: 'lobby' });
          return;
        }
        lobbyPaused = true;
        if (rtdbSession && typeof rtdbSession.setLobbyActive === 'function') rtdbSession.setLobbyActive(false);
      },
      online: () => !!(rtdbSession || ch),
    };
    return api;
  }
  root.ArcadeNet = { Net, me };
})(window);
