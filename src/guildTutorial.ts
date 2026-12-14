// ============================================================================
// HỘI NHÓM — HƯỚNG DẪN TỪNG BƯỚC CHO NGƯỜI CHƠI MỚI & NGƯỜI CHƠI CŨ (CHỈ 1 LẦN)
// - Kích hoạt cho mọi người chơi (từ Ngày 1 trở lên, kể cả tài khoản cũ chưa vào Hội)
// - Tự động chờ hướng dẫn cơ bản/hộp thoại tắt rồi mới hiện spotlight từng nút
// - Kèm lời thoại tự nhiên (vi / en / id) + nút Đã hiểu / Bỏ qua để không bao giờ bị kẹt
// ============================================================================

import {
  GUILD_CREATE_LEVEL,
  GUILD_MIN_DAY,
  GUILD_MIN_LEVEL,
  GUILD_TUT_MIN_DAY,
  isVisibleBlockingElementMetrics,
  shouldStartGuildTutorial,
} from './guildLogic';
import { guildStateApi } from './workerApi';

export type GuildTutLang = 'vi' | 'en' | 'id';
export type GuildTutStep = 'idle' | 'step1' | 'step2' | 'step3';
type Step3Kind = 'join' | 'gate' | 'lobby';

export interface GuildTutRuntime {
  U: any;
  I: any;
  qf: any;
  L: any;
  K: (...args: any[]) => string;
  H: { play: (id: string) => void };
  cB?: any;
  useCloudState: () => any;
  lang?: string;
  tr3?: (vi: string, en: string, id: string) => string;
  shopLevel: number;
  shopDay?: number;
  shopOpened?: boolean;
  saveScopeKey?: string;
  phase: string;
  inGame?: boolean;
  renderText?: (html: string) => any;
}

const GUILD_TUT_DONE_PREFIX = 'ttc_guild_tut_done_v2:';

const subs = new Set<() => void>();
const checkedUids = new Map<string, 'checking' | 'eligible' | 'ineligible'>();
const retryAfterByUid = new Map<string, number>();

let activeStep: GuildTutStep = 'idle';
let activeUid = '';

function emitTut() {
  subs.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
}

function normLang(raw?: string | null): GuildTutLang {
  const s = String(raw || '').trim().toLowerCase();
  if (s.startsWith('en')) return 'en';
  if (s.startsWith('id')) return 'id';
  return 'vi';
}

function getFallbackLang(): GuildTutLang {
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

function pick3(lang: GuildTutLang, vi: string, en: string, id: string): string {
  return lang === 'en' ? en : lang === 'id' ? id : vi;
}

export function isGuildTutorialDone(uid: string): boolean {
  if (!uid) return true;
  try {
    return localStorage.getItem(`${GUILD_TUT_DONE_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

function notifyOverlaySync(): void {
  try {
    (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.();
  } catch {}
}

export function markGuildTutorialDone(uid: string): void {
  if (!uid) return;
  try {
    localStorage.setItem(`${GUILD_TUT_DONE_PREFIX}${uid}`, '1');
  } catch {}
  checkedUids.set(uid, 'ineligible');
  if (activeUid === uid || activeStep !== 'idle') {
    activeStep = 'idle';
    emitTut();
    notifyOverlaySync();
  }
}

export function dismissGuildTutorialActive(): void {
  if (activeStep !== 'idle') {
    activeStep = 'idle';
    emitTut();
  }
  notifyOverlaySync();
}

export function isGuildTutorialActive(): boolean {
  return activeStep !== 'idle';
}

function isGuildModalOpenNow(): boolean {
  try {
    return Boolean((window as any).__TTC_GUILD?.isOpen?.());
  } catch {
    return false;
  }
}

function isGuildMemberNow(): boolean {
  try {
    return Boolean((window as any).__TTC_GUILD?.isMember?.());
  } catch {
    return false;
  }
}

function hasBlockingUiForStep1(): boolean {
  if (typeof document === 'undefined') return true;
  if ((window as any).__TTC_GAMEPLAY_TUT?.isActive?.()) return true;
  if (isGuildModalOpenNow()) return true;
  if ((window as any).__TTC_VISIT?.isOpen?.()) return true;
  if ((window as any).NetcoTemple?.isOpen?.()) return true;
  if ((window as any).__TTC_HOME?.isOpen?.()) return true;
  if ((window as any).__TTC_OVERLAY_SYNC?.isShopOverlayPaused?.()) return true;
  const blockerSel = [
    '[role="dialog"]',
    '[aria-modal="true"]',
    '.tut',
    '.tut-follow',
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
    const cs = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    if (
      isVisibleBlockingElementMetrics({
        insideTutorialLayer: Boolean(el.closest('.ttc-gtut-layer')),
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
    width: Math.max(12, right - left),
    height: Math.max(12, bottom - top),
    right,
    bottom,
    radius: Math.min(20, Math.max(8, Math.round(computedRadius + 4))),
  };
}

function renderGuildArrowIcon(U: any, cB: any): any {
  if (cB) {
    return U(cB, { id: 'prop.arrow', size: 22, fallback: '⬇' });
  }
  return U('span', { class: 'icon', 'aria-hidden': 'true', children: '⬇' });
}

export function renderGuildTutorialHost(rt: GuildTutRuntime) {
  const { U, I, qf, L, H, cB, useCloudState } = rt;
  const lang: GuildTutLang = rt.lang ? normLang(rt.lang) : getFallbackLang();
  const t = (vi: string, en: string, id: string): string =>
    rt.tr3 ? rt.tr3(vi, en, id) : pick3(lang, vi, en, id);

  const cloud = useCloudState ? useCloudState() : null;
  const uid = String(cloud?.user?.uid || '').trim();
  const isBanned = Boolean(cloud?.isCurrentAccountBanned);
  const isKicked = Boolean(cloud?.isKickedByOtherDevice);
  const shopDay = Math.max(1, Math.floor(Number(rt.shopDay) || 1));
  const inShop = (rt.inGame ?? true) && rt.phase === 'shop';

  const [step, setStepState]: [GuildTutStep, (v: GuildTutStep) => void] = I(() => activeStep);
  const [rect, setRect]: [SpotlightRect | null, (v: SpotlightRect | null) => void] = I(null);
  const [step3Kind, setStep3Kind]: [Step3Kind, (v: Step3Kind) => void] = I('join');
  const [joinMode, setJoinMode]: ['open' | 'apply', (v: 'open' | 'apply') => void] = I('open');
  const [waitingJoinBtn, setWaitingJoinBtn]: [boolean, (v: boolean) => void] = I(false);
  const [noteHeight, setNoteHeight]: [number, (v: number) => void] = I(104);

  const noteRef = L(null);
  const scrolledJoinRef = L(false);
  const seenStep3InfoRef = L(false);
  const missingTargetSinceRef = L(0);

  const setStep = (next: GuildTutStep) => {
    activeStep = next;
    setStepState(next);
    emitTut();
    notifyOverlaySync();
  };

  qf(() => {
    const onSub = () => setStepState(activeStep);
    subs.add(onSub);
    return () => {
      subs.delete(onSub);
    };
  }, []);

  // Kiểm tra điều kiện 1 lần cho UID hiện tại (cả người chơi mới từ Ngày 1 lẫn người chơi cũ chưa vào Hội)
  qf(() => {
    if (!uid || shopDay < GUILD_TUT_MIN_DAY || isBanned || isKicked) return;
    if (isGuildTutorialDone(uid)) {
      checkedUids.set(uid, 'ineligible');
      return;
    }
    if (isGuildMemberNow()) {
      markGuildTutorialDone(uid);
      return;
    }
    const status = checkedUids.get(uid);
    if (status === 'checking' || status === 'eligible' || status === 'ineligible') return;
    const retryAt = retryAfterByUid.get(uid) || 0;
    if (Date.now() < retryAt) return;

    let cancelled = false;
    checkedUids.set(uid, 'checking');
    guildStateApi({ fresh: false })
      .then((res) => {
        if (cancelled) return;
        if (!res || !res.ok) {
          checkedUids.delete(uid);
          retryAfterByUid.set(uid, Date.now() + 30000);
          return;
        }
        const hasPendingApps = Array.isArray(res.appliedGuildIds) && res.appliedGuildIds.length > 0;
        if (res.mine || res.myApplication || hasPendingApps) {
          markGuildTutorialDone(uid);
          return;
        }
        checkedUids.set(uid, 'eligible');
        emitTut();
      })
      .catch(() => {
        if (!cancelled) {
          checkedUids.delete(uid);
          retryAfterByUid.set(uid, Date.now() + 30000);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [uid, shopDay, isBanned, isKicked]);

  // Reset nếu đăng xuất / đổi tài khoản / rời màn tiệm / bị khóa
  qf(() => {
    activeUid = uid;
    const eligibleNow = shouldStartGuildTutorial({
      uid,
      shopDay,
      inShop,
      isBanned,
      isKicked,
      isDone: isGuildTutorialDone(uid),
      isMember: isGuildMemberNow(),
    });
    if (!eligibleNow) {
      if (activeStep !== 'idle') {
        activeStep = 'idle';
        setStepState('idle');
        setRect(null);
        emitTut();
        notifyOverlaySync();
      }
    }
  }, [uid, inShop, shopDay, isBanned, isKicked]);

  // Tự động kích hoạt Bước 1 khi tiệm rảnh (không có hướng dẫn/hộp thoại khác) và nút ••• đã hiển thị ổn định
  qf(() => {
    if (step !== 'idle') return;
    if (
      !shouldStartGuildTutorial({
        uid,
        shopDay,
        inShop,
        isBanned,
        isKicked,
        isDone: isGuildTutorialDone(uid),
        isMember: false,
      })
    ) {
      return;
    }
    if (isGuildMemberNow()) {
      markGuildTutorialDone(uid);
      return;
    }

    let cancelled = false;
    let readyTicks = 0;

    const timer = window.setInterval(() => {
      if (cancelled) return;
      if (activeStep !== 'idle') return;
      if (isGuildTutorialDone(uid)) {
        window.clearInterval(timer);
        return;
      }
      if (isGuildMemberNow()) {
        markGuildTutorialDone(uid);
        window.clearInterval(timer);
        return;
      }
      if (checkedUids.get(uid) !== 'eligible') {
        readyTicks = 0;
        return;
      }
      const gameplayYield = Boolean(
        (window as any).__TTC_GAMEPLAY_TUT?.shouldGuildTutorialYield?.({
          saveKey: String(rt.saveScopeKey || ''),
          phase: String(rt.phase || ''),
          day: shopDay,
          level: Number(rt.shopLevel) || 1,
          shopOpened: Boolean(rt.shopOpened),
        }),
      );
      const moreBtn = document.getElementById('hl-more');
      const moreRect = measureTarget(moreBtn, 6);
      if (gameplayYield || !moreRect || hasBlockingUiForStep1()) {
        readyTicks = 0;
        return;
      }
      readyTicks += 1;
      if (readyTicks >= 3) {
        window.clearInterval(timer);
        scrolledJoinRef.current = false;
        seenStep3InfoRef.current = false;
        missingTargetSinceRef.current = 0;
        setStep('step1');
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [step, uid, inShop, shopDay, isBanned, isKicked]);

  // Theo dõi chuyển bước & đo vị trí nút đang khoanh vùng
  qf(() => {
    if (step === 'idle') {
      setRect(null);
      setWaitingJoinBtn(false);
      scrolledJoinRef.current = false;
      missingTargetSinceRef.current = 0;
      return;
    }

    if (uid && isGuildMemberNow()) {
      markGuildTutorialDone(uid);
      return;
    }

    let alive = true;

    const syncStepAndMeasure = () => {
      if (!alive || activeStep === 'idle') return;

      if (uid && isGuildMemberNow()) {
        markGuildTutorialDone(uid);
        return;
      }

      const guildOpen = isGuildModalOpenNow();
      const popEl = document.getElementById('hl-pop');

      // Điều phối chuyển bước tự động theo thao tác thật của người chơi
      if (activeStep === 'step1') {
        if (guildOpen) {
          scrolledJoinRef.current = false;
          missingTargetSinceRef.current = 0;
          setStep('step3');
          return;
        }
        if (popEl) {
          missingTargetSinceRef.current = 0;
          setStep('step2');
          return;
        }
        const target = document.getElementById('hl-more') as HTMLElement | null;
        const measured = measureTarget(target, 6);
        if (!measured) {
          if (!missingTargetSinceRef.current) missingTargetSinceRef.current = Date.now();
          if (Date.now() - missingTargetSinceRef.current > 1200) {
            setStep('idle');
            return;
          }
        } else {
          missingTargetSinceRef.current = 0;
        }
        setRect(measured);
        return;
      }

      if (activeStep === 'step2') {
        if (guildOpen) {
          scrolledJoinRef.current = false;
          missingTargetSinceRef.current = 0;
          setStep('step3');
          return;
        }
        if (!popEl) {
          if (!missingTargetSinceRef.current) missingTargetSinceRef.current = Date.now();
          if (Date.now() - missingTargetSinceRef.current > 250) {
            missingTargetSinceRef.current = 0;
            setStep('step1');
          }
          return;
        }
        missingTargetSinceRef.current = 0;
        const tile = document.querySelector('[data-guild-tut="tile"]') as HTMLElement | null;
        setRect(measureTarget(tile, 5));
        return;
      }

      if (activeStep === 'step3') {
        if (!guildOpen) {
          if (!missingTargetSinceRef.current) missingTargetSinceRef.current = Date.now();
          if (Date.now() - missingTargetSinceRef.current > 350) {
            missingTargetSinceRef.current = 0;
            if (uid && (isGuildMemberNow() || seenStep3InfoRef.current)) {
              markGuildTutorialDone(uid);
            } else {
              setStep('idle');
            }
          }
          return;
        }

        // Nếu có hộp thoại phụ đang mở bên trong Hội (VD: bảng giới thiệu Quỹ Hội) -> tạm nhường để không chặn thao tác
        if (document.querySelector('.ttc-gd-root .in-modal, .ttc-gd-root .gd-claim-modal')) {
          missingTargetSinceRef.current = 0;
          setWaitingJoinBtn(false);
          setRect(null);
          return;
        }

        const joinBtn = document.querySelector('[data-guild-tut="join"]') as HTMLElement | null;
        if (joinBtn) {
          missingTargetSinceRef.current = 0;
          setWaitingJoinBtn(false);
          setStep3Kind('join');
          const modeAttr = joinBtn.getAttribute('data-guild-mode') === 'apply' ? 'apply' : 'open';
          setJoinMode(modeAttr);

          if (!scrolledJoinRef.current) {
            scrolledJoinRef.current = true;
            try {
              joinBtn.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
            } catch {
              try {
                joinBtn.scrollIntoView({ block: 'center' });
              } catch {}
            }
          }
          setRect(measureTarget(joinBtn, 6));
          return;
        }

        // Người chơi chưa đạt Cấp 3: khoanh sáng thẻ điều kiện mở khóa ngay trong giao diện Hội
        const gateCard = document.querySelector('[data-guild-tut="gate"]') as HTMLElement | null;
        if (gateCard) {
          missingTargetSinceRef.current = 0;
          seenStep3InfoRef.current = true;
          setWaitingJoinBtn(false);
          setStep3Kind('gate');
          setRect(measureTarget(gateCard, 6));
          return;
        }

        // Nếu đang tải danh sách hội -> chờ tạm trước khi fallback sang thẻ giới thiệu Sảnh
        const gdRoot = document.querySelector('.ttc-gd-root');
        const hasNote = Boolean(gdRoot?.querySelector('.gd-note'));
        if (hasNote) {
          setWaitingJoinBtn(true);
          setRect(null);
          return;
        }

        // Người chơi đã đủ Cấp 3 nhưng hiện chưa có hội mở chỗ / chưa có hội nào trên server
        const lobbyCard = document.querySelector('[data-guild-tut="lobby"]') as HTMLElement | null;
        if (lobbyCard) {
          missingTargetSinceRef.current = 0;
          seenStep3InfoRef.current = true;
          setWaitingJoinBtn(false);
          setStep3Kind('lobby');
          setRect(measureTarget(lobbyCard, 6));
          return;
        }

        // Đã gửi đơn xong hoặc lỗi tải -> kết thúc gọn
        if (!missingTargetSinceRef.current) missingTargetSinceRef.current = Date.now();
        if (Date.now() - missingTargetSinceRef.current > 900) {
          if (uid && (isGuildMemberNow() || seenStep3InfoRef.current)) {
            markGuildTutorialDone(uid);
          } else {
            setStep('idle');
          }
        }
      }
    };

    syncStepAndMeasure();
    const raf1 = window.requestAnimationFrame(syncStepAndMeasure);
    const interval = window.setInterval(syncStepAndMeasure, 120);
    const unsubOverlay =
      typeof window !== 'undefined'
        ? (window as any).__TTC_OVERLAY_SYNC?.subscribe?.(() => {
            window.requestAnimationFrame(syncStepAndMeasure);
          })
        : null;
    window.addEventListener('resize', syncStepAndMeasure);
    window.addEventListener('scroll', syncStepAndMeasure, true);

    return () => {
      alive = false;
      window.cancelAnimationFrame(raf1);
      window.clearInterval(interval);
      if (typeof unsubOverlay === 'function') unsubOverlay();
      window.removeEventListener('resize', syncStepAndMeasure);
      window.removeEventListener('scroll', syncStepAndMeasure, true);
    };
  }, [step, uid]);

  qf(() => {
    if (step === 'idle' || waitingJoinBtn || !rect) return;
    const measureNote = () => {
      const h = Math.round(noteRef.current?.offsetHeight || 0);
      if (h > 40 && Math.abs(h - noteHeight) > 2) {
        setNoteHeight(h);
      }
    };
    measureNote();
    const raf = window.requestAnimationFrame(measureNote);
    return () => window.cancelAnimationFrame(raf);
  }, [step, waitingJoinBtn, rect?.top, rect?.bottom, joinMode, step3Kind, lang]);

  if (step === 'idle' || !uid || !inShop) return null;
  if (step === 'step3' && waitingJoinBtn) {
    // Trong lúc bảng Hội tải dữ liệu < 1s: hiển thị hộp nhỏ có nút Bỏ qua, không chặn thao tác bảng Hội
    return U('div', {
      class: 'ttc-gtut-layer ttc-gtut-loading',
      children: U('div', {
        class: 'paper paper-tape tut ttc-gtut-note floating',
        children: [
          U('div', {
            class: 'ttc-gtut-msg',
            children: t('Đang mở Hội Nhóm…', 'Opening Guild…', 'Membuka Grup…'),
          }),
          U('div', {
            class: 'ttc-gtut-foot',
            children: [
              U('span', { class: 'ttc-gtut-step', children: '3 / 3' }),
              U('button', {
                type: 'button',
                class: 'ttc-gtut-skip',
                onClick: (ev: any) => {
                  ev.stopPropagation();
                  H?.play?.('page');
                  markGuildTutorialDone(uid);
                },
                children: t('Bỏ qua', 'Skip', 'Lewati'),
              }),
            ],
          }),
        ],
      }),
    });
  }

  if (!rect) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const noteW = Math.min(268, Math.max(210, vw - 24));
  const estNoteH = Math.max(88, noteHeight);
  const placeAbove = rect.top >= estNoteH + 26;
  const noteTop = placeAbove
    ? clamp(rect.top - estNoteH - 18, 12, vh - estNoteH - 12)
    : clamp(rect.bottom + 18, 12, vh - estNoteH - 12);
  const targetCx = rect.left + rect.width / 2;
  const noteLeft = clamp(Math.round(targetCx - noteW / 2), 12, Math.max(12, vw - noteW - 12));
  const arrowLeftPx = clamp(Math.round(targetCx - noteLeft), 24, noteW - 24);
  const arrowDir = placeAbove ? 'down' : 'up';

  const msgHtml =
    step === 'step1'
      ? t(
          'Chào chủ tiệm! Bấm nút <b>•••</b> này để khám phá tính năng <b>Hội Nhóm</b> mới nha.',
          'Hey shop owner! Tap <b>•••</b> here to explore the new <b>Guilds</b> feature.',
          'Halo pemilik toko! Ketuk <b>•••</b> di sini untuk lihat fitur <b>Grup</b> baru.'
        )
      : step === 'step2'
        ? t(
            'Chọn <b>Hội Nhóm</b> để xem các hội chủ tiệm, rương tuần và điều kiện tham gia nè!',
            'Tap <b>Guild</b> to browse guilds, weekly chests, and join rules!',
            'Pilih <b>Grup</b> untuk melihat daftar grup, peti mingguan & syarat gabung!'
          )
        : step3Kind === 'gate'
          ? t(
              `Đạt <b>Cấp tiệm ${GUILD_MIN_LEVEL}</b> và <b>Ngày ${GUILD_MIN_DAY}</b> bạn có thể gia nhập hội, còn đạt <b>Cấp ${GUILD_CREATE_LEVEL}</b> có thể tự lập hội riêng! Trong lúc chờ, xem trước các hội bên dưới nha.`,
              `Reach <b>Shop Lv.${GUILD_MIN_LEVEL}</b> and <b>Day ${GUILD_MIN_DAY}</b> to join a guild, or <b>Lv.${GUILD_CREATE_LEVEL}</b> to create your own! Meanwhile, preview active guilds below.`,
              `Capai <b>Toko Lv.${GUILD_MIN_LEVEL}</b> dan <b>Hari ${GUILD_MIN_DAY}</b> untuk gabung grup, atau <b>Lv.${GUILD_CREATE_LEVEL}</b> untuk buat grup sendiri! Sambil menunggu, lihat grup aktif di bawah.`
            )
          : step3Kind === 'lobby'
            ? t(
                `Tại đây bạn có thể tìm hội theo tên/tag, xem quyền lợi hội hoặc đạt <b>Cấp ${GUILD_CREATE_LEVEL}</b> để tự lập hội riêng nha!`,
                `Search guilds by name/tag, review guild perks, or reach <b>Lv.${GUILD_CREATE_LEVEL}</b> to start your own!`,
                `Cari grup lewat nama/tag, lihat manfaat grup, atau capai <b>Lv.${GUILD_CREATE_LEVEL}</b> untuk bikin grup sendiri!`
              )
            : joinMode === 'apply'
              ? t(
                  'Chọn hội bạn thích rồi bấm <b>Xin vào</b> để mở rương tuần & nhận buff xịn cho tiệm nha!',
                  'Pick a guild you like and tap <b>Apply</b> for weekly chests & shop buffs!',
                  'Pilih grup favoritmu lalu ketuk <b>Daftar</b> untuk peti mingguan & buff toko!'
                )
              : t(
                  'Chọn hội bạn thích rồi bấm <b>Vào hội</b> để cùng mở rương tuần & nhận buff cho tiệm nha!',
                  'Pick a guild you like and tap <b>Join</b> to unlock weekly chests & shop buffs!',
                  'Pilih grup favoritmu lalu ketuk <b>Gabung</b> untuk buka peti & buff toko!'
                );

  const stepLabel = step === 'step1' ? '1 / 3' : step === 'step2' ? '2 / 3' : '3 / 3';
  const isAckStep3 = step === 'step3' && (step3Kind === 'gate' || step3Kind === 'lobby');

  const blockOutside = (ev: any) => {
    ev.stopPropagation();
    ev.preventDefault();
  };

  return U('div', {
    class: 'ttc-gtut-layer',
    'aria-live': 'polite',
    children: [
      // 4 màn chắn trong suốt bao quanh ô khoanh sáng: chặn bấm nhầm ra ngoài, giữ nguyên click vào đúng nút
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

      // Vòng spotlight làm tối xung quanh & khoanh sáng đúng nút mục tiêu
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

      // Tờ ghi chú vàng kèm lời thoại & nút Đã hiểu / Bỏ qua
      U('div', {
        ref: noteRef,
        class: 'paper paper-tape tut ttc-gtut-note',
        role: 'dialog',
        'aria-label': t('Hướng dẫn vào Hội Nhóm', 'Guild Guide', 'Panduan Grup'),
        style: {
          left: `${noteLeft}px`,
          top: `${noteTop}px`,
          width: `${noteW}px`,
          transform: 'rotate(-1.2deg)',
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
              U('button', {
                type: 'button',
                class: isAckStep3 ? 'btn btn-green tiny' : 'ttc-gtut-skip',
                onClick: (ev: any) => {
                  ev.stopPropagation();
                  H?.play?.(isAckStep3 ? 'ok' : 'page');
                  markGuildTutorialDone(uid);
                },
                children: isAckStep3
                  ? t('Đã hiểu', 'Got it', 'Mengerti')
                  : t('Bỏ qua', 'Skip', 'Lewati'),
              }),
            ],
          }),
          U('span', {
            class: `tut-arrow ${arrowDir}`,
            style: { left: `${arrowLeftPx}px` },
            'aria-hidden': 'true',
            children: renderGuildArrowIcon(U, cB),
          }),
        ],
      }),
    ],
  });
}

if (typeof window !== 'undefined') {
  (window as any).__TTC_GUILD_TUT = {
    renderHost: renderGuildTutorialHost,
    markDone: markGuildTutorialDone,
    dismiss: dismissGuildTutorialActive,
    isDone: isGuildTutorialDone,
    isActive: isGuildTutorialActive,
  };
}
