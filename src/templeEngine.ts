/* Chùa Tâm An — Cầu nối kinh tế Tiệm Bán Trái Cây Sài Gòn, Firebase RTDB & bộ điều khiển chính */
import {
  PRAYER_NPC_I18N,
  PRAYER_OPTIONS_I18N,
  T,
  actName,
  actShort,
  cultivationTierDesc,
  cultivationTierName,
  cultivationTierOutfit,
  donorTierName,
  fmtTempleMoney,
  fmtTempleNum,
  fortuneName,
  fortunePoem,
  getTempleLang,
  giftLabel,
  offeringName,
  stageName,
  templeLocale,
} from './templeI18n';
import './templeBundle.js';
import { ttcCloud } from './firebaseCloud';
import { grantTrustedTempleRewards } from './antiCheat';
import {
  templeActApi,
  templeBoardApi,
  templeClaimSecretApi,
  templeDonateApi,
  templeFortuneApi,
  templeLeaveApi,
  templeOfferApi,
  templeSecretApi,
  templeStateApi,
  templeZenApi,
} from './workerApi';

declare global {
  interface Window {
    NetcoTemplePolicy: any;
    ChuaArt: any;
    ChuaIcons: any;
    ChuaSim: any;
    TempleIntro: any;
    TempleFun: any;
    TEMPLE_AVATAR_SETS: any;
    TEMPLE_HD_AVATAR: any;
    NETCO_HD?: any;
    TEMPLE_FN: any;
    TEMPLE_DN: any;
    NetcoTemple: any;
    __TTC_TEMPLE_BRIDGE?: {
      hasShop: () => boolean;
      getInfo: () => {
        shopName: string;
        owner: 'anh' | 'chi';
        level: number;
        money: number;
        day: number;
        reputation: number;
        sound: boolean;
        seed: number;
        createdAt: number;
        uid: string;
        lixiBag: any[];
        templeMeta: any;
      } | null;
      spendMoney: (amount: number) => boolean;
      grantRewards?: (opts: {
        money?: number;
        rep?: number;
        lixiList?: Array<{ maxAmount: number; style: 'red' | 'gold' | 'jade'; senderName: string; message: string }>;
        notifyText?: string;
      }) => boolean;
      saveTempleMeta: (data: any) => void;
      setTemplePause: (on: boolean) => void;
      isUiBlocking: () => boolean;
      openTemple?: () => void;
    };
  }
}

export interface TempleGift {
  item: 'money' | 'rep' | 'lixi_red' | 'lixi_gold' | 'lixi_jade';
  count: number;
}

const TZ_VN_MS = 7 * 3600_000;
const PRESENCE_TTL_MS = 180_000;

const serverNow = (): number => {
  try {
    const t = ttcCloud?.getServerNow?.();
    if (typeof t === 'number' && Number.isFinite(t) && t > 1_700_000_000_000) return Math.round(t);
  } catch {}
  return Date.now();
};

const dayKeyVN = (ms = serverNow()) => new Date(ms + TZ_VN_MS).toISOString().slice(0, 10);
const weekKeyVN = (ms = serverNow()) => {
  const d = new Date(ms + TZ_VN_MS);
  const offset = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - offset)).toISOString().slice(0, 10);
};

/* ---------- Chính sách Chùa Tâm An quy đổi cân đối cho Tiệm Bán Trái Cây Sài Gòn (Cấp 1–9) ---------- */
const OFFERINGS = [
  { id: 'nhang1', name: 'Thắp nén nhang', price: 0, merit: 5, cd: 4 * 3600_000, perDay: 3, lv: 3, sticks: 1 },
  { id: 'nhang3', name: 'Thắp 3 nén nhang', price: 150_000, merit: 20, cd: 10 * 60_000, perDay: 20, lv: 3, sticks: 3 },
  { id: 'qua', name: 'Dâng mâm ngũ quả', price: 800_000, merit: 220, cd: 30 * 60_000, perDay: 10, lv: 4, sticks: 3, tray: 'fruit' },
  { id: 'trai', name: 'Cúng dường trai phạn', price: 4_000_000, merit: 2400, cd: 120 * 60_000, perDay: 4, lv: 6, sticks: 3, tray: 'rice' },
  { id: 'chuong', name: 'Đúc chuông đồng', price: 20_000_000, merit: 26_000, cd: 12 * 3600_000, perDay: 1, lv: 8, sticks: 3, bell: true },
];

const ACTS = [
  { id: 'hands', name: 'Chắp tay niệm Phật', merit: 1, cd: 60_000, perDay: 20 },
  { id: 'bow', name: 'Lạy Phật', merit: 3, cd: 3 * 60_000, perDay: 15 },
  { id: 'mo', name: 'Gõ mõ', merit: 2, cd: 2 * 60_000, perDay: 20 },
  { id: 'pray', name: 'Cầu nguyện', merit: 3, cd: 5 * 60_000, perDay: 10 },
  { id: 'bell', name: 'Thỉnh chuông', merit: 5, cd: 10 * 60_000, perDay: 6 },
];

const CRIT: Array<[number, number]> = [
  [10, 0.003],
  [5, 0.02],
  [2, 0.1],
];

const FORTUNES = [
  {
    id: 'tt',
    name: 'Thượng Thượng',
    rate: 0.01,
    gain: 2_000_000,
    gifts: [{ item: 'lixi_jade', count: 2 }] as TempleGift[],
  },
  {
    id: 'tc',
    name: 'Thượng Cát',
    rate: 0.09,
    pick: [
      { gain: 400_000, gifts: [{ item: 'lixi_gold', count: 1 }] as TempleGift[] },
      { gain: 900_000, gifts: [] as TempleGift[] },
    ],
  },
  {
    id: 'tb',
    name: 'Trung Bình',
    rate: 0.4,
    money: [80_000, 220_000] as [number, number],
    gifts: [{ item: 'lixi_red', count: 1 }] as TempleGift[],
  },
  {
    id: 'ba',
    name: 'Bình An',
    rate: 0.5,
    gain: 65_000,
    gifts: [] as TempleGift[],
    tamtinh: 1,
  },
];

const FORTUNE = {
  free: 1,
  perMerit: 500,
  max: 10,
  cardsPerTurn: 5,
  pityTC: 30,
  pityTT: 100,
};

const STAGES = [
  { id: 'cong', name: 'Cổng Tam Quan', goal: 15_000_000, people: 10 },
  { id: 'lu', name: 'Lư Hương Đồng', goal: 40_000_000, people: 15 },
  { id: 'dien', name: 'Chánh Điện', goal: 120_000_000, people: 20 },
  { id: 'gac', name: 'Gác Chuông', goal: 250_000_000, people: 25 },
  { id: 'thap', name: 'Bảo Tháp', goal: 500_000_000, people: 30 },
];

const DONATE = {
  min: 200_000,
  max: 50_000_000,
  buttons: [200_000, 1_000_000, 5_000_000],
  confirmFrom: 1_000_000,
  unitAmount: 1_000_000,
  meritPerUnit: 100,
  meritCapDay: 20_000,
  personMin: 200_000,
  personLevel: 4,
};

const STAGE_GIFTS = {
  all: [
    { item: 'money', count: 300_000 },
    { item: 'lixi_red', count: 1 },
  ] as TempleGift[],
  tiers: [
    {
      id: 'kimcuong',
      name: 'Kim Cương',
      min: 50_000_000,
      gifts: [
        { item: 'money', count: 30_000_000 },
        { item: 'lixi_jade', count: 10 },
      ] as TempleGift[],
    },
    {
      id: 'bachkim',
      name: 'Bạch Kim',
      min: 20_000_000,
      gifts: [
        { item: 'money', count: 12_500_000 },
        { item: 'lixi_jade', count: 5 },
      ] as TempleGift[],
    },
    {
      id: 'vang',
      name: 'Vàng',
      min: 5_000_000,
      gifts: [
        { item: 'money', count: 4_000_000 },
        { item: 'lixi_gold', count: 4 },
      ] as TempleGift[],
    },
    {
      id: 'bac',
      name: 'Bạc',
      min: 1_000_000,
      gifts: [
        { item: 'money', count: 1_200_000 },
        { item: 'lixi_gold', count: 2 },
      ] as TempleGift[],
    },
    {
      id: 'dong',
      name: 'Đồng',
      min: 200_000,
      gifts: [
        { item: 'money', count: 400_000 },
        { item: 'lixi_red', count: 2 },
      ] as TempleGift[],
    },
  ],
  claimDays: 14,
};

const TIERS = [
  { id: 'khach', min: 0, zen: 0 },
  { id: 'phattu', min: 10_000, zen: 0.1 },
  { id: 'tieu', min: 50_000, zen: 0.2 },
  { id: 'su', min: 200_000, zen: 0.3 },
  { id: 'daisu', min: 500_000, zen: 0.5 },
  { id: 'trutri', min: 1_000_000, zen: 1, weekTop: true },
];

const ZEN = { perMin: 1, capDay: 120 };
const SECRETS = ['dilac', 'tieu', 'tap', 'zen', 'gecko', 'cat', 'night', 'wake', 'patience'];
const SECRET_REWARD = {
  title: 'Ngộ Đạo Tâm An',
  item: 'qua.haoquang',
  gifts: [
    { item: 'money', count: 5_000_000 },
    { item: 'lixi_jade', count: 5 },
  ] as TempleGift[],
};

const TemplePolicy = {
  OPEN_LEVEL: 4,
  CONFIRM_OFFER_FROM: 1_000_000,
  OFFERINGS,
  ACTS,
  CRIT,
  LOC_CHANCE: 0.15,
  FORTUNES,
  FORTUNE,
  STAGES,
  DONATE,
  STAGE_GIFTS,
  TIERS,
  ZEN,
  SECRETS,
  SECRET_REWARD,
  actOf: (id: string) => ACTS.find((a) => a.id === id) || null,
  offering: (id: string) => OFFERINGS.find((o) => o.id === id) || null,
  tierFor: (total: number, isWeekTop: boolean) => {
    let cur = TIERS[0];
    for (const t of TIERS) {
      if (total >= t.min && (!t.weekTop || isWeekTop)) cur = t;
    }
    return cur;
  },
  fortuneTurns: (todayMerit: number, usedTurns: number) =>
    Math.max(0, FORTUNE.free + Math.min(FORTUNE.max - FORTUNE.free, Math.floor(todayMerit / FORTUNE.perMerit)) - usedTurns),
};

(window as any).NetcoTemplePolicy = TemplePolicy;

/* ---------- Backend cá nhân + RTDB đồng bộ toàn server ---------- */
interface LocalTempleState {
  v: 1;
  day: string;
  weekKey: string;
  total: number;
  week: number;
  today: number;
  offers: Record<string, { used: number; readyAt: number }>;
  zenUsed: number;
  zenCarryMs: number;
  zenBonusCarry: number;
  zenStartedAt: number;
  fortuneUsed: number;
  tamtinh: number;
  pityTC: number;
  pityTT: number;
  donateMeritToday: number;
  secrets: { bits: number; claimed: number };
  claimedStages: number[];
  stageMine: Record<string, number>;
  updatedAt?: number;
}

interface TempleFundSummary {
  stage: number;
  raised: number;
  people: number;
  done: number[];
  mine: number;
  top: Array<{ id: string; name: string; amount: number }>;
}

const DEFAULT_FUND_SUMMARY = (): TempleFundSummary => ({
  stage: 0,
  raised: 0,
  people: 0,
  done: [],
  mine: 0,
  top: [],
});

function createDefaultLocalState(now = serverNow()): LocalTempleState {
  return {
    v: 1,
    day: dayKeyVN(now),
    weekKey: weekKeyVN(now),
    total: 0,
    week: 0,
    today: 0,
    offers: {},
    zenUsed: 0,
    zenCarryMs: 0,
    zenBonusCarry: 0,
    zenStartedAt: 0,
    fortuneUsed: 0,
    tamtinh: 0,
    pityTC: 0,
    pityTT: 0,
    donateMeritToday: 0,
    secrets: { bits: 0, claimed: 0 },
    claimedStages: [],
    stageMine: {},
  };
}

class TempleBackend {
  private cachedFund: TempleFundSummary = DEFAULT_FUND_SUMMARY();
  private cachedFeed: any[] = [];
  private cachedPresence: Array<{ id: string; name: string; tier: string; sex: string; at: number; mine?: boolean }> = [];
  private cachedPresent = 1;
  private cachedAbbot: { id: string; name: string; score: number; totalScore?: number; sex: string } | null = null;
  private claimingSecret = false;
  private inTempleRoom = false;
  private lastPresencePingAt = 0;

  setActive(active: boolean) {
    this.inTempleRoom = active;
    if (!active) this.lastPresencePingAt = 0;
  }

  private isLoggedIn() {
    return !!(ttcCloud?.user?.uid);
  }

  private getBridge() {
    return window.__TTC_TEMPLE_BRIDGE || null;
  }

  private getIdentity() {
    const info = this.getBridge()?.getInfo();
    const uid = ttcCloud?.user?.uid || info?.uid || '';
    const fp = info ? `fp_${info.seed >>> 0}_${Math.floor(info.createdAt || 0)}_${info.owner}` : 'guest_local';
    const key = uid ? `u_${uid}` : fp;
    return {
      uid,
      key: key.replace(/[.#$\[\]\/]/g, '_'),
      name: info?.shopName || T.defaultOwner(),
      sex: (info?.owner === 'chi' ? 'f' : 'm') as 'm' | 'f',
      level: info?.level || 1,
      money: info?.money || 0,
      info,
    };
  }

  private localStorageKey() {
    return `ttc_temple_me_v1_${this.getIdentity().key}`;
  }

  private normalizeTempleState(raw: any, now = serverNow()): LocalTempleState {
    const base = createDefaultLocalState(now);
    const st: LocalTempleState = raw && typeof raw === 'object' ? { ...base, ...raw } : base;
    st.v = 1;
    st.total = Math.max(0, Math.round(Number(st.total) || 0));
    st.week = Math.max(0, Math.round(Number(st.week) || 0));
    st.today = Math.max(0, Math.round(Number(st.today) || 0));
    st.zenUsed = Math.max(0, Math.round(Number(st.zenUsed) || 0));
    st.zenCarryMs = Math.max(0, Math.round(Number(st.zenCarryMs) || 0));
    const rawZenBonusCarry = Number(st.zenBonusCarry);
    st.zenBonusCarry =
      Number.isFinite(rawZenBonusCarry) && rawZenBonusCarry > 0 && rawZenBonusCarry < 1
        ? Math.round(rawZenBonusCarry * 1e6) / 1e6
        : 0;
    st.zenStartedAt = Math.max(0, Math.round(Number(st.zenStartedAt) || 0));
    st.fortuneUsed = Math.max(0, Math.round(Number(st.fortuneUsed) || 0));
    st.tamtinh = Math.max(0, Math.round(Number(st.tamtinh) || 0));
    st.pityTC = Math.max(0, Math.round(Number(st.pityTC) || 0));
    st.pityTT = Math.max(0, Math.round(Number(st.pityTT) || 0));
    st.donateMeritToday = Math.max(0, Math.round(Number(st.donateMeritToday) || 0));
    st.updatedAt = Math.max(0, Math.round(Number(st.updatedAt) || 0));
    st.offers = {};
    if (raw?.offers && typeof raw.offers === 'object') {
      for (const [k, v] of Object.entries(raw.offers as Record<string, any>)) {
        if (v && typeof v === 'object') {
          st.offers[k] = {
            used: Math.max(0, Math.round(Number(v.used) || 0)),
            readyAt: Math.max(0, Math.round(Number(v.readyAt) || 0)),
          };
        }
      }
    }
    st.secrets =
      raw?.secrets && typeof raw.secrets === 'object'
        ? { bits: Math.max(0, Number(raw.secrets.bits || 0) | 0), claimed: raw.secrets.claimed ? 1 : 0 }
        : { bits: 0, claimed: 0 };
    st.claimedStages = Array.isArray(raw?.claimedStages)
      ? Array.from(new Set(raw.claimedStages.map((n: any) => Number(n)).filter((n: number) => Number.isFinite(n) && n >= 0)))
      : [];
    st.stageMine = {};
    if (raw?.stageMine && typeof raw.stageMine === 'object') {
      for (const [k, v] of Object.entries(raw.stageMine as Record<string, any>)) {
        const amt = Math.max(0, Math.round(Number(v) || 0));
        if (amt > 0) st.stageMine[k] = amt;
      }
    }

    const curDay = dayKeyVN(now);
    const curWeek = weekKeyVN(now);
    if (st.day !== curDay) {
      st.day = curDay;
      st.today = 0;
      st.offers = {};
      st.zenUsed = 0;
      st.zenCarryMs = 0;
      st.zenBonusCarry = 0;
      st.zenStartedAt = 0;
      st.fortuneUsed = 0;
      st.donateMeritToday = 0;
    }
    if (st.weekKey !== curWeek) {
      st.weekKey = curWeek;
      st.week = 0;
    }
    return st;
  }

  private normalizeFundSummary(raw: any): TempleFundSummary {
    if (!raw || typeof raw !== 'object') return DEFAULT_FUND_SUMMARY();
    const top = Array.isArray(raw.top)
      ? raw.top
          .map((x: any) => ({
            id: String(x?.id || ''),
            name: String(x?.name || T.defaultPatron()),
            amount: Math.max(0, Math.round(Number(x?.amount) || 0)),
          }))
          .filter((x: any) => x.amount > 0)
          .slice(0, 10)
      : [];
    return {
      stage: Math.max(0, Math.min(STAGES.length, Math.floor(Number(raw.stage) || 0))),
      raised: Math.max(0, Math.round(Number(raw.raised) || 0)),
      people: Math.max(0, Math.floor(Number(raw.people) || 0)),
      done: Array.isArray(raw.done)
        ? Array.from(new Set(raw.done.map((n: any) => Number(n)).filter((n: number) => Number.isFinite(n) && n >= 0)))
        : [],
      mine: Math.max(0, Math.round(Number(raw.mine) || 0)),
      top,
    };
  }

  private applyServerProfile(profile: any, now = serverNow()): LocalTempleState {
    if (!profile || typeof profile !== 'object') return this.loadMe();
    const prev = this.loadMe();
    const normalized = this.normalizeTempleState(profile, now);
    for (const [k, v] of Object.entries(prev.stageMine)) {
      if (!normalized.stageMine[k] && v > 0) normalized.stageMine[k] = v;
    }
    this.saveMe(normalized);
    return normalized;
  }

  loadMe(): LocalTempleState {
    const now = serverNow();
    const info = this.getBridge()?.getInfo();
    const bridgeRaw: any = info?.templeMeta || null;
    let lsRaw: any = null;
    try {
      const s = localStorage.getItem(this.localStorageKey());
      if (s) lsRaw = JSON.parse(s);
    } catch {}
    if (bridgeRaw && lsRaw) {
      const bSt = this.normalizeTempleState(bridgeRaw, now);
      const lSt = this.normalizeTempleState(lsRaw, now);
      return (lSt.updatedAt || 0) >= (bSt.updatedAt || 0) ? lSt : bSt;
    }
    return this.normalizeTempleState(lsRaw || bridgeRaw, now);
  }

  getLocalOffers(): Record<string, { used: number; readyAt: number }> {
    return this.loadMe().offers;
  }

  saveMe(st: LocalTempleState) {
    st.updatedAt = serverNow();
    try {
      localStorage.setItem(this.localStorageKey(), JSON.stringify(st));
    } catch {}
    try {
      this.getBridge()?.saveTempleMeta(st);
    } catch {}
  }

  private isWeekTop(st: LocalTempleState, playerKey?: string) {
    const key = playerKey || this.getIdentity().key;
    return !!(this.cachedAbbot && this.cachedAbbot.id === key && st.total >= TIERS[TIERS.length - 1].min);
  }

  clearStaleZen() {
    const st = this.loadMe();
    if (st.zenStartedAt) {
      st.zenStartedAt = 0;
      this.saveMe(st);
    }
  }

  clearPresence() {
    const id = this.getIdentity();
    this.cachedPresence = this.cachedPresence.filter((p) => p.id !== id.key);
    if (!this.isLoggedIn()) return;
    void templeLeaveApi().catch(() => {});
  }

  private syncServerLixiBag(serverLixiBag: any[]) {
    if (!Array.isArray(serverLixiBag)) return;
    try {
      ttcCloud.syncLixiBagFromShop(serverLixiBag);
      (ttcCloud as any)?.bridge?.syncLixiBag?.(ttcCloud.lixiBag);
    } catch {}
  }

  private applyGifts(
    gifts: TempleGift[],
    moneyGain = 0,
    sourceLabel = T.templeName(),
    serverLixiBag?: any[] | null,
  ) {
    let totalMoney = Math.max(0, Math.round(moneyGain || 0));
    const lixiList: Array<{ maxAmount: number; style: 'red' | 'gold' | 'jade'; senderName: string; message: string }> = [];
    const hasServerLixiBag = Array.isArray(serverLixiBag);

    for (const g of gifts || []) {
      const cnt = Math.max(0, Math.round(g.count || 0));
      if (!cnt) continue;
      if (g.item === 'money') totalMoney += cnt;
      else if (g.item === 'rep') totalMoney += cnt * 50_000;
      else if (!hasServerLixiBag && (g.item === 'lixi_red' || g.item === 'lixi_gold' || g.item === 'lixi_jade')) {
        const style = g.item === 'lixi_jade' ? 'jade' : g.item === 'lixi_gold' ? 'gold' : 'red';
        const maxAmount = style === 'jade' ? 10_000_000 : style === 'gold' ? 5_000_000 : 2_000_000;
        const msg = T.giftMessage(sourceLabel);
        for (let i = 0; i < Math.min(cnt, 20); i++) {
          lixiList.push({ maxAmount, style, senderName: T.templeName(), message: msg });
        }
      }
    }

    if (totalMoney > 0 || lixiList.length > 0) {
      grantTrustedTempleRewards({
        ...(totalMoney > 0 ? { money: totalMoney } : {}),
        ...(lixiList.length > 0 ? { lixiList } : {}),
      });
    }

    if (hasServerLixiBag) {
      this.syncServerLixiBag(serverLixiBag);
    } else if (lixiList.length > 0) {
      const updatedBag = this.getBridge()?.getInfo()?.lixiBag;
      if (Array.isArray(updatedBag) && updatedBag.length > 0) {
        try {
          ttcCloud.syncLixiBagFromShop(updatedBag);
        } catch {}
      }
    }
  }

  private mapWorkerError(
    res: { error?: string; code?: string; readyAt?: number; used?: number },
    kind: 'act' | 'offer' | 'fortune' | 'donate' | 'zen' | 'secret' | 'secret_claim' | 'board' | 'state',
    extraLv?: number,
  ): Error {
    const code = String(res?.code || '');
    let msg = res?.error || T.errNetworkRetry();
    if (code === 'UNAUTHENTICATED') msg = T.errNeedLogin();
    else if (code === 'TEMPLE_MAXED') msg = kind === 'offer' ? T.errOfferMaxed() : T.errActMaxed();
    else if (code === 'TEMPLE_COOLDOWN') msg = kind === 'offer' ? T.errOfferCd() : T.errActCd();
    else if (code === 'ALREADY_CLAIMED') msg = T.errSecretClaimed();
    else if (code === 'ALL_STAGES_DONE') msg = T.errAllStagesDone();
    else if (code === 'NO_FORTUNE_TURN') msg = T.errNoFortuneTurn();
    else if (code === 'OFFER_LEVEL') msg = T.errOfferLv(extraLv || 3);
    else if (code === 'DONATE_LEVEL') msg = T.errDonateLv(DONATE.personLevel);
    else if (code === 'DONATE_INVALID') msg = T.errDonateInvalid();
    else if (code === 'SECRET_NEED_ALL') msg = T.errSecretNeedAll();
    else if (code === 'SECRET_INVALID') msg = T.errSecretInvalid();
    else if (code === 'INVALID_ACT') msg = T.errInvalidAct();
    else if (code === 'INVALID_OFFER') msg = T.errInvalidOffer();
    else if (code === 'NETWORK_ERROR' || code === 'TIMEOUT') msg = T.errNetworkRetry();

    const err: any = new Error(msg);
    if (code) err.code = code;
    if (typeof res?.readyAt === 'number') err.readyAt = res.readyAt;
    if (typeof res?.used === 'number') err.used = res.used;
    return err;
  }

  private buildStatePayload(st: LocalTempleState, stageGifts: any[] = [], now = serverNow()) {
    const id = this.getIdentity();
    const isWeekTop = this.isWeekTop(st, id.key);
    const tierObj = TemplePolicy.tierFor(st.total, isWeekTop);
    const activePresence = this.cachedPresence.filter((p) => now - Number(p.at || 0) < PRESENCE_TTL_MS);

    const secretsObj = {
      bits: st.secrets.bits,
      claimed: st.secrets.claimed,
      all: st.secrets.bits === (1 << SECRETS.length) - 1,
    };

    return {
      enabled: true,
      serverTime: now,
      present: Math.max(1, this.cachedPresent, activePresence.length + 1),
      presence: activePresence.filter((p) => p.id !== id.key && !p.mine),
      abbot: this.cachedAbbot,
      secrets: secretsObj,
      me: {
        total: st.total,
        week: st.week,
        today: st.today,
        tier: tierObj.id,
        offers: st.offers,
        fortuneTurns: TemplePolicy.fortuneTurns(st.today, st.fortuneUsed),
        tamtinh: st.tamtinh,
        pityTC: Math.max(0, FORTUNE.pityTC - st.pityTC),
        zenUsed: st.zenUsed,
        zenLeft: Math.max(0, ZEN.capDay - st.zenUsed),
        donateMeritLeft: Math.max(0, DONATE.meritCapDay - st.donateMeritToday),
        secrets: secretsObj,
      },
      fund: { ...this.cachedFund, done: [...this.cachedFund.done], top: [...this.cachedFund.top] },
      feed: this.cachedFeed,
      stageGifts,
    };
  }

  getLocalSnapshot() {
    const st = this.loadMe();
    return this.buildStatePayload(st, [], serverNow());
  }

  async getState(first = false, syncMe = false): Promise<any> {
    if (!this.isLoggedIn()) throw new Error(T.errNeedLogin());
    const id = this.getIdentity();
    const localBefore = this.loadMe();
    const pollOnly = !first && !syncMe;
    const nowLocal = Date.now();
    const shouldPingPresence =
      this.inTempleRoom &&
      (first || !this.lastPresencePingAt || nowLocal - this.lastPresencePingAt >= 75_000);
    const localTier = TemplePolicy.tierFor(localBefore.total, this.isWeekTop(localBefore, id.key)).id;

    const res = await templeStateApi({
      name: id.name,
      sex: id.sex,
      level: id.level,
      first,
      active: this.inTempleRoom,
      pollOnly,
      pingPresence: shouldPingPresence,
      tier: localTier,
      total: localBefore.total,
      zen: localBefore.zenStartedAt > 0 ? 1 : 0,
      claimedStages: localBefore.claimedStages,
    });

    if (!res.ok) {
      if (first) throw this.mapWorkerError(res, 'state');
      return this.getLocalSnapshot();
    }

    if (shouldPingPresence) {
      this.lastPresencePingAt = nowLocal;
    }

    const now = typeof res.serverTime === 'number' && res.serverTime > 1_700_000_000_000 ? res.serverTime : serverNow();
    const st = res.profile ? this.applyServerProfile(res.profile, now) : this.loadMe();

    if (res.fund) {
      const normFund = this.normalizeFundSummary(res.fund);
      const localMine = Math.max(0, Math.round(Number(st.stageMine?.[String(normFund.stage)]) || 0));
      const sameStage = normFund.stage === this.cachedFund.stage;
      normFund.mine = Math.max(normFund.mine, localMine, sameStage ? this.cachedFund.mine : 0);
      this.cachedFund = normFund;
    }
    if (Array.isArray(res.presence)) {
      this.cachedPresence = res.presence;
    }
    if (typeof res.present === 'number') {
      this.cachedPresent = Math.max(1, Math.floor(res.present));
    }
    if (res.abbot !== undefined) {
      this.cachedAbbot = res.abbot || null;
    }
    if (Array.isArray(res.feed)) {
      this.cachedFeed = res.feed;
    }

    const stageGifts = Array.isArray(res.stageGifts) ? res.stageGifts : [];
    if (stageGifts.length > 0) {
      let totalStageMoney = 0;
      for (const row of stageGifts) {
        const gifts = Array.isArray(row?.gifts) ? (row.gifts as TempleGift[]) : [];
        for (const g of gifts) {
          const cnt = Math.max(0, Math.round(g.count || 0));
          if (!cnt) continue;
          if (g.item === 'money') totalStageMoney += cnt;
          else if (g.item === 'rep') totalStageMoney += cnt * 50_000;
        }
      }
      if (totalStageMoney > 0) {
        grantTrustedTempleRewards({ money: totalStageMoney });
      }
      if (Array.isArray(res.lixiBag)) {
        this.syncServerLixiBag(res.lixiBag);
      } else {
        for (const row of stageGifts) {
          const lixiOnly = (Array.isArray(row?.gifts) ? row.gifts : []).filter(
            (g: TempleGift) => g.item === 'lixi_red' || g.item === 'lixi_gold' || g.item === 'lixi_jade',
          );
          if (lixiOnly.length > 0) {
            this.applyGifts(lixiOnly, 0, stageName(row.name || ''));
          }
        }
      }
    }

    return {
      enabled: res.enabled !== false,
      serverTime: now,
      present: this.cachedPresent,
      presence: this.cachedPresence,
      abbot: this.cachedAbbot,
      secrets: res.secrets || {
        bits: st.secrets.bits,
        claimed: st.secrets.claimed,
        all: st.secrets.bits === (1 << SECRETS.length) - 1,
      },
      me: res.me || this.buildStatePayload(st, [], now).me,
      fund: { ...this.cachedFund, done: [...this.cachedFund.done], top: [...this.cachedFund.top] },
      feed: this.cachedFeed,
      stageGifts,
    };
  }

  async handleAction(actId: string) {
    if (!this.isLoggedIn()) throw new Error(T.errNeedLogin());
    const act = TemplePolicy.actOf(actId);
    if (!act) throw new Error(T.errInvalidAct());

    const st = this.loadMe();
    const now = serverNow();
    const key = 'act:' + act.id;
    const prev = st.offers[key] || { used: 0, readyAt: 0 };
    if (prev.used >= act.perDay) {
      const err: any = new Error(T.errActMaxed());
      err.code = 'TEMPLE_MAXED';
      err.used = prev.used;
      throw err;
    }
    if (prev.readyAt > now) {
      const err: any = new Error(T.errActCd());
      err.code = 'TEMPLE_COOLDOWN';
      err.readyAt = prev.readyAt;
      err.used = prev.used;
      throw err;
    }

    const id = this.getIdentity();
    const res = await templeActApi({ name: id.name, sex: id.sex, level: id.level, act: act.id });
    if (res.profile) this.applyServerProfile(res.profile);
    if (!res.ok) throw this.mapWorkerError(res, 'act');

    const latest = this.loadMe();
    return {
      used: typeof res.used === 'number' ? res.used : latest.offers[key]?.used || prev.used + 1,
      readyAt: typeof res.readyAt === 'number' ? res.readyAt : latest.offers[key]?.readyAt || now + act.cd,
      merit: typeof res.merit === 'number' ? res.merit : act.merit,
      total: typeof res.total === 'number' ? res.total : latest.total,
      today: typeof res.today === 'number' ? res.today : latest.today,
      week: typeof res.week === 'number' ? res.week : latest.week,
      tier: res.tier || TemplePolicy.tierFor(latest.total, this.isWeekTop(latest)).id,
      fortuneTurns:
        typeof res.fortuneTurns === 'number'
          ? res.fortuneTurns
          : TemplePolicy.fortuneTurns(latest.today, latest.fortuneUsed),
    };
  }

  async handleOffer(offeringId: string) {
    if (!this.isLoggedIn()) throw new Error(T.errNeedLogin());
    const offer = TemplePolicy.offering(offeringId);
    if (!offer) throw new Error(T.errInvalidOffer());
    const id = this.getIdentity();
    if (id.level < offer.lv) throw new Error(T.errOfferLv(offer.lv));

    const st = this.loadMe();
    const now = serverNow();
    const prev = st.offers[offer.id] || { used: 0, readyAt: 0 };
    if (prev.used >= offer.perDay) {
      const err: any = new Error(T.errOfferMaxed());
      err.code = 'TEMPLE_MAXED';
      err.used = prev.used;
      throw err;
    }
    if (prev.readyAt > now) {
      const err: any = new Error(T.errOfferCd());
      err.code = 'TEMPLE_COOLDOWN';
      err.readyAt = prev.readyAt;
      err.used = prev.used;
      throw err;
    }

    let spent = false;
    if (offer.price > 0) {
      if (id.money < offer.price) throw new Error(T.errNotEnoughMoney());
      const ok = this.getBridge()?.spendMoney(offer.price);
      if (!ok) throw new Error(T.errSpendFailed());
      spent = true;
    }

    let res: Awaited<ReturnType<typeof templeOfferApi>>;
    try {
      res = await templeOfferApi({ name: id.name, sex: id.sex, level: id.level, offering: offer.id });
    } catch (e) {
      if (spent) grantTrustedTempleRewards({ money: offer.price });
      throw e;
    }

    if (res.profile) this.applyServerProfile(res.profile);
    if (!res.ok) {
      if (spent) grantTrustedTempleRewards({ money: offer.price });
      throw this.mapWorkerError(res, 'offer', offer.lv);
    }

    if (res.loc) {
      if (res.loc.kind === 'money' && res.loc.amount > 0) {
        this.applyGifts([{ item: 'money', count: res.loc.amount }], 0, T.locBag());
      } else if (res.loc.kind === 'gift' && Array.isArray(res.loc.gifts)) {
        this.applyGifts(res.loc.gifts, 0, T.locBag(), res.lixiBag);
      }
    }

    const latest = this.loadMe();
    return {
      crit: typeof res.crit === 'number' ? res.crit : 1,
      merit: typeof res.merit === 'number' ? res.merit : offer.merit,
      loc: res.loc || null,
      used: typeof res.used === 'number' ? res.used : latest.offers[offer.id]?.used || prev.used + 1,
      readyAt: typeof res.readyAt === 'number' ? res.readyAt : latest.offers[offer.id]?.readyAt || now + offer.cd,
      total: typeof res.total === 'number' ? res.total : latest.total,
      today: typeof res.today === 'number' ? res.today : latest.today,
      week: typeof res.week === 'number' ? res.week : latest.week,
      tier: res.tier || TemplePolicy.tierFor(latest.total, this.isWeekTop(latest)).id,
      fortuneTurns:
        typeof res.fortuneTurns === 'number'
          ? res.fortuneTurns
          : TemplePolicy.fortuneTurns(latest.today, latest.fortuneUsed),
    };
  }

  async handleFortune() {
    if (!this.isLoggedIn()) throw new Error(T.errNeedLogin());
    const st = this.loadMe();
    const turns = TemplePolicy.fortuneTurns(st.today, st.fortuneUsed);
    if (turns <= 0 && st.tamtinh < FORTUNE.cardsPerTurn) {
      throw new Error(T.errNoFortuneTurn());
    }

    const id = this.getIdentity();
    const res = await templeFortuneApi({ name: id.name, sex: id.sex, level: id.level });
    if (res.profile) this.applyServerProfile(res.profile);
    if (!res.ok) throw this.mapWorkerError(res, 'fortune');

    const fid = String(res.fortune || 'ba');
    const fName = fortuneName(fid, res.name || '');
    const gain = Math.max(0, Math.round(Number(res.gain) || 0));
    const gifts = Array.isArray(res.gifts) ? (res.gifts as TempleGift[]) : [];
    this.applyGifts(gifts, gain, T.fortuneSource(fName), res.lixiBag);

    const latest = this.loadMe();
    return {
      fortune: fid,
      name: fName,
      no: typeof res.no === 'number' ? res.no : 1 + Math.floor(Math.random() * 100),
      gain,
      gifts,
      fortuneTurns:
        typeof res.fortuneTurns === 'number'
          ? res.fortuneTurns
          : TemplePolicy.fortuneTurns(latest.today, latest.fortuneUsed),
      tamtinh: typeof res.tamtinh === 'number' ? res.tamtinh : latest.tamtinh,
      pityTC: typeof res.pityTC === 'number' ? res.pityTC : Math.max(0, FORTUNE.pityTC - latest.pityTC),
    };
  }

  async handleDonate(amount: number) {
    if (!this.isLoggedIn()) throw new Error(T.errNeedLogin());
    const id = this.getIdentity();
    if (id.level < DONATE.personLevel) throw new Error(T.errDonateLv(DONATE.personLevel));
    if (amount < DONATE.min || amount > DONATE.max) throw new Error(T.errDonateInvalid());
    if (id.money < amount) throw new Error(T.errNotEnoughMoney());

    const curStageIdx = this.cachedFund.stage;
    const stageDef = STAGES[curStageIdx];
    if (!stageDef) throw new Error(T.errAllStagesDone());

    const ok = this.getBridge()?.spendMoney(amount);
    if (!ok) throw new Error(T.errSpendFailed());

    let res: Awaited<ReturnType<typeof templeDonateApi>>;
    try {
      res = await templeDonateApi({ name: id.name, sex: id.sex, level: id.level, amount });
    } catch (e) {
      grantTrustedTempleRewards({ money: amount });
      throw e;
    }

    if (res.fund) this.cachedFund = this.normalizeFundSummary(res.fund);
    if (res.profile) this.applyServerProfile(res.profile);

    if (!res.ok) {
      grantTrustedTempleRewards({ money: amount });
      throw this.mapWorkerError(res, 'donate');
    }

    const latest = this.loadMe();
    return {
      merit: typeof res.merit === 'number' ? res.merit : 0,
      capped: !!res.capped,
      done: !!res.done,
      stageIdx: typeof res.stageIdx === 'number' ? res.stageIdx : curStageIdx,
      total: typeof res.total === 'number' ? res.total : latest.total,
      today: typeof res.today === 'number' ? res.today : latest.today,
      week: typeof res.week === 'number' ? res.week : latest.week,
      tier: res.tier || TemplePolicy.tierFor(latest.total, this.isWeekTop(latest)).id,
      fortuneTurns:
        typeof res.fortuneTurns === 'number'
          ? res.fortuneTurns
          : TemplePolicy.fortuneTurns(latest.today, latest.fortuneUsed),
      donateMeritLeft:
        typeof res.donateMeritLeft === 'number'
          ? res.donateMeritLeft
          : Math.max(0, DONATE.meritCapDay - latest.donateMeritToday),
    };
  }

  async handleZen(action: 'start' | 'stop' | 'tick') {
    if (!this.isLoggedIn()) throw new Error(T.errNeedLogin());
    const id = this.getIdentity();
    const res = await templeZenApi({ name: id.name, sex: id.sex, level: id.level, action });
    if (res.profile) this.applyServerProfile(res.profile);
    if (!res.ok) throw this.mapWorkerError(res, 'zen');

    if (action === 'start') {
      return { started: true };
    }
    const latest = this.loadMe();
    return {
      merit: typeof res.merit === 'number' ? res.merit : 0,
      minutes: typeof res.minutes === 'number' ? res.minutes : 0,
      total: typeof res.total === 'number' ? res.total : latest.total,
      week: typeof res.week === 'number' ? res.week : latest.week,
      today: typeof res.today === 'number' ? res.today : latest.today,
      zenUsed: typeof res.zenUsed === 'number' ? res.zenUsed : latest.zenUsed,
      zenLeft: typeof res.zenLeft === 'number' ? res.zenLeft : Math.max(0, ZEN.capDay - latest.zenUsed),
      fortuneTurns:
        typeof res.fortuneTurns === 'number'
          ? res.fortuneTurns
          : TemplePolicy.fortuneTurns(latest.today, latest.fortuneUsed),
      tier: res.tier || TemplePolicy.tierFor(latest.total, this.isWeekTop(latest)).id,
    };
  }

  async handleSecret(secretId: string) {
    if (!this.isLoggedIn()) throw new Error(T.errNeedLogin());
    const idx = SECRETS.indexOf(secretId);
    if (idx < 0) throw new Error(T.errSecretInvalid());

    const id = this.getIdentity();
    const res = await templeSecretApi({ name: id.name, sex: id.sex, level: id.level, id: secretId });
    if (res.profile) this.applyServerProfile(res.profile);
    if (!res.ok) throw this.mapWorkerError(res, 'secret');

    const latest = this.loadMe();
    return {
      secrets: res.secrets || {
        bits: latest.secrets.bits,
        claimed: latest.secrets.claimed,
        all: latest.secrets.bits === (1 << SECRETS.length) - 1,
      },
    };
  }

  async handleClaimSecretReward() {
    if (!this.isLoggedIn()) throw new Error(T.errNeedLogin());
    if (this.claimingSecret) throw new Error(T.errSecretBusy());
    const st0 = this.loadMe();
    const allBits = (1 << SECRETS.length) - 1;
    if (st0.secrets.bits !== allBits) throw new Error(T.errSecretNeedAll());
    if (st0.secrets.claimed) {
      const err: any = new Error(T.errSecretClaimed());
      err.code = 'ALREADY_CLAIMED';
      throw err;
    }

    this.claimingSecret = true;
    try {
      const id = this.getIdentity();
      const res = await templeClaimSecretApi({ name: id.name, sex: id.sex, level: id.level });
      if (res.profile) this.applyServerProfile(res.profile);
      if (!res.ok) throw this.mapWorkerError(res, 'secret_claim');

      const gifts = Array.isArray(res.gifts) ? (res.gifts as TempleGift[]) : SECRET_REWARD.gifts;
      this.applyGifts(gifts, 0, T.secretTitle(), res.lixiBag);

      return {
        secrets: res.secrets || {
          bits: allBits,
          claimed: 1,
          all: true,
        },
      };
    } finally {
      this.claimingSecret = false;
    }
  }

  async handleBoard(type: 'week' | 'total') {
    if (!this.isLoggedIn()) throw new Error(T.errNeedLogin());
    const res = await templeBoardApi(type);
    if (!res.ok) throw this.mapWorkerError(res, 'board');
    const st = this.loadMe();
    const myScore = type === 'week' ? st.week : st.total;
    return {
      type,
      rows: Array.isArray(res.rows) ? res.rows : [],
      me: res.me || { rank: 0, score: myScore },
    };
  }
}

const templeBackend = new TempleBackend();

/* ---------- Bộ điều khiển giao diện & vòng lặp Chùa Tâm An ---------- */
(function initTempleController() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.NetcoTemple) return;

  const C = TemplePolicy;
  let F: any, e1: any, f1: any, i1: any, s1: any;
  let $: HTMLDivElement | null = null;
  let n1 = false;
  let I = 0;
  let _: any = null;
  let O: any = 0;
  let q: any = 0;
  let R = false;
  let J = 0;
  let hubBtn: HTMLButtonElement | null = null;
  let hubRaf = 0;

  const y = (sel: string): any => $?.querySelector(sel);
  const K = (sel: string): any[] => ($ ? [...$.querySelectorAll(sel)] : []);
  const B = (s: any) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]);
  const H = (n: number) => fmtTempleNum(n);
  const v = (a: number, b: number) => a + Math.random() * (b - a);
  const D = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const A = (p: number) => Math.random() < p;
  const m = (ms: number) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600);
    const min = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return (h ? h + ':' + String(min).padStart(2, '0') : min) + ':' + String(sec).padStart(2, '0');
  };
  const x = (n: number) => fmtTempleMoney(n);
  const w = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bridge = () => window.__TTC_TEMPLE_BRIDGE;
  const shopLevel = () => bridge()?.getInfo()?.level || 1;
  const isLoggedIn = () => !!(ttcCloud?.user?.uid);
  const isUnlocked = () => isLoggedIn() && shopLevel() >= C.OPEN_LEVEL;
  const shopMoney = () => bridge()?.getInfo()?.money || 0;
  const shopName = () => bridge()?.getInfo()?.shopName || T.defaultOwner();
  const shopOwnerSex = (): 'm' | 'f' => (bridge()?.getInfo()?.owner === 'chi' ? 'f' : 'm');

  async function apiCall(endpoint: string, body?: any) {
    if (endpoint === 'temple') return templeBackend.getState(!!body?.first, !!body?.syncMe);
    if (endpoint === 'temple/act') return templeBackend.handleAction(body.act);
    if (endpoint === 'temple/offer') return templeBackend.handleOffer(body.offering);
    if (endpoint === 'temple/fortune') return templeBackend.handleFortune();
    if (endpoint === 'temple/donate') return templeBackend.handleDonate(body.amount);
    if (endpoint === 'temple/zen') return templeBackend.handleZen(body.action);
    if (endpoint === 'temple/secret') return templeBackend.handleSecret(body.id);
    if (endpoint === 'temple/secrets/claim') return templeBackend.handleClaimSecretReward();
    if (endpoint.startsWith('temple/board')) {
      const t = endpoint.includes('total') ? 'total' : 'week';
      return templeBackend.handleBoard(t);
    }
    throw new Error(T.errUnknown());
  }

  let templeSessionId = 0;
  let refreshSeq = 0;
  let appliedRefreshSeq = 0;
  let lastMeritDay = '';
  let lastMeritWeek = '';

  function applyMeritSnapshotToUi(res: any, meritDelta = 0) {
    if (!_?.me) return;
    const now = serverNow();
    const curDay = dayKeyVN(now);
    const curWeek = weekKeyVN(now);
    const sameDay = !lastMeritDay || lastMeritDay === curDay;
    const sameWeek = !lastMeritWeek || lastMeritWeek === curWeek;
    lastMeritDay = curDay;
    lastMeritWeek = curWeek;

    if (typeof res?.total === 'number') {
      _.me.total = Math.max(Number(_.me.total || 0), res.total);
    } else if (meritDelta > 0) {
      _.me.total = Number(_.me.total || 0) + meritDelta;
    }

    if (typeof res?.today === 'number') {
      _.me.today = sameDay ? Math.max(Number(_.me.today || 0), res.today) : res.today;
    } else if (meritDelta > 0) {
      _.me.today = (sameDay ? Number(_.me.today || 0) : 0) + meritDelta;
    }

    if (typeof res?.week === 'number') {
      _.me.week = sameWeek ? Math.max(Number(_.me.week || 0), res.week) : res.week;
    } else if (meritDelta > 0) {
      _.me.week = (sameWeek ? Number(_.me.week || 0) : 0) + meritDelta;
    }

    if (typeof res?.zenUsed === 'number') {
      _.me.zenUsed = sameDay ? Math.max(Number(_.me.zenUsed || 0), res.zenUsed) : res.zenUsed;
    }
    if (typeof res?.zenLeft === 'number') {
      _.me.zenLeft = sameDay
        ? Math.min(Number(_.me.zenLeft ?? res.zenLeft), Math.max(0, res.zenLeft))
        : Math.max(0, res.zenLeft);
    }
    if (typeof res?.fortuneTurns === 'number') {
      _.me.fortuneTurns = Math.max(0, res.fortuneTurns);
    }
    if (typeof res?.donateMeritLeft === 'number') {
      _.me.donateMeritLeft = sameDay
        ? Math.min(Number(_.me.donateMeritLeft ?? res.donateMeritLeft), Math.max(0, res.donateMeritLeft))
        : Math.max(0, res.donateMeritLeft);
    }
    const isAbbotNow = res?.tier === 'trutri' || !!(_.abbot && _.me.tier === 'trutri');
    _.me.tier = C.tierFor(_.me.total, isAbbotNow).id;
  }

  async function refreshState(first = false, syncMe = false) {
    const sessionId = templeSessionId;
    const reqSeq = ++refreshSeq;
    try {
      const data = await apiCall('temple', { first, syncMe });
      if (!n1 || sessionId !== templeSessionId) return;
      if (!data || data.enabled === false) {
        if (first) {
          wt(T.errClosed(), 'bad');
          st();
        }
        return;
      }
      if (reqSeq < appliedRefreshSeq) {
        if (data.stageGifts?.length) Gt(data.stageGifts);
        if (first) Ue();
        return;
      }
      appliedRefreshSeq = reqSeq;

      const hadServerSync = !first && _ && !_.localOnly;
      const prevZenUsed = _?.me?.zenUsed ?? data.me?.zenUsed ?? 0;
      const prevTotal = _?.me?.total ?? data.me?.total ?? 0;
      const now = serverNow();
      const curDayKey = dayKeyVN(now);
      const curWeekKey = weekKeyVN(now);
      const sameDay = !!lastMeritDay && lastMeritDay === curDayKey;
      const sameWeek = !!lastMeritWeek && lastMeritWeek === curWeekKey;

      if (_?.me?.offers && data?.me?.offers && lastOffersDay === curDayKey) {
        for (const [k, prevVal] of Object.entries(_.me.offers as Record<string, { used: number; readyAt: number }>)) {
          if (!prevVal) continue;
          const nextVal = data.me.offers[k];
          if (!nextVal) {
            if (prevVal.readyAt > now || prevVal.used > 0) data.me.offers[k] = { ...prevVal };
          } else {
            data.me.offers[k] = {
              used: Math.max(Number(nextVal.used || 0), Number(prevVal.used || 0)),
              readyAt: Math.max(Number(nextVal.readyAt || 0), Number(prevVal.readyAt || 0)),
            };
          }
        }
      }

      if (_?.me && data?.me) {
        const rawTotal = Number(data.me.total || 0);
        const rawToday = Number(data.me.today || 0);
        data.me.total = Math.max(rawTotal, Number(_.me.total || 0));
        if (sameWeek) {
          data.me.week = Math.max(Number(data.me.week || 0), Number(_.me.week || 0));
        }
        if (sameDay) {
          data.me.today = Math.max(rawToday, Number(_.me.today || 0));
          data.me.zenUsed = Math.max(Number(data.me.zenUsed || 0), Number(_.me.zenUsed || 0));
          data.me.zenLeft = Math.min(Number(data.me.zenLeft ?? C.ZEN.capDay), Number(_.me.zenLeft ?? C.ZEN.capDay));
          data.me.donateMeritLeft = Math.min(
            Number(data.me.donateMeritLeft ?? C.DONATE.meritCapDay),
            Number(_.me.donateMeritLeft ?? C.DONATE.meritCapDay),
          );
          if (data.me.today > rawToday) {
            data.me.fortuneTurns = Math.max(Number(data.me.fortuneTurns || 0), Number(_.me.fortuneTurns || 0));
          }
        }
        if (data.me.total > rawTotal) {
          data.me.tier = C.tierFor(data.me.total, data.me.tier === 'trutri').id;
        }
      }

      lastOffersDay = curDayKey;
      lastMeritDay = curDayKey;
      lastMeritWeek = curWeekKey;
      _ = data;
      if (Et && q1() && data.me && data.me.zenUsed > prevZenUsed && g1) {
        const gained = Math.max(1, data.me.total - prevTotal);
        y1(g1.x, g1.y - 18, T.meritFloat(gained), '#ffd977');
        vt = performance.now();
      }
      xe();
      if (data.stageGifts?.length) Gt(data.stageGifts);
      Me(hadServerSync ? data.feed.filter((row: any) => row.id > J) : data.feed, first || !hadServerSync, data.presence || []);
      J = Math.max(J, ...data.feed.map((row: any) => row.id || 0), 0);
      lt();
      hn();
      Rn();
      if (first) Ue();
    } catch (err: any) {
      if (first && n1 && sessionId === templeSessionId) {
        wt(err?.message || T.errCannotEnter(), 'bad');
        st();
      }
    }
  }

  /* ---------- Hệ thống âm thanh Chùa Tâm An (AudioContext + /assets/temple-audio/*.m4a) ---------- */
  let S: AudioContext | null = null;
  let E1: GainNode | null = null;
  let U: GainNode | null = null;
  let r1 = 0;
  let l1 = true;
  let c1 = true;
  let hideOtherNames = false;
  let hidePrayers = false;
  let hideNpcLines = false;
  let viewMenuOpen = false;
  try {
    l1 = localStorage.getItem('ttc-temple-music') !== '0';
    c1 = localStorage.getItem('ttc-temple-sound') !== '0';
    hideOtherNames = localStorage.getItem('ttc-temple-hide-names') === '1';
    hidePrayers = localStorage.getItem('ttc-temple-hide-prayers') === '1';
    hideNpcLines = localStorage.getItem('ttc-temple-hide-npc') === '1';
  } catch {}
  const a1 = '/assets/temple-audio/';
  const u1 = {
    bgm: 'bgm-tinh-tam',
    zen: 'bgm-thien',
    bigBell: 'sfx-dai-hong-chung',
    smallBell: 'sfx-chuong-nho',
    bowl: 'sfx-chuong-xoay',
    mo: 'sfx-mo',
    mo2: 'sfx-mo2',
    mo3: 'sfx-mo3',
  };
  const P: Record<string, AudioBuffer> = {};
  const isGameSoundOn = () => bridge()?.getInfo()?.sound !== false;

  function initAudio() {
    if (!S) {
      try {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        S = new AC();
      } catch {
        S = null;
        return;
      }
      E1 = S.createGain();
      E1.connect(S.destination);
      U = S.createGain();
      U.connect(S.destination);
      syncAudioGains();
      for (const [key, fname] of Object.entries(u1)) {
        fetch(a1 + fname + '.m4a')
          .then((res) => res.arrayBuffer())
          .then((buf) => S!.decodeAudioData(buf))
          .then((decoded) => {
            P[key] = decoded;
            if (key === 'bgm' || key === 'zen') h.update();
          })
          .catch(() => {});
      }
    }
    if (S.state === 'suspended') S.resume().catch(() => {});
  }

  function syncAudioGains() {
    if (!S || !E1 || !U) return;
    E1.gain.setTargetAtTime(n1 && isGameSoundOn() && c1 ? 0.9 : 0, S.currentTime, 0.1);
    U.gain.setTargetAtTime(n1 && isGameSoundOn() && l1 ? 0.55 : 0, S.currentTime, 0.3);
  }

  function tone(freq: number, startTime: number, dur: number, vol: number, type: OscillatorType = 'sine', mul = 0) {
    if (!S || !E1) return;
    const osc = S.createOscillator();
    const gain = S.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (mul) osc.frequency.exponentialRampToValueAtTime(freq * mul, startTime + dur);
    gain.gain.setValueAtTime(1e-4, startTime);
    gain.gain.exponentialRampToValueAtTime(vol, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(1e-4, startTime + dur);
    osc.connect(gain).connect(E1);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.05);
  }

  let activeBuffers = 0;
  function playBuf(key: string, vol = 1, delay = 0) {
    if (!S || !E1 || !P[key]) return false;
    if (activeBuffers >= 12) return true;
    const src = S.createBufferSource();
    const gain = S.createGain();
    src.buffer = P[key];
    gain.gain.value = vol;
    src.connect(gain).connect(E1);
    activeBuffers++;
    src.onended = () => {
      activeBuffers = Math.max(0, activeBuffers - 1);
    };
    src.start(S.currentTime + delay);
    return true;
  }

  const gateMap: Record<string, number> = {};
  const gate = (key: string, cdMs: number) => {
    const t = performance.now();
    if ((gateMap[key] || 0) > t) return false;
    gateMap[key] = t + cdMs;
    return true;
  };

  const sfx = {
    bell(vol = 1, other = false) {
      if (!S || !gate(other ? 'bellOther' : 'bell', other ? 8000 : 2500)) return;
      if (other && (gateMap.bell || 0) > performance.now()) return;
      if (!playBuf('bigBell', vol)) {
        [
          [1, 0.22],
          [2, 0.1],
          [2.76, 0.07],
        ].forEach(([f, g]) => tone(147 * f, S!.currentTime, 4.2 / Math.sqrt(f), g * vol));
      }
    },
    smallBell(vol = 0.8) {
      playBuf('smallBell', vol);
    },
    mo(count = 1, other = false) {
      if (!S) return;
      if (other && (gateMap.mo || 0) > performance.now()) return;
      if (!gate(other ? 'moOther' : 'mo', other ? count * 550 + 400 : count * 550)) return;
      const list = ['mo', 'mo2', 'mo3'].filter((k) => P[k]);
      const vol = other ? 0.55 : 0.9;
      for (let i = 0; i < count; i++) {
        if (list.length) playBuf(list[r1++ % list.length], vol, i * 0.55);
        else tone(780, S.currentTime + i * 0.55, 0.08, 0.2, 'sine', 0.9);
      }
    },
    chime() {
      if (!S || !gate('chime', 900)) return;
      if (!playBuf('bowl', 0.9)) {
        [880, 1175, 1568].forEach((f, i) => tone(f, S!.currentTime + i * 0.08, 0.6, 0.08, 'triangle'));
      }
    },
    coin() {
      if (!S || !gate('coin', 150)) return;
      tone(1320, S.currentTime, 0.08, 0.05, 'square');
      tone(1760, S.currentTime + 0.07, 0.14, 0.05, 'square');
    },
    shake() {
      if (!S || !gate('shake', 500)) return;
      for (let i = 0; i < 7; i++) {
        tone(900 + Math.random() * 500, S.currentTime + i * 0.08, 0.04, 0.05, 'triangle');
      }
    },
  };

  const h = (() => {
    let cur: { s: AudioBufferSourceNode; g: GainNode } | null = null;
    let curName = '';
    function playLoop(name: string) {
      if (!S || !U || !P[name]) return;
      const now = S.currentTime;
      const gain = S.createGain();
      const src = S.createBufferSource();
      src.buffer = P[name];
      src.loop = true;
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.exponentialRampToValueAtTime(1, now + 3);
      src.connect(gain).connect(U);
      src.start(now);
      if (cur) {
        const old = cur;
        old.g.gain.setValueAtTime(Math.max(1e-4, old.g.gain.value), now);
        old.g.gain.exponentialRampToValueAtTime(1e-4, now + 3);
        old.s.stop(now + 3.1);
      }
      cur = { s: src, g: gain };
      curName = name;
    }
    return {
      update() {
        if (!n1 || !g1) return;
        const name = q1() ? 'zen' : 'bgm';
        if (name !== curName && P[name]) playLoop(name);
      },
      stop() {
        if (cur) {
          try {
            cur.s.stop();
          } catch {}
        }
        cur = null;
        curName = '';
      },
    };
  })();

  const iconImg = (name: string, size: number) =>
    `<img class="px" data-icon="${name}" width="${size}" height="${size}" alt="">`;

  function syncStaticDomLang() {
    if (!$) return;
    $.setAttribute('aria-label', T.templeName());
    const closeBtn = y('[data-close]');
    if (closeBtn) {
      closeBtn.setAttribute('aria-label', T.backToShopAria());
      const sp = closeBtn.querySelector('span');
      if (sp) sp.textContent = ' ' + T.backToShop();
    }
    const resMoney = y('#tp-hudMoney')?.parentElement;
    if (resMoney) resMoney.title = T.hudMoneyTitle();
    const resMerit = y('#tp-hudMerit')?.parentElement;
    if (resMerit) resMerit.title = T.hudMeritTitle();
    const onlineWrap = y('#tp-hudOnline')?.parentElement;
    if (onlineWrap) {
      onlineWrap.title = T.hudOnlineTitle();
      const sfxSpan = onlineWrap.querySelector('.tp-online-lb');
      if (sfxSpan) sfxSpan.textContent = T.hudOnlineSuffix();
    }
    const soundBtn = y('#tp-soundBtn');
    if (soundBtn) {
      soundBtn.setAttribute('aria-label', T.soundAria());
      soundBtn.title = T.soundTitle();
    }
    const musicBtn = y('#tp-musicBtn');
    if (musicBtn) {
      musicBtn.setAttribute('aria-label', T.musicAria());
      musicBtn.title = T.musicTitle();
    }
    const helpBtn = y('#tp-helpBtn');
    if (helpBtn) {
      helpBtn.setAttribute('aria-label', T.helpAria());
      helpBtn.title = T.helpTitle();
    }
    const sceneCv = y('#tp-scene');
    if (sceneCv) sceneCv.setAttribute('aria-label', T.canvasAria());
    const waitEl = y('[data-wait]');
    if (waitEl) waitEl.textContent = T.enteringTemple();
    const sheetClose = y('#tp-sheetClose');
    if (sheetClose) sheetClose.setAttribute('aria-label', T.closeBtnAria());
    const emotes = y('.emotes');
    if (emotes) emotes.setAttribute('aria-label', T.emotesAria());
    const sitLb = y('.emo[data-emo="sit"] .lb');
    if (sitLb) sitLb.textContent = T.sitLabel();
    const tabMap: Record<string, string> = {
      offer: T.tabOffer(),
      xam: T.tabXam(),
      build: T.tabBuild(),
      tier: T.tabTier(),
      rank: T.tabRank(),
    };
    for (const tabEl of K('.tab')) {
      const key = tabEl.dataset.tab;
      const lbEl = tabEl.querySelector('.tp-tab-lb');
      if (lbEl && tabMap[key]) lbEl.textContent = tabMap[key];
    }
    if (on && Sn[on]) {
      const titleEl = y('#tp-sheetTitle');
      if (titleEl) titleEl.textContent = Sn[on].title();
    }
    if (v1[1]) v1[1].name = T.monkNpc();
    if (v1[0] && (!_ || !_.abbot)) v1[0].name = T.abbotNpc();
    syncHideNamesBtn();
    xe();
    hn();
    Rn();
  }

  function buildDom() {
    $ = document.createElement('div');
    $.id = 'temple-root';
    $.hidden = true;
    $.setAttribute('role', 'dialog');
    $.setAttribute('aria-modal', 'true');
    $.setAttribute('aria-label', T.templeName());
    $.innerHTML =
      '<div class="app">' +
      '  <main class="stage">' +
      '    <header class="hud">' +
      '      <button class="tp-close" data-close aria-label="' +
      B(T.backToShopAria()) +
      '">◀<span> ' +
      B(T.backToShop()) +
      '</span></button>' +
      '      <div class="res" title="' +
      B(T.hudMoneyTitle()) +
      '">' +
      iconImg('coin', 24) +
      '<b id="tp-hudMoney">0</b></div>' +
      '      <div class="res merit" title="' +
      B(T.hudMeritTitle()) +
      '">' +
      iconImg('lotus', 24) +
      '<b id="tp-hudMerit">0</b><small id="tp-hudRank"></small></div>' +
      '      <div class="online" title="' +
      B(T.hudOnlineTitle()) +
      '"><span class="dot"></span><b id="tp-hudOnline">1</b><span class="tp-online-lb">' +
      B(T.hudOnlineSuffix()) +
      '</span></div>' +
      '      <button class="iconbtn" id="tp-soundBtn" aria-pressed="true" aria-label="' +
      B(T.soundAria()) +
      '" title="' +
      B(T.soundTitle()) +
      '">' +
      iconImg('sound', 20) +
      '</button>' +
      '      <button class="iconbtn" id="tp-musicBtn" aria-pressed="true" aria-label="' +
      B(T.musicAria()) +
      '" title="' +
      B(T.musicTitle()) +
      '">' +
      iconImg('music', 20) +
      '</button>' +
      '      <button class="iconbtn tp-help" id="tp-helpBtn" aria-label="' +
      B(T.helpAria()) +
      '" title="' +
      B(T.helpTitle()) +
      '">?</button>' +
      '    </header>' +
      '    <div class="scene-wrap" id="tp-sceneWrap">' +
      '      <div class="scene-scroll" id="tp-sceneScroll"><canvas id="tp-scene" aria-label="' +
      B(T.canvasAria()) +
      '"></canvas></div>' +
      '      <div class="feed" id="tp-feed" aria-live="polite"></div>' +
      '      <button type="button" class="tp-name-toggle" id="tp-hideNamesBtn" aria-expanded="false" aria-pressed="false" title="' +
      B(T.viewBtnTitle()) +
      '"></button>' +
      '      <div class="tp-view-menu" id="tp-viewMenu" role="menu" hidden>' +
      '        <button type="button" class="tp-view-item" role="menuitemcheckbox" data-view-toggle="names" aria-checked="false"><span class="tp-view-lb"></span><i class="tp-view-sw"></i></button>' +
      '        <button type="button" class="tp-view-item" role="menuitemcheckbox" data-view-toggle="prayers" aria-checked="false"><span class="tp-view-lb"></span><i class="tp-view-sw"></i></button>' +
      '        <button type="button" class="tp-view-item" role="menuitemcheckbox" data-view-toggle="npc" aria-checked="false"><span class="tp-view-lb"></span><i class="tp-view-sw"></i></button>' +
      '      </div>' +
      '      <div class="loctimer" id="tp-locTimer"></div>' +
      '      <div class="banner" id="tp-banner" hidden></div>' +
      '      <div class="tp-wait" data-wait>' +
      B(T.enteringTemple()) +
      '</div>' +
      '    </div>' +
      '  </main>' +
      '  <div class="dock">' +
      '    <section class="sheet closed" id="tp-sheet" aria-labelledby="tp-sheetTitle">' +
      '      <div class="sheet-h"><img class="px" id="tp-sheetIcon" width="32" height="32" alt=""><div><h2 id="tp-sheetTitle"></h2><div class="sub" id="tp-sheetSub"></div></div>' +
      '        <button class="x" id="tp-sheetClose" aria-label="' +
      B(T.closeBtnAria()) +
      '">✕</button></div>' +
      '      <div class="sheet-b" id="tp-sheetBody"></div>' +
      '    </section>' +
      '    <div class="emotes" role="toolbar" aria-label="' +
      B(T.emotesAria()) +
      '">' +
      '      <button class="emo" data-emo="hands">' +
      iconImg('hands', 32) +
      '<span class="lb">' +
      B(actShort('hands')) +
      '</span><i class="cdbar"></i></button>' +
      '      <button class="emo" data-emo="bow">' +
      iconImg('mat', 32) +
      '<span class="lb">' +
      B(actShort('bow')) +
      '</span><i class="cdbar"></i></button>' +
      '      <button class="emo" data-emo="sit">' +
      iconImg('cushion', 32) +
      '<span class="lb">' +
      B(T.sitLabel()) +
      '</span></button>' +
      '      <button class="emo" data-emo="bell">' +
      iconImg('bell', 32) +
      '<span class="lb">' +
      B(actShort('bell')) +
      '</span><i class="cdbar"></i></button>' +
      '      <button class="emo" data-emo="mo">' +
      iconImg('mo', 32) +
      '<span class="lb">' +
      B(actShort('mo')) +
      '</span><i class="cdbar"></i></button>' +
      '      <button class="emo" data-emo="pray">' +
      iconImg('scroll', 32) +
      '<span class="lb">' +
      B(actShort('pray')) +
      '</span><i class="cdbar"></i></button>' +
      '    </div>' +
      '    <nav class="tabs" role="tablist">' +
      '      <button class="tab" role="tab" data-tab="offer" aria-selected="false">' +
      iconImg('nhang3', 24) +
      '<span class="tp-tab-lb">' +
      B(T.tabOffer()) +
      '</span></button>' +
      '      <button class="tab" role="tab" data-tab="xam" aria-selected="false">' +
      iconImg('xam', 24) +
      '<span class="tp-tab-lb">' +
      B(T.tabXam()) +
      '</span><span class="badge" id="tp-xamBadge" hidden></span></button>' +
      '      <button class="tab" role="tab" data-tab="build" aria-selected="false">' +
      iconImg('temple', 24) +
      '<span class="tp-tab-lb">' +
      B(T.tabBuild()) +
      '</span></button>' +
      '      <button class="tab" role="tab" data-tab="tier" aria-selected="false">' +
      iconImg('lotus', 24) +
      '<span class="tp-tab-lb">' +
      B(T.tabTier()) +
      '</span></button>' +
      '      <button class="tab" role="tab" data-tab="rank" aria-selected="false">' +
      iconImg('medal', 24) +
      '<span class="tp-tab-lb">' +
      B(T.tabRank()) +
      '</span></button>' +
      '    </nav>' +
      '  </div>' +
      '</div>' +
      '<div class="toasts" id="tp-toasts" aria-live="polite"></div>' +
      '<div id="tp-modalRoot"></div>';

    document.body.appendChild($);
    try {
      const keepNotInert = () => {
        if ($ && $.inert) $.inert = false;
      };
      new MutationObserver(keepNotInert).observe($, { attributes: true, attributeFilter: ['inert'] });
      keepNotInert();
    } catch {}
    f1.hydrate($);
    pe();
  }

  let g: HTMLCanvasElement, k: CanvasRenderingContext2D, N: HTMLElement, t1: CanvasRenderingContext2D;
  const j = 2;
  let Y = 0,
    TH = 0,
    W = 1,
    d1 = 1;

  function G() {
    N = y('#tp-sceneWrap');
    g = y('#tp-scene');
    k = g.getContext('2d')!;
    Y = F.W * j;
    TH = F.H * j;
    t1 = k;
    new ResizeObserver(() => {
      if (n1) m1();
    }).observe(N);
    const onFsChange = () => {
      if (!n1) return;
      m1();
      setTimeout(() => {
        if (n1) m1();
      }, 140);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
  }

  function m1() {
    d1 = window.devicePixelRatio || 1;
    const wPx = N.clientWidth * d1;
    const hPx = N.clientHeight * d1;
    if (!wPx || !hPx) return;
    const isFs = !!(
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement ||
      window.matchMedia?.('(display-mode: fullscreen)').matches ||
      window.matchMedia?.('(display-mode: standalone)').matches
    );
    let scale = Math.min(wPx / Y, hPx / TH);
    const coreScale = Math.min(wPx / (F.CORE * F.T * j), hPx / TH);
    const pan = !isFs && scale < coreScale * 0.8;
    if (pan) scale = coreScale;
    const tall = !isFs && !pan && scale / d1 < 0.4 && wPx / Y > scale * 1.3;
    if (tall) scale = Math.min(wPx / Y, 0.7 * d1);
    const scroller = y('#tp-sceneScroll');
    scroller.classList.toggle('tall', tall);
    scroller.classList.toggle('pan', pan);
    if (scale >= 3) scale = Math.floor(scale);
    W = scale;
    g.width = Math.round(Y * W);
    g.height = Math.round(TH * W);
    g.style.width = g.width / d1 + 'px';
    g.style.height = g.height / d1 + 'px';
    if (pan) scroller.scrollLeft = (g.width / d1 - scroller.clientWidth) / 2;
    else scroller.scrollLeft = 0;
    if (!tall) scroller.scrollTop = 0;
  }

  const OWNER_LOOKS = {
    m: {
      skin: '#e9b98f',
      hair: 'toc.namngan',
      hairDye: { hair: '#2a1d16' },
      top: 'ao.chutiem',
      topDye: { main: '#2f7a3a', sub: '#f7c948' },
      bottom: 'quan.jean',
      bottomDye: { main: '#3b3f5c' },
      hat: 'mu.luoitrai',
      hatDye: { main: '#d9412f', sub: '#ffffff' },
      shoes: 'giay.dep',
      shoesDye: { main: '#7a5230' },
    },
    f: {
      skin: '#f0c7a0',
      hair: 'toc.duoingua',
      hairDye: { hair: '#2a1d16', acc: '#e86a8a' },
      top: 'ao.chutiem',
      topDye: { main: '#e86a8a', sub: '#f7c948' },
      bottom: 'quan.jean',
      bottomDye: { main: '#3b3f5c' },
      hat: '',
      hatDye: null as Record<string, string> | null,
      shoes: 'giay.dep',
      shoesDye: { main: '#7a5230' },
    },
  } as const;

  function ensureOwnerAvatarItem() {
    try {
      const hd = window.NETCO_HD;
      if (!hd || !hd.item || !hd.kit || !hd.byId || hd.byId['ao.chutiem']) return;
      const { sleeves, torso, shade, shadeSleeves } = hd.kit;
      hd.item({
        id: 'ao.chutiem',
        slot: 'top',
        name: 'Áo chủ tiệm',
        dye: { main: '#2f7a3a', sub: '#f7c948' },
        tags: ['chủ tiệm'],
        layers: {
          top(y: any, K: any) {
            const B = K.b;
            const H = K.main;
            const v = K.sub;
            sleeves(y, B, H[2], B.sh + 10, { wide: 1.5 });
            torso(y, B, H[2], B.hip + 1);
            shade(y, B, H, B.sh, B.hip + 1);
            shadeSleeves(y, B, H, B.sh + 10);
            K.both(
              y,
              [
                [B.armT[0] - 1.5, B.sh + 9],
                [B.armT[1] + 2, B.sh + 9],
                [B.armT[1] + 2, B.sh + 10],
                [B.armT[0] - 1.5, B.sh + 10],
              ],
              H[3],
              { clip: true },
            );
            y.stroke(
              [
                [43, B.sh - 0.5],
                ['q', 48, B.sh + 4.5, 53, B.sh - 0.5],
              ],
              H[3],
              1,
            );
            if (K.front) {
              const hemY = K.pose === 'zen' || K.pose === 'bow' ? B.hip + 1.5 : B.hip + 5.5;
              // Dây đeo tạp dề vàng
              K.both(
                y,
                [
                  [40, B.sh],
                  [42.5, B.sh],
                  [42, 87],
                  [39.5, 87],
                ],
                v[3],
              );
              // Yếm ngực tạp dề
              y.fill(
                [
                  [39, 86.5],
                  [57, 86.5],
                  [58, B.waist],
                  [38, B.waist],
                ],
                v[2],
              );
              y.fill(
                [
                  [40, 87.5],
                  [44, 87.5],
                  [44, B.waist - 1],
                  [40, B.waist - 1],
                ],
                v[1],
                { only: (c: any) => c === v[2] },
              );
              // Đai eo + vạt tạp dề
              y.fill(
                [
                  [35.5, B.waist - 1],
                  [60.5, B.waist - 1],
                  [60.5, B.waist + 1.5],
                  [35.5, B.waist + 1.5],
                ],
                v[3],
              );
              y.fill(
                [
                  [36.5, B.waist + 1],
                  [59.5, B.waist + 1],
                  [61, hemY],
                  [35, hemY],
                ],
                v[2],
              );
              y.fill(
                [
                  [53, 86.5],
                  [61.5, 86.5],
                  [61.5, hemY],
                  [53, hemY],
                ],
                v[3],
                { only: (c: any) => c === v[2] },
              );
              // Túi trước tạp dề
              y.fill(
                [
                  [42, B.waist + 3],
                  [54, B.waist + 3],
                  [54, B.waist + 7.5],
                  [42, B.waist + 7.5],
                ],
                v[3],
                { only: (c: any) => c === v[2] || c === v[3] },
              );
              y.fill(
                [
                  [43, B.waist + 4],
                  [53, B.waist + 4],
                  [53, B.waist + 6.5],
                  [43, B.waist + 6.5],
                ],
                v[1],
              );
            } else {
              // Dây cột tạp dề sau lưng
              y.fill(
                [
                  [35.5, B.waist - 1],
                  [60.5, B.waist - 1],
                  [60.5, B.waist + 1.5],
                  [35.5, B.waist + 1.5],
                ],
                v[3],
              );
              K.both(
                y,
                [
                  [48, B.waist],
                  [44, B.waist - 1.5],
                  [43.5, B.waist + 2],
                  [48, B.waist + 1],
                ],
                v[2],
              );
              y.ell(48, B.waist + 0.5, 1.5, 1.5, v[1]);
              K.both(
                y,
                [
                  [47.5, B.waist + 1],
                  [45.5, B.waist + 5.5],
                  [47, B.waist + 6],
                  [48.5, B.waist + 1.5],
                ],
                v[2],
              );
            }
          },
        },
      });
    } catch {}
  }

  const B1 = (str: string) => {
    let h = 7;
    for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return h;
  };
  const L1 = (tierId: string) => s1.tiers.find((t: any) => t.id === tierId) || s1.tiers[0];
  const P1 = (tierObj: any, sex: string) => cultivationTierName(tierObj?.id || 'khach', sex);

  function buildOwnerStyle(sex: string) {
    const k = sex === 'f' ? 'f' : 'm';
    const def = OWNER_LOOKS[k];
    return {
      sex: k,
      skin: def.skin,
      hair: def.hair,
      hairDye: { ...def.hairDye },
      top: def.top,
      topDye: { ...def.topDye },
      bottom: def.bottom,
      bottomDye: { ...def.bottomDye },
      hat: def.hat,
      hatDye: def.hatDye ? { ...def.hatDye } : null,
      shoes: def.shoes,
      shoesDye: { ...def.shoesDye },
      face: null,
    };
  }

  function Q1(sex: string, tierId: string, st: any) {
    const av: any = { sex, skin: st.skin, wear: {}, dye: {} };
    const setObj = s1.sets.find((s: any) => s.tier === tierId && s.sex === sex);
    if (!setObj) {
      av.wear.hair = st.hair;
      const hasOwnerTop = !!(st.top && window.NETCO_HD?.byId?.[st.top]);
      if (hasOwnerTop) {
        av.wear.top = st.top;
        if (st.topDye) av.dye[st.top] = { ...st.topDye };
      } else {
        av.dye[sex + '.top.tee'] = { main: st.topDye?.main || '#2f7a3a', sub: st.topDye?.main || '#2f7a3a' };
      }
      const bottomId = st.bottom && window.NETCO_HD?.byId?.[st.bottom] ? st.bottom : sex + '.bottom.shorts';
      av.wear.bottom = bottomId;
      if (st.bottomDye) av.dye[bottomId] = { ...st.bottomDye };
      if (st.shoes && window.NETCO_HD?.byId?.[st.shoes]) {
        av.wear.shoes = st.shoes;
        if (st.shoesDye) av.dye[st.shoes] = { ...st.shoesDye };
      }
      if (st.hat && window.NETCO_HD?.byId?.[st.hat]) {
        av.wear.hat = st.hat;
        if (st.hatDye) av.dye[st.hat] = { ...st.hatDye };
      }
    } else {
      for (const itemId of setObj.items) {
        av.wear[i1.items[itemId].slot] = itemId;
      }
      if (!setObj.bald) av.wear.hair = st.hair;
    }
    if (st.hairDye && av.wear.hair) av.dye[av.wear.hair] = { ...st.hairDye };
    if (st.face) {
      for (const k of ['eyes', 'iris', 'mouth', 'blush']) {
        if (st.face[k] !== undefined) av[k] = st.face[k];
      }
    }
    return av;
  }

  function o1(name: string, forcedSex?: string) {
    const hash = B1(name);
    const sex = forcedSex === 'f' ? 'f' : forcedSex === 'm' ? 'm' : hash % 2 ? 'm' : 'f';
    return buildOwnerStyle(sex);
  }

  function x1() {
    return buildOwnerStyle(shopOwnerSex());
  }

  function X(actor: any) {
    actor.av = Q1(actor.st.sex, actor.tier, actor.st);
    i1.ready(actor.av, 'cafe').catch(() => {});
  }

  let h1: any[] = [];
  let g1: any = null;
  let v1: any[] = [];
  const H1: Record<string, string> = { offer: 'front', bow: 'mat', sit: 'cushion', bell: 'bell', mo: 'drum', box: 'box' };

  function O1() {
    h1 = e1.actors;
    h1.length = 0;
    e1.taken.clear();
    e1.buildGrid(De());
    v1 = [
      e1.spawn({
        name: T.abbotNpc(),
        look: e1.monkLook('#c9792a'),
        at: F.LAYOUT.monks[0],
        isMonk: true,
        dir: 'down',
        pose: 'monk',
        tier: 'trutri',
        st: o1('Sư trụ trì', 'm'),
      }),
      e1.spawn({
        name: T.monkNpc(),
        look: e1.monkLook('#8a5a2b'),
        at: F.LAYOUT.monks[1],
        isMonk: true,
        dir: 'down',
        pose: 'monk',
        tier: 'su',
        st: o1('Sư Minh Tịnh', 'm'),
      }),
    ];
    v1.forEach(X);
    g1 = e1.spawn({
      name: shopName(),
      look: e1.makeLook(shopOwnerSex(), true),
      isPlayer: true,
      speed: 1.7,
      st: x1(),
      tier: 'khach',
    });
    X(g1);
    R1({ k: 'walk', to: [4 + F.OFF, 15] });

    for (let i = 0; i < 5; i++) {
      const spType = i < 4 ? 'cushion' : 'mat';
      const spots: any[] = e1.SPOTS[spType].map((sp: any, idx: number) => ({ ...sp, id: spType + idx })).filter((sp: any) => !e1.taken.has(sp.id));
      if (!spots.length) continue;
      const spot: any = D(spots);
      const npc = fe({
        at: spot.p,
        plan: [{ k: spType === 'cushion' ? 'sit' : 'bow', dur: v(20, 90) * 1000, here: true }, { k: 'leave' }],
      });
      e1.taken.set(spot.id, npc.id);
      npc.spotId = spot.id;
      npc.spot = spot;
      npc.dir = spot.dir;
      npc.pose = spot.pose;
    }
  }

  let j1 = 0;
  function fe(opts: any = {}) {
    const idx = j1++ % 6;
    const st = o1('vãng lai ' + idx);
    const actor = e1.spawn({
      name: '',
      look: e1.makeLook(st.sex, true),
      anon: true,
      st,
      tier: idx % 2 ? 'phattu' : 'khach',
      ...opts,
    });
    actor.plan = opts.plan || [{ k: A(0.5) ? 'bow' : 'sit', dur: v(20, 70) * 1000 }, { k: 'leave' }];
    X(actor);
    return actor;
  }

  const TIER_ORDER = ['khach', 'phattu', 'tieu', 'su', 'daisu', 'trutri'];
  function resolveActorTier(curTier: string, nextTier: string | undefined, authoritative = false) {
    if (!nextTier || !TIER_ORDER.includes(nextTier)) return curTier || 'khach';
    if (authoritative) return nextTier;
    const curIdx = TIER_ORDER.indexOf(curTier || 'khach');
    const nextIdx = TIER_ORDER.indexOf(nextTier);
    return nextIdx >= curIdx ? nextTier : curTier;
  }

  const Fe = new Map<string, any>();
  const isDistinctAccountKey = (k?: string) => !!(k && (k.startsWith('u_') || k.startsWith('fp_')));
  function canShareRemoteActorByName(existing: any, targetKey: string, targetName: string) {
    if (!existing || existing.name !== targetName || !h1.includes(existing)) return false;
    const exKey = String(existing.remoteKey || '');
    if (exKey && exKey === targetKey) return true;
    if (isDistinctAccountKey(exKey) && isDistinctAccountKey(targetKey) && exKey !== targetKey) return false;
    return !isDistinctAccountKey(exKey) || !isDistinctAccountKey(targetKey);
  }

  function spawnOrUpdateRemoteActor(opts: {
    key: string;
    name: string;
    sex?: string;
    tier?: string;
    init: boolean;
    speed?: number;
    authoritative?: boolean;
  }) {
    let actor = Fe.get(opts.key);
    if (!actor || !h1.includes(actor)) {
      for (const [k, existing] of Fe.entries()) {
        if (canShareRemoteActorByName(existing, opts.key, opts.name)) {
          actor = existing;
          if (k !== opts.key && !isDistinctAccountKey(k) && isDistinctAccountKey(opts.key)) {
            Fe.delete(k);
          }
          actor.remoteKey = isDistinctAccountKey(opts.key) ? opts.key : actor.remoteKey || opts.key;
          Fe.set(opts.key, actor);
          break;
        }
      }
    }
    const explicitSex = opts.sex === 'f' ? 'f' : opts.sex === 'm' ? 'm' : undefined;
    const sex = explicitSex || actor?.st?.sex || o1(opts.name).sex;
    if (!actor || !h1.includes(actor)) {
      const st = o1(opts.name, sex);
      actor = e1.spawn({
        name: opts.name,
        look: e1.makeLook(sex, true),
        st,
        tier: opts.tier && TIER_ORDER.includes(opts.tier) ? opts.tier : 'khach',
        speed: opts.speed ?? (opts.init ? 3 : 1),
      });
      actor.plan = [];
      actor.remoteKey = opts.key;
      Fe.set(opts.key, actor);
      X(actor);
      return actor;
    }
    if (actor.name !== opts.name && opts.name) {
      actor.name = opts.name;
    }
    let dirty = false;
    if (explicitSex && actor.st && actor.st.sex !== explicitSex) {
      actor.st = o1(opts.name, explicitSex);
      actor.look = e1.makeLook(explicitSex, true);
      dirty = true;
    }
    const resolvedTier = resolveActorTier(actor.tier, opts.tier, opts.authoritative);
    if (actor.tier !== resolvedTier) {
      actor.tier = resolvedTier;
      dirty = true;
    }
    if (dirty || !actor.av) X(actor);
    return actor;
  }

  function findRemoteActor(key: string, name: string) {
    const byKey = Fe.get(key);
    if (byKey && h1.includes(byKey)) return byKey;
    for (const existing of Fe.values()) {
      if (canShareRemoteActorByName(existing, key, name)) return existing;
    }
    return null;
  }

  function Me(feedRows: any[], init: boolean, presenceRows: any[] = []) {
    const now = performance.now();
    const presentKeys = new Set<string>();
    const presentNamesWithoutKey = new Set<string>();
    const keyCountByName = new Map<string, string>();
    const duplicateNames = new Set<string>();
    for (const p of presenceRows || []) {
      if (!p || p.mine || !p.name) continue;
      const pName = String(p.name);
      const pId = p.id ? String(p.id) : '';
      if (pId) {
        presentKeys.add(pId);
        const prevId = keyCountByName.get(pName);
        if (prevId && prevId !== pId) duplicateNames.add(pName);
        else keyCountByName.set(pName, pId);
      } else {
        presentNamesWithoutKey.add(pName);
      }
    }
    const isRowInPresence = (rKey: string, rName: string) => {
      if (rKey && presentKeys.has(rKey)) return true;
      if (isDistinctAccountKey(rKey)) return false;
      return presentNamesWithoutKey.has(rName) || (!duplicateNames.has(rName) && keyCountByName.has(rName));
    };

    for (const row of feedRows.slice().reverse()) {
      if (row.kind === 'stage') {
        if (!init) {
          ft(T.feedStageDone(stageName(row.detail)), 'gold');
          sfx.bell(1, true);
        }
        continue;
      }
      if (row.mine || !row.name) continue;
      const rawKey = String(row.playerKey || '');
      const rowName = String(row.name);
      const rowKey =
        rawKey || (!duplicateNames.has(rowName) && keyCountByName.get(rowName)) || rowName;
      const inPresence = isRowInPresence(rowKey, rowName);
      const existing = findRemoteActor(rowKey, rowName);

      if ((init || !existing) && !inPresence) {
        if (!init) {
          const off = C.offering(row.ref);
          if (row.kind === 'offer' && off) {
            ft(T.feedRemoteOffer(row.name, off.id, off.price), off.price >= C.CONFIRM_OFFER_FROM ? 'gold' : '');
          }
          if (row.kind === 'donate') ft(T.feedRemoteDonate(row.name, row.merit));
          if (row.kind === 'fortune' && row.ref === 'tt') ft(T.feedRemoteTT(row.name), 'gold');
        }
        continue;
      }

      const actor = spawnOrUpdateRemoteActor({ key: rowKey, name: row.name, sex: row.sex, tier: row.tier, init, authoritative: false });
      actor.lastSeen = now;
      actor.leftTemple = !inPresence;
      const tasks =
        row.kind === 'offer'
          ? [{ k: 'offer', ref: row.ref, quiet: init }, { k: 'bow', dur: v(4, 8) * 1000 }]
          : row.kind === 'donate'
          ? [{ k: 'box', quiet: init }]
          : row.kind === 'zen'
          ? inPresence
            ? [{ k: 'sit', dur: 10 * 60_000 }]
            : []
          : row.kind === 'act'
          ? init
            ? [{ k: 'sit', dur: 60_000 }]
            : row.ref === 'bow'
            ? [{ k: 'bow', dur: v(5, 8) * 1000 }]
            : row.ref === 'mo' || row.ref === 'bell'
            ? [{ k: row.ref }]
            : [{ k: 'emote', ref: row.ref }]
          : [{ k: 'offer', ref: 'xam', quiet: true }];
      actor.plan = tasks.concat(actor.plan.filter((t: any) => (inPresence && t.k === 'sit') || t.k === 'mo' || t.k === 'bell'));
      if (!actor.task || actor.task.k === 'sit' || actor.task.idleLoop || actor.task.waitSpot || actor.task.k === 'leave') actor.task = null;
      if (!init) {
        const off = C.offering(row.ref);
        if (row.kind === 'offer' && off) {
          ft(T.feedRemoteOffer(row.name, off.id, off.price), off.price >= C.CONFIRM_OFFER_FROM ? 'gold' : '');
        }
        if (row.kind === 'donate') ft(T.feedRemoteDonate(row.name, row.merit));
        if (row.kind === 'fortune' && row.ref === 'tt') ft(T.feedRemoteTT(row.name), 'gold');
      }
    }
    for (const p of presenceRows || []) {
      if (!p || p.mine || !p.name) continue;
      const pKey = String(p.id || p.name);
      const actor = spawnOrUpdateRemoteActor({
        key: pKey,
        name: p.name,
        sex: p.sex,
        tier: p.tier,
        init,
        speed: 1.5,
        authoritative: true,
      });
      actor.lastSeen = now;
      actor.leftTemple = false;
      if (actor.task && actor.task.k === 'leave') actor.task = null;
      if (!actor.task && !actor.plan.length) {
        actor.plan = [{ k: A(0.7) ? 'sit' : 'bow', dur: v(30, 90) * 1000, idleLoop: true }];
      }
    }
    for (const [k, actor] of Array.from(Fe.entries())) {
      if (!actor || !h1.includes(actor)) {
        Fe.delete(k);
        continue;
      }
      const rKey = String(actor.remoteKey || k || '');
      const stillPresent = isRowInPresence(rKey, String(actor.name || ''));
      if (!stillPresent) {
        actor.leftTemple = true;
        actor.plan = actor.plan.filter((t: any) => t.k !== 'sit' && !t.idleLoop);
        if (actor.task && (actor.task.k === 'sit' || actor.task.idleLoop)) {
          actor.task = null;
        }
      }
    }
  }

  function vacateSpotForPlayer(spotType: string, exactSpot?: any) {
    if (exactSpot) {
      const occId = e1.taken.get(exactSpot.id);
      if (occId && occId !== g1.id) {
        const occ = h1.find((a) => a.id === occId);
        if (occ && !occ.isPlayer && !occ.isMonk) {
          if (!occ.anon && occ.task && occ.task.phase === 'walk' && (occ.task.k === 'mo' || occ.task.k === 'bell')) {
            occ.plan.unshift({ k: occ.task.k });
            occ.plan.unshift({ k: 'idle', dur: 500, waitSpot: true });
          }
          e1.release(occ);
          occ.task = null;
          if (occ.anon) occ.plan = [{ k: 'leave' }];
          return true;
        }
      }
      return false;
    }
    const candidates = (e1.SPOTS[spotType] || []).map((_: any, idx: number) => spotType + idx);
    for (const spId of candidates) {
      const occId = e1.taken.get(spId);
      if (!occId || occId === g1.id) continue;
      const occ = h1.find((a) => a.id === occId);
      if (occ && !occ.isPlayer && !occ.isMonk) {
        if (!occ.anon && occ.task && occ.task.phase === 'walk' && (occ.task.k === 'mo' || occ.task.k === 'bell')) {
          occ.plan.unshift({ k: occ.task.k });
          occ.plan.unshift({ k: 'idle', dur: 500, waitSpot: true });
        }
        e1.release(occ);
        occ.task = null;
        if (occ.anon) occ.plan = [{ k: 'leave' }];
        return true;
      }
    }
    return false;
  }

  function hasSpotForActor(actor: any, spotType: string) {
    const spots = e1.SPOTS[spotType] || [];
    for (let idx = 0; idx < spots.length; idx++) {
      const occId = e1.taken.get(spotType + idx);
      if (!occId || occId === actor.id) return true;
    }
    return false;
  }

  function vacateAnonSpotForRemote(spotType: string) {
    const candidates = (e1.SPOTS[spotType] || []).map((_: any, idx: number) => spotType + idx);
    for (const spId of candidates) {
      const occId = e1.taken.get(spId);
      if (!occId) continue;
      const occ = h1.find((a) => a.id === occId);
      if (!occ) {
        e1.taken.delete(spId);
        return true;
      }
      if (occ.anon && !occ.isPlayer && !occ.isMonk) {
        e1.release(occ);
        occ.task = null;
        occ.plan = [{ k: 'leave' }];
        return true;
      }
    }
    return false;
  }

  function ie(actor: any, task: any, now: number) {
    if (!actor.isPlayer && !actor.anon && H1[task.k]) {
      const spotType = H1[task.k];
      if (!hasSpotForActor(actor, spotType)) {
        vacateAnonSpotForRemote(spotType);
      }
      if (!hasSpotForActor(actor, spotType) && (task.k === 'mo' || task.k === 'bell' || task.k === 'offer' || task.k === 'box') && (task._waitTries || 0) < 25) {
        task._waitTries = (task._waitTries || 0) + 1;
        actor.plan.unshift(task);
        actor.task = { k: 'idle', phase: 'do', until: now + 400, waitSpot: true };
        return;
      }
    }
    actor.task = task;
    task.phase = 'walk';
    if (task.here && actor.spot) return;
    e1.release(actor);
    if (task.k === 'leave') {
      e1.goTo(actor, e1.DOOR);
      return;
    }
    if (task.k === 'walk') {
      e1.goTo(actor, task.to);
      return;
    }
    if (task.k === 'abbot') {
      e1.goTo(actor, [F.LAYOUT.monks[0][0], 7]);
      return;
    }
    if (task.k === 'idle') {
      task.phase = 'do';
      task.until = now + (task.dur || 8000);
      return;
    }
    if (task.k === 'emote') {
      task.phase = 'do';
      task.until = now + 2800;
      actor.emote = { icon: 'hands', until: task.until };
      G1(actor, task.ref === 'pray' ? D(getNpcPrayers()) : T.amitabha(), 2600, 'pray');
      return;
    }
    let claimed = task.spot ? ue(actor, task.spot) : e1.claim(actor, H1[task.k]);
    if (!claimed && actor.isPlayer && H1[task.k]) {
      if (vacateSpotForPlayer(H1[task.k], task.spot)) {
        claimed = task.spot ? ue(actor, task.spot) : e1.claim(actor, H1[task.k]);
      }
    } else if (!claimed && !actor.isPlayer && !actor.anon && H1[task.k]) {
      if (vacateAnonSpotForRemote(H1[task.k])) {
        claimed = task.spot ? ue(actor, task.spot) : e1.claim(actor, H1[task.k]);
      }
    }
    if (!claimed) {
      if (task.k === 'offer' && actor.isPlayer) {
        task.phase = 'walk';
        return;
      }
      if (!actor.isPlayer && !actor.anon && !actor.leftTemple) {
        if (task.k === 'offer') {
          const off = C.offering(task.ref);
          D1(off ? off.sticks : 1, now);
          if (off?.tray) z1(off.tray);
          if (off?.bell) {
            _e.push({ t0: now });
            sfx.bell(0.5, true);
          }
        }
        actor.task = { k: 'idle', phase: 'do', until: now + v(4000, 9000), idleLoop: true };
        actor.emote = { icon: 'hands', until: now + 2600 };
        return;
      }
      actor.task = null;
    }
  }

  function ue(actor: any, spot: any) {
    if (e1.taken.has(spot.id) && e1.taken.get(spot.id) !== actor.id) return null;
    e1.taken.set(spot.id, actor.id);
    actor.spotId = spot.id;
    actor.spot = spot;
    e1.goTo(actor, spot.p);
    if (!actor.path.length) {
      actor.dir = spot.dir;
      actor.pose = spot.pose;
    }
    return spot;
  }

  function S1(actor: any, task: any, now: number) {
    task.phase = 'do';
    if (actor.spot) {
      actor.dir = actor.spot.dir;
      actor.pose = actor.spot.pose;
    }
    switch (task.k) {
      case 'leave':
        e1.remove(actor);
        if (actor.remoteKey && Fe.get(actor.remoteKey) === actor) Fe.delete(actor.remoteKey);
        else if (Fe.get(actor.name) === actor) Fe.delete(actor.name);
        return;
      case 'walk':
        task.until = now;
        return;
      case 'abbot': {
        const xy = e1.tileXY(F.LAYOUT.monks[0]);
        actor.x = xy.x;
        actor.y = xy.y;
        actor.tx = F.LAYOUT.monks[0][0];
        actor.ty = F.LAYOUT.monks[0][1];
        actor.pose = 'monk';
        actor.dir = 'down';
        task.until = Infinity;
        ft(T.feedAbbotSeat(), 'gold');
        return;
      }
      case 'offer':
        actor.anim = { k: 'bowStand', t0: now };
        task.until = now + 2600;
        if (actor.isPlayer) {
          if (!task.fxDone) {
            task.fxDone = true;
            Ra(actor, task.res, now);
          }
        } else {
          const off = C.offering(task.ref);
          D1(off ? off.sticks : 1, now);
          if (off?.tray) z1(off.tray);
          if (off?.bell) {
            _e.push({ t0: now });
            sfx.bell(0.5, true);
          }
        }
        return;
      case 'bow':
        actor.anim = { k: 'bow', t0: now };
        task.until = now + (task.dur || v(4, 9) * 1000);
        return;
      case 'sit':
        task.until = now + (task.dur ?? v(25, 60) * 1000);
        actor.anim = null;
        if (actor.isPlayer) mt();
        return;
      case 'bell':
        task.until = now + 2200;
        w1(actor, now);
        return;
      case 'mo':
        task.until = now + 2200;
        actor.anim = { k: 'mo', t0: now };
        if (actor.isPlayer) sfx.mo(4);
        else sfx.mo(4, true);
        return;
      case 'box':
        task.until = now + 1600;
        return;
      default:
        task.until = now;
    }
  }

  function A1(actor: any, dt: number, now: number) {
    if (actor.isMonk) return;
    if (!actor.task) {
      if (actor.isPlayer) {
        e1.step(actor, dt, now);
        return;
      }
      const next = actor.plan.shift();
      if (!next) {
        if (!actor.anon && !actor.leftTemple && now - (actor.lastSeen || 0) < 10 * 60_000) {
          ie(actor, { k: 'sit', dur: 60_000, idleLoop: true }, now);
          if (actor.task) return;
          actor.task = { k: 'idle', phase: 'do', until: now + 10_000, idleLoop: true };
          return;
        }
        ie(actor, { k: 'leave' }, now);
        return;
      }
      ie(actor, next, now);
      if (!actor.task) {
        if (!actor.anon && !actor.leftTemple && now - (actor.lastSeen || 0) < 10 * 60_000) {
          ie(actor, { k: 'sit', dur: 60_000, idleLoop: true }, now);
          if (actor.task) return;
          actor.task = { k: 'idle', phase: 'do', until: now + 10_000, idleLoop: true };
          return;
        }
        return;
      }
    }
    const task = actor.task;
    if (task.phase === 'walk') {
      if (e1.step(actor, dt, now)) S1(actor, task, now);
    } else if (now >= task.until) {
      if (actor.isPlayer && task.k === 'sit') ut();
      if (actor.isPlayer && (task.k === 'mo' || task.k === 'bell')) e1.release(actor);
      actor.anim = null;
      actor.task = null;
      if (actor.isPlayer && task.k !== 'walk') {
        actor.pose = actor.spot ? actor.spot.pose : 'stand';
      }
    }
  }

  function flushPendingOfferFx(now = performance.now()) {
    if (!g1 || !g1.task || g1.task.k !== 'offer' || !g1.task.res || g1.task.fxDone) return;
    g1.task.fxDone = true;
    Ra(g1, g1.task.res, now);
  }

  function R1(task: any) {
    flushPendingOfferFx();
    if (g1.task && g1.task.k === 'sit' && task.k !== 'sit') ut();
    g1.plan = [];
    ie(g1, task, performance.now());
    if (!g1.task && task.k !== 'offer') {
      wt(T.errSpotTaken(), 'bad');
    }
  }

  const q1 = () => g1 && ((g1.pose === 'kneel' && g1.spot && g1.spot.id.startsWith('cushion')) || g1.pose === 'monk');
  const ae: any[] = [];
  const oe: any[] = [];
  const re: any[] = [];
  const Ee: any[] = [];
  const Be: any[] = [];
  const _e: any[] = [];
  let Ze = 0;
  let Se = 0;

  function D1(sticks: number, now: number) {
    for (let i = 0; i < sticks; i++) {
      ae.push({ t0: now, life: v(50, 80) * 1000, seed: (Ze++ % 21) * 3 + i });
    }
    while (ae.length > 15) ae.shift();
  }

  function z1(kind: string) {
    oe.push({ kind });
    if (oe.length > 4) oe.shift();
  }

  function w1(actor: any, now: number) {
    if (!actor.isPlayer) {
      if (now < Se) return;
      Se = now + 8000;
    }
    _e.push({ t0: now });
    sfx.bell(actor.isPlayer ? 1 : 0.6, !actor.isPlayer);
    if (actor.isPlayer) ft(T.feedRingBell());
  }

  function y1(px: number, py: number, text: string, color: string, big = false) {
    Ee.push({ x: px, y: py, text, color, big, t0: performance.now() });
  }

  function k1(px: number, py: number, count = 18) {
    if (w()) count = 6;
    for (let i = 0; i < count; i++) {
      Be.push({ x: px, y: py, vx: v(-40, 40), vy: v(-70, -20), t0: performance.now(), life: v(600, 1100) });
    }
  }

  function G1(actor: any, text: string, dur = 3000, kind?: 'pray' | 'npc') {
    const inferredKind = kind || (actor?.isMonk || actor?.anon ? 'npc' : 'pray');
    actor.bubble = { text, until: performance.now() + dur, kind: inferredKind };
  }

  let K1: any = null;
  function V1(fn: () => any) {
    try {
      return fn();
    } catch (err) {
      console.warn('temple fun off', err);
      K1 = null;
      return undefined;
    }
  }

  const he = (f: number, t0: number, dur: number, vol: number, type?: OscillatorType, mul?: number) => {
    if (S) tone(f, S.currentTime + t0, dur, vol, type, mul);
  };

  function W1() {
    return {
      A: F,
      Sim: e1,
      actors: () => h1,
      player: () => g1,
      monks: () => v1,
      trays: oe,
      say: G1,
      feed: ft,
      toast: wt,
      floatText: y1,
      burst: k1,
      anon: fe,
      tone: he,
      gate,
      chime: () => sfx.chime(),
      reduced: w,
      zenning: q1,
      zenFor: () => (Et && vt && q1() ? vt : 0),
      sex: () => (g1 && g1.st ? g1.st.sex : 'm'),
      secret: Xe,
    };
  }

  const allBits = (1 << C.SECRETS.length) - 1;
  const He = new Set<string>();
  let ke = false;

  const Pe = () => {
    let bits = (_ && _.secrets && _.secrets.bits) || 0;
    let cnt = 0;
    while (bits) {
      cnt += bits & 1;
      bits >>= 1;
    }
    return cnt;
  };

  function Xe(secretId: string, showErr?: boolean) {
    const idx = C.SECRETS.indexOf(secretId);
    if (!_ || idx < 0 || He.has(secretId) || ((_.secrets || { bits: 0 }).bits & (1 << idx))) return;
    He.add(secretId);
    apiCall('temple/secret', { id: secretId })
      .then((res) => {
        if (!res || !res.secrets || !_) return;
        _.secrets = res.secrets;
        if (K1) wt(T.secretRecordedToast(Pe(), C.SECRETS.length), '', 'lotus');
        if (res.secrets.all && !res.secrets.claimed) tt();
      })
      .catch((err) => {
        He.delete(secretId);
        if (showErr) wt(B(err?.message || T.errSecretSave()), 'bad');
      });
  }

  function Ue() {
    if (!_ || !_.secrets) return;
    if (K1 && K1.foundList) {
      for (const s of K1.foundList()) Xe(s);
    }
    if (_.secrets.bits === allBits && !_.secrets.claimed) tt();
  }

  function tt() {
    if (ke) return;
    ke = true;
    Bt(
      T.secretTitle(),
      'lotus',
      T.secretModalBody(C.SECRETS.length, B(zt(C.SECRET_REWARD.gifts))),
      [
        { label: T.btnLater(), cls: 'btn-gray', fn: () => (ke = false) },
        { label: T.btnClaimReward(), cls: 'btn-gold', fn: pt },
      ],
    );
  }

  async function pt() {
    try {
      const res = await apiCall('temple/secrets/claim', {});
      if (res && res.secrets) _.secrets = res.secrets;
      sfx.bell();
      Nt();
      Bt(
        T.secretClaimedTitle(),
        'lotus',
        T.secretClaimedBody(),
        [{ label: T.btnAwesome(), cls: 'btn-gold' }],
      );
      hn();
    } catch (err: any) {
      if (err?.code === 'ALREADY_CLAIMED') {
        if (_ && _.secrets) _.secrets.claimed = 1;
        hn();
      } else {
        ke = false;
      }
      wt(B(err?.message || T.errSecretClaimFail()), 'bad');
    }
  }

  function Nt() {
    try {
      if (g1) k1(g1.x * 2, g1.y * 2 - 30, 24);
    } catch {}
  }

  const hasHalo = () => !!(_ && _.secrets && _.secrets.claimed);

  let jt = 0;
  let mn = 0;
  const un: Record<string, HTMLImageElement> = {};
  function J1(icon: string) {
    if (!un[icon]) {
      const img = new Image();
      img.src = f1.url(icon, 1);
      un[icon] = img;
    }
    return un[icon];
  }

  function getActorPose(actor: any, now: number): [string, number, number] {
    if (actor.path && actor.path.length) return ['walk', actor.frame || 0, 21];
    const f = Math.floor(now / 650) % 2;
    if (actor.pose === 'monk') return ['zen', f, 15];
    if (actor.pose === 'kneel') {
      if (actor.spot && actor.spot.id && actor.spot.id.startsWith('cushion')) return ['zen', f, 15];
      if (actor.anim && actor.anim.k === 'bow') {
        const bf = Math.floor((now - actor.anim.t0) / 450) % 4;
        return ['bow', bf, bf === 1 || bf === 2 ? 11 : 17];
      }
      return ['kneel', f, 17];
    }
    if ((actor.anim && actor.anim.k === 'bowStand') || (actor.emote && actor.emote.until > now && actor.emote.icon === 'hands')) {
      return ['gassho', f, 21];
    }
    return ['idle', f, 21];
  }

  function drawActor(actor: any, now: number) {
    if (actor.hidden) return;
    if (actor.custom) {
      V1(() => actor.draw(t1, now));
      return;
    }
    if (actor.av) {
      const [pose, frame, headH] = getActorPose(actor, now);
      if (pose === 'walk' || pose === 'idle' || pose === 'gassho') {
        t1.globalAlpha = 0.28;
        t1.fillStyle = '#1a0a06';
        t1.fillRect(Math.round(actor.x * 2 - 8), Math.round(actor.y * 2 - 1), 16, 3);
        t1.globalAlpha = 1;
      }
      if (actor.isPlayer) {
        t1.globalAlpha = 0.45 + 0.2 * Math.sin(now / 300);
        t1.drawImage(F.glow(14, '#ffd977'), Math.round(actor.x * 2 - 14), Math.round(actor.y * 2 - 22));
        t1.globalAlpha = 1;
        if (hasHalo()) {
          t1.save();
          t1.globalCompositeOperation = 'lighter';
          t1.globalAlpha = 0.35 + 0.12 * Math.sin(now / 360);
          t1.drawImage(F.glow(26, '#ffd977'), Math.round(actor.x * 2 - 26), Math.round(actor.y * 2 - 52));
          t1.restore();
        }
      }
      if (actor.tier === 'trutri' && pose === 'zen') {
        t1.globalAlpha = 0.35 + 0.1 * Math.sin(now / 500);
        t1.globalCompositeOperation = 'lighter';
        t1.drawImage(F.glow(20, '#ffcf5a'), Math.round(actor.x * 2 - 20), Math.round(actor.y * 2 - 34));
        t1.globalCompositeOperation = 'source-over';
        t1.globalAlpha = 1;
      }

      t1.save();
      t1.setTransform(W, 0, 0, W, 0, 0);
      t1.imageSmoothingEnabled = W < 0.999;
      t1.imageSmoothingQuality = 'high';
      const drew = i1.draw(
        t1,
        actor.av,
        'cafe',
        pose,
        frame,
        Math.round(actor.x * 2 * j),
        Math.round((actor.y + (actor.bob || 0)) * 2 * j),
        { dir: actor.dir || 'down', scale: 1, smooth: false },
      );
      t1.restore();
      if (drew) {
        if (actor.anim && actor.anim.k === 'mo') {
          const t = Math.floor((now - actor.anim.t0) / 210) % 2;
          F.R(t1, actor.x * 2 + 10, actor.y * 2 - 22 + t * 3, 6, 2, '#8a5a32');
        }
        if (actor.emote && actor.emote.until > now && actor.emote.icon !== 'hands') {
          t1.drawImage(J1(actor.emote.icon), Math.round(actor.x * 2 - 9), Math.round((actor.y - headH) * 2 - 22));
        }
        actor.headH = headH;
        return;
      }
    }
    actor.headH = 21;
    if (window.TEMPLE_DN) {
      const sp = window.TEMPLE_DN.char(
        actor.look,
        actor.dir || 'down',
        actor.frame || 0,
        actor.pose === 'kneel' ? 'bench' : actor.pose === 'monk' ? 'sit' : 'stand',
      );
      if (sp) {
        t1.drawImage(
          sp,
          Math.round((actor.x - 7) * 2),
          Math.round((actor.y - 20 + (actor.pose === 'kneel' ? 4 : actor.pose === 'monk' ? 5 : 0)) * 2),
        );
      }
    }
  }

  function renderFrame(now: number) {
    I = requestAnimationFrame(renderFrame);
    const dt = Math.min(0.05, Math.max(0.001, (now - jt) / 1000));
    jt = now;
    if (!n1 || !F || !e1) return;
    for (const a of h1.slice()) A1(a, dt, now);
    if (K1) V1(() => K1.update(now, dt));
    for (let i = ae.length - 1; i >= 0; i--) {
      if (now - ae[i].t0 > ae[i].life) ae.splice(i, 1);
    }

    const doneStages = De();
    t1.setTransform(j * W, 0, 0, j * W, 0, 0);
    t1.imageSmoothingEnabled = false;
    t1.drawImage(F.staticLayer(doneStages), 0, 0);
    if (K1) V1(() => K1.drawBack(t1, now, doneStages));
    F.trays(t1, oe);

    const tips = F.drawBurner(t1, doneStages, ae, now);
    mn += dt;
    const smokeInt = w() ? 0.5 : 0.16;
    while (mn > smokeInt) {
      mn -= smokeInt;
      for (const [sx, sy] of tips) {
        if (re.length < 260 && A(0.7)) {
          re.push({ x: sx + v(-0.5, 0.5), y: sy, vy: v(-14, -9), age: 0, life: v(1800, 3200), ph: v(0, 6) });
        }
      }
    }
    for (let i = re.length - 1; i >= 0; i--) {
      const p = re[i];
      p.age += dt * 1000;
      p.y += p.vy * dt;
      p.x += Math.sin(p.age / 380 + p.ph) * 4 * dt + (doneStages >= 2 ? 1.2 : 0.6) * dt;
      if (p.age > p.life) re.splice(i, 1);
    }

    t1.save();
    t1.translate(F.OX, 0);
    t1.globalCompositeOperation = 'lighter';
    const flicker = 0.85 + 0.15 * Math.sin(now / 140) * Math.sin(now / 53);
    t1.globalAlpha = 0.32 * flicker;
    t1.drawImage(F.glow(18, '#ffb347'), 85, 122);
    t1.drawImage(F.glow(18, '#ffb347'), 231, 122);
    t1.globalAlpha = 0.3;
    t1.drawImage(F.glow(24, '#ff6a3a'), 62, 21);
    t1.drawImage(F.glow(24, '#ff6a3a'), 242, 21);
    t1.globalAlpha = (doneStages >= 3 ? 0.42 : 0.26) * (0.9 + 0.1 * Math.sin(now / 900));
    t1.drawImage(F.glow(60, '#ffcf5a'), 116, 10);
    if (tips.length) {
      t1.globalAlpha = 0.25 + Math.min(0.25, tips.length * 0.03);
      t1.drawImage(F.glow(20, '#ff9a3a'), 156, 168);
    }
    t1.globalAlpha = 1;
    t1.globalCompositeOperation = 'source-over';
    F.flame(t1, 103, 142, now / 1000);
    F.flame(t1, 249, 142, now / 1000 + 0.3);
    if (doneStages >= 3) {
      for (const r of [8, 11, 14]) {
        for (const cx of [131, 219]) {
          F.blob(t1, cx, r * 32 + 6, 4, 2.5, '#f6a3b5');
          F.flame(t1, cx, r * 32 + 4, now / 1000 + cx, 0.7);
        }
      }
    }
    t1.restore();
    F.drawSmoke(t1, re);

    const curStage = C.STAGES[doneStages];
    F.fundBar(
      t1,
      curStage && _ ? _.fund.raised / curStage.goal : 1,
      curStage && _ ? _.fund.people / curStage.people : 1,
    );

    const sorted = h1.concat(K1 ? V1(() => K1.sortables()) || [] : []).sort((a: any, b: any) => a.y - b.y);
    for (const actor of sorted) drawActor(actor, now);
    F.gateFront(t1, doneStages >= 1);

    for (let i = _e.length - 1; i >= 0; i--) {
      const waveAge = (now - _e[i].t0) / 1000;
      if (waveAge > 2.4) {
        _e.splice(i, 1);
        continue;
      }
      const bx = F.LAYOUT.bell[0] * 32 + (doneStages >= 4 ? -8 : 16);
      const by = doneStages >= 4 ? 188 : 210;
      for (let g = 0; g < 3; g++) {
        const rad = 8 + (waveAge - g * 0.35) * 40;
        if (rad > 8 && rad < 90) {
          F.ring(t1, bx, by, rad, 1, 'rgba(255,217,119,' + Math.max(0, 0.7 - rad / 110) + ')');
        }
      }
    }

    for (let i = Be.length - 1; i >= 0; i--) {
      const sp = Be[i];
      const age = now - sp.t0;
      if (age > sp.life) {
        Be.splice(i, 1);
        continue;
      }
      sp.vy += 90 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      t1.fillStyle = Math.floor(age / 80) % 2 ? '#ffd977' : '#fff6c8';
      t1.fillRect(Math.round(sp.x * 2), Math.round(sp.y * 2), 2, 2);
    }

    k.setTransform(1, 0, 0, 1, 0, 0);
    drawLabelsAndBubbles(now, sorted);
  }

  function drawPill(cx: number, bottomY: number, text: string, st: any) {
    const fs = Math.round((st.fs || 10) * d1);
    k.font = (st.weight || 700) + ' ' + fs + 'px "Be Vietnam Pro", system-ui, sans-serif';
    const wBox = Math.ceil(k.measureText(text).width) + 8 * d1;
    const hBox = fs + 5 * d1;
    const left = Math.round(cx - wBox / 2);
    const top = Math.round(bottomY - hBox);
    k.fillStyle = st.border;
    k.fillRect(left - d1, top, wBox + 2 * d1, hBox);
    k.fillRect(left, top - d1, wBox, hBox + 2 * d1);
    k.fillStyle = st.bg;
    k.fillRect(left, top, wBox, hBox);
    if (st.tail) {
      k.fillStyle = st.border;
      k.fillRect(cx - 3 * d1, top + hBox, 6 * d1, 2 * d1);
      k.fillStyle = st.bg;
      k.fillRect(cx - 2 * d1, top + hBox - d1, 4 * d1, 2 * d1);
    }
    k.fillStyle = st.color;
    k.textBaseline = 'middle';
    k.textAlign = 'center';
    k.fillText(text, cx, top + hBox / 2 + d1 * 0.5);
  }

  function drawLabelsAndBubbles(now: number, actors: any[]) {
    const scale = 2 * j * W;
    const placed: Array<{ x: number; y: number; w: number }> = [];
    const placeLabel = (cx: number, bottomY: number, txt: string, st: any) => {
      k.font = (st.weight || 700) + ' ' + Math.round((st.fs || 10) * d1) + 'px "Be Vietnam Pro", system-ui, sans-serif';
      const bw = k.measureText(txt).width + 12 * d1;
      const bh = ((st.fs || 10) + 7) * d1;
      let y0 = bottomY;
      for (let t = 0; t < 5 && placed.some((p) => Math.abs(p.x - cx) < (p.w + bw) / 2 && Math.abs(p.y - y0) < bh); t++) {
        y0 -= bh;
      }
      placed.push({ x: cx, y: y0, w: bw });
      drawPill(cx, y0, txt, st);
    };

    for (const actor of actors
      .slice()
      .reverse()
      .sort((a, b) => (a.anon ? 1 : 0) - (b.anon ? 1 : 0))) {
      if (actor.hidden || actor.custom) continue;
      const cx = actor.x * scale;
      const headTop = (actor.y - (actor.headH || 21) - 1) * scale;
      const hideThisName = hideOtherNames && !actor.isPlayer && !actor.isMonk;
      if (actor.bubble && actor.bubble.until > now) {
        const isNpcBubble = actor.bubble.kind ? actor.bubble.kind === 'npc' : !!(actor.isMonk || actor.anon);
        const hideThisBubble = isNpcBubble ? hideNpcLines : hidePrayers;
        if (!hideThisBubble) {
          placeLabel(cx, headTop - (hideThisName ? 4 : 19) * d1, actor.bubble.text, {
            bg: '#fff8ea',
            border: '#2a1c1c',
            color: '#2a1c1c',
            fs: 11,
            tail: true,
          });
        }
      }
      if (hideThisName) continue;
      if (actor.anon) {
        placeLabel(cx, headTop - 2 * d1, actor.label || T.anonLabel(), {
          bg: 'rgba(30,14,10,.45)',
          border: 'rgba(0,0,0,.3)',
          color: 'rgba(255,233,198,.75)',
          fs: 8.5,
        });
        continue;
      }
      placeLabel(
        cx,
        headTop - 2 * d1,
        actor.name,
        actor.isPlayer
          ? { bg: '#ffd977', border: '#7a4b00', color: '#2a1c1c', fs: 10.5, weight: 800 }
          : actor.isMonk
          ? { bg: '#5a2a10', border: '#2a0e0b', color: '#ffd9a0', fs: 9.5 }
          : { bg: 'rgba(30,14,10,.82)', border: 'rgba(0,0,0,.6)', color: '#ffe9c6', fs: 10, weight: 800 },
      );
    }

    if (K1 && !hideNpcLines) {
      for (const b of V1(() => K1.bubbles()) || []) {
        placeLabel(b.x * scale, b.y * scale, b.text, {
          bg: '#fff8ea',
          border: '#2a1c1c',
          color: '#2a1c1c',
          fs: 11,
          tail: true,
        });
      }
    }

    for (let i = Ee.length - 1; i >= 0; i--) {
      const f = Ee[i];
      const age = (now - f.t0) / 1000;
      if (age > 1.8) {
        Ee.splice(i, 1);
        continue;
      }
      const py = (f.y - age * 14) * scale;
      k.globalAlpha = age > 1.3 ? 1 - (age - 1.3) / 0.5 : 1;
      k.font = '800 ' + Math.round((f.big ? 16 : 13) * d1) + 'px "Baloo 2", system-ui, sans-serif';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.fillStyle = '#3a1500';
      k.fillText(f.text, f.x * scale + d1, py + 2 * d1);
      k.fillStyle = f.color;
      k.fillText(f.text, f.x * scale, py);
      k.globalAlpha = 1;
    }
  }

  const De = () => (_ ? _.fund.done.length : 0);
  let dt = '';

  function lt() {
    if (!_ || !g1) return;
    const isPlayerAbbot = _.abbot && _.me.tier === 'trutri';
    const st = x1();
    if (st.sex !== g1.st.sex || st.hair !== g1.st.hair || st.skin !== g1.st.skin) {
      g1.st = st;
      dt = '';
    }
    const newTier = _.me.tier;
    if (newTier !== dt) {
      const tierIds = s1.tiers.map((t: any) => t.id);
      if (dt && tierIds.indexOf(newTier) > tierIds.indexOf(dt)) {
        $t(T.bannerTierUp(), P1(L1(newTier), g1.st.sex));
        k1(g1.x, g1.y - 14, 24);
        sfx.chime();
      }
      dt = newTier;
      g1.tier = newTier;
      X(g1);
    }
    const abbotNpc = v1[0];
    abbotNpc.hidden = !!isPlayerAbbot;
    if (isPlayerAbbot) return;
    if (g1.pose === 'monk') {
      g1.task = null;
      e1.goTo(g1, [F.LAYOUT.monks[0][0], 7]);
      g1.pose = 'stand';
    }
    const abbotName = _.abbot ? _.abbot.name : T.abbotNpc();
    const abbotSex = _.abbot ? (_.abbot.sex === 'f' ? 'f' : 'm') : 'm';
    if (abbotNpc.name !== abbotName || abbotNpc.st?.sex !== abbotSex) {
      abbotNpc.name = abbotName;
      abbotNpc.st = o1(_.abbot ? abbotName : 'Sư trụ trì', abbotSex);
      X(abbotNpc);
    }
  }

  let Et = false;
  let vt = 0;
  function mt() {
    if (Et) return;
    Et = true;
    vt = performance.now();
    apiCall('temple/zen', { action: 'start' }).catch(() => {
      Et = false;
      vt = 0;
    });
  }

  function ut() {
    if (!Et) return;
    Et = false;
    vt = 0;
    apiCall('temple/zen', { action: 'stop' })
      .then((res) => {
        if (res && n1) {
          applyMeritSnapshotToUi(res, res.merit || 0);
          if (res.merit && g1) {
            y1(g1.x, g1.y - 18, T.meritFloat(res.merit), '#ffd977');
          }
          lt();
          hn();
          Rn();
        }
      })
      .catch(() => {});
  }

  function C1(ev: MouseEvent) {
    const rect = g.getBoundingClientRect();
    const wx = ((ev.clientX - rect.left) / rect.width) * (F.W / 2);
    const wy = ((ev.clientY - rect.top) / rect.height) * (F.H / 2);
    const tx = Math.floor(wx / 16);
    const ty = Math.floor(wy / 16);
    const layout = F.LAYOUT;
    const isTile = (pos: [number, number]) => pos[0] === tx && pos[1] === ty;

    if (K1 && V1(() => K1.click(wx, wy))) return;

    const clickedActor = h1
      .slice()
      .sort((a, b) => b.y - a.y)
      .find((a) => !a.hidden && wx > a.x - 7 && wx < a.x + 7 && wy > a.y - (a.headH || 21) && wy < a.y + 2);
    if (clickedActor && !clickedActor.isPlayer) {
      const line = K1 ? V1(() => K1.lineFor(clickedActor)) : T.amitabha();
      if (clickedActor.isMonk || clickedActor.anon) {
        if (line) G1(clickedActor, line, 2800, 'npc');
      } else {
        clickedActor.peek = performance.now() + 3000;
        wt('<b>' + B(clickedActor.name) + '</b> · ' + B(P1(L1(clickedActor.tier), clickedActor.st.sex)));
      }
      return;
    }

    if (isTile(layout.monks[0])) {
      if (_ && _.me.tier === 'trutri') R1({ k: 'abbot' });
      else wt(T.errAbbotSeat(), 'bad');
      return;
    }

    if (
      (ty <= 5 && tx >= layout.altar.x0 && tx <= layout.altar.x1) ||
      isTile(layout.burner) ||
      e1.SPOTS.front.some((sp: any) => isTile(sp.p))
    ) {
      Cn('offer');
      return;
    }
    if (isTile(layout.bell) || (De() >= 4 && tx === layout.bell[0] - 1 && ty === 6)) {
      ve('bell');
      return;
    }
    if (isTile(layout.drum)) {
      ve('mo');
      return;
    }
    if (isTile(layout.box) || (ty >= 15 && ty <= 16 && tx >= layout.fund[0] - 1)) {
      Cn('build');
      return;
    }
    if (ty >= 15 && ty <= 16 && tx <= layout.stele[0] + 1) {
      Cn('rank');
      return;
    }

    for (const spType of ['mat', 'cushion']) {
      const idx = e1.SPOTS[spType].findIndex((sp: any) => isTile(sp.p));
      if (idx >= 0) {
        const spot = { ...e1.SPOTS[spType][idx], id: spType + idx };
        if (e1.taken.has(spot.id) && e1.taken.get(spot.id) !== g1.id) {
          if (!vacateSpotForPlayer(spType, spot)) {
            wt(T.errSeatTaken(), 'bad');
            return;
          }
        }
        if (spType === 'mat' && !Y1('bow')) return;
        R1({ k: spType === 'mat' ? 'bow' : 'sit', spot, dur: spType === 'mat' ? 8000 : Infinity });
        if (spType === 'mat' && g1.task) me('bow');
        return;
      }
    }

    if (ty >= 6 && ty < F.ROWS) {
      R1({ k: 'walk', to: [tx, ty] });
    }
  }

  const X1 = new Set(C.ACTS.map((a) => a.id));
  let lastOffersDay = '';
  const se = () => serverNow();

  function syncLocalOffersToUi() {
    if (!_?.me?.offers) return false;
    const curDay = dayKeyVN(se());
    const localOffers = templeBackend.getLocalOffers();
    let changed = false;
    if (lastOffersDay && lastOffersDay !== curDay) {
      _.me.offers = { ...localOffers };
      lastOffersDay = curDay;
      return true;
    }
    lastOffersDay = curDay;
    for (const [k, lv] of Object.entries(localOffers)) {
      const cur = _.me.offers[k];
      if (!cur || lv.used > cur.used || lv.readyAt > cur.readyAt) {
        _.me.offers[k] = {
          used: Math.max(cur?.used || 0, lv.used || 0),
          readyAt: Math.max(cur?.readyAt || 0, lv.readyAt || 0),
        };
        changed = true;
      }
    }
    return changed;
  }

  function F1(actId: string) {
    if (!_) return { k: 'wait' };
    const act = C.actOf(actId)!;
    const st = _.me.offers['act:' + actId] || { used: 0, readyAt: 0 };
    if (st.used >= act.perDay) return { k: 'maxed', used: st.used };
    if (st.readyAt > se()) return { k: 'cd', left: st.readyAt - se(), total: act.cd, used: st.used };
    return { k: 'ready', used: st.used };
  }

  function Y1(actId: string) {
    const st = F1(actId);
    const act = C.actOf(actId)!;
    const label = actName(act.id, act.name);
    if (st.k === 'wait') return false;
    if (st.k !== 'ready' && K1) V1(() => K1.on('cooldownTap', actId));
    if (st.k === 'maxed') {
      wt(T.actMaxedToast(label), 'bad');
      return false;
    }
    if (st.k === 'cd') {
      wt(T.actCdToast(label, m(st.left!)), 'bad');
      return false;
    }
    return true;
  }

  async function me(actId: string) {
    const act = C.actOf(actId)!;
    const key = 'act:' + actId;
    const prev = _.me.offers[key];
    _.me.offers[key] = { used: (prev?.used || 0) + 1, readyAt: se() + act.cd };
    xe();
    try {
      const res = await apiCall('temple/act', { act: actId });
      _.me.offers[key] = { used: res.used, readyAt: res.readyAt };
      applyMeritSnapshotToUi(res, res?.merit || 0);
      y1(g1.x, g1.y - 26, T.meritFloat(res.merit), '#ffd977');
      Z1 = 0;
      lt();
      hn();
      if (on === 'offer' || on === 'tier' || on === 'xam') Rn();
    } catch (err: any) {
      if (err?.code === 'TEMPLE_COOLDOWN' && err?.readyAt) {
        _.me.offers[key] = { used: err.used ?? prev?.used ?? 0, readyAt: err.readyAt };
      } else if (err?.code === 'TEMPLE_MAXED') {
        _.me.offers[key] = { used: err.used ?? act.perDay, readyAt: prev?.readyAt || 0 };
      } else {
        _.me.offers[key] = prev || { used: 0, readyAt: 0 };
      }
      wt(B(err?.message || T.errActFail()), 'bad');
      if (err?.code === 'TEMPLE_COOLDOWN' || err?.code === 'TEMPLE_MAXED') refreshState(false, true);
    }
    xe();
  }

  function xe() {
    if (!$) return;
    for (const btn of K('.emo')) {
      const actId = btn.dataset.emo;
      if (!X1.has(actId)) continue;
      const act = C.actOf(actId)!;
      const st = F1(actId);
      const lb = btn.querySelector('.lb');
      const bar = btn.querySelector('.cdbar');
      if (lb) lb.textContent = st.k === 'cd' ? m(st.left!) : st.k === 'maxed' ? T.outOfTurns() : actShort(act.id, act.name);
      if (bar) bar.style.width = st.k === 'cd' ? Math.max(0, 100 - (st.left! / st.total!) * 100) + '%' : '0';
      btn.classList.toggle('cool', st.k === 'cd' || st.k === 'maxed');
      btn.title = T.actTooltip(actName(act.id, act.name), act.merit, st.used != null ? Math.max(0, act.perDay - st.used) : null);
    }
  }

  function ve(actId: string) {
    const now = performance.now();
    if (X1.has(actId) && actId !== 'pray' && !Y1(actId)) return;
    if (actId === 'hands') {
      flushPendingOfferFx(now);
      if (g1.task && g1.task.k === 'sit') ut();
      e1.release(g1);
      g1.task = null;
      g1.emote = { icon: 'hands', until: now + 2600 };
      G1(g1, T.amitabha(), 2400, 'pray');
      me('hands');
      return;
    }
    if (actId === 'pray') {
      if (!Ge && !Y1('pray')) return;
      ze();
      return;
    }
    R1({ k: actId, dur: actId === 'sit' ? Infinity : actId === 'bow' ? 8000 : undefined });
    if (X1.has(actId) && g1.task) me(actId);
    if (actId === 'sit') wt(T.sitTipToast());
  }

  let Ge: HTMLDivElement | null = null;
  const getPrayerOptions = () => PRAYER_OPTIONS_I18N[getTempleLang()];
  const getNpcPrayers = () => PRAYER_NPC_I18N[getTempleLang()];

  function ze() {
    if (Ge) {
      Ge.remove();
      Ge = null;
      return;
    }
    const opts = getPrayerOptions();
    Ge = document.createElement('div');
    Ge.className = 'popover';
    Ge.innerHTML = opts.map((line, idx) => '<button data-i="' + idx + '">' + B(line) + '</button>').join('');
    y('.dock').appendChild(Ge);
    Ge.addEventListener('click', (ev: any) => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      Ge?.remove();
      Ge = null;
      if (Y1('pray')) {
        g1.emote = { icon: 'hands', until: performance.now() + 3000 };
        G1(g1, opts[+btn.dataset.i] || opts[0], 4200, 'pray');
        me('pray');
      }
    });
  }

  function ft(text: string, cls = '') {
    const feedEl = y('#tp-feed');
    if (!feedEl) return;
    const item = document.createElement('div');
    item.className = cls;
    item.textContent = text;
    feedEl.prepend(item);
    while (feedEl.children.length > 2) feedEl.lastChild?.remove();
    setTimeout(() => {
      item.classList.add('out');
      setTimeout(() => item.remove(), 450);
    }, 6500);
  }

  function wt(html: string, cls = '', iconName?: string) {
    if (!$) return;
    const el = document.createElement('div');
    el.className = 'toast ' + cls;
    el.innerHTML = (iconName ? '<img class="px" src="' + f1.url(iconName, 2) + '" width="32" height="32" alt="">' : '') + '<span>' + html + '</span>';
    y('#tp-toasts').appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  let Pt = 0;
  function $t(title: string, sub?: string) {
    const el = y('#tp-banner');
    if (!el) return;
    el.hidden = false;
    el.innerHTML = B(title) + (sub ? '<small>' + B(sub) + '</small>' : '');
    clearTimeout(Pt);
    Pt = window.setTimeout(() => {
      el.hidden = true;
    }, 2200);
  }

  const Yt: any[] = [];
  function Bt(title: string, icon: string, bodyHtml: string, btns: Array<{ label: string; cls?: string; fn?: () => void }>) {
    const root = y('#tp-modalRoot');
    if (root.innerHTML) {
      Yt.push([title, icon, bodyHtml, btns]);
      return;
    }
    root.innerHTML =
      '<div class="tp-modal" role="dialog" aria-modal="true" aria-label="' +
      B(title) +
      '"><div class="box"><div class="sheet-h"><img class="px" src="' +
      f1.url(icon, 2) +
      '" width="32" height="32" alt=""><div><h2>' +
      B(title) +
      '</h2></div></div><div class="in">' +
      bodyHtml +
      '<div class="row" style="justify-content:flex-end;gap:8px">' +
      btns.map((b, i) => '<button class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + B(b.label) + '</button>').join('') +
      '</div></div></div></div>';
    const modal = root.firstChild as HTMLElement;
    modal.addEventListener('click', (ev: any) => {
      const btn = ev.target.closest('button[data-i]');
      if (btn) {
        root.innerHTML = '';
        const act = btns[+btn.dataset.i]?.fn;
        if (act) act();
      } else if (ev.target === modal) {
        root.innerHTML = '';
      }
      if (!root.innerHTML && Yt.length) {
        const next = Yt.shift();
        Bt(next[0], next[1], next[2], next[3]);
      }
    });
    (modal.querySelector('button[data-i]') as HTMLElement | null)?.focus({ preventScroll: true });
    const inner = modal.querySelector('.in');
    if (inner) inner.scrollTop = 0;
  }

  const zt = (gifts: TempleGift[]) =>
    (gifts || [])
      .map((g) => {
        if (g.item === 'money') return '+' + x(g.count);
        if (g.item === 'rep') return '+' + x(g.count * 50_000);
        return H(g.count) + ' ' + giftLabel(g.item);
      })
      .join(' + ');

  function Gt(stageGifts: any[]) {
    for (const row of stageGifts) {
      const stLabel = stageName(row.name);
      const tierLabel = donorTierName(row.tier);
      Bt(
        T.stageDoneTitle(stLabel),
        'temple',
        T.stageDoneBody(B(stLabel), B(zt(row.gifts)), B(tierLabel)),
        [{ label: T.btnClaimGift(), cls: 'btn-gold' }],
      );
    }
    sfx.bell();
  }

  function Zt() {
    const tierRows = s1.tiers
      .map((t: any) => {
        const mName = P1(t, 'm');
        const fName = P1(t, 'f');
        return (
          '<tr><td><b>' +
          B(mName) +
          (fName !== mName ? ' / ' + B(fName) : '') +
          '</b></td><td>' +
          (t.weekTop ? B(T.guideWeekTop(t.min)) : t.min ? H(t.min) : B(T.guideOnJoin())) +
          '</td><td>' +
          B(cultivationTierOutfit(t.id)) +
          '</td></tr>'
        );
      })
      .join('');

    const offerRows = C.OFFERINGS.map(
      (o) =>
        '<tr><td>' +
        B(offeringName(o.id, o.name)) +
        '</td><td>' +
        (o.price ? x(o.price) : B(T.guideFree())) +
        '</td><td>' +
        (o.lv || '—') +
        '</td><td>' +
        B(T.guideCdFmt(o.cd)) +
        '</td></tr>',
    ).join('');

    const html = T.guideHtml({
      openLevel: C.OPEN_LEVEL,
      offerRows,
      stageCount: C.STAGES.length,
      stageArrowList: C.STAGES.map((s) => B(stageName(s.id))).join(' → '),
      tierRows,
      secretCount: C.SECRETS.length,
      foundCount: K1 ? Pe() : null,
      secretGiftsText: B(zt(C.SECRET_REWARD.gifts)),
    });
    Bt(T.guideTitle(), 'lotus', html, [{ label: T.guideClose(), cls: 'btn-gold' }]);
  }

  function hn() {
    if (!$) return;
    y('#tp-hudMoney').textContent = x(shopMoney());
    y('#tp-hudMerit').textContent = _ ? H(_.me.week) : '…';
    y('#tp-hudRank').textContent = _ && g1 ? P1(L1(_.me.tier), g1.st.sex) : '';
    y('#tp-hudOnline').textContent = _ ? Math.max(1, _.present) : 1;
    const turns = _ ? _.me.fortuneTurns : 0;
    const badge = y('#tp-xamBadge');
    badge.hidden = !turns;
    badge.textContent = turns;
    y('#tp-locTimer').textContent = _ ? T.zenLeftText(_.me.zenLeft) : '';
  }

  let on: string | null = null;
  const wn = () => $ && getComputedStyle(y('#tp-sheet')).position === 'static';
  const Sn: Record<string, { title: () => string; icon: string; sub: () => string; render: () => void }> = {
    offer: {
      title: () => T.sheetOfferTitle(),
      icon: 'nhang3',
      sub: () => (_ ? T.sheetOfferSub(_.me.today, _.me.week) : ''),
      render: Hu,
    },
    xam: {
      title: () => T.sheetXamTitle(),
      icon: 'xam',
      sub: () => (_ ? T.sheetXamSub(_.me.fortuneTurns) : ''),
      render: xu,
    },
    build: {
      title: () => T.sheetBuildTitle(),
      icon: 'temple',
      sub: () => T.sheetBuildSub(),
      render: Zo,
    },
    tier: {
      title: () => T.sheetTierTitle(),
      icon: 'lotus',
      sub: () => T.sheetTierSub(),
      render: Ce,
    },
    rank: {
      title: () => T.sheetRankTitle(),
      icon: 'medal',
      sub: () => T.sheetRankSub(),
      render: ce,
    },
  };

  function Cn(tab: string) {
    if (on === tab && !wn()) return qn();
    on = tab;
    K('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
    y('#tp-sheet').classList.remove('closed');
    y('#tp-sheetIcon').src = f1.url(Sn[tab].icon, 2);
    y('#tp-sheetTitle').textContent = Sn[tab].title();
    Rn();
  }

  function qn() {
    if (wn()) return;
    on = null;
    y('#tp-sheet').classList.add('closed');
    K('.tab').forEach((t) => t.setAttribute('aria-selected', 'false'));
  }

  function Rn() {
    if (!on || !$) return;
    y('#tp-sheetTitle').textContent = Sn[on].title();
    y('#tp-sheetSub').textContent = Sn[on].sub();
    if (!_) {
      y('#tp-sheetBody').innerHTML = '<div class="note">' + B(T.loading()) + '</div>';
      return;
    }
    Sn[on].render();
  }

  const ha = () => y('#tp-sheetBody');

  function du(offer: any, now: number) {
    const st = _.me.offers[offer.id] || { used: 0, readyAt: 0 };
    const used = st.used || 0;
    if (shopLevel() < offer.lv) return { k: 'locked', why: T.offerLocked(offer.lv), used };
    if (used >= offer.perDay) return { k: 'maxed', why: T.offerMaxed(), used };
    if (st.readyAt > now) return { k: 'cd', left: st.readyAt - now, total: offer.cd, used };
    if (shopMoney() < offer.price) return { k: 'poor', short: offer.price - shopMoney(), used };
    return { k: 'ready', used };
  }

  let Bu = '';
  const Iu = (now: number) =>
    C.OFFERINGS.map((o) => {
      const st = du(o, now);
      return st.k + st.used;
    }).join('|') + R;

  function Hu() {
    const now = se();
    Bu = Iu(now);
    ha().innerHTML =
      C.OFFERINGS.map((o) => {
        const st = du(o, now);
        let actHtml = '';
        if (st.k === 'ready') {
          actHtml =
            '<button class="btn ' +
            (o.price >= C.CONFIRM_OFFER_FROM ? 'btn-red' : 'btn-gold') +
            '" data-offer="' +
            o.id +
            '" ' +
            (R ? 'disabled' : '') +
            '>' +
            (o.price ? B(T.offerBtnPaid(o.price)) : B(T.offerBtnFree())) +
            '</button>';
        } else if (st.k === 'cd') {
          actHtml =
            '<div class="cdtxt" data-cd="' +
            o.id +
            '">' +
            m(st.left!) +
            '</div><div class="cdbar"><i data-cdbar="' +
            o.id +
            '" style="width:' +
            Math.max(0, 100 - (st.left! / st.total!) * 100) +
            '%"></i></div>';
        } else if (st.k === 'poor') {
          actHtml = '<button class="btn" disabled>' + x(o.price) + '</button><div class="why">' + B(T.offerShort(st.short!)) + '</div>';
        } else {
          actHtml = '<button class="btn btn-gray" disabled>' + B(st.k === 'locked' ? T.offerLockedBtn() : T.offerDoneBtn()) + '</button><div class="why">' + B(st.why) + '</div>';
        }
        const icoName = o.id === 'qua' ? 'fruit' : o.id === 'trai' ? 'rice' : o.id === 'chuong' ? 'bell' : o.id;
        return (
          '<div class="card offer ' +
          (st.k === 'locked' ? 'locked' : '') +
          '"><div class="ico"><img class="px" src="' +
          f1.url(icoName, 2) +
          '" width="36" height="36" alt=""></div><div><h3>' +
          B(offeringName(o.id, o.name)) +
          '</h3><div class="meta"><span class="chip gold">' +
          B(T.meritFloat(o.merit)) +
          '</span><span class="chip">' +
          B(st.k === 'locked' ? T.offerMetaLv(o.lv) : T.offerMetaTurns(st.used, o.perDay)) +
          ' · ' +
          B(T.offerMetaCd(o.cd)) +
          '</span></div></div><div class="act">' +
          actHtml +
          '</div></div>'
        );
      }).join('') +
      '<div class="note">' +
      T.offerNote() +
      '</div>';
  }

  async function wa(offer: any) {
    if (R) return;
    R = true;
    Rn();
    try {
      const res = await apiCall('temple/offer', { offering: offer.id });
      if (_?.me?.offers && res && typeof res.readyAt === 'number') {
        _.me.offers[offer.id] = { used: res.used ?? ((_.me.offers[offer.id]?.used || 0) + 1), readyAt: res.readyAt };
      }
      applyMeritSnapshotToUi(res, res?.merit || 0);
      if (!wn()) qn();
      sfx.coin();
      flushPendingOfferFx(performance.now());
      g1.plan = [];
      ie(g1, { k: 'offer', res: Object.assign({}, res, { o: offer }) }, performance.now());
      if (!g1.task) {
        g1.task = { k: 'offer', res: Object.assign({}, res, { o: offer }), phase: 'walk' };
        g1.path = [];
      }
      Z1 = 0;
      lt();
      hn();
      Rn();
    } catch (err: any) {
      if (_?.me?.offers) {
        if (err?.code === 'TEMPLE_COOLDOWN' && err?.readyAt) {
          _.me.offers[offer.id] = { used: err.used ?? (_.me.offers[offer.id]?.used || 0), readyAt: err.readyAt };
        } else if (err?.code === 'TEMPLE_MAXED') {
          _.me.offers[offer.id] = { used: err.used ?? offer.perDay, readyAt: _.me.offers[offer.id]?.readyAt || 0 };
        }
      }
      wt(B(err?.message || T.errOfferFail()), 'bad');
      if (err?.readyAt || err?.code === 'TEMPLE_COOLDOWN' || err?.code === 'TEMPLE_MAXED') refreshState(false, true);
    } finally {
      R = false;
      Rn();
      hn();
    }
  }

  function Ra(actor: any, res: any, now: number) {
    const { o, crit, merit, loc } = res;
    D1(o.sticks, now);
    sfx.smallBell(0.8);
    if (o.tray) z1(o.tray);
    if (K1 && o.price >= C.CONFIRM_OFFER_FROM) V1(() => K1.on('offerBig'));
    y1(actor.x, actor.y - 26, T.meritFloat(merit), '#ffd977', true);
    if (crit > 1) {
      $t(T.bannerCrit(crit), T.bannerCritSub(offeringName(o.id, o.name), merit));
      k1(actor.x, actor.y - 14, crit * 4);
      sfx.chime();
    }
    if (o.bell) {
      _e.push({ t0: now });
      sfx.bell();
    }
    ft(T.feedSelfOffer(o.id, o.price, crit), crit >= 5 ? 'gold' : '');
    if (loc) {
      setTimeout(
        () =>
          wt(
            loc.kind === 'money' ? T.locMoneyToast(loc.amount) : T.locGiftToast(B(zt(loc.gifts))),
            '',
            loc.kind === 'money' ? 'coin' : 'gift',
          ),
        900,
      );
    }
  }

  function ya(pulled: boolean) {
    const cv = y('#tp-xamCup') as HTMLCanvasElement | null;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, 48, 64);
    const buf = F.mk(48, 64);
    const bctx = buf.getContext('2d');
    [12, 16, 20, 24, 28, 32, 36].forEach((sx, i) => {
      const lift = pulled && i === 3 ? 18 : 0;
      const len = 22 + ((i * 5) % 7);
      F.R(bctx, sx, 26 - len - lift, 2, len + 6, i % 2 ? '#e8c070' : '#d9a441');
      F.R(bctx, sx, 26 - len - lift, 2, 3, '#b3261e');
      F.R(bctx, sx, 26 - len - lift, 1, len + 6, '#fff0b8');
    });
    F.R(bctx, 8, 24, 32, 38, '#8a5a32');
    F.R(bctx, 8, 24, 5, 38, '#a8744a');
    F.R(bctx, 34, 24, 6, 38, '#5e3a1e');
    F.R(bctx, 6, 22, 36, 4, '#a8744a');
    F.R(bctx, 8, 32, 32, 4, '#b3261e');
    F.R(bctx, 8, 52, 32, 4, '#b3261e');
    window.TEMPLE_FN.draw(bctx, T.xamCupText(), 13, 38, 22, 12, '#ffd977', { size: 10 });
    window.TEMPLE_DN.outline(buf, '#3a1c10');
    ctx.drawImage(buf, 0, 0);
  }

  let da: any = null;
  function xu() {
    const meSt = _.me;
    const fCfg = C.FORTUNE;
    const needMerit = fCfg.perMerit - (meSt.today % fCfg.perMerit);
    const canPull = meSt.fortuneTurns > 0 || meSt.tamtinh >= fCfg.cardsPerTurn;
    ha().innerHTML =
      '<div class="xam"><canvas id="tp-xamCup" class="px" width="48" height="64" aria-hidden="true"></canvas>' +
      '<button class="btn btn-gold big wide" id="tp-xamBtn" ' +
      (canPull && !R ? '' : 'disabled') +
      '>' +
      B(
        meSt.fortuneTurns
          ? T.xamBtnTurns(meSt.fortuneTurns)
          : meSt.tamtinh >= fCfg.cardsPerTurn
          ? T.xamBtnCards()
          : T.xamBtnNone(),
      ) +
      '</button>' +
      '<div class="chips" style="justify-content:center"><span class="chip">' +
      B(T.xamChipMerit(needMerit, fCfg.max)) +
      '</span><span class="chip green">' +
      B(T.xamChipCards(meSt.tamtinh)) +
      '</span><span class="chip blue">' +
      B(T.xamChipPity(Math.max(1, meSt.pityTC))) +
      '</span></div></div>' +
      (da ? Do(da) : '') +
      '<details><summary>' +
      B(T.xamRatesSummary()) +
      '</summary><table class="rates">' +
      C.FORTUNES.map(
        (f) => '<tr><td><b>' + B(fortuneName(f.id, f.name)) + '</b></td><td>' + (f.rate * 100).toLocaleString(templeLocale()) + '%</td></tr>',
      ).join('') +
      '</table><div class="note">' +
      B(T.xamRatesNote(fCfg.pityTC, fCfg.pityTT)) +
      '</div></details>';
    ya(!!da);
    y('#tp-xamBtn').addEventListener('click', Io);
  }

  const Pu: Record<string, string> = { tt: 'gold', tc: 'red', tb: 'blue', ba: 'green' };

  function Do(res: any) {
    const parts = [...(res.gain ? ['+' + x(res.gain)] : []), ...(res.gifts || []).map((g: TempleGift) => zt([g]))];
    const fName = fortuneName(res.fortune, res.name);
    const poem = fortunePoem(res.fortune);
    return (
      '<div class="result"><div class="note">' +
      B(T.xamNo(res.no)) +
      '</div><div class="q tone-' +
      Pu[res.fortune] +
      '">' +
      B(fName) +
      '</div><div class="poem">' +
      poem.map(B).join('<br>') +
      '</div><div class="chips" style="justify-content:center">' +
      parts.map((p) => '<span class="chip gold">' + B(p) + '</span>').join('') +
      '</div><div class="note" style="margin-top:4px">' +
      T.xamRewardNote() +
      '</div></div>'
    );
  }

  async function Io() {
    if (R) return;
    R = true;
    const cup = y('#tp-xamCup');
    if (cup) {
      cup.classList.remove('shake');
      void cup.offsetWidth;
      cup.classList.add('shake');
    }
    sfx.shake();
    y('#tp-xamBtn').disabled = true;
    g1.emote = { icon: 'xam', until: performance.now() + 1400 };
    try {
      const [res] = await Promise.all([apiCall('temple/fortune', {}), new Promise((r) => setTimeout(r, w() ? 50 : 650))]);
      da = res;
      if (_?.me) {
        if (typeof res?.fortuneTurns === 'number') _.me.fortuneTurns = Math.max(0, res.fortuneTurns);
        if (typeof res?.tamtinh === 'number') _.me.tamtinh = Math.max(0, res.tamtinh);
        if (typeof res?.pityTC === 'number') _.me.pityTC = Math.max(0, res.pityTC);
      }
      if (res.fortune === 'tt' || res.fortune === 'tc') {
        sfx.chime();
        k1(g1.x, g1.y - 16, res.fortune === 'tt' ? 30 : 12);
      }
      Bt(T.xamNo(res.no), 'xam', Do(res), [{ label: T.xamBtnReceive(), cls: 'btn-gold' }]);
      appliedRefreshSeq = ++refreshSeq;
      hn();
      Rn();
    } catch (err: any) {
      wt(B(err?.message || T.errFortuneFail()), 'bad');
    } finally {
      R = false;
      Rn();
      hn();
    }
  }

  function Zo() {
    const fund = _.fund;
    const stDef = C.STAGES[fund.stage];
    const stepsHtml = C.STAGES.map(
      (s, i) => '<div class="step ' + (i < fund.stage ? 'done' : i === fund.stage ? 'cur' : '') + '"><b>' + (i < fund.stage ? '✓' : i + 1) + '</b>' + B(stageName(s.id)) + '</div>',
    ).join('');
    if (!stDef) {
      ha().innerHTML =
        '<div class="steps">' +
        stepsHtml +
        '</div><div class="card"><b>' +
        B(T.buildAllDoneTitle()) +
        '</b><div class="note">' +
        B(T.buildAllDoneSub()) +
        '</div></div>';
      return;
    }
    const giftsCfg = C.STAGE_GIFTS;
    const mine = fund.mine || 0;
    const curTier = giftsCfg.tiers.find((t) => mine >= t.min);
    const nextTier = [...giftsCfg.tiers].reverse().find((t) => mine < t.min);
    const stLabel = stageName(stDef.id);
    ha().innerHTML =
      '<div class="steps">' +
      stepsHtml +
      '</div>' +
      '<div class="card"><b style="font:800 17px var(--display)">' +
      (fund.stage + 1) +
      '. ' +
      B(stLabel) +
      '</b>' +
      '<div class="note" style="margin-top:4px">' +
      B(T.buildMoneyLabel()) +
      '</div><div class="bar"><i style="width:' +
      Math.min(100, (fund.raised / stDef.goal) * 100) +
      '%"></i><span>' +
      x(fund.raised) +
      ' / ' +
      x(stDef.goal) +
      '</span></div>' +
      '<div class="note" style="margin-top:4px">' +
      B(T.buildPeopleLabel(C.DONATE.personMin)) +
      '</div><div class="bar green"><i style="width:' +
      Math.min(100, (fund.people / stDef.people) * 100) +
      '%"></i><span>' +
      B(T.buildPeopleCount(fund.people, stDef.people)) +
      '</span></div>' +
      '<div class="note" style="margin-top:4px">' +
      T.buildBothNote() +
      '</div></div>' +
      '<div class="card"><div class="row"><b>' +
      B(T.buildMyContrib(mine)) +
      '</b><span class="chip ' +
      (curTier ? 'gold' : '') +
      '" style="margin-left:auto">' +
      B(T.buildTierBadge(curTier ? donorTierName(curTier.id) : '')) +
      '</span></div>' +
      (nextTier ? '<div class="note">' + B(T.buildNextTier(nextTier.min - mine, donorTierName(nextTier.id))) + '</div>' : '') +
      '<div class="amounts" style="margin-top:6px">' +
      C.DONATE.buttons
        .map(
          (amt) =>
            '<button class="btn ' +
            (amt >= C.DONATE.confirmFrom ? 'btn-red' : 'btn-gold') +
            '" data-donate="' +
            amt +
            '" ' +
            (shopMoney() < amt || R ? 'disabled' : '') +
            '>+' +
            x(amt) +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="note" style="margin-top:6px">' +
      B(T.buildMeritRateNote(C.DONATE.meritPerUnit, _.me.donateMeritLeft)) +
      '</div></div>' +
      '<div class="card"><b>' +
      B(T.buildRewardsTitle()) +
      '</b><div class="tiers" style="margin-top:4px"><div class="tier"><span>' +
      B(T.buildRewardAll(giftsCfg.claimDays)) +
      '</span><span>' +
      B(zt(giftsCfg.all)) +
      '</span></div>' +
      giftsCfg.tiers
        .slice()
        .reverse()
        .map(
          (t) =>
            '<div class="tier ' +
            (curTier && curTier.id === t.id ? 'on' : '') +
            '"><span>' +
            B(T.buildRewardTier(donorTierName(t.id), t.min)) +
            '</span><span>' +
            B(zt(t.gifts)) +
            '</span></div>',
        )
        .join('') +
      '</div></div>' +
      '<div class="card"><b>' +
      B(T.buildTopTitle(stLabel)) +
      '</b>' +
      (fund.top.length
        ? fund.top
            .map(
              (r: any, idx: number) =>
                '<div class="rank"><span class="no m' +
                (idx + 1) +
                '">' +
                (idx + 1) +
                '</span><span>' +
                B(r.name) +
                '</span><span class="sc">' +
                x(r.amount) +
                '</span></div>',
            )
            .join('')
        : '<div class="note">' + B(T.buildTopEmpty()) + '</div>') +
      '</div>';
  }

  async function Ho(amount: number) {
    const stDef = C.STAGES[_.fund.stage];
    if (!stDef) return;
    const stLabel = stageName(stDef.id);
    const doDonate = async () => {
      if (R) return;
      R = true;
      Rn();
      try {
        const res = await apiCall('temple/donate', { amount });
        const actualDef = typeof res.stageIdx === 'number' && C.STAGES[res.stageIdx] ? C.STAGES[res.stageIdx] : stDef;
        const actualStLabel = stageName(actualDef.id);
        applyMeritSnapshotToUi(res, res?.merit || 0);
        if (_) _.fund = templeBackend.getLocalSnapshot().fund;
        sfx.coin();
        ft(T.feedSelfDonate(amount, actualStLabel), amount >= C.DONATE.confirmFrom ? 'gold' : '');
        y1(g1.x, g1.y - 26, res.merit ? T.meritFloat(res.merit) : T.donateRecordedFloat(), '#ffd977', true);
        if (res.capped) wt(T.donateCappedToast(), '', 'temple');
        R1({ k: 'box' });
        if (res.done) {
          $t(T.bannerStageDone(), T.bannerStageDoneSub(actualStLabel));
          sfx.bell();
          setTimeout(() => sfx.chime(), 400);
          for (let i = 0; i < 5; i++) setTimeout(() => k1(v(30, 150), v(60, 250), 16), i * 220);
        }
        Z1 = 0;
        lt();
        hn();
        Rn();
        if (res.done) void refreshState(false, true);
      } catch (err: any) {
        wt(B(err?.message || T.errDonateFail()), 'bad');
      } finally {
        R = false;
        Rn();
        hn();
      }
    };
    if (amount >= C.DONATE.confirmFrom) {
      Bt(
        T.donateConfirmTitle(),
        'temple',
        T.donateConfirmBody(amount, B(stLabel), shopMoney() - amount),
        [
          { label: T.btnCancel(), cls: 'btn-gray' },
          { label: T.donateConfirmBtn(amount), cls: 'btn-red', fn: doDonate },
        ],
      );
    } else {
      doDonate();
    }
  }

  function T1(av: any, pose: string, scale: number) {
    const kind = s1.kinds.cafe;
    const cv = document.createElement('canvas');
    cv.width = kind.cw * scale;
    cv.height = kind.ch * scale;
    cv.className = 'px';
    const drawIt = () => {
      const ctx = cv.getContext('2d')!;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = false;
      return i1.draw(ctx, av, 'cafe', pose, 0, kind.ax * scale, kind.ay * scale, {
        dir: 'down',
        scale,
        smooth: false,
      });
    };
    if (!drawIt()) i1.ready(av, 'cafe').then(drawIt, () => {});
    return cv;
  }

  function Ce() {
    const sex = g1.st.sex;
    const tiers = s1.tiers;
    const cur = L1(_.me.tier);
    const curIdx = tiers.indexOf(cur);
    const next = tiers[curIdx + 1];
    ha().innerHTML =
      '<div class="card tiercard"><div class="tierhero" id="tp-tierHero"></div><div class="tierinfo"><div class="note">' +
      B(T.tierCurrent()) +
      '</div><b class="tiername">' +
      B(P1(cur, sex)) +
      '</b><div class="note">' +
      B(cultivationTierDesc(cur.id)) +
      '</div><div class="note" style="margin-top:4px">' +
      B(T.tierTotalMerit()) +
      ' <b>' +
      H(_.me.total) +
      '</b></div>' +
      (next
        ? '<div class="bar" style="margin-top:4px"><i style="width:' +
          Math.min(100, ((_.me.total - cur.min) / (next.min - cur.min)) * 100) +
          '%"></i><span>' +
          B(_.me.total >= next.min ? T.tierNeedRank1() : T.tierLeft(next.min - _.me.total)) +
          ' → ' +
          B(P1(next, sex)) +
          '</span></div>'
        : '') +
      (cur.id === 'trutri'
        ? '<button class="btn btn-gold" id="tp-abbotBtn" style="margin-top:6px">' + B(T.tierSitAbbot()) + '</button>'
        : '<div class="note" style="margin-top:4px">' + T.tierWeekAbbot(_.abbot ? B(_.abbot.name) : null) + '</div>') +
      '</div></div><div class="ladder" id="tp-ladder"></div><div class="note">' +
      T.tierFooterNote(tiers[tiers.length - 1].min) +
      '</div>';

    y('#tp-tierHero').appendChild(T1(g1.av, 'gassho', 2));
    const ladder = y('#tp-ladder');
    tiers.forEach((t: any, idx: number) => {
      const rung = document.createElement('div');
      rung.className = 'rung' + (t.id === cur.id ? ' on' : idx < curIdx ? ' done' : '');
      rung.appendChild(T1(Q1(sex, t.id, g1.st), 'idle', 1));
      const req = t.weekTop ? T.tierReqWeekTop(t.min) : t.min ? T.tierReqMin(t.min) : T.tierReqStart();
      rung.insertAdjacentHTML(
        'beforeend',
        '<div><b>' +
          B(P1(t, sex)) +
          '</b> <span class="chip ' +
          (t.id === cur.id ? 'gold' : idx < curIdx ? 'green' : '') +
          '">' +
          B(t.id === cur.id ? T.tierBadgeCur() : idx < curIdx ? T.tierBadgeDone() : req) +
          '</span><div class="note">' +
          B(cultivationTierDesc(t.id)) +
          '</div></div>',
      );
      ladder.appendChild(rung);
    });
    y('#tp-abbotBtn')?.addEventListener('click', () => {
      R1({ k: 'abbot' });
      if (!wn()) qn();
    });
  }

  let M1: 'week' | 'total' = 'week';
  let U1: any = null;
  let Z1 = 0;

  async function ce() {
    const drawBoard = () => {
      if (on !== 'rank') return;
      const rows = U1 && U1.type === M1 ? U1.rows : null;
      const meRow = U1 && U1.type === M1 ? U1.me : null;
      ha().innerHTML =
        '<div class="subtabs" role="tablist">' +
        [
          ['week', T.rankWeek()],
          ['total', T.rankTotal()],
        ]
          .map(([k, lb]) => '<button class="subtab" role="tab" data-rt="' + k + '" aria-selected="' + (M1 === k) + '">' + B(lb) + '</button>')
          .join('') +
        '</div>' +
        (meRow ? '<div class="rank me"><span class="no">' + (meRow.rank || '—') + '</span><span>' + B(T.rankYou()) + '</span><span class="sc">' + H(meRow.score) + '</span></div>' : '') +
        '<div class="ranklist">' +
        (rows
          ? rows.length
            ? rows
                .map(
                  (r: any) =>
                    '<div class="rank ' +
                    (r.me ? 'me' : '') +
                    '"><span class="no ' +
                    (r.rank <= 3 ? 'm' + r.rank : '') +
                    '">' +
                    r.rank +
                    '</span><span>' +
                    B(r.name) +
                    '<span class="tt">' +
                    B(P1(L1(r.tier), r.sex || 'm')) +
                    '</span></span><span class="sc">' +
                    H(r.score) +
                    '</span></div>',
                )
                .join('')
            : '<div class="note" style="padding:8px">' + B(T.rankEmpty()) + '</div>'
          : '<div class="note" style="padding:8px">' + B(T.loading()) + '</div>') +
        '</div>' +
        (M1 === 'week' ? '<div class="note">' + B(T.rankWeekNote()) + '</div>' : '');
    };
    drawBoard();
    if (!U1 || U1.type !== M1 || Date.now() - Z1 > 30_000) {
      const reqType = M1;
      try {
        const res = await apiCall('temple/board?type=' + reqType);
        if (reqType !== M1) return;
        U1 = res;
        Z1 = Date.now();
        drawBoard();
      } catch (err: any) {
        if (on === 'rank' && reqType === M1) ha().insertAdjacentHTML('beforeend', '<div class="note">' + B(err?.message || T.errBoardFail()) + '</div>');
      }
    }
  }

  function setViewMenuOpen(open: boolean) {
    viewMenuOpen = open;
    const menu = y('#tp-viewMenu');
    if (menu) menu.hidden = !viewMenuOpen;
    const btn = y('#tp-hideNamesBtn');
    if (btn) btn.setAttribute('aria-expanded', String(viewMenuOpen));
  }

  function syncHideNamesBtn() {
    const btn = y('#tp-hideNamesBtn');
    if (!btn) return;
    const hiddenCount = (hideOtherNames ? 1 : 0) + (hidePrayers ? 1 : 0) + (hideNpcLines ? 1 : 0);
    const anyHidden = hiddenCount > 0;
    btn.setAttribute('aria-pressed', String(anyHidden));
    btn.setAttribute('aria-expanded', String(viewMenuOpen));
    btn.setAttribute('aria-label', T.viewBtnTitle());
    btn.title = T.viewBtnTitle();
    btn.innerHTML =
      (anyHidden
        ? '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M2.2 1.1L1.1 2.2l2.1 2.1C1.9 5.3 1 6.7 1 8c0 2.5 3.1 4.8 7 4.8 1.3 0 2.6-.3 3.7-.8l2.1 2.1 1.1-1.1L2.2 1.1zm5.8 9.9c-2.6 0-4.9-1.5-5.3-3 .3-.8 1-1.6 1.9-2.2l1.2 1.2A2.5 2.5 0 0 0 8 10.5c.4 0 .8-.1 1.1-.3l1.2 1.2c-.7.3-1.5.5-2.3.5zm0-7.8c2.6 0 4.9 1.5 5.3 3-.2.7-.8 1.4-1.6 2l1.1 1.1C14.2 8.4 15 7.2 15 6c0-2.5-3.1-4.8-7-4.8-1 0-2 .2-2.9.5l1.3 1.3c.5-.1 1.1-.2 1.6-.2z"/></svg>'
        : '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M8 3.2C4.1 3.2 1 5.5 1 8s3.1 4.8 7 4.8 7-2.3 7-4.8-3.1-4.8-7-4.8zm0 7.8c-2.6 0-4.9-1.5-5.3-3 .4-1.5 2.7-3 5.3-3s4.9 1.5 5.3 3c-.4 1.5-2.7 3-5.3 3zm0-5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>') +
      '<span>' +
      B(T.viewBtnLabel()) +
      '</span>' +
      (anyHidden ? '<b class="tp-view-badge">' + hiddenCount + '</b>' : '');

    const menu = y('#tp-viewMenu');
    if (!menu) return;
    menu.hidden = !viewMenuOpen;
    const items: Record<string, { label: string; checked: boolean }> = {
      names: { label: T.viewOptNames(), checked: hideOtherNames },
      prayers: { label: T.viewOptPrayers(), checked: hidePrayers },
      npc: { label: T.viewOptNpc(), checked: hideNpcLines },
    };
    for (const [k, info] of Object.entries(items)) {
      const row = menu.querySelector('[data-view-toggle="' + k + '"]');
      if (!row) continue;
      row.setAttribute('aria-checked', String(info.checked));
      const lb = row.querySelector('.tp-view-lb');
      if (lb) lb.textContent = info.label;
    }
  }

  function pe() {
    G();
    g.addEventListener('click', C1);
    $!.addEventListener('pointerdown', (ev: any) => {
      initAudio();
      if (viewMenuOpen && !ev.target?.closest?.('#tp-viewMenu, #tp-hideNamesBtn')) {
        setViewMenuOpen(false);
      }
    });
    $!.querySelector('[data-close]')!.addEventListener('click', st);
    K('.emo').forEach((b) => b.addEventListener('click', () => ve(b.dataset.emo)));
    K('.tab').forEach((t) => t.addEventListener('click', () => Cn(t.dataset.tab)));
    y('#tp-sheetClose').addEventListener('click', qn);
    y('#tp-soundBtn').setAttribute('aria-pressed', String(c1));
    y('#tp-soundBtn').addEventListener('click', (ev: any) => {
      c1 = !c1;
      ev.currentTarget.setAttribute('aria-pressed', String(c1));
      try {
        localStorage.setItem('ttc-temple-sound', c1 ? '1' : '0');
      } catch {}
      initAudio();
      syncAudioGains();
      if (c1) sfx.mo(1);
    });
    y('#tp-helpBtn').addEventListener('click', Zt);
    y('#tp-musicBtn').setAttribute('aria-pressed', String(l1));
    y('#tp-musicBtn').addEventListener('click', (ev: any) => {
      l1 = !l1;
      ev.currentTarget.setAttribute('aria-pressed', String(l1));
      try {
        localStorage.setItem('ttc-temple-music', l1 ? '1' : '0');
      } catch {}
      initAudio();
      syncAudioGains();
    });
    syncHideNamesBtn();
    y('#tp-hideNamesBtn').addEventListener('click', (ev: any) => {
      ev.stopPropagation();
      setViewMenuOpen(!viewMenuOpen);
    });
    y('#tp-viewMenu').addEventListener('click', (ev: any) => {
      ev.stopPropagation();
      const row = ev.target?.closest?.('[data-view-toggle]');
      if (!row) return;
      const key = row.dataset.viewToggle;
      if (key === 'names') {
        hideOtherNames = !hideOtherNames;
        try {
          localStorage.setItem('ttc-temple-hide-names', hideOtherNames ? '1' : '0');
        } catch {}
        syncHideNamesBtn();
        ft(T.hideNamesFeed(hideOtherNames));
      } else if (key === 'prayers') {
        hidePrayers = !hidePrayers;
        try {
          localStorage.setItem('ttc-temple-hide-prayers', hidePrayers ? '1' : '0');
        } catch {}
        syncHideNamesBtn();
        ft(T.hidePrayersFeed(hidePrayers));
      } else if (key === 'npc') {
        hideNpcLines = !hideNpcLines;
        try {
          localStorage.setItem('ttc-temple-hide-npc', hideNpcLines ? '1' : '0');
        } catch {}
        syncHideNamesBtn();
        ft(T.hideNpcFeed(hideNpcLines));
      }
    });
    y('#tp-sheetBody').addEventListener('click', (ev: any) => {
      const offerBtn = ev.target.closest('[data-offer]');
      if (offerBtn) {
        const offer = C.offering(offerBtn.dataset.offer);
        if (!offer) return;
        if (offer.price >= C.CONFIRM_OFFER_FROM) {
          Bt(
            T.offerConfirmTitle(),
            'nhang3',
            T.offerConfirmBody(B(offeringName(offer.id, offer.name)), offer.price, offer.merit, shopMoney() - offer.price),
            [
              { label: T.btnCancel(), cls: 'btn-gray' },
              { label: T.offerBtnPaid(offer.price), cls: 'btn-red', fn: () => wa(offer) },
            ],
          );
        } else {
          wa(offer);
        }
        return;
      }
      const donateBtn = ev.target.closest('[data-donate]');
      if (donateBtn) return Ho(+donateBtn.dataset.donate);
      const rankTab = ev.target.closest('[data-rt]');
      if (rankTab) {
        M1 = rankTab.dataset.rt;
        Rn();
      }
    });
    $!.addEventListener('keydown', (ev: KeyboardEvent) => {
      ev.stopPropagation();
      if (ev.key !== 'Escape') return;
      const modalRoot = y('#tp-modalRoot');
      if (modalRoot.innerHTML) modalRoot.innerHTML = '';
      else if (viewMenuOpen) setViewMenuOpen(false);
      else if (on && !wn()) qn();
      else st();
    });
    window.addEventListener(
      'keydown',
      (ev: KeyboardEvent) => {
        if (!n1 || ev.key !== 'Escape') return;
        ev.preventDefault();
        ev.stopPropagation();
        const modalRoot = y('#tp-modalRoot');
        if (modalRoot && modalRoot.innerHTML) modalRoot.innerHTML = '';
        else if (viewMenuOpen) setViewMenuOpen(false);
        else if (on && !wn()) qn();
        else st();
      },
      true,
    );
  }

  let K1_obj: any = null;
  let Qe: any = null;

  function ye() {
    if (n1) return;
    if (!bridge()?.hasShop()) return;
    if (!isLoggedIn()) {
      ttcCloud?.bridge?.notify?.(T.errNeedLogin(), 'info');
      return;
    }
    if (shopLevel() < C.OPEN_LEVEL) {
      ttcCloud?.bridge?.notify?.(T.errLockedLevel(C.OPEN_LEVEL), 'info');
      return;
    }
    F = window.ChuaArt;
    e1 = window.ChuaSim;
    f1 = window.ChuaIcons;
    i1 = window.TEMPLE_HD_AVATAR;
    s1 = window.TEMPLE_AVATAR_SETS;
    if (!F || !e1 || !f1 || !i1 || !s1) return;
    ensureOwnerAvatarItem();
    if (!$) buildDom();
    syncStaticDomLang();
    try { (window as any).__TTC_OVERLAY_SYNC?.prepareOpen?.('temple'); } catch {}
    n1 = true;
    templeBackend.setActive(true);
    $!.hidden = false;
    document.body.classList.add('temple-open');
    bridge()?.setTemplePause(true);
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
    initAudio();
    syncAudioGains();
    ($!.querySelector('[data-close]') as HTMLElement | null)?.focus({ preventScroll: true });

    const waitEl = $!.querySelector('[data-wait]') as HTMLElement;
    if (Qe) Qe.el.remove();
    Qe = window.TempleIntro ? window.TempleIntro.play($) : null;
    waitEl.hidden = !!Qe;
    setTimeout(() => {
      if (n1) sfx.smallBell(0.5);
    }, 350);

    templeBackend.clearStaleZen();
    templeSessionId++;
    refreshSeq++;
    appliedRefreshSeq = refreshSeq;
    const enterNow = se();
    lastOffersDay = dayKeyVN(enterNow);
    lastMeritDay = lastOffersDay;
    lastMeritWeek = weekKeyVN(enterNow);
    _ = Object.assign(templeBackend.getLocalSnapshot(), { localOnly: true });
    J = 0;
    U1 = null;
    Z1 = 0;
    Fe.clear();
    He.clear();
    ke = false;
    dt = '';
    O1();
    m1();
    lt();
    xe();
    hn();
    if (window.TempleFun) {
      try {
        if (!K1_obj) K1_obj = window.TempleFun.create(W1());
        K1 = K1_obj;
        K1.reset();
      } catch (err) {
        console.warn('temple fun', err);
        K1 = null;
      }
    }
    const finishIntro = () => {
      e1.buildGrid(De());
      const introRef = Qe;
      if (introRef) {
        introRef.finish().then(() => {
          if (Qe === introRef) Qe = null;
        });
      } else {
        waitEl.hidden = true;
      }
    };
    const introFailSafe = setTimeout(finishIntro, 4000);
    refreshState(true).then(() => {
      clearTimeout(introFailSafe);
      finishIntro();
    });

    clearInterval(O);
    O = setInterval(() => {
      if (n1 && !document.hidden) refreshState(false, false);
    }, 20_000);
    clearInterval(q);
    q = setInterval(Re, 1000);
    jt = performance.now();
    if (!I) I = requestAnimationFrame(renderFrame);
    if (wn()) Cn('offer');
    setTimeout(() => ft(T.welcomeFeed()), 400);
  }

  let zenTicking = false;
  function Re() {
    if (!n1) return;
    if (Et && q1() && vt && !zenTicking && performance.now() - vt >= 60_000) {
      zenTicking = true;
      vt += 60_000;
      apiCall('temple/zen', { action: 'tick' })
        .then((res) => {
          if (!n1) return;
          if (res && _) {
            applyMeritSnapshotToUi(res, res.merit || 0);
            if (res.merit && g1) {
              y1(g1.x, g1.y - 18, T.meritFloat(res.merit), '#ffd977');
            }
            lt();
            hn();
            Rn();
          }
        })
        .catch(() => {})
        .finally(() => {
          zenTicking = false;
        });
    }
    syncLocalOffersToUi();
    hn();
    xe();
    h.update();
    if (on === 'offer' && _) {
      const now = se();
      if (Iu(now) !== Bu) Rn();
      else {
        C.OFFERINGS.forEach((o) => {
          const st = du(o, now);
          if (st.k !== 'cd') return;
          const txt = $!.querySelector('[data-cd="' + o.id + '"]');
          const bar = $!.querySelector('[data-cdbar="' + o.id + '"]') as HTMLElement | null;
          if (txt) txt.textContent = m(st.left!);
          if (bar) bar.style.width = Math.max(0, 100 - (st.left! / st.total!) * 100) + '%';
        });
      }
    }
    if (h1.filter((a) => a.anon).length < 4 && A(0.15)) fe();
  }

  function st() {
    if (!n1) return;
    templeSessionId++;
    refreshSeq++;
    appliedRefreshSeq = refreshSeq;
    if (Qe) {
      Qe.el.remove();
      Qe = null;
    }
    templeBackend.setActive(false);
    ut();
    templeBackend.clearPresence();
    n1 = false;
    $!.hidden = true;
    document.body.classList.remove('temple-open');
    clearInterval(O);
    clearInterval(q);
    if (I) cancelAnimationFrame(I);
    I = 0;
    h.stop();
    syncAudioGains();
    if (!(window as any).__TTC_HOME?.isHouseOpen?.()) {
      bridge()?.setTemplePause(false);
    }
    if (Ge) {
      Ge.remove();
      Ge = null;
    }
    setViewMenuOpen(false);
    y('#tp-modalRoot').innerHTML = '';
    schedulePlaceHub();
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }

  /* ---------- Nút nổi "CHÙA TÂM AN" ở sạp (né HUD, Arcade & App LẹLẹ) ---------- */
  function hasVisibleEl(sel: string) {
    try {
      const els = document.querySelectorAll(sel);
      for (let i = 0; i < els.length; i++) {
        if ((els[i] as HTMLElement).offsetHeight > 0) return true;
      }
    } catch {}
    return false;
  }

  function hasVisibleFixedOverlay() {
    try {
      const vw = window.innerWidth || 0;
      const vh = window.innerHeight || 0;
      if (vw <= 0 || vh <= 0) return false;
      const els = document.querySelectorAll('#app [style*="fixed"], body > [style*="fixed"]');
      for (let i = 0; i < els.length; i++) {
        const el = els[i] as HTMLElement;
        if (el.hidden || el.offsetHeight <= 0 || el.offsetWidth <= 0) continue;
        if (el.style.position !== 'fixed') continue;
        if (
          el.id === 'temple-hub' ||
          el.id === 'temple-root' ||
          el.id === 'hl-arcade' ||
          el.id === 'dq-chip' ||
          el.id === 'rq-chip' ||
          el.id === 'dq-ev' ||
          el.id === 'rq-ev' ||
          el.id === 'dq-remind' ||
          el.id === 'rq-remind' ||
          el.classList.contains('vp-debug')
        ) {
          continue;
        }
        const cs = window.getComputedStyle(el);
        if (cs.pointerEvents === 'none' || cs.visibility === 'hidden' || cs.display === 'none') continue;
        const r = el.getBoundingClientRect();
        if (r.width >= vw * 0.7 && r.height >= vh * 0.7) return true;
      }
    } catch {}
    return false;
  }

  function placeHub() {
    if (!hubBtn) return;
    const playing = !!bridge()?.hasShop();
    if (n1 && (!playing || !isUnlocked())) st();
    // Nút Đi chùa đã được gom vào menu tiện ích ba chấm (...) ở góc dưới bên phải giao diện tiệm
    hubBtn.hidden = true;
    if (hubBtn.parentElement) hubBtn.remove();
  }

  function schedulePlaceHub() {
    if (hubRaf) return;
    hubRaf = requestAnimationFrame(() => {
      hubRaf = 0;
      placeHub();
    });
  }

  function syncHubLang() {
    if (!hubBtn) return;
    hubBtn.title = T.hubTitle();
    const bEl = hubBtn.querySelector('.th-txt b');
    const sEl = hubBtn.querySelector('.th-txt small');
    if (bEl) bEl.textContent = T.templeNameUpper();
    if (sEl) sEl.textContent = T.hubSub();
    try {
      const st = templeBackend.loadMe();
      const turns = C.fortuneTurns(st.today, st.fortuneUsed);
      const dot = hubBtn.querySelector('#th-dot') as HTMLElement | null;
      if (dot) {
        dot.hidden = turns <= 0;
        dot.textContent = turns > 0 ? T.hubDotLabel(turns) : T.hubDotDefault();
      }
    } catch {}
  }

  function initHub() {
    if (hubBtn) return;
    hubBtn = document.createElement('button');
    hubBtn.type = 'button';
    hubBtn.id = 'temple-hub';
    hubBtn.hidden = true;
    hubBtn.title = T.hubTitle();
    const templeIconSrc = window.ChuaIcons ? window.ChuaIcons.url('temple', 2) : '';
    hubBtn.innerHTML =
      '<span class="th-ic" aria-hidden="true"><img src="' +
      templeIconSrc +
      '" alt=""></span>' +
      '<span class="th-txt"><b>' +
      B(T.templeNameUpper()) +
      '</b><small>' +
      B(T.hubSub()) +
      '</small></span>' +
      '<span class="th-dot" id="th-dot" hidden>' +
      B(T.hubDotDefault()) +
      '</span>';

    try {
      const keepNotInert = () => {
        if (hubBtn && hubBtn.inert) hubBtn.inert = false;
      };
      new MutationObserver(keepNotInert).observe(hubBtn, { attributes: true, attributeFilter: ['inert'] });
      keepNotInert();
    } catch {}

    try {
      new MutationObserver(() => {
        syncHubLang();
        syncStaticDomLang();
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    } catch {}

    hubBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!n1) ye();
    });

    window.addEventListener('resize', schedulePlaceHub);
    window.addEventListener('orientationchange', schedulePlaceHub);
    window.addEventListener('ttc:event-chip-layout', schedulePlaceHub);
    setInterval(() => {
      if (document.hidden) return;
      placeHub();
    }, 1000);

    try {
      const appRoot = document.getElementById('app');
      if (appRoot) new MutationObserver(schedulePlaceHub).observe(appRoot, { childList: true, subtree: true });
      if (document.body) new MutationObserver(schedulePlaceHub).observe(document.body, { childList: true });
    } catch {}

    document.addEventListener('visibilitychange', () => {
      if (!n1) return;
      if (document.hidden) ut();
      else {
        templeBackend.setActive(true);
        if (g1 && g1.task && g1.task.k === 'sit' && q1()) mt();
        void refreshState(false, true);
      }
    });

    window.addEventListener('pagehide', (e) => {
      if (!n1 || e.persisted) return;
      templeBackend.setActive(false);
      templeBackend.clearPresence();
    });

    schedulePlaceHub();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHub);
  else initHub();

  window.NetcoTemple = {
    open: ye,
    close: st,
    isOpen: () => n1,
    isUnlocked: () => isUnlocked(),
    getOpenLevel: () => C.OPEN_LEVEL,
    getFortuneTurns: () => {
      try {
        const st = templeBackend.loadMe();
        return Math.max(0, Number(C.fortuneTurns(st.today, st.fortuneUsed)) || 0);
      } catch {
        return 0;
      }
    },
    qa: {
      fun: () => K1,
      step(steps = 1, stepMs = 33) {
        for (let i = 0; i < steps && n1; i++) {
          const nextNow = jt + stepMs;
          cancelAnimationFrame(I);
          I = 0;
          renderFrame(nextNow);
        }
      },
      state: () => _,
      player: () => g1 && { x: g1.x, y: g1.y, tier: g1.tier, pose: g1.pose, task: g1.task && g1.task.k },
    },
  };
})();
