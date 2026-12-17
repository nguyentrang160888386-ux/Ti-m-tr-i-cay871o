// ============================================================================
// GAMEPLAY TUTORIAL HOST — SPOTLIGHT + TOOLTIP + ANTI-CONFLICT COORDINATOR
// - Reuses the Guild Tutorial parchment spotlight visual language (.ttc-gtut-*)
// - Guides Day 1 Market, Day 1 Shop, Level 2–8 Unlocks, Save/Giftcode/Feedback,
//   Tools/Decor/Upgrade Conditions, Level-Up Ready, and Investment features
// - Yields immediately to unexpected dialogs/story events so players never get stuck
// - Multi-device safe: horizontal + vertical scrollIntoView & clamped tooltip layout
// ============================================================================

import { isVisibleBlockingElementMetrics } from './guildLogic';
import {
  GAMEPLAY_TUTORIAL_COOLDOWN_MS,
  LOT_POST_PARTY_COOLDOWN_MS,
  SOFT_TUTORIAL_COOLDOWN_MS,
  type GameplayStepSpec,
  type GameplayTutLang,
  type GameplayTutorialId,
  type InvestEligibilityFlags,
  computeBaselineDoneTutorials,
  computeTooltipLayout,
  getGameplayTutorialById,
  pickNextGameplayTutorial,
  shouldYieldGuildTutorialToGameplay,
} from './gameplayTutorialLogic';

export interface GameplayTutRuntime {
  U: any;
  I: any;
  qf: any;
  L: any;
  H: { play: (id: string) => void };
  cB?: any;
  useCloudState?: () => any;
  lang?: string;
  shopLevel: number;
  shopDay: number;
  phase: string;
  shopOpened: boolean;
  cartCount: number;
  inGame: boolean;
  saveScopeKey: string;
  activeCustomerCount?: number;
  hasNextLevel?: boolean;
  canUpgradeNow?: boolean;
  investTabVisible?: boolean;
  investReady?: InvestEligibilityFlags;
  lotOwned?: boolean;
  lotBuilt?: boolean;
  canBuildLandNow?: boolean;
  housePartyActive?: boolean;
  hasDecorItems?: boolean;
  renderText?: (html: string) => any;
  markBuiltInTutorial?: (key: string) => void;
}

const STORAGE_PREFIX = 'ttc_gameplay_tut_v1:';
const subs = new Set<() => void>();

let activeTutId: GameplayTutorialId | null = null;
let activeStepIdx = 0;
let activeSaveKey = '';
let lastCompletedAt = 0;
let lastCompletedTutId: GameplayTutorialId | null = null;
let lastLotPhotoClosedAt = 0;
let wasLotPhotoOpen = false;
let tutorialPannedLotCamera = false;

interface LiveLotStateSnapshot {
  lotOwned: boolean;
  lotBuilt: boolean;
  canBuildLandNow: boolean;
  housePartyActive: boolean;
  hasDecorItems: boolean;
  lotPanelOpen: boolean;
  lotPhotoOpen: boolean;
  houseFrameOpen: boolean;
}

function isDomVisibleById(id: string): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.getElementById(id);
  return Boolean(el && el.isConnected && !el.hidden && el.style.display !== 'none');
}

function getLiveLotState(rtProps?: Partial<GameplayTutRuntime>): LiveLotStateSnapshot {
  const home = typeof window !== 'undefined' ? (window as any).__TTC_HOME : null;
  const live = typeof home?.getLotTutorialState === 'function' ? home.getLotTutorialState() : null;
  return {
    lotOwned: Boolean(live ? live.lotOwned : rtProps?.lotOwned),
    lotBuilt: Boolean(live ? live.lotBuilt : rtProps?.lotBuilt),
    canBuildLandNow: Boolean(live ? live.canBuildLandNow : rtProps?.canBuildLandNow),
    housePartyActive: Boolean(live ? live.housePartyActive : rtProps?.housePartyActive),
    hasDecorItems: Boolean(live ? live.hasDecorItems : rtProps?.hasDecorItems),
    lotPanelOpen: Boolean(live ? live.lotPanelOpen : isDomVisibleById('lot-panel')),
    lotPhotoOpen: Boolean(live ? live.lotPhotoOpen : isDomVisibleById('lot-photo')),
    houseFrameOpen: Boolean(live ? live.houseFrameOpen : home?.isHouseOpen?.() || isDomVisibleById('house-frame')),
  };
}

function syncLotPhotoClosedTimestamp(rtProps?: Partial<GameplayTutRuntime>): LiveLotStateSnapshot {
  const lot = getLiveLotState(rtProps);
  if (lot.lotPhotoOpen) {
    wasLotPhotoOpen = true;
  } else if (wasLotPhotoOpen) {
    wasLotPhotoOpen = false;
    lastLotPhotoClosedAt = Date.now();
  }
  return lot;
}

function restoreLotCameraIfNeeded(keepCamera = false, rtProps?: Partial<GameplayTutRuntime>): void {
  const didPan = tutorialPannedLotCamera;
  tutorialPannedLotCamera = false;
  if (!didPan || keepCamera) return;
  const lot = getLiveLotState(rtProps);
  if (
    lot.lotPanelOpen ||
    lot.houseFrameOpen ||
    lot.lotPhotoOpen ||
    (lot.lotBuilt && lot.housePartyActive)
  ) {
    return;
  }
  try {
    (window as any).__TTC_HOME?.setCameraOnLot?.(false);
  } catch {}
}

function emitChange(): void {
  subs.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
}

function notifyOverlaySync(): void {
  try {
    (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.();
  } catch {}
}

function normLang(raw?: string | null): GameplayTutLang {
  const s = String(raw || '').trim().toLowerCase();
  if (s.startsWith('en')) return 'en';
  if (s.startsWith('id')) return 'id';
  return 'vi';
}

function getFallbackLang(): GameplayTutLang {
  try {
    if (typeof document !== 'undefined' && document.documentElement?.lang) {
      return normLang(document.documentElement.lang);
    }
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('tiemtraicay.lang') || localStorage.getItem('ttc_lang');
      if (saved) return normLang(saved);
    }
  } catch {}
  return 'vi';
}

function pick3(lang: GameplayTutLang, text: { vi: string; en: string; id: string }): string {
  return lang === 'en' ? text.en : lang === 'id' ? text.id : text.vi;
}

interface StoredTutRecord {
  seeded: boolean;
  done: Record<string, boolean>;
  lastSoftGuideDay?: number;
}

function loadRecord(saveKey: string): StoredTutRecord | null {
  if (!saveKey) return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${saveKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.done && typeof parsed.done === 'object') {
      const lastSoft = Number(parsed.lastSoftGuideDay);
      return {
        seeded: Boolean(parsed.seeded),
        done: { ...parsed.done },
        lastSoftGuideDay: Number.isFinite(lastSoft) && lastSoft > 0 ? Math.floor(lastSoft) : 0,
      };
    }
  } catch {}
  return null;
}

function saveRecord(saveKey: string, rec: StoredTutRecord): void {
  if (!saveKey) return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${saveKey}`, JSON.stringify(rec));
  } catch {}
}

function ensureRecord(
  saveKey: string,
  day: number,
  level: number,
  extra?: { lotBuilt?: boolean; hasDecorItems?: boolean },
): StoredTutRecord {
  const existing = loadRecord(saveKey);
  if (existing && existing.seeded) return existing;
  const baseline = computeBaselineDoneTutorials({
    day,
    level,
    lotBuilt: extra?.lotBuilt,
    hasDecorItems: extra?.hasDecorItems,
  });
  const merged: StoredTutRecord = {
    seeded: true,
    done: { ...baseline, ...(existing?.done || {}) },
    lastSoftGuideDay: existing?.lastSoftGuideDay || 0,
  };
  saveRecord(saveKey, merged);
  return merged;
}

export function isGameplayTutorialActive(): boolean {
  return activeTutId !== null;
}

export function getActiveGameplayTutorialId(): GameplayTutorialId | null {
  return activeTutId;
}

export function dismissGameplayTutorialActive(opts?: { keepLotCamera?: boolean }): void {
  restoreLotCameraIfNeeded(Boolean(opts?.keepLotCamera));
  if (activeTutId !== null) {
    activeTutId = null;
    activeStepIdx = 0;
    emitChange();
  }
  notifyOverlaySync();
}

export function markGameplayTutorialDone(
  saveKey: string,
  tutId: GameplayTutorialId,
  day = 1,
  level = 1,
  opts?: { keepLotCamera?: boolean; lotBuilt?: boolean; hasDecorItems?: boolean },
): void {
  if (!saveKey) return;
  const rec = ensureRecord(saveKey, day, level, {
    lotBuilt: opts?.lotBuilt,
    hasDecorItems: opts?.hasDecorItems,
  });
  rec.done[tutId] = true;
  const spec = getGameplayTutorialById(tutId);
  if (spec?.category === 'guide') {
    rec.lastSoftGuideDay = Math.max(rec.lastSoftGuideDay || 0, Math.max(1, Math.floor(day)));
  }
  saveRecord(saveKey, rec);
  lastCompletedAt = Date.now();
  lastCompletedTutId = tutId;
  restoreLotCameraIfNeeded(Boolean(opts?.keepLotCamera), {
    lotBuilt: opts?.lotBuilt,
    hasDecorItems: opts?.hasDecorItems,
  });
  if (activeTutId === tutId) {
    activeTutId = null;
    activeStepIdx = 0;
    emitChange();
    notifyOverlaySync();
  }
}

export function shouldGuildTutorialYield(input: {
  saveKey: string;
  phase: string;
  day: number;
  level: number;
  shopOpened: boolean;
}): boolean {
  const rec = input.saveKey ? loadRecord(input.saveKey) : null;
  const shopDay1Done = rec ? Boolean(rec.done.shop_day1) : input.day > 1;
  const msSinceDone = lastCompletedAt > 0 ? Date.now() - lastCompletedAt : Number.POSITIVE_INFINITY;
  return shouldYieldGuildTutorialToGameplay({
    gameplayTutorialActive: isGameplayTutorialActive(),
    phase: input.phase,
    day: input.day,
    shopOpened: input.shopOpened,
    shopDay1Done,
    msSinceLastGameplayTutDone: msSinceDone,
  });
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  radius: number;
}

function measureTarget(el: HTMLElement | null, pad = 6): SpotlightRect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  const vw = window.innerWidth || 360;
  const vh = window.innerHeight || 640;
  if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return null;

  // Clip spotlight rect cleanly inside its scroll container (e.g. .sheet-body or .tabs) if applicable
  let visLeft = r.left;
  let visRight = r.right;
  let visTop = r.top;
  let visBottom = r.bottom;
  const scrollHost = el.closest('.sheet-body, .tabs') as HTMLElement | null;
  if (scrollHost && scrollHost !== el) {
    const sr = scrollHost.getBoundingClientRect();
    if (sr.width > 0 && sr.height > 0) {
      visLeft = Math.max(visLeft, sr.left);
      visRight = Math.min(visRight, sr.right);
      visTop = Math.max(visTop, sr.top);
      visBottom = Math.min(visBottom, sr.bottom);
    }
  }
  if (visRight - visLeft < 8 || visBottom - visTop < 8) return null;

  const left = Math.max(2, Math.floor(visLeft - pad));
  const top = Math.max(2, Math.floor(visTop - pad));
  const right = Math.min(vw - 2, Math.ceil(visRight + pad));
  const maxAllowedH = Math.max(88, Math.floor(vh * 0.54));
  const rawBottom = Math.min(vh - 2, Math.ceil(visBottom + pad));
  const bottom = Math.min(rawBottom, top + maxAllowedH);
  const computedRadius = parseFloat(window.getComputedStyle(el).borderRadius || '10') || 10;
  return {
    left,
    top,
    width: Math.max(24, right - left),
    height: Math.max(24, bottom - top),
    right,
    bottom,
    radius: clamp(Math.round(computedRadius + 4), 10, 22),
  };
}

function isGuildTutorialActiveNow(): boolean {
  try {
    return Boolean((window as any).__TTC_GUILD_TUT?.isActive?.());
  } catch {
    return false;
  }
}

function hasUnexpectedBlockingUi(allowedDialogs: string[] = []): boolean {
  if (typeof document === 'undefined') return true;
  if (isGuildTutorialActiveNow()) return true;
  if ((window as any).__TTC_GUILD?.isOpen?.()) return true;
  if ((window as any).__TTC_VISIT?.isOpen?.()) return true;
  if ((window as any).NetcoTemple?.isOpen?.()) return true;

  const allowLotPanel = allowedDialogs.some((s) => s.includes('#lot-panel'));
  if ((window as any).__TTC_HOME?.isHouseOpen?.() || isDomVisibleById('house-frame')) return true;
  if (!allowLotPanel && ((window as any).__TTC_HOME?.isModalOpen?.() || isDomVisibleById('lot-panel'))) {
    return true;
  }

  // Check overlay sync ignoring gameplay & guild tutorial flags
  const allowSheet = allowedDialogs.some((s) => s.includes('sheet') || s.includes('bargain'));
  const allowPop = allowedDialogs.some((s) => s.includes('#hl-pop'));
  if (
    !allowSheet &&
    (window as any).__TTC_OVERLAY_SYNC?.isShopOverlayPaused?.({
      guildTutorialActive: false,
      gameplayTutorialActive: false,
      ...(allowLotPanel ? { lotOpen: false } : {}),
    })
  ) {
    return true;
  }

  const blockerSel = [
    '[role="dialog"]',
    '[role="alertdialog"]',
    '[aria-modal="true"]',
    '.modal-wrap',
    '.ev-wrap',
    '.pk-wrap',
    '.serve-sheet',
    '.serve-block',
    '.sheet-wrap',
    '.bk-app-layer',
    '.cg-screen',
    '.ps-modal-backdrop',
    '.vst-backdrop',
    '.vst-world',
    '.ttc-gd-root',
    '.ttc-bag-backdrop',
    '.ttc-xmas-backdrop',
    '.ttc-lixi-backdrop',
    '.ttc-lb-root',
    '.ttc-nt-root',
    '.ttc-vs-root',
    '.ttc-cp-root',
    '.ttc-fr-root',
    '.ttc-ar-root',
    '.ttc-xm-root',
    '#hl-pop',
    '#ttc-buff-pop',
    '#lot-panel',
    '#lot-photo',
    '#house-frame',
    '.netco-hp-wrap',
  ].join(', ');

  const nodes = document.querySelectorAll(blockerSel);
  for (let i = 0; i < nodes.length; i += 1) {
    const el = nodes[i];
    if (!(el instanceof HTMLElement)) continue;
    if (el.closest('.ttc-gtut-layer')) continue;
    if (allowPop && (el.id === 'hl-pop' || el.closest('#hl-pop'))) continue;
    if (
      allowedDialogs.length > 0 &&
      allowedDialogs.some((sel) => {
        try {
          return el.matches(sel) || Boolean(el.closest(sel));
        } catch {
          return false;
        }
      })
    ) {
      continue;
    }

    const cs = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    if (
      isVisibleBlockingElementMetrics({
        insideTutorialLayer: false,
        display: cs.display,
        visibility: cs.visibility,
        opacity: cs.opacity,
        width: rect.width,
        height: rect.height,
      })
    ) {
      return true;
    }
  }
  return false;
}

function queryStepTarget(step: GameplayStepSpec): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const pickVisible = (sel?: string): HTMLElement | null => {
    if (!sel) return null;
    try {
      const list = document.querySelectorAll(sel);
      for (let i = 0; i < list.length; i += 1) {
        const el = list[i];
        if (!(el instanceof HTMLElement)) continue;
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) <= 0.02) {
          continue;
        }
        const r = el.getBoundingClientRect();
        if (r.width > 4 && r.height > 4) return el;
      }
    } catch {}
    return null;
  };
  return pickVisible(step.selector) || pickVisible(step.fallbackSelector);
}

function scrollTargetIntoViewBothAxes(target: HTMLElement): void {
  const vw = window.innerWidth || 360;
  const vh = window.innerHeight || 640;
  const r = target.getBoundingClientRect();
  let needsScroll =
    r.top < 14 || r.bottom > vh - 14 || r.left < 14 || r.right > vw - 14;

  const scrollHost = target.closest('.sheet-body, .tabs') as HTMLElement | null;
  if (!needsScroll && scrollHost && scrollHost !== target) {
    const sr = scrollHost.getBoundingClientRect();
    if (
      r.top < sr.top + 6 ||
      r.bottom > sr.bottom - 6 ||
      r.left < sr.left + 6 ||
      r.right > sr.right - 6
    ) {
      needsScroll = true;
    }
  }

  if (needsScroll) {
    try {
      target.scrollIntoView({
        block: 'center',
        inline: 'center',
        behavior: 'instant' as ScrollBehavior,
      });
    } catch {
      try {
        target.scrollIntoView({ block: 'center', inline: 'center' });
      } catch {}
    }
  }
}

function renderArrowIcon(U: any, cB: any) {
  if (cB) {
    return U(cB, { id: 'arrowDown', size: 22 });
  }
  return U('span', { class: 'ttc-gtut-arrow-fallback', children: '▼' });
}

function renderGameplayTutorialHost(rt: GameplayTutRuntime) {
  const { U, I, qf, L, H, cB } = rt;
  const lang = normLang(rt.lang || getFallbackLang());
  const inGame = Boolean(rt.inGame);
  const phase = String(rt.phase || '');
  const day = Math.max(1, Math.floor(Number(rt.shopDay) || 1));
  const level = Math.max(1, Math.floor(Number(rt.shopLevel) || 1));
  const shopOpened = Boolean(rt.shopOpened);
  const cartCount = Math.max(0, Math.floor(Number(rt.cartCount) || 0));
  const activeCustomerCount = Math.max(0, Math.floor(Number(rt.activeCustomerCount) || 0));
  const hasNextLevel = Boolean(rt.hasNextLevel);
  const canUpgradeNow = Boolean(rt.canUpgradeNow);
  const investTabVisible = Boolean(rt.investTabVisible);
  const investReady: InvestEligibilityFlags = rt.investReady || {};
  const lotOwned = Boolean(rt.lotOwned);
  const lotBuilt = Boolean(rt.lotBuilt);
  const canBuildLandNow = Boolean(rt.canBuildLandNow);
  const housePartyActive = Boolean(rt.housePartyActive);
  const hasDecorItems = Boolean(rt.hasDecorItems);
  const saveKey = String(rt.saveScopeKey || '').trim();

  const [, setTick] = I(0);
  const [rect, setRect] = I(null as SpotlightRect | null);
  const [noteHeight, setNoteHeight] = I(108);
  const noteRef = L(null as HTMLElement | null);
  const scrolledStepRef = L('');
  const missingSinceRef = L(0);
  const stepEnteredAtRef = L(0);
  const cartAtStepStartRef = L(0);
  const levelAtTutStartRef = L(1);
  const tiemSeenOpenRef = L(false);
  const lotPanelSeenOpenRef = L(false);
  const latestPropsRef = L({
    inGame,
    phase,
    day,
    level,
    shopOpened,
    cartCount,
    activeCustomerCount,
    hasNextLevel,
    canUpgradeNow,
    investTabVisible,
    investReady,
    lotOwned,
    lotBuilt,
    canBuildLandNow,
    housePartyActive,
    hasDecorItems,
    saveKey,
  });
  latestPropsRef.current = {
    inGame,
    phase,
    day,
    level,
    shopOpened,
    cartCount,
    activeCustomerCount,
    hasNextLevel,
    canUpgradeNow,
    investTabVisible,
    investReady,
    lotOwned,
    lotBuilt,
    canBuildLandNow,
    housePartyActive,
    hasDecorItems,
    saveKey,
  };

  // Subscribe to module-level state changes
  qf(() => {
    const fn = () => setTick((n: number) => n + 1);
    subs.add(fn);
    return () => subs.delete(fn);
  }, []);

  // Track #lot-photo closing smoothly even when no tutorial is currently active
  qf(() => {
    if (!inGame) {
      wasLotPhotoOpen = false;
      return;
    }
    const iv = window.setInterval(() => {
      syncLotPhotoClosedTimestamp(latestPropsRef.current);
    }, 350);
    return () => window.clearInterval(iv);
  }, [inGame]);

  // Reset active tutorial if save/phase changes away from the active tutorial's phase
  qf(() => {
    if (!inGame || !saveKey) {
      if (activeTutId !== null) dismissGameplayTutorialActive();
      return;
    }
    const lotState = getLiveLotState(latestPropsRef.current);
    ensureRecord(saveKey, day, level, {
      lotBuilt: lotState.lotBuilt,
      hasDecorItems: lotState.hasDecorItems,
    });
    if (activeTutId) {
      const spec = getGameplayTutorialById(activeTutId);
      if (!spec || spec.phase !== phase || activeSaveKey !== saveKey) {
        dismissGameplayTutorialActive();
      }
    }
  }, [inGame, saveKey, phase, day, level]);

  // Trigger loop: check if a new gameplay tutorial should start
  qf(() => {
    if (!inGame || !saveKey) return;
    let alive = true;
    const tryStart = () => {
      if (!alive || activeTutId !== null) return;
      const cur = latestPropsRef.current;
      if (!cur.inGame || !cur.saveKey) return;
      const lotState = syncLotPhotoClosedTimestamp(cur);
      const sinceDone = lastCompletedAt > 0 ? Date.now() - lastCompletedAt : Number.POSITIVE_INFINITY;
      if (sinceDone < GAMEPLAY_TUTORIAL_COOLDOWN_MS) return;
      if (hasUnexpectedBlockingUi([])) return;

      const rec = ensureRecord(cur.saveKey, cur.day, cur.level, {
        lotBuilt: lotState.lotBuilt,
        hasDecorItems: lotState.hasDecorItems,
      });
      const next = pickNextGameplayTutorial({
        inGame: cur.inGame,
        phase: cur.phase,
        day: cur.day,
        level: cur.level,
        shopOpened: cur.shopOpened,
        guildTutorialActive: isGuildTutorialActiveNow(),
        doneMap: rec.done,
        activeCustomerCount: cur.activeCustomerCount,
        hasNextLevel: cur.hasNextLevel,
        canUpgradeNow: cur.canUpgradeNow,
        investTabVisible: cur.investTabVisible,
        investReady: cur.investReady,
        lastSoftGuideDay: rec.lastSoftGuideDay,
        lotOwned: lotState.lotOwned,
        lotBuilt: lotState.lotBuilt,
        canBuildLandNow: lotState.canBuildLandNow,
        housePartyActive: lotState.housePartyActive,
        hasDecorItems: lotState.hasDecorItems,
        houseFrameOpen: lotState.houseFrameOpen,
      });
      if (!next) return;

      // Extra breathing room before starting a soft informational guide or post-level6/post-party house prompts
      if (next.category === 'guide' && sinceDone < SOFT_TUTORIAL_COOLDOWN_MS) return;
      if (
        next.id === 'guide_lot_build_ready' &&
        lastCompletedTutId === 'unlock_lv6_branch' &&
        sinceDone < SOFT_TUTORIAL_COOLDOWN_MS
      ) {
        return;
      }
      if (next.id === 'guide_house_enter') {
        const sincePhotoClosed =
          lastLotPhotoClosedAt > 0 ? Date.now() - lastLotPhotoClosedAt : Number.POSITIVE_INFINITY;
        if (sinceDone < LOT_POST_PARTY_COOLDOWN_MS || sincePhotoClosed < LOT_POST_PARTY_COOLDOWN_MS) {
          return;
        }
      }

      // Verify first usable step target is mounted before taking over
      let startIdx = 0;
      while (startIdx < next.steps.length) {
        const st = next.steps[startIdx];
        const target = queryStepTarget(st);
        if (target) break;
        if (st.optionalIfMissing) {
          startIdx += 1;
          continue;
        }
        return; // Wait until target mounts
      }
      if (startIdx >= next.steps.length) {
        markGameplayTutorialDone(cur.saveKey, next.id, cur.day, cur.level, {
          lotBuilt: lotState.lotBuilt,
          hasDecorItems: lotState.hasDecorItems,
        });
        return;
      }

      if (next.steps[startIdx]?.virtualTarget) {
        try {
          (window as any).__TTC_HOME?.setCameraOnLot?.(true);
          tutorialPannedLotCamera = true;
        } catch {}
      } else {
        tutorialPannedLotCamera = false;
      }

      activeTutId = next.id;
      activeStepIdx = startIdx;
      activeSaveKey = cur.saveKey;
      scrolledStepRef.current = '';
      missingSinceRef.current = 0;
      stepEnteredAtRef.current = Date.now();
      cartAtStepStartRef.current = cur.cartCount;
      levelAtTutStartRef.current = cur.level;
      tiemSeenOpenRef.current = Boolean(document.querySelector('.tiem-sheet'));
      lotPanelSeenOpenRef.current = lotState.lotPanelOpen;
      emitChange();
      notifyOverlaySync();
    };

    const t1 = window.setTimeout(tryStart, 650);
    const iv = window.setInterval(tryStart, 900);
    return () => {
      alive = false;
      window.clearTimeout(t1);
      window.clearInterval(iv);
    };
  }, [
    inGame,
    saveKey,
    phase,
    day,
    level,
    shopOpened,
    canUpgradeNow,
    hasNextLevel,
    investTabVisible,
    lotOwned,
    lotBuilt,
    canBuildLandNow,
    housePartyActive,
    hasDecorItems,
  ]);

  const finishActive = (tutId: GameplayTutorialId, opts?: { keepLotCamera?: boolean }) => {
    const cur = latestPropsRef.current;
    const lotState = getLiveLotState(cur);
    if (tutId === 'market_day1') {
      rt.markBuiltInTutorial?.('market_intro');
      rt.markBuiltInTutorial?.('bargain_intro');
    } else if (tutId === 'shop_day1') {
      rt.markBuiltInTutorial?.('panel_intro');
    }
    markGameplayTutorialDone(cur.saveKey, tutId, cur.day, cur.level, {
      keepLotCamera: opts?.keepLotCamera,
      lotBuilt: lotState.lotBuilt,
      hasDecorItems: lotState.hasDecorItems,
    });
  };

  const advanceStep = (
    fromStep: GameplayStepSpec,
    tutId: GameplayTutorialId,
    nextIdx: number,
    opts?: { keepLotCamera?: boolean },
  ) => {
    const spec = getGameplayTutorialById(tutId);
    if (!spec) {
      dismissGameplayTutorialActive(opts);
      return;
    }

    if (fromStep.closeSheetOnNext && typeof document !== 'undefined') {
      const closeBtn = document.querySelector(
        '.sheet.panel-sheet .sheet-head button',
      ) as HTMLElement | null;
      if (closeBtn) {
        try {
          closeBtn.click();
        } catch {}
      }
    }

    let idx = nextIdx;
    while (idx < spec.steps.length) {
      const candidate = spec.steps[idx];
      if (
        candidate.autoAdvanceIfTabActive &&
        document.querySelector(`.tiem-tabs [data-tab="${candidate.autoAdvanceIfTabActive}"].active`)
      ) {
        idx += 1;
        continue;
      }
      if (candidate.optionalIfMissing && !queryStepTarget(candidate)) {
        if (candidate.id === 'sh_arrange' && document.querySelector('.open-sign')) {
          idx += 1;
          continue;
        }
        if (candidate.id === 'sh_open_door' && latestPropsRef.current.shopOpened) {
          idx += 1;
          continue;
        }
      }
      break;
    }

    if (idx >= spec.steps.length) {
      finishActive(tutId, opts);
      return;
    }

    activeStepIdx = idx;
    scrolledStepRef.current = '';
    missingSinceRef.current = 0;
    stepEnteredAtRef.current = Date.now();
    cartAtStepStartRef.current = latestPropsRef.current.cartCount;
    emitChange();
  };

  // Allow desktop/keyboard Escape to dismiss active tutorial cleanly so players are never stuck
  qf(() => {
    if (!activeTutId) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && activeTutId) {
        finishActive(activeTutId);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [activeTutId]);

  // Live step progression, blocker yielding, and spotlight tracking
  qf(() => {
    if (!activeTutId) {
      setRect(null);
      return;
    }
    let alive = true;

    const sync = () => {
      if (!alive || !activeTutId) return;
      const spec = getGameplayTutorialById(activeTutId);
      if (!spec) {
        dismissGameplayTutorialActive();
        return;
      }
      const cur = latestPropsRef.current;
      if (!cur.inGame || cur.phase !== spec.phase) {
        dismissGameplayTutorialActive();
        return;
      }

      // Dynamic validity guards for level-up ready & requirements guides
      if (spec.id === 'guide_level_up_ready') {
        if (cur.level > levelAtTutStartRef.current) {
          finishActive(spec.id);
          return;
        }
        if (!cur.canUpgradeNow) {
          // Player spent money or lost eligibility before upgrading -> dismiss softly so it can trigger again later
          dismissGameplayTutorialActive();
          return;
        }
      }
      if (spec.id === 'guide_shop_tools_decor_reqs' && activeStepIdx === 0 && cur.canUpgradeNow) {
        dismissGameplayTutorialActive();
        return;
      }

      // Dynamic validity & live state progression for Land & House tutorials
      const lotState = syncLotPhotoClosedTimestamp(cur);
      if (lotState.lotPanelOpen) {
        lotPanelSeenOpenRef.current = true;
      }

      if (spec.id === 'guide_lot_intro') {
        if (lotState.lotBuilt || lotState.canBuildLandNow) {
          dismissGameplayTutorialActive();
          return;
        }
        if (lotState.lotPanelOpen) {
          finishActive(spec.id, { keepLotCamera: true });
          return;
        }
      } else if (spec.id === 'guide_lot_build_ready') {
        if (lotState.lotBuilt) {
          finishActive(spec.id, { keepLotCamera: true });
          return;
        }
        if (!lotState.canBuildLandNow) {
          dismissGameplayTutorialActive();
          return;
        }
        if (activeStepIdx === 0 && lotState.lotPanelOpen) {
          advanceStep(spec.steps[0], spec.id, lotState.lotOwned ? 2 : 1, { keepLotCamera: true });
          return;
        }
        if (activeStepIdx === 1 && lotState.lotOwned) {
          advanceStep(spec.steps[1], spec.id, 2, { keepLotCamera: true });
          return;
        }
      } else if (spec.id === 'guide_house_tan_gia') {
        if (!lotState.lotBuilt) {
          dismissGameplayTutorialActive();
          return;
        }
        if (!lotState.housePartyActive) {
          finishActive(spec.id, { keepLotCamera: true });
          return;
        }
      } else if (spec.id === 'guide_house_enter') {
        if (!lotState.lotBuilt || lotState.housePartyActive || lotState.hasDecorItems) {
          finishActive(spec.id, { keepLotCamera: lotState.houseFrameOpen || lotState.lotPhotoOpen });
          return;
        }
        if (lotState.houseFrameOpen) {
          finishActive(spec.id, { keepLotCamera: true });
          return;
        }
        if (activeStepIdx === 0 && lotState.lotPanelOpen) {
          advanceStep(spec.steps[0], spec.id, 1, { keepLotCamera: true });
          return;
        }
      }

      const step = spec.steps[activeStepIdx];
      if (!step) {
        finishActive(spec.id);
        return;
      }

      // Ensure camera glides smoothly to the House Lot for street-canvas virtual targets
      if (step.virtualTarget) {
        const home = (window as any).__TTC_HOME;
        if (home && !home.isCameraOnLot?.()) {
          try {
            home.setCameraOnLot?.(true);
            tutorialPannedLotCamera = true;
          } catch {}
        }
      }

      // 1. Auto-advance checks for TIỆM sheet, #lot-panel & tab-driven tutorials
      const tiemOpen = Boolean(document.querySelector('.tiem-sheet'));
      if (tiemOpen) {
        tiemSeenOpenRef.current = true;
      }
      if (step.autoAdvanceOnTiemOpen && tiemOpen) {
        advanceStep(step, spec.id, activeStepIdx + 1);
        return;
      }
      if (step.requiresTiemSheet) {
        if (!tiemOpen) {
          const elapsed = Date.now() - stepEnteredAtRef.current;
          if (tiemSeenOpenRef.current && elapsed > 220) {
            // Player manually closed the TIỆM sheet -> finish cleanly so they never get trapped
            finishActive(spec.id);
            return;
          }
          if (!tiemSeenOpenRef.current && elapsed > 1400) {
            finishActive(spec.id);
            return;
          }
          setRect(null);
          return;
        }
        if (
          step.autoAdvanceIfTabActive &&
          document.querySelector(`.tiem-tabs [data-tab="${step.autoAdvanceIfTabActive}"].active`)
        ) {
          advanceStep(step, spec.id, activeStepIdx + 1);
          return;
        }
      }
      if (step.requiresLotPanel) {
        if (!lotState.lotPanelOpen) {
          const elapsed = Date.now() - stepEnteredAtRef.current;
          if (lotPanelSeenOpenRef.current && elapsed > 220) {
            finishActive(spec.id);
            return;
          }
          if (!lotPanelSeenOpenRef.current && elapsed > 1400) {
            finishActive(spec.id);
            return;
          }
          setRect(null);
          return;
        }
      }

      // 2. Auto-advance checks for Day 1 Market, Day 1 Shop, and Utility popups
      if (spec.id === 'market_day1') {
        const bargainOpen = Boolean(document.querySelector('.mk-bargain-sheet'));
        if (step.id === 'mk_pick_fruit') {
          if (cur.cartCount > 0 && !bargainOpen) {
            advanceStep(step, spec.id, spec.steps.length - 1);
            return;
          }
          if (bargainOpen) {
            advanceStep(step, spec.id, activeStepIdx + 1);
            return;
          }
        } else if (step.id === 'mk_qty' || step.id === 'mk_haggle') {
          if (!bargainOpen) {
            if (cur.cartCount > 0) {
              advanceStep(step, spec.id, spec.steps.length - 1);
            } else {
              advanceStep(step, spec.id, 1);
            }
            return;
          }
          if (
            document.querySelector('.mk-bs-walked, .mk-bs-walked-actions') ||
            cur.cartCount > cartAtStepStartRef.current
          ) {
            setRect(null);
            return;
          }
        } else if (step.id === 'mk_buy') {
          if (cur.cartCount > cartAtStepStartRef.current || cur.cartCount > 0) {
            if (!bargainOpen) {
              advanceStep(step, spec.id, activeStepIdx + 1);
              return;
            }
            setRect(null);
            return;
          }
          if (!bargainOpen) {
            advanceStep(step, spec.id, 1);
            return;
          }
          if (document.querySelector('.mk-bs-walked, .mk-bs-walked-actions')) {
            setRect(null);
            return;
          }
        }
      }

      if (spec.id === 'shop_day1') {
        if (cur.shopOpened) {
          finishActive(spec.id);
          return;
        }
        const priceBoardOpen = Boolean(document.querySelector('.price-board'));
        if (step.id === 'sh_arrange') {
          if (!document.querySelector('.crate-btn') && document.querySelector('.open-sign')) {
            advanceStep(step, spec.id, activeStepIdx + 1);
            return;
          }
        } else if (step.id === 'sh_open_pricing') {
          if (priceBoardOpen) {
            advanceStep(step, spec.id, activeStepIdx + 1);
            return;
          }
        } else if (step.id === 'sh_adjust_price') {
          if (!priceBoardOpen) {
            advanceStep(step, spec.id, activeStepIdx + 1);
            return;
          }
        }
      }

      if (spec.id === 'unlock_lotto' || spec.id === 'unlock_lv4_app') {
        const popOpen = Boolean(document.querySelector('#hl-pop'));
        if (step.selector === '#hl-more' && popOpen) {
          advanceStep(step, spec.id, activeStepIdx + 1);
          return;
        }
        if (
          (step.selector === '[data-tut="tile-lotto"]' ||
            step.selector === '[data-tut="tile-temple"]') &&
          !popOpen
        ) {
          const elapsed = Date.now() - stepEnteredAtRef.current;
          if (elapsed > 260) {
            finishActive(spec.id);
            return;
          }
        }
      }

      // 3. Yield immediately if an unexpected blocking dialog/story event/confirm modal is visible
      if (hasUnexpectedBlockingUi(step.allowedDialogs || [])) {
        setRect(null);
        return;
      }

      // 4. Locate and measure target element (supporting street-canvas virtual targets)
      if (step.virtualTarget) {
        const home = (window as any).__TTC_HOME;
        if (home?.isCameraPanningToLot?.()) {
          missingSinceRef.current = 0;
          setRect(null);
          return;
        }
        const vRect = home?.getLotSpotlightRect?.(step.virtualTarget) || null;
        if (vRect) {
          missingSinceRef.current = 0;
          setRect(vRect);
          return;
        }
        if (!missingSinceRef.current) missingSinceRef.current = Date.now();
        setRect(null);
        if (Date.now() - missingSinceRef.current > 2400) {
          advanceStep(step, spec.id, activeStepIdx + 1);
        }
        return;
      }

      const target = queryStepTarget(step);
      if (!target) {
        if (!missingSinceRef.current) missingSinceRef.current = Date.now();
        setRect(null);
        const waitMs = Date.now() - missingSinceRef.current;
        if (step.optionalIfMissing && waitMs > 450) {
          advanceStep(step, spec.id, activeStepIdx + 1);
        } else if (waitMs > 2400) {
          // Never hang waiting forever for a missing element
          advanceStep(step, spec.id, activeStepIdx + 1);
        }
        return;
      }

      missingSinceRef.current = 0;

      // Auto-scroll target into view (both vertically & horizontally) once per step
      const stepKey = `${spec.id}:${step.id}`;
      if (scrolledStepRef.current !== stepKey) {
        scrolledStepRef.current = stepKey;
        scrollTargetIntoViewBothAxes(target);
      }

      const measured = measureTarget(target, 6);
      setRect(measured);
    };

    sync();
    const raf = window.requestAnimationFrame(sync);
    const iv = window.setInterval(sync, 120);
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, true);

    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
      window.clearInterval(iv);
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [
    activeTutId,
    activeStepIdx,
    phase,
    shopOpened,
    cartCount,
    level,
    canUpgradeNow,
    lotOwned,
    lotBuilt,
    canBuildLandNow,
    housePartyActive,
    hasDecorItems,
  ]);

  // Listen for clicks on target element for action_or_ack steps so tapping the button completes cleanly
  qf(() => {
    if (!activeTutId) return;
    const spec = getGameplayTutorialById(activeTutId);
    const step = spec?.steps[activeStepIdx];
    if (!spec || !step || step.mode !== 'action_or_ack') return;

    const onDocClick = (ev: MouseEvent) => {
      if (activeTutId !== spec.id) return;
      const target = queryStepTarget(step);
      if (!target) return;
      const node = ev.target as Node | null;
      if (node && (node === target || target.contains(node))) {
        // Complete synchronously in capture phase BEFORE target onClick opens a modal/form.
        // Do NOT close the sheet when the user intentionally clicked an inside-sheet CTA
        // (e.g. clicking Báo lỗi/Góp ý, Ngân hàng, or Nâng cấp tiệm).
        const stepWithoutAutoClose: GameplayStepSpec = { ...step, closeSheetOnNext: false };
        const keepLotCamera = Boolean(
          step.virtualTarget || step.id === 'lot_build_construct' || step.id === 'lot_enter_btn',
        );
        advanceStep(stepWithoutAutoClose, spec.id, activeStepIdx + 1, { keepLotCamera });
      }
    };

    document.addEventListener('click', onDocClick, true);
    return () => document.removeEventListener('click', onDocClick, true);
  }, [activeTutId, activeStepIdx]);

  // Measure tooltip height for smart above/below placement
  qf(() => {
    if (!activeTutId || !rect) return;
    const measureNote = () => {
      const h = Math.round(noteRef.current?.offsetHeight || 0);
      if (h > 40 && Math.abs(h - noteHeight) > 2) {
        setNoteHeight(h);
      }
    };
    measureNote();
    const raf = window.requestAnimationFrame(measureNote);
    return () => window.cancelAnimationFrame(raf);
  }, [activeTutId, activeStepIdx, rect?.top, rect?.bottom, lang]);

  if (!activeTutId || !inGame || !rect) return null;
  const spec = getGameplayTutorialById(activeTutId);
  const step = spec?.steps[activeStepIdx];
  if (!spec || !step) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const layout = computeTooltipLayout({
    rect,
    viewportW: vw,
    viewportH: vh,
    noteHeight,
  });

  const msgHtml = pick3(lang, step.text);
  const totalSteps = spec.steps.length;
  const isLastStep = activeStepIdx >= totalSteps - 1;
  const stepLabel = `${activeStepIdx + 1} / ${totalSteps}`;

  const lblSkip = lang === 'en' ? 'Skip' : lang === 'id' ? 'Lewati' : 'Bỏ qua';
  const lblNext = lang === 'en' ? 'Next' : lang === 'id' ? 'Lanjut' : 'Tiếp';
  const lblGotIt = lang === 'en' ? 'Got it' : lang === 'id' ? 'Mengerti' : 'Đã hiểu';

  const blockOutside = (ev: any) => {
    ev.stopPropagation();
    ev.preventDefault();
  };

  return U('div', {
    class: 'ttc-gtut-layer ttc-gptut-layer',
    'aria-live': 'polite',
    children: [
      // 4 click-blocking shields surrounding the spotlight cutout
      U('div', {
        class: 'ttc-gtut-shield',
        style: { left: 0, top: 0, right: 0, height: `${rect.top}px` },
        onPointerDown: blockOutside,
        onClick: blockOutside,
      }),
      U('div', {
        class: 'ttc-gtut-shield',
        style: { left: 0, top: `${rect.bottom}px`, right: 0, bottom: 0 },
        onPointerDown: blockOutside,
        onClick: blockOutside,
      }),
      U('div', {
        class: 'ttc-gtut-shield',
        style: { left: 0, top: `${rect.top}px`, width: `${rect.left}px`, height: `${rect.height}px` },
        onPointerDown: blockOutside,
        onClick: blockOutside,
      }),
      U('div', {
        class: 'ttc-gtut-shield',
        style: { left: `${rect.right}px`, top: `${rect.top}px`, right: 0, height: `${rect.height}px` },
        onPointerDown: blockOutside,
        onClick: blockOutside,
      }),

      // Spotlight hole cutout
      U('div', {
        class: 'ttc-gtut-hole',
        'aria-hidden': 'true',
        style: {
          left: `${rect.left}px`,
          top: `${rect.top}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          borderRadius: `${rect.radius}px`,
        },
      }),

      // Parchment tutorial note with step indicator, Next/Got it, and Skip
      U('div', {
        ref: noteRef,
        class: 'paper paper-tape tut ttc-gtut-note',
        role: 'dialog',
        'aria-label': pick3(lang, spec.title),
        style: {
          left: `${layout.noteLeft}px`,
          top: `${layout.noteTop}px`,
          width: `${layout.noteW}px`,
          transform: 'rotate(-0.9deg)',
        },
        onPointerDown: (ev: any) => ev.stopPropagation(),
        onClick: (ev: any) => ev.stopPropagation(),
        children: [
          U('div', {
            class: 'ttc-gtut-msg',
            style: {
              maxHeight: `${Math.max(56, layout.maxHeight - 58)}px`,
              overflowY: 'auto',
            },
            children: rt.renderText ? rt.renderText(msgHtml) : msgHtml.replace(/<\/?b>/g, ''),
          }),
          U('div', {
            class: 'ttc-gtut-foot',
            children: [
              U('span', { class: 'ttc-gtut-step', children: stepLabel }),
              U('div', {
                style: { display: 'inline-flex', alignItems: 'center', gap: '6px' },
                children: [
                  !isLastStep &&
                    U('button', {
                      type: 'button',
                      class: 'ttc-gtut-skip',
                      onClick: (ev: any) => {
                        ev.stopPropagation();
                        H?.play?.('page');
                        finishActive(spec.id);
                      },
                      children: lblSkip,
                    }),
                  (step.mode === 'info' || step.mode === 'action_or_ack') &&
                    U('button', {
                      type: 'button',
                      class: 'btn btn-green tiny',
                      onClick: (ev: any) => {
                        ev.stopPropagation();
                        H?.play?.('ok');
                        advanceStep(step, spec.id, activeStepIdx + 1);
                      },
                      children: isLastStep ? lblGotIt : lblNext,
                    }),
                  step.mode === 'interact' &&
                    isLastStep &&
                    U('button', {
                      type: 'button',
                      class: 'ttc-gtut-skip',
                      onClick: (ev: any) => {
                        ev.stopPropagation();
                        H?.play?.('page');
                        finishActive(spec.id);
                      },
                      children: lblSkip,
                    }),
                ],
              }),
            ],
          }),
          U('span', {
            class: `tut-arrow ${layout.arrowDir}`,
            style: { left: `${layout.arrowLeftPx}px` },
            'aria-hidden': 'true',
            children: renderArrowIcon(U, cB),
          }),
        ],
      }),
    ],
  });
}

if (typeof window !== 'undefined') {
  (window as any).__TTC_GAMEPLAY_TUT = {
    renderHost: renderGameplayTutorialHost,
    isActive: isGameplayTutorialActive,
    getActiveId: getActiveGameplayTutorialId,
    dismiss: dismissGameplayTutorialActive,
    markDone: markGameplayTutorialDone,
    shouldGuildTutorialYield,
  };
}
