import { ttcCloud } from './firebaseCloud';

type XmasLang = 'vi' | 'en' | 'id';
type XmasModalStage =
  | 'envelope'
  | 'envelope-opening'
  | 'letter'
  | 'chest'
  | 'opening'
  | 'opened'
  | 'claimed';

interface SnowFlake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftX: number;
  phase: number;
  freq: number;
  opacity: number;
  layer: 0 | 1 | 2;
  color: string;
  kind: 'dot' | 'crystal';
  spriteIdx: 0 | 1 | 2;
  rot: number;
  rotSpeed: number;
}

// Icon Vé Fruit pixel chính gốc đồng bộ 100% với HUD & Túi Đồ trong game
const FRUIT_TICKET_ICON_URI =
  'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2016%2016%22%20shape-rendering%3D%22crispEdges%22%20aria-hidden%3D%22true%22%3E%3Crect%20x%3D%221%22%20y%3D%223%22%20width%3D%2214%22%20height%3D%2210%22%20fill%3D%22%232b1740%22%2F%3E%3Crect%20x%3D%220%22%20y%3D%224%22%20width%3D%2216%22%20height%3D%223%22%20fill%3D%22%232b1740%22%2F%3E%3Crect%20x%3D%220%22%20y%3D%229%22%20width%3D%2216%22%20height%3D%223%22%20fill%3D%22%232b1740%22%2F%3E%3Crect%20x%3D%221%22%20y%3D%224%22%20width%3D%2214%22%20height%3D%228%22%20fill%3D%22%23ffe5ee%22%2F%3E%3Crect%20x%3D%221%22%20y%3D%227%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%232b1740%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%227%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%232b1740%22%2F%3E%3Crect%20x%3D%221%22%20y%3D%224%22%20width%3D%2214%22%20height%3D%221%22%20fill%3D%22%23fff8ee%22%2F%3E%3Crect%20x%3D%221%22%20y%3D%2211%22%20width%3D%2214%22%20height%3D%221%22%20fill%3D%22%23f3abc2%22%2F%3E%3Crect%20x%3D%224%22%20y%3D%224%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%232ea44f%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%224%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%237ee787%22%2F%3E%3Crect%20x%3D%227%22%20y%3D%224%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%232ea44f%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%224%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23d96e8c%22%2F%3E%3Crect%20x%3D%223%22%20y%3D%225%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23ff2e55%22%2F%3E%3Crect%20x%3D%224%22%20y%3D%225%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23ff8aa1%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%225%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%232ea44f%22%2F%3E%3Crect%20x%3D%227%22%20y%3D%225%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23ff2e55%22%2F%3E%3Crect%20x%3D%228%22%20y%3D%225%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23b81737%22%2F%3E%3Crect%20x%3D%223%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23ff2e55%22%2F%3E%3Crect%20x%3D%224%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23ffe875%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%226%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%23ff2e55%22%2F%3E%3Crect%20x%3D%227%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23ffe875%22%2F%3E%3Crect%20x%3D%228%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23b81737%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23d96e8c%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23f7b529%22%2F%3E%3Crect%20x%3D%223%22%20y%3D%227%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%23ff2e55%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%227%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23ffe875%22%2F%3E%3Crect%20x%3D%226%22%20y%3D%227%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23ff2e55%22%2F%3E%3Crect%20x%3D%227%22%20y%3D%227%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%23b81737%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%227%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23fff199%22%2F%3E%3Crect%20x%3D%2213%22%20y%3D%227%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23f7b529%22%2F%3E%3Crect%20x%3D%224%22%20y%3D%228%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%23ff2e55%22%2F%3E%3Crect%20x%3D%226%22%20y%3D%228%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%23b81737%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%228%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23d96e8c%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%228%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23f7b529%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%229%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23ff2e55%22%2F%3E%3Crect%20x%3D%226%22%20y%3D%229%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23b81737%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%2210%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%23d96e8c%22%2F%3E%3C%2Fsvg%3E';

interface XmasCopyPack {
  envToNamed: (shop: string) => string;
  envToDefault: string;
  envFrom: string;
  envHint: string;
  envOpenBtn: string;
  dateLabel: (y: number) => string;
  cardTitle: string;
  letterLines: (shop: string) => string[];
  letterSign: string;
  goChestBtn: string;
  chestTitle: string;
  chestMysteryTitle: string;
  chestMysterySub: string;
  chestOpenBtn: string;
  chestOpeningBtn: string;
  rewardTitle: string;
  rewardValue: (n: string) => string;
  successSub: string;
  doneBtn: string;
  closeBtn: string;
  needLogin: string;
  needShop: string;
  claimedTitle: string;
  claimedSub: string;
  giftFabLabel: string;
}

const XMAS_COPY: Record<XmasLang, XmasCopyPack> = {
  vi: {
    envToNamed: (shop) =>
      /^tiệm\b/iu.test(shop.normalize('NFC')) ? `Gửi ${shop}` : `Gửi tiệm ${shop}`,
    envToDefault: 'Gửi Chủ Tiệm Trái Cây',
    envFrom: 'Người gửi: Ban Điều Hành 🎅',
    envHint: 'Có một lá thư Giáng Sinh sớm gửi đến tiệm nè! Chạm để mở nhé 🎄',
    envOpenBtn: 'Mở thư Giáng Sinh ✉️',
    dateLabel: (y) => `Giáng Sinh Sớm ${y} · Đến hết 25/12`,
    cardTitle: 'Thư Chúc Giáng Sinh Sớm',
    letterLines: (shop) => [
      shop
        ? /^tiệm\b/iu.test(shop.normalize('NFC'))
          ? `Chào bạn chủ ${shop} thân mến, 🎄`
          : `Chào bạn chủ tiệm "${shop}" thân mến, 🎄`
        : 'Chào bạn chủ tiệm thân mến, 🎄',
      'Không khí Giáng Sinh đã bắt đầu gõ cửa cùng mùi bánh quy gừng thơm lừng 🍪 và tiếng chuông leng keng rộn ràng 🔔',
      'Cảm ơn bạn suốt thời gian qua đã luôn đồng hành, chăm chút từng ly trái cây mát lành và mang thật nhiều niềm vui đến cho tiệm nhỏ của mình 🍓✨',
      'Chúc bạn có một mùa Giáng Sinh thật bình an, ấm áp bên gia đình và bạn bè, thưởng thức một tách ca cao nóng ☕ và đón thật nhiều điều may mắn mỗi ngày ⛄🕯️',
      'Dưới gốc cây thông Noel 🎄, Ban Điều Hành có chuẩn bị một chiếc rương quà đặc biệt dành riêng cho bạn — hãy nhận và mở ngay để khám phá bất ngờ bên trong nhé! 🎁',
    ],
    letterSign: '— Thân mến, Ban Điều Hành 🎅❄️',
    goChestBtn: 'Nhận Rương Quà 🎁',
    chestTitle: 'Rương Quà Giáng Sinh Sớm',
    chestMysteryTitle: 'Rương Quà Bí Mật Từ Ban Điều Hành ✨',
    chestMysterySub: 'Chạm vào rương để khám phá món quà bất ngờ bên trong nhé!',
    chestOpenBtn: 'Mở Rương Quà ✨',
    chestOpeningBtn: 'Đang mở rương...',
    rewardTitle: 'Chúc Mừng! Bạn Nhận Được',
    rewardValue: (n) => `+${n} Vé Fruit`,
    successSub: 'Đã cộng thẳng vào túi & đồng bộ an toàn lên Đám mây!',
    doneBtn: 'Tuyệt quá! Đóng lại',
    closeBtn: 'Đóng',
    needLogin: 'Hãy đăng nhập tài khoản Đám mây trước khi mở rương quà Giáng Sinh nha!',
    needShop: 'Hãy vào tiệm trước rồi mở rương quà Giáng Sinh sớm nha!',
    claimedTitle: 'Bạn đã nhận rương quà Giáng Sinh rồi!',
    claimedSub: 'Chúc bạn một mùa Noel thật ấm áp và chơi game vui vẻ 🎄✨',
    giftFabLabel: 'Mở thư & rương quà Giáng Sinh sớm',
  },
  en: {
    envToNamed: (shop) => `To: ${shop}`,
    envToDefault: 'To: Dear Shop Owner',
    envFrom: 'From: Management Team 🎅',
    envHint: 'An early Christmas letter just arrived for your shop! Tap to open 🎄',
    envOpenBtn: 'Open Christmas Letter ✉️',
    dateLabel: (y) => `Early Christmas ${y} · Until Dec 25`,
    cardTitle: 'Early Christmas Letter',
    letterLines: (shop) => [
      shop ? `Dear owner of "${shop}", 🎄` : 'Dear Shop Owner, 🎄',
      'The holiday season is already in the air, bringing the warm scent of freshly baked gingerbread cookies 🍪 and the cheerful chime of Christmas bells 🔔',
      'Thank you for spending time running your cozy fruit shop, serving refreshing treats, and making this little corner so lively every day 🍓✨',
      'Wishing you a peaceful and joyful early Christmas with your loved ones, a warm mug of hot cocoa ☕, and plenty of happy moments ahead ⛄🕯️',
      'Right under the Christmas tree 🎄, our Management Team left a special gift chest just for you — claim it now and see what surprise is waiting inside! 🎁',
    ],
    letterSign: '— Warmly, The Management Team 🎅❄️',
    goChestBtn: 'Claim Gift Chest 🎁',
    chestTitle: 'Early Christmas Chest',
    chestMysteryTitle: 'A Mystery Chest From Management Team ✨',
    chestMysterySub: 'Tap the chest to discover the surprise waiting inside!',
    chestOpenBtn: 'Open Gift Chest ✨',
    chestOpeningBtn: 'Opening chest...',
    rewardTitle: 'Congrats! You Received',
    rewardValue: (n) => `+${n} Fruit Tickets`,
    successSub: 'Added straight to your bag & safely synced to Cloud!',
    doneBtn: 'Awesome! Close',
    closeBtn: 'Close',
    needLogin: 'Please sign in to your Cloud account before opening your Christmas chest!',
    needShop: 'Please enter your shop first before opening your Christmas chest!',
    claimedTitle: 'Christmas Chest Already Claimed!',
    claimedSub: 'Wishing you a cozy, joyful holiday season 🎄✨',
    giftFabLabel: 'Open Early Christmas letter & gift chest',
  },
  id: {
    envToNamed: (shop) => `Untuk: ${shop}`,
    envToDefault: 'Untuk: Pemilik Toko Buah',
    envFrom: 'Dari: Tim Pengelola 🎅',
    envHint: 'Ada surat Natal awal yang baru tiba untuk tokomu! Ketuk untuk membuka 🎄',
    envOpenBtn: 'Buka Surat Natal ✉️',
    dateLabel: (y) => `Natal Awal ${y} · Sampai 25 Des`,
    cardTitle: 'Surat Natal Lebih Awal',
    letterLines: (shop) => [
      shop ? `Halo pemilik "${shop}" yang ramah, 🎄` : 'Halo Pemilik Toko yang ramah, 🎄',
      'Suasana Natal sudah mulai terasa hangat dengan aroma kue jahe yang baru dipanggang 🍪 dan denting lonceng yang meriah 🔔',
      'Terima kasih sudah selalu merawat toko buah kecilmu dengan sepenuh hati dan membuat setiap harinya penuh keceriaan 🍓✨',
      'Semoga Natal awalmu penuh kedamaian dan kehangatan bersama keluarga serta teman, ditemani secangkir cokelat panas ☕ dan banyak kebahagiaan setiap hari ⛄🕯️',
      'Di bawah pohon Natal 🎄, Tim Pengelola sudah menyiapkan peti hadiah spesial khusus untukmu — yuk ambil dan buka untuk melihat kejutan di dalamnya! 🎁',
    ],
    letterSign: '— Salam hangat, Tim Pengelola 🎅❄️',
    goChestBtn: 'Ambil Peti Hadiah 🎁',
    chestTitle: 'Peti Hadiah Natal Awal',
    chestMysteryTitle: 'Peti Hadiah Misterius Dari Tim Pengelola ✨',
    chestMysterySub: 'Ketuk peti untuk membuka kejutan yang ada di dalamnya!',
    chestOpenBtn: 'Buka Peti Hadiah ✨',
    chestOpeningBtn: 'Membuka peti...',
    rewardTitle: 'Selamat! Kamu Mendapatkan',
    rewardValue: (n) => `+${n} Tiket Fruit`,
    successSub: 'Sudah masuk ke tas & otomatis tersinkron aman ke Cloud!',
    doneBtn: 'Mantap! Tutup',
    closeBtn: 'Tutup',
    needLogin: 'Silakan masuk ke akun Cloud dulu sebelum membuka peti hadiah Natal!',
    needShop: 'Silakan masuk ke tokomu dulu sebelum membuka peti hadiah Natal!',
    claimedTitle: 'Peti Hadiah Natal Sudah Diambil!',
    claimedSub: 'Selamat menikmati suasana Natal yang hangat dan seru 🎄✨',
    giftFabLabel: 'Buka surat & peti hadiah Natal awal',
  },
};

function getCurrentLang(): XmasLang {
  try {
    const dl = (document.documentElement.lang || '').toLowerCase();
    const ls = (localStorage.getItem('tiemtraicay.lang') || '').toLowerCase();
    const v = dl || ls;
    if (v.startsWith('en')) return 'en';
    if (v.startsWith('id')) return 'id';
  } catch {}
  return 'vi';
}

function formatFruitNum(n: number, lang: XmasLang): string {
  const loc = lang === 'en' ? 'en-US' : lang === 'id' ? 'id-ID' : 'vi-VN';
  return Math.max(0, Math.floor(n)).toLocaleString(loc);
}

const HOLLY_SVG = `<svg class="ttc-xmas-holly" viewBox="0 0 120 34" width="120" height="34" aria-hidden="true">
  <path d="M58 18 C46 8, 32 8, 22 14 C27 18, 25 23, 18 25 C31 28, 45 27, 58 20 Z" fill="#236b3e" stroke="#2b1d16" stroke-width="2" stroke-linejoin="round"/>
  <path d="M62 18 C74 8, 88 8, 98 14 C93 18, 95 23, 102 25 C89 28, 75 27, 62 20 Z" fill="#2d7d4a" stroke="#2b1d16" stroke-width="2" stroke-linejoin="round"/>
  <path d="M58 19 C43 17, 32 19, 25 22" fill="none" stroke="#85d19b" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M62 19 C77 17, 88 19, 95 22" fill="none" stroke="#85d19b" stroke-width="1.4" stroke-linecap="round"/>
  <circle cx="55" cy="18" r="4.8" fill="#d9302c" stroke="#2b1d16" stroke-width="1.8"/>
  <circle cx="65" cy="18" r="4.8" fill="#d9302c" stroke="#2b1d16" stroke-width="1.8"/>
  <circle cx="60" cy="13" r="5" fill="#ef4444" stroke="#2b1d16" stroke-width="1.8"/>
  <circle cx="58.5" cy="11.5" r="1.4" fill="#ffe5e5"/>
  <circle cx="53.6" cy="16.6" r="1.2" fill="#ffe5e5"/>
  <circle cx="63.6" cy="16.6" r="1.2" fill="#ffe5e5"/>
  <path d="M10 14 L12 10 L14 14 L18 16 L14 18 L12 22 L10 18 L6 16 Z" fill="#f6c94c" stroke="#2b1d16" stroke-width="1.3"/>
  <path d="M108 14 L110 10 L112 14 L116 16 L112 18 L110 22 L108 18 L104 16 Z" fill="#f6c94c" stroke="#2b1d16" stroke-width="1.3"/>
</svg>`;

// Rương Quà Giáng Sinh cao cấp (gỗ sơn đỏ đô, viền vàng ánh kim, phủ tuyết nhẹ, lá nhựa ruồi, khóa sao vàng & ánh sáng tỏa từ trong rương)
const XMAS_CHEST_SVG = `<svg class="ttc-xmas-chest-svg" viewBox="0 0 180 162" width="168" height="152" aria-hidden="true">
  <defs>
    <linearGradient id="xmasChestWood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#c92a2a"/>
      <stop offset="55%" stop-color="#9e191e"/>
      <stop offset="100%" stop-color="#6e0e14"/>
    </linearGradient>
    <linearGradient id="xmasChestLidGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e53935"/>
      <stop offset="65%" stop-color="#b71c1c"/>
      <stop offset="100%" stop-color="#871216"/>
    </linearGradient>
    <linearGradient id="xmasGoldMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff1a8"/>
      <stop offset="45%" stop-color="#f6c343"/>
      <stop offset="100%" stop-color="#c58214"/>
    </linearGradient>
    <radialGradient id="xmasInnerGlow" cx="50%" cy="65%" r="55%">
      <stop offset="0%" stop-color="#fffde7"/>
      <stop offset="45%" stop-color="#ffd54f" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#ff8f00" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Bóng đổ dưới nền -->
  <ellipse class="ttc-xmas-chest-shadow" cx="90" cy="144" rx="64" ry="11" fill="rgba(26, 14, 10, 0.34)"/>

  <!-- Khoang bên trong phát sáng rực rỡ khi rương bật nắp -->
  <g class="ttc-xmas-chest-interior">
    <path d="M30 82 L150 82 L144 64 L36 64 Z" fill="#4a1d11" stroke="#2b1d16" stroke-width="3"/>
    <ellipse cx="90" cy="74" rx="54" ry="26" fill="url(#xmasInnerGlow)"/>
    <path d="M46 76 L90 22 L134 76 Z" fill="url(#xmasInnerGlow)" opacity="0.72"/>
  </g>

  <!-- Thân rương chính -->
  <g class="ttc-xmas-chest-base">
    <path d="M28 80 H152 L146 136 A8 8 0 0 1 138 143 H42 A8 8 0 0 1 34 136 Z" fill="url(#xmasChestWood)" stroke="#2b1d16" stroke-width="3.6" stroke-linejoin="round"/>
    <!-- Đường vân gỗ ngang -->
    <path d="M31 102 H149 M33 122 H147" stroke="#5c0c11" stroke-width="2.2" opacity="0.65"/>

    <!-- Hai đai sắt mạ vàng hai bên -->
    <path d="M46 80 H60 L58 143 H45 Z" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="2.6"/>
    <path d="M120 80 H134 L135 143 H122 Z" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="2.6"/>
    <!-- Đinh tán vàng -->
    <circle cx="53" cy="92" r="2.3" fill="#fff7cc" stroke="#2b1d16" stroke-width="1.3"/>
    <circle cx="52" cy="112" r="2.3" fill="#fff7cc" stroke="#2b1d16" stroke-width="1.3"/>
    <circle cx="51" cy="132" r="2.3" fill="#fff7cc" stroke="#2b1d16" stroke-width="1.3"/>
    <circle cx="127" cy="92" r="2.3" fill="#fff7cc" stroke="#2b1d16" stroke-width="1.3"/>
    <circle cx="128" cy="112" r="2.3" fill="#fff7cc" stroke="#2b1d16" stroke-width="1.3"/>
    <circle cx="129" cy="132" r="2.3" fill="#fff7cc" stroke="#2b1d16" stroke-width="1.3"/>

    <!-- Góc bọc vàng dưới -->
    <path d="M33 124 L44 124 L44 143 H40 A7 7 0 0 1 34 136 Z" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="2.4"/>
    <path d="M147 124 L136 124 L136 143 H140 A7 7 0 0 0 146 136 Z" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="2.4"/>

    <!-- Viền miệng rương vàng -->
    <rect x="24" y="75" width="132" height="10" rx="3.5" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="3"/>

    <!-- Họa tiết nhánh thông & quả đỏ Giáng Sinh ở mặt trước -->
    <path d="M74 114 C65 107, 58 110, 56 116 C64 119, 71 118, 76 115 Z" fill="#2b8a3e" stroke="#2b1d16" stroke-width="1.8"/>
    <path d="M106 114 C115 107, 122 110, 124 116 C116 119, 109 118, 104 115 Z" fill="#2b8a3e" stroke="#2b1d16" stroke-width="1.8"/>

    <!-- Ổ khóa khiên vàng ở giữa -->
    <path d="M76 74 H104 V96 C104 106, 97 112, 90 115 C83 112, 76 106, 76 96 Z" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="3" stroke-linejoin="round"/>
    <path d="M81 80 H99 V95 C99 102, 94 106, 90 109 C86 106, 81 102, 81 95 Z" fill="#ffe066" opacity="0.55"/>
    <!-- Lỗ khóa ngôi sao lấp lánh -->
    <path class="ttc-xmas-lock-star" d="M90 85 L92.6 91 L99 91.6 L94 95.8 L95.5 102 L90 98.5 L84.5 102 L86 95.8 L81 91.6 L87.4 91 Z" fill="#6e1d0f" stroke="#2b1d16" stroke-width="1.4" stroke-linejoin="round"/>
  </g>

  <!-- Nắp vòm rương (xoay bật lên khi mở!) -->
  <g class="ttc-xmas-chest-lid">
    <path d="M24 76 C24 44, 48 30, 90 30 C132 30, 156 44, 156 76 Z" fill="url(#xmasChestLidGrad)" stroke="#2b1d16" stroke-width="3.6" stroke-linejoin="round"/>
    <!-- Ánh sáng bóng nắp gỗ -->
    <path d="M36 62 C44 43, 66 37, 90 37 C114 37, 136 43, 144 62" fill="none" stroke="#ff8a80" stroke-width="4" stroke-linecap="round" opacity="0.32"/>
    <!-- Đai vàng ôm nắp -->
    <path d="M44 76 C45 48, 52 36, 59 33 L68 32 C61 36, 58 49, 58 76 Z" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="2.6"/>
    <path d="M136 76 C135 48, 128 36, 121 33 L112 32 C119 36, 122 49, 122 76 Z" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="2.6"/>

    <!-- Lớp tuyết trắng mềm phủ trên nắp rương -->
    <path d="M29 56 C37 37, 61 28, 90 28 C119 28, 143 37, 151 56 C144 59, 138 52, 130 56 C121 60, 113 51, 104 55 C95 59, 85 59, 76 55 C67 51, 59 60, 50 56 C42 52, 36 59, 29 56 Z" fill="#ffffff" stroke="#2b1d16" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M38 48 C50 36, 70 33, 90 33 C110 33, 130 36, 142 48" fill="none" stroke="#d8f0ff" stroke-width="2.6" stroke-linecap="round"/>

    <!-- Nơ vàng & lá nhựa ruồi trên đỉnh nắp -->
    <path d="M88 31 C74 11, 53 16, 61 29 C65 36, 79 34, 88 31 Z" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M92 31 C106 11, 127 16, 119 29 C115 36, 101 34, 92 31 Z" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="2.8" stroke-linejoin="round"/>
    <circle cx="90" cy="30" r="7.5" fill="#ffd43b" stroke="#2b1d16" stroke-width="2.6"/>
    <circle cx="88" cy="28" r="2.2" fill="#fff9db"/>

    <!-- Viền đáy nắp -->
    <rect x="21" y="70" width="138" height="9" rx="4" fill="url(#xmasGoldMetal)" stroke="#2b1d16" stroke-width="3"/>
    <!-- Quả đỏ nhỏ cạnh khóa -->
    <circle cx="90" cy="74.5" r="4.2" fill="#ef4444" stroke="#2b1d16" stroke-width="2"/>
    <circle cx="88.7" cy="73.3" r="1.2" fill="#ffe5e5"/>
  </g>
</svg>`;

const MINI_CHEST_ICON_SVG = `<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">
  <path d="M4 13 H24 L23 23 A2 2 0 0 1 21 24 H7 A2 2 0 0 1 5 23 Z" fill="#b71c1c" stroke="#2b1d16" stroke-width="2"/>
  <path d="M4 13 C4 7, 8 5, 14 5 C20 5, 24 7, 24 13 Z" fill="#e53935" stroke="#2b1d16" stroke-width="2"/>
  <rect x="3" y="11.5" width="22" height="3.5" rx="1.4" fill="#ffd43b" stroke="#2b1d16" stroke-width="1.8"/>
  <rect x="11.5" y="12" width="5" height="6" rx="1.6" fill="#ffd43b" stroke="#2b1d16" stroke-width="1.6"/>
  <path d="M6 9 C9 6.5, 19 6.5, 22 9" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
</svg>`;

/**
 * Tạo trước sprite bông tuyết 6 cánh sắc nét trên offscreen canvas
 * để vẽ cực nhẹ trên điện thoại.
 */
function createSnowflakeSprite(logicalSize: number, tint: string): HTMLCanvasElement {
  const scale = 2;
  const px = logicalSize * scale;
  const c = document.createElement('canvas');
  c.width = px;
  c.height = px;
  const g = c.getContext('2d');
  if (!g) return c;

  g.scale(scale, scale);
  const cx = logicalSize / 2;
  const cy = logicalSize / 2;
  const r = logicalSize * 0.42;

  const grad = g.createRadialGradient(cx, cy, 0.5, cx, cy, r * 1.15);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(0.55, 'rgba(205, 236, 255, 0.16)');
  grad.addColorStop(1, 'rgba(205, 236, 255, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
  g.fill();

  g.translate(cx, cy);
  g.strokeStyle = tint;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = Math.max(1.15, logicalSize * 0.085);

  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((Math.PI / 3) * i);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);

    const y1 = -r * 0.64;
    const b1 = r * 0.28;
    g.moveTo(-b1, y1 - b1 * 0.72);
    g.lineTo(0, y1);
    g.lineTo(b1, y1 - b1 * 0.72);

    if (logicalSize >= 18) {
      const y2 = -r * 0.36;
      const b2 = r * 0.2;
      g.moveTo(-b2, y2 - b2 * 0.65);
      g.lineTo(0, y2);
      g.lineTo(b2, y2 - b2 * 0.65);
    }
    g.stroke();
    g.restore();
  }

  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(0, 0, Math.max(1.1, logicalSize * 0.08), 0, Math.PI * 2);
  g.fill();

  return c;
}

class XmasSnowOverlay {
  private canvas: HTMLCanvasElement | null = null;
  private frostTop: HTMLDivElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private sprites: HTMLCanvasElement[] = [];
  private flakes: SnowFlake[] = [];
  private rafId = 0;
  private lastTs = 0;
  private width = 0;
  private height = 0;
  private running = false;

  private onResizeBound = () => this.resize();
  private onVisBound = () => this.handleVisibility();

  start() {
    if (this.running || typeof document === 'undefined') return;
    this.running = true;

    if (this.sprites.length === 0) {
      this.sprites = [
        createSnowflakeSprite(14, '#e6f5ff'),
        createSnowflakeSprite(20, '#ffffff'),
        createSnowflakeSprite(26, '#fffefb'),
      ];
    }

    const frost = document.createElement('div');
    frost.id = 'ttc-xmas-frost-top';
    frost.className = 'ttc-xmas-frost-top';
    frost.setAttribute('aria-hidden', 'true');
    document.body.appendChild(frost);
    this.frostTop = frost;

    const canvas = document.createElement('canvas');
    canvas.id = 'ttc-xmas-snow-canvas';
    canvas.className = 'ttc-xmas-snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.resize();
    window.addEventListener('resize', this.onResizeBound, { passive: true });
    document.addEventListener('visibilitychange', this.onVisBound);
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    window.removeEventListener('resize', this.onResizeBound);
    document.removeEventListener('visibilitychange', this.onVisBound);
    this.canvas?.remove();
    this.frostTop?.remove();
    this.canvas = null;
    this.frostTop = null;
    this.ctx = null;
    this.flakes = [];
  }

  private handleVisibility() {
    if (!this.running) return;
    if (document.hidden) {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
    } else if (!this.rafId) {
      this.lastTs = performance.now();
      this.loop(this.lastTs);
    }
  }

  private makeFlake(randomY: boolean): SnowFlake {
    const r = Math.random();
    const layer: 0 | 1 | 2 = r < 0.48 ? 0 : r < 0.85 ? 1 : 2;

    const isCrystal = layer === 2;
    const spriteIdx: 0 | 1 | 2 = Math.random() < 0.55 ? 0 : Math.random() < 0.85 ? 1 : 2;
    const size = isCrystal
      ? spriteIdx === 0
        ? 11 + Math.random() * 3
        : spriteIdx === 1
          ? 14 + Math.random() * 4
          : 17 + Math.random() * 4
      : layer === 0
        ? 2 + Math.floor(Math.random() * 2)
        : 3 + Math.floor(Math.random() * 2);

    const speedY =
      layer === 0
        ? 15 + Math.random() * 13
        : layer === 1
          ? 24 + Math.random() * 15
          : 28 + Math.random() * 15;
    const driftX = (layer === 0 ? 5 : layer === 1 ? 10 : 14) + Math.random() * 7;
    const opacity =
      layer === 0
        ? 0.3 + Math.random() * 0.2
        : layer === 1
          ? 0.52 + Math.random() * 0.24
          : 0.62 + Math.random() * 0.2;
    const color = layer === 0 ? '#dff3ff' : '#ffffff';

    return {
      x: Math.random() * Math.max(320, this.width),
      y: randomY ? Math.random() * Math.max(480, this.height) : -24 - Math.random() * 32,
      size,
      speedY,
      driftX,
      phase: Math.random() * Math.PI * 2,
      freq: 0.55 + Math.random() * 0.75,
      opacity,
      layer,
      color,
      kind: isCrystal ? 'crystal' : 'dot',
      spriteIdx,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.65),
    };
  }

  private resize() {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = w < 480 ? 42 : w < 960 ? 58 : 76;
    if (this.flakes.length < targetCount) {
      while (this.flakes.length < targetCount) {
        this.flakes.push(this.makeFlake(true));
      }
    } else if (this.flakes.length > targetCount) {
      this.flakes.length = targetCount;
    }
  }

  private loop = (ts: number) => {
    if (!this.running || document.hidden || !this.ctx) {
      this.rafId = 0;
      return;
    }
    const dt = Math.min(0.06, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    const tSec = ts / 1000;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      f.y += f.speedY * dt;
      f.x += (Math.sin(tSec * f.freq + f.phase) * f.driftX + 7) * dt;
      if (f.kind === 'crystal') {
        f.rot += f.rotSpeed * dt;
      }

      if (f.y > h + 24) {
        f.y = -20 - Math.random() * 18;
        f.x = Math.random() * w;
      } else if (f.x > w + 24) {
        f.x = -18;
      } else if (f.x < -24) {
        f.x = w + 18;
      }

      ctx.globalAlpha = f.opacity;
      if (f.kind === 'crystal' && this.sprites[f.spriteIdx]) {
        const half = f.size / 2;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(this.sprites[f.spriteIdx], -half, -half, f.size, f.size);
        ctx.restore();
      } else {
        ctx.fillStyle = f.color;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
      }
    }
    ctx.globalAlpha = 1;
    this.rafId = requestAnimationFrame(this.loop);
  };
}

class XmasEventController {
  private snow = new XmasSnowOverlay();
  private dockEl: HTMLDivElement | null = null;
  private giftBtnEl: HTMLButtonElement | null = null;
  private modalEl: HTMLDivElement | null = null;
  private modalState: XmasModalStage = 'envelope';
  private lastRenderedGroup: 'none' | 'envelope' | 'letter' | 'chest' = 'none';
  private modalErrorText = '';
  private modalReward = 10000;
  private envOpenTimer: ReturnType<typeof setTimeout> | null = null;
  private autoPromptedKey = '';
  private autoPromptTimer: ReturnType<typeof setTimeout> | null = null;
  private shopWaitTimer: ReturnType<typeof setInterval> | null = null;
  private lifecycleTimer: ReturnType<typeof setInterval> | null = null;
  private lastKnownUid = '';
  private hasTriggeredInitialAuthFetch = false;

  private onKeyDownBound = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape' && this.modalEl && this.canDismissModal()) {
      this.closeModal();
    }
  };

  /**
   * Trả về true khi người chơi ĐÃ VÀO GAME (không còn ở màn hình tiêu đề .start-screen),
   * bao gồm tiệm bán hàng, chợ đầu mối / vựa, tổng kết cuối ngày và nhà riêng.
   */
  private isInsideShopNow(): boolean {
    if (typeof document === 'undefined') return false;
    if (document.querySelector('.start-screen')) return false;
    return Boolean(
      (window as any).__TTC_HOUSE_ACTIVE ||
      document.querySelector('.shop-hud, .shop-root, .mk-screen, .rp-screen'),
    );
  }

  /**
   * Bắt buộc người chơi đọc thư & mở rương nhận quà (không cho bỏ qua / đóng giữa chừng).
   * Chỉ cho phép đóng sau khi đã mở rương xong (hoặc khi có lỗi mạng/máy chủ bất ngờ để tránh kẹt màn hình).
   */
  private canDismissModal(): boolean {
    if (this.modalState === 'opening' || this.modalState === 'envelope-opening') return false;
    if (this.modalState === 'opened' || this.modalState === 'claimed') return true;
    return Boolean(this.modalErrorText);
  }

  init() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    this.lastKnownUid = ttcCloud.user?.uid || '';

    ttcCloud.subscribe(() => {
      const uid = ttcCloud.user?.uid || '';
      if (ttcCloud.authReady) {
        if (!this.hasTriggeredInitialAuthFetch || uid !== this.lastKnownUid) {
          this.hasTriggeredInitialAuthFetch = true;
          this.lastKnownUid = uid;
          ttcCloud.refreshXmasStatus(false).catch(() => undefined);
        }
      }
      this.syncUI();
    });

    if (ttcCloud.authReady) {
      this.hasTriggeredInitialAuthFetch = true;
      ttcCloud.refreshXmasStatus(false).catch(() => undefined);
    }

    // Kiểm tra mốc giờ chuyển sang/hết Noel trong RAM mỗi 30 giây (0 gọi máy chủ)
    this.lifecycleTimer = setInterval(() => {
      this.syncUI();
    }, 30000);

    this.syncUI();
  }

  private clearEnvOpenTimer() {
    if (this.envOpenTimer) {
      clearTimeout(this.envOpenTimer);
      this.envOpenTimer = null;
    }
  }

  private clearAutoPromptTimer() {
    if (this.autoPromptTimer) {
      clearTimeout(this.autoPromptTimer);
      this.autoPromptTimer = null;
    }
  }

  private clearShopWaitTimer() {
    if (this.shopWaitTimer) {
      clearInterval(this.shopWaitTimer);
      this.shopWaitTimer = null;
    }
  }

  private syncUI() {
    const active = ttcCloud.isXmasActiveNow();

    if (!active) {
      // Hết Noel: dọn sạch toàn bộ hiệu ứng tuyết, nút nổi và thiệp/rương
      this.clearAutoPromptTimer();
      this.clearShopWaitTimer();
      this.snow.stop();
      this.unmountDock();
      if (this.modalEl) {
        this.closeModal();
      }
      return;
    }

    // Trong sự kiện Giáng Sinh sớm -> hết Noel: tuyết & bông tuyết luôn rơi nhẹ nhàng
    this.snow.start();

    const claimed = ttcCloud.isXmasClaimedForCurrentUser();
    const insideShop = this.isInsideShopNow();

    const canShowDock = Boolean(
      ttcCloud.user &&
      insideShop &&
      !claimed &&
      !this.modalEl &&
      !ttcCloud.conflict &&
      !ttcCloud.isCurrentAccountBanned &&
      !ttcCloud.isKickedByOtherDevice,
    );

    if (canShowDock) {
      this.ensureDock();
      this.updateDockButtons();
    } else {
      this.unmountDock();
    }

    // Nếu người chơi đã thoát ra màn hình chính thì đóng modal Noel để không che phủ giao diện tiêu đề
    if (this.modalEl && !insideShop) {
      this.closeModal();
      return;
    }

    // Nếu người chơi đã nhận quà rồi (ví dụ đồng bộ từ thiết bị khác) mà modal chưa bắt đầu mở rương thì tự đóng ngay
    if (
      this.modalEl &&
      claimed &&
      (this.modalState === 'envelope' ||
        this.modalState === 'envelope-opening' ||
        this.modalState === 'letter' ||
        this.modalState === 'chest')
    ) {
      this.closeModal();
      return;
    }

    // Tự động hiện phong bì thư Giáng Sinh sớm CHỈ KHI đã đăng nhập & đã vào trong tiệm
    this.maybeScheduleAutoPrompt();
  }

  private maybeScheduleAutoPrompt() {
    if (this.modalEl || this.autoPromptTimer) return;
    if (!ttcCloud.authReady || !ttcCloud.isXmasStatusSyncedForCurrentUser()) return;
    if (!ttcCloud.isXmasActiveNow()) return;
    if (!ttcCloud.user || ttcCloud.isXmasClaimedForCurrentUser()) {
      this.clearShopWaitTimer();
      return;
    }
    if (ttcCloud.conflict || ttcCloud.isCurrentAccountBanned || ttcCloud.isKickedByOtherDevice) {
      this.clearShopWaitTimer();
      return;
    }

    const key = `${ttcCloud.xmasSeasonId || ttcCloud.xmasYear}:${ttcCloud.user.uid}`;
    if (this.autoPromptedKey === key) {
      this.clearShopWaitTimer();
      return;
    }

    if (!this.isInsideShopNow()) {
      if (!this.shopWaitTimer) {
        this.shopWaitTimer = setInterval(() => {
          if (!ttcCloud.isXmasActiveNow() || !ttcCloud.user || ttcCloud.isXmasClaimedForCurrentUser()) {
            this.clearShopWaitTimer();
            return;
          }
          if (this.isInsideShopNow()) {
            this.clearShopWaitTimer();
            this.syncUI();
          }
        }, 900);
      }
      return;
    }

    this.clearShopWaitTimer();
    this.autoPromptTimer = setTimeout(() => {
      this.autoPromptTimer = null;
      if (
        !ttcCloud.authReady ||
        !ttcCloud.isXmasStatusSyncedForCurrentUser() ||
        !ttcCloud.isXmasActiveNow() ||
        !ttcCloud.user ||
        !this.isInsideShopNow() ||
        ttcCloud.isXmasClaimedForCurrentUser() ||
        ttcCloud.conflict ||
        ttcCloud.isCurrentAccountBanned ||
        ttcCloud.isKickedByOtherDevice ||
        this.modalEl
      ) {
        return;
      }
      this.autoPromptedKey = key;
      this.openModal();
    }, 650);
  }

  private ensureDock() {
    if (this.dockEl || typeof document === 'undefined') return;
    const dock = document.createElement('div');
    dock.id = 'ttc-xmas-dock';
    dock.className = 'ttc-xmas-dock';

    const giftBtn = document.createElement('button');
    giftBtn.type = 'button';
    giftBtn.className = 'ttc-xmas-fab ttc-xmas-fab-gift';
    giftBtn.innerHTML = MINI_CHEST_ICON_SVG;
    giftBtn.addEventListener('click', () => {
      ttcCloud.bridge?.playSound?.('tap');
      this.openModal();
    });

    dock.appendChild(giftBtn);
    document.body.appendChild(dock);

    this.dockEl = dock;
    this.giftBtnEl = giftBtn;
  }

  private unmountDock() {
    this.dockEl?.remove();
    this.dockEl = null;
    this.giftBtnEl = null;
  }

  private updateDockButtons() {
    if (!this.dockEl || !this.giftBtnEl) return;
    const lang = getCurrentLang();
    const t = XMAS_COPY[lang];
    this.giftBtnEl.title = t.giftFabLabel;
    this.giftBtnEl.setAttribute('aria-label', t.giftFabLabel);
  }

  isModalOpen(): boolean {
    return Boolean(this.modalEl);
  }

  openModal() {
    if (!ttcCloud.isXmasActiveNow()) return;
    this.clearEnvOpenTimer();
    this.modalErrorText = '';
    this.lastRenderedGroup = 'none';
    this.modalReward = ttcCloud.xmasRewardFruit || 10000;
    this.modalState = ttcCloud.isXmasClaimedForCurrentUser() ? 'claimed' : 'envelope';

    if (!this.modalEl) {
      const backdrop = document.createElement('div');
      backdrop.id = 'ttc-xmas-modal';
      backdrop.className = 'ttc-xmas-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.addEventListener('click', (ev) => {
        if (ev.target === backdrop && this.canDismissModal()) {
          this.closeModal();
        }
      });
      document.body.appendChild(backdrop);
      this.modalEl = backdrop;
      window.addEventListener('keydown', this.onKeyDownBound);
    }

    this.unmountDock();
    this.renderModalContent();
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }

  closeModal() {
    this.clearEnvOpenTimer();
    this.lastRenderedGroup = 'none';
    if (!this.modalEl) return;
    this.modalEl.remove();
    this.modalEl = null;
    window.removeEventListener('keydown', this.onKeyDownBound);
    if (this.modalState === 'opened') {
      this.modalState = 'claimed';
    }
    this.syncUI();
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }

  private handleOpenEnvelope() {
    if (this.modalState !== 'envelope' || !this.modalEl) return;
    this.modalState = 'envelope-opening';
    ttcCloud.bridge?.playSound?.('tap');
    const envBtn = this.modalEl.querySelector('.ttc-xmas-env');
    envBtn?.classList.add('is-opening');
    this.modalEl.querySelectorAll('button').forEach((btn) => {
      if (btn instanceof HTMLButtonElement) btn.disabled = true;
    });

    this.clearEnvOpenTimer();
    this.envOpenTimer = setTimeout(() => {
      this.envOpenTimer = null;
      if (!this.modalEl || this.modalState !== 'envelope-opening') return;
      if (ttcCloud.isXmasClaimedForCurrentUser()) {
        this.closeModal();
        return;
      }
      this.modalState = 'letter';
      this.renderModalContent();
    }, 340);
  }

  private handleGoToChest() {
    if (this.modalState !== 'letter' || !this.modalEl) return;
    ttcCloud.bridge?.playSound?.('tap');
    this.modalState = 'chest';
    this.modalErrorText = '';
    this.renderModalContent();
  }

  private async handleOpenChestClick() {
    if (this.modalState !== 'chest') return;
    const lang = getCurrentLang();
    const t = XMAS_COPY[lang];

    if (!ttcCloud.user) {
      this.modalErrorText = t.needLogin;
      ttcCloud.bridge?.notify(t.needLogin, 'info');
      this.renderModalContent();
      return;
    }

    const hasShop = ttcCloud.bridge?.hasActiveShop
      ? ttcCloud.bridge.hasActiveShop()
      : Boolean(ttcCloud.bridge?.getLocalExport()?.fingerprint);
    if (!hasShop) {
      this.modalErrorText = t.needShop;
      ttcCloud.bridge?.notify(t.needShop, 'info');
      this.renderModalContent();
      return;
    }

    this.modalErrorText = '';
    this.modalState = 'opening';
    ttcCloud.bridge?.playSound?.('tap');
    this.renderModalContent();

    const startAt = performance.now();
    const res = await ttcCloud.claimXmasGift();
    // Hiệu ứng tích tụ năng lượng & rung rương tối thiểu 820ms cho đã mắt trước khi bật nắp bùng sáng
    const elapsed = performance.now() - startAt;
    if (res.ok && elapsed < 820) {
      await new Promise((r) => setTimeout(r, 820 - elapsed));
    }

    if (!this.modalEl) return;

    if (res.ok) {
      this.modalReward = res.reward || ttcCloud.xmasRewardFruit || 10000;
      this.modalState = 'opened';
      this.modalErrorText = '';
      ttcCloud.bridge?.playSound?.('success');
      this.renderModalContent();
      this.spawnChestBurst();
      ttcCloud.bridge?.notify(
        `${t.chestTitle}: ${t.rewardValue(formatFruitNum(this.modalReward, lang))}!`,
        'good',
      );
      return;
    }

    if (res.alreadyClaimed) {
      this.modalState = 'claimed';
      this.modalErrorText = '';
      this.renderModalContent();
      return;
    }

    this.modalState = 'chest';
    this.modalErrorText = res.error || '';
    this.renderModalContent();
    if (res.error) {
      ttcCloud.bridge?.notify(res.error, 'bad');
    }
  }

  private spawnChestBurst() {
    if (!this.modalEl) return;
    const host = this.modalEl.querySelector('.ttc-xmas-burst-layer');
    if (!host) return;
    host.textContent = '';

    const symbols = ['★', '❄', '✨', '🎄', '🔔', '🍪', '★', '❄'];
    const colors = ['#ffd43b', '#ffffff', '#ff6b6b', '#51cf66', '#ffe066', '#a5d8ff'];
    const total = 30;

    for (let i = 0; i < total; i++) {
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.24;
      const dist = 58 + Math.random() * 76;
      const dx = Math.round(Math.cos(angle) * dist);
      const dy = Math.round(Math.sin(angle) * dist - 22);
      const rot = Math.round((Math.random() - 0.5) * 380);
      const delay = Math.round(Math.random() * 160);

      // Xen kẽ 6 vé Fruit pixel bay tung tóe ra từ trong rương cùng sao & emoji Noel
      if (i % 5 === 0) {
        const img = document.createElement('img');
        img.src = FRUIT_TICKET_ICON_URI;
        img.width = 20;
        img.height = 20;
        img.alt = '';
        img.draggable = false;
        img.className = 'ttc-xmas-particle ttc-xmas-particle-ticket';
        img.style.setProperty('--dx', `${dx}px`);
        img.style.setProperty('--dy', `${dy}px`);
        img.style.setProperty('--rot', `${rot}deg`);
        img.style.animationDelay = `${delay}ms`;
        host.appendChild(img);
      } else {
        const p = document.createElement('span');
        p.className = 'ttc-xmas-particle';
        p.textContent = symbols[i % symbols.length];
        p.style.color = colors[i % colors.length];
        p.style.setProperty('--dx', `${dx}px`);
        p.style.setProperty('--dy', `${dy}px`);
        p.style.setProperty('--rot', `${rot}deg`);
        p.style.animationDelay = `${delay}ms`;
        host.appendChild(p);
      }
    }
  }

  private renderModalContent() {
    if (!this.modalEl) return;

    const lang = getCurrentLang();
    const t = XMAS_COPY[lang];
    const year = ttcCloud.xmasYear || new Date().getFullYear();
    const rewardAmount = this.modalReward || ttcCloud.xmasRewardFruit || 10000;
    const rewardStr = formatFruitNum(rewardAmount, lang);
    const shopName = (ttcCloud.bridge?.getShopInfo?.()?.shopName || '').trim();

    this.modalEl.textContent = '';

    const currentGroup: 'envelope' | 'letter' | 'chest' =
      this.modalState === 'envelope' || this.modalState === 'envelope-opening'
        ? 'envelope'
        : this.modalState === 'letter'
          ? 'letter'
          : 'chest';
    const shouldAnimateFrame = this.lastRenderedGroup !== currentGroup;
    this.lastRenderedGroup = currentGroup;

    // =========================================================================
    // GIAI ĐOẠN 1: PHONG BÌ THƯ GIÁNG SINH (phong cách phong bì cốt truyện game)
    // =========================================================================
    if (this.modalState === 'envelope' || this.modalState === 'envelope-opening') {
      const wrap = document.createElement('div');
      wrap.className = 'ttc-xmas-env-wrap' + (shouldAnimateFrame ? ' is-anim-in' : '');

      const envBtn = document.createElement('button');
      envBtn.type = 'button';
      envBtn.className =
        'ttc-xmas-env' + (this.modalState === 'envelope-opening' ? ' is-opening' : '');
      envBtn.setAttribute('aria-label', t.envOpenBtn);
      envBtn.addEventListener('click', () => this.handleOpenEnvelope());

      const flap = document.createElement('span');
      flap.className = 'ttc-xmas-env-flap';
      flap.setAttribute('aria-hidden', 'true');
      envBtn.appendChild(flap);

      const seal = document.createElement('span');
      seal.className = 'ttc-xmas-env-seal';
      seal.setAttribute('aria-hidden', 'true');
      seal.textContent = '🎄';
      envBtn.appendChild(seal);

      const stamp = document.createElement('span');
      stamp.className = 'ttc-xmas-env-stamp';
      stamp.setAttribute('aria-hidden', 'true');
      stamp.textContent = '🔔';
      envBtn.appendChild(stamp);

      const toLine = document.createElement('span');
      toLine.className = 'ttc-xmas-env-to';
      toLine.textContent = shopName ? t.envToNamed(shopName) : t.envToDefault;
      envBtn.appendChild(toLine);

      const fromLine = document.createElement('span');
      fromLine.className = 'ttc-xmas-env-from';
      fromLine.textContent = t.envFrom;
      envBtn.appendChild(fromLine);

      wrap.appendChild(envBtn);

      const hint = document.createElement('div');
      hint.className = 'ttc-xmas-env-hint';
      hint.textContent = t.envHint;
      wrap.appendChild(hint);

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'ttc-xmas-btn ttc-xmas-btn-gold';
      openBtn.textContent = t.envOpenBtn;
      openBtn.disabled = this.modalState === 'envelope-opening';
      openBtn.addEventListener('click', () => this.handleOpenEnvelope());
      wrap.appendChild(openBtn);

      this.modalEl.appendChild(wrap);
      return;
    }

    // =========================================================================
    // GIAI ĐOẠN 2: THIỆP CHÚC GIÁNG SINH — HIỆN ĐẦY ĐỦ NỘI DUNG RÕ RÀNG NGAY
    // =========================================================================
    if (this.modalState === 'letter') {
      const frame = document.createElement('div');
      frame.className =
        'ttc-xmas-card-frame is-letter' + (shouldAnimateFrame ? ' is-anim-in' : '');

      const paper = document.createElement('div');
      paper.className = 'ttc-xmas-letter-paper';

      const garland = document.createElement('div');
      garland.className = 'ttc-xmas-garland';
      garland.setAttribute('aria-hidden', 'true');
      garland.textContent = '🎄 ✨ 🔔 🍪 ⛄ 🕯️';
      paper.appendChild(garland);

      const crest = document.createElement('div');
      crest.className = 'ttc-xmas-crest';
      crest.innerHTML = HOLLY_SVG;
      paper.appendChild(crest);

      const dateLine = document.createElement('div');
      dateLine.className = 'ttc-xmas-date';
      dateLine.textContent = t.dateLabel(year);
      paper.appendChild(dateLine);

      const title = document.createElement('h2');
      title.className = 'ttc-xmas-title';
      title.textContent = t.cardTitle;
      paper.appendChild(title);

      const scrollBody = document.createElement('div');
      scrollBody.className = 'ttc-xmas-letter-scroll';

      const lines = t.letterLines(shopName);
      lines.forEach((lineText, idx) => {
        const p = document.createElement('p');
        p.className =
          'ttc-xmas-letter-line' + (idx === 0 ? ' is-salutation' : '');
        p.textContent = lineText;
        scrollBody.appendChild(p);
      });

      const signEl = document.createElement('div');
      signEl.className = 'ttc-xmas-letter-sign';
      signEl.textContent = t.letterSign;
      scrollBody.appendChild(signEl);
      paper.appendChild(scrollBody);

      const ctaWrap = document.createElement('div');
      ctaWrap.className = 'ttc-xmas-letter-cta';

      const goChestBtn = document.createElement('button');
      goChestBtn.type = 'button';
      goChestBtn.className = 'ttc-xmas-btn ttc-xmas-btn-primary';
      goChestBtn.textContent = t.goChestBtn;
      goChestBtn.addEventListener('click', () => this.handleGoToChest());
      ctaWrap.appendChild(goChestBtn);
      paper.appendChild(ctaWrap);

      frame.appendChild(paper);
      this.modalEl.appendChild(frame);
      return;
    }

    // =========================================================================
    // GIAI ĐOẠN 3: RƯƠNG QUÀ GIÁNG SINH — MỞ RƯƠNG HOÀNH TRÁNG & HIỆN VÉ FRUIT
    // =========================================================================
    const frame = document.createElement('div');
    frame.className =
      'ttc-xmas-card-frame is-chest' + (shouldAnimateFrame ? ' is-anim-in' : '');

    if (this.canDismissModal()) {
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'ttc-xmas-close';
      closeBtn.textContent = '×';
      closeBtn.setAttribute('aria-label', t.closeBtn);
      closeBtn.addEventListener('click', () => {
        ttcCloud.bridge?.playSound?.('tap');
        this.closeModal();
      });
      frame.appendChild(closeBtn);
    }

    const paper = document.createElement('div');
    paper.className = 'ttc-xmas-paper';

    const crest = document.createElement('div');
    crest.className = 'ttc-xmas-crest';
    crest.innerHTML = HOLLY_SVG;
    paper.appendChild(crest);

    const dateLine = document.createElement('div');
    dateLine.className = 'ttc-xmas-date';
    dateLine.textContent = t.dateLabel(year);
    paper.appendChild(dateLine);

    const title = document.createElement('h2');
    title.className = 'ttc-xmas-title';
    title.textContent = t.chestTitle;
    paper.appendChild(title);

    const stage = document.createElement('div');
    stage.className = `ttc-xmas-stage is-${this.modalState}`;

    const rays = document.createElement('div');
    rays.className = 'ttc-xmas-sunburst';
    rays.setAttribute('aria-hidden', 'true');
    stage.appendChild(rays);

    const glow = document.createElement('div');
    glow.className = 'ttc-xmas-glow';
    glow.setAttribute('aria-hidden', 'true');
    stage.appendChild(glow);

    const flash = document.createElement('div');
    flash.className = 'ttc-xmas-flash';
    flash.setAttribute('aria-hidden', 'true');
    stage.appendChild(flash);

    const burstLayer = document.createElement('div');
    burstLayer.className = 'ttc-xmas-burst-layer';
    burstLayer.setAttribute('aria-hidden', 'true');
    stage.appendChild(burstLayer);

    const chestBtn = document.createElement('button');
    chestBtn.type = 'button';
    chestBtn.className = 'ttc-xmas-chest-btn';
    chestBtn.setAttribute('aria-label', t.chestOpenBtn);
    chestBtn.disabled = this.modalState !== 'chest';
    chestBtn.innerHTML = XMAS_CHEST_SVG;
    if (this.modalState === 'chest') {
      chestBtn.addEventListener('click', () => {
        this.handleOpenChestClick().catch(() => undefined);
      });
    }
    stage.appendChild(chestBtn);

    if (this.modalState === 'opened') {
      const rewardReveal = document.createElement('div');
      rewardReveal.className = 'ttc-xmas-reward-reveal';

      const rTitle = document.createElement('div');
      rTitle.className = 'ttc-xmas-reward-congrats';
      rTitle.textContent = t.rewardTitle;
      rewardReveal.appendChild(rTitle);

      const rewardRow = document.createElement('div');
      rewardRow.className = 'ttc-xmas-reward-row';

      const ticketImg = document.createElement('img');
      ticketImg.src = FRUIT_TICKET_ICON_URI;
      ticketImg.width = 34;
      ticketImg.height = 34;
      ticketImg.alt = '';
      ticketImg.draggable = false;
      ticketImg.className = 'ttc-xmas-ticket-px';

      const valSpan = document.createElement('strong');
      valSpan.className = 'ttc-xmas-reward-val';
      valSpan.textContent = t.rewardValue(rewardStr);

      rewardRow.appendChild(ticketImg);
      rewardRow.appendChild(valSpan);
      rewardReveal.appendChild(rewardRow);

      const okSub = document.createElement('div');
      okSub.className = 'ttc-xmas-reward-sub is-ok';
      okSub.textContent = t.successSub;
      rewardReveal.appendChild(okSub);

      stage.appendChild(rewardReveal);
    } else if (this.modalState === 'claimed') {
      const claimedBox = document.createElement('div');
      claimedBox.className = 'ttc-xmas-reward-reveal is-claimed';
      const cTitle = document.createElement('div');
      cTitle.className = 'ttc-xmas-claimed-title';
      cTitle.textContent = t.claimedTitle;
      const cSub = document.createElement('div');
      cSub.className = 'ttc-xmas-reward-sub';
      cSub.textContent = t.claimedSub;
      claimedBox.appendChild(cTitle);
      claimedBox.appendChild(cSub);
      stage.appendChild(claimedBox);
    } else {
      const mystery = document.createElement('div');
      mystery.className = 'ttc-xmas-reward-preview';
      const mTitle = document.createElement('div');
      mTitle.className = 'ttc-xmas-preview-label';
      mTitle.textContent = t.chestMysteryTitle;
      const mSub = document.createElement('div');
      mSub.className = 'ttc-xmas-reward-sub';
      mSub.textContent = t.chestMysterySub;
      mystery.appendChild(mTitle);
      mystery.appendChild(mSub);
      stage.appendChild(mystery);
    }

    paper.appendChild(stage);

    if (this.modalErrorText) {
      const errBox = document.createElement('div');
      errBox.className = 'ttc-xmas-error';
      errBox.textContent = this.modalErrorText;
      paper.appendChild(errBox);
    }

    const actions = document.createElement('div');
    actions.className = 'ttc-xmas-actions';

    if (this.modalState === 'chest' || this.modalState === 'opening') {
      const primary = document.createElement('button');
      primary.type = 'button';
      primary.className = 'ttc-xmas-btn ttc-xmas-btn-primary';
      primary.disabled = this.modalState === 'opening';
      primary.textContent =
        this.modalState === 'opening' ? t.chestOpeningBtn : t.chestOpenBtn;
      primary.addEventListener('click', () => {
        this.handleOpenChestClick().catch(() => undefined);
      });
      actions.appendChild(primary);
    } else {
      const done = document.createElement('button');
      done.type = 'button';
      done.className = 'ttc-xmas-btn ttc-xmas-btn-green';
      done.textContent = t.doneBtn;
      done.addEventListener('click', () => {
        ttcCloud.bridge?.playSound?.('tap');
        this.closeModal();
      });
      actions.appendChild(done);
    }

    paper.appendChild(actions);
    frame.appendChild(paper);
    this.modalEl.appendChild(frame);
  }
}

const xmasController = new XmasEventController();

if (typeof window !== 'undefined') {
  (window as any).__TTC_XMAS = {
    open: () => xmasController.openModal(),
    close: () => xmasController.closeModal(),
    isOpen: () => xmasController.isModalOpen(),
  };
  const boot = () => xmasController.init();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}
