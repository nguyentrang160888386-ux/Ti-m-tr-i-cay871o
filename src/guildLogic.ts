// ============================================================================
// HỘI CHỦ TIỆM (MULTI-GUILD) — SHARED CONFIG & PURE LOGIC
// Mô hình Nhiều Hội · Phân mảnh theo từng Hội · 0 Firestore reads
// ============================================================================

export const GUILD_MIN_LEVEL = 3;
export const GUILD_MIN_DAY = 15;
export const GUILD_CREATE_LEVEL = 8;
export const GUILD_CREATE_COST = 100_000_000; // 100.000.000đ tiền mặt lập hội mới
export const GUILD_RENAME_COST = 300; // 300 Vé Fruit đổi tên/tag hội
export const GUILD_RENAME_GAP_H = 24;
export const GUILD_RENAME_GAP_MS = GUILD_RENAME_GAP_H * 3600 * 1000;
export const GUILD_NAME_MIN = 3;
export const GUILD_NAME_MAX = 24;
export const GUILD_TAG_MIN = 2;
export const GUILD_TAG_MAX = 6;
export const GUILD_DESC_MAX = 120;
export const GUILD_APPLY_MAX = 5;

export const GUILD_DAY_CAP = 15;
export const GUILD_DAY_PTS = 10;
export const GUILD_SOCIAL_LIKES = 3;
export const GUILD_SOCIAL_PTS = 20;
export const GUILD_MIN_CHEST_PTS = 150;
export const GUILD_COUPON_PER_EXP = 2; // 2 Vé Fruit = 1 EXP Hội
export const GUILD_COUPON_PER_PTS = 10; // 10 Vé Fruit = 1 điểm tuần (tối đa +100 điểm/tuần)
export const GUILD_PTS_PER_EXP = 5; // 5 điểm tuần Hội = +1 EXP Hội
export const GUILD_WEEKLY_DONATE_CAP = 1000; // Tối đa 1.000 Vé/tuần góp lên cấp Hội
export const GUILD_WEEKLY_FUND_CAP = 15000; // Tối đa 15.000 Vé/tuần góp Quỹ Hội (0 EXP, 0 điểm tuần)
export const GUILD_CHAT_KEEP = 100;
export const GUILD_NEWS_KEEP = 60;
export const GUILD_CHAT_MAX_LEN = 300;
export const GUILD_BOARD_MAX_LEN = 400;
export const GUILD_CHAT_COOLDOWN_MS = 10000;
export const GUILD_MAX_VICES = 2;
export const GUILD_MILESTONES = [5, 10] as const;

// Quy tắc gốc: Khóa rời hội 24h, Khóa bật lại ô kỹ năng 72h, Hủy xây 15p hoàn 100% / sau đó 70%,
// Giới hạn mời ra 5 lượt/ngày, Đơn xin vào hết hạn sau 72h (tối đa 5 đơn), 2 xưởng xây từ Hội cấp 7.
export const GUILD_LEAVE_LOCK_H = 24;
export const GUILD_LEAVE_LOCK_MS = GUILD_LEAVE_LOCK_H * 3600 * 1000;
export const GUILD_SLOT_COOLDOWN_H = 72;
export const GUILD_SLOT_COOLDOWN_MS = GUILD_SLOT_COOLDOWN_H * 3600 * 1000;
export const GUILD_CANCEL_FREE_MIN = 15;
export const GUILD_CANCEL_FREE_MS = GUILD_CANCEL_FREE_MIN * 60 * 1000;
export const GUILD_CANCEL_REFUND = 0.7;
export const GUILD_KICK_PER_DAY = 5;
export const GUILD_APPLY_TTL_H = 72;
export const GUILD_APPLY_TTL_MS = GUILD_APPLY_TTL_H * 3600 * 1000;
export const GUILD_WORKSHOP_LV2 = 7;
export const GUILD_DISBAND_MIN = 1000;

export const GUILD_GOLD_HOUR_COST = 600;
export const GUILD_GOLD_HOUR_DURATION_MS = 60 * 60 * 1000; // 60 phút
export const GUILD_GOLD_HOUR_COOLDOWN_MS = 48 * 60 * 60 * 1000; // Mặc định bậc 1: 48 tiếng
export const GUILD_GOLD_LEAD_MIN_H = 2;
export const GUILD_GOLD_LEAD_MAX_H = 48;

export const GUILD_STATE_POLL_MS = 45000; // Làm mới nền khi đang mở bảng (dùng Edge/RAM cache 30-45s)
export const GUILD_BUFF_SYNC_MS = 5 * 60 * 1000; // Đồng bộ ngầm buff & Giờ Vàng khi đang bán hàng
export const GUILD_SEEN_TOUCH_INTERVAL_MS = 5 * 60 * 1000; // Giãn cách cập nhật seenAt tối thiểu 5 phút
export const GUILD_HISTORY_KEEP_WEEKS = 6; // Giữ 6 tuần lịch sử (gấp đôi cửa sổ nhận rương 3 tuần)
export const GUILD_MEMBER_WEEKS_KEEP = 8; // Giữ 8 tuần gần nhất trong claimedWeeks / pendingClaims

export type GuildRole = 'leader' | 'vice' | 'member';
export type GuildJoinMode = 'open' | 'apply';
export type GuildPerkGroup = 'cut' | 'gain' | 'grow' | 'cmd';
export type GuildPerkClass = 'I' | 'II' | 'III';
export type GuildPerkId =
  | 'cool'
  | 'fixed'
  | 'prep'
  | 'supply'
  | 'tax'
  | 'customers'
  | 'rev'
  | 'tip'
  | 'patience'
  | 'quality'
  | 'reputation'
  | 'build'
  | 'gold'
  | 'lixi';
export type GuildTabId = 'week' | 'members' | 'levels' | 'news' | 'chat';
export type GuildDailyTaskKind = 'easy' | 'mid' | 'hard' | 'elite';
export type GuildDailyMetricKey = 'served' | 'satisfied' | 'revenue' | 'profit' | 'days' | 'goodDays';

export const GUILD_DONOR_TITLES = [
  { threshold: 500, name: 'Nhà Hảo Tâm Hội', color: '#0f766e' },
  { threshold: 5000, name: 'Mạnh Thường Quân Hội', color: '#2563eb' },
  { threshold: 20000, name: 'Đại Gia Phố Hội', color: '#7c3aed' },
  { threshold: 50000, name: 'Thần Tài Của Hội', color: '#d97706' },
] as const;

export function getGuildDonorTitle(totalFund: number): {
  current: (typeof GUILD_DONOR_TITLES)[number] | null;
  next: (typeof GUILD_DONOR_TITLES)[number] | null;
} {
  const n = Math.max(0, Math.floor(Number(totalFund) || 0));
  let current: (typeof GUILD_DONOR_TITLES)[number] | null = null;
  let next: (typeof GUILD_DONOR_TITLES)[number] | null = null;
  for (const row of GUILD_DONOR_TITLES) {
    if (n >= row.threshold) current = row;
    else if (!next) next = row;
  }
  return { current, next };
}

export interface GuildLevelPassiveBuff {
  customersPct: number;
  patiencePct: number;
  tipPct: number;
}

export interface GuildLevelDef {
  level: number;
  xpReq: number;
  maxMembers: number;
  perkSlots: number;
  workshops: number;
  title: string;
  passiveBuff: GuildLevelPassiveBuff;
  unlockNote: string;
}

export const GUILD_LEVELS: readonly GuildLevelDef[] = [
  {
    level: 1,
    xpReq: 0,
    maxMembers: 20,
    perkSlots: 2,
    workshops: 1,
    title: 'Tân Lập',
    passiveBuff: { customersPct: 1, patiencePct: 1, tipPct: 0.5 },
    unlockNote: 'Tối đa 20 thành viên · Quỹ Hội, 2 ô kỹ năng & Giờ Vàng Bậc 1',
  },
  {
    level: 2,
    xpReq: 1500,
    maxMembers: 25,
    perkSlots: 2,
    workshops: 1,
    title: 'Xóm Chợ',
    passiveBuff: { customersPct: 1.5, patiencePct: 2, tipPct: 1 },
    unlockNote: 'Tối đa 25 thành viên · Mở Viền Cờ Hội trong Cửa hàng Xu Hội',
  },
  {
    level: 3,
    xpReq: 4500,
    maxMembers: 30,
    perkSlots: 3,
    workshops: 1,
    title: 'Phố Trái Cây',
    passiveBuff: { customersPct: 2, patiencePct: 3, tipPct: 1.5 },
    unlockNote: 'Tối đa 30 thành viên · Mở 3 ô kỹ năng & Bong bóng "Cờ Hội"',
  },
  {
    level: 4,
    xpReq: 10000,
    maxMembers: 35,
    perkSlots: 4,
    workshops: 1,
    title: 'Thương Hội',
    passiveBuff: { customersPct: 2.5, patiencePct: 4, tipPct: 2 },
    unlockNote: 'Tối đa 35 thành viên · Mở 4 ô kỹ năng & Danh hiệu "Trụ Cột Hội"',
  },
  {
    level: 5,
    xpReq: 35000,
    maxMembers: 40,
    perkSlots: 5,
    workshops: 1,
    title: 'Sài Gòn Phồn Vinh',
    passiveBuff: { customersPct: 3, patiencePct: 5, tipPct: 2.5 },
    unlockNote: 'MỐC · 40 thành viên · 5 ô kỹ năng & Cờ hội đặt trong tiệm',
  },
  {
    level: 6,
    xpReq: 65000,
    maxMembers: 45,
    perkSlots: 6,
    workshops: 1,
    title: 'Đại Thương Hội',
    passiveBuff: { customersPct: 3.5, patiencePct: 6, tipPct: 3 },
    unlockNote: 'Tối đa 45 thành viên · Mở 6 ô kỹ năng bật song song',
  },
  {
    level: 7,
    xpReq: 105000,
    maxMembers: 50,
    perkSlots: 6,
    workshops: 2,
    title: 'Vựa Vàng Nam Bộ',
    passiveBuff: { customersPct: 4, patiencePct: 7, tipPct: 3.5 },
    unlockNote: 'Tối đa 50 thành viên · Mở 2 Xưởng xây song song',
  },
  {
    level: 8,
    xpReq: 160000,
    maxMembers: 55,
    perkSlots: 7,
    workshops: 2,
    title: 'Hào Khí Chợ Lớn',
    passiveBuff: { customersPct: 4.5, patiencePct: 8, tipPct: 4 },
    unlockNote: 'Tối đa 55 thành viên · 7 ô kỹ năng & Danh hiệu "Lão Làng Phố Hội"',
  },
  {
    level: 9,
    xpReq: 230000,
    maxMembers: 60,
    perkSlots: 7,
    workshops: 2,
    title: 'Tinh Hoa Sài Thành',
    passiveBuff: { customersPct: 5, patiencePct: 9, tipPct: 4.5 },
    unlockNote: 'Tối đa 60 thành viên · Nâng kỹ năng Hội bậc 9 toàn diện',
  },
  {
    level: 10,
    xpReq: 320000,
    maxMembers: 65,
    perkSlots: 8,
    workshops: 2,
    title: 'Huyền Thoại Trái Cây',
    passiveBuff: { customersPct: 6, patiencePct: 10, tipPct: 5 },
    unlockNote: 'MỐC · 65 thành viên · Mở trọn bộ 8 ô kỹ năng & bậc 10 tối đa',
  },
];

export interface GuildChestDef {
  id: 'bronze' | 'silver' | 'gold' | 'diamond';
  name: string;
  baseTarget: number;
  ptsPerMember: number;
  color: string;
  reward: {
    money: number;
    fruit: number;
    coins: number;
  };
}

export const GUILD_CHESTS: readonly GuildChestDef[] = [
  {
    id: 'bronze',
    name: 'Rương Đồng',
    baseTarget: 4000,
    ptsPerMember: 200,
    color: '#b87333',
    reward: { money: 150000, fruit: 30, coins: 50 },
  },
  {
    id: 'silver',
    name: 'Rương Bạc',
    baseTarget: 18000,
    ptsPerMember: 900,
    color: '#8b9bb4',
    reward: { money: 400000, fruit: 80, coins: 100 },
  },
  {
    id: 'gold',
    name: 'Rương Vàng',
    baseTarget: 32000,
    ptsPerMember: 1600,
    color: '#eab308',
    reward: { money: 1000000, fruit: 180, coins: 150 },
  },
  {
    id: 'diamond',
    name: 'Rương Kim Cương',
    baseTarget: 48000,
    ptsPerMember: 2400,
    color: '#06b6d4',
    reward: { money: 2500000, fruit: 350, coins: 250 },
  },
];

export interface GuildCoopTaskDef {
  id: 'served' | 'satisfied' | 'daily' | 'days';
  bit: number;
  icon: string;
  perMember: number;
  text: string;
  guildPts: number;
  guildExp: number;
}

export const GUILD_COOP_TASKS: readonly GuildCoopTaskDef[] = [
  {
    id: 'served',
    bit: 1,
    icon: 'people',
    perMember: 120,
    text: 'Cả hội phục vụ {n} lượt khách',
    guildPts: 4000,
    guildExp: 400,
  },
  {
    id: 'satisfied',
    bit: 2,
    icon: 'smile',
    perMember: 85,
    text: 'Cả hội làm hài lòng {n} khách hàng',
    guildPts: 4000,
    guildExp: 400,
  },
  {
    id: 'daily',
    bit: 4,
    icon: 'check',
    perMember: 10,
    text: 'Cả hội hoàn thành {n} nhiệm vụ hội ngày',
    guildPts: 4000,
    guildExp: 400,
  },
  {
    id: 'days',
    bit: 8,
    icon: 'calendar',
    perMember: 15,
    text: 'Cả hội mở bán tổng {n} ngày game',
    guildPts: 4000,
    guildExp: 400,
  },
];

export function getCoopRewardPts(effectiveSize: number): number {
  const sz = Math.max(15, Math.min(100, Math.floor(Number(effectiveSize) || 15)));
  return Math.round((4000 * sz) / 20 / 10) * 10;
}

export function getCoopTaskTarget(task: GuildCoopTaskDef, effectiveSize: number): number {
  const sz = Math.max(15, Math.min(100, Math.floor(Number(effectiveSize) || 15)));
  return task.perMember * sz;
}

export interface GuildGoldTierSpec {
  tier: number;
  cost: number;
  cdHours: number;
  customersPct: number;
  tipPct: number;
  durMin: number;
}

// 10 bậc Giờ Vàng Hội
export const GUILD_GOLD_TIERS: readonly GuildGoldTierSpec[] = [
  { tier: 1, cost: 600, cdHours: 48, customersPct: 6, tipPct: 3, durMin: 60 },
  { tier: 2, cost: 700, cdHours: 42, customersPct: 9, tipPct: 4, durMin: 60 },
  { tier: 3, cost: 800, cdHours: 36, customersPct: 12, tipPct: 6, durMin: 60 },
  { tier: 4, cost: 900, cdHours: 32, customersPct: 15, tipPct: 7, durMin: 60 },
  { tier: 5, cost: 1000, cdHours: 30, customersPct: 18, tipPct: 9, durMin: 60 },
  { tier: 6, cost: 1100, cdHours: 28, customersPct: 20, tipPct: 10, durMin: 60 },
  { tier: 7, cost: 1200, cdHours: 27, customersPct: 23, tipPct: 12, durMin: 60 },
  { tier: 8, cost: 1400, cdHours: 26, customersPct: 26, tipPct: 13, durMin: 60 },
  { tier: 9, cost: 1600, cdHours: 25, customersPct: 28, tipPct: 14, durMin: 60 },
  { tier: 10, cost: 1800, cdHours: 24, customersPct: 30, tipPct: 15, durMin: 60 },
];

export function getGuildGoldTierSpec(tier: number): GuildGoldTierSpec {
  const idx = Math.max(0, Math.min(GUILD_GOLD_TIERS.length - 1, Math.floor(Number(tier) || 1) - 1));
  return GUILD_GOLD_TIERS[idx];
}

export const GUILD_PERK_GROUPS: readonly { id: 'all' | GuildPerkGroup; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'cut', label: 'Giảm chi' },
  { id: 'gain', label: 'Tăng thu' },
  { id: 'grow', label: 'Tăng trưởng' },
  { id: 'cmd', label: 'Lệnh Hội' },
];

const PERK_BUILD_MINS = [30, 60, 90, 120, 180, 240, 300, 360, 480, 720] as const;
const PERK_LVREQ_I = [1, 1, 2, 2, 3, 4, 5, 6, 7, 8] as const;
const PERK_LVREQ_II = [2, 2, 3, 4, 5, 5, 6, 7, 8, 9] as const;
const PERK_LVREQ_III = [3, 4, 4, 5, 6, 7, 7, 8, 9, 10] as const;
const PERK_COST_I = [300, 600, 1000, 1500, 2200, 3200, 4500, 6500, 9500, 14000] as const;
const PERK_COST_II = [450, 850, 1400, 2200, 3200, 4600, 6500, 9000, 13000, 19000] as const;
const PERK_COST_III = [650, 1200, 2000, 3200, 4800, 6800, 9500, 13000, 18000, 26000] as const;

export interface GuildPerkDef {
  id: GuildPerkId;
  name: string;
  shortDesc: string;
  group: GuildPerkGroup;
  cls: GuildPerkClass;
  icon: string; // Custom pixel-art icon key in guildArt.ts
  maxTier: number;
  reqLevels: readonly number[];
  costs: readonly number[];
  buildMins: readonly number[];
  values: readonly number[]; // % hoặc giá trị theo từng cấp 1..10 (chỉ số cân bằng thấp)
  unit: string;
  cmd?: boolean; // Kỹ năng Lệnh Hội (không chiếm ô kỹ năng bị động)
  soon?: boolean; // Sắp ra mắt
}

export const GUILD_PERKS: readonly GuildPerkDef[] = [
  // --- GIẢM CHI (5 kỹ năng: 4 mở khóa + 1 sắp ra mắt) ---
  {
    id: 'cool',
    name: 'Trà Đá Miễn Phí',
    shortDesc: 'Mời khách ly trà đá mát lạnh lúc đứng chờ, giúp khách kiên nhẫn hơn ở cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
    group: 'cut',
    cls: 'I',
    icon: 'icedtea',
    maxTier: 10,
    reqLevels: PERK_LVREQ_I,
    costs: PERK_COST_I,
    buildMins: PERK_BUILD_MINS,
    values: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30],
    unit: '% kiên nhẫn',
  },
  {
    id: 'fixed',
    name: 'Hợp Đồng Điện Nước',
    shortDesc: 'Trừ thẳng vào tiền mặt bằng & điện nước cố định mỗi ngày cho cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
    group: 'cut',
    cls: 'I',
    icon: 'bolt',
    maxTier: 10,
    reqLevels: PERK_LVREQ_I,
    costs: PERK_COST_I,
    buildMins: PERK_BUILD_MINS,
    values: [4, 8, 12, 16, 20, 24, 28, 32, 36, 40],
    unit: '% điện nước',
  },
  {
    id: 'prep',
    name: 'Bếp Nhanh Tay',
    shortDesc: 'Tăng tốc độ gọt trái cây & xay sinh tố tại quầy pha chế ở cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
    group: 'cut',
    cls: 'I',
    icon: 'blender',
    maxTier: 10,
    reqLevels: PERK_LVREQ_I,
    costs: PERK_COST_I,
    buildMins: PERK_BUILD_MINS,
    values: [2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25],
    unit: '% tốc độ',
  },
  {
    id: 'supply',
    name: 'Đi Chợ Chung',
    shortDesc: 'Mua sỉ cả hội: giá nguyên liệu rẻ hơn.',
    group: 'cut',
    cls: 'I',
    icon: 'basket',
    maxTier: 10,
    reqLevels: PERK_LVREQ_I,
    costs: PERK_COST_I,
    buildMins: PERK_BUILD_MINS,
    values: [1, 2, 3, 4, 5, 6.5, 8, 9.5, 11, 12],
    unit: '% nguyên liệu',
    soon: true,
  },
  {
    id: 'tax',
    name: 'Kế Toán Hội',
    shortDesc: 'Giảm trực tiếp thuế thu nhập gộp chung của cả 2 tiệm khi chốt kỳ thuế mới (không trừ hồi tố tờ khai nợ cũ).',
    group: 'cut',
    cls: 'III',
    icon: 'receipt',
    maxTier: 10,
    reqLevels: PERK_LVREQ_III,
    costs: PERK_COST_III,
    buildMins: PERK_BUILD_MINS,
    values: [4, 8, 12, 16, 20, 24, 28, 32, 36, 40],
    unit: '% thuế',
  },

  // --- TĂNG THU (4 kỹ năng: 4 mở khóa) ---
  {
    id: 'customers',
    name: 'Loa Chiêu Khách',
    shortDesc: 'Biển hiệu hội kéo thêm khách ghé tiệm mỗi ngày cho cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
    group: 'gain',
    cls: 'III',
    icon: 'megaphone',
    maxTier: 10,
    reqLevels: PERK_LVREQ_III,
    costs: PERK_COST_III,
    buildMins: PERK_BUILD_MINS,
    values: [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 8, 9, 10.5, 12],
    unit: '% khách',
  },
  {
    id: 'rev',
    name: 'Sổ Vàng Hội',
    shortDesc: 'Thưởng thêm phần trăm doanh thu cộng thẳng vào tiền két cuối ngày cho cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
    group: 'gain',
    cls: 'III',
    icon: 'ledger',
    maxTier: 10,
    reqLevels: PERK_LVREQ_III,
    costs: PERK_COST_III,
    buildMins: PERK_BUILD_MINS,
    values: [1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9],
    unit: '% doanh thu',
  },
  {
    id: 'tip',
    name: 'Hũ Tiền Tip',
    shortDesc: 'Đặt hũ tiền tip trên quầy giúp khách vui tay thưởng tip thường xuyên và hậu hĩnh hơn ở cả 2 tiệm.',
    group: 'gain',
    cls: 'II',
    icon: 'tipjar',
    maxTier: 10,
    reqLevels: PERK_LVREQ_II,
    costs: PERK_COST_II,
    buildMins: PERK_BUILD_MINS,
    values: [1.5, 3, 4.5, 6, 8, 10, 12, 14, 16, 18],
    unit: '% tip',
  },
  {
    id: 'patience',
    name: 'Mời Thêm Món',
    shortDesc: 'Gợi ý khéo giúp khách tăng tỉ lệ gọi thêm món thứ 2 trong đơn và gọi thêm ly khi ngồi tại cả 2 tiệm.',
    group: 'gain',
    cls: 'II',
    icon: 'watermelon',
    maxTier: 10,
    reqLevels: PERK_LVREQ_II,
    costs: PERK_COST_II,
    buildMins: PERK_BUILD_MINS,
    values: [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5],
    unit: '% gọi thêm món',
  },

  // --- TĂNG TRƯỞNG (3 kỹ năng: 2 mở khóa + 1 sắp ra mắt) ---
  {
    id: 'quality',
    name: 'Giảng Đường Pha Chế',
    shortDesc: 'Chia sẻ bí quyết chọn quả & pha chế giữa cả hội, nâng chất lượng món mỗi ngày ở cả 2 tiệm.',
    group: 'grow',
    cls: 'III',
    icon: 'craft_cup',
    maxTier: 10,
    reqLevels: PERK_LVREQ_III,
    costs: PERK_COST_III,
    buildMins: PERK_BUILD_MINS,
    values: [2, 3.5, 5, 7, 9, 11, 13, 15, 17.5, 20],
    unit: '% chất lượng',
  },
  {
    id: 'reputation',
    name: 'Tiếng Lành Đồn Xa',
    shortDesc: 'Mỗi ngày game tự cộng thêm Uy Tín cố định 1 lần/ngày (dùng chung cho cả Tiệm chính & Chi nhánh 2).',
    group: 'grow',
    cls: 'II',
    icon: 'laurel_star',
    maxTier: 10,
    reqLevels: PERK_LVREQ_II,
    costs: PERK_COST_II,
    buildMins: PERK_BUILD_MINS,
    values: [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3],
    unit: ' uy tín/ngày',
  },
  {
    id: 'build',
    name: 'Hội Thợ Xây',
    shortDesc: 'Giảm số fruit phải trả để tăng tốc xây nhà.',
    group: 'grow',
    cls: 'III',
    icon: 'trowel',
    maxTier: 10,
    reqLevels: PERK_LVREQ_III,
    costs: PERK_COST_III,
    buildMins: PERK_BUILD_MINS,
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    unit: '% tăng tốc nhà',
    soon: true,
  },

  // --- LỆNH HỘI (2 kỹ năng: 1 mở khóa + 1 sắp ra mắt) ---
  {
    id: 'gold',
    name: 'Giờ Vàng Hội',
    shortDesc: 'Chủ hội hẹn một khung 60 phút (20:00 hoặc 21:00, hẹn trước 2–48 giờ). Ai vào tiệm đúng giờ được khách đông và tip cao ở cả 2 tiệm.',
    group: 'cmd',
    cls: 'II',
    icon: 'gold_clock',
    maxTier: 10,
    reqLevels: PERK_LVREQ_II,
    costs: PERK_COST_II,
    buildMins: PERK_BUILD_MINS,
    values: [6, 9, 12, 15, 18, 20, 23, 26, 28, 30],
    unit: '% khách',
    cmd: true,
  },
  {
    id: 'lixi',
    name: 'Lì Xì Hội',
    shortDesc: 'Mỗi tuần Chủ hội chi quỹ phát lì xì cho cả hội.',
    group: 'cmd',
    cls: 'III',
    icon: 'lixi',
    maxTier: 10,
    reqLevels: PERK_LVREQ_III,
    costs: PERK_COST_III,
    buildMins: PERK_BUILD_MINS,
    values: [10, 15, 20, 25, 30, 35, 40, 45, 50, 60],
    unit: ' fruit',
    cmd: true,
    soon: true,
  },
];

export function getGuildPerkLevelReq(perkId: GuildPerkId, currentTier: number): number {
  const def = GUILD_PERKS.find((p) => p.id === perkId);
  if (!def) return 1;
  const idx = Math.max(0, Math.min(def.reqLevels.length - 1, Math.floor(Number(currentTier) || 0)));
  return def.reqLevels[idx] || 1;
}

export function getGuildPerkCost(perkId: GuildPerkId, currentTier: number): number {
  const def = GUILD_PERKS.find((p) => p.id === perkId);
  if (!def) return 0;
  const idx = Math.max(0, Math.min(def.costs.length - 1, Math.floor(Number(currentTier) || 0)));
  return def.costs[idx] || 0;
}

export function getGuildPerkBuildMins(perkId: GuildPerkId, currentTier: number): number {
  const def = GUILD_PERKS.find((p) => p.id === perkId);
  if (!def) return 30;
  const idx = Math.max(0, Math.min(def.buildMins.length - 1, Math.floor(Number(currentTier) || 0)));
  return def.buildMins[idx] || 30;
}

// ============================================================================
// 6 NHIỆM VỤ CHƠI GAME HẰNG NGÀY (2 Dễ · 2 Vừa · 1 Khó · 1 Rất khó)
// Sinh tất định theo `${vnDayKey}:${uid}`
// ============================================================================

export const GUILD_DAILY_TASK_PTS: Record<GuildDailyTaskKind, number> = {
  easy: 25,
  mid: 50,
  hard: 100,
  elite: 150,
};

export const GUILD_DAILY_TASK_MUL: Record<GuildDailyTaskKind, number> = {
  easy: 1,
  mid: 1.5,
  hard: 2,
  elite: 3,
};

export interface GuildDailyTaskTemplate {
  key: GuildDailyMetricKey;
  icon: 'people' | 'star' | 'coin' | 'chart' | 'calendar' | 'trophy';
  textVi: string;
  textEn: string;
  textId: string;
  baseTargets: readonly [number, number, number]; // theo tier tiệm: [Lv 1-4, Lv 5-7, Lv 8+]
  roundStep?: number;
  maxCap?: number;
}

export const GUILD_DAILY_TASK_TEMPLATES: readonly GuildDailyTaskTemplate[] = [
  {
    key: 'served',
    icon: 'people',
    textVi: 'Phục vụ {n} khách tại tiệm',
    textEn: 'Serve {n} shop customers',
    textId: 'Layani {n} pelanggan toko',
    baseTargets: [18, 36, 65],
    roundStep: 1,
  },
  {
    key: 'satisfied',
    icon: 'star',
    textVi: 'Làm hài lòng {n} khách hàng',
    textEn: 'Satisfy {n} customers',
    textId: 'Puaskan {n} pelanggan',
    baseTargets: [12, 26, 48],
    roundStep: 1,
  },
  {
    key: 'revenue',
    icon: 'coin',
    textVi: 'Đạt doanh thu {n}đ',
    textEn: 'Earn {n}đ revenue',
    textId: 'Capai omzet {n}đ',
    baseTargets: [1000000, 4000000, 12000000],
    roundStep: 100000,
  },
  {
    key: 'profit',
    icon: 'chart',
    textVi: 'Thu lãi ròng {n}đ',
    textEn: 'Earn {n}đ net profit',
    textId: 'Raih laba bersih {n}đ',
    baseTargets: [350000, 1500000, 4500000],
    roundStep: 50000,
  },
  {
    key: 'days',
    icon: 'calendar',
    textVi: 'Mở bán qua {n} ngày game',
    textEn: 'Play through {n} game days',
    textId: 'Buka toko selama {n} hari game',
    baseTargets: [1, 2, 2],
    roundStep: 1,
    maxCap: 6,
  },
  {
    key: 'goodDays',
    icon: 'trophy',
    textVi: 'Đóng cửa {n} ngày có lãi',
    textEn: 'Close {n} profitable days',
    textId: 'Tutup {n} hari dengan laba',
    baseTargets: [1, 1, 2],
    roundStep: 1,
    maxCap: 5,
  },
];

export interface GuildDailyTaskItem {
  index: number; // 0..5 (bit = 1 << index)
  bit: number;
  key: GuildDailyMetricKey;
  icon: GuildDailyTaskTemplate['icon'];
  kind: GuildDailyTaskKind;
  target: number;
  pts: number;
  textVi: string;
  textEn: string;
  textId: string;
}

export interface GuildDailyMetricsSnapshot {
  day: number;
  totalServed: number;
  todayDay: number;
  todaySatisfied: number;
  todayRevenue: number;
  todayProfit: number;
  todayInHistory: boolean;
  historyGoodDayBase: boolean;
  tier: number;
}

export type GuildDailyMetricDeltas = Record<GuildDailyMetricKey, number>;

export interface GuildShopItemDef {
  id: string;
  kind: 'badge' | 'frame' | 'bubble' | 'flag' | 'util';
  rarity: 'rare' | 'epic' | 'legend';
  name: string;
  desc: string;
  cost: number;
  minGuildLevel: number;
  icon: string; // Custom pixel-art key in guildArt.ts
  color: string;
  weeklyLimit?: number;
  grant?: {
    fruit?: number;
    money?: number;
  };
}

export const GUILD_SHOP_ITEMS: readonly GuildShopItemDef[] = [
  // 5 Đồ Khoe chính (mở dần theo cấp Hội 2 · 3 · 4 · 5 · 8)
  {
    id: 'frame_guild',
    kind: 'frame',
    rarity: 'rare',
    name: 'Viền Cờ Hội',
    desc: 'Khung viền avatar mang màu cờ hội trên Bảng xếp hạng, Phố Hội & Chat Hội.',
    cost: 600,
    minGuildLevel: 2,
    icon: 'frame_ico',
    color: '#d97706',
  },
  {
    id: 'bubble_guild',
    kind: 'bubble',
    rarity: 'rare',
    name: 'Bong bóng "Cờ Hội"',
    desc: 'Khung tin nhắn viền vàng nổi bật khi trò chuyện trong Chat Hội & Chat Thế Giới.',
    cost: 800,
    minGuildLevel: 3,
    icon: 'bubble_ico',
    color: '#ca8a04',
  },
  {
    id: 'badge_trucot',
    kind: 'badge',
    rarity: 'epic',
    name: 'Danh hiệu "Trụ Cột Hội"',
    desc: 'Huy hiệu danh giá gắn bên tên bạn ở Phố Hội, Chat Hội và Bảng xếp hạng.',
    cost: 1200,
    minGuildLevel: 4,
    icon: 'pillar_ico',
    color: '#7c3aed',
  },
  {
    id: 'flag_shop',
    kind: 'flag',
    rarity: 'epic',
    name: 'Cờ Hội Trước Cửa Tiệm',
    desc: 'Dựng cột cờ mang biểu tượng & màu Hội ngay bên lề đường trước tiệm và hiển thị khi bạn bè ghé thăm.',
    cost: 1500,
    minGuildLevel: 5,
    icon: 'flag_ico',
    color: '#e11d48',
  },
  {
    id: 'badge_laolang',
    kind: 'badge',
    rarity: 'legend',
    name: 'Danh hiệu "Lão Làng Phố Hội"',
    desc: 'Danh hiệu Huyền Thoại ánh vàng tôn vinh chủ tiệm kỳ cựu của cả Hội.',
    cost: 2500,
    minGuildLevel: 8,
    icon: 'veteran_ico',
    color: '#b45309',
  },
  // Tiện ích đổi hàng tuần
  {
    id: 'util_fruit_50',
    kind: 'util',
    rarity: 'rare',
    name: 'Gói +50 Vé Fruit',
    desc: 'Cộng trực tiếp 50 Vé Fruit vào túi đồ ngay lập tức.',
    cost: 120,
    minGuildLevel: 1,
    icon: 'gift',
    color: '#0891b2',
    weeklyLimit: 3,
    grant: { fruit: 50 },
  },
  {
    id: 'util_money_500k',
    kind: 'util',
    rarity: 'rare',
    name: 'Túi +500.000đ',
    desc: 'Cộng trực tiếp 500.000đ vào két tiệm của bạn.',
    cost: 150,
    minGuildLevel: 1,
    icon: 'money',
    color: '#15803d',
    weeklyLimit: 3,
    grant: { money: 500000 },
  },
  {
    id: 'util_fruit_150',
    kind: 'util',
    rarity: 'epic',
    name: 'Rương +150 Vé Fruit',
    desc: 'Cộng trực tiếp 150 Vé Fruit vào túi đồ (giới hạn 2/tuần).',
    cost: 320,
    minGuildLevel: 3,
    icon: 'gift',
    color: '#7c3aed',
    weeklyLimit: 2,
    grant: { fruit: 150 },
  },
  {
    id: 'util_money_2m',
    kind: 'util',
    rarity: 'legend',
    name: 'Két +2.000.000đ',
    desc: 'Cộng trực tiếp 2.000.000đ vào két tiệm (giới hạn 1/tuần).',
    cost: 500,
    minGuildLevel: 5,
    icon: 'money',
    color: '#b45309',
    weeklyLimit: 1,
    grant: { money: 2000000 },
  },
];

// Bảo toàn hiển thị cho các vật phẩm cũ mà người chơi đã mua trước bản cập nhật
export const GUILD_LEGACY_SHOP_ITEMS: readonly GuildShopItemDef[] = [
  {
    id: 'badge_tanbinh',
    kind: 'badge',
    rarity: 'rare',
    name: 'Huy hiệu Tân Binh Hội',
    desc: 'Danh hiệu kỷ niệm thành viên đời đầu của Hội.',
    cost: 100,
    minGuildLevel: 1,
    icon: 'plant',
    color: '#16a34a',
  },
  {
    id: 'badge_nhiethuyet',
    kind: 'badge',
    rarity: 'rare',
    name: 'Chủ Tiệm Nhiệt Huyết',
    desc: 'Huy hiệu dành cho thành viên siêng năng giao lưu mỗi tuần.',
    cost: 250,
    minGuildLevel: 1,
    icon: 'bolt',
    color: '#ea580c',
  },
  {
    id: 'badge_ngoisao',
    kind: 'badge',
    rarity: 'legend',
    name: 'Ngôi Sao Sài Gòn',
    desc: 'Danh hiệu Huyền Thoại ánh vàng nổi bật trong toàn Hội.',
    cost: 900,
    minGuildLevel: 1,
    icon: 'crown',
    color: '#ca8a04',
  },
  {
    id: 'frame_gold',
    kind: 'frame',
    rarity: 'epic',
    name: 'Khung Cờ Hội Vàng',
    desc: 'Viền khung avatar ánh vàng đồng bộ màu cờ Hội.',
    cost: 400,
    minGuildLevel: 1,
    icon: 'frame_ico',
    color: '#eab308',
  },
  {
    id: 'frame_jade',
    kind: 'frame',
    rarity: 'legend',
    name: 'Khung Ngọc Bích',
    desc: 'Viền khung ngọc bích sáng dịu sang trọng.',
    cost: 750,
    minGuildLevel: 1,
    icon: 'gem',
    color: '#0d9488',
  },
];

export function findGuildShopItemDef(itemId: string): GuildShopItemDef | null {
  const clean = String(itemId || '').trim();
  if (!clean) return null;
  return (
    GUILD_SHOP_ITEMS.find((x) => x.id === clean) ||
    GUILD_LEGACY_SHOP_ITEMS.find((x) => x.id === clean) ||
    null
  );
}

export const GUILD_COLORS = [
  '#e11d48',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#0284c7',
  '#7c3aed',
  '#db2777',
  '#0d9488',
] as const;

export const GUILD_ICONS = [
  { id: 'watermelon', label: 'Dưa Hấu' },
  { id: 'orange', label: 'Cam Tươi' },
  { id: 'mango', label: 'Xoài Vàng' },
  { id: 'crown', label: 'Vương Miện' },
  { id: 'star', label: 'Ngôi Sao' },
  { id: 'home', label: 'Tiệm Phố' },
  { id: 'lantern', label: 'Đèn Lồng' },
  { id: 'gem', label: 'Ngọc Quý' },
] as const;

export interface GuildActiveBuffs {
  customersMult: number;
  patienceMult: number;
  tipChanceBonus: number;
  tipAmountMult: number;
  prepSpeedMult: number;
  reputationPerDay: number;
  fixedCostCutPct: number;
  taxCutPct: number;
  revenueBonusPct: number;
  qualityAddBonus: number;
  oneMoreChanceBonus: number;
  goldHourActive: boolean;
  goldHourEndsAt: number;
  goldHourTier: number;
  buffsEligible: boolean;
  buffBlockReason: '' | 'prev_week_pts';
}

export const EMPTY_GUILD_BUFFS: GuildActiveBuffs = Object.freeze({
  customersMult: 1,
  patienceMult: 1,
  tipChanceBonus: 0,
  tipAmountMult: 1,
  prepSpeedMult: 1,
  reputationPerDay: 0,
  fixedCostCutPct: 0,
  taxCutPct: 0,
  revenueBonusPct: 0,
  qualityAddBonus: 0,
  oneMoreChanceBonus: 0,
  goldHourActive: false,
  goldHourEndsAt: 0,
  goldHourTier: 1,
  buffsEligible: true,
  buffBlockReason: '',
});

const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;

export function getVnDayKey(nowMs = Date.now()): string {
  return new Date(nowMs + VN_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Tính mã tuần ISO theo giờ Việt Nam (Thứ 2 00:00 ICT -> Chủ Nhật 23:59:59 ICT).
 */
export function getVnWeekKey(nowMs = Date.now()): string {
  const d = new Date(nowMs + VN_OFFSET_MS);
  const utcDay = d.getUTCDay() || 7; // 1..7 (Mon..Sun)
  const thu = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 4 - utcDay));
  const yearStart = new Date(Date.UTC(thu.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((thu.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${thu.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getVnWeekStartMs(nowMs = Date.now()): number {
  const d = new Date(nowMs + VN_OFFSET_MS);
  const utcDay = d.getUTCDay() || 7; // 1=Mon..7=Sun
  const startOfTodayVnUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const mondayVnUtc = startOfTodayVnUtc - (utcDay - 1) * DAY_MS;
  return mondayVnUtc - VN_OFFSET_MS;
}

export function getVnWeekEndMs(nowMs = Date.now()): number {
  return getVnWeekStartMs(nowMs) + 7 * DAY_MS;
}

/**
 * Chuyển mã tuần ISO (YYYY-Www) sang timestamp 00:00 Thứ Hai giờ Việt Nam của tuần đó.
 */
export function getVnWeekStartMsFromKey(weekKey: string): number {
  const m = String(weekKey || '').match(/^(\d{4})-W(\d{2})$/);
  if (!m) return 0;
  const year = Number(m[1]);
  const week = Number(m[2]);
  if (!Number.isFinite(year) || !Number.isFinite(week) || week < 1 || week > 53) return 0;
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const week1MondayUtc = Date.UTC(year, 0, 4 - (jan4Day - 1));
  return week1MondayUtc + (week - 1) * 7 * DAY_MS - VN_OFFSET_MS;
}

/**
 * Hạn sử dụng danh hiệu Top 1-3 BXH Hội tuần: cố định hết Chủ Nhật 23:59:59 giờ VN
 * của tuần kế tiếp tuần thắng (wonWeekStart + 14 ngày), không kéo dài khi nhận muộn.
 */
export function getRankTitleExpiryMsForWeek(weekKey: string, fallbackNowMs = Date.now()): number {
  const wonStart = getVnWeekStartMsFromKey(weekKey);
  if (wonStart > 0) return wonStart + 14 * DAY_MS;
  return getVnWeekStartMs(fallbackNowMs) + 7 * DAY_MS;
}

export function getEffectiveGuildSize(activeOrMemberCount: number): number {
  const n = Math.floor(Number(activeOrMemberCount) || 0);
  return Math.max(15, Math.min(100, n));
}

export function computeGuildLevelFromXp(xp: number): GuildLevelDef {
  const cleanXp = Math.max(0, Math.floor(Number(xp) || 0));
  let best = GUILD_LEVELS[0];
  for (const def of GUILD_LEVELS) {
    if (cleanXp >= def.xpReq) {
      best = def;
    } else {
      break;
    }
  }
  return best;
}

export function getGuildLevelDef(level: number): GuildLevelDef {
  const lv = Math.max(1, Math.min(GUILD_LEVELS.length, Math.floor(Number(level) || 1)));
  return GUILD_LEVELS[lv - 1] || GUILD_LEVELS[0];
}

export function getGuildWorkshops(level: number): number {
  return Math.floor(Number(level) || 1) >= GUILD_WORKSHOP_LV2 ? 2 : 1;
}

export function getChestTargetPts(chestIndex: number, effectiveSize: number): number {
  const def = GUILD_CHESTS[Math.max(0, Math.min(GUILD_CHESTS.length - 1, chestIndex))];
  return Math.round((def.baseTarget * getEffectiveGuildSize(effectiveSize)) / 20);
}

export function getHighestUnlockedChestIndex(weekPoints: number, effectiveSize: number): number {
  const pts = Math.max(0, Math.floor(Number(weekPoints) || 0));
  let best = -1;
  for (let i = 0; i < GUILD_CHESTS.length; i++) {
    if (pts >= getChestTargetPts(i, effectiveSize)) {
      best = i;
    }
  }
  return best;
}

export function canAccessGuildAtLevel(level: number, isAdmin = false): boolean {
  if (isAdmin) return true;
  const lv = Math.floor(Number(level) || 1);
  return lv >= GUILD_MIN_LEVEL;
}

export function evaluateGuildJoinEligibility(
  level: number,
  day: number,
  isAdmin = false,
): { ok: boolean; levelOk: boolean; dayOk: boolean } {
  if (isAdmin) {
    return { ok: true, levelOk: true, dayOk: true };
  }
  const lv = Math.floor(Number(level) || 1);
  const d = Math.floor(Number(day) || 1);
  const levelOk = lv >= GUILD_MIN_LEVEL;
  const dayOk = d >= GUILD_MIN_DAY;
  return {
    ok: levelOk && dayOk,
    levelOk,
    dayOk,
  };
}

/**
 * Kiểm tra thời gian khóa rời hội 24 giờ.
 */
export function getLeaveLockRemainMs(leaveLockUntil: number | undefined, nowMs = Date.now()): number {
  const until = Math.floor(Number(leaveLockUntil) || 0);
  if (until <= 0 || until <= nowMs) return 0;
  return until - nowMs;
}

/**
 * Kiểm tra thời gian chờ 72 giờ để bật lại ô kỹ năng vừa tắt.
 */
export function getSlotCooldownRemainMs(slotAt: number | undefined, nowMs = Date.now()): number {
  const at = Math.floor(Number(slotAt) || 0);
  if (at <= 0) return 0;
  const until = at + GUILD_SLOT_COOLDOWN_MS;
  return until > nowMs ? until - nowMs : 0;
}

/**
 * Tính số quỹ hoàn lại khi hủy xây kỹ năng:
 * - Trong vòng 15 phút đầu kể từ khi bấm xây: hoàn 100% quỹ.
 * - Sau 15 phút: hoàn 70% quỹ.
 */
export function computePerkCancelRefund(
  cost: number,
  startedAt: number | undefined,
  nowMs = Date.now(),
): { refund: number; refundPct: number; isFreeWindow: boolean } {
  const cleanCost = Math.max(0, Math.floor(Number(cost) || 0));
  const start = Math.floor(Number(startedAt) || 0);
  const elapsed = start > 0 ? Math.max(0, nowMs - start) : GUILD_CANCEL_FREE_MS + 1;
  const isFreeWindow = elapsed <= GUILD_CANCEL_FREE_MS;
  const refundPct = isFreeWindow ? 100 : Math.round(GUILD_CANCEL_REFUND * 100);
  const refund = isFreeWindow ? cleanCost : Math.floor(cleanCost * GUILD_CANCEL_REFUND);
  return { refund, refundPct, isFreeWindow };
}

/**
 * Kiểm tra điều kiện hưởng Buff Hội từ tuần thứ 2 trở đi:
 * - Admin luôn được hưởng buff (miễn kiểm tra).
 * - Thành viên mới gia nhập trong tuần này hoặc tuần trước (joinedAt > đầu tuần trước): hưởng buff ngay lập tức.
 * - Từ tuần thứ 2 trở đi: cần đạt >= 150 điểm ở tuần trước (chống ăn ké).
 */
export function evaluateGuildBuffEligibility(params: {
  joinedAt?: number;
  buffJoinedAt?: number;
  buffBlockedWeekKey?: string;
  prevWeekPts?: number;
  currentWeekPts?: number;
  nowMs?: number;
  isAdmin?: boolean;
}): { ok: boolean; reason: '' | 'prev_week_pts' } {
  if (params.isAdmin) return { ok: true, reason: '' };
  const nowMs = params.nowMs ?? Date.now();
  const curWeekKey = getVnWeekKey(nowMs);
  if (typeof params.buffBlockedWeekKey === 'string' && params.buffBlockedWeekKey === curWeekKey) {
    return { ok: false, reason: 'prev_week_pts' };
  }
  const joinedAt = Math.floor(Number(params.joinedAt) || 0);
  const buffJoinedAt = Math.floor(Number(params.buffJoinedAt) || 0);
  const effectiveJoinedAt =
    buffJoinedAt > 0 && (joinedAt <= 0 || buffJoinedAt < joinedAt) ? buffJoinedAt : joinedAt;
  const prevWeekPts = Math.max(0, Math.floor(Number(params.prevWeekPts) || 0));
  if (effectiveJoinedAt <= 0) return { ok: true, reason: '' };
  const prevWeekStartMs = getVnWeekStartMs(nowMs - 7 * DAY_MS);
  if (effectiveJoinedAt > prevWeekStartMs) return { ok: true, reason: '' };
  if (prevWeekPts >= GUILD_MIN_CHEST_PTS) {
    return { ok: true, reason: '' };
  }
  return { ok: false, reason: 'prev_week_pts' };
}

/**
 * Tạo danh sách khung giờ vàng buổi tối (20:00 / 21:00 giờ VN) cách hiện tại 2h..48h
 * theo cơ chế hẹn Giờ Vàng Hội.
 */
export interface GuildGoldSlotOption {
  startAt: number;
  dayOffset: number; // 0 = Hôm nay, 1 = Ngày mai, 2 = Ngày kia
  hourVn: number; // 20 | 21
  labelVi: string;
  labelEn: string;
  labelId: string;
}

export function getGuildGoldSlots(nowMs = Date.now(), nextAllowedAt = 0): GuildGoldSlotOption[] {
  const minAt = nowMs + GUILD_GOLD_LEAD_MIN_H * 3600 * 1000 + 2 * 60 * 1000;
  const maxAt = nowMs + GUILD_GOLD_LEAD_MAX_H * 3600 * 1000 - 2 * 60 * 1000;
  const cooldownAt = Math.floor(Number(nextAllowedAt) || 0);
  const startOfTodayVnMs = Math.floor((nowMs + VN_OFFSET_MS) / DAY_MS) * DAY_MS - VN_OFFSET_MS;
  const out: GuildGoldSlotOption[] = [];
  for (let dayOffset = 0; dayOffset <= 2; dayOffset++) {
    for (const hourVn of [20, 21]) {
      const startAt = startOfTodayVnMs + dayOffset * DAY_MS + hourVn * 3600 * 1000;
      if (startAt >= minAt && startAt <= maxAt && startAt >= cooldownAt) {
        const dayVi = dayOffset === 0 ? 'Hôm nay' : dayOffset === 1 ? 'Ngày mai' : 'Ngày kia';
        const dayEn = dayOffset === 0 ? 'Today' : dayOffset === 1 ? 'Tomorrow' : 'In 2 days';
        const dayId = dayOffset === 0 ? 'Hari ini' : dayOffset === 1 ? 'Besok' : 'Lusa';
        out.push({
          startAt,
          dayOffset,
          hourVn,
          labelVi: `${dayVi} ${hourVn}:00`,
          labelEn: `${dayEn} ${hourVn}:00`,
          labelId: `${dayId} ${hourVn}:00`,
        });
      }
    }
  }
  return out.slice(0, 3);
}

// ============================================================================
// HÀM SINH & TÍNH 6 NHIỆM VỤ HẰNG NGÀY (DETERMINISTIC — KHỚP CLIENT & SERVER)
// ============================================================================

function fnv1a32(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeXorshift32(seedStr: string): () => number {
  let s = fnv1a32(seedStr) || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

export function getGuildShopTier(shopLevel: number): 0 | 1 | 2 {
  const lv = Math.floor(Number(shopLevel) || 1);
  if (lv >= 8) return 2;
  if (lv >= 5) return 1;
  return 0;
}

export function generateGuildDailyTasks(
  vnDayKey: string,
  uid: string,
  shopTier: number,
): GuildDailyTaskItem[] {
  const rng = makeXorshift32(`${vnDayKey}:${uid}`);
  const pool = [...GUILD_DAILY_TASK_TEMPLATES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const kinds: GuildDailyTaskKind[] = ['easy', 'easy', 'mid', 'mid', 'hard', 'elite'];
  const tierIdx = Math.max(0, Math.min(2, Math.floor(Number(shopTier) || 0)));

  return kinds.map((kind, index) => {
    const tpl = pool[index % pool.length];
    const raw = tpl.baseTargets[tierIdx] * GUILD_DAILY_TASK_MUL[kind];
    const step = tpl.roundStep || 1;
    let target = Math.max(1, Math.round(raw / step) * step);
    if (tpl.maxCap && target > tpl.maxCap) target = tpl.maxCap;
    const fmtVi = target.toLocaleString('vi-VN');
    const fmtEn = target.toLocaleString('en-US');
    return {
      index,
      bit: 1 << index,
      key: tpl.key,
      icon: tpl.icon,
      kind,
      target,
      pts: GUILD_DAILY_TASK_PTS[kind],
      textVi: tpl.textVi.replace('{n}', fmtVi),
      textEn: tpl.textEn.replace('{n}', fmtEn),
      textId: tpl.textId.replace('{n}', fmtVi),
    };
  });
}

/**
 * Rút trích ảnh chụp chỉ số gameplay dùng chung cho cả Client (hiển thị live) & Server (Cloud Save audit).
 */
export function extractGuildDailyMetricsFromState(state: any): GuildDailyMetricsSnapshot {
  const day = Math.max(1, Math.floor(Number(state?.day) || 1));
  const totalServed = Math.max(0, Math.floor(Number(state?.totalServed) || 0));
  const level = Math.max(1, Math.floor(Number(state?.level) || 1));
  const todayObj = state?.today && typeof state.today === 'object' ? state.today : null;
  const todayDay = Math.max(1, Math.floor(Number(todayObj?.day) || day));
  const todaySatisfied = Math.max(0, Math.floor(Number(todayObj?.satisfied) || 0));
  const todayRevenue = Math.max(0, Math.round(Number(todayObj?.revenue) || 0));
  const hist: any[] = Array.isArray(state?.history) ? state.history : [];
  const histEntry = hist.find((h) => h && Math.floor(Number(h.day) || 0) === todayDay);
  const todayInHistory = Boolean(histEntry);
  const todayProfit = histEntry ? Math.max(0, Math.round(Number(histEntry.profit) || 0)) : 0;
  const historyGoodDayBase = Boolean(histEntry && Number(histEntry.profit) > 0);
  return {
    day,
    totalServed,
    todayDay,
    todaySatisfied: histEntry ? Math.max(todaySatisfied, Math.floor(Number(histEntry.satisfied) || 0)) : todaySatisfied,
    todayRevenue: histEntry ? Math.max(todayRevenue, Math.round(Number(histEntry.revenue) || 0)) : todayRevenue,
    todayProfit,
    todayInHistory,
    historyGoodDayBase,
    tier: getGuildShopTier(level),
  };
}

/**
 * Kiểm tra mốc baseline nhiệm vụ ngày có thuộc tiệm cũ (trước khi người chơi reset tiệm / tạo tiệm mới) hay không.
 */
export function shouldResetGuildDayTaskBase(
  base: GuildDailyMetricsSnapshot | null | undefined,
  state: any,
): boolean {
  if (!base || !state) return false;
  const curDay = Math.max(1, Math.floor(Number(state.day) || 1));
  const curTotalServed = Math.max(0, Math.floor(Number(state.totalServed) || 0));
  const baseDay = Math.max(1, Math.floor(Number(base.day) || 1));
  const baseServed = Math.max(0, Math.floor(Number(base.totalServed) || 0));
  const baseTodayDay = Math.max(1, Math.floor(Number(base.todayDay) || baseDay));
  const curTodayDay = Math.max(1, Math.floor(Number(state?.today?.day) || curDay));
  if (curDay < baseDay) return true;
  if (curTotalServed < baseServed) return true;
  if (baseTodayDay > curTodayDay && curDay <= baseDay) return true;
  return false;
}

/**
 * Tính phần tiến độ phát sinh trong ngày thực tế kể từ mốc `base` (hoàn toàn đơn điệu, không lệch khi history chạm 60 ngày).
 */
export function computeGuildDailyMetricDeltas(
  state: any,
  base: GuildDailyMetricsSnapshot | null | undefined,
): GuildDailyMetricDeltas {
  if (!state || !base || shouldResetGuildDayTaskBase(base, state)) {
    return { served: 0, satisfied: 0, revenue: 0, profit: 0, days: 0, goodDays: 0 };
  }
  const curDay = Math.max(1, Math.floor(Number(state.day) || 1));
  const curTotalServed = Math.max(0, Math.floor(Number(state.totalServed) || 0));
  const baseDay = Math.max(1, Math.floor(Number(base.day) || 1));
  const baseTodayDay = Math.max(1, Math.floor(Number(base.todayDay) || baseDay));

  const days = Math.max(0, curDay - baseDay);
  const served = Math.max(0, curTotalServed - Math.max(0, Math.floor(Number(base.totalServed) || 0)));

  let satisfied = 0;
  let revenue = 0;
  let profit = 0;
  let goodDays = 0;

  const hist: any[] = Array.isArray(state.history) ? state.history : [];
  const seenDays = new Set<number>();
  for (const h of hist) {
    if (!h || typeof h !== 'object') continue;
    const hDay = Math.floor(Number(h.day) || 0);
    if (hDay < baseTodayDay || seenDays.has(hDay)) continue;
    seenDays.add(hDay);
    const hSat = Math.max(0, Math.floor(Number(h.satisfied) || 0));
    const hRev = Math.max(0, Math.round(Number(h.revenue) || 0));
    const hProf = Math.max(0, Math.round(Number(h.profit) || 0));
    if (hDay === baseTodayDay) {
      satisfied += Math.max(0, hSat - Math.max(0, Math.floor(Number(base.todaySatisfied) || 0)));
      revenue += Math.max(0, hRev - Math.max(0, Math.round(Number(base.todayRevenue) || 0)));
      profit += Math.max(0, hProf - Math.max(0, Math.round(Number(base.todayProfit) || 0)));
      if (!base.historyGoodDayBase && Number(h.profit) > 0) goodDays += 1;
    } else {
      satisfied += hSat;
      revenue += hRev;
      profit += hProf;
      if (Number(h.profit) > 0) goodDays += 1;
    }
  }

  const todayObj = state.today && typeof state.today === 'object' ? state.today : null;
  if (todayObj) {
    const tDay = Math.max(1, Math.floor(Number(todayObj.day) || curDay));
    if (tDay >= baseTodayDay && !seenDays.has(tDay)) {
      const tSat = Math.max(0, Math.floor(Number(todayObj.satisfied) || 0));
      const tRev = Math.max(0, Math.round(Number(todayObj.revenue) || 0));
      if (tDay === baseTodayDay) {
        satisfied += Math.max(0, tSat - Math.max(0, Math.floor(Number(base.todaySatisfied) || 0)));
        revenue += Math.max(0, tRev - Math.max(0, Math.round(Number(base.todayRevenue) || 0)));
      } else {
        satisfied += tSat;
        revenue += tRev;
      }
    }
  }

  return { served, satisfied, revenue, profit, days, goodDays };
}

export interface ComputeGuildBuffsOptions {
  guildLevel?: number;
  buffsEligible?: boolean;
  buffBlockReason?: '' | 'prev_week_pts';
}

export function computeGuildActiveBuffs(
  ownedPerks: Record<string, { tier?: number; on?: boolean }> | null | undefined,
  goldHour: { startAt?: number; endAt?: number; tier?: number } | null | undefined,
  nowMs = Date.now(),
  opts?: ComputeGuildBuffsOptions,
): GuildActiveBuffs {
  const buffsEligible = opts?.buffsEligible !== false;
  const buffBlockReason = buffsEligible ? '' : opts?.buffBlockReason || 'prev_week_pts';
  const gStart = Math.floor(Number(goldHour?.startAt) || 0);
  const gEnd = Math.floor(Number(goldHour?.endAt) || 0);
  const goldTier = Math.max(
    0,
    Math.min(GUILD_GOLD_TIERS.length, Math.floor(Number(goldHour?.tier || ownedPerks?.gold?.tier || 0))),
  );
  const goldHourActive = goldTier >= 1 && gStart > 0 && gEnd > gStart && nowMs >= gStart && nowMs < gEnd;

  if (!buffsEligible) {
    return {
      ...EMPTY_GUILD_BUFFS,
      goldHourActive: false,
      goldHourEndsAt: 0,
      goldHourTier: goldTier,
      buffsEligible: false,
      buffBlockReason,
    };
  }

  let customersPct = 0;
  let patiencePct = 0;
  let tipPct = 0;
  let prepPct = 0;
  let repPerDay = 0;
  let fixedCostCutPct = 0;
  let taxCutPct = 0;
  let revenueBonusPct = 0;
  let qualityPct = 0;
  let oneMorePct = 0;

  // 1. Buff thụ động theo cấp Hội (Lv 1..10)
  if (opts?.guildLevel && opts.guildLevel >= 1) {
    const lvDef = getGuildLevelDef(opts.guildLevel);
    customersPct += lvDef.passiveBuff.customersPct;
    patiencePct += lvDef.passiveBuff.patiencePct;
    tipPct += lvDef.passiveBuff.tipPct;
  }

  // 2. Kỹ năng Hội đang bật trong các ô (không tính lệnh Hội cmd / sắp ra mắt)
  if (ownedPerks && typeof ownedPerks === 'object') {
    for (const def of GUILD_PERKS) {
      if (def.cmd || def.soon) continue;
      const entry = ownedPerks[def.id];
      if (!entry || !entry.on) continue;
      const tier = Math.max(0, Math.min(def.maxTier, Math.floor(Number(entry.tier) || 0)));
      if (tier <= 0) continue;
      const val = def.values[tier - 1] || 0;
      if (def.id === 'customers') customersPct += val;
      else if (def.id === 'cool') patiencePct += val;
      else if (def.id === 'patience') oneMorePct += val;
      else if (def.id === 'tip') tipPct += val;
      else if (def.id === 'prep') prepPct += val;
      else if (def.id === 'reputation') repPerDay += val;
      else if (def.id === 'fixed') fixedCostCutPct += val;
      else if (def.id === 'tax') taxCutPct += val;
      else if (def.id === 'rev') revenueBonusPct += val;
      else if (def.id === 'quality') qualityPct += val;
    }
  }

  // 3. Giờ Vàng Hội (theo bậc nâng cấp 1..10)
  if (goldHourActive) {
    const spec = getGuildGoldTierSpec(goldTier);
    customersPct += spec.customersPct;
    tipPct += spec.tipPct;
  }

  return {
    customersMult: Number((1 + customersPct / 100).toFixed(4)),
    patienceMult: Number((1 + patiencePct / 100).toFixed(4)),
    tipChanceBonus: Number((tipPct / 100).toFixed(4)),
    tipAmountMult: Number((1 + (tipPct * 1.5) / 100).toFixed(4)),
    prepSpeedMult: Number((1 + prepPct / 100).toFixed(4)),
    reputationPerDay: Number(repPerDay.toFixed(2)),
    fixedCostCutPct: Number(fixedCostCutPct.toFixed(2)),
    taxCutPct: Number(taxCutPct.toFixed(2)),
    revenueBonusPct: Number(revenueBonusPct.toFixed(2)),
    qualityAddBonus: Number((qualityPct / 100).toFixed(4)),
    oneMoreChanceBonus: Number((oneMorePct / 100).toFixed(4)),
    goldHourActive,
    goldHourEndsAt: goldHourActive ? gEnd : 0,
    goldHourTier: goldTier,
    buffsEligible: true,
    buffBlockReason: '',
  };
}

export function getGuildChatPollDelayMs(idleCount: number, isNews = false): number {
  const idx = Math.max(0, Math.floor(Number(idleCount) || 0));
  if (isNews) {
    const steps = [30000, 60000, 120000];
    return steps[Math.min(steps.length - 1, idx)];
  }
  const steps = [6000, 12000, 30000, 60000];
  return steps[Math.min(steps.length - 1, idx)];
}

export function formatGuildCountdown(ms: number): string {
  const clean = Math.max(0, Math.floor(Number(ms) || 0));
  const days = Math.floor(clean / DAY_MS);
  const hours = Math.floor((clean % DAY_MS) / 3600000);
  const mins = Math.floor((clean % 3600000) / 60000);
  if (days > 0) return `${days} ngày ${hours} giờ`;
  if (hours > 0) return `${hours} giờ ${mins} phút`;
  return `${Math.max(1, mins)} phút`;
}

const ISO_WEEK_KEY_RE = /^\d{4}-W\d{2}$/;

/**
 * Giữ lại tối đa `keepCount` mã tuần ISO gần nhất (YYYY-Www) để hồ sơ thành viên
 * không bị phình vô hạn qua nhiều năm mà vẫn bảo toàn đầy đủ quyền nhận rương.
 */
export function pruneRecentWeekKeysMap<T>(
  record: Record<string, T> | null | undefined,
  keepCount = GUILD_MEMBER_WEEKS_KEEP,
): { cleaned: Record<string, T>; pruned: boolean } {
  if (!record || typeof record !== 'object') {
    return { cleaned: {}, pruned: false };
  }
  const maxKeep = Math.max(1, Math.floor(Number(keepCount) || 1));
  const allEntries = Object.entries(record).filter(([k, v]) => Boolean(v) && ISO_WEEK_KEY_RE.test(k));
  const invalidCount = Object.keys(record).length - allEntries.length;
  if (allEntries.length <= maxKeep) {
    const cleaned: Record<string, T> = {};
    for (const [k, v] of allEntries) cleaned[k] = v;
    return { cleaned, pruned: invalidCount > 0 };
  }
  allEntries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const kept = allEntries.slice(-maxKeep);
  const cleaned: Record<string, T> = {};
  for (const [k, v] of kept) cleaned[k] = v;
  return { cleaned, pruned: true };
}

/**
 * Lọc danh sách thành viên theo tên tiệm hoặc UID (dùng chung cho client fallback & server RAM cache).
 */
export function filterGuildMembersForSearch<T extends { uid: string; shop?: string }>(
  members: readonly T[],
  query: string,
  limit = 40,
): T[] {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const cap = Math.max(1, Math.floor(Number(limit) || 40));
  const out: T[] = [];
  for (const m of members) {
    if (!m || !m.uid) continue;
    const shop = String(m.shop || '').toLowerCase();
    const uid = String(m.uid).toLowerCase();
    if (uid.includes(q) || shop.includes(q)) {
      out.push(m);
      if (out.length >= cap) break;
    }
  }
  return out;
}

/**
 * Gộp phiếu bình chọn từ nhánh mới (`guild/main/votes`) và nhánh cũ (`perks.votes`)
 * theo từng UID để đảm bảo không đếm trùng và không mất phiếu khi chuyển đổi.
 */
export function mergeGuildVoteCounts(
  votesMap: Record<string, unknown> | null | undefined,
  legacyVotesMap?: Record<string, unknown> | null | undefined,
): Record<string, number> {
  const validSet = new Set<string>(GUILD_PERKS.map((p) => p.id));
  const mergedByUid: Record<string, string> = {};
  if (legacyVotesMap && typeof legacyVotesMap === 'object') {
    for (const [uid, perkId] of Object.entries(legacyVotesMap)) {
      if (typeof perkId === 'string' && validSet.has(perkId)) {
        mergedByUid[uid] = perkId;
      }
    }
  }
  if (votesMap && typeof votesMap === 'object') {
    for (const [uid, perkId] of Object.entries(votesMap)) {
      if (typeof perkId === 'string' && validSet.has(perkId)) {
        mergedByUid[uid] = perkId;
      } else if (perkId === null) {
        delete mergedByUid[uid];
      }
    }
  }
  const counts: Record<string, number> = {};
  for (const pId of Object.values(mergedByUid)) {
    counts[pId] = (counts[pId] || 0) + 1;
  }
  return counts;
}

/**
 * Kiểm tra xem có được phép cập nhật nhẹ (vd: seenAt) hay đang trong thời gian chờ throttle.
 */
export function shouldThrottleTouch(
  lastTouchAt: number | undefined,
  nowMs: number,
  intervalMs = GUILD_SEEN_TOUCH_INTERVAL_MS,
): boolean {
  const prev = Math.max(0, Number(lastTouchAt) || 0);
  if (prev <= 0) return true;
  return nowMs - prev >= Math.max(1000, intervalMs);
}

// ============================================================================
// MULTI-GUILD HELPERS: SĨ SỐ, VALIDATION TÊN/TAG, SẢNH TÌM HỘI & BXH HỘI
// ============================================================================

export function getGuildMaxMembers(level: number): number {
  return getGuildLevelDef(level).maxMembers;
}

export function normalizeGuildName(raw: string): string {
  return String(raw || '').replace(/\s+/g, ' ').trim();
}

export function normalizeGuildTag(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, GUILD_TAG_MAX);
}

const GUILD_BAD_WORDS_ACCENTED = [
  'lồn', 'buồi', 'cặc', 'địt', 'đéo', 'đụ', 'đĩ', 'đỉ',
] as const;

const GUILD_BAD_WORDS_ASCII = [
  'ditme', 'duma', 'dmm', 'dm', 'dcm', 'dcmm', 'dkm', 'cuccut', 'vkl', 'vcl', 'vl', 'clm', 'clgt', 'cc', 'cl',
  'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'nigger', 'faggot', 'cunt', 'dick', 'pussy', 'whore', 'slut', 'porn', 'sex', 'xxx',
] as const;

const GUILD_BAD_PHRASES_COMPACT = [
  'ditme', 'duma', 'cailon', 'concac', 'caibuoi', 'concu', 'matlon', 'nhulon',
  'fuck', 'bitch', 'asshole', 'nigger', 'faggot',
] as const;

function stripVietnameseDiacritics(raw: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function hasGuildBadWord(raw: string): boolean {
  const nfc = String(raw || '').normalize('NFC').toLowerCase();
  if (!nfc.trim()) return false;
  const accentedTokens = nfc.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  for (const tk of accentedTokens) {
    if ((GUILD_BAD_WORDS_ACCENTED as readonly string[]).includes(tk)) return true;
  }
  const plain = stripVietnameseDiacritics(nfc).toLowerCase();
  const tokens = plain.split(/[^a-z0-9]+/).filter(Boolean);
  for (const tk of tokens) {
    if ((GUILD_BAD_WORDS_ASCII as readonly string[]).includes(tk)) return true;
  }
  const compact = tokens.join('');
  for (const w of GUILD_BAD_PHRASES_COMPACT) {
    if (compact.includes(w)) return true;
  }
  return false;
}

export function validateGuildName(raw: string): { ok: boolean; clean: string; reason: '' | 'length' | 'chars' | 'badword' } {
  const clean = normalizeGuildName(raw);
  const len = Array.from(clean).length;
  if (len < GUILD_NAME_MIN || len > GUILD_NAME_MAX) {
    return { ok: false, clean, reason: 'length' };
  }
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ]*$/u.test(clean)) {
    return { ok: false, clean, reason: 'chars' };
  }
  if (hasGuildBadWord(clean)) {
    return { ok: false, clean, reason: 'badword' };
  }
  return { ok: true, clean, reason: '' };
}

export function validateGuildTag(raw: string): { ok: boolean; clean: string; reason: '' | 'format' | 'badword' } {
  const clean = String(raw || '').trim().toUpperCase();
  const re = new RegExp(`^[A-Z0-9]{${GUILD_TAG_MIN},${GUILD_TAG_MAX}}$`);
  if (!re.test(clean)) {
    return { ok: false, clean, reason: 'format' };
  }
  if (hasGuildBadWord(clean)) {
    return { ok: false, clean, reason: 'badword' };
  }
  return { ok: true, clean, reason: '' };
}

export function canCreateGuild(params: {
  shopLevel: number;
  money: number;
  leaveLockUntil?: number;
  nowMs?: number;
  isAdmin?: boolean;
}): { ok: boolean; levelOk: boolean; moneyOk: boolean; lockRemainMs: number } {
  const nowMs = params.nowMs ?? Date.now();
  const levelOk = Boolean(params.isAdmin) || Math.floor(Number(params.shopLevel) || 1) >= GUILD_CREATE_LEVEL;
  const moneyOk = Boolean(params.isAdmin) || Math.floor(Number(params.money) || 0) >= GUILD_CREATE_COST;
  const lockRemainMs = params.isAdmin ? 0 : getLeaveLockRemainMs(params.leaveLockUntil, nowMs);
  return {
    ok: levelOk && moneyOk && lockRemainMs <= 0,
    levelOk,
    moneyOk,
    lockRemainMs,
  };
}

export function getGuildRenameCooldownRemainMs(renamedAt: number | undefined, nowMs = Date.now()): number {
  const at = Math.floor(Number(renamedAt) || 0);
  if (at <= 0) return 0;
  const until = at + GUILD_RENAME_GAP_MS;
  return until > nowMs ? until - nowMs : 0;
}

export interface GuildDirectorySummary {
  id: string;
  name: string;
  tag: string;
  icon: string;
  color: string;
  desc: string;
  mode: 'open' | 'apply';
  level: number;
  xp: number;
  members: number;
  slots: number;
  full: boolean;
  weekPts: number;
  rankPts?: number;
  createdAt?: number;
  activeAt: number;
}

/**
 * Lọc & sắp xếp danh sách Hội trong Sảnh Tìm Hội (không tốn thêm lượt đọc RTDB).
 * - Ưu tiên khớp chính xác tag/tên nếu có từ khóa tìm kiếm.
 * - Khi duyệt mặc định: ưu tiên hội còn chỗ, đang hoạt động gần đây, điểm tuần cao, cấp hội cao.
 */
export function filterAndSortGuildDirectory(
  items: readonly GuildDirectorySummary[],
  query = '',
  mode: 'browse' | 'ranking' = 'browse',
  limit = 40,
): GuildDirectorySummary[] {
  const q = String(query || '').trim().toLowerCase();
  const qTag = q.toUpperCase();
  const clean = items.filter((g) => g && g.id && g.name && g.members > 0);
  let filtered = clean;
  if (q) {
    filtered = clean.filter(
      (g) => g.name.toLowerCase().includes(q) || g.tag.toLowerCase().includes(q),
    );
  }
  if (mode === 'ranking') {
    return sortGuildRankingEntries(filtered).slice(0, Math.max(1, Math.floor(Number(limit) || 40)));
  }
  const sorted = [...filtered].sort((a, b) => {
    if (q) {
      const aExact = a.tag.toUpperCase() === qTag ? 2 : a.name.toLowerCase() === q ? 1 : 0;
      const bExact = b.tag.toUpperCase() === qTag ? 2 : b.name.toLowerCase() === q ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
    }
    if (a.full !== b.full) return a.full ? 1 : -1;
    return (b.weekPts - a.weekPts) || (b.level - a.level) || (b.activeAt - a.activeAt) || (b.members - a.members);
  });
  return sorted.slice(0, Math.max(1, Math.floor(Number(limit) || 40)));
}

export const GUILD_TUT_MIN_DAY = 1;

export function shouldStartGuildTutorial(params: {
  uid: string;
  shopDay: number;
  inShop: boolean;
  isBanned?: boolean;
  isKicked?: boolean;
  isDone?: boolean;
  isMember?: boolean;
}): boolean {
  if (
    !params.uid ||
    !params.inShop ||
    params.isBanned ||
    params.isKicked ||
    params.isDone ||
    params.isMember
  ) {
    return false;
  }
  const day = Math.max(1, Math.floor(Number(params.shopDay) || 1));
  return day >= GUILD_TUT_MIN_DAY;
}

// ============================================================================
// BXH HỘI TUẦN: TOP 1-10, DANH HIỆU 1 TUẦN, TRỪ ĐIỂM RỜI HỘI, CHỐNG NHẢY HỘI, TỰ LƯU KHUYA
// ============================================================================

export const GUILD_RANK_COINS = [600, 450, 350, 200, 200, 200, 200, 200, 200, 200] as const;
export const GUILD_RANK_CLAIM_WEEKS = 4;

export interface GuildRankTitleDef {
  id: string;
  name: string;
  rank: number;
  isLead: boolean;
}

export const GUILD_RANK_TITLES = [
  {
    rank: 1,
    lead: { id: 't_guild_1_lead', name: 'Bá Chủ Phố Hội' },
    mem: { id: 't_guild_1_mem', name: 'Kim Kỵ Đệ Nhất Hội' },
  },
  {
    rank: 2,
    lead: { id: 't_guild_2_lead', name: 'Ngân Vương Phố Hội' },
    mem: { id: 't_guild_2_mem', name: 'Ngân Kỵ Á Quân Hội' },
  },
  {
    rank: 3,
    lead: { id: 't_guild_3_lead', name: 'Hỏa Lĩnh Phố Hội' },
    mem: { id: 't_guild_3_mem', name: 'Hỏa Vệ Hạng Ba Hội' },
  },
] as const;

export function isValidGuildId(gid: string): boolean {
  return typeof gid === 'string' && /^(main|g_[a-z0-9_]{4,40})$/.test(gid);
}

/**
 * Điểm xếp hạng BXH tuần = tổng điểm tuần của hội trừ đi tổng điểm tuần đã đóng góp
 * của các thành viên rời hội hoặc bị mời ra trong cùng tuần đó.
 */
export function computeGuildRankPts(
  weekPts: number,
  leftPtsByUid?: Record<string, number> | null,
): number {
  const total = Math.max(0, Math.floor(Number(weekPts) || 0));
  let leftSum = 0;
  if (leftPtsByUid && typeof leftPtsByUid === 'object') {
    for (const v of Object.values(leftPtsByUid)) {
      const pts = Math.floor(Number(v) || 0);
      if (pts > 0) leftSum += pts;
    }
  }
  return Math.max(0, total - leftSum);
}

/**
 * Bảo vệ chống nhảy hội: trong cùng một tuần ISO (VN), nếu người chơi đã gắn `weekGuildId`
 * với hội trước đó (Guild A), chuyển sang Guild B vẫn vào được nhưng không ghi thêm điểm tuần
 * cho Guild B cho tới 00:00 Thứ Hai tuần sau. Quay lại chính Guild A sẽ tiếp tục ghi điểm bình thường.
 */
export function canEarnPointsInGuildThisWeek(params: {
  memberWeekKey?: string;
  memberWeekGuildId?: string;
  currentGuildId: string;
  currentWeekKey: string;
}): boolean {
  const curGid = String(params.currentGuildId || '').trim();
  const curWeek = String(params.currentWeekKey || '').trim();
  if (!curGid || !curWeek) return false;
  if (String(params.memberWeekKey || '').trim() !== curWeek) return true;
  const lockedGid = String(params.memberWeekGuildId || '').trim();
  if (!isValidGuildId(lockedGid)) return true;
  return lockedGid === curGid;
}

/**
 * Thứ tự xét hạng BXH Hội:
 * 1) Điểm BXH (`rankPts` giảm dần)
 * 2) Tổng EXP Hội (`xp` giảm dần)
 * 3) Thành lập sớm hơn (`createdAt` tăng dần)
 * 4) Số thành viên nhiều hơn (`members` giảm dần)
 */
export function sortGuildRankingEntries<
  T extends { rankPts?: number; weekPts?: number; xp?: number; createdAt?: number; members?: number },
>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => {
    const aRank = Math.max(0, Math.floor(Number(a?.rankPts ?? a?.weekPts) || 0));
    const bRank = Math.max(0, Math.floor(Number(b?.rankPts ?? b?.weekPts) || 0));
    if (bRank !== aRank) return bRank - aRank;

    const aXp = Math.max(0, Math.floor(Number(a?.xp) || 0));
    const bXp = Math.max(0, Math.floor(Number(b?.xp) || 0));
    if (bXp !== aXp) return bXp - aXp;

    const aCreated = Number(a?.createdAt) > 0 ? Math.floor(Number(a.createdAt)) : Number.MAX_SAFE_INTEGER;
    const bCreated = Number(b?.createdAt) > 0 ? Math.floor(Number(b.createdAt)) : Number.MAX_SAFE_INTEGER;
    if (aCreated !== bCreated) return aCreated - bCreated;

    return Math.max(0, Math.floor(Number(b?.members) || 0)) - Math.max(0, Math.floor(Number(a?.members) || 0));
  });
}

export function getGuildRankRewardForPlace(
  rank: number,
  isLeader: boolean,
): { coins: number; title: GuildRankTitleDef | null } {
  const r = Math.floor(Number(rank) || 0);
  if (r < 1 || r > GUILD_RANK_COINS.length) {
    return { coins: 0, title: null };
  }
  const coins = GUILD_RANK_COINS[r - 1] || 0;
  const tierDef = GUILD_RANK_TITLES[r - 1];
  if (!tierDef) {
    return { coins, title: null };
  }
  const picked = isLeader ? tierDef.lead : tierDef.mem;
  return {
    coins,
    title: {
      id: picked.id,
      name: picked.name,
      rank: tierDef.rank,
      isLead: Boolean(isLeader),
    },
  };
}

export function findGuildRankTitleDef(titleId: string): GuildRankTitleDef | null {
  const clean = String(titleId || '').trim();
  if (!clean) return null;
  for (const row of GUILD_RANK_TITLES) {
    if (row.lead.id === clean) return { id: row.lead.id, name: row.lead.name, rank: row.rank, isLead: true };
    if (row.mem.id === clean) return { id: row.mem.id, name: row.mem.name, rank: row.rank, isLead: false };
  }
  return null;
}

/**
 * Lịch tự lưu cuối ngày cho thành viên Hội (khung ngẫu nhiên 23:50:00 – 23:58:30 giờ VN)
 * để chốt điểm ngày vào server trước khi qua ngày mới.
 */
export function getLateNightGuildSaveDelayMs(
  nowMs: number,
  randomUnit = Math.random(),
  lastSavedVnDate = '',
): { vnDate: string; delayMs: number } {
  const vnNow = nowMs + VN_OFFSET_MS;
  const vnDate = new Date(vnNow).toISOString().slice(0, 10);
  const vnMsOfDay = ((vnNow % DAY_MS) + DAY_MS) % DAY_MS;
  const targetStart = DAY_MS - 600_000; // 23:50:00 VN
  const cutoff = DAY_MS - 60_000; // 23:59:00 VN
  const r = Math.min(0.999999, Math.max(0, Number.isFinite(randomUnit) ? randomUnit : 0));

  if (lastSavedVnDate !== vnDate && vnMsOfDay < cutoff) {
    const delayMs =
      vnMsOfDay < targetStart
        ? (targetStart - vnMsOfDay) + Math.floor(r * 510_000)
        : Math.floor(r * 45_000);
    return { vnDate, delayMs };
  }
  const delayMs = (DAY_MS - vnMsOfDay) + targetStart + Math.floor(r * 510_000);
  const targetVnDate = getVnDayKey(nowMs + delayMs);
  return { vnDate: targetVnDate, delayMs };
}

// ============================================================================
// CÀI ĐẶT HỘI (CHỦ HỘI & ADMIN + KHÓA CHAT HỘI)
// ============================================================================

export const GUILD_SETTINGS_ICONS = [
  'watermelon',
  'orange',
  'mango',
  'crown',
  'star',
  'home',
  'lantern',
  'gem',
  'trophy',
  'heart',
  'sun',
  'plant',
  'bolt',
  'gift',
  'cup',
  'fruit',
  'shop',
] as const;

export interface GuildSettingsDraft {
  icon: string;
  color: string;
  desc: string;
  mode: GuildJoinMode;
  chatEnabled: boolean;
}

export function canOpenGuildSettings(isAdmin: boolean, hasGuild: boolean, _isLeader = false): boolean {
  return Boolean(isAdmin && hasGuild);
}

export function normalizeGuildDesc(raw: string): string {
  return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, GUILD_DESC_MAX);
}

export function buildGuildSettingsPatch(
  current: {
    icon?: string;
    color?: string;
    desc?: string;
    mode?: string;
    chatEnabled?: boolean;
  } | null | undefined,
  draft: GuildSettingsDraft,
): { hasChanges: boolean; patch: Partial<GuildSettingsDraft> } {
  const curIcon = String(current?.icon || 'crown');
  const curColor = /^#[0-9a-fA-F]{6}$/.test(String(current?.color || '')) ? String(current?.color) : GUILD_COLORS[0];
  const curDesc = normalizeGuildDesc(current?.desc || '');
  const curMode: GuildJoinMode = current?.mode === 'open' ? 'open' : 'apply';
  const curChatEnabled = current?.chatEnabled !== false;

  const nextIcon = String(draft.icon || '').trim();
  const nextColor = String(draft.color || '').trim();
  const nextDesc = normalizeGuildDesc(draft.desc);
  const nextMode: GuildJoinMode = draft.mode === 'open' ? 'open' : 'apply';
  const nextChatEnabled = draft.chatEnabled !== false;

  const patch: Partial<GuildSettingsDraft> = {};
  if (nextIcon && (GUILD_SETTINGS_ICONS as readonly string[]).includes(nextIcon) && nextIcon !== curIcon) {
    patch.icon = nextIcon;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(nextColor) && nextColor.toLowerCase() !== curColor.toLowerCase()) {
    patch.color = nextColor;
  }
  if (nextDesc !== curDesc) {
    patch.desc = nextDesc;
  }
  if (nextMode !== curMode) {
    patch.mode = nextMode;
  }
  if (nextChatEnabled !== curChatEnabled) {
    patch.chatEnabled = nextChatEnabled;
  }

  return {
    hasChanges: Object.keys(patch).length > 0,
    patch,
  };
}

// ============================================================================
// HƯỚNG DẪN HỘI & ĐÃ XEM CHAT / BẢNG TIN
// ============================================================================

export function isVisibleBlockingElementMetrics(m: {
  insideTutorialLayer?: boolean;
  display?: string;
  visibility?: string;
  opacity?: string | number;
  width?: number;
  height?: number;
}): boolean {
  if (m.insideTutorialLayer) return false;
  const display = String(m.display || '').trim().toLowerCase();
  if (display === 'none') return false;
  const visibility = String(m.visibility || '').trim().toLowerCase();
  if (visibility === 'hidden' || visibility === 'collapse') return false;
  const opacity = Number(m.opacity ?? 1);
  if (Number.isFinite(opacity) && opacity <= 0) return false;
  const w = Number(m.width) || 0;
  const h = Number(m.height) || 0;
  return w > 0 && h > 0;
}

export function resolveGuildSeenSeq(params: {
  currentSeenId?: number;
  guildLastId?: number;
  apiSeq?: number;
  incomingMaxId?: number;
}): number {
  const a = Math.max(0, Math.floor(Number(params.currentSeenId) || 0));
  const b = Math.max(0, Math.floor(Number(params.guildLastId) || 0));
  const c = Math.max(0, Math.floor(Number(params.apiSeq) || 0));
  const d = Math.max(0, Math.floor(Number(params.incomingMaxId) || 0));
  return Math.max(a, b, c, d);
}

// ============================================================================
// BẢO MẬT GIAO DỊCH HỘI, DANH HIỆU TOP, GIỚI HẠN SLOT & DỌN LỊCH SỬ CRON
// ============================================================================

export function evaluateGuildSpendReplayGuard(params: {
  clientRev: number;
  serverSpendRev: number;
  pendingFruit: number;
  pendingMoney: number;
  fruitWealthDelta: number;
  wealthDelta: number;
  dayDelta: number;
  unackedFruit?: number;
  unackedMoney?: number;
  hrwDelta?: number;
  ccpDelta?: number;
  decorDelta?: number;
}): { ok: boolean; code?: 'CLOUD_CONFLICT' | 'SAVE_GUILD_SPEND_REPLAY' } {
  const clientRev = Math.max(0, Math.floor(Number(params.clientRev) || 0));
  const serverSpendRev = Math.max(0, Math.floor(Number(params.serverSpendRev) || 0));
  if (serverSpendRev > 0 && clientRev < serverSpendRev) {
    return { ok: false, code: 'CLOUD_CONFLICT' };
  }

  const pendFruit = Math.max(0, Math.floor(Number(params.pendingFruit) || 0));
  const dayDelta = Math.max(0, Math.floor(Number(params.dayDelta) || 0));
  if (pendFruit > 0) {
    const legitFruitCap =
      Math.max(0, Math.floor(Number(params.unackedFruit) || 0)) +
      Math.max(0, Math.floor(Number(params.hrwDelta) || 0)) +
      Math.max(0, Math.floor(Number(params.ccpDelta) || 0)) +
      Math.max(0, Math.floor(Number(params.decorDelta) || 0)) +
      dayDelta * 250;
    if (params.fruitWealthDelta > legitFruitCap && params.fruitWealthDelta >= Math.min(pendFruit, 10)) {
      return { ok: false, code: 'SAVE_GUILD_SPEND_REPLAY' };
    }
  }

  const pendMoney = Math.max(0, Math.round(Number(params.pendingMoney) || 0));
  if (pendMoney > 0 && dayDelta === 0) {
    const legitMoneyCap = Math.max(0, Math.round(Number(params.unackedMoney) || 0)) + 8_000_000;
    if (params.wealthDelta > legitMoneyCap && params.wealthDelta >= Math.floor(pendMoney * 0.5)) {
      return { ok: false, code: 'SAVE_GUILD_SPEND_REPLAY' };
    }
  }

  return { ok: true };
}

export function isGuildLeaderRankClaimEligible(params: {
  uid: string;
  rowLeaderUid?: string | null;
  pendingRole?: string | null;
  currentRole?: string | null;
}): boolean {
  const cleanUid = String(params.uid || '').trim();
  if (!cleanUid) return false;
  const frozenLeader = String(params.rowLeaderUid || '').trim();
  if (frozenLeader) {
    return frozenLeader === cleanUid;
  }
  return params.pendingRole === 'leader' || (!params.pendingRole && params.currentRole === 'leader');
}

export function canAddGuildMemberAtomic(
  membersMap: Record<string, unknown> | null | undefined,
  uid: string,
  maxSlots: number,
): { ok: boolean; reason?: 'ALREADY_IN' | 'FULL' } {
  const map = membersMap && typeof membersMap === 'object' ? membersMap : {};
  const cleanUid = String(uid || '').trim();
  if (!cleanUid) return { ok: false, reason: 'FULL' };
  if (Object.prototype.hasOwnProperty.call(map, cleanUid) && map[cleanUid]) {
    return { ok: false, reason: 'ALREADY_IN' };
  }
  const activeCount = Object.values(map).filter((v) => v != null).length;
  if (activeCount >= Math.max(1, Math.floor(Number(maxSlots) || 1))) {
    return { ok: false, reason: 'FULL' };
  }
  return { ok: true };
}

export function selectCronGuildPruneBatch(
  guildIds: readonly string[],
  hourSlot: number,
  batchSize = 20,
): string[] {
  const sorted = [...guildIds].filter(Boolean).sort();
  const limit = Math.max(1, Math.floor(Number(batchSize) || 20));
  if (sorted.length <= limit) return sorted;
  const slot = Math.max(0, Math.floor(Number(hourSlot) || 0));
  const startIdx = (slot * limit) % sorted.length;
  const out: string[] = [];
  for (let i = 0; i < limit; i++) {
    out.push(sorted[(startIdx + i) % sorted.length]);
  }
  return out;
}

export interface GuildUnclaimedGrantLike {
  id: string;
  money?: number;
  fruit?: number;
  label?: string;
  at?: number;
}

/**
 * Lọc các gói quà hội đã chốt trên server nhưng chưa kịp cộng về máy (rớt mạng giữa chừng).
 */
export function filterUnappliedGuildGrants<T extends GuildUnclaimedGrantLike>(
  grants: readonly T[] | null | undefined,
  appliedIds: ReadonlySet<string> | readonly string[],
): T[] {
  if (!Array.isArray(grants) || grants.length === 0) return [];
  const seen = appliedIds instanceof Set ? appliedIds : new Set(appliedIds);
  const out: T[] = [];
  const localIds = new Set<string>();
  for (const g of grants) {
    if (!g || typeof g !== 'object') continue;
    const id = String(g.id || '').trim();
    if (!id || seen.has(id) || localIds.has(id)) continue;
    const money = Math.max(0, Math.floor(Number(g.money) || 0));
    const fruit = Math.max(0, Math.floor(Number(g.fruit) || 0));
    if (money <= 0 && fruit <= 0) continue;
    localIds.add(id);
    out.push(g);
  }
  return out;
}


