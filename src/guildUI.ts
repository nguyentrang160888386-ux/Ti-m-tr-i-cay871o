// ============================================================================
// HỘI CHỦ TIỆM — GIAO DIỆN & LOGIC HỘI NHÓM (MULTI-GUILD)
// - Đồng bộ thẻ DOM, class CSS, sprite pixel-art và luồng tương tác mượt mà
// - Hỗ trợ đầy đủ đa ngôn ngữ: Tiếng Việt (vi), English (en), Bahasa Indonesia (id)
// - Mọi người chơi đủ điều kiện đều lập Hội (Cấp 8 + 100.000.000đ) hoặc tìm/vào Hội (Cấp 3 + Ngày 15)
// - Tối ưu tài nguyên máy chủ: Sharded guild/guilds/{gid} · 0 Firestore reads · Adaptive Backoff
// ============================================================================

import {
  calcBranch2FixedCostCut,
  calcBranch2ReputationPerDay,
  calcBranch2RevenueBonus,
  computeGuildTaxPeriodCut,
  resolveDeclarationTaxDiscount,
  sumTaxGroups,
} from './guildEconomyLogic';
import {
  GUILD_APPLY_MAX,
  GUILD_APPLY_TTL_H,
  GUILD_BOARD_MAX_LEN,
  GUILD_BUFF_SYNC_MS,
  GUILD_CANCEL_FREE_MIN,
  GUILD_CANCEL_REFUND,
  GUILD_CHAT_KEEP,
  GUILD_CHAT_MAX_LEN,
  GUILD_CHESTS,
  GUILD_COLORS,
  GUILD_COOP_TASKS,
  GUILD_COUPON_PER_EXP,
  GUILD_COUPON_PER_PTS,
  GUILD_CREATE_COST,
  GUILD_CREATE_LEVEL,
  GUILD_DAILY_TASK_PTS,
  GUILD_DAY_CAP,
  GUILD_DAY_PTS,
  GUILD_DESC_MAX,
  GUILD_DONOR_TITLES,
  GUILD_GOLD_HOUR_COOLDOWN_MS,
  GUILD_GOLD_HOUR_COST,
  GUILD_GOLD_TIERS,
  GUILD_ICONS,
  GUILD_KICK_PER_DAY,
  GUILD_LEAVE_LOCK_H,
  GUILD_LEVELS,
  GUILD_MIN_CHEST_PTS,
  GUILD_MIN_DAY,
  GUILD_MIN_LEVEL,
  GUILD_NAME_MAX,
  GUILD_NAME_MIN,
  GUILD_PERK_GROUPS,
  GUILD_PERKS,
  GUILD_PTS_PER_EXP,
  GUILD_RANK_CLAIM_WEEKS,
  GUILD_RANK_COINS,
  GUILD_RANK_TITLES,
  GUILD_RENAME_COST,
  GUILD_RENAME_GAP_H,
  GUILD_SHOP_ITEMS,
  GUILD_LEGACY_SHOP_ITEMS,
  GUILD_SLOT_COOLDOWN_H,
  GUILD_SOCIAL_LIKES,
  GUILD_SOCIAL_PTS,
  GUILD_STATE_POLL_MS,
  GUILD_TAG_MAX,
  GUILD_TAG_MIN,
  GUILD_WEEKLY_DONATE_CAP,
  GUILD_WEEKLY_FUND_CAP,
  GUILD_WORKSHOP_LV2,
  GUILD_DISBAND_MIN,
  EMPTY_GUILD_BUFFS,
  buildGuildSettingsPatch,
  canAccessGuildAtLevel,
  canCreateGuild,
  canOpenGuildSettings,
  evaluateGuildJoinEligibility,
  computeGuildActiveBuffs,
  computeGuildDailyMetricDeltas,
  computeGuildLevelFromXp,
  computePerkCancelRefund,
  filterAndSortGuildDirectory,
  filterGuildMembersForSearch,
  filterUnappliedGuildGrants,
  findGuildShopItemDef,
  generateGuildDailyTasks,
  getChestTargetPts,
  getCoopRewardPts,
  getCoopTaskTarget,
  getEffectiveGuildSize,
  getGuildChatPollDelayMs,
  getGuildGoldSlots,
  getGuildGoldTierSpec,
  getGuildLevelDef,
  getGuildMaxMembers,
  getGuildPerkBuildMins,
  getGuildPerkCost,
  getGuildPerkLevelReq,
  getGuildRenameCooldownRemainMs,
  getGuildShopTier,
  getGuildWorkshops,
  getLeaveLockRemainMs,
  getSlotCooldownRemainMs,
  getVnDayKey,
  getVnWeekEndMs,
  getVnWeekKey,
  hasGuildBadWord,
  normalizeGuildDesc,
  normalizeGuildName,
  normalizeGuildTag,
  resolveGuildSeenSeq,
  shouldResetGuildDayTaskBase,
  sortGuildRankingEntries,
  validateGuildName,
  validateGuildTag,
  type GuildActiveBuffs,
  type GuildPerkClass,
  type GuildPerkGroup,
  type GuildPerkId,
  type GuildSettingsDraft,
  type GuildShopItemDef,
  type GuildTabId,
} from './guildLogic';
import {
  chestSpriteUrl,
  drawStreetGuildFlag,
  flagSpriteUrl,
  frameFlagUrl,
  iconSpriteUrl,
  mapGuildIconToKey,
  pxGuildCoin,
  pxImg,
  pxTicket,
  trophySpriteUrl,
} from './guildArt';
import {
  guildBoardApi,
  guildCancelAppApi,
  guildChatFetchApi,
  guildChatPostApi,
  guildCheerApi,
  guildClaimChestApi,
  guildClaimRankApi,
  guildCreateApi,
  guildDisbandApi,
  guildDonateApi,
  guildGoldCancelApi,
  guildGoldScheduleApi,
  guildIntroSeenApi,
  guildJoinApi,
  guildLeaveApi,
  guildListApi,
  guildMemberManageApi,
  guildPerkCancelApi,
  guildPerkSlotApi,
  guildPerkStartApi,
  guildPerkVoteApi,
  guildRankingApi,
  guildRenameApi,
  guildSettingsApi,
  guildShopBuyApi,
  guildShopEquipApi,
  guildStateApi,
  guildTransferApi,
  type GuildChatMessage,
  type GuildClaimableRankWeek,
  type GuildClaimableWeek,
  type GuildDirectoryItem,
  type GuildLastWeekTopEntry,
  type GuildMemberItem,
  type GuildRankTitleSnapshot,
  type GuildStateResponse,
  type GuildUnclaimedGrant,
} from './workerApi';
import { getTrustedFruitCount, grantTrustedFruit, spendTrustedFruit } from './homeUI';
import {
  getCachedChatTranslation,
  hasTranslatableLetters,
  loadChatAutoTranslatePref,
  saveChatAutoTranslatePref,
  translateChatText,
} from './guildChatTranslate';

export type GuildLang = 'vi' | 'en' | 'id';

export interface GuildModalState {
  open: boolean;
  tab: GuildTabId;
}

export interface GuildUIRuntime {
  U: any;
  I: any;
  qf: any;
  L: any;
  K: (...args: any[]) => string;
  H: { play: (id: string) => void };
  G: (msg: string, kind?: string, ms?: number) => void;
  P: (amount: number) => string;
  lang?: string;
  tr3?: (vi: string, en: string, id: string) => string;
  useCloudState: () => any;
  shopLevel?: number;
  shopName?: string;
  shopState?: any;
}

type DevSubTab = 'level' | 'fund' | 'skills';
type MemberSortKey = 'points' | 'level' | 'recent';
type ShopSubTab = 'show' | 'util';
type SubView = 'main' | 'shop' | 'apps' | 'rename' | 'create' | 'settings';

const SNAP_KEY_PREFIX = 'ttc_guild_snap_v1:';
const SEEN_CHAT_PREFIX = 'ttc_guild_seen_chat:';
const SEEN_NEWS_PREFIX = 'ttc_guild_seen_news:';
const REWARD_APPLIED_PREFIX = 'ttc_guild_reward_applied_v1:';
const REWARD_ACK_PREFIX = 'ttc_guild_reward_ack_v1:';
const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;

const ICON_CHOICES = GUILD_ICONS;
const INTRO_SEEN_PREFIX = 'ttc_guild_intro_v1:';
const MILESTONE_LEVELS = new Set([5, 10]);

// ============================================================================
// I18N HELPERS & CONCISE TRI-LINGUAL DICTIONARIES (vi / en / id)
// ============================================================================

function normalizeGuildLang(raw?: string | null): GuildLang {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean.startsWith('id')) return 'id';
  if (clean.startsWith('en')) return 'en';
  return 'vi';
}

function getFallbackGuildLang(): GuildLang {
  try {
    if (typeof document !== 'undefined' && document.documentElement?.lang) {
      return normalizeGuildLang(document.documentElement.lang);
    }
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('tiemtraicay.lang') || localStorage.getItem('ttc_lang');
      if (saved) return normalizeGuildLang(saved);
    }
  } catch {}
  return 'vi';
}

function pick3(lang: GuildLang, vi: string, en: string, id: string): string {
  return lang === 'id' ? id : lang === 'en' ? en : vi;
}

const PERK_I18N: Record<
  GuildPerkId,
  {
    ico: string;
    cls: GuildPerkClass;
    group: GuildPerkGroup;
    sign?: '+' | '−';
    name: [string, string, string];
    unit: [string, string, string];
    desc: [string, string, string];
  }
> = {
  cool: {
    ico: 'icedtea',
    cls: 'I',
    group: 'cut',
    sign: '+',
    name: ['Trà Đá Miễn Phí', 'Free Iced Tea', 'Es Teh Gratis'],
    unit: ['% kiên nhẫn', '% patience', '% sabar'],
    desc: [
      'Mời khách ly trà đá mát lạnh lúc đứng chờ, giúp khách kiên nhẫn hơn ở cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
      'Serves waiting guests a cool glass of iced tea so they wait more patiently at both shops (Main & Branch 2).',
      'Sajikan es teh segar gratis agar pelanggan makin sabar menunggu di kedua toko (Toko Utama & Cabang 2).',
    ],
  },
  fixed: {
    ico: 'bolt',
    cls: 'I',
    group: 'cut',
    sign: '−',
    name: ['Hợp Đồng Điện Nước', 'Utility Contract', 'Kontrak Listrik & Air'],
    unit: ['% điện nước', '% utilities', '% listrik & air'],
    desc: [
      'Trừ thẳng vào tiền mặt bằng & điện nước cố định cuối ngày ở cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
      'Directly cuts daily fixed rent & utility bills on end-of-day reports for both shops (Main & Branch 2).',
      'Potong langsung biaya sewa & listrik harian di laporan akhir hari untuk kedua toko (Utama & Cabang 2).',
    ],
  },
  prep: {
    ico: 'blender',
    cls: 'I',
    group: 'cut',
    sign: '+',
    name: ['Bếp Nhanh Tay', 'Swift Prep', 'Racik Cepat'],
    unit: ['% tốc độ', '% speed', '% cepat'],
    desc: [
      'Tăng tốc độ gọt trái cây & xay sinh tố tại quầy pha chế ở cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
      'Speeds up fruit slicing and smoothie prep across both shops (Main & Branch 2).',
      'Mempercepat potong buah & racik jus di kedua toko (Toko Utama & Cabang 2).',
    ],
  },
  supply: {
    ico: 'basket',
    cls: 'I',
    group: 'cut',
    sign: '−',
    name: ['Đi Chợ Chung', 'Shared Market Run', 'Belanja Grosir Bareng'],
    unit: ['% nguyên liệu', '% supplies', '% bahan'],
    desc: [
      'Mua sỉ cả hội: giá nguyên liệu rẻ hơn.',
      'Guild bulk buying: lower ingredient & supply prices.',
      'Belanja grosir bareng grup: harga bahan jadi lebih murah.',
    ],
  },
  tax: {
    ico: 'receipt',
    cls: 'III',
    group: 'cut',
    sign: '−',
    name: ['Kế Toán Hội', 'Guild Accountant', 'Akuntan Grup'],
    unit: ['% thuế', '% tax', '% pajak'],
    desc: [
      'Giảm trực tiếp thuế thu nhập gộp chung của cả 2 tiệm khi chốt kỳ thuế mới (không trừ hồi tố tờ khai nợ cũ).',
      'Directly reduces shared income tax across both shops when each new tax period closes (does not apply retroactively to old unpaid returns).',
      'Mengurangi langsung pajak penghasilan gabungan kedua toko saat periode pajak baru ditutup (tidak berlaku surut untuk tagihan lama).',
    ],
  },
  customers: {
    ico: 'megaphone',
    cls: 'III',
    group: 'gain',
    sign: '+',
    name: ['Loa Chiêu Khách', 'Guest Caller', 'Pengeras Tamu'],
    unit: ['% khách', '% guests', '% tamu'],
    desc: [
      'Biển hiệu hội kéo thêm khách ghé mỗi ngày ở cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
      'Brings extra daily customers to both shops (Main & Branch 2) for every member.',
      'Menarik lebih banyak pelanggan setiap hari untuk kedua toko (Toko Utama & Cabang 2).',
    ],
  },
  rev: {
    ico: 'ledger',
    cls: 'III',
    group: 'gain',
    sign: '+',
    name: ['Sổ Vàng Hội', 'Guild Golden Ledger', 'Buku Emas Grup'],
    unit: ['% doanh thu', '% revenue', '% omzet'],
    desc: [
      'Thưởng thêm phần trăm doanh thu cộng thẳng vào tiền két khi chốt sổ cuối ngày ở cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
      'Adds a bonus percentage of daily revenue straight into the register at day close for both shops (Main & Branch 2).',
      'Tambahan persentase omzet langsung masuk kas saat tutup buku untuk kedua toko (Toko Utama & Cabang 2).',
    ],
  },
  tip: {
    ico: 'tipjar',
    cls: 'II',
    group: 'gain',
    sign: '+',
    name: ['Hũ Tiền Tip', 'Tip Jar', 'Toples Tip'],
    unit: ['% tip', '% tip', '% tip'],
    desc: [
      'Đặt hũ tiền tip trên quầy giúp khách vui tay thưởng tip thường xuyên và hậu hĩnh hơn ở cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
      'Counter tip jars encourage happy guests to tip more often and generously at both shops (Main & Branch 2).',
      'Toples tip di kasir membuat pelanggan lebih sering & royal memberi tip di kedua toko (Toko Utama & Cabang 2).',
    ],
  },
  patience: {
    ico: 'watermelon',
    cls: 'II',
    group: 'gain',
    sign: '+',
    name: ['Mời Thêm Món', 'Extra Order', 'Pesan Tambahan'],
    unit: ['% gọi thêm món', '% extra order', '% pesan tambah'],
    desc: [
      'Gợi ý khéo giúp khách tăng tỉ lệ gọi thêm món thứ 2 trong đơn và gọi thêm ly khi ngồi tại cả 2 tiệm.',
      'Boosts the chance customers add a 2nd dish or reorder another drink while seated at both shops.',
      'Meningkatkan peluang pelanggan menambah menu ke-2 atau pesan minuman lagi di kedua toko.',
    ],
  },
  quality: {
    ico: 'craft_cup',
    cls: 'III',
    group: 'grow',
    sign: '+',
    name: ['Giảng Đường Pha Chế', 'Craft Academy', 'Akademi Racik Buah'],
    unit: ['% chất lượng', '% quality', '% kualitas'],
    desc: [
      'Chia sẻ bí quyết chọn quả & pha chế giữa cả hội, nâng chất lượng món mỗi ngày ở cả 2 tiệm (Tiệm chính & Chi nhánh 2).',
      'Share fruit-picking & blending secrets across the Guild to boost dish quality at both shops (Main & Branch 2).',
      'Berbagi rahasia racikan antar anggota untuk menaikkan kualitas menu setiap hari di kedua toko (Toko Utama & Cabang 2).',
    ],
  },
  reputation: {
    ico: 'laurel_star',
    cls: 'II',
    group: 'grow',
    sign: '+',
    name: ['Tiếng Lành Đồn Xa', 'Good Word', 'Nama Harum'],
    unit: [' uy tín/ngày', ' rep/day', ' rep/hari'],
    desc: [
      'Mỗi ngày game tự nhận thêm Uy Tín cố định 1 lần/ngày (dùng chung cho cả Tiệm chính & Chi nhánh 2).',
      'Gains fixed reputation once per in-game day (shared across both Main Shop & Branch 2).',
      'Mendapat tambahan reputasi tetap 1 kali per hari game (berlaku bersama untuk Toko Utama & Cabang 2).',
    ],
  },
  build: {
    ico: 'trowel',
    cls: 'III',
    group: 'grow',
    sign: '−',
    name: ['Hội Thợ Xây', 'Builders Guild', 'Serikat Tukang'],
    unit: ['% tăng tốc nhà', '% house rush', '% percepat rumah'],
    desc: [
      'Giảm số fruit phải trả để tăng tốc xây nhà.',
      'Reduces the fruit cost required to speed up house construction.',
      'Mengurangi jumlah fruit untuk mempercepat pembangunan rumah.',
    ],
  },
  gold: {
    ico: 'gold_clock',
    cls: 'II',
    group: 'cmd',
    sign: '+',
    name: ['Giờ Vàng Hội', 'Golden Hour', 'Jam Emas'],
    unit: ['% khách', '% guests', '% tamu'],
    desc: [
      'Chủ hội hẹn một khung 60 phút. Ai vào tiệm đúng giờ được khách đông và tip cao ở cả 2 tiệm.',
      'Leader schedules a 60-minute window. Active members get extra customers & tips at both shops.',
      'Ketua atur sesi 60 menit. Anggota aktif mendapat lebih banyak tamu & tip di kedua toko.',
    ],
  },
  lixi: {
    ico: 'lixi',
    cls: 'III',
    group: 'cmd',
    sign: '+',
    name: ['Lì Xì Hội', 'Guild Lucky Packet', 'Angpao Grup'],
    unit: [' fruit', ' fruit', ' fruit'],
    desc: [
      'Mỗi tuần Chủ hội chi quỹ phát lì xì cho cả hội.',
      'Every week the Leader spends Guild fund to distribute lucky packets to everyone.',
      'Setiap minggu Ketua memakai kas Grup untuk bagi-bagi angpao ke seluruh anggota.',
    ],
  },
};

const LEVEL_TITLES_I18N: Record<number, [string, string, string]> = {
  1: ['Tân Lập', 'New Guild', 'Grup Baru'],
  2: ['Xóm Chợ', 'Market Lane', 'Lorong Pasar'],
  3: ['Phố Trái Cây', 'Fruit Street', 'Jalan Buah'],
  4: ['Thương Hội', 'Trade Guild', 'Serikat Dagang'],
  5: ['Sài Gòn Phồn Vinh', 'Prosperous Hub', 'Pusat Makmur'],
  6: ['Đại Thương Hội', 'Grand Guild', 'Serikat Agung'],
  7: ['Vựa Vàng Nam Bộ', 'Golden Harvest', 'Panen Emas'],
  8: ['Hào Khí Chợ Lớn', 'Market Titans', 'Raksasa Pasar'],
  9: ['Tinh Hoa Sài Thành', 'City Elite', 'Elit Kota'],
  10: ['Huyền Thoại Trái Cây', 'Fruit Legends', 'Legenda Buah'],
};

const CHEST_NAME_I18N: Record<string, [string, string, string]> = {
  bronze: ['Rương Đồng', 'Bronze', 'Perunggu'],
  silver: ['Rương Bạc', 'Silver', 'Perak'],
  gold: ['Rương Vàng', 'Gold', 'Emas'],
  diamond: ['Rương Kim Cương', 'Diamond', 'Berlian'],
};

const COOP_TASK_I18N: Record<string, [string, string, string]> = {
  served: [
    'Cả hội phục vụ {n} lượt khách trong tuần',
    'Guild serves {n} total customers this week',
    'Grup melayani {n} pelanggan minggu ini',
  ],
  satisfied: [
    'Cả hội có {n} lượt khách hài lòng',
    'Guild gets {n} satisfied customers',
    'Grup meraih {n} pelanggan puas',
  ],
  daily: [
    'Cả hội hoàn thành {n} nhiệm vụ ngày',
    'Guild completes {n} daily tasks',
    'Grup menyelesaikan {n} misi harian',
  ],
  days: [
    'Cả hội chơi tổng {n} ngày game',
    'Guild plays {n} total in-game days',
    'Grup bermain total {n} hari permainan',
  ],
};

const SHOP_ITEM_I18N: Record<string, { name: [string, string, string]; desc: [string, string, string] }> = {
  frame_guild: {
    name: ['Khung Avatar Cờ Hội', 'Guild Flag Frame', 'Bingkai Bendera Grup'],
    desc: [
      'Viền avatar phát sáng kèm lá cờ nhỏ theo màu hội ở Chat & Phố Hội.',
      'Glowing avatar frame with a mini flag matching your Guild color.',
      'Bingkai avatar bercahaya dengan bendera mini warna Grupmu.',
    ],
  },
  bubble_guild: {
    name: ['Khung Chat Màu Hội', 'Guild Chat Bubble', 'Gelembung Chat Grup'],
    desc: [
      'Bong bóng tin nhắn viền màu hội và cờ góc nổi bật trong Chat Hội.',
      'Custom-bordered chat bubble tinted with your Guild color.',
      'Gelembung pesan berbingkai warna Grup di Chat Grup.',
    ],
  },
  badge_trucot: {
    name: ['Trụ Cột Phố Hội', 'Guild Pillar', 'Pilar Grup'],
    desc: [
      'Danh hiệu Sử Thi ánh sáng chạy ngang tôn vinh trụ cột của Hội.',
      'Shimmering Epic title honoring steady contributors of the Guild.',
      'Gelar Epik berkilau bagi kontributor setia Grup.',
    ],
  },
  flag_shop: {
    name: ['Cờ Hội Trước Cửa Tiệm', 'Shopfront Guild Flag', 'Bendera Depan Toko'],
    desc: [
      'Dựng cột cờ mang biểu tượng & màu Hội ngay bên lề đường trước tiệm (hiển thị cả khi bạn bè tới Thăm Tiệm).',
      'Plants your waving Guild flagpole right on your shop sidewalk (also visible when friends visit).',
      'Memasang tiang bendera Grup di trotoar depan toko (juga tampil saat teman berkunjung).',
    ],
  },
  badge_laolang: {
    name: ['Lão Làng Phố Hội', 'Guild Veteran', 'Sesepuh Grup'],
    desc: [
      'Danh hiệu Huyền Thoại ánh vàng kim rực rỡ dành cho thành viên kỳ cựu.',
      'Radiant golden Legendary title for veteran Guild members.',
      'Gelar Legenda emas bercahaya untuk anggota senior Grup.',
    ],
  },
  // Legacy cosmetic ids kept for backwards compatibility
  badge_tanbinh: {
    name: ['Huy hiệu Tân Binh Hội', 'Guild Rookie', 'Lencana Pemula'],
    desc: ['Huy hiệu kỷ niệm thành viên cũ.', 'Legacy member badge.', 'Lencana anggota lama.'],
  },
  badge_nhiethuyet: {
    name: ['Chủ Tiệm Nhiệt Huyết', 'Eager Owner', 'Bos Semangat'],
    desc: ['Huy hiệu kỷ niệm thành viên cũ.', 'Legacy member badge.', 'Lencana anggota lama.'],
  },
  badge_ngoisao: {
    name: ['Ngôi Sao Sài Gòn', 'Star of Saigon', 'Bintang Saigon'],
    desc: ['Danh hiệu Huyền Thoại kỷ niệm.', 'Legacy Legendary title.', 'Gelar Legenda lama.'],
  },
  frame_gold: {
    name: ['Khung Cờ Hội Vàng', 'Gold Guild Frame', 'Bingkai Emas'],
    desc: ['Khung avatar ánh vàng kỷ niệm.', 'Legacy golden frame.', 'Bingkai emas lama.'],
  },
  frame_jade: {
    name: ['Khung Ngọc Bích', 'Jade Frame', 'Bingkai Giok'],
    desc: ['Khung avatar ngọc bích kỷ niệm.', 'Legacy jade frame.', 'Bingkai giok lama.'],
  },
  util_fruit_50: {
    name: ['Gói +50 Vé Fruit', '+50 Fruit Tickets', 'Paket +50 Tiket Fruit'],
    desc: [
      'Cộng trực tiếp 50 Vé Fruit vào túi đồ ngay lập tức.',
      'Adds 50 Fruit Tickets straight to your bag.',
      'Langsung menambah 50 Tiket Fruit ke tasmu.',
    ],
  },
  util_money_500k: {
    name: ['Túi +500.000đ', '+500k Cash Bag', 'Tas +500rb Uang'],
    desc: [
      'Cộng trực tiếp 500.000đ vào két tiệm của bạn.',
      'Adds 500,000 Cash directly to your shop register.',
      'Langsung menambah dana setara 500rb ke kasir tokomu.',
    ],
  },
  util_fruit_150: {
    name: ['Rương +150 Vé Fruit', '+150 Fruit Crate', 'Peti +150 Tiket'],
    desc: [
      'Cộng trực tiếp 150 Vé Fruit vào túi đồ (giới hạn 2/tuần).',
      'Adds 150 Fruit Tickets to your bag (limit 2/week).',
      'Langsung menambah 150 Tiket Fruit ke tas (batas 2/minggu).',
    ],
  },
  util_money_2m: {
    name: ['Két +2.000.000đ', '+2M Shop Vault', 'Brankas +2Jt'],
    desc: [
      'Cộng trực tiếp 2.000.000đ vào két tiệm (giới hạn 1/tuần).',
      'Adds 2,000,000 Cash directly to your shop (limit 1/week).',
      'Langsung menambah dana setara 2Jt ke tokomu (batas 1/minggu).',
    ],
  },
};

const DONOR_TITLES: ReadonlyArray<[number, [string, string, string]]> = [
  [GUILD_DONOR_TITLES[0].threshold, [GUILD_DONOR_TITLES[0].name, 'Guild Benefactor', 'Dermawan Grup']],
  [GUILD_DONOR_TITLES[1].threshold, [GUILD_DONOR_TITLES[1].name, 'Guild Patron', 'Donatur Utama']],
  [GUILD_DONOR_TITLES[2].threshold, [GUILD_DONOR_TITLES[2].name, 'Street Tycoon', 'Taipan Jalanan']],
  [GUILD_DONOR_TITLES[3].threshold, [GUILD_DONOR_TITLES[3].name, 'Guild Fortune God', 'Dewa Rezeki Grup']],
];

const RARITY_META: Record<'rare' | 'epic' | 'legend', [[string, string, string], string, string]> = {
  rare: [['HIẾM', 'RARE', 'LANGKA'], '#2b86d6', '#17548e'],
  epic: [['SỬ THI', 'EPIC', 'EPIK'], '#8b46e5', '#54219c'],
  legend: [['HUYỀN THOẠI', 'LEGEND', 'LEGENDA'], '#d99a00', '#8a5a10'],
};

let modalState: GuildModalState = { open: false, tab: 'week' };
const modalSubs = new Set<(st: GuildModalState) => void>();

const GUILD_BUFF_MAX_STALE_MS = 15 * 60 * 1000; // Hết hạn buff nếu quá 15 phút không đồng bộ được máy chủ
let activeUid = '';
let cachedSnap: GuildStateResponse | null = null;
let cachedAt = 0;
let verifiedBuffSnap: GuildStateResponse | null = null;
let verifiedBuffUid = '';
let verifiedBuffAt = 0;
const serverSnapSubs = new Set<(uid: string, snap: GuildStateResponse | null) => void>();
let serverClockOffsetMs = 0;
let latestNotifyFn: ((msg: string, kind?: string, ms?: number) => void) | null = null;
const hydratedUids = new Set<string>();
const hydratingUids = new Set<string>();

function subscribeServerSnap(fn: (uid: string, snap: GuildStateResponse | null) => void): () => void {
  serverSnapSubs.add(fn);
  return () => {
    serverSnapSubs.delete(fn);
  };
}

function setServerVerifiedSnap(uid: string, data: GuildStateResponse | null): void {
  const clean = String(uid || '').trim();
  if (!clean || !data || !data.ok) {
    verifiedBuffSnap = null;
    verifiedBuffUid = clean;
    verifiedBuffAt = 0;
    return;
  }
  verifiedBuffUid = clean;
  verifiedBuffAt = Date.now();
  verifiedBuffSnap = data.exists && data.mine && data.perks ? data : null;
  for (const fn of serverSnapSubs) {
    try {
      fn(clean, data);
    } catch {}
  }
}

function getValidVerifiedBuffSnap(uid: string): GuildStateResponse | null {
  const clean = String(uid || '').trim();
  if (!clean || verifiedBuffUid !== clean || !verifiedBuffSnap) return null;
  if (verifiedBuffAt <= 0 || Date.now() - verifiedBuffAt > GUILD_BUFF_MAX_STALE_MS) {
    return null;
  }
  if (!verifiedBuffSnap.exists || !verifiedBuffSnap.mine || !verifiedBuffSnap.perks) {
    return null;
  }
  return verifiedBuffSnap;
}

function syncServerClock(serverTime?: number): void {
  const st = Number(serverTime) || 0;
  if (st > 1e12) {
    serverClockOffsetMs = st - Date.now();
  }
}

function serverNow(): number {
  return Date.now() + serverClockOffsetMs;
}

function makeGuildOpId(): string {
  return `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function notifyGuildGlobal(msg: string, kind: 'ok' | 'bad' | 'info' | 'warn' = 'info', ms = 3600): void {
  if (!msg) return;
  try {
    if (latestNotifyFn) {
      latestNotifyFn(msg, kind, ms);
      return;
    }
    const cloud = (window as any).__TTC_CLOUD;
    cloud?.bridge?.notify?.(msg, kind === 'ok' ? 'good' : kind === 'bad' ? 'bad' : 'info');
  } catch {}
}

function readLocalIdList(key: string): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.map((x) => String(x || '').trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function writeLocalIdList(key: string, ids: string[], cap = 30): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const clean = Array.from(new Set(ids.map((x) => String(x || '').trim()).filter(Boolean))).slice(-cap);
    if (clean.length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(clean));
  } catch {}
}

function loadAppliedGrantIds(uid: string): Set<string> {
  return new Set(readLocalIdList(REWARD_APPLIED_PREFIX + uid));
}

function markGrantApplied(uid: string, grantId?: string): void {
  const cleanId = String(grantId || '').trim();
  if (!uid || !cleanId) return;
  const applied = readLocalIdList(REWARD_APPLIED_PREFIX + uid);
  if (!applied.includes(cleanId)) {
    applied.push(cleanId);
    writeLocalIdList(REWARD_APPLIED_PREFIX + uid, applied, 40);
  }
  const acks = readLocalIdList(REWARD_ACK_PREFIX + uid);
  if (!acks.includes(cleanId)) {
    acks.push(cleanId);
    writeLocalIdList(REWARD_ACK_PREFIX + uid, acks, 20);
  }
}

function getPendingAckGrantIds(uid: string): string[] {
  if (!uid) return [];
  return readLocalIdList(REWARD_ACK_PREFIX + uid);
}

function clearAckedGrantIds(uid: string, acked: string[]): void {
  if (!uid || !acked.length) return;
  const rm = new Set(acked);
  const cur = readLocalIdList(REWARD_ACK_PREFIX + uid).filter((id) => !rm.has(id));
  writeLocalIdList(REWARD_ACK_PREFIX + uid, cur, 20);
}

function applyRecoveredGrants(
  uid: string,
  grants: readonly GuildUnclaimedGrant[] | null | undefined,
  lang: GuildLang = getFallbackGuildLang(),
): void {
  if (!uid || !Array.isArray(grants) || grants.length === 0) return;
  const unapplied = filterUnappliedGuildGrants(grants, loadAppliedGrantIds(uid));
  if (unapplied.length === 0) return;
  let totalMoney = 0;
  let totalFruit = 0;
  const recoveredIds: string[] = [];
  for (const g of unapplied) {
    markGrantApplied(uid, g.id);
    recoveredIds.push(g.id);
    totalMoney += Math.max(0, Math.floor(Number(g.money) || 0));
    totalFruit += Math.max(0, Math.floor(Number(g.fruit) || 0));
  }
  if (totalMoney > 0) {
    try {
      (window as any).__TTC_CLOUD?.bridge?.grantReferralMoney?.(totalMoney);
    } catch {}
  }
  if (totalFruit > 0) {
    try {
      grantTrustedFruit(totalFruit, 'guild_reward');
    } catch {}
  }
  if (totalMoney > 0 || totalFruit > 0) {
    try {
      (window as any).__TTC_CLOUD?.syncNow?.();
    } catch {}
    const parts: string[] = [];
    if (totalMoney > 0) parts.push(`+${totalMoney.toLocaleString('vi-VN')}đ`);
    if (totalFruit > 0) parts.push(`+${totalFruit.toLocaleString('vi-VN')} ${pick3(lang, 'Vé Fruit', 'Fruit Tickets', 'Tiket Fruit')}`);
    notifyGuildGlobal(
      pick3(
        lang,
        `Đã nhận lại quà hội chưa về máy: ${parts.join(', ')}!`,
        `Recovered pending Guild rewards: ${parts.join(', ')}!`,
        `Hadiah Grup tertunda berhasil diterima: ${parts.join(', ')}!`,
      ),
      'ok',
      4500,
    );
  }
  if (recoveredIds.length > 0) {
    guildStateApi({ fresh: false, ackGrant: recoveredIds.join(',') })
      .then((res) => {
        if (res?.ok) clearAckedGrantIds(uid, recoveredIds);
      })
      .catch(() => {});
  }
}

export async function hydrateGuildStateOnce(uid: string): Promise<void> {
  const clean = String(uid || '').trim();
  if (!clean || hydratedUids.has(clean) || hydratingUids.has(clean)) return;
  if (typeof localStorage !== 'undefined') {
    try {
      if (localStorage.getItem(SNAP_KEY_PREFIX + clean)) {
        // Chỉ nạp cache cho giao diện chờ tải; KHÔNG kích hoạt buff từ localStorage
        loadCachedSnapForUid(clean);
      }
    } catch {}
  }
  hydratingUids.add(clean);
  try {
    const ackIds = getPendingAckGrantIds(clean);
    const res = await guildStateApi({
      fresh: false,
      ackGrant: ackIds.length > 0 ? ackIds.join(',') : undefined,
    });
    if (res?.ok) {
      hydratedUids.add(clean);
      syncServerClock(res.serverTime);
      if (ackIds.length > 0) clearAckedGrantIds(clean, ackIds);
      saveCachedSnap(clean, res);
      setServerVerifiedSnap(clean, res);
      applyRecoveredGrants(clean, res.unclaimedGrants);
    }
  } catch {
  } finally {
    hydratingUids.delete(clean);
  }
}

export function handleGuildSaveDelta(delta: {
  ptsEarned?: number;
  tasksCompletedNow?: number;
  addDays?: number;
  completedLabels?: string[];
} | null | undefined): void {
  if (!delta || typeof delta !== 'object') return;
  const lang = getFallbackGuildLang();
  const pts = Math.max(0, Math.floor(Number(delta.ptsEarned) || 0));
  const labels = Array.isArray(delta.completedLabels) ? delta.completedLabels.filter(Boolean) : [];
  if (labels.length > 0) {
    for (const lbl of labels.slice(0, 2)) {
      notifyGuildGlobal(
        pick3(
          lang,
          `Nhiệm vụ hội xong: ${lbl}`,
          `Guild task done: ${lbl}`,
          `Misi grup selesai: ${lbl}`,
        ),
        'ok',
        3400,
      );
    }
  }
  if (pts > 0) {
    notifyGuildGlobal(
      pick3(
        lang,
        `+${pts.toLocaleString('vi-VN')} điểm hội tuần này`,
        `+${pts.toLocaleString('en-US')} Guild points this week`,
        `+${pts.toLocaleString('vi-VN')} poin grup minggu ini`,
      ),
      'ok',
      3200,
    );
    const uid = getCurrentCloudUid();
    if (uid && cachedSnap?.mine && activeUid === uid) {
      const nextSnap: GuildStateResponse = {
        ...cachedSnap,
        mine: {
          ...cachedSnap.mine,
          weekPts: (Number(cachedSnap.mine.weekPts) || 0) + pts,
        },
        week: cachedSnap.week
          ? {
              ...cachedSnap.week,
              points: (Number(cachedSnap.week.points) || 0) + pts,
            }
          : cachedSnap.week,
      };
      saveCachedSnap(uid, nextSnap);
    }
  }
}

function emitModalState() {
  const snap = { ...modalState };
  modalSubs.forEach((fn) => {
    try {
      fn(snap);
    } catch {}
  });
}

function loadCachedSnapForUid(uid: string): void {
  const clean = String(uid || '').trim();
  if (clean === activeUid) return;
  activeUid = clean;
  cachedSnap = null;
  cachedAt = 0;
  if (verifiedBuffUid !== clean) {
    verifiedBuffSnap = null;
    verifiedBuffUid = clean;
    verifiedBuffAt = 0;
  }
  if (!clean || typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(SNAP_KEY_PREFIX + clean);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data && typeof parsed.data === 'object') {
      cachedSnap = parsed.data as GuildStateResponse;
      cachedAt = Number(parsed.savedAt) || 0;
    }
  } catch {}
}

function saveCachedSnap(uid: string, data: GuildStateResponse | null): void {
  const clean = String(uid || '').trim();
  if (!clean) return;
  activeUid = clean;
  cachedSnap = data;
  cachedAt = Date.now();
  if (typeof localStorage === 'undefined') return;
  try {
    if (!data) {
      localStorage.removeItem(SNAP_KEY_PREFIX + clean);
    } else {
      localStorage.setItem(SNAP_KEY_PREFIX + clean, JSON.stringify({ savedAt: cachedAt, data }));
      if (data.mine || data.myApplication || (Array.isArray(data.appliedGuildIds) && data.appliedGuildIds.length > 0)) {
        try {
          (window as any).__TTC_GUILD_TUT?.markDone?.(clean);
        } catch {}
      }
    }
  } catch {}
}

function getSeenId(prefix: string, uid: string): number {
  if (!uid || typeof localStorage === 'undefined') return 0;
  try {
    return Number(localStorage.getItem(prefix + uid) || 0) || 0;
  } catch {
    return 0;
  }
}

function setSeenId(prefix: string, uid: string, id: number): void {
  if (!uid || !id || typeof localStorage === 'undefined') return;
  try {
    const prev = getSeenId(prefix, uid);
    if (id > prev) localStorage.setItem(prefix + uid, String(id));
  } catch {}
}

function getCurrentCloudUid(): string {
  try {
    const cloud = (window as any).__TTC_CLOUD;
    return String(cloud?.user?.uid || '').trim();
  } catch {
    return '';
  }
}

export function isGuildMember(): boolean {
  const uid = getCurrentCloudUid();
  if (!uid) return false;
  loadCachedSnapForUid(uid);
  return Boolean(cachedSnap?.exists && cachedSnap?.mine);
}

export function getGuildActiveBuffs(): GuildActiveBuffs {
  const uid = getCurrentCloudUid();
  if (!uid) return EMPTY_GUILD_BUFFS;
  const verified = getValidVerifiedBuffSnap(uid);
  if (!verified || !verified.mine || !verified.perks) {
    return EMPTY_GUILD_BUFFS;
  }
  const guildLevel = computeGuildLevelFromXp(verified.guild?.xp || 0).level;
  const buffsEligible = verified.mine.buffEligible !== false;
  const buffBlockReason = verified.mine.buffBlockReason || '';
  return computeGuildActiveBuffs(verified.perks.owned, verified.perks.gold, serverNow(), {
    guildLevel,
    buffsEligible,
    buffBlockReason,
  });
}

export function getGuildActiveBuffDetails(): {
  buffs: GuildActiveBuffs;
  activePerks: Array<{ id: GuildPerkId; tier: number }>;
  goldEndAt: number;
  goldTier: number;
  guildLevel: number;
} | null {
  const uid = getCurrentCloudUid();
  if (!uid) return null;
  const verified = getValidVerifiedBuffSnap(uid);
  if (!verified || !verified.mine || !verified.perks) {
    return null;
  }
  const nowMs = serverNow();
  const guildLevel = computeGuildLevelFromXp(verified.guild?.xp || 0).level;
  const buffsEligible = verified.mine.buffEligible !== false;
  const buffBlockReason = verified.mine.buffBlockReason || '';
  const buffs = computeGuildActiveBuffs(verified.perks.owned, verified.perks.gold, nowMs, {
    guildLevel,
    buffsEligible,
    buffBlockReason,
  });
  const owned = verified.perks.owned && typeof verified.perks.owned === 'object' ? verified.perks.owned : {};
  const activePerks: Array<{ id: GuildPerkId; tier: number }> = [];
  for (const def of GUILD_PERKS) {
    if (def.cmd) continue;
    const entry = owned[def.id];
    const tier = Math.max(0, Math.floor(Number(entry?.tier) || 0));
    if (entry?.on && tier > 0) {
      activePerks.push({ id: def.id, tier });
    }
  }
  const goldEndAt =
    buffs.goldHourActive && verified.perks.gold?.endAt
      ? Number(verified.perks.gold.endAt) || 0
      : 0;
  return { buffs, activePerks, goldEndAt, goldTier: buffs.goldHourTier || 1, guildLevel };
}

export function openGuildModal(tab: GuildTabId = 'week'): void {
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.prepareOpen?.('guild'); } catch {}
  }
  modalState = { open: true, tab };
  emitModalState();
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }
}

export function closeGuildModal(): void {
  if (!modalState.open) return;
  modalState = { ...modalState, open: false };
  emitModalState();
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }
}

export function isGuildModalOpen(): boolean {
  return modalState.open;
}

export function subscribeGuildModal(fn: (st: GuildModalState) => void): () => void {
  modalSubs.add(fn);
  return () => modalSubs.delete(fn);
}

function fmtNum(n: number, lang: GuildLang = 'vi'): string {
  const loc = lang === 'en' ? 'en-US' : lang === 'id' ? 'id-ID' : 'vi-VN';
  return Math.floor(Number(n) || 0).toLocaleString(loc);
}

function fmtCountdownText(ms: number, lang: GuildLang): string {
  const clean = Math.max(0, Math.floor(Number(ms) || 0));
  const days = Math.floor(clean / DAY_MS);
  const hours = Math.floor((clean % DAY_MS) / 3600000);
  const mins = Math.floor((clean % 3600000) / 60000);
  if (lang === 'en') {
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${Math.max(1, mins)}m`;
  }
  if (lang === 'id') {
    if (days > 0) return `${days}h ${hours}j`;
    if (hours > 0) return `${hours}j ${mins}m`;
    return `${Math.max(1, mins)}m`;
  }
  if (days > 0) return `${days} ngày ${hours} giờ`;
  if (hours > 0) return `${hours} giờ ${mins} phút`;
  return `${Math.max(1, mins)} phút`;
}

function fmtRelative(ts: number | undefined, lang: GuildLang): string {
  const t = Number(ts) || 0;
  if (!t) return pick3(lang, 'mới đây', 'just now', 'baru saja');
  const diff = Math.max(0, Date.now() - t);
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return pick3(lang, 'vừa online', 'online now', 'baru online');
  if (mins < 60) return pick3(lang, `${mins} phút trước`, `${mins}m ago`, `${mins}m lalu`);
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return pick3(lang, `${hrs} giờ trước`, `${hrs}h ago`, `${hrs}j lalu`);
  const days = Math.floor(hrs / 24);
  return pick3(lang, `${days} ngày trước`, `${days}d ago`, `${days}h lalu`);
}

function fmtClockVn(ts?: number): string {
  const t = Number(ts) || 0;
  if (!t) return '';
  const d = new Date(t + VN_OFFSET_MS);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function fmtDateVn(ts?: number, _lang: GuildLang = 'vi'): string {
  const t = Number(ts) || 0;
  if (!t) return '';
  const d = new Date(t + VN_OFFSET_MS);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function fmtClockDateVn(ts?: number, lang: GuildLang = 'vi'): string {
  const t = Number(ts) || 0;
  if (!t) return '';
  return `${fmtClockVn(t)} ${fmtDateVn(t, lang)}`;
}

function fmtMins(mins: number, lang: GuildLang): string {
  const m = Math.max(1, Math.round(mins));
  if (m < 60) return pick3(lang, `${m} phút`, `${m}m`, `${m}m`);
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (lang === 'en') return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
  if (lang === 'id') return rem ? `${hrs}j ${rem}m` : `${hrs}j`;
  return rem ? `${hrs}g ${rem}p` : `${hrs} giờ`;
}

function fmtCountdownHMS(ms: number, lang: GuildLang): string {
  const clean = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(clean / 3600);
  const m = Math.floor((clean % 3600) / 60);
  const s = clean % 60;
  if (hrs > 0) {
    if (lang === 'en') return `${hrs}h ${String(m).padStart(2, '0')}m`;
    if (lang === 'id') return `${hrs}j ${String(m).padStart(2, '0')}m`;
    return `${hrs}g ${String(m).padStart(2, '0')}p`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getWeekNumber(weekKey?: string): string {
  const raw = String(weekKey || getVnWeekKey());
  const m = raw.match(/W(\d+)/i);
  return m ? String(parseInt(m[1], 10)) : '';
}

function getDayResetRemainMs(nowMs: number): number {
  const dayKey = getVnDayKey(nowMs);
  const nextMidnight = Date.parse(`${dayKey}T00:00:00Z`) - VN_OFFSET_MS + DAY_MS;
  return Math.max(60000, nextMidnight - nowMs);
}

function getTagTierClass(level: number): string {
  if (level >= 10) return 't-diamond';
  if (level >= 8) return 't-gold';
  if (level >= 6) return 't-silver';
  if (level >= 3) return 't-bronze';
  return '';
}

function getShopItemDef(itemId?: string): GuildShopItemDef | null {
  return itemId ? findGuildShopItemDef(itemId) : null;
}

function getShopItemText(item: GuildShopItemDef, lang: GuildLang): { name: string; desc: string } {
  const entry = SHOP_ITEM_I18N[item.id];
  return {
    name: entry ? pick3(lang, entry.name[0], entry.name[1], entry.name[2]) : item.name,
    desc: entry ? pick3(lang, entry.desc[0], entry.desc[1], entry.desc[2]) : item.desc,
  };
}

function getChestLabel(chestId: string | undefined, fallbackName: string | undefined, lang: GuildLang): string {
  if (chestId && CHEST_NAME_I18N[chestId]) {
    const arr = CHEST_NAME_I18N[chestId];
    return pick3(lang, arr[0], arr[1], arr[2]);
  }
  if (fallbackName) {
    for (const arr of Object.values(CHEST_NAME_I18N)) {
      if (arr[0].toLowerCase() === fallbackName.toLowerCase()) {
        return pick3(lang, arr[0], arr[1], arr[2]);
      }
    }
  }
  return fallbackName || pick3(lang, 'Rương Hội', 'Guild Chest', 'Peti Grup');
}

function getPerkName(perkId: string, fallback: string, lang: GuildLang): string {
  const entry = PERK_I18N[perkId as GuildPerkId];
  return entry ? pick3(lang, entry.name[0], entry.name[1], entry.name[2]) : fallback;
}

function localizePerkNameFromVi(viName: string, lang: GuildLang): string {
  if (lang === 'vi') return viName;
  for (const def of GUILD_PERKS) {
    if (def.name.toLowerCase() === viName.toLowerCase()) {
      return getPerkName(def.id, def.name, lang);
    }
  }
  return viName;
}

function getRoleMeta(role: string | undefined, lang: GuildLang): [string, string, string] {
  if (role === 'leader') return [pick3(lang, 'Chủ hội', 'Leader', 'Ketua'), 'crown', 'r-leader'];
  if (role === 'vice') return [pick3(lang, 'Phó hội', 'Vice', 'Wakil'), 'star', 'r-vice'];
  return ['', '', ''];
}

function localizeLedgerNote(note: string | undefined, isOut: boolean, lang: GuildLang): string {
  const raw = String(note || '').trim();
  if (!raw) return isOut ? pick3(lang, 'Chi quỹ', 'Spent', 'Keluar') : pick3(lang, 'Góp quỹ', 'Deposit', 'Setoran');
  if (lang === 'vi') return raw;
  if (raw === 'Góp Quỹ Hội') return pick3(lang, raw, 'Guild Fund Deposit', 'Setoran Kas Grup');
  const cancelMatch = raw.match(/hoàn\s*(\d+)%/i);
  if (raw.includes('hủy công trình') || raw.startsWith('Hủy xây')) {
    const pct = cancelMatch ? cancelMatch[1] : String(Math.round(GUILD_CANCEL_REFUND * 100));
    return pick3(lang, raw, `${pct}% upgrade cancel refund`, `Kembali ${pct}% batal bangun`);
  }
  const goldTierMatch = raw.match(/Giờ Vàng(?:\s+Bậc\s+(\d+))?/i);
  if (raw.startsWith('Kích hoạt Giờ Vàng') || raw.startsWith('Hẹn Giờ Vàng')) {
    const tierSuffix = goldTierMatch?.[1] ? ` T${goldTierMatch[1]}` : '';
    return pick3(lang, raw, `Golden Hour${tierSuffix} (60m)`, `Jam Emas${tierSuffix} (60m)`);
  }
  if (raw.startsWith('Hủy lịch Giờ Vàng')) return pick3(lang, raw, 'Cancelled Golden Hour (100% refund)', 'Batal Jam Emas (kembali 100%)');
  const startMatch = raw.match(/^Khởi công (.+?) (?:Cấp|Bậc) (\d+)$/i);
  if (startMatch) {
    const pName = localizePerkNameFromVi(startMatch[1], lang);
    return pick3(lang, raw, `Started ${pName} Tier ${startMatch[2]}`, `Mulai ${pName} Lv.${startMatch[2]}`);
  }
  return raw;
}

function localizeNewsText(text: string | undefined, lang: GuildLang): string {
  const raw = String(text || '');
  if (lang === 'vi' || !raw) return raw;

  let m: RegExpMatchArray | null;
  if ((m = raw.match(/^🏆 Chúc mừng! Hội đã thăng lên Cấp (\d+)(?: \(mở rộng (\d+) chỗ\))?!$/))) {
    const slots = m[2] ? (lang === 'en' ? ` (${m[2]} slots)` : ` (${m[2]} slot)`) : '';
    return lang === 'en' ? `🏆 Congrats! Guild reached Lv.${m[1]}${slots}!` : `🏆 Selamat! Grup naik ke Lv.${m[1]}${slots}!`;
  }
  if ((m = raw.match(/^👋 Chủ tiệm "(.+?)" vừa gia nhập Hội!$/))) {
    return lang === 'en' ? `👋 "${m[1]}" joined the Guild!` : `👋 "${m[1]}" bergabung ke Grup!`;
  }
  if ((m = raw.match(/^🚪 Chủ tiệm "(.+?)" vừa rời Hội\.$/))) {
    return lang === 'en' ? `🚪 "${m[1]}" left the Guild.` : `🚪 "${m[1]}" keluar dari Grup.`;
  }
  if ((m = raw.match(/^👢 (.+?) đã mời "(.+?)" ra khỏi Hội\.$/))) {
    return lang === 'en' ? `👢 ${m[1]} removed "${m[2]}" from the Guild.` : `👢 ${m[1]} mengeluarkan "${m[2]}" dari Grup.`;
  }
  if ((m = raw.match(/^👑 (.+?) đã chuyển quyền Chủ Hội cho "(.+?)"!$/))) {
    return lang === 'en' ? `👑 ${m[1]} transferred Guild leadership to "${m[2]}"!` : `👑 ${m[1]} mengalihkan Ketua Grup ke "${m[2]}"!`;
  }
  if ((m = raw.match(/^✏️ (.+?) đã đổi tên hội thành "(.+?)" \[(.+?)\]!$/))) {
    return lang === 'en' ? `✏️ ${m[1]} renamed the Guild to "${m[2]}" [${m[3]}]!` : `✏️ ${m[1]} mengubah nama Grup menjadi "${m[2]}" [${m[3]}]!`;
  }
  if ((m = raw.match(/^✅ (.+?) đã duyệt "(.+?)" gia nhập Hội!$/))) {
    return lang === 'en' ? `✅ ${m[1]} approved "${m[2]}" to join!` : `✅ ${m[1]} menyetujui "${m[2]}" masuk!`;
  }
  if ((m = raw.match(/^📌 (.+?) vừa cập nhật Thông báo ghim của Hội\.$/))) {
    return lang === 'en' ? `📌 ${m[1]} updated the pinned Guild notice.` : `📌 ${m[1]} memperbarui pengumuman Grup.`;
  }
  if ((m = raw.match(/^⭐ "(.+?)" đã được bổ nhiệm làm Phó Hội!$/))) {
    return lang === 'en' ? `⭐ "${m[1]}" was promoted to Vice Leader!` : `⭐ "${m[1]}" diangkat menjadi Wakil Ketua!`;
  }
  if ((m = raw.match(/^ℹ️ "(.+?)" trở về vai trò Thành viên\.$/))) {
    return lang === 'en' ? `ℹ️ "${m[1]}" returned to Member role.` : `ℹ️ "${m[1]}" kembali menjadi Anggota.`;
  }
  if ((m = raw.match(/^↩️ (.+?) đã hủy lịch Giờ Vàng sắp tới \(hoàn (\d+) quỹ\)\.$/))) {
    return lang === 'en'
      ? `↩️ ${m[1]} cancelled upcoming Golden Hour (${m[2]} fund refunded).`
      : `↩️ ${m[1]} membatalkan Jam Emas (kembali ${m[2]} kas).`;
  }
  if ((m = raw.match(/^🏗️ (.+?) đã khởi công nâng "(.+?)" lên (?:Cấp|Bậc) (\d+)!$/))) {
    const pName = localizePerkNameFromVi(m[2], lang);
    return lang === 'en'
      ? `🏗️ ${m[1]} started upgrading "${pName}" to Tier ${m[3]}!`
      : `🏗️ ${m[1]} mulai upgrade "${pName}" ke Lv.${m[3]}!`;
  }
  if ((m = raw.match(/^🎉 (?:Phúc lợi|Kỹ năng) "(.+?)" đã hoàn tất nâng lên (?:Cấp|Bậc) (\d+)!$/))) {
    const pName = localizePerkNameFromVi(m[1], lang);
    return lang === 'en'
      ? `🎉 Perk "${pName}" reached Tier ${m[2]}!`
      : `🎉 Skill "${pName}" selesai naik ke Lv.${m[2]}!`;
  }
  if ((m = raw.match(/^✨ (.+?) đã hẹn GIỜ VÀNG HỘI(?: Bậc (\d+))? \((.+?), kéo dài 60 phút\):/))) {
    const tierStr = m[2] ? ` T${m[2]}` : '';
    const timeRaw = m[3].trim();
    const minMatch = timeRaw.match(/sau (\d+) phút/i);
    const timeLoc = minMatch
      ? lang === 'en'
        ? `in ${minMatch[1]}m`
        : `dalam ${minMatch[1]}m`
      : timeRaw.toLowerCase().includes('ngay')
        ? (lang === 'en' ? 'RIGHT NOW' : 'SEKARANG')
        : timeRaw;
    return lang === 'en'
      ? `✨ ${m[1]} scheduled GOLDEN HOUR${tierStr} (${timeLoc}, 60m)!`
      : `✨ ${m[1]} menjadwalkan JAM EMAS${tierStr} (${timeLoc}, 60m)!`;
  }
  if ((m = raw.match(/^🎊 Hội(?: chính thức)? "(.+?)" \[(.+?)\] đã (?:chính thức )?thành lập!/))) {
    return lang === 'en'
      ? `🎊 Guild "${m[1]}" [${m[2]}] has been founded! Welcome all shop owners.`
      : `🎊 Grup "${m[1]}" [${m[2]}] telah berdiri! Selamat bergabung semuanya.`;
  }
  if ((m = raw.match(/^🎯 Cả hội hoàn thành nhiệm vụ tuần: (.+)!$/))) {
    return lang === 'en'
      ? `🎯 Guild completed weekly task: ${m[1]}!`
      : `🎯 Grup menyelesaikan misi minggu: ${m[1]}!`;
  }
  if ((m = raw.match(/^📦 Tổng kết tuần ([^:]+): Hội đạt ([\d.,]+) điểm \((.+?)\)\./))) {
    const chestLbl = m[3] === 'chưa đạt rương' ? (lang === 'en' ? 'no chest yet' : 'belum ada peti') : getChestLabel(undefined, m[3], lang);
    return lang === 'en'
      ? `📦 Week ${m[1]} recap: Guild scored ${m[2]} pts (${chestLbl}). Eligible members can claim rewards in Week tab!`
      : `📦 Rekap minggu ${m[1]}: Grup raih ${m[2]} poin (${chestLbl}). Anggota memenuhi syarat bisa klaim di tab Minggu!`;
  }
  return raw;
}

export function renderGuildPixelIcon(U: any, size = 22) {
  return U('img', {
    src: flagSpriteUrl('#e11d48', 'crown', 2),
    alt: '',
    draggable: false,
    className: 'pxi',
    style: {
      width: `${Math.round(size * 0.78)}px`,
      height: `${Math.round(size * 1.15)}px`,
      display: 'block',
      flexShrink: 0,
      imageRendering: 'pixelated',
    },
  });
}

function renderTag(U: any, tag: string, level: number, color: string) {
  return U('span', {
    class: `gd-tag ${getTagTierClass(level)}`,
    style: { '--tag': color || '#1f6fc4' } as any,
    children: tag || 'HOI',
  });
}

const RANK_TITLE_I18N: Record<string, [string, string, string]> = {
  t_guild_1_lead: ['Bá Chủ Phố Hội', 'Guild Overlord', 'Penguasa Jalanan'],
  t_guild_1_mem: ['Kim Kỵ Đệ Nhất Hội', 'Top Guild Knight', 'Ksatria Juara 1'],
  t_guild_2_lead: ['Ngân Vương Phố Hội', 'Silver Guild King', 'Raja Perak Grup'],
  t_guild_2_mem: ['Ngân Kỵ Á Quân Hội', 'Runner-Up Knight', 'Ksatria Juara 2'],
  t_guild_3_lead: ['Hỏa Lĩnh Phố Hội', 'Flame Guild Chief', 'Panglima Api Grup'],
  t_guild_3_mem: ['Hỏa Vệ Hạng Ba Hội', 'Top 3 Flame Guard', 'Penjaga Api Juara 3'],
};

function localizeRankTitleName(id: string | undefined, fallback: string, lang: GuildLang): string {
  const row = id ? RANK_TITLE_I18N[id] : undefined;
  return row ? pick3(lang, row[0], row[1], row[2]) : fallback;
}

function renderGuildRankTitle(
  U: any,
  title: { id?: string; name?: string; rank?: number; isLead?: boolean; tag?: string } | null | undefined,
  lang: GuildLang,
  opts?: { sm?: boolean; tag?: string }
) {
  if (!title || !title.id) return null;
  const rank = Math.max(1, Math.min(3, Math.floor(Number(title.rank) || 1)));
  const isLead = Boolean(title.isLead);
  const label = localizeRankTitleName(title.id, title.name || '', lang);
  const roleTitle = isLead
    ? pick3(lang, 'Chủ hội', 'Leader', 'Ketua')
    : pick3(lang, 'Thành viên', 'Member', 'Anggota');
  return U('span', {
    class: `ttl gtt gtt-${rank}${opts?.sm ? ' sm' : ''}${isLead ? ' gtt-lead' : ' gtt-mem'}`,
    title: pick3(
      lang,
      `Top ${rank} BXH Hội tuần · ${roleTitle}`,
      `Top ${rank} Weekly Guild Rank · ${roleTitle}`,
      `Top ${rank} Peringkat Grup · ${roleTitle}`
    ),
    children: [
      U('i', { class: 'gtt-shine', 'aria-hidden': 'true' }),
      U('i', { class: 'gtt-sp s1', 'aria-hidden': 'true' }),
      U('i', { class: 'gtt-sp s2', 'aria-hidden': 'true' }),
      isLead && U('i', { class: 'gtt-sp s3', 'aria-hidden': 'true' }),
      pxImg(U, isLead ? 'crown' : 'star', 1),
      U('b', { children: label }),
      isLead && pxImg(U, 'crown', 1),
    ],
  });
}

function renderShopBadge(
  U: any,
  badgeId: string | undefined,
  guildColor: string | undefined,
  lang: GuildLang,
  opts?: { sm?: boolean }
) {
  if (!badgeId) return null;
  const def = getShopItemDef(badgeId);
  if (!def) return null;
  const txt = getShopItemText(def, lang);
  const isLegend = def.rarity === 'legend';
  return U('span', {
    class: `ttl gttl${opts?.sm ? ' sm' : ''} ${isLegend ? 'g-legend' : 'g-pillar'}`,
    style: !isLegend ? ({ '--g': def.color || guildColor || '#7c3aed' } as any) : undefined,
    children: [
      pxImg(U, isLegend ? 'star' : 'crown', 1),
      ` ${txt.name}`,
      isLegend && pxImg(U, 'star', 1),
    ],
  });
}

function renderEmblem(U: any, icon: string, color: string, sm = false, lv = 0, lang: GuildLang = 'vi') {
  return U('span', {
    class: `gd-emblem${sm ? ' sm' : ''}`,
    style: { background: color || '#e11d48' },
    children: [
      pxImg(U, mapGuildIconToKey(icon), 3),
      lv > 0 && U('b', { children: pick3(lang, `Cấp ${lv}`, `Lv.${lv}`, `Lv.${lv}`) }),
    ],
  });
}

function renderBar(U: any, value: number, max: number, cls = '') {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return U('div', {
    class: `gd-bar${cls ? ` ${cls}` : ''}`,
    role: 'progressbar',
    'aria-valuenow': Math.floor(value),
    'aria-valuemax': Math.floor(max),
    children: U('span', { style: { width: `${pct.toFixed(2)}%` } }),
  });
}

function renderAvatar(
  U: any,
  name: string,
  opts?: { cls?: string; roleCls?: string; frameId?: string; guildColor?: string }
) {
  const initial = (String(name || '?').trim()[0] || '?').toUpperCase();
  const hasFrame = Boolean(opts?.frameId);
  const frameHex =
    opts?.frameId === 'frame_jade'
      ? '#0d9488'
      : opts?.frameId === 'frame_gold'
        ? '#eab308'
        : opts?.guildColor || '#e11d48';
  return U('span', {
    class: `${opts?.cls || 'gd-av'}${opts?.roleCls ? ` ${opts.roleCls}` : ''}${hasFrame ? ' gfr' : ''}`,
    style: hasFrame ? ({ '--g': frameHex } as any) : undefined,
    children: [
      initial,
      hasFrame && U('img', { src: frameFlagUrl(frameHex), alt: '', draggable: false }),
    ],
  });
}

function renderPerkDots(U: any, tier: number, maxTier: number, building: boolean) {
  const dots = [];
  for (let i = 1; i <= maxTier; i++) {
    const cls = i <= tier ? 'f' : building && i === tier + 1 ? 'n' : '';
    dots.push(U('i', { key: i, class: cls }));
  }
  return U('span', { class: 'sk-pips', 'aria-hidden': 'true', children: dots });
}

function renderActiveBuffChips(
  U: any,
  perks: GuildStateResponse['perks'],
  activeBuffs: GuildActiveBuffs,
  lang: GuildLang,
  guildLevel = 0
) {
  if (activeBuffs.buffsEligible === false) {
    return [
      U('span', {
        key: 'buff-paused',
        class: 'gd-chip warn',
        children: [
          pxImg(U, 'lock', 1),
          pick3(
            lang,
            `Buff Hội tạm dừng (tuần trước < ${GUILD_MIN_CHEST_PTS}đ)`,
            `Guild buffs paused (last wk < ${GUILD_MIN_CHEST_PTS} pts)`,
            `Buff Grup jeda (minggu lalu < ${GUILD_MIN_CHEST_PTS})`
          ),
        ],
      }),
    ];
  }
  const chips: any[] = [];
  if (guildLevel >= 1) {
    const lvDef = getGuildLevelDef(guildLevel);
    const pb = lvDef.passiveBuff;
    const parts: string[] = [];
    if (pb.customersPct > 0) parts.push(`+${pb.customersPct}${pick3(lang, '% khách', '% guests', '% tamu')}`);
    if (pb.patiencePct > 0) parts.push(`+${pb.patiencePct}${pick3(lang, '% kiên nhẫn', '% patience', '% sabar')}`);
    if (pb.tipPct > 0) parts.push(`+${pb.tipPct}% tip`);
    if (parts.length) {
      chips.push(
        U('span', {
          key: 'lv-passive',
          class: 'gd-chip buff',
          children: [pxImg(U, 'crown', 1), parts.join(' · ')],
        })
      );
    }
  }
  if (perks?.owned) {
    for (const def of GUILD_PERKS) {
      if (def.cmd || def.soon) continue;
      const entry = perks.owned[def.id];
      if (!entry?.on || !entry.tier) continue;
      const val = def.values[Math.min(def.maxTier, entry.tier) - 1] || 0;
      const meta = PERK_I18N[def.id];
      const sign = meta.sign || '+';
      const unitStr = pick3(lang, meta.unit[0], meta.unit[1], meta.unit[2]);
      chips.push(
        U('span', {
          key: def.id,
          class: 'gd-chip buff',
          children: [pxImg(U, meta.ico, 1), `${sign}${val}${unitStr}`],
        })
      );
    }
  }
  if (activeBuffs.goldHourActive) {
    const gSpec = getGuildGoldTierSpec(activeBuffs.goldHourTier || 1);
    chips.push(
      U('span', {
        key: 'gold-hour',
        class: 'gd-chip buff',
        children: [
          pxImg(U, 'gold_clock', 1),
          pick3(
            lang,
            `Giờ Vàng B${gSpec.tier} (+${gSpec.customersPct}% khách · +${gSpec.tipPct}% tip)`,
            `Golden Hr T${gSpec.tier} (+${gSpec.customersPct}% guests · +${gSpec.tipPct}% tip)`,
            `Jam Emas L${gSpec.tier} (+${gSpec.customersPct}% tamu · +${gSpec.tipPct}% tip)`
          ),
        ],
      })
    );
  }
  if (!chips.length) {
    chips.push(
      U('span', {
        key: 'none',
        class: 'gd-chip off',
        children: pick3(lang, 'Chưa bật kỹ năng nào', 'No active perks', 'Belum ada skill aktif'),
      })
    );
  }
  return chips;
}

// ============================================================================
// MAIN MODAL COMPONENT
// ============================================================================

export function renderGuildModal(rt: GuildUIRuntime) {
  const { U, I, qf, L, H, G, P, useCloudState } = rt;
  const lang: GuildLang = rt.lang ? normalizeGuildLang(rt.lang) : getFallbackGuildLang();
  const t = (vi: string, en: string, id: string): string =>
    rt.tr3 ? rt.tr3(vi, en, id) : pick3(lang, vi, en, id);
  const h = (n: number): string => fmtNum(n, lang);

  const shopLevel = Math.max(1, Math.floor(Number(rt.shopLevel) || 1));
  const shopDay = Math.max(1, Math.floor(Number(rt.shopState?.day) || 1));
  const shopName = String(rt.shopName || '').trim() || t('Tiệm Trái Cây', 'Fruit Shop', 'Toko Buah');
  const cloud = useCloudState ? useCloudState() : null;
  const uid = String(cloud?.user?.uid || '').trim();

  const [mState, setMState]: [GuildModalState, (v: GuildModalState) => void] = I(() => ({ ...modalState }));
  const [data, setData]: [GuildStateResponse | null, (v: GuildStateResponse | null) => void] = I(() => {
    if (uid) {
      loadCachedSnapForUid(uid);
      return cachedSnap;
    }
    return null;
  });
  const [loading, setLoading]: [boolean, (v: boolean) => void] = I(false);
  const [busyKey, setBusyKey]: [string, (v: string) => void] = I('');
  const [errMsg, setErrMsg]: [string, (v: string) => void] = I('');
  const [confirmKey, setConfirmKey]: [string, (v: string) => void] = I('');

  // Exact original navigation states
  const [subView, setSubView]: [SubView, (v: SubView) => void] = I('main');
  const [devSub, setDevSub]: [DevSubTab, (v: DevSubTab) => void] = I('level');
  const [shopSub, setShopSub]: [ShopSubTab, (v: ShopSubTab) => void] = I('show');
  const [selectedChestId, setSelectedChestId]: [string, (v: string) => void] = I('');
  const [sheetPerkId, setSheetPerkId]: [string, (v: string) => void] = I('');
  const [goldOptDelay, setGoldOptDelay]: [number, (v: number) => void] = I(0);

  // Members tab states (exact original n1: sort + showAll + manageUid + server-cached search)
  const [memberSort, setMemberSort]: [MemberSortKey, (v: MemberSortKey) => void] = I('points');
  const [memberShowAll, setMemberShowAll]: [boolean, (v: boolean) => void] = I(false);
  const [manageUid, setManageUid]: [string, (v: string) => void] = I('');
  const [memberQuery, setMemberQuery]: [string, (v: string) => void] = I('');
  const [memberSearchResults, setMemberSearchResults]: [GuildMemberItem[] | null, (v: GuildMemberItem[] | null) => void] = I(null);
  const [memberSearching, setMemberSearching]: [boolean, (v: boolean) => void] = I(false);

  // Fund & Donate states (exact original f1 & i1)
  const [fundPick, setFundPick]: [number | 'all', (v: number | 'all') => void] = I(500);
  const [fundCustom, setFundCustom]: [string, (v: string) => void] = I('');
  const [fundShowAllDonors, setFundShowAllDonors]: [boolean, (v: boolean) => void] = I(false);
  const [xpPick, setXpPick]: [number, (v: number) => void] = I(100);
  const [perkFilter, setPerkFilter]: [string, (v: string) => void] = I('all');
  const [claimDismissed, setClaimDismissed]: [boolean, (v: boolean) => void] = I(false);
  const [showIntroModal, setShowIntroModal]: [boolean, (v: boolean) => void] = I(false);
  const [introPage, setIntroPage]: [number, (v: number) => void] = I(0);

  // Board / Chat / News states
  const [editingBoard, setEditingBoard]: [boolean, (v: boolean) => void] = I(false);
  const [boardDraft, setBoardDraft]: [string, (v: string) => void] = I('');
  const [chatRows, setChatRows]: [GuildChatMessage[], (v: any) => void] = I([]);
  const [newsRows, setNewsRows]: [GuildChatMessage[], (v: any) => void] = I([]);
  const [chatLoaded, setChatLoaded]: [boolean, (v: boolean) => void] = I(false);
  const [newsLoaded, setNewsLoaded]: [boolean, (v: boolean) => void] = I(false);
  const [chatInput, setChatInput]: [string, (v: string) => void] = I('');
  const [chatNextSendAt, setChatNextSendAt]: [number, (v: number) => void] = I(0);
  const [chatErr, setChatErr]: [string, (v: string) => void] = I('');
  const [chatAutoTr, setChatAutoTr]: [boolean, (v: boolean) => void] = I(() => loadChatAutoTranslatePref());
  const [, setChatTrRev]: [number, (fn: any) => void] = I(0);
  const [chatShowOrig, setChatShowOrig]: [Record<number, boolean>, (fn: any) => void] = I({});
  const [chatTranslating, setChatTranslating]: [boolean, (v: boolean) => void] = I(false);
  const [tickNow, setTickNow]: [number, (v: number) => void] = I(() => serverNow());

  // Multi-Guild Lobby, Create & Rename states
  const [lobbyQ, setLobbyQ]: [string, (v: string) => void] = I('');
  const [lobbyList, setLobbyList]: [GuildDirectoryItem[] | null, (v: GuildDirectoryItem[] | null) => void] = I(null);
  const [lobbySearching, setLobbySearching]: [boolean, (v: boolean) => void] = I(false);

  const [createForm, setCreateForm]: [
    { name: string; tag: string; icon: string; color: string; desc: string; mode: 'open' | 'apply' },
    (v: any) => void,
  ] = I({
    name: '',
    tag: '',
    icon: GUILD_ICONS[0].id,
    color: GUILD_COLORS[0],
    desc: '',
    mode: 'apply',
  });
  const [renameForm, setRenameForm]: [{ name: string; tag: string }, (v: any) => void] = I({
    name: '',
    tag: '',
  });
  const [settingsForm, setSettingsForm]: [GuildSettingsDraft, (v: any) => void] = I({
    icon: GUILD_ICONS[0].id,
    color: GUILD_COLORS[0],
    desc: '',
    mode: 'apply',
    chatEnabled: true,
  });

  const chatSeqRef = L(0);
  const newsSeqRef = L(0);
  const chatIdleRef = L(0);
  const newsIdleRef = L(0);
  const chatListRef = L(null as HTMLElement | null);
  const introAutoShownRef = L(false);
  const lastJobAutoRefreshRef = L(0);
  const [, setSeenFeedTick] = I(0);

  latestNotifyFn = G;

  const syncSeenFeed = (ch: 'chat' | 'news', guildLastId?: number, apiSeq?: number, incomingMaxId?: number) => {
    if (!uid) return;
    const prefix = ch === 'chat' ? SEEN_CHAT_PREFIX : SEEN_NEWS_PREFIX;
    const prevSeen = getSeenId(prefix, uid);
    const nextSeen = resolveGuildSeenSeq({
      currentSeenId: prevSeen,
      guildLastId,
      apiSeq,
      incomingMaxId,
    });
    if (nextSeen > prevSeen) {
      setSeenId(prefix, uid, nextSeen);
      setSeenFeedTick((x: number) => x + 1);
    }
  };

  qf(() => subscribeGuildModal((next) => setMState(next)), []);

  qf(() => {
    introAutoShownRef.current = false;
    if (!uid) {
      verifiedBuffSnap = null;
      verifiedBuffUid = '';
      verifiedBuffAt = 0;
      setData(null);
      return;
    }
    loadCachedSnapForUid(uid);
    setData(cachedSnap);
    return subscribeServerSnap((snapUid, snap) => {
      if (snapUid === uid && snap) {
        setData(snap);
      }
    });
  }, [uid]);

  qf(() => {
    if (!mState.open) return;
    setTickNow(serverNow());
    const timer = setInterval(() => setTickNow(serverNow()), 1000);
    return () => clearInterval(timer);
  }, [mState.open]);

  qf(() => {
    setConfirmKey('');
  }, [mState.tab, subView, devSub, shopSub, sheetPerkId]);

  const fetchState = async (opts?: { fresh?: boolean; silent?: boolean }) => {
    if (!uid) return;
    if (!opts?.silent) setLoading(true);
    setErrMsg('');
    try {
      const ackIds = getPendingAckGrantIds(uid);
      const res = await guildStateApi({
        fresh: opts?.fresh,
        ackGrant: ackIds.length > 0 ? ackIds.join(',') : undefined,
      });
      if (!res || !res.ok) {
        if (!opts?.silent) {
          setErrMsg(
            res?.error && lang === 'vi'
              ? res.error
              : t('Không thể tải dữ liệu Hội lúc này.', 'Unable to load Guild data right now.', 'Gagal memuat data Grup saat ini.')
          );
        }
        return;
      }
      syncServerClock(res.serverTime);
      setTickNow(serverNow());
      if (ackIds.length > 0) clearAckedGrantIds(uid, ackIds);
      applyRecoveredGrants(uid, res.unclaimedGrants, lang);
      saveCachedSnap(uid, res);
      setServerVerifiedSnap(uid, res);
      setData(res);
      if (res.guild) {
        setRenameForm({
          name: res.guild.name || '',
          tag: res.guild.tag || '',
        });
      }
    } catch (err: any) {
      if (!opts?.silent) {
        setErrMsg(
          lang === 'vi' && err?.message
            ? String(err.message)
            : t('Lỗi kết nối máy chủ Hội.', 'Guild server connection error.', 'Koneksi server Grup bermasalah.')
        );
      }
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  };

  // Tự động làm mới khi công trình kỹ năng vừa xây xong (endsAt <= serverNow)
  qf(() => {
    if (!mState.open || !uid || !data?.perks) return;
    const jobsList = Array.isArray(data.perks.jobs)
      ? data.perks.jobs
      : data.perks.job
        ? [data.perks.job]
        : [];
    const hasFinished = jobsList.some((j) => j && Number(j.endsAt) > 0 && Number(j.endsAt) <= tickNow);
    if (hasFinished && Date.now() - lastJobAutoRefreshRef.current > 8000) {
      lastJobAutoRefreshRef.current = Date.now();
      fetchState({ fresh: true, silent: true });
    }
  }, [mState.open, tickNow, uid, data?.perks]);

  qf(() => {
    if (!mState.open || !uid) return;
    setSubView('main');
    setClaimDismissed(false);
    setLobbyQ('');
    setLobbyList(null);
    setSheetPerkId('');
    setMemberQuery('');
    setMemberSearchResults(null);
    chatIdleRef.current = 0;
    newsIdleRef.current = 0;
    fetchState({ fresh: false, silent: Boolean(cachedSnap) });
  }, [mState.open, uid]);

  // Thông báo hệ thống overlay để hướng dẫn tân thủ tạm ẩn spotlight khi bảng giới thiệu Quỹ Hội đang mở
  qf(() => {
    if (typeof window === 'undefined') return;
    try {
      (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.();
    } catch {}
  }, [showIntroModal]);

  // Tự hiện 1 lần bảng giới thiệu Quỹ Hội 4 trang khi mở sảnh Tìm Hội hoặc vào Hội lần đầu
  qf(() => {
    if (!mState.open) {
      setShowIntroModal(false);
      return;
    }
    if (!uid || !data?.ok || subView !== 'main') return;
    const serverSeen = Boolean(data.introSeen || data.mine?.introSeen);
    if (serverSeen) {
      try {
        localStorage.setItem(INTRO_SEEN_PREFIX + uid, '1');
      } catch {}
      return;
    }
    if (introAutoShownRef.current) return;
    let seenLocal = false;
    try {
      seenLocal = localStorage.getItem(INTRO_SEEN_PREFIX + uid) === '1';
    } catch {}
    if (seenLocal) return;
    introAutoShownRef.current = true;
    setIntroPage(0);
    setShowIntroModal(true);
  }, [mState.open, subView, uid, Boolean(data?.ok), Boolean(data?.introSeen), Boolean(data?.mine?.introSeen)]);

  // Tìm kiếm Hội trong sảnh (debounce 350ms, ăn RAM + Edge Cache directory phía server)
  qf(() => {
    if (!mState.open || !uid || data?.mine || subView !== 'main') {
      return;
    }
    const cleanQ = lobbyQ.trim();
    if (!cleanQ) {
      setLobbyList(null);
      setLobbySearching(false);
      return;
    }
    let cancelled = false;
    setLobbySearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await guildListApi(cleanQ);
        if (cancelled) return;
        if (res?.ok && Array.isArray(res.guilds)) {
          setLobbyList(res.guilds);
        }
      } catch {
      } finally {
        if (!cancelled) setLobbySearching(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [lobbyQ, mState.open, subView, uid, Boolean(data?.mine)]);

  qf(() => {
    if (!mState.open || !uid) return;
    const isAdminKnown = Boolean(cachedSnap?.isAdmin || cloud?.isAdmin);
    const hasGuildKnown = Boolean(data?.mine || cachedSnap?.mine);
    if (!hasGuildKnown && !canAccessGuildAtLevel(shopLevel, isAdminKnown)) return;
    if (subView === 'apps' || (subView === 'main' && (mState.tab === 'members' || mState.tab === 'levels'))) {
      fetchState({ fresh: false, silent: true });
    }
  }, [mState.open, mState.tab, subView, uid]);

  qf(() => {
    if (!mState.open || !uid) return;
    if (mState.tab === 'chat' || mState.tab === 'news') return;
    if (subView === 'create' || subView === 'rename' || subView === 'settings') return;
    const isAdminKnown = Boolean(cachedSnap?.isAdmin || cloud?.isAdmin);
    const hasGuildKnown = Boolean(data?.mine || cachedSnap?.mine);
    if (!hasGuildKnown && !canAccessGuildAtLevel(shopLevel, isAdminKnown)) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchState({ fresh: false, silent: true });
    }, GUILD_STATE_POLL_MS);
    return () => clearInterval(timer);
  }, [mState.open, mState.tab, subView, uid]);

  // Đồng bộ ngầm buff & Giờ Vàng khi người chơi đang bán hàng ngoài bảng Hội (ăn Edge Cache 45s)
  qf(() => {
    if (mState.open || !uid || !data?.exists || !data?.mine) return;
    let bootTimer: any = null;
    const needsVerify = verifiedBuffUid !== uid || !verifiedBuffSnap || verifiedBuffAt <= 0;
    if (needsVerify || Date.now() - verifiedBuffAt > GUILD_BUFF_SYNC_MS) {
      bootTimer = setTimeout(() => {
        if (typeof document === 'undefined' || !document.hidden) {
          fetchState({ fresh: false, silent: true });
        }
      }, needsVerify ? 2500 : 8000);
    }
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchState({ fresh: false, silent: true });
    }, GUILD_BUFF_SYNC_MS);
    return () => {
      if (bootTimer) clearTimeout(bootTimer);
      clearInterval(timer);
    };
  }, [mState.open, uid, Boolean(data?.exists && data?.mine), shopLevel]);

  // Tìm kiếm thành viên Phố Hội (debounce 450ms, tận dụng RAM cache phía server)
  qf(() => {
    if (!mState.open || subView !== 'main' || mState.tab !== 'members' || !uid || !data?.exists || !data?.mine) {
      return;
    }
    const cleanQ = memberQuery.trim();
    if (!cleanQ) {
      setMemberSearchResults(null);
      setMemberSearching(false);
      return;
    }
    if (cleanQ.length < 2) {
      setMemberSearchResults(null);
      setMemberSearching(false);
      return;
    }
    let cancelled = false;
    setMemberSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await guildStateApi({ q: cleanQ });
        if (cancelled) return;
        if (res?.ok && Array.isArray(res.members)) {
          setMemberSearchResults(res.members);
        }
      } catch {
      } finally {
        if (!cancelled) setMemberSearching(false);
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [memberQuery, mState.open, mState.tab, subView, uid, Boolean(data?.exists && data?.mine)]);

  const refreshMemberSearch = async () => {
    const cleanQ = memberQuery.trim();
    if (cleanQ.length < 2) return;
    try {
      const res = await guildStateApi({ q: cleanQ });
      if (res?.ok && Array.isArray(res.members)) {
        setMemberSearchResults(res.members);
      }
    } catch {}
  };

  qf(() => {
    if (!mState.open || subView !== 'main' || !uid || !data?.exists || !data?.mine) return;
    if (mState.tab !== 'chat' && mState.tab !== 'news') return;

    const ch: 'chat' | 'news' = mState.tab === 'chat' ? 'chat' : 'news';
    if (ch === 'chat') chatIdleRef.current = 0;
    else newsIdleRef.current = 0;
    const curGuildLastId = ch === 'chat' ? data?.guild?.lastChatId : data?.guild?.lastNewsId;
    syncSeenFeed(ch, curGuildLastId);
    let cancelled = false;
    let timer: any = null;

    const pollOnce = async () => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.hidden) {
        timer = setTimeout(pollOnce, 20000);
        return;
      }
      const after = ch === 'chat' ? chatSeqRef.current : newsSeqRef.current;
      try {
        const res = await guildChatFetchApi(ch, after);
        if (cancelled) return;
        if (res?.ok) {
          setChatErr('');
          const incoming = Array.isArray(res.messages) ? res.messages : [];
          if (ch === 'chat') setChatLoaded(true);
          else setNewsLoaded(true);

          const maxId = incoming.reduce((acc, m) => Math.max(acc, Number(m.id) || 0), after);
          syncSeenFeed(ch, curGuildLastId, Number(res.seq) || 0, maxId);

          if (incoming.length > 0) {
            if (ch === 'chat') {
              chatSeqRef.current = Math.max(chatSeqRef.current, maxId);
              chatIdleRef.current = 0;
              setChatRows((prev: GuildChatMessage[]) => {
                if (after === 0) return incoming.slice(-GUILD_CHAT_KEEP);
                const map = new Map<number, GuildChatMessage>();
                for (const m of prev) map.set(m.id, m);
                for (const m of incoming) map.set(m.id, m);
                return Array.from(map.values())
                  .sort((a, b) => a.id - b.id)
                  .slice(-GUILD_CHAT_KEEP);
              });
            } else {
              newsSeqRef.current = Math.max(newsSeqRef.current, maxId);
              newsIdleRef.current = 0;
              setNewsRows((prev: GuildChatMessage[]) => {
                if (after === 0) return incoming.slice().reverse();
                const map = new Map<number, GuildChatMessage>();
                for (const m of prev) map.set(m.id, m);
                for (const m of incoming) map.set(m.id, m);
                return Array.from(map.values()).sort((a, b) => b.id - a.id);
              });
            }
          } else {
            if (ch === 'chat') chatIdleRef.current += 1;
            else newsIdleRef.current += 1;
          }
          if (typeof res.nextSendAt === 'number') setChatNextSendAt(res.nextSendAt);
        } else {
          if (ch === 'chat') {
            setChatErr(
              res?.error && lang === 'vi'
                ? res.error
                : t('Không tải được tin nhắn.', 'Could not load chat.', 'Gagal memuat chat.')
            );
          }
        }
      } catch {
        if (ch === 'chat') chatIdleRef.current += 1;
        else newsIdleRef.current += 1;
      }

      if (!cancelled) {
        const idle = ch === 'chat' ? chatIdleRef.current : newsIdleRef.current;
        timer = setTimeout(pollOnce, getGuildChatPollDelayMs(idle, ch === 'news'));
      }
    };

    pollOnce();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [mState.open, mState.tab, subView, uid, Boolean(data?.exists && data?.mine)]);

  qf(() => {
    if (mState.tab === 'chat' && subView === 'main' && chatListRef.current) {
      try {
        chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
      } catch {}
    }
  }, [chatRows.length, mState.tab, subView]);

  qf(() => {
    if (!mState.open || subView !== 'main' || mState.tab !== 'chat' || !chatAutoTr || !chatRows.length) {
      setChatTranslating(false);
      return;
    }
    const pendingTexts = new Set<string>();
    for (let i = chatRows.length - 1; i >= 0; i--) {
      const m = chatRows[i];
      if (!m || m.kind === 'sys') continue;
      const txt = String(m.text || '').trim();
      if (!hasTranslatableLetters(txt)) continue;
      if (!getCachedChatTranslation(lang, txt)) {
        pendingTexts.add(txt);
      }
    }
    if (pendingTexts.size === 0) {
      setChatTranslating(false);
      return;
    }
    let cancelled = false;
    setChatTranslating(true);
    Promise.all(
      Array.from(pendingTexts).map(async (txt) => {
        const res = await translateChatText(txt, lang);
        if (!cancelled && res) {
          setChatTrRev((n: number) => n + 1);
        }
      })
    ).finally(() => {
      if (!cancelled) setChatTranslating(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mState.open, mState.tab, subView, chatAutoTr, lang, chatRows]);

  if (!mState.open) return null;

  const isAdmin = Boolean(data?.isAdmin || cloud?.isAdmin);
  const shopMoney = Math.max(0, Math.floor(Number(rt.shopState?.money) || 0));
  const guild = data?.guild || null;
  const week = data?.week || null;
  const perks = data?.perks || null;
  const mine = data?.mine || null;
  const members = Array.isArray(data?.members) ? data.members : [];
  const topContributors = Array.isArray(data?.topContributors) ? data.topContributors : [];
  const donorsList = Array.isArray(data?.donors) && data.donors.length > 0 ? data.donors : topContributors;
  const lastWeekInfo = data?.lastWeek || null;
  const claimableWeeks: GuildClaimableWeek[] = Array.isArray(data?.claimableWeeks) ? data.claimableWeeks : [];
  const claimableRankWeeks: GuildClaimableRankWeek[] = Array.isArray(data?.claimableRankWeeks) ? data.claimableRankWeeks : [];
  const ownedRankTitles: GuildRankTitleSnapshot[] = Array.isArray(mine?.ownedRankTitles)
    ? mine.ownedRankTitles.filter((rtItem) => !rtItem.expiresAt || rtItem.expiresAt > tickNow)
    : [];
  const pendingApps = Array.isArray(data?.pendingApps) ? data.pendingApps : [];
  const directory = Array.isArray(data?.directory) ? data.directory : [];
  const appliedGuildIds = Array.isArray(data?.appliedGuildIds) ? data.appliedGuildIds : [];
  const appliedSet = new Set(appliedGuildIds);

  const role = mine?.role || 'member';
  const isLeader = Boolean(mine) && role === 'leader';
  const isStaff = Boolean(mine) && (role === 'leader' || role === 'vice');

  const levelInfo = computeGuildLevelFromXp(guild?.xp || 0);
  const nextLevelDef = GUILD_LEVELS.find((lv) => lv.level === levelInfo.level + 1) || null;
  const activeBuffs = computeGuildActiveBuffs(perks?.owned, perks?.gold, tickNow, {
    guildLevel: levelInfo.level,
    buffsEligible: mine ? mine.buffEligible !== false : true,
    buffBlockReason: mine?.buffBlockReason || '',
  });
  const myFruitCount = getTrustedFruitCount();
  const weekRemainMs = Math.max(0, getVnWeekEndMs(tickNow) - tickNow);
  const dayRemainMs = getDayResetRemainMs(tickNow);

  const hasUnreadChat = Boolean(guild && (guild.lastChatId || 0) > getSeenId(SEEN_CHAT_PREFIX, uid));
  const hasUnreadNews = Boolean(guild && (guild.lastNewsId || 0) > getSeenId(SEEN_NEWS_PREFIX, uid));

  const getLevelTitle = (lv: number, fallback: string) => {
    const arr = LEVEL_TITLES_I18N[lv];
    return arr ? t(arr[0], arr[1], arr[2]) : fallback;
  };

  const getShopText = (item: GuildShopItemDef) => getShopItemText(item, lang);

  const dismissIntroModal = () => {
    H.play('tap');
    introAutoShownRef.current = true;
    setShowIntroModal(false);
    if (uid) {
      try {
        localStorage.setItem(INTRO_SEEN_PREFIX + uid, '1');
      } catch {}
    }
    if (data && !(data.introSeen || data.mine?.introSeen)) {
      const nextSnap: GuildStateResponse = {
        ...data,
        introSeen: true,
        ...(data.mine ? { mine: { ...data.mine, introSeen: true } } : {}),
      };
      if (uid) saveCachedSnap(uid, nextSnap);
      setData(nextSnap);
      guildIntroSeenApi().catch(() => {});
    }
  };

  const apiErr = (res: any, viFb: string, enFb: string, idFb: string) => {
    if (lang === 'vi' && res?.error) return String(res.error);
    return t(viFb, enFb, idFb);
  };

  const setTab = (next: GuildTabId) => {
    H.play('tap');
    setSubView('main');
    setSheetPerkId('');
    modalState = { ...modalState, tab: next };
    emitModalState();
  };

  const creditRewardsSafely = (money = 0, fruit = 0) => {
    const cleanMoney = Math.max(0, Math.floor(Number(money) || 0));
    const cleanFruit = Math.max(0, Math.floor(Number(fruit) || 0));
    if (cleanMoney > 0) {
      try {
        cloud?.bridge?.grantReferralMoney?.(cleanMoney);
      } catch {}
    }
    if (cleanFruit > 0) {
      try {
        grantTrustedFruit(cleanFruit, 'guild_reward');
      } catch {}
    }
    try {
      cloud?.syncNow?.();
    } catch {}
  };

  const runAction = async (key: string, fn: () => Promise<void>) => {
    if (busyKey) return;
    setBusyKey(key);
    try {
      await fn();
    } finally {
      setBusyKey('');
    }
  };

  // --- Action Handlers ---

  const handleCreateSubmit = async (e: any) => {
    e?.preventDefault?.();
    const cleanName = normalizeGuildName(createForm.name);
    const cleanTag = normalizeGuildTag(createForm.tag);
    if (!validateGuildName(cleanName).ok || !validateGuildTag(cleanTag).ok) return;
    if (hasGuildBadWord(createForm.desc)) {
      G(
        t(
          'Mô tả Hội chứa từ ngữ không phù hợp!',
          'Guild description contains inappropriate language!',
          'Deskripsi Grup mengandung kata yang tidak pantas!',
        ),
        'bad',
      );
      return;
    }
    const createCheck = canCreateGuild({
      shopLevel,
      money: shopMoney,
      leaveLockUntil: data?.leaveLockUntil,
      nowMs: tickNow,
      isAdmin,
    });
    if (!createCheck.ok) {
      G(
        t(
          `Cần cấp tiệm ${GUILD_CREATE_LEVEL} và ${P(GUILD_CREATE_COST)} để lập hội!`,
          `Requires Shop Lv.${GUILD_CREATE_LEVEL} and ${P(GUILD_CREATE_COST)} to create a Guild!`,
          `Perlu Toko Lv.${GUILD_CREATE_LEVEL} dan ${P(GUILD_CREATE_COST)} untuk buat Grup!`
        ),
        'bad'
      );
      return;
    }
    if (confirmKey !== 'create') {
      H.play('tap');
      setConfirmKey('create');
      return;
    }
    setConfirmKey('');

    await runAction('create', async () => {
      H.play('tap');
      if (!isAdmin) {
        try {
          await cloud?.syncNow?.();
        } catch {}
      }
      const res = await guildCreateApi({
        name: cleanName,
        tag: cleanTag,
        icon: createForm.icon,
        color: createForm.color,
        desc: createForm.desc.trim().slice(0, GUILD_DESC_MAX),
        mode: createForm.mode,
        shopName,
        level: shopLevel,
      });
      if (!res?.ok) {
        G(apiErr(res, 'Không thể lập Hội lúc này.', 'Could not create Guild right now.', 'Gagal membuat Grup saat ini.'), 'bad');
        return;
      }
      const chargeCost = isAdmin ? 0 : Math.max(0, Math.floor(Number(res.cost ?? GUILD_CREATE_COST) || 0));
      if (chargeCost > 0) {
        try {
          cloud?.bridge?.spendShopMoney?.(chargeCost);
          if (res.cloudSync?.revision) {
            cloud?.noteServerCloudSync?.(res.cloudSync.revision, res.cloudSync.savedAt);
          } else {
            cloud?.syncNow?.();
          }
        } catch {}
      }
      try {
        (window as any).__TTC_GUILD_TUT?.markDone?.(uid);
      } catch {}
      H.play('ok');
      G(
        t(
          `Đã lập hội ${cleanName} [${cleanTag}] thành công!`,
          `Created Guild ${cleanName} [${cleanTag}]!`,
          `Grup ${cleanName} [${cleanTag}] berhasil dibuat!`
        ),
        'ok'
      );
      setCreateForm({ name: '', tag: '', icon: 'crown', color: GUILD_COLORS[0], desc: '', mode: 'apply' });
      setChatRows([]);
      setNewsRows([]);
      setChatLoaded(false);
      setNewsLoaded(false);
      chatSeqRef.current = 0;
      newsSeqRef.current = 0;
      setSubView('main');
      await fetchState({ fresh: true });
    });
  };


  const handleRenameSubmit = async (e: any) => {
    e?.preventDefault?.();
    if (!guild || !isLeader) return;
    const cleanName = normalizeGuildName(renameForm.name);
    const cleanTag = normalizeGuildTag(renameForm.tag);
    if (!validateGuildName(cleanName).ok || !validateGuildTag(cleanTag).ok) return;
    if (cleanName === guild.name && cleanTag === guild.tag) {
      G(t('Tên và tag mới giống hiện tại!', 'Name & tag are unchanged!', 'Nama & tag masih sama!'), 'bad');
      return;
    }
    const cdRemain = isAdmin ? 0 : getGuildRenameCooldownRemainMs(guild.renamedAt, tickNow);
    if (cdRemain > 0) {
      G(
        t(
          `Cần đợi ${fmtCountdownHMS(cdRemain, lang)} nữa mới đổi tên/tag tiếp được!`,
          `Wait ${fmtCountdownHMS(cdRemain, lang)} before renaming again!`,
          `Tunggu ${fmtCountdownHMS(cdRemain, lang)} lagi sebelum ubah nama/tag!`
        ),
        'bad'
      );
      return;
    }
    if (!isAdmin && myFruitCount < GUILD_RENAME_COST) {
      G(
        t(
          `Cần ${GUILD_RENAME_COST} Vé Fruit (bạn đang có ${h(myFruitCount)}).`,
          `Need ${GUILD_RENAME_COST} Fruit Tickets (you have ${h(myFruitCount)}).`,
          `Perlu ${GUILD_RENAME_COST} Tiket Fruit (kamu punya ${h(myFruitCount)}).`
        ),
        'bad'
      );
      return;
    }
    if (confirmKey !== 'rename') {
      H.play('tap');
      setConfirmKey('rename');
      return;
    }
    setConfirmKey('');

    await runAction('rename', async () => {
      H.play('tap');
      if (!isAdmin) {
        try {
          await cloud?.syncNow?.();
        } catch {}
      }
      const res = await guildRenameApi({ name: cleanName, tag: cleanTag });
      if (!res?.ok) {
        G(apiErr(res, 'Không thể đổi tên/tag Hội.', 'Could not rename Guild.', 'Gagal ubah nama/tag Grup.'), 'bad');
        return;
      }
      const chargeFruit = isAdmin ? 0 : Math.max(0, Math.floor(Number(res.cost ?? GUILD_RENAME_COST) || 0));
      if (chargeFruit > 0) {
        try {
          spendTrustedFruit(chargeFruit);
          if (res.cloudSync?.revision) {
            cloud?.noteServerCloudSync?.(res.cloudSync.revision, res.cloudSync.savedAt);
          } else {
            cloud?.syncNow?.();
          }
        } catch {}
      }
      H.play('ok');
      G(
        t(
          `Đã đổi hội thành ${cleanName} [${cleanTag}]!`,
          `Guild renamed to ${cleanName} [${cleanTag}]!`,
          `Grup diubah menjadi ${cleanName} [${cleanTag}]!`
        ),
        'ok'
      );
      setSubView('main');
      await fetchState({ fresh: true });
    });
  };

  const handleTransferLeader = async (targetUid: string, targetShop: string) => {
    if (!guild || !isLeader) return;
    const cKey = `tr${targetUid}`;
    if (confirmKey !== cKey) {
      H.play('tap');
      setConfirmKey(cKey);
      return;
    }
    setConfirmKey('');
    await runAction(`transfer:${targetUid}`, async () => {
      H.play('tap');
      const res = await guildTransferApi(targetUid);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể chuyển quyền Chủ hội.', 'Could not transfer leadership.', 'Gagal alihkan Ketua.'), 'bad');
        return;
      }
      H.play('ok');
      setManageUid('');
      G(
        t(
          `Đã chuyển quyền Chủ hội cho ${targetShop}!`,
          `Transferred leadership to ${targetShop}!`,
          `Ketua Grup dialihkan ke ${targetShop}!`
        ),
        'ok'
      );
      await fetchState({ fresh: true });
    });
  };

  const openSettingsView = () => {
    if (!canOpenGuildSettings(isAdmin, Boolean(guild), isLeader)) return;
    H.play('tap');
    setSettingsForm({
      icon: String(guild?.icon || GUILD_ICONS[0].id),
      color: String(guild?.color || GUILD_COLORS[0]),
      desc: String(guild?.desc || ''),
      mode: guild?.mode === 'open' ? 'open' : 'apply',
      chatEnabled: guild?.chatEnabled !== false,
    });
    setSubView('settings');
  };

  const handleSettingsSave = async (e?: any) => {
    e?.preventDefault?.();
    if (!canOpenGuildSettings(isAdmin, Boolean(guild), isLeader) || !guild) return;
    if (hasGuildBadWord(settingsForm.desc)) {
      G(
        t(
          'Mô tả Hội chứa từ ngữ không phù hợp!',
          'Guild description contains inappropriate language!',
          'Deskripsi Grup mengandung kata yang tidak pantas!',
        ),
        'bad',
      );
      return;
    }
    const { hasChanges, patch } = buildGuildSettingsPatch(guild, settingsForm);
    if (!hasChanges) {
      setSubView('main');
      return;
    }
    await runAction('settings', async () => {
      H.play('tap');
      const res = await guildSettingsApi(patch);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể lưu cài đặt Hội.', 'Could not save Guild settings.', 'Gagal menyimpan pengaturan Grup.'), 'bad');
        return;
      }
      if (data && data.guild) {
        const nextSnap: GuildStateResponse = {
          ...data,
          guild: {
            ...data.guild,
            ...patch,
          },
        };
        if (uid) saveCachedSnap(uid, nextSnap);
        setData(nextSnap);
      }
      H.play('ok');
      if (patch.chatEnabled === false) {
        G(t('Đã lưu cài đặt & tạm khóa Chat Hội!', 'Settings saved & Guild chat locked!', 'Pengaturan disimpan & Chat Grup dikunci!'), 'ok');
      } else if (patch.chatEnabled === true) {
        G(t('Đã lưu cài đặt & mở khóa Chat Hội!', 'Settings saved & Guild chat unlocked!', 'Pengaturan disimpan & Chat Grup dibuka!'), 'ok');
      } else {
        G(t('Đã lưu cài đặt Hội!', 'Guild settings saved!', 'Pengaturan Grup disimpan!'), 'ok');
      }
      setSubView('main');
      await fetchState({ fresh: true });
    });
  };

  const handleQuickToggleMode = async () => {
    if (!guild || !isLeader) return;
    const nextMode: 'open' | 'apply' = guild.mode === 'open' ? 'apply' : 'open';
    await runAction('mode', async () => {
      H.play('tap');
      const res = await guildSettingsApi({ mode: nextMode });
      if (!res?.ok) {
        G(apiErr(res, 'Không đổi được chế độ vào Hội.', 'Could not change join mode.', 'Gagal ubah mode gabung.'), 'bad');
        return;
      }
      H.play('ok');
      G(
        nextMode === 'open'
          ? t('Đã đổi sang: vào tự do.', 'Changed to: Open join.', 'Diubah ke: Bebas masuk.')
          : t('Đã đổi sang: cần duyệt đơn.', 'Changed to: Approval required.', 'Diubah ke: Perlu izin.'),
        'ok'
      );
      await fetchState({ fresh: true });
    });
  };

  const handleJoin = async (targetGuild: GuildDirectoryItem) => {
    await runAction(`join:${targetGuild.id}`, async () => {
      H.play('tap');
      if (!isAdmin) {
        try {
          await cloud?.syncNow?.();
        } catch {}
      }
      const res = await guildJoinApi({ guildId: targetGuild.id, shopName, level: shopLevel, day: shopDay });
      if (!res?.ok) {
        G(apiErr(res, 'Không thể tham gia Hội lúc này.', 'Could not join Guild right now.', 'Gagal bergabung ke Grup.'), 'bad');
        return;
      }
      H.play('ok');
      try {
        (window as any).__TTC_GUILD_TUT?.markDone?.(uid);
      } catch {}
      if (res.joined) {
        setChatRows([]);
        setNewsRows([]);
        setChatLoaded(false);
        setNewsLoaded(false);
        chatSeqRef.current = 0;
        newsSeqRef.current = 0;
      }
      G(
        res.applied
          ? t(
              `Đã gửi đơn xin vào ${targetGuild.name}! Vui lòng chờ duyệt.`,
              `Request sent to ${targetGuild.name}! Waiting for approval.`,
              `Permintaan terkirim ke ${targetGuild.name}! Menunggu izin.`
            )
          : t(
              `Chào mừng ${shopName} gia nhập ${targetGuild.name}!`,
              `Welcome ${shopName} to ${targetGuild.name}!`,
              `Selamat bergabung ${shopName} di ${targetGuild.name}!`
            ),
        'ok'
      );
      await fetchState({ fresh: true });
    });
  };

  const handleCancelApp = async (guildId: string) => {
    await runAction(`cancelApp:${guildId}`, async () => {
      H.play('tap');
      const res = await guildCancelAppApi(guildId);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể huỷ đơn.', 'Could not cancel request.', 'Gagal membatalkan permintaan.'), 'bad');
        return;
      }
      G(t('Đã huỷ đơn xin vào Hội.', 'Join request cancelled.', 'Permintaan dibatalkan.'), 'ok');
      await fetchState({ fresh: true });
    });
  };

  const handleLeave = async () => {
    if (confirmKey !== 'leave') {
      H.play('tap');
      setConfirmKey('leave');
      return;
    }
    setConfirmKey('');
    const leftName = guild?.name || '';
    await runAction('leave', async () => {
      H.play('tap');
      const res = await guildLeaveApi();
      if (!res?.ok) {
        G(apiErr(res, 'Không thể rời Hội.', 'Could not leave Guild.', 'Gagal keluar dari Grup.'), 'bad');
        return;
      }
      G(
        t(
          `Đã rời hội ${leftName}. Chờ ${GUILD_LEAVE_LOCK_H} giờ để vào hội khác.`,
          `Left ${leftName}. Wait ${GUILD_LEAVE_LOCK_H}h to join another Guild.`,
          `Keluar dari ${leftName}. Tunggu ${GUILD_LEAVE_LOCK_H} jam untuk masuk Grup lain.`,
        ),
        'ok',
        4500,
      );
      setChatRows([]);
      setNewsRows([]);
      setChatLoaded(false);
      setNewsLoaded(false);
      chatSeqRef.current = 0;
      newsSeqRef.current = 0;
      setSubView('main');
      await fetchState({ fresh: true });
    });
  };

  const handleDisband = async () => {
    const curFund = Math.max(0, Math.floor(Number(perks?.fund) || 0));
    const hasHighFund = curFund >= GUILD_DISBAND_MIN;
    if (confirmKey !== 'disband') {
      H.play('tap');
      setConfirmKey('disband');
      if (hasHighFund) {
        G(
          t(
            `Cảnh báo: Quỹ Hội còn ${h(curFund)} Vé Fruit chưa dùng — giải tán sẽ mất toàn bộ quỹ này! Bấm lần nữa để xác nhận.`,
            `Warning: Guild Fund still has ${h(curFund)} unused Fruit Tickets — disbanding destroys the fund! Tap again to confirm.`,
            `Peringatan: Kas Grup masih punya ${h(curFund)} Tiket Fruit — membubarkan akan menghanguskan kas! Tekan lagi utk konfirmasi.`,
          ),
          'warn',
          5000,
        );
      }
      return;
    }
    setConfirmKey('');
    await runAction('disband', async () => {
      H.play('tap');
      const res = await guildDisbandApi({ confirmFundLoss: hasHighFund });
      if (!res?.ok) {
        G(apiErr(res, 'Không thể giải tán Hội.', 'Could not disband Guild.', 'Gagal membubarkan Grup.'), 'bad');
        return;
      }
      const gName = res.name || guild?.name || '';
      G(
        t(`Đã giải tán hội ${gName}.`, `Disbanded Guild ${gName}.`, `Grup ${gName} telah dibubarkan.`),
        'ok'
      );
      setChatRows([]);
      setNewsRows([]);
      setChatLoaded(false);
      setNewsLoaded(false);
      chatSeqRef.current = 0;
      newsSeqRef.current = 0;
      setSubView('main');
      await fetchState({ fresh: true });
    });
  };

  const handleCheer = async (targetUid: string, targetShop: string) => {
    await runAction(`like:${targetUid}`, async () => {
      H.play('tap');
      const res = await guildCheerApi(targetUid);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể thích tiệm này lúc này.', 'Could not like this shop now.', 'Tidak bisa menyukai toko ini.'), 'bad');
        return;
      }
      H.play('ok');
      G(t(`Đã thích tiệm ${targetShop}!`, `Liked ${targetShop}!`, `Menyukai ${targetShop}!`), 'ok');
      await fetchState({ fresh: true, silent: true });
    });
  };

  const handleClaimChest = async (weekKey: string, chestId?: string) => {
    const actKey = chestId ? `claim:${weekKey}:${chestId}` : `claim:${weekKey}`;
    await runAction(actKey, async () => {
      H.play('tap');
      const res = await guildClaimChestApi(weekKey, chestId);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể mở rương lúc này.', 'Could not claim chest right now.', 'Gagal membuka peti sekarang.'), 'bad');
        return;
      }
      if (res.grantId) markGrantApplied(uid, res.grantId);
      const rw = res.reward || { money: 0, fruit: 0, coins: 0 };
      creditRewardsSafely(rw.money, rw.fruit);
      H.play('ok');
      const chestTitle = getChestLabel(chestId, res.chestName, lang);
      G(
        t(
          `Nhận ${chestTitle}: +${P(rw.money)}, +${rw.fruit} Vé Fruit, +${rw.coins} xu hội!`,
          `Claimed ${chestTitle}: +${P(rw.money)}, +${rw.fruit} Tickets, +${rw.coins} coins!`,
          `Dapat ${chestTitle}: +${P(rw.money)}, +${rw.fruit} Tiket, +${rw.coins} koin!`
        ),
        'ok',
        4500
      );
      await fetchState({ fresh: true });
    });
  };

  const handleClaimRank = async (weekKey: string) => {
    await runAction(`claimRank:${weekKey}`, async () => {
      H.play('tap');
      const res = await guildClaimRankApi(weekKey);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể nhận quà Top BXH lúc này.', 'Could not claim Ranking reward now.', 'Gagal klaim hadiah peringkat.'), 'bad');
        return;
      }
      H.play('ok');
      const coinsGain = Math.max(0, Math.floor(Number(res.coinsGain) || 0));
      const rankNum = Math.max(1, Math.floor(Number(res.rank) || 1));
      const titleName = res.title?.id ? localizeRankTitleName(res.title.id, res.title.name || '', lang) : '';
      G(
        titleName
          ? t(
              `Nhận quà Top #${rankNum} (${res.guildName || 'Hội'}): +${h(coinsGain)} xu hội & danh hiệu "${titleName}" (1 tuần)!`,
              `Claimed Top #${rankNum} (${res.guildName || 'Guild'}): +${h(coinsGain)} coins & "${titleName}" title (1 wk)!`,
              `Dapat hadiah Top #${rankNum} (${res.guildName || 'Grup'}): +${h(coinsGain)} koin & gelar "${titleName}" (1 mg)!`
            )
          : t(
              `Nhận quà Top #${rankNum} (${res.guildName || 'Hội'}): +${h(coinsGain)} xu hội!`,
              `Claimed Top #${rankNum} (${res.guildName || 'Guild'}): +${h(coinsGain)} guild coins!`,
              `Dapat hadiah Top #${rankNum} (${res.guildName || 'Grup'}): +${h(coinsGain)} koin grup!`
            ),
        'ok',
        4800
      );
      await fetchState({ fresh: true });
    });
  };

  const handleDonate = async (kind: 'xp' | 'fund', rawAmount: number) => {
    const cleanAmt = Math.floor(Number(rawAmount) || 0);
    if (cleanAmt < 10 || cleanAmt % 10 !== 0) {
      G(
        t(
          'Số Vé Fruit đóng góp phải là bội số của 10 (tối thiểu 10).',
          'Amount must be a multiple of 10 (min 10).',
          'Jumlah harus kelipatan 10 (min. 10).'
        ),
        'bad'
      );
      return;
    }
    const ownedFruit = getTrustedFruitCount();
    if (!isAdmin && ownedFruit < cleanAmt) {
      G(
        t(
          `Bạn chỉ có ${h(ownedFruit)} Vé Fruit.`,
          `You only have ${h(ownedFruit)} Fruit Tickets.`,
          `Kamu hanya punya ${h(ownedFruit)} Tiket.`
        ),
        'bad'
      );
      return;
    }
    const cKey = kind === 'fund' ? 'fdgive' : 'donate';
    if (confirmKey !== cKey) {
      H.play('tap');
      setConfirmKey(cKey);
      return;
    }
    setConfirmKey('');

    await runAction(`donate:${kind}`, async () => {
      H.play('tap');
      if (!isAdmin) {
        try {
          await cloud?.syncNow?.();
        } catch {}
      }
      try {
        const res = await guildDonateApi(kind, cleanAmt, makeGuildOpId());
        if (!res?.ok) {
          G(
            apiErr(
              res,
              'Đóng góp thất bại.',
              'Contribution failed.',
              'Gagal menyumbang.'
            ),
            'bad'
          );
          return;
        }
        if (!isAdmin && !res.deduped) {
          try {
            spendTrustedFruit(cleanAmt);
            if (res.cloudSync?.revision) {
              cloud?.noteServerCloudSync?.(res.cloudSync.revision, res.cloudSync.savedAt);
            } else {
              cloud?.syncNow?.();
            }
          } catch {}
        }
        H.play('ok');
        G(
          kind === 'fund'
            ? t(
                `Đã góp +${h(cleanAmt)} Vé Fruit vào quỹ hội!`,
                `Added +${h(cleanAmt)} Tickets to Guild fund!`,
                `Menambah +${h(cleanAmt)} Tiket ke kas Grup!`
              )
            : t(
                `Đã donate +${h(cleanAmt)} Vé Fruit (+${h(res.expGain || cleanAmt)} EXP hội)!`,
                `Donated +${h(cleanAmt)} Tickets (+${h(res.expGain || cleanAmt)} Guild EXP)!`,
                `Donasi +${h(cleanAmt)} Tiket (+${h(res.expGain || cleanAmt)} EXP Grup)!`
              ),
          'ok'
        );
        if (kind === 'fund') setFundCustom('');
        await fetchState({ fresh: true });
      } catch (err: any) {
        G(
          lang === 'vi' && err?.message
            ? String(err.message)
            : t('Lỗi mạng, chưa trừ Vé Fruit.', 'Network error, no Tickets deducted.', 'Gangguan jaringan, Tiket tidak terpotong.'),
          'bad'
        );
      }
    });
  };

  const handleShopBuy = async (itemId: string) => {
    const cKey = `buy:${itemId}`;
    if (confirmKey !== cKey) {
      H.play('tap');
      setConfirmKey(cKey);
      return;
    }
    setConfirmKey('');
    await runAction(cKey, async () => {
      H.play('tap');
      const res = await guildShopBuyApi(itemId);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể đổi vật phẩm.', 'Could not exchange item.', 'Gagal menukar item.'), 'bad');
        return;
      }
      if (res.grantId) markGrantApplied(uid, res.grantId);
      if (res.grant) {
        creditRewardsSafely(res.grant.money || 0, res.grant.fruit || 0);
      }
      const def = getShopItemDef(itemId);
      const itemLabel = def ? getShopText(def).name : res.itemName || t('vật phẩm', 'item', 'item');
      H.play('ok');
      G(t(`Đã đổi ${itemLabel}!`, `Exchanged for ${itemLabel}!`, `Berhasil menukar ${itemLabel}!`), 'ok');
      await fetchState({ fresh: true });
    });
  };

  const handleShopEquip = async (
    kind: 'badge' | 'frame' | 'bubble' | 'flag' | 'title',
    itemId: string,
    currentlyEquipped: boolean
  ) => {
    await runAction(`equip:${kind}:${itemId}`, async () => {
      H.play('tap');
      const res = await guildShopEquipApi({ kind, itemId, unequip: currentlyEquipped });
      if (!res?.ok) {
        G(apiErr(res, 'Không thể trang bị.', 'Could not equip item.', 'Gagal memasang item.'), 'bad');
        return;
      }
      H.play('ok');
      G(
        currentlyEquipped
          ? t('Đã gỡ trang bị.', 'Unequipped.', 'Berhasil dilepas.')
          : t('Đã dùng trang bị!', 'Equipped!', 'Berhasil dipakai!'),
        'ok'
      );
      await fetchState({ fresh: true, silent: true });
    });
  };

  const handlePerkVote = async (perkId: string) => {
    await runAction(`vote:${perkId}`, async () => {
      H.play('tap');
      const res = await guildPerkVoteApi(perkId);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể bình chọn.', 'Could not submit vote.', 'Gagal mengirim suara.'), 'bad');
        return;
      }
      H.play('ok');
      G(
        res.vote
          ? t('Đã bình chọn kỹ năng!', 'Vote recorded!', 'Suara tercatat!')
          : t('Đã huỷ bình chọn.', 'Vote removed.', 'Suara dibatalkan.'),
        'ok'
      );
      await fetchState({ fresh: true, silent: true });
    });
  };

  const handlePerkStart = async (perkId: string) => {
    const cKey = `up:${perkId}`;
    if (confirmKey !== cKey) {
      H.play('tap');
      setConfirmKey(cKey);
      return;
    }
    setConfirmKey('');
    await runAction(cKey, async () => {
      H.play('tap');
      const res = await guildPerkStartApi(perkId, makeGuildOpId());
      if (!res?.ok) {
        G(apiErr(res, 'Không thể khởi công.', 'Could not start upgrade.', 'Gagal memulai upgrade.'), 'bad');
        return;
      }
      H.play('ok');
      G(t('Đã khởi công nâng cấp kỹ năng!', 'Perk upgrade started!', 'Upgrade skill dimulai!'), 'ok');
      setSheetPerkId('');
      await fetchState({ fresh: true });
    });
  };

  const handlePerkCancel = async (jobId?: string) => {
    const cKey = `jc:${jobId || '0'}`;
    if (confirmKey !== cKey) {
      H.play('tap');
      setConfirmKey(cKey);
      return;
    }
    setConfirmKey('');
    await runAction(`jobcancel:${jobId || '0'}`, async () => {
      H.play('tap');
      const res = await guildPerkCancelApi(jobId);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể huỷ công trình.', 'Could not cancel build.', 'Gagal membatalkan proses.'), 'bad');
        return;
      }
      G(
        t(
          `Đã huỷ công trình · hoàn +${h(res.refund || 0)} quỹ.`,
          `Cancelled build · refunded +${h(res.refund || 0)} fund.`,
          `Proses dibatalkan · kembali +${h(res.refund || 0)} kas.`
        ),
        'ok'
      );
      await fetchState({ fresh: true });
    });
  };

  const handlePerkSlot = async (perkId: string, nextOn: boolean) => {
    if (!nextOn) {
      const cKey = `off:${perkId}`;
      if (confirmKey !== cKey) {
        H.play('tap');
        setConfirmKey(cKey);
        G(
          t(
            `Tắt xong sẽ phải chờ ${GUILD_SLOT_COOLDOWN_H} giờ mới bật lại được. Bấm công tắc lần nữa để xác nhận.`,
            `Disabling locks this perk for ${GUILD_SLOT_COOLDOWN_H}h. Tap toggle again to confirm.`,
            `Mematikan skill mengunci selama ${GUILD_SLOT_COOLDOWN_H} jam. Ketuk lagi untuk konfirmasi.`
          ),
          'warn'
        );
        return;
      }
    }
    setConfirmKey('');
    await runAction(`sw:${perkId}`, async () => {
      H.play('tap');
      const res = await guildPerkSlotApi(perkId, nextOn);
      if (!res?.ok) {
        G(apiErr(res, 'Không thể bật/tắt kỹ năng.', 'Could not toggle perk.', 'Gagal ubah status skill.'), 'bad');
        return;
      }
      H.play('ok');
      G(
        nextOn
          ? t('Đã bật kỹ năng hội!', 'Guild perk activated!', 'Skill Grup diaktifkan!')
          : t(
              `Đã tắt kỹ năng khỏi ô kích hoạt (chờ ${GUILD_SLOT_COOLDOWN_H} giờ để bật lại).`,
              `Perk disabled (${GUILD_SLOT_COOLDOWN_H}h cooldown to re-enable).`,
              `Skill dinonaktifkan (jeda ${GUILD_SLOT_COOLDOWN_H} jam untuk aktifkan lagi).`
            ),
        'ok'
      );
      await fetchState({ fresh: true, silent: true });
    });
  };

  const handleGoldSchedule = async (pick: number) => {
    if (!Number.isFinite(pick) || pick <= 1e12) {
      G(
        t(
          'Chưa có khung giờ hợp lệ (cần hẹn trước 2–48 giờ vào 20:00 hoặc 21:00).',
          'No valid slot selected (book 20:00 or 21:00 VN, 2–48h ahead).',
          'Belum ada jadwal valid (pesan 20:00 atau 21:00 VN, 2–48 jam sebelumnya).'
        ),
        'bad'
      );
      return;
    }
    if (confirmKey !== 'gold') {
      H.play('tap');
      setConfirmKey('gold');
      return;
    }
    setConfirmKey('');
    await runAction('gold', async () => {
      H.play('tap');
      const opId = makeGuildOpId();
      const res = await guildGoldScheduleApi({ startAt: pick, operationId: opId });
      if (!res?.ok) {
        G(apiErr(res, 'Không thể hẹn Giờ Vàng.', 'Could not schedule Golden Hour.', 'Gagal menjadwalkan Jam Emas.'), 'bad');
        return;
      }
      H.play('ok');
      G(
        t(
          `Đã hẹn Giờ Vàng Hội lúc ${fmtClockDateVn(pick, lang)}!`,
          `Golden Hour booked for ${fmtClockDateVn(pick, lang)}!`,
          `Jam Emas dijadwalkan pukul ${fmtClockDateVn(pick, lang)}!`
        ),
        'ok'
      );
      setSheetPerkId('');
      await fetchState({ fresh: true });
    });
  };

  const handleGoldCancel = async () => {
    if (confirmKey !== 'goldcancel') {
      H.play('tap');
      setConfirmKey('goldcancel');
      return;
    }
    setConfirmKey('');
    await runAction('goldcancel', async () => {
      H.play('tap');
      const res = await guildGoldCancelApi();
      if (!res?.ok) {
        G(
          apiErr(
            res,
            'Không thể hủy lịch Giờ Vàng lúc này.',
            'Could not cancel Golden Hour right now.',
            'Gagal membatalkan Jam Emas.'
          ),
          'bad'
        );
        return;
      }
      H.play('ok');
      const refunded = Number(res.refunded) || GUILD_GOLD_HOUR_COST;
      G(
        t(
          `Đã hủy lịch Giờ Vàng · hoàn ${h(refunded)} quỹ!`,
          `Golden Hour cancelled · refunded ${h(refunded)} fund!`,
          `Jam Emas dibatalkan · kembali ${h(refunded)} kas!`
        ),
        'ok'
      );
      setSheetPerkId('');
      await fetchState({ fresh: true });
    });
  };

  const handleSaveBoard = async (e?: any, clear = false) => {
    e?.preventDefault?.();
    await runAction('board', async () => {
      H.play('tap');
      const res = await guildBoardApi(clear ? '' : boardDraft.trim());
      if (!res?.ok) {
        G(apiErr(res, 'Không thể lưu thông báo.', 'Could not save notice.', 'Gagal menyimpan pengumuman.'), 'bad');
        return;
      }
      H.play('ok');
      G(
        clear
          ? t('Đã gỡ thông báo.', 'Notice removed.', 'Pengumuman dihapus.')
          : t('Đã ghim thông báo lên Bảng tin!', 'Notice pinned to News!', 'Pengumuman disematkan!'),
        'ok'
      );
      setEditingBoard(false);
      await fetchState({ fresh: true });
    });
  };

  const handleMemberManage = async (
    action: 'accept' | 'reject' | 'set_role' | 'kick',
    targetUid: string,
    nextRole?: 'vice' | 'member'
  ) => {
    if (action === 'kick') {
      const cKey = `k${targetUid}`;
      if (confirmKey !== cKey) {
        H.play('tap');
        setConfirmKey(cKey);
        return;
      }
      setConfirmKey('');
    }
    await runAction(`mgr:${action}:${targetUid}`, async () => {
      H.play('tap');
      const res = await guildMemberManageApi({ action, targetUid, role: nextRole });
      if (!res?.ok) {
        G(apiErr(res, 'Thao tác thất bại.', 'Action failed.', 'Aksi gagal.'), 'bad');
        return;
      }
      H.play('ok');
      G(
        action === 'accept'
          ? t('Đã nhận thành viên vào hội!', 'Member accepted!', 'Anggota diterima!')
          : action === 'reject'
            ? t('Đã từ chối đơn.', 'Request declined.', 'Permintaan ditolak.')
            : action === 'kick'
              ? t('Đã mời thành viên ra khỏi hội.', 'Member removed from Guild.', 'Anggota dikeluarkan dari Grup.')
              : nextRole === 'vice'
                ? t('Đã phong Phó hội!', 'Promoted to Vice Leader!', 'Diangkat jadi Wakil Ketua!')
                : t('Đã hạ xuống Thành viên.', 'Changed to Member.', 'Diturunkan ke Anggota.'),
        'ok'
      );
      setManageUid('');
      await fetchState({ fresh: true });
      await refreshMemberSearch();
    });
  };

  const handleChatSend = async (e?: any) => {
    e?.preventDefault?.();
    const clean = chatInput.trim();
    if (!clean || Date.now() < chatNextSendAt) return;
    await runAction('chatSend', async () => {
      H.play('tap');
      const res = await guildChatPostApi({ text: clean, shopName });
      if (!res?.ok) {
        G(apiErr(res, 'Không gửi được tin nhắn.', 'Could not send message.', 'Gagal mengirim pesan.'), 'bad');
        return;
      }
      setChatInput('');
      if (typeof res.nextSendAt === 'number') setChatNextSendAt(res.nextSendAt);
      if (res.message) {
        chatSeqRef.current = Math.max(chatSeqRef.current, res.message.id);
        syncSeenFeed('chat', data?.guild?.lastChatId, undefined, chatSeqRef.current);
        chatIdleRef.current = 0;
        setChatRows((prev: GuildChatMessage[]) => {
          const map = new Map<number, GuildChatMessage>();
          for (const m of prev) map.set(m.id, m);
          map.set(res.message!.id, res.message!);
          return Array.from(map.values())
            .sort((a, b) => a.id - b.id)
            .slice(-GUILD_CHAT_KEEP);
        });
      }
    });
  };

  // ==========================================================================
  // EXACT ORIGINAL SHELL WRAPPER: mt(tab, body, foot)
  // ==========================================================================
  const renderMemberShell = (activeTab: GuildTabId, bodyContent: any, footContent: any, sheetOverlay?: any) => {
    if (!guild || !mine) return null;
    const curXpBase = levelInfo.xpReq;
    const nextXpReq = nextLevelDef ? nextLevelDef.xpReq : null;
    const xpPct = nextXpReq
      ? Math.max(0, Math.min(100, (((guild.xp || 0) - curXpBase) / Math.max(1, nextXpReq - curXpBase)) * 100))
      : 100;

    const tabs: Array<[GuildTabId, string, string]> = [
      ['week', t('Tuần', 'Week', 'Minggu'), 'calendar'],
      ['members', t('Phố Hội', 'Guild', 'Grup'), 'home'],
      ['levels', t('Phát triển', 'Grow', 'Bangun'), 'up'],
      ['news', t('Bảng tin', 'News', 'Info'), 'bulletin'],
      ['chat', t('Chat', 'Chat', 'Chat'), 'chat'],
    ];

    return U('div', {
      class: 'gd',
      children: [
        U('div', {
          class: 'lb-head',
          children: [
            U('span', {
              class: 'lb-trophy',
              children: renderEmblem(U, guild.icon, guild.color, false, 0, lang),
            }),
            U('div', {
              class: 'lb-titles',
              children: [
                U('small', {
                  children: [t('HỘI CHỦ TIỆM', 'SHOP OWNERS GUILD', 'GRUP PEMILIK TOKO'), ' · ', renderTag(U, guild.tag, levelInfo.level, guild.color)],
                }),
                U('h2', { class: 'lb-title', children: guild.name }),
              ],
            }),
            canOpenGuildSettings(isAdmin, Boolean(guild), isLeader) &&
              U('button', {
                type: 'button',
                class: 'btn btn-gray gd-admin-btn',
                'data-testid': 'guild-admin-settings-btn',
                'aria-label': t('Cài đặt hội', 'Guild Settings', 'Pengaturan Grup'),
                title: t('Cài đặt hội', 'Guild Settings', 'Pengaturan Grup'),
                onClick: openSettingsView,
                children: [pxImg(U, 'hammer', 1), ' ', t('Cài đặt', 'Settings', 'Atur')],
              }),
            U('button', {
              class: 'pp-x',
              type: 'button',
              'aria-label': t('Đóng', 'Close', 'Tutup'),
              onClick: () => {
                H.play('tap');
                closeGuildModal();
              },
              children: pxImg(U, 'close', 2),
            }),
          ],
        }),
        U('div', {
          class: 'gd-level',
          children: [
            U('div', {
              children: [
                U('small', {
                  children: [
                    t('Cấp hội ', 'Guild Lv ', 'Level Grup '),
                    U('b', { style: { color: '#a5480a' }, children: String(levelInfo.level) }),
                    ' · ',
                    nextXpReq
                      ? `${h(guild.xp || 0)} / ${h(nextXpReq)} ${t('EXP hội', 'Guild EXP', 'EXP Grup')}`
                      : `${h(guild.xp || 0)} EXP · ${t('cấp tối đa', 'max level', 'maks')}`,
                  ],
                }),
                renderBar(U, xpPct, 100),
              ],
            }),
            U('span', {
              class: 'gd-chip',
              children: [
                pxImg(U, 'people', 1),
                `${guild.memberCount || members.length}/${guild.slots || getGuildMaxMembers(levelInfo.level)}`,
              ],
            }),
            U('div', {
              class: 'gd-chips',
              'aria-label': t('Buff hội', 'Guild Buffs', 'Buff Grup'),
              children: renderActiveBuffChips(U, perks, activeBuffs, lang, levelInfo.level),
            }),
          ],
        }),
        U('div', {
          class: 'gd-tabs',
          role: 'tablist',
          children: tabs.map(([id, label, ico]) => {
            const on = activeTab === id;
            const showApps = id === 'members' && isStaff && pendingApps.length > 0;
            const showChat = id === 'chat' && !on && hasUnreadChat;
            const showNews = id === 'news' && !on && hasUnreadNews;
            return U('button', {
              key: id,
              type: 'button',
              role: 'tab',
              class: on ? 'on' : '',
              'aria-selected': on ? 'true' : 'false',
              onClick: () => setTab(id),
              children: [
                pxImg(U, ico, 2),
                U('span', { children: label }),
                showApps && U('i', { class: 'panel-tab-alert', children: String(pendingApps.length) }),
                (showChat || showNews) && U('i', { class: 'panel-tab-alert', children: '!' }),
              ],
            });
          }),
        }),
        mine.buffEligible === false &&
          U('div', {
            class: 'gd-card warn',
            style: { margin: '8px 12px 0', padding: '8px 10px' },
            children: U('p', {
              style: { margin: 0 },
              children: t(
                `Buff Hội đang tạm dừng tuần này do tuần trước bạn đạt ${h(mine.prevWeekPts || 0)}/${GUILD_MIN_CHEST_PTS} điểm. Tích đủ ${GUILD_MIN_CHEST_PTS} điểm tuần này (hiện ${h(mine.weekPts || 0)}) để mở lại đầy đủ buff từ Thứ Hai tuần sau!`,
                `Guild buffs are paused this week (last week: ${h(mine.prevWeekPts || 0)}/${GUILD_MIN_CHEST_PTS} pts). Reach ${GUILD_MIN_CHEST_PTS} pts this week (now ${h(mine.weekPts || 0)}) to restore full buffs next Monday!`,
                `Buff Grup dijeda minggu ini (minggu lalu: ${h(mine.prevWeekPts || 0)}/${GUILD_MIN_CHEST_PTS} poin). Capai ${GUILD_MIN_CHEST_PTS} poin minggu ini (kini ${h(mine.weekPts || 0)}) agar buff aktif lagi Senin depan!`
              ),
            }),
          }),
        errMsg &&
          U('p', {
            class: 'fd-err',
            style: { margin: '6px 12px 0' },
            children: errMsg,
          }),
        U('div', {
          class: 'gd-body',
          role: 'tabpanel',
          children: bodyContent,
        }),
        footContent && U('div', { class: 'gd-foot', children: footContent }),
        sheetOverlay || null,
      ],
    });
  };

  // ==========================================================================
  // MULTI-GUILD CREATE FORM
  // ==========================================================================
  const renderCreateForm = () => {
    const cleanName = normalizeGuildName(createForm.name);
    const cleanTag = normalizeGuildTag(createForm.tag);
    const nameCheck = validateGuildName(cleanName);
    const tagCheck = validateGuildTag(cleanTag);
    const badName = !nameCheck.ok;
    const badTag = !tagCheck.ok;
    const dupTag =
      cleanTag.length >= GUILD_TAG_MIN &&
      directory.some((g) => String(g.tag || '').toUpperCase() === cleanTag);
    const okLv = isAdmin || shopLevel >= GUILD_CREATE_LEVEL;
    const okMoney = isAdmin || shopMoney >= GUILD_CREATE_COST;
    const okFree = !mine;
    const canSubmit = !badName && !badTag && !dupTag && okLv && okMoney && okFree && !busyKey;
    const armed = confirmKey === 'create';

    return U('div', {
      class: 'gd',
      children: [
        U('div', {
          class: 'lb-head',
          children: [
            U('button', {
              type: 'button',
              class: 'gd-back',
              'aria-label': t('Quay lại', 'Back', 'Kembali'),
              onClick: () => {
                H.play('tap');
                setSubView('main');
              },
              children: '‹',
            }),
            U('span', {
              class: 'lb-trophy',
              children: renderEmblem(U, createForm.icon, createForm.color, false, 0, lang),
            }),
            U('div', {
              class: 'lb-titles',
              children: [
                U('small', { children: t('HỘI CHỦ TIỆM', 'SHOP OWNERS GUILD', 'GRUP PEMILIK TOKO') }),
                U('h2', { class: 'lb-title', children: t('Lập hội mới', 'Create Guild', 'Buat Grup Baru') }),
              ],
            }),
            U('button', {
              class: 'pp-x',
              type: 'button',
              'aria-label': t('Đóng', 'Close', 'Tutup'),
              onClick: () => {
                H.play('tap');
                closeGuildModal();
              },
              children: pxImg(U, 'close', 2),
            }),
          ],
        }),
        U('form', {
          class: 'gd-body',
          onSubmit: handleCreateSubmit,
          children: [
            U('section', {
              class: 'gd-card',
              children: [
                U('h3', {
                  children: [
                    pxImg(U, 'crown', 2),
                    t('Điều kiện lập hội', 'Requirements', 'Syarat Buat Grup'),
                    isAdmin && U('small', { children: t('Admin miễn phí', 'Admin free', 'Gratis Admin') }),
                  ],
                }),
                U('ul', {
                  class: 'gd-req',
                  children: [
                    U('li', {
                      class: okLv ? 'ok' : 'no',
                      children: [
                        pxImg(U, okLv ? 'check' : 'close', 1),
                        ` ${t('Cấp tiệm', 'Shop Lv.', 'Toko Lv.')} ${shopLevel} / ${GUILD_CREATE_LEVEL}`,
                      ],
                    }),
                    U('li', {
                      class: okMoney ? 'ok' : 'no',
                      children: [
                        pxImg(U, okMoney ? 'check' : 'close', 1),
                        ` ${t('Tiền mặt', 'Cash', 'Uang')} ${P(shopMoney)} / ${P(GUILD_CREATE_COST)}`,
                      ],
                    }),
                    U('li', {
                      class: okFree ? 'ok' : 'no',
                      children: [
                        pxImg(U, okFree ? 'check' : 'close', 1),
                        ` ${t('Chưa tham gia hội nào', 'Not in another Guild', 'Belum tergabung di Grup lain')}`,
                      ],
                    }),
                  ],
                }),
              ],
            }),
            U('div', {
              class: `gd-field${badName && createForm.name ? ' bad' : ''}`,
              children: [
                U('label', {
                  htmlFor: 'gd-create-name',
                  children: [
                    t('Tên hội ', 'Guild Name ', 'Nama Grup '),
                    U('span', { children: `${cleanName.length}/${GUILD_NAME_MAX}` }),
                  ],
                }),
                U('input', {
                  id: 'gd-create-name',
                  value: createForm.name,
                  maxLength: GUILD_NAME_MAX,
                  autoComplete: 'off',
                  placeholder: t('VD: Xóm Trái Cây Xịn', 'e.g. Fresh Fruit Club', 'Cth: Klub Buah Segar'),
                  onInput: (e: any) =>
                    setCreateForm((prev: typeof createForm) => ({ ...prev, name: e.target.value })),
                }),
                badName &&
                  createForm.name &&
                  U('span', {
                    class: 'err',
                    children: t(
                      `Tên hội cần ${GUILD_NAME_MIN}–${GUILD_NAME_MAX} ký tự.`,
                      `Name needs ${GUILD_NAME_MIN}–${GUILD_NAME_MAX} characters.`,
                      `Nama perlu ${GUILD_NAME_MIN}–${GUILD_NAME_MAX} karakter.`
                    ),
                  }),
              ],
            }),
            U('div', {
              class: `gd-field${(badTag || dupTag) && createForm.tag ? ' bad' : ''}`,
              children: [
                U('label', {
                  htmlFor: 'gd-create-tag',
                  children: [
                    t('Tag hội (chữ in hoa, số) ', 'Guild Tag (A-Z, 0-9) ', 'Tag Grup (Huruf/Angka) '),
                    U('span', { children: `${cleanTag.length}/${GUILD_TAG_MAX}` }),
                  ],
                }),
                U('input', {
                  id: 'gd-create-tag',
                  value: createForm.tag,
                  maxLength: GUILD_TAG_MAX,
                  autoComplete: 'off',
                  placeholder: 'VD: FRUIT',
                  onInput: (e: any) =>
                    setCreateForm((prev: typeof createForm) => ({
                      ...prev,
                      tag: normalizeGuildTag(e.target.value),
                    })),
                }),
                dupTag
                  ? U('span', {
                      class: 'err',
                      children: t(
                        `Tag [${cleanTag}] đã có hội khác dùng, hãy chọn tag khác.`,
                        `Tag [${cleanTag}] is already taken.`,
                        `Tag [${cleanTag}] sudah dipakai grup lain.`
                      ),
                    })
                  : badTag &&
                    createForm.tag &&
                    U('span', {
                      class: 'err',
                      children: t(
                        `Tag cần ${GUILD_TAG_MIN}–${GUILD_TAG_MAX} chữ không dấu hoặc số.`,
                        `Tag needs ${GUILD_TAG_MIN}–${GUILD_TAG_MAX} letters or numbers.`,
                        `Tag perlu ${GUILD_TAG_MIN}–${GUILD_TAG_MAX} huruf atau angka.`
                      ),
                    }),
              ],
            }),
            U('div', {
              class: 'gd-field',
              children: [
                U('label', { children: t('Biểu tượng', 'Emblem', 'Ikon') }),
                U('div', {
                  class: 'gd-pick',
                  role: 'group',
                  children: ICON_CHOICES.map((ic) =>
                    U('button', {
                      key: ic.id,
                      type: 'button',
                      title: ic.label,
                      'aria-pressed': createForm.icon === ic.id ? 'true' : 'false',
                      onClick: () => {
                        H.play('tap');
                        setCreateForm((prev: typeof createForm) => ({ ...prev, icon: ic.id }));
                      },
                      children: pxImg(U, ic.id, 2),
                    })
                  ),
                }),
              ],
            }),
            U('div', {
              class: 'gd-field',
              children: [
                U('label', { children: t('Màu cờ', 'Flag Color', 'Warna Bendera') }),
                U('div', {
                  class: 'gd-pick colors',
                  role: 'group',
                  children: GUILD_COLORS.map((hex) =>
                    U('button', {
                      key: hex,
                      type: 'button',
                      style: { background: hex },
                      'aria-pressed': createForm.color === hex ? 'true' : 'false',
                      onClick: () => {
                        H.play('tap');
                        setCreateForm((prev: typeof createForm) => ({ ...prev, color: hex }));
                      },
                    })
                  ),
                }),
              ],
            }),
            U('div', {
              class: 'gd-field',
              children: [
                U('label', {
                  htmlFor: 'gd-create-desc',
                  children: [
                    t('Giới thiệu ngắn ', 'Short Bio ', 'Deskripsi Singkat '),
                    U('span', { children: `${createForm.desc.length}/${GUILD_DESC_MAX}` }),
                  ],
                }),
                U('input', {
                  id: 'gd-create-desc',
                  value: createForm.desc,
                  maxLength: GUILD_DESC_MAX,
                  autoComplete: 'off',
                  placeholder: t('VD: Chơi vui mỗi ngày, cùng mở 4 rương tuần!', 'e.g. Daily active, 4 weekly chests!', 'Cth: Aktif harian, buka 4 peti!'),
                  onInput: (e: any) =>
                    setCreateForm((prev: typeof createForm) => ({ ...prev, desc: e.target.value })),
                }),
              ],
            }),
            U('div', {
              class: 'gd-field',
              children: [
                U('label', { children: t('Chế độ gia nhập', 'Join Mode', 'Mode Gabung') }),
                U('div', {
                  class: 'gd-sort',
                  children: [
                    U('button', {
                      type: 'button',
                      'aria-pressed': createForm.mode === 'apply' ? 'true' : 'false',
                      onClick: () => {
                        H.play('tap');
                        setCreateForm((prev: typeof createForm) => ({ ...prev, mode: 'apply' }));
                      },
                      children: t('Cần duyệt', 'Approval', 'Perlu Izin'),
                    }),
                    U('button', {
                      type: 'button',
                      'aria-pressed': createForm.mode === 'open' ? 'true' : 'false',
                      onClick: () => {
                        H.play('tap');
                        setCreateForm((prev: typeof createForm) => ({ ...prev, mode: 'open' }));
                      },
                      children: t('Vào tự do', 'Open', 'Bebas'),
                    }),
                  ],
                }),
              ],
            }),
            U('div', {
              class: 'gd-preview',
              children: [
                renderEmblem(U, createForm.icon, createForm.color, true, 1, lang),
                U('div', {
                  children: [
                    U('span', { class: 'nm', children: shopName }),
                    ' ',
                    renderTag(U, cleanTag || 'TAG', 1, createForm.color),
                    ' ',
                    U('span', { children: t('Chào cả hội!', 'Hi Guild!', 'Halo semua!') }),
                  ],
                }),
              ],
            }),
            U('p', {
              class: 'gd-note',
              children: t(
                `Hội mới bắt đầu ở Cấp 1 (tối đa ${getGuildMaxMembers(1)} thành viên), lên Cấp 10 mở rộng đến ${getGuildMaxMembers(10)} thành viên.`,
                `New Guilds start at Lv.1 (up to ${getGuildMaxMembers(1)} members) and expand to ${getGuildMaxMembers(10)} at Lv.10.`,
                `Grup baru mulai di Lv.1 (maks ${getGuildMaxMembers(1)} anggota) dan meluas hingga ${getGuildMaxMembers(10)} di Lv.10.`
              ),
            }),
          ],
        }),
        U('div', {
          class: 'gd-foot',
          children: U('button', {
            type: 'button',
            class: `btn ${armed ? 'btn-orange' : 'btn-green'} big`,
            disabled: !canSubmit,
            onClick: handleCreateSubmit,
            children:
              busyKey === 'create'
                ? t('Đang lập hội…', 'Creating…', 'Membuat…')
                : armed
                  ? isAdmin
                    ? t('Bấm lần nữa để xác nhận lập hội', 'Tap again to confirm', 'Tekan lagi untuk buat')
                    : t(
                        `Bấm lần nữa để trừ ${P(GUILD_CREATE_COST)}`,
                        `Tap again to pay ${P(GUILD_CREATE_COST)}`,
                        `Tekan lagi untuk bayar ${P(GUILD_CREATE_COST)}`
                      )
                  : isAdmin
                    ? t('Lập hội mới (Miễn phí Admin)', 'Create Guild (Admin Free)', 'Buat Grup (Gratis Admin)')
                    : t(
                        `Lập hội mới — ${P(GUILD_CREATE_COST)}`,
                        `Create Guild — ${P(GUILD_CREATE_COST)}`,
                        `Buat Grup — ${P(GUILD_CREATE_COST)}`
                      ),
          }),
        }),
      ],
    });
  };

  // ==========================================================================
  // LEADER RENAME VIEW (300 VÉ FRUIT · 24H COOLDOWN)
  // ==========================================================================
  const renderRenameForm = () => {
    if (!guild || !isLeader) return null;
    const cleanName = normalizeGuildName(renameForm.name);
    const cleanTag = normalizeGuildTag(renameForm.tag);
    const badName = !validateGuildName(cleanName).ok;
    const badTag = !validateGuildTag(cleanTag).ok;
    const unchanged = cleanName === guild.name && cleanTag === guild.tag;
    const cdRemain = isAdmin ? 0 : getGuildRenameCooldownRemainMs(guild.renamedAt, tickNow);
    const hasTickets = isAdmin || myFruitCount >= GUILD_RENAME_COST;
    const canSubmit = !badName && !badTag && !unchanged && cdRemain <= 0 && hasTickets && !busyKey;
    const armed = confirmKey === 'rename';

    return U('div', {
      class: 'gd',
      children: [
        U('div', {
          class: 'lb-head',
          children: [
            U('button', {
              type: 'button',
              class: 'gd-back',
              'aria-label': t('Quay lại', 'Back', 'Kembali'),
              onClick: () => {
                H.play('tap');
                setSubView('main');
              },
              children: '‹',
            }),
            U('span', {
              class: 'lb-trophy',
              children: renderEmblem(U, guild.icon, guild.color, false, 0, lang),
            }),
            U('div', {
              class: 'lb-titles',
              children: [
                U('small', { children: t('ĐỔI DANH TÍNH HỘI', 'GUILD IDENTITY', 'IDENTITAS GRUP') }),
                U('h2', { class: 'lb-title', children: t('Đổi tên / Tag hội', 'Rename Guild / Tag', 'Ubah Nama / Tag') }),
              ],
            }),
            U('button', {
              class: 'pp-x',
              type: 'button',
              'aria-label': t('Đóng', 'Close', 'Tutup'),
              onClick: () => {
                H.play('tap');
                closeGuildModal();
              },
              children: pxImg(U, 'close', 2),
            }),
          ],
        }),
        U('form', {
          class: 'gd-body',
          onSubmit: handleRenameSubmit,
          children: [
            U('section', {
              class: `gd-card ${cdRemain > 0 || !hasTickets ? 'warn' : 'info'}`,
              children: [
                U('h3', {
                  children: [
                    pxTicket(U, 2),
                    t(
                      `Phí đổi: ${GUILD_RENAME_COST} Vé Fruit · cách nhau ${GUILD_RENAME_GAP_H} giờ`,
                      `Cost: ${GUILD_RENAME_COST} Fruit Tickets · ${GUILD_RENAME_GAP_H}h cooldown`,
                      `Biaya: ${GUILD_RENAME_COST} Tiket Fruit · jeda ${GUILD_RENAME_GAP_H} jam`
                    ),
                  ],
                }),
                U('p', {
                  children:
                    cdRemain > 0
                      ? t(
                          `Hội vừa đổi tên/tag gần đây. Còn ${fmtCountdownHMS(cdRemain, lang)} nữa mới đổi tiếp được.`,
                          `Recently renamed. Wait ${fmtCountdownHMS(cdRemain, lang)} to rename again.`,
                          `Baru diubah. Tunggu ${fmtCountdownHMS(cdRemain, lang)} lagi.`
                        )
                      : t(
                          `Bạn đang có ${h(myFruitCount)} Vé Fruit. Nếu đổi Tag, Tag cũ [${guild.tag}] sẽ được trả lại cho máy chủ.`,
                          `You have ${h(myFruitCount)} Fruit Tickets. Changing Tag releases [${guild.tag}].`,
                          `Kamu punya ${h(myFruitCount)} Tiket Fruit. Mengubah Tag melepaskan [${guild.tag}].`
                        ),
                }),
              ],
            }),
            U('div', {
              class: `gd-field${badName ? ' bad' : ''}`,
              children: [
                U('label', {
                  htmlFor: 'gd-rn-name',
                  children: [
                    t('Tên hội mới ', 'New Guild Name ', 'Nama Grup Baru '),
                    U('span', { children: `${cleanName.length}/${GUILD_NAME_MAX}` }),
                  ],
                }),
                U('input', {
                  id: 'gd-rn-name',
                  value: renameForm.name,
                  maxLength: GUILD_NAME_MAX,
                  autoComplete: 'off',
                  onInput: (e: any) =>
                    setRenameForm((prev: typeof renameForm) => ({ ...prev, name: e.target.value })),
                }),
              ],
            }),
            U('div', {
              class: `gd-field${badTag ? ' bad' : ''}`,
              children: [
                U('label', {
                  htmlFor: 'gd-rn-tag',
                  children: [
                    t('Tag hội mới ', 'New Tag ', 'Tag Baru '),
                    U('span', { children: `${cleanTag.length}/${GUILD_TAG_MAX}` }),
                  ],
                }),
                U('input', {
                  id: 'gd-rn-tag',
                  value: renameForm.tag,
                  maxLength: GUILD_TAG_MAX,
                  autoComplete: 'off',
                  onInput: (e: any) =>
                    setRenameForm((prev: typeof renameForm) => ({
                      ...prev,
                      tag: normalizeGuildTag(e.target.value),
                    })),
                }),
              ],
            }),
            U('div', {
              class: 'gd-preview',
              children: [
                renderEmblem(U, guild.icon, guild.color, true, levelInfo.level, lang),
                U('div', {
                  children: [
                    U('span', { class: 'nm', children: cleanName || guild.name }),
                    ' ',
                    renderTag(U, cleanTag || guild.tag, levelInfo.level, guild.color),
                  ],
                }),
              ],
            }),
          ],
        }),
        U('div', {
          class: 'gd-foot',
          children: U('button', {
            type: 'button',
            class: `btn ${armed ? 'btn-orange' : 'btn-green'} big`,
            disabled: !canSubmit,
            onClick: handleRenameSubmit,
            children:
              busyKey === 'rename'
                ? t('Đang đổi…', 'Renaming…', 'Mengubah…')
                : armed
                  ? isAdmin
                    ? t('Bấm lần nữa để xác nhận đổi', 'Tap again to confirm', 'Tekan lagi utk konfirmasi')
                    : t(`Bấm lần nữa để trừ ${GUILD_RENAME_COST} Vé`, `Tap again to spend ${GUILD_RENAME_COST} Tix`, `Tekan lagi utk bayar ${GUILD_RENAME_COST} Tiket`)
                  : isAdmin
                    ? t('Đổi tên / Tag (Miễn phí Admin)', 'Rename (Admin Free)', 'Ubah (Gratis Admin)')
                    : [pxTicket(U, 2), t(`Đổi tên / Tag — ${GUILD_RENAME_COST} Vé`, `Rename — ${GUILD_RENAME_COST} Tix`, `Ubah — ${GUILD_RENAME_COST} Tiket`)],
          }),
        }),
      ],
    });
  };

  // ==========================================================================
  // ADMIN-ONLY GUILD SETTINGS VIEW (ICON, COLOR, DESC, JOIN MODE, CHAT LOCK)
  // ==========================================================================
  const renderSettingsView = () => {
    if (!guild || !canOpenGuildSettings(isAdmin, Boolean(guild), isLeader)) return null;
    const { hasChanges } = buildGuildSettingsPatch(guild, settingsForm);
    const cleanDesc = normalizeGuildDesc(settingsForm.desc);
    const chatOpen = settingsForm.chatEnabled !== false;

    return U('div', {
      class: 'gd',
      children: [
        U('div', {
          class: 'lb-head',
          children: [
            U('button', {
              type: 'button',
              class: 'gd-back',
              'aria-label': t('Quay lại', 'Back', 'Kembali'),
              onClick: () => {
                H.play('tap');
                setSubView('main');
              },
              children: '‹',
            }),
            U('span', {
              class: 'lb-trophy',
              children: renderEmblem(U, settingsForm.icon, settingsForm.color, false, 0, lang),
            }),
            U('div', {
              class: 'lb-titles',
              children: [
                U('small', {
                  children: isAdmin && !isLeader
                    ? t('QUẢN TRỊ HỘI · ADMIN', 'GUILD ADMIN SETTINGS', 'PENGATURAN ADMIN GRUP')
                    : t('HỘI CHỦ TIỆM', 'SHOP OWNERS GUILD', 'GRUP PEMILIK TOKO'),
                }),
                U('h2', { class: 'lb-title', children: t('Cài đặt hội', 'Guild Settings', 'Pengaturan Grup') }),
              ],
            }),
            U('button', {
              class: 'pp-x',
              type: 'button',
              'aria-label': t('Đóng', 'Close', 'Tutup'),
              onClick: () => {
                H.play('tap');
                closeGuildModal();
              },
              children: pxImg(U, 'close', 2),
            }),
          ],
        }),
        U('form', {
          class: 'gd-body',
          onSubmit: handleSettingsSave,
          children: [
            U('section', {
              class: `gd-card ${chatOpen ? 'info' : 'warn'}`,
              children: [
                U('h3', {
                  children: [
                    pxImg(U, chatOpen ? 'chat' : 'lock', 2),
                    t('Khóa chat hội', 'Lock Guild Chat', 'Kunci Chat Grup'),
                  ],
                }),
                U('div', {
                  class: 'gd-foot-row',
                  children: [
                    U('div', {
                      children: [
                        U('b', {
                          children: chatOpen
                            ? t('Đang mở chat cho tất cả thành viên', 'Chat is open for all members', 'Chat terbuka untuk semua anggota')
                            : t('Đang khóa chat (chỉ Chủ hội & Phó hội nhắn được)', 'Chat is locked (Staff only)', 'Chat dikunci (hanya Pengurus)'),
                        }),
                        U('small', {
                          children: t(
                            'Bật khóa chat để tạm ngừng thành viên gửi tin nhắn mới trong kênh Chat Hội.',
                            'Lock chat to pause messages from regular members in Guild Chat.',
                            'Kunci chat untuk menjeda pesan anggota di Chat Grup.'
                          ),
                        }),
                      ],
                    }),
                    U('button', {
                      type: 'button',
                      role: 'switch',
                      'aria-checked': chatOpen ? 'false' : 'true',
                      'data-testid': 'guild-chat-lock-toggle',
                      class: `btn ${chatOpen ? 'btn-red' : 'btn-green'} tiny`,
                      disabled: Boolean(busyKey),
                      onClick: () => {
                        H.play('tap');
                        setSettingsForm((prev: GuildSettingsDraft) => ({
                          ...prev,
                          chatEnabled: !chatOpen,
                        }));
                      },
                      children: [
                        pxImg(U, chatOpen ? 'lock' : 'unlock', 1),
                        ' ',
                        chatOpen
                          ? t('Khóa chat', 'Lock chat', 'Kunci chat')
                          : t('Mở khóa chat', 'Unlock chat', 'Buka chat'),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            U('div', {
              class: 'gd-field',
              children: [
                U('label', { children: t('Chế độ gia nhập', 'Join Mode', 'Mode Gabung') }),
                U('div', {
                  class: 'gd-sort',
                  role: 'group',
                  children: [
                    U('button', {
                      type: 'button',
                      'aria-pressed': settingsForm.mode === 'apply' ? 'true' : 'false',
                      onClick: () => {
                        H.play('tap');
                        setSettingsForm((prev: GuildSettingsDraft) => ({ ...prev, mode: 'apply' }));
                      },
                      children: t('Cần duyệt', 'Approval', 'Perlu Izin'),
                    }),
                    U('button', {
                      type: 'button',
                      'aria-pressed': settingsForm.mode === 'open' ? 'true' : 'false',
                      onClick: () => {
                        H.play('tap');
                        setSettingsForm((prev: GuildSettingsDraft) => ({ ...prev, mode: 'open' }));
                      },
                      children: t('Vào tự do', 'Open', 'Bebas'),
                    }),
                  ],
                }),
              ],
            }),
            U('div', {
              class: 'gd-field',
              children: [
                U('label', {
                  htmlFor: 'gd-set-desc',
                  children: [
                    t('Mô tả hội ', 'Guild Bio ', 'Deskripsi Grup '),
                    U('span', { children: `${cleanDesc.length}/${GUILD_DESC_MAX}` }),
                  ],
                }),
                U('input', {
                  id: 'gd-set-desc',
                  value: settingsForm.desc,
                  maxLength: GUILD_DESC_MAX,
                  autoComplete: 'off',
                  placeholder: t('VD: Chơi vui mỗi ngày, cùng mở 4 rương tuần!', 'e.g. Daily active, 4 weekly chests!', 'Cth: Aktif harian, buka 4 peti!'),
                  onInput: (e: any) =>
                    setSettingsForm((prev: GuildSettingsDraft) => ({ ...prev, desc: e.target.value })),
                }),
              ],
            }),
            U('div', {
              class: 'gd-field',
              children: [
                U('label', { children: t('Biểu tượng', 'Emblem', 'Ikon') }),
                U('div', {
                  class: 'gd-pick',
                  role: 'group',
                  children: ICON_CHOICES.map((ic) =>
                    U('button', {
                      key: ic.id,
                      type: 'button',
                      title: ic.label,
                      'aria-pressed': settingsForm.icon === ic.id ? 'true' : 'false',
                      onClick: () => {
                        H.play('tap');
                        setSettingsForm((prev: GuildSettingsDraft) => ({ ...prev, icon: ic.id }));
                      },
                      children: pxImg(U, ic.id, 2),
                    })
                  ),
                }),
              ],
            }),
            U('div', {
              class: 'gd-field',
              children: [
                U('label', { children: t('Màu cờ', 'Flag Color', 'Warna Bendera') }),
                U('div', {
                  class: 'gd-pick colors',
                  role: 'group',
                  children: GUILD_COLORS.map((hex) =>
                    U('button', {
                      key: hex,
                      type: 'button',
                      style: { background: hex },
                      'aria-pressed': settingsForm.color.toLowerCase() === hex.toLowerCase() ? 'true' : 'false',
                      onClick: () => {
                        H.play('tap');
                        setSettingsForm((prev: GuildSettingsDraft) => ({ ...prev, color: hex }));
                      },
                    })
                  ),
                }),
              ],
            }),
            U('div', {
              class: 'gd-preview',
              children: [
                renderEmblem(U, settingsForm.icon, settingsForm.color, true, levelInfo.level, lang),
                U('div', {
                  children: [
                    U('span', { class: 'nm', children: guild.name }),
                    ' ',
                    renderTag(U, guild.tag, levelInfo.level, settingsForm.color),
                    ' ',
                    U('span', {
                      children:
                        cleanDesc ||
                        (chatOpen
                          ? t('Chat đang mở', 'Chat open', 'Chat terbuka')
                          : t('Chat đang khóa', 'Chat locked', 'Chat dikunci')),
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        U('div', {
          class: 'gd-foot gd-settings-foot',
          children: [
            U('button', {
              type: 'button',
              class: 'btn btn-gray',
              disabled: busyKey === 'settings',
              onClick: () => {
                H.play('tap');
                setSubView('main');
              },
              children: t('Hủy', 'Cancel', 'Batal'),
            }),
            U('button', {
              type: 'button',
              class: 'btn btn-green big',
              'data-testid': 'guild-settings-save-btn',
              disabled: !hasChanges || Boolean(busyKey),
              onClick: handleSettingsSave,
              children:
                busyKey === 'settings'
                  ? t('Đang lưu…', 'Saving…', 'Menyimpan…')
                  : t('Lưu cài đặt', 'Save Settings', 'Simpan Pengaturan'),
            }),
          ],
        }),
      ],
    });
  };

  // ==========================================================================
  // TAB 1: TUẦN
  // ==========================================================================
  const renderWeekTab = () => {
    if (!guild || !week || !mine) return null;
    const size = getEffectiveGuildSize(week.size || guild.memberCount);
    const pts = Math.max(0, Number(week.points) || 0);
    const chestNeeds = GUILD_CHESTS.map((c, idx) => ({
      ...c,
      need: getChestTargetPts(idx, size),
      label: getChestLabel(c.id, c.name, lang),
    }));
    const maxNeed = chestNeeds[chestNeeds.length - 1].need;
    const nextChest = chestNeeds.find((c) => pts < c.need) || null;
    const activeChestId =
      selectedChestId && chestNeeds.some((c) => c.id === selectedChestId)
        ? selectedChestId
        : (nextChest || chestNeeds[chestNeeds.length - 1]).id;
    const selChest = chestNeeds.find((c) => c.id === activeChestId) || chestNeeds[0];
    const selUnlocked = pts >= selChest.need;

    const eligibleCount = members.filter((m) => (m.pts || 0) >= GUILD_MIN_CHEST_PTS).length;
    const myDayGame = Math.min(GUILD_DAY_CAP, Math.max(0, Number(mine.dayGameDays) || 0));
    const myDayLikes = Math.min(GUILD_SOCIAL_LIKES, Math.max(0, Number(mine.dayLikes) || 0));
    const socialDone = Boolean(mine.daySocialDone) || myDayLikes >= GUILD_SOCIAL_LIKES;
    const myWeekPts = Number(mine.weekPts) || 0;

    const body = [
      // Same-week switch protection notice
      mine.weekPtsLocked &&
        U('section', {
          class: 'gd-card warn',
          children: [
            U('h3', {
              children: [
                pxImg(U, 'lock', 2),
                t('Chống nhảy hội trong tuần', 'Same-Week Point Lock', 'Kunci Poin Pindah Grup'),
              ],
            }),
            U('p', {
              children: t(
                'Bạn đã chơi cho một hội khác trong tuần này trước khi sang hội hiện tại. Bạn vẫn nhận buff hội và sinh hoạt bình thường, nhưng điểm tuần mới sẽ mở lại từ 00:00 Thứ Hai tuần sau (hoặc khi quay lại hội cũ).',
                'You earned progress in another Guild earlier this week. You can enjoy Guild features normally, and weekly point gains resume Monday 00:00 ICT (or if returning to your previous Guild).',
                'Kamu sudah bergabung dengan Grup lain minggu ini. Penambahan poin mingguan akan terbuka kembali Senin 00:00 ICT (atau jika kembali ke Grup sebelumnya).'
              ),
            }),
          ],
        }),
      // Card 1: Chỉ tiêu tuần
      U('section', {
        class: 'gd-card',
        children: [
          U('h3', {
            children: [
              pxImg(U, 'calendar', 2),
              t(`Chỉ tiêu tuần ${getWeekNumber(week.key)}`, `Week ${getWeekNumber(week.key)} Goal`, `Target Minggu ${getWeekNumber(week.key)}`),
              U('small', {
                children: t(
                  `còn ${fmtCountdownText(weekRemainMs, lang)}`,
                  `${fmtCountdownText(weekRemainMs, lang)} left`,
                  `sisa ${fmtCountdownText(weekRemainMs, lang)}`
                ),
              }),
            ],
          }),
          U('div', {
            class: 'gd-week-num',
            children: [
              U('b', { children: h(pts) }),
              U('span', {
                children: t(
                  `/ ${h(maxNeed)} điểm hội · ${eligibleCount}/${guild.memberCount || members.length} người đủ ${GUILD_MIN_CHEST_PTS} điểm`,
                  `/ ${h(maxNeed)} pts · ${eligibleCount}/${guild.memberCount || members.length} qualified (${GUILD_MIN_CHEST_PTS}+ pts)`,
                  `/ ${h(maxNeed)} poin · ${eligibleCount}/${guild.memberCount || members.length} memenuhi (${GUILD_MIN_CHEST_PTS}+)`
                ),
              }),
            ],
          }),
          U('div', {
            class: 'gd-track',
            role: 'progressbar',
            'aria-label': t('Điểm hội tuần', 'Weekly guild points', 'Poin mingguan grup'),
            'aria-valuenow': pts,
            'aria-valuemax': maxNeed,
            children: [
              U('span', {
                class: `gd-track-fill${pts <= 0 ? ' empty' : pts >= maxNeed ? ' full' : ''}`,
                style: { width: `${Math.min(100, (pts / maxNeed) * 100).toFixed(2)}%` },
              }),
              ...chestNeeds.map((c) => {
                const done = pts >= c.need;
                return U('span', {
                  key: c.id,
                  class: `gd-mark${done ? ' done' : ''}`,
                  style: { left: `${Math.min(100, (c.need / maxNeed) * 100).toFixed(2)}%` },
                  children: [
                    U('img', { src: chestSpriteUrl(c.id, 2, done), alt: '', draggable: false }),
                    U('small', { children: h(c.need) }),
                  ],
                });
              }),
            ],
          }),
          U('div', {
            class: 'gd-chests',
            children: chestNeeds.map((c) => {
              const done = pts >= c.need;
              const isNext = nextChest?.id === c.id;
              const isSel = activeChestId === c.id;
              return U('button', {
                key: c.id,
                type: 'button',
                class: `gd-chest${done ? ' done' : isNext ? '' : ' locked'}${isSel ? ' sel' : ''}`,
                'aria-pressed': isSel ? 'true' : 'false',
                onClick: () => {
                  H.play('tap');
                  setSelectedChestId(c.id);
                },
                children: [
                  U('img', { src: chestSpriteUrl(c.id, 3, done), alt: '', draggable: false }),
                  U('b', { children: c.label }),
                  U('small', {
                    children: done
                      ? t('✓ Đã đạt', '✓ Ready', '✓ Tercapai')
                      : isNext
                        ? t(`Còn ${h(c.need - pts)} điểm`, `${h(c.need - pts)} left`, `Kurang ${h(c.need - pts)}`)
                        : t(`${h(c.need)} điểm`, `${h(c.need)} pts`, `${h(c.need)} poin`),
                  }),
                ],
              });
            }),
          }),
          U('div', {
            class: 'gd-loot',
            children: [
              U('div', { children: [pxImg(U, 'money', 2), P(selChest.reward.money)] }),
              U('div', { class: 'hi', children: [pxTicket(U, 2), `${h(selChest.reward.fruit)} ${t('Vé Fruit', 'Tickets', 'Tiket')}`] }),
              U('div', { class: 'hi', children: [pxGuildCoin(U, 2), `${h(selChest.reward.coins)} ${t('xu hội', 'coins', 'koin')}`] }),
            ],
          }),
          U('p', {
            children: selUnlocked
              ? t(
                  `Rương ${selChest.label} đã đạt. Từ thứ 2 tuần sau, ai có từ ${GUILD_MIN_CHEST_PTS} điểm tuần này (và không rời hội giữa tuần) nhận quà.`,
                  `${selChest.label} Chest unlocked! From next Monday, members with ${GUILD_MIN_CHEST_PTS}+ weekly pts can claim it.`,
                  `Peti ${selChest.label} tercapai! Mulai Senin depan, anggota dengan ${GUILD_MIN_CHEST_PTS}+ poin mingguan bisa klaim.`
                )
              : t(
                  `Rương ${selChest.label}: mỗi thành viên có từ ${GUILD_MIN_CHEST_PTS} điểm tuần này nhận đủ quà trên. Mốc tính theo hội ${size} người.`,
                  `${selChest.label} Chest: members with ${GUILD_MIN_CHEST_PTS}+ pts get all rewards above. Scaled for ${size} members.`,
                  `Peti ${selChest.label}: anggota dengan ${GUILD_MIN_CHEST_PTS}+ poin dapat semua hadiah. Target dihitung utk ${size} anggota.`
                ),
          }),
        ],
      }),

      // Claimable previous weeks (.gd-card.me) — per-chest claim
      claimableWeeks.length > 0 &&
        U('section', {
          class: 'gd-card me',
          children: [
            U('h3', {
              children: [
                pxImg(U, 'gift', 2),
                t('Quà tuần trước chờ nhận', 'Unclaimed Weekly Rewards', 'Hadiah Minggu Lalu'),
                U('small', {
                  children: t(`${claimableWeeks.length} rương`, `${claimableWeeks.length} chests`, `${claimableWeeks.length} peti`),
                }),
              ],
            }),
            ...claimableWeeks.map((cw) => {
              const rowKey = `${cw.weekKey}:${cw.chestId || ''}`;
              const actKey = cw.chestId ? `claim:${cw.weekKey}:${cw.chestId}` : `claim:${cw.weekKey}`;
              return U('div', {
                key: rowKey,
                class: 'gd-loot',
                style: { alignItems: 'center' },
                children: [
                  U('div', {
                    children: [
                      U('img', {
                        src: chestSpriteUrl(cw.chestId || 'bronze', 2, true),
                        alt: '',
                        style: { height: '22px', width: 'auto' },
                      }),
                      getChestLabel(cw.chestId, cw.chestName, lang),
                    ],
                  }),
                  U('div', {
                    class: 'hi',
                    children: `+${P(cw.reward.money)} · +${cw.reward.fruit} ${t('Vé', 'Tix', 'Tiket')} · +${cw.reward.coins} ${t('xu', 'coins', 'koin')}`,
                  }),
                  U('button', {
                    type: 'button',
                    class: 'btn btn-green small',
                    disabled: Boolean(busyKey),
                    onClick: () => handleClaimChest(cw.weekKey, cw.chestId),
                    children: busyKey === actKey ? t('Đang mở…', 'Opening…', 'Membuka…') : t('Mở quà', 'Claim', 'Klaim'),
                  }),
                ],
              });
            }),
          ],
        }),

      // Claimable Top 1-10 Weekly Rank Rewards
      claimableRankWeeks.length > 0 &&
        U('section', {
          class: 'gd-card me',
          children: [
            U('h3', {
              children: [
                U('img', { src: trophySpriteUrl(1, 2), alt: '', style: { height: '18px', width: 'auto', imageRendering: 'pixelated' } }),
                t('Quà Top BXH Hội tuần', 'Guild Ranking Rewards', 'Hadiah Peringkat Grup'),
                U('small', {
                  children: t(`${claimableRankWeeks.length} phần`, `${claimableRankWeeks.length} ready`, `${claimableRankWeeks.length} hadiah`),
                }),
              ],
            }),
            ...claimableRankWeeks.map((cw) =>
              U('div', {
                key: `rk-${cw.weekKey}`,
                style: { marginTop: '6px' },
                children: [
                  U('div', {
                    class: 'gd-loot',
                    style: { alignItems: 'center' },
                    children: [
                      U('div', {
                        children: [
                          cw.rank <= 3
                            ? U('img', { src: trophySpriteUrl(cw.rank, 2), alt: `#${cw.rank}`, style: { height: '22px', width: 'auto', imageRendering: 'pixelated' } })
                            : pxImg(U, 'trophy', 2),
                          `${t('Hạng', 'Rank', 'Juara')} #${cw.rank} (${cw.weekKey})`,
                        ],
                      }),
                      U('div', {
                        class: 'hi',
                        children: [pxGuildCoin(U, 1), `+${h(cw.coins)} ${t('xu hội', 'coins', 'koin')}`],
                      }),
                      U('button', {
                        type: 'button',
                        class: 'btn btn-green small',
                        disabled: Boolean(busyKey),
                        onClick: () => handleClaimRank(cw.weekKey),
                        children: busyKey === `claimRank:${cw.weekKey}` ? t('Đang nhận…', 'Claiming…', 'Klaim…') : t('Nhận quà', 'Claim', 'Klaim'),
                      }),
                    ],
                  }),
                  cw.title &&
                    U('div', {
                      class: 'gd-title-won',
                      children: [
                        U('span', { style: { fontSize: '11.5px', color: '#2e6b2a' }, children: t('Kèm danh hiệu 1 tuần:', 'Plus 1-wk title:', 'Plus gelar 1 mg:') }),
                        renderGuildRankTitle(U, cw.title, lang, { sm: true, tag: cw.guildTag }),
                      ],
                    }),
                ],
              })
            ),
          ],
        }),

      // Card: Đua top BXH Hội tuần (EXACT gd-race from reference)
      (() => {
        const myRank = Math.max(0, Number(week.rank) || 0);
        const rankPts = week.rankPts !== undefined ? Math.max(0, Number(week.rankPts) || 0) : pts;
        const leftPts = Math.max(0, Number(week.leftPts) || 0);
        return U('section', {
          class: 'gd-card gd-race',
          children: [
            U('h3', {
              children: [
                pxImg(U, 'crown', 2),
                t('Đua top BXH Hội tuần', 'Weekly Guild Race', 'Balapan BXH Grup'),
                U('small', {
                  children: myRank > 0
                    ? t(`đang hạng ${myRank}`, `rank #${myRank}`, `peringkat #${myRank}`)
                    : t('chưa có hạng', 'unranked', 'belum masuk'),
                }),
              ],
            }),
            U('p', {
              children: t(
                `BXH tính theo điểm hội tuần (${h(rankPts)} điểm${leftPts > 0 ? `, đã trừ ${h(leftPts)} điểm người rời hội` : ''}). Chốt 00:00 Thứ Hai giờ VN — Top 1–10 nhận thêm xu hội, Top 1–3 nhận danh hiệu 1 tuần.`,
                `Ranking uses weekly points (${h(rankPts)} pts${leftPts > 0 ? `, minus ${h(leftPts)} from leavers` : ''}). Settles Monday 00:00 ICT — Top 1–10 earn coins, Top 1–3 earn 1-week animated titles.`,
                `Peringkat dihitung dari poin minggu (${h(rankPts)} poin${leftPts > 0 ? `, dikurangi ${h(leftPts)} anggota keluar` : ''}). Tutup Senin 00:00 ICT — Top 1–10 dapat koin, Top 1–3 dapat gelar 1 minggu.`
              ),
            }),
            lastWeekInfo &&
              Number(lastWeekInfo.rank) > 0 &&
              U('p', {
                class: 'gd-last',
                children: [
                  t('Tuần trước hội đứng ', 'Last week your Guild ranked ', 'Minggu lalu Grup di '),
                  U('b', { children: `#${lastWeekInfo.rank}` }),
                  t(
                    ` (${h(lastWeekInfo.rankPts || 0)} điểm BXH).`,
                    ` (${h(lastWeekInfo.rankPts || 0)} rank pts).`,
                    ` (${h(lastWeekInfo.rankPts || 0)} poin).`
                  ),
                ],
              }),
            ownedRankTitles.length > 0 &&
              U('div', {
                class: 'gd-own-titles',
                children: ownedRankTitles.map((rtItem) => {
                  const isEquipped = mine.rankTitle?.id === rtItem.id;
                  const remMs = Math.max(0, (Number(rtItem.expiresAt) || 0) - tickNow);
                  return U('div', {
                    key: rtItem.id,
                    class: 'gd-own-title',
                    children: [
                      renderGuildRankTitle(U, rtItem, lang, { sm: false, tag: rtItem.tag || guild.tag }),
                      U('button', {
                        type: 'button',
                        class: `btn ${isEquipped ? 'btn-gray' : 'btn-green'} tiny`,
                        'aria-pressed': isEquipped ? 'true' : 'false',
                        disabled: Boolean(busyKey),
                        onClick: () => handleShopEquip('title', rtItem.id, isEquipped),
                        children: isEquipped ? t('✓ Đang đeo', '✓ Equipped', '✓ Dipakai') : t('Đeo', 'Equip', 'Pakai'),
                      }),
                      remMs > 0 &&
                        U('small', {
                          children: t(
                            `Hết hạn sau ${fmtCountdownText(remMs, lang)}`,
                            `Expires in ${fmtCountdownText(remMs, lang)}`,
                            `Berakhir dlm ${fmtCountdownText(remMs, lang)}`
                          ),
                        }),
                    ],
                  });
                }),
              }),
            U('details', {
              children: [
                U('summary', {
                  children: t('Xem quà Top 1–10 & Danh hiệu 1 tuần ▾', 'View Top 1–10 Prizes & 1-Week Titles ▾', 'Lihat Hadiah Top 1–10 & Gelar ▾'),
                }),
                U('div', {
                  class: 'gd-prizes',
                  children: [
                    ...GUILD_RANK_TITLES.map((row) =>
                      U('div', {
                        key: row.rank,
                        class: `gd-prize p${row.rank}`,
                        children: [
                          U('img', { src: trophySpriteUrl(row.rank, 2), alt: `#${row.rank}`, draggable: false }),
                          U('div', {
                            children: [
                              U('b', {
                                children: t(
                                  `Hạng ${row.rank} · ${h(GUILD_RANK_COINS[row.rank - 1])} xu hội/người`,
                                  `Rank #${row.rank} · ${h(GUILD_RANK_COINS[row.rank - 1])} coins/member`,
                                  `Juara #${row.rank} · ${h(GUILD_RANK_COINS[row.rank - 1])} koin/orang`
                                ),
                              }),
                              U('span', {
                                children: [
                                  renderGuildRankTitle(U, { id: row.lead.id, name: row.lead.name, rank: row.rank, isLead: true, tag: guild.tag }, lang, { sm: true }),
                                  renderGuildRankTitle(U, { id: row.mem.id, name: row.mem.name, rank: row.rank, isLead: false, tag: guild.tag }, lang, { sm: true }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      })
                    ),
                    U('div', {
                      class: 'gd-prize p4',
                      children: [
                        U('img', { src: trophySpriteUrl(4, 2), alt: 'Top 4-10', draggable: false }),
                        U('div', {
                          children: [
                            U('b', {
                              children: t(
                                `Hạng 4–10 · ${h(GUILD_RANK_COINS[3])} xu hội/người`,
                                `Ranks 4–10 · ${h(GUILD_RANK_COINS[3])} coins/member`,
                                `Peringkat 4–10 · ${h(GUILD_RANK_COINS[3])} koin/orang`
                              ),
                            }),
                            U('span', {
                              children: t(
                                `Thưởng cho thành viên đủ ${GUILD_MIN_CHEST_PTS} điểm, không rời giữa tuần`,
                                `For members with ${GUILD_MIN_CHEST_PTS}+ pts who stay through Monday`,
                                `Untuk anggota ${GUILD_MIN_CHEST_PTS}+ poin yang bertahan hingga Senin`
                              ),
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        });
      })(),

      // Card 2: Hôm nay của bạn
      // Card 2: Hôm nay của bạn (5 ngày game + 6 nhiệm vụ ngẫu nhiên hằng ngày + giao lưu)
      (() => {
        const dayKey = getVnDayKey(tickNow);
        const needResetBase = shouldResetGuildDayTaskBase(mine.dayTaskBase, rt.shopState);
        const hasBase = Boolean(mine.dayTaskBase) && !needResetBase;
        const taskTier = hasBase && typeof mine.dayTaskBase?.tier === 'number' ? mine.dayTaskBase.tier : getGuildShopTier(shopLevel);
        const dailyTasks = generateGuildDailyTasks(dayKey, mine.uid || uid, taskTier);
        const dayTaskBits = Math.max(0, Math.floor(Number(mine.dayTaskBits) || 0));
        const liveDeltas = hasBase ? computeGuildDailyMetricDeltas(rt.shopState, mine.dayTaskBase) : null;
        let dailyTasksDoneCount = 0;
        let dailyTasksPtsEarned = 0;
        const dailyTasksTotalPts = dailyTasks.reduce((acc, tk) => acc + tk.pts, 0);
        for (const tk of dailyTasks) {
          if (dayTaskBits & tk.bit) {
            dailyTasksDoneCount += 1;
            dailyTasksPtsEarned += tk.pts;
          }
        }
        const kindLabel = (k: 'easy' | 'mid' | 'hard' | 'elite') =>
          k === 'easy'
            ? t('Dễ', 'Easy', 'Mudah')
            : k === 'mid'
              ? t('Vừa', 'Mid', 'Sedang')
              : k === 'hard'
                ? t('Khó', 'Hard', 'Sulit')
                : t('Rất khó', 'Elite', 'Elit');
        const fmtTaskMetric = (key: string, val: number) =>
          key === 'revenue' || key === 'profit' ? P(val) : h(val);

        return U('section', {
          class: 'gd-card',
          children: [
            U('h3', {
              children: [
                pxImg(U, 'clock', 2),
                t('Hôm nay của bạn', 'Your Daily Progress', 'Progres Harianmu'),
                U('small', {
                  children: t(
                    `làm mới sau ${fmtCountdownText(dayRemainMs, lang)}`,
                    `resets in ${fmtCountdownText(dayRemainMs, lang)}`,
                    `reset dlm ${fmtCountdownText(dayRemainMs, lang)}`
                  ),
                }),
              ],
            }),
            U('div', {
              class: 'gd-today',
              children: [
                U('div', {
                  children: [
                    U('small', { children: t('Ngày game hôm nay', 'Game days today', 'Hari game hari ini') }),
                    U('b', { children: `${myDayGame}/${GUILD_DAY_CAP} ${t('ngày', 'days', 'hari')}` }),
                    renderBar(U, myDayGame, GUILD_DAY_CAP),
                    U('small', {
                      children: t(
                        `${myDayGame * GUILD_DAY_PTS}/${GUILD_DAY_CAP * GUILD_DAY_PTS} điểm · ${GUILD_DAY_PTS}đ/ngày`,
                        `${myDayGame * GUILD_DAY_PTS}/${GUILD_DAY_CAP * GUILD_DAY_PTS} pts · ${GUILD_DAY_PTS}/day`,
                        `${myDayGame * GUILD_DAY_PTS}/${GUILD_DAY_CAP * GUILD_DAY_PTS} poin · ${GUILD_DAY_PTS}/hr`
                      ),
                    }),
                  ],
                }),
                U('div', {
                  children: [
                    U('small', { children: t('Nhiệm vụ hôm nay', 'Daily tasks', 'Misi hari ini') }),
                    U('b', { children: `${dailyTasksDoneCount + (socialDone ? 1 : 0)}/7 ${t('xong', 'done', 'selesai')}` }),
                    renderBar(U, dailyTasksDoneCount + (socialDone ? 1 : 0), 7, 'green'),
                    U('small', {
                      children: t(
                        `${h(dailyTasksPtsEarned + (socialDone ? GUILD_SOCIAL_PTS : 0))}/${h(dailyTasksTotalPts + GUILD_SOCIAL_PTS)} điểm`,
                        `${h(dailyTasksPtsEarned + (socialDone ? GUILD_SOCIAL_PTS : 0))}/${h(dailyTasksTotalPts + GUILD_SOCIAL_PTS)} pts`,
                        `${h(dailyTasksPtsEarned + (socialDone ? GUILD_SOCIAL_PTS : 0))}/${h(dailyTasksTotalPts + GUILD_SOCIAL_PTS)} poin`
                      ),
                    }),
                  ],
                }),
              ],
            }),
            !hasBase &&
              U('p', {
                class: 'gd-note',
                children: t(
                  'Hôm nay chưa lưu cloud lần nào: tiến độ nhiệm vụ ngày bắt đầu tính từ lần lưu cloud kế tiếp.',
                  'No cloud save today yet: daily task progress starts counting from your next cloud save.',
                  'Belum ada simpan cloud hari ini: progres misi harian dihitung mulai simpan berikutnya.'
                ),
              }),
            U('div', {
              class: 'gd-tasks',
              children: [
                ...dailyTasks.map((tk) => {
                  const done = Boolean(dayTaskBits & tk.bit);
                  const liveVal = liveDeltas ? Math.max(0, Number((liveDeltas as any)[tk.key]) || 0) : 0;
                  const waitingSave = !done && liveVal >= tk.target;
                  const shownCur = done ? tk.target : Math.min(liveVal, tk.target);
                  const label = lang === 'en' ? tk.textEn : lang === 'id' ? tk.textId : tk.textVi;
                  return U('div', {
                    key: `dt-${tk.index}`,
                    class: `gd-task${done ? ' done' : ''}`,
                    children: [
                      U('span', { class: 'gd-task-ico', children: pxImg(U, mapGuildIconToKey(tk.icon), 2) }),
                      U('div', {
                        class: 'gd-task-main',
                        children: [
                          U('b', { children: label }),
                          U('div', {
                            class: 'gd-task-bar',
                            children: [
                              renderBar(U, shownCur, tk.target, done || waitingSave ? 'green' : ''),
                              U('small', {
                                children: waitingSave
                                  ? t('✓ chờ lưu cloud', '✓ pending save', '✓ tunggu simpan')
                                  : `${fmtTaskMetric(tk.key, shownCur)}/${fmtTaskMetric(tk.key, tk.target)}`,
                              }),
                            ],
                          }),
                        ],
                      }),
                      U('span', {
                        class: `gd-pts${done ? ' ok' : ''}`,
                        children: [
                          done ? `✓ +${tk.pts}` : `+${tk.pts}`,
                          U('em', { children: kindLabel(tk.kind) }),
                        ],
                      }),
                    ],
                  });
                }),
                U('div', {
                  class: `gd-task${socialDone ? ' done' : ''}`,
                  children: [
                    U('span', { class: 'gd-task-ico', children: pxImg(U, 'heart', 2) }),
                    U('div', {
                      class: 'gd-task-main',
                      children: [
                        U('b', {
                          children: t(
                            `Thích tiệm của ${GUILD_SOCIAL_LIKES} thành viên hội`,
                            `Like ${GUILD_SOCIAL_LIKES} Guild member shops`,
                            `Sukai ${GUILD_SOCIAL_LIKES} toko anggota Grup`
                          ),
                        }),
                        U('div', {
                          class: 'gd-task-bar',
                          children: [
                            renderBar(U, socialDone ? GUILD_SOCIAL_LIKES : myDayLikes, GUILD_SOCIAL_LIKES, socialDone ? 'green' : ''),
                            U('small', { children: `${Math.min(socialDone ? GUILD_SOCIAL_LIKES : myDayLikes, GUILD_SOCIAL_LIKES)}/${GUILD_SOCIAL_LIKES}` }),
                          ],
                        }),
                      ],
                    }),
                    socialDone
                      ? U('span', { class: 'gd-pts ok', children: [ `✓ +${GUILD_SOCIAL_PTS}`, U('em', { children: t('Giao lưu', 'Social', 'Sosial') }) ] })
                      : U('button', {
                          type: 'button',
                          class: 'btn btn-blue tiny',
                          onClick: () => setTab('members'),
                          children: t('Đi thích', 'Like', 'Sukai'),
                        }),
                  ],
                }),
              ],
            }),
            U('p', {
              class: 'gd-note',
              children: t(
                '6 nhiệm vụ chơi game thay đổi ngẫu nhiên mỗi ngày (00:00 VN) và được máy chủ tự chấm khi bạn lưu cloud.',
                '6 daily gameplay tasks refresh at 00:00 ICT and are credited automatically on cloud save.',
                '6 misi harian berganti tiap 00:00 ICT dan dihitung otomatis saat simpan cloud.'
              ),
            }),
          ],
        });
      })(),

      // Card 3: Nhiệm vụ chung cả tuần (4 nhiệm vụ tuần, thưởng theo quy mô hội)
      U('section', {
        class: 'gd-card',
        children: [
          U('h3', {
            children: [
              pxImg(U, 'people', 2),
              t('Nhiệm vụ chung cả tuần', 'Weekly Co-op Missions', 'Misi Bersama Mingguan'),
              U('small', { children: t(`mục tiêu × ${size} người`, `scaled × ${size}`, `target × ${size}`) }),
            ],
          }),
          U('div', {
            class: 'gd-tasks',
            children: GUILD_COOP_TASKS.map((task) => {
              const target = getCoopTaskTarget(task, size);
              const rewardPts = getCoopRewardPts(size);
              const rewardExp = task.guildExp;
              const cur = Math.max(0, Number((week.progress as any)?.[task.id]) || 0);
              const done = Boolean((week.coopMask || 0) & task.bit) || cur >= target;
              const tmplArr = COOP_TASK_I18N[task.id];
              const tmpl = tmplArr ? t(tmplArr[0], tmplArr[1], tmplArr[2]) : task.text;
              return U('div', {
                key: task.id,
                class: `gd-task${done ? ' done' : ''}`,
                children: [
                  U('span', {
                    class: 'gd-task-ico',
                    children: task.icon === 'fruit' ? pxTicket(U, 2) : pxImg(U, mapGuildIconToKey(task.icon), 2),
                  }),
                  U('div', {
                    class: 'gd-task-main',
                    children: [
                      U('b', { children: tmpl.replace('{n}', h(target)) }),
                      U('div', {
                        class: 'gd-task-bar',
                        children: [
                          renderBar(U, done ? target : cur, target, done ? 'green' : ''),
                          U('small', { children: `${h(done ? target : Math.min(cur, target))}/${h(target)}` }),
                        ],
                      }),
                    ],
                  }),
                  U('span', {
                    class: `gd-pts${done ? ' ok' : ''}`,
                    children: [
                      `${done ? '✓ ' : ''}+${h(rewardPts)}`,
                      U('em', { children: `+${h(rewardExp)} EXP` }),
                    ],
                  }),
                ],
              });
            }),
          }),
        ],
      }),

      // Card 4: Điểm tuần của bạn
      U('section', {
        class: 'gd-card me',
        children: [
          U('h3', {
            children: [
              pxImg(U, 'star', 2),
              t('Điểm tuần của bạn', 'Your Weekly Points', 'Poin Mingguanmu'),
              U('small', { children: t('không giới hạn tuần', 'no weekly cap', 'tanpa batas') }),
            ],
          }),
          U('dl', {
            class: 'gd-split',
            children: [
              U('dt', { children: t(`Ngày game (tối đa ${GUILD_DAY_CAP}/ngày thật)`, `Game days (max ${GUILD_DAY_CAP}/day)`, `Hari main (maks ${GUILD_DAY_CAP}/hr)`) }),
              U('dd', { children: `${myDayGame}/${GUILD_DAY_CAP} ${t('hôm nay', 'today', 'hari ini')}` }),
              U('dt', { children: t('Donate EXP tuần này', 'EXP Donated (week)', 'Donasi EXP minggu ini') }),
              U('dd', { children: `${h(mine.weekDonated || 0)}/${h(GUILD_WEEKLY_DONATE_CAP)} ${t('Vé', 'Tix', 'Tiket')}` }),
              U('dt', { children: t('Góp Quỹ tuần này', 'Fund Given (week)', 'Kas minggu ini') }),
              U('dd', { children: `${h(mine.weekFund || 0)}/${h(GUILD_WEEKLY_FUND_CAP)} ${t('Vé', 'Tix', 'Tiket')}` }),
              U('dt', { children: t('Tổng tuần này', 'Weekly Total', 'Total Minggu Ini') }),
              U('dd', { children: h(myWeekPts) }),
            ],
          }),
          U('p', {
            children:
              myWeekPts >= GUILD_MIN_CHEST_PTS
                ? t(
                    `✓ Đã đủ ${GUILD_MIN_CHEST_PTS} điểm: bạn nhận mọi rương hội đạt trong tuần.`,
                    `✓ Qualified (${GUILD_MIN_CHEST_PTS}+ pts): you'll get all unlocked chests.`,
                    `✓ Cukup ${GUILD_MIN_CHEST_PTS}+ poin: kamu dapat semua peti yang terbuka.`
                  )
                : t(
                    `Cần thêm ${h(GUILD_MIN_CHEST_PTS - myWeekPts)} điểm để nhận rương tuần này.`,
                    `Need ${h(GUILD_MIN_CHEST_PTS - myWeekPts)} more pts to qualify for weekly chests.`,
                    `Butuh ${h(GUILD_MIN_CHEST_PTS - myWeekPts)} poin lagi untuk dapat peti minggu ini.`
                  ),
          }),
        ],
      }),
    ];

    const myGuildRank = Math.max(0, Number(week.rank) || 0);
    const foot = U('div', {
      class: 'lb-mine',
      children: [
        U('span', { class: 'lb-mine-rank', children: myGuildRank > 0 ? `#${myGuildRank}` : '—' }),
        U('div', {
          children: [
            U('b', {
              children:
                myGuildRank > 0
                  ? t(
                      `Hội đang hạng ${myGuildRank} tuần này`,
                      `Guild Rank #${myGuildRank} this week`,
                      `Grup peringkat #${myGuildRank} minggu ini`
                    )
                  : t('Hạng hội cập nhật mỗi giờ', 'Guild rank updates hourly', 'Peringkat grup diperbarui tiap jam'),
            }),
            U('small', {
              children: t(
                `${h(pts)} điểm · tuần mới bắt đầu thứ 2 00:00`,
                `${h(pts)} pts · resets Monday 00:00 ICT`,
                `${h(pts)} poin · reset Senin 00:00 ICT`
              ),
            }),
          ],
        }),
      ],
    });

    return renderMemberShell('week', body, foot);
  };

  // ==========================================================================
  // TAB 2: PHỐ HỘI (1:1 n1 + inline a1)
  // ==========================================================================
  const renderMembersTab = () => {
    if (!guild || !mine) return null;

    if (subView === 'apps' && isStaff) {
      const appsBody = [
        U('button', {
          type: 'button',
          class: 'btn btn-gray tiny',
          onClick: () => {
            H.play('tap');
            setSubView('main');
          },
          children: t('‹ Về Phố Hội', '‹ Back to Guild', '‹ Kembali'),
        }),
        pendingApps.length === 0
          ? U('section', {
              class: 'gd-card info',
              children: U('p', { children: t('Chưa có đơn nào.', 'No pending requests.', 'Belum ada permintaan.') }),
            })
          : pendingApps.map((app) =>
              U('div', {
                key: app.uid,
                class: 'gd-row',
                children: [
                  renderAvatar(U, app.shop),
                  U('div', {
                    class: 'gd-main',
                    children: [
                      U('strong', { children: app.shop || t('TIỆM CHƯA ĐẶT TÊN', 'UNNAMED SHOP', 'TOKO TANPA NAMA') }),
                      U('small', {
                        children: `${t('Cấp', 'Lv.', 'Lv.')} ${app.level} · ${t('gửi', 'sent', 'kirim')} ${fmtRelative(app.createdAt, lang)}`,
                      }),
                    ],
                  }),
                  U('div', {
                    class: 'gd-acts',
                    children: [
                      U('button', {
                        type: 'button',
                        class: 'btn btn-green tiny',
                        disabled: Boolean(busyKey),
                        onClick: () => handleMemberManage('accept', app.uid),
                        children: t('Nhận', 'Accept', 'Terima'),
                      }),
                      U('button', {
                        type: 'button',
                        class: 'btn btn-gray tiny',
                        disabled: Boolean(busyKey),
                        onClick: () => handleMemberManage('reject', app.uid),
                        children: t('Từ chối', 'Decline', 'Tolak'),
                      }),
                    ],
                  }),
                ],
              })
            ),
        U('p', {
          class: 'gd-note',
          children: t(
            `Đơn xin vào chưa duyệt sẽ tự động hết hạn sau ${Math.round(GUILD_APPLY_TTL_H / 24)} ngày (${GUILD_APPLY_TTL_H} giờ).`,
            `Pending applications expire automatically after ${Math.round(GUILD_APPLY_TTL_H / 24)} days.`,
            `Permintaan yang belum diproses otomatis kedaluwarsa setelah ${Math.round(GUILD_APPLY_TTL_H / 24)} hari.`
          ),
        }),
      ];
      return renderMemberShell('members', appsBody, null);
    }

    const likedSet = new Set(mine.dayLikedUids || []);
    const cleanQ = memberQuery.trim();
    const activeMembers = cleanQ
      ? (memberSearchResults ?? filterGuildMembersForSearch(members, cleanQ))
      : members;
    const sorted = activeMembers.slice().sort((a, b) => {
      if (memberSort === 'level') return (b.level || 0) - (a.level || 0);
      if (memberSort === 'recent') {
        return (b.uid === uid ? Date.now() : b.seenAt || 0) - (a.uid === uid ? Date.now() : a.seenAt || 0);
      }
      return (b.pts || 0) - (a.pts || 0);
    });
    const maxPts = Math.max(1, ...sorted.map((m) => Number(m.pts) || 0));
    const shown = cleanQ || memberShowAll ? sorted : sorted.slice(0, 8);

    const body = [
      (guild.memberCount || members.length) <= 1 &&
        U('section', {
          class: 'gd-card info',
          children: [
            U('h3', { children: [pxImg(U, 'people', 2), t('Hội mới chỉ có bạn', 'Only you are here so far', 'Baru kamu yang di sini')] }),
            U('p', {
              children: [
                t('Gửi tag ', 'Share tag ', 'Bagikan tag '),
                U('b', { class: 'gd-inline-tag', children: guild.tag }),
                t(' cho bạn bè để tìm hội của bạn. ', ' with friends so they can find your Guild. ', ' ke teman agar bisa menemukan Grupmu. '),
                guild.mode === 'open'
                  ? t(
                      `Hội đang cho vào tự do từ Cấp ${GUILD_MIN_LEVEL} · Ngày ${GUILD_MIN_DAY}.`,
                      `Open to join from Shop Lv.${GUILD_MIN_LEVEL} · Day ${GUILD_MIN_DAY}.`,
                      `Terbuka bebas mulai Toko Lv.${GUILD_MIN_LEVEL} · Hari ${GUILD_MIN_DAY}.`
                    )
                  : t(
                      'Hội đang cần duyệt: đơn xin vào hiện ở nút Đơn xin vào bên dưới.',
                      'Approval mode active: requests appear in Requests below.',
                      'Mode izin aktif: permintaan akan muncul di tombol Permintaan di bawah.'
                    ),
              ],
            }),
          ],
        }),
      (guild.memberCount || members.length) > 1 &&
        U('div', {
          class: 'gd-search',
          children: [
            U('input', {
              type: 'search',
              value: memberQuery,
              maxLength: 40,
              placeholder: t('Tìm tên tiệm thành viên…', 'Search member shop…', 'Cari nama toko anggota…'),
              'aria-label': t('Tìm thành viên trong hội', 'Search guild members', 'Cari anggota grup'),
              onInput: (e: any) => setMemberQuery(String(e?.target?.value || '')),
            }),
            cleanQ &&
              U('button', {
                type: 'button',
                class: 'btn btn-gray tiny',
                onClick: () => {
                  H.play('tap');
                  setMemberQuery('');
                  setMemberSearchResults(null);
                },
                children: t('Xoá', 'Clear', 'Hapus'),
              }),
          ],
        }),
      U('div', {
        class: 'gd-listhead',
        children: [
          U('div', {
            class: 'gd-sort',
            role: 'group',
            'aria-label': t('Sắp xếp thành viên', 'Sort members', 'Urutkan anggota'),
            children: [
              ['points', t('Điểm tuần', 'Points', 'Poin')],
              ['level', t('Cấp tiệm', 'Level', 'Level')],
              ['recent', t('Mới chơi', 'Active', 'Aktif')],
            ].map(([k, lbl]) =>
              U('button', {
                key: k,
                type: 'button',
                'aria-pressed': memberSort === k ? 'true' : 'false',
                onClick: () => {
                  H.play('tap');
                  setMemberSort(k as MemberSortKey);
                },
                children: lbl,
              })
            ),
          }),
          U('span', {
            children: [
              pxImg(U, 'people', 1),
              cleanQ
                ? ` ${sorted.length}/${guild.memberCount || members.length}`
                : ` ${guild.memberCount || members.length}/${guild.slots || getGuildMaxMembers(levelInfo.level)}`,
            ],
          }),
        ],
      }),
      cleanQ &&
        sorted.length === 0 &&
        U('p', {
          class: 'gd-note',
          children: memberSearching
            ? t('Đang tìm thành viên…', 'Searching members…', 'Mencari anggota…')
            : t('Không tìm thấy thành viên phù hợp.', 'No matching members found.', 'Anggota tidak ditemukan.'),
        }),
      ...shown.map((m: GuildMemberItem) => {
        const isMe = m.uid === uid;
        const low = (m.pts || 0) < GUILD_MIN_CHEST_PTS;
        const [rLabel, rIco, rCls] = getRoleMeta(m.role, lang);
        const liked = likedSet.has(m.uid);
        const badgeDef = getShopItemDef(m.equippedBadge);
        const canManage = !isMe && m.role !== 'leader' && (isLeader || (role === 'vice' && m.role === 'member'));
        const openManage = manageUid === m.uid;
        const kickArmed = confirmKey === `k${m.uid}`;

        return U('div', {
          key: m.uid,
          class: `gd-row${isMe ? ' me' : ''}${low ? ' low' : ''}`,
          children: [
            renderAvatar(U, m.shop, { roleCls: rCls, frameId: m.equippedFrame, guildColor: guild.color }),
            U('div', {
              class: 'gd-main',
              children: [
                U('strong', { children: m.shop || t('TIỆM CHƯA ĐẶT TÊN', 'UNNAMED SHOP', 'TOKO TANPA NAMA') }),
                U('small', {
                  children: [
                    isMe && U('span', { class: 'gd-badge r-me', children: t('BẠN', 'YOU', 'KAMU') }),
                    rLabel && U('span', { class: `gd-badge ${rCls}`, children: [pxImg(U, rIco, 1), rLabel] }),
                    `${t('Cấp', 'Lv.', 'Lv.')} ${m.level || 1} · ${isMe ? t('đang chơi', 'playing', 'online') : fmtRelative(m.seenAt, lang)}`,
                  ],
                }),
                (m.rankTitle || badgeDef) &&
                  U('span', {
                    class: 'gd-row-title',
                    children: [
                      m.rankTitle && renderGuildRankTitle(U, m.rankTitle, lang, { sm: true }),
                      badgeDef && renderShopBadge(U, m.equippedBadge, guild.color, lang, { sm: true }),
                    ],
                  }),
              ],
            }),
            U('div', {
              class: 'gd-side',
              children: [
                U('span', { class: 'lb-score', children: `${h(m.pts)} ${t('điểm', 'pts', 'poin')}` }),
                U('span', {
                  class: `gd-progress-mini${low ? '' : ' ok'}`,
                  children: U('span', { style: { width: `${Math.min(100, ((m.pts || 0) / maxPts) * 100).toFixed(1)}%` } }),
                }),
              ],
            }),
            low &&
              U('p', {
                class: 'gd-low',
                children: [
                  pxImg(U, 'warn', 1),
                  t(
                    `Chưa đủ ${GUILD_MIN_CHEST_PTS} điểm tuần: chưa nhận rương`,
                    `Below ${GUILD_MIN_CHEST_PTS} pts: chest locked`,
                    `Di bawah ${GUILD_MIN_CHEST_PTS} poin: belum dapat peti`
                  ),
                ],
              }),
            !isMe &&
              U('div', {
                class: 'gd-acts',
                children: [
                  U('button', {
                    type: 'button',
                    class: `btn tiny gd-like${liked ? ' liked' : ' btn-gray'}`,
                    'aria-pressed': liked ? 'true' : 'false',
                    disabled: liked || Boolean(busyKey),
                    onClick: () => handleCheer(m.uid, m.shop),
                    children: [pxImg(U, 'heart', 1), liked ? t('Đã thích', 'Liked', 'Disukai') : t('Thích', 'Like', 'Suka')],
                  }),
                  U('button', {
                    type: 'button',
                    class: 'btn btn-blue tiny',
                    onClick: () => {
                      H.play('tap');
                      const visit = (window as any).__TTC_VISIT;
                      if (visit?.openPlayer) {
                        closeGuildModal();
                        visit.openPlayer(m.uid);
                      } else {
                        G(t('Chức năng Thăm tiệm đang khởi tạo!', 'Visit feature is loading!', 'Fitur Kunjungi sedang dimuat!'), 'bad');
                      }
                    },
                    children: t('Thăm tiệm', 'Visit', 'Kunjungi'),
                  }),
                  canManage &&
                    U('button', {
                      type: 'button',
                      class: 'btn btn-gray tiny gd-more-btn',
                      'aria-expanded': openManage ? 'true' : 'false',
                      onClick: () => {
                        H.play('tap');
                        setManageUid(openManage ? '' : m.uid);
                      },
                      children: '•••',
                    }),
                ],
              }),
            openManage &&
              canManage &&
              U('div', {
                class: 'gd-manage',
                role: 'group',
                children: [
                  isLeader &&
                    U('button', {
                      type: 'button',
                      class: 'btn btn-yellow tiny',
                      disabled: Boolean(busyKey),
                      onClick: () => handleMemberManage('set_role', m.uid, m.role === 'vice' ? 'member' : 'vice'),
                      children:
                        m.role === 'vice'
                          ? t('Hạ xuống Thành viên', 'Demote to Member', 'Jadikan Anggota')
                          : t('Phong Phó hội', 'Promote to Vice', 'Jadikan Wakil'),
                    }),
                  isLeader &&
                    U('button', {
                      type: 'button',
                      class: 'btn btn-orange tiny',
                      disabled: Boolean(busyKey),
                      onClick: () => handleTransferLeader(m.uid, m.shop),
                      children:
                        confirmKey === `tr${m.uid}`
                          ? t('Bấm lần nữa để chuyển chủ hội', 'Tap again to transfer', 'Tekan lagi utk alihkan')
                          : t('Chuyển chủ hội', 'Transfer Leader', 'Alihkan Ketua'),
                    }),
                  (() => {
                    const kicksLeft = Math.max(0, Number(data?.kicksLeft ?? guild.kicksLeft ?? GUILD_KICK_PER_DAY));
                    return U('button', {
                      type: 'button',
                      class: 'btn btn-red tiny',
                      disabled: Boolean(busyKey) || kicksLeft <= 0,
                      onClick: () => handleMemberManage('kick', m.uid),
                      children:
                        kicksLeft <= 0
                          ? t(`Hết lượt mời ra (0/${GUILD_KICK_PER_DAY})`, `Daily kick limit (0/${GUILD_KICK_PER_DAY})`, `Batas habis (0/${GUILD_KICK_PER_DAY})`)
                          : kickArmed
                            ? t('Bấm lần nữa để mời ra', 'Tap again to kick', 'Tekan lagi untuk keluar')
                            : t(
                                `Mời ra (${kicksLeft}/${GUILD_KICK_PER_DAY})`,
                                `Remove (${kicksLeft}/${GUILD_KICK_PER_DAY})`,
                                `Keluarkan (${kicksLeft}/${GUILD_KICK_PER_DAY})`
                              ),
                    });
                  })(),
                ],
              }),
          ],
        });
      }),
      !cleanQ &&
        sorted.length > 8 &&
        U('button', {
          type: 'button',
          class: 'gd-morelist',
          onClick: () => {
            H.play('tap');
            setMemberShowAll(!memberShowAll);
          },
          children: memberShowAll
            ? t('Thu gọn danh sách', 'Show less', 'Tampilkan lebih sedikit')
            : t(`Xem thêm ${sorted.length - 8} thành viên ▾`, `Show ${sorted.length - 8} more ▾`, `Lihat ${sorted.length - 8} lagi ▾`),
        }),
      U('p', {
        class: 'gd-note',
        children: t(
          'Thích tiệm thành viên tính cho nhiệm vụ giao lưu (mỗi người mỗi ngày 1 lần).',
          'Liking shops counts toward your daily social task (once per shop/day).',
          'Suka toko dihitung ke misi sosial harianmu (1x per toko/hari).'
        ),
      }),
    ];

    const footRows: any[] = [];
    if (canOpenGuildSettings(isAdmin, Boolean(guild), isLeader)) {
      footRows.push(
        U('div', {
          key: 'admin-settings',
          class: 'gd-foot-row',
          children: [
            U('div', {
              children: [
                U('b', {
                  children: isAdmin && !isLeader
                    ? t('Cài đặt hội (Admin)', 'Guild Settings (Admin)', 'Pengaturan Grup (Admin)')
                    : t('Cài đặt hội', 'Guild Settings', 'Pengaturan Grup'),
                }),
                U('small', {
                  children: t(
                    `Biểu tượng · Mô tả · Chế độ vào · ${guild.chatEnabled === false ? 'Chat đang khóa' : 'Chat đang mở'}`,
                    `Emblem · Bio · Join mode · ${guild.chatEnabled === false ? 'Chat locked' : 'Chat open'}`,
                    `Ikon · Info · Mode gabung · ${guild.chatEnabled === false ? 'Chat terkunci' : 'Chat terbuka'}`
                  ),
                }),
              ],
            }),
            U('button', {
              type: 'button',
              class: 'btn btn-blue tiny',
              'data-testid': 'guild-admin-settings-foot-btn',
              onClick: openSettingsView,
              children: [pxImg(U, 'hammer', 1), ' ', t('Cài đặt', 'Settings', 'Atur')],
            }),
          ],
        })
      );
    }
    if (isLeader) {
      const renameRemainMs = getGuildRenameCooldownRemainMs(Number(guild.renamedAt) || 0, tickNow);
      const memCount = Math.max(1, Number(guild.memberCount) || members.length);
      const curFund = Math.max(0, Math.floor(Number(perks?.fund) || 0));
      const hasHighFund = curFund >= GUILD_DISBAND_MIN;
      footRows.push(
        U('div', {
          key: 'leader-rename',
          class: 'gd-foot-row',
          children: [
            U('div', {
              children: [
                U('b', { children: t('Đổi tên/tag hội', 'Rename Guild / Tag', 'Ubah Nama/Tag Grup') }),
                U('small', {
                  children:
                    renameRemainMs > 0 && !isAdmin
                      ? t(
                          `${GUILD_RENAME_COST} Vé Fruit/lần · mỗi ${GUILD_RENAME_GAP_H} giờ 1 lần · còn ${fmtCountdownText(renameRemainMs, lang)}`,
                          `${GUILD_RENAME_COST} Fruit Tix · once per ${GUILD_RENAME_GAP_H}h · ${fmtCountdownText(renameRemainMs, lang)} left`,
                          `${GUILD_RENAME_COST} Tiket Fruit · tiap ${GUILD_RENAME_GAP_H} jam · sisa ${fmtCountdownText(renameRemainMs, lang)}`
                        )
                      : t(
                          `${GUILD_RENAME_COST} Vé Fruit/lần · mỗi ${GUILD_RENAME_GAP_H} giờ 1 lần`,
                          `${GUILD_RENAME_COST} Fruit Tix/time · once per ${GUILD_RENAME_GAP_H}h`,
                          `${GUILD_RENAME_COST} Tiket Fruit/kali · tiap ${GUILD_RENAME_GAP_H} jam`
                        ),
                }),
              ],
            }),
            U('button', {
              type: 'button',
              class: 'btn btn-blue tiny',
              disabled: !isAdmin && renameRemainMs > 0,
              onClick: () => {
                H.play('tap');
                setRenameForm({ name: guild.name || '', tag: guild.tag || '' });
                setSubView('rename');
              },
              children: [pxTicket(U, 1), ' ', t('Đổi tên', 'Rename', 'Ubah nama')],
            }),
          ],
        }),
        U('div', {
          key: 'leader-leave-disband',
          class: 'gd-foot-row',
          children: [
            U('div', {
              children: U('small', {
                children:
                  memCount > 1
                    ? t(
                        'Chủ hội muốn rời: chuyển quyền cho thành viên khác trước (nút ••• ở thành viên).',
                        'To leave as Leader: transfer leadership to another member first (••• button).',
                        'Untuk keluar sebagai Ketua: alihkan jabatan ke anggota lain dulu (tombol •••).'
                      )
                    : hasHighFund
                      ? t(
                          `Hội chỉ còn bạn · Quỹ Hội còn ${h(curFund)} Vé Fruit chưa dùng — giải tán sẽ mất toàn bộ quỹ này!`,
                          `Only you remain · Guild Fund still has ${h(curFund)} unused Fruit Tickets — disbanding destroys the fund!`,
                          `Hanya tersisa kamu · Kas Grup masih punya ${h(curFund)} Tiket Fruit — membubarkan akan menghanguskan kas!`
                        )
                      : t(
                          'Hội chỉ còn bạn: giải tán thì không hoàn phí lập hội.',
                          'Only you remain: disbanding does not refund the creation fee.',
                          'Hanya tersisa kamu: membubarkan tidak mengembalikan biaya buat grup.'
                        ),
              }),
            }),
            memCount <= 1 &&
              U('button', {
                type: 'button',
                class: 'btn btn-red tiny',
                disabled: Boolean(busyKey),
                onClick: handleDisband,
                children:
                  confirmKey === 'disband'
                    ? hasHighFund
                      ? t(`Chấp nhận mất ${h(curFund)} quỹ & giải tán`, `Accept losing ${h(curFund)} fund & disband`, `Terima hangus ${h(curFund)} kas & bubar`)
                      : t('Bấm lần nữa để giải tán', 'Tap again to disband', 'Tekan lagi utk bubar')
                    : t('Giải tán hội', 'Disband', 'Bubarkan'),
              }),
          ],
        })
      );
    }
    if (isStaff) {
      footRows.push(
        U('div', {
          key: 'staff',
          class: 'gd-foot-row',
          children: [
            U('div', {
              children: [
                U('b', {
                  children: t(
                    `Bạn là ${isLeader ? 'Chủ hội' : 'Phó hội'}`,
                    `Role: ${isLeader ? 'Leader' : 'Vice Leader'}`,
                    `Peran: ${isLeader ? 'Ketua' : 'Wakil Ketua'}`
                  ),
                }),
                U('small', {
                  children: t(
                    `Chế độ vào: ${guild.mode === 'open' ? 'tự do' : 'cần duyệt'} · ${pendingApps.length} đơn đang chờ`,
                    `Mode: ${guild.mode === 'open' ? 'Open' : 'Approval'} · ${pendingApps.length} pending`,
                    `Mode: ${guild.mode === 'open' ? 'Bebas' : 'Izin'} · ${pendingApps.length} menunggu`
                  ),
                }),
              ],
            }),
            U('button', {
              type: 'button',
              class: 'btn btn-orange tiny',
              onClick: () => {
                H.play('tap');
                setSubView('apps');
              },
              children: [
                t('Đơn xin vào', 'Requests', 'Permintaan'),
                pendingApps.length > 0 && U('i', { class: 'gd-count', children: String(pendingApps.length) }),
              ],
            }),
            isLeader &&
              U('button', {
                type: 'button',
                class: 'btn btn-gray tiny',
                disabled: Boolean(busyKey),
                onClick: handleQuickToggleMode,
                children:
                  guild.mode === 'open'
                    ? t('Đổi: cần duyệt', 'Set: Approval', 'Ubah: Izin')
                    : t('Đổi: vào tự do', 'Set: Open', 'Ubah: Bebas'),
              }),
          ],
        })
      );
    }
    if (!isLeader) {
      footRows.push(
        U('div', {
          key: 'member-leave',
          class: 'gd-foot-row',
          children: [
            U('div', {
              children: [
                U('b', {
                  children:
                    role === 'vice'
                      ? t('Rời hội (Phó hội)', 'Leave Guild (Vice)', 'Keluar Grup (Wakil)')
                      : t(`Tag hội: [${guild.tag}]`, `Guild Tag: [${guild.tag}]`, `Tag Grup: [${guild.tag}]`),
                }),
                U('small', {
                  children: t(
                    `Rời hội sẽ khóa vào lại ${GUILD_LEAVE_LOCK_H} giờ · Xu hội & đồ đã mua được giữ nguyên`,
                    `Leaving locks rejoin for ${GUILD_LEAVE_LOCK_H}h · Guild coins & items are preserved`,
                    `Keluar mengunci gabung ulang ${GUILD_LEAVE_LOCK_H} jam · Koin & item tetap aman`
                  ),
                }),
              ],
            }),
            U('button', {
              type: 'button',
              class: `btn ${confirmKey === 'leave' ? 'btn-red' : 'btn-gray'} tiny`,
              disabled: Boolean(busyKey),
              onClick: handleLeave,
              children:
                confirmKey === 'leave'
                  ? t('Bấm lần nữa để rời', 'Tap again to leave', 'Tekan lagi utk keluar')
                  : t('Rời hội', 'Leave', 'Keluar'),
            }),
          ],
        })
      );
    }

    return renderMemberShell('members', body, footRows);
  };

  // ==========================================================================
  // TAB 3: PHÁT TRIỂN (EXACT Wu() + i1 / f1 / k1 + w1 / F1)
  // ==========================================================================
  const renderDevTab = () => {
    if (!guild || !mine || !perks) return null;

    const subRow = U('div', {
      class: 'fd-subrow',
      children: [
        U('div', {
          class: 'gd-sort fd-sub',
          role: 'group',
          'aria-label': t('Phát triển', 'Grow', 'Bangun'),
          children: [
            ['level', t('Cấp hội', 'Level', 'Level'), 'crown'],
            ['fund', t('Quỹ', 'Fund', 'Kas'), 'coin'],
            ['skills', t('Kỹ năng', 'Perks', 'Skill'), 'up'],
          ].map(([k, lbl, ico]) =>
            U('button', {
              key: k,
              type: 'button',
              'aria-pressed': devSub === k ? 'true' : 'false',
              onClick: () => {
                H.play('tap');
                setDevSub(k as DevSubTab);
                setSheetPerkId('');
              },
              children: [pxImg(U, ico, 1), lbl],
            })
          ),
        }),
        U('button', {
          type: 'button',
          class: 'fd-help',
          'aria-label': t('Hướng dẫn Quỹ & Kỹ năng Hội', 'Guild Fund & Perks Guide', 'Panduan Kas & Skill Grup'),
          title: t('Hướng dẫn Quỹ & Kỹ năng Hội', 'Guild Fund & Perks Guide', 'Panduan Kas & Skill Grup'),
          onClick: () => {
            H.play('tap');
            setIntroPage(0);
            setShowIntroModal(true);
          },
          children: '?',
        }),
      ],
    });

    const fundFoot = U('div', {
      class: 'gd-foot-row',
      children: U('div', {
        children: [
          U('b', { children: [pxTicket(U, 1), ` ${t('Quỹ Hội', 'Guild Fund', 'Kas Grup')}: `, U('span', { children: h(perks.fund) })] }),
          U('small', {
            children: t(
              `Bạn có ${h(myFruitCount)} Vé Fruit · góp tuần này ${h(mine.weekFund || 0)}/${h(GUILD_WEEKLY_FUND_CAP)}`,
              `You have ${h(myFruitCount)} Tickets · weekly cap ${h(mine.weekFund || 0)}/${h(GUILD_WEEKLY_FUND_CAP)}`,
              `Kamu punya ${h(myFruitCount)} Tiket · batas minggu ${h(mine.weekFund || 0)}/${h(GUILD_WEEKLY_FUND_CAP)}`
            ),
          }),
        ],
      }),
    });

    // --- SUB-TAB 3A: CẤP HỘI (1:1 i1) ---
    if (devSub === 'level') {
      const capLeft = Math.max(0, GUILD_WEEKLY_DONATE_CAP - (mine.weekDonated || 0));
      const cleanGive = Math.floor(Math.min(xpPick, myFruitCount, capLeft) / 10) * 10;
      const expGainEst = Math.floor(cleanGive / GUILD_COUPON_PER_EXP);
      const ptsGainEst = Math.floor(cleanGive / GUILD_COUPON_PER_PTS);
      const armed = confirmKey === 'donate';

      const body = [
        subRow,
        U('section', {
          class: 'gd-card gd-donate',
          children: [
            U('h3', {
              children: [
                pxTicket(U, 2),
                t('Donate Vé Fruit cho hội', 'Donate Fruit Tickets', 'Donasi Tiket Fruit'),
                U('small', {
                  children: t(
                    `${GUILD_COUPON_PER_EXP} Vé = 1 EXP · ${GUILD_COUPON_PER_PTS} Vé = 1 điểm tuần`,
                    `${GUILD_COUPON_PER_EXP} Tix = 1 EXP · ${GUILD_COUPON_PER_PTS} Tix = 1 pt`,
                    `${GUILD_COUPON_PER_EXP} Tiket = 1 EXP · ${GUILD_COUPON_PER_PTS} = 1 poin`
                  ),
                }),
              ],
            }),
            U('div', {
              class: 'gd-chips',
              children: [
                U('span', { class: 'gd-chip', children: [pxTicket(U, 1), t(`Bạn có: ${h(myFruitCount)} Vé`, `Owned: ${h(myFruitCount)}`, `Punya: ${h(myFruitCount)}`)] }),
                U('span', {
                  class: 'gd-chip warn',
                  children: t(
                    `Tuần này: ${h(mine.weekDonated || 0)} / ${h(GUILD_WEEKLY_DONATE_CAP)}`,
                    `This week: ${h(mine.weekDonated || 0)} / ${h(GUILD_WEEKLY_DONATE_CAP)}`,
                    `Minggu ini: ${h(mine.weekDonated || 0)} / ${h(GUILD_WEEKLY_DONATE_CAP)}`
                  ),
                }),
              ],
            }),
            U('div', {
              class: 'gd-presets',
              role: 'group',
              'aria-label': t('Số Vé Fruit', 'Fruit Tickets amount', 'Jumlah Tiket'),
              children: [50, 100, 200].map((v) =>
                U('button', {
                  key: v,
                  type: 'button',
                  class: 'gd-preset',
                  'aria-pressed': xpPick === v ? 'true' : 'false',
                  onClick: () => {
                    H.play('tap');
                    setXpPick(v);
                    setConfirmKey('');
                  },
                  children: [pxTicket(U, 1), String(v)],
                })
              ),
            }),
            U('button', {
              type: 'button',
              class: `btn ${armed ? 'btn-green' : 'btn-orange'} big gd-cost`,
              disabled: cleanGive < 10 || Boolean(busyKey),
              onClick: () => handleDonate('xp', cleanGive),
              children: [
                pxTicket(U, 1),
                busyKey === 'donate:xp'
                  ? t('Đang donate…', 'Donating…', 'Mengirim…')
                  : armed
                    ? t('Bấm lần nữa để donate', 'Tap again to donate', 'Tekan lagi utk donasi')
                    : t(
                        `Donate ${h(cleanGive)} Vé · +${h(expGainEst)} EXP · +${h(ptsGainEst)} điểm`,
                        `Donate ${h(cleanGive)} Tix · +${h(expGainEst)} EXP · +${h(ptsGainEst)} pts`,
                        `Donasi ${h(cleanGive)} Tiket · +${h(expGainEst)} EXP · +${h(ptsGainEst)} poin`
                      ),
              ],
            }),
            U('p', {
              children:
                capLeft < 10
                  ? t('Tuần này đã donate đủ hạn mức.', 'Weekly donation cap reached.', 'Batas donasi minggu ini tercapai.')
                  : myFruitCount < 10
                    ? t('Bạn chưa đủ 10 Vé Fruit.', 'Need at least 10 Fruit Tickets.', 'Minimal butuh 10 Tiket Fruit.')
                    : t(
                        `Vé Fruit giúp tăng EXP hội và cộng nhẹ điểm tuần (${GUILD_COUPON_PER_EXP} Vé = 1 EXP · ${GUILD_COUPON_PER_PTS} Vé = 1 điểm tuần).`,
                        `Grants Guild EXP and slight weekly points (${GUILD_COUPON_PER_EXP} Tix = 1 EXP · ${GUILD_COUPON_PER_PTS} Tix = 1 pt).`,
                        `Menambah EXP Grup & poin mingguan (${GUILD_COUPON_PER_EXP} Tiket = 1 EXP · ${GUILD_COUPON_PER_PTS} = 1 poin).`
                      ),
            }),
          ],
        }),
        nextLevelDef &&
          U('section', {
            class: 'gd-card info',
            children: [
              U('h3', {
                children: [
                  pxImg(U, 'crown', 2),
                  t(
                    `Lên cấp ${nextLevelDef.level}: còn ${h(Math.max(0, nextLevelDef.xpReq - (guild.xp || 0)))} EXP`,
                    `Next Lv.${nextLevelDef.level}: ${h(Math.max(0, nextLevelDef.xpReq - (guild.xp || 0)))} EXP left`,
                    `Ke Lv.${nextLevelDef.level}: kurang ${h(Math.max(0, nextLevelDef.xpReq - (guild.xp || 0)))} EXP`
                  ),
                ],
              }),
              U('div', {
                class: 'gd-ups',
                children: [
                  U('div', {
                    key: 'up-cust',
                    class: 'gd-up',
                    children: [
                      U('span', { children: [pxImg(U, 'people', 1), t('Khách thụ động', 'Passive guests', 'Tamu pasif')] }),
                      U('b', { children: `+${levelInfo.passiveBuff.customersPct}%` }),
                      U('i', { children: '→' }),
                      U('b', { class: 'to', children: `+${nextLevelDef.passiveBuff.customersPct}%` }),
                      U('em', {
                        children:
                          nextLevelDef.passiveBuff.customersPct > levelInfo.passiveBuff.customersPct
                            ? `▲ +${nextLevelDef.passiveBuff.customersPct - levelInfo.passiveBuff.customersPct}%`
                            : '=',
                      }),
                    ],
                  }),
                  U('div', {
                    key: 'up-pat',
                    class: 'gd-up',
                    children: [
                      U('span', { children: [pxImg(U, 'heart', 1), t('Kiên nhẫn thụ động', 'Passive patience', 'Sabar pasif')] }),
                      U('b', { children: `+${levelInfo.passiveBuff.patiencePct}%` }),
                      U('i', { children: '→' }),
                      U('b', { class: 'to', children: `+${nextLevelDef.passiveBuff.patiencePct}%` }),
                      U('em', {
                        children:
                          nextLevelDef.passiveBuff.patiencePct > levelInfo.passiveBuff.patiencePct
                            ? `▲ +${nextLevelDef.passiveBuff.patiencePct - levelInfo.passiveBuff.patiencePct}%`
                            : '=',
                      }),
                    ],
                  }),
                  (levelInfo.passiveBuff.tipPct > 0 || nextLevelDef.passiveBuff.tipPct > 0) &&
                    U('div', {
                      key: 'up-tip',
                      class: 'gd-up',
                      children: [
                        U('span', { children: [pxImg(U, 'money', 1), t('Tiền tip thụ động', 'Passive tip', 'Tip pasif')] }),
                        U('b', { children: `+${levelInfo.passiveBuff.tipPct}%` }),
                        U('i', { children: '→' }),
                        U('b', { class: 'to', children: `+${nextLevelDef.passiveBuff.tipPct}%` }),
                        U('em', {
                          children:
                            nextLevelDef.passiveBuff.tipPct > levelInfo.passiveBuff.tipPct
                              ? `▲ +${nextLevelDef.passiveBuff.tipPct - levelInfo.passiveBuff.tipPct}%`
                              : '=',
                        }),
                      ],
                    }),
                  U('div', {
                    key: 'up-slots',
                    class: 'gd-up',
                    children: [
                      U('span', { children: [pxImg(U, 'hammer', 1), t('Ô kỹ năng kích hoạt', 'Active perk slots', 'Slot skill aktif')] }),
                      U('b', { children: String(levelInfo.perkSlots) }),
                      U('i', { children: '→' }),
                      U('b', { class: 'to', children: String(nextLevelDef.perkSlots) }),
                      U('em', {
                        children:
                          nextLevelDef.perkSlots > levelInfo.perkSlots
                            ? `▲ +${nextLevelDef.perkSlots - levelInfo.perkSlots}`
                            : '=',
                      }),
                    ],
                  }),
                  nextLevelDef.workshops > levelInfo.workshops &&
                    U('div', {
                      key: 'up-ws',
                      class: 'gd-up',
                      children: [
                        U('span', { children: [pxImg(U, 'hammer', 1), t('Xưởng xây song song', 'Parallel workshops', 'Bengkel paralel')] }),
                        U('b', { children: String(levelInfo.workshops) }),
                        U('i', { children: '→' }),
                        U('b', { class: 'to', children: String(nextLevelDef.workshops) }),
                        U('em', { children: '▲ +1' }),
                      ],
                    }),
                ],
              }),
              U('p', {
                children: t(
                  `Mở thêm: ${getLevelTitle(nextLevelDef.level, nextLevelDef.title)} · ${nextLevelDef.unlockNote}. EXP hội tăng từ donate Vé Fruit và nhiệm vụ chung hàng tuần.`,
                  `Unlocks: ${getLevelTitle(nextLevelDef.level, nextLevelDef.title)}. Earn EXP via donations & weekly missions.`,
                  `Terbuka: ${getLevelTitle(nextLevelDef.level, nextLevelDef.title)}. EXP didapat dari donasi & misi mingguan.`
                ),
              }),
            ],
          }),
        ...GUILD_LEVELS.map((lv) => {
          const st =
            lv.level < levelInfo.level
              ? 'past'
              : lv.level === levelInfo.level
                ? 'cur'
                : lv.level === levelInfo.level + 1
                  ? 'next'
                  : 'lock';
          const isMile = MILESTONE_LEVELS.has(lv.level) || lv.level === GUILD_WORKSHOP_LV2;
          return U('div', {
            key: lv.level,
            class: `gd-lv ${st}${isMile ? ' mile' : ''}`,
            children: [
              U('span', {
                class: 'n',
                children: [
                  String(lv.level),
                  U('small', { children: st === 'past' ? '✓' : st === 'cur' ? t('hiện tại', 'current', 'kini') : h(lv.xpReq) }),
                ],
              }),
              U('div', {
                children: [
                  U('div', {
                    class: 'gd-chips',
                    children: [
                      U('span', {
                        class: 'gd-chip buff',
                        children: [pxImg(U, 'people', 1), `+${lv.passiveBuff.customersPct}${t('% khách', '% guests', '% tamu')}`],
                      }),
                      U('span', {
                        class: 'gd-chip buff',
                        children: [pxImg(U, 'heart', 1), `+${lv.passiveBuff.patiencePct}${t('% kiên nhẫn', '% patience', '% sabar')}`],
                      }),
                      lv.passiveBuff.tipPct > 0 &&
                        U('span', {
                          class: 'gd-chip buff',
                          children: [pxImg(U, 'money', 1), `+${lv.passiveBuff.tipPct}% tip`],
                        }),
                      U('span', {
                        class: 'gd-chip',
                        children: [pxImg(U, 'people', 1), t(`${lv.maxMembers} chỗ`, `${lv.maxMembers} slots`, `${lv.maxMembers} kursi`)],
                      }),
                      U('span', {
                        class: 'gd-chip',
                        children: [pxImg(U, 'hammer', 1), t(`${lv.perkSlots} ô kỹ năng`, `${lv.perkSlots} slots`, `${lv.perkSlots} slot`)],
                      }),
                      lv.workshops >= 2 &&
                        U('span', {
                          class: 'gd-chip buff',
                          children: t('2 xưởng xây', '2 workshops', '2 bengkel'),
                        }),
                      lv.level === 3 && U('span', { class: 'gd-chip', children: t('Khung tag Đồng', 'Bronze tag', 'Tag Perunggu') }),
                      lv.level === 6 && U('span', { class: 'gd-chip', children: t('Khung tag Bạc', 'Silver tag', 'Tag Perak') }),
                      lv.level === 8 && U('span', { class: 'gd-chip', children: t('Khung tag Vàng', 'Gold tag', 'Tag Emas') }),
                      lv.level === 10 && U('span', { class: 'gd-chip', children: t('Khung tag Kim cương', 'Diamond tag', 'Tag Berlian') }),
                    ],
                  }),
                  U('div', {
                    class: 'u',
                    children: [
                      (st === 'lock' || st === 'next') && '🔒 ',
                      isMile && U('b', { class: 'gd-mile', children: t('MỐC', 'KEY', 'UTAMA') }),
                      isMile && ' ',
                      getLevelTitle(lv.level, lv.title),
                    ],
                  }),
                ],
              }),
            ],
          });
        }),
      ];

      const levelFoot = U('div', {
        class: 'gd-foot-row',
        children: [
          U('div', {
            children: [
              U('b', { children: t('Cửa hàng xu hội', 'Guild Coin Shop', 'Toko Koin Grup') }),
              U('small', { children: t(`Bạn có ${h(mine.coins)} xu hội`, `Balance: ${h(mine.coins)} coins`, `Saldo: ${h(mine.coins)} koin`) }),
            ],
          }),
          U('button', {
            type: 'button',
            class: 'btn btn-yellow tiny',
            onClick: () => {
              H.play('tap');
              setSubView('shop');
            },
            children: [pxGuildCoin(U, 1), t('Mở cửa hàng', 'Open Shop', 'Buka Toko')],
          }),
        ],
      });

      return renderMemberShell('levels', body, levelFoot);
    }

    // --- SUB-TAB 3B: QUỸ HỘI (1:1 f1) ---
    if (devSub === 'fund') {
      const capLeft = Math.max(0, GUILD_WEEKLY_FUND_CAP - (mine.weekFund || 0));
      const rawPick =
        fundCustom !== ''
          ? Math.floor(Number(fundCustom) || 0)
          : fundPick === 'all'
            ? Math.floor(Math.min(myFruitCount, capLeft) / 10) * 10
            : fundPick;
      const errGive =
        rawPick < 10
          ? t('Nhập số Vé Fruit muốn góp (bội số của 10).', 'Enter Ticket amount (multiple of 10).', 'Isi jumlah Tiket (kelipatan 10).')
          : rawPick % 10 !== 0
            ? t('Số Vé Fruit phải là bội số của 10.', 'Must be a multiple of 10.', 'Harus kelipatan 10.')
            : rawPick > myFruitCount
              ? t(`Bạn chỉ có ${h(myFruitCount)} Vé Fruit.`, `You only have ${h(myFruitCount)} Tickets.`, `Kamu hanya punya ${h(myFruitCount)} Tiket.`)
              : rawPick > capLeft
                ? t(`Tuần này chỉ còn góp được ${h(capLeft)} Vé Fruit.`, `Weekly limit left: ${h(capLeft)} Tickets.`, `Sisa batas minggu ini: ${h(capLeft)} Tiket.`)
                : '';
      const armed = confirmKey === 'fdgive';

      const donorsBase = (donorsList.length ? donorsList : members).slice().sort((a, b) => (b.totalFund || 0) - (a.totalFund || 0));
      const donorsShown = fundShowAllDonors ? donorsBase : donorsBase.slice(0, 5);
      const topDonorVal = Math.max(1, ...donorsShown.map((m) => Number(m.totalFund) || 0));

      const myTotalFund = Number(mine.totalFund) || 0;
      const curTitleEntry = DONOR_TITLES.filter(([need]) => myTotalFund >= need).slice(-1)[0] || null;
      const nextTitleEntry = DONOR_TITLES.find(([need]) => myTotalFund < need) || null;
      const curTitleName = curTitleEntry ? t(curTitleEntry[1][0], curTitleEntry[1][1], curTitleEntry[1][2]) : '';
      const nextTitleName = nextTitleEntry ? t(nextTitleEntry[1][0], nextTitleEntry[1][1], nextTitleEntry[1][2]) : '';

      const body = [
        subRow,
        U('section', {
          class: 'fd-bal',
          children: [
            U('span', { class: 'stack', children: pxTicket(U, 5) }),
            U('div', {
              children: [
                U('small', { children: t('Quỹ chung của hội', 'Shared Guild Fund', 'Kas Bersama Grup') }),
                U('b', { class: 'big', children: h(perks.fund) }),
              ],
            }),
            U('div', {
              class: 'sub',
              children: [
                U('span', {
                  class: 'gd-chip',
                  children: t(
                    `Tổng đã góp ${h(perks.fundTotal ?? perks.fund)}`,
                    `Total donated ${h(perks.fundTotal ?? perks.fund)}`,
                    `Total setoran ${h(perks.fundTotal ?? perks.fund)}`
                  ),
                }),
                U('span', { class: 'gd-chip', children: t(`Bạn đã góp ${h(myTotalFund)}`, `Contributed: ${h(myTotalFund)}`, `Sumbanganmu: ${h(myTotalFund)}`) }),
                U('span', {
                  class: 'gd-chip buff',
                  children: t(
                    'Quỹ chỉ chi cho kỹ năng, không ai rút được',
                    'For perks & Golden Hour only (non-withdrawable)',
                    'Hanya utk skill & Jam Emas (tak bisa ditarik)'
                  ),
                }),
              ],
            }),
          ],
        }),
        U('section', {
          class: 'gd-card fd-give',
          children: [
            U('h3', {
              children: [
                pxTicket(U, 2),
                t('Góp quỹ', 'Contribute to Fund', 'Setor Kas Grup'),
                U('small', {
                  children: t(
                    `hạn mức riêng ${h(GUILD_WEEKLY_FUND_CAP)}/tuần`,
                    `limit ${h(GUILD_WEEKLY_FUND_CAP)}/wk`,
                    `batas ${h(GUILD_WEEKLY_FUND_CAP)}/mg`
                  ),
                }),
              ],
            }),
            U('div', {
              class: 'gd-presets',
              role: 'group',
              'aria-label': t('Số Vé Fruit góp', 'Deposit amount', 'Jumlah setoran'),
              children: [
                ...[500, 1000, 5000].map((v) =>
                  U('button', {
                    key: v,
                    type: 'button',
                    class: 'gd-preset',
                    'aria-pressed': fundCustom === '' && fundPick === v ? 'true' : 'false',
                    onClick: () => {
                      H.play('tap');
                      setFundCustom('');
                      setFundPick(v);
                      setConfirmKey('');
                    },
                    children: [pxTicket(U, 1), h(v)],
                  })
                ),
                U('button', {
                  key: 'all',
                  type: 'button',
                  class: 'gd-preset',
                  'aria-pressed': fundCustom === '' && fundPick === 'all' ? 'true' : 'false',
                  onClick: () => {
                    H.play('tap');
                    setFundCustom('');
                    setFundPick('all');
                    setConfirmKey('');
                  },
                  children: t('Tất cả', 'Max', 'Maks'),
                }),
              ],
            }),
            U('div', {
              class: `fd-amount${errGive && fundCustom !== '' ? ' bad' : ''}`,
              children: [
                U('input', {
                  inputMode: 'numeric',
                  pattern: '[0-9]*',
                  value: fundCustom,
                  maxLength: 5,
                  placeholder: t('Hoặc nhập số khác', 'Or enter custom amount', 'Atau isi jumlah lain'),
                  'aria-label': t('Số Vé Fruit muốn góp', 'Tickets to contribute', 'Jumlah Tiket disetor'),
                  onInput: (e: any) => {
                    setFundCustom(String(e.target.value || '').replace(/[^0-9]/g, ''));
                    setConfirmKey('');
                  },
                }),
                U('span', {
                  class: 'cap',
                  children: t(`còn ${h(capLeft)} tuần này`, `${h(capLeft)} left/wk`, `sisa ${h(capLeft)}/mg`),
                }),
              ],
            }),
            U('div', {
              class: 'fd-cap',
              children: [
                U('div', {
                  class: 'row',
                  children: [
                    U('span', { children: t('Hạn mức tuần', 'Weekly limit', 'Batas mingguan') }),
                    U('span', { children: `${h(mine.weekFund || 0)} / ${h(GUILD_WEEKLY_FUND_CAP)}` }),
                  ],
                }),
                renderBar(U, mine.weekFund || 0, GUILD_WEEKLY_FUND_CAP, 'green'),
              ],
            }),
            errGive && U('p', { class: 'fd-err', role: 'alert', children: errGive }),
            U('button', {
              type: 'button',
              class: `btn ${armed ? 'btn-green' : 'btn-orange'} big gd-cost`,
              disabled: Boolean(errGive) || Boolean(busyKey),
              onClick: () => handleDonate('fund', rawPick),
              children: [
                pxTicket(U, 1),
                busyKey === 'donate:fund'
                  ? t('Đang góp…', 'Sending…', 'Mengirim…')
                  : armed
                    ? t(`Bấm lần nữa để góp ${h(rawPick)}`, `Tap again to give ${h(rawPick)}`, `Tekan lagi utk setor ${h(rawPick)}`)
                    : t(`Góp ${h(rawPick)} Vé Fruit vào quỹ`, `Give ${h(rawPick)} Tickets to Fund`, `Setor ${h(rawPick)} Tiket ke Kas`),
              ],
            }),
            U('p', {
              class: 'fd-warn',
              children: [
                pxImg(U, 'warn', 1),
                U('span', {
                  children: [
                    t('Vé Fruit đã góp ', 'Contributed Tickets are ', 'Tiket yang disetor '),
                    U('b', { children: t('không hoàn lại', 'non-refundable', 'tidak bisa kembali') }),
                    t(
                      ', kể cả khi bạn rời hội. Góp quỹ không cộng EXP hội hay điểm tuần (công bằng cho mọi hội).',
                      ', even if you leave. Fund deposits grant 0 EXP & 0 weekly pts (fair anti-P2W).',
                      ', walau kamu keluar. Setor kas tidak menambah EXP/poin mingguan (adil untuk semua).'
                    ),
                  ],
                }),
              ],
            }),
          ],
        }),
        U('section', {
          class: 'gd-card',
          children: [
            U('h3', {
              children: [
                pxImg(U, 'trophy', 2),
                t('Người góp nhiều nhất', 'Top Contributors', 'Donatur Terbanyak'),
                U('small', {
                  children: fundShowAllDonors
                    ? t('tất cả người góp', 'all donors', 'semua donatur')
                    : t('mọi thời gian', 'all-time', 'sepanjang masa'),
                }),
              ],
            }),
            U('div', {
              class: 'fd-list',
              children: [
                donorsShown.length === 0
                  ? U('p', { class: 'gd-note', children: t('Chưa ai góp quỹ. Hãy là người đầu tiên!', 'No contributions yet. Be the first!', 'Belum ada setoran. Jadilah yang pertama!') })
                  : donorsShown.map((m, idx) => {
                      const isMe = m.uid === uid;
                      const tot = Number(m.totalFund) || 0;
                      const isGone = Boolean(m.gone);
                      return U('div', {
                        key: m.uid,
                        class: `fd-don${isMe ? ' me' : ''}${tot ? '' : ' zero'}`,
                        children: [
                          U('span', { class: 'rk', children: tot ? String(idx + 1) : '–' }),
                          renderAvatar(U, m.shop),
                          U('div', {
                            class: 'nm',
                            children: [
                              U('b', {
                                children: [
                                  `${m.shop}${isMe ? t(' (bạn)', ' (you)', ' (kamu)') : ''}`,
                                  isGone && U('small', { children: t(' · đã rời hội', ' · left guild', ' · sudah keluar') }),
                                ],
                              }),
                              U('div', {
                                class: `gd-progress-mini${idx === 0 && tot ? ' ok' : ''}`,
                                children: U('span', { style: { width: `${Math.min(100, (tot / topDonorVal) * 100).toFixed(1)}%` } }),
                              }),
                            ],
                          }),
                          U('span', { class: 'v', children: [pxTicket(U, 1), h(tot)] }),
                        ],
                      });
                    }),
                donorsBase.length > 5 &&
                  U('button', {
                    type: 'button',
                    class: 'gd-morelist',
                    'aria-expanded': fundShowAllDonors ? 'true' : 'false',
                    onClick: () => {
                      H.play('tap');
                      setFundShowAllDonors(!fundShowAllDonors);
                    },
                    children: fundShowAllDonors
                      ? t('Thu gọn', 'Show less', 'Tutup')
                      : t(`Xem tất cả ${donorsBase.length} người ▾`, `View all ${donorsBase.length} donors ▾`, `Lihat semua ${donorsBase.length} orang ▾`),
                  }),
              ],
            }),
          ],
        }),
        U('section', {
          class: 'gd-card',
          children: [
            U('h3', {
              children: [
                pxImg(U, 'crown', 2),
                t('Danh hiệu người góp', 'Contributor Title', 'Gelar Donatur'),
                U('small', { children: t(`bạn đã góp ${h(myTotalFund)}`, `given ${h(myTotalFund)}`, `disetor ${h(myTotalFund)}`) }),
              ],
            }),
            U('div', {
              class: 'fd-title',
              children: [
                U('span', { class: 'medal', children: pxImg(U, 'trophy', 2) }),
                U('div', {
                  children: [
                    U('b', {
                      style: { fontSize: '13.5px' },
                      children: curTitleName || t('Chưa có danh hiệu', 'No title yet', 'Belum ada gelar'),
                    }),
                    nextTitleEntry
                      ? [
                          U('div', {
                            class: 'gd-progress-mini',
                            style: { width: '100%', margin: '5px 0 3px' },
                            children: U('span', {
                              style: { width: `${Math.min(100, (myTotalFund / nextTitleEntry[0]) * 100).toFixed(1)}%` },
                            }),
                          }),
                          U('small', {
                            style: { color: '#7a6a5a', fontSize: '11px' },
                            children: t(
                              `Còn ${h(nextTitleEntry[0] - myTotalFund)} Vé Fruit để nhận “${nextTitleName}”`,
                              `${h(nextTitleEntry[0] - myTotalFund)} more Tickets for “${nextTitleName}”`,
                              `Kurang ${h(nextTitleEntry[0] - myTotalFund)} Tiket utk “${nextTitleName}”`
                            ),
                          }),
                        ]
                      : U('small', {
                          style: { color: '#2e7d32', fontSize: '11px' },
                          children: t('Đã đạt danh hiệu cao nhất', 'Highest title reached', 'Gelar tertinggi tercapai'),
                        }),
                  ],
                }),
              ],
            }),
          ],
        }),
        U('section', {
          class: 'gd-card',
          children: [
            U('h3', {
              children: [pxImg(U, 'receipt', 2), t('Sổ quỹ', 'Fund Ledger', 'Buku Kas'), U('small', { children: t('minh bạch cho cả hội', 'shared log', 'catatan transparan') })],
            }),
            perks.ledger && perks.ledger.length > 0
              ? U('ul', {
                  class: 'fd-log',
                  children: [...perks.ledger]
                    .sort((a, b) => (Number(b?.at) || 0) - (Number(a?.at) || 0))
                    .slice(0, 20)
                    .map((item, idx) => {
                      const isOut = item.type === 'out';
                    return U('li', {
                      key: `${item.at}-${idx}`,
                      class: isOut ? 'out' : 'in',
                      children: [
                        U('span', { class: 'ico', children: isOut ? '−' : '+' }),
                        U('div', {
                          children: [
                            `${item.who || t('Thành viên', 'Member', 'Anggota')}: ${localizeLedgerNote(item.note, isOut, lang)}`,
                            U('time', { children: fmtClockDateVn(item.at, lang) }),
                          ],
                        }),
                        U('span', {
                          class: 'amt',
                          children: `${isOut ? '−' : '+'}${h(item.amount)}`,
                        }),
                      ],
                    });
                  }),
                })
              : U('p', { class: 'gd-note', children: t('Chưa có giao dịch nào.', 'No transactions yet.', 'Belum ada transaksi.') }),
          ],
        }),
      ];

      return renderMemberShell('levels', body, fundFoot);
    }

    // --- SUB-TAB 3C: KỸ NĂNG (12 kỹ năng · 4 nhóm · Hạng I/II/III · 10 bậc · 2 xưởng · 72h slot cd · 10 bậc Giờ Vàng) ---
    const owned = perks.owned || {};
    const activeSlots = GUILD_PERKS.filter((p) => !p.cmd && !p.soon && owned[p.id]?.on && (owned[p.id]?.tier || 0) > 0).length;
    const maxSlots = levelInfo.perkSlots || 2;
    const maxWorkshops = getGuildWorkshops(levelInfo.level);
    const rawJobs = Array.isArray(perks.jobs) && perks.jobs.length > 0 ? perks.jobs : perks.job ? [perks.job] : [];
    const activeJobs = rawJobs.filter((j) => j && Number(j.endsAt) > tickNow);
    const workshopsFull = activeJobs.length >= maxWorkshops;

    const renderJobBar = () => {
      if (activeJobs.length === 0) {
        return U('div', {
          class: 'sk-idle2',
          children: [
            pxImg(U, 'hammer', 1),
            ' ',
            t(
              `Xưởng đang rảnh (0/${maxWorkshops}). Chạm một kỹ năng để khởi công.`,
              `Workshop idle (0/${maxWorkshops}). Tap any perk to inspect or upgrade.`,
              `Bengkel siap (0/${maxWorkshops}). Ketuk skill untuk lihat atau upgrade.`
            ),
          ],
        });
      }
      return activeJobs.map((job, idx) => {
        const def = GUILD_PERKS.find((p) => p.id === job.perk);
        const totalMs = Math.max(1000, job.endsAt - job.startedAt);
        const elapsed = Math.max(0, tickNow - job.startedAt);
        const ico = PERK_I18N[job.perk as GuildPerkId]?.ico || 'hammer';
        const perkLabel = def ? getPerkName(def.id, def.name, lang) : job.perk;
        const jobIdKey = job.id || String(idx);
        const cancelMeta = computePerkCancelRefund(job.cost, job.startedAt, tickNow);
        const cancelConfirm = confirmKey === `jc:${jobIdKey}`;

        return U('section', {
          key: `job-${jobIdKey}`,
          class: 'sk-job2',
          'aria-label': t('Công trình đang xây', 'Active upgrade', 'Upgrade berjalan'),
          children: [
            U('div', {
              class: 'r1',
              children: [
                U('span', { class: 'sk-ico sm', children: pxImg(U, ico, 2) }),
                U('div', {
                  class: 'mid',
                  children: [
                    U('b', {
                      children: t(
                        `Đang xây ${perkLabel} · bậc ${job.targetTier}`,
                        `Building ${perkLabel} · Tier ${job.targetTier}`,
                        `Upgrade ${perkLabel} · Lv.${job.targetTier}`
                      ),
                    }),
                    renderBar(U, elapsed, totalMs),
                  ],
                }),
                U('span', {
                  class: 'tm',
                  children: U('b', { children: fmtCountdownHMS(job.endsAt - tickNow, lang) }),
                }),
              ],
            }),
            U('div', {
              class: 'r2',
              children: [
                U('small', {
                  children: t(
                    `Tổng ${fmtMins(totalMs / 60000, lang)} · ${cancelMeta.isFreeWindow ? `hoàn 100% trong ${GUILD_CANCEL_FREE_MIN}p đầu` : `hoàn ${cancelMeta.refundPct}% quỹ`}`,
                    `Total ${fmtMins(totalMs / 60000, lang)} · ${cancelMeta.isFreeWindow ? `100% refund first ${GUILD_CANCEL_FREE_MIN}m` : `${cancelMeta.refundPct}% refund`}`,
                    `Total ${fmtMins(totalMs / 60000, lang)} · ${cancelMeta.isFreeWindow ? `kembali 100% dlm ${GUILD_CANCEL_FREE_MIN}m` : `kembali ${cancelMeta.refundPct}%`}`
                  ),
                }),
                U('span', {
                  children:
                    isStaff &&
                    U('button', {
                      type: 'button',
                      class: `btn ${cancelConfirm ? 'btn-red' : 'btn-gray'} tiny`,
                      disabled: Boolean(busyKey),
                      onClick: () => handlePerkCancel(job.id),
                      children: cancelConfirm
                        ? t('Bấm lần nữa để hủy', 'Tap again to cancel', 'Tekan lagi utk batal')
                        : t(
                            `Hủy · hoàn ${cancelMeta.refundPct}% (${h(cancelMeta.refund)})`,
                            `Cancel · ${cancelMeta.refundPct}% (${h(cancelMeta.refund)})`,
                            `Batal · ${cancelMeta.refundPct}% (${h(cancelMeta.refund)})`
                          ),
                    }),
                }),
              ],
            }),
          ],
        });
      });
    };

    const renderPerkTile = (def: (typeof GUILD_PERKS)[number]) => {
      const st = owned[def.id] || { tier: 0, on: false };
      const tier = Math.max(0, Math.min(def.maxTier, Number(st.tier) || 0));
      const isMax = tier >= def.maxTier;
      const isSoon = Boolean(def.soon);
      const isBuilding = !isSoon && activeJobs.some((j) => j.perk === def.id);
      const nextReqLv = isMax ? 1 : getGuildPerkLevelReq(def.id, tier);
      const nextCost = isMax ? 0 : getGuildPerkCost(def.id, tier);
      const lockedByLv = !isSoon && !isMax && tier === 0 && levelInfo.level < nextReqLv;
      const canUp = !isSoon && isStaff && !isMax && !isBuilding && !workshopsFull && levelInfo.level >= nextReqLv && perks.fund >= nextCost;
      const slotCdMs = !isSoon && tier > 0 && !st.on ? getSlotCooldownRemainMs(st.slotAt, tickNow) : 0;
      const meta = PERK_I18N[def.id];
      const sign = meta.sign || '+';
      const unitStr = t(meta.unit[0], meta.unit[1], meta.unit[2]);
      const pName = t(meta.name[0], meta.name[1], meta.name[2]);

      const badge = isSoon
        ? U('span', { class: 'sk-bd lock', children: t('Sắp ra mắt', 'Coming soon', 'Segera hadir') })
        : isMax
          ? U('span', { class: 'sk-bd max', children: 'MAX' })
          : isBuilding
            ? U('span', { class: 'sk-bd build', children: [pxImg(U, 'clock', 1), t('Đang xây', 'Building', 'Proses')] })
            : lockedByLv
              ? U('span', { class: 'sk-bd lock', children: [pxImg(U, 'lock', 1), t(`Cấp ${nextReqLv}`, `Lv.${nextReqLv}`, `Lv.${nextReqLv}`)] })
              : tier === 0
                ? U('span', { class: 'sk-bd', children: t('Chưa mở', 'Locked', 'Terkunci') })
                : st.on
                  ? U('span', { class: 'sk-bd on', children: t('Bật', 'On', 'Aktif') })
                  : slotCdMs > 0
                    ? U('span', { class: 'sk-bd off', children: [pxImg(U, 'clock', 1), fmtCountdownText(slotCdMs, lang)] })
                    : U('span', { class: 'sk-bd off', children: t('Tắt', 'Off', 'Mati') });

      const votes = Number(perks.voteCounts?.[def.id] || 0);
      const voteTag = !isSoon && !isMax && votes > 0 ? t(` · ${votes} phiếu`, ` · ${votes} votes`, ` · ${votes} suara`) : '';
      return U('button', {
        key: def.id,
        type: 'button',
        class: `sk-tile${!isSoon && st.on && tier > 0 ? ' on' : ''}${!isSoon && isMax ? ' max' : ''}${lockedByLv || isSoon ? ' locked' : ''}${isSoon ? ' soon' : ''}${isBuilding ? ' busy' : ''}${sheetPerkId === def.id ? ' sel' : ''}`,
        onClick: () => {
          H.play('tap');
          setSheetPerkId(def.id);
        },
        children: [
          U('span', {
            class: 'sk-t1',
            children: [
              U('span', {
                class: 'sk-ico sm',
                children: [pxImg(U, meta.ico, 2), U('span', { class: `cls ${meta.cls}`, children: meta.cls })],
              }),
              badge,
            ],
          }),
          U('b', { class: 'sk-tn', children: pName }),
          renderPerkDots(U, isSoon ? 0 : tier, def.maxTier, isBuilding),
          U('span', {
            class: `sk-tf${!isSoon && tier ? '' : ' none'}`,
            children: isSoon
              ? t('Sắp ra mắt', 'Coming soon', 'Segera hadir')
              : `${
                  tier > 0
                    ? `${sign}${def.values[tier - 1]}${unitStr}`
                    : t(`Chưa mở · bậc 1: ${sign}${def.values[0]}${unitStr}`, `Locked · Lv.1: ${sign}${def.values[0]}${unitStr}`, `Terkunci · Lv.1: ${sign}${def.values[0]}${unitStr}`)
                }${voteTag}`,
          }),
          canUp && U('i', { class: 'sk-up', title: t('Có thể nâng cấp', 'Ready to upgrade', 'Siap upgrade'), children: '↑' }),
        ],
      });
    };

    const goldDef = GUILD_PERKS.find((p) => p.id === 'gold')!;
    const goldTier = Math.max(0, Math.min(goldDef.maxTier, Math.floor(Number(owned.gold?.tier) || 0)));
    const goldSpec = getGuildGoldTierSpec(Math.max(1, goldTier));
    const goldMax = goldTier >= goldDef.maxTier;
    const isBuildingGold = activeJobs.some((j) => j.perk === 'gold');
    const goldState = perks.gold;
    const goldActive = activeBuffs.goldHourActive;
    const goldScheduled = Boolean(goldTier > 0 && goldState && goldState.startAt > tickNow);
    const goldNextAt =
      Number(perks.goldNextAt) ||
      (goldState?.endAt ? Number(goldState.endAt) + goldSpec.cdHours * 3600 * 1000 : 0);
    const goldCdRemainMs = goldTier > 0 && !goldActive && !goldScheduled && goldNextAt > tickNow ? Math.max(0, goldNextAt - tickNow) : 0;
    const goldNextReqLv = goldMax ? 1 : getGuildPerkLevelReq(goldDef.id, goldTier);
    const goldNextCost = goldMax ? 0 : getGuildPerkCost(goldDef.id, goldTier);
    const goldLockedByLv = goldTier === 0 && levelInfo.level < goldNextReqLv;
    const canUpGold = isStaff && !goldMax && !isBuildingGold && !workshopsFull && levelInfo.level >= goldNextReqLv && perks.fund >= goldNextCost;
    const goldVotes = Number(perks.voteCounts?.gold) || 0;
    const goldVoteTag = goldVotes > 0 ? ` · ${goldVotes} ${t('phiếu', 'votes', 'suara')}` : '';

    const renderGoldTile = () =>
      U('button', {
        key: 'gold',
        type: 'button',
        class: `sk-tile${goldActive ? ' on' : ''}${goldMax ? ' max' : ''}${goldLockedByLv ? ' locked' : ''}${isBuildingGold ? ' busy' : ''}${sheetPerkId === 'gold' ? ' sel' : ''}`,
        onClick: () => {
          H.play('tap');
          setSheetPerkId('gold');
        },
        children: [
          U('span', {
            class: 'sk-t1',
            children: [
              U('span', {
                class: 'sk-ico sm',
                children: [pxImg(U, 'gold_clock', 2), U('span', { class: 'cls II', children: 'II' })],
              }),
              isBuildingGold
                ? U('span', { class: 'sk-bd build', children: [pxImg(U, 'clock', 1), t('Đang xây', 'Building', 'Proses')] })
                : goldTier === 0
                  ? goldLockedByLv
                    ? U('span', { class: 'sk-bd off', children: [pxImg(U, 'lock', 1), t(`Cấp ${goldNextReqLv}`, `Lv.${goldNextReqLv}`, `Lv.${goldNextReqLv}`)] })
                    : U('span', { class: 'sk-bd off', children: t('Chưa mở', 'Locked', 'Terkunci') })
                  : goldActive
                    ? U('span', { class: 'sk-bd on', children: t('Đang bật', 'Active', 'Aktif') })
                    : goldScheduled
                      ? U('span', { class: 'sk-bd build', children: t('Đã hẹn', 'Booked', 'Dijadwal') })
                      : goldCdRemainMs > 0
                        ? U('span', { class: 'sk-bd off', children: t('Hồi chiêu', 'Cooldown', 'Jeda') })
                        : U('span', { class: 'sk-bd on', children: t('Sẵn sàng', 'Ready', 'Siap') }),
            ],
          }),
          U('b', { class: 'sk-tn', children: t('Giờ Vàng Hội', 'Golden Hour', 'Jam Emas') }),
          renderPerkDots(U, goldTier, goldDef.maxTier, isBuildingGold),
          U('span', {
            class: `sk-tf${goldTier > 0 ? '' : ' none'}`,
            children:
              goldTier === 0
                ? `${t(
                    `Chưa mở · bậc 1: +${goldSpec.customersPct}% khách, +${goldSpec.tipPct}% tip`,
                    `Locked · Lv.1: +${goldSpec.customersPct}% guests, +${goldSpec.tipPct}% tip`,
                    `Terkunci · Lv.1: +${goldSpec.customersPct}% tamu, +${goldSpec.tipPct}% tip`
                  )}${goldVoteTag}`
                : goldActive
                  ? t(`Còn ${fmtCountdownHMS(activeBuffs.goldHourEndsAt - tickNow, lang)}`, `${fmtCountdownHMS(activeBuffs.goldHourEndsAt - tickNow, lang)} left`, `Sisa ${fmtCountdownHMS(activeBuffs.goldHourEndsAt - tickNow, lang)}`)
                  : goldScheduled && goldState
                    ? t(`Lúc ${fmtClockVn(goldState.startAt)}`, `At ${fmtClockVn(goldState.startAt)}`, `Jam ${fmtClockVn(goldState.startAt)}`)
                    : goldCdRemainMs > 0
                      ? t(`Chờ ${fmtCountdownHMS(goldCdRemainMs, lang)}`, `Wait ${fmtCountdownHMS(goldCdRemainMs, lang)}`, `Tunggu ${fmtCountdownHMS(goldCdRemainMs, lang)}`)
                      : `${t(
                          `+${goldSpec.customersPct}% khách · +${goldSpec.tipPct}% tip (B${goldTier})`,
                          `+${goldSpec.customersPct}% guests · +${goldSpec.tipPct}% tip (T${goldTier})`,
                          `+${goldSpec.customersPct}% tamu · +${goldSpec.tipPct}% tip (L${goldTier})`
                        )}${goldVoteTag}`,
          }),
          canUpGold && U('i', { class: 'sk-up', title: t('Có thể nâng bậc', 'Ready to upgrade', 'Siap upgrade'), children: '↑' }),
        ],
      });

    // Bottom Sheet Drawer kỹ năng & Giờ Vàng
    const renderSkillSheet = () => {
      if (!sheetPerkId) return null;

      if (sheetPerkId === 'gold') {
        const canAfford = perks.fund >= goldSpec.cost;
        const eveningSlots = getGuildGoldSlots(tickNow, goldNextAt);
        const allOpts: Array<{ value: number; label: string }> = eveningSlots.map((sl) => ({
          value: sl.startAt,
          label: lang === 'en' ? sl.labelEn : lang === 'id' ? sl.labelId : sl.labelVi,
        }));
        const activePick = allOpts.some((o) => o.value === goldOptDelay)
          ? goldOptDelay
          : allOpts[0]?.value ?? 0;
        const selLabel = allOpts.find((o) => o.value === activePick)?.label || '';
        const closeLbl = t('Đóng chi tiết', 'Close details', 'Tutup detail');
        const goldCancelRefund = Math.max(0, Number(goldState?.cost) || goldSpec.cost);
        const nextSpec = goldMax ? null : getGuildGoldTierSpec(goldTier + 1);
        const goldNextMins = goldMax ? 0 : getGuildPerkBuildMins(goldDef.id, goldTier);
        const goldUpWhy = isBuildingGold
          ? t('Giờ Vàng đang được nâng bậc trong xưởng.', 'Golden Hour is upgrading.', 'Jam Emas sedang di-upgrade.')
          : workshopsFull
            ? t(`Tất cả xưởng đang bận (${activeJobs.length}/${maxWorkshops}).`, `All workshops busy (${activeJobs.length}/${maxWorkshops}).`, `Semua bengkel sibuk (${activeJobs.length}/${maxWorkshops}).`)
            : levelInfo.level < goldNextReqLv
              ? t(`Cần hội cấp ${goldNextReqLv} (hiện cấp ${levelInfo.level}).`, `Requires Guild Lv.${goldNextReqLv} (now Lv.${levelInfo.level}).`, `Butuh Grup Lv.${goldNextReqLv} (kini Lv.${levelInfo.level}).`)
              : perks.fund < goldNextCost
                ? t(`Quỹ còn thiếu ${h(goldNextCost - perks.fund)} Vé Fruit.`, `Fund short by ${h(goldNextCost - perks.fund)} Tickets.`, `Kas kurang ${h(goldNextCost - perks.fund)} Tiket.`)
                : '';
        const goldUpArmed = confirmKey === 'up:gold';
        const activeGoldSpec = getGuildGoldTierSpec(Math.max(1, goldState?.tier || goldTier));
        const goldJob = activeJobs.find((j) => j.perk === 'gold');
        const myVotedGold = perks.myVote === 'gold';

        return [
          U('button', {
            key: 'scrim',
            type: 'button',
            class: 'sk-scrim',
            'aria-label': closeLbl,
            tabIndex: -1,
            onClick: () => setSheetPerkId(''),
          }),
          U('section', {
            key: 'sheet',
            class: 'sk-sheet',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': t('Giờ Vàng Hội', 'Golden Hour', 'Jam Emas'),
            children: [
              U('div', {
                class: 'sk-sh-head',
                children: [
                  U('span', {
                    class: 'sk-ico',
                    children: [pxImg(U, 'gold_clock', 3), U('span', { class: 'cls II', children: 'II' })],
                  }),
                  U('div', {
                    class: 'sk-sh-t',
                    children: [
                      U('b', {
                        children:
                          goldTier > 0
                            ? t(`Giờ Vàng Hội · Bậc ${goldTier}`, `Golden Hour · Tier ${goldTier}`, `Jam Emas · Lv.${goldTier}`)
                            : t('Giờ Vàng Hội', 'Golden Hour', 'Jam Emas'),
                      }),
                      renderPerkDots(U, goldTier, goldDef.maxTier, isBuildingGold),
                      U('small', {
                        children:
                          goldTier > 0
                            ? t(`Hạng II · Lệnh Hội · hồi chiêu ${goldSpec.cdHours} giờ`, `Class II · Guild Command · ${goldSpec.cdHours}h CD`, `Kelas II · Perintah Grup · jeda ${goldSpec.cdHours}j`)
                            : t(`Hạng II · Lệnh Hội · mở từ hội cấp ${goldNextReqLv}`, `Class II · Guild Command · unlocks at Lv.${goldNextReqLv}`, `Kelas II · Perintah Grup · buka di Lv.${goldNextReqLv}`),
                      }),
                    ],
                  }),
                  U('button', {
                    type: 'button',
                    class: 'pp-x',
                    'aria-label': closeLbl,
                    onClick: () => setSheetPerkId(''),
                    children: pxImg(U, 'close', 2),
                  }),
                ],
              }),
              U('p', {
                class: 'sk-sh-desc',
                children: t(
                  'Chủ hội hoặc Phó hội hẹn một khung 60 phút (20:00 hoặc 21:00, hẹn trước 2–48 giờ để mọi người kịp biết). Ai mở tiệm đúng giờ được khách đông và tip cao ở cả 2 tiệm.',
                  'Leader or Vice books a 60-minute window (20:00 or 21:00 VN, 2–48h ahead). Active members get extra guests & tips at both shops.',
                  'Ketua/Wakil atur sesi 60 menit (20:00 atau 21:00 VN, pesan 2–48 jam sebelumnya). Anggota aktif dapat lebih banyak tamu & tip di kedua toko.'
                ),
              }),
              goldTier > 0 &&
                U('div', {
                  class: 'sk-fxrow now',
                  children: [
                    U('small', { children: t(`Hiện tại · bậc ${goldTier} (60 phút)`, `Current · Tier ${goldTier} (60m)`, `Saat ini · Lv.${goldTier} (60m)`) }),
                    U('b', { children: t(`+${goldSpec.customersPct}% khách · +${goldSpec.tipPct}% tip`, `+${goldSpec.customersPct}% guests · +${goldSpec.tipPct}% tip`, `+${goldSpec.customersPct}% tamu · +${goldSpec.tipPct}% tip`) }),
                  ],
                }),
              !goldMax &&
                nextSpec &&
                U('div', {
                  class: 'sk-fxrow nxt',
                  children: [
                    U('small', {
                      children:
                        goldTier === 0
                          ? t('Mở khóa bậc 1', 'Unlock Tier 1', 'Buka Lv.1')
                          : t(`Bậc ${goldTier + 1}`, `Tier ${goldTier + 1}`, `Lv.${goldTier + 1}`),
                    }),
                    U('b', {
                      children: t(
                        `+${nextSpec.customersPct}% khách · +${nextSpec.tipPct}% tip · hồi ${nextSpec.cdHours}g`,
                        `+${nextSpec.customersPct}% guests · +${nextSpec.tipPct}% tip · ${nextSpec.cdHours}h CD`,
                        `+${nextSpec.customersPct}% tamu · +${nextSpec.tipPct}% tip · ${nextSpec.cdHours}j`
                      ),
                    }),
                  ],
                }),
              !goldMax &&
                !isBuildingGold &&
                U('div', {
                  class: 'sk-needs',
                  role: 'list',
                  children: [
                    U('div', {
                      role: 'listitem',
                      class: perks.fund >= goldNextCost ? 'ok' : 'no',
                      children: [
                        U('small', { children: t('Quỹ', 'Fund', 'Kas') }),
                        U('b', { children: [pxTicket(U, 1), h(goldNextCost)] }),
                        U('i', {
                          children:
                            perks.fund >= goldNextCost
                              ? t('✓ đủ', '✓ ok', '✓ cukup')
                              : t(`thiếu ${h(goldNextCost - perks.fund)}`, `need ${h(goldNextCost - perks.fund)}`, `kurang ${h(goldNextCost - perks.fund)}`),
                        }),
                      ],
                    }),
                    U('div', {
                      role: 'listitem',
                      class: levelInfo.level >= goldNextReqLv ? 'ok' : 'no',
                      children: [
                        U('small', { children: t('Cấp hội', 'Guild Lv', 'Lv Grup') }),
                        U('b', { children: String(goldNextReqLv) }),
                        U('i', {
                          children:
                            levelInfo.level >= goldNextReqLv
                              ? t('✓ đủ', '✓ ok', '✓ cukup')
                              : t(`hiện ${levelInfo.level}`, `now ${levelInfo.level}`, `kini ${levelInfo.level}`),
                        }),
                      ],
                    }),
                    U('div', {
                      role: 'listitem',
                      class: !workshopsFull ? 'ok' : 'no',
                      children: [
                        U('small', { children: t('Thời gian xây', 'Build time', 'Waktu') }),
                        U('b', { children: fmtMins(goldNextMins, lang) }),
                        U('i', {
                          children: !workshopsFull
                            ? t('✓ xưởng rảnh', '✓ workshop free', '✓ bengkel kosong')
                            : t('xưởng bận', 'workshop busy', 'bengkel sibuk'),
                        }),
                      ],
                    }),
                  ],
                }),
              goldMax
                ? U('p', {
                    class: 'sk-doneline',
                    children: [pxImg(U, 'check', 1), ' ', t('Đã đạt bậc tối đa', 'Max tier reached', 'Level maksimal tercapai')],
                  })
                : isBuildingGold
                  ? U('p', {
                      class: 'sk-doneline build',
                      children: [
                        pxImg(U, 'clock', 1),
                        ' ',
                        t(
                          `Đang xây bậc ${goldJob?.targetTier || goldTier + 1}, xem đồng hồ ở trên danh sách`,
                          `Building tier ${goldJob?.targetTier || goldTier + 1}, check timer above`,
                          `Membangun Lv.${goldJob?.targetTier || goldTier + 1}, lihat timer di atas`
                        ),
                      ],
                    })
                  : isStaff
                    ? goldUpWhy
                      ? [
                          U('button', {
                            type: 'button',
                            class: 'btn btn-gray big',
                            disabled: true,
                            children:
                              goldTier === 0
                                ? t('Mở khóa bậc 1', 'Unlock Tier 1', 'Buka Lv.1')
                                : t(`Nâng lên bậc ${goldTier + 1}`, `Upgrade to Tier ${goldTier + 1}`, `Upgrade ke Lv.${goldTier + 1}`),
                          }),
                          U('p', { class: 'sk-why2', children: goldUpWhy }),
                        ]
                      : U('button', {
                          type: 'button',
                          class: `btn ${goldUpArmed ? 'btn-green' : 'btn-orange'} big`,
                          disabled: Boolean(busyKey),
                          onClick: () => handlePerkStart('gold'),
                          children: goldUpArmed
                            ? t(
                                `Bấm lần nữa để xác nhận · −${h(goldNextCost)} quỹ`,
                                `Tap again to confirm · −${h(goldNextCost)} fund`,
                                `Tekan lagi utk konfirmasi · −${h(goldNextCost)} kas`
                              )
                            : goldTier === 0
                              ? t(
                                  `Mở khóa bậc 1 · −${h(goldNextCost)} quỹ`,
                                  `Unlock Tier 1 · −${h(goldNextCost)} fund`,
                                  `Buka Lv.1 · −${h(goldNextCost)} kas`
                                )
                              : t(
                                  `Nâng lên bậc ${goldTier + 1} · −${h(goldNextCost)} quỹ`,
                                  `Upgrade to Tier ${goldTier + 1} · −${h(goldNextCost)} fund`,
                                  `Upgrade ke Lv.${goldTier + 1} · −${h(goldNextCost)} kas`
                                ),
                        })
                    : [
                        U('button', {
                          type: 'button',
                          class: 'btn btn-blue big',
                          'aria-pressed': myVotedGold ? 'true' : 'false',
                          disabled: Boolean(busyKey),
                          onClick: () => handlePerkVote('gold'),
                          children: `${myVotedGold ? '✓ ' : ''}${
                            mine.role === 'vice'
                              ? myVotedGold
                                ? t('Đã đề xuất', 'Proposed', 'Diusulkan')
                                : t('Đề xuất cho Chủ hội', 'Propose to Leader', 'Usulkan ke Ketua')
                              : myVotedGold
                                ? t('Đã bình chọn', 'Voted', 'Sudah memilih')
                                : t('Bình chọn', 'Vote', 'Pilih')
                          }`,
                        }),
                        U('p', {
                          class: 'sk-why2',
                          style: { color: '#6a5a40' },
                          children: t(
                            `${goldVotes} phiếu · Chủ hội quyết định`,
                            `${goldVotes} votes · Leader decides`,
                            `${goldVotes} suara · Ketua menentukan`
                          ),
                        }),
                      ],
              // Chỉ hiện phần Hẹn Giờ Vàng khi đã mở khóa Bậc 1
              goldTier > 0 &&
                (goldActive || (goldScheduled && goldState)
                  ? U('div', {
                      class: 'sk-cmd',
                      children: [
                        U('div', {
                          class: 'sk-sched',
                          children: [
                            pxImg(U, 'gold_clock', 2),
                            U('span', {
                              children: goldActive
                                ? t(
                                    `Đang diễn ra Giờ Vàng Bậc ${activeGoldSpec.tier} · còn ${fmtCountdownHMS(activeBuffs.goldHourEndsAt - tickNow, lang)}`,
                                    `Golden Hour T${activeGoldSpec.tier} active · ${fmtCountdownHMS(activeBuffs.goldHourEndsAt - tickNow, lang)} left`,
                                    `Jam Emas L${activeGoldSpec.tier} aktif · sisa ${fmtCountdownHMS(activeBuffs.goldHourEndsAt - tickNow, lang)}`
                                  )
                                : t(
                                    `Đã hẹn: ${fmtClockDateVn(goldState?.startAt, lang)} · +${activeGoldSpec.customersPct}% khách, +${activeGoldSpec.tipPct}% tip`,
                                    `Booked: ${fmtClockDateVn(goldState?.startAt, lang)} · +${activeGoldSpec.customersPct}% guests, +${activeGoldSpec.tipPct}% tip`,
                                    `Dijadwal: ${fmtClockDateVn(goldState?.startAt, lang)} · +${activeGoldSpec.customersPct}% tamu, +${activeGoldSpec.tipPct}% tip`
                                  ),
                            }),
                          ],
                        }),
                        U('p', {
                          children: t(
                            `Thành viên thấy lịch này ở Bảng tin. Hồi chiêu ${activeGoldSpec.cdHours} giờ sau khi dùng.`,
                            `Members see this in News. ${activeGoldSpec.cdHours}-hour cooldown after use.`,
                            `Anggota lihat jadwal di Info. Jeda ${activeGoldSpec.cdHours} jam setelah dipakai.`
                          ),
                        }),
                        !goldActive &&
                          goldScheduled &&
                          goldState &&
                          isStaff &&
                          U('div', {
                            class: 'row',
                            children: U('button', {
                              type: 'button',
                              class: `btn ${confirmKey === 'goldcancel' ? 'btn-red' : 'btn-gray'} tiny`,
                              disabled: Boolean(busyKey),
                              onClick: handleGoldCancel,
                              children:
                                confirmKey === 'goldcancel'
                                  ? t('Bấm lần nữa để hủy', 'Tap again to cancel', 'Tekan lagi utk batal')
                                  : t(
                                      `Hủy lịch (hoàn 100% · ${h(goldCancelRefund)} quỹ)`,
                                      `Cancel (100% refund · ${h(goldCancelRefund)})`,
                                      `Batal (kembali 100% · ${h(goldCancelRefund)})`
                                    ),
                            }),
                          }),
                      ],
                    })
                  : !isStaff
                    ? U('div', {
                        class: 'sk-cmd',
                        children: U('p', {
                          children: t(
                            `Chỉ Chủ hội và Phó hội hẹn được Giờ Vàng. Mỗi lần tốn ${h(goldSpec.cost)} quỹ, hồi chiêu ${goldSpec.cdHours} giờ.`,
                            `Only Leader & Vice can schedule Golden Hour. Costs ${h(goldSpec.cost)} fund, ${goldSpec.cdHours}h cooldown.`,
                            `Hanya Ketua & Wakil yg bisa atur Jam Emas. Biaya ${h(goldSpec.cost)} kas, jeda ${goldSpec.cdHours} jam.`
                          ),
                        }),
                      })
                    : allOpts.length > 0
                      ? U('div', {
                          class: 'sk-cmd',
                          children: [
                            U('p', {
                              children: [
                                U('b', { children: t('Hẹn Giờ Vàng', 'Schedule Golden Hour', 'Atur Jam Emas') }),
                                t(
                                  ' (60 phút, hẹn trước 2–48 giờ để mọi người kịp biết). Tốn ',
                                  ' (60m, book 2–48h ahead so everyone knows). Costs ',
                                  ' (60m, pesan 2–48 jam sebelumnya). Biaya '
                                ),
                                pxTicket(U, 1),
                                ` ${h(goldSpec.cost)} ${t(`quỹ, hồi chiêu ${goldSpec.cdHours} giờ.`, `fund, ${goldSpec.cdHours}h cooldown.`, `kas, jeda ${goldSpec.cdHours} jam.`)}`,
                              ],
                            }),
                            U('div', {
                              class: 'opts',
                              role: 'group',
                              'aria-label': t('Chọn giờ', 'Pick start time', 'Pilih waktu'),
                              children: allOpts.map((opt) =>
                                U('button', {
                                  key: String(opt.value),
                                  type: 'button',
                                  'aria-pressed': activePick === opt.value ? 'true' : 'false',
                                  onClick: () => {
                                    H.play('tap');
                                    setGoldOptDelay(opt.value);
                                    setConfirmKey('');
                                  },
                                  children: opt.label,
                                })
                              ),
                            }),
                            U('div', {
                              class: 'row',
                              children: [
                                U('button', {
                                  type: 'button',
                                  class: `btn ${confirmKey === 'gold' ? 'btn-green' : 'btn-orange'}`,
                                  disabled: !canAfford || Boolean(busyKey),
                                  onClick: () => handleGoldSchedule(activePick),
                                  children: [
                                    pxImg(U, 'gold_clock', 1),
                                    confirmKey === 'gold'
                                      ? t('Bấm lần nữa để hẹn', 'Tap again to confirm', 'Tekan lagi utk konfirmasi')
                                      : `${t('Hẹn', 'Book', 'Jadwal')} ${selLabel}`,
                                  ],
                                }),
                                !canAfford &&
                                  U('span', {
                                    class: 'sk-why2',
                                    children: t(
                                      `Thiếu ${h(goldSpec.cost - perks.fund)} quỹ`,
                                      `Need ${h(goldSpec.cost - perks.fund)} more fund`,
                                      `Kurang ${h(goldSpec.cost - perks.fund)} kas`
                                    ),
                                  }),
                              ],
                            }),
                          ],
                        })
                      : U('div', {
                          class: 'sk-cmd',
                          children: U('p', {
                            children: t(
                              `Chưa có khung giờ hợp lệ (cần hẹn trước 2–48 giờ${goldNextAt > tickNow ? `, hồi chiêu đến ${fmtClockDateVn(goldNextAt, lang)}` : ''}).`,
                              `No valid slots yet (must book 2–48h ahead${goldNextAt > tickNow ? `, cooldown until ${fmtClockDateVn(goldNextAt, lang)}` : ''}).`,
                              `Belum ada jadwal valid (pesan 2–48 jam sebelumnya${goldNextAt > tickNow ? `, jeda hingga ${fmtClockDateVn(goldNextAt, lang)}` : ''}).`
                            ),
                          }),
                        })),
              U('details', {
                class: 'sk-tiers2',
                children: [
                  U('summary', { children: t(`Bảng ${goldDef.maxTier} bậc Giờ Vàng`, `All ${goldDef.maxTier} Golden Hour tiers`, `Tabel ${goldDef.maxTier} level Jam Emas`) }),
                  U('div', {
                    class: 'tbl',
                    children: U('table', {
                      children: [
                        U('thead', {
                          children: U('tr', {
                            children: [
                              t('Bậc', 'Tier', 'Lv'),
                              t('Hiệu ứng', 'Effect', 'Efek'),
                              t('Bật', 'Cast', 'Aktif'),
                              t('Hồi', 'CD', 'Jeda'),
                              t('Nâng', 'Up', 'Up'),
                              t('Cấp', 'LvReq', 'Syarat'),
                            ].map((th) => U('th', { key: th, children: th })),
                          }),
                        }),
                        U('tbody', {
                          children: GUILD_GOLD_TIERS.map((gt, idx) =>
                            U('tr', {
                              key: gt.tier,
                              class: gt.tier <= goldTier ? 'done' : gt.tier === goldTier + 1 ? 'next' : '',
                              children: [
                                U('td', { children: String(gt.tier) }),
                                U('td', { children: `+${gt.customersPct}% / +${gt.tipPct}%` }),
                                U('td', { children: h(gt.cost) }),
                                U('td', { children: `${gt.cdHours}h` }),
                                U('td', { children: h(getGuildPerkCost(goldDef.id, idx)) }),
                                U('td', { children: String(getGuildPerkLevelReq(goldDef.id, idx)) }),
                              ],
                            })
                          ),
                        }),
                      ],
                    }),
                  }),
                ],
              }),
            ],
          }),
        ];
      }

      // Standard Perk Sheet (14 skills · Class I/II/III · 10 tiers · Sắp ra mắt support)
      const def = GUILD_PERKS.find((p) => p.id === sheetPerkId);
      if (!def) return null;
      const isSoon = Boolean(def.soon);
      const st = owned[def.id] || { tier: 0, on: false };
      const tier = isSoon ? 0 : Math.max(0, Math.min(def.maxTier, Number(st.tier) || 0));
      const isMax = !isSoon && tier >= def.maxTier;
      const thisJob = !isSoon ? activeJobs.find((j) => j.perk === def.id) || null : null;
      const isBuildingThis = Boolean(thisJob);
      const nextCost = isMax ? 0 : getGuildPerkCost(def.id, tier);
      const nextReqLv = isMax ? 1 : getGuildPerkLevelReq(def.id, tier);
      const nextMins = isMax ? 0 : getGuildPerkBuildMins(def.id, tier);
      const meta = PERK_I18N[def.id];
      const sign = meta.sign || '+';
      const pName = t(meta.name[0], meta.name[1], meta.name[2]);
      const pDesc = t(meta.desc[0], meta.desc[1], meta.desc[2]);
      const unitStr = t(meta.unit[0], meta.unit[1], meta.unit[2]);
      const closeLbl = t('Đóng chi tiết', 'Close details', 'Tutup detail');

      const upWhy = workshopsFull
        ? t(`Tất cả xưởng đang bận (${activeJobs.length}/${maxWorkshops}).`, `All workshops busy (${activeJobs.length}/${maxWorkshops}).`, `Semua bengkel sibuk (${activeJobs.length}/${maxWorkshops}).`)
        : levelInfo.level < nextReqLv
          ? t(
              `Cần hội cấp ${nextReqLv} (hiện cấp ${levelInfo.level}).`,
              `Requires Guild Lv.${nextReqLv} (now Lv.${levelInfo.level}).`,
              `Butuh Grup Lv.${nextReqLv} (kini Lv.${levelInfo.level}).`
            )
          : perks.fund < nextCost
            ? t(
                `Quỹ còn thiếu ${h(nextCost - perks.fund)} Vé Fruit.`,
                `Fund short by ${h(nextCost - perks.fund)} Tickets.`,
                `Kas kurang ${h(nextCost - perks.fund)} Tiket.`
              )
            : '';
      const upArmed = confirmKey === `up:${def.id}`;
      const offArmed = confirmKey === `off:${def.id}`;
      const votes = Number(perks.voteCounts?.[def.id] || 0);
      const isMyVote = perks.myVote === def.id;
      const slotsFull = !st.on && activeSlots >= maxSlots;
      const slotCdMs = !st.on ? getSlotCooldownRemainMs(st.slotAt, tickNow) : 0;

      return [
        U('button', {
          key: 'scrim',
          type: 'button',
          class: 'sk-scrim',
          'aria-label': closeLbl,
          tabIndex: -1,
          onClick: () => setSheetPerkId(''),
        }),
        U('section', {
          key: 'sheet',
          class: 'sk-sheet',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': pName,
          children: [
            U('div', {
              class: 'sk-sh-head',
              children: [
                U('span', {
                  class: 'sk-ico',
                  children: [pxImg(U, meta.ico, 3), U('span', { class: `cls ${meta.cls}`, children: meta.cls })],
                }),
                U('div', {
                  class: 'sk-sh-t',
                  children: [
                    U('b', { children: pName }),
                    renderPerkDots(U, tier, def.maxTier, isBuildingThis),
                    U('small', {
                      children: t(
                        `Hạng ${meta.cls} · ${def.maxTier} bậc${def.cmd ? ' · Lệnh Hội' : ''}`,
                        `Class ${meta.cls} · ${def.maxTier} tiers${def.cmd ? ' · Guild Cmd' : ''}`,
                        `Kelas ${meta.cls} · ${def.maxTier} lv${def.cmd ? ' · Perintah' : ''}`
                      ),
                    }),
                  ],
                }),
                U('button', {
                  type: 'button',
                  class: 'pp-x',
                  'aria-label': closeLbl,
                  onClick: () => setSheetPerkId(''),
                  children: pxImg(U, 'close', 2),
                }),
              ],
            }),
            U('p', { class: 'sk-sh-desc', children: pDesc }),
            isSoon
              ? U('p', {
                  class: 'sk-doneline',
                  children: [
                    pxImg(U, 'clock', 1),
                    ' ',
                    t(
                      'Sắp ra mắt: chưa khởi công được.',
                      'Coming soon: cannot be constructed yet.',
                      'Segera hadir: belum dapat dibangun.'
                    ),
                  ],
                })
              : [
                  tier > 0 &&
                    U('div', {
                      class: 'sk-fxrow now',
                      children: [
                        U('small', { children: t(`Hiện tại · bậc ${tier}`, `Current · Tier ${tier}`, `Saat ini · Lv.${tier}`) }),
                        U('b', { children: `${sign}${def.values[tier - 1]}${unitStr}` }),
                      ],
                    }),
                  !isMax &&
                    U('div', {
                      class: 'sk-fxrow nxt',
                      children: [
                        U('small', {
                          children: tier ? t(`Bậc ${tier + 1}`, `Tier ${tier + 1}`, `Level ${tier + 1}`) : t('Mở khóa bậc 1', 'Unlock Tier 1', 'Buka Level 1'),
                        }),
                        U('b', { children: `${sign}${def.values[tier]}${unitStr}` }),
                      ],
                    }),
                  !isMax &&
                    !isBuildingThis &&
                    U('div', {
                      class: 'sk-needs',
                      role: 'list',
                      children: [
                        U('div', {
                          role: 'listitem',
                          class: perks.fund >= nextCost ? 'ok' : 'no',
                          children: [
                            U('small', { children: t('Quỹ', 'Fund', 'Kas') }),
                            U('b', { children: [pxTicket(U, 1), h(nextCost)] }),
                            U('i', {
                              children:
                                perks.fund >= nextCost
                                  ? t('✓ đủ', '✓ ok', '✓ cukup')
                                  : t(`thiếu ${h(nextCost - perks.fund)}`, `-${h(nextCost - perks.fund)}`, `kurang ${h(nextCost - perks.fund)}`),
                            }),
                          ],
                        }),
                        U('div', {
                          role: 'listitem',
                          class: levelInfo.level >= nextReqLv ? 'ok' : 'no',
                          children: [
                            U('small', { children: t('Cấp hội', 'Guild Lv', 'Lv. Grup') }),
                            U('b', { children: String(nextReqLv) }),
                            U('i', {
                              children:
                                levelInfo.level >= nextReqLv
                                  ? t('✓ đủ', '✓ ok', '✓ cukup')
                                  : t(`hiện ${levelInfo.level}`, `now ${levelInfo.level}`, `kini ${levelInfo.level}`),
                            }),
                          ],
                        }),
                        U('div', {
                          role: 'listitem',
                          class: !workshopsFull ? 'ok' : 'no',
                          children: [
                            U('small', { children: t('Thời gian xây', 'Build time', 'Waktu') }),
                            U('b', { children: fmtMins(nextMins, lang) }),
                            U('i', {
                              children: !workshopsFull
                                ? t(`✓ xưởng ${activeJobs.length}/${maxWorkshops}`, `✓ ${activeJobs.length}/${maxWorkshops}`, `✓ ${activeJobs.length}/${maxWorkshops}`)
                                : t(`xưởng bận ${activeJobs.length}/${maxWorkshops}`, `busy ${activeJobs.length}/${maxWorkshops}`, `sibuk ${activeJobs.length}/${maxWorkshops}`),
                            }),
                          ],
                        }),
                      ],
                    }),
                  isMax
                    ? U('p', { class: 'sk-doneline', children: [pxImg(U, 'check', 1), ' ', t('Đã đạt bậc tối đa', 'Max tier reached', 'Level maksimal')] })
                    : isBuildingThis
                      ? U('p', {
                          class: 'sk-doneline build',
                          children: [
                            pxImg(U, 'clock', 1),
                            ' ',
                            t(
                              `Đang xây bậc ${thisJob?.targetTier}, xem đồng hồ ở trên danh sách`,
                              `Building Tier ${thisJob?.targetTier}, see timer above`,
                              `Sedang upgrade Lv.${thisJob?.targetTier}, cek timer di atas`
                            ),
                          ],
                        })
                      : isStaff
                        ? [
                            upWhy
                              ? [
                                  U('button', {
                                    type: 'button',
                                    class: 'btn btn-gray big',
                                    disabled: true,
                                    children: tier ? t(`Nâng lên bậc ${tier + 1}`, `Upgrade to Tier ${tier + 1}`, `Upgrade ke Lv.${tier + 1}`) : t('Mở khóa', 'Unlock', 'Buka'),
                                  }),
                                  U('p', { class: 'sk-why2', children: upWhy }),
                                ]
                              : U('button', {
                                  type: 'button',
                                  class: `btn ${upArmed ? 'btn-green' : 'btn-orange'} big`,
                                  disabled: Boolean(busyKey),
                                  onClick: () => handlePerkStart(def.id),
                                  children: upArmed
                                    ? t(
                                        `Bấm lần nữa để xác nhận · −${h(nextCost)} quỹ`,
                                        `Tap again to confirm · −${h(nextCost)} fund`,
                                        `Tekan lagi utk konfirmasi · −${h(nextCost)} kas`
                                      )
                                    : tier
                                      ? t(
                                          `Nâng lên bậc ${tier + 1} · −${h(nextCost)} quỹ`,
                                          `Upgrade to Tier ${tier + 1} · −${h(nextCost)} fund`,
                                          `Upgrade ke Lv.${tier + 1} · −${h(nextCost)} kas`
                                        )
                                      : t(
                                          `Mở khóa bậc 1 · −${h(nextCost)} quỹ`,
                                          `Unlock Tier 1 · −${h(nextCost)} fund`,
                                          `Buka Lv.1 · −${h(nextCost)} kas`
                                        ),
                                }),
                            U('p', {
                              class: 'sk-why2',
                              style: { color: '#6a5a40' },
                              children: t(`Bình chọn thành viên: ${votes} phiếu`, `Member votes: ${votes}`, `Suara anggota: ${votes}`),
                            }),
                          ]
                        : [
                            U('button', {
                              type: 'button',
                              class: 'btn btn-blue big',
                              'aria-pressed': isMyVote ? 'true' : 'false',
                              disabled: Boolean(busyKey),
                              onClick: () => handlePerkVote(def.id),
                              children: isMyVote ? t('✓ Đã bình chọn', '✓ Voted', '✓ Sudah Pilih') : t('Bình chọn', 'Vote', 'Pilih'),
                            }),
                            U('p', {
                              class: 'sk-why2',
                              style: { color: '#6a5a40' },
                              children: t(
                                `${votes} phiếu · Chủ hội quyết định`,
                                `${votes} votes · Leader decides`,
                                `${votes} suara · Ketua yang memutuskan`
                              ),
                            }),
                          ],
                  tier > 0 &&
                    U('div', {
                      class: 'sk-swrow',
                      children: [
                        U('div', {
                          children: [
                            U('b', { children: t('Bật trong ô kích hoạt', 'Active Slot', 'Aktifkan di Slot') }),
                            U('small', {
                              children: `${activeSlots}/${maxSlots} ${t('ô đang dùng', 'slots used', 'slot dipakai')}${
                                !isStaff
                                  ? t(' · chỉ Chủ hội/Phó hội đổi được', ' · Leader/Vice only', ' · hanya Ketua/Wakil')
                                  : slotCdMs > 0
                                    ? t(` · khóa đổi ô còn ${fmtCountdownText(slotCdMs, lang)}`, ` · locked ${fmtCountdownText(slotCdMs, lang)}`, ` · terkunci ${fmtCountdownText(slotCdMs, lang)}`)
                                    : offArmed
                                      ? t(` · bấm lần nữa để tắt (chờ ${GUILD_SLOT_COOLDOWN_H}g để bật lại)`, ` · tap again to disable (${GUILD_SLOT_COOLDOWN_H}h lock)`, ` · ketuk lagi utk matikan (jeda ${GUILD_SLOT_COOLDOWN_H}j)`)
                                      : slotsFull
                                        ? t(' · đã hết ô, tắt kỹ năng khác trước', ' · slots full, disable another first', ' · slot penuh, matikan skill lain dulu')
                                        : st.on
                                          ? t(` · tắt xong chờ ${GUILD_SLOT_COOLDOWN_H}g mới bật lại`, ` · ${GUILD_SLOT_COOLDOWN_H}h cooldown if turned off`, ` · jeda ${GUILD_SLOT_COOLDOWN_H}j jika dimatikan`)
                                          : ''
                              }`,
                            }),
                          ],
                        }),
                        U('button', {
                          type: 'button',
                          class: 'sk-sw',
                          role: 'switch',
                          'aria-checked': st.on ? 'true' : 'false',
                          'aria-label': `${t('Bật', 'Toggle', 'Aktifkan')} ${pName}`,
                          disabled: !isStaff || slotsFull || slotCdMs > 0 || Boolean(busyKey),
                          onClick: () => handlePerkSlot(def.id, !st.on),
                        }),
                      ],
                    }),
                ],
            !isSoon &&
              U('details', {
                class: 'sk-tiers2',
                children: [
                  U('summary', { children: t(`Bảng ${def.maxTier} bậc`, `All ${def.maxTier} tiers`, `Tabel ${def.maxTier} level`) }),
                  U('div', {
                    class: 'tbl',
                    children: U('table', {
                      children: [
                        U('thead', {
                          children: U('tr', {
                            children: [
                              t('Bậc', 'Tier', 'Lv'),
                              t('Hiệu ứng', 'Effect', 'Efek'),
                              t('Quỹ', 'Fund', 'Kas'),
                              t('Xây', 'Time', 'Waktu'),
                              t('Cấp', 'Lv', 'Grup'),
                            ].map((th) => U('th', { key: th, children: th })),
                          }),
                        }),
                        U('tbody', {
                          children: def.values.map((val, idx) =>
                            U('tr', {
                              key: idx,
                              class: idx < tier ? 'done' : idx === tier && !isMax ? 'next' : '',
                              children: [
                                U('td', { children: String(idx + 1) }),
                                U('td', { children: `${sign}${val}${unitStr}` }),
                                U('td', { children: h(getGuildPerkCost(def.id, idx)) }),
                                U('td', { children: fmtMins(getGuildPerkBuildMins(def.id, idx), lang) }),
                                U('td', { children: String(getGuildPerkLevelReq(def.id, idx)) }),
                              ],
                            })
                          ),
                        }),
                      ],
                    }),
                  }),
                ],
              }),
          ],
        }),
      ];
    };

    const groupDefs: Array<{ id: GuildPerkGroup; label: string }> = [
      { id: 'cut', label: t('Giảm chi', 'Cost Cut', 'Hemat') },
      { id: 'gain', label: t('Tăng thu', 'Income', 'Omzet') },
      { id: 'grow', label: t('Tăng trưởng', 'Growth', 'Tumbuh') },
      { id: 'cmd', label: t('Lệnh Hội', 'Guild Cmd', 'Perintah') },
    ];

    const body = [
      subRow,
      U('div', {
        class: 'sk-top',
        children: [
          U('div', { class: 'gd-chips', 'aria-label': t('Buff đang hưởng', 'Active buffs', 'Buff aktif'), children: renderActiveBuffChips(U, perks, activeBuffs, lang, levelInfo.level) }),
          U('div', {
            class: 'sk-meta',
            children: [
              U('span', { class: 'gd-chip', title: t('Ô kích hoạt theo cấp hội', 'Active slots by Guild Lv', 'Slot aktif sesuai Level Grup'), children: `${t('Ô', 'Slots', 'Slot')} ${activeSlots}/${maxSlots}` }),
              U('span', { class: 'gd-chip', title: t('Xưởng xây (mở 2 xưởng ở Cấp 7)', 'Workshops (2 at Lv.7)', 'Bengkel (2 di Lv.7)'), children: `${t('Xưởng', 'Build', 'Bangun')} ${activeJobs.length}/${maxWorkshops}` }),
            ],
          }),
        ],
      }),
      !isStaff &&
        U('p', {
          class: 'sk-role',
          children: t(
            'Bạn là thành viên: bình chọn kỹ năng, Chủ hội và Phó hội quyết định.',
            'Members can vote on perks; Leader & Vice decide upgrades.',
            'Anggota bisa memberi suara; Ketua & Wakil yang memutuskan.'
          ),
        }),
      ...(Array.isArray(renderJobBar()) ? (renderJobBar() as any[]) : [renderJobBar()]),
      U('div', {
        class: 'sk-filter',
        role: 'group',
        'aria-label': t('Lọc kỹ năng', 'Filter perks', 'Filter skill'),
        children: [
          ['all', t('Tất cả', 'All', 'Semua')],
          ...groupDefs.map((g) => [g.id, g.label]),
        ].map(([k, lbl]) =>
          U('button', {
            key: k,
            type: 'button',
            'aria-pressed': perkFilter === k ? 'true' : 'false',
            onClick: () => {
              H.play('tap');
              setPerkFilter(k);
            },
            children: lbl,
          })
        ),
      }),
      ...groupDefs
        .filter((g) => perkFilter === 'all' || perkFilter === g.id)
        .map((g) => {
          const items = GUILD_PERKS.filter((p) => p.group === g.id);
          return [
            U('div', { key: `hd-${g.id}`, class: 'sk-head', children: g.label }),
            U('div', {
              key: `gr-${g.id}`,
              class: 'sk-grid',
              children: items.map((p) => (p.id === 'gold' ? renderGoldTile() : renderPerkTile(p))),
            }),
          ];
        })
        .flat(),
    ];

    return renderMemberShell('levels', body, fundFoot, renderSkillSheet());
  };

  // ==========================================================================
  // SUB-VIEW: CỬA HÀNG XU HỘI (1:1 l1 + E1)
  // ==========================================================================
  const renderShopView = () => {
    if (!guild || !mine) return null;
    const ownedSet = new Set(mine.ownedShop || []);
    const legacyOwnedShow = GUILD_LEGACY_SHOP_ITEMS.filter((x) => ownedSet.has(x.id));
    const showItems: GuildShopItemDef[] = [
      ...GUILD_SHOP_ITEMS.filter((x) => x.kind !== 'util'),
      ...legacyOwnedShow,
    ];
    const utilItems = GUILD_SHOP_ITEMS.filter((x) => x.kind === 'util');
    const buysMap = mine.shopBuys || {};

    const renderShowPreview = (item: GuildShopItemDef, itemLabel: string) => {
      const initialYou = t('B', 'Y', 'K');
      if (item.kind === 'frame') {
        const hex =
          item.id === 'frame_jade'
            ? '#0d9488'
            : item.id === 'frame_gold'
              ? '#eab308'
              : guild.color || '#e11d48';
        return U('div', {
          class: 'pv-chat',
          children: [
            U('span', {
              class: 'pv-av gfr',
              style: { '--g': hex } as any,
              children: [initialYou, U('img', { src: frameFlagUrl(hex), alt: '', draggable: false })],
            }),
            U('div', {
              class: 'pv-line',
              children: [
                U('b', { children: t('Bạn', 'You', 'Kamu') }),
                ' ',
                renderTag(U, guild.tag, levelInfo.level, guild.color),
                U('span', { class: 'pv-msg', children: t('Cả hội ơi, tối nay cày rương Vàng!', 'Hey team, let’s push Gold chest!', 'Ayo kejar Peti Emas malam ini!') }),
              ],
            }),
          ],
        });
      }
      if (item.kind === 'bubble') {
        return U('div', {
          class: 'pv-chat',
          children: [
            U('span', {
              class: 'pv-av gfr',
              style: { '--g': guild.color } as any,
              children: [initialYou, U('img', { src: frameFlagUrl(guild.color), alt: '', draggable: false })],
            }),
            U('div', {
              class: 'pv-bub',
              style: { '--g': guild.color } as any,
              children: [
                U('b', { children: t('Bạn', 'You', 'Kamu') }),
                ' ',
                renderTag(U, guild.tag, levelInfo.level, guild.color),
                U('span', { class: 'pv-msg', children: t('Giờ Vàng sắp nổ rồi, mở tiệm thôi!', 'Golden Hour soon, open up!', 'Jam Emas segera mulai!') }),
              ],
            }),
          ],
        });
      }
      if (item.kind === 'flag') {
        return U('div', {
          class: 'pv-floor',
          children: [
            U('img', {
              class: 'pv-flag',
              src: flagSpriteUrl(guild.color, guild.icon, 3),
              alt: itemLabel,
              draggable: false,
            }),
            U('span', { class: 'pv-floor-tip', children: t('Lề đường tiệm', 'Shop Sidewalk', 'Trotoar Toko') }),
          ],
        });
      }
      const isLegend = item.rarity === 'legend';
      return U('div', {
        class: 'pv-titlebox',
        children: [
          U('span', { class: 'pv-name', children: t('Bạn', 'You', 'Kamu') }),
          U('span', {
            class: `ttl gttl ${isLegend ? 'g-legend' : 'g-pillar'}`,
            style: !isLegend ? ({ '--g': item.color || guild.color } as any) : undefined,
            children: [
              pxImg(U, isLegend ? 'star' : 'crown', 1),
              ` ${itemLabel}`,
              isLegend && pxImg(U, 'star', 1),
            ],
          }),
          isLegend && U('i', { class: 'pv-spark s1' }),
          isLegend && U('i', { class: 'pv-spark s2' }),
          isLegend && U('i', { class: 'pv-spark s3' }),
        ],
      });
    };

    return U('div', {
      class: 'gd gd-shop',
      children: [
        U('div', {
          class: 'lb-head',
          children: [
            U('button', {
              type: 'button',
              class: 'gd-back',
              'aria-label': t('Quay lại Cấp hội', 'Back to Guild', 'Kembali'),
              onClick: () => {
                H.play('tap');
                setSubView('main');
              },
              children: '‹',
            }),
            U('span', { class: 'lb-trophy', children: renderEmblem(U, guild.icon, guild.color, false, 0, lang) }),
            U('div', {
              class: 'lb-titles',
              children: [
                U('small', {
                  children: [t('HỘI CHỦ TIỆM', 'SHOP OWNERS GUILD', 'GRUP PEMILIK TOKO'), ' · ', renderTag(U, guild.tag, levelInfo.level, guild.color)],
                }),
                U('h2', { class: 'lb-title', children: t('Cửa hàng xu hội', 'Guild Coin Shop', 'Toko Koin Grup') }),
              ],
            }),
            U('button', {
              class: 'pp-x',
              type: 'button',
              'aria-label': t('Đóng', 'Close', 'Tutup'),
              onClick: () => {
                H.play('tap');
                closeGuildModal();
              },
              children: pxImg(U, 'close', 2),
            }),
          ],
        }),
        U('div', {
          class: 'gd-level gd-wallet',
          children: [
            U('div', {
              children: [
                U('small', { children: t('Xu hội của bạn', 'Your Guild Coins', 'Koin Grupmu') }),
                U('b', { class: 'gd-coins', children: [pxGuildCoin(U, 2), h(mine.coins)] }),
              ],
            }),
            U('span', { class: 'gd-chip', children: t('Rương tuần: tối đa +550', 'Weekly chests: up to +550', 'Peti mingguan: maks +550') }),
            U('div', {
              class: 'gd-chips',
              children: U('span', {
                class: 'gd-chip',
                children: t(
                  'Xu cá nhân · không chuyển, không đổi ra tiền',
                  'Personal coins · non-transferable',
                  'Koin pribadi · tak bisa ditransfer'
                ),
              }),
            }),
          ],
        }),
        U('div', {
          class: 'gd-tabs',
          role: 'tablist',
          children: [
            ['show', t('Khoe', 'Style', 'Gaya'), 'crown'],
            ['util', t('Tiện ích', 'Supply', 'Bekal'), 'gift'],
          ].map(([k, lbl, ico]) =>
            U('button', {
              key: k,
              type: 'button',
              role: 'tab',
              class: shopSub === k ? 'on' : '',
              'aria-selected': shopSub === k ? 'true' : 'false',
              onClick: () => {
                H.play('tap');
                setShopSub(k as ShopSubTab);
              },
              children: [pxImg(U, ico, 2), U('span', { children: lbl })],
            })
          ),
        }),
        U('div', {
          class: 'gd-body',
          role: 'tabpanel',
          children: [
            U('p', {
              class: 'gd-note',
              children:
                shopSub === 'util'
                  ? t('Quà vào túi đồ và két tiệm ngay sau khi đổi.', 'Items go straight to your bag & cash.', 'Item langsung masuk tas & kasir.')
                  : t('Đồ khoe hiển thị trong Chat Hội, Bảng xếp hạng và khi bạn bè ghé thăm tiệm.', 'Cosmetics appear in Guild Chat, Leaderboard & Shop Visits.', 'Tampil di Chat Grup, Peringkat & Kunjungan Toko.'),
            }),
            shopSub === 'show'
              ? U('div', {
                  class: 'gd-show',
                  children: showItems.map((item) => {
                    const [rarNames, rarCol, rarDark] = RARITY_META[item.rarity];
                    const rarLbl = t(rarNames[0], rarNames[1], rarNames[2]);
                    const txt = getShopText(item);
                    const owned = ownedSet.has(item.id);
                    const equipped =
                      (item.kind === 'badge' && mine.equippedBadge === item.id) ||
                      (item.kind === 'frame' && mine.equippedFrame === item.id) ||
                      (item.kind === 'bubble' && mine.equippedBubble === item.id) ||
                      (item.kind === 'flag' && mine.equippedFlag === item.id);
                    const reqLv = item.minGuildLevel || 1;
                    const lockedLv = !owned && levelInfo.level < reqLv;
                    const lack = mine.coins < item.cost;
                    const cKey = `buy:${item.id}`;
                    const stageCls =
                      item.kind === 'frame'
                        ? 'k-frame'
                        : item.kind === 'bubble'
                          ? 'k-bub'
                          : item.kind === 'flag'
                            ? 'k-flag'
                            : item.rarity === 'legend'
                              ? 'k-title2'
                              : 'k-title1';

                    return U('article', {
                      key: item.id,
                      class: `gd-sc${owned ? ' have' : ''}${lockedLv ? ' locked' : ''}`,
                      style: { '--rar': rarCol, '--rar-d': rarDark } as any,
                      children: [
                        U('div', {
                          class: `gd-sc-stage ${stageCls}`,
                          children: [
                            renderShowPreview(item, txt.name),
                            U('span', { class: 'gd-rar', children: rarLbl }),
                            owned && U('span', { class: 'gd-own', children: t('ĐÃ CÓ', 'OWNED', 'PUNYA') }),
                            lockedLv &&
                              U('span', {
                                class: 'gd-lockcap',
                                children: [pxImg(U, 'lock', 1), t(`Mở ở hội cấp ${reqLv}`, `Unlocks at Guild Lv.${reqLv}`, `Buka di Grup Lv.${reqLv}`)],
                              }),
                          ],
                        }),
                        U('div', {
                          class: 'gd-sc-body',
                          children: [
                            U('b', { children: txt.name }),
                            U('small', { children: txt.desc }),
                            owned
                              ? U('button', {
                                  type: 'button',
                                  class: `btn ${equipped ? 'btn-gray' : 'btn-green'} small`,
                                  'aria-pressed': equipped ? 'true' : 'false',
                                  disabled: Boolean(busyKey),
                                  onClick: () =>
                                    handleShopEquip(
                                      item.kind as 'badge' | 'frame' | 'bubble' | 'flag',
                                      item.id,
                                      equipped
                                    ),
                                  children: equipped ? t('✓ Đang dùng', '✓ Equipped', '✓ Dipakai') : t('Dùng ngay', 'Equip', 'Pakai'),
                                })
                              : lockedLv
                                ? U('button', {
                                    type: 'button',
                                    class: 'btn btn-gray small',
                                    disabled: true,
                                    children: [pxImg(U, 'lock', 1), t(`Cần hội cấp ${reqLv}`, `Need Guild Lv.${reqLv}`, `Perlu Grup Lv.${reqLv}`)],
                                  })
                                : lack
                                  ? U('button', {
                                      type: 'button',
                                      class: 'btn btn-gray small',
                                      disabled: true,
                                      children: [pxGuildCoin(U, 1), `${h(item.cost)} · ${t('thiếu', 'need', 'kurang')} ${h(item.cost - mine.coins)}`],
                                    })
                                  : U('button', {
                                      type: 'button',
                                      class: `btn ${confirmKey === cKey ? 'btn-green' : 'btn-orange'} small`,
                                      disabled: Boolean(busyKey),
                                      onClick: () => handleShopBuy(item.id),
                                      children:
                                        confirmKey === cKey
                                          ? t('Bấm lần nữa để đổi', 'Tap again to buy', 'Tekan lagi utk tukar')
                                          : [pxGuildCoin(U, 1), `${t('Đổi', 'Buy', 'Tukar')} · ${h(item.cost)} ${t('xu', 'coins', 'koin')}`],
                                    }),
                          ],
                        }),
                      ],
                    });
                  }),
                })
              : utilItems.map((item) => {
                  const txt = getShopText(item);
                  const bought = Number(buysMap[item.id] || 0);
                  const maxBuy = item.weeklyLimit || 1;
                  const out = bought >= maxBuy;
                  const reqLv = item.minGuildLevel || 1;
                  const lockedLv = levelInfo.level < reqLv;
                  const lack = mine.coins < item.cost;
                  const cKey = `buy:${item.id}`;
                  const warnText = lockedLv
                    ? t(`Mở ở hội cấp ${reqLv}`, `Unlocks at Guild Lv.${reqLv}`, `Buka di Grup Lv.${reqLv}`)
                    : out
                      ? t('Hết lượt tuần này', 'Sold out this week', 'Habis minggu ini')
                      : lack
                        ? t(`Thiếu ${h(item.cost - mine.coins)} xu`, `Need ${h(item.cost - mine.coins)} more`, `Kurang ${h(item.cost - mine.coins)}`)
                        : '';

                  return U('div', {
                    key: item.id,
                    class: `gd-item${out || lockedLv ? ' done' : ''}`,
                    children: [
                      U('span', {
                        class: 'gd-item-ico',
                        children: item.grant?.fruit ? pxTicket(U, 3) : pxImg(U, 'money', 2),
                      }),
                      U('div', {
                        class: 'gd-item-main',
                        children: [
                          U('b', { children: txt.name }),
                          U('small', { children: txt.desc }),
                          U('div', {
                            class: 'gd-item-tags',
                            children: [
                              U('span', { class: 'gd-price', children: [pxGuildCoin(U, 1), h(item.cost)] }),
                              U('span', {
                                class: 'gd-chip sm',
                                children: t(`Còn ${Math.max(0, maxBuy - bought)}/${maxBuy} tuần`, `${Math.max(0, maxBuy - bought)}/${maxBuy} left/wk`, `Sisa ${Math.max(0, maxBuy - bought)}/${maxBuy}/mg`),
                              }),
                              warnText && U('span', { class: `gd-chip sm ${out ? 'buff' : 'warn'}`, children: warnText }),
                            ],
                          }),
                        ],
                      }),
                      lockedLv
                        ? U('button', { type: 'button', class: 'btn btn-gray tiny', disabled: true, children: t(`Cấp ${reqLv}`, `Lv.${reqLv}`, `Lv.${reqLv}`) })
                        : out
                          ? U('button', { type: 'button', class: 'btn btn-gray tiny', disabled: true, children: t('Hết lượt', 'Maxed', 'Habis') })
                          : lack
                            ? U('button', { type: 'button', class: 'btn btn-gray tiny', disabled: true, children: t('Thiếu xu', 'Low coin', 'Kurang') })
                            : U('button', {
                                type: 'button',
                                class: `btn ${confirmKey === cKey ? 'btn-green' : 'btn-orange'} tiny`,
                                disabled: Boolean(busyKey),
                                onClick: () => handleShopBuy(item.id),
                                children: confirmKey === cKey ? t('Xác nhận đổi', 'Confirm', 'Ya') : t('Đổi', 'Buy', 'Tukar'),
                              }),
                    ],
                  });
                }),
          ],
        }),
        U('div', {
          class: 'gd-foot',
          children: U('div', {
            class: 'gd-foot-row',
            children: [
              U('div', {
                children: [
                  U('b', { children: t('Kiếm thêm xu', 'Earn Guild Coins', 'Cari Koin Grup') }),
                  U('small', {
                    children: t(
                      'Rương tuần: Đồng 50 · Bạc 100 · Vàng 150 · Kim cương 250',
                      'Weekly Chests: Bronze 50 · Silver 100 · Gold 150 · Diamond 250',
                      'Peti: Perunggu 50 · Perak 100 · Emas 150 · Berlian 250'
                    ),
                  }),
                ],
              }),
              U('button', {
                type: 'button',
                class: 'btn btn-blue tiny',
                onClick: () => {
                  H.play('tap');
                  setSubView('main');
                  setTab('week');
                },
                children: t('Xem rương', 'Chests', 'Lihat Peti'),
              }),
            ],
          }),
        }),
      ],
    });
  };

  // ==========================================================================
  // TAB 4: BẢNG TIN (1:1 d1)
  // ==========================================================================
  const renderNewsTab = () => {
    if (!guild || !mine) return null;
    const board = guild.board || null;

    const boardCard =
      editingBoard && isStaff
        ? U('form', {
            class: 'gd-card gd-board edit',
            onSubmit: (e: any) => handleSaveBoard(e, false),
            children: [
              U('h3', {
                children: [
                  pxImg(U, 'bulletin', 2),
                  t('Thông báo cho cả hội', 'Guild Announcement', 'Pengumuman Grup'),
                  U('small', { children: `${boardDraft.length}/${GUILD_BOARD_MAX_LEN}` }),
                ],
              }),
              U('textarea', {
                rows: 5,
                maxLength: GUILD_BOARD_MAX_LEN,
                value: boardDraft,
                placeholder: t(
                  'Ví dụ: Tối nay 21h cả hội cùng làm nhiệm vụ tuần nhé!',
                  'E.g. Let’s finish weekly co-op missions tonight at 9 PM!',
                  'Contoh: Ayo kejar misi mingguan bareng malam ini!'
                ),
                onInput: (e: any) => setBoardDraft(e.target.value),
              }),
              U('div', {
                class: 'gd-board-acts',
                children: [
                  U('button', {
                    type: 'button',
                    class: 'btn btn-gray',
                    onClick: () => setEditingBoard(false),
                    children: t('Huỷ', 'Cancel', 'Batal'),
                  }),
                  board &&
                    U('button', {
                      type: 'button',
                      class: 'btn btn-red',
                      disabled: Boolean(busyKey),
                      onClick: () => handleSaveBoard(null, true),
                      children: [pxImg(U, 'close', 1), t('Gỡ', 'Clear', 'Hapus')],
                    }),
                  U('button', {
                    type: 'submit',
                    class: 'btn btn-green',
                    disabled: Boolean(busyKey),
                    children: [pxImg(U, 'check', 1), busyKey === 'board' ? t('Đang lưu…', 'Saving…', 'Menyimpan…') : t('Ghim thông báo', 'Pin Notice', 'Sematkan')],
                  }),
                ],
              }),
            ],
          })
        : board
          ? U('section', {
              class: 'gd-card gd-board',
              children: [
                U('h3', {
                  children: [
                    pxImg(U, 'bulletin', 2),
                    t('Thông báo của hội', 'Pinned Notice', 'Pengumuman Grup'),
                    U('small', { children: `${board.who || ''} · ${fmtClockDateVn(board.at, lang)}` }),
                  ],
                }),
                U('p', { class: 'gd-board-text', children: board.text }),
                isStaff &&
                  U('div', {
                    class: 'gd-board-acts',
                    children: U('button', {
                      type: 'button',
                      class: 'btn btn-blue tiny',
                      onClick: () => {
                        H.play('tap');
                        setBoardDraft(board.text || '');
                        setEditingBoard(true);
                      },
                      children: t('Sửa thông báo', 'Edit Notice', 'Ubah'),
                    }),
                  }),
              ],
            })
          : U('section', {
              class: 'gd-card gd-board empty',
              children: [
                U('h3', { children: [pxImg(U, 'bulletin', 2), t('Thông báo của hội', 'Pinned Notice', 'Pengumuman Grup')] }),
                U('p', {
                  children: isStaff
                    ? t(
                        'Chưa có thông báo. Viết vài dòng cho cả hội: lịch hoạt động, mục tiêu tuần, nội quy…',
                        'No notice pinned yet. Share schedules, weekly goals, or rules.',
                        'Belum ada pengumuman. Tulis jadwal, target mingguan, atau aturan grup.'
                      )
                    : t('Chủ hội chưa ghim thông báo nào.', 'No notice pinned by Guild Leader yet.', 'Ketua belum menyematkan pengumuman.'),
                }),
                isStaff &&
                  U('div', {
                    class: 'gd-board-acts',
                    children: U('button', {
                      type: 'button',
                      class: 'btn btn-green tiny',
                      onClick: () => {
                        H.play('tap');
                        setBoardDraft('');
                        setEditingBoard(true);
                      },
                      children: t('Viết thông báo', 'Post Notice', 'Tulis Pengumuman'),
                    }),
                  }),
              ],
            });

    const body = [
      boardCard,
      U('div', {
        class: 'gd-chips',
        children: U('span', {
          class: 'gd-chip',
          children: t('Hoạt động của hội · mới nhất ở trên', 'Guild activity · newest on top', 'Aktivitas Grup · terbaru di atas'),
        }),
      }),
      U('div', {
        class: 'gd-chat',
        role: 'log',
        'aria-label': t('Hoạt động của hội', 'Guild activity', 'Aktivitas Grup'),
        children:
          newsRows.length === 0
            ? U('p', {
                class: 'gd-note',
                children: newsLoaded
                  ? t('Chưa có hoạt động nào của hội.', 'No Guild activity yet.', 'Belum ada aktivitas Grup.')
                  : t('Đang tải bảng tin…', 'Loading news…', 'Memuat info…'),
              })
            : newsRows.map((m) =>
                U('div', {
                  key: m.id,
                  class: 'gd-msg sys',
                  children: [
                    U('span', { class: 'av', children: pxImg(U, 'megaphone', 2) }),
                    U('div', {
                      class: 'bub',
                      children: [localizeNewsText(m.text, lang), U('time', { children: fmtClockVn(m.at) })],
                    }),
                  ],
                })
              ),
      }),
    ];

    return renderMemberShell('news', body, null);
  };

  // ==========================================================================
  // TAB 5: CHAT (1:1 o1)
  // ==========================================================================
  const renderChatTab = () => {
    if (!guild || !mine) return null;
    const waitMs = Math.max(0, chatNextSendAt - tickNow);
    const chatLocked = guild.chatEnabled === false && !isStaff;

    const toggleAutoTranslate = () => {
      H.play('tap');
      const next = !chatAutoTr;
      setChatAutoTr(next);
      saveChatAutoTranslatePref(next);
      if (!next) setChatShowOrig({});
    };

    const body = [
      U('div', {
        class: 'gd-chips gd-chat-bar',
        children: [
          U('span', {
            class: 'gd-chip',
            children: t(
              `Kênh riêng của hội · giữ ${GUILD_CHAT_KEEP} tin gần nhất`,
              `Guild channel · keeps last ${GUILD_CHAT_KEEP} messages`,
              `Kanal Grup · simpan ${GUILD_CHAT_KEEP} pesan terakhir`
            ),
          }),
          U('button', {
            type: 'button',
            class: 'gd-tr-btn',
            'aria-pressed': chatAutoTr ? 'true' : 'false',
            title: t(
              'Tự động dịch tin nhắn sang ngôn ngữ đang chọn',
              'Auto-translate messages to current language',
              'Terjemahkan pesan ke bahasa aktif'
            ),
            onClick: toggleAutoTranslate,
            children: chatAutoTr
              ? chatTranslating
                ? t('🌐 Đang dịch…', '🌐 Translating…', '🌐 Menerjemah…')
                : t('✓ Tự động dịch', '✓ Auto-translate', '✓ Terjemah oto')
              : t('🌐 Tự động dịch', '🌐 Auto-translate', '🌐 Terjemah oto'),
          }),
          guild.chatEnabled === false &&
            U('span', { class: 'gd-chip warn', children: t('Chat đang tạm khoá', 'Chat paused by Leader', 'Chat dikunci sementara') }),
          chatErr && U('span', { class: 'gd-chip warn', children: chatErr }),
        ],
      }),
      U('div', {
        class: 'gd-chat',
        role: 'log',
        ref: chatListRef,
        'aria-label': t('Tin nhắn hội', 'Guild messages', 'Pesan Grup'),
        children:
          chatRows.length === 0
            ? U('p', {
                class: 'gd-note',
                children: chatLoaded
                  ? t('Chưa có tin nhắn. Chào cả hội một câu nhé!', 'No messages yet. Say hello to everyone!', 'Belum ada pesan. Sapa teman segrup yuk!')
                  : t('Đang tải tin nhắn…', 'Loading chat…', 'Memuat chat…'),
              })
            : chatRows.map((m) => {
                if (m.kind === 'sys') {
                  return U('div', {
                    key: m.id,
                    class: 'gd-msg sys',
                    children: [
                      U('span', { class: 'av', children: pxImg(U, 'megaphone', 2) }),
                      U('div', { class: 'bub', children: [localizeNewsText(m.text, lang), U('time', { children: fmtClockVn(m.at) })] }),
                    ],
                  });
                }
                const isMe = Boolean(m.me || m.uid === uid);
                const [rLabel, , rCls] = getRoleMeta(m.role, lang);
                const trRes = chatAutoTr ? getCachedChatTranslation(lang, m.text) : null;
                const hasDiffTr = Boolean(trRes && !trRes.same);
                const showingOrig = Boolean(chatShowOrig[m.id]);
                const shownText = hasDiffTr && !showingOrig ? trRes!.translated : m.text;
                const msgColor = m.tagColor || guild.color;
                const msgTag = m.tag || guild.tag;
                const hasBubble = Boolean(m.bubble);
                return U('div', {
                  key: m.id,
                  class: `gd-msg${isMe ? ' me' : ''}`,
                  children: [
                    renderAvatar(U, m.who || '?', { cls: 'av', roleCls: rCls, frameId: m.frame, guildColor: msgColor }),
                    U('div', {
                      class: `bub${hasBubble ? ' gbub' : ''}`,
                      style: hasBubble ? ({ '--g': msgColor } as any) : undefined,
                      children: [
                        U('div', {
                          class: 'who',
                          children: [
                            m.who || t('Chủ tiệm', 'Owner', 'Pemilik'),
                            rLabel && U('span', { class: `gd-badge ${rCls}`, children: rLabel }),
                            m.rankTitle && renderGuildRankTitle(U, m.rankTitle, lang, { sm: true, tag: msgTag }),
                            m.badge && renderShopBadge(U, m.badge, msgColor, lang, { sm: true }),
                            renderTag(U, msgTag, levelInfo.level, msgColor),
                            U('time', { children: fmtClockVn(m.at) }),
                          ],
                        }),
                        U('div', { class: 'gd-tr-text', children: shownText }),
                        hasDiffTr &&
                          U('div', {
                            class: 'gd-tr-meta',
                            children: U('button', {
                              type: 'button',
                              class: 'gd-tr-peek',
                              onClick: () => {
                                H.play('tap');
                                setChatShowOrig((prev: Record<number, boolean>) => ({
                                  ...prev,
                                  [m.id]: !prev[m.id],
                                }));
                              },
                              children: showingOrig
                                ? t('↩ Xem bản dịch', '↩ Show translation', '↩ Lihat terjemahan')
                                : `${(trRes!.srcLang || 'auto').toUpperCase()}→${lang.toUpperCase()} · ${t('Xem gốc', 'Original', 'Lihat asli')}`,
                            }),
                          }),
                      ],
                    }),
                  ],
                });
              }),
      }),
    ];

    const foot = U('form', {
      class: 'gd-composer',
      onSubmit: handleChatSend,
      children: [
        U('textarea', {
          rows: 1,
          maxLength: GUILD_CHAT_MAX_LEN,
          disabled: chatLocked,
          placeholder: chatLocked
            ? t('Chat đang tạm khoá…', 'Chat locked…', 'Chat dikunci…')
            : t('Nhắn cho hội…', 'Message Guild…', 'Tulis pesan…'),
          'aria-label': t('Nhắn cho hội', 'Message Guild', 'Tulis pesan'),
          value: chatInput,
          onInput: (e: any) => setChatInput(e.target.value),
          onKeyDown: (e: any) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleChatSend(e);
            }
          },
        }),
        U('button', {
          class: 'btn btn-green',
          type: 'submit',
          disabled: chatLocked || !chatInput.trim() || waitMs > 500 || busyKey === 'chatSend',
          children:
            busyKey === 'chatSend'
              ? t('Đang gửi…', 'Sending…', 'Kirim…')
              : waitMs > 1000
                ? t(`Chờ ${Math.ceil(waitMs / 1000)}s`, `${Math.ceil(waitMs / 1000)}s`, `${Math.ceil(waitMs / 1000)}s`)
                : t('Gửi', 'Send', 'Kirim'),
        }),
      ],
    });

    return renderMemberShell('chat', body, foot);
  };

  // ==========================================================================
  // MULTI-GUILD LOBBY / FIND GUILD
  // ==========================================================================
  const renderGateOrJoin = () => {
    const joinCheck = evaluateGuildJoinEligibility(shopLevel, shopDay, isAdmin);
    const canJoin = joinCheck.ok;
    const browseHead = U('div', {
      class: 'lb-head',
      children: [
        U('span', { class: 'lb-trophy', children: renderEmblem(U, 'people', '#c7600a', false, 0, lang) }),
        U('div', {
          class: 'lb-titles',
          children: [
            U('small', { children: t('HỘI CHỦ TIỆM', 'SHOP OWNERS GUILD', 'GRUP PEMILIK TOKO') }),
            U('h2', {
              class: 'lb-title',
              children: t('Tìm hội', 'Find Guild', 'Cari Grup'),
            }),
          ],
        }),
        U('button', {
          class: 'pp-x',
          type: 'button',
          'aria-label': t('Đóng', 'Close', 'Tutup'),
          onClick: () => {
            H.play('tap');
            closeGuildModal();
          },
          children: pxImg(U, 'close', 2),
        }),
      ],
    });

    if (!uid) {
      return U('div', {
        class: 'gd',
        children: [
          browseHead,
          U('div', {
            class: 'gd-body',
            children: U('section', {
              class: 'gd-card warn gd-lock',
              children: [
                pxImg(U, 'lock', 3),
                U('div', {
                  children: [
                    U('b', { children: t('Cần đăng nhập tài khoản Cloud', 'Cloud Account Required', 'Perlu Login Akun Cloud') }),
                    U('p', {
                      children: t(
                        'Đăng nhập để tham gia Hội Nhóm, giao lưu Chat Hội và nhận Rương Tuần.',
                        'Sign in to join a Guild, chat with players, and earn Weekly Chests.',
                        'Masuk akun Cloud untuk gabung Grup, chat, dan raih Peti Mingguan.'
                      ),
                    }),
                  ],
                }),
              ],
            }),
          }),
        ],
      });
    }

    const leaveLockRemainMs = !isAdmin ? getLeaveLockRemainMs(data?.leaveLockUntil, tickNow) : 0;

    const introOrLock =
      leaveLockRemainMs > 0
        ? U('section', {
            class: 'gd-card warn gd-lock',
            children: [
              pxImg(U, 'clock', 3),
              U('div', {
                children: [
                  U('b', {
                    children: t(
                      `Đang khóa vào lại hội (${GUILD_LEAVE_LOCK_H} giờ)`,
                      `Rejoin Cooldown (${GUILD_LEAVE_LOCK_H}h)`,
                      `Jeda Gabung Ulang (${GUILD_LEAVE_LOCK_H} jam)`
                    ),
                  }),
                  U('p', {
                    children: t(
                      `Bạn vừa rời hội gần đây. Còn ${fmtCountdownHMS(leaveLockRemainMs, lang)} nữa mới có thể gia nhập, gửi đơn hoặc lập hội mới. Xu hội, khung & huy hiệu đã mua vẫn được giữ nguyên!`,
                      `You recently left a Guild. Wait ${fmtCountdownHMS(leaveLockRemainMs, lang)} to join, apply, or create a Guild. Your Guild coins, frames & badges are safely preserved!`,
                      `Kamu baru saja keluar Grup. Tunggu ${fmtCountdownHMS(leaveLockRemainMs, lang)} untuk gabung atau buat Grup baru. Koin, bingkai & lencana tetap aman!`
                    ),
                  }),
                ],
              }),
            ],
          })
        : canJoin
          ? U('section', {
              class: 'gd-card info',
              'data-guild-tut': 'lobby',
              children: [
                U('h3', {
                  children: [
                    pxImg(U, 'ask', 2),
                    t('Vào hội để làm gì?', 'Why join a Guild?', 'Apa untungnya ikut Grup?'),
                    appliedGuildIds.length > 0 &&
                      U('small', {
                        children: t(
                          `Đang chờ duyệt: ${appliedGuildIds.length}/${GUILD_APPLY_MAX}`,
                          `Pending: ${appliedGuildIds.length}/${GUILD_APPLY_MAX}`,
                          `Menunggu: ${appliedGuildIds.length}/${GUILD_APPLY_MAX}`
                        ),
                      }),
                  ],
                }),
                U('p', {
                  children: t(
                    'Cùng chơi đạt chỉ tiêu tuần để mở 4 rương, lên cấp hội để có buff khách, kiên nhẫn, tốc độ và tiền tip. Mỗi người chỉ ở 1 hội.',
                    'Reach weekly goals together to unlock 4 chests, level up the Guild for guest, patience, prep & tip buffs. One Guild per player.',
                    'Kejar target mingguan bareng utk buka 4 peti, naikkan level Grup utk buff tamu, sabar, cepat & tip. 1 Grup per pemain.'
                  ),
                }),
              ],
            })
          : U('section', {
              class: 'gd-card warn gd-lock',
              'data-guild-tut': 'gate',
              children: [
                pxImg(U, 'lock', 3),
                U('div', {
                  children: [
                    U('b', {
                      children: t(
                        `Gia nhập hội mở ở Cấp ${GUILD_MIN_LEVEL} · Ngày ${GUILD_MIN_DAY}`,
                        `Guild unlocks at Shop Lv.${GUILD_MIN_LEVEL} · Day ${GUILD_MIN_DAY}`,
                        `Grup terbuka di Toko Lv.${GUILD_MIN_LEVEL} · Hari ${GUILD_MIN_DAY}`
                      ),
                    }),
                    U('ul', {
                      class: 'gd-req',
                      children: [
                        U('li', {
                          class: joinCheck.levelOk ? 'ok' : 'no',
                          children: [
                            pxImg(U, joinCheck.levelOk ? 'check' : 'close', 1),
                            ` ${t('Cấp tiệm', 'Shop Lv.', 'Toko Lv.')} ${shopLevel} / ${GUILD_MIN_LEVEL}`,
                          ],
                        }),
                        U('li', {
                          class: joinCheck.dayOk ? 'ok' : 'no',
                          children: [
                            pxImg(U, joinCheck.dayOk ? 'check' : 'close', 1),
                            ` ${t('Ngày game', 'Game Day', 'Hari game')} ${shopDay} / ${GUILD_MIN_DAY}`,
                          ],
                        }),
                      ],
                    }),
                    U('p', {
                      children: t(
                        'Trong lúc chờ, xem các hội đang hoạt động bên dưới.',
                        'Meanwhile, preview active Guilds below.',
                        'Sambil menunggu, lihat Grup aktif di bawah.'
                      ),
                    }),
                  ],
                }),
              ],
            });

    const cleanLobbyQ = lobbyQ.trim();
    const searchRow = U('div', {
      class: 'gd-search',
      children: [
        U('input', {
          type: 'search',
          value: lobbyQ,
          maxLength: 32,
          placeholder: t('Tìm tên hội hoặc nhập [TAG]…', 'Search Guild name or [TAG]…', 'Cari nama Grup atau [TAG]…'),
          'aria-label': t('Tìm hội theo tên hoặc tag', 'Search guilds by name or tag', 'Cari grup'),
          onInput: (e: any) => setLobbyQ(String(e?.target?.value || '')),
        }),
        cleanLobbyQ
          ? U('button', {
              type: 'button',
              class: 'btn btn-gray tiny',
              onClick: () => {
                H.play('tap');
                setLobbyQ('');
                setLobbyList(null);
              },
              children: t('Xoá', 'Clear', 'Hapus'),
            })
          : U('button', {
              type: 'button',
              class: 'btn btn-gray tiny',
              disabled: loading,
              onClick: () => {
                H.play('tap');
                fetchState({ fresh: true });
              },
              children: t('Làm mới', 'Refresh', 'Muat ulang'),
            }),
      ],
    });

    const shownGuilds: GuildDirectoryItem[] = cleanLobbyQ
      ? (lobbyList ?? filterAndSortGuildDirectory(directory, cleanLobbyQ))
      : directory;

    let listSection: any;
    if (errMsg && !data) {
      listSection = U('section', {
        class: 'gd-card warn',
        children: [
          U('p', { children: errMsg }),
          U('button', {
            type: 'button',
            class: 'btn btn-gray tiny',
            onClick: () => fetchState({ fresh: true }),
            children: t('Thử lại', 'Retry', 'Coba lagi'),
          }),
        ],
      });
    } else if ((loading && !data) || (cleanLobbyQ && lobbySearching && !lobbyList)) {
      listSection = U('p', { class: 'gd-note', children: t('Đang tải danh sách hội…', 'Loading Guilds…', 'Memuat daftar Grup…') });
    } else if (shownGuilds.length === 0) {
      listSection = U('section', {
        class: 'gd-card info gd-empty',
        children: [
          U('h3', {
            children: [
              pxImg(U, 'people', 2),
              cleanLobbyQ
                ? t('Không tìm thấy hội phù hợp', 'No Matching Guilds', 'Grup Tidak Ditemukan')
                : t('Chưa có hội nào', 'No Guilds Yet', 'Belum Ada Grup'),
            ],
          }),
          U('p', {
            children: cleanLobbyQ
              ? t(
                  `Không có hội nào khớp với "${cleanLobbyQ}". Hãy thử tìm theo Tag viết hoa hoặc lập hội mới bên dưới!`,
                  `No Guild matches "${cleanLobbyQ}". Try another Tag or create your own Guild below!`,
                  `Tidak ada Grup yang cocok dengan "${cleanLobbyQ}". Coba Tag lain atau buat Grupmu sendiri!`
                )
              : t(
                  'Chưa có hội nào trên máy chủ: bấm "Lập hội" bên dưới để trở thành Chủ hội đầu tiên rồi mời bạn bè cùng chơi!',
                  'No Guilds on the server yet: tap "Create Guild" below to start the first Guild and invite friends!',
                  'Belum ada Grup di server: tekan "Buat Grup" di bawah untuk menjadi Ketua pertama!'
                ),
          }),
        ],
      });
    } else {
      let tutAssigned = false;
      listSection = shownGuilds.map((g) => {
        const slots = Math.max(1, Number(g.slots) || getGuildMaxMembers(g.level || 1));
        const memCount = Math.max(0, Number(g.members) || 0);
        const isFull = memCount >= slots;
        const isApplied = appliedSet.has(g.id);
        const atApplyMax = appliedGuildIds.length >= GUILD_APPLY_MAX;
        const canGiveTut = !tutAssigned && canJoin && leaveLockRemainMs <= 0 && !isApplied && !isFull;
        if (canGiveTut) tutAssigned = true;

        const actionBtn = !canJoin
          ? U('button', {
              type: 'button',
              class: 'btn btn-gray tiny',
              disabled: true,
              children: !joinCheck.levelOk
                ? t(`Cấp ${GUILD_MIN_LEVEL}`, `Lv.${GUILD_MIN_LEVEL}`, `Lv.${GUILD_MIN_LEVEL}`)
                : t(`Ngày ${GUILD_MIN_DAY}`, `Day ${GUILD_MIN_DAY}`, `Hari ${GUILD_MIN_DAY}`),
            })
          : leaveLockRemainMs > 0
            ? U('button', { type: 'button', class: 'btn btn-gray tiny', disabled: true, children: fmtCountdownText(leaveLockRemainMs, lang) })
            : isApplied
              ? U('button', {
                  type: 'button',
                  class: 'btn btn-gray tiny',
                  disabled: Boolean(busyKey),
                  onClick: () => handleCancelApp(g.id),
                  children: busyKey === `cancelApp:${g.id}` ? t('Đang huỷ…', 'Cancelling…', 'Batal…') : t('Huỷ đơn', 'Cancel', 'Batal'),
                })
              : isFull
                ? U('button', { type: 'button', class: 'btn btn-gray tiny', disabled: true, children: t('Đủ người', 'Full', 'Penuh') })
                : g.mode === 'open'
                  ? U('button', {
                      type: 'button',
                      class: 'btn btn-green tiny',
                      'data-guild-tut': canGiveTut ? 'join' : undefined,
                      'data-guild-mode': 'open',
                      disabled: Boolean(busyKey),
                      onClick: () => handleJoin(g),
                      children: busyKey === `join:${g.id}` ? t('Đang vào…', 'Joining…', 'Masuk…') : t('Vào hội', 'Join', 'Gabung'),
                    })
                  : U('button', {
                      type: 'button',
                      class: 'btn btn-blue tiny',
                      'data-guild-tut': canGiveTut ? 'join' : undefined,
                      'data-guild-mode': 'apply',
                      disabled: Boolean(busyKey) || atApplyMax,
                      onClick: () => handleJoin(g),
                      children:
                        busyKey === `join:${g.id}`
                          ? t('Đang gửi…', 'Sending…', 'Kirim…')
                          : atApplyMax
                            ? t(`Đủ ${GUILD_APPLY_MAX} đơn`, `Max ${GUILD_APPLY_MAX}`, `Maks ${GUILD_APPLY_MAX}`)
                            : t('Xin vào', 'Apply', 'Daftar'),
                    });

        const statusText = isApplied
          ? t('Đã gửi đơn, chờ duyệt', 'Pending approval', 'Menunggu izin')
          : g.mode === 'open'
            ? t('Vào tự do', 'Open join', 'Bebas masuk')
            : t('Cần duyệt', 'Approval required', 'Perlu izin');

        return U('div', {
          key: g.id,
          class: 'gd-guild',
          children: [
            renderEmblem(U, g.icon, g.color, true, g.level || 1, lang),
            U('div', {
              class: 'gd-main',
              children: [
                U('strong', {
                  children: [g.name, ' ', renderTag(U, g.tag, g.level || 1, g.color)],
                }),
                U('small', {
                  children: [
                    pxImg(U, 'people', 1),
                    t(
                      ` ${memCount}/${slots} · cấp hội ${g.level || 1} · ${h(g.weekPts || 0)} điểm tuần`,
                      ` ${memCount}/${slots} · Guild Lv.${g.level || 1} · ${h(g.weekPts || 0)} wk pts`,
                      ` ${memCount}/${slots} · Grup Lv.${g.level || 1} · ${h(g.weekPts || 0)} poin`
                    ),
                  ],
                }),
                U('small', {
                  children: `${statusText}${g.desc ? ` · ${g.desc}` : ''}`,
                }),
              ],
            }),
            actionBtn,
          ],
        });
      });
    }

    const canOpenCreate = (isAdmin || shopLevel >= GUILD_CREATE_LEVEL) && leaveLockRemainMs <= 0;
    const footRow = U('div', {
      class: 'gd-foot-row',
      children: [
        U('div', {
          children: [
            U('b', { children: t('Lập hội riêng', 'Create Own Guild', 'Buat Grup Sendiri') }),
            U('small', {
              children: isAdmin
                ? t(
                    `Chủ tiệm cấp ${GUILD_CREATE_LEVEL}+ (${P(GUILD_CREATE_COST)}) · Admin được miễn phí`,
                    `Shop Lv.${GUILD_CREATE_LEVEL}+ (${P(GUILD_CREATE_COST)}) · Admin free`,
                    `Toko Lv.${GUILD_CREATE_LEVEL}+ (${P(GUILD_CREATE_COST)}) · Gratis Admin`
                  )
                : t(
                    `Cần cấp tiệm ${GUILD_CREATE_LEVEL} · phí ${P(GUILD_CREATE_COST)} · bạn đang cấp ${shopLevel}`,
                    `Requires Shop Lv.${GUILD_CREATE_LEVEL} · fee ${P(GUILD_CREATE_COST)} · your Lv.${shopLevel}`,
                    `Perlu Toko Lv.${GUILD_CREATE_LEVEL} · biaya ${P(GUILD_CREATE_COST)} · levelmu ${shopLevel}`
                  ),
            }),
          ],
        }),
        U('button', {
          type: 'button',
          class: `btn ${canOpenCreate ? 'btn-orange' : 'btn-gray'} tiny`,
          disabled: !canOpenCreate,
          onClick: () => {
            H.play('tap');
            setSubView('create');
          },
          children: canOpenCreate
            ? t('Lập hội', 'Create', 'Buat Grup')
            : [pxImg(U, 'lock', 1), ' ', leaveLockRemainMs > 0 ? t('Đang khóa', 'Locked', 'Terkunci') : t(`Cấp ${GUILD_CREATE_LEVEL}`, `Lv.${GUILD_CREATE_LEVEL}`, `Lv.${GUILD_CREATE_LEVEL}`)],
        }),
      ],
    });

    const pendingRewardBanner =
      claimableWeeks.length > 0 || claimableRankWeeks.length > 0
        ? U('section', {
            class: 'gd-card info',
            style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' },
            children: [
              U('div', {
                children: [
                  U('b', {
                    children: t(
                      `Bạn có ${claimableWeeks.length + claimableRankWeeks.length} phần quà Hội tuần trước chưa nhận!`,
                      `You have ${claimableWeeks.length + claimableRankWeeks.length} unclaimed Guild reward(s) from previous weeks!`,
                      `Kamu punya ${claimableWeeks.length + claimableRankWeeks.length} hadiah Grup minggu lalu yang belum diklaim!`
                    ),
                  }),
                  U('p', {
                    style: { margin: '2px 0 0' },
                    children: t(
                      'Quà rương tuần và thưởng Top BXH vẫn nhận được ngay cả khi bạn đã rời hội.',
                      'Weekly chests and Rank rewards can still be claimed even after leaving a Guild.',
                      'Peti mingguan dan hadiah Top tetap bisa diklaim meski sudah keluar Grup.'
                    ),
                  }),
                ],
              }),
              U('button', {
                type: 'button',
                class: 'btn btn-green tiny',
                onClick: () => {
                  H.play('tap');
                  setClaimDismissed(false);
                },
                children: t('Nhận quà', 'Claim', 'Klaim'),
              }),
            ],
          })
        : null;

    return U('div', {
      class: 'gd',
      children: [
        browseHead,
        U('div', {
          class: 'gd-body',
          children: [pendingRewardBanner, introOrLock, searchRow, listSection],
        }),
        U('div', {
          class: 'gd-foot',
          children: footRow,
        }),
      ],
    });
  };

  // ==========================================================================
  // MODAL NHẬN THƯỞNG TUẦN TRƯỚC (RƯƠNG HỘI / TOP 1-10)
  // ==========================================================================
  const renderClaimModal = () => {
    if (claimDismissed || subView !== 'main' || showIntroModal) return null;
    if (!uid) return null;
    const cw = claimableWeeks[0] || null;
    const rw = !cw ? claimableRankWeeks[0] || null : null;
    if (!cw && !rw) return null;

    if (cw) {
      const chestLbl = getChestLabel(cw.chestId, cw.chestName, lang);
      const claimBusy = busyKey === `claim:${cw.weekKey}:${cw.chestId}`;
      const cwGuildName = cw.guildName || guild?.name || t('Hội cũ', 'Former Guild', 'Grup lama');
      const cwGuildTag = cw.guildTag || guild?.tag || '';
      return U('div', {
        class: 'lb-help-backdrop',
        style: { zIndex: 1200 },
        onClick: (e: any) => {
          if (e.target === e.currentTarget) setClaimDismissed(true);
        },
        children: U('div', {
          class: 'modal gd-claim',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': t('Nhận quà rương tuần trước', 'Claim Last Week Chest', 'Klaim Peti Minggu Lalu'),
          children: [
            U('div', {
              class: 'lb-head',
              children: [
                U('span', { class: 'lb-trophy', children: U('img', { src: chestSpriteUrl(cw.chestId, 2, true), alt: '', style: { height: '28px', imageRendering: 'pixelated' } }) }),
                U('div', {
                  class: 'lb-titles',
                  children: [
                    U('small', { children: cwGuildTag ? `${cwGuildName} [${cwGuildTag}]` : cwGuildName }),
                    U('h2', { class: 'lb-title', children: t('Quà Rương Tuần Trước!', 'Last Week Chest!', 'Peti Minggu Lalu!') }),
                  ],
                }),
                U('button', {
                  class: 'pp-x',
                  type: 'button',
                  'aria-label': t('Để sau', 'Later', 'Nanti'),
                  onClick: () => {
                    H.play('tap');
                    setClaimDismissed(true);
                  },
                  children: pxImg(U, 'close', 2),
                }),
              ],
            }),
            U('div', {
              class: 'gd-body',
              style: { alignItems: 'center', textAlign: 'center' },
              children: [
                U('img', {
                  class: 'big',
                  src: chestSpriteUrl(cw.chestId, 4, true),
                  alt: chestLbl,
                  draggable: false,
                }),
                U('b', {
                  style: { fontSize: '18px', color: '#7a3b00' },
                  children: `${chestLbl} · ${cw.weekKey}`,
                }),
                U('p', {
                  class: 'gd-note',
                  style: { margin: '0' },
                  children: t(
                    `Tuần trước hội đạt ${h(cw.guildPts)} điểm · bạn đóng góp ${h(cw.myPts)} điểm.`,
                    `Last week Guild scored ${h(cw.guildPts)} pts · you contributed ${h(cw.myPts)} pts.`,
                    `Minggu lalu Grup meraih ${h(cw.guildPts)} poin · kontribusimu ${h(cw.myPts)} poin.`
                  ),
                }),
                U('div', {
                  class: 'gd-loot',
                  style: { width: '100%' },
                  children: [
                    cw.reward.money > 0 && U('div', { children: [pxImg(U, 'money', 2), U('span', { children: `+${P(cw.reward.money)}` })] }),
                    cw.reward.fruit > 0 && U('div', { children: [pxTicket(U, 2), U('span', { children: `+${h(cw.reward.fruit)} ${t('Vé Fruit', 'Tix', 'Tiket')}` })] }),
                    cw.reward.coins > 0 && U('div', { class: 'gold', children: [pxGuildCoin(U, 2), U('span', { children: `+${h(cw.reward.coins)} ${t('xu hội', 'coins', 'koin')}` })] }),
                  ],
                }),
                U('div', {
                  style: { display: 'flex', gap: '8px', width: '100%', marginTop: '6px' },
                  children: [
                    U('button', {
                      type: 'button',
                      class: 'btn btn-gray',
                      style: { flex: '0 0 auto' },
                      onClick: () => {
                        H.play('tap');
                        setClaimDismissed(true);
                      },
                      children: t('Để sau', 'Later', 'Nanti'),
                    }),
                    U('button', {
                      type: 'button',
                      class: 'btn btn-green',
                      style: { flex: '1' },
                      disabled: Boolean(busyKey),
                      onClick: () => handleClaimChest(cw.weekKey, cw.chestId),
                      children: claimBusy ? t('Đang nhận…', 'Claiming…', 'Mengklaim…') : t('NHẬN QUÀ NGAY', 'CLAIM NOW', 'KLAIM SEKARANG'),
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      });
    }

    if (rw) {
      const claimBusy = busyKey === `claimRank:${rw.weekKey}`;
      const rwGuildName = rw.guildName || guild?.name || t('Hội cũ', 'Former Guild', 'Grup lama');
      const rwGuildTag = rw.guildTag || guild?.tag || '';
      return U('div', {
        class: 'lb-help-backdrop',
        style: { zIndex: 1200 },
        onClick: (e: any) => {
          if (e.target === e.currentTarget) setClaimDismissed(true);
        },
        children: U('div', {
          class: 'modal gd-claim',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': t('Nhận thưởng Top Hội tuần trước', 'Claim Guild Rank Reward', 'Klaim Hadiah Top Grup'),
          children: [
            U('div', {
              class: 'lb-head',
              children: [
                U('span', { class: 'lb-trophy', children: U('img', { src: trophySpriteUrl(rw.rank, 2), alt: `#${rw.rank}`, style: { height: '28px', imageRendering: 'pixelated' } }) }),
                U('div', {
                  class: 'lb-titles',
                  children: [
                    U('small', { children: rwGuildTag ? `${rwGuildName} [${rwGuildTag}]` : rwGuildName }),
                    U('h2', { class: 'lb-title', children: t(`Thưởng Hạng #${rw.rank} Hội!`, `Guild Rank #${rw.rank} Reward!`, `Hadiah Juara #${rw.rank}!`) }),
                  ],
                }),
                U('button', {
                  class: 'pp-x',
                  type: 'button',
                  'aria-label': t('Để sau', 'Later', 'Nanti'),
                  onClick: () => {
                    H.play('tap');
                    setClaimDismissed(true);
                  },
                  children: pxImg(U, 'close', 2),
                }),
              ],
            }),
            U('div', {
              class: 'gd-body',
              style: { alignItems: 'center', textAlign: 'center' },
              children: [
                U('img', {
                  class: 'big',
                  src: trophySpriteUrl(rw.rank, 4),
                  alt: `#${rw.rank}`,
                  draggable: false,
                }),
                U('b', {
                  style: { fontSize: '18px', color: '#7a3b00' },
                  children: t(
                    `Hội đạt Hạng #${rw.rank} tuần ${rw.weekKey}!`,
                    `Guild ranked #${rw.rank} in ${rw.weekKey}!`,
                    `Grup meraih #${rw.rank} di ${rw.weekKey}!`
                  ),
                }),
                U('div', {
                  class: 'gd-loot',
                  style: { width: '100%' },
                  children: [
                    U('div', { class: 'gold', children: [pxGuildCoin(U, 2), U('span', { children: `+${h(rw.coins)} ${t('xu hội', 'coins', 'koin')}` })] }),
                  ],
                }),
                rw.title &&
                  U('div', {
                    class: 'gd-title-won',
                    children: [
                      U('small', { children: t('Danh hiệu 1 tuần mở khóa:', '1-Week Title Unlocked:', 'Gelar 1 Minggu Terbuka:') }),
                      renderGuildRankTitle(U, rw.title, lang, { tag: rwGuildTag }),
                    ],
                  }),
                U('div', {
                  style: { display: 'flex', gap: '8px', width: '100%', marginTop: '6px' },
                  children: [
                    U('button', {
                      type: 'button',
                      class: 'btn btn-gray',
                      style: { flex: '0 0 auto' },
                      onClick: () => {
                        H.play('tap');
                        setClaimDismissed(true);
                      },
                      children: t('Để sau', 'Later', 'Nanti'),
                    }),
                    U('button', {
                      type: 'button',
                      class: 'btn btn-green',
                      style: { flex: '1' },
                      disabled: Boolean(busyKey),
                      onClick: () => handleClaimRank(rw.weekKey),
                      children: claimBusy ? t('Đang nhận…', 'Claiming…', 'Mengklaim…') : t('NHẬN THƯỞNG NGAY', 'CLAIM REWARD', 'KLAIM HADIAH'),
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      });
    }
    return null;
  };

  // ==========================================================================
  // MODAL GIỚI THIỆU QUỸ & KỸ NĂNG HỘI (4 TRANG)
  // ==========================================================================
  const renderIntroModal = () => {
    if (!showIntroModal) return null;
    const cancelRefundPct = Math.round(GUILD_CANCEL_REFUND * 100);
    const maxPerkVal = (id: GuildPerkId) => {
      const p = GUILD_PERKS.find((x) => x.id === id);
      return p ? p.values[p.values.length - 1] : 0;
    };
    const introSkillTiles: Array<[string, string, string]> = [
      ['icedtea', t('Trà đá', 'Iced tea', 'Es teh'), t(`tới +${maxPerkVal('cool')}%`, `up to +${maxPerkVal('cool')}%`, `hingga +${maxPerkVal('cool')}%`)],
      ['bolt', t('Tiền điện', 'Utilities', 'Listrik'), t(`tới −${maxPerkVal('fixed')}%`, `up to −${maxPerkVal('fixed')}%`, `hingga −${maxPerkVal('fixed')}%`)],
      ['receipt', t('Thuế', 'Tax', 'Pajak'), t(`tới −${maxPerkVal('tax')}%`, `up to −${maxPerkVal('tax')}%`, `hingga −${maxPerkVal('tax')}%`)],
      ['people', t('Khách', 'Guests', 'Tamu'), t(`tới +${maxPerkVal('customers')}%`, `up to +${maxPerkVal('customers')}%`, `hingga +${maxPerkVal('customers')}%`)],
      ['money', t('Doanh thu', 'Revenue', 'Omzet'), t(`tới +${maxPerkVal('rev')}%`, `up to +${maxPerkVal('rev')}%`, `hingga +${maxPerkVal('rev')}%`)],
      ['craft_cup', t('Chất lượng', 'Quality', 'Kualitas'), t(`tới +${maxPerkVal('quality')}%`, `up to +${maxPerkVal('quality')}%`, `hingga +${maxPerkVal('quality')}%`)],
    ];
    const timeSteps: Array<[string, string, number]> = [
      ['30', t('phút', 'min', 'mnt'), 1],
      ['1', t('giờ', 'hr', 'jam'), 2],
      ['2', t('giờ', 'hr', 'jam'), 4],
      ['5', t('giờ', 'hr', 'jam'), 7],
      ['12', t('giờ', 'hr', 'jam'), 10],
    ];
    const pages = [
      {
        kick: t('Mới · 1/4', 'New · 1/4', 'Baru · 1/4'),
        title: t('Quỹ Hội: cả hội góp chung', 'Guild Fund: everyone pitches in', 'Kas Grup: urunan bersama'),
        stage: U('div', {
          class: 'in-fund',
          children: [
            U('div', {
              class: 'stack',
              children: [pxTicket(U, 2), U('b', { children: h(14250) })],
            }),
            U('div', {
              class: 'who',
              children: [
                U('span', { children: ['T', U('i', { children: `+${h(2400)}` })] }),
                U('span', { children: ['M', U('i', { children: `+${h(1900)}` })] }),
                U('span', { children: ['B', U('i', { children: `+${h(1100)}` })] }),
              ],
            }),
          ],
        }),
        lines: [
          lang === 'en'
            ? ['Everyone donates ', U('b', { children: 'fruit' }), ' to the shared fund, up to ', U('b', { children: `${h(GUILD_WEEKLY_FUND_CAP)}/week` }), '. Everyone sees the balance and who donated.']
            : lang === 'id'
              ? ['Setiap orang menyumbang ', U('b', { children: 'fruit' }), ' ke kas bersama, maks. ', U('b', { children: `${h(GUILD_WEEKLY_FUND_CAP)}/minggu` }), '. Semua bisa lihat saldo dan penyumbang.']
              : ['Mỗi người góp ', U('b', { children: 'fruit' }), ' vào quỹ chung, tối đa ', U('b', { children: `${h(GUILD_WEEKLY_FUND_CAP)}/tuần` }), '. Ai cũng thấy số dư và ai góp.'],
          lang === 'en'
            ? ['The fund ', U('b', { children: 'cannot be withdrawn' }), ': only the Leader spends it to buy skills for the whole Guild.']
            : lang === 'id'
              ? ['Kas ', U('b', { children: 'tidak bisa ditarik' }), ': hanya Ketua yang memakainya untuk membeli skill seluruh Grup.']
              : ['Quỹ ', U('b', { children: 'không ai rút được' }), ': chỉ Chủ hội dùng để mua kỹ năng cho cả hội.'],
          [
            t(
              'Tách riêng với donate EXP cũ, hai bên không ảnh hưởng nhau.',
              'Separate from the old EXP donate—neither side affects the other.',
              'Terpisah dari donasi EXP lama, keduanya tidak saling memengaruhi.'
            ),
          ],
        ],
      },
      {
        kick: t('Mới · 2/4', 'New · 2/4', 'Baru · 2/4'),
        title: t('Kỹ năng Hội: buff trực tiếp', 'Guild Skills: direct buffs', 'Skill Grup: buff langsung'),
        stage: U('div', {
          class: 'in-skills',
          children: introSkillTiles.map(([ico, lbl, val], idx) =>
            U('div', {
              key: idx,
              class: 't',
              children: [pxImg(U, ico, 2), U('span', { children: lbl }), U('em', { children: val })],
            })
          ),
        }),
        lines: [
          [
            t(
              'Nhiều kỹ năng: độ mát, giảm tiền điện, giảm thuế thu nhập, thêm khách, doanh thu, EXP, danh vọng mỗi ngày…',
              'Many skills: cooling, lower utilities, lower income tax, more guests, revenue, EXP, daily reputation…',
              'Banyak skill: kesejukan, hemat listrik, potongan pajak, tambah tamu, omzet, EXP, reputasi harian…'
            ),
          ],
          lang === 'en'
            ? ['Each skill has ', U('b', { children: '10 tiers' }), '—higher tiers are stronger, cost more, and take longer. Eligible members get buffs immediately.']
            : lang === 'id'
              ? ['Tiap skill punya ', U('b', { children: '10 tingkat' }), ', makin tinggi makin kuat, mahal, dan lama. Anggota memenuhi syarat langsung dapat buff.']
              : ['Mỗi kỹ năng có ', U('b', { children: '10 bậc' }), ', bậc càng cao càng mạnh, càng đắt và càng lâu. Thành viên đủ điều kiện hưởng buff ngay.'],
          lang === 'en'
            ? ['Plus ', U('b', { children: 'Golden Hour' }), ': the Leader schedules a slot and everyone online on time gets extra guests and higher tips.']
            : lang === 'id'
              ? ['Ada juga ', U('b', { children: 'Jam Emas' }), ': Ketua atur jadwal, semua yang masuk tepat waktu dapat tamu ramai dan tip besar.']
              : ['Có thêm ', U('b', { children: 'Giờ Vàng' }), ': Chủ hội hẹn giờ, cả hội vào đúng giờ được khách đông và tip cao.'],
          lang === 'en'
            ? ['Note: Guild buffs apply to ', U('b', { children: 'both shops' }), ' (Main & Branch 2); Good Word grants reputation once/day and Guild Accountant cuts the shared tax bill.']
            : lang === 'id'
              ? ['Catatan: Buff Grup aktif di ', U('b', { children: 'kedua toko' }), ' (Toko Utama & Cabang 2); Nama Harum tambah reputasi 1x/hari dan Akuntan Grup memotong pajak gabungan.']
              : ['Lưu ý: Các buff hội đều hoạt động ở ', U('b', { children: 'cả 2 tiệm' }), ' (Tiệm chính & Chi nhánh 2); Tiếng Lành Đồn Xa cộng uy tín 1 lần/ngày và Kế Toán Hội giảm trên thuế gộp chung.'],
        ],
      },
      {
        kick: t('Mới · 3/4', 'New · 3/4', 'Baru · 3/4'),
        title: t('Xây theo giờ thật', 'Built in real time', 'Dibangun waktu nyata'),
        stage: U('div', {
          class: 'in-time',
          children: [
            U('div', {
              class: 'steps',
              children: timeSteps.map(([num, unit, tier]) =>
                U('div', {
                  key: tier,
                  children: [
                    num,
                    U('b', { children: unit }),
                    U('span', {
                      style: { fontSize: '9px', color: '#c9b6e4' },
                      children: t(`bậc ${tier}`, `tier ${tier}`, `lv ${tier}`),
                    }),
                  ],
                })
              ),
            }),
            renderBar(U, 62, 100, 'green'),
            U('small', {
              children: t(
                'Đồng hồ chạy cả khi bạn offline',
                'Timer keeps running even while you are offline',
                'Timer tetap berjalan meski kamu offline'
              ),
            }),
          ],
        }),
        lines: [
          lang === 'en'
            ? ['Starting deducts from the fund right away, then takes ', U('b', { children: '30 minutes to 12 hours' }), ' depending on tier.']
            : lang === 'id'
              ? ['Mulai bangun langsung potong kas, lalu tunggu ', U('b', { children: '30 menit hingga 12 jam' }), ' sesuai tingkat.']
              : ['Khởi công là trừ quỹ ngay, rồi chờ ', U('b', { children: '30 phút đến 12 giờ' }), ' tùy bậc.'],
          lang === 'en'
            ? ['Canceling within the first ', U('b', { children: `${GUILD_CANCEL_FREE_MIN} minutes` }), ` refunds 100% of the fund, then ${cancelRefundPct}%.`]
            : lang === 'id'
              ? ['Batal dalam ', U('b', { children: `${GUILD_CANCEL_FREE_MIN} menit` }), ` pertama kembali 100% kas, setelahnya ${cancelRefundPct}%.`]
              : ['Hủy trong ', U('b', { children: `${GUILD_CANCEL_FREE_MIN} phút` }), ` đầu hoàn 100% quỹ, sau đó hoàn ${cancelRefundPct}%.`],
          lang === 'en'
            ? ['A Guild can only ', U('b', { children: 'activate a few skills at once' }), ': 2 slots at Lv.1, up to 8 slots at Lv.10. Pick what fits your Guild.']
            : lang === 'id'
              ? ['Grup hanya bisa ', U('b', { children: 'mengaktifkan beberapa skill sekaligus' }), ': 2 slot di Lv.1, hingga 8 slot di Lv.10. Pilih yang cocok.']
              : ['Hội chỉ ', U('b', { children: 'bật được vài kỹ năng cùng lúc' }), ': 2 ô ở cấp 1, lên tới 8 ô ở cấp 10. Chọn kỹ năng hợp lối chơi của hội.'],
        ],
      },
      {
        kick: t('Mới · 4/4', 'New · 4/4', 'Baru · 4/4'),
        title: t('Ai làm gì, ai được hưởng', 'Who does what, who benefits', 'Peran & syarat buff'),
        stage: U('div', {
          class: 'in-roles',
          children: [
            U('div', {
              class: 'r',
              children: [
                pxImg(U, 'crown', 2),
                U('b', { children: t('Chủ hội', 'Leader', 'Ketua') }),
                t('mua, nâng cấp, bật/tắt', 'buy, upgrade, toggle', 'beli, upgrade, atur'),
              ],
            }),
            U('div', {
              class: 'r',
              children: [
                pxImg(U, 'star', 2),
                U('b', { children: t('Phó hội', 'Vice', 'Wakil') }),
                t('đề xuất kỹ năng', 'suggest skills', 'usulkan skill'),
              ],
            }),
            U('div', {
              class: 'r',
              children: [
                pxImg(U, 'people', 2),
                U('b', { children: t('Thành viên', 'Members', 'Anggota') }),
                t('góp quỹ, bình chọn', 'donate, vote', 'sumbang, pilih'),
              ],
            }),
          ],
        }),
        lines: [
          lang === 'en'
            ? ['Leader decides; Vice proposes; members ', U('b', { children: 'vote' }), ' (non-binding).']
            : lang === 'id'
              ? ['Ketua memutuskan; Wakil mengusulkan; anggota ', U('b', { children: 'memberi suara' }), ' (tidak mengikat).']
              : ['Chủ hội quyết định; Phó hội đề xuất; thành viên ', U('b', { children: 'bình chọn' }), ' (không ràng buộc).'],
          lang === 'en'
            ? ['Get buffs right upon joining; from week 2 onward you need ', U('b', { children: `${GUILD_MIN_CHEST_PTS} points` }), ' last week, same as Guild level buffs.']
            : lang === 'id'
              ? ['Langsung dapat buff saat gabung; mulai minggu kedua perlu ', U('b', { children: `${GUILD_MIN_CHEST_PTS} poin` }), ' minggu lalu, sama seperti buff level grup.']
              : ['Hưởng buff ngay khi vào hội; từ tuần thứ hai cần tuần trước đạt ', U('b', { children: `${GUILD_MIN_CHEST_PTS} điểm` }), ', giống buff cấp hội.'],
          lang === 'en'
            ? ['Review anytime via the ', U('b', { children: '?' }), ' button in the Growth tab.']
            : lang === 'id'
              ? ['Lihat lagi kapan saja lewat tombol ', U('b', { children: '?' }), ' di tab Perkembangan.']
              : ['Xem lại bất cứ lúc nào bằng nút ', U('b', { children: '?' }), ' trong mục Phát triển.'],
        ],
      },
    ];
    const safeIdx = Math.max(0, Math.min(pages.length - 1, introPage));
    const cur = pages[safeIdx];
    const isLast = safeIdx === pages.length - 1;

    return U('div', {
      class: 'lb-help-backdrop',
      style: { zIndex: 1210 },
      onClick: (e: any) => {
        if (e.target === e.currentTarget) dismissIntroModal();
      },
      children: U('div', {
        class: 'modal in-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'in-title',
        children: U('div', {
          class: 'in-card',
          children: [
            U('div', {
              class: 'in-head',
              children: [
                U('span', { class: 'in-new', children: t('MỚI', 'NEW', 'BARU') }),
                U('h2', { id: 'in-title', children: cur.title }),
                U('button', {
                  type: 'button',
                  class: 'in-skip',
                  onClick: () => dismissIntroModal(),
                  children: isLast ? t('Đóng', 'Close', 'Tutup') : t('Bỏ qua', 'Skip', 'Lewati'),
                }),
              ],
            }),
            U('div', {
              class: 'in-stage',
              'aria-hidden': 'true',
              children: U('div', { class: 'in-slide', children: cur.stage }),
            }),
            U('div', {
              class: 'in-body',
              children: [
                U('p', { class: 'in-kick', children: cur.kick }),
                U('ul', {
                  children: cur.lines.map((line, i) =>
                    U('li', {
                      key: i,
                      children: U('span', { children: line }),
                    })
                  ),
                }),
              ],
            }),
            U('div', {
              class: 'in-foot',
              children: [
                U('div', {
                  class: 'in-dots',
                  children: pages.map((pg, idx) =>
                    U('button', {
                      key: idx,
                      type: 'button',
                      'aria-current': idx === safeIdx ? 'true' : undefined,
                      'aria-label': t(`Trang ${idx + 1}: ${pg.title}`, `Slide ${idx + 1}: ${pg.title}`, `Halaman ${idx + 1}: ${pg.title}`),
                      onClick: () => {
                        H.play('tap');
                        setIntroPage(idx);
                      },
                    })
                  ),
                }),
                U('div', {
                  class: 'in-btns',
                  children: [
                    safeIdx > 0 &&
                      U('button', {
                        type: 'button',
                        class: 'btn btn-gray',
                        onClick: () => {
                          H.play('tap');
                          setIntroPage(safeIdx - 1);
                        },
                        children: t('‹ Trước', '‹ Back', '‹ Sebelum'),
                      }),
                    U('button', {
                      type: 'button',
                      class: `btn ${isLast ? 'btn-orange' : 'btn-green'}`,
                      onClick: () => {
                        if (isLast) {
                          dismissIntroModal();
                          if (data?.mine) {
                            setSubView('main');
                            setDevSub('fund');
                            modalState = { ...modalState, tab: 'levels' };
                            emitModalState();
                          }
                        } else {
                          H.play('tap');
                          setIntroPage(safeIdx + 1);
                        }
                      },
                      children: isLast
                        ? [pxTicket(U, 1), ' ', t('Vào xem Quỹ Hội', 'Open Guild Fund', 'Lihat Kas Grup')]
                        : t('Tiếp ›', 'Next ›', 'Lanjut ›'),
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      }),
    });
  };

  let content: any;
  if (!uid) {
    content = renderGateOrJoin();
  } else if (!data?.exists || !data?.mine) {
    if (subView === 'create') {
      content = renderCreateForm();
    } else {
      content = renderGateOrJoin();
    }
  } else if (subView === 'settings' && canOpenGuildSettings(isAdmin, Boolean(guild), isLeader)) {
    content = renderSettingsView();
  } else if (subView === 'rename' && isLeader) {
    content = renderRenameForm();
  } else if (subView === 'shop') {
    content = renderShopView();
  } else if (mState.tab === 'week') {
    content = renderWeekTab();
  } else if (mState.tab === 'members') {
    content = renderMembersTab();
  } else if (mState.tab === 'levels') {
    content = renderDevTab();
  } else if (mState.tab === 'news') {
    content = renderNewsTab();
  } else {
    content = renderChatTab();
  }

  return U('div', {
    class: 'ttc-gd-root',
    onClick: (e: any) => {
      if (e.target === e.currentTarget) {
        H.play('tap');
        closeGuildModal();
      }
    },
    children: [
      U('div', {
        class: 'modal gd-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': guild?.name || t('Hội Chủ Tiệm', 'Shop Owners Guild', 'Grup Pemilik Toko'),
        children: content,
      }),
      showIntroModal && renderIntroModal(),
      renderClaimModal(),
    ],
  });
}

// ============================================================================
// EMBEDDED BXH HỘI CHO BẢNG XẾP HẠNG CHUNG
// ============================================================================
export function GuildLeaderboardEmbed(rt: {
  U: any;
  I: any;
  qf: any;
  H?: { play: (id: string) => void };
  lang?: string;
  helpSignal?: number;
  onOpenGuild?: () => void;
}) {
  const { U, I, qf, H } = rt;
  const lang: GuildLang = normalizeGuildLang(rt.lang || getFallbackGuildLang());
  const t = (vi: string, en: string, id: string) => pick3(lang, vi, en, id);
  const h = (n: number) => Math.floor(Number(n) || 0).toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN');

  const [rows, setRows]: [GuildDirectoryItem[], (v: GuildDirectoryItem[]) => void] = I([]);
  const [myRankGid, setMyRankGid]: [string, (v: string) => void] = I('');
  const [page, setPage]: [number, (v: number) => void] = I(1);
  const [openId, setOpenId]: [string, (v: string) => void] = I('');
  const [loading, setLoading]: [boolean, (v: boolean) => void] = I(true);
  const [err, setErr]: [string, (v: string) => void] = I('');
  const [showHelp, setShowHelp]: [boolean, (v: boolean) => void] = I(false);
  const [seenHelpSig, setSeenHelpSig]: [number, (v: number) => void] = I(Number(rt.helpSignal) || 0);

  const loadRanking = () => {
    setLoading(true);
    setErr('');
    setOpenId('');
    guildRankingApi()
      .then((res) => {
        if (res.ok) {
          setRows(sortGuildRankingEntries(res.rows || []));
          if (res.myGuildId) setMyRankGid(res.myGuildId);
        } else {
          setErr(res.error || t('Không tải được bảng xếp hạng hội.', 'Failed to load Guild Ranking.', 'Gagal memuat Peringkat Grup.'));
        }
      })
      .catch(() => {
        setErr(t('Lỗi kết nối bảng xếp hạng hội.', 'Network error.', 'Kesalahan jaringan.'));
      })
      .finally(() => setLoading(false));
  };

  qf(() => {
    loadRanking();
  }, []);

  qf(() => {
    const sig = Number(rt.helpSignal) || 0;
    if (sig > seenHelpSig) {
      setSeenHelpSig(sig);
      setShowHelp(true);
    }
  }, [rt.helpSignal]);

  const myGid = myRankGid || cachedSnap?.guild?.id || cachedSnap?.mine?.guildId || '';
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const curPage = Math.min(totalPages, Math.max(1, page));
  const pageSlice = rows.slice((curPage - 1) * pageSize, curPage * pageSize);
  const listItems = curPage === 1 ? pageSlice.slice(3) : pageSlice;

  const myIdx = myGid ? rows.findIndex((g) => g.id === myGid) : -1;
  const myRow = myIdx >= 0 ? rows[myIdx] : null;
  const myRank = myIdx >= 0 ? myIdx + 1 : 0;
  const myPage = myRank > 0 ? Math.ceil(myRank / pageSize) : 0;

  const ptsOf = (g: GuildDirectoryItem) =>
    Math.max(0, Math.floor(Number(g.rankPts !== undefined ? g.rankPts : g.weekPts) || 0));

  const membersOf = (g: GuildDirectoryItem) =>
    Math.max(0, Math.floor(Number(g.members ?? (g as any).memberCount ?? 0) || 0));

  const fmtPts = (g: GuildDirectoryItem) =>
    t(`${h(ptsOf(g))} điểm tuần`, `${h(ptsOf(g))} wk pts`, `${h(ptsOf(g))} poin`);

  const togglePick = (id: string) => {
    H?.play('tap');
    setOpenId(openId === id ? '' : id);
  };

  const renderCrownSvg = () =>
    U('svg', {
      width: 28,
      height: 18,
      viewBox: '0 0 17 11',
      'aria-hidden': 'true',
      children: U('path', {
        d: 'M1 9h15v2H1zM2 4l3 3 3.5-5L12 7l3-3v5H2z',
        fill: '#f7c948',
        stroke: '#2b231d',
        strokeWidth: '1',
      }),
    });

  const renderMoreBlock = (g: GuildDirectoryItem, isMine: boolean) =>
    U('div', {
      class: 'ttc-lb-more',
      children: [
        U('small', {
          children: [
            t(
              `Cấp ${g.level} · ${membersOf(g)} người · ${g.tag}`,
              `Lv.${g.level} · ${membersOf(g)} members · ${g.tag}`,
              `Lv.${g.level} · ${membersOf(g)} orang · ${g.tag}`
            ),
            g.desc ? ` · ${g.desc}` : '',
          ],
        }),
        isMine &&
          U('span', {
            style: { fontSize: '10.5px', fontWeight: 800, color: '#1e6625' },
            children: t('Hội của bạn', 'Your Guild', 'Grupmu'),
          }),
      ],
    });

  const renderPodiumCol = (g: GuildDirectoryItem | undefined, rankNum: 1 | 2 | 3) => {
    const isTop1 = rankNum === 1;
    if (!g) {
      return U('div', { class: `ttc-lb-pod p${rankNum} static`, 'aria-hidden': 'true' });
    }
    const isMine = Boolean(myGid && g.id === myGid);
    const isExpanded = openId === g.id;
    const subline = `${g.tag} · ${membersOf(g)} ${t('người', 'mbrs', 'org')}`;

    return U('div', {
      class: `ttc-lb-pod p${rankNum}${isMine ? ' me' : ''}${isExpanded ? ' open' : ''}`,
      'data-lb-pick': '',
      role: 'button',
      tabIndex: 0,
      'aria-expanded': isExpanded ? 'true' : 'false',
      onClick: () => togglePick(g.id),
      onKeyDown: (ev: any) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          togglePick(g.id);
        }
      },
      children: [
        U('div', { class: 'ttc-lb-crown', 'aria-hidden': 'true', children: isTop1 ? renderCrownSvg() : null }),
        U('div', {
          class: 'ttc-lb-pod-card',
          children: U('div', {
            class: 'ttc-lb-pod-inner',
            children: [
              U('span', {
                class: 'ttc-lb-avawrap',
                children: [
                  U('span', {
                    class: 'ttc-lb-ava',
                    style: { '--ava': g.color || '#ffd34d' },
                    'aria-hidden': 'true',
                    children: pxImg(U, mapGuildIconToKey(g.icon), 2),
                  }),
                  U('span', { class: 'ttc-lb-medal', 'aria-hidden': 'true', children: String(rankNum) }),
                ],
              }),
              U('b', { class: 'ttc-lb-shop', title: g.name, children: g.name }),
              isMine && U('em', { class: 'ttc-lb-you', children: t('HỘI BẠN', 'YOURS', 'GRUPMU') }),
              U('span', { class: 'ttc-lb-owner', children: subline }),
              U('strong', { class: 'ttc-lb-metric', children: fmtPts(g) }),
            ],
          }),
        }),
        renderMoreBlock(g, isMine),
        U('div', {
          class: 'ttc-lb-plinth',
          children: U('span', { children: `TOP ${rankNum}` }),
        }),
      ],
    });
  };

  const renderHelpModal = () => {
    const dailyMax =
      2 * GUILD_DAILY_TASK_PTS.easy +
      2 * GUILD_DAILY_TASK_PTS.mid +
      GUILD_DAILY_TASK_PTS.hard +
      GUILD_DAILY_TASK_PTS.elite;
    return U('div', {
      class: 'ttc-gd-root',
      style: { zIndex: 1300 },
      onClick: (ev: any) => {
        if (ev.target === ev.currentTarget) {
          H?.play('tap');
          setShowHelp(false);
        }
      },
      children: U('div', {
        class: 'modal gd-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': t('Cách tính hạng hội', 'How Guild Ranking Works', 'Cara Hitung Peringkat Grup'),
        style: { maxWidth: '460px', maxHeight: '84vh' },
        children: [
          U('div', {
            class: 'lb-head',
            children: [
              U('span', { class: 'lb-trophy', children: pxImg(U, 'trophy', 2) }),
              U('div', {
                class: 'lb-titles',
                children: [
                  U('small', { children: t('BXH HỘI TUẦN', 'WEEKLY GUILD RANK', 'PERINGKAT GRUP') }),
                  U('h2', { class: 'lb-title', children: t('CÁCH TÍNH HẠNG HỘI', 'HOW RANKING WORKS', 'CARA HITUNG PERINGKAT') }),
                ],
              }),
              U('button', {
                class: 'pp-x',
                type: 'button',
                'aria-label': t('Đóng', 'Close', 'Tutup'),
                onClick: () => {
                  H?.play('tap');
                  setShowHelp(false);
                },
                children: pxImg(U, 'close', 2),
              }),
            ],
          }),
          U('div', {
            class: 'gd-body',
            style: { fontSize: '12.5px', lineHeight: 1.5 },
            children: [
              U('section', {
                class: 'gd-card',
                children: [
                  U('h3', { children: t('1. Điểm xếp hạng lấy từ đâu', '1. Where Ranking Points Come From', '1. Sumber Poin Peringkat') }),
                  U('ul', {
                    style: { margin: '4px 0 0', paddingLeft: '18px', display: 'grid', gap: '4px' },
                    children: [
                      U('li', {
                        children: t(
                          `Ngày game: ${GUILD_DAY_PTS} điểm/ngày game, tối đa ${GUILD_DAY_CAP} ngày game mỗi ngày thật (${GUILD_DAY_PTS * GUILD_DAY_CAP} điểm/người/ngày).`,
                          `Game days: ${GUILD_DAY_PTS} pts/day, max ${GUILD_DAY_CAP} game days per real day (${GUILD_DAY_PTS * GUILD_DAY_CAP} pts/day).`,
                          `Hari game: ${GUILD_DAY_PTS} poin/hari, maks ${GUILD_DAY_CAP} hari game per hari nyata.`
                        ),
                      }),
                      U('li', {
                        children: t(
                          `Nhiệm vụ hội hằng ngày: 6 nhiệm vụ riêng, tổng ${dailyMax} điểm (25/25/50/50/100/150), thêm ${GUILD_SOCIAL_PTS} điểm khi cổ vũ đủ ${GUILD_SOCIAL_LIKES} người.`,
                          `Daily guild tasks: 6 personal tasks totaling ${dailyMax} pts, plus ${GUILD_SOCIAL_PTS} pts for cheering ${GUILD_SOCIAL_LIKES} members.`,
                          `Tugas harian: 6 tugas total ${dailyMax} poin, plus ${GUILD_SOCIAL_PTS} poin menyemangati ${GUILD_SOCIAL_LIKES} anggota.`
                        ),
                      }),
                      U('li', {
                        children: t(
                          `Nhiệm vụ chung cả tuần: hoàn thành mỗi nhiệm vụ cộng điểm thưởng (~4.000 điểm cho hội 20 người, hội nhỏ tỉ lệ tương ứng) và EXP hội.`,
                          `Weekly coop tasks: completing each task awards bonus guild points and guild EXP scaled by guild size.`,
                          `Tugas bersama mingguan: setiap tugas memberi bonus poin grup dan EXP grup.`
                        ),
                      }),
                      U('li', {
                        children: t(
                          `Donate Vé Fruit (EXP): ${GUILD_COUPON_PER_PTS} Vé = 1 điểm tuần, tối đa ${Math.floor(GUILD_WEEKLY_DONATE_CAP / GUILD_COUPON_PER_PTS)} điểm/người/tuần (Góp Quỹ 0 điểm).`,
                          `XP Donate: ${GUILD_COUPON_PER_PTS} Tickets = 1 wk pt, max ${Math.floor(GUILD_WEEKLY_DONATE_CAP / GUILD_COUPON_PER_PTS)} pts/wk (Fund gives 0 pts).`,
                          `Donasi EXP: ${GUILD_COUPON_PER_PTS} Tiket = 1 poin, maks ${Math.floor(GUILD_WEEKLY_DONATE_CAP / GUILD_COUPON_PER_PTS)} poin/minggu.`
                        ),
                      }),
                    ],
                  }),
                ],
              }),
              U('section', {
                class: 'gd-card',
                children: [
                  U('h3', { children: t('2. Điểm xếp hạng = điểm hội trừ người rời', '2. Ranking Pts = Guild Pts Minus Leavers', '2. Poin BXH = Total Dikurangi yang Keluar') }),
                  U('ul', {
                    style: { margin: '4px 0 0', paddingLeft: '18px', display: 'grid', gap: '4px' },
                    children: [
                      U('li', {
                        children: t(
                          'Bảng xếp theo điểm xếp hạng tuần: không gồm điểm của thành viên đã rời hoặc bị mời ra trong tuần đó (EXP và rương hội vẫn giữ nguyên).',
                          'Ranks by active weekly points: points from members who left or were kicked this week are subtracted (EXP & chests are unaffected).',
                          'Poin anggota yang keluar atau dikeluarkan minggu ini dikurangi dari poin BXH.'
                        ),
                      }),
                      U('li', {
                        children: t(
                          'Bằng điểm thì hội có tổng EXP cao hơn xếp trên, rồi đến hội lập sớm hơn.',
                          'Ties break by higher total Guild EXP, then earlier creation date.',
                          'Jika seri, EXP Grup lebih tinggi unggul, lalu tanggal berdiri lebih awal.'
                        ),
                      }),
                      U('li', {
                        children: t(
                          'Rời hội A rồi vào hội B trong cùng tuần: vẫn vào được, nhưng đến Thứ Hai mới ghi điểm ở hội B (quay lại hội A tính bình thường).',
                          'Switching from Guild A to Guild B mid-week locks weekly point earning in Guild B until Monday 00:00 ICT.',
                          'Pindah dari Grup A ke Grup B di minggu sama mengunci poin mingguan hingga Senin 00:00 ICT.'
                        ),
                      }),
                    ],
                  }),
                ],
              }),
              U('section', {
                class: 'gd-card',
                children: [
                  U('h3', { children: t('3. Giờ giấc & tự lưu cuối ngày', '3. Schedule & Nightly Auto-Save', '3. Jadwal & Simpan Otomatis') }),
                  U('ul', {
                    style: { margin: '4px 0 0', paddingLeft: '18px', display: 'grid', gap: '4px' },
                    children: [
                      U('li', {
                        children: t(
                          'Tuần chạy từ Thứ Hai 00:00 đến Chủ nhật 24:00 (giờ Việt Nam). Chốt Top 10 tự động lúc 00:00 Thứ Hai.',
                          'Weeks run Monday 00:00 to Sunday 24:00 ICT. Top 10 locks automatically at Monday 00:00 ICT.',
                          'Minggu berjalan Senin 00:00 – Minggu 24:00 ICT.'
                        ),
                      }),
                      U('li', {
                        children: t(
                          'Thành viên Hội đang mở game sẽ tự lưu cloud thêm 1 lần lúc 23:50–23:58:30 mỗi tối để không sót điểm ngày cuối tuần.',
                          'Active Guild members automatically cloud-save once between 23:50–23:58:30 ICT nightly so Sunday points are never missed.',
                          'Anggota aktif otomatis simpan cloud pukul 23:50–23:58:30 ICT setiap malam.'
                        ),
                      }),
                    ],
                  }),
                ],
              }),
              U('section', {
                class: 'gd-card',
                children: [
                  U('h3', { children: t('4. Thưởng chốt tuần (Top 1–10)', '4. Weekly Top 1–10 Rewards', '4. Hadiah Top 1–10 Mingguan') }),
                  U('ul', {
                    style: { margin: '4px 0 0', paddingLeft: '18px', display: 'grid', gap: '4px' },
                    children: [
                      U('li', {
                        children: t(
                          `Hạng 1 / 2 / 3: ${GUILD_RANK_COINS[0]} / ${GUILD_RANK_COINS[1]} / ${GUILD_RANK_COINS[2]} xu hội mỗi người + Danh hiệu 1 tuần. Hạng 4–10: ${GUILD_RANK_COINS[3]} xu hội.`,
                          `Rank 1 / 2 / 3: ${GUILD_RANK_COINS[0]} / ${GUILD_RANK_COINS[1]} / ${GUILD_RANK_COINS[2]} coins + 1-wk Title. Rank 4–10: ${GUILD_RANK_COINS[3]} coins.`,
                          `Juara 1 / 2 / 3: ${GUILD_RANK_COINS[0]} / ${GUILD_RANK_COINS[1]} / ${GUILD_RANK_COINS[2]} koin + Gelar 1 mg. Top 4–10: ${GUILD_RANK_COINS[3]} koin.`
                        ),
                      }),
                      U('li', {
                        children: t(
                          `Điều kiện: đạt từ ${GUILD_MIN_CHEST_PTS} điểm cá nhân trong tuần và không rời hội trước 00:00 Thứ Hai. Quà nhận trong 4 tuần.`,
                          `Requires ${GUILD_MIN_CHEST_PTS}+ personal weekly pts and staying past Monday 00:00 ICT. Claimable for 4 weeks.`,
                          `Syarat: minimal ${GUILD_MIN_CHEST_PTS} poin pribadi dan bertahan lewat Senin 00:00 ICT.`
                        ),
                      }),
                    ],
                  }),
                ],
              }),
              U('section', {
                class: 'gd-card',
                children: [
                  U('h3', { children: t('5. Máy chủ kiểm điểm minh bạch', '5. Server-Side Verification', '5. Verifikasi Server') }),
                  U('p', {
                    style: { margin: '4px 0 0' },
                    children: t(
                      'Mọi điểm tuần, rương, xu và danh hiệu đều do máy chủ tính trực tiếp khi bản lưu cloud được xác nhận hợp lệ — không thể chỉnh sửa từ máy người chơi.',
                      'All weekly points, chests, coins, and titles are computed strictly on the server from validated cloud saves.',
                      'Semua poin, peti, koin, dan gelar dihitung langsung oleh server dari data cloud yang valid.'
                    ),
                  }),
                ],
              }),
              U('div', {
                style: { display: 'flex', justifyContent: 'center', paddingTop: '4px' },
                children: U('button', {
                  type: 'button',
                  class: 'btn btn-green',
                  onClick: () => {
                    H?.play('tap');
                    setShowHelp(false);
                  },
                  children: t('Đã hiểu', 'Got it', 'Mengerti'),
                }),
              }),
            ],
          }),
        ],
      }),
    });
  };

  return U('div', {
    class: 'ttc-lb-panel',
    children: [
      U('div', {
        class: 'ttc-lb-body',
        children: err
          ? U('div', {
              class: 'ttc-lb-empty bad',
              children: [
                U('div', { children: err }),
                U('button', {
                  type: 'button',
                  class: 'ttc-lb-btn blue tiny',
                  onClick: () => {
                    H?.play('tap');
                    loadRanking();
                  },
                  children: t('Thử lại', 'Retry', 'Coba lagi'),
                }),
              ],
            })
          : loading && rows.length === 0
            ? U('div', {
                class: 'ttc-lb-skel',
                'aria-label': t('Đang tải bảng xếp hạng hội…', 'Loading guild leaderboard…', 'Memuat peringkat grup…'),
                children: [U('i'), U('i'), U('i'), U('i')],
              })
            : rows.length === 0
              ? U('div', {
                  class: 'ttc-lb-empty',
                  children: [
                    pxImg(U, 'trophy', 3),
                    U('div', {
                      children: t(
                        'Chưa có hội nào trên bảng xếp hạng tuần này.',
                        'No guilds on this week’s leaderboard yet.',
                        'Belum ada grup di peringkat minggu ini.'
                      ),
                    }),
                  ],
                })
              : [
                  curPage === 1 &&
                    U('div', {
                      class: 'ttc-lb-podium',
                      children: [
                        renderPodiumCol(rows[1], 2),
                        renderPodiumCol(rows[0], 1),
                        renderPodiumCol(rows[2], 3),
                      ],
                    }),
                  listItems.length > 0
                    ? U('div', {
                        class: 'ttc-lb-list',
                        children: listItems.map((g, idx) => {
                          const rank = curPage === 1 ? idx + 4 : (curPage - 1) * pageSize + idx + 1;
                          const isMine = Boolean(myGid && g.id === myGid);
                          const isTop10 = rank <= 10;
                          const isExpanded = openId === g.id;
                          return U('div', {
                            key: g.id,
                            class: `ttc-lb-row${isMine ? ' me' : ''}${isTop10 ? ' t10' : ''}${isExpanded ? ' open' : ''}`,
                            'data-lb-pick': '',
                            role: 'button',
                            tabIndex: 0,
                            'aria-expanded': isExpanded ? 'true' : 'false',
                            onClick: () => togglePick(g.id),
                            onKeyDown: (ev: any) => {
                              if (ev.key === 'Enter' || ev.key === ' ') {
                                ev.preventDefault();
                                togglePick(g.id);
                              }
                            },
                            children: [
                              U('b', { class: 'ttc-lb-pos', children: `#${rank}` }),
                              U('span', {
                                class: 'ttc-lb-ava',
                                style: { '--ava': g.color || '#ffd34d' },
                                'aria-hidden': 'true',
                                children: pxImg(U, mapGuildIconToKey(g.icon), 2),
                              }),
                              U('div', {
                                class: 'ttc-lb-main',
                                children: [
                                  U('div', {
                                    class: 'ttc-lb-main-top',
                                    children: [
                                      U('strong', { class: 'ttc-lb-shop', children: g.name }),
                                      isMine && U('em', { class: 'ttc-lb-you', children: t('HỘI BẠN', 'YOURS', 'GRUPMU') }),
                                    ],
                                  }),
                                  U('span', {
                                    class: 'ttc-lb-owner',
                                    children: `${g.tag} · ${membersOf(g)} ${t('người', 'members', 'orang')}`,
                                  }),
                                ],
                              }),
                              U('b', { class: 'ttc-lb-score', children: fmtPts(g) }),
                              renderMoreBlock(g, isMine),
                            ],
                          });
                        }),
                      })
                    : curPage > 1 &&
                      U('div', {
                        class: 'ttc-lb-empty',
                        children: t('Chưa có thêm hội nào ở trang này.', 'No more guilds on this page.', 'Belum ada grup lagi di halaman ini.'),
                      }),
                ],
      }),
      U('div', {
        class: 'ttc-lb-foot',
        children: [
          myRow
            ? U('div', {
                class: 'ttc-lb-mine',
                children: [
                  U('div', {
                    class: 'ttc-lb-mine-left',
                    children: [
                      U('span', { class: 'ttc-lb-mine-rank', children: `#${myRank}` }),
                      U('div', {
                        class: 'ttc-lb-mine-info',
                        children: [
                          U('b', {
                            children: t(
                              `Hội bạn đang hạng #${myRank}`,
                              `Your Guild is #${myRank}`,
                              `Grupmu peringkat #${myRank}`
                            ),
                          }),
                          U('small', { children: `${myRow.name} · ${fmtPts(myRow)}` }),
                        ],
                      }),
                    ],
                  }),
                  myPage && myPage !== curPage
                    ? U('div', {
                        class: 'ttc-lb-mine-actions',
                        children: U('button', {
                          type: 'button',
                          class: 'ttc-lb-btn blue tiny',
                          onClick: () => {
                            H?.play('tap');
                            setOpenId('');
                            setPage(myPage);
                          },
                          children: t('Tới hạng hội', 'Go to rank', 'Ke peringkat'),
                        }),
                      })
                    : null,
                ],
              })
            : U('div', {
                class: 'ttc-lb-mine none',
                children: U('div', {
                  class: 'ttc-lb-mine-info',
                  children: U('small', {
                    children: myGid
                      ? t(
                          'Hội của bạn chưa lên bảng tuần này. Hãy lưu cloud sau khi tích điểm hội để ghi danh!',
                          'Your Guild is not on this week’s board yet. Sync cloud after earning guild points to rank!',
                          'Grupmu belum masuk papan minggu ini. Simpan cloud setelah mendapat poin!'
                        )
                      : t(
                          'Bạn chưa vào hội nào. Hãy mở mục Hội từ màn hình chính để tạo hoặc gia nhập hội cùng đua Top tuần!',
                          'You are not in a Guild yet. Open Guild from the main screen to create or join one and race!',
                          'Kamu belum bergabung dengan Grup. Buka menu Grup di layar utama untuk membuat atau bergabung!'
                        ),
                  }),
                }),
              }),
          U('div', {
            class: 'ttc-lb-pager',
            children: [
              U('button', {
                type: 'button',
                class: 'ttc-lb-btn orange tiny',
                disabled: curPage <= 1,
                onClick: () => {
                  H?.play('tap');
                  setOpenId('');
                  setPage(Math.max(1, curPage - 1));
                },
                children: t('‹ Trước', '‹ Prev', '‹ Sblm'),
              }),
              U('span', {
                children: [t('Trang ', 'Page ', 'Hal. '), U('b', { children: `${curPage}/${totalPages}` })],
              }),
              U('button', {
                type: 'button',
                class: 'ttc-lb-btn orange tiny',
                disabled: curPage >= totalPages,
                onClick: () => {
                  H?.play('tap');
                  setOpenId('');
                  setPage(Math.min(totalPages, curPage + 1));
                },
                children: t('Sau ›', 'Next ›', 'Lanjut ›'),
              }),
            ],
          }),
        ],
      }),
      showHelp && renderHelpModal(),
    ],
  });
}

export function getMyGuildPublicBadge() {
  if (!cachedSnap?.exists || !cachedSnap?.guild || !cachedSnap?.mine) return null;
  const lv = computeGuildLevelFromXp(cachedSnap.guild.xp || 0).level;
  const rt = cachedSnap.mine.rankTitle;
  const activeRt = rt && (!rt.expiresAt || rt.expiresAt > serverNow()) ? rt : undefined;
  return {
    tag: cachedSnap.guild.tag,
    color: cachedSnap.guild.color,
    icon: cachedSnap.guild.icon,
    lv,
    fr: cachedSnap.mine.equippedFrame || undefined,
    bd: cachedSnap.mine.equippedBadge || undefined,
    fl: cachedSnap.mine.equippedFlag || undefined,
    rt: activeRt,
  };
}

if (typeof window !== 'undefined') {
  (window as any).__TTC_GUILD = {
    open: openGuildModal,
    close: closeGuildModal,
    isOpen: isGuildModalOpen,
    subscribe: subscribeGuildModal,
    isMember: isGuildMember,
    hydrateOnce: hydrateGuildStateOnce,
    onSaveDelta: handleGuildSaveDelta,
    getActiveBuffs: getGuildActiveBuffs,
    getActiveBuffDetails: getGuildActiveBuffDetails,
    getMyPublicBadge: getMyGuildPublicBadge,
    renderIcon: renderGuildPixelIcon,
    renderModal: renderGuildModal,
    renderTag: (U: any, tag: string, level: number, color: string) =>
      U('span', { class: 'ttc-gd-inline', children: renderTag(U, tag, level, color) }),
    renderRankTitle: (
      U: any,
      title: GuildRankTitleSnapshot | null | undefined,
      lang?: string,
      opts?: { sm?: boolean; tag?: string }
    ) => {
      if (!title || !title.id) return null;
      if (title.expiresAt && Number(title.expiresAt) > 0 && Number(title.expiresAt) <= serverNow()) return null;
      return U('span', {
        class: 'ttc-gd-inline',
        children: renderGuildRankTitle(U, title, normalizeGuildLang(lang || getFallbackGuildLang()), opts),
      });
    },
    renderShopBadge: (
      U: any,
      badgeId: string | null | undefined,
      guildColor?: string,
      lang?: string,
      opts?: { sm?: boolean }
    ) => {
      if (!badgeId) return null;
      const el = renderShopBadge(U, badgeId, guildColor, normalizeGuildLang(lang || getFallbackGuildLang()), opts);
      return el ? U('span', { class: 'ttc-gd-inline', children: el }) : null;
    },
    LeaderboardTab: GuildLeaderboardEmbed,
    MIN_LEVEL: GUILD_MIN_LEVEL,
    MIN_DAY: GUILD_MIN_DAY,
    CREATE_COST: GUILD_CREATE_COST,
    iconSpriteUrl,
    flagSpriteUrl,
    drawStreetGuildFlag,
    frameFlagUrl,
  };
  (window as any).__TTC_GUILD_ECON = {
    calcBranch2FixedCostCut,
    calcBranch2RevenueBonus,
    calcBranch2ReputationPerDay,
    computeGuildTaxPeriodCut,
    resolveDeclarationTaxDiscount,
    sumTaxGroups,
  };
}
