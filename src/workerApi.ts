import { getAuth } from 'firebase/auth';
import { TrustedClock } from './antiCheat';
import type { AdminActionName } from './adminAuthLogic';

export const WORKER_API_BASE = 'https://tiemtraicay-api.micay.workers.dev';

export interface WorkerBaseResponse {
  ok: boolean;
  error?: string;
  code?: string;
  httpStatus?: number;
  [key: string]: any;
}

// Phiên Admin 2FA lưu CHỈ trong RAM trình duyệt (tuyệt đối không lưu localStorage / sessionStorage)
let _adminSessionToken = '';
let _adminSessionExpiresAt = 0;
let _adminSessionUid = '';
let _onAdminSessionChange: (() => void) | null = null;

export function setAdminSessionChangeListener(cb: (() => void) | null): void {
  _onAdminSessionChange = cb;
}

export function setAdminSession(token: string, expiresAt: number, uid: string): void {
  _adminSessionToken = String(token || '').trim();
  _adminSessionExpiresAt = Number.isFinite(expiresAt) ? Math.floor(expiresAt) : 0;
  _adminSessionUid = String(uid || '').trim();
  try {
    _onAdminSessionChange?.();
  } catch {}
}

export function clearAdminSession(): void {
  const hadSession = Boolean(_adminSessionToken || _adminSessionExpiresAt || _adminSessionUid);
  _adminSessionToken = '';
  _adminSessionExpiresAt = 0;
  _adminSessionUid = '';
  if (hadSession) {
    try {
      _onAdminSessionChange?.();
    } catch {}
  }
}

export function getAdminSessionState(expectedUid?: string): {
  valid: boolean;
  token: string;
  expiresAt: number;
  uid: string;
} {
  const now = TrustedClock.now();
  if (!_adminSessionToken || _adminSessionExpiresAt <= now) {
    if (_adminSessionToken || _adminSessionExpiresAt || _adminSessionUid) {
      _adminSessionToken = '';
      _adminSessionExpiresAt = 0;
      _adminSessionUid = '';
    }
    return { valid: false, token: '', expiresAt: 0, uid: '' };
  }
  if (expectedUid && _adminSessionUid && expectedUid !== _adminSessionUid) {
    return { valid: false, token: '', expiresAt: 0, uid: '' };
  }
  return {
    valid: true,
    token: _adminSessionToken,
    expiresAt: _adminSessionExpiresAt,
    uid: _adminSessionUid,
  };
}

export function hasValidAdminSession(expectedUid?: string): boolean {
  return getAdminSessionState(expectedUid).valid;
}

async function getFirebaseIdToken(forceRefresh = false): Promise<string> {
  try {
    const auth = getAuth();
    const user = auth?.currentUser;
    if (!user) return '';
    return await user.getIdToken(forceRefresh);
  } catch {
    return '';
  }
}

export async function callWorker<T extends WorkerBaseResponse = WorkerBaseResponse>(
  path: string,
  options?: {
    method?: 'GET' | 'POST';
    body?: any;
    auth?: 'required' | 'optional' | 'none';
    adminSession?: boolean;
    extraHeaders?: Record<string, string>;
    timeoutMs?: number;
    keepalive?: boolean;
  },
): Promise<T> {
  const method = options?.method || 'GET';
  const authMode = options?.auth ?? 'required';
  const timeoutMs = options?.timeoutMs ?? 15000;

  let token = '';
  let currentUid = '';
  if (authMode !== 'none') {
    try {
      currentUid = getAuth()?.currentUser?.uid || '';
    } catch {}
    token = await getFirebaseIdToken(false);
    if (authMode === 'required' && !token) {
      return {
        ok: false,
        error: 'Vui lòng đăng nhập tài khoản trước nha!',
        code: 'UNAUTHENTICATED',
      } as T;
    }
  }

  let adminSessionToken = '';
  if (options?.adminSession) {
    const sess = getAdminSessionState(currentUid || undefined);
    if (!sess.valid) {
      clearAdminSession();
      return {
        ok: false,
        httpStatus: 401,
        code: 'ADMIN_SESSION_REQUIRED',
        error: 'Phiên xác minh Admin 2FA đã hết hạn. Vui lòng nhập lại mã PIN bí mật!',
      } as T;
    }
    adminSessionToken = sess.token;
  }

  const doFetch = async (authToken: string): Promise<Response> => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const headers: Record<string, string> = {};
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      if (adminSessionToken) {
        headers['X-Admin-Session'] = adminSessionToken;
      }
      if (options?.extraHeaders) {
        for (const [hk, hv] of Object.entries(options.extraHeaders)) {
          if (typeof hv === 'string' && hv.length > 0) {
            headers[hk] = hv;
          }
        }
      }
      if (method === 'POST' && options?.body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }
      return await fetch(`${WORKER_API_BASE}${path}`, {
        method,
        headers,
        body: method === 'POST' && options?.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: ctrl.signal,
        ...(options?.keepalive ? { keepalive: true } : {}),
      });
    } finally {
      clearTimeout(timer);
    }
  };

  const canAutoRetryGet = method === 'GET';
  const maxRetries = canAutoRetryGet ? 2 : 0;
  let activeToken = token;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      let res = await doFetch(activeToken);
      if (res.status === 401 && authMode !== 'none') {
        const peek = await res
          .clone()
          .json()
          .catch(() => null);
        const isAdminAuthRejection =
          peek && typeof peek.code === 'string' && peek.code.startsWith('ADMIN_');
        if (!isAdminAuthRejection) {
          const freshToken = await getFirebaseIdToken(true);
          if (freshToken && freshToken !== activeToken) {
            activeToken = freshToken;
            res = await doFetch(activeToken);
          }
        }
      }

      if (
        canAutoRetryGet &&
        attempt < maxRetries &&
        (res.status === 502 || res.status === 503 || res.status === 504) &&
        (typeof navigator === 'undefined' || navigator.onLine !== false)
      ) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }

      try {
        TrustedClock.syncHeader(res.headers.get('date'), res.headers.get('x-server-time'));
      } catch {}

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (data && typeof data.serverTime === 'number' && Number.isFinite(data.serverTime)) {
        try {
          TrustedClock.sync(data.serverTime, 250);
        } catch {}
      }

      if (data && data.code === 'ADMIN_SESSION_REQUIRED') {
        clearAdminSession();
      }

      if (res.status === 429) {
        const retrySec = Number(res.headers.get('retry-after')) || 0;
        return {
          ok: false,
          httpStatus: 429,
          code: (data && data.code) || 'RATE_LIMITED',
          retryAfterMs:
            (data && Number(data.retryAfterMs)) || (retrySec > 0 ? retrySec * 1000 : 10000),
          error:
            (data && data.error) ||
            'Thao tác quá nhanh, vui lòng đợi vài giây rồi thử lại nha!',
        } as unknown as T;
      }

      if (data && typeof data === 'object') {
        if (typeof data.ok === 'boolean') {
          return {
            ...data,
            httpStatus: res.status,
          } as T;
        }
        return {
          ok: res.ok,
          httpStatus: res.status,
          ...data,
        } as T;
      }

      return {
        ok: res.ok,
        httpStatus: res.status,
        error: res.ok ? undefined : `Lỗi máy chủ (${res.status})`,
      } as T;
    } catch (err: any) {
      const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
      if (canAutoRetryGet && attempt < maxRetries && isOnline) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      const isAbort = err && err.name === 'AbortError';
      return {
        ok: false,
        error: isAbort
          ? 'Kết nối máy chủ bị quá thời gian, vui lòng thử lại nha!'
          : 'Chưa kết nối được máy chủ API, vui lòng kiểm tra mạng nha!',
        code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      } as T;
    }
  }

  return {
    ok: false,
    error: 'Chưa kết nối được máy chủ API, vui lòng kiểm tra mạng nha!',
    code: 'NETWORK_ERROR',
  } as T;
}

export async function fetchGlobalLeaderboardApi() {
  return callWorker<{ ok: boolean; entries?: any[]; error?: string }>('/api/lb/global', {
    method: 'GET',
    auth: 'none',
  });
}

export async function fetchDecorLeaderboardApi() {
  return callWorker<{ ok: boolean; entries?: any[]; error?: string }>('/api/lb/decor', {
    method: 'GET',
    auth: 'none',
  });
}

export async function syncGlobalLeaderboardApi(payload: {
  shopName: string;
  money: number;
  day: number;
  level: number;
  fingerprint: string;
  pet?: string;
  av?: string;
}) {
  return callWorker<{ ok: boolean; entries?: any[]; error?: string }>('/api/lb/sync', {
    method: 'POST',
    auth: 'required',
    body: payload,
  });
}

export async function removeFromLeaderboardApi() {
  return callWorker<{ ok: boolean; entries?: any[]; error?: string }>('/api/lb/remove', {
    method: 'POST',
    auth: 'required',
    body: {},
  });
}

export async function purgeUidFromLeaderboardApi(targetUid: string) {
  return callWorker<{ ok: boolean; updated?: boolean; entries?: any[]; error?: string; code?: string }>(
    '/api/lb/purge',
    {
      method: 'POST',
      auth: 'required',
      adminSession: true,
      body: { targetUid },
    },
  );
}

export async function updateLeaderboardAvatarApi(av: string) {
  return callWorker<{ ok: boolean; entries?: any[]; error?: string }>('/api/lb/avatar', {
    method: 'POST',
    auth: 'required',
    body: { av },
  });
}

export async function claimNoticeRewardApi(noticeId: string) {
  return callWorker<{
    ok: boolean;
    alreadyClaimed?: boolean;
    reward?: number;
    rewardFruit?: number;
    createdAt?: number;
    claimedAt?: number;
    error?: string;
  }>('/api/notice/claim', {
    method: 'POST',
    auth: 'required',
    body: { noticeId },
  });
}

export async function openLixiFromNoticeApi(noticeId: string) {
  return callWorker<{
    ok: boolean;
    alreadyHandled?: boolean;
    existingAction?: 'opened' | 'stored';
    amount?: number;
    openedAt?: number;
    createdAt?: number;
    style?: 'red' | 'gold' | 'jade';
    senderName?: string;
    message?: string;
    isRandom?: boolean;
    history?: any[];
    error?: string;
  }>('/api/notice/open-lixi', {
    method: 'POST',
    auth: 'required',
    body: { noticeId },
  });
}

export async function storeLixiFromNoticeApi(noticeId: string) {
  return callWorker<{
    ok: boolean;
    alreadyHandled?: boolean;
    existingAction?: 'opened' | 'stored';
    bagItem?: any;
    bag?: any[];
    createdAt?: number;
    error?: string;
  }>('/api/notice/store-lixi', {
    method: 'POST',
    auth: 'required',
    body: { noticeId },
  });
}

export async function openStoredLixiApi(lixiId: string) {
  return callWorker<{
    ok: boolean;
    alreadyOpened?: boolean;
    amount?: number;
    openedAt?: number;
    bag?: any[];
    history?: any[];
    style?: 'red' | 'gold' | 'jade';
    senderName?: string;
    message?: string;
    isRandom?: boolean;
    error?: string;
  }>('/api/lixi/open', {
    method: 'POST',
    auth: 'required',
    body: { lixiId },
  });
}

export async function openAllStoredLixiApi(lixiIds: string[]) {
  return callWorker<{
    ok: boolean;
    alreadyOpened?: boolean;
    totalAmount?: number;
    count?: number;
    openedIds?: string[];
    bag?: any[];
    history?: any[];
    firstMeta?: {
      style?: 'red' | 'gold' | 'jade';
      senderName?: string;
      message?: string;
      isRandom?: boolean;
    };
    error?: string;
  }>('/api/lixi/open-all', {
    method: 'POST',
    auth: 'required',
    body: { lixiIds },
  });
}

export async function redeemGiftcodeApi(code: string) {
  return callWorker<{
    ok: boolean;
    type?: 'creator' | 'money' | 'pool_money' | 'fruit';
    displayCode?: string;
    reward?: number;
    alreadyClaimed?: boolean;
    alreadyCreator?: boolean;
    notifyType?: 'good' | 'info' | 'bad';
    error?: string;
    message?: string;
  }>('/api/giftcode/redeem', {
    method: 'POST',
    auth: 'required',
    body: { code },
  });
}

export async function resolveLotteryStateApi(curDrawId?: number) {
  return callWorker<{
    ok: boolean;
    drawId?: number;
    jackpot?: number;
    prevJackpot?: number;
    streak?: number;
    prevSpecialWon?: boolean;
    prevPreserved?: boolean;
    rawPayload?: string;
    history?: Record<string, number>;
    specialWins?: Record<string, any>;
    error?: string;
  }>('/api/lottery/resolve', {
    method: 'POST',
    auth: 'optional',
    body: curDrawId ? { curDrawId } : {},
  });
}

export async function buyLotteryTicketApi(num: string, drawId: number, shopName: string) {
  return callWorker<{
    ok: boolean;
    ticket?: {
      id: string;
      drawId: number;
      num: string;
      boughtAt: number;
      claimed: boolean;
      jackpot: number;
    };
    jackpot?: number;
    drawId?: number;
    num?: string;
    shopName?: string;
    takenShopName?: string;
    alreadyBought?: boolean;
    error?: string;
  }>('/api/lottery/buy', {
    method: 'POST',
    auth: 'required',
    body: { num, drawId, shopName },
  });
}

export async function claimLotteryTicketApi(ticketId: string) {
  return callWorker<{
    ok: boolean;
    alreadyClaimed?: boolean;
    ticketId?: string;
    drawId?: number;
    num?: string;
    tier?: string;
    title?: string;
    reward?: number;
    error?: string;
  }>('/api/lottery/claim', {
    method: 'POST',
    auth: 'required',
    body: { ticketId },
  });
}

export async function fetchArcadeBoardApi(game: 'caro' | 'masoi') {
  return callWorker<{
    ok: boolean;
    game?: string;
    curWeek?: string;
    curSeason?: number;
    rows?: any[];
    error?: string;
  }>(`/api/arcade/board?game=${encodeURIComponent(game)}`, {
    method: 'GET',
    auth: 'optional',
  });
}

export async function fetchMasoiRewardsApi() {
  return callWorker<{
    ok: boolean;
    curSeason?: number;
    pending?: Array<{
      season: number;
      rank: number;
      mr: number;
      games: number;
      amount: number;
      claimed?: boolean;
      claimedAt?: number;
    }>;
    error?: string;
  }>('/api/arcade/masoi-rewards', {
    method: 'GET',
    auth: 'required',
  });
}

export async function claimMasoiSeasonRewardApi(season: number) {
  return callWorker<{
    ok: boolean;
    alreadyClaimed?: boolean;
    season?: number;
    rank?: number;
    amount?: number;
    pending?: any[];
    error?: string;
  }>('/api/arcade/masoi-claim-season', {
    method: 'POST',
    auth: 'required',
    body: { season },
  });
}

// ============================================================================
// CHÙA TÂM AN (TEMPLE) APIs — Chạy qua Cloudflare Worker
// ============================================================================

export interface TempleIdentityPayload {
  name: string;
  sex: 'm' | 'f';
  level?: number;
}

export async function templeStateApi(
  payload: TempleIdentityPayload & {
    first?: boolean;
    active?: boolean;
    pollOnly?: boolean;
    pingPresence?: boolean;
    tier?: string;
    total?: number;
    zen?: number;
    claimedStages?: number[];
  },
) {
  return callWorker<{
    ok: boolean;
    enabled?: boolean;
    pollOnly?: boolean;
    serverTime?: number;
    present?: number;
    presence?: any[];
    abbot?: any;
    secrets?: { bits: number; claimed: number; all: boolean };
    me?: any;
    profile?: any;
    fund?: any;
    feed?: any[];
    stageGifts?: Array<{ stage: number; name: string; gifts: any[]; tier: string }>;
    lixiBag?: any[];
    error?: string;
    code?: string;
  }>('/api/temple/state', {
    method: 'POST',
    auth: 'required',
    body: payload,
  });
}

export async function templeLeaveApi() {
  return callWorker<{ ok: boolean }>('/api/temple/leave', {
    method: 'POST',
    auth: 'required',
    body: {},
    timeoutMs: 6000,
    keepalive: true,
  });
}

export async function templeActApi(payload: TempleIdentityPayload & { act: string }) {
  return callWorker<{
    ok: boolean;
    used?: number;
    readyAt?: number;
    merit?: number;
    total?: number;
    today?: number;
    week?: number;
    tier?: string;
    fortuneTurns?: number;
    profile?: any;
    error?: string;
    code?: string;
  }>('/api/temple/act', {
    method: 'POST',
    auth: 'required',
    body: payload,
  });
}

export async function templeOfferApi(payload: TempleIdentityPayload & { offering: string }) {
  return callWorker<{
    ok: boolean;
    crit?: number;
    merit?: number;
    loc?: { kind: 'money'; amount: number } | { kind: 'gift'; gifts: any[] } | null;
    used?: number;
    readyAt?: number;
    total?: number;
    today?: number;
    week?: number;
    tier?: string;
    fortuneTurns?: number;
    profile?: any;
    lixiBag?: any[];
    error?: string;
    code?: string;
  }>('/api/temple/offer', {
    method: 'POST',
    auth: 'required',
    body: payload,
  });
}

export async function templeFortuneApi(payload: TempleIdentityPayload) {
  return callWorker<{
    ok: boolean;
    fortune?: string;
    name?: string;
    no?: number;
    gain?: number;
    gifts?: any[];
    fortuneTurns?: number;
    tamtinh?: number;
    pityTC?: number;
    profile?: any;
    lixiBag?: any[];
    error?: string;
    code?: string;
  }>('/api/temple/fortune', {
    method: 'POST',
    auth: 'required',
    body: payload,
  });
}

export async function templeDonateApi(payload: TempleIdentityPayload & { amount: number }) {
  return callWorker<{
    ok: boolean;
    merit?: number;
    capped?: boolean;
    done?: boolean;
    stageIdx?: number;
    total?: number;
    today?: number;
    week?: number;
    tier?: string;
    fortuneTurns?: number;
    donateMeritLeft?: number;
    fund?: any;
    profile?: any;
    error?: string;
    code?: string;
  }>('/api/temple/donate', {
    method: 'POST',
    auth: 'required',
    body: payload,
  });
}

export async function templeZenApi(
  payload: TempleIdentityPayload & { action: 'start' | 'stop' | 'tick' },
) {
  return callWorker<{
    ok: boolean;
    started?: boolean;
    merit?: number;
    minutes?: number;
    total?: number;
    week?: number;
    today?: number;
    zenUsed?: number;
    zenLeft?: number;
    fortuneTurns?: number;
    tier?: string;
    profile?: any;
    error?: string;
    code?: string;
  }>('/api/temple/zen', {
    method: 'POST',
    auth: 'required',
    body: payload,
    keepalive: payload.action === 'stop',
  });
}

export async function templeSecretApi(payload: TempleIdentityPayload & { id: string }) {
  return callWorker<{
    ok: boolean;
    secrets?: { bits: number; claimed: number; all: boolean };
    profile?: any;
    error?: string;
    code?: string;
  }>('/api/temple/secret', {
    method: 'POST',
    auth: 'required',
    body: payload,
  });
}

export async function templeClaimSecretApi(payload: TempleIdentityPayload) {
  return callWorker<{
    ok: boolean;
    secrets?: { bits: number; claimed: number; all: boolean };
    gifts?: any[];
    profile?: any;
    lixiBag?: any[];
    error?: string;
    code?: string;
  }>('/api/temple/secrets/claim', {
    method: 'POST',
    auth: 'required',
    body: payload,
  });
}

export async function templeBoardApi(type: 'week' | 'total') {
  return callWorker<{
    ok: boolean;
    type?: 'week' | 'total';
    rows?: Array<{
      rank: number;
      name: string;
      score: number;
      tier: string;
      sex: 'm' | 'f';
      me: boolean;
    }>;
    me?: { rank: number; score: number };
    error?: string;
    code?: string;
  }>(`/api/temple/board?type=${encodeURIComponent(type)}`, {
    method: 'GET',
    auth: 'required',
  });
}

export async function reportSecuritySignalApi(payload: {
  kind: string;
  detail: string;
  targetUid?: string;
  reporterShop?: string;
  shopName?: string;
  money?: number;
  day?: number;
  level?: number;
}) {
  return callWorker<{ ok: boolean; recorded?: boolean; error?: string }>('/api/security/report', {
    method: 'POST',
    auth: 'required',
    body: payload,
    timeoutMs: 8000,
  });
}

export async function reportClientErrorApi(payload: {
  hash: string;
  source: string;
  message: string;
  stack?: string;
  uid?: string;
  shopName?: string;
  day?: number;
  level?: number;
  money?: number;
  phase?: string;
  device?: string;
  tz?: string;
}) {
  return callWorker<{
    ok: boolean;
    delivered?: boolean;
    deduped?: boolean;
    occurrences?: number;
    error?: string;
  }>('/api/client-error', {
    method: 'POST',
    auth: 'optional',
    body: payload,
    timeoutMs: 8000,
  });
}

export async function requestPlaySessionTicketApi(writer: string, device: string) {
  return callWorker<{
    ok: boolean;
    hasDO?: boolean;
    ticket?: string;
    handoffTimeoutMs?: number;
    serverTime?: number;
    code?: string;
    httpStatus?: number;
    error?: string;
  }>('/api/play/ticket', {
    method: 'POST',
    auth: 'required',
    body: { writer, device },
    timeoutMs: 10000,
  });
}

export async function releasePlaySessionApi(writer: string, keepalive = false) {
  return callWorker<{
    ok: boolean;
    released?: boolean;
    code?: string;
    error?: string;
  }>('/api/play/release', {
    method: 'POST',
    auth: 'required',
    body: { writer },
    timeoutMs: 6000,
    keepalive,
  });
}

export function getPlaySocketUrl(ticket: string, takeover: boolean): string {
  const wsBase = WORKER_API_BASE.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
  const qs = new URLSearchParams({
    ticket,
    takeover: takeover ? '1' : '0',
  });
  return `${wsBase}/api/play/socket?${qs.toString()}`;
}

export async function commitCloudSaveApi(payload: {
  fingerprint: string;
  shopName: string;
  day: number;
  money: number;
  level: number;
  saveCode: string;
  revision: number;
  savedAt: number;
  forceOverwrite?: boolean;
  isFirstLink?: boolean;
  writerId?: string;
  isHandoff?: boolean;
  inGuild?: boolean;
}) {
  return callWorker<{
    ok: boolean;
    audited?: boolean;
    revision?: number;
    savedAt?: number;
    day?: number;
    money?: number;
    level?: number;
    shopName?: string;
    code?: string;
    adminSync?: boolean;
    serverSpendSync?: boolean;
    severity?: 'hard' | 'soft';
    impossible?: boolean;
    reason?: string;
    cloud?: any;
    cloudSaveCode?: string;
    cloudRevision?: number;
    cloudSavedAt?: number;
    guildDelta?: {
      ptsEarned: number;
      tasksCompletedNow: number;
      addDays: number;
      completedLabels?: string[];
    } | null;
    httpStatus?: number;
    error?: string;
  }>('/api/save/commit', {
    method: 'POST',
    auth: 'required',
    body: payload,
    timeoutMs: 25000,
  });
}

// ============================================================================
// THĂM TIỆM & NHÀ NGƯỜI CHƠI KHÁC (/api/visit/*)
// ============================================================================

export interface PublicVisitProfile {
  uid: string;
  shopName: string;
  day: number;
  level: number;
  reputation: number;
  isAdmin?: boolean;
  isCreator?: boolean;
  avatar?: string;
  updatedAt?: number;
  guild?: {
    guildId?: string;
    guildTag?: string;
    guildColor?: string;
    guildIcon?: string;
    guildLevel?: number;
    equippedBadge?: string;
    equippedFrame?: string;
    equippedBubble?: string;
    equippedFlag?: string;
    rankTitle?: GuildRankTitleSnapshot | null;
  } | null;
  shop: {
    shopName: string;
    day: number;
    level: number;
    reputation: number;
    owner: 'anh' | 'chi';
    wardrobe: any | null;
    petId: string;
    equipment: string[];
    employees: Array<{
      id: string;
      station?: string;
      title?: string;
      branch?: 'main' | 'branch2';
    }>;
    fruits: string[];
    appJoined: boolean;
    activeBranch: 'main' | 'branch2';
    branch2DistrictId: string;
    premisesOwned: boolean;
    hasXuong: boolean;
    hasVua: boolean;
  };
  house: {
    owned: boolean;
    built: boolean;
    tier: number;
    tpaint: { w: number; a: number; r: number } | null;
    style: string;
    paint: number;
    pattern: string;
    trim: number;
    roof: number;
    door: number;
    fence: string;
    garden: Record<string, any>;
    decorScore: number;
    decorLevel: number;
    ownedCount: number;
    room: any | null;
    decor?: any | null;
  };
  stats: {
    hearts: number;
    visits: number;
    likedToday: boolean;
    isSelf: boolean;
  };
}

export async function fetchVisitProfileApi(targetUid: string) {
  const clean = encodeURIComponent(String(targetUid || '').trim());
  return callWorker<{
    ok: boolean;
    profile?: PublicVisitProfile;
    serverTime?: number;
    error?: string;
    code?: string;
  }>(`/api/visit/profile?uid=${clean}`, {
    method: 'GET',
    auth: 'required',
    timeoutMs: 15000,
  });
}

export async function likeVisitedShopApi(targetUid: string) {
  return callWorker<{
    ok: boolean;
    hearts?: number;
    likedToday?: boolean;
    alreadyLiked?: boolean;
    serverTime?: number;
    error?: string;
    code?: string;
  }>('/api/visit/like', {
    method: 'POST',
    auth: 'required',
    body: { targetUid: String(targetUid || '').trim() },
    timeoutMs: 12000,
  });
}

// ============================================================================
// ADMIN: TRA CỨU TOÀN BỘ TÀI LIỆU & HỒ SƠ TÀI KHOẢN (/api/admin/player-inspect)
// ============================================================================

export interface AdminInspectCandidate {
  uid: string;
  shopName: string;
  day: number;
  level: number;
  money: number;
  decor: number;
  lbGlobalRank: number | null;
  lbDecorRank: number | null;
}

export interface AdminInspectResult {
  ok: boolean;
  mode?: 'candidates' | 'detail';
  query?: string;
  targetUid?: string;
  candidates?: AdminInspectCandidate[];
  summary?: {
    identity: Record<string, any>;
    diagnostics?: Record<string, any> | null;
    finance: Record<string, any> | null;
    acGrants: Record<string, any> | null;
    shop: Record<string, any>;
    enterprises?: Record<string, any>;
    house: Record<string, any>;
    socialAndEvents: Record<string, any>;
    securityReportsCount: number;
    securityReports: Array<{
      id: string;
      type: string;
      reason: string;
      reporterShop: string;
      shopName: string;
      money: number;
      day: number;
      level: number;
      createdAt: number;
    }>;
  };
  rawDocs?: {
    firestoreAccount: Record<string, any> | null;
    rtdbAccountBackup?: Record<string, any> | null;
    decodedSave: Record<string, any> | null;
    rtdbReferrals: Record<string, any> | null;
    rtdbTemple: Record<string, any> | null;
    rtdbVisitMeta: Record<string, any> | null;
    rtdbGames: Record<string, any>;
    leaderboards: Record<string, any>;
    securityReports: any[];
  };
  serverTime?: number;
  httpStatus?: number;
  error?: string;
  code?: string;
}

export async function adminInspectPlayerApi(query: string): Promise<AdminInspectResult> {
  const clean = encodeURIComponent(String(query || '').trim());
  return callWorker<AdminInspectResult>(`/api/admin/player-inspect?q=${clean}`, {
    method: 'GET',
    auth: 'required',
    adminSession: true,
    timeoutMs: 22000,
  });
}

export async function adminSyncDiscordCommandsApi(): Promise<{
  ok: boolean;
  commands?: string[];
  targets?: Array<{ mode: string; id: string }>;
  instant?: boolean;
  error?: string;
  code?: string;
}> {
  return callWorker('/api/admin/discord/sync-commands', {
    method: 'POST',
    auth: 'required',
    adminSession: true,
    body: {},
    timeoutMs: 18000,
  });
}

export interface AdminClawbackPayload {
  targetUid: string;
  deductMoney: number;
  deductFruit: number;
  includeBankDeposits?: boolean;
  moneySource?: 'cash_only' | 'cash_then_bank' | 'bank_only';
  sendNotice?: boolean;
  senderName?: string;
  noticeMessage?: string;
  operationId?: string;
}

export interface AdminClawbackResult {
  ok: boolean;
  idempotent?: boolean;
  targetUid?: string;
  shopName?: string;
  moneySource?: 'cash_only' | 'cash_then_bank' | 'bank_only';
  beforeCash?: number;
  afterCash?: number;
  deductedCash?: number;
  beforeBankDeposits?: number;
  afterBankDeposits?: number;
  deductedBankDeposits?: number;
  totalDeductedMoney?: number;
  beforeFruit?: number;
  afterFruit?: number;
  deductedFruit?: number;
  revision?: number;
  adminSyncRevision?: number;
  noticeSent?: boolean;
  noticeKey?: string;
  noticeMessage?: string;
  onlineNotifiedCount?: number;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
  code?: string;
}

export async function adminClawbackResourcesApi(
  payload: AdminClawbackPayload,
  adminPin?: string,
): Promise<AdminClawbackResult> {
  const cleanPin = String(adminPin || '').trim();
  return callWorker<AdminClawbackResult>('/api/admin/clawback', {
    method: 'POST',
    auth: 'required',
    adminSession: true,
    extraHeaders: cleanPin ? { 'X-Admin-Pin': cleanPin } : undefined,
    body: payload,
    timeoutMs: 25000,
  });
}

// ============================================================================
// ADMIN 2FA & SERVER-VERIFIED ACTIONS (/api/admin/auth/*, /api/admin/action)
// ============================================================================

export interface AdminAuthVerifyResult {
  ok: boolean;
  sessionToken?: string;
  expiresAt?: number;
  ttlSeconds?: number;
  adminUid?: string;
  remainingTries?: number;
  retryAfterMs?: number;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
  code?: string;
}

export async function adminVerifyPinApi(pin: string): Promise<AdminAuthVerifyResult> {
  const cleanPin = String(pin || '').trim();
  return callWorker<AdminAuthVerifyResult>('/api/admin/auth/verify', {
    method: 'POST',
    auth: 'required',
    extraHeaders: cleanPin ? { 'X-Admin-Pin': cleanPin } : undefined,
    body: {},
    timeoutMs: 12000,
  });
}

export interface AdminAuthStatusResult {
  ok: boolean;
  isAdmin?: boolean;
  pinConfigured?: boolean;
  sessionValid?: boolean;
  expiresAt?: number;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
  code?: string;
}

export async function adminAuthStatusApi(): Promise<AdminAuthStatusResult> {
  const sess = getAdminSessionState();
  return callWorker<AdminAuthStatusResult>('/api/admin/auth/status', {
    method: 'GET',
    auth: 'required',
    extraHeaders: sess.valid ? { 'X-Admin-Session': sess.token } : undefined,
    timeoutMs: 10000,
  });
}

export interface AdminActionResult extends WorkerBaseResponse {
  key?: string;
  noticeId?: string;
  removedKeys?: string[];
  appliedKeys?: string[];
  ban?: boolean;
  hide?: boolean;
  maint?: boolean;
  targetUid?: string;
  entries?: any[] | null;
  maintenance?: {
    active: boolean;
    title: string;
    message: string;
    endAt: number;
    updatedAt: number;
  };
  override?: any;
  nextSeq?: number;
  remainingTries?: number;
  retryAfterMs?: number;
  serverTime?: number;
}

export async function adminExecuteActionApi(
  action: AdminActionName,
  payload: Record<string, any> = {},
  adminPin?: string,
): Promise<AdminActionResult> {
  const cleanPin = String(adminPin || '').trim();
  return callWorker<AdminActionResult>('/api/admin/action', {
    method: 'POST',
    auth: 'required',
    adminSession: true,
    extraHeaders: cleanPin ? { 'X-Admin-Pin': cleanPin } : undefined,
    body: { action, payload },
    timeoutMs: 22000,
  });
}

// ============================================================================
// SỰ KIỆN GIÁNG SINH (NOEL) — /api/xmas/status & /api/xmas/claim
// ============================================================================

export interface XmasEventStatusResponse {
  ok: boolean;
  active?: boolean;
  year?: number;
  seasonId?: string;
  startMs?: number;
  endMs?: number;
  rewardFruit?: number;
  claimed?: boolean;
  claimedAt?: number;
  alreadyClaimed?: boolean;
  message?: string;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
  code?: string;
}

export async function fetchXmasStatusApi(): Promise<XmasEventStatusResponse> {
  return callWorker<XmasEventStatusResponse>('/api/xmas/status', {
    method: 'GET',
    auth: 'optional',
    timeoutMs: 12000,
  });
}

export async function claimXmasGiftApi(): Promise<XmasEventStatusResponse> {
  return callWorker<XmasEventStatusResponse>('/api/xmas/claim', {
    method: 'POST',
    auth: 'required',
    body: {},
    timeoutMs: 20000,
  });
}

// ============================================================================
// ĐUA THÚ VUI NHỘN — /api/race/bet & /api/race/claim
// ============================================================================

export interface RaceBetResponse {
  ok: boolean;
  day?: string;
  r?: number;
  lanes?: number[];
  prevStreak?: number;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
  code?: string;
}

export async function placeRaceBetApi(params: {
  day: string;
  r: number;
  lane: number;
  shopName?: string;
}): Promise<RaceBetResponse> {
  return callWorker<RaceBetResponse>('/api/race/bet', {
    method: 'POST',
    auth: 'required',
    body: params,
    timeoutMs: 15000,
  });
}

export interface RaceClaimResponse {
  ok: boolean;
  applied?: boolean;
  fruit?: number;
  claimedDays?: string[];
  details?: Array<Record<string, any>>;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
  code?: string;
}

export async function claimRaceRewardsApi(days: string[]): Promise<RaceClaimResponse> {
  return callWorker<RaceClaimResponse>('/api/race/claim', {
    method: 'POST',
    auth: 'required',
    body: { days },
    timeoutMs: 22000,
  });
}

// ============================================================================
// ĐUỔI HÌNH BẮT CHỮ — /api/draw/claim
// ============================================================================

export interface DrawClaimResponse {
  ok: boolean;
  applied?: boolean;
  fruit?: number;
  claimedDays?: string[];
  details?: Array<Record<string, any>>;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
  code?: string;
}

export async function claimDrawRewardsApi(days: string[]): Promise<DrawClaimResponse> {
  return callWorker<DrawClaimResponse>('/api/draw/claim', {
    method: 'POST',
    auth: 'required',
    body: { days },
    timeoutMs: 22000,
  });
}

// ============================================================================
// MÃ GIỚI THIỆU — /api/referral/enter & /api/referral/claim-milestone
// ============================================================================

export interface ReferralEnterResponse {
  ok: boolean;
  code?: string;
  targetUid?: string;
  reward?: number;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
}

export async function redeemReferralCodeApi(code: string): Promise<ReferralEnterResponse> {
  return callWorker<ReferralEnterResponse>('/api/referral/enter', {
    method: 'POST',
    auth: 'required',
    body: { code },
    timeoutMs: 18000,
  });
}

export interface ReferralMilestoneResponse {
  ok: boolean;
  milestoneId?: number;
  reward?: number;
  claimedMilestones?: number[];
  serverTime?: number;
  httpStatus?: number;
  error?: string;
}

export async function claimReferralMilestoneApi(
  milestoneId: number,
): Promise<ReferralMilestoneResponse> {
  return callWorker<ReferralMilestoneResponse>('/api/referral/claim-milestone', {
    method: 'POST',
    auth: 'required',
    body: { milestoneId },
    timeoutMs: 18000,
  });
}

// ============================================================================
// CẶP ĐÔI CHỦ TIỆM — /api/couple/sync & /api/couple/claim-milestone
// ============================================================================

export interface CoupleSyncResponse {
  ok: boolean;
  married?: boolean;
  mismatch?: boolean;
  partnerUid?: string;
  marriedAt?: number;
  ringBonus?: number;
  myPointsSent?: number;
  myHeartsSent?: number;
  partnerPointsReceived?: number;
  partnerHeartsReceived?: number;
  totalPoints?: number;
  totalHearts?: number;
  coupleClaimedMilestones?: number[];
  serverTime?: number;
  httpStatus?: number;
  error?: string;
}

export async function syncCoupleStateApi(): Promise<CoupleSyncResponse> {
  return callWorker<CoupleSyncResponse>('/api/couple/sync', {
    method: 'GET',
    auth: 'required',
    timeoutMs: 12000,
  });
}

export interface CoupleMilestoneResponse {
  ok: boolean;
  milestoneId?: number;
  title?: string;
  reward?: number;
  totalPoints?: number;
  totalHearts?: number;
  claimedMilestones?: number[];
  coupleClaimedMilestones?: number[];
  serverTime?: number;
  httpStatus?: number;
  error?: string;
}

export async function claimCoupleMilestoneApi(
  milestoneId: number,
): Promise<CoupleMilestoneResponse> {
  return callWorker<CoupleMilestoneResponse>('/api/couple/claim-milestone', {
    method: 'POST',
    auth: 'required',
    body: { milestoneId },
    timeoutMs: 18000,
  });
}

// ============================================================================
// SỰ KIỆN CÂY CỔ THỤ — /api/event-tree/pray & /api/event-tree/claim-milestone
// ============================================================================

export interface EventTreePrayResponse {
  ok: boolean;
  reward?: number;
  pointsAdded?: number;
  tierLabel?: string;
  today?: string;
  prayUsed?: number;
  dailyLimit?: number;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
}

export async function prayEventTreeApi(): Promise<EventTreePrayResponse> {
  return callWorker<EventTreePrayResponse>('/api/event-tree/pray', {
    method: 'POST',
    auth: 'required',
    body: {},
    timeoutMs: 18000,
  });
}

export interface EventTreeMilestoneResponse {
  ok: boolean;
  milestoneId?: number;
  reward?: number;
  titleVi?: string;
  evClaimed?: number[];
  serverTime?: number;
  httpStatus?: number;
  error?: string;
}

export async function claimEventTreeMilestoneApi(
  milestoneId: number,
): Promise<EventTreeMilestoneResponse> {
  return callWorker<EventTreeMilestoneResponse>('/api/event-tree/claim-milestone', {
    method: 'POST',
    auth: 'required',
    body: { milestoneId },
    timeoutMs: 18000,
  });
}

// ============================================================================
// VÍ SÓI MA SÓI — /api/arcade/masoi-claim-wallet
// ============================================================================

export interface MasoiWalletClaimResponse {
  ok: boolean;
  amount?: number;
  day?: string;
  dailyUsed?: number;
  dailyCap?: number;
  serverTime?: number;
  httpStatus?: number;
  error?: string;
}

export async function claimMasoiWalletApi(amount: number): Promise<MasoiWalletClaimResponse> {
  return callWorker<MasoiWalletClaimResponse>('/api/arcade/masoi-claim-wallet', {
    method: 'POST',
    auth: 'required',
    body: { amount },
    timeoutMs: 18000,
  });
}

// ============================================================================
// HỘI CHỦ TIỆM (MULTI-GUILD) — /api/guild/*
// ============================================================================

export interface GuildDirectoryItem {
  id: string;
  name: string;
  tag: string;
  icon: string;
  color: string;
  desc: string;
  mode: 'open' | 'apply';
  level: number;
  xp: number;
  members: number;
  slots: number;
  full: boolean;
  weekPts: number;
  rankPts?: number;
  createdAt?: number;
  activeAt: number;
  rank?: number;
  isMe?: boolean;
}

export interface GuildMetaSnapshot {
  id: string;
  name: string;
  tag: string;
  icon: string;
  color: string;
  desc: string;
  mode: 'open' | 'apply';
  chatEnabled: boolean;
  xp: number;
  level: number;
  slots: number;
  perkSlots: number;
  workshops?: number;
  kicksLeft?: number;
  nextLevelXp: number | null;
  leaderUid: string;
  leaderShop: string;
  board: { text: string; who: string; at: number } | null;
  memberCount: number;
  renamedAt?: number;
  lastChatId: number;
  lastNewsId: number;
  createdAt: number;
  updatedAt: number;
}

export interface GuildWeekSnapshot {
  key: string;
  points: number;
  leftPts?: number;
  rankPts?: number;
  rank?: number | null;
  size: number;
  eligibleCount?: number;
  progress: { served?: number; satisfied?: number; daily?: number; days: number; likes?: number; donate?: number };
  coopMask: number;
  updatedAt: number;
}

export interface GuildRankTitleSnapshot {
  id: string;
  name: string;
  rank: number;
  isLead: boolean;
  expiresAt: number;
  weekKey?: string;
  tag?: string;
}

export interface GuildLastWeekTopEntry {
  gid: string;
  name: string;
  tag: string;
  icon: string;
  color: string;
  level: number;
  rank: number;
  rankPts: number;
  xp: number;
  coins: number;
  leadTitle?: { id: string; name: string } | null;
  memTitle?: { id: string; name: string } | null;
}

export interface GuildClaimableRankWeek {
  weekKey: string;
  rank: number;
  guildId: string;
  guildName?: string;
  guildTag?: string;
  rankPts: number;
  myPts: number;
  coins: number;
  title?: { id: string; name: string; rank: number; isLead: boolean } | null;
}

export interface GuildPerkJobItem {
  id: string;
  perk: string;
  targetTier: number;
  cost: number;
  startedAt: number;
  endsAt: number;
  by: string;
}

export interface GuildPerksSnapshot {
  fund: number;
  fundTotal?: number;
  owned: Record<string, { tier: number; on: boolean; slotAt?: number }>;
  jobs?: GuildPerkJobItem[];
  job: GuildPerkJobItem | null;
  workshops?: number;
  voteCounts: Record<string, number>;
  myVote?: string;
  gold: { id: string; startAt: number; endAt: number; tier?: number; cost?: number; by: string } | null;
  goldTier?: number;
  goldNextAt?: number;
  ledger: Array<{ type: 'in' | 'out'; who: string; uid?: string; amount: number; note: string; at: number }>;
}

export interface GuildMineSnapshot {
  uid: string;
  guildId?: string;
  shop: string;
  level: number;
  role: 'leader' | 'vice' | 'member';
  joinedAt: number;
  dayKey?: string;
  dayGameDays: number;
  dayLikes: number;
  dayLikedUids: string[];
  daySocialDone: boolean;
  dayTaskBits?: number;
  dayTaskBase?: {
    day: number;
    totalServed: number;
    todayDay: number;
    todaySatisfied: number;
    todayRevenue: number;
    todayProfit: number;
    todayInHistory: boolean;
    historyGoodDayBase: boolean;
    tier: number;
  } | null;
  weekPts: number;
  weekPtsLocked?: boolean;
  prevWeekPts?: number;
  buffEligible?: boolean;
  buffBlockReason?: '' | 'prev_week_pts';
  weekDonated: number;
  weekFund: number;
  totalFund: number;
  coins: number;
  ownedShop: string[];
  equippedBadge: string;
  equippedFrame: string;
  equippedBubble?: string;
  equippedFlag?: string;
  introSeen?: boolean;
  rankTitle?: GuildRankTitleSnapshot | null;
  ownedRankTitles?: GuildRankTitleSnapshot[];
  shopBuys: Record<string, number>;
}

export interface GuildMemberItem {
  uid: string;
  shop: string;
  level: number;
  role: 'leader' | 'vice' | 'member';
  pts: number;
  seenAt: number;
  totalFund: number;
  weekFund: number;
  equippedBadge: string;
  equippedFrame: string;
  equippedBubble?: string;
  equippedFlag?: string;
  rankTitle?: GuildRankTitleSnapshot | null;
  gone?: boolean;
}

export interface GuildClaimableWeek {
  weekKey: string;
  chestIdx: number;
  chestId: 'bronze' | 'silver' | 'gold' | 'diamond';
  chestName: string;
  reward: { money: number; fruit: number; coins: number };
  myPts: number;
  guildPts: number;
  guildName?: string;
  guildTag?: string;
  guildColor?: string;
}

export interface GuildPendingApp {
  uid: string;
  shop: string;
  level: number;
  createdAt: number;
}

export interface GuildUnclaimedGrant {
  id: string;
  money: number;
  fruit: number;
  label?: string;
  at: number;
}

export interface GuildStateResponse extends WorkerBaseResponse {
  exists?: boolean;
  minLevel?: number;
  minDay?: number;
  createLevel?: number;
  createCost?: number;
  isAdmin?: boolean;
  introSeen?: boolean;
  leaveLockUntil?: number;
  kicksLeft?: number;
  guild?: GuildMetaSnapshot | null;
  week?: GuildWeekSnapshot | null;
  lastWeek?: { weekKey: string; rank: number; rankPts: number; points: number } | null;
  perks?: GuildPerksSnapshot | null;
  mine?: GuildMineSnapshot | null;
  myApplication?: GuildPendingApp | null;
  appliedGuildIds?: string[];
  directory?: GuildDirectoryItem[];
  members?: GuildMemberItem[];
  topContributors?: GuildMemberItem[];
  donors?: GuildMemberItem[];
  claimableWeeks?: GuildClaimableWeek[];
  claimableRankWeeks?: GuildClaimableRankWeek[];
  unclaimedGrants?: GuildUnclaimedGrant[];
  lastWeekTop?: GuildLastWeekTopEntry[];
  pendingApps?: GuildPendingApp[];
  serverTime?: number;
}

export interface GuildChatMessage {
  id: number;
  kind: 'msg' | 'sys';
  uid?: string;
  who?: string;
  role?: string;
  badge?: string;
  frame?: string;
  bubble?: string;
  tag?: string;
  tagColor?: string;
  rankTitle?: GuildRankTitleSnapshot | null;
  text: string;
  at: number;
  me?: boolean;
}

export async function guildStateApi(opts?: { fresh?: boolean; q?: string; ackGrant?: string }): Promise<GuildStateResponse> {
  const qs = new URLSearchParams();
  if (opts?.fresh) qs.set('fresh', '1');
  if (opts?.q) qs.set('q', opts.q);
  if (opts?.ackGrant) qs.set('ackGrant', opts.ackGrant);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return callWorker<GuildStateResponse>(`/api/guild/state${suffix}`, {
    method: 'GET',
    auth: 'required',
    timeoutMs: 16000,
  });
}

export async function guildListApi(q = ''): Promise<
  WorkerBaseResponse & { guilds?: GuildDirectoryItem[]; total?: number; serverTime?: number }
> {
  const clean = String(q || '').trim();
  const suffix = clean ? `?q=${encodeURIComponent(clean)}` : '';
  return callWorker(`/api/guild/list${suffix}`, {
    method: 'GET',
    auth: 'required',
    timeoutMs: 14000,
  });
}

export async function guildRankingApi(): Promise<
  WorkerBaseResponse & {
    rows?: GuildDirectoryItem[];
    myGuildId?: string;
    weekKey?: string;
    lastWeekTop?: GuildLastWeekTopEntry[];
    serverTime?: number;
  }
> {
  return callWorker('/api/guild/ranking', {
    method: 'GET',
    auth: 'optional',
    timeoutMs: 14000,
  });
}

export async function guildCreateApi(payload: {
  name: string;
  tag: string;
  icon: string;
  color: string;
  desc: string;
  mode: 'open' | 'apply';
  shopName: string;
  level: number;
}): Promise<
  WorkerBaseResponse & {
    guild?: GuildMetaSnapshot;
    cost?: number;
    serverTime?: number;
    cloudSync?: { revision: number; savedAt: number } | null;
  }
> {
  return callWorker('/api/guild/create', {
    method: 'POST',
    auth: 'required',
    body: payload,
    timeoutMs: 18000,
  });
}

export async function guildSettingsApi(payload: {
  icon?: string;
  color?: string;
  desc?: string;
  mode?: 'open' | 'apply';
  chatEnabled?: boolean;
}): Promise<WorkerBaseResponse & { guild?: GuildMetaSnapshot; serverTime?: number }> {
  return callWorker('/api/guild/settings', {
    method: 'POST',
    auth: 'required',
    body: payload,
    timeoutMs: 16000,
  });
}

export async function guildRenameApi(payload: {
  name: string;
  tag: string;
}): Promise<
  WorkerBaseResponse & {
    name?: string;
    tag?: string;
    cost?: number;
    renamedAt?: number;
    serverTime?: number;
    cloudSync?: { revision: number; savedAt: number } | null;
  }
> {
  return callWorker('/api/guild/rename', {
    method: 'POST',
    auth: 'required',
    body: payload,
    timeoutMs: 18000,
  });
}

export async function guildTransferApi(targetUid: string): Promise<WorkerBaseResponse & { newLeaderUid?: string; newLeaderShop?: string }> {
  return callWorker('/api/guild/transfer', {
    method: 'POST',
    auth: 'required',
    body: { targetUid },
    timeoutMs: 16000,
  });
}

export async function guildJoinApi(payload: {
  guildId: string;
  shopName: string;
  level: number;
  day?: number;
}): Promise<WorkerBaseResponse & { joined?: boolean; applied?: boolean; guildId?: string }> {
  return callWorker('/api/guild/join', {
    method: 'POST',
    auth: 'required',
    body: payload,
    timeoutMs: 16000,
  });
}

export async function guildCancelAppApi(guildId?: string): Promise<WorkerBaseResponse> {
  return callWorker('/api/guild/cancel-app', {
    method: 'POST',
    auth: 'required',
    body: guildId ? { guildId } : {},
    timeoutMs: 14000,
  });
}

export async function guildLeaveApi(): Promise<WorkerBaseResponse> {
  return callWorker('/api/guild/leave', {
    method: 'POST',
    auth: 'required',
    body: {},
    timeoutMs: 14000,
  });
}

export async function guildDisbandApi(
  opts?: { confirmFundLoss?: boolean },
): Promise<WorkerBaseResponse & { disbanded?: boolean; name?: string; needConfirmFund?: boolean; fund?: number }> {
  return callWorker('/api/guild/disband', {
    method: 'POST',
    auth: 'required',
    body: opts?.confirmFundLoss ? { confirmFundLoss: true } : {},
    timeoutMs: 16000,
  });
}

export async function guildCheerApi(targetUid: string): Promise<WorkerBaseResponse> {
  return callWorker('/api/guild/cheer', {
    method: 'POST',
    auth: 'required',
    body: { targetUid },
    timeoutMs: 14000,
  });
}

export async function guildClaimChestApi(
  weekKey: string,
  chestId?: string,
): Promise<
  WorkerBaseResponse & {
    weekKey?: string;
    chestId?: string;
    chestName?: string;
    reward?: { money: number; fruit: number; coins: number };
    coins?: number;
    grantId?: string;
  }
> {
  return callWorker('/api/guild/claim-chest', {
    method: 'POST',
    auth: 'required',
    body: chestId ? { weekKey, chestId } : { weekKey },
    timeoutMs: 18000,
  });
}

export async function guildClaimRankApi(weekKey: string): Promise<
  WorkerBaseResponse & {
    weekKey?: string;
    rank?: number;
    guildName?: string;
    coinsGain?: number;
    coins?: number;
    title?: GuildRankTitleSnapshot | null;
  }
> {
  return callWorker('/api/guild/claim-rank', {
    method: 'POST',
    auth: 'required',
    body: { weekKey },
    timeoutMs: 18000,
  });
}

export async function guildIntroSeenApi(): Promise<WorkerBaseResponse> {
  return callWorker('/api/guild/intro', {
    method: 'POST',
    auth: 'required',
    body: {},
    timeoutMs: 12000,
  });
}

export async function guildDonateApi(
  kind: 'xp' | 'fund',
  amount: number,
  operationId?: string,
): Promise<
  WorkerBaseResponse & {
    kind?: 'xp' | 'fund';
    amount?: number;
    ptsGain?: number;
    expGain?: number;
    deduped?: boolean;
    cloudSync?: { revision: number; savedAt: number } | null;
  }
> {
  return callWorker('/api/guild/donate', {
    method: 'POST',
    auth: 'required',
    body: operationId ? { kind, amount, operationId } : { kind, amount },
    timeoutMs: 18000,
  });
}

export async function guildShopBuyApi(itemId: string): Promise<
  WorkerBaseResponse & {
    itemId?: string;
    itemName?: string;
    kind?: string;
    grant?: { money?: number; fruit?: number } | null;
    coins?: number;
    grantId?: string;
  }
> {
  return callWorker('/api/guild/shop-buy', {
    method: 'POST',
    auth: 'required',
    body: { itemId },
    timeoutMs: 18000,
  });
}

export async function guildShopEquipApi(payload: {
  kind: 'badge' | 'frame' | 'bubble' | 'flag' | 'title';
  itemId?: string;
  unequip?: boolean;
}): Promise<WorkerBaseResponse> {
  return callWorker('/api/guild/shop-equip', {
    method: 'POST',
    auth: 'required',
    body: payload,
    timeoutMs: 14000,
  });
}

export async function guildPerkVoteApi(perk: string): Promise<WorkerBaseResponse & { vote?: string | null }> {
  return callWorker('/api/guild/perk/vote', {
    method: 'POST',
    auth: 'required',
    body: { perk },
    timeoutMs: 14000,
  });
}

export async function guildPerkStartApi(perk: string, operationId?: string): Promise<WorkerBaseResponse> {
  return callWorker('/api/guild/perk/start', {
    method: 'POST',
    auth: 'required',
    body: operationId ? { perk, operationId } : { perk },
    timeoutMs: 16000,
  });
}

export async function guildPerkCancelApi(jobId?: string): Promise<WorkerBaseResponse & { refund?: number; refundPct?: number }> {
  return callWorker('/api/guild/perk/cancel', {
    method: 'POST',
    auth: 'required',
    body: jobId ? { jobId } : {},
    timeoutMs: 16000,
  });
}

export async function guildPerkSlotApi(perk: string, on: boolean): Promise<WorkerBaseResponse & { slotAt?: number }> {
  return callWorker('/api/guild/perk/slot', {
    method: 'POST',
    auth: 'required',
    body: { perk, on },
    timeoutMs: 14000,
  });
}

export async function guildGoldScheduleApi(
  delayMinsOrOpts: number | { delayMins?: number; startAt?: number; operationId?: string },
): Promise<WorkerBaseResponse> {
  const body =
    typeof delayMinsOrOpts === 'number'
      ? { delayMins: delayMinsOrOpts }
      : delayMinsOrOpts;
  return callWorker('/api/guild/gold/schedule', {
    method: 'POST',
    auth: 'required',
    body,
    timeoutMs: 16000,
  });
}

export async function guildGoldCancelApi(): Promise<WorkerBaseResponse & { refunded?: number }> {
  return callWorker('/api/guild/gold/cancel', {
    method: 'POST',
    auth: 'required',
    body: {},
    timeoutMs: 16000,
  });
}

export async function guildBoardApi(text: string): Promise<WorkerBaseResponse> {
  return callWorker('/api/guild/board', {
    method: 'POST',
    auth: 'required',
    body: { text },
    timeoutMs: 14000,
  });
}

export async function guildMemberManageApi(payload: {
  action: 'accept' | 'reject' | 'set_role' | 'kick';
  targetUid: string;
  role?: 'vice' | 'member';
}): Promise<WorkerBaseResponse> {
  return callWorker('/api/guild/member/manage', {
    method: 'POST',
    auth: 'required',
    body: payload,
    timeoutMs: 16000,
  });
}

export async function guildChatFetchApi(
  ch: 'chat' | 'news',
  afterId = 0,
): Promise<
  WorkerBaseResponse & {
    ch?: 'chat' | 'news';
    seq?: number;
    messages?: GuildChatMessage[];
    board?: { text: string; who: string; at: number } | null;
    nextSendAt?: number;
    serverTime?: number;
  }
> {
  const qs = new URLSearchParams({ ch });
  if (afterId > 0) qs.set('after', String(Math.floor(afterId)));
  return callWorker(`/api/guild/chat?${qs.toString()}`, {
    method: 'GET',
    auth: 'required',
    timeoutMs: 14000,
  });
}

export async function guildChatPostApi(payload: {
  text?: string;
  shopName?: string;
  deleteId?: number;
}): Promise<
  WorkerBaseResponse & {
    message?: GuildChatMessage | null;
    deletedId?: number;
    nextSendAt?: number;
    serverTime?: number;
  }
> {
  return callWorker('/api/guild/chat', {
    method: 'POST',
    auth: 'required',
    body: payload,
    timeoutMs: 14000,
  });
}

export interface FeedbackAttachmentInput {
  blob: Blob | File;
  fileName?: string;
}

export interface FeedbackSubmitPayload {
  category?: 'bug' | 'suggestion' | 'account';
  shopName: string;
  message: string;
  progress?: string;
  assets?: string;
  guild?: string;
  phase?: string;
  env?: string;
  localOwnerUid?: string;
  displayName?: string;
  tz?: string;
  ua?: string;
  attachments?: FeedbackAttachmentInput[];
  /** @deprecated use attachments */
  attachment?: Blob | File | null;
  /** @deprecated use attachments */
  attachmentName?: string;
}

export async function submitFeedbackReportApi(
  payload: FeedbackSubmitPayload,
): Promise<WorkerBaseResponse & { ticketId?: string; attachments?: number }> {
  const fileList: FeedbackAttachmentInput[] =
    Array.isArray(payload.attachments) && payload.attachments.length > 0
      ? payload.attachments.filter((x) => x && x.blob && x.blob.size > 0)
      : payload.attachment && payload.attachment.size > 0
        ? [{ blob: payload.attachment, fileName: payload.attachmentName || 'screenshot.jpg' }]
        : [];
  const timeoutMs = fileList.length > 0 ? 30000 : 15000;
  const token = await getFirebaseIdToken(false);

  const sendOnce = async (authToken: string): Promise<Response> => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const headers: Record<string, string> = {};
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      if (fileList.length > 0) {
        const fd = new FormData();
        fd.append('category', payload.category || 'bug');
        fd.append('shopName', payload.shopName || '');
        fd.append('message', payload.message || '');
        if (payload.progress) fd.append('progress', payload.progress);
        if (payload.assets) fd.append('assets', payload.assets);
        if (payload.guild) fd.append('guild', payload.guild);
        if (payload.phase) fd.append('phase', payload.phase);
        if (payload.env) fd.append('env', payload.env);
        if (payload.localOwnerUid) fd.append('localOwnerUid', payload.localOwnerUid);
        if (payload.displayName) fd.append('displayName', payload.displayName);
        if (payload.tz) fd.append('tz', payload.tz);
        if (payload.ua) fd.append('ua', payload.ua);

        const safeNames: string[] = [];
        for (let i = 0; i < fileList.length; i++) {
          const item = fileList[i];
          const safeName =
            (item.fileName || `screenshot_${i + 1}.jpg`)
              .replace(/[^\w.-]+/g, '_')
              .slice(0, 64) || `screenshot_${i + 1}.jpg`;
          safeNames.push(safeName);
          fd.append('attachment', item.blob, safeName);
        }
        fd.append('attachmentNames', JSON.stringify(safeNames));

        return await fetch(`${WORKER_API_BASE}/api/feedback`, {
          method: 'POST',
          headers,
          body: fd,
          signal: ctrl.signal,
        });
      }

      headers['Content-Type'] = 'application/json';
      return await fetch(`${WORKER_API_BASE}/api/feedback`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          category: payload.category || 'bug',
          shopName: payload.shopName || '',
          message: payload.message || '',
          progress: payload.progress || '',
          assets: payload.assets || '',
          guild: payload.guild || '',
          phase: payload.phase || '',
          env: payload.env || '',
          localOwnerUid: payload.localOwnerUid || '',
          displayName: payload.displayName || '',
          tz: payload.tz || '',
          ua: payload.ua || '',
        }),
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let res = await sendOnce(token);
    if (res.status === 401 && token) {
      const freshToken = await getFirebaseIdToken(true);
      if (freshToken && freshToken !== token) {
        res = await sendOnce(freshToken);
      }
    }
    try {
      TrustedClock.syncHeader(res.headers.get('date'), res.headers.get('x-server-time'));
    } catch {}

    let data: any = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (res.status === 429) {
      return {
        ok: false,
        httpStatus: 429,
        code: (data && data.code) || 'RATE_LIMITED',
        error: (data && data.error) || 'Bạn vừa gửi rồi, vui lòng đợi một lát nha!',
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        httpStatus: res.status,
        code: (data && data.code) || 'HTTP_ERROR',
        error: (data && data.error) || `HTTP ${res.status}`,
      };
    }
    if (data && typeof data === 'object') {
      return { ok: Boolean(data.ok), ...data, httpStatus: res.status };
    }
    return { ok: true, httpStatus: res.status };
  } catch (err: any) {
    const isAbort = err?.name === 'AbortError';
    return {
      ok: false,
      code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      error: isAbort ? 'Kết nối quá thời gian, vui lòng thử lại!' : 'Lỗi kết nối mạng.',
    };
  }
}





