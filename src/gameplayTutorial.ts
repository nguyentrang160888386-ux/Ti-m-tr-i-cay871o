// ============================================================================
// GAMEPLAY TUTORIAL HOST — SPOTLIGHT + TOOLTIP + ANTI-CONFLICT COORDINATOR
// - Reuses the Guild Tutorial parchment spotlight visual language (.ttc-gtut-*)
// - Guides Day 1 Market, Day 1 Shop, and Level 2–8 Feature Unlocks in vi/en/id
// - Yields immediately to unexpected dialogs/story events so players never get stuck
// ============================================================================

import { isVisibleBlockingElementMetrics } from './guildLogic';
import {
  GAMEPLAY_TUTORIAL_COOLDOWN_MS,
  type GameplayStepSpec,
  type GameplayTutLang,
  type GameplayTutorialId,
  computeBaselineDoneTutorials,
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
  renderText?: (html: string) => any;
  markBuiltInTutorial?: (key: string) => void;
}

const STORAGE_PREFIX = 'ttc_gameplay_tut_v1:';
const subs = new Set<() => void>();

let activeTutId: GameplayTutorialId | null = null;
let activeStepIdx = 0;
let activeSaveKey = '';
let lastCompletedAt = 0;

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
}

function loadRecord(saveKey: string): StoredTutRecord | null {
  if (!saveKey) return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${saveKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.done && typeof parsed.done === 'object') {
      return { seeded: Boolean(parsed.seeded), done: { ...parsed.done } };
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

function ensureRecord(saveKey: string, day: number, level: number): StoredTutRecord {
  const existing = loadRecord(saveKey);
  if (existing && existing.seeded) return existing;
  const baseline = computeBaselineDoneTutorials({ day, level });
  const merged: StoredTutRecord = {
    seeded: true,
    done: { ...baseline, ...(existing?.done || {}) },
  };
  saveRecord(saveKey, merged);
  return merged;
}

export function isGameplayTutorialActive(): boolean {
  return activeTutId !== null;
}

export function dismissGameplayTutorialActive(): void {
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
): void {
  if (!saveKey) return;
  const rec = ensureRecord(saveKey, day, level);
  rec.done[tutId] = true;
  saveRecord(saveKey, rec);
  lastCompletedAt = Date.now();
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
  const left = Math.max(2, Math.floor(r.left - pad));
  const top = Math.max(2, Math.floor(r.top - pad));
  const right = Math.min(vw - 2, Math.ceil(r.right + pad));
  const bottom = Math.min(vh - 2, Math.ceil(r.bottom + pad));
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
  if ((window as any).__TTC_HOME?.isOpen?.()) return true;

  // Check overlay sync ignoring gameplay & guild tutorial flags
  const allowSheet = allowedDialogs.some((s) => s.includes('sheet') || s.includes('bargain'));
  const allowPop = allowedDialogs.some((s) => s.includes('#hl-pop'));
  if (
    !allowSheet &&
    (window as any).__TTC_OVERLAY_SYNC?.isShopOverlayPaused?.({
      guildTutorialActive: false,
      gameplayTutorialActive: false,
    })
  ) {
    return true;
  }

  const blockerSel = [
    '[role="dialog"]',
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
        const r = el.getBoundingClientRect();
        if (r.width > 4 && r.height > 4) return el;
      }
    } catch {}
    return null;
  };
  return pickVisible(step.selector) || pickVisible(step.fallbackSelector);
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
  const saveKey = String(rt.saveScopeKey || '').trim();

  const [, setTick] = I(0);
  const [rect, setRect] = I(null as SpotlightRect | null);
  const [noteHeight, setNoteHeight] = I(108);
  const noteRef = L(null as HTMLElement | null);
  const scrolledStepRef = L('');
  const missingSinceRef = L(0);
  const stepEnteredAtRef = L(0);
  const cartAtStepStartRef = L(0);
  const latestPropsRef = L({
    inGame,
    phase,
    day,
    level,
    shopOpened,
    cartCount,
    saveKey,
  });
  latestPropsRef.current = { inGame, phase, day, level, shopOpened, cartCount, saveKey };

  // Subscribe to module-level state changes
  qf(() => {
    const fn = () => setTick((n: number) => n + 1);
    subs.add(fn);
    return () => subs.delete(fn);
  }, []);

  // Reset active tutorial if save/phase changes away from the active tutorial's phase
  qf(() => {
    if (!inGame || !saveKey) {
      if (activeTutId !== null) dismissGameplayTutorialActive();
      return;
    }
    ensureRecord(saveKey, day, level);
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
      if (lastCompletedAt > 0 && Date.now() - lastCompletedAt < GAMEPLAY_TUTORIAL_COOLDOWN_MS) return;
      if (hasUnexpectedBlockingUi([])) return;

      const rec = ensureRecord(cur.saveKey, cur.day, cur.level);
      const next = pickNextGameplayTutorial({
        inGame: cur.inGame,
        phase: cur.phase,
        day: cur.day,
        level: cur.level,
        shopOpened: cur.shopOpened,
        guildTutorialActive: isGuildTutorialActiveNow(),
        doneMap: rec.done,
      });
      if (!next) return;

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
        markGameplayTutorialDone(cur.saveKey, next.id, cur.day, cur.level);
        return;
      }

      activeTutId = next.id;
      activeStepIdx = startIdx;
      activeSaveKey = cur.saveKey;
      scrolledStepRef.current = '';
      missingSinceRef.current = 0;
      stepEnteredAtRef.current = Date.now();
      cartAtStepStartRef.current = cur.cartCount;
      emitChange();
      notifyOverlaySync();
    };

    const t1 = window.setTimeout(tryStart, 650);
    const iv = window.setInterval(tryStart, 850);
    return () => {
      alive = false;
      window.clearTimeout(t1);
      window.clearInterval(iv);
    };
  }, [inGame, saveKey, phase, day, level, shopOpened]);

  const finishActive = (tutId: GameplayTutorialId) => {
    const cur = latestPropsRef.current;
    if (tutId === 'market_day1') {
      rt.markBuiltInTutorial?.('market_intro');
      rt.markBuiltInTutorial?.('bargain_intro');
    } else if (tutId === 'shop_day1') {
      rt.markBuiltInTutorial?.('panel_intro');
    }
    markGameplayTutorialDone(cur.saveKey, tutId, cur.day, cur.level);
  };

  const advanceStep = (fromStep: GameplayStepSpec, tutId: GameplayTutorialId, nextIdx: number) => {
    const spec = getGameplayTutorialById(tutId);
    if (!spec) {
      dismissGameplayTutorialActive();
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
      if (candidate.optionalIfMissing && !queryStepTarget(candidate)) {
        // Double check if crates are truly done or shop already opened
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
      finishActive(tutId);
      return;
    }

    activeStepIdx = idx;
    scrolledStepRef.current = '';
    missingSinceRef.current = 0;
    stepEnteredAtRef.current = Date.now();
    cartAtStepStartRef.current = latestPropsRef.current.cartCount;
    emitChange();
  };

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

      const step = spec.steps[activeStepIdx];
      if (!step) {
        finishActive(spec.id);
        return;
      }

      // 1. Auto-advance checks for interactive / context-driven steps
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
              // User closed bargain sheet early -> jump cleanly back to pick fruit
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
            // Deal just happened and sheet is closing in 1.7s -> yield shields cleanly
            setRect(null);
            return;
          }
          if (!bargainOpen) {
            advanceStep(step, spec.id, 1);
            return;
          }
          // If vendor got angry/walked away inside bargain sheet, yield so player can click retry/close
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
          // If user already tapped the tile (which opens Lottery or Temple) or dismissed #hl-pop
          const elapsed = Date.now() - stepEnteredAtRef.current;
          if (elapsed > 260) {
            finishActive(spec.id);
            return;
          }
        }
      }

      // 2. Yield immediately if an unexpected blocking dialog/story event is visible
      if (hasUnexpectedBlockingUi(step.allowedDialogs || [])) {
        setRect(null);
        return;
      }

      // 3. Locate and measure target element
      const target = queryStepTarget(step);
      if (!target) {
        if (!missingSinceRef.current) missingSinceRef.current = Date.now();
        setRect(null);
        const waitMs = Date.now() - missingSinceRef.current;
        if (step.optionalIfMissing && waitMs > 450) {
          advanceStep(step, spec.id, activeStepIdx + 1);
        } else if (waitMs > 2600) {
          // Never hang waiting forever for a missing element
          advanceStep(step, spec.id, activeStepIdx + 1);
        }
        return;
      }

      missingSinceRef.current = 0;

      // Auto-scroll target into view once per step if it sits outside viewport
      const stepKey = `${spec.id}:${step.id}`;
      if (scrolledStepRef.current !== stepKey) {
        scrolledStepRef.current = stepKey;
        const r = target.getBoundingClientRect();
        const vh = window.innerHeight || 640;
        if (r.top < 12 || r.bottom > vh - 12) {
          try {
            target.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
          } catch {
            try {
              target.scrollIntoView({ block: 'center' });
            } catch {}
          }
        }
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
  }, [activeTutId, activeStepIdx, phase, shopOpened, cartCount]);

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
        // Advance synchronously in capture phase BEFORE the target's onClick opens
        // a modal (which calls prepareOpenOverlay -> dismissGameplayTutorialActive).
        // Do NOT stopPropagation/preventDefault so the button's action still runs.
        advanceStep(step, spec.id, activeStepIdx + 1);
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
  const noteW = Math.min(286, Math.max(220, vw - 24));
  const estNoteH = Math.max(96, noteHeight);
  const spaceAbove = rect.top;
  const spaceBelow = vh - rect.bottom;
  const placeAbove = spaceAbove >= estNoteH + 24 || (spaceAbove > spaceBelow && spaceAbove >= 110);
  const noteTop = placeAbove
    ? clamp(rect.top - estNoteH - 18, 12, vh - estNoteH - 12)
    : clamp(rect.bottom + 18, 12, vh - estNoteH - 12);
  const targetCx = rect.left + rect.width / 2;
  const noteLeft = clamp(Math.round(targetCx - noteW / 2), 12, Math.max(12, vw - noteW - 12));
  const arrowLeftPx = clamp(Math.round(targetCx - noteLeft), 24, noteW - 24);
  const arrowDir = placeAbove ? 'down' : 'up';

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
          left: `${noteLeft}px`,
          top: `${noteTop}px`,
          width: `${noteW}px`,
          transform: 'rotate(-0.9deg)',
        },
        onPointerDown: (ev: any) => ev.stopPropagation(),
        onClick: (ev: any) => ev.stopPropagation(),
        children: [
          U('div', {
            class: 'ttc-gtut-msg',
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
            class: `tut-arrow ${arrowDir}`,
            style: { left: `${arrowLeftPx}px` },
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
    dismiss: dismissGameplayTutorialActive,
    markDone: markGameplayTutorialDone,
    shouldGuildTutorialYield,
  };
}
