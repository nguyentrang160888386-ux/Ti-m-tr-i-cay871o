// Con Phố Sài Gòn Trượt Ngang Khi Chuẩn Bị Mở Cửa Bán Hàng (Prep Street Panning & Neighbor Stalls)
// Cho phép di chuyển màn hình qua lại (Trái - Giữa - Phải) trước khi mở cửa và ghé 4 quán hàng xóm trên phố.

export type StreetZoneId = 'shipper' | 'cafe' | 'center' | 'taphoa' | 'news_che';

export interface PrepStreetRuntime {
  U: (type: any, props?: any, key?: any) => any;
  C: any;
  useState: <T>(init: T | (() => T)) => [T, (v: T | ((prev: T) => T)) => void];
  useEffect: (fn: () => void | (() => void), deps?: any[]) => void;
  useRef: <T>(init: T) => { current: T };
  V: any;
  H: { play: (sfx: string, opts?: any) => void };
  G: (text: string, kind?: 'info' | 'good' | 'bad' | 'money', ms?: number) => void;
  P: (money: number) => string;
  R: (text: string, params?: any) => string;
  wa: () => string;
  W: any;
  yB: any;
  EB: any;
  Do: (id: string) => any;
  Oo: (id: string) => any;
  F: () => any;
  Rz?: (app: any, facing?: string, pose?: string, frame?: number, blink?: boolean, mood?: string) => HTMLCanvasElement;
  hW?: (ctx: CanvasRenderingContext2D, id: string, x: number, y: number) => void;
  _W?: (ctx: CanvasRenderingContext2D, id: string, x: number, y: number) => void;
}

export interface StreetZoneSpec {
  id: StreetZoneId;
  panX: number;
  worldX0: number;
  worldX1: number;
  icon: string;
  shortLabel: [string, string, string];
  title: [string, string, string];
  subtitle: [string, string, string];
  npcName: [string, string, string];
  npcQuote: [string, string, string];
  accent: string;
  bgTint: string;
}

export const STREET_MIN_PAN = -270;
export const STREET_MAX_PAN = 270;
export const STREET_STATIC_PAD = 360;

export const STREET_ZONES: StreetZoneSpec[] = [
  {
    id: 'shipper',
    panX: -260,
    worldX0: -280,
    worldX1: -152,
    icon: '🛵',
    shortLabel: ['Trạm Ship', 'Riders', 'Pos Kurir'],
    title: ['Trạm Shipper Áo Xanh LẹLẹ', 'LeLe Green Riders Hub', 'Pos Kurir Hijau LeLe'],
    subtitle: ['Ngã tư đầu hẻm · Giao đơn sỉ & Trà đá tài xế', 'Alley corner · Pre-orders & Rider tea station', 'Sudut gang · Pesanan pagi & teh kurir'],
    npcName: ['Tài xế Minh LẹLẹ', 'Rider Minh LeLe', 'Kurir Minh LeLe'],
    npcQuote: [
      'Sáng sớm làm ly trà đá mát ruột, nổ đơn đầu ngày chạy vèo vèo luôn chủ tiệm ơi!',
      'A cold morning iced tea keeps us riders energized for your shop orders all day!',
      'Segelas es teh pagi bikin kurir semangat antar pesanan tokomu seharian!',
    ],
    accent: '#2f9a4a',
    bgTint: '#eefaf0',
  },
  {
    id: 'cafe',
    panX: -145,
    worldX0: -144,
    worldX1: -10,
    icon: '☕',
    shortLabel: ['Cà Phê', 'Coffee', 'Kopi'],
    title: ['Cà Phê Vợt & Điểm Tâm Chú Tư', "Uncle Tu's Sock-Filter Coffee & Breakfast", 'Kopi Saring & Sarapan Paman Tu'],
    subtitle: ['Sát vách bên trái · Tiếp sức nhân viên & Chủ tiệm', 'Left next-door · Morning boost for staff & owner', 'Sebelah kiri · Semangat pagi staf & pemilik'],
    npcName: ['Chú Tư Cà Phê', 'Uncle Tu', 'Paman Tu'],
    npcQuote: [
      'Nước sôi mới pha vợt thơm phức đây! Mời mấy đứa nhỏ bên tiệm ly cà phê cho tỉnh táo bán hàng nghen!',
      'Freshly brewed sock-filter Saigon coffee! Treat your staff to a cup so they work sharp today!',
      'Kopi saring hangat baru diseduh! Traktir stafmu biar semangat jualan hari ini!',
    ],
    accent: '#c86428',
    bgTint: '#fff7ec',
  },
  {
    id: 'center',
    panX: 0,
    worldX0: -8,
    worldX1: 188,
    icon: '🍉',
    shortLabel: ['Tiệm Mình', 'My Shop', 'Tokoku'],
    title: ['Tiệm Trái Cây Của Bạn', 'Your Fruit Shop', 'Toko Buahmu'],
    subtitle: ['Trung tâm con phố · Sắp sọt hàng & Mở cửa đón khách', 'Center of the street · Stock crates & Open for business', 'Tengah jalan · Tata keranjang & Buka toko'],
    npcName: ['Chủ tiệm', 'Shopkeeper', 'Pemilik Toko'],
    npcQuote: [
      'Vuốt màn hình qua trái hoặc phải để dạo phố sáng, ghé các quán hàng xóm trước khi mở cửa nhé!',
      'Swipe left or right on the street to visit neighboring stalls before opening for business!',
      'Geser layar ke kiri atau kanan untuk mengunjungi warung tetangga sebelum buka toko!',
    ],
    accent: '#d9412f',
    bgTint: '#fffdf7',
  },
  {
    id: 'taphoa',
    panX: 145,
    worldX0: 190,
    worldX1: 322,
    icon: '🧂',
    shortLabel: ['Tạp Hóa', 'Grocer', 'Kelontong'],
    title: ['Tiệm Tạp Hóa & Gia Vị Cô Ba', "Auntie Ba's Corner Grocery & Spices", 'Toko Kelontong & Bumbu Bibi Ba'],
    subtitle: ['Sát vách bên phải · Muối ớt Tây Ninh, Sữa đặc & Trái cây quê giá hời', 'Right next-door · Tay Ninh chili salt, condensed milk & discount fruit crate', 'Sebelah kanan · Garam cabai, susu kental & keranjang buah murah'],
    npcName: ['Cô Ba Tạp Hóa', 'Auntie Ba', 'Bibi Ba'],
    npcQuote: [
      'Sáng nay dưới quê mới gửi lên rổ trái cây tươi roi rói với mẻ muối tôm Tây Ninh thơm cay, con coi lấy thêm nè!',
      'Fresh countryside fruit basket and authentic Tay Ninh chili salt just arrived this morning!',
      'Keranjang buah segar dari desa dan garam cabai spesial baru tiba pagi ini!',
    ],
    accent: '#2d6fd1',
    bgTint: '#f0f7ff',
  },
  {
    id: 'news_che',
    panX: 260,
    worldX0: 330,
    worldX1: 460,
    icon: '📻',
    shortLabel: ['Chè & Tin', 'News & Sweet', 'Berita & Es'],
    title: ['Góc Loa Phường, Bản Tin & Quán Chè Chị Năm', "Ward Speaker, Street Forecast & Sister Nam's Sweet Soup", 'Info Lingkungan & Warung Es Manis Kak Nam'],
    subtitle: ['Cuối phố cây xanh · Xem dự báo món Hot & Bán sỉ trái cây làm chè giá cao', 'Shady street end · Check daily hot trends & sell fruit to the sweet soup stall', 'Ujung jalan rindang · Cek tren kuliner & jual buah harga tinggi'],
    npcName: ['Chị Năm Quán Chè', 'Sister Nam', 'Kak Nam'],
    npcQuote: [
      'Loa phường mới báo thời tiết hôm nay đó em! Sẵn bên em có trái cây tươi chia lại cho chị vài ký nấu chè nghen, chị trả giá cao!',
      'The street speaker just announced today weather! Also spare me a few kilos of fresh fruit for my sweet soup—I pay premium!',
      'Speaker jalan baru mengumumkan cuaca hari ini! Jual juga beberapa kilo buah segar untuk es manisku dengan harga tinggi!',
    ],
    accent: '#b83280',
    bgTint: '#fdf2f8',
  },
];

let rt: PrepStreetRuntime | null = null;
let currentPanX = 0;
let targetPanX = 0;
let activeModalZone: StreetZoneId | null = null;
let lastKnownDay = -1;
let lastDragReleaseAt = 0;
let currentEye: any = null;
const uiListeners = new Set<() => void>();

function notifyUI(): void {
  uiListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore
    }
  });
}

export function subscribePrepStreet(fn: () => void): () => void {
  uiListeners.add(fn);
  return () => uiListeners.delete(fn);
}

export function registerPrepStreetRuntime(runtime: PrepStreetRuntime): void {
  rt = runtime;
}

function getLangIdx(): 0 | 1 | 2 {
  try {
    const l = rt?.wa?.();
    if (l === 'en') return 1;
    if (l === 'id') return 2;
  } catch {
    // ignore
  }
  return 0;
}

function tr3(vi: string, en: string, id?: string): string {
  const idx = getLangIdx();
  if (idx === 1) return en;
  if (idx === 2) return id || en;
  return vi;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function getNearestZone(pan: number = targetPanX): StreetZoneSpec {
  let best = STREET_ZONES[2];
  let bestDist = Infinity;
  for (const z of STREET_ZONES) {
    const d = Math.abs(z.panX - pan);
    if (d < bestDist) {
      bestDist = d;
      best = z;
    }
  }
  return best;
}

export function setStreetTargetPan(pan: number, playSfx = false): void {
  const next = clamp(Math.round(pan), STREET_MIN_PAN, STREET_MAX_PAN);
  const prevZone = getNearestZone(targetPanX).id;
  targetPanX = next;
  if (currentEye) {
    currentEye.targetPanX = next;
  }
  const nextZone = getNearestZone(next).id;
  if (playSfx && rt?.H) {
    rt.H.play('tap');
  }
  if (prevZone !== nextZone) {
    notifyUI();
  }
}

export function jumpToStreetZone(zoneId: StreetZoneId, openModal = false): void {
  const spec = STREET_ZONES.find((z) => z.id === zoneId) || STREET_ZONES[2];
  setStreetTargetPan(spec.panX, true);
  if (openModal && zoneId !== 'center') {
    activeModalZone = zoneId;
  } else if (zoneId === 'center') {
    activeModalZone = null;
  }
  notifyUI();
}

export function stepStreetZone(dir: -1 | 1): void {
  const cur = getNearestZone(targetPanX);
  const idx = STREET_ZONES.findIndex((z) => z.id === cur.id);
  const nextIdx = clamp(idx + dir, 0, STREET_ZONES.length - 1);
  if (nextIdx !== idx) {
    jumpToStreetZone(STREET_ZONES[nextIdx].id, false);
  }
}

export function openStreetZoneModal(zoneId: StreetZoneId): void {
  if (zoneId === 'center') {
    activeModalZone = null;
    setStreetTargetPan(0, true);
    notifyUI();
    return;
  }
  const spec = STREET_ZONES.find((z) => z.id === zoneId);
  if (spec) {
    setStreetTargetPan(spec.panX, false);
  }
  if (rt?.H) rt.H.play('page');
  activeModalZone = zoneId;
  notifyUI();
}

export function closeStreetZoneModal(): void {
  if (!activeModalZone) return;
  if (rt?.H) rt.H.play('tap');
  activeModalZone = null;
  notifyUI();
}

export function consumeDragClick(): boolean {
  return performance.now() - lastDragReleaseAt < 260;
}

// Deterministic daily hash from (seed, day, salt)
function dayHash(state: any, salt: number): number {
  const seed = (Number(state?.seed) || 12345) >>> 0;
  const day = (Number(state?.day) || 1) >>> 0;
  let h = (seed ^ (day * 2654435761) ^ (salt * 1597334677)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

// Get unlocked fruits for current shop level
function getUnlockedFruits(state: any): any[] {
  const allFruits = rt?.F?.()?.fruits ?? [];
  const lv = Number(state?.level) || 1;
  const list = allFruits.filter((f: any) => (f?.unlock?.shopLevel ?? 1) <= lv);
  return list.length > 0 ? list : allFruits.slice(0, 4);
}

// Daily deals & offers generator (deterministic per day)
export interface DailyStreetOffers {
  // Cafe Chu Tu
  cafeDone: boolean;
  cafeChoice: number;
  cafeTier2Cost: number;
  cafeTier3Cost: number;
  // Tap Hoa Co Ba
  spiceDone: boolean;
  spiceCost: number;
  fruitDealDone: boolean;
  fruitDealFruit: any;
  fruitDealKg: number;
  fruitDealCost: number;
  fruitDealOrigCost: number;
  // Shipper LeLe
  shipTeaDone: boolean;
  shipTeaCost: number;
  shipOrderDone: boolean;
  shipOrderFruit: any;
  shipOrderKg: number;
  shipOrderPayout: number;
  shipOrderHaveKg: number;
  // Loa Phuong & Che Chi Nam
  newsDone: boolean;
  newsSpec: {
    headline: [string, string, string];
    detail: [string, string, string];
    categories: string[];
    catLabel: [string, string, string];
    bonusRep: number;
  };
  cheDone: boolean;
  cheFruit: any;
  cheNeedKg: number;
  chePayout: number;
  cheHaveKg: number;
  cheChatTip: number;
}

const NEWS_TRENDS = [
  {
    headline: [
      '☀️ Nắng Vàng Rực Rỡ · Dân Phố Khát Nước Ép & Sinh Tố Mát Lạnh!',
      '☀️ Sunny Saigon Heat · Locals Crave Cold Smoothies & Fresh Juices!',
      '☀️ Cuaca Cerah Terik · Warga Mencari Jus & Smoothie Segar!',
    ] as [string, string, string],
    detail: [
      'Đài khí tượng báo trưa nay nắng ấm khắp quận. Khách đi đường sẽ ghé mua Sinh tố, Nước ép và Trái cây ướp lạnh nhiều hơn hẳn!',
      'Warm sunshine forecast across the district today. Passersby will order significantly more Smoothies, Fresh Juices, and chilled fruits!',
      'Prakiraan cuaca cerah hangat hari ini. Pelanggan akan memesan lebih banyak Smoothie dan Jus segar!',
    ] as [string, string, string],
    categories: ['sinh_to', 'nuoc_ep', 'tra_trai_cay'],
    catLabel: ['Sinh tố · Nước ép · Trà trái cây (+20% khách)', 'Smoothies · Juices · Fruit Tea (+20% demand)', 'Smoothie · Jus · Teh Buah (+20% permintaan)'] as [string, string, string],
    bonusRep: 1,
  },
  {
    headline: [
      '🌶️ Gió Mát Đầu Hẻm · Giới Trẻ Săn Lùng Trái Cây Cắt Lắc Muối Ớt!',
      '🌶️ Breezy Morning · Youth Flock for Chili-Salt Shaken Fruits!',
      '🌶️ Angin Sejuk Pagi · Anak Muda Memburu Buah Potong Kocok Cabai!',
    ] as [string, string, string],
    detail: [
      'Học sinh và nhân viên văn phòng quanh khu phố đang rủ nhau ăn vặt buổi xế. Các món Cắt sẵn và Lắc muối ớt sẽ cực kỳ đắt khách!',
      'Students and office workers nearby are craving afternoon snacks. Fresh-cut and Chili-salt shaken fruits will be super popular!',
      'Pelajar dan pekerja kantor sekitar sedang ingin camilan. Buah potong dan buah kocok garam cabai akan sangat laris!',
    ] as [string, string, string],
    categories: ['fresh_cut', 'lac', 'dam'],
    catLabel: ['Trái cây cắt · Món lắc · Trái cây dầm (+20% khách)', 'Fresh-cut · Shaken · Mixed Fruit Bowl (+20% demand)', 'Buah Potong · Kocok · Campur (+20% permintaan)'] as [string, string, string],
    bonusRep: 1,
  },
  {
    headline: [
      '🧺 Ngày Hội Gia Đình · Các Bà Nội Trợ Mua Trái Cây Nguyên Trái Về Quà!',
      '🧺 Family Market Day · Homemakers Buy Whole Fresh Fruits in Bulk!',
      '🧺 Hari Keluarga · Ibu Rumah Tangga Membeli Buah Utuh Segar!',
    ] as [string, string, string],
    detail: [
      'Hôm nay nhiều gia đình trong khu phố mua trái cây tươi nguyên ký về tráng miệng và biếu người thân. Quầy cân ký sẽ bận rộn cả ngày!',
      'Many neighborhood families are buying whole fresh fruits by the kilo today. Your weighing scale will be busy all day!',
      'Banyak keluarga membeli buah segar kiloan hari ini. Timbangan tokomu akan sibuk seharian!',
    ] as [string, string, string],
    categories: ['whole', 'fresh_cut'],
    catLabel: ['Trái cây cân ký · Cắt sẵn (+20% khách)', 'Whole Fruit by Kilo · Fresh-cut (+20% demand)', 'Buah Kiloan · Potong Segar (+20% permintaan)'] as [string, string, string],
    bonusRep: 1,
  },
  {
    headline: [
      '🍹 Giờ Giải Lao Văn Phòng · Cà Phê, Trà Trái Cây & Đồ Dầm Lên Ngôi!',
      '🍹 Office Break Rush · Coffee, Fruit Teas & Mixed Bowls Trending!',
      '🍹 Jam Istirahat Kantor · Kopi, Teh Buah & Es Buah Sedang Tren!',
    ] as [string, string, string],
    detail: [
      'Các tòa nhà và cửa hàng quanh phố hôm nay làm việc tăng ca, nhu cầu gọi đồ uống giải khát và trái cây dầm tăng mạnh!',
      'Nearby offices and shops are working overtime today—orders for refreshing drinks and fruit bowls are surging!',
      'Kantor dan toko sekitar sedang sibuk hari ini—pesanan minuman segar meningkat tajam!',
    ] as [string, string, string],
    categories: ['ca_phe', 'tra_trai_cay', 'dam', 'sinh_to'],
    catLabel: ['Cà phê · Trà trái cây · Dầm · Sinh tố (+20% khách)', 'Coffee · Fruit Tea · Bowls · Smoothies (+20% demand)', 'Kopi · Teh Buah · Es Buah (+20% permintaan)'] as [string, string, string],
    bonusRep: 1,
  },
];

export function getDailyStreetOffers(state: any): DailyStreetOffers {
  const day = Number(state?.day) || 1;
  const lv = Math.max(1, Number(state?.level) || 1);
  const flags = state?.flags ?? {};
  const unlocked = getUnlockedFruits(state);

  // 1. Cafe Chu Tu
  const cafeDone = flags.st_cafe_day === day;
  const cafeChoice = cafeDone ? Number(flags.st_cafe_choice || 1) : 0;
  const cafeTier2Cost = Math.round((15000 + lv * 5000) / 1000) * 1000;
  const cafeTier3Cost = Math.round((42000 + lv * 12000) / 1000) * 1000;

  // 2. Tap Hoa Co Ba
  const spiceDone = flags.st_taphoa_spice_day === day;
  const spiceCost = Math.round((20000 + lv * 6000) / 1000) * 1000;

  const fruitDealDone = flags.st_taphoa_fruit_day === day;
  const fruitIdx = dayHash(state, 101) % unlocked.length;
  const fruitDealFruit = unlocked[fruitIdx] || unlocked[0];
  const fruitDealKg = 3 + (dayHash(state, 102) % Math.min(5, lv + 2));
  const unitPurchase = Number(fruitDealFruit?.purchasePrice) || 20000;
  const fruitDealOrigCost = Math.round((unitPurchase * fruitDealKg) / 1000) * 1000;
  const fruitDealCost = Math.max(5000, Math.round((fruitDealOrigCost * 0.7) / 1000) * 1000);

  // 3. Tram Shipper LeLe
  const shipTeaDone = flags.st_ship_tea_day === day;
  const shipTeaCost = lv <= 2 ? 0 : Math.round((12000 + lv * 3000) / 1000) * 1000;

  const shipOrderDone = flags.st_ship_order_day === day;
  // Prefer a fruit the player currently has in stock if possible, else deterministic unlocked fruit
  const stockedFruits = unlocked.filter((f: any) => (Number(state?.inventory?.[f.id]) || 0) >= 1.5);
  const shipPool = stockedFruits.length > 0 ? stockedFruits : unlocked;
  const shipFruit = shipPool[dayHash(state, 203) % shipPool.length] || unlocked[0];
  const shipHaveKg = Number(state?.inventory?.[shipFruit?.id]) || 0;
  const shipOrderKg = clamp(Math.floor(shipHaveKg > 2 ? Math.min(5, shipHaveKg * 0.6) : 2 + (dayHash(state, 204) % 3)), 2, 5);
  const shipUnitSale = Number(shipFruit?.baseSalePrice) || 35000;
  const shipOrderPayout = Math.round((shipUnitSale * shipOrderKg * 1.25) / 1000) * 1000;

  // 4. Loa Phuong & Che Chi Nam
  const newsDone = flags.st_news_day === day;
  const isRain = flags.weather_rain === day;
  const trendIdx = isRain ? 1 : dayHash(state, 305) % NEWS_TRENDS.length;
  const newsSpec = NEWS_TRENDS[trendIdx];

  const cheDone = flags.st_che_day === day;
  const chePreferredIds = ['bo', 'mit', 'dua_hau', 'xoai', 'dau', 'thom', 'chuoi', 'vai_thieu', 'dao_gion', 'dua_luoi'];
  const cheCandidates = unlocked.filter((f: any) => chePreferredIds.includes(f.id));
  const chePool = cheCandidates.length > 0 ? cheCandidates : unlocked;
  const cheFruit = chePool[dayHash(state, 407) % chePool.length] || unlocked[0];
  const cheHaveKg = Number(state?.inventory?.[cheFruit?.id]) || 0;
  const cheNeedKg = 2 + (dayHash(state, 408) % 3); // 2..4 kg
  const cheUnitSale = Number(cheFruit?.baseSalePrice) || 35000;
  const chePayout = Math.round((cheUnitSale * cheNeedKg * 1.45) / 1000) * 1000;
  const cheChatTip = Math.round((10000 + lv * 2500) / 1000) * 1000;

  return {
    cafeDone,
    cafeChoice,
    cafeTier2Cost,
    cafeTier3Cost,
    spiceDone,
    spiceCost,
    fruitDealDone,
    fruitDealFruit,
    fruitDealKg,
    fruitDealCost,
    fruitDealOrigCost,
    shipTeaDone,
    shipTeaCost,
    shipOrderDone,
    shipOrderFruit: shipFruit,
    shipOrderKg,
    shipOrderPayout,
    shipOrderHaveKg: shipHaveKg,
    newsDone,
    newsSpec,
    cheDone,
    cheFruit,
    cheNeedKg,
    chePayout,
    cheHaveKg,
    cheChatTip,
  };
}

export function getZoneBadgeStatus(state: any, zoneId: StreetZoneId): 'available' | 'done' | 'none' {
  if (!state || zoneId === 'center') return 'none';
  const offers = getDailyStreetOffers(state);
  switch (zoneId) {
    case 'cafe':
      return offers.cafeDone ? 'done' : 'available';
    case 'taphoa':
      return offers.spiceDone && offers.fruitDealDone ? 'done' : 'available';
    case 'shipper':
      return offers.shipTeaDone && offers.shipOrderDone ? 'done' : 'available';
    case 'news_che':
      return offers.newsDone && offers.cheDone ? 'done' : 'available';
    default:
      return 'none';
  }
}

// Actions that mutate V.s / V.state safely and call V.changed(!0)
function addTodayHighlight(s: any, text: string): void {
  if (!s.today) return;
  if (!Array.isArray(s.today.highlights)) s.today.highlights = [];
  if (!s.today.highlights.includes(text)) {
    s.today.highlights.push(text);
  }
}

function addDemandModifier(s: any, mult: number, label: string, categories?: string[]): void {
  if (!Array.isArray(s.modifiers)) s.modifiers = [];
  const mod: any = {
    kind: 'demand',
    mult,
    untilDay: s.day,
    label,
  };
  if (categories && categories.length > 0) {
    mod.categories = categories;
  }
  s.modifiers.push(mod);
}

function boostHiredEmployees(s: any, moodDelta: number, affinityDelta: number): number {
  let count = 0;
  if (!s.employees) return count;
  for (const emp of Object.values(s.employees) as any[]) {
    if (emp && emp.hired) {
      emp.mood = Math.min(100, Math.max(0, (Number(emp.mood) || 70) + moodDelta));
      emp.affinity = Math.min(100, Math.max(0, (Number(emp.affinity) || 50) + affinityDelta));
      if (moodDelta >= 20) {
        emp.lastMealDay = s.day;
      }
      count++;
    }
  }
  return count;
}

export function performCafeAction(tier: 1 | 2 | 3): void {
  if (!rt?.V?.state) return;
  const s = rt.V.s || rt.V.state;
  const offers = getDailyStreetOffers(s);
  if (offers.cafeDone) {
    rt.G(tr3('Hôm nay bạn đã ghé Quán Cà Phê Chú Tư rồi!', 'You already had morning coffee at Uncle Tu today!', 'Kamu sudah mampir ke Warung Kopi Paman Tu hari ini!'), 'info', 2200);
    return;
  }
  const cost = tier === 1 ? 0 : tier === 2 ? offers.cafeTier2Cost : offers.cafeTier3Cost;
  if (s.money < cost) {
    rt.H.play('error');
    rt.G(tr3('Không đủ tiền mặt để mua món này!', 'Not enough cash for this item!', 'Uang tunai tidak cukup!'), 'bad', 2200);
    return;
  }
  if (cost > 0) {
    s.money -= cost;
    if (s.today) {
      s.today.eventExpense = (Number(s.today.eventExpense) || 0) + cost;
    }
  }
  s.flags.st_cafe_day = s.day;
  s.flags.st_cafe_choice = tier;

  if (tier === 1) {
    boostHiredEmployees(s, 8, 1);
    addDemandModifier(s, 1.06, tr3('Trà đá sáng Chú Tư (+6% khách)', 'Uncle Tu Morning Iced Tea (+6% demand)', 'Es Teh Pagi Paman Tu (+6% pelanggan)'));
    addTodayHighlight(s, tr3('🧊 Uống trà đá sáng ở quán Chú Tư, tinh thần sảng khoái mở hàng.', '🧊 Had refreshing morning iced tea at Uncle Tu stall.', '🧊 Minum es teh pagi di warung Paman Tu.'));
    rt.H.play('ting');
    rt.G(tr3('🧊 Mát ruột! Nhân viên +8 Tâm trạng & Tiệm +6% sức hút khách hôm nay!', '🧊 Refreshing! Staff +8 Mood & Shop +6% customer attraction today!', '🧊 Segar! Staf +8 Mood & Toko +6% daya tarik pelanggan hari ini!'), 'good', 2800);
  } else if (tier === 2) {
    boostHiredEmployees(s, 18, 3);
    addDemandModifier(
      s,
      1.16,
      tr3('Cà phê vợt Chú Tư (+16% khách đồ uống)', 'Uncle Tu Sock-Coffee (+16% drink demand)', 'Kopi Saring Paman Tu (+16% pesanan minuman)'),
      ['ca_phe', 'sinh_to', 'nuoc_ep', 'tra_trai_cay']
    );
    addTodayHighlight(s, tr3('☕ Đãi cả tiệm Cà phê sữa đá pha vợt Chú Tư thơm lừng.', '☕ Treated the whole shop to Uncle Tu sock-filter iced milk coffee.', '☕ Traktir seluruh toko Kopi Susu Saring Paman Tu.'));
    rt.H.play('success');
    rt.G(tr3('☕ Cà phê thơm phức! Nhân viên +18 Tâm trạng, +3 Thiện cảm & +16% khách gọi đồ uống!', '☕ Aromatic coffee! Staff +18 Mood, +3 Affinity & +16% drink demand today!', '☕ Kopi harum! Staf +18 Mood, +3 Afinitas & +16% pesanan minuman!'), 'good', 3000);
  } else {
    boostHiredEmployees(s, 30, 6);
    s.reputation = Math.min(100, (Number(s.reputation) || 0) + 1);
    addDemandModifier(s, 1.25, tr3('Bữa sáng Bánh mì chảo Chú Tư (+25% khách toàn tiệm)', 'Uncle Tu Skillet Breakfast (+25% all-shop demand)', 'Sarapan Spesial Paman Tu (+25% pelanggan toko)'));
    addTodayHighlight(s, tr3('🍳 Đãi đại tiệc Bánh mì chảo + Bạc xỉu sáng ở quán Chú Tư, cả tiệm hừng hực khí thế!', '🍳 Treated the team to a grand skillet baguette breakfast at Uncle Tu!', '🍳 Traktir sarapan spesial di warung Paman Tu!'));
    rt.H.play('success');
    rt.G(tr3('🍳 Đại tiệc buổi sáng! Nhân viên +30 Tâm trạng, +1 Uy tín & +25% khách ghé tiệm hôm nay!', '🍳 Grand breakfast! Staff +30 Mood, +1 Reputation & +25% customer demand today!', '🍳 Sarapan mantap! Staf +30 Mood, +1 Reputasi & +25% pelanggan hari ini!'), 'good', 3200);
  }
  rt.V.changed(!0);
  notifyUI();
}

export function performTapHoaSpice(): void {
  if (!rt?.V?.state) return;
  const s = rt.V.s || rt.V.state;
  const offers = getDailyStreetOffers(s);
  if (offers.spiceDone) return;
  if (s.money < offers.spiceCost) {
    rt.H.play('error');
    rt.G(tr3('Không đủ tiền mua Combo Gia Vị Cô Ba!', 'Not enough cash for Auntie Ba Spice Combo!', 'Uang tidak cukup untuk Paket Bumbu Bibi Ba!'), 'bad', 2200);
    return;
  }
  s.money -= offers.spiceCost;
  if (s.today) {
    s.today.suppliesCost = (Number(s.today.suppliesCost) || 0) + offers.spiceCost;
  }
  s.flags.st_taphoa_spice_day = s.day;
  s.reputation = Math.min(100, (Number(s.reputation) || 0) + 1);
  addDemandModifier(
    s,
    1.22,
    tr3('Muối tôm Tây Ninh & Sữa đặc Cô Ba (+22% khách Cắt lắc, Dầm, Sinh tố)', 'Auntie Ba Tay Ninh Chili Salt & Milk (+22% Cut/Shake/Bowl demand)', 'Bumbu Spesial Bibi Ba (+22% permintaan buah potong & kocok)'),
    ['fresh_cut', 'lac', 'dam', 'sinh_to', 'tra_trai_cay']
  );
  addTodayHighlight(s, tr3('🧂 Nhập mẻ Muối tôm Tây Ninh & Sữa đặc loại 1 từ Tạp hóa Cô Ba.', '🧂 Stocked premium Tay Ninh chili salt & condensed milk from Auntie Ba.', '🧂 Membeli garam cabai & susu kental premium dari Bibi Ba.'));
  rt.H.play('cash');
  rt.G(tr3('🌶️ Đã nhập Muối tôm Tây Ninh & Sữa đặc Cô Ba! +1 Uy tín & +22% khách gọi món chế biến!', '🌶️ Stocked Auntie Ba Spices! +1 Reputation & +22% prepared dish demand today!', '🌶️ Bumbu Bibi Ba siap! +1 Reputasi & +22% pesanan olahan buah!'), 'good', 3000);
  rt.V.changed(!0);
  notifyUI();
}

export function performTapHoaFruitDeal(): void {
  if (!rt?.V?.state) return;
  const s = rt.V.s || rt.V.state;
  const offers = getDailyStreetOffers(s);
  if (offers.fruitDealDone || !offers.fruitDealFruit) return;
  if (s.money < offers.fruitDealCost) {
    rt.H.play('error');
    rt.G(tr3('Không đủ tiền mặt để lấy rổ trái cây này!', 'Not enough cash for this fruit basket!', 'Uang tidak cukup untuk keranjang buah ini!'), 'bad', 2200);
    return;
  }
  const fId = offers.fruitDealFruit.id;
  s.money -= offers.fruitDealCost;
  s.inventory[fId] = Math.round(((Number(s.inventory[fId]) || 0) + offers.fruitDealKg) * 100) / 100;
  if (s.today) {
    s.today.purchaseCost = (Number(s.today.purchaseCost) || 0) + offers.fruitDealCost;
  }
  s.flags.st_taphoa_fruit_day = s.day;
  const fName = offers.fruitDealFruit.name || fId;
  addTodayHighlight(
    s,
    tr3(
      `🧺 Lấy thêm ${offers.fruitDealKg} kg ${fName} quê giá rẻ từ Tạp hóa Cô Ba.`,
      `🧺 Bought ${offers.fruitDealKg} kg of discounted ${fName} from Auntie Ba.`,
      `🧺 Membeli ${offers.fruitDealKg} kg ${fName} murah dari Bibi Ba.`
    )
  );
  rt.H.play('plop');
  window.setTimeout(() => rt?.H.play('cash'), 140);
  rt.G(
    tr3(
      `🧺 Đã nhập +${offers.fruitDealKg} kg ${fName} tươi rói vào kho (tiết kiệm ${rt.P(offers.fruitDealOrigCost - offers.fruitDealCost)})!`,
      `🧺 Added +${offers.fruitDealKg} kg fresh ${fName} to stock (saved ${rt.P(offers.fruitDealOrigCost - offers.fruitDealCost)})!`,
      `🧺 +${offers.fruitDealKg} kg ${fName} masuk gudang (hemat ${rt.P(offers.fruitDealOrigCost - offers.fruitDealCost)})!`
    ),
    'good',
    3000
  );
  rt.V.changed(!0);
  notifyUI();
}

export function performShipperTea(): void {
  if (!rt?.V?.state) return;
  const s = rt.V.s || rt.V.state;
  const offers = getDailyStreetOffers(s);
  if (offers.shipTeaDone) return;
  if (s.money < offers.shipTeaCost) {
    rt.H.play('error');
    rt.G(tr3('Không đủ tiền mặt!', 'Not enough cash!', 'Uang tidak cukup!'), 'bad', 2000);
    return;
  }
  if (offers.shipTeaCost > 0) {
    s.money -= offers.shipTeaCost;
    if (s.today) {
      s.today.eventExpense = (Number(s.today.eventExpense) || 0) + offers.shipTeaCost;
    }
  }
  s.flags.st_ship_tea_day = s.day;
  addDemandModifier(
    s,
    1.18,
    tr3('Đội Shipper LẹLẹ giới thiệu khách (+18% sức hút đơn)', 'LeLe Riders Word-of-Mouth (+18% demand)', 'Rekomendasi Kurir LeLe (+18% pesanan)')
  );
  if (s.app?.joined && typeof s.app.rating === 'number') {
    s.app.rating = Math.min(5, Math.round((s.app.rating + 0.05) * 100) / 100);
  }
  addTodayHighlight(s, tr3('🛵 Mời bình trà đá mát lạnh cho anh em Trạm Shipper LẹLẹ đầu hẻm.', '🛵 Treated the LeLe Riders Hub at the alley corner to a jug of iced tea.', '🛵 Mentratir es teh untuk Pos Kurir LeLe di ujung gang.'));
  rt.H.play('motorbike', { volume: 0.6 });
  rt.G(tr3('🛵 Anh em tài xế LẹLẹ cảm ơn rần rần! +18% sức hút khách & ưu tiên giao đơn hôm nay!', '🛵 LeLe riders are thrilled! +18% customer demand & rider priority today!', '🛵 Kurir LeLe senang sekali! +18% permintaan pelanggan hari ini!'), 'good', 3000);
  rt.V.changed(!0);
  notifyUI();
}

export function performShipperMorningOrder(): void {
  if (!rt?.V?.state) return;
  const s = rt.V.s || rt.V.state;
  const offers = getDailyStreetOffers(s);
  if (offers.shipOrderDone || !offers.shipOrderFruit) return;
  const fId = offers.shipOrderFruit.id;
  const have = Number(s.inventory?.[fId]) || 0;
  if (have < offers.shipOrderKg) {
    rt.H.play('error');
    rt.G(
      tr3(
        `Kho chưa đủ ${offers.shipOrderKg} kg ${offers.shipOrderFruit.name} (hiện có ${Math.round(have * 10) / 10} kg). Ghé Cô Ba hoặc chờ mai đi chợ nhé!`,
        `Not enough ${offers.shipOrderFruit.name} in stock (need ${offers.shipOrderKg} kg, have ${Math.round(have * 10) / 10} kg)!`,
        `Stok ${offers.shipOrderFruit.name} belum cukup (perlu ${offers.shipOrderKg} kg)!`
      ),
      'bad',
      2800
    );
    return;
  }
  s.inventory[fId] = Math.max(0, Math.round((have - offers.shipOrderKg) * 100) / 100);
  s.money += offers.shipOrderPayout;
  s.totalServed = (Number(s.totalServed) || 0) + 1;
  if (s.today) {
    s.today.revenue = (Number(s.today.revenue) || 0) + offers.shipOrderPayout;
    s.today.served = (Number(s.today.served) || 0) + 1;
    s.today.satisfied = (Number(s.today.satisfied) || 0) + 1;
    if (s.today.kgSold) {
      s.today.kgSold[fId] = Math.round(((Number(s.today.kgSold[fId]) || 0) + offers.shipOrderKg) * 100) / 100;
    }
  }
  s.flags.st_ship_order_day = s.day;
  addTodayHighlight(
    s,
    tr3(
      `📦 Giao đơn đặt sỉ buổi sáng (${offers.shipOrderKg} kg ${offers.shipOrderFruit.name}) qua Trạm Shipper LẹLẹ thu ${rt.P(offers.shipOrderPayout)}.`,
      `📦 Fulfilled morning pre-order (${offers.shipOrderKg} kg ${offers.shipOrderFruit.name}) via LeLe Rider for ${rt.P(offers.shipOrderPayout)}.`,
      `📦 Menyelesaikan pesanan pagi (${offers.shipOrderKg} kg ${offers.shipOrderFruit.name}) seharga ${rt.P(offers.shipOrderPayout)}.`
    )
  );
  rt.H.play('cash');
  rt.G(
    tr3(
      `📦 Đã đóng gói giao ${offers.shipOrderKg} kg ${offers.shipOrderFruit.name} cho tài xế! Nhận ngay +${rt.P(offers.shipOrderPayout)}!`,
      `📦 Handed ${offers.shipOrderKg} kg ${offers.shipOrderFruit.name} to the rider! Earned +${rt.P(offers.shipOrderPayout)}!`,
      `📦 Menyerahkan ${offers.shipOrderKg} kg ${offers.shipOrderFruit.name} ke kurir! Dapat +${rt.P(offers.shipOrderPayout)}!`
    ),
    'money',
    3200
  );
  rt.V.changed(!0);
  notifyUI();
}

export function performNewsClaim(): void {
  if (!rt?.V?.state) return;
  const s = rt.V.s || rt.V.state;
  const offers = getDailyStreetOffers(s);
  if (offers.newsDone) return;
  s.flags.st_news_day = s.day;
  s.reputation = Math.min(100, (Number(s.reputation) || 0) + offers.newsSpec.bonusRep);
  const idx = getLangIdx();
  addDemandModifier(s, 1.2, offers.newsSpec.catLabel[idx], offers.newsSpec.categories);
  addTodayHighlight(
    s,
    tr3(
      '📻 Xem Bản Tin Loa Phường buổi sáng, bắt đúng xu hướng món Hot trong ngày.',
      '📻 Checked the morning Ward Speaker forecast and promoted today trending menu.',
      '📻 Melihat info speaker lingkungan pagi dan mempromosikan menu populer hari ini.'
    )
  );
  rt.H.play('bell', { volume: 0.75 });
  rt.G(
    tr3(
      `📢 Đã nắm bắt xu hướng phố hôm nay! +1 Uy tín & ${offers.newsSpec.catLabel[0]}!`,
      `📢 Street trend activated! +1 Reputation & ${offers.newsSpec.catLabel[1]}!`,
      `📢 Tren jalanan aktif! +1 Reputasi & ${offers.newsSpec.catLabel[2]}!`
    ),
    'good',
    3000
  );
  rt.V.changed(!0);
  notifyUI();
}

export function performCheSellOrChat(): void {
  if (!rt?.V?.state) return;
  const s = rt.V.s || rt.V.state;
  const offers = getDailyStreetOffers(s);
  if (offers.cheDone || !offers.cheFruit) return;
  const fId = offers.cheFruit.id;
  const have = Number(s.inventory?.[fId]) || 0;
  s.flags.st_che_day = s.day;

  if (have >= offers.cheNeedKg) {
    s.inventory[fId] = Math.max(0, Math.round((have - offers.cheNeedKg) * 100) / 100);
    s.money += offers.chePayout;
    s.totalServed = (Number(s.totalServed) || 0) + 1;
    if (s.today) {
      s.today.revenue = (Number(s.today.revenue) || 0) + offers.chePayout;
      s.today.served = (Number(s.today.served) || 0) + 1;
      s.today.satisfied = (Number(s.today.satisfied) || 0) + 1;
      if (s.today.kgSold) {
        s.today.kgSold[fId] = Math.round(((Number(s.today.kgSold[fId]) || 0) + offers.cheNeedKg) * 100) / 100;
      }
    }
    addTodayHighlight(
      s,
      tr3(
        `🍧 Chia lại ${offers.cheNeedKg} kg ${offers.cheFruit.name} cho Quán Chè Chị Năm với giá cao (+${rt.P(offers.chePayout)}).`,
        `🍧 Sold ${offers.cheNeedKg} kg ${offers.cheFruit.name} to Sister Nam Sweet Soup at premium price (+${rt.P(offers.chePayout)}).`,
        `🍧 Menjual ${offers.cheNeedKg} kg ${offers.cheFruit.name} ke Warung Es Kak Nam (+${rt.P(offers.chePayout)}).`
      )
    );
    rt.H.play('cash');
    rt.G(
      tr3(
        `🍧 Chị Năm cảm ơn rối rít! Thu ngay +${rt.P(offers.chePayout)} (giá cao gấp 1.45 lần)!`,
        `🍧 Sister Nam is delighted! Earned +${rt.P(offers.chePayout)} (1.45x premium price)!`,
        `🍧 Kak Nam senang sekali! Dapat +${rt.P(offers.chePayout)} (harga premium 1.45x)!`
      ),
      'money',
      3200
    );
  } else {
    s.money += offers.cheChatTip;
    if (s.today) {
      s.today.eventIncome = (Number(s.today.eventIncome) || 0) + offers.cheChatTip;
    }
    addTodayHighlight(
      s,
      tr3(
        `🍧 Trò chuyện đầu ngày & giới thiệu khách qua lại với Quán Chè Chị Năm (+${rt.P(offers.cheChatTip)}).`,
        `🍧 Morning chat & customer referral with Sister Nam Sweet Soup (+${rt.P(offers.cheChatTip)}).`,
        `🍧 Mengobrol pagi & saling kirim pelanggan dengan Kak Nam (+${rt.P(offers.cheChatTip)}).`
      )
    );
    rt.H.play('heart');
    rt.G(
      tr3(
        `🍧 Trò chuyện vui vẻ với Chị Năm! Chị gửi +${rt.P(offers.cheChatTip)} tiền hoa hồng giới thiệu khách ăn chè!`,
        `🍧 Great chat with Sister Nam! Received +${rt.P(offers.cheChatTip)} neighborhood referral bonus!`,
        `🍧 Obrolan hangat dengan Kak Nam! Dapat bonus +${rt.P(offers.cheChatTip)}!`
      ),
      'good',
      3000
    );
  }
  rt.V.changed(!0);
  notifyUI();
}

// ============================================================================
// PIXEL ART RENDERING FOR THE 4 NEIGHBORING SHOPS ON THE STREET CANVAS
// ============================================================================

const NPC_LOOKS = {
  shipper: {
    age: 'young',
    build: 'normal',
    skin: '#e9b98f',
    hair: 'short',
    hairColor: '#2a1d16',
    top: 'jacket',
    topColor: '#2f9a4a',
    bottom: 'pants',
    bottomColor: '#2b2b33',
    hat: 'helmet',
    hatColor: '#2f9a4a',
    accessory: 'none',
    shoes: 'dep',
  },
  chuTu: {
    age: 'elder',
    build: 'normal',
    skin: '#dead82',
    hair: 'short',
    hairColor: '#d8d4cc',
    top: 'shirt',
    topColor: '#f4e6c8',
    bottom: 'pants',
    bottomColor: '#4a3a2a',
    hat: 'none',
    hatColor: '#c89a5a',
    accessory: 'none',
    shoes: 'dep',
  },
  coBa: {
    age: 'middle',
    build: 'broad',
    skin: '#f0c7a0',
    hair: 'bun',
    hairColor: '#2a1d16',
    top: 'blouse',
    topColor: '#e8544a',
    bottom: 'pants',
    bottomColor: '#2b2b33',
    hat: 'none',
    hatColor: '#f7c948',
    accessory: 'none',
    shoes: 'dep',
  },
  chiNam: {
    age: 'young',
    build: 'slim',
    skin: '#f5cfa8',
    hair: 'ponytail',
    hairColor: '#2a1d16',
    top: 'ao_ba_ba',
    topColor: '#f06a98',
    bottom: 'pants',
    bottomColor: '#2b2b33',
    hat: 'none',
    hatColor: '#fbfbf6',
    accessory: 'none',
    shoes: 'dep',
  },
};

// Static pixel art buildings & stalls baked into `iK` offscreen canvas
export function drawStreetStatic(c: any, ctx: CanvasRenderingContext2D, f: any): void {
  const ink = '#2a1b18';
  const counterBot = 124;
  const crateBase = 127;

  // Helper to draw tiny crisp pixel signboard text
  const drawPixelSign = (
    x: number,
    y: number,
    w: number,
    h: number,
    bg: string,
    border: string,
    textColor: string,
    label: string
  ) => {
    c.box(x, y, w, h, bg, ink);
    c.r(x + 1, y + 1, w - 2, 1, border);
    c.r(x + 1, y + h - 2, w - 2, 1, border);
    ctx.save();
    ctx.font = 'bold 6px "Be Vietnam Pro", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.fillText(label, x + w / 2 + 0.5, y + h / 2 + 1);
    ctx.fillStyle = textColor;
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  };

  // -------------------------------------------------------------------------
  // 1. KHU TRÁI 1 (x = -142 .. -12): QUÁN CÀ PHÊ VỢT & ĐIỂM TÂM CHÚ TƯ
  // -------------------------------------------------------------------------
  {
    const x0 = -140;
    const x1 = -12;
    const w = x1 - x0;
    // Upper floor warm yellow heritage wall
    c.box(x0, 4, w, 46, '#f4d58d', ink);
    c.r(x0 + 1, 5, w - 2, 3, '#d99b26');
    // Green louvered vintage Saigon windows on 2nd floor
    for (const wx of [x0 + 14, x0 + 54, x0 + 94]) {
      c.box(wx, 12, 18, 12, '#2f7a4a', ink);
      for (let wy = 14; wy < 22; wy += 2) {
        c.h(wx + 2, wx + 15, wy, '#5fbf8a');
      }
      c.v(wx + 9, 13, 22, ink);
    }
    // Signboard: CÀ PHÊ VỢT CHÚ TƯ
    drawPixelSign(x0 + 10, 25, w - 20, 12, '#b8241e', '#f7c948', '#ffe066', 'CÀ PHÊ VỢT CHÚ TƯ');

    // Striped red & cream awning (y = 38..50)
    for (let y = 38; y <= 50; y++) {
      const inset = Math.round(((50 - y) / 12) * 2);
      for (let x = x0 + inset; x <= x1 - inset; x++) {
        const stripe = Math.floor((x - x0) / 7) % 2 === 0;
        c.p(x, y, stripe ? '#d9412f' : '#fff7e6');
      }
    }
    c.h(x0, x1, 51, ink);

    // Interior wall & vintage tiles (y = 52..104)
    c.r(x0 + 3, 52, w - 6, 52, '#f9edd2');
    for (let y = 80; y < 104; y++) {
      for (let x = x0 + 3; x < x1 - 3; x++) {
        const tx = (x - x0) % 5;
        const ty = (y - 80) % 5;
        c.p(x, y, tx === 0 || ty === 0 ? '#c8b28a' : '#e8d8b4');
      }
    }
    // Side pillars
    c.r(x0 + 2, 51, 4, counterBot - 51, '#b8804a');
    c.r(x1 - 6, 51, 4, counterBot - 51, '#b8804a');

    // Interior shelves with coffee tins, condensed milk cans & chalkboard menu
    c.box(x0 + 14, 57, 42, 18, '#28382e', '#8a5a33');
    for (let my = 61; my <= 71; my += 3) {
      c.h(x0 + 18, x0 + 38, my, '#f4f0e0');
      c.h(x0 + 42, x0 + 51, my, '#ffd23a');
    }
    // Coffee shelf on right
    c.r(x0 + 66, 66, 48, 2, '#8a5a33');
    for (let cx = x0 + 70; cx < x0 + 110; cx += 8) {
      c.box(cx, 59, 6, 7, cx % 16 === 0 ? '#d9412f' : '#2d6fd1', ink);
      c.r(cx + 1, 61, 4, 2, '#fffdf6');
    }

    // Wooden coffee & banh mi counter (y = 104..124)
    c.box(x0 + 8, 104, w - 16, 21, '#b8804a', ink);
    c.r(x0 + 9, 105, w - 18, 2, '#e0b878');
    for (let cx = x0 + 14; cx < x1 - 14; cx += 12) {
      c.v(cx, 108, 122, '#8a5a33');
    }
    // Aluminum coffee pot (ấm cà phê vợt) & glass showcase for bánh mì
    c.box(x0 + 22, 93, 12, 11, '#c9ced6', ink);
    c.r(x0 + 24, 91, 8, 2, '#9aa2ae');
    c.box(x0 + 82, 90, 28, 14, '#dff3ff', ink);
    c.r(x0 + 84, 98, 24, 4, '#e8a84a'); // loaves of bánh mì inside glass case
    c.r(x0 + 86, 94, 8, 3, '#f2bc3e');
    c.r(x0 + 97, 94, 8, 3, '#f2bc3e');

    // Sidewalk low coffee table & plastic stools in front of Uncle Tu's shop
    c.spr('prop.sstool.red', x0 + 26, 144);
    c.spr('prop.sstool.blue', x0 + 50, 144);
    c.box(x0 + 33, 138, 12, 8, '#c89a5a', ink);
    c.r(x0 + 36, 135, 3, 3, '#4a2c18'); // iced coffee glass on table
    c.spr('prop.sstool.red', x0 + 98, 145);
  }

  // -------------------------------------------------------------------------
  // 2. KHU TRÁI 2 (x = -276 .. -152): TRẠM SHIPPER ÁO XANH LẸLẸ & NGÃ TƯ
  // -------------------------------------------------------------------------
  {
    const x0 = -272;
    const x1 = -152;
    const w = x1 - x0;

    // Alley wall & shade tree behind the rider station
    c.box(x0, 18, w, 86, '#dce8dc', ink);
    c.r(x0 + 1, 19, w - 2, 4, '#2f9a4a');
    // Signboard: TRẠM SHIPPER LẸLẸ
    drawPixelSign(x0 + 8, 26, w - 16, 12, '#1f7a3a', '#80ed6d', '#ffffff', 'TRẠM SHIPPER LẸLẸ');

    // Green & white striped rider canopy (y = 40..51)
    for (let y = 40; y <= 51; y++) {
      for (let x = x0 + 2; x <= x1 - 2; x++) {
        const stripe = Math.floor((x - x0) / 6) % 2 === 0;
        c.p(x, y, stripe ? '#2f9a4a' : '#e8f8ec');
      }
    }
    c.h(x0 + 2, x1 - 2, 52, ink);

    // Station board: "ĐIỂM ĐÓN ĐƠN SỚM" & map poster
    c.box(x0 + 14, 58, 46, 26, '#fffdf6', ink);
    c.r(x0 + 16, 60, 42, 4, '#2f9a4a');
    for (let ly = 67; ly <= 79; ly += 4) {
      c.h(x0 + 18, x0 + 46, ly, '#5a6672');
      c.r(x0 + 50, ly - 1, 5, 2, '#f28c1c');
    }
    // Rider parcel locker & bench
    c.box(x0 + 68, 60, 38, 42, '#4fae45', ink);
    for (let ry = 65; ry < 96; ry += 10) {
      c.h(x0 + 71, x0 + 102, ry, '#1f6a2a');
      c.r(x0 + 84, ry + 3, 5, 3, '#ffd23a');
    }

    // Free iced tea table ("TRÀ ĐÁ TÀI XẾ") & parked motorbikes
    c.box(x0 + 16, 104, 42, 20, '#c89a5a', ink);
    // Stainless steel iced tea cooler on table
    c.box(x0 + 24, 91, 11, 13, '#5ab0e8', ink);
    c.r(x0 + 25, 92, 9, 2, '#ffffff');
    c.spr('prop.sstool.blue', x0 + 64, 134);
    c.spr('prop.xemay.green', x0 + 30, 148);
    c.spr('prop.xemay.blue', x0 + 88, 149);

    // Street corner signpost at x = -278
    c.r(-278, 64, 3, 66, '#6f7784');
    c.box(-286, 54, 24, 11, '#1f5aa8', '#ffffff');
  }

  // -------------------------------------------------------------------------
  // 3. KHU PHẢI 1 (x = 192 .. 320): TIỆM TẠP HÓA & GIA VỊ CÔ BA
  // -------------------------------------------------------------------------
  {
    const x0 = 192;
    const x1 = 320;
    const w = x1 - x0;

    // 2-story mint-teal Saigon grocery house
    c.box(x0, 6, w, 45, '#9ad8c8', ink);
    c.r(x0 + 1, 7, w - 2, 3, '#2f9a7a');
    for (const wx of [x0 + 18, x0 + 60, x0 + 98]) {
      c.box(wx, 12, 14, 11, '#fff6d8', ink);
      c.v(wx + 7, 13, 21, '#8a5a33');
      c.h(wx + 1, wx + 12, 17, '#8a5a33');
    }
    // Signboard: TẠP HÓA & GIA VỊ CÔ BA
    drawPixelSign(x0 + 8, 25, w - 16, 12, '#f7c948', '#c8281e', '#b8241e', 'TẠP HÓA & GIA VỊ CÔ BA');

    // Orange & yellow awning (y = 38..50)
    for (let y = 38; y <= 50; y++) {
      const inset = Math.round(((50 - y) / 12) * 2);
      for (let x = x0 + inset; x <= x1 - inset; x++) {
        const stripe = Math.floor((x - x0) / 7) % 2 === 0;
        c.p(x, y, stripe ? '#f28c1c' : '#fff9e6');
      }
    }
    c.h(x0, x1, 51, ink);

    // Interior wall & packed grocery shelves (y = 52..104)
    c.r(x0 + 3, 52, w - 6, 52, '#fbf4e4');
    c.r(x0 + 2, 51, 4, counterBot - 51, '#2f8a6a');
    c.r(x1 - 6, 51, 4, counterBot - 51, '#2f8a6a');

    // Hanging strings of bánh tráng / spice packets from awning
    for (let hx = x0 + 12; hx <= x0 + 40; hx += 7) {
      c.v(hx, 52, 72, '#8a5a33');
      for (let hy = 55; hy <= 69; hy += 5) {
        c.r(hx - 2, hy, 5, 4, (hx + hy) % 2 === 0 ? '#ff6a4a' : '#ffd23a');
      }
    }

    // 3 tiers of colorful spice jars & condensed milk cans
    for (const sy of [66, 78, 90]) {
      c.r(x0 + 48, sy, 66, 2, '#8a5a33');
      const jarCols = ['#e0302a', '#ff9418', '#ffd23a', '#3fae4a', '#2d6fd1', '#fbfbf6'];
      for (let jx = x0 + 50, idx = 0; jx < x0 + 110; jx += 7, idx++) {
        const col = jarCols[(idx + sy) % jarCols.length];
        c.box(jx, sy - 6, 5, 6, col, ink);
        c.r(jx + 1, sy - 4, 3, 2, '#ffffff');
      }
    }

    // Grocery counter + blue icebox + countryside fruit basket on sidewalk
    c.box(x0 + 8, 104, w - 16, 21, '#d89a52', ink);
    c.r(x0 + 9, 105, w - 18, 2, '#f2cfa0');
    // Jars of Muối Tôm Tây Ninh on counter top
    for (let mx = x0 + 16; mx <= x0 + 40; mx += 8) {
      c.box(mx, 97, 6, 7, '#e8432e', ink);
      c.r(mx + 1, 96, 4, 2, '#3fae4a');
    }
    c.spr('prop.icebox', x1 - 18, crateBase + 2);
    // Countryside discount fruit basket in front of Auntie Ba's shop
    c.box(x0 + 20, 128, 22, 12, '#c9924a', ink);
    c.r(x0 + 22, 125, 18, 4, '#f4b52e');
    c.spr('prop.mini.xoai', x0 + 25, 127);
    c.spr('prop.mini.cam', x0 + 34, 127);
  }

  // -------------------------------------------------------------------------
  // 4. KHU PHẢI 2 (x = 330 .. 458): GÓC LOA PHƯỜNG, BẢN TIN & QUÁN CHÈ CHỊ NĂM
  // -------------------------------------------------------------------------
  {
    const x0 = 332;
    const x1 = 456;

    // Ward Speaker Pole & Community Notice Board (x = 332 .. 374)
    c.r(348, -10, 4, counterBot + 14, '#7a746c');
    c.v(348, -10, counterBot + 2, '#aca69e');
    // Twin Ward Loudspeakers (Loa Phường) near top of pole
    c.box(337, 12, 11, 7, '#d8dee6', ink);
    c.r(335, 11, 3, 9, '#e0302a');
    c.box(352, 12, 11, 7, '#d8dee6', ink);
    c.r(362, 11, 3, 9, '#e0302a');

    // Neighborhood Chalkboard Notice ("BẢN TIN KHU PHỐ")
    c.r(340, 88, 3, 40, '#6b4526');
    c.r(369, 88, 3, 40, '#6b4526');
    c.box(334, 54, 42, 36, '#22382c', '#b8804a');
    c.r(336, 56, 38, 6, '#d9412f');
    for (let ny = 65; ny <= 83; ny += 4) {
      c.h(338, 368, ny, ny === 65 ? '#ffd23a' : '#e8f4ec');
    }

    // Sister Nam's Sweet Soup & Sugarcane Stall (x = 380 .. 456)
    const sx0 = 380;
    const sw = x1 - sx0;
    c.box(sx0, 14, sw, 90, '#fbe4ef', ink);
    drawPixelSign(sx0 + 4, 24, sw - 8, 12, '#c82864', '#ffd23a', '#fff9eb', 'CHÈ SÀI GÒN CHỊ NĂM');

    // Pink & cream scalloped awning
    for (let y = 38; y <= 50; y++) {
      for (let x = sx0; x <= x1; x++) {
        const stripe = Math.floor((x - sx0) / 6) % 2 === 0;
        c.p(x, y, stripe ? '#e8548c' : '#fffaf4');
      }
    }
    c.h(sx0, x1, 51, ink);

    // Sweet soup counter with colorful glass jars of đậu đỏ, bơ, mít, hạt lựu
    c.box(sx0 + 4, 104, sw - 8, 21, '#e2a262', ink);
    c.box(sx0 + 8, 86, sw - 16, 18, '#e6f7ff', ink);
    const cheColors = ['#8c2d2d', '#70a83e', '#f4b52e', '#f06a98', '#fff2b0'];
    for (let j = 0; j < 5; j++) {
      const jx = sx0 + 12 + j * 11;
      c.box(jx, 91, 8, 12, cheColors[j], ink);
      c.r(jx + 1, 89, 6, 2, '#c9ced6');
    }
    c.spr('prop.sstool.red', sx0 + 16, 142);
    c.spr('prop.sstool.blue', sx0 + 48, 142);
  }
}

// Live animated elements drawn every frame in world coordinates
export function drawStreetLive(ctx: CanvasRenderingContext2D, eye: any, state: any): void {
  if (!rt || !state) return;
  const time = Number(eye?.time) || 0;
  const Rz = rt.Rz;
  const bob = Math.floor(time * 2) & 1;

  // Draw the 4 neighboring shopkeepers using the game's authentic character renderer
  if (Rz) {
    // 1. Tài xế Minh LẹLẹ at x = -195, feet y = 136
    const shipPose = Math.floor(time * 0.8) % 5 === 0 ? 'wave' : 'idle';
    const shipCanvas = Rz(NPC_LOOKS.shipper, 'front', shipPose, bob, false, 'happy');
    if (shipCanvas) ctx.drawImage(shipCanvas, -195 - 11, 136 - 31);

    // 2. Chú Tư Cà Phê behind coffee counter at x = -65, feet y = 104
    const chuTuCanvas = Rz(NPC_LOOKS.chuTu, 'front', 'idle', bob, false, 'happy');
    if (chuTuCanvas) ctx.drawImage(chuTuCanvas, -65 - 11, 104 - 31);

    // 3. Cô Ba Tạp Hóa behind grocery counter at x = 258, feet y = 104
    const coBaCanvas = Rz(NPC_LOOKS.coBa, 'front', 'idle', bob, false, 'happy');
    if (coBaCanvas) ctx.drawImage(coBaCanvas, 258 - 11, 104 - 31);

    // 4. Chị Năm Quán Chè behind sweet soup counter at x = 418, feet y = 104
    const chiNamCanvas = Rz(NPC_LOOKS.chiNam, 'front', 'idle', bob, false, 'happy');
    if (chiNamCanvas) ctx.drawImage(chiNamCanvas, 418 - 11, 104 - 31);
  }

  // Animated steam rising from Chú Tư's coffee pot (x = -112, y = 90)
  ctx.fillStyle = 'rgba(255, 252, 244, 0.75)';
  for (let i = 0; i < 3; i++) {
    const prog = (time * 0.9 + i * 0.33) % 1;
    const sx = -112 + Math.round(Math.sin(time * 3 + i) * 1.5);
    const sy = Math.round(90 - prog * 10);
    ctx.fillRect(sx, sy, 1, 2);
  }

  // Animated sound waves from Ward Speaker (Loa Phường at x = 335 / 365, y = 15)
  if (Math.floor(time * 3) % 2 === 0) {
    ctx.fillStyle = '#ffd23a';
    ctx.fillRect(332, 13, 1, 2);
    ctx.fillRect(330, 11, 1, 5);
    ctx.fillRect(367, 13, 1, 2);
    ctx.fillRect(369, 11, 1, 5);
  }

  // Only show floating pixel interaction badges (!) above neighbor shops during Prep phase (!shop.opened)
  if (!state.shop?.opened) {
    const floatY = Math.round(Math.sin(time * 4.2) * 1.8);
    const spots: Array<{ zoneId: StreetZoneId; x: number; y: number }> = [
      { zoneId: 'shipper', x: -212, y: 16 + floatY },
      { zoneId: 'cafe', x: -76, y: 13 + floatY },
      { zoneId: 'taphoa', x: 256, y: 13 + floatY },
      { zoneId: 'news_che', x: 396, y: 13 + floatY },
    ];
    for (const sp of spots) {
      const status = getZoneBadgeStatus(state, sp.zoneId);
      const isAvail = status === 'available';
      const bx = sp.x - 5;
      const by = sp.y - 5;
      // Pixel badge box
      ctx.fillStyle = '#2a1b18';
      ctx.fillRect(bx - 1, by - 1, 11, 10);
      ctx.fillStyle = isAvail ? '#ffd23a' : '#6cc05a';
      ctx.fillRect(bx, by, 9, 8);
      ctx.fillStyle = '#2a1b18';
      if (isAvail) {
        // '!' mark
        ctx.fillRect(bx + 4, by + 1, 1, 4);
        ctx.fillRect(bx + 4, by + 6, 1, 1);
      } else {
        // Checkmark
        ctx.fillRect(bx + 2, by + 4, 1, 1);
        ctx.fillRect(bx + 3, by + 5, 1, 1);
        ctx.fillRect(bx + 4, by + 4, 1, 1);
        ctx.fillRect(bx + 5, by + 3, 1, 1);
        ctx.fillRect(bx + 6, by + 2, 1, 1);
      }
    }
  }
}

// ============================================================================
// EYE CAMERA SYNC & CANVAS TAP / DRAG HANDLERS
// ============================================================================

export function syncEye(eye: any, state: any, dt: number): void {
  currentEye = eye;
  const day = Number(state?.day) || 1;
  if (day !== lastKnownDay) {
    lastKnownDay = day;
    currentPanX = 0;
    targetPanX = 0;
    activeModalZone = null;
  }
  if (state?.shop?.opened) {
    targetPanX = 0;
    if (activeModalZone) {
      activeModalZone = null;
      notifyUI();
    }
  }
  const step = Math.min(1, Math.max(0.016, dt || 0.016) * 14);
  currentPanX += (targetPanX - currentPanX) * step;
  if (Math.abs(targetPanX - currentPanX) < 0.25) {
    currentPanX = targetPanX;
  }
  eye.panX = currentPanX;
  eye.targetPanX = targetPanX;
}

export function handleCanvasTap(eye: any, cssX: number, cssY: number, state: any): boolean {
  if (!eye || !state || state.shop?.opened) return false;
  if (consumeDragClick()) return true;
  const [wx, wy] = eye.fromCss(cssX, cssY);
  // Check if user tapped on one of the 4 neighboring stalls (outside player's shop x = -8..188)
  if (wy >= 8 && wy <= 162) {
    for (const z of STREET_ZONES) {
      if (z.id === 'center') continue;
      if (wx >= z.worldX0 && wx <= z.worldX1) {
        openStreetZoneModal(z.id);
        return true;
      }
    }
  }
  return false;
}

// Hook pointer drag panning onto the shop-stage / shop-canvas element
export function attachStageDragPan(stageEl: HTMLElement | null): () => void {
  if (!stageEl) return () => {};
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let startPan = 0;
  let dragging = false;

  const onPointerDown = (e: PointerEvent) => {
    if (!rt?.V?.state || rt.V.state.shop?.opened) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    // Only pan when dragging directly on the canvas (not on buttons/dock)
    if (!target.classList.contains('shop-canvas')) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    startPan = targetPanX;
    dragging = false;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (pointerId === null || e.pointerId !== pointerId) return;
    if (!rt?.V?.state || rt.V.state.shop?.opened) {
      pointerId = null;
      return;
    }
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!dragging) {
      if (Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        dragging = true;
      } else {
        return;
      }
    }
    const k = currentEye?.st?.k || 2.5;
    const nextPan = clamp(startPan - dx / k, STREET_MIN_PAN, STREET_MAX_PAN);
    const prevZone = getNearestZone(targetPanX).id;
    targetPanX = nextPan;
    currentPanX = nextPan;
    if (currentEye) {
      currentEye.panX = nextPan;
      currentEye.targetPanX = nextPan;
    }
    const nextZone = getNearestZone(nextPan).id;
    if (prevZone !== nextZone) {
      notifyUI();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (pointerId === null || e.pointerId !== pointerId) return;
    pointerId = null;
    if (dragging) {
      lastDragReleaseAt = performance.now();
      // Gently snap to the nearest zone if close enough
      const nearest = getNearestZone(targetPanX);
      if (Math.abs(nearest.panX - targetPanX) < 42) {
        setStreetTargetPan(nearest.panX, false);
      }
      notifyUI();
    }
    dragging = false;
  };

  stageEl.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  return () => {
    stageEl.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
  };
}

// ============================================================================
// UI COMPONENTS: STREET NAVIGATION BAR, NEIGHBOR DOCK CARD & INTERACTION MODAL
// ============================================================================

export function PrepStreetStageArrows(props: { state: any; stageRef?: { current: HTMLElement | null } }) {
  if (!rt) return null;
  const { U, useState, useEffect } = rt;
  const [, setTick] = useState(0);
  useEffect(() => subscribePrepStreet(() => setTick((n) => n + 1)), []);
  useEffect(() => {
    if (props.stageRef?.current) {
      return attachStageDragPan(props.stageRef.current);
    }
  });

  if (!props.state || props.state.shop?.opened) return null;

  const curZone = getNearestZone(targetPanX);
  const curIdx = STREET_ZONES.findIndex((z) => z.id === curZone.id);
  const canLeft = curIdx > 0;
  const canRight = curIdx < STREET_ZONES.length - 1;
  const langIdx = getLangIdx();

  return U('div', {
    class: 'ps-stage-controls',
    children: [
      canLeft &&
        U('button', {
          type: 'button',
          class: 'ps-edge-arrow left',
          onClick: () => stepStreetZone(-1),
          title: tr3('Qua quán bên trái', 'Pan left', 'Geser kiri'),
          children: [
            U('span', { class: 'ps-arrow-ico', children: '◀' }),
            U('span', {
              class: 'ps-arrow-lbl',
              children: `${STREET_ZONES[curIdx - 1].icon} ${STREET_ZONES[curIdx - 1].shortLabel[langIdx]}`,
            }),
          ],
        }),
      canRight &&
        U('button', {
          type: 'button',
          class: 'ps-edge-arrow right',
          onClick: () => stepStreetZone(1),
          title: tr3('Qua quán bên phải', 'Pan right', 'Geser kanan'),
          children: [
            U('span', {
              class: 'ps-arrow-lbl',
              children: `${STREET_ZONES[curIdx + 1].icon} ${STREET_ZONES[curIdx + 1].shortLabel[langIdx]}`,
            }),
            U('span', { class: 'ps-arrow-ico', children: '▶' }),
          ],
        }),
    ],
  });
}

export function PrepStreetDockSection(props: { state: any; onOpenShop?: () => void }) {
  if (!rt) return null;
  const { U, useState, useEffect, W } = rt;
  const [, setTick] = useState(0);
  useEffect(() => subscribePrepStreet(() => setTick((n) => n + 1)), []);

  const state = props.state;
  if (!state || state.shop?.opened) return null;

  const curZone = getNearestZone(targetPanX);
  const langIdx = getLangIdx();

  return U('div', {
    class: 'ps-dock-wrap',
    children: [
      // 1. Compact 5-stop Street Navigator Bar
      U('div', {
        class: 'ps-nav-bar',
        children: [
          U('button', {
            type: 'button',
            class: 'ps-nav-step',
            disabled: curZone.id === STREET_ZONES[0].id,
            onClick: () => stepStreetZone(-1),
            children: '◀',
          }),
          U('div', {
            class: 'ps-nav-pills',
            children: STREET_ZONES.map((z) => {
              const isActive = curZone.id === z.id;
              const badge = getZoneBadgeStatus(state, z.id);
              return U(
                'button',
                {
                  type: 'button',
                  class: `ps-nav-pill ${isActive ? 'active' : ''} ${z.id === 'center' ? 'is-center' : ''}`,
                  onClick: () => {
                    if (isActive && z.id !== 'center') {
                      openStreetZoneModal(z.id);
                    } else {
                      jumpToStreetZone(z.id, false);
                    }
                  },
                  children: [
                    U('span', { class: 'ps-pill-ico', children: z.icon }),
                    U('span', { class: 'ps-pill-txt', children: z.shortLabel[langIdx] }),
                    badge === 'available' && U('span', { class: 'ps-pill-dot avail', children: '!' }),
                    badge === 'done' && U('span', { class: 'ps-pill-dot done', children: '✓' }),
                  ],
                },
                z.id
              );
            }),
          }),
          U('button', {
            type: 'button',
            class: 'ps-nav-step',
            disabled: curZone.id === STREET_ZONES[STREET_ZONES.length - 1].id,
            onClick: () => stepStreetZone(1),
            children: '▶',
          }),
        ],
      }),

      // 2. When camera is panned to a Neighboring Shop, show the Neighbor Stall Quick Card
      curZone.id !== 'center' &&
        U('div', {
          class: 'ps-neighbor-card',
          style: { borderColor: '#2a1b18', background: curZone.bgTint },
          children: [
            U('div', {
              class: 'ps-nc-head',
              children: [
                U('span', { class: 'ps-nc-icon', children: curZone.icon }),
                U('div', {
                  class: 'ps-nc-titles',
                  children: [
                    U('div', { class: 'ps-nc-title', children: curZone.title[langIdx] }),
                    U('div', { class: 'ps-nc-sub', children: curZone.subtitle[langIdx] }),
                  ],
                }),
              ],
            }),
            U('div', {
              class: 'ps-nc-quote',
              children: `“${curZone.npcQuote[langIdx]}”`,
            }),
            U('div', {
              class: 'ps-nc-actions',
              children: [
                U(W, {
                  variant: 'yellow',
                  size: 'md',
                  onClick: () => openStreetZoneModal(curZone.id),
                  children: tr3(
                    `${curZone.icon} Ghé Quán Tương Tác`,
                    `${curZone.icon} Visit Stall`,
                    `${curZone.icon} Mampir Warung`
                  ),
                }),
                U(W, {
                  variant: 'green',
                  size: 'md',
                  onClick: () => jumpToStreetZone('center', false),
                  children: tr3('🍉 Về Tiệm Mình', '🍉 Back to My Shop', '🍉 Kembali ke Toko'),
                }),
              ],
            }),
          ],
        }),
    ],
  });
}

// Modal Host for interacting with the 4 Neighboring Shops
export function PrepStreetModalHost() {
  if (!rt) return null;
  const { U, useState, useEffect, V, W, EB, P } = rt;
  const [, setTick] = useState(0);
  useEffect(() => subscribePrepStreet(() => setTick((n) => n + 1)), []);

  const state = V?.state;
  if (!state || state.shop?.opened || !activeModalZone || activeModalZone === 'center') {
    return null;
  }

  const zone = STREET_ZONES.find((z) => z.id === activeModalZone);
  if (!zone) return null;

  const langIdx = getLangIdx();
  const offers = getDailyStreetOffers(state);

  const renderCafeBody = () =>
    U('div', {
      class: 'ps-modal-list',
      children: [
        offers.cafeDone &&
          U('div', {
            class: 'ps-done-banner',
            children: tr3(
              '✓ Hôm nay tiệm đã thưởng thức điểm tâm & cà phê sáng ở quán Chú Tư rồi!',
              '✓ Your shop already enjoyed morning coffee & breakfast at Uncle Tu today!',
              '✓ Tokomu sudah menikmati kopi & sarapan pagi di tempat Paman Tu hari ini!'
            ),
          }),
        // Option 1: Free iced tea
        U('div', {
          class: `ps-offer-card ${offers.cafeDone ? 'disabled' : ''}`,
          children: [
            U('div', {
              class: 'ps-offer-top',
              children: [
                U('span', { class: 'ps-offer-ico', children: '🧊' }),
                U('div', {
                  class: 'ps-offer-info',
                  children: [
                    U('div', {
                      class: 'ps-offer-name',
                      children: tr3('Trà Đá Vỉa Hè Chú Tư Mời', 'Uncle Tu Free Sidewalk Iced Tea', 'Es Teh Pagi Gratis Paman Tu'),
                    }),
                    U('div', {
                      class: 'ps-offer-fx',
                      children: tr3(
                        'Nhân viên +8 Tâm trạng · +6% sức hút khách ghé tiệm hôm nay',
                        'Staff +8 Mood · +6% customer attraction today',
                        'Staf +8 Mood · +6% daya tarik pelanggan hari ini'
                      ),
                    }),
                  ],
                }),
                U('span', {
                  class: 'ps-price-tag free',
                  children: tr3('Miễn phí', 'Free', 'Gratis'),
                }),
              ],
            }),
            !offers.cafeDone &&
              U(W, {
                variant: 'green',
                size: 'sm',
                block: true,
                onClick: () => performCafeAction(1),
                children: tr3('🧊 Uống Trà Đá Mở Hàng', '🧊 Drink Free Iced Tea', '🧊 Minum Es Teh Gratis'),
              }),
          ],
        }),

        // Option 2: Ca phe sua da pha vot
        U('div', {
          class: `ps-offer-card ${offers.cafeDone ? 'disabled' : ''}`,
          children: [
            U('div', {
              class: 'ps-offer-top',
              children: [
                U('span', { class: 'ps-offer-ico', children: '☕' }),
                U('div', {
                  class: 'ps-offer-info',
                  children: [
                    U('div', {
                      class: 'ps-offer-name',
                      children: tr3('Cà Phê Sữa Đá Pha Vợt Sài Gòn', 'Saigon Sock-Filter Iced Milk Coffee', 'Kopi Susu Es Saring Saigon'),
                    }),
                    U('div', {
                      class: 'ps-offer-fx',
                      children: tr3(
                        'Nhân viên +18 Tâm trạng, +3 Thiện cảm · +16% khách gọi Cà phê, Sinh tố, Nước ép',
                        'Staff +18 Mood, +3 Affinity · +16% Drink, Smoothie & Juice demand',
                        'Staf +18 Mood, +3 Afinitas · +16% pesanan minuman & jus'
                      ),
                    }),
                  ],
                }),
                U('span', {
                  class: 'ps-price-tag',
                  children: P(offers.cafeTier2Cost),
                }),
              ],
            }),
            !offers.cafeDone &&
              U(W, {
                variant: 'yellow',
                size: 'sm',
                block: true,
                onClick: () => performCafeAction(2),
                children: tr3(
                  `☕ Mời Cả Tiệm Cà Phê (${P(offers.cafeTier2Cost)})`,
                  `☕ Treat Team to Coffee (${P(offers.cafeTier2Cost)})`,
                  `☕ Traktir Kopi Susu (${P(offers.cafeTier2Cost)})`
                ),
              }),
          ],
        }),

        // Option 3: Combo Banh mi chao + Bac xiu
        U('div', {
          class: `ps-offer-card highlight ${offers.cafeDone ? 'disabled' : ''}`,
          children: [
            U('div', {
              class: 'ps-offer-top',
              children: [
                U('span', { class: 'ps-offer-ico', children: '🍳' }),
                U('div', {
                  class: 'ps-offer-info',
                  children: [
                    U('div', {
                      class: 'ps-offer-name',
                      children: tr3('Combo Bánh Mì Chảo Ốp La & Bạc Xỉu', 'Skillet Baguette & Sweet Milk Coffee Feast', 'Paket Roti Wajan Telur & Kopi Susu'),
                    }),
                    U('div', {
                      class: 'ps-offer-fx',
                      children: tr3(
                        'Nhân viên +30 Tâm trạng, +6 Thiện cảm · +1 Uy tín · +25% khách toàn tiệm hôm nay',
                        'Staff +30 Mood, +6 Affinity · +1 Reputation · +25% all-shop customer demand',
                        'Staf +30 Mood, +6 Afinitas · +1 Reputasi · +25% pelanggan seluruh toko'
                      ),
                    }),
                  ],
                }),
                U('span', {
                  class: 'ps-price-tag',
                  children: P(offers.cafeTier3Cost),
                }),
              ],
            }),
            !offers.cafeDone &&
              U(W, {
                variant: 'red',
                size: 'sm',
                block: true,
                onClick: () => performCafeAction(3),
                children: tr3(
                  `🍳 Đãi Đại Tiệc Điểm Tâm (${P(offers.cafeTier3Cost)})`,
                  `🍳 Grand Breakfast Feast (${P(offers.cafeTier3Cost)})`,
                  `🍳 Traktir Sarapan Spesial (${P(offers.cafeTier3Cost)})`
                ),
              }),
          ],
        }),
      ],
    });

  const renderTapHoaBody = () => {
    const f = offers.fruitDealFruit;
    return U('div', {
      class: 'ps-modal-list',
      children: [
        // Item 1: Countryside discount fruit crate
        f &&
          U('div', {
            class: `ps-offer-card highlight ${offers.fruitDealDone ? 'disabled' : ''}`,
            children: [
              U('div', {
                class: 'ps-offer-top',
                children: [
                  U('span', {
                    class: 'ps-offer-ico',
                    children: EB ? U(EB, { id: f.sprite || `fruit.${f.id}`, px: 28, fallback: f.emoji || '🧺' }) : f.emoji || '🧺',
                  }),
                  U('div', {
                    class: 'ps-offer-info',
                    children: [
                      U('div', {
                        class: 'ps-offer-name',
                        children: tr3(
                          `Rổ ${f.name} Quê Cô Ba Để Lại (${offers.fruitDealKg} kg)`,
                          `Auntie Ba Countryside ${f.name} Crate (${offers.fruitDealKg} kg)`,
                          `Keranjang ${f.name} Desa Bibi Ba (${offers.fruitDealKg} kg)`
                        ),
                      }),
                      U('div', {
                        class: 'ps-offer-fx',
                        children: tr3(
                          `Rẻ hơn 30% so với giá sỉ (Giá gốc: ${P(offers.fruitDealOrigCost)}) · Cộng thẳng vào Kho`,
                          `30% cheaper than wholesale (Regular: ${P(offers.fruitDealOrigCost)}) · Added directly to stock`,
                          `30% lebih murah dari harga grosir (Normal: ${P(offers.fruitDealOrigCost)})`
                        ),
                      }),
                    ],
                  }),
                  U('span', {
                    class: 'ps-price-tag',
                    children: P(offers.fruitDealCost),
                  }),
                ],
              }),
              offers.fruitDealDone
                ? U('div', {
                    class: 'ps-done-inline',
                    children: tr3('✓ Đã lấy rổ trái cây quê hôm nay', '✓ Claimed today countryside fruit basket', '✓ Sudah diambil hari ini'),
                  })
                : U(W, {
                    variant: 'green',
                    size: 'sm',
                    block: true,
                    onClick: performTapHoaFruitDeal,
                    children: tr3(
                      `🧺 Nhập Ngay +${offers.fruitDealKg} kg ${f.name} (${P(offers.fruitDealCost)})`,
                      `🧺 Buy +${offers.fruitDealKg} kg ${f.name} (${P(offers.fruitDealCost)})`,
                      `🧺 Beli +${offers.fruitDealKg} kg ${f.name} (${P(offers.fruitDealCost)})`
                    ),
                  }),
            ],
          }),

        // Item 2: Tay Ninh Chili Salt & Condensed Milk combo
        U('div', {
          class: `ps-offer-card ${offers.spiceDone ? 'disabled' : ''}`,
          children: [
            U('div', {
              class: 'ps-offer-top',
              children: [
                U('span', { class: 'ps-offer-ico', children: '🌶️' }),
                U('div', {
                  class: 'ps-offer-info',
                  children: [
                    U('div', {
                      class: 'ps-offer-name',
                      children: tr3('Combo Muối Tôm Tây Ninh & Sữa Đặc Loại 1', 'Premium Tay Ninh Chili Salt & Condensed Milk', 'Paket Garam Cabai Tay Ninh & Susu Kental'),
                    }),
                    U('div', {
                      class: 'ps-offer-fx',
                      children: tr3(
                        '+1 Uy tín tiệm · +22% khách gọi món Cắt sẵn, Lắc muối ớt, Dầm & Sinh tố hôm nay',
                        '+1 Shop Reputation · +22% customer demand for Cut, Shaken, Bowl & Smoothies',
                        '+1 Reputasi · +22% permintaan Buah Potong, Kocok & Smoothie'
                      ),
                    }),
                  ],
                }),
                U('span', {
                  class: 'ps-price-tag',
                  children: P(offers.spiceCost),
                }),
              ],
            }),
            offers.spiceDone
              ? U('div', {
                  class: 'ps-done-inline',
                  children: tr3('✓ Đã nhập gia vị đặc sản hôm nay', '✓ Stocked premium spices today', '✓ Bumbu spesial sudah dibeli hari ini'),
                })
              : U(W, {
                  variant: 'yellow',
                  size: 'sm',
                  block: true,
                  onClick: performTapHoaSpice,
                  children: tr3(
                    `🌶️ Mua Combo Gia Vị Đặc Sản (${P(offers.spiceCost)})`,
                    `🌶️ Buy Specialty Spice Combo (${P(offers.spiceCost)})`,
                    `🌶️ Beli Paket Bumbu Spesial (${P(offers.spiceCost)})`
                  ),
                }),
          ],
        }),
      ],
    });
  };

  const renderShipperBody = () => {
    const sf = offers.shipOrderFruit;
    const canFulfill = offers.shipOrderHaveKg >= offers.shipOrderKg;
    return U('div', {
      class: 'ps-modal-list',
      children: [
        // Item 1: Morning Pre-order contract
        sf &&
          U('div', {
            class: `ps-offer-card highlight ${offers.shipOrderDone ? 'disabled' : ''}`,
            children: [
              U('div', {
                class: 'ps-offer-top',
                children: [
                  U('span', {
                    class: 'ps-offer-ico',
                    children: EB ? U(EB, { id: sf.sprite || `fruit.${sf.id}`, px: 28, fallback: sf.emoji || '📦' }) : sf.emoji || '📦',
                  }),
                  U('div', {
                    class: 'ps-offer-info',
                    children: [
                      U('div', {
                        class: 'ps-offer-name',
                        children: tr3(
                          `Đơn Đặt Sỉ Sáng: ${offers.shipOrderKg} kg ${sf.name}`,
                          `Morning Pre-Order: ${offers.shipOrderKg} kg ${sf.name}`,
                          `Pesanan Pagi: ${offers.shipOrderKg} kg ${sf.name}`
                        ),
                      }),
                      U('div', {
                        class: 'ps-offer-fx',
                        children: tr3(
                          `Văn phòng đầu ngõ đặt giao sớm giá +25% · Trong kho đang có: ${Math.round(offers.shipOrderHaveKg * 10) / 10} kg`,
                          `Nearby office early order at +25% bonus · In stock: ${Math.round(offers.shipOrderHaveKg * 10) / 10} kg`,
                          `Pesanan kantor sekitar dengan bonus +25% · Stok: ${Math.round(offers.shipOrderHaveKg * 10) / 10} kg`
                        ),
                      }),
                    ],
                  }),
                  U('span', {
                    class: 'ps-price-tag earn',
                    children: `+${P(offers.shipOrderPayout)}`,
                  }),
                ],
              }),
              offers.shipOrderDone
                ? U('div', {
                    class: 'ps-done-inline',
                    children: tr3('✓ Đã đóng gói giao đơn đặt sỉ buổi sáng', '✓ Morning pre-order delivered', '✓ Pesanan pagi sudah dikirim'),
                  })
                : U(W, {
                    variant: canFulfill ? 'green' : 'paper',
                    size: 'sm',
                    block: true,
                    onClick: performShipperMorningOrder,
                    children: canFulfill
                      ? tr3(
                          `📦 Giao Ngay ${offers.shipOrderKg} kg ${sf.name} · Nhận +${P(offers.shipOrderPayout)}`,
                          `📦 Deliver ${offers.shipOrderKg} kg ${sf.name} · Earn +${P(offers.shipOrderPayout)}`,
                          `📦 Kirim ${offers.shipOrderKg} kg ${sf.name} · Dapat +${P(offers.shipOrderPayout)}`
                        )
                      : tr3(
                          `Kho thiếu ${sf.name} (Cần ${offers.shipOrderKg} kg)`,
                          `Need ${offers.shipOrderKg} kg ${sf.name} in stock`,
                          `Perlu ${offers.shipOrderKg} kg ${sf.name} di gudang`
                        ),
                  }),
            ],
          }),

        // Item 2: Iced tea for riders
        U('div', {
          class: `ps-offer-card ${offers.shipTeaDone ? 'disabled' : ''}`,
          children: [
            U('div', {
              class: 'ps-offer-top',
              children: [
                U('span', { class: 'ps-offer-ico', children: '🍵' }),
                U('div', {
                  class: 'ps-offer-info',
                  children: [
                    U('div', {
                      class: 'ps-offer-name',
                      children: tr3('Mời Bình Trà Đá Đội Tài Xế LẹLẹ', 'Treat LeLe Riders to an Iced Tea Jug', 'Traktir Teko Es Teh untuk Kurir LeLe'),
                    }),
                    U('div', {
                      class: 'ps-offer-fx',
                      children: tr3(
                        'Tài xế truyền miệng giới thiệu khách (+18% nhu cầu) & tăng sao App LẹLẹ',
                        'Riders spread word-of-mouth (+18% customer demand) & boost App rating',
                        'Kurir merekomendasikan tokomu (+18% permintaan pelanggan)'
                      ),
                    }),
                  ],
                }),
                U('span', {
                  class: `ps-price-tag ${offers.shipTeaCost === 0 ? 'free' : ''}`,
                  children: offers.shipTeaCost === 0 ? tr3('Miễn phí', 'Free', 'Gratis') : P(offers.shipTeaCost),
                }),
              ],
            }),
            offers.shipTeaDone
              ? U('div', {
                  class: 'ps-done-inline',
                  children: tr3('✓ Đã mời trà đá đội tài xế hôm nay', '✓ Treated riders to iced tea today', '✓ Sudah mentraktir kurir hari ini'),
                })
              : U(W, {
                  variant: 'yellow',
                  size: 'sm',
                  block: true,
                  onClick: performShipperTea,
                  children: tr3(
                    offers.shipTeaCost === 0 ? '🛵 Mời Trà Đá Đội Tài Xế (Miễn Phí)' : `🛵 Mời Bình Trà Đá (${P(offers.shipTeaCost)})`,
                    offers.shipTeaCost === 0 ? '🛵 Treat Riders to Iced Tea (Free)' : `🛵 Treat Riders (${P(offers.shipTeaCost)})`,
                    offers.shipTeaCost === 0 ? '🛵 Traktir Kurir (Gratis)' : `🛵 Traktir Kurir (${P(offers.shipTeaCost)})`
                  ),
                }),
          ],
        }),
      ],
    });
  };

  const renderNewsCheBody = () => {
    const cf = offers.cheFruit;
    const canSellChe = offers.cheHaveKg >= offers.cheNeedKg;
    return U('div', {
      class: 'ps-modal-list',
      children: [
        // Item 1: Ward Speaker Daily Street Forecast
        U('div', {
          class: `ps-offer-card highlight ${offers.newsDone ? 'disabled' : ''}`,
          children: [
            U('div', {
              class: 'ps-offer-top',
              children: [
                U('span', { class: 'ps-offer-ico', children: '📢' }),
                U('div', {
                  class: 'ps-offer-info',
                  children: [
                    U('div', {
                      class: 'ps-offer-name',
                      children: offers.newsSpec.headline[langIdx],
                    }),
                    U('div', {
                      class: 'ps-offer-fx',
                      children: offers.newsSpec.detail[langIdx],
                    }),
                    U('div', {
                      class: 'ps-news-pill',
                      children: `🔥 ${offers.newsSpec.catLabel[langIdx]} · +1 ${tr3('Uy tín', 'Reputation', 'Reputasi')}`,
                    }),
                  ],
                }),
              ],
            }),
            offers.newsDone
              ? U('div', {
                  class: 'ps-done-inline',
                  children: tr3('✓ Đã treo bảng đón xu hướng món Hot hôm nay', '✓ Promoted today trending menu', '✓ Sudah mempromosikan tren hari ini'),
                })
              : U(W, {
                  variant: 'yellow',
                  size: 'sm',
                  block: true,
                  onClick: performNewsClaim,
                  children: tr3(
                    '📌 Ghi Nhận Bản Tin & Quảng Bá Món Hot (Miễn Phí)',
                    '📌 Apply Forecast & Promote Hot Menu (Free)',
                    '📌 Terapkan Info & Promosi Menu Populer (Gratis)'
                  ),
                }),
          ],
        }),

        // Item 2: Sister Nam's Sweet Soup Stall high-price fruit request
        cf &&
          U('div', {
            class: `ps-offer-card ${offers.cheDone ? 'disabled' : ''}`,
            children: [
              U('div', {
                class: 'ps-offer-top',
                children: [
                  U('span', {
                    class: 'ps-offer-ico',
                    children: EB ? U(EB, { id: cf.sprite || `fruit.${cf.id}`, px: 28, fallback: cf.emoji || '🍧' }) : cf.emoji || '🍧',
                  }),
                  U('div', {
                    class: 'ps-offer-info',
                    children: [
                      U('div', {
                        class: 'ps-offer-name',
                        children: tr3(
                          `Quán Chè Chị Năm Cần Mua ${offers.cheNeedKg} kg ${cf.name}`,
                          `Sister Nam Sweet Soup Needs ${offers.cheNeedKg} kg ${cf.name}`,
                          `Warung Es Kak Nam Perlu ${offers.cheNeedKg} kg ${cf.name}`
                        ),
                      }),
                      U('div', {
                        class: 'ps-offer-fx',
                        children: tr3(
                          `Chị Năm mua giá cao gấp 1.45 lần để nấu chè trưa nay · Kho bạn có: ${Math.round(offers.cheHaveKg * 10) / 10} kg`,
                          `Sister Nam pays 1.45x retail price for today sweet soup · Your stock: ${Math.round(offers.cheHaveKg * 10) / 10} kg`,
                          `Kak Nam membayar 1.45x harga eceran · Stokmu: ${Math.round(offers.cheHaveKg * 10) / 10} kg`
                        ),
                      }),
                    ],
                  }),
                  U('span', {
                    class: 'ps-price-tag earn',
                    children: canSellChe ? `+${P(offers.chePayout)}` : `+${P(offers.cheChatTip)}`,
                  }),
                ],
              }),
              offers.cheDone
                ? U('div', {
                    class: 'ps-done-inline',
                    children: tr3('✓ Đã giao lưu với Quán Chè Chị Năm hôm nay', '✓ Interacted with Sister Nam today', '✓ Sudah berinteraksi dengan Kak Nam hari ini'),
                  })
                : U(W, {
                    variant: 'green',
                    size: 'sm',
                    block: true,
                    onClick: performCheSellOrChat,
                    children: canSellChe
                      ? tr3(
                          `🍧 Chia Lại ${offers.cheNeedKg} kg ${cf.name} · Thu Ngay +${P(offers.chePayout)}`,
                          `🍧 Sell ${offers.cheNeedKg} kg ${cf.name} · Earn +${P(offers.chePayout)}`,
                          `🍧 Jual ${offers.cheNeedKg} kg ${cf.name} · Dapat +${P(offers.chePayout)}`
                        )
                      : tr3(
                          `💬 Trò Chuyện & Giới Thiệu Khách Chè (+${P(offers.cheChatTip)})`,
                          `💬 Chat & Cross-Refer Customers (+${P(offers.cheChatTip)})`,
                          `💬 Mengobrol & Saling Kirim Pelanggan (+${P(offers.cheChatTip)})`
                        ),
                  }),
            ],
          }),
      ],
    });
  };

  return U('div', {
    class: 'ps-modal-backdrop',
    onClick: closeStreetZoneModal,
    children: U('div', {
      class: 'ps-modal-sheet',
      onClick: (e: MouseEvent) => e.stopPropagation(),
      children: [
        // Header
        U('div', {
          class: 'ps-modal-head',
          style: { background: zone.accent },
          children: [
            U('div', {
              class: 'ps-modal-title-row',
              children: [
                U('span', { class: 'ps-modal-big-ico', children: zone.icon }),
                U('div', {
                  children: [
                    U('h3', { class: 'ps-modal-h3', children: zone.title[langIdx] }),
                    U('div', { class: 'ps-modal-sub', children: zone.subtitle[langIdx] }),
                  ],
                }),
              ],
            }),
            U('button', {
              type: 'button',
              class: 'ps-modal-close',
              onClick: closeStreetZoneModal,
              children: '✕',
            }),
          ],
        }),

        // NPC Dialogue box
        U('div', {
          class: 'ps-modal-npc-bar',
          children: [
            U('div', { class: 'ps-npc-badge', children: `💬 ${zone.npcName[langIdx]}:` }),
            U('div', { class: 'ps-npc-text', children: `“${zone.npcQuote[langIdx]}”` }),
          ],
        }),

        // Content body
        U('div', {
          class: 'ps-modal-body',
          children:
            zone.id === 'cafe'
              ? renderCafeBody()
              : zone.id === 'taphoa'
              ? renderTapHoaBody()
              : zone.id === 'shipper'
              ? renderShipperBody()
              : renderNewsCheBody(),
        }),

        // Footer quick navigation across the street
        U('div', {
          class: 'ps-modal-foot',
          children: [
            U('div', {
              class: 'ps-foot-zones',
              children: STREET_ZONES.filter((z) => z.id !== 'center').map((z) =>
                U(
                  'button',
                  {
                    type: 'button',
                    class: `ps-foot-chip ${z.id === zone.id ? 'active' : ''}`,
                    onClick: () => openStreetZoneModal(z.id),
                    children: `${z.icon} ${z.shortLabel[langIdx]}`,
                  },
                  z.id
                )
              ),
            }),
            U(W, {
              variant: 'paper',
              size: 'sm',
              onClick: () => {
                closeStreetZoneModal();
                jumpToStreetZone('center', false);
              },
              children: tr3('🍉 Về Tiệm Mình', '🍉 Back to My Shop', '🍉 Kembali ke Toko'),
            }),
          ],
        }),
      ],
    }),
  });
}

export function isCenterZone(): boolean {
  return getNearestZone(targetPanX).id === 'center';
}

const PREP_STREET_API = {
  STREET_STATIC_PAD,
  registerPrepStreetRuntime,
  drawStreetStatic,
  drawStreetLive,
  syncEye,
  handleCanvasTap,
  consumeDragClick,
  isCenterZone,
  subscribePrepStreet,
  PrepStreetStageArrows,
  PrepStreetDockSection,
  PrepStreetModalHost,
  jumpToStreetZone,
  openStreetZoneModal,
  closeStreetZoneModal,
};

if (typeof window !== 'undefined') {
  (window as any).__TTC_PREP_STREET = PREP_STREET_API;
}

export default PREP_STREET_API;
