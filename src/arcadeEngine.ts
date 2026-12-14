// Cầu nối Phố Trò Chơi (/arcade/, /caro/, /ma-soi/) với Tiệm Bán Trái Cây Sài Gòn
// Sử dụng chung hạ tầng Firebase Realtime Database (rtdbTrackedOnValue / rtdbTrackedSet) của game:
// - 0 kết nối nền khi đóng khung Phố Trò Chơi hoặc đang ở ngoài tiệm (tự động goOffline sau 5s)
// - Đồng bộ sảnh chờ (lobby), phòng đấu (state/inbox) và báo hiệu WebRTC voice chat cho Cờ Caro & Ma Sói

import { getDatabase, ref } from 'firebase/database';
import { rtdbTrackedGet, rtdbTrackedOnValue, rtdbTrackedSet, ttcCloud } from './firebaseCloud';
import {
  claimMasoiSeasonRewardApi,
  claimMasoiWalletApi,
  fetchArcadeBoardApi,
  fetchMasoiRewardsApi,
} from './workerApi';

export interface ArcadeIdentity {
  uid: string;
  name: string;
  av: any;
  look: number;
  loggedIn: boolean;
  isAdmin: boolean;
}

export interface ArcadeChannelHandlers {
  onLobby?: (entries: Array<{ sum: any; host: string; ts: number }>) => void;
  onInbox?: (roomId: string, msg: any) => void;
  onRemoteState?: (roomId: string, state: any) => void;
  onRemoteEvent?: (roomId: string, evt: any) => void;
  onRemoteRtc?: (roomId: string, fromPid: string, data: any) => void;
}

export const ARCADE_ENABLED = false;

const ROOM_TTL_MS = 55000;
const ROOM_GC_MS = 180000;
const HEARTBEAT_MS = 20000;

function hashLook(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % 900000) + 1000;
}

function getShopIdentity(): ArcadeIdentity {
  let name = '';
  let uid = '';
  let loggedIn = false;
  let isAdmin = false;
  try {
    const cloud: any = ttcCloud || (window as any).ttcCloud;
    if (cloud) {
      if (cloud.user && cloud.user.uid) {
        uid = String(cloud.user.uid);
        loggedIn = !cloud.user.isAnonymous;
      }
      if (loggedIn && typeof cloud.isCurrentUserAdmin === 'function') {
        isAdmin = !!cloud.isCurrentUserAdmin();
      }
      const info = cloud.bridge && typeof cloud.bridge.getShopInfo === 'function' ? cloud.bridge.getShopInfo() : null;
      if (info && info.shopName) {
        name = String(info.shopName).trim();
      }
      if (!name && cloud.user && cloud.user.displayName) {
        name = String(cloud.user.displayName).trim();
      }
    }
  } catch {}

  if (!name) {
    try {
      const raw = localStorage.getItem('tiemtraicaysaigon') || localStorage.getItem('ttc_save_v1');
      if (raw && raw.charAt(0) === '{') {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.shopName || parsed.playerName || parsed.name)) {
          name = String(parsed.shopName || parsed.playerName || parsed.name).trim();
        }
      }
    } catch {}
  }

  if (!name) {
    try {
      name = localStorage.getItem('arcade.name') || '';
    } catch {}
  }

  name = (name || 'Chủ tiệm').slice(0, 20);
  const seedKey = uid || name || 'ttc';
  return {
    uid: uid || 'guest_' + hashLook(seedKey).toString(36),
    name,
    av: null,
    look: hashLook(seedKey),
    loggedIn,
    isAdmin,
  };
}

function canAccessArcade(): boolean {
  if (!ARCADE_ENABLED) return false;
  try {
    const cloud: any = ttcCloud || (window as any).ttcCloud;
    if (!cloud || !cloud.user || !cloud.user.uid || cloud.user.isAnonymous) {
      return false;
    }
    const info =
      cloud.bridge && typeof cloud.bridge.getShopInfo === 'function'
        ? cloud.bridge.getShopInfo()
        : null;
    if (!info || !info.hasShop) return false;
    const level = Math.floor(Number(info.level) || 0);
    return level > 4;
  } catch {
    return false;
  }
}

const CARO_CLAIM_DISABLED: boolean = true;

function claimCouponsToShop(source: 'caro' | 'masoi', amountVnd: number): { ok: boolean; vnd: number; why?: string } {
  if (!ARCADE_ENABLED) {
    return { ok: false, vnd: 0, why: 'Phố game đang tạm đóng' };
  }
  if (source === 'caro' && CARO_CLAIM_DISABLED) {
    return { ok: false, vnd: 0, why: 'Tính năng rút tiền Caro về tiệm đang tạm khóa' };
  }
  const n = Math.floor(Number(amountVnd) || 0);
  if (n <= 0) return { ok: false, vnd: 0, why: 'Ví đang trống' };
  const vnd = n;
  try {
    const cloud: any = ttcCloud || (window as any).ttcCloud;
    const label = source === 'masoi' ? 'Thưởng Ma Sói' : 'Thưởng Cờ Caro';
    if (cloud && cloud.bridge && typeof cloud.bridge.addRewardMoney === 'function') {
      cloud.bridge.addRewardMoney(vnd, `${label} (+${vnd.toLocaleString('vi-VN')}đ)`);
      return { ok: true, vnd };
    }
    const w = window as any;
    if (typeof w.earn === 'function') {
      w.earn(vnd);
      if (typeof w.save === 'function') w.save();
      return { ok: true, vnd };
    }
  } catch {}
  return { ok: true, vnd };
}

function normalizeChannelKey(channelName: string): string {
  const clean = String(channelName || 'caro')
    .toLowerCase()
    .replace(/^arcade[-_]?/, '')
    .replace(/[^a-z0-9_]/g, '');
  return 'arcade_' + (clean || 'caro');
}

function summaryDiffKey(sum: any): string {
  if (!sum || typeof sum !== 'object') return '';
  // Bỏ qua biến thiên mỗi giây của autoLeft để không ghi RTDB liên tục khi đếm ngược
  const clone = Object.assign({}, sum);
  if ('autoLeft' in clone) {
    clone.autoLeft = clone.autoLeft > 0 ? 1 : 0;
  }
  return JSON.stringify(clone);
}

const activeSessions = new Set<{ disconnect: () => void }>();

function connectChannel(channelName: string, handlers: ArcadeChannelHandlers) {
  if (!ARCADE_ENABLED) {
    return {
      publishRooms: () => {},
      publishState: () => {},
      unpublishRooms: () => {},
      watchRoomState: () => {},
      unwatchRoomState: () => {},
      sendToRoom: () => {},
      setLobbyActive: () => {},
      disconnect: () => {},
    };
  }
  let rtdb: ReturnType<typeof getDatabase> | null = null;
  try {
    rtdb = getDatabase();
  } catch {
    rtdb = null;
  }

  const rootPath = `serverEvent/${normalizeChannelKey(channelName)}`;
  let closed = false;
  let lobbyUnsub: (() => void) | null = null;
  let stateUnsub: (() => void) | null = null;
  let watchedRoomId: string | null = null;
  let lastSeenEvtSeq = 0;
  let lastSeenRtcSeq = 0;
  let lastSeenStateSeq = -1;

  const hostedRooms = new Map<
    string,
    {
      diffKey: string;
      publishedAt: number;
      inboxUnsub: (() => void) | null;
      processedMsgIds: Set<string>;
      stateSeq: number;
      lastViews: Record<string, any>;
      evtSeq: number;
      evts: Array<{ seq: number; evt: any; ts: number }>;
      rtcSeq: number;
      rtc: Array<{ seq: number; from: string; to: string; data: any; ts: number }>;
    }
  >();

  function startLobbyListener() {
    if (closed || !rtdb || lobbyUnsub) return;
    const lobbyRef = ref(rtdb, `${rootPath}/lobby`);
    lobbyUnsub = rtdbTrackedOnValue(
      lobbyRef,
      (snap) => {
        if (closed) return;
        const val = snap.val();
        const now = Date.now();
        const entries: Array<{ sum: any; host: string; ts: number }> = [];
        if (val && typeof val === 'object') {
          for (const [roomId, raw] of Object.entries<any>(val)) {
            if (!raw || typeof raw !== 'object') continue;
            const ts = Number(raw.ts) || 0;
            if (now - ts > ROOM_GC_MS && rtdb && !hostedRooms.has(roomId)) {
              // Dọn bàn mồ côi quá 3 phút để tiết kiệm dung lượng RTDB
              rtdbTrackedSet(ref(rtdb, `${rootPath}/lobby/${roomId}`), null).catch(() => {});
              rtdbTrackedSet(ref(rtdb, `${rootPath}/state/${roomId}`), null).catch(() => {});
              rtdbTrackedSet(ref(rtdb, `${rootPath}/inbox/${roomId}`), null).catch(() => {});
              continue;
            }
            if (now - ts > ROOM_TTL_MS) continue;
            try {
              const sum = typeof raw.j === 'string' ? JSON.parse(raw.j) : raw.sum;
              if (sum && sum.id) {
                entries.push({ sum, host: String(raw.host || ''), ts });
              }
            } catch {}
          }
        }
        if (handlers.onLobby) {
          try {
            handlers.onLobby(entries);
          } catch {}
        }
      },
      () => {},
    );
  }

  function stopLobbyListener() {
    if (lobbyUnsub) {
      try {
        lobbyUnsub();
      } catch {}
      lobbyUnsub = null;
    }
  }

  function setLobbyActive(active: boolean) {
    if (closed) return;
    if (!active) {
      stopLobbyListener();
      return;
    }
    startLobbyListener();
  }

  function ensureHostedRoom(roomId: string) {
    let entry = hostedRooms.get(roomId);
    if (entry) return entry;
    entry = {
      diffKey: '',
      publishedAt: 0,
      inboxUnsub: null,
      processedMsgIds: new Set<string>(),
      stateSeq: 0,
      lastViews: {},
      evtSeq: 0,
      evts: [],
      rtcSeq: 0,
      rtc: [],
    };
    hostedRooms.set(roomId, entry);

    if (rtdb && !closed) {
      const inboxRef = ref(rtdb, `${rootPath}/inbox/${roomId}`);
      entry.inboxUnsub = rtdbTrackedOnValue(
        inboxRef,
        (snap) => {
          if (closed || !hostedRooms.has(roomId)) return;
          const val = snap.val();
          if (!val || typeof val !== 'object') return;
          const cur = hostedRooms.get(roomId);
          if (!cur) return;
          const items = Object.entries<any>(val)
            .map(([msgId, raw]) => ({ msgId, raw, ts: Number(raw && raw.ts) || 0 }))
            .sort((a, b) => a.ts - b.ts);

          for (const item of items) {
            if (cur.processedMsgIds.has(item.msgId)) continue;
            cur.processedMsgIds.add(item.msgId);
            if (cur.processedMsgIds.size > 400) {
              const first = cur.processedMsgIds.values().next().value;
              if (first) cur.processedMsgIds.delete(first);
            }
            if (rtdb) {
              rtdbTrackedSet(ref(rtdb, `${rootPath}/inbox/${roomId}/${item.msgId}`), null).catch(() => {});
            }
            try {
              const msg = typeof item.raw.j === 'string' ? JSON.parse(item.raw.j) : item.raw;
              if (msg && handlers.onInbox) {
                handlers.onInbox(roomId, msg);
              }
            } catch {}
          }
        },
        () => {},
      );
    }
    return entry;
  }

  function publishRooms(selfId: string, summaries: any[], force = false) {
    if (closed || !rtdb) return;
    const now = Date.now();
    const activeIds = new Set<string>();
    for (const s of summaries) {
      if (!s || !s.id) continue;
      activeIds.add(s.id);
      const entry = ensureHostedRoom(s.id);
      const dKey = summaryDiffKey(s);
      if (!force && dKey === entry.diffKey && now - entry.publishedAt < HEARTBEAT_MS) {
        continue;
      }
      entry.diffKey = dKey;
      entry.publishedAt = now;
      rtdbTrackedSet(ref(rtdb, `${rootPath}/lobby/${s.id}`), {
        j: JSON.stringify(s),
        host: selfId,
        ts: now,
      }).catch(() => {});
    }
  }

  function publishState(
    roomId: string,
    viewsByPid: Record<string, any> | null,
    newEvts: any[],
    newRtc?: Array<{ from: string; to: string; data: any }>,
  ) {
    if (closed || !rtdb) return;
    const entry = ensureHostedRoom(roomId);
    const now = Date.now();
    if (viewsByPid) {
      entry.lastViews = viewsByPid;
      entry.stateSeq++;
    }
    if (Array.isArray(newEvts) && newEvts.length > 0) {
      for (const evt of newEvts) {
        entry.evts.push({ seq: ++entry.evtSeq, evt, ts: now });
      }
      if (entry.evts.length > 10) {
        entry.evts.splice(0, entry.evts.length - 10);
      }
    }
    if (Array.isArray(newRtc) && newRtc.length > 0) {
      for (const r of newRtc) {
        entry.rtc.push({ seq: ++entry.rtcSeq, from: r.from, to: r.to, data: r.data, ts: now });
      }
    }
    if (entry.rtc.length > 0) {
      entry.rtc = entry.rtc.filter((x) => !x.ts || now - x.ts <= 15000);
      if (entry.rtc.length > 40) {
        entry.rtc.splice(0, entry.rtc.length - 40);
      }
    }
    const payload = {
      views: entry.lastViews,
      evts: entry.evts,
      rtc: entry.rtc,
      seq: entry.evtSeq,
      rtcSeq: entry.rtcSeq,
      stateSeq: entry.stateSeq,
    };
    rtdbTrackedSet(ref(rtdb, `${rootPath}/state/${roomId}`), {
      j: JSON.stringify(payload),
      ts: now,
    }).catch(() => {});
  }

  function unpublishRooms(roomIds: string[]) {
    if (!Array.isArray(roomIds)) return;
    for (const roomId of roomIds) {
      const entry = hostedRooms.get(roomId);
      if (entry) {
        if (entry.inboxUnsub) {
          try {
            entry.inboxUnsub();
          } catch {}
          entry.inboxUnsub = null;
        }
        hostedRooms.delete(roomId);
      }
      if (rtdb) {
        rtdbTrackedSet(ref(rtdb, `${rootPath}/lobby/${roomId}`), null).catch(() => {});
        rtdbTrackedSet(ref(rtdb, `${rootPath}/inbox/${roomId}`), null).catch(() => {});
        rtdbTrackedSet(ref(rtdb, `${rootPath}/state/${roomId}`), null).catch(() => {});
      }
    }
  }

  function unwatchRoomState() {
    if (stateUnsub) {
      try {
        stateUnsub();
      } catch {}
      stateUnsub = null;
    }
    watchedRoomId = null;
    lastSeenEvtSeq = 0;
    lastSeenRtcSeq = 0;
    lastSeenStateSeq = -1;
  }

  function watchRoomState(roomId: string, selfId: string) {
    if (closed || !rtdb || !roomId) return;
    if (watchedRoomId === roomId && stateUnsub) return;
    unwatchRoomState();
    watchedRoomId = roomId;
    let firstSnap = true;
    const stateRef = ref(rtdb, `${rootPath}/state/${roomId}`);
    stateUnsub = rtdbTrackedOnValue(
      stateRef,
      (snap) => {
        if (closed || watchedRoomId !== roomId) return;
        const val = snap.val();
        if (!val || typeof val.j !== 'string') return;
        try {
          const bundle = JSON.parse(val.j);
          const myView = bundle && bundle.views ? bundle.views[selfId] : null;
          const stSeq = typeof bundle.stateSeq === 'number' ? bundle.stateSeq : null;
          if (myView && handlers.onRemoteState && (stSeq === null || stSeq !== lastSeenStateSeq)) {
            if (stSeq !== null) lastSeenStateSeq = stSeq;
            handlers.onRemoteState(roomId, myView);
          }
          if (Array.isArray(bundle.evts)) {
            for (const item of bundle.evts) {
              if (item && item.seq > lastSeenEvtSeq) {
                lastSeenEvtSeq = item.seq;
                if (handlers.onRemoteEvent) {
                  handlers.onRemoteEvent(roomId, item.evt);
                }
              }
            }
          }
          if (Array.isArray(bundle.rtc)) {
            const now = Date.now();
            for (const item of bundle.rtc) {
              if (!item || item.seq <= lastSeenRtcSeq) continue;
              lastSeenRtcSeq = item.seq;
              if (firstSnap && item.ts && now - item.ts > 20000) continue;
              if (item.to === selfId && handlers.onRemoteRtc) {
                handlers.onRemoteRtc(roomId, item.from, item.data);
              }
            }
          }
          firstSnap = false;
        } catch {}
      },
      () => {},
    );
  }

  function sendToRoom(roomId: string, msg: any) {
    if (closed || !rtdb || !roomId || !msg) return;
    const now = Date.now();
    const msgId = `${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    rtdbTrackedSet(ref(rtdb, `${rootPath}/inbox/${roomId}/${msgId}`), {
      j: JSON.stringify(msg),
      ts: now,
    }).catch(() => {});
  }

  function disconnect() {
    if (closed) return;
    closed = true;
    activeSessions.delete(session);
    stopLobbyListener();
    unwatchRoomState();
    const allHosted = [...hostedRooms.keys()];
    unpublishRooms(allHosted);
  }

  startLobbyListener();

  const session = {
    publishRooms,
    publishState,
    unpublishRooms,
    watchRoomState,
    unwatchRoomState,
    sendToRoom,
    setLobbyActive,
    disconnect,
  };
  activeSessions.add(session);
  return session;
}

const BOARD_CACHE_TTL_MS = 60000;
const BOARD_TOP_LIMIT = 60;
const BOARD_WRITE_TTL_MS = 12 * 60 * 60 * 1000;
const boardCaches: Record<string, any[]> = { caro: [], masoi: [] };
const boardRefreshCbs: Record<string, Array<() => void>> = { caro: [], masoi: [] };
const boardFetchedAt: Record<string, number> = { caro: 0, masoi: 0 };
const boardFetching: Record<string, Promise<void> | null> = { caro: null, masoi: null };
const lastBoardPublishSig: Record<string, string> = { caro: '', masoi: '' };

function notifyBoardListeners(game: 'caro' | 'masoi') {
  const cbs = boardRefreshCbs[game] || [];
  for (const cb of [...cbs]) {
    try {
      cb();
    } catch {}
  }
}

function compactLeaderboardCache(game: 'caro' | 'masoi', list: any[], myUid: string): any[] {
  if (list.length <= BOARD_TOP_LIMIT * 2) return list;
  if (game === 'caro') {
    const keep = new Map<string, any>();
    const byElo = list.slice().sort((a, b) => (Number(b.elo) || 0) - (Number(a.elo) || 0));
    for (const r of byElo.slice(0, BOARD_TOP_LIMIT)) {
      if (r && r.uid) keep.set(String(r.uid), r);
    }
    const byCup = list.slice().sort((a, b) => (Number(b.cupPts) || 0) - (Number(a.cupPts) || 0) || (Number(b.elo) || 0) - (Number(a.elo) || 0));
    for (const r of byCup.slice(0, BOARD_TOP_LIMIT)) {
      if (r && r.uid) keep.set(String(r.uid), r);
    }
    if (myUid) {
      const mine = list.find((r) => r && r.uid === myUid);
      if (mine) keep.set(myUid, mine);
    }
    return [...keep.values()];
  }
  const byMr = list.slice().sort((a, b) => (Number(b.mr) || 0) - (Number(a.mr) || 0));
  const out = byMr.slice(0, BOARD_TOP_LIMIT);
  if (myUid && !out.some((r) => r && r.uid === myUid)) {
    const mine = list.find((r) => r && r.uid === myUid);
    if (mine) out.push(mine);
  }
  return out;
}

function refreshLeaderboard(game: 'caro' | 'masoi', force = false): Promise<void> {
  if (!ARCADE_ENABLED) return Promise.resolve();
  const now = Date.now();
  if (!force && boardFetchedAt[game] > 0 && now - boardFetchedAt[game] < BOARD_CACHE_TTL_MS) {
    return Promise.resolve();
  }
  if (boardFetching[game]) return boardFetching[game]!;
  const myUid = getShopIdentity().uid || '';

  const p = fetchArcadeBoardApi(game)
    .then((res) => {
      if (!res || !res.ok || !Array.isArray(res.rows)) return;
      const list = res.rows.filter((item: any) => item && typeof item === 'object');
      boardCaches[game] = compactLeaderboardCache(game, list, myUid);
      boardFetchedAt[game] = Date.now();
      notifyBoardListeners(game);
    })
    .catch(() => {})
    .finally(() => {
      boardFetching[game] = null;
    });
  boardFetching[game] = p;
  return p;
}

function boardSigOf(game: 'caro' | 'masoi', uid: string, clean: Record<string, any>): string {
  if (game === 'caro') {
    return JSON.stringify([
      uid,
      clean.name,
      clean.elo,
      clean.games,
      clean.look,
      clean.av || null,
      clean.frame || 'f_none',
      clean.title || null,
      clean.season || 0,
      clean.cupWeek || '',
      clean.cupPts || 0,
      clean.cupGames || 0,
    ]);
  }
  return JSON.stringify([
    uid,
    clean.name,
    clean.mr,
    clean.games,
    clean.look,
    clean.eq || null,
    clean.season || 0,
  ]);
}

function publishLeaderboardEntry(game: 'caro' | 'masoi', entry: Record<string, any>) {
  if (!ARCADE_ENABLED) return;
  if (!entry || typeof entry !== 'object') return;
  const idInfo = getShopIdentity();
  const uid = String(entry.uid || idInfo.uid || '').trim();
  if (!uid) return;
  const clean: Record<string, any> = {
    ...entry,
    uid,
    name: String(entry.name || idInfo.name || 'Chủ tiệm').slice(0, 28),
    updatedAt: Date.now(),
  };
  const list = boardCaches[game] || [];
  const idx = list.findIndex((r) => r && r.uid === uid);
  if (idx >= 0) list[idx] = clean;
  else list.push(clean);
  boardCaches[game] = list;

  if (!activeSessions.size) return;
  const sig = boardSigOf(game, uid, clean);
  if (lastBoardPublishSig[game] === sig) return;
  const lsKey = `ttc_lb_sig_${game}_${uid}`;
  try {
    const raw = localStorage.getItem(lsKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.sig === sig && Date.now() - (Number(parsed.at) || 0) < BOARD_WRITE_TTL_MS) {
        lastBoardPublishSig[game] = sig;
        return;
      }
    }
  } catch {}
  lastBoardPublishSig[game] = sig;
  try {
    localStorage.setItem(lsKey, JSON.stringify({ sig, at: Date.now() }));
  } catch {}
  try {
    const rtdb = getDatabase();
    const safeKey = uid.replace(/[.#$/[\]]/g, '_');
    rtdbTrackedSet(ref(rtdb, `serverEvent/arcade_${game}/board/${safeKey}`), clean).catch(() => {});
  } catch {}
}

function getLeaderboardEntries(game: 'caro' | 'masoi'): any[] {
  if (!ARCADE_ENABLED) return [];
  return Array.isArray(boardCaches[game]) ? boardCaches[game].slice() : [];
}

function onLeaderboardUpdate(game: 'caro' | 'masoi', cb: () => void): () => void {
  if (!ARCADE_ENABLED) return () => {};
  if (!boardRefreshCbs[game]) boardRefreshCbs[game] = [];
  boardRefreshCbs[game].push(cb);
  // Ma Sói không gọi refreshLeaderboard riêng nên giữ tự nạp 1 lần khi đăng ký (không giữ listener nền)
  if (game === 'masoi') {
    refreshLeaderboard('masoi', false).catch(() => {});
  }
  return () => {
    const arr = boardRefreshCbs[game];
    if (!arr) return;
    const i = arr.indexOf(cb);
    if (i >= 0) arr.splice(i, 1);
  };
}

function stopAllBoardListeners() {
  boardFetching.caro = null;
  boardFetching.masoi = null;
}

function disconnectAllChannels() {
  for (const s of [...activeSessions]) {
    try {
      s.disconnect();
    } catch {}
  }
  activeSessions.clear();
  stopAllBoardListeners();
}

async function claimMasoiWalletToShop(
  amountVnd: number,
): Promise<{ ok: boolean; amount: number; vnd: number; why?: string; dailyUsed?: number; dailyCap?: number }> {
  if (!ARCADE_ENABLED) {
    return { ok: false, amount: 0, vnd: 0, why: 'Phố game đang tạm đóng' };
  }
  const cleanAmount = Math.max(0, Math.floor(Number(amountVnd) || 0));
  if (cleanAmount <= 0) {
    return { ok: false, amount: 0, vnd: 0, why: 'Ví Sói đang trống' };
  }
  try {
    const res = await claimMasoiWalletApi(cleanAmount);
    if (!res || !res.ok) {
      return {
        ok: false,
        amount: 0,
        vnd: 0,
        why: res?.error || 'Chưa nhận được tiền về tiệm, thử lại sau nha!',
      };
    }
    const granted = Math.max(0, Math.floor(Number(res.amount) || 0));
    if (granted <= 0) {
      return { ok: false, amount: 0, vnd: 0, why: 'Hôm nay đã nhận đủ hạn mức Ví Sói rồi!' };
    }
    const localRes = claimCouponsToShop('masoi', granted);
    if (!localRes.ok) {
      return { ok: false, amount: 0, vnd: 0, why: localRes.why || 'Chưa cộng được tiền vào tiệm' };
    }
    return {
      ok: true,
      amount: granted,
      vnd: localRes.vnd || granted,
      dailyUsed: res.dailyUsed,
      dailyCap: res.dailyCap,
    };
  } catch {
    return { ok: false, amount: 0, vnd: 0, why: 'Chưa kết nối được máy chủ nhận tiền!' };
  }
}

const arcadeBridge = {
  getIdentity: getShopIdentity,
  canAccessArcade,
  claimCoupons: claimCouponsToShop,
  claimMasoiWallet: claimMasoiWalletToShop,
  getMasoiSeasonRewards: () =>
    ARCADE_ENABLED
      ? fetchMasoiRewardsApi()
      : Promise.resolve({ ok: false, error: 'Phố game đang tạm đóng' }),
  claimMasoiSeasonReward: (season: number) =>
    ARCADE_ENABLED
      ? claimMasoiSeasonRewardApi(season)
      : Promise.resolve({ ok: false, error: 'Phố game đang tạm đóng' }),
  connectChannel,
  disconnectAllChannels,
  publishLeaderboardEntry,
  getLeaderboardEntries,
  refreshLeaderboard,
  onLeaderboardUpdate,
};

if (ARCADE_ENABLED) {
  try {
    if (ttcCloud && typeof ttcCloud.subscribe === 'function') {
      ttcCloud.subscribe(() => {
        try {
          (window as any).NetcoArcade?.refreshPosition?.();
        } catch {}
      });
    }
  } catch {}

  (window as any).__TTC_ARCADE_BRIDGE = arcadeBridge;
}
export default arcadeBridge;
