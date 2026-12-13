// Thương Cảng Xuất Khẩu (Level 10) — Engine, Cân Bằng Kinh Tế & Canvas Pixel-Art
// Hoạt động 100% Offline/Local, kết nối trực tiếp Vựa Đêm (Loại 1), Tiệm & Xưởng.

export type PortLang = 'vi' | 'en' | 'id';
export type PortRouteId = 'asean' | 'korea_me' | 'japan' | 'eu_us';
export type PortEquipId = 'cau_cang' | 'can_cau' | 'kho_lanh' | 'kiem_dich' | 'xe_nang';
export type PortSourceKind = 'vua_g1' | 'shop_select' | 'xuong';

export interface PortRouteDef {
  id: PortRouteId;
  name: [string, string, string];
  ports: [string, string, string];
  flag: string;
  shipName: [string, string, string];
  hullColor: string;
  accentColor: string;
  minExportRep: number;
  reqEquip?: Partial<Record<PortEquipId, number>>;
  windowDays: number;
  maxSlots: number;
  baseMult: number;
  fullBonus: number;
  repPerCrate: number;
  fullBonusRep: number;
  minFresh: number;
  acceptedIds: string[];
}

export interface PortEquipTierDef {
  tier: number;
  name: [string, string, string];
  desc: [string, string, string];
  cost: number;
  minExportRep: number;
}

export interface PortEquipDef {
  id: PortEquipId;
  icon: string;
  name: [string, string, string];
  tiers: PortEquipTierDef[];
}

export interface PortMedalDef {
  id: string;
  icon: string;
  name: [string, string, string];
  desc: [string, string, string];
  rewardMoney: number;
  check: (cang: PortState) => boolean;
}

export interface PortCatalogItem {
  id: string;
  kind: 'fruit' | 'xuong';
  name: [string, string, string];
  emoji: string;
  unitLabel: [string, string, string];
  crateQty: number;
  baseValuePerUnit: number;
  packFee: number;
  color: string;
  shelfDays: number;
}

export interface PortCrate {
  id: string;
  itemId: string;
  kind: 'fruit' | 'xuong';
  qty: number;
  cost: number;
  fresh: number;
  quarantinePassed: boolean;
  minigameBonus: number; // 0 or 0.15
  packedDay: number;
}

export interface PortShipSlot {
  crateId: string;
  itemId: string;
  kind: 'fruit' | 'xuong';
  qty: number;
  cost: number;
  fresh: number;
  quarantinePassed: boolean;
  minigameBonus: number;
  payoutEst: number;
}

export interface PortShip {
  id: string;
  routeId: PortRouteId;
  arrivedDay: number;
  departDay: number;
  maxSlots: number;
  slots: PortShipSlot[];
  bonusNote?: string;
}

export interface PortDayRecord {
  day: number;
  shipsSent: number;
  cratesSent: number;
  revenue: number;
  packCost: number;
  rentCost: number;
  repGained: number;
}

export interface PortDepartAnim {
  shipId: string;
  routeId: PortRouteId;
  startedAt: number;
  revenue: number;
  repGained: number;
  slotsCount: number;
  maxSlots: number;
}

export interface PortTodayStats {
  day: number;
  shipsSent: number;
  cratesSent: number;
  revenue: number;
  packCost: number;
  repGained: number;
}

export interface PortState {
  openedDay: number;
  exportRep: number;
  autoLoad: boolean;
  equips: Record<PortEquipId, number>;
  crates: PortCrate[];
  ships: PortShip[];
  medals: string[];
  history: PortDayRecord[];
  today: PortTodayStats;
  stats: {
    totalShipsSent: number;
    totalFullShips: number;
    totalCratesSent: number;
    totalUnitsExported: number;
    totalRevenue: number;
    byRoute: Record<string, number>;
  };
  seq: number;
}

export interface PortSourceAvailability {
  item: PortCatalogItem;
  vuaG1Qty: number;
  shopMainQty: number;
  shopBranchQty: number;
  xuongQty: number;
  canPackVuaG1: boolean;
  canPackShopSelect: boolean;
  canPackXuong: boolean;
  estPayoutASEAN: number;
}

export const PORT_RENT_PER_DAY = 450_000;
export const PORT_LEVEL_NUM = 10;
export const PORT_UPGRADE_COST = 150_000_000;

export function trPort(lang: PortLang, tuple: [string, string, string]): string {
  if (lang === 'en') return tuple[1];
  if (lang === 'id') return tuple[2];
  return tuple[0];
}

export const round2 = (n: number): number => Math.round((Number(n) || 0) * 100) / 100;

export const PORT_CATALOG: PortCatalogItem[] = [
  // Trái cây tươi xuất khẩu (1 kiện = 25 kg)
  {
    id: 'xoai',
    kind: 'fruit',
    name: ['Xoài keo tuyển chọn', 'Export Keo Mango', 'Mangga Ekspor'],
    emoji: '🥭',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 45_000,
    packFee: 110_000,
    color: '#f6b52e',
    shelfDays: 4,
  },
  {
    id: 'thanh_long',
    kind: 'fruit',
    name: ['Thanh long ruột đỏ', 'Red Dragon Fruit', 'Buah Naga Merah'],
    emoji: '🐉',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 36_000,
    packFee: 100_000,
    color: '#e11d48',
    shelfDays: 5,
  },
  {
    id: 'buoi',
    kind: 'fruit',
    name: ['Bưởi da xanh', 'Green-skin Pomelo', 'Jeruk Bali Hijau'],
    emoji: '🍏',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 60_000,
    packFee: 130_000,
    color: '#4d9e3f',
    shelfDays: 6,
  },
  {
    id: 'sau_rieng',
    kind: 'fruit',
    name: ['Sầu riêng Ri6', 'Ri6 Durian', 'Durian Ri6'],
    emoji: '🌰',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 92_000,
    packFee: 180_000,
    color: '#ca8a04',
    shelfDays: 3,
  },
  {
    id: 'mang_cut',
    kind: 'fruit',
    name: ['Măng cụt Lái Thiêu', 'Mangosteen', 'Manggis'],
    emoji: '🟣',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 72_000,
    packFee: 150_000,
    color: '#6b21a8',
    shelfDays: 3,
  },
  {
    id: 'vu_sua',
    kind: 'fruit',
    name: ['Vú sữa Lò Rèn', 'Star Apple', 'Sawo Duren'],
    emoji: '🟩',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 56_000,
    packFee: 130_000,
    color: '#16a34a',
    shelfDays: 3,
  },
  {
    id: 'dua_luoi',
    kind: 'fruit',
    name: ['Dưa lưới Hoàng Kim', 'Golden Melon', 'Melon Emas'],
    emoji: '🍈',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 46_000,
    packFee: 115_000,
    color: '#eab308',
    shelfDays: 5,
  },
  {
    id: 'dua_hau',
    kind: 'fruit',
    name: ['Dưa hấu Long An', 'Long An Watermelon', 'Semangka'],
    emoji: '🍉',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 22_000,
    packFee: 80_000,
    color: '#dc2626',
    shelfDays: 5,
  },
  {
    id: 'chuoi',
    kind: 'fruit',
    name: ['Chuối già Nam Mỹ', 'Export Banana', 'Pisang Ekspor'],
    emoji: '🍌',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 26_000,
    packFee: 85_000,
    color: '#facc15',
    shelfDays: 4,
  },
  {
    id: 'dau',
    kind: 'fruit',
    name: ['Dâu tây Đà Lạt', 'Dalat Strawberry', 'Stroberi Dalat'],
    emoji: '🍓',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 155_000,
    packFee: 240_000,
    color: '#ef4444',
    shelfDays: 2,
  },
  {
    id: 'viet_quat',
    kind: 'fruit',
    name: ['Việt quất Đà Lạt', 'Dalat Blueberry', 'Blueberry Dalat'],
    emoji: '🫐',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 280_000,
    packFee: 320_000,
    color: '#3b82f6',
    shelfDays: 3,
  },
  {
    id: 'hong',
    kind: 'fruit',
    name: ['Hồng giòn Đà Lạt', 'Crispy Persimmon', 'Kesemek Dalat'],
    emoji: '🟠',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 62_000,
    packFee: 135_000,
    color: '#f97316',
    shelfDays: 5,
  },
  {
    id: 'chom_chom',
    kind: 'fruit',
    name: ['Chôm chôm nhãn', 'Rambutan', 'Rambutan'],
    emoji: '🔴',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 42_000,
    packFee: 110_000,
    color: '#b91c1c',
    shelfDays: 3,
  },
  {
    id: 'mit',
    kind: 'fruit',
    name: ['Mít Thái xuất khẩu', 'Thai Jackfruit', 'Nangka Ekspor'],
    emoji: '🟢',
    unitLabel: ['kg', 'kg', 'kg'],
    crateQty: 25,
    baseValuePerUnit: 32_000,
    packFee: 95_000,
    color: '#65a30d',
    shelfDays: 4,
  },
  // Hàng chế biến từ Xưởng (1 kiện = 20 gói / chai / hộp)
  {
    id: 'xoai_say_deo',
    kind: 'xuong',
    name: ['Kiện Xoài sấy dẻo', 'Dried Mango Crate', 'Karton Mangga Kering'],
    emoji: '🥭',
    unitLabel: ['gói', 'packs', 'bungkus'],
    crateQty: 20,
    baseValuePerUnit: 70_000,
    packFee: 95_000,
    color: '#f59e0b',
    shelfDays: 20,
  },
  {
    id: 'mit_say_gion',
    kind: 'xuong',
    name: ['Kiện Mít sấy giòn', 'Crispy Jackfruit Crate', 'Karton Nangka Kering'],
    emoji: '🍈',
    unitLabel: ['gói', 'packs', 'bungkus'],
    crateQty: 20,
    baseValuePerUnit: 60_000,
    packFee: 90_000,
    color: '#84cc16',
    shelfDays: 18,
  },
  {
    id: 'chuoi_say',
    kind: 'xuong',
    name: ['Kiện Chuối sấy dẻo', 'Dried Banana Crate', 'Karton Pisang Kering'],
    emoji: '🍌',
    unitLabel: ['gói', 'packs', 'bungkus'],
    crateQty: 20,
    baseValuePerUnit: 42_000,
    packFee: 75_000,
    color: '#eab308',
    shelfDays: 18,
  },
  {
    id: 'dau_say_da_lat',
    kind: 'xuong',
    name: ['Kiện Dâu sấy Đà Lạt', 'Dried Strawberry Crate', 'Karton Stroberi Kering'],
    emoji: '🍓',
    unitLabel: ['gói', 'packs', 'bungkus'],
    crateQty: 20,
    baseValuePerUnit: 84_000,
    packFee: 110_000,
    color: '#f43f5e',
    shelfDays: 18,
  },
  {
    id: 'mut_dua',
    kind: 'xuong',
    name: ['Kiện Mứt dừa non', 'Coconut Jam Crate', 'Karton Selai Kelapa'],
    emoji: '🥥',
    unitLabel: ['hộp', 'boxes', 'kotak'],
    crateQty: 20,
    baseValuePerUnit: 65_000,
    packFee: 90_000,
    color: '#10b981',
    shelfDays: 15,
  },
  {
    id: 'nuoc_ep_chai_cam',
    kind: 'xuong',
    name: ['Kiện Nước cam ép chai', 'Bottled Orange Juice', 'Karton Jus Jeruk'],
    emoji: '🍊',
    unitLabel: ['chai', 'bottles', 'botol'],
    crateQty: 20,
    baseValuePerUnit: 32_000,
    packFee: 85_000,
    color: '#fb923c',
    shelfDays: 3,
  },
  {
    id: 'hop_qua_trai_cay',
    kind: 'xuong',
    name: ['Kiện Hộp quà đặc sản', 'Gift Hamper Crate', 'Karton Parsel Buah'],
    emoji: '🎁',
    unitLabel: ['hộp', 'boxes', 'kotak'],
    crateQty: 10,
    baseValuePerUnit: 560_000,
    packFee: 220_000,
    color: '#c026d3',
    shelfDays: 7,
  },
];

export const PORT_ROUTES: PortRouteDef[] = [
  {
    id: 'asean',
    name: ['Đông Nam Á', 'Southeast Asia', 'Asia Tenggara'],
    ports: ['Singapore · Bangkok', 'Singapore · Bangkok', 'Singapura · Bangkok'],
    flag: '🇸🇬',
    shipName: ['Tàu Mê Kông Express', 'MV Mekong Express', 'KM Mekong Express'],
    hullColor: '#0e7490',
    accentColor: '#fbbf24',
    minExportRep: 0,
    windowDays: 3,
    maxSlots: 3,
    baseMult: 1.5,
    fullBonus: 0.18,
    repPerCrate: 18,
    fullBonusRep: 20,
    minFresh: 70,
    acceptedIds: [
      'xoai', 'thanh_long', 'buoi', 'chom_chom', 'mit', 'dua_hau', 'chuoi',
      'xoai_say_deo', 'mit_say_gion', 'chuoi_say', 'nuoc_ep_chai_cam',
    ],
  },
  {
    id: 'korea_me',
    name: ['Hàn Quốc & Trung Đông', 'Korea & Middle East', 'Korea & Timur Tengah'],
    ports: ['Busan · Dubai', 'Busan · Dubai', 'Busan · Dubai'],
    flag: '🇰🇷',
    shipName: ['Tàu Busan Horizon', 'MV Busan Horizon', 'KM Busan Horizon'],
    hullColor: '#1d4ed8',
    accentColor: '#38bdf8',
    minExportRep: 180,
    windowDays: 3,
    maxSlots: 4,
    baseMult: 1.82,
    fullBonus: 0.22,
    repPerCrate: 26,
    fullBonusRep: 35,
    minFresh: 75,
    acceptedIds: [
      'xoai', 'thanh_long', 'sau_rieng', 'buoi', 'dua_luoi', 'mang_cut', 'vu_sua',
      'xoai_say_deo', 'mit_say_gion', 'dau_say_da_lat', 'nuoc_ep_chai_cam',
    ],
  },
  {
    id: 'japan',
    name: ['Nhật Bản', 'Japan', 'Jepang'],
    ports: ['Tokyo · Osaka', 'Tokyo · Osaka', 'Tokyo · Osaka'],
    flag: '🇯🇵',
    shipName: ['Tàu Sakura Cold-Line', 'MV Sakura Cold-Line', 'KM Sakura Cold-Line'],
    hullColor: '#b91c1c',
    accentColor: '#fda4af',
    minExportRep: 450,
    reqEquip: { kiem_dich: 2 },
    windowDays: 2,
    maxSlots: 4,
    baseMult: 2.25,
    fullBonus: 0.25,
    repPerCrate: 36,
    fullBonusRep: 50,
    minFresh: 82,
    acceptedIds: [
      'xoai', 'thanh_long', 'sau_rieng', 'mang_cut', 'vu_sua', 'dau', 'hong', 'viet_quat', 'dua_luoi',
      'xoai_say_deo', 'dau_say_da_lat', 'hop_qua_trai_cay',
    ],
  },
  {
    id: 'eu_us',
    name: ['Châu Âu & Bắc Mỹ', 'Europe & North America', 'Eropa & Amerika Utara'],
    ports: ['Rotterdam · Los Angeles', 'Rotterdam · Los Angeles', 'Rotterdam · Los Angeles'],
    flag: '🇪🇺',
    shipName: ['Tàu Đại Dương Xanh', 'MV Blue Ocean', 'KM Samudra Biru'],
    hullColor: '#312e81',
    accentColor: '#facc15',
    minExportRep: 900,
    reqEquip: { kiem_dich: 2, kho_lanh: 2 },
    windowDays: 3,
    maxSlots: 5,
    baseMult: 2.75,
    fullBonus: 0.3,
    repPerCrate: 50,
    fullBonusRep: 80,
    minFresh: 85,
    acceptedIds: [
      'sau_rieng', 'buoi', 'thanh_long', 'xoai', 'mang_cut', 'viet_quat', 'dau',
      'xoai_say_deo', 'dau_say_da_lat', 'mut_dua', 'hop_qua_trai_cay',
    ],
  },
];

export const PORT_EQUIPMENTS: PortEquipDef[] = [
  {
    id: 'cau_cang',
    icon: '⚓',
    name: ['Cầu Cảng & Bến Đậu', 'Port Berth & Pier', 'Dermaga Pelabuhan'],
    tiers: [
      {
        tier: 1,
        name: ['Bến Gỗ Tân Thuận', 'Timber Berth', 'Dermaga Kayu'],
        desc: ['Đón 1 tàu cặp bến cùng lúc.', '1 berth active at a time.', '1 dermaga kapal aktif.'],
        cost: 0,
        minExportRep: 0,
      },
      {
        tier: 2,
        name: ['Cầu Bê Tông 2 Bến', 'Dual Concrete Pier', 'Dermaga Beton Ganda'],
        desc: ['Đón 2 tàu song song mỗi ngày, chọn đơn giá tốt hơn.', 'Dock 2 ships simultaneously.', 'Sandar 2 kapal sekaligus.'],
        cost: 35_000_000,
        minExportRep: 80,
      },
      {
        tier: 3,
        name: ['Cảng Nước Sâu 3 Bến', '3-Berth Deepwater Terminal', 'Terminal 3 Dermaga'],
        desc: ['Đón 3 tàu cùng lúc & giảm 15% tiền thuê cảng mỗi ngày.', '3 berths + 15% lower daily port rent.', '3 dermaga + diskon sewa 15%/hari.'],
        cost: 90_000_000,
        minExportRep: 350,
      },
    ],
  },
  {
    id: 'can_cau',
    icon: '🏗️',
    name: ['Cần Cẩu Container', 'Gantry Crane', 'Derek Kontainer'],
    tiers: [
      {
        tier: 1,
        name: ['Cẩu Tháp Cơ Bản', 'Basic Tower Crane', 'Derek Standar'],
        desc: ['Bốc xếp tiêu chuẩn (100% phí đóng kiện).', 'Standard packing fee & handling.', 'Biaya kemas standar.'],
        cost: 0,
        minExportRep: 0,
      },
      {
        tier: 2,
        name: ['Cẩu Giàn Tự Động', 'Automated Gantry Crane', 'Derek Otomatis'],
        desc: ['Giảm 25% phí đóng kiện & +6% giá trị lô hàng xuất.', '-25% packing fee & +6% export payout.', 'Diskon kemas 25% & +6% nilai ekspor.'],
        cost: 28_000_000,
        minExportRep: 60,
      },
      {
        tier: 3,
        name: ['Siêu Cẩu RTG Đôi', 'Twin RTG Super Crane', 'Derek Super RTG'],
        desc: ['Giảm 45% phí đóng kiện & +14% giá trị lô hàng xuất.', '-45% packing fee & +14% export payout.', 'Diskon kemas 45% & +14% nilai ekspor.'],
        cost: 75_000_000,
        minExportRep: 300,
      },
    ],
  },
  {
    id: 'kho_lanh',
    icon: '❄️',
    name: ['Kho Lạnh Xuất Khẩu', 'Export Cold Storage', 'Gudang Pendingin'],
    tiers: [
      {
        tier: 1,
        name: ['Kho Mát 10°C (6 kiện)', 'Cooler Room (6 crates)', 'Ruang Dingin (6 peti)'],
        desc: ['Chứa tối đa 6 kiện hàng. Hao 8% độ tươi mỗi ngày.', 'Holds 6 crates. -8% freshness/day.', 'Kapasitas 6 peti. Susut -8%/hari.'],
        cost: 0,
        minExportRep: 0,
      },
      {
        tier: 2,
        name: ['Kho Lạnh 2°C (10 kiện)', 'Chiller Vault (10 crates)', 'Gudang 2°C (10 peti)'],
        desc: ['Chứa 10 kiện, chỉ hao 3% độ tươi/ngày. Điều kiện mở tuyến Âu-Mỹ.', 'Holds 10 crates, -3% decay/day. Needed for EU/US.', 'Kapasitas 10 peti, susut -3%/hari.'],
        cost: 32_000_000,
        minExportRep: 100,
      },
      {
        tier: 3,
        name: ['Cấp Đông IQF (16 kiện)', 'IQF Blast Freezer (16 crates)', 'Freezer IQF (16 peti)'],
        desc: ['Chứa 16 kiện, giữ nguyên 100% độ tươi & +8% thưởng giá hàng tươi.', '16 crates, 0% freshness loss & +8% value.', '16 peti, tanpa susut & +8% harga.'],
        cost: 85_000_000,
        minExportRep: 400,
      },
    ],
  },
  {
    id: 'kiem_dich',
    icon: '🔬',
    name: ['Máy Soi & Kiểm Dịch', 'Quarantine Scanner', 'Pemindai Karantina'],
    tiers: [
      {
        tier: 1,
        name: ['Bàn Kiểm Tra Thủ Công', 'Manual Inspection Desk', 'Meja Periksa Manual'],
        desc: ['Chứng nhận cơ bản. Minigame kiểm dịch thưởng +15% giá kiện.', 'Basic inspection. Minigame gives +15% value.', 'Inspeksi dasar. Minigame +15% nilai.'],
        cost: 0,
        minExportRep: 0,
      },
      {
        tier: 2,
        name: ['Máy Soi Quang Phổ', 'Spectral Quarantine Gate', 'Gerbang Spektral'],
        desc: ['Mở khóa tuyến Nhật & Âu-Mỹ, +10% giá xuất & dễ canh nhiệt độ minigame.', 'Unlocks Japan & EU/US, +10% value & wider minigame zone.', 'Buka rute Jepang/EU, +10% nilai.'],
        cost: 40_000_000,
        minExportRep: 150,
      },
      {
        tier: 3,
        name: ['Phòng Lab GlobalGAP', 'GlobalGAP Certified Lab', 'Lab GlobalGAP'],
        desc: ['+20% giá xuất khẩu & +30% Uy tín Cảng nhận được mỗi chuyến tàu.', '+20% export price & +30% Export Rep earned.', '+20% harga ekspor & +30% Reputasi.'],
        cost: 95_000_000,
        minExportRep: 500,
      },
    ],
  },
  {
    id: 'xe_nang',
    icon: '🚜',
    name: ['Đội Xe Nâng & Logistics', 'Forklift & Logistics Fleet', 'Armada Forklift'],
    tiers: [
      {
        tier: 1,
        name: ['Xe Nâng Tay Cơ Học', 'Manual Pallet Jack', 'Dongkrak Palet'],
        desc: ['Bốc từng kiện thủ công từ kho lạnh lên tàu.', 'Manual crate-by-crate loading.', 'Muat peti satu per satu.'],
        cost: 0,
        minExportRep: 0,
      },
      {
        tier: 2,
        name: ['Xe Nâng Điện Kho Bãi', 'Electric Forklift', 'Forklift Listrik'],
        desc: ['Mở khóa nút "Xếp Đầy Nhanh" lên tàu & tăng tốc hoạt ảnh xe chạy.', 'Unlocks 1-tap Auto-Fill Ship button.', 'Buka tombol Muat Cepat ke kapal.'],
        cost: 24_000_000,
        minExportRep: 50,
      },
      {
        tier: 3,
        name: ['Đội Xe Đầu Kéo Container', 'Automated Container Fleet', 'Armada Kontainer'],
        desc: ['Cho phép tự động bốc kiện phù hợp lên tàu còn trống mỗi cuối ngày.', 'Optional auto-loading crates before ship departure.', 'Opsi muat otomatis peti ke kapal.'],
        cost: 68_000_000,
        minExportRep: 280,
      },
    ],
  },
];

export const PORT_MEDALS: PortMedalDef[] = [
  {
    id: 'first_sail',
    icon: '🚢',
    name: ['Chuyến Tàu Mở Biển', 'Maiden Voyage', 'Pelayaran Perdana'],
    desc: ['Xuất thành công chuyến tàu đầu tiên.', 'Dispatch your first export ship.', 'Kirim kapal ekspor pertama.'],
    rewardMoney: 3_000_000,
    check: (c) => c.stats.totalShipsSent >= 1,
  },
  {
    id: 'full_container',
    icon: '📦',
    name: ['Chủ Tàu Chuyên Nghiệp', 'Full-Hull Master', 'Master Kontainer'],
    desc: ['Xuất 3 chuyến tàu đầy 100% khoang hàng.', 'Dispatch 3 ships at 100% capacity.', 'Kirim 3 kapal terisi 100%.'],
    rewardMoney: 8_000_000,
    check: (c) => c.stats.totalFullShips >= 3,
  },
  {
    id: 'japan_gate',
    icon: '🗾',
    name: ['Chinh Phục Thị Trường Nhật', 'Sakura Standard', 'Standar Sakura'],
    desc: ['Xuất khẩu thành công 2 tàu đi Nhật Bản.', 'Dispatch 2 ships to Japan.', 'Kirim 2 kapal ke Jepang.'],
    rewardMoney: 15_000_000,
    check: (c) => (c.stats.byRoute.japan || 0) >= 2,
  },
  {
    id: 'global_brand',
    icon: '🌍',
    name: ['Nông Sản Việt Ra Thế Giới', 'Global Exporter', 'Eksportir Global'],
    desc: ['Xuất thành công 1 tàu tuyến Châu Âu & Bắc Mỹ.', 'Dispatch 1 ship to Europe & US.', 'Kirim 1 kapal ke Eropa & AS.'],
    rewardMoney: 25_000_000,
    check: (c) => (c.stats.byRoute.eu_us || 0) >= 1,
  },
  {
    id: 'volume_king',
    icon: '🏅',
    name: ['Vua Nông Sản Xuất Khẩu', 'Export Volume King', 'Raja Volume Ekspor'],
    desc: ['Tích lũy xuất khẩu 1.500 kg/gói hàng hóa.', 'Export 1,500 cumulative kg/packs.', 'Ekspor total 1.500 kg/pak.'],
    rewardMoney: 20_000_000,
    check: (c) => c.stats.totalUnitsExported >= 1500,
  },
  {
    id: 'port_tycoon',
    icon: '👑',
    name: ['Ông Hoàng Thương Cảng', 'Port Tycoon', 'Taipan Pelabuhan'],
    desc: ['Đạt 1.200 Uy tín Cảng & nâng tối đa ít nhất 3 thiết bị.', 'Reach 1,200 Export Rep & max 3 equipment lines.', 'Capai 1.200 Rep Ekspor & max 3 alat.'],
    rewardMoney: 50_000_000,
    check: (c) => {
      const maxed = Object.values(c.equips).filter((t) => t >= 3).length;
      return c.exportRep >= 1200 && maxed >= 3;
    },
  },
];

export function getCatalogItem(id: string): PortCatalogItem | undefined {
  return PORT_CATALOG.find((x) => x.id === id);
}

export function getRouteDef(id: PortRouteId): PortRouteDef {
  return PORT_ROUTES.find((r) => r.id === id) || PORT_ROUTES[0];
}

export function getEquipDef(id: PortEquipId): PortEquipDef {
  return PORT_EQUIPMENTS.find((e) => e.id === id) || PORT_EQUIPMENTS[0];
}

export function getColdCapacity(cang: PortState): number {
  const tier = cang.equips.kho_lanh || 1;
  return tier >= 3 ? 16 : tier === 2 ? 10 : 6;
}

export function getMaxBerths(cang: PortState): number {
  const tier = cang.equips.cau_cang || 1;
  return tier >= 3 ? 3 : tier === 2 ? 2 : 1;
}

export function getDailyPortRent(cang: PortState): number {
  const tier = cang.equips.cau_cang || 1;
  return tier >= 3 ? Math.round(PORT_RENT_PER_DAY * 0.85) : PORT_RENT_PER_DAY;
}

export function isRouteUnlocked(cang: PortState, route: PortRouteDef): { ok: boolean; reason?: [string, string, string] } {
  if (cang.exportRep < route.minExportRep) {
    return {
      ok: false,
      reason: [
        `Cần ${route.minExportRep} Uy tín Cảng`,
        `Need ${route.minExportRep} Export Rep`,
        `Perlu ${route.minExportRep} Rep Ekspor`,
      ],
    };
  }
  if (route.reqEquip) {
    for (const [eqId, reqTier] of Object.entries(route.reqEquip) as [PortEquipId, number][]) {
      if ((cang.equips[eqId] || 1) < reqTier) {
        const eq = getEquipDef(eqId);
        return {
          ok: false,
          reason: [
            `Cần ${eq.name[0]} cấp ${reqTier}`,
            `Need ${eq.name[1]} Tier ${reqTier}`,
            `Perlu ${eq.name[2]} Lv ${reqTier}`,
          ],
        };
      }
    }
  }
  return { ok: true };
}

function nextId(cang: PortState, prefix: string): string {
  cang.seq = (cang.seq || 0) + 1;
  return `${prefix}_${cang.openedDay}_${cang.seq}`;
}

export function pickRouteForDay(cang: PortState, day: number, excludeIds: PortRouteId[] = []): PortRouteId {
  const unlocked = PORT_ROUTES.filter((r) => isRouteUnlocked(cang, r).ok);
  const pool = unlocked.filter((r) => !excludeIds.includes(r.id));
  const list = pool.length ? pool : unlocked;
  if (!list.length) return 'asean';
  // Ưu tiên tuyến cao hơn khi người chơi đã mở khóa, luân phiên ổn định theo ngày & seq
  const idx = (day + (cang.seq || 0)) % list.length;
  return list[idx].id;
}

export function spawnShipForRoute(cang: PortState, routeId: PortRouteId, day: number): PortShip {
  const r = getRouteDef(routeId);
  return {
    id: nextId(cang, 'ship'),
    routeId: r.id,
    arrivedDay: day,
    departDay: day + r.windowDays - 1,
    maxSlots: r.maxSlots,
    slots: [],
  };
}

export function createInitialPortState(gameState: any): PortState {
  const day = Math.max(1, Number(gameState?.day) || 1);
  const st: PortState = {
    openedDay: day,
    exportRep: 0,
    autoLoad: false,
    equips: {
      cau_cang: 1,
      can_cau: 1,
      kho_lanh: 1,
      kiem_dich: 1,
      xe_nang: 1,
    },
    crates: [],
    ships: [],
    medals: [],
    history: [],
    today: { day, shipsSent: 0, cratesSent: 0, revenue: 0, packCost: 0, repGained: 0 },
    stats: {
      totalShipsSent: 0,
      totalFullShips: 0,
      totalCratesSent: 0,
      totalUnitsExported: 0,
      totalRevenue: 0,
      byRoute: {},
    },
    seq: 1,
  };
  st.ships.push(spawnShipForRoute(st, 'asean', day));
  return st;
}

export function normalizePortState(raw: any, gameState: any): PortState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const day = Math.max(1, Number(gameState?.day) || 1);
  const base = createInitialPortState(gameState);
  base.openedDay = Math.max(1, Math.round(Number(raw.openedDay) || day));
  base.exportRep = Math.max(0, Math.round(Number(raw.exportRep) || 0));
  base.autoLoad = !!raw.autoLoad;
  base.seq = Math.max(1, Math.round(Number(raw.seq) || 1));

  if (raw.equips && typeof raw.equips === 'object') {
    for (const eq of PORT_EQUIPMENTS) {
      const val = Math.round(Number(raw.equips[eq.id]) || 1);
      base.equips[eq.id] = Math.max(1, Math.min(3, val));
    }
  }

  if (Array.isArray(raw.crates)) {
    base.crates = raw.crates
      .filter((c: any) => c && typeof c === 'object' && typeof c.itemId === 'string' && getCatalogItem(c.itemId))
      .map((c: any) => ({
        id: String(c.id || nextId(base, 'crate')),
        itemId: String(c.itemId),
        kind: c.kind === 'xuong' ? 'xuong' : 'fruit',
        qty: Math.max(1, round2(Number(c.qty) || 25)),
        cost: Math.max(0, Math.round(Number(c.cost) || 0)),
        fresh: Math.max(20, Math.min(100, Math.round(Number(c.fresh) || 90))),
        quarantinePassed: !!c.quarantinePassed,
        minigameBonus: Number(c.minigameBonus) > 0 ? 0.15 : 0,
        packedDay: Math.max(1, Math.round(Number(c.packedDay) || day)),
      }));
  }

  if (Array.isArray(raw.ships)) {
    base.ships = raw.ships
      .filter((s: any) => s && typeof s === 'object' && PORT_ROUTES.some((r) => r.id === s.routeId))
      .slice(0, 3)
      .map((s: any) => {
        const route = getRouteDef(s.routeId);
        const slots: PortShipSlot[] = Array.isArray(s.slots)
          ? s.slots
              .filter((sl: any) => sl && typeof sl === 'object' && typeof sl.itemId === 'string')
              .slice(0, route.maxSlots)
              .map((sl: any) => ({
                crateId: String(sl.crateId || ''),
                itemId: String(sl.itemId),
                kind: sl.kind === 'xuong' ? 'xuong' : 'fruit',
                qty: Math.max(1, round2(Number(sl.qty) || 25)),
                cost: Math.max(0, Math.round(Number(sl.cost) || 0)),
                fresh: Math.max(20, Math.min(100, Math.round(Number(sl.fresh) || 90))),
                quarantinePassed: !!sl.quarantinePassed,
                minigameBonus: Number(sl.minigameBonus) > 0 ? 0.15 : 0,
                payoutEst: Math.max(0, Math.round(Number(sl.payoutEst) || 0)),
              }))
          : [];
        return {
          id: String(s.id || nextId(base, 'ship')),
          routeId: route.id,
          arrivedDay: Math.max(1, Math.round(Number(s.arrivedDay) || day)),
          departDay: Math.max(day, Math.round(Number(s.departDay) || day + route.windowDays - 1)),
          maxSlots: route.maxSlots,
          slots,
        };
      });
  }
  if (base.ships.length === 0) {
    base.ships.push(spawnShipForRoute(base, 'asean', day));
  }

  if (Array.isArray(raw.medals)) {
    base.medals = raw.medals.filter((m: any) => typeof m === 'string');
  }
  if (Array.isArray(raw.history)) {
    base.history = raw.history
      .filter((h: any) => h && typeof h === 'object' && typeof h.day === 'number')
      .slice(-14)
      .map((h: any) => ({
        day: Math.round(h.day),
        shipsSent: Math.max(0, Math.round(Number(h.shipsSent) || 0)),
        cratesSent: Math.max(0, Math.round(Number(h.cratesSent) || 0)),
        revenue: Math.max(0, Math.round(Number(h.revenue) || 0)),
        packCost: Math.max(0, Math.round(Number(h.packCost) || 0)),
        rentCost: Math.max(0, Math.round(Number(h.rentCost) || 0)),
        repGained: Math.max(0, Math.round(Number(h.repGained) || 0)),
      }));
  }
  if (raw.today && typeof raw.today === 'object' && Number(raw.today.day) === day) {
    base.today = {
      day,
      shipsSent: Math.max(0, Math.round(Number(raw.today.shipsSent) || 0)),
      cratesSent: Math.max(0, Math.round(Number(raw.today.cratesSent) || 0)),
      revenue: Math.max(0, Math.round(Number(raw.today.revenue) || 0)),
      packCost: Math.max(0, Math.round(Number(raw.today.packCost) || 0)),
      repGained: Math.max(0, Math.round(Number(raw.today.repGained) || 0)),
    };
  }
  if (raw.stats && typeof raw.stats === 'object') {
    base.stats = {
      totalShipsSent: Math.max(0, Math.round(Number(raw.stats.totalShipsSent) || 0)),
      totalFullShips: Math.max(0, Math.round(Number(raw.stats.totalFullShips) || 0)),
      totalCratesSent: Math.max(0, Math.round(Number(raw.stats.totalCratesSent) || 0)),
      totalUnitsExported: Math.max(0, Math.round(Number(raw.stats.totalUnitsExported) || 0)),
      totalRevenue: Math.max(0, Math.round(Number(raw.stats.totalRevenue) || 0)),
      byRoute: typeof raw.stats.byRoute === 'object' && raw.stats.byRoute ? { ...raw.stats.byRoute } : {},
    };
  }
  return base;
}

export function prunePortForExport(gameState: any): void {
  const cang: PortState | undefined = gameState?.cang;
  if (!cang) return;
  if (Array.isArray(cang.history) && cang.history.length > 7) {
    cang.history = cang.history.slice(-7);
  }
}

// ============================================================
// TÍNH TOÁN GIÁ & KẾT NỐI NGUỒN HÀNG (VỰA LOẠI 1 / TIỆM / XƯỞNG)
// ============================================================

export function getPackingFee(cang: PortState, item: PortCatalogItem): number {
  const craneTier = cang.equips.can_cau || 1;
  const mult = craneTier >= 3 ? 0.55 : craneTier === 2 ? 0.75 : 1;
  return Math.round(item.packFee * mult);
}

export function estimateCratePayout(
  cang: PortState,
  route: PortRouteDef,
  item: PortCatalogItem,
  fresh: number,
  minigameBonus: number
): number {
  const craneTier = cang.equips.can_cau || 1;
  const craneMult = craneTier >= 3 ? 1.14 : craneTier === 2 ? 1.06 : 1;
  const labTier = cang.equips.kiem_dich || 1;
  const labMult = labTier >= 3 ? 1.2 : labTier === 2 ? 1.1 : 1;
  const coldTier = cang.equips.kho_lanh || 1;
  const coldMult = item.kind === 'fruit' && coldTier >= 3 ? 1.08 : 1;
  const freshMult = item.kind === 'xuong' ? 1 : fresh >= 92 ? 1.12 : fresh >= 82 ? 1 : 0.85;
  const raw =
    item.crateQty *
    item.baseValuePerUnit *
    route.baseMult *
    craneMult *
    labMult *
    coldMult *
    freshMult *
    (1 + (minigameBonus || 0));
  return Math.round(raw);
}

export function getSourceAvailability(gameState: any): PortSourceAvailability[] {
  const cang: PortState | undefined = gameState?.cang;
  const day = Number(gameState?.day) || 1;
  const vuaStock: any[] = Array.isArray(gameState?.vua?.stock) ? gameState.vua.stock : [];
  const mainInv: Record<string, number> = gameState?.inventory || {};
  const b2Inv: Record<string, number> = gameState?.branches?.branch2?.stash?.inventory || {};
  const xuongStock: any[] = Array.isArray(gameState?.xuong?.stock) ? gameState.xuong.stock : [];
  const asean = getRouteDef('asean');

  return PORT_CATALOG.map((item) => {
    let vuaG1Qty = 0;
    let shopMainQty = 0;
    let shopBranchQty = 0;
    let xuongQty = 0;

    if (item.kind === 'fruit') {
      vuaG1Qty = round2(
        vuaStock
          .filter((l) => l && l.fruitId === item.id && l.grade === 1 && Number(l.kg) > 0)
          .reduce((s, l) => s + Number(l.kg), 0)
      );
      shopMainQty = round2(Math.max(0, Number(mainInv[item.id]) || 0));
      shopBranchQty = round2(Math.max(0, Number(b2Inv[item.id]) || 0));
    } else {
      xuongQty = xuongStock
        .filter(
          (l) =>
            l &&
            l.productId === item.id &&
            Number(l.packs) > 0 &&
            !l.reservedFor &&
            (l.expiryDay === undefined || Number(l.expiryDay) >= day)
        )
        .reduce((s, l) => s + Math.floor(Number(l.packs)), 0);
    }

    const needSelect = round2(item.crateQty * 1.15);
    return {
      item,
      vuaG1Qty,
      shopMainQty,
      shopBranchQty,
      xuongQty,
      canPackVuaG1: item.kind === 'fruit' && vuaG1Qty + 0.001 >= item.crateQty,
      canPackShopSelect: item.kind === 'fruit' && shopMainQty + shopBranchQty + 0.001 >= needSelect,
      canPackXuong: item.kind === 'xuong' && xuongQty >= item.crateQty,
      estPayoutASEAN: cang ? estimateCratePayout(cang, asean, item, 95, 0) : Math.round(item.crateQty * item.baseValuePerUnit * asean.baseMult),
    };
  });
}

function takeVuaGrade1(gameState: any, fruitId: string, needKg: number): { ok: boolean; cost: number; fresh: number } {
  const stock: any[] = gameState?.vua?.stock;
  if (!Array.isArray(stock)) return { ok: false, cost: 0, fresh: 90 };
  const matching = stock
    .filter((l) => l && l.fruitId === fruitId && l.grade === 1 && Number(l.kg) > 0)
    .sort((a, b) => (Number(b.fresh) || 90) - (Number(a.fresh) || 90));
  const total = matching.reduce((s, l) => s + Number(l.kg), 0);
  if (total + 0.001 < needKg) return { ok: false, cost: 0, fresh: 90 };

  let rem = round2(needKg);
  let cost = 0;
  let freshWeighted = 0;
  for (const lot of matching) {
    if (rem <= 0.0001) break;
    const take = round2(Math.min(Number(lot.kg), rem));
    if (take <= 0) continue;
    lot.kg = round2(Number(lot.kg) - take);
    rem = round2(rem - take);
    cost += take * (Number(lot.costPerKg) || 30_000);
    freshWeighted += take * Math.max(60, Math.min(100, Number(lot.fresh) || 94));
  }
  gameState.vua.stock = stock.filter((l) => Number(l.kg) > 0.001);
  return {
    ok: true,
    cost: Math.round(cost),
    fresh: Math.round(freshWeighted / needKg),
  };
}

function takeShopSelect(gameState: any, fruitId: string, crateKg: number): { ok: boolean; cost: number; fresh: number } {
  const grossNeed = round2(crateKg * 1.15);
  const mainInv: Record<string, number> = gameState?.inventory || {};
  const b2Inv: Record<string, number> = gameState?.branches?.branch2?.stash?.inventory || {};
  const mainHave = Math.max(0, Number(mainInv[fruitId]) || 0);
  const b2Have = Math.max(0, Number(b2Inv[fruitId]) || 0);
  if (mainHave + b2Have + 0.001 < grossNeed) return { ok: false, cost: 0, fresh: 88 };

  let rem = grossNeed;
  let cost = 0;
  const mainAvg = Number(gameState?.core?.avgCost?.[fruitId]) || 30_000;
  const b2Avg = Number(gameState?.branches?.branch2?.stash?.avgCost?.[fruitId]) || mainAvg;

  if (mainHave > 0 && rem > 0) {
    const take = round2(Math.min(mainHave, rem));
    mainInv[fruitId] = round2(mainHave - take);
    if (mainInv[fruitId] <= 0.001) delete mainInv[fruitId];
    cost += take * mainAvg;
    rem = round2(rem - take);
  }
  if (b2Have > 0 && rem > 0.001) {
    const take = round2(Math.min(b2Have, rem));
    b2Inv[fruitId] = round2(b2Have - take);
    if (b2Inv[fruitId] <= 0.001) delete b2Inv[fruitId];
    cost += take * b2Avg;
    rem = round2(rem - take);
  }
  return { ok: true, cost: Math.round(cost), fresh: 90 };
}

function takeXuongPacks(gameState: any, productId: string, needPacks: number): { ok: boolean; cost: number; fresh: number } {
  const stock: any[] = gameState?.xuong?.stock;
  const day = Number(gameState?.day) || 1;
  if (!Array.isArray(stock)) return { ok: false, cost: 0, fresh: 98 };
  const matching = stock
    .filter(
      (l) =>
        l &&
        l.productId === productId &&
        Number(l.packs) > 0 &&
        !l.reservedFor &&
        (l.expiryDay === undefined || Number(l.expiryDay) >= day)
    )
    .sort((a, b) => (Number(a.expiryDay) || 999) - (Number(b.expiryDay) || 999));
  const total = matching.reduce((s, l) => s + Math.floor(Number(l.packs)), 0);
  if (total < needPacks) return { ok: false, cost: 0, fresh: 98 };

  let rem = needPacks;
  let cost = 0;
  for (const lot of matching) {
    if (rem <= 0) break;
    const take = Math.min(Math.floor(Number(lot.packs)), rem);
    if (take <= 0) continue;
    lot.packs = Math.floor(Number(lot.packs)) - take;
    rem -= take;
    cost += take * (Number(lot.costPerPack) || 25_000);
  }
  gameState.xuong.stock = stock.filter((l) => Number(l.packs) > 0);
  return { ok: true, cost: Math.round(cost), fresh: 98 };
}

export interface PortActionResult {
  ok: boolean;
  msg: [string, string, string];
  crate?: PortCrate;
  departAnim?: PortDepartAnim;
  newMedals?: PortMedalDef[];
}

export function packExportCrate(
  gameState: any,
  itemId: string,
  source: PortSourceKind,
  minigamePassed: boolean,
  lang: PortLang,
  checkReserve?: (cost: number) => string | null
): PortActionResult {
  const cang: PortState | undefined = gameState?.cang;
  if (!cang) return { ok: false, msg: ['Chưa mở Thương Cảng.', 'Export Port not unlocked.', 'Pelabuhan belum dibuka.'] };
  const item = getCatalogItem(itemId);
  if (!item) return { ok: false, msg: ['Mặt hàng không hợp lệ.', 'Invalid export item.', 'Barang tidak valid.'] };

  const cap = getColdCapacity(cang);
  if (cang.crates.length >= cap) {
    return {
      ok: false,
      msg: [
        `Kho lạnh đã đầy (${cap}/${cap} kiện)! Hãy bốc lên tàu hoặc nâng kho lạnh.`,
        `Cold storage full (${cap}/${cap})! Load a ship or upgrade cold room.`,
        `Gudang penuh (${cap}/${cap})! Muat ke kapal atau upgrade gudang.`,
      ],
    };
  }

  const fee = getPackingFee(cang, item);
  if ((gameState.money || 0) < fee) {
    return {
      ok: false,
      msg: ['Không đủ tiền đóng kiện & kiểm dịch.', 'Not enough cash for packing & quarantine.', 'Uang tidak cukup untuk biaya kemas.'],
    };
  }
  if (checkReserve && gameState.phase === 'shop') {
    const resWarn = checkReserve(fee);
    if (resWarn) {
      return { ok: false, msg: [resWarn, resWarn, resWarn] };
    }
  }

  let res: { ok: boolean; cost: number; fresh: number };
  if (source === 'vua_g1') {
    if (item.kind !== 'fruit') return { ok: false, msg: ['Nguồn không khớp.', 'Invalid source.', 'Sumber tidak cocok.'] };
    res = takeVuaGrade1(gameState, item.id, item.crateQty);
  } else if (source === 'shop_select') {
    if (item.kind !== 'fruit') return { ok: false, msg: ['Nguồn không khớp.', 'Invalid source.', 'Sumber tidak cocok.'] };
    res = takeShopSelect(gameState, item.id, item.crateQty);
  } else {
    if (item.kind !== 'xuong') return { ok: false, msg: ['Nguồn không khớp.', 'Invalid source.', 'Sumber tidak cocok.'] };
    res = takeXuongPacks(gameState, item.id, item.crateQty);
  }

  if (!res.ok) {
    return {
      ok: false,
      msg: ['Kho nguồn chưa đủ số lượng cho 1 kiện.', 'Insufficient stock in selected source.', 'Stok sumber tidak cukup untuk 1 peti.'],
    };
  }

  gameState.money = Math.round((gameState.money || 0) - fee);
  if (cang.today.day !== gameState.day) {
    cang.today = { day: gameState.day, shipsSent: 0, cratesSent: 0, revenue: 0, packCost: 0, repGained: 0 };
  }
  cang.today.packCost += fee;

  const crate: PortCrate = {
    id: nextId(cang, 'cr'),
    itemId: item.id,
    kind: item.kind,
    qty: item.crateQty,
    cost: res.cost + fee,
    fresh: Math.min(100, Math.max(70, res.fresh + (minigamePassed ? 4 : 0))),
    quarantinePassed: minigamePassed,
    minigameBonus: minigamePassed ? 0.15 : 0,
    packedDay: gameState.day,
  };
  cang.crates.push(crate);

  return {
    ok: true,
    crate,
    msg: [
      minigamePassed
        ? `Đã đóng kiện ${item.name[0]} (Chuẩn Kiểm Dịch +15% giá)!`
        : `Đã đóng kiện ${item.name[0]} vào kho lạnh.`,
      minigamePassed
        ? `Packed ${item.name[1]} (Quarantine Passed +15% value)!`
        : `Packed ${item.name[1]} into cold storage.`,
      minigamePassed
        ? `Kemas ${item.name[2]} (Lolos Karantina +15% nilai)!`
        : `Kemas ${item.name[2]} ke gudang dingin.`,
    ],
  };
}

export function loadCrateToShip(gameState: any, crateId: string, shipId: string): PortActionResult {
  const cang: PortState | undefined = gameState?.cang;
  if (!cang) return { ok: false, msg: ['Chưa mở cảng.', 'Port locked.', 'Pelabuhan terkunci.'] };
  const cIdx = cang.crates.findIndex((c) => c.id === crateId);
  if (cIdx < 0) return { ok: false, msg: ['Không tìm thấy kiện.', 'Crate not found.', 'Peti tidak ditemukan.'] };
  const ship = cang.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, msg: ['Không tìm thấy tàu.', 'Ship not found.', 'Kapal tidak ditemukan.'] };
  if (ship.slots.length >= ship.maxSlots) {
    return { ok: false, msg: ['Tàu đã đầy container!', 'Ship is already full!', 'Kapal sudah penuh!'] };
  }
  const crate = cang.crates[cIdx];
  const route = getRouteDef(ship.routeId);
  if (!route.acceptedIds.includes(crate.itemId)) {
    return {
      ok: false,
      msg: [
        `Tuyến ${route.name[0]} không nhập mặt hàng này.`,
        `${route.name[1]} does not accept this item.`,
        `Rute ${route.name[2]} tidak menerima barang ini.`,
      ],
    };
  }
  if (crate.kind === 'fruit' && crate.fresh < route.minFresh) {
    return {
      ok: false,
      msg: [
        `Độ tươi ${crate.fresh}% chưa đạt chuẩn ${route.minFresh}% của tuyến ${route.name[0]}.`,
        `Freshness ${crate.fresh}% below ${route.minFresh}% standard.`,
        `Kesegaran ${crate.fresh}% di bawah standar ${route.minFresh}%.`,
      ],
    };
  }
  const item = getCatalogItem(crate.itemId);
  if (!item) return { ok: false, msg: ['Lỗi mặt hàng.', 'Invalid item.', 'Barang error.'] };

  const payoutEst = estimateCratePayout(cang, route, item, crate.fresh, crate.minigameBonus);
  ship.slots.push({
    crateId: crate.id,
    itemId: crate.itemId,
    kind: crate.kind,
    qty: crate.qty,
    cost: crate.cost,
    fresh: crate.fresh,
    quarantinePassed: crate.quarantinePassed,
    minigameBonus: crate.minigameBonus,
    payoutEst,
  });
  cang.crates.splice(cIdx, 1);

  return {
    ok: true,
    msg: [
      `Đã cẩu ${item.name[0]} lên ${route.shipName[0]}.`,
      `Loaded ${item.name[1]} onto ${route.shipName[1]}.`,
      `Memuat ${item.name[2]} ke ${route.shipName[2]}.`,
    ],
  };
}

export function autoFillShip(gameState: any, shipId: string): PortActionResult {
  const cang: PortState | undefined = gameState?.cang;
  if (!cang) return { ok: false, msg: ['Chưa mở cảng.', 'Port locked.', 'Pelabuhan terkunci.'] };
  const ship = cang.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, msg: ['Không tìm thấy tàu.', 'Ship not found.', 'Kapal tidak ditemukan.'] };
  const route = getRouteDef(ship.routeId);
  let loaded = 0;

  // Ưu tiên bốc kiện có giá trị ước tính cao nhất & hợp lệ vào tàu
  const candidates = [...cang.crates]
    .filter((c) => route.acceptedIds.includes(c.itemId) && (c.kind === 'xuong' || c.fresh >= route.minFresh))
    .sort((a, b) => {
      const ia = getCatalogItem(a.itemId);
      const ib = getCatalogItem(b.itemId);
      const va = ia ? estimateCratePayout(cang, route, ia, a.fresh, a.minigameBonus) : 0;
      const vb = ib ? estimateCratePayout(cang, route, ib, b.fresh, b.minigameBonus) : 0;
      return vb - va;
    });

  for (const crate of candidates) {
    if (ship.slots.length >= ship.maxSlots) break;
    const r = loadCrateToShip(gameState, crate.id, ship.id);
    if (r.ok) loaded++;
  }

  if (loaded === 0) {
    return {
      ok: false,
      msg: ['Không có kiện phù hợp trong kho lạnh cho tàu này.', 'No matching crates in cold storage.', 'Tidak ada peti yang cocok di gudang.'],
    };
  }
  return {
    ok: true,
    msg: [
      `Xe nâng đã xếp nhanh ${loaded} kiện lên tàu!`,
      `Forklift auto-loaded ${loaded} crate(s)!`,
      `Forklift memuat cepat ${loaded} peti!`,
    ],
  };
}

export function checkAndAwardMedals(gameState: any): PortMedalDef[] {
  const cang: PortState | undefined = gameState?.cang;
  if (!cang) return [];
  const newly: PortMedalDef[] = [];
  for (const m of PORT_MEDALS) {
    if (!cang.medals.includes(m.id) && m.check(cang)) {
      cang.medals.push(m.id);
      gameState.money = Math.round((gameState.money || 0) + m.rewardMoney);
      newly.push(m);
    }
  }
  return newly;
}

export function dispatchPortShip(gameState: any, shipId: string): PortActionResult {
  const cang: PortState | undefined = gameState?.cang;
  if (!cang) return { ok: false, msg: ['Chưa mở cảng.', 'Port locked.', 'Pelabuhan belum dibuka.'] };
  const sIdx = cang.ships.findIndex((s) => s.id === shipId);
  if (sIdx < 0) return { ok: false, msg: ['Không tìm thấy tàu.', 'Ship not found.', 'Kapal tidak ditemukan.'] };
  const ship = cang.ships[sIdx];
  if (ship.slots.length === 0) {
    return {
      ok: false,
      msg: ['Tàu chưa có kiện hàng nào! Hãy cẩu ít nhất 1 kiện lên tàu.', 'Ship is empty! Load at least 1 crate first.', 'Kapal kosong! Muat minimal 1 peti dulu.'],
    };
  }

  const route = getRouteDef(ship.routeId);
  const baseTotal = ship.slots.reduce((s, sl) => s + sl.payoutEst, 0);
  const isFull = ship.slots.length >= ship.maxSlots;
  const fullMult = isFull ? 1 + route.fullBonus : 1;
  const revenue = Math.round(baseTotal * fullMult);

  const labTier = cang.equips.kiem_dich || 1;
  const repMult = labTier >= 3 ? 1.3 : 1;
  const minigameCount = ship.slots.filter((sl) => sl.quarantinePassed).length;
  const repRaw = ship.slots.length * route.repPerCrate + (isFull ? route.fullBonusRep : 0) + minigameCount * 8;
  const repGained = Math.round(repRaw * repMult);

  const day = Math.max(1, Number(gameState.day) || 1);
  if (cang.today.day !== day) {
    cang.today = { day, shipsSent: 0, cratesSent: 0, revenue: 0, packCost: 0, repGained: 0 };
  }

  gameState.money = Math.round((gameState.money || 0) + revenue);
  cang.exportRep += repGained;
  // Cộng nhẹ uy tín tiệm (tối đa 100) khi xuất khẩu thành công
  if (typeof gameState.reputation === 'number') {
    gameState.reputation = Math.min(100, round2(gameState.reputation + (isFull ? 0.6 : 0.3)));
  }

  cang.today.shipsSent += 1;
  cang.today.cratesSent += ship.slots.length;
  cang.today.revenue += revenue;
  cang.today.repGained += repGained;

  cang.stats.totalShipsSent += 1;
  if (isFull) cang.stats.totalFullShips += 1;
  cang.stats.totalCratesSent += ship.slots.length;
  cang.stats.totalUnitsExported += ship.slots.reduce((s, sl) => s + sl.qty, 0);
  cang.stats.totalRevenue += revenue;
  cang.stats.byRoute[route.id] = (cang.stats.byRoute[route.id] || 0) + 1;

  const departAnim: PortDepartAnim = {
    shipId: ship.id,
    routeId: route.id,
    startedAt: Date.now(),
    revenue,
    repGained,
    slotsCount: ship.slots.length,
    maxSlots: ship.maxSlots,
  };

  // Thay bằng tàu mới cập bến
  cang.ships.splice(sIdx, 1);
  const existingRoutes = cang.ships.map((s) => s.routeId);
  const nextRoute = pickRouteForDay(cang, day + cang.stats.totalShipsSent, existingRoutes);
  cang.ships.push(spawnShipForRoute(cang, nextRoute, day));

  const newMedals = checkAndAwardMedals(gameState);

  return {
    ok: true,
    departAnim,
    newMedals,
    msg: [
      `Tàu ${route.flag} ${route.shipName[0]} rời cảng! Thu về +${revenue.toLocaleString('vi-VN')}đ & +${repGained} Uy tín Cảng.`,
      `${route.flag} ${route.shipName[1]} departed! Earned +${revenue.toLocaleString('en-US')}đ & +${repGained} Export Rep.`,
      `${route.flag} ${route.shipName[2]} berlayar! Dapat +${revenue.toLocaleString('id-ID')}đ & +${repGained} Rep Ekspor.`,
    ],
  };
}

export function upgradePortEquip(
  gameState: any,
  equipId: PortEquipId,
  checkReserve?: (cost: number) => string | null
): PortActionResult {
  const cang: PortState | undefined = gameState?.cang;
  if (!cang) return { ok: false, msg: ['Chưa mở cảng.', 'Port locked.', 'Pelabuhan terkunci.'] };
  const def = getEquipDef(equipId);
  const curTier = cang.equips[equipId] || 1;
  if (curTier >= 3) return { ok: false, msg: ['Đã đạt cấp tối đa!', 'Already at max tier!', 'Sudah level maksimal!'] };
  const nextTier = def.tiers.find((t) => t.tier === curTier + 1);
  if (!nextTier) return { ok: false, msg: ['Lỗi nâng cấp.', 'Upgrade error.', 'Error upgrade.'] };

  if (cang.exportRep < nextTier.minExportRep) {
    return {
      ok: false,
      msg: [
        `Cần ${nextTier.minExportRep} Uy tín Cảng (đang có ${cang.exportRep}).`,
        `Need ${nextTier.minExportRep} Export Rep (have ${cang.exportRep}).`,
        `Perlu ${nextTier.minExportRep} Rep Ekspor (punya ${cang.exportRep}).`,
      ],
    };
  }
  if ((gameState.money || 0) < nextTier.cost) {
    return {
      ok: false,
      msg: ['Chưa đủ vốn để nâng cấp thiết bị cảng.', 'Insufficient cash for port upgrade.', 'Uang belum cukup untuk upgrade alat.'],
    };
  }
  if (checkReserve && gameState.phase === 'shop') {
    const resWarn = checkReserve(nextTier.cost);
    if (resWarn) return { ok: false, msg: [resWarn, resWarn, resWarn] };
  }

  gameState.money = Math.round((gameState.money || 0) - nextTier.cost);
  cang.equips[equipId] = nextTier.tier;

  // Nếu nâng Cầu Cảng -> điều động thêm tàu cập bến ngay cho đủ số bến
  const maxBerths = getMaxBerths(cang);
  const day = Math.max(1, Number(gameState.day) || 1);
  while (cang.ships.length < maxBerths) {
    const used = cang.ships.map((s) => s.routeId);
    cang.ships.push(spawnShipForRoute(cang, pickRouteForDay(cang, day + cang.ships.length, used), day));
  }

  const newMedals = checkAndAwardMedals(gameState);

  return {
    ok: true,
    newMedals,
    msg: [
      `Đã nâng cấp ${nextTier.name[0]} (Cấp ${nextTier.tier})!`,
      `Upgraded to ${nextTier.name[1]} (Tier ${nextTier.tier})!`,
      `Berhasil upgrade ${nextTier.name[2]} (Lv ${nextTier.tier})!`,
    ],
  };
}

export function onPortDayEnd(gameState: any, logInvest?: (cat: string, label: string, amount: number, opts?: any) => void): void {
  const cang: PortState | undefined = gameState?.cang;
  if (!cang) return;
  const day = Math.max(1, Number(gameState.day) || 1);

  if (cang.today.day !== day) {
    cang.today = { day, shipsSent: 0, cratesSent: 0, revenue: 0, packCost: 0, repGained: 0 };
  }

  // Nếu có Đội Xe Đầu Kéo (xe_nang >= 3) & người chơi bật autoLoad -> tự xếp kiện phù hợp vào tàu sắp rời bến
  if (cang.equips.xe_nang >= 3 && cang.autoLoad && cang.crates.length > 0) {
    const expiringSoon = [...cang.ships].sort((a, b) => a.departDay - b.departDay);
    for (const sh of expiringSoon) {
      if (sh.slots.length < sh.maxSlots && cang.crates.length > 0) {
        autoFillShip(gameState, sh.id);
      }
    }
  }

  // Nếu tàu hết hạn đậu bến mà đã có hàng -> tự động xuất bến cuối ngày!
  const toSail = cang.ships.filter((s) => s.departDay <= day && s.slots.length > 0).map((s) => s.id);
  for (const sid of toSail) {
    dispatchPortShip(gameState, sid);
  }

  // Trừ phí thuê bến cảng hằng ngày
  const rent = getDailyPortRent(cang);
  if (rent > 0) {
    gameState.money = Math.round((gameState.money || 0) - rent);
    if (logInvest) {
      try {
        logInvest('cang', 'Thuê bến Thương Cảng', rent, { unit: 'cang', ref: 'port_rent' });
      } catch {
        // ignore
      }
    }
  }

  // Ghi nhận báo cáo ngày của cảng
  if (!cang.history.some((h) => h.day === day)) {
    cang.history.push({
      day,
      shipsSent: cang.today.shipsSent,
      cratesSent: cang.today.cratesSent,
      revenue: cang.today.revenue,
      packCost: cang.today.packCost,
      rentCost: rent,
      repGained: cang.today.repGained,
    });
    if (cang.history.length > 14) cang.history = cang.history.slice(-14);
  }
}

export function onPortMorning(gameState: any): void {
  const cang: PortState | undefined = gameState?.cang;
  if (!cang) return;
  const day = Math.max(1, Number(gameState.day) || 1);

  // Reset thống kê ngày mới
  cang.today = { day, shipsSent: 0, cratesSent: 0, revenue: 0, packCost: 0, repGained: 0 };

  // Hao hụt độ tươi của các kiện trái cây trong kho lạnh (IQF Cấp 3 không hao!)
  const coldTier = cang.equips.kho_lanh || 1;
  const decay = coldTier >= 3 ? 0 : coldTier === 2 ? 3 : 8;
  if (decay > 0) {
    cang.crates = cang.crates
      .map((c) => {
        if (c.kind === 'xuong') return c;
        return { ...c, fresh: Math.max(0, c.fresh - decay) };
      })
      .filter((c) => c.kind === 'xuong' || c.fresh >= 45);
  }

  // Thay các tàu trống hết lịch hẹn ngày hôm qua bằng tàu mới
  cang.ships = cang.ships.filter((s) => s.departDay >= day);
  const maxBerths = getMaxBerths(cang);
  while (cang.ships.length < maxBerths) {
    const used = cang.ships.map((s) => s.routeId);
    cang.ships.push(spawnShipForRoute(cang, pickRouteForDay(cang, day + cang.ships.length, used), day));
  }
}

// ============================================================
// ĐỒ HỌA PIXEL-ART CANVAS (SAIGON RIVER EXPORT PORT)
// ============================================================

interface CloudSprite {
  x: number;
  y: number;
  w: number;
  speed: number;
}
interface GullSprite {
  x: number;
  y: number;
  phase: number;
  speed: number;
}
interface SmokePuff {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export interface PortCanvasVisualState {
  clouds: CloudSprite[];
  gulls: GullSprite[];
  smokes: SmokePuff[];
  craneTrolleyX: number;
  craneTargetX: number;
  forkliftX: number;
  forkliftDir: number;
  lastTick: number;
  departAnim: PortDepartAnim | null;
}

export function createPortCanvasVisual(): PortCanvasVisualState {
  return {
    clouds: [
      { x: 24, y: 12, w: 28, speed: 4.5 },
      { x: 108, y: 8, w: 36, speed: 3.2 },
      { x: 184, y: 16, w: 24, speed: 5.1 },
    ],
    gulls: [
      { x: 40, y: 19, phase: 0, speed: 9 },
      { x: 140, y: 14, phase: 2.1, speed: 11 },
      { x: 210, y: 23, phase: 4.2, speed: 8 },
    ],
    smokes: [],
    craneTrolleyX: 115,
    craneTargetX: 165,
    forkliftX: 38,
    forkliftDir: 1,
    lastTick: typeof performance !== 'undefined' ? performance.now() : 0,
    departAnim: null,
  };
}

function drawPixelShip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  route: PortRouteDef,
  slotsCount: number,
  maxSlots: number,
  bobY: number,
  isSailing: boolean
) {
  const sy = Math.round(y + bobY);
  const sx = Math.round(x);

  // Sóng bọt nước mũi/đuôi tàu
  ctx.fillStyle = isSailing ? '#e0f2fe' : 'rgba(224,242,254,0.65)';
  ctx.fillRect(sx - 3, sy + 13, 52, 2);
  if (isSailing) {
    ctx.fillRect(sx - 12, sy + 12, 8, 2);
    ctx.fillRect(sx - 18, sy + 14, 5, 1);
  }

  // Thân tàu dưới (mớn nước đỏ gạch)
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(sx + 2, sy + 10, 42, 4);
  ctx.fillRect(sx + 44, sy + 10, 3, 2);

  // Thân tàu trên (màu tuyến)
  ctx.fillStyle = route.hullColor;
  ctx.fillRect(sx, sy + 5, 46, 5);
  ctx.fillRect(sx + 46, sy + 6, 3, 3);
  ctx.fillStyle = route.accentColor;
  ctx.fillRect(sx + 2, sy + 6, 42, 1);

  // Cabin lái phía sau
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(sx + 3, sy - 4, 10, 9);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(sx + 3, sy - 4, 10, 2);
  // Cửa kính cabin
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(sx + 5, sy - 1, 7, 2);
  // Ống khói + radar
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(sx + 4, sy - 8, 4, 4);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(sx + 4, sy - 9, 4, 1);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(sx + 10, sy - 9, 1, 5);

  // Container xếp trên boong (hiển thị theo số slot đã nạp!)
  const boxColors = ['#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#ec4899'];
  for (let i = 0; i < maxSlots; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = sx + 15 + col * 9;
    const by = sy + 1 - row * 5;
    if (i < slotsCount) {
      ctx.fillStyle = boxColors[i % boxColors.length];
      ctx.fillRect(bx, by, 8, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(bx + 1, by + 1, 6, 1);
    } else {
      ctx.fillStyle = 'rgba(15,23,42,0.22)';
      ctx.fillRect(bx, by + 2, 8, 2);
    }
  }

  // Bong bóng "TÙUU!" khi tàu kéo còi nhổ neo
  if (isSailing) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + 2, sy - 20, 23, 9);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sx + 3, sy - 19, 21, 7);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 6px monospace';
    ctx.fillText('TUU!', sx + 6, sy - 13);
  }
}

export function renderPortCanvas(
  canvas: HTMLCanvasElement,
  cang: PortState,
  vis: PortCanvasVisualState,
  nowMs: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width; // 240
  const H = canvas.height; // 104
  ctx.imageSmoothingEnabled = false;

  const dt = Math.min(0.1, Math.max(0.001, (nowMs - vis.lastTick) / 1000));
  vis.lastTick = nowMs;

  // 1. Bầu trời nhiệt đới buổi sớm
  const sky = ctx.createLinearGradient(0, 0, 0, 56);
  sky.addColorStop(0, '#38bdf8');
  sky.addColorStop(0.65, '#bae6fd');
  sky.addColorStop(1, '#fef3c7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 58);

  // Mặt trời pixel
  ctx.fillStyle = '#fde047';
  ctx.fillRect(198, 10, 12, 12);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(196, 12, 16, 8);
  ctx.fillRect(200, 8, 8, 16);

  // Mây trôi
  for (const cl of vis.clouds) {
    cl.x += cl.speed * dt;
    if (cl.x > W + 15) cl.x = -cl.w - 10;
    const cx = Math.round(cl.x);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(cx, cl.y, cl.w, 5);
    ctx.fillRect(cx + 4, cl.y - 3, cl.w - 9, 3);
  }

  // Cầu dây văng Sài Gòn phía xa (phải)
  ctx.fillStyle = '#64748b';
  ctx.fillRect(160, 44, 80, 2);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(190, 22, 3, 24);
  ctx.fillRect(222, 24, 3, 22);
  ctx.strokeStyle = 'rgba(241,245,249,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(191, 23);
  ctx.lineTo(174, 44);
  ctx.moveTo(192, 23);
  ctx.lineTo(208, 44);
  ctx.moveTo(223, 25);
  ctx.lineTo(210, 44);
  ctx.stroke();

  // Hải âu bay
  for (const g of vis.gulls) {
    g.x += g.speed * dt;
    if (g.x > W + 10) g.x = -10;
    const flap = Math.sin(nowMs / 180 + g.phase) > 0;
    const gx = Math.round(g.x);
    const gy = Math.round(g.y + Math.sin(nowMs / 400 + g.phase) * 1.5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(gx, gy, 2, 1);
    ctx.fillRect(gx - 2, flap ? gy - 1 : gy + 1, 2, 1);
    ctx.fillRect(gx + 2, flap ? gy - 1 : gy + 1, 2, 1);
  }

  // 2. Đường chân trời bờ bên kia & Sông Sài Gòn
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 44, 162, 4);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 42, 42, 4);

  const river = ctx.createLinearGradient(0, 46, 0, H);
  river.addColorStop(0, '#0284c7');
  river.addColorStop(0.55, '#0369a1');
  river.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = river;
  ctx.fillRect(0, 46, W, H - 46);

  // Sóng lăn tăn
  const waveOffset = Math.floor(nowMs / 240) % 24;
  ctx.fillStyle = 'rgba(186,230,253,0.38)';
  for (let wy = 52; wy < H - 4; wy += 9) {
    for (let wx = -24 + ((wy * 7 + waveOffset) % 24); wx < W; wx += 26) {
      ctx.fillRect(wx, wy, 7, 1);
    }
  }

  // Phao tiêu xanh/đỏ ngoài luồng
  const buoyBob = Math.round(Math.sin(nowMs / 350));
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(225, 58 + buoyBob, 4, 5);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(226, 56 + buoyBob, 2, 2);

  // 3. Cầu Cảng Bê Tông (bên trái -> mở rộng theo cấp cau_cang)
  const berthTier = cang.equips.cau_cang || 1;
  const dockW = berthTier >= 3 ? 130 : berthTier === 2 ? 124 : 114;
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 46, dockW, 58);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 46, dockW, 52);
  // Cọc trụ cầu cảng
  ctx.fillStyle = '#1e293b';
  for (let px = 8; px < dockW; px += 18) {
    ctx.fillRect(px, 96, 4, 8);
  }
  // Vạch an toàn vàng/đen mép cảng
  for (let py = 48; py < 96; py += 6) {
    ctx.fillStyle = py % 12 === 0 ? '#facc15' : '#1e293b';
    ctx.fillRect(dockW - 3, py, 3, 3);
  }

  // 4. Kho Lạnh Xuất Khẩu (trên bến, trái trên)
  const coldTier = cang.equips.kho_lanh || 1;
  ctx.fillStyle = coldTier >= 3 ? '#0284c7' : coldTier === 2 ? '#0ea5e9' : '#64748b';
  ctx.fillRect(4, 30, 38, 22);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(6, 33, 34, 15);
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(6, 30, 34, 3);
  // Biểu tượng tuyết / nhiệt độ
  ctx.fillStyle = coldTier >= 3 ? '#38bdf8' : '#0284c7';
  ctx.fillRect(10, 37, 6, 6);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(22, 39, 10, 9); // cửa kho lạnh
  if (coldTier >= 2) {
    // Cục nóng điều hòa công nghiệp trên nóc
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(12, 26, 12, 4);
    ctx.fillStyle = Math.floor(nowMs / 150) % 2 === 0 ? '#38bdf8' : '#94a3b8';
    ctx.fillRect(14, 27, 3, 2);
    ctx.fillRect(19, 27, 3, 2);
  }

  // 5. Cổng Soi Kiểm Dịch (giữa bến)
  const labTier = cang.equips.kiem_dich || 1;
  ctx.fillStyle = labTier >= 3 ? '#15803d' : labTier === 2 ? '#0d9488' : '#78716c';
  ctx.fillRect(48, 38, 22, 16);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(51, 41, 16, 10);
  // Tia quét xanh lá trên cổng soi (nếu cấp >= 2)
  if (labTier >= 2) {
    const scanY = 42 + (Math.floor(nowMs / 120) % 7);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(52, scanY, 14, 1);
  } else {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(54, 44, 10, 4);
  }

  // 6. Kiện hàng chờ sẵn trên bến
  const waitingCrates = Math.min(6, cang.crates.length);
  for (let i = 0; i < waitingCrates; i++) {
    const cx = 8 + (i % 3) * 10;
    const cy = 58 + Math.floor(i / 3) * 8;
    ctx.fillStyle = i % 2 === 0 ? '#d97706' : '#059669';
    ctx.fillRect(cx, cy, 8, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(cx + 1, cy + 1, 6, 1);
  }

  // 7. Xe Nâng chạy qua lại trên cầu cảng
  const forkTier = cang.equips.xe_nang || 1;
  vis.forkliftX += vis.forkliftDir * (forkTier >= 3 ? 22 : forkTier === 2 ? 15 : 9) * dt;
  if (vis.forkliftX > dockW - 22) vis.forkliftDir = -1;
  if (vis.forkliftX < 38) vis.forkliftDir = 1;
  const fx = Math.round(vis.forkliftX);
  const fy = 78;
  ctx.fillStyle = forkTier >= 3 ? '#2563eb' : forkTier === 2 ? '#f59e0b' : '#ea580c';
  ctx.fillRect(fx, fy, 11, 6);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(fx + 1, fy + 6, 3, 2);
  ctx.fillRect(fx + 7, fy + 6, 3, 2);
  ctx.fillStyle = '#94a3b8';
  const prongX = vis.forkliftDir > 0 ? fx + 11 : fx - 3;
  ctx.fillRect(prongX, fy + 2, 3, 4);
  if (cang.crates.length > 0) {
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(prongX, fy - 2, 4, 4);
  }

  // 8. Các tàu đang đậu ở 1–3 bến
  const berthY = [54, 72, 88];
  for (let i = 0; i < cang.ships.length && i < 3; i++) {
    const ship = cang.ships[i];
    const route = getRouteDef(ship.routeId);
    const bob = Math.sin(nowMs / 500 + i * 1.4) * 1.2;
    const shipX = dockW + 6 + (i % 2) * 8;
    const shipY = berthY[i];
    drawPixelShip(ctx, shipX, shipY, route, ship.slots.length, ship.maxSlots, bob, false);

    // Tạo khói tàu nhẹ
    if (Math.random() < 0.08) {
      vis.smokes.push({ x: shipX + 6, y: shipY - 10, age: 0, maxAge: 1.5 });
    }
  }

  // 9. Cần cẩu container (đặt mép cảng, vươn cần ra bến tàu!)
  const craneTier = cang.equips.can_cau || 1;
  const craneColor = craneTier >= 3 ? '#dc2626' : craneTier === 2 ? '#ea580c' : '#eab308';
  const craneBaseX = dockW - 18;
  // Trụ tháp
  ctx.fillStyle = craneColor;
  ctx.fillRect(craneBaseX, 24, 5, 42);
  // Cần ngang vươn ra mặt nước
  ctx.fillRect(craneBaseX - 10, 24, 68, 4);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(craneBaseX + 1, 20, 4, 4);
  // Xe con & cáp cẩu chuyển động nhịp nhàng
  vis.craneTargetX = craneBaseX + 12 + (Math.sin(nowMs / 1300) * 0.5 + 0.5) * 38;
  vis.craneTrolleyX += (vis.craneTargetX - vis.craneTrolleyX) * Math.min(1, dt * 4);
  const tx = Math.round(vis.craneTrolleyX);
  const hookDrop = 10 + Math.round((Math.cos(nowMs / 900) * 0.5 + 0.5) * 8);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(tx, 28, 6, 3);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(tx + 2, 31, 1, hookDrop);
  ctx.fillStyle = craneTier >= 3 ? '#38bdf8' : '#f59e0b';
  ctx.fillRect(tx - 1, 31 + hookDrop, 7, 5);

  // 10. Hiệu ứng tàu xuất bến (chạy ngang sông + pháo hoa tiền)
  if (vis.departAnim) {
    const elapsed = (nowMs - vis.departAnim.startedAt) / 1000;
    if (elapsed > 2.8) {
      vis.departAnim = null;
    } else {
      const progress = Math.min(1, elapsed / 2.6);
      const sailX = dockW + 24 + progress * (W - dockW + 20);
      const route = getRouteDef(vis.departAnim.routeId);
      drawPixelShip(ctx, sailX, 78, route, vis.departAnim.slotsCount, vis.departAnim.maxSlots, Math.sin(nowMs / 220), true);
    }
  }

  // 11. Khói ống tàu
  vis.smokes = vis.smokes.filter((s) => {
    s.age += dt;
    if (s.age >= s.maxAge) return false;
    const p = s.age / s.maxAge;
    ctx.fillStyle = `rgba(241,245,249,${(1 - p) * 0.65})`;
    ctx.fillRect(Math.round(s.x - p * 12), Math.round(s.y - p * 14), 4, 3);
    return true;
  });
}
