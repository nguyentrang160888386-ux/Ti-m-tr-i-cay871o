import {
  buildActiveBuffsReport,
  type ActiveBuffEquipItem,
  type ActiveBuffsInput,
  type BuffLang,
} from './activeBuffsLogic';

export interface ActiveBuffsDockProps {
  U: (type: any, props?: any, key?: any) => any;
  I: <T>(initial: T | (() => T)) => [T, (next: T | ((prev: T) => T)) => void];
  qf: (fn: () => void | (() => void), deps?: any[]) => void;
  L: <T>(initial: T) => { current: T };
  K: (...parts: any[]) => string;
  H?: { play?: (name: string) => void };
  lang?: string;
  state: any;
  isShopOpen: boolean;
  busy: boolean;
  helpers: {
    yg: (state: any) => any;
    bg: (state: any) => any;
    getActivePetDef: (state: any) => any;
    Vg: (day: number) => boolean;
    F: () => any;
    _g: (state: any) => Set<string>;
    mg: (state: any, equipId: string) => boolean;
    qm: (state: any) => string;
  };
}

function normLang(raw?: string): BuffLang {
  if (raw === 'en' || raw === 'id') return raw;
  return 'vi';
}

function tr(lang: BuffLang, vi: string, en: string, id: string): string {
  return lang === 'en' ? en : lang === 'id' ? id : vi;
}

function renderBuffBoltIcon(U: any, size = 21, active = false): any {
  const fillTop = active ? '#fffdf5' : '#ffd84d';
  const fillBot = active ? '#ffe885' : '#f59e0b';
  const stroke = '#2b1d16';
  const gradId = active ? 'ttcBfGradOn' : 'ttcBfGrad';
  return U('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    'aria-hidden': 'true',
    style: { display: 'block', flexShrink: 0 },
    children: [
      U('defs', {
        children: U('linearGradient', {
          id: gradId,
          x1: '0',
          y1: '0',
          x2: '0',
          y2: '1',
          children: [
            U('stop', { offset: '0%', stopColor: fillTop }),
            U('stop', { offset: '100%', stopColor: fillBot }),
          ],
        }),
      }),
      U('path', {
        d: 'M13.5 2.5L5.2 13.4H11.2L9.8 21.5L18.8 10.6H12.8L13.5 2.5Z',
        fill: `url(#${gradId})`,
        stroke,
        strokeWidth: 2,
        strokeLinejoin: 'round',
      }),
      U('path', {
        d: 'M19.5 4.2V7.2M18 5.7H21',
        stroke,
        strokeWidth: 1.8,
        strokeLinecap: 'round',
      }),
    ],
  });
}

function renderGroupIcon(U: any, id: 'guild' | 'equipment' | 'pet' | 'day'): any {
  const stroke = '#6e4518';
  if (id === 'guild') {
    return U('svg', {
      width: 14,
      height: 14,
      viewBox: '0 0 20 20',
      fill: 'none',
      'aria-hidden': 'true',
      children: [
        U('path', {
          d: 'M10 2.5L16.5 5.2V9.8C16.5 13.7 13.7 16.7 10 17.8C6.3 16.7 3.5 13.7 3.5 9.8V5.2L10 2.5Z',
          fill: '#ffd97a',
          stroke,
          strokeWidth: 1.7,
          strokeLinejoin: 'round',
        }),
        U('path', {
          d: 'M10 6.5V12.5M7.5 9.2L10 6.5L12.5 9.2',
          stroke,
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      ],
    });
  }
  if (id === 'equipment') {
    return U('svg', {
      width: 14,
      height: 14,
      viewBox: '0 0 20 20',
      fill: 'none',
      'aria-hidden': 'true',
      children: [
        U('rect', { x: 3.5, y: 7, width: 13, height: 9.5, rx: 2, fill: '#f6c87a', stroke, strokeWidth: 1.7 }),
        U('path', { d: 'M6 7L7 3.5H13L14 7', stroke, strokeWidth: 1.7, strokeLinejoin: 'round' }),
      ],
    });
  }
  if (id === 'pet') {
    return U('svg', {
      width: 14,
      height: 14,
      viewBox: '0 0 20 20',
      fill: 'none',
      'aria-hidden': 'true',
      children: [
        U('circle', { cx: 10, cy: 12.2, r: 4.5, fill: '#f8b4a0', stroke, strokeWidth: 1.6 }),
        U('circle', { cx: 5.5, cy: 7.5, r: 1.5, fill: '#f8b4a0', stroke, strokeWidth: 1.4 }),
        U('circle', { cx: 8.5, cy: 5.5, r: 1.5, fill: '#f8b4a0', stroke, strokeWidth: 1.4 }),
        U('circle', { cx: 11.8, cy: 5.5, r: 1.5, fill: '#f8b4a0', stroke, strokeWidth: 1.4 }),
        U('circle', { cx: 14.7, cy: 7.5, r: 1.5, fill: '#f8b4a0', stroke, strokeWidth: 1.4 }),
      ],
    });
  }
  return U('svg', {
    width: 14,
    height: 14,
    viewBox: '0 0 20 20',
    fill: 'none',
    'aria-hidden': 'true',
    children: [
      U('circle', { cx: 10, cy: 10, r: 4.2, fill: '#ffe169', stroke, strokeWidth: 1.6 }),
      U('path', {
        d: 'M10 2.4V4.2M10 15.8V17.6M2.4 10H4.2M15.8 10H17.6M4.7 4.7L6 6M14 14L15.3 15.3M15.3 4.7L14 6M6 14L4.7 15.3',
        stroke,
        strokeWidth: 1.6,
        strokeLinecap: 'round',
      }),
    ],
  });
}

function collectInputFromGame(props: ActiveBuffsDockProps, lang: BuffLang): ActiveBuffsInput {
  const { state, helpers } = props;
  if (!state || state._visitMode) {
    return { lang, day: 1, reputation: 40 };
  }

  const day = Math.max(1, Math.floor(Number(state.day) || 1));
  const reputation = Math.max(0, Math.min(100, Number(state.reputation) || 0));
  const guildApi = typeof window !== 'undefined' ? (window as any).__TTC_GUILD : null;
  const guildDetails = guildApi?.getActiveBuffDetails?.() || null;
  const guildBuffs = guildDetails?.buffs || guildApi?.getActiveBuffs?.() || null;

  const ygCombined = helpers.yg(state) || {
    patienceMult: 1,
    customersMult: 1,
    reputationPerDay: 0,
    maxEmployeesBonus: 0,
    prepSpeedMult: 1,
  };
  const bgStats = helpers.bg(state) || {
    quality: () => 0,
    speed: () => 1,
    seats: 0,
    oneMoreChance: 0,
    stayMult: 1,
    coldStorage: false,
  };

  // Isolate Equipment contribution from ygCombined (yg already multiplies Guild buffs)
  const gCust = guildBuffs && guildBuffs.customersMult > 1 ? guildBuffs.customersMult : 1;
  const gPat = guildBuffs && guildBuffs.patienceMult > 1 ? guildBuffs.patienceMult : 1;
  const gPrep = guildBuffs && guildBuffs.prepSpeedMult > 1 ? guildBuffs.prepSpeedMult : 1;
  const gRep = guildBuffs && guildBuffs.reputationPerDay > 0 ? guildBuffs.reputationPerDay : 0;
  const gOneMore = guildBuffs && guildBuffs.oneMoreChanceBonus > 0 ? guildBuffs.oneMoreChanceBonus : 0;

  const equipCustomersMult = (ygCombined.customersMult || 1) / gCust;
  const equipPatienceMult = (ygCombined.patienceMult || 1) / gPat;
  const equipPrepSpeedMult = (ygCombined.prepSpeedMult || 1) / gPrep;
  const equipRepPerDay = Math.max(0, (ygCombined.reputationPerDay || 0) - gRep);
  const equipOneMoreChance = Math.max(0, (Number(bgStats.oneMoreChance) || 0) - gOneMore);

  // Gather active Shop equipment items (excluding factory-only equip.xuong.* items and superseded tiers)
  const items: ActiveBuffEquipItem[] = [];
  let maxQualityAdd = 0;
  try {
    const suppressed = helpers._g(state);
    const allEq = helpers.F()?.equipment || [];
    for (const eq of allEq) {
      if (!eq || !eq.id) continue;
      if (String(eq.sprite || '').startsWith('equip.xuong.')) continue;
      if (suppressed?.has?.(eq.id)) continue;
      if (!helpers.mg(state, eq.id)) continue;
      const fx = eq.effects || {};
      const cold = eq.power === 'cold' || Boolean(fx.coldStorage);
      const qAdd = Number(fx.qualityAdd) || 0;
      if (qAdd > 0) maxQualityAdd += qAdd;
      const hasShopEffect =
        (fx.customersMult && fx.customersMult !== 1) ||
        (fx.patienceMult && fx.patienceMult !== 1) ||
        (fx.prepSpeedMult && fx.prepSpeedMult !== 1) ||
        (fx.speedMult && fx.speedMult > 1) ||
        (fx.reputationPerDay && fx.reputationPerDay > 0) ||
        (fx.maxEmployeesBonus && fx.maxEmployeesBonus > 0) ||
        qAdd > 0 ||
        (fx.seats && fx.seats > 0) ||
        (fx.oneMoreChance && fx.oneMoreChance > 0) ||
        cold;
      if (!hasShopEffect) continue;
      items.push({
        id: eq.id,
        name: String(eq.name || eq.id),
        emoji: typeof eq.emoji === 'string' ? eq.emoji : undefined,
        customersMult: Number(fx.customersMult) || undefined,
        patienceMult: Number(fx.patienceMult) || undefined,
        prepSpeedMult: Number(fx.prepSpeedMult) || undefined,
        speedMult: Number(fx.speedMult) > 1 ? Number(fx.speedMult) : undefined,
        reputationPerDay: Number(fx.reputationPerDay) || undefined,
        maxEmployeesBonus: Number(fx.maxEmployeesBonus) || undefined,
        qualityAdd: qAdd || undefined,
        seats: Number(fx.seats) || undefined,
        oneMoreChance: Number(fx.oneMoreChance) || undefined,
        coldStorage: cold || undefined,
      });
    }
  } catch {}

  let baseQuality = 0;
  try {
    if (typeof bgStats.quality === 'function') {
      baseQuality = Math.max(
        Number(bgStats.quality('nuoc_ep')) || 0,
        Number(bgStats.quality('sinh_to')) || 0,
        Number(bgStats.quality('fresh_cut')) || 0,
        Number(bgStats.quality('dam')) || 0
      );
    }
  } catch {}

  const petDef = helpers.getActivePetDef ? helpers.getActivePetDef(state) : null;
  const petName = petDef
    ? typeof petDef.name === 'function'
      ? String(petDef.name())
      : String(petDef.name || petDef.id)
    : '';

  return {
    lang,
    nowMs: Date.now(),
    day,
    reputation,
    isLunarSpecialDay: Boolean(helpers.Vg?.(day)),
    currentPlace: helpers.qm ? helpers.qm(state) : 'main',
    guild: guildBuffs
      ? {
          buffs: guildBuffs,
          activePerks: guildDetails?.activePerks,
          goldEndAt: guildDetails?.goldEndAt,
          goldTier: guildDetails?.goldTier,
          guildLevel: guildDetails?.guildLevel,
        }
      : null,
    equipment: {
      customersMult: equipCustomersMult,
      patienceMult: equipPatienceMult,
      prepSpeedMult: equipPrepSpeedMult,
      reputationPerDay: equipRepPerDay,
      maxEmployeesBonus: Number(ygCombined.maxEmployeesBonus) || 0,
      qualityAdd: baseQuality || maxQualityAdd,
      seats: Number(bgStats.seats) || 0,
      oneMoreChance: equipOneMoreChance,
      coldStorage: Boolean(bgStats.coldStorage),
      items,
    },
    pet: petDef
      ? {
          id: String(petDef.id),
          name: petName,
          emoji: typeof petDef.emoji === 'string' ? petDef.emoji : undefined,
          tipChanceBonus: Number(petDef.tipChanceBonus) || 0,
          tipAmountMult: Number(petDef.tipAmountMult) || 1,
        }
      : null,
    modifiers: Array.isArray(state.modifiers) ? state.modifiers : [],
  };
}

export function ActiveBuffsDock(props: ActiveBuffsDockProps): any {
  const { U, I, qf, L, K, H, state, isShopOpen, busy } = props;
  const [popOpen, setPopOpen] = I(false);
  const [dockBottom, setDockBottom] = I(10);
  const [, setTick] = I(0);
  const rootRef = L<HTMLElement | null>(null);

  const lang = normLang(props.lang);

  // Close cleanly whenever entering a minigame / order / modal
  qf(() => {
    if (busy && popOpen) setPopOpen(false);
  }, [busy, popOpen]);

  // Refresh every 1s while popover is open (live Golden Hour countdown) or every 6s while closed
  qf(() => {
    const ms = popOpen ? 1000 : 6000;
    const id = window.setInterval(() => setTick((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [popOpen]);

  // Measure .arrange-dock height identically to ShopUtilitiesDock so button never collides with "Mở cửa bán hàng"
  qf(() => {
    const measure = () => {
      try {
        const stage = rootRef.current?.closest?.('.shop-stage') || document.querySelector('.shop-stage');
        if (!stage) {
          setDockBottom(10);
          return;
        }
        const dock = stage.querySelector('.arrange-dock') as HTMLElement | null;
        if (dock && dock.offsetHeight > 0) {
          const sRect = stage.getBoundingClientRect();
          const dRect = dock.getBoundingClientRect();
          const usedBottom = Math.max(0, Math.round(sRect.bottom - dRect.top));
          setDockBottom(Math.max(10, usedBottom + 8));
        } else {
          setDockBottom(10);
        }
      } catch {
        setDockBottom(10);
      }
    };
    measure();
    const raf = requestAnimationFrame(measure);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    try {
      const stage = rootRef.current?.closest?.('.shop-stage') || document.querySelector('.shop-stage');
      if (stage && ro) {
        ro.observe(stage);
        const dock = stage.querySelector('.arrange-dock');
        if (dock) ro.observe(dock);
      }
    } catch {}
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isShopOpen, state?.day, state?.shop?.opened]);

  // Close on outside tap or Escape
  qf(() => {
    if (!popOpen) return;
    const onDown = (ev: Event) => {
      if (rootRef.current && !rootRef.current.contains(ev.target as Node)) {
        setPopOpen(false);
      }
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        setPopOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [popOpen]);

  if (!state || state._visitMode) return null;

  const input = collectInputFromGame(props, lang);
  const report = buildActiveBuffsReport(input);
  const btnTitle = tr(lang, 'Buff đang hưởng', 'Active Buffs', 'Buff Aktif');
  const badgeText =
    report.totalCount > 0
      ? report.totalCount > 99
        ? '99+'
        : String(report.totalCount)
      : report.hasNegative
      ? '!'
      : '';

  return U('div', {
    ref: rootRef,
    class: 'ttc-buff-dock',
    style: { '--ttc-buff-bottom': `${dockBottom}px` },
    onClick: (ev: any) => ev.stopPropagation(),
    children: [
      popOpen &&
        U('div', {
          id: 'ttc-buff-pop',
          role: 'dialog',
          'aria-label': btnTitle,
          children: [
            U('div', {
              class: 'ttc-bf-head',
              children: [
                U('div', {
                  class: 'ttc-bf-title-wrap',
                  children: [
                    U('span', { class: 'ttc-bf-title', children: btnTitle.toUpperCase() }),
                    U('span', {
                      class: 'ttc-bf-sub',
                      children:
                        report.groups.length > 0
                          ? tr(
                              lang,
                              `${report.groups.length} nguồn đang cộng`,
                              `${report.groups.length} active ${report.groups.length === 1 ? 'source' : 'sources'}`,
                              `${report.groups.length} sumber aktif`
                            )
                          : tr(lang, 'Tổng hợp chỉ số tiệm', 'Shop bonus overview', 'Ringkasan bonus toko'),
                    }),
                  ],
                }),
                U('button', {
                  type: 'button',
                  class: 'ttc-bf-close',
                  'aria-label': tr(lang, 'Đóng bảng buff', 'Close buffs panel', 'Tutup panel buff'),
                  onClick: () => {
                    H?.play?.('tap');
                    setPopOpen(false);
                  },
                  children: '×',
                }),
              ],
            }),
            report.summaryMetrics.length > 0 &&
              U('div', {
                class: 'ttc-bf-summary',
                children: report.summaryMetrics.map((m) =>
                  U(
                    'div',
                    {
                      class: K('ttc-bf-stat', m.isNegative && 'neg'),
                      children: [
                        U('span', { class: 'ttc-bf-stat-k', children: m.label }),
                        U('b', { class: 'ttc-bf-stat-v', children: m.valueText }),
                      ],
                    },
                    m.id
                  )
                ),
              }),
            U('div', {
              class: 'ttc-bf-body',
              children:
                report.groups.length === 0
                  ? U('div', {
                      class: 'ttc-bf-empty',
                      children: [
                        U('p', {
                          children: tr(
                            lang,
                            'Hiện chưa có buff nào đang kích hoạt cho tiệm.',
                            'No active buffs on your shop right now.',
                            'Belum ada buff aktif di tokomu saat ini.'
                          ),
                        }),
                        U('small', {
                          children: tr(
                            lang,
                            'Sắm thiết bị ở mục TIỆM, nhận nuôi thú cưng (Cấp 7), ghé phố buổi sáng hoặc vào Hội Nhóm (Cấp 3) để nhận thêm buff!',
                            'Buy equipment in SHOP, adopt pets (Lv.7), visit morning street spots, or join the Guild (Lv.3) for buffs!',
                            'Beli alat di TOKO, adopsi hewan (Lv.7), kunjungi jalan pagi, atau gabung Grup (Lv.3) untuk dapat buff!'
                          ),
                        }),
                      ],
                    })
                  : report.groups.map((grp) =>
                      U(
                        'section',
                        {
                          class: 'ttc-bf-grp',
                          children: [
                            U('div', {
                              class: 'ttc-bf-grp-h',
                              children: [
                                U('span', { class: 'ttc-bf-grp-ic', children: renderGroupIcon(U, grp.id) }),
                                U('span', { class: 'ttc-bf-grp-t', children: grp.title }),
                                grp.badgeText && U('span', { class: 'ttc-bf-grp-meta', children: grp.badgeText }),
                              ],
                            }),
                            U('ul', {
                              class: 'ttc-bf-list',
                              children: grp.items.map((item) =>
                                U(
                                  'li',
                                  {
                                    class: K('ttc-bf-row', item.isNegative && 'neg'),
                                    children: [
                                      U('span', { class: 'ttc-bf-row-k', children: item.label }),
                                      U('span', { class: 'ttc-bf-row-v', children: item.valueText }),
                                    ],
                                  },
                                  item.id
                                )
                              ),
                            }),
                          ],
                        },
                        grp.id
                      )
                    ),
            }),
          ],
        }),
      U('button', {
        type: 'button',
        id: 'ttc-buff-btn',
        class: K('side-action', popOpen && 'on', report.goldHourActive && 'gold-live'),
        title: btnTitle,
        'aria-label': report.totalCount > 0 ? `${btnTitle} (${report.totalCount})` : btnTitle,
        'aria-haspopup': 'true',
        'aria-expanded': popOpen ? 'true' : 'false',
        onClick: () => {
          H?.play?.('tap');
          setPopOpen((v) => !v);
        },
        children: [
          renderBuffBoltIcon(U, 21, popOpen || report.goldHourActive),
          badgeText &&
            U('i', {
              class: K('ttc-bf-badge', report.totalCount === 0 && report.hasNegative ? 'warn' : 'gold'),
              'aria-hidden': 'true',
              children: badgeText,
            }),
        ],
      }),
    ],
  });
}

if (typeof window !== 'undefined') {
  (window as any).__TTC_ACTIVE_BUFFS = {
    renderDock: (props: ActiveBuffsDockProps) => props.U(ActiveBuffsDock, props),
  };
}
