// ============================================================================
// TIỆM TRÁI CÂY SÀI GÒN — CLIENT ANTI-HACK & INTEGRITY LAYER
// 1. Native API Snapshot (chống monkey-patch Date/performance/fetch)
// 2. TrustedClock + Anti-Speedhack (đồng bộ giờ server & kìm tốc độ tua nhanh)
// 3. Private Game State Vault + Read-Only Deep Proxy (chống sửa qua Console)
// 4. Dual-Layer Sealed Local Save (Sync Stream Cipher + MAC & Async AES-GCM-256 IDB Vault)
// 5. Prototype Pollution & Save Object Sanitizer
// 6. Single-Tab Web Lock (navigator.locks chống mở 2 tab trùng dữ liệu)
// ============================================================================

export type SecuritySignalKind = 'SPEEDHACK' | 'LOCAL_SAVE_TAMPER' | 'LOCAL_DOWNGRADE_TAMPER';

export interface SecuritySignalEvent {
  kind: SecuritySignalKind;
  detail: string;
  at: number;
}

type SecuritySignalListener = (ev: SecuritySignalEvent) => void;

// ----------------------------------------------------------------------------
// 1. NATIVE API SNAPSHOT (chụp trước khi bất kỳ script nào chạy)
// ----------------------------------------------------------------------------
const NativeDate = Date;
const nativeDateNow = NativeDate.now.bind(NativeDate);
const nativeDateParse = NativeDate.parse.bind(NativeDate);
const nativePerfNow =
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now.bind(performance)
    : () => nativeDateNow();
const nativeSetTimeout =
  typeof window !== 'undefined' ? window.setTimeout.bind(window) : setTimeout;
const nativeSetInterval =
  typeof window !== 'undefined' ? window.setInterval.bind(window) : setInterval;
const nativeDefineProperty = Object.defineProperty;

export const NativeRuntime = Object.freeze({
  dateNow: nativeDateNow,
  perfNow: nativePerfNow,
});

// ----------------------------------------------------------------------------
// Security Signal Bus (chuyển tín hiệu gian lận thật về Worker/Cloud)
// ----------------------------------------------------------------------------
const _signalListeners = new Set<SecuritySignalListener>();
const _emittedSignalKinds = new Set<string>();
const _pendingSignals: SecuritySignalEvent[] = [];

function emitSecuritySignal(kind: SecuritySignalKind, detail: string) {
  if (_emittedSignalKinds.has(kind)) return;
  _emittedSignalKinds.add(kind);
  const ev: SecuritySignalEvent = {
    kind,
    detail: String(detail || kind).slice(0, 180),
    at: TrustedClock.now(),
  };
  if (_signalListeners.size === 0) {
    _pendingSignals.push(ev);
    if (_pendingSignals.length > 6) _pendingSignals.shift();
    return;
  }
  _signalListeners.forEach((fn) => {
    try {
      fn(ev);
    } catch {}
  });
}

export function reportClientTamperSignal(kind: SecuritySignalKind, detail: string): void {
  emitSecuritySignal(kind, detail);
}

export function onSecuritySignal(fn: SecuritySignalListener): () => void {
  _signalListeners.add(fn);
  while (_pendingSignals.length > 0) {
    const ev = _pendingSignals.shift();
    if (ev) {
      try {
        fn(ev);
      } catch {}
    }
  }
  return () => {
    _signalListeners.delete(fn);
  };
}

// ----------------------------------------------------------------------------
// 2. TRUSTED CLOCK & ANTI-SPEEDHACK
// ----------------------------------------------------------------------------
const CLOCK_CACHE_KEY = 'ttc_tclock_v1';
const MIN_VALID_MS = 1704067200000; // 2024-01-01 UTC
const MAX_VALID_MS = 4102444800000; // 2100-01-01 UTC

interface ClockAnchor {
  server: number;
  perf: number;
  stale: boolean;
}

let _clockAnchor: ClockAnchor | null = null;
let _clockProbe: { server: number; perf: number } | null = null;
let _clockRate = 1;
let _speedhackStreak = 0;
let _tabHiddenDuringProbe = false;
let _tabLocked = false;

export function isTabLocked(): boolean {
  return _tabLocked;
}

try {
  if (typeof localStorage !== 'undefined') {
    const cached = JSON.parse(localStorage.getItem(CLOCK_CACHE_KEY) || 'null');
    if (
      cached &&
      typeof cached.offset === 'number' &&
      Number.isFinite(cached.offset) &&
      typeof cached.at === 'number' &&
      Number.isFinite(cached.at) &&
      Math.abs(cached.offset) < 12 * 3600 * 1000
    ) {
      const sys = nativeDateNow();
      const age = sys - cached.at;
      if (age >= -60000 && age <= 6 * 3600 * 1000) {
        const est = Math.round(sys + cached.offset);
        if (est >= MIN_VALID_MS && est <= MAX_VALID_MS) {
          _clockAnchor = { server: est, perf: nativePerfNow(), stale: true };
        }
      }
    }
  }
} catch {}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      _tabHiddenDuringProbe = true;
    } else {
      // Reset mốc đo sau khi quay lại tab để tuyệt đối tránh báo động giả khi điện thoại ngủ
      _clockProbe = null;
      _tabHiddenDuringProbe = false;
    }
  });
}

function trustedNow(): number {
  if (!_clockAnchor) return nativeDateNow();
  const elapsed = Math.max(0, nativePerfNow() - _clockAnchor.perf);
  return Math.round(_clockAnchor.server + elapsed * _clockRate);
}

function syncTrustedClock(serverMs: number, precisionMs = 1000): void {
  if (
    typeof serverMs !== 'number' ||
    !Number.isFinite(serverMs) ||
    serverMs < MIN_VALID_MS ||
    serverMs > MAX_VALID_MS
  ) {
    return;
  }
  const nowPerf = nativePerfNow();

  if (_clockProbe && !_tabHiddenDuringProbe) {
    const dPerf = nowPerf - _clockProbe.perf;
    if (dPerf >= 30000 && dPerf <= 600000) {
      const dServer = serverMs - _clockProbe.server;
      // Bù sai số độ phân giải header (tối đa 1.5s) để tuyệt đối không báo nhầm mạng chậm
      const adjustedServer = Math.max(0, dServer + Math.min(1500, precisionMs));
      const ratio = adjustedServer / dPerf;

      if (ratio < 0.85) {
        _clockRate = Math.max(0.05, Math.min(1, ratio));
        if (ratio < 0.72) {
          _speedhackStreak += 1;
          if (_speedhackStreak >= 2 || ratio < 0.45) {
            const mult = (1 / Math.max(0.05, ratio)).toFixed(1);
            emitSecuritySignal(
              'SPEEDHACK',
              `Tua nhanh tốc độ game (~${mult}x)`,
            );
          }
        }
      } else {
        _clockRate = 1;
        _speedhackStreak = 0;
      }
      _clockProbe = { server: serverMs, perf: nowPerf };
    } else if (dPerf > 600000 || dPerf < 0) {
      _clockProbe = { server: serverMs, perf: nowPerf };
    }
  } else {
    _clockProbe = { server: serverMs, perf: nowPerf };
    _tabHiddenDuringProbe = false;
  }

  const prevEst = trustedNow();
  const anchoredServer =
    _clockAnchor && !_clockAnchor.stale ? Math.max(serverMs, prevEst - 1500) : serverMs;
  _clockAnchor = { server: anchoredServer, perf: nowPerf, stale: false };

  try {
    if (typeof localStorage !== 'undefined') {
      const curNow = trustedNow();
      localStorage.setItem(
        CLOCK_CACHE_KEY,
        JSON.stringify({ offset: curNow - nativeDateNow(), at: nativeDateNow() }),
      );
    }
  } catch {}
}

function syncTrustedClockFromHeader(
  dateHeader: string | null | undefined,
  exactServerMsHeader?: string | null,
): void {
  if (exactServerMsHeader) {
    const exact = Number(exactServerMsHeader);
    if (Number.isFinite(exact) && exact >= MIN_VALID_MS && exact <= MAX_VALID_MS) {
      syncTrustedClock(exact, 250);
      return;
    }
  }
  if (!dateHeader) return;
  const parsed = nativeDateParse(dateHeader);
  if (Number.isFinite(parsed)) {
    syncTrustedClock(parsed + 500, 1200);
  }
}

// Ghi đè globalThis.Date bằng Proxy để hỗ trợ cả new Date(...) lẫn gọi Date() không có new
const TrustedDate: DateConstructor = new Proxy(NativeDate, {
  construct(target: DateConstructor, args: any[], newTarget: Function): Date {
    const ctorTarget: Function = newTarget === TrustedDate ? target : newTarget;
    if (args.length === 0) {
      return Reflect.construct(target, [trustedNow()], ctorTarget) as Date;
    }
    return Reflect.construct(target, args, ctorTarget) as Date;
  },
  apply(): string {
    return new NativeDate(trustedNow()).toString();
  },
  get(target: DateConstructor, prop: PropertyKey, receiver: any) {
    if (prop === 'now') return trustedNow;
    return Reflect.get(target, prop, receiver);
  },
});

try {
  (globalThis as any).Date = TrustedDate;
} catch {}

try {
  nativeSetInterval(() => {
    if (_clockAnchor && !_clockAnchor.stale && typeof localStorage !== 'undefined') {
      try {
        const curNow = trustedNow();
        localStorage.setItem(
          CLOCK_CACHE_KEY,
          JSON.stringify({ offset: curNow - nativeDateNow(), at: nativeDateNow() }),
        );
      } catch {}
    }
  }, 30000);
} catch {}

export const TrustedClock = Object.freeze({
  now: trustedNow,
  sync: syncTrustedClock,
  syncHeader: syncTrustedClockFromHeader,
  synced: () => !!_clockAnchor && !_clockAnchor.stale,
  rate: () => (_tabLocked ? 0 : _clockRate),
  isSpeedhacked: () => _clockRate < 0.85,
  systemNow: nativeDateNow,
  perfNow: nativePerfNow,
});

try {
  nativeDefineProperty(globalThis, 'TrustedClock', {
    value: TrustedClock,
    writable: false,
    configurable: false,
    enumerable: false,
  });
} catch {}

// ----------------------------------------------------------------------------
// 3. PRIVATE GAME STATE VAULT & READ-ONLY DEEP PROXY (chống hack qua Console)
// ----------------------------------------------------------------------------
let _internalGameV: any = null;

export function getInternalGameV(): any {
  return _internalGameV;
}

export interface TempleRewardPayload {
  money?: number;
  rep?: number;
  lixiList?: Array<{
    maxAmount: number;
    style: 'red' | 'gold' | 'jade';
    senderName: string;
    message: string;
  }>;
  notifyText?: string;
}

let _internalTempleRewardGrant: ((opts: TempleRewardPayload) => boolean) | null = null;

export function registerInternalTempleRewardGrant(
  fn: (opts: TempleRewardPayload) => boolean,
): void {
  if (typeof fn === 'function') {
    _internalTempleRewardGrant = fn;
  }
}

export function grantTrustedTempleRewards(opts: TempleRewardPayload): boolean {
  if (!_internalTempleRewardGrant) return false;
  try {
    return Boolean(_internalTempleRewardGrant(opts));
  } catch {
    return false;
  }
}

const _proxyCache = new WeakMap<object, any>();

function isCollectionLike(obj: any): boolean {
  return obj instanceof Map || obj instanceof Set || obj instanceof NativeDate || obj instanceof WeakMap;
}

function isNonConfigurableReadonly(target: object, prop: PropertyKey): boolean {
  const desc = Reflect.getOwnPropertyDescriptor(target, prop);
  return !!desc && desc.configurable === false && desc.writable === false;
}

function createReadOnlyProxy(
  target: any,
  allowKeys?: ReadonlySet<string>,
  nestedAllowMap?: Record<string, ReadonlySet<string>>,
): any {
  if (target === null || typeof target !== 'object') return target;
  if (!allowKeys) {
    const cached = _proxyCache.get(target);
    if (cached) return cached;
  }
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (allowKeys && typeof prop === 'string' && !allowKeys.has(prop)) {
        return undefined;
      }
      const val = Reflect.get(obj, prop);
      if (typeof val === 'function') {
        return isCollectionLike(obj) ? val.bind(obj) : undefined;
      }
      if (isNonConfigurableReadonly(obj, prop)) return val;
      if (val !== null && typeof val === 'object') {
        const nextAllow =
          nestedAllowMap && typeof prop === 'string' ? nestedAllowMap[prop] : undefined;
        return createReadOnlyProxy(val, nextAllow);
      }
      return val;
    },
    set() {
      return true;
    },
    defineProperty() {
      return true;
    },
    deleteProperty() {
      return true;
    },
    setPrototypeOf() {
      return true;
    },
    has(obj, prop) {
      if (allowKeys && typeof prop === 'string' && !allowKeys.has(prop)) return false;
      return prop in obj;
    },
    ownKeys(obj) {
      const keys = Reflect.ownKeys(obj);
      return allowKeys ? keys.filter((k) => typeof k === 'string' && allowKeys.has(k)) : keys;
    },
    getOwnPropertyDescriptor(obj, prop) {
      if (allowKeys && typeof prop === 'string' && !allowKeys.has(prop)) return undefined;
      const desc = Reflect.getOwnPropertyDescriptor(obj, prop);
      if (!desc || desc.configurable === false || !('value' in desc)) return desc;
      const nextAllow =
        nestedAllowMap && typeof prop === 'string' ? nestedAllowMap[prop] : undefined;
      return {
        ...desc,
        writable: false,
        value: createReadOnlyProxy(desc.value, nextAllow),
      };
    },
  });
  if (!allowKeys) _proxyCache.set(target, proxy);
  return proxy;
}

// Chỉ lộ đúng 2 trường hiển thị mà iframe public/house.html cần: state.meta.owner & state.meta.shopName
const ROOT_ALLOW = new Set(['state']);
const STATE_ALLOW = new Set(['meta']);
const META_ALLOW = new Set(['owner', 'shopName']);

let _publicProxyInstalled = false;

export function registerInternalGameV(v: any): void {
  _internalGameV = v;
  if (_tabLocked) {
    try {
      if (v?.hasState && !v?.paused && typeof v?.setPaused === 'function') {
        v.setPaused(true);
      }
    } catch {}
  }
  if (typeof window === 'undefined' || _publicProxyInstalled) return;
  _publicProxyInstalled = true;

  let lastStateRef: any = null;
  let lastStateProxy: any = null;

  const rootFacade = new Proxy(Object.create(null), {
    get(_obj, prop) {
      if (prop !== 'state') return undefined;
      const curState = _internalGameV?.state;
      if (!curState || typeof curState !== 'object') return null;
      if (curState !== lastStateRef) {
        lastStateRef = curState;
        lastStateProxy = createReadOnlyProxy(curState, STATE_ALLOW, { meta: META_ALLOW });
      }
      return lastStateProxy;
    },
    set() {
      return true;
    },
    defineProperty() {
      return true;
    },
    deleteProperty() {
      return true;
    },
    setPrototypeOf() {
      return true;
    },
    has(_obj, prop) {
      return typeof prop === 'string' && ROOT_ALLOW.has(prop);
    },
    ownKeys() {
      return ['state'];
    },
    getOwnPropertyDescriptor(_obj, prop) {
      if (prop !== 'state') return undefined;
      return {
        configurable: true,
        enumerable: false,
        writable: false,
        value: _internalGameV?.state
          ? createReadOnlyProxy(_internalGameV.state, STATE_ALLOW, { meta: META_ALLOW })
          : null,
      };
    },
  });

  try {
    nativeDefineProperty(window, '__TTC_GAME_V', {
      configurable: false,
      enumerable: false,
      get() {
        return _internalGameV ? rootFacade : null;
      },
      set() {
        // Bỏ qua mọi nỗ lực ghi đè từ Console
      },
    });
  } catch {}
}

// ----------------------------------------------------------------------------
// 4. PROTOTYPE POLLUTION & SAVE PAYLOAD SANITIZER
// ----------------------------------------------------------------------------
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeParsedSaveObject(obj: any, depth = 0): any {
  if (depth > 40) return null;
  if (obj === null || typeof obj !== 'object') {
    if (typeof obj === 'number' && !Number.isFinite(obj)) return 0;
    return obj;
  }
  if (Array.isArray(obj)) {
    const out = new Array(obj.length);
    for (let i = 0; i < obj.length; i++) {
      out[i] = sanitizeParsedSaveObject(obj[i], depth + 1);
    }
    return out;
  }
  const clean: Record<string, any> = {};
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (FORBIDDEN_KEYS.has(k)) continue;
    clean[k] = sanitizeParsedSaveObject(obj[k], depth + 1);
  }
  return clean;
}

// ----------------------------------------------------------------------------
// 5. DUAL-LAYER SEALED LOCAL SAVE
//    - Layer A (Sync): TTC_S1:<nonce16>.<mac16>.<base64> (XOR-PRNG + 64-bit keyed MAC)
//    - Layer B (Async): IndexedDB AES-GCM 256-bit (khóa extractable: false + gzip)
// ----------------------------------------------------------------------------
const SEAL_PREFIX = 'TTC_S1:';
const SEAL_PEPPER = 'ttc:saigon:seal:2026:v1';
const DEVICE_SALT_KEY = 'ttc_dvid_salt_v1';
const VAULT_DB_NAME = 'ttc_sealed_vault_v1';
const VAULT_STORE = 'saves';

function getOrCreateDeviceSalt(): string {
  try {
    if (typeof localStorage === 'undefined') return 'fallback-salt';
    let s = localStorage.getItem(DEVICE_SALT_KEY);
    if (!s || s.length < 16 || s.length > 64) {
      const buf = new Uint8Array(16);
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        crypto.getRandomValues(buf);
      } else {
        for (let i = 0; i < buf.length; i++) buf[i] = (Math.random() * 256) | 0;
      }
      s = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(DEVICE_SALT_KEY, s);
    }
    return s;
  } catch {
    return 'fallback-salt';
  }
}

function fnv1a32(bytes: Uint8Array, seed: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function strToBytes(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 32768) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768) as unknown as number[]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function deriveStreamSeed(nonce: Uint8Array, salt: string): number {
  const keyBytes = strToBytes(SEAL_PEPPER + ':' + salt);
  let h = fnv1a32(keyBytes, 2166136261);
  h = fnv1a32(nonce, h);
  return h || 1;
}

function xorStreamTransform(input: Uint8Array, nonce: Uint8Array, salt: string): Uint8Array {
  const out = new Uint8Array(input.length);
  let state = deriveStreamSeed(nonce, salt);
  for (let i = 0; i < input.length; i++) {
    if ((i & 3) === 0) {
      state ^= state << 13;
      state >>>= 0;
      state ^= state >>> 17;
      state >>>= 0;
      state ^= state << 5;
      state >>>= 0;
    }
    out[i] = input[i] ^ ((state >>> ((i & 3) * 8)) & 0xff);
  }
  return out;
}

function computeMac64Hex(plainBytes: Uint8Array, nonce: Uint8Array, salt: string): string {
  const prefixA = strToBytes(SEAL_PEPPER + '#A#' + salt);
  const prefixB = strToBytes(salt + '#B#' + SEAL_PEPPER);
  let h1 = fnv1a32(prefixA, 2166136261);
  h1 = fnv1a32(nonce, h1);
  h1 = fnv1a32(plainBytes, h1);
  h1 = fnv1a32(nonce, h1 ^ 0x9e3779b9);

  let h2 = fnv1a32(prefixB, 0x84222325);
  h2 = fnv1a32(plainBytes, h2);
  h2 = fnv1a32(nonce, h2);
  h2 = fnv1a32(prefixA, h2 ^ 0x85ebca6b);

  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out;
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

// In-memory AES-GCM vault mirror (giúp phục hồi nếu localStorage bị sửa tay)
const _vaultMemoryMirror = new Map<string, string>();
let _vaultDbPromise: Promise<IDBDatabase> | null = null;
const _vaultKeyPromises = new Map<string, Promise<CryptoKey>>();
let _vaultWriteQueue: Promise<void> = Promise.resolve();

function openVaultDb(): Promise<IDBDatabase> {
  if (_vaultDbPromise) return _vaultDbPromise;
  _vaultDbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(VAULT_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(VAULT_STORE)) {
        req.result.createObjectStore(VAULT_STORE);
      }
    };
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  });
  return _vaultDbPromise;
}

async function idbGet(key: string): Promise<any> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(VAULT_STORE, 'readonly').objectStore(VAULT_STORE).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(key: string, val: any): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(VAULT_STORE, 'readwrite');
    tx.objectStore(VAULT_STORE).put(val, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(VAULT_STORE, 'readwrite');
    tx.objectStore(VAULT_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function getNonExtractableAesKey(slot: string): Promise<CryptoKey> {
  const cached = _vaultKeyPromises.get(slot);
  if (cached) return cached;
  const p = (async () => {
    const keyName = '__key:' + slot;
    const existing = await idbGet(keyName);
    if (existing) return existing as CryptoKey;
    const created = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      false, // non-extractable: không thể đọc khóa ra từ DevTools
      ['encrypt', 'decrypt'],
    );
    try {
      await idbPut(keyName, created);
      return created;
    } catch {
      const retry = await idbGet(keyName);
      if (retry) return retry as CryptoKey;
      return created;
    }
  })();
  _vaultKeyPromises.set(slot, p);
  try {
    return await p;
  } catch (err) {
    _vaultKeyPromises.delete(slot);
    throw err;
  }
}

async function encryptVaultPayload(plainJson: string, slot: string) {
  let payload: Uint8Array = strToBytes(plainJson);
  let compressed = false;
  if (typeof CompressionStream !== 'undefined' && payload.length > 4096) {
    const buf = await new Response(
      new Blob([payload as BlobPart]).stream().pipeThrough(new CompressionStream('gzip')),
    ).arrayBuffer();
    payload = new Uint8Array(buf);
    compressed = true;
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await getNonExtractableAesKey(slot);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: strToBytes(slot) as BufferSource },
    key,
    payload as BufferSource,
  );
  return {
    v: 1,
    at: TrustedClock.now(),
    compressed,
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(cipherBuf)),
  };
}

async function decryptVaultPayload(record: any, slot: string): Promise<string | null> {
  if (!record || record.v !== 1 || typeof record.iv !== 'string' || typeof record.data !== 'string') {
    return null;
  }
  const key = await getNonExtractableAesKey(slot);
  const iv = base64ToBytes(record.iv);
  const cipher = base64ToBytes(record.data);
  let plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, additionalData: strToBytes(slot) as BufferSource },
    key,
    cipher as BufferSource,
  );
  if (record.compressed && typeof DecompressionStream !== 'undefined') {
    plainBuf = await new Response(
      new Blob([plainBuf]).stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer();
  }
  return new TextDecoder().decode(plainBuf);
}

export function mirrorSaveToAesVault(slot: string, plainJson: string): void {
  if (_tabLocked || !slot || !plainJson) return;
  _vaultMemoryMirror.set(slot, plainJson);
  if (typeof crypto === 'undefined' || !crypto.subtle || typeof indexedDB === 'undefined') return;

  _vaultWriteQueue = _vaultWriteQueue
    .catch(() => {})
    .then(async () => {
      try {
        const sealed = await encryptVaultPayload(plainJson, slot);
        await idbPut('save:' + slot, sealed);
      } catch {}
    });
}

export function clearAesVaultSlot(slot: string): void {
  if (!slot) return;
  _vaultMemoryMirror.delete(slot);
  if (typeof indexedDB === 'undefined') return;
  _vaultWriteQueue = _vaultWriteQueue
    .catch(() => {})
    .then(async () => {
      try {
        await idbDelete('save:' + slot);
      } catch {}
    });
}

const _vaultPrimedSlots = new Set<string>();
export function primeAesVaultForSlot(slot: string): void {
  if (!slot || _vaultPrimedSlots.has(slot)) return;
  _vaultPrimedSlots.add(slot);
  if (typeof crypto === 'undefined' || !crypto.subtle || typeof indexedDB === 'undefined') return;
  (async () => {
    try {
      const rec = await idbGet('save:' + slot);
      if (!rec) return;
      const plain = await decryptVaultPayload(rec, slot);
      if (plain && plain.startsWith('{')) {
        _vaultMemoryMirror.set(slot, plain);
        if (slot.endsWith('.bak')) return;
        // Phát hiện tấn công hạ cấp (xóa chuỗi niêm phong TTC_S1 và dán JSON giả vào localStorage)
        try {
          const curLs = typeof localStorage !== 'undefined' ? localStorage.getItem(slot) : null;
          if (curLs && curLs.trim().startsWith('{')) {
            const parsedLs = JSON.parse(curLs);
            const parsedVault = JSON.parse(plain);
            const lsMoney = Number(parsedLs?.money) || 0;
            const vaultMoney = Number(parsedVault?.money) || 0;
            const lsDay = Number(parsedLs?.day) || 1;
            const vaultDay = Number(parsedVault?.day) || 1;
            const lsLevel = Number(parsedLs?.level) || 1;
            const vaultLevel = Number(parsedVault?.level) || 1;
            const lsCoupon = Number(parsedLs?.meta?.home?.bag?.coupon) || 0;
            const vaultCoupon = Number(parsedVault?.meta?.home?.bag?.coupon) || 0;
            if (
              lsMoney > vaultMoney + 50_000_000 ||
              lsDay > vaultDay + 10 ||
              lsLevel > vaultLevel + 1 ||
              lsCoupon > vaultCoupon + 300
            ) {
              const changes: string[] = [];
              if (lsMoney > vaultMoney + 50_000_000) {
                changes.push(`Tiền ${vaultMoney.toLocaleString('vi-VN')} → ${lsMoney.toLocaleString('vi-VN')}đ`);
              }
              if (lsDay > vaultDay + 10) {
                changes.push(`Ngày ${vaultDay} → ${lsDay}`);
              }
              if (lsLevel > vaultLevel + 1) {
                changes.push(`Cấp ${vaultLevel} → ${lsLevel}`);
              }
              if (lsCoupon > vaultCoupon + 300) {
                changes.push(`Fruit ${vaultCoupon.toLocaleString('vi-VN')} → ${lsCoupon.toLocaleString('vi-VN')}`);
              }
              emitSecuritySignal(
                'LOCAL_DOWNGRADE_TAMPER',
                `Dán dữ liệu save từ bên ngoài (${changes.join(', ')})`,
              );
            }
          }
        } catch {}
      }
    } catch {}
  })();
}

export function sealLocalSave(plainJson: string, slot?: string): string {
  if (!plainJson || typeof plainJson !== 'string') return plainJson;
  try {
    const salt = getOrCreateDeviceSalt();
    const nonce = new Uint8Array(8);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(nonce);
    } else {
      for (let i = 0; i < 8; i++) nonce[i] = (Math.random() * 256) | 0;
    }
    const plainBytes = strToBytes(plainJson);
    const macHex = computeMac64Hex(plainBytes, nonce, salt);
    const cipherBytes = xorStreamTransform(plainBytes, nonce, salt);
    const sealed = `${SEAL_PREFIX}${bytesToHex(nonce)}.${macHex}.${bytesToBase64(cipherBytes)}`;
    if (slot) mirrorSaveToAesVault(slot, plainJson);
    return sealed;
  } catch {
    return plainJson;
  }
}

export function unsealLocalSave(raw: string | null, slot?: string): string | null {
  if (!raw || typeof raw !== 'string') return raw;
  if (slot) primeAesVaultForSlot(slot);

  // Tương thích ngược 100% với save JSON thuần của người chơi cũ trước bản cập nhật
  if (!raw.startsWith(SEAL_PREFIX)) {
    return raw;
  }

  let tamperReason = 'Chỉnh sửa dữ liệu lưu trên máy';
  try {
    const body = raw.slice(SEAL_PREFIX.length);
    const p1 = body.indexOf('.');
    const p2 = p1 > 0 ? body.indexOf('.', p1 + 1) : -1;
    if (p1 !== 16 || p2 !== 33) {
      tamperReason = 'Sửa hỏng cấu trúc mã hóa bản lưu trên máy';
      throw new Error('Malformed seal header');
    }
    const nonceHex = body.slice(0, p1);
    const macHex = body.slice(p1 + 1, p2);
    const cipherB64 = body.slice(p2 + 1);
    const nonce = hexToBytes(nonceHex);
    if (!nonce || nonce.length !== 8) {
      tamperReason = 'Sửa hỏng khóa bảo vệ bản lưu trên máy';
      throw new Error('Invalid nonce');
    }
    const salt = getOrCreateDeviceSalt();
    let cipherBytes: Uint8Array;
    try {
      cipherBytes = base64ToBytes(cipherB64);
    } catch {
      tamperReason = 'Can thiệp nội dung mã hóa bản lưu trên máy';
      throw new Error('Invalid base64');
    }
    const plainBytes = xorStreamTransform(cipherBytes, nonce, salt);
    const expectedMac = computeMac64Hex(plainBytes, nonce, salt);
    if (expectedMac !== macHex) {
      tamperReason = 'Chỉnh sửa trực tiếp dữ liệu lưu trong trình duyệt';
      throw new Error('MAC mismatch');
    }
    const plain = new TextDecoder().decode(plainBytes);
    if (!plain.startsWith('{')) {
      tamperReason = 'Dữ liệu bản lưu trên máy bị sửa sai định dạng';
      throw new Error('Invalid JSON payload');
    }
    if (slot) _vaultMemoryMirror.set(slot, plain);
    return plain;
  } catch {
    // Phát hiện can thiệp chuỗi niêm phong trong LocalStorage với lý do ngắn gọn, dễ hiểu
    emitSecuritySignal('LOCAL_SAVE_TAMPER', tamperReason);
    // Nếu có bản sạch AES-GCM trong RAM/Vault thì khôi phục bản sạch thay vì nạp dữ liệu bị sửa
    if (slot && _vaultMemoryMirror.has(slot)) {
      return _vaultMemoryMirror.get(slot) || null;
    }
    return '__TTC_TAMPERED__';
  }
}

// ----------------------------------------------------------------------------
// 6. INSTANT SINGLE-TAB GUARD (Chuẩn Tiệm Nét Cỏ: navigator.locks + BroadcastChannel + localStorage)
//    - Dùng navigator.locks làm nguồn chân lý cấp trình duyệt (không lỗi khi Chrome đóng băng tab nền)
//    - Chờ mở khóa tự động khi tab cũ đóng/tắt đột ngột; chuyển phiên tức thì khi bấm "Chơi ở tab này"
//    - 0 request Firebase, 0 request Worker, 0 kết nối realtime
// ----------------------------------------------------------------------------
const TAB_LOCK_NAME = 'ttc_saigon_single_tab_v3';
const TAB_BC_NAME = 'ttc_saigon_tab_guard_v3';
const TAB_LEASE_KEY = 'ttc_active_tab_lease_v3';
const TAB_SIGNAL_KEY = 'ttc_active_tab_signal_v3';
const TAB_OVERLAY_ID = 'ttc-single-tab-lock-overlay';
const TAB_LEASE_TTL_MS = 25000;
const TAB_LEASE_HEARTBEAT_MS = 4000;

const MY_TAB_START_AT = nativeDateNow();
const MY_TAB_ID = `${MY_TAB_START_AT.toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

type TabLockReason = 'duplicate' | 'takeover';
type TabLockListener = (locked: boolean, reason: TabLockReason | null) => void;

let _tabLockStarted = false;
let _tabActive = false;
let _tabUnloading = false;
let _tabKickedReason: TabLockReason | null = null;
let _bc: BroadcastChannel | null = null;
let _leaseTimer: any = null;
let _legacyPollTimer: any = null;
let _releaseWebLock: (() => void) | null = null;
let _webLockHeld = false;
let _webLockWaiterActive = false;
let _receivedPeerAlive = false;
let _overlayReloadPending = false;

const _tabLockListeners = new Set<TabLockListener>();
let _tabLockReadyResolved = false;
let _resolveTabLockReady: ((ok: boolean) => void) | null = null;
const _tabLockReadyPromise = new Promise<boolean>((resolve) => {
  _resolveTabLockReady = (ok: boolean) => {
    if (_tabLockReadyResolved) return;
    _tabLockReadyResolved = true;
    resolve(ok);
  };
});

export function waitForTabLockReady(): Promise<boolean> {
  if (_tabActive && !_tabLocked) return Promise.resolve(true);
  if (_tabLocked) return Promise.resolve(false);
  return _tabLockReadyPromise;
}

export function onTabLockChange(fn: TabLockListener): () => void {
  _tabLockListeners.add(fn);
  return () => {
    _tabLockListeners.delete(fn);
  };
}

function notifyTabLockListeners(locked: boolean, reason: TabLockReason | null): void {
  _tabLockListeners.forEach((fn) => {
    try {
      fn(locked, reason);
    } catch {}
  });
}

interface TabMsg {
  type: 'HELLO' | 'ALIVE' | 'BYE' | 'TAKEOVER';
  id: string;
  startedAt: number;
  at: number;
  nonce?: number;
}

function isPeerOlder(peerStartedAt: number, peerId: string): boolean {
  if (peerStartedAt !== MY_TAB_START_AT) return peerStartedAt < MY_TAB_START_AT;
  return peerId < MY_TAB_ID;
}

function writeMyLease(): void {
  if (!_tabActive || _tabLocked || _tabUnloading) return;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        TAB_LEASE_KEY,
        JSON.stringify({ id: MY_TAB_ID, startedAt: MY_TAB_START_AT, at: nativeDateNow() }),
      );
    }
  } catch {}
}

function clearMyLease(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(TAB_LEASE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id === MY_TAB_ID) {
      localStorage.removeItem(TAB_LEASE_KEY);
    }
  } catch {}
}

function readFreshOtherLease(): { id: string; startedAt: number; at: number } | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(TAB_LEASE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.id !== 'string' || parsed.id === MY_TAB_ID) return null;
    const age = nativeDateNow() - Number(parsed.at || 0);
    if (age >= -10000 && age <= TAB_LEASE_TTL_MS) {
      return {
        id: parsed.id,
        startedAt: Number(parsed.startedAt) || 0,
        at: Number(parsed.at) || 0,
      };
    }
  } catch {}
  return null;
}

function broadcastTabMsg(type: TabMsg['type']): void {
  const msg: TabMsg = {
    type,
    id: MY_TAB_ID,
    startedAt: MY_TAB_START_AT,
    at: nativeDateNow(),
    nonce: Math.random(),
  };
  try {
    if (_bc) _bc.postMessage(msg);
  } catch {}
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TAB_SIGNAL_KEY, JSON.stringify(msg));
    }
  } catch {}
}

function releaseWebLock(): void {
  _webLockHeld = false;
  if (_releaseWebLock) {
    const fn = _releaseWebLock;
    _releaseWebLock = null;
    try {
      fn();
    } catch {}
  }
}

function hasWebLocksSupport(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.locks && typeof navigator.locks.request === 'function')
  );
}

function requestWebLock(ifAvailable: boolean): Promise<boolean> {
  if (_webLockHeld) return Promise.resolve(true);
  if (!hasWebLocksSupport()) return Promise.resolve(false);

  return new Promise((resolve) => {
    try {
      navigator.locks
        .request(TAB_LOCK_NAME, ifAvailable ? { ifAvailable: true } : {}, async (lock) => {
          if (!lock) {
            resolve(false);
            return;
          }
          if (_tabUnloading) {
            resolve(false);
            return;
          }
          _webLockHeld = true;
          resolve(true);
          await new Promise<void>((res) => {
            _releaseWebLock = () => {
              _webLockHeld = false;
              res();
            };
          });
        })
        .catch(() => {
          _webLockHeld = false;
          resolve(false);
        });
    } catch {
      _webLockHeld = false;
      resolve(false);
    }
  });
}

function reloadCleanAfterLockAcquired(): void {
  if (_overlayReloadPending || _tabUnloading) return;
  _overlayReloadPending = true;
  _tabUnloading = true;
  clearMyLease();
  releaseWebLock();
  try {
    _bc?.close();
  } catch {}
  nativeSetTimeout(() => {
    try {
      window.location.reload();
    } catch {}
  }, 40);
}

function startBlockingLockWaiter(): void {
  if (_webLockWaiterActive || _tabUnloading || !hasWebLocksSupport()) return;
  _webLockWaiterActive = true;
  (async () => {
    const got = await requestWebLock(false);
    _webLockWaiterActive = false;
    if (!got || _tabUnloading) return;
    // Tab cũ vừa đóng hoặc nhả quyền -> tải lại sạch để nạp đúng dữ liệu mới nhất của tab cũ
    reloadCleanAfterLockAcquired();
  })();
}

function hideMultiTabOverlay(): void {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(TAB_OVERLAY_ID);
  if (el) el.remove();
}

function showMultiTabOverlay(reason: TabLockReason): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(TAB_OVERLAY_ID);
  if (existing) existing.remove();

  const isTakeover = reason === 'takeover';
  const title = isTakeover ? 'Phiên chơi đã chuyển sang tab khác' : 'Tiệm đang mở ở một tab khác';
  const desc = isTakeover
    ? 'Bạn vừa chuyển sang chơi ở một tab khác trên trình duyệt này. Tab hiện tại đã tự động lưu và tạm dừng để bảo vệ dữ liệu không bị ghi đè.'
    : 'Để tránh xung đột dữ liệu lưu tiệm, mỗi trình duyệt chỉ được chơi <b>1 tab</b> cùng lúc. Hãy đóng tab cũ — tab này sẽ <b>tự động mở khóa và cập nhật dữ liệu mới nhất</b> ngay khi tab cũ đóng.';
  const primaryLabel = isTakeover ? 'Chơi lại ở tab này' : 'Chơi ở tab này (khóa tab cũ)';

  const wrap = document.createElement('div');
  wrap.id = TAB_OVERLAY_ID;
  wrap.style.cssText =
    'position:fixed;inset:0;z-index:2147483640;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(36,22,10,0.88);backdrop-filter:blur(5px);font-family:system-ui,-apple-system,sans-serif;pointer-events:auto;';
  wrap.innerHTML = `
    <div style="width:min(400px,100%);background:#fff8eb;border:3px solid #3c2210;border-radius:18px;padding:22px 18px;box-shadow:0 10px 0 rgba(60,34,16,0.45);text-align:center;color:#3c2210;">
      <div style="font-size:30px;margin-bottom:6px;">🔒</div>
      <div style="font-size:17.5px;font-weight:800;margin-bottom:8px;">${title}</div>
      <div id="ttc-tab-lock-desc" style="font-size:13.5px;line-height:1.52;color:#6b4624;margin-bottom:14px;">${desc}</div>
      <div id="ttc-tab-lock-hint" style="display:none;font-size:12.5px;line-height:1.45;color:#9a3412;background:#fff7ed;border:1.5px solid #fb923c;border-radius:10px;padding:8px 10px;margin-bottom:12px;"></div>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
        <button id="ttc-tab-takeover-btn" type="button" style="padding:10px 15px;border-radius:10px;border:2px solid #3c2210;background:#3a9a48;color:#fff;font-weight:800;font-size:13px;cursor:pointer;box-shadow:0 3px 0 #1f5c28;">
          ${primaryLabel}
        </button>
        <button id="ttc-tab-retry-btn" type="button" style="padding:10px 14px;border-radius:10px;border:2px solid #3c2210;background:#f3e2c3;color:#3c2210;font-weight:800;font-size:13px;cursor:pointer;box-shadow:0 3px 0 rgba(60,34,16,0.25);">
          Tải lại
        </button>
      </div>
    </div>
  `;

  const mount = () => {
    if (!document.body || !_tabLocked) return;
    const prev = document.getElementById(TAB_OVERLAY_ID);
    if (prev) prev.remove();
    document.body.appendChild(wrap);
    const takeBtn = document.getElementById('ttc-tab-takeover-btn') as HTMLButtonElement | null;
    const hintEl = document.getElementById('ttc-tab-lock-hint');
    if (takeBtn) {
      takeBtn.onclick = () => {
        takeBtn.disabled = true;
        takeBtn.textContent = 'Đang chuyển phiên...';
        if (hintEl) hintEl.style.display = 'none';
        if (hasWebLocksSupport()) {
          startBlockingLockWaiter();
          broadcastTabMsg('TAKEOVER');
          // Nếu tab cũ bị trình duyệt tạm ngủ nên không phản hồi trong 2.8s, thông báo rõ thay vì reload lặp
          nativeSetTimeout(() => {
            if (_overlayReloadPending || _tabUnloading) return;
            takeBtn.disabled = false;
            takeBtn.textContent = primaryLabel;
            if (hintEl) {
              hintEl.textContent =
                'Tab cũ đang ở chế độ ngủ của trình duyệt nên chưa tự nhả khóa. Hãy chuyển qua đóng tab cũ — tab này sẽ tự mở khóa ngay lập tức!';
              hintEl.style.display = 'block';
            }
          }, 2800);
        } else {
          broadcastTabMsg('TAKEOVER');
          nativeSetTimeout(() => window.location.reload(), 260);
        }
      };
    }
    const retryBtn = document.getElementById('ttc-tab-retry-btn');
    if (retryBtn) retryBtn.onclick = () => window.location.reload();
  };
  if (document.body) mount();
  else window.addEventListener('DOMContentLoaded', mount, { once: true });
}

function enterLockedState(reason: TabLockReason): void {
  const alreadySame = _tabLocked && _tabKickedReason === reason;

  // Nếu tab đang active bị tab mới TAKEOVER: lưu nhanh tiến trình cục bộ trước khi khóa ghi save
  if (reason === 'takeover' && _tabActive && !_tabLocked) {
    try {
      if (_internalGameV?.hasState && typeof _internalGameV.save === 'function') {
        _internalGameV.save();
      }
    } catch {}
  }

  _tabLocked = true;
  _tabActive = false;
  _tabKickedReason = reason;

  try {
    if (_internalGameV?.hasState && !_internalGameV.paused && typeof _internalGameV.setPaused === 'function') {
      _internalGameV.setPaused(true);
    }
  } catch {}

  if (_leaseTimer) {
    clearInterval(_leaseTimer);
    _leaseTimer = null;
  }
  clearMyLease();
  releaseWebLock();
  _resolveTabLockReady?.(false);
  notifyTabLockListeners(true, reason);

  if (!alreadySame || !document.getElementById(TAB_OVERLAY_ID)) {
    showMultiTabOverlay(reason);
  }

  // Giống Tiệm Nét Cỏ: tab mở sau tự động xếp hàng chờ WebLock; ngay khi tab cũ đóng là tự vào game
  if (reason === 'duplicate' && hasWebLocksSupport()) {
    startBlockingLockWaiter();
  }
}

function claimActiveTab(): void {
  if (_tabUnloading) return;
  _tabLocked = false;
  _tabActive = true;
  _tabKickedReason = null;
  hideMultiTabOverlay();
  writeMyLease();
  if (!_leaseTimer) {
    _leaseTimer = nativeSetInterval(() => {
      if (_tabActive && !_tabLocked && !_tabUnloading) {
        writeMyLease();
      }
    }, TAB_LEASE_HEARTBEAT_MS);
  }
  if (_legacyPollTimer) {
    clearInterval(_legacyPollTimer);
    _legacyPollTimer = null;
  }
  notifyTabLockListeners(false, null);
  _resolveTabLockReady?.(true);
}

function handlePeerTabMsg(msg: TabMsg | null | undefined): void {
  if (!msg || !msg.id || msg.id === MY_TAB_ID || _tabUnloading) return;

  if (msg.type === 'HELLO') {
    if (_tabActive && !_tabLocked) {
      if (!hasWebLocksSupport() && isPeerOlder(Number(msg.startedAt) || 0, msg.id)) {
        enterLockedState('duplicate');
      } else {
        writeMyLease();
        broadcastTabMsg('ALIVE');
      }
    }
    return;
  }

  if (msg.type === 'ALIVE') {
    _receivedPeerAlive = true;
    // Khi có WebLock mà mình CHƯA giữ WebLock (hoặc không có WebLock và tab kia cũ hơn) -> khóa ngay tức thì
    if (!_webLockHeld && (!_tabActive || isPeerOlder(Number(msg.startedAt) || 0, msg.id))) {
      enterLockedState('duplicate');
    }
    return;
  }

  if (msg.type === 'TAKEOVER') {
    if (_tabActive || _webLockHeld) {
      enterLockedState('takeover');
    }
    return;
  }

  if (msg.type === 'BYE') {
    if (_tabLocked && _tabKickedReason === 'duplicate' && !hasWebLocksSupport()) {
      nativeSetTimeout(() => {
        if (_tabLocked && _tabKickedReason === 'duplicate' && !_tabUnloading) {
          window.location.reload();
        }
      }, 150);
    }
  }
}

function startLegacyLeaseWatcher(): void {
  if (_legacyPollTimer || hasWebLocksSupport()) return;
  _legacyPollTimer = nativeSetInterval(() => {
    if (!_tabLocked || _tabKickedReason !== 'duplicate' || _tabUnloading) return;
    if (!readFreshOtherLease()) {
      reloadCleanAfterLockAcquired();
    }
  }, 2500);
}

export function startSingleTabLock(): void {
  if (_tabLockStarted || typeof window === 'undefined') return;
  // Không kích hoạt trên trang admin nội bộ để Admin có thể mở song song
  try {
    if (window.location.pathname.includes('/ho-tro-dev-khoa')) {
      _tabLockStarted = true;
      _tabActive = true;
      _tabLocked = false;
      _resolveTabLockReady?.(true);
      return;
    }
  } catch {}
  _tabLockStarted = true;

  // Lớp 1: BroadcastChannel (tức thì < 5ms, 0 tốn mạng)
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      _bc = new BroadcastChannel(TAB_BC_NAME);
      _bc.onmessage = (ev) => handlePeerTabMsg(ev.data as TabMsg);
    }
  } catch {
    _bc = null;
  }

  // Lớp 2: localStorage storage event (dự phòng tức thì < 15ms cho WebView/Safari)
  try {
    window.addEventListener('storage', (ev) => {
      if (ev.key === TAB_SIGNAL_KEY && ev.newValue) {
        try {
          handlePeerTabMsg(JSON.parse(ev.newValue) as TabMsg);
        } catch {}
      }
    });
  } catch {}

  // Bảo vệ lớp phủ không bị mất khi quay lại tab bị khóa
  try {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && _tabLocked && _tabKickedReason && !document.getElementById(TAB_OVERLAY_ID)) {
        showMultiTabOverlay(_tabKickedReason);
      }
    });
  } catch {}

  // Giải phóng khóa tức thì khi đóng tab hoặc F5 reload
  const onUnload = () => {
    if (_tabUnloading) return;
    const wasActive = _tabActive && !_tabLocked;
    if (wasActive) {
      try {
        if (_internalGameV?.hasState && typeof _internalGameV.save === 'function') {
          _internalGameV.save();
        }
      } catch {}
    }
    _tabUnloading = true;
    _tabActive = false;
    if (_leaseTimer) {
      clearInterval(_leaseTimer);
      _leaseTimer = null;
    }
    if (_legacyPollTimer) {
      clearInterval(_legacyPollTimer);
      _legacyPollTimer = null;
    }
    clearMyLease();
    releaseWebLock();
    if (wasActive) {
      broadcastTabMsg('BYE');
    }
    try {
      _bc?.close();
    } catch {}
  };
  try {
    window.addEventListener('pagehide', onUnload);
    window.addEventListener('beforeunload', onUnload);
  } catch {}

  // Phục hồi khóa đơn tab nếu Safari/mobile khôi phục trang từ BFCache (nút Back/Forward)
  try {
    window.addEventListener('pageshow', (ev) => {
      if (!ev.persisted) return;
      _tabUnloading = false;
      _overlayReloadPending = false;
      _receivedPeerAlive = false;
      if (!_bc && typeof BroadcastChannel !== 'undefined') {
        try {
          _bc = new BroadcastChannel(TAB_BC_NAME);
          _bc.onmessage = (e) => handlePeerTabMsg(e.data as TabMsg);
        } catch {
          _bc = null;
        }
      }
      if (hasWebLocksSupport()) {
        (async () => {
          const got = await requestWebLock(true);
          if (got && !_tabUnloading) {
            claimActiveTab();
            broadcastTabMsg('HELLO');
          } else if (!_tabUnloading) {
            enterLockedState('duplicate');
          }
        })();
      } else if (!_tabLocked) {
        claimActiveTab();
        broadcastTabMsg('HELLO');
      }
    });
  } catch {}

  // Gửi tín hiệu HELLO ngay lập tức để tab đang mở (nếu có) trả lời ALIVE trong < 5ms
  broadcastTabMsg('HELLO');

  // Lớp 3 (Chính — Chuẩn Tiệm Nét Cỏ): navigator.locks Web Locks API
  if (hasWebLocksSupport()) {
    (async () => {
      // Thử chiếm khóa ngay lập tức (< 2ms nếu không có tab khác)
      const firstGot = await requestWebLock(true);
      if (_tabUnloading) return;
      if (firstGot) {
        if (_tabLocked) {
          releaseWebLock();
          return;
        }
        claimActiveTab();
        return;
      }

      // Nếu chưa chiếm được: chờ ngắn tối đa ~720ms phòng trường hợp vừa bấm F5 (trang cũ đang unload),
      // nhưng DỪNG NGAY LẬP TỨC nếu đã nhận tín hiệu ALIVE từ một tab thật đang mở!
      for (let i = 0; i < 4; i++) {
        if (_tabUnloading) return;
        if (_receivedPeerAlive || _tabLocked) break;
        await new Promise((r) => nativeSetTimeout(r, 180));
        if (_tabUnloading || _receivedPeerAlive || _tabLocked) break;
        const retryGot = await requestWebLock(true);
        if (_tabUnloading) return;
        if (retryGot) {
          if (_tabLocked) {
            releaseWebLock();
            return;
          }
          claimActiveTab();
          return;
        }
      }

      // Khẳng định có tab khác đang giữ WebLock -> khóa ngay và tự động chờ tab kia đóng
      if (!_tabUnloading) {
        enterLockedState('duplicate');
      }
    })();
    return;
  }

  // Dự phòng cho trình duyệt/WebView quá cũ không có navigator.locks
  const freshLease = readFreshOtherLease();
  if (freshLease) {
    _tabLocked = true;
    _tabActive = false;
    _tabKickedReason = 'duplicate';
    (async () => {
      await new Promise((r) => nativeSetTimeout(r, 220));
      if (_tabUnloading) return;
      if (_receivedPeerAlive) {
        enterLockedState('duplicate');
        startLegacyLeaseWatcher();
      } else {
        const recheck = readFreshOtherLease();
        if (recheck && recheck.at > freshLease.at) {
          enterLockedState('duplicate');
          startLegacyLeaseWatcher();
        } else {
          claimActiveTab();
          broadcastTabMsg('HELLO');
        }
      }
    })();
    return;
  }

  claimActiveTab();
  broadcastTabMsg('HELLO');
}

// Khởi chạy khóa đơn tab ngay khi module tải
startSingleTabLock();

// Bridge nội bộ dành riêng cho game.js (giao nhận 1 lần qua Symbol rồi tự hủy — tương thích cả dev binary loader & prod build)
export const AntiCheatBridge = Object.freeze({
  TrustedClock,
  isTabLocked,
  registerInternalGameV,
  registerTempleRewardGrant: registerInternalTempleRewardGrant,
  reportClientTamperSignal,
  sealLocalSave,
  unsealLocalSave,
  clearAesVaultSlot,
  sanitizeParsedSaveObject,
  onSecuritySignal,
});

try {
  const bridgeSym = Symbol.for('ttc.ac.bridge.v1');
  let bridgeClaimed = false;
  nativeDefineProperty(globalThis, bridgeSym, {
    configurable: true,
    enumerable: false,
    get() {
      if (bridgeClaimed) return undefined;
      bridgeClaimed = true;
      try {
        delete (globalThis as any)[bridgeSym];
      } catch {}
      return AntiCheatBridge;
    },
  });
} catch {}
