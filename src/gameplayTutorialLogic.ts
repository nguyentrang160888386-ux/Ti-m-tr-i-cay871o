// ============================================================================
// GAMEPLAY TUTORIALS — PURE LOGIC, PRIORITY QUEUE & 3-LANGUAGE COPY (vi/en/id)
// - Coordinates Day 1 onboarding (Market + Shop) and Level/Feature Unlock guides
// - Prevents veteran save spam via baseline seeding
// - Coordinates with Guild Tutorial so two tutorials never overlap
// ============================================================================

export type GameplayTutLang = 'vi' | 'en' | 'id';

export type GameplayTutorialId =
  | 'market_day1'
  | 'shop_day1'
  | 'unlock_lv2'
  | 'unlock_lv3_staff'
  | 'unlock_lotto'
  | 'unlock_lv4_app'
  | 'unlock_lv5_zalo_bank'
  | 'unlock_lv6_branch'
  | 'unlock_lv7_vua_pets'
  | 'unlock_lv8_xuong';

export type GameplayStepMode = 'info' | 'interact' | 'action_or_ack';

export interface LocalizedText3 {
  vi: string;
  en: string;
  id: string;
}

export interface GameplayStepSpec {
  id: string;
  /** Primary CSS selector to spotlight */
  selector: string;
  /** Optional fallback selector if primary isn't mounted */
  fallbackSelector?: string;
  mode: GameplayStepMode;
  /** Allowed dialog/overlay selectors that should NOT pause this step */
  allowedDialogs?: string[];
  /** True if step should auto-skip when target is absent before activation */
  optionalIfMissing?: boolean;
  /** True if clicking "Next" should close an open .panel-sheet before advancing */
  closeSheetOnNext?: boolean;
  /** Copy in Vietnamese, English, and Indonesian (supports <b> tags) */
  text: LocalizedText3;
}

export interface GameplayTutorialSpec {
  id: GameplayTutorialId;
  phase: 'market' | 'shop';
  priority: number;
  minLevel: number;
  maxDay?: number;
  minDay?: number;
  title: LocalizedText3;
  steps: GameplayStepSpec[];
}

export interface GameplayTutorialContext {
  inGame: boolean;
  phase: string;
  day: number;
  level: number;
  shopOpened: boolean;
  guildTutorialActive: boolean;
  doneMap: Record<string, boolean>;
}

export const GAMEPLAY_TUTORIAL_COOLDOWN_MS = 2400;

export const GAMEPLAY_TUTORIALS: readonly GameplayTutorialSpec[] = [
  {
    id: 'market_day1',
    phase: 'market',
    priority: 10,
    minLevel: 1,
    maxDay: 1,
    title: {
      vi: 'Hướng dẫn đi chợ sáng',
      en: 'Morning Market Guide',
      id: 'Panduan Belanja Pasar',
    },
    steps: [
      {
        id: 'mk_money',
        selector: '.mk-chip-money',
        mode: 'info',
        text: {
          vi: 'Chào chủ tiệm mới! Đây là <b>tiền vốn</b> hiện có của bạn. Nhớ chừa một ít tiền cho phí chở hàng về tiệm nha!',
          en: 'Welcome, new owner! This is your <b>cash on hand</b>. Keep a little aside for transport back to your shop!',
          id: 'Selamat datang! Ini <b>uang modal</b> kamu saat ini. Sisakan sedikit untuk ongkos angkut ke toko ya!',
        },
      },
      {
        id: 'mk_pick_fruit',
        selector: '.mk-row:not(.locked)',
        mode: 'interact',
        text: {
          vi: 'Bấm chọn một loại <b>trái cây đang mở bán</b> trong bảng giá sỉ để xem giá và bắt đầu mặc cả mua hàng.',
          en: 'Tap an <b>available fruit</b> on the wholesale board to check its price and start buying.',
          id: 'Ketuk salah satu <b>buah yang tersedia</b> di daftar grosir untuk cek harga & mulai belanja.',
        },
      },
      {
        id: 'mk_qty',
        selector: '.mk-bs-qty',
        fallbackSelector: '.mk-bs-deal',
        mode: 'info',
        allowedDialogs: ['.mk-bargain-sheet', '.sheet'],
        text: {
          vi: 'Chọn số <b>kg muốn mua</b> ở đây. Ngày đầu nên mua vừa phải (khoảng 3–5 kg/loại) để bán hết, tránh héo qua đêm!',
          en: 'Pick how many <b>kg to buy</b> here. On Day 1, buy a modest amount (3–5 kg each) so fruit stays fresh!',
          id: 'Pilih jumlah <b>kg</b> di sini. Hari pertama beli secukupnya (3–5 kg) agar habis terjual & tidak layu!',
        },
      },
      {
        id: 'mk_haggle',
        selector: '.mk-opt-grid',
        fallbackSelector: '.mk-bs-options',
        mode: 'info',
        allowedDialogs: ['.mk-bargain-sheet', '.sheet'],
        text: {
          vi: 'Đây là các nút <b>trả giá / xin bớt</b>! Trả nhẹ tay sẽ dễ mua rẻ hơn — nhưng trả gắt quá chủ sạp giận là hết bớt cả ngày đó.',
          en: 'Use these buttons to <b>bargain</b>! Gentle offers save money — lowball too hard and the vendor refuses discounts all day.',
          id: 'Ini tombol untuk <b>menawar harga</b>! Tawar tipis lebih mudah disetujui — terlalu rendah bikin penjual marah seharian.',
        },
      },
      {
        id: 'mk_buy',
        selector: '.mk-bs-options',
        fallbackSelector: '.mk-opt-accept',
        mode: 'interact',
        allowedDialogs: ['.mk-bargain-sheet', '.sheet'],
        text: {
          vi: 'Bạn có thể thử <b>trả giá</b> rồi bấm nút xanh <b>Chốt mua</b> để bỏ trái cây vô giỏ hàng nhé!',
          en: 'Try <b>bargaining</b> if you like, then tap the green <b>Buy / Deal</b> button to add fruit to your cart!',
          id: 'Silakan <b>tawar</b> dulu atau langsung ketuk tombol hijau <b>Beli</b> untuk memasukkan buah ke keranjang!',
        },
      },
      {
        id: 'mk_go_shop',
        selector: '.mk-go',
        mode: 'action_or_ack',
        text: {
          vi: 'Có hàng trong giỏ rồi! Mua thêm loại khác nếu muốn, xong bấm <b>Chở về tiệm</b> để bày sạp và mở cửa bán nhé!',
          en: 'Stock is in your cart! Grab more varieties if you like, then tap <b>Head to Shop</b> to set up and open!',
          id: 'Stok sudah di keranjang! Beli jenis lain bila perlu, lalu ketuk <b>Pulang ke Toko</b> untuk mulai berjualan!',
        },
      },
    ],
  },
  {
    id: 'shop_day1',
    phase: 'shop',
    priority: 20,
    minLevel: 1,
    maxDay: 1,
    title: {
      vi: 'Hướng dẫn mở tiệm ngày đầu',
      en: 'First Day Shop Guide',
      id: 'Panduan Buka Toko Hari Pertama',
    },
    steps: [
      {
        id: 'sh_money',
        selector: '.hud-money',
        mode: 'info',
        text: {
          vi: 'Về tới tiệm rồi! Đây là <b>tiền mặt</b> hiện có — chạm vô ô này bất cứ lúc nào để xem nhanh thu chi hôm nay.',
          en: 'Welcome to your shop! This is your <b>cash</b> — tap it anytime to view today’s income and expenses.',
          id: 'Sampai di toko! Ini <b>uang kas</b> kamu — ketuk kapan saja untuk cek pemasukan & pengeluaran hari ini.',
        },
      },
      {
        id: 'sh_arrange',
        selector: '.arrange-crates',
        fallbackSelector: '.crate-btn',
        mode: 'interact',
        optionalIfMissing: true,
        text: {
          vi: 'Chạm vào các <b>sọt trái cây</b> ở đây để bày hết hàng lên kệ trước khi mở cửa đón khách nha!',
          en: 'Tap the <b>fruit crates</b> here to stock your display shelves before opening for customers!',
          id: 'Ketuk semua <b>keranjang buah</b> di sini untuk menata dagangan ke rak sebelum buka toko!',
        },
      },
      {
        id: 'sh_open_pricing',
        selector: '[data-panel="chebien"]',
        mode: 'interact',
        text: {
          vi: 'Bấm <b>CHẾ BIẾN</b> để mở bảng giá — tại đây bạn có thể <b>tăng giá</b> kiếm lời hoặc <b>giảm giá</b> hút khách và xả hàng sắp héo!',
          en: 'Tap <b>PREP / MENU</b> to open your price board — <b>raise prices</b> for profit or <b>discount</b> to draw crowds & clear aging fruit!',
          id: 'Ketuk <b>OLAH / MENU</b> untuk buka papan harga — <b>naikkan harga</b> agar untung atau <b>diskon</b> supaya ramai & stok cepat habis!',
        },
      },
      {
        id: 'sh_adjust_price',
        selector: '.price-board .pb-row:not(.off)',
        fallbackSelector: '.price-board',
        mode: 'info',
        allowedDialogs: ['.panel-sheet', '.sheet'],
        closeSheetOnNext: true,
        text: {
          vi: 'Bấm <b>− / +</b> để giảm giá hoặc tăng giá từng món. So với <b>Giá chợ</b>: rẻ hơn khách tới đông, đắt quá khách sẽ ít mua hơn.',
          en: 'Use <b>− / +</b> to discount or raise prices. Compare with <b>Market Price</b>: lower draws more buyers, too high slows sales.',
          id: 'Tekan <b>− / +</b> untuk diskon atau naikkan harga. Bandingkan dengan <b>Harga Pasar</b>: lebih murah makin ramai, terlalu mahal jadi sepi.',
        },
      },
      {
        id: 'sh_open_door',
        selector: '.open-sign',
        mode: 'action_or_ack',
        optionalIfMissing: true,
        text: {
          vi: 'Mọi thứ sẵn sàng rồi! Bấm <b>MỞ CỬA BÁN HÀNG</b> — khi khách ghé, chạm vô khách để cân ký và thối tiền kiếm lời nhé!',
          en: 'All set! Tap <b>OPEN SHOP</b> — when customers arrive, tap them to weigh fruit and give change!',
          id: 'Semua siap! Ketuk <b>BUKA TOKO</b> — saat pembeli datang, ketuk mereka untuk menimbang dan beri kembalian!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv2',
    phase: 'shop',
    priority: 30,
    minLevel: 2,
    title: {
      vi: 'Mở khóa Cấp 2: Đồ cắt & Món lắc',
      en: 'Lv.2 Unlock: Fresh-Cut & Shaken Fruit',
      id: 'Buka Lv.2: Buah Potong & Kocok',
    },
    steps: [
      {
        id: 'lv2_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'info',
        text: {
          vi: 'Chúc mừng lên <b>Cấp 2</b>! Vào <b>TIỆM → Thiết bị</b> để mua Dao, Thớt, Bộ phin cà phê và Dao rựa chặt dừa mở thêm nhiều món lãi cao nha!',
          en: 'Congrats on <b>Lv.2</b>! Open <b>SHOP → Tools</b> to buy a Knife, Cutting Board, Coffee Filter & Cleaver for higher-margin recipes!',
          id: 'Selamat naik <b>Lv.2</b>! Buka <b>TOKO → Alat</b> untuk beli Pisau, Talenan, Filter Kopi & Golok Kelapa agar menu makin laris!',
        },
      },
      {
        id: 'lv2_chebien',
        selector: '[data-panel="chebien"]',
        mode: 'action_or_ack',
        text: {
          vi: 'Mua xong đồ nghề nhớ vô <b>CHẾ BIẾN</b> để kiểm tra công thức mới và chỉnh giá bán món cắt, xoài/cóc lắc cho vừa ý nhé!',
          en: 'After buying tools, check <b>PREP / MENU</b> to review new fresh-cut & shaken recipes and tune their prices!',
          id: 'Setelah beli alat, buka <b>OLAH / MENU</b> untuk cek resep potong & kocok baru serta atur harganya!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv3_staff',
    phase: 'shop',
    priority: 35,
    minLevel: 3,
    title: {
      vi: 'Mở khóa Cấp 3: Nhân viên & Sinh tố',
      en: 'Lv.3 Unlock: Staff & Smoothies',
      id: 'Buka Lv.3: Karyawan & Jus',
    },
    steps: [
      {
        id: 'lv3_staff',
        selector: '[data-panel="nhanvien"]',
        mode: 'action_or_ack',
        text: {
          vi: 'Lên <b>Cấp 3</b> rồi! Vào <b>NHÂN VIÊN</b> để thuê tối đa 2 phụ tiệm và phân quầy (cân trái, cắt/lắc, sinh tố, thu ngân) giúp phục vụ cực nhanh!',
          en: 'You reached <b>Lv.3</b>! Open <b>STAFF</b> to hire up to 2 helpers and assign stations (fruit, cut/shake, smoothies, cashier)!',
          id: 'Kamu mencapai <b>Lv.3</b>! Buka <b>KARYAWAN</b> untuk rekrut hingga 2 pegawai & atur pos kerja (buah, potong, jus, kasir)!',
        },
      },
    ],
  },
  {
    id: 'unlock_lotto',
    phase: 'shop',
    priority: 38,
    minLevel: 3,
    minDay: 5,
    title: {
      vi: 'Mở khóa Đại lý Vé số',
      en: 'Lottery Agency Unlocked',
      id: 'Agen Lotere Terbuka',
    },
    steps: [
      {
        id: 'lotto_more',
        selector: '#hl-more',
        mode: 'interact',
        text: {
          vi: 'Đã mở khóa <b>Đại lý Vé số Kiến thiết</b>! Bấm nút <b>•••</b> để mở bảng Tiện ích xem thử nha.',
          en: 'The <b>Lottery Agency</b> is now unlocked! Tap <b>•••</b> to open your Utilities menu.',
          id: '<b>Agen Lotere</b> sudah terbuka! Ketuk <b>•••</b> untuk membuka menu Utilitas.',
        },
      },
      {
        id: 'lotto_tile',
        selector: '[data-tut="tile-lotto"]',
        mode: 'action_or_ack',
        allowedDialogs: ['#hl-pop'],
        text: {
          vi: 'Chọn <b>Vé số</b> để thử vận may mỗi ngày — trúng giải là rinh ngay khoản thưởng cực đã cho tiệm!',
          en: 'Tap <b>Lottery</b> to try your luck daily — a winning ticket brings a huge bonus for your shop!',
          id: 'Pilih <b>Lotere</b> untuk uji keberuntungan harian — tiket menang memberi hadiah besar untuk tokomu!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv4_app',
    phase: 'shop',
    priority: 40,
    minLevel: 4,
    title: {
      vi: 'Mở khóa Cấp 4: App LẹLẹ & Chùa Tâm An',
      en: 'Lv.4 Unlock: Delivery App & Temple',
      id: 'Buka Lv.4: Aplikasi Antar & Kuil',
    },
    steps: [
      {
        id: 'lv4_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'info',
        text: {
          vi: 'Chào mừng <b>Cấp 4</b>! Bạn đã mở <b>App giao hàng LẹLẹ</b>, máy ép miệng ly và trà trái cây. Vào <b>TIỆM</b> để đăng ký lên app nhận đơn online nha!',
          en: 'Welcome to <b>Lv.4</b>! You unlocked the <b>LeLe Delivery App</b>, cup sealer & fruit teas. Open <b>SHOP</b> to join the app!',
          id: 'Selamat datang di <b>Lv.4</b>! Kamu membuka <b>Aplikasi LeLe</b>, sealer gelas & teh buah. Buka <b>TOKO</b> untuk daftar aplikasi!',
        },
      },
      {
        id: 'lv4_more',
        selector: '#hl-more',
        mode: 'interact',
        text: {
          vi: 'Cấp 4 còn mở thêm <b>Chùa Tâm An</b> trong menu Tiện ích! Bấm nút <b>•••</b> để mở xem nè.',
          en: 'Lv.4 also unlocks <b>Tam An Temple</b> inside Utilities! Tap <b>•••</b> to check it out.',
          id: 'Lv.4 juga membuka <b>Kuil Tam An</b> di menu Utilitas! Ketuk <b>•••</b> untuk melihatnya.',
        },
      },
      {
        id: 'lv4_temple',
        selector: '[data-tut="tile-temple"]',
        mode: 'action_or_ack',
        allowedDialogs: ['#hl-pop'],
        text: {
          vi: 'Vào <b>Đi chùa Tâm An</b> để xin quẻ mỗi ngày, nhận buff may mắn tăng khách và doanh thu cho tiệm nhé!',
          en: 'Visit <b>Tam An Temple</b> daily to draw fortune slips for lucky shop buffs and extra customers!',
          id: 'Kunjungi <b>Kuil Tam An</b> tiap hari untuk ambil ramalan & dapat buff keberuntungan toko!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv5_zalo_bank',
    phase: 'shop',
    priority: 45,
    minLevel: 5,
    title: {
      vi: 'Mở khóa Cấp 5: Zalo Tiệm & Ngân hàng',
      en: 'Lv.5 Unlock: Shop Zalo & Bank',
      id: 'Buka Lv.5: Zalo Toko & Bank',
    },
    steps: [
      {
        id: 'lv5_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'action_or_ack',
        text: {
          vi: 'Đạt <b>Cấp 5</b>! Vào <b>TIỆM</b> để sắm xe giao hàng mở <b>Zalo tiệm</b> (tự giao khỏi chia phí app) và dùng <b>Ngân hàng Sen Vàng</b> gửi tiết kiệm hoặc vay vốn!',
          en: 'You hit <b>Lv.5</b>! Open <b>SHOP</b> for the delivery bike (<b>Shop Zalo</b> with 0% app fee) and <b>Sen Vang Bank</b> savings & loans!',
          id: 'Mencapai <b>Lv.5</b>! Buka <b>TOKO</b> untuk beli motor antar (<b>Zalo Toko</b> bebas biaya app) dan akses <b>Bank Sen Vang</b>!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv6_branch',
    phase: 'shop',
    priority: 50,
    minLevel: 6,
    title: {
      vi: 'Mở khóa Cấp 6: Chi nhánh 2',
      en: 'Lv.6 Unlock: Branch #2',
      id: 'Buka Lv.6: Cabang ke-2',
    },
    steps: [
      {
        id: 'lv6_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'action_or_ack',
        text: {
          vi: 'Tuyệt vời, <b>Cấp 6</b> rồi! Vào <b>TIỆM</b> để mở <b>Chi nhánh 2</b>, bổ nhiệm Quản lý ca (nhân viên ❤️5) trông quán và chia hàng 2 tiệm ngay ở chợ!',
          en: 'Awesome, <b>Lv.6</b>! Open <b>SHOP</b> to launch <b>Branch #2</b>, assign a Shift Manager (❤️5 staff), and split market orders between both shops!',
          id: 'Keren, <b>Lv.6</b>! Buka <b>TOKO</b> untuk mendirikan <b>Cabang ke-2</b>, tunjuk Manajer Shift (❤️5), dan bagi stok di pasar!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv7_vua_pets',
    phase: 'shop',
    priority: 55,
    minLevel: 7,
    title: {
      vi: 'Mở khóa Cấp 7: Vựa đêm & Thú cưng',
      en: 'Lv.7 Unlock: Night Wholesale & Pets',
      id: 'Buka Lv.7: Grosir Malam & Hewan Peliharaan',
    },
    steps: [
      {
        id: 'lv7_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'action_or_ack',
        text: {
          vi: 'Chúc mừng <b>Cấp 7</b>! Bạn mở khóa <b>Vựa đêm đầu mối</b> (mua xe hàng bán sỉ ban đêm) và tab <b>Thú cưng</b> trong <b>TIỆM</b> để nuôi Mèo chiêu tài tăng tiền bo!',
          en: 'Congrats on <b>Lv.7</b>! Unlock the <b>Night Wholesale Stall</b> and the new <b>Pets</b> tab in <b>SHOP</b> to adopt lucky cats that boost tips!',
          id: 'Selamat <b>Lv.7</b>! Buka <b>Grosir Malam</b> dan tab <b>Hewan</b> baru di <b>TOKO</b> untuk pelihara kucing hoki penambah tip!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv8_xuong',
    phase: 'shop',
    priority: 60,
    minLevel: 8,
    title: {
      vi: 'Mở khóa Cấp 8: Xưởng chế biến',
      en: 'Lv.8 Unlock: Processing Factory',
      id: 'Buka Lv.8: Pabrik Pengolahan',
    },
    steps: [
      {
        id: 'lv8_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'action_or_ack',
        text: {
          vi: 'Chào mừng <b>Cấp 8</b>! Vào <b>TIỆM</b> để mở <b>Xưởng chế biến</b> — sấy trái cây, sên mứt, tạo thương hiệu riêng và ký hợp đồng giao siêu thị!',
          en: 'Welcome to <b>Lv.8</b>! Open <b>SHOP</b> to launch your <b>Processing Factory</b> — dry fruit, make jams, design your brand & supply supermarkets!',
          id: 'Selamat datang di <b>Lv.8</b>! Buka <b>TOKO</b> untuk membuka <b>Pabrik Pengolahan</b> — olah buah kering, selai, merek sendiri & kontrak supermarket!',
        },
      },
    ],
  },
];

export function getGameplayTutorialById(id: GameplayTutorialId | null | undefined): GameplayTutorialSpec | null {
  if (!id) return null;
  return GAMEPLAY_TUTORIALS.find((t) => t.id === id) || null;
}

/**
 * Seeds already-passed tutorials on first initialization of an existing save
 * so returning/veteran players are never spammed by old onboarding or past level unlocks.
 * Brand new Day 1 Level 1 players get an empty seed (full onboarding + all future unlocks).
 */
export function computeBaselineDoneTutorials(input: {
  day: number;
  level: number;
}): Record<string, boolean> {
  const day = Math.max(1, Math.floor(Number(input.day) || 1));
  const level = Math.max(1, Math.floor(Number(input.level) || 1));
  const seeded: Record<string, boolean> = {};

  if (day <= 1 && level <= 1) {
    return seeded;
  }

  for (const tut of GAMEPLAY_TUTORIALS) {
    if (tut.maxDay !== undefined && day > tut.maxDay) {
      seeded[tut.id] = true;
      continue;
    }
    if (tut.id.startsWith('unlock_')) {
      const meetsLv = level >= tut.minLevel;
      const meetsDay = tut.minDay === undefined || day >= tut.minDay;
      if (meetsLv && meetsDay) {
        seeded[tut.id] = true;
      }
    }
  }

  return seeded;
}

/**
 * Picks the single highest-priority eligible gameplay tutorial for the current game state.
 * Returns null if none is eligible or if another tutorial (e.g. Guild tutorial) is active.
 */
export function pickNextGameplayTutorial(ctx: GameplayTutorialContext): GameplayTutorialSpec | null {
  if (!ctx.inGame) return null;
  if (ctx.guildTutorialActive) return null;

  const phase = String(ctx.phase || '');
  const day = Math.max(1, Math.floor(Number(ctx.day) || 1));
  const level = Math.max(1, Math.floor(Number(ctx.level) || 1));

  const sorted = [...GAMEPLAY_TUTORIALS].sort((a, b) => a.priority - b.priority);
  for (const tut of sorted) {
    if (ctx.doneMap[tut.id]) continue;
    if (tut.phase !== phase) continue;
    if (level < tut.minLevel) continue;
    if (tut.minDay !== undefined && day < tut.minDay) continue;
    if (tut.maxDay !== undefined && day > tut.maxDay) continue;
    // Day 1 Shop onboarding starts before opening the doors (or while still Day 1)
    if (tut.id === 'shop_day1' && ctx.shopOpened) continue;
    return tut;
  }

  return null;
}

/**
 * Determines whether Guild Tutorial should yield to higher-priority Gameplay Tutorials
 * (active gameplay tutorial, or pending Day 1 Shop onboarding, or recent cooldown).
 */
export function shouldYieldGuildTutorialToGameplay(input: {
  gameplayTutorialActive: boolean;
  phase: string;
  day: number;
  shopOpened: boolean;
  shopDay1Done: boolean;
  msSinceLastGameplayTutDone: number;
}): boolean {
  if (input.gameplayTutorialActive) return true;
  if (
    input.phase === 'shop' &&
    input.day <= 1 &&
    !input.shopOpened &&
    !input.shopDay1Done
  ) {
    return true;
  }
  if (
    Number.isFinite(input.msSinceLastGameplayTutDone) &&
    input.msSinceLastGameplayTutDone >= 0 &&
    input.msSinceLastGameplayTutDone < GAMEPLAY_TUTORIAL_COOLDOWN_MS
  ) {
    return true;
  }
  return false;
}
