// Hệ Thống Thăm Tiệm & Nhà Người Chơi Khác (Phố Hàng Xóm — Toàn Màn Hình)
// Bước thẳng vào khu phố (Nhà riêng bên trái + Tiệm Trái Cây bên phải) & vào trong nhà (house.html?view=1) ở chế độ chỉ đọc.

import { fetchVisitProfileApi, likeVisitedShopApi, type PublicVisitProfile } from './workerApi';

export type VisitViewTab = 'shop' | 'exterior' | 'interior';
export type VisitDirTab = 'decor' | 'days' | 'money';
export type VisitScene = 'street' | 'inside';
export type VisitCameraZone = 'house' | 'shop';

export interface VisitModalState {
  open: boolean;
  mode: 'hub' | 'player';
  targetUid: string;
  initialTab: VisitViewTab;
  seedName: string;
}

export interface VisitUIRuntime {
  U: any;
  I: any; // useState
  qf: any; // useEffect
  L: any; // useRef
  K: (...args: any[]) => string;
  H: { play: (id: string) => void };
  G: (msg: string, kind?: string, ms?: number) => void;
  P: (amount: number) => string;
  tr3: (vi: string, en?: string, id?: string) => string;
  fp: (vi: string, en: string) => string;
  useCloudState: () => any;
  Eye: any;
}

const DEFAULT_STATE: VisitModalState = {
  open: false,
  mode: 'hub',
  targetUid: '',
  initialTab: 'shop',
  seedName: '',
};

let visitState: VisitModalState = { ...DEFAULT_STATE };
const visitSubs = new Set<(st: VisitModalState) => void>();

function emitVisitState() {
  const snap = { ...visitState };
  visitSubs.forEach((fn) => {
    try {
      fn(snap);
    } catch {}
  });
}

export function getVisitModalState(): VisitModalState {
  return { ...visitState };
}

export function isVisitModalOpen(): boolean {
  return visitState.open;
}

export function subscribeVisitModal(fn: (st: VisitModalState) => void): () => void {
  visitSubs.add(fn);
  return () => visitSubs.delete(fn);
}

export function openVisitHub(): void {
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.prepareOpen?.('visit'); } catch {}
  }
  visitState = {
    open: true,
    mode: 'hub',
    targetUid: '',
    initialTab: 'shop',
    seedName: '',
  };
  emitVisitState();
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }
}

export function openVisitPlayer(
  targetUid: string,
  opts?: { tab?: VisitViewTab; shopName?: string },
): void {
  const clean = String(targetUid || '').trim();
  if (!clean) {
    openVisitHub();
    return;
  }
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.prepareOpen?.('visit'); } catch {}
  }
  visitState = {
    open: true,
    mode: 'player',
    targetUid: clean,
    initialTab: opts?.tab || 'shop',
    seedName: String(opts?.shopName || '').trim(),
  };
  emitVisitState();
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }
}

export function closeVisitModal(): void {
  if (!visitState.open) return;
  visitState = { ...DEFAULT_STATE };
  emitVisitState();
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }
}

const UID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;

function buildSyntheticShopState(profile: PublicVisitProfile, isNight: boolean): any {
  const s = profile.shop;
  const equipment: Record<string, { owned: boolean; broken: boolean }> = {};
  for (const id of s.equipment || []) {
    equipment[id] = { owned: true, broken: false };
  }

  const employees: Record<string, any> = {};
  for (const emp of s.employees || []) {
    if (!emp?.id) continue;
    employees[emp.id] = {
      id: emp.id,
      hired: true,
      hiredDay: 1,
      station: emp.station || undefined,
      title: emp.title || undefined,
      branch: emp.branch === 'branch2' ? 'branch2' : 'main',
      coverDays: [],
      absentDays: [],
    };
  }

  const inventory: Record<string, number> = {};
  const fruits = Array.isArray(s.fruits) && s.fruits.length > 0 ? s.fruits : ['oi', 'xoai', 'cam', 'dua_hau'];
  for (const fid of fruits) {
    inventory[fid] = 12;
  }

  return {
    _visitMode: true,
    _visitWardrobe: s.wardrobe || null,
    seed: 2026,
    day: Math.max(1, Number(s.day) || 1),
    level: Math.max(1, Number(s.level) || 1),
    reputation: Math.max(0, Number(s.reputation) || 0),
    money: 0,
    meta: {
      shopName: s.shopName || profile.shopName || 'Tiệm Trái Cây',
      owner: s.owner === 'chi' ? 'chi' : 'anh',
    },
    equipment,
    employees,
    inventory,
    pets: s.petId ? { active: s.petId, owned: [s.petId] } : { active: null, owned: [] },
    app: { joined: Boolean(s.appJoined) },
    branches:
      s.activeBranch === 'branch2' && s.branch2DistrictId
        ? { active: 'branch2', branch2: { districtId: s.branch2DistrictId } }
        : { active: 'main' },
    econ: {
      power: { cuts: [], generators: {}, running: {} },
      premises: {
        owned: s.premisesOwned ? { main: true, branch2: true } : {},
      },
    },
    flags: {},
    _visitGuildFlag:
      profile.guild?.equippedFlag
        ? {
            color: profile.guild.guildColor || '#e11d48',
            icon: profile.guild.guildIcon || 'crown',
            tag: profile.guild.guildTag || '',
          }
        : null,
    shop: {
      opened: true,
      closed: false,
      clockMin: isNight ? 1175 : 570,
      customers: [],
      tasks: {},
      online: { orders: [], shippers: [] },
    },
  };
}

export function renderVisitPixelIcon(U: any, size = 22) {
  return U('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    'aria-hidden': 'true',
    style: { display: 'block', flexShrink: 0 },
    children: [
      U('path', {
        d: 'M3 10.5L12 3.5L21 10.5V20C21 20.55 20.55 21 20 21H4C3.45 21 3 20.55 3 20V10.5Z',
        fill: '#ffe9b8',
        stroke: '#2b1d16',
        strokeWidth: '2',
        strokeLinejoin: 'round',
      }),
      U('path', {
        d: 'M2 11L12 3L22 11H19.2L12 5.4L4.8 11H2Z',
        fill: '#e35d3b',
        stroke: '#2b1d16',
        strokeWidth: '1.7',
        strokeLinejoin: 'round',
      }),
      U('rect', {
        x: '9.5',
        y: '13.5',
        width: '5',
        height: '7.5',
        rx: '1.2',
        fill: '#9c5a2c',
        stroke: '#2b1d16',
        strokeWidth: '1.6',
      }),
      U('path', {
        d: 'M17.5 14.3C17.5 13.4 18.2 12.8 19 12.8C19.5 12.8 19.9 13.1 20.1 13.4C20.3 13.1 20.7 12.8 21.2 12.8C22 12.8 22.7 13.4 22.7 14.3C22.7 15.8 20.1 17.5 20.1 17.5C20.1 17.5 17.5 15.8 17.5 14.3Z',
        fill: '#ef4444',
        stroke: '#2b1d16',
        strokeWidth: '1.3',
        strokeLinejoin: 'round',
      }),
    ],
  });
}

function renderHeartSvg(U: any, filled: boolean, size = 16) {
  return U('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: filled ? '#ef4444' : 'none',
    stroke: filled ? '#991b1b' : 'currentColor',
    strokeWidth: '2.2',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    style: { display: 'block', flexShrink: 0 },
    children: U('path', {
      d: 'M12 21s-7-4.5-9.2-8.4C1.2 9.6 2.8 5.8 6.4 5.2c2-.3 3.9.6 5.6 2.4 1.7-1.8 3.6-2.7 5.6-2.4 3.6.6 5.2 4.4 3.6 7.4C19 16.5 12 21 12 21z',
    }),
  });
}

function renderSunMoonSvg(U: any, isNight: boolean, size = 15) {
  if (isNight) {
    return U('svg', {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: '#fde047',
      stroke: '#2b1d16',
      strokeWidth: '1.8',
      'aria-hidden': 'true',
      children: U('path', { d: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z' }),
    });
  }
  return U('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: '#facc15',
    stroke: '#2b1d16',
    strokeWidth: '1.8',
    strokeLinecap: 'round',
    'aria-hidden': 'true',
    children: [
      U('circle', { cx: '12', cy: '12', r: '4.5' }),
      U('path', { d: 'M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8' }),
    ],
  });
}

// ============================================================================
// NATIVE DOOR TRANSITION (Matches LotDoor pixel-art iris + real cropped door)
// ============================================================================
const DOOR_PIXEL_SCALE = 4;

interface VisitDoorVeil {
  v: HTMLDivElement;
  cv: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  w: number;
  h: number;
}

const doorEase = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const nextAnimFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const waitDoorMs = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, Math.max(0, ms)));

function prefersReducedDoorMotion(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function maxIrisRadius(x: number, y: number): number {
  const iw = window.innerWidth || 800;
  const ih = window.innerHeight || 600;
  return (
    Math.max(
      Math.hypot(x, y),
      Math.hypot(iw - x, y),
      Math.hypot(x, ih - y),
      Math.hypot(iw - x, ih - y),
    ) + 24
  );
}

function createVisitDoorVeil(): VisitDoorVeil {
  const existing = document.getElementById('vst-door-veil');
  if (existing) existing.remove();
  const v = document.createElement('div');
  v.id = 'vst-door-veil';
  v.className = 'vst-door-veil';
  v.innerHTML =
    '<canvas class="vst-dv-iris" aria-hidden="true"></canvas>' +
    '<div class="vst-dv-card" hidden>' +
    '<span class="vst-dv-label"></span>' +
    '<div class="vst-dv-door" aria-hidden="true"><i class="vst-dv-light"></i><i class="vst-dv-leaf"></i></div>' +
    '<div class="vst-dv-real" aria-hidden="true" hidden><canvas></canvas><i class="vst-dv-glow"></i></div>' +
    '<b class="vst-dv-name"></b>' +
    '<small class="vst-dv-sub"></small>' +
    '</div>';
  document.body.appendChild(v);
  const cv = v.querySelector('canvas.vst-dv-iris') as HTMLCanvasElement;
  const w = Math.ceil((window.innerWidth || 800) / DOOR_PIXEL_SCALE) + 1;
  const h = Math.ceil((window.innerHeight || 600) / DOOR_PIXEL_SCALE) + 1;
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return { v, cv, g, w, h };
}

function paintVisitIris(veil: VisitDoorVeil, x: number, y: number, r: number, ringAlpha: number): void {
  const { g, w, h } = veil;
  const cx = x / DOOR_PIXEL_SCALE;
  const cy = y / DOOR_PIXEL_SCALE;
  const cr = r / DOOR_PIXEL_SCALE;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#2b1740';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,233,160,.35)';
  for (let u = 0; u < 26; u++) {
    const sx = (u * 97.3) % w;
    const sy = (u * 53.7 + u * u) % h;
    if (Math.hypot(sx - cx, sy - cy) > cr + 3) {
      g.fillRect(Math.floor(sx), Math.floor(sy), 1, 1);
    }
  }
  if (cr <= 0.4) return;
  g.fillStyle = `rgba(240,204,106,${(0.55 * ringAlpha).toFixed(3)})`;
  g.beginPath();
  g.arc(cx, cy, cr + 2.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = `rgba(255,233,160,${(0.8 * ringAlpha).toFixed(3)})`;
  g.beginPath();
  g.arc(cx, cy, cr + 1, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.arc(cx, cy, cr, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = 'source-over';
}

async function animateVisitIris(
  veil: VisitDoorVeil,
  x: number,
  y: number,
  fromR: number,
  toR: number,
  durationMs: number,
): Promise<void> {
  const t0 = performance.now();
  for (;;) {
    if (!veil.v.isConnected) return;
    const raw = Math.min(1, (performance.now() - t0) / Math.max(1, durationMs));
    const eased = doorEase(raw);
    const curR = fromR + (toR - fromR) * eased;
    paintVisitIris(veil, x, y, curR, 1 - Math.abs(0.5 - eased) * 0.9);
    if (raw >= 1) break;
    await nextAnimFrame();
  }
}

function showVisitDoorCard(
  veil: VisitDoorVeil,
  show: boolean,
  opts?: {
    title: string;
    subtitle: string;
    tier?: number;
    croppedDoor?: HTMLCanvasElement | null;
    isExit?: boolean;
  },
): void {
  const card = veil.v.querySelector('.vst-dv-card') as HTMLDivElement | null;
  if (!card) return;
  card.hidden = !show;
  if (!show || !opts) return;

  const realBox = card.querySelector('.vst-dv-real') as HTMLDivElement | null;
  const fallbackDoor = card.querySelector('.vst-dv-door') as HTMLDivElement | null;
  const cropped = !opts.isExit ? opts.croppedDoor || null : null;
  if (realBox && fallbackDoor) {
    realBox.hidden = !cropped;
    fallbackDoor.hidden = Boolean(cropped);
    if (cropped) {
      const rcv = realBox.querySelector('canvas') as HTMLCanvasElement | null;
      if (rcv) {
        rcv.width = cropped.width;
        rcv.height = cropped.height;
        const rctx = rcv.getContext('2d');
        if (rctx) {
          rctx.imageSmoothingEnabled = false;
          rctx.drawImage(cropped, 0, 0);
        }
      }
    }
  }

  const nameEl = card.querySelector('.vst-dv-name') as HTMLElement | null;
  const subEl = card.querySelector('.vst-dv-sub') as HTMLElement | null;
  const labelEl = card.querySelector('.vst-dv-label') as HTMLElement | null;
  if (nameEl) nameEl.textContent = opts.title;
  if (subEl) subEl.textContent = opts.subtitle;
  if (labelEl) {
    labelEl.textContent = '';
    const LotLabel = (window as any).LotLabel;
    if (!opts.isExit && LotLabel && typeof LotLabel.paint === 'function') {
      try {
        const painted = LotLabel.paint(Math.max(0, Number(opts.tier) || 0), '', performance.now() / 1000);
        const src = painted?.c;
        if (src && src.width > 0 && src.height > 0) {
          const out = document.createElement('canvas');
          out.width = src.width;
          out.height = src.height;
          out.getContext('2d')?.drawImage(src, 0, 0);
          const dispW = Math.min(src.width * 0.5, 320, (window.innerWidth || 400) * 0.86);
          out.style.width = `${Math.round(dispW)}px`;
          out.style.height = `${Math.round((dispW * src.height) / src.width)}px`;
          labelEl.appendChild(out);
          if (nameEl) nameEl.hidden = true;
        } else if (nameEl) {
          nameEl.hidden = false;
        }
      } catch {
        if (nameEl) nameEl.hidden = false;
      }
    } else if (nameEl) {
      nameEl.hidden = false;
    }
  }

  card.classList.remove('open');
  void card.offsetWidth;
  card.classList.add('open');
}

function hasHouseInteriorData(p: PublicVisitProfile | null): boolean {
  if (!p?.house?.built) return false;
  if (Array.isArray(p.house.decor?.floors) && p.house.decor.floors.length > 0) return true;
  if (p.house.room && Array.isArray(p.house.room.blocks) && p.house.room.blocks.length > 0) return true;
  return false;
}

export function renderVisitModal(rt: VisitUIRuntime) {
  const { U, I, qf, L, K, H, G, P, tr3, useCloudState, Eye } = rt;
  const cloud = useCloudState();
  const [st, setSt] = I(() => getVisitModalState());

  // Hub state
  const [dirTab, setDirTab] = I('decor' as VisitDirTab);
  const [queryText, setQueryText] = I('');

  // Full-screen player visit state
  const [scene, setScene] = I('street' as VisitScene);
  const [cameraZone, setCameraZone] = I('shop' as VisitCameraZone);
  const [isNight, setIsNight] = I(false);
  const [loading, setLoading] = I(false);
  const [errorMsg, setErrorMsg] = I('');
  const [profile, setProfile] = I(null as PublicVisitProfile | null);
  const [likeBusy, setLikeBusy] = I(false);
  const [likePop, setLikePop] = I(false);
  const [houseEngineReady, setHouseEngineReady] = I(false);
  const [insideUrl, setInsideUrl] = I('');
  const [retryTick, setRetryTick] = I(0);

  const streetWrapRef = L(null as HTMLDivElement | null);
  const streetCanvasRef = L(null as HTMLCanvasElement | null);
  const insideIframeRef = L(null as HTMLIFrameElement | null);
  const insideLoadResolveRef = L(null as (() => void) | null);
  const doorBusyRef = L(false);
  const activeVeilRef = L(null as VisitDoorVeil | null);
  const eyeRef = L(null as any);
  const synthStateRef = L(null as any);
  const profileRef = L(null as PublicVisitProfile | null);
  const isNightRef = L(false);
  const suppressTapUntilRef = L(0);
  const returnToHouseRef = L(false);
  const fetchReqIdRef = L(0);

  profileRef.current = profile;
  isNightRef.current = isNight;

  // Mute player's own shop audio (ambient/loops/SFX/QR voice) while visiting another player's shop/house
  qf(() => {
    const active = Boolean(st.open && st.mode === 'player');
    if (!active) return;
    (window as any).__TTC_SET_VISIT_MUTE?.(true);
    return () => {
      (window as any).__TTC_SET_VISIT_MUTE?.(false);
    };
  }, [st.open, st.mode]);

  // Cleanup any lingering door transition veil if visit closes or switches mode
  qf(() => {
    if (!st.open || st.mode !== 'player') {
      if (activeVeilRef.current) {
        activeVeilRef.current.v.remove();
        activeVeilRef.current = null;
      }
      doorBusyRef.current = false;
    }
    return () => {
      if (activeVeilRef.current) {
        activeVeilRef.current.v.remove();
        activeVeilRef.current = null;
      }
    };
  }, [st.open, st.mode]);

  // Subscribe to global open/close commands
  qf(() => {
    setSt(getVisitModalState());
    return subscribeVisitModal((next) => setSt(next));
  }, []);

  // Load leaderboards when opening Hub or Visit World
  qf(() => {
    if (!st.open) return;
    if (!cloud?.decorLeaderboard?.length) cloud?.fetchDecorLeaderboard?.(false);
    if (!cloud?.daysLeaderboard?.length) cloud?.fetchDaysLeaderboard?.(false);
    if (!cloud?.leaderboard?.length) cloud?.fetchLeaderboard?.(false);
  }, [st.open]);

  // Ensure house-lot-engine script is loaded so visited player's house draws natively on the street
  qf(() => {
    if (!st.open || st.mode !== 'player') return;
    let alive = true;
    const homeBridge = (window as any).__TTC_HOME;
    if (homeBridge?.ensureHouseEngineLoaded) {
      homeBridge.ensureHouseEngineLoaded().then((ok: boolean) => {
        if (alive && ok) setHouseEngineReady(true);
      });
    } else if ((window as any).HouseTiers && (window as any).HousePxl) {
      setHouseEngineReady(true);
    }
    return () => {
      alive = false;
    };
  }, [st.open, st.mode]);

  // Fetch player profile when targetUid changes
  qf(() => {
    if (!st.open || st.mode !== 'player' || !st.targetUid) return;
    const reqId = ++fetchReqIdRef.current;
    returnToHouseRef.current = false;
    setScene('street');
    setInsideUrl('');
    setLoading(true);
    setErrorMsg('');
    setProfile(null);

    fetchVisitProfileApi(st.targetUid).then((res) => {
      if (reqId !== fetchReqIdRef.current) return;
      setLoading(false);
      if (!res?.ok || !res.profile) {
        setErrorMsg(
          res?.error ||
            tr3(
              'Không thể tải khu phố của người chơi này lúc này. Vui lòng thử lại sau nha!',
              'Could not load this player’s neighborhood right now. Please try again!',
              'Tidak dapat memuat lingkungan pemain ini saat ini. Coba lagi nanti!',
            ),
        );
        return;
      }
      setProfile(res.profile);
    });
  }, [st.open, st.mode, st.targetUid, st.initialTab, retryTick]);

  // Step back outside to the neighbor's street with native LotDoor exit iris transition
  const exitInsideHouse = async (instant = false) => {
    if (doorBusyRef.current) return;
    H.play('tap');
    if (instant) {
      setScene('street');
      setInsideUrl('');
      setCameraZone('house');
      return;
    }
    doorBusyRef.current = true;
    const reduced = prefersReducedDoorMotion();
    const veil = createVisitDoorVeil();
    activeVeilRef.current = veil;
    const cx = (window.innerWidth || 800) / 2;
    const cy = (window.innerHeight || 600) / 2;
    const p = profileRef.current;
    try {
      if (reduced) {
        veil.v.classList.add('fade');
        paintVisitIris(veil, 0, 0, 0, 0);
        await waitDoorMs(100);
      } else {
        await animateVisitIris(veil, cx, cy, maxIrisRadius(cx, cy), 0, 240);
      }
      showVisitDoorCard(veil, true, {
        title: tr3('Ra ngoài phố', 'Back Outside'),
        subtitle: p?.shopName
          ? `${p.shopName} · ${tr3('Phố hàng xóm', 'Neighbor street')}`
          : tr3('Phố hàng xóm', 'Neighbor street'),
        isExit: true,
      });
      returnToHouseRef.current = true;
      setScene('street');
      setInsideUrl('');
      setCameraZone('house');
      await nextAnimFrame();
      await nextAnimFrame();
      await waitDoorMs(reduced ? 50 : 100);
      showVisitDoorCard(veil, false);
      const homeBridge = (window as any).__TTC_HOME;
      const doorPos = homeBridge?.getVisitDoorScreenPos?.(eyeRef.current, streetCanvasRef.current) || {
        x: cx,
        y: cy,
      };
      if (reduced) {
        veil.v.classList.add('out');
        await waitDoorMs(120);
      } else {
        await animateVisitIris(veil, doorPos.x, doorPos.y, 0, maxIrisRadius(doorPos.x, doorPos.y), 300);
      }
    } finally {
      veil.v.remove();
      if (activeVeilRef.current === veil) activeVeilRef.current = null;
      doorBusyRef.current = false;
    }
  };

  // Listen for 'house-close' postMessage from full-screen house.html?view=1 iframe
  qf(() => {
    if (!st.open || st.mode !== 'player' || scene !== 'inside') return;
    const onMsg = (ev: MessageEvent) => {
      if (ev.origin !== location.origin || !ev.data) return;
      if (ev.data.type === 'house-close') {
        void exitInsideHouse(Boolean(ev.data.instant));
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [st.open, st.mode, scene]);

  // Escape key navigation: inside -> street -> close visit
  qf(() => {
    if (!st.open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        if (st.mode === 'player' && scene === 'inside') {
          void exitInsideHouse(false);
        } else if (!doorBusyRef.current) {
          closeVisitModal();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [st.open, st.mode, scene]);

  // Build synthetic shop state whenever profile or day/night changes
  qf(() => {
    if (!profile) {
      synthStateRef.current = null;
      return;
    }
    synthStateRef.current = buildSyntheticShopState(profile, isNight);
  }, [profile, isNight]);

  // Helper: step inside the visited player's house with native LotDoor enter transition
  const enterInsideHouse = async () => {
    if (doorBusyRef.current) return;
    const p = profileRef.current;
    if (!p) return;
    if (!p.house?.built) {
      H.play('error');
      G(
        p.house?.owned
          ? tr3('Chủ tiệm đã mua đất nhưng chưa khởi công xây nhà.', 'Owner bought a lot but has not built a house yet.')
          : tr3('Chủ tiệm này chưa xây nhà riêng ở khu đất này.', 'This player has not built a house on this lot yet.'),
        'info',
      );
      return;
    }
    if (!hasHouseInteriorData(p)) {
      H.play('error');
      G(
        tr3('Chủ tiệm chưa bày nội thất bên trong nhà.', 'The owner has not decorated the interior yet.'),
        'info',
      );
      return;
    }
    const homeBridge = (window as any).__TTC_HOME;
    const ok = homeBridge?.setVisitHomeView?.(p, isNightRef.current);
    const url = homeBridge?.getVisitHouseIframeUrl?.(p.house);
    if (!ok || !url) {
      G(tr3('Đang tải tài nguyên nhà, thử lại sau giây lát nha!', 'House engine is loading, please try again shortly!'), 'info');
      return;
    }

    doorBusyRef.current = true;
    H.play('tap');
    returnToHouseRef.current = true;

    const tier = Math.max(0, Math.floor(Number(p.house.tier) || 0));
    const doorPos = homeBridge?.getVisitDoorScreenPos?.(eyeRef.current, streetCanvasRef.current) || {
      x: (window.innerWidth || 800) / 2,
      y: (window.innerHeight || 600) * 0.6,
    };
    const croppedDoor: HTMLCanvasElement | null = homeBridge?.cropVisitHouseDoor?.(eyeRef.current) || null;
    const HT = (window as any).HouseTiers;
    const fallbackTitle = HT?.TIERS?.[tier]?.name
      ? `${HT.TIERS[tier].name} · Cấp ${tier + 1}`
      : p.shopName || tr3('Nhà hàng xóm', 'Neighbor House');
    const reduced = prefersReducedDoorMotion();
    const veil = createVisitDoorVeil();
    activeVeilRef.current = veil;

    try {
      if (reduced) {
        veil.v.classList.add('fade');
        paintVisitIris(veil, doorPos.x, doorPos.y, 0, 0);
      } else {
        await animateVisitIris(veil, doorPos.x, doorPos.y, maxIrisRadius(doorPos.x, doorPos.y), 0, 240);
      }

      showVisitDoorCard(veil, true, {
        title: fallbackTitle,
        subtitle: tr3(`Đang vào nhà ${p.shopName || ''}…`, `Entering ${p.shopName || 'house'}…`),
        tier,
        croppedDoor,
        isExit: false,
      });

      const loadPromise = new Promise<void>((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          insideLoadResolveRef.current = null;
          resolve();
        };
        insideLoadResolveRef.current = finish;
        setTimeout(finish, 6000);
      });

      const tLoadStart = performance.now();
      setInsideUrl(url);
      setScene('inside');

      await loadPromise;
      await nextAnimFrame();
      await nextAnimFrame();

      const ifr = insideIframeRef.current;
      const readyCap = 650;
      while (performance.now() - tLoadStart < readyCap) {
        try {
          const cw = ifr?.contentWindow as any;
          if (cw && typeof cw.__ttcHouseReady === 'function' && cw.__ttcHouseReady()) break;
        } catch {}
        await nextAnimFrame();
      }
      await waitDoorMs(Math.max(0, (reduced ? 60 : 120) - (performance.now() - tLoadStart)));

      showVisitDoorCard(veil, false);
      const cx = (window.innerWidth || 800) / 2;
      const cy = (window.innerHeight || 600) / 2;
      if (reduced) {
        veil.v.classList.add('out');
        await waitDoorMs(120);
      } else {
        await animateVisitIris(veil, cx, cy, 0, maxIrisRadius(cx, cy), 280);
      }
    } finally {
      insideLoadResolveRef.current = null;
      veil.v.remove();
      if (activeVeilRef.current === veil) activeVeilRef.current = null;
      doorBusyRef.current = false;
    }
  };

  // Helper: glide street camera to House Lot (left) or Fruit Shop (right)
  const focusStreetZone = (zone: VisitCameraZone, instant = false) => {
    const eye = eyeRef.current;
    const homeBridge = (window as any).__TTC_HOME;
    setCameraZone(zone);
    if (!eye) return;
    const nextPan = zone === 'house' ? Number(homeBridge?.getVisitLotCenterPanX?.(eye)) || 160 : 0;
    eye.visitPanX = nextPan;
    if (instant) {
      eye.panX = nextPan;
    }
  };

  // Mount & run full-screen interactive street canvas (House Lot on LEFT + Live Fruit Shop on RIGHT)
  qf(() => {
    if (!st.open || st.mode !== 'player' || scene !== 'street' || !profile || !Eye) return;
    const cvs = streetCanvasRef.current;
    const wrap = streetWrapRef.current;
    if (!cvs || !wrap) return;

    const homeBridge = (window as any).__TTC_HOME;
    const eye = new Eye();
    eye.visitMode = true;
    eye.visitUid = profile.uid;
    eye.visitHouseData = profile.house || null;
    eyeRef.current = eye;
    eye.mount(cvs);

    const doResize = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        eye.resize(rect.width, rect.height);
      }
    };
    doResize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(doResize) : null;
    ro?.observe(wrap);

    // Choose initial camera focus: start in front of their House if coming from Nhà đẹp or stepping back outside
    const preferHouse =
      (returnToHouseRef.current || st.initialTab === 'interior' || st.initialTab === 'exterior') &&
      Boolean(profile.house?.built);
    const initialZone: VisitCameraZone = preferHouse ? 'house' : 'shop';
    const initialPan = initialZone === 'house' ? Number(homeBridge?.getVisitLotCenterPanX?.(eye)) || 160 : 0;
    eye.visitPanX = initialPan;
    eye.panX = initialPan;
    setCameraZone(initialZone);

    // Drag-to-pan + horizontal wheel navigation (identical feel to the real street)
    let dragging = false;
    let pointerId = -1;
    let startX = 0;
    let startY = 0;
    let startPan = 0;
    let moved = false;

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      dragging = true;
      pointerId = ev.pointerId;
      startX = ev.clientX;
      startY = ev.clientY;
      startPan = Number(eye.panX ?? eye.visitPanX) || 0;
      moved = false;
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!dragging || ev.pointerId !== pointerId) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.35) {
          dragging = false;
          return;
        }
        moved = true;
      }
      const k = Math.max(0.5, Number(eye?.st?.k) || 2);
      const maxPan = Number(homeBridge?.getVisitLotMaxPanX?.(eye)) || 240;
      const nextPan = Math.max(0, Math.min(maxPan, startPan + dx / k));
      eye.visitPanX = nextPan;
      eye.panX = nextPan;
      setCameraZone(nextPan > 42 ? 'house' : 'shop');
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (!dragging || ev.pointerId !== pointerId) return;
      dragging = false;
      if (moved) {
        suppressTapUntilRef.current = performance.now() + 150;
        const centerPan = Number(homeBridge?.getVisitLotCenterPanX?.(eye)) || 160;
        const maxPan = Number(homeBridge?.getVisitLotMaxPanX?.(eye)) || 240;
        const curPan = Number(eye.visitPanX) || 0;
        if (curPan < 22) {
          eye.visitPanX = 0;
          setCameraZone('shop');
        } else if (curPan > maxPan) {
          eye.visitPanX = maxPan;
          setCameraZone('house');
        } else if (Math.abs(curPan - centerPan) < 20) {
          eye.visitPanX = centerPan;
          setCameraZone('house');
        }
      }
    };

    const onWheel = (ev: WheelEvent) => {
      if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) || ev.shiftKey) {
        const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
        const k = Math.max(0.5, Number(eye?.st?.k) || 2);
        const maxPan = Number(homeBridge?.getVisitLotMaxPanX?.(eye)) || 240;
        const nextPan = Math.max(0, Math.min(maxPan, (Number(eye.visitPanX) || 0) - delta / k));
        eye.visitPanX = nextPan;
        setCameraZone(nextPan > 42 ? 'house' : 'shop');
        ev.preventDefault();
      }
    };

    cvs.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    cvs.addEventListener('wheel', onWheel, { passive: false });

    const viewObj = {
      selectedCustomerId: null,
      pullingCord: false,
      arrangedFruits: null,
      ownerBusy: false,
      ownerStation: null,
      ownerRecipeId: null,
      ownerBrew: null,
    };

    let rafId = 0;
    let lastTs = performance.now();
    const tick = (ts: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.1, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const curState = synthStateRef.current;
      if (curState) {
        try {
          eye.render(curState, viewObj, dt);
        } catch {}
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      cvs.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      cvs.removeEventListener('wheel', onWheel);
      try {
        eye.destroy();
      } catch {}
      if (eyeRef.current === eye) eyeRef.current = null;
    };
  }, [st.open, st.mode, scene, profile?.uid, st.initialTab]);

  // When house engine finishes loading, clear cached lot art on the active visit Eye so the house pops in cleanly
  qf(() => {
    if (houseEngineReady && eyeRef.current) {
      eyeRef.current._visitLotCache = null;
    }
  }, [houseEngineReady]);

  if (!st.open) return null;

  const myUid = cloud?.user?.uid || '';

  // Directory candidate lists from loaded leaderboards
  const rawDecor = cloud?.getFilteredDecorLeaderboard
    ? cloud.getFilteredDecorLeaderboard(cloud.decorLeaderboard || [])
    : cloud?.decorLeaderboard || [];
  const rawDays = cloud?.getFilteredLeaderboard
    ? cloud.getFilteredLeaderboard(cloud.daysLeaderboard || [])
    : cloud?.daysLeaderboard || [];
  const rawMoney = cloud?.getFilteredLeaderboard
    ? cloud.getFilteredLeaderboard(cloud.leaderboard || [])
    : cloud?.leaderboard || [];

  const activeDirList = (dirTab === 'decor' ? rawDecor : dirTab === 'days' ? rawDays : rawMoney)
    .filter((e: any) => e && e.uid && e.uid !== myUid);

  const qNorm = String(queryText || '').trim().toLowerCase();
  const filteredDirList = qNorm
    ? activeDirList.filter(
        (e: any) =>
          String(e.shopName || '').toLowerCase().includes(qNorm) ||
          String(e.uid || '').toLowerCase().includes(qNorm),
      )
    : activeDirList;

  const pickRandomNeighbor = (excludeUid?: string) => {
    const pool = (rawDecor.length >= 3 ? rawDecor : rawDays.length ? rawDays : rawMoney).filter(
      (e: any) => e && e.uid && e.uid !== myUid && e.uid !== excludeUid,
    );
    if (!pool.length) {
      G(
        tr3(
          'Chưa có danh sách hàng xóm, đợi tải Bảng xếp hạng xíu nha!',
          'Neighbor list is still loading, please try again shortly!',
          'Daftar tetangga masih dimuat, coba sebentar lagi!',
        ),
        'info',
      );
      return;
    }
    const chosen = pool[Math.floor(Math.random() * Math.min(pool.length, 60))];
    H.play('tap');
    openVisitPlayer(chosen.uid, {
      tab: chosen.decor > 0 ? 'interior' : 'shop',
      shopName: chosen.shopName,
    });
  };

  const handleDirectVisitSubmit = (ev: Event) => {
    ev.preventDefault();
    const raw = String(queryText || '').trim();
    if (!raw) return;
    H.play('tap');
    if (UID_REGEX.test(raw) && !raw.includes(' ') && raw.length >= 12) {
      openVisitPlayer(raw, { tab: 'shop' });
      return;
    }
    if (filteredDirList.length > 0) {
      const hit = filteredDirList[0];
      openVisitPlayer(hit.uid, {
        tab: dirTab === 'decor' ? 'interior' : 'shop',
        shopName: hit.shopName,
      });
      return;
    }
    if (UID_REGEX.test(raw)) {
      openVisitPlayer(raw, { tab: 'shop' });
    } else {
      G(
        tr3(
          'Không tìm thấy tiệm phù hợp. Bạn có thể dán chính xác mã UID người chơi để ghé thăm!',
          'No matching shop found. Paste an exact player UID to visit directly!',
          'Toko tidak ditemukan. Tempel UID pemain yang tepat untuk berkunjung!',
        ),
        'info',
      );
    }
  };

  const handleStreetCanvasClick = (ev: MouseEvent) => {
    if (performance.now() < suppressTapUntilRef.current) return;
    const eye = eyeRef.current;
    const cvs = streetCanvasRef.current;
    if (!eye || !cvs) return;
    const rect = cvs.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;

    // 1. Tap directly on the visited player's House Lot -> step inside their house!
    const homeBridge = (window as any).__TTC_HOME;
    if (homeBridge?.hitTestVisitLot?.(eye, x, y)) {
      enterInsideHouse();
      return;
    }

    // 2. Tap on the visited player's Pet -> pet reaction!
    const petId = eye.hitTestPet?.(x, y);
    if (petId) {
      eye.petReact?.();
      H.play('heart');
      G(
        tr3(
          'Bé thú cưng của chủ tiệm vẫy đuôi mừng khách ghé chơi!',
          "The host's pet wagged happily to greet you!",
          'Hewan peliharaan pemilik toko menyambutmu dengan gembira!',
        ),
        'good',
        2000,
      );
    }
  };

  const handleLikeClick = async () => {
    if (!profile || likeBusy || profile.stats.isSelf || profile.stats.likedToday) return;
    H.play('tap');
    setLikeBusy(true);
    try {
      const res = await likeVisitedShopApi(profile.uid);
      if (res?.ok) {
        H.play('heart');
        setLikePop(true);
        setTimeout(() => setLikePop(false), 450);
        setProfile((prev: PublicVisitProfile | null) =>
          prev
            ? {
                ...prev,
                stats: {
                  ...prev.stats,
                  hearts: typeof res.hearts === 'number' ? res.hearts : prev.stats.hearts + 1,
                  likedToday: true,
                },
              }
            : prev,
        );
        G(
          res.alreadyLiked
            ? tr3('Hôm nay bạn đã thả tim cho tiệm này rồi!', 'You already liked this shop today!')
            : tr3('Đã thả tim cổ vũ chủ tiệm!', 'Sent a heart to the shop owner!'),
          'good',
          2200,
        );
      } else {
        H.play('error');
        G(res?.error || tr3('Không thể thả tim lúc này!', 'Could not send heart right now!'), 'bad');
      }
    } finally {
      setLikeBusy(false);
    }
  };

  const retryFetchProfile = () => {
    if (!st.targetUid) return;
    H.play('tap');
    setRetryTick((x: number) => x + 1);
  };

  // ============================================================================
  // 1. HUB MODAL (Phố Hàng Xóm — Chọn nhà / tiệm để qua thăm)
  // ============================================================================
  if (st.mode === 'hub') {
    const isDirLoading =
      (dirTab === 'decor' && !!cloud?.decorLeaderboardLoading) ||
      (dirTab === 'days' && !!cloud?.daysLeaderboardLoading) ||
      (dirTab === 'money' && !!cloud?.leaderboardLoading);

    return U('div', {
      class: 'vst-backdrop',
      onClick: (ev: MouseEvent) => {
        if (ev.target === ev.currentTarget) closeVisitModal();
      },
      children: U('div', {
        class: 'vst-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': tr3('Phố Hàng Xóm — Thăm Tiệm & Nhà', 'Neighborhood — Visit Shops & Houses'),
        onClick: (ev: MouseEvent) => ev.stopPropagation(),
        children: [
          U('div', {
            class: 'vst-head',
            children: [
              U('div', {
                class: 'vst-head-title',
                children: [
                  renderVisitPixelIcon(U, 24),
                  U('div', {
                    class: 'vst-head-text',
                    children: [
                      U('h2', {
                        children: tr3('Phố Hàng Xóm', 'Neighborhood', 'Lingkungan Tetangga'),
                      }),
                      U('div', {
                        class: 'vst-head-sub',
                        children: tr3(
                          'Chọn người chơi để qua thẳng khu phố & nhà riêng của họ',
                          'Pick a player to step directly into their street & house',
                          'Pilih pemain untuk mengunjungi jalan & rumah mereka',
                        ),
                      }),
                    ],
                  }),
                ],
              }),
              U('button', {
                type: 'button',
                class: 'vst-close',
                'aria-label': tr3('Đóng', 'Close'),
                onClick: () => {
                  H.play('tap');
                  closeVisitModal();
                },
                children: '✕',
              }),
            ],
          }),
          U('div', {
            class: 'vst-body',
            children: [
              U('form', {
                class: 'vst-search-row',
                onSubmit: handleDirectVisitSubmit,
                children: [
                  U('input', {
                    type: 'text',
                    class: 'vst-input',
                    maxLength: 128,
                    value: queryText,
                    placeholder: tr3(
                      'Tìm tên tiệm hoặc dán mã UID…',
                      'Search shop name or paste UID…',
                      'Cari nama toko atau tempel UID…',
                    ),
                    onInput: (ev: any) => setQueryText(ev.currentTarget.value),
                  }),
                  U('button', {
                    type: 'submit',
                    class: 'vst-btn vst-btn-primary',
                    children: tr3('Ghé thăm', 'Visit', 'Kunjungi'),
                  }),
                  U('button', {
                    type: 'button',
                    class: 'vst-btn vst-btn-warm',
                    onClick: () => pickRandomNeighbor(),
                    children: tr3('Ngẫu nhiên', 'Random', 'Acak'),
                  }),
                ],
              }),
              U('div', {
                class: 'vst-seg',
                role: 'tablist',
                children: [
                  U('button', {
                    type: 'button',
                    role: 'tab',
                    'aria-selected': dirTab === 'decor' ? 'true' : 'false',
                    class: K('vst-seg-btn', dirTab === 'decor' && 'active'),
                    onClick: () => {
                      H.play('tap');
                      setDirTab('decor');
                      cloud?.fetchDecorLeaderboard?.(false);
                    },
                    children: tr3('Nhà đẹp', 'Best Houses', 'Rumah Terbaik'),
                  }),
                  U('button', {
                    type: 'button',
                    role: 'tab',
                    'aria-selected': dirTab === 'days' ? 'true' : 'false',
                    class: K('vst-seg-btn', dirTab === 'days' && 'active'),
                    onClick: () => {
                      H.play('tap');
                      setDirTab('days');
                      cloud?.fetchDaysLeaderboard?.(false);
                    },
                    children: tr3('Tiệm lâu năm', 'Veteran Shops', 'Toko Senior'),
                  }),
                  U('button', {
                    type: 'button',
                    role: 'tab',
                    'aria-selected': dirTab === 'money' ? 'true' : 'false',
                    class: K('vst-seg-btn', dirTab === 'money' && 'active'),
                    onClick: () => {
                      H.play('tap');
                      setDirTab('money');
                      cloud?.fetchLeaderboard?.(false);
                    },
                    children: tr3('Top tài sản', 'Top Wealth', 'Terkaya'),
                  }),
                ],
              }),
              U('div', {
                class: 'vst-list',
                children: isDirLoading && filteredDirList.length === 0
                  ? U('div', {
                      class: 'vst-empty',
                      children: tr3('Đang tải danh sách hàng xóm…', 'Loading neighbors…'),
                    })
                  : filteredDirList.length === 0
                    ? U('div', {
                        class: 'vst-empty',
                        children: qNorm
                          ? tr3(
                              'Không tìm thấy tiệm nào khớp từ khóa. Nếu bạn có mã UID, hãy bấm nút "Ghé thăm" ở trên.',
                              'No matching shop in the board. Paste an exact UID and tap Visit.',
                            )
                          : tr3('Chưa có dữ liệu bảng xếp hạng.', 'No leaderboard entries yet.'),
                      })
                    : filteredDirList.slice(0, 60).map((item: any, idx: number) => {
                        const metaText =
                          dirTab === 'decor'
                            ? `${tr3('Nhà cấp', 'House Lv.')} ${Math.max(1, item.houseTier || 1)} · ${Math.max(0, Math.floor(item.decor || 0)).toLocaleString('vi-VN')} ${tr3('điểm Tổ Ấm', 'pts')}`
                            : dirTab === 'days'
                              ? `${tr3('Cấp tiệm', 'Lv.')} ${Math.max(1, item.level || 1)} · ${tr3('Ngày', 'Day')} ${Math.max(1, item.day || 1)}`
                              : `${tr3('Cấp tiệm', 'Lv.')} ${Math.max(1, item.level || 1)} · ${P(item.money || 0)}`;
                        return U('div', {
                          key: item.uid,
                          class: 'vst-row',
                          onClick: () => {
                            H.play('tap');
                            openVisitPlayer(item.uid, {
                              tab: dirTab === 'decor' ? 'interior' : 'shop',
                              shopName: item.shopName,
                            });
                          },
                          children: [
                            U('span', { class: 'vst-rank tabular-nums', children: `#${idx + 1}` }),
                            U('div', {
                              class: 'vst-row-info',
                              children: [
                                U('div', {
                                  class: 'vst-row-name',
                                  children: [
                                    item.shopName || 'Tiệm Trái Cây',
                                    ' ',
                                    item.gBadge?.rt &&
                                      (window as any).__TTC_GUILD?.renderRankTitle?.(U, item.gBadge.rt, undefined, {
                                        sm: true,
                                        tag: item.gBadge.tag,
                                      }),
                                    item.gBadge?.bd &&
                                      (window as any).__TTC_GUILD?.renderShopBadge?.(
                                        U,
                                        item.gBadge.bd,
                                        item.gBadge.color || '#1f6fc4',
                                        undefined,
                                        { sm: true },
                                      ),
                                    item.gBadge?.tag &&
                                      (window as any).__TTC_GUILD?.renderTag?.(
                                        U,
                                        item.gBadge.tag,
                                        item.gBadge.lv || 1,
                                        item.gBadge.color || '#1f6fc4',
                                      ),
                                  ],
                                }),
                                U('div', { class: 'vst-row-meta tabular-nums', children: metaText }),
                              ],
                            }),
                            U('button', {
                              type: 'button',
                              class: 'vst-row-go',
                              onClick: (ev: MouseEvent) => {
                                ev.stopPropagation();
                                H.play('tap');
                                openVisitPlayer(item.uid, {
                                  tab: dirTab === 'decor' ? 'interior' : 'shop',
                                  shopName: item.shopName,
                                });
                              },
                              children: tr3('Qua thăm ›', 'Visit ›', 'Kunjungi ›'),
                            }),
                          ],
                        });
                      }),
              }),
            ],
          }),
        ],
      }),
    });
  }

  // ============================================================================
  // 2. FULL-SCREEN IMMERSIVE VISIT WORLD (100vw × 100dvh)
  // ============================================================================
  const titleName = profile?.shopName || st.seedName || tr3('Đang ghé thăm…', 'Visiting…');
  const houseBuilt = Boolean(profile?.house?.built);
  const houseTierNum = houseBuilt ? Math.max(1, (profile?.house?.tier || 0) + 1) : 0;
  const hasRoomData = hasHouseInteriorData(profile);

  const heartBtnText = !profile
    ? tr3('Thả tim', 'Like')
    : profile.stats.isSelf
      ? `${tr3('Của bạn', 'Yours')} (${profile.stats.hearts.toLocaleString('vi-VN')})`
      : profile.stats.likedToday
        ? `${tr3('Đã tim', 'Liked')} (${profile.stats.hearts.toLocaleString('vi-VN')})`
        : `${tr3('Thả tim', 'Like')} (${profile.stats.hearts.toLocaleString('vi-VN')})`;

  return U('div', {
    class: K('vst-world', isNight && 'night'),
    role: 'region',
    'aria-label': `${tr3('Đang ghé thăm khu phố của', 'Visiting neighborhood of')} ${titleName}`,
    children: [
      // A. FULL-SCREEN LIVE STREET CANVAS (House Lot on LEFT + Fruit Shop on RIGHT)
      scene === 'street' &&
        U('div', {
          ref: streetWrapRef,
          class: 'vst-street-wrap',
          children: U('canvas', {
            ref: streetCanvasRef,
            class: 'vst-street-canvas',
            onClick: handleStreetCanvasClick,
            'aria-label': `${tr3('Khu phố của', 'Street of')} ${titleName}`,
          }),
        }),

      // B. FULL-SCREEN INTERACTIVE HOUSE INTERIOR (house.html?view=1) — Clean, no floating buttons
      scene === 'inside' &&
        insideUrl &&
        U('div', {
          class: 'vst-inside-wrap',
          children: U('iframe', {
            ref: insideIframeRef,
            key: insideUrl,
            src: insideUrl,
            class: 'vst-inside-iframe',
            title: `${tr3('Trong nhà của', 'Inside house of')} ${titleName}`,
            onLoad: () => {
              insideLoadResolveRef.current?.();
            },
          }),
        }),

      // C. LOADING / ERROR OVERLAY VEIL
      (loading || (!profile && errorMsg)) &&
        U('div', {
          class: 'vst-veil',
          children: loading
            ? [
                U('div', { class: 'vst-spinner', 'aria-hidden': 'true' }),
                U('div', {
                  class: 'vst-veil-title',
                  children: `${tr3('Đang đi qua khu phố của', 'Walking to')} ${titleName}…`,
                }),
              ]
            : [
                U('div', {
                  class: 'vst-veil-card',
                  children: [
                    U('div', { class: 'vst-veil-err', children: errorMsg }),
                    U('div', {
                      class: 'vst-veil-acts',
                      children: [
                        U('button', {
                          type: 'button',
                          class: 'vst-btn vst-btn-primary',
                          onClick: retryFetchProfile,
                          children: tr3('Thử lại', 'Retry'),
                        }),
                        U('button', {
                          type: 'button',
                          class: 'vst-btn vst-btn-warm',
                          onClick: () => {
                            H.play('tap');
                            openVisitHub();
                          },
                          children: tr3('Chọn nhà khác', 'Pick another'),
                        }),
                        U('button', {
                          type: 'button',
                          class: 'vst-btn vst-btn-paper',
                          onClick: () => {
                            H.play('tap');
                            closeVisitModal();
                          },
                          children: tr3('Về tiệm mình', 'Back home'),
                        }),
                      ],
                    }),
                  ],
                }),
              ],
        }),

      // D. FLOATING TOP HUD (Street scene)
      scene === 'street' &&
        U('header', {
          class: 'vst-hud-top',
          children: [
            U('div', {
              class: 'vst-placard',
              children: [
                U('button', {
                  type: 'button',
                  class: 'vst-exit-btn',
                  onClick: () => {
                    H.play('tap');
                    closeVisitModal();
                  },
                  children: tr3('← Về tiệm', '← Leave'),
                }),
                U('div', {
                  class: 'vst-placard-info',
                  children: [
                    U('div', {
                      class: 'vst-placard-name',
                      children: [
                        profile?.guild?.equippedFlag &&
                          (window as any).__TTC_GUILD?.flagSpriteUrl &&
                          U('img', {
                            class: 'ttc-visit-guild-flag',
                            src: (window as any).__TTC_GUILD.flagSpriteUrl(
                              profile.guild.color || '#e11d48',
                              profile.guild.icon || 'crown',
                              2,
                            ),
                            alt: profile.guild.name || '',
                            title: profile.guild.name ? `${profile.guild.name} [${profile.guild.tag}]` : undefined,
                            draggable: false,
                          }),
                        U('span', { class: 'vst-placard-title', children: titleName }),
                        profile?.isAdmin && U('span', { class: 'vst-role-tag vst-role-adm', children: 'ADMIN' }),
                        profile?.isCreator && U('span', { class: 'vst-role-tag vst-role-cre', children: 'CREATOR' }),
                        profile?.guild?.rankTitle &&
                          (window as any).__TTC_GUILD?.renderRankTitle?.(U, profile.guild.rankTitle, undefined, {
                            sm: true,
                            tag: profile.guild.tag,
                          }),
                        profile?.guild?.equippedBadge &&
                          (window as any).__TTC_GUILD?.renderShopBadge?.(
                            U,
                            profile.guild.equippedBadge,
                            profile.guild.color || '#1f6fc4',
                            undefined,
                            { sm: true },
                          ),
                        profile?.guild?.tag &&
                          (window as any).__TTC_GUILD?.renderTag?.(
                            U,
                            profile.guild.tag,
                            profile.guild.level || 1,
                            profile.guild.color || '#1f6fc4',
                          ),
                      ],
                    }),
                    profile &&
                      U('div', {
                        class: 'vst-placard-meta tabular-nums',
                        children: [
                          `${tr3('Cấp', 'Lv.')} ${profile.level}`,
                          ` · ${tr3('Ngày', 'Day')} ${profile.day}`,
                          houseBuilt ? ` · ${tr3('Nhà cấp', 'House')} ${houseTierNum}` : '',
                          ` · ${Math.max(0, profile.stats?.visits || 0).toLocaleString('vi-VN')} ${tr3('lượt ghé', 'visits')}`,
                        ].join(''),
                      }),
                  ],
                }),
              ],
            }),
            U('div', {
              class: 'vst-hud-right',
              children: [
                U('button', {
                  type: 'button',
                  class: K('vst-hud-btn', isNight && 'night'),
                  'aria-label': isNight
                    ? tr3('Chuyển sang ban ngày', 'Switch to day')
                    : tr3('Chuyển sang ban đêm', 'Switch to night'),
                  onClick: () => {
                    H.play('tap');
                    setIsNight((v: boolean) => !v);
                  },
                  children: [
                    renderSunMoonSvg(U, isNight, 15),
                    U('span', { children: isNight ? tr3('Đêm', 'Night') : tr3('Ngày', 'Day') }),
                  ],
                }),
                U('button', {
                  type: 'button',
                  class: 'vst-hud-btn',
                  onClick: () => {
                    H.play('tap');
                    openVisitHub();
                  },
                  children: tr3('Hàng xóm', 'Neighbors'),
                }),
              ],
            }),
          ],
        }),

      // E. SUBTLE CONTEXT HINT ABOVE BOTTOM DOCK (Street scene)
      scene === 'street' &&
        profile &&
        U('div', {
          class: 'vst-street-hint',
          children:
            cameraZone === 'house'
              ? hasRoomData
                ? tr3(
                    'Chạm vào ngôi nhà để bước vào xem nội thất bên trong · Vuốt sang trái để qua Tiệm',
                    'Tap the house to step inside · Swipe left for the Fruit Shop',
                  )
                : houseBuilt
                  ? tr3(
                      'Nhà chưa bày nội thất · Vuốt sang trái để qua Tiệm trái cây',
                      'Interior not decorated yet · Swipe left for the Fruit Shop',
                    )
                  : tr3(
                      'Chủ tiệm chưa xây nhà ở khu đất này · Vuốt sang trái để xem Tiệm',
                      'No house built here yet · Swipe left to view the Fruit Shop',
                    )
              : tr3(
                  'Vuốt sang phải để qua khu Nhà riêng · Chạm thú cưng để vuốt ve',
                  'Swipe right to walk to their House · Tap their pet to say hi',
                ),
        }),

      // F. FLOATING BOTTOM NAVIGATION & SOCIAL DOCK (Street scene)
      scene === 'street' &&
        profile &&
        U('nav', {
          class: 'vst-hud-bot',
          'aria-label': tr3('Điều hướng khu phố đang thăm', 'Visited neighborhood controls'),
          children: [
            U('div', {
              class: 'vst-zone-seg',
              children: [
                U('button', {
                  type: 'button',
                  class: K('vst-zone-btn', cameraZone === 'house' && 'active'),
                  onClick: () => {
                    H.play('tap');
                    focusStreetZone('house', false);
                  },
                  children: tr3('Khu nhà', 'House'),
                }),
                U('button', {
                  type: 'button',
                  class: K('vst-zone-btn vst-zone-enter', !hasRoomData && 'muted'),
                  onClick: enterInsideHouse,
                  children: tr3('Vào nhà', 'Enter'),
                }),
                U('button', {
                  type: 'button',
                  class: K('vst-zone-btn', cameraZone === 'shop' && 'active'),
                  onClick: () => {
                    H.play('tap');
                    focusStreetZone('shop', false);
                  },
                  children: tr3('Khu tiệm', 'Shop'),
                }),
              ],
            }),
            U('div', {
              class: 'vst-social-acts',
              children: [
                U('button', {
                  type: 'button',
                  disabled: likeBusy || profile.stats.isSelf || profile.stats.likedToday,
                  class: K(
                    'vst-btn vst-btn-heart tabular-nums',
                    profile.stats.likedToday && 'liked',
                    likePop && 'pop',
                  ),
                  onClick: handleLikeClick,
                  children: [
                    renderHeartSvg(U, Boolean(profile.stats.likedToday), 16),
                    U('span', { children: heartBtnText }),
                  ],
                }),
                U('button', {
                  type: 'button',
                  class: 'vst-btn vst-btn-warm',
                  onClick: () => pickRandomNeighbor(profile.uid),
                  children: tr3('Nhà khác ›', 'Next ›'),
                }),
              ],
            }),
          ],
        }),
    ],
  });
}

if (typeof window !== 'undefined') {
  (window as any).__TTC_VISIT = {
    openHub: openVisitHub,
    openPlayer: openVisitPlayer,
    close: closeVisitModal,
    isOpen: isVisitModalOpen,
    subscribe: subscribeVisitModal,
    renderIcon: renderVisitPixelIcon,
    renderModal: renderVisitModal,
  };
}
