// ============================================================================
// TIỆM TRÁI CÂY SÀI GÒN — CLOUDFLARE WORKER API (FULL VERSION + CHÙA TÂM AN)
// Worker URL: https://tiemtraicay-api.micay.workers.dev
// Firebase Project: tiemtraicay
// RTDB: https://tiemtraicay-default-rtdb.asia-southeast1.firebasedatabase.app
// Secret bắt buộc trên Cloudflare: FIREBASE_SA_JSON (Service Account JSON)
// Secret bắt buộc cho Trang Admin (2FA): ADMIN_PIN (Mã PIN bí mật xác minh 2 bước)
// Secret Discord Webhooks (tùy chọn từng kênh):
//   - FEEDBACK_DISCORD_WEBHOOK    : Kênh nhận Báo lỗi / Góp ý (hỗ trợ tối đa 4 ảnh)
//   - ANTIHACK_DISCORD_WEBHOOK    : Kênh nhận Cảnh báo Anti-Hack / Bất thường & Tố cáo BXH
//   - ERROR_LOG_DISCORD_WEBHOOK   : Kênh nhận Log lỗi tự động từ máy người chơi (crash/render/runtime)
//   - GUILD_RECAP_DISCORD_WEBHOOK : Kênh nhận Tổng kết BXH Hội cuối tuần (tự động chốt 1 lần/tuần)
//   - ADMIN_LOG_DISCORD_WEBHOOK   : Kênh nhận Nhật ký thao tác Admin (2FA, thu hồi, khóa/mở, bảo trì...)
// Secret Discord Bot Lệnh Quản Trị (tùy chọn — dùng /soi, /ban, /unban, /an-bxh trên Discord):
//   - DISCORD_PUBLIC_KEY          : Public Key (64 ký tự hex) trong Discord Developer Portal
//   - DISCORD_ADMIN_USER_ID       : ID tài khoản Discord của Admin (bắt buộc để khóa quyền gọi lệnh)
//   - DISCORD_APP_ID              : Application ID của Discord Bot (dùng đồng bộ lệnh & đối chiếu)
//   - DISCORD_BOT_TOKEN           : Bot Token (chỉ dùng khi bấm Đồng bộ Lệnh Discord từ trang Admin)
//   - DISCORD_ADMIN_GUILD_ID      : (Tùy chọn) Chỉ cho phép chạy lệnh trong đúng Server Discord này
//   - DISCORD_ADMIN_CHANNEL_ID    : (Tùy chọn) Chỉ cho phép chạy lệnh trong đúng Kênh Discord này
// Secret tùy chọn: ADMIN_SESSION_SECRET (khóa ký phiên Admin), ADMIN_UID, ADMIN_EMAIL, CREATOR_CODE
// ============================================================================

const PROJECT_ID = 'tiemtraicay';
const RTDB_BASE = 'https://tiemtraicay-default-rtdb.asia-southeast1.firebasedatabase.app';
const FIRESTORE_DOC_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/leaderboards/global`;
const FIRESTORE_ACCOUNTS_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/accounts`;
const ADMIN_EMAIL = 'nguyentrang160888386@gmail.com';
const ADMIN_UID = 'vyw6xUTeY0f4aClrahfnx2dKl8U2';
const ADMIN_SESSION_TTL_MS = 20 * 60 * 1000; // 20 phút
const ADMIN_PIN_MAX_FAILS = 5;
const ADMIN_PIN_LOCK_WINDOW_MS = 15 * 60 * 1000; // 15 phút

const ALLOWED_ORIGINS = [
  'https://tiemtraicaysaigon.pages.dev',
  'https://localhost',
  // Bản xem trước AI Studio (xóa 2 dòng dưới nếu bạn không cần test trực tiếp trên AI Studio)
  'https://ais-dev-eqt2khplc54jaxbwlnn5zl-571707160487.asia-southeast1.run.app',
  'https://ais-pre-eqt2khplc54jaxbwlnn5zl-571707160487.asia-southeast1.run.app',
];

const PAGES_PREVIEW_ORIGIN_RE = /^https:\/\/[a-z0-9-]+\.tiemtraicaysaigon\.pages\.dev$/;

function isAllowedOrigin(origin) {
  return (
    typeof origin === 'string' &&
    origin.length > 0 &&
    (ALLOWED_ORIGINS.includes(origin) || PAGES_PREVIEW_ORIGIN_RE.test(origin))
  );
}

// ============================================================================
// HẰNG SỐ GAME & BẢO MẬT
// ============================================================================

const V_SALT = 0x5f3759df;

function fnv32(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function makeVTag(uid) {
  if (!uid) return 0;
  return (fnv32(`${uid}:${V_SALT}`) ^ 0x29a7c315) >>> 0;
}

function makeCTag(uid) {
  if (!uid) return 0;
  return (fnv32(`creator_tt:${uid}:${V_SALT}`) ^ 0x4b1d9e27) >>> 0;
}

function encHex(s) {
  try {
    const clean = String(s || 'Tiệm Trái Cây').trim().slice(0, 26);
    const bytes = new TextEncoder().encode(clean);
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
      out += bytes[i].toString(16).padStart(2, '0');
    }
    return out || '5469656d';
  } catch {
    return '5469656d';
  }
}

function decHex(hex, fallback = '') {
  try {
    if (!hex || typeof hex !== 'string' || hex.length % 2 !== 0) return fallback;
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16) || 0;
    }
    return new TextDecoder().decode(bytes) || fallback;
  } catch {
    return fallback;
  }
}

// ============================================================================
// HẰNG SỐ ĐẠI LÝ VÉ SỐ KIẾN THIẾT
// ============================================================================

const LOTTERY_DRAW_INTERVAL_MS = 20 * 60 * 1000;
const LOTTERY_EPOCH_SLOT = 1494826;
const LOTTERY_MAX_PER_DRAW = 10;
const LOTTERY_BOARD_SIZE = 200;
const LOTTERY_JACKPOT_BASE = 3000000;
const LOTTERY_JACKPOT_STEP = 500000;
const LOTTERY_JACKPOT_MAX = 8000000;

function getCurrentLotteryDrawId(now = Date.now()) {
  return Math.max(1, Math.floor(now / LOTTERY_DRAW_INTERVAL_MS) - LOTTERY_EPOCH_SLOT);
}

function clampLotteryJackpot(rawVal) {
  const num = Math.floor(Number(rawVal) || 0);
  if (num <= LOTTERY_JACKPOT_BASE) return LOTTERY_JACKPOT_BASE;
  if (num >= LOTTERY_JACKPOT_MAX) return LOTTERY_JACKPOT_MAX;
  const steps = Math.round((num - LOTTERY_JACKPOT_BASE) / LOTTERY_JACKPOT_STEP);
  return Math.min(
    LOTTERY_JACKPOT_MAX,
    Math.max(LOTTERY_JACKPOT_BASE, LOTTERY_JACKPOT_BASE + steps * LOTTERY_JACKPOT_STEP),
  );
}

function getLotteryBoardTickets(drawId) {
  const dId = Math.max(1, Math.floor(drawId || 1));
  const pool = [];
  for (let i = 0; i < 1000; i++) {
    pool.push(String(i).padStart(3, '0'));
  }
  const board = [];
  for (let step = 0; step < LOTTERY_BOARD_SIZE; step++) {
    const h = fnv32(`ttc_lotto_board_v2:${dId}:${step}:0x7f4a7c15`);
    const idx = h % pool.length;
    board.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return board;
}

function computeLotteryDrawResult(drawId) {
  const dId = Math.max(1, Math.floor(drawId || 1));
  const pool = [...getLotteryBoardTickets(dId)];
  const hSpec = fnv32(`ttc_lotto_spec_v3:${dId}:0x9e3779b9`);
  const specIdx = hSpec % pool.length;
  const special = pool[specIdx];
  pool.splice(specIdx, 1);

  const consolationTail = special.slice(-1);
  const picked = [];
  for (let step = 0; step < 9; step++) {
    const hStep = fnv32(`ttc_lotto_tier_v3:${dId}:${step}:0x85ebca6b`);
    const idx = hStep % pool.length;
    picked.push(pool[idx]);
    pool.splice(idx, 1);
  }

  const tailMatches = pool.filter((n) => n.endsWith(consolationTail));
  const otherPool = pool.filter((n) => !n.endsWith(consolationTail));
  const consolation = [];
  while (consolation.length < 15 && tailMatches.length > 0) {
    const hC = fnv32(`ttc_lotto_cons_tail_v3:${dId}:${consolation.length}:0xc2b2ae35`);
    const idx = hC % tailMatches.length;
    consolation.push(tailMatches[idx]);
    tailMatches.splice(idx, 1);
  }
  while (consolation.length < 15 && otherPool.length > 0) {
    const hC = fnv32(`ttc_lotto_cons_extra_v3:${dId}:${consolation.length}:0x27d4eb2f`);
    const idx = hC % otherPool.length;
    consolation.push(otherPool[idx]);
    otherPool.splice(idx, 1);
  }
  consolation.sort((a, b) => a.localeCompare(b));

  return {
    drawId: dId,
    special,
    first: picked[0] || '000',
    second: [picked[1] || '111', picked[2] || '222'],
    third: [
      picked[3] || '333',
      picked[4] || '444',
      picked[5] || '555',
      picked[6] || '666',
      picked[7] || '777',
      picked[8] || '888',
    ],
    consolationTail,
    consolation,
  };
}

function parseLotterySoldValue(num, rawVal) {
  const rawKey = String(num || '').trim();
  if (!/^\d{1,3}$/.test(rawKey) || !rawVal) return null;
  const cleanNum = rawKey.padStart(3, '0').slice(-3);
  if (typeof rawVal === 'string') {
    const parts = rawVal.split('|');
    const uid = (parts[0] || '').trim();
    const shopName = parts[1] ? decHex(parts[1], 'Tiệm Trái Cây') : 'Tiệm Trái Cây';
    if (!uid) return null;
    return { num: cleanNum, uid, shopName };
  }
  if (typeof rawVal === 'object') {
    const uid = String(rawVal.u || rawVal.uid || '').trim();
    const shopName = String(rawVal.s || rawVal.shopName || 'Tiệm Trái Cây').trim();
    if (!uid) return null;
    return { num: cleanNum, uid, shopName };
  }
  return null;
}

function parseJackpotPayload(raw) {
  if (!raw) return null;
  const hist = {};
  const parseHistStr = (hStr) => {
    for (const part of String(hStr || '').split(',')) {
      const [dRaw, jRaw] = part.split(':');
      const dId = Math.floor(Number(dRaw) || 0);
      const jp = Math.floor(Number(jRaw) || 0);
      if (dId > 0 && jp >= LOTTERY_JACKPOT_BASE) {
        hist[dId] = clampLotteryJackpot(jp);
      }
    }
  };
  if (typeof raw === 'string') {
    const parts = raw.trim().split('|');
    const d = Math.floor(Number(parts[0]) || 0);
    if (d <= 0) return null;
    const j = clampLotteryJackpot(parts[1]);
    const s = Math.max(0, Math.min(10, Math.floor(Number(parts[2]) || 0)));
    const p = clampLotteryJackpot(parts[3] || LOTTERY_JACKPOT_BASE);
    const w = parts[4] === '1' || parts[4] === 'true';
    if (parts[5]) parseHistStr(parts[5]);
    hist[d] = j;
    if (d > 1) hist[d - 1] = p;
    return { d, j, s, p, w, hist };
  }
  if (typeof raw === 'object') {
    const d = Math.floor(Number(raw.d) || 0);
    if (d <= 0) return null;
    const j = clampLotteryJackpot(raw.j);
    const s = Math.max(0, Math.min(10, Math.floor(Number(raw.s) || 0)));
    const p = clampLotteryJackpot(raw.p || LOTTERY_JACKPOT_BASE);
    const w = !!raw.w;
    if (typeof raw.h === 'string') parseHistStr(raw.h);
    hist[d] = j;
    if (d > 1) hist[d - 1] = p;
    return { d, j, s, p, w, hist };
  }
  return null;
}

function formatJackpotPayload(curId, curJp, streak, prevJp, prevSpecialWon, hist) {
  const entries = [];
  for (let dId = curId; dId >= Math.max(1, curId - 72); dId--) {
    const val = hist[dId];
    if (typeof val === 'number' && val >= LOTTERY_JACKPOT_BASE) {
      entries.push(`${dId}:${clampLotteryJackpot(val)}`);
    }
  }
  return `${curId}|${curJp}|${streak}|${prevJp}|${prevSpecialWon ? 1 : 0}|${entries.join(',')}`;
}

// ============================================================================
// HẰNG SỐ GIFTCODE
// ============================================================================

const FIXED_GIFTCODES = {
  KHOINGHIEP: { canonical: 'KHOINGHIEP', display: 'KHOINGHIEP', reward: 500000 },
  'KHOINGHIEP 1': { canonical: 'KHOINGHIEP', display: 'KHOINGHIEP', reward: 500000 },
  KHOINGHIEP1: { canonical: 'KHOINGHIEP', display: 'KHOINGHIEP', reward: 500000 },
  HAIBARAAI: { canonical: 'HAIBARAAI', display: 'HAIBARAAI', reward: 300000 },
  'HAIBARA AI': { canonical: 'HAIBARAAI', display: 'HAIBARAAI', reward: 300000 },
  CAPDOI: { canonical: 'CAPDOI', display: 'CAPDOI', reward: 250000 },
  'CAP DOI': { canonical: 'CAPDOI', display: 'CAPDOI', reward: 250000 },
  'CẶP ĐÔI': { canonical: 'CAPDOI', display: 'CAPDOI', reward: 250000 },
  'CẶPĐÔI': { canonical: 'CAPDOI', display: 'CAPDOI', reward: 250000 },
  CHAOMUNG: { canonical: 'CHAOMUNG', display: 'CHAOMUNG', reward: 200000 },
  'CHAO MUNG': { canonical: 'CHAOMUNG', display: 'CHAOMUNG', reward: 200000 },
  'CHÀO MỪNG': { canonical: 'CHAOMUNG', display: 'CHAOMUNG', reward: 200000 },
  'CHÀOMỪNG': { canonical: 'CHAOMUNG', display: 'CHAOMUNG', reward: 200000 },
  HAPPY: { canonical: 'HAPPY', display: 'HAPPY', reward: 300000 },
  HOME: { canonical: 'HOME', display: 'HOME', reward: 2000, currency: 'fruit' },
};

// ============================================================================
// HẰNG SỐ CHÙA TÂM AN (TEMPLE)
// ============================================================================

const TZ_VN_MS = 7 * 3600000;
const DAY_MS = 86400000;
const TEMPLE_PRESENCE_TTL_MS = 180000;
const TEMPLE_PRESENCE_PRUNE_MS = 900000;
const TEMPLE_FEED_TTL_MS = 30 * 60000;

const TEMPLE_OFFERINGS = {
  nhang1: { price: 0, merit: 5, cdSec: 4 * 3600, perDay: 3, level: 3 },
  nhang3: { price: 150000, merit: 20, cdSec: 600, perDay: 20, level: 3 },
  qua: { price: 800000, merit: 220, cdSec: 1800, perDay: 10, level: 4 },
  trai: { price: 4000000, merit: 2400, cdSec: 7200, perDay: 4, level: 6 },
  chuong: { price: 20000000, merit: 26000, cdSec: 12 * 3600, perDay: 1, level: 8 },
};

const TEMPLE_ACTS = {
  hands: { merit: 1, cdSec: 60, perDay: 20 },
  bow: { merit: 3, cdSec: 180, perDay: 15 },
  mo: { merit: 2, cdSec: 120, perDay: 20 },
  pray: { merit: 3, cdSec: 300, perDay: 10 },
  bell: { merit: 5, cdSec: 600, perDay: 6 },
};

const TEMPLE_FORTUNE_NAMES = {
  tt: 'Thượng Thượng',
  tc: 'Thượng Cát',
  tb: 'Trung Bình',
  ba: 'Bình An',
};

const TEMPLE_FORTUNE_CFG = {
  free: 1,
  perMerit: 500,
  max: 10,
  pityTC: 30,
  pityTT: 100,
};

const TEMPLE_STAGES = [
  { id: 'cong', name: 'Cổng Tam Quan', goal: 15000000, people: 10 },
  { id: 'lu', name: 'Lư Hương Đồng', goal: 40000000, people: 15 },
  { id: 'dien', name: 'Chánh Điện', goal: 120000000, people: 20 },
  { id: 'gac', name: 'Gác Chuông', goal: 250000000, people: 25 },
  { id: 'thap', name: 'Bảo Tháp', goal: 500000000, people: 30 },
];

const TEMPLE_DONATE_CFG = {
  min: 200000,
  max: 50000000,
  unitAmount: 1000000,
  meritPerUnit: 100,
  meritCapDay: 20000,
  personMin: 200000,
  personLevel: 4,
};

const TEMPLE_STAGE_GIFTS = {
  claimDays: 14,
  all: [
    { item: 'money', count: 300000 },
    { item: 'lixi_red', count: 1 },
  ],
  tiers: [
    {
      id: 'kimcuong',
      name: 'Kim Cương',
      min: 50000000,
      gifts: [
        { item: 'money', count: 30000000 },
        { item: 'lixi_jade', count: 10 },
      ],
    },
    {
      id: 'bachkim',
      name: 'Bạch Kim',
      min: 20000000,
      gifts: [
        { item: 'money', count: 12500000 },
        { item: 'lixi_jade', count: 5 },
      ],
    },
    {
      id: 'vang',
      name: 'Vàng',
      min: 5000000,
      gifts: [
        { item: 'money', count: 4000000 },
        { item: 'lixi_gold', count: 4 },
      ],
    },
    {
      id: 'bac',
      name: 'Bạc',
      min: 1000000,
      gifts: [
        { item: 'money', count: 1200000 },
        { item: 'lixi_gold', count: 2 },
      ],
    },
    {
      id: 'dong',
      name: 'Đồng',
      min: 200000,
      gifts: [
        { item: 'money', count: 400000 },
        { item: 'lixi_red', count: 2 },
      ],
    },
  ],
};

const TEMPLE_TIERS = [
  { id: 'khach', min: 0, zen: 0 },
  { id: 'phattu', min: 10000, zen: 0.1 },
  { id: 'tieu', min: 50000, zen: 0.2 },
  { id: 'su', min: 200000, zen: 0.3 },
  { id: 'daisu', min: 500000, zen: 0.5 },
  { id: 'trutri', min: 1000000, zen: 1, weekTop: true },
];

const TEMPLE_ZEN_CFG = {
  perMin: 1,
  capDay: 120,
};

const TEMPLE_SECRETS = [
  'dilac',
  'tieu',
  'tap',
  'zen',
  'gecko',
  'cat',
  'night',
  'wake',
  'patience',
];
const TEMPLE_SECRETS_ALL_BITS = (1 << TEMPLE_SECRETS.length) - 1; // 511
const TEMPLE_SECRET_REWARD_GIFTS = [
  { item: 'money', count: 5000000 },
  { item: 'lixi_jade', count: 5 },
];

const TEMPLE_LIXI_META = {
  lixi_red: { style: 'red', maxAmount: 2000000 },
  lixi_gold: { style: 'gold', maxAmount: 5000000 },
  lixi_jade: { style: 'jade', maxAmount: 10000000 },
};

// ============================================================================
// CACHE TRONG WORKER ISOLATE (TIẾT KIỆM QUOTA RTDB & FIRESTORE)
// ============================================================================

let _saTokenCache = { token: '', exp: 0 };
let _jwksCache = { keys: null, exp: 0 };
let _lbCache = { entries: null, exp: 0 };
let _decorLbCache = { entries: null, exp: 0 };
let _lotteryResolveCache = { drawId: 0, state: null, exp: 0 };
let _healthCache = { data: null, status: 200, exp: 0 };
let _creatorUidCache = { uid: null, exp: 0 };
const _modFlagCache = new Map();
const _visitProfileCache = new Map();
const _arcadeBoardCache = {};
const _templeCache = {
  fundSummary: { data: null, exp: 0 },
  abbot: {},
  presence: { data: null, exp: 0 },
  feed: { data: null, exp: 0 },
  weekBoard: {},
  totalBoard: { data: null, exp: 0 },
};

function runBg(ctx, promise) {
  const safe = Promise.resolve(promise).catch(() => undefined);
  if (ctx && typeof ctx.waitUntil === 'function') {
    try {
      ctx.waitUntil(safe);
    } catch {}
  }
}

function getEdgeCacheObj() {
  try {
    return typeof caches !== 'undefined' && caches && caches.default ? caches.default : null;
  } catch {
    return null;
  }
}

async function edgeCacheGet(key) {
  const cache = getEdgeCacheObj();
  if (!cache) return null;
  try {
    const req = new Request(`https://ttc-internal-cache.local/${encodeURIComponent(key)}`, {
      method: 'GET',
    });
    const res = await cache.match(req);
    if (!res) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function edgeCachePut(key, data, ttlSec, ctx) {
  const cache = getEdgeCacheObj();
  if (!cache || ttlSec <= 0) return;
  const req = new Request(`https://ttc-internal-cache.local/${encodeURIComponent(key)}`, {
    method: 'GET',
  });
  const res = new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${Math.max(1, Math.floor(ttlSec))}`,
    },
  });
  runBg(ctx, cache.put(req, res));
}

function edgeCacheDelete(key, ctx) {
  const cache = getEdgeCacheObj();
  if (!cache) return;
  const req = new Request(`https://ttc-internal-cache.local/${encodeURIComponent(key)}`, {
    method: 'GET',
  });
  runBg(ctx, cache.delete(req));
}

function getCorsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Admin-Session, X-Admin-Pin',
    'Access-Control-Expose-Headers': 'Date, X-Server-Time, Retry-After',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (isAllowedOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResp(request, data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Server-Time': String(Date.now()),
      ...getCorsHeaders(request),
      ...extraHeaders,
    },
  });
}

// ============================================================================
// RATE LIMITER (SLIDING WINDOW TRONG MEMORY ISOLATE — CHỐNG SPAM / BRUTE-FORCE)
// ============================================================================

const _rateLimitStore = new Map();

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const xff = request.headers.get('X-Forwarded-For');
  if (xff) return xff.split(',')[0].trim().slice(0, 64);
  return 'unknown';
}

function checkRateLimit(key, limit, windowMs) {
  const now = Date.now();
  const cutoff = now - windowMs;
  if (_rateLimitStore.size > 4000) {
    for (const [k, rec] of _rateLimitStore) {
      if (!rec || rec.exp <= now) _rateLimitStore.delete(k);
    }
  }
  let rec = _rateLimitStore.get(key);
  if (!rec) {
    rec = { hits: [now], exp: now + windowMs };
    _rateLimitStore.set(key, rec);
    return { allowed: true, retryAfterMs: 0 };
  }
  const hits = rec.hits;
  let firstValid = 0;
  while (firstValid < hits.length && hits[firstValid] <= cutoff) {
    firstValid++;
  }
  if (firstValid > 0) hits.splice(0, firstValid);
  if (hits.length >= limit) {
    const oldest = hits[0] || now;
    const retryAfterMs = Math.max(1000, oldest + windowMs - now);
    rec.exp = now + windowMs;
    return { allowed: false, retryAfterMs };
  }
  hits.push(now);
  rec.exp = now + windowMs;
  return { allowed: true, retryAfterMs: 0 };
}

function rateLimitResp(request, retryAfterMs) {
  const sec = Math.max(1, Math.ceil(retryAfterMs / 1000));
  return jsonResp(
    request,
    {
      ok: false,
      code: 'RATE_LIMITED',
      retryAfterMs,
      error: `Thao tác quá nhanh, vui lòng thử lại sau ${sec} giây.`,
    },
    429,
    { 'Retry-After': String(sec) },
  );
}

// ============================================================================
// BASE64URL & WEB CRYPTO (XÁC THỰC FIREBASE ID TOKEN + SERVICE ACCOUNT OAUTH2)
// ============================================================================

function b64UrlEncodeBytes(bytes) {
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64UrlEncodeStr(s) {
  return b64UrlEncodeBytes(new TextEncoder().encode(s));
}

function b64UrlDecodeBytes(s) {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function b64UrlDecodeJson(s) {
  return JSON.parse(new TextDecoder().decode(b64UrlDecodeBytes(s)));
}

function pemToArrayBuffer(pem) {
  const b64 = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

function parseServiceAccount(env) {
  const raw = env && env.FIREBASE_SA_JSON;
  if (!raw || typeof raw !== 'string') return null;
  try {
    const sa = JSON.parse(raw);
    if (!sa || !sa.client_email || !sa.private_key) return null;
    return sa;
  } catch {
    return null;
  }
}

async function getGoogleAccessToken(env) {
  const nowSec = Math.floor(Date.now() / 1000);
  if (_saTokenCache.token && _saTokenCache.exp - 120 > nowSec) {
    return _saTokenCache.token;
  }
  const sa = parseServiceAccount(env);
  if (!sa) {
    throw new Error('FIREBASE_SA_JSON secret missing or invalid');
  }

  const header = b64UrlEncodeStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64UrlEncodeStr(
    JSON.stringify({
      iss: sa.client_email,
      sub: sa.client_email,
      aud: 'https://oauth2.googleapis.com/token',
      scope:
        'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/datastore',
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );
  const signingInput = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signingInput),
  );
  const assertion = `${signingInput}.${b64UrlEncodeBytes(new Uint8Array(sigBuf))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(assertion)}`,
  });
  if (!tokenRes.ok) {
    const txt = await tokenRes.text().catch(() => '');
    throw new Error(`OAuth token failed (${tokenRes.status}): ${txt.slice(0, 180)}`);
  }
  const tokenJson = await tokenRes.json();
  if (!tokenJson.access_token) {
    throw new Error('OAuth response missing access_token');
  }
  _saTokenCache = {
    token: tokenJson.access_token,
    exp: nowSec + Math.min(3500, Number(tokenJson.expires_in) || 3500),
  };
  return _saTokenCache.token;
}

async function getFirebaseJwks() {
  const now = Date.now();
  if (_jwksCache.keys && _jwksCache.exp > now) {
    return _jwksCache.keys;
  }
  const res = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  );
  if (!res.ok) throw new Error('Failed to fetch Firebase JWKS');
  const data = await res.json();
  const map = {};
  for (const jwk of data.keys || []) {
    if (jwk && jwk.kid) map[jwk.kid] = jwk;
  }
  _jwksCache = { keys: map, exp: now + 3600000 };
  return map;
}

async function verifyFirebaseIdToken(request, env = null) {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = b64UrlDecodeJson(parts[0]);
    const payload = b64UrlDecodeJson(parts[1]);
    const nowSec = Math.floor(Date.now() / 1000);
    if (header.alg !== 'RS256' || !header.kid) return null;
    if (payload.aud !== PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${PROJECT_ID}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string') return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec - 30) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;

    let jwks = await getFirebaseJwks();
    let jwk = jwks[header.kid];
    if (!jwk) {
      _jwksCache.exp = 0;
      jwks = await getFirebaseJwks();
      jwk = jwks[header.kid];
    }
    if (!jwk) return null;

    const pubKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const sigBytes = b64UrlDecodeBytes(parts[2]);
    const dataBytes = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', pubKey, sigBytes, dataBytes);
    if (!valid) return null;

    const expectedAdminEmail = String(env?.ADMIN_EMAIL || ADMIN_EMAIL).trim().toLowerCase();
    const expectedAdminUid = String(env?.ADMIN_UID || ADMIN_UID).trim();
    const emailLower = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const signInProvider =
      typeof payload?.firebase?.sign_in_provider === 'string'
        ? payload.firebase.sign_in_provider
        : '';
    const isStrictAdmin =
      Boolean(emailLower) &&
      emailLower === expectedAdminEmail &&
      payload.email_verified === true &&
      payload.sub === expectedAdminUid &&
      signInProvider === 'google.com';

    return {
      uid: payload.sub,
      email: emailLower,
      emailVerified: payload.email_verified === true,
      signInProvider,
      isAdmin: isStrictAdmin,
    };
  } catch {
    return null;
  }
}

// ============================================================================
// ADMIN 2FA (MÃ PIN BÍ MẬT CLOUDFLARE + PHIÊN HMAC-SHA256 KHÔNG TRẠNG THÁI)
// 0 lượt đọc/ghi DB — Xác minh 100% bằng Web Crypto trong RAM Worker
// ============================================================================

const _adminPinFailMap = new Map();

function getAdminPinSecret(env) {
  return String(env?.ADMIN_PIN || '').trim();
}

function getAdminSessionSecretMaterial(env) {
  const dedicated = String(env?.ADMIN_SESSION_SECRET || '').trim();
  if (dedicated) return `ttc_adm_s1|${dedicated}`;
  const pin = getAdminPinSecret(env);
  const sa = String(env?.FIREBASE_SA_JSON || '').slice(0, 128);
  const admUid = String(env?.ADMIN_UID || ADMIN_UID).trim();
  if (!pin) return '';
  return `ttc_adm_s1|${pin}|${sa}|${admUid}`;
}

function getAdminPinFailStatus(key) {
  const now = Date.now();
  if (_adminPinFailMap.size > 200) {
    for (const [k, rec] of _adminPinFailMap.entries()) {
      if (!rec || rec.resetAt <= now) _adminPinFailMap.delete(k);
    }
  }
  const rec = _adminPinFailMap.get(key);
  if (!rec || rec.resetAt <= now) {
    return { locked: false, fails: 0, remainingTries: ADMIN_PIN_MAX_FAILS, retryAfterMs: 0 };
  }
  const locked = rec.count >= ADMIN_PIN_MAX_FAILS;
  return {
    locked,
    fails: rec.count,
    remainingTries: Math.max(0, ADMIN_PIN_MAX_FAILS - rec.count),
    retryAfterMs: locked ? Math.max(1000, rec.resetAt - now) : 0,
  };
}

function recordAdminPinFailure(key) {
  const now = Date.now();
  const prev = _adminPinFailMap.get(key);
  if (!prev || prev.resetAt <= now) {
    const next = { count: 1, resetAt: now + ADMIN_PIN_LOCK_WINDOW_MS };
    _adminPinFailMap.set(key, next);
    return {
      locked: next.count >= ADMIN_PIN_MAX_FAILS,
      remainingTries: Math.max(0, ADMIN_PIN_MAX_FAILS - next.count),
      retryAfterMs: ADMIN_PIN_LOCK_WINDOW_MS,
    };
  }
  prev.count += 1;
  _adminPinFailMap.set(key, prev);
  return {
    locked: prev.count >= ADMIN_PIN_MAX_FAILS,
    remainingTries: Math.max(0, ADMIN_PIN_MAX_FAILS - prev.count),
    retryAfterMs: Math.max(1000, prev.resetAt - now),
  };
}

function clearAdminPinFailure(key) {
  _adminPinFailMap.delete(key);
}

async function timingSafeComparePinServer(submitted, expected) {
  const a = String(submitted || '').trim();
  const b = String(expected || '').trim();
  if (!a || !b) return false;
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  if (bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

function bytesToBase64UrlServer(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function signAdminSessionTokenServer(env, uid, nowMs = Date.now()) {
  const secretMat = getAdminSessionSecretMaterial(env);
  if (!secretMat) return null;
  const expiresAt = nowMs + ADMIN_SESSION_TTL_MS;
  const payloadObj = {
    u: String(uid || ''),
    iat: Math.floor(nowMs / 1000),
    exp: Math.floor(expiresAt / 1000),
    v: 1,
  };
  const payloadB64 = bytesToBase64UrlServer(new TextEncoder().encode(JSON.stringify(payloadObj)));
  const keyDigest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secretMat));
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    keyDigest,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', hmacKey, new TextEncoder().encode(payloadB64));
  const sigB64 = bytesToBase64UrlServer(new Uint8Array(sigBuf));
  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt,
    ttlSeconds: Math.floor(ADMIN_SESSION_TTL_MS / 1000),
  };
}

async function verifyAdminSessionTokenServer(env, token, expectedUid, nowMs = Date.now()) {
  const secretMat = getAdminSessionSecretMaterial(env);
  const cleanToken = String(token || '').trim();
  const cleanUid = String(expectedUid || '').trim();
  if (!secretMat || !cleanToken || !cleanUid) return { ok: false, expiresAt: 0 };
  const dotIdx = cleanToken.indexOf('.');
  if (dotIdx <= 0 || dotIdx !== cleanToken.lastIndexOf('.')) return { ok: false, expiresAt: 0 };
  const payloadB64 = cleanToken.slice(0, dotIdx);
  const sigB64 = cleanToken.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return { ok: false, expiresAt: 0 };
  try {
    const keyDigest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secretMat));
    const hmacKey = await crypto.subtle.importKey(
      'raw',
      keyDigest,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const sigBytes = b64UrlDecodeBytes(sigB64);
    const validSig = await crypto.subtle.verify(
      'HMAC',
      hmacKey,
      sigBytes,
      new TextEncoder().encode(payloadB64),
    );
    if (!validSig) return { ok: false, expiresAt: 0 };
    const payload = b64UrlDecodeJson(payloadB64);
    if (!payload || payload.v !== 1 || payload.u !== cleanUid) return { ok: false, expiresAt: 0 };
    const expSec = Number(payload.exp) || 0;
    if (expSec <= Math.floor(nowMs / 1000)) return { ok: false, expiresAt: expSec * 1000 };
    return { ok: true, expiresAt: expSec * 1000 };
  } catch {
    return { ok: false, expiresAt: 0 };
  }
}

async function verifyAdminPinWithLockout(request, env, user, submittedPin) {
  const expectedPin = getAdminPinSecret(env);
  if (!expectedPin) {
    return {
      ok: false,
      response: jsonResp(
        request,
        {
          ok: false,
          code: 'ADMIN_PIN_NOT_CONFIGURED',
          error:
            'Máy chủ chưa cấu hình Secret ADMIN_PIN trên Cloudflare Worker. Vui lòng thêm biến bí mật ADMIN_PIN trong Cloudflare Dashboard rồi thử lại!',
        },
        503,
      ),
    };
  }
  const clientIp =
    request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
    'unknown';
  const uidKey = `adm_pin_u:${user.uid}`;
  const ipKey = `adm_pin_ip:${clientIp}`;
  const uidLock = getAdminPinFailStatus(uidKey);
  const ipLock = getAdminPinFailStatus(ipKey);
  if (uidLock.locked || ipLock.locked) {
    const waitMs = Math.max(uidLock.retryAfterMs, ipLock.retryAfterMs);
    const waitMins = Math.max(1, Math.ceil(waitMs / 60000));
    return {
      ok: false,
      response: jsonResp(
        request,
        {
          ok: false,
          code: 'ADMIN_PIN_LOCKED',
          retryAfterMs: waitMs,
          error: `Nhập sai mã PIN quá ${ADMIN_PIN_MAX_FAILS} lần. Vui lòng đợi khoảng ${waitMins} phút rồi thử lại!`,
        },
        429,
      ),
    };
  }

  const cleanPin = String(submittedPin || '').trim();
  if (!cleanPin) {
    return {
      ok: false,
      response: jsonResp(
        request,
        {
          ok: false,
          code: 'ADMIN_STEPUP_REQUIRED',
          error: 'Vui lòng nhập mã PIN bí mật Admin để xác minh trên máy chủ!',
        },
        403,
      ),
    };
  }

  const matched = await timingSafeComparePinServer(cleanPin, expectedPin);
  if (!matched) {
    const stU = recordAdminPinFailure(uidKey);
    const stI = recordAdminPinFailure(ipKey);
    const rem = Math.min(stU.remainingTries, stI.remainingTries);
    return {
      ok: false,
      response: jsonResp(
        request,
        {
          ok: false,
          code: rem <= 0 ? 'ADMIN_PIN_LOCKED' : 'ADMIN_PIN_INVALID',
          remainingTries: rem,
          error:
            rem <= 0
              ? `Mã PIN không chính xác! Tài khoản tạm khóa xác minh 15 phút để bảo vệ an toàn.`
              : `Mã PIN bí mật không chính xác! (còn ${rem} lần thử)`,
        },
        rem <= 0 ? 429 : 403,
      ),
    };
  }

  clearAdminPinFailure(uidKey);
  clearAdminPinFailure(ipKey);
  return { ok: true };
}

async function requireAdminGuard(request, env, user, opts = {}) {
  if (!user || !user.isAdmin) {
    return {
      ok: false,
      response: jsonResp(
        request,
        {
          ok: false,
          code: 'FORBIDDEN_ADMIN',
          error: 'Chỉ tài khoản Google Admin đã xác minh mới có quyền thực hiện thao tác này.',
        },
        403,
      ),
    };
  }

  const expectedPin = getAdminPinSecret(env);
  if (!expectedPin) {
    return {
      ok: false,
      response: jsonResp(
        request,
        {
          ok: false,
          code: 'ADMIN_PIN_NOT_CONFIGURED',
          error:
            'Máy chủ chưa cấu hình Secret ADMIN_PIN trên Cloudflare Worker. Vui lòng thêm biến bí mật ADMIN_PIN trong Cloudflare Dashboard!',
        },
        503,
      ),
    };
  }

  const sessionToken = request.headers.get('X-Admin-Session') || '';
  const sessRes = await verifyAdminSessionTokenServer(env, sessionToken, user.uid);
  if (!sessRes.ok) {
    return {
      ok: false,
      response: jsonResp(
        request,
        {
          ok: false,
          code: 'ADMIN_SESSION_REQUIRED',
          error: 'Phiên xác minh 2 bước Admin đã hết hạn hoặc chưa mở khóa. Vui lòng nhập lại mã PIN bí mật!',
        },
        401,
      ),
    };
  }

  if (opts.requireStepUpPin) {
    const pinFromHeader = request.headers.get('X-Admin-Pin') || '';
    const pinFromBody = typeof opts.bodyPin === 'string' ? opts.bodyPin : '';
    const pinCheck = await verifyAdminPinWithLockout(
      request,
      env,
      user,
      pinFromHeader || pinFromBody,
    );
    if (!pinCheck.ok) {
      return pinCheck;
    }
  }

  return { ok: true, expiresAt: sessRes.expiresAt };
}

// ============================================================================
// FIREBASE RTDB REST + ETAG CAS HELPER
// ============================================================================

function encodeRtdbPath(path) {
  return String(path || '')
    .replace(/^\/+/, '')
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

async function rtdbGet(env, path, queryStr = '', withEtag = false) {
  const token = await getGoogleAccessToken(env);
  const url = `${RTDB_BASE}/${encodeRtdbPath(path)}.json${queryStr ? `?${queryStr}` : ''}`;
  const headers = { Authorization: `Bearer ${token}` };
  if (withEtag) headers['X-Firebase-ETag'] = 'true';
  const res = await fetch(url, { method: 'GET', headers });
  if (!res.ok) {
    throw new Error(`RTDB GET ${path} failed (${res.status})`);
  }
  const data = await res.json();
  if (withEtag) {
    return { data, etag: res.headers.get('ETag') || '' };
  }
  return data;
}

async function rtdbGetWithEtag(env, path) {
  return rtdbGet(env, path, '', true);
}

async function rtdbPut(env, path, value, ifMatchEtag = '') {
  const token = await getGoogleAccessToken(env);
  // Firebase RTDB không hỗ trợ dùng chung ?print=silent với header if-match (sẽ trả về 400).
  // Chỉ dùng ?print=silent cho PUT thường (không có if-match) để nhận 204 No Content (0 byte download).
  const url = `${RTDB_BASE}/${encodeRtdbPath(path)}.json${ifMatchEtag ? '' : '?print=silent'}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
  if (ifMatchEtag) headers['if-match'] = ifMatchEtag;
  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify(value),
  });
  if (res.status === 412) {
    try {
      await res.body?.cancel?.();
    } catch {}
    return { conflict: true, data: null };
  }
  if (!res.ok) {
    throw new Error(`RTDB PUT ${path} failed (${res.status})`);
  }
  if (ifMatchEtag) {
    try {
      await res.body?.cancel?.();
    } catch {}
  }
  return { conflict: false, data: value };
}

async function rtdbPatch(env, path, value) {
  const token = await getGoogleAccessToken(env);
  const url = `${RTDB_BASE}/${encodeRtdbPath(path)}.json?print=silent`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(value),
  });
  if (!res.ok) {
    throw new Error(`RTDB PATCH ${path} failed (${res.status})`);
  }
  return value;
}

async function rtdbDelete(env, path) {
  const token = await getGoogleAccessToken(env);
  const url = `${RTDB_BASE}/${encodeRtdbPath(path)}.json?print=silent`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`RTDB DELETE ${path} failed (${res.status})`);
  }
  return true;
}

async function rtdbCas(env, path, updater, maxRetries = 6, prefetched = null) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const { data, etag } =
      attempt === 0 && prefetched && typeof prefetched === 'object' && prefetched.etag
        ? prefetched
        : await rtdbGet(env, path, '', true);
    const out = await updater(data);
    if (out && out.__abort) {
      return { committed: false, result: out.result, data };
    }
    const nextVal = out && Object.prototype.hasOwnProperty.call(out, '__value') ? out.__value : out;
    const putRes = await rtdbPut(env, path, nextVal, etag || 'null_etag');
    if (!putRes.conflict) {
      return {
        committed: true,
        result: out && out.__result !== undefined ? out.__result : nextVal,
        data: nextVal,
      };
    }
  }
  throw new Error(`RTDB CAS conflict on ${path}`);
}

async function checkSecurityModerationFlag(env, prefix, uid, ctx = null) {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid) return false;
  const now = Date.now();
  const cacheKey = `mod_${prefix}${cleanUid}`;
  const mem = _modFlagCache.get(cacheKey);
  if (mem && mem.exp > now) {
    return mem.active;
  }
  const edge = await edgeCacheGet(cacheKey);
  if (edge && typeof edge.active === 'boolean') {
    if (_modFlagCache.size > 600) _modFlagCache.clear();
    _modFlagCache.set(cacheKey, { active: edge.active, exp: now + 45000 });
    return edge.active;
  }
  try {
    const q = `orderBy=%22%24key%22&startAt=%22${encodeURIComponent(`${prefix}${cleanUid}`)}%22&endAt=%22${encodeURIComponent(`${prefix}${cleanUid}`)}%EF%A3%BF%22`;
    const map = await rtdbGet(env, 'refCodes', q);
    let active = false;
    if (map && typeof map === 'object') {
      let latestTs = -1;
      for (const [k, v] of Object.entries(map)) {
        if (!v || !k.startsWith(prefix)) continue;
        const rest = k.slice(prefix.length);
        const lastDash = rest.lastIndexOf('-');
        const uidAndTs = lastDash > 0 ? rest.slice(0, lastDash) : rest;
        const state = lastDash > 0 ? rest.slice(lastDash + 1).toUpperCase() : '1';
        const lastUnderscore = uidAndTs.lastIndexOf('_');
        let targetUid = uidAndTs;
        let ts = 0;
        if (lastUnderscore > 0) {
          const maybeTs = parseInt(uidAndTs.slice(lastUnderscore + 1), 10);
          if (!Number.isNaN(maybeTs) && maybeTs > 1000000000000) {
            targetUid = uidAndTs.slice(0, lastUnderscore);
            ts = maybeTs;
          }
        }
        if (targetUid !== cleanUid) continue;
        if (ts >= latestTs) {
          latestTs = ts;
          active = state === '1' || state === 'BAN' || state === 'HIDE';
        }
      }
    }
    if (_modFlagCache.size > 600) _modFlagCache.clear();
    _modFlagCache.set(cacheKey, { active, exp: now + 45000 });
    edgeCachePut(cacheKey, { active }, 45, ctx);
    return active;
  } catch {
    return false;
  }
}

async function isUidBannedServer(env, uid, ctx = null) {
  return checkSecurityModerationFlag(env, 'SEC_BAN_', uid, ctx);
}

async function isUidHiddenLbServer(env, uid, ctx = null) {
  return checkSecurityModerationFlag(env, 'SEC_HIDE_', uid, ctx);
}

async function checkSecurityModerationFlagFresh(env, prefix, uid) {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid) return false;
  try {
    const q = `orderBy=%22%24key%22&startAt=%22${encodeURIComponent(`${prefix}${cleanUid}`)}%22&endAt=%22${encodeURIComponent(`${prefix}${cleanUid}`)}%EF%A3%BF%22`;
    const map = await rtdbGet(env, 'refCodes', q);
    let active = false;
    if (map && typeof map === 'object') {
      let latestTs = -1;
      for (const [k, v] of Object.entries(map)) {
        if (!v || !k.startsWith(prefix)) continue;
        const rest = k.slice(prefix.length);
        const lastDash = rest.lastIndexOf('-');
        const uidAndTs = lastDash > 0 ? rest.slice(0, lastDash) : rest;
        const state = lastDash > 0 ? rest.slice(lastDash + 1).toUpperCase() : '1';
        const lastUnderscore = uidAndTs.lastIndexOf('_');
        let targetUid = uidAndTs;
        let ts = 0;
        if (lastUnderscore > 0) {
          const maybeTs = parseInt(uidAndTs.slice(lastUnderscore + 1), 10);
          if (!Number.isNaN(maybeTs) && maybeTs > 1000000000000) {
            targetUid = uidAndTs.slice(0, lastUnderscore);
            ts = maybeTs;
          }
        }
        if (targetUid !== cleanUid) continue;
        if (ts >= latestTs) {
          latestTs = ts;
          active = state === '1' || state === 'BAN' || state === 'HIDE';
        }
      }
    }
    return active;
  } catch {
    return false;
  }
}

async function getCreatorUidServer(env, ctx = null, bypass = false) {
  const now = Date.now();
  if (!bypass && _creatorUidCache.uid !== null && _creatorUidCache.exp > now) {
    return _creatorUidCache.uid;
  }
  if (!bypass) {
    const edge = await edgeCacheGet('gc_creator_uid');
    if (edge && typeof edge.uid === 'string') {
      _creatorUidCache = { uid: edge.uid, exp: now + 300000 };
      return edge.uid;
    }
  }
  const raw = await rtdbGet(env, 'refCodes/GC_CREATOR').catch(() => '');
  const uid = String(raw || '');
  _creatorUidCache = { uid, exp: now + 300000 };
  edgeCachePut('gc_creator_uid', { uid }, 300, ctx);
  return uid;
}

// ============================================================================
// FIRESTORE REST HELPERS (LEADERBOARDS/GLOBAL)
// ============================================================================

function fromFsValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return !!v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return String(v.stringValue);
  if ('timestampValue' in v) return Date.parse(v.timestampValue) || 0;
  if ('arrayValue' in v) {
    return (v.arrayValue.values || []).map(fromFsValue);
  }
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) {
      out[k] = fromFsValue(val);
    }
    return out;
  }
  return null;
}

function toFsValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return { integerValue: '0' };
    if (Number.isInteger(v)) return { integerValue: String(v) };
    return { doubleValue: v };
  }
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) {
    return { arrayValue: { values: v.map(toFsValue) } };
  }
  if (typeof v === 'object') {
    const fields = {};
    for (const [k, val] of Object.entries(v)) {
      if (val !== undefined) fields[k] = toFsValue(val);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

async function readGlobalLeaderboardEntries(env, bypassCache = false, ctx = null) {
  const now = Date.now();
  if (!bypassCache && _lbCache.entries && _lbCache.exp > now) {
    return _lbCache.entries;
  }
  if (!bypassCache) {
    const edge = await edgeCacheGet('lb_global_v1');
    if (edge && Array.isArray(edge.entries)) {
      _lbCache = { entries: edge.entries, exp: now + 45000 };
      return edge.entries;
    }
  }
  const token = await getGoogleAccessToken(env);
  const res = await fetch(FIRESTORE_DOC_URL, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) {
    _lbCache = { entries: [], exp: now + 45000 };
    edgeCachePut('lb_global_v1', { entries: [] }, 45, ctx);
    return [];
  }
  if (!res.ok) {
    throw new Error(`Firestore GET failed (${res.status})`);
  }
  const docJson = await res.json();
  const rawList = fromFsValue(docJson?.fields?.entries);
  const entries = Array.isArray(rawList) ? rawList.filter((x) => x && typeof x.uid === 'string') : [];
  _lbCache = { entries, exp: now + 45000 };
  edgeCachePut('lb_global_v1', { entries }, 45, ctx);
  return entries;
}

async function writeGlobalLeaderboardEntries(env, entries, ctx = null) {
  const token = await getGoogleAccessToken(env);
  const clean = entries.slice(0, 2000);
  const body = {
    fields: {
      entries: toFsValue(clean),
      updatedAt: { integerValue: String(Date.now()) },
    },
  };
  const res = await fetch(FIRESTORE_DOC_URL, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Firestore PATCH failed (${res.status})`);
  }
  _lbCache = { entries: clean, exp: Date.now() + 45000 };
  edgeCachePut('lb_global_v1', { entries: clean }, 45, ctx);
  return clean;
}

// ============================================================================
// SERVER-SIDE ANTI-CHEAT HELPERS (CHẶN CHỈ SỐ BẤT KHẢ THI & GỬI BÁO CÁO ADMIN)
// ============================================================================

const _secReportDedup = new Map();
const SEC_REPORT_COOLDOWN_MS = 15 * 60 * 1000;
const ALLOWED_CLIENT_SIGNAL_KINDS = new Set([
  'SPEEDHACK',
  'LOCAL_SAVE_TAMPER',
  'LOCAL_DOWNGRADE_TAMPER',
  'CLIENT_AUTO_SUSPICION',
  'PLAYER_REPORT',
]);

function buildSecReportHex(payloadObj) {
  const enc = new TextEncoder();
  const base = { ...payloadObj };
  let reason = String(base.r || '').trim().slice(0, 180);
  base.r = reason;
  let bytes = enc.encode(JSON.stringify(base));
  while (bytes.length > 330 && reason.length > 16) {
    reason = reason.slice(0, Math.max(16, reason.length - 10));
    base.r = reason;
    bytes = enc.encode(JSON.stringify(base));
  }
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function writeServerSecurityReport(
  env,
  { uid, shopName, money, day, level, reason, reporterShop = 'Worker Anti-Cheat', tag = 'ANOMALY' },
) {
  try {
    const cleanUid = String(uid || '').trim();
    if (!cleanUid) return false;
    const now = Date.now();
    if (_secReportDedup.size > 2000) {
      for (const [k, exp] of _secReportDedup) {
        if (exp <= now) _secReportDedup.delete(k);
      }
    }
    const cleanTag = String(tag || 'ANOMALY').trim().slice(0, 36) || 'ANOMALY';
    const dedupKey = `${cleanUid}:${cleanTag.slice(0, 32)}`;
    const prevExp = _secReportDedup.get(dedupKey) || 0;
    if (prevExp > now) return false;
    _secReportDedup.set(dedupKey, now + SEC_REPORT_COOLDOWN_MS);

    const payload = {
      s: String(shopName || 'Tiệm Trái Cây').trim().slice(0, 36) || 'Tiệm Trái Cây',
      rs: String(reporterShop || 'Worker Anti-Cheat').trim().slice(0, 48),
      m: Number.isFinite(Number(money)) ? Math.round(Number(money)) : 0,
      d: Number.isFinite(Number(day)) ? Math.max(1, Math.floor(Number(day))) : 1,
      l: Number.isFinite(Number(level)) ? Math.max(1, Math.floor(Number(level))) : 1,
      r: String(reason || 'Phát hiện bất thường').trim().slice(0, 220),
    };
    // Đã tắt ghi refCodes/SEC_REP_* vào Firebase RTDB để giảm băng thông & tài nguyên — chỉ đẩy thẳng sang Discord
    await sendAntiHackDiscordAlertSrv(env, {
      uid: cleanUid,
      shopName: payload.s,
      money: payload.m,
      day: payload.d,
      level: payload.l,
      reason: payload.r,
      reporterShop: payload.rs,
      tag: cleanTag,
      nowMs: now,
    }).catch(() => null);
    return true;
  } catch {
    return false;
  }
}

function evaluateServerLbAnomaly(rawMoney, rawDay, rawLevel, existing, fingerprint, nowMs) {
  if (!Number.isFinite(rawMoney) || !Number.isFinite(rawDay) || !Number.isFinite(rawLevel)) {
    return { reason: 'Chỉ số không hợp lệ (NaN/Infinity)', hardBlock: true, tag: 'LB_NAN' };
  }
  if (rawMoney < -50_000_000) {
    return { reason: `Tiền âm bất thường (${Math.round(rawMoney).toLocaleString('vi-VN')}đ)`, hardBlock: true, tag: 'LB_NEG' };
  }
  if (rawMoney > 50_000_000_000) {
    return { reason: `Tài sản vượt giới hạn (${Math.round(rawMoney).toLocaleString('vi-VN')}đ)`, hardBlock: true, tag: 'LB_MAX_M' };
  }
  if (rawDay > 5000) {
    return { reason: `Số ngày vượt giới hạn (Ngày ${Math.floor(rawDay)})`, hardBlock: true, tag: 'LB_MAX_D' };
  }
  if (rawLevel > 10) {
    return { reason: `Cấp tiệm vượt giới hạn (Cấp ${Math.floor(rawLevel)})`, hardBlock: true, tag: 'LB_MAX_L' };
  }
  if (rawMoney > 1000 && rawMoney % 1 !== 0 && String(Math.abs(rawMoney % 1)).length > 6) {
    return { reason: 'Tiền có số lẻ bất thường', hardBlock: true, tag: 'LB_DEC' };
  }

  const m = Math.max(0, Math.round(rawMoney));
  const d = Math.max(1, Math.floor(rawDay));
  const l = Math.max(1, Math.floor(rawLevel));

  if (existing && Number(existing.updatedAt) > 0) {
    const sameShop = !existing.fingerprint || !fingerprint || existing.fingerprint === fingerprint;
    const dtSec = (nowMs - Number(existing.updatedAt)) / 1000;
    if (sameShop && dtSec > 0 && dtSec < 3600) {
      const dayJump = d - (Number(existing.day) || 1);
      const moneyJump = m - (Number(existing.money) || 0);
      const levelJump = l - (Number(existing.level) || 1);
      if (dtSec < 120 && dayJump >= 25) {
        return {
          reason: `Tua nhanh +${dayJump} ngày trong ${Math.round(dtSec)}s`,
          hardBlock: dayJump >= 80,
          tag: 'LB_DAY_JUMP',
        };
      }
      if (dtSec < 600 && dayJump >= 80) {
        return {
          reason: `Tua nhanh +${dayJump} ngày trong ${Math.round(dtSec / 60)} phút`,
          hardBlock: dayJump >= 150,
          tag: 'LB_DAY_JUMP_M',
        };
      }
      if (dtSec < 60 && moneyJump > 800_000_000) {
        return {
          reason: `Tiền tăng +${moneyJump.toLocaleString('vi-VN')}đ trong ${Math.round(dtSec)}s`,
          hardBlock: moneyJump > 3_000_000_000,
          tag: 'LB_MONEY_JUMP',
        };
      }
      if (dtSec < 300 && moneyJump > 2_000_000_000) {
        return {
          reason: `Tiền tăng +${moneyJump.toLocaleString('vi-VN')}đ trong ${Math.round(dtSec / 60)} phút`,
          hardBlock: moneyJump > 5_000_000_000,
          tag: 'LB_MONEY_JUMP_M',
        };
      }
      if (dtSec < 60 && levelJump >= 5) {
        return {
          reason: `Tăng +${levelJump} cấp tiệm trong ${Math.round(dtSec)}s`,
          hardBlock: levelJump >= 7,
          tag: 'LB_LVL_JUMP',
        };
      }
    }
  }

  if (d === 1 && m > 50_000_000) {
    return { reason: `Ngày 1 đã có ${m.toLocaleString('vi-VN')}đ`, hardBlock: false, tag: 'LB_ECON_D1' };
  }
  if (d === 2 && m > 100_000_000) {
    return { reason: `Ngày 2 đã có ${m.toLocaleString('vi-VN')}đ`, hardBlock: false, tag: 'LB_ECON_D2' };
  }
  if (d <= 5 && m > 300_000_000) {
    return { reason: `Ngày ${d} đã có ${m.toLocaleString('vi-VN')}đ`, hardBlock: false, tag: 'LB_ECON_D5' };
  }
  if (d <= 10 && m > 800_000_000) {
    return { reason: `Ngày ${d} đã có ${m.toLocaleString('vi-VN')}đ`, hardBlock: false, tag: 'LB_ECON_D10' };
  }
  if (d >= 3 && d < 15 && m / d > 100_000_000) {
    return {
      reason: `Thu nhập đầu game quá cao (~${Math.round(m / d).toLocaleString('vi-VN')}đ/ngày)`,
      hardBlock: false,
      tag: 'LB_ECON_AVG',
    };
  }
  if (l <= 2 && d <= 10 && m > 500_000_000) {
    return {
      reason: `Cấp ${l} (Ngày ${d}) đã có ${m.toLocaleString('vi-VN')}đ`,
      hardBlock: false,
      tag: 'LB_ECON_LVL',
    };
  }
  return null;
}

async function handleSecurityReport(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const kind = String(body.kind || '').trim().toUpperCase();
  if (!ALLOWED_CLIENT_SIGNAL_KINDS.has(kind)) {
    return jsonResp(request, { ok: false, error: 'Loại tín hiệu không hợp lệ.' }, 400);
  }
  if (user.isAdmin && kind !== 'PLAYER_REPORT') {
    return jsonResp(request, { ok: true, recorded: false });
  }
  const detail = String(body.detail || '').trim().slice(0, 180);
  const money = Number.isFinite(Number(body.money)) ? Math.round(Number(body.money)) : 0;
  const day = Number.isFinite(Number(body.day)) ? Math.max(1, Math.floor(Number(body.day))) : 1;
  const level = Number.isFinite(Number(body.level)) ? Math.max(1, Math.floor(Number(body.level))) : 1;

  if (kind === 'PLAYER_REPORT') {
    const targetUid = String(body.targetUid || '').trim();
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(targetUid)) {
      return jsonResp(request, { ok: false, error: 'UID tài khoản bị báo cáo không hợp lệ.' }, 400);
    }
    if (targetUid === user.uid) {
      return jsonResp(request, { ok: false, error: 'Bạn không thể tự báo cáo chính mình.' }, 400);
    }
    if (!detail) {
      return jsonResp(request, { ok: false, error: 'Vui lòng chọn hoặc nhập lý do báo cáo.' }, 400);
    }
    const targetShop = String(body.shopName || 'Tiệm Trái Cây').trim().slice(0, 36) || 'Tiệm Trái Cây';
    const reporterName = String(body.reporterShop || 'Người chơi').trim().slice(0, 28) || 'Người chơi';
    const reporterTag = `${reporterName} (${String(user.uid || '').slice(0, 12)})`;
    runBg(
      ctx,
      writeServerSecurityReport(env, {
        uid: targetUid,
        shopName: targetShop,
        money,
        day,
        level,
        reason: `[Tố cáo từ BXH] ${detail}`.slice(0, 220),
        reporterShop: reporterTag,
        tag: `PLAYER_REPORT:${String(user.uid || '').slice(0, 12)}`,
      }),
    );
    return jsonResp(request, { ok: true, recorded: true });
  }

  const labelMap = {
    SPEEDHACK: '[Tua tốc độ]',
    LOCAL_SAVE_TAMPER: '[Sửa Save máy]',
    LOCAL_DOWNGRADE_TAMPER: '[Dán Save ngoài]',
    CLIENT_AUTO_SUSPICION: '[Chỉ số bất thường]',
  };
  const reason = `${labelMap[kind] || '[Bảo mật]'} ${detail || 'Phát hiện sửa dữ liệu trên máy'}`.slice(0, 220);
  const shopName = String(body.shopName || 'Tiệm Trái Cây').trim().slice(0, 32) || 'Tiệm Trái Cây';

  runBg(
    ctx,
    writeServerSecurityReport(env, {
      uid: user.uid,
      shopName,
      money,
      day,
      level,
      reason,
      reporterShop: kind === 'CLIENT_AUTO_SUSPICION' ? 'Client Auto-Suspicion' : 'Client Integrity Guard',
      tag: kind,
    }),
  );
  return jsonResp(request, { ok: true, recorded: true });
}

// ============================================================================
// SERVER-AUTHORITATIVE CLOUD SAVE COMMIT & NET WORTH / VÉ FRUIT AUDIT
// ============================================================================

// Chế độ kiểm toán lưu Đám mây:
// - 'shadow'  : Theo dõi ngầm (chỉ chặn dữ liệu hỏng/bất khả thi như NaN, cấp >10, tiền >100 tỷ;
//               các nghi vấn chênh lệch sẽ ghi báo cáo về Admin nhưng KHÔNG chặn lưu / KHÔNG rollback).
// - 'enforce' : Chặn lưu & tự động khôi phục bản lưu sạch gần nhất trên Đám mây.
// Có thể bật nhanh bằng biến môi trường Cloudflare Worker `SAVE_AUDIT_MODE=enforce` hoặc đổi dòng dưới.
const SAVE_AUDIT_DEFAULT_MODE = 'enforce';

function resolveSaveAuditMode(env) {
  const raw = String(env?.SAVE_AUDIT_MODE || SAVE_AUDIT_DEFAULT_MODE).trim().toLowerCase();
  return raw === 'shadow' ? 'shadow' : 'enforce';
}

// Chi phí nâng cấp tiệm cộng dồn chính xác từ src/game.js (Lv1..Lv10: 0, 1M, 1.5M, 3M, 6M, 13M, 25M, 80M, 70M, 120M)
const LEVEL_CUMULATIVE_UPGRADE_COST = [
  0,
  0,
  1_000_000,
  2_500_000,
  5_500_000,
  11_500_000,
  24_500_000,
  49_500_000,
  129_500_000,
  199_500_000,
  319_500_000,
];

const LEVEL_MAX_DAILY_EARN = [
  0,
  5_000_000,
  10_000_000,
  18_000_000,
  30_000_000,
  55_000_000,
  95_000_000,
  150_000_000,
  230_000_000,
  340_000_000,
  500_000_000,
];

// Giá thiết bị chính xác từ src/game.js (can có startsOwned=true nên tính 0)
const EQUIPMENT_COST_MAP = {
  can: 0,
  dao: 60_000,
  thot: 250_000,
  may_xay: 900_000,
  vat_cam: 150_000,
  thung_da: 180_000,
  may_ep: 800_000,
  bo_phin: 200_000,
  bo_matcha: 250_000,
  may_espresso: 2_000_000,
  may_ep_ly: 350_000,
  xe_giao_hang: 1_800_000,
  dao_rua: 80_000,
  may_ep_mia: 1_500_000,
  quat_may: 250_000,
  ghe_nhua: 200_000,
  bang_gia_moi: 120_000,
  den_long: 300_000,
  chau_cay: 150_000,
  bang_hieu_den: 600_000,
  tu_mat: 1_200_000,
  tranh_be_na: 0,
  mo_rong_quay: 1_500_000,
  may_lanh: 25_000_000,
  may_lanh_am_tran: 60_000_000,
  ban_ghe_go: 15_000_000,
  goc_ngoi_san_vuon: 40_000_000,
  gac_lung: 90_000_000,
  gach_bong: 15_000_000,
  gach_bong_dat_rieng: 40_000_000,
  bang_hieu_neon: 12_000_000,
  bang_hieu_chu_noi: 35_000_000,
  quay_go: 30_000_000,
  quay_da_hoa_cuong: 70_000_000,
  goc_cay_xanh: 5_000_000,
  vuon_dung: 20_000_000,
  may_ep_cham: 15_000_000,
  may_ep_cham_cong_nghiep: 45_000_000,
  may_xay_cong_nghiep: 20_000_000,
  may_xay_hop_chong_on: 40_000_000,
  tu_dong: 18_000_000,
  kho_mat_mini: 60_000_000,
  binh_u_tra: 450_000,
  may_pos: 1_600_000,
  loa_nhac: 550_000,
};

const GENERATOR_COST_MAP = {
  may_phat_nho: 12_000_000,
  may_phat_lon: 50_000_000,
};

const PET_COST_MAP = {
  meo_muop: 18_000_000,
  shiba: 15_000_000,
};

const ORCHARD_SHARE_PRICE_MAP = {
  vuon_xoai_cai_lay: 15_000_000,
  vuon_dau_da_lat: 15_000_000,
  vuon_sau_rieng_dak_lak: 25_000_000,
  vuon_bo_bao_loc: 10_000_000,
};

// Bảng giá chuẩn mặt bằng từ src/game.js (chống tự hạ price về 0 để rửa tiền)
const PREMISES_COST_MAP = {
  mb_main: 100_000_000,
  mb_q1: 120_000_000,
  mb_q10: 70_000_000,
  mb_q5: 80_000_000,
  mb_vua: 60_000_000,
  mb_xuong: 100_000_000,
};

const PREMISES_UNIT_DEFAULT_MAP = {
  main: 100_000_000,
  branch2: 90_000_000,
  vua: 60_000_000,
  xuong: 100_000_000,
};

const BRANCH2_OPEN_COST_MAP = {
  q1: 18_000_000,
  q10: 13_000_000,
  q5: 15_000_000,
};

// Giá thiết bị Vựa Đêm từ src/game.js (khi nâng cấp kho lạnh: kho_dong_2_tan thay thế tu_dong_1_tan thay thế kho_lanh nên người chơi đã chi cộng dồn các bậc trước)
const VUA_EQUIPMENT_CUMULATIVE_COST_MAP = {
  xe_ba_gac: 0,
  xe_tai_nho: 15_000_000,
  kho_lanh: 8_000_000,
  tu_dong_1_tan: 26_000_000,
  kho_dong_2_tan: 58_000_000,
  can_tu_dong: 6_000_000,
};

// Giá máy móc Xưởng từ src/game.js (tính chuẩn cả chi phí bậc trước khi máy đời cao thay thế máy đời thấp bằng replaces)
const XUONG_MACHINE_CUMULATIVE_COST_MAP = {
  lo_say_nhiet: 0,
  may_say_lanh: 135_000_000,
  may_say_thang_hoa: 555_000_000,
  bep_sen_mut: 6_500_000,
  noi_sen_mut: 48_500_000,
  may_hut_chan_khong: 14_000_000,
  may_hut_chan_khong_doi: 60_000_000,
  may_chiet_rot: 32_000_000,
  day_chuyen_chai: 197_000_000,
  may_dan_nhan: 24_000_000,
  ban_dong_goi: 0,
  ban_dong_goi_lon: 12_000_000,
  ke_kho: 0,
  kho_thanh_pham: 22_000_000,
  kho_thanh_pham_lon: 90_000_000,
  tu_mat_xuong: 15_000_000,
  kho_lanh_xuong: 105_000_000,
  xe_van_cu: 165_000_000,
  xe_tai_lanh: 685_000_000,
};

// Giá nâng cấp thiết bị Thương Cảng Xuất Khẩu (src/portEngine.ts)
const PORT_EQUIP_TIER_COST_MAP = {
  cau_cang: [0, 0, 35_000_000, 125_000_000],
  can_cau: [0, 0, 28_000_000, 103_000_000],
  kho_lanh: [0, 0, 32_000_000, 117_000_000],
  kiem_dich: [0, 0, 40_000_000, 135_000_000],
  xe_nang: [0, 0, 24_000_000, 92_000_000],
};

// Công thức giá Nhà Riêng 100 cấp đồng bộ chính xác 100% từ public/house-lot-engine.js
const HOUSE_LOT_LAND_COST = 15_000_000;
const HOUSE_COUPON_MID = [350, 700, 1050, 1400, 2100, 2800];

function roundHouseSig(n, sig) {
  if (n <= 0) return 0;
  const p = Math.pow(10, Math.floor(Math.log10(n)) - (sig - 1));
  return Math.round(n / p) * p;
}

function houseTierMoneyCost(n) {
  const lv = Math.max(1, Math.min(99, Math.floor(Number(n) || 1)));
  if (lv >= 64) {
    if (lv >= 69) {
      return roundHouseSig(160_000_000 * Math.pow(500_000_000 / 160_000_000, (lv - 69) / (99 - 69)), 2);
    }
    return roundHouseSig(120_000_000 * Math.pow(420_000_000 / 120_000_000, (lv - 64) / (99 - 64)), 2);
  }
  return roundHouseSig(8_000_000 * Math.pow(500_000_000 / 8_000_000, (lv - 1) / 98), 2);
}

function houseTierCouponCost(n) {
  const lv = Math.floor(Number(n) || 0);
  if (lv < 1 || lv > 99) return 0;
  const c = lv + 1;
  if (c < 45) return Math.round((30 * 0.7 * Math.pow(15, (c - 2) / 42)) / 10) * 10;
  if (c < 45 + HOUSE_COUPON_MID.length) return HOUSE_COUPON_MID[c - 45];
  const d = 5000 * 0.7 * Math.pow(1.1, c - 51) * (c >= 65 ? 3 : 1);
  const g = d >= 100_000 ? 1000 : 100;
  return Math.round(d / g) * g;
}

function computeHouseLotValues(lot) {
  if (!lot || typeof lot !== 'object' || !lot.owned) {
    return { moneyPaid: 0, couponPaid: 0 };
  }
  const tier = Math.max(0, Math.min(99, Math.floor(Number(lot.tier) || 0)));
  const cpSet = new Set(
    Array.isArray(lot.cp)
      ? lot.cp.map((x) => Math.floor(Number(x))).filter((x) => Number.isInteger(x) && x >= 1 && x <= 99)
      : [],
  );
  let moneyPaid = HOUSE_LOT_LAND_COST;
  let couponPaid = 0;
  for (let i = 1; i <= tier; i++) {
    if (cpSet.has(i)) couponPaid += houseTierCouponCost(i);
    else moneyPaid += houseTierMoneyCost(i);
  }
  const buildTo = lot.build && Number.isInteger(lot.build.to) ? lot.build.to : 0;
  if (buildTo >= 1 && buildTo <= 99 && buildTo > tier) {
    if (cpSet.has(buildTo)) couponPaid += houseTierCouponCost(buildTo);
    else moneyPaid += houseTierMoneyCost(buildTo);
  }
  return { moneyPaid, couponPaid };
}

async function recordServerGrant(env, uid, deltaMoney = 0, deltaFruit = 0) {
  const m = Math.max(0, Math.round(Number(deltaMoney) || 0));
  const f = Math.max(0, Math.floor(Number(deltaFruit) || 0));
  if (!uid || (m <= 0 && f <= 0)) return;
  try {
    await rtdbCas(env, `referrals/${uid}/acGrants`, (cur) => {
      const base = cur && typeof cur === 'object' ? cur : {};
      return {
        __value: {
          money: (Number(base.money) || 0) + m,
          fruit: (Number(base.fruit) || 0) + f,
          ackedMoney: Number(base.ackedMoney) || 0,
          ackedFruit: Number(base.ackedFruit) || 0,
          updatedAt: Date.now(),
        },
      };
    }, 4);
  } catch {}
}

async function ackServerGrants(env, uid, ackMoney, ackFruit) {
  if (!uid) return;
  try {
    await rtdbCas(env, `referrals/${uid}/acGrants`, (cur) => {
      const base = cur && typeof cur === 'object' ? cur : {};
      const nextAckM = Math.max(Number(base.ackedMoney) || 0, Number(ackMoney) || 0);
      const nextAckF = Math.max(Number(base.ackedFruit) || 0, Number(ackFruit) || 0);
      if (nextAckM === (Number(base.ackedMoney) || 0) && nextAckF === (Number(base.ackedFruit) || 0)) {
        return { __abort: true };
      }
      return {
        __value: {
          money: Number(base.money) || 0,
          fruit: Number(base.fruit) || 0,
          ackedMoney: nextAckM,
          ackedFruit: nextAckF,
          updatedAt: Date.now(),
        },
      };
    }, 4);
  } catch {}
}

async function adjustServerGrantsAfterClawback(env, uid, deductMoney = 0, deductFruit = 0) {
  const m = Math.max(0, Math.round(Number(deductMoney) || 0));
  const f = Math.max(0, Math.floor(Number(deductFruit) || 0));
  if (!uid || (m <= 0 && f <= 0)) return;
  try {
    await rtdbCas(env, `referrals/${uid}/acGrants`, (cur) => {
      if (!cur || typeof cur !== 'object') return { __abort: true };
      const curM = Math.max(0, Math.round(Number(cur.money) || 0));
      const curF = Math.max(0, Math.floor(Number(cur.fruit) || 0));
      const nextM = Math.max(0, curM - m);
      const nextF = Math.max(0, curF - f);
      const curAckM = Math.max(0, Math.round(Number(cur.ackedMoney) || 0));
      const curAckF = Math.max(0, Math.floor(Number(cur.ackedFruit) || 0));
      const nextAckM = Math.min(nextM, Math.max(0, curAckM - m));
      const nextAckF = Math.min(nextF, Math.max(0, curAckF - f));
      if (nextM === curM && nextF === curF && nextAckM === curAckM && nextAckF === curAckF) {
        return { __abort: true };
      }
      return {
        __value: {
          money: nextM,
          fruit: nextF,
          ackedMoney: nextAckM,
          ackedFruit: nextAckF,
          updatedAt: Date.now(),
        },
      };
    }, 4);
  } catch {}
}

async function readAccountDocServer(env, uid) {
  const token = await getGoogleAccessToken(env);
  const res = await fetch(`${FIRESTORE_ACCOUNTS_BASE}/${encodeURIComponent(uid)}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Firestore Account GET failed (${res.status})`);
  }
  const docJson = await res.json();
  const fields = docJson && docJson.fields ? docJson.fields : {};
  const createdAtRaw = fields.createdAt && fields.createdAt.timestampValue ? fields.createdAt.timestampValue : '';
  const updatedAtRaw = fields.updatedAt && fields.updatedAt.timestampValue ? fields.updatedAt.timestampValue : '';
  return {
    ownerUid: String(fromFsValue(fields.ownerUid) || uid),
    fingerprint: String(fromFsValue(fields.fingerprint) || ''),
    shopName: String(fromFsValue(fields.shopName) || 'Tiệm Trái Cây'),
    day: Number(fromFsValue(fields.day)) || 1,
    money: Number(fromFsValue(fields.money)) || 0,
    level: Number(fromFsValue(fields.level)) || 1,
    saveCode: String(fromFsValue(fields.saveCode) || ''),
    revision: Number(fromFsValue(fields.revision)) || 0,
    adminSyncRevision: Number(fromFsValue(fields.adminSyncRevision)) || 0,
    serverSpendRev: Number(fromFsValue(fields.serverSpendRev)) || 0,
    pendingServerSpendMoney: Number(fromFsValue(fields.pendingServerSpendMoney)) || 0,
    pendingServerSpendFruit: Number(fromFsValue(fields.pendingServerSpendFruit)) || 0,
    lastClawbackOpId: String(fromFsValue(fields.lastClawbackOpId) || ''),
    savedAt: Number(fromFsValue(fields.savedAt)) || (updatedAtRaw ? Date.parse(updatedAtRaw) || 0 : 0),
    createdAt: createdAtRaw ? Date.parse(createdAtRaw) || 0 : 0,
    updatedAt: updatedAtRaw ? Date.parse(updatedAtRaw) || 0 : 0,
    _createdAtRaw: createdAtRaw,
  };
}

async function writeAccountDocServer(env, uid, docData, existingCreatedAtIso = '') {
  const token = await getGoogleAccessToken(env);
  const nowIso = new Date(docData.savedAt || Date.now()).toISOString();
  const createdIso = existingCreatedAtIso || nowIso;
  const adminSyncRev = Math.max(0, Math.floor(Number(docData.adminSyncRevision) || 0));
  const serverSpendRev = Math.max(0, Math.floor(Number(docData.serverSpendRev) || 0));
  const pendingServerSpendMoney = Math.max(0, Math.round(Number(docData.pendingServerSpendMoney) || 0));
  const pendingServerSpendFruit = Math.max(0, Math.floor(Number(docData.pendingServerSpendFruit) || 0));
  const lastClawbackOpId =
    typeof docData.lastClawbackOpId === 'string' ? docData.lastClawbackOpId.trim().slice(0, 80) : '';
  const fields = {
    ownerUid: toFsValue(String(uid)),
    fingerprint: toFsValue(String(docData.fingerprint)),
    shopName: toFsValue(String(docData.shopName)),
    day: { integerValue: String(Math.floor(docData.day)) },
    money: { integerValue: String(Math.round(docData.money)) },
    level: { integerValue: String(Math.floor(docData.level)) },
    saveCode: toFsValue(String(docData.saveCode)),
    revision: { integerValue: String(Math.floor(docData.revision)) },
    savedAt: { integerValue: String(Math.floor(docData.savedAt)) },
    createdAt: { timestampValue: createdIso },
    updatedAt: { timestampValue: nowIso },
  };
  if (adminSyncRev > 0) {
    fields.adminSyncRevision = { integerValue: String(adminSyncRev) };
  }
  if (serverSpendRev > 0) {
    fields.serverSpendRev = { integerValue: String(serverSpendRev) };
  }
  if (pendingServerSpendMoney > 0) {
    fields.pendingServerSpendMoney = { integerValue: String(pendingServerSpendMoney) };
  }
  if (pendingServerSpendFruit > 0) {
    fields.pendingServerSpendFruit = { integerValue: String(pendingServerSpendFruit) };
  }
  if (lastClawbackOpId) {
    fields.lastClawbackOpId = toFsValue(lastClawbackOpId);
  }
  const body = { fields };
  const res = await fetch(`${FIRESTORE_ACCOUNTS_BASE}/${encodeURIComponent(uid)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Firestore Account PATCH failed (${res.status})`);
  }
  return true;
}

function b64UrlToUint8(b64u) {
  let clean = String(b64u || '')
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .replace(/[^A-Za-z0-9+/=]/g, '')
    .replace(/=+$/, '');
  if (!clean) return null;
  if (clean.length % 4 === 1) clean = clean.slice(0, -1);
  clean += '='.repeat((4 - (clean.length % 4)) % 4);
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function decodeSaveCodeServer(rawCode) {
  if (!rawCode || typeof rawCode !== 'string') return null;
  const trimmed = rawCode.replace(/^\uFEFF/, '').trim();
  if (!trimmed || trimmed.length > 950000) return null;
  try {
    if (trimmed.startsWith('{')) {
      const obj = JSON.parse(trimmed);
      return obj && typeof obj === 'object' ? obj : null;
    }
    const m = /^ttc([12])\s*[-:.]?/i.exec(trimmed);
    if (!m) return null;
    const ver = m[1];
    const payloadStr = trimmed.slice(m[0].length);
    const bytes = b64UrlToUint8(payloadStr);
    if (!bytes || bytes.length === 0) return null;
    let jsonText = '';
    if (ver === '1') {
      jsonText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } else {
      const ds = new DecompressionStream('deflate-raw');
      const stream = new Blob([bytes]).stream().pipeThrough(ds);
      const reader = stream.getReader();
      const chunks = [];
      let total = 0;
      const MAX_BYTES = 8 * 1024 * 1024;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BYTES) {
          try { await reader.cancel(); } catch {}
          return null;
        }
        chunks.push(value);
      }
      const merged = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) {
        merged.set(c, off);
        off += c.byteLength;
      }
      jsonText = new TextDecoder('utf-8', { fatal: true }).decode(merged);
    }
    if (!jsonText.startsWith('{')) return null;
    const parsed = JSON.parse(jsonText);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function uint8ToB64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 32768) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function encodeSaveCodeServer(stateObj) {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(stateObj));
  if (typeof CompressionStream === 'function') {
    const cs = new CompressionStream('deflate-raw');
    const stream = new Blob([jsonBytes]).stream().pipeThrough(cs);
    const reader = stream.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      chunks.push(value);
    }
    const merged = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) {
      merged.set(c, off);
      off += c.byteLength;
    }
    return `TTC2-${uint8ToB64Url(merged)}`;
  }
  return `TTC1-${uint8ToB64Url(jsonBytes)}`;
}

function encodeMsgHexServer(str, maxChars = 180) {
  try {
    const clean = String(str || '').trim().slice(0, maxChars);
    const bytes = new TextEncoder().encode(clean);
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
      out += bytes[i].toString(16).padStart(2, '0');
    }
    return out || '20';
  } catch {
    return '20';
  }
}

function hasWeirdMemoryDecimal(v) {
  return Number.isFinite(v) && Math.abs(v) > 1000 && v % 1 !== 0 && String(Math.abs(v % 1)).length > 6;
}

function formatAuditMoneyValue(v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 'giá trị không hợp lệ';
  if (hasWeirdMemoryDecimal(v)) return `${v}đ`;
  if (Math.abs(v) >= 1e15) return `${v.toExponential(2)}đ`;
  return `${Math.round(v).toLocaleString('vi-VN')}đ`;
}

function extractSaveAuditSnapshot(state) {
  if (!state || typeof state !== 'object') return null;
  const rawCash = Number(state.money);
  const rawDay = Number(state.day);
  const rawLevel = Number(state.level);

  let bankDeposits = 0;
  let rawBankDeposits = 0;
  let invalidDeposit = false;
  const invalidDepositItems = [];
  const deposits = Array.isArray(state.bank?.deposits) ? state.bank.deposits : [];
  for (const d of deposits) {
    if (!d || typeof d !== 'object') continue;
    const amt = Number(d.amount);
    if (Number.isFinite(amt)) {
      rawBankDeposits += amt;
    }
    if (!Number.isFinite(amt) || amt < 0 || amt > 20_000_000_000 || hasWeirdMemoryDecimal(amt)) {
      invalidDeposit = true;
      invalidDepositItems.push(formatAuditMoneyValue(amt));
    } else {
      bankDeposits += amt;
    }
  }
  const invalidDepositLabel =
    invalidDepositItems.length > 0
      ? invalidDepositItems.slice(0, 3).join(', ')
      : formatAuditMoneyValue(rawBankDeposits);

  let bankDebt = 0;
  let rawBankDebt = 0;
  let invalidDebt = false;
  const invalidDebtItems = [];
  const loans = Array.isArray(state.bank?.loans) ? state.bank.loans : [];
  if (loans.length > 30) {
    invalidDebt = true;
    invalidDebtItems.push(`${loans.length} khoản vay`);
  }
  for (const ln of loans) {
    if (!ln || typeof ln !== 'object') continue;
    if (ln.status === 'active' || ln.status === 'late' || ln.status === 'restructured') {
      const bal = Number(ln.balance);
      if (Number.isFinite(bal) && bal > 0) {
        rawBankDebt += bal;
      }
      if (!Number.isFinite(bal) || bal < 0 || bal > 1_000_000_000 || hasWeirdMemoryDecimal(bal)) {
        invalidDebt = true;
        invalidDebtItems.push(formatAuditMoneyValue(bal));
      } else if (bal > 0) {
        bankDebt += bal;
      }
    }
  }
  if (state.bank?.overdraft?.open) {
    const odDrawn = Number(state.bank?.overdraft?.drawn ?? 0);
    if (Number.isFinite(odDrawn) && odDrawn > 0) {
      rawBankDebt += odDrawn;
    }
    if (!Number.isFinite(odDrawn) || odDrawn < 0 || odDrawn > 250_000_000 || hasWeirdMemoryDecimal(odDrawn)) {
      invalidDebt = true;
      invalidDebtItems.push(`thấu chi ${formatAuditMoneyValue(odDrawn)}`);
    } else if (odDrawn > 0) {
      bankDebt += odDrawn;
    }
  }

  const cash = Number.isFinite(rawCash) ? rawCash : 0;
  const day = Number.isFinite(rawDay) ? Math.floor(rawDay) : 1;
  const level = Number.isFinite(rawLevel) ? Math.floor(rawLevel) : 1;
  const netLiquid = cash + bankDeposits - bankDebt;

  // Tính tổng giá trị tài sản cố định & đầu tư theo ĐÚNG công thức game gốc (game.js + house-lot-engine.js + portEngine.ts)
  const clampedLvl = Math.max(1, Math.min(10, level));
  let shopUpgradeAsset = LEVEL_CUMULATIVE_UPGRADE_COST[clampedLvl] || 0;
  // Ở Cấp 6 (Chi nhánh 2), chi phí mở phụ thuộc Quận (Q10: 13M, Q5: 15M, Q1: 18M); mặc định bảng là 13M nên cộng bù phần chênh lệch nếu mở Q5/Q1
  if (clampedLvl >= 6 && state.branches?.branch2?.districtId) {
    const b2Dist = String(state.branches.branch2.districtId);
    const b2Cost = BRANCH2_OPEN_COST_MAP[b2Dist] || 13_000_000;
    if (b2Cost > 13_000_000) {
      shopUpgradeAsset += b2Cost - 13_000_000;
    }
  }
  let shopAssetValue = shopUpgradeAsset;

  // Thiết bị đã mua ở Tiệm chính + Chi nhánh 2 (state.equipment và state.branches.branch2.stash.equipment)
  const sumShopEquipmentMap = (eqMap) => {
    if (!eqMap || typeof eqMap !== 'object') return 0;
    let sum = 0;
    for (const [eqId, val] of Object.entries(eqMap)) {
      const isOwned =
        val && typeof val === 'object'
          ? Boolean(val.owned || Number(val.level) > 0 || Number(val.qty) > 0)
          : val === true || (typeof val === 'number' && val > 0);
      if (isOwned) {
        sum += EQUIPMENT_COST_MAP[eqId] ?? 500_000;
      }
    }
    return sum;
  };
  let shopEquipAsset = sumShopEquipmentMap(state.equipment);
  if (state.branches?.branch2?.stash?.equipment) {
    shopEquipAsset += sumShopEquipmentMap(state.branches.branch2.stash.equipment);
  }
  shopAssetValue += shopEquipAsset;

  // Thiết bị Vựa Đêm đã mua (state.vua.equipment)
  let vuaAsset = 0;
  if (state.vua?.equipment && typeof state.vua.equipment === 'object') {
    for (const [eqId, val] of Object.entries(state.vua.equipment)) {
      const isOwned = val && typeof val === 'object' ? Boolean(val.owned) : Boolean(val);
      if (isOwned && VUA_EQUIPMENT_CUMULATIVE_COST_MAP[eqId]) {
        vuaAsset += VUA_EQUIPMENT_CUMULATIVE_COST_MAP[eqId];
      }
    }
  }
  shopAssetValue += vuaAsset;

  // Máy móc Xưởng Chế Biến đã mua (state.xuong.machines) + Tiền hàng siêu thị đã giao chờ thanh toán
  let xuongAsset = 0;
  if (state.xuong?.machines && typeof state.xuong.machines === 'object') {
    for (const [mId, val] of Object.entries(state.xuong.machines)) {
      const isOwned = val && typeof val === 'object' ? Boolean(val.owned) : Boolean(val);
      if (isOwned && XUONG_MACHINE_CUMULATIVE_COST_MAP[mId]) {
        xuongAsset += XUONG_MACHINE_CUMULATIVE_COST_MAP[mId];
      }
    }
  }
  let xuongUnpaidDeliveries = 0;
  if (Array.isArray(state.xuong?.deliveries)) {
    for (const deliv of state.xuong.deliveries) {
      if (!deliv || typeof deliv !== 'object' || deliv.paid) continue;
      const amt = Number(deliv.amount);
      if (Number.isFinite(amt) && amt > 0 && amt <= 500_000_000) {
        xuongUnpaidDeliveries += Math.round(amt);
      }
    }
  }
  if (xuongUnpaidDeliveries > 0) {
    xuongAsset += Math.min(2_000_000_000, xuongUnpaidDeliveries);
  }
  shopAssetValue += xuongAsset;

  // Chuỗi Nhượng Quyền (quỹ chuỗi state.chuoi.fund)
  let chuoiAsset = 0;
  if (state.chuoi && typeof state.chuoi === 'object') {
    const cFund = Number(state.chuoi.fund);
    if (Number.isFinite(cFund) && cFund > 0 && cFund <= 2_000_000_000) {
      chuoiAsset += Math.round(cFund);
    }
  }
  shopAssetValue += chuoiAsset;

  // Thương Cảng Xuất Khẩu Cấp 10 (state.cang.equips)
  let portAsset = 0;
  if (state.cang?.equips && typeof state.cang.equips === 'object') {
    for (const [eqId, tierRaw] of Object.entries(state.cang.equips)) {
      const tier = Math.max(1, Math.min(3, Math.floor(Number(tierRaw) || 1)));
      const costArr = PORT_EQUIP_TIER_COST_MAP[eqId];
      if (costArr && costArr[tier]) {
        portAsset += costArr[tier];
      }
    }
  }
  shopAssetValue += portAsset;

  // Máy phát điện đã mua (state.econ.power.generators)
  const gens = state.econ?.power?.generators;
  if (gens && typeof gens === 'object') {
    for (const genId of Object.values(gens)) {
      if (typeof genId === 'string' && GENERATOR_COST_MAP[genId]) {
        shopAssetValue += GENERATOR_COST_MAP[genId];
      }
    }
  }

  // Thú cưng đã mua (đúng giá TTC_PETS: Mèo Mướp 18M, Bé Shiba 15M)
  if (Array.isArray(state.pets?.owned)) {
    for (const petId of state.pets.owned) {
      if (typeof petId === 'string') {
        shopAssetValue += PET_COST_MAP[petId] ?? 15_000_000;
      }
    }
  }

  // Mặt bằng riêng đã mua (dùng bảng giá chuẩn từ game.js, không tin con số price tự sửa)
  let premisesAsset = 0;
  const ownedPremises = state.econ?.premises?.owned;
  if (ownedPremises && typeof ownedPremises === 'object') {
    for (const [unitKey, prem] of Object.entries(ownedPremises)) {
      if (!prem || typeof prem !== 'object') continue;
      const premId = typeof prem.id === 'string' ? prem.id : '';
      const canonical = PREMISES_COST_MAP[premId] ?? PREMISES_UNIT_DEFAULT_MAP[unitKey];
      if (canonical) {
        premisesAsset += canonical;
      } else {
        const p = Number(prem.price);
        if (Number.isFinite(p) && p > 0 && p <= 300_000_000) {
          premisesAsset += p;
        }
      }
    }
  }
  shopAssetValue += premisesAsset;

  // Cổ phần góp vốn Nhà Vườn (ưu tiên tính theo số cổ phần chuẩn * đơn giá gốc, chống hạ invested về 0)
  let orchardAsset = 0;
  const orchardHoldings = state.econ?.orchards?.holdings;
  if (orchardHoldings && typeof orchardHoldings === 'object') {
    for (const [orchId, h] of Object.entries(orchardHoldings)) {
      if (!h || typeof h !== 'object') continue;
      const shares = Math.max(0, Math.min(20, Math.floor(Number(h.shares) || 0)));
      if (shares > 0) {
        orchardAsset += shares * (ORCHARD_SHARE_PRICE_MAP[orchId] ?? 15_000_000);
      } else {
        const invested = Number(h.invested);
        if (Number.isFinite(invested) && invested > 0 && invested <= 500_000_000) {
          orchardAsset += invested;
        }
      }
    }
  }
  shopAssetValue += orchardAsset;

  // Báo hiếu Má đã thực hiện (state.econ.mom.done — tiêu tiền hợp lệ cho 5 mục tiêu báo hiếu tới 175M+)
  let momGoalsPaidTotal = 0;
  if (state.econ?.mom?.done && typeof state.econ.mom.done === 'object') {
    for (const g of Object.values(state.econ.mom.done)) {
      if (!g || typeof g !== 'object') continue;
      const paid = Number(g.paid);
      if (Number.isFinite(paid) && paid > 0 && paid <= 200_000_000) {
        momGoalsPaidTotal += Math.round(paid);
      }
    }
  }
  if (momGoalsPaidTotal > 0) {
    shopAssetValue += Math.min(500_000_000, momGoalsPaidTotal);
  }

  // Công nợ khách sỉ đang chờ thu ở Vựa (tránh báo nhầm khi khách sỉ trả dồn một cục)
  let vuaOpenDebtTotal = 0;
  const vuaDebts = Array.isArray(state.vua?.debts) ? state.vua.debts : [];
  for (const d of vuaDebts) {
    if (!d || typeof d !== 'object' || d.status !== 'open') continue;
    const amt = Number(d.amount);
    if (Number.isFinite(amt) && amt > 0 && amt <= 500_000_000) {
      vuaOpenDebtTotal += amt;
    }
  }
  if (vuaOpenDebtTotal > 0) {
    shopAssetValue += Math.min(2_000_000_000, vuaOpenDebtTotal);
  }

  // Khoản hoàn thuế chờ nhận (khi hoàn về tiền mặt thì tổng tài sản giữ nguyên)
  const taxCredit = Number(state.econ?.tax?.credit);
  const safeTaxCredit = Number.isFinite(taxCredit) && taxCredit > 0 && taxCredit <= 5_000_000_000 ? Math.round(taxCredit) : 0;
  if (safeTaxCredit > 0) {
    shopAssetValue += safeTaxCredit;
  }

  // Nhà riêng 100 cấp (tách rõ phần trả bằng tiền vs phần trả bằng Vé Fruit cp[])
  const mh = state.meta?.home && typeof state.meta.home === 'object' ? state.meta.home : null;
  const lotVal = computeHouseLotValues(mh?.homeLot);
  shopAssetValue += lotVal.moneyPaid;

  // Tiền đã chi nâng tầng / vỏ nhà / sân vườn (homeDecor.p.mp)
  const rawDecorMoney = Number(mh?.homeDecor?.p?.mp);
  const decorMoneyPaid =
    Number.isFinite(rawDecorMoney) && rawDecorMoney > 0 && rawDecorMoney <= 20_000_000_000
      ? Math.round(rawDecorMoney)
      : 0;
  shopAssetValue += decorMoneyPaid;

  // Vé Fruit đã chi cho nâng cấp nhà (cp[]) + mở khóa sân/nội thất (homeDecor.p.cs)
  const rawDecorCoupon = Number(mh?.homeDecor?.p?.cs);
  const decorCouponPaid =
    Number.isFinite(rawDecorCoupon) && rawDecorCoupon > 0 && rawDecorCoupon <= 2_000_000
      ? Math.floor(rawDecorCoupon)
      : 0;
  const houseFruitSpent = lotVal.couponPaid + decorCouponPaid;

  const rawFruit = mh?.bag && mh.bag.coupon !== undefined ? Number(mh.bag.coupon) : 150;
  const fruitBalance = Number.isFinite(rawFruit) ? Math.floor(rawFruit) : 0;

  const decorMoneyAsset = decorMoneyPaid;
  const lotMoneyAsset = lotVal.moneyPaid;

  // Chống chiêu chèn khoản nợ ngân hàng khống (fake bankDebt) để bù trừ với tiền mặt hack được
  // Trong game gốc, ngân hàng mở ở Cấp 5, thấu chi tối đa 200M và vay thế chấp/trả góp dựa trên tài sản tiệm
  if (bankDebt > 0 && (level < 5 || bankDebt > shopAssetValue + 300_000_000)) {
    invalidDebt = true;
  }
  const invalidDebtLabel =
    invalidDebtItems.length > 0
      ? invalidDebtItems.slice(0, 3).join(', ')
      : formatAuditMoneyValue(rawBankDebt);

  return {
    rawCash,
    rawDay,
    rawLevel,
    rawFruit,
    hasWeirdCashDecimal: hasWeirdMemoryDecimal(rawCash),
    cash,
    day,
    level,
    bankDeposits,
    rawBankDeposits,
    invalidDeposit,
    invalidDepositLabel,
    bankDebt,
    rawBankDebt,
    invalidDebt,
    invalidDebtLabel,
    netLiquid,
    shopAssetValue,
    lotMoneyPaid: lotVal.moneyPaid,
    lotCouponPaid: lotVal.couponPaid,
    lotCouponTiersCount: Array.isArray(mh?.homeLot?.cp) ? mh.homeLot.cp.length : 0,
    decorMoneyPaid,
    decorCouponPaid,
    assetBreakdown: {
      shopUpgrades: shopUpgradeAsset,
      shopEquipment: shopEquipAsset,
      vuaAssets: vuaAsset,
      xuongAssets: xuongAsset,
      chuoiAssets: chuoiAsset,
      portAssets: portAsset,
      premisesAssets: premisesAsset,
      orchardAssets: orchardAsset,
      momGoalsPaid: Math.min(500_000_000, momGoalsPaidTotal),
      houseLotMoney: lotMoneyAsset,
      houseDecorMoney: decorMoneyAsset,
      vuaOpenDebts: Math.min(2_000_000_000, vuaOpenDebtTotal),
      taxCredit: safeTaxCredit,
      otherShopAssets: Math.max(
        0,
        shopAssetValue -
          shopUpgradeAsset -
          lotMoneyAsset -
          decorMoneyAsset -
          Math.min(2_000_000_000, vuaOpenDebtTotal) -
          safeTaxCredit,
      ),
    },
    totalWealth: netLiquid + shopAssetValue,
    fruitBalance,
    fruitTotalWealth: fruitBalance + houseFruitSpent,
    hrwDay: typeof mh?.bag?.hrw?.d === 'string' ? mh.bag.hrw.d : '',
    hrwToday: Math.max(0, Math.floor(Number(mh?.bag?.hrw?.n) || 0)),
    hrwAchToday: Math.max(0, Math.floor(Number(mh?.bag?.hrw?.an) || 0)),
    hrwTotal: Math.max(0, Math.floor(Number(mh?.bag?.hrw?.t) || 0)),
    ccpRealDay: typeof mh?.bag?.ccp?.rd === 'string' ? mh.bag.ccp.rd : '',
    ccpRealToday: Math.max(0, Math.floor(Number(mh?.bag?.ccp?.rn) || 0)),
    decorBp: Math.max(0, Math.floor(Number(mh?.homeDecor?.p?.bp) || 0)),
    decorBt: Math.max(0, Math.floor(Number(mh?.homeDecor?.p?.bt) || 0)),
    decorBank: Math.max(0, Math.floor(Number(mh?.homeDecor?.p?.bank) || 0)),
    housePullSeq: Math.max(0, Math.floor(Number(mh?.homeDecor?.p?.hs) || 0)),
    ownerUid: typeof state.meta?.ownerUid === 'string' ? state.meta.ownerUid.trim() : '',
    shopName: typeof state.meta?.shopName === 'string' ? state.meta.shopName.trim().slice(0, 80) : '',
    revision: Math.max(0, Math.floor(Number(state.meta?.cloudRevision) || 0)),
    savedAt: Math.max(0, Math.floor(Number(state.meta?.savedAt || state.meta?.lastSavedAt) || 0)),
  };
}

function auditSaveCommit(
  baseSnap,
  nextSnap,
  dtSec,
  unackedGrants,
  totalGrants,
  prevOtherFpSnap = null,
  serverHousePullState = null,
  pendingGuildSpend = null,
) {
  // 1. Kiểm tra giá trị tuyệt đối bất khả thi (impossible=true -> chặn ngay cả ở chế độ shadow)
  if (
    !Number.isFinite(nextSnap.rawCash) ||
    !Number.isFinite(nextSnap.rawDay) ||
    !Number.isFinite(nextSnap.rawLevel) ||
    !Number.isFinite(nextSnap.rawFruit)
  ) {
    const badFields = [];
    if (!Number.isFinite(nextSnap.rawCash)) badFields.push('Tiền mặt');
    if (!Number.isFinite(nextSnap.rawDay)) badFields.push('Ngày chơi');
    if (!Number.isFinite(nextSnap.rawLevel)) badFields.push('Cấp tiệm');
    if (!Number.isFinite(nextSnap.rawFruit)) badFields.push('Vé Fruit');
    return {
      severity: 'hard',
      impossible: true,
      tag: 'SAVE_NAN',
      reason: `Chỉ số không hợp lệ (${badFields.join(', ')})`,
    };
  }
  if (nextSnap.invalidDeposit) {
    return {
      severity: 'hard',
      impossible: true,
      tag: 'SAVE_BANK_BAD',
      reason: `Sổ tiết kiệm bất thường: ${nextSnap.invalidDepositLabel || formatAuditMoneyValue(nextSnap.rawBankDeposits)}`,
    };
  }
  if (nextSnap.invalidDebt) {
    return {
      severity: 'hard',
      impossible: true,
      tag: 'SAVE_DEBT_BAD',
      reason: `Khoản vay ngân hàng không hợp lệ: ${nextSnap.invalidDebtLabel || formatAuditMoneyValue(nextSnap.rawBankDebt)} ở Cấp ${nextSnap.level}`,
    };
  }
  if (nextSnap.cash < -500_000_000 || nextSnap.bankDeposits < 0 || nextSnap.fruitBalance < 0) {
    const negParts = [];
    if (nextSnap.cash < -500_000_000) negParts.push(`Tiền mặt ${Math.round(nextSnap.cash).toLocaleString('vi-VN')}đ`);
    if (nextSnap.bankDeposits < 0) negParts.push(`Gửi NH ${Math.round(nextSnap.bankDeposits).toLocaleString('vi-VN')}đ`);
    if (nextSnap.fruitBalance < 0) negParts.push(`Vé Fruit ${nextSnap.fruitBalance.toLocaleString('vi-VN')}`);
    return {
      severity: 'hard',
      impossible: true,
      tag: 'SAVE_NEG',
      reason: `Chỉ số âm bất thường (${negParts.join(', ')})`,
    };
  }
  const maxAllowedLiqAbs = 100_000_000_000 + Math.max(0, Number(totalGrants.money) || 0);
  if (nextSnap.cash + nextSnap.bankDeposits > maxAllowedLiqAbs) {
    return {
      severity: 'hard',
      impossible: true,
      tag: 'SAVE_MAX_LIQ',
      reason: `Tiền mặt + gửi NH vượt giới hạn (${Math.round(nextSnap.cash + nextSnap.bankDeposits).toLocaleString('vi-VN')}đ)`,
    };
  }
  if (nextSnap.day < 1 || nextSnap.day > 5000) {
    return {
      severity: 'hard',
      impossible: true,
      tag: 'SAVE_MAX_DAY',
      reason: `Số ngày không hợp lệ (Ngày ${nextSnap.day})`,
    };
  }
  if (nextSnap.level < 1 || nextSnap.level > 10) {
    return {
      severity: 'hard',
      impossible: true,
      tag: 'SAVE_MAX_LVL',
      reason: `Cấp tiệm không hợp lệ (Cấp ${nextSnap.level})`,
    };
  }
  if (hasWeirdMemoryDecimal(nextSnap.rawCash)) {
    return {
      severity: 'hard',
      impossible: true,
      tag: 'SAVE_DEC',
      reason: `Tiền mặt có số lẻ bất thường (${nextSnap.rawCash})`,
    };
  }
  const maxAllowedFruitAbs = 500_000 + Math.max(0, Number(totalGrants.fruit) || 0);
  if (nextSnap.fruitBalance > maxAllowedFruitAbs) {
    return {
      severity: 'hard',
      impossible: false,
      tag: 'SAVE_MAX_FRUIT',
      reason: `Số dư Vé Fruit vượt giới hạn (${nextSnap.fruitBalance.toLocaleString('vi-VN')} Fruit)`,
    };
  }

  // 1B. Kiểm tra sổ cái Nhà & Mèo (tương thích hoàn toàn với bản lưu cũ)
  const baseHrwToday = baseSnap && baseSnap.hrwDay === nextSnap.hrwDay ? (baseSnap.hrwToday || 0) : 0;
  if (nextSnap.hrwToday > Math.max(500, baseHrwToday)) {
    return {
      severity: 'hard',
      impossible: false,
      tag: 'SAVE_HOUSE_HRW',
      reason: `Thưởng nhiệm vụ Nhà vượt 500 Fruit/ngày (${nextSnap.hrwToday.toLocaleString('vi-VN')} Fruit)`,
    };
  }
  const baseHrwAchToday = baseSnap && baseSnap.hrwDay === nextSnap.hrwDay ? (baseSnap.hrwAchToday || 0) : 0;
  if (nextSnap.hrwAchToday > Math.max(8000, baseHrwAchToday)) {
    return {
      severity: 'hard',
      impossible: false,
      tag: 'SAVE_HOUSE_ACH_HRW',
      reason: `Thưởng thành tựu Nhà bất thường trong ngày (${nextSnap.hrwAchToday.toLocaleString('vi-VN')} Fruit)`,
    };
  }
  const baseCcpToday = baseSnap && baseSnap.ccpRealDay === nextSnap.ccpRealDay ? (baseSnap.ccpRealToday || 0) : 0;
  if (nextSnap.ccpRealToday > Math.max(200, baseCcpToday)) {
    return {
      severity: 'hard',
      impossible: false,
      tag: 'SAVE_HOUSE_CCP',
      reason: `Thu nhập Mèo vượt 200 Fruit/ngày (${nextSnap.ccpRealToday.toLocaleString('vi-VN')} Fruit)`,
    };
  }
  const baseDecorClaimed = baseSnap ? (baseSnap.decorBp || 0) + (baseSnap.decorBank || 0) : 0;
  const nextDecorClaimed = (nextSnap.decorBp || 0) + (nextSnap.decorBank || 0);
  if (nextSnap.decorBt > 0 && nextDecorClaimed > Math.max(nextSnap.decorBt + 50, baseDecorClaimed)) {
    return {
      severity: 'hard',
      impossible: false,
      tag: 'SAVE_HOUSE_BANK',
      reason: `Quỹ thưởng trang trí vượt mức đạt được (${nextDecorClaimed.toLocaleString('vi-VN')}/${nextSnap.decorBt.toLocaleString('vi-VN')} Fruit)`,
    };
  }
  const srvPullSeq = Number(serverHousePullState?.seq) || 0;
  if (baseSnap && srvPullSeq > 0 && nextSnap.housePullSeq > Math.max(srvPullSeq, baseSnap.housePullSeq || 0) + 2) {
    return {
      severity: 'hard',
      impossible: false,
      tag: 'SAVE_HOUSE_PULL',
      reason: `Lượt quay bản vẽ không khớp máy chủ (#${nextSnap.housePullSeq} > #${srvPullSeq})`,
    };
  }

  // 2. Chưa có bản gốc Cloud cùng mã tiệm (lần đầu liên kết HOẶC đổi mã fingerprint ghi đè)
  if (!baseSnap) {
    const grantedMoney = Math.max(0, Number(totalGrants.money) || 0);
    const grantedFruit = Math.max(0, Number(totalGrants.fruit) || 0);
    const wealthExGrants = nextSnap.totalWealth - grantedMoney;
    const fruitExGrants = nextSnap.fruitTotalWealth - grantedFruit;
    if (nextSnap.day === 1 && wealthExGrants > 120_000_000) {
      return {
        severity: 'hard',
        impossible: false,
        tag: 'SAVE_INIT_D1',
        reason: `Ngày 1 tài sản quá cao (${Math.round(wealthExGrants).toLocaleString('vi-VN')}đ)`,
      };
    }
    if (nextSnap.day <= 3 && wealthExGrants > 300_000_000) {
      return {
        severity: 'hard',
        impossible: false,
        tag: 'SAVE_INIT_D3',
        reason: `Ngày ${nextSnap.day} tài sản quá cao (${Math.round(wealthExGrants).toLocaleString('vi-VN')}đ)`,
      };
    }
    if (nextSnap.day <= 7 && wealthExGrants > 700_000_000) {
      return {
        severity: 'hard',
        impossible: false,
        tag: 'SAVE_INIT_D7',
        reason: `Ngày ${nextSnap.day} tài sản quá cao (${Math.round(wealthExGrants).toLocaleString('vi-VN')}đ)`,
      };
    }
    if (nextSnap.day <= 3 && fruitExGrants > 30_000) {
      return {
        severity: 'hard',
        impossible: false,
        tag: 'SAVE_INIT_FR3',
        reason: `Ngày ${nextSnap.day} Vé Fruit quá cao (+${fruitExGrants.toLocaleString('vi-VN')} Fruit)`,
      };
    }
    const perDayInit = LEVEL_MAX_DAILY_EARN[Math.max(1, Math.min(10, nextSnap.level))] || 80_000_000;
    const maxFirstLinkWealth = Math.max(400_000_000, nextSnap.day * perDayInit * 1.15 + 150_000_000);
    if (wealthExGrants > maxFirstLinkWealth) {
      return {
        severity: 'hard',
        impossible: false,
        tag: 'SAVE_INIT_HI',
        reason: `Ngày ${nextSnap.day} · Cấp ${nextSnap.level} tài sản vượt ngưỡng (${Math.round(wealthExGrants).toLocaleString('vi-VN')}đ)`,
      };
    }
    const maxFirstLinkFruit = Math.max(40_000, nextSnap.day * 2_500);
    if (fruitExGrants > maxFirstLinkFruit) {
      return {
        severity: 'hard',
        impossible: false,
        tag: 'SAVE_INIT_FR',
        reason: `Ngày ${nextSnap.day} Vé Fruit vượt ngưỡng (+${fruitExGrants.toLocaleString('vi-VN')} Fruit)`,
      };
    }
    if (prevOtherFpSnap) {
      const fpWealthJump =
        nextSnap.totalWealth - prevOtherFpSnap.totalWealth - grantedMoney;
      const fpFruitJump =
        nextSnap.fruitTotalWealth - prevOtherFpSnap.fruitTotalWealth - grantedFruit;
      const allowedFpJump = Math.max(300_000_000, Math.max(0, prevOtherFpSnap.totalWealth) * 1.5);
      if (fpWealthJump > allowedFpJump) {
        return {
          severity: 'hard',
          impossible: false,
          tag: 'SAVE_FP_SWAP',
          reason: `Đổi mã tiệm kèm tài sản tăng đột biến (+${Math.round(fpWealthJump).toLocaleString('vi-VN')}đ)`,
        };
      }
      if (fpFruitJump > 30_000) {
        return {
          severity: 'hard',
          impossible: false,
          tag: 'SAVE_FP_SWAP_FR',
          reason: `Đổi mã tiệm kèm Vé Fruit tăng đột biến (+${Math.round(fpFruitJump).toLocaleString('vi-VN')} Fruit)`,
        };
      }
    }
    return null;
  }

  // 3. Kiểm toán chênh lệch (Baseline -> Latest) chống hack tiền / bỏ ngân hàng / tiêu hết rồi lưu
  const dayDelta = Math.max(0, nextSnap.day - baseSnap.day);
  const safeDt = Math.max(1, Number(dtSec) || 1);
  const unackedMoney = Math.max(0, Number(unackedGrants.money) || 0);
  const unackedFruit = Math.max(0, Number(unackedGrants.fruit) || 0);

  const capLevel =
    dayDelta === 0
      ? Math.max(1, Math.min(10, baseSnap.level))
      : Math.max(1, Math.min(10, Math.max(baseSnap.level, Math.min(nextSnap.level, baseSnap.level + dayDelta))));
  const perDayCap = LEVEL_MAX_DAILY_EARN[capLevel] || 50_000_000;
  const interestAllowance =
    dayDelta >= 10 ? Math.round(baseSnap.bankDeposits * 0.25) : Math.round(baseSnap.bankDeposits * 0.05);

  const decorMoneyDrop = Math.max(0, (baseSnap.decorMoneyPaid || 0) - (nextSnap.decorMoneyPaid || 0));
  const decorCouponDrop = Math.max(0, (baseSnap.decorCouponPaid || 0) - (nextSnap.decorCouponPaid || 0));

  const cashDelta = nextSnap.cash - baseSnap.cash;
  const wealthDelta = nextSnap.totalWealth - baseSnap.totalWealth + decorMoneyDrop;
  const bankDelta = nextSnap.bankDeposits - baseSnap.bankDeposits;
  const assetDelta = nextSnap.shopAssetValue - baseSnap.shopAssetValue;
  const debtDropped = Math.max(0, baseSnap.bankDebt - nextSnap.bankDebt);
  const fruitBalanceDelta = nextSnap.fruitBalance - baseSnap.fruitBalance;
  const fruitWealthDelta = nextSnap.fruitTotalWealth - baseSnap.fruitTotalWealth + decorCouponDrop;

  const buildWealthDeltaParts = () => {
    const parts = [];
    if (Math.abs(cashDelta) >= 10_000_000) {
      parts.push(`tiền mặt ${cashDelta >= 0 ? '+' : ''}${Math.round(cashDelta).toLocaleString('vi-VN')}đ`);
    }
    if (Math.abs(bankDelta) >= 10_000_000) {
      parts.push(`gửi NH ${bankDelta >= 0 ? '+' : ''}${Math.round(bankDelta).toLocaleString('vi-VN')}đ`);
    }
    if (Math.abs(assetDelta) >= 10_000_000) {
      parts.push(`tài sản ${assetDelta >= 0 ? '+' : ''}${Math.round(assetDelta).toLocaleString('vi-VN')}đ`);
    }
    if (debtDropped >= 10_000_000) {
      parts.push(`giảm nợ -${Math.round(debtDropped).toLocaleString('vi-VN')}đ`);
    }
    if (decorMoneyDrop >= 5_000_000) {
      parts.push(`hạ nội thất -${Math.round(decorMoneyDrop).toLocaleString('vi-VN')}đ`);
    }
    return parts.length > 0 ? ` (${parts.join(', ')})` : '';
  };

  // 3A. Chống tua ngày (Speedhack)
  const extremeDayLimit = Math.max(40, Math.ceil(safeDt / 2) + 25);
  const fastDayLimit = Math.max(10, Math.ceil(safeDt / 15) + 6);
  const hasSignificantGainDuringJump =
    wealthDelta > unackedMoney + interestAllowance + perDayCap * 3 + 80_000_000 ||
    fruitWealthDelta > unackedFruit + 15_000;
  if (dayDelta > extremeDayLimit || (dayDelta > fastDayLimit && dayDelta >= 15 && hasSignificantGainDuringJump)) {
    const gainNote =
      wealthDelta > 50_000_000
        ? ` (+${Math.round(wealthDelta).toLocaleString('vi-VN')}đ)`
        : fruitWealthDelta > 5_000
          ? ` (+${fruitWealthDelta.toLocaleString('vi-VN')} Fruit)`
          : '';
    return {
      severity: 'hard',
      impossible: false,
      tag: 'SAVE_DAY_JUMP',
      reason: `Tua nhanh +${dayDelta} ngày (Ngày ${baseSnap.day}→${nextSnap.day}) trong ${Math.round(safeDt)}s${gainNote}`,
    };
  }

  // 3B. Kiểm toán Tổng tài sản ròng
  if (dayDelta === 0) {
    const allowedZeroDay = unackedMoney + perDayCap * 1.5 + 65_000_000;
    if (wealthDelta > allowedZeroDay) {
      return {
        severity:
          wealthDelta > allowedZeroDay * 1.5 ||
          bankDelta > 70_000_000 ||
          assetDelta > 70_000_000 ||
          debtDropped > 70_000_000 ||
          decorMoneyDrop > 10_000_000
            ? 'hard'
            : 'soft',
        impossible: false,
        tag: 'SAVE_WEALTH_D0',
        reason: `Tài sản tăng quá nhanh trong Ngày ${nextSnap.day} (+${Math.round(wealthDelta).toLocaleString('vi-VN')}đ)${buildWealthDeltaParts()}`,
      };
    }
  } else {
    const allowedWealthGain = unackedMoney + perDayCap * (dayDelta + 1.5) + interestAllowance + 75_000_000;
    if (wealthDelta > allowedWealthGain) {
      return {
        severity: wealthDelta > allowedWealthGain * 1.5 ? 'hard' : 'soft',
        impossible: false,
        tag: 'SAVE_WEALTH_DELTA',
        reason: `Tài sản tăng quá nhanh (+${Math.round(wealthDelta).toLocaleString('vi-VN')}đ qua ${dayDelta} ngày)${buildWealthDeltaParts()}`,
      };
    }
  }

  // 3C. Kiểm toán tổng Vé Fruit
  const allowedFruitGain = unackedFruit + 25_000 + Math.ceil(safeDt / 1800) * 3_000 + dayDelta * 500;
  if (fruitWealthDelta > allowedFruitGain) {
    const houseFruitDelta = (nextSnap.fruitTotalWealth - nextSnap.fruitBalance) - (baseSnap.fruitTotalWealth - baseSnap.fruitBalance);
    const fruitParts = [];
    if (fruitBalanceDelta !== 0) fruitParts.push(`số dư ${fruitBalanceDelta >= 0 ? '+' : ''}${fruitBalanceDelta.toLocaleString('vi-VN')}`);
    if (houseFruitDelta !== 0) fruitParts.push(`chi nhà/sân ${houseFruitDelta >= 0 ? '+' : ''}${houseFruitDelta.toLocaleString('vi-VN')}`);
    if (decorCouponDrop > 0) fruitParts.push(`hạ vé nội thất -${decorCouponDrop.toLocaleString('vi-VN')}`);
    const fruitDetail = fruitParts.length > 0 ? ` (${fruitParts.join(', ')})` : '';
    return {
      severity: fruitWealthDelta > allowedFruitGain + 10_000 ? 'hard' : 'soft',
      impossible: false,
      tag: 'SAVE_FRUIT_DELTA',
      reason: `Vé Fruit tăng bất thường (+${fruitWealthDelta.toLocaleString('vi-VN')} Fruit)${fruitDetail}`,
    };
  }

  // 3D. Chống phát lại (replay) bản lưu cũ chưa trừ tiền/Vé Fruit sau khi máy chủ đã trừ giao dịch Hội
  const pendGuildFruit = Math.max(0, Math.floor(Number(pendingGuildSpend?.fruit) || 0));
  if (pendGuildFruit > 0) {
    const hrwDailyDelta =
      nextSnap.hrwDay && nextSnap.hrwDay === baseSnap.hrwDay
        ? Math.max(0, (nextSnap.hrwToday || 0) - (baseSnap.hrwToday || 0))
        : Math.max(0, nextSnap.hrwToday || 0);
    const hrwTotalDelta = Math.max(0, (nextSnap.hrwTotal || 0) - (baseSnap.hrwTotal || 0));
    const hrwDelta = Math.max(hrwDailyDelta, Math.min(8000, hrwTotalDelta));
    const ccpDelta =
      nextSnap.ccpRealDay && nextSnap.ccpRealDay === baseSnap.ccpRealDay
        ? Math.max(0, (nextSnap.ccpRealToday || 0) - (baseSnap.ccpRealToday || 0))
        : Math.max(0, nextSnap.ccpRealToday || 0);
    const decorDelta = Math.max(
      0,
      (nextSnap.decorBp || 0) + (nextSnap.decorBank || 0) - ((baseSnap.decorBp || 0) + (baseSnap.decorBank || 0)),
    );
    const legitFruitCap = unackedFruit + hrwDelta + ccpDelta + decorDelta + dayDelta * 250;
    if (fruitWealthDelta > legitFruitCap && fruitWealthDelta >= Math.min(pendGuildFruit, 10)) {
      return {
        severity: 'hard',
        impossible: true,
        tag: 'SAVE_GUILD_SPEND_REPLAY',
        reason: `Bản lưu chưa phản ánh khoản chi Hội (-${pendGuildFruit.toLocaleString('vi-VN')} Vé Fruit). Đang đồng bộ lại bản chuẩn từ Đám mây.`,
      };
    }
  }
  const pendGuildMoney = Math.max(0, Math.round(Number(pendingGuildSpend?.money) || 0));
  if (pendGuildMoney > 0 && dayDelta === 0) {
    const legitMoneyCap = unackedMoney + 8_000_000;
    if (wealthDelta > legitMoneyCap && wealthDelta >= Math.floor(pendGuildMoney * 0.5)) {
      return {
        severity: 'hard',
        impossible: true,
        tag: 'SAVE_GUILD_SPEND_REPLAY',
        reason: `Bản lưu chưa phản ánh khoản phí lập Hội (-${pendGuildMoney.toLocaleString('vi-VN')}đ). Đang đồng bộ lại bản chuẩn từ Đám mây.`,
      };
    }
  }

  return null;
}

async function handleSaveCommit(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'ACCOUNT_BANNED', error: 'Tài khoản đã bị khóa.' }, 403);
  }

  const fingerprint = String(body.fingerprint || '').trim();
  const saveCode = typeof body.saveCode === 'string' ? body.saveCode.trim() : '';
  const forceOverwrite = !!body.forceOverwrite;
  const clientRev = Math.max(0, Math.floor(Number(body.revision) || 0));
  const writerId = typeof body.writerId === 'string' ? body.writerId.trim().slice(0, 80) : '';
  const isHandoff = Boolean(body.isHandoff);

  // Chặn thiết bị cũ đã bị thay phiên ghi đè lên Đám mây (kiểm tra tức thì qua Durable Object)
  if (env.PLAY_SESSION) {
    const writerCheck = await verifyPlayWriterWithDO(env, user.uid, writerId, isHandoff);
    if (writerCheck && writerCheck.allowed === false) {
      return jsonResp(
        request,
        {
          ok: false,
          code: 'SESSION_REPLACED',
          error: 'Phiên chơi đã chuyển sang thiết bị khác.',
        },
        409,
      );
    }
  }

  if (!/^[a-zA-Z0-9_-]{3,120}$/.test(fingerprint)) {
    return jsonResp(request, { ok: false, code: 'BAD_REQUEST', error: 'Mã định danh tiệm không hợp lệ.' }, 400);
  }
  if (!saveCode || saveCode.length < 10 || saveCode.length > 900000) {
    return jsonResp(request, { ok: false, code: 'BAD_REQUEST', error: 'Dữ liệu bản lưu không hợp lệ.' }, 400);
  }

  // Giải mã thật saveCode trên máy chủ (không tin số liệu tóm tắt client gửi lên)
  const incomingState = await decodeSaveCodeServer(saveCode);
  const nextSnap = extractSaveAuditSnapshot(incomingState);
  if (!incomingState || !nextSnap) {
    return jsonResp(request, { ok: false, code: 'BAD_SAVE_CODE', error: 'Không thể đọc cấu trúc bản lưu.' }, 400);
  }
  if (nextSnap.ownerUid && nextSnap.ownerUid !== user.uid) {
    return jsonResp(
      request,
      { ok: false, code: 'CROSS_ACCOUNT', error: 'Bản lưu này thuộc sở hữu của một tài khoản khác.' },
      403,
    );
  }

  const [existingCloud, claimedOwnerRaw, grantsRaw, housePullStateRaw] = await Promise.all([
    readAccountDocServer(env, user.uid).catch(() => null),
    rtdbGet(env, `refCodes/FP_OWN_${fingerprint}`).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/acGrants`).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/housePullState`).catch(() => null),
  ]);

  const claimedOwner = typeof claimedOwnerRaw === 'string' ? claimedOwnerRaw.trim() : '';
  if (claimedOwner && claimedOwner !== user.uid) {
    return jsonResp(
      request,
      { ok: false, code: 'CROSS_ACCOUNT', error: 'Tiệm này đã được liên kết với tài khoản khác.' },
      403,
    );
  }

  const nowMs = Date.now();

  // Kiểm tra xung đột phiên bản / khác tiệm / lùi ngày giống client
  // Khóa phiên bản Admin (adminSyncRevision) & giao dịch trừ số dư Hội phía server (serverSpendRev):
  // không cho phép forceOverwrite hoặc isHandoff ghi đè bản lưu cũ lên Cloud
  const existingServerSpendRev = Math.max(0, Math.floor(Number(existingCloud?.serverSpendRev) || 0));
  const existingPendingSpendMoney = Math.max(0, Math.round(Number(existingCloud?.pendingServerSpendMoney) || 0));
  const existingPendingSpendFruit = Math.max(0, Math.floor(Number(existingCloud?.pendingServerSpendFruit) || 0));
  if (existingCloud) {
    const cloudRev = Math.max(0, Math.floor(Number(existingCloud.revision) || 0));
    const adminSyncRev = Math.max(0, Math.floor(Number(existingCloud.adminSyncRevision) || 0));
    const blockedByAdminSync = adminSyncRev > 0 && clientRev < adminSyncRev;
    const sameFp = existingCloud.fingerprint === fingerprint;
    const blockedByServerSpend =
      !user.isAdmin &&
      existingServerSpendRev > 0 &&
      (clientRev < existingServerSpendRev ||
        (!sameFp && (existingPendingSpendMoney > 0 || existingPendingSpendFruit > 0)));
    const dayRolledBack = sameFp && existingCloud.day > nextSnap.day + 1;
    const normalConflict =
      !forceOverwrite && (!sameFp || dayRolledBack || (cloudRev > 0 && clientRev < cloudRev));
    if (blockedByAdminSync || blockedByServerSpend || normalConflict) {
      return jsonResp(
        request,
        {
          ok: false,
          code: 'CLOUD_CONFLICT',
          ...(blockedByAdminSync ? { adminSync: true } : blockedByServerSpend ? { serverSpendSync: true } : {}),
          error: blockedByAdminSync
            ? 'Ban Quản Trị vừa cập nhật bản lưu mới trên Đám mây. Đang đồng bộ về máy.'
            : blockedByServerSpend
              ? 'Số dư Đám mây vừa được cập nhật sau giao dịch Hội. Đang đồng bộ bản chuẩn về máy.'
              : 'Phát hiện phiên bản mới hơn trên Đám mây.',
          cloud: {
            ownerUid: existingCloud.ownerUid,
            fingerprint: existingCloud.fingerprint,
            shopName: existingCloud.shopName,
            day: existingCloud.day,
            money: existingCloud.money,
            level: existingCloud.level,
            saveCode: existingCloud.saveCode,
            revision: existingCloud.revision,
            adminSyncRevision: adminSyncRev,
            serverSpendRev: existingServerSpendRev,
            savedAt: existingCloud.savedAt,
            createdAt: existingCloud.createdAt,
            updatedAt: existingCloud.updatedAt,
            updatedAtMs: existingCloud.updatedAt,
          },
        },
        409,
      );
    }
  }

  const totalGrants = {
    money: Math.max(0, Number(grantsRaw?.money) || 0),
    fruit: Math.max(0, Number(grantsRaw?.fruit) || 0),
  };
  const unackedGrants = {
    money: Math.max(0, totalGrants.money - (Number(grantsRaw?.ackedMoney) || 0)),
    fruit: Math.max(0, totalGrants.fruit - (Number(grantsRaw?.ackedFruit) || 0)),
  };

  // Kiểm toán chống hack phía máy chủ (bỏ qua cho Admin)
  const auditMode = resolveSaveAuditMode(env);
  let shadowFlagged = false;
  let prevCloudState = null;
  if (!user.isAdmin) {
    let baseSnap = null;
    let prevOtherFpSnap = null;
    let dtSec = 60;
    if (existingCloud && existingCloud.saveCode) {
      prevCloudState = await decodeSaveCodeServer(existingCloud.saveCode);
      const prevSnap = extractSaveAuditSnapshot(prevCloudState);
      const prevAt = Number(existingCloud.updatedAt || existingCloud.savedAt) || 0;
      if (prevAt > 0 && nowMs > prevAt) {
        dtSec = Math.max(1, (nowMs - prevAt) / 1000);
      }
      if (existingCloud.fingerprint === fingerprint) {
        baseSnap = prevSnap;
      } else {
        prevOtherFpSnap = prevSnap;
      }
    }

    const violation = auditSaveCommit(
      baseSnap,
      nextSnap,
      dtSec,
      unackedGrants,
      totalGrants,
      prevOtherFpSnap,
      housePullStateRaw,
      { money: existingPendingSpendMoney, fruit: existingPendingSpendFruit },
    );
    if (violation) {
      const shouldBlock = auditMode === 'enforce' || Boolean(violation.impossible);
      const repShop = nextSnap.shopName || String(body.shopName || 'Tiệm Trái Cây').trim().slice(0, 28);
      runBg(
        ctx,
        writeServerSecurityReport(env, {
          uid: user.uid,
          shopName: repShop,
          money: Math.round(
            nextSnap.cash +
              (Number.isFinite(nextSnap.rawBankDeposits)
                ? Math.min(1e15, Math.max(0, nextSnap.rawBankDeposits))
                : nextSnap.bankDeposits),
          ),
          day: nextSnap.day,
          level: nextSnap.level,
          reason: shouldBlock ? `[Save Audit] ${violation.reason}` : `[Theo dõi] ${violation.reason}`,
          reporterShop: shouldBlock ? 'Worker Save Audit' : 'Worker Save Shadow',
          tag: violation.tag,
        }),
      );
      if (shouldBlock) {
        return jsonResp(
          request,
          {
            ok: false,
            code: 'SAVE_REJECTED',
            severity: violation.severity,
            impossible: Boolean(violation.impossible),
            reason: violation.reason,
            error: violation.reason,
            cloudSaveCode: existingCloud?.saveCode || '',
            cloudRevision: existingCloud?.revision || 0,
            cloudSavedAt: existingCloud?.savedAt || 0,
          },
          422,
        );
      }
      shadowFlagged = true;
    }
  }

  const cloudRev = Math.max(0, Math.floor(Number(existingCloud?.revision) || 0));
  const nextRevision = Math.max(clientRev, cloudRev) + 1;
  const shopName =
    (nextSnap.shopName || String(body.shopName || 'Tiệm Trái Cây').trim()).slice(0, 80) || 'Tiệm Trái Cây';
  const day = Math.max(1, Math.min(100000, Math.floor(nextSnap.day)));
  const money = Math.max(-1000000000, Math.min(1000000000000, Math.round(nextSnap.cash)));
  const level = Math.max(1, Math.min(1000, Math.floor(nextSnap.level)));

  await writeAccountDocServer(
    env,
    user.uid,
    {
      fingerprint,
      shopName,
      day,
      money,
      level,
      saveCode,
      revision: nextRevision,
      adminSyncRevision: Math.max(0, Math.floor(Number(existingCloud?.adminSyncRevision) || 0)),
      serverSpendRev: existingServerSpendRev,
      pendingServerSpendMoney: 0,
      pendingServerSpendFruit: 0,
      lastClawbackOpId: existingCloud?.lastClawbackOpId || '',
      savedAt: nowMs,
    },
    existingCloud?._createdAtRaw || '',
  );

  invalidateVisitProfileCache(user.uid, ctx);

  const prevSavedDay = Math.max(0, Math.floor(Number(existingCloud?.day) || 0));
  const prevSavedAt = Math.max(0, Math.floor(Number(existingCloud?.updatedAt || existingCloud?.savedAt) || 0));
  const guildDeltaDays = prevSavedDay > 0 ? Math.max(0, Math.min(GUILD_DAY_CAP_SRV, day - prevSavedDay)) : 0;
  const guildPrevState =
    existingCloud && existingCloud.fingerprint === fingerprint
      ? prevCloudState || (body.inGuild && existingCloud.saveCode ? await decodeSaveCodeServer(existingCloud.saveCode).catch(() => null) : null)
      : null;

  const guildSavePromise = body.inGuild
    ? recordGuildSaveProgressServer(
        env,
        user.uid,
        shopName,
        level,
        guildDeltaDays,
        incomingState,
        guildPrevState,
        nowMs,
        ctx,
        prevSavedAt,
      ).catch(() => null)
    : Promise.resolve(null);

  runBg(
    ctx,
    Promise.all([
      !claimedOwner ? rtdbPut(env, `refCodes/FP_OWN_${fingerprint}`, user.uid).catch(() => null) : Promise.resolve(),
      rtdbPatch(env, `referrals/${user.uid}`, { cloudSave: null, updatedAt: nowMs }).catch(() => null),
      unackedGrants.money > 0 || unackedGrants.fruit > 0
        ? ackServerGrants(env, user.uid, totalGrants.money, totalGrants.fruit)
        : Promise.resolve(),
      guildSavePromise,
    ]),
  );

  const guildSaveRes = body.inGuild
    ? await Promise.race([
        guildSavePromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 1200)),
      ])
    : null;
  const guildDelta =
    guildSaveRes && (guildSaveRes.ptsEarned > 0 || guildSaveRes.tasksCompletedNow > 0 || guildSaveRes.addDays > 0)
      ? {
          ptsEarned: Math.max(0, Math.floor(Number(guildSaveRes.ptsEarned) || 0)),
          tasksCompletedNow: Math.max(0, Math.floor(Number(guildSaveRes.tasksCompletedNow) || 0)),
          addDays: Math.max(0, Math.floor(Number(guildSaveRes.addDays) || 0)),
          completedLabels: Array.isArray(guildSaveRes.completedLabels) ? guildSaveRes.completedLabels.slice(0, 6) : [],
        }
      : null;

  return jsonResp(request, {
    ok: true,
    audited: true,
    auditMode,
    ...(shadowFlagged ? { shadowFlagged: true } : {}),
    revision: nextRevision,
    savedAt: nowMs,
    day,
    money,
    level,
    shopName,
    ...(guildDelta ? { guildDelta } : {}),
  });
}

// ============================================================================
// 0.45 HOUSE BLUEPRINT PULL APIs (/api/house/state & /api/house/pull)
// ============================================================================

async function handleHouseState(request, env, user) {
  const url = new URL(request.url);
  const afterSeq = Math.max(0, Math.floor(Number(url.searchParams.get('after')) || 0));
  const todayVn = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  const st = await rtdbGet(env, `referrals/${user.uid}/housePullState`).catch(() => null);
  const srvSeq = Math.max(0, Math.floor(Number(st?.seq) || 0));
  const freeUsedToday = st?.freePullDay === todayVn;
  const history = Array.isArray(st?.history) ? st.history : [];
  const pending = history.filter((item) => item && Number(item.seq) > afterSeq);
  return jsonResp(request, {
    ok: true,
    seq: srvSeq,
    freeUsedToday,
    pending,
  });
}

async function handleHousePull(request, env, user) {
  const [banned, body, st] = await Promise.all([
    isUidBannedServer(env, user.uid),
    request.json().catch(() => ({})),
    rtdbGet(env, `referrals/${user.uid}/housePullState`).catch(() => null),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'ACCOUNT_BANNED', error: 'Tài khoản đã bị khóa.' }, 403);
  }
  const opId = String(body.operationId || '').trim().slice(0, 80);
  const theme = Math.max(0, Math.min(99, Math.floor(Number(body.theme) || 0)));
  const count = Number(body.count) === 10 ? 10 : 1;
  const free = Boolean(body.free) && count === 1;
  const clientHs = Math.max(0, Math.min(100000, Math.floor(Number(body.clientHs) || 0)));
  const todayVn = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);

  if (opId && st?.lastOpId === opId && st?.lastPull) {
    return jsonResp(request, { ok: true, ...st.lastPull });
  }
  if (free && st?.freePullDay === todayVn) {
    return jsonResp(
      request,
      { ok: false, code: 'FREE_PULL_USED', error: 'Hôm nay bạn đã dùng lượt rút bản vẽ miễn phí rồi.' },
      400,
    );
  }

  const srvSeq = Math.max(0, Math.floor(Number(st?.seq) || 0));
  const nextSeq = (srvSeq > 0 ? srvSeq : clientHs) + 1;
  const randBuf = new Uint32Array(1);
  crypto.getRandomValues(randBuf);
  const seed = (randBuf[0] % 2147483640) + 1;

  const pullEntry = {
    seq: nextSeq,
    theme,
    count,
    free,
    seed,
  };
  const prevHistory = Array.isArray(st?.history) ? st.history : [];
  const nextHistory = [...prevHistory.filter((item) => item && Number(item.seq) > 0), pullEntry].slice(-15);
  const nextState = {
    seq: nextSeq,
    freePullDay: free ? todayVn : String(st?.freePullDay || ''),
    lastOpId: opId,
    lastPull: pullEntry,
    history: nextHistory,
    updatedAt: Date.now(),
  };
  await rtdbPut(env, `referrals/${user.uid}/housePullState`, nextState);
  return jsonResp(request, { ok: true, ...pullEntry });
}

// ============================================================================
// 0.5 VISIT SHOP & HOUSE APIs (/api/visit/*)
// ============================================================================

const VISIT_UID_RE = /^[a-zA-Z0-9_-]{3,128}$/;
const VISIT_HEX_RE = /^#[0-9a-fA-F]{3,8}$/;
const VISIT_ID_RE = /^[a-zA-Z0-9_~.-]{1,48}$/;

function invalidateVisitProfileCache(uid, ctx = null) {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid) return;
  _visitProfileCache.delete(cleanUid);
  edgeCacheDelete(`visit_prof_v2_${cleanUid}`, ctx);
}

function sanitizeShortToken(val, fallback = '', maxLen = 32) {
  if (typeof val !== 'string') return fallback;
  const s = val.trim().slice(0, maxLen);
  return VISIT_ID_RE.test(s) ? s : fallback;
}

function sanitizeHexColor(val, fallback = '') {
  if (typeof val !== 'string') return fallback;
  const s = val.trim();
  return VISIT_HEX_RE.test(s) ? s : fallback;
}

function sanitizeVisitWardrobe(rawWardrobe, ownerKey) {
  if (!rawWardrobe || typeof rawWardrobe !== 'object') return null;
  const key = ownerKey === 'chi' ? 'chi' : 'anh';
  const w = rawWardrobe[key];
  if (!w || typeof w !== 'object') return null;
  const out = {};
  const strFields = [
    'presetId',
    'hair',
    'top',
    'hdTopStyle',
    'bottom',
    'hat',
    'hdHat',
    'hdFace',
    'hdExtra',
    'shoes',
  ];
  const colorFields = [
    'skin',
    'hairColor',
    'topColor',
    'topSubColor',
    'bottomColor',
    'hatColor',
    'hdHatColor',
    'hdFaceColor',
    'hdExtraColor',
    'apronColor',
    'shoeColor',
  ];
  let hasAny = false;
  for (const f of strFields) {
    const v = sanitizeShortToken(w[f], '', 32);
    if (v) {
      out[f] = v;
      hasAny = true;
    }
  }
  for (const f of colorFields) {
    const v = sanitizeHexColor(w[f], '');
    if (v) {
      out[f] = v;
      hasAny = true;
    }
  }
  if (typeof w.apronOn === 'boolean') {
    out.apronOn = w.apronOn;
    hasAny = true;
  }
  return hasAny ? out : null;
}

function packVisitHouseRoom(homeDecor, fallbackTier = -1) {
  if (!homeDecor || typeof homeDecor !== 'object') return null;
  const clampInt = (v, min, max, def = 0) => {
    const n = Math.floor(Number(v));
    if (!Number.isFinite(n)) return def;
    return Math.max(min, Math.min(max, n));
  };

  let land = 0;
  let blocks = [];
  let r = { wall: 0, wallpat: 0, floor: 0 };
  let cp = {};
  let cpz = null;
  let e = {};
  let rt = {};
  let tier = clampInt(fallbackTier, -1, 99, -1);
  let rawItems = [];
  let night = false;

  if (homeDecor.v === 1 && Array.isArray(homeDecor.blocks)) {
    land = clampInt(homeDecor.land, 0, 8, 0);
    blocks = homeDecor.blocks
      .slice(0, 32)
      .map((b) =>
        Array.isArray(b)
          ? [
              clampInt(b[0], 0, 32, 0),
              clampInt(b[1], 0, 32, 0),
              clampInt(b[2], 1, 32, 4),
              clampInt(b[3], 1, 32, 4),
            ]
          : null,
      )
      .filter(Boolean);
    if (homeDecor.r && typeof homeDecor.r === 'object') {
      r = {
        wall: clampInt(homeDecor.r.wall, 0, 99, 0),
        wallpat: clampInt(homeDecor.r.wallpat, 0, 99, 0),
        floor: clampInt(homeDecor.r.floor, 0, 99, 0),
      };
    }
    if (homeDecor.cpz && typeof homeDecor.cpz === 'object') {
      cpz = {};
      let count = 0;
      for (const [k, arr] of Object.entries(homeDecor.cpz)) {
        if (count >= 64) break;
        if (!/^\d{1,3},\d{1,3},\d{1,3}$/.test(k) || !Array.isArray(arr)) continue;
        const cells = arr
          .filter((c) => typeof c === 'string' && /^\d{1,2},\d{1,2}$/.test(c))
          .slice(0, 400);
        if (cells.length) {
          cpz[k] = cells;
          count++;
        }
      }
    } else if (homeDecor.cp && typeof homeDecor.cp === 'object') {
      let count = 0;
      for (const [k, v] of Object.entries(homeDecor.cp)) {
        if (count >= 400) break;
        if (!/^\d{1,2},\d{1,2}$/.test(k) || !Array.isArray(v)) continue;
        cp[k] = [clampInt(v[0], 0, 99, 0), clampInt(v[1], 0, 99, 0), clampInt(v[2], 0, 99, 0)];
        count++;
      }
    }
    if (homeDecor.e && typeof homeDecor.e === 'object') {
      let count = 0;
      for (const [k, v] of Object.entries(homeDecor.e)) {
        if (count >= 600) break;
        if (!/^[a-zA-Z0-9_,:-]{1,20}$/.test(k)) continue;
        if (typeof v === 'string') {
          const cleanV = sanitizeShortToken(v, '', 24);
          if (cleanV) {
            e[k] = cleanV;
            count++;
          }
        } else if (typeof v === 'number' && Number.isFinite(v)) {
          e[k] = clampInt(v, 0, 20, 0);
          count++;
        }
      }
    }
    if (homeDecor.rt && typeof homeDecor.rt === 'object') {
      let count = 0;
      for (const [k, v] of Object.entries(homeDecor.rt)) {
        if (count >= 32) break;
        if (!/^[a-zA-Z0-9_,:-]{1,20}$/.test(k)) continue;
        const cleanRt = sanitizeShortToken(String(v || ''), '', 24);
        if (cleanRt) {
          rt[k] = cleanRt;
          count++;
        }
      }
    }
    if (homeDecor.tier !== undefined && homeDecor.tier !== null) {
      tier = clampInt(homeDecor.tier, -1, 99, tier);
    }
    if (Array.isArray(homeDecor.items)) {
      rawItems = homeDecor.items;
    }
    night = Boolean(homeDecor.night);
  } else {
    const fl = Array.isArray(homeDecor.floors) ? homeDecor.floors[0] : null;
    if (!fl || typeof fl !== 'object') return null;
    const lvSizes = [6, 8, 10, 12, 14, 16];
    const fLv = clampInt(homeDecor.f?.level, 0, lvSizes.length - 1, 0);
    const defSize = lvSizes[fLv] || 6;
    const plot = homeDecor.plot && typeof homeDecor.plot === 'object' ? homeDecor.plot : null;
    land = clampInt(plot?.land, 0, 8, 0);
    const rawBlocks = Array.isArray(plot?.blocks) && plot.blocks.length
      ? plot.blocks
      : [{ x: 0, y: 0, w: defSize, h: defSize }];
    blocks = rawBlocks
      .slice(0, 32)
      .map((b) =>
        b && typeof b === 'object'
          ? [
              clampInt(b.x, 0, 32, 0),
              clampInt(b.y, 0, 32, 0),
              clampInt(b.w, 1, 32, defSize),
              clampInt(b.h, 1, 32, defSize),
            ]
          : null,
      )
      .filter(Boolean);
    if (fl.r && typeof fl.r === 'object') {
      r = {
        wall: clampInt(fl.r.wall, 0, 99, 0),
        wallpat: clampInt(fl.r.wallpat, 0, 99, 0),
        floor: clampInt(fl.r.floor, 0, 99, 0),
      };
    }
    if (fl.cp && typeof fl.cp === 'object') {
      let count = 0;
      for (const [k, v] of Object.entries(fl.cp)) {
        if (count >= 400) break;
        if (!/^\d{1,2},\d{1,2}$/.test(k) || !Array.isArray(v)) continue;
        cp[k] = [clampInt(v[0], 0, 99, 0), clampInt(v[1], 0, 99, 0), clampInt(v[2], 0, 99, 0)];
        count++;
      }
    }
    const planE = fl.plan && typeof fl.plan === 'object' && fl.plan.e && typeof fl.plan.e === 'object' ? fl.plan.e : null;
    if (planE) {
      let count = 0;
      for (const [k, v] of Object.entries(planE)) {
        if (count >= 600) break;
        if (!/^[a-zA-Z0-9_,:-]{1,20}$/.test(k)) continue;
        if (typeof v === 'string') {
          const cleanV = sanitizeShortToken(v, '', 24);
          if (cleanV) {
            e[k] = cleanV;
            count++;
          }
        } else if (typeof v === 'number' && Number.isFinite(v)) {
          e[k] = clampInt(v, 0, 20, 0);
          count++;
        }
      }
    }
    if (fl.rt && typeof fl.rt === 'object') {
      let count = 0;
      for (const [k, v] of Object.entries(fl.rt)) {
        if (count >= 32) break;
        if (!/^[a-zA-Z0-9_,:-]{1,20}$/.test(k)) continue;
        const cleanRt = sanitizeShortToken(String(v || ''), '', 24);
        if (cleanRt) {
          rt[k] = cleanRt;
          count++;
        }
      }
    }
    if (homeDecor.f && homeDecor.f.tier !== undefined && homeDecor.f.tier !== null) {
      tier = clampInt(homeDecor.f.tier, -1, 99, tier);
    }
    if (Array.isArray(fl.items)) {
      rawItems = fl.items;
    }
    night = Boolean(homeDecor.night);
  }

  if (!blocks.length) return null;

  const items = [];
  for (const it of rawItems) {
    if (items.length >= 80) break;
    if (Array.isArray(it)) {
      const id = sanitizeShortToken(String(it[0] || ''), '', 48);
      if (!id) continue;
      if (typeof it[1] === 'string' && (it[1] === 'WL' || it[1] === 'WR')) {
        const tuple = [
          id,
          it[1],
          clampInt(it[2], 0, 32, 0),
          clampInt(it[3], 0, 32, 0),
          clampInt(it[4], 0, 32, 0),
          clampInt(it[5], 0, 32, 0),
          clampInt(it[6], 0, 32, 0),
        ];
        if (it[7]) tuple.push(1);
        items.push(tuple);
      } else {
        items.push([
          id,
          clampInt(it[1], 0, 32, 0),
          clampInt(it[2], 0, 32, 0),
          clampInt(it[3], 0, 3, 0),
          clampInt(it[4], 0, 32, 0),
          clampInt(it[5], 0, 32, 0),
          clampInt(it[6], 0, 32, 0),
        ]);
      }
    } else if (it && typeof it === 'object') {
      const id = sanitizeShortToken(String(it.id || ''), '', 48);
      if (!id) continue;
      if (it.wall === 'L' || it.wall === 'R') {
        const tuple = [
          id,
          `W${it.wall}`,
          clampInt(it.slot, 0, 32, 0),
          clampInt(it.at, 0, 32, 0),
          clampInt(it.cw, 0, 32, 0),
          clampInt(it.fabric, 0, 32, 0),
          clampInt(it.wood, 0, 32, 0),
        ];
        if (it.ev) tuple.push(1);
        items.push(tuple);
      } else {
        items.push([
          id,
          clampInt(it.i, 0, 32, 0),
          clampInt(it.j, 0, 32, 0),
          clampInt(it.rot, 0, 3, 0),
          clampInt(it.cw, 0, 32, 0),
          clampInt(it.fabric, 0, 32, 0),
          clampInt(it.wood, 0, 32, 0),
        ]);
      }
    }
  }

  // Pack cp into cpz if cp is populated (saves bandwidth & matches HouseInterior.pack format)
  if (!cpz) {
    cpz = {};
    for (const [cellKey, vals] of Object.entries(cp)) {
      const ck = vals.join(',');
      if (!cpz[ck]) cpz[ck] = [];
      cpz[ck].push(cellKey);
    }
  }

  return {
    v: 1,
    land,
    blocks,
    r,
    cpz,
    e,
    rt,
    tier,
    items,
    night,
  };
}

function sanitizeVisitHouseDecor(homeDecor, fallbackTier = 0) {
  if (!homeDecor || typeof homeDecor !== 'object' || !Array.isArray(homeDecor.floors) || !homeDecor.floors.length) {
    return null;
  }
  const clampInt = (v, min, max, def = 0) => {
    const n = Math.floor(Number(v));
    if (!Number.isFinite(n)) return def;
    return Math.max(min, Math.min(max, n));
  };
  const clampNum = (v, min, max, def = 0) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return def;
    return Math.max(min, Math.min(max, n));
  };
  const sanitizeEdgeMap = (rawE) => {
    const out = {};
    if (!rawE || typeof rawE !== 'object') return out;
    let count = 0;
    for (const [k, v] of Object.entries(rawE)) {
      if (count >= 800) break;
      if (!/^[a-zA-Z0-9_,:-]{1,24}$/.test(k)) continue;
      if (typeof v === 'string') {
        const cleanV = sanitizeShortToken(v, '', 24);
        if (cleanV) {
          out[k] = cleanV;
          count++;
        }
      } else if (typeof v === 'number' && Number.isFinite(v)) {
        out[k] = clampInt(v, 0, 20, 0);
        count++;
      }
    }
    return out;
  };
  const sanitizeFloorItems = (rawItems) => {
    const out = [];
    if (!Array.isArray(rawItems)) return out;
    for (const it of rawItems) {
      if (out.length >= 400) break;
      if (!it || typeof it !== 'object' || Array.isArray(it)) continue;
      const id = sanitizeShortToken(String(it.id || ''), '', 64);
      if (!id) continue;
      const item = { id };
      if (it.wall === 'L' || it.wall === 'R') {
        item.wall = it.wall;
        item.slot = clampInt(it.slot, 0, 64, 0);
        item.at = clampInt(it.at, 0, 64, 0);
        if (it.ev) item.ev = 1;
      } else {
        item.i = clampInt(it.i, 0, 64, 0);
        item.j = clampInt(it.j, 0, 64, 0);
        if (it.rot != null) item.rot = clampInt(it.rot, 0, 3, 0);
      }
      if (it.cw != null) item.cw = clampInt(it.cw, 0, 64, 0);
      if (it.fabric != null) item.fabric = clampInt(it.fabric, 0, 64, 0);
      if (it.wood != null) item.wood = clampInt(it.wood, 0, 64, 0);
      if (typeof it.on === 'boolean') item.on = it.on;
      if (it.h != null) item.h = clampNum(it.h, -64, 64, 0);
      if (it.z != null) item.z = clampNum(it.z, -64, 64, 0);
      if (it.dx != null) item.dx = clampNum(it.dx, -64, 64, 0);
      if (it.dy != null) item.dy = clampNum(it.dy, -64, 64, 0);
      if (typeof it.flip === 'boolean') item.flip = it.flip;
      if (typeof it.s === 'string') {
        const sTok = sanitizeShortToken(it.s, '', 32);
        if (sTok) item.s = sTok;
      }
      out.push(item);
    }
    return out;
  };

  const floors = [];
  for (const fl of homeDecor.floors.slice(0, 6)) {
    if (!fl || typeof fl !== 'object') continue;
    const r = fl.r && typeof fl.r === 'object'
      ? {
          wall: clampInt(fl.r.wall, 0, 99, 0),
          wallpat: clampInt(fl.r.wallpat, 0, 99, 0),
          floor: clampInt(fl.r.floor, 0, 99, 0),
        }
      : { wall: 0, wallpat: 0, floor: 0 };
    const cp = {};
    if (fl.cp && typeof fl.cp === 'object') {
      let cCount = 0;
      for (const [k, v] of Object.entries(fl.cp)) {
        if (cCount >= 1600) break;
        if (!/^\d{1,2},\d{1,2}$/.test(k) || !Array.isArray(v)) continue;
        cp[k] = [clampInt(v[0], 0, 99, 0), clampInt(v[1], 0, 99, 0), clampInt(v[2], 0, 99, 0)];
        cCount++;
      }
    }
    const rt = {};
    if (fl.rt && typeof fl.rt === 'object') {
      let rtCount = 0;
      for (const [k, v] of Object.entries(fl.rt)) {
        if (rtCount >= 64) break;
        if (!/^[a-zA-Z0-9_,:-]{1,24}$/.test(k)) continue;
        const cleanRt = sanitizeShortToken(String(v || ''), '', 24);
        if (cleanRt) {
          rt[k] = cleanRt;
          rtCount++;
        }
      }
    }
    floors.push({
      ...(fl.on !== undefined ? { on: Boolean(fl.on) } : {}),
      r,
      cp,
      plan: { e: sanitizeEdgeMap(fl.plan && typeof fl.plan === 'object' ? fl.plan.e : null) },
      rt,
      items: sanitizeFloorItems(fl.items),
    });
  }
  if (!floors.length) return null;

  const lvSizes = [6, 8, 10, 12, 14, 16];
  const fLevel = clampInt(homeDecor.f?.level, 0, lvSizes.length - 1, 0);
  const defSize = lvSizes[fLevel] || 6;
  const rawBlocks =
    Array.isArray(homeDecor.plot?.blocks) && homeDecor.plot.blocks.length
      ? homeDecor.plot.blocks
      : [{ x: 0, y: 0, w: defSize, h: defSize }];
  const blocks = rawBlocks
    .slice(0, 48)
    .map((b) =>
      b && typeof b === 'object'
        ? {
            x: clampInt(b.x, 0, 64, 0),
            y: clampInt(b.y, 0, 64, 0),
            w: clampInt(b.w, 1, 64, defSize),
            h: clampInt(b.h, 1, 64, defSize),
          }
        : null,
    )
    .filter(Boolean);

  const fTier = clampInt(homeDecor.f?.tier ?? fallbackTier, 0, 99, clampInt(fallbackTier, 0, 99, 0));
  const fTpaint = {};
  if (homeDecor.f?.tpaint && typeof homeDecor.f.tpaint === 'object') {
    const cur = homeDecor.f.tpaint[fTier] || homeDecor.f.tpaint[String(fTier)];
    if (cur && typeof cur === 'object') {
      fTpaint[fTier] = {
        w: clampInt(cur.w, 0, 40, 0),
        a: clampInt(cur.a, 0, 40, 0),
        r: clampInt(cur.r, 0, 40, 0),
      };
    }
  }

  const cats = Array.isArray(homeDecor.cats)
    ? homeDecor.cats
        .slice(0, 24)
        .map((c) => (typeof c === 'string' ? sanitizeShortToken(c, '', 32) : ''))
        .filter(Boolean)
    : undefined;

  const out = {
    scr: 'house',
    night: Boolean(homeDecor.night),
    f: {
      tier: fTier,
      maxTier: fTier,
      level: fLevel,
      style: sanitizeShortToken(String(homeDecor.f?.style || 'pho'), 'pho', 20),
      paint: clampInt(homeDecor.f?.paint, 0, 40, 1),
      pattern: sanitizeShortToken(String(homeDecor.f?.pattern || 'plain'), 'plain', 20),
      trim: clampInt(homeDecor.f?.trim, 0, 40, 3),
      roof: clampInt(homeDecor.f?.roof, 0, 40, 0),
      door: clampInt(homeDecor.f?.door, 0, 40, 0),
      fence: sanitizeShortToken(String(homeDecor.f?.fence || 'picket'), 'picket', 20),
      tpaint: fTpaint,
    },
    plot: {
      land: clampInt(homeDecor.plot?.land, 0, 8, 0),
      blocks: blocks.length ? blocks : [{ x: 0, y: 0, w: defSize, h: defSize }],
    },
    floors,
  };
  if (cats && cats.length) out.cats = cats;
  if (typeof homeDecor.owner === 'boolean') out.owner = homeDecor.owner;
  if (homeDecor.yard && typeof homeDecor.yard === 'object') {
    const yItems = sanitizeFloorItems(homeDecor.yard.items);
    const yCells = {};
    if (homeDecor.yard.cells && typeof homeDecor.yard.cells === 'object') {
      let yCnt = 0;
      for (const [k, v] of Object.entries(homeDecor.yard.cells)) {
        if (yCnt >= 1600) break;
        if (!/^\d{1,2},\d{1,2}$/.test(k)) continue;
        if (typeof v === 'number' && Number.isFinite(v)) {
          yCells[k] = clampInt(v, 0, 40, 0);
          yCnt++;
        } else if (typeof v === 'string') {
          const cv = sanitizeShortToken(v, '', 24);
          if (cv) {
            yCells[k] = cv;
            yCnt++;
          }
        }
      }
    }
    out.yard = {
      ...(typeof homeDecor.yard.on === 'boolean' ? { on: homeDecor.yard.on } : {}),
      items: yItems,
      cells: yCells,
    };
  }
  return out;
}

function extractPublicVisitProfile(targetUid, accountDoc, state, lbEntry, decorEntry, creatorUid) {
  const safeState = state && typeof state === 'object' ? state : {};
  const shopName =
    String(safeState.meta?.shopName || accountDoc?.shopName || lbEntry?.shopName || decorEntry?.shopName || 'Tiệm Trái Cây')
      .trim()
      .slice(0, 60) || 'Tiệm Trái Cây';
  const day = Math.max(1, Math.min(100000, Math.floor(Number(safeState.day ?? accountDoc?.day ?? lbEntry?.day) || 1)));
  const level = Math.max(1, Math.min(1000, Math.floor(Number(safeState.level ?? accountDoc?.level ?? lbEntry?.level) || 1)));
  const reputation = Math.max(0, Math.min(100000000, Math.floor(Number(safeState.reputation) || 0)));
  const owner = safeState.meta?.owner === 'chi' ? 'chi' : 'anh';
  const wardrobe = sanitizeVisitWardrobe(safeState.meta?.wardrobe, owner);

  // Active Pet (only if unlocked & owned)
  let petId = '';
  const petsObj = safeState.pets;
  if (level >= 7 && petsObj && typeof petsObj === 'object' && typeof petsObj.active === 'string') {
    const ownedPets = Array.isArray(petsObj.owned) ? petsObj.owned : [];
    if (ownedPets.includes(petsObj.active)) {
      petId = sanitizeShortToken(petsObj.active, '', 24);
    }
  }

  // Owned equipment IDs only (strictly cosmetic/visual rendering)
  const equipment = [];
  if (safeState.equipment && typeof safeState.equipment === 'object') {
    for (const [eqId, eqObj] of Object.entries(safeState.equipment)) {
      if (equipment.length >= 64) break;
      if (eqObj && typeof eqObj === 'object' && eqObj.owned) {
        const cleanId = sanitizeShortToken(eqId, '', 36);
        if (cleanId) equipment.push(cleanId);
      }
    }
  }

  // Hired employees working at the shop (exclude Vựa / Xưởng off-site crew)
  const employees = [];
  const offSiteIds = new Set();
  if (Array.isArray(safeState.vua?.crew)) {
    for (const id of safeState.vua.crew) offSiteIds.add(String(id));
  }
  if (safeState.xuong && typeof safeState.xuong === 'object') {
    if (safeState.xuong.foremanId) offSiteIds.add(String(safeState.xuong.foremanId));
    if (Array.isArray(safeState.xuong.staff)) {
      for (const id of safeState.xuong.staff) offSiteIds.add(String(id));
    }
  }
  if (safeState.employees && typeof safeState.employees === 'object') {
    for (const [empId, empObj] of Object.entries(safeState.employees)) {
      if (employees.length >= 24) break;
      if (!empObj || typeof empObj !== 'object' || !empObj.hired || offSiteIds.has(empId)) continue;
      const cleanId = sanitizeShortToken(empId, '', 32);
      if (!cleanId) continue;
      employees.push({
        id: cleanId,
        station: sanitizeShortToken(String(empObj.station || ''), '', 24) || undefined,
        title: sanitizeShortToken(String(empObj.title || ''), '', 24) || undefined,
        branch: empObj.branch === 'branch2' ? 'branch2' : 'main',
      });
    }
  }

  // Stocked/visible fruit IDs so crates display real fruit
  const fruits = [];
  if (safeState.inventory && typeof safeState.inventory === 'object') {
    for (const [fid, qty] of Object.entries(safeState.inventory)) {
      if (fruits.length >= 20) break;
      if (Number(qty) > 0) {
        const cleanFid = sanitizeShortToken(fid, '', 32);
        if (cleanFid) fruits.push(cleanFid);
      }
    }
  }

  const activeBranch = safeState.branches?.active === 'branch2' ? 'branch2' : 'main';
  const branch2DistrictId =
    activeBranch === 'branch2'
      ? sanitizeShortToken(String(safeState.branches?.branch2?.districtId || ''), '', 32)
      : '';
  const premisesOwned = Boolean(
    safeState.econ?.premises?.owned &&
      (safeState.econ.premises.owned[activeBranch] || safeState.econ.premises.owned.main),
  );

  // House & Interior (strictly sanitized public display snapshot)
  const mh = safeState.meta?.home && typeof safeState.meta.home === 'object' ? safeState.meta.home : null;
  const lot = mh?.homeLot && typeof mh.homeLot === 'object' ? mh.homeLot : null;
  const homeDecor = mh?.homeDecor && typeof mh.homeDecor === 'object' ? mh.homeDecor : null;

  const houseOwned = Boolean(lot?.owned || lot?.built);
  const houseBuilt = Boolean(lot?.built);
  const houseTier = houseBuilt ? Math.max(0, Math.min(99, Math.floor(Number(lot?.tier) || 0))) : 0;

  let tpaint = null;
  if (lot?.tpaint && typeof lot.tpaint === 'object') {
    const curPaint = lot.tpaint[houseTier] || lot.tpaint[String(houseTier)];
    if (curPaint && typeof curPaint === 'object') {
      tpaint = {
        w: Math.max(0, Math.min(40, Math.floor(Number(curPaint.w) || 0))),
        a: Math.max(0, Math.min(40, Math.floor(Number(curPaint.a) || 0))),
        r: Math.max(0, Math.min(40, Math.floor(Number(curPaint.r) || 0))),
      };
    }
  }

  const garden = {};
  if (lot?.garden && typeof lot.garden === 'object') {
    let gCount = 0;
    for (const [gk, gv] of Object.entries(lot.garden)) {
      if (gCount >= 24) break;
      const cleanK = sanitizeShortToken(gk, '', 24);
      if (!cleanK) continue;
      if (typeof gv === 'boolean' || typeof gv === 'number') {
        garden[cleanK] = gv;
        gCount++;
      } else if (typeof gv === 'string') {
        const cleanV = sanitizeShortToken(gv, '', 24);
        if (cleanV) {
          garden[cleanK] = cleanV;
          gCount++;
        }
      }
    }
  }

  const room = houseBuilt ? packVisitHouseRoom(homeDecor, houseTier) : null;
  const decor = houseBuilt ? sanitizeVisitHouseDecor(homeDecor, houseTier) : null;
  const decorLevel = Math.max(
    0,
    Math.min(200, Math.floor(Number(homeDecor?.p?.level ?? decorEntry?.decorLevel) || 0)),
  );
  const decorBest = Math.max(
    0,
    Math.min(50000000, Math.floor(Number(homeDecor?.p?.best) || 0)),
  );
  const decorScore = Math.max(decorBest, Math.floor(Number(decorEntry?.decor) || 0));
  let ownedCount = 0;
  if (homeDecor?.p?.owned && typeof homeDecor.p.owned === 'object') {
    for (const qty of Object.values(homeDecor.p.owned)) {
      if (Number(qty) > 0) ownedCount++;
    }
  }

  const isAdmin = Boolean(lbEntry?.vTag && lbEntry.vTag === makeVTag(targetUid));
  const isCreator = Boolean(
    (lbEntry?.cTag && lbEntry.cTag === makeCTag(targetUid)) || (creatorUid && creatorUid === targetUid),
  );
  const avatar =
    typeof lbEntry?.av === 'string' && lbEntry.av.length <= 60000
      ? lbEntry.av
      : typeof decorEntry?.av === 'string' && decorEntry.av.length <= 60000
        ? decorEntry.av
        : '';

  return {
    uid: targetUid,
    shopName,
    day,
    level,
    reputation,
    isAdmin,
    isCreator,
    ...(avatar ? { avatar } : {}),
    shop: {
      shopName,
      day,
      level,
      reputation,
      owner,
      wardrobe,
      petId,
      equipment,
      employees,
      fruits,
      appJoined: Boolean(safeState.app?.joined),
      activeBranch,
      branch2DistrictId,
      premisesOwned,
      hasXuong: Boolean(safeState.xuong),
      hasVua: Boolean(safeState.vua),
    },
    house: {
      owned: houseOwned,
      built: houseBuilt,
      tier: houseTier,
      tpaint,
      style: sanitizeShortToken(String(lot?.style || 'pho'), 'pho', 20),
      paint: Math.max(0, Math.min(40, Math.floor(Number(lot?.paint) || 1))),
      pattern: sanitizeShortToken(String(lot?.pattern || 'plain'), 'plain', 20),
      trim: Math.max(0, Math.min(40, Math.floor(Number(lot?.trim) || 3))),
      roof: Math.max(0, Math.min(40, Math.floor(Number(lot?.roof) || 0))),
      door: Math.max(0, Math.min(40, Math.floor(Number(lot?.door) || 0))),
      fence: sanitizeShortToken(String(lot?.fence || 'picket'), 'picket', 20),
      garden,
      decorScore,
      decorLevel,
      ownedCount,
      room,
      decor,
    },
    updatedAt: Number(accountDoc?.updatedAt || accountDoc?.savedAt || Date.now()),
  };
}

function pruneDayMap(dayMap, keepDayKey) {
  if (!dayMap || typeof dayMap !== 'object') return {};
  const keys = Object.keys(dayMap).sort();
  const out = {};
  // Keep today + at most 1 previous day so RTDB node stays tiny
  const recentKeys = keys.filter((k) => k === keepDayKey).concat(keys.filter((k) => k !== keepDayKey).slice(-1));
  for (const k of recentKeys) {
    if (dayMap[k] && typeof dayMap[k] === 'object') {
      out[k] = dayMap[k];
    }
  }
  return out;
}

async function getCachedPublicVisitProfile(env, targetUid, ctx) {
  const now = Date.now();
  const mem = _visitProfileCache.get(targetUid);
  if (mem && mem.exp > now) {
    return mem.profile;
  }
  const edgeKey = `visit_prof_v2_${targetUid}`;
  const edge = await edgeCacheGet(edgeKey);
  if (edge && edge.profile && edge.profile.uid === targetUid) {
    if (_visitProfileCache.size > 200) _visitProfileCache.clear();
    _visitProfileCache.set(targetUid, { profile: edge.profile, exp: now + 90000 });
    return edge.profile;
  }

  const [accountDoc, lbEntries, decorEntries, creatorUid] = await Promise.all([
    readAccountDocServer(env, targetUid).catch(() => null),
    readGlobalLeaderboardEntries(env, false, ctx).catch(() => []),
    readDecorLeaderboardEntries(env, false, ctx).catch(() => []),
    getCreatorUidServer(env, ctx, false).catch(() => null),
  ]);

  if (!accountDoc || !accountDoc.saveCode) {
    return null;
  }

  const decodedState = await decodeSaveCodeServer(accountDoc.saveCode);
  if (!decodedState || typeof decodedState !== 'object') {
    return null;
  }

  const lbEntry = (lbEntries || []).find((e) => e && e.uid === targetUid) || null;
  const decorEntry = (decorEntries || []).find((e) => e && e.uid === targetUid) || null;

  const profile = extractPublicVisitProfile(targetUid, accountDoc, decodedState, lbEntry, decorEntry, creatorUid);
  if (_visitProfileCache.size > 200) _visitProfileCache.clear();
  _visitProfileCache.set(targetUid, { profile, exp: now + 90000 });
  edgeCachePut(edgeKey, { profile }, 120, ctx);
  return profile;
}

async function handleVisitProfile(request, env, user, ctx) {
  const url = new URL(request.url);
  const targetUid = String(url.searchParams.get('uid') || '').trim();
  if (!VISIT_UID_RE.test(targetUid)) {
    return jsonResp(request, { ok: false, error: 'Mã UID người chơi không hợp lệ!' }, 400);
  }

  const [targetBanned, baseProfile, metaRaw, targetGuildUser] = await Promise.all([
    targetUid === user.uid ? Promise.resolve(false) : isUidBannedServer(env, targetUid, ctx),
    getCachedPublicVisitProfile(env, targetUid, ctx),
    rtdbGet(env, `visitMeta/${targetUid}`).catch(() => null),
    rtdbGet(env, `guild/users/${targetUid}`).catch(() => null),
  ]);

  if (targetBanned || !baseProfile) {
    return jsonResp(request, { ok: false, error: 'Không tìm thấy tiệm người chơi này hoặc tiệm chưa lưu Đám mây!' }, 404);
  }

  const nowMs = Date.now();
  const todayKey = getVnDayKey();
  const meta = metaRaw && typeof metaRaw === 'object' ? metaRaw : {};
  const hearts = Math.max(0, Math.floor(Number(meta.hearts) || 0));
  let visits = Math.max(0, Math.floor(Number(meta.visits) || 0));
  const likedToday = Boolean(meta.likesByDay && meta.likesByDay[todayKey] && meta.likesByDay[todayKey][user.uid]);
  const visitedToday = Boolean(meta.visitsByDay && meta.visitsByDay[todayKey] && meta.visitsByDay[todayKey][user.uid]);

  if (targetUid !== user.uid && !visitedToday) {
    visits += 1;
    runBg(
      ctx,
      rtdbCas(env, `visitMeta/${targetUid}`, (cur) => {
        const obj = cur && typeof cur === 'object' ? cur : {};
        const vMap = pruneDayMap(obj.visitsByDay, todayKey);
        if (vMap[todayKey] && vMap[todayKey][user.uid]) {
          return { __abort: true };
        }
        vMap[todayKey] = { ...(vMap[todayKey] || {}), [user.uid]: 1 };
        const lMap = pruneDayMap(obj.likesByDay, todayKey);
        return {
          __value: {
            hearts: Math.max(0, Math.floor(Number(obj.hearts) || 0)),
            visits: Math.max(0, Math.floor(Number(obj.visits) || 0)) + 1,
            likesByDay: lMap,
            visitsByDay: vMap,
            updatedAt: nowMs,
          },
        };
      }),
    );
  }

  const cleanGuildBadge = sanitizePublicGuildBadgeSrv(targetGuildUser?.publicBadge, nowMs);

  return jsonResp(request, {
    ok: true,
    profile: {
      ...baseProfile,
      ...(cleanGuildBadge ? { guild: cleanGuildBadge } : {}),
      stats: {
        hearts,
        visits,
        likedToday,
        isSelf: targetUid === user.uid,
      },
    },
    serverTime: nowMs,
  });
}

async function handleVisitLike(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const targetUid = String(body.targetUid || '').trim();
  if (!VISIT_UID_RE.test(targetUid)) {
    return jsonResp(request, { ok: false, error: 'Mã UID người chơi không hợp lệ!' }, 400);
  }
  if (targetUid === user.uid) {
    return jsonResp(request, { ok: false, error: 'Bạn không thể tự thả tim cho tiệm của chính mình nha!' }, 400);
  }

  const [callerBanned, targetBanned, targetProfile] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    isUidBannedServer(env, targetUid, ctx),
    getCachedPublicVisitProfile(env, targetUid, ctx),
  ]);
  if (callerBanned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản của bạn đã bị khóa.' }, 403);
  }
  if (targetBanned || !targetProfile) {
    return jsonResp(request, { ok: false, error: 'Tiệm này hiện không khả dụng.' }, 404);
  }

  const todayKey = getVnDayKey();
  const casRes = await rtdbCas(env, `visitMeta/${targetUid}`, (cur) => {
    const obj = cur && typeof cur === 'object' ? cur : {};
    const curHearts = Math.max(0, Math.floor(Number(obj.hearts) || 0));
    const lMap = pruneDayMap(obj.likesByDay, todayKey);
    if (lMap[todayKey] && lMap[todayKey][user.uid]) {
      return { __abort: true, result: { alreadyLiked: true, hearts: curHearts } };
    }
    lMap[todayKey] = { ...(lMap[todayKey] || {}), [user.uid]: 1 };
    const vMap = pruneDayMap(obj.visitsByDay, todayKey);
    const nextHearts = curHearts + 1;
    return {
      __value: {
        hearts: nextHearts,
        visits: Math.max(0, Math.floor(Number(obj.visits) || 0)),
        likesByDay: lMap,
        visitsByDay: vMap,
        updatedAt: Date.now(),
      },
      __result: { alreadyLiked: false, hearts: nextHearts },
    };
  });

  const out = casRes?.result || { alreadyLiked: false, hearts: 1 };
  return jsonResp(request, {
    ok: true,
    hearts: out.hearts,
    likedToday: true,
    alreadyLiked: Boolean(out.alreadyLiked),
    serverTime: Date.now(),
  });
}

// ============================================================================
// 1. LEADERBOARD APIs (/api/lb/*)
// ============================================================================

async function handleLbGlobal(request, env, ctx) {
  const entries = await readGlobalLeaderboardEntries(env, false, ctx);
  return jsonResp(request, { ok: true, entries, serverTime: Date.now() });
}

function decodeDecorShopHex(hex) {
  try {
    if (!hex || hex.length % 2 !== 0) return 'Tiệm Trái Cây';
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16) || 0;
    }
    return new TextDecoder().decode(bytes) || 'Tiệm Trái Cây';
  } catch {
    return 'Tiệm Trái Cây';
  }
}

async function readDecorLeaderboardEntries(env, bypassCache = false, ctx = null) {
  const now = Date.now();
  if (!bypassCache && _decorLbCache.entries && _decorLbCache.exp > now) {
    return _decorLbCache.entries;
  }
  if (!bypassCache) {
    const edge = await edgeCacheGet('lb_decor_v1');
    if (edge && Array.isArray(edge.entries)) {
      _decorLbCache = { entries: edge.entries, exp: now + 60000 };
      return edge.entries;
    }
  }
  const q = 'orderBy=%22%24key%22&startAt=%22HOME_LB_%22&endAt=%22HOME_LB_%EF%A3%BF%22';
  const [rawMap, globalEntries] = await Promise.all([
    rtdbGet(env, 'refCodes', q).catch(() => null),
    readGlobalLeaderboardEntries(env, false, ctx).catch(() => []),
  ]);
  const globalByUid = new Map();
  for (const g of globalEntries || []) {
    if (g && g.uid) globalByUid.set(g.uid, g);
  }
  const byUid = new Map();
  if (rawMap && typeof rawMap === 'object') {
    for (const [key, val] of Object.entries(rawMap)) {
      if (!key.startsWith('HOME_LB_')) continue;
      const ownerVal = typeof val === 'string' ? val.trim() : '';
      const body = key.slice(8);
      const dashIdx = body.indexOf('-');
      const metaPart = dashIdx >= 0 ? body.slice(0, dashIdx) : body;
      const shopHex = dashIdx >= 0 ? body.slice(dashIdx + 1) : '';
      const parts = metaPart.split('_');
      if (parts.length < 6) continue;
      const updatedAt = Number(parts.pop()) || 0;
      const shopLevel = Math.max(1, Math.floor(Number(parts.pop()) || 1));
      const decorLevel = Math.max(0, Math.floor(Number(parts.pop()) || 0));
      const houseTier = Math.max(1, Math.floor(Number(parts.pop()) || 1));
      const decor = Math.max(0, Math.floor(Number(parts.pop()) || 0));
      const uid = parts.join('_').trim();
      if (!uid || decor <= 0 || decor > 50000000 || houseTier > 200 || decorLevel > 200 || shopLevel > 1000) continue;
      if (ownerVal && ownerVal !== uid) continue;

      const prev = byUid.get(uid);
      if (prev && prev.updatedAt >= updatedAt) continue;

      const g = globalByUid.get(uid);
      const shopName = shopHex ? decodeDecorShopHex(shopHex) : g?.shopName || 'Tiệm Trái Cây';
      const entry = {
        uid,
        shopName,
        money: g?.money ?? 0,
        day: g?.day ?? 1,
        level: shopLevel,
        decor,
        houseTier,
        decorLevel,
        fingerprint: g?.fingerprint || '',
        updatedAt,
      };
      if (g?.vTag) entry.vTag = g.vTag;
      if (g?.cTag) entry.cTag = g.cTag;
      if (g?.av) entry.av = g.av;
      if (g?.pet) entry.pet = g.pet;
      if (g?.gBadge) entry.gBadge = g.gBadge;
      byUid.set(uid, entry);
    }
  }
  const entries = Array.from(byUid.values())
    .sort(
      (a, b) =>
        (b.decor || 0) - (a.decor || 0) ||
        (b.houseTier || 0) - (a.houseTier || 0) ||
        (b.decorLevel || 0) - (a.decorLevel || 0) ||
        (a.updatedAt || 0) - (b.updatedAt || 0),
    )
    .slice(0, 2000);
  _decorLbCache = { entries, exp: Date.now() + 60000 };
  edgeCachePut('lb_decor_v1', { entries }, 60, ctx);
  return entries;
}

async function handleLbDecor(request, env, ctx) {
  const entries = await readDecorLeaderboardEntries(env, false, ctx);
  return jsonResp(request, { ok: true, entries });
}

async function handleLbSync(request, env, user, ctx) {
  const [banned, hidden, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    isUidHiddenLbServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đã bị khóa.' }, 403);
  }
  const shopName = String(body.shopName || 'Tiệm Trái Cây').trim().slice(0, 80) || 'Tiệm Trái Cây';
  const rawMoney = Number(body.money);
  const rawDay = Number(body.day);
  const rawLevel = Number(body.level);
  const money = Math.max(0, Math.min(1000000000000, Math.round(Number.isFinite(rawMoney) ? rawMoney : 0)));
  const day = Math.max(1, Math.min(100000, Math.floor(Number.isFinite(rawDay) ? rawDay : 1)));
  const level = Math.max(1, Math.min(1000, Math.floor(Number.isFinite(rawLevel) ? rawLevel : 1)));
  const fingerprint = String(body.fingerprint || '').slice(0, 80);
  const pet = body.pet === 's' || body.pet === 'm' ? body.pet : '';
  const avRaw = typeof body.av === 'string' && body.av.length <= 60000 ? body.av : '';

  const [entries, creatorUidRaw, accountDoc, guildUserRaw] = await Promise.all([
    readGlobalLeaderboardEntries(env, true, ctx),
    getCreatorUidServer(env, ctx, false),
    user.isAdmin ? Promise.resolve(null) : readAccountDocServer(env, user.uid).catch(() => null),
    rtdbGet(env, `guild/users/${user.uid}`).catch(() => null),
  ]);

  if (hidden) {
    const filtered = entries.filter((e) => e && e.uid && e.uid !== user.uid);
    const saved =
      filtered.length !== entries.length ? await writeGlobalLeaderboardEntries(env, filtered, ctx) : entries;
    return jsonResp(request, { ok: true, entries: saved });
  }

  const isCreator = String(creatorUidRaw || '') === user.uid;
  const existing = entries.find((e) => e.uid === user.uid);
  const nowMs = Date.now();

  let verifiedMoney = money;
  let verifiedDay = day;
  let verifiedLevel = level;
  let verifiedFp = fingerprint || existing?.fingerprint || '';

  // Kiểm tra chống gian lận phía máy chủ & đối chiếu với bản lưu Cloud đã được kiểm duyệt
  if (!user.isAdmin) {
    const anomaly = evaluateServerLbAnomaly(rawMoney, rawDay, rawLevel, existing, fingerprint, nowMs);
    if (anomaly) {
      runBg(
        ctx,
        writeServerSecurityReport(env, {
          uid: user.uid,
          shopName,
          money,
          day,
          level,
          reason: anomaly.reason,
          reporterShop: 'Worker Anti-Cheat',
          tag: anomaly.tag,
        }),
      );
      if (anomaly.hardBlock) {
        return jsonResp(request, { ok: true, blockedFromLb: true, entries });
      }
    }

    // Không cho tài khoản chưa có bản lưu Cloud hợp lệ tự đẩy điểm lên BXH
    if (!accountDoc) {
      return jsonResp(request, { ok: true, entries });
    }

    const cloudDay = Math.max(1, Math.floor(Number(accountDoc.day) || 1));
    const cloudLevel = Math.max(1, Math.min(10, Math.floor(Number(accountDoc.level) || 1)));
    const cloudMoney = Math.max(0, Math.round(Number(accountDoc.money) || 0));
    const cloudPerDay = LEVEL_MAX_DAILY_EARN[cloudLevel] || 50_000_000;
    const maxAheadMoney = cloudMoney + cloudPerDay * 2 + 80_000_000;

    // Nếu số liệu client gửi lên vượt xa bản Cloud đã kiểm duyệt -> ghim về số liệu chuẩn trên Cloud & báo Admin nếu lệch lớn
    if (money > maxAheadMoney || day > cloudDay + 5 || level > cloudLevel + 1) {
      const hugeGap = money > cloudMoney + cloudPerDay * 4 + 200_000_000 || level > cloudLevel + 2;
      if (hugeGap) {
        runBg(
          ctx,
          writeServerSecurityReport(env, {
            uid: user.uid,
            shopName,
            money,
            day,
            level,
            reason: `[BXH] Gửi chỉ số lệch lớn so với Cloud (Client ${money.toLocaleString('vi-VN')}đ N${day} C${level} vs Cloud ${cloudMoney.toLocaleString('vi-VN')}đ N${cloudDay} C${cloudLevel})`,
            reporterShop: 'Worker Anti-Cheat',
            tag: 'LB_CLOUD_MISMATCH',
          }),
        );
      }
      verifiedMoney = cloudMoney;
      verifiedDay = cloudDay;
      verifiedLevel = cloudLevel;
      verifiedFp = accountDoc.fingerprint || verifiedFp;
    }
  }

  const nextEntry = {
    uid: user.uid,
    shopName,
    money: verifiedMoney,
    day: verifiedDay,
    level: verifiedLevel,
    fingerprint: verifiedFp,
    updatedAt: nowMs,
  };
  if (pet) nextEntry.pet = pet;
  if (user.isAdmin) nextEntry.vTag = makeVTag(user.uid);
  if (isCreator) nextEntry.cTag = makeCTag(user.uid);
  if (user.isAdmin || isCreator) {
    const keepAv = avRaw || (typeof existing?.av === 'string' ? existing.av : '');
    if (keepAv) nextEntry.av = keepAv;
  }
  const compactGb = toCompactLbGuildBadgeSrv(guildUserRaw?.publicBadge, nowMs);
  if (compactGb) nextEntry.gBadge = compactGb;

  let nextList = entries.filter((e) => e && e.uid && e.uid !== user.uid);
  if (verifiedDay >= 10) {
    nextList.push(nextEntry);
  }
  nextList.sort((a, b) => (b.money || 0) - (a.money || 0) || (a.updatedAt || 0) - (b.updatedAt || 0));
  const saved = await writeGlobalLeaderboardEntries(env, nextList, ctx);
  return jsonResp(request, { ok: true, entries: saved });
}

async function handleLbRemove(request, env, user, ctx) {
  const entries = await readGlobalLeaderboardEntries(env, true, ctx);
  const nextList = entries.filter((e) => e && e.uid && e.uid !== user.uid);
  const saved = await writeGlobalLeaderboardEntries(env, nextList, ctx);
  _decorLbCache = { entries: null, exp: 0 };
  return jsonResp(request, { ok: true, entries: saved });
}

async function purgeUidFromAllLeaderboardsServer(env, targetUid, ctx) {
  const cleanUid = String(targetUid || '').trim();
  if (!cleanUid) return { updated: false, entries: [] };
  const [entries, homeLbRaw] = await Promise.all([
    readGlobalLeaderboardEntries(env, true, ctx).catch(() => []),
    rtdbGet(
      env,
      'refCodes',
      `orderBy=%22%24key%22&startAt=%22${encodeURIComponent(`HOME_LB_${cleanUid}_`)}%22&endAt=%22${encodeURIComponent(`HOME_LB_${cleanUid}_\uf8ff`)}%22`,
    ).catch(() => null),
  ]);
  const nextList = entries.filter((e) => e && e.uid && e.uid !== cleanUid);
  const lbChanged = nextList.length !== entries.length;
  const homeDelPatch = {};
  if (homeLbRaw && typeof homeLbRaw === 'object') {
    for (const k of Object.keys(homeLbRaw)) {
      if (k.startsWith(`HOME_LB_${cleanUid}_`)) homeDelPatch[k] = null;
    }
  }
  const hasHomeDel = Object.keys(homeDelPatch).length > 0;
  const [saved] = await Promise.all([
    lbChanged ? writeGlobalLeaderboardEntries(env, nextList, ctx) : Promise.resolve(entries),
    hasHomeDel ? rtdbPatch(env, 'refCodes', homeDelPatch).catch(() => null) : Promise.resolve(null),
  ]);
  _decorLbCache = { entries: null, exp: 0 };
  return { updated: lbChanged || hasHomeDel, entries: saved };
}

async function handleLbPurge(request, env, user, ctx) {
  const guard = await requireAdminGuard(request, env, user, { requireStepUpPin: false });
  if (!guard.ok) return guard.response;
  const body = await request.json().catch(() => ({}));
  const targetUid = String(body.targetUid || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid)) {
    return jsonResp(request, { ok: false, error: 'Thiếu hoặc sai định dạng targetUid.' }, 400);
  }
  const { updated, entries } = await purgeUidFromAllLeaderboardsServer(env, targetUid, ctx);
  runBg(
    ctx,
    sendAdminLogDiscordSrv(env, request, user, {
      actionCode: 'lb_purge',
      actionLabel: 'Xóa tài khoản khỏi Bảng Xếp Hạng',
      severity: 'warn',
      targetText: `UID: ${targetUid}`,
      summary: updated
        ? `Đã xóa tài khoản ${targetUid} khỏi toàn bộ BXH (Tổng & Decor).`
        : `Thực thi xóa BXH cho ${targetUid} (không có bản ghi nào cần xóa).`,
    }),
  );
  return jsonResp(request, { ok: true, updated, entries });
}

async function handleLbAvatar(request, env, user, ctx) {
  const [body, creatorUidRaw] = await Promise.all([
    request.json().catch(() => ({})),
    getCreatorUidServer(env, ctx, false),
  ]);
  const av = typeof body.av === 'string' && body.av.length <= 60000 ? body.av : '';
  const isCreator = String(creatorUidRaw || '') === user.uid;
  if (!user.isAdmin && !isCreator) {
    return jsonResp(request, { ok: false, error: 'Chỉ Admin hoặc Creator mới đổi được Avatar BXH.' }, 403);
  }
  const entries = await readGlobalLeaderboardEntries(env, true, ctx);
  let found = false;
  const nextList = entries.map((e) => {
    if (e && e.uid === user.uid) {
      found = true;
      const copy = { ...e };
      if (av) copy.av = av;
      else delete copy.av;
      if (user.isAdmin) copy.vTag = makeVTag(user.uid);
      if (isCreator) copy.cTag = makeCTag(user.uid);
      return copy;
    }
    return e;
  });
  const saved = found ? await writeGlobalLeaderboardEntries(env, nextList, ctx) : entries;
  return jsonResp(request, { ok: true, entries: saved });
}

function decodeUtf8HexJson(hex) {
  try {
    if (!hex || typeof hex !== 'string' || hex.length % 2 !== 0) return null;
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16) || 0;
    }
    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      if (text.startsWith('{"t":')) {
        const cleanStr = text.replace(/\\+$/, '');
        const patched = cleanStr.endsWith('"') ? cleanStr + '}' : cleanStr + '"}';
        try {
          return JSON.parse(patched);
        } catch {}
      }
      return null;
    }
  } catch {
    return null;
  }
}

function normalizeSearchVi(str) {
  try {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();
  } catch {
    return String(str || '').toLowerCase().trim();
  }
}

async function resolveAdminInspectTarget(env, rawQuery, ctx) {
  const q = String(rawQuery || '').replace(/^UID\s*:\s*/i, '').trim();
  if (!q) {
    return { error: 'Vui lòng nhập UID, tên tiệm hoặc mã giới thiệu cần tra cứu.', status: 400 };
  }

  const [globalEntries, decorEntries] = await Promise.all([
    readGlobalLeaderboardEntries(env, false, ctx).catch(() => []),
    readDecorLeaderboardEntries(env, false, ctx).catch(() => []),
  ]);

  const lbGlobalRankMap = new Map();
  const globalByUid = new Map();
  (globalEntries || []).forEach((e, idx) => {
    if (e && typeof e.uid === 'string' && e.uid) {
      if (!lbGlobalRankMap.has(e.uid)) lbGlobalRankMap.set(e.uid, idx + 1);
      if (!globalByUid.has(e.uid)) globalByUid.set(e.uid, e);
    }
  });

  const lbDecorRankMap = new Map();
  const decorByUid = new Map();
  (decorEntries || []).forEach((e, idx) => {
    if (e && typeof e.uid === 'string' && e.uid) {
      if (!lbDecorRankMap.has(e.uid)) lbDecorRankMap.set(e.uid, idx + 1);
      if (!decorByUid.has(e.uid)) decorByUid.set(e.uid, e);
    }
  });

  if (VISIT_UID_RE.test(q)) {
    const [directAccount, directRef, directTemple, directVisit] = await Promise.all([
      readAccountDocServer(env, q).catch(() => null),
      rtdbGet(env, `referrals/${q}`).catch(() => null),
      rtdbGet(env, `serverEvent/temple/users/u_${q}`).catch(() => null),
      rtdbGet(env, `visitMeta/${q}`).catch(() => null),
    ]);
    const inLb = globalByUid.has(q) || decorByUid.has(q);
    if (directAccount || directRef || directTemple || directVisit || inLb) {
      return {
        targetUid: q,
        resolvedFrom: 'uid',
        prefetched: {
          accountDoc: directAccount,
          rtdbReferrals: directRef,
          rtdbTemple: directTemple,
          rtdbVisitMeta: directVisit,
          globalEntries,
          decorEntries,
          lbGlobalRankMap,
          lbDecorRankMap,
          globalByUid,
          decorByUid,
        },
      };
    }

    // Check fingerprint owner mapping (FP_OWN_<fp>)
    const fpOwner = await rtdbGet(env, `refCodes/FP_OWN_${q}`).catch(() => null);
    if (typeof fpOwner === 'string' && VISIT_UID_RE.test(fpOwner.trim())) {
      return {
        targetUid: fpOwner.trim(),
        resolvedFrom: 'fingerprint',
        prefetched: {
          globalEntries,
          decorEntries,
          lbGlobalRankMap,
          lbDecorRankMap,
          globalByUid,
          decorByUid,
        },
      };
    }
  }

  // Check referral code (refCodes/<CODE>) if short uppercase token
  const upperCode = q.toUpperCase();
  if (
    /^[A-Z0-9_-]{3,32}$/.test(upperCode) &&
    !upperCode.startsWith('NT_') &&
    !upperCode.startsWith('GC_') &&
    !upperCode.startsWith('LOT_') &&
    !upperCode.startsWith('SEC_') &&
    !upperCode.startsWith('SRV_') &&
    !upperCode.startsWith('DRAW_') &&
    !upperCode.startsWith('RACE_') &&
    !upperCode.startsWith('CH_') &&
    !upperCode.startsWith('HOME_LB_')
  ) {
    const refOwner = await rtdbGet(env, `refCodes/${upperCode}`).catch(() => null);
    if (typeof refOwner === 'string' && VISIT_UID_RE.test(refOwner.trim())) {
      return {
        targetUid: refOwner.trim(),
        resolvedFrom: 'referral_code',
        prefetched: {
          globalEntries,
          decorEntries,
          lbGlobalRankMap,
          lbDecorRankMap,
          globalByUid,
          decorByUid,
        },
      };
    }
  }

  // Search matching candidates on Global & Decor leaderboards by shopName or partial UID
  const normQ = normalizeSearchVi(q);
  const candidateMap = new Map();
  const addCandidate = (entry) => {
    if (!entry || typeof entry.uid !== 'string' || !entry.uid) return;
    const shopName = String(entry.shopName || 'Tiệm Trái Cây');
    const matchName = normalizeSearchVi(shopName).includes(normQ);
    const matchUid = entry.uid.toLowerCase().includes(q.toLowerCase());
    if (!matchName && !matchUid) return;
    const prev = candidateMap.get(entry.uid) || {
      uid: entry.uid,
      shopName,
      day: Number(entry.day) || 1,
      level: Number(entry.level) || 1,
      money: Number(entry.money) || 0,
      decor: Number(entry.decor) || 0,
      lbGlobalRank: lbGlobalRankMap.get(entry.uid) || null,
      lbDecorRank: lbDecorRankMap.get(entry.uid) || null,
    };
    if (entry.shopName && (!prev.shopName || prev.shopName === 'Tiệm Trái Cây')) {
      prev.shopName = String(entry.shopName);
    }
    if (Number(entry.money) > prev.money) prev.money = Number(entry.money);
    if (Number(entry.decor) > prev.decor) prev.decor = Number(entry.decor);
    if (Number(entry.day) > prev.day) prev.day = Number(entry.day);
    if (Number(entry.level) > prev.level) prev.level = Number(entry.level);
    candidateMap.set(entry.uid, prev);
  };
  for (const e of globalEntries || []) addCandidate(e);
  for (const e of decorEntries || []) addCandidate(e);

  const candidates = Array.from(candidateMap.values()).slice(0, 25);
  if (candidates.length === 1) {
    return {
      targetUid: candidates[0].uid,
      resolvedFrom: 'leaderboard_match',
      prefetched: {
        globalEntries,
        decorEntries,
        lbGlobalRankMap,
        lbDecorRankMap,
        globalByUid,
        decorByUid,
      },
    };
  }
  if (candidates.length > 1) {
    return { candidates };
  }

  // Even if no account doc / LB entry exists, allow inspecting RTDB/Security reports directly when q is UID-shaped
  if (VISIT_UID_RE.test(q)) {
    return {
      targetUid: q,
      resolvedFrom: 'uid_fallback',
      prefetched: {
        accountDoc: null,
        globalEntries,
        decorEntries,
        lbGlobalRankMap,
        lbDecorRankMap,
        globalByUid,
        decorByUid,
      },
    };
  }

  return {
    error: `Không tìm thấy tài khoản nào khớp với "${q}". Vui lòng nhập chính xác UID, tên tiệm trên BXH hoặc mã giới thiệu.`,
    status: 404,
  };
}

function computeAdminInspectVerdict({
  auditSnap,
  safeState,
  mh,
  homeLot,
  homeDecor,
  effectiveDay,
  serverMoneyGranted,
  serverFruitGranted,
  matchingSecurityReports,
  lbGlobalEntry,
  isBanned,
}) {
  let riskPoints = 0;
  let legitPoints = 0;
  let hardFloor = 0;
  const reasons = [];

  const pushReason = (tone, delta, title, detail) => {
    reasons.push({ tone, delta, title, detail });
  };

  // 1. Phân tích nhật ký SEC_REP theo đúng từng nhóm nguyên nhân cụ thể (không hiển thị câu chung chung)
  const reps = Array.isArray(matchingSecurityReports) ? matchingSecurityReports : [];
  const tamperReasons = [];
  const downgradeReasons = [];
  const speedReasons = [];
  const saveAuditReasons = [];
  const lbAnomalyReasons = [];
  const playerReporters = new Set();
  const playerReportReasons = [];

  for (const r of reps) {
    const reasonStr = String(r?.reason || '').trim();
    const reporter = String(r?.reporterShop || '').trim();
    if (
      reasonStr.includes('[Dán Save ngoài]') ||
      reasonStr.includes('[Hạ Cấp Save Cục Bộ]') ||
      reasonStr.includes('LOCAL_DOWNGRADE_TAMPER')
    ) {
      downgradeReasons.push(reasonStr);
    } else if (
      reasonStr.includes('[Sửa Save máy]') ||
      reasonStr.includes('[Sửa Save Cục Bộ]') ||
      reasonStr.includes('LOCAL_SAVE_TAMPER')
    ) {
      tamperReasons.push(reasonStr);
    } else if (
      reasonStr.includes('[Tua tốc độ]') ||
      reasonStr.includes('[Speedhack]') ||
      reasonStr.includes('SPEEDHACK')
    ) {
      speedReasons.push(reasonStr);
    } else if (
      reasonStr.includes('[Save Audit]') ||
      reasonStr.includes('[Theo dõi]') ||
      reporter.includes('Worker Save Audit') ||
      reporter.includes('Worker Save Shadow')
    ) {
      saveAuditReasons.push(reasonStr.replace(/^\[(Save Audit|Theo dõi ngầm|Theo dõi)\]\s*/i, ''));
    } else if (
      reasonStr.includes('[Server]') ||
      reasonStr.includes('[BXH]') ||
      reporter.includes('Worker Anti-Cheat') ||
      reporter.includes('Hệ thống Anti-Cheat')
    ) {
      lbAnomalyReasons.push(reasonStr.replace(/^\[(Server|BXH)\]\s*/i, ''));
    } else if (r?.type === 'U' || (reporter && !reporter.includes('Client') && !reporter.includes('Worker'))) {
      playerReporters.add(reporter || String(r?.id || 'player'));
      if (reasonStr) playerReportReasons.push(`${reporter || 'Người chơi'}: ${reasonStr}`);
    } else if (reasonStr) {
      lbAnomalyReasons.push(reasonStr);
    }
  }

  const summarizeUniqueReasons = (arr, maxItems = 2) => {
    const uniq = Array.from(new Set(arr.filter(Boolean)));
    if (uniq.length === 0) return '';
    return uniq.slice(0, maxItems).join(' · ') + (uniq.length > maxItems ? ` (+${uniq.length - maxItems} mục khác)` : '');
  };

  const totalLocalTamper = tamperReasons.length + downgradeReasons.length;
  if (totalLocalTamper > 0) {
    const pts = totalLocalTamper >= 2 ? 85 : 70;
    riskPoints += pts;
    hardFloor = Math.max(hardFloor, totalLocalTamper >= 2 ? 95 : 88);
    const localDetails = [];
    if (downgradeReasons.length > 0) {
      localDetails.push(`Dán Save ngoài (${downgradeReasons.length} lần)`);
    }
    if (tamperReasons.length > 0) {
      localDetails.push(summarizeUniqueReasons(tamperReasons, 2));
    }
    pushReason(
      'danger',
      pts,
      `Can thiệp dữ liệu trên trình duyệt (${totalLocalTamper} lần)`,
      localDetails.join(' · '),
    );
  }
  if (speedReasons.length > 0) {
    riskPoints += 65;
    hardFloor = Math.max(hardFloor, 85);
    pushReason(
      'danger',
      65,
      `Tua nhanh tốc độ game (${speedReasons.length} lần)`,
      summarizeUniqueReasons(speedReasons, 2),
    );
  }
  if (saveAuditReasons.length > 0) {
    const cnt = saveAuditReasons.length;
    const pts = cnt >= 4 ? 72 : cnt >= 2 ? 55 : 35;
    riskPoints += pts;
    pushReason(
      cnt >= 2 ? 'danger' : 'warn',
      pts,
      `Đám mây từ chối bản lưu bất thường (${cnt} lần)`,
      summarizeUniqueReasons(saveAuditReasons, 3),
    );
  }
  if (lbAnomalyReasons.length > 0) {
    const cnt = lbAnomalyReasons.length;
    const pts = cnt >= 3 ? 40 : cnt >= 2 ? 28 : 18;
    riskPoints += pts;
    pushReason(
      cnt >= 3 ? 'danger' : 'warn',
      pts,
      `Chỉ số đồng bộ BXH bất thường (${cnt} lần)`,
      summarizeUniqueReasons(lbAnomalyReasons, 3),
    );
  }
  if (playerReporters.size > 0) {
    const pts = Math.min(24, playerReporters.size * 10);
    riskPoints += pts;
    const sampleNote = summarizeUniqueReasons(playerReportReasons, 2);
    pushReason(
      'warn',
      pts,
      `Có ${playerReporters.size} người chơi gửi báo cáo`,
      sampleNote || 'Cần đối chiếu thêm với bảng tài chính bên dưới.',
    );
  }
  if (reps.length === 0) {
    legitPoints += 10;
    pushReason('good', -10, 'Không có cảnh báo bảo mật (0 báo cáo)', 'Chưa ghi nhận dấu hiệu sửa Save hay cảnh báo tự động.');
  }

  // 2. Nếu có Save giải mã được, kiểm tra sâu từng trường cụ thể của cấu trúc, tiền & Vé Fruit
  if (!auditSnap) {
    pushReason(
      'warn',
      0,
      'Chưa có bản lưu đầy đủ trên Đám mây',
      'Đánh giá dựa trên nhật ký báo cáo và chỉ số BXH.',
    );
  } else {
    const boundIssues = [];
    if (!Number.isFinite(auditSnap.rawCash)) boundIssues.push('Tiền mặt NaN');
    if (!Number.isFinite(auditSnap.rawDay)) boundIssues.push('Ngày chơi NaN');
    if (!Number.isFinite(auditSnap.rawLevel)) boundIssues.push('Cấp tiệm NaN');
    if (!Number.isFinite(auditSnap.rawFruit)) boundIssues.push('Vé Fruit NaN');
    if (auditSnap.cash < -500_000_000) boundIssues.push(`Tiền mặt âm (${Math.round(auditSnap.cash).toLocaleString('vi-VN')}đ)`);
    if (auditSnap.bankDeposits < 0) boundIssues.push(`Gửi NH âm (${Math.round(auditSnap.bankDeposits).toLocaleString('vi-VN')}đ)`);
    if (auditSnap.fruitBalance < 0) boundIssues.push(`Vé Fruit âm (${auditSnap.fruitBalance.toLocaleString('vi-VN')})`);
    if (auditSnap.day < 1 || auditSnap.day > 5000) boundIssues.push(`Ngày ${auditSnap.day}`);
    if (auditSnap.level < 1 || auditSnap.level > 10) boundIssues.push(`Cấp ${auditSnap.level}`);

    if (auditSnap.hasWeirdCashDecimal) {
      riskPoints += 92;
      hardFloor = Math.max(hardFloor, 95);
      pushReason(
        'danger',
        92,
        `Tiền mặt có số lẻ bất thường (${auditSnap.rawCash})`,
        'Dấu hiệu chỉnh sửa trực tiếp bộ nhớ.',
      );
    }
    if (boundIssues.length > 0) {
      riskPoints += 95;
      hardFloor = Math.max(hardFloor, 98);
      pushReason(
        'danger',
        95,
        `Chỉ số vượt giới hạn game (${boundIssues.length} mục)`,
        boundIssues.join(' · '),
      );
    }
    if (auditSnap.invalidDeposit) {
      riskPoints += 85;
      hardFloor = Math.max(hardFloor, 90);
      pushReason(
        'danger',
        85,
        'Sổ tiết kiệm ngân hàng bất hợp lệ',
        `Tiền gửi ghi nhận: ${auditSnap.invalidDepositLabel || formatAuditMoneyValue(auditSnap.rawBankDeposits)}.`,
      );
    }
    if (auditSnap.invalidDebt) {
      riskPoints += 85;
      hardFloor = Math.max(hardFloor, 90);
      pushReason(
        'danger',
        85,
        'Khoản vay ngân hàng không hợp lệ',
        `Nợ ${auditSnap.invalidDebtLabel || formatAuditMoneyValue(auditSnap.rawBankDebt)} ở Cấp ${auditSnap.level} vượt mức thế chấp.`,
      );
    }

    // Đối chiếu Tiền & Tổng tài sản theo Cấp + Ngày + Lãi ngân hàng
    const clampedLvl = Math.max(1, Math.min(10, auditSnap.level));
    const perDayCap = LEVEL_MAX_DAILY_EARN[clampedLvl] || 50_000_000;
    const selfWealth = auditSnap.totalWealth - serverMoneyGranted;
    const bankInterestMargin =
      effectiveDay >= 15 && auditSnap.bankDeposits > 0
        ? auditSnap.bankDeposits * Math.min(4, effectiveDay * 0.04)
        : 0;
    const reasonableWealthCeiling = Math.max(
      400_000_000,
      effectiveDay * perDayCap * 1.2 + bankInterestMargin + 200_000_000,
    );

    if (effectiveDay === 1 && selfWealth > 120_000_000) {
      riskPoints += 75;
      hardFloor = Math.max(hardFloor, 82);
      pushReason(
        'danger',
        75,
        `Ngày 1 đã có ${Math.round(selfWealth).toLocaleString('vi-VN')}đ ngoài Server`,
        'Vượt mức thu nhập tối đa ở Ngày đầu tiên.',
      );
    } else if (effectiveDay <= 3 && selfWealth > 300_000_000) {
      riskPoints += 65;
      pushReason(
        'danger',
        65,
        `Ngày ${effectiveDay} đã có ${Math.round(selfWealth).toLocaleString('vi-VN')}đ ngoài Server`,
        'Tốc độ tăng tài sản quá nhanh trong 3 ngày đầu.',
      );
    } else if (effectiveDay <= 7 && selfWealth > 750_000_000) {
      riskPoints += 52;
      pushReason(
        'warn',
        52,
        `Ngày ${effectiveDay} đạt ${Math.round(selfWealth).toLocaleString('vi-VN')}đ ngoài Server`,
        'Cao hơn mức phát triển thông thường ở tuần đầu.',
      );
    } else if (selfWealth > reasonableWealthCeiling * 2.2) {
      riskPoints += 55;
      pushReason(
        'danger',
        55,
        `Tài sản tự kiếm vượt xa trần Cấp ${clampedLvl} · Ngày ${effectiveDay}`,
        `Đạt ${Math.round(selfWealth).toLocaleString('vi-VN')}đ (mức hợp lý ~${Math.round(reasonableWealthCeiling).toLocaleString('vi-VN')}đ).`,
      );
    } else if (selfWealth > reasonableWealthCeiling * 1.3) {
      riskPoints += 26;
      pushReason(
        'warn',
        26,
        'Tài sản cao hơn mức trung bình theo ngày & cấp',
        `Đạt ${Math.round(selfWealth).toLocaleString('vi-VN')}đ ngoài Server (có thể nhờ lãi tiết kiệm lâu ngày).`,
      );
    } else {
      legitPoints += 12;
      pushReason(
        'good',
        -12,
        `Tổng tài sản khớp tiến trình Ngày ${effectiveDay} · Cấp ${clampedLvl}`,
        `Tài sản tự kiếm (${Math.round(Math.max(0, selfWealth)).toLocaleString('vi-VN')}đ) nằm trong ngưỡng hợp lệ.`,
      );
    }

    // Đối chiếu Vé Fruit (Save + Đã tiêu Nhà vs acGrants + Nhà/Mèo/NV + Mở tiệm)
    const decorBp = Math.max(0, Math.floor(Number(homeDecor?.p?.bp) || 0));
    const hcpReceived = Math.max(0, Math.floor(Number(mh?.bag?.hcp?.n) || 0));
    const ccpReceived = Math.max(0, Math.floor(Number(mh?.bag?.ccp?.n) || 0));
    const hrwTotal = Math.max(0, Math.floor(Number(mh?.bag?.hrw?.t) || 0));
    const knownHouseCatTaskFruit = decorBp + hcpReceived + ccpReceived + hrwTotal;
    const estMaxShopDaily = effectiveDay * 5 + 150;
    const legacyHouseAllowance = homeLot?.built ? effectiveDay * 4 + 1500 : 800;
    const unexplainedFruit = auditSnap.fruitTotalWealth - serverFruitGranted - knownHouseCatTaskFruit;
    const fruitCeiling = estMaxShopDaily + legacyHouseAllowance;

    if (auditSnap.fruitBalance > 500_000 + serverFruitGranted) {
      riskPoints += 65;
      hardFloor = Math.max(hardFloor, 82);
      pushReason(
        'danger',
        65,
        `Số dư Vé Fruit quá lớn (${auditSnap.fruitBalance.toLocaleString('vi-VN')} Fruit)`,
        'Vượt giới hạn tích lũy thông thường.',
      );
    } else if (unexplainedFruit > fruitCeiling + 50_000) {
      riskPoints += 75;
      hardFloor = Math.max(hardFloor, 85);
      pushReason(
        'danger',
        75,
        `Dư +${unexplainedFruit.toLocaleString('vi-VN')} Vé Fruit không rõ nguồn`,
        'Vượt xa tổng Fruit từ Server, Nhà, Mèo & quà mở tiệm.',
      );
    } else if (unexplainedFruit > fruitCeiling + 12_000) {
      riskPoints += 45;
      pushReason(
        'warn',
        45,
        `Lệch +${unexplainedFruit.toLocaleString('vi-VN')} Vé Fruit chưa rõ nguồn`,
        'Cao hơn tổng nguồn Server, Nhà & Mèo ước tính.',
      );
    } else if (unexplainedFruit > fruitCeiling + 3_500) {
      riskPoints += 20;
      pushReason(
        'warn',
        20,
        `Vé Fruit cao hơn ước tính (+${unexplainedFruit.toLocaleString('vi-VN')} Fruit)`,
        'Chênh lệch nhẹ so với sổ cái Server & Nhà.',
      );
    } else {
      legitPoints += 12;
      pushReason(
        'good',
        -12,
        'Tổng Vé Fruit khớp với nguồn Server, Nhà & Mèo',
        `Tổng ${auditSnap.fruitTotalWealth.toLocaleString('vi-VN')} Fruit khớp với sổ Server (${serverFruitGranted.toLocaleString('vi-VN')}) & thu nhập trong game.`,
      );
    }

    // Đối chiếu Thời gian chơi thật & Tổng khách phục vụ
    const playTimeSec = Math.max(0, Math.floor(Number(safeState.meta?.playTimeSec) || 0));
    const totalServed = Math.max(0, Math.floor(Number(safeState.totalServed) || 0));
    if (playTimeSec > 0 && playTimeSec < 180 && (selfWealth > 500_000_000 || effectiveDay > 30 || clampedLvl >= 6)) {
      riskPoints += 24;
      pushReason(
        'warn',
        24,
        `Thời gian chơi quá ít (${Math.floor(playTimeSec / 60)} phút) so với Cấp ${clampedLvl} · Ngày ${effectiveDay}`,
        'Cần kiểm tra khả năng tua nhanh tiến trình.',
      );
    } else if (totalServed === 0 && effectiveDay >= 10 && selfWealth > 300_000_000) {
      riskPoints += 22;
      pushReason(
        'warn',
        22,
        `0 khách phục vụ nhưng đạt ${Math.round(selfWealth).toLocaleString('vi-VN')}đ`,
        'Có thể đóng cửa sớm liên tục để nhận lãi ngân hàng hoặc sửa dữ liệu.',
      );
    } else if (playTimeSec >= 1800 || totalServed >= 50) {
      legitPoints += 8;
      pushReason(
        'good',
        -8,
        `Lịch sử chơi tự nhiên (${Math.floor(playTimeSec / 60)} phút · ${totalServed.toLocaleString('vi-VN')} khách)`,
        'Quá trình mở bán và nâng cấp tiệm đều đặn.',
      );
    }

    // Đối chiếu BXH công khai
    if (lbGlobalEntry && typeof lbGlobalEntry.money === 'number') {
      const lbGap = Math.round(auditSnap.cash - Number(lbGlobalEntry.money));
      if (lbGap > 250_000_000) {
        riskPoints += 6;
        pushReason(
          'warn',
          6,
          `Tiền trong Save cao hơn BXH +${lbGap.toLocaleString('vi-VN')}đ`,
          'Chưa đồng bộ BXH lần gần nhất.',
        );
      }
    }
  }

  if (serverMoneyGranted > 0 || serverFruitGranted > 0) {
    legitPoints += 8;
    pushReason(
      'good',
      -8,
      'Có lịch sử nhận thưởng Server hợp lệ (acGrants)',
      `Giftcode/Thư/Sự kiện: +${serverMoneyGranted.toLocaleString('vi-VN')}đ & +${serverFruitGranted.toLocaleString('vi-VN')} Fruit.`,
    );
  }

  if (isBanned) {
    pushReason('danger', 0, 'Tài khoản đang bị KHÓA bởi Admin', 'Đã bị khóa trên hệ thống.');
  }

  const effectiveLegitOffset = hardFloor > 0 ? 0 : riskPoints > 0 ? Math.floor(legitPoints * 0.4) : legitPoints;
  const computed = Math.max(hardFloor, riskPoints - effectiveLegitOffset);
  const hackPct = Math.max(0, Math.min(99, Math.round(computed)));
  const normalPct = 100 - hackPct;

  let verdictLevel = 'clean';
  let verdictLabel = 'NGƯỜI CHƠI BÌNH THƯỜNG';
  if (hackPct >= 80) {
    verdictLevel = 'critical';
    verdictLabel = 'RẤT CÓ THỂ LÀ HACK';
  } else if (hackPct >= 50) {
    verdictLevel = 'high';
    verdictLabel = 'NGHI VẤN HACK CAO';
  } else if (hackPct >= 20) {
    verdictLevel = 'medium';
    verdictLabel = 'CÓ DẤU HIỆU BẤT THƯỜNG';
  } else if (hackPct > 0) {
    verdictLevel = 'low';
    verdictLabel = 'GẦN NHƯ BÌNH THƯỜNG';
  }

  return {
    hackPct,
    normalPct,
    verdictLevel,
    verdictLabel,
    hasSaveData: Boolean(auditSnap),
    reasons,
  };
}

async function runAdminInspectCore(env, rawQuery, ctx) {
  const resolved = await resolveAdminInspectTarget(env, rawQuery, ctx);
  if (resolved.error) {
    return { status: resolved.status || 400, body: { ok: false, error: resolved.error } };
  }
  if (Array.isArray(resolved.candidates)) {
    return {
      status: 200,
      body: {
        ok: true,
        mode: 'candidates',
        query: String(rawQuery || '').trim(),
        candidates: resolved.candidates,
        serverTime: Date.now(),
      },
    };
  }

  const targetUid = resolved.targetUid;
  const pre = resolved.prefetched || {};

  const [
    accountDoc,
    rtdbReferrals,
    rtdbTemple,
    rtdbVisitMeta,
    raceStreakRaw,
    caroRaw,
    masoiRaw,
    masoiSeasonRaw,
    isBanned,
    isHiddenFromLb,
  ] = await Promise.all([
    pre.accountDoc !== undefined ? Promise.resolve(pre.accountDoc) : readAccountDocServer(env, targetUid).catch(() => null),
    pre.rtdbReferrals !== undefined ? Promise.resolve(pre.rtdbReferrals) : rtdbGet(env, `referrals/${targetUid}`).catch(() => null),
    pre.rtdbTemple !== undefined ? Promise.resolve(pre.rtdbTemple) : rtdbGet(env, `serverEvent/temple/users/u_${targetUid}`).catch(() => null),
    pre.rtdbVisitMeta !== undefined ? Promise.resolve(pre.rtdbVisitMeta) : rtdbGet(env, `visitMeta/${targetUid}`).catch(() => null),
    rtdbGet(env, `serverEvent/race_streaks/${targetUid}`).catch(() => null),
    rtdbGet(env, `serverEvent/arcade_caro/board/${targetUid}`).catch(() => null),
    rtdbGet(env, `serverEvent/arcade_masoi/board/${targetUid}`).catch(() => null),
    rtdbGet(env, `serverEvent/arcade_masoi/seasonRewards/${targetUid}`).catch(() => null),
    checkSecurityModerationFlagFresh(env, 'SEC_BAN_', targetUid),
    checkSecurityModerationFlagFresh(env, 'SEC_HIDE_', targetUid),
  ]);

  const lbGlobalEntry = pre.globalByUid?.get(targetUid) || null;
  const lbDecorEntry = pre.decorByUid?.get(targetUid) || null;
  const lbGlobalRank = pre.lbGlobalRankMap?.get(targetUid) || null;
  const lbDecorRank = pre.lbDecorRankMap?.get(targetUid) || null;

  // Đã chuyển toàn bộ cảnh báo Anti-Hack sang Discord để cắt giảm băng thông đọc refCodes/SEC_REP_* trên RTDB
  const matchingSecurityReports = [];

  const rtdbCloudBackup =
    rtdbReferrals?.cloudSave && typeof rtdbReferrals.cloudSave === 'object' ? rtdbReferrals.cloudSave : null;
  let saveSource = 'none';
  let decodedSave = null;
  if (accountDoc?.saveCode) {
    decodedSave = await decodeSaveCodeServer(accountDoc.saveCode);
    if (decodedSave) saveSource = 'firestore';
  }
  if (!decodedSave && rtdbCloudBackup?.saveCode) {
    decodedSave = await decodeSaveCodeServer(rtdbCloudBackup.saveCode);
    if (decodedSave) saveSource = 'rtdb_backup';
  }
  const auditSnap = decodedSave ? extractSaveAuditSnapshot(decodedSave) : null;

  const hasAnyData = Boolean(
    accountDoc ||
      rtdbReferrals ||
      rtdbTemple ||
      rtdbVisitMeta ||
      raceStreakRaw ||
      caroRaw ||
      masoiRaw ||
      lbGlobalEntry ||
      lbDecorEntry ||
      isBanned ||
      isHiddenFromLb ||
      matchingSecurityReports.length > 0,
  );

  if (!hasAnyData) {
    return {
      status: 404,
      body: { ok: false, error: `Không tìm thấy dữ liệu nào trên Firestore hoặc RTDB cho UID "${targetUid}".` },
    };
  }

  const safeState = decodedSave && typeof decodedSave === 'object' ? decodedSave : {};
  const mh = safeState.meta?.home && typeof safeState.meta.home === 'object' ? safeState.meta.home : null;
  const homeLot = mh?.homeLot && typeof mh.homeLot === 'object' ? mh.homeLot : null;
  const homeDecor = mh?.homeDecor && typeof mh.homeDecor === 'object' ? mh.homeDecor : null;

  const hiredEmployees = [];
  if (safeState.employees && typeof safeState.employees === 'object') {
    for (const [empId, emp] of Object.entries(safeState.employees)) {
      if (!emp || typeof emp !== 'object' || !emp.hired) continue;
      hiredEmployees.push({
        id: empId,
        name: String(emp.name || empId),
        station: String(emp.station || ''),
        title: String(emp.title || ''),
        branch: emp.branch === 'branch2' ? 'branch2' : 'main',
        salary: Math.max(0, Math.round(Number(emp.salary || emp.wage) || 0)),
        hearts: Math.max(0, Math.round(Number(emp.hearts || emp.loyalty || emp.affection) || 0)),
      });
    }
  }

  const extractOwnedEquipIds = (eqObj) => {
    const out = [];
    if (!eqObj || typeof eqObj !== 'object') return out;
    for (const [eqId, val] of Object.entries(eqObj)) {
      const owned =
        val && typeof val === 'object'
          ? Boolean(val.owned || Number(val.level) > 0 || Number(val.qty) > 0)
          : val === true || (typeof val === 'number' && val > 0);
      if (owned) out.push(eqId);
    }
    return out;
  };

  const extractInventoryItems = (invObj) => {
    const items = [];
    let totalQty = 0;
    if (invObj && typeof invObj === 'object') {
      for (const [fid, qtyRaw] of Object.entries(invObj)) {
        const qty = Math.max(0, Math.round(Number(qtyRaw) || 0));
        if (qty > 0) {
          items.push({ id: fid, qty });
          totalQty += qty;
        }
      }
    }
    items.sort((a, b) => b.qty - a.qty);
    return { items, totalQty };
  };

  const isBranch2Active = safeState.branches?.active === 'branch2';
  const branch2Obj = safeState.branches?.branch2 && typeof safeState.branches.branch2 === 'object' ? safeState.branches.branch2 : null;
  const branch2Stash = branch2Obj?.stash && typeof branch2Obj.stash === 'object' ? branch2Obj.stash : null;
  const branch2Open = Boolean(
    branch2Obj &&
      (branch2Obj.open ||
        branch2Obj.districtId ||
        Number(branch2Obj.openedDay) > 0 ||
        branch2Obj.stash),
  );

  const mainEquipObj = isBranch2Active ? branch2Stash?.equipment : safeState.equipment;
  const branch2EquipObj = isBranch2Active ? safeState.equipment : branch2Stash?.equipment;
  const mainEquipmentIds = extractOwnedEquipIds(mainEquipObj);
  const branch2EquipmentIds = branch2Open ? extractOwnedEquipIds(branch2EquipObj) : [];
  const ownedEquipment = Array.from(new Set([...mainEquipmentIds, ...branch2EquipmentIds]));

  const mainInvExtracted = extractInventoryItems(isBranch2Active ? branch2Stash?.inventory : safeState.inventory);
  const branch2InvExtracted = branch2Open
    ? extractInventoryItems(isBranch2Active ? safeState.inventory : branch2Stash?.inventory)
    : { items: [], totalQty: 0 };

  const activeInvExtracted = extractInventoryItems(safeState.inventory);
  const inventoryItems = activeInvExtracted.items;
  const inventoryTotalQty = activeInvExtracted.totalQty;

  const mainAppObj = (isBranch2Active ? branch2Stash?.app : safeState.app) || {};
  const branch2AppObj = (isBranch2Active ? safeState.app : branch2Stash?.app) || {};

  const wardrobeObj = safeState.meta?.wardrobe && typeof safeState.meta.wardrobe === 'object' ? safeState.meta.wardrobe : null;
  const ownerRole = safeState.meta?.owner === 'chi' ? 'chi' : 'anh';
  const activeWardrobeLook =
    wardrobeObj?.[ownerRole] && typeof wardrobeObj[ownerRole] === 'object' ? wardrobeObj[ownerRole] : null;
  const wardrobeSummary = {
    customizedAnh: Boolean(wardrobeObj?.anh?.customized),
    customizedChi: Boolean(wardrobeObj?.chi?.customized),
    activeCustomized: Boolean(activeWardrobeLook?.customized),
    hat: activeWardrobeLook?.hdHat && activeWardrobeLook.hdHat !== 'none' ? activeWardrobeLook.hdHat : activeWardrobeLook?.hat || 'none',
    face: activeWardrobeLook?.hdFace || 'none',
    extra: activeWardrobeLook?.hdExtra || 'none',
    shoes: activeWardrobeLook?.shoes || 'dep',
    apronOn: activeWardrobeLook?.apronOn !== false,
    topColor: activeWardrobeLook?.topColor || '',
    bottomColor: activeWardrobeLook?.bottomColor || '',
  };

  // Mèo nuôi trong phòng mèo (homeDecor.catRoom.cats) & danh sách mèo tổng (pets.cats)
  const roomCatsRaw = Array.isArray(homeDecor?.catRoom?.cats) ? homeDecor.catRoom.cats : [];
  const keepersRaw = Array.isArray(homeDecor?.catRoom?.keepers) ? homeDecor.catRoom.keepers : [];
  const allPetCatsRaw = Array.isArray(safeState.pets?.cats) ? safeState.pets.cats : [];
  const petCatsByUid = new Map();
  const classifyCatTier = (catId) => {
    const id = String(catId || '');
    if (/^x0[1-8]$/.test(id)) return 'SSS';
    if (/^s(0[1-9]|1[0-6])$/.test(id)) return 'S';
    if (/^a(0[1-9]|1\d|2[0-4])$/.test(id)) return 'A';
    if (/^b(0[1-9]|[12]\d|3[0-2])$/.test(id)) return 'B';
    return 'Khác';
  };
  const bagCatTierCounts = { SSS: 0, S: 0, A: 0, B: 0 };
  for (const c of allPetCatsRaw) {
    if (!c || typeof c !== 'object') continue;
    if (c.uid) petCatsByUid.set(c.uid, c);
    const t = c.tier || classifyCatTier(c.id);
    if (t in bagCatTierCounts) bagCatTierCounts[t]++;
  }
  const CAT_TIER_RATE = { SSS: 0.5, S: 0.2, A: 0.08, B: 0.03, 'Khác': 0 };
  const roomCatTierCounts = { SSS: 0, S: 0, A: 0, B: 0 };
  const roomCatsList = [];
  let rawRoomCatRate = 0;
  for (const rc of roomCatsRaw) {
    if (!rc || typeof rc !== 'object') continue;
    const matched = rc.uid && petCatsByUid.has(rc.uid) ? petCatsByUid.get(rc.uid) : rc;
    const cid = String(matched?.id || rc.id || '');
    const tier = matched?.tier || classifyCatTier(cid);
    if (tier in roomCatTierCounts) roomCatTierCounts[tier]++;
    rawRoomCatRate += CAT_TIER_RATE[tier] || 0;
    roomCatsList.push({
      id: cid,
      name: String(matched?.name || rc.name || cid || 'Mèo'),
      tier,
    });
  }
  const catDailyRate = homeLot?.built ? Math.min(5, Math.round(rawRoomCatRate * 100) / 100) : 0;

  let furnitureTotalQty = 0;
  let furnitureUniqueCount = 0;
  const topFurnitureItems = [];
  if (homeDecor?.p?.owned && typeof homeDecor.p.owned === 'object') {
    for (const [fId, qtyRaw] of Object.entries(homeDecor.p.owned)) {
      const q = Math.max(0, Math.floor(Number(qtyRaw) || 0));
      if (q > 0) {
        furnitureTotalQty += q;
        furnitureUniqueCount++;
        topFurnitureItems.push({ id: fId, qty: q });
      }
    }
    topFurnitureItems.sort((a, b) => b.qty - a.qty);
  }

  const depositsList = Array.isArray(safeState.bank?.deposits) ? safeState.bank.deposits : [];
  const depositsDetails = depositsList.slice(0, 20).map((dep) => ({
    id: String(dep?.id || ''),
    amount: Math.max(0, Math.round(Number(dep?.amount) || 0)),
    rate: Number(dep?.rate) || 0,
    termDays: Math.max(0, Math.floor(Number(dep?.termDays) || 0)),
    startDay: Math.max(0, Math.floor(Number(dep?.startDay) || 0)),
    matureDay: Math.max(0, Math.floor(Number(dep?.matureDay) || 0)),
  }));

  const loansList = Array.isArray(safeState.bank?.loans) ? safeState.bank.loans : [];
  const activeLoansList = loansList.filter(
    (ln) => ln && typeof ln === 'object' && (ln.status === 'active' || ln.status === 'late' || ln.status === 'restructured'),
  );
  const activeLoansDetails = activeLoansList.slice(0, 20).map((ln) => ({
    id: String(ln?.id || ''),
    label: String(ln?.label || ln?.kind || 'Khoản vay'),
    kind: String(ln?.kind || ''),
    status: String(ln?.status || 'active'),
    principal: Math.max(0, Math.round(Number(ln?.principal) || 0)),
    balance: Math.max(0, Math.round(Number(ln?.balance) || 0)),
    rate: Number(ln?.rate) || 0,
    late: Math.max(0, Math.floor(Number(ln?.late) || 0)),
    collateral: String(ln?.collateral || ''),
  }));
  const odObj = safeState.bank?.overdraft && typeof safeState.bank.overdraft === 'object' ? safeState.bank.overdraft : null;
  const odDrawnAmt = odObj?.open ? Math.max(0, Math.round(Number(odObj.drawn) || 0)) : 0;

  let orchardsCount = 0;
  let orchardSharesTotal = 0;
  const orchardsList = [];
  if (safeState.econ?.orchards?.holdings && typeof safeState.econ.orchards.holdings === 'object') {
    for (const [oid, h] of Object.entries(safeState.econ.orchards.holdings)) {
      if (!h || typeof h !== 'object') continue;
      const sh = Math.max(0, Math.floor(Number(h.shares) || 0));
      if (sh > 0) {
        orchardsCount++;
        orchardSharesTotal += sh;
        orchardsList.push({
          id: oid,
          shares: sh,
          boughtDay: Math.max(0, Math.floor(Number(h.boughtDay) || 0)),
        });
      }
    }
  }

  const premisesDetails = [];
  if (safeState.econ?.premises?.owned && typeof safeState.econ.premises.owned === 'object') {
    for (const [unit, pId] of Object.entries(safeState.econ.premises.owned)) {
      if (pId) premisesDetails.push({ unit, id: String(pId) });
    }
  }

  const generatorsDetails = [];
  if (safeState.econ?.power?.generators && typeof safeState.econ.power.generators === 'object') {
    for (const [unit, gId] of Object.entries(safeState.econ.power.generators)) {
      if (gId) generatorsDetails.push({ unit, id: String(gId) });
    }
  }

  // Báo hiếu Má & Thuế
  const momDoneGoals = [];
  let momDonePaidTotal = 0;
  if (safeState.econ?.mom?.done && typeof safeState.econ.mom.done === 'object') {
    for (const [gid, g] of Object.entries(safeState.econ.mom.done)) {
      if (!g || typeof g !== 'object') continue;
      const paid = Math.max(0, Math.round(Number(g.paid) || 0));
      momDonePaidTotal += paid;
      momDoneGoals.push({
        id: gid,
        day: Math.max(0, Math.floor(Number(g.day) || 0)),
        paid,
      });
    }
  }
  const taxObj = safeState.econ?.tax && typeof safeState.econ.tax === 'object' ? safeState.econ.tax : null;

  // Các cơ sở kinh doanh Cấp 6 -> Cấp 10 (Chi nhánh 2, Vựa đêm, Xưởng chế biến, Chuỗi nhượng quyền, Thương cảng)
  const vuaObj = safeState.vua && typeof safeState.vua === 'object' ? safeState.vua : null;
  const vuaEquipIds = extractOwnedEquipIds(vuaObj?.equipment);
  const vuaStockList = Array.isArray(vuaObj?.stock) ? vuaObj.stock : [];
  let vuaStockTotalKg = 0;
  const vuaStockByFruit = {};
  for (const lot of vuaStockList) {
    if (!lot || typeof lot !== 'object') continue;
    const kg = Math.max(0, Math.round(Number(lot.kg || lot.qty) || 0));
    if (kg > 0) {
      vuaStockTotalKg += kg;
      const fid = String(lot.fruitId || lot.id || 'khac');
      vuaStockByFruit[fid] = (vuaStockByFruit[fid] || 0) + kg;
    }
  }
  const vuaOpenDebtsList = (Array.isArray(vuaObj?.debts) ? vuaObj.debts : []).filter(
    (d) => d && typeof d === 'object' && d.status === 'open',
  );
  let vuaOpenDebtsAmt = 0;
  for (const d of vuaOpenDebtsList) {
    vuaOpenDebtsAmt += Math.max(0, Math.round(Number(d.amount) || 0));
  }

  const xuongObj = safeState.xuong && typeof safeState.xuong === 'object' ? safeState.xuong : null;
  const xuongMachineIds = extractOwnedEquipIds(xuongObj?.machines);
  const xuongStaffIds = [];
  if (xuongObj?.staff && typeof xuongObj.staff === 'object') {
    for (const [sid, stVal] of Object.entries(xuongObj.staff)) {
      const hired = stVal && typeof stVal === 'object' ? Boolean(stVal.hired) : Boolean(stVal);
      if (hired) xuongStaffIds.push(sid);
    }
  }
  const xuongStockExtracted = extractInventoryItems(xuongObj?.stock);
  const xuongUnpaidDeliveries = (Array.isArray(xuongObj?.deliveries) ? xuongObj.deliveries : []).filter(
    (del) => del && typeof del === 'object' && !del.paid,
  );
  let xuongUnpaidDeliveriesAmt = 0;
  for (const del of xuongUnpaidDeliveries) {
    xuongUnpaidDeliveriesAmt += Math.max(0, Math.round(Number(del.amount) || 0));
  }

  const chuoiObj = safeState.chuoi && typeof safeState.chuoi === 'object' ? safeState.chuoi : null;
  const chuoiPointsRaw = Array.isArray(chuoiObj?.points) ? chuoiObj.points : [];
  const chuoiPointsList = chuoiPointsRaw.slice(0, 20).map((pt) => ({
    id: String(pt?.id || ''),
    name: String(pt?.name || pt?.placeId || 'Điểm nhượng quyền'),
    format: String(pt?.format || ''),
    placeId: String(pt?.placeId || ''),
    closing: Boolean(pt?.closing),
    standard: Math.round(Number(pt?.standard) || 0),
    trust: Math.round(Number(pt?.trust) || 0),
    owed: Math.max(0, Math.round(Number(pt?.owed) || 0)),
    kyQuy: Math.max(0, Math.round(Number(pt?.kyQuy) || 0)),
  }));
  const chuoiActivePointsCount = chuoiPointsRaw.filter((pt) => pt && !pt.closing).length;

  const portObj = safeState.cang && typeof safeState.cang === 'object' ? safeState.cang : null;
  const portCratesRaw = Array.isArray(portObj?.crates) ? portObj.crates : [];
  let portCratesTotalUnits = 0;
  for (const cr of portCratesRaw) {
    if (cr && typeof cr === 'object') {
      portCratesTotalUnits += Math.max(0, Math.round(Number(cr.units || cr.qty) || 0));
    }
  }
  const portShipsRaw = Array.isArray(portObj?.ships) ? portObj.ships : [];
  const portShipsList = portShipsRaw.slice(0, 10).map((sh) => ({
    id: String(sh?.id || ''),
    name: String(sh?.name || sh?.routeId || 'Tàu buôn'),
    routeId: String(sh?.routeId || ''),
    loadedCount: Array.isArray(sh?.loaded) ? sh.loaded.length : Number(sh?.loadedCount) || 0,
    capacity: Math.max(0, Math.floor(Number(sh?.capacity || sh?.slots?.length) || 0)),
  }));

  const vuaOpen = Boolean(
    vuaObj &&
      (vuaObj.open ||
        Number(vuaObj.openedDay) > 0 ||
        Array.isArray(vuaObj.stock) ||
        vuaObj.equipment),
  );
  const xuongOpen = Boolean(
    xuongObj &&
      (xuongObj.open ||
        Number(xuongObj.openedDay) > 0 ||
        xuongObj.machines ||
        Array.isArray(xuongObj.stock)),
  );
  const chuoiOpen = Boolean(
    chuoiObj &&
      (chuoiObj.open ||
        Number(chuoiObj.openedDay) > 0 ||
        Number(chuoiObj.rulesV) > 0 ||
        Array.isArray(chuoiObj.points)),
  );
  const portOpen = Boolean(
    portObj &&
      (portObj.open ||
        Number(portObj.openedDay) > 0),
  );

  const enterprisesSummary = {
    branch2: {
      open: branch2Open,
      districtId: String(branch2Obj?.districtId || ''),
      name: String(branch2Obj?.name || ''),
      openedDay: Math.max(0, Math.floor(Number(branch2Obj?.openedDay) || 0)),
      equipmentIds: branch2EquipmentIds,
      inventoryCount: branch2InvExtracted.items.length,
      inventoryTotalQty: branch2InvExtracted.totalQty,
      inventoryItems: branch2InvExtracted.items.slice(0, 25),
      appJoined: Boolean(branch2AppObj?.joined),
      appRating: Number(branch2AppObj?.rating) || 0,
      appRatingCount: Math.max(0, Math.floor(Number(branch2AppObj?.ratingCount) || 0)),
    },
    vua: {
      open: vuaOpen,
      openedDay: Math.max(0, Math.floor(Number(vuaObj?.openedDay) || 0)),
      lastNightDay: Math.max(0, Math.floor(Number(vuaObj?.lastNightDay) || 0)),
      equipmentIds: vuaEquipIds,
      crewMembers: Array.isArray(vuaObj?.crew?.members) ? vuaObj.crew.members : [],
      helperHired: Boolean(vuaObj?.helper?.hired || vuaObj?.helper === true),
      stockLotsCount: vuaStockList.length,
      stockTotalKg: vuaStockTotalKg,
      stockByFruit: vuaStockByFruit,
      openOrdersCount: Array.isArray(vuaObj?.orders) ? vuaObj.orders.length : 0,
      openDebtsCount: vuaOpenDebtsList.length,
      openDebtsAmount: vuaOpenDebtsAmt,
      regularsCount: Array.isArray(vuaObj?.regulars) ? vuaObj.regulars.length : 0,
      historyCount: Array.isArray(vuaObj?.history) ? vuaObj.history.length : 0,
    },
    xuong: {
      open: xuongOpen,
      openedDay: Math.max(0, Math.floor(Number(xuongObj?.openedDay) || 0)),
      brandName: String(xuongObj?.brand?.name || ''),
      brandRep: Math.round(Number(xuongObj?.brandRep) || 0),
      cleanliness: Math.round(Number(xuongObj?.cleanliness) || 0),
      licenceUntilDay: Math.max(0, Math.floor(Number(xuongObj?.licence?.untilDay) || 0)),
      closedUntil: Math.max(0, Math.floor(Number(xuongObj?.licence?.closedUntil) || 0)),
      workers: Math.max(0, Math.floor(Number(xuongObj?.workers) || 0)),
      staffIds: xuongStaffIds,
      machineIds: xuongMachineIds,
      stockPacksTotal: xuongStockExtracted.totalQty,
      stockItems: xuongStockExtracted.items.slice(0, 25),
      activeContractsCount: Array.isArray(xuongObj?.contracts) ? xuongObj.contracts.length : 0,
      unpaidDeliveriesCount: xuongUnpaidDeliveries.length,
      unpaidDeliveriesAmount: xuongUnpaidDeliveriesAmt,
      giftOrdersCount: Array.isArray(xuongObj?.giftOrders) ? xuongObj.giftOrders.length : 0,
      totals: xuongObj?.totals && typeof xuongObj.totals === 'object' ? xuongObj.totals : null,
    },
    chuoi: {
      open: chuoiOpen,
      openedDay: Math.max(0, Math.floor(Number(chuoiObj?.openedDay) || 0)),
      awareness: Math.round(Number(chuoiObj?.awareness) || 0),
      fund: Math.max(0, Math.round(Number(chuoiObj?.fund) || 0)),
      priceLevel: String(chuoiObj?.priceLevel || 'standard'),
      slots: Math.max(0, Math.floor(Number(chuoiObj?.slots) || 0)),
      okWeeks: Math.max(0, Math.floor(Number(chuoiObj?.okWeeks) || 0)),
      activePointsCount: chuoiActivePointsCount,
      totalPointsCount: chuoiPointsRaw.length,
      pointsList: chuoiPointsList,
      leadsCount: Array.isArray(chuoiObj?.leads) ? chuoiObj.leads.length : 0,
      kolRunningCount: Array.isArray(safeState.kol?.running) ? safeState.kol.running.length : 0,
      kolResultsCount: Array.isArray(safeState.kol?.results) ? safeState.kol.results.length : 0,
    },
    port: {
      open: portOpen,
      openedDay: Math.max(0, Math.floor(Number(portObj?.openedDay) || 0)),
      exportRep: Math.max(0, Math.round(Number(portObj?.exportRep) || 0)),
      autoLoad: Boolean(portObj?.autoLoad),
      equips: portObj?.equips && typeof portObj.equips === 'object' ? portObj.equips : {},
      cratesCount: portCratesRaw.length,
      cratesTotalUnits: portCratesTotalUnits,
      shipsCount: portShipsRaw.length,
      shipsList: portShipsList,
      medals: portObj?.medals && typeof portObj.medals === 'object' ? portObj.medals : {},
      stats: portObj?.stats && typeof portObj.stats === 'object' ? portObj.stats : null,
    },
  };

  // Thư báo, Lì xì & Xổ số trên RTDB
  const ntClaimedObj = rtdbReferrals?.ntClaimed && typeof rtdbReferrals.ntClaimed === 'object' ? rtdbReferrals.ntClaimed : {};
  const ntClaimedIds = Object.keys(ntClaimedObj).filter((k) => ntClaimedObj[k]);
  const lixiHistoryRaw = Array.isArray(rtdbReferrals?.lixiHistory)
    ? rtdbReferrals.lixiHistory
    : rtdbReferrals?.lixiHistory && typeof rtdbReferrals.lixiHistory === 'object'
      ? Object.values(rtdbReferrals.lixiHistory)
      : [];
  let lixiHistoryTotalMoney = 0;
  let lixiHistoryTotalFruit = 0;
  for (const item of lixiHistoryRaw) {
    if (!item || typeof item !== 'object') continue;
    lixiHistoryTotalMoney += Math.max(0, Math.round(Number(item.amount || item.money) || 0));
    lixiHistoryTotalFruit += Math.max(0, Math.floor(Number(item.fruit || item.coupon) || 0));
  }
  const lotteryTicketsRaw = Array.isArray(rtdbReferrals?.lotteryTickets)
    ? rtdbReferrals.lotteryTickets
    : rtdbReferrals?.lotteryTickets && typeof rtdbReferrals.lotteryTickets === 'object'
      ? Object.values(rtdbReferrals.lotteryTickets)
      : [];
  const lotteryClaimedObj =
    rtdbReferrals?.lotteryClaimed && typeof rtdbReferrals.lotteryClaimed === 'object'
      ? rtdbReferrals.lotteryClaimed
      : {};
  const lotteryClaimedKeys = Object.keys(lotteryClaimedObj).filter((k) => lotteryClaimedObj[k]);

  const acGrants = rtdbReferrals?.acGrants && typeof rtdbReferrals.acGrants === 'object' ? rtdbReferrals.acGrants : null;
  const refCode = typeof rtdbReferrals?.code === 'string' ? rtdbReferrals.code : '';
  const refCount = Math.max(0, Math.floor(Number(rtdbReferrals?.count) || 0));
  const friendsListRaw = Array.isArray(rtdbReferrals?.friendsList)
    ? rtdbReferrals.friendsList
    : rtdbReferrals?.friendsList && typeof rtdbReferrals.friendsList === 'object'
      ? Object.entries(rtdbReferrals.friendsList).map(([fUid, fVal]) =>
          fVal && typeof fVal === 'object' ? { uid: fUid, ...fVal } : { uid: fUid },
        )
      : [];
  const friendsCount = friendsListRaw.length;
  const friendsDetails = friendsListRaw.slice(0, 30).map((f) => ({
    uid: String(f?.uid || ''),
    shopName: String(f?.shopName || f?.name || f?.uid || 'Bạn bè'),
    level: Math.max(0, Math.floor(Number(f?.level) || 0)),
    day: Math.max(0, Math.floor(Number(f?.day) || 0)),
    money: Math.max(0, Math.round(Number(f?.money) || 0)),
  }));
  const friendOutReqsObj =
    rtdbReferrals?.friendOutRequests && typeof rtdbReferrals.friendOutRequests === 'object'
      ? rtdbReferrals.friendOutRequests
      : {};
  const friendOutRequestsCount = Object.keys(friendOutReqsObj).filter((k) => friendOutReqsObj[k]).length;

  const gcAppliedObj = mh?.gcApplied && typeof mh.gcApplied === 'object' ? mh.gcApplied : {};
  const gcRtdbList = Object.keys(rtdbReferrals || {}).filter((k) => k.startsWith('gc_') && rtdbReferrals[k]);

  const firestoreAccountMeta = accountDoc
    ? {
        ownerUid: accountDoc.ownerUid,
        fingerprint: accountDoc.fingerprint,
        shopName: accountDoc.shopName,
        day: accountDoc.day,
        money: accountDoc.money,
        level: accountDoc.level,
        revision: accountDoc.revision,
        savedAt: accountDoc.savedAt,
        createdAt: accountDoc.createdAt,
        updatedAt: accountDoc.updatedAt,
        saveCodeLength: accountDoc.saveCode ? accountDoc.saveCode.length : 0,
        saveCode: accountDoc.saveCode || '',
      }
    : null;

  const effectiveDay = auditSnap?.day || accountDoc?.day || Number(rtdbCloudBackup?.day) || Number(lbGlobalEntry?.day) || 1;
  const serverMoneyGranted = Math.max(0, Math.round(Number(acGrants?.money) || 0));
  const serverFruitGranted = Math.max(0, Math.floor(Number(acGrants?.fruit) || 0));
  const selfEarnedFruit = auditSnap ? auditSnap.fruitTotalWealth - serverFruitGranted : 0;
  const avgDailyWealthExGrants =
    auditSnap && effectiveDay > 0 ? Math.round((auditSnap.totalWealth - serverMoneyGranted) / effectiveDay) : 0;

  const inspectVerdict = computeAdminInspectVerdict({
    auditSnap,
    safeState,
    mh,
    homeLot,
    homeDecor,
    effectiveDay,
    serverMoneyGranted,
    serverFruitGranted,
    matchingSecurityReports,
    lbGlobalEntry,
    isBanned,
  });

  const summary = {
    identity: {
      uid: targetUid,
      resolvedFrom: resolved.resolvedFrom || 'uid',
      hasFirestoreAccount: Boolean(accountDoc),
      hasRtdbBackup: Boolean(rtdbCloudBackup?.saveCode),
      saveSource,
      hasDecodedSave: Boolean(decodedSave),
      shopName: String(
        safeState.meta?.shopName ||
          accountDoc?.shopName ||
          rtdbCloudBackup?.shopName ||
          lbGlobalEntry?.shopName ||
          lbDecorEntry?.shopName ||
          matchingSecurityReports[0]?.shopName ||
          'Tiệm Trái Cây',
      ),
      owner: safeState.meta?.owner === 'chi' ? 'chi' : safeState.meta?.owner === 'anh' ? 'anh' : '',
      fingerprint: accountDoc?.fingerprint || rtdbCloudBackup?.fingerprint || String(safeState.meta?.fingerprint || ''),
      seed: safeState.seed ?? null,
      revision: accountDoc?.revision ?? rtdbCloudBackup?.revision ?? (Number(safeState.meta?.cloudRevision) || 0),
      createdAt: accountDoc?.createdAt || Number(safeState.meta?.createdAt) || 0,
      savedAt: accountDoc?.savedAt || rtdbCloudBackup?.savedAt || Number(safeState.meta?.savedAt || safeState.meta?.lastSavedAt) || 0,
      updatedAt: accountDoc?.updatedAt || rtdbReferrals?.updatedAt || 0,
      playTimeSec: Math.max(0, Math.floor(Number(safeState.meta?.playTimeSec) || 0)),
      peakMoney: Math.max(0, Math.round(Number(safeState.meta?.peakMoney) || 0)),
      isBanned,
      isHiddenFromLb,
      lbGlobalRank,
      lbGlobalMoney: lbGlobalEntry ? Number(lbGlobalEntry.money) || 0 : null,
      lbDecorRank,
      lbDecorScore: lbDecorEntry ? Number(lbDecorEntry.decor) || 0 : null,
    },
    diagnostics: {
      hasSaveData: Boolean(auditSnap),
      hasWeirdCashDecimal: Boolean(auditSnap?.hasWeirdCashDecimal),
      invalidDeposit: Boolean(auditSnap?.invalidDeposit),
      invalidDebt: Boolean(auditSnap?.invalidDebt),
      structuralIssues: auditSnap
        ? [
            !Number.isFinite(auditSnap.rawCash) ? 'Tiền mặt bị NaN/Infinity' : '',
            !Number.isFinite(auditSnap.rawDay) ? 'Ngày chơi bị NaN/Infinity' : '',
            !Number.isFinite(auditSnap.rawLevel) ? 'Cấp tiệm bị NaN/Infinity' : '',
            !Number.isFinite(auditSnap.rawFruit) ? 'Vé Fruit bị NaN/Infinity' : '',
            auditSnap.hasWeirdCashDecimal ? `Tiền mặt có số thập phân lẻ RAM (${auditSnap.rawCash})` : '',
            auditSnap.invalidDeposit
              ? `Sổ tiết kiệm bất hợp lệ (${auditSnap.invalidDepositLabel || formatAuditMoneyValue(auditSnap.rawBankDeposits)})`
              : '',
            auditSnap.invalidDebt
              ? `Khoản vay NH bất hợp lệ (${auditSnap.invalidDebtLabel || formatAuditMoneyValue(auditSnap.rawBankDebt)} ở Cấp ${auditSnap.level})`
              : '',
            auditSnap.cash < -500_000_000 ? `Tiền mặt âm quá ngưỡng (${Math.round(auditSnap.cash).toLocaleString('vi-VN')}đ)` : '',
            auditSnap.bankDeposits < 0 ? `Tiền gửi NH âm (${Math.round(auditSnap.bankDeposits).toLocaleString('vi-VN')}đ)` : '',
            auditSnap.fruitBalance < 0 ? `Số dư Vé Fruit âm (${auditSnap.fruitBalance.toLocaleString('vi-VN')})` : '',
            auditSnap.day < 1 || auditSnap.day > 5000 ? `Ngày chơi vượt khung (${auditSnap.day})` : '',
            auditSnap.level < 1 || auditSnap.level > 10 ? `Cấp tiệm vượt khung (${auditSnap.level})` : '',
          ].filter(Boolean)
        : [],
      impossibleFlags: auditSnap
        ? !Number.isFinite(auditSnap.rawCash) ||
          !Number.isFinite(auditSnap.rawDay) ||
          !Number.isFinite(auditSnap.rawLevel) ||
          !Number.isFinite(auditSnap.rawFruit) ||
          Boolean(auditSnap.hasWeirdCashDecimal) ||
          Boolean(auditSnap.invalidDeposit) ||
          Boolean(auditSnap.invalidDebt) ||
          auditSnap.cash < -500_000_000 ||
          auditSnap.bankDeposits < 0 ||
          auditSnap.fruitBalance < 0 ||
          auditSnap.day < 1 ||
          auditSnap.day > 5000 ||
          auditSnap.level < 1 ||
          auditSnap.level > 10
        : false,
      lbMoneyGap:
        auditSnap && lbGlobalEntry && typeof lbGlobalEntry.money === 'number'
          ? Math.round(auditSnap.cash - Number(lbGlobalEntry.money))
          : null,
      serverMoneyGranted,
      serverFruitGranted,
      selfEarnedWealth: auditSnap ? Math.round(auditSnap.totalWealth - serverMoneyGranted) : 0,
      avgDailyWealthExGrants,
      selfEarnedFruit,
      estLegitDailyShopFruitMax: effectiveDay * 5 + 150,
      securityReportsCount: matchingSecurityReports.length,
      verdict: inspectVerdict,
    },
    finance: auditSnap
      ? {
          cash: auditSnap.cash,
          bankDeposits:
            auditSnap.invalidDeposit && Number.isFinite(auditSnap.rawBankDeposits)
              ? Math.min(1e30, auditSnap.rawBankDeposits)
              : auditSnap.bankDeposits,
          bankDebt:
            auditSnap.invalidDebt && Number.isFinite(auditSnap.rawBankDebt)
              ? Math.min(1e15, auditSnap.rawBankDebt)
              : auditSnap.bankDebt,
          overdraftDebt: odDrawnAmt,
          overdraftDetails: odObj
            ? {
                open: Boolean(odObj.open),
                drawn: odDrawnAmt,
                daysLeft: Math.max(0, Math.floor(Number(odObj.daysLeft) || 0)),
                mustZeroBy: Math.max(0, Math.floor(Number(odObj.mustZeroBy) || 0)),
                late: Math.max(0, Math.floor(Number(odObj.late) || 0)),
              }
            : null,
          badDebtUntil: Math.max(0, Math.floor(Number(safeState.bank?.badDebtUntil) || 0)),
          depositsCount: depositsList.length,
          depositsList: depositsDetails,
          activeLoansCount: activeLoansList.length,
          loansCount: loansList.length,
          activeLoansList: activeLoansDetails,
          netLiquid: auditSnap.netLiquid,
          shopAssetValue: auditSnap.shopAssetValue,
          breakdown: auditSnap.assetBreakdown,
          totalWealth: auditSnap.totalWealth,
          reputation: Math.round(Number(safeState.reputation) || 0),
          day: auditSnap.day,
          level: auditSnap.level,
          totalServed: Math.max(0, Math.floor(Number(safeState.totalServed) || 0)),
          fruitBalance: auditSnap.fruitBalance,
          houseFruitSpent: auditSnap.fruitTotalWealth - auditSnap.fruitBalance,
          fruitTotalWealth: auditSnap.fruitTotalWealth,
          lotMoneyPaid: auditSnap.lotMoneyPaid || 0,
          lotCouponPaid: auditSnap.lotCouponPaid || 0,
          lotCouponTiersCount: auditSnap.lotCouponTiersCount || 0,
          decorMoneyPaid: auditSnap.decorMoneyPaid,
          decorCouponPaid: auditSnap.decorCouponPaid,
          tax: taxObj
            ? {
                credit: Math.max(0, Math.round(Number(taxObj.credit) || 0)),
                debt: Math.max(0, Math.round(Number(taxObj.debt) || 0)),
                declarationsCount: Array.isArray(taxObj.declarations) ? taxObj.declarations.length : 0,
              }
            : null,
          mom: {
            sent: Math.max(0, Math.round(Number(safeState.econ?.mom?.sent) || 0)),
            doneGoalsCount: momDoneGoals.length,
            doneGoalsPaidTotal: momDonePaidTotal,
            doneGoals: momDoneGoals,
          },
        }
      : null,
    acGrants: acGrants
      ? {
          money: serverMoneyGranted,
          fruit: serverFruitGranted,
          ackedMoney: Math.round(Number(acGrants.ackedMoney) || 0),
          ackedFruit: Math.floor(Number(acGrants.ackedFruit) || 0),
          unackedMoney: Math.max(
            0,
            serverMoneyGranted - Math.round(Number(acGrants.ackedMoney) || 0),
          ),
          unackedFruit: Math.max(
            0,
            serverFruitGranted - Math.floor(Number(acGrants.ackedFruit) || 0),
          ),
          updatedAt: Number(acGrants.updatedAt) || 0,
          raw: acGrants,
        }
      : null,
    shop: {
      activeBranch: isBranch2Active ? 'branch2' : 'main',
      branch2DistrictId: String(branch2Obj?.districtId || ''),
      employeeCount: hiredEmployees.length,
      employeesList: hiredEmployees.slice(0, 40),
      equipmentCount: ownedEquipment.length,
      equipmentIds: ownedEquipment,
      mainEquipmentIds,
      branch2EquipmentIds,
      generatorIds: safeState.econ?.power?.generators ? Object.values(safeState.econ.power.generators) : [],
      generatorsDetails,
      petActive: safeState.pets?.active || '',
      petsOwned: Array.isArray(safeState.pets?.owned) ? safeState.pets.owned : [],
      wardrobeSummary,
      inventoryCount: inventoryItems.length,
      inventoryTotalQty,
      inventoryItems: inventoryItems.slice(0, 40),
      mainInventoryCount: mainInvExtracted.items.length,
      mainInventoryTotalQty: mainInvExtracted.totalQty,
      mainInventoryItems: mainInvExtracted.items.slice(0, 40),
      learnedRecipesCount: Array.isArray(safeState.learnedRecipes) ? safeState.learnedRecipes.length : 0,
      learnedRecipesList: Array.isArray(safeState.learnedRecipes) ? safeState.learnedRecipes.slice(0, 60) : [],
      appMainJoined: Boolean(mainAppObj?.joined),
      appMainRating: Number(mainAppObj?.rating) || 0,
      appMainRatingCount: Math.max(0, Math.floor(Number(mainAppObj?.ratingCount) || 0)),
      premisesOwned: safeState.econ?.premises?.owned ? Object.keys(safeState.econ.premises.owned) : [],
      premisesDetails,
      orchardsCount,
      orchardSharesTotal,
      orchardsList,
      lixiBagCount: Array.isArray(safeState.meta?.lixiBag) ? safeState.meta.lixiBag.length : 0,
      rtdbLixiBagCount: Array.isArray(rtdbReferrals?.lixiBag) ? rtdbReferrals.lixiBag.length : 0,
      lixiOpenedCount: Math.max(0, Math.floor(Number(rtdbReferrals?.lixiOpened) || 0)),
      lixiHistoryCount: lixiHistoryRaw.length,
      lixiHistoryTotalMoney,
      lixiHistoryTotalFruit,
      lotteryTicketsCount: lotteryTicketsRaw.length,
      lotteryTicketsList: lotteryTicketsRaw.slice(0, 20),
      lotteryClaimedCount: lotteryClaimedKeys.length,
      ntClaimedCount: ntClaimedIds.length,
    },
    enterprises: enterprisesSummary,
    house: {
      owned: Boolean(homeLot?.owned || homeLot?.built),
      built: Boolean(homeLot?.built),
      tier: homeLot?.built ? Math.max(0, Math.floor(Number(homeLot.tier) || 0)) : 0,
      houseLevel: homeLot?.built ? Math.max(1, Math.floor(Number(homeLot.tier) || 0) + 1) : 0,
      building: Boolean(homeLot?.build && Number.isInteger(homeLot.build.to)),
      buildToLevel: homeLot?.build && Number.isInteger(homeLot.build.to) ? Number(homeLot.build.to) + 1 : 0,
      lotMoneyPaid: auditSnap?.lotMoneyPaid || 0,
      lotCouponPaid: auditSnap?.lotCouponPaid || 0,
      lotCouponTiersCount: auditSnap?.lotCouponTiersCount || 0,
      decorLevel: Math.max(0, Math.floor(Number(homeDecor?.p?.level) || 0)),
      decorScore: Math.max(0, Math.round(Number(homeDecor?.p?.best) || 0)),
      decorBank: Math.max(0, Math.floor(Number(homeDecor?.p?.bank) || 0)),
      decorBp: Math.max(0, Math.floor(Number(homeDecor?.p?.bp) || 0)),
      decorBt: Math.max(0, Math.floor(Number(homeDecor?.p?.bt) || 0)),
      decorMp: Math.max(0, Math.round(Number(homeDecor?.p?.mp) || 0)),
      decorCs: Math.max(0, Math.floor(Number(homeDecor?.p?.cs) || 0)),
      pullSeqLocal: Math.max(0, Math.floor(Number(homeDecor?.p?.hs) || 0)),
      pullSeqServer: Math.max(0, Math.floor(Number(rtdbReferrals?.housePullState?.seq) || 0)),
      freePullDayServer: String(rtdbReferrals?.housePullState?.freePullDay || ''),
      roomStyle: homeDecor?.r && typeof homeDecor.r === 'object' ? homeDecor.r : null,
      furnitureUniqueCount,
      furnitureTotalQty,
      topFurnitureItems: topFurnitureItems.slice(0, 30),
      catsCount: roomCatsList.length,
      shopCatsCount: allPetCatsRaw.length,
      catTierCounts: roomCatTierCounts,
      bagCatTierCounts,
      catDailyRate,
      catKeepersCount: keepersRaw.length,
      keepersList: keepersRaw.slice(0, 10),
      cats: roomCatsList.slice(0, 40),
      hcp: mh?.bag?.hcp || null,
      ccp: mh?.bag?.ccp || null,
      hrw: mh?.bag?.hrw || null,
      hearts: Math.max(0, Math.floor(Number(rtdbVisitMeta?.hearts) || 0)),
      visits: Math.max(0, Math.floor(Number(rtdbVisitMeta?.visits) || 0)),
      gcAppliedLocal: Object.keys(gcAppliedObj),
      gcClaimedServer: gcRtdbList.map((k) => k.slice(3)),
    },
    socialAndEvents: {
      refCode,
      refCount,
      claimedReferralMilestones: Array.isArray(safeState.meta?.claimedReferralMilestones)
        ? safeState.meta.claimedReferralMilestones
        : [],
      referredByUid: String(rtdbReferrals?.referredByUid || ''),
      referredByCode: String(rtdbReferrals?.referredByCode || ''),
      friendsCount,
      friendsList: friendsDetails,
      friendOutRequestsCount,
      ownedRings: Array.isArray(safeState.meta?.ownedRings) ? safeState.meta.ownedRings : [],
      coupleClaimedMilestones: Array.isArray(safeState.meta?.coupleClaimedMilestones)
        ? safeState.meta.coupleClaimedMilestones
        : [],
      coupleState: rtdbReferrals?.coupleState || null,
      serverEvent:
        rtdbReferrals?.evId || rtdbReferrals?.evCust || rtdbReferrals?.evWish
          ? {
              evId: String(rtdbReferrals.evId || ''),
              evCust: Math.max(0, Math.floor(Number(rtdbReferrals.evCust) || 0)),
              evClaimed:
                rtdbReferrals.evClaimed && typeof rtdbReferrals.evClaimed === 'object'
                  ? Object.keys(rtdbReferrals.evClaimed).filter((k) => rtdbReferrals.evClaimed[k])
                  : [],
              evWish: String(rtdbReferrals.evWish || ''),
              evPrayDate: String(rtdbReferrals.evPrayDate || ''),
              evPrayUsed: Math.max(0, Math.floor(Number(rtdbReferrals.evPrayUsed) || 0)),
            }
          : null,
      temple: rtdbTemple || null,
      raceStreak: raceStreakRaw || null,
      caro: caroRaw || null,
      masoi: masoiRaw || null,
      masoiSeasonRewards: masoiSeasonRaw || null,
    },
    securityReportsCount: matchingSecurityReports.length,
    securityReports: matchingSecurityReports,
  };

  return {
    status: 200,
    body: {
      ok: true,
      mode: 'detail',
      targetUid,
      summary,
      rawDocs: {
        firestoreAccount: firestoreAccountMeta,
        rtdbAccountBackup: rtdbCloudBackup,
        decodedSave,
        rtdbReferrals,
        rtdbTemple,
        rtdbVisitMeta,
        rtdbGames: {
          raceStreak: raceStreakRaw,
          caro: caroRaw,
          masoi: masoiRaw,
          masoiSeasonRewards: masoiSeasonRaw,
        },
        leaderboards: {
          globalRank: lbGlobalRank,
          globalEntry: lbGlobalEntry,
          decorRank: lbDecorRank,
          decorEntry: lbDecorEntry,
        },
        securityReports: matchingSecurityReports,
      },
      serverTime: Date.now(),
    },
  };
}

async function handleAdminPlayerInspect(request, env, user, ctx) {
  const guard = await requireAdminGuard(request, env, user, { requireStepUpPin: false });
  if (!guard.ok) return guard.response;
  const url = new URL(request.url);
  const rawQuery = url.searchParams.get('q') || url.searchParams.get('uid') || '';
  const result = await runAdminInspectCore(env, rawQuery, ctx);
  return jsonResp(request, result.body, result.status || 200);
}

// ============================================================================
// 1.5 ADMIN: THU HỒI TIỀN & VÉ FRUIT TRỰC TIẾP TRÊN CLOUD (/api/admin/clawback)
// ============================================================================

async function handleAdminClawback(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const guard = await requireAdminGuard(request, env, user, {
    requireStepUpPin: true,
    bodyPin: body?.adminPin,
  });
  if (!guard.ok) return guard.response;
  const targetUid = String(body.targetUid || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid)) {
    return jsonResp(request, { ok: false, error: 'UID tài khoản mục tiêu không hợp lệ.' }, 400);
  }

  const rawMoney = Number(body.deductMoney);
  const rawFruit = Number(body.deductFruit);
  const deductMoney =
    Number.isFinite(rawMoney) && rawMoney > 0 ? Math.min(1e30, Math.round(rawMoney)) : 0;
  const deductFruit =
    Number.isFinite(rawFruit) && rawFruit > 0 ? Math.min(1_000_000_000_000_000, Math.floor(rawFruit)) : 0;
  if (deductMoney <= 0 && deductFruit <= 0) {
    return jsonResp(
      request,
      { ok: false, error: 'Vui lòng nhập số Tiền hoặc số Vé Fruit cần thu hồi lớn hơn 0.' },
      400,
    );
  }

  const rawMoneySource = typeof body.moneySource === 'string' ? body.moneySource.trim() : '';
  const moneySource =
    rawMoneySource === 'cash_only' ||
    rawMoneySource === 'cash_then_bank' ||
    rawMoneySource === 'bank_only'
      ? rawMoneySource
      : Boolean(body.includeBankDeposits)
        ? 'cash_then_bank'
        : 'cash_only';
  const sendNotice = body.sendNotice !== false;
  const operationId =
    typeof body.operationId === 'string' && /^[a-zA-Z0-9_.:-]{6,80}$/.test(body.operationId.trim())
      ? body.operationId.trim()
      : `cb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const [accountDoc, rtdbBackupRaw] = await Promise.all([
    readAccountDocServer(env, targetUid).catch(() => null),
    rtdbGet(env, `referrals/${targetUid}/cloudSave`).catch(() => null),
  ]);

  if (accountDoc && operationId && accountDoc.lastClawbackOpId === operationId) {
    return jsonResp(request, {
      ok: true,
      idempotent: true,
      targetUid,
      revision: accountDoc.revision,
      adminSyncRevision: accountDoc.adminSyncRevision || accountDoc.revision,
      serverTime: Date.now(),
    });
  }

  const rtdbBackup =
    rtdbBackupRaw && typeof rtdbBackupRaw === 'object' && typeof rtdbBackupRaw.saveCode === 'string' && rtdbBackupRaw.saveCode
      ? rtdbBackupRaw
      : null;

  const fsRev = Math.max(0, Math.floor(Number(accountDoc?.revision) || 0));
  const rtRev = Math.max(0, Math.floor(Number(rtdbBackup?.revision) || 0));
  const fsTime = Math.max(0, Math.floor(Number(accountDoc?.savedAt || accountDoc?.updatedAt) || 0));
  const rtTime = Math.max(0, Math.floor(Number(rtdbBackup?.savedAt || rtdbBackup?.updatedAtMs) || 0));

  let sourceDoc = accountDoc;
  if (rtdbBackup && (!accountDoc?.saveCode || rtRev > fsRev || (rtRev === fsRev && rtTime > fsTime))) {
    sourceDoc = {
      ownerUid: String(rtdbBackup.ownerUid || targetUid),
      fingerprint: String(rtdbBackup.fingerprint || accountDoc?.fingerprint || ''),
      shopName: String(rtdbBackup.shopName || accountDoc?.shopName || 'Tiệm Trái Cây'),
      day: Math.max(1, Math.floor(Number(rtdbBackup.day) || 1)),
      money: Math.round(Number(rtdbBackup.money) || 0),
      level: Math.max(1, Math.floor(Number(rtdbBackup.level) || 1)),
      saveCode: rtdbBackup.saveCode,
      revision: rtRev,
      adminSyncRevision: Math.max(0, Math.floor(Number(accountDoc?.adminSyncRevision) || 0)),
      savedAt: rtTime,
      _createdAtRaw: accountDoc?._createdAtRaw || '',
    };
  }

  if (!sourceDoc || !sourceDoc.saveCode) {
    return jsonResp(
      request,
      { ok: false, error: 'Tài khoản này chưa có bản lưu Đám mây nên không thể thu hồi.' },
      404,
    );
  }

  const decoded = await decodeSaveCodeServer(sourceDoc.saveCode);
  if (!decoded || typeof decoded !== 'object') {
    return jsonResp(request, { ok: false, error: 'Không thể giải mã bản lưu Đám mây của tài khoản này.' }, 500);
  }

  const rawCash = Number(decoded.money);
  const safeCash = Number.isFinite(rawCash) ? Math.round(rawCash) : 0;
  const positiveCash = Math.max(0, safeCash);
  let remainingMoney = deductMoney;
  let deductedCash = 0;
  let afterCash = safeCash;
  if (moneySource !== 'bank_only') {
    deductedCash = Math.min(positiveCash, remainingMoney);
    afterCash = safeCash - deductedCash;
    remainingMoney -= deductedCash;
    if (deductedCash > 0) {
      decoded.money = afterCash;
    }
  }

  const rawDeposits = Array.isArray(decoded.bank?.deposits) ? decoded.bank.deposits : [];
  let beforeBankDeposits = 0;
  for (const dep of rawDeposits) {
    const amt = Number(dep?.amount);
    if (Number.isFinite(amt) && amt > 0) beforeBankDeposits += Math.round(amt);
  }
  const shouldDeductBank = moneySource === 'bank_only' || moneySource === 'cash_then_bank';
  let deductedBankDeposits = 0;
  let afterBankDeposits = beforeBankDeposits;
  if (shouldDeductBank && remainingMoney > 0 && rawDeposits.length > 0) {
    const keptDeposits = [];
    let keptTotal = 0;
    for (const dep of rawDeposits) {
      if (!dep || typeof dep !== 'object') continue;
      const amt = Number(dep.amount);
      if (!Number.isFinite(amt) || amt <= 0) continue;
      const roundedAmt = Math.round(amt);
      if (remainingMoney > 0) {
        const take = Math.min(roundedAmt, remainingMoney);
        const left = roundedAmt - take;
        deductedBankDeposits += take;
        remainingMoney -= take;
        if (left > 0) {
          keptDeposits.push({ ...dep, amount: left });
          keptTotal += left;
        }
      } else {
        keptDeposits.push(dep);
        keptTotal += roundedAmt;
      }
    }
    if (decoded.bank && typeof decoded.bank === 'object') {
      decoded.bank.deposits = keptDeposits;
    }
    afterBankDeposits = keptTotal;
  }
  const totalDeductedMoney = deductedCash + deductedBankDeposits;

  const mh = decoded.meta?.home && typeof decoded.meta.home === 'object' ? decoded.meta.home : null;
  const hasExplicitCoupon = Boolean(mh?.bag && mh.bag.coupon !== undefined);
  const beforeFruit = hasExplicitCoupon
    ? Math.max(0, Math.floor(Number(mh.bag.coupon) || 0))
    : 150;
  const deductedFruit = Math.min(beforeFruit, deductFruit);
  const afterFruit = beforeFruit - deductedFruit;

  if (totalDeductedMoney <= 0 && deductedFruit <= 0) {
    const balanceHint =
      moneySource === 'bank_only'
        ? `${beforeBankDeposits.toLocaleString('vi-VN')}đ tiền gửi ngân hàng`
        : `${safeCash.toLocaleString('vi-VN')}đ tiền mặt${moneySource === 'cash_then_bank' ? ` (${beforeBankDeposits.toLocaleString('vi-VN')}đ gửi NH)` : ''}`;
    return jsonResp(
      request,
      {
        ok: false,
        error: `Tài khoản hiện có ${balanceHint} và ${beforeFruit.toLocaleString('vi-VN')} Vé Fruit nên không còn số dư khả dụng để thu hồi.`,
      },
      400,
    );
  }

  const nowMs = Date.now();
  const stateRev = Math.max(0, Math.floor(Number(decoded.meta?.cloudRevision) || 0));
  const prevAdminSyncRev = Math.max(0, Math.floor(Number(accountDoc?.adminSyncRevision) || 0));
  const nextRevision = Math.max(fsRev, rtRev, stateRev, prevAdminSyncRev) + 1;

  if (!decoded.meta || typeof decoded.meta !== 'object') {
    decoded.meta = {};
  }
  if (deductedFruit > 0) {
    if (!decoded.meta.home || typeof decoded.meta.home !== 'object') {
      decoded.meta.home = {};
    }
    if (!decoded.meta.home.bag || typeof decoded.meta.home.bag !== 'object') {
      decoded.meta.home.bag = {};
    }
    decoded.meta.home.bag.coupon = afterFruit;
  }
  decoded.meta.ownerUid = targetUid;
  decoded.meta.cloudRevision = nextRevision;
  decoded.meta.savedAt = nowMs;
  decoded.meta.lastSavedAt = nowMs;

  const nextSaveCode = await encodeSaveCodeServer(decoded);
  if (!nextSaveCode || nextSaveCode.length > 900000) {
    return jsonResp(request, { ok: false, error: 'Đóng gói lại bản lưu thất bại (quá dung lượng).' }, 500);
  }
  const verifyDecoded = await decodeSaveCodeServer(nextSaveCode);
  if (!verifyDecoded) {
    return jsonResp(request, { ok: false, error: 'Kiểm tra toàn vẹn bản lưu sau khi chỉnh sửa thất bại.' }, 500);
  }

  const nextSnap = extractSaveAuditSnapshot(decoded);
  const shopName =
    String(nextSnap?.shopName || sourceDoc.shopName || 'Tiệm Trái Cây').trim().slice(0, 80) || 'Tiệm Trái Cây';
  const day = Math.max(1, Math.min(100000, Math.floor(Number(nextSnap?.day ?? sourceDoc.day) || 1)));
  const level = Math.max(1, Math.min(1000, Math.floor(Number(nextSnap?.level ?? sourceDoc.level) || 1)));
  const moneyForDoc = Math.max(-1000000000, Math.min(1000000000000, Math.round(afterCash)));
  const fingerprint =
    String(sourceDoc.fingerprint || '').trim() ||
    `fp_${String(decoded.seed ?? '0')}_${String(decoded.meta?.createdAt ?? nowMs)}`;

  await writeAccountDocServer(
    env,
    targetUid,
    {
      fingerprint,
      shopName,
      day,
      money: moneyForDoc,
      level,
      saveCode: nextSaveCode,
      revision: nextRevision,
      adminSyncRevision: nextRevision,
      serverSpendRev: Math.max(0, Math.floor(Number(accountDoc?.serverSpendRev) || 0)),
      pendingServerSpendMoney: 0,
      pendingServerSpendFruit: 0,
      lastClawbackOpId: operationId,
      savedAt: nowMs,
    },
    accountDoc?._createdAtRaw || '',
  );

  // Soạn thư thông báo cá nhân (NT_U_{targetUid}_{ts}-0-{hexSender}~{hexMsg})
  let noticeSent = false;
  let noticeKey = '';
  let finalNoticeMessage = '';
  if (sendNotice) {
    const cleanSender = String(body.senderName || '').trim().slice(0, 40) || 'Ban Quản Trị';
    const summaryParts = [];
    if (deductedFruit > 0) summaryParts.push(`${deductedFruit.toLocaleString('vi-VN')} Vé Fruit`);
    if (totalDeductedMoney > 0) {
      summaryParts.push(
        deductedCash <= 0 && deductedBankDeposits > 0
          ? `${totalDeductedMoney.toLocaleString('vi-VN')}đ tiền gửi ngân hàng`
          : `${totalDeductedMoney.toLocaleString('vi-VN')}đ`,
      );
    }
    let cleanMsg = String(body.noticeMessage || '').trim().slice(0, 180);
    if (!cleanMsg) {
      cleanMsg = `Ban Quản Trị đã thu hồi ${summaryParts.join(' và ')} do lỗi gửi nhầm thư hệ thống. Dữ liệu tiệm đã tự đồng bộ lại. Mong bạn thông cảm!`;
    }
    const hexSender = encodeMsgHexServer(cleanSender, 40);
    const prefix = `NT_U_${targetUid}_${nowMs}-0-${hexSender}~`;
    let hexMsg = encodeMsgHexServer(cleanMsg, 180);
    while (prefix.length + hexMsg.length > 720 && cleanMsg.length > 10) {
      cleanMsg = cleanMsg.slice(0, cleanMsg.length - 4).trimEnd() + '…';
      hexMsg = encodeMsgHexServer(cleanMsg, 180);
    }
    noticeKey = `${prefix}${hexMsg}`;
    finalNoticeMessage = cleanMsg;
  }

  const [rtdbClearRes, noticePutRes, onlineNotifiedCount] = await Promise.all([
    rtdbBackup
      ? rtdbPatch(env, `referrals/${targetUid}`, { cloudSave: null, updatedAt: nowMs }).catch(() => null)
      : Promise.resolve(null),
    sendNotice && noticeKey
      ? rtdbPut(env, `refCodes/${noticeKey}`, user.uid)
          .then(() => true)
          .catch(() => false)
      : Promise.resolve(false),
    notifyPlaySessionForceSync(env, targetUid, {
      revision: nextRevision,
      adminSyncRevision: nextRevision,
      deductedMoney: totalDeductedMoney,
      deductedFruit,
    }),
  ]);
  void rtdbClearRes;
  noticeSent = Boolean(noticePutRes);

  invalidateVisitProfileCache(targetUid, ctx);

  runBg(
    ctx,
    Promise.all([
      adjustServerGrantsAfterClawback(env, targetUid, totalDeductedMoney, deductedFruit),
      deductedCash > 0
        ? (async () => {
            try {
              const entries = await readGlobalLeaderboardEntries(env, false, ctx);
              let changed = false;
              const nextList = entries.map((e) => {
                if (e && e.uid === targetUid && Number(e.money || 0) > moneyForDoc) {
                  changed = true;
                  return { ...e, money: moneyForDoc, updatedAt: nowMs };
                }
                return e;
              });
              if (changed) {
                nextList.sort(
                  (a, b) => (b.money || 0) - (a.money || 0) || (a.updatedAt || 0) - (b.updatedAt || 0),
                );
                await writeGlobalLeaderboardEntries(env, nextList, ctx);
              }
            } catch {}
          })()
        : Promise.resolve(),
    ]),
  );

  runBg(
    ctx,
    sendAdminLogDiscordSrv(env, request, user, {
      actionCode: 'admin_clawback',
      actionLabel: 'Thu hồi tài nguyên người chơi',
      severity: 'danger',
      targetText: `${shopName || 'Tiệm Trái Cây'} (UID: ${targetUid})`,
      summary: [
        `Tiền mặt trừ: ${Number(deductedCash || 0).toLocaleString('vi-VN')}đ (còn ${Number(afterCash || 0).toLocaleString('vi-VN')}đ)`,
        deductedBankDeposits > 0
          ? `Tiết kiệm trừ: ${Number(deductedBankDeposits || 0).toLocaleString('vi-VN')}đ (còn ${Number(afterBankDeposits || 0).toLocaleString('vi-VN')}đ)`
          : '',
        deductedFruit > 0
          ? `Vé Fruit trừ: ${Number(deductedFruit || 0).toLocaleString('vi-VN')} (còn ${Number(afterFruit || 0).toLocaleString('vi-VN')})`
          : '',
        `Nguồn trừ: ${moneySource} · Gửi thư thông báo: ${noticeSent ? 'Có' : 'Không'}`,
      ]
        .filter(Boolean)
        .join('\n'),
    }),
  );

  return jsonResp(request, {
    ok: true,
    targetUid,
    shopName,
    moneySource,
    beforeCash: safeCash,
    afterCash,
    deductedCash,
    beforeBankDeposits,
    afterBankDeposits,
    deductedBankDeposits,
    totalDeductedMoney,
    beforeFruit,
    afterFruit,
    deductedFruit,
    revision: nextRevision,
    adminSyncRevision: nextRevision,
    noticeSent,
    noticeKey,
    noticeMessage: finalNoticeMessage,
    onlineNotifiedCount: Math.max(0, Number(onlineNotifiedCount) || 0),
    serverTime: nowMs,
  });
}

// ============================================================================
// 1.6 ADMIN 2FA AUTH & SERVER-VERIFIED ADMIN ACTIONS (/api/admin/auth/*, /api/admin/action)
// ============================================================================

function encodeUtf8HexFullServer(str) {
  const bytes = new TextEncoder().encode(String(str || ''));
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out || '20';
}

async function replaceRefCodesPrefixAtomically(env, prefix, newKey, newVal) {
  const q = `orderBy=%22%24key%22&startAt=%22${encodeURIComponent(prefix)}%22&endAt=%22${encodeURIComponent(`${prefix}\uf8ff`)}%22`;
  const existing = await rtdbGet(env, 'refCodes', q).catch(() => null);
  const patch = { [newKey]: newVal };
  const removedKeys = [];
  if (existing && typeof existing === 'object') {
    for (const k of Object.keys(existing)) {
      if (k.startsWith(prefix) && k !== newKey) {
        patch[k] = null;
        removedKeys.push(k);
      }
    }
  }
  await rtdbPatch(env, 'refCodes', patch);
  return { key: newKey, removedKeys };
}

function isAllowedSecReportPatchEntryServer(key, val) {
  const k = String(key || '').trim();
  if (!k || k.length > 740 || /[.#$\[\]/\s]/.test(k)) return false;
  if (k.startsWith('SEC_REP_')) return val === null;
  if (k.startsWith('SEC_RDEL_SEC_REP_')) return val === null;
  if (k.startsWith('SEC_RDEL_SCAN_')) {
    const uid = k.slice('SEC_RDEL_SCAN_'.length);
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(uid)) return false;
    return val === null || val === `UID:${uid}`;
  }
  return false;
}

async function handleAdminAuthVerify(request, env, user, ctx = null) {
  if (!user || !user.isAdmin) {
    return jsonResp(
      request,
      {
        ok: false,
        code: 'FORBIDDEN_ADMIN',
        error: 'Chỉ tài khoản Google Admin đã xác minh mới được mở khóa Cổng Quản Trị.',
      },
      403,
    );
  }
  const body = await request.json().catch(() => ({}));
  const submittedPin = request.headers.get('X-Admin-Pin') || (typeof body.pin === 'string' ? body.pin : '');
  const pinCheck = await verifyAdminPinWithLockout(request, env, user, submittedPin);
  if (!pinCheck.ok) {
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'admin_2fa_fail',
        actionLabel: 'Xác minh PIN Admin thất bại',
        severity: 'danger',
        summary: `Phát hiện lần nhập sai mã PIN Admin 2FA (HTTP ${pinCheck.response?.status || 401}).`,
      }),
    );
    return pinCheck.response;
  }

  const nowMs = Date.now();
  const signed = await signAdminSessionTokenServer(env, user.uid, nowMs);
  if (!signed) {
    return jsonResp(
      request,
      { ok: false, code: 'ADMIN_PIN_NOT_CONFIGURED', error: 'Không thể khởi tạo phiên Admin lúc này.' },
      503,
    );
  }
  runBg(
    ctx,
    sendAdminLogDiscordSrv(env, request, user, {
      actionCode: 'admin_2fa_unlock',
      actionLabel: 'Mở khóa phiên Admin 2FA thành công',
      severity: 'success',
      summary: `Đã xác minh 2FA thành công (hiệu lực ${Math.round((signed.ttlSeconds || 1200) / 60)} phút).`,
    }),
  );
  return jsonResp(request, {
    ok: true,
    sessionToken: signed.token,
    expiresAt: signed.expiresAt,
    ttlSeconds: signed.ttlSeconds,
    adminUid: user.uid,
    serverTime: nowMs,
  });
}

async function handleAdminAuthStatus(request, env, user) {
  const nowMs = Date.now();
  if (!user || !user.isAdmin) {
    return jsonResp(request, {
      ok: true,
      isAdmin: false,
      pinConfigured: Boolean(getAdminPinSecret(env)),
      sessionValid: false,
      expiresAt: 0,
      serverTime: nowMs,
    });
  }
  const sessHeader = request.headers.get('X-Admin-Session') || '';
  const sessRes = await verifyAdminSessionTokenServer(env, sessHeader, user.uid, nowMs);
  return jsonResp(request, {
    ok: true,
    isAdmin: true,
    pinConfigured: Boolean(getAdminPinSecret(env)),
    sessionValid: Boolean(sessRes.ok),
    expiresAt: sessRes.ok ? sessRes.expiresAt : 0,
    serverTime: nowMs,
  });
}

const CRITICAL_ADMIN_ACTION_SET = new Set([
  'send_notice',
  'set_ban',
  'set_server_maintenance',
]);

async function handleAdminAction(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const action = String(body.action || '').trim();
  const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};
  const requireStepUpPin = CRITICAL_ADMIN_ACTION_SET.has(action);

  const guard = await requireAdminGuard(request, env, user, {
    requireStepUpPin,
    bodyPin: body?.adminPin,
  });
  if (!guard.ok) return guard.response;

  const nowMs = Date.now();

  if (action === 'send_notice') {
    const isLixi = Boolean(payload.isLixi);
    const isRandomLixi = isLixi && Boolean(payload.isRandomLixi);
    const lixiStyle =
      payload.lixiStyle === 'gold' || payload.lixiStyle === 'jade' ? payload.lixiStyle : 'red';
    const cleanMsg =
      String(payload.message || '').trim().slice(0, 180) ||
      (isLixi ? 'Chúc Chủ Tiệm buôn may bán đắt, tiền vô như nước!' : '');
    if (!cleanMsg) {
      return jsonResp(request, { ok: false, error: 'Vui lòng nhập nội dung thông báo!' }, 400);
    }
    const rawReward = Number(payload.rewardAmount);
    const reward = isRandomLixi
      ? 20000000
      : Number.isFinite(rawReward) && rawReward > 0
        ? Math.min(1_000_000_000_000, Math.floor(rawReward))
        : 0;
    const rawFruit = Number(payload.rewardFruit);
    const rewardFruit = isLixi
      ? 0
      : Number.isFinite(rawFruit) && rawFruit > 0
        ? Math.min(10_000_000, Math.floor(rawFruit))
        : 0;
    if (isLixi && !isRandomLixi && reward <= 0) {
      return jsonResp(request, { ok: false, error: 'Vui lòng nhập số tiền trong Bao Lì Xì lớn hơn 0!' }, 400);
    }
    const cleanSender = String(payload.senderName || '').trim().slice(0, 40) || 'Ban Quản Trị';
    const cleanTarget = String(payload.targetUid || '').replace(/^UID\s*:\s*/i, '').trim();
    const isAll = !cleanTarget || cleanTarget.toUpperCase() === 'ALL';
    if (!isAll && !/^[a-zA-Z0-9_-]{3,128}$/.test(cleanTarget)) {
      return jsonResp(request, { ok: false, error: 'UID người chơi không hợp lệ!' }, 400);
    }

    const hexSender = encodeMsgHexServer(cleanSender, 40);
    let finalMsg = cleanMsg;
    const buildNoticeKey = (msgText) => {
      const hexMsg = encodeMsgHexServer(msgText, 180);
      const bodyPart = isLixi
        ? `${isRandomLixi ? 'LIXI_R_' : 'LIXI_'}${lixiStyle}~${hexSender}~${hexMsg}`
        : rewardFruit > 0
          ? `FRUIT_${rewardFruit}~${hexSender}~${hexMsg}`
          : `${hexSender}~${hexMsg}`;
      return isAll
        ? `NT_ALL_${nowMs}-${reward}-${bodyPart}`
        : `NT_U_${cleanTarget}_${nowMs}-${reward}-${bodyPart}`;
    };
    let key = buildNoticeKey(finalMsg);
    while (key.length > 720 && finalMsg.length > 10) {
      finalMsg = finalMsg.slice(0, finalMsg.length - 4).trimEnd() + '…';
      key = buildNoticeKey(finalMsg);
    }
    await rtdbPut(env, `refCodes/${key}`, user.uid);
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'send_notice',
        actionLabel: isLixi ? 'Gửi Bao Lì Xì hệ thống' : 'Gửi Thư thông báo / Quà tặng',
        severity: isAll ? 'warn' : 'info',
        targetText: isAll ? 'Toàn bộ người chơi (ALL)' : `UID: ${cleanTarget}`,
        summary: [
          `Người gửi: ${cleanSender}`,
          reward > 0 ? `Tiền quà: ${reward.toLocaleString('vi-VN')}đ${isRandomLixi ? ' (Lì xì ngẫu nhiên)' : ''}` : '',
          rewardFruit > 0 ? `Vé Fruit: +${rewardFruit.toLocaleString('vi-VN')}` : '',
          `Nội dung: ${finalMsg}`,
        ]
          .filter(Boolean)
          .join('\n'),
      }),
    );
    return jsonResp(request, { ok: true, key, serverTime: nowMs });
  }

  if (action === 'revoke_notice') {
    const noticeId = String(payload.noticeId || '').trim();
    if (!noticeId || noticeId.length > 740 || !/^NT_(ALL|U)_[a-zA-Z0-9_~-]+$/.test(noticeId)) {
      return jsonResp(request, { ok: false, error: 'Mã thư thông báo không hợp lệ.' }, 400);
    }
    await rtdbPatch(env, 'refCodes', {
      [noticeId]: null,
      [`NT_DEL_${noticeId}`]: null,
    });
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'revoke_notice',
        actionLabel: 'Thu hồi Thư thông báo',
        severity: 'warn',
        summary: `Đã thu hồi thư có mã: ${noticeId.slice(0, 140)}`,
      }),
    );
    return jsonResp(request, { ok: true, noticeId, serverTime: nowMs });
  }

  if (action === 'set_ban') {
    const targetUid = String(payload.targetUid || '').trim();
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid)) {
      return jsonResp(request, { ok: false, error: 'UID tài khoản không hợp lệ.' }, 400);
    }
    if (targetUid === user.uid) {
      return jsonResp(request, { ok: false, error: 'Không thể tự khóa tài khoản Admin!' }, 400);
    }
    const ban = Boolean(payload.ban);
    const prefix = `SEC_BAN_${targetUid}_`;
    const newKey = `${prefix}${nowMs}-${ban ? '1' : '0'}`;
    const { removedKeys } = await replaceRefCodesPrefixAtomically(env, prefix, newKey, user.uid);
    let lbEntries = null;
    if (ban) {
      const purged = await purgeUidFromAllLeaderboardsServer(env, targetUid, ctx);
      lbEntries = purged.entries;
    }
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'set_ban',
        actionLabel: ban ? 'Khóa (Ban) tài khoản người chơi' : 'Mở khóa (Unban) tài khoản',
        severity: ban ? 'danger' : 'success',
        targetText: `UID: ${targetUid}`,
        summary: ban
          ? `Đã KHÓA tài khoản ${targetUid} và gỡ khỏi BXH.`
          : `Đã MỞ KHÓA tài khoản ${targetUid}.`,
      }),
    );
    return jsonResp(request, {
      ok: true,
      key: newKey,
      removedKeys,
      ban,
      targetUid,
      entries: lbEntries,
      serverTime: nowMs,
    });
  }

  if (action === 'set_hide_lb') {
    const targetUid = String(payload.targetUid || '').trim();
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid)) {
      return jsonResp(request, { ok: false, error: 'UID tài khoản không hợp lệ.' }, 400);
    }
    const hide = Boolean(payload.hide);
    const prefix = `SEC_HIDE_${targetUid}_`;
    const newKey = `${prefix}${nowMs}-${hide ? '1' : '0'}`;
    const { removedKeys } = await replaceRefCodesPrefixAtomically(env, prefix, newKey, user.uid);
    let lbEntries = null;
    if (hide) {
      const purged = await purgeUidFromAllLeaderboardsServer(env, targetUid, ctx);
      lbEntries = purged.entries;
    }
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'set_hide_lb',
        actionLabel: hide ? 'Ẩn tài khoản khỏi BXH' : 'Hiện lại tài khoản trên BXH',
        severity: hide ? 'warn' : 'success',
        targetText: `UID: ${targetUid}`,
        summary: hide
          ? `Đã ẩn tài khoản ${targetUid} khỏi BXH.`
          : `Đã cho phép tài khoản ${targetUid} xuất hiện lại trên BXH.`,
      }),
    );
    return jsonResp(request, {
      ok: true,
      key: newKey,
      removedKeys,
      hide,
      targetUid,
      entries: lbEntries,
      serverTime: nowMs,
    });
  }

  if (action === 'set_server_maintenance') {
    const active = Boolean(payload.active);
    const defaultTitle = 'BẢO TRÌ NÂNG CẤP MÁY CHỦ';
    const defaultMsg =
      'Hệ thống đang được bảo trì và nâng cấp để mang lại trải nghiệm mượt mà hơn cho các Chủ Tiệm. Dữ liệu tiệm của bạn đã được lưu an toàn! Vui lòng quay lại sau ít phút nhé.';
    const cleanTitle = String(payload.title || defaultTitle).trim().slice(0, 100) || defaultTitle;
    let cleanMessage = String(payload.message || defaultMsg).trim().slice(0, 260) || defaultMsg;
    const cleanEndAt = active ? Math.max(0, Math.floor(Number(payload.endAt) || 0)) : 0;
    const buildMaintKey = (msgText) => {
      const hex = encodeUtf8HexFullServer(JSON.stringify({ t: cleanTitle, m: msgText, e: cleanEndAt }));
      return `SRV_MAINT_${nowMs}-${active ? '1' : '0'}-${hex}`;
    };
    let newKey = buildMaintKey(cleanMessage);
    while (newKey.length > 740 && cleanMessage.length > 20) {
      cleanMessage = cleanMessage.slice(0, cleanMessage.length - 8).trimEnd() + '…';
      newKey = buildMaintKey(cleanMessage);
    }
    const { removedKeys } = await replaceRefCodesPrefixAtomically(env, 'SRV_MAINT_', newKey, user.uid);
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'set_server_maintenance',
        actionLabel: active ? 'BẬT Bảo trì toàn máy chủ' : 'TẮT Bảo trì toàn máy chủ',
        severity: active ? 'danger' : 'success',
        summary: active ? `Tiêu đề: ${cleanTitle}\nThông báo: ${cleanMessage}` : 'Máy chủ đã mở hoạt động trở lại bình thường.',
      }),
    );
    return jsonResp(request, {
      ok: true,
      key: newKey,
      removedKeys,
      maintenance: {
        active,
        title: cleanTitle,
        message: cleanMessage,
        endAt: cleanEndAt,
        updatedAt: nowMs,
      },
      serverTime: nowMs,
    });
  }

  if (action === 'set_lottery_maintenance') {
    const maint = Boolean(payload.maint);
    const prefix = 'SEC_BAN___LOTTERY_MAINT___';
    const newKey = `${prefix}${nowMs}-${maint ? '1' : '0'}`;
    const { removedKeys } = await replaceRefCodesPrefixAtomically(env, prefix, newKey, user.uid);
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'set_lottery_maintenance',
        actionLabel: maint ? 'Tạm đóng Vé Số Kiến Thiết' : 'Mở lại Vé Số Kiến Thiết',
        severity: maint ? 'warn' : 'success',
        summary: maint ? 'Đã bật chế độ bảo trì đại lý Vé số.' : 'Đã tắt bảo trì đại lý Vé số.',
      }),
    );
    return jsonResp(request, { ok: true, key: newKey, removedKeys, maint, serverTime: nowMs });
  }

  if (action === 'set_chat_maintenance') {
    const maint = Boolean(payload.maint);
    const prefix = 'SEC_BAN___CHAT_MAINT___';
    const newKey = `${prefix}${nowMs}-${maint ? '1' : '0'}`;
    const { removedKeys } = await replaceRefCodesPrefixAtomically(env, prefix, newKey, user.uid);
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'set_chat_maintenance',
        actionLabel: maint ? 'Tạm khóa Chat Thế Giới' : 'Mở lại Chat Thế Giới',
        severity: maint ? 'warn' : 'success',
        summary: maint ? 'Đã bật chế độ tạm khóa Chat Thế Giới.' : 'Đã mở lại Chat Thế Giới.',
      }),
    );
    return jsonResp(request, { ok: true, key: newKey, removedKeys, maint, serverTime: nowMs });
  }

  if (action === 'trigger_draw_event') {
    const delay = Math.max(3, Math.min(3600, Math.round(Number(payload.delaySeconds) || 15)));
    const nextSeq = Math.max(1, Math.floor(Number(payload.nextSeq) || 1));
    const startAt = nowMs + delay * 1000;
    const id = `${nowMs.toString(36)}_s${nextSeq}`;
    const hex = encodeUtf8HexFullServer(JSON.stringify({ id, s: startAt, q: nextSeq }));
    const newKey = `DRAW_EVT_${nowMs}-1-${hex}`;
    const { removedKeys } = await replaceRefCodesPrefixAtomically(env, 'DRAW_EVT_', newKey, user.uid);
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'trigger_draw_event',
        actionLabel: 'Kích hoạt sự kiện Quay số trực tiếp',
        severity: 'info',
        summary: `Mở đợt quay số #${nextSeq} sau ${delay} giây (ID: ${id}).`,
      }),
    );
    return jsonResp(request, {
      ok: true,
      key: newKey,
      removedKeys,
      override: { active: true, id, startAt, updatedAt: nowMs },
      nextSeq,
      serverTime: nowMs,
    });
  }

  if (action === 'stop_draw_event') {
    const keepSeq = Math.max(0, Math.floor(Number(payload.keepSeq) || 0));
    const hex = encodeUtf8HexFullServer(
      keepSeq > 0 ? JSON.stringify({ id: '', s: 0, q: keepSeq }) : JSON.stringify({ id: '', s: 0 }),
    );
    const newKey = `DRAW_EVT_${nowMs}-0-${hex}`;
    const { removedKeys } = await replaceRefCodesPrefixAtomically(env, 'DRAW_EVT_', newKey, user.uid);
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'stop_draw_event',
        actionLabel: 'Dừng sự kiện Quay số trực tiếp',
        severity: 'warn',
        summary: `Đã tắt sự kiện quay số (giữ kỳ #${keepSeq}).`,
      }),
    );
    return jsonResp(request, {
      ok: true,
      key: newKey,
      removedKeys,
      override: { active: false, id: '', startAt: 0, updatedAt: nowMs },
      serverTime: nowMs,
    });
  }

  if (action === 'trigger_race_event') {
    const delay = Math.max(5, Math.min(600, Math.round(Number(payload.delaySeconds) || 30)));
    const roundSec = Math.max(30, Math.min(600, Math.round(Number(payload.roundSeconds) || 355)));
    const roundMs = roundSec * 1000;
    const startAt = nowMs + delay * 1000;
    const allowHall = Boolean(payload.saveHall);
    const nextSeq = Math.max(1, Math.floor(Number(payload.nextSeq) || 1));
    const id = `${nowMs.toString(36)}_s${nextSeq}`;
    const hex = encodeUtf8HexFullServer(
      JSON.stringify({ id, s: startAt, r: roundMs, h: allowHall ? 1 : 0, q: nextSeq }),
    );
    const newKey = `RACE_EVT_${nowMs}-1-${hex}`;
    const { removedKeys } = await replaceRefCodesPrefixAtomically(env, 'RACE_EVT_', newKey, user.uid);
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'trigger_race_event',
        actionLabel: 'Kích hoạt sự kiện Đua Trái Cây',
        severity: 'info',
        summary: `Mở chặng đua #${nextSeq} sau ${delay}s · Thời lượng ${roundSec}s · Lưu Bảng vàng: ${allowHall ? 'Có' : 'Không'}.`,
      }),
    );
    return jsonResp(request, {
      ok: true,
      key: newKey,
      removedKeys,
      override: { active: true, id, startAt, roundMs, saveHall: allowHall, updatedAt: nowMs },
      nextSeq,
      serverTime: nowMs,
    });
  }

  if (action === 'stop_race_event') {
    const keepSeq = Math.max(0, Math.floor(Number(payload.keepSeq) || 0));
    const hex = encodeUtf8HexFullServer(
      keepSeq > 0
        ? JSON.stringify({ id: '', s: 0, r: 355000, q: keepSeq })
        : JSON.stringify({ id: '', s: 0, r: 355000 }),
    );
    const newKey = `RACE_EVT_${nowMs}-0-${hex}`;
    const { removedKeys } = await replaceRefCodesPrefixAtomically(env, 'RACE_EVT_', newKey, user.uid);
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'stop_race_event',
        actionLabel: 'Dừng sự kiện Đua Trái Cây',
        severity: 'warn',
        summary: `Đã tắt sự kiện Đua Trái Cây (giữ kỳ #${keepSeq}).`,
      }),
    );
    return jsonResp(request, {
      ok: true,
      key: newKey,
      removedKeys,
      override: { active: false, id: '', startAt: 0, roundMs: 355000, saveHall: false, updatedAt: nowMs },
      serverTime: nowMs,
    });
  }

  if (action === 'patch_sec_reports') {
    const rawPatch = payload.patch;
    if (!rawPatch || typeof rawPatch !== 'object' || Array.isArray(rawPatch)) {
      return jsonResp(request, { ok: false, error: 'Dữ liệu dọn báo cáo không hợp lệ.' }, 400);
    }
    const entries = Object.entries(rawPatch);
    if (entries.length === 0) {
      return jsonResp(request, { ok: true, appliedKeys: [], serverTime: nowMs });
    }
    if (entries.length > 120) {
      return jsonResp(request, { ok: false, error: 'Số lượng khóa mỗi đợt tối đa 120.' }, 400);
    }
    const safePatch = {};
    const appliedKeys = [];
    for (const [k, v] of entries) {
      if (!isAllowedSecReportPatchEntryServer(k, v)) {
        return jsonResp(
          request,
          { ok: false, error: `Khóa báo cáo không hợp lệ: ${String(k).slice(0, 40)}` },
          400,
        );
      }
      safePatch[k] = v;
      appliedKeys.push(k);
    }
    await rtdbPatch(env, 'refCodes', safePatch);
    runBg(
      ctx,
      sendAdminLogDiscordSrv(env, request, user, {
        actionCode: 'patch_sec_reports',
        actionLabel: 'Dọn dẹp / Đánh dấu báo cáo bảo mật',
        severity: 'info',
        summary: `Đã xử lý ${appliedKeys.length} bản ghi báo cáo bảo mật.`,
      }),
    );
    return jsonResp(request, { ok: true, appliedKeys, serverTime: nowMs });
  }

  return jsonResp(request, { ok: false, error: 'Thao tác quản trị không được hỗ trợ.' }, 400);
}

// ============================================================================
// 2. NOTICE & LÌ XÌ APIs (/api/notice/*, /api/lixi/*)
// ============================================================================

function rollRandomLixiAmount(maxAmount = 20000000) {
  const cap = Math.max(10000, Math.min(20000000, Math.floor(Number(maxAmount) || 20000000)));
  const r = Math.random();
  let raw = 10000;
  if (r < 0.58) {
    raw = 10000 + Math.floor(Math.random() * 140001);
  } else if (r < 0.84) {
    raw = 150001 + Math.floor(Math.random() * 350000);
  } else if (r < 0.945) {
    raw = 500001 + Math.floor(Math.random() * 1000000);
  } else if (r < 0.988) {
    raw = 1500001 + Math.floor(Math.random() * 3500000);
  } else if (r < 0.9985) {
    raw = 5000001 + Math.floor(Math.random() * 10000000);
  } else if (r < 0.9998) {
    raw = 15000001 + Math.floor(Math.random() * 4999999);
  } else {
    raw = 20000000;
  }
  if (cap < 20000000) {
    raw = Math.round((raw / 20000000) * cap);
  }
  const rounded = Math.round(raw / 1000) * 1000;
  return Math.max(10000, Math.min(cap, rounded));
}

function parseNoticeKeyForUser(noticeId, uid) {
  if (!noticeId || typeof noticeId !== 'string') return null;
  let scope = '';
  let tail = '';
  if (noticeId.startsWith('NT_ALL_')) {
    scope = 'ALL';
    tail = noticeId.slice(7);
  } else if (noticeId.startsWith(`NT_U_${uid}_`)) {
    scope = 'UID';
    tail = noticeId.slice(`NT_U_${uid}_`.length);
  } else {
    return null;
  }
  const firstDash = tail.indexOf('-');
  if (firstDash <= 0) return null;
  const createdAt = parseInt(tail.slice(0, firstDash), 10) || 0;
  const rest = tail.slice(firstDash + 1);
  const secondDash = rest.indexOf('-');
  const reward = Math.max(0, parseInt(secondDash >= 0 ? rest.slice(0, secondDash) : rest, 10) || 0);
  const payload = secondDash >= 0 ? rest.slice(secondDash + 1) : '';

  let rewardFruit = 0;
  let isLixi = false;
  let isRandomLixi = false;
  let style = 'red';
  let senderName = 'Admin';
  let message = '';

  const parseBodyHex = (bodyStr) => {
    const tilde = bodyStr.indexOf('~');
    if (tilde >= 0) {
      senderName = decHex(bodyStr.slice(0, tilde), 'Admin') || 'Admin';
      message = decHex(bodyStr.slice(tilde + 1), '') || '';
    } else {
      message = decHex(bodyStr, '') || '';
    }
  };

  if (payload.startsWith('LIXI_R_')) {
    isLixi = true;
    isRandomLixi = true;
    const sub = payload.slice(7);
    const tilde = sub.indexOf('~');
    const stRaw = tilde >= 0 ? sub.slice(0, tilde) : sub;
    style = stRaw === 'gold' || stRaw === 'jade' ? stRaw : 'red';
    if (tilde >= 0) parseBodyHex(sub.slice(tilde + 1));
  } else if (payload.startsWith('LIXI_')) {
    isLixi = true;
    const sub = payload.slice(5);
    const tilde = sub.indexOf('~');
    const stRaw = tilde >= 0 ? sub.slice(0, tilde) : sub;
    style = stRaw === 'gold' || stRaw === 'jade' ? stRaw : 'red';
    if (tilde >= 0) parseBodyHex(sub.slice(tilde + 1));
  } else if (payload.startsWith('FRUIT_')) {
    const sub = payload.slice(6);
    const tilde = sub.indexOf('~');
    const frStr = tilde >= 0 ? sub.slice(0, tilde) : sub;
    rewardFruit = Math.max(0, parseInt(frStr, 10) || 0);
    if (tilde >= 0) parseBodyHex(sub.slice(tilde + 1));
  } else {
    parseBodyHex(payload);
  }

  return {
    id: noticeId,
    scope,
    createdAt,
    reward,
    rewardFruit,
    isLixi,
    isRandomLixi,
    style,
    senderName,
    message,
  };
}

async function verifyNoticeExists(env, noticeId) {
  const [val, delVal] = await Promise.all([
    rtdbGet(env, `refCodes/${noticeId}`).catch(() => null),
    rtdbGet(env, `refCodes/NT_DEL_${noticeId}`).catch(() => null),
  ]);
  if (val === null || val === undefined) return false;
  if (delVal !== null && delVal !== undefined) return false;
  return true;
}

async function appendUniqueToUserListBg(env, path, item, maxLen = 200) {
  await rtdbCas(env, path, (cur) => {
    const arr = Array.isArray(cur) ? cur.filter((x) => typeof x === 'string') : [];
    if (arr.includes(item)) return { __abort: true };
    arr.push(item);
    return { __value: arr.slice(-maxLen) };
  }).catch(() => undefined);
}

async function handleNoticeClaim(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const noticeId = String(body.noticeId || '').trim();
  const parsed = parseNoticeKeyForUser(noticeId, user.uid);
  if (!parsed || parsed.isLixi || (parsed.reward <= 0 && parsed.rewardFruit <= 0)) {
    return jsonResp(request, { ok: false, error: 'Thông báo không hợp lệ hoặc không có quà.' }, 400);
  }
  const claimKey = `ntClaim_${parsed.createdAt}`;
  const [exists, legacyClaimVal, claimedSnap] = await Promise.all([
    verifyNoticeExists(env, noticeId),
    parsed.createdAt > 0
      ? rtdbGet(env, `referrals/${user.uid}/${claimKey}`).catch(() => null)
      : Promise.resolve(null),
    rtdbGet(env, `referrals/${user.uid}/ntClaimed`, '', true).catch(() => ({ data: null, etag: '' })),
  ]);
  if (!exists) {
    return jsonResp(request, { ok: false, error: 'Thông báo đã hết hạn hoặc bị thu hồi.' }, 404);
  }
  if (legacyClaimVal) {
    return jsonResp(request, {
      ok: false,
      alreadyClaimed: true,
      error: 'Bạn đã nhận quà từ thông báo này rồi!',
    });
  }

  const now = Date.now();
  const cas = await rtdbCas(
    env,
    `referrals/${user.uid}/ntClaimed`,
    (cur) => {
      const claimedArr = Array.isArray(cur) ? [...cur] : [];
      if (claimedArr.includes(noticeId)) {
        return { __abort: true, result: { alreadyClaimed: true } };
      }
      claimedArr.push(noticeId);
      return {
        __value: claimedArr.slice(-200),
        __result: { reward: parsed.reward, rewardFruit: parsed.rewardFruit },
      };
    },
    6,
    claimedSnap,
  );

  if (!cas.committed && cas.result?.alreadyClaimed) {
    return jsonResp(request, {
      ok: false,
      alreadyClaimed: true,
      error: 'Bạn đã nhận quà từ thông báo này rồi!',
    });
  }
  if (!cas.committed) {
    return jsonResp(
      request,
      { ok: false, error: 'Máy chủ đang bận, vui lòng bấm Nhận lại nha!' },
      503,
    );
  }
  await recordServerGrant(env, user.uid, parsed.reward, parsed.rewardFruit);
  runBg(
    ctx,
    rtdbPatch(env, `referrals/${user.uid}`, {
      [claimKey]: now,
      updatedAt: now,
    }),
  );
  return jsonResp(request, {
    ok: true,
    reward: parsed.reward,
    rewardFruit: parsed.rewardFruit,
    createdAt: parsed.createdAt,
    claimedAt: now,
  });
}

async function handleNoticeOpenLixi(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const noticeId = String(body.noticeId || '').trim();
  const parsed = parseNoticeKeyForUser(noticeId, user.uid);
  if (!parsed || !parsed.isLixi) {
    return jsonResp(request, { ok: false, error: 'Bao lì xì không hợp lệ.' }, 400);
  }
  const [exists, actSnap, openedSnap, histSnap] = await Promise.all([
    verifyNoticeExists(env, noticeId),
    rtdbGet(env, `referrals/${user.uid}/ntLixiAct/${noticeId}`, '', true).catch(() => ({
      data: null,
      etag: '',
    })),
    rtdbGet(env, `referrals/${user.uid}/lixiOpened`, '', true).catch(() => ({ data: null, etag: '' })),
    rtdbGet(env, `referrals/${user.uid}/lixiHistory`, '', true).catch(() => ({ data: null, etag: '' })),
  ]);
  if (!exists) {
    return jsonResp(request, { ok: false, error: 'Bao lì xì đã hết hạn hoặc bị thu hồi.' }, 404);
  }
  const openedPre = Array.isArray(openedSnap.data) ? openedSnap.data : [];
  if (actSnap.data || openedPre.includes(noticeId)) {
    return jsonResp(request, {
      ok: false,
      alreadyHandled: true,
      existingAction: actSnap.data || 'opened',
      error: 'Bạn đã xử lý bao lì xì này rồi!',
    });
  }

  // Khóa nguyên tử chống mở trùng trên nhánh con nhỏ (~10 bytes)
  const lockCas = await rtdbCas(
    env,
    `referrals/${user.uid}/ntLixiAct/${noticeId}`,
    (cur) => {
      if (cur) return { __abort: true, result: { existingAction: cur } };
      return { __value: 'opened' };
    },
    4,
    actSnap,
  );
  if (!lockCas.committed) {
    return jsonResp(request, {
      ok: false,
      alreadyHandled: true,
      existingAction: lockCas.result?.existingAction || 'opened',
      error: 'Bạn đã xử lý bao lì xì này rồi!',
    });
  }

  const now = Date.now();
  const amount = parsed.isRandomLixi
    ? rollRandomLixiAmount(parsed.reward > 0 ? parsed.reward : 20000000)
    : Math.max(0, parsed.reward);

  const histEntry = {
    id: noticeId,
    amount,
    style: parsed.style,
    senderName: parsed.senderName,
    message: parsed.message,
    openedAt: now,
    createdAt: parsed.createdAt,
  };

  const [histCas] = await Promise.all([
    rtdbCas(
      env,
      `referrals/${user.uid}/lixiHistory`,
      (cur) => {
        const hist = Array.isArray(cur) ? cur.filter((x) => x && x.id !== noticeId) : [];
        hist.unshift(histEntry);
        return { __value: hist.slice(0, 150) };
      },
      6,
      histSnap,
    ),
    rtdbCas(
      env,
      `referrals/${user.uid}/lixiOpened`,
      (cur) => {
        const arr = Array.isArray(cur) ? [...cur] : [];
        if (!arr.includes(noticeId)) arr.push(noticeId);
        return { __value: arr.slice(-200) };
      },
      6,
      openedSnap,
    ),
    recordServerGrant(env, user.uid, amount, 0),
  ]);

  runBg(
    ctx,
    Promise.all([
      appendUniqueToUserListBg(env, `referrals/${user.uid}/ntClaimed`, noticeId, 200),
      rtdbPatch(env, `referrals/${user.uid}`, { updatedAt: now }),
    ]),
  );

  return jsonResp(request, {
    ok: true,
    amount,
    openedAt: now,
    createdAt: parsed.createdAt,
    style: parsed.style,
    senderName: parsed.senderName,
    message: parsed.message,
    isRandom: parsed.isRandomLixi,
    history: histCas.data,
  });
}

async function handleNoticeStoreLixi(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const noticeId = String(body.noticeId || '').trim();
  const parsed = parseNoticeKeyForUser(noticeId, user.uid);
  if (!parsed || !parsed.isLixi) {
    return jsonResp(request, { ok: false, error: 'Bao lì xì không hợp lệ.' }, 400);
  }
  const [exists, actSnap, openedRaw, bagSnap] = await Promise.all([
    verifyNoticeExists(env, noticeId),
    rtdbGet(env, `referrals/${user.uid}/ntLixiAct/${noticeId}`, '', true).catch(() => ({
      data: null,
      etag: '',
    })),
    rtdbGet(env, `referrals/${user.uid}/lixiOpened`).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/lixiBag`, '', true).catch(() => ({ data: null, etag: '' })),
  ]);
  if (!exists) {
    return jsonResp(request, { ok: false, error: 'Bao lì xì đã hết hạn hoặc bị thu hồi.' }, 404);
  }
  const openedArr = Array.isArray(openedRaw) ? openedRaw : [];
  if (actSnap.data || openedArr.includes(noticeId)) {
    return jsonResp(request, {
      ok: false,
      alreadyHandled: true,
      existingAction: actSnap.data || 'opened',
      error: 'Bao lì xì này đã được cất hoặc mở rồi!',
    });
  }

  const lockCas = await rtdbCas(
    env,
    `referrals/${user.uid}/ntLixiAct/${noticeId}`,
    (cur) => {
      if (cur) return { __abort: true, result: { existingAction: cur } };
      return { __value: 'stored' };
    },
    4,
    actSnap,
  );
  if (!lockCas.committed) {
    return jsonResp(request, {
      ok: false,
      alreadyHandled: true,
      existingAction: lockCas.result?.existingAction || 'opened',
      error: 'Bao lì xì này đã được cất hoặc mở rồi!',
    });
  }

  const now = Date.now();
  const bagItem = {
    id: noticeId,
    amount: parsed.isRandomLixi ? 0 : parsed.reward,
    isRandom: parsed.isRandomLixi,
    maxAmount: parsed.isRandomLixi ? (parsed.reward > 0 ? parsed.reward : 20000000) : parsed.reward,
    style: parsed.style,
    senderName: parsed.senderName,
    message: parsed.message,
    receivedAt: now,
    createdAt: parsed.createdAt,
  };

  const bagCas = await rtdbCas(
    env,
    `referrals/${user.uid}/lixiBag`,
    (cur) => {
      const bag = Array.isArray(cur) ? cur.filter((x) => x && x.id !== noticeId) : [];
      bag.unshift(bagItem);
      return { __value: bag.slice(0, 100) };
    },
    6,
    bagSnap,
  );

  runBg(
    ctx,
    Promise.all([
      appendUniqueToUserListBg(env, `referrals/${user.uid}/ntClaimed`, noticeId, 200),
      rtdbPatch(env, `referrals/${user.uid}`, { updatedAt: now }),
    ]),
  );

  return jsonResp(request, {
    ok: true,
    bagItem,
    bag: bagCas.data,
    createdAt: parsed.createdAt,
  });
}

async function handleLixiOpen(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const lixiId = String(body.lixiId || '').trim();
  if (!lixiId) {
    return jsonResp(request, { ok: false, error: 'Thiếu mã bao lì xì.' }, 400);
  }
  const [openedSnap, bagSnap, histSnap] = await Promise.all([
    rtdbGet(env, `referrals/${user.uid}/lixiOpened`, '', true).catch(() => ({ data: null, etag: '' })),
    rtdbGet(env, `referrals/${user.uid}/lixiBag`, '', true).catch(() => ({ data: null, etag: '' })),
    rtdbGet(env, `referrals/${user.uid}/lixiHistory`, '', true).catch(() => ({ data: null, etag: '' })),
  ]);

  const openedPre = Array.isArray(openedSnap.data) ? openedSnap.data : [];
  if (openedPre.includes(lixiId)) {
    return jsonResp(request, { ok: false, alreadyOpened: true, error: 'Bao lì xì này đã được mở rồi!' });
  }
  const bagPre = Array.isArray(bagSnap.data) ? bagSnap.data : [];
  const item = bagPre.find((x) => x && x.id === lixiId);
  if (!item) {
    return jsonResp(request, { ok: false, error: 'Không tìm thấy bao lì xì trong túi!' }, 404);
  }

  // Khóa nguyên tử chống mở trùng trên nhánh lixiOpened
  const openCas = await rtdbCas(
    env,
    `referrals/${user.uid}/lixiOpened`,
    (cur) => {
      const arr = Array.isArray(cur) ? [...cur] : [];
      if (arr.includes(lixiId)) {
        return { __abort: true, result: { alreadyOpened: true } };
      }
      arr.push(lixiId);
      return { __value: arr.slice(-200) };
    },
    6,
    openedSnap,
  );

  if (!openCas.committed) {
    return jsonResp(request, { ok: false, alreadyOpened: true, error: 'Bao lì xì này đã được mở rồi!' });
  }

  const now = Date.now();
  const amount = item.isRandom
    ? rollRandomLixiAmount(item.maxAmount || 20000000)
    : Math.max(0, Math.floor(Number(item.amount) || 0));

  const histEntry = {
    id: lixiId,
    amount,
    style: item.style || 'red',
    senderName: item.senderName || 'Admin',
    message: item.message || '',
    openedAt: now,
    createdAt: Number(item.createdAt) || now,
  };

  const [bagCas, histCas] = await Promise.all([
    rtdbCas(
      env,
      `referrals/${user.uid}/lixiBag`,
      (cur) => {
        const list = Array.isArray(cur) ? cur.filter((x) => x && x.id !== lixiId) : [];
        return { __value: list };
      },
      6,
      bagSnap,
    ),
    rtdbCas(
      env,
      `referrals/${user.uid}/lixiHistory`,
      (cur) => {
        const hist = Array.isArray(cur) ? cur.filter((x) => x && x.id !== lixiId) : [];
        hist.unshift(histEntry);
        return { __value: hist.slice(0, 150) };
      },
      6,
      histSnap,
    ),
    recordServerGrant(env, user.uid, amount, 0),
  ]);

  runBg(
    ctx,
    (async () => {
      const tasks = [
        rtdbPatch(env, `referrals/${user.uid}`, { updatedAt: now }),
      ];
      if (lixiId.startsWith('NT_')) {
        tasks.push(rtdbPut(env, `referrals/${user.uid}/ntLixiAct/${lixiId}`, 'opened'));
      }
      await Promise.all(tasks);
    })(),
  );

  return jsonResp(request, {
    ok: true,
    amount,
    openedAt: now,
    bag: bagCas.data,
    history: histCas.data,
    style: item.style || 'red',
    senderName: item.senderName || 'Admin',
    message: item.message || '',
    isRandom: !!item.isRandom,
  });
}

async function handleLixiOpenAll(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const reqIds = Array.isArray(body.lixiIds)
    ? body.lixiIds.filter((x) => typeof x === 'string' && x.trim()).slice(0, 100)
    : [];
  if (reqIds.length === 0) {
    return jsonResp(request, { ok: false, error: 'Túi lì xì đang trống!' }, 400);
  }
  const idSet = new Set(reqIds);
  const [openedSnap, bagSnap, histSnap] = await Promise.all([
    rtdbGet(env, `referrals/${user.uid}/lixiOpened`, '', true).catch(() => ({ data: null, etag: '' })),
    rtdbGet(env, `referrals/${user.uid}/lixiBag`, '', true).catch(() => ({ data: null, etag: '' })),
    rtdbGet(env, `referrals/${user.uid}/lixiHistory`, '', true).catch(() => ({ data: null, etag: '' })),
  ]);

  const openedPre = new Set(Array.isArray(openedSnap.data) ? openedSnap.data : []);
  const bagPre = Array.isArray(bagSnap.data) ? bagSnap.data : [];
  const itemById = new Map();
  for (const item of bagPre) {
    if (item && item.id && idSet.has(item.id) && !openedPre.has(item.id) && !itemById.has(item.id)) {
      itemById.set(item.id, item);
    }
  }
  if (itemById.size === 0) {
    return jsonResp(request, {
      ok: false,
      alreadyOpened: true,
      error: 'Các bao lì xì này đã được mở hết rồi!',
    });
  }

  const candidateIds = Array.from(itemById.keys());
  const openCas = await rtdbCas(
    env,
    `referrals/${user.uid}/lixiOpened`,
    (cur) => {
      const arr = Array.isArray(cur) ? [...cur] : [];
      const curSet = new Set(arr);
      const newlyClaimed = candidateIds.filter((id) => !curSet.has(id));
      if (newlyClaimed.length === 0) {
        return { __abort: true, result: { alreadyOpened: true } };
      }
      for (const id of newlyClaimed) arr.push(id);
      return { __value: arr.slice(-200), __result: { newlyClaimed } };
    },
    6,
    openedSnap,
  );

  if (!openCas.committed) {
    return jsonResp(request, {
      ok: false,
      alreadyOpened: true,
      error: 'Các bao lì xì này đã được mở hết rồi!',
    });
  }

  const now = Date.now();
  const openedIds = openCas.result.newlyClaimed;
  const openedIdSet = new Set(openedIds);
  let totalAmount = 0;
  let firstMeta = null;
  const newHistEntries = [];

  for (const id of openedIds) {
    const item = itemById.get(id);
    if (!item) continue;
    const amt = item.isRandom
      ? rollRandomLixiAmount(item.maxAmount || 20000000)
      : Math.max(0, Math.floor(Number(item.amount) || 0));
    totalAmount += amt;
    if (!firstMeta) {
      firstMeta = {
        style: item.style || 'red',
        senderName: item.senderName || 'Admin',
        message: item.message || '',
        isRandom: !!item.isRandom,
      };
    }
    newHistEntries.unshift({
      id: item.id,
      amount: amt,
      style: item.style || 'red',
      senderName: item.senderName || 'Admin',
      message: item.message || '',
      openedAt: now,
      createdAt: Number(item.createdAt) || now,
    });
  }

  const [bagCas, histCas] = await Promise.all([
    rtdbCas(
      env,
      `referrals/${user.uid}/lixiBag`,
      (cur) => {
        const list = Array.isArray(cur) ? cur.filter((x) => x && x.id && !openedIdSet.has(x.id)) : [];
        return { __value: list };
      },
      6,
      bagSnap,
    ),
    rtdbCas(
      env,
      `referrals/${user.uid}/lixiHistory`,
      (cur) => {
        const hist = Array.isArray(cur) ? cur.filter((x) => x && !openedIdSet.has(x.id)) : [];
        return { __value: [...newHistEntries, ...hist].slice(0, 150) };
      },
      6,
      histSnap,
    ),
    recordServerGrant(env, user.uid, totalAmount, 0),
  ]);

  runBg(
    ctx,
    (async () => {
      const ntPatch = {};
      for (const id of openedIds) {
        if (id.startsWith('NT_')) ntPatch[id] = 'opened';
      }
      const tasks = [
        rtdbPatch(env, `referrals/${user.uid}`, { updatedAt: now }),
      ];
      if (Object.keys(ntPatch).length > 0) {
        tasks.push(rtdbPatch(env, `referrals/${user.uid}/ntLixiAct`, ntPatch));
      }
      await Promise.all(tasks);
    })(),
  );

  return jsonResp(request, {
    ok: true,
    totalAmount,
    count: openedIds.length,
    openedIds,
    bag: bagCas.data,
    history: histCas.data,
    firstMeta,
  });
}

// ============================================================================
// 3. GIFTCODE API (/api/giftcode/redeem)
// ============================================================================

async function claimGiftcodeKeyAtomically(env, uid, codeKey, ctx) {
  const now = Date.now();
  const [gcFlagSnap, gcClaimedRaw] = await Promise.all([
    rtdbGet(env, `referrals/${uid}/gc_${codeKey}`, '', true).catch(() => ({ data: null, etag: '' })),
    rtdbGet(env, `referrals/${uid}/gcClaimed`).catch(() => null),
  ]);
  const claimedArr = Array.isArray(gcClaimedRaw) ? gcClaimedRaw : [];
  if (gcFlagSnap.data || claimedArr.includes(codeKey)) {
    return { ok: false, alreadyClaimed: true };
  }
  const cas = await rtdbCas(
    env,
    `referrals/${uid}/gc_${codeKey}`,
    (cur) => {
      if (cur) return { __abort: true, result: { alreadyClaimed: true } };
      return { __value: now };
    },
    4,
    gcFlagSnap,
  );
  if (!cas.committed) {
    return { ok: false, alreadyClaimed: true };
  }
  runBg(
    ctx,
    Promise.all([
      appendUniqueToUserListBg(env, `referrals/${uid}/gcClaimed`, codeKey, 100),
      rtdbPatch(env, `referrals/${uid}`, { updatedAt: now }),
    ]),
  );
  return { ok: true };
}

async function handleGiftcodeRedeem(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const clean = String(body.code || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!clean) {
    return jsonResp(request, { ok: false, error: 'Vui lòng nhập mã Giftcode nha!' }, 400);
  }

  const creatorSecret = String(env.CREATOR_CODE || '').trim().toUpperCase();
  if (creatorSecret && clean === creatorSecret) {
    const existing = await rtdbGet(env, 'refCodes/GC_CREATOR');
    if (existing && String(existing) === user.uid) {
      return jsonResp(request, {
        ok: false,
        alreadyCreator: true,
        notifyType: 'info',
        error: 'Bạn đã sở hữu danh hiệu CREATOR TIKTOK rồi!',
      });
    }
    if (existing) {
      return jsonResp(request, {
        ok: false,
        notifyType: 'bad',
        error: 'Mã Creator độc quyền này đã có chủ sở hữu rồi!',
      });
    }
    const casCreator = await rtdbCas(env, 'refCodes/GC_CREATOR', (cur) => {
      if (cur) return { __abort: true, result: { taken: true } };
      return { __value: user.uid };
    });
    if (!casCreator.committed) {
      return jsonResp(request, {
        ok: false,
        notifyType: 'bad',
        error: 'Mã Creator độc quyền này vừa có người nhận mất rồi!',
      });
    }
    _creatorUidCache = { uid: user.uid, exp: Date.now() + 300000 };
    edgeCachePut('gc_creator_uid', { uid: user.uid }, 300, ctx);
    await rtdbPatch(env, `referrals/${user.uid}`, {
      creatorBadge: true,
      updatedAt: Date.now(),
    });
    return jsonResp(request, {
      ok: true,
      type: 'creator',
      displayCode: clean,
      message: 'Chúc mừng! Bạn đã nhận được danh hiệu độc quyền CREATOR TIKTOK!',
    });
  }

  // Mã ADMIN dùng duy nhất 1 lần toàn máy chủ: nhận 500.000 Fruit rồi xóa/khóa vĩnh viễn không ai nhập lại được
  if (clean === 'ADMIN') {
    const existingAdmin = await rtdbGet(env, 'refCodes/GC_ONCE_ADMIN').catch(() => null);
    if (existingAdmin) {
      return jsonResp(request, {
        ok: false,
        notifyType: 'bad',
        error: 'Mã Giftcode không chính xác hoặc đã hết hạn!',
      });
    }
    const nowAdmin = Date.now();
    const casAdmin = await rtdbCas(env, 'refCodes/GC_ONCE_ADMIN', (cur) => {
      if (cur) return { __abort: true, result: { taken: true } };
      return { __value: { uid: user.uid, claimedAt: nowAdmin, erased: true } };
    });
    if (!casAdmin.committed) {
      return jsonResp(request, {
        ok: false,
        notifyType: 'bad',
        error: 'Mã Giftcode không chính xác hoặc đã hết hạn!',
      });
    }
    await recordServerGrant(env, user.uid, 0, 500000);
    runBg(
      ctx,
      Promise.all([
        rtdbPut(env, `referrals/${user.uid}/gc_ADMIN`, nowAdmin).catch(() => null),
        rtdbPatch(env, `referrals/${user.uid}`, { updatedAt: nowAdmin }).catch(() => null),
        rtdbDelete(env, 'refCodes/GC_POOL_ADMIN').catch(() => null),
      ]),
    );
    return jsonResp(request, {
      ok: true,
      type: 'fruit',
      displayCode: 'ADMIN',
      reward: 500000,
      message: 'Nhập mã ADMIN thành công! Bạn được nhận +500.000 Fruit 🍓!',
    });
  }

  const fixed = FIXED_GIFTCODES[clean];
  if (fixed) {
    const claim = await claimGiftcodeKeyAtomically(env, user.uid, fixed.canonical, ctx);
    if (!claim.ok) {
      return jsonResp(request, {
        ok: false,
        alreadyClaimed: true,
        notifyType: 'info',
        error: `Bạn đã nhập mã ${fixed.display} trước đó rồi!`,
      });
    }
    if (fixed.currency === 'fruit') {
      await recordServerGrant(env, user.uid, 0, fixed.reward);
      return jsonResp(request, {
        ok: true,
        type: 'fruit',
        displayCode: fixed.display,
        reward: fixed.reward,
        message: `Nhập mã ${fixed.display} thành công! Bạn được nhận +${fixed.reward.toLocaleString('vi-VN')} Fruit 🍓!`,
      });
    }
    await recordServerGrant(env, user.uid, fixed.reward, 0);
    return jsonResp(request, {
      ok: true,
      type: 'money',
      displayCode: fixed.display,
      reward: fixed.reward,
      message: `Nhập mã ${fixed.display} thành công! Tiệm được nhận +${fixed.reward.toLocaleString('vi-VN')}đ!`,
    });
  }

  // Kiểm tra kho Giftcode động do Admin tạo (nếu có) tại refCodes/GC_POOL_{CODE}
  const safeCode = clean.replace(/[^A-Z0-9_-]/g, '');
  if (safeCode.length >= 3 && safeCode.length <= 32) {
    const poolRaw = await rtdbGet(env, `refCodes/GC_POOL_${safeCode}`).catch(() => null);
    if (poolRaw && typeof poolRaw === 'object' && Number(poolRaw.reward) > 0) {
      const reward = Math.min(50000000, Math.floor(Number(poolRaw.reward)));
      const now = Date.now();
      if (poolRaw.expiresAt && now > Number(poolRaw.expiresAt)) {
        return jsonResp(request, { ok: false, error: 'Mã Giftcode này đã hết hạn sử dụng!' });
      }
      const claim = await claimGiftcodeKeyAtomically(env, user.uid, safeCode, ctx);
      if (!claim.ok) {
        return jsonResp(request, {
          ok: false,
          alreadyClaimed: true,
          notifyType: 'info',
          error: `Bạn đã nhập mã ${safeCode} trước đó rồi!`,
        });
      }
      await recordServerGrant(env, user.uid, reward, 0);
      return jsonResp(request, {
        ok: true,
        type: 'pool_money',
        displayCode: safeCode,
        reward,
        message: `Nhập mã ${safeCode} thành công! Tiệm được nhận +${reward.toLocaleString('vi-VN')}đ!`,
      });
    }
  }

  return jsonResp(request, {
    ok: false,
    notifyType: 'bad',
    error: 'Mã Giftcode không chính xác hoặc đã hết hạn!',
  });
}

// ============================================================================
// 4. LOTTERY APIs (/api/lottery/resolve, /buy, /claim)
// ============================================================================

async function resolveLotteryStateServer(env, forcedDrawId = 0) {
  const curId = Math.max(
    1,
    forcedDrawId > 0 ? Math.min(getCurrentLotteryDrawId(), forcedDrawId) : getCurrentLotteryDrawId(),
  );
  const prevId = curId - 1;

  const [rawJp, rawPrevDraw, rawSpecWins] = await Promise.all([
    rtdbGet(env, 'lottery/jackpot').catch(() => null),
    prevId >= 1 ? rtdbGet(env, `lottery/draws/${prevId}`).catch(() => null) : Promise.resolve(null),
    rtdbGet(env, 'lottery/special_wins', 'orderBy=%22%24key%22&limitToLast=20').catch(() => null),
  ]);

  const specWins = rawSpecWins && typeof rawSpecWins === 'object' ? { ...rawSpecWins } : {};
  const prevSoldMap = {};
  if (rawPrevDraw && typeof rawPrevDraw === 'object') {
    for (const [k, v] of Object.entries(rawPrevDraw)) {
      const parsed = parseLotterySoldValue(k, v);
      if (parsed) prevSoldMap[parsed.num] = parsed;
    }
  }
  const prevSoldCount = Object.keys(prevSoldMap).length;
  const prevRes = prevId >= 1 ? computeLotteryDrawResult(prevId) : null;
  const prevSpecTicket = prevRes ? prevSoldMap[prevRes.special] || null : null;
  const prevSpecWon = !!prevSpecTicket || !!specWins[prevId];

  let parsed = parseJackpotPayload(rawJp);
  if (parsed && parsed.d > curId) parsed = null;
  const hist = parsed ? { ...parsed.hist } : {};

  let curJp = LOTTERY_JACKPOT_BASE;
  let prevJp = LOTTERY_JACKPOT_BASE;
  let streak = 0;
  let prevPreserved = false;
  let needWriteJp = false;

  if (parsed && parsed.d === curId) {
    curJp = clampLotteryJackpot(parsed.j);
    prevJp = clampLotteryJackpot(parsed.p);
    streak = Math.max(0, Math.min(10, Math.round((curJp - LOTTERY_JACKPOT_BASE) / LOTTERY_JACKPOT_STEP)));
    if (prevSpecWon && curJp > LOTTERY_JACKPOT_BASE) {
      curJp = LOTTERY_JACKPOT_BASE;
      streak = 0;
      needWriteJp = true;
    }
    prevPreserved = prevSoldCount === 0 && prevId >= 1 && !prevSpecWon;
  } else {
    needWriteJp = true;
    if (parsed && parsed.d === prevId) {
      prevJp = clampLotteryJackpot(parsed.j);
    } else if (prevId >= 1 && hist[prevId]) {
      prevJp = clampLotteryJackpot(hist[prevId]);
    } else if (parsed) {
      prevJp = clampLotteryJackpot(parsed.j);
    }

    if (prevSpecWon) {
      curJp = LOTTERY_JACKPOT_BASE;
      streak = 0;
    } else if (prevSoldCount === 0 && prevId >= 1) {
      curJp = prevJp;
      streak = Math.max(0, Math.min(10, Math.round((curJp - LOTTERY_JACKPOT_BASE) / LOTTERY_JACKPOT_STEP)));
      prevPreserved = true;
    } else if (prevId >= 1) {
      curJp = clampLotteryJackpot(prevJp + LOTTERY_JACKPOT_STEP);
      streak = Math.max(0, Math.min(10, Math.round((curJp - LOTTERY_JACKPOT_BASE) / LOTTERY_JACKPOT_STEP)));
    }
  }

  hist[curId] = curJp;
  if (prevId >= 1) hist[prevId] = prevJp;

  if (prevSpecTicket && !specWins[prevId]) {
    const winRec = {
      drawId: prevId,
      num: prevSpecTicket.num,
      uid: prevSpecTicket.uid,
      shopName: prevSpecTicket.shopName || 'Tiệm Trái Cây',
      jackpot: prevJp,
      wonAt: Date.now(),
    };
    specWins[prevId] = winRec;
    await rtdbPut(env, `lottery/special_wins/${prevId}`, winRec).catch(() => undefined);
  }

  const rawPayload = formatJackpotPayload(curId, curJp, streak, prevJp, prevSpecWon, hist);
  if (needWriteJp) {
    await rtdbPut(env, 'lottery/jackpot', rawPayload).catch(() => undefined);
  }

  return {
    drawId: curId,
    jackpot: curJp,
    prevJackpot: prevJp,
    streak,
    prevSpecialWon: prevSpecWon,
    prevPreserved,
    rawPayload,
    history: hist,
    specialWins: specWins,
  };
}

async function getLotteryStateCached(env, reqDraw = 0, ctx = null) {
  const now = Date.now();
  const curNowDraw = getCurrentLotteryDrawId(now);
  const targetDraw = Math.max(1, reqDraw > 0 ? Math.min(curNowDraw, reqDraw) : curNowDraw);
  if (
    _lotteryResolveCache.state &&
    _lotteryResolveCache.drawId === targetDraw &&
    _lotteryResolveCache.exp > now
  ) {
    return _lotteryResolveCache.state;
  }
  const edgeKey = `lottery_state_${targetDraw}`;
  const edge = await edgeCacheGet(edgeKey);
  const msUntilNextDraw = LOTTERY_DRAW_INTERVAL_MS - (now % LOTTERY_DRAW_INTERVAL_MS);
  const ttlMs = Math.min(15000, Math.max(2000, msUntilNextDraw - 500));
  if (edge && edge.drawId === targetDraw) {
    _lotteryResolveCache = { drawId: targetDraw, state: edge, exp: now + ttlMs };
    return edge;
  }
  const state = await resolveLotteryStateServer(env, targetDraw);
  _lotteryResolveCache = { drawId: state.drawId, state, exp: now + ttlMs };
  edgeCachePut(edgeKey, state, Math.max(2, Math.floor(ttlMs / 1000)), ctx);
  return state;
}

async function handleLotteryResolve(request, env, ctx) {
  const body = await request.json().catch(() => ({}));
  const reqDraw = Math.floor(Number(body.curDrawId) || 0);
  const state = await getLotteryStateCached(env, reqDraw, ctx);
  return jsonResp(request, { ok: true, ...state });
}

async function handleLotteryBuy(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const rawNum = String(body.num || '').trim();
  const num = rawNum.padStart(3, '0').slice(-3);
  if (!/^\d{3}$/.test(num)) {
    return jsonResp(request, { ok: false, error: 'Số vé không hợp lệ!' }, 400);
  }
  const curDrawId = getCurrentLotteryDrawId();
  const board = getLotteryBoardTickets(curDrawId);
  if (!board.includes(num)) {
    return jsonResp(request, { ok: false, error: 'Tờ vé này không nằm trong 200 vé phát hành kỳ hiện tại!' }, 400);
  }
  const shopName = String(body.shopName || 'Tiệm Trái Cây').trim().slice(0, 26) || 'Tiệm Trái Cây';

  // Gộp toàn bộ bước kiểm tra đọc song song trong 1 lượt (chỉ đọc đúng nhánh lotteryTickets & ô vé)
  const [banned, lotState, ticketsSnap, seatSnap] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    getLotteryStateCached(env, curDrawId, ctx),
    rtdbGet(env, `referrals/${user.uid}/lotteryTickets`, '', true).catch(() => ({ data: null, etag: '' })),
    rtdbGet(env, `lottery/draws/${curDrawId}/${num}`, '', true).catch(() => ({ data: null, etag: '' })),
  ]);

  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }

  const existingTickets = Array.isArray(ticketsSnap.data) ? ticketsSnap.data : [];
  const curCount = existingTickets.filter((t) => t && Number(t.drawId) === curDrawId).length;
  if (curCount >= LOTTERY_MAX_PER_DRAW) {
    return jsonResp(request, {
      ok: false,
      error: `Mỗi kỳ mở thưởng một tiệm chỉ được mua tối đa ${LOTTERY_MAX_PER_DRAW} tờ vé số thôi nha!`,
    });
  }

  const packedVal = `${user.uid}|${encHex(shopName)}`;
  const seatCas = await rtdbCas(
    env,
    `lottery/draws/${curDrawId}/${num}`,
    (cur) => {
      if (cur) {
        const parsed = parseLotterySoldValue(num, cur);
        return { __abort: true, result: { taken: parsed } };
      }
      return { __value: packedVal };
    },
    5,
    seatSnap,
  );

  if (!seatCas.committed) {
    const taken = seatCas.result?.taken;
    if (taken && taken.uid === user.uid) {
      return jsonResp(request, {
        ok: false,
        alreadyBought: true,
        ticket: {
          id: `${curDrawId}_${num}`,
          drawId: curDrawId,
          num,
          boughtAt: Date.now(),
          claimed: false,
          jackpot: lotState.jackpot,
        },
        error: `Bạn đã mua vé số ${num} trong kỳ này rồi!`,
      });
    }
    return jsonResp(request, {
      ok: false,
      takenShopName: taken?.shopName || 'Tiệm khác',
      error: `Vé số ${num} đã được tiệm "${taken?.shopName || 'Tiệm khác'}" mua trước rồi!`,
    });
  }

  const now = Date.now();
  const ticket = {
    id: `${curDrawId}_${num}`,
    drawId: curDrawId,
    num,
    boughtAt: now,
    claimed: false,
    jackpot: lotState.jackpot,
  };

  await rtdbCas(
    env,
    `referrals/${user.uid}/lotteryTickets`,
    (cur) => {
      const list = Array.isArray(cur)
        ? cur.filter((t) => t && t.id !== ticket.id && Number(t.drawId) >= curDrawId - 72)
        : [];
      list.unshift(ticket);
      return { __value: list.slice(0, 100) };
    },
    6,
    ticketsSnap,
  );
  runBg(ctx, rtdbPatch(env, `referrals/${user.uid}`, { updatedAt: now }));

  return jsonResp(request, {
    ok: true,
    ticket,
    jackpot: lotState.jackpot,
    drawId: curDrawId,
    num,
    shopName,
  });
}

async function handleLotteryClaim(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const ticketId = String(body.ticketId || '').trim();
  const m = ticketId.match(/^(\d+)_(\d{3})$/);
  if (!m) {
    return jsonResp(request, { ok: false, error: 'Mã vé không hợp lệ!' }, 400);
  }
  const drawId = Math.floor(Number(m[1]) || 0);
  const num = m[2];
  const curDrawId = getCurrentLotteryDrawId();
  if (drawId <= 0 || drawId >= curDrawId) {
    return jsonResp(request, { ok: false, error: 'Kỳ vé số này chưa mở thưởng!' }, 400);
  }

  const res = computeLotteryDrawResult(drawId);
  let tier = 'none';
  let title = '';
  let reward = 0;

  if (num === res.special) {
    tier = 'special';
    title = 'Giải Đặc Biệt';
  } else if (num === res.first) {
    tier = 'first';
    title = 'Giải Nhất';
    reward = 1000000;
  } else if (res.second.includes(num)) {
    tier = 'second';
    title = 'Giải Nhì';
    reward = 400000;
  } else if (res.third.includes(num)) {
    tier = 'third';
    title = 'Giải Ba';
    reward = 150000;
  } else if (res.consolation.includes(num)) {
    tier = 'consolation';
    title = 'Giải Khuyến Khích';
    reward = 60000;
  }

  if (tier === 'none') {
    return jsonResp(request, { ok: false, error: 'Tờ vé này không trúng thưởng!' }, 400);
  }

  const claimField = `lotClaim_${ticketId}`;
  const [seatVal, lotClaimSnap, claimedSnap, ticketsSnap, specWin, rawJp] = await Promise.all([
    rtdbGet(env, `lottery/draws/${drawId}/${num}`).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/${claimField}`, '', true).catch(() => ({ data: null, etag: '' })),
    rtdbGet(env, `referrals/${user.uid}/lotteryClaimed`, '', true).catch(() => ({ data: null, etag: '' })),
    rtdbGet(env, `referrals/${user.uid}/lotteryTickets`, '', true).catch(() => ({ data: null, etag: '' })),
    tier === 'special' ? rtdbGet(env, `lottery/special_wins/${drawId}`).catch(() => null) : Promise.resolve(null),
    tier === 'special' ? rtdbGet(env, 'lottery/jackpot').catch(() => null) : Promise.resolve(null),
  ]);

  if (tier === 'special') {
    const parsedJp = parseJackpotPayload(rawJp);
    reward = clampLotteryJackpot(
      specWin?.jackpot || parsedJp?.hist?.[drawId] || LOTTERY_JACKPOT_BASE,
    );
  }

  const claimedPre = Array.isArray(claimedSnap.data) ? claimedSnap.data : [];
  if (lotClaimSnap.data || claimedPre.includes(ticketId)) {
    return jsonResp(request, { ok: false, alreadyClaimed: true, error: 'Bạn đã lĩnh thưởng tờ vé này rồi!' });
  }

  const parsedSeat = parseLotterySoldValue(num, seatVal);
  const ticketsPre = Array.isArray(ticketsSnap.data) ? ticketsSnap.data : [];
  const ownsTicket =
    ticketsPre.some((t) => t && t.id === ticketId) || (parsedSeat && parsedSeat.uid === user.uid);
  if (!ownsTicket) {
    return jsonResp(request, { ok: false, error: 'Không xác minh được chủ sở hữu vé số này!' }, 403);
  }

  const now = Date.now();
  const lockCas = await rtdbCas(
    env,
    `referrals/${user.uid}/${claimField}`,
    (cur) => {
      if (cur) return { __abort: true, result: { alreadyClaimed: true } };
      return { __value: now };
    },
    4,
    lotClaimSnap,
  );

  if (!lockCas.committed) {
    return jsonResp(request, { ok: false, alreadyClaimed: true, error: 'Bạn đã lĩnh thưởng tờ vé này rồi!' });
  }

  await Promise.all([
    rtdbCas(
      env,
      `referrals/${user.uid}/lotteryTickets`,
      (cur) => {
        const tickets = Array.isArray(cur) ? [...cur] : [];
        const tkIdx = tickets.findIndex((t) => t && t.id === ticketId);
        if (tkIdx < 0) return { __abort: true };
        tickets[tkIdx] = { ...tickets[tkIdx], claimed: true };
        return { __value: tickets };
      },
      6,
      ticketsSnap,
    ),
    rtdbCas(
      env,
      `referrals/${user.uid}/lotteryClaimed`,
      (cur) => {
        const arr = Array.isArray(cur) ? [...cur] : [];
        if (!arr.includes(ticketId)) arr.push(ticketId);
        return { __value: arr.slice(-150) };
      },
      6,
      claimedSnap,
    ),
    recordServerGrant(env, user.uid, reward, 0),
  ]);
  runBg(ctx, rtdbPatch(env, `referrals/${user.uid}`, { updatedAt: now }));

  return jsonResp(request, {
    ok: true,
    ticketId,
    drawId,
    num,
    tier,
    title,
    reward,
  });
}

// ============================================================================
// 5. ARCADE APIs (/api/arcade/*)
// ============================================================================

function getVnWeekKey(now = Date.now()) {
  const vn = new Date(now + TZ_VN_MS);
  const y = vn.getUTCFullYear();
  const m = vn.getUTCMonth();
  const d = vn.getUTCDate();
  const dow = (vn.getUTCDay() + 6) % 7;
  const mon = new Date(Date.UTC(y, m, d - dow));
  const jan1 = new Date(Date.UTC(mon.getUTCFullYear(), 0, 1));
  const weekNum = Math.floor((mon.getTime() - jan1.getTime()) / (7 * DAY_MS)) + 1;
  return `${mon.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

function getMasoiSeasonId(now = Date.now()) {
  const epochMs = Date.UTC(2026, 0, 1) - TZ_VN_MS;
  return Math.max(1, Math.floor((now - epochMs) / (14 * DAY_MS)) + 1);
}

const MASOI_SEASON_PRIZES = [
  { maxRank: 1, amount: 5000000 },
  { maxRank: 2, amount: 3000000 },
  { maxRank: 3, amount: 2000000 },
  { maxRank: 10, amount: 800000 },
];

async function handleArcadeBoard(request, env, ctx) {
  const url = new URL(request.url);
  const game = url.searchParams.get('game') === 'masoi' ? 'masoi' : 'caro';
  const now = Date.now();
  const curWeek = getVnWeekKey(now);
  const curSeason = getMasoiSeasonId(now);

  const cached = _arcadeBoardCache[game];
  if (cached && cached.exp > now) {
    return jsonResp(request, { ok: true, game, curWeek, curSeason, rows: cached.rows });
  }
  const edgeKey = `arcade_board_${game}`;
  const edge = await edgeCacheGet(edgeKey);
  if (edge && Array.isArray(edge.rows)) {
    _arcadeBoardCache[game] = { rows: edge.rows, exp: now + 45000 };
    return jsonResp(request, { ok: true, game, curWeek, curSeason, rows: edge.rows });
  }

  const raw = await rtdbGet(env, `serverEvent/arcade_${game}/board`).catch(() => null);
  const rows = [];
  if (raw && typeof raw === 'object') {
    for (const [uid, v] of Object.entries(raw)) {
      if (!v || typeof v !== 'object') continue;
      rows.push({ uid, ...v });
    }
  }
  if (game === 'masoi') {
    rows.sort((a, b) => (Number(b.mr) || 0) - (Number(a.mr) || 0) || (Number(b.wins) || 0) - (Number(a.wins) || 0));
  } else {
    rows.sort((a, b) => (Number(b.elo || b.pts || b.wins) || 0) - (Number(a.elo || a.pts || a.wins) || 0));
  }
  const top = rows.slice(0, 100);
  _arcadeBoardCache[game] = { rows: top, exp: now + 45000 };
  edgeCachePut(edgeKey, { rows: top }, 45, ctx);
  return jsonResp(request, { ok: true, game, curWeek, curSeason, rows: top });
}

async function handleMasoiRewards(request, env, user) {
  const curSeason = getMasoiSeasonId();
  const raw = await rtdbGet(env, `serverEvent/arcade_masoi/seasonRewards/${user.uid}`).catch(() => null);
  const pending = [];
  if (raw && typeof raw === 'object') {
    for (const [sKey, rec] of Object.entries(raw)) {
      if (!rec || typeof rec !== 'object' || rec.claimed) continue;
      pending.push({
        season: Number(rec.season || sKey) || 1,
        rank: Number(rec.rank) || 1,
        mr: Number(rec.mr) || 0,
        games: Number(rec.games) || 0,
        amount: Number(rec.amount) || 0,
        claimed: false,
      });
    }
  }
  pending.sort((a, b) => b.season - a.season);
  return jsonResp(request, { ok: true, curSeason, pending });
}

async function handleMasoiClaimSeason(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const season = Math.floor(Number(body.season) || 0);
  if (season <= 0) {
    return jsonResp(request, { ok: false, error: 'Mùa giải không hợp lệ.' }, 400);
  }
  const now = Date.now();
  const cas = await rtdbCas(env, `serverEvent/arcade_masoi/seasonRewards/${user.uid}`, (cur) => {
    const obj = cur && typeof cur === 'object' ? { ...cur } : {};
    const rec = obj[String(season)];
    if (!rec) return { __abort: true, result: { notFound: true } };
    if (rec.claimed) return { __abort: true, result: { alreadyClaimed: true } };
    obj[String(season)] = { ...rec, claimed: true, claimedAt: now };
    return { __value: obj, __result: { rec, all: obj } };
  });

  if (!cas.committed) {
    if (cas.result?.alreadyClaimed) {
      return jsonResp(request, { ok: false, alreadyClaimed: true, error: 'Bạn đã nhận thưởng mùa này rồi!' });
    }
    return jsonResp(request, { ok: false, error: 'Không tìm thấy phần thưởng mùa giải này.' }, 404);
  }
  const { rec, all } = cas.result;
  const rewardAmt = Number(rec.amount) || 0;
  if (rewardAmt > 0) {
    await recordServerGrant(env, user.uid, rewardAmt, 0);
  }
  const pending = Object.entries(all)
    .filter(([, r]) => r && !r.claimed)
    .map(([k, r]) => ({
      season: Number(r.season || k) || 1,
      rank: Number(r.rank) || 1,
      mr: Number(r.mr) || 0,
      games: Number(r.games) || 0,
      amount: Number(r.amount) || 0,
      claimed: false,
    }));
  return jsonResp(request, {
    ok: true,
    season,
    rank: Number(rec.rank) || 1,
    amount: rewardAmt,
    pending,
  });
}

// ============================================================================
// 6. CHÙA TÂM AN (TEMPLE) — 100% SERVER-SIDE TRÊN WORKER
// ============================================================================

let _templeFeedSeq = 0;

function getVnDayKey(now = Date.now()) {
  const vn = new Date(now + TZ_VN_MS);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTempleWeekKey(now = Date.now()) {
  const vn = new Date(now + TZ_VN_MS);
  const offset = (vn.getUTCDay() + 6) % 7;
  const mon = new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() - offset));
  return mon.toISOString().slice(0, 10);
}

function sanitizeTempleName(raw) {
  return (
    String(raw || 'Tiệm Trái Cây')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 28) || 'Tiệm Trái Cây'
  );
}

function createDefaultTempleUser(name, sex, day, weekKey, now = Date.now()) {
  return {
    v: 1,
    name,
    sex,
    day,
    weekKey,
    total: 0,
    week: 0,
    today: 0,
    offers: {},
    zenUsed: 0,
    zenCarryMs: 0,
    zenBonusCarry: 0,
    zenStartedAt: 0,
    fortuneUsed: 0,
    tamtinh: 0,
    pityTC: 0,
    pityTT: 0,
    donateMeritToday: 0,
    secrets: { bits: 0, claimed: 0 },
    claimedStages: [],
    stageMine: {},
    updatedAt: now,
  };
}

function normalizeTempleUser(raw, now, name, sex) {
  const day = getVnDayKey(now);
  const weekKey = getTempleWeekKey(now);
  const base = createDefaultTempleUser(name, sex, day, weekKey, now);
  if (!raw || typeof raw !== 'object') return base;

  const offers = {};
  if (raw.offers && typeof raw.offers === 'object') {
    for (const [k, v] of Object.entries(raw.offers)) {
      if (v && typeof v === 'object') {
        offers[k] = {
          used: Math.max(0, Math.round(Number(v.used) || 0)),
          readyAt: Math.max(0, Math.round(Number(v.readyAt) || 0)),
        };
      }
    }
  }
  // Tương thích dữ liệu cũ nếu có
  if (raw.actsToday && typeof raw.actsToday === 'object') {
    for (const [k, v] of Object.entries(raw.actsToday)) {
      const key = k.startsWith('act:') ? k : `act:${k}`;
      const used = Math.max(0, Math.round(Number(v) || 0));
      const readyAt = Math.max(0, Math.round(Number(raw.actsCd?.[k]) || 0));
      if (!offers[key]) offers[key] = { used, readyAt };
    }
  }
  if (raw.offersToday && typeof raw.offersToday === 'object') {
    for (const [k, v] of Object.entries(raw.offersToday)) {
      const used = Math.max(0, Math.round(Number(v) || 0));
      const readyAt = Math.max(0, Math.round(Number(raw.offersCd?.[k]) || 0));
      if (!offers[k]) offers[k] = { used, readyAt };
    }
  }

  let secretsObj = { bits: 0, claimed: 0 };
  if (raw.secrets && typeof raw.secrets === 'object') {
    secretsObj = {
      bits: Math.max(0, Number(raw.secrets.bits || 0) | 0),
      claimed: raw.secrets.claimed ? 1 : 0,
    };
  } else if (typeof raw.secrets === 'number') {
    secretsObj = {
      bits: Math.max(0, raw.secrets | 0),
      claimed: raw.secretClaimed ? 1 : 0,
    };
  }

  const stageMine = {};
  const rawMine = raw.stageMine && typeof raw.stageMine === 'object' ? raw.stageMine : raw.stageDonated;
  if (rawMine && typeof rawMine === 'object') {
    for (const [k, v] of Object.entries(rawMine)) {
      const amt = Math.max(0, Math.round(Number(v) || 0));
      if (amt > 0) stageMine[String(k)] = amt;
    }
  }

  const claimedStages = Array.isArray(raw.claimedStages)
    ? Array.from(
        new Set(raw.claimedStages.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n >= 0)),
      )
    : [];

  const rawZenBonusCarry = Number(raw.zenBonusCarry);
  const zenBonusCarry =
    Number.isFinite(rawZenBonusCarry) && rawZenBonusCarry > 0 && rawZenBonusCarry < 1
      ? Math.round(rawZenBonusCarry * 1e6) / 1e6
      : 0;

  const u = {
    v: 1,
    name: name || sanitizeTempleName(raw.name),
    sex: sex === 'f' || raw.sex === 'f' ? 'f' : 'm',
    day: typeof raw.day === 'string' && raw.day ? raw.day : day,
    weekKey: typeof raw.weekKey === 'string' && raw.weekKey ? raw.weekKey : weekKey,
    total: Math.max(0, Math.round(Number(raw.total) || 0)),
    week: Math.max(0, Math.round(Number(raw.week ?? raw.weekMerit) || 0)),
    today: Math.max(0, Math.round(Number(raw.today) || 0)),
    offers,
    zenUsed: Math.max(0, Math.round(Number(raw.zenUsed ?? raw.zenMinToday) || 0)),
    zenCarryMs: Math.max(0, Math.round(Number(raw.zenCarryMs) || 0)),
    zenBonusCarry,
    zenStartedAt: Math.max(0, Math.round(Number(raw.zenStartedAt) || 0)),
    fortuneUsed: Math.max(0, Math.round(Number(raw.fortuneUsed) || 0)),
    tamtinh: Math.max(0, Math.round(Number(raw.tamtinh) || 0)),
    pityTC: Math.max(0, Math.round(Number(raw.pityTC) || 0)),
    pityTT: Math.max(0, Math.round(Number(raw.pityTT) || 0)),
    donateMeritToday: Math.max(0, Math.round(Number(raw.donateMeritToday) || 0)),
    secrets: secretsObj,
    claimedStages,
    stageMine,
    updatedAt: Math.max(0, Math.round(Number(raw.updatedAt) || now)),
  };

  if (u.day !== day) {
    u.day = day;
    u.today = 0;
    u.offers = {};
    u.zenUsed = 0;
    u.zenCarryMs = 0;
    u.zenBonusCarry = 0;
    u.zenStartedAt = 0;
    u.fortuneUsed = 0;
    u.donateMeritToday = 0;
  }
  if (u.weekKey !== weekKey) {
    u.weekKey = weekKey;
    u.week = 0;
  }
  return u;
}

function getTempleTierObj(total, isWeekTop = false) {
  let cur = TEMPLE_TIERS[0];
  for (const t of TEMPLE_TIERS) {
    if (total >= t.min && (!t.weekTop || isWeekTop)) {
      cur = t;
    }
  }
  return cur;
}

function computeTempleTier(total, isWeekTop = false) {
  return getTempleTierObj(total, isWeekTop).id;
}

function computeTempleFortuneTurns(u) {
  const earned = Math.min(
    TEMPLE_FORTUNE_CFG.max,
    TEMPLE_FORTUNE_CFG.free + Math.floor((u.today || 0) / TEMPLE_FORTUNE_CFG.perMerit),
  );
  return Math.max(0, earned - (u.fortuneUsed || 0));
}

function settleTempleZenInPlace(u, now, isWeekTop = false) {
  if (!u.zenStartedAt || u.zenStartedAt <= 0) {
    return { merit: 0, minutes: 0 };
  }
  const elapsed = Math.max(0, Math.min(now - u.zenStartedAt, 15 * 60000));
  const totalMs = (u.zenCarryMs || 0) + elapsed;
  const mins = Math.floor(totalMs / 60000);
  const remMs = totalMs % 60000;
  const left = Math.max(0, TEMPLE_ZEN_CFG.capDay - (u.zenUsed || 0));
  const earnedMins = Math.min(mins, left);

  let merit = 0;
  if (earnedMins > 0) {
    const tierObj = getTempleTierObj(u.total, isWeekTop);
    const exact = earnedMins * TEMPLE_ZEN_CFG.perMin * (1 + (tierObj.zen || 0)) + (u.zenBonusCarry || 0);
    merit = Math.floor(exact);
    u.zenBonusCarry = Math.round((exact - merit) * 1e6) / 1e6;
  }

  u.zenUsed = Math.min(TEMPLE_ZEN_CFG.capDay, (u.zenUsed || 0) + earnedMins);
  u.zenCarryMs = u.zenUsed >= TEMPLE_ZEN_CFG.capDay ? 0 : remMs;
  u.zenStartedAt = u.zenUsed >= TEMPLE_ZEN_CFG.capDay ? 0 : now;
  if (merit > 0) {
    u.total += merit;
    u.week += merit;
    u.today += merit;
  }
  return { merit, minutes: earnedMins };
}

function buildTempleProfile(u) {
  return {
    v: 1,
    day: u.day,
    weekKey: u.weekKey,
    total: u.total,
    week: u.week,
    today: u.today,
    offers: u.offers || {},
    zenUsed: u.zenUsed || 0,
    zenCarryMs: u.zenCarryMs || 0,
    zenBonusCarry: u.zenBonusCarry || 0,
    zenStartedAt: u.zenStartedAt || 0,
    fortuneUsed: u.fortuneUsed || 0,
    tamtinh: u.tamtinh || 0,
    pityTC: u.pityTC || 0,
    pityTT: u.pityTT || 0,
    donateMeritToday: u.donateMeritToday || 0,
    secrets: {
      bits: u.secrets?.bits || 0,
      claimed: u.secrets?.claimed ? 1 : 0,
    },
    claimedStages: Array.isArray(u.claimedStages) ? u.claimedStages : [],
    stageMine: u.stageMine || {},
    updatedAt: u.updatedAt || Date.now(),
  };
}

function buildTempleMeState(u, isWeekTop) {
  const tier = computeTempleTier(u.total, isWeekTop);
  const bits = u.secrets?.bits || 0;
  const secrets = {
    bits,
    claimed: u.secrets?.claimed ? 1 : 0,
    all: (bits & TEMPLE_SECRETS_ALL_BITS) === TEMPLE_SECRETS_ALL_BITS,
  };
  return {
    total: u.total,
    week: u.week,
    today: u.today,
    tier,
    offers: u.offers || {},
    fortuneTurns: computeTempleFortuneTurns(u),
    tamtinh: u.tamtinh || 0,
    pityTC: Math.max(0, TEMPLE_FORTUNE_CFG.pityTC - (u.pityTC || 0)),
    zenUsed: Math.min(TEMPLE_ZEN_CFG.capDay, u.zenUsed || 0),
    zenLeft: Math.max(0, TEMPLE_ZEN_CFG.capDay - (u.zenUsed || 0)),
    donateMeritLeft: Math.max(0, TEMPLE_DONATE_CFG.meritCapDay - (u.donateMeritToday || 0)),
    secrets,
  };
}

function createDefaultTempleFund() {
  const stages = {};
  for (let i = 0; i < TEMPLE_STAGES.length; i++) {
    stages[String(i)] = { raised: 0, doneAt: 0, donors: {} };
  }
  return { stage: 0, stages };
}

function normalizeTempleFund(raw) {
  const def = createDefaultTempleFund();
  if (!raw || typeof raw !== 'object') return def;

  // Đọc danh sách các hạng mục đã hoàn thành (tương thích cả mảng done lẫn object done)
  const doneMap = {};
  if (Array.isArray(raw.done)) {
    for (const item of raw.done) {
      const idx =
        typeof item === 'number'
          ? item
          : TEMPLE_STAGES.findIndex((s, i) => s.id === String(item) || String(i) === String(item));
      if (idx >= 0 && idx < TEMPLE_STAGES.length) doneMap[idx] = 1;
    }
  } else if (raw.done && typeof raw.done === 'object') {
    for (const [k, v] of Object.entries(raw.done)) {
      if (!v) continue;
      const idx = TEMPLE_STAGES.findIndex((s, i) => s.id === String(k) || String(i) === String(k));
      if (idx >= 0) doneMap[idx] = Number(v) > 1000000000000 ? Math.round(Number(v)) : 1;
    }
  }

  const rawStageVal = Math.max(
    0,
    Math.min(TEMPLE_STAGES.length, Math.floor(Number(raw.stage ?? raw.stageIdx) || 0)),
  );

  const parseDonorsObj = (rawDonors) => {
    const out = {};
    if (!rawDonors || typeof rawDonors !== 'object') return out;
    for (const [dk, dv] of Object.entries(rawDonors)) {
      if (typeof dv === 'number') {
        const amt = Math.max(0, Math.round(dv));
        if (amt > 0) out[dk] = { name: 'Thí chủ', amount: amt };
      } else if (dv && typeof dv === 'object') {
        const amt = Math.max(
          0,
          Math.round(Number(dv.amount ?? dv.amt ?? dv.a ?? dv.total ?? dv.money) || 0),
        );
        if (amt > 0) {
          out[dk] = {
            name: sanitizeTempleName(dv.name ?? dv.n ?? dv.shopName),
            amount: amt,
          };
        }
      }
    }
    return out;
  };

  const stages = {};
  for (let i = 0; i < TEMPLE_STAGES.length; i++) {
    const stId = TEMPLE_STAGES[i].id;
    let src = null;
    if (raw.stages && typeof raw.stages === 'object') {
      src =
        raw.stages[String(i)] ||
        raw.stages[i] ||
        raw.stages[stId] ||
        raw.stages[`stage_${i}`] ||
        null;
    }
    if (!src) {
      src = raw[String(i)] || raw[stId] || raw[`stage_${i}`] || raw[`s${i}`] || null;
    }
    // Hỗ trợ dữ liệu phẳng trực tiếp tại gốc node fund (cho giai đoạn hiện tại)
    if (!src && i === rawStageVal && (raw.donors || raw.raised || raw.amount)) {
      src = {
        raised: raw.raised ?? raw.amount ?? raw.total ?? 0,
        doneAt: raw.doneAt ?? raw.completedAt ?? 0,
        donors: raw.donors || {},
      };
    }
    if (!src || typeof src !== 'object') src = {};

    const donors = parseDonorsObj(src.donors || src.contributors || src.topMap);
    let donorSum = 0;
    for (const d of Object.values(donors)) donorSum += d.amount;

    const rawRaised = Math.max(
      0,
      Math.round(Number(src.raised ?? src.amount ?? src.total ?? src.money) || 0),
    );
    const raised = Math.max(donorSum, rawRaised);
    let doneAt = Math.max(0, Math.round(Number(src.doneAt ?? src.completedAt) || 0));
    if (!doneAt && (src.done === true || doneMap[i] || i < rawStageVal)) {
      doneAt = Number(doneMap[i]) > 1000000000000 ? Number(doneMap[i]) : 1;
    }
    stages[String(i)] = { raised, doneAt, donors };
  }

  let stage = rawStageVal;
  while (stage < TEMPLE_STAGES.length && stages[String(stage)].doneAt > 0) {
    stage++;
  }
  return { stage, stages };
}

function countTempleStagePeople(stObj) {
  let people = 0;
  if (stObj && stObj.donors && typeof stObj.donors === 'object') {
    for (const d of Object.values(stObj.donors)) {
      if (d && Number(d.amount) >= TEMPLE_DONATE_CFG.personMin) {
        people++;
      }
    }
  }
  return people;
}

function buildStoredFundSummary(fundData, now = Date.now()) {
  const f = normalizeTempleFund(fundData);
  const done = [];
  const doneAtMap = {};
  for (let i = 0; i < TEMPLE_STAGES.length; i++) {
    const stDoneAt = Math.max(0, Math.round(Number(f.stages[String(i)]?.doneAt) || 0));
    if (stDoneAt > 0) doneAtMap[String(i)] = stDoneAt;
    if (stDoneAt > 0 || i < f.stage) {
      done.push(i);
    }
  }

  const activeIdx = f.stage;
  const curObj = f.stages[String(activeIdx)] || { raised: 0, doneAt: 0, donors: {} };
  const people = countTempleStagePeople(curObj);
  const donorEntries = Object.entries(curObj.donors || {})
    .map(([id, d]) => ({
      id,
      name: sanitizeTempleName(d?.name),
      amount: Math.max(0, Math.round(Number(d?.amount) || 0)),
    }))
    .filter((x) => x.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  return {
    stage: activeIdx,
    raised: curObj.raised || 0,
    people,
    done,
    doneAtMap,
    top: donorEntries.slice(0, 10),
    updatedAt: now,
  };
}

function buildClientFundFromSummary(summary, mine = 0) {
  return {
    stage: Math.max(0, Math.floor(Number(summary?.stage) || 0)),
    raised: Math.max(0, Math.round(Number(summary?.raised) || 0)),
    people: Math.max(0, Math.floor(Number(summary?.people) || 0)),
    done: Array.isArray(summary?.done) ? summary.done : [],
    mine: Math.max(0, Math.round(Number(mine) || 0)),
    top: Array.isArray(summary?.top) ? summary.top : [],
  };
}

async function getTempleFundSummaryCached(env, ctx, bypass = false) {
  const now = Date.now();
  if (!bypass && _templeCache.fundSummary.data && _templeCache.fundSummary.exp > now) {
    return _templeCache.fundSummary.data;
  }
  if (!bypass) {
    const cached = await edgeCacheGet('temple_fund_summary');
    if (cached && typeof cached.stage === 'number' && cached.doneAtMap) {
      _templeCache.fundSummary = { data: cached, exp: now + 15000 };
      return cached;
    }
  }
  const rawSum = await rtdbGet(env, 'serverEvent/temple/fundSummary').catch(() => undefined);
  if (
    rawSum &&
    typeof rawSum === 'object' &&
    typeof rawSum.stage === 'number' &&
    Array.isArray(rawSum.done) &&
    rawSum.doneAtMap &&
    typeof rawSum.doneAtMap === 'object'
  ) {
    _templeCache.fundSummary = { data: rawSum, exp: now + 15000 };
    edgeCachePut('temple_fund_summary', rawSum, 15, ctx);
    return rawSum;
  }
  if (rawSum === null) {
    // Khởi tạo node fundSummary 1 lần duy nhất từ node fund gốc (tương thích dữ liệu cũ)
    const fullRaw = await rtdbGet(env, 'serverEvent/temple/fund').catch(() => undefined);
    if (fullRaw !== undefined) {
      const summary = buildStoredFundSummary(fullRaw, now);
      runBg(ctx, rtdbPut(env, 'serverEvent/temple/fundSummary', summary));
      _templeCache.fundSummary = { data: summary, exp: now + 15000 };
      edgeCachePut('temple_fund_summary', summary, 15, ctx);
      return summary;
    }
  }
  return buildStoredFundSummary(null, now);
}

async function getTempleWeekBoardCached(env, weekKey, ctx, bypass = false) {
  const now = Date.now();
  const c = _templeCache.weekBoard[weekKey];
  if (!bypass && c && c.exp > now) {
    return c.data;
  }
  const edgeKey = `temple_board_week_${weekKey}`;
  if (!bypass) {
    const cached = await edgeCacheGet(edgeKey);
    if (cached && typeof cached === 'object') {
      _templeCache.weekBoard[weekKey] = { data: cached, exp: now + 45000 };
      return cached;
    }
  }
  const raw = await rtdbGet(env, `serverEvent/temple/board/week/${weekKey}`).catch(() => null);
  const map = raw && typeof raw === 'object' ? raw : {};
  _templeCache.weekBoard[weekKey] = { data: map, exp: now + 45000 };
  edgeCachePut(edgeKey, map, 45, ctx);
  return map;
}

async function getTempleTotalBoardCached(env, ctx, bypass = false) {
  const now = Date.now();
  if (!bypass && _templeCache.totalBoard.data && _templeCache.totalBoard.exp > now) {
    return _templeCache.totalBoard.data;
  }
  if (!bypass) {
    const cached = await edgeCacheGet('temple_board_total');
    if (cached && typeof cached === 'object') {
      _templeCache.totalBoard = { data: cached, exp: now + 45000 };
      return cached;
    }
  }
  const raw = await rtdbGet(env, 'serverEvent/temple/board/total').catch(() => null);
  const map = raw && typeof raw === 'object' ? raw : {};
  _templeCache.totalBoard = { data: map, exp: now + 45000 };
  edgeCachePut('temple_board_total', map, 45, ctx);
  return map;
}

async function getTemplePresenceCached(env, ctx) {
  const now = Date.now();
  if (_templeCache.presence.data && _templeCache.presence.exp > now) {
    return _templeCache.presence.data;
  }
  const cached = await edgeCacheGet('temple_presence');
  if (cached && typeof cached === 'object') {
    _templeCache.presence = { data: cached, exp: now + 15000 };
    return cached;
  }
  const raw = await rtdbGet(env, 'serverEvent/temple/presence').catch(() => null);
  const map = raw && typeof raw === 'object' ? raw : {};
  _templeCache.presence = { data: map, exp: now + 15000 };
  edgeCachePut('temple_presence', map, 15, ctx);
  return map;
}

async function getTempleFeedCached(env, ctx) {
  const now = Date.now();
  if (_templeCache.feed.data && _templeCache.feed.exp > now) {
    return _templeCache.feed.data;
  }
  const cached = await edgeCacheGet('temple_feed');
  if (cached && typeof cached === 'object') {
    _templeCache.feed = { data: cached, exp: now + 15000 };
    return cached;
  }
  const raw = await rtdbGet(
    env,
    'serverEvent/temple/feed',
    'orderBy=%22%24key%22&limitToLast=18',
  ).catch(() => null);
  const map = raw && typeof raw === 'object' ? raw : {};
  _templeCache.feed = { data: map, exp: now + 15000 };
  edgeCachePut('temple_feed', map, 15, ctx);
  return map;
}

async function getTempleAbbotInfo(env, weekKey, ctx) {
  const now = Date.now();
  const c = _templeCache.abbot[weekKey];
  if (c && c.exp > now) {
    return c.data;
  }

  const edgeKey = `temple_abbot_${weekKey}`;
  const edgeCached = await edgeCacheGet(edgeKey);
  if (edgeCached && typeof edgeCached === 'object' && typeof edgeCached.topKey === 'string') {
    const ttlMs = edgeCached.abbot ? 600000 : 120000;
    _templeCache.abbot[weekKey] = { data: edgeCached, exp: now + ttlMs };
    return edgeCached;
  }

  const ABBOT_MIN_TOTAL = TEMPLE_TIERS[TEMPLE_TIERS.length - 1].min; // 1.000.000
  const stored = await rtdbGet(env, `serverEvent/temple/abbot/${weekKey}`).catch(() => undefined);

  if (stored && typeof stored === 'object') {
    if (stored.resolved) {
      const result = {
        topKey: typeof stored.topKey === 'string' ? stored.topKey : '',
        abbot: stored.abbot && typeof stored.abbot === 'object' ? stored.abbot : null,
      };
      _templeCache.abbot[weekKey] = { data: result, exp: now + 600000 };
      edgeCachePut(edgeKey, result, 600, ctx);
      return result;
    }
    if (stored.candidateKey) {
      // Chỉ đọc đúng 1 node ~100B của ứng viên top 1 tuần trước xem đã đủ 1.000.000 chưa
      const totalEntry = await rtdbGet(
        env,
        `serverEvent/temple/board/total/${stored.candidateKey}`,
      ).catch(() => null);
      const totalScore = Math.max(
        Math.floor(Number(stored.candidateScore) || 0),
        Math.floor(Number(totalEntry?.score ?? totalEntry?.total) || 0),
      );
      if (totalScore >= ABBOT_MIN_TOTAL) {
        const abbot = {
          id: stored.candidateKey,
          name: sanitizeTempleName(totalEntry?.name || stored.candidateName),
          sex: (totalEntry?.sex || stored.candidateSex) === 'f' ? 'f' : 'm',
          score: Math.floor(Number(stored.candidateScore) || 0),
          totalScore,
        };
        const result = { topKey: stored.candidateKey, abbot };
        runBg(
          ctx,
          rtdbPut(env, `serverEvent/temple/abbot/${weekKey}`, {
            resolved: true,
            topKey: stored.candidateKey,
            abbot,
            computedAt: now,
          }),
        );
        _templeCache.abbot[weekKey] = { data: result, exp: now + 600000 };
        edgeCachePut(edgeKey, result, 600, ctx);
        return result;
      }
      const pendingRes = { topKey: '', abbot: null };
      _templeCache.abbot[weekKey] = { data: pendingRes, exp: now + 120000 };
      edgeCachePut(edgeKey, pendingRes, 120, ctx);
      return pendingRes;
    }
  }

  // Tính 1 lần duy nhất cho tuần mới (chỉ chạy khi chưa có node abbot/{weekKey})
  const curMonMs = Date.parse(`${weekKey}T00:00:00Z`);
  const prevWeekKey = Number.isFinite(curMonMs)
    ? new Date(curMonMs - 7 * DAY_MS).toISOString().slice(0, 10)
    : getTempleWeekKey(now - 7 * DAY_MS);

  const prevWeekMap = await getTempleWeekBoardCached(env, prevWeekKey, ctx, false);

  let topKey = '';
  let topScore = 0;
  let topUpdatedAt = Infinity;
  let topEntry = null;

  for (const [k, v] of Object.entries(prevWeekMap)) {
    if (!v || typeof v !== 'object') continue;
    const sc = Math.max(0, Math.floor(Number(v.score) || 0));
    if (sc <= 0) continue;
    const upd = Number(v.updatedAt) || 0;
    if (sc > topScore || (sc === topScore && upd < topUpdatedAt)) {
      topScore = sc;
      topUpdatedAt = upd;
      topKey = k;
      topEntry = v;
    }
  }

  if (!topKey || !topEntry) {
    const emptyRes = { topKey: '', abbot: null };
    if (stored === null) {
      runBg(
        ctx,
        rtdbPut(env, `serverEvent/temple/abbot/${weekKey}`, {
          resolved: true,
          topKey: '',
          abbot: null,
          computedAt: now,
        }),
      );
    }
    _templeCache.abbot[weekKey] = { data: emptyRes, exp: now + 600000 };
    edgeCachePut(edgeKey, emptyRes, 600, ctx);
    return emptyRes;
  }

  // Chỉ đọc đúng 1 entry của ứng viên top 1 thay vì tải toàn bộ board/total
  const totalEntry = await rtdbGet(env, `serverEvent/temple/board/total/${topKey}`).catch(() => null);
  const totalScore = Math.max(
    topScore,
    Math.floor(Number(topEntry.total ?? topEntry.totalScore) || 0),
    Math.floor(Number(totalEntry?.score ?? totalEntry?.total) || 0),
  );

  // Chưa đủ 1.000.000 công đức tổng thì không được phong Trụ Trì (lưu ứng viên để kiểm tra nhẹ về sau)
  if (totalScore < ABBOT_MIN_TOTAL) {
    const pendingRes = { topKey: '', abbot: null };
    if (stored === null) {
      runBg(
        ctx,
        rtdbPut(env, `serverEvent/temple/abbot/${weekKey}`, {
          resolved: false,
          candidateKey: topKey,
          candidateScore: topScore,
          candidateName: sanitizeTempleName(totalEntry?.name || topEntry.name),
          candidateSex: (totalEntry?.sex || topEntry.sex) === 'f' ? 'f' : 'm',
          topKey: '',
          abbot: null,
          computedAt: now,
        }),
      );
    }
    _templeCache.abbot[weekKey] = { data: pendingRes, exp: now + 120000 };
    edgeCachePut(edgeKey, pendingRes, 120, ctx);
    return pendingRes;
  }

  const abbot = {
    id: topKey,
    name: sanitizeTempleName(totalEntry?.name || topEntry.name),
    sex: (totalEntry?.sex || topEntry.sex) === 'f' ? 'f' : 'm',
    score: topScore,
    totalScore,
  };
  const result = { topKey, abbot };
  if (stored === null) {
    runBg(
      ctx,
      rtdbPut(env, `serverEvent/temple/abbot/${weekKey}`, {
        resolved: true,
        topKey,
        abbot,
        computedAt: now,
      }),
    );
  }
  _templeCache.abbot[weekKey] = { data: result, exp: now + 600000 };
  edgeCachePut(edgeKey, result, 600, ctx);
  return result;
}

async function syncTempleBoards(env, playerKey, u, weekKey, now) {
  const weekPayload = {
    name: u.name,
    sex: u.sex,
    score: u.week,
    total: u.total,
    updatedAt: now,
  };
  const totalPayload = {
    name: u.name,
    sex: u.sex,
    score: u.total,
    total: u.total,
    updatedAt: now,
  };
  await Promise.all([
    rtdbPut(env, `serverEvent/temple/board/week/${weekKey}/${playerKey}`, weekPayload).catch(() => undefined),
    rtdbPut(env, `serverEvent/temple/board/total/${playerKey}`, totalPayload).catch(() => undefined),
  ]);
  if (_templeCache.weekBoard[weekKey]?.data) {
    _templeCache.weekBoard[weekKey].data[playerKey] = weekPayload;
  }
  if (_templeCache.totalBoard.data) {
    _templeCache.totalBoard.data[playerKey] = totalPayload;
  }
}

async function pushTempleFeed(env, entry) {
  const now = Date.now();
  _templeFeedSeq = (_templeFeedSeq + 1) % 1000;
  const numId = now * 1000 + _templeFeedSeq;
  const key = `${now}_${String(_templeFeedSeq).padStart(3, '0')}_${Math.random().toString(36).slice(2, 5)}`;
  const item = {
    id: numId,
    playerKey: entry.playerKey || '',
    kind: entry.kind || 'act',
    ref: entry.ref || '',
    detail: entry.detail || '',
    name: sanitizeTempleName(entry.name),
    sex: entry.sex === 'f' ? 'f' : 'm',
    tier: entry.tier || 'khach',
    merit: Math.max(0, Math.round(Number(entry.merit) || 0)),
    at: now,
  };
  await rtdbPut(env, `serverEvent/temple/feed/${key}`, item).catch(() => undefined);
  // Chèn thẳng vào RAM cache thay vì hủy cache (tránh tạo thêm lượt đọc RTDB không cần thiết)
  if (_templeCache.feed.data && typeof _templeCache.feed.data === 'object') {
    _templeCache.feed.data[key] = item;
    const keys = Object.keys(_templeCache.feed.data);
    if (keys.length > 24) {
      keys.sort();
      for (let i = 0; i < keys.length - 24; i++) {
        delete _templeCache.feed.data[keys[i]];
      }
    }
  }
}

async function grantTempleLixis(env, uid, gifts, message, now) {
  if (!Array.isArray(gifts) || gifts.length === 0) return undefined;
  const newItems = [];
  let seq = 0;
  for (const g of gifts) {
    const giftKey = g && (g.item || g.type);
    if (!giftKey || !TEMPLE_LIXI_META[giftKey]) continue;
    const meta = TEMPLE_LIXI_META[giftKey];
    const count = Math.max(1, Math.min(20, Math.floor(Number(g.count) || 1)));
    for (let i = 0; i < count; i++) {
      seq++;
      const rand = Math.random().toString(36).slice(2, 7);
      newItems.push({
        id: `TPL_${now}_${rand}_${seq}`,
        amount: 0,
        isRandom: true,
        maxAmount: meta.maxAmount,
        style: meta.style,
        senderName: 'Chùa Tâm An',
        message: message || 'Lộc Chùa Tâm An chúc chủ tiệm vạn sự bình an!',
        receivedAt: now + seq,
        createdAt: now,
      });
    }
  }
  if (newItems.length === 0) return undefined;

  const cas = await rtdbCas(env, `referrals/${uid}/lixiBag`, (cur) => {
    const existing = Array.isArray(cur) ? cur.filter((x) => x && x.id) : [];
    const seen = new Set();
    const merged = [];
    for (const item of [...newItems, ...existing]) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(item);
    }
    merged.sort((a, b) => (Number(b.receivedAt) || 0) - (Number(a.receivedAt) || 0));
    return { __value: merged.slice(0, 100) };
  });
  return cas.data;
}

function buildTemplePresenceAndFeed(presMap, feedMap, playerKey, active, myPresItem, now) {
  const activeAll = [];
  let sawMe = false;
  for (const [k, v] of Object.entries(presMap || {})) {
    if (!v || typeof v !== 'object') continue;
    const atMs = Number(v.at) || 0;
    if (now - atMs <= TEMPLE_PRESENCE_TTL_MS) {
      const isMine = k === playerKey;
      if (isMine) sawMe = true;
      activeAll.push({
        id: k,
        name: sanitizeTempleName(v.name),
        sex: v.sex === 'f' ? 'f' : 'm',
        tier: v.tier || 'khach',
        at: atMs,
        mine: isMine,
      });
    }
  }
  const otherPresence = activeAll.filter((p) => !p.mine).slice(0, 32);
  const present = Math.max(1, activeAll.length + (active && myPresItem && !sawMe ? 1 : 0));

  const feedList = Object.values(feedMap || {})
    .filter((x) => x && typeof x === 'object' && now - (Number(x.at) || 0) <= TEMPLE_FEED_TTL_MS)
    .sort((a, b) => (Number(b.id || b.at) || 0) - (Number(a.id || a.at) || 0))
    .slice(0, 18)
    .map((x) => ({
      id: Number(x.id) || Number(x.at) || 0,
      playerKey: String(x.playerKey || ''),
      kind: String(x.kind || 'act'),
      ref: String(x.ref || ''),
      detail: String(x.detail || ''),
      name: sanitizeTempleName(x.name),
      sex: x.sex === 'f' ? 'f' : 'm',
      tier: x.tier || 'khach',
      merit: Math.max(0, Math.round(Number(x.merit) || 0)),
      at: Number(x.at) || 0,
      mine: String(x.playerKey || '') === playerKey,
    }));

  return { present, otherPresence, feedList };
}

async function handleTempleState(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const now = Date.now();
  const weekKey = getTempleWeekKey(now);
  const playerKey = `u_${user.uid}`;
  const name = sanitizeTempleName(body.name);
  const sex = body.sex === 'f' ? 'f' : 'm';
  const first = !!body.first;
  const active = body.active !== false;
  const pollOnlyReq = !!body.pollOnly && !first;
  const pingPresence = body.pingPresence !== false;
  const clientClaimedStages = Array.isArray(body.claimedStages)
    ? body.claimedStages.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n >= 0)
    : null;

  // Đọc dữ liệu chung từ RAM/Edge Cache (15s/10m) — hầu như 0 lượt đọc RTDB
  const sharedPromise = Promise.all([
    getTempleFundSummaryCached(env, ctx, false),
    getTempleAbbotInfo(env, weekKey, ctx),
    getTemplePresenceCached(env, ctx),
    getTempleFeedCached(env, ctx),
  ]);
  // Nếu không phải pollOnly -> đọc sẵn hồ sơ user song song luôn
  const userSnapPromise = pollOnlyReq
    ? Promise.resolve(null)
    : rtdbGetWithEtag(env, `serverEvent/temple/users/${playerKey}`).catch(() => ({ data: null, etag: '' }));

  const [[fundSum, abbotInfo, presMap, feedMap], initialUserSnap] = await Promise.all([
    sharedPromise,
    userSnapPromise,
  ]);
  const isWeekTop = abbotInfo.topKey === playerKey;

  // Kiểm tra nhanh xem có công trình nào vừa hoàn thành trong 14 ngày mà client chưa nhận quà không
  const claimWindowMs = TEMPLE_STAGE_GIFTS.claimDays * DAY_MS;
  const claimableStageIdxs = [];
  const doneAtMap = fundSum.doneAtMap && typeof fundSum.doneAtMap === 'object' ? fundSum.doneAtMap : {};
  for (let idx = 0; idx < TEMPLE_STAGES.length; idx++) {
    const doneAt = Number(doneAtMap[String(idx)]) || 0;
    if (doneAt > 1 && now - doneAt <= claimWindowMs) {
      claimableStageIdxs.push(idx);
    }
  }
  const clientClaimedSet = new Set(clientClaimedStages || []);
  const needStageClaimUpgrade =
    claimableStageIdxs.length > 0 &&
    (!clientClaimedStages || claimableStageIdxs.some((idx) => !clientClaimedSet.has(idx)));

  // NHÁNH NHẸ (pollOnly 20s): Không đọc/ghi users/{playerKey} hay board/*
  if (pollOnlyReq && !needStageClaimUpgrade) {
    let myPresItem = null;
    if (active && pingPresence) {
      const totalHint = Math.max(0, Math.round(Number(body.total) || 0));
      const reqTier = typeof body.tier === 'string' ? body.tier : '';
      const validTier = TEMPLE_TIERS.some((t) => t.id === reqTier)
        ? reqTier === 'trutri' && !isWeekTop
          ? computeTempleTier(totalHint, false)
          : reqTier
        : computeTempleTier(totalHint, isWeekTop);
      myPresItem = {
        name,
        sex,
        tier: validTier,
        total: totalHint,
        zen: body.zen ? 1 : 0,
        at: now,
      };
      runBg(ctx, rtdbPut(env, `serverEvent/temple/presence/${playerKey}`, myPresItem));
      if (_templeCache.presence.data) {
        _templeCache.presence.data[playerKey] = myPresItem;
      }
    }

    const { present, otherPresence, feedList } = buildTemplePresenceAndFeed(
      presMap,
      feedMap,
      playerKey,
      active,
      myPresItem,
      now,
    );

    return jsonResp(request, {
      ok: true,
      enabled: true,
      pollOnly: true,
      serverTime: now,
      present,
      presence: otherPresence,
      abbot: abbotInfo.abbot,
      fund: buildClientFundFromSummary(fundSum, 0),
      feed: feedList,
      stageGifts: [],
    });
  }

  // NHÁNH ĐẦY ĐỦ (first / syncMe / có công trình mới hoàn thành cần trao quà)
  const userSnap =
    initialUserSnap ||
    (await rtdbGetWithEtag(env, `serverEvent/temple/users/${playerKey}`).catch(() => ({ data: null, etag: '' })));
  const rawUser = userSnap.data;

  // Chỉ đọc điểm/tiền góp cũ của ĐÚNG 1 user (100B thay vì tải cả BXH hàng trăm KB) khi chưa có dữ liệu Worker
  let legacyTotal = 0;
  let legacyWeek = 0;
  let legacyCurStageMine = 0;
  const activeStageIdx = Math.max(0, Math.floor(Number(fundSum.stage) || 0));

  if (!rawUser) {
    const [totEntry, wkEntry, donorEntry] = await Promise.all([
      rtdbGet(env, `serverEvent/temple/board/total/${playerKey}`).catch(() => null),
      rtdbGet(env, `serverEvent/temple/board/week/${weekKey}/${playerKey}`).catch(() => null),
      activeStageIdx < TEMPLE_STAGES.length && fundSum.raised > 0
        ? rtdbGet(env, `serverEvent/temple/fund/stages/${activeStageIdx}/donors/${playerKey}`).catch(() => null)
        : Promise.resolve(null),
    ]);
    legacyTotal = Math.max(0, Math.floor(Number(totEntry?.score ?? totEntry?.total) || 0));
    legacyWeek = Math.max(0, Math.floor(Number(wkEntry?.score) || 0));
    legacyCurStageMine = Math.max(
      0,
      Math.round(Number(typeof donorEntry === 'number' ? donorEntry : donorEntry?.amount) || 0),
    );
  } else if (
    first &&
    activeStageIdx < TEMPLE_STAGES.length &&
    fundSum.raised > 0 &&
    !(Number(rawUser.stageMine?.[String(activeStageIdx)]) > 0)
  ) {
    const donorEntry = await rtdbGet(
      env,
      `serverEvent/temple/fund/stages/${activeStageIdx}/donors/${playerKey}`,
    ).catch(() => null);
    legacyCurStageMine = Math.max(
      0,
      Math.round(Number(typeof donorEntry === 'number' ? donorEntry : donorEntry?.amount) || 0),
    );
  }

  const previewU = normalizeTempleUser(rawUser, now, name, sex);
  const needsUserWrite =
    !rawUser ||
    rawUser.day !== previewU.day ||
    rawUser.weekKey !== previewU.weekKey ||
    previewU.name !== sanitizeTempleName(rawUser.name) ||
    previewU.sex !== (rawUser.sex === 'f' ? 'f' : 'm') ||
    legacyTotal > previewU.total ||
    legacyWeek > previewU.week ||
    previewU.week > previewU.total ||
    legacyCurStageMine > (Number(previewU.stageMine?.[String(activeStageIdx)]) || 0) ||
    Number(rawUser.zenStartedAt) > 0;

  let u = previewU;
  let zenMeritSettled = 0;

  if (needsUserWrite) {
    const userCas = await rtdbCas(
      env,
      `serverEvent/temple/users/${playerKey}`,
      (cur) => {
        const next = normalizeTempleUser(cur, now, name, sex);
        if (legacyTotal > next.total) next.total = legacyTotal;
        if (legacyWeek > next.week) next.week = legacyWeek;
        if (next.week > next.total) next.total = next.week;
        if (legacyCurStageMine > (Number(next.stageMine?.[String(activeStageIdx)]) || 0)) {
          next.stageMine[String(activeStageIdx)] = legacyCurStageMine;
        }
        if (first) {
          next.zenStartedAt = 0;
        } else if (next.zenStartedAt > 0) {
          const s = settleTempleZenInPlace(next, now, isWeekTop);
          zenMeritSettled = s.merit;
        }
        next.updatedAt = now;
        return { __value: next };
      },
      6,
      userSnap,
    );
    if (userCas.data) u = userCas.data;
  }

  if (zenMeritSettled > 0) {
    runBg(ctx, syncTempleBoards(env, playerKey, u, weekKey, now));
  }

  const tier = computeTempleTier(u.total, isWeekTop);

  // 2. Cập nhật presence của bản thân chạy nền (không chặn tốc độ phản hồi)
  let myPresItem = null;
  if (active && pingPresence) {
    myPresItem = {
      name: u.name,
      sex: u.sex,
      tier,
      total: u.total,
      zen: u.zenStartedAt > 0 ? 1 : 0,
      at: now,
    };
    runBg(ctx, rtdbPut(env, `serverEvent/temple/presence/${playerKey}`, myPresItem));
    if (_templeCache.presence.data) {
      _templeCache.presence.data[playerKey] = myPresItem;
    }
  }

  const { present, otherPresence, feedList } = buildTemplePresenceAndFeed(
    presMap,
    feedMap,
    playerKey,
    active,
    myPresItem,
    now,
  );

  // 3. Tự động kiểm tra & trao quà hoàn thành công trình Chùa (trong hạn 14 ngày)
  const stageGifts = [];
  const newlyClaimedStages = [];
  const allStageLixis = [];

  for (const idx of claimableStageIdxs) {
    if (Array.isArray(u.claimedStages) && u.claimedStages.includes(idx)) continue;

    const claimPath = `serverEvent/temple/claims/${playerKey}/stage_${idx}`;
    const claimCas = await rtdbCas(env, claimPath, (cur) => {
      if (cur) return { __abort: true, result: { already: true } };
      return { __value: now };
    });
    if (!claimCas.committed) {
      if (claimCas.result?.already) newlyClaimedStages.push(idx);
      continue;
    }

    newlyClaimedStages.push(idx);
    // Chỉ đọc đúng 1 node donor (~60B) của người chơi cho hạng mục vừa hoàn thành
    const donorNode = await rtdbGet(
      env,
      `serverEvent/temple/fund/stages/${idx}/donors/${playerKey}`,
    ).catch(() => null);
    const donorAmt = Math.max(
      0,
      Math.round(Number(typeof donorNode === 'number' ? donorNode : donorNode?.amount) || 0),
    );
    const myDon = Math.max(donorAmt, Math.max(0, Math.round(Number(u.stageMine?.[String(idx)]) || 0)));

    const gifts = [...TEMPLE_STAGE_GIFTS.all];
    let matchedTier = '';
    for (const tr of TEMPLE_STAGE_GIFTS.tiers) {
      if (myDon >= tr.min) {
        matchedTier = tr.id;
        gifts.push(...tr.gifts);
        break;
      }
    }
    stageGifts.push({
      stage: idx,
      name: TEMPLE_STAGES[idx].name,
      tier: matchedTier,
      gifts,
    });
    allStageLixis.push(...gifts);
  }

  let lixiBag;
  if (newlyClaimedStages.length > 0) {
    let totalStageMoney = 0;
    for (const g of allStageLixis) {
      if (g && g.item === 'money' && Number(g.amount) > 0) {
        totalStageMoney += Math.round(Number(g.amount));
      }
    }
    const syncClaimPromise = rtdbCas(env, `serverEvent/temple/users/${playerKey}`, (cur) => {
      const nextU = normalizeTempleUser(cur, now, name, sex);
      const set = new Set(nextU.claimedStages || []);
      for (const idx of newlyClaimedStages) set.add(idx);
      nextU.claimedStages = Array.from(set).sort((a, b) => a - b);
      nextU.updatedAt = now;
      return { __value: nextU };
    });
    const lixiPromise =
      allStageLixis.length > 0
        ? grantTempleLixis(env, user.uid, allStageLixis, 'Quà khánh thành công trình Chùa Tâm An!', now)
        : Promise.resolve(undefined);
    const grantPromise =
      totalStageMoney > 0 ? recordServerGrant(env, user.uid, totalStageMoney, 0) : Promise.resolve();

    const [syncClaimCas, grantedBag] = await Promise.all([syncClaimPromise, lixiPromise, grantPromise]);
    if (syncClaimCas.committed && syncClaimCas.data) u = syncClaimCas.data;
    lixiBag = grantedBag;
  }

  const profile = buildTempleProfile(u);
  const meState = buildTempleMeState(u, isWeekTop);
  const myCurStageMine = Math.max(
    legacyCurStageMine,
    Math.max(0, Math.round(Number(u.stageMine?.[String(activeStageIdx)]) || 0)),
  );
  const fundSummary = buildClientFundFromSummary(fundSum, myCurStageMine);

  return jsonResp(request, {
    ok: true,
    enabled: true,
    serverTime: now,
    present,
    presence: otherPresence,
    abbot: abbotInfo.abbot,
    secrets: meState.secrets,
    me: meState,
    profile,
    fund: fundSummary,
    feed: feedList,
    stageGifts,
    ...(lixiBag ? { lixiBag } : {}),
  });
}

async function handleTempleLeave(request, env, user, ctx) {
  const playerKey = `u_${user.uid}`;
  const now = Date.now();
  const weekKey = getTempleWeekKey(now);

  if (_templeCache.presence.data) {
    delete _templeCache.presence.data[playerKey];
  }

  const [, userSnap] = await Promise.all([
    rtdbDelete(env, `serverEvent/temple/presence/${playerKey}`).catch(() => undefined),
    rtdbGetWithEtag(env, `serverEvent/temple/users/${playerKey}`).catch(() => ({ data: null, etag: '' })),
  ]);
  const rawU = userSnap.data;

  // Nếu người chơi đang ngồi thiền mà thoát luôn -> chốt công đức thiền an toàn
  if (rawU && Number(rawU.zenStartedAt) > 0) {
    const abbotInfo = await getTempleAbbotInfo(env, weekKey, ctx);
    const isWeekTop = abbotInfo.topKey === playerKey;
    let settled = 0;
    const cas = await rtdbCas(
      env,
      `serverEvent/temple/users/${playerKey}`,
      (cur) => {
        if (!cur || !cur.zenStartedAt) return { __abort: true };
        const u = normalizeTempleUser(cur, now, cur.name, cur.sex);
        const s = settleTempleZenInPlace(u, now, isWeekTop);
        settled = s.merit;
        u.zenStartedAt = 0;
        u.updatedAt = now;
        return { __value: u };
      },
      6,
      userSnap,
    );
    if (cas.committed && settled > 0) {
      runBg(ctx, syncTempleBoards(env, playerKey, cas.data, weekKey, now));
    }
  }
  return jsonResp(request, { ok: true });
}

async function handleTempleAct(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const actId = String(body.act || '').trim();
  const def = TEMPLE_ACTS[actId];
  if (!def) {
    return jsonResp(request, { ok: false, code: 'INVALID_ACT', error: 'Hành động không hợp lệ.' }, 400);
  }

  const now = Date.now();
  const weekKey = getTempleWeekKey(now);
  const playerKey = `u_${user.uid}`;
  const name = sanitizeTempleName(body.name);
  const sex = body.sex === 'f' ? 'f' : 'm';
  const offerKey = `act:${actId}`;

  const [banned, abbotInfo] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    getTempleAbbotInfo(env, weekKey, ctx),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'BANNED', error: 'Tài khoản đã bị khóa.' }, 403);
  }

  const cas = await rtdbCas(env, `serverEvent/temple/users/${playerKey}`, (cur) => {
    const u = normalizeTempleUser(cur, now, name, sex);
    const prev = u.offers[offerKey] || { used: 0, readyAt: 0 };
    if (prev.used >= def.perDay) {
      return { __abort: true, result: { code: 'TEMPLE_MAXED', used: prev.used } };
    }
    if (prev.readyAt > now) {
      return { __abort: true, result: { code: 'TEMPLE_COOLDOWN', readyAt: prev.readyAt, used: prev.used } };
    }
    const nextUsed = prev.used + 1;
    const readyAt = now + def.cdSec * 1000;
    u.offers[offerKey] = { used: nextUsed, readyAt };
    u.total += def.merit;
    u.week += def.merit;
    u.today += def.merit;
    u.updatedAt = now;
    return { __value: u, __result: { used: nextUsed, readyAt, merit: def.merit } };
  });

  if (!cas.committed) {
    const code = cas.result?.code || 'TEMPLE_ERROR';
    return jsonResp(request, {
      ok: false,
      code,
      used: cas.result?.used,
      readyAt: cas.result?.readyAt,
      error: code === 'TEMPLE_MAXED' ? 'Hôm nay đã hết lượt hành lễ này rồi!' : 'Chờ chút rồi làm tiếp nha!',
    });
  }

  const u = cas.data;
  const isWeekTop = abbotInfo.topKey === playerKey;
  const tier = computeTempleTier(u.total, isWeekTop);

  // Ghi BXH và feed ở nền sau khi đã chốt user CAS thành công
  runBg(
    ctx,
    Promise.all([
      syncTempleBoards(env, playerKey, u, weekKey, now),
      pushTempleFeed(env, {
        playerKey,
        kind: 'act',
        ref: actId,
        detail: '',
        name: u.name,
        sex: u.sex,
        tier,
        merit: def.merit,
      }),
    ]),
  );

  return jsonResp(request, {
    ok: true,
    used: cas.result.used,
    readyAt: cas.result.readyAt,
    merit: cas.result.merit,
    total: u.total,
    today: u.today,
    week: u.week,
    tier,
    fortuneTurns: computeTempleFortuneTurns(u),
    profile: buildTempleProfile(u),
  });
}

async function handleTempleOffer(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const offId = String(body.offering || '').trim();
  const def = TEMPLE_OFFERINGS[offId];
  if (!def) {
    return jsonResp(request, { ok: false, code: 'INVALID_OFFER', error: 'Lễ vật không hợp lệ.' }, 400);
  }
  const level = Math.max(1, Math.floor(Number(body.level) || 1));
  if (level < def.level) {
    return jsonResp(request, {
      ok: false,
      code: 'OFFER_LEVEL',
      error: `Cần tiệm đạt Cấp ${def.level} mới dâng được lễ này nha!`,
    });
  }

  const now = Date.now();
  const weekKey = getTempleWeekKey(now);
  const playerKey = `u_${user.uid}`;
  const name = sanitizeTempleName(body.name);
  const sex = body.sex === 'f' ? 'f' : 'm';

  const [banned, abbotInfo] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    getTempleAbbotInfo(env, weekKey, ctx),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'BANNED', error: 'Tài khoản đã bị khóa.' }, 403);
  }

  const rCrit = Math.random();
  let crit = 1;
  if (rCrit < 0.003) crit = 10;
  else if (rCrit < 0.023) crit = 5;
  else if (rCrit < 0.123) crit = 2;
  const merit = def.merit * crit;

  let loc = null;
  if (def.price > 0 && Math.random() < 0.15) {
    const rLoc = Math.random();
    if (rLoc < 0.55) {
      const amt = Math.max(
        40000,
        Math.round((def.price * (0.15 + Math.random() * 0.35)) / 1000) * 1000,
      );
      loc = { kind: 'money', amount: amt };
    } else if (rLoc < 0.8) {
      loc = { kind: 'gift', gifts: [{ item: 'lixi_red', count: 1 }] };
    } else {
      loc = { kind: 'gift', gifts: [{ item: 'lixi_gold', count: 1 }] };
    }
  }

  const cas = await rtdbCas(env, `serverEvent/temple/users/${playerKey}`, (cur) => {
    const u = normalizeTempleUser(cur, now, name, sex);
    const prev = u.offers[offId] || { used: 0, readyAt: 0 };
    if (prev.used >= def.perDay) {
      return { __abort: true, result: { code: 'TEMPLE_MAXED', used: prev.used } };
    }
    if (prev.readyAt > now) {
      return { __abort: true, result: { code: 'TEMPLE_COOLDOWN', readyAt: prev.readyAt, used: prev.used } };
    }
    const nextUsed = prev.used + 1;
    const readyAt = now + def.cdSec * 1000;
    u.offers[offId] = { used: nextUsed, readyAt };
    u.total += merit;
    u.week += merit;
    u.today += merit;
    u.updatedAt = now;
    return { __value: u, __result: { used: nextUsed, readyAt } };
  });

  if (!cas.committed) {
    const code = cas.result?.code || 'TEMPLE_ERROR';
    return jsonResp(request, {
      ok: false,
      code,
      used: cas.result?.used,
      readyAt: cas.result?.readyAt,
      error: code === 'TEMPLE_MAXED' ? 'Hôm nay đã dâng đủ lượt lễ này rồi!' : 'Chờ hồi lễ chút nha!',
    });
  }

  const u = cas.data;
  const tier = computeTempleTier(u.total, abbotInfo.topKey === playerKey);

  let lixiBag;
  const offerTasks = [];
  if (loc && loc.kind === 'gift') {
    offerTasks.push(
      grantTempleLixis(env, user.uid, loc.gifts, 'Lộc dâng lễ Chùa Tâm An!', now).then((bag) => {
        lixiBag = bag;
      }),
    );
  } else if (loc && loc.kind === 'money' && Number(loc.amount) > 0) {
    offerTasks.push(recordServerGrant(env, user.uid, Number(loc.amount), 0));
  }
  if (offerTasks.length > 0) {
    await Promise.all(offerTasks);
  }

  runBg(
    ctx,
    Promise.all([
      syncTempleBoards(env, playerKey, u, weekKey, now),
      pushTempleFeed(env, {
        playerKey,
        kind: 'offer',
        ref: offId,
        detail: '',
        name: u.name,
        sex: u.sex,
        tier,
        merit,
      }),
    ]),
  );

  return jsonResp(request, {
    ok: true,
    crit,
    merit,
    loc,
    used: cas.result.used,
    readyAt: cas.result.readyAt,
    total: u.total,
    today: u.today,
    week: u.week,
    tier,
    fortuneTurns: computeTempleFortuneTurns(u),
    profile: buildTempleProfile(u),
    ...(lixiBag ? { lixiBag } : {}),
  });
}

async function handleTempleFortune(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const now = Date.now();
  const weekKey = getTempleWeekKey(now);
  const playerKey = `u_${user.uid}`;
  const name = sanitizeTempleName(body.name);
  const sex = body.sex === 'f' ? 'f' : 'm';

  const [banned, abbotInfo] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    getTempleAbbotInfo(env, weekKey, ctx),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'BANNED', error: 'Tài khoản đã bị khóa.' }, 403);
  }

  const cas = await rtdbCas(env, `serverEvent/temple/users/${playerKey}`, (cur) => {
    const u = normalizeTempleUser(cur, now, name, sex);
    const turns = computeTempleFortuneTurns(u);
    if (turns > 0) {
      u.fortuneUsed += 1;
    } else if (u.tamtinh >= 5) {
      u.tamtinh -= 5;
    } else {
      return { __abort: true, result: { code: 'NO_FORTUNE_TURN' } };
    }

    let fortune = 'ba';
    if (u.pityTT + 1 >= TEMPLE_FORTUNE_CFG.pityTT) {
      fortune = 'tt';
    } else if (u.pityTC + 1 >= TEMPLE_FORTUNE_CFG.pityTC) {
      fortune = Math.random() < 0.1 ? 'tt' : 'tc';
    } else {
      const r = Math.random();
      if (r < 0.01) fortune = 'tt';
      else if (r < 0.1) fortune = 'tc';
      else if (r < 0.5) fortune = 'tb';
      else fortune = 'ba';
    }

    if (fortune === 'tt') {
      u.pityTT = 0;
      u.pityTC = 0;
    } else if (fortune === 'tc') {
      u.pityTC = 0;
      u.pityTT += 1;
    } else {
      u.pityTC += 1;
      u.pityTT += 1;
    }

    let gain = 0;
    let gifts = [];
    if (fortune === 'tt') {
      gain = 2000000;
      gifts = [{ item: 'lixi_jade', count: 2 }];
    } else if (fortune === 'tc') {
      if (Math.random() < 0.5) {
        gain = 400000;
        gifts = [{ item: 'lixi_gold', count: 1 }];
      } else {
        gain = 900000;
      }
    } else if (fortune === 'tb') {
      gain = (16 + Math.floor(Math.random() * 29)) * 5000;
      gifts = [{ item: 'lixi_red', count: 1 }];
    } else {
      gain = 65000;
      u.tamtinh += 1;
    }

    const no = 1 + Math.floor(Math.random() * 100);
    u.updatedAt = now;
    return {
      __value: u,
      __result: { fortune, no, gain, gifts },
    };
  });

  if (!cas.committed) {
    return jsonResp(request, {
      ok: false,
      code: 'NO_FORTUNE_TURN',
      error: 'Hôm nay đã hết lượt rút quẻ rồi! Tích thêm 500 công đức hoặc đổi 5 thẻ Tâm Tĩnh nha.',
    });
  }

  const u = cas.data;
  const { fortune, no, gain, gifts } = cas.result;

  let lixiBag;
  const fortuneTasks = [];
  if (gifts.length > 0) {
    fortuneTasks.push(
      grantTempleLixis(
        env,
        user.uid,
        gifts,
        `Lộc quẻ ${TEMPLE_FORTUNE_NAMES[fortune]} tại Chùa Tâm An!`,
        now,
      ).then((bag) => {
        lixiBag = bag;
      }),
    );
  }
  if (gain > 0) {
    fortuneTasks.push(recordServerGrant(env, user.uid, gain, 0));
  }
  if (fortuneTasks.length > 0) {
    await Promise.all(fortuneTasks);
  }

  if (fortune === 'tt') {
    const tier = computeTempleTier(u.total, abbotInfo.topKey === playerKey);
    runBg(
      ctx,
      pushTempleFeed(env, {
        playerKey,
        kind: 'fortune',
        ref: 'tt',
        detail: '',
        name: u.name,
        sex: u.sex,
        tier,
        merit: 0,
      }),
    );
  }

  return jsonResp(request, {
    ok: true,
    fortune,
    name: TEMPLE_FORTUNE_NAMES[fortune],
    no,
    gain,
    gifts,
    fortuneTurns: computeTempleFortuneTurns(u),
    tamtinh: u.tamtinh,
    pityTC: Math.max(0, TEMPLE_FORTUNE_CFG.pityTC - (u.pityTC || 0)),
    profile: buildTempleProfile(u),
    ...(lixiBag ? { lixiBag } : {}),
  });
}

async function handleTempleDonate(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const amount = Math.floor(Number(body.amount) || 0);
  const level = Math.max(1, Math.floor(Number(body.level) || 1));

  if (level < TEMPLE_DONATE_CFG.personLevel) {
    return jsonResp(request, {
      ok: false,
      code: 'DONATE_LEVEL',
      error: `Tiệm cần đạt Cấp ${TEMPLE_DONATE_CFG.personLevel} mới được công đức xây chùa nha!`,
    });
  }
  if (amount < TEMPLE_DONATE_CFG.min || amount > TEMPLE_DONATE_CFG.max) {
    return jsonResp(request, {
      ok: false,
      code: 'DONATE_INVALID',
      error: 'Số tiền công đức phải từ 200.000đ đến 50.000.000đ!',
    });
  }

  const now = Date.now();
  const weekKey = getTempleWeekKey(now);
  const playerKey = `u_${user.uid}`;
  const name = sanitizeTempleName(body.name);
  const sex = body.sex === 'f' ? 'f' : 'm';

  const [banned, abbotInfo] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    getTempleAbbotInfo(env, weekKey, ctx),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'BANNED', error: 'Tài khoản đã bị khóa.' }, 403);
  }

  let donatedStageIdx = 0;
  let stageJustDone = false;

  const fundCas = await rtdbCas(env, 'serverEvent/temple/fund', (cur) => {
    const f = normalizeTempleFund(cur);
    const idx = f.stage;
    const stDef = TEMPLE_STAGES[idx];
    if (!stDef) {
      return { __abort: true, result: { code: 'ALL_STAGES_DONE' } };
    }
    donatedStageIdx = idx;
    const stObj = {
      raised: f.stages[String(idx)].raised || 0,
      doneAt: f.stages[String(idx)].doneAt || 0,
      donors: { ...(f.stages[String(idx)].donors || {}) },
    };
    const prevDonor = stObj.donors[playerKey] || { name, amount: 0 };
    stObj.donors[playerKey] = {
      name,
      amount: (Number(prevDonor.amount) || 0) + amount,
    };
    stObj.raised += amount;

    const people = countTempleStagePeople(stObj);
    if (!stObj.doneAt && stObj.raised >= stDef.goal && people >= stDef.people) {
      stObj.doneAt = now;
      stageJustDone = true;
      f.stage = idx + 1;
    }
    f.stages[String(idx)] = stObj;
    return { __value: f };
  });

  if (!fundCas.committed) {
    return jsonResp(request, {
      ok: false,
      code: fundCas.result?.code || 'ALL_STAGES_DONE',
      error: 'Tất cả 5 công trình Chùa Tâm An đã hoàn thành viên mãn!',
    });
  }

  const nextFund = fundCas.data;
  const storedSummary = buildStoredFundSummary(nextFund, now);
  _templeCache.fundSummary = { data: storedSummary, exp: now + 15000 };
  edgeCachePut('temple_fund_summary', storedSummary, 15, ctx);

  const meritRaw = Math.floor((amount * TEMPLE_DONATE_CFG.meritPerUnit) / TEMPLE_DONATE_CFG.unitAmount);
  let meritEarned = 0;
  let capped = false;

  // Chạy song song: cập nhật node fundSummary gọn (~1KB) + chốt công đức cho user
  const [, userCas] = await Promise.all([
    rtdbPut(env, 'serverEvent/temple/fundSummary', storedSummary).catch(() => undefined),
    rtdbCas(env, `serverEvent/temple/users/${playerKey}`, (cur) => {
      const u = normalizeTempleUser(cur, now, name, sex);
      const left = Math.max(0, TEMPLE_DONATE_CFG.meritCapDay - (u.donateMeritToday || 0));
      meritEarned = Math.min(meritRaw, left);
      capped = meritEarned < meritRaw;
      u.donateMeritToday += meritEarned;
      const stKey = String(donatedStageIdx);
      const fundMyAmt = Number(nextFund.stages?.[stKey]?.donors?.[playerKey]?.amount) || 0;
      u.stageMine[stKey] = Math.max(
        fundMyAmt,
        Math.max(0, Math.round(Number(u.stageMine[stKey]) || 0)) + amount,
      );
      u.total += meritEarned;
      u.week += meritEarned;
      u.today += meritEarned;
      u.updatedAt = now;
      return { __value: u };
    }),
  ]);
  const u = userCas.data;
  const tier = computeTempleTier(u.total, abbotInfo.topKey === playerKey);

  const bgTasks = [
    pushTempleFeed(env, {
      playerKey,
      kind: 'donate',
      ref: 'fund',
      detail: '',
      name: u.name,
      sex: u.sex,
      tier,
      merit: amount,
    }),
  ];
  if (meritEarned > 0) {
    bgTasks.push(syncTempleBoards(env, playerKey, u, weekKey, now));
  }
  if (stageJustDone && TEMPLE_STAGES[donatedStageIdx]) {
    bgTasks.push(
      pushTempleFeed(env, {
        playerKey,
        kind: 'stage',
        ref: TEMPLE_STAGES[donatedStageIdx].id,
        detail: TEMPLE_STAGES[donatedStageIdx].name,
        name: u.name,
        sex: u.sex,
        tier,
        merit: 0,
      }),
    );
  }
  runBg(ctx, Promise.all(bgTasks));

  const activeStageKey = String(storedSummary.stage);
  const myCurMine = Math.max(
    Number(nextFund.stages?.[activeStageKey]?.donors?.[playerKey]?.amount) || 0,
    Number(u.stageMine?.[activeStageKey]) || 0,
  );

  return jsonResp(request, {
    ok: true,
    merit: meritEarned,
    capped,
    done: stageJustDone,
    stageIdx: donatedStageIdx,
    total: u.total,
    today: u.today,
    week: u.week,
    tier,
    fortuneTurns: computeTempleFortuneTurns(u),
    donateMeritLeft: Math.max(0, TEMPLE_DONATE_CFG.meritCapDay - (u.donateMeritToday || 0)),
    fund: buildClientFundFromSummary(storedSummary, myCurMine),
    profile: buildTempleProfile(u),
  });
}

async function handleTempleZen(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const action = body.action === 'start' || body.action === 'stop' ? body.action : 'tick';
  const now = Date.now();
  const weekKey = getTempleWeekKey(now);
  const playerKey = `u_${user.uid}`;
  const name = sanitizeTempleName(body.name);
  const sex = body.sex === 'f' ? 'f' : 'm';

  const [banned, abbotInfo] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    getTempleAbbotInfo(env, weekKey, ctx),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'BANNED', error: 'Tài khoản đã bị khóa.' }, 403);
  }
  const isWeekTop = abbotInfo.topKey === playerKey;

  let merit = 0;
  let minutes = 0;

  const cas = await rtdbCas(env, `serverEvent/temple/users/${playerKey}`, (cur) => {
    const u = normalizeTempleUser(cur, now, name, sex);
    if (action === 'start') {
      if (u.zenUsed >= TEMPLE_ZEN_CFG.capDay) {
        return { __abort: true, result: { code: 'TEMPLE_MAXED' } };
      }
      if (!u.zenStartedAt) {
        u.zenStartedAt = now;
      }
      u.updatedAt = now;
      return { __value: u };
    }
    const s = settleTempleZenInPlace(u, now, isWeekTop);
    merit = s.merit;
    minutes = s.minutes;
    if (action === 'stop') {
      u.zenStartedAt = 0;
    }
    u.updatedAt = now;
    return { __value: u };
  });

  if (!cas.committed) {
    return jsonResp(request, {
      ok: false,
      code: 'TEMPLE_MAXED',
      error: 'Hôm nay bạn đã tọa thiền đủ 120 phút rồi!',
    });
  }

  const u = cas.data;
  const tier = computeTempleTier(u.total, isWeekTop);

  const presItem = {
    name: u.name,
    sex: u.sex,
    tier,
    total: u.total,
    zen: u.zenStartedAt > 0 ? 1 : 0,
    at: now,
  };
  if (_templeCache.presence.data) {
    _templeCache.presence.data[playerKey] = presItem;
  }

  const bgTasks = [
    rtdbPatch(env, `serverEvent/temple/presence/${playerKey}`, presItem).catch(() => undefined),
  ];
  if (merit > 0) {
    bgTasks.push(syncTempleBoards(env, playerKey, u, weekKey, now));
  }
  if (action === 'start') {
    bgTasks.push(
      pushTempleFeed(env, {
        playerKey,
        kind: 'zen',
        ref: 'zen',
        detail: '',
        name: u.name,
        sex: u.sex,
        tier,
        merit: 0,
      }),
    );
  }
  runBg(ctx, Promise.all(bgTasks));

  const zenUsed = Math.min(TEMPLE_ZEN_CFG.capDay, u.zenUsed || 0);

  return jsonResp(request, {
    ok: true,
    started: u.zenStartedAt > 0,
    merit,
    minutes,
    total: u.total,
    week: u.week,
    today: u.today,
    zenUsed,
    zenLeft: Math.max(0, TEMPLE_ZEN_CFG.capDay - zenUsed),
    fortuneTurns: computeTempleFortuneTurns(u),
    tier,
    profile: buildTempleProfile(u),
  });
}

async function handleTempleSecret(request, env, user) {
  const body = await request.json().catch(() => ({}));
  const id = String(body.id || '').trim();
  const idx = TEMPLE_SECRETS.indexOf(id);
  if (idx < 0) {
    return jsonResp(request, { ok: false, code: 'SECRET_INVALID', error: 'Bí mật không hợp lệ.' }, 400);
  }
  const bit = 1 << idx;
  const now = Date.now();
  const playerKey = `u_${user.uid}`;
  const name = sanitizeTempleName(body.name);
  const sex = body.sex === 'f' ? 'f' : 'm';

  const cas = await rtdbCas(env, `serverEvent/temple/users/${playerKey}`, (cur) => {
    const u = normalizeTempleUser(cur, now, name, sex);
    u.secrets = {
      bits: (u.secrets?.bits || 0) | bit,
      claimed: u.secrets?.claimed ? 1 : 0,
    };
    u.updatedAt = now;
    return { __value: u };
  });
  const u = cas.data;
  const bits = u.secrets?.bits || 0;
  return jsonResp(request, {
    ok: true,
    secrets: {
      bits,
      claimed: u.secrets?.claimed ? 1 : 0,
      all: (bits & TEMPLE_SECRETS_ALL_BITS) === TEMPLE_SECRETS_ALL_BITS,
    },
    profile: buildTempleProfile(u),
  });
}

async function handleTempleClaimSecret(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const now = Date.now();
  const playerKey = `u_${user.uid}`;
  const name = sanitizeTempleName(body.name);
  const sex = body.sex === 'f' ? 'f' : 'm';

  const [banned, userSnap] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    rtdbGetWithEtag(env, `serverEvent/temple/users/${playerKey}`).catch(() => ({ data: null, etag: '' })),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'BANNED', error: 'Tài khoản đã bị khóa.' }, 403);
  }

  const checkU = normalizeTempleUser(userSnap.data, now, name, sex);
  if (((checkU.secrets?.bits || 0) & TEMPLE_SECRETS_ALL_BITS) !== TEMPLE_SECRETS_ALL_BITS) {
    return jsonResp(request, {
      ok: false,
      code: 'SECRET_NEED_ALL',
      error: 'Bạn chưa khám phá đủ 9 bí mật của Chùa Tâm An!',
    });
  }
  if (checkU.secrets?.claimed) {
    return jsonResp(request, {
      ok: false,
      code: 'ALREADY_CLAIMED',
      error: 'Bạn đã nhận thưởng kho báu 9 bí mật rồi!',
    });
  }

  // Khóa chống nhận trùng ở node claims riêng
  const lockCas = await rtdbCas(env, `serverEvent/temple/claims/${playerKey}/secret_reward`, (cur) => {
    if (cur) return { __abort: true };
    return { __value: now };
  });
  if (!lockCas.committed) {
    return jsonResp(request, {
      ok: false,
      code: 'ALREADY_CLAIMED',
      error: 'Bạn đã nhận thưởng kho báu 9 bí mật rồi!',
    });
  }

  let secretMoney = 0;
  for (const g of TEMPLE_SECRET_REWARD_GIFTS) {
    if (g && g.item === 'money' && Number(g.amount) > 0) {
      secretMoney += Math.round(Number(g.amount));
    }
  }

  const [userCas, lixiBag] = await Promise.all([
    rtdbCas(
      env,
      `serverEvent/temple/users/${playerKey}`,
      (cur) => {
        const u = normalizeTempleUser(cur, now, name, sex);
        u.secrets = {
          bits: (u.secrets?.bits || 0) | TEMPLE_SECRETS_ALL_BITS,
          claimed: 1,
        };
        u.updatedAt = now;
        return { __value: u };
      },
      6,
      userSnap,
    ),
    grantTempleLixis(
      env,
      user.uid,
      TEMPLE_SECRET_REWARD_GIFTS,
      'Quà Ngộ Đạo 9 Bí Mật Chùa Tâm An!',
      now,
    ),
    secretMoney > 0 ? recordServerGrant(env, user.uid, secretMoney, 0) : Promise.resolve(),
  ]);
  const u = userCas.data;

  return jsonResp(request, {
    ok: true,
    secrets: {
      bits: TEMPLE_SECRETS_ALL_BITS,
      claimed: 1,
      all: true,
    },
    gifts: TEMPLE_SECRET_REWARD_GIFTS,
    profile: buildTempleProfile(u),
    ...(lixiBag ? { lixiBag } : {}),
  });
}

async function handleTempleBoard(request, env, user, ctx) {
  const url = new URL(request.url);
  const type = url.searchParams.get('type') === 'total' ? 'total' : 'week';
  const now = Date.now();
  const weekKey = getTempleWeekKey(now);
  const playerKey = `u_${user.uid}`;

  const [boardMap, abbotInfo] = await Promise.all([
    type === 'total'
      ? getTempleTotalBoardCached(env, ctx, false)
      : getTempleWeekBoardCached(env, weekKey, ctx, false),
    getTempleAbbotInfo(env, weekKey, ctx),
  ]);

  const list = [];
  for (const [k, v] of Object.entries(boardMap)) {
    if (!v || typeof v !== 'object') continue;
    const score = Math.max(0, Math.floor(Number(v.score) || 0));
    if (score <= 0) continue;
    const totalVal = Math.max(score, Math.floor(Number(v.total ?? v.totalScore) || 0));
    list.push({
      key: k,
      name: sanitizeTempleName(v.name),
      sex: v.sex === 'f' ? 'f' : 'm',
      score,
      tier: computeTempleTier(totalVal, k === abbotInfo.topKey),
      updatedAt: Number(v.updatedAt) || 0,
    });
  }
  list.sort((a, b) => b.score - a.score || a.updatedAt - b.updatedAt);

  let myRank = 0;
  let myScore = 0;
  const rows = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const rank = i + 1;
    const isMe = item.key === playerKey;
    if (isMe) {
      myRank = rank;
      myScore = item.score;
    }
    if (i < 30) {
      rows.push({
        rank,
        name: item.name,
        score: item.score,
        tier: item.tier,
        sex: item.sex,
        me: isMe,
      });
    }
  }

  return jsonResp(request, {
    ok: true,
    type,
    rows,
    me: { rank: myRank, score: myScore },
  });
}

// ============================================================================
// 7. HEALTH CHECK (/health)
// ============================================================================

async function handleHealth(request, env, ctx) {
  const now = Date.now();
  if (_healthCache.data && _healthCache.exp > now) {
    return jsonResp(request, { ..._healthCache.data, serverTime: now }, _healthCache.status);
  }
  const sa = parseServiceAccount(env);
  const out = {
    ok: false,
    secretFound: !!sa,
    oauthOk: false,
    rtdbOk: false,
    firestoreOk: false,
    error: null,
    serverTime: now,
  };
  if (!sa) {
    out.error = 'FIREBASE_SA_JSON not configured';
    return jsonResp(request, out, 500);
  }
  try {
    await getGoogleAccessToken(env);
    out.oauthOk = true;
    await rtdbGet(env, 'lottery/jackpot');
    out.rtdbOk = true;
    await readGlobalLeaderboardEntries(env, false, ctx);
    out.firestoreOk = true;
    out.ok = true;
  } catch (err) {
    out.error = String(err && err.message ? err.message : err);
  }
  const status = out.ok ? 200 : 500;
  _healthCache = { data: out, status, exp: Date.now() + 15000 };
  return jsonResp(request, { ...out, serverTime: Date.now() }, status);
}

// ============================================================================
// 7.5 SỰ KIỆN GIÁNG SINH (NOEL) — /api/xmas/status & /api/xmas/claim
// ============================================================================

const XMAS_TZ_OFFSET_MS = 7 * 3600 * 1000;
const XMAS_REWARD_FRUIT = 10000;
let _lastXmasCleanupAt = 0;
let _xmasMetaStampedSeason = '';

function getXmasWindowInfo(nowMs = Date.now(), env = null) {
  const forceActive = Boolean(env && String(env.XMAS_FORCE_ACTIVE || '').trim() === '1');
  const customStart = env && env.XMAS_START_MS !== undefined && env.XMAS_START_MS !== '' ? Number(env.XMAS_START_MS) : NaN;
  const customEnd = env && env.XMAS_END_MS !== undefined && env.XMAS_END_MS !== '' ? Number(env.XMAS_END_MS) : NaN;
  const vnDate = new Date(nowMs + XMAS_TZ_OFFSET_MS);
  const year = vnDate.getUTCFullYear();
  // Năm 2026: Sự kiện Quà Giáng Sinh Sớm — bắt đầu ngay từ bây giờ và kết thúc khi hết ngày 25/12/2026 (GMT+7)
  // Từ năm 2027 trở đi: tự động diễn ra đúng dịp Noel 24/12 – 25/12 (GMT+7)
  let startMs =
    year === 2026
      ? Date.UTC(2026, 0, 1, 0, 0, 0, 0) - XMAS_TZ_OFFSET_MS
      : Date.UTC(year, 11, 24, 0, 0, 0, 0) - XMAS_TZ_OFFSET_MS;
  let endMs = Date.UTC(year, 11, 26, 0, 0, 0, 0) - XMAS_TZ_OFFSET_MS; // 26/12 00:00:00 GMT+7 (hết ngày 25/12)
  if (Number.isFinite(customStart) && Number.isFinite(customEnd) && customEnd > customStart) {
    startMs = Math.floor(customStart);
    endMs = Math.floor(customEnd);
  }
  const active = forceActive || (nowMs >= startMs && nowMs < endMs);
  const seasonId = `xmas_${year}`;
  return {
    active,
    year,
    seasonId,
    startMs,
    endMs,
    rewardFruit: XMAS_REWARD_FRUIT,
  };
}

async function cleanupExpiredXmasEvent(env, nowMs = Date.now()) {
  try {
    const win = getXmasWindowInfo(nowMs, env);
    if (!win.active) {
      _xmasMetaStampedSeason = '';
    }
    const keysObj = await rtdbGet(env, 'serverEvent/xmas', 'shallow=true').catch(() => null);
    if (!keysObj || typeof keysObj !== 'object') return;
    const keys = Object.keys(keysObj);
    if (!keys.length) return;
    const toDelete = [];
    for (const k of keys) {
      if (!/^[a-zA-Z0-9_-]{3,32}$/.test(k)) continue;
      if (!win.active || k !== win.seasonId) {
        toDelete.push(k);
      }
    }
    if (!toDelete.length) return;
    await Promise.all(
      toDelete.map((k) => rtdbDelete(env, `serverEvent/xmas/${k}`).catch(() => undefined)),
    );
  } catch {}
}

async function handleXmasStatus(request, env, ctx) {
  const now = Date.now();
  const win = getXmasWindowInfo(now, env);
  if (!win.active) {
    if (now - _lastXmasCleanupAt > 30 * 60 * 1000) {
      _lastXmasCleanupAt = now;
      runBg(ctx, cleanupExpiredXmasEvent(env, now));
    }
    return jsonResp(request, {
      ok: true,
      active: false,
      year: win.year,
      seasonId: win.seasonId,
      startMs: win.startMs,
      endMs: win.endMs,
      rewardFruit: win.rewardFruit,
      claimed: false,
      claimedAt: 0,
      serverTime: now,
    });
  }

  let claimed = false;
  let claimedAt = 0;
  const authHeader = request.headers.get('Authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const user = await verifyFirebaseIdToken(request, env).catch(() => null);
    if (user && user.uid) {
      const claimRec = await rtdbGet(env, `serverEvent/xmas/${win.seasonId}/claims/${user.uid}`).catch(() => null);
      if (claimRec) {
        claimed = true;
        claimedAt = Number(claimRec?.at || claimRec) || 0;
      }
    }
  }

  return jsonResp(request, {
    ok: true,
    active: true,
    year: win.year,
    seasonId: win.seasonId,
    startMs: win.startMs,
    endMs: win.endMs,
    rewardFruit: win.rewardFruit,
    claimed,
    claimedAt,
    serverTime: now,
  });
}

async function handleXmasClaim(request, env, user, ctx) {
  const now = Date.now();
  const banned = await isUidBannedServer(env, user.uid, ctx);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'ACCOUNT_BANNED', error: 'Tài khoản đang bị khóa.' }, 403);
  }

  const win = getXmasWindowInfo(now, env);
  if (!win.active) {
    return jsonResp(
      request,
      {
        ok: false,
        code: 'XMAS_INACTIVE',
        active: false,
        year: win.year,
        seasonId: win.seasonId,
        startMs: win.startMs,
        endMs: win.endMs,
        rewardFruit: win.rewardFruit,
        error: 'Sự kiện Giáng Sinh hiện chưa diễn ra hoặc đã kết thúc!',
        serverTime: now,
      },
      400,
    );
  }

  const claimPath = `serverEvent/xmas/${win.seasonId}/claims/${user.uid}`;
  const cas = await rtdbCas(env, claimPath, (cur) => {
    if (cur) {
      return {
        __abort: true,
        result: { alreadyClaimed: true, claimedAt: Number(cur?.at || cur) || now },
      };
    }
    return {
      __value: {
        at: now,
        reward: win.rewardFruit,
      },
    };
  });

  if (!cas.committed) {
    if (cas.result?.alreadyClaimed) {
      return jsonResp(request, {
        ok: false,
        code: 'ALREADY_CLAIMED',
        alreadyClaimed: true,
        active: true,
        claimed: true,
        claimedAt: cas.result.claimedAt || now,
        year: win.year,
        seasonId: win.seasonId,
        rewardFruit: win.rewardFruit,
        error: 'Bạn đã mở hộp quà Giáng Sinh năm nay rồi!',
        serverTime: now,
      });
    }
    return jsonResp(
      request,
      { ok: false, error: 'Hệ thống đang bận, vui lòng thử mở lại hộp quà nha!', serverTime: now },
      503,
    );
  }

  // Ghi ngay sổ thưởng hợp lệ (acGrants) TRƯỚC khi trả về để Save Audit không báo nhầm khi client đồng bộ Đám mây
  await recordServerGrant(env, user.uid, 0, win.rewardFruit);

  if (_xmasMetaStampedSeason !== win.seasonId) {
    _xmasMetaStampedSeason = win.seasonId;
    runBg(
      ctx,
      rtdbPut(env, `serverEvent/xmas/${win.seasonId}/meta`, {
        year: win.year,
        startMs: win.startMs,
        endMs: win.endMs,
        rewardFruit: win.rewardFruit,
        updatedAt: now,
      }).catch(() => undefined),
    );
  }

  return jsonResp(request, {
    ok: true,
    active: true,
    claimed: true,
    claimedAt: now,
    year: win.year,
    seasonId: win.seasonId,
    rewardFruit: win.rewardFruit,
    message: `Quà Giáng Sinh sớm! Bạn đã nhận +${win.rewardFruit.toLocaleString('vi-VN')} Vé Fruit từ hộp quà máy chủ!`,
    serverTime: now,
  });
}

// ============================================================================
// 8. CRON TỰ ĐỘNG DỌN DẸP & CHỐT MÙA (SCHEDULED)
// ============================================================================

async function runScheduledCleanup(env) {
  const now = Date.now();
  try {
    // A. Chốt kỳ vé số mới & dọn các kỳ cũ hơn 75 kỳ (~25 giờ)
    const curDrawId = getCurrentLotteryDrawId(now);
    await resolveLotteryStateServer(env, curDrawId);
    const drawKeys = await rtdbGet(env, 'lottery/draws', 'shallow=true').catch(() => null);
    if (drawKeys && typeof drawKeys === 'object') {
      const oldDraws = Object.keys(drawKeys)
        .map((k) => Number(k))
        .filter((d) => d > 0 && d < curDrawId - 75)
        .slice(0, 30);
      await Promise.all(
        oldDraws.map((d) => rtdbDelete(env, `lottery/draws/${d}`).catch(() => undefined)),
      );
    }
  } catch {}

  try {
    // B. Dọn presence treo (>15 phút), feed cũ (>30 phút / giữ 18 dòng, dùng shallow=true không tải body), bảng tuần & abbot cũ (>5 tuần)
    const presMap = await rtdbGet(env, 'serverEvent/temple/presence').catch(() => null);
    if (presMap && typeof presMap === 'object') {
      const staleKeys = Object.entries(presMap)
        .filter(([, v]) => !v || now - (Number(v.at) || 0) > TEMPLE_PRESENCE_PRUNE_MS)
        .map(([k]) => k)
        .slice(0, 80);
      await Promise.all(
        staleKeys.map((k) => rtdbDelete(env, `serverEvent/temple/presence/${k}`).catch(() => undefined)),
      );
    }

    const feedKeysObj = await rtdbGet(env, 'serverEvent/temple/feed', 'shallow=true').catch(() => null);
    if (feedKeysObj && typeof feedKeysObj === 'object') {
      const feedKeys = Object.keys(feedKeysObj).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
      const toDel = feedKeys
        .filter((k, idx) => {
          if (idx >= 18) return true;
          const m = /^(\d{12,15})_/.exec(k);
          if (m) {
            const ts = Number(m[1]);
            if (Number.isFinite(ts) && now - ts > TEMPLE_FEED_TTL_MS) return true;
          }
          return false;
        })
        .slice(0, 80);
      await Promise.all(
        toDel.map((k) => rtdbDelete(env, `serverEvent/temple/feed/${k}`).catch(() => undefined)),
      );
    }

    const keepWeeks = new Set();
    for (let i = 0; i < 5; i++) {
      keepWeeks.add(getTempleWeekKey(now - i * 7 * DAY_MS));
    }
    const [weekKeysObj, abbotKeysObj] = await Promise.all([
      rtdbGet(env, 'serverEvent/temple/board/week', 'shallow=true').catch(() => null),
      rtdbGet(env, 'serverEvent/temple/abbot', 'shallow=true').catch(() => null),
    ]);
    if (weekKeysObj && typeof weekKeysObj === 'object') {
      const oldWeeks = Object.keys(weekKeysObj).filter((wk) => !keepWeeks.has(wk));
      await Promise.all(
        oldWeeks.map((wk) => rtdbDelete(env, `serverEvent/temple/board/week/${wk}`).catch(() => undefined)),
      );
    }
    if (abbotKeysObj && typeof abbotKeysObj === 'object') {
      const oldAbbots = Object.keys(abbotKeysObj).filter((wk) => !keepWeeks.has(wk));
      await Promise.all(
        oldAbbots.map((wk) => rtdbDelete(env, `serverEvent/temple/abbot/${wk}`).catch(() => undefined)),
      );
    }
  } catch {}

  try {
    // C. Chốt thưởng mùa Ma Sói khi sang mùa mới
    const curSeason = getMasoiSeasonId(now);
    const prevSeason = curSeason - 1;
    if (prevSeason >= 1) {
      const settledFlag = await rtdbGet(env, `serverEvent/arcade_masoi/settledSeasons/${prevSeason}`).catch(() => null);
      if (!settledFlag) {
        const boardRaw = await rtdbGet(env, 'serverEvent/arcade_masoi/board').catch(() => null);
        if (boardRaw && typeof boardRaw === 'object') {
          const ranked = Object.entries(boardRaw)
            .filter(([, v]) => v && typeof v === 'object' && Number(v.season || prevSeason) === prevSeason && Number(v.games) >= 3)
            .map(([uid, v]) => ({
              uid,
              mr: Number(v.mr) || 0,
              games: Number(v.games) || 0,
              wins: Number(v.wins) || 0,
            }))
            .sort((a, b) => b.mr - a.mr || b.wins - a.wins)
            .slice(0, 10);

          for (let i = 0; i < ranked.length; i++) {
            const rank = i + 1;
            const prizeDef = MASOI_SEASON_PRIZES.find((p) => rank <= p.maxRank);
            if (!prizeDef) continue;
            const pl = ranked[i];
            await rtdbPut(env, `serverEvent/arcade_masoi/seasonRewards/${pl.uid}/${prevSeason}`, {
              season: prevSeason,
              rank,
              mr: pl.mr,
              games: pl.games,
              amount: prizeDef.amount,
              claimed: false,
            }).catch(() => undefined);
          }
          await rtdbPut(env, `serverEvent/arcade_masoi/settledSeasons/${prevSeason}`, now).catch(() => undefined);
        }
      }
    }
  } catch {}

  try {
    // D. Tự động dọn sạch dữ liệu sự kiện Giáng Sinh sau khi hết Noel
    await cleanupExpiredXmasEvent(env, now);
  } catch {}

  try {
    // E. Tự động dọn lịch sử tuần Hội Nhóm cũ hơn 6 tuần theo cửa sổ xoay vòng (không bỏ sót hội #31+, giữ ngân sách subrequest thấp)
    const dirKeysObj = await rtdbGet(env, 'guild/directory', 'shallow=true').catch(() => null);
    const allGuildIdsSet = new Set(['main']);
    if (dirKeysObj && typeof dirKeysObj === 'object') {
      for (const k of Object.keys(dirKeysObj)) {
        if (isValidGuildIdSrv(k)) allGuildIdsSet.add(k);
      }
    }
    const allGuildIds = [...allGuildIdsSet].sort();
    const PRUNE_BATCH_SIZE = 20;
    const guildIdsToPrune = [];
    if (allGuildIds.length <= PRUNE_BATCH_SIZE) {
      guildIdsToPrune.push(...allGuildIds);
    } else {
      const hourSlot = Math.floor(now / 3600000);
      const startIdx = (hourSlot * PRUNE_BATCH_SIZE) % allGuildIds.length;
      for (let i = 0; i < PRUNE_BATCH_SIZE; i++) {
        guildIdsToPrune.push(allGuildIds[(startIdx + i) % allGuildIds.length]);
      }
    }
    for (const gid of guildIdsToPrune) {
      const histBase = gid === 'main' ? 'guild/main/history' : `guild/guilds/${gid}/history`;
      const histKeysObj = await rtdbGet(env, histBase, 'shallow=true').catch(() => null);
      if (histKeysObj && typeof histKeysObj === 'object') {
        const validWeeks = Object.keys(histKeysObj)
          .filter((wk) => /^\d{4}-W\d{2}$/.test(wk))
          .sort();
        if (validWeeks.length > GUILD_HISTORY_KEEP_SRV) {
          const toDel = validWeeks.slice(0, validWeeks.length - GUILD_HISTORY_KEEP_SRV).slice(0, 12);
          await Promise.all(
            toDel.map((wk) => rtdbDelete(env, `${histBase}/${wk}`).catch(() => undefined)),
          );
        }
      }
    }
    await finalizeGuildWeeklyRankingsServer(env, now, null).catch(() => null);
    const rankHistKeys = await rtdbGet(env, 'guild/rankHistory', 'shallow=true').catch(() => null);
    if (rankHistKeys && typeof rankHistKeys === 'object') {
      const validRankWks = Object.keys(rankHistKeys)
        .filter((wk) => /^\d{4}-W\d{2}$/.test(wk))
        .sort();
      if (validRankWks.length > GUILD_RANK_HISTORY_KEEP_SRV) {
        const toDelRank = validRankWks.slice(0, validRankWks.length - GUILD_RANK_HISTORY_KEEP_SRV).slice(0, 8);
        await Promise.all(
          toDelRank.map((wk) => rtdbDelete(env, `guild/rankHistory/${wk}`).catch(() => undefined)),
        );
      }
    }
  } catch {}
}

// ============================================================================
// 8. SỰ KIỆN ĐUA THÚ (20:00) — /api/race/bet & /api/race/claim
// ============================================================================

const RACE_ROUNDS = 3;
const RACE_TICKETS = 3;
const RACE_PLACES = 3;
const RACE_LANES = 10;
const RACE_DEFAULT_ROUND_MS = 355000;
const RACE_PLACE_BASE = [800, 300, 150, 100, 80];
const RACE_REWARD_PLACES = 5;
const RACE_CONSOLATION = 60;
const RACE_MULT_MAX = 6;
const RACE_XIEN_MIN = 4000;
const RACE_XIEN_MAX = 12000;
const RACE_ROUND_CAP = 10000;
const RACE_DAILY_CAP = RACE_ROUND_CAP * 3 + RACE_XIEN_MAX * 3; // 66,000 Fruit
const RACE_STREAK_STEP = 100;
const RACE_STREAK_MAX = 7;
const RACE_KING_BONUS = 1000;

let _raceEvtOverrideCache = { data: null, exp: 0 };
let _drawEvtOverrideCache = { data: null, exp: 0 };

function decodeHexUtf8Server(hex) {
  try {
    const clean = String(hex || '').trim();
    if (!clean || clean.length % 2 !== 0) return '';
    const bytes = new Uint8Array(clean.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
    }
    return new TextDecoder().decode(bytes) || '';
  } catch {
    return '';
  }
}

function getVnDateKeyServer(now = Date.now()) {
  const vn = new Date(now + TZ_VN_MS);
  return vn.toISOString().slice(0, 10);
}

function raceVnDay(ms) {
  const d = new Date(ms + TZ_VN_MS);
  return (
    String(d.getUTCFullYear()) +
    String(d.getUTCMonth() + 1).padStart(2, '0') +
    String(d.getUTCDate()).padStart(2, '0')
  );
}

function racePrevDay(day) {
  const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8)) - DAY_MS);
  return (
    String(d.getUTCFullYear()) +
    String(d.getUTCMonth() + 1).padStart(2, '0') +
    String(d.getUTCDate()).padStart(2, '0')
  );
}

function raceRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function raceHashSeed(s) {
  let h = 2166136261 >>> 0;
  for (const c of String(s)) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function raceMakeStrengths(rand, n = RACE_LANES) {
  const w = Array.from({ length: n }, () => Math.round((0.7 + Math.pow(rand(), 2.2) * 4.3) * 100) / 100);
  w[Math.floor(rand() * n)] = Math.round((4.2 + rand() * 1.2) * 100) / 100;
  return w;
}

function racePlaceProbs(w) {
  const n = w.length;
  const P = Array.from({ length: n }, () => [0, 0, 0]);
  const rec = (used, depth, prob, rest) => {
    if (depth === RACE_PLACES) return;
    for (let i = 0; i < n; i++) {
      if (used & (1 << i)) continue;
      const p = (prob * w[i]) / rest;
      P[i][depth] += p;
      rec(used | (1 << i), depth + 1, p, rest - w[i]);
    }
  };
  rec(0, 0, 1, w.reduce((a, b) => a + b, 0));
  return P;
}

function raceMultsFrom(w) {
  return racePlaceProbs(w).map(
    (p) => Math.round(Math.min(RACE_MULT_MAX, Math.max(1, 0.2 / Math.max(p[0], 1e-6))) * 10) / 10,
  );
}

function racePayTable(w) {
  return raceMultsFrom(w).map((m) => RACE_PLACE_BASE.map((b) => Math.round((b * m) / 10) * 10));
}

function raceXienOf(prodMult) {
  return Math.round(Math.min(RACE_XIEN_MAX, Math.max(RACE_XIEN_MIN, (RACE_XIEN_MIN * prodMult) / 2)) / 1000) * 1000;
}

function raceDrawOrder(w, rand) {
  const left = w.map((x, i) => [x, i]);
  const out = [];
  while (left.length) {
    const tot = left.reduce((a, b) => a + b[0], 0);
    let u = rand() * tot;
    let j = 0;
    for (; j < left.length - 1; j++) {
      u -= left[j][0];
      if (u < 0) break;
    }
    out.push(left[j][1]);
    left.splice(j, 1);
  }
  return out;
}

function raceGetRoundOutcome(dayStr, r) {
  const strengths = raceMakeStrengths(raceRng(raceHashSeed(`ttc-race-pre:${dayStr}:${r}`)), RACE_LANES);
  const mult = raceMultsFrom(strengths);
  const pay = racePayTable(strengths);
  const order = raceDrawOrder(strengths, raceRng(raceHashSeed(`ttc-race-order:${dayStr}:${r}`)));
  return { mult, pay, order };
}

function raceSettlePicks(lanes, order, pay, mult) {
  const res = lanes.map((lane) => {
    const place = order.indexOf(lane) + 1;
    const top = place >= 1 && place <= RACE_REWARD_PLACES;
    const coupon = Math.round(top ? pay[lane][place - 1] : RACE_CONSOLATION);
    return { lane, place, win: top, coupon };
  });
  const wins = res.filter((x) => x.win).length;
  const all3 = lanes.length === RACE_TICKETS && res.every((x) => x.place >= 1 && x.place <= 3);
  const jackpot = all3 ? Math.round(raceXienOf(res.reduce((a, b) => a * mult[b.lane], 1))) : 0;
  const raw = res.reduce((a, b) => a + b.coupon, 0);
  const coupon = Math.min(RACE_ROUND_CAP, raw) + jackpot;
  return { wins, coupon };
}

function raceStreakBonus(k) {
  return k > 0 ? RACE_STREAK_STEP * Math.min(RACE_STREAK_MAX, k) : 0;
}

function raceBuildTimeline(day, startAt, roundMs = RACE_DEFAULT_ROUND_MS) {
  const betMs = Math.round((roundMs * 180) / 355);
  const endAt = startAt + RACE_ROUNDS * roundMs;
  return { day, startAt, roundMs, betMs, endAt };
}

function raceDefaultStartAt(day) {
  return Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8), 20 - 7, 0, 0);
}

async function getActiveRaceOverrideServer(env, now = Date.now()) {
  if (_raceEvtOverrideCache.exp > now) return _raceEvtOverrideCache.data;
  try {
    const q = `orderBy=%22%24key%22&startAt=%22RACE_EVT_%22&endAt=%22RACE_EVT_%EF%A3%BF%22`;
    const map = await rtdbGet(env, 'refCodes', q).catch(() => null);
    let bestTs = 0;
    let bestState = '0';
    let bestHex = '';
    if (map && typeof map === 'object') {
      for (const [k, v] of Object.entries(map)) {
        if (!k.startsWith('RACE_EVT_') || !v) continue;
        const rest = k.slice('RACE_EVT_'.length);
        const d1 = rest.indexOf('-');
        if (d1 <= 0) continue;
        const ts = parseInt(rest.slice(0, d1), 10) || 0;
        if (ts <= 0) continue;
        const after = rest.slice(d1 + 1);
        const d2 = after.indexOf('-');
        const state = d2 >= 0 ? after.slice(0, d2) : after;
        const hex = d2 >= 0 ? after.slice(d2 + 1) : '';
        if (ts >= bestTs) {
          bestTs = ts;
          bestState = state;
          bestHex = hex;
        }
      }
    }
    let result = null;
    if (bestTs > 0 && bestState === '1' && bestHex) {
      try {
        const obj = JSON.parse(decodeHexUtf8Server(bestHex));
        const startAt = Number(obj?.s) > 0 ? Math.floor(Number(obj.s)) : 0;
        const roundMs = Number(obj?.r) >= 20000 ? Math.floor(Number(obj.r)) : RACE_DEFAULT_ROUND_MS;
        const id = typeof obj?.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 32) : bestTs.toString(36);
        if (startAt > 0) {
          const day = `${raceVnDay(startAt)}_adm_${id}`;
          result = { ...raceBuildTimeline(day, startAt, roundMs), saveHall: obj?.h === 1 || obj?.h === true };
        }
      } catch {}
    }
    _raceEvtOverrideCache = { data: result, exp: now + 5000 };
    return result;
  } catch {
    return null;
  }
}

async function resolveRaceScheduleForDay(env, dayStr, now = Date.now()) {
  if (/^\d{8}$/.test(dayStr)) {
    return raceBuildTimeline(dayStr, raceDefaultStartAt(dayStr), RACE_DEFAULT_ROUND_MS);
  }
  if (/^\d{8}_adm_[A-Za-z0-9_]+$/.test(dayStr)) {
    const active = await getActiveRaceOverrideServer(env, now);
    if (active && active.day === dayStr) return active;
    const meta = await rtdbGet(env, `serverEvent/race_${dayStr}/meta`).catch(() => null);
    if (meta && typeof meta === 'object' && Number(meta.startAt) > 0) {
      const roundMs = Number(meta.roundMs) >= 20000 ? Math.floor(Number(meta.roundMs)) : RACE_DEFAULT_ROUND_MS;
      return raceBuildTimeline(dayStr, Math.floor(Number(meta.startAt)), roundMs);
    }
  }
  return null;
}

async function handleRaceBet(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const now = Date.now();
  const dayStr = String(body.day || '').trim();
  const r = Math.floor(Number(body.r));
  const lane = Math.floor(Number(body.lane));
  const shopName = String(body.shopName || 'Tiệm Trái Cây').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 24) || 'Tiệm Trái Cây';

  if (!/^\d{8}(?:_adm_[A-Za-z0-9_]+)?$/.test(dayStr)) {
    return jsonResp(request, { ok: false, error: 'Ngày sự kiện Đua Thú không hợp lệ.' }, 400);
  }
  if (!Number.isInteger(r) || r < 0 || r >= RACE_ROUNDS) {
    return jsonResp(request, { ok: false, error: 'Chặng đua không hợp lệ.' }, 400);
  }
  if (!Number.isInteger(lane) || lane < 0 || lane >= RACE_LANES) {
    return jsonResp(request, { ok: false, error: 'Tay đua không hợp lệ.' }, 400);
  }

  const sched = await resolveRaceScheduleForDay(env, dayStr, now);
  if (!sched) {
    return jsonResp(request, { ok: false, error: 'Không tìm thấy lịch sự kiện Đua Thú này.' }, 404);
  }
  if (now < sched.startAt - 2000 || now >= sched.endAt) {
    return jsonResp(request, { ok: false, error: 'Chưa tới giờ đặt vé hoặc buổi đua đã kết thúc.' }, 400);
  }
  const openAt = sched.startAt + r * sched.roundMs;
  const lockAt = openAt + sched.betMs;
  if (now < openAt - 2000) {
    return jsonResp(request, { ok: false, error: 'Chặng đua này chưa mở đặt vé.' }, 400);
  }
  // Cho phép 2.5 giây bù độ trễ mạng tại thời điểm đóng sổ (trước khi đua kết thúc > 150 giây)
  if (now > lockAt + 2500) {
    return jsonResp(request, { ok: false, error: 'Đã khoá cược đợt này rồi!' }, 400);
  }

  const isAdm = dayStr.includes('_adm_');
  const baseDay = dayStr.slice(0, 8);
  let prevStreak = 0;

  // Đọc và cập nhật chuỗi ngày tham gia trên máy chủ (chống giả mạo chuỗi để ăn thưởng streak)
  const streakSnap = await rtdbGet(env, `serverEvent/race_streaks/${user.uid}`, '', true).catch(() => ({
    data: null,
    etag: '',
  }));
  const curSt = streakSnap.data && typeof streakSnap.data === 'object' ? streakSnap.data : null;
  if (curSt) {
    const lastDay = String(curSt.lastDay || '');
    const stVal = Math.max(0, Math.min(365, Math.floor(Number(curSt.streak) || 0)));
    if (lastDay === baseDay) {
      prevStreak = Math.max(0, Math.min(365, Math.floor(Number(curSt.prevStreak ?? Math.max(0, stVal - 1)) || 0)));
    } else if (lastDay === racePrevDay(baseDay)) {
      prevStreak = stVal;
    }
  }

  const cas = await rtdbCas(env, `serverEvent/race_${dayStr}/players/${user.uid}`, (cur) => {
    const p = cur && typeof cur === 'object' ? { ...cur } : {};
    const bObj = p.b && typeof p.b === 'object' ? { ...p.b } : {};
    const curRound = Array.isArray(bObj[r])
      ? bObj[r].filter((x) => Number.isInteger(x) && x >= 0 && x < RACE_LANES).slice(0, RACE_TICKETS)
      : [];
    if (curRound.length >= RACE_TICKETS) {
      return { __abort: true, result: { err: 'Bạn đã dùng hết 3 vé của đợt này' } };
    }
    if (curRound.includes(lane)) {
      return { __abort: true, result: { err: 'Bạn đã đặt con này rồi' } };
    }
    const nextRound = [...curRound, lane];
    bObj[r] = nextRound;
    const nextPlayer = {
      ...p,
      n: shopName,
      u: now,
      st: typeof p.st === 'number' && p.st >= 0 ? Math.min(365, Math.floor(p.st)) : prevStreak,
      b: bObj,
    };
    return { __value: nextPlayer, __result: { lanes: nextRound, st: nextPlayer.st } };
  });

  if (!cas.committed) {
    return jsonResp(request, {
      ok: false,
      error: cas.result?.err || 'Chưa đặt được vé, vui lòng thử lại nha!',
      serverTime: now,
    });
  }

  const bgTasks = [];
  if (!isAdm && (!curSt || String(curSt.lastDay || '') !== baseDay)) {
    bgTasks.push(
      rtdbPut(env, `serverEvent/race_streaks/${user.uid}`, {
        lastDay: baseDay,
        prevStreak,
        streak: prevStreak + 1,
      }).catch(() => null),
    );
  }
  if (isAdm) {
    bgTasks.push(
      rtdbCas(env, `serverEvent/race_${dayStr}/meta`, (cur) => {
        if (cur && Number(cur.startAt) > 0) return { __abort: true };
        return {
          __value: {
            startAt: sched.startAt,
            roundMs: sched.roundMs,
            endAt: sched.endAt,
            saveHall: !!sched.saveHall,
          },
        };
      }, 2).catch(() => null),
    );
  }
  if (bgTasks.length > 0) {
    runBg(ctx, Promise.all(bgTasks));
  }

  return jsonResp(request, {
    ok: true,
    day: dayStr,
    r,
    lanes: cas.result.lanes,
    prevStreak: cas.result.st,
    serverTime: now,
  });
}

async function handleRaceClaim(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const now = Date.now();
  const rawDays = Array.isArray(body.days) ? body.days : [];
  const days = Array.from(
    new Set(
      rawDays
        .map((d) => String(d || '').trim())
        .filter((d) => /^\d{8}(?:_adm_[A-Za-z0-9_]+)?$/.test(d)),
    ),
  ).slice(0, 7);

  if (days.length === 0) {
    return jsonResp(request, { ok: true, applied: false, fruit: 0, claimedDays: [], serverTime: now });
  }

  let totalFruit = 0;
  const claimedDays = [];
  const skippedDays = [];

  for (const dayStr of days) {
    const sched = await resolveRaceScheduleForDay(env, dayStr, now);
    if (!sched || now < sched.endAt - 1000) {
      skippedDays.push(dayStr);
      continue;
    }

    const existingClaim = await rtdbGet(env, `referrals/${user.uid}/raceClaims/${dayStr}`).catch(() => null);
    if (existingClaim) {
      claimedDays.push(dayStr);
      continue;
    }

    const playersMap = await rtdbGet(env, `serverEvent/race_${dayStr}/players`).catch(() => null);
    const myEntry = playersMap && typeof playersMap === 'object' ? playersMap[user.uid] : null;
    if (!myEntry || !myEntry.b || typeof myEntry.b !== 'object') {
      continue;
    }

    const outcomes = [
      raceGetRoundOutcome(dayStr, 0),
      raceGetRoundOutcome(dayStr, 1),
      raceGetRoundOutcome(dayStr, 2),
    ];

    const rows = [];
    for (const [uid, rp] of Object.entries(playersMap)) {
      if (!uid || !rp || typeof rp !== 'object' || !rp.b) continue;
      const prevSt = Math.max(0, Math.min(365, Math.floor(Number(rp.st) || 0)));
      let tickets = 0;
      let wins = 0;
      let raw = 0;
      for (const r of [0, 1, 2]) {
        const lanesRaw = rp.b[r];
        if (!Array.isArray(lanesRaw) || lanesRaw.length === 0) continue;
        const cleanLanes = Array.from(
          new Set(lanesRaw.filter((l) => Number.isInteger(l) && l >= 0 && l < RACE_LANES)),
        ).slice(0, RACE_TICKETS);
        if (cleanLanes.length === 0) continue;
        const s = raceSettlePicks(cleanLanes, outcomes[r].order, outcomes[r].pay, outcomes[r].mult);
        tickets += cleanLanes.length;
        wins += s.wins;
        raw += s.coupon;
      }
      if (tickets > 0) {
        const base = Math.min(RACE_DAILY_CAP, raw);
        const sBonus = raceStreakBonus(prevSt + 1);
        rows.push({
          id: uid,
          wins,
          base,
          coupon: base + sBonus,
        });
      }
    }

    rows.sort((a, b) => b.base - a.base || b.wins - a.wins || a.id.localeCompare(b.id));
    const king = rows.find((row) => row.base > 0);
    if (king) {
      king.coupon += RACE_KING_BONUS;
    }

    const myRow = rows.find((row) => row.id === user.uid);
    const dayFruit = myRow ? Math.max(0, Math.min(RACE_DAILY_CAP + RACE_STREAK_STEP * RACE_STREAK_MAX + RACE_KING_BONUS, Math.round(myRow.coupon))) : 0;
    if (dayFruit <= 0) {
      continue;
    }

    const lockCas = await rtdbCas(env, `referrals/${user.uid}/raceClaims/${dayStr}`, (cur) => {
      if (cur) return { __abort: true };
      return { __value: { fruit: dayFruit, claimedAt: now } };
    });
    if (lockCas.committed) {
      totalFruit += dayFruit;
      claimedDays.push(dayStr);
    } else {
      claimedDays.push(dayStr);
    }
  }

  if (totalFruit > 0) {
    await recordServerGrant(env, user.uid, 0, totalFruit);
  }

  return jsonResp(request, {
    ok: true,
    applied: totalFruit > 0,
    fruit: totalFruit,
    claimedDays,
    skippedDays,
    serverTime: now,
  });
}

// ============================================================================
// 9. SỰ KIỆN ĐUỔI HÌNH BẮT CHỮ (22:00) — /api/draw/claim
// ============================================================================

const DRAW_TOTAL_QUESTIONS = 20;
const DRAW_MATCH_DURATION_MS = DRAW_TOTAL_QUESTIONS * 32000; // 640,000ms
const DRAW_MAX_DAILY_FRUIT = 1400;
const DRAW_QUESTION_KEY_BANK = [
  ['q01_pinapple_owl',1],['q02_watermelon_umbrella',1],['q03_fried_egg_hat',1],['q04_icecream_microphone',1],
  ['q05_banana_dolphin',1],['q06_durian_hedgehog',1],['q07_apple_alarmclock',1],['q08_avocado_penguin',1],
  ['q09_coconut_helmet',1],['q10_strawberry_lantern',1],['q11_orange_basketball',1],['q12_mango_Duck',1],
  ['q13_grapes_balloon',1],['q14_pear_lightbulb',1],['q15_mushroom_cupcake',1],['q16_dragonfruit_goldfish',1],
  ['q17_lemon_submarine',1],['q18_mangosteen_teapot',1],['q19_papaya_guitar',1],['q20_jackfruit_turtle',1],
  ['q21_carrot_rocket',1],['q22_tomato_ladybug',1],['q23_broccoli_tree',1],['q24_cherry_headphones',1],
  ['q25_milktea_fishbowl',1],['q26_donut_lifebuoy',1],['q27_cheese_sailboat',1],['q28_chili_shrimp',1],
  ['q29_cloud_sheep',1],['q30_soccer_panda',1],['q31_lollipop_snail',1],['q32_onion_spinningtop',1],
  ['q33_kiwi_bicyclewheel',1],['q34_worm_noodles',1],['q35_starfruit_starfish',1],['q36_conicalhat_volcano',1],
  ['q37_milkbox_house',1],['q38_popsicle_pingpong',1],['q39_pumpkin_crab',1],['q40_icecream_snowman',1],
  ['q41_pomegranate_perfume',1],['q42_bread_tv',1],['q43_egg_dino',1],['q44_corn_pencil',1],
  ['q45_radish_rabbit',1],['q46_balloon_magnifyingglass',1],['q47_moon_hammock',1],['q48_coffee_bathtub',1],
  ['q49_cookie_compass',1],['q50_peach_piggybank',1],['q51_guava_frog',1],['q52_cabbage_peacock',1],
  ['q53_drum_battery',1],['q54_sweetpotato_whale',1],['q55_okra_fountainpen',1],['q56_banhchung_giftbox',1],
  ['q57_lychee_snowglobe',1],['q58_rollcake_toiletpaper',1],['q59_plum_clown',1],['q60_chocolate_laptop',1],
  ['q61_coconut_extinguisher',1],['q62_peas_caterpillar',1],['q63_steambun_ghost',1],['q64_orange_vinyl',1],
  ['q65_rambutan_sun',1],['q66_melon_sleepingcat',1],['q67_cantaloupe_handbag',1],['q68_kohlrabi_wateringcan',1],
  ['q69_smoothie_cactus',1],['q70_cottoncandy_lamp',1],['q71_banhpia_watch',1],['q72_riceplate_island',1],
  ['q73_persimmon_trafficlight',1],['q74_pistachio_pearl',1],['q75_yarn_spaghetti',1],['q76_bambooshoot_xmastree',1],
  ['q77_ricepaper_shield',1],['q78_sausage_binoculars',1],['q79_eggplant_flashlight',1],['q80_pizza_paperplane',1],
  ['q81_soup_pool',1],['q82_flan_bell',1],['q83_longan_poodle',1],['q84_bittermelon_crocodile',1],
  ['q85_chopstick_fishingrod',1],['q86_jelly_diamond',1],['q87_spongegourd_flute',1],['q88_yogurt_sandbucket',1],
  ['q89_greenapple_helicopter',1],['q90_banhtet_cd',1],['q91_ginger_camel',1],['q92_egg_hotairballoon',1],
  ['q93_bunbo_fryingpan',1],['q94_pingpong_moon',1],['q95_banhgio_tent',1],['q96_redcabbage_octopus',1],
  ['q97_icedcoffee_skyscraper',1],['q98_bananaleaf_kayak',1],['q99_gacfruit_pufferfish',1],['q100_cookiebox_robot',1],
  ['q101_sunflower_fan',1],['q102_sugarapple_beehive',1],['q103_potato_seal',1],['q104_sugarcanedrink_testtube',1],
  ['q105_jujube_beetle',1],['q106_springroll_scroll',1],['q107_passionfruit_medal',1],['q108_turmeric_whistle',1],
  ['q109_milkfruit_cat',1],['q110_mulberry_featherduster',1],['q111_yellowmelon_windsurf',1],['q112_apricot_chick',1],
  ['q113_jicama_pendantlamp',1],['q114_bananabunch_robothand',1],['q115_ambarella_f1car',1],['q116_dorayaki_ufo',1],
  ['q117_jackseed_computermouse',1],['q118_sugarcane_telescope',1],['q119_redbean_pencilcup',1],['q120_pomelo_globe',1],
];

function drawSeededShuffle(arr, seedStr) {
  const out = arr.slice();
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  for (let i = out.length - 1; i > 0; i--) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = (h >>> 0) % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function getDrawExpectedAnswersForDay(dayStr) {
  const cleanDay = String(dayStr || '2026-11-18');
  const perMatch = DRAW_TOTAL_QUESTIONS;
  const numBlocks = Math.floor(DRAW_QUESTION_KEY_BANK.length / perMatch);
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanDay);
  const admSeqMatch = /^\d{4}-\d{2}-\d{2}_adm_.+_s(\d+)$/.exec(cleanDay);
  let picked;

  if (dateMatch && numBlocks >= 2) {
    const y = parseInt(dateMatch[1], 10);
    const m = parseInt(dateMatch[2], 10) - 1;
    const d = parseInt(dateMatch[3], 10);
    const dayIdx = Math.floor(Date.UTC(y, m, d) / DAY_MS);
    const epoch = Math.floor(dayIdx / numBlocks);
    const slot = ((dayIdx % numBlocks) + numBlocks) % numBlocks;
    const epochOrder = drawSeededShuffle(DRAW_QUESTION_KEY_BANK, `ttc_draw_epoch_${epoch}`);
    const block = epochOrder.slice(slot * perMatch, slot * perMatch + perMatch);
    picked = drawSeededShuffle(block, `ttc_draw_q_${cleanDay}`);
  } else if (admSeqMatch && numBlocks >= 2) {
    const seq = Math.max(1, parseInt(admSeqMatch[1], 10) || 1);
    const zeroIdx = seq - 1;
    const admRound = Math.floor(zeroIdx / numBlocks);
    const admSlot = zeroIdx % numBlocks;
    const roundOrder = drawSeededShuffle(DRAW_QUESTION_KEY_BANK, `ttc_draw_adm_epoch_${admRound}`);
    const block = roundOrder.slice(admSlot * perMatch, admSlot * perMatch + perMatch);
    picked = drawSeededShuffle(block, `ttc_draw_q_${cleanDay}`);
  } else {
    picked = drawSeededShuffle(DRAW_QUESTION_KEY_BANK, `ttc_draw_q_${cleanDay}`).slice(0, perMatch);
  }

  return picked.map(([id, baseOk]) => {
    const perm = drawSeededShuffle([0, 1, 2, 3], `ttc_draw_opt_${cleanDay}_${id}`);
    const ok = perm.indexOf(baseOk);
    return ok >= 0 ? ok : 0;
  });
}

async function getActiveDrawOverrideServer(env, now = Date.now()) {
  if (_drawEvtOverrideCache.exp > now) return _drawEvtOverrideCache.data;
  try {
    const q = `orderBy=%22%24key%22&startAt=%22DRAW_EVT_%22&endAt=%22DRAW_EVT_%EF%A3%BF%22`;
    const map = await rtdbGet(env, 'refCodes', q).catch(() => null);
    let bestTs = 0;
    let bestState = '0';
    let bestHex = '';
    if (map && typeof map === 'object') {
      for (const [k, v] of Object.entries(map)) {
        if (!k.startsWith('DRAW_EVT_') || !v) continue;
        const rest = k.slice('DRAW_EVT_'.length);
        const d1 = rest.indexOf('-');
        if (d1 <= 0) continue;
        const ts = parseInt(rest.slice(0, d1), 10) || 0;
        if (ts <= 0) continue;
        const after = rest.slice(d1 + 1);
        const d2 = after.indexOf('-');
        const state = d2 >= 0 ? after.slice(0, d2) : after;
        const hex = d2 >= 0 ? after.slice(d2 + 1) : '';
        if (ts >= bestTs) {
          bestTs = ts;
          bestState = state;
          bestHex = hex;
        }
      }
    }
    let result = null;
    if (bestTs > 0 && bestState === '1' && bestHex) {
      try {
        const obj = JSON.parse(decodeHexUtf8Server(bestHex));
        const startAt = Number(obj?.s) > 0 ? Math.floor(Number(obj.s)) : 0;
        const id = typeof obj?.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 32) : bestTs.toString(36);
        if (startAt > 0) {
          const vnD = new Date(startAt + TZ_VN_MS);
          const dateStr = `${vnD.getUTCFullYear()}-${String(vnD.getUTCMonth() + 1).padStart(2, '0')}-${String(vnD.getUTCDate()).padStart(2, '0')}`;
          result = {
            day: `${dateStr}_adm_${id}`,
            startAt,
            endAt: startAt + DRAW_MATCH_DURATION_MS,
          };
        }
      } catch {}
    }
    _drawEvtOverrideCache = { data: result, exp: now + 5000 };
    return result;
  } catch {
    return null;
  }
}

async function resolveDrawEndAtForDay(env, dayStr, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayStr);
  if (m) {
    const startAt = Date.UTC(+m[1], +m[2] - 1, +m[3], 22 - 7, 0, 0, 0);
    return startAt + DRAW_MATCH_DURATION_MS;
  }
  const admMatch = /^(\d{4})-(\d{2})-(\d{2})_adm_([a-z0-9]+)(?:_s\d+)?$/i.exec(dayStr);
  if (admMatch) {
    const active = await getActiveDrawOverrideServer(env, now);
    if (active && active.day === dayStr) return active.endAt;
    const baseTs = parseInt(admMatch[4], 36);
    if (Number.isFinite(baseTs) && baseTs > 1700000000000 && baseTs < now + DAY_MS) {
      return baseTs + DRAW_MATCH_DURATION_MS;
    }
  }
  return 0;
}

async function handleDrawClaim(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const now = Date.now();
  const rawDays = Array.isArray(body.days) ? body.days : [];
  const days = Array.from(
    new Set(
      rawDays
        .map((d) => String(d || '').trim())
        .filter((d) => /^\d{4}-\d{2}-\d{2}(?:_adm_[A-Za-z0-9_]+)?$/.test(d)),
    ),
  ).slice(0, 7);

  if (days.length === 0) {
    return jsonResp(request, { ok: true, applied: false, fruit: 0, claimedDays: [], serverTime: now });
  }

  let totalFruit = 0;
  const claimedDays = [];

  for (const dayStr of days) {
    const endAt = await resolveDrawEndAtForDay(env, dayStr, now);
    if (!endAt || now < endAt - 1000) continue;

    const existingClaim = await rtdbGet(env, `referrals/${user.uid}/drawClaims/${dayStr}`).catch(() => null);
    if (existingClaim) {
      claimedDays.push(dayStr);
      continue;
    }

    const playersMap = await rtdbGet(env, `serverEvent/draw_${dayStr}/players`).catch(() => null);
    if (!playersMap || typeof playersMap !== 'object' || !playersMap[user.uid]) continue;

    const expectedOk = getDrawExpectedAnswersForDay(dayStr);
    const evalPlayer = (entry) => {
      const ansObj = entry && entry.a && typeof entry.a === 'object' ? entry.a : null;
      let answered = 0;
      let correct = 0;
      if (ansObj) {
        for (let q = 1; q <= DRAW_TOTAL_QUESTIONS; q++) {
          const ch = ansObj[q] !== undefined ? ansObj[q] : ansObj[String(q)];
          if (typeof ch === 'number' && Number.isInteger(ch) && ch >= 0 && ch < 4) {
            answered++;
            if (ch === expectedOk[q - 1]) correct++;
          }
        }
      }
      // Giới hạn trần điểm toán học theo số câu thực tế trả lời đúng (tối đa 500 * 1.5 = 750đ/câu)
      const rawScore = Math.max(0, Math.floor(Number(entry?.s) || 0));
      const boundedScore = Math.min(rawScore, correct * 750);
      return { answered, correct, score: boundedScore };
    };

    const myStats = evalPlayer(playersMap[user.uid]);
    if (myStats.answered <= 0) continue;

    const board = [];
    for (const [uid, entry] of Object.entries(playersMap)) {
      if (!uid || !entry || typeof entry !== 'object') continue;
      const st = evalPlayer(entry);
      board.push({ uid, score: st.score });
    }
    board.sort((a, b) => b.score - a.score || a.uid.localeCompare(b.uid));
    const myRank = Math.max(1, board.findIndex((x) => x.uid === user.uid) + 1);

    const rankBase = myRank === 1 ? 1000 : myRank <= 3 ? 600 : myRank <= 10 ? 300 : 100;
    const perCorrect = myRank === 1 ? 20 : myRank <= 3 ? 15 : 10;
    const dayFruit = Math.max(0, Math.min(DRAW_MAX_DAILY_FRUIT, rankBase + myStats.correct * perCorrect));
    if (dayFruit <= 0) continue;

    const lockCas = await rtdbCas(env, `referrals/${user.uid}/drawClaims/${dayStr}`, (cur) => {
      if (cur) return { __abort: true };
      return { __value: { fruit: dayFruit, rank: myRank, correct: myStats.correct, claimedAt: now } };
    });
    if (lockCas.committed) {
      totalFruit += dayFruit;
      claimedDays.push(dayStr);
    } else {
      claimedDays.push(dayStr);
    }
  }

  if (totalFruit > 0) {
    await recordServerGrant(env, user.uid, 0, totalFruit);
  }

  return jsonResp(request, {
    ok: true,
    applied: totalFruit > 0,
    fruit: totalFruit,
    claimedDays,
    serverTime: now,
  });
}

// ============================================================================
// 10. GIỚI THIỆU BẠN BÈ (REFERRAL) — /api/referral/enter & /claim-milestone
// ============================================================================

const REFERRAL_ENTER_REWARD = 150000;
const REFERRAL_MILESTONES = [
  { id: 1, target: 1, reward: 200000 },
  { id: 2, target: 3, reward: 500000 },
  { id: 3, target: 5, reward: 1000000 },
  { id: 4, target: 10, reward: 2500000 },
  { id: 5, target: 20, reward: 5000000 },
];

function fnv32Server(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function makeRefCodeServer(uid) {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const h1 = fnv32Server(`ttc_r1:${uid}`);
  const h2 = fnv32Server(`ttc_r2:${uid}`);
  let code = 'TTC-';
  for (let i = 0; i < 6; i++) {
    const v = i < 3 ? h1 : h2;
    const shift = (i % 3) * 8;
    code += chars[((v >>> shift) ^ (i * 19)) & 31];
  }
  return code;
}

async function handleReferralEnter(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const rawClean = String(body.code || '').trim().toUpperCase();
  const code = /^[A-Z0-9]{6}$/.test(rawClean) ? `TTC-${rawClean}` : rawClean;
  if (!/^TTC-[A-Z0-9]{6}$/.test(code)) {
    return jsonResp(request, { ok: false, error: 'Mã giới thiệu không đúng định dạng (ví dụ: TTC-XXXXXX)!' }, 400);
  }
  const myCode = makeRefCodeServer(user.uid);
  if (code === myCode) {
    return jsonResp(request, { ok: false, error: 'Bạn không thể tự nhập mã giới thiệu của chính mình nha!' }, 400);
  }

  const targetUidRaw = await rtdbGet(env, `refCodes/${code}`).catch(() => null);
  const targetUid = typeof targetUidRaw === 'string' ? targetUidRaw.trim() : '';
  if (!targetUid || targetUid === user.uid) {
    return jsonResp(request, { ok: false, error: 'Mã giới thiệu không tồn tại hoặc chưa được kích hoạt!' }, 404);
  }

  const now = Date.now();
  // Khóa nguyên tử chống nhập mã giới thiệu nhiều lần
  const lockCas = await rtdbCas(env, `referrals/${user.uid}/referredByCode`, (cur) => {
    if (cur && String(cur).trim()) return { __abort: true, result: { alreadyUsed: true } };
    return { __value: code };
  });
  if (!lockCas.committed) {
    return jsonResp(request, {
      ok: false,
      alreadyUsed: true,
      error: 'Mỗi tài khoản chỉ được nhập mã giới thiệu 1 lần duy nhất!',
    });
  }

  await Promise.all([
    rtdbPatch(env, `referrals/${user.uid}`, {
      code: myCode,
      referredByUid: targetUid,
      updatedAt: now,
    }),
    rtdbPut(env, `refCodes/REF_INV_${targetUid}_${user.uid}`, user.uid).catch(() => null),
    rtdbPut(env, `refCodes/REF_BY_${user.uid}_${code}`, user.uid).catch(() => null),
    rtdbCas(env, `referrals/${targetUid}/count`, (cur) => {
      const n = typeof cur === 'number' && Number.isFinite(cur) && cur >= 0 ? Math.floor(cur) : 0;
      return { __value: n + 1 };
    }).catch(() => null),
    recordServerGrant(env, user.uid, REFERRAL_ENTER_REWARD, 0),
  ]);

  return jsonResp(request, {
    ok: true,
    code,
    targetUid,
    reward: REFERRAL_ENTER_REWARD,
    serverTime: now,
  });
}

async function handleReferralClaimMilestone(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const milestoneId = Math.floor(Number(body.milestoneId) || 0);
  const m = REFERRAL_MILESTONES.find((x) => x.id === milestoneId);
  if (!m) {
    return jsonResp(request, { ok: false, error: 'Mốc thưởng giới thiệu không hợp lệ.' }, 400);
  }

  const invPrefix = `REF_INV_${user.uid}_`;
  const invQuery = `orderBy=%22%24key%22&startAt=%22${encodeURIComponent(invPrefix)}%22&endAt=%22${encodeURIComponent(invPrefix)}%EF%A3%BF%22`;
  const [countRaw, invMap, claimedSnap] = await Promise.all([
    rtdbGet(env, `referrals/${user.uid}/count`).catch(() => 0),
    rtdbGet(env, 'refCodes', invQuery).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/claimedMilestones`, '', true).catch(() => ({ data: null, etag: '' })),
  ]);

  const dbCount = Math.max(0, Math.floor(Number(countRaw) || 0));
  const invCount = invMap && typeof invMap === 'object' ? Object.keys(invMap).length : 0;
  const realCount = Math.max(dbCount, invCount);
  if (realCount < m.target) {
    return jsonResp(request, {
      ok: false,
      error: `Bạn cần mời đủ ${m.target} người bạn để nhận Mốc ${m.id} (hiện có ${realCount})!`,
    });
  }

  const now = Date.now();
  const cas = await rtdbCas(
    env,
    `referrals/${user.uid}/claimedMilestones`,
    (cur) => {
      const arr = Array.isArray(cur) ? cur.map((x) => Math.floor(Number(x))).filter((x) => x > 0) : [];
      if (arr.includes(m.id)) return { __abort: true, result: { alreadyClaimed: true } };
      arr.push(m.id);
      return { __value: Array.from(new Set(arr)).sort((a, b) => a - b) };
    },
    6,
    claimedSnap,
  );
  if (!cas.committed) {
    return jsonResp(request, {
      ok: false,
      alreadyClaimed: true,
      error: `Bạn đã nhận thưởng Mốc ${m.id} rồi!`,
    });
  }

  await recordServerGrant(env, user.uid, m.reward, 0);
  runBg(ctx, rtdbPatch(env, `referrals/${user.uid}`, { updatedAt: now }));

  return jsonResp(request, {
    ok: true,
    milestoneId: m.id,
    reward: m.reward,
    claimedMilestones: cas.data,
    serverTime: now,
  });
}

// ============================================================================
// 11. THƯỞNG MỐC CẶP ĐÔI — /api/couple/claim-milestone
// ============================================================================

const COUPLE_RING_BONUS = {
  ring_silver: 30,
  ring_gold: 100,
  ring_diamond: 300,
};

const COUPLE_MILESTONES_SERVER = [
  { id: 1, title: 'Mới Yêu Ngọt Ngào', targetPoints: 200, reward: 200000 },
  { id: 2, title: 'Tâm Đầu Ý Hợp', targetPoints: 600, reward: 500000 },
  { id: 3, title: 'Gắn Kết Keo Sơn', targetPoints: 1500, reward: 1200000 },
  { id: 4, title: 'Vợ Chồng Đại Gia', targetPoints: 3200, reward: 3000000 },
  { id: 5, title: 'Trăm Năm Hạnh Phúc', targetPoints: 6500, reward: 8000000 },
];

function extractCoupleReceivedFromMap(archRaw, hrtMap, receiverUid, partnerUid, minMarriedAt) {
  let hearts = 0;
  let points = 0;
  if (archRaw && typeof archRaw === 'object') {
    const archPartner = String(archRaw.pUid || archRaw.partnerUid || '').trim();
    const archMarriedAt = Number(archRaw.mAt ?? archRaw.marriedAt) || 0;
    if (
      archPartner === partnerUid &&
      (!archMarriedAt || !minMarriedAt || Math.abs(archMarriedAt - minMarriedAt) <= 180000)
    ) {
      hearts += Math.max(0, Math.floor(Number(archRaw.h) || 0));
      points += Math.max(0, Math.floor(Number(archRaw.p) || 0));
    }
  }
  const hrtPrefix = `CP_HRT_${receiverUid}_`;
  if (hrtMap && typeof hrtMap === 'object') {
    for (const [fullKey, senderUidRaw] of Object.entries(hrtMap)) {
      if (!fullKey.startsWith(hrtPrefix)) continue;
      if (String(senderUidRaw || '').trim() !== partnerUid) continue;
      const parts = fullKey.slice(hrtPrefix.length).split('-');
      const ts = parseInt(parts[0] || '0', 10) || 0;
      if (!ts || (minMarriedAt > 0 && ts < minMarriedAt - 60000)) continue;
      const hCount = Math.max(0, Math.min(20, parseInt(parts[1] || '0', 10) || 0));
      const pCount = Math.max(0, Math.min(500, parseInt(parts[2] || '0', 10) || 0));
      hearts += hCount;
      points += pCount;
    }
  }
  return { hearts, points };
}

async function computeTwoWayCoupleStatsServer(env, uid, csRaw, partnerCs, archRaw, hrtMap, ctx) {
  const partnerUid = String(csRaw.partnerUid).trim();
  const partnerHrtPrefix = `CP_HRT_${partnerUid}_`;
  const partnerHrtQuery = `orderBy=%22%24key%22&startAt=%22${encodeURIComponent(partnerHrtPrefix)}%22&endAt=%22${encodeURIComponent(partnerHrtPrefix)}%EF%A3%BF%22`;
  const [partnerArchRaw, partnerHrtMap] = await Promise.all([
    rtdbGet(env, `referrals/${partnerUid}/coupleArchivedHearts`).catch(() => null),
    rtdbGet(env, 'refCodes', partnerHrtQuery).catch(() => null),
  ]);

  const myMarriedAt = Number(csRaw.marriedAt) || 0;
  const partnerMarriedAt = Number(partnerCs.marriedAt) || 0;
  const minMarriedAt =
    myMarriedAt > 0 && partnerMarriedAt > 0
      ? Math.min(myMarriedAt, partnerMarriedAt)
      : myMarriedAt || partnerMarriedAt || 0;

  const fromPartner = extractCoupleReceivedFromMap(archRaw, hrtMap, uid, partnerUid, minMarriedAt);
  const fromMe = extractCoupleReceivedFromMap(
    partnerArchRaw,
    partnerHrtMap,
    partnerUid,
    uid,
    minMarriedAt,
  );

  const myPointsSentRaw = Math.max(0, Math.floor(Number(csRaw.myPointsSent) || 0));
  const myHeartsSentRaw = Math.max(0, Math.floor(Number(csRaw.myHeartsSent) || 0));
  const partnerPointsSentRaw = Math.max(0, Math.floor(Number(partnerCs.myPointsSent) || 0));
  const partnerHeartsSentRaw = Math.max(0, Math.floor(Number(partnerCs.myHeartsSent) || 0));

  const myPointsSent = Math.max(myPointsSentRaw, fromMe.points);
  const myHeartsSent = Math.max(myHeartsSentRaw, fromMe.hearts);
  const partnerPointsReceived = Math.max(partnerPointsSentRaw, fromPartner.points);
  const partnerHeartsReceived = Math.max(partnerHeartsSentRaw, fromPartner.hearts);

  const ringBonus = Math.max(
    COUPLE_RING_BONUS[String(csRaw.ringId || 'ring_silver')] || 30,
    COUPLE_RING_BONUS[String(partnerCs.ringId || 'ring_silver')] || 30,
  );
  const totalPoints = ringBonus + myPointsSent + partnerPointsReceived;
  const totalHearts = myHeartsSent + partnerHeartsReceived;

  // Tự chữa lành nếu myPointsSent / myHeartsSent của 1 trong 2 bên bị hụt so với thực tế đã gửi
  if (myPointsSent > myPointsSentRaw || myHeartsSent > myHeartsSentRaw) {
    runBg(
      ctx,
      rtdbCas(env, `referrals/${uid}/coupleState`, (cur) => {
        if (!cur || typeof cur !== 'object' || cur.status !== 'married' || String(cur.partnerUid || '').trim() !== partnerUid) {
          return { __abort: true };
        }
        const curP = Math.max(0, Math.floor(Number(cur.myPointsSent) || 0));
        const curH = Math.max(0, Math.floor(Number(cur.myHeartsSent) || 0));
        if (curP >= myPointsSent && curH >= myHeartsSent) return { __abort: true };
        return { __value: { ...cur, myPointsSent: Math.max(curP, myPointsSent), myHeartsSent: Math.max(curH, myHeartsSent) } };
      }).catch(() => null),
    );
  }
  if (partnerPointsReceived > partnerPointsSentRaw || partnerHeartsReceived > partnerHeartsSentRaw) {
    runBg(
      ctx,
      rtdbCas(env, `referrals/${partnerUid}/coupleState`, (cur) => {
        if (!cur || typeof cur !== 'object' || cur.status !== 'married' || String(cur.partnerUid || '').trim() !== uid) {
          return { __abort: true };
        }
        const curP = Math.max(0, Math.floor(Number(cur.myPointsSent) || 0));
        const curH = Math.max(0, Math.floor(Number(cur.myHeartsSent) || 0));
        if (curP >= partnerPointsReceived && curH >= partnerHeartsReceived) return { __abort: true };
        return {
          __value: {
            ...cur,
            myPointsSent: Math.max(curP, partnerPointsReceived),
            myHeartsSent: Math.max(curH, partnerHeartsReceived),
          },
        };
      }).catch(() => null),
    );
  }

  return {
    partnerUid,
    minMarriedAt,
    ringBonus,
    myPointsSent,
    myHeartsSent,
    partnerPointsReceived,
    partnerHeartsReceived,
    totalPoints,
    totalHearts,
  };
}

async function handleCoupleSync(request, env, user, ctx) {
  const banned = await isUidBannedServer(env, user.uid, ctx);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const now = Date.now();
  const hrtPrefix = `CP_HRT_${user.uid}_`;
  const hrtQuery = `orderBy=%22%24key%22&startAt=%22${encodeURIComponent(hrtPrefix)}%22&endAt=%22${encodeURIComponent(hrtPrefix)}%EF%A3%BF%22`;
  const [csRaw, archRaw, hrtMap, claimedRaw] = await Promise.all([
    rtdbGet(env, `referrals/${user.uid}/coupleState`).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/coupleArchivedHearts`).catch(() => null),
    rtdbGet(env, 'refCodes', hrtQuery).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/coupleClaimedMilestones`).catch(() => null),
  ]);

  if (!csRaw || typeof csRaw !== 'object' || csRaw.status !== 'married' || !csRaw.partnerUid) {
    return jsonResp(request, { ok: true, married: false, serverTime: now });
  }
  const partnerUid = String(csRaw.partnerUid).trim();
  const partnerCs = await rtdbGet(env, `referrals/${partnerUid}/coupleState`).catch(() => null);
  if (
    !partnerCs ||
    typeof partnerCs !== 'object' ||
    partnerCs.status !== 'married' ||
    String(partnerCs.partnerUid || '').trim() !== user.uid
  ) {
    return jsonResp(request, { ok: true, married: false, mismatch: true, serverTime: now });
  }

  const stats = await computeTwoWayCoupleStatsServer(env, user.uid, csRaw, partnerCs, archRaw, hrtMap, ctx);
  const claimed = Array.isArray(claimedRaw)
    ? Array.from(new Set(claimedRaw.map((x) => Math.floor(Number(x))).filter((x) => x > 0))).sort((a, b) => a - b)
    : [];

  return jsonResp(request, {
    ok: true,
    married: true,
    partnerUid: stats.partnerUid,
    marriedAt: stats.minMarriedAt,
    ringBonus: stats.ringBonus,
    myPointsSent: stats.myPointsSent,
    myHeartsSent: stats.myHeartsSent,
    partnerPointsReceived: stats.partnerPointsReceived,
    partnerHeartsReceived: stats.partnerHeartsReceived,
    totalPoints: stats.totalPoints,
    totalHearts: stats.totalHearts,
    coupleClaimedMilestones: claimed,
    serverTime: Date.now(),
  });
}

async function handleCoupleClaimMilestone(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const milestoneId = Math.floor(Number(body.milestoneId) || 0);
  const m = COUPLE_MILESTONES_SERVER.find((x) => x.id === milestoneId);
  if (!m) {
    return jsonResp(request, { ok: false, error: 'Mốc thưởng Cặp Đôi không hợp lệ.' }, 400);
  }

  const hrtPrefix = `CP_HRT_${user.uid}_`;
  const hrtQuery = `orderBy=%22%24key%22&startAt=%22${encodeURIComponent(hrtPrefix)}%22&endAt=%22${encodeURIComponent(hrtPrefix)}%EF%A3%BF%22`;
  const [csRaw, archRaw, hrtMap, claimedSnap] = await Promise.all([
    rtdbGet(env, `referrals/${user.uid}/coupleState`).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/coupleArchivedHearts`).catch(() => null),
    rtdbGet(env, 'refCodes', hrtQuery).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/coupleClaimedMilestones`, '', true).catch(() => ({ data: null, etag: '' })),
  ]);

  if (!csRaw || typeof csRaw !== 'object' || csRaw.status !== 'married' || !csRaw.partnerUid) {
    return jsonResp(request, { ok: false, error: 'Bạn hiện chưa kết hôn nên không thể nhận mốc thưởng Cặp Đôi!' }, 400);
  }
  const partnerUid = String(csRaw.partnerUid).trim();

  // Đối chiếu chéo trạng thái kết hôn của bạn đời để chặn tự dựng cặp đôi ảo
  const partnerCs = await rtdbGet(env, `referrals/${partnerUid}/coupleState`).catch(() => null);
  if (
    !partnerCs ||
    typeof partnerCs !== 'object' ||
    partnerCs.status !== 'married' ||
    String(partnerCs.partnerUid || '').trim() !== user.uid
  ) {
    return jsonResp(request, { ok: false, error: 'Trạng thái cặp đôi chưa đồng bộ với bạn đời, vui lòng thử lại!' }, 400);
  }

  const stats = await computeTwoWayCoupleStatsServer(env, user.uid, csRaw, partnerCs, archRaw, hrtMap, ctx);
  if (stats.totalPoints < m.targetPoints) {
    return jsonResp(request, {
      ok: false,
      totalPoints: stats.totalPoints,
      error: `Cần đạt ${m.targetPoints.toLocaleString('vi-VN')} Điểm Thân Mật để nhận mốc này (hiện có ${stats.totalPoints.toLocaleString('vi-VN')})!`,
    });
  }

  const now = Date.now();
  const cas = await rtdbCas(
    env,
    `referrals/${user.uid}/coupleClaimedMilestones`,
    (cur) => {
      const arr = Array.isArray(cur) ? cur.map((x) => Math.floor(Number(x))).filter((x) => x > 0) : [];
      if (arr.includes(m.id)) return { __abort: true, result: { alreadyClaimed: true } };
      arr.push(m.id);
      return { __value: Array.from(new Set(arr)).sort((a, b) => a - b) };
    },
    6,
    claimedSnap,
  );
  if (!cas.committed) {
    return jsonResp(request, {
      ok: false,
      alreadyClaimed: true,
      error: `Bạn đã nhận thưởng mốc "${m.title}" rồi!`,
    });
  }

  await recordServerGrant(env, user.uid, m.reward, 0);
  runBg(ctx, rtdbPatch(env, `referrals/${user.uid}`, { updatedAt: now }));

  return jsonResp(request, {
    ok: true,
    milestoneId: m.id,
    title: m.title,
    reward: m.reward,
    totalPoints: stats.totalPoints,
    totalHearts: stats.totalHearts,
    claimedMilestones: cas.data,
    coupleClaimedMilestones: cas.data,
    serverTime: now,
  });
}

// ============================================================================
// 12. SỰ KIỆN CÂY CỔ THỤ — /api/event-tree/pray & /claim-milestone
// ============================================================================

const ANCIENT_TREE_EVENT_ID = 'ev_ancient_tree_v1';
const ANCIENT_TREE_START_MS = 1794304800000;
const ANCIENT_TREE_END_MS = 1794651000000;
const ANCIENT_TREE_DAILY_PRAY_LIMIT = 5;
const ANCIENT_TREE_MILESTONES = [
  { id: 1, level: 10, target: 20000, minPersonal: 300, reward: 1500000, titleVi: 'Cấp 10 · Rễ Thần Đâm Chồi' },
  { id: 2, level: 20, target: 40000, minPersonal: 700, reward: 3500000, titleVi: 'Cấp 20 · Tán Lá Ánh Sao' },
  { id: 3, level: 30, target: 60000, minPersonal: 1300, reward: 7000000, titleVi: 'Cấp 30 · Đom Đóm Hội Tụ' },
  { id: 4, level: 40, target: 80000, minPersonal: 1700, reward: 12000000, titleVi: 'Cấp 40 · Trái Ngọc Khai Hoa' },
  { id: 5, level: 50, target: 100000, minPersonal: 2000, reward: 20000000, titleVi: 'Cấp 50 · Đại Thụ Viên Mãn' },
];

async function handleEventTreePray(request, env, user, ctx) {
  const banned = await isUidBannedServer(env, user.uid, ctx);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const now = Date.now();
  if (now < ANCIENT_TREE_START_MS) {
    return jsonResp(request, { ok: false, error: 'Cây Cổ Thụ sẽ khai mở vào lúc 17:00 chiều nay, hãy quay lại cầu nguyện nhé!' });
  }
  if (now > ANCIENT_TREE_END_MS) {
    return jsonResp(request, { ok: false, error: 'Đêm hội Cây Cổ Thụ đã khép lại!' });
  }

  const today = getVnDateKeyServer(now);
  // Khóa nguyên tử lượt cầu nguyện theo ngày trên nhánh con riêng của người chơi
  const prayCas = await rtdbCas(env, `referrals/${user.uid}/evPrayState`, (cur) => {
    const base = cur && typeof cur === 'object' ? cur : {};
    const used = base.d === today ? Math.max(0, Math.floor(Number(base.u) || 0)) : 0;
    if (used >= ANCIENT_TREE_DAILY_PRAY_LIMIT) {
      return { __abort: true, result: { maxed: true } };
    }
    return {
      __value: { d: today, u: used + 1, evId: ANCIENT_TREE_EVENT_ID, updatedAt: now },
      __result: { used: used + 1 },
    };
  });

  if (!prayCas.committed) {
    return jsonResp(request, {
      ok: false,
      code: 'PRAY_MAXED',
      error: 'Hôm nay bạn đã hết 5 lượt cầu nguyện, hãy quay lại vào ngày mai nhé!',
      serverTime: now,
    });
  }

  const roll = Math.random();
  let reward = 50000;
  let tierLabel = 'Lộc Lá Đầu Cành';
  if (roll < 0.75) {
    reward = (3 + Math.floor(Math.random() * 10)) * 10000;
    tierLabel = 'Lộc Lá Đầu Cành';
  } else if (roll < 0.93) {
    reward = (15 + Math.floor(Math.random() * 21)) * 10000;
    tierLabel = 'Sương Đêm Chúc Phúc';
  } else if (roll < 0.988) {
    reward = (8 + Math.floor(Math.random() * 11)) * 50000;
    tierLabel = 'Ánh Sao Cổ Thụ';
  } else {
    reward = (11 + Math.floor(Math.random() * 10)) * 100000;
    tierLabel = 'Đại Lộc Kim Chi';
  }

  const pointsAdded = 10;
  const usedNow = prayCas.result.used;
  await Promise.all([
    recordServerGrant(env, user.uid, reward, 0),
    rtdbPatch(env, `referrals/${user.uid}`, {
      evId: ANCIENT_TREE_EVENT_ID,
      evPrayDate: today,
      evPrayUsed: usedNow,
      updatedAt: now,
    }).catch(() => null),
  ]);

  return jsonResp(request, {
    ok: true,
    reward,
    pointsAdded,
    tierLabel,
    evPrayDate: today,
    evPrayUsed: usedNow,
    serverTime: now,
  });
}

async function handleEventTreeClaimMilestone(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const now = Date.now();
  if (now < ANCIENT_TREE_START_MS || now > ANCIENT_TREE_END_MS) {
    return jsonResp(request, { ok: false, error: 'Đêm hội Cây Cổ Thụ chưa mở hoặc đã khép lại!' });
  }
  const milestoneId = Math.floor(Number(body.milestoneId) || 0);
  const m = ANCIENT_TREE_MILESTONES.find((x) => x.id === milestoneId);
  if (!m) {
    return jsonResp(request, { ok: false, error: 'Mốc quà Cây Cổ Thụ không hợp lệ.' }, 400);
  }

  const [evCustRaw, myShopRaw, summaryRaw, claimedSnap] = await Promise.all([
    rtdbGet(env, `referrals/${user.uid}/evCust`).catch(() => 0),
    rtdbGet(env, `serverEvent/${ANCIENT_TREE_EVENT_ID}/shops/${user.uid}`).catch(() => null),
    rtdbGet(env, `serverEvent/${ANCIENT_TREE_EVENT_ID}/summary`).catch(() => null),
    rtdbGet(env, `referrals/${user.uid}/evClaimed`, '', true).catch(() => ({ data: null, etag: '' })),
  ]);

  const personalPts = Math.max(
    Math.max(0, Math.floor(Number(evCustRaw) || 0)),
    Math.max(0, Math.floor(Number(myShopRaw?.c) || 0)),
  );
  if (personalPts < m.minPersonal) {
    return jsonResp(request, {
      ok: false,
      error: `Tiệm của bạn cần đóng góp ít nhất ${m.minPersonal} điểm cho Cây Cổ Thụ để nhận quà mốc này (Hiện tại: ${personalPts} điểm)!`,
    });
  }

  let serverTotal = Math.max(0, Math.floor(Number(summaryRaw?.t) || 0));
  if (serverTotal < m.target) {
    const shopsMap = await rtdbGet(env, `serverEvent/${ANCIENT_TREE_EVENT_ID}/shops`).catch(() => null);
    if (shopsMap && typeof shopsMap === 'object') {
      let sum = 0;
      for (const s of Object.values(shopsMap)) {
        if (s && typeof s === 'object') sum += Math.max(0, Math.floor(Number(s.c) || 0));
      }
      serverTotal = Math.max(serverTotal, sum);
    }
  }
  if (serverTotal < m.target) {
    return jsonResp(request, {
      ok: false,
      error: `Cây Cổ Thụ cần đạt Cấp ${m.level} (${m.target.toLocaleString('vi-VN')} điểm) để mở khóa quà này!`,
    });
  }

  const cas = await rtdbCas(
    env,
    `referrals/${user.uid}/evClaimed`,
    (cur) => {
      const arr = Array.isArray(cur) ? cur.map((x) => Math.floor(Number(x))).filter((x) => x > 0) : [];
      if (arr.includes(m.id)) return { __abort: true, result: { alreadyClaimed: true } };
      arr.push(m.id);
      return { __value: Array.from(new Set(arr)).sort((a, b) => a - b) };
    },
    6,
    claimedSnap,
  );
  if (!cas.committed) {
    return jsonResp(request, {
      ok: false,
      alreadyClaimed: true,
      error: 'Bạn đã nhận quà mốc này rồi!',
    });
  }

  await recordServerGrant(env, user.uid, m.reward, 0);
  runBg(ctx, rtdbPatch(env, `referrals/${user.uid}`, { evId: ANCIENT_TREE_EVENT_ID, updatedAt: now }));

  return jsonResp(request, {
    ok: true,
    milestoneId: m.id,
    titleVi: m.titleVi,
    reward: m.reward,
    claimed: cas.data,
    serverTime: now,
  });
}

// ============================================================================
// 13. ARCADE MA SÓI — RÚT VÍ SÓI VÁN ĐẤU (/api/arcade/masoi-claim-wallet)
// ============================================================================

const MASOI_WALLET_DAILY_CAP = 3000;

async function handleMasoiClaimWallet(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đang bị khóa.' }, 403);
  }
  const reqAmount = Math.floor(Number(body.amount) || 0);
  if (reqAmount <= 0) {
    return jsonResp(request, { ok: false, error: 'Ví Sói đang trống!' }, 400);
  }
  const now = Date.now();
  const today = getVnDateKeyServer(now);
  const clampedReq = Math.min(MASOI_WALLET_DAILY_CAP, reqAmount);

  const cas = await rtdbCas(env, `referrals/${user.uid}/masoiWalletDaily`, (cur) => {
    const base = cur && typeof cur === 'object' ? cur : {};
    const used = base.d === today ? Math.max(0, Math.floor(Number(base.used) || 0)) : 0;
    const remaining = Math.max(0, MASOI_WALLET_DAILY_CAP - used);
    if (remaining <= 0) {
      return { __abort: true, result: { capped: true } };
    }
    const granted = Math.min(clampedReq, remaining);
    return {
      __value: { d: today, used: used + granted, updatedAt: now },
      __result: { granted, remaining: remaining - granted },
    };
  });

  if (!cas.committed) {
    return jsonResp(request, {
      ok: false,
      code: 'DAILY_CAP',
      error: `Hôm nay bạn đã rút tối đa ${MASOI_WALLET_DAILY_CAP.toLocaleString('vi-VN')}đ từ Ví Sói rồi!`,
      serverTime: now,
    });
  }

  const granted = cas.result.granted;
  await recordServerGrant(env, user.uid, granted, 0);

  return jsonResp(request, {
    ok: true,
    amount: granted,
    remaining: cas.result.remaining,
    serverTime: now,
  });
}

// ============================================================================
// 14. PHIÊN CHƠI ĐƠN THIẾT BỊ REAL-TIME (DURABLE OBJECT + WS HIBERNATION)
// ============================================================================

const PLAY_TICKET_TTL_MS = 90000;
const PLAY_HANDOFF_TIMEOUT_MS = 14000;

let _cachedPlayHmacSecret = '';
let _cachedPlayHmacKey = null;

async function getPlayTicketHmacKey(env) {
  const secretRaw =
    (typeof env.PLAY_SESSION_SECRET === 'string' && env.PLAY_SESSION_SECRET.trim()) ||
    (typeof env.FIREBASE_SA_JSON === 'string' && env.FIREBASE_SA_JSON.trim()) ||
    '';
  if (!secretRaw) return null;
  if (_cachedPlayHmacKey && _cachedPlayHmacSecret === secretRaw) {
    return _cachedPlayHmacKey;
  }
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`ttc:play-session:v1:${secretRaw}`),
  );
  const key = await crypto.subtle.importKey(
    'raw',
    digest,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
  _cachedPlayHmacSecret = secretRaw;
  _cachedPlayHmacKey = key;
  return key;
}

async function signPlaySessionTicket(env, payload) {
  const key = await getPlayTicketHmacKey(env);
  if (!key) return '';
  const bodyB64 = b64UrlEncodeStr(JSON.stringify(payload));
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(bodyB64));
  return `${bodyB64}.${b64UrlEncodeBytes(new Uint8Array(sig))}`;
}

async function verifyPlaySessionTicket(env, token) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0 || dot >= token.length - 1) return null;
  const key = await getPlayTicketHmacKey(env);
  if (!key) return null;
  try {
    const bodyB64 = token.slice(0, dot);
    const sigBytes = b64UrlDecodeBytes(token.slice(dot + 1));
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(bodyB64),
    );
    if (!ok) return null;
    const payload = b64UrlDecodeJson(bodyB64);
    if (
      !payload ||
      typeof payload.uid !== 'string' ||
      !payload.uid ||
      typeof payload.writer !== 'string' ||
      !payload.writer ||
      typeof payload.exp !== 'number' ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    return {
      uid: payload.uid,
      writer: payload.writer,
      device: typeof payload.device === 'string' ? payload.device : '',
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

function getPlaySessionStub(env, uid) {
  if (!env?.PLAY_SESSION || !uid) return null;
  const id = env.PLAY_SESSION.idFromName(`u:${uid}`);
  return env.PLAY_SESSION.get(id);
}

async function verifyPlayWriterWithDO(env, uid, writer, handoff) {
  try {
    const stub = getPlaySessionStub(env, uid);
    if (!stub) return { allowed: true };
    const res = await stub.fetch('https://play-session/verify-writer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writer: writer || '', handoff: Boolean(handoff) }),
    });
    if (!res.ok) return { allowed: true };
    return await res.json();
  } catch {
    return { allowed: true };
  }
}

async function notifyPlaySessionForceSync(env, uid, payload) {
  try {
    const stub = getPlaySessionStub(env, uid);
    if (!stub) return 0;
    const res = await stub.fetch('https://play-session/force-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
    });
    if (!res.ok) return 0;
    const data = await res.json().catch(() => null);
    return Math.max(0, Math.floor(Number(data?.delivered) || 0));
  } catch {
    return 0;
  }
}

async function handlePlayTicket(request, env, user, ctx) {
  const [banned, body] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, code: 'ACCOUNT_BANNED', error: 'Tài khoản đã bị khóa.' }, 403);
  }
  const writer = typeof body.writer === 'string' ? body.writer.trim() : '';
  const device = typeof body.device === 'string' ? body.device.trim().slice(0, 80) : '';
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(writer)) {
    return jsonResp(request, { ok: false, code: 'BAD_REQUEST', error: 'Mã phiên chơi không hợp lệ.' }, 400);
  }
  if (!env.PLAY_SESSION) {
    return jsonResp(request, {
      ok: true,
      hasDO: false,
      serverTime: Date.now(),
    });
  }
  const ticket = await signPlaySessionTicket(env, {
    uid: user.uid,
    writer,
    device,
    exp: Date.now() + PLAY_TICKET_TTL_MS,
  });
  if (!ticket) {
    return jsonResp(request, { ok: false, error: 'Chưa cấu hình khóa ký phiên chơi.' }, 500);
  }
  return jsonResp(request, {
    ok: true,
    hasDO: true,
    ticket,
    handoffTimeoutMs: PLAY_HANDOFF_TIMEOUT_MS,
    serverTime: Date.now(),
  });
}

async function handlePlaySocket(request, env) {
  const upgrade = (request.headers.get('Upgrade') || '').toLowerCase();
  if (upgrade !== 'websocket') {
    return jsonResp(request, { ok: false, error: 'Expected WebSocket upgrade' }, 426);
  }
  if (!env.PLAY_SESSION) {
    return jsonResp(request, { ok: false, code: 'NO_DO', error: 'Play session DO chưa bật.' }, 503);
  }
  const url = new URL(request.url);
  const ticket = url.searchParams.get('ticket') || '';
  const takeover = url.searchParams.get('takeover') !== '0';
  const parsed = await verifyPlaySessionTicket(env, ticket);
  if (!parsed) {
    return jsonResp(request, { ok: false, code: 'INVALID_TICKET', error: 'Vé phiên chơi không hợp lệ hoặc đã hết hạn.' }, 401);
  }
  const stub = getPlaySessionStub(env, parsed.uid);
  const fwdHeaders = new Headers(request.headers);
  fwdHeaders.set('X-Play-Uid', parsed.uid);
  fwdHeaders.set('X-Play-Writer', parsed.writer);
  fwdHeaders.set('X-Play-Device', parsed.device || '');
  fwdHeaders.set('X-Play-Takeover', takeover ? '1' : '0');
  return stub.fetch('https://play-session/socket', {
    method: 'GET',
    headers: fwdHeaders,
  });
}

async function handlePlayRelease(request, env, user) {
  const body = await request.json().catch(() => ({}));
  const writer = typeof body.writer === 'string' ? body.writer.trim() : '';
  if (!writer || !env.PLAY_SESSION) {
    return jsonResp(request, { ok: true, released: false });
  }
  const stub = getPlaySessionStub(env, user.uid);
  const res = await stub.fetch('https://play-session/release', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ writer }),
  });
  const data = await res.json().catch(() => ({ ok: true, released: true }));
  return jsonResp(request, data, res.status || 200);
}

export class PlaySessionDO {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    try {
      // Auto-reply "ping" -> "pong" ở tầng biên Cloudflare, KHÔNG đánh thức DO (0 CPU khi chơi bình thường)
      this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    } catch {}
  }

  async _loadState() {
    const raw = await this.ctx.storage.get('state');
    if (raw && typeof raw === 'object') {
      return {
        activeWriter: typeof raw.activeWriter === 'string' ? raw.activeWriter : '',
        activeDevice: typeof raw.activeDevice === 'string' ? raw.activeDevice : '',
        activeAt: Number(raw.activeAt) || 0,
        lastWriter: typeof raw.lastWriter === 'string' ? raw.lastWriter : '',
        lastDevice: typeof raw.lastDevice === 'string' ? raw.lastDevice : '',
        handoffFrom: typeof raw.handoffFrom === 'string' ? raw.handoffFrom : '',
        handoffTo: typeof raw.handoffTo === 'string' ? raw.handoffTo : '',
        handoffToDevice: typeof raw.handoffToDevice === 'string' ? raw.handoffToDevice : '',
        handoffDeadline: Number(raw.handoffDeadline) || 0,
      };
    }
    return {
      activeWriter: '',
      activeDevice: '',
      activeAt: 0,
      lastWriter: '',
      lastDevice: '',
      handoffFrom: '',
      handoffTo: '',
      handoffToDevice: '',
      handoffDeadline: 0,
    };
  }

  async _saveState(state) {
    await this.ctx.storage.put('state', state);
  }

  _sendJson(ws, obj) {
    try {
      ws.send(JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  }

  _closeWs(ws, code = 4001, reason = 'replaced') {
    try {
      ws.close(code, reason);
    } catch {}
  }

  _getSocketsForWriter(writer, excludeWs = null) {
    if (!writer) return [];
    const list = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (excludeWs && ws === excludeWs) continue;
      let att = null;
      try {
        att = ws.deserializeAttachment();
      } catch {}
      if (att && att.writer === writer) {
        list.push(ws);
      }
    }
    return list;
  }

  async _completeHandoff(state, handedOff) {
    const oldFrom = state.handoffFrom;
    const nextWriter = state.handoffTo;
    const nextDevice = state.handoffToDevice;

    state.handoffFrom = '';
    state.handoffTo = '';
    state.handoffToDevice = '';
    state.handoffDeadline = 0;

    try {
      await this.ctx.storage.deleteAlarm();
    } catch {}

    if (oldFrom) {
      for (const oldWs of this._getSocketsForWriter(oldFrom)) {
        this._sendJson(oldWs, { state: 'replaced', handedOff: Boolean(handedOff) });
        this._closeWs(oldWs, 4001, 'replaced');
      }
    }

    if (nextWriter) {
      const nextSockets = this._getSocketsForWriter(nextWriter);
      let delivered = 0;
      for (const nWs of nextSockets) {
        if (
          this._sendJson(nWs, {
            state: 'active',
            writer: nextWriter,
            handedOff: Boolean(handedOff),
          })
        ) {
          delivered++;
        }
      }
      if (delivered > 0) {
        state.activeWriter = nextWriter;
        state.activeDevice = nextDevice;
        state.lastWriter = nextWriter;
        state.lastDevice = nextDevice;
        state.activeAt = Date.now();
      } else {
        state.activeWriter = '';
        state.activeDevice = '';
        if (!state.lastWriter) {
          state.lastWriter = oldFrom || nextWriter;
        }
      }
    } else if (oldFrom && state.activeWriter === oldFrom) {
      state.activeWriter = '';
      state.activeDevice = '';
    }

    await this._saveState(state);
  }

  async _handleRelease(state, writer) {
    if (!writer) return false;
    if (state.handoffFrom === writer && state.handoffTo) {
      await this._completeHandoff(state, true);
      return true;
    }
    if (state.activeWriter === writer) {
      for (const ws of this._getSocketsForWriter(writer)) {
        this._closeWs(ws, 1000, 'released');
      }
      state.activeWriter = '';
      state.activeDevice = '';
      await this._saveState(state);
      return true;
    }
    if (state.handoffTo === writer) {
      state.handoffTo = '';
      state.handoffToDevice = '';
      state.handoffFrom = '';
      state.handoffDeadline = 0;
      try {
        await this.ctx.storage.deleteAlarm();
      } catch {}
      await this._saveState(state);
      return true;
    }
    return false;
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === '/verify-writer' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const writer = typeof body.writer === 'string' ? body.writer.trim() : '';
      const handoff = Boolean(body.handoff);
      const state = await this._loadState();

      // Đang trong cửa sổ handoff: cho phép thiết bị cũ hoàn tất bản lưu chót
      if (
        writer &&
        handoff &&
        state.handoffFrom === writer &&
        state.handoffDeadline > Date.now() - 3000
      ) {
        return new Response(JSON.stringify({ ok: true, allowed: true, reason: 'handoff' }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (writer) {
        if (state.activeWriter === writer) {
          return new Response(JSON.stringify({ ok: true, allowed: true }), {
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (state.lastWriter && state.lastWriter !== writer) {
          return new Response(
            JSON.stringify({ ok: true, allowed: false, code: 'SESSION_REPLACED' }),
            { headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ ok: true, allowed: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Client bản cũ không gửi writerId: chỉ chặn nếu đang có thiết bị mới online thật qua WebSocket
      const hasLiveActive =
        Boolean(state.activeWriter) && this._getSocketsForWriter(state.activeWriter).length > 0;
      return new Response(
        JSON.stringify({
          ok: true,
          allowed: !hasLiveActive,
          ...(hasLiveActive ? { code: 'SESSION_REPLACED' } : {}),
        }),
        { headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (url.pathname === '/release' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const writer = typeof body.writer === 'string' ? body.writer.trim() : '';
      const state = await this._loadState();
      const released = await this._handleRelease(state, writer);
      return new Response(JSON.stringify({ ok: true, released }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.pathname === '/force-sync' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      let delivered = 0;
      for (const ws of this.ctx.getWebSockets()) {
        if (
          this._sendJson(ws, {
            state: 'admin_sync',
            revision: Math.max(0, Math.floor(Number(body.revision) || 0)),
            adminSyncRevision: Math.max(0, Math.floor(Number(body.adminSyncRevision) || 0)),
            deductedMoney: Math.max(0, Math.round(Number(body.deductedMoney) || 0)),
            deductedFruit: Math.max(0, Math.floor(Number(body.deductedFruit) || 0)),
          })
        ) {
          delivered++;
        }
      }
      return new Response(JSON.stringify({ ok: true, delivered }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.pathname === '/socket') {
      const writer = (request.headers.get('X-Play-Writer') || '').trim();
      const device = (request.headers.get('X-Play-Device') || '').trim();
      const takeover = request.headers.get('X-Play-Takeover') !== '0';

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);

      this.ctx.acceptWebSocket(server, [writer]);
      server.serializeAttachment({
        writer,
        device,
        connectedAt: Date.now(),
      });

      const state = await this._loadState();
      const now = Date.now();

      // Dọn handoff quá hạn nếu alarm chưa kịp chạy
      if (state.handoffTo && state.handoffDeadline > 0 && now >= state.handoffDeadline) {
        await this._completeHandoff(state, false);
      }

      // Đóng các socket cũ trùng đúng writer này (tránh rò rỉ socket khi reconnect)
      for (const dupWs of this._getSocketsForWriter(writer, server)) {
        this._closeWs(dupWs, 1000, 'superseded');
      }

      // Trường hợp 0: Writer đang ở giữa quá trình handoff kết nối lại
      if (state.handoffTo && state.handoffFrom === writer) {
        this._sendJson(server, {
          state: 'handoff',
          toDevice: state.handoffToDevice,
          timeoutMs: Math.max(1000, state.handoffDeadline - now),
        });
        return new Response(null, { status: 101, webSocket: client });
      }
      if (state.handoffTo && state.handoffTo === writer) {
        this._sendJson(server, {
          state: 'waiting',
          writer,
          timeoutMs: Math.max(1000, state.handoffDeadline - now),
        });
        return new Response(null, { status: 101, webSocket: client });
      }

      // Trường hợp 1: Chính writer hiện tại kết nối lại sau khi rớt mạng ngắn
      if (
        state.activeWriter === writer ||
        (!state.activeWriter && state.lastWriter === writer)
      ) {
        state.activeWriter = writer;
        state.activeDevice = device || state.activeDevice;
        state.lastWriter = writer;
        state.lastDevice = state.activeDevice;
        state.activeAt = now;
        await this._saveState(state);
        this._sendJson(server, { state: 'active', writer, resumed: true });
        return new Response(null, { status: 101, webSocket: client });
      }

      // Trường hợp 2: Tự động kết nối lại im lặng (takeover=0) nhưng đã có thiết bị khác chơi sau đó
      if (!takeover && ((state.activeWriter && state.activeWriter !== writer) || (state.lastWriter && state.lastWriter !== writer))) {
        this._sendJson(server, { state: 'replaced', reason: 'SESSION_REPLACED' });
        this._closeWs(server, 4001, 'replaced');
        return new Response(null, { status: 101, webSocket: client });
      }

      // Trường hợp 3: Mở mới / bấm "Chơi tiếp" (takeover=1) khi đang có thiết bị khác online
      const holderWriter = state.handoffFrom || state.activeWriter;
      if (holderWriter && holderWriter !== writer) {
        const holderSockets = this._getSocketsForWriter(holderWriter, server);
        let notifiedHolder = 0;
        for (const hWs of holderSockets) {
          if (
            this._sendJson(hWs, {
              state: 'handoff',
              toDevice: device,
              timeoutMs: PLAY_HANDOFF_TIMEOUT_MS,
            })
          ) {
            notifiedHolder++;
          }
        }

        if (notifiedHolder > 0) {
          // Nếu đang có thiết bị thứ 2 chờ sẵn mà thiết bị thứ 3 nhảy vào -> đá thiết bị thứ 2
          if (state.handoffTo && state.handoffTo !== writer) {
            for (const prevWaitWs of this._getSocketsForWriter(state.handoffTo, server)) {
              this._sendJson(prevWaitWs, { state: 'replaced' });
              this._closeWs(prevWaitWs, 4001, 'replaced');
            }
          }
          state.handoffFrom = holderWriter;
          state.handoffTo = writer;
          state.handoffToDevice = device;
          const deadline =
            state.handoffDeadline > now + 1500 ? state.handoffDeadline : now + PLAY_HANDOFF_TIMEOUT_MS;
          state.handoffDeadline = deadline;
          await this._saveState(state);
          try {
            await this.ctx.storage.setAlarm(deadline);
          } catch {}
          this._sendJson(server, {
            state: 'waiting',
            writer,
            timeoutMs: Math.max(1000, deadline - now),
          });
          return new Response(null, { status: 101, webSocket: client });
        }
      }

      // Trường hợp 4: Không có thiết bị nào khác đang online (hoặc máy cũ đã offline) -> kích hoạt ngay
      if (state.handoffTo && state.handoffTo !== writer) {
        for (const prevWaitWs of this._getSocketsForWriter(state.handoffTo, server)) {
          this._sendJson(prevWaitWs, { state: 'replaced' });
          this._closeWs(prevWaitWs, 4001, 'replaced');
        }
      }
      state.activeWriter = writer;
      state.activeDevice = device;
      state.lastWriter = writer;
      state.lastDevice = device;
      state.activeAt = now;
      state.handoffFrom = '';
      state.handoffTo = '';
      state.handoffToDevice = '';
      state.handoffDeadline = 0;
      try {
        await this.ctx.storage.deleteAlarm();
      } catch {}
      await this._saveState(state);
      this._sendJson(server, { state: 'active', writer, handedOff: false });
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Not Found', { status: 404 });
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== 'string') return;
    if (message === 'ping') {
      try {
        ws.send('pong');
      } catch {}
      return;
    }
    let parsed = null;
    try {
      parsed = JSON.parse(message);
    } catch {
      return;
    }
    if (!parsed || typeof parsed !== 'object') return;
    let att = null;
    try {
      att = ws.deserializeAttachment();
    } catch {}
    const writer = att && typeof att.writer === 'string' ? att.writer : '';
    if (parsed.type === 'release' && writer) {
      const state = await this._loadState();
      await this._handleRelease(state, writer);
    }
  }

  async _onSocketGone(ws) {
    let att = null;
    try {
      att = ws.deserializeAttachment();
    } catch {}
    const writer = att && typeof att.writer === 'string' ? att.writer : '';
    if (!writer) return;
    // Nếu writer này vẫn còn socket khác đang mở thì không xóa quyền
    if (this._getSocketsForWriter(writer, ws).length > 0) return;

    const state = await this._loadState();
    if (state.handoffFrom === writer && state.handoffTo) {
      await this._completeHandoff(state, false);
    } else if (state.handoffTo === writer) {
      state.handoffTo = '';
      state.handoffToDevice = '';
      state.handoffFrom = '';
      state.handoffDeadline = 0;
      try {
        await this.ctx.storage.deleteAlarm();
      } catch {}
      await this._saveState(state);
    } else if (state.activeWriter === writer) {
      // Giữ nguyên lastWriter để nhận diện nếu máy cũ ngủ đông rồi kết nối lại sau khi máy mới đã chơi và đóng
      state.activeWriter = '';
      state.activeDevice = '';
      await this._saveState(state);
    }
  }

  async webSocketClose(ws) {
    await this._onSocketGone(ws);
  }

  async webSocketError(ws) {
    await this._onSocketGone(ws);
  }

  async alarm() {
    const state = await this._loadState();
    if (state.handoffTo) {
      await this._completeHandoff(state, false);
    }
  }
}

// ============================================================================
// HỘI NHÓM CỘNG ĐỒNG (MULTI-GUILD · SHARDED PER-GUILD)
// Mọi người chơi đủ điều kiện đều lập/tìm/tham gia Hội · 0 Firestore reads
// Tối ưu băng thông lâu dài: tách nhánh guild/guilds/{gid} + guild/directory + Edge/RAM cache
// ============================================================================

const GUILD_MIN_LEVEL_SRV = 3;
const GUILD_MIN_DAY_SRV = 15;
const GUILD_CREATE_LEVEL_SRV = 8;
const GUILD_CREATE_COST_SRV = 100_000_000;
const GUILD_RENAME_COST_SRV = 300;
const GUILD_RENAME_GAP_H_SRV = 24;
const GUILD_RENAME_GAP_MS_SRV = GUILD_RENAME_GAP_H_SRV * 3600 * 1000;
const GUILD_NAME_MIN_SRV = 3;
const GUILD_NAME_MAX_SRV = 24;
const GUILD_TAG_MIN_SRV = 2;
const GUILD_TAG_MAX_SRV = 6;
const GUILD_DESC_MAX_SRV = 120;
const GUILD_APPLY_MAX_SRV = 5;
const GUILD_DAY_CAP_SRV = 15;
const GUILD_DAY_PTS_SRV = 10;
const GUILD_SOCIAL_LIKES_SRV = 3;
const GUILD_SOCIAL_PTS_SRV = 20;
const GUILD_MIN_CHEST_PTS_SRV = 150;
const GUILD_COUPON_PER_EXP_SRV = 2;
const GUILD_COUPON_PER_PTS_SRV = 10;
const GUILD_PTS_PER_EXP_SRV = 5;
const GUILD_WEEKLY_DONATE_CAP_SRV = 1000;
const GUILD_WEEKLY_FUND_CAP_SRV = 15000;
const GUILD_CHAT_KEEP_SRV = 100;
const GUILD_NEWS_KEEP_SRV = 60;
const GUILD_CHAT_MAX_LEN_SRV = 300;
const GUILD_BOARD_MAX_LEN_SRV = 400;
const GUILD_CHAT_COOLDOWN_MS_SRV = 10000;
const GUILD_MAX_VICES_SRV = 2;
const GUILD_VALID_ICONS_SRV = [
  'watermelon', 'orange', 'mango', 'crown', 'star', 'home', 'lantern', 'gem',
  'trophy', 'heart', 'sun', 'plant', 'bolt', 'gift', 'cup', 'fruit', 'shop', 'leaf',
];

const GUILD_LEAVE_LOCK_H_SRV = 24;
const GUILD_LEAVE_LOCK_MS_SRV = GUILD_LEAVE_LOCK_H_SRV * 3600 * 1000;
const GUILD_SLOT_COOLDOWN_H_SRV = 72;
const GUILD_SLOT_COOLDOWN_MS_SRV = GUILD_SLOT_COOLDOWN_H_SRV * 3600 * 1000;
const GUILD_CANCEL_FREE_MS_SRV = 15 * 60 * 1000;
const GUILD_CANCEL_REFUND_SRV = 0.7;
const GUILD_KICK_PER_DAY_SRV = 5;
const GUILD_APPLY_TTL_MS_SRV = 72 * 3600 * 1000;
const GUILD_WORKSHOP_LV2_SRV = 7;

const GUILD_GOLD_HOUR_COST_SRV = 600;
const GUILD_GOLD_HOUR_DURATION_MS_SRV = 60 * 60 * 1000;
const GUILD_GOLD_LEAD_MIN_MS_SRV = 2 * 3600 * 1000;
const GUILD_GOLD_LEAD_MAX_MS_SRV = 48 * 3600 * 1000;

const GUILD_GOLD_TIERS_SRV = [
  { tier: 1, cost: 600, cdHours: 48, customersPct: 6, tipPct: 3, durMin: 60 },
  { tier: 2, cost: 700, cdHours: 42, customersPct: 9, tipPct: 4, durMin: 60 },
  { tier: 3, cost: 800, cdHours: 36, customersPct: 12, tipPct: 6, durMin: 60 },
  { tier: 4, cost: 900, cdHours: 32, customersPct: 15, tipPct: 7, durMin: 60 },
  { tier: 5, cost: 1000, cdHours: 30, customersPct: 18, tipPct: 9, durMin: 60 },
  { tier: 6, cost: 1100, cdHours: 28, customersPct: 20, tipPct: 10, durMin: 60 },
  { tier: 7, cost: 1200, cdHours: 27, customersPct: 23, tipPct: 12, durMin: 60 },
  { tier: 8, cost: 1400, cdHours: 26, customersPct: 26, tipPct: 13, durMin: 60 },
  { tier: 9, cost: 1600, cdHours: 25, customersPct: 28, tipPct: 14, durMin: 60 },
  { tier: 10, cost: 1800, cdHours: 24, customersPct: 30, tipPct: 15, durMin: 60 },
];

function getGuildGoldTierSpecSrv(tier) {
  const idx = Math.max(0, Math.min(GUILD_GOLD_TIERS_SRV.length - 1, Math.floor(Number(tier) || 1) - 1));
  return GUILD_GOLD_TIERS_SRV[idx];
}

const GUILD_LEVELS_SRV = [
  { level: 1, xpReq: 0, maxMembers: 20, perkSlots: 2, workshops: 1 },
  { level: 2, xpReq: 1500, maxMembers: 25, perkSlots: 2, workshops: 1 },
  { level: 3, xpReq: 4500, maxMembers: 30, perkSlots: 3, workshops: 1 },
  { level: 4, xpReq: 10000, maxMembers: 35, perkSlots: 4, workshops: 1 },
  { level: 5, xpReq: 35000, maxMembers: 40, perkSlots: 5, workshops: 1 },
  { level: 6, xpReq: 65000, maxMembers: 45, perkSlots: 6, workshops: 1 },
  { level: 7, xpReq: 105000, maxMembers: 50, perkSlots: 6, workshops: 2 },
  { level: 8, xpReq: 160000, maxMembers: 55, perkSlots: 7, workshops: 2 },
  { level: 9, xpReq: 230000, maxMembers: 60, perkSlots: 7, workshops: 2 },
  { level: 10, xpReq: 320000, maxMembers: 65, perkSlots: 8, workshops: 2 },
];

const GUILD_CHESTS_SRV = [
  { id: 'bronze', name: 'Rương Đồng', baseTarget: 4000, ptsPerMember: 200, reward: { money: 150000, fruit: 30, coins: 50 } },
  { id: 'silver', name: 'Rương Bạc', baseTarget: 18000, ptsPerMember: 900, reward: { money: 400000, fruit: 80, coins: 100 } },
  { id: 'gold', name: 'Rương Vàng', baseTarget: 32000, ptsPerMember: 1600, reward: { money: 1000000, fruit: 180, coins: 150 } },
  { id: 'diamond', name: 'Rương Kim Cương', baseTarget: 48000, ptsPerMember: 2400, reward: { money: 2500000, fruit: 350, coins: 250 } },
];

const GUILD_COOP_TASKS_SRV = [
  { id: 'served', bit: 1, perMember: 120, guildExp: 400, label: 'Phục vụ khách hàng' },
  { id: 'satisfied', bit: 2, perMember: 85, guildExp: 400, label: 'Khách hài lòng rời tiệm' },
  { id: 'daily', bit: 4, perMember: 10, guildExp: 400, label: 'Hoàn thành nhiệm vụ ngày' },
  { id: 'days', bit: 8, perMember: 15, guildExp: 400, label: 'Chơi qua ngày game' },
];

const GUILD_PERK_BUILD_MINS_SRV = [30, 60, 90, 120, 180, 240, 300, 360, 480, 720];
const GUILD_PERK_REQ_I_SRV = [1, 1, 2, 2, 3, 4, 5, 6, 7, 8];
const GUILD_PERK_REQ_II_SRV = [2, 2, 3, 4, 5, 5, 6, 7, 8, 9];
const GUILD_PERK_REQ_III_SRV = [3, 4, 4, 5, 6, 7, 7, 8, 9, 10];
const GUILD_PERK_COSTS_I_SRV = [300, 600, 1000, 1500, 2200, 3200, 4500, 6500, 9500, 14000];
const GUILD_PERK_COSTS_II_SRV = [450, 850, 1400, 2200, 3200, 4600, 6500, 9000, 13000, 19000];
const GUILD_PERK_COSTS_III_SRV = [650, 1200, 2000, 3200, 4800, 6800, 9500, 13000, 18000, 26000];

const GUILD_PERKS_SRV = {
  cool: { name: 'Trà Đá Miễn Phí', maxTier: 10, reqLevels: GUILD_PERK_REQ_I_SRV, costs: GUILD_PERK_COSTS_I_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  fixed: { name: 'Hợp Đồng Điện Nước', maxTier: 10, reqLevels: GUILD_PERK_REQ_I_SRV, costs: GUILD_PERK_COSTS_I_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  prep: { name: 'Bếp Nhanh Tay', maxTier: 10, reqLevels: GUILD_PERK_REQ_I_SRV, costs: GUILD_PERK_COSTS_I_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  supply: { name: 'Đi Chợ Chung', maxTier: 10, reqLevels: GUILD_PERK_REQ_I_SRV, costs: GUILD_PERK_COSTS_I_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV, soon: true },
  tax: { name: 'Kế Toán Hội', maxTier: 10, reqLevels: GUILD_PERK_REQ_III_SRV, costs: GUILD_PERK_COSTS_III_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  customers: { name: 'Loa Chiêu Khách', maxTier: 10, reqLevels: GUILD_PERK_REQ_III_SRV, costs: GUILD_PERK_COSTS_III_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  rev: { name: 'Sổ Vàng Hội', maxTier: 10, reqLevels: GUILD_PERK_REQ_III_SRV, costs: GUILD_PERK_COSTS_III_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  tip: { name: 'Hũ Tiền Tip', maxTier: 10, reqLevels: GUILD_PERK_REQ_II_SRV, costs: GUILD_PERK_COSTS_II_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  patience: { name: 'Mời Thêm Món', maxTier: 10, reqLevels: GUILD_PERK_REQ_II_SRV, costs: GUILD_PERK_COSTS_II_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  quality: { name: 'Giảng Đường Pha Chế', maxTier: 10, reqLevels: GUILD_PERK_REQ_III_SRV, costs: GUILD_PERK_COSTS_III_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  reputation: { name: 'Tiếng Lành Đồn Xa', maxTier: 10, reqLevels: GUILD_PERK_REQ_II_SRV, costs: GUILD_PERK_COSTS_II_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV },
  build: { name: 'Hội Thợ Xây', maxTier: 10, reqLevels: GUILD_PERK_REQ_III_SRV, costs: GUILD_PERK_COSTS_III_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV, soon: true },
  gold: { name: 'Giờ Vàng Hội', maxTier: 10, reqLevels: GUILD_PERK_REQ_II_SRV, costs: GUILD_PERK_COSTS_II_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV, cmd: true },
  lixi: { name: 'Lì Xì Hội', maxTier: 10, reqLevels: GUILD_PERK_REQ_III_SRV, costs: GUILD_PERK_COSTS_III_SRV, buildMins: GUILD_PERK_BUILD_MINS_SRV, cmd: true, soon: true },
};

const GUILD_DAILY_TASK_PTS_SRV = { easy: 25, mid: 50, hard: 100, elite: 150 };
const GUILD_DAILY_TASK_MUL_SRV = { easy: 1, mid: 1.5, hard: 2, elite: 3 };
const GUILD_DAILY_TASK_TEMPLATES_SRV = [
  { key: 'served', baseTargets: [18, 36, 65], roundStep: 1 },
  { key: 'satisfied', baseTargets: [12, 26, 48], roundStep: 1 },
  { key: 'revenue', baseTargets: [1000000, 4000000, 12000000], roundStep: 100000 },
  { key: 'profit', baseTargets: [350000, 1500000, 4500000], roundStep: 50000 },
  { key: 'days', baseTargets: [1, 2, 2], roundStep: 1, maxCap: 6 },
  { key: 'goodDays', baseTargets: [1, 1, 2], roundStep: 1, maxCap: 5 },
];

const GUILD_SHOP_SRV = {
  frame_guild: { kind: 'frame', cost: 600, minGuildLevel: 2, name: 'Khung Cờ Hội' },
  bubble_guild: { kind: 'bubble', cost: 800, minGuildLevel: 3, name: 'Khung Chat Phố Hội' },
  badge_trucot: { kind: 'badge', cost: 1200, minGuildLevel: 4, name: 'Huy hiệu Trụ Cột Hội' },
  flag_shop: { kind: 'flag', cost: 1500, minGuildLevel: 5, name: 'Cờ Hội Treo Tiệm' },
  badge_laolang: { kind: 'badge', cost: 2500, minGuildLevel: 8, name: 'Huy hiệu Lão Làng Phố Hội' },
  util_fruit_50: { kind: 'util', cost: 120, minGuildLevel: 1, weeklyLimit: 3, grant: { fruit: 50, money: 0 }, name: 'Gói +50 Vé Fruit' },
  util_money_500k: { kind: 'util', cost: 150, minGuildLevel: 1, weeklyLimit: 3, grant: { fruit: 0, money: 500000 }, name: 'Túi +500.000đ' },
  util_fruit_150: { kind: 'util', cost: 320, minGuildLevel: 3, weeklyLimit: 2, grant: { fruit: 150, money: 0 }, name: 'Rương +150 Vé Fruit' },
  util_money_2m: { kind: 'util', cost: 500, minGuildLevel: 5, weeklyLimit: 1, grant: { fruit: 0, money: 2000000 }, name: 'Két +2.000.000đ' },
};

const GUILD_LEGACY_SHOP_SRV = {
  badge_tanbinh: { kind: 'badge', cost: 100, name: 'Huy hiệu Tân Binh Hội' },
  badge_nhiethuyet: { kind: 'badge', cost: 250, name: 'Chủ Tiệm Nhiệt Huyết' },
  badge_ngoisao: { kind: 'badge', cost: 900, name: 'Ngôi Sao Sài Gòn' },
  frame_gold: { kind: 'frame', cost: 400, name: 'Khung Cờ Hội Vàng' },
  frame_jade: { kind: 'frame', cost: 750, name: 'Khung Ngọc Bích' },
};

const GUILD_DIR_CACHE_KEY = 'guild_dir_v1';
const GUILD_HISTORY_KEEP_SRV = 6;
const GUILD_MEMBER_WEEKS_KEEP_SRV = 8;
const GUILD_SEEN_TOUCH_MS_SRV = 5 * 60 * 1000;
const GUILD_RAM_MAP_MAX = 250;

const GUILD_RANK_COINS_SRV = [600, 450, 350, 200, 200, 200, 200, 200, 200, 200];
const GUILD_RANK_CLAIM_WEEKS_SRV = 4;
const GUILD_RANK_HISTORY_KEEP_SRV = 4;
const GUILD_RANK_TITLES_SRV = [
  {
    rank: 1,
    lead: { id: 't_guild_1_lead', name: 'Bá Chủ Phố Hội' },
    mem: { id: 't_guild_1_mem', name: 'Kim Kỵ Đệ Nhất Hội' },
  },
  {
    rank: 2,
    lead: { id: 't_guild_2_lead', name: 'Ngân Vương Phố Hội' },
    mem: { id: 't_guild_2_mem', name: 'Ngân Kỵ Á Quân Hội' },
  },
  {
    rank: 3,
    lead: { id: 't_guild_3_lead', name: 'Hỏa Lĩnh Phố Hội' },
    mem: { id: 't_guild_3_mem', name: 'Hỏa Vệ Hạng Ba Hội' },
  },
];

const _guildPubRamMap = new Map();
const _guildAllMembersRamMap = new Map();
const _guildChatRamMap = new Map();
const _guildNewsRamMap = new Map();
const _guildDirTouchMap = new Map();
const _guildRankHistoryRamMap = new Map();
let _guildDirRamCache = { data: null, exp: 0 };
let _guildRankSettledWeekCache = '';
const _guildChatLastSendMap = new Map();
const _guildSeenTouchMap = new Map();

function computeGuildRankPtsSrv(weekPoints, leftPtsByUid) {
  const total = Math.max(0, Math.floor(Number(weekPoints) || 0));
  let leftSum = 0;
  if (leftPtsByUid && typeof leftPtsByUid === 'object') {
    for (const v of Object.values(leftPtsByUid)) {
      const pts = Math.floor(Number(v) || 0);
      if (pts > 0) leftSum += pts;
    }
  }
  return {
    leftPts: leftSum,
    rankPts: Math.max(0, total - leftSum),
  };
}

function sortGuildRankingSrv(list) {
  return [...list].sort((a, b) => {
    const aRank = Math.max(0, Math.floor(Number(a?.rankPts ?? a?.weekPts) || 0));
    const bRank = Math.max(0, Math.floor(Number(b?.rankPts ?? b?.weekPts) || 0));
    if (bRank !== aRank) return bRank - aRank;
    const aXp = Math.max(0, Math.floor(Number(a?.xp) || 0));
    const bXp = Math.max(0, Math.floor(Number(b?.xp) || 0));
    if (bXp !== aXp) return bXp - aXp;
    const aCreated = Number(a?.createdAt) > 0 ? Math.floor(Number(a.createdAt)) : Number.MAX_SAFE_INTEGER;
    const bCreated = Number(b?.createdAt) > 0 ? Math.floor(Number(b.createdAt)) : Number.MAX_SAFE_INTEGER;
    if (aCreated !== bCreated) return aCreated - bCreated;
    return Math.max(0, Math.floor(Number(b?.members) || 0)) - Math.max(0, Math.floor(Number(a?.members) || 0));
  });
}

function getGuildRankRewardForPlaceSrv(rank, isLeader) {
  const r = Math.floor(Number(rank) || 0);
  if (r < 1 || r > GUILD_RANK_COINS_SRV.length) return { coins: 0, title: null };
  const coins = GUILD_RANK_COINS_SRV[r - 1] || 0;
  const tierDef = GUILD_RANK_TITLES_SRV[r - 1];
  if (!tierDef) return { coins, title: null };
  const picked = isLeader ? tierDef.lead : tierDef.mem;
  return {
    coins,
    title: {
      id: picked.id,
      name: picked.name,
      rank: tierDef.rank,
      isLead: Boolean(isLeader),
    },
  };
}

function normalizeRankTitleObjSrv(raw, nowMs) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim();
  const expiresAt = Math.max(0, Math.floor(Number(raw.expiresAt) || 0));
  if (!id || expiresAt <= nowMs) return null;
  let found = null;
  for (const row of GUILD_RANK_TITLES_SRV) {
    if (row.lead.id === id) {
      found = { id: row.lead.id, name: row.lead.name, rank: row.rank, isLead: true };
      break;
    }
    if (row.mem.id === id) {
      found = { id: row.mem.id, name: row.mem.name, rank: row.rank, isLead: false };
      break;
    }
  }
  if (!found) return null;
  const rawTag = typeof raw.tag === 'string' ? normalizeGuildTagSrv(raw.tag) : '';
  return {
    ...found,
    expiresAt,
    weekKey: typeof raw.weekKey === 'string' && /^\d{4}-W\d{2}$/.test(raw.weekKey) ? raw.weekKey : '',
    ...(rawTag ? { tag: rawTag } : {}),
  };
}

function pruneOwnedRankTitlesSrv(rawList, nowMs) {
  if (!Array.isArray(rawList)) return [];
  const byId = new Map();
  for (const item of rawList) {
    const clean = normalizeRankTitleObjSrv(item, nowMs);
    if (!clean) continue;
    const prev = byId.get(clean.id);
    if (!prev || clean.expiresAt > prev.expiresAt) {
      byId.set(clean.id, clean);
    }
  }
  return [...byId.values()].sort((a, b) => a.rank - b.rank || b.expiresAt - a.expiresAt);
}

async function readGuildRankHistoryWeekSrv(env, weekKey, nowMs = Date.now()) {
  if (!/^\d{4}-W\d{2}$/.test(String(weekKey || ''))) return null;
  const ram = _guildRankHistoryRamMap.get(weekKey);
  if (ram && ram.exp > nowMs) return ram.data;
  const data = await rtdbGet(env, `guild/rankHistory/${weekKey}`).catch(() => null);
  const normalized = data && typeof data === 'object' && Array.isArray(data.rows) ? data : null;
  setBoundedMap(_guildRankHistoryRamMap, weekKey, { data: normalized, exp: nowMs + 120_000 }, 24);
  return normalized;
}

async function finalizeGuildWeeklyRankingsServer(env, nowMs = Date.now(), ctx = null) {
  const prevWeekKey = getGuildVnWeekKey(nowMs - 7 * 86400000);
  if (_guildRankSettledWeekCache === prevWeekKey) {
    return readGuildRankHistoryWeekSrv(env, prevWeekKey, nowMs);
  }
  const existing = await rtdbGet(env, `guild/rankHistory/${prevWeekKey}`).catch(() => null);
  if (existing && typeof existing === 'object' && existing.weekKey === prevWeekKey && Array.isArray(existing.rows)) {
    _guildRankSettledWeekCache = prevWeekKey;
    setBoundedMap(_guildRankHistoryRamMap, prevWeekKey, { data: existing, exp: nowMs + 120_000 }, 24);
    return existing;
  }

  const rawDir = await rtdbGet(env, 'guild/directory').catch(() => null);
  if (!rawDir || typeof rawDir !== 'object') return null;

  const candidates = [];
  for (const [gid, val] of Object.entries(rawDir)) {
    if (!isValidGuildIdSrv(gid) || !val || typeof val !== 'object' || !val.name) continue;
    const members = Math.max(0, Math.floor(Number(val.members) || 0));
    if (members <= 0 || val.weekKey !== prevWeekKey) continue;
    const rankPts = Math.max(0, Math.floor(Number(val.rankPts ?? val.weekPts) || 0));
    if (rankPts <= 0) continue;
    const xp = Math.max(0, Math.floor(Number(val.xp) || 0));
    const lvDef = computeGuildLevelSrv(xp);
    candidates.push({
      gid,
      name: String(val.name || 'Hội Chủ Tiệm').slice(0, GUILD_NAME_MAX_SRV),
      tag: normalizeGuildTagSrv(val.tag || 'TTC'),
      icon: GUILD_VALID_ICONS_SRV.includes(val.icon) ? val.icon : 'fruit',
      color: /^#[0-9a-fA-F]{6}$/.test(String(val.color || '')) ? String(val.color) : '#e11d48',
      level: lvDef.level,
      xp,
      members,
      rankPts,
      leaderUid: typeof val.leaderUid === 'string' ? val.leaderUid.trim() : '',
      createdAt: Math.max(0, Math.floor(Number(val.createdAt) || 0)),
    });
  }

  const sorted = sortGuildRankingSrv(candidates).slice(0, GUILD_RANK_COINS_SRV.length);
  const resolvedLeaderUids = await Promise.all(
    sorted.map(async (g) => {
      if (g.leaderUid) return g.leaderUid;
      const metaLead = await rtdbGet(env, `${guildBasePathSrv(g.gid)}/meta/leaderUid`).catch(() => '');
      return typeof metaLead === 'string' ? metaLead.trim() : '';
    }),
  );
  const rows = sorted.map((g, idx) => {
    const rank = idx + 1;
    const tierDef = GUILD_RANK_TITLES_SRV[idx] || null;
    return {
      gid: g.gid,
      name: g.name,
      tag: g.tag,
      icon: g.icon,
      color: g.color,
      level: g.level,
      rank,
      rankPts: g.rankPts,
      xp: g.xp,
      leaderUid: resolvedLeaderUids[idx] || '',
      coins: GUILD_RANK_COINS_SRV[idx] || 200,
      leadTitle: tierDef ? tierDef.lead : null,
      memTitle: tierDef ? tierDef.mem : null,
    };
  });

  const payload = {
    weekKey: prevWeekKey,
    settledAt: nowMs,
    rows,
  };
  const cas = await rtdbCas(env, `guild/rankHistory/${prevWeekKey}`, (cur) => {
    if (cur && typeof cur === 'object' && cur.weekKey === prevWeekKey && Array.isArray(cur.rows)) {
      return { __abort: true, result: cur };
    }
    return { __value: payload, __result: payload };
  }).catch(() => ({ committed: false, result: null }));

  const finalData = cas.committed ? cas.result : cas.result || payload;
  _guildRankSettledWeekCache = prevWeekKey;
  setBoundedMap(_guildRankHistoryRamMap, prevWeekKey, { data: finalData, exp: nowMs + 120_000 }, 24);
  if (rows.length > 0 && ctx) {
    runBg(ctx, invalidateGuildDirectoryCache(ctx));
  }
  // Gửi Tổng kết BXH Hội cuối tuần sang Discord ĐÚNG 1 LẦN DUY NHẤT khi CAS chốt sổ thành công
  if (cas.committed && Array.isArray(finalData?.rows) && finalData.rows.length > 0) {
    if (ctx) {
      runBg(ctx, sendGuildWeeklyRecapDiscordSrv(env, finalData));
    } else {
      await sendGuildWeeklyRecapDiscordSrv(env, finalData).catch(() => null);
    }
  }
  return finalData;
}

async function adjustGuildWeekLeaverSrv(env, gid, targetUid, pts, restore, curWeekKey, nowMs, ctx) {
  if (!isValidGuildIdSrv(gid) || !targetUid || !curWeekKey) return;
  const cleanPts = Math.max(0, Math.floor(Number(pts) || 0));
  if (!restore && cleanPts <= 0) return;
  const base = guildBasePathSrv(gid);
  const cas = await rtdbCas(env, `${base}/week`, (cur) => {
    if (!cur || typeof cur !== 'object' || cur.key !== curWeekKey) return { __abort: true };
    const leftMap =
      cur.leftPtsByUid && typeof cur.leftPtsByUid === 'object' ? { ...cur.leftPtsByUid } : {};
    if (restore) {
      if (!(targetUid in leftMap)) return { __abort: true };
      delete leftMap[targetUid];
    } else {
      leftMap[targetUid] = cleanPts;
    }
    const { rankPts } = computeGuildRankPtsSrv(cur.points, leftMap);
    return {
      __value: { ...cur, leftPtsByUid: leftMap, updatedAt: nowMs },
      __result: { points: Math.max(0, Math.floor(Number(cur.points) || 0)), rankPts },
    };
  }).catch(() => ({ committed: false, result: null }));

  if (cas.committed && cas.result) {
    syncGuildDirectoryEntryBg(
      env,
      gid,
      {
        weekKey: curWeekKey,
        weekPts: cas.result.points,
        rankPts: cas.result.rankPts,
        updatedAt: nowMs,
      },
      ctx,
      true,
    );
  }
}

function setBoundedMap(map, key, val, maxSize = GUILD_RAM_MAP_MAX) {
  if (map.size >= maxSize && !map.has(key)) {
    const firstKey = map.keys().next().value;
    if (firstKey !== undefined) map.delete(firstKey);
  }
  map.set(key, val);
}

function isValidGuildIdSrv(gid) {
  return typeof gid === 'string' && /^(main|g_[a-z0-9_]{4,40})$/.test(gid);
}

function guildBasePathSrv(gid) {
  return gid === 'main' ? 'guild/main' : `guild/guilds/${gid}`;
}

function guildPubCacheKeySrv(gid) {
  return `guild_pub_v4_${gid}`;
}

const GUILD_DISBAND_MIN_SRV = 1000;
const GUILD_BAD_WORDS_ACCENTED_SRV = [
  'lồn', 'buồi', 'cặc', 'địt', 'đéo', 'đụ', 'đĩ', 'đỉ',
];
const GUILD_BAD_WORDS_SRV = [
  'ditme', 'duma', 'dmm', 'dm', 'dcm', 'dcmm', 'dkm', 'cuccut', 'vkl', 'vcl', 'vl', 'clm', 'clgt', 'cc', 'cl',
  'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'cunt', 'nigger', 'faggot', 'dick', 'pussy', 'whore', 'slut', 'porn', 'sex', 'xxx',
];
const GUILD_BAD_PHRASES_COMPACT_SRV = [
  'ditme', 'duma', 'cailon', 'concac', 'caibuoi', 'concu', 'matlon', 'nhulon',
  'fuck', 'bitch', 'asshole', 'nigger', 'faggot',
];

function stripVietnameseDiacriticsSrv(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function hasGuildBadWordSrv(raw) {
  const nfc = String(raw || '').normalize('NFC').toLowerCase();
  if (!nfc.trim()) return false;
  const accentedTokens = nfc.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  for (const tk of accentedTokens) {
    if (GUILD_BAD_WORDS_ACCENTED_SRV.includes(tk)) return true;
  }
  const plain = stripVietnameseDiacriticsSrv(nfc).toLowerCase();
  const tokens = plain.split(/[^a-z0-9]+/).filter(Boolean);
  for (const tk of tokens) {
    if (GUILD_BAD_WORDS_SRV.includes(tk)) return true;
  }
  const compact = tokens.join('');
  for (const w of GUILD_BAD_PHRASES_COMPACT_SRV) {
    if (compact.includes(w)) return true;
  }
  return false;
}

function isValidGuildNameCharsSrv(name) {
  return /^[\p{L}\p{N}][\p{L}\p{N} ]*$/u.test(String(name || ''));
}

function normalizeGuildNameSrv(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, GUILD_NAME_MAX_SRV);
}

function normalizeGuildTagSrv(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, GUILD_TAG_MAX_SRV);
}

function getGuildVnDayKey(nowMs = Date.now()) {
  return new Date(nowMs + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function getGuildVnWeekKey(nowMs = Date.now()) {
  const d = new Date(nowMs + 7 * 3600 * 1000);
  const utcDay = d.getUTCDay() || 7;
  const thu = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 4 - utcDay));
  const yearStart = new Date(Date.UTC(thu.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((thu.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${thu.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getGuildVnWeekStartMsSrv(nowMs = Date.now()) {
  const d = new Date(nowMs + 7 * 3600 * 1000);
  const utcDay = d.getUTCDay() || 7;
  const startOfTodayVnUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const mondayVnUtc = startOfTodayVnUtc - (utcDay - 1) * 86400000;
  return mondayVnUtc - 7 * 3600 * 1000;
}

function getGuildWeekStartMsFromKeySrv(weekKey) {
  const m = String(weekKey || '').match(/^(\d{4})-W(\d{2})$/);
  if (!m) return 0;
  const year = Number(m[1]);
  const week = Number(m[2]);
  if (!Number.isFinite(year) || !Number.isFinite(week) || week < 1 || week > 53) return 0;
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const week1MondayUtc = Date.UTC(year, 0, 4 - (jan4Day - 1));
  return week1MondayUtc + (week - 1) * 7 * 86400000 - 7 * 3600 * 1000;
}

function isNearSundayVnCutoffSrv(nowMs) {
  const d = new Date(nowMs + 7 * 3600 * 1000);
  return d.getUTCDay() === 0 && d.getUTCHours() === 23 && d.getUTCMinutes() >= 50;
}

function updateGuildWeekPeakSizeBg(env, gid, memberCount, curWeekKey, nowMs, ctx) {
  if (!isValidGuildIdSrv(gid) || !curWeekKey) return;
  const targetEff = getGuildEffectiveSizeSrv(memberCount);
  const base = guildBasePathSrv(gid);
  runBg(
    ctx,
    rtdbCas(env, `${base}/week`, (cur) => {
      if (!cur || typeof cur !== 'object' || cur.key !== curWeekKey) return { __abort: true };
      const curEff = getGuildEffectiveSizeSrv(cur.size || 15);
      if (targetEff <= curEff) return { __abort: true };
      return { __value: { ...cur, size: targetEff, updatedAt: nowMs } };
    }).catch(() => null),
  );
}

function sanitizeGuildOpIdSrv(raw) {
  const s = String(raw || '').trim();
  return /^[a-zA-Z0-9_-]{6,64}$/.test(s) ? s : '';
}

function appendGuildUnclaimedGrantSrv(existing, entry, nowMs) {
  const cutoff = nowMs - 14 * 86400000;
  const list = Array.isArray(existing)
    ? existing.filter((g) => g && typeof g === 'object' && typeof g.id === 'string' && Number(g.at) > cutoff)
    : [];
  if (entry && entry.id && !list.some((g) => g.id === entry.id)) {
    list.push(entry);
  }
  return list.slice(-8);
}

function formatGuildRemainSrv(ms) {
  const clean = Math.max(0, Math.floor(Number(ms) || 0));
  const hours = Math.floor(clean / 3600000);
  const mins = Math.ceil((clean % 3600000) / 60000);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remH = hours % 24;
    return remH > 0 ? `${days} ngày ${remH} giờ` : `${days} ngày`;
  }
  if (hours > 0) return mins > 0 ? `${hours} giờ ${mins} phút` : `${hours} giờ`;
  return `${Math.max(1, mins)} phút`;
}

function getGuildEffectiveSizeSrv(count) {
  return Math.max(15, Math.min(65, Math.floor(Number(count) || 0)));
}

function computeGuildLevelSrv(xp) {
  const cleanXp = Math.max(0, Math.floor(Number(xp) || 0));
  let best = GUILD_LEVELS_SRV[0];
  for (const def of GUILD_LEVELS_SRV) {
    if (cleanXp >= def.xpReq) best = def;
    else break;
  }
  return best;
}

function getGuildNextLevelXpSrv(level) {
  const idx = GUILD_LEVELS_SRV.findIndex((x) => x.level === level);
  if (idx >= 0 && idx + 1 < GUILD_LEVELS_SRV.length) return GUILD_LEVELS_SRV[idx + 1].xpReq;
  return null;
}

function getGuildChestTargetSrv(chestIdx, effSize) {
  const def = GUILD_CHESTS_SRV[chestIdx];
  if (!def) return 0;
  const sz = getGuildEffectiveSizeSrv(effSize);
  return Math.round((def.baseTarget * sz) / 20);
}

function getGuildCoopRewardPtsSrv(effSize) {
  const sz = getGuildEffectiveSizeSrv(effSize);
  return Math.round(((4000 * sz) / 20) / 10) * 10;
}

function getGuildHighestChestIdxSrv(weekPoints, effSize) {
  const pts = Math.max(0, Math.floor(Number(weekPoints) || 0));
  const sz = getGuildEffectiveSizeSrv(effSize);
  let best = -1;
  for (let i = 0; i < GUILD_CHESTS_SRV.length; i++) {
    if (pts >= getGuildChestTargetSrv(i, sz)) best = i;
  }
  return best;
}

function evaluateGuildBuffEligibilitySrv(
  joinedAt,
  prevWeekPts,
  _currentWeekPts,
  nowMs,
  isAdmin,
  buffBlockedWeekKey = '',
  buffJoinedAt = 0,
) {
  if (isAdmin) return { ok: true, reason: '' };
  const curWeekKey = getGuildVnWeekKey(nowMs);
  if (typeof buffBlockedWeekKey === 'string' && buffBlockedWeekKey === curWeekKey) {
    return { ok: false, reason: 'prev_week_pts' };
  }
  const jAt = Math.floor(Number(joinedAt) || 0);
  const bAt = Math.floor(Number(buffJoinedAt) || 0);
  const effectiveJoinedAt = bAt > 0 && (jAt <= 0 || bAt < jAt) ? bAt : jAt;
  const prevPts = Math.max(0, Math.floor(Number(prevWeekPts) || 0));
  if (effectiveJoinedAt <= 0) return { ok: true, reason: '' };
  const prevWeekStartMs = getGuildVnWeekStartMsSrv(nowMs - 7 * 86400000);
  if (effectiveJoinedAt > prevWeekStartMs) return { ok: true, reason: '' };
  if (prevPts >= GUILD_MIN_CHEST_PTS_SRV) {
    return { ok: true, reason: '' };
  }
  return { ok: false, reason: 'prev_week_pts' };
}

function buildPublicGuildBadgeSrv(meta, mem, nowMs) {
  if (!meta || !meta.tag) return null;
  const rt = normalizeRankTitleObjSrv(mem?.rankTitle, nowMs);
  return {
    gid: String(meta.id || ''),
    name: String(meta.name || '').slice(0, GUILD_NAME_MAX_SRV),
    tag: normalizeGuildTagSrv(meta.tag || ''),
    color: /^#[0-9a-fA-F]{6}$/.test(String(meta.color || '')) ? String(meta.color) : '#e11d48',
    icon: GUILD_VALID_ICONS_SRV.includes(meta.icon) ? meta.icon : 'watermelon',
    level: Math.max(1, Math.floor(Number(meta.level || computeGuildLevelSrv(meta.xp || 0).level) || 1)),
    equippedFrame: typeof mem?.equippedFrame === 'string' ? mem.equippedFrame : '',
    equippedBadge: typeof mem?.equippedBadge === 'string' ? mem.equippedBadge : '',
    equippedFlag: typeof mem?.equippedFlag === 'string' ? mem.equippedFlag : '',
    rankTitle: rt ? { ...rt, tag: rt.tag || normalizeGuildTagSrv(meta.tag || '') } : null,
  };
}

function sanitizePublicGuildBadgeSrv(raw, nowMs) {
  if (!raw || typeof raw !== 'object' || !raw.tag) return null;
  const rt = normalizeRankTitleObjSrv(raw.rankTitle, nowMs);
  const tag = normalizeGuildTagSrv(raw.tag || '');
  if (!tag) return null;
  return {
    gid: String(raw.gid || ''),
    name: String(raw.name || '').slice(0, GUILD_NAME_MAX_SRV),
    tag,
    color: /^#[0-9a-fA-F]{6}$/.test(String(raw.color || '')) ? String(raw.color) : '#e11d48',
    icon: GUILD_VALID_ICONS_SRV.includes(raw.icon) ? raw.icon : 'watermelon',
    level: Math.max(1, Math.floor(Number(raw.level) || 1)),
    equippedFrame: typeof raw.equippedFrame === 'string' ? raw.equippedFrame : '',
    equippedBadge: typeof raw.equippedBadge === 'string' ? raw.equippedBadge : '',
    equippedFlag: typeof raw.equippedFlag === 'string' ? raw.equippedFlag : '',
    rankTitle: rt ? { ...rt, tag: rt.tag || tag } : null,
  };
}

function toCompactLbGuildBadgeSrv(raw, nowMs) {
  const clean = sanitizePublicGuildBadgeSrv(raw, nowMs);
  if (!clean) return null;
  const out = {
    tag: clean.tag,
    color: clean.color,
    lv: clean.level,
  };
  if (clean.equippedFrame) out.fr = clean.equippedFrame;
  if (clean.equippedBadge) out.bd = clean.equippedBadge;
  if (clean.equippedFlag) out.fl = clean.equippedFlag;
  if (clean.rankTitle) {
    out.rt = {
      id: clean.rankTitle.id,
      name: clean.rankTitle.name,
      rank: clean.rankTitle.rank,
      isLead: clean.rankTitle.isLead,
      expiresAt: clean.rankTitle.expiresAt,
      tag: clean.tag,
    };
  }
  return out;
}

function syncUserPublicGuildBadgeBg(env, uid, badgeObj, ctx) {
  if (!uid) return;
  runBg(ctx, rtdbPatch(env, `guild/users/${uid}`, { publicBadge: badgeObj || null }).catch(() => null));
}

function fnv1a32Srv(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function generateGuildDailyTasksSrv(vnDayKey, uid, shopTier) {
  let s = fnv1a32Srv(`${vnDayKey}:${uid}`) || 1;
  const rng = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const pool = [...GUILD_DAILY_TASK_TEMPLATES_SRV];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const kinds = ['easy', 'easy', 'mid', 'mid', 'hard', 'elite'];
  const tierIdx = Math.max(0, Math.min(2, Math.floor(Number(shopTier) || 0)));
  return kinds.map((kind, index) => {
    const tpl = pool[index % pool.length];
    const raw = tpl.baseTargets[tierIdx] * GUILD_DAILY_TASK_MUL_SRV[kind];
    const step = tpl.roundStep || 1;
    let target = Math.max(1, Math.round(raw / step) * step);
    if (tpl.maxCap && target > tpl.maxCap) target = tpl.maxCap;
    return {
      index,
      bit: 1 << index,
      key: tpl.key,
      kind,
      target,
      pts: GUILD_DAILY_TASK_PTS_SRV[kind],
    };
  });
}

function extractGuildDailyMetricsFromStateSrv(state) {
  const day = Math.max(1, Math.floor(Number(state?.day) || 1));
  const totalServed = Math.max(0, Math.floor(Number(state?.totalServed) || 0));
  const level = Math.max(1, Math.floor(Number(state?.level) || 1));
  const todayObj = state?.today && typeof state.today === 'object' ? state.today : null;
  const todayDay = Math.max(1, Math.floor(Number(todayObj?.day) || day));
  const todaySatisfied = Math.max(0, Math.floor(Number(todayObj?.satisfied) || 0));
  const todayRevenue = Math.max(0, Math.round(Number(todayObj?.revenue) || 0));
  const hist = Array.isArray(state?.history) ? state.history : [];
  const histEntry = hist.find((h) => h && Math.floor(Number(h.day) || 0) === todayDay);
  const todayInHistory = Boolean(histEntry);
  const todayProfit = histEntry ? Math.max(0, Math.round(Number(histEntry.profit) || 0)) : 0;
  const historyGoodDayBase = Boolean(histEntry && Number(histEntry.profit) > 0);
  const tier = level >= 8 ? 2 : level >= 5 ? 1 : 0;
  return {
    day,
    totalServed,
    todayDay,
    todaySatisfied: histEntry ? Math.max(todaySatisfied, Math.floor(Number(histEntry.satisfied) || 0)) : todaySatisfied,
    todayRevenue: histEntry ? Math.max(todayRevenue, Math.round(Number(histEntry.revenue) || 0)) : todayRevenue,
    todayProfit,
    todayInHistory,
    historyGoodDayBase,
    tier,
  };
}

function shouldResetGuildDayTaskBaseSrv(base, state) {
  if (!base || !state) return false;
  const curDay = Math.max(1, Math.floor(Number(state.day) || 1));
  const curTotalServed = Math.max(0, Math.floor(Number(state.totalServed) || 0));
  const baseDay = Math.max(1, Math.floor(Number(base.day) || 1));
  const baseServed = Math.max(0, Math.floor(Number(base.totalServed) || 0));
  const baseTodayDay = Math.max(1, Math.floor(Number(base.todayDay) || baseDay));
  const curTodayDay = Math.max(1, Math.floor(Number(state?.today?.day) || curDay));
  if (curDay < baseDay) return true;
  if (curTotalServed < baseServed) return true;
  if (baseTodayDay > curTodayDay && curDay <= baseDay) return true;
  return false;
}

function computeGuildDailyMetricDeltasSrv(state, base) {
  if (!state || !base || shouldResetGuildDayTaskBaseSrv(base, state)) {
    return { served: 0, satisfied: 0, revenue: 0, profit: 0, days: 0, goodDays: 0 };
  }
  const curDay = Math.max(1, Math.floor(Number(state.day) || 1));
  const curTotalServed = Math.max(0, Math.floor(Number(state.totalServed) || 0));
  const baseDay = Math.max(1, Math.floor(Number(base.day) || 1));
  const baseTodayDay = Math.max(1, Math.floor(Number(base.todayDay) || baseDay));

  const days = Math.max(0, curDay - baseDay);
  const served = Math.max(0, curTotalServed - Math.max(0, Math.floor(Number(base.totalServed) || 0)));

  let satisfied = 0;
  let revenue = 0;
  let profit = 0;
  let goodDays = 0;

  const hist = Array.isArray(state.history) ? state.history : [];
  const seenDays = new Set();
  for (const h of hist) {
    if (!h || typeof h !== 'object') continue;
    const hDay = Math.floor(Number(h.day) || 0);
    if (hDay < baseTodayDay || seenDays.has(hDay)) continue;
    seenDays.add(hDay);
    const hSat = Math.max(0, Math.floor(Number(h.satisfied) || 0));
    const hRev = Math.max(0, Math.round(Number(h.revenue) || 0));
    const hProf = Math.max(0, Math.round(Number(h.profit) || 0));
    if (hDay === baseTodayDay) {
      satisfied += Math.max(0, hSat - Math.max(0, Math.floor(Number(base.todaySatisfied) || 0)));
      revenue += Math.max(0, hRev - Math.max(0, Math.round(Number(base.todayRevenue) || 0)));
      profit += Math.max(0, hProf - Math.max(0, Math.round(Number(base.todayProfit) || 0)));
      if (!base.historyGoodDayBase && Number(h.profit) > 0) goodDays += 1;
    } else {
      satisfied += hSat;
      revenue += hRev;
      profit += hProf;
      if (Number(h.profit) > 0) goodDays += 1;
    }
  }

  const todayObj = state.today && typeof state.today === 'object' ? state.today : null;
  if (todayObj) {
    const tDay = Math.max(1, Math.floor(Number(todayObj.day) || curDay));
    if (tDay >= baseTodayDay && !seenDays.has(tDay)) {
      const tSat = Math.max(0, Math.floor(Number(todayObj.satisfied) || 0));
      const tRev = Math.max(0, Math.round(Number(todayObj.revenue) || 0));
      if (tDay === baseTodayDay) {
        satisfied += Math.max(0, tSat - Math.max(0, Math.floor(Number(base.todaySatisfied) || 0)));
        revenue += Math.max(0, tRev - Math.max(0, Math.round(Number(base.todayRevenue) || 0)));
      } else {
        satisfied += tSat;
        revenue += tRev;
      }
    }
  }
  return { served, satisfied, revenue, profit, days, goodDays };
}

function normalizePerksJobsSrv(perks) {
  if (!perks || typeof perks !== 'object') return [];
  if (Array.isArray(perks.jobs)) {
    return perks.jobs.filter((j) => j && typeof j === 'object' && typeof j.perk === 'string');
  }
  if (perks.job && typeof perks.job === 'object' && typeof perks.job.perk === 'string') {
    return [perks.job];
  }
  return [];
}

function buildPersistentGuildUserRecordSrv(mem, leaveLockUntil, nowMs, leftFromGid = '') {
  const activeTitle = normalizeRankTitleObjSrv(mem.rankTitle, nowMs);
  const ownedTitles = pruneOwnedRankTitlesSrv(mem.ownedRankTitles, nowMs);
  const memJoinedAt = Math.max(0, Math.floor(Number(mem.joinedAt) || 0));
  const memBuffJoinedAt = Math.max(0, Math.floor(Number(mem.buffJoinedAt) || 0));
  const preservedBuffJoinedAt =
    memBuffJoinedAt > 0 && (memJoinedAt <= 0 || memBuffJoinedAt < memJoinedAt)
      ? memBuffJoinedAt
      : memJoinedAt || nowMs;
  const curWeekKey = getGuildVnWeekKey(nowMs);
  const wasBlockedNow = !evaluateGuildBuffEligibilitySrv(
    memJoinedAt,
    mem.prevWeekPts,
    mem.weekPts,
    nowMs,
    false,
    mem.buffBlockedWeekKey,
    preservedBuffJoinedAt,
  ).ok;
  return {
    guildId: '',
    publicBadge: null,
    leaveLockUntil: Math.max(0, Math.floor(Number(leaveLockUntil) || 0)),
    coins: Math.max(0, Math.floor(Number(mem.coins) || 0)),
    ownedShop: Array.isArray(mem.ownedShop) ? mem.ownedShop.filter((x) => typeof x === 'string') : [],
    equippedBadge: typeof mem.equippedBadge === 'string' ? mem.equippedBadge : '',
    equippedFrame: typeof mem.equippedFrame === 'string' ? mem.equippedFrame : '',
    equippedBubble: typeof mem.equippedBubble === 'string' ? mem.equippedBubble : '',
    equippedFlag: typeof mem.equippedFlag === 'string' ? mem.equippedFlag : '',
    introSeen: Boolean(mem.introSeen),
    rankTitle: activeTitle || null,
    ownedRankTitles: ownedTitles,
    totalFund: Math.max(0, Math.floor(Number(mem.totalFund) || 0)),
    totalFundGuildId: isValidGuildIdSrv(leftFromGid) ? leftFromGid : '',
    pendingClaims: mem.pendingClaims && typeof mem.pendingClaims === 'object' ? mem.pendingClaims : {},
    claimedWeeks: mem.claimedWeeks && typeof mem.claimedWeeks === 'object' ? mem.claimedWeeks : {},
    claimedChests: mem.claimedChests && typeof mem.claimedChests === 'object' ? mem.claimedChests : {},
    claimedRankWeeks: mem.claimedRankWeeks && typeof mem.claimedRankWeeks === 'object' ? mem.claimedRankWeeks : {},
    unclaimedGrants: appendGuildUnclaimedGrantSrv(mem.unclaimedGrants, null, nowMs),
    dayKey: typeof mem.dayKey === 'string' ? mem.dayKey : '',
    dayGameDays: Math.max(0, Math.floor(Number(mem.dayGameDays) || 0)),
    dayLikes: Math.max(0, Math.floor(Number(mem.dayLikes) || 0)),
    dayLikedUids: Array.isArray(mem.dayLikedUids) ? mem.dayLikedUids.slice(0, 40) : [],
    daySocialDone: Boolean(mem.daySocialDone),
    dayTaskBits: Math.max(0, Math.floor(Number(mem.dayTaskBits) || 0)),
    dayTaskBase: mem.dayTaskBase && typeof mem.dayTaskBase === 'object' ? mem.dayTaskBase : null,
    weekKey: typeof mem.weekKey === 'string' ? mem.weekKey : '',
    weekGuildId: isValidGuildIdSrv(mem.weekGuildId) ? mem.weekGuildId : leftFromGid || '',
    leftWeekKey: typeof mem.weekKey === 'string' ? mem.weekKey : curWeekKey,
    weekPts: Math.max(0, Math.floor(Number(mem.weekPts) || 0)),
    weekDonated: Math.max(0, Math.floor(Number(mem.weekDonated) || 0)),
    weekFund: Math.max(0, Math.floor(Number(mem.weekFund) || 0)),
    prevWeekKey: typeof mem.prevWeekKey === 'string' ? mem.prevWeekKey : '',
    prevWeekPts: Math.max(0, Math.floor(Number(mem.prevWeekPts) || 0)),
    buffJoinedAt: preservedBuffJoinedAt,
    buffBlockedWeekKey: wasBlockedNow ? curWeekKey : '',
    shopBuysWeekKey: typeof mem.shopBuysWeekKey === 'string' ? mem.shopBuysWeekKey : '',
    shopBuys: mem.shopBuys && typeof mem.shopBuys === 'object' ? mem.shopBuys : {},
    lastLeftAt: nowMs,
  };
}

function invalidateGuildPublicCache(gid, ctx) {
  if (!gid) return Promise.resolve(false);
  _guildPubRamMap.delete(gid);
  _guildAllMembersRamMap.delete(gid);
  const cache = getEdgeCacheObj();
  if (cache) {
    const req = new Request(`https://ttc-internal-cache.local/${encodeURIComponent(guildPubCacheKeySrv(gid))}`, {
      method: 'GET',
    });
    const p = cache.delete(req).catch(() => false);
    runBg(ctx, p);
    return p;
  }
  return Promise.resolve(false);
}

function invalidateGuildDirectoryCache(ctx) {
  _guildDirRamCache = { data: null, exp: 0 };
  const cache = getEdgeCacheObj();
  if (cache) {
    const req = new Request(`https://ttc-internal-cache.local/${encodeURIComponent(GUILD_DIR_CACHE_KEY)}`, {
      method: 'GET',
    });
    const p = cache.delete(req).catch(() => false);
    runBg(ctx, p);
    return p;
  }
  return Promise.resolve(false);
}

async function resolveUserGuildIdServer(env, uid, preloadedProf = undefined, ctx = null) {
  const prof = preloadedProf !== undefined ? preloadedProf : await rtdbGet(env, `guild/users/${uid}`).catch(() => null);
  if (prof && typeof prof === 'object' && typeof prof.guildId === 'string') {
    const gid = isValidGuildIdSrv(prof.guildId) ? prof.guildId : '';
    return { gid, prof };
  }
  // Tương thích ngược: kiểm tra 1 lần duy nhất xem tài khoản cũ có đang ở guild/main hay không
  const legacyMem = await rtdbGet(env, `guild/main/members/${uid}`).catch(() => null);
  if (legacyMem && typeof legacyMem === 'object') {
    runBg(ctx, rtdbPatch(env, `guild/users/${uid}`, { guildId: 'main' }).catch(() => null));
    return { gid: 'main', prof: { ...(prof && typeof prof === 'object' ? prof : {}), guildId: 'main' } };
  }
  return { gid: '', prof: prof && typeof prof === 'object' ? prof : {} };
}

function normalizeDirectoryItemSrv(gid, raw, curWeekKey) {
  if (!raw || typeof raw !== 'object' || !raw.name) return null;
  const xp = Math.max(0, Math.floor(Number(raw.xp) || 0));
  const lvDef = computeGuildLevelSrv(xp);
  const members = Math.max(0, Math.floor(Number(raw.members) || 0));
  const slots = lvDef.maxMembers;
  const weekPts = raw.weekKey === curWeekKey ? Math.max(0, Math.floor(Number(raw.weekPts) || 0)) : 0;
  const rankPts = raw.weekKey === curWeekKey ? Math.max(0, Math.floor(Number(raw.rankPts ?? raw.weekPts) || 0)) : 0;
  return {
    id: String(gid),
    name: String(raw.name || '').slice(0, GUILD_NAME_MAX_SRV),
    tag: String(raw.tag || '').slice(0, GUILD_TAG_MAX_SRV),
    icon: GUILD_VALID_ICONS_SRV.includes(raw.icon) ? raw.icon : 'fruit',
    color: /^#[0-9a-fA-F]{6}$/.test(String(raw.color || '')) ? String(raw.color) : '#e11d48',
    desc: String(raw.desc || '').slice(0, GUILD_DESC_MAX_SRV),
    mode: raw.mode === 'apply' ? 'apply' : 'open',
    level: lvDef.level,
    xp,
    members,
    slots,
    full: members >= slots,
    weekPts,
    rankPts,
    createdAt: Math.max(0, Math.floor(Number(raw.createdAt) || 0)),
    activeAt: Math.max(0, Math.floor(Number(raw.activeAt || raw.updatedAt) || 0)),
  };
}

async function readGuildDirectoryServer(env, ctx, forceFresh = false) {
  const nowMs = Date.now();
  const curWeekKey = getGuildVnWeekKey(nowMs);
  if (!forceFresh && _guildDirRamCache.data && _guildDirRamCache.exp > nowMs) {
    return _guildDirRamCache.data;
  }
  if (!forceFresh) {
    const edgeHit = await edgeCacheGet(GUILD_DIR_CACHE_KEY);
    if (edgeHit && Array.isArray(edgeHit.list) && edgeHit.weekKey === curWeekKey) {
      _guildDirRamCache = { data: edgeHit.list, exp: nowMs + 45000 };
      return edgeHit.list;
    }
  }

  const rawDir = await rtdbGet(env, 'guild/directory').catch(() => null);
  const list = [];
  let hasMainInDir = false;
  if (rawDir && typeof rawDir === 'object') {
    for (const [gid, val] of Object.entries(rawDir)) {
      if (!isValidGuildIdSrv(gid)) continue;
      if (gid === 'main') hasMainInDir = true;
      const item = normalizeDirectoryItemSrv(gid, val, curWeekKey);
      if (item && item.members > 0) list.push(item);
    }
  }

  // Nếu trước đây có hội guild/main cũ mà chưa lên guild/directory -> tự động đồng bộ 1 lần
  if (!hasMainInDir) {
    const [legacyMeta, legacyWeek, legacyMembers] = await Promise.all([
      rtdbGet(env, 'guild/main/meta').catch(() => null),
      rtdbGet(env, 'guild/main/week').catch(() => null),
      rtdbGet(env, 'guild/main/members', 'shallow=true').catch(() => null),
    ]);
    if (legacyMeta && typeof legacyMeta === 'object' && legacyMeta.name) {
      const mCount = legacyMembers && typeof legacyMembers === 'object' ? Object.keys(legacyMembers).length : 0;
      if (mCount > 0) {
        const lvDef = computeGuildLevelSrv(legacyMeta.xp || 0);
        const dirEntry = {
          id: 'main',
          name: normalizeGuildNameSrv(legacyMeta.name),
          tag: normalizeGuildTagSrv(legacyMeta.tag || 'TTC'),
          icon: GUILD_VALID_ICONS_SRV.includes(legacyMeta.icon) ? legacyMeta.icon : 'fruit',
          color: /^#[0-9a-fA-F]{6}$/.test(String(legacyMeta.color || '')) ? String(legacyMeta.color) : '#e11d48',
          desc: String(legacyMeta.desc || '').slice(0, GUILD_DESC_MAX_SRV),
          mode: legacyMeta.mode === 'apply' ? 'apply' : 'open',
          xp: Math.max(0, Math.floor(Number(legacyMeta.xp) || 0)),
          level: lvDef.level,
          members: mCount,
          slots: lvDef.maxMembers,
          weekKey: legacyWeek?.key || curWeekKey,
          weekPts: legacyWeek?.key === curWeekKey ? Math.max(0, Math.floor(Number(legacyWeek.points) || 0)) : 0,
          rankPts:
            legacyWeek?.key === curWeekKey
              ? computeGuildRankPtsSrv(legacyWeek.points, legacyWeek.leftPtsByUid).rankPts
              : 0,
          leaderUid: String(legacyMeta.leaderUid || ''),
          createdAt: Math.max(0, Math.floor(Number(legacyMeta.createdAt) || nowMs)),
          activeAt: Math.max(0, Math.floor(Number(legacyMeta.updatedAt) || nowMs)),
          updatedAt: nowMs,
        };
        const normItem = normalizeDirectoryItemSrv('main', dirEntry, curWeekKey);
        if (normItem) list.push(normItem);
        const migTasks = [rtdbPut(env, 'guild/directory/main', dirEntry).catch(() => null)];
        if (dirEntry.tag) {
          migTasks.push(
            rtdbCas(env, `guild/tags/${dirEntry.tag}`, (cur) => (cur ? { __abort: true } : { __value: 'main' })).catch(() => null),
          );
        }
        runBg(ctx, Promise.all(migTasks));
      }
    }
  }

  _guildDirRamCache = { data: list, exp: nowMs + 45000 };
  edgeCachePut(GUILD_DIR_CACHE_KEY, { weekKey: curWeekKey, list }, 90, ctx);
  return list;
}

function syncGuildDirectoryEntryBg(env, gid, patch, ctx, invalidateDir = false) {
  if (!isValidGuildIdSrv(gid)) return;
  runBg(ctx, rtdbPatch(env, `guild/directory/${gid}`, patch).catch(() => null));
  if (invalidateDir) invalidateGuildDirectoryCache(ctx);
}

function pruneGuildWeekMapSrv(record, keepCount = GUILD_MEMBER_WEEKS_KEEP_SRV) {
  if (!record || typeof record !== 'object') return { cleaned: {}, pruned: false };
  const maxKeep = Math.max(1, Math.floor(Number(keepCount) || 1));
  const entries = Object.entries(record).filter(([k, v]) => Boolean(v) && /^\d{4}-W\d{2}$/.test(k));
  const invalidCount = Object.keys(record).length - entries.length;
  if (entries.length <= maxKeep) {
    const cleaned = {};
    for (const [k, v] of entries) cleaned[k] = v;
    return { cleaned, pruned: invalidCount > 0 };
  }
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const kept = entries.slice(-maxKeep);
  const cleaned = {};
  for (const [k, v] of kept) cleaned[k] = v;
  return { cleaned, pruned: true };
}

function touchGuildMemberSeenBg(env, gid, uid, nowMs, ctx) {
  if (!gid || !uid) return;
  const key = `${gid}:${uid}`;
  const last = _guildSeenTouchMap.get(key) || 0;
  if (last > 0 && nowMs - last < GUILD_SEEN_TOUCH_MS_SRV) return;
  if (_guildSeenTouchMap.size > 1200) _guildSeenTouchMap.clear();
  _guildSeenTouchMap.set(key, nowMs);
  runBg(ctx, rtdbPatch(env, `${guildBasePathSrv(gid)}/members/${uid}`, { seenAt: nowMs }).catch(() => null));
}

async function appendGuildFeedServer(env, gid, channel, entry, ctx) {
  const isNews = channel === 'news';
  const base = guildBasePathSrv(gid);
  const path = `${base}/${isNews ? 'news' : 'chat'}`;
  const maxKeep = isNews ? GUILD_NEWS_KEEP_SRV : GUILD_CHAT_KEEP_SRV;
  const cas = await rtdbCas(env, path, (cur) => {
    const prev = cur && typeof cur === 'object' ? cur : {};
    const nextSeq = Math.max(0, Math.floor(Number(prev.seq) || 0)) + 1;
    const prevItems = Array.isArray(prev.items) ? prev.items.filter(Boolean) : [];
    const nextItem = { ...entry, id: nextSeq };
    const items = prevItems.concat([nextItem]).slice(-maxKeep);
    return {
      __value: { seq: nextSeq, items },
      __result: { item: nextItem, seq: nextSeq },
    };
  });
  if (isNews) _guildNewsRamMap.delete(gid);
  else _guildChatRamMap.delete(gid);
  if (cas.committed && cas.result?.seq) {
    const field = isNews ? 'lastNewsId' : 'lastChatId';
    runBg(ctx, rtdbPatch(env, `${base}/meta`, { [field]: cas.result.seq }).catch(() => null));
  }
  return cas.committed ? cas.result.item : null;
}

function normalizeMemberRecordSrv(uid, raw, nowMs, currentGid = '') {
  if (!raw || typeof raw !== 'object') return null;
  const dayKey = getGuildVnDayKey(nowMs);
  const weekKey = getGuildVnWeekKey(nowMs);
  const expectedPrevWeekKey = getGuildVnWeekKey(nowMs - 7 * 86400000);
  const sameDay = raw.dayKey === dayKey;
  const sameWeek = raw.weekKey === weekKey;
  const rawPending =
    raw.pendingClaims && typeof raw.pendingClaims === 'object' ? { ...raw.pendingClaims } : {};
  const rawClaimed =
    raw.claimedWeeks && typeof raw.claimedWeeks === 'object' ? { ...raw.claimedWeeks } : {};
  const rawClaimedRank =
    raw.claimedRankWeeks && typeof raw.claimedRankWeeks === 'object' ? { ...raw.claimedRankWeeks } : {};

  let prevWeekKey = typeof raw.prevWeekKey === 'string' ? raw.prevWeekKey : '';
  let prevWeekPts = Math.max(0, Math.floor(Number(raw.prevWeekPts) || 0));

  if (!sameWeek) {
    if (raw.weekKey === expectedPrevWeekKey) {
      prevWeekKey = expectedPrevWeekKey;
      prevWeekPts = Math.max(0, Math.floor(Number(raw.weekPts) || 0));
    } else if (raw.weekKey && prevWeekKey !== expectedPrevWeekKey) {
      prevWeekKey = expectedPrevWeekKey;
      prevWeekPts = 0;
    }
    if (raw.weekKey && Number(raw.weekPts || 0) >= GUILD_MIN_CHEST_PTS_SRV) {
      if (!rawClaimed[raw.weekKey] && !rawPending[raw.weekKey]) {
        const prevGid = isValidGuildIdSrv(raw.weekGuildId) ? raw.weekGuildId : currentGid;
        const wasOutAtRollover = typeof raw.leftWeekKey === 'string' && raw.leftWeekKey === raw.weekKey;
        rawPending[raw.weekKey] = {
          pts: Math.floor(Number(raw.weekPts) || 0),
          ...(prevGid ? { guildId: prevGid } : {}),
          role: raw.role === 'leader' || raw.role === 'vice' ? raw.role : 'member',
          stayedInGuild: Boolean(currentGid && prevGid === currentGid && !wasOutAtRollover),
          at: nowMs,
        };
      }
    }
  } else if (prevWeekKey && prevWeekKey !== expectedPrevWeekKey) {
    prevWeekKey = expectedPrevWeekKey;
    prevWeekPts = 0;
  }

  const rawClaimedChests =
    raw.claimedChests && typeof raw.claimedChests === 'object' ? { ...raw.claimedChests } : {};
  const { cleaned: pendingClaims, pruned: prunedPend } = pruneGuildWeekMapSrv(rawPending, GUILD_MEMBER_WEEKS_KEEP_SRV);
  const { cleaned: claimedWeeks, pruned: prunedClaim } = pruneGuildWeekMapSrv(rawClaimed, GUILD_MEMBER_WEEKS_KEEP_SRV);
  const { cleaned: claimedChests, pruned: prunedClaimChests } = pruneGuildWeekMapSrv(rawClaimedChests, GUILD_MEMBER_WEEKS_KEEP_SRV);
  const { cleaned: claimedRankWeeks, pruned: prunedClaimRank } = pruneGuildWeekMapSrv(rawClaimedRank, GUILD_MEMBER_WEEKS_KEEP_SRV);

  const normalizedWeekGuildId = sameWeek
    ? isValidGuildIdSrv(raw.weekGuildId)
      ? raw.weekGuildId
      : currentGid
    : currentGid;
  const weekPtsLocked = Boolean(
    sameWeek && currentGid && isValidGuildIdSrv(normalizedWeekGuildId) && normalizedWeekGuildId !== currentGid,
  );
  const activeRankTitle = normalizeRankTitleObjSrv(raw.rankTitle, nowMs);
  const ownedRankTitles = pruneOwnedRankTitlesSrv(raw.ownedRankTitles, nowMs);
  const joinedAtVal = Math.max(0, Math.floor(Number(raw.joinedAt) || nowMs));
  const rawBuffJoinedAt = Math.max(0, Math.floor(Number(raw.buffJoinedAt) || 0));
  const lastLeftAtVal = Math.max(0, Math.floor(Number(raw.lastLeftAt) || 0));
  const isReturningFromRecentGuild = lastLeftAtVal > 0 && nowMs - lastLeftAtVal < 30 * 86400000;
  // Giữ mốc buffJoinedAt chống lách phạt 150 điểm bằng cách thoát rồi vào lại Hội;
  // chỉ cho ân hạn nếu người chơi thật sự đạt >=150 điểm tuần trước và đổi sang Hội khác giữa tuần (bị weekPtsLocked).
  let buffJoinedAt = joinedAtVal;
  if (rawBuffJoinedAt > 0 && rawBuffJoinedAt < joinedAtVal) {
    if (lastLeftAtVal > 0) {
      if (isReturningFromRecentGuild) {
        const honestMidWeekSwitch = weekPtsLocked && prevWeekPts >= GUILD_MIN_CHEST_PTS_SRV;
        buffJoinedAt = honestMidWeekSwitch ? joinedAtVal : rawBuffJoinedAt;
      }
    } else {
      buffJoinedAt = rawBuffJoinedAt;
    }
  }
  const buffBlockedWeekKey =
    typeof raw.buffBlockedWeekKey === 'string' && raw.buffBlockedWeekKey === weekKey ? weekKey : '';

  return {
    uid: String(uid),
    shop: String(raw.shop || 'Tiệm Trái Cây').slice(0, 40),
    level: Math.max(1, Math.floor(Number(raw.level) || 1)),
    role: raw.role === 'leader' || raw.role === 'vice' ? raw.role : 'member',
    joinedAt: joinedAtVal,
    buffJoinedAt,
    buffBlockedWeekKey,
    seenAt: Math.max(0, Math.floor(Number(raw.seenAt) || nowMs)),
    dayKey,
    dayGameDays: sameDay ? Math.max(0, Math.floor(Number(raw.dayGameDays) || 0)) : 0,
    dayLikes: sameDay ? Math.max(0, Math.floor(Number(raw.dayLikes) || 0)) : 0,
    dayLikedUids: sameDay && Array.isArray(raw.dayLikedUids) ? raw.dayLikedUids.slice(0, 40) : [],
    daySocialDone: sameDay ? Boolean(raw.daySocialDone) : false,
    dayTaskBits: sameDay ? Math.max(0, Math.floor(Number(raw.dayTaskBits) || 0)) : 0,
    dayTaskBase: sameDay && raw.dayTaskBase && typeof raw.dayTaskBase === 'object' ? raw.dayTaskBase : null,
    weekKey,
    weekGuildId: normalizedWeekGuildId,
    leftWeekKey: '',
    weekPtsLocked,
    weekPts: sameWeek ? Math.max(0, Math.floor(Number(raw.weekPts) || 0)) : 0,
    weekDonated: sameWeek ? Math.max(0, Math.floor(Number(raw.weekDonated) || 0)) : 0,
    weekFund: sameWeek ? Math.max(0, Math.floor(Number(raw.weekFund) || 0)) : 0,
    prevWeekKey,
    prevWeekPts,
    totalFund: Math.max(0, Math.floor(Number(raw.totalFund) || 0)),
    coins: Math.max(0, Math.floor(Number(raw.coins) || 0)),
    ownedShop: Array.isArray(raw.ownedShop) ? raw.ownedShop.filter((x) => typeof x === 'string') : [],
    equippedBadge: typeof raw.equippedBadge === 'string' ? raw.equippedBadge : '',
    equippedFrame: typeof raw.equippedFrame === 'string' ? raw.equippedFrame : '',
    equippedBubble: typeof raw.equippedBubble === 'string' ? raw.equippedBubble : '',
    equippedFlag: typeof raw.equippedFlag === 'string' ? raw.equippedFlag : '',
    introSeen: Boolean(raw.introSeen),
    rankTitle: activeRankTitle || null,
    ownedRankTitles,
    shopBuysWeekKey: weekKey,
    shopBuys:
      raw.shopBuysWeekKey === weekKey && raw.shopBuys && typeof raw.shopBuys === 'object'
        ? { ...raw.shopBuys }
        : {},
    pendingClaims,
    claimedWeeks,
    claimedChests,
    claimedRankWeeks,
    unclaimedGrants: appendGuildUnclaimedGrantSrv(raw.unclaimedGrants, null, nowMs),
    lastOpIds: Array.isArray(raw.lastOpIds) ? raw.lastOpIds.filter((x) => typeof x === 'string').slice(-6) : [],
    needsPersist: !sameWeek || !sameDay || prunedPend || prunedClaim || prunedClaimChests || prunedClaimRank,
  };
}

async function ensureGuildRolloverAndJobsServer(env, gid, meta, week, perks, memberCount, nowMs, ctx) {
  const base = guildBasePathSrv(gid);
  let nextWeek = week && typeof week === 'object' ? { ...week } : null;
  let nextPerks = perks && typeof perks === 'object' ? { ...perks } : null;
  let changed = false;
  let archivedWeek = null;
  const curWeekKey = getGuildVnWeekKey(nowMs);

  // 1. Khởi tạo hoặc chuyển tuần mới tự động (lưu lịch sử tuần cũ để thành viên nhận rương)
  if (!nextWeek || !nextWeek.key) {
    nextWeek = {
      key: curWeekKey,
      points: 0,
      leftPtsByUid: {},
      size: getGuildEffectiveSizeSrv(memberCount),
      eligibleCount: 0,
      progress: { served: 0, satisfied: 0, daily: 0, days: 0 },
      coopMask: 0,
      updatedAt: nowMs,
    };
    await rtdbPut(env, `${base}/week`, nextWeek).catch(() => null);
    changed = true;
  } else if (nextWeek.key !== curWeekKey) {
    const oldKey = String(nextWeek.key);
    const freshWeek = {
      key: curWeekKey,
      points: 0,
      leftPtsByUid: {},
      size: getGuildEffectiveSizeSrv(memberCount),
      eligibleCount: 0,
      progress: { served: 0, satisfied: 0, daily: 0, days: 0 },
      coopMask: 0,
      updatedAt: nowMs,
    };
    const weekCas = await rtdbCas(env, `${base}/week`, (cur) => {
      if (!cur || typeof cur !== 'object' || String(cur.key || '') !== oldKey) {
        return { __abort: true, result: { current: cur || null } };
      }
      return { __value: freshWeek, __result: { oldWeek: cur } };
    }).catch(() => ({ committed: false, result: null }));

    if (weekCas.committed) {
      const oldW = weekCas.result?.oldWeek || nextWeek;
      const oldSize = getGuildEffectiveSizeSrv(Math.max(Number(oldW.size) || 0, memberCount));
      const oldPts = Math.max(0, Math.floor(Number(oldW.points) || 0));
      const oldRankInfo = computeGuildRankPtsSrv(oldPts, oldW.leftPtsByUid);
      const chestIdx = getGuildHighestChestIdxSrv(oldPts, oldSize);
      const archived = {
        key: oldKey,
        points: oldPts,
        rankPts: oldRankInfo.rankPts,
        size: oldSize,
        chestIdx,
        guildName: String(meta?.name || '').slice(0, GUILD_NAME_MAX_SRV),
        guildTag: normalizeGuildTagSrv(meta?.tag || ''),
        guildColor: /^#[0-9a-fA-F]{6}$/.test(String(meta?.color || '')) ? String(meta.color) : '#e11d48',
        finalizedAt: nowMs,
      };
      const histCas = await rtdbCas(env, `${base}/history/${oldKey}`, (curHist) => {
        if (curHist && typeof curHist === 'object') return { __abort: true };
        return { __value: archived };
      }).catch(() => ({ committed: false }));
      syncGuildDirectoryEntryBg(
        env,
        gid,
        {
          weekKey: curWeekKey,
          weekPts: 0,
          rankPts: 0,
          ...(meta?.createdAt ? { createdAt: Math.floor(Number(meta.createdAt)) } : {}),
          updatedAt: nowMs,
        },
        ctx,
        true,
      );
      if (histCas.committed) {
        const chestName = chestIdx >= 0 ? GUILD_CHESTS_SRV[chestIdx].name : 'chưa đạt rương';
        runBg(
          ctx,
          appendGuildFeedServer(
            env,
            gid,
            'news',
            {
              kind: 'sys',
              text: `📦 Tổng kết tuần ${oldKey}: Hội đạt ${oldPts.toLocaleString('vi-VN')} điểm (${chestName}). Thành viên đủ ${GUILD_MIN_CHEST_PTS_SRV} điểm vào tab Tuần để mở quà nhé!`,
              at: nowMs,
            },
            ctx,
          ).catch(() => null),
        );
      }
      nextWeek = freshWeek;
      changed = true;
      archivedWeek = { key: oldKey, data: archived };
    } else if (weekCas.result?.current && weekCas.result.current.key === curWeekKey) {
      nextWeek = weekCas.result.current;
    }
  }

  // 2. Tự hoàn tất công trình Phúc lợi khi hết giờ xây dựng
  const clearedPerkIds = [];
  if (!nextPerks || typeof nextPerks !== 'object') {
    nextPerks = { fund: 0, owned: {}, jobs: [], job: null, gold: null, ledger: [] };
    await rtdbPut(env, `${base}/perks`, nextPerks).catch(() => null);
    changed = true;
  } else {
    const jobs = normalizePerksJobsSrv(nextPerks);
    const doneJobs = jobs.filter((j) => Number(j.endsAt) > 0 && nowMs >= Number(j.endsAt));
    if (doneJobs.length > 0) {
      const remainingJobs = jobs.filter((j) => !(Number(j.endsAt) > 0 && nowMs >= Number(j.endsAt)));
      const owned = { ...(nextPerks.owned || {}) };
      const levelDef = computeGuildLevelSrv(meta?.xp || 0);
      for (const doneJob of doneJobs) {
        const perkId = String(doneJob.perk || '');
        const perkDef = GUILD_PERKS_SRV[perkId];
        if (!perkDef) continue;
        const prevEntry = owned[perkId] && typeof owned[perkId] === 'object' ? owned[perkId] : { tier: 0, on: false };
        const nextTier = Math.min(perkDef.maxTier, Math.max(1, Math.floor(Number(doneJob.targetTier) || prevEntry.tier + 1)));
        if (perkDef.cmd) {
          owned[perkId] = { tier: nextTier, on: false };
        } else {
          const activePassiveCount = Object.entries(owned).filter(([k, x]) => !GUILD_PERKS_SRV[k]?.cmd && x && x.on).length;
          const prevSlotAt = Math.floor(Number(prevEntry.slotAt) || 0);
          const onSlotCooldown = !prevEntry.on && prevSlotAt > 0 && nowMs < prevSlotAt + GUILD_SLOT_COOLDOWN_MS_SRV;
          const autoOn = Boolean(prevEntry.on) || (!onSlotCooldown && activePassiveCount < levelDef.perkSlots);
          owned[perkId] = { tier: nextTier, on: autoOn, slotAt: autoOn ? 0 : prevSlotAt };
        }
        clearedPerkIds.push(perkId);
        runBg(
          ctx,
          appendGuildFeedServer(
            env,
            gid,
            'news',
            {
              kind: 'sys',
              text: `🎉 Phúc lợi "${perkDef.name}" đã hoàn tất nâng lên Bậc ${nextTier}!`,
              at: nowMs,
            },
            ctx,
          ).catch(() => null),
        );
      }
      nextPerks = { ...nextPerks, owned, jobs: remainingJobs, job: remainingJobs[0] || null };
      await rtdbPatch(env, `${base}/perks`, { owned, jobs: remainingJobs, job: remainingJobs[0] || null }).catch(() => null);
      changed = true;
    }
  }

  if (changed) invalidateGuildPublicCache(gid, ctx);
  return { week: nextWeek, perks: nextPerks, archivedWeek, clearedPerkIds };
}

async function readGuildPublicSnapshot(env, gid, ctx, forceFresh = false) {
  const nowMs = Date.now();
  if (!isValidGuildIdSrv(gid)) {
    return { exists: false, meta: null, week: null, perks: null, history: {}, topMembers: [], topContributors: [], memberCount: 0, builtAt: nowMs };
  }
  const curWkCheck = getGuildVnWeekKey(nowMs);
  const hasAnyJobDone = (perksObj) => {
    const jobs = normalizePerksJobsSrv(perksObj);
    return jobs.some((j) => Number(j.endsAt) > 0 && nowMs >= Number(j.endsAt));
  };
  const ramEntry = _guildPubRamMap.get(gid);
  if (!forceFresh && ramEntry && ramEntry.data && ramEntry.exp > nowMs) {
    const cached = ramEntry.data;
    if (!hasAnyJobDone(cached.perks) && !(cached.week?.key && cached.week.key !== curWkCheck)) {
      return cached;
    }
  }
  if (!forceFresh) {
    const edgeHit = await edgeCacheGet(guildPubCacheKeySrv(gid));
    if (edgeHit && typeof edgeHit === 'object') {
      if (!hasAnyJobDone(edgeHit.perks) && !(edgeHit.week?.key && edgeHit.week.key !== curWkCheck)) {
        setBoundedMap(_guildPubRamMap, gid, { data: edgeHit, exp: nowMs + 30000 });
        return edgeHit;
      }
    }
  }

  const base = guildBasePathSrv(gid);
  const [metaRaw, weekRaw, perksRaw, votesRaw, historyRaw, membersRaw] = await Promise.all([
    rtdbGet(env, `${base}/meta`).catch(() => null),
    rtdbGet(env, `${base}/week`).catch(() => null),
    rtdbGet(env, `${base}/perks`).catch(() => null),
    rtdbGet(env, `${base}/votes`).catch(() => null),
    rtdbGet(env, `${base}/history`).catch(() => null),
    rtdbGet(env, `${base}/members`).catch(() => null),
  ]);

  if (!metaRaw || typeof metaRaw !== 'object' || !metaRaw.name) {
    const emptySnap = { exists: false, meta: null, week: null, perks: null, history: {}, topMembers: [], topContributors: [], memberCount: 0, builtAt: nowMs };
    setBoundedMap(_guildPubRamMap, gid, { data: emptySnap, exp: nowMs + 15000 });
    setBoundedMap(_guildAllMembersRamMap, gid, { data: [], exp: nowMs + 15000 });
    return emptySnap;
  }

  const curWeekKey = getGuildVnWeekKey(nowMs);
  const allMembers = [];
  let eligibleCount = 0;
  if (membersRaw && typeof membersRaw === 'object') {
    for (const [mUid, mVal] of Object.entries(membersRaw)) {
      if (!mVal || typeof mVal !== 'object') continue;
      const mPts = mVal.weekKey === curWeekKey ? Math.max(0, Math.floor(Number(mVal.weekPts) || 0)) : 0;
      if (mPts >= GUILD_MIN_CHEST_PTS_SRV) eligibleCount++;
      allMembers.push({
        uid: mUid,
        shop: String(mVal.shop || 'Tiệm Trái Cây').slice(0, 40),
        level: Math.max(1, Math.floor(Number(mVal.level) || 1)),
        role: mVal.role === 'leader' || mVal.role === 'vice' ? mVal.role : 'member',
        pts: mPts,
        seenAt: Math.max(0, Math.floor(Number(mVal.seenAt) || 0)),
        totalFund: Math.max(0, Math.floor(Number(mVal.totalFund) || 0)),
        weekFund: mVal.weekKey === curWeekKey ? Math.max(0, Math.floor(Number(mVal.weekFund) || 0)) : 0,
        equippedBadge: typeof mVal.equippedBadge === 'string' ? mVal.equippedBadge : '',
        equippedFrame: typeof mVal.equippedFrame === 'string' ? mVal.equippedFrame : '',
        equippedBubble: typeof mVal.equippedBubble === 'string' ? mVal.equippedBubble : '',
        equippedFlag: typeof mVal.equippedFlag === 'string' ? mVal.equippedFlag : '',
        rankTitle: normalizeRankTitleObjSrv(mVal.rankTitle, nowMs),
      });
    }
  }

  setBoundedMap(_guildAllMembersRamMap, gid, { data: allMembers, exp: nowMs + 45000 });

  // Nếu tuần vừa chuyển sang tuần mới, chốt BXH tuần trước TRƯỚC khi ghi đè guild/directory sang curWeekKey
  if (weekRaw?.key && weekRaw.key !== curWeekKey) {
    await finalizeGuildWeeklyRankingsServer(env, nowMs, ctx).catch(() => null);
  }

  const memberCount = allMembers.length;
  const { week, perks, archivedWeek, clearedPerkIds } = await ensureGuildRolloverAndJobsServer(
    env,
    gid,
    metaRaw,
    weekRaw,
    perksRaw,
    memberCount,
    nowMs,
    ctx,
  );

  // Mỗi hội tối đa 20–65 người -> trả đủ danh sách thành viên sắp xếp theo điểm tuần & hoạt động
  const topMembers = [...allMembers].sort((a, b) => (b.pts - a.pts) || (b.seenAt - a.seenAt)).slice(0, 65);

  const topContributors = [...allMembers]
    .filter((m) => m.totalFund > 0)
    .sort((a, b) => (b.totalFund - a.totalFund) || (b.weekFund - a.weekFund))
    .slice(0, 15)
    .map((m) => ({ uid: m.uid, shop: m.shop, totalFund: m.totalFund, weekFund: m.weekFund, role: m.role }));

  // Danh sách tổng hợp toàn bộ thành viên + người đã rời hội từ perks.donors (bền vững) + sổ quỹ
  const donorMap = new Map();
  for (const m of allMembers) {
    donorMap.set(m.uid, {
      uid: m.uid,
      shop: m.shop,
      totalFund: m.totalFund,
      weekFund: m.weekFund,
      role: m.role,
      gone: false,
    });
  }
  const persistedDonors = perks?.donors && typeof perks.donors === 'object' ? perks.donors : null;
  if (persistedDonors) {
    for (const [dUid, dVal] of Object.entries(persistedDonors)) {
      if (!dVal || typeof dVal !== 'object') continue;
      const tot = Math.max(0, Math.floor(Number(dVal.total) || 0));
      if (tot <= 0) continue;
      if (!donorMap.has(dUid)) {
        donorMap.set(dUid, {
          uid: String(dUid),
          shop: String(dVal.shop || 'Chủ Tiệm').slice(0, 40),
          totalFund: tot,
          weekFund: 0,
          role: 'member',
          gone: true,
        });
      } else {
        const curEntry = donorMap.get(dUid);
        if (tot > curEntry.totalFund) curEntry.totalFund = tot;
      }
    }
  }
  const rawLedger = Array.isArray(perks?.ledger) ? perks.ledger : [];
  for (const entry of rawLedger) {
    if (!entry || entry.type !== 'in' || !entry.uid || !Number(entry.amount)) continue;
    const noteStr = String(entry.note || '');
    if (noteStr && noteStr !== 'Góp Quỹ Hội') continue;
    if (persistedDonors && persistedDonors[entry.uid]) continue;
    if (!donorMap.has(entry.uid)) {
      donorMap.set(entry.uid, {
        uid: String(entry.uid),
        shop: String(entry.who || 'Chủ Tiệm').slice(0, 40),
        totalFund: Math.max(0, Math.floor(Number(entry.amount) || 0)),
        weekFund: 0,
        role: 'member',
        gone: true,
      });
    } else if (donorMap.get(entry.uid).gone) {
      donorMap.get(entry.uid).totalFund += Math.max(0, Math.floor(Number(entry.amount) || 0));
    }
  }
  const donors = [...donorMap.values()].sort(
    (a, b) => (b.totalFund - a.totalFund) || (b.weekFund - a.weekFund) || (a.gone ? 1 : 0) - (b.gone ? 1 : 0),
  );
  const donorsSumTotal = donors.reduce((acc, d) => acc + Math.max(0, Math.floor(Number(d.totalFund) || 0)), 0);

  const mergedHist = { ...(historyRaw && typeof historyRaw === 'object' ? historyRaw : {}) };
  if (archivedWeek && archivedWeek.key && archivedWeek.data) {
    mergedHist[archivedWeek.key] = archivedWeek.data;
  }
  const histObj = {};
  const histKeys = Object.keys(mergedHist).sort().slice(-4);
  for (const hk of histKeys) histObj[hk] = mergedHist[hk];

  const lvDef = computeGuildLevelSrv(metaRaw.xp || 0);
  const legacyVotes = perksRaw?.votes && typeof perksRaw.votes === 'object' ? perksRaw.votes : null;
  const mergedVotesByUid = {};
  if (legacyVotes) {
    for (const [vUid, pId] of Object.entries(legacyVotes)) {
      if (typeof pId === 'string' && GUILD_PERKS_SRV[pId]) mergedVotesByUid[vUid] = pId;
    }
  }
  if (votesRaw && typeof votesRaw === 'object') {
    for (const [vUid, pId] of Object.entries(votesRaw)) {
      if (typeof pId === 'string' && GUILD_PERKS_SRV[pId]) mergedVotesByUid[vUid] = pId;
      else if (pId === null) delete mergedVotesByUid[vUid];
    }
  }
  const voteClearPatch = {};
  if (Array.isArray(clearedPerkIds) && clearedPerkIds.length > 0) {
    const clearSet = new Set(clearedPerkIds);
    for (const [vUid, pId] of Object.entries(mergedVotesByUid)) {
      if (clearSet.has(pId)) {
        delete mergedVotesByUid[vUid];
        voteClearPatch[vUid] = null;
      }
    }
  }
  if (legacyVotes && Object.keys(legacyVotes).length > 0) {
    const migTasks = [rtdbDelete(env, `${base}/perks/votes`).catch(() => null)];
    if (Object.keys(mergedVotesByUid).length > 0) {
      migTasks.push(rtdbPatch(env, `${base}/votes`, mergedVotesByUid).catch(() => null));
    }
    runBg(ctx, Promise.all(migTasks));
  } else if (Object.keys(voteClearPatch).length > 0) {
    runBg(ctx, rtdbPatch(env, `${base}/votes`, voteClearPatch).catch(() => null));
  }
  const voteCounts = {};
  for (const pId of Object.values(mergedVotesByUid)) {
    voteCounts[pId] = (voteCounts[pId] || 0) + 1;
  }

  const activeJobs = normalizePerksJobsSrv(perks);
  const ownedMap = perks?.owned && typeof perks.owned === 'object' ? { ...perks.owned } : {};
  const goldTier = Math.max(0, Math.min(GUILD_GOLD_TIERS_SRV.length, Math.floor(Number(ownedMap.gold?.tier) || 0)));
  const goldSpec = getGuildGoldTierSpecSrv(Math.max(1, goldTier));
  const goldObj = perks?.gold && typeof perks.gold === 'object' ? perks.gold : null;
  const lastGoldEndAt = Math.max(
    0,
    Math.floor(Number(perks?.lastGoldEndAt) || 0),
    goldObj && Number(goldObj.endAt) > 0 ? Math.floor(Number(goldObj.endAt)) : 0,
  );
  const goldNextAt = lastGoldEndAt > 0 ? lastGoldEndAt + goldSpec.cdHours * 3600 * 1000 : 0;

  const todayVn = getGuildVnDayKey(nowMs);
  const kicksToday = metaRaw.kickDayKey === todayVn ? Math.max(0, Math.floor(Number(metaRaw.kicksToday) || 0)) : 0;

  const snapshot = {
    exists: true,
    meta: {
      id: gid,
      name: String(metaRaw.name || 'Hội Chủ Tiệm').slice(0, GUILD_NAME_MAX_SRV),
      tag: String(metaRaw.tag || 'TTC').slice(0, GUILD_TAG_MAX_SRV),
      icon: GUILD_VALID_ICONS_SRV.includes(metaRaw.icon) ? metaRaw.icon : 'fruit',
      color: /^#[0-9a-fA-F]{6}$/.test(String(metaRaw.color || '')) ? String(metaRaw.color) : '#e11d48',
      desc: String(metaRaw.desc || '').slice(0, GUILD_DESC_MAX_SRV),
      mode: metaRaw.mode === 'apply' ? 'apply' : 'open',
      chatEnabled: metaRaw.chatEnabled !== false,
      xp: Math.max(0, Math.floor(Number(metaRaw.xp) || 0)),
      level: lvDef.level,
      slots: lvDef.maxMembers,
      perkSlots: lvDef.perkSlots,
      workshops: lvDef.workshops,
      nextLevelXp: getGuildNextLevelXpSrv(lvDef.level),
      memberCount,
      kicksLeft: Math.max(0, GUILD_KICK_PER_DAY_SRV - kicksToday),
      leaderUid: String(metaRaw.leaderUid || ''),
      leaderShop: String(metaRaw.leaderShop || 'Chủ Hội').slice(0, 40),
      board: metaRaw.board && typeof metaRaw.board === 'object' ? metaRaw.board : null,
      renamedAt: Math.max(0, Math.floor(Number(metaRaw.renamedAt) || 0)),
      lastChatId: Math.max(0, Math.floor(Number(metaRaw.lastChatId) || 0)),
      lastNewsId: Math.max(0, Math.floor(Number(metaRaw.lastNewsId) || 0)),
      createdAt: Math.max(0, Math.floor(Number(metaRaw.createdAt) || nowMs)),
      updatedAt: Math.max(0, Math.floor(Number(metaRaw.updatedAt) || nowMs)),
    },
    week: {
      key: week.key,
      points: Math.max(0, Math.floor(Number(week.points) || 0)),
      ...computeGuildRankPtsSrv(week.points, week.leftPtsByUid),
      size: getGuildEffectiveSizeSrv(Math.max(Number(week.size) || 0, memberCount)),
      eligibleCount,
      progress: {
        served: Math.max(0, Math.floor(Number(week.progress?.served) || 0)),
        satisfied: Math.max(0, Math.floor(Number(week.progress?.satisfied) || 0)),
        daily: Math.max(0, Math.floor(Number(week.progress?.daily) || 0)),
        days: Math.max(0, Math.floor(Number(week.progress?.days) || 0)),
      },
      coopMask: Math.max(0, Math.floor(Number(week.coopMask) || 0)),
      updatedAt: Math.max(0, Math.floor(Number(week.updatedAt) || nowMs)),
    },
    perks: {
      fund: Math.max(0, Math.floor(Number(perks?.fund) || 0)),
      fundTotal: Math.max(
        Math.max(0, Math.floor(Number(perks?.fund) || 0)),
        Math.max(0, Math.floor(Number(perks?.fundTotal) || 0)),
        donorsSumTotal,
      ),
      owned: ownedMap,
      jobs: activeJobs,
      job: activeJobs[0] || null,
      workshops: lvDef.workshops,
      gold: goldObj,
      goldTier,
      goldNextAt,
      voteCounts,
      ledger: Array.isArray(perks?.ledger) ? perks.ledger.slice(-30).reverse() : [],
    },
    history: histObj,
    topMembers,
    topContributors,
    donors,
    memberCount,
    builtAt: nowMs,
  };

  setBoundedMap(_guildPubRamMap, gid, { data: snapshot, exp: nowMs + 30000 });
  edgeCachePut(guildPubCacheKeySrv(gid), snapshot, 45, ctx);
  return snapshot;
}

async function addGuildWeekProgressServer(env, gid, delta, nowMs, ctx, opts = {}) {
  if (!isValidGuildIdSrv(gid)) return { bonusPts: 0, bonusExp: 0, completedLabels: [] };
  const base = guildBasePathSrv(gid);
  const curWeekKey = getGuildVnWeekKey(nowMs);
  const cachedMemEntry = _guildAllMembersRamMap.get(gid);
  const cachedMemberCount = Array.isArray(cachedMemEntry?.data) ? cachedMemEntry.data.length : 0;
  let bonusPts = 0;
  let bonusExp = 0;
  let finalWeekPts = 0;
  let finalRankPts = 0;
  let leveledUp = false;
  let nextLevelInfo = null;
  let rolledOver = false;
  const completedLabels = [];

  const cas = await rtdbCas(env, `${base}/week`, (cur) => {
    const rolledOverOld =
      cur && typeof cur === 'object' && cur.key && cur.key !== curWeekKey ? { ...cur } : null;
    const w =
      cur && typeof cur === 'object' && cur.key === curWeekKey
        ? {
            ...cur,
            leftPtsByUid: cur.leftPtsByUid && typeof cur.leftPtsByUid === 'object' ? { ...cur.leftPtsByUid } : {},
            progress: {
              served: Math.max(0, Math.floor(Number(cur.progress?.served) || 0)),
              satisfied: Math.max(0, Math.floor(Number(cur.progress?.satisfied) || 0)),
              daily: Math.max(0, Math.floor(Number(cur.progress?.daily) || 0)),
              days: Math.max(0, Math.floor(Number(cur.progress?.days) || 0)),
            },
          }
        : {
            key: curWeekKey,
            points: 0,
            leftPtsByUid: {},
            size: getGuildEffectiveSizeSrv(Math.max(Number(cur?.size) || 15, cachedMemberCount)),
            progress: { served: 0, satisfied: 0, daily: 0, days: 0 },
            coopMask: 0,
          };
    const sz = getGuildEffectiveSizeSrv(Math.max(Number(w.size) || 15, cachedMemberCount));
    w.size = sz;
    w.points = Math.max(0, Math.floor(Number(w.points) || 0)) + Math.max(0, Math.floor(Number(delta.points) || 0));
    if (delta.served > 0) w.progress.served += Math.floor(delta.served);
    if (delta.satisfied > 0) w.progress.satisfied += Math.floor(delta.satisfied);
    if (delta.daily > 0) w.progress.daily += Math.floor(delta.daily);
    if (delta.days > 0) w.progress.days += Math.floor(delta.days);

    let mask = Math.max(0, Math.floor(Number(w.coopMask) || 0));
    let localBonusPts = 0;
    let localBonusExp = 0;
    const localDone = [];
    const coopRewardPts = getGuildCoopRewardPtsSrv(sz);
    for (const task of GUILD_COOP_TASKS_SRV) {
      if (mask & task.bit) continue;
      const target = task.perMember * sz;
      if ((w.progress[task.id] || 0) >= target) {
        mask |= task.bit;
        localBonusPts += coopRewardPts;
        localBonusExp += task.guildExp;
        localDone.push(task.label);
      }
    }
    w.coopMask = mask;
    w.points += localBonusPts;
    w.updatedAt = nowMs;
    const rankCalc = computeGuildRankPtsSrv(w.points, w.leftPtsByUid);
    return {
      __value: w,
      __result: {
        bonusPts: localBonusPts,
        bonusExp: localBonusExp,
        done: localDone,
        points: w.points,
        rankPts: rankCalc.rankPts,
        rolledOverOld,
      },
    };
  });

  if (cas.committed && cas.result) {
    bonusPts = cas.result.bonusPts || 0;
    bonusExp = cas.result.bonusExp || 0;
    finalWeekPts = cas.result.points || 0;
    finalRankPts = cas.result.rankPts ?? finalWeekPts;
    completedLabels.push(...(cas.result.done || []));
    if (cas.result.rolledOverOld && cas.result.rolledOverOld.key) {
      rolledOver = true;
      await finalizeGuildWeeklyRankingsServer(env, nowMs, ctx).catch(() => null);
      const oldW = cas.result.rolledOverOld;
      const oldKey = String(oldW.key);
      const oldPts = Math.max(0, Math.floor(Number(oldW.points) || 0));
      const oldRankInfo = computeGuildRankPtsSrv(oldPts, oldW.leftPtsByUid);
      const oldSize = getGuildEffectiveSizeSrv(Math.max(Number(oldW.size) || 5, cachedMemberCount));
      const chestIdx = getGuildHighestChestIdxSrv(oldPts, oldSize);
      const metaForHist =
        _guildPubRamMap.get(gid)?.data?.meta ||
        (await rtdbGet(env, `${base}/meta`).catch(() => null));
      const archived = {
        key: oldKey,
        points: oldPts,
        rankPts: oldRankInfo.rankPts,
        size: oldSize,
        chestIdx,
        guildName: String(metaForHist?.name || '').slice(0, GUILD_NAME_MAX_SRV),
        guildTag: normalizeGuildTagSrv(metaForHist?.tag || ''),
        guildColor: /^#[0-9a-fA-F]{6}$/.test(String(metaForHist?.color || '')) ? String(metaForHist.color) : '#e11d48',
        finalizedAt: nowMs,
      };
      const histCas = await rtdbCas(env, `${base}/history/${oldKey}`, (curHist) => {
        if (curHist && typeof curHist === 'object') return { __abort: true };
        return { __value: archived };
      }).catch(() => ({ committed: false }));
      if (histCas.committed) {
        const chestName = chestIdx >= 0 ? GUILD_CHESTS_SRV[chestIdx].name : 'chưa đạt rương';
        runBg(
          ctx,
          appendGuildFeedServer(
            env,
            gid,
            'news',
            {
              kind: 'sys',
              text: `📦 Tổng kết tuần ${oldKey}: Hội đạt ${oldPts.toLocaleString('vi-VN')} điểm (${chestName}). Thành viên đủ ${GUILD_MIN_CHEST_PTS_SRV} điểm vào tab Tuần để mở quà nhé!`,
              at: nowMs,
            },
            ctx,
          ).catch(() => null),
        );
      }
    }
  }

  let nextXpVal = null;
  const ptsDerivedExp = opts.ptsExp === false ? 0 : Math.floor(Math.max(0, Math.floor(Number(delta.points) || 0)) / GUILD_PTS_PER_EXP_SRV);
  const totalExpDelta = Math.max(0, Math.floor(Number(delta.exp) || 0)) + ptsDerivedExp + bonusExp;
  if (totalExpDelta > 0) {
    const expCas = await rtdbCas(env, `${base}/meta/xp`, (cur) => {
      const prevXp = Math.max(0, Math.floor(Number(cur) || 0));
      const nextXp = prevXp + totalExpDelta;
      return { __value: nextXp, __result: { prevXp, nextXp } };
    });
    if (expCas.committed && expCas.result) {
      nextXpVal = expCas.result.nextXp;
      const prevLvDef = computeGuildLevelSrv(expCas.result.prevXp);
      const curLvDef = computeGuildLevelSrv(expCas.result.nextXp);
      if (curLvDef.level > prevLvDef.level) {
        leveledUp = true;
        nextLevelInfo = curLvDef;
        runBg(
          ctx,
          appendGuildFeedServer(
            env,
            gid,
            'news',
            { kind: 'sys', text: `🏆 Chúc mừng! Hội đã thăng lên Cấp ${curLvDef.level} (mở rộng ${curLvDef.maxMembers} chỗ)!`, at: nowMs },
            ctx,
          ).catch(() => null),
        );
      }
    }
  }

  for (const lbl of completedLabels) {
    runBg(
      ctx,
      appendGuildFeedServer(
        env,
        gid,
        'news',
        { kind: 'sys', text: `🎯 Cả hội hoàn thành nhiệm vụ tuần: ${lbl}!`, at: nowMs },
        ctx,
      ).catch(() => null),
    );
  }

  // Cập nhật danh bạ guild/directory có tiết chế (tối đa 1 lần/60s/hội, hoặc ngay khi lên cấp/sang tuần/cuối Chủ Nhật)
  const lastDirTouch = _guildDirTouchMap.get(gid) || 0;
  if (leveledUp || rolledOver || isNearSundayVnCutoffSrv(nowMs) || nowMs - lastDirTouch >= 60000) {
    setBoundedMap(_guildDirTouchMap, gid, nowMs, 500);
    const dirPatch = {
      weekKey: curWeekKey,
      weekPts: finalWeekPts,
      rankPts: finalRankPts,
      activeAt: nowMs,
      updatedAt: nowMs,
    };
    if (nextXpVal !== null) dirPatch.xp = nextXpVal;
    if (nextLevelInfo) {
      dirPatch.level = nextLevelInfo.level;
      dirPatch.slots = nextLevelInfo.maxMembers;
    }
    syncGuildDirectoryEntryBg(env, gid, dirPatch, ctx, leveledUp || rolledOver);
  }

  // Tối ưu băng thông: KHÔNG xóa cache Edge khi save/thích thường xuyên (để TTL 30-45s tự làm mới)
  if (opts.invalidateCache || leveledUp || rolledOver || completedLabels.length > 0) {
    invalidateGuildPublicCache(gid, ctx);
  }
  return { bonusPts, bonusExp, completedLabels };
}

async function recordGuildSaveProgressServer(env, uid, shopName, level, deltaDays, incomingState, prevCloudState, nowMs, ctx, prevSavedAt = 0) {
  if (!uid) return null;
  const { gid, prof } = await resolveUserGuildIdServer(env, uid, undefined, ctx);

  // Dọn các trường pending legacy cũ (nếu còn sót từ phiên bản trước; giao dịch mới đã trừ trực tiếp trên Cloud Save)
  if (Number(prof?.pendingDonateFruit || 0) > 0 || Number(prof?.pendingCreateMoney || 0) > 0) {
    runBg(
      ctx,
      rtdbPatch(env, `guild/users/${uid}`, {
        pendingDonateFruit: null,
        pendingDonateAt: null,
        pendingCreateMoney: null,
        pendingCreateAt: null,
      }).catch(() => null),
    );
  }

  if (!gid) return null;
  const memPath = `${guildBasePathSrv(gid)}/members/${uid}`;
  let sawExistingMember = false;
  const memCas = await rtdbCas(env, memPath, (cur) => {
    if (!cur || typeof cur !== 'object') return { __abort: true };
    sawExistingMember = true;
    const norm = normalizeMemberRecordSrv(uid, cur, nowMs, gid);
    norm.shop = String(shopName || norm.shop || 'Tiệm Trái Cây').slice(0, 40);
    norm.level = Math.max(1, Math.floor(Number(level) || norm.level || 1));
    norm.seenAt = nowMs;

    // Chống nhảy hội trong tuần: nếu weekGuildId thuộc hội khác trong cùng tuần ISO -> không ghi thêm điểm tuần/ngày cho hội mới
    if (norm.weekPtsLocked) {
      if (!norm.needsPersist) {
        return { __abort: true };
      }
      const { needsPersist, ...cleanLocked } = norm;
      return {
        __value: cleanLocked,
        __result: { addDays: 0, tasksCompletedNow: 0, ptsEarned: 0, expEarned: 0 },
      };
    }

    const prevDays = norm.dayGameDays;
    const addDays = deltaDays > 0 ? Math.max(0, Math.min(GUILD_DAY_CAP_SRV - prevDays, Math.floor(deltaDays))) : 0;
    const prevSavedDayKey = prevSavedAt > 0 ? getGuildVnDayKey(prevSavedAt) : '';

    let baseInitChanged = false;
    if (incomingState && (!norm.dayTaskBase || shouldResetGuildDayTaskBaseSrv(norm.dayTaskBase, incomingState))) {
      const canUsePrevCloud =
        Boolean(prevCloudState) &&
        prevSavedDayKey === norm.dayKey &&
        !shouldResetGuildDayTaskBaseSrv(extractGuildDailyMetricsFromStateSrv(prevCloudState), incomingState);
      const baseSource = canUsePrevCloud ? prevCloudState : incomingState;
      norm.dayTaskBase = extractGuildDailyMetricsFromStateSrv(baseSource);
      baseInitChanged = true;
    }

    let taskPtsEarned = 0;
    let tasksCompletedNow = 0;
    const completedLabels = [];
    if (norm.dayTaskBase && incomingState) {
      const dailyTasks = generateGuildDailyTasksSrv(norm.dayKey, uid, norm.dayTaskBase.tier);
      const deltas = computeGuildDailyMetricDeltasSrv(incomingState, norm.dayTaskBase);
      for (const t of dailyTasks) {
        if (norm.dayTaskBits & t.bit) continue;
        if ((deltas[t.key] || 0) >= t.target) {
          norm.dayTaskBits |= t.bit;
          taskPtsEarned += t.pts;
          tasksCompletedNow += 1;
          if (t.label) completedLabels.push(String(t.label));
        }
      }
    }

    const dayPtsEarned = addDays * GUILD_DAY_PTS_SRV;
    const totalPtsEarned = dayPtsEarned + taskPtsEarned;

    let servedDelta = 0;
    let satisfiedDelta = 0;
    if (incomingState && prevCloudState) {
      const prevBase = extractGuildDailyMetricsFromStateSrv(prevCloudState);
      if (!shouldResetGuildDayTaskBaseSrv(prevBase, incomingState)) {
        const saveDeltas = computeGuildDailyMetricDeltasSrv(incomingState, prevBase);
        servedDelta = Math.max(0, Math.min(400, Math.floor(saveDeltas.served || 0)));
        satisfiedDelta = Math.max(0, Math.min(400, Math.floor(saveDeltas.satisfied || 0)));
      }
    }

    if (addDays <= 0 && tasksCompletedNow <= 0 && servedDelta <= 0 && satisfiedDelta <= 0 && !baseInitChanged && !norm.needsPersist) {
      return { __abort: true };
    }
    norm.dayGameDays = prevDays + addDays;
    norm.weekPts += totalPtsEarned;
    const { needsPersist, ...clean } = norm;
    return {
      __value: clean,
      __result: { addDays, tasksCompletedNow, servedDelta, satisfiedDelta, ptsEarned: totalPtsEarned, completedLabels },
    };
  });

  if (memCas.committed) {
    _guildSeenTouchMap.set(`${gid}:${uid}`, nowMs);
    if (
      memCas.result &&
      (memCas.result.addDays > 0 ||
        memCas.result.ptsEarned > 0 ||
        memCas.result.servedDelta > 0 ||
        memCas.result.satisfiedDelta > 0 ||
        memCas.result.tasksCompletedNow > 0)
    ) {
      await addGuildWeekProgressServer(
        env,
        gid,
        {
          points: memCas.result.ptsEarned,
          days: memCas.result.addDays,
          served: memCas.result.servedDelta,
          satisfied: memCas.result.satisfiedDelta,
          daily: memCas.result.tasksCompletedNow,
          exp: 0,
        },
        nowMs,
        ctx,
        { invalidateCache: false },
      );
      return memCas.result;
    }
  } else if (sawExistingMember) {
    touchGuildMemberSeenBg(env, gid, uid, nowMs, ctx);
  }
  return null;
}

function filterGuildDirectorySrv(list, rawQ = '', limit = 40) {
  const q = String(rawQ || '').trim().toLowerCase();
  const qTag = q.replace(/^\[|\]$/g, '').toUpperCase();
  const filtered = q
    ? list.filter((g) => g.name.toLowerCase().includes(q) || g.tag.toLowerCase().includes(q) || g.tag === qTag)
    : [...list];
  filtered.sort((a, b) => {
    if (qTag) {
      const aExact = a.tag === qTag ? 1 : 0;
      const bExact = b.tag === qTag ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
    }
    const aJoinable = !a.full ? 1 : 0;
    const bJoinable = !b.full ? 1 : 0;
    if (aJoinable !== bJoinable) return bJoinable - aJoinable;
    const aPts = Math.max(0, Math.floor(Number(a.rankPts ?? a.weekPts) || 0));
    const bPts = Math.max(0, Math.floor(Number(b.rankPts ?? b.weekPts) || 0));
    if (aPts !== bPts) return bPts - aPts;
    if (a.activeAt !== b.activeAt) return b.activeAt - a.activeAt;
    if (a.level !== b.level) return b.level - a.level;
    return b.members - a.members;
  });
  return filtered.slice(0, limit);
}

function pruneUserAppliedMapSrv(appliedRaw, nowMs) {
  const validIds = [];
  const cleanMap = {};
  let changed = false;
  if (appliedRaw && typeof appliedRaw === 'object') {
    for (const [gid, ts] of Object.entries(appliedRaw)) {
      const at = Math.max(0, Math.floor(Number(ts) || 0));
      if (!isValidGuildIdSrv(gid) || (at > 0 && nowMs - at > GUILD_APPLY_TTL_MS_SRV)) {
        changed = true;
        continue;
      }
      cleanMap[gid] = at || nowMs;
      validIds.push(gid);
    }
  }
  return { validIds, cleanMap, changed };
}

function cleanupUserAppliedGuildsBg(env, uid, appliedRaw, ctx) {
  if (!appliedRaw || typeof appliedRaw !== 'object') return;
  const gids = Object.keys(appliedRaw).filter((g) => isValidGuildIdSrv(g));
  const tasks = gids.map((g) => rtdbDelete(env, `${guildBasePathSrv(g)}/apps/${uid}`).catch(() => null));
  tasks.push(rtdbPatch(env, `guild/users/${uid}`, { applied: null }).catch(() => null));
  runBg(ctx, Promise.all(tasks));
}

async function buildLobbyGuildStateResp(request, env, user, prof, searchQ, nowMs, ctx, ackGrantIds = []) {
  const dirList = await readGuildDirectoryServer(env, ctx, false);
  const { validIds, cleanMap, changed } = pruneUserAppliedMapSrv(prof?.applied, nowMs);
  // Loại những hội đã giải tán khỏi appliedGuildIds & tự dọn hồ sơ người chơi
  const activeGidSet = new Set(dirList.map((g) => g.id));
  const appliedGuildIds = validIds.filter((gid) => activeGidSet.has(gid));
  let mapDirty = changed;
  if (appliedGuildIds.length < validIds.length) {
    for (const gid of validIds) {
      if (!activeGidSet.has(gid)) {
        delete cleanMap[gid];
        mapDirty = true;
      }
    }
  }
  if (mapDirty) {
    runBg(ctx, rtdbPatch(env, `guild/users/${user.uid}`, { applied: Object.keys(cleanMap).length > 0 ? cleanMap : null }).catch(() => null));
  }

  // Cho phép người chơi đã rời/giải tán hội vẫn nhận Rương & Quà Top BXH tuần trước nếu đủ điều kiện
  const claimableWeeks = [];
  const claimableRankWeeks = [];
  const profNorm = prof && typeof prof === 'object' ? normalizeMemberRecordSrv(user.uid, prof, nowMs, '') : null;
  if (profNorm && profNorm.pendingClaims && typeof profNorm.pendingClaims === 'object') {
    const pendingEntries = Object.entries(profNorm.pendingClaims).slice(-4);
    for (const [wkKey, pend] of pendingEntries) {
      if (!pend || Number(pend.pts || 0) < GUILD_MIN_CHEST_PTS_SRV) continue;
      if (pend.stayedInGuild === false) continue;
      if (profNorm.claimedWeeks && profNorm.claimedWeeks[wkKey]) continue;
      const pendGid = isValidGuildIdSrv(pend.guildId) ? pend.guildId : '';
      if (!pendGid) continue;
      const hist = await rtdbGet(env, `${guildBasePathSrv(pendGid)}/history/${wkKey}`).catch(() => null);
      if (!hist || typeof hist !== 'object' || Number(hist.chestIdx) < 0) continue;
      const maxIdx = Math.min(GUILD_CHESTS_SRV.length - 1, Math.floor(Number(hist.chestIdx)));
      const claimedIds = Array.isArray(profNorm.claimedChests?.[wkKey]) ? profNorm.claimedChests[wkKey] : [];
      for (let ci = 0; ci <= maxIdx; ci++) {
        const chest = GUILD_CHESTS_SRV[ci];
        if (!chest || claimedIds.includes(chest.id)) continue;
        claimableWeeks.push({
          weekKey: wkKey,
          chestIdx: ci,
          chestId: chest.id,
          chestName: chest.name,
          reward: chest.reward,
          myPts: pend.pts,
          guildPts: hist.points,
          guildName: typeof hist.guildName === 'string' && hist.guildName ? hist.guildName : undefined,
          guildTag: typeof hist.guildTag === 'string' && hist.guildTag ? hist.guildTag : undefined,
          guildColor: typeof hist.guildColor === 'string' && hist.guildColor ? hist.guildColor : undefined,
        });
      }
    }

    const recentRankWeeks = [];
    for (let i = 1; i <= GUILD_RANK_CLAIM_WEEKS_SRV; i++) {
      recentRankWeeks.push(getGuildVnWeekKey(nowMs - i * 7 * 86400000));
    }
    const rankHistList = await Promise.all(recentRankWeeks.map((wk) => readGuildRankHistoryWeekSrv(env, wk, nowMs)));
    for (let i = 0; i < recentRankWeeks.length; i++) {
      const wkKey = recentRankWeeks[i];
      const pend = profNorm.pendingClaims[wkKey];
      if (!pend || Number(pend.pts || 0) < GUILD_MIN_CHEST_PTS_SRV) continue;
      if (pend.stayedInGuild === false) continue;
      if (profNorm.claimedRankWeeks && profNorm.claimedRankWeeks[wkKey]) continue;
      const pendGid = isValidGuildIdSrv(pend.guildId) ? pend.guildId : '';
      if (!pendGid) continue;
      const rHist = rankHistList[i];
      const row = rHist && Array.isArray(rHist.rows) ? rHist.rows.find((r) => r && r.gid === pendGid) : null;
      if (!row) continue;
      const snapLeadUid = typeof row.leaderUid === 'string' && row.leaderUid ? row.leaderUid : '';
      const isLeadClaim = snapLeadUid ? snapLeadUid === user.uid : pend.role === 'leader';
      const rewardDef = getGuildRankRewardForPlaceSrv(row.rank, isLeadClaim);
      const titleExp = getGuildWeekStartMsFromKeySrv(wkKey) + 14 * 86400000;
      if (rewardDef.coins > 0) {
        claimableRankWeeks.push({
          weekKey: wkKey,
          rank: row.rank,
          guildId: pendGid,
          guildName: row.name || '',
          guildTag: row.tag || '',
          rankPts: row.rankPts || 0,
          myPts: Number(pend.pts) || 0,
          coins: rewardDef.coins,
          title: rewardDef.title && titleExp > nowMs ? { ...rewardDef.title, tag: row.tag || '' } : null,
        });
      }
    }
  }

  let unclaimedGrants = appendGuildUnclaimedGrantSrv(prof?.unclaimedGrants, null, nowMs);
  if (ackGrantIds.length > 0 && unclaimedGrants.length > 0) {
    const ackSet = new Set(ackGrantIds);
    const remaining = unclaimedGrants.filter((g) => !ackSet.has(g.id));
    if (remaining.length !== unclaimedGrants.length) {
      unclaimedGrants = remaining;
      runBg(ctx, rtdbPatch(env, `guild/users/${user.uid}`, { unclaimedGrants: remaining }).catch(() => null));
    }
  }

  const leaveLockUntil = Math.max(0, Math.floor(Number(prof?.leaveLockUntil) || 0));
  const filteredDir = filterGuildDirectorySrv(dirList, searchQ, 40);

  return jsonResp(request, {
    ok: true,
    exists: false,
    minLevel: GUILD_MIN_LEVEL_SRV,
    minDay: GUILD_MIN_DAY_SRV,
    createLevel: GUILD_CREATE_LEVEL_SRV,
    createCost: GUILD_CREATE_COST_SRV,
    isAdmin: Boolean(user.isAdmin),
    introSeen: Boolean(prof?.introSeen),
    leaveLockUntil: leaveLockUntil > nowMs ? leaveLockUntil : 0,
    kicksLeft: GUILD_KICK_PER_DAY_SRV,
    guild: null,
    week: null,
    perks: null,
    mine: null,
    myApplication: null,
    appliedGuildIds,
    directory: filteredDir,
    members: [],
    topContributors: [],
    claimableWeeks,
    claimableRankWeeks,
    unclaimedGrants,
    pendingApps: [],
    serverTime: nowMs,
  });
}

async function handleGuildState(request, env, user, ctx) {
  const url = new URL(request.url);
  const forceFresh = url.searchParams.get('fresh') === '1';
  const searchQ = String(url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 40);
  const ackGrantRaw = String(url.searchParams.get('ackGrant') || '').trim();
  const ackGrantIds = ackGrantRaw
    ? ackGrantRaw.split(',').map((s) => s.trim()).filter((s) => s.length >= 4 && s.length <= 80).slice(0, 12)
    : [];
  const nowMs = Date.now();

  const { gid, prof } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);

  if (!gid) {
    return await buildLobbyGuildStateResp(request, env, user, prof, searchQ, nowMs, ctx, ackGrantIds);
  }

  const base = guildBasePathSrv(gid);
  const [snap, myRaw, myVoteRaw] = await Promise.all([
    readGuildPublicSnapshot(env, gid, ctx, forceFresh),
    rtdbGet(env, `${base}/members/${user.uid}`).catch(() => null),
    rtdbGet(env, `${base}/votes/${user.uid}`).catch(() => null),
  ]);

  // Nếu hội không còn tồn tại hoặc người chơi đã bị mời ra khỏi hội -> tự dọn guildId và trả về sảnh tìm hội
  if (!snap.exists || !myRaw || typeof myRaw !== 'object') {
    runBg(ctx, rtdbPatch(env, `guild/users/${user.uid}`, { guildId: '' }).catch(() => null));
    return await buildLobbyGuildStateResp(request, env, user, { ...(prof || {}), guildId: '' }, searchQ, nowMs, ctx, ackGrantIds);
  }

  const mine = normalizeMemberRecordSrv(user.uid, myRaw, nowMs, gid);
  if (mine && mine.needsPersist) {
    const { needsPersist, ...clean } = mine;
    _guildSeenTouchMap.set(`${gid}:${user.uid}`, nowMs);
    runBg(ctx, rtdbPut(env, `${base}/members/${user.uid}`, clean).catch(() => null));
  } else if (mine) {
    touchGuildMemberSeenBg(env, gid, user.uid, nowMs, ctx);
  }

  const buffElig = mine
    ? evaluateGuildBuffEligibilitySrv(
        mine.joinedAt,
        mine.prevWeekPts,
        mine.weekPts,
        nowMs,
        user.isAdmin,
        mine.buffBlockedWeekKey,
        mine.buffJoinedAt,
      )
    : { ok: true, reason: '' };

  // Tính danh sách từng rương tuần trước đủ điều kiện nhận (yêu cầu >= 150 điểm & ở lại hội qua 00:00 Thứ Hai)
  const claimableWeeks = [];
  if (mine && mine.pendingClaims && typeof mine.pendingClaims === 'object') {
    const pendingEntries = Object.entries(mine.pendingClaims).slice(-4);
    for (const [wkKey, pend] of pendingEntries) {
      if (!pend || Number(pend.pts || 0) < GUILD_MIN_CHEST_PTS_SRV) continue;
      if (pend.stayedInGuild === false) continue;
      if (mine.claimedWeeks && mine.claimedWeeks[wkKey]) continue;
      const pendGid = isValidGuildIdSrv(pend.guildId) ? pend.guildId : gid;
      let hist = pendGid === gid ? snap.history?.[wkKey] : null;
      if (!hist && pendGid !== gid) {
        hist = await rtdbGet(env, `${guildBasePathSrv(pendGid)}/history/${wkKey}`).catch(() => null);
      }
      if (!hist || typeof hist !== 'object' || Number(hist.chestIdx) < 0) continue;
      const maxIdx = Math.min(GUILD_CHESTS_SRV.length - 1, Math.floor(Number(hist.chestIdx)));
      const claimedIds = Array.isArray(mine.claimedChests?.[wkKey]) ? mine.claimedChests[wkKey] : [];
      for (let ci = 0; ci <= maxIdx; ci++) {
        const chest = GUILD_CHESTS_SRV[ci];
        if (!chest || claimedIds.includes(chest.id)) continue;
        claimableWeeks.push({
          weekKey: wkKey,
          chestIdx: ci,
          chestId: chest.id,
          chestName: chest.name,
          reward: chest.reward,
          myPts: pend.pts,
          guildPts: hist.points,
          guildName: typeof hist.guildName === 'string' && hist.guildName ? hist.guildName : pendGid === gid ? snap.meta.name : undefined,
          guildTag: typeof hist.guildTag === 'string' && hist.guildTag ? hist.guildTag : pendGid === gid ? snap.meta.tag : undefined,
          guildColor: typeof hist.guildColor === 'string' && hist.guildColor ? hist.guildColor : pendGid === gid ? snap.meta.color : undefined,
        });
      }
    }
  }

  // Tính thứ hạng hiện tại của hội trong BXH tuần này & lịch sử tuần trước
  const expectedPrevWeekKey = getGuildVnWeekKey(nowMs - 7 * 86400000);
  const [dirListForRank, lastRankHistRaw] = await Promise.all([
    readGuildDirectoryServer(env, ctx, false).catch(() => []),
    readGuildRankHistoryWeekSrv(env, expectedPrevWeekKey, nowMs),
  ]);
  let lastRankHist = lastRankHistRaw;
  if (!lastRankHist) {
    lastRankHist = await finalizeGuildWeeklyRankingsServer(env, nowMs, ctx).catch(() => null);
  }
  const lastWeekTop = Array.isArray(lastRankHist?.rows) ? lastRankHist.rows.slice(0, 3) : [];
  const sortedDirForRank = sortGuildRankingSrv(dirListForRank);
  const currentRankIdx = sortedDirForRank.findIndex((g) => g && g.id === gid);
  const currentWeekRank = currentRankIdx >= 0 ? currentRankIdx + 1 : 0;

  const prevRankRow = Array.isArray(lastRankHist?.rows) ? lastRankHist.rows.find((r) => r && r.gid === gid) : null;
  const prevGuildHist = snap.history?.[expectedPrevWeekKey] || null;
  const lastWeekSummary =
    prevRankRow || prevGuildHist
      ? {
          weekKey: expectedPrevWeekKey,
          rank: prevRankRow ? Number(prevRankRow.rank) || 0 : 0,
          rankPts: prevRankRow ? Number(prevRankRow.rankPts) || 0 : Number(prevGuildHist?.rankPts || prevGuildHist?.points || 0),
          points: Number(prevGuildHist?.points || prevRankRow?.rankPts || 0),
        }
      : null;

  const claimableRankWeeks = [];
  if (mine && mine.pendingClaims && typeof mine.pendingClaims === 'object') {
    const recentRankWeeks = [];
    for (let i = 1; i <= GUILD_RANK_CLAIM_WEEKS_SRV; i++) {
      recentRankWeeks.push(getGuildVnWeekKey(nowMs - i * 7 * 86400000));
    }
    const rankHistList = await Promise.all(
      recentRankWeeks.map((wk) =>
        wk === expectedPrevWeekKey ? Promise.resolve(lastRankHist) : readGuildRankHistoryWeekSrv(env, wk, nowMs),
      ),
    );
    for (let i = 0; i < recentRankWeeks.length; i++) {
      const wkKey = recentRankWeeks[i];
      const pend = mine.pendingClaims[wkKey];
      if (!pend || Number(pend.pts || 0) < GUILD_MIN_CHEST_PTS_SRV) continue;
      if (pend.stayedInGuild === false) continue;
      if (mine.claimedRankWeeks && mine.claimedRankWeeks[wkKey]) continue;
      const pendGid = isValidGuildIdSrv(pend.guildId) ? pend.guildId : gid;
      const rHist = rankHistList[i];
      const row = rHist && Array.isArray(rHist.rows) ? rHist.rows.find((r) => r && r.gid === pendGid) : null;
      if (!row) continue;
      const snapLeadUid = typeof row.leaderUid === 'string' && row.leaderUid ? row.leaderUid : '';
      const isLeadClaim = snapLeadUid
        ? snapLeadUid === user.uid
        : Boolean(
            pendGid === gid &&
              (typeof pend.role === 'string' ? pend.role === 'leader' : mine.role === 'leader'),
          );
      const rewardDef = getGuildRankRewardForPlaceSrv(row.rank, isLeadClaim);
      const titleExp = getGuildWeekStartMsFromKeySrv(wkKey) + 14 * 86400000;
      if (rewardDef.coins > 0) {
        claimableRankWeeks.push({
          weekKey: wkKey,
          rank: row.rank,
          guildId: pendGid,
          guildName: row.name || (pendGid === gid ? snap.meta.name : ''),
          guildTag: row.tag || (pendGid === gid ? snap.meta.tag : ''),
          rankPts: row.rankPts || 0,
          myPts: Number(pend.pts) || 0,
          coins: rewardDef.coins,
          title: rewardDef.title && titleExp > nowMs ? { ...rewardDef.title, tag: row.tag || snap.meta.tag } : null,
        });
      }
    }
  }

  // Đồng bộ công khai huy hiệu Hội (publicBadge) lên guild/users/{uid} nếu chưa có hoặc đã thay đổi
  const desiredBadge = buildPublicGuildBadgeSrv(snap.meta, mine, nowMs);
  const existingBadge = prof?.publicBadge;
  if (
    desiredBadge &&
    (!existingBadge ||
      existingBadge.tag !== desiredBadge.tag ||
      existingBadge.color !== desiredBadge.color ||
      existingBadge.level !== desiredBadge.level ||
      existingBadge.equippedFrame !== desiredBadge.equippedFrame ||
      existingBadge.equippedBadge !== desiredBadge.equippedBadge ||
      existingBadge.equippedFlag !== desiredBadge.equippedFlag ||
      (existingBadge.rankTitle?.id || '') !== (desiredBadge.rankTitle?.id || ''))
  ) {
    syncUserPublicGuildBadgeBg(env, user.uid, desiredBadge, ctx);
  }

  // Tìm kiếm thành viên trong Phố Hội từ RAM cache (mỗi hội tối đa 65 người nên siêu nhanh)
  let membersOut = snap.topMembers || [];
  if (searchQ) {
    membersOut = membersOut.filter(
      (m) => m.uid.toLowerCase().includes(searchQ) || m.shop.toLowerCase().includes(searchQ),
    );
  }

  // Nếu là Chủ hội hoặc Phó hội: tải danh sách đơn xin gia nhập (tự lọc và dọn đơn quá hạn 72h)
  let pendingApps = [];
  const isStaff = Boolean(mine?.role === 'leader' || mine?.role === 'vice');
  if (isStaff) {
    const appsRaw = await rtdbGet(env, `${base}/apps`).catch(() => null);
    if (appsRaw && typeof appsRaw === 'object') {
      const expiredPatch = {};
      for (const [aUid, v] of Object.entries(appsRaw)) {
        if (!v || typeof v !== 'object') continue;
        const createdAt = Math.max(0, Math.floor(Number(v.createdAt) || 0));
        if (createdAt > 0 && nowMs - createdAt > GUILD_APPLY_TTL_MS_SRV) {
          expiredPatch[aUid] = null;
          continue;
        }
        pendingApps.push({
          uid: aUid,
          shop: String(v.shop || 'Tiệm Trái Cây').slice(0, 40),
          level: Math.max(1, Math.floor(Number(v.level) || 1)),
          createdAt,
        });
      }
      if (Object.keys(expiredPatch).length > 0) {
        runBg(ctx, rtdbPatch(env, `${base}/apps`, expiredPatch).catch(() => null));
      }
      pendingApps.sort((a, b) => a.createdAt - b.createdAt);
      pendingApps = pendingApps.slice(0, 60);
    }
  }

  const leaveLockUntil = Math.max(0, Math.floor(Number(prof?.leaveLockUntil) || 0));
  const weekOut = snap.week ? { ...snap.week, rank: currentWeekRank } : null;
  const hasSeenIntro = Boolean(mine.introSeen || prof?.introSeen);

  return jsonResp(request, {
    ok: true,
    exists: true,
    minLevel: GUILD_MIN_LEVEL_SRV,
    minDay: GUILD_MIN_DAY_SRV,
    createLevel: GUILD_CREATE_LEVEL_SRV,
    createCost: GUILD_CREATE_COST_SRV,
    isAdmin: Boolean(user.isAdmin),
    introSeen: hasSeenIntro,
    leaveLockUntil: leaveLockUntil > nowMs ? leaveLockUntil : 0,
    kicksLeft: snap.meta ? Number(snap.meta.kicksLeft ?? GUILD_KICK_PER_DAY_SRV) : GUILD_KICK_PER_DAY_SRV,
    guild: snap.meta,
    week: weekOut,
    lastWeek: lastWeekSummary,
    perks: snap.perks ? { ...snap.perks, myVote: typeof myVoteRaw === 'string' ? myVoteRaw : '' } : null,
    mine: {
      uid: mine.uid,
      guildId: gid,
      shop: mine.shop,
      level: mine.level,
      role: mine.role,
      joinedAt: mine.joinedAt,
      dayKey: mine.dayKey,
      dayGameDays: mine.dayGameDays,
      dayLikes: mine.dayLikes,
      dayLikedUids: mine.dayLikedUids,
      daySocialDone: mine.daySocialDone,
      dayTaskBits: mine.dayTaskBits,
      dayTaskBase: mine.dayTaskBase,
      weekPts: mine.weekPts,
      weekPtsLocked: mine.weekPtsLocked,
      prevWeekPts: mine.prevWeekPts,
      buffEligible: buffElig.ok,
      buffBlockReason: buffElig.reason,
      weekDonated: mine.weekDonated,
      weekFund: mine.weekFund,
      totalFund: mine.totalFund,
      coins: mine.coins,
      ownedShop: mine.ownedShop,
      equippedBadge: mine.equippedBadge,
      equippedFrame: mine.equippedFrame,
      equippedBubble: mine.equippedBubble,
      equippedFlag: mine.equippedFlag,
      introSeen: hasSeenIntro,
      rankTitle: mine.rankTitle ? { ...mine.rankTitle, tag: mine.rankTitle.tag || snap.meta.tag } : null,
      ownedRankTitles: (mine.ownedRankTitles || []).map((t) => ({ ...t, tag: t.tag || snap.meta.tag })),
      shopBuys: mine.shopBuys,
    },
    myApplication: null,
    appliedGuildIds: [],
    members: membersOut,
    topContributors: snap.topContributors || [],
    donors: snap.donors || [],
    claimableWeeks,
    claimableRankWeeks,
    unclaimedGrants: (() => {
      const list = appendGuildUnclaimedGrantSrv(myRaw?.unclaimedGrants, null, nowMs);
      if (ackGrantIds.length > 0 && list.length > 0) {
        const ackSet = new Set(ackGrantIds);
        const remaining = list.filter((g) => !ackSet.has(g.id));
        if (remaining.length !== list.length) {
          runBg(ctx, rtdbPatch(env, `${base}/members/${user.uid}`, { unclaimedGrants: remaining }).catch(() => null));
          return remaining;
        }
      }
      return list;
    })(),
    lastWeekTop,
    pendingApps,
    serverTime: nowMs,
  });
}

async function handleGuildList(request, env, user, ctx) {
  const url = new URL(request.url);
  const q = String(url.searchParams.get('q') || '').trim().slice(0, 40);
  const nowMs = Date.now();
  const dirList = await readGuildDirectoryServer(env, ctx, false);
  const guilds = filterGuildDirectorySrv(dirList, q, 40);
  return jsonResp(request, {
    ok: true,
    guilds,
    total: dirList.length,
    serverTime: nowMs,
  });
}

async function handleGuildRanking(request, env, user, ctx) {
  const nowMs = Date.now();
  const curWeekKey = getGuildVnWeekKey(nowMs);
  const expectedPrevWeekKey = getGuildVnWeekKey(nowMs - 7 * 86400000);
  let lastRankHist = await readGuildRankHistoryWeekSrv(env, expectedPrevWeekKey, nowMs);
  if (!lastRankHist) {
    lastRankHist = await finalizeGuildWeeklyRankingsServer(env, nowMs, ctx).catch(() => null);
  }
  const [resolved, dirList] = await Promise.all([
    user && user.uid ? resolveUserGuildIdServer(env, user.uid, undefined, ctx) : Promise.resolve({ gid: '' }),
    readGuildDirectoryServer(env, ctx, false),
  ]);
  const gid = resolved?.gid || '';
  const sorted = sortGuildRankingSrv(dirList);
  const rows = sorted.slice(0, 50).map((g, idx) => ({
    ...g,
    rank: idx + 1,
    isMe: Boolean(gid && g.id === gid),
  }));
  return jsonResp(request, {
    ok: true,
    rows,
    myGuildId: gid || '',
    weekKey: curWeekKey,
    lastWeekTop: Array.isArray(lastRankHist?.rows) ? lastRankHist.rows.slice(0, 3) : [],
    serverTime: nowMs,
  });
}

const GUILD_SPEND_LOCK_MS_SRV = 15_000;

async function acquireGuildSpendLockServer(env, uid, nowMs, lockId, extraCheck = null) {
  return rtdbCas(env, `guild/users/${uid}`, (cur) => {
    const p = cur && typeof cur === 'object' ? { ...cur } : {};
    const prevAt = Math.max(0, Math.floor(Number(p.spendLockAt) || 0));
    if (prevAt > 0 && nowMs - prevAt < GUILD_SPEND_LOCK_MS_SRV && p.spendLockId !== lockId) {
      return {
        __abort: true,
        result: {
          status: 429,
          code: 'SPEND_BUSY',
          error: 'Đang xử lý giao dịch Hội trước đó, vui lòng thử lại sau vài giây!',
        },
      };
    }
    if (typeof extraCheck === 'function') {
      const checkErr = extraCheck(p);
      if (checkErr) {
        return { __abort: true, result: checkErr };
      }
    }
    return {
      __value: { ...p, spendLockAt: nowMs, spendLockId: lockId },
      __result: { prof: p },
    };
  });
}

async function releaseGuildSpendLockServer(env, uid, lockId) {
  if (!uid || !lockId) return;
  await rtdbCas(env, `guild/users/${uid}`, (cur) => {
    if (!cur || typeof cur !== 'object') return { __abort: true };
    if (cur.spendLockId !== lockId) return { __abort: true };
    return { __value: { ...cur, spendLockAt: 0, spendLockId: '' } };
  }).catch(() => null);
}

async function prepareGuildCloudDeductionServer(env, uid, opts, nowMs) {
  const minLevel = Math.max(0, Math.floor(Number(opts?.minLevel) || 0));
  const deductMoney = Math.max(0, Math.round(Number(opts?.deductMoney) || 0));
  const deductFruit = Math.max(0, Math.floor(Number(opts?.deductFruit) || 0));
  const accDoc = await readAccountDocServer(env, uid).catch(() => null);
  if (!accDoc || !accDoc.saveCode) {
    return {
      ok: false,
      status: 400,
      code: 'CLOUD_SAVE_REQUIRED',
      error: 'Vui lòng lưu tiến trình lên Cloud trước khi thực hiện thao tác này!',
    };
  }
  const decoded = await decodeSaveCodeServer(accDoc.saveCode).catch(() => null);
  const savedSnap = decoded ? extractSaveAuditSnapshot(decoded) : null;
  if (!decoded || typeof decoded !== 'object' || !savedSnap) {
    return {
      ok: false,
      status: 400,
      code: 'CLOUD_SAVE_REQUIRED',
      error: 'Không thể đọc bản lưu Cloud hiện tại. Vui lòng lưu Cloud lại rồi thử lại!',
    };
  }

  const verifiedLevel = Math.max(1, Math.floor(Number(savedSnap.level || accDoc.level) || 1));
  const verifiedShopName = String(savedSnap.shopName || accDoc.shopName || '').trim().slice(0, 40);
  if (minLevel > 0 && verifiedLevel < minLevel) {
    return {
      ok: false,
      status: 403,
      code: 'LEVEL_REQUIRED',
      error: `Tiệm cần đạt tối thiểu Cấp ${minLevel} mới có thể lập Hội riêng!`,
    };
  }

  let afterCash = Math.round(Number(savedSnap.cash) || 0);
  if (deductMoney > 0) {
    const availableMoney = Math.max(0, afterCash);
    if (availableMoney < deductMoney) {
      return {
        ok: false,
        status: 400,
        code: 'INSUFFICIENT_MONEY',
        error: `Số dư tiền mặt trên bản lưu Cloud chưa đủ ${deductMoney.toLocaleString('vi-VN')}đ (ghi nhận ${availableMoney.toLocaleString('vi-VN')}đ). Hãy lưu Cloud rồi thử lại nhé!`,
      };
    }
    afterCash = Math.round(Number(decoded.money) || availableMoney) - deductMoney;
    decoded.money = afterCash;
  }

  if (deductFruit > 0) {
    const availableFruit = Math.max(0, Math.floor(Number(savedSnap.fruitBalance) || 0));
    if (availableFruit < deductFruit) {
      return {
        ok: false,
        status: 400,
        code: 'INSUFFICIENT_CLOUD_FRUIT',
        error: `Số dư Vé Fruit trên bản lưu Cloud chưa đủ ${deductFruit.toLocaleString('vi-VN')} vé (ghi nhận ${availableFruit.toLocaleString('vi-VN')} vé). Hãy lưu Cloud rồi thử lại nhé!`,
      };
    }
    if (!decoded.meta || typeof decoded.meta !== 'object') decoded.meta = {};
    if (!decoded.meta.home || typeof decoded.meta.home !== 'object') decoded.meta.home = {};
    if (!decoded.meta.home.bag || typeof decoded.meta.home.bag !== 'object') decoded.meta.home.bag = {};
    decoded.meta.home.bag.coupon = availableFruit - deductFruit;
  }

  const baseRev = Math.max(
    0,
    Math.floor(Number(accDoc.revision) || 0),
    Math.floor(Number(decoded.meta?.cloudRevision) || 0),
    Math.floor(Number(accDoc.adminSyncRevision) || 0),
    Math.floor(Number(accDoc.serverSpendRev) || 0),
  );
  const nextRevision = baseRev + 1;
  if (!decoded.meta || typeof decoded.meta !== 'object') decoded.meta = {};
  decoded.meta.ownerUid = uid;
  decoded.meta.cloudRevision = nextRevision;
  decoded.meta.savedAt = nowMs;
  decoded.meta.lastSavedAt = nowMs;

  const nextSaveCode = await encodeSaveCodeServer(decoded);
  if (!nextSaveCode || nextSaveCode.length > 900000) {
    return {
      ok: false,
      status: 500,
      code: 'ENCODE_FAILED',
      error: 'Đóng gói bản lưu sau khi trừ số dư thất bại, vui lòng thử lại.',
    };
  }
  const verifyDecoded = await decodeSaveCodeServer(nextSaveCode).catch(() => null);
  if (!verifyDecoded) {
    return {
      ok: false,
      status: 500,
      code: 'ENCODE_FAILED',
      error: 'Kiểm tra toàn vẹn bản lưu thất bại, vui lòng thử lại.',
    };
  }

  const fingerprint =
    String(accDoc.fingerprint || '').trim() ||
    `fp_${String(decoded.seed ?? '0')}_${String(decoded.meta?.createdAt ?? nowMs)}`;
  const nextDocData = {
    fingerprint,
    shopName: verifiedShopName || String(accDoc.shopName || 'Tiệm Trái Cây').slice(0, 80) || 'Tiệm Trái Cây',
    day: Math.max(1, Math.min(100000, Math.floor(Number(savedSnap.day || accDoc.day) || 1))),
    money: Math.max(-1000000000, Math.min(1000000000000, Math.round(afterCash))),
    level: Math.max(1, Math.min(1000, verifiedLevel)),
    saveCode: nextSaveCode,
    revision: nextRevision,
    adminSyncRevision: Math.max(0, Math.floor(Number(accDoc.adminSyncRevision) || 0)),
    serverSpendRev: nextRevision,
    pendingServerSpendMoney: Math.max(0, Math.round(Number(accDoc.pendingServerSpendMoney) || 0)) + deductMoney,
    pendingServerSpendFruit: Math.max(0, Math.floor(Number(accDoc.pendingServerSpendFruit) || 0)) + deductFruit,
    lastClawbackOpId: accDoc.lastClawbackOpId || '',
    savedAt: nowMs,
  };

  return {
    ok: true,
    verifiedLevel,
    verifiedShopName,
    nextRevision,
    savedAt: nowMs,
    nextDocData,
    prevAccDoc: accDoc,
    deductMoney,
    deductFruit,
  };
}

async function commitGuildCloudDeductionServer(env, uid, prepared, ctx) {
  await writeAccountDocServer(env, uid, prepared.nextDocData, prepared.prevAccDoc?._createdAtRaw || '');
  invalidateVisitProfileCache(uid, ctx);
  return { revision: prepared.nextRevision, savedAt: prepared.savedAt };
}

async function rollbackGuildCloudDeductionServer(env, uid, prepared, nowMs, ctx) {
  const prev = prepared?.prevAccDoc;
  if (!prev || !prev.saveCode) return;
  const rollbackRev = Math.max(prepared.nextRevision || 0, Math.floor(Number(prev.revision) || 0)) + 1;
  await writeAccountDocServer(
    env,
    uid,
    {
      fingerprint: prev.fingerprint,
      shopName: prev.shopName,
      day: prev.day,
      money: prev.money,
      level: prev.level,
      saveCode: prev.saveCode,
      revision: rollbackRev,
      adminSyncRevision: Math.max(0, Math.floor(Number(prev.adminSyncRevision) || 0)),
      serverSpendRev: Math.max(0, Math.floor(Number(prev.serverSpendRev) || 0)),
      pendingServerSpendMoney: Math.max(0, Math.round(Number(prev.pendingServerSpendMoney) || 0)),
      pendingServerSpendFruit: Math.max(0, Math.floor(Number(prev.pendingServerSpendFruit) || 0)),
      lastClawbackOpId: prev.lastClawbackOpId || '',
      savedAt: nowMs,
    },
    prev._createdAtRaw || '',
  ).catch(() => null);
  invalidateVisitProfileCache(uid, ctx);
}

async function handleGuildCreate(request, env, user, ctx) {
  const [banned, body, resolved] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
    resolveUserGuildIdServer(env, user.uid, undefined, ctx),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đã bị khóa.' }, 403);
  }
  if (resolved.gid) {
    return jsonResp(request, { ok: false, error: 'Bạn đang ở trong một Hội khác rồi!' }, 400);
  }

  const nowMs = Date.now();
  const prof = resolved.prof || {};
  const lockUntil = Math.max(0, Math.floor(Number(prof.leaveLockUntil) || 0));
  if (!user.isAdmin && lockUntil > nowMs) {
    const remainTxt = formatGuildRemainSrv(lockUntil - nowMs);
    return jsonResp(
      request,
      {
        ok: false,
        code: 'LEAVE_LOCK',
        leaveLockUntil: lockUntil,
        error: `Bạn vừa rời Hội, cần đợi thêm ${remainTxt} (khóa ${GUILD_LEAVE_LOCK_H_SRV} giờ) mới có thể lập Hội mới!`,
      },
      429,
    );
  }

  const name = normalizeGuildNameSrv(body.name);
  const tag = normalizeGuildTagSrv(body.tag);
  const icon = GUILD_VALID_ICONS_SRV.includes(body.icon) ? body.icon : 'fruit';
  const color = /^#[0-9a-fA-F]{6}$/.test(String(body.color || '')) ? String(body.color) : '#e11d48';
  const desc = String(body.desc || '').replace(/\s+/g, ' ').trim().slice(0, GUILD_DESC_MAX_SRV);
  const mode = body.mode === 'open' ? 'open' : 'apply';
  let shopName = String(body.shopName || '').trim().slice(0, 40) || 'Chủ Tiệm';
  let verifiedLevel = Math.max(1, Math.floor(Number(body.level) || 1));

  if (name.length < GUILD_NAME_MIN_SRV || name.length > GUILD_NAME_MAX_SRV || !isValidGuildNameCharsSrv(name)) {
    return jsonResp(request, { ok: false, error: `Tên Hội cần từ ${GUILD_NAME_MIN_SRV} đến ${GUILD_NAME_MAX_SRV} ký tự chữ, số hoặc khoảng trắng!` }, 400);
  }
  if (tag.length < GUILD_TAG_MIN_SRV || tag.length > GUILD_TAG_MAX_SRV || !/^[A-Z0-9]+$/.test(tag)) {
    return jsonResp(request, { ok: false, error: `Tag Hội cần ${GUILD_TAG_MIN_SRV}–${GUILD_TAG_MAX_SRV} ký tự chữ in hoa hoặc số.` }, 400);
  }
  if (hasGuildBadWordSrv(name) || hasGuildBadWordSrv(tag) || hasGuildBadWordSrv(desc)) {
    return jsonResp(request, { ok: false, error: 'Tên, Tag hoặc mô tả Hội chứa từ ngữ không phù hợp!' }, 400);
  }

  const gid = `g_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const spendLockId = `cr_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  let lockHeld = false;
  let tagReserved = false;
  let cloudDeducted = false;
  let preparedCloud = null;
  let cloudSync = null;

  try {
    // 1. Khóa giao dịch nguyên tử cho tài khoản thường (chống spam lập 2 hội / trừ tiền song song)
    if (!user.isAdmin) {
      const lockCas = await acquireGuildSpendLockServer(env, user.uid, nowMs, spendLockId, (p) => {
        if (typeof p.guildId === 'string' && isValidGuildIdSrv(p.guildId)) {
          return { status: 400, error: 'Bạn đã ở trong một Hội rồi!' };
        }
        const lk = Math.max(0, Math.floor(Number(p.leaveLockUntil) || 0));
        if (lk > nowMs) {
          return { status: 429, code: 'LEAVE_LOCK', error: 'Bạn đang trong thời gian chờ 24h sau khi rời Hội.' };
        }
        return null;
      });
      if (!lockCas.committed) {
        return jsonResp(
          request,
          {
            ok: false,
            ...(lockCas.result?.code ? { code: lockCas.result.code } : {}),
            error: lockCas.result?.error || 'Không thể lập Hội lúc này.',
          },
          lockCas.result?.status || 400,
        );
      }
      lockHeld = true;

      // 2. Xác thực cấp >= 5 & trừ trực tiếp 15.000.000đ trên bản lưu Cloud (chưa ghi Firestore cho tới khi giữ được Tag)
      preparedCloud = await prepareGuildCloudDeductionServer(
        env,
        user.uid,
        { minLevel: GUILD_CREATE_LEVEL_SRV, deductMoney: GUILD_CREATE_COST_SRV },
        nowMs,
      );
      if (!preparedCloud.ok) {
        return jsonResp(
          request,
          { ok: false, code: preparedCloud.code, error: preparedCloud.error },
          preparedCloud.status || 400,
        );
      }
      verifiedLevel = preparedCloud.verifiedLevel;
      if (preparedCloud.verifiedShopName) shopName = preparedCloud.verifiedShopName;
    }

    // 3. Giữ chỗ Tag nguyên tử (đảm bảo không bao giờ trùng Tag toàn server)
    const tagCas = await rtdbCas(env, `guild/tags/${tag}`, (cur) => {
      if (cur && typeof cur === 'string') return { __abort: true };
      return { __value: gid };
    });
    if (!tagCas.committed) {
      return jsonResp(request, { ok: false, code: 'TAG_TAKEN', error: `Tag [${tag}] đã có Hội khác sử dụng, hãy chọn Tag khác nhé!` }, 409);
    }
    tagReserved = true;

    // 4. Ghi trực tiếp khoản trừ 15.000.000đ lên Firestore Cloud Save (chống thoát game/F5 hoàn tiền)
    if (!user.isAdmin && preparedCloud) {
      cloudSync = await commitGuildCloudDeductionServer(env, user.uid, preparedCloud, ctx);
      cloudDeducted = true;
    }

    // 5. Khóa guildId nguyên tử trên hồ sơ người chơi & nhả spendLock
    const userCas = await rtdbCas(env, `guild/users/${user.uid}`, (cur) => {
      const p = cur && typeof cur === 'object' ? { ...cur } : {};
      if (typeof p.guildId === 'string' && isValidGuildIdSrv(p.guildId)) {
        return { __abort: true, result: { error: 'Bạn đã ở trong một Hội rồi!' } };
      }
      const lk = Math.max(0, Math.floor(Number(p.leaveLockUntil) || 0));
      if (!user.isAdmin && lk > nowMs) {
        return { __abort: true, result: { error: 'Bạn đang trong thời gian chờ 24h sau khi rời Hội.' } };
      }
      const nextProf = {
        ...p,
        guildId: gid,
        applied: null,
        spendLockAt: 0,
        spendLockId: '',
        pendingCreateMoney: null,
        pendingCreateAt: null,
      };
      return { __value: nextProf, __result: { prevApplied: p.applied || null, restoredBase: p } };
    });

    if (!userCas.committed) {
      if (tagReserved) {
        await rtdbDelete(env, `guild/tags/${tag}`).catch(() => null);
        tagReserved = false;
      }
      if (cloudDeducted && preparedCloud) {
        await rollbackGuildCloudDeductionServer(env, user.uid, preparedCloud, Date.now(), ctx);
        cloudDeducted = false;
      }
      return jsonResp(request, { ok: false, error: userCas.result?.error || 'Không thể lập Hội lúc này.' }, 400);
    }
    lockHeld = false;

    const base = guildBasePathSrv(gid);
    const curWeekKey = getGuildVnWeekKey(nowMs);
    const lv1 = GUILD_LEVELS_SRV[0];
    const metaObj = {
      id: gid,
      name,
      tag,
      icon,
      color,
      desc,
      mode,
      chatEnabled: true,
      xp: 0,
      leaderUid: user.uid,
      leaderShop: shopName,
      board: null,
      kickDayKey: '',
      kicksToday: 0,
      renamedAt: 0,
      lastChatId: 0,
      lastNewsId: 0,
      createdAt: nowMs,
      updatedAt: nowMs,
    };
    const weekObj = {
      key: curWeekKey,
      points: 0,
      leftPtsByUid: {},
      size: 15,
      progress: { served: 0, satisfied: 0, daily: 0, days: 0 },
      coopMask: 0,
      updatedAt: nowMs,
    };
    const perksObj = {
      fund: 0,
      fundTotal: 0,
      donors: {},
      owned: {},
      jobs: [],
      job: null,
      gold: null,
      ledger: [],
    };
    const restoredBase = userCas.result?.restoredBase || prof || {};
    const leaderMem = normalizeMemberRecordSrv(
      user.uid,
      {
        ...restoredBase,
        uid: user.uid,
        shop: shopName,
        level: verifiedLevel,
        role: 'leader',
        totalFund: 0,
        joinedAt: nowMs,
        seenAt: nowMs,
      },
      nowMs,
      gid,
    );
    const { needsPersist, ...cleanLeader } = leaderMem;

    const dirEntry = {
      id: gid,
      name,
      tag,
      icon,
      color,
      desc,
      mode,
      xp: 0,
      level: lv1.level,
      members: 1,
      slots: lv1.maxMembers,
      weekKey: curWeekKey,
      weekPts: 0,
      rankPts: 0,
      leaderUid: user.uid,
      createdAt: nowMs,
      activeAt: nowMs,
      updatedAt: nowMs,
    };

    await Promise.all([
      rtdbPut(env, `${base}/meta`, metaObj),
      rtdbPut(env, `${base}/week`, weekObj),
      rtdbPut(env, `${base}/perks`, perksObj),
      rtdbPut(env, `${base}/members/${user.uid}`, cleanLeader),
      rtdbPut(env, `guild/directory/${gid}`, dirEntry),
    ]);
    syncUserPublicGuildBadgeBg(env, user.uid, buildPublicGuildBadgeSrv({ ...metaObj, level: lv1.level }, cleanLeader, nowMs), ctx);

    if (userCas.result?.prevApplied) {
      cleanupUserAppliedGuildsBg(env, user.uid, userCas.result.prevApplied, ctx);
    }
    runBg(
      ctx,
      appendGuildFeedServer(
        env,
        gid,
        'news',
        {
          kind: 'sys',
          text: `🎊 Hội "${name}" [${tag}] đã chính thức thành lập bởi ${shopName}! Chia sẻ tag [${tag}] để mời bạn bè tham gia nhé.`,
          at: nowMs,
        },
        ctx,
      ).catch(() => null),
    );
    invalidateGuildPublicCache(gid, ctx);
    invalidateGuildDirectoryCache(ctx);

    return jsonResp(request, {
      ok: true,
      created: true,
      cost: user.isAdmin ? 0 : GUILD_CREATE_COST_SRV,
      ...(cloudSync ? { cloudSync } : {}),
      guild: {
        ...metaObj,
        level: lv1.level,
        slots: lv1.maxMembers,
        perkSlots: lv1.perkSlots,
        workshops: lv1.workshops,
        nextLevelXp: getGuildNextLevelXpSrv(1),
        memberCount: 1,
        kicksLeft: GUILD_KICK_PER_DAY_SRV,
      },
      serverTime: nowMs,
    });
  } catch (err) {
    if (tagReserved) {
      await rtdbCas(env, `guild/tags/${tag}`, (cur) => (cur === gid ? { __value: null } : { __abort: true })).catch(() => null);
    }
    if (cloudDeducted && preparedCloud) {
      await rollbackGuildCloudDeductionServer(env, user.uid, preparedCloud, Date.now(), ctx);
    }
    throw err;
  } finally {
    if (lockHeld) {
      await releaseGuildSpendLockServer(env, user.uid, spendLockId);
    }
  }
}

async function handleGuildSettings(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const rawMode = body.mode !== undefined ? body.mode : body.joinMode;
  let gid = '';
  if (user.isAdmin) {
    const { gid: userGid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
    gid = (isValidGuildIdSrv(body.guildId) ? String(body.guildId) : '') || userGid || '';
  } else {
    const staff = await requireGuildStaffServer(env, user, ctx);
    if (!staff.ok || staff.role !== 'leader') {
      return jsonResp(request, { ok: false, error: 'Chỉ Admin mới có quyền chỉnh sửa Cài đặt Hội.' }, 403);
    }
    const touchesAdminOnlySettings =
      body.icon !== undefined ||
      body.color !== undefined ||
      body.desc !== undefined ||
      body.chatEnabled !== undefined ||
      (rawMode !== 'open' && rawMode !== 'apply');
    if (touchesAdminOnlySettings) {
      return jsonResp(request, { ok: false, error: 'Chỉ Admin mới có quyền sử dụng Cài đặt Hội.' }, 403);
    }
    gid = staff.gid;
  }
  if (!gid) {
    return jsonResp(request, { ok: false, error: 'Bạn chưa ở trong Hội nào.' }, 400);
  }
  const base = guildBasePathSrv(gid);
  const nowMs = Date.now();
  const metaPatch = { updatedAt: nowMs };
  const dirPatch = { updatedAt: nowMs, activeAt: nowMs };

  if (user.isAdmin) {
    if (body.icon !== undefined && GUILD_VALID_ICONS_SRV.includes(body.icon)) {
      metaPatch.icon = body.icon;
      dirPatch.icon = body.icon;
    }
    if (body.color !== undefined && /^#[0-9a-fA-F]{6}$/.test(String(body.color))) {
      metaPatch.color = String(body.color);
      dirPatch.color = String(body.color);
    }
    if (body.desc !== undefined) {
      const cleanDesc = String(body.desc || '').replace(/\s+/g, ' ').trim().slice(0, GUILD_DESC_MAX_SRV);
      if (hasGuildBadWordSrv(cleanDesc)) {
        return jsonResp(request, { ok: false, error: 'Mô tả Hội chứa từ ngữ không phù hợp!' }, 400);
      }
      metaPatch.desc = cleanDesc;
      dirPatch.desc = cleanDesc;
    }
    if (typeof body.chatEnabled === 'boolean') {
      metaPatch.chatEnabled = body.chatEnabled;
    }
  }
  if (rawMode === 'open' || rawMode === 'apply') {
    metaPatch.mode = rawMode;
    dirPatch.mode = rawMode;
  }

  await Promise.all([
    rtdbPatch(env, `${base}/meta`, metaPatch),
    rtdbPatch(env, `guild/directory/${gid}`, dirPatch).catch(() => null),
  ]);
  invalidateGuildPublicCache(gid, ctx);
  invalidateGuildDirectoryCache(ctx);
  return jsonResp(request, { ok: true, serverTime: nowMs });
}

async function handleGuildRename(request, env, user, ctx) {
  const staff = await requireGuildStaffServer(env, user, ctx);
  if (!staff.ok || staff.role !== 'leader') {
    return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội mới có quyền đổi tên hoặc Tag Hội.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const newName = normalizeGuildNameSrv(body.name);
  const newTag = normalizeGuildTagSrv(body.tag);
  if (newName.length < GUILD_NAME_MIN_SRV || newName.length > GUILD_NAME_MAX_SRV || !isValidGuildNameCharsSrv(newName)) {
    return jsonResp(request, { ok: false, error: `Tên Hội cần từ ${GUILD_NAME_MIN_SRV} đến ${GUILD_NAME_MAX_SRV} ký tự chữ, số hoặc khoảng trắng!` }, 400);
  }
  if (newTag.length < GUILD_TAG_MIN_SRV || newTag.length > GUILD_TAG_MAX_SRV || !/^[A-Z0-9]+$/.test(newTag)) {
    return jsonResp(request, { ok: false, error: `Tag Hội cần ${GUILD_TAG_MIN_SRV}–${GUILD_TAG_MAX_SRV} ký tự chữ/số.` }, 400);
  }
  if (hasGuildBadWordSrv(newName) || hasGuildBadWordSrv(newTag)) {
    return jsonResp(request, { ok: false, error: 'Tên hoặc Tag Hội chứa từ ngữ không phù hợp!' }, 400);
  }

  const base = guildBasePathSrv(staff.gid);
  const nowMs = Date.now();
  const meta = await rtdbGet(env, `${base}/meta`).catch(() => null);
  if (!meta || typeof meta !== 'object' || !meta.name) {
    return jsonResp(request, { ok: false, error: 'Không tìm thấy dữ liệu Hội.' }, 404);
  }

  const oldName = String(meta.name || '');
  const oldTag = normalizeGuildTagSrv(meta.tag || '');
  if (newName === oldName && newTag === oldTag) {
    return jsonResp(request, { ok: false, error: 'Tên và Tag mới giống hệt hiện tại!' }, 400);
  }

  const lastRenamedAt = Math.max(0, Math.floor(Number(meta.renamedAt) || 0));
  if (!user.isAdmin && lastRenamedAt > 0 && nowMs - lastRenamedAt < GUILD_RENAME_GAP_MS_SRV) {
    const remainTxt = formatGuildRemainSrv(lastRenamedAt + GUILD_RENAME_GAP_MS_SRV - nowMs);
    return jsonResp(
      request,
      { ok: false, code: 'RENAME_COOLDOWN', error: `Hội vừa đổi tên/tag, cần đợi thêm ${remainTxt} mới đổi tiếp được!` },
      429,
    );
  }

  const spendLockId = `rn_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  let lockHeld = false;
  let newTagReserved = false;
  let cloudDeducted = false;
  let preparedCloud = null;
  let cloudSync = null;

  try {
    // 1. Khóa giao dịch nguyên tử & xác thực trừ trực tiếp 300 Vé Fruit trên bản lưu Cloud
    if (!user.isAdmin) {
      const lockCas = await acquireGuildSpendLockServer(env, user.uid, nowMs, spendLockId);
      if (!lockCas.committed) {
        return jsonResp(
          request,
          { ok: false, ...(lockCas.result?.code ? { code: lockCas.result.code } : {}), error: lockCas.result?.error || 'Đang xử lý giao dịch khác.' },
          lockCas.result?.status || 429,
        );
      }
      lockHeld = true;

      preparedCloud = await prepareGuildCloudDeductionServer(env, user.uid, { deductFruit: GUILD_RENAME_COST_SRV }, nowMs);
      if (!preparedCloud.ok) {
        return jsonResp(
          request,
          { ok: false, code: preparedCloud.code, error: preparedCloud.error },
          preparedCloud.status || 400,
        );
      }
    }

    // 2. Nếu đổi Tag -> giữ chỗ Tag mới nguyên tử trước khi trừ vé & sửa meta
    if (newTag !== oldTag) {
      const tagCas = await rtdbCas(env, `guild/tags/${newTag}`, (cur) => {
        if (cur && typeof cur === 'string' && cur !== staff.gid) return { __abort: true };
        return { __value: staff.gid };
      });
      if (!tagCas.committed) {
        return jsonResp(request, { ok: false, code: 'TAG_TAKEN', error: `Tag [${newTag}] đã có Hội khác sử dụng!` }, 409);
      }
      newTagReserved = true;
    }

    // 3. Ghi khoản trừ 300 Vé Fruit trực tiếp lên Firestore Cloud Save
    if (!user.isAdmin && preparedCloud) {
      cloudSync = await commitGuildCloudDeductionServer(env, user.uid, preparedCloud, ctx);
      cloudDeducted = true;
    }

    const tasks = [
      rtdbPatch(env, `${base}/meta`, { name: newName, tag: newTag, renamedAt: nowMs, updatedAt: nowMs }),
      rtdbPatch(env, `guild/directory/${staff.gid}`, { name: newName, tag: newTag, updatedAt: nowMs, activeAt: nowMs }).catch(() => null),
    ];
    if (newTag !== oldTag && oldTag) {
      tasks.push(
        rtdbCas(env, `guild/tags/${oldTag}`, (cur) => (cur === staff.gid ? { __value: null } : { __abort: true })).catch(() => null),
      );
    }
    await Promise.all(tasks);

    runBg(
      ctx,
      appendGuildFeedServer(
        env,
        staff.gid,
        'news',
        { kind: 'sys', text: `✏️ Chủ hội ${staff.shop} đã đổi tên Hội thành "${newName}" [${newTag}]!`, at: nowMs },
        ctx,
      ).catch(() => null),
    );
    invalidateGuildPublicCache(staff.gid, ctx);
    invalidateGuildDirectoryCache(ctx);

    return jsonResp(request, {
      ok: true,
      name: newName,
      tag: newTag,
      cost: user.isAdmin ? 0 : GUILD_RENAME_COST_SRV,
      ...(cloudSync ? { cloudSync } : {}),
      renamedAt: nowMs,
      serverTime: nowMs,
    });
  } catch (err) {
    if (newTagReserved && newTag !== oldTag) {
      await rtdbCas(env, `guild/tags/${newTag}`, (cur) => (cur === staff.gid ? { __value: null } : { __abort: true })).catch(() => null);
    }
    if (cloudDeducted && preparedCloud) {
      await rollbackGuildCloudDeductionServer(env, user.uid, preparedCloud, Date.now(), ctx);
    }
    throw err;
  } finally {
    if (lockHeld) {
      await releaseGuildSpendLockServer(env, user.uid, spendLockId);
    }
  }
}

async function handleGuildTransfer(request, env, user, ctx) {
  const staff = await requireGuildStaffServer(env, user, ctx);
  if (!staff.ok || staff.role !== 'leader') {
    return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội mới có quyền chuyển giao chức Chủ hội.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const targetUid = String(body.targetUid || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid) || targetUid === user.uid) {
    return jsonResp(request, { ok: false, error: 'Thành viên nhận quyền không hợp lệ.' }, 400);
  }
  const base = guildBasePathSrv(staff.gid);
  const nowMs = Date.now();
  // Chốt BXH tuần trước TRƯỚC khi đổi Chủ hội để khóa vĩnh viễn leaderUid nhận danh hiệu Top 1-3
  await finalizeGuildWeeklyRankingsServer(env, nowMs, ctx).catch(() => null);
  // Thăng chức nguyên tử cho thành viên nhận quyền trước khi hạ Chủ hội cũ (tránh hội mất Chủ hội nếu target vừa rời)
  const targetCas = await rtdbCas(env, `${base}/members/${targetUid}`, (cur) => {
    if (!cur || typeof cur !== 'object') return { __abort: true };
    return {
      __value: { ...cur, role: 'leader' },
      __result: { shop: String(cur.shop || 'Chủ Tiệm').slice(0, 40) },
    };
  });
  if (!targetCas.committed) {
    return jsonResp(request, { ok: false, error: 'Thành viên này không còn trong Hội.' }, 404);
  }
  const targetShop = targetCas.result?.shop || 'Chủ Tiệm';

  await Promise.all([
    rtdbPatch(env, `${base}/members/${user.uid}`, { role: 'member', seenAt: nowMs }),
    rtdbPatch(env, `${base}/meta`, { leaderUid: targetUid, leaderShop: targetShop, updatedAt: nowMs }),
    rtdbPatch(env, `guild/directory/${staff.gid}`, { leaderUid: targetUid, updatedAt: nowMs }).catch(() => null),
  ]);

  runBg(
    ctx,
    appendGuildFeedServer(
      env,
      staff.gid,
      'news',
      { kind: 'sys', text: `👑 ${staff.shop} đã chuyển giao chức Chủ Hội cho "${targetShop}"!`, at: nowMs },
      ctx,
    ).catch(() => null),
  );
  invalidateGuildPublicCache(staff.gid, ctx);
  invalidateGuildDirectoryCache(ctx);
  return jsonResp(request, { ok: true, newLeaderUid: targetUid, newLeaderShop: targetShop, serverTime: nowMs });
}

async function handleGuildJoin(request, env, user, ctx) {
  const [banned, body, resolved] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
    resolveUserGuildIdServer(env, user.uid, undefined, ctx),
  ]);
  if (banned) {
    return jsonResp(request, { ok: false, error: 'Tài khoản đã bị khóa.' }, 403);
  }
  const targetGid = String(body.guildId || '').trim();
  if (!isValidGuildIdSrv(targetGid)) {
    return jsonResp(request, { ok: false, error: 'Mã Hội cần tham gia không hợp lệ.' }, 400);
  }
  if (resolved.gid) {
    if (resolved.gid === targetGid) return jsonResp(request, { ok: true, alreadyMember: true, guildId: targetGid });
    return jsonResp(request, { ok: false, error: 'Bạn đang ở trong một Hội khác rồi!' }, 400);
  }

  const nowMs = Date.now();
  const userProf = resolved.prof || {};
  const lockUntil = Math.max(0, Math.floor(Number(userProf.leaveLockUntil) || 0));
  if (!user.isAdmin && lockUntil > nowMs) {
    const remainTxt = formatGuildRemainSrv(lockUntil - nowMs);
    return jsonResp(
      request,
      {
        ok: false,
        code: 'LEAVE_LOCK',
        leaveLockUntil: lockUntil,
        error: `Bạn vừa rời Hội, cần đợi thêm ${remainTxt} (khóa ${GUILD_LEAVE_LOCK_H_SRV} giờ) mới có thể vào lại!`,
      },
      429,
    );
  }

  const snap = await readGuildPublicSnapshot(env, targetGid, ctx, false);
  if (!snap.exists || !snap.meta) {
    return jsonResp(request, { ok: false, error: 'Hội này không còn tồn tại.' }, 404);
  }
  if (snap.memberCount >= snap.meta.slots) {
    return jsonResp(request, { ok: false, code: 'GUILD_FULL', error: `Hội đã đủ ${snap.meta.slots}/${snap.meta.slots} thành viên!` }, 400);
  }

  let verifiedLevel = Math.max(1, Math.floor(Number(body.level) || 1));
  let shopName = String(body.shopName || '').trim().slice(0, 40) || 'Tiệm Trái Cây';
  if (!user.isAdmin) {
    const accDoc = await readAccountDocServer(env, user.uid).catch(() => null);
    if (!accDoc) {
      return jsonResp(
        request,
        {
          ok: false,
          code: 'CLOUD_SAVE_REQUIRED',
          error: 'Vui lòng lưu tiến trình lên Cloud trước khi tham gia Hội Nhóm!',
        },
        400,
      );
    }
    verifiedLevel = Math.max(1, Math.floor(Number(accDoc.level) || 1));
    const verifiedDay = Math.max(1, Math.floor(Number(accDoc.day) || 1));
    if (accDoc.shopName) shopName = String(accDoc.shopName).trim().slice(0, 40);
    if (verifiedLevel < GUILD_MIN_LEVEL_SRV) {
      return jsonResp(
        request,
        {
          ok: false,
          code: 'LEVEL_REQUIRED',
          error: `Tiệm cần đạt tối thiểu Cấp ${GUILD_MIN_LEVEL_SRV} mới có thể tham gia Hội Nhóm!`,
        },
        403,
      );
    }
    if (verifiedDay < GUILD_MIN_DAY_SRV) {
      return jsonResp(
        request,
        {
          ok: false,
          code: 'DAY_REQUIRED',
          error: `Tiệm cần hoạt động tối thiểu ${GUILD_MIN_DAY_SRV} ngày game mới có thể tham gia Hội Nhóm!`,
        },
        403,
      );
    }
  }

  const base = guildBasePathSrv(targetGid);

  // Chế độ Cần duyệt -> ghi đơn xin gia nhập (tối đa 5 đơn đồng thời)
  if (snap.meta.mode === 'apply') {
    const { validIds, cleanMap } = pruneUserAppliedMapSrv(userProf.applied, nowMs);
    if (!cleanMap[targetGid] && validIds.length >= GUILD_APPLY_MAX_SRV) {
      const dirList = await readGuildDirectoryServer(env, ctx, false);
      const activeSet = new Set(dirList.map((g) => g.id));
      for (const gidItem of validIds) {
        if (!activeSet.has(gidItem)) delete cleanMap[gidItem];
      }
      if (Object.keys(cleanMap).length >= GUILD_APPLY_MAX_SRV) {
        return jsonResp(
          request,
          { ok: false, code: 'APPLY_LIMIT', error: `Bạn chỉ được gửi tối đa ${GUILD_APPLY_MAX_SRV} đơn xin vào Hội cùng lúc. Hãy hủy bớt đơn cũ nhé!` },
          400,
        );
      }
    }
    const appObj = { uid: user.uid, shop: shopName, level: verifiedLevel, createdAt: nowMs };
    cleanMap[targetGid] = nowMs;
    await Promise.all([
      rtdbPut(env, `${base}/apps/${user.uid}`, appObj),
      rtdbPatch(env, `guild/users/${user.uid}`, { applied: cleanMap }),
    ]);
    return jsonResp(request, { ok: true, applied: true, guildId: targetGid, application: appObj, serverTime: nowMs });
  }

  // Chế độ Vào tự do -> khóa guildId nguyên tử trên user, sau đó chèn nguyên tử vào members để không vượt giới hạn chỗ
  const userCas = await rtdbCas(env, `guild/users/${user.uid}`, (cur) => {
    const p = cur && typeof cur === 'object' ? { ...cur } : {};
    if (typeof p.guildId === 'string' && isValidGuildIdSrv(p.guildId)) {
      return { __abort: true, result: { error: 'Bạn đã gia nhập một Hội khác rồi!' } };
    }
    const lk = Math.max(0, Math.floor(Number(p.leaveLockUntil) || 0));
    if (!user.isAdmin && lk > nowMs) {
      return { __abort: true, result: { error: 'Bạn đang trong thời gian chờ 24h sau khi rời Hội.' } };
    }
    return {
      __value: { ...p, guildId: targetGid, applied: null },
      __result: { prevApplied: p.applied || null, restoredBase: p },
    };
  });
  if (!userCas.committed) {
    return jsonResp(request, { ok: false, error: userCas.result?.error || 'Không thể vào Hội lúc này.' }, 400);
  }

  const curWeekKey = getGuildVnWeekKey(nowMs);
  const restoredBase = userCas.result?.restoredBase || userProf;
  const scopedTotalFund =
    restoredBase.totalFundGuildId === targetGid ? Math.max(0, Math.floor(Number(restoredBase.totalFund) || 0)) : 0;
  const mem = normalizeMemberRecordSrv(
    user.uid,
    {
      ...restoredBase,
      uid: user.uid,
      shop: shopName,
      level: verifiedLevel,
      role: 'member',
      totalFund: scopedTotalFund,
      joinedAt: nowMs,
      seenAt: nowMs,
    },
    nowMs,
    targetGid,
  );
  const { needsPersist, ...cleanMem } = mem;

  const maxSlots = Math.max(1, Math.floor(Number(snap.meta.slots) || 20));
  const membersCas = await rtdbCas(env, `${base}/members`, (cur) => {
    const map = cur && typeof cur === 'object' ? { ...cur } : {};
    const curCount = Object.keys(map).length;
    if (!(user.uid in map) && curCount >= maxSlots) {
      return { __abort: true, result: { full: true, liveCount: curCount } };
    }
    map[user.uid] = cleanMem;
    return { __value: map, __result: { liveCount: Object.keys(map).length } };
  });

  if (!membersCas.committed) {
    await rtdbCas(env, `guild/users/${user.uid}`, (cur) => {
      if (!cur || typeof cur !== 'object' || cur.guildId !== targetGid) return { __abort: true };
      return { __value: { ...cur, guildId: '', applied: userCas.result?.prevApplied || null } };
    }).catch(() => null);
    if (membersCas.result?.full) {
      syncGuildDirectoryEntryBg(env, targetGid, { members: membersCas.result.liveCount, updatedAt: nowMs }, ctx, true);
      invalidateGuildPublicCache(targetGid, ctx);
      return jsonResp(request, { ok: false, code: 'GUILD_FULL', error: `Hội vừa đủ ${maxSlots}/${maxSlots} thành viên!` }, 400);
    }
    return jsonResp(request, { ok: false, error: 'Hội đang có nhiều người vào cùng lúc, vui lòng thử lại!' }, 409);
  }

  const joinWrites = [rtdbDelete(env, `${base}/apps/${user.uid}`).catch(() => null)];
  if (
    restoredBase.weekKey === curWeekKey &&
    restoredBase.weekGuildId === targetGid &&
    Number(restoredBase.weekPts || 0) > 0
  ) {
    joinWrites.push(
      adjustGuildWeekLeaverSrv(env, targetGid, user.uid, 0, true, curWeekKey, nowMs, ctx),
    );
  }
  await Promise.all(joinWrites);
  syncUserPublicGuildBadgeBg(env, user.uid, buildPublicGuildBadgeSrv(snap.meta, cleanMem, nowMs), ctx);
  if (userCas.result?.prevApplied) {
    cleanupUserAppliedGuildsBg(env, user.uid, userCas.result.prevApplied, ctx);
  }
  const newMemberCount = membersCas.result?.liveCount || snap.memberCount + 1;
  updateGuildWeekPeakSizeBg(env, targetGid, newMemberCount, curWeekKey, nowMs, ctx);
  syncGuildDirectoryEntryBg(env, targetGid, { members: newMemberCount, activeAt: nowMs, updatedAt: nowMs }, ctx, true);
  runBg(
    ctx,
    appendGuildFeedServer(
      env,
      targetGid,
      'news',
      { kind: 'sys', text: `👋 Chủ tiệm "${shopName}" vừa gia nhập Hội!`, at: nowMs },
      ctx,
    ).catch(() => null),
  );
  invalidateGuildPublicCache(targetGid, ctx);
  return jsonResp(request, { ok: true, joined: true, guildId: targetGid, serverTime: nowMs });
}

async function handleGuildCancelApp(request, env, user, ctx) {
  const body = await request.json().catch(() => ({}));
  const targetGid = String(body.guildId || '').trim();
  const userProf = await rtdbGet(env, `guild/users/${user.uid}`).catch(() => null);
  const applied = userProf?.applied && typeof userProf.applied === 'object' ? { ...userProf.applied } : {};

  if (targetGid && isValidGuildIdSrv(targetGid)) {
    delete applied[targetGid];
    await Promise.all([
      rtdbDelete(env, `${guildBasePathSrv(targetGid)}/apps/${user.uid}`).catch(() => null),
      rtdbPatch(env, `guild/users/${user.uid}`, { applied: Object.keys(applied).length > 0 ? applied : null }).catch(() => null),
    ]);
    return jsonResp(request, { ok: true, guildId: targetGid });
  }

  // Hủy toàn bộ đơn xin vào nếu không truyền guildId cụ thể
  const gids = Object.keys(applied).filter((g) => isValidGuildIdSrv(g));
  await Promise.all([
    ...gids.map((g) => rtdbDelete(env, `${guildBasePathSrv(g)}/apps/${user.uid}`).catch(() => null)),
    rtdbPatch(env, `guild/users/${user.uid}`, { applied: null }).catch(() => null),
  ]);
  return jsonResp(request, { ok: true });
}

async function handleGuildLeave(request, env, user, ctx) {
  const { gid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
  if (!gid) {
    return jsonResp(request, { ok: false, error: 'Bạn hiện chưa ở trong Hội.' }, 400);
  }
  const base = guildBasePathSrv(gid);
  const [mem, membersShallow] = await Promise.all([
    rtdbGet(env, `${base}/members/${user.uid}`).catch(() => null),
    rtdbGet(env, `${base}/members`, 'shallow=true').catch(() => null),
  ]);
  if (!mem || typeof mem !== 'object') {
    await rtdbPatch(env, `guild/users/${user.uid}`, { guildId: '' }).catch(() => null);
    return jsonResp(request, { ok: false, error: 'Bạn hiện chưa ở trong Hội.' }, 400);
  }
  const memberCount = membersShallow && typeof membersShallow === 'object' ? Object.keys(membersShallow).length : 1;
  if (mem.role === 'leader') {
    if (memberCount > 1) {
      return jsonResp(
        request,
        { ok: false, error: 'Chủ hội cần chuyển quyền Chủ hội cho thành viên khác trước khi rời Hội!' },
        400,
      );
    }
    return jsonResp(
      request,
      { ok: false, error: 'Hội chỉ còn mình bạn. Hãy dùng nút Giải tán Hội thay vì Rời hội.' },
      400,
    );
  }

  const nowMs = Date.now();
  const curWeekKey = getGuildVnWeekKey(nowMs);
  const norm = normalizeMemberRecordSrv(user.uid, mem, nowMs, gid);
  const lockUntil = nowMs + GUILD_LEAVE_LOCK_MS_SRV;
  const persistent = buildPersistentGuildUserRecordSrv(norm, lockUntil, nowMs, gid);

  const leaveTasks = [
    rtdbPatch(env, `guild/users/${user.uid}`, persistent),
    rtdbDelete(env, `${base}/members/${user.uid}`),
    rtdbDelete(env, `${base}/votes/${user.uid}`).catch(() => null),
    rtdbDelete(env, `${base}/perks/votes/${user.uid}`).catch(() => null),
  ];
  if (norm.weekKey === curWeekKey && norm.weekPts > 0 && norm.weekGuildId === gid) {
    leaveTasks.push(adjustGuildWeekLeaverSrv(env, gid, user.uid, norm.weekPts, false, curWeekKey, nowMs, ctx));
  }
  await Promise.all(leaveTasks);
  syncGuildDirectoryEntryBg(env, gid, { members: Math.max(1, memberCount - 1), updatedAt: nowMs }, ctx, true);
  runBg(
    ctx,
    appendGuildFeedServer(
      env,
      gid,
      'news',
      { kind: 'sys', text: `🚪 Chủ tiệm "${norm.shop}" đã rời khỏi Hội.`, at: nowMs },
      ctx,
    ).catch(() => null),
  );
  await invalidateGuildPublicCache(gid, ctx);
  return jsonResp(request, { ok: true, leaveLockUntil: lockUntil, serverTime: nowMs });
}

async function handleGuildDisband(request, env, user, ctx) {
  const [body, resolved] = await Promise.all([
    request.json().catch(() => ({})),
    resolveUserGuildIdServer(env, user.uid, undefined, ctx),
  ]);
  const { gid } = resolved;
  if (!gid) {
    return jsonResp(request, { ok: false, error: 'Bạn hiện chưa ở trong Hội nào.' }, 400);
  }
  const base = guildBasePathSrv(gid);
  const [meta, mem, membersShallow, perksRaw] = await Promise.all([
    rtdbGet(env, `${base}/meta`).catch(() => null),
    rtdbGet(env, `${base}/members/${user.uid}`).catch(() => null),
    rtdbGet(env, `${base}/members`, 'shallow=true').catch(() => null),
    rtdbGet(env, `${base}/perks`).catch(() => null),
  ]);
  if (!meta || typeof meta !== 'object' || !meta.name) {
    return jsonResp(request, { ok: false, error: 'Hội này không còn tồn tại.' }, 404);
  }
  if (!mem || mem.role !== 'leader') {
    return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội mới có quyền giải tán Hội.' }, 403);
  }
  const memberCount = membersShallow && typeof membersShallow === 'object' ? Object.keys(membersShallow).length : 1;
  if (memberCount > 1) {
    return jsonResp(
      request,
      { ok: false, error: 'Không thể giải tán khi Hội vẫn còn thành viên khác. Hãy chuyển quyền Chủ hội hoặc mời họ ra trước!' },
      400,
    );
  }
  const curFund = Math.max(0, Math.floor(Number(perksRaw?.fund) || 0));
  if (curFund >= GUILD_DISBAND_MIN_SRV && !body.confirmFundLoss) {
    return jsonResp(
      request,
      {
        ok: false,
        code: 'FUND_LOSS_CONFIRM',
        fund: curFund,
        error: `Quỹ Hội vẫn còn ${curFund.toLocaleString('vi-VN')} Vé Fruit chưa dùng. Giải tán sẽ mất toàn bộ Quỹ Hội này!`,
      },
      400,
    );
  }

  const nowMs = Date.now();
  const guildName = String(meta.name || 'Hội Chủ Tiệm').slice(0, GUILD_NAME_MAX_SRV);
  const tag = normalizeGuildTagSrv(meta.tag || '');
  const norm = normalizeMemberRecordSrv(user.uid, mem, nowMs, gid);
  const persistent = buildPersistentGuildUserRecordSrv(norm, 0, nowMs, gid);

  // Giữ lại ${base}/history để cựu thành viên vẫn mở được Rương tuần trước (cron tự dọn lịch sử cũ > 6 tuần)
  const tasks = [
    rtdbPatch(env, `guild/users/${user.uid}`, persistent),
    rtdbDelete(env, `${base}/meta`).catch(() => null),
    rtdbDelete(env, `${base}/week`).catch(() => null),
    rtdbDelete(env, `${base}/perks`).catch(() => null),
    rtdbDelete(env, `${base}/members`).catch(() => null),
    rtdbDelete(env, `${base}/apps`).catch(() => null),
    rtdbDelete(env, `${base}/votes`).catch(() => null),
    rtdbDelete(env, `${base}/chat`).catch(() => null),
    rtdbDelete(env, `${base}/news`).catch(() => null),
    rtdbDelete(env, `guild/directory/${gid}`).catch(() => null),
  ];
  if (tag) {
    tasks.push(
      rtdbCas(env, `guild/tags/${tag}`, (cur) => (cur === gid ? { __value: null } : { __abort: true })).catch(() => null),
    );
  }
  await Promise.all(tasks);
  _guildChatRamMap.delete(gid);
  _guildNewsRamMap.delete(gid);
  await invalidateGuildPublicCache(gid, ctx);
  invalidateGuildDirectoryCache(ctx);
  return jsonResp(request, { ok: true, disbanded: true, name: guildName });
}

async function handleGuildCheer(request, env, user, ctx) {
  const { gid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
  if (!gid) {
    return jsonResp(request, { ok: false, error: 'Bạn chưa gia nhập Hội.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const targetUid = String(body.targetUid || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid) || targetUid === user.uid) {
    return jsonResp(request, { ok: false, error: 'Thành viên mục tiêu không hợp lệ.' }, 400);
  }
  const base = guildBasePathSrv(gid);
  const targetMem = await rtdbGet(env, `${base}/members/${targetUid}`).catch(() => null);
  if (!targetMem || typeof targetMem !== 'object') {
    return jsonResp(request, { ok: false, error: 'Người chơi này không còn trong Hội.' }, 404);
  }

  const nowMs = Date.now();
  const memCas = await rtdbCas(env, `${base}/members/${user.uid}`, (cur) => {
    if (!cur || typeof cur !== 'object') return { __abort: true, result: { error: 'Bạn chưa gia nhập Hội.' } };
    const norm = normalizeMemberRecordSrv(user.uid, cur, nowMs, gid);
    if (norm.weekPtsLocked) {
      return {
        __abort: true,
        result: { error: 'Tuần này bạn đã ghi điểm ở hội khác rồi — đợi thứ 2 (00:00 VN) để góp điểm cho hội mới!' },
      };
    }
    if (norm.dayLikedUids.includes(targetUid)) {
      return { __abort: true, result: { error: 'Hôm nay bạn đã Thích tiệm của thành viên này rồi!' } };
    }
    norm.dayLikedUids = [...norm.dayLikedUids, targetUid].slice(-40);
    norm.dayLikes += 1;
    norm.seenAt = nowMs;
    let socialCompletedNow = false;
    if (!norm.daySocialDone && norm.dayLikes >= GUILD_SOCIAL_LIKES_SRV) {
      norm.daySocialDone = true;
      norm.weekPts += GUILD_SOCIAL_PTS_SRV;
      socialCompletedNow = true;
    }
    const { needsPersist, ...clean } = norm;
    return {
      __value: clean,
      __result: { count: norm.dayLikes, socialCompletedNow },
    };
  });

  if (!memCas.committed) {
    return jsonResp(request, { ok: false, error: memCas.result?.error || 'Không thể thả thích lúc này.' }, 400);
  }

  const ptsDelta = memCas.result.socialCompletedNow ? GUILD_SOCIAL_PTS_SRV : 0;
  if (ptsDelta > 0) {
    await addGuildWeekProgressServer(
      env,
      gid,
      { points: ptsDelta, exp: 0 },
      nowMs,
      ctx,
      { invalidateCache: false },
    );
  }
  return jsonResp(request, {
    ok: true,
    count: memCas.result.count,
    socialCompletedNow: memCas.result.socialCompletedNow,
    ptsEarned: ptsDelta,
    serverTime: nowMs,
  });
}

async function handleGuildClaimChest(request, env, user, ctx) {
  const [{ gid, prof }, body] = await Promise.all([
    resolveUserGuildIdServer(env, user.uid, undefined, ctx),
    request.json().catch(() => ({})),
  ]);
  const weekKey = String(body.weekKey || '').trim();
  const reqChestId = String(body.chestId || '').trim();
  if (!/^\d{4}-W\d{2}$/.test(weekKey)) {
    return jsonResp(request, { ok: false, error: 'Mã tuần không hợp lệ.' }, 400);
  }
  const nowMs = Date.now();
  const recordPath = gid ? `${guildBasePathSrv(gid)}/members/${user.uid}` : `guild/users/${user.uid}`;
  const curRecRaw = gid ? await rtdbGet(env, recordPath).catch(() => null) : prof;
  if (!curRecRaw || typeof curRecRaw !== 'object') {
    return jsonResp(request, { ok: false, error: 'Không tìm thấy dữ liệu Rương hội của bạn.' }, 404);
  }
  const previewNorm = normalizeMemberRecordSrv(user.uid, curRecRaw, nowMs, gid || '');
  const pendInfo = previewNorm?.pendingClaims?.[weekKey];
  const histGid = pendInfo && isValidGuildIdSrv(pendInfo.guildId) ? pendInfo.guildId : gid;
  if (!histGid) {
    return jsonResp(request, { ok: false, error: 'Tuần này không có Rương hội để nhận.' }, 404);
  }

  const hist = await rtdbGet(env, `${guildBasePathSrv(histGid)}/history/${weekKey}`).catch(() => null);
  if (!hist || typeof hist !== 'object' || Number(hist.chestIdx) < 0) {
    return jsonResp(request, { ok: false, error: 'Tuần này không có Rương hội để nhận.' }, 404);
  }
  const maxChestIdx = Math.min(GUILD_CHESTS_SRV.length - 1, Math.floor(Number(hist.chestIdx)));
  let targetIdx = maxChestIdx;
  if (reqChestId) {
    const foundIdx = GUILD_CHESTS_SRV.findIndex((c) => c.id === reqChestId);
    if (foundIdx < 0 || foundIdx > maxChestIdx) {
      return jsonResp(request, { ok: false, error: 'Rương hội này chưa được mở khóa trong tuần đó.' }, 400);
    }
    targetIdx = foundIdx;
  }
  const chest = GUILD_CHESTS_SRV[targetIdx];
  const grantId = `chest:${weekKey}:${chest.id}`;

  const memCas = await rtdbCas(env, recordPath, (cur) => {
    if (!cur || typeof cur !== 'object') return { __abort: true, result: { error: 'Không tìm thấy hồ sơ nhận rương.' } };
    const norm = normalizeMemberRecordSrv(user.uid, cur, nowMs, gid || '');
    if (norm.claimedWeeks[weekKey]) {
      return { __abort: true, result: { error: 'Bạn đã nhận hết Rương hội tuần này rồi!' } };
    }
    const claimedList = Array.isArray(norm.claimedChests?.[weekKey]) ? [...norm.claimedChests[weekKey]] : [];
    if (claimedList.includes(chest.id)) {
      return { __abort: true, result: { error: `Bạn đã nhận ${chest.name} tuần này rồi!` } };
    }
    const pend = norm.pendingClaims[weekKey];
    if (!pend || Number(pend.pts || 0) < GUILD_MIN_CHEST_PTS_SRV) {
      return {
        __abort: true,
        result: { error: `Bạn cần tối thiểu ${GUILD_MIN_CHEST_PTS_SRV} điểm trong tuần ${weekKey} để mở rương.` },
      };
    }
    if (pend.stayedInGuild === false) {
      return {
        __abort: true,
        result: { error: 'Bạn đã rời/đổi hội trước khi chốt tuần 00:00 Thứ Hai nên không đủ điều kiện nhận rương.' },
      };
    }
    claimedList.push(chest.id);
    norm.claimedChests = { ...(norm.claimedChests || {}), [weekKey]: claimedList };
    const allUnlockedIds = GUILD_CHESTS_SRV.slice(0, maxChestIdx + 1).map((c) => c.id);
    if (allUnlockedIds.every((id) => claimedList.includes(id))) {
      norm.claimedWeeks[weekKey] = nowMs;
    }
    norm.coins += chest.reward.coins;
    if (chest.reward.money > 0 || chest.reward.fruit > 0) {
      norm.unclaimedGrants = appendGuildUnclaimedGrantSrv(
        norm.unclaimedGrants,
        { id: grantId, money: chest.reward.money, fruit: chest.reward.fruit, label: chest.name, at: nowMs },
        nowMs,
      );
    }
    norm.seenAt = nowMs;
    if (gid) {
      const { needsPersist, ...clean } = norm;
      return { __value: clean, __result: { coins: norm.coins } };
    }
    return {
      __value: {
        ...cur,
        coins: norm.coins,
        claimedWeeks: norm.claimedWeeks,
        claimedChests: norm.claimedChests,
        unclaimedGrants: norm.unclaimedGrants,
      },
      __result: { coins: norm.coins },
    };
  });

  if (!memCas.committed) {
    return jsonResp(request, { ok: false, error: memCas.result?.error || 'Không thể nhận quà lúc này.' }, 400);
  }

  await recordServerGrant(env, user.uid, chest.reward.money, chest.reward.fruit);
  return jsonResp(request, {
    ok: true,
    weekKey,
    chestId: chest.id,
    chestName: chest.name,
    grantId,
    reward: chest.reward,
    coins: memCas.result.coins,
    serverTime: nowMs,
  });
}

async function handleGuildClaimRank(request, env, user, ctx) {
  const [{ gid, prof }, body] = await Promise.all([
    resolveUserGuildIdServer(env, user.uid, undefined, ctx),
    request.json().catch(() => ({})),
  ]);
  const weekKey = String(body.weekKey || '').trim();
  if (!/^\d{4}-W\d{2}$/.test(weekKey)) {
    return jsonResp(request, { ok: false, error: 'Mã tuần không hợp lệ.' }, 400);
  }

  const nowMs = Date.now();
  const base = gid ? guildBasePathSrv(gid) : '';
  const recentWeeks = [];
  for (let i = 1; i <= GUILD_RANK_CLAIM_WEEKS_SRV; i++) {
    recentWeeks.push(getGuildVnWeekKey(nowMs - i * 7 * 86400000));
  }
  if (!recentWeeks.includes(weekKey)) {
    return jsonResp(request, { ok: false, error: `Quà Top BXH tuần ${weekKey} đã quá hạn nhận (tối đa ${GUILD_RANK_CLAIM_WEEKS_SRV} tuần).` }, 400);
  }

  let rankHist = await readGuildRankHistoryWeekSrv(env, weekKey, nowMs);
  if (!rankHist && weekKey === recentWeeks[0]) {
    rankHist = await finalizeGuildWeeklyRankingsServer(env, nowMs, ctx).catch(() => null);
  }
  if (!rankHist || !Array.isArray(rankHist.rows)) {
    return jsonResp(request, { ok: false, error: 'Chưa có bảng chốt hạng BXH cho tuần này.' }, 404);
  }

  const recordPath = gid ? `${base}/members/${user.uid}` : `guild/users/${user.uid}`;
  const curRecRaw = gid ? await rtdbGet(env, recordPath).catch(() => null) : prof;
  if (!curRecRaw || typeof curRecRaw !== 'object') {
    return jsonResp(request, { ok: false, error: 'Không tìm thấy dữ liệu thưởng BXH của bạn.' }, 404);
  }
  const previewNorm = normalizeMemberRecordSrv(user.uid, curRecRaw, nowMs, gid || '');
  const pendPreview = previewNorm?.pendingClaims?.[weekKey];
  const pendGidPreview = pendPreview && isValidGuildIdSrv(pendPreview.guildId) ? pendPreview.guildId : gid;
  const rowPreview = pendGidPreview ? rankHist.rows.find((r) => r && r.gid === pendGidPreview) : null;
  if (!rowPreview) {
    return jsonResp(request, { ok: false, error: `Hội của bạn không nằm trong Top ${GUILD_RANK_COINS_SRV.length} BXH tuần ${weekKey}.` }, 404);
  }

  // Khóa hạn danh hiệu theo tuần chốt hạng (hết 23:59 Chủ Nhật tuần kế tiếp tuần đạt Top), không kéo dài khi nhận muộn
  const wonWeekStartMs = getGuildWeekStartMsFromKeySrv(weekKey);
  const titleExpiresAt = wonWeekStartMs > 0 ? wonWeekStartMs + 14 * 86400000 : getGuildVnWeekStartMsSrv(nowMs) + 7 * 86400000;
  const memCas = await rtdbCas(env, recordPath, (cur) => {
    if (!cur || typeof cur !== 'object') return { __abort: true, result: { error: 'Không tìm thấy hồ sơ nhận thưởng.' } };
    const norm = normalizeMemberRecordSrv(user.uid, cur, nowMs, gid || '');
    if (norm.claimedRankWeeks[weekKey]) {
      return { __abort: true, result: { error: 'Bạn đã nhận thưởng Top BXH tuần này rồi!' } };
    }
    const pend = norm.pendingClaims[weekKey];
    if (!pend || Number(pend.pts || 0) < GUILD_MIN_CHEST_PTS_SRV) {
      return {
        __abort: true,
        result: { error: `Cần tối thiểu ${GUILD_MIN_CHEST_PTS_SRV} điểm tuần ${weekKey} để nhận quà Top BXH.` },
      };
    }
    if (pend.stayedInGuild === false) {
      return {
        __abort: true,
        result: { error: 'Bạn đã rời/đổi hội trước khi chốt tuần 00:00 Thứ Hai nên không đủ điều kiện nhận quà Top BXH.' },
      };
    }
    const pendGid = isValidGuildIdSrv(pend.guildId) ? pend.guildId : gid;
    const row = pendGid ? rankHist.rows.find((r) => r && r.gid === pendGid) : null;
    if (!row) {
      return { __abort: true, result: { error: `Hội không nằm trong Top ${GUILD_RANK_COINS_SRV.length} tuần ${weekKey}.` } };
    }
    const snapLeadUid = typeof row.leaderUid === 'string' && row.leaderUid ? row.leaderUid : '';
    const isLeaderClaim = snapLeadUid
      ? snapLeadUid === user.uid
      : Boolean(
          gid &&
            pendGid === gid &&
            (typeof pend.role === 'string' ? pend.role === 'leader' : norm.role === 'leader'),
        );
    const rewardDef = getGuildRankRewardForPlaceSrv(row.rank, isLeaderClaim);
    norm.claimedRankWeeks[weekKey] = nowMs;
    norm.coins += rewardDef.coins;
    let grantedTitle = null;
    if (rewardDef.title && titleExpiresAt > nowMs) {
      grantedTitle = {
        ...rewardDef.title,
        expiresAt: titleExpiresAt,
        weekKey,
        ...(row.tag ? { tag: normalizeGuildTagSrv(row.tag) } : {}),
      };
      const merged = pruneOwnedRankTitlesSrv([...(norm.ownedRankTitles || []), grantedTitle], nowMs);
      norm.ownedRankTitles = merged;
      norm.rankTitle = grantedTitle;
    }
    norm.seenAt = nowMs;
    if (gid) {
      const { needsPersist, ...clean } = norm;
      return {
        __value: clean,
        __result: {
          coins: norm.coins,
          coinsGain: rewardDef.coins,
          rank: row.rank,
          guildName: row.name,
          title: grantedTitle,
        },
      };
    }
    return {
      __value: {
        ...cur,
        coins: norm.coins,
        claimedRankWeeks: norm.claimedRankWeeks,
        ...(grantedTitle ? { rankTitle: norm.rankTitle, ownedRankTitles: norm.ownedRankTitles } : {}),
      },
      __result: {
        coins: norm.coins,
        coinsGain: rewardDef.coins,
        rank: row.rank,
        guildName: row.name,
        title: grantedTitle,
      },
    };
  });

  if (!memCas.committed) {
    return jsonResp(request, { ok: false, error: memCas.result?.error || 'Không thể nhận quà BXH lúc này.' }, 400);
  }
  if (gid && memCas.result?.title) {
    invalidateGuildPublicCache(gid, ctx);
    const metaForBadge = await rtdbGet(env, `${base}/meta`).catch(() => null);
    if (metaForBadge) {
      syncUserPublicGuildBadgeBg(env, user.uid, buildPublicGuildBadgeSrv(metaForBadge, { ...previewNorm, rankTitle: memCas.result.title }, nowMs), ctx);
    }
  }
  return jsonResp(request, {
    ok: true,
    weekKey,
    rank: memCas.result.rank,
    guildName: memCas.result.guildName,
    coinsGain: memCas.result.coinsGain,
    coins: memCas.result.coins,
    title: memCas.result.title,
    serverTime: nowMs,
  });
}

async function handleGuildDonate(request, env, user, ctx) {
  const { gid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
  if (!gid) {
    return jsonResp(request, { ok: false, error: 'Bạn chưa gia nhập Hội.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const kind = body.kind === 'fund' ? 'fund' : 'xp';
  const amount = Math.floor(Number(body.amount) || 0);
  const maxPerCall = kind === 'fund' ? GUILD_WEEKLY_FUND_CAP_SRV : GUILD_WEEKLY_DONATE_CAP_SRV;
  if (!Number.isFinite(amount) || amount < 10 || amount > maxPerCall) {
    return jsonResp(request, { ok: false, error: `Số Vé Fruit đóng góp mỗi lần từ 10 đến ${maxPerCall.toLocaleString('vi-VN')} vé.` }, 400);
  }
  const nowMs = Date.now();
  const base = guildBasePathSrv(gid);

  const validateMemberCap = (rawMem) => {
    if (!rawMem || typeof rawMem !== 'object') {
      return { ok: false, status: 403, error: 'Bạn chưa gia nhập Hội.' };
    }
    const norm = normalizeMemberRecordSrv(user.uid, rawMem, nowMs, gid);
    if (kind === 'xp') {
      if (norm.weekPtsLocked) {
        return {
          ok: false,
          status: 400,
          error: 'Tuần này bạn đã ghi điểm ở hội khác rồi — đợi thứ 2 (00:00 VN) để góp EXP & điểm cho hội mới!',
        };
      }
      if (norm.weekDonated + amount > GUILD_WEEKLY_DONATE_CAP_SRV) {
        return {
          ok: false,
          status: 400,
          error: `Vượt hạn mức góp EXP tuần (${GUILD_WEEKLY_DONATE_CAP_SRV.toLocaleString('vi-VN')} Vé Fruit/tuần).`,
        };
      }
    } else if (norm.weekFund + amount > GUILD_WEEKLY_FUND_CAP_SRV) {
      return {
        ok: false,
        status: 400,
        error: `Vượt hạn mức góp Quỹ tuần (${GUILD_WEEKLY_FUND_CAP_SRV.toLocaleString('vi-VN')} Vé Fruit/tuần).`,
      };
    }
    return { ok: true };
  };

  const rawMemPre = await rtdbGet(env, `${base}/members/${user.uid}`).catch(() => null);
  const preCheck = validateMemberCap(rawMemPre);
  if (!preCheck.ok) {
    return jsonResp(request, { ok: false, error: preCheck.error }, preCheck.status || 400);
  }

  const spendLockId = `dn_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  let lockHeld = false;
  let cloudDeducted = false;
  let preparedCloud = null;
  let cloudSync = null;

  try {
    if (!user.isAdmin) {
      const lockCas = await acquireGuildSpendLockServer(env, user.uid, nowMs, spendLockId);
      if (!lockCas.committed) {
        return jsonResp(
          request,
          { ok: false, ...(lockCas.result?.code ? { code: lockCas.result.code } : {}), error: lockCas.result?.error || 'Đang xử lý giao dịch khác.' },
          lockCas.result?.status || 429,
        );
      }
      lockHeld = true;

      // Kiểm tra lại hạn mức tuần bên trong khóa giao dịch trước khi trừ Cloud Save
      const rawMemInLock = await rtdbGet(env, `${base}/members/${user.uid}`).catch(() => null);
      const lockCapCheck = validateMemberCap(rawMemInLock);
      if (!lockCapCheck.ok) {
        return jsonResp(request, { ok: false, error: lockCapCheck.error }, lockCapCheck.status || 400);
      }

      preparedCloud = await prepareGuildCloudDeductionServer(env, user.uid, { deductFruit: amount }, nowMs);
      if (!preparedCloud.ok) {
        return jsonResp(
          request,
          { ok: false, code: preparedCloud.code, error: preparedCloud.error },
          preparedCloud.status || 400,
        );
      }

      cloudSync = await commitGuildCloudDeductionServer(env, user.uid, preparedCloud, ctx);
      cloudDeducted = true;
    }

    const opId = sanitizeGuildOpIdSrv(body.operationId);
    const memCas = await rtdbCas(env, `${base}/members/${user.uid}`, (cur) => {
      if (!cur || typeof cur !== 'object') return { __abort: true, result: { error: 'Bạn chưa gia nhập Hội.' } };
      const norm = normalizeMemberRecordSrv(user.uid, cur, nowMs, gid);
      if (opId) {
        if ((norm.lastOpIds || []).includes(opId)) {
          return { __abort: true, result: { duplicate: true, error: 'Giao dịch này đã được xử lý rồi.' } };
        }
        norm.lastOpIds = [...(norm.lastOpIds || []), opId].slice(-6);
      }
      if (kind === 'xp') {
        if (norm.weekPtsLocked) {
          return {
            __abort: true,
            result: { error: 'Tuần này bạn đã ghi điểm ở hội khác rồi — đợi thứ 2 (00:00 VN) để góp EXP & điểm cho hội mới!' },
          };
        }
        if (norm.weekDonated + amount > GUILD_WEEKLY_DONATE_CAP_SRV) {
          return {
            __abort: true,
            result: { error: `Vượt hạn mức góp EXP tuần (${GUILD_WEEKLY_DONATE_CAP_SRV.toLocaleString('vi-VN')} Vé Fruit/tuần).` },
          };
        }
        const expGain = Math.floor(amount / GUILD_COUPON_PER_EXP_SRV);
        const ptsGain = Math.floor(amount / GUILD_COUPON_PER_PTS_SRV);
        norm.weekDonated += amount;
        norm.weekPts += ptsGain;
        norm.seenAt = nowMs;
        const { needsPersist, ...clean } = norm;
        return { __value: clean, __result: { ptsGain, expGain, shop: norm.shop } };
      }
      if (norm.weekFund + amount > GUILD_WEEKLY_FUND_CAP_SRV) {
        return {
          __abort: true,
          result: { error: `Vượt hạn mức góp Quỹ tuần (${GUILD_WEEKLY_FUND_CAP_SRV.toLocaleString('vi-VN')} Vé Fruit/tuần).` },
        };
      }
      norm.weekFund += amount;
      norm.totalFund += amount;
      norm.seenAt = nowMs;
      const { needsPersist, ...clean } = norm;
      return { __value: clean, __result: { ptsGain: 0, expGain: 0, shop: norm.shop, totalFund: norm.totalFund } };
    });

    if (!memCas.committed) {
      if (cloudDeducted && preparedCloud) {
        await rollbackGuildCloudDeductionServer(env, user.uid, preparedCloud, Date.now(), ctx);
        cloudDeducted = false;
      }
      return jsonResp(
        request,
        { ok: false, error: memCas.result?.error || 'Không thể đóng góp lúc này.' },
        memCas.result?.duplicate ? 409 : 400,
      );
    }

    if (kind === 'fund') {
      await rtdbCas(env, `${base}/perks`, (cur) => {
        const p = cur && typeof cur === 'object' ? { ...cur } : { fund: 0, fundTotal: 0, donors: {}, owned: {}, jobs: [], job: null, gold: null, ledger: [] };
        const prevFund = Math.max(0, Math.floor(Number(p.fund) || 0));
        p.fund = prevFund + amount;
        p.fundTotal = Math.max(prevFund, Math.floor(Number(p.fundTotal) || 0)) + amount;
        const donorsObj = p.donors && typeof p.donors === 'object' ? { ...p.donors } : {};
        const prevEntry = donorsObj[user.uid] && typeof donorsObj[user.uid] === 'object' ? donorsObj[user.uid] : null;
        const nextTotal = Math.max(
          Math.floor(Number(memCas.result?.totalFund) || 0),
          Math.floor(Number(prevEntry?.total) || 0) + amount,
        );
        donorsObj[user.uid] = { shop: memCas.result.shop, total: nextTotal, at: nowMs };
        const donorEntries = Object.entries(donorsObj);
        if (donorEntries.length > 80) {
          donorEntries.sort((a, b) => (Number(b[1]?.total) || 0) - (Number(a[1]?.total) || 0));
          const trimmed = {};
          for (const [k, v] of donorEntries.slice(0, 80)) trimmed[k] = v;
          p.donors = trimmed;
        } else {
          p.donors = donorsObj;
        }
        const ledger = Array.isArray(p.ledger) ? [...p.ledger] : [];
        ledger.push({ type: 'in', who: memCas.result.shop, uid: user.uid, amount, note: 'Góp Quỹ Hội', at: nowMs });
        p.ledger = ledger.slice(-40);
        return { __value: p };
      });
      invalidateGuildPublicCache(gid, ctx);
    } else {
      await addGuildWeekProgressServer(
        env,
        gid,
        { points: memCas.result.ptsGain, exp: memCas.result.expGain },
        nowMs,
        ctx,
        { invalidateCache: true, ptsExp: false },
      );
    }
    return jsonResp(request, {
      ok: true,
      kind,
      amount,
      ptsGain: memCas.result.ptsGain,
      expGain: memCas.result.expGain,
      ...(cloudSync ? { cloudSync } : {}),
      serverTime: nowMs,
    });
  } catch (err) {
    if (cloudDeducted && preparedCloud) {
      await rollbackGuildCloudDeductionServer(env, user.uid, preparedCloud, Date.now(), ctx);
    }
    throw err;
  } finally {
    if (lockHeld) {
      await releaseGuildSpendLockServer(env, user.uid, spendLockId);
    }
  }
}

async function handleGuildShopBuy(request, env, user, ctx) {
  const { gid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
  if (!gid) {
    return jsonResp(request, { ok: false, error: 'Bạn chưa gia nhập Hội.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const itemId = String(body.itemId || '').trim();
  const item = GUILD_SHOP_SRV[itemId];
  if (!item) {
    return jsonResp(request, { ok: false, error: 'Vật phẩm cửa hàng không tồn tại.' }, 400);
  }
  const nowMs = Date.now();
  const base = guildBasePathSrv(gid);
  const meta = await rtdbGet(env, `${base}/meta`).catch(() => null);
  const guildLv = computeGuildLevelSrv(meta?.xp || 0).level;
  const reqLv = Math.max(1, Math.floor(Number(item.minGuildLevel) || 1));
  if (guildLv < reqLv) {
    return jsonResp(request, { ok: false, error: `Mở ở Hội Cấp ${reqLv} (hiện Hội Cấp ${guildLv}).` }, 403);
  }

  const isCosmetic = item.kind === 'badge' || item.kind === 'frame' || item.kind === 'bubble' || item.kind === 'flag';
  const utilGrantId = item.kind === 'util' && item.grant ? `util:${itemId}:${nowMs.toString(36)}` : '';
  const memCas = await rtdbCas(env, `${base}/members/${user.uid}`, (cur) => {
    if (!cur || typeof cur !== 'object') return { __abort: true, result: { error: 'Bạn chưa gia nhập Hội.' } };
    const norm = normalizeMemberRecordSrv(user.uid, cur, nowMs, gid);
    if (norm.coins < item.cost) {
      return { __abort: true, result: { error: `Cần ${item.cost} Xu hội (bạn đang có ${norm.coins} Xu).` } };
    }
    if (isCosmetic) {
      if (norm.ownedShop.includes(itemId)) {
        return { __abort: true, result: { error: 'Bạn đã sở hữu vật phẩm này rồi!' } };
      }
      norm.coins -= item.cost;
      norm.ownedShop = [...norm.ownedShop, itemId];
      if (item.kind === 'badge') norm.equippedBadge = itemId;
      if (item.kind === 'frame') norm.equippedFrame = itemId;
      if (item.kind === 'bubble') norm.equippedBubble = itemId;
      if (item.kind === 'flag') norm.equippedFlag = itemId;
    } else {
      const boughtCount = Math.max(0, Math.floor(Number(norm.shopBuys[itemId]) || 0));
      if (item.weeklyLimit && boughtCount >= item.weeklyLimit) {
        return { __abort: true, result: { error: `Đã đạt giới hạn ${item.weeklyLimit} lần/tuần cho gói này!` } };
      }
      norm.coins -= item.cost;
      norm.shopBuys = { ...norm.shopBuys, [itemId]: boughtCount + 1 };
      if (utilGrantId && item.grant && (item.grant.money > 0 || item.grant.fruit > 0)) {
        norm.unclaimedGrants = appendGuildUnclaimedGrantSrv(
          norm.unclaimedGrants,
          { id: utilGrantId, money: item.grant.money || 0, fruit: item.grant.fruit || 0, label: item.name, at: nowMs },
          nowMs,
        );
      }
    }
    norm.seenAt = nowMs;
    const { needsPersist, ...clean } = norm;
    return { __value: clean, __result: { coins: norm.coins, mem: clean } };
  });

  if (!memCas.committed) {
    return jsonResp(request, { ok: false, error: memCas.result?.error || 'Không thể đổi vật phẩm.' }, 400);
  }

  if (item.kind === 'util' && item.grant) {
    await recordServerGrant(env, user.uid, item.grant.money || 0, item.grant.fruit || 0);
  } else if (isCosmetic) {
    invalidateGuildPublicCache(gid, ctx);
    if (meta && memCas.result?.mem) {
      syncUserPublicGuildBadgeBg(env, user.uid, buildPublicGuildBadgeSrv({ ...meta, level: guildLv }, memCas.result.mem, nowMs), ctx);
    }
  }

  return jsonResp(request, {
    ok: true,
    itemId,
    itemName: item.name,
    kind: item.kind,
    ...(utilGrantId ? { grantId: utilGrantId } : {}),
    grant: item.grant || null,
    coins: memCas.result.coins,
    serverTime: nowMs,
  });
}

async function handleGuildShopEquip(request, env, user, ctx) {
  const { gid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
  if (!gid) {
    return jsonResp(request, { ok: false, error: 'Bạn chưa gia nhập Hội.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const itemId = String(body.itemId || '').trim();
  const kind =
    body.kind === 'title'
      ? 'title'
      : body.kind === 'frame'
        ? 'frame'
        : body.kind === 'bubble'
          ? 'bubble'
          : body.kind === 'flag'
            ? 'flag'
            : 'badge';
  const unequip = Boolean(body.unequip);
  const nowMs = Date.now();
  const base = guildBasePathSrv(gid);

  const memCas = await rtdbCas(env, `${base}/members/${user.uid}`, (cur) => {
    if (!cur || typeof cur !== 'object') return { __abort: true, result: { error: 'Bạn chưa gia nhập Hội.' } };
    const norm = normalizeMemberRecordSrv(user.uid, cur, nowMs, gid);
    if (kind === 'title') {
      if (unequip) {
        norm.rankTitle = null;
      } else {
        const owned = (norm.ownedRankTitles || []).find((t) => t && t.id === itemId && Number(t.expiresAt) > nowMs);
        if (!owned) {
          return { __abort: true, result: { error: 'Danh hiệu này đã hết hạn hoặc bạn chưa sở hữu.' } };
        }
        norm.rankTitle = owned;
      }
    } else {
      if (!unequip) {
        const def = GUILD_SHOP_SRV[itemId] || GUILD_LEGACY_SHOP_SRV[itemId];
        if (!def || def.kind !== kind || !norm.ownedShop.includes(itemId)) {
          return { __abort: true, result: { error: 'Bạn chưa sở hữu vật phẩm này.' } };
        }
      }
      if (kind === 'badge') norm.equippedBadge = unequip ? '' : itemId;
      else if (kind === 'frame') norm.equippedFrame = unequip ? '' : itemId;
      else if (kind === 'bubble') norm.equippedBubble = unequip ? '' : itemId;
      else if (kind === 'flag') norm.equippedFlag = unequip ? '' : itemId;
    }
    const { needsPersist, ...clean } = norm;
    return { __value: clean, __result: { mem: clean } };
  });

  if (!memCas.committed) {
    return jsonResp(request, { ok: false, error: memCas.result?.error || 'Không thể trang bị.' }, 400);
  }
  invalidateGuildPublicCache(gid, ctx);
  const metaForBadge = await rtdbGet(env, `${base}/meta`).catch(() => null);
  if (metaForBadge && memCas.result?.mem) {
    syncUserPublicGuildBadgeBg(env, user.uid, buildPublicGuildBadgeSrv(metaForBadge, memCas.result.mem, nowMs), ctx);
  }
  return jsonResp(request, { ok: true });
}

async function handleGuildIntroSeen(request, env, user, ctx) {
  const { gid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
  const tasks = [rtdbPatch(env, `guild/users/${user.uid}`, { introSeen: true }).catch(() => null)];
  if (gid) {
    tasks.push(rtdbPatch(env, `${guildBasePathSrv(gid)}/members/${user.uid}`, { introSeen: true }).catch(() => null));
  }
  await Promise.all(tasks);
  return jsonResp(request, { ok: true });
}

async function requireGuildStaffServer(env, user, ctx = null) {
  const { gid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
  if (!gid) return { ok: false, gid: '', role: '', shop: '' };
  const mem = await rtdbGet(env, `${guildBasePathSrv(gid)}/members/${user.uid}`).catch(() => null);
  if (!mem || typeof mem !== 'object') return { ok: false, gid, role: '', shop: '' };
  if (mem.role === 'leader') {
    return { ok: true, gid, role: 'leader', shop: mem.shop || 'Chủ Hội' };
  }
  if (mem.role === 'vice') {
    return { ok: true, gid, role: 'vice', shop: mem.shop || 'Phó Hội' };
  }
  return { ok: false, gid, role: mem.role || 'member', shop: mem.shop || '' };
}

async function handleGuildPerkVote(request, env, user, ctx) {
  const { gid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
  if (!gid) {
    return jsonResp(request, { ok: false, error: 'Bạn cần tham gia Hội trước khi bình chọn.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const perkId = String(body.perk || '').trim();
  if (!GUILD_PERKS_SRV[perkId] || GUILD_PERKS_SRV[perkId].soon) {
    return jsonResp(request, { ok: false, error: 'Phúc lợi không hợp lệ.' }, 400);
  }
  const base = guildBasePathSrv(gid);
  const [mem, curVoteRaw, legacyVoteRaw] = await Promise.all([
    rtdbGet(env, `${base}/members/${user.uid}`).catch(() => null),
    rtdbGet(env, `${base}/votes/${user.uid}`).catch(() => null),
    rtdbGet(env, `${base}/perks/votes/${user.uid}`).catch(() => null),
  ]);
  if (!mem) {
    return jsonResp(request, { ok: false, error: 'Bạn cần tham gia Hội trước khi bình chọn.' }, 403);
  }
  const prevVote = typeof curVoteRaw === 'string' ? curVoteRaw : typeof legacyVoteRaw === 'string' ? legacyVoteRaw : null;
  const nextVote = prevVote === perkId ? null : perkId;
  const nowMs = Date.now();
  await Promise.all([
    rtdbPut(env, `${base}/votes/${user.uid}`, nextVote),
    legacyVoteRaw ? rtdbDelete(env, `${base}/perks/votes/${user.uid}`).catch(() => null) : Promise.resolve(),
  ]);
  touchGuildMemberSeenBg(env, gid, user.uid, nowMs, ctx);
  invalidateGuildPublicCache(gid, ctx);
  return jsonResp(request, { ok: true, vote: nextVote });
}

async function handleGuildPerkStart(request, env, user, ctx) {
  const staff = await requireGuildStaffServer(env, user, ctx);
  if (!staff.ok) {
    return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội hoặc Phó hội mới được khởi công Phúc lợi.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const perkId = String(body.perk || '').trim();
  const def = GUILD_PERKS_SRV[perkId];
  if (!def) {
    return jsonResp(request, { ok: false, error: 'Phúc lợi không hợp lệ.' }, 400);
  }
  if (def.soon) {
    return jsonResp(request, { ok: false, error: 'Kỹ năng này sắp ra mắt ở bản cập nhật tới!' }, 400);
  }
  const base = guildBasePathSrv(staff.gid);
  const meta = await rtdbGet(env, `${base}/meta`).catch(() => null);
  const guildLvInfo = computeGuildLevelSrv(meta?.xp || 0);
  const maxWorkshops = guildLvInfo.level >= GUILD_WORKSHOP_LV2_SRV ? 2 : 1;
  const nowMs = Date.now();
  const opId = sanitizeGuildOpIdSrv(body.operationId);
  const cas = await rtdbCas(env, `${base}/perks`, (cur) => {
    const p = cur && typeof cur === 'object' ? { ...cur } : { fund: 0, owned: {}, jobs: [], job: null, gold: null, ledger: [] };
    const lastOpIds = Array.isArray(p.lastOpIds) ? p.lastOpIds.filter((x) => typeof x === 'string') : [];
    if (opId && lastOpIds.includes(opId)) {
      return { __abort: true, result: { duplicate: true, error: 'Lệnh khởi công này đã được thực hiện rồi.' } };
    }
    const allJobs = normalizePerksJobsSrv(p);
    const doneJobs = allJobs.filter((j) => Number(j.endsAt) > 0 && nowMs >= Number(j.endsAt));
    const existingJobs = allJobs.filter((j) => Number(j.endsAt) > nowMs);
    const owned = { ...(p.owned || {}) };
    const completedNews = [];
    for (const doneJob of doneJobs) {
      const donePerkId = String(doneJob.perk || '');
      const doneDef = GUILD_PERKS_SRV[donePerkId];
      if (!doneDef) continue;
      const prevEntry = owned[donePerkId] && typeof owned[donePerkId] === 'object' ? owned[donePerkId] : { tier: 0, on: false };
      const nextTier = Math.min(doneDef.maxTier, Math.max(1, Math.floor(Number(doneJob.targetTier) || prevEntry.tier + 1)));
      if (doneDef.cmd) {
        owned[donePerkId] = { tier: nextTier, on: false };
      } else {
        const activePassiveCount = Object.entries(owned).filter(([k, x]) => !GUILD_PERKS_SRV[k]?.cmd && x && x.on).length;
        const prevSlotAt = Math.floor(Number(prevEntry.slotAt) || 0);
        const onSlotCooldown = !prevEntry.on && prevSlotAt > 0 && nowMs < prevSlotAt + GUILD_SLOT_COOLDOWN_MS_SRV;
        const autoOn = Boolean(prevEntry.on) || (!onSlotCooldown && activePassiveCount < guildLvInfo.perkSlots);
        owned[donePerkId] = { tier: nextTier, on: autoOn, slotAt: autoOn ? 0 : prevSlotAt };
      }
      completedNews.push({ name: doneDef.name, tier: nextTier });
    }
    if (existingJobs.some((j) => j.perk === perkId)) {
      return { __abort: true, result: { error: 'Kỹ năng này hiện đang được nâng cấp trong xưởng!' } };
    }
    if (existingJobs.length >= maxWorkshops) {
      return {
        __abort: true,
        result: { error: `Tất cả Xưởng xây đang bận (${existingJobs.length}/${maxWorkshops})!` },
      };
    }
    const curTier = Math.max(0, Math.floor(Number(owned[perkId]?.tier) || 0));
    if (curTier >= def.maxTier) {
      return { __abort: true, result: { error: 'Phúc lợi này đã đạt bậc tối đa!' } };
    }
    const reqLv = (Array.isArray(def.reqLevels) ? def.reqLevels[curTier] : 1) || 1;
    if (guildLvInfo.level < reqLv) {
      return { __abort: true, result: { error: `Cần Hội đạt Cấp ${reqLv} để nâng bậc ${curTier + 1} (hiện Cấp ${guildLvInfo.level}).` } };
    }
    const cost = def.costs[curTier];
    const buildMins = def.buildMins[curTier];
    const curFund = Math.max(0, Math.floor(Number(p.fund) || 0));
    if (curFund < cost) {
      return { __abort: true, result: { error: `Quỹ Hội chưa đủ (cần ${cost.toLocaleString('vi-VN')}, hiện có ${curFund.toLocaleString('vi-VN')}).` } };
    }
    const endsAt = nowMs + buildMins * 60 * 1000;
    const job = {
      id: `job_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      perk: perkId,
      targetTier: curTier + 1,
      cost,
      startedAt: nowMs,
      endsAt,
      by: staff.shop,
    };
    const nextJobs = [...existingJobs, job];
    const ledger = Array.isArray(p.ledger) ? [...p.ledger] : [];
    ledger.push({ type: 'out', who: staff.shop, uid: user.uid, amount: cost, note: `Khởi công ${def.name} Bậc ${curTier + 1}`, at: nowMs });
    const nextOpIds = opId ? [...lastOpIds, opId].slice(-6) : lastOpIds;
    return {
      __value: { ...p, owned, fund: curFund - cost, jobs: nextJobs, job: nextJobs[0] || null, ledger: ledger.slice(-40), lastOpIds: nextOpIds },
      __result: { job, jobs: nextJobs, completedNews },
    };
  });

  if (!cas.committed) {
    return jsonResp(request, { ok: false, error: cas.result?.error || 'Không thể khởi công.' }, cas.result?.duplicate ? 409 : 400);
  }
  for (const doneInfo of cas.result?.completedNews || []) {
    runBg(
      ctx,
      appendGuildFeedServer(
        env,
        staff.gid,
        'news',
        { kind: 'sys', text: `🎉 Phúc lợi "${doneInfo.name}" đã hoàn tất nâng lên Bậc ${doneInfo.tier}!`, at: nowMs },
        ctx,
      ).catch(() => null),
    );
  }
  runBg(
    ctx,
    appendGuildFeedServer(
      env,
      staff.gid,
      'news',
      {
        kind: 'sys',
        text: `🏗️ ${staff.shop} đã khởi công nâng "${def.name}" lên Bậc ${cas.result.job.targetTier}!`,
        at: nowMs,
      },
      ctx,
    ).catch(() => null),
  );
  invalidateGuildPublicCache(staff.gid, ctx);
  return jsonResp(request, { ok: true, job: cas.result.job, jobs: cas.result.jobs, serverTime: nowMs });
}

async function handleGuildPerkCancel(request, env, user, ctx) {
  const staff = await requireGuildStaffServer(env, user, ctx);
  if (!staff.ok) {
    return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội hoặc Phó hội mới được hủy công trình.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const targetJobId = String(body.jobId || '').trim();
  const base = guildBasePathSrv(staff.gid);
  const nowMs = Date.now();
  const cas = await rtdbCas(env, `${base}/perks`, (cur) => {
    const p = cur && typeof cur === 'object' ? { ...cur } : null;
    const jobs = normalizePerksJobsSrv(p);
    if (!p || jobs.length === 0) return { __abort: true, result: { error: 'Hiện không có công trình nào đang chạy.' } };
    const idx = targetJobId ? jobs.findIndex((j) => j.id === targetJobId || j.perk === targetJobId) : 0;
    if (idx < 0) return { __abort: true, result: { error: 'Không tìm thấy công trình cần hủy.' } };
    const job = jobs[idx];
    if (Number(job.endsAt) > 0 && nowMs >= Number(job.endsAt)) {
      return { __abort: true, result: { error: 'Công trình này đã hoàn thành, hãy làm mới để nhận bậc mới!' } };
    }
    const cost = Math.max(0, Math.floor(Number(job.cost) || 0));
    const startedAt = Math.floor(Number(job.startedAt) || 0);
    const isFree = startedAt > 0 && nowMs - startedAt <= GUILD_CANCEL_FREE_MS_SRV;
    const refundPct = isFree ? 100 : Math.round(GUILD_CANCEL_REFUND_SRV * 100);
    const refund = isFree ? cost : Math.floor(cost * GUILD_CANCEL_REFUND_SRV);
    const nextJobs = jobs.filter((_, i) => i !== idx);
    const ledger = Array.isArray(p.ledger) ? [...p.ledger] : [];
    ledger.push({
      type: 'in',
      who: staff.shop,
      uid: user.uid,
      amount: refund,
      note: `Hủy xây ${GUILD_PERKS_SRV[job.perk]?.name || job.perk} · hoàn ${refundPct}%`,
      at: nowMs,
    });
    return {
      __value: {
        ...p,
        fund: Math.max(0, Math.floor(Number(p.fund) || 0)) + refund,
        jobs: nextJobs,
        job: nextJobs[0] || null,
        ledger: ledger.slice(-40),
      },
      __result: { refund, refundPct },
    };
  });
  if (!cas.committed) {
    return jsonResp(request, { ok: false, error: cas.result?.error || 'Không thể hủy công trình.' }, 400);
  }
  invalidateGuildPublicCache(staff.gid, ctx);
  return jsonResp(request, { ok: true, refund: cas.result.refund, refundPct: cas.result.refundPct, serverTime: nowMs });
}

async function handleGuildPerkSlot(request, env, user, ctx) {
  const staff = await requireGuildStaffServer(env, user, ctx);
  if (!staff.ok) {
    return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội hoặc Phó hội mới được bật/tắt Phúc lợi.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const perkId = String(body.perk || '').trim();
  const turnOn = Boolean(body.on);
  const def = GUILD_PERKS_SRV[perkId];
  if (!def || def.cmd || def.soon) {
    return jsonResp(request, { ok: false, error: 'Phúc lợi này không thể bật/tắt theo ô.' }, 400);
  }
  const base = guildBasePathSrv(staff.gid);
  const metaXp = await rtdbGet(env, `${base}/meta/xp`).catch(() => 0);
  const maxSlots = computeGuildLevelSrv(metaXp || 0).perkSlots;
  const nowMs = Date.now();

  const cas = await rtdbCas(env, `${base}/perks`, (cur) => {
    const p = cur && typeof cur === 'object' ? { ...cur } : null;
    const owned = p?.owned && typeof p.owned === 'object' ? { ...p.owned } : {};
    const entry = owned[perkId];
    if (!entry || !(Number(entry.tier) > 0)) {
      return { __abort: true, result: { error: 'Phúc lợi này chưa được nâng cấp.' } };
    }
    if (turnOn) {
      if (entry.on) {
        return { __abort: true, result: { error: 'Phúc lợi này đang được bật rồi.' } };
      }
      const slotAt = Math.floor(Number(entry.slotAt) || 0);
      if (slotAt > 0 && nowMs < slotAt + GUILD_SLOT_COOLDOWN_MS_SRV) {
        const remainTxt = formatGuildRemainSrv(slotAt + GUILD_SLOT_COOLDOWN_MS_SRV - nowMs);
        return {
          __abort: true,
          result: { error: `Kỹ năng vừa tắt cần đợi thêm ${remainTxt} (hồi chiêu ${GUILD_SLOT_COOLDOWN_H_SRV} giờ) mới bật lại được!` },
        };
      }
      const curOn = Object.entries(owned).filter(([k, v]) => k !== perkId && !GUILD_PERKS_SRV[k]?.cmd && v && v.on).length;
      if (curOn >= maxSlots) {
        return { __abort: true, result: { error: `Cấp Hội hiện chỉ cho bật tối đa ${maxSlots} Phúc lợi cùng lúc!` } };
      }
      owned[perkId] = { ...entry, on: true, slotAt: 0 };
    } else {
      if (!entry.on) {
        return { __abort: true, result: { error: 'Phúc lợi này đang tắt rồi.' } };
      }
      owned[perkId] = { ...entry, on: false, slotAt: nowMs };
    }
    return { __value: { ...p, owned }, __result: { on: turnOn, slotAt: turnOn ? 0 : nowMs } };
  });
  if (!cas.committed) {
    return jsonResp(request, { ok: false, error: cas.result?.error || 'Không thể đổi trạng thái Phúc lợi.' }, 400);
  }
  invalidateGuildPublicCache(staff.gid, ctx);
  return jsonResp(request, { ok: true, perk: perkId, on: turnOn, slotAt: cas.result.slotAt, serverTime: nowMs });
}

async function handleGuildGoldSchedule(request, env, user, ctx) {
  const staff = await requireGuildStaffServer(env, user, ctx);
  if (!staff.ok) {
    return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội hoặc Phó hội mới được hẹn Giờ Vàng.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const nowMs = Date.now();
  const reqStart = Math.floor(Number(body.startAt) || 0);
  if (!Number.isFinite(reqStart) || reqStart < nowMs + GUILD_GOLD_LEAD_MIN_MS_SRV || reqStart > nowMs + GUILD_GOLD_LEAD_MAX_MS_SRV) {
    return jsonResp(request, { ok: false, error: 'Khung giờ hẹn Giờ Vàng phải cách hiện tại từ 2 đến 48 giờ.' }, 400);
  }
  const vnTimeOfDayMs = ((reqStart + 7 * 3600 * 1000) % 86400000 + 86400000) % 86400000;
  if (vnTimeOfDayMs !== 20 * 3600 * 1000 && vnTimeOfDayMs !== 21 * 3600 * 1000) {
    return jsonResp(request, { ok: false, error: 'Chỉ được hẹn Giờ Vàng vào khung 20:00 hoặc 21:00 (giờ VN).' }, 400);
  }
  const startAt = reqStart;
  const isScheduledSlot = true;
  const endAt = startAt + GUILD_GOLD_HOUR_DURATION_MS_SRV;
  const base = guildBasePathSrv(staff.gid);

  const opId = sanitizeGuildOpIdSrv(body.operationId);
  const cas = await rtdbCas(env, `${base}/perks`, (cur) => {
    const p = cur && typeof cur === 'object' ? { ...cur } : { fund: 0, owned: {}, jobs: [], job: null, gold: null, ledger: [] };
    const lastOpIds = Array.isArray(p.lastOpIds) ? p.lastOpIds.filter((x) => typeof x === 'string') : [];
    if (opId && lastOpIds.includes(opId)) {
      return { __abort: true, result: { duplicate: true, error: 'Lịch Giờ Vàng này đã được gửi rồi.' } };
    }
    const goldTier = Math.max(0, Math.min(GUILD_GOLD_TIERS_SRV.length, Math.floor(Number(p.owned?.gold?.tier) || 0)));
    if (goldTier < 1) {
      return { __abort: true, result: { error: 'Cần mở khóa kỹ năng Giờ Vàng Hội (Bậc 1) trước khi hẹn lịch!' } };
    }
    const spec = getGuildGoldTierSpecSrv(goldTier);
    const cdMs = spec.cdHours * 3600 * 1000;
    if (p.gold && Number(p.gold.endAt) > nowMs) {
      return { __abort: true, result: { error: 'Đã có lịch Giờ Vàng đang chờ hoặc đang diễn ra!' } };
    }
    const prevEndedAt = Math.max(
      0,
      Math.floor(Number(p.lastGoldEndAt) || 0),
      p.gold && Number(p.gold.endAt) > 0 && Number(p.gold.endAt) <= nowMs ? Math.floor(Number(p.gold.endAt)) : 0,
    );
    if (prevEndedAt > 0 && startAt < prevEndedAt + cdMs) {
      const leftTxt = formatGuildRemainSrv(prevEndedAt + cdMs - startAt);
      return { __abort: true, result: { error: `Giờ Vàng Bậc ${goldTier} đang hồi chiêu (còn ${leftTxt}).` } };
    }
    const curFund = Math.max(0, Math.floor(Number(p.fund) || 0));
    if (curFund < spec.cost) {
      return { __abort: true, result: { error: `Cần ${spec.cost.toLocaleString('vi-VN')} Quỹ Hội để kích hoạt Giờ Vàng Bậc ${goldTier}.` } };
    }
    const gold = { id: `gh_${nowMs.toString(36)}`, startAt, endAt, tier: goldTier, cost: spec.cost, by: staff.shop };
    const ledger = Array.isArray(p.ledger) ? [...p.ledger] : [];
    ledger.push({ type: 'out', who: staff.shop, uid: user.uid, amount: spec.cost, note: `Giờ Vàng Hội Bậc ${goldTier} (60p)`, at: nowMs });
    const nextOpIds = opId ? [...lastOpIds, opId].slice(-6) : lastOpIds;
    return {
      __value: { ...p, fund: curFund - spec.cost, gold, lastGoldEndAt: prevEndedAt, ledger: ledger.slice(-40), lastOpIds: nextOpIds },
      __result: { gold, spec },
    };
  });

  if (!cas.committed) {
    return jsonResp(request, { ok: false, error: cas.result?.error || 'Không thể hẹn Giờ Vàng.' }, cas.result?.duplicate ? 409 : 400);
  }
  const spec = cas.result.spec;
  const vnDt = new Date(startAt + 7 * 3600 * 1000);
  const hhmm = `${String(vnDt.getUTCHours()).padStart(2, '0')}:${String(vnDt.getUTCMinutes()).padStart(2, '0')} ${vnDt.getUTCDate()}/${vnDt.getUTCMonth() + 1}`;
  const timeText = !isScheduledSlot && startAt <= nowMs + 60000 ? 'NGAY BÂY GIỜ' : `lúc ${hhmm}`;
  runBg(
    ctx,
    appendGuildFeedServer(
      env,
      staff.gid,
      'news',
      {
        kind: 'sys',
        text: `✨ ${staff.shop} đã hẹn GIỜ VÀNG HỘI Bậc ${spec.tier} (${timeText}, kéo dài 60 phút): +${spec.customersPct}% khách & +${spec.tipPct}% tỷ lệ tip cho toàn Hội!`,
        at: nowMs,
      },
      ctx,
    ).catch(() => null),
  );
  await invalidateGuildPublicCache(staff.gid, ctx);
  return jsonResp(request, { ok: true, gold: cas.result.gold, serverTime: nowMs });
}

async function handleGuildGoldCancel(request, env, user, ctx) {
  const staff = await requireGuildStaffServer(env, user, ctx);
  if (!staff.ok) {
    return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội hoặc Phó hội mới được hủy lịch Giờ Vàng.' }, 403);
  }
  const base = guildBasePathSrv(staff.gid);
  const nowMs = Date.now();
  const cas = await rtdbCas(env, `${base}/perks`, (cur) => {
    const p = cur && typeof cur === 'object' ? { ...cur } : null;
    if (!p || !p.gold || !(Number(p.gold.startAt) > nowMs)) {
      return { __abort: true, result: { error: 'Không có lịch Giờ Vàng chờ nào để hủy (hoặc đã bắt đầu rồi).' } };
    }
    const refund = Math.max(0, Math.floor(Number(p.gold.cost) || GUILD_GOLD_HOUR_COST_SRV));
    const curFund = Math.max(0, Math.floor(Number(p.fund) || 0));
    const ledger = Array.isArray(p.ledger) ? [...p.ledger] : [];
    ledger.push({
      type: 'in',
      who: staff.shop,
      uid: user.uid,
      amount: refund,
      note: 'Hủy lịch Giờ Vàng · hoàn 100% quỹ',
      at: nowMs,
    });
    return {
      __value: { ...p, fund: curFund + refund, gold: null, ledger: ledger.slice(-40) },
      __result: { refunded: refund },
    };
  });
  if (!cas.committed) {
    return jsonResp(request, { ok: false, error: cas.result?.error || 'Không thể hủy lịch Giờ Vàng.' }, 400);
  }
  runBg(
    ctx,
    appendGuildFeedServer(
      env,
      staff.gid,
      'news',
      { kind: 'sys', text: `↩️ ${staff.shop} đã hủy lịch Giờ Vàng sắp tới (hoàn ${cas.result.refunded} quỹ).`, at: nowMs },
      ctx,
    ).catch(() => null),
  );
  await invalidateGuildPublicCache(staff.gid, ctx);
  return jsonResp(request, { ok: true, refunded: cas.result.refunded, serverTime: nowMs });
}

async function handleGuildBoard(request, env, user, ctx) {
  const staff = await requireGuildStaffServer(env, user, ctx);
  if (!staff.ok) {
    return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội hoặc Phó hội mới được ghim Bảng tin.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || '').trim().slice(0, GUILD_BOARD_MAX_LEN_SRV);
  if (text && hasGuildBadWordSrv(text)) {
    return jsonResp(request, { ok: false, error: 'Nội dung Thông báo ghim chứa từ ngữ không phù hợp!' }, 400);
  }
  const base = guildBasePathSrv(staff.gid);
  const nowMs = Date.now();
  const board = text ? { text, who: staff.shop, at: nowMs } : null;
  await rtdbPatch(env, `${base}/meta`, { board, updatedAt: nowMs });
  if (board) {
    runBg(
      ctx,
      appendGuildFeedServer(
        env,
        staff.gid,
        'news',
        { kind: 'sys', text: `📌 ${staff.shop} vừa cập nhật Thông báo ghim của Hội.`, at: nowMs },
        ctx,
      ).catch(() => null),
    );
  }
  _guildNewsRamMap.delete(staff.gid);
  invalidateGuildPublicCache(staff.gid, ctx);
  return jsonResp(request, { ok: true, board, serverTime: nowMs });
}

async function handleGuildMemberManage(request, env, user, ctx) {
  const staff = await requireGuildStaffServer(env, user, ctx);
  if (!staff.ok) {
    return jsonResp(request, { ok: false, error: 'Bạn không có quyền quản lý thành viên.' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const action = String(body.action || '').trim();
  const targetUid = String(body.targetUid || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid)) {
    return jsonResp(request, { ok: false, error: 'UID thành viên không hợp lệ.' }, 400);
  }
  const base = guildBasePathSrv(staff.gid);
  const nowMs = Date.now();

  if (action === 'accept') {
    const [app, meta, membersShallow] = await Promise.all([
      rtdbGet(env, `${base}/apps/${targetUid}`).catch(() => null),
      rtdbGet(env, `${base}/meta`).catch(() => null),
      rtdbGet(env, `${base}/members`, 'shallow=true').catch(() => null),
    ]);
    if (!app || typeof app !== 'object') {
      return jsonResp(request, { ok: false, error: 'Đơn xin gia nhập không còn tồn tại.' }, 404);
    }
    const createdAt = Math.max(0, Math.floor(Number(app.createdAt) || 0));
    if (createdAt > 0 && nowMs - createdAt > GUILD_APPLY_TTL_MS_SRV) {
      await rtdbDelete(env, `${base}/apps/${targetUid}`).catch(() => null);
      return jsonResp(request, { ok: false, error: 'Đơn xin gia nhập này đã quá hạn 3 ngày.' }, 410);
    }
    const lvDef = computeGuildLevelSrv(meta?.xp || 0);
    const liveCount = membersShallow && typeof membersShallow === 'object' ? Object.keys(membersShallow).length : 0;
    if (liveCount >= lvDef.maxMembers) {
      return jsonResp(request, { ok: false, error: `Hội đã đủ ${lvDef.maxMembers}/${lvDef.maxMembers} thành viên!` }, 400);
    }

    // Khóa guildId nguyên tử trên hồ sơ người xin vào (tránh 2 hội duyệt cùng lúc)
    const userCas = await rtdbCas(env, `guild/users/${targetUid}`, (cur) => {
      const p = cur && typeof cur === 'object' ? { ...cur } : {};
      if (typeof p.guildId === 'string' && isValidGuildIdSrv(p.guildId)) {
        return { __abort: true, result: { error: 'Người chơi này đã gia nhập Hội khác rồi!' } };
      }
      const lockUntil = Math.max(0, Math.floor(Number(p.leaveLockUntil) || 0));
      if (lockUntil > nowMs) {
        return {
          __abort: true,
          result: { error: `Thành viên này đang trong thời gian chờ 24h sau khi rời Hội (còn ${formatGuildRemainSrv(lockUntil - nowMs)}).` },
        };
      }
      return {
        __value: { ...p, guildId: staff.gid, applied: null },
        __result: { prevApplied: p.applied || null, restoredBase: p },
      };
    });

    if (!userCas.committed) {
      if (userCas.result?.error?.includes('Hội khác')) {
        await rtdbDelete(env, `${base}/apps/${targetUid}`).catch(() => null);
      }
      return jsonResp(request, { ok: false, error: userCas.result?.error || 'Không thể duyệt đơn lúc này.' }, 400);
    }

    const curWeekKey = getGuildVnWeekKey(nowMs);
    const restoredBase = userCas.result?.restoredBase || {};
    const scopedTotalFund =
      restoredBase.totalFundGuildId === staff.gid ? Math.max(0, Math.floor(Number(restoredBase.totalFund) || 0)) : 0;
    const mem = normalizeMemberRecordSrv(
      targetUid,
      {
        ...restoredBase,
        uid: targetUid,
        shop: app.shop || 'Tiệm Trái Cây',
        level: app.level || 3,
        role: 'member',
        totalFund: scopedTotalFund,
        joinedAt: nowMs,
        seenAt: nowMs,
      },
      nowMs,
      staff.gid,
    );
    const { needsPersist, ...cleanMem } = mem;
    const membersCas = await rtdbCas(env, `${base}/members`, (cur) => {
      const map = cur && typeof cur === 'object' ? { ...cur } : {};
      const curCount = Object.keys(map).length;
      if (!(targetUid in map) && curCount >= lvDef.maxMembers) {
        return { __abort: true, result: { full: true, liveCount: curCount } };
      }
      map[targetUid] = cleanMem;
      return { __value: map, __result: { liveCount: Object.keys(map).length } };
    });
    if (!membersCas.committed) {
      await rtdbCas(env, `guild/users/${targetUid}`, (cur) => {
        if (!cur || typeof cur !== 'object' || cur.guildId !== staff.gid) return { __abort: true };
        return { __value: { ...cur, guildId: '', applied: userCas.result?.prevApplied || null } };
      }).catch(() => null);
      if (membersCas.result?.full) {
        syncGuildDirectoryEntryBg(env, staff.gid, { members: membersCas.result.liveCount, updatedAt: nowMs }, ctx, true);
        invalidateGuildPublicCache(staff.gid, ctx);
        return jsonResp(request, { ok: false, error: `Hội đã đủ ${lvDef.maxMembers}/${lvDef.maxMembers} thành viên!` }, 400);
      }
      return jsonResp(request, { ok: false, error: 'Đang có người khác duyệt đơn cùng lúc, vui lòng thử lại!' }, 409);
    }

    const acceptTasks = [rtdbDelete(env, `${base}/apps/${targetUid}`)];
    if (
      restoredBase.weekKey === curWeekKey &&
      restoredBase.weekGuildId === staff.gid &&
      Number(restoredBase.weekPts || 0) > 0
    ) {
      acceptTasks.push(
        adjustGuildWeekLeaverSrv(env, staff.gid, targetUid, 0, true, curWeekKey, nowMs, ctx),
      );
    }
    await Promise.all(acceptTasks);
    syncUserPublicGuildBadgeBg(env, targetUid, buildPublicGuildBadgeSrv({ ...meta, id: staff.gid, level: lvDef.level }, cleanMem, nowMs), ctx);
    if (userCas.result?.prevApplied) {
      cleanupUserAppliedGuildsBg(env, targetUid, userCas.result.prevApplied, ctx);
    }
    const newMemberCount = membersCas.result?.liveCount || liveCount + 1;
    updateGuildWeekPeakSizeBg(env, staff.gid, newMemberCount, curWeekKey, nowMs, ctx);
    syncGuildDirectoryEntryBg(env, staff.gid, { members: newMemberCount, activeAt: nowMs, updatedAt: nowMs }, ctx, true);
    runBg(
      ctx,
      appendGuildFeedServer(
        env,
        staff.gid,
        'news',
        { kind: 'sys', text: `✅ ${staff.shop} đã duyệt "${cleanMem.shop}" gia nhập Hội!`, at: nowMs },
        ctx,
      ).catch(() => null),
    );
    invalidateGuildPublicCache(staff.gid, ctx);
    return jsonResp(request, { ok: true, action });
  }

  if (action === 'reject') {
    await Promise.all([
      rtdbDelete(env, `${base}/apps/${targetUid}`).catch(() => null),
      rtdbDelete(env, `guild/users/${targetUid}/applied/${staff.gid}`).catch(() => null),
    ]);
    return jsonResp(request, { ok: true, action });
  }

  const targetMem = await rtdbGet(env, `${base}/members/${targetUid}`).catch(() => null);
  if (!targetMem || typeof targetMem !== 'object') {
    return jsonResp(request, { ok: false, error: 'Không tìm thấy thành viên này trong Hội.' }, 404);
  }
  if (targetMem.role === 'leader') {
    return jsonResp(request, { ok: false, error: 'Không thể thao tác lên Chủ hội.' }, 403);
  }

  if (action === 'set_role') {
    if (staff.role !== 'leader') {
      return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội mới được phong hoặc hạ Phó hội.' }, 403);
    }
    const nextRole = body.role === 'vice' ? 'vice' : 'member';
    if (nextRole === 'vice' && targetMem.role !== 'vice') {
      const allMems = await rtdbGet(env, `${base}/members`).catch(() => ({}));
      const viceCount = Object.values(allMems || {}).filter((m) => m && m.role === 'vice').length;
      if (viceCount >= GUILD_MAX_VICES_SRV) {
        return jsonResp(request, { ok: false, error: `Hội chỉ được bổ nhiệm tối đa ${GUILD_MAX_VICES_SRV} Phó hội.` }, 400);
      }
    }
    await rtdbPatch(env, `${base}/members/${targetUid}`, { role: nextRole });
    runBg(
      ctx,
      appendGuildFeedServer(
        env,
        staff.gid,
        'news',
        {
          kind: 'sys',
          text: nextRole === 'vice' ? `⭐ "${targetMem.shop}" đã được bổ nhiệm làm Phó Hội!` : `ℹ️ "${targetMem.shop}" trở về vai trò Thành viên.`,
          at: nowMs,
        },
        ctx,
      ).catch(() => null),
    );
    invalidateGuildPublicCache(staff.gid, ctx);
    return jsonResp(request, { ok: true, action, role: nextRole });
  }

  if (action === 'kick') {
    if (staff.role === 'vice' && targetMem.role === 'vice') {
      return jsonResp(request, { ok: false, error: 'Phó hội không thể mời Phó hội khác ra khỏi Hội.' }, 403);
    }
    const todayVn = getGuildVnDayKey(nowMs);
    const kickCas = await rtdbCas(env, `${base}/meta`, (cur) => {
      if (!cur || typeof cur !== 'object') return { __abort: true, result: { error: 'Hội không tồn tại.' } };
      const used = cur.kickDayKey === todayVn ? Math.max(0, Math.floor(Number(cur.kicksToday) || 0)) : 0;
      if (used >= GUILD_KICK_PER_DAY_SRV) {
        return {
          __abort: true,
          result: { error: `Hội đã dùng hết ${GUILD_KICK_PER_DAY_SRV}/${GUILD_KICK_PER_DAY_SRV} lượt mời ra hôm nay!` },
        };
      }
      return {
        __value: { ...cur, kickDayKey: todayVn, kicksToday: used + 1 },
        __result: { kicksLeft: GUILD_KICK_PER_DAY_SRV - (used + 1) },
      };
    });
    if (!kickCas.committed) {
      return jsonResp(request, { ok: false, error: kickCas.result?.error || 'Không thể mời ra lúc này.' }, 400);
    }
    const membersShallow = await rtdbGet(env, `${base}/members`, 'shallow=true').catch(() => null);
    const liveCount = membersShallow && typeof membersShallow === 'object' ? Object.keys(membersShallow).length : 1;
    const curWeekKey = getGuildVnWeekKey(nowMs);
    const normTarget = normalizeMemberRecordSrv(targetUid, targetMem, nowMs, staff.gid);
    const persistent = buildPersistentGuildUserRecordSrv(normTarget, nowMs + GUILD_LEAVE_LOCK_MS_SRV, nowMs, staff.gid);
    const kickTasks = [
      rtdbPatch(env, `guild/users/${targetUid}`, persistent),
      rtdbDelete(env, `${base}/members/${targetUid}`),
      rtdbDelete(env, `${base}/votes/${targetUid}`).catch(() => null),
      rtdbDelete(env, `${base}/perks/votes/${targetUid}`).catch(() => null),
    ];
    if (normTarget.weekKey === curWeekKey && normTarget.weekPts > 0 && normTarget.weekGuildId === staff.gid) {
      kickTasks.push(
        adjustGuildWeekLeaverSrv(env, staff.gid, targetUid, normTarget.weekPts, false, curWeekKey, nowMs, ctx),
      );
    }
    await Promise.all(kickTasks);
    syncGuildDirectoryEntryBg(env, staff.gid, { members: Math.max(1, liveCount - 1), updatedAt: nowMs }, ctx, true);
    runBg(
      ctx,
      appendGuildFeedServer(
        env,
        staff.gid,
        'news',
        { kind: 'sys', text: `👢 ${staff.shop} đã mời "${normTarget.shop}" ra khỏi Hội.`, at: nowMs },
        ctx,
      ).catch(() => null),
    );
    invalidateGuildPublicCache(staff.gid, ctx);
    return jsonResp(request, { ok: true, action, kicksLeft: kickCas.result.kicksLeft });
  }

  return jsonResp(request, { ok: false, error: 'Thao tác quản lý không hợp lệ.' }, 400);
}

async function handleGuildChatGet(request, env, user, ctx) {
  const { gid } = await resolveUserGuildIdServer(env, user.uid, undefined, ctx);
  if (!gid) {
    return jsonResp(request, { ok: false, error: 'Bạn cần gia nhập Hội để xem kênh này.' }, 403);
  }
  const url = new URL(request.url);
  const ch = url.searchParams.get('ch') === 'news' ? 'news' : 'chat';
  const afterId = Math.max(0, Math.floor(Number(url.searchParams.get('after')) || 0));
  const nowMs = Date.now();
  const base = guildBasePathSrv(gid);

  const mem = await rtdbGet(env, `${base}/members/${user.uid}`).catch(() => null);
  if (!mem) {
    return jsonResp(request, { ok: false, error: 'Bạn cần gia nhập Hội để xem kênh này.' }, 403);
  }

  const isNews = ch === 'news';
  const cacheMap = isNews ? _guildNewsRamMap : _guildChatRamMap;
  const cacheObj = cacheMap.get(gid);
  let feedData = null;
  if (cacheObj && cacheObj.data && cacheObj.exp > nowMs) {
    feedData = cacheObj.data;
  } else {
    const [raw, boardRaw] = await Promise.all([
      rtdbGet(env, `${base}/${isNews ? 'news' : 'chat'}`).catch(() => null),
      isNews ? rtdbGet(env, `${base}/meta/board`).catch(() => null) : Promise.resolve(undefined),
    ]);
    feedData = {
      seq: Math.max(0, Math.floor(Number(raw?.seq) || 0)),
      items: Array.isArray(raw?.items) ? raw.items.filter(Boolean) : [],
      ...(isNews ? { board: boardRaw || null } : {}),
    };
    setBoundedMap(cacheMap, gid, { data: feedData, exp: nowMs + (isNews ? 6000 : 2000) });
  }

  const messages = feedData.items
    .filter((m) => Number(m.id) > afterId)
    .map((m) => ({
      ...m,
      me: Boolean(m.uid && m.uid === user.uid),
    }));

  const board = isNews ? feedData.board ?? null : undefined;
  const lastSend = _guildChatLastSendMap.get(user.uid) || 0;

  return jsonResp(request, {
    ok: true,
    ch,
    seq: feedData.seq,
    messages,
    ...(isNews ? { board } : {}),
    keep: isNews ? GUILD_NEWS_KEEP_SRV : GUILD_CHAT_KEEP_SRV,
    nextSendAt: lastSend > 0 ? lastSend + GUILD_CHAT_COOLDOWN_MS_SRV : 0,
    serverTime: nowMs,
  });
}

async function handleGuildChatPost(request, env, user, ctx) {
  const [banned, body, resolved] = await Promise.all([
    isUidBannedServer(env, user.uid, ctx),
    request.json().catch(() => ({})),
    resolveUserGuildIdServer(env, user.uid, undefined, ctx),
  ]);
  if (banned) return jsonResp(request, { ok: false, error: 'Tài khoản đã bị khóa.' }, 403);
  if (!resolved.gid) return jsonResp(request, { ok: false, error: 'Bạn cần gia nhập Hội để trò chuyện.' }, 403);

  const gid = resolved.gid;
  const base = guildBasePathSrv(gid);
  const [meta, mem] = await Promise.all([
    rtdbGet(env, `${base}/meta`).catch(() => null),
    rtdbGet(env, `${base}/members/${user.uid}`).catch(() => null),
  ]);
  if (!meta || !meta.name) return jsonResp(request, { ok: false, error: 'Hội này không còn tồn tại.' }, 404);
  if (!mem) return jsonResp(request, { ok: false, error: 'Bạn cần gia nhập Hội để trò chuyện.' }, 403);

  const isStaff = Boolean(mem.role === 'leader' || mem.role === 'vice');
  const deleteId = Math.floor(Number(body.deleteId) || 0);
  if (deleteId > 0) {
    if (!isStaff) return jsonResp(request, { ok: false, error: 'Chỉ Chủ hội hoặc Phó hội mới được xóa tin nhắn.' }, 403);
    await rtdbCas(env, `${base}/chat`, (cur) => {
      const prev = cur && typeof cur === 'object' ? cur : { seq: 0, items: [] };
      const items = (Array.isArray(prev.items) ? prev.items : []).filter((x) => x && Number(x.id) !== deleteId);
      return { __value: { seq: prev.seq || 0, items } };
    });
    _guildChatRamMap.delete(gid);
    return jsonResp(request, { ok: true, deletedId: deleteId });
  }

  if (meta.chatEnabled === false && !isStaff) {
    return jsonResp(request, { ok: false, error: 'Chủ hội đang tạm khóa nhắn tin trong Chat Hội.' }, 403);
  }

  const nowMs = Date.now();
  const lastSend = _guildChatLastSendMap.get(user.uid) || 0;
  if (!isStaff && nowMs - lastSend < GUILD_CHAT_COOLDOWN_MS_SRV) {
    return jsonResp(
      request,
      {
        ok: false,
        nextSendAt: lastSend + GUILD_CHAT_COOLDOWN_MS_SRV,
        error: 'Nhắn chậm lại một chút nha!',
      },
      429,
    );
  }

  const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, GUILD_CHAT_MAX_LEN_SRV);
  if (!text) {
    return jsonResp(request, { ok: false, error: 'Vui lòng nhập nội dung tin nhắn.' }, 400);
  }

  _guildChatLastSendMap.set(user.uid, nowMs);
  if (_guildChatLastSendMap.size > 500) _guildChatLastSendMap.clear();

  const activeChatTitle = normalizeRankTitleObjSrv(mem.rankTitle, nowMs);
  const msgEntry = {
    kind: 'msg',
    uid: user.uid,
    who: String(mem.shop || body.shopName || 'Chủ Tiệm').slice(0, 40),
    role: mem.role || 'member',
    badge: typeof mem.equippedBadge === 'string' ? mem.equippedBadge : '',
    frame: typeof mem.equippedFrame === 'string' ? mem.equippedFrame : '',
    bubble: typeof mem.equippedBubble === 'string' ? mem.equippedBubble : '',
    tag: normalizeGuildTagSrv(meta.tag || ''),
    tagColor: /^#[0-9a-fA-F]{6}$/.test(String(meta.color || '')) ? String(meta.color) : '#e11d48',
    ...(activeChatTitle ? { rankTitle: { ...activeChatTitle, tag: activeChatTitle.tag || normalizeGuildTagSrv(meta.tag || '') } } : {}),
    text,
    at: nowMs,
  };
  const chatCas = await rtdbCas(env, `${base}/chat`, (cur) => {
    const prev = cur && typeof cur === 'object' ? cur : {};
    const prevItems = Array.isArray(prev.items) ? prev.items.filter(Boolean) : [];
    if (!isStaff) {
      for (let i = prevItems.length - 1; i >= 0; i--) {
        if (prevItems[i] && prevItems[i].uid === user.uid) {
          const prevAt = Math.floor(Number(prevItems[i].at) || 0);
          if (prevAt > 0 && nowMs - prevAt < GUILD_CHAT_COOLDOWN_MS_SRV) {
            return { __abort: true, result: { rateLimited: true, nextSendAt: prevAt + GUILD_CHAT_COOLDOWN_MS_SRV } };
          }
          break;
        }
      }
    }
    const nextSeq = Math.max(0, Math.floor(Number(prev.seq) || 0)) + 1;
    const nextItem = { ...msgEntry, id: nextSeq };
    return {
      __value: { seq: nextSeq, items: prevItems.concat([nextItem]).slice(-GUILD_CHAT_KEEP_SRV) },
      __result: { item: nextItem, seq: nextSeq },
    };
  });
  if (!chatCas.committed && chatCas.result?.rateLimited) {
    return jsonResp(
      request,
      { ok: false, nextSendAt: chatCas.result.nextSendAt, error: 'Nhắn chậm lại một chút nha!' },
      429,
    );
  }
  _guildChatRamMap.delete(gid);
  if (chatCas.committed && chatCas.result?.seq) {
    runBg(ctx, rtdbPatch(env, `${base}/meta`, { lastChatId: chatCas.result.seq }).catch(() => null));
  }
  const item = chatCas.committed ? chatCas.result.item : null;
  touchGuildMemberSeenBg(env, gid, user.uid, nowMs, ctx);
  return jsonResp(request, {
    ok: true,
    message: item ? { ...item, me: true } : null,
    nextSendAt: nowMs + GUILD_CHAT_COOLDOWN_MS_SRV,
    serverTime: nowMs,
  });
}

// ============================================================================
// DISCORD WEBHOOKS: BÁO LỖI/GÓP Ý (4 ẢNH) · CẢNH BÁO ANTI-HACK · NHẬT KÝ ADMIN
// ============================================================================

const FEEDBACK_MAX_SHOP_LEN_SRV = 80;
const FEEDBACK_MAX_MSG_LEN_SRV = 1500;
const FEEDBACK_MAX_IMAGES_SRV = 4;
const FEEDBACK_MAX_SINGLE_IMAGE_BYTES_SRV = 2 * 1024 * 1024;
const FEEDBACK_MAX_TOTAL_IMAGE_BYTES_SRV = Math.floor(7.5 * 1024 * 1024);
const DISCORD_WEBHOOK_URL_RE_SRV =
  /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api(?:\/v\d+)?\/webhooks\/\d{15,22}\/[A-Za-z0-9._-]{20,128}(?:\?[^\s#]*)?$/;

const FEEDBACK_CATEGORY_META_SRV = {
  bug: { label: 'Báo lỗi', icon: '🐞', color: 0xef4444 },
  suggestion: { label: 'Góp ý', icon: '💡', color: 0x0ea5e9 },
  account: { label: 'Tài khoản / Mất đồ', icon: '🆘', color: 0xf59e0b },
};

const HIGH_SEVERITY_ANTIHACK_TAGS_SRV = new Set([
  'SPEEDHACK',
  'LOCAL_SAVE_TAMPER',
  'LOCAL_DOWNGRADE_TAMPER',
  'SAVE_AUDIT',
  'SAVE_AUDIT_BLOCK',
  'SAVE_FRUIT_JUMP',
  'LB_MAX_M',
  'LB_MONEY_JUMP',
  'LB_DAY_JUMP',
]);

function isValidDiscordWebhookUrlSrv(raw) {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  return trimmed.length > 0 && trimmed.length <= 300 && DISCORD_WEBHOOK_URL_RE_SRV.test(trimmed);
}

function neutralizeDiscordMentionsSrv(text) {
  return String(text || '')
    .replace(/@(everyone|here)/gi, '@\u200b$1')
    .replace(/<@([!&]?\d+)>/g, '<@\u200b$1>');
}

function clampDiscordFieldSrv(value, maxLen) {
  const clean = neutralizeDiscordMentionsSrv(String(value || '').trim());
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1))}…`;
}

function formatDiscordQuoteSrv(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => `> ${line}`)
    .join('\n');
}

function formatVnTimestampSrv(nowMs = Date.now()) {
  try {
    return `${new Date(nowMs).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (Giờ VN)`;
  } catch {
    return new Date(nowMs).toISOString();
  }
}

function generateFeedbackTicketIdSrv(nowMs = Date.now()) {
  const tail = Math.abs(Math.floor(nowMs / 1000) % 1000)
    .toString(36)
    .toUpperCase()
    .padStart(2, '0');
  const rnd = Math.floor(Math.random() * 1296)
    .toString(36)
    .toUpperCase()
    .padStart(2, '0');
  return `#FB-${tail}${rnd}`.slice(0, 10);
}

function detectImageMagicMimeSrv(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { mime: 'image/gif', ext: 'gif' };
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

function sanitizeFeedbackFilenameSrv(rawName, forcedExt = 'jpg', usedNames = null) {
  const str = typeof rawName === 'string' ? rawName : '';
  const withoutPath = str.split(/[\\/]/).pop() || '';
  const stem =
    withoutPath
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'screenshot';
  let candidate = `${stem}.${forcedExt}`;
  if (usedNames) {
    let idx = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      candidate = `${stem}_${idx}.${forcedExt}`;
      idx += 1;
    }
    usedNames.add(candidate.toLowerCase());
  }
  return candidate;
}

async function postDiscordWebhookSrv(webhookUrl, payload, files = [], timeoutMs = 12000) {
  const cleanUrl = String(webhookUrl || '').trim();
  if (!isValidDiscordWebhookUrlSrv(cleanUrl)) {
    return { ok: false, status: 0, code: 'INVALID_WEBHOOK' };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let res;
    if (Array.isArray(files) && files.length > 0) {
      const outFd = new FormData();
      outFd.append('payload_json', JSON.stringify(payload));
      for (let i = 0; i < files.length; i++) {
        outFd.append(`files[${i}]`, files[i].blob, files[i].name);
      }
      res = await fetch(cleanUrl, {
        method: 'POST',
        body: outFd,
        signal: ctrl.signal,
      });
    } else {
      res = await fetch(cleanUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
    }
    return { ok: res.ok, status: res.status, code: res.ok ? 'OK' : 'UPSTREAM_ERROR' };
  } catch {
    return { ok: false, status: 504, code: 'UPSTREAM_TIMEOUT' };
  } finally {
    clearTimeout(timer);
  }
}

async function sendAntiHackDiscordAlertSrv(env, info) {
  const webhookUrl = String(env?.ANTIHACK_DISCORD_WEBHOOK || '').trim();
  if (!isValidDiscordWebhookUrlSrv(webhookUrl)) return false;
  const globalRl = checkRateLimit('ah_disc_global', 20, 60000);
  if (!globalRl.allowed) return false;

  const nowMs = Number(info?.nowMs) || Date.now();
  const tag = String(info?.tag || 'ANOMALY').trim().toUpperCase().slice(0, 36) || 'ANOMALY';
  const isHigh = HIGH_SEVERITY_ANTIHACK_TAGS_SRV.has(tag) || tag.startsWith('SAVE_');
  const shop = clampDiscordFieldSrv(info?.shopName || 'Tiệm Trái Cây', 60) || 'Tiệm Trái Cây';
  const moneyFmt = `${Math.round(Number(info?.money) || 0).toLocaleString('vi-VN')}đ`;
  const day = Math.max(1, Math.floor(Number(info?.day) || 1));
  const level = Math.max(1, Math.floor(Number(info?.level) || 1));

  const payload = {
    username: 'Tiệm Trái Cây · Cảnh báo Anti-Hack',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: isHigh ? '🚨 CẢNH BÁO ANTI-HACK (MỨC CAO)' : '⚠️ CẢNH BÁO BẤT THƯỜNG' },
        title: clampDiscordFieldSrv(`[${tag}] ${shop}`, 250),
        description: clampDiscordFieldSrv(formatDiscordQuoteSrv(info?.reason || 'Phát hiện dữ liệu bất thường'), 2000),
        color: isHigh ? 0xdc2626 : 0xf59e0b,
        fields: [
          { name: '🆔 UID', value: `\`${clampDiscordFieldSrv(info?.uid || 'unknown', 120)}\``, inline: true },
          { name: '🔍 Nguồn phát hiện', value: clampDiscordFieldSrv(info?.reporterShop || 'Worker Anti-Cheat', 120), inline: true },
          { name: '📊 Chỉ số lúc phát hiện', value: clampDiscordFieldSrv(`Ngày ${day} · Cấp ${level} · ${moneyFmt}`, 256), inline: false },
        ],
        footer: { text: clampDiscordFieldSrv(`Anti-Cheat · ${formatVnTimestampSrv(nowMs)}`, 200) },
        timestamp: new Date(nowMs).toISOString(),
      },
    ],
  };

  const r = await postDiscordWebhookSrv(webhookUrl, payload, [], 6000);
  return r.ok;
}

async function sendAdminLogDiscordSrv(env, request, user, entry) {
  const webhookUrl = String(env?.ADMIN_LOG_DISCORD_WEBHOOK || '').trim();
  if (!isValidDiscordWebhookUrlSrv(webhookUrl)) return false;
  const globalRl = checkRateLimit('adm_disc_global', 30, 60000);
  if (!globalRl.allowed) return false;

  const nowMs = Date.now();
  const sev = entry?.severity || 'info';
  const color =
    sev === 'danger' ? 0xdc2626 : sev === 'warn' ? 0xf59e0b : sev === 'success' ? 0x10b981 : 0x7c3aed;

  const cf = request?.cf && typeof request.cf === 'object' ? request.cf : {};
  const cfGeo = [cf.city, cf.region, cf.country].filter((x) => typeof x === 'string' && x.trim().length > 0).join(', ');
  const ip = request ? getClientIp(request) : '';
  const ipGeoText = [ip ? `IP: ${ip}` : '', cfGeo].filter(Boolean).join(' · ');

  const adminUid = String(user?.uid || 'unknown').slice(0, 80);
  const adminEmail = String(user?.email || '').slice(0, 100);

  const fields = [
    {
      name: '🛡️ Quản trị viên',
      value: clampDiscordFieldSrv(adminEmail ? `${adminEmail}\nUID: \`${adminUid}\`` : `UID: \`${adminUid}\``, 512),
      inline: true,
    },
    { name: '⚙️ Mã lệnh', value: `\`${clampDiscordFieldSrv(entry?.actionCode || 'admin', 80)}\``, inline: true },
  ];
  if (entry?.targetText) {
    fields.push({ name: '🎯 Đối tượng', value: clampDiscordFieldSrv(entry.targetText, 512), inline: false });
  }
  if (ipGeoText) {
    fields.push({ name: '📍 IP / Khu vực', value: clampDiscordFieldSrv(ipGeoText, 256), inline: false });
  }

  const payload = {
    username: 'Tiệm Trái Cây · Nhật ký Admin',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: '🛡️ NHẬT KÝ THAO TÁC ADMIN' },
        title: clampDiscordFieldSrv(entry?.actionLabel || entry?.actionCode || 'Thao tác quản trị', 250),
        description: clampDiscordFieldSrv(formatDiscordQuoteSrv(entry?.summary || 'Đã thực hiện thao tác quản trị.'), 2500),
        color,
        fields,
        footer: { text: clampDiscordFieldSrv(`Admin Audit · ${formatVnTimestampSrv(nowMs)}`, 200) },
        timestamp: new Date(nowMs).toISOString(),
      },
    ],
  };

  const r = await postDiscordWebhookSrv(webhookUrl, payload, [], 6000);
  return r.ok;
}

async function handleFeedbackSubmit(request, env) {
  const webhookUrl = String(env?.FEEDBACK_DISCORD_WEBHOOK || '').trim();
  if (!isValidDiscordWebhookUrlSrv(webhookUrl)) {
    return jsonResp(
      request,
      {
        ok: false,
        code: 'WEBHOOK_NOT_CONFIGURED',
        error: 'Kênh tiếp nhận báo lỗi chưa được cấu hình trên máy chủ.',
      },
      503,
    );
  }

  const optUser = await verifyFirebaseIdToken(request, env).catch(() => null);
  const clientIp = getClientIp(request);

  if (!optUser?.isAdmin) {
    const fastRl = checkRateLimit(`fb_fast:${clientIp}`, 1, 20000);
    if (!fastRl.allowed) {
      return rateLimitResp(request, fastRl.retryAfterMs);
    }
    const ipRl = checkRateLimit(`fb_ip:${clientIp}`, 3, 600000);
    if (!ipRl.allowed) {
      return rateLimitResp(request, ipRl.retryAfterMs);
    }
    if (optUser?.uid) {
      const uidRl = checkRateLimit(`fb_uid:${optUser.uid}`, 3, 600000);
      if (!uidRl.allowed) {
        return rateLimitResp(request, uidRl.retryAfterMs);
      }
    }
  }

  let categoryRaw = 'bug';
  let shopName = '';
  let message = '';
  let progressText = '';
  let assetsText = '';
  let guildText = '';
  let phaseText = '';
  let envText = '';
  let localOwnerUid = '';
  let displayNameHint = '';
  let tzText = '';
  let uaText = '';
  const rawAttachments = [];

  const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
  try {
    if (contentType.includes('multipart/form-data')) {
      const fd = await request.formData();
      const readField = (key) => {
        const v = fd.get(key);
        return typeof v === 'string' ? v : '';
      };
      categoryRaw = readField('category');
      shopName = readField('shopName');
      message = readField('message');
      progressText = readField('progress');
      assetsText = readField('assets');
      guildText = readField('guild');
      phaseText = readField('phase');
      envText = readField('env');
      localOwnerUid = readField('localOwnerUid');
      displayNameHint = readField('displayName');
      tzText = readField('tz');
      uaText = readField('ua');

      let hintNames = [];
      try {
        const parsedNames = JSON.parse(readField('attachmentNames') || '[]');
        if (Array.isArray(parsedNames)) hintNames = parsedNames.map((x) => (typeof x === 'string' ? x : ''));
      } catch {}
      const singleHintName = readField('attachmentName');

      const allParts = fd.getAll('attachment');
      for (let i = 0; i < allParts.length; i++) {
        const part = allParts[i];
        if (part && typeof part === 'object' && typeof part.arrayBuffer === 'function' && part.size > 0) {
          const nameHint =
            hintNames[i] ||
            (allParts.length === 1 && singleHintName ? singleHintName : '') ||
            (typeof part.name === 'string' ? part.name : `screenshot_${i + 1}.jpg`);
          rawAttachments.push({ part, nameHint });
        }
      }
    } else {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== 'object') {
        return jsonResp(request, { ok: false, code: 'INVALID_BODY', error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
      }
      categoryRaw = typeof body.category === 'string' ? body.category : 'bug';
      shopName = typeof body.shopName === 'string' ? body.shopName : '';
      message = typeof body.message === 'string' ? body.message : '';
      progressText = typeof body.progress === 'string' ? body.progress : '';
      assetsText = typeof body.assets === 'string' ? body.assets : '';
      guildText = typeof body.guild === 'string' ? body.guild : '';
      phaseText = typeof body.phase === 'string' ? body.phase : '';
      envText = typeof body.env === 'string' ? body.env : '';
      localOwnerUid = typeof body.localOwnerUid === 'string' ? body.localOwnerUid : '';
      displayNameHint = typeof body.displayName === 'string' ? body.displayName : '';
      tzText = typeof body.tz === 'string' ? body.tz : '';
      uaText = typeof body.ua === 'string' ? body.ua : '';
    }
  } catch {
    return jsonResp(request, { ok: false, code: 'INVALID_BODY', error: 'Không đọc được dữ liệu báo lỗi.' }, 400);
  }

  const cleanMsg = String(message || '').trim().slice(0, FEEDBACK_MAX_MSG_LEN_SRV);
  if (!cleanMsg) {
    return jsonResp(request, { ok: false, code: 'EMPTY_MESSAGE', error: 'Vui lòng nhập nội dung báo lỗi hoặc góp ý.' }, 400);
  }
  const cleanShop = String(shopName || '').trim().slice(0, FEEDBACK_MAX_SHOP_LEN_SRV) || 'Chưa đặt tên tiệm';
  const catKey =
    categoryRaw === 'suggestion' || categoryRaw === 'account' || categoryRaw === 'bug' ? categoryRaw : 'bug';
  const catMeta = FEEDBACK_CATEGORY_META_SRV[catKey];

  if (rawAttachments.length > FEEDBACK_MAX_IMAGES_SRV) {
    return jsonResp(
      request,
      { ok: false, code: 'TOO_MANY_FILES', error: `Chỉ được đính kèm tối đa ${FEEDBACK_MAX_IMAGES_SRV} ảnh.` },
      400,
    );
  }

  const verifiedFiles = [];
  const usedNames = new Set();
  let totalImageBytes = 0;
  for (const item of rawAttachments) {
    if (item.part.size > FEEDBACK_MAX_SINGLE_IMAGE_BYTES_SRV) {
      return jsonResp(request, { ok: false, code: 'FILE_TOO_LARGE', error: 'Mỗi ảnh đính kèm tối đa 2MB.' }, 413);
    }
    const rawBytes = new Uint8Array(await item.part.arrayBuffer());
    if (rawBytes.byteLength > FEEDBACK_MAX_SINGLE_IMAGE_BYTES_SRV) {
      return jsonResp(request, { ok: false, code: 'FILE_TOO_LARGE', error: 'Mỗi ảnh đính kèm tối đa 2MB.' }, 413);
    }
    totalImageBytes += rawBytes.byteLength;
    if (totalImageBytes > FEEDBACK_MAX_TOTAL_IMAGE_BYTES_SRV) {
      return jsonResp(request, { ok: false, code: 'FILE_TOO_LARGE', error: 'Tổng dung lượng ảnh vượt quá 7.5MB.' }, 413);
    }
    const detected = detectImageMagicMimeSrv(rawBytes);
    if (!detected) {
      return jsonResp(
        request,
        { ok: false, code: 'INVALID_IMAGE', error: 'Chỉ hỗ trợ đính kèm ảnh JPG, PNG, WebP hoặc GIF hợp lệ.' },
        400,
      );
    }
    const safeName = sanitizeFeedbackFilenameSrv(item.nameHint, detected.ext, usedNames);
    verifiedFiles.push({
      name: safeName,
      blob: new Blob([rawBytes], { type: detected.mime }),
    });
  }

  const cleanLocalUid = String(localOwnerUid || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const cleanNameHint = String(displayNameHint || '').trim().slice(0, 80);
  const uidText = optUser?.uid
    ? optUser.uid
    : cleanLocalUid
      ? `${cleanLocalUid} (Lưu trên máy, đang đăng xuất)`
      : 'Chưa đăng nhập (Khách)';
  const accountText = optUser?.uid
    ? `${cleanNameHint || 'Người chơi'} (${optUser.email || 'Không có email'})${optUser.emailVerified ? ' ✓' : ''}`
    : 'Chưa đăng nhập Google';

  const cf = request.cf && typeof request.cf === 'object' ? request.cf : {};
  const cfGeoParts = [cf.city, cf.region, cf.country].filter((x) => typeof x === 'string' && x.trim().length > 0);
  const cleanTz = String(tzText || '').trim().slice(0, 64);
  const locationParts = [];
  if (cfGeoParts.length > 0) locationParts.push(cfGeoParts.join(', '));
  if (cleanTz) locationParts.push(`[${cleanTz}]`);
  const locationText = locationParts.join(' ') || 'Không xác định';

  const nowMs = Date.now();
  const ticketId = generateFeedbackTicketIdSrv(nowMs);
  const sentAtVn = formatVnTimestampSrv(nowMs);
  const finalUa = String(uaText || request.headers.get('User-Agent') || '').trim().slice(0, 220);

  const fields = [
    { name: '🏪 Tên tiệm', value: clampDiscordFieldSrv(cleanShop, 256), inline: true },
    { name: '🆔 UID', value: `\`${clampDiscordFieldSrv(uidText, 180)}\``, inline: true },
    { name: '👤 Tài khoản', value: clampDiscordFieldSrv(accountText, 512), inline: false },
  ];
  if (progressText && progressText.trim()) {
    fields.push({ name: '📊 Tiến trình tiệm', value: clampDiscordFieldSrv(progressText, 512), inline: false });
  }
  if (assetsText && assetsText.trim()) {
    fields.push({ name: '💰 Tài sản & Vé Fruit', value: clampDiscordFieldSrv(assetsText, 512), inline: false });
  }
  if (guildText && guildText.trim()) {
    fields.push({ name: '🏛️ Hội / Chi nhánh', value: clampDiscordFieldSrv(guildText, 512), inline: true });
  }
  if (phaseText && phaseText.trim()) {
    fields.push({ name: '🎮 Màn hình hiện tại', value: clampDiscordFieldSrv(phaseText, 256), inline: true });
  }
  if (envText && envText.trim()) {
    fields.push({ name: '📱 Màn hình & Ngôn ngữ', value: clampDiscordFieldSrv(envText, 512), inline: true });
  }
  fields.push({ name: '📍 Khu vực / Múi giờ', value: clampDiscordFieldSrv(locationText, 512), inline: true });
  if (finalUa) {
    fields.push({ name: '🌐 Thiết bị', value: clampDiscordFieldSrv(finalUa, 512), inline: false });
  }
  if (verifiedFiles.length >= 2) {
    fields.push({
      name: '🖼️ Ảnh đính kèm',
      value: `${verifiedFiles.length} ảnh (hiển thị ngay bên dưới thẻ này)`,
      inline: false,
    });
  }

  const embed = {
    author: { name: `${catMeta.icon} ${catMeta.label.toUpperCase()} · ${ticketId}` },
    title: clampDiscordFieldSrv(`Tiệm: ${cleanShop}`, 250),
    description: clampDiscordFieldSrv(formatDiscordQuoteSrv(cleanMsg), 3800),
    color: catMeta.color,
    fields,
    footer: { text: clampDiscordFieldSrv(`${ticketId} · Tiệm Trái Cây Sài Gòn · ${sentAtVn}`, 200) },
    timestamp: new Date(nowMs).toISOString(),
  };
  if (verifiedFiles.length === 1) {
    embed.image = { url: `attachment://${verifiedFiles[0].name}` };
  }

  const discordPayload = {
    username: 'Tiệm Trái Cây · Báo lỗi & Góp ý',
    allowed_mentions: { parse: [] },
    embeds: [embed],
  };

  const sent = await postDiscordWebhookSrv(
    webhookUrl,
    discordPayload,
    verifiedFiles,
    verifiedFiles.length > 0 ? 18000 : 12000,
  );
  if (!sent.ok) {
    if (sent.status === 429) {
      return rateLimitResp(request, 20000);
    }
    return jsonResp(
      request,
      {
        ok: false,
        code: sent.code === 'UPSTREAM_TIMEOUT' ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_ERROR',
        error: 'Không gửi được tới kênh tiếp nhận, vui lòng thử lại sau.',
      },
      sent.code === 'UPSTREAM_TIMEOUT' ? 504 : 502,
    );
  }
  return jsonResp(request, { ok: true, ticketId, attachments: verifiedFiles.length, serverTime: nowMs });
}

const _clientErrDedup = new Map();
const CLIENT_ERR_DEDUP_WINDOW_MS = 10 * 60 * 1000;

function sanitizeClientErrorTextSrv(raw, maxLen = 300) {
  const cleaned = String(raw || '')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/([?&](?:auth|token|key|apiKey|secret|sig)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim();
  return clampDiscordFieldSrv(cleaned, maxLen);
}

async function sendClientErrorDiscordSrv(env, info) {
  const webhookUrl = String(env?.ERROR_LOG_DISCORD_WEBHOOK || '').trim();
  if (!isValidDiscordWebhookUrlSrv(webhookUrl)) return false;
  const globalRl = checkRateLimit('cerr_disc_global', 20, 60000);
  if (!globalRl.allowed) return false;

  const nowMs = Number(info?.nowMs) || Date.now();
  const hash = String(info?.hash || 'err').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'err';
  const source = clampDiscordFieldSrv(info?.source || 'runtime', 24) || 'runtime';
  const safeMsg = sanitizeClientErrorTextSrv(info?.message || 'Unknown error', 500) || 'Unknown error';
  const safeStack = sanitizeClientErrorTextSrv(info?.stack || '', 450);
  const shop = clampDiscordFieldSrv(info?.shopName || 'Khách', 60) || 'Khách';
  const uid = clampDiscordFieldSrv(info?.uid || 'GUEST', 80) || 'GUEST';
  const day = Math.max(1, Math.floor(Number(info?.day) || 1));
  const level = Math.max(1, Math.floor(Number(info?.level) || 1));
  const moneyFmt = `${Math.round(Number(info?.money) || 0).toLocaleString('vi-VN')}đ`;
  const phase = clampDiscordFieldSrv(info?.phase || 'game', 32) || 'game';
  const device = clampDiscordFieldSrv(info?.device || '', 120);
  const locationText = clampDiscordFieldSrv(info?.locationText || '', 120);
  const occ = Math.max(1, Math.floor(Number(info?.occurrences) || 1));

  const descParts = [formatDiscordQuoteSrv(safeMsg)];
  if (safeStack) {
    descParts.push(`\`\`\`\n${safeStack}\n\`\`\``);
  }

  const fields = [
    { name: '🏪 Tiệm / Người chơi', value: clampDiscordFieldSrv(`${shop}\nUID: \`${uid}\``, 256), inline: true },
    { name: '🎮 Màn hình & Nguồn', value: clampDiscordFieldSrv(`\`${phase}\` · \`${source}\``, 128), inline: true },
    { name: '📊 Tiến trình', value: clampDiscordFieldSrv(`Ngày ${day} · Cấp ${level} · ${moneyFmt}`, 256), inline: false },
  ];
  if (device) {
    fields.push({ name: '📱 Thiết bị', value: device, inline: true });
  }
  if (locationText) {
    fields.push({ name: '📍 Khu vực', value: locationText, inline: true });
  }
  if (occ > 1) {
    fields.push({ name: '🔁 Số lần ghi nhận (cửa sổ gần nhất)', value: `${occ} lần`, inline: false });
  }

  const payload = {
    username: 'Tiệm Trái Cây · Nhật ký Lỗi Máy Khách',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: `🪲 LỖI TỰ ĐỘNG TỪ MÁY NGƯỜI CHƠI · #${hash}` },
        title: clampDiscordFieldSrv(`[${source.toUpperCase()}] ${safeMsg}`, 250),
        description: clampDiscordFieldSrv(descParts.join('\n\n'), 3200),
        color: 0x9333ea,
        fields,
        footer: { text: clampDiscordFieldSrv(`Client Error #${hash} · ${formatVnTimestampSrv(nowMs)}`, 200) },
        timestamp: new Date(nowMs).toISOString(),
      },
    ],
  };

  const r = await postDiscordWebhookSrv(webhookUrl, payload, [], 6000);
  return r.ok;
}

async function handleClientErrorReport(request, env, ctx) {
  const webhookUrl = String(env?.ERROR_LOG_DISCORD_WEBHOOK || '').trim();
  if (!isValidDiscordWebhookUrlSrv(webhookUrl)) {
    return jsonResp(request, { ok: true, delivered: false });
  }
  const clientIp = getClientIp(request);
  const fastRl = checkRateLimit(`cerr_fast:${clientIp}`, 1, 10000);
  if (!fastRl.allowed) {
    return rateLimitResp(request, fastRl.retryAfterMs);
  }
  const ipRl = checkRateLimit(`cerr_ip:${clientIp}`, 6, 600000);
  if (!ipRl.allowed) {
    return rateLimitResp(request, ipRl.retryAfterMs);
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return jsonResp(request, { ok: false, code: 'INVALID_BODY', error: 'Dữ liệu lỗi không hợp lệ.' }, 400);
  }
  const cleanMsg = sanitizeClientErrorTextSrv(body.message || '', 500);
  if (!cleanMsg) {
    return jsonResp(request, { ok: false, code: 'EMPTY_MESSAGE', error: 'Thiếu nội dung lỗi.' }, 400);
  }

  const optUser = await verifyFirebaseIdToken(request, env).catch(() => null);
  const nowMs = Date.now();
  const source = String(body.source || 'runtime').trim().slice(0, 24) || 'runtime';
  const hash =
    String(body.hash || '')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 16) || `e${Math.abs(nowMs % 99999).toString(36)}`;

  if (_clientErrDedup.size > 1500) {
    for (const [k, rec] of _clientErrDedup) {
      if (!rec || rec.exp <= nowMs) _clientErrDedup.delete(k);
    }
  }
  const dedupKey = `${source}:${hash}`;
  const prev = _clientErrDedup.get(dedupKey);
  if (prev && prev.exp > nowMs) {
    prev.count = (prev.count || 1) + 1;
    // Chỉ gửi nhắc lại vào mốc 10, 50, 200 lần trong cửa sổ 10 phút để tránh spam kênh Discord
    if (prev.count !== 10 && prev.count !== 50 && prev.count !== 200) {
      return jsonResp(request, { ok: true, delivered: false, deduped: true, occurrences: prev.count });
    }
  } else {
    _clientErrDedup.set(dedupKey, { exp: nowMs + CLIENT_ERR_DEDUP_WINDOW_MS, count: 1 });
  }
  const occ = _clientErrDedup.get(dedupKey)?.count || 1;

  const cf = request.cf && typeof request.cf === 'object' ? request.cf : {};
  const cfGeo = [cf.city, cf.region, cf.country].filter((x) => typeof x === 'string' && x.trim().length > 0).join(', ');
  const cleanTz = String(body.tz || '').trim().slice(0, 48);
  const locationText = [cfGeo, cleanTz ? `[${cleanTz}]` : ''].filter(Boolean).join(' ');

  const info = {
    hash,
    source,
    message: cleanMsg,
    stack: sanitizeClientErrorTextSrv(body.stack || '', 450),
    uid: optUser?.uid || String(body.uid || 'GUEST').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'GUEST',
    shopName: String(body.shopName || 'Khách').trim().slice(0, 48) || 'Khách',
    day: Number(body.day) || 1,
    level: Number(body.level) || 1,
    money: Number(body.money) || 0,
    phase: String(body.phase || 'game').trim().slice(0, 24) || 'game',
    device: String(body.device || request.headers.get('User-Agent') || '').trim().slice(0, 120),
    locationText,
    occurrences: occ,
    nowMs,
  };

  if (ctx) {
    runBg(ctx, sendClientErrorDiscordSrv(env, info));
  } else {
    await sendClientErrorDiscordSrv(env, info).catch(() => null);
  }
  return jsonResp(request, { ok: true, delivered: true, hash, occurrences: occ });
}

async function sendGuildWeeklyRecapDiscordSrv(env, histData) {
  const webhookUrl = String(env?.GUILD_RECAP_DISCORD_WEBHOOK || '').trim();
  if (!isValidDiscordWebhookUrlSrv(webhookUrl)) return false;
  const rows = Array.isArray(histData?.rows) ? histData.rows.slice(0, 10) : [];
  if (rows.length === 0) return false;

  const nowMs = Number(histData?.settledAt) || Date.now();
  const weekKey = clampDiscordFieldSrv(histData?.weekKey || 'Tuần vừa qua', 32);
  const medals = ['🥇', '🥈', '🥉'];
  const lines = rows.map((row, idx) => {
    const rank = Number(row?.rank) > 0 ? Math.floor(Number(row.rank)) : idx + 1;
    const prefix = medals[rank - 1] || `**#${rank}**`;
    const tag = row?.tag ? `[${clampDiscordFieldSrv(row.tag, 12)}] ` : '';
    const name = clampDiscordFieldSrv(row?.name || 'Hội Chủ Tiệm', 48);
    const lv = Math.max(1, Math.floor(Number(row?.level) || 1));
    const pts = Math.max(0, Math.floor(Number(row?.rankPts) || 0)).toLocaleString('vi-VN');
    const coins = Math.max(0, Math.floor(Number(row?.coins) || 0)).toLocaleString('vi-VN');
    return `${prefix} ${tag}**${name}** (Lv.${lv}) — **${pts}** điểm · 🪙 +${coins} Xu Hội`;
  });

  const champ = rows[0];
  const champTag = champ?.tag ? `[${clampDiscordFieldSrv(champ.tag, 12)}] ` : '';
  const champName = clampDiscordFieldSrv(champ?.name || 'Hội Chủ Tiệm', 48);
  const champPts = Math.max(0, Math.floor(Number(champ?.rankPts) || 0)).toLocaleString('vi-VN');
  const fields = [
    {
      name: '👑 Quán Quân Tuần',
      value: clampDiscordFieldSrv(`${champTag}**${champName}** · **${champPts} điểm**`, 512),
      inline: false,
    },
  ];
  if (champ?.leadTitle || champ?.memTitle) {
    const titleParts = [];
    if (champ.leadTitle) titleParts.push(`Hội Trưởng: *${clampDiscordFieldSrv(champ.leadTitle, 64)}*`);
    if (champ.memTitle) titleParts.push(`Thành Viên: *${clampDiscordFieldSrv(champ.memTitle, 64)}*`);
    fields.push({
      name: '🎖️ Danh Hiệu Vinh Danh Top 1',
      value: clampDiscordFieldSrv(titleParts.join(' · '), 512),
      inline: false,
    });
  }

  const payload = {
    username: 'Tiệm Trái Cây · BXH Hội Tuần',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: '🏆 TỔNG KẾT BẢNG XẾP HẠNG HỘI CUỐI TUẦN' },
        title: clampDiscordFieldSrv(`Vinh Danh Top ${rows.length} Hội Xuất Sắc Nhất · Tuần ${weekKey}`, 250),
        description: clampDiscordFieldSrv(lines.join('\n'), 3600),
        color: 0xeab308,
        fields,
        footer: { text: clampDiscordFieldSrv(`Tổng kết tự động · Tuần ${weekKey} · ${formatVnTimestampSrv(nowMs)}`, 200) },
        timestamp: new Date(nowMs).toISOString(),
      },
    ],
  };

  const r = await postDiscordWebhookSrv(webhookUrl, payload, [], 8000);
  return r.ok;
}

// ============================================================================
// DISCORD ADMIN SLASH COMMANDS (/soi, /ban, /unban, /an-bxh)
// ============================================================================

const DISCORD_ADMIN_COMMANDS_SRV = [
  {
    name: 'soi',
    description: 'Soi hồ sơ người chơi (nhập UID, tên tiệm hoặc mã giới thiệu)',
    type: 1,
    dm_permission: false,
    default_member_permissions: '0',
    options: [
      {
        name: 'tu_khoa',
        description: 'UID, tên tiệm (có dấu/không dấu) hoặc mã giới thiệu',
        type: 3,
        required: true,
      },
    ],
  },
  {
    name: 'ban',
    description: 'Khóa vĩnh viễn tài khoản người chơi & gỡ khỏi BXH',
    type: 1,
    dm_permission: false,
    default_member_permissions: '0',
    options: [
      { name: 'uid', description: 'UID tài khoản cần khóa', type: 3, required: true },
      { name: 'ly_do', description: 'Lý do khóa tài khoản (lưu vào Nhật ký Admin)', type: 3, required: false },
    ],
  },
  {
    name: 'unban',
    description: 'Mở khóa tài khoản người chơi đã bị Ban',
    type: 1,
    dm_permission: false,
    default_member_permissions: '0',
    options: [
      { name: 'uid', description: 'UID tài khoản cần mở khóa', type: 3, required: true },
      { name: 'ly_do', description: 'Ghi chú lý do mở khóa (tùy chọn)', type: 3, required: false },
    ],
  },
  {
    name: 'an-bxh',
    description: 'Ẩn hoặc hiện lại tài khoản trên BXH toàn server',
    type: 1,
    dm_permission: false,
    default_member_permissions: '0',
    options: [
      { name: 'uid', description: 'UID tài khoản cần chỉnh trạng thái BXH', type: 3, required: true },
      {
        name: 'che_do',
        description: 'Chọn ẩn hoặc hiện lại trên BXH',
        type: 3,
        required: true,
        choices: [
          { name: 'Ẩn khỏi BXH', value: 'an' },
          { name: 'Hiện lại lên BXH', value: 'hien' },
        ],
      },
      { name: 'ly_do', description: 'Ghi chú lý do (tùy chọn)', type: 3, required: false },
    ],
  },
];

function discordJsonRespSrv(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function hexToUint8ArraySrv(hex) {
  if (typeof hex !== 'string') return null;
  const clean = hex.trim();
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function verifyDiscordEd25519SignatureSrv(publicKeyHex, signatureHex, timestamp, rawBody) {
  try {
    if (typeof timestamp !== 'string' || !/^\d{9,12}$/.test(timestamp.trim())) return false;
    const tsSec = parseInt(timestamp.trim(), 10);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > 300) return false;

    const pubBytes = hexToUint8ArraySrv(publicKeyHex);
    const sigBytes = hexToUint8ArraySrv(signatureHex);
    if (!pubBytes || pubBytes.length !== 32 || !sigBytes || sigBytes.length !== 64) return false;
    if (!crypto?.subtle) return false;

    const msgBytes = new TextEncoder().encode(`${timestamp.trim()}${rawBody}`);
    let key = null;
    let verifyAlg = 'Ed25519';
    try {
      key = await crypto.subtle.importKey('raw', pubBytes, { name: 'Ed25519' }, false, ['verify']);
    } catch {
      verifyAlg = 'NODE-ED25519';
      key = await crypto.subtle.importKey(
        'raw',
        pubBytes,
        { name: 'NODE-ED25519', namedCurve: 'NODE-ED25519' },
        false,
        ['verify'],
      );
    }
    return await crypto.subtle.verify(verifyAlg, key, sigBytes, msgBytes);
  } catch {
    return false;
  }
}

function parseDiscordIdAllowlistSrv(raw) {
  const out = new Set();
  if (typeof raw !== 'string') return out;
  for (const part of raw.split(/[\s,;]+/)) {
    const clean = part.trim();
    if (/^\d{15,22}$/.test(clean)) out.add(clean);
  }
  return out;
}

function authorizeDiscordAdminInteractionSrv(env, interaction) {
  if (!interaction || typeof interaction !== 'object') {
    return { ok: false, reason: 'Dữ liệu lệnh Discord không hợp lệ.' };
  }
  const expectedAppId = String(env?.DISCORD_APP_ID || '').trim();
  if (/^\d{15,22}$/.test(expectedAppId) && String(interaction.application_id || '').trim() !== expectedAppId) {
    return { ok: false, reason: 'Application ID không khớp cấu hình máy chủ.' };
  }
  const allowedUsers = parseDiscordIdAllowlistSrv(env?.DISCORD_ADMIN_USER_ID || '');
  if (allowedUsers.size === 0) {
    return { ok: false, reason: 'Máy chủ chưa cấu hình Secret DISCORD_ADMIN_USER_ID trên Cloudflare Worker.' };
  }
  const callerUser =
    interaction.member?.user && typeof interaction.member.user === 'object' ? interaction.member.user : interaction.user;
  const callerId = String(callerUser?.id || '').trim();
  if (!/^\d{15,22}$/.test(callerId) || !allowedUsers.has(callerId)) {
    return { ok: false, reason: '⛔ Tài khoản Discord của bạn không có quyền dùng lệnh quản trị game.' };
  }
  const guildId = String(interaction.guild_id || '').trim();
  const allowedGuilds = parseDiscordIdAllowlistSrv(env?.DISCORD_ADMIN_GUILD_ID || '');
  if (allowedGuilds.size > 0 && (!guildId || !allowedGuilds.has(guildId))) {
    return { ok: false, reason: '⛔ Lệnh quản trị chỉ được phép chạy trong Server Discord Admin đã chỉ định.' };
  }
  const channelId = String(interaction.channel_id || '').trim();
  const allowedChannels = parseDiscordIdAllowlistSrv(env?.DISCORD_ADMIN_CHANNEL_ID || '');
  if (allowedChannels.size > 0 && (!channelId || !allowedChannels.has(channelId))) {
    return { ok: false, reason: '⛔ Vui lòng chạy lệnh này đúng kênh quản trị đã cấu hình.' };
  }
  const uname = String(callerUser?.global_name || callerUser?.username || callerId).trim();
  return {
    ok: true,
    callerId,
    callerTag: clampDiscordFieldSrv(uname, 60) || callerId,
  };
}

function extractDiscordCommandOptionsSrv(interaction) {
  const out = {};
  const list = interaction?.data?.options;
  if (!Array.isArray(list)) return out;
  for (const item of list) {
    if (!item || typeof item.name !== 'string') continue;
    if (item.value !== undefined && item.value !== null) {
      out[item.name] = String(item.value).trim();
    }
  }
  return out;
}

function formatCompactVndSrv(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return '0đ';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(Math.round(n));
  if (abs >= 1_000_000_000_000) return `${sign}${(abs / 1_000_000_000_000).toFixed(2)} nghìn tỷ đ`;
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)} tỷ đ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)} triệu đ`;
  return `${sign}${abs.toLocaleString('vi-VN')}đ`;
}

function buildDiscordSoiCandidatesPayloadSrv(query, candidates, nowMs) {
  const safeQ = clampDiscordFieldSrv(query, 60);
  const topList = (Array.isArray(candidates) ? candidates : []).slice(0, 12);
  const lines = topList.map((c, idx) => {
    const shop = clampDiscordFieldSrv(c?.shopName || 'Tiệm Trái Cây', 36);
    const uid = clampDiscordFieldSrv(c?.uid || '', 64);
    const day = Math.max(1, Math.floor(Number(c?.day) || 1));
    const lv = Math.max(1, Math.floor(Number(c?.level) || 1));
    const money = formatCompactVndSrv(Number(c?.money) || 0);
    return `**${idx + 1}. ${shop}** — Ngày ${day} · Lv.${lv} · ${money}\n└ UID: \`${uid}\``;
  });
  return {
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: '🔍 KẾT QUẢ TÌM KIẾM HỒ SƠ' },
        title: clampDiscordFieldSrv(`Tìm thấy ${candidates.length} tiệm khớp từ khóa "${safeQ}"`, 240),
        description: clampDiscordFieldSrv(
          `${lines.join('\n')}\n\n💡 Copy mã **UID** bên trên rồi chạy \`/soi tu_khoa:<UID>\` để xem chi tiết!`,
          3600,
        ),
        color: 0x0ea5e9,
        footer: { text: clampDiscordFieldSrv(`Tra cứu quản trị · ${formatVnTimestampSrv(nowMs)}`, 200) },
        timestamp: new Date(nowMs).toISOString(),
      },
    ],
  };
}

const SOI_PET_NAME_MAP_SRV = {
  cat: 'Mèo Mướp',
  meo_muop: 'Mèo Mướp',
  shiba: 'Bé Shiba',
};

const SOI_UNIT_NAME_MAP_SRV = {
  main: 'Tiệm chính',
  branch2: 'Chi nhánh 2',
  xuong: 'Xưởng chế biến',
  vua: 'Vựa trái cây đêm',
};

const SOI_DISTRICT_NAME_MAP_SRV = {
  q1: 'Quận 1 (Mặt tiền trung tâm)',
  q10: 'Quận 10 (Khu sinh viên)',
  q5: 'Quận 5 (Phố chợ sầm uất)',
};

const SOI_EQUIP_NAME_MAP_SRV = {
  dao_got_xin: 'Dao gọt xịn',
  dao_chef: 'Dao Chef Nhật',
  may_cat_trai_cay: 'Máy cắt trái cây',
  may_xay_sinh_to: 'Máy xay sinh tố',
  may_xay_cong_nghiep: 'Máy xay công nghiệp',
  may_ep_cham: 'Máy ép chậm',
  may_ep_cong_suat_lon: 'Máy ép công suất lớn',
  tu_mat_trung_bay: 'Tủ mát trưng bày',
  tu_mat_doi: 'Tủ mát đôi',
  quay_topping: 'Quầy Topping',
  bang_hieu_den_led: 'Bảng hiệu đèn LED',
  loa_keo_quang_cao: 'Loa kéo quảng cáo',
  quat_hoi_nuoc: 'Quạt hơi nước',
  may_lanh: 'Máy lạnh',
  may_bao_da: 'Máy bào đá',
  may_bao_da_tu_dong: 'Máy bào đá tự động',
  may_lam_kem_dua: 'Máy làm kem dừa',
  may_say_trai_cay: 'Máy sấy trái cây',
  may_ep_mia: 'Máy ép mía',
  may_ep_mia_sieu_toc: 'Máy ép mía siêu tốc',
  may_pos_tinh_tien: 'Máy POS tính tiền',
  may_in_tem_dan: 'Máy in tem dán',
  may_dong_nap_ly: 'Máy đóng nắp ly',
  xe_day_giao_hang: 'Xe đẩy giao hàng',
  bo_ban_ghe_go: 'Bộ bàn ghế gỗ',
  bo_ban_ghe_sofa: 'Bộ bàn ghế Sofa',
  dan_den_trang_tri: 'Dàn đèn trang trí',
  cay_xanh_phong_thuy: 'Cây xanh phong thủy',
  camera_an_ninh: 'Camera an ninh',
  wifi_mien_phi: 'Wifi miễn phí',
};

const SOI_ORCHARD_NAME_MAP_SRV = {
  cai_be: 'Vườn Xoài Cát Cái Bè',
  ben_tre: 'Vườn Dừa Xiêm Bến Tre',
  vinh_long: 'Vườn Bưởi Năm Roi Vĩnh Long',
  lai_vung: 'Vườn Quýt Hồng Lai Vung',
  long_khanh: 'Vườn Chôm Chôm Long Khánh',
  cai_mon: 'Vườn Sầu Riêng Cái Mơn',
  da_lat: 'Vườn Dâu Tây Đà Lạt',
  phan_thiet: 'Vườn Thanh Long Phan Thiết',
};

const SOI_GENERATOR_NAME_MAP_SRV = {
  gen_mini: 'Máy phát Mini',
  gen_2kw: 'Máy phát 2kW',
  gen_5kw: 'Máy phát 5kW',
  gen_ind: 'Máy phát 15kW',
  gen_15kw: 'Máy phát 15kW',
  gen_solar: 'Điện mặt trời + Pin',
};

const SOI_RING_NAME_MAP_SRV = {
  ring_co_la: 'Nhẫn Cỏ Lá',
  ring_bac: 'Nhẫn Bạc Ánh Trăng',
  ring_vang: 'Nhẫn Vàng Sơn Thủy',
  ring_kim_cuong: 'Nhẫn Kim Cương Vĩnh Cửu',
  ring_phuong_hoang: 'Nhẫn Phượng Hoàng Lửa',
};

const SOI_FRUIT_NAME_MAP_SRV = {
  dua_hau: 'Dưa hấu',
  xoai: 'Xoài',
  oi: 'Ổi',
  coc: 'Cóc',
  thom: 'Thơm',
  chuoi: 'Chuối',
  cam: 'Cam',
  buoi: 'Bưởi',
  thanh_long: 'Thanh long',
  nhan: 'Nhãn',
  vai: 'Vải',
  chom_chom: 'Chôm chôm',
  mang_cut: 'Măng cụt',
  sau_rieng: 'Sầu riêng',
  dau_tay: 'Dâu tây',
  bo: 'Bơ',
  dua_xiem: 'Dừa xiêm',
  mit: 'Mít',
  vua_sua: 'Vú sữa',
  vu_sua: 'Vú sữa',
  nho: 'Nho',
  tao: 'Táo',
  le: 'Lê',
  kiwi: 'Kiwi',
  viet_quat: 'Việt quất',
  cherry: 'Cherry',
  luu: 'Lựu',
  hong_gion: 'Hồng giòn',
  quyt: 'Quýt',
  chanh_day: 'Chanh dây',
  mang_cau: 'Mãng cầu',
  du_du: 'Đu đủ',
  sapoche: 'Sapôchê',
  mia: 'Mía',
};

function fmtSoiIntSrv(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  return Math.round(v).toLocaleString('vi-VN');
}

function fmtSoiFracSrv(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return '0';
  return (Math.round(v * 100) / 100).toLocaleString('vi-VN');
}

function fmtSoiDurationSrv(secRaw) {
  const sec = Math.max(0, Math.floor(Number(secRaw) || 0));
  if (sec <= 0) return '0 phút';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}g ${m}p`;
  return `${m}p ${sec % 60}s`;
}

function fmtSoiTimeMsSrv(msRaw) {
  const n = Number(msRaw) || 0;
  if (n <= 0) return 'Chưa có';
  try {
    return new Date(n).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false });
  } catch {
    return String(n);
  }
}

function measureDiscordEmbedsTotalCharsSrv(embeds) {
  let total = 0;
  for (const emb of embeds || []) {
    if (!emb || typeof emb !== 'object') continue;
    total += String(emb.title || '').length;
    total += String(emb.description || '').length;
    total += String(emb.author?.name || '').length;
    total += String(emb.footer?.text || '').length;
    if (Array.isArray(emb.fields)) {
      for (const f of emb.fields) {
        total += String(f?.name || '').length;
        total += String(f?.value || '').length;
      }
    }
  }
  return total;
}

function enforceDiscordEmbedsBudgetSrv(embeds, maxTotalChars = 5600) {
  const list = (Array.isArray(embeds) ? embeds : []).slice(0, 10);
  for (const emb of list) {
    if (emb.author?.name) emb.author.name = clampDiscordFieldSrv(emb.author.name, 240);
    if (emb.title) emb.title = clampDiscordFieldSrv(emb.title, 240);
    if (emb.description) emb.description = clampDiscordFieldSrv(emb.description, 3500);
    if (emb.footer?.text) emb.footer.text = clampDiscordFieldSrv(emb.footer.text, 200);
    if (Array.isArray(emb.fields)) {
      emb.fields = emb.fields.slice(0, 25).map((f) => ({
        name: clampDiscordFieldSrv(f?.name || '•', 200) || '•',
        value: clampDiscordFieldSrv(f?.value || '—', 950) || '—',
        inline: Boolean(f?.inline),
      }));
    }
  }

  let guard = 0;
  while (measureDiscordEmbedsTotalCharsSrv(list) > maxTotalChars && guard < 40) {
    guard++;
    const over = measureDiscordEmbedsTotalCharsSrv(list) - maxTotalChars;
    let longestField = null;
    for (const emb of list) {
      for (const f of emb.fields || []) {
        if (!longestField || String(f.value || '').length > String(longestField.value || '').length) {
          longestField = f;
        }
      }
    }
    if (!longestField || String(longestField.value || '').length <= 80) break;
    const cur = String(longestField.value);
    const cut = Math.min(cur.length - 60, Math.max(40, over + 20));
    const nextLen = Math.max(60, cur.length - cut);
    longestField.value = `${cur.slice(0, nextLen).trimEnd()}…`;
  }
  return list;
}

function buildDiscordSoiPlayerPayloadSrv(inspectBody, nowMs) {
  const s = inspectBody?.summary || {};
  const id = s.identity || {};
  const diag = s.diagnostics || {};
  const fin = s.finance || {};
  const acGrants = s.acGrants || null;
  const shop = s.shop || null;
  const ent = s.enterprises || null;
  const house = s.house || null;
  const soc = s.socialAndEvents || null;
  const verdict = diag.verdict || {};

  const uid = clampDiscordFieldSrv(id.uid || 'unknown', 80);
  const shopName = clampDiscordFieldSrv(id.shopName || 'Tiệm Trái Cây', 64) || 'Tiệm Trái Cây';
  const isBanned = Boolean(id.isBanned);
  const isHidden = Boolean(id.isHiddenFromLb);

  const statusParts = [isBanned ? '⛔ ĐANG BỊ KHÓA (BAN)' : '✅ Đang hoạt động'];
  if (isHidden) statusParts.push('🙈 Đang ẩn BXH');

  const hackPct = Math.max(0, Math.min(100, Math.round(Number(verdict.hackPct) || 0)));
  const normalPct = Math.max(0, Math.min(100, Math.round(Number(verdict.normalPct ?? 100 - hackPct))));
  const verdictLvl = String(verdict.verdictLevel || 'clean');
  const verdictLabel = clampDiscordFieldSrv(verdict.verdictLabel || 'BÌNH THƯỜNG', 80);
  const color = isBanned
    ? 0xdc2626
    : verdictLvl === 'critical' || verdictLvl === 'high' || hackPct >= 60
      ? 0xef4444
      : verdictLvl === 'medium' || hackPct >= 30
        ? 0xf59e0b
        : 0x10b981;

  const hasSaveData = Boolean(diag && diag.hasSaveData !== false && (s.finance || id.hasDecodedSave));
  const day = Math.max(1, Math.floor(Number(fin.day) || 1));
  const level = Math.max(1, Math.floor(Number(fin.level) || 1));
  const saveSourceText =
    id.saveSource === 'firestore'
      ? `Firestore (Rev #${fmtSoiIntSrv(id.revision)})`
      : id.saveSource === 'rtdb_backup'
        ? `RTDB Backup (Rev #${fmtSoiIntSrv(id.revision)})`
        : id.hasFirestoreAccount
          ? 'Có Doc (Chưa giải mã Save)'
          : 'Chưa lưu Cloud';

  const ownerLabel = id.owner === 'chi' ? 'Nữ (Chị)' : id.owner === 'anh' ? 'Nam (Anh)' : 'Chưa rõ';
  const rankParts = [];
  if (id.lbGlobalRank) {
    rankParts.push(
      `Tiền: **#${fmtSoiIntSrv(id.lbGlobalRank)}**${id.lbGlobalMoney !== null && id.lbGlobalMoney !== undefined ? ` (${formatCompactVndSrv(id.lbGlobalMoney)})` : ''}`,
    );
  } else {
    rankParts.push('Tiền: Chưa lên Top');
  }
  if (id.lbDecorRank) {
    rankParts.push(
      `Nhà: **#${fmtSoiIntSrv(id.lbDecorRank)}**${id.lbDecorScore !== null && id.lbDecorScore !== undefined ? ` (${fmtSoiIntSrv(id.lbDecorScore)}đ)` : ''}`,
    );
  } else {
    rankParts.push('Nhà: Chưa lên Top');
  }

  const selfFruitDiff = Number(diag.selfEarnedFruit ?? 0);
  const knownLocalHouseAndCatFruit =
    Math.max(0, Math.floor(Number(house?.decorBp) || 0)) +
    Math.max(0, Math.floor(Number(house?.hcp?.n) || 0)) +
    Math.max(0, Math.floor(Number(house?.ccp?.n) || 0)) +
    Math.max(0, Math.floor(Number(house?.hrw?.t) || 0));
  const unexplainedFruit = selfFruitDiff - knownLocalHouseAndCatFruit;

  const reasons = Array.isArray(verdict.reasons) ? verdict.reasons : [];
  const reasonLines = reasons.slice(0, 6).map((r) => {
    const tone = String(r?.tone || 'good');
    const icon = tone === 'danger' ? '🚨' : tone === 'warn' ? '⚠️' : '✅';
    const dNum = Number(r?.delta) || 0;
    const deltaTag = dNum !== 0 ? ` (${dNum > 0 ? `+${dNum}` : dNum}%)` : '';
    return `${icon} **${clampDiscordFieldSrv(r?.title || '', 70)}${deltaTag}**: ${clampDiscordFieldSrv(r?.detail || '', 130)}`;
  });

  const structuralText =
    Array.isArray(diag.structuralIssues) && diag.structuralIssues.length > 0
      ? `⚠️ ${diag.structuralIssues.slice(0, 3).join(' · ')}`
      : diag.impossibleFlags
        ? '⚠️ Có chỉ số vượt giới hạn'
        : '✅ Toàn vẹn, không có số lẻ RAM';

  const embed1Fields = [
    {
      name: '📋 Định danh & Cloud Save',
      value: clampDiscordFieldSrv(
        [
          `Trạng thái: **${statusParts.join(' · ')}**`,
          `Nhân vật: **${ownerLabel}** · Mã tiệm (FP): \`${id.fingerprint || '—'}\`${id.seed ? ` · Seed: \`${id.seed}\`` : ''}`,
          `Nguồn Save: **${saveSourceText}**`,
          `Tạo TK: ${fmtSoiTimeMsSrv(id.createdAt)} · Lưu gần nhất: ${fmtSoiTimeMsSrv(id.savedAt || id.updatedAt)}`,
        ].join('\n'),
        950,
      ),
      inline: false,
    },
    {
      name: '📅 Tiến trình & BXH',
      value: clampDiscordFieldSrv(
        [
          `Ngày **${fmtSoiIntSrv(day)}** · Cấp **${fmtSoiIntSrv(level)}** · Uy tín: **${fmtSoiIntSrv(fin.reputation)}**`,
          `Giờ chơi: **${fmtSoiDurationSrv(id.playTimeSec)}** · Đã phục vụ: **${fmtSoiIntSrv(fin.totalServed)} khách**`,
          rankParts.join('\n'),
        ].join('\n'),
        512,
      ),
      inline: true,
    },
    {
      name: '🛡️ Chẩn Đoán Anti-Hack',
      value: clampDiscordFieldSrv(
        [
          `Kết luận: **${verdictLabel}** (${hackPct}% nghi vấn · ${normalPct}% hợp lệ)`,
          `Cấu trúc: ${structuralText}`,
          `Tự cày: **${formatCompactVndSrv(diag.selfEarnedWealth || 0)}** (~${formatCompactVndSrv(diag.avgDailyWealthExGrants || 0)}/ngày)`,
          `Nguồn Fruit: Tổng **${fmtSoiIntSrv(fin.fruitTotalWealth || 0)}** = Server ${fmtSoiIntSrv(diag.serverFruitGranted || 0)} + Nhà/Mèo ${fmtSoiIntSrv(knownLocalHouseAndCatFruit)} + Khác ${fmtSoiIntSrv(unexplainedFruit)}`,
        ].join('\n'),
        700,
      ),
      inline: true,
    },
  ];
  if (reasonLines.length > 0) {
    embed1Fields.push({
      name: '🔎 Chi tiết dấu hiệu thẩm định',
      value: clampDiscordFieldSrv(reasonLines.join('\n'), 950),
      inline: false,
    });
  }

  const embed1 = {
    author: { name: '🔍 HỒ SƠ CHI TIẾT NGƯỜI CHƠI · DISCORD ADMIN' },
    title: clampDiscordFieldSrv(`${shopName} (${uid})`, 240),
    color,
    fields: embed1Fields,
  };

  // === EMBED 2: TÀI CHÍNH, NGÂN HÀNG & NGUỒN PHÁT SERVER ===
  const breakdownPairs = [];
  if (fin.breakdown && typeof fin.breakdown === 'object') {
    const b = fin.breakdown;
    const mapLabels = [
      ['Nâng cấp tiệm', b.shopUpgrades],
      ['Thiết bị 2 tiệm', b.shopEquipment],
      ['Vựa đêm', b.vuaAssets],
      ['Xưởng', b.xuongAssets],
      ['Quỹ Chuỗi', b.chuoiAssets],
      ['Thương cảng', b.portAssets],
      ['Mặt bằng mua đứt', b.premisesAssets],
      ['Cổ phần Nhà vườn', b.orchardAssets],
      ['Báo hiếu Má', b.momGoalsPaid],
      ['Đất & nhà 100 cấp', b.houseLotMoney],
      ['Decor nhà/sân', b.houseDecorMoney],
      ['Công nợ Vựa', b.vuaOpenDebts],
      ['Hoàn thuế chờ nhận', b.taxCredit],
    ];
    for (const [lbl, val] of mapLabels) {
      if (Number(val) > 0) breakdownPairs.push(`${lbl}: **${formatCompactVndSrv(val)}**`);
    }
  }

  const depositsList = Array.isArray(fin.depositsList) ? fin.depositsList : [];
  const activeLoansList = Array.isArray(fin.activeLoansList) ? fin.activeLoansList : [];
  const bankDetailsLines = [];
  if (depositsList.length > 0) {
    const depStr = depositsList
      .slice(0, 3)
      .map(
        (d, i) =>
          `• Sổ #${i + 1}: ${formatCompactVndSrv(d.amount)} (${d.termDays}d · ${Math.round((Number(d.rate) || 0) * 1000) / 10}% · N${d.startDay}→${d.matureDay})`,
      )
      .join('\n');
    bankDetailsLines.push(depStr + (depositsList.length > 3 ? `\n• … và ${depositsList.length - 3} sổ gửi khác` : ''));
  }
  if (activeLoansList.length > 0) {
    const loanStr = activeLoansList
      .slice(0, 3)
      .map(
        (ln) =>
          `• ${clampDiscordFieldSrv(ln.label || 'Khoản vay', 32)}: Nợ ${formatCompactVndSrv(ln.balance)}/${formatCompactVndSrv(ln.principal)}${ln.late > 0 ? ` (Trễ ${ln.late} kỳ)` : ''}`,
      )
      .join('\n');
    bankDetailsLines.push(loanStr + (activeLoansList.length > 3 ? `\n• … và ${activeLoansList.length - 3} khoản vay khác` : ''));
  }

  const acGrantsText = acGrants
    ? `Tiền đã cấp: **${formatCompactVndSrv(acGrants.money || 0)}** (Chờ nhận: ${formatCompactVndSrv(acGrants.unackedMoney || 0)})\nVé Fruit đã cấp: **${fmtSoiIntSrv(acGrants.fruit || 0)}** (Chờ nhận: ${fmtSoiIntSrv(acGrants.unackedFruit || 0)})${acGrants.updatedAt > 0 ? `\nCập nhật sổ Server: ${fmtSoiTimeMsSrv(acGrants.updatedAt)}` : ''}`
    : 'Chưa từng nhận Tiền hoặc Vé Fruit từ sự kiện Server / Giftcode / Thư Admin.';

  const embed2Fields = hasSaveData
    ? [
        {
          name: '💵 Tiền mặt, Ngân hàng & Vé Fruit',
          value: clampDiscordFieldSrv(
            [
              `Tiền mặt: **${formatCompactVndSrv(fin.cash || 0)}** (Đỉnh: ${formatCompactVndSrv(id.peakMoney || 0)})`,
              `Gửi tiết kiệm (${fmtSoiIntSrv(fin.depositsCount || 0)} sổ): **${formatCompactVndSrv(fin.bankDeposits || 0)}**`,
              `Nợ vay (${fmtSoiIntSrv(fin.activeLoansCount ?? fin.loansCount ?? 0)} khoản): **${formatCompactVndSrv(fin.bankDebt || 0)}**${fin.overdraftDebt > 0 ? ` (Thấu chi ${formatCompactVndSrv(fin.overdraftDebt)})` : ''}${fin.badDebtUntil > 0 ? ` · Nợ xấu tới N${fin.badDebtUntil}` : ''}`,
              `Thanh khoản ròng: **${formatCompactVndSrv(fin.netLiquid || 0)}**`,
              `Vé Fruit (Hiện có / Tiêu Nhà / Tổng): **${fmtSoiIntSrv(fin.fruitBalance || 0)}** / ${fmtSoiIntSrv(fin.houseFruitSpent || 0)} / **${fmtSoiIntSrv(fin.fruitTotalWealth || 0)} 🍓**`,
            ].join('\n'),
            750,
          ),
          inline: false,
        },
        {
          name: '🏗️ Tài sản cố định & Net Worth',
          value: clampDiscordFieldSrv(
            [
              `Tổng Tài sản cố định: **${formatCompactVndSrv(fin.shopAssetValue || 0)}**`,
              breakdownPairs.length > 0 ? breakdownPairs.join(' · ') : 'Chưa có tài sản cố định đáng kể',
              `**TỔNG TÀI SẢN RÒNG (NET WORTH): ${formatCompactVndSrv(fin.totalWealth || 0)}**`,
              fin.tax && (fin.tax.credit > 0 || fin.tax.debt > 0 || fin.tax.declarationsCount > 0)
                ? `Thuế KD: Hoàn ${formatCompactVndSrv(fin.tax.credit || 0)} · Nợ ${formatCompactVndSrv(fin.tax.debt || 0)} · Đã khai ${fmtSoiIntSrv(fin.tax.declarationsCount)} kỳ`
                : '',
              fin.mom && (fin.mom.doneGoalsCount > 0 || fin.mom.sent > 0)
                ? `Báo hiếu Má: ${fmtSoiIntSrv(fin.mom.doneGoalsCount)}/5 tâm nguyện (${formatCompactVndSrv(fin.mom.doneGoalsPaidTotal || 0)}) · Biếu lẻ: ${formatCompactVndSrv(fin.mom.sent || 0)}`
                : '',
            ]
              .filter(Boolean)
              .join('\n'),
            900,
          ),
          inline: false,
        },
      ]
    : [
        {
          name: '💵 Tài sản & Số dư',
          value: 'Chưa có bản lưu giải mã trên Đám mây để bóc tách chi tiết tài sản.',
          inline: false,
        },
      ];

  if (bankDetailsLines.length > 0) {
    embed2Fields.push({
      name: '🏦 Chi tiết Sổ gửi & Khoản vay',
      value: clampDiscordFieldSrv(bankDetailsLines.join('\n'), 800),
      inline: false,
    });
  }
  embed2Fields.push({
    name: '🏛️ Sổ cái Nguồn phát Server (acGrants)',
    value: clampDiscordFieldSrv(acGrantsText, 450),
    inline: false,
  });

  const embed2 = {
    title: '💰 Tài Chính, Ngân Hàng & Nguồn Phát Server',
    color: 0xf59e0b,
    fields: embed2Fields,
  };

  // === EMBED 3: TIỆM CHÍNH & CƠ SỞ MỞ RỘNG (CẤP 6 → 10) ===
  const empList = Array.isArray(shop?.employeesList) ? shop.employeesList : [];
  const empSummary =
    empList.length > 0
      ? empList
          .slice(0, 8)
          .map(
            (e) =>
              `${clampDiscordFieldSrv(e.name || e.id, 24)} (${e.branch === 'branch2' ? 'CN2' : 'Chính'}${e.salary > 0 ? ` · ${formatCompactVndSrv(e.salary)}/d` : ''})`,
          )
          .join(', ') + (empList.length > 8 ? ` (+${empList.length - 8})` : '')
      : 'Chưa thuê';

  const mainEquipIds = Array.isArray(shop?.mainEquipmentIds) ? shop.mainEquipmentIds : [];
  const equipText =
    mainEquipIds.length > 0
      ? mainEquipIds
          .slice(0, 12)
          .map((eid) => SOI_EQUIP_NAME_MAP_SRV[eid] || eid)
          .join(', ') + (mainEquipIds.length > 12 ? ` (+${mainEquipIds.length - 12})` : '')
      : 'Chưa mua thêm';

  const invList = Array.isArray(shop?.mainInventoryItems)
    ? shop.mainInventoryItems
    : Array.isArray(shop?.inventoryItems)
      ? shop.inventoryItems
      : [];
  const invTopText =
    invList.length > 0
      ? invList
          .slice(0, 10)
          .map((it) => `${SOI_FRUIT_NAME_MAP_SRV[it.id] || it.id}: ${fmtSoiIntSrv(it.qty)}`)
          .join(' · ') + (invList.length > 10 ? ` (+${invList.length - 10} loại)` : '')
      : 'Trống';

  const premisesText =
    Array.isArray(shop?.premisesDetails) && shop.premisesDetails.length > 0
      ? shop.premisesDetails.map((p) => SOI_UNIT_NAME_MAP_SRV[p.unit] || p.unit).join(', ')
      : Array.isArray(shop?.premisesOwned) && shop.premisesOwned.length > 0
        ? shop.premisesOwned.map((u) => SOI_UNIT_NAME_MAP_SRV[u] || u).join(', ')
        : 'Chưa mua';

  const genText =
    Array.isArray(shop?.generatorsDetails) && shop.generatorsDetails.length > 0
      ? shop.generatorsDetails
          .map((g) => `${SOI_UNIT_NAME_MAP_SRV[g.unit] || g.unit} (${SOI_GENERATOR_NAME_MAP_SRV[g.id] || g.id})`)
          .join(', ')
      : 'Chưa lắp';

  const orchardsText =
    (shop?.orchardsCount || 0) > 0
      ? `${fmtSoiIntSrv(shop.orchardsCount)} vườn (${fmtSoiIntSrv(shop.orchardSharesTotal)} CP): ` +
        (shop.orchardsList || [])
          .slice(0, 5)
          .map((o) => `${SOI_ORCHARD_NAME_MAP_SRV[o.id] || o.id} (${o.shares})`)
          .join(', ')
      : 'Chưa đầu tư';

  const petsText =
    Array.isArray(shop?.petsOwned) && shop.petsOwned.length > 0
      ? shop.petsOwned.map((pid) => SOI_PET_NAME_MAP_SRV[pid] || pid).join(', ')
      : 'Chưa mua';

  const ward = shop?.wardrobeSummary;
  const wardExtras = [];
  if (ward && typeof ward === 'object') {
    if (ward.customizedAnh || ward.customizedChi) {
      wardExtras.push(`Đã phối (${[ward.customizedAnh ? 'Nam' : '', ward.customizedChi ? 'Nữ' : ''].filter(Boolean).join('&')})`);
    } else {
      wardExtras.push('Mặc định');
    }
    if (ward.hat && ward.hat !== 'none') wardExtras.push(`Nón:${ward.hat}`);
    if (ward.extra && ward.extra !== 'none') wardExtras.push(`PK:${ward.extra}`);
    wardExtras.push(ward.apronOn !== false ? 'Tạp dề: Bật' : 'Tạp dề: Tắt');
  }

  const entLines = [];
  const unopenedUnits = [];
  if (ent?.branch2?.open) {
    entLines.push(
      `🏪 **Chi Nhánh 2**: ${SOI_DISTRICT_NAME_MAP_SRV[ent.branch2.districtId] || ent.branch2.districtId || 'TP.HCM'} (N${fmtSoiIntSrv(ent.branch2.openedDay)}) · ${fmtSoiIntSrv(ent.branch2.equipmentIds?.length || 0)} TB · Kho ${fmtSoiIntSrv(ent.branch2.inventoryTotalQty)} phần`,
    );
  } else {
    unopenedUnits.push('CN2 (Lv6)');
  }
  if (ent?.vua?.open) {
    entLines.push(
      `🌙 **Vựa Đêm**: Mở N${fmtSoiIntSrv(ent.vua.openedDay)} · Mối: ${fmtSoiIntSrv(ent.vua.regularsCount)} · Kho sỉ: ${fmtSoiIntSrv(ent.vua.stockTotalKg)}kg · Nợ chờ thu: ${formatCompactVndSrv(ent.vua.openDebtsAmount || 0)}`,
    );
  } else {
    unopenedUnits.push('Vựa đêm (Lv7)');
  }
  if (ent?.xuong?.open) {
    entLines.push(
      `⚙️ **Xưởng Chế Biến**: Mở N${fmtSoiIntSrv(ent.xuong.openedDay)} · ${fmtSoiIntSrv(ent.xuong.machineIds?.length || 0)} chuyền · ${fmtSoiIntSrv(ent.xuong.workers)} CN · Chờ siêu thị: ${formatCompactVndSrv(ent.xuong.unpaidDeliveriesAmount || 0)}`,
    );
  } else {
    unopenedUnits.push('Xưởng (Lv8)');
  }
  if (ent?.chuoi?.open) {
    entLines.push(
      `🏢 **Chuỗi Nhượng Quyền**: Mở N${fmtSoiIntSrv(ent.chuoi.openedDay)} · Quỹ: ${formatCompactVndSrv(ent.chuoi.fund)} · ${fmtSoiIntSrv(ent.chuoi.activePointsCount)}/${fmtSoiIntSrv(ent.chuoi.slots)} điểm · Nhận diện: ${fmtSoiIntSrv(ent.chuoi.awareness)}`,
    );
  } else {
    unopenedUnits.push('Chuỗi (Lv10)');
  }
  if (ent?.port?.open) {
    entLines.push(
      `🚢 **Thương Cảng (cũ)**: Mở N${fmtSoiIntSrv(ent.port.openedDay)} · ${fmtSoiIntSrv(ent.port.stats?.totalShipsSent || 0)} tàu · Tổng thu: ${formatCompactVndSrv(ent.port.stats?.totalRevenue || 0)}`,
    );
  }
  if (unopenedUnits.length > 0) {
    entLines.push(`🔒 Chưa mở: ${unopenedUnits.join(' · ')}`);
  }

  const embed3 = {
    title: `🏪 Tiệm Chính & Cơ Sở Mở Rộng (${shop?.activeBranch === 'branch2' ? 'Đang ở Chi nhánh 2' : 'Đang ở Tiệm chính'})`,
    color: 0x0ea5e9,
    fields: shop
      ? [
          {
            name: '🛒 Vận hành & Kho Tiệm chính',
            value: clampDiscordFieldSrv(
              [
                `Nhân viên (${fmtSoiIntSrv(shop.employeeCount)}): ${empSummary}`,
                `Thiết bị (${fmtSoiIntSrv(mainEquipIds.length)}): ${equipText}`,
                `Kho (${fmtSoiIntSrv(shop.mainInventoryCount ?? shop.inventoryCount)} loại · ${fmtSoiIntSrv(shop.mainInventoryTotalQty ?? shop.inventoryTotalQty)} phần): ${invTopText}`,
                `App LẹLẹ: ${shop.appMainJoined ? `⭐ ${fmtSoiFracSrv(shop.appMainRating)} (${fmtSoiIntSrv(shop.appMainRatingCount)} đg)` : 'Chưa mở'} · Công thức đã học: **${fmtSoiIntSrv(shop.learnedRecipesCount)}**`,
              ].join('\n'),
              950,
            ),
            inline: false,
          },
          {
            name: '🌿 Mặt bằng, Nhà vườn & Thú cưng',
            value: clampDiscordFieldSrv(
              [
                `Mặt bằng mua đứt: **${premisesText}**`,
                `Máy phát điện: **${genText}**`,
                `Cổ phần Nhà vườn: ${orchardsText}`,
                `Thú cưng: **${petsText}** · Trang phục: ${wardExtras.join(' · ') || 'Mặc định'}`,
              ].join('\n'),
              750,
            ),
            inline: false,
          },
          {
            name: '🏭 Các Cơ sở mở rộng (Cấp 6 → 10)',
            value: clampDiscordFieldSrv(entLines.join('\n') || 'Chưa có dữ liệu cơ sở.', 850),
            inline: false,
          },
        ]
      : [
          {
            name: '🏪 Thông tin Tiệm',
            value: 'Chưa có bản lưu tiệm trên Cloud.',
            inline: false,
          },
        ],
  };

  // === EMBED 4: NHÀ RIÊNG 100 CẤP, NỘI THẤT & PHÒNG MÈO ===
  const houseStatus = house?.built
    ? `Nhà Cấp ${fmtSoiIntSrv(house.houseLevel)}${house.building ? ` (Đang nâng Cấp ${fmtSoiIntSrv(house.buildToLevel || house.houseLevel + 1)})` : ''}`
    : house?.owned
      ? 'Đã mua đất (Chưa xây)'
      : 'Chưa mua đất';

  const tierParts = [];
  for (const t of ['SSS', 'S', 'A', 'B']) {
    const c = Number(house?.catTierCounts?.[t]) || 0;
    if (c > 0) tierParts.push(`${c} ${t}`);
  }
  const bagTierParts = [];
  for (const t of ['SSS', 'S', 'A', 'B']) {
    const c = Number(house?.bagCatTierCounts?.[t]) || 0;
    if (c > 0) bagTierParts.push(`${c} ${t}`);
  }
  const catNamesPreview =
    Array.isArray(house?.cats) && house.cats.length > 0
      ? house.cats
          .slice(0, 10)
          .map((c) => `${clampDiscordFieldSrv(c.name || c.id || 'Mèo', 20)}[${c.tier || '?'}]`)
          .join(', ') + (house.cats.length > 10 ? ` (+${house.cats.length - 10})` : '')
      : '';

  const hcpText = house?.hcp
    ? `Đã nhận ${fmtSoiIntSrv(house.hcp.n)} · Dư lẻ ${fmtSoiFracSrv(house.hcp.f)} (N${fmtSoiIntSrv(house.hcp.d)})`
    : 'Chưa tích lũy';
  const ccpText = house?.ccp
    ? `Đã nhận ${fmtSoiIntSrv(house.ccp.n)} · Dư ${fmtSoiFracSrv(house.ccp.f)} · Hôm nay (${house.ccp.rd || 'VN'}): ${fmtSoiIntSrv(house.ccp.rn)}/200`
    : 'Chưa tích lũy';
  const hrwText = house?.hrw
    ? `Tổng ${fmtSoiIntSrv(house.hrw.t)} · Hôm nay (${house.hrw.d || 'VN'}): ${fmtSoiIntSrv(house.hrw.n)}/500`
    : 'Chưa nhận';

  const embed4 = {
    title: `🏡 Nhà Riêng 100 Cấp, Nội Thất & Phòng Mèo (${houseStatus})`,
    color: 0xec4899,
    fields: house
      ? [
          {
            name: '🏠 Đất, Xây Nhà & Decor',
            value: clampDiscordFieldSrv(
              [
                `Chi phí Đất/Nhà: Tiền **${formatCompactVndSrv(house.lotMoneyPaid || 0)}** · Fruit **${fmtSoiIntSrv(house.lotCouponPaid || 0)}** (${fmtSoiIntSrv(house.lotCouponTiersCount || 0)} cấp)`,
                `Decor: Cấp **${fmtSoiIntSrv(house.decorLevel)}** · Điểm đẹp: **${fmtSoiIntSrv(house.decorScore)}** · **${fmtSoiIntSrv(house.furnitureTotalQty)}** món (${fmtSoiIntSrv(house.furnitureUniqueCount)} loại)`,
                `Nâng tầng/vỏ/sân: Tiền ${formatCompactVndSrv(house.decorMp || 0)} · Fruit ${fmtSoiIntSrv(house.decorCs || 0)}`,
                `Quỹ thưởng Decor: Chờ rút **${fmtSoiIntSrv(house.decorBank)}** · Đã rút **${fmtSoiIntSrv(house.decorBp)}** / Mốc ${fmtSoiIntSrv(house.decorBt)} Fruit`,
                `Quay bản vẽ: Save #${fmtSoiIntSrv(house.pullSeqLocal)} · Server #${fmtSoiIntSrv(house.pullSeqServer)}${house.freePullDayServer ? ` (Free: ${house.freePullDayServer})` : ''} · ❤️ ${fmtSoiIntSrv(house.hearts)} tim · 👣 ${fmtSoiIntSrv(house.visits)} ghé`,
              ].join('\n'),
              900,
            ),
            inline: false,
          },
          {
            name: '🐱 Phòng Mèo & Thu nhập Fruit ngày',
            value: clampDiscordFieldSrv(
              [
                `Phòng mèo: **${fmtSoiIntSrv(house.catsCount)} con**${tierParts.length ? ` (${tierParts.join(', ')})` : ''} · **~${fmtSoiFracSrv(house.catDailyRate)} Fruit/ngày** · Túi mèo: **${fmtSoiIntSrv(house.shopCatsCount)}**${bagTierParts.length ? ` (${bagTierParts.join(', ')})` : ''} · Bảo mẫu: ${fmtSoiIntSrv(house.catKeepersCount)}`,
                catNamesPreview ? `Mèo trong phòng: ${catNamesPreview}` : '',
                `• Nhà (hcp): ${hcpText}`,
                `• Mèo (ccp): ${ccpText}`,
                `• Nhiệm vụ Nhà (hrw): ${hrwText}`,
              ]
                .filter(Boolean)
                .join('\n'),
              900,
            ),
            inline: false,
          },
        ]
      : [
          {
            name: '🏡 Nhà riêng',
            value: 'Chưa có dữ liệu nhà riêng.',
            inline: false,
          },
        ],
  };

  // === EMBED 5: GIFTCODE, SỰ KIỆN, XÃ HỘI & MINIGAME ===
  const gcLocal = Array.isArray(house?.gcAppliedLocal) && house.gcAppliedLocal.length > 0 ? house.gcAppliedLocal.join(', ') : 'Trống';
  const gcSrv = Array.isArray(house?.gcClaimedServer) && house.gcClaimedServer.length > 0 ? house.gcClaimedServer.join(', ') : 'Trống';

  const coupleDesc = soc?.coupleState?.partnerUid
    ? `Kết đôi với **${clampDiscordFieldSrv(soc.coupleState.partnerShop || soc.coupleState.partnerName || soc.coupleState.partnerUid, 32)}**${soc.coupleState.ringId ? ` (${SOI_RING_NAME_MAP_SRV[soc.coupleState.ringId] || soc.coupleState.ringId})` : ''}`
    : 'Độc thân';

  const templeDesc = soc?.temple
    ? `Tổng công đức: **${fmtSoiIntSrv(soc.temple.total ?? soc.temple.merit ?? 0)}** · Tuần: ${fmtSoiIntSrv(soc.temple.week || 0)} · Hôm nay: ${fmtSoiIntSrv(soc.temple.today || 0)} · Tâm tĩnh: ${fmtSoiIntSrv(soc.temple.tamtinh || 0)}`
    : 'Chưa ghé Chùa Tâm An';

  const arcadeDesc = `Đua thú: Chuỗi **${fmtSoiIntSrv(soc?.raceStreak?.streak || 0)}** (Đỉnh ${fmtSoiIntSrv(soc?.raceStreak?.bestStreak || soc?.raceStreak?.best || 0)}) · Caro: **${fmtSoiIntSrv(soc?.caro?.elo || 0)} ELO** (${fmtSoiIntSrv(soc?.caro?.wins || 0)}T/${fmtSoiIntSrv(soc?.caro?.games || 0)} trận) · Ma Sói: **${fmtSoiIntSrv(soc?.masoi?.mr || 0)} MR** (${fmtSoiIntSrv(soc?.masoi?.wins || 0)}T/${fmtSoiIntSrv(soc?.masoi?.games || 0)} trận)`;

  const embed5 = {
    title: '🏮 Giftcode, Sự Kiện, Xã Hội & Minigame',
    color: 0x8b5cf6,
    fields: [
      {
        name: '🎁 Giftcode, Lì xì & Vé số',
        value: clampDiscordFieldSrv(
          [
            `Giftcode (Save): \`${gcLocal}\` · (Server): \`${gcSrv}\``,
            shop
              ? `Bao Lì Xì: Túi ${fmtSoiIntSrv(shop.lixiBagCount)} (Save) / ${fmtSoiIntSrv(shop.rtdbLixiBagCount)} (Server) · Đã mở: **${fmtSoiIntSrv(shop.lixiOpenedCount || shop.lixiHistoryCount || 0)} bao** (+${formatCompactVndSrv(shop.lixiHistoryTotalMoney || 0)}${shop.lixiHistoryTotalFruit > 0 ? `, +${fmtSoiIntSrv(shop.lixiHistoryTotalFruit)} Fruit` : ''})`
              : '',
            shop
              ? `Vé số & Thư báo: Đang giữ **${fmtSoiIntSrv(shop.lotteryTicketsCount)} vé** · Đã trúng **${fmtSoiIntSrv(shop.lotteryClaimedCount)} kỳ** · Đã nhận **${fmtSoiIntSrv(shop.ntClaimedCount)} thư**`
              : '',
          ]
            .filter(Boolean)
            .join('\n'),
          900,
        ),
        inline: false,
      },
      {
        name: '🤝 Giới thiệu, Bạn bè & Kết đôi',
        value: clampDiscordFieldSrv(
          [
            `Mã GT: \`${soc?.refCode || 'Chưa tạo'}\` · Đã mời: **${fmtSoiIntSrv(soc?.refCount || 0)} người**${soc?.claimedReferralMilestones?.length ? ` (Mốc: ${soc.claimedReferralMilestones.join(', ')})` : ''}`,
            soc?.referredByUid ? `Được GT bởi: ${soc.referredByCode || ''} (\`${soc.referredByUid}\`)` : '',
            `Bạn bè: **${fmtSoiIntSrv(soc?.friendsCount || 0)}** · ${coupleDesc}`,
          ]
            .filter(Boolean)
            .join('\n'),
          700,
        ),
        inline: false,
      },
      {
        name: '🛕 Chùa Tâm An, Sự kiện & Arcade',
        value: clampDiscordFieldSrv(
          [
            `Đình Chùa: ${templeDesc}`,
            soc?.serverEvent && (soc.serverEvent.evCust > 0 || soc.serverEvent.evClaimed?.length > 0)
              ? `Sự kiện Server: ${fmtSoiIntSrv(soc.serverEvent.evCust)} khách SK · Mốc: ${soc.serverEvent.evClaimed?.length ? soc.serverEvent.evClaimed.join(', ') : 'Chưa'}`
              : '',
            arcadeDesc,
          ]
            .filter(Boolean)
            .join('\n'),
          700,
        ),
        inline: false,
      },
    ],
    footer: { text: clampDiscordFieldSrv(`Soi hồ sơ toàn diện · ${formatVnTimestampSrv(nowMs)}`, 200) },
    timestamp: new Date(nowMs).toISOString(),
  };

  return {
    allowed_mentions: { parse: [] },
    embeds: enforceDiscordEmbedsBudgetSrv([embed1, embed2, embed3, embed4, embed5], 5600),
  };
}

function buildDiscordModerationPayloadSrv({ action, targetUid, reason, actorTag, purgedEntries, nowMs }) {
  const uid = clampDiscordFieldSrv(targetUid, 80);
  const cleanReason = clampDiscordFieldSrv(reason || 'Không ghi chú lý do', 220);
  const cleanActor = clampDiscordFieldSrv(actorTag || 'Discord Admin', 60);
  const metaMap = {
    ban: {
      title: `⛔ ĐÃ KHÓA TÀI KHOẢN (BAN) · ${uid}`,
      desc: `Tài khoản \`${uid}\` đã bị khóa vĩnh viễn và gỡ khỏi Bảng Xếp Hạng.`,
      color: 0xdc2626,
    },
    unban: {
      title: `✅ ĐÃ MỞ KHÓA TÀI KHOẢN (UNBAN) · ${uid}`,
      desc: `Tài khoản \`${uid}\` đã được mở khóa và có thể đăng nhập lại bình thường.`,
      color: 0x10b981,
    },
    hide: {
      title: `🙈 ĐÃ ẨN KHỎI BXH · ${uid}`,
      desc: `Tài khoản \`${uid}\` đã bị ẩn khỏi Bảng Xếp Hạng.`,
      color: 0xf59e0b,
    },
    unhide: {
      title: `👁️ ĐÃ HIỆN LẠI TRÊN BXH · ${uid}`,
      desc: `Tài khoản \`${uid}\` đã được phép xuất hiện lại trên Bảng Xếp Hạng.`,
      color: 0x0ea5e9,
    },
  };
  const meta = metaMap[action];
  const fields = [
    { name: '🎯 UID mục tiêu', value: `\`${uid}\``, inline: true },
    { name: '🛡️ Thực hiện bởi', value: cleanActor, inline: true },
    { name: '📝 Lý do', value: cleanReason, inline: false },
  ];
  if (typeof purgedEntries === 'number' && purgedEntries > 0) {
    fields.push({ name: '🧹 Dọn BXH', value: `Đã xóa ${purgedEntries} mục trên BXH`, inline: true });
  }
  return {
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: '🛡️ THAO TÁC QUẢN TRỊ TỪ DISCORD' },
        title: clampDiscordFieldSrv(meta.title, 240),
        description: clampDiscordFieldSrv(meta.desc, 1000),
        color: meta.color,
        fields,
        footer: { text: clampDiscordFieldSrv(`Discord Admin · ${formatVnTimestampSrv(nowMs)}`, 200) },
        timestamp: new Date(nowMs).toISOString(),
      },
    ],
  };
}

async function runDiscordAdminCommandLogicSrv(env, request, authRes, cmdName, options, ctx) {
  const nowMs = Date.now();
  const syntheticUser = {
    uid: `discord:${authRes.callerId}`,
    email: `Discord @${authRes.callerTag}`,
    isAdmin: true,
  };
  const expectedAdminUid = String(env?.ADMIN_UID || ADMIN_UID).trim();

  if (cmdName === 'soi') {
    const query = String(options.tu_khoa || '').trim();
    if (!query) {
      return { content: '⚠️ Vui lòng nhập UID, tên tiệm hoặc mã giới thiệu cần soi.', allowed_mentions: { parse: [] } };
    }
    const res = await runAdminInspectCore(env, query, ctx);
    if (!res?.body?.ok) {
      return {
        content: `🔍 ${clampDiscordFieldSrv(res?.body?.error || 'Không tìm thấy hồ sơ phù hợp.', 300)}`,
        allowed_mentions: { parse: [] },
      };
    }
    if (res.body.mode === 'candidates') {
      return buildDiscordSoiCandidatesPayloadSrv(query, res.body.candidates, nowMs);
    }
    await sendAdminLogDiscordSrv(env, request, syntheticUser, {
      actionCode: 'discord_inspect',
      actionLabel: 'Soi hồ sơ người chơi từ Discord (/soi)',
      severity: 'info',
      targetText: `UID: ${res.body.targetUid}`,
      summary: `Admin Discord @${authRes.callerTag} đã tra cứu hồ sơ của "${res.body.summary?.identity?.shopName || 'Tiệm Trái Cây'}".`,
    }).catch(() => null);
    return buildDiscordSoiPlayerPayloadSrv(res.body, nowMs);
  }

  if (cmdName === 'ban' || cmdName === 'unban') {
    const targetUid = String(options.uid || '').replace(/^UID\s*:\s*/i, '').trim();
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid)) {
      return { content: '⚠️ Mã UID không hợp lệ. Vui lòng copy đúng UID từ `/soi`.', allowed_mentions: { parse: [] } };
    }
    if (targetUid === expectedAdminUid) {
      return { content: '⛔ Không thể thực hiện Ban/Unban trên tài khoản Admin!', allowed_mentions: { parse: [] } };
    }
    const ban = cmdName === 'ban';
    const reason = String(options.ly_do || '').trim().slice(0, 200);
    const prefix = `SEC_BAN_${targetUid}_`;
    const newKey = `${prefix}${nowMs}-${ban ? '1' : '0'}`;
    await replaceRefCodesPrefixAtomically(env, prefix, newKey, syntheticUser.uid);
    let purgedCount = 0;
    if (ban) {
      const purged = await purgeUidFromAllLeaderboardsServer(env, targetUid, ctx);
      purgedCount = Array.isArray(purged?.entries) ? purged.entries.length : 0;
    }
    await sendAdminLogDiscordSrv(env, request, syntheticUser, {
      actionCode: ban ? 'discord_ban' : 'discord_unban',
      actionLabel: ban ? 'Khóa (Ban) tài khoản từ Discord (/ban)' : 'Mở khóa (Unban) tài khoản từ Discord (/unban)',
      severity: ban ? 'danger' : 'success',
      targetText: `UID: ${targetUid}`,
      summary: [
        ban ? `Đã KHÓA tài khoản ${targetUid} và gỡ khỏi BXH (${purgedCount} mục).` : `Đã MỞ KHÓA tài khoản ${targetUid}.`,
        reason ? `Lý do: ${reason}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    }).catch(() => null);
    return buildDiscordModerationPayloadSrv({
      action: ban ? 'ban' : 'unban',
      targetUid,
      reason,
      actorTag: `@${authRes.callerTag}`,
      purgedEntries: purgedCount,
      nowMs,
    });
  }

  if (cmdName === 'an-bxh') {
    const targetUid = String(options.uid || '').replace(/^UID\s*:\s*/i, '').trim();
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid)) {
      return { content: '⚠️ Mã UID không hợp lệ. Vui lòng copy đúng UID từ `/soi`.', allowed_mentions: { parse: [] } };
    }
    if (targetUid === expectedAdminUid) {
      return { content: '⛔ Không thể ẩn tài khoản Admin từ lệnh nhanh!', allowed_mentions: { parse: [] } };
    }
    const mode = String(options.che_do || 'an').trim().toLowerCase();
    const hide = mode !== 'hien';
    const reason = String(options.ly_do || '').trim().slice(0, 200);
    const prefix = `SEC_HIDE_${targetUid}_`;
    const newKey = `${prefix}${nowMs}-${hide ? '1' : '0'}`;
    await replaceRefCodesPrefixAtomically(env, prefix, newKey, syntheticUser.uid);
    let purgedCount = 0;
    if (hide) {
      const purged = await purgeUidFromAllLeaderboardsServer(env, targetUid, ctx);
      purgedCount = Array.isArray(purged?.entries) ? purged.entries.length : 0;
    }
    await sendAdminLogDiscordSrv(env, request, syntheticUser, {
      actionCode: hide ? 'discord_hide_lb' : 'discord_unhide_lb',
      actionLabel: hide ? 'Ẩn tài khoản khỏi BXH từ Discord (/an-bxh)' : 'Hiện lại tài khoản trên BXH từ Discord (/an-bxh)',
      severity: hide ? 'warn' : 'success',
      targetText: `UID: ${targetUid}`,
      summary: [
        hide ? `Đã ẩn tài khoản ${targetUid} khỏi BXH (${purgedCount} mục).` : `Đã cho phép tài khoản ${targetUid} hiện lại trên BXH.`,
        reason ? `Lý do: ${reason}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    }).catch(() => null);
    return buildDiscordModerationPayloadSrv({
      action: hide ? 'hide' : 'unhide',
      targetUid,
      reason,
      actorTag: `@${authRes.callerTag}`,
      purgedEntries: purgedCount,
      nowMs,
    });
  }

  return { content: '⚠️ Lệnh quản trị này chưa được hỗ trợ.', allowed_mentions: { parse: [] } };
}

async function patchDiscordInteractionFollowupSrv(applicationId, token, payload) {
  const cleanAppId = String(applicationId || '').trim();
  const cleanToken = String(token || '').trim();
  if (!/^\d{15,22}$/.test(cleanAppId) || !/^[A-Za-z0-9._-]{10,300}$/.test(cleanToken)) {
    return { ok: false, status: 0 };
  }
  const url = `https://discord.com/api/v10/webhooks/${cleanAppId}/${cleanToken}/messages/@original`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 504 };
  } finally {
    clearTimeout(timer);
  }
}

async function handleDiscordInteractions(request, env, ctx) {
  const publicKeyHex = String(env?.DISCORD_PUBLIC_KEY || '').trim();
  const sigHex = String(request.headers.get('X-Signature-Ed25519') || '').trim();
  const tsHeader = String(request.headers.get('X-Signature-Timestamp') || '').trim();
  if (!publicKeyHex || !sigHex || !tsHeader) {
    return new Response('Invalid request signature', { status: 401 });
  }
  const rawBody = await request.text();
  const sigOk = await verifyDiscordEd25519SignatureSrv(publicKeyHex, sigHex, tsHeader, rawBody);
  if (!sigOk) {
    return new Response('Invalid request signature', { status: 401 });
  }

  let interaction = null;
  try {
    interaction = JSON.parse(rawBody);
  } catch {
    return discordJsonRespSrv({ error: 'Invalid JSON' }, 400);
  }
  if (!interaction || typeof interaction !== 'object') {
    return discordJsonRespSrv({ error: 'Invalid payload' }, 400);
  }

  // Discord PING verification (type = 1)
  if (interaction.type === 1) {
    return discordJsonRespSrv({ type: 1 });
  }

  if (interaction.type !== 2) {
    return discordJsonRespSrv({
      type: 4,
      data: { flags: 64, content: '⚠️ Loại tương tác này chưa được hỗ trợ.', allowed_mentions: { parse: [] } },
    });
  }

  const authRes = authorizeDiscordAdminInteractionSrv(env, interaction);
  if (!authRes.ok) {
    return discordJsonRespSrv({
      type: 4,
      data: { flags: 64, content: authRes.reason, allowed_mentions: { parse: [] } },
    });
  }

  const rl = checkRateLimit(`disc_adm:${authRes.callerId}`, 30, 60000);
  if (!rl.allowed) {
    return discordJsonRespSrv({
      type: 4,
      data: {
        flags: 64,
        content: '⏳ Bạn đang gửi lệnh quá nhanh, vui lòng đợi vài giây rồi thử lại.',
        allowed_mentions: { parse: [] },
      },
    });
  }

  const cmdName = String(interaction.data?.name || '').trim().toLowerCase();
  const options = extractDiscordCommandOptionsSrv(interaction);
  const appId = String(interaction.application_id || '').trim();
  const ixToken = String(interaction.token || '').trim();

  if (ctx && typeof ctx.waitUntil === 'function' && /^\d{15,22}$/.test(appId) && /^[A-Za-z0-9._-]{10,300}$/.test(ixToken)) {
    ctx.waitUntil(
      (async () => {
        try {
          const payload = await runDiscordAdminCommandLogicSrv(env, request, authRes, cmdName, options, ctx);
          await patchDiscordInteractionFollowupSrv(appId, ixToken, payload);
        } catch (err) {
          await patchDiscordInteractionFollowupSrv(appId, ixToken, {
            content: `❌ Lỗi xử lý lệnh \`/${cmdName}\`: ${clampDiscordFieldSrv(err?.message || err, 240)}`,
            allowed_mentions: { parse: [] },
          }).catch(() => null);
        }
      })(),
    );
    return discordJsonRespSrv({ type: 5, data: { flags: 64 } });
  }

  const syncPayload = await runDiscordAdminCommandLogicSrv(env, request, authRes, cmdName, options, ctx);
  return discordJsonRespSrv({ type: 4, data: { flags: 64, ...syncPayload } });
}

async function handleAdminDiscordSyncCommands(request, env, user, ctx) {
  const guard = await requireAdminGuard(request, env, user, { requireStepUpPin: false });
  if (!guard.ok) return guard.response;

  const appId = String(env?.DISCORD_APP_ID || '').trim();
  const botToken = String(env?.DISCORD_BOT_TOKEN || '').trim();
  if (!/^\d{15,22}$/.test(appId) || !botToken) {
    return jsonResp(
      request,
      {
        ok: false,
        code: 'DISCORD_BOT_NOT_CONFIGURED',
        error:
          'Chưa cấu hình đủ Secret DISCORD_APP_ID và DISCORD_BOT_TOKEN trên Cloudflare Worker. Vui lòng thêm 2 Secret này rồi bấm lại!',
      },
      400,
    );
  }

  const guildIds = Array.from(parseDiscordIdAllowlistSrv(env?.DISCORD_ADMIN_GUILD_ID || ''));
  const targets =
    guildIds.length > 0
      ? guildIds.map((gid) => ({
          mode: 'guild',
          id: gid,
          url: `https://discord.com/api/v10/applications/${appId}/guilds/${gid}/commands`,
        }))
      : [
          {
            mode: 'global',
            id: 'global',
            url: `https://discord.com/api/v10/applications/${appId}/commands`,
          },
        ];

  const syncedTargets = [];
  for (const t of targets) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(t.url, {
        method: 'PUT',
        headers: {
          Authorization: `Bot ${botToken}`,
          'Content-Type': 'application/json',
          'User-Agent': 'TiemTraiCayAdminBot (https://tiemtraicaysaigon.pages.dev, 1.0)',
        },
        body: JSON.stringify(DISCORD_ADMIN_COMMANDS_SRV),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return jsonResp(
          request,
          {
            ok: false,
            code: 'DISCORD_SYNC_FAILED',
            error: `Discord từ chối đồng bộ (${res.status}). Hãy kiểm tra lại DISCORD_APP_ID / DISCORD_BOT_TOKEN${t.mode === 'guild' ? ' / DISCORD_ADMIN_GUILD_ID (và chắc chắn Bot đã được mời vào Server)' : ''}. ${errText.slice(0, 120)}`,
          },
          502,
        );
      }
      syncedTargets.push({ mode: t.mode, id: t.id });
    } catch {
      return jsonResp(
        request,
        { ok: false, error: 'Kết nối tới Discord API bị gián đoạn hoặc quá thời gian.' },
        504,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  runBg(
    ctx,
    sendAdminLogDiscordSrv(env, request, user, {
      actionCode: 'discord_sync_commands',
      actionLabel: 'Đồng bộ Slash Commands lên Discord',
      severity: 'success',
      summary: `Đã đăng ký ${DISCORD_ADMIN_COMMANDS_SRV.length} lệnh (/soi, /ban, /unban, /an-bxh) theo chế độ: ${syncedTargets.map((x) => `${x.mode}:${x.id}`).join(', ')}`,
    }),
  );

  return jsonResp(request, {
    ok: true,
    commands: DISCORD_ADMIN_COMMANDS_SRV.map((c) => `/${c.name}`),
    targets: syncedTargets,
    instant: syncedTargets.every((x) => x.mode === 'guild'),
    serverTime: Date.now(),
  });
}

// ============================================================================
// ROUTER CHÍNH
// ============================================================================

export default {
  async fetch(request, env, ctx) {
    const reqOrigin = request.headers.get('Origin') || '';
    if (reqOrigin && !isAllowedOrigin(reqOrigin)) {
      return new Response(JSON.stringify({ ok: false, error: 'Forbidden origin' }), {
        status: 403,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          Vary: 'Origin',
        },
      });
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: getCorsHeaders(request) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();

    try {
      // Giới hạn tần suất tổng theo IP (nới rộng vừa phải để tránh chặn nhầm khi dùng chung WiFi/4G hoặc thao tác nhanh)
      const ipRl = checkRateLimit(`ip:${getClientIp(request)}`, 600, 60000);
      if (!ipRl.allowed) {
        return rateLimitResp(request, ipRl.retryAfterMs);
      }

      // Discord Interactions endpoint (xác thực trực tiếp bằng chữ ký Ed25519 của Discord)
      if (path === '/api/discord/interactions' && method === 'POST') {
        return await handleDiscordInteractions(request, env, ctx);
      }

      // WebSocket phiên chơi đơn thiết bị (xác thực bằng vé HMAC ngắn hạn 90s đã ký từ /api/play/ticket)
      if (path === '/api/play/socket' && method === 'GET') {
        return await handlePlaySocket(request, env);
      }

      // Public endpoints (không bắt buộc đăng nhập)
      if ((path === '/' || path === '/health') && method === 'GET') {
        return await handleHealth(request, env, ctx);
      }
      if (path === '/api/lb/global' && method === 'GET') {
        return await handleLbGlobal(request, env, ctx);
      }
      if (path === '/api/lb/decor' && method === 'GET') {
        return await handleLbDecor(request, env, ctx);
      }
      if (path === '/api/lottery/resolve' && method === 'POST') {
        return await handleLotteryResolve(request, env, ctx);
      }
      if (path === '/api/arcade/board' && method === 'GET') {
        return await handleArcadeBoard(request, env, ctx);
      }
      if (path === '/api/xmas/status' && method === 'GET') {
        return await handleXmasStatus(request, env, ctx);
      }
      if (path === '/api/guild/ranking' && method === 'GET') {
        const optUser = await verifyFirebaseIdToken(request, env).catch(() => null);
        return await handleGuildRanking(request, env, optUser, ctx);
      }
      if (path === '/api/feedback' && method === 'POST') {
        return await handleFeedbackSubmit(request, env);
      }
      if (path === '/api/client-error' && method === 'POST') {
        return await handleClientErrorReport(request, env, ctx);
      }

      // Các endpoint bên dưới bắt buộc xác thực Firebase ID Token
      const user = await verifyFirebaseIdToken(request, env);
      if (!user) {
        return jsonResp(
          request,
          { ok: false, code: 'UNAUTHENTICATED', error: 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại!' },
          401,
        );
      }

      // Giới hạn tần suất bảo vệ riêng cho các endpoint Admin nhạy cảm (0 tốn DB)
      if (path.startsWith('/api/admin/') || path === '/api/lb/purge') {
        const admCap =
          path === '/api/admin/auth/verify'
            ? 20
            : path === '/api/admin/clawback'
              ? 40
              : 180;
        const aRl = checkRateLimit(`adm:${path}:${user.uid}`, admCap, 60000);
        if (!aRl.allowed) {
          return rateLimitResp(request, aRl.retryAfterMs);
        }
      }

      // Giới hạn tần suất theo từng tài khoản cho các endpoint nhạy cảm (miễn cho Admin, nới rộng vừa phải cho thao tác chơi thường)
      if (!user.isAdmin) {
        let rlCfg = null;
        if (path === '/api/giftcode/redeem') rlCfg = ['gc', 15, 60000];
        else if (path === '/api/save/commit') rlCfg = ['save', 25, 60000];
        else if (path === '/api/play/ticket') rlCfg = ['ptk', 60, 60000];
        else if (path === '/api/play/release') rlCfg = ['prl', 60, 60000];
        else if (path === '/api/lb/sync') rlCfg = ['lb', 30, 60000];
        else if (path === '/api/lottery/buy') rlCfg = ['lotb', 50, 60000];
        else if (path === '/api/lottery/claim') rlCfg = ['lotc', 50, 60000];
        else if (path.startsWith('/api/notice/') || path.startsWith('/api/lixi/')) rlCfg = ['lixi', 90, 60000];
        else if (path.startsWith('/api/temple/')) rlCfg = ['tpl', 150, 60000];
        else if (path === '/api/visit/profile') rlCfg = ['visit', 90, 60000];
        else if (path === '/api/visit/like') rlCfg = ['vlike', 60, 60000];
        else if (path.startsWith('/api/house/')) rlCfg = ['house', 80, 60000];
        else if (path === '/api/xmas/claim') rlCfg = ['xmas', 15, 60000];
        else if (path.startsWith('/api/race/')) rlCfg = ['race', 75, 60000];
        else if (path.startsWith('/api/draw/')) rlCfg = ['draw', 40, 60000];
        else if (path.startsWith('/api/referral/')) rlCfg = ['ref', 30, 60000];
        else if (path.startsWith('/api/couple/')) rlCfg = ['cpl', 35, 60000];
        else if (path.startsWith('/api/event-tree/')) rlCfg = ['tree', 60, 60000];
        else if (path === '/api/arcade/masoi-claim-wallet') rlCfg = ['msw', 25, 60000];
        else if (path === '/api/guild/chat' && method === 'POST') rlCfg = ['gchat', 40, 60000];
        else if (path.startsWith('/api/guild/')) rlCfg = ['guild', 120, 60000];
        else if (path === '/api/security/report') rlCfg = ['sec', 6, 300000];
        if (rlCfg) {
          const uRl = checkRateLimit(`u:${rlCfg[0]}:${user.uid}`, rlCfg[1], rlCfg[2]);
          if (!uRl.allowed) {
            return rateLimitResp(request, uRl.retryAfterMs);
          }
        }
      }

      // Phiên chơi đơn thiết bị (Durable Object WebSocket Hibernation)
      if (path === '/api/play/ticket' && method === 'POST') {
        return await handlePlayTicket(request, env, user, ctx);
      }
      if (path === '/api/play/release' && method === 'POST') {
        return await handlePlayRelease(request, env, user);
      }

      // Cloud Save Commit & Server-Side Anti-Cheat Audit
      if (path === '/api/save/commit' && method === 'POST') {
        return await handleSaveCommit(request, env, user, ctx);
      }

      // House Blueprint Pull
      if (path === '/api/house/state' && method === 'GET') {
        return await handleHouseState(request, env, user);
      }
      if (path === '/api/house/pull' && method === 'POST') {
        return await handleHousePull(request, env, user);
      }

      // Visit Shop & House (Thăm tiệm & nhà người chơi khác)
      if (path === '/api/visit/profile' && method === 'GET') {
        return await handleVisitProfile(request, env, user, ctx);
      }
      if (path === '/api/visit/like' && method === 'POST') {
        return await handleVisitLike(request, env, user, ctx);
      }

      // Security Signal Report (Client Integrity Guard)
      if (path === '/api/security/report' && method === 'POST') {
        return await handleSecurityReport(request, env, user, ctx);
      }

      // Leaderboard
      if (path === '/api/lb/sync' && method === 'POST') return await handleLbSync(request, env, user, ctx);
      if (path === '/api/lb/remove' && method === 'POST') return await handleLbRemove(request, env, user, ctx);
      if (path === '/api/lb/purge' && method === 'POST') return await handleLbPurge(request, env, user, ctx);
      if (path === '/api/lb/avatar' && method === 'POST') return await handleLbAvatar(request, env, user, ctx);

      // Admin 2FA & Server-Verified Admin Operations
      if (path === '/api/admin/auth/verify' && method === 'POST') {
        return await handleAdminAuthVerify(request, env, user, ctx);
      }
      if (path === '/api/admin/auth/status' && method === 'GET') {
        return await handleAdminAuthStatus(request, env, user);
      }
      if (path === '/api/admin/player-inspect' && method === 'GET') {
        return await handleAdminPlayerInspect(request, env, user, ctx);
      }
      if (path === '/api/admin/clawback' && method === 'POST') {
        return await handleAdminClawback(request, env, user, ctx);
      }
      if (path === '/api/admin/action' && method === 'POST') {
        return await handleAdminAction(request, env, user, ctx);
      }
      if (path === '/api/admin/discord/sync-commands' && method === 'POST') {
        return await handleAdminDiscordSyncCommands(request, env, user, ctx);
      }

      // Notice & Lì xì
      if (path === '/api/notice/claim' && method === 'POST') return await handleNoticeClaim(request, env, user, ctx);
      if (path === '/api/notice/open-lixi' && method === 'POST') return await handleNoticeOpenLixi(request, env, user, ctx);
      if (path === '/api/notice/store-lixi' && method === 'POST') return await handleNoticeStoreLixi(request, env, user, ctx);
      if (path === '/api/lixi/open' && method === 'POST') return await handleLixiOpen(request, env, user, ctx);
      if (path === '/api/lixi/open-all' && method === 'POST') return await handleLixiOpenAll(request, env, user, ctx);

      // Giftcode
      if (path === '/api/giftcode/redeem' && method === 'POST') return await handleGiftcodeRedeem(request, env, user, ctx);

      // Sự kiện Giáng Sinh (Noel)
      if (path === '/api/xmas/claim' && method === 'POST') return await handleXmasClaim(request, env, user, ctx);

      // Sự kiện Đua Thú & Đuổi Hình Bắt Chữ
      if (path === '/api/race/bet' && method === 'POST') return await handleRaceBet(request, env, user, ctx);
      if (path === '/api/race/claim' && method === 'POST') return await handleRaceClaim(request, env, user, ctx);
      if (path === '/api/draw/claim' && method === 'POST') return await handleDrawClaim(request, env, user, ctx);

      // Giới thiệu bạn bè, Cặp Đôi & Cây Cổ Thụ
      if (path === '/api/referral/enter' && method === 'POST') return await handleReferralEnter(request, env, user, ctx);
      if (path === '/api/referral/claim-milestone' && method === 'POST') return await handleReferralClaimMilestone(request, env, user, ctx);
      if (path === '/api/couple/sync' && method === 'GET') return await handleCoupleSync(request, env, user, ctx);
      if (path === '/api/couple/claim-milestone' && method === 'POST') return await handleCoupleClaimMilestone(request, env, user, ctx);
      if (path === '/api/event-tree/pray' && method === 'POST') return await handleEventTreePray(request, env, user, ctx);
      if (path === '/api/event-tree/claim-milestone' && method === 'POST') return await handleEventTreeClaimMilestone(request, env, user, ctx);

      // Lottery
      if (path === '/api/lottery/buy' && method === 'POST') return await handleLotteryBuy(request, env, user, ctx);
      if (path === '/api/lottery/claim' && method === 'POST') return await handleLotteryClaim(request, env, user, ctx);

      // Arcade Ma Sói
      if (path === '/api/arcade/masoi-rewards' && method === 'GET') return await handleMasoiRewards(request, env, user);
      if (path === '/api/arcade/masoi-claim-season' && method === 'POST') return await handleMasoiClaimSeason(request, env, user, ctx);
      if (path === '/api/arcade/masoi-claim-wallet' && method === 'POST') return await handleMasoiClaimWallet(request, env, user, ctx);

      // Chùa Tâm An (Temple) — 10 endpoints
      if (path === '/api/temple/state' && method === 'POST') return await handleTempleState(request, env, user, ctx);
      if (path === '/api/temple/leave' && method === 'POST') return await handleTempleLeave(request, env, user, ctx);
      if (path === '/api/temple/act' && method === 'POST') return await handleTempleAct(request, env, user, ctx);
      if (path === '/api/temple/offer' && method === 'POST') return await handleTempleOffer(request, env, user, ctx);
      if (path === '/api/temple/fortune' && method === 'POST') return await handleTempleFortune(request, env, user, ctx);
      if (path === '/api/temple/donate' && method === 'POST') return await handleTempleDonate(request, env, user, ctx);
      if (path === '/api/temple/zen' && method === 'POST') return await handleTempleZen(request, env, user, ctx);
      if (path === '/api/temple/secret' && method === 'POST') return await handleTempleSecret(request, env, user);
      if (path === '/api/temple/secrets/claim' && method === 'POST') return await handleTempleClaimSecret(request, env, user, ctx);
      if (path === '/api/temple/board' && method === 'GET') return await handleTempleBoard(request, env, user, ctx);

      // Hội Nhóm Cộng Đồng (Multi-Guild)
      if (path === '/api/guild/state' && method === 'GET') return await handleGuildState(request, env, user, ctx);
      if (path === '/api/guild/list' && method === 'GET') return await handleGuildList(request, env, user, ctx);
      if (path === '/api/guild/create' && method === 'POST') return await handleGuildCreate(request, env, user, ctx);
      if (path === '/api/guild/settings' && method === 'POST') return await handleGuildSettings(request, env, user, ctx);
      if (path === '/api/guild/rename' && method === 'POST') return await handleGuildRename(request, env, user, ctx);
      if (path === '/api/guild/transfer' && method === 'POST') return await handleGuildTransfer(request, env, user, ctx);
      if (path === '/api/guild/join' && method === 'POST') return await handleGuildJoin(request, env, user, ctx);
      if (path === '/api/guild/cancel-app' && method === 'POST') return await handleGuildCancelApp(request, env, user, ctx);
      if (path === '/api/guild/leave' && method === 'POST') return await handleGuildLeave(request, env, user, ctx);
      if (path === '/api/guild/disband' && method === 'POST') return await handleGuildDisband(request, env, user, ctx);
      if (path === '/api/guild/cheer' && method === 'POST') return await handleGuildCheer(request, env, user, ctx);
      if (path === '/api/guild/claim-chest' && method === 'POST') return await handleGuildClaimChest(request, env, user, ctx);
      if (path === '/api/guild/claim-rank' && method === 'POST') return await handleGuildClaimRank(request, env, user, ctx);
      if (path === '/api/guild/donate' && method === 'POST') return await handleGuildDonate(request, env, user, ctx);
      if (path === '/api/guild/shop-buy' && method === 'POST') return await handleGuildShopBuy(request, env, user, ctx);
      if (path === '/api/guild/shop-equip' && method === 'POST') return await handleGuildShopEquip(request, env, user, ctx);
      if (path === '/api/guild/intro' && method === 'POST') return await handleGuildIntroSeen(request, env, user, ctx);
      if (path === '/api/guild/perk/vote' && method === 'POST') return await handleGuildPerkVote(request, env, user, ctx);
      if (path === '/api/guild/perk/start' && method === 'POST') return await handleGuildPerkStart(request, env, user, ctx);
      if (path === '/api/guild/perk/cancel' && method === 'POST') return await handleGuildPerkCancel(request, env, user, ctx);
      if (path === '/api/guild/perk/slot' && method === 'POST') return await handleGuildPerkSlot(request, env, user, ctx);
      if (path === '/api/guild/gold/schedule' && method === 'POST') return await handleGuildGoldSchedule(request, env, user, ctx);
      if (path === '/api/guild/gold/cancel' && method === 'POST') return await handleGuildGoldCancel(request, env, user, ctx);
      if (path === '/api/guild/board' && method === 'POST') return await handleGuildBoard(request, env, user, ctx);
      if (path === '/api/guild/member/manage' && method === 'POST') return await handleGuildMemberManage(request, env, user, ctx);
      if (path === '/api/guild/chat' && method === 'GET') return await handleGuildChatGet(request, env, user, ctx);
      if (path === '/api/guild/chat' && method === 'POST') return await handleGuildChatPost(request, env, user, ctx);

      return jsonResp(request, { ok: false, error: 'Not Found' }, 404);
    } catch (err) {
      return jsonResp(
        request,
        { ok: false, error: 'Lỗi máy chủ API: ' + String(err && err.message ? err.message : err) },
        500,
      );
    }
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runScheduledCleanup(env));
  },
};