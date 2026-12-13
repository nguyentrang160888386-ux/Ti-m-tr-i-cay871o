// Thương Cảng Xuất Khẩu (Level 10) — Giao diện UI Preact & Điều phối
// Dùng runtime UI truyền từ src/game.js để hoạt động đồng nhất ở cả Dev & Production Build.

import {
  PORT_EQUIPMENTS,
  PORT_MEDALS,
  PORT_ROUTES,
  PortActionResult,
  PortCrate,
  PortEquipId,
  PortLang,
  PortRouteId,
  PortSourceKind,
  PortState,
  autoFillShip,
  createInitialPortState,
  createPortCanvasVisual,
  dispatchPortShip,
  estimateCratePayout,
  getCatalogItem,
  getColdCapacity,
  getDailyPortRent,
  getPackingFee,
  getRouteDef,
  getSourceAvailability,
  isRouteUnlocked,
  loadCrateToShip,
  normalizePortState,
  onPortDayEnd,
  onPortMorning,
  packExportCrate,
  prunePortForExport,
  renderPortCanvas,
  trPort,
  upgradePortEquip,
} from './portEngine';

export interface GameUIRuntime {
  U: (type: any, props?: any, key?: any) => any;
  C: any;
  useState: <T>(init: T | (() => T)) => [T, (v: T | ((prev: T) => T)) => void];
  useEffect: (fn: () => void | (() => void), deps?: any[]) => void;
  useRef: <T>(init: T) => { current: T };
  useMemo: <T>(fn: () => T, deps?: any[]) => T;
  PR: () => any;
  FR: (fn: (dt: number) => void, active?: boolean) => void;
  V: any;
  H: { play: (sfx: string) => void };
  G: (text: string, kind?: 'info' | 'good' | 'bad', ms?: number) => void;
  P: (money: number) => string;
  Ra: (signedMoney: number) => string;
  wa: () => PortLang;
  W: any; // Button
  yB: any; // Paper card
  vB: any; // Sign header
  AB: any; // Modal
  EB: any; // Sprite icon
  cB: any; // Material icon
  logInvest: (cat: string, label: string, amount: number, opts?: any) => void;
  checkReserve: (cost: number) => string | null;
  commit: () => void;
}

type PortTabId = 'berth' | 'pack' | 'equip' | 'market';

let rt: GameUIRuntime | null = null;
let portModalState: { tab: PortTabId; seq: number } | null = null;
let portSeq = 0;
const portListeners = new Set<(v: typeof portModalState) => void>();

function getLang(): PortLang {
  try {
    const l = rt?.wa?.();
    if (l === 'en' || l === 'id') return l;
  } catch {
    // ignore
  }
  return 'vi';
}

function t3(vi: string, en: string, id: string): string {
  return trPort(getLang(), [vi, en, id]);
}

function openPort(tab: PortTabId = 'berth'): void {
  portModalState = { tab, seq: ++portSeq };
  portListeners.forEach((fn) => fn(portModalState));
}

function closePort(): void {
  if (!portModalState) return;
  portModalState = null;
  portListeners.forEach((fn) => fn(null));
}

function isPortOpen(): boolean {
  return !!portModalState;
}

function subscribePortModal(fn: (v: typeof portModalState) => void): () => void {
  portListeners.add(fn);
  return () => portListeners.delete(fn);
}

function handleActionFeedback(res: PortActionResult): void {
  if (!rt) return;
  const lang = getLang();
  const msg = trPort(lang, res.msg);
  if (res.ok) {
    rt.H?.play?.(res.departAnim ? 'cash' : 'ting');
    rt.G?.(msg, 'good', res.departAnim ? 3600 : 2400);
    if (res.newMedals && res.newMedals.length > 0) {
      for (const m of res.newMedals) {
        setTimeout(() => {
          rt?.H?.play?.('levelup');
          rt?.G?.(
            `${m.icon} ${t3('Đạt huy chương', 'Medal Earned', 'Lencana')}: ${trPort(lang, m.name)} (+${rt?.P?.(m.rewardMoney)})`,
            'good',
            4000
          );
        }, 450);
      }
    }
    rt.commit();
  } else {
    rt.H?.play?.('error');
    rt.G?.(msg, 'bad', 2800);
  }
}

// ============================================================
// MINIGAME: KIỂM DỊCH & CẤP ĐÔNG CONTAINER
// ============================================================

function PortQuarantineMinigame(props: {
  item: { id: string; name: [string, string, string]; emoji: string };
  source: PortSourceKind;
  labTier: number;
  onComplete: (passed: boolean) => void;
  onCancel: () => void;
}) {
  if (!rt) return null;
  const { U, W, AB, useState, FR } = rt;
  const lang = getLang();

  // Độ rộng vùng an toàn (0..100) tăng theo cấp Máy Soi Kiểm Dịch
  const zoneWidth = props.labTier >= 3 ? 34 : props.labTier === 2 ? 26 : 20;
  const zoneStart = 50 - zoneWidth / 2;
  const zoneEnd = 50 + zoneWidth / 2;

  const [cursor, setCursor] = useState(10);
  const [dir, setDir] = useState(1);
  const [stamps, setStamps] = useState<boolean[]>([]);
  const [finished, setFinished] = useState<null | boolean>(null);

  FR((dt) => {
    if (finished !== null) return;
    const speed = 78 + stamps.length * 14;
    let next = cursor + dir * speed * dt;
    let nextDir = dir;
    if (next >= 96) {
      next = 96;
      nextDir = -1;
    } else if (next <= 4) {
      next = 4;
      nextDir = 1;
    }
    setCursor(next);
    if (nextDir !== dir) setDir(nextDir);
  }, finished === null);

  const handleStamp = () => {
    if (finished !== null) return;
    const hit = cursor >= zoneStart && cursor <= zoneEnd;
    rt?.H?.play?.(hit ? 'ting' : 'error');
    const nextStamps = [...stamps, hit];
    setStamps(nextStamps);
    if (!hit) {
      setFinished(false);
      setTimeout(() => props.onComplete(false), 650);
      return;
    }
    if (nextStamps.length >= 3) {
      setFinished(true);
      setTimeout(() => props.onComplete(true), 650);
    }
  };

  return U(AB, {
    onBackdrop: props.onCancel,
    class: 'pg-mg-modal',
    children: U('div', {
      class: 'pg-mg-wrap',
      children: [
        U('div', {
          class: 'pg-mg-head',
          children: [
            U('span', { class: 'pg-mg-ico', children: props.item.emoji }),
            U('div', {
              children: [
                U('h4', { children: t3('Kiểm Dịch & Cấp Đông Chuẩn Xuất Khẩu', 'Export Quarantine & Cold-Seal', 'Karantina & Segel Dingin') }),
                U('div', {
                  class: 'muted',
                  children: `${trPort(lang, props.item.name)} · ${t3('Bấm 3 dấu niêm phong trong vùng xanh để nhận +15% giá trị!', 'Hit 3 seals inside green zone for +15% value!', 'Tekan 3 segel di zona hijau (+15% nilai)!')}`,
                }),
              ],
            }),
          ],
        }),
        U('div', {
          class: 'pg-mg-bar',
          children: [
            U('div', {
              class: 'pg-mg-zone',
              style: { left: `${zoneStart}%`, width: `${zoneWidth}%` },
              children: U('span', { children: '0–4°C OK' }),
            }),
            U('div', {
              class: 'pg-mg-cursor',
              style: { left: `${cursor}%` },
            }),
          ],
        }),
        U('div', {
          class: 'pg-mg-stamps',
          children: [0, 1, 2].map((idx) => {
            const st = stamps[idx];
            return U(
              'div',
              {
                class: `pg-mg-seal ${st === true ? 'ok' : st === false ? 'fail' : ''}`,
              },
              st === true ? '✓ PASS' : st === false ? '✗' : `#${idx + 1}`
            );
          }),
        }),
        finished !== null &&
          U('div', {
            class: `pg-mg-result ${finished ? 'ok' : 'fail'}`,
            children: finished
              ? t3('🏆 Đạt chuẩn GlobalGAP! Kiện hàng được +15% giá trị xuất khẩu!', '🏆 Passed! +15% Export Value applied!', '🏆 Lolos! Nilai ekspor +15%!')
              : t3('⚠️ Nhiệt độ lệch chuẩn! Đóng kiện thường không có thưởng.', '⚠️ Missed zone! Packed as standard crate.', '⚠️ Meleset! Dikemas tanpa bonus.'),
          }),
        U('div', {
          class: 'pg-mg-actions',
          children: [
            U(W, {
              variant: 'green',
              size: 'lg',
              block: true,
              disabled: finished !== null,
              onClick: handleStamp,
              children: t3(`❄️ ĐÓNG DẤU NIÊM PHONG (${stamps.length}/3)`, `❄️ STAMP SEAL (${stamps.length}/3)`, `❄️ SEGEL (${stamps.length}/3)`),
            }),
            U(W, {
              variant: 'paper',
              size: 'sm',
              disabled: finished !== null,
              onClick: () => props.onComplete(false),
              children: t3('Bỏ qua (Đóng thường)', 'Skip (Standard Pack)', 'Lewati (Biasa)'),
            }),
          ],
        }),
      ],
    }),
  });
}

// ============================================================
// CANVAS PIXEL-ART HIỂN THỊ CẢNH CẢNG
// ============================================================

function PortSceneStage(props: {
  cang: PortState;
  departAnimRef: { current: any };
  onSelectTab: (tab: PortTabId) => void;
}) {
  if (!rt) return null;
  const { U, useRef, FR } = rt;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visRef = useRef(createPortCanvasVisual());

  FR(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    if (props.departAnimRef.current) {
      visRef.current.departAnim = props.departAnimRef.current;
      props.departAnimRef.current = null;
    }
    renderPortCanvas(cvs, props.cang, visRef.current, typeof performance !== 'undefined' ? performance.now() : Date.now());
  }, true);

  return U('div', {
    class: 'pg-stage-wrap',
    children: [
      U('canvas', {
        ref: canvasRef,
        width: 240,
        height: 104,
        class: 'pg-stage-canvas',
      }),
      U('div', {
        class: 'pg-stage-hotspots',
        children: [
          U('button', {
            type: 'button',
            class: 'pg-hotspot',
            style: { left: '2%', top: '22%', width: '32%', height: '65%' },
            onClick: () => {
              rt?.H?.play?.('page');
              props.onSelectTab('pack');
            },
            title: t3('Chạm để Đóng Kiện & Kiểm Dịch', 'Open Packing & Quarantine', 'Buka Pengemasan'),
          }),
          U('button', {
            type: 'button',
            class: 'pg-hotspot',
            style: { left: '36%', top: '20%', width: '18%', height: '65%' },
            onClick: () => {
              rt?.H?.play?.('page');
              props.onSelectTab('equip');
            },
            title: t3('Chạm để Nâng Cấp Thiết Bị Cảng', 'Upgrade Port Equipment', 'Upgrade Peralatan'),
          }),
          U('button', {
            type: 'button',
            class: 'pg-hotspot',
            style: { left: '55%', top: '25%', width: '43%', height: '70%' },
            onClick: () => {
              rt?.H?.play?.('page');
              props.onSelectTab('berth');
            },
            title: t3('Chạm để Xếp & Xuất Tàu', 'Manage Berth & Ships', 'Kelola Kapal'),
          }),
        ],
      }),
      U('div', {
        class: 'pg-stage-caption',
        children: [
          U('span', { children: `⚓ ${t3('Cảng Sông Sài Gòn', 'Saigon Export Terminal', 'Terminal Ekspor')}` }),
          U('span', { children: `⭐ ${t3('Uy tín', 'Rep', 'Rep')}: ${props.cang.exportRep}` }),
        ],
      }),
    ],
  });
}

// ============================================================
// MÀN HÌNH CHÍNH THƯƠNG CẢNG (4 TABS)
// ============================================================

function PortModalScreen(props: { initialTab: PortTabId; seq: number; onClose: () => void }) {
  if (!rt) return null;
  const { U, C, useState, useEffect, useRef, PR, V, P, W, yB, vB, AB } = rt;
  const state = PR();
  const cang: PortState | undefined = state?.cang;
  const lang = getLang();

  const [tab, setTab] = useState<PortTabId>(props.initialTab || 'berth');
  const [selectedShipId, setSelectedShipId] = useState<string>('');
  const [mgTarget, setMgTarget] = useState<null | { item: any; source: PortSourceKind }>(null);
  const [confirmSpec, setConfirmSpec] = useState<null | {
    title: string;
    body: string;
    yesLabel: string;
    tone?: string;
    onYes: () => void;
  }>(null);
  const departAnimRef = useRef<any>(null);

  useEffect(() => {
    setTab(props.initialTab || 'berth');
  }, [props.seq]);

  useEffect(() => {
    if (cang && !cang.ships.some((s) => s.id === selectedShipId)) {
      setSelectedShipId(cang.ships[0]?.id || '');
    }
  }, [cang?.ships.length, selectedShipId]);

  if (!cang) return null;

  const activeShip = cang.ships.find((s) => s.id === selectedShipId) || cang.ships[0];
  const availability = getSourceAvailability(state);
  const coldCap = getColdCapacity(cang);
  const dailyRent = getDailyPortRent(cang);
  const craneTier = cang.equips.can_cau || 1;
  const forkTier = cang.equips.xe_nang || 1;
  const labTier = cang.equips.kiem_dich || 1;

  const doPack = (itemId: string, source: PortSourceKind, passedMg: boolean) => {
    const res = packExportCrate(state, itemId, source, passedMg, lang, rt!.checkReserve);
    handleActionFeedback(res);
  };

  const renderBerthTab = () => {
    return U('div', {
      class: 'pg-tab-body',
      children: [
        // Danh sách tàu đang đậu
        U('div', {
          class: 'pg-ship-tabs',
          children: cang.ships.map((sh) => {
            const route = getRouteDef(sh.routeId);
            const active = activeShip?.id === sh.id;
            const daysLeft = Math.max(1, sh.departDay - state.day + 1);
            return U(
              'button',
              {
                type: 'button',
                class: `pg-ship-pill ${active ? 'on' : ''}`,
                onClick: () => {
                  rt?.H?.play?.('page');
                  setSelectedShipId(sh.id);
                },
              },
              [
                U('span', { class: 'pg-flag', children: route.flag }),
                U('div', {
                  class: 'pg-ship-pill-txt',
                  children: [
                    U('b', { children: trPort(lang, route.name) }),
                    U('small', {
                      children: `${sh.slots.length}/${sh.maxSlots} · ${t3(`còn ${daysLeft} ngày`, `${daysLeft}d left`, `${daysLeft}h lagi`)}`,
                    }),
                  ],
                }),
              ]
            );
          }),
        }),

        // Chi tiết tàu đang chọn
        activeShip &&
          (() => {
            const route = getRouteDef(activeShip.routeId);
            const isFull = activeShip.slots.length >= activeShip.maxSlots;
            const baseSum = activeShip.slots.reduce((s, x) => s + x.payoutEst, 0);
            const finalEst = Math.round(baseSum * (isFull ? 1 + route.fullBonus : 1));
            const daysLeft = Math.max(1, activeShip.departDay - state.day + 1);

            return U(yB, {
              color: 'white',
              tape: true,
              class: 'pg-ship-card',
              children: [
                U('div', {
                  class: 'pg-ship-head',
                  children: [
                    U('div', {
                      children: [
                        U('h4', { children: `${route.flag} ${trPort(lang, route.shipName)}` }),
                        U('div', {
                          class: 'muted',
                          children: `${trPort(lang, route.ports)} · ×${route.baseMult.toFixed(2)} ${t3('giá xuất', 'rate', 'harga')} · ${t3(`Còn ${daysLeft} ngày`, `${daysLeft} day(s) left`, `${daysLeft} hari`)}`,
                        }),
                      ],
                    }),
                    U('div', {
                      class: 'pg-payout-box',
                      children: [
                        U('small', { children: t3('Thu dự kiến', 'Est. Payout', 'Estimasi') }),
                        U('b', { children: P(finalEst) }),
                      ],
                    }),
                  ],
                }),
                // Ô container trên tàu
                U('div', {
                  class: 'pg-slots-grid',
                  children: Array.from({ length: activeShip.maxSlots }).map((_, idx) => {
                    const sl = activeShip.slots[idx];
                    if (!sl) {
                      return U('div', {
                        class: 'pg-slot empty',
                        children: [
                          U('span', { children: `+ ${t3('Trống', 'Empty', 'Kosong')}` }),
                          U('small', { children: `#${idx + 1}` }),
                        ],
                      });
                    }
                    const cat = getCatalogItem(sl.itemId);
                    return U('div', {
                      class: `pg-slot filled ${sl.quarantinePassed ? 'gold' : ''}`,
                      children: [
                        U('span', { class: 'pg-slot-ico', children: cat?.emoji || '📦' }),
                        U('div', {
                          class: 'pg-slot-info',
                          children: [
                            U('b', { children: cat ? trPort(lang, cat.name) : sl.itemId }),
                            U('small', {
                              children: `${sl.qty} ${cat ? trPort(lang, cat.unitLabel) : ''} · ${P(sl.payoutEst)}${sl.quarantinePassed ? ' ★' : ''}`,
                            }),
                          ],
                        }),
                      ],
                    });
                  }),
                }),
                U('div', {
                  class: 'pg-ship-note',
                  children: `${t3('Nhận hàng:', 'Accepts:', 'Terima:')} ${route.acceptedIds
                    .map((id) => getCatalogItem(id)?.emoji || '')
                    .join(' ')} · ${t3(`Độ tươi ≥ ${route.minFresh}%`, `Fresh ≥ ${route.minFresh}%`, `Segar ≥ ${route.minFresh}%`)} · ${t3(
                    `Xếp đầy +${Math.round(route.fullBonus * 100)}% thưởng`,
                    `Full ship +${Math.round(route.fullBonus * 100)}% bonus`,
                    `Penuh +${Math.round(route.fullBonus * 100)}% bonus`
                  )}`,
                }),
                U('div', {
                  class: 'pg-ship-actions',
                  children: [
                    forkTier >= 2 &&
                      !isFull &&
                      U(W, {
                        variant: 'blue',
                        size: 'sm',
                        onClick: () => handleActionFeedback(autoFillShip(state, activeShip.id)),
                        children: t3('🚜 Xếp Đầy Nhanh', '🚜 Auto-Fill', '🚜 Muat Cepat'),
                      }),
                    U(W, {
                      variant: isFull ? 'green' : 'red',
                      size: 'lg',
                      block: true,
                      disabled: activeShip.slots.length === 0,
                      onClick: () => {
                        const go = () => {
                          const res = dispatchPortShip(state, activeShip.id);
                          if (res.departAnim) departAnimRef.current = res.departAnim;
                          handleActionFeedback(res);
                        };
                        if (!isFull) {
                          setConfirmSpec({
                            title: t3('Xuất tàu chưa đầy khoang?', 'Sail without full load?', 'Berangkat belum penuh?'),
                            body: t3(
                              `Tàu mới xếp ${activeShip.slots.length}/${activeShip.maxSlots} kiện. Xếp đầy sẽ được thưởng thêm +${Math.round(route.fullBonus * 100)}% tiền hàng & +${route.fullBonusRep} Uy tín. Bạn vẫn muốn cho nhổ neo luôn?`,
                              `Only ${activeShip.slots.length}/${activeShip.maxSlots} crates loaded. Full ships earn +${Math.round(route.fullBonus * 100)}% bonus. Sail anyway?`,
                              `Baru terisi ${activeShip.slots.length}/${activeShip.maxSlots} peti. Tetap berangkat?`
                            ),
                            yesLabel: t3('Nhổ Neo Xuất Bến!', 'Sail Now!', 'Berlayar!'),
                            tone: 'red',
                            onYes: go,
                          });
                        } else {
                          go();
                        }
                      },
                      children: isFull
                        ? `🚢 ${t3(`XUẤT TÀU ĐẦY (+${Math.round(route.fullBonus * 100)}% THƯỞNG!)`, `SAIL FULL SHIP (+${Math.round(route.fullBonus * 100)}%)`, `BERLAYAR PENUH (+${Math.round(route.fullBonus * 100)}%)`)}`
                        : `🚢 ${t3('CHO TÀU RỜI BẾN', 'DISPATCH SHIP', 'KIRIM KAPAL')} (${activeShip.slots.length}/${activeShip.maxSlots})`,
                    }),
                  ],
                }),
              ],
            });
          })(),

        // Kho lạnh đang chờ bốc lên tàu
        U(yB, {
          color: 'yellow',
          class: 'pg-cold-panel',
          children: [
            U('div', {
              class: 'pg-cold-head',
              children: [
                U('b', { children: `❄️ ${t3('Kiện Hàng Trong Kho Lạnh', 'Cold Storage Crates', 'Gudang Pendingin')} (${cang.crates.length}/${coldCap})` }),
                forkTier >= 3 &&
                  U('label', {
                    class: 'pg-autoload-toggle',
                    children: [
                      U('input', {
                        type: 'checkbox',
                        checked: !!cang.autoLoad,
                        onChange: (ev: any) => {
                          cang.autoLoad = !!ev.target.checked;
                          rt?.commit?.();
                        },
                      }),
                      U('span', { children: t3('Tự xếp cuối ngày', 'Auto-load EOD', 'Muat otomatis') }),
                    ],
                  }),
              ],
            }),
            cang.crates.length === 0
              ? U('div', {
                  class: 'pg-empty-crates',
                  children: [
                    U('span', { children: t3('Kho lạnh đang trống. Qua mục “Đóng Kiện” để gom hàng Loại 1 từ Vựa, Tiệm hoặc Xưởng nha!', 'Cold room is empty. Go to Packing tab to pack crates!', 'Gudang kosong. Masuk tab Pengemasan!') }),
                    U(W, {
                      variant: 'blue',
                      size: 'sm',
                      onClick: () => setTab('pack'),
                      children: t3('📦 Đi Đóng Kiện', '📦 Go Pack', '📦 Kemas Barang'),
                    }),
                  ],
                })
              : U('div', {
                  class: 'pg-crate-list',
                  children: cang.crates.map((cr: PortCrate) => {
                    const cat = getCatalogItem(cr.itemId);
                    const route = activeShip ? getRouteDef(activeShip.routeId) : null;
                    const accepts = !!route && route.acceptedIds.includes(cr.itemId) && (cr.kind === 'xuong' || cr.fresh >= route.minFresh);
                    const est = route && cat ? estimateCratePayout(cang, route, cat, cr.fresh, cr.minigameBonus) : 0;
                    return U('div', {
                      class: `pg-crate-row ${cr.quarantinePassed ? 'gold' : ''}`,
                      children: [
                        U('span', { class: 'pg-crate-ico', children: cat?.emoji || '📦' }),
                        U('div', {
                          class: 'pg-crate-meta',
                          children: [
                            U('b', { children: `${cat ? trPort(lang, cat.name) : cr.itemId}${cr.quarantinePassed ? ' ★' : ''}` }),
                            U('small', {
                              children: `${cr.qty} ${cat ? trPort(lang, cat.unitLabel) : ''} · ${t3('Tươi', 'Fresh', 'Segar')} ${cr.fresh}%${route ? ` · ${P(est)}` : ''}`,
                            }),
                          ],
                        }),
                        U(W, {
                          variant: accepts ? 'green' : 'paper',
                          size: 'sm',
                          disabled: !activeShip || !accepts || activeShip.slots.length >= activeShip.maxSlots,
                          onClick: () => {
                            if (!activeShip) return;
                            handleActionFeedback(loadCrateToShip(state, cr.id, activeShip.id));
                          },
                          children: accepts
                            ? t3('Cẩu Lên Tàu', 'Load', 'Muat')
                            : t3('Tàu ko nhận', 'N/A', 'Tdk cocok'),
                        }),
                      ],
                    });
                  }),
                }),
          ],
        }),
      ],
    });
  };

  const renderPackTab = () => {
    const fruitList = availability.filter((a) => a.item.kind === 'fruit');
    const xuongList = availability.filter((a) => a.item.kind === 'xuong');

    const renderGroup = (title: string, list: typeof availability, isFruit: boolean) =>
      U('div', {
        class: 'pg-pack-group',
        children: [
          U('h4', { class: 'pg-section-title', children: title }),
          U('div', {
            class: 'pg-pack-grid',
            children: list.map((row) => {
              const fee = getPackingFee(cang, row.item);
              const hasAny = isFruit ? row.canPackVuaG1 || row.canPackShopSelect : row.canPackXuong;
              const startPack = (src: PortSourceKind) => {
                setMgTarget({ item: row.item, source: src });
              };
              return U(yB, {
                color: 'white',
                class: `pg-pack-card ${hasAny ? 'ready' : 'dim'}`,
                children: [
                  U('div', {
                    class: 'pg-pack-top',
                    children: [
                      U('span', { class: 'pg-pack-ico', children: row.item.emoji }),
                      U('div', {
                        class: 'pg-pack-info',
                        children: [
                          U('b', { children: trPort(lang, row.item.name) }),
                          U('small', {
                            children: `${row.item.crateQty} ${trPort(lang, row.item.unitLabel)}/${t3('kiện', 'crate', 'peti')} · ${t3('Phí cảng', 'Fee', 'Biaya')} ${P(fee)}`,
                          }),
                          U('small', {
                            class: 'pg-est-val',
                            children: `${t3('Giá ĐNA ~', 'ASEAN ~', 'ASEAN ~')} ${P(row.estPayoutASEAN)}`,
                          }),
                        ],
                      }),
                    ],
                  }),
                  U('div', {
                    class: 'pg-pack-stocks',
                    children: isFruit
                      ? `${t3('Vựa Loại 1:', 'Vựa Gr.1:', 'Vựa Gr.1:')} ${row.vuaG1Qty}kg · ${t3('Kho Tiệm:', 'Shop:', 'Toko:')} ${Math.round((row.shopMainQty + row.shopBranchQty) * 10) / 10}kg`
                      : `${t3('Kho Xưởng:', 'Factory:', 'Pabrik:')} ${row.xuongQty} ${trPort(lang, row.item.unitLabel)}`,
                  }),
                  U('div', {
                    class: 'pg-pack-btns',
                    children: isFruit
                      ? [
                          U(W, {
                            variant: row.canPackVuaG1 ? 'green' : 'paper',
                            size: 'sm',
                            disabled: !row.canPackVuaG1,
                            onClick: () => startPack('vua_g1'),
                            children: `${t3('Từ Vựa L1', 'Vựa G1', 'Vựa G1')} (${row.item.crateQty}kg)`,
                          }),
                          U(W, {
                            variant: row.canPackShopSelect ? 'blue' : 'paper',
                            size: 'sm',
                            disabled: !row.canPackShopSelect,
                            onClick: () => startPack('shop_select'),
                            children: `${t3('Tuyển Tiệm', 'Shop Pick', 'Pilih Toko')} (${Math.round(row.item.crateQty * 1.15 * 10) / 10}kg)`,
                          }),
                        ]
                      : [
                          U(W, {
                            variant: row.canPackXuong ? 'green' : 'paper',
                            size: 'sm',
                            block: true,
                            disabled: !row.canPackXuong,
                            onClick: () => startPack('xuong'),
                            children: `${t3('Đóng từ Xưởng', 'Pack from Factory', 'Kemas dari Pabrik')} (${row.item.crateQty})`,
                          }),
                        ],
                  }),
                ],
              });
            }),
          }),
        ],
      });

    return U('div', {
      class: 'pg-tab-body',
      children: [
        U('div', {
          class: 'pg-pack-hint',
          children: `💡 ${t3(
            `Kho lạnh còn trống ${Math.max(0, coldCap - cang.crates.length)}/${coldCap} chỗ. Lấy từ Vựa Loại 1 đúng chuẩn 1:1; tuyển từ Kho Tiệm tốn 1.15× do lọc trái đẹp. Qua kiểm dịch +15% giá trị!`,
            `Cold storage: ${cang.crates.length}/${coldCap}. Vựa Grade-1 is 1:1; Shop selection takes 1.15x. Quarantine minigame grants +15%!`,
            `Gudang dingin: ${cang.crates.length}/${coldCap}. Lulus karantina beri bonus +15%!`
          )}`,
        }),
        renderGroup(`🍎 ${t3('Trái Cây Tươi Xuất Khẩu', 'Fresh Export Fruits', 'Buah Segar Ekspor')}`, fruitList, true),
        renderGroup(`🏭 ${t3('Thành Phẩm Từ Xưởng', 'Processed Goods from Factory', 'Produk Olahan Pabrik')}`, xuongList, false),
      ],
    });
  };

  const renderEquipTab = () => {
    return U('div', {
      class: 'pg-tab-body',
      children: [
        U('div', {
          class: 'pg-equip-list',
          children: PORT_EQUIPMENTS.map((eq) => {
            const curTier = cang.equips[eq.id] || 1;
            const curDef = eq.tiers.find((t) => t.tier === curTier)!;
            const nextDef = eq.tiers.find((t) => t.tier === curTier + 1);
            const repOk = !nextDef || cang.exportRep >= nextDef.minExportRep;
            const moneyOk = !nextDef || state.money >= nextDef.cost;
            return U(yB, {
              color: 'white',
              class: 'pg-equip-card',
              children: [
                U('div', {
                  class: 'pg-equip-head',
                  children: [
                    U('span', { class: 'pg-equip-ico', children: eq.icon }),
                    U('div', {
                      class: 'pg-equip-info',
                      children: [
                        U('div', {
                          class: 'pg-equip-title',
                          children: [
                            U('b', { children: trPort(lang, eq.name) }),
                            U('span', { class: 'pg-tier-tag', children: `${t3('Cấp', 'Tier', 'Lv')} ${curTier}/3` }),
                          ],
                        }),
                        U('div', { class: 'pg-equip-cur', children: `${trPort(lang, curDef.name)} — ${trPort(lang, curDef.desc)}` }),
                      ],
                    }),
                  ],
                }),
                nextDef
                  ? U('div', {
                      class: 'pg-equip-next',
                      children: [
                        U('div', {
                          class: 'pg-equip-next-txt',
                          children: [
                            U('b', { children: `${t3('Kế tiếp:', 'Next:', 'Berikutnya:')} ${trPort(lang, nextDef.name)}` }),
                            U('small', { children: trPort(lang, nextDef.desc) }),
                            U('small', {
                              class: repOk ? 'ok' : 'bad',
                              children: `${t3('Yêu cầu', 'Req', 'Syarat')}: ${nextDef.minExportRep} ${t3('Uy tín Cảng', 'Export Rep', 'Rep Ekspor')}`,
                            }),
                          ],
                        }),
                        U(W, {
                          variant: repOk && moneyOk ? 'green' : 'paper',
                          size: 'sm',
                          disabled: !repOk || !moneyOk,
                          onClick: () => {
                            setConfirmSpec({
                              title: `${t3('Nâng cấp', 'Upgrade', 'Upgrade')} ${trPort(lang, nextDef.name)}?`,
                              body: `${t3('Chi phí:', 'Cost:', 'Biaya:')} ${P(nextDef.cost)}. ${trPort(lang, nextDef.desc)}`,
                              yesLabel: t3('Nâng cấp ngay!', 'Upgrade!', 'Upgrade!'),
                              tone: 'green',
                              onYes: () => handleActionFeedback(upgradePortEquip(state, eq.id, rt!.checkReserve)),
                            });
                          },
                          children: P(nextDef.cost),
                        }),
                      ],
                    })
                  : U('div', {
                      class: 'pg-equip-max',
                      children: `✓ ${t3('Đã nâng cấp tối đa', 'Max Level Reached', 'Level Maksimal')}`,
                    }),
              ],
            });
          }),
        }),
      ],
    });
  };

  const renderMarketTab = () => {
    return U('div', {
      class: 'pg-tab-body',
      children: [
        U('h4', { class: 'pg-section-title', children: `🌍 ${t3('Tuyến Đường Biển Quốc Tế', 'International Shipping Routes', 'Rute Pelayaran Internasional')}` }),
        U('div', {
          class: 'pg-route-grid',
          children: PORT_ROUTES.map((r) => {
            const check = isRouteUnlocked(cang, r);
            const sentCount = cang.stats.byRoute[r.id] || 0;
            return U(yB, {
              color: check.ok ? 'white' : 'yellow',
              class: `pg-route-card ${check.ok ? 'open' : 'locked'}`,
              children: [
                U('div', {
                  class: 'pg-route-top',
                  children: [
                    U('span', { class: 'pg-route-flag', children: r.flag }),
                    U('div', {
                      children: [
                        U('b', { children: trPort(lang, r.name) }),
                        U('small', { children: `${trPort(lang, r.ports)} · ×${r.baseMult.toFixed(2)} · ${r.maxSlots} ${t3('kiện/tàu', 'crates/ship', 'peti/kapal')}` }),
                      ],
                    }),
                    U('span', {
                      class: `pg-route-badge ${check.ok ? 'ok' : ''}`,
                      children: check.ok ? `${t3('Đã xuất', 'Sent', 'Terkirim')}: ${sentCount}` : t3('Chưa mở', 'Locked', 'Terkunci'),
                    }),
                  ],
                }),
                !check.ok &&
                  check.reason &&
                  U('div', {
                    class: 'pg-route-lock',
                    children: `🔒 ${trPort(lang, check.reason)}`,
                  }),
              ],
            });
          }),
        }),

        U('h4', { class: 'pg-section-title', children: `🏆 ${t3('Huy Chương Thương Cảng', 'Export Port Medals', 'Lencana Pelabuhan')}` }),
        U('div', {
          class: 'pg-medal-grid',
          children: PORT_MEDALS.map((m) => {
            const done = cang.medals.includes(m.id);
            return U('div', {
              class: `pg-medal-card ${done ? 'done' : ''}`,
              children: [
                U('span', { class: 'pg-medal-ico', children: m.icon }),
                U('div', {
                  class: 'pg-medal-txt',
                  children: [
                    U('b', { children: trPort(lang, m.name) }),
                    U('small', { children: trPort(lang, m.desc) }),
                  ],
                }),
                U('span', {
                  class: 'pg-medal-reward',
                  children: done ? `✓ ${t3('Đã nhận', 'Claimed', 'Diklaim')}` : `+${P(m.rewardMoney)}`,
                }),
              ],
            });
          }),
        }),

        cang.history.length > 0 &&
          U('div', {
            class: 'pg-history-box',
            children: [
              U('h4', { class: 'pg-section-title', children: `📊 ${t3('Lịch Sử Gần Đây', 'Recent Port History', 'Riwayat Pelabuhan')}` }),
              cang.history
                .slice(-5)
                .reverse()
                .map((h) =>
                  U('div', {
                    class: 'pg-hist-row',
                    children: [
                      U('span', { children: `${t3('Ngày', 'Day', 'Hari')} ${h.day} · ${h.shipsSent} ${t3('tàu', 'ship(s)', 'kapal')} (${h.cratesSent} ${t3('kiện', 'crates', 'peti')})` }),
                      U('b', {
                        class: h.revenue - h.packCost - h.rentCost >= 0 ? 'pos' : 'neg',
                        children: rt!.Ra(h.revenue - h.packCost - h.rentCost),
                      }),
                    ],
                  })
                ),
            ],
          }),
      ],
    });
  };

  return U('div', {
    class: 'screen pg-screen',
    children: [
      // Header bar
      U('div', {
        class: 'pg-header',
        children: [
          U('button', {
            type: 'button',
            class: 'btn btn-paper btn-sm',
            onClick: () => {
              rt?.H?.play?.('page');
              props.onClose();
            },
            children: `← ${t3('Quay lại', 'Back', 'Kembali')}`,
          }),
          U('div', {
            class: 'pg-header-title',
            children: [
              U('b', { children: `⚓ ${t3('Thương Cảng Xuất Khẩu', 'International Export Port', 'Pelabuhan Ekspor')}` }),
              U('small', { children: `${t3('Vốn:', 'Cash:', 'Kas:')} ${P(state.money)} · ${t3('Thuê bến:', 'Rent:', 'Sewa:')} ${P(dailyRent)}/${t3('ngày', 'day', 'hari')}` }),
            ],
          }),
          U('div', {
            class: 'pg-rep-chip',
            children: `⭐ ${cang.exportRep}`,
          }),
        ],
      }),

      // Pixel-Art Port Canvas
      U(PortSceneStage, { cang, departAnimRef, onSelectTab: setTab }),

      // Status strip
      U('div', {
        class: 'pg-status-strip',
        children: [
          U('span', { children: `🚢 ${cang.ships.length} ${t3('tàu bến', 'docked', 'kapal')}` }),
          U('span', { children: `❄️ ${cang.crates.length}/${coldCap} ${t3('kiện lạnh', 'crates', 'peti')}` }),
          U('span', { children: `🏗️ ${t3('Cẩu', 'Crane', 'Derek')} Lv${craneTier}` }),
          U('span', { children: `🔬 ${t3('Soi', 'Lab', 'Lab')} Lv${labTier}` }),
        ],
      }),

      // 4 Navigation Tabs
      U('div', {
        class: 'pg-nav-tabs',
        children: (
          [
            ['berth', `🚢 ${t3('Bến Tàu', 'Berths', 'Dermaga')}`],
            ['pack', `📦 ${t3('Đóng Kiện', 'Pack', 'Kemas')}`],
            ['equip', `🏗️ ${t3('Thiết Bị', 'Equip', 'Alat')}`],
            ['market', `🌍 ${t3('Thị Trường', 'Routes', 'Rute')}`],
          ] as [PortTabId, string][]
        ).map(([id, label]) =>
          U(
            'button',
            {
              type: 'button',
              class: `pg-nav-btn ${tab === id ? 'on' : ''}`,
              onClick: () => {
                rt?.H?.play?.('page');
                setTab(id);
              },
            },
            label
          )
        ),
      }),

      // Scrollable body
      U('div', {
        class: 'pg-scroll',
        children:
          tab === 'berth'
            ? renderBerthTab()
            : tab === 'pack'
            ? renderPackTab()
            : tab === 'equip'
            ? renderEquipTab()
            : renderMarketTab(),
      }),

      // Minigame Kiểm Dịch & Cấp Đông
      mgTarget &&
        U(PortQuarantineMinigame, {
          item: mgTarget.item,
          source: mgTarget.source,
          labTier,
          onCancel: () => setMgTarget(null),
          onComplete: (passed: boolean) => {
            const target = mgTarget;
            setMgTarget(null);
            if (target) doPack(target.item.id, target.source, passed);
          },
        }),

      // Confirm dialog
      confirmSpec &&
        U(AB, {
          onBackdrop: () => setConfirmSpec(null),
          children: U('div', {
            class: 'pg-confirm-box',
            children: [
              U('h3', { children: confirmSpec.title }),
              U('p', { children: confirmSpec.body }),
              U('div', {
                class: 'pg-confirm-btns',
                children: [
                  U(W, {
                    variant: 'paper',
                    onClick: () => setConfirmSpec(null),
                    children: t3('Hủy', 'Cancel', 'Batal'),
                  }),
                  U(W, {
                    variant: confirmSpec.tone || 'green',
                    onClick: () => {
                      const fn = confirmSpec.onYes;
                      setConfirmSpec(null);
                      fn();
                    },
                    children: confirmSpec.yesLabel,
                  }),
                ],
              }),
            ],
          }),
        }),
    ],
  });
}

// ============================================================
// CÁC COMPONENT TÍCH HỢP VÀO GAME (GOAL CARD, PREP BANNER, REPORT)
// ============================================================

function PortModalHost() {
  if (!rt) return null;
  const { U, useState, useEffect, PR } = rt;
  const state = PR();
  const [modal, setModal] = useState(portModalState);

  useEffect(() => subscribePortModal(setModal), []);
  useEffect(() => () => closePort(), []);

  if (!modal || !state?.cang) return null;
  return U(PortModalScreen, { initialTab: modal.tab, seq: modal.seq, onClose: closePort });
}

function PortGoalCard(props: { confirm: (spec: any) => void; onLevelUp: () => void }) {
  if (!rt) return null;
  const { U, yB, W, V, H, G, P } = rt;
  const state = V.state;
  const cang: PortState | undefined = state?.cang;

  if (cang) {
    const cap = getColdCapacity(cang);
    return U(yB, {
      color: 'white',
      tape: true,
      tilt: -0.4,
      class: 'lv-card branch-card pg-goal-card',
      children: [
        U('h4', { children: `⚓ ${t3('Thương Cảng Xuất Khẩu (Cấp 10)', 'International Export Port (Lv.10)', 'Pelabuhan Ekspor (Lv.10)')}` }),
        U('div', {
          class: 'muted',
          style: { fontSize: 15 },
          children: `${t3('Uy tín Cảng', 'Export Rep', 'Rep Ekspor')}: ${cang.exportRep} · ${cang.ships.length} ${t3('tàu đang đậu', 'ship(s) docked', 'kapal sandar')}`,
        }),
        U('ul', {
          class: 'bg-items',
          children: [
            U('li', {
              children: [
                U('span', { children: t3('Tổng tàu đã xuất bến', 'Ships Dispatched', 'Total Kapal') }),
                U('span', { class: 'bg-val', children: String(cang.stats.totalShipsSent) }),
              ],
            }),
            U('li', {
              children: [
                U('span', { children: t3('Kho lạnh cảng', 'Cold Storage', 'Gudang Dingin') }),
                U('span', { class: 'bg-val', children: `${cang.crates.length}/${cap} ${t3('kiện', 'crates', 'peti')}` }),
              ],
            }),
            U('li', {
              children: [
                U('span', { children: t3('Doanh thu xuất khẩu tích lũy', 'Cumulative Export Rev', 'Total Pendapatan') }),
                U('span', { class: 'bg-val', children: P(cang.stats.totalRevenue) }),
              ],
            }),
          ],
        }),
        U(W, {
          variant: 'blue',
          size: 'lg',
          block: true,
          onClick: () => {
            H.play('page');
            openPort('berth');
          },
          children: `⚓ ${t3('MỞ THƯƠNG CẢNG', 'OPEN EXPORT PORT', 'BUKA PELABUHAN')}`,
        }),
      ],
    });
  }

  const up = V.getUpgradeView();
  const next = up?.nextLevel;
  if (!next || next.sceneVariant !== 'cang') return null;

  const req = next.requirements || {};
  const appInfo = state.app;
  const rows = [
    {
      label: t3('Vốn đầu tư bến cảng', 'Port Capital', 'Modal Pelabuhan'),
      have: P(state.money),
      need: P(next.upgradeCost),
      ok: state.money >= next.upgradeCost,
    },
    {
      label: t3('Từ ngày', 'Day', 'Hari'),
      have: String(state.day),
      need: String(req.minDay || 55),
      ok: state.day >= (req.minDay || 55),
    },
    {
      label: t3('Tổng lượt khách đã phục vụ', 'Total Served', 'Total Pelanggan'),
      have: String(state.totalServed),
      need: String(req.minTotalServed || 1000),
      ok: state.totalServed >= (req.minTotalServed || 1000),
    },
    {
      label: t3('Uy tín tiệm', 'Shop Reputation', 'Reputasi Toko'),
      have: String(Math.floor(state.reputation)),
      need: String(req.minReputation || 96),
      ok: state.reputation >= (req.minReputation || 96),
    },
    {
      label: 'App ★',
      have: appInfo?.joined ? String(Math.floor((appInfo.rating || 0) * 10) / 10) : '0',
      need: String(req.minAppRating || 4.8),
      ok: !!appInfo?.joined && (appInfo.rating || 0) + 1e-9 >= (req.minAppRating || 4.8),
    },
  ];

  return U(yB, {
    color: 'yellow',
    tape: true,
    tilt: 0.5,
    class: 'lv-card branch-card pg-goal-card',
    children: [
      U('h4', { children: `⚓ ${t3('Mục tiêu Cấp 10: Thương Cảng Xuất Khẩu', 'Level 10 Goal: Export Port', 'Target Lv.10: Pelabuhan Ekspor')}` }),
      U('div', {
        class: 'muted',
        style: { fontSize: 15 },
        children: up.canUpgrade
          ? t3('Đã đủ điều kiện mở bến tàu xuất khẩu quốc tế!', 'Ready to open your International Export Port!', 'Siap membuka Pelabuhan Ekspor!')
          : t3('Đủ điều kiện sẽ mở Thương Cảng Sông Sài Gòn xuất hàng đi khắp thế giới!', 'Unlock the Saigon River Terminal to export fruits & factory goods globally!', 'Buka Terminal Pelabuhan untuk ekspor buah & produk olahan!'),
      }),
      U('ul', {
        class: 'bg-items',
        children: rows.map((r) =>
          U('li', {
            class: r.ok ? 'ok' : '',
            children: [
              U('span', { children: `${r.ok ? '✓ ' : ''}${r.label}` }),
              U('span', { class: 'bg-val', children: `${r.have} / ${r.need}` }),
            ],
          })
        ),
      }),
      U(W, {
        variant: 'red',
        size: 'lg',
        sign: true,
        block: true,
        disabled: !up.canUpgrade,
        onClick: () => {
          props.confirm({
            title: t3('Khai Trương Thương Cảng Xuất Khẩu?', 'Open Export Port Terminal?', 'Buka Pelabuhan Ekspor?'),
            body: t3(
              `Chi ${P(next.upgradeCost)} thuê cầu cảng riêng, kho lạnh xuất khẩu và máy kiểm dịch. Phí bến cảng: ${P(next.dailyFixedCost)}/ngày. Hoạt động hoàn toàn offline!`,
              `Costs ${P(next.upgradeCost)}. Daily port rent: ${P(next.dailyFixedCost)}/day. 100% offline local mode!`,
              `Biaya ${P(next.upgradeCost)}. Sewa harian: ${P(next.dailyFixedCost)}/hari.`
            ),
            yes: t3('Mở Thương Cảng!', 'Open Port!', 'Buka Pelabuhan!'),
            tone: 'red',
            onYes: () => {
              if (V.upgradeShop()) {
                H.play('levelup');
                props.onLevelUp();
                G(t3('⚓ Khai trương Thương Cảng Xuất Khẩu thành công!', '⚓ Export Port Terminal opened!', '⚓ Pelabuhan Ekspor dibuka!'), 'good', 3600);
              } else {
                H.play('error');
                G(up.missing?.[0] || t3('Chưa đủ điều kiện mở cảng', 'Requirements not met', 'Syarat belum cukup'), 'bad', 2600);
              }
            },
          });
        },
        children: up.canUpgrade
          ? t3('⚓ MỞ THƯƠNG CẢNG CẤP 10', '⚓ OPEN EXPORT PORT', '⚓ BUKA PELABUHAN')
          : t3('CHƯA ĐỦ ĐIỀU KIỆN', 'NOT READY YET', 'BELUM CUKUP'),
      }),
      !up.canUpgrade &&
        up.missing?.length > 0 &&
        U('div', {
          class: 'money-neg',
          style: { marginTop: 6, fontSize: 14 },
          children: `${t3('Còn thiếu:', 'Missing:', 'Kurang:')} ${up.missing.join(' · ')}`,
        }),
    ],
  });
}

function PrepPortBanner(props: { state: any }) {
  if (!rt || !props.state?.cang) return null;
  const { U, W, H } = rt;
  const cang: PortState = props.state.cang;
  const readyShips = cang.ships.filter((s) => s.slots.length > 0).length;
  return U('div', {
    class: 'pg-prep-banner',
    children: [
      U('div', {
        class: 'pg-prep-info',
        children: [
          U('b', { children: `⚓ ${t3('Thương Cảng', 'Export Port', 'Pelabuhan')}` }),
          U('small', {
            children: `${cang.ships.length} ${t3('tàu đợi', 'ship(s)', 'kapal')} · ${cang.crates.length} ${t3('kiện lạnh', 'crates', 'peti')}${readyShips > 0 ? ` · ${readyShips} ${t3('sẵn sàng xuất', 'ready', 'siap')}` : ''}`,
          }),
        ],
      }),
      U(W, {
        variant: 'blue',
        size: 'sm',
        onClick: () => {
          H.play('page');
          openPort('berth');
        },
        children: t3('Vô Cảng', 'Open Port', 'Buka'),
      }),
    ],
  });
}

function PortReportCard(props: { state: any }) {
  if (!rt || !props.state?.cang) return null;
  const { U, yB, P, Ra, W, H } = rt;
  const cang: PortState = props.state.cang;
  const day = props.state.day;
  const rec = cang.history.find((h) => h.day === day) || {
    day,
    shipsSent: cang.today.shipsSent,
    cratesSent: cang.today.cratesSent,
    revenue: cang.today.revenue,
    packCost: cang.today.packCost,
    rentCost: getDailyPortRent(cang),
    repGained: cang.today.repGained,
  };
  const net = rec.revenue - rec.packCost - rec.rentCost;

  return U(yB, {
    lined: true,
    tape: true,
    tilt: 0.4,
    class: 'rp-other pg-report-card',
    children: [
      U('div', {
        class: 'rp-other-head',
        children: [
          U('span', { style: { fontSize: 30 }, children: '⚓' }),
          U('div', {
            class: 'rp-other-names',
            children: [
              U('div', { class: 'rp-other-title', children: t3('Thương Cảng Xuất Khẩu', 'Export Port Terminal', 'Pelabuhan Ekspor') }),
              U('div', {
                class: 'muted',
                children: `${t3('Uy tín Cảng:', 'Export Rep:', 'Rep Ekspor:')} ${cang.exportRep}${rec.repGained > 0 ? ` (+${rec.repGained})` : ''}`,
              }),
            ],
          }),
          U('b', { class: net >= 0 ? 'pos' : 'neg', children: Ra(net) }),
        ],
      }),
      U('div', {
        class: 'pg-report-facts',
        children: [
          U('span', { children: `${t3('Xuất bến:', 'Sailed:', 'Berangkat:')} ${rec.shipsSent} ${t3('tàu', 'ships', 'kapal')} (${rec.cratesSent} ${t3('kiện', 'crates', 'peti')})` }),
          U('span', { children: `${t3('Doanh thu:', 'Revenue:', 'Pendapatan:')} ${P(rec.revenue)}` }),
          U('span', { children: `${t3('Phí đóng kiện & bến:', 'Pack & Rent:', 'Biaya:')} ${P(rec.packCost + rec.rentCost)}` }),
        ],
      }),
      U(W, {
        variant: 'blue',
        size: 'sm',
        block: true,
        onClick: () => {
          H.play('page');
          openPort('berth');
        },
        children: t3('🚢 Kiểm tra Tàu & Đóng Kiện', '🚢 Manage Ships & Crates', '🚢 Kelola Kapal & Peti'),
      }),
    ],
  });
}

function registerUI(runtime: GameUIRuntime): void {
  rt = runtime;
}

const PORT_API = {
  createInitialState: createInitialPortState,
  normalizeState: normalizePortState,
  pruneForExport: prunePortForExport,
  onDayEnd: onPortDayEnd,
  onMorning: onPortMorning,
  registerUI,
  openPort,
  closePort,
  isPortOpen,
  subscribePortModal,
  PortModalHost,
  PortGoalCard,
  PrepPortBanner,
  PortReportCard,
};

if (typeof window !== 'undefined') {
  (window as any).__TTC_PORT = PORT_API;
}

export default PORT_API;
