// ============================================================================
// GAMEPLAY TUTORIALS — PURE LOGIC, PRIORITY QUEUE & 3-LANGUAGE COPY (vi/en/id)
// - Coordinates Day 1 onboarding (Market + Shop), Level/Feature Unlock guides,
//   Account/Save/Giftcode/Feedback guide, Tools/Decor/Upgrade-Reqs guide,
//   Level-Up Ready nudge, and conditional Investment feature guides
// - Anti-spam pacing (max 1 soft guide per in-game day + quiet-shop guard)
// - Prevents veteran save spam via baseline seeding
// - Coordinates with Guild Tutorial so two tutorials never overlap
// ============================================================================

export type GameplayTutLang = 'vi' | 'en' | 'id';

export type GameplayTutorialId =
  | 'market_day1'
  | 'shop_day1'
  | 'guide_shop_tools_decor_reqs'
  | 'guide_save_giftcode_feedback'
  | 'guide_level_up_ready'
  | 'unlock_lv2'
  | 'unlock_lv3_staff'
  | 'unlock_lotto'
  | 'unlock_lv4_app'
  | 'guide_invest_intro'
  | 'unlock_lv5_zalo_bank'
  | 'guide_invest_bank'
  | 'guide_invest_premises'
  | 'guide_invest_orchards'
  | 'guide_invest_care'
  | 'unlock_lv6_branch'
  | 'unlock_lv7_vua_pets'
  | 'unlock_lv8_xuong'
  | 'guide_lot_intro'
  | 'guide_lot_build_ready'
  | 'guide_house_tan_gia'
  | 'guide_house_enter';

export type GameplayStepMode = 'info' | 'interact' | 'action_or_ack';

export type GameplayTutorialCategory = 'onboarding' | 'level_ready' | 'unlock' | 'guide';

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
  /** True if step expects .tiem-sheet to be open */
  requiresTiemSheet?: boolean;
  /** If this tab inside .tiem-tabs is already .active, step auto-advances immediately */
  autoAdvanceIfTabActive?: string;
  /** If .tiem-sheet opens while on this step, auto-advance immediately */
  autoAdvanceOnTiemOpen?: boolean;
  /** True if step should auto-skip when target is absent before activation */
  optionalIfMissing?: boolean;
  /** True if clicking "Next" should close an open .panel-sheet before advancing */
  closeSheetOnNext?: boolean;
  /** True if step expects #lot-panel to be open */
  requiresLotPanel?: boolean;
  /** Optional canvas virtual target ('lot' | 'ribbon' | 'house') when highlighting street canvas areas */
  virtualTarget?: 'lot' | 'ribbon' | 'house';
  /** Copy in Vietnamese, English, and Indonesian (supports <b> tags) */
  text: LocalizedText3;
}

export interface InvestEligibilityFlags {
  tax?: boolean;
  bank?: boolean;
  premises?: boolean;
  orchards?: boolean;
  mom?: boolean;
  care?: boolean;
  units?: boolean;
}

export interface GameplayTutorialSpec {
  id: GameplayTutorialId;
  category: GameplayTutorialCategory;
  phase: 'market' | 'shop';
  priority: number;
  minLevel: number;
  maxDay?: number;
  minDay?: number;
  /** If true, do not start while the shop is open with waiting customers */
  avoidBusyRush?: boolean;
  /** Optional dynamic condition beyond level/day */
  requiresCondition?:
    | 'not_ready_to_upgrade'
    | 'ready_to_upgrade'
    | 'invest_intro'
    | 'invest_bank'
    | 'invest_premises'
    | 'invest_orchards'
    | 'invest_care'
    | 'lot_intro'
    | 'lot_build_ready'
    | 'lot_tan_gia'
    | 'lot_enter_house';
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
  /** Number of customers currently waiting/being served in the shop */
  activeCustomerCount?: number;
  /** Whether the shop currently has a next level defined */
  hasNextLevel?: boolean;
  /** Whether the shop currently meets ALL requirements to level up */
  canUpgradeNow?: boolean;
  /** Whether the Đầu tư (Invest) tab is currently visible in TIỆM */
  investTabVisible?: boolean;
  /** Individual Investment sub-feature unlock flags */
  investReady?: InvestEligibilityFlags;
  /** Last in-game day a soft guide ('guide' category) was completed/shown */
  lastSoftGuideDay?: number;
  /** Land/House runtime progression flags */
  lotOwned?: boolean;
  lotBuilt?: boolean;
  canBuildLandNow?: boolean;
  housePartyActive?: boolean;
  hasDecorItems?: boolean;
  houseFrameOpen?: boolean;
}

export const GAMEPLAY_TUTORIAL_COOLDOWN_MS = 2400;
export const SOFT_TUTORIAL_COOLDOWN_MS = 12000;
export const LOT_POST_PARTY_COOLDOWN_MS = 4500;

export const GAMEPLAY_TUTORIALS: readonly GameplayTutorialSpec[] = [
  {
    id: 'market_day1',
    category: 'onboarding',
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
    category: 'onboarding',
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
  // Urgent notification whenever the shop first meets ALL requirements to level up
  {
    id: 'guide_level_up_ready',
    category: 'level_ready',
    phase: 'shop',
    priority: 24,
    minLevel: 1,
    avoidBusyRush: true,
    requiresCondition: 'ready_to_upgrade',
    title: {
      vi: 'Đủ điều kiện nâng cấp tiệm!',
      en: 'Ready to Upgrade Your Shop!',
      id: 'Siap Upgrade Toko!',
    },
    steps: [
      {
        id: 'lur_open_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'interact',
        autoAdvanceOnTiemOpen: true,
        text: {
          vi: 'Chúc mừng! Tiệm của bạn đã <b>đủ điều kiện lên cấp</b> rồi. Bấm vào mục <b>TIỆM</b> để tiến hành nâng cấp nha!',
          en: 'Congrats! Your shop meets <b>all upgrade requirements</b>. Tap <b>SHOP</b> to level up now!',
          id: 'Selamat! Tokomu sudah <b>memenuhi syarat naik level</b>. Ketuk <b>TOKO</b> untuk upgrade sekarang!',
        },
      },
      {
        id: 'lur_tab_upgrade',
        selector: '.tiem-tabs [data-tab="upgrade"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'upgrade',
        optionalIfMissing: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chọn tab <b>Nâng cấp</b> để xem quyền lợi mở khóa và xác nhận lên cấp tiệm nhé.',
          en: 'Select the <b>Upgrade</b> tab to review new perks and confirm your shop upgrade.',
          id: 'Pilih tab <b>Upgrade</b> untuk cek fitur baru dan konfirmasi naik level tokomu.',
        },
      },
      {
        id: 'lur_cta',
        selector: '.tut-upgrade-cta',
        fallbackSelector: '.lv-card',
        mode: 'action_or_ack',
        requiresTiemSheet: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Tất cả điều kiện đã đạt đủ! Bấm nút <b>Nâng cấp</b> ngay đây để mở rộng mặt bằng, mở thêm món ngon và tính năng mới nhé!',
          en: 'All requirements are met! Tap the <b>Upgrade</b> button right here to expand your shop and unlock new menus & features!',
          id: 'Semua syarat terpenuhi! Ketuk tombol <b>Upgrade</b> di sini untuk memperluas toko dan membuka menu serta fitur baru!',
        },
      },
    ],
  },
  // Guided tour of Tools, Decor & Upgrade Requirements when NOT yet eligible to level up
  {
    id: 'guide_shop_tools_decor_reqs',
    category: 'guide',
    phase: 'shop',
    priority: 26,
    minLevel: 1,
    minDay: 2,
    avoidBusyRush: true,
    requiresCondition: 'not_ready_to_upgrade',
    title: {
      vi: 'Thiết bị, Trang trí & Điều kiện Nâng cấp',
      en: 'Tools, Decor & Upgrade Conditions',
      id: 'Alat, Dekorasi & Syarat Upgrade',
    },
    steps: [
      {
        id: 'stdr_open_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'interact',
        autoAdvanceOnTiemOpen: true,
        text: {
          vi: 'Muốn tiệm đông khách hơn và sớm lên cấp? Bấm vào <b>TIỆM</b> để xem điều kiện nâng cấp cũng như chỗ mua <b>Thiết bị</b> và <b>Trang trí</b> nha!',
          en: 'Want more customers and faster upgrades? Tap <b>SHOP</b> to check upgrade requirements and browse <b>Tools</b> & <b>Decor</b>!',
          id: 'Ingin toko makin ramai dan cepat naik level? Ketuk <b>TOKO</b> untuk cek syarat upgrade serta beli <b>Alat</b> & <b>Dekorasi</b>!',
        },
      },
      {
        id: 'stdr_tab_upgrade',
        selector: '.tiem-tabs [data-tab="upgrade"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'upgrade',
        optionalIfMissing: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Mở tab <b>Nâng cấp</b> để theo dõi mình còn thiếu điều kiện nào cho cấp tiếp theo nhé.',
          en: 'Open the <b>Upgrade</b> tab to track which requirements are left for your next level.',
          id: 'Buka tab <b>Upgrade</b> untuk memantau syarat apa saja yang masih kurang.',
        },
      },
      {
        id: 'stdr_reqs',
        selector: '.lv-card .req-list',
        fallbackSelector: '.lv-card',
        mode: 'info',
        requiresTiemSheet: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chưa đủ điều kiện lên cấp thì xem ngay bảng <b>Điều kiện</b> ở đây (tiền, số ngày, khách đã bán, uy tín...). Khi nào đủ hết, game sẽ hiện hướng dẫn nhắc bạn vào nâng cấp!',
          en: 'Not eligible to level up yet? Check the <b>Requirements</b> list here (cash, days, customers, reputation…). Once all are met, the game will guide you back to upgrade!',
          id: 'Belum memenuhi syarat? Cek daftar <b>Syarat</b> di sini (uang, hari, pelanggan, reputasi…). Saat semua terpenuhi, game akan memandumu upgrade!',
        },
      },
      {
        id: 'stdr_tab_tools',
        selector: '.tiem-tabs [data-tab="tools"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'tools',
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Bấm qua tab <b>Thiết bị</b> để xem các đồ nghề pha chế, tủ mát, máy phát điện giúp mở thêm món lãi cao hơn nhé.',
          en: 'Switch to the <b>Tools</b> tab to buy prep gear, fridges, and generators that unlock higher-profit items.',
          id: 'Pindah ke tab <b>Alat</b> untuk membeli peralatan olahan, kulkas, dan genset agar menu makin menguntungkan.',
        },
      },
      {
        id: 'stdr_tools_info',
        selector: '.panel-sheet .panel-list .eq-row',
        fallbackSelector: '.panel-sheet .panel-list',
        mode: 'info',
        requiresTiemSheet: true,
        optionalIfMissing: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Món nào đủ cấp và đủ tiền là mua được ngay. Món còn khóa sẽ ghi rõ <b>cấp tiệm cần đạt</b> để bạn dễ lên kế hoạch!',
          en: 'Items you meet the level and budget for can be bought right away; locked items clearly show the <b>required shop level</b>.',
          id: 'Alat yang level dan uangnya cukup bisa langsung dibeli; yang terkunci menampilkan <b>level toko yang dibutuhkan</b>.',
        },
      },
      {
        id: 'stdr_tab_decor',
        selector: '.tiem-tabs [data-tab="decor"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'decor',
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Bấm tiếp tab <b>Trang trí</b> — sắm cây xanh, đèn và bảng hiệu đẹp giúp khách chờ lâu hơn và ghé tiệm đông hơn nha!',
          en: 'Now tap the <b>Decor</b> tab — plants, lights, and signage boost customer patience and bring more visitors!',
          id: 'Sekarang ketuk tab <b>Dekorasi</b> — tanaman, lampu, dan papan nama membuat pembeli lebih sabar dan toko makin ramai!',
        },
      },
      {
        id: 'stdr_decor_info',
        selector: '.panel-sheet .panel-list .eq-row',
        fallbackSelector: '.panel-sheet .panel-list',
        mode: 'action_or_ack',
        requiresTiemSheet: true,
        closeSheetOnNext: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Mỗi món trang trí đều hiển thị rõ giá và cấp mở khóa. Bạn có thể sắm dần khi dư vốn để tiệm ngày càng khang trang nhé!',
          en: 'Each decor piece lists its cost and unlock level. Pick them up whenever you have spare cash to spruce up your shop!',
          id: 'Setiap dekorasi menampilkan harga dan level bukanya. Beli bertahap saat ada modal lebih agar tokomu makin keren!',
        },
      },
    ],
  },
  // Guided tour of Cloud Save, Giftcode & Report Bug / Feedback inside TIỆM → Cài đặt
  {
    id: 'guide_save_giftcode_feedback',
    category: 'guide',
    phase: 'shop',
    priority: 28,
    minLevel: 1,
    minDay: 3,
    avoidBusyRush: true,
    title: {
      vi: 'Lưu dữ liệu, Giftcode & Báo lỗi / Góp ý',
      en: 'Cloud Save, Giftcode & Feedback',
      id: 'Simpan Data, Giftcode & Masukan',
    },
    steps: [
      {
        id: 'sgf_open_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'interact',
        autoAdvanceOnTiemOpen: true,
        text: {
          vi: 'Mẹo giữ an toàn cho tiệm của bạn! Bấm vào <b>TIỆM</b> để xem nơi <b>Lưu dữ liệu</b>, nhập <b>Giftcode</b> và gửi <b>Báo lỗi / Góp ý</b> nha.',
          en: 'Quick tip to keep your shop safe! Tap <b>SHOP</b> to find <b>Cloud Save</b>, <b>Giftcodes</b>, and <b>Bug Report / Feedback</b>.',
          id: 'Tips penting menjaga tokomu! Ketuk <b>TOKO</b> untuk membuka <b>Simpan Data</b>, <b>Giftcode</b>, dan <b>Lapor Bug / Saran</b>.',
        },
      },
      {
        id: 'sgf_tab_settings',
        selector: '.tiem-tabs [data-tab="settings"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'settings',
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Bấm chọn tab <b>Cài đặt</b> ở thanh mục trên cùng nhé.',
          en: 'Tap the <b>Settings</b> tab on the top bar.',
          id: 'Ketuk tab <b>Pengaturan</b> di bilah atas.',
        },
      },
      {
        id: 'sgf_cloud',
        selector: '.tut-cloud-card',
        fallbackSelector: '.xfer-card',
        mode: 'info',
        requiresTiemSheet: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Đây là mục <b>Đám mây · Lưu dữ liệu</b>. Thỉnh thoảng bấm <b>Lưu dữ liệu</b> để đồng bộ tiệm lên tài khoản — đổi máy hay xóa bộ nhớ vẫn giữ nguyên dữ liệu!',
          en: 'Here is <b>Cloud Save</b>. Tap <b>Save Data</b> periodically so your progress stays safe across devices and browser resets!',
          id: 'Ini bagian <b>Simpan Cloud</b>. Ketuk <b>Simpan Data</b> secara berkala agar progres tokomu aman saat ganti perangkat!',
        },
      },
      {
        id: 'sgf_giftcode',
        selector: '.tut-giftcode-card',
        fallbackSelector: '.set-panel .set-card',
        mode: 'info',
        requiresTiemSheet: true,
        optionalIfMissing: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Có mã quà tặng từ sự kiện? Bấm <b>Nhập mã</b> tại mục <b>Giftcode</b> ngay đây để nhận quà khởi nghiệp, Vé Fruit hoặc danh hiệu đặc biệt nha!',
          en: 'Got an event promo code? Tap <b>Redeem</b> in the <b>Giftcode</b> card here to claim starter gifts, Fruit Tickets, or special titles!',
          id: 'Punya kode hadiah event? Ketuk <b>Tukar</b> di kartu <b>Giftcode</b> ini untuk klaim hadiah, Tiket Fruit, atau gelar spesial!',
        },
      },
      {
        id: 'sgf_feedback',
        selector: '.tut-feedback-btn',
        fallbackSelector: '.set-panel',
        mode: 'action_or_ack',
        requiresTiemSheet: true,
        closeSheetOnNext: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Gặp lỗi hiển thị hoặc có ý tưởng mới cho game? Bấm <b>Báo lỗi / Góp ý</b> (đính kèm được cả ảnh chụp màn hình) để gửi thẳng cho đội ngũ phát triển nhé!',
          en: 'Spotted a bug or have a great idea? Tap <b>Report Bug / Feedback</b> (screenshots supported) to message the developers directly!',
          id: 'Menemukan bug atau punya ide seru? Ketuk <b>Lapor Bug / Saran</b> (bisa lampirkan screenshot) untuk menghubungi tim pengembang!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv2',
    category: 'unlock',
    phase: 'shop',
    priority: 30,
    minLevel: 2,
    avoidBusyRush: true,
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
    category: 'unlock',
    phase: 'shop',
    priority: 35,
    minLevel: 3,
    avoidBusyRush: true,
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
    category: 'unlock',
    phase: 'shop',
    priority: 38,
    minLevel: 3,
    minDay: 5,
    avoidBusyRush: true,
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
    category: 'unlock',
    phase: 'shop',
    priority: 40,
    minLevel: 4,
    avoidBusyRush: true,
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
  // Investment tab unlocks (paced strictly via max 1 soft guide/day & individual eligibility)
  {
    id: 'guide_invest_intro',
    category: 'guide',
    phase: 'shop',
    priority: 42,
    minLevel: 4,
    avoidBusyRush: true,
    requiresCondition: 'invest_intro',
    title: {
      vi: 'Mở mục Đầu tư & Gia đình',
      en: 'Investments & Family Guide',
      id: 'Panduan Investasi & Keluarga',
    },
    steps: [
      {
        id: 'inv_intro_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'interact',
        autoAdvanceOnTiemOpen: true,
        text: {
          vi: 'Bạn đã mở tab <b>Đầu tư</b> mới trong mục <b>TIỆM</b>! Bấm vào <b>TIỆM</b> để xem cách quản lý thuế, gia đình và mở rộng tài sản nha.',
          en: 'You unlocked the new <b>Invest</b> tab inside <b>SHOP</b>! Tap <b>SHOP</b> to manage taxes, family goals, and long-term assets.',
          id: 'Tab <b>Investasi</b> baru sudah terbuka di <b>TOKO</b>! Ketuk <b>TOKO</b> untuk mengelola pajak, keluarga, dan aset jangka panjang.',
        },
      },
      {
        id: 'inv_intro_tab',
        selector: '.tiem-tabs [data-tab="invest"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'invest',
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chọn tab <b>Đầu tư</b> ở thanh mục trên cùng để mở sổ quản lý tài chính của tiệm nhé.',
          en: 'Tap the <b>Invest</b> tab on the top bar to open your shop finance ledger.',
          id: 'Ketuk tab <b>Investasi</b> di bilah atas untuk membuka buku keuangan tokomu.',
        },
      },
      {
        id: 'inv_intro_tax',
        selector: '[data-section="tax"] .iv-sec-head',
        fallbackSelector: '[data-section="tax"]',
        mode: 'info',
        requiresTiemSheet: true,
        optionalIfMissing: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: '<b>Thuế hộ kinh doanh</b>: theo dõi doanh thu và nộp thuế đúng hạn mỗi kỳ để giữ uy tín và tránh phí phạt trễ hạn nha!',
          en: '<b>Business Tax</b>: track your periodic revenue and pay taxes on time to keep your reputation clean and avoid late fees!',
          id: '<b>Pajak Usaha</b>: pantau omzet tiap periode dan bayar tepat waktu agar reputasi terjaga dan bebas denda!',
        },
      },
      {
        id: 'inv_intro_mom',
        selector: '[data-section="mom"] .iv-sec-head',
        fallbackSelector: '.iv-tab',
        mode: 'action_or_ack',
        requiresTiemSheet: true,
        closeSheetOnNext: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Mục <b>Báo hiếu Má</b> cùng các hạng mục đầu tư khác sẽ mở dần khi tiệm lớn mạnh hơn — chạm vào từng thẻ để mở chi tiết bất cứ lúc nào nhé!',
          en: '<b>Family Goals</b> and more investment options unlock as your shop grows — tap any card here anytime to expand its details!',
          id: '<b>Berbakti ke Ibu</b> dan peluang investasi lainnya terbuka seiring tokomu berkembang — ketuk kartu mana saja untuk melihat detailnya!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv5_zalo_bank',
    category: 'unlock',
    phase: 'shop',
    priority: 45,
    minLevel: 5,
    avoidBusyRush: true,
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
    id: 'guide_invest_bank',
    category: 'guide',
    phase: 'shop',
    priority: 46,
    minLevel: 5,
    avoidBusyRush: true,
    requiresCondition: 'invest_bank',
    title: {
      vi: 'Hướng dẫn Ngân hàng trong Đầu tư',
      en: 'Investment Guide: Bank Services',
      id: 'Panduan Investasi: Layanan Bank',
    },
    steps: [
      {
        id: 'inv_bank_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'interact',
        autoAdvanceOnTiemOpen: true,
        text: {
          vi: '<b>Ngân hàng Sen Vàng</b> trong mục Đầu tư đã mở khóa! Bấm vào <b>TIỆM</b> để xem cách gửi tiết kiệm sinh lời hoặc vay vốn xoay vòng nha.',
          en: '<b>Sen Vang Bank</b> is now open in Investments! Tap <b>SHOP</b> to explore savings interest and business loans.',
          id: '<b>Bank Sen Vang</b> di menu Investasi sudah aktif! Ketuk <b>TOKO</b> untuk cek tabungan berbunga dan pinjaman usaha.',
        },
      },
      {
        id: 'inv_bank_tab',
        selector: '.tiem-tabs [data-tab="invest"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'invest',
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chọn tab <b>Đầu tư</b> để mở khu vực Ngân hàng nhé.',
          en: 'Select the <b>Invest</b> tab to access Bank services.',
          id: 'Pilih tab <b>Investasi</b> untuk membuka layanan Bank.',
        },
      },
      {
        id: 'inv_bank_sec',
        selector: '[data-section="bank"] .iv-sec-head',
        fallbackSelector: '[data-section="bank"]',
        mode: 'action_or_ack',
        requiresTiemSheet: true,
        closeSheetOnNext: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chạm vào <b>Ngân hàng</b> để gửi tiết kiệm nhận lãi đều đặn, vay vốn trả góp và theo dõi <b>điểm tín dụng</b> (điểm càng cao lãi vay càng thấp)!',
          en: 'Tap the <b>Bank</b> card to open savings books, apply for loans, and track your <b>credit score</b> (higher score = lower interest)!',
          id: 'Ketuk kartu <b>Bank</b> untuk membuka tabungan, mengajukan pinjaman, dan memantau <b>skor kredit</b> (makin tinggi, bunga makin ringan)!',
        },
      },
    ],
  },
  {
    id: 'guide_invest_premises',
    category: 'guide',
    phase: 'shop',
    priority: 47,
    minLevel: 4,
    avoidBusyRush: true,
    requiresCondition: 'invest_premises',
    title: {
      vi: 'Hướng dẫn Mua đứt mặt bằng',
      en: 'Investment Guide: Buy Premises',
      id: 'Panduan Investasi: Beli Tempat Usaha',
    },
    steps: [
      {
        id: 'inv_prem_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'interact',
        autoAdvanceOnTiemOpen: true,
        text: {
          vi: 'Tiệm đã đủ điều kiện <b>Mua đứt mặt bằng</b> trong mục Đầu tư! Bấm vào <b>TIỆM</b> để xem cách cắt bỏ tiền thuê mặt bằng mỗi ngày nha.',
          en: 'You can now <b>Buy Your Premises</b> in Investments! Tap <b>SHOP</b> to see how to eliminate daily rent.',
          id: 'Kamu sudah bisa <b>Beli Tempat Usaha</b> di Investasi! Ketuk <b>TOKO</b> untuk melihat cara bebas biaya sewa harian.',
        },
      },
      {
        id: 'inv_prem_tab',
        selector: '.tiem-tabs [data-tab="invest"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'invest',
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chọn tab <b>Đầu tư</b> để xem danh sách mặt bằng có thể mua đứt nhé.',
          en: 'Select the <b>Invest</b> tab to view premises available to buy outright.',
          id: 'Pilih tab <b>Investasi</b> untuk melihat daftar tempat yang bisa dibeli permanen.',
        },
      },
      {
        id: 'inv_prem_sec',
        selector: '[data-section="premises"] .iv-sec-head',
        fallbackSelector: '[data-section="premises"]',
        mode: 'action_or_ack',
        requiresTiemSheet: true,
        closeSheetOnNext: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chạm vào <b>Mua đứt mặt bằng</b> — sở hữu luôn chỗ bán sẽ giúp bạn khỏi đóng tiền thuê hằng ngày, tiết kiệm cực lớn về lâu dài!',
          en: 'Tap <b>Buy the Premises</b> — owning your location removes daily rent permanently and pays for itself over time!',
          id: 'Ketuk <b>Beli Tempat</b> — memiliki lokasi sendiri menghapus biaya sewa harian secara permanen dan sangat hemat jangka panjang!',
        },
      },
    ],
  },
  {
    id: 'guide_invest_orchards',
    category: 'guide',
    phase: 'shop',
    priority: 48,
    minLevel: 4,
    avoidBusyRush: true,
    requiresCondition: 'invest_orchards',
    title: {
      vi: 'Hướng dẫn Góp vốn nhà vườn',
      en: 'Investment Guide: Orchard Shares',
      id: 'Panduan Investasi: Saham Kebun',
    },
    steps: [
      {
        id: 'inv_orch_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'interact',
        autoAdvanceOnTiemOpen: true,
        text: {
          vi: 'Bạn đã đủ điều kiện <b>Góp vốn nhà vườn</b>! Bấm vào <b>TIỆM</b> để xem cách nhập trái cây tận vườn với giá gốc siêu lời nha.',
          en: 'You unlocked <b>Orchard Investing</b>! Tap <b>SHOP</b> to see how to source farm-direct fruit at cost.',
          id: '<b>Investasi Kebun</b> sudah terbuka! Ketuk <b>TOKO</b> untuk melihat cara dapat pasokan buah langsung dari kebun dengan harga modal.',
        },
      },
      {
        id: 'inv_orch_tab',
        selector: '.tiem-tabs [data-tab="invest"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'invest',
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chọn tab <b>Đầu tư</b> để xem các nhà vườn đang mở góp vốn nhé.',
          en: 'Select the <b>Invest</b> tab to browse open orchards.',
          id: 'Pilih tab <b>Investasi</b> untuk melihat kebun yang siap diajak kerja sama.',
        },
      },
      {
        id: 'inv_orch_sec',
        selector: '[data-section="orchards"] .iv-sec-head',
        fallbackSelector: '[data-section="orchards"]',
        mode: 'action_or_ack',
        requiresTiemSheet: true,
        closeSheetOnNext: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chạm vào <b>Góp vốn nhà vườn</b> — góp cổ phần để nhận trái cây đúng mùa với giá tận vườn và chia lợi nhuận cực ổn định!',
          en: 'Tap <b>Orchard Shares</b> — buy shares to receive seasonal farm-direct fruit and steady long-term returns!',
          id: 'Ketuk <b>Modal Kebun</b> — tanam saham untuk menerima buah musiman langsung dari kebun dan keuntungan stabil!',
        },
      },
    ],
  },
  {
    id: 'guide_invest_care',
    category: 'guide',
    phase: 'shop',
    priority: 49,
    minLevel: 4,
    avoidBusyRush: true,
    requiresCondition: 'invest_care',
    title: {
      vi: 'Hướng dẫn Chăm nhân viên lớn',
      en: 'Investment Guide: Staff Welfare',
      id: 'Panduan Investasi: Kesejahteraan Staf',
    },
    steps: [
      {
        id: 'inv_care_tiem',
        selector: '[data-panel="tiem"]',
        mode: 'interact',
        autoAdvanceOnTiemOpen: true,
        text: {
          vi: 'Mục <b>Chăm nhân viên lớn</b> trong Đầu tư đã sẵn sàng! Bấm vào <b>TIỆM</b> để xem các phúc lợi giúp nhân viên gắn bó lâu dài nha.',
          en: '<b>Major Staff Care</b> is ready in Investments! Tap <b>SHOP</b> to explore perks that boost staff loyalty.',
          id: 'Menu <b>Kesejahteraan Staf</b> di Investasi sudah siap! Ketuk <b>TOKO</b> untuk cek fasilitas peningkat loyalitas karyawan.',
        },
      },
      {
        id: 'inv_care_tab',
        selector: '.tiem-tabs [data-tab="invest"]',
        mode: 'interact',
        requiresTiemSheet: true,
        autoAdvanceIfTabActive: 'invest',
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chọn tab <b>Đầu tư</b> rồi cuộn xuống mục chăm sóc nhân viên nhé.',
          en: 'Select the <b>Invest</b> tab and check the staff welfare section.',
          id: 'Pilih tab <b>Investasi</b> lalu lihat bagian kesejahteraan staf.',
        },
      },
      {
        id: 'inv_care_sec',
        selector: '[data-section="care"] .iv-sec-head',
        fallbackSelector: '[data-section="care"]',
        mode: 'action_or_ack',
        requiresTiemSheet: true,
        closeSheetOnNext: true,
        allowedDialogs: ['.panel-sheet', '.sheet'],
        text: {
          vi: 'Chạm vào <b>Chăm nhân viên lớn</b> để tổ chức du lịch, tất niên, thưởng Tết hoặc mua bảo hiểm — giúp nhân viên vui vẻ, tăng tim và làm việc hiệu quả hơn!',
          en: 'Tap <b>Major Staff Care</b> for team trips, year-end bonuses, or insurance — boosting morale, hearts, and shop efficiency!',
          id: 'Ketuk <b>Kesejahteraan Staf</b> untuk liburan tim, bonus tahunan, atau asuransi agar karyawan makin setia dan produktif!',
        },
      },
    ],
  },
  {
    id: 'unlock_lv6_branch',
    category: 'unlock',
    phase: 'shop',
    priority: 50,
    minLevel: 6,
    avoidBusyRush: true,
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
    category: 'unlock',
    phase: 'shop',
    priority: 55,
    minLevel: 7,
    avoidBusyRush: true,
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
    category: 'unlock',
    phase: 'shop',
    priority: 60,
    minLevel: 8,
    avoidBusyRush: true,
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
  // Land & House targeted guides (calmly paced, optional build, post-build Tân gia & Enter House)
  {
    id: 'guide_lot_intro',
    category: 'guide',
    phase: 'shop',
    priority: 31,
    minLevel: 1,
    minDay: 4,
    avoidBusyRush: true,
    requiresCondition: 'lot_intro',
    title: {
      vi: 'Giới thiệu Khu đất cạnh tiệm',
      en: 'Land Lot Beside Your Shop',
      id: 'Lahan Kosong di Samping Toko',
    },
    steps: [
      {
        id: 'lot_intro_plot',
        selector: '.shop-canvas',
        virtualTarget: 'lot',
        mode: 'action_or_ack',
        text: {
          vi: 'Đây là <b>Khu đất trống</b> ngay bên trái tiệm! Khi đạt <b>Cấp tiệm 6</b> và đủ <b>15 triệu</b>, bạn có thể mua đất để xây <b>Nhà riêng</b>, trang trí Tổ Ấm và nhận Xu Fruit mỗi ngày.',
          en: 'This is the <b>empty Land Lot</b> next to your shop! Once you reach <b>Shop Lv.6</b> and <b>15M</b>, you can buy it to build your own <b>House</b>, decorate indoors, and earn daily Fruit Coins!',
          id: 'Ini <b>Lahan Kosong</b> di sebelah tokomu! Saat mencapai <b>Toko Lv.6</b> dan <b>15 juta</b>, kamu bisa membelinya untuk membangun <b>Rumah Pribadi</b> dan mendapat Koin Fruit tiap hari!',
        },
      },
    ],
  },
  {
    id: 'guide_lot_build_ready',
    category: 'unlock',
    phase: 'shop',
    priority: 51,
    minLevel: 6,
    avoidBusyRush: true,
    requiresCondition: 'lot_build_ready',
    title: {
      vi: 'Đủ điều kiện xây Nhà riêng (Không bắt buộc)',
      en: 'House Lot Ready to Build (Optional)',
      id: 'Lahan Siap Dibangun Rumah (Opsional)',
    },
    steps: [
      {
        id: 'lot_build_open',
        selector: '.shop-canvas',
        virtualTarget: 'lot',
        mode: 'interact',
        text: {
          vi: 'Bạn đã đủ điều kiện mua đất & xây <b>Nhà riêng</b> (không bắt buộc)! Chạm vào <b>Khu đất</b> để mở bảng xem thử, hoặc bấm <b>Bỏ qua</b> nếu muốn để sau nhé.',
          en: 'You now qualify to buy the land & build your <b>House</b> (optional)! Tap the <b>Land Lot</b> to check it out, or tap <b>Skip</b> anytime to save it for later.',
          id: 'Kamu sudah memenuhi syarat membeli lahan & membangun <b>Rumah</b> (opsional)! Ketuk <b>Lahan</b> untuk melihatnya, atau ketuk <b>Lewati</b> jika ingin nanti saja.',
        },
      },
      {
        id: 'lot_build_buy',
        selector: '#lot-panel .lp-foot .btn-green',
        fallbackSelector: '#lot-panel .lp-foot',
        mode: 'interact',
        requiresLotPanel: true,
        optionalIfMissing: true,
        allowedDialogs: ['#lot-panel'],
        text: {
          vi: 'Bấm <b>Mua đất · 15 triệu</b> để sở hữu khu đất này (nếu chưa muốn chi tiền lúc này bạn có thể bấm <b>Bỏ qua</b>).',
          en: 'Tap <b>Buy Land · 15M</b> to claim this lot (or tap <b>Skip</b> if you prefer to spend your cash elsewhere first).',
          id: 'Ketuk <b>Beli Lahan · 15 jt</b> untuk memiliki lahan ini (atau ketuk <b>Lewati</b> jika ingin menunda dulu).',
        },
      },
      {
        id: 'lot_build_construct',
        selector: '#lot-panel .lp-foot .btn-yellow',
        fallbackSelector: '#lot-panel .lp-foot',
        mode: 'action_or_ack',
        requiresLotPanel: true,
        allowedDialogs: ['#lot-panel'],
        text: {
          vi: 'Xong đất rồi! Bấm <b>Xây nhà</b> ngay đây để dựng căn nhà đầu tiên của bạn (đã gồm trong giá đất, không tốn thêm tiền)!',
          en: 'Land is yours! Tap <b>Build House</b> right here to raise your starter home (included in the land price at no extra cost)!',
          id: 'Lahan sudah milikmu! Ketuk <b>Bangun Rumah</b> di sini untuk mendirikan rumah pertamamu (sudah termasuk harga lahan)!',
        },
      },
    ],
  },
  {
    id: 'guide_house_tan_gia',
    category: 'unlock',
    phase: 'shop',
    priority: 52,
    minLevel: 1,
    avoidBusyRush: true,
    requiresCondition: 'lot_tan_gia',
    title: {
      vi: 'Tân gia · Cắt băng khánh thành',
      en: 'Housewarming Ribbon-Cutting',
      id: 'Syukuran Rumah Baru',
    },
    steps: [
      {
        id: 'lot_tan_gia_ribbon',
        selector: '.shop-canvas',
        virtualTarget: 'ribbon',
        mode: 'interact',
        text: {
          vi: 'Chúc mừng nhà mới xây xong! Chạm vào <b>dải ruy-băng đỏ trước cửa nhà</b> để bấm lễ <b>Tân gia / Cắt băng khánh thành</b> nha!',
          en: 'Your new house is built! Tap the <b>red ribbon in front of the door</b> to celebrate your <b>Housewarming</b>!',
          id: 'Rumah barumu selesai dibangun! Ketuk <b>pita merah di depan pintu</b> untuk merayakan <b>Syukuran Rumah Baru</b>!',
        },
      },
    ],
  },
  {
    id: 'guide_house_enter',
    category: 'unlock',
    phase: 'shop',
    priority: 53,
    minLevel: 1,
    avoidBusyRush: true,
    requiresCondition: 'lot_enter_house',
    title: {
      vi: 'Hướng dẫn vào nhà trang trí',
      en: 'Enter Your House Guide',
      id: 'Panduan Masuk ke Rumah',
    },
    steps: [
      {
        id: 'lot_enter_open_panel',
        selector: '.shop-canvas',
        virtualTarget: 'house',
        mode: 'interact',
        text: {
          vi: 'Tân gia xong rồi! Chạm vào <b>ngôi nhà</b> để mở bảng nhà và bước vào bên trong tham quan nhé.',
          en: 'Housewarming complete! Tap your <b>house</b> to open the house panel and step inside.',
          id: 'Syukuran selesai! Ketuk <b>rumahmu</b> untuk membuka panel rumah dan masuk ke dalam.',
        },
      },
      {
        id: 'lot_enter_btn',
        selector: '#lot-panel .lp-in',
        fallbackSelector: '#lot-panel .lp-acts',
        mode: 'action_or_ack',
        requiresLotPanel: true,
        allowedDialogs: ['#lot-panel'],
        text: {
          vi: 'Bấm nút <b>Vào nhà</b> ở đây để vào bên trong bày trí nội thất Tổ Ấm (lúc bạn ở trong nhà, tiệm ngoài phố vẫn bán bình thường nha!).',
          en: 'Tap <b>Enter House</b> here to step inside and decorate your home (your fruit shop outside keeps running smoothly while you are inside!).',
          id: 'Ketuk <b>Masuk Rumah</b> di sini untuk mendekorasi bagian dalam rumah (tokomu di luar tetap berjalan normal saat kamu di dalam!).',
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
 * Evaluates a tutorial's dynamic condition against the current shop state.
 */
export function meetsTutorialCondition(
  tut: GameplayTutorialSpec,
  ctx: GameplayTutorialContext,
): boolean {
  if (!tut.requiresCondition) return true;
  const inv = ctx.investReady || {};
  switch (tut.requiresCondition) {
    case 'not_ready_to_upgrade':
      return Boolean(ctx.hasNextLevel) && !ctx.canUpgradeNow;
    case 'ready_to_upgrade':
      return Boolean(ctx.hasNextLevel) && Boolean(ctx.canUpgradeNow);
    case 'invest_intro':
      return Boolean(ctx.investTabVisible) && Boolean(inv.tax || inv.mom || inv.premises || inv.orchards || inv.bank || inv.care);
    case 'invest_bank':
      return Boolean(ctx.investTabVisible) && Boolean(inv.bank);
    case 'invest_premises':
      return Boolean(ctx.investTabVisible) && Boolean(inv.premises);
    case 'invest_orchards':
      return Boolean(ctx.investTabVisible) && Boolean(inv.orchards);
    case 'invest_care':
      return Boolean(ctx.investTabVisible) && Boolean(inv.care);
    case 'lot_intro':
      return !ctx.lotBuilt && !ctx.canBuildLandNow;
    case 'lot_build_ready':
      return !ctx.lotBuilt && Boolean(ctx.canBuildLandNow);
    case 'lot_tan_gia':
      return Boolean(ctx.lotBuilt) && Boolean(ctx.housePartyActive);
    case 'lot_enter_house':
      return Boolean(ctx.lotBuilt) && !ctx.housePartyActive && !ctx.hasDecorItems && !ctx.houseFrameOpen;
    default:
      return true;
  }
}

/**
 * Seeds already-passed tutorials on first initialization of an existing save
 * so returning/veteran players are never spammed by old onboarding or past level unlocks.
 * Brand new Day 1 Level 1 players get an empty seed (full onboarding + all future guides).
 */
export function computeBaselineDoneTutorials(input: {
  day: number;
  level: number;
  lotBuilt?: boolean;
  hasDecorItems?: boolean;
}): Record<string, boolean> {
  const day = Math.max(1, Math.floor(Number(input.day) || 1));
  const level = Math.max(1, Math.floor(Number(input.level) || 1));
  const seeded: Record<string, boolean> = {};

  if (input.lotBuilt) {
    seeded.guide_lot_intro = true;
    seeded.guide_lot_build_ready = true;
    if (input.hasDecorItems) {
      seeded.guide_house_tan_gia = true;
      seeded.guide_house_enter = true;
    }
  }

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

  // High-level veteran saves (Lv.4+) already know basic tool/decor buying & reqs
  if (level >= 4) {
    seeded.guide_shop_tools_decor_reqs = true;
  }

  return seeded;
}

/**
 * Picks the single highest-priority eligible gameplay tutorial for the current game state.
 * Enforces anti-spam rules:
 * - Never overlaps with Guild tutorial
 * - Never fires soft/unlock guides while the shop is open with waiting customers
 * - Caps soft informational guides ('guide' category) to at most 1 per in-game day
 *   so multiple guides never pile up back-to-back
 */
export function pickNextGameplayTutorial(ctx: GameplayTutorialContext): GameplayTutorialSpec | null {
  if (!ctx.inGame) return null;
  if (ctx.guildTutorialActive) return null;

  const phase = String(ctx.phase || '');
  const day = Math.max(1, Math.floor(Number(ctx.day) || 1));
  const level = Math.max(1, Math.floor(Number(ctx.level) || 1));
  const activeCustomers = Math.max(0, Math.floor(Number(ctx.activeCustomerCount) || 0));
  const lastSoftDay = Math.max(0, Math.floor(Number(ctx.lastSoftGuideDay) || 0));
  const softBudgetUsedToday = lastSoftDay >= day;

  const sorted = [...GAMEPLAY_TUTORIALS].sort((a, b) => a.priority - b.priority);
  for (const tut of sorted) {
    if (ctx.doneMap[tut.id]) continue;
    if (tut.phase !== phase) continue;
    if (level < tut.minLevel) continue;
    if (tut.minDay !== undefined && day < tut.minDay) continue;
    if (tut.maxDay !== undefined && day > tut.maxDay) continue;
    // Day 1 Shop onboarding starts before opening the doors (or while still Day 1)
    if (tut.id === 'shop_day1' && ctx.shopOpened) continue;
    // Never interrupt the player mid-rush when customers are waiting at the counter
    if (tut.avoidBusyRush && ctx.shopOpened && activeCustomers > 0) continue;
    // Pace soft guides to at most 1 per in-game day so guides never feel overwhelming
    if (tut.category === 'guide' && softBudgetUsedToday) continue;
    if (!meetsTutorialCondition(tut, ctx)) continue;
    return tut;
  }

  return null;
}

/**
 * Computes responsive spotlight tooltip placement (above/below/inside safe margins)
 * so tooltips never overflow or clip on narrow mobile, short landscape, or desktop screens.
 */
export function computeTooltipLayout(input: {
  rect: { left: number; top: number; width: number; height: number; right: number; bottom: number };
  viewportW: number;
  viewportH: number;
  noteHeight: number;
}): {
  noteW: number;
  noteLeft: number;
  noteTop: number;
  arrowLeftPx: number;
  arrowDir: 'up' | 'down';
  maxHeight: number;
} {
  const vw = Math.max(240, Math.round(input.viewportW || 390));
  const vh = Math.max(240, Math.round(input.viewportH || 844));
  const margin = vw < 360 ? 8 : 12;
  const noteW = Math.min(292, Math.max(204, vw - margin * 2));
  const maxHeight = Math.max(108, Math.min(280, vh - margin * 2));
  const estNoteH = Math.max(92, Math.min(maxHeight, Math.round(input.noteHeight || 108)));

  const spaceAbove = input.rect.top - margin;
  const spaceBelow = vh - input.rect.bottom - margin;
  const gap = 16;

  let placeAbove: boolean;
  if (spaceAbove >= estNoteH + gap) {
    placeAbove = true;
  } else if (spaceBelow >= estNoteH + gap) {
    placeAbove = false;
  } else {
    placeAbove = spaceAbove >= spaceBelow;
  }

  const rawTop = placeAbove
    ? input.rect.top - estNoteH - gap
    : input.rect.bottom + gap;
  const noteTop = Math.max(margin, Math.min(vh - estNoteH - margin, Math.round(rawTop)));

  const targetCx = input.rect.left + input.rect.width / 2;
  const noteLeft = Math.max(margin, Math.min(vw - noteW - margin, Math.round(targetCx - noteW / 2)));
  const arrowLeftPx = Math.max(22, Math.min(noteW - 22, Math.round(targetCx - noteLeft)));

  return {
    noteW,
    noteLeft,
    noteTop,
    arrowLeftPx,
    arrowDir: placeAbove ? 'down' : 'up',
    maxHeight,
  };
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
