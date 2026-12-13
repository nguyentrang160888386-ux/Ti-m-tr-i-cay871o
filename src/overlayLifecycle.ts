export interface OverlayScopeSnapshot {
  screen: 'start' | 'game';
  hasState: boolean;
  phase: string;
  sessionKey: string;
}

export type OverlayTransitionReason =
  | 'exit_to_title'
  | 'enter_game'
  | 'phase_change'
  | 'session_change'
  | 'none';

export interface OverlayTransitionResult {
  closeAll: boolean;
  reason: OverlayTransitionReason;
}

export type OverlayKind =
  | 'guild'
  | 'guild_tutorial'
  | 'gameplay_tutorial'
  | 'visit'
  | 'wardrobe'
  | 'bag'
  | 'leaderboard'
  | 'mail'
  | 'lottery'
  | 'server_event'
  | 'lot'
  | 'house'
  | 'temple'
  | 'xmas';

export interface ShopPauseSignals {
  shopPanelOpen?: boolean;
  xuongModalOpen?: boolean;
  bankModalOpen?: boolean;
  chainModalOpen?: boolean;
  visitOpen?: boolean;
  guildOpen?: boolean;
  guildTutorialActive?: boolean;
  gameplayTutorialActive?: boolean;
  wardrobeOpen?: boolean;
  bagOpen?: boolean;
  leaderboardOpen?: boolean;
  mailOpen?: boolean;
  lotteryOpen?: boolean;
  serverEventOpen?: boolean;
  lotOpen?: boolean;
  houseOpen?: boolean;
  templeOpen?: boolean;
  xmasOpen?: boolean;
  lixiOpen?: boolean;
}

export function computeOverlayScopeTransition(
  prev: OverlayScopeSnapshot | null | undefined,
  next: OverlayScopeSnapshot,
): OverlayTransitionResult {
  if (!prev) {
    if (next.screen !== 'game' || !next.hasState) {
      return { closeAll: true, reason: 'exit_to_title' };
    }
    return { closeAll: false, reason: 'none' };
  }

  const prevInGame = prev.screen === 'game' && prev.hasState;
  const nextInGame = next.screen === 'game' && next.hasState;

  if (prevInGame && !nextInGame) {
    return { closeAll: true, reason: 'exit_to_title' };
  }

  if (!prevInGame && nextInGame) {
    return { closeAll: true, reason: 'enter_game' };
  }

  if (prevInGame && nextInGame) {
    if (prev.sessionKey !== next.sessionKey) {
      return { closeAll: true, reason: 'session_change' };
    }
    if (prev.phase !== next.phase) {
      return { closeAll: true, reason: 'phase_change' };
    }
  }

  return { closeAll: false, reason: 'none' };
}

const ALL_MANAGED_OVERLAYS: readonly OverlayKind[] = [
  'guild',
  'guild_tutorial',
  'gameplay_tutorial',
  'visit',
  'wardrobe',
  'bag',
  'leaderboard',
  'mail',
  'lottery',
  'server_event',
  'lot',
  'house',
  'temple',
];

export function getConflictingOverlaysForOpen(target: OverlayKind): OverlayKind[] {
  if (target === 'xmas' || target === 'guild_tutorial' || target === 'gameplay_tutorial') {
    return [];
  }
  return ALL_MANAGED_OVERLAYS.filter((kind) => {
    if (kind === target) return false;
    // Guild tutorial guides the user directly into and inside the Guild modal.
    if (target === 'guild' && kind === 'guild_tutorial') return false;
    return true;
  });
}

export function shouldPauseShopForOverlays(signals: ShopPauseSignals | null | undefined): boolean {
  if (!signals) return false;
  return Boolean(
    signals.shopPanelOpen ||
      signals.xuongModalOpen ||
      signals.bankModalOpen ||
      signals.chainModalOpen ||
      signals.visitOpen ||
      signals.guildOpen ||
      signals.guildTutorialActive ||
      signals.gameplayTutorialActive ||
      signals.wardrobeOpen ||
      signals.bagOpen ||
      signals.leaderboardOpen ||
      signals.mailOpen ||
      signals.lotteryOpen ||
      signals.serverEventOpen ||
      signals.lotOpen ||
      signals.houseOpen ||
      signals.templeOpen ||
      signals.xmasOpen ||
      signals.lixiOpen,
  );
}

// ============================================================================
// BROWSER OVERLAY LIFECYCLE COORDINATOR (window.__TTC_OVERLAY_SYNC)
// ============================================================================

interface OverlayGameHandlers {
  closeUtilities?: () => void;
  closeUtilKind?: (kind: 'bag' | 'leaderboard' | 'mail' | 'lottery' | 'server_event') => void;
  closeInternalDrawers?: () => void;
  getUtilSignals?: () => Pick<
    ShopPauseSignals,
    'bagOpen' | 'leaderboardOpen' | 'mailOpen' | 'lotteryOpen' | 'serverEventOpen' | 'lixiOpen'
  >;
}

const overlaySubscribers = new Set<() => void>();
let gameHandlers: OverlayGameHandlers = {};
let closingGuard = false;
let observerStarted = false;
let prevBodyHadLot = false;
let prevBodyHadHouse = false;
let prevBodyHadXmas = false;

function emitOverlayChange(): void {
  overlaySubscribers.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
}

function closeSingleOverlayKind(kind: OverlayKind): void {
  if (typeof window === 'undefined') return;
  const w = window as any;
  try {
    switch (kind) {
      case 'guild':
        w.__TTC_GUILD?.close?.();
        break;
      case 'guild_tutorial':
        w.__TTC_GUILD_TUT?.dismiss?.();
        break;
      case 'gameplay_tutorial':
        w.__TTC_GAMEPLAY_TUT?.dismiss?.();
        break;
      case 'visit':
        w.__TTC_VISIT?.close?.();
        break;
      case 'wardrobe':
        w.__TTC_WARDROBE?.close?.();
        break;
      case 'bag':
      case 'leaderboard':
      case 'mail':
      case 'lottery':
      case 'server_event':
        gameHandlers.closeUtilKind?.(kind);
        break;
      case 'lot':
        w.__TTC_HOME?.close?.();
        break;
      case 'house':
        if (typeof document !== 'undefined' && document.getElementById('house-frame')) {
          w.__TTC_HOME?.closeAll?.();
        }
        break;
      case 'temple':
        if (w.NetcoTemple?.isOpen?.()) {
          w.NetcoTemple.close();
        }
        break;
      case 'xmas':
        if (w.__TTC_XMAS?.isOpen?.()) {
          w.__TTC_XMAS.close();
        }
        break;
    }
  } catch {}
}

function prepareOpenOverlay(target: OverlayKind): void {
  if (closingGuard || typeof window === 'undefined') return;
  closingGuard = true;
  try {
    const conflicts = getConflictingOverlaysForOpen(target);
    for (const kind of conflicts) {
      closeSingleOverlayKind(kind);
    }
    if (conflicts.length > 0) {
      try { gameHandlers.closeInternalDrawers?.(); } catch {}
    }
  } finally {
    closingGuard = false;
  }
  emitOverlayChange();
}

function closeAllOverlays(_reason: OverlayTransitionReason | 'manual' = 'manual'): void {
  if (closingGuard || typeof window === 'undefined') return;
  closingGuard = true;
  const w = window as any;
  try {
    try { w.__TTC_GUILD?.close?.(); } catch {}
    try { w.__TTC_GUILD_TUT?.dismiss?.(); } catch {}
    try { w.__TTC_GAMEPLAY_TUT?.dismiss?.(); } catch {}
    try { w.__TTC_VISIT?.close?.(); } catch {}
    try { w.__TTC_WARDROBE?.close?.(); } catch {}
    try { gameHandlers.closeUtilities?.(); } catch {}
    try { gameHandlers.closeInternalDrawers?.(); } catch {}
    try { w.__TTC_HOME?.closeAll?.(); } catch {}
    try {
      if (w.NetcoTemple?.isOpen?.()) {
        w.NetcoTemple.close();
      }
    } catch {}
    try {
      if (w.__TTC_XMAS?.isOpen?.()) {
        w.__TTC_XMAS.close();
      }
    } catch {}
  } finally {
    closingGuard = false;
  }
  emitOverlayChange();
}

function readRuntimePauseSignals(extra?: Partial<ShopPauseSignals>): ShopPauseSignals {
  const w = typeof window !== 'undefined' ? (window as any) : null;
  const d = typeof document !== 'undefined' ? document : null;
  const util = gameHandlers.getUtilSignals?.() || {};
  return {
    visitOpen: Boolean(w?.__TTC_VISIT?.isOpen?.()),
    guildOpen: Boolean(w?.__TTC_GUILD?.isOpen?.()),
    guildTutorialActive: Boolean(w?.__TTC_GUILD_TUT?.isActive?.()),
    gameplayTutorialActive: Boolean(w?.__TTC_GAMEPLAY_TUT?.isActive?.()),
    wardrobeOpen: Boolean(w?.__TTC_WARDROBE?.isModalOpen?.()),
    bagOpen: Boolean(util.bagOpen),
    leaderboardOpen: Boolean(util.leaderboardOpen),
    mailOpen: Boolean(util.mailOpen),
    lotteryOpen: Boolean(util.lotteryOpen),
    serverEventOpen: Boolean(util.serverEventOpen),
    lixiOpen: Boolean(util.lixiOpen),
    lotOpen: Boolean(w?.__TTC_HOME?.isModalOpen?.() || d?.getElementById('lot-panel')),
    houseOpen: Boolean(d?.getElementById('house-frame')),
    templeOpen: Boolean(w?.NetcoTemple?.isOpen?.()),
    xmasOpen: Boolean(w?.__TTC_XMAS?.isOpen?.() || d?.getElementById('ttc-xmas-modal')),
    ...extra,
  };
}

function isShopOverlayPausedNow(extra?: Partial<ShopPauseSignals>): boolean {
  return shouldPauseShopForOverlays(readRuntimePauseSignals(extra));
}

function startDomOverlayObserver(): void {
  if (observerStarted || typeof window === 'undefined' || typeof document === 'undefined') return;
  if (typeof MutationObserver === 'undefined') return;
  observerStarted = true;

  const syncDomPresence = () => {
    const hasLot = Boolean(document.getElementById('lot-panel'));
    const hasHouse = Boolean(document.getElementById('house-frame'));
    const hasXmas = Boolean(document.getElementById('ttc-xmas-modal'));

    const lotAdded = hasLot && !prevBodyHadLot;
    const houseAdded = hasHouse && !prevBodyHadHouse;
    const changed =
      hasLot !== prevBodyHadLot ||
      hasHouse !== prevBodyHadHouse ||
      hasXmas !== prevBodyHadXmas;

    prevBodyHadLot = hasLot;
    prevBodyHadHouse = hasHouse;
    prevBodyHadXmas = hasXmas;

    if (houseAdded) {
      prepareOpenOverlay('house');
      return;
    }
    if (lotAdded) {
      prepareOpenOverlay('lot');
      return;
    }
    if (changed) {
      emitOverlayChange();
    }
  };

  const attach = () => {
    if (!document.body) return;
    syncDomPresence();
    const obs = new MutationObserver(() => syncDomPresence());
    obs.observe(document.body, { childList: true });
  };

  if (document.body) {
    attach();
  } else {
    document.addEventListener('DOMContentLoaded', attach, { once: true });
  }
}

if (typeof window !== 'undefined') {
  startDomOverlayObserver();
  (window as any).__TTC_OVERLAY_SYNC = {
    computeScopeTransition: computeOverlayScopeTransition,
    shouldPauseShop: shouldPauseShopForOverlays,
    isShopOverlayPaused: isShopOverlayPausedNow,
    prepareOpen: prepareOpenOverlay,
    closeAll: closeAllOverlays,
    notifyChange: emitOverlayChange,
    subscribe: (fn: () => void) => {
      overlaySubscribers.add(fn);
      return () => overlaySubscribers.delete(fn);
    },
    registerHandlers: (handlers: OverlayGameHandlers) => {
      gameHandlers = { ...gameHandlers, ...handlers };
    },
  };
}
