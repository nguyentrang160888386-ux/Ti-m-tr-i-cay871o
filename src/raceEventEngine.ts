// Bộ điều phối Sự kiện Đua Thú Vui Nhộn (20:00) cho Tiệm Bán Trái Cây Sài Gòn
// Tương thích 100% với race-v1.js (Launcher) và /race/live.html + live.js (Khung trường đua trực tiếp)
// Hỗ trợ đồng bộ nhiều người chơi qua Firebase Realtime Database (serverEvent/race_{day}, serverEvent/race_hall, serverEvent/race_streaks)

import { getDatabase, limitToLast, query, ref } from 'firebase/database';
import { rtdbTrackedOnValue, rtdbTrackedSet, rtdbTrackedUpdate, ttcCloud } from './firebaseCloud';
import { grantTrustedFruit } from './homeUI';
import { WORKER_API_BASE, claimRaceRewardsApi, placeRaceBetApi } from './workerApi';

const VN_OFFSET_MS = 7 * 3600000;
const ROUNDS = 3;
const TICKETS = 3;
const PLACES = 3;
const LANES = 10;
const DEFAULT_START_HM = '20:00';
const DEFAULT_ROUND_MS = 355000; // 180s cược + 5s xuất phát + 150s đua + 20s kết quả
const LOBBY_LEAD_MS = 10 * 60000; // 19:50
const WINDOW_BEFORE_MS = 15 * 60000;
const WINDOW_AFTER_MS = 25 * 60000;

// Định mức thưởng chuẩn theo bản gốc tiemnetco.com, quy đổi sang đơn vị Fruit 🍓 của Tiệm Bán Trái Cây Sài Gòn
const PLACE_BASE = [800, 300, 150, 100, 80];
const REWARD_PLACES = 5;
const CONSOLATION = 60;
const MULT_MAX = 6;
const XIEN_MIN = 4000;
const XIEN_MAX = 12000;
const ROUND_CAP = 10000;
const DAILY_CAP = ROUND_CAP * 3 + XIEN_MAX * 3;
const STREAK_STEP = 100;
const STREAK_MAX = 7;
const KING_BONUS = 1000;

interface ThemeDef {
  id: string;
  name: string;
  animal: string;
  move: string;
  names: string[];
  gags: Array<[string, 'stall' | 'boost']>;
}

const THEMES: ThemeDef[] = [
  {
    id: 'vit',
    name: 'Đua Vịt Sông Quê',
    animal: 'vịt',
    move: 'swim',
    names: ['Vịt Bầu', 'Vịt Xiêm', 'Quạc Quạc', 'Mỏ Vàng', 'Vịt Lội Ngược', 'Bé Lông Tơ', 'Vịt Chạy Deadline', 'Vịt Không Quay'],
    gags: [['lan', 'stall'], ['banhmi', 'stall'], ['quac', 'boost']],
  },
  {
    id: 'cho',
    name: 'Đua Chó Hẻm Nhỏ',
    animal: 'chó',
    move: 'run',
    names: ['Lu Lu', 'Mực Hẻm', 'Vàng Ươm', 'Bông Xù', 'Ki Ki', 'Đốm Lắm Chuyện', 'Cún Ăn Vụng', 'Phốc Sóc'],
    gags: [['bong', 'stall'], ['ngui', 'stall'], ['vaydui', 'boost']],
  },
  {
    id: 'ngua',
    name: 'Đua Ngựa Vượt Rào',
    animal: 'ngựa',
    move: 'gallop',
    names: ['Xích Thố Cỏ', 'Gió Lộng', 'Bạch Mã', 'Ô Long', 'Chiến Mã Sài Gòn', 'Ngựa Ô', 'Hí Hí', 'Nước Kiệu'],
    gags: [['co', 'stall'], ['hi', 'stall'], ['phi', 'boost']],
  },
  {
    id: 'bo',
    name: 'Đua Bò Ruộng Lúa',
    animal: 'bò',
    move: 'run',
    names: ['Bò Vàng', 'Bò Sữa Nhỏ', 'Mooo Mooo', 'Bê Con', 'Bò Lạc', 'Sừng Cong', 'Bò Bía', 'Bò Khô'],
    gags: [['gam', 'stall'], ['mooo', 'stall'], ['hoang', 'boost']],
  },
  {
    id: 'heo',
    name: 'Đua Heo Ụt Ịt',
    animal: 'heo',
    move: 'run',
    names: ['Ụt Ịt', 'Heo Mập', 'Bé Hồng', 'Heo Đất', 'Ỉn Con', 'Heo Quay Lại', 'Lợn Lành', 'Heo Nhảy Dù'],
    gags: [['bun', 'stall'], ['dua', 'stall'], ['lan', 'boost']],
  },
  {
    id: 'ga',
    name: 'Đua Gà Chạy Bộ',
    animal: 'gà',
    move: 'run',
    names: ['Gà Ri', 'Gà Tre', 'Ò Ó O', 'Gà Mái Mơ', 'Chíp Chíp', 'Gà Công Nghiệp', 'Gà Chọi Hiền', 'Gà Bông'],
    gags: [['trung', 'stall'], ['thoc', 'stall'], ['bay', 'boost']],
  },
  {
    id: 'rua',
    name: 'Đua Rùa Thần Tốc',
    animal: 'rùa',
    move: 'crawl',
    names: ['Rùa Tên Lửa', 'Mai Vàng', 'Rùa Ngủ Gật', 'Cụ Rùa', 'Rùa Lướt', 'Rùa Biển', 'Mai Xanh', 'Rùa Chậm Mà Chắc'],
    gags: [['ngu', 'stall'], ['lat', 'stall'], ['truot', 'boost']],
  },
  {
    id: 'meo',
    name: 'Đua Mèo Mái Nhà',
    animal: 'mèo',
    move: 'run',
    names: ['Mướp', 'Miu Lười', 'Tam Thể', 'Mèo Mun', 'Bé Cam', 'Mèo Mập', 'Sữa Tươi', 'Mèo Ngái Ngủ'],
    gags: [['buom', 'stall'], ['ngu', 'stall'], ['phong', 'boost']],
  },
  {
    id: 'ech',
    name: 'Đua Ếch Lá Sen',
    animal: 'ếch',
    move: 'hop',
    names: ['Ộp Ộp', 'Ếch Xanh', 'Nhái Bén', 'Cóc Tía', 'Ếch Lá Sen', 'Nhảy Xa', 'Lưỡi Dài', 'Bé Ộp'],
    gags: [['ruoi', 'stall'], ['te', 'stall'], ['nhay', 'boost']],
  },
  {
    id: 'cua',
    name: 'Đua Cua Bò Ngang',
    animal: 'cua',
    move: 'side',
    names: ['Cua Đồng', 'Ghẹ Xanh', 'Càng To', 'Cua Ngang', 'Cua Hoàng Đế', 'Cáy Nhỏ', 'Cua Lột', 'Kẹp Kẹp'],
    gags: [['kep', 'stall'], ['chui', 'stall'], ['ngang', 'boost']],
  },
];

const ADJ = [
  'Tốc Độ', 'Ngủ Gật', 'Lắm Mồm', 'Mập Ú', 'Tí Hon', 'Bá Đạo', 'Hên Xui', 'Lười Biếng',
  'Siêng Năng', 'Chảnh Chọe', 'Ăn Hại', 'Trùm Cuối', 'Bé Bự', 'Lầy Lội', 'Cute Phô Mai',
  'Đi Lạc', 'Xì Tin', 'Nhanh Nhảu', 'Hay Quên', 'Tia Chớp', 'Đậu Hũ', 'Bánh Bao', 'Trà Sữa',
  'Mì Tôm', 'Hột Vịt Lộn',
];

const MUTATIONS: Record<string, ['stall' | 'boost', string]> = {
  set: ['stall', 'top'],
  chuoi: ['stall', 'tophalf'],
  ho: ['stall', 'top1'],
  gio: ['boost', 'back'],
  tat: ['boost', 'last'],
  nam: ['boost', 'mid'],
  ong: ['boost', 'rand'],
};
const MUT_IDS = Object.keys(MUTATIONS);
const SEGS = 30;

function vnDay(ms: number): string {
  const d = new Date(ms + VN_OFFSET_MS);
  return (
    String(d.getUTCFullYear()) +
    String(d.getUTCMonth() + 1).padStart(2, '0') +
    String(d.getUTCDate()).padStart(2, '0')
  );
}

function dayLabel(day: string): string {
  return `${day.slice(6, 8)}/${day.slice(4, 6)}`;
}

function vnTimeLabel(ms: number): string {
  const d = new Date(ms + VN_OFFSET_MS);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function prevDay(day: string): string {
  const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8)) - 86400000);
  return (
    String(d.getUTCFullYear()) +
    String(d.getUTCMonth() + 1).padStart(2, '0') +
    String(d.getUTCDate()).padStart(2, '0')
  );
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(s: string): number {
  let h = 2166136261 >>> 0;
  for (const c of String(s)) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function themeById(id: string): ThemeDef | null {
  return THEMES.find((t) => t.id === id) || null;
}

type RaceLang = 'vi' | 'en' | 'id';

function getRaceLang(): RaceLang {
  try {
    const dl = typeof document !== 'undefined' ? document.documentElement.lang : '';
    const raw = (typeof localStorage !== 'undefined' ? localStorage.getItem('tiemtraicay.lang') : '') || dl || 'vi';
    if (raw === 'en') return 'en';
    if (raw === 'id' || raw === 'fr') return 'id';
  } catch {}
  return 'vi';
}

const THEME_TITLE_I18N: Record<string, { en: string; id: string }> = {
  vit: { en: 'Duck River Race', id: 'Balap Bebek Sungai' },
  cho: { en: 'Alley Dog Dash', id: 'Balap Anjing Gang' },
  ngua: { en: 'Steeplechase Horse', id: 'Balap Kuda Rintangan' },
  bo: { en: 'Paddy Cow Sprint', id: 'Balap Sapi Sawah' },
  heo: { en: 'Oink Piggy Dash', id: 'Balap Babi Gemoy' },
  ga: { en: 'Barnyard Chicken Run', id: 'Balap Ayam Kampung' },
  rua: { en: 'Turbo Turtle Race', id: 'Balap Kura-Kura Turbo' },
  meo: { en: 'Rooftop Cat Dash', id: 'Balap Kucing Atap' },
  ech: { en: 'Lotus Frog Hop', id: 'Balap Katak Teratai' },
  cua: { en: 'Sideways Crab Dash', id: 'Balap Kepiting Pantai' },
};

function themeTitle(id: string): string {
  const th = themeById(id);
  const lang = getRaceLang();
  if (lang !== 'vi' && THEME_TITLE_I18N[id]) {
    return THEME_TITLE_I18N[id][lang];
  }
  return th ? th.name : id;
}

function dayIndex(day: string): number {
  return Math.floor(Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8)) / 86400000);
}

function themesFor(day: string): string[] {
  const order = shuffle(
    THEMES.map((t) => t.id),
    rng(hashSeed('race-themes-v1')),
  );
  const n = order.length;
  const baseDay = day.slice(0, 8);
  const extraShift = day.length > 8 ? hashSeed(day) % n : 0;
  const base = dayIndex(baseDay) * ROUNDS + extraShift;
  return Array.from({ length: ROUNDS }, (_, r) => order[(base + r) % n]);
}

function namesFor(themeId: string): string[] {
  const th = themeById(themeId) || THEMES[0];
  const sp = th.animal[0].toUpperCase() + th.animal.slice(1);
  return [...th.names, ...ADJ.map((a) => `${sp} ${a}`)].filter((x, i, a) => a.indexOf(x) === i);
}

function racersFor(day: string, r: number, themeId: string, n = LANES) {
  const pick = shuffle(namesFor(themeId), rng(hashSeed(`race-names:${day}:${r}`))).slice(0, n);
  return pick.map((name, i) => ({ lane: i, no: i + 1, name }));
}

function makeStrengths(rand: () => number, n = LANES): number[] {
  const w = Array.from({ length: n }, () => Math.round((0.7 + Math.pow(rand(), 2.2) * 4.3) * 100) / 100);
  w[Math.floor(rand() * n)] = Math.round((4.2 + rand() * 1.2) * 100) / 100;
  return w;
}

function placeProbs(w: number[]): number[][] {
  const n = w.length;
  const P = Array.from({ length: n }, () => [0, 0, 0]);
  const rec = (used: number, depth: number, prob: number, rest: number) => {
    if (depth === PLACES) return;
    for (let i = 0; i < n; i++) {
      if (used & (1 << i)) continue;
      const p = (prob * w[i]) / rest;
      P[i][depth] += p;
      rec(used | (1 << i), depth + 1, p, rest - w[i]);
    }
  };
  rec(0, 0, 1, w.reduce((a, b) => a + b, 0));
  return P;
}

function formStars(w: number[]): number[] {
  const s = w.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]);
  const out = Array(w.length);
  s.forEach(([, i], k) => {
    out[i] = Math.max(1, 5 - Math.floor((k * 5) / w.length));
  });
  return out;
}

function multsFrom(w: number[]): number[] {
  return placeProbs(w).map((p) => Math.round(Math.min(MULT_MAX, Math.max(1, 0.2 / Math.max(p[0], 1e-6))) * 10) / 10);
}

const r10 = (x: number) => Math.round(x / 10) * 10;

function payTable(w: number[]): number[][] {
  return multsFrom(w).map((m) => PLACE_BASE.map((b) => r10(b * m)));
}

function xienOf(prodMult: number): number {
  return Math.round(Math.min(XIEN_MAX, Math.max(XIEN_MIN, (XIEN_MIN * prodMult) / 2)) / 1000) * 1000;
}

function drawOrder(w: number[], rand: () => number): number[] {
  const left = w.map((x, i) => [x, i]);
  const out: number[] = [];
  while (left.length) {
    const tot = left.reduce((a, b) => a + b[0], 0);
    let u = rand() * tot;
    let j = 0;
    for (; j < left.length - 1; j++) {
      u -= left[j][0];
      if (u < 0) break;
    }
    out.push(left[j][1]);
    left.splice(j, 1);
  }
  return out;
}

function makeScript(themeId: string, order: number[], rand: () => number, opts: { hot?: number[] } = {}) {
  const th = themeById(themeId) || THEMES[0];
  const n = order.length;
  const fin = Array<number>(n);
  let tt = 0.86 + rand() * 0.04;
  fin[order[0]] = tt;
  tt += rand() < 0.5 ? 0.002 + rand() * 0.004 : 0.006 + rand() * 0.012;
  if (n > 1) fin[order[1]] = tt;
  tt += 0.003 + rand() * 0.014;
  if (n > 2) fin[order[2]] = tt;
  const avg = (0.96 - tt) / Math.max(1, n - 3);
  for (let p = 3; p < n; p++) {
    tt += avg * (0.4 + rand() * 1.2);
    fin[order[p]] = Math.min(0.965, tt);
  }

  const SP: number[][] = [];
  const gags: Array<{ lane: number; id: string; kind: 'stall' | 'boost'; t0: number; t1: number }> = [];
  const ev: Array<{ id: string; kind: 'stall' | 'boost'; t0: number; t1: number; lanes: number[]; hot?: number }> = [];

  for (let lane = 0; lane < n; lane++) {
    const place = order.indexOf(lane);
    const sp = Array.from({ length: SEGS }, () => 0.6 + rand() * 0.8);
    const ph = rand() * 6.28;
    const amp = 0.35 + rand() * 0.35;
    const fq = 0.25 + rand() * 0.15;
    for (let s = 0; s < SEGS; s++) sp[s] *= 1 + amp * Math.sin(ph + s * fq);
    if (place === 0 && rand() < 0.6) {
      for (let s = 3; s < 9; s++) sp[s] *= 0.55;
      for (let s = SEGS - 6; s < SEGS; s++) sp[s] *= 1.45;
    }
    if (place === n - 1 && rand() < 0.6) {
      for (let s = 0; s < 5; s++) sp[s] *= 1.6;
    }
    if (place === 1 || place === 2) {
      for (let s = SEGS - 4; s < SEGS; s++) sp[s] *= 1.3;
    }
    SP.push(sp);
  }

  const T = (l: number) => fin[l];
  const prog = (l: number, t: number) => {
    const sp = SP[l];
    const Tl = T(l);
    if (t >= Tl) return 1;
    const x = (t / Tl) * SEGS;
    const s = Math.floor(x);
    let a = 0;
    let tot = 0;
    for (let k = 0; k < SEGS; k++) {
      tot += sp[k];
      if (k < s) a += sp[k];
    }
    return (a + sp[s] * (x - s)) / tot;
  };
  const segOf = (l: number, t: number) => Math.min(SEGS - 1, Math.floor((t / T(l)) * SEGS));
  const ranked = (t: number) =>
    [...Array(n).keys()].filter((l) => t < T(l)).sort((a, b) => prog(b, t) - prog(a, t));
  const hit = (l: number, t: number, kind: 'stall' | 'boost', len = 1) => {
    const s = segOf(l, t);
    for (let k = s; k < Math.min(SEGS, s + len); k++) SP[l][k] *= kind === 'stall' ? 0.03 : 2.6;
    return s;
  };

  const winT = T(order[0]);
  for (const l of (opts.hot || []).filter((l) => l >= 0 && l < n && order.indexOf(l) >= 3).slice(0, 2)) {
    const tE = winT * (0.84 + rand() * 0.08);
    for (let tries = 0; tries < 4; tries++) {
      const s = segOf(l, tE);
      for (let k = 0; k < s; k++) SP[l][k] *= 1.35;
      const r = ranked(tE);
      if (r[0] === l) break;
    }
    const s = hit(l, tE, 'stall', 3);
    const id = ['set', 'chuoi', 'ho'][Math.floor(rand() * 3)];
    ev.push({ id, kind: 'stall', t0: (T(l) * s) / SEGS, t1: (T(l) * (s + 3)) / SEGS, lanes: [l], hot: 1 });
  }

  const M = 5 + Math.floor(rand() * 3);
  const times: number[] = [];
  for (let k = 0; k < M; k++) times.push(k < 2 ? winT * (0.66 + rand() * 0.26) : winT * (0.08 + rand() * 0.6));
  times.sort((a, b) => a - b);
  let lastId = '';
  for (const tE of times) {
    let id = MUT_IDS[Math.floor(rand() * MUT_IDS.length)];
    if (id === lastId) id = MUT_IDS[(MUT_IDS.indexOf(id) + 1) % MUT_IDS.length];
    lastId = id;
    const [kind, who] = MUTATIONS[id];
    const r = ranked(tE);
    if (r.length < 3) continue;
    const pickN = (arr: number[], k: number) => shuffle(arr, rand).slice(0, k);
    const tg =
      who === 'top'
        ? r.slice(0, 1 + Math.floor(rand() * 2))
        : who === 'top1'
          ? r.slice(0, 1)
          : who === 'tophalf'
            ? pickN(r.slice(0, Math.ceil(r.length / 2)), 2 + Math.floor(rand() * 3))
            : who === 'back'
              ? r.slice(-Math.max(2, Math.floor(r.length * 0.3)))
              : who === 'last'
                ? r.slice(-1 - Math.floor(rand() * 2))
                : who === 'mid'
                  ? pickN(r.slice(2, -2), 1)
                  : pickN(r, 3 + Math.floor(rand() * 2));
    if (!tg.length) continue;
    const len = kind === 'stall' ? (id === 'set' ? 2 : 1) : 2;
    let t0 = 1;
    let t1 = 0;
    for (const l of tg) {
      const s = hit(l, tE, kind, len);
      t0 = Math.min(t0, (T(l) * s) / SEGS);
      t1 = Math.max(t1, (T(l) * (s + len)) / SEGS);
    }
    ev.push({ id, kind, t0, t1, lanes: tg });
  }

  for (let lane = 0; lane < n; lane++) {
    const sp = SP[lane];
    const nG = 2 + Math.floor(rand() * 3);
    const Tl = T(lane);
    for (let g = 0; g < nG; g++) {
      const [id, kind] = th.gags[Math.floor(rand() * th.gags.length)];
      const seg = 1 + Math.floor(rand() * (SEGS - 2));
      if (sp[seg] < 0.2 || sp[seg] > 2) continue;
      sp[seg] = kind === 'stall' ? 0.05 : sp[seg] * 2.2;
      gags.push({
        lane,
        id,
        kind,
        t0: Math.round(((Tl * seg) / SEGS) * 1000) / 1000,
        t1: Math.round(((Tl * (seg + 1)) / SEGS) * 1000) / 1000,
      });
    }
  }

  const lanes = SP.map((sp, l) => {
    const Tl = T(l);
    const tot = sp.reduce((a, b) => a + b, 0);
    let acc = 0;
    const knots: Array<[number, number]> = [[0, 0]];
    for (let s = 0; s < SEGS; s++) {
      acc += sp[s];
      knots.push([
        Math.round(((Tl * (s + 1)) / SEGS) * 10000) / 10000,
        s === SEGS - 1 ? 1 : Math.round((acc / tot) * 10000) / 10000,
      ]);
    }
    return knots;
  });

  gags.sort((a, b) => a.t0 - b.t0);
  const r3 = (x: number) => Math.round(x * 1000) / 1000;
  return {
    lanes,
    gags,
    ev: ev.map((e) => ({ ...e, t0: r3(e.t0), t1: r3(e.t1) })).sort((a, b) => a.t0 - b.t0),
    fin: fin.map((x) => Math.round(x * 10000) / 10000),
    seed: Math.floor(rand() * 2147483647),
  };
}

function pickError(tickets: Array<[number, number]>, lane: number, n = LANES): string {
  const lang = getRaceLang();
  if (!Number.isInteger(lane) || lane < 0 || lane >= n) {
    return lang === 'en' ? 'Invalid racer' : lang === 'id' ? 'Pembalap tidak valid' : 'Tay đua không hợp lệ';
  }
  if (tickets.length >= TICKETS) {
    return lang === 'en'
      ? 'You used all 3 tickets for this round'
      : lang === 'id'
        ? '3 tiket ronde ini sudah terpakai'
        : 'Bạn đã dùng hết 3 vé của đợt này';
  }
  if (tickets.some((k) => k[0] === lane)) {
    return lang === 'en'
      ? 'You already picked this racer'
      : lang === 'id'
        ? 'Kamu sudah memilih pembalap ini'
        : 'Bạn đã đặt con này rồi';
  }
  return '';
}

function settlePicks(
  tickets: Array<[number, number]>,
  order: number[],
  pay: number[][],
  mult: number[],
) {
  const res = tickets.map(([lane]) => {
    const place = order.indexOf(lane) + 1;
    const top = place >= 1 && place <= REWARD_PLACES;
    const coupon = Math.round(top ? pay[lane][place - 1] : CONSOLATION);
    return { lane, place, win: top, coupon };
  });
  const wins = res.filter((x) => x.win).length;
  const all3 = tickets.length === TICKETS && res.every((x) => x.place >= 1 && x.place <= 3);
  const jackpot = all3 ? Math.round(xienOf(res.reduce((a, b) => a * mult[b.lane], 1))) : 0;
  const raw = res.reduce((a, b) => a + b.coupon, 0);
  const coupon = Math.min(ROUND_CAP, raw) + jackpot;
  return { tickets: res, wins, all3, jackpot, coupon };
}

const streakBonus = (k: number) => (k > 0 ? STREAK_STEP * Math.min(STREAK_MAX, k) : 0);

function defaultStartAt(day: string, hm = DEFAULT_START_HM): number {
  const [H, M] = hm.split(':').map((x) => parseInt(x, 10));
  return Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8), H - 7, M, 0);
}

function buildTimeline(day: string, startAt: number, round = DEFAULT_ROUND_MS) {
  const betMs = Math.round((round * 180) / 355);
  const gateMs = Math.round((round * 5) / 355);
  const raceMs = Math.round((round * 150) / 355);
  const resultMs = round - betMs - gateMs - raceMs;
  const endAt = startAt + ROUNDS * round;
  return {
    day,
    startAt,
    round,
    betMs,
    gateMs,
    raceMs,
    resultMs,
    endAt,
    lobbyFrom: startAt - LOBBY_LEAD_MS,
    windowFrom: startAt - WINDOW_BEFORE_MS,
    windowUntil: Math.max(startAt + WINDOW_AFTER_MS, endAt + 120000),
  };
}

interface RoundPreData {
  r: number;
  theme: string;
  racers: Array<{ lane: number; no: number; name: string }>;
  strengths: number[];
  stars: number[];
  mult: number[];
  pay: number[][];
  course: number;
  order: number[];
}

interface RtdbRacePlayer {
  n?: string;
  u?: number;
  st?: number;
  b?: Record<number, number[]>;
}

interface HallDayEntry {
  day: string;
  label: string;
  top: Array<{ uid?: string; name: string; coupon: number; streak?: number; king?: boolean }>;
  updatedAt?: number;
}

class RaceEventEngine {
  private sockets = new Set<any>();
  private tickTimer: ReturnType<typeof setInterval> | null = null;

  private currentDay = '';
  private customStartAt = 0;
  private customRoundMs = DEFAULT_ROUND_MS;

  private roundPreCache = new Map<string, RoundPreData>();
  private roundScriptCache = new Map<string, any>();

  private myBets: Record<number, Array<[number, number]>> = { 0: [], 1: [], 2: [] };
  private myCheerRound = -1;
  private myCheers = Array(LANES).fill(0);
  private prevStreak = 0;
  private streakLoadedForDay = '';
  private streakRtdbFetchedDay = '';
  private streakRecordedDay = '';

  private rtdbPlayers: Record<string, RtdbRacePlayer> = {};
  private playersFetchDay = '';
  private playersFetchInFlight: Promise<void> | null = null;
  private lastPlayersFetchAt = 0;
  private midBetFetchedRounds = new Set<number>();
  private postLockFetchedRounds = new Set<number>();
  private midBetJitterTimer: ReturnType<typeof setTimeout> | null = null;
  private postLockJitterTimer: ReturnType<typeof setTimeout> | null = null;
  private cleanedOldRaceDaysDone = false;

  private profileSyncedDay = '';
  private pendingBetSyncDay = '';
  private pendingBetSyncRounds = new Set<number>();
  private betFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private betInFlightKeys = new Set<string>();
  private claimInFlight: Promise<{ applied: boolean; fruit: number }> | null = null;

  private rtdbChatUnsub: (() => void) | null = null;
  private chatDay = '';
  private deliveredChatKeys = new Set<string>();
  private chatInitialized = false;
  private recentChats: Array<{ k: string; n: string; x: string; king?: boolean }> = [];
  private lastChatSentAt = 0;

  private overlayActive = false;
  private pageHidden = false;
  private hideDisconnectTimer: ReturnType<typeof setTimeout> | null = null;

  private hallDays: HallDayEntry[] = [];
  private hallFetchedAt = 0;
  private hallSyncedDay = '';
  private hallBackupTimer: ReturnType<typeof setTimeout> | null = null;
  private adminSaveHallDays = new Map<string, number>();

  private lastPoolsSig = '';
  private seenBetFeeds = new Set<string>();
  private lastViewerCount = -1;

  private lastAuthUid = '';
  private lastOverrideSig = '';

  private socketStates = new WeakMap<
    any,
    {
      sentRound: number;
      lockSent: boolean;
      raceSent: boolean;
      resultSent: boolean;
      resultSending: boolean;
      finalSent: boolean;
      finalSending: boolean;
      chatLogSent: boolean;
    }
  >();

  private pendingAdminUrlTest = false;

  constructor() {
    this.initFetchInterceptor();
    this.initHudSync();
    this.initVisibilityLifecycle();
    this.lastAuthUid = ttcCloud?.user?.uid || '';
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('raceTest') === '1') {
          this.pendingAdminUrlTest = true;
        }
      } catch {}
    }
    try {
      ttcCloud.subscribe(() => this.onCloudUpdated());
      this.onCloudUpdated();
    } catch {}
  }

  private getActiveAdminOverride(nowMs: number): {
    active: boolean;
    id: string;
    startAt: number;
    roundMs: number;
    saveHall: boolean;
    updatedAt: number;
  } | null {
    const ov = ttcCloud?.raceEventOverride;
    if (!ov || !ov.active || !ov.id || !(ov.startAt > 0)) return null;
    const roundMs = ov.roundMs >= 20000 ? ov.roundMs : DEFAULT_ROUND_MS;
    const endAt = ov.startAt + ROUNDS * roundMs;
    if (nowMs >= endAt + 10 * 60 * 1000) return null;
    return { ...ov, roundMs, saveHall: Boolean(ov.saveHall) };
  }

  private onCloudUpdated() {
    const authUid = ttcCloud?.user?.uid || '';
    if (this.pendingAdminUrlTest && ttcCloud?.isCurrentUserAdmin?.()) {
      this.pendingAdminUrlTest = false;
      setTimeout(() => this.startTestMatch(8, 75), 1200);
    }
    const authChanged = authUid !== this.lastAuthUid;
    if (authChanged) {
      this.lastAuthUid = authUid;
      this.streakLoadedForDay = '';
      this.streakRtdbFetchedDay = '';
      this.streakRecordedDay = '';
      this.profileSyncedDay = '';
      this.hallFetchedAt = 0;
      this.lastPlayersFetchAt = 0;
      if (this.hallBackupTimer) {
        clearTimeout(this.hallBackupTimer);
        this.hallBackupTimer = null;
      }
      if (!authUid) {
        this.cleanupChatListener();
        this.rtdbPlayers = {};
      } else {
        if (this.currentDay) {
          this.loadPrevStreakLocalOnly(this.currentDay);
          if (this.sockets.size > 0) {
            void this.fetchStreakFromRtdb(this.currentDay);
            if (this.isUiVisible()) {
              this.ensureChatListener(this.currentDay);
              void this.fetchPlayersSnapshot(this.currentDay, true);
            }
          }
        }
        if (typeof window !== 'undefined') {
          try {
            window.dispatchEvent(new CustomEvent('netco:race-claim-now'));
          } catch {}
        }
      }
    }

    const ov = ttcCloud?.raceEventOverride;
    const sig =
      ov && ov.active
        ? `1:${ov.id}:${ov.startAt}:${ov.roundMs || DEFAULT_ROUND_MS}:${ov.saveHall ? 1 : 0}`
        : `0:${ov?.updatedAt || 0}`;
    const prevSig = this.lastOverrideSig;
    const ovChanged = sig !== prevSig;
    if (ovChanged) {
      this.lastOverrideSig = sig;
      if (prevSig !== '') {
        this.roundPreCache.clear();
        this.roundScriptCache.clear();
      }
    }

    if (
      typeof window !== 'undefined' &&
      (authChanged || (ovChanged && (prevSig !== '' || (ov && ov.active))))
    ) {
      try {
        window.dispatchEvent(new CustomEvent('netco:race-override', { detail: { sig, authUid } }));
      } catch {}
    }
  }

  public getServerNow(): number {
    try {
      const t = ttcCloud?.getServerNow?.();
      if (typeof t === 'number' && t > 1700000000000) return t;
    } catch {}
    return Date.now();
  }

  private isLoggedIn(): boolean {
    return Boolean(ttcCloud?.user?.uid);
  }

  private hasActiveShop(): boolean {
    try {
      const has = (ttcCloud as any)?.bridge?.hasActiveShop?.();
      if (typeof has === 'boolean') return has;
    } catch {}
    return true;
  }

  private isEligible(): boolean {
    return this.isLoggedIn() && this.hasActiveShop();
  }

  private getEligibilityReason(): string {
    const lang = getRaceLang();
    if (!this.isLoggedIn()) {
      return lang === 'en'
        ? 'Please log in to place tickets & claim rewards.'
        : lang === 'id'
          ? 'Masuk akun dulu untuk pasang tiket & klaim hadiah.'
          : 'Vui lòng đăng nhập tài khoản để đặt vé & nhận thưởng.';
    }
    if (!this.hasActiveShop()) {
      return lang === 'en'
        ? 'Enter your shop first to place tickets & claim rewards.'
        : lang === 'id'
          ? 'Masuk ke tokomu dulu untuk pasang tiket & klaim hadiah.'
          : 'Vào tiệm trước để đặt vé & nhận thưởng.';
    }
    return '';
  }

  private getMyUid(): string {
    return ttcCloud?.user?.uid || 'local_player';
  }

  private getMyShopName(): string {
    try {
      const info = (ttcCloud as any)?.bridge?.getShopInfo?.();
      if (info?.shopName) return String(info.shopName).trim().slice(0, 24);
    } catch {}
    return ttcCloud?.user?.displayName || 'Tiệm Trái Cây';
  }

  private getSchedule(nowMs: number) {
    if (this.customStartAt > 0) {
      const day = vnDay(this.customStartAt);
      return { ...buildTimeline(day, this.customStartAt, this.customRoundMs), isAdminOverride: false, saveHall: false };
    }
    const adminOv = this.getActiveAdminOverride(nowMs);
    if (adminOv) {
      const baseDay = vnDay(adminOv.startAt);
      const day = `${baseDay}_adm_${adminOv.id}`;
      const tl = buildTimeline(day, adminOv.startAt, adminOv.roundMs);
      if (adminOv.saveHall) {
        this.adminSaveHallDays.set(day, adminOv.startAt);
      }
      const immediateFrom = Math.min(tl.lobbyFrom, adminOv.updatedAt > 0 ? adminOv.updatedAt : nowMs);
      return {
        ...tl,
        lobbyFrom: immediateFrom,
        windowFrom: Math.min(tl.windowFrom, immediateFrom - 60000),
        isAdminOverride: true,
        saveHall: adminOv.saveHall,
      };
    }
    const day = vnDay(nowMs);
    const startAt = defaultStartAt(day, DEFAULT_START_HM);
    return {
      ...buildTimeline(day, startAt, DEFAULT_ROUND_MS),
      isAdminOverride: false,
      saveHall: true,
    };
  }

  private rtdbDayKey(dayStr: string): string {
    return this.customStartAt > 0 ? `${dayStr}_test` : dayStr;
  }

  private isUiVisible(): boolean {
    return this.sockets.size > 0 && this.overlayActive && !this.pageHidden;
  }

  private hasAnyBets(): boolean {
    return [0, 1, 2].some((r) => (this.myBets[r] || []).length > 0);
  }

  private loadDayStorage(dayStr: string) {
    if (this.currentDay === dayStr) return;
    this.flushPendingBets();
    this.cleanupChatListener();
    if (this.hallBackupTimer) {
      clearTimeout(this.hallBackupTimer);
      this.hallBackupTimer = null;
    }
    if (this.midBetJitterTimer) {
      clearTimeout(this.midBetJitterTimer);
      this.midBetJitterTimer = null;
    }
    if (this.postLockJitterTimer) {
      clearTimeout(this.postLockJitterTimer);
      this.postLockJitterTimer = null;
    }
    this.currentDay = dayStr;
    this.myBets = { 0: [], 1: [], 2: [] };
    this.myCheerRound = -1;
    this.myCheers = Array(LANES).fill(0);
    this.rtdbPlayers = {};
    this.playersFetchDay = '';
    this.playersFetchInFlight = null;
    this.lastPlayersFetchAt = 0;
    this.midBetFetchedRounds.clear();
    this.postLockFetchedRounds.clear();
    this.profileSyncedDay = '';
    this.pendingBetSyncDay = '';
    this.pendingBetSyncRounds.clear();
    this.seenBetFeeds.clear();
    this.deliveredChatKeys.clear();
    this.chatInitialized = false;
    this.recentChats = [];
    this.chatDay = '';
    this.lastPoolsSig = '';
    this.lastViewerCount = -1;
    this.socketStates = new WeakMap();

    try {
      const betsKey = this.customStartAt > 0 ? `ttc_race_bets_${dayStr}_test` : `ttc_race_bets_${dayStr}`;
      const raw = localStorage.getItem(betsKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (const r of [0, 1, 2]) {
            const arr = parsed[r];
            if (Array.isArray(arr)) {
              this.myBets[r] = arr
                .filter((x: any) => Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < LANES)
                .slice(0, TICKETS);
            }
          }
        }
      }
    } catch {}

    this.loadPrevStreakLocalOnly(dayStr);
    if (this.isUiVisible()) {
      this.ensureChatListener(dayStr);
    }
  }

  private saveDayBets(endAtMs?: number) {
    if (!this.currentDay) return;
    try {
      const betsKey =
        this.customStartAt > 0
          ? `ttc_race_bets_${this.currentDay}_test`
          : `ttc_race_bets_${this.currentDay}`;
      localStorage.setItem(betsKey, JSON.stringify(this.myBets));
      const hasAny = this.hasAnyBets();
      if (hasAny && this.customStartAt === 0) {
        if (endAtMs && this.currentDay.includes('_adm_')) {
          localStorage.setItem(`ttc_race_end_${this.currentDay}`, String(Math.floor(endAtMs)));
        }
        const listRaw = localStorage.getItem('ttc_race_unsettled_days');
        const list: string[] = listRaw ? JSON.parse(listRaw) : [];
        if (Array.isArray(list) && !list.includes(this.currentDay)) {
          list.push(this.currentDay);
          localStorage.setItem('ttc_race_unsettled_days', JSON.stringify(list.slice(-14)));
        }
      }
    } catch {}
  }

  private applyStreakRecord(baseDay: string, rec: any) {
    if (!rec || typeof rec !== 'object') return;
    const lastDay = String(rec.lastDay || '');
    const streak = Math.max(0, Math.floor(Number(rec.streak) || 0));
    if (lastDay === baseDay) {
      const p = rec.prevStreak != null ? Number(rec.prevStreak) : Math.max(0, streak - 1);
      this.prevStreak = Math.max(0, Math.floor(Number.isFinite(p) ? p : 0));
    } else if (lastDay === prevDay(baseDay)) {
      this.prevStreak = streak;
    } else {
      this.prevStreak = 0;
    }
  }

  private loadPrevStreakLocalOnly(dayStr: string) {
    const baseDay = dayStr.slice(0, 8);
    if (this.streakLoadedForDay === baseDay) return;
    this.streakLoadedForDay = baseDay;
    this.prevStreak = 0;
    try {
      const localRaw = localStorage.getItem('ttc_race_streak');
      if (localRaw) this.applyStreakRecord(baseDay, JSON.parse(localRaw));
    } catch {}
  }

  private async fetchStreakFromRtdb(dayStr: string): Promise<void> {
    const baseDay = dayStr.slice(0, 8);
    if (!this.isLoggedIn() || this.streakRtdbFetchedDay === baseDay) return;
    this.streakRtdbFetchedDay = baseDay;
    try {
      const db = getDatabase();
      const uid = this.getMyUid();
      const val = await this.readRtdbOnce(ref(db, `serverEvent/race_streaks/${uid}`), 3500);
      if (val && typeof val === 'object') {
        this.applyStreakRecord(baseDay, val);
        try {
          localStorage.setItem('ttc_race_streak', JSON.stringify(val));
        } catch {}
      }
    } catch {}
  }

  private recordPlayedStreak(dayStr: string) {
    if (this.customStartAt > 0 || dayStr.includes('_adm_')) return;
    if (this.streakRecordedDay === dayStr) return;
    this.streakRecordedDay = dayStr;
    const prev = this.prevStreak;
    const nextStreak = prev + 1;
    const rec = { lastDay: dayStr, prevStreak: prev, streak: nextStreak };
    try {
      localStorage.setItem('ttc_race_streak', JSON.stringify(rec));
    } catch {}
    // Lưu ý: serverEvent/race_streaks/{uid} được ghi độc quyền bởi Cloudflare Worker trong /api/race/bet
  }

  private readRtdbOnce(dbRef: any, timeoutMs = 5000): Promise<any> {
    return new Promise((resolve) => {
      let settled = false;
      let unsub: (() => void) | null = null;
      const timer = setTimeout(() => finish(undefined), timeoutMs);
      const finish = (val: any) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (unsub) {
          try {
            unsub();
          } catch {}
          unsub = null;
        }
        resolve(val);
      };
      try {
        unsub = rtdbTrackedOnValue(
          dbRef,
          (snap) => {
            const val = snap.val();
            setTimeout(() => finish(val), 0);
          },
          () => setTimeout(() => finish(undefined), 0),
        );
      } catch {
        finish(undefined);
      }
    });
  }

  private async ensureHallLoaded(force = false): Promise<HallDayEntry[]> {
    const t = Date.now();
    if (!force && this.hallDays.length > 0 && t - this.hallFetchedAt < 300000) {
      return this.hallDays;
    }
    this.hallFetchedAt = t;
    if (!this.isLoggedIn()) {
      return this.hallDays;
    }
    try {
      const db = getDatabase();
      const val = await this.readRtdbOnce(query(ref(db, 'serverEvent/race_hall'), limitToLast(12)));
      if (val && typeof val === 'object') {
        const list: HallDayEntry[] = [];
        for (const [k, entry] of Object.entries<any>(val)) {
          if (!entry || typeof entry !== 'object' || !Array.isArray(entry.top)) continue;
          const day = String(entry.day || k);
          if (!/^\d{8}(?:_adm_[A-Za-z0-9_]+)?$/.test(day)) continue;
          list.push({
            day,
            label: String(entry.label || dayLabel(day.slice(0, 8))),
            top: entry.top.slice(0, 5).map((x: any) => {
              const rawCp = Math.max(0, Math.round(Number(x.coupon) || 0));
              const normCp = rawCp > 68000 ? Math.round(rawCp / 100) : rawCp;
              return {
                uid: x.uid ? String(x.uid) : undefined,
                name: String(x.name || 'Tiệm Trái Cây').slice(0, 24),
                coupon: normCp,
                streak: Math.max(0, Math.floor(Number(x.streak) || 0)),
                king: !!x.king,
              };
            }),
            updatedAt: Number(entry.updatedAt) || 0,
          });
        }
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0) || b.day.localeCompare(a.day));
        this.hallDays = list.slice(0, 7);
      }
    } catch {}
    return this.hallDays;
  }

  private getLastKing() {
    for (const d of this.hallDays) {
      if (d.day === this.currentDay) continue;
      const k = d.top.find((x) => x.king) || d.top[0];
      if (k && k.coupon > 0) {
        return { day: d.day, name: k.name, coupon: k.coupon, uid: k.uid };
      }
    }
    return null;
  }

  private isReigningKing(uid: string): boolean {
    const lk = this.getLastKing();
    return Boolean(lk && lk.uid && lk.uid === uid);
  }

  private getRoundPreData(dayStr: string, r: number): RoundPreData {
    const key = `${dayStr}:${r}`;
    const hit = this.roundPreCache.get(key);
    if (hit) return hit;

    const themes = themesFor(dayStr);
    const theme = themes[r] || THEMES[0].id;
    const racers = racersFor(dayStr, r, theme, LANES);
    const strengths = makeStrengths(rng(hashSeed(`ttc-race-pre:${dayStr}:${r}`)), LANES);
    const stars = formStars(strengths);
    const mult = multsFrom(strengths);
    const pay = payTable(strengths);
    const course = hashSeed(`ttc-race-course:${dayStr}:${r}`);
    const order = drawOrder(strengths, rng(hashSeed(`ttc-race-order:${dayStr}:${r}`)));

    const data: RoundPreData = { r, theme, racers, strengths, stars, mult, pay, course, order };
    this.roundPreCache.set(key, data);
    return data;
  }

  private getRoundScript(dayStr: string, r: number, _pools?: number[]) {
    const key = `${dayStr}:${r}`;
    const hit = this.roundScriptCache.get(key);
    if (hit) return hit;

    const pre = this.getRoundPreData(dayStr, r);
    // Chọn cố định top 2 tay đua có sức mạnh/sao cao nhất (giống nhau 100% trên mọi thiết bị)
    // để kịch bản tốc độ & bẫy khớp tuyệt đối giữa tất cả người chơi, không bị lệch do khác thời điểm tải pools.
    const hot = pre.strengths
      .map((str, lane) => ({ str, lane }))
      .sort((a, b) => b.str - a.str || a.lane - b.lane)
      .slice(0, 2)
      .map((x) => x.lane);

    const script = makeScript(pre.theme, pre.order, rng(hashSeed(`ttc-race-script:${dayStr}:${r}`)), { hot });
    this.roundScriptCache.set(key, script);
    return script;
  }

  private getAllPlayersMap(playersOverride?: Record<string, RtdbRacePlayer>): Record<string, RtdbRacePlayer> {
    const map: Record<string, RtdbRacePlayer> = {};
    const src = playersOverride || this.rtdbPlayers;
    for (const [uid, p] of Object.entries(src)) {
      if (uid && p && typeof p === 'object') {
        map[uid] = p;
      }
    }
    const myUid = this.getMyUid();
    if (this.isEligible()) {
      const existing = map[myUid] || {};
      const myB: Record<number, number[]> = {};
      for (const r of [0, 1, 2]) {
        const lanes = (this.myBets[r] || []).map((x) => x[0]);
        if (lanes.length > 0) myB[r] = lanes;
      }
      map[myUid] = {
        ...existing,
        n: this.getMyShopName(),
        st: this.prevStreak,
        b: myB,
      };
    }
    return map;
  }

  private getRoundPoolsAndBettors(r: number, playersMap?: Record<string, RtdbRacePlayer>) {
    const pools = Array(LANES).fill(0);
    let bettors = 0;
    const map = playersMap || this.getAllPlayersMap();
    for (const rp of Object.values(map)) {
      const lanes = rp?.b?.[r];
      if (!Array.isArray(lanes) || lanes.length === 0) continue;
      bettors++;
      for (const lane of lanes) {
        if (Number.isInteger(lane) && lane >= 0 && lane < LANES) {
          pools[lane]++;
        }
      }
    }
    return { pools, bettors };
  }

  private getRoundCheers(r: number): number[] {
    if (this.myCheerRound !== r) return Array(LANES).fill(0);
    return this.myCheers.map((v) => Math.max(0, Math.floor(v || 0)));
  }

  private getViewerCount(nowMs: number): number {
    let active = 0;
    const myUid = this.getMyUid();
    for (const [uid, rp] of Object.entries(this.rtdbPlayers)) {
      if (!uid || uid === myUid || !rp) continue;
      if (nowMs - (Number(rp.u) || 0) <= 30 * 60000) active++;
    }
    return active + (this.sockets.size > 0 ? 1 : 0);
  }

  private computeRoundResult(dayStr: string, r: number, playersOverride?: Record<string, RtdbRacePlayer>) {
    const pre = this.getRoundPreData(dayStr, r);
    const map = this.getAllPlayersMap(playersOverride);
    const { bettors } = this.getRoundPoolsAndBettors(r, map);

    let winners = 0;
    const board: Array<{ uid: string; name: string; coupon: number; wins: number; tickets: number }> = [];

    for (const [uid, rp] of Object.entries(map)) {
      const lanes = rp?.b?.[r];
      if (!Array.isArray(lanes) || lanes.length === 0) continue;
      const tickets: Array<[number, number]> = lanes
        .filter((l) => Number.isInteger(l) && l >= 0 && l < LANES)
        .slice(0, TICKETS)
        .map((l) => [l, 0]);
      if (tickets.length === 0) continue;

      const settled = settlePicks(tickets, pre.order, pre.pay, pre.mult);
      if (settled.wins > 0) winners++;
      board.push({
        uid,
        name: String(rp.n || 'Tiệm Trái Cây').slice(0, 24),
        coupon: settled.coupon,
        wins: settled.wins,
        tickets: tickets.length,
      });
    }

    board.sort((a, b) => b.coupon - a.coupon || b.wins - a.wins || a.uid.localeCompare(b.uid));
    const myUid = this.getMyUid();
    const myTickets = this.myBets[r] || [];
    const me =
      this.isEligible() && myTickets.length > 0
        ? settlePicks(myTickets, pre.order, pre.pay, pre.mult)
        : null;

    return {
      r,
      order: pre.order,
      winners,
      bettors,
      me,
      top: board.filter((x) => x.coupon > 0).slice(0, 5).map((x) => ({ name: x.name, coupon: x.coupon })),
      board,
    };
  }

  private computeFinalNight(dayStr: string, playersOverride?: Record<string, RtdbRacePlayer>) {
    const map = this.getAllPlayersMap(playersOverride);
    const stats = new Map<
      string,
      { id: string; name: string; tickets: number; wins: number; raw: number; prevStreak: number }
    >();

    for (const [uid, rp] of Object.entries(map)) {
      const name = String(rp?.n || 'Tiệm Trái Cây').slice(0, 24);
      const prevSt = Math.max(0, Math.floor(Number(rp?.st) || 0));
      let tickets = 0;
      let wins = 0;
      let raw = 0;
      for (const r of [0, 1, 2]) {
        const lanes = rp?.b?.[r];
        if (!Array.isArray(lanes) || lanes.length === 0) continue;
        const pre = this.getRoundPreData(dayStr, r);
        const tks: Array<[number, number]> = lanes
          .filter((l) => Number.isInteger(l) && l >= 0 && l < LANES)
          .slice(0, TICKETS)
          .map((l) => [l, 0]);
        if (!tks.length) continue;
        const s = settlePicks(tks, pre.order, pre.pay, pre.mult);
        tickets += tks.length;
        wins += s.wins;
        raw += s.coupon;
      }
      if (tickets > 0) {
        stats.set(uid, { id: uid, name, tickets, wins, raw, prevStreak: prevSt });
      }
    }

    const rows = Array.from(stats.values()).map((x) => {
      const base = Math.min(DAILY_CAP, x.raw);
      const streak = x.tickets > 0 ? x.prevStreak + 1 : 0;
      const sBonus = streakBonus(streak);
      return {
        ...x,
        base,
        streak,
        streakBonus: sBonus,
        kingBonus: 0,
        king: false,
        coupon: base + sBonus,
      };
    });

    rows.sort((a, b) => b.base - a.base || b.wins - a.wins || a.id.localeCompare(b.id));
    const king = rows.find((r) => r.base > 0);
    if (king) {
      king.king = true;
      king.kingBonus = KING_BONUS;
      king.coupon += KING_BONUS;
    }

    return {
      bettors: rows.length,
      rows,
    };
  }

  private buildFinalPayload(nowMs: number, dayStr: string, syncSideEffects = true) {
    const { bettors, rows } = this.computeFinalNight(dayStr);
    const myUid = this.getMyUid();
    const myRow = rows.find((r) => r.id === myUid);

    let me: any = null;
    if (!this.isEligible()) {
      me = {
        coupon: 0,
        wins: 0,
        tickets: 0,
        streak: 0,
        streakBonus: 0,
        king: false,
        kingBonus: 0,
        eligible: false,
      };
    } else if (myRow && myRow.tickets > 0) {
      me = {
        coupon: myRow.coupon,
        wins: myRow.wins,
        tickets: myRow.tickets,
        streak: myRow.streak,
        streakBonus: myRow.streakBonus,
        king: myRow.king,
        kingBonus: myRow.kingBonus,
        eligible: true,
      };
    }

    if (syncSideEffects && this.isEligible() && myRow && myRow.coupon > 0) {
      const rewardKey = this.customStartAt > 0 ? `${dayStr}_test` : dayStr;
      this.queuePendingReward(rewardKey, myRow.coupon);
    }

    const isAdminDay = dayStr.includes('_adm_');
    const activeOv = isAdminDay ? this.getActiveAdminOverride(nowMs) : null;
    const ovMatchesDay = Boolean(
      activeOv && activeOv.saveHall && `${vnDay(activeOv.startAt)}_adm_${activeOv.id}` === dayStr,
    );
    const allowHallSave = !isAdminDay || this.adminSaveHallDays.has(dayStr) || ovMatchesDay;

    if (
      syncSideEffects &&
      this.customStartAt === 0 &&
      allowHallSave &&
      rows.length > 0 &&
      this.hallSyncedDay !== dayStr &&
      this.isLoggedIn()
    ) {
      const myRankIdx = rows.findIndex((r) => r.id === myUid);
      if (myRankIdx >= 0 && myRankIdx < 3) {
        this.hallSyncedDay = dayStr;
        const admStartAt =
          this.adminSaveHallDays.get(dayStr) || (ovMatchesDay && activeOv ? activeOv.startAt : nowMs);
        const entryLabel = isAdminDay
          ? `${dayLabel(dayStr.slice(0, 8))} · ${vnTimeLabel(admStartAt)}`
          : dayLabel(dayStr);
        const hallEntry: HallDayEntry = {
          day: dayStr,
          label: entryLabel,
          top: rows.slice(0, 5).map((r) => ({
            uid: r.id,
            name: r.name,
            coupon: r.coupon,
            streak: r.streak,
            king: r.king,
          })),
          updatedAt: nowMs,
        };
        const writeHall = () => {
          try {
            const db = getDatabase();
            rtdbTrackedSet(ref(db, `serverEvent/race_hall/${dayStr}`), hallEntry).catch(() => {});
            this.hallFetchedAt = 0;
          } catch {}
        };
        if (myRankIdx === 0) {
          writeHall();
        } else {
          const delayMs = myRankIdx === 1 ? 4000 : 7500;
          if (this.hallBackupTimer) clearTimeout(this.hallBackupTimer);
          this.hallBackupTimer = setTimeout(async () => {
            this.hallBackupTimer = null;
            if (!this.isLoggedIn() || this.currentDay !== dayStr) return;
            try {
              const db = getDatabase();
              const existing = await this.readRtdbOnce(ref(db, `serverEvent/race_hall/${dayStr}`), 3500);
              if (
                existing &&
                typeof existing === 'object' &&
                Array.isArray(existing.top) &&
                existing.top.length >= hallEntry.top.length
              ) {
                return;
              }
              writeHall();
            } catch {}
          }, delayMs);
        }
      }
    }

    return {
      t: 'final',
      serverNow: nowMs,
      count: this.getViewerCount(nowMs),
      bettors,
      me,
      top: rows.slice(0, 10).map((r) => ({ name: r.name, coupon: r.coupon, king: r.king })),
    };
  }

  private queuePendingReward(dayStr: string, fruit: number) {
    if (fruit <= 0) return;
    try {
      const claimKey = `ttc_race_claimed_${dayStr}`;
      if (localStorage.getItem(claimKey) === '1') return;
      const amt = Math.round(fruit);
      localStorage.setItem(
        `ttc_race_pending_reward_${dayStr}`,
        JSON.stringify({ day: dayStr, fruit: amt, coupon: amt }),
      );
    } catch {}
  }

  private cleanupExpiredRaceDays(nowMs: number) {
    if (this.cleanedOldRaceDaysDone || !this.isLoggedIn() || this.customStartAt > 0) return;
    this.cleanedOldRaceDaysDone = true;
    try {
      const db = getDatabase();
      for (let d = 4; d <= 8; d++) {
        const oldDay = vnDay(nowMs - d * 86400000);
        if (!oldDay || this.currentDay === oldDay || this.currentDay.startsWith(`${oldDay}_`)) continue;
        rtdbTrackedSet(ref(db, `serverEvent/race_${oldDay}`), null).catch(() => {});
      }
    } catch {}
  }

  private fetchPlayersSnapshot(dayStr: string, force = false): Promise<void> {
    if (!this.isLoggedIn() || !dayStr) return Promise.resolve();
    if (this.playersFetchInFlight && this.playersFetchDay === dayStr) {
      return this.playersFetchInFlight;
    }
    if (!force && this.playersFetchDay === dayStr && Date.now() - this.lastPlayersFetchAt < 15000) {
      return Promise.resolve();
    }
    this.playersFetchDay = dayStr;
    const dayKey = this.rtdbDayKey(dayStr);
    const p = (async () => {
      try {
        const db = getDatabase();
        const val = await this.readRtdbOnce(ref(db, `serverEvent/race_${dayKey}/players`), 3500);
        if (this.currentDay !== dayStr) return;
        if (val && typeof val === 'object') {
          this.rtdbPlayers = val;
          this.lastPlayersFetchAt = Date.now();
          this.broadcastLiveUpdate();
        } else if (val === null) {
          this.rtdbPlayers = {};
          this.lastPlayersFetchAt = Date.now();
          this.broadcastLiveUpdate();
        }
      } catch {}
    })().finally(() => {
      if (this.playersFetchInFlight === p) {
        this.playersFetchInFlight = null;
      }
    });
    this.playersFetchInFlight = p;
    return p;
  }

  private ensureChatListener(dayStr: string) {
    if (!this.isLoggedIn() || !dayStr || !this.isUiVisible()) return;
    if (this.rtdbChatUnsub && this.chatDay === dayStr) return;

    this.cleanupChatListener();
    if (this.chatDay !== dayStr) {
      this.chatDay = dayStr;
      this.deliveredChatKeys.clear();
      this.chatInitialized = false;
      this.recentChats = [];
    }

    try {
      const db = getDatabase();
      const dayKey = this.rtdbDayKey(dayStr);
      const chatQuery = query(ref(db, `serverEvent/race_${dayKey}/chat`), limitToLast(20));
      this.rtdbChatUnsub = rtdbTrackedOnValue(
        chatQuery,
        (snap) => {
          const val = snap.val();
          const list: Array<{ key: string; k: string; n: string; x: string; king?: boolean; ts: number }> = [];
          if (val && typeof val === 'object') {
            for (const [key, item] of Object.entries<any>(val)) {
              if (!item || typeof item !== 'object' || !item.x) continue;
              list.push({
                key,
                k: String(item.k || key.slice(-6)),
                n: String(item.n || 'Tiệm Trái Cây').slice(0, 24),
                x: String(item.x).slice(0, 80),
                king: !!item.king,
                ts: Number(item.ts) || 0,
              });
            }
          }
          list.sort((a, b) => a.ts - b.ts || a.key.localeCompare(b.key));

          if (!this.chatInitialized) {
            this.chatInitialized = true;
            this.recentChats = list.map(({ k, n, x, king }) => ({ k, n, x, king }));
            for (const item of list) this.deliveredChatKeys.add(item.key);
            for (const ws of this.sockets) {
              const st = this.socketStates.get(ws);
              if (st && !st.chatLogSent) {
                st.chatLogSent = true;
                ws._deliver({ t: 'chatlog', list: this.recentChats });
              }
            }
          } else {
            for (const item of list) {
              if (this.deliveredChatKeys.has(item.key)) continue;
              this.deliveredChatKeys.add(item.key);
              const msg = { k: item.k, n: item.n, x: item.x, king: item.king };
              this.recentChats.push(msg);
              if (this.recentChats.length > 20) this.recentChats.shift();
              for (const ws of this.sockets) {
                ws._deliver({ t: 'chat', m: msg });
              }
            }
          }
        },
        () => {},
      );
    } catch {}
  }

  private cleanupChatListener() {
    if (this.rtdbChatUnsub) {
      try {
        this.rtdbChatUnsub();
      } catch {}
      this.rtdbChatUnsub = null;
    }
  }

  private syncProfileOnceToRtdb(dayStr: string, nowMs: number) {
    if (!this.isEligible() || !dayStr || this.profileSyncedDay === dayStr || this.customStartAt > 0) return;
    this.profileSyncedDay = dayStr;
    try {
      const db = getDatabase();
      const uid = this.getMyUid();
      const dayKey = this.rtdbDayKey(dayStr);
      // Chỉ ghi tên tiệm (n) và mốc hoạt động (u) để hiển thị khán giả; vé cược (b) và chuỗi (st) do Worker ghi độc quyền
      const patch: Record<string, any> = {
        n: this.getMyShopName(),
        u: nowMs,
      };
      rtdbTrackedUpdate(ref(db, `serverEvent/race_${dayKey}/players/${uid}`), patch).catch(() => {});
    } catch {}
  }

  private flushPendingBets() {
    if (this.betFlushTimer) {
      clearTimeout(this.betFlushTimer);
      this.betFlushTimer = null;
    }
    this.pendingBetSyncRounds.clear();
  }

  public setOverlayActive(active: boolean) {
    const next = Boolean(active);
    if (this.overlayActive === next) return;
    this.overlayActive = next;
    if (!next) {
      this.flushPendingBets();
      this.cleanupChatListener();
    } else if (this.sockets.size > 0 && !this.pageHidden) {
      try {
        (ttcCloud as any)?.syncEventServerTime?.();
      } catch {}
      const nowMs = this.getServerNow();
      const sched = this.getSchedule(nowMs);
      this.loadDayStorage(sched.day);
      if (sched.startAt <= 0) return;
      this.ensureChatListener(sched.day);
      if (sched.endAt > 0 && nowMs >= sched.endAt && !this.postLockFetchedRounds.has(ROUNDS - 1)) {
        this.postLockFetchedRounds.add(ROUNDS - 1);
        const targetDay = sched.day;
        void this.fetchPlayersSnapshot(targetDay, true).then(() => {
          if (this.currentDay !== targetDay || !this.isUiVisible()) return;
          const payload = this.buildFinalPayload(this.getServerNow(), targetDay, true);
          for (const ws of this.sockets) {
            if (!ws._closed) {
              const st = this.getSocketState(ws);
              st.finalSent = true;
              ws._deliver(payload);
            }
          }
        });
      } else if (Date.now() - this.lastPlayersFetchAt > 15000) {
        void this.fetchPlayersSnapshot(sched.day, false);
      }
    }
  }

  private initVisibilityLifecycle() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    this.pageHidden = Boolean(document.hidden);
    window.addEventListener('pagehide', () => {
      this.flushPendingBets();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.flushPendingBets();
        if (!this.hideDisconnectTimer) {
          this.hideDisconnectTimer = setTimeout(() => {
            this.hideDisconnectTimer = null;
            if (document.hidden) {
              this.pageHidden = true;
              this.cleanupChatListener();
            }
          }, 5000);
        }
      } else {
        if (this.hideDisconnectTimer) {
          clearTimeout(this.hideDisconnectTimer);
          this.hideDisconnectTimer = null;
        }
        const wasHidden = this.pageHidden;
        this.pageHidden = false;
        if (wasHidden && this.isUiVisible()) {
          const nowMs = this.getServerNow();
          const sched = this.getSchedule(nowMs);
          this.loadDayStorage(sched.day);
          if (sched.startAt > 0) {
            this.ensureChatListener(sched.day);
            if (Date.now() - this.lastPlayersFetchAt > 20000) {
              void this.fetchPlayersSnapshot(sched.day, false);
            }
          }
        }
      }
    });
  }

  public attachSocket(ws: any) {
    this.sockets.add(ws);
    if (typeof window !== 'undefined') {
      const nr = (window as any).NetcoRace;
      this.overlayActive = nr ? Boolean(nr.overlayOn) : true;
    } else {
      this.overlayActive = true;
    }
    if (typeof document !== 'undefined') {
      this.pageHidden = Boolean(document.hidden);
    }

    try {
      (ttcCloud as any)?.syncEventServerTime?.();
    } catch {}
    const nowMs = this.getServerNow();
    const sched = this.getSchedule(nowMs);
    this.loadDayStorage(sched.day);
    this.cleanupExpiredRaceDays(nowMs);
    if (sched.startAt > 0 && this.isUiVisible()) {
      this.ensureChatListener(sched.day);
    }

    Promise.all([
      this.ensureHallLoaded(),
      sched.startAt > 0 ? this.fetchStreakFromRtdb(sched.day) : Promise.resolve(),
      sched.startAt > 0 ? this.fetchPlayersSnapshot(sched.day, true) : Promise.resolve(),
    ]).then(() => {
      const st = this.getSocketState(ws);
      if (ws._closed) return;
      const curNow = this.getServerNow();
      const curSched = this.getSchedule(curNow);
      if (curSched.startAt > 0 && curSched.day === sched.day) {
        if (curNow >= curSched.endAt) {
          this.postLockFetchedRounds.add(ROUNDS - 1);
        } else if (curNow >= curSched.startAt) {
          const curR = Math.min(ROUNDS - 1, Math.floor((curNow - curSched.startAt) / curSched.round));
          const lockAt = curSched.startAt + curR * curSched.round + curSched.betMs;
          const postLockDelay = Math.min(2500, Math.max(800, Math.floor(curSched.gateMs * 0.6)));
          if (curNow >= lockAt + postLockDelay) {
            this.postLockFetchedRounds.add(curR);
          }
        }
      }
      if (this.isEligible() && curSched.startAt > 0 && curNow < curSched.endAt) {
        this.syncProfileOnceToRtdb(curSched.day, curNow);
      }
      const curThemes = themesFor(curSched.day).map((id) => {
        const th = themeById(id);
        return { id, name: th ? th.name : id };
      });
      const curPhase =
        curSched.startAt <= 0 || curNow < curSched.startAt
          ? 'lobby'
          : curNow >= curSched.endAt
            ? 'ended'
            : 'live';
      const lastKing = this.getLastKing();
      ws._deliver({
        t: 'hello',
        serverNow: curNow,
        count: this.getViewerCount(curNow),
        phase: curPhase,
        me: {
          name: this.getMyShopName(),
          eligible: this.isEligible(),
          reason: this.getEligibilityReason(),
          streak: this.prevStreak,
        },
        lastKing: lastKing ? { day: lastKing.day, name: lastKing.name, coupon: lastKing.coupon } : null,
        themes: curThemes,
        startAt: curSched.startAt,
        endAt: curSched.endAt,
        rules: { rounds: ROUNDS, tickets: TICKETS },
      });
      if (this.chatInitialized && st && !st.chatLogSent) {
        st.chatLogSent = true;
        ws._deliver({ t: 'chatlog', list: this.recentChats });
      }
      this.tickSingleSocket(ws, curNow, true);
    });

    if (!this.tickTimer) {
      this.tickTimer = setInterval(() => this.onEngineTick(), 250);
    }
  }

  public detachSocket(ws: any) {
    this.sockets.delete(ws);
    if (this.sockets.size === 0) {
      this.flushPendingBets();
      if (this.tickTimer) {
        clearInterval(this.tickTimer);
        this.tickTimer = null;
      }
      if (this.hideDisconnectTimer) {
        clearTimeout(this.hideDisconnectTimer);
        this.hideDisconnectTimer = null;
      }
      if (this.midBetJitterTimer) {
        clearTimeout(this.midBetJitterTimer);
        this.midBetJitterTimer = null;
      }
      if (this.postLockJitterTimer) {
        clearTimeout(this.postLockJitterTimer);
        this.postLockJitterTimer = null;
      }
      this.cleanupChatListener();
    }
  }

  private getSocketState(ws: any) {
    let st = this.socketStates.get(ws);
    if (!st) {
      st = {
        sentRound: -1,
        lockSent: false,
        raceSent: false,
        resultSent: false,
        resultSending: false,
        finalSent: false,
        finalSending: false,
        chatLogSent: false,
      };
      this.socketStates.set(ws, st);
    }
    return st;
  }

  private onEngineTick() {
    if (this.sockets.size === 0) return;
    const nowMs = this.getServerNow();
    const sched = this.getSchedule(nowMs);
    this.loadDayStorage(sched.day);

    if (sched.startAt > 0 && nowMs >= sched.startAt && nowMs < sched.endAt) {
      const r = Math.min(ROUNDS - 1, Math.floor((nowMs - sched.startAt) / sched.round));
      const openAt = sched.startAt + r * sched.round;
      const lockAt = openAt + sched.betMs;

      if (nowMs >= lockAt && this.pendingBetSyncRounds.size > 0) {
        this.flushPendingBets();
      }

      const midAt = openAt + Math.round(sched.betMs * 0.5);
      if (
        this.isUiVisible() &&
        sched.betMs >= 30000 &&
        nowMs >= midAt &&
        nowMs < lockAt - 3000 &&
        !this.midBetFetchedRounds.has(r)
      ) {
        this.midBetFetchedRounds.add(r);
        if (Date.now() - this.lastPlayersFetchAt > 25000) {
          if (this.midBetJitterTimer) clearTimeout(this.midBetJitterTimer);
          const targetDay = sched.day;
          this.midBetJitterTimer = setTimeout(() => {
            this.midBetJitterTimer = null;
            if (this.currentDay === targetDay && this.isUiVisible()) {
              void this.fetchPlayersSnapshot(targetDay, false);
            }
          }, 150 + Math.floor(Math.random() * 1200));
        }
      }

      const postLockDelay = Math.min(2500, Math.max(800, Math.floor(sched.gateMs * 0.6)));
      if (this.isUiVisible() && nowMs >= lockAt + postLockDelay && !this.postLockFetchedRounds.has(r)) {
        this.postLockFetchedRounds.add(r);
        if (this.postLockJitterTimer) clearTimeout(this.postLockJitterTimer);
        const targetDay = sched.day;
        this.postLockJitterTimer = setTimeout(() => {
          this.postLockJitterTimer = null;
          if (this.currentDay === targetDay && this.isUiVisible()) {
            void this.fetchPlayersSnapshot(targetDay, true);
          }
        }, 100 + Math.floor(Math.random() * 1400));
      }
    }

    for (const ws of this.sockets) {
      this.tickSingleSocket(ws, nowMs, false);
    }
  }

  private tickSingleSocket(ws: any, nowMs: number, isInitial: boolean) {
    const sched = this.getSchedule(nowMs);
    this.loadDayStorage(sched.day);
    const st = this.getSocketState(ws);

    if (sched.startAt <= 0 || nowMs < sched.startAt) {
      return;
    }

    if (nowMs >= sched.endAt) {
      if ((isInitial || !st.finalSent) && !st.finalSending) {
        const needsFinalFetch =
          (this.isUiVisible() || this.hasAnyBets()) && !this.postLockFetchedRounds.has(ROUNDS - 1);
        if (needsFinalFetch && this.isLoggedIn()) {
          st.finalSending = true;
          const targetDay = sched.day;
          this.postLockFetchedRounds.add(ROUNDS - 1);
          void this.fetchPlayersSnapshot(targetDay, true).finally(() => {
            st.finalSending = false;
            if (ws._closed || st.finalSent || this.currentDay !== targetDay) return;
            st.finalSent = true;
            ws._deliver(this.buildFinalPayload(this.getServerNow(), targetDay, true));
          });
        } else {
          st.finalSent = true;
          ws._deliver(this.buildFinalPayload(nowMs, sched.day, true));
        }
      }
      return;
    }

    const rawR = Math.min(ROUNDS - 1, Math.floor((nowMs - sched.startAt) / sched.round));
    const r = st.sentRound > rawR ? st.sentRound : rawR;
    const openAt = sched.startAt + r * sched.round;
    const lockAt = openAt + sched.betMs;
    const goAt = lockAt + sched.gateMs;
    const resultAt = goAt + sched.raceMs;
    const nextAt = openAt + sched.round;

    if (isInitial || st.sentRound !== r) {
      st.sentRound = r;
      st.lockSent = false;
      st.raceSent = false;
      st.resultSent = false;
      st.resultSending = false;

      const pre = this.getRoundPreData(sched.day, r);
      const { pools, bettors } = this.getRoundPoolsAndBettors(r);
      const cheer = this.getRoundCheers(r);
      ws._deliver({
        t: 'round',
        serverNow: nowMs,
        count: this.getViewerCount(nowMs),
        r,
        total: ROUNDS,
        theme: pre.theme,
        racers: pre.racers,
        stars: pre.stars,
        mult: pre.mult,
        pay: pre.pay,
        openAt,
        lockAt,
        goAt,
        resultAt,
        nextAt,
        raceMs: sched.raceMs,
        mine: this.myBets[r] || [],
        pools,
        bettors,
        cheer,
        course: pre.course,
      });
    }

    if (nowMs >= lockAt && !st.lockSent) {
      st.lockSent = true;
      const { pools, bettors } = this.getRoundPoolsAndBettors(r);
      ws._deliver({
        t: 'lock',
        serverNow: nowMs,
        count: this.getViewerCount(nowMs),
        r,
        pools,
        bettors,
      });
    }

    if (nowMs >= lockAt && !st.raceSent) {
      st.raceSent = true;
      const { pools } = this.getRoundPoolsAndBettors(r);
      const script = this.getRoundScript(sched.day, r, pools);
      ws._deliver({
        t: 'race',
        serverNow: nowMs,
        count: this.getViewerCount(nowMs),
        r,
        goAt,
        raceMs: sched.raceMs,
        script,
      });
    }

    if (nowMs >= resultAt && !st.resultSent && !st.resultSending) {
      if (this.isUiVisible() && !this.postLockFetchedRounds.has(r) && this.isLoggedIn()) {
        st.resultSending = true;
        const targetDay = sched.day;
        this.postLockFetchedRounds.add(r);
        void this.fetchPlayersSnapshot(targetDay, true).finally(() => {
          st.resultSending = false;
          if (ws._closed || st.resultSent || st.sentRound !== r || this.currentDay !== targetDay) return;
          st.resultSent = true;
          const curNow = this.getServerNow();
          const res = this.computeRoundResult(targetDay, r);
          ws._deliver({
            t: 'result',
            serverNow: curNow,
            count: this.getViewerCount(curNow),
            r,
            order: res.order,
            winners: res.winners,
            bettors: res.bettors,
            me: res.me,
            top: res.top,
          });
        });
      } else {
        st.resultSent = true;
        const res = this.computeRoundResult(sched.day, r);
        ws._deliver({
          t: 'result',
          serverNow: nowMs,
          count: this.getViewerCount(nowMs),
          r,
          order: res.order,
          winners: res.winners,
          bettors: res.bettors,
          me: res.me,
          top: res.top,
        });
      }
    }
  }

  private broadcastLiveUpdate() {
    if (this.sockets.size === 0 || !this.currentDay) return;
    const nowMs = this.getServerNow();
    const sched = this.getSchedule(nowMs);
    if (sched.day !== this.currentDay) return;

    const r =
      sched.startAt <= 0 || nowMs < sched.startAt
        ? -1
        : nowMs >= sched.endAt
          ? -1
          : Math.min(ROUNDS - 1, Math.floor((nowMs - sched.startAt) / sched.round));

    const viewers = this.getViewerCount(nowMs);
    if (r < 0) {
      if (viewers !== this.lastViewerCount) {
        this.lastViewerCount = viewers;
        for (const ws of this.sockets) {
          ws._deliver({ t: 'live', serverNow: nowMs, count: viewers });
        }
      }
      return;
    }

    const map = this.getAllPlayersMap();
    const { pools, bettors } = this.getRoundPoolsAndBettors(r, map);
    const cheer = this.getRoundCheers(r);
    const openAt = sched.startAt + r * sched.round;
    const lockAt = openAt + sched.betMs;

    // Feed cho vé mới từ người chơi khác (chỉ hiện trong pha đặt cược, tối đa 4 vé mỗi đợt snapshot)
    const feed: Array<{ n: string; l: number }> = [];
    const myUid = this.getMyUid();
    if (nowMs < lockAt) {
      for (const [uid, rp] of Object.entries(map)) {
        if (!uid || uid === myUid || !rp) continue;
        const lanes = rp.b?.[r];
        if (!Array.isArray(lanes)) continue;
        for (const l of lanes) {
          if (!Number.isInteger(l) || l < 0 || l >= LANES) continue;
          const fKey = `${r}:${uid}:${l}`;
          if (!this.seenBetFeeds.has(fKey)) {
            this.seenBetFeeds.add(fKey);
            feed.push({ n: String(rp.n || 'Tiệm Trái Cây').slice(0, 24), l });
          }
        }
      }
    }

    const sig = `${r}|${viewers}|${bettors}|${pools.join(',')}|${cheer.join(',')}`;
    const hasChanges = sig !== this.lastPoolsSig || feed.length > 0;
    if (!hasChanges) return;
    this.lastPoolsSig = sig;
    this.lastViewerCount = viewers;

    const msg: any = {
      t: 'live',
      serverNow: nowMs,
      count: viewers,
      pools,
      bettors,
      cheer,
    };
    if (feed.length) msg.feed = feed.slice(0, 4);

    for (const ws of this.sockets) {
      ws._deliver(msg);
    }
  }

  public onSocketClientMsg(ws: any, msg: any) {
    if (!msg || typeof msg !== 'object') return;
    const nowMs = this.getServerNow();

    if (msg.t === 'ping') {
      ws._deliver({ t: 'pong', serverNow: nowMs });
      return;
    }

    if (msg.t === 'bet') {
      void this.handlePlaceBetAsync(Number(msg.r), Number(msg.lane), nowMs).then((res) => {
        const ts = this.getServerNow();
        if (res.ok) {
          ws._deliver({ t: 'ticket', serverNow: ts, mine: res.mine });
          this.broadcastLiveUpdate();
        } else {
          ws._deliver({ t: 'err', msg: res.msg, serverNow: ts });
        }
      });
      return;
    }

    if (msg.t === 'chat') {
      this.handleSendChat(ws, String(msg.x || ''), nowMs);
      return;
    }

    if (msg.t === 'cheer') {
      this.handleCheer(Number(msg.lane), nowMs);
      return;
    }

    if (msg.t === 'emo') {
      this.handleEmo(Number(msg.e), nowMs);
    }
  }

  private async handlePlaceBetAsync(
    r: number,
    lane: number,
    nowMs: number,
  ): Promise<{ ok: boolean; mine?: any; msg?: string }> {
    if (!this.isEligible()) {
      return { ok: false, msg: this.getEligibilityReason() };
    }
    const sched = this.getSchedule(nowMs);
    this.loadDayStorage(sched.day);
    const lang = getRaceLang();
    if (sched.startAt <= 0 || nowMs < sched.startAt || nowMs >= sched.endAt) {
      return {
        ok: false,
        msg:
          lang === 'en'
            ? 'Ticket time has not started or the race ended.'
            : lang === 'id'
              ? 'Belum waktunya pasang tiket atau balapan sudah selesai.'
              : 'Chưa tới giờ đặt vé hoặc buổi đua đã kết thúc.',
      };
    }
    const curR = Math.min(ROUNDS - 1, Math.floor((nowMs - sched.startAt) / sched.round));
    if (r !== curR) {
      return {
        ok: false,
        msg:
          lang === 'en'
            ? 'The race has moved to another round.'
            : lang === 'id'
              ? 'Balapan sudah pindah ke ronde lain.'
              : 'Đợt đua đã chuyển sang vòng khác.',
      };
    }
    const openAt = sched.startAt + r * sched.round;
    const lockAt = openAt + sched.betMs;
    if (nowMs >= lockAt) {
      return {
        ok: false,
        msg:
          lang === 'en'
            ? 'Tickets are locked for this round!'
            : lang === 'id'
              ? 'Tiket ronde ini sudah dikunci!'
              : 'Đã khoá cược đợt này rồi!',
      };
    }

    const mine = this.myBets[r] || [];
    const err = pickError(mine, lane, LANES);
    if (err) {
      return { ok: false, msg: err };
    }

    // Chế độ kiểm thử cục bộ của Admin: chỉ lưu trên trình duyệt, không gửi Worker
    if (this.customStartAt > 0) {
      mine.push([lane, nowMs]);
      this.myBets[r] = mine;
      this.saveDayBets(sched.endAt);
      return { ok: true, mine };
    }

    const lockKey = `${sched.day}:${r}:${lane}`;
    if (this.betInFlightKeys.has(lockKey)) {
      return {
        ok: false,
        msg:
          lang === 'en'
            ? 'Placing ticket, please wait...'
            : lang === 'id'
              ? 'Sedang memasang tiket...'
              : 'Đang xác nhận vé cược, chờ chút nhé!',
      };
    }
    this.betInFlightKeys.add(lockKey);
    try {
      const apiRes = await placeRaceBetApi({
        day: sched.day,
        r,
        lane,
        shopName: this.getMyShopName(),
      });
      if (!apiRes || !apiRes.ok) {
        const fallbackErr =
          lang === 'en'
            ? 'Could not place ticket.'
            : lang === 'id'
              ? 'Gagal memasang tiket.'
              : 'Chưa đặt được vé cược, thử lại nhé!';
        return { ok: false, msg: apiRes?.error || fallbackErr };
      }

      const srvTime = Number(apiRes.serverTime) || this.getServerNow();
      const srvLanes = Array.isArray(apiRes.lanes)
        ? apiRes.lanes.filter((x) => Number.isInteger(x) && x >= 0 && x < LANES).slice(0, TICKETS)
        : [...mine.map((x) => x[0]), lane];
      const existingAtByLane = new Map<number, number>();
      for (const [l, at] of this.myBets[r] || []) {
        existingAtByLane.set(l, at);
      }
      const nextMine: Array<[number, number]> = srvLanes.map((l) => [
        l,
        existingAtByLane.get(l) ?? srvTime,
      ]);
      this.myBets[r] = nextMine;

      if (typeof apiRes.prevStreak === 'number' && Number.isFinite(apiRes.prevStreak)) {
        this.prevStreak = Math.max(0, Math.floor(apiRes.prevStreak));
      }
      this.saveDayBets(sched.endAt);
      this.recordPlayedStreak(sched.day);

      const uid = this.getMyUid();
      const curPlayer = this.rtdbPlayers[uid] || {};
      const nextB: Record<number, number[]> = { ...(curPlayer.b || {}), [r]: srvLanes };
      this.rtdbPlayers[uid] = {
        ...curPlayer,
        n: this.getMyShopName(),
        u: srvTime,
        st: this.prevStreak,
        b: nextB,
      };
      this.profileSyncedDay = sched.day;

      return { ok: true, mine: nextMine };
    } catch {
      return {
        ok: false,
        msg:
          lang === 'en'
            ? 'Network error placing ticket.'
            : lang === 'id'
              ? 'Gagal menghubungi server.'
              : 'Chưa kết nối được máy chủ đặt vé, thử lại nhé!',
      };
    } finally {
      this.betInFlightKeys.delete(lockKey);
    }
  }

  private handleSendChat(ws: any, rawText: string, nowMs: number) {
    if (!this.isEligible()) {
      ws._deliver({ t: 'err', msg: this.getEligibilityReason(), serverNow: nowMs });
      return;
    }
    const text = rawText.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!text) return;
    if (Date.now() - this.lastChatSentAt < 2500) {
      const lang = getRaceLang();
      ws._deliver({
        t: 'err',
        msg:
          lang === 'en'
            ? 'Sending too fast, wait a moment!'
            : lang === 'id'
              ? 'Terlalu cepat, tunggu sebentar ya!'
              : 'Bạn nhắn hơi nhanh, chờ chút nhé!',
        serverNow: nowMs,
      });
      return;
    }
    this.lastChatSentAt = Date.now();
    const sched = this.getSchedule(nowMs);
    if (sched.startAt <= 0) return;
    this.loadDayStorage(sched.day);
    const uid = this.getMyUid();
    const k = uid.slice(0, 6);
    const msgId = `${nowMs}_${k}`;
    const payload = {
      k,
      n: this.getMyShopName(),
      x: text,
      king: this.isReigningKing(uid),
      ts: nowMs,
    };
    try {
      const db = getDatabase();
      const dayKey = this.rtdbDayKey(sched.day);
      rtdbTrackedSet(ref(db, `serverEvent/race_${dayKey}/chat/${msgId}`), payload).catch(() => {});
    } catch {}
  }

  private handleCheer(lane: number, nowMs: number) {
    if (!Number.isInteger(lane) || lane < 0 || lane >= LANES) return;
    const sched = this.getSchedule(nowMs);
    if (sched.startAt <= 0 || nowMs < sched.startAt || nowMs >= sched.endAt) return;
    const r = Math.min(ROUNDS - 1, Math.floor((nowMs - sched.startAt) / sched.round));
    if (this.myCheerRound !== r) {
      this.myCheerRound = r;
      this.myCheers = Array(LANES).fill(0);
    }
    // Cổ vũ chạy 100% cục bộ (0 byte RTDB) — hiệu ứng tim & âm thanh đã chạy ngay trong khung đua
    this.myCheers[lane]++;
  }

  private handleEmo(_emoIdx: number, _nowMs: number) {
    // Biểu cảm chạy 100% cục bộ (0 byte RTDB) — hiệu ứng đã chạy ngay trong khung đua
  }

  private async settlePastUnsettledDays(nowMs: number) {
    if (!this.isEligible()) return;
    try {
      const listRaw = localStorage.getItem('ttc_race_unsettled_days');
      if (!listRaw) return;
      const days: string[] = JSON.parse(listRaw);
      if (!Array.isArray(days) || days.length === 0) return;

      const remaining: string[] = [];
      for (const d of days) {
        const isAdm = /^\d{8}_adm_[A-Za-z0-9_]+$/.test(d);
        if (!/^\d{8}$/.test(d) && !isAdm) continue;
        const claimKey = `ttc_race_claimed_${d}`;
        if (localStorage.getItem(claimKey) === '1') continue;

        const endAt = isAdm
          ? Number(localStorage.getItem(`ttc_race_end_${d}`) || 0)
          : buildTimeline(d, defaultStartAt(d, DEFAULT_START_HM), DEFAULT_ROUND_MS).endAt;
        if (endAt > 0 && nowMs < endAt) {
          remaining.push(d);
          continue;
        }
        if (localStorage.getItem(`ttc_race_pending_reward_${d}`)) {
          continue;
        }

        const betsRaw = localStorage.getItem(`ttc_race_bets_${d}`);
        if (!betsRaw) continue;
        const betsParsed = JSON.parse(betsRaw);
        let hasBets = false;
        const myB: Record<number, number[]> = {};
        for (const r of [0, 1, 2]) {
          if (Array.isArray(betsParsed?.[r]) && betsParsed[r].length > 0) {
            myB[r] = betsParsed[r].map((x: any) => x[0]);
            hasBets = true;
          }
        }
        if (!hasBets) continue;

        let playersMap: Record<string, RtdbRacePlayer> = {};
        try {
          const db = getDatabase();
          const val = await this.readRtdbOnce(ref(db, `serverEvent/race_${d}/players`));
          if (val && typeof val === 'object') playersMap = val;
        } catch {}

        const myUid = this.getMyUid();
        const prevRecRaw = localStorage.getItem('ttc_race_streak');
        let prevSt = 0;
        if (prevRecRaw) {
          const pr = JSON.parse(prevRecRaw);
          if (pr?.lastDay === d) prevSt = Math.max(0, Math.floor(Number(pr.prevStreak) || 0));
        }
        playersMap[myUid] = {
          ...(playersMap[myUid] || {}),
          n: this.getMyShopName(),
          st: prevSt,
          b: myB,
        };

        // Tính tổng kết buổi bằng dữ liệu ngày d
        let rawTotal = 0;
        let wins = 0;
        for (const r of [0, 1, 2]) {
          const lanes = myB[r];
          if (!lanes?.length) continue;
          const pre = this.getRoundPreData(d, r);
          const s = settlePicks(
            lanes.map((l) => [l, 0] as [number, number]),
            pre.order,
            pre.pay,
            pre.mult,
          );
          rawTotal += s.coupon;
          wins += s.wins;
        }
        const base = Math.min(DAILY_CAP, rawTotal);
        const sBonus = streakBonus(prevSt + 1);
        const night = this.computeFinalNightForDay(d, playersMap);
        const row = night.rows.find((x) => x.id === myUid);
        const total = row ? row.coupon : base + sBonus + (wins > 0 ? 0 : 0);
        this.queuePendingReward(d, total);
      }

      localStorage.setItem('ttc_race_unsettled_days', JSON.stringify(remaining));
    } catch {}
  }

  private computeFinalNightForDay(dayStr: string, playersMap: Record<string, RtdbRacePlayer>) {
    const rows: Array<{
      id: string;
      name: string;
      tickets: number;
      wins: number;
      base: number;
      streak: number;
      streakBonus: number;
      kingBonus: number;
      king: boolean;
      coupon: number;
    }> = [];
    for (const [uid, rp] of Object.entries(playersMap)) {
      const name = String(rp?.n || 'Tiệm Trái Cây').slice(0, 24);
      const prevSt = Math.max(0, Math.floor(Number(rp?.st) || 0));
      let tickets = 0;
      let wins = 0;
      let raw = 0;
      for (const r of [0, 1, 2]) {
        const lanes = rp?.b?.[r];
        if (!Array.isArray(lanes) || lanes.length === 0) continue;
        const pre = this.getRoundPreData(dayStr, r);
        const tks: Array<[number, number]> = lanes
          .filter((l) => Number.isInteger(l) && l >= 0 && l < LANES)
          .slice(0, TICKETS)
          .map((l) => [l, 0]);
        if (!tks.length) continue;
        const s = settlePicks(tks, pre.order, pre.pay, pre.mult);
        tickets += tks.length;
        wins += s.wins;
        raw += s.coupon;
      }
      if (tickets > 0) {
        const base = Math.min(DAILY_CAP, raw);
        const streak = prevSt + 1;
        const sBonus = streakBonus(streak);
        rows.push({
          id: uid,
          name,
          tickets,
          wins,
          base,
          streak,
          streakBonus: sBonus,
          kingBonus: 0,
          king: false,
          coupon: base + sBonus,
        });
      }
    }
    rows.sort((a, b) => b.base - a.base || b.wins - a.wins || a.id.localeCompare(b.id));
    const king = rows.find((r) => r.base > 0);
    if (king) {
      king.king = true;
      king.kingBonus = KING_BONUS;
      king.coupon += KING_BONUS;
    }
    return { bettors: rows.length, rows };
  }

  public async handleFetch(url: string, init?: RequestInit): Promise<Response> {
    const nowMs = this.getServerNow();
    const sched = this.getSchedule(nowMs);
    this.loadDayStorage(sched.day);

    const jsonRes = (obj: any, status = 200) =>
      new Response(JSON.stringify(obj), {
        status,
        headers: { 'content-type': 'application/json' },
      });

    if (url.indexOf('/api/race/state') >= 0) {
      const themes = themesFor(sched.day).map((id) => ({
        id,
        name: themeTitle(id),
      }));
      return jsonRes({
        enabled: true,
        serverNow: nowMs,
        day: sched.day,
        startAt: sched.startAt,
        endAt: sched.endAt,
        lobbyFrom: sched.lobbyFrom,
        adminOverride: !!sched.isAdminOverride,
        themes,
      });
    }

    if (url.indexOf('/api/race/hall') >= 0) {
      const days = await this.ensureHallLoaded();
      return jsonRes({
        days: days.map((d) => ({
          label: d.label,
          top: d.top.map(({ name, coupon, streak, king }) => ({ name, coupon, streak, king })),
        })),
      });
    }

    if (url.indexOf('/api/race/bet') >= 0) {
      let body: any = {};
      try {
        if (init?.body && typeof init.body === 'string') {
          body = JSON.parse(init.body);
        }
      } catch {}
      const res = await this.handlePlaceBetAsync(Number(body.r), Number(body.lane), nowMs);
      if (res.ok) {
        this.broadcastLiveUpdate();
        return jsonRes({ ok: true, mine: res.mine });
      }
      const lang = getRaceLang();
      const fallbackErr =
        lang === 'en' ? 'Could not place ticket.' : lang === 'id' ? 'Gagal memasang tiket.' : 'Chưa đặt được vé.';
      return jsonRes({ ok: false, msg: res.msg || fallbackErr });
    }

    if (url.indexOf('/api/race/claim') >= 0) {
      if (!this.isEligible()) {
        return jsonRes({ applied: false });
      }
      if (this.claimInFlight) {
        const res = await this.claimInFlight;
        return jsonRes(
          res.applied
            ? { applied: true, fruit: res.fruit, coupon: res.fruit, money: res.fruit }
            : { applied: false },
        );
      }
      const runClaim = async (): Promise<{ applied: boolean; fruit: number }> => {
        try {
          const candidateSet = new Set<string>();
          const unsettledRaw = localStorage.getItem('ttc_race_unsettled_days');
          const unsettledList: string[] = unsettledRaw ? JSON.parse(unsettledRaw) : [];

          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k || !k.startsWith('ttc_race_pending_reward_')) continue;
            const d = k.slice('ttc_race_pending_reward_'.length);
            if (d.endsWith('_test')) {
              localStorage.removeItem(k);
              continue;
            }
            if (localStorage.getItem(`ttc_race_claimed_${d}`) === '1') {
              localStorage.removeItem(k);
              continue;
            }
            if (/^\d{8}(?:_adm_[A-Za-z0-9_]+)?$/.test(d)) {
              candidateSet.add(d);
            }
          }

          if (Array.isArray(unsettledList)) {
            for (const d of unsettledList) {
              if (!d || d.endsWith('_test')) continue;
              if (localStorage.getItem(`ttc_race_claimed_${d}`) === '1') continue;
              if (!/^\d{8}(?:_adm_[A-Za-z0-9_]+)?$/.test(d)) continue;
              const isAdm = d.includes('_adm_');
              const endAt = isAdm
                ? Number(localStorage.getItem(`ttc_race_end_${d}`) || 0)
                : buildTimeline(d, defaultStartAt(d, DEFAULT_START_HM), DEFAULT_ROUND_MS).endAt;
              if (endAt <= 0 || nowMs >= endAt) {
                candidateSet.add(d);
              }
            }
          }

          const hasCurrentBets = [0, 1, 2].some((r) => (this.myBets[r] || []).length > 0);
          if (
            !this.customStartAt &&
            this.currentDay &&
            !this.currentDay.endsWith('_test') &&
            sched.endAt > 0 &&
            nowMs >= sched.endAt &&
            hasCurrentBets &&
            localStorage.getItem(`ttc_race_claimed_${this.currentDay}`) !== '1'
          ) {
            candidateSet.add(this.currentDay);
          }

          const candidateDays = Array.from(candidateSet).slice(0, 7);
          if (candidateDays.length === 0) {
            return { applied: false, fruit: 0 };
          }

          const apiRes = await claimRaceRewardsApi(candidateDays);
          if (!apiRes || !apiRes.ok) {
            return { applied: false, fruit: 0 };
          }

          const claimedSet = new Set<string>(
            Array.isArray(apiRes.claimedDays) ? apiRes.claimedDays : [],
          );
          const skippedSet = new Set<string>(
            Array.isArray((apiRes as any).skippedDays) ? (apiRes as any).skippedDays : [],
          );

          for (const d of candidateDays) {
            if (skippedSet.has(d)) continue;
            if (claimedSet.has(d) || d !== this.currentDay || nowMs >= sched.endAt + 15000) {
              localStorage.setItem(`ttc_race_claimed_${d}`, '1');
              localStorage.removeItem(`ttc_race_pending_reward_${d}`);
            }
          }

          if (Array.isArray(unsettledList) && unsettledList.length > 0) {
            const nextUnsettled = unsettledList.filter(
              (d) =>
                d &&
                !d.endsWith('_test') &&
                localStorage.getItem(`ttc_race_claimed_${d}`) !== '1',
            );
            localStorage.setItem('ttc_race_unsettled_days', JSON.stringify(nextUnsettled));
          }

          const totalFruit = Math.max(0, Math.round(Number(apiRes.fruit) || 0));
          if (!apiRes.applied || totalFruit <= 0) {
            return { applied: false, fruit: 0 };
          }

          try {
            grantTrustedFruit(totalFruit, 'race_reward');
            (ttcCloud as any)?.bridge?.playSound?.('cash');
          } catch {}
          return { applied: true, fruit: totalFruit };
        } catch {
          return { applied: false, fruit: 0 };
        }
      };

      this.claimInFlight = runClaim().finally(() => {
        this.claimInFlight = null;
      });
      const result = await this.claimInFlight;
      if (!result.applied || result.fruit <= 0) {
        return jsonRes({ applied: false });
      }
      return jsonRes({
        applied: true,
        fruit: result.fruit,
        coupon: result.fruit,
        money: result.fruit,
      });
    }

    return jsonRes({ ok: true });
  }

  private initHudSync() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const syncHudId = () => {
      if (document.hidden || document.getElementById('hud')) return;
      const shopHud = document.querySelector('header.shop-hud') as HTMLElement | null;
      if (shopHud && !shopHud.id) {
        shopHud.id = 'hud';
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', syncHudId);
    } else {
      syncHudId();
    }
    setInterval(syncHudId, 1000);
  }

  private initFetchInterceptor() {
    if (typeof window === 'undefined' || !window.fetch) return;
    const origFetch = window.fetch.bind(window);
    const self = this;
    const wrappedFetch = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : (input && (input as Request).url) || '';
      const isWorkerUrl = Boolean(WORKER_API_BASE && url.startsWith(WORKER_API_BASE));
      const isCrossOrigin =
        /^https?:\/\//i.test(url) &&
        typeof window !== 'undefined' &&
        window.location?.origin &&
        !url.startsWith(window.location.origin);
      if (!isWorkerUrl && !isCrossOrigin && url.indexOf('/api/race/') >= 0) {
        return self.handleFetch(url, init);
      }
      return origFetch(input as any, init);
    };
    try {
      Object.defineProperty(window, 'fetch', {
        value: wrappedFetch,
        configurable: true,
        writable: true,
      });
    } catch {
      try {
        (window as any).fetch = wrappedFetch;
      } catch {}
    }
  }

  // Chỉ cho phép Admin kiểm thử nhanh Đua Thú Vui Nhộn (?raceTest=1 hoặc window.__TTC_RACE_BRIDGE.startTestMatch())
  public startTestMatch(delaySeconds = 10, roundSeconds = 90) {
    if (!ttcCloud?.isCurrentUserAdmin?.()) return;
    const nowMs = this.getServerNow();
    this.customStartAt = nowMs + delaySeconds * 1000;
    this.customRoundMs = Math.max(20000, Math.round(roundSeconds * 1000));
    const dayStr = vnDay(this.customStartAt);
    try {
      localStorage.removeItem(`rq-dismiss-${dayStr}`);
      localStorage.removeItem(`ttc_race_bets_${dayStr}_test`);
      localStorage.removeItem(`ttc_race_claimed_${dayStr}_test`);
      localStorage.removeItem(`ttc_race_pending_reward_${dayStr}_test`);
    } catch {}
    this.currentDay = '';
    this.roundPreCache.clear();
    this.roundScriptCache.clear();
    this.loadDayStorage(dayStr);

    const r = (window as any).NetcoRace;
    if (r) {
      r.dead = false;
      r.day = '';
    }
    try {
      window.dispatchEvent(new CustomEvent('netco:race-override'));
    } catch {}
  }
}

export const raceEventEngine = new RaceEventEngine();
if (typeof window !== 'undefined') {
  (window as any).__TTC_RACE_BRIDGE = Object.freeze({
    handleFetch: (url: string, init?: RequestInit) => raceEventEngine.handleFetch(url, init),
    getServerNow: () => raceEventEngine.getServerNow(),
    setOverlayActive: (active: boolean) => raceEventEngine.setOverlayActive(active),
    attachSocket: (sock: any) => raceEventEngine.attachSocket(sock),
    detachSocket: (sock: any) => raceEventEngine.detachSocket(sock),
    onSocketClientMsg: (sock: any, msg: any) => raceEventEngine.onSocketClientMsg(sock, msg),
    startTestMatch: (delaySeconds?: number, roundSeconds?: number) =>
      raceEventEngine.startTestMatch(delaySeconds, roundSeconds),
  });
}
