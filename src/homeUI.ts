// Hệ Thống Khu Đất & Nhà Riêng 100 Cấp — Tiệm Bán Trái Cây Sài Gòn
// Kết nối trực tiếp với V.state (tiền, danh tiếng/uy tín, ngày, cấp tiệm) và V.state.meta.home (Cloud Save & Local Save).

import { getInternalGameV, reportClientTamperSignal } from './antiCheat';
import { validateHouseGrantRequest } from './houseRewardGuardLogic';
import { callWorker } from './workerApi';

declare global {
  interface Window {
    __TTC_HOME?: any;
    __TTC_GAME_V?: any;
    __TTC_WARDROBE?: any;
    __TTC_CLOUD?: any;
    __TTC_SERVER_NOW?: () => number;
    __TTC_K_SHIM?: any;
    __k?: any;
    G?: any;
    RenderHooks?: any;
    NetcoHomePolicy?: any;
    NetcoAcctKey?: (k: string) => string;
    NetcoHome?: any;
    NetcoHomeView?: any;
    Lot?: any;
    LotPhoto?: any;
    LotLabel?: any;
    LotDoor?: any;
    HouseCelebration?: any;
    HouseTiers?: any;
    HouseFacade?: any;
    HouseProgress?: any;
    HouseGardenData?: any;
    HousePerksData?: any;
    HousePerks?: any;
    HouseInterior?: any;
    CatCoupon?: any;
    ScenePause?: any;
    CuteSfx?: any;
  }
}

export type HomeTimeMode = 'day' | 'dusk' | 'night';
export type HomeTabId = 'room' | 'shop' | 'upgrade' | 'style' | 'album';
export type FurnitureCategoryId = 'all' | 'sleep' | 'living' | 'kitchen' | 'nature' | 'luxury';
export type FurnitureLayer = 'rug' | 'floor' | 'wall';

export interface PlacedFurniture {
  uid: string;
  id: string;
  gx: number;
  gy: number;
  flip?: boolean;
}

export interface HomeState {
  v: 2;
  tier: number;
  wall: string;
  floor: string;
  ownedWalls: string[];
  ownedFloors: string[];
  inventory: Record<string, number>;
  placed: PlacedFurniture[];
  timeMode: HomeTimeMode;
  lastRestDay: number;
  lastFundDay: number;
  claimedMilestones: number[];
  totalRestCount: number;
  updatedAt: number;
  // Authentic NetcoHome fields persisted inside V.state.meta.home
  homeLot?: any;
  homeDecor?: any;
  guildLab?: any;
  bag?: {
    coupon?: number;
    freePullDay?: string;
    hrw?: any;
    hcp?: any;
    ccp?: any;
  };
  gcApplied?: Record<string, number>;
}

export const HOUSE_TIERS: any[] = [];
export const WALL_STYLES: any[] = [];
export const FLOOR_STYLES: any[] = [];
export const COMFORT_TIERS: any[] = [];
export const COLLECTION_MILESTONES: any[] = [];
export const FURNITURE_CATALOG: any[] = [];

export function createDefaultHomeState(curDay = 1): HomeState {
  return {
    v: 2,
    tier: 0,
    wall: 'saigon_cream',
    floor: 'terracotta',
    ownedWalls: ['saigon_cream'],
    ownedFloors: ['terracotta'],
    inventory: {},
    placed: [],
    timeMode: 'day',
    lastRestDay: 0,
    lastFundDay: Math.max(1, Math.floor(curDay || 1)),
    claimedMilestones: [],
    totalRestCount: 0,
    updatedAt: Date.now(),
  };
}

export function sanitizeHomeState(raw: any, curDay = 1): HomeState {
  const def = createDefaultHomeState(curDay);
  if (!raw || typeof raw !== 'object') return def;
  return { ...def, ...raw };
}

function getGameV(): any {
  return getInternalGameV();
}

function ensureGameStateLoaded(): any {
  const V = getGameV();
  if (!V) return null;
  if (!V.state && typeof V.hasSave === 'function' && V.hasSave()) {
    try {
      V.loadSave?.();
    } catch {}
  }
  return V.state ? V : null;
}

function getStorageKey(): string {
  const V = getGameV();
  const seed = Number(V?.state?.seed) || 0;
  const createdAt = Number(V?.state?.meta?.createdAt) || 0;
  if (seed || createdAt) {
    return `ttc.home.v2.${seed}_${createdAt}`;
  }
  const uid = V?.state?.meta?.ownerUid || 'local';
  return `ttc.home.v2.${String(uid).slice(0, 48)}`;
}

export function loadHomeState(): HomeState {
  const V = getGameV();
  const curDay = Math.max(1, Math.floor(Number(V?.state?.day) || 1));
  const metaHome = V?.state?.meta?.home;
  let lsHome: any = null;
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (raw) lsHome = JSON.parse(raw);
  } catch {}
  if (metaHome && lsHome) {
    const mTs = Number(metaHome.updatedAt) || 0;
    const lTs = Number(lsHome.updatedAt) || 0;
    return sanitizeHomeState(mTs >= lTs ? metaHome : lsHome, curDay);
  }
  if (metaHome) return sanitizeHomeState(metaHome, curDay);
  if (lsHome) return sanitizeHomeState(lsHome, curDay);
  return createDefaultHomeState(curDay);
}

export function saveHomeState(next: HomeState): void {
  const V = getGameV();
  const curDay = Math.max(1, Math.floor(Number(V?.state?.day) || 1));
  const clean = sanitizeHomeState({ ...next, updatedAt: Date.now() }, curDay);
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(clean));
  } catch {}
  try {
    if (V?.state) {
      if (!V.state.meta) V.state.meta = {};
      V.state.meta.home = clean;
      V.changed?.(true);
      try {
        V.save?.();
      } catch {}
      V.emit?.();
    }
  } catch {}
}

export function computeHomeMetrics(_st: HomeState, _curDay: number) {
  return {
    comfort: 0,
    tierIdx: 0,
    uniqueOwnedCount: 0,
    restMoney: 0,
    restRep: 0,
    pendingFund: 0,
  };
}

// ============================================================================
// CẦU NỐI HỆ THỐNG KHU ĐẤT & NHÀ 100 CẤP (TIỆM BÁN TRÁI CÂY SÀI GÒN)
// ============================================================================

const LOT_W_LOGICAL = 220;
const LOT_H_LOGICAL = 143; // exact 20:13 aspect ratio of 640x416 Lot.art() (+37.5% linear)
const LOT_Y_TOP = 0; // keeps roof unclipped even when oy=0; house base (~111) aligns with staffFeet(112), fence(143) stays above slotY(147)/curb(160)

let cameraOnLot = false;
let engineLoaded = false;
let lastObservedDay = -1;
let lastSyncedShopIdentity = '';
let homeRev = 1;
let decorLbSyncTimer: ReturnType<typeof setTimeout> | null = null;
let allowDailyHouseTickGrant = false;
let dailyHouseGrantUsedDay = -1;
let dailyCatsGrantUsedDay = -1;
let allowHouseRewardGrant = false;
let allowHouseRewardMaxAmount = 0;
let inHouseGrantPostMessage = false;
const stateListeners = new Set<() => void>();
const modalListeners = new Set<(open: boolean) => void>();

function getServerNowMs(): number {
  try {
    const sn = Number(window.__TTC_CLOUD?.getServerNow?.());
    if (Number.isFinite(sn) && sn > 1700000000000) return sn;
  } catch {}
  return Date.now();
}

function vnDayString(ms = getServerNowMs()): string {
  return new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function getShopIdentityKey(): string {
  const V = getGameV();
  if (!V?.state) return '';
  const uid = String(V.state.meta?.ownerUid || '').trim();
  const seed = Number(V.state.seed) || 0;
  const createdAt = Number(V.state.meta?.createdAt) || 0;
  return `${uid || 'guest'}_${seed}_${createdAt}`;
}

function clearNetcoLocalStorageKeys(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith('netco-lot-v2') ||
          k.startsWith('netco-lot-life-v1') ||
          k.startsWith('netco-house-lab-v3') ||
          k.startsWith('netco-guild-lab') ||
          k === 'netco-ls-guide-v1' ||
          k === 'ttc.netco.home.v2.local' ||
          k === 'ttc_util_more_hint_seen_v1' ||
          k === 'ttc_lot_swipe_hint_seen_v1')
      ) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      try {
        localStorage.removeItem(k);
      } catch {}
    }
  } catch {}
}

let pendingHomeSaveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingHomeSaveDirty = false;

function isHouseFrameActive(): boolean {
  try {
    const el = document.getElementById('house-frame');
    return !!(el && !el.hidden && el.style.display !== 'none');
  } catch {
    return false;
  }
}

function isOwnHouseFrameActive(): boolean {
  try {
    const el = document.getElementById('house-frame');
    return !!(el && !el.hidden && el.style.display !== 'none' && el.dataset.view !== '1');
  } catch {
    return false;
  }
}

function guardNetcoHomeGrant(): void {
  const nh = window.NetcoHome;
  if (!nh || typeof nh.grant !== 'function' || (nh.grant as any).__ttcGuarded) return;
  const origGrant = nh.grant;
  const guardedGrant = function (
    this: any,
    decor: any,
    amount: any,
    all: any,
    key: any,
    cb: any,
  ) {
    if (!isOwnHouseFrameActive()) {
      reportClientTamperSignal(
        'LOCAL_SAVE_TAMPER',
        'Nhận thưởng Nhà trái phép qua Console',
      );
      return { granted: 0, why: 'Chỉ có thể nhận thưởng khi ở trong nhà của bạn' };
    }
    const verdict = validateHouseGrantRequest({
      decor,
      amount,
      all,
      key,
      cb,
      houseProgress: window.HouseProgress,
      checkLiveDone: !inHouseGrantPostMessage,
    });
    if (!verdict.ok) {
      if (verdict.tamperReason) {
        reportClientTamperSignal('LOCAL_SAVE_TAMPER', verdict.tamperReason);
      }
      return { granted: 0, why: verdict.why || 'Số Fruit thưởng không hợp lệ' };
    }
    if (verdict.alreadyClaimed) {
      return { granted: 0, dup: true, cap: 500 };
    }
    allowHouseRewardGrant = true;
    allowHouseRewardMaxAmount = verdict.maxBagGive;
    try {
      return origGrant.apply(this, arguments as any);
    } finally {
      allowHouseRewardGrant = false;
      allowHouseRewardMaxAmount = 0;
    }
  };
  (guardedGrant as any).__ttcGuarded = true;
  nh.grant = guardedGrant;
}

function flushPendingHomeSave(emitUI = false): void {
  if (pendingHomeSaveTimer) {
    clearTimeout(pendingHomeSaveTimer);
    pendingHomeSaveTimer = null;
  }
  if (!pendingHomeSaveDirty) {
    if (emitUI) {
      try {
        getGameV()?.emit?.();
      } catch {}
    }
    return;
  }
  pendingHomeSaveDirty = false;
  const V = getGameV();
  if (!V?.state) return;
  const mh = ensureMetaHomeContainer();
  mh.updatedAt = Date.now();
  syncNetcoLocalKeysFromMeta(mh);
  try {
    if (!V.state.meta) V.state.meta = {};
    V.state.meta.home = mh;
    V.changed?.(true);
    try {
      V.save?.();
    } catch {}
    if (emitUI || !isHouseFrameActive()) {
      V.emit?.();
    }
  } catch {}
}

function closeHouseOnly(): void {
  try {
    flushPendingHomeSave(false);
    try {
      (window as any).LotDoor?.forceReset?.();
    } catch {}
    if (typeof (window as any).Lot?.closeHouse === 'function') {
      try {
        (window as any).Lot.closeHouse(false);
      } catch {}
    } else {
      document.querySelectorAll('#house-frame').forEach((el) => {
        if (el instanceof HTMLElement) {
          el.hidden = true;
          el.style.display = 'none';
        }
      });
    }
    const veil = document.getElementById('house-veil');
    if (veil) veil.remove();
    window.ScenePause?.release?.('house');
    if (typeof window !== 'undefined') {
      try {
        if (!window.NetcoTemple?.isOpen?.()) {
          window.__TTC_TEMPLE_BRIDGE?.setTemplePause?.(false);
        }
        (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.();
      } catch {}
    }
  } catch {}
}

function closeAllHouseModals(discardPending = false): void {
  try {
    if (discardPending) {
      if (pendingHomeSaveTimer) {
        clearTimeout(pendingHomeSaveTimer);
        pendingHomeSaveTimer = null;
      }
      pendingHomeSaveDirty = false;
    } else {
      flushPendingHomeSave(false);
    }
    try {
      (window as any).LotDoor?.forceReset?.();
    } catch {}
    try {
      if (typeof (window as any).Lot?.close === 'function') {
        (window as any).Lot.close();
      }
    } catch {}
    const panel = document.getElementById('lot-panel');
    if (panel) panel.remove();
    const photo = document.getElementById('lot-photo');
    if (photo) photo.remove();
    try {
      if (typeof (window as any).Lot?.closeHouse === 'function') {
        (window as any).Lot.closeHouse(true);
      }
    } catch {}
    document.querySelectorAll('#house-frame').forEach((el) => el.remove());
    const veil = document.getElementById('house-veil');
    if (veil) veil.remove();
    document.querySelectorAll('.netco-hp-wrap').forEach((el) => el.remove());
    window.ScenePause?.release?.('house');
    if (typeof window !== 'undefined') {
      try {
        if (!window.NetcoTemple?.isOpen?.()) {
          window.__TTC_TEMPLE_BRIDGE?.setTemplePause?.(false);
        }
        (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.();
      } catch {}
    }
  } catch {}
}

function syncNetcoLocalKeysFromMeta(mh: any): void {
  try {
    // Always remove bare legacy keys so they can never leak between accounts
    localStorage.removeItem('netco-lot-v2');
    localStorage.removeItem('netco-lot-v2:owner');
    localStorage.removeItem('netco-house-lab-v3');
    localStorage.removeItem('netco-house-lab-v3:owner');

    const lotKey = typeof window.NetcoAcctKey === 'function' ? window.NetcoAcctKey('netco-lot-v2') : 'netco-lot-v2';
    const decorKey = typeof window.NetcoAcctKey === 'function' ? window.NetcoAcctKey('netco-house-lab-v3') : 'netco-house-lab-v3';

    if (mh && mh.homeLot) {
      localStorage.setItem(lotKey, JSON.stringify(mh.homeLot));
    } else {
      localStorage.removeItem(lotKey);
    }

    if (mh && mh.homeDecor) {
      localStorage.setItem(decorKey, JSON.stringify(mh.homeDecor));
    } else {
      localStorage.removeItem(decorKey);
    }
  } catch {}
}

function ensureMetaHomeContainer(): any {
  const V = getGameV();
  const idKey = getShopIdentityKey();

  if (V?.state && idKey) {
    if (!V.state.meta) V.state.meta = {};
    if (!V.state.meta.home || typeof V.state.meta.home !== 'object') {
      // V.state.meta.home is the sole source of truth per save/account (never import another account's localStorage)
      V.state.meta.home = { bag: { coupon: 150 } };
    }
    const mh = V.state.meta.home;
    if (!mh.bag || typeof mh.bag !== 'object') {
      mh.bag = { coupon: 150 };
    } else if (typeof mh.bag.coupon !== 'number') {
      mh.bag.coupon = 150;
    }

    // Whenever active shop/account changes, strictly reset cached UI/engine state and sync localStorage from V.state.meta.home only
    if (lastSyncedShopIdentity !== idKey) {
      const hadPrev = !!lastSyncedShopIdentity;
      lastSyncedShopIdentity = idKey;
      lastObservedDay = -1;
      if (hadPrev) {
        closeAllHouseModals(true);
      }
      clearNetcoLocalStorageKeys();
      syncNetcoLocalKeysFromMeta(mh);
      try {
        window.Lot?.refresh?.();
        window.HousePerks?.refresh?.();
      } catch {}
    }
    return mh;
  }

  // Logged out or no active shop loaded yet: never touch or read any account's localStorage
  if (lastSyncedShopIdentity !== '') {
    lastSyncedShopIdentity = '';
    lastObservedDay = -1;
    closeAllHouseModals(true);
    clearNetcoLocalStorageKeys();
  }
  return { bag: { coupon: 150 } };
}

function persistMetaHomeContainer(triggerGameSave = true, debounceDisk = false): void {
  const V = getGameV();
  if (!V?.state) return;
  const mh = ensureMetaHomeContainer();
  mh.updatedAt = Date.now();
  if (!V.state.meta) V.state.meta = {};
  V.state.meta.home = mh;

  if (debounceDisk && isHouseFrameActive()) {
    pendingHomeSaveDirty = true;
    if (pendingHomeSaveTimer) clearTimeout(pendingHomeSaveTimer);
    pendingHomeSaveTimer = setTimeout(() => {
      flushPendingHomeSave(false);
    }, 450);
  } else {
    pendingHomeSaveDirty = false;
    if (pendingHomeSaveTimer) {
      clearTimeout(pendingHomeSaveTimer);
      pendingHomeSaveTimer = null;
    }
    syncNetcoLocalKeysFromMeta(mh);
    if (triggerGameSave) {
      try {
        V.changed?.(true);
        try {
          V.save?.();
        } catch {}
        if (!isHouseFrameActive()) {
          V.emit?.();
        }
      } catch {}
    }
  }

  homeRev++;
  if (!isHouseFrameActive()) {
    stateListeners.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
    updateFloatingCameraButton();
  }

  if (triggerGameSave) {
    if (decorLbSyncTimer) clearTimeout(decorLbSyncTimer);
    decorLbSyncTimer = setTimeout(() => {
      decorLbSyncTimer = null;
      try {
        window.__TTC_CLOUD?.syncDecorLeaderboard?.(false);
      } catch {}
    }, 3000);
  }
}

function showHouseToast(msg: string, type = 'info'): void {
  if (!msg) return;
  try {
    let banner = document.getElementById('ttc-netco-toast');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'ttc-netco-toast';
      document.body.appendChild(banner);
    }
    banner.className = `ttc-netco-toast ${type || 'info'} show`;
    banner.textContent = String(msg);
    const prevTimer = (banner as any).__timer;
    if (prevTimer) clearTimeout(prevTimer);
    (banner as any).__timer = setTimeout(() => {
      banner?.classList.remove('show');
    }, 3200);
  } catch {}
}

function openBookDialog(html: string): { m: HTMLElement; close: () => void } {
  const existing = document.querySelector('.netco-hp-wrap');
  if (existing) existing.remove();
  const wrap = document.createElement('div');
  wrap.className = 'netco-hp-wrap';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  const modal = document.createElement('div');
  modal.className = 'netco-hp-modal';
  modal.innerHTML = html;
  wrap.appendChild(modal);
  const close = () => {
    wrap.remove();
  };
  wrap.addEventListener('click', (ev) => {
    if (ev.target === wrap) close();
  });
  document.body.appendChild(wrap);
  return { m: modal, close };
}

function injectHouseLotStyles(): void {
  if (document.getElementById('ttc-netco-lot-styles')) return;
  const st = document.createElement('style');
  st.id = 'ttc-netco-lot-styles';
  st.textContent = `
    :root {
      --ink: #2a1c1c;
      --ink-2: #5a4a3a;
      --muted: #7a6a5a;
      --paper: #fff8ea;
      --paper-2: #fdefd2;
      --card: #ffffff;
      --line: #e6d5b0;
      --bar: #271f30;
      --bar-2: #3b2e48;
      --bar-text: #f4eefc;
      --bar-muted: #c9b6e4;
      --green: #43a047;
      --green-d: #2e7d32;
      --orange: #ff8f1f;
      --red: #e53935;
      --blue: #1e88e5;
      --yellow: #ffcf33;
      --font: "Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", sans-serif;
      --display: "Baloo 2", "Be Vietnam Pro", system-ui, sans-serif;
      --top-h: 58px;
      --dock-h: 82px;
    }
    @media (max-width: 720px) {
      #lot-panel {
        left: 8px !important;
        right: 8px !important;
        top: auto !important;
        bottom: calc(68px + env(safe-area-inset-bottom, 0px)) !important;
        width: auto !important;
        max-height: min(60dvh, calc(100dvh - 150px)) !important;
      }
    }
    @media (min-width: 721px) {
      #lot-panel {
        top: 66px !important;
        right: 12px !important;
        width: 374px !important;
        max-height: calc(100dvh - 148px) !important;
      }
    }
    #lot-panel {
      z-index: 420 !important;
      font-family: var(--font);
    }
    #lot-panel *, .netco-hp-wrap *, #lot-photo * {
      box-sizing: border-box;
    }
    #lot-panel .btn, .netco-hp-wrap .btn, #lot-photo .btn {
      position: relative;
      display: inline-flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;
      gap: 6px;
      --edge: #2f8034;
      --lip: #276b2c;
      border: 2px solid var(--ink);
      border-radius: 12px;
      box-shadow: 0 3px 0 var(--ink), inset 0 1px rgba(255,255,255,.35);
      padding: 7px 12px;
      font-family: var(--display);
      font-weight: 800;
      font-size: 14px;
      line-height: 1.15;
      color: #fff;
      text-shadow: 0 1px 0 rgba(0,0,0,.28);
      background: var(--green);
      cursor: pointer;
      transition: transform .06s, box-shadow .06s, filter .15s;
    }
    #lot-panel .btn:hover, .netco-hp-wrap .btn:hover, #lot-photo .btn:hover {
      filter: brightness(1.06);
    }
    #lot-panel .btn:active, .netco-hp-wrap .btn:active, #lot-photo .btn:active {
      transform: translateY(2px);
      box-shadow: 0 1px 0 var(--ink);
    }
    #lot-panel .btn:disabled, .netco-hp-wrap .btn:disabled, #lot-photo .btn:disabled {
      filter: grayscale(.8) brightness(.92);
      cursor: not-allowed;
      opacity: 0.72;
    }
    #lot-panel .btn-green, .netco-hp-wrap .btn-green, #lot-photo .btn-green {
      background: linear-gradient(#5cc261, #3d9a42);
    }
    #lot-panel .btn-blue, .netco-hp-wrap .btn-blue, #lot-photo .btn-blue {
      background: linear-gradient(#52a8f2, #2278d2);
    }
    #lot-panel .btn-orange, .netco-hp-wrap .btn-orange, #lot-photo .btn-orange {
      background: linear-gradient(#ffa53d, #f07b12);
    }
    #lot-panel .btn-yellow, .netco-hp-wrap .btn-yellow, #lot-photo .btn-yellow {
      background: linear-gradient(#ffe066, #ffbf1a);
      color: var(--ink);
      text-shadow: none;
    }
    #lot-panel .btn-gray, .netco-hp-wrap .btn-gray, #lot-photo .btn-gray {
      background: linear-gradient(#a8a8b3, #7c7c88);
    }
    #lot-panel .btn.big {
      width: 100%;
      font-size: 16px;
      padding: 9px 12px;
      margin-top: 2px;
    }
    #lot-panel .btn.small {
      font-size: 12.5px;
      padding: 4px 10px;
    }
    #house-frame {
      z-index: 950 !important;
    }
    #house-veil {
      z-index: 960 !important;
    }
    .netco-hp-wrap {
      position: fixed;
      inset: 0;
      z-index: 980;
      background: rgba(20, 12, 24, 0.62);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 14px;
      font-family: var(--font);
    }
    .netco-hp-modal {
      width: min(480px, 100%);
      background: var(--paper);
      color: var(--ink);
      border: 3px solid var(--ink);
      border-radius: 16px;
      box-shadow: 0 6px 0 var(--ink), 0 14px 36px rgba(0,0,0,.45);
      padding: 14px;
    }
    .netco-hp-modal h2 {
      margin: 0 0 8px;
      font-family: var(--display);
      font-size: 20px;
      font-weight: 800;
      text-align: center;
    }
    .netco-hp-modal .hub-tabs {
      display: flex;
      gap: 6px;
      margin-bottom: 10px;
    }
    .netco-hp-modal .hub-tab {
      flex: 1;
      padding: 6px 8px;
      background: var(--paper-2);
      border: 2px solid var(--ink);
      border-radius: 10px;
      font-family: var(--display);
      font-weight: 800;
      font-size: 13px;
      cursor: pointer;
    }
    .netco-hp-modal .hub-tab.on {
      background: var(--yellow);
    }
    .netco-hp-modal .btn-row {
      display: flex;
      justify-content: center;
      margin-top: 12px;
    }
    .ttc-netco-toast {
      position: fixed;
      left: 50%;
      top: 16px;
      transform: translate(-50%, -18px);
      z-index: 1100;
      background: #2b1740;
      color: #fff3dc;
      border: 2.5px solid #12081e;
      border-radius: 12px;
      box-shadow: 0 4px 0 #12081e, 0 8px 20px rgba(0,0,0,.35);
      padding: 7px 14px;
      font-family: var(--display);
      font-weight: 800;
      font-size: 13.5px;
      pointer-events: none;
      opacity: 0;
      transition: opacity .18s ease, transform .18s ease;
      max-width: 92vw;
      text-align: center;
    }
    .ttc-netco-toast.show {
      opacity: 1;
      transform: translate(-50%, 0);
    }
    .ttc-netco-toast.good {
      background: #2e7d32;
      color: #fff;
    }
    .ttc-netco-toast.warn {
      background: #c7600a;
      color: #fff;
    }
    .hud-chip.hud-fruit {
      background: linear-gradient(180deg, #fff4f6 0%, #ffdbe2 100%);
      flex-direction: column;
      flex: none;
      justify-content: center;
      align-items: center;
      gap: 2px;
      padding: 2px 6px 3px;
      min-width: 44px;
    }
    .hud-fruit-top {
      font-family: var(--font-sign, "Baloo 2", sans-serif);
      color: #c82438;
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 2px;
      font-size: 10.5px;
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: 0.2px;
    }
    .hud-fruit-val {
      font-family: var(--font-lcd, monospace);
      color: #2a1c1c;
      background: #fffdf8;
      border: 1.5px solid #2a1c1c;
      border-radius: 4px;
      padding: 0 5px;
      font-size: 15px;
      font-weight: 700;
      line-height: 15px;
      min-width: 30px;
      text-align: center;
    }
    #ttc-lot-swipe-hint {
      position: absolute;
      top: 10px;
      left: 10px;
      z-index: 38;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      max-width: min(252px, calc(100% - 76px));
      padding: 6px 7px 6px 7px;
      background: linear-gradient(180deg, #fffdf6 0%, #fcebd0 100%);
      color: #2b1d16;
      border: 2.5px solid #2b1d16;
      border-radius: 12px;
      box-shadow: 0 3px 0 #2b1d16, 0 6px 14px rgba(43, 29, 22, 0.24);
      font-family: var(--font);
      cursor: pointer;
      pointer-events: auto;
      touch-action: manipulation;
      user-select: none;
      -webkit-user-select: none;
      opacity: 0;
      transform: translateY(-6px);
      transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
    }
    #ttc-lot-swipe-hint.show {
      opacity: 1;
      transform: translateY(0);
    }
    #ttc-lot-swipe-hint:active {
      transform: translateY(2px);
      box-shadow: 0 1px 0 #2b1d16;
    }
    #ttc-lot-swipe-hint:focus-visible,
    #ttc-lot-swipe-hint .ttc-lsh-close:focus-visible {
      outline: 2.5px solid #ff8f1f;
      outline-offset: 2px;
    }
    #ttc-lot-swipe-hint .ttc-lsh-ico {
      flex: none;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 2px solid #2b1d16;
      background: linear-gradient(180deg, #ffe57a 0%, #f5b62c 100%);
      box-shadow: inset 0 1px rgba(255, 255, 255, 0.65);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #ttc-lot-swipe-hint .ttc-lsh-body {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    #ttc-lot-swipe-hint .ttc-lsh-title {
      font-family: var(--display);
      font-weight: 800;
      font-size: 12.5px;
      line-height: 1.15;
      color: #2b1d16;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #ttc-lot-swipe-hint .ttc-lsh-sub {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 700;
      line-height: 1.2;
      color: #8c4a12;
      white-space: nowrap;
    }
    #ttc-lot-swipe-hint .ttc-lsh-arrow {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #d9412f;
      animation: ttc-lsh-glide 1.35s ease-in-out infinite;
    }
    @keyframes ttc-lsh-glide {
      0%, 100% { transform: translateX(-2px); opacity: 0.72; }
      55% { transform: translateX(4px); opacity: 1; }
    }
    #ttc-lot-swipe-hint .ttc-lsh-close {
      position: relative;
      flex: none;
      width: 22px;
      height: 22px;
      margin-left: 1px;
      padding: 0;
      border: 1.5px solid #2b1d16;
      border-radius: 7px;
      background: #fff4df;
      color: #5a3c26;
      font-family: var(--display);
      font-weight: 800;
      font-size: 13px;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    #ttc-lot-swipe-hint .ttc-lsh-close::before {
      content: "";
      position: absolute;
      inset: -8px;
    }
    #ttc-lot-swipe-hint .ttc-lsh-close:hover {
      background: #ffe0a8;
      color: #2b1d16;
    }
    @media (max-width: 400px) {
      #ttc-lot-swipe-hint {
        top: 8px;
        left: 8px;
        gap: 6px;
        padding: 5px 6px;
        max-width: min(232px, calc(100% - 72px));
      }
      #ttc-lot-swipe-hint .ttc-lsh-ico {
        width: 28px;
        height: 28px;
      }
      #ttc-lot-swipe-hint .ttc-lsh-title {
        font-size: 12px;
      }
      #ttc-lot-swipe-hint .ttc-lsh-sub {
        font-size: 10.5px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      #ttc-lot-swipe-hint .ttc-lsh-arrow {
        animation: none;
      }
    }
  `;
  document.head.appendChild(st);
}

const COIN_SVG_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 15" width="18" height="15" style="vertical-align:-2px;image-rendering:pixelated" shape-rendering="crispEdges" aria-hidden="true"><rect x="14" y="0" width="1" height="1" fill="#2a1c1c"/><rect x="13" y="1" width="1" height="1" fill="#2a1c1c"/><rect x="14" y="1" width="1" height="1" fill="#fff0a0"/><rect x="15" y="1" width="1" height="1" fill="#2a1c1c"/><rect x="12" y="2" width="1" height="1" fill="#2a1c1c"/><rect x="13" y="2" width="1" height="1" fill="#fff0a0"/><rect x="14" y="2" width="1" height="1" fill="#b8841e"/><rect x="15" y="2" width="1" height="1" fill="#f7c948"/><rect x="16" y="2" width="1" height="1" fill="#2a1c1c"/><rect x="3" y="3" width="9" height="1" fill="#2a1c1c"/><rect x="12" y="3" width="2" height="1" fill="#fff0a0"/><rect x="14" y="3" width="1" height="1" fill="#b8841e"/><rect x="15" y="3" width="2" height="1" fill="#f7c948"/><rect x="17" y="3" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="4" width="1" height="1" fill="#2a1c1c"/><rect x="3" y="4" width="3" height="1" fill="#b4ecbe"/><rect x="6" y="4" width="1" height="1" fill="#e0302a"/><rect x="7" y="4" width="1" height="1" fill="#b8241e"/><rect x="8" y="4" width="1" height="1" fill="#b4ecbe"/><rect x="9" y="4" width="1" height="1" fill="#e8f8ea"/><rect x="10" y="4" width="2" height="1" fill="#b4ecbe"/><rect x="12" y="4" width="1" height="1" fill="#fff0a0"/><rect x="13" y="4" width="2" height="1" fill="#b8841e"/><rect x="15" y="4" width="2" height="1" fill="#f7c948"/><rect x="17" y="4" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="5" width="1" height="1" fill="#2a1c1c"/><rect x="3" y="5" width="3" height="1" fill="#7ccf8a"/><rect x="6" y="5" width="1" height="1" fill="#e0302a"/><rect x="7" y="5" width="1" height="1" fill="#b8241e"/><rect x="8" y="5" width="3" height="1" fill="#e8f8ea"/><rect x="11" y="5" width="2" height="1" fill="#7ccf8a"/><rect x="13" y="5" width="3" height="1" fill="#f7c948"/><rect x="16" y="5" width="1" height="1" fill="#2a1c1c"/><rect x="1" y="6" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="6" width="1" height="1" fill="#7ccf8a"/><rect x="3" y="6" width="3" height="1" fill="#3a7a4a"/><rect x="6" y="6" width="1" height="1" fill="#e0302a"/><rect x="7" y="6" width="1" height="1" fill="#b8241e"/><rect x="8" y="6" width="3" height="1" fill="#e8f8ea"/><rect x="11" y="6" width="5" height="1" fill="#3a7a4a"/><rect x="16" y="6" width="1" height="1" fill="#2a1c1c"/><rect x="1" y="7" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="7" width="4" height="1" fill="#4a9a5a"/><rect x="6" y="7" width="1" height="1" fill="#e0302a"/><rect x="7" y="7" width="1" height="1" fill="#b8241e"/><rect x="8" y="7" width="7" height="1" fill="#4a9a5a"/><rect x="15" y="7" width="1" height="1" fill="#2a1c1c"/><rect x="1" y="8" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="8" width="4" height="1" fill="#3a7a4a"/><rect x="6" y="8" width="1" height="1" fill="#e0302a"/><rect x="7" y="8" width="1" height="1" fill="#b8241e"/><rect x="8" y="8" width="7" height="1" fill="#3a7a4a"/><rect x="15" y="8" width="1" height="1" fill="#7ccf8a"/><rect x="16" y="8" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="9" width="1" height="1" fill="#2a1c1c"/><rect x="3" y="9" width="3" height="1" fill="#4a9a5a"/><rect x="6" y="9" width="1" height="1" fill="#e0302a"/><rect x="7" y="9" width="1" height="1" fill="#b8241e"/><rect x="8" y="9" width="8" height="1" fill="#4a9a5a"/><rect x="16" y="9" width="1" height="1" fill="#2a1c1c"/><rect x="1" y="10" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="10" width="1" height="1" fill="#7ccf8a"/><rect x="3" y="10" width="3" height="1" fill="#3a7a4a"/><rect x="6" y="10" width="1" height="1" fill="#e0302a"/><rect x="7" y="10" width="1" height="1" fill="#b8241e"/><rect x="8" y="10" width="8" height="1" fill="#3a7a4a"/><rect x="16" y="10" width="1" height="1" fill="#2a1c1c"/><rect x="1" y="11" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="11" width="4" height="1" fill="#4a9a5a"/><rect x="6" y="11" width="1" height="1" fill="#e0302a"/><rect x="7" y="11" width="1" height="1" fill="#b8241e"/><rect x="8" y="11" width="7" height="1" fill="#4a9a5a"/><rect x="15" y="11" width="1" height="1" fill="#2a1c1c"/><rect x="1" y="12" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="12" width="4" height="1" fill="#3a7a4a"/><rect x="6" y="12" width="1" height="1" fill="#e0302a"/><rect x="7" y="12" width="1" height="1" fill="#b8241e"/><rect x="8" y="12" width="7" height="1" fill="#3a7a4a"/><rect x="15" y="12" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="13" width="4" height="1" fill="#2a1c1c"/><rect x="6" y="13" width="1" height="1" fill="#e0302a"/><rect x="7" y="13" width="1" height="1" fill="#b8241e"/><rect x="8" y="13" width="7" height="1" fill="#2a1c1c"/><rect x="6" y="14" width="2" height="1" fill="#2a1c1c"/></svg>`;

const LOT_HINT_HOUSE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="18" height="18" style="image-rendering:pixelated;display:block" shape-rendering="crispEdges" aria-hidden="true"><rect x="7" y="1" width="2" height="1" fill="#2b1d16"/><rect x="5" y="2" width="2" height="1" fill="#2b1d16"/><rect x="7" y="2" width="2" height="1" fill="#e04b36"/><rect x="9" y="2" width="2" height="1" fill="#2b1d16"/><rect x="3" y="3" width="2" height="1" fill="#2b1d16"/><rect x="5" y="3" width="6" height="1" fill="#e04b36"/><rect x="11" y="3" width="2" height="1" fill="#2b1d16"/><rect x="2" y="4" width="1" height="1" fill="#2b1d16"/><rect x="3" y="4" width="10" height="1" fill="#c73524"/><rect x="13" y="4" width="1" height="1" fill="#2b1d16"/><rect x="1" y="5" width="1" height="1" fill="#2b1d16"/><rect x="2" y="5" width="12" height="1" fill="#e04b36"/><rect x="14" y="5" width="1" height="1" fill="#2b1d16"/><rect x="2" y="6" width="12" height="1" fill="#2b1d16"/><rect x="3" y="7" width="1" height="6" fill="#2b1d16"/><rect x="12" y="7" width="1" height="6" fill="#2b1d16"/><rect x="4" y="7" width="8" height="6" fill="#fff6df"/><rect x="5" y="8" width="2" height="2" fill="#63b8e8"/><rect x="5" y="8" width="1" height="1" fill="#c7ecff"/><rect x="9" y="9" width="2" height="4" fill="#9c5a2b"/><rect x="10" y="11" width="1" height="1" fill="#ffd44d"/><rect x="1" y="13" width="14" height="1" fill="#4aa148"/><rect x="2" y="14" width="12" height="1" fill="#2b1d16"/></svg>`;

const LOT_SWIPE_HINT_STORAGE_KEY = 'ttc_lot_swipe_hint_seen_v1';
let lotSwipeHintTimer: ReturnType<typeof setTimeout> | null = null;
let lotSwipeHintDismissed = false;

function hasSeenLotSwipeHint(): boolean {
  if (lotSwipeHintDismissed) return true;
  try {
    if (localStorage.getItem(LOT_SWIPE_HINT_STORAGE_KEY) === '1') {
      lotSwipeHintDismissed = true;
      return true;
    }
  } catch {}
  try {
    const mh = getGameV()?.state?.meta?.home;
    const lot = window.Lot?.state?.() || mh?.homeLot;
    if (lot && (lot.owned || lot.built)) {
      lotSwipeHintDismissed = true;
      return true;
    }
  } catch {}
  return false;
}

function hideLotSwipeHintDom(immediate = false): void {
  if (lotSwipeHintTimer) {
    clearTimeout(lotSwipeHintTimer);
    lotSwipeHintTimer = null;
  }
  if (typeof document === 'undefined') return;
  const el = document.getElementById('ttc-lot-swipe-hint');
  if (!el) return;
  if (immediate) {
    el.remove();
    return;
  }
  el.classList.remove('show');
  setTimeout(() => {
    if (!el.classList.contains('show')) {
      el.remove();
    }
  }, 240);
}

function markLotSwipeHintSeen(): void {
  lotSwipeHintDismissed = true;
  try {
    localStorage.setItem(LOT_SWIPE_HINT_STORAGE_KEY, '1');
  } catch {}
  hideLotSwipeHintDom(false);
}

function maybeShowLotSwipeHint(canvas: HTMLCanvasElement | null): void {
  // Replaced by targeted spotlight guides (guide_lot_intro / guide_lot_build_ready / guide_house_tan_gia / guide_house_enter)
  void canvas;
  hideLotSwipeHintDom(true);
}


function updateFloatingCameraButton(): void {
  // No floating DOM buttons — camera pans directly by dragging shop-canvas or tapping the visible House Lot beside the shop
}

function setupKShim(): void {
  if (typeof window === 'undefined') return;
  injectHouseLotStyles();

  const liveG: any = {};
  Object.defineProperties(liveG, {
    money: {
      get() {
        const V = getGameV();
        return Math.max(0, Math.round(Number(V?.state?.money) || 0));
      },
      set(val: number) {
        const V = getGameV();
        if (V?.state) {
          const curMoney = Math.max(0, Math.round(Number(V.state.money) || 0));
          const nextMoney = Math.max(0, Math.round(Number(val) || 0));
          if (nextMoney > curMoney) {
            reportClientTamperSignal(
              'LOCAL_SAVE_TAMPER',
              `Sửa tiền qua Console (${curMoney.toLocaleString('vi-VN')} → ${nextMoney.toLocaleString('vi-VN')}đ)`,
            );
            return;
          }
          V.state.money = nextMoney;
          if (V.state.meta) {
            V.state.meta.peakMoney = Math.max(Number(V.state.meta.peakMoney) || 0, V.state.money);
          }
          V.changed?.(true);
          try {
            V.save?.();
          } catch {}
          V.emit?.();
        }
      },
      enumerable: true,
    },
    fame: {
      get() {
        const V = getGameV();
        return Math.max(0, Math.round(Number(V?.state?.reputation) || 0));
      },
      set(val: number) {
        const V = getGameV();
        if (V?.state) {
          V.state.reputation = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
          V.changed?.(true);
        }
      },
      enumerable: true,
    },
    day: {
      get() {
        const V = getGameV();
        return Math.max(1, Math.floor(Number(V?.state?.day) || 1));
      },
      enumerable: true,
    },
    time: {
      get() {
        const V = getGameV();
        return Number(V?.state?.shop?.clockMin) || 480;
      },
      enumerable: true,
    },
    phase: {
      get() {
        const V = getGameV();
        if (!V?.state) return 'prep';
        if (V.state.shop?.closed) return 'report';
        return V.state.shop?.opened ? 'open' : 'prep';
      },
      enumerable: true,
    },
    customers: {
      get() {
        const V = getGameV();
        const list = V?.state?.shop?.customers ?? V?.state?.customers;
        return Array.isArray(list) ? list : [];
      },
      enumerable: true,
    },
    pcs: {
      get() {
        const V = getGameV();
        const eq = V?.state?.equipment;
        if (!eq || typeof eq !== 'object') return [];
        return Object.values(eq).filter((item: any) => item && item.owned && item.broken);
      },
      enumerable: true,
    },
    powerOff: {
      get() {
        return 0;
      },
      enumerable: true,
    },
    today: {
      get() {
        const V = getGameV();
        const rev = Number(V?.state?.shop?.stats?.revenue ?? V?.state?.today?.revenue) || 0;
        return { rev: { shop: rev } };
      },
      enumerable: true,
    },
    progression: {
      get() {
        const V = getGameV();
        return { level: Math.max(1, Math.floor(Number(V?.state?.level) || 1)) };
      },
      enumerable: true,
    },
    shopName: {
      get() {
        const V = getGameV();
        return V?.state?.meta?.shopName || 'Tiệm Trái Cây';
      },
      enumerable: true,
    },
    playerName: {
      get() {
        const V = getGameV();
        return V?.state?.meta?.shopName || 'Chủ Tiệm';
      },
      enumerable: true,
    },
    homeLot: {
      get() {
        return ensureMetaHomeContainer().homeLot || null;
      },
      set(val: any) {
        const mh = ensureMetaHomeContainer();
        mh.homeLot = val;
        persistMetaHomeContainer(true);
      },
      enumerable: true,
    },
    homeDecor: {
      get() {
        return ensureMetaHomeContainer().homeDecor || null;
      },
      set(val: any) {
        const mh = ensureMetaHomeContainer();
        mh.homeDecor = val;
        persistMetaHomeContainer(true, true);
      },
      enumerable: true,
    },
    guildLab: {
      get() {
        return ensureMetaHomeContainer().guildLab || null;
      },
      set(val: any) {
        const mh = ensureMetaHomeContainer();
        mh.guildLab = val;
        persistMetaHomeContainer(false);
      },
      enumerable: true,
    },
    bag: {
      get() {
        const rawBag = ensureMetaHomeContainer().bag;
        if (!rawBag || typeof rawBag !== 'object') return rawBag;
        return new Proxy(rawBag, {
          set(target, prop, value) {
            if (prop === 'coupon' || prop === 'fruit') {
              const cur = Math.max(0, Math.floor(Number(target.coupon) || 0));
              const next = Math.max(0, Math.floor(Number(value) || 0));
              if (next > cur) {
                reportClientTamperSignal(
                  'LOCAL_SAVE_TAMPER',
                  `Sửa Vé Fruit qua Console (${cur.toLocaleString('vi-VN')} → ${next.toLocaleString('vi-VN')} Fruit)`,
                );
                return true;
              }
            }
            target[prop as any] = value;
            return true;
          },
        });
      },
      set(val: any) {
        const mh = ensureMetaHomeContainer();
        const curCoupon = Math.max(0, Math.floor(Number(mh.bag?.coupon) || 0));
        if (val && typeof val === 'object') {
          const nextCoupon = Math.max(0, Math.floor(Number(val.coupon) || 0));
          if (nextCoupon > curCoupon) {
            reportClientTamperSignal(
              'LOCAL_SAVE_TAMPER',
              `Ghi đè Vé Fruit qua Console (${curCoupon.toLocaleString('vi-VN')} → ${nextCoupon.toLocaleString('vi-VN')} Fruit)`,
            );
            val = { ...val, coupon: curCoupon };
          }
          mh.bag = val;
          persistMetaHomeContainer(true);
        }
      },
      enumerable: true,
    },
  });

  window.G = liveG;
  window.RenderHooks = window.RenderHooks || {};

  const kShim = {
    Online: {
      accountId: () => {
        return getShopIdentityKey();
      },
      api: async (path: string, opts?: any) => {
        const mh = ensureMetaHomeContainer();
        const curSeq = Math.max(0, Number(mh.homeDecor?.p?.hs) || 0);
        const todayStr = vnDayString();
        const isLoggedIn = Boolean(window.__TTC_CLOUD?.user?.uid);

        if (path.startsWith('house/state')) {
          if (isLoggedIn) {
            const res = await callWorker<{
              ok: boolean;
              seq?: number;
              freeUsedToday?: boolean;
              pending?: any[];
              httpStatus?: number;
              error?: string;
            }>(`/api/${path}`, {
              method: 'GET',
              auth: 'required',
              timeoutMs: 3500,
            });
            if (res && res.ok && typeof res.seq === 'number') {
              if (res.freeUsedToday && mh.bag) {
                mh.bag.freePullDay = todayStr;
              }
              return {
                seq: Math.max(curSeq, Math.floor(res.seq)),
                freeUsedToday: Boolean(res.freeUsedToday || mh.bag?.freePullDay === todayStr),
                pending: Array.isArray(res.pending) ? res.pending : [],
              };
            }
            if (res && res.httpStatus !== 404) {
              throw new Error(res.error || 'Chưa đồng bộ được trạng thái quay bản vẽ');
            }
          }
          return {
            seq: curSeq,
            freeUsedToday: mh.bag?.freePullDay === todayStr,
            pending: [],
          };
        }

        if (path === 'house/pull') {
          const body = opts?.body ? JSON.parse(opts.body) : {};
          const reqCount = Number(body.count) === 10 ? 10 : 1;
          if (isLoggedIn) {
            const res = await callWorker<{
              ok: boolean;
              seq?: number;
              theme?: number;
              count?: number;
              free?: boolean;
              seed?: number;
              httpStatus?: number;
              error?: string;
              code?: string;
            }>('/api/house/pull', {
              method: 'POST',
              auth: 'required',
              timeoutMs: 12000,
              body: {
                operationId: String(body.operationId || ''),
                theme: Number(body.theme) || 0,
                count: reqCount,
                free: !!body.free && reqCount === 1,
                clientHs: curSeq,
              },
            });
            if (res && res.ok && typeof res.seq === 'number' && typeof res.seed === 'number') {
              if (body.free && mh.bag) {
                mh.bag.freePullDay = todayStr;
                persistMetaHomeContainer(false);
              }
              return {
                seq: res.seq,
                theme: Number(res.theme ?? body.theme) || 0,
                count: Number(res.count ?? reqCount) === 10 ? 10 : 1,
                free: Boolean(res.free ?? body.free),
                seed: res.seed,
              };
            }
            if (!res || res.httpStatus !== 404) {
              throw new Error(res?.error || 'Không kết nối được máy chủ, vui lòng thử lại');
            }
          }
          // Dự phòng khi chơi chế độ khách (chưa đăng nhập tài khoản) hoặc Worker chưa bật endpoint
          const nextSeq = curSeq + 1;
          const seed = Math.floor(Math.random() * 2147483640) + 1;
          if (body.free) {
            mh.bag.freePullDay = todayStr;
            persistMetaHomeContainer(false);
          }
          return {
            seq: nextSeq,
            theme: Number(body.theme) || 0,
            count: reqCount,
            free: !!body.free && reqCount === 1,
            seed,
          };
        }
        return {};
      },
    },
    Game: {
      isPlaying: () => true,
      isPaused: () => !!((window as any).__TTC_EVENT_PAUSED),
      setPaused: (on: boolean) => {
        try {
          if (!on && window.NetcoTemple?.isOpen?.()) return;
          (window as any).__TTC_TEMPLE_BRIDGE?.setTemplePause?.(!!on);
        } catch {}
      },
    },
    G: liveG,
    Bag: {
      count: (id: string) => {
        if (id === 'coupon' || id === 'fruit') {
          const mh = ensureMetaHomeContainer();
          return Math.max(0, Math.floor(Number(mh.bag?.coupon) || 0));
        }
        return 0;
      },
      take: (id: string, amount: number) => {
        if (id !== 'coupon' && id !== 'fruit') return false;
        const n = Math.max(0, Math.floor(Number(amount) || 0));
        const mh = ensureMetaHomeContainer();
        const cur = Math.max(0, Math.floor(Number(mh.bag?.coupon) || 0));
        if (cur < n) return false;
        mh.bag.coupon = cur - n;
        persistMetaHomeContainer(true);
        return true;
      },
      give: (id: string, amount: number, reason?: string) => {
        if (id !== 'coupon' && id !== 'fruit') return false;
        const n = Math.max(0, Math.floor(Number(amount) || 0));
        if (n <= 0) return false;
        const cleanReason = typeof reason === 'string' ? reason.trim() : '';
        const curDay = Math.max(1, Math.floor(Number(getGameV()?.state?.day) || 1));

        if (cleanReason === 'house') {
          if (allowDailyHouseTickGrant && dailyHouseGrantUsedDay !== curDay && n <= 5) {
            dailyHouseGrantUsedDay = curDay;
            return creditFruitInternal(n);
          }
          reportClientTamperSignal(
            'LOCAL_SAVE_TAMPER',
            `Cộng Fruit Nhà trái phép qua Console (+${n} Fruit)`,
          );
          return false;
        }

        if (cleanReason === 'house-cats') {
          if (allowDailyHouseTickGrant && dailyCatsGrantUsedDay !== curDay && n <= 10) {
            dailyCatsGrantUsedDay = curDay;
            return creditFruitInternal(n);
          }
          reportClientTamperSignal(
            'LOCAL_SAVE_TAMPER',
            `Cộng Fruit Mèo trái phép qua Console (+${n} Fruit)`,
          );
          return false;
        }

        if (cleanReason === 'house-reward') {
          if (
            allowHouseRewardGrant &&
            isOwnHouseFrameActive() &&
            allowHouseRewardMaxAmount > 0 &&
            n <= allowHouseRewardMaxAmount
          ) {
            return creditFruitInternal(n);
          }
          reportClientTamperSignal(
            'LOCAL_SAVE_TAMPER',
            `Nhận thưởng Nhà trái phép qua Console (+${n} Fruit)`,
          );
          return false;
        }

        reportClientTamperSignal(
          'LOCAL_SAVE_TAMPER',
          `Gọi lệnh cộng Fruit trái phép qua Console (+${n} Fruit)`,
        );
        return false;
      },
    },
    SaveSys: {
      save: () => {
        persistMetaHomeContainer(true, true);
      },
    },
    UI: {
      toast: (msg: string, type?: string) => {
        showHouseToast(msg, type || 'info');
      },
      moneyDelta: (_delta: number) => {
        const V = getGameV();
        V?.emit?.();
      },
      isBlocking: () => false,
      dialog: (html: string) => openBookDialog(html),
    },
    U: {
      moneyShort: (n: number) => {
        const v = Number(n) || 0;
        if (v >= 1e9) return (Math.round(v / 1e8) / 10).toLocaleString('vi-VN') + ' tỷ';
        if (v >= 1e6) return (Math.round(v / 1e5) / 10).toLocaleString('vi-VN') + ' triệu';
        return Math.round(v).toLocaleString('vi-VN') + 'đ';
      },
    },
    PixelUIIcons: {
      markup: (id: string) => {
        if (id === 'coin') return COIN_SVG_ICON;
        if (id === 'close') return '✕';
        return '';
      },
    },
    ShopSkins: {
      outerTop: function () {},
      current: () => 'none',
    },
    Render: {
      skinChanged: () => {},
      setCover: () => {},
      focusTile: () => {},
      screenToWorld: () => ({ x: 0, y: 0 }),
      cam: { x: 0, y: 0, s: 1 },
      dpr: 1,
    },
  };

  window.__TTC_K_SHIM = kShim;
  window.__k = kShim;

  // Immediately flush any debounced house saves on page hide, tab switch, or unload
  window.addEventListener('pagehide', () => flushPendingHomeSave(false));
  window.addEventListener('beforeunload', () => flushPendingHomeSave(false));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPendingHomeSave(false);
    }
  });

  // Handle fallback postMessage requests from house.html iframe
  window.addEventListener('message', (ev) => {
    if (ev.origin !== location.origin || !ev.data) return;
    const frame = document.querySelector('#house-frame iframe') as HTMLIFrameElement | null;
    const cw = frame?.contentWindow;
    if (!cw || ev.source !== cw) return;
    const d = ev.data;
    if (d.type === 'house-close') {
      flushPendingHomeSave(true);
      return;
    }

    if (d.type === 'house-pay') {
      if (!isOwnHouseFrameActive()) return;
      const amt = Math.max(0, Math.floor(Number(d.amount) || 0));
      const cur = d.currency || 'money';
      let ok = false;
      if (cur === 'coupon') {
        ok = kShim.Bag.take('coupon', amt);
      } else if (liveG.money >= amt) {
        liveG.money = liveG.money - amt;
        ok = true;
      }
      cw.postMessage(
        {
          type: 'house-paid',
          id: d.id,
          ok,
          money: liveG.money,
          coupons: kShim.Bag.count('coupon'),
        },
        location.origin,
      );
    } else if (d.type === 'house-grant') {
      if (!isOwnHouseFrameActive()) {
        reportClientTamperSignal(
          'LOCAL_SAVE_TAMPER',
          'Nhận thưởng Nhà trái phép qua Console',
        );
        return;
      }
      const amt = Math.max(0, Math.floor(Number(d.amount) || 0));
      let granted = 0;
      let dup = false;
      const cap = 500;
      if (window.NetcoHome?.grant) {
        guardNetcoHomeGrant();
        const decor = window.NetcoHome.decor() || {};
        inHouseGrantPostMessage = true;
        try {
          const res = window.NetcoHome.grant(decor, amt, !!d.all, d.key || null, () => {});
          granted = res.granted || 0;
          dup = !!res.dup;
        } finally {
          inHouseGrantPostMessage = false;
        }
      }
      cw.postMessage(
        {
          type: 'house-granted',
          id: d.id,
          granted,
          dup,
          cap,
          coupons: kShim.Bag.count('coupon'),
        },
        location.origin,
      );
    }
  });
}

let lastEyeRef: any = null;
let targetPanX = 0;
let suppressClickUntil = 0;

function getLotCenterPanX(eye?: any): number {
  const b = getLotLogicalBounds(eye);
  const lotCenter = b.x0 + b.w / 2;
  const vw = Number(eye?.st?.vw) || 180;
  const baseOx = Number.isFinite(eye?.baseOx)
    ? Number(eye.baseOx)
    : Math.floor((vw - 180) / 2) + Math.max(0, Math.min(14, Math.floor((vw - 166) / 2)));
  return Math.max(120, Math.round(vw * 0.5 - baseOx - lotCenter));
}

function getLotMaxPanX(eye?: any): number {
  const b = getLotLogicalBounds(eye);
  const vw = Number(eye?.st?.vw) || 180;
  const extraEdge = Math.max(24, Math.ceil(Math.max(0, b.w - vw) / 2) + 14);
  return getLotCenterPanX(eye) + extraEdge;
}

function bindCanvasDragPan(canvas: HTMLCanvasElement | null): void {
  if (!canvas || (canvas as any).__ttcLotPanBound) return;
  (canvas as any).__ttcLotPanBound = true;

  let active = false;
  let pointerId = -1;
  let startClientX = 0;
  let startClientY = 0;
  let startPan = 0;
  let moved = false;

  canvas.addEventListener('pointerdown', (ev: PointerEvent) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    active = true;
    pointerId = ev.pointerId;
    startClientX = ev.clientX;
    startClientY = ev.clientY;
    startPan = Number(lastEyeRef?.panX ?? targetPanX) || 0;
    moved = false;
  });

  window.addEventListener(
    'pointermove',
    (ev: PointerEvent) => {
      if (!active || ev.pointerId !== pointerId) return;
      const dxCss = ev.clientX - startClientX;
      const dyCss = ev.clientY - startClientY;
      if (!moved) {
        if (Math.abs(dxCss) < 6 && Math.abs(dyCss) < 6) return;
        if (Math.abs(dyCss) > Math.abs(dxCss) * 1.25) {
          active = false;
          return;
        }
        moved = true;
      }
      const k = Math.max(0.5, Number(lastEyeRef?.st?.k) || 2);
      const maxPan = getLotMaxPanX(lastEyeRef);
      const nextPan = Math.max(0, Math.min(maxPan, startPan + dxCss / k));
      targetPanX = nextPan;
      cameraOnLot = nextPan > 35;
      if (nextPan > 28) {
        markLotSwipeHintSeen();
      }
      if (lastEyeRef) {
        lastEyeRef.panX = nextPan;
      }
    },
    { passive: true },
  );

  const finishDrag = (ev: PointerEvent) => {
    if (!active || ev.pointerId !== pointerId) return;
    active = false;
    if (moved) {
      suppressClickUntil = performance.now() + 140;
      const centerPan = getLotCenterPanX(lastEyeRef);
      const maxPan = getLotMaxPanX(lastEyeRef);
      if (targetPanX < 20) {
        targetPanX = 0;
        cameraOnLot = false;
      } else if (targetPanX > maxPan) {
        targetPanX = maxPan;
        cameraOnLot = true;
      } else if (Math.abs(targetPanX - centerPan) < 18) {
        targetPanX = centerPan;
        cameraOnLot = true;
      }
    }
  };

  window.addEventListener('pointerup', finishDrag, { passive: true });
  window.addEventListener('pointercancel', finishDrag, { passive: true });

  canvas.addEventListener(
    'wheel',
    (ev: WheelEvent) => {
      if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) || ev.shiftKey) {
        const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
        const k = Math.max(0.5, Number(lastEyeRef?.st?.k) || 2);
        const maxPan = getLotMaxPanX(lastEyeRef);
        targetPanX = Math.max(0, Math.min(maxPan, targetPanX - delta / k));
        cameraOnLot = targetPanX > 35;
        if (targetPanX > 28) {
          markLotSwipeHintSeen();
        }
        ev.preventDefault();
      }
    },
    { passive: false },
  );
  maybeShowLotSwipeHint(canvas);
}

function loadHouseLotEngineScript(): void {
  if (typeof document === 'undefined' || engineLoaded) return;
  engineLoaded = true;
  setupKShim();

  const existing = document.querySelector('script[data-ttc-house-engine]');
  if (existing) return;

  const s = document.createElement('script');
  s.src = '/house-lot-engine.js?v=21';
  s.async = false;
  s.setAttribute('data-ttc-house-engine', '1');
  s.onload = () => {
    try {
      ensureMetaHomeContainer();
      window.NetcoHome?.ensure?.();
      guardNetcoHomeGrant();
      window.Lot?.refresh?.();
      // Low-priority HTTP cache warm-up for first house entry (no JS execution, no RAM cost)
      setTimeout(() => {
        try {
          const st = window.Lot?.state?.();
          if (!st || (!st.built && !st.owned)) return;
          if (document.querySelector('link[data-ttc-house-prefetch]')) return;
          const tier = Number(st.tier) || 0;
          const ht = (window as any).HouseTiers;
          const q = ht && typeof ht.roomLevel === 'function'
            ? '&lv=' + ht.roomLevel(tier) + '&tier=' + tier
            : '&lv=' + (Number(st.d?.level) || 0);
          const link = document.createElement('link');
          link.rel = 'prefetch';
          link.as = 'document';
          link.href = '/house.html?v=19&embed=1&scr=house' + q;
          link.setAttribute('data-ttc-house-prefetch', '1');
          document.head.appendChild(link);
        } catch {}
      }, 1800);
    } catch (err) {
      console.warn('[house-lot-engine]', err);
    }
  };
  document.head.appendChild(s);
}

// Module-private Fruit credit helper (NOT exposed on window — prevents DevTools Console abuse)
function creditFruitInternal(amount: number): boolean {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (n <= 0) return false;
  const V = ensureGameStateLoaded();
  if (!V?.state) return false;
  const mh = ensureMetaHomeContainer();
  const cur = Math.max(0, Math.floor(Number(mh.bag?.coupon) || 0));
  mh.bag.coupon = cur + n;
  persistMetaHomeContainer(true);
  try {
    if (document.getElementById('lot-panel')) {
      window.Lot?.refresh?.();
    }
    const frame = document.querySelector('#house-frame iframe') as HTMLIFrameElement | null;
    frame?.contentWindow?.postMessage(
      { type: 'house-wallet', money: window.G?.money ?? 0, coupons: mh.bag.coupon },
      location.origin,
    );
  } catch {}
  return true;
}

export function grantTrustedFruit(
  amount: number,
  reason: 'draw_reward' | 'race_reward' | 'shop_daily' | 'guild_reward',
): boolean {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (n <= 0) return false;
  const maxByReason: Record<'draw_reward' | 'race_reward' | 'shop_daily' | 'guild_reward', number> = {
    shop_daily: 10,
    draw_reward: 20000,
    race_reward: 200000,
    guild_reward: 20000,
  };
  if (n > (maxByReason[reason] ?? 0)) return false;
  return creditFruitInternal(n);
}

export function getTrustedFruitCount(): number {
  const V = ensureGameStateLoaded();
  if (!V?.state) return 0;
  const mh = ensureMetaHomeContainer();
  return Math.max(0, Math.floor(Number(mh.bag?.coupon) || 0));
}

export function spendTrustedFruit(amount: number): boolean {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (n <= 0) return false;
  const V = ensureGameStateLoaded();
  if (!V?.state) return false;
  const mh = ensureMetaHomeContainer();
  const cur = Math.max(0, Math.floor(Number(mh.bag?.coupon) || 0));
  if (cur < n) return false;
  mh.bag.coupon = cur - n;
  persistMetaHomeContainer(true);
  try {
    if (document.getElementById('lot-panel')) {
      window.Lot?.refresh?.();
    }
    const frame = document.querySelector('#house-frame iframe') as HTMLIFrameElement | null;
    frame?.contentWindow?.postMessage(
      { type: 'house-wallet', money: window.G?.money ?? 0, coupons: mh.bag.coupon },
      location.origin,
    );
  } catch {}
  return true;
}

export function applyTrustedGiftcodeFruit(
  codeKey: string,
  amount: number,
  expectedUid?: string,
): boolean {
  const key = String(codeKey || '').trim().toUpperCase();
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!key || n <= 0 || n > 500000) return false;
  const V = ensureGameStateLoaded();
  if (!V?.state) return false;
  const ownerUid = String(V.state.meta?.ownerUid || '').trim();
  if (expectedUid && ownerUid && ownerUid !== expectedUid) {
    return false;
  }
  const mh = ensureMetaHomeContainer();
  if (mh.gcApplied && mh.gcApplied[key]) {
    return false;
  }
  const cur = Math.max(0, Math.floor(Number(mh.bag?.coupon) || 0));
  mh.bag.coupon = cur + n;
  mh.gcApplied = { ...(mh.gcApplied || {}), [key]: getServerNowMs() };
  persistMetaHomeContainer(true);
  try {
    if (document.getElementById('lot-panel')) {
      window.Lot?.refresh?.();
    }
    const frame = document.querySelector('#house-frame iframe') as HTMLIFrameElement | null;
    frame?.contentWindow?.postMessage(
      { type: 'house-wallet', money: window.G?.money ?? 0, coupons: mh.bag.coupon },
      location.origin,
    );
  } catch {}
  return true;
}

export function applyTrustedNoticeFruit(
  noticeKey: string,
  amount: number,
  expectedUid?: string,
): boolean {
  const key = String(noticeKey || '').trim().toUpperCase();
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!key || n <= 0 || n > 10_000_000) return false;
  const V = ensureGameStateLoaded();
  if (!V?.state) return false;
  const ownerUid = String(V.state.meta?.ownerUid || '').trim();
  if (expectedUid && ownerUid && ownerUid !== expectedUid) {
    return false;
  }
  const mh = ensureMetaHomeContainer();
  if (mh.gcApplied && mh.gcApplied[key]) {
    return false;
  }
  const cur = Math.max(0, Math.floor(Number(mh.bag?.coupon) || 0));
  mh.bag.coupon = cur + n;
  mh.gcApplied = { ...(mh.gcApplied || {}), [key]: getServerNowMs() };
  persistMetaHomeContainer(true);
  try {
    if (document.getElementById('lot-panel')) {
      window.Lot?.refresh?.();
    }
    const frame = document.querySelector('#house-frame iframe') as HTMLIFrameElement | null;
    frame?.contentWindow?.postMessage(
      { type: 'house-wallet', money: window.G?.money ?? 0, coupons: mh.bag.coupon },
      location.origin,
    );
  } catch {}
  return true;
}

export function hasTrustedGiftcodeFruitApplied(codeKey: string, expectedUid?: string): boolean {
  const key = String(codeKey || '').trim().toUpperCase();
  if (!key) return false;
  try {
    const V = getGameV();
    const state = V?.state;
    if (!state) return false;
    const ownerUid = String(state.meta?.ownerUid || '').trim();
    if (expectedUid && ownerUid && ownerUid !== expectedUid) {
      return false;
    }
    const gcApplied = state.meta?.home?.gcApplied;
    return Boolean(gcApplied && Number(gcApplied[key]) > 0);
  } catch {
    return false;
  }
}

export function getLoadedShopOwnerUid(): string {
  try {
    const V = getGameV();
    return String(V?.state?.meta?.ownerUid || '').trim();
  } catch {
    return '';
  }
}

// Tạm thời vô hiệu hóa việc áp dụng buff chỉ số tiệm từ Nhà vào game (vẫn hiển thị đầy đủ trên giao diện nhà).
// Đổi thành true khi muốn kích hoạt lại buff cộng vào tiệm.
const ENABLE_HOUSE_SHOP_BUFFS = false;

// Check day transitions to award daily shop Fruit, house Fruit, cat Fruit & (when enabled) apply Tiệm Trái Cây house buffs
function checkDailyHouseTicks(state: any): void {
  if (!state) return;
  const curDay = Math.max(1, Math.floor(Number(state.day) || 1));
  if (lastObservedDay === -1) {
    lastObservedDay = curDay;
    return;
  }
  if (curDay > lastObservedDay) {
    lastObservedDay = curDay;
    let shopDailyAwarded = 0;
    try {
      // Award daily shop opening Fruit (+2..+5 Fruit depending on shop level)
      const shopLvl = Math.max(1, Math.floor(Number(state.level) || 1));
      const dailyShopFruit = 1 + Math.min(4, shopLvl);
      if (grantTrustedFruit(dailyShopFruit, 'shop_daily')) {
        shopDailyAwarded = dailyShopFruit;
      }
    } catch {}
    const daySummary: {
      silentToast?: boolean;
      houseCoupon?: number;
      houseTier?: number;
      catCoupon?: number;
      catCapReached?: number;
    } = { silentToast: true };
    allowDailyHouseTickGrant = true;
    try {
      window.HousePerks?.closeDay?.(daySummary);
    } catch {} finally {
      allowDailyHouseTickGrant = false;
    }
    // Ensure fractional hcp/ccp accumulators are saved even on days where fraction < 1 (no integer payout yet)
    try {
      if (window.Lot?.state?.()?.built) {
        persistMetaHomeContainer(true);
      }
    } catch {}
    try {
      const houseAwarded = Math.max(0, Math.floor(Number(daySummary.houseCoupon) || 0));
      const catAwarded = Math.max(0, Math.floor(Number(daySummary.catCoupon) || 0));
      const totalAwarded = shopDailyAwarded + houseAwarded + catAwarded;
      if (houseAwarded > 0 || catAwarded > 0) {
        const parts: string[] = [];
        if (shopDailyAwarded > 0) parts.push(`+${shopDailyAwarded} mở tiệm`);
        if (catAwarded > 0) parts.push(`+${catAwarded} mèo nhà`);
        if (houseAwarded > 0) {
          parts.push(`+${houseAwarded} nhà${daySummary.houseTier ? ` cấp ${daySummary.houseTier}` : ''}`);
        }
        const capNote = daySummary.catCapReached ? ` (mèo đạt mốc ${daySummary.catCapReached}/ngày thật)` : '';
        showHouseToast(`Ngày mới: ${parts.join(' · ')} (Tổng +${totalAwarded} Fruit 🍓)${capNote}`, 'good');
      } else if (shopDailyAwarded > 0) {
        const capNote = daySummary.catCapReached
          ? ` · Mèo đã sinh đủ ${daySummary.catCapReached} Fruit hôm nay`
          : '';
        showHouseToast(`Thưởng mở tiệm ngày mới: +${shopDailyAwarded} Fruit 🍓${capNote}`, 'good');
      } else if (daySummary.catCapReached) {
        showHouseToast(`Mèo đã sinh đủ ${daySummary.catCapReached} Fruit hôm nay. Mai mèo sinh tiếp nhé`, 'info');
      }
    } catch {}
    // Apply all 4 Tiệm Trái Cây house buffs (attract, famePct, revenue, fameDay) only when enabled
    if (ENABLE_HOUSE_SHOP_BUFFS) {
      try {
        const buff = window.HousePerks?.buff?.();
        if (buff && (buff.attract > 0 || buff.revenue > 0 || buff.famePct > 0 || buff.fameDay > 0)) {
          if (!Array.isArray(state.modifiers)) state.modifiers = [];
          const mult = 1 + Math.min(0.6, (Number(buff.attract) || 0) / 100);
          if (mult > 1) {
            state.modifiers.push({
              kind: 'demand',
              mult,
              untilDay: curDay,
              label: `Buff Tổ Ấm (+${buff.attract}% khách ghé tiệm)`,
            });
          }
          // Apply daily shop reputation bonus (+1..+5 uy tín tiệm mỗi ngày)
          const repBonus = Math.max(0, Math.round(Number(buff.fameDay) || 0));
          if (repBonus > 0) {
            state.reputation = Math.min(100, (Number(state.reputation) || 0) + repBonus);
          }
          // Apply revenue + tip bonus from Tổ Ấm (+X% doanh thu bán trái cây & +X% tiền bo khách)
          const revPct = Math.max(0, Number(buff.revenue) || 0) + Math.max(0, (Number(buff.famePct) || 0) * 0.5);
          if (revPct > 0) {
            const shopLvl = Math.max(1, Math.floor(Number(state.level) || 1));
            const baseDailyRev = 180000 + (shopLvl - 1) * 220000;
            const bonusCash = Math.max(12000, Math.round((baseDailyRev * revPct) / 100));
            state.money = (Number(state.money) || 0) + bonusCash;
            showHouseToast(
              `Buff Tổ Ấm: +${bonusCash.toLocaleString('vi-VN')}đ doanh thu & tiền bo${repBonus > 0 ? ` · +${repBonus} Uy tín` : ''}`,
              'good',
            );
          }
          getGameV()?.save?.();
        }
      } catch {}
    }
  }
}

export function getLotLogicalBounds(eye?: any): { x0: number; y0: number; w: number; h: number } {
  const variant = eye?.spec?.variant || 'sap';
  const shopL = Number(eye?.spec?.shopL) || 24;
  const wallL = variant === 'sap' ? 18 : shopL - 2;
  const x1 = wallL - 4;
  const x0 = x1 - LOT_W_LOGICAL;
  return {
    x0,
    y0: LOT_Y_TOP,
    w: LOT_W_LOGICAL,
    h: LOT_H_LOGICAL,
  };
}

function buildVisitLotOpts(houseData: any, isNight: boolean): { opts: any; status: 'built' | 'owned' | 'empty' } | null {
  const HT = (window as any).HouseTiers;
  if (!HT || typeof HT.renderLot !== 'function') return null;
  const maxTier = Array.isArray(HT.TIERS) && HT.TIERS.length ? HT.TIERS.length - 1 : 99;
  const built = Boolean(houseData?.built);
  const owned = Boolean(houseData?.owned || built);
  const tier = built ? Math.max(0, Math.min(maxTier, Math.floor(Number(houseData?.tier) || 0))) : 0;
  const tp = houseData?.tpaint && typeof houseData.tpaint === 'object' ? houseData.tpaint : null;
  const resolvedPaint = tp
    ? { w: tp.w || 0, a: tp.a || 0, r: tp.r || 0 }
    : typeof HT.paintOf === 'function'
      ? HT.paintOf({ tier })
      : { w: 0, a: 0, r: 0 };
  const opts: any = {
    level: 0,
    style: houseData?.style || 'pho',
    paint: Number(houseData?.paint) || 1,
    pattern: houseData?.pattern || 'plain',
    trim: Number(houseData?.trim) || 3,
    roof: Number(houseData?.roof) || 0,
    door: Number(houseData?.door) || 0,
    fence: houseData?.fence || 'picket',
    garden: houseData?.garden && typeof houseData.garden === 'object' ? houseData.garden : {},
    env: 'none',
    tierHouse: HT.lotHouse,
    tier,
    tpaint: { [tier]: resolvedPaint },
    time: isNight ? 'night' : 'day',
    building: false,
  };
  const status: 'built' | 'owned' | 'empty' = built ? 'built' : owned ? 'owned' : 'empty';
  return { opts, status };
}

function getOrBuildVisitLotCache(eye: any): {
  key: string;
  built: boolean;
  owned: boolean;
  dayCanvas: HTMLCanvasElement | null;
  dayPxl: any;
  opts: any;
  litBuilt: boolean;
  litArt: HTMLCanvasElement | null;
  litGlow: HTMLCanvasElement | null;
} | null {
  const houseData = eye?.visitHouseData;
  const HT = (window as any).HouseTiers;
  const HP = (window as any).HousePxl;
  if (!houseData || !HT || !HP || typeof HT.renderLot !== 'function') return null;

  const key = [
    eye.visitUid || '',
    houseData.built ? 1 : 0,
    houseData.owned ? 1 : 0,
    houseData.tier ?? 0,
    houseData.style || '',
    houseData.paint ?? 1,
    houseData.pattern || '',
    houseData.trim ?? 3,
    houseData.roof ?? 0,
    houseData.door ?? 0,
    houseData.fence || '',
    houseData.tpaint ? `${houseData.tpaint.w},${houseData.tpaint.a},${houseData.tpaint.r}` : '',
  ].join('|');

  if (eye._visitLotCache && eye._visitLotCache.key === key) {
    return eye._visitLotCache;
  }

  const builtSpec = buildVisitLotOpts(houseData, false);
  if (!builtSpec) return null;
  let dayPxl: any = null;
  let dayCanvas: HTMLCanvasElement | null = null;
  try {
    dayPxl = HT.renderLot(builtSpec.opts, builtSpec.status);
    if (dayPxl) {
      dayCanvas = HP.toCanvas(dayPxl) as HTMLCanvasElement;
    }
  } catch {
    dayCanvas = null;
  }

  const cache = {
    key,
    built: Boolean(houseData.built),
    owned: Boolean(houseData.owned || houseData.built),
    dayCanvas,
    dayPxl,
    opts: builtSpec.opts,
    litBuilt: false,
    litArt: null as HTMLCanvasElement | null,
    litGlow: null as HTMLCanvasElement | null,
  };
  eye._visitLotCache = cache;
  return cache;
}

function ensureVisitLotNightGlow(cache: any): void {
  if (!cache || cache.litBuilt || !cache.built || !cache.dayPxl || !cache.opts) return;
  cache.litBuilt = true;
  try {
    const HT = (window as any).HouseTiers;
    if (!HT || typeof HT.renderLot !== 'function') return;
    const nightOpts = { ...cache.opts, time: 'night' };
    const e = cache.dayPxl;
    const i = HT.renderLot(nightOpts, 'built');
    if (!i || !e.data || !i.data) return;

    const u = e.w;
    const l = e.h;
    const s = u / 320;
    const h = s > 1 ? 4 : 3;
    const imgData = new ImageData(u, l);
    const dv = new DataView(imgData.data.buffer);
    const hot = new Map<number, number>();
    for (let idx = 0; idx < e.data.length; idx++) {
      if (i.data[idx] === e.data[idx]) continue;
      dv.setUint32(idx * 4, i.data[idx]);
      const cell = ((idx % u) >> h) << 8 | ((idx / u) | 0) >> h;
      hot.set(cell, (hot.get(cell) || 0) + 1);
    }
    const art = document.createElement('canvas');
    art.width = u;
    art.height = l;
    art.getContext('2d')?.putImageData(imgData, 0, 0);

    const glow = document.createElement('canvas');
    glow.width = u;
    glow.height = l;
    const gctx = glow.getContext('2d');
    if (gctx) {
      gctx.globalCompositeOperation = 'lighter';
      const addGlow = (gx: number, gy: number, rad: number, alpha: number) => {
        const gr = gctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
        gr.addColorStop(0, `rgba(255,196,110,${alpha})`);
        gr.addColorStop(1, 'rgba(255,196,110,0)');
        gctx.fillStyle = gr;
        gctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
      };
      const step = 1 << h;
      const seen = new Set<string>();
      for (const [cell, cnt] of hot) {
        if (cnt < 24 * s * s) continue;
        const cx = cell >> 8;
        const cy = cell & 255;
        const k = `${cx >> 1},${cy >> 1}`;
        if (seen.has(k)) continue;
        seen.add(k);
        addGlow(cx * step + (step >> 1), cy * step + (step >> 1) + 2 * s, 10 * s, 0.09);
      }
      if (typeof HT.lotAnchors === 'function') {
        const anc = HT.lotAnchors(nightOpts);
        if (anc) {
          addGlow(anc.doorX, anc.doorY, 20 * s, 0.2);
          addGlow(anc.doorX, anc.base + 8 * s, 16 * s, 0.12);
          if (Array.isArray(anc.lamps)) {
            for (const [lx, ly] of anc.lamps) {
              addGlow(lx, ly, 20 * s, 0.28);
            }
          }
        }
      }
    }
    cache.litArt = art;
    cache.litGlow = glow;
  } catch {}
}

export function drawLotBackdropOnStreet(ctx: CanvasRenderingContext2D, eye: any, state: any): void {
  if (eye?.visitMode) {
    try {
      const cache = getOrBuildVisitLotCache(eye);
      if (!cache?.dayCanvas) return;
      const b = getLotLogicalBounds(eye);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cache.dayCanvas, b.x0, b.y0, b.w, b.h);
      if (!cache.owned) {
        ctx.globalCompositeOperation = 'saturation';
        ctx.fillStyle = 'rgba(128,128,128,.55)';
        ctx.fillRect(b.x0, b.y0, b.w, b.h);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(16,11,26,.42)';
        ctx.fillRect(b.x0, b.y0, b.w, b.h);
      }
      ctx.restore();
    } catch {}
    return;
  }
  try {
    lastEyeRef = eye;
    bindCanvasDragPan(eye?.st?.canvas || null);
    ensureMetaHomeContainer();
    checkDailyHouseTicks(state);

    const b = getLotLogicalBounds(eye);

    // Draw authentic 640x416 Lot.art() pixel-art canvas via __k.ShopSkins.outerTop coordinate mapping
    // (Sidewalk, curb, road, and sky are rendered natively by Eye.render & iK with left lot padding)
    if (window.Lot && typeof window.Lot.art === 'function') {
      const lotSpec = window.Lot.LOT || { x0: -23, y0: 0, w: 20, h: 13 };
      const tileW = 16;
      const sx = b.w / (lotSpec.w * tileW); // 220 / 320 = 0.6875
      const sy = b.h / (lotSpec.h * tileW); // 143 / 208 = 0.6875
      ctx.save();
      ctx.translate(b.x0 - lotSpec.x0 * tileW * sx, b.y0 - lotSpec.y0 * tileW * sy);
      ctx.scale(sx, sy);
      if (window.__k?.ShopSkins?.outerTop) {
        window.__k.ShopSkins.outerTop(ctx, 0, 0);
      } else {
        const art = window.Lot.art();
        if (art) {
          ctx.drawImage(art, lotSpec.x0 * tileW, lotSpec.y0 * tileW, lotSpec.w * tileW, lotSpec.h * tileW);
        }
      }
      ctx.restore();
    }
  } catch (err) {
    console.warn('[drawLotBackdropOnStreet]', err);
  }
}

export function drawLotGlowAndLabelOnStreet(ctx: CanvasRenderingContext2D, eye: any, nightAlpha: number): void {
  if (eye?.visitMode) {
    try {
      const na = Math.max(0, Number(nightAlpha) || 0);
      if (na < 0.06) return;
      const cache = getOrBuildVisitLotCache(eye);
      if (!cache || !cache.built) return;
      ensureVisitLotNightGlow(cache);
      if (!cache.litArt) return;
      const b = getLotLogicalBounds(eye);
      const alpha = Math.min(1, na * 2.2);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = alpha;
      ctx.drawImage(cache.litArt, b.x0, b.y0, b.w, b.h);
      if (cache.litGlow) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.drawImage(cache.litGlow, b.x0, b.y0, b.w, b.h);
      }
      ctx.restore();
    } catch {}
    return;
  }
  try {
    if (!window.RenderHooks?.lit || !window.Lot) return;
    const b = getLotLogicalBounds(eye);
    const lotSpec = window.Lot.LOT || { x0: -23, y0: 0, w: 20, h: 13 };
    const tileW = 16;
    const sx = b.w / (lotSpec.w * tileW);
    const sy = b.h / (lotSpec.h * tileW);

    ctx.save();
    ctx.translate(b.x0 - lotSpec.x0 * tileW * sx, b.y0 - lotSpec.y0 * tileW * sy);
    ctx.scale(sx, sy);
    window.RenderHooks.lit(ctx, Math.max(0, Number(nightAlpha) || 0), false);
    ctx.restore();
  } catch (err) {
    console.warn('[drawLotGlowAndLabelOnStreet]', err);
  }
}

export function hitTestLotOnCanvas(eye: any, cssX: number, cssY: number): number {
  try {
    if (performance.now() < suppressClickUntil) {
      return 2; // Consumed drag release without triggering shop click
    }
    if (!eye || typeof eye.fromCss !== 'function') return 0;
    const [wx, wy] = eye.fromCss(cssX, cssY);
    const b = getLotLogicalBounds(eye);
    const hitLotArea =
      wx >= b.x0 - 4 && wx <= b.x0 + b.w + 2 && wy >= b.y0 - 8 && wy <= b.y0 + b.h + 24;

    if (hitLotArea) {
      markLotSwipeHintSeen();
      const lotSpec = window.Lot?.LOT || { x0: -23, y0: 0, w: 20, h: 13 };
      const tileW = 16;
      const sx = b.w / (lotSpec.w * tileW);
      const sy = b.h / (lotSpec.h * tileW);
      const lx = lotSpec.x0 * tileW + (wx - b.x0) / sx;
      const ly = lotSpec.y0 * tileW + (wy - b.y0) / sy;
      if (window.RenderHooks?.click?.(lx, ly)) {
        return 2;
      }
      window.CuteSfx?.tapSoon?.();
      window.Lot?.open?.();
      return 1;
    }

    // If #lot-panel is open and player taps outside the lot on the shop side, close the panel without moving the camera
    const panel = document.getElementById('lot-panel');
    if (panel && wx > b.x0 + b.w + 4) {
      const closeBtn = panel.querySelector('.lp-x') as HTMLElement | null;
      if (closeBtn) closeBtn.click();
      else panel.remove();
      return 1;
    }
  } catch {}
  return 0;
}

if (typeof window !== 'undefined') {
  window.__TTC_SERVER_NOW = getServerNowMs;
  loadHouseLotEngineScript();

  window.__TTC_HOME = {
    getRev: () => homeRev,
    flushSave: () => flushPendingHomeSave(true),
    getFruitCount: () => Number(window.__k?.Bag?.count?.('coupon') ?? 150),
    giveFruit: (n: number, reason?: string) => {
      reportClientTamperSignal(
        'LOCAL_SAVE_TAMPER',
        `Can thiệp Console: gọi __TTC_HOME.giveFruit trái phép (+${Math.max(0, Math.floor(Number(n) || 0))}, reason=${String(reason || 'none')})`,
      );
      return false;
    },
    applyGiftcodeFruit: (codeKey: string, amount: number): boolean => {
      reportClientTamperSignal(
        'LOCAL_SAVE_TAMPER',
        `Can thiệp Console: gọi __TTC_HOME.applyGiftcodeFruit trái phép (${String(codeKey || '')}, +${Math.max(0, Math.floor(Number(amount) || 0))})`,
      );
      return false;
    },
    isShopBuffEnabled: () => ENABLE_HOUSE_SHOP_BUFFS,
    getRankStats: () => {
      const V = getGameV();
      const mh = ensureMetaHomeContainer();
      const lot = window.Lot?.state?.() || mh.homeLot || null;
      const built = !!(lot && lot.built);
      let decor = 0;
      let decorLevel = Math.max(0, Math.floor(Number(mh.homeDecor?.p?.level) || 0));
      let houseTier = built ? Math.max(1, Math.floor(Number(lot.tier) || 0) + 1) : 0;
      if (built) {
        try {
          window.HousePerks?.refresh?.();
          const summary = window.HousePerks?.summary?.();
          const extra = (window as any).NetcoRankExtra?.();
          const liveTotal = Math.round(Number(extra?.decor ?? summary?.total ?? 0) || 0);
          const bestTotal = Math.round(Number(mh.homeDecor?.p?.best) || 0);
          decor = Math.max(0, liveTotal > 0 ? liveTotal : bestTotal);
          if (summary && typeof summary.lv === 'number') {
            decorLevel = Math.max(decorLevel, Math.floor(summary.lv));
          }
          if (extra && typeof extra.house_tier === 'number' && extra.house_tier > 0) {
            houseTier = Math.floor(extra.house_tier);
          }
        } catch {
          decor = Math.max(0, Math.round(Number(mh.homeDecor?.p?.best) || 0));
        }
      }
      return {
        built,
        decor,
        houseTier,
        decorLevel,
        shopLevel: Math.max(1, Math.floor(Number(V?.state?.level) || 1)),
        shopName: String(V?.state?.meta?.shopName || 'Tiệm Trái Cây').trim() || 'Tiệm Trái Cây',
        day: Math.max(1, Math.floor(Number(V?.state?.day) || 1)),
        money: Math.max(0, Math.round(Number(V?.state?.money) || 0)),
      };
    },
    onAccountReset: () => {
      if (decorLbSyncTimer) {
        clearTimeout(decorLbSyncTimer);
        decorLbSyncTimer = null;
      }
      closeAllHouseModals(true);
      hideLotSwipeHintDom(true);
      clearNetcoLocalStorageKeys();
      lastSyncedShopIdentity = '';
      lastObservedDay = -1;
      dailyHouseGrantUsedDay = -1;
      dailyCatsGrantUsedDay = -1;
      cameraOnLot = false;
      targetPanX = 0;
      if (lastEyeRef) {
        lastEyeRef.panX = 0;
      }
      try {
        window.HouseCelebration?.reset?.();
        ensureMetaHomeContainer();
        window.Lot?.refresh?.();
        window.HousePerks?.refresh?.();
      } catch {}
      homeRev++;
      stateListeners.forEach((fn) => {
        try {
          fn();
        } catch {}
      });
    },
    open: () => {
      try { (window as any).__TTC_OVERLAY_SYNC?.prepareOpen?.('lot'); } catch {}
      if (window.__TTC_CLOUD?.user?.uid) {
        try {
          window.NetcoHome?.prepare?.();
        } catch {}
      }
      window.Lot?.open?.();
      try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
    },
    close: () => {
      try {
        if (typeof (window as any).Lot?.close === 'function') {
          (window as any).Lot.close();
        }
      } catch {}
      const panel = document.getElementById('lot-panel');
      if (panel) {
        const closeBtn = panel.querySelector('.lp-x') as HTMLElement | null;
        if (closeBtn) closeBtn.click();
        else panel.remove();
      }
      try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
    },
    closeHouse: closeHouseOnly,
    closeAll: () => closeAllHouseModals(false),
    isModalOpen: () => {
      const el = document.getElementById('lot-panel');
      return !!(el && el.isConnected && !el.hidden && el.style.display !== 'none');
    },
    isHouseOpen: isHouseFrameActive,
    isOpen: () => {
      const el = document.getElementById('lot-panel');
      const lotVis = !!(el && el.isConnected && !el.hidden && el.style.display !== 'none');
      return lotVis || isHouseFrameActive();
    },
    subscribeModal: (fn: (open: boolean) => void) => {
      modalListeners.add(fn);
      return () => modalListeners.delete(fn);
    },
    subscribe: (fn: () => void) => {
      stateListeners.add(fn);
      return () => stateListeners.delete(fn);
    },
    hasNotification: () => {
      const st = window.Lot?.state?.();
      const shopLv = Math.max(1, Math.floor(Number(getGameV()?.state?.level) || 1));
      const unlockLv = Number(window.Lot?.LAND_LEVEL) || 6;
      return !!(st && st.owned && !st.built && shopLv >= unlockLv);
    },
    getTargetPanX: (eye: any) => {
      if (eye?.visitMode) {
        return Math.round(Number(eye.visitPanX) || 0);
      }
      if (eye) lastEyeRef = eye;
      if (!targetPanX) return 0;
      const maxPan = getLotMaxPanX(eye || lastEyeRef);
      if (targetPanX > maxPan) targetPanX = maxPan;
      return Math.round(Math.max(0, targetPanX));
    },
    isCameraOnLot: () => cameraOnLot,
    setCameraOnLot: (on: boolean) => {
      cameraOnLot = !!on;
      targetPanX = on ? getLotCenterPanX(lastEyeRef) : 0;
      if (on) {
        markLotSwipeHintSeen();
      }
    },
    isCameraPanningToLot: () => {
      if (!cameraOnLot || !lastEyeRef) return false;
      const goal = getLotCenterPanX(lastEyeRef);
      const curPan = Number(lastEyeRef.panX ?? 0);
      return Math.abs(goal - curPan) > 18;
    },
    getLotTutorialState: () => {
      const V = getGameV();
      const mh = ensureMetaHomeContainer();
      const lot = window.Lot?.state?.() || mh.homeLot || {};
      const party = window.HouseCelebration?.party?.() || null;
      const partyAge = party && Number(party.at) > 0 ? Date.now() - Number(party.at) : Number.POSITIVE_INFINITY;
      const housePartyActive = Boolean(
        lot?.built && party && !party.cut && partyAge >= 0 && partyAge < 6 * 3600000,
      );
      const floors = Array.isArray(mh?.homeDecor?.floors) ? mh.homeDecor.floors : [];
      const hasFloorItems = floors.some((f: any) => Array.isArray(f?.items) && f.items.length > 0);
      const hasDecorItems = Boolean(hasFloorItems || Number(mh?.homeDecor?.p?.hs) > 0);
      const panelEl = typeof document !== 'undefined' ? document.getElementById('lot-panel') : null;
      const photoEl = typeof document !== 'undefined' ? document.getElementById('lot-photo') : null;
      const shopLv = Math.max(1, Math.floor(Number(V?.state?.level) || 1));
      const money = Math.max(0, Math.round(Number(V?.state?.money) || 0));
      const landLevel = Math.max(1, Math.floor(Number(window.Lot?.LAND_LEVEL) || 6));
      const landCost = Math.max(0, Math.round(Number(window.Lot?.LAND) || 15_000_000));
      const lotOwned = Boolean(lot?.owned);
      const lotBuilt = Boolean(lot?.built);
      return {
        landLevel,
        landCost,
        lotOwned,
        lotBuilt,
        lotBuilding: Boolean(lot?.build),
        canBuildLandNow: !lotBuilt && shopLv >= landLevel && (lotOwned || money >= landCost),
        housePartyActive,
        hasDecorItems,
        lotPanelOpen: Boolean(panelEl && panelEl.isConnected && !panelEl.hidden && panelEl.style.display !== 'none'),
        lotPhotoOpen: Boolean(photoEl && photoEl.isConnected && !photoEl.hidden && photoEl.style.display !== 'none'),
        houseFrameOpen: isHouseFrameActive(),
      };
    },
    getLotSpotlightRect: (kind: 'lot' | 'ribbon' | 'house') => {
      const eye = lastEyeRef;
      const canvas = eye?.st?.canvas as HTMLCanvasElement | undefined;
      if (!eye || !canvas || !canvas.isConnected) return null;
      if (!cameraOnLot) return null;
      const goalPan = getLotCenterPanX(eye);
      const curPan = Number(eye.panX ?? 0);
      if (Math.abs(goalPan - curPan) > 18) return null;
      const canvasRect = canvas.getBoundingClientRect();
      if (canvasRect.width < 40 || canvasRect.height < 40) return null;
      const k = Math.max(0.5, Number(eye?.st?.k) || 2);
      const ox = Number(eye?.ox) || 0;
      const oy = Number(eye?.oy) || 0;
      const b = getLotLogicalBounds(eye);
      const lot = window.Lot?.state?.() || {};
      const lotSpec = window.Lot?.LOT || { x0: -23, y0: 0, w: 20, h: 13 };
      const tileW = 16;
      const sx = b.w / (lotSpec.w * tileW);
      const sy = b.h / (lotSpec.h * tileW);

      let wx0 = b.x0 + 32;
      let wy0 = b.y0 + 30;
      let wx1 = b.x0 + b.w - 32;
      let wy1 = b.y0 + b.h - 6;

      if (kind === 'house') {
        wx0 = b.x0 + 34;
        wy0 = b.y0 + 22;
        wx1 = b.x0 + b.w - 34;
        wy1 = b.y0 + b.h - 4;
      } else if (kind === 'ribbon') {
        const HT = (window as any).HouseTiers;
        const anc = HT && typeof HT.lotAnchors === 'function' ? HT.lotAnchors({ tier: lot?.tier || 0 }) : null;
        const fx =
          lotSpec.x0 * tileW +
          (anc ? anc.doorX / (anc.scale || 1) : (lotSpec.w * tileW) / 2);
        const gy = lotSpec.y0 * tileW + lotSpec.h * tileW - 16;
        const lx0 = fx - 38;
        const ly0 = gy - 54;
        const lx1 = fx + 38;
        const ly1 = gy + 10;
        wx0 = b.x0 + (lx0 - lotSpec.x0 * tileW) * sx;
        wy0 = b.y0 + (ly0 - lotSpec.y0 * tileW) * sy;
        wx1 = b.x0 + (lx1 - lotSpec.x0 * tileW) * sx;
        wy1 = b.y0 + (ly1 - lotSpec.y0 * tileW) * sy;
      }

      const vw = window.innerWidth || 390;
      const vh = window.innerHeight || 844;
      let left = Math.round(canvasRect.left + (wx0 + ox) * k);
      let top = Math.round(canvasRect.top + (wy0 + oy) * k);
      let right = Math.round(canvasRect.left + (wx1 + ox) * k);
      let bottom = Math.round(canvasRect.top + (wy1 + oy) * k);

      if (kind === 'ribbon') {
        const minSpan = 84;
        if (right - left < minSpan) {
          const cx = (left + right) / 2;
          left = Math.round(cx - minSpan / 2);
          right = Math.round(cx + minSpan / 2);
        }
        if (bottom - top < minSpan) {
          const cy = (top + bottom) / 2;
          top = Math.round(cy - minSpan / 2);
          bottom = Math.round(cy + minSpan / 2);
        }
      }

      left = Math.max(8, Math.max(Math.floor(canvasRect.left + 4), left));
      top = Math.max(8, Math.max(Math.floor(canvasRect.top + 4), top));
      right = Math.min(vw - 8, Math.min(Math.ceil(canvasRect.right - 4), right));
      bottom = Math.min(vh - 8, Math.min(Math.ceil(canvasRect.bottom - 4), bottom));

      const maxH = Math.max(96, Math.floor(vh * 0.5));
      if (bottom - top > maxH) {
        const cy = Math.round((top + bottom) / 2);
        top = Math.max(8, cy - Math.floor(maxH / 2));
        bottom = Math.min(vh - 8, top + maxH);
      }
      if (right - left < 36 || bottom - top < 36) return null;

      return {
        left,
        top,
        width: right - left,
        height: bottom - top,
        right,
        bottom,
        radius: 16,
      };
    },
    drawLotBackdrop: drawLotBackdropOnStreet,
    drawLotGlowAndLabel: drawLotGlowAndLabelOnStreet,
    hitTestLot: hitTestLotOnCanvas,
    ensureHouseEngineLoaded: () => {
      loadHouseLotEngineScript();
      return new Promise<boolean>((resolve) => {
        if ((window as any).HouseTiers && (window as any).HousePxl && (window as any).HouseInterior) {
          resolve(true);
          return;
        }
        let tries = 0;
        const timer = window.setInterval(() => {
          tries++;
          if ((window as any).HouseTiers && (window as any).HousePxl && (window as any).HouseInterior) {
            window.clearInterval(timer);
            resolve(true);
          } else if (tries >= 50) {
            window.clearInterval(timer);
            resolve(Boolean((window as any).HouseTiers && (window as any).HousePxl));
          }
        }, 120);
      });
    },
    getHouseTierName: (tier: number): string => {
      try {
        const tiers = (window as any).HouseTiers?.TIERS;
        const idx = Math.max(0, Math.min((tiers?.length || 100) - 1, Math.floor(Number(tier) || 0)));
        return String(tiers?.[idx]?.name || '');
      } catch {
        return '';
      }
    },
    renderVisitHouseExterior: (houseData: any, isNight = false): HTMLCanvasElement | null => {
      try {
        const HT = (window as any).HouseTiers;
        const HP = (window as any).HousePxl;
        if (!HT || !HP || typeof HT.renderLot !== 'function' || !houseData || !houseData.built) return null;
        const maxTier = Array.isArray(HT.TIERS) && HT.TIERS.length ? HT.TIERS.length - 1 : 99;
        const tier = Math.max(0, Math.min(maxTier, Math.floor(Number(houseData.tier) || 0)));
        const tp = houseData.tpaint && typeof houseData.tpaint === 'object' ? houseData.tpaint : null;
        const resolvedPaint = tp
          ? { w: tp.w || 0, a: tp.a || 0, r: tp.r || 0 }
          : typeof HT.paintOf === 'function'
            ? HT.paintOf({ tier })
            : { w: 0, a: 0, r: 0 };
        const opts: any = {
          level: 0,
          style: houseData.style || 'pho',
          paint: Number(houseData.paint) || 1,
          pattern: houseData.pattern || 'plain',
          trim: Number(houseData.trim) || 3,
          roof: Number(houseData.roof) || 0,
          door: Number(houseData.door) || 0,
          fence: houseData.fence || 'picket',
          garden: houseData.garden && typeof houseData.garden === 'object' ? houseData.garden : {},
          env: 'none',
          tierHouse: HT.lotHouse,
          tier,
          tpaint: { [tier]: resolvedPaint },
          time: isNight ? 'night' : 'day',
          building: false,
        };
        const pxl = HT.renderLot(opts, 'built');
        if (!pxl) return null;
        const cvs = HP.toCanvas(pxl) as HTMLCanvasElement;
        const ctx = cvs?.getContext('2d');
        if (ctx) ctx.imageSmoothingEnabled = false;
        return cvs || null;
      } catch {
        return null;
      }
    },
    renderVisitHouseInterior: (
      houseData: any,
      isNight = false,
    ): { canvas: HTMLCanvasElement | null; pendingLazy: boolean } => {
      try {
        const HI = (window as any).HouseInterior;
        const HP = (window as any).HousePxl;
        if (!HI || !HI.snapshot || !houseData?.room) {
          return { canvas: null, pendingLazy: false };
        }
        let pendingLazy = false;
        try {
          if (typeof HI.lazyPending === 'function') {
            const pend = HI.lazyPending(houseData.room);
            if (Array.isArray(pend) && pend.length > 0) {
              pendingLazy = true;
            }
          }
        } catch {}
        const raw = HI.snapshot(houseData.room, { night: !!isNight });
        if (!raw) return { canvas: null, pendingLazy };
        const src: HTMLCanvasElement = raw.getContext ? raw : HP?.toCanvas?.(raw);
        if (!src || !src.width || !src.height) return { canvas: null, pendingLazy };
        const W = 680;
        const H = Math.max(260, Math.min(540, Math.round(src.height * Math.min(1.5, W / src.width)) + 28));
        const sc = Math.min((W - 24) / src.width, (H - 24) / src.height);
        const out = document.createElement('canvas');
        out.width = W;
        out.height = H;
        const ctx = out.getContext('2d');
        if (!ctx) return { canvas: src, pendingLazy };
        const gr = ctx.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, isNight ? '#241e3a' : '#fff7ea');
        gr.addColorStop(1, isNight ? '#171329' : '#f1e4ce');
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, W, H);
        ctx.imageSmoothingEnabled = sc < 1;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(
          src,
          Math.round((W - src.width * sc) / 2),
          Math.round((H - src.height * sc) / 2),
          Math.round(src.width * sc),
          Math.round(src.height * sc),
        );
        return { canvas: out, pendingLazy };
      } catch {
        return { canvas: null, pendingLazy: false };
      }
    },
    getVisitHouseStats: (houseData: any) => {
      try {
        const HI = (window as any).HouseInterior;
        const HS = (window as any).HouseScore;
        if (!HI?.summary || !HS || !houseData?.room) return null;
        const r = HI.summary(houseData.room);
        if (!r) return null;
        const ranks = HS.RANKS || [];
        const idx = Math.max(0, Math.min(ranks.length - 1, r.rankIdx | 0));
        const partLabels: Array<[string, string]> = [
          ['val', 'Giá trị'],
          ['tien', 'Công năng'],
          ['hop', 'Hợp lý'],
          ['lay', 'Bố cục'],
          ['style', 'Phong cách'],
          ['color', 'Phối màu'],
          ['mat', 'Chất liệu'],
          ['light', 'Ánh sáng'],
          ['alive', 'Sống động'],
          ['focal', 'Tâm điểm'],
          ['sets', 'Bộ sưu tập'],
          ['cap', 'Đẳng cấp'],
        ];
        const rooms = Math.max(1, r.rooms | 0);
        const pmax = HS.PART_MAX || {};
        const bars = partLabels.map(([k, name]) => ({
          k,
          name,
          v: Math.round((r.parts && r.parts[k]) || 0),
          p: pmax[k] ? Math.max(0, Math.min(1, ((r.parts && r.parts[k]) || 0) / (pmax[k] * rooms))) : 0,
        }));
        return {
          total: Math.round(Number(r.total) || 0),
          rank: ranks[idx] ? String(ranks[idx][1]) : 'Mộc mạc',
          rankIdx: idx,
          rankN: ranks.length || 8,
          grade: (HS.GRADE_ORDER && HS.GRADE_ORDER[r.gradeIdx | 0]) || 'D',
          gradeIdx: r.gradeIdx | 0,
          star: (Number(r.stars) || 0) / 10,
          rooms: r.rooms | 0,
          items: r.items | 0,
          cells: r.cells | 0,
          bonusPct: r.bonusPct | 0,
          bars,
        };
      } catch {
        return null;
      }
    },
    getVisitLotBounds: (eye: any) => getLotLogicalBounds(eye),
    getVisitLotCenterPanX: (eye: any) => getLotCenterPanX(eye),
    getVisitLotMaxPanX: (eye: any) => getLotMaxPanX(eye),
    hitTestVisitLot: (eye: any, cssX: number, cssY: number): boolean => {
      try {
        if (!eye || typeof eye.fromCss !== 'function') return false;
        const [wx, wy] = eye.fromCss(cssX, cssY);
        const b = getLotLogicalBounds(eye);
        return wx >= b.x0 - 4 && wx <= b.x0 + b.w + 2 && wy >= b.y0 - 8 && wy <= b.y0 + b.h + 24;
      } catch {
        return false;
      }
    },
    cropVisitHouseDoor: (eye: any): HTMLCanvasElement | null => {
      try {
        const HT = (window as any).HouseTiers;
        if (!HT || typeof HT.lotAnchors !== 'function') return null;
        const cache = getOrBuildVisitLotCache(eye);
        if (!cache || !cache.built || !cache.dayCanvas) return null;
        const tier = Math.max(0, Math.min(99, Math.floor(Number(eye?.visitHouseData?.tier) || 0)));
        const anc = HT.lotAnchors({ tier });
        if (!anc) return null;
        const a = 76;
        const o = 88;
        const dx = Math.round(anc.doorX - a / 2);
        const dy = Math.round(anc.base - o + 10);
        const out = document.createElement('canvas');
        out.width = a;
        out.height = o;
        const ctx = out.getContext('2d');
        if (!ctx) return null;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(cache.dayCanvas, dx, dy, a, o, 0, 0, a, o);
        return out;
      } catch {
        return null;
      }
    },
    getVisitDoorScreenPos: (eye: any, canvas: HTMLCanvasElement | null): { x: number; y: number } => {
      try {
        const HT = (window as any).HouseTiers;
        const rect = canvas?.getBoundingClientRect();
        if (!eye || !rect) {
          return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
        }
        const b = getLotLogicalBounds(eye);
        const tier = Math.max(0, Math.min(99, Math.floor(Number(eye?.visitHouseData?.tier) || 0)));
        const anc = HT && typeof HT.lotAnchors === 'function' ? HT.lotAnchors({ tier }) : null;
        const cache = getOrBuildVisitLotCache(eye);
        const artW = cache?.dayCanvas?.width || 640;
        const artH = cache?.dayCanvas?.height || 416;
        const fracX = anc ? anc.doorX / artW : 0.5;
        const fracY = anc ? anc.doorY / artH : 0.68;
        const wx = b.x0 + b.w * fracX;
        const wy = b.y0 + b.h * fracY;
        const k = Number(eye?.st?.k) || 2;
        const ox = Number(eye?.ox) || 0;
        const oy = Number(eye?.oy) || 0;
        const sx = rect.left + (wx + ox) * k;
        const sy = rect.top + (wy + oy) * k;
        return {
          x: Math.max(24, Math.min(window.innerWidth - 24, sx)),
          y: Math.max(24, Math.min(window.innerHeight - 24, sy)),
        };
      } catch {
        return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
      }
    },
    getVisitHouseIframeUrl: (houseData: any): string => {
      const HT = (window as any).HouseTiers;
      const tier = Math.max(0, Math.min(99, Math.floor(Number(houseData?.tier) || 0)));
      const lv = HT && typeof HT.roomLevel === 'function' ? HT.roomLevel(tier) : 0;
      return `/house.html?v=19&embed=1&scr=house&view=1&lv=${lv}&tier=${tier}`;
    },
    setVisitHomeView: (profile: any | null, isNight = false): boolean => {
      try {
        if (!profile || !profile.house || !profile.house.built) {
          return false;
        }
        const h = profile.house;
        const HT = (window as any).HouseTiers;
        const HIso = (window as any).HouseIso;
        const HProg = (window as any).HouseProgress;
        const tier = Math.max(0, Math.min(99, Math.floor(Number(h.tier) || 0)));
        const roomLv = HT && typeof HT.roomLevel === 'function' ? HT.roomLevel(tier) : 0;
        const tpMap: Record<number, any> = {};
        if (h.tpaint && typeof h.tpaint === 'object') {
          tpMap[tier] = { w: h.tpaint.w || 0, a: h.tpaint.a || 0, r: h.tpaint.r || 0 };
        }
        const lotObj = {
          owned: true,
          built: true,
          tier,
          style: h.style || 'pho',
          paint: Number(h.paint) || 1,
          pattern: h.pattern || 'plain',
          trim: Number(h.trim) || 3,
          roof: Number(h.roof) || 0,
          door: Number(h.door) || 0,
          fence: h.fence || 'picket',
          garden: h.garden && typeof h.garden === 'object' ? h.garden : {},
          tpaint: tpMap,
          d: { level: roomLv },
        };

        const unpackItemId = (rawId: string): string => {
          const s = String(rawId || '');
          if (HIso && (HIso.ITEMS?.[s] || HIso.WALL_ITEMS?.[s])) return s;
          const idx = s.lastIndexOf('-');
          if (idx > 0) {
            const alt = `${s.slice(0, idx)}~${s.slice(idx + 1)}`;
            if (HIso && (HIso.ITEMS?.[alt] || HIso.WALL_ITEMS?.[alt])) return alt;
          }
          return s;
        };

        const populateProgressCounts = (floors: any[], yardItems?: any[]) => {
          const counts: Record<string, number> = {};
          for (const fl of floors || []) {
            for (const it of fl?.items || []) {
              if (it && typeof it.id === 'string') {
                counts[it.id] = (counts[it.id] || 0) + 1;
              }
            }
          }
          for (const it of yardItems || []) {
            if (it && typeof it.id === 'string') {
              counts[it.id] = (counts[it.id] || 0) + 1;
            }
          }
          const p = HProg && typeof HProg.fresh === 'function' ? HProg.fresh() : { owned: {}, extra: {} };
          if (!p.owned || typeof p.owned !== 'object') p.owned = {};
          if (!p.extra || typeof p.extra !== 'object') p.extra = {};
          for (const [id, cnt] of Object.entries(counts)) {
            p.owned[id] = Math.max(Number(p.owned[id]) || 0, cnt);
            p.extra[id] = Math.max(Number(p.extra[id]) || 0, cnt);
          }
          if (HProg && typeof HProg.reconcile === 'function') {
            try {
              HProg.reconcile(p, counts);
            } catch {}
          }
          return p;
        };

        const buildDecorObj = () => {
          // Prefer full sanitized decor snapshot (all floors, string wall edges, yard, cats, full items)
          if (h.decor && typeof h.decor === 'object' && Array.isArray(h.decor.floors) && h.decor.floors.length > 0) {
            const dObj = JSON.parse(JSON.stringify(h.decor));
            dObj.scr = 'house';
            dObj.night = Boolean(isNight);
            if (!dObj.f || typeof dObj.f !== 'object') dObj.f = {};
            dObj.f.tier = tier;
            dObj.f.maxTier = tier;
            dObj.f.level = roomLv;
            if (!dObj.f.tpaint || Object.keys(dObj.f.tpaint).length === 0) {
              dObj.f.tpaint = tpMap;
            }
            if (!dObj.plot || !Array.isArray(dObj.plot.blocks) || dObj.plot.blocks.length === 0) {
              dObj.plot = { land: 0, blocks: [{ x: 0, y: 0, w: 8, h: 8 }] };
            }
            dObj.p = populateProgressCounts(dObj.floors, dObj.yard?.items);
            return dObj;
          }

          // Fallback: unpack legacy single-floor compact room snapshot
          const rm = h.room;
          if (!rm || !Array.isArray(rm.blocks) || rm.blocks.length === 0) return null;
          const cp: Record<string, number[]> = {};
          if (rm.cpz && typeof rm.cpz === 'object') {
            for (const [valsKey, cells] of Object.entries(rm.cpz)) {
              if (!Array.isArray(cells)) continue;
              const vals = valsKey.split(',').map(Number);
              for (const cell of cells) {
                cp[String(cell)] = vals;
              }
            }
          } else if (rm.cp && typeof rm.cp === 'object') {
            Object.assign(cp, rm.cp);
          }

          const items: any[] = [];
          for (const raw of Array.isArray(rm.items) ? rm.items : []) {
            if (!Array.isArray(raw) || raw.length < 4) continue;
            const id = unpackItemId(String(raw[0] || ''));
            if (!id) continue;
            if (typeof raw[1] === 'string' && raw[1].startsWith('W')) {
              const obj: any = {
                id,
                wall: raw[1].slice(1),
                slot: Number(raw[2]) || 0,
                at: Number(raw[3]) || 0,
                cw: Number(raw[4]) || 0,
                fabric: Number(raw[5]) || 0,
                wood: Number(raw[6]) || 0,
              };
              if (raw[7]) obj.ev = 1;
              items.push(obj);
            } else {
              items.push({
                id,
                i: Number(raw[1]) || 0,
                j: Number(raw[2]) || 0,
                rot: (Number(raw[3]) || 0) & 3,
                cw: Number(raw[4]) || 0,
                fabric: Number(raw[5]) || 0,
                wood: Number(raw[6]) || 0,
              });
            }
          }

          const floors = [
            {
              on: true,
              r: rm.r && typeof rm.r === 'object' ? rm.r : { wall: 0, wallpat: 0, floor: 0 },
              cp,
              plan: { e: rm.e && typeof rm.e === 'object' ? rm.e : {} },
              rt: rm.rt && typeof rm.rt === 'object' ? rm.rt : {},
              items,
            },
          ];

          return {
            scr: 'house',
            night: Boolean(isNight),
            f: {
              tier,
              maxTier: tier,
              level: roomLv,
              style: lotObj.style,
              paint: lotObj.paint,
              pattern: lotObj.pattern,
              trim: lotObj.trim,
              roof: lotObj.roof,
              door: lotObj.door,
              fence: lotObj.fence,
              garden: lotObj.garden,
              tpaint: tpMap,
            },
            plot: {
              land: Number(rm.land) || 0,
              blocks: rm.blocks.map((b: any) =>
                Array.isArray(b)
                  ? { x: Number(b[0]) || 0, y: Number(b[1]) || 0, w: Number(b[2]) || 6, h: Number(b[3]) || 6 }
                  : { x: 0, y: 0, w: 6, h: 6 },
              ),
            },
            floors,
            p: populateProgressCounts(floors),
          };
        };

        const clone = (v: any) => (v == null ? v : JSON.parse(JSON.stringify(v)));
        const shopTitle = String(profile.shopName || 'Chủ tiệm');
        const hostUid = String(profile.uid || '');
        const hostOwnerKey = profile.shop?.owner === 'chi' ? 'chi' : 'anh';
        const hostWardrobe = profile.shop?.wardrobe || null;

        (window as any).NetcoHomeView = {
          owner: () => shopTitle,
          ownerUid: () => hostUid,
          ownerKey: () => hostOwnerKey,
          wardrobe: () => clone(hostWardrobe),
          lot: () => clone(lotObj),
          decor: () => clone(buildDecorObj()),
          set: () => false,
          grant: () => false,
          coupons: () => 0,
          money: () => 0,
          freshHs: () => 0,
          normLot: (n: any) => n,
          payOp: async () => ({ ok: false, why: 'Đang xem nhà người khác' }),
          pull: async () => ({ ok: false, why: 'Đang xem nhà người khác' }),
        };
        return true;
      } catch {
        return false;
      }
    },
    renderHomeIcon: (_U: any, _size = 18) => null,
    renderHomeModal: () => null,
  };
}
