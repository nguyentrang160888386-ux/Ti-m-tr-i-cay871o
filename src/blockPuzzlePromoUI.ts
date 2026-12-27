// ============================================================================
// BLOCK PUZZLE PROMO BANNER — COMPACT IN-SHOP ANNOUNCEMENT
// - Shows smoothly when entering the shop (`phase === 'shop'`)
// - Matches block-puzzle.onlinevn.workers.dev pastel mint/grid/navy/coral style
// - Includes Play Now (<a target="_blank" rel="noopener noreferrer">), Skip, and
//   an explicit content warning for violent elements
// - Yields cleanly whenever dialogs, sheets, tutorials, or house/lot modals open
// ============================================================================

import blockPuzzleIconUrl from './assets/images/block_puzzle_promo_icon_1798372306189.jpg';
import { getInternalGameV } from './antiCheat';
import {
  BLOCK_PUZZLE_STORAGE_KEY,
  BLOCK_PUZZLE_URL,
  type PromoLang,
  getBlockPuzzlePromoCopy,
  isDismissedFlag,
  normalizePromoLang,
  shouldShowBlockPuzzlePromo,
} from './blockPuzzlePromoLogic';

const STYLE_ID = 'ttc-bp-promo-style';
const BANNER_ID = 'ttc-bp-promo-banner';
const SHOW_DELAY_MS = 550;

const ICON_FALLBACK_SVG =
  '<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">' +
  '<rect width="64" height="64" rx="14" fill="#dff6ec"/>' +
  '<rect x="7" y="7" width="50" height="50" rx="11" fill="#f0d1a8" stroke="#1d3654" stroke-width="3"/>' +
  '<rect x="13" y="13" width="38" height="38" rx="6" fill="#c79e6f"/>' +
  '<path d="M15 15h17v9h-8v8h-9z" fill="#f0685a" stroke="#1d3654" stroke-width="2" stroke-linejoin="round"/>' +
  '<rect x="34" y="15" width="15" height="8" rx="3" fill="#f8d85c" stroke="#1d3654" stroke-width="2"/>' +
  '<rect x="15" y="34" width="16" height="15" rx="3" fill="#8ecbf8" stroke="#1d3654" stroke-width="2"/>' +
  '<path d="M33 25h16v24H33z" fill="#b4a0f0" stroke="#1d3654" stroke-width="2" stroke-linejoin="round"/>' +
  '</svg>';

const WARN_ICON_SVG =
  '<svg class="ttc-bp-warn-ico" viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">' +
  '<path d="M10 2.5L18.2 16.8a1 1 0 0 1-.87 1.5H2.67a1 1 0 0 1-.87-1.5L10 2.5Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.2" stroke-linejoin="round"/>' +
  '<path d="M10 7.6v4.6" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round"/>' +
  '<circle cx="10" cy="14.9" r="1.05" fill="#ffffff"/>' +
  '</svg>';

const PLAY_ICON_SVG =
  '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">' +
  '<path d="M4.5 2.75a1 1 0 0 1 1.53-.85l7.2 4.5a1 1 0 0 1 0 1.7l-7.2 4.5A1 1 0 0 1 4.5 11.75v-9Z"/>' +
  '</svg>';

const PROMO_CSS = `
#${BANNER_ID} {
  position: absolute;
  left: 50%;
  bottom: calc(80px + var(--safe-bottom, 0px));
  z-index: 42;
  width: calc(100% - 20px);
  max-width: 392px;
  transform: translate3d(-50%, 14px, 0) scale(0.97);
  opacity: 0;
  pointer-events: none;
  border-radius: 18px;
  border: 2.5px solid #1d3654;
  background-color: #e9f8ec;
  background-image:
    linear-gradient(to right, rgba(29, 67, 104, 0.055) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(29, 67, 104, 0.055) 1px, transparent 1px),
    linear-gradient(135deg, #d8f6ec 0%, #f4fbd9 54%, #ccf0f3 100%);
  background-size: 14px 14px, 14px 14px, 100% 100%;
  box-shadow: 0 5px 0 #1d3654, 0 14px 30px rgba(15, 29, 46, 0.34);
  padding: 10px 12px 10px;
  color: #172b42;
  font-family: "Be Vietnam Pro", "Pangolin", system-ui, -apple-system, sans-serif;
  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease;
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}

#${BANNER_ID}.is-visible {
  transform: translate3d(-50%, 0, 0) scale(1);
  opacity: 1;
  pointer-events: auto;
}

#${BANNER_ID}::before,
#${BANNER_ID}::after {
  content: "";
  position: absolute;
  pointer-events: none;
  border-radius: 5px;
  opacity: 0.48;
  z-index: 0;
}

#${BANNER_ID}::before {
  top: -10px;
  right: -8px;
  width: 34px;
  height: 34px;
  background: linear-gradient(135deg, #fce081, #f6c445);
  border: 1.5px solid rgba(212, 149, 25, 0.55);
  transform: rotate(16deg);
}

#${BANNER_ID}::after {
  bottom: 42px;
  right: 8px;
  width: 14px;
  height: 14px;
  background: rgba(154, 206, 252, 0.65);
  border: 1.5px solid rgba(73, 134, 201, 0.45);
  transform: rotate(-12deg);
}

#${BANNER_ID} .ttc-bp-inner {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

#${BANNER_ID} .ttc-bp-top {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

#${BANNER_ID} .ttc-bp-thumb {
  position: relative;
  flex: none;
  width: 62px;
  height: 62px;
  border-radius: 14px;
  overflow: hidden;
  border: 2.5px solid #1d3654;
  background: #dff6ec;
  box-shadow: 0 3px 0 rgba(29, 54, 84, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
}

#${BANNER_ID} .ttc-bp-thumb img {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

#${BANNER_ID} .ttc-bp-thumb-fb {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

#${BANNER_ID} .ttc-bp-copy {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

#${BANNER_ID} .ttc-bp-kicker {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #2f5e6e;
  line-height: 1.2;
}

#${BANNER_ID} .ttc-bp-title {
  margin: 0;
  font-family: "Baloo 2", "Paytone One", "Be Vietnam Pro", system-ui, sans-serif;
  font-size: 22px;
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.01em;
  text-wrap: balance;
  display: flex;
  align-items: baseline;
  gap: 5px;
  flex-wrap: wrap;
}

#${BANNER_ID} .ttc-bp-t1,
#${BANNER_ID} .ttc-bp-t2 {
  paint-order: stroke fill;
  -webkit-text-stroke: 3.5px #ffffff;
  text-shadow: 0 2px 0 rgba(29, 54, 84, 0.22);
}

#${BANNER_ID} .ttc-bp-t1 {
  color: #1d4368;
}

#${BANNER_ID} .ttc-bp-t2 {
  color: #ec5643;
}

#${BANNER_ID} .ttc-bp-sub {
  margin: 1px 0 0;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.32;
  color: #26415c;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

#${BANNER_ID} .ttc-bp-warn {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 9px;
  border-radius: 10px;
  background: rgba(255, 241, 242, 0.92);
  border: 1px solid rgba(190, 24, 38, 0.28);
  color: #88131d;
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.28;
}

#${BANNER_ID} .ttc-bp-warn-ico {
  flex: none;
  display: block;
}

#${BANNER_ID} .ttc-bp-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

#${BANNER_ID} .ttc-bp-play {
  flex: 1 1 auto;
  min-height: 40px;
  padding: 8px 16px;
  border-radius: 12px;
  border: 2.5px solid #6a3d06;
  background: linear-gradient(180deg, #ffe26b 0%, #f5b932 100%);
  color: #3d2202;
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.65), 0 3px 0 #8a4f0a;
  cursor: pointer;
  transition: transform 0.1s ease, box-shadow 0.1s ease, filter 0.12s ease;
  -webkit-tap-highlight-color: transparent;
}

#${BANNER_ID} .ttc-bp-play:hover {
  filter: brightness(1.04);
}

#${BANNER_ID} .ttc-bp-play:active {
  transform: translateY(2px);
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.5), 0 1px 0 #8a4f0a;
}

#${BANNER_ID} .ttc-bp-play:focus-visible {
  outline: 3px solid #1d4368;
  outline-offset: 2px;
}

#${BANNER_ID} .ttc-bp-skip {
  flex: 0 0 auto;
  min-height: 40px;
  min-width: 82px;
  padding: 8px 14px;
  border-radius: 12px;
  border: 2px solid rgba(29, 54, 84, 0.3);
  background: rgba(255, 255, 255, 0.85);
  color: #29435f;
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease, transform 0.1s ease;
  -webkit-tap-highlight-color: transparent;
}

#${BANNER_ID} .ttc-bp-skip:hover {
  background: #ffffff;
  border-color: rgba(29, 54, 84, 0.55);
}

#${BANNER_ID} .ttc-bp-skip:active {
  transform: translateY(1px);
}

#${BANNER_ID} .ttc-bp-skip:focus-visible {
  outline: 3px solid #1d4368;
  outline-offset: 2px;
}

@media (max-width: 480px) {
  #${BANNER_ID} {
    bottom: calc(70px + var(--safe-bottom, 0px));
    width: calc(100% - 16px);
    padding: 10px 10px 10px;
    border-radius: 16px;
  }
  #${BANNER_ID} .ttc-bp-thumb {
    width: 56px;
    height: 56px;
    border-radius: 12px;
  }
  #${BANNER_ID} .ttc-bp-title {
    font-size: 20px;
  }
  #${BANNER_ID} .ttc-bp-play,
  #${BANNER_ID} .ttc-bp-skip {
    min-height: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  #${BANNER_ID},
  #${BANNER_ID} .ttc-bp-play,
  #${BANNER_ID} .ttc-bp-skip {
    transition: none !important;
  }
}
`;

let styleInjected = false;
let bannerEl: HTMLElement | null = null;
let renderedLang: PromoLang | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let delayTimer: ReturnType<typeof setTimeout> | null = null;
let overlayUnsub: (() => void) | null = null;
let wasInShop = false;
let dismissedMem = false;

function readDismissed(): boolean {
  if (dismissedMem) return true;
  try {
    return isDismissedFlag(localStorage.getItem(BLOCK_PUZZLE_STORAGE_KEY));
  } catch {
    return false;
  }
}

function writeDismissed(): void {
  dismissedMem = true;
  try {
    localStorage.setItem(BLOCK_PUZZLE_STORAGE_KEY, '1');
  } catch {}
}

function getCurrentLang(): PromoLang {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('tiemtraicay.lang') || localStorage.getItem('ttc_lang');
      if (saved) return normalizePromoLang(saved);
    }
    if (typeof document !== 'undefined' && document.documentElement?.lang) {
      return normalizePromoLang(document.documentElement.lang);
    }
  } catch {}
  return 'vi';
}

function ensureStyle(): void {
  if (styleInjected || typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) {
    styleInjected = true;
    return;
  }
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = PROMO_CSS;
  document.head.appendChild(style);
  styleInjected = true;
}

function isInShopNow(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const V = getInternalGameV();
    if (!V?.hasState || !V?.state) return false;
    if (V.state.phase !== 'shop') return false;
  } catch {
    return false;
  }
  const stage = document.querySelector('.shop-stage');
  return Boolean(stage);
}

function isElementVisiblyOpen(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (!el.isConnected || el.hidden) return false;
  const cs = window.getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) <= 0.02) {
    return false;
  }
  const r = el.getBoundingClientRect();
  return r.width > 12 && r.height > 12;
}

function hasBlockingOverlayNow(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const w = window as any;
    if (w.__TTC_OVERLAY_SYNC?.isShopOverlayPaused?.()) return true;
    if (w.__TTC_GAMEPLAY_TUT?.isActive?.()) return true;
    if (w.__TTC_GUILD_TUT?.isActive?.()) return true;
    if (w.__TTC_CLOUD?.conflict) return true;
    if (w.__TTC_CLOUD?.isCurrentAccountBanned) return true;
    if (w.__TTC_CLOUD?.isKickedByOtherDevice) return true;
  } catch {}

  const sel = [
    '[role="dialog"]',
    '[role="alertdialog"]',
    '[aria-modal="true"]',
    '.modal-wrap',
    '.sheet-backdrop',
    '.sheet',
    '.ev-wrap',
    '.pk-wrap',
    '.serve-sheet',
    '.ttc-gtut-layer',
    '.ttc-xmas-backdrop',
    '.ttc-gd-root',
    '.ttc-bag-backdrop',
    '.ttc-lb-root',
    '.ttc-lixi-backdrop',
    '#lot-panel',
    '#lot-photo',
    '#house-frame',
    '.netco-hp-wrap',
    '#hl-pop',
  ].join(', ');

  const nodes = document.querySelectorAll(sel);
  for (let i = 0; i < nodes.length; i += 1) {
    const el = nodes[i];
    if (bannerEl && (el === bannerEl || bannerEl.contains(el))) continue;
    if (isElementVisiblyOpen(el)) return true;
  }
  return false;
}

function unmountBanner(): void {
  if (delayTimer) {
    clearTimeout(delayTimer);
    delayTimer = null;
  }
  if (!bannerEl) return;
  const el = bannerEl;
  bannerEl = null;
  renderedLang = null;
  el.classList.remove('is-visible');
  window.setTimeout(() => {
    if (el.parentNode) el.remove();
  }, 240);
}

function dismissAndPersist(): void {
  writeDismissed();
  try {
    (window as any).__TTC_CLOUD?.bridge?.playSound?.('page');
  } catch {}
  unmountBanner();
}

function buildBannerEl(lang: PromoLang): HTMLElement {
  const copy = getBlockPuzzlePromoCopy(lang);
  const el = document.createElement('aside');
  el.id = BANNER_ID;
  el.className = 'ttc-bp-banner';
  el.setAttribute('aria-label', copy.regionLabel);
  el.setAttribute('data-testid', 'block-puzzle-promo-banner');

  const inner = document.createElement('div');
  inner.className = 'ttc-bp-inner';

  // Top row: Artwork + title & subtitle
  const top = document.createElement('div');
  top.className = 'ttc-bp-top';

  const thumb = document.createElement('div');
  thumb.className = 'ttc-bp-thumb';
  const fb = document.createElement('div');
  fb.className = 'ttc-bp-thumb-fb';
  fb.innerHTML = ICON_FALLBACK_SVG;
  thumb.appendChild(fb);

  const img = document.createElement('img');
  img.src = blockPuzzleIconUrl;
  img.alt = copy.iconAlt;
  img.width = 62;
  img.height = 62;
  img.loading = 'eager';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.addEventListener('error', () => {
    img.style.display = 'none';
  });
  thumb.appendChild(img);

  const copyWrap = document.createElement('div');
  copyWrap.className = 'ttc-bp-copy';

  const kicker = document.createElement('div');
  kicker.className = 'ttc-bp-kicker';
  kicker.textContent = copy.kicker;

  const title = document.createElement('h3');
  title.className = 'ttc-bp-title';
  const t1 = document.createElement('span');
  t1.className = 'ttc-bp-t1';
  t1.textContent = copy.titleFirst;
  const t2 = document.createElement('span');
  t2.className = 'ttc-bp-t2';
  t2.textContent = copy.titleSecond;
  title.appendChild(t1);
  title.appendChild(t2);

  const sub = document.createElement('p');
  sub.className = 'ttc-bp-sub';
  sub.textContent = copy.subtitle;

  copyWrap.appendChild(kicker);
  copyWrap.appendChild(title);
  copyWrap.appendChild(sub);

  top.appendChild(thumb);
  top.appendChild(copyWrap);

  // Content warning row
  const warn = document.createElement('div');
  warn.className = 'ttc-bp-warn';
  warn.setAttribute('role', 'note');
  warn.innerHTML = WARN_ICON_SVG;
  const warnSpan = document.createElement('span');
  warnSpan.textContent = copy.warningText;
  warn.appendChild(warnSpan);

  // Actions row: Play Now + Skip
  const actions = document.createElement('div');
  actions.className = 'ttc-bp-actions';

  const playLink = document.createElement('a');
  playLink.className = 'ttc-bp-play';
  playLink.href = BLOCK_PUZZLE_URL;
  playLink.target = '_blank';
  playLink.rel = 'noopener noreferrer';
  playLink.innerHTML = `${PLAY_ICON_SVG}<span></span>`;
  const playLabel = playLink.querySelector('span');
  if (playLabel) playLabel.textContent = copy.playNow;
  playLink.addEventListener('click', () => {
    writeDismissed();
    try {
      (window as any).__TTC_CLOUD?.bridge?.playSound?.('ok');
    } catch {}
    window.setTimeout(() => unmountBanner(), 120);
  });

  const skipBtn = document.createElement('button');
  skipBtn.type = 'button';
  skipBtn.className = 'ttc-bp-skip';
  skipBtn.textContent = copy.skip;
  skipBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    dismissAndPersist();
  });

  actions.appendChild(playLink);
  actions.appendChild(skipBtn);

  inner.appendChild(top);
  inner.appendChild(warn);
  inner.appendChild(actions);
  el.appendChild(inner);

  return el;
}

function computeBannerBottomPx(host: HTMLElement): number {
  let bottomPx = 82;
  try {
    const hRect = host.getBoundingClientRect();
    const bar = document.querySelector('.shop-bar');
    if (bar instanceof HTMLElement) {
      const bRect = bar.getBoundingClientRect();
      if (bRect.height > 0) {
        bottomPx = Math.max(bottomPx, Math.round(hRect.bottom - bRect.top + 8));
      }
    }
    const dock = document.querySelector('.shop-stage .arrange-dock');
    if (dock instanceof HTMLElement && dock.offsetHeight > 0) {
      const dRect = dock.getBoundingClientRect();
      if (dRect.height > 0) {
        bottomPx = Math.max(bottomPx, Math.round(hRect.bottom - dRect.top + 8));
      }
    }
  } catch {}
  return bottomPx;
}

function positionBanner(el: HTMLElement, host: HTMLElement): void {
  el.style.bottom = `${computeBannerBottomPx(host)}px`;
}

function mountOrUpdateBanner(): void {
  const host = document.getElementById('app') || document.body;
  if (!host) return;
  const lang = getCurrentLang();
  if (bannerEl && bannerEl.parentNode !== host) {
    bannerEl.remove();
    bannerEl = null;
    renderedLang = null;
  }
  if (bannerEl && renderedLang !== lang) {
    bannerEl.remove();
    bannerEl = null;
    renderedLang = null;
  }
  if (!bannerEl) {
    ensureStyle();
    const el = buildBannerEl(lang);
    positionBanner(el, host);
    host.appendChild(el);
    bannerEl = el;
    renderedLang = lang;
    requestAnimationFrame(() => {
      if (bannerEl === el) {
        positionBanner(el, host);
        el.classList.add('is-visible');
      }
    });
  } else {
    positionBanner(bannerEl, host);
    if (!bannerEl.classList.contains('is-visible')) {
      requestAnimationFrame(() => {
        if (bannerEl) positionBanner(bannerEl, host);
        bannerEl?.classList.add('is-visible');
      });
    }
  }
}

function syncPromo(): void {
  const inShop = isInShopNow();
  const hasBlocker = inShop ? hasBlockingOverlayNow() : false;
  const dismissed = readDismissed();

  if (!inShop) {
    wasInShop = false;
    unmountBanner();
    return;
  }

  const show = shouldShowBlockPuzzlePromo({
    inShop,
    hasBlockingOverlay: hasBlocker,
    dismissed,
  });

  if (!show) {
    if (delayTimer) {
      clearTimeout(delayTimer);
      delayTimer = null;
    }
    if (bannerEl) {
      bannerEl.classList.remove('is-visible');
      const stale = bannerEl;
      bannerEl = null;
      renderedLang = null;
      window.setTimeout(() => {
        if (stale.parentNode) stale.remove();
      }, 240);
    }
    return;
  }

  if (bannerEl) {
    mountOrUpdateBanner();
    return;
  }

  if (!delayTimer) {
    const wait = wasInShop ? 180 : SHOW_DELAY_MS;
    wasInShop = true;
    delayTimer = setTimeout(() => {
      delayTimer = null;
      if (
        shouldShowBlockPuzzlePromo({
          inShop: isInShopNow(),
          hasBlockingOverlay: hasBlockingOverlayNow(),
          dismissed: readDismissed(),
        })
      ) {
        mountOrUpdateBanner();
      }
    }, wait);
  }
}

function init(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(syncPromo, 500);
  try {
    if (overlayUnsub) overlayUnsub();
    overlayUnsub = (window as any).__TTC_OVERLAY_SYNC?.subscribe?.(() => syncPromo()) || null;
  } catch {}
  syncPromo();
}

if (typeof window !== 'undefined') {
  (window as any).__TTC_BLOCK_PUZZLE_PROMO = {
    reset: () => {
      dismissedMem = false;
      try {
        localStorage.removeItem(BLOCK_PUZZLE_STORAGE_KEY);
      } catch {}
      syncPromo();
    },
    dismiss: dismissAndPersist,
    sync: syncPromo,
    isVisible: () => Boolean(bannerEl && bannerEl.classList.contains('is-visible')),
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
