export type TempleLang = 'vi' | 'en' | 'id';

export function getTempleLang(): TempleLang {
  try {
    const dl = typeof document !== 'undefined' ? (document.documentElement.lang || '').toLowerCase() : '';
    const ls = typeof localStorage !== 'undefined' ? (localStorage.getItem('tiemtraicay.lang') || '').toLowerCase() : '';
    const raw = ls || dl || 'vi';
    if (raw.startsWith('en')) return 'en';
    if (raw.startsWith('id') || raw.startsWith('fr')) return 'id';
  } catch {}
  return 'vi';
}

export function t3<T>(vi: T, en: T, id: T): T {
  const lang = getTempleLang();
  return lang === 'en' ? en : lang === 'id' ? id : vi;
}

export function templeLocale(): string {
  const lang = getTempleLang();
  return lang === 'en' ? 'en-US' : lang === 'id' ? 'id-ID' : 'vi-VN';
}

export function fmtTempleNum(n: number): string {
  return Math.round(n || 0).toLocaleString(templeLocale());
}

export function fmtTempleMoney(n: number): string {
  const lang = getTempleLang();
  const loc = templeLocale();
  const abs = Math.abs(n || 0);
  if (abs >= 1e9) {
    const b = abs / 1e9;
    const str = b >= 100 ? Math.round(b).toLocaleString(loc) : b.toLocaleString(loc, { maximumFractionDigits: 1 });
    return lang === 'en' ? str + 'B' : lang === 'id' ? str + ' M' : str + ' tỷ';
  }
  if (abs >= 1e6) {
    const mVal = abs / 1e6;
    const str = mVal.toLocaleString(loc, { maximumFractionDigits: abs % 1e6 === 0 ? 0 : 1 });
    return lang === 'en' ? str + 'M' : lang === 'id' ? str + ' jt' : str + ' triệu';
  }
  return Math.round(abs).toLocaleString(loc) + 'đ';
}

export const OFFERING_I18N: Record<string, { name: Record<TempleLang, string>; feedVerb: Record<TempleLang, string> }> = {
  nhang1: {
    name: { vi: 'Thắp nén nhang', en: 'Light 1 Incense Stick', id: 'Nyalakan 1 Dupa' },
    feedVerb: { vi: 'thắp nén nhang', en: 'lit an incense stick', id: 'menyalakan dupa' },
  },
  nhang3: {
    name: { vi: 'Thắp 3 nén nhang', en: 'Light 3 Incense Sticks', id: 'Nyalakan 3 Dupa' },
    feedVerb: { vi: 'thắp 3 nén nhang', en: 'lit 3 incense sticks', id: 'menyalakan 3 dupa' },
  },
  qua: {
    name: { vi: 'Dâng mâm ngũ quả', en: 'Offer Five-Fruit Tray', id: 'Persembahkan Nampan 5 Buah' },
    feedVerb: { vi: 'dâng mâm ngũ quả', en: 'offered a five-fruit tray', id: 'mempersembahkan nampan 5 buah' },
  },
  trai: {
    name: { vi: 'Cúng dường trai phạn', en: 'Offer Vegetarian Meal', id: 'Sumbang Hidangan Vegetarian' },
    feedVerb: { vi: 'cúng dường trai phạn', en: 'offered a vegetarian meal', id: 'menyumbang hidangan vegetarian' },
  },
  chuong: {
    name: { vi: 'Đúc chuông đồng', en: 'Cast Bronze Bell', id: 'Cor Lonceng Perunggu' },
    feedVerb: { vi: 'đúc chuông đồng', en: 'cast a bronze bell', id: 'mengecor lonceng perunggu' },
  },
};

export function offeringName(id: string, fallback = ''): string {
  const row = OFFERING_I18N[id];
  return row ? row.name[getTempleLang()] : fallback;
}

export function offeringFeedVerb(id: string, fallback = ''): string {
  const row = OFFERING_I18N[id];
  return row ? row.feedVerb[getTempleLang()] : fallback.toLowerCase();
}

export const ACT_I18N: Record<string, { name: Record<TempleLang, string>; short: Record<TempleLang, string> }> = {
  hands: {
    name: { vi: 'Chắp tay niệm Phật', en: 'Fold Hands & Chant', id: 'Anjali & Berdoa' },
    short: { vi: 'Chắp tay', en: 'Fold Hands', id: 'Anjali' },
  },
  bow: {
    name: { vi: 'Lạy Phật', en: 'Bow to Buddha', id: 'Sujud Buddha' },
    short: { vi: 'Lạy Phật', en: 'Bow', id: 'Sujud' },
  },
  mo: {
    name: { vi: 'Gõ mõ', en: 'Tap Wooden Fish', id: 'Ketuk Mokugyo' },
    short: { vi: 'Gõ mõ', en: 'Wood Fish', id: 'Mokugyo' },
  },
  pray: {
    name: { vi: 'Cầu nguyện', en: 'Make a Wish', id: 'Memohon Doa' },
    short: { vi: 'Cầu nguyện', en: 'Pray', id: 'Berdoa' },
  },
  bell: {
    name: { vi: 'Thỉnh chuông', en: 'Ring Temple Bell', id: 'Bunyikan Lonceng' },
    short: { vi: 'Thỉnh chuông', en: 'Ring Bell', id: 'Lonceng' },
  },
};

export function actName(id: string, fallback = ''): string {
  const row = ACT_I18N[id];
  return row ? row.name[getTempleLang()] : fallback;
}

export function actShort(id: string, fallback = ''): string {
  const row = ACT_I18N[id];
  return row ? row.short[getTempleLang()] : fallback;
}

export const FORTUNE_I18N: Record<string, { name: Record<TempleLang, string>; poem: Record<TempleLang, string[]> }> = {
  tt: {
    name: { vi: 'Thượng Thượng', en: 'Supreme Fortune', id: 'Keberuntungan Agung' },
    poem: {
      vi: ['Mây tan trăng sáng giữa trời,', 'Việc làm thuận lợi, lòng người an vui.'],
      en: ['Clouds part to reveal a radiant moon above,', 'All ventures prosper, hearts rest in peace and joy.'],
      id: ['Awan tersibak, rembulan bersinar terang,', 'Segala usaha lancar, hati damai dan senang.'],
    },
  },
  tc: {
    name: { vi: 'Thượng Cát', en: 'Great Fortune', id: 'Sangat Beruntung' },
    poem: {
      vi: ['Gió xuân thổi tới hiên nhà,', 'Khách quen ghé lại, tiệm ta đông người.'],
      en: ['A gentle spring breeze sweeps across the porch,', 'Loyal guests return and fill our fruit shop.'],
      id: ['Angin musim semi berembus ke beranda,', 'Pelanggan setia kembali, toko kian ramai.'],
    },
  },
  tb: {
    name: { vi: 'Trung Bình', en: 'Fair Fortune', id: 'Keberuntungan Sedang' },
    poem: {
      vi: ['Đường xa từng bước chớ vội vàng,', 'Giữ lòng ngay thẳng, lộc tự sang.'],
      en: ['On a long road, take steady steps without haste,', 'Keep an honest heart and blessings will arrive.'],
      id: ['Jalan panjang ditempuh perlahan tanpa tergesa,', 'Jaga hati tulus, rezeki datang sendiri.'],
    },
  },
  ba: {
    name: { vi: 'Bình An', en: 'Peaceful Blessing', id: 'Damai & Selamat' },
    poem: {
      vi: ['Trời trong thì trái được mùa,', 'Nghỉ ngơi đôi chút, chớ thua chớ phiền.'],
      en: ['Under clear skies, sweet fruit yields a rich harvest,', 'Pause to rest awhile, free from worry or regret.'],
      id: ['Langit cerah membawa panen buah melimpah,', 'Istirahatlah sejenak, jangan gundah dan resah.'],
    },
  },
};

export function fortuneName(id: string, fallback = ''): string {
  const row = FORTUNE_I18N[id];
  return row ? row.name[getTempleLang()] : fallback;
}

export function fortunePoem(id: string): string[] {
  const row = FORTUNE_I18N[id];
  return row ? row.poem[getTempleLang()] : [];
}

export const STAGE_I18N: Record<string, Record<TempleLang, string>> = {
  cong: { vi: 'Cổng Tam Quan', en: 'Three-Arch Gate', id: 'Gerbang Tam Quan' },
  lu: { vi: 'Lư Hương Đồng', en: 'Bronze Incense Burner', id: 'Pedupaan Perunggu' },
  dien: { vi: 'Chánh Điện', en: 'Main Sanctuary', id: 'Aula Utama' },
  gac: { vi: 'Gác Chuông', en: 'Bell Pavilion', id: 'Menara Lonceng' },
  thap: { vi: 'Bảo Tháp', en: 'Sacred Pagoda', id: 'Pagoda Suci' },
};

const STAGE_VI_TO_ID: Record<string, string> = {
  'Cổng Tam Quan': 'cong',
  'Lư Hương Đồng': 'lu',
  'Chánh Điện': 'dien',
  'Gác Chuông': 'gac',
  'Bảo Tháp': 'thap',
};

export function stageName(idOrName: string): string {
  const id = STAGE_I18N[idOrName] ? idOrName : STAGE_VI_TO_ID[idOrName];
  return id ? STAGE_I18N[id][getTempleLang()] : idOrName;
}

export const DONOR_TIER_I18N: Record<string, Record<TempleLang, string>> = {
  kimcuong: { vi: 'Kim Cương', en: 'Diamond', id: 'Berlian' },
  bachkim: { vi: 'Bạch Kim', en: 'Platinum', id: 'Platinum' },
  vang: { vi: 'Vàng', en: 'Gold', id: 'Emas' },
  bac: { vi: 'Bạc', en: 'Silver', id: 'Perak' },
  dong: { vi: 'Đồng', en: 'Bronze', id: 'Perunggu' },
};

const DONOR_TIER_VI_TO_ID: Record<string, string> = {
  'Kim Cương': 'kimcuong',
  'Bạch Kim': 'bachkim',
  Vàng: 'vang',
  Bạc: 'bac',
  Đồng: 'dong',
};

export function donorTierName(idOrName: string): string {
  if (!idOrName) return '';
  const id = DONOR_TIER_I18N[idOrName] ? idOrName : DONOR_TIER_VI_TO_ID[idOrName];
  return id ? DONOR_TIER_I18N[id][getTempleLang()] : idOrName;
}

export const CULTIVATION_TIER_I18N: Record<
  string,
  {
    name: Record<TempleLang, { m: string; f: string }>;
    outfit: Record<TempleLang, string>;
    desc: Record<TempleLang, string>;
  }
> = {
  khach: {
    name: {
      vi: { m: 'Thiện Nam', f: 'Tín Nữ' },
      en: { m: 'Layman', f: 'Laywoman' },
      id: { m: 'Umat Pria', f: 'Umat Wanita' },
    },
    outfit: {
      vi: 'Đồ thường',
      en: 'Shop outfit',
      id: 'Pakaian biasa',
    },
    desc: {
      vi: 'Mặc đồ thường khi vào chùa.',
      en: 'Wears regular shop clothes inside the temple.',
      id: 'Memakai pakaian toko biasa di dalam kuil.',
    },
  },
  phattu: {
    name: {
      vi: { m: 'Phật Tử', f: 'Phật Tử' },
      en: { m: 'Buddhist Devotee', f: 'Buddhist Devotee' },
      id: { m: 'Umat Buddha', f: 'Umat Buddha' },
    },
    outfit: {
      vi: 'Áo tràng lam',
      en: 'Blue-gray robe',
      id: 'Jubah abu biru',
    },
    desc: {
      vi: 'Áo tràng lam. Thiền +10% công đức.',
      en: 'Blue-gray Buddhist robe. +10% meditation merit.',
      id: 'Jubah abu biru. Meditasi +10% pahala.',
    },
  },
  tieu: {
    name: {
      vi: { m: 'Chú Tiểu', f: 'Tiểu Ni' },
      en: { m: 'Novice Monk', f: 'Novice Nun' },
      id: { m: 'Biksu Muda', f: 'Biksuni Muda' },
    },
    outfit: {
      vi: 'Áo nâu, cạo tóc',
      en: 'Brown robe, shaved head',
      id: 'Jubah cokelat, kepala plontos',
    },
    desc: {
      vi: 'Áo nâu, cạo tóc. Thiền +20% công đức.',
      en: 'Brown novice robe, shaved head. +20% meditation merit.',
      id: 'Jubah cokelat, kepala plontos. Meditasi +20% pahala.',
    },
  },
  su: {
    name: {
      vi: { m: 'Sư Thầy', f: 'Sư Cô' },
      en: { m: 'Venerable Monk', f: 'Venerable Nun' },
      id: { m: 'Biksu', f: 'Biksuni' },
    },
    outfit: {
      vi: 'Áo tràng vàng',
      en: 'Golden robe',
      id: 'Jubah emas',
    },
    desc: {
      vi: 'Áo tràng vàng. Thiền +30% công đức.',
      en: 'Golden monastic robe. +30% meditation merit.',
      id: 'Jubah keemasan. Meditasi +30% pahala.',
    },
  },
  daisu: {
    name: {
      vi: { m: 'Đại Sư', f: 'Ni Sư' },
      en: { m: 'Grand Master', f: 'Grand Abbess' },
      id: { m: 'Maha Guru', f: 'Maha Biksuni' },
    },
    outfit: {
      vi: 'Cà sa điền y + tràng hạt',
      en: 'Kasaya robe + prayer beads',
      id: 'Jubah Kasaya + tasbih',
    },
    desc: {
      vi: 'Cà sa điền y + tràng hạt. Thiền +50% công đức.',
      en: 'Ceremonial kasaya robe + prayer beads. +50% meditation merit.',
      id: 'Jubah kasaya + tasbih. Meditasi +50% pahala.',
    },
  },
  trutri: {
    name: {
      vi: { m: 'Trụ Trì', f: 'Trụ Trì' },
      en: { m: 'Temple Abbot', f: 'Temple Abbess' },
      id: { m: 'Kepala Kuil', f: 'Kepala Kuil' },
    },
    outfit: {
      vi: 'Cà sa gấm đỏ, ngồi ghế trụ trì',
      en: 'Crimson brocade kasaya, Abbot seat',
      id: 'Kasaya brokat merah, kursi Kepala Kuil',
    },
    desc: {
      vi: 'Cà sa gấm đỏ. Cần 1.000.000 công đức và hạng 1 tuần. Ngồi ghế trụ trì, thiền ×2 công đức.',
      en: 'Crimson brocade kasaya. Requires 1,000,000 total merit & Weekly Rank #1. Sit on the Abbot seat, ×2 meditation merit.',
      id: 'Kasaya brokat merah. Butuh 1.000.000 pahala total & Peringkat #1 mingguan. Duduk di kursi Kepala Kuil, meditasi ×2 pahala.',
    },
  },
};

export function cultivationTierName(tierId: string, sex: string): string {
  const row = CULTIVATION_TIER_I18N[tierId] || CULTIVATION_TIER_I18N.khach;
  const langRow = row.name[getTempleLang()];
  return sex === 'f' ? langRow.f : langRow.m;
}

export function cultivationTierOutfit(tierId: string): string {
  return (CULTIVATION_TIER_I18N[tierId] || CULTIVATION_TIER_I18N.khach).outfit[getTempleLang()];
}

export function cultivationTierDesc(tierId: string): string {
  return (CULTIVATION_TIER_I18N[tierId] || CULTIVATION_TIER_I18N.khach).desc[getTempleLang()];
}

export const GIFT_CATALOG_I18N: Record<string, Record<TempleLang, string>> = {
  money: { vi: 'Tiền mặt', en: 'Cash', id: 'Uang Tunai' },
  lixi_red: {
    vi: 'Bao Lì Xì Đỏ (tối đa 2 triệu)',
    en: 'Red Lucky Envelope (up to 2M)',
    id: 'Angpao Merah (maks 2 jt)',
  },
  lixi_gold: {
    vi: 'Bao Lì Xì Vàng (tối đa 5 triệu)',
    en: 'Gold Lucky Envelope (up to 5M)',
    id: 'Angpao Emas (maks 5 jt)',
  },
  lixi_jade: {
    vi: 'Bao Lì Xì Ngọc (tối đa 10 triệu)',
    en: 'Jade Lucky Envelope (up to 10M)',
    id: 'Angpao Giok (maks 10 jt)',
  },
};

export function giftLabel(item: string): string {
  const row = GIFT_CATALOG_I18N[item];
  return row ? row[getTempleLang()] : item;
}

export const PRAYER_OPTIONS_I18N: Record<TempleLang, string[]> = {
  vi: [
    'Cầu bình an',
    'Cầu tiệm đông khách',
    'Cầu gia đình mạnh khoẻ',
    'Cầu thi đỗ',
    'Cầu buôn may bán đắt',
    'Cầu mưa thuận gió hoà',
  ],
  en: [
    'Pray for peace',
    'Pray for a busy shop',
    'Pray for family health',
    'Pray for exam success',
    'Pray for brisk business',
    'Pray for fair weather',
  ],
  id: [
    'Doa ketenangan & damai',
    'Doa toko ramai pelanggan',
    'Doa kesehatan keluarga',
    'Doa lulus ujian',
    'Doa dagangan laris manis',
    'Doa cuaca cerah bersahabat',
  ],
};

export const PRAYER_NPC_I18N: Record<TempleLang, string[]> = {
  vi: [
    'Cầu cho xoài lắc bán hết veo trong ngày',
    'Cầu khách đặt sinh tố sầu riêng tới tấp',
    'Cầu giờ cao điểm khách vui vẻ không giục',
    'Cầu trái cây nhập chợ sáng tươi ngon hết ý',
    'Cầu mấy chậu cây xanh trước tiệm luôn tốt tươi',
    'Cầu cả tuần doanh thu kỷ lục mới',
    'Cầu cối xay sinh tố chạy êm ru cả ngày',
    'Cầu khách quen ghé tiệm rủ thêm bạn bè',
    'Cầu chiều nay trúng số kiến thiết',
    'Cầu nhân viên đi làm đúng giờ, vui vẻ',
    'Cầu bình an cho Boss thú cưng ở tiệm',
    'Cầu đơn App LẹLẹ & Zalo nổ ting ting liên tục',
  ],
  en: [
    'May shaken mango sell out completely today',
    'May durian smoothie orders pour in non-stop',
    'May rush-hour customers smile and stay patient',
    'May morning market fruit arrive super fresh',
    'May the potted plants outside stay lush and green',
    'May this week break a brand-new revenue record',
    'May the blender run smooth and quiet all day',
    'May regulars bring all their friends along',
    'May tonight’s lottery ticket hit the jackpot',
    'May the staff arrive on time with bright smiles',
    'May our shop pet stay happy and healthy',
    'May delivery app orders chime non-stop all day',
  ],
  id: [
    'Semoga mangga kocok ludes terjual hari ini',
    'Semoga pesanan jus durian datang bertubi-tubi',
    'Semoga pembeli di jam sibuk tetap ramah dan sabar',
    'Semoga buah pasar pagi selalu segar dan manis',
    'Semoga tanaman di depan toko tumbuh subur',
    'Semoga omzet minggu ini memecahkan rekor baru',
    'Semoga blender menyala halus sepanjang hari',
    'Semoga pelanggan setia mengajak teman-temannya',
    'Semoga sore ini menang undian berhadiah',
    'Semoga karyawan datang tepat waktu dan ceria',
    'Semoga hewan peliharaan toko selalu sehat',
    'Semoga pesanan aplikasi berbunyi terus tanpa henti',
  ],
};

/* ---------- Texts for TempleIntro & TempleFun (exposed to src/templeBundle.js) ---------- */
export const TEMPLE_BUNDLE_I18N = {
  introTitle: () => t3('CHÙA TÂM AN', 'TAM AN TEMPLE', 'KUIL TAM AN'),
  introLines: () =>
    t3(
      ['Thắp nén tâm hương', 'Gác lại bụi trần', 'Lắng nghe tiếng chuông', 'Tâm an thì tiệm cũng an'],
      ['Light a stick of mindful incense', 'Leave worldly bustle behind', 'Listen to the temple bell', 'Peace of mind brings peace to your shop'],
      ['Nyalakan dupa ketenangan', 'Tinggalkan penat sejenak', 'Dengarkan gema lonceng kuil', 'Hati tenang, toko pun tenteram'],
    ),
  fun: () => {
    const lang = getTempleLang();
    if (lang === 'en') {
      return {
        abbot: [
          'Amitabha Buddha',
          'A calm mind keeps the fruit stall thriving',
          'Overcharge less, suffer less, dear patron',
          'Giving much is good; giving steadily is better',
          'Wealth lies in the heart; crowds come for sweet fruit',
          'Going vegetarian does not mean living on sour mango',
          'Let go of attachments… except the shaken mango basket',
          'Leave frustration outside; bring only incense inside',
          'Busy days and quiet days are both karmic ties',
          'Remember to stock fresh fruit when you return',
        ],
        monk: [
          'Amitabha Buddha',
          'Tapped the wooden fish all morning, my wrist is sore',
          'Master forbade dozing off… yet the rhythm is so soothing',
          'Sweet bean soup this afternoon—stay for a bowl!',
          'The temple cat swiped another banana…',
          'Sit up straight for proper meditation, dear patron',
          'Weighing fruit all morning gave me great drum tempo',
        ],
        anon: [
          'Amitabha Buddha',
          'Namo Amitabha Buddha',
          'Greetings, fellow patron',
          'Is your fruit shop busy today?',
          'Shhh, meditating right now',
          'Stopping by to lighten the mind',
          'Heard the fortune sticks here are super accurate',
          'Oh, you run a fruit shop too?',
        ],
        gecko: [
          'do not rush sales today',
          'a rush of customers is coming soon',
          'remember to wipe the fruit chiller clean',
          'cover the fruit display when back at the shop',
          'a loyal regular is about to return',
          'green mango stock is running low',
          'smile more often today',
        ],
        dilac: [
          'Ho ho ho! My belly holds the whole world',
          'Ho ho! Keep smiling and customers will flock in',
          'Rubbing my belly brings joy—earning cash is still on you!',
          'Ho ho! Worry less, laugh more',
        ],
        secretToastPrefix: 'Temple Secret',
        zenFloat: 'Inner Peace',
        zenSecretDesc: 'Meditated quietly long enough to make the Buddha smile.',
        catYield: 'Meow! (making room)',
        catWoken: 'Meow? (woken up)',
        catLines: ['Meow~', 'Meow meow', 'Purr purr…', 'Temple cats eat vegan… except fish'],
        catPurr: 'Purrrr… (so comfy!)',
        catSecretDesc: 'Petted the temple cat until it purred happily.',
        geckoTap: 'Tsk!',
        geckoTailFeed: 'The gecko dropped its tail and bolted!',
        geckoSecretDesc: 'Startled the gecko until it dropped its tail.',
        dilacWake: 'Ho… who is there? I was not sleeping!',
        dilacHoho: 'Ho ho',
        dilacSecretDesc: 'Rubbed Maitreya’s belly until he burst into laughter.',
        tieuWake: 'Oh… I’m awake now',
        tieuEyes: 'See no evil… just a tiny peek',
        tieuEars: 'Hear no evil… huh, who called me?',
        tieuMouth: 'Mmm-mmm…! (not speaking)',
        tieuCombo: (sex: string) =>
          'See no evil, hear no evil, speak no evil… yet our patron is so ' + (sex === 'f' ? 'pretty' : 'handsome') + '!',
        tieuSecretDesc: 'Tapped the three little monks in order from left to right.',
        buddhaTapWarn: 'Dear patron, the Buddha statue is not a touchscreen!',
        buddhaTapSecretDesc: 'Tapped the Buddha statue repeatedly until the Abbot spoke up.',
        cdMo: 'Even the wooden fish needs a breather, dear patron',
        cdBell: 'The bell is still echoing, please wait a moment',
        cdOther: 'Easy now, cultivation takes patience',
        patienceSecretDesc: 'Tapped repeatedly while an action was still on cooldown.',
        vesoLabel: 'Lottery Seller',
        veso1: 'Lottery tickets! Hit the jackpot and donate to the temple!',
        veso2: 'Dear patron, the temple does not check lottery numbers',
        veso3: 'Oh… then let me draw a fortune stick for luck',
        veso4: 'Amitabha…',
        shipperLabel: 'Delivery Rider',
        shipper1: 'Excuse me, who ordered 2 combos of fried chicken?',
        shipper2: 'This is a vegetarian temple, my child',
        shipper3: 'Uh… can I just offer them at the altar then?',
        shipper4: 'Take them back right now!',
        phoneRing: '♪ Ring ring ring ♪',
        phoneLines: [
          'Hello, I’m at the temple… 5 durian smoothies? Coming right up!',
          'Hello, is that my shop… the customer wants extra chili salt?',
          'Hello… no insurance today, I’m praying at the temple!',
        ],
        phoneShush: 'Shhh!',
        phoneSorry: 'Sorry! Silencing my phone right away',
        dozeLines: [
          'Huh… is it my turn to weigh fruit?',
          'What? I wasn’t sleeping—I entered deep samadhi!',
          'Oh… I meditated a little too deeply',
        ],
        abbotAhem: 'Ahem!',
        catStealFeed: 'The temple cat just swiped a banana from the altar tray!',
        catStealScold: 'Kitty! Those are altar offerings!',
        dilacSleepy: 'Ho ho… feeling so sleepy',
        tieuPeekEyes: 'Just a tiny peek…',
        tieuPeekEars: 'Yaaawn…',
        tieuPeekMouth: 'Hehe',
        geckoClick: 'Tsk tsk!',
        geckoFeedPrefix: 'Gecko clicked its tongue: ',
        monkWakeClick: [
          'Amitabha! I wasn’t sleeping—I was in deep meditation!',
          'Huh… who called me? I’ve been awake the whole time!',
        ],
        monkWakeAuto: 'Yes Master! I wasn’t napping, just deep in samadhi…',
        wakeSecretDesc: 'Woke up Monk Minh Tinh while he was nodding off.',
        nightSecretDesc: 'Visited the temple at midnight (23:00–01:00 VN) amidst glowing fireflies.',
        catName: 'Temple Cat',
      };
    }
    if (lang === 'id') {
      return {
        abbot: [
          'Amitabha Buddha',
          'Hati tenang membuat lapak buah tetap laris',
          'Kurangi pasang harga tinggi, kurangi derita',
          'Berdana banyak itu baik; rutin jauh lebih baik',
          'Kaya miskin di hati, toko ramai karena buah manis',
          'Vegetarian bukan berarti makan mangga muda tiap hari',
          'Lepaskan kemelekatan… kecuali keranjang mangga kocok',
          'Jangan bawa emosi ke kuil, cukup bawa dupa',
          'Ramai atau sepi, semua adalah jodoh karma',
          'Pulang nanti jangan lupa stok buah segar ya',
        ],
        monk: [
          'Amitabha Buddha',
          'Mengetuk mokugyo sejak pagi, tanganku pegal',
          'Guru melarang mengantuk… tapi iramanya menenangkan',
          'Sore ini ada bubur kacang hijau, mampir makan ya',
          'Kucing kuil mencuri pisang lagi…',
          'Duduk tegak agar meditasi makin khusyuk',
          'Terbiasa menimbang buah, ketukan mokugyo jadi pas!',
        ],
        anon: [
          'Amitabha Buddha',
          'Namo Amitabha Buddha',
          'Salam sejahtera, tuan toko',
          'Apakah toko buahmu ramai hari ini?',
          'Ssst, sedang bermeditasi',
          'Ke kuil biar hati terasa ringan',
          'Katanya ramalan bambu di sini sangat jitu',
          'Eh, kamu juga jualan buah ya?',
        ],
        gecko: [
          'jangan terburu-buru berdagang hari ini',
          'sebentar lagi toko akan ramai pembeli',
          'jangan lupa bersihkan lemari pendingin buah',
          'tutup etalase buah saat pulang ke toko',
          'pelanggan setia akan segera kembali',
          'stok mangga muda hampir habis',
          'hari ini perbanyak senyum ya',
        ],
        dilac: [
          'Ho ho ho! Perutku menampung seluruh dunia',
          'Ho ho! Tersenyumlah agar toko ramai pembeli',
          'Elus perut bikin senang, tapi cari uang tetap usaha sendiri ya!',
          'Ho ho! Kurangi cemas, perbanyak tawa',
        ],
        secretToastPrefix: 'Rahasia Kuil',
        zenFloat: 'Hati Damai',
        zenSecretDesc: 'Bermeditasi tenang cukup lama hingga patung Buddha tersenyum.',
        catYield: 'Meong! (geser tempat)',
        catWoken: 'Meong? (terbangun)',
        catLines: ['Meong~', 'Meong meong', 'Purr purr…', 'Kucing kuil juga vegetarian… kecuali ikan'],
        catPurr: 'Purrrr… (nyaman sekali)',
        catSecretDesc: 'Mengelus kucing kuil sampai ia mendengkur senang.',
        geckoTap: 'Cek!',
        geckoTailFeed: 'Cicak memutus ekornya lalu kabur!',
        geckoSecretDesc: 'Mengagetkan cicak sampai ia memutus ekornya.',
        dilacWake: 'Ho… siapa itu? Aku tidak tidur kok',
        dilacHoho: 'Ho ho',
        dilacSecretDesc: 'Mengelus perut Buddha Maitreya sampai tertawa lepas.',
        tieuWake: 'Eh… aku sudah bangun',
        tieuEyes: 'Tidak melihat… cuma mengintip sedikit',
        tieuEars: 'Tidak mendengar… eh siapa memanggil?',
        tieuMouth: 'Mmm-mmm…! (tidak bicara)',
        tieuCombo: (sex: string) =>
          'Tidak melihat, tidak mendengar, tidak bicara… tapi tuan toko ini ' + (sex === 'f' ? 'cantik' : 'tampan') + ' sekali!',
        tieuSecretDesc: 'Mengetuk ketiga biksu cilik berurutan dari kiri ke kanan.',
        buddhaTapWarn: 'Tuan toko, patung Buddha bukan layar sentuh ya!',
        buddhaTapSecretDesc: 'Mengetuk patung Buddha berkali-kali sampai Kepala Kuil menegur.',
        cdMo: 'Mokugyo juga butuh istirahat, tuan toko',
        cdBell: 'Lonceng masih bergema, tunggu sebentar ya',
        cdOther: 'Pelan-pelan saja, berlatih butuh kesabaran',
        patienceSecretDesc: 'Menekan berkali-kali saat aksi masih masa tunggu.',
        vesoLabel: 'Penjual Lotre',
        veso1: 'Tiket lotre! Menang jackpot lalu berdana ke kuil ya!',
        veso2: 'Tuan toko, kuil tidak mengecek nomor lotre',
        veso3: 'Baik… kalau begitu aku tarik undi ramalan saja',
        veso4: 'Amitabha…',
        shipperLabel: 'Kurir Antar',
        shipper1: 'Permisi, pesanan 2 paket ayam goreng punya siapa ya?',
        shipper2: 'Kuil ini vegetarian, nak',
        shipper3: 'Oh… boleh kupersembahkan di altar saja?',
        shipper4: 'Bawa pulang sekarang juga!',
        phoneRing: '♪ Kring kring kring ♪',
        phoneLines: [
          'Halo, aku lagi di kuil… pesan 5 jus durian? Siap meluncur!',
          'Halo, tokoku ya… pembeli minta tambah garam cabai?',
          'Halo… tidak beli asuransi dulu, sedang sembahyang di kuil!',
        ],
        phoneShush: 'Ssst!',
        phoneSorry: 'Maaf! Langsung kumatikan deringnya',
        dozeLines: [
          'Eh… sudah giliranku menimbang buah?',
          'Ha? Aku tidak tidur, aku sedang samadhi mendalam!',
          'Oh… meditasiku tadi terlalu dalam',
        ],
        abbotAhem: 'Ehem!',
        catStealFeed: 'Kucing kuil baru saja mengambil pisang dari nampan persembahan!',
        catStealScold: 'Meong! Itu barang persembahan lho!',
        dilacSleepy: 'Ho ho… mengantuk sekali',
        tieuPeekEyes: 'Mengintip sedikit saja…',
        tieuPeekEars: 'Huaaah… (menguap)',
        tieuPeekMouth: 'Hihi',
        geckoClick: 'Cek cek!',
        geckoFeedPrefix: 'Cicak berdecak: ',
        monkWakeClick: [
          'Amitabha! Aku tidak tidur, aku sedang meditasi mendalam!',
          'Ha… siapa memanggil? Aku bangun dari tadi kok!',
        ],
        monkWakeAuto: 'Baik Guru! Aku tidak tidur, hanya sedang samadhi…',
        wakeSecretDesc: 'Membangunkan Biksu Minh Tinh yang sedang terkantuk.',
        nightSecretDesc: 'Mengunjungi kuil tengah malam (23:00–01:00 WIB) ditemani kunang-kunang.',
        catName: 'Kucing Kuil',
      };
    }
    return {
      abbot: [
        'A Di Đà Phật',
        'Tâm tĩnh thì sạp không ế',
        'Thí chủ bớt hét giá, bớt khổ',
        'Cúng nhiều là tốt, cúng đều còn tốt hơn',
        'Giàu nghèo do tâm, còn sạp đông do trái ngọt',
        'Ăn chay không phải gặm xoài xanh trừ cơm đâu nha',
        'Buông bỏ đi con… trừ rổ xoài lắc',
        'Đừng mang bực bội vào chùa, mang nhang vào thôi',
        'Khách đông hay vắng cũng là duyên',
        'Thí chủ về nhớ nhập trái cây tươi ngon',
      ],
      monk: [
        'A Di Đà Phật',
        'Gõ mõ cả sáng, tay muốn rụng rồi',
        'Thầy dặn không được ngủ gật… mà mõ êm quá',
        'Chiều nay chùa có chè đậu, ở lại ăn nha',
        'Mèo chùa lại thó chuối nữa rồi…',
        'Thí chủ ngồi thẳng lưng mới thiền ngon',
        'Sáng con cân ký quen tay, gõ mõ cũng chuẩn nhịp lắm',
      ],
      anon: [
        'A Di Đà Phật',
        'Nam mô A Di Đà Phật',
        'Chào thí chủ',
        'Tiệm thí chủ đông khách không?',
        'Suỵt, đang thiền',
        'Đi chùa cho nhẹ lòng thôi',
        'Nghe nói xin xăm ở đây linh lắm',
        'Ủa thí chủ cũng bán trái cây hả?',
      ],
      gecko: [
        'hôm nay đừng buôn vội',
        'tiệm sắp đông khách',
        'tủ mát nhớ lau sạch sẽ',
        'về tiệm nhớ đậy tủ trái cây',
        'sắp có khách quen quay lại',
        'xoài keo trong kho sắp hết',
        'hôm nay nên cười nhiều hơn',
      ],
      dilac: [
        'Hô hô hô! Bụng ta chứa cả thiên hạ',
        'Hô hô! Cười lên cho tiệm đông khách',
        'Xoa bụng thì vui, còn tiền thì tự kiếm nha thí chủ',
        'Hô hô! Bớt lo, thêm cười',
      ],
      secretToastPrefix: 'Bí mật chùa',
      zenFloat: 'Tâm an',
      zenSecretDesc: 'Ngồi thiền yên lặng thật lâu, tượng Phật mỉm cười.',
      catYield: 'Meo! (nhường chỗ)',
      catWoken: 'Meo? (bị đánh thức)',
      catLines: ['Meo~', 'Meo meo', 'Rừ rừ…', 'Mèo chùa cũng ăn chay… trừ cá'],
      catPurr: 'Rừ rừ rừ… (sướng quá)',
      catSecretDesc: 'Vuốt ve mèo chùa tới khi nó rừ rừ.',
      geckoTap: 'Tắc!',
      geckoTailFeed: 'Thạch sùng bỏ đuôi chạy mất!',
      geckoSecretDesc: 'Doạ thạch sùng tới mức nó bỏ đuôi chạy.',
      dilacWake: 'Hô… ai vậy? Ta có ngủ đâu',
      dilacHoho: 'Hô hô',
      dilacSecretDesc: 'Xoa bụng tượng Di Lặc tới khi ngài cười lớn.',
      tieuWake: 'Ơ… con thức rồi',
      tieuEyes: 'Không thấy… mà hé một tí',
      tieuEars: 'Không nghe… ủa ai gọi con?',
      tieuMouth: 'Ưm ưm…! (không nói)',
      tieuCombo: (sex: string) =>
        'Không thấy, không nghe, không nói… nhưng thấy thí chủ ' + (sex === 'f' ? 'xinh gái' : 'đẹp trai') + ' quá!',
      tieuSecretDesc: 'Chạm lần lượt ba chú tiểu từ trái qua phải.',
      buddhaTapWarn: 'Thí chủ ơi, tượng Phật không phải màn hình cảm ứng đâu',
      buddhaTapSecretDesc: 'Chạm tượng Phật liên tục, sư trụ trì phải nhắc.',
      cdMo: 'Mõ cũng cần nghỉ mệt đó thí chủ',
      cdBell: 'Chuông còn ngân, thí chủ đợi chút',
      cdOther: 'Từ từ thôi thí chủ, tu là phải kiên nhẫn',
      patienceSecretDesc: 'Bấm liên tục khi hành động đang hồi.',
      vesoLabel: 'Cô bán vé số',
      veso1: 'Vé số đây! Trúng độc đắc về cúng chùa nè!',
      veso2: 'Thí chủ ơi, chùa không có dò số',
      veso3: 'Dạ… vậy cho con xin quẻ xăm coi hên không',
      veso4: 'A Di Đà Phật…',
      shipperLabel: 'Shipper',
      shipper1: 'Anh chị ơi, đơn gà rán 2 phần của ai ạ?',
      shipper2: 'Chùa ăn chay con ơi',
      shipper3: 'Dạ… vậy để con cúng dường luôn được không?',
      shipper4: 'Mang về đi con!',
      phoneRing: '♪ Reng reng reng ♪',
      phoneLines: [
        'Alo, tui đang ở chùa nè… đơn 5 ly sinh tố sầu riêng hả? Làm liền!',
        'Alo, tiệm tui đó hả… khách đòi thêm muối ớt hả?',
        'Alo… không mua bảo hiểm đâu, đang lễ Phật nha!',
      ],
      phoneShush: 'Suỵt!',
      phoneSorry: 'Dạ con xin lỗi, con tắt chuông liền',
      dozeLines: [
        'Ủa… tới lượt con cân ký chưa?',
        'Hả? Con đâu có ngủ, con đang nhập định!',
        'Ơ… nãy giờ con thiền sâu quá',
      ],
      abbotAhem: 'E hèm!',
      catStealFeed: 'Mèo chùa vừa thó một quả chuối trên mâm!',
      catStealScold: 'Mèo! Đồ cúng đó nha!',
      dilacSleepy: 'Hô hô… buồn ngủ quá',
      tieuPeekEyes: 'Hé một tí thôi…',
      tieuPeekEars: 'Ưaaa… (ngáp)',
      tieuPeekMouth: 'Hihi',
      geckoClick: 'Tặc tặc!',
      geckoFeedPrefix: 'Thạch sùng tặc lưỡi: ',
      monkWakeClick: [
        'Mô Phật! Con đâu có ngủ, con đang thiền sâu!',
        'Hả… ai kêu con? Con thức nãy giờ mà!',
      ],
      monkWakeAuto: 'Dạ! Con đâu có ngủ, con đang nhập định…',
      wakeSecretDesc: 'Đánh thức sư Minh Tịnh đang ngủ gật.',
      nightSecretDesc: 'Ghé chùa vào giờ Tý, đom đóm bay đầy chùa.',
      catName: 'Mèo Chùa',
    };
  },
};

if (typeof window !== 'undefined') {
  (window as any).__TTC_TEMPLE_I18N = TEMPLE_BUNDLE_I18N;
}

export const T = {
  templeName: () => t3('Chùa Tâm An', 'Tam An Temple', 'Kuil Tam An'),
  templeNameUpper: () => t3('CHÙA TÂM AN', 'TAM AN TEMPLE', 'KUIL TAM AN'),
  defaultOwner: () => t3('Chủ Tiệm Trái Cây', 'Fruit Shop Owner', 'Pemilik Toko Buah'),
  defaultPatron: () => t3('Thí chủ', 'Patron', 'Umat'),
  abbotNpc: () => t3('Sư trụ trì', 'Head Abbot', 'Kepala Kuil'),
  monkNpc: () => t3('Sư Minh Tịnh', 'Monk Minh Tinh', 'Biksu Minh Tinh'),
  anonLabel: () => t3('Phật tử', 'Visitor', 'Pengunjung'),
  amitabha: () => t3('A Di Đà Phật', 'Amitabha Buddha', 'Amitabha Buddha'),
  giftMessage: (src: string) =>
    t3(
      `Lộc từ ${src} · Chúc tiệm trái cây buôn may bán đắt!`,
      `Blessing from ${src} · Wishing your fruit shop booming sales!`,
      `Berkah dari ${src} · Semoga toko buahmu laris manis!`,
    ),
  locBag: () => t3('Túi Lộc', 'Lucky Pouch', 'Kantong Berkah'),
  fortuneSource: (name: string) => t3(`Quẻ ${name}`, `Fortune: ${name}`, `Ramalan ${name}`),
  secretTitle: () => t3('Ngộ Đạo Tâm An', 'Tam An Enlightenment', 'Pencerahan Tam An'),

  // Hub button
  hubTitle: () =>
    t3(
      'Đi Chùa Tâm An — Cúng dường, Xin xăm, Xây chùa, Ngồi thiền',
      'Visit Tam An Temple — Offerings, Fortune Sticks, Temple Build, Meditation',
      'Kunjungi Kuil Tam An — Persembahan, Ramalan, Bangun Kuil, Meditasi',
    ),
  hubSub: () => t3('Đi chùa · Xin xăm', 'Temple · Fortune', 'Kuil · Ramalan'),
  hubDotLabel: (turns: number) => t3(`${turns} XĂM`, `${turns} LOT`, `${turns} UNDI`),
  hubDotDefault: () => t3('LỘC', 'LUCK', 'HOKI'),

  // HUD & Scene
  backToShop: () => t3('Về tiệm', 'Shop', 'Toko'),
  backToShopAria: () => t3('Rời chùa về tiệm', 'Leave temple and return to shop', 'Keluar kuil kembali ke toko'),
  hudMoneyTitle: () => t3('Tiền tiệm', 'Shop cash', 'Kas toko'),
  hudMeritTitle: () => t3('Công đức tuần', 'Weekly merit', 'Pahala mingguan'),
  hudOnlineTitle: () => t3('Chủ tiệm đang lễ', 'Shop owners praying', 'Pemilik toko di kuil'),
  hudOnlineSuffix: () => t3(' đang lễ', ' here', ' di sini'),
  soundAria: () => t3('Bật/tắt âm thanh chùa', 'Toggle temple sound effects', 'Aktifkan/matikan suara kuil'),
  soundTitle: () => t3('Âm thanh', 'Sound', 'Suara'),
  musicAria: () => t3('Bật/tắt nhạc nền chùa', 'Toggle temple background music', 'Aktifkan/matikan musik kuil'),
  musicTitle: () => t3('Nhạc nền', 'Music', 'Musik'),
  helpAria: () => t3('Hướng dẫn đi chùa', 'Temple guide', 'Panduan kuil'),
  helpTitle: () => t3('Hướng dẫn', 'Guide', 'Panduan'),
  canvasAria: () =>
    t3(
      'Chánh điện Chùa Tâm An: chạm chỗ trống để đi, chạm bồ đoàn để ngồi thiền',
      'Tam An Temple Main Hall: tap open floor to walk, tap a cushion to meditate',
      'Aula Utama Kuil Tam An: ketuk lantai untuk berjalan, ketuk bantal untuk meditasi',
    ),
  enteringTemple: () => t3('Đang vào chùa…', 'Entering temple…', 'Memasuki kuil…'),
  closeBtnAria: () => t3('Đóng', 'Close', 'Tutup'),
  emotesAria: () => t3('Hành động trong chùa', 'Temple actions', 'Aksi di kuil'),
  sitLabel: () => t3('Ngồi thiền', 'Meditate', 'Meditasi'),
  hideNamesLabel: () => t3('Ẩn tên', 'Hide names', 'Sembunyi'),
  showNamesLabel: () => t3('Hiện tên', 'Show names', 'Tampilkan'),
  hideNamesAria: (hidden: boolean) =>
    hidden
      ? t3('Hiện tên người chơi khác', 'Show other players’ names', 'Tampilkan nama pemain lain')
      : t3('Ẩn tên người chơi khác', 'Hide other players’ names', 'Sembunyikan nama pemain lain'),
  hideNamesTitle: (hidden: boolean) =>
    hidden
      ? t3('Đang ẩn tên người khác (bấm để hiện)', 'Other names hidden (tap to show)', 'Nama pemain lain disembunyikan (ketuk untuk tampilkan)')
      : t3('Ẩn tên người chơi khác', 'Hide other players’ names', 'Sembunyikan nama pemain lain'),
  hideNamesFeed: (hidden: boolean) =>
    hidden
      ? t3('Đã ẩn tên người chơi khác', 'Hidden other players’ names', 'Nama pemain lain disembunyikan')
      : t3('Đã hiện tên người chơi khác', 'Showing other players’ names', 'Nama pemain lain ditampilkan'),
  viewBtnLabel: () => t3('Ẩn/Hiện', 'Display', 'Tampilan'),
  viewBtnTitle: () => t3('Tùy chọn ẩn/hiện trong sân chùa', 'Courtyard display options', 'Opsi tampilan halaman kuil'),
  viewOptNames: () => t3('Ẩn tên người chơi', 'Hide player names', 'Sembunyikan nama'),
  viewOptPrayers: () => t3('Ẩn lời cầu nguyện', 'Hide prayers', 'Sembunyikan doa'),
  viewOptNpc: () => t3('Ẩn câu nói NPC', 'Hide NPC lines', 'Sembunyikan dialog NPC'),
  hidePrayersFeed: (hidden: boolean) =>
    hidden
      ? t3('Đã ẩn lời cầu nguyện', 'Hidden prayer bubbles', 'Doa disembunyikan')
      : t3('Đã hiện lời cầu nguyện', 'Showing prayer bubbles', 'Doa ditampilkan'),
  hideNpcFeed: (hidden: boolean) =>
    hidden
      ? t3('Đã ẩn câu nói NPC', 'Hidden NPC speech bubbles', 'Dialog NPC disembunyikan')
      : t3('Đã hiện câu nói NPC', 'Showing NPC speech bubbles', 'Dialog NPC ditampilkan'),
  zenLeftText: (mins: number) =>
    t3(`Thiền hôm nay còn ${mins} phút`, `Meditation left today: ${mins} min`, `Sisa meditasi hari ini: ${mins} mnt`),
  welcomeFeed: () =>
    t3(
      'Chào mừng tới Chùa Tâm An · chạm bồ đoàn để ngồi thiền',
      'Welcome to Tam An Temple · tap a cushion to meditate',
      'Selamat datang di Kuil Tam An · ketuk bantal untuk bermeditasi',
    ),
  meritFloat: (n: number) => t3(`+${fmtTempleNum(n)} công đức`, `+${fmtTempleNum(n)} merit`, `+${fmtTempleNum(n)} pahala`),
  meritWord: () => t3('công đức', 'merit', 'pahala'),
  loading: () => t3('Đang tải…', 'Loading…', 'Memuat…'),
  outOfTurns: () => t3('Hết lượt', 'Done', 'Habis'),

  // Tabs & Sheet Headers
  tabOffer: () => t3('Cúng dường', 'Offerings', 'Persembahan'),
  tabXam: () => t3('Xin xăm', 'Fortune', 'Ramalan'),
  tabBuild: () => t3('Xây chùa', 'Build', 'Bangun'),
  tabTier: () => t3('Cấp bậc', 'Ranks', 'Tingkat'),
  tabRank: () => t3('Xếp hạng', 'Board', 'Peringkat'),

  sheetOfferTitle: () => t3('Cúng dường', 'Temple Offerings', 'Persembahan'),
  sheetOfferSub: (today: number, week: number) =>
    t3(
      `Công đức hôm nay ${fmtTempleNum(today)} · tuần ${fmtTempleNum(week)}`,
      `Merit today ${fmtTempleNum(today)} · week ${fmtTempleNum(week)}`,
      `Pahala hari ini ${fmtTempleNum(today)} · minggu ${fmtTempleNum(week)}`,
    ),
  sheetXamTitle: () => t3('Xin xăm', 'Fortune Sticks', 'Tarik Ramalan'),
  sheetXamSub: (turns: number) =>
    t3(`Còn ${turns} lượt hôm nay`, `${turns} draw${turns === 1 ? '' : 's'} left today`, `Sisa ${turns} kesempatan hari ini`),
  sheetBuildTitle: () => t3('Xây Chùa Tâm An', 'Build Tam An Temple', 'Bangun Kuil Tam An'),
  sheetBuildSub: () =>
    t3(
      'Cả server cùng góp, xong là cùng nhận quà',
      'Server-wide construction — everyone receives rewards on completion',
      'Pembangunan bersama server — selesai, semua dapat hadiah',
    ),
  sheetTierTitle: () => t3('Cấp bậc tu tập', 'Cultivation Ranks', 'Tingkatan Latihan'),
  sheetTierSub: () =>
    t3(
      'Đồ tu mặc trong chùa · về tiệm lại mặc đồ thường',
      'Robes worn in temple · back to shop attire outside',
      'Jubah dipakai di kuil · kembali ke pakaian biasa di toko',
    ),
  sheetRankTitle: () => t3('Bảng công đức', 'Merit Leaderboard', 'Papan Pahala'),
  sheetRankSub: () =>
    t3(
      'Tuần reset Thứ Hai 00:00 (giờ VN)',
      'Weekly resets Monday 00:00 (GMT+7)',
      'Mingguan reset Senin 00:00 (WIB)',
    ),

  // Backend / UI Errors & Notices
  errUnknown: () => t3('Không rõ yêu cầu.', 'Unknown request.', 'Permintaan tidak dikenal.'),
  errClosed: () => t3('Chùa Tâm An đang tạm đóng.', 'Tam An Temple is temporarily closed.', 'Kuil Tam An sedang tutup sementara.'),
  errCannotEnter: () => t3('Không vào được chùa.', 'Unable to enter the temple.', 'Tidak dapat memasuki kuil.'),
  errLockedLevel: (lv: number) =>
    t3(`Chùa Tâm An mở ở cấp tiệm ${lv}.`, `Tam An Temple unlocks at Shop Level ${lv}.`, `Kuil Tam An terbuka di Level Toko ${lv}.`),
  errNeedLogin: () =>
    t3(
      'Vui lòng đăng nhập tài khoản để vào Chùa Tâm An.',
      'Please sign in to your account to enter Tam An Temple.',
      'Silakan masuk ke akun untuk memasuki Kuil Tam An.',
    ),
  errInvalidAct: () => t3('Hành động không hợp lệ.', 'Invalid action.', 'Aksi tidak valid.'),
  errActMaxed: () => t3('Hôm nay đã làm đủ lượt hành động này rồi.', 'Daily limit reached for this action.', 'Batas harian untuk aksi ini sudah tercapai.'),
  errActCd: () => t3('Hành động đang hồi chiêu.', 'This action is cooling down.', 'Aksi ini masih masa tunggu.'),
  errInvalidOffer: () => t3('Lễ vật không hợp lệ.', 'Invalid offering.', 'Persembahan tidak valid.'),
  errOfferLv: (lv: number) =>
    t3(`Cần cấp tiệm ${lv} để cúng lễ này.`, `Requires Shop Level ${lv} for this offering.`, `Butuh Level Toko ${lv} untuk persembahan ini.`),
  errOfferMaxed: () => t3('Hôm nay đã cúng hết lượt lễ này.', 'Daily limit reached for this offering.', 'Batas harian persembahan ini sudah habis.'),
  errOfferCd: () => t3('Lễ này đang trong thời gian chờ.', 'This offering is cooling down.', 'Persembahan ini masih masa tunggu.'),
  errNotEnoughMoney: () => t3('Không đủ tiền mặt trong tiệm.', 'Not enough shop cash.', 'Uang tunai toko tidak cukup.'),
  errSpendFailed: () => t3('Không trừ được tiền trong tiệm.', 'Could not deduct shop cash.', 'Gagal memotong uang toko.'),
  errNoFortuneTurn: () => t3('Đã hết lượt xin xăm hôm nay.', 'No fortune draws left today.', 'Kesempatan ramalan hari ini habis.'),
  errDonateLv: (lv: number) =>
    t3(`Cần cấp tiệm ${lv} để góp quỹ.`, `Requires Shop Level ${lv} to donate.`, `Butuh Level Toko ${lv} untuk berdonasi.`),
  errDonateInvalid: () => t3('Số tiền góp không hợp lệ.', 'Invalid donation amount.', 'Jumlah donasi tidak valid.'),
  errAllStagesDone: () => t3('Tất cả hạng mục đã hoàn thành.', 'All construction stages are complete.', 'Semua tahap pembangunan sudah selesai.'),
  errSecretInvalid: () => t3('Bí mật không tồn tại.', 'Secret does not exist.', 'Rahasia tidak ditemukan.'),
  errSecretBusy: () => t3('Đang xử lý nhận thưởng Ngộ Đạo Tâm An.', 'Processing Enlightenment reward claim.', 'Sedang memproses klaim hadiah Pencerahan.'),
  errSecretNeedAll: () => t3('Chưa tìm đủ 9 bí mật của chùa.', 'All 9 temple secrets must be found first.', 'Harus menemukan 9 rahasia kuil terlebih dahulu.'),
  errSecretClaimed: () => t3('Bạn đã nhận thưởng Ngộ Đạo Tâm An rồi.', 'You already claimed the Enlightenment reward.', 'Kamu sudah mengklaim hadiah Pencerahan.'),
  errNetworkRetry: () =>
    t3(
      'Mạng không ổn định, vui lòng bấm nhận thưởng lại sau vài giây.',
      'Unstable connection—please try claiming again in a few seconds.',
      'Koneksi kurang stabil, silakan klaim lagi beberapa detik lagi.',
    ),
  errSpotTaken: () => t3('Chỗ đó đang có người, thử lại sau nhé', 'That spot is occupied, try again shortly', 'Tempat itu sedang terisi, coba lagi nanti'),
  errSeatTaken: () => t3('Chỗ này có người rồi', 'This spot is already taken', 'Tempat ini sudah terisi'),
  errAbbotSeat: () =>
    t3(
      'Ghế trụ trì dành cho người đứng đầu công đức tuần (đủ 1.000.000 công đức).',
      'The Abbot seat is reserved for Weekly Rank #1 (with at least 1,000,000 total merit).',
      'Kursi Kepala Kuil khusus Peringkat #1 mingguan (minimal 1.000.000 pahala total).',
    ),
  errActFail: () => t3('Chưa làm được, thử lại sau.', 'Could not complete action, try again.', 'Gagal melakukan aksi, coba lagi.'),
  errOfferFail: () => t3('Chưa cúng được.', 'Could not complete offering.', 'Gagal melakukan persembahan.'),
  errFortuneFail: () => t3('Chưa xin được xăm.', 'Could not draw a fortune stick.', 'Gagal menarik ramalan.'),
  errDonateFail: () => t3('Chưa góp được.', 'Could not process donation.', 'Gagal memproses donasi.'),
  errBoardFail: () => t3('Lỗi tải bảng', 'Failed to load leaderboard', 'Gagal memuat papan peringkat'),
  errSecretSave: () => t3('Chưa ghi nhận được bí mật này, thử lại sau.', 'Could not record this secret, try again.', 'Gagal mencatat rahasia ini, coba lagi.'),
  errSecretClaimFail: () => t3('Chưa nhận được thưởng, thử lại sau.', 'Could not claim reward, try again.', 'Gagal mengklaim hadiah, coba lagi.'),

  // Action tooltips & toasts
  actMaxedToast: (name: string) =>
    t3(
      `Hôm nay đã ${name.toLowerCase()} đủ lượt, mai quay lại nhé.`,
      `Daily limit reached for ${name}. Come back tomorrow!`,
      `Batas harian untuk ${name} sudah penuh. Kembali lagi besok!`,
    ),
  actCdToast: (name: string, cdStr: string) =>
    t3(`${name}: chờ ${cdStr} nữa nhé.`, `${name}: wait ${cdStr}.`, `${name}: tunggu ${cdStr} lagi.`),
  actTooltip: (name: string, merit: number, left: number | null) =>
    t3(
      `${name} · +${merit} công đức${left != null ? ` · còn ${left} lượt hôm nay` : ''}`,
      `${name} · +${merit} merit${left != null ? ` · ${left} left today` : ''}`,
      `${name} · +${merit} pahala${left != null ? ` · sisa ${left} kali hari ini` : ''}`,
    ),
  sitTipToast: () =>
    t3(
      'Ngồi thiền: +1 công đức mỗi phút (trần 120 phút/ngày), cộng thêm theo bậc tu.',
      'Meditation: +1 merit/min (cap 120 min/day), boosted by cultivation rank.',
      'Meditasi: +1 pahala/menit (maks 120 menit/hari), ditambah bonus tingkatan.',
    ),

  // Feed & Banners
  feedAbbotSeat: () => t3('Bạn an tọa ghế trụ trì', 'You took the Abbot seat', 'Kamu duduk di kursi Kepala Kuil'),
  feedRingBell: () => t3('Bạn thỉnh một hồi chuông', 'You rang the temple bell', 'Kamu membunyikan lonceng kuil'),
  feedStageDone: (stName: string) =>
    t3(`Cả server đã xây xong ${stName}!`, `The server completed ${stName}!`, `Seluruh server telah menyelesaikan ${stName}!`),
  feedRemoteOffer: (player: string, offerId: string, price: number) => {
    const verb = offeringFeedVerb(offerId);
    if (price) return `${player} ${verb} (${fmtTempleMoney(price)})`;
    return `${player} ${verb}`;
  },
  feedSelfOffer: (offerId: string, price: number, crit: number) => {
    const verb = offeringFeedVerb(offerId);
    const critTxt = crit > 1 ? t3(` · Phúc báo ×${crit}`, ` · Blessing ×${crit}`, ` · Berkah ×${crit}`) : '';
    return t3(
      `Bạn ${price ? verb + ' ' + fmtTempleMoney(price) : verb}${critTxt}`,
      `You ${verb}${price ? ' (' + fmtTempleMoney(price) + ')' : ''}${critTxt}`,
      `Kamu ${verb}${price ? ' (' + fmtTempleMoney(price) + ')' : ''}${critTxt}`,
    );
  },
  feedRemoteDonate: (player: string, merit: number) =>
    t3(
      `${player} góp quỹ xây chùa · +${fmtTempleNum(merit)} công đức`,
      `${player} donated to temple construction · +${fmtTempleNum(merit)} merit`,
      `${player} berdonasi bangun kuil · +${fmtTempleNum(merit)} pahala`,
    ),
  feedSelfDonate: (amount: number, stName: string) =>
    t3(
      `Bạn góp ${fmtTempleMoney(amount)} xây ${stName}`,
      `You donated ${fmtTempleMoney(amount)} toward ${stName}`,
      `Kamu berdonasi ${fmtTempleMoney(amount)} untuk ${stName}`,
    ),
  feedRemoteTT: (player: string) =>
    t3(
      `${player} xin được quẻ Thượng Thượng!`,
      `${player} drew a Supreme Fortune!`,
      `${player} mendapat Keberuntungan Agung!`,
    ),
  bannerTierUp: () => t3('THĂNG BẬC', 'RANK UP', 'NAIK TINGKAT'),
  bannerCrit: (crit: number) => t3(`PHÚC BÁO ×${crit}`, `BLESSING ×${crit}`, `BERKAH ×${crit}`),
  bannerCritSub: (offerNameStr: string, merit: number) =>
    t3(
      `${offerNameStr} · +${fmtTempleNum(merit)} công đức`,
      `${offerNameStr} · +${fmtTempleNum(merit)} merit`,
      `${offerNameStr} · +${fmtTempleNum(merit)} pahala`,
    ),
  bannerStageDone: () => t3('HOÀN THÀNH', 'COMPLETED', 'SELESAI'),
  bannerStageDoneSub: (stName: string) =>
    t3(
      `${stName} · cả server nhận quà`,
      `${stName} · rewards for the whole server`,
      `${stName} · hadiah untuk seluruh server`,
    ),

  // Secrets Modal
  secretRecordedToast: (found: number, total: number) =>
    t3(
      `Đã ghi nhận bí mật <b>${found}/${total}</b>`,
      `Secret recorded <b>${found}/${total}</b>`,
      `Rahasia tercatat <b>${found}/${total}</b>`,
    ),
  secretModalBody: (total: number, giftsText: string) =>
    t3(
      `<div class="note">Bạn đã tìm đủ <b>${total} bí mật</b> của Chùa Tâm An! Phần thưởng đặc biệt (nhận một lần):</div><div class="chips"><span class="chip gold">🪷 Danh hiệu Ngộ Đạo Tâm An</span><span class="chip gold">✨ Hào quang Tâm An (tỏa sáng trong chùa)</span><span class="chip green">${giftsText}</span></div>`,
      `<div class="note">You found all <b>${total} secrets</b> of Tam An Temple! Special one-time reward:</div><div class="chips"><span class="chip gold">🪷 Tam An Enlightenment Title</span><span class="chip gold">✨ Golden Halo (glows in temple)</span><span class="chip green">${giftsText}</span></div>`,
      `<div class="note">Kamu menemukan semua <b>${total} rahasia</b> Kuil Tam An! Hadiah spesial (sekali klaim):</div><div class="chips"><span class="chip gold">🪷 Gelar Pencerahan Tam An</span><span class="chip gold">✨ Aura Emas (bersinar di kuil)</span><span class="chip green">${giftsText}</span></div>`,
    ),
  btnLater: () => t3('Để sau', 'Later', 'Nanti'),
  btnClaimReward: () => t3('Nhận thưởng', 'Claim Reward', 'Klaim Hadiah'),
  secretClaimedTitle: () => t3('Đã ngộ đạo', 'Enlightenment Achieved', 'Pencerahan Tercapai'),
  secretClaimedBody: () =>
    t3(
      '<div class="note">Quà thưởng <b>Ngộ Đạo Tâm An</b> (tiền mặt + Bao Lì Xì Ngọc) đã được cộng thẳng vào tiệm &amp; Túi Lì Xì của bạn! Nhân vật trong chùa sẽ luôn tỏa <b>Hào quang Tâm An</b>.</div>',
      '<div class="note">Your <b>Tam An Enlightenment</b> rewards (cash + Jade Lucky Envelopes) have been added to your shop &amp; Envelope Pouch! Your character now radiates a <b>Golden Halo</b> in the temple.</div>',
      '<div class="note">Hadiah <b>Pencerahan Tam An</b> (uang tunai + Angpao Giok) telah masuk ke toko &amp; Tas Angpao! Karaktermu kini selalu memancarkan <b>Aura Emas</b> di kuil.</div>',
    ),
  btnAwesome: () => t3('Tuyệt vời', 'Awesome', 'Luar Biasa'),

  // Stage Gifts Modal
  stageDoneTitle: (stName: string) =>
    t3(`Chùa xây xong ${stName}`, `Completed: ${stName}`, `Kuil Selesai: ${stName}`),
  stageDoneBody: (stName: string, giftsText: string, tierName: string) =>
    t3(
      `<div class="note">Cả server vừa xây xong <b>${stName}</b>. Quà đã được cộng thẳng vào tiệm &amp; Túi Lì Xì:</div><div class="chips"><span class="chip green">${giftsText}</span>${tierName ? `<span class="chip gold">Bậc góp ${tierName}</span>` : ''}</div>`,
      `<div class="note">The server just completed <b>${stName}</b>. Rewards have been delivered to your shop &amp; Envelope Pouch:</div><div class="chips"><span class="chip green">${giftsText}</span>${tierName ? `<span class="chip gold">${tierName} Donor</span>` : ''}</div>`,
      `<div class="note">Seluruh server baru saja menyelesaikan <b>${stName}</b>. Hadiah langsung masuk ke toko &amp; Tas Angpao:</div><div class="chips"><span class="chip green">${giftsText}</span>${tierName ? `<span class="chip gold">Donatur ${tierName}</span>` : ''}</div>`,
    ),
  btnClaimGift: () => t3('Nhận quà', 'Collect', 'Terima'),

  // Offerings Sheet
  offerLocked: (lv: number) => t3(`Mở ở cấp ${lv}`, `Unlocks Lv.${lv}`, `Buka Lv.${lv}`),
  offerMaxed: () => t3('Hết lượt hôm nay', 'Maxed today', 'Habis hari ini'),
  offerBtnPaid: (price: number) => t3(`Cúng ${fmtTempleMoney(price)}`, `Offer ${fmtTempleMoney(price)}`, `Beri ${fmtTempleMoney(price)}`),
  offerBtnFree: () => t3('Thắp miễn phí', 'Light Free', 'Gratis'),
  offerShort: (short: number) => t3(`Thiếu ${fmtTempleMoney(short)}`, `Need ${fmtTempleMoney(short)}`, `Kurang ${fmtTempleMoney(short)}`),
  offerLockedBtn: () => t3('Khoá', 'Locked', 'Terkunci'),
  offerDoneBtn: () => t3('Đã đủ', 'Done', 'Cukup'),
  offerMetaLv: (lv: number) => t3(`Cấp ${lv}`, `Lv.${lv}`, `Lv.${lv}`),
  offerMetaTurns: (used: number, max: number) => t3(`${used}/${max} lượt`, `${used}/${max} used`, `${used}/${max} kali`),
  offerMetaCd: (ms: number) => {
    const val = ms >= 3600_000 ? ms / 3600_000 + 'h' : ms / 60_000 + t3("'", 'm', 'm');
    return t3(`hồi ${val}`, `CD ${val}`, `jeda ${val}`);
  },
  offerNote: () =>
    t3(
      'Cúng có thể gặp <b>Phúc báo</b> (công đức nhân ×2, ×5, ×10) hoặc <b>Túi Lộc</b> may mắn (tiền mặt, Bao Lì Xì vào tiệm). Kiếm công đức trong ngày để thêm lượt Xin Xăm.',
      'Offerings can trigger a <b>Blessing</b> (×2, ×5, ×10 merit) or a <b>Lucky Pouch</b> (cash &amp; Lucky Envelopes sent to your shop). Earn daily merit for extra Fortune draws.',
      'Persembahan dapat memicu <b>Berkah</b> (pahala ×2, ×5, ×10) atau <b>Kantong Berkah</b> (uang tunai &amp; Angpao ke toko). Kumpulkan pahala harian untuk tambahan kesempatan Ramalan.',
    ),
  offerConfirmTitle: () => t3('Xác nhận cúng dường', 'Confirm Offering', 'Konfirmasi Persembahan'),
  offerConfirmBody: (name: string, price: number, merit: number, leftMoney: number) =>
    t3(
      `<div class="note">Cúng <b>${name}</b> giá <b>${fmtTempleMoney(price)}</b>.<br>Nhận ${fmtTempleNum(merit)} công đức (có thể Phúc báo ×2/×5/×10).<br>Tiền còn lại trong tiệm: <b>${fmtTempleMoney(leftMoney)}</b>.</div>`,
      `<div class="note">Offer <b>${name}</b> for <b>${fmtTempleMoney(price)}</b>.<br>Grants ${fmtTempleNum(merit)} merit (chance for ×2/×5/×10 Blessing).<br>Remaining shop cash: <b>${fmtTempleMoney(leftMoney)}</b>.</div>`,
      `<div class="note">Berikan <b>${name}</b> seharga <b>${fmtTempleMoney(price)}</b>.<br>Dapat ${fmtTempleNum(merit)} pahala (peluang Berkah ×2/×5/×10).<br>Sisa uang toko: <b>${fmtTempleMoney(leftMoney)}</b>.</div>`,
    ),
  btnCancel: () => t3('Thôi', 'Cancel', 'Batal'),
  locMoneyToast: (amt: number) =>
    t3(
      `<b>Túi Lộc</b><br>+${fmtTempleMoney(amt)} vào quỹ tiệm`,
      `<b>Lucky Pouch</b><br>+${fmtTempleMoney(amt)} added to shop cash`,
      `<b>Kantong Berkah</b><br>+${fmtTempleMoney(amt)} masuk ke kas toko`,
    ),
  locGiftToast: (giftsText: string) =>
    t3(
      `<b>Túi Lộc</b><br>${giftsText} · đã thêm vào tiệm`,
      `<b>Lucky Pouch</b><br>${giftsText} · delivered to shop`,
      `<b>Kantong Berkah</b><br>${giftsText} · masuk ke toko`,
    ),

  // Fortune Sheet
  xamCupText: () => t3('XĂM', 'LOT', 'UNDI'),
  xamBtnTurns: (n: number) => t3(`Lắc xăm · còn ${n} lượt`, `Shake Cup · ${n} left`, `Kocok Undi · sisa ${n}`),
  xamBtnCards: () => t3('Đổi 5 thẻ Tâm Tịnh lấy 1 lượt', 'Trade 5 Peace Cards for 1 Draw', 'Tukar 5 Kartu Tenang jadi 1 Undi'),
  xamBtnNone: () => t3('Hết lượt hôm nay', 'No draws left today', 'Habis hari ini'),
  xamChipMerit: (need: number, max: number) =>
    t3(
      `Thêm ${fmtTempleNum(need)} công đức → +1 lượt (tối đa ${max}/ngày)`,
      `+${fmtTempleNum(need)} merit → +1 draw (max ${max}/day)`,
      `Tambah ${fmtTempleNum(need)} pahala → +1 undi (maks ${max}/hari)`,
    ),
  xamChipCards: (have: number) => t3(`Thẻ Tâm Tịnh ${have}/5`, `Peace Cards ${have}/5`, `Kartu Tenang ${have}/5`),
  xamChipPity: (left: number) =>
    t3(
      `Chắc Thượng Cát sau ${left} lượt`,
      `Guaranteed Great+ in ${left}`,
      `Pasti Sangat Beruntung dlm ${left}`,
    ),
  xamRatesSummary: () => t3('Tỉ lệ quẻ (công khai)', 'Fortune Drop Rates (Public)', 'Peluang Ramalan (Terbuka)'),
  xamRatesNote: (pityTC: number, pityTT: number) =>
    t3(
      `Không có quẻ xấu. ${pityTC} lượt chưa ra Thượng Cát thì chắc chắn Thượng Cát trở lên; ${pityTT} lượt chắc chắn Thượng Thượng.`,
      `No bad fortunes. Guaranteed Great Fortune+ within ${pityTC} draws; guaranteed Supreme Fortune within ${pityTT} draws.`,
      `Tidak ada ramalan buruk. Pasti Sangat Beruntung+ dalam ${pityTC} tarikan; pasti Keberuntungan Agung dalam ${pityTT} tarikan.`,
    ),
  xamNo: (no: number) => t3(`Quẻ số ${no}`, `Stick #${no}`, `Undi #${no}`),
  xamRewardNote: () =>
    t3(
      'Phần thưởng đã cộng thẳng vào tiệm &amp; Túi Lì Xì.',
      'Rewards have been added to your shop &amp; Envelope Pouch.',
      'Hadiah langsung masuk ke toko &amp; Tas Angpao.',
    ),
  xamBtnReceive: () => t3('Nhận lộc', 'Accept Blessing', 'Terima Berkah'),

  // Build Sheet
  buildAllDoneTitle: () =>
    t3(
      'Chùa Tâm An đã hoàn thành toàn bộ 5 hạng mục!',
      'Tam An Temple has completed all 5 construction stages!',
      'Kuil Tam An telah menyelesaikan seluruh 5 tahap pembangunan!',
    ),
  buildAllDoneSub: () =>
    t3(
      'Công đức viên mãn, chúc tiệm trái cây luôn phát đạt.',
      'Complete merit achieved—may your fruit shop forever prosper.',
      'Pahala paripurna—semoga toko buahmu selalu maju dan makmur.',
    ),
  buildMoneyLabel: () => t3('Tiền góp', 'Funds Raised', 'Dana Terkumpul'),
  buildPeopleLabel: (min: number) =>
    t3(`Người góp (từ ${fmtTempleMoney(min)})`, `Contributors (from ${fmtTempleMoney(min)})`, `Donatur (mulai ${fmtTempleMoney(min)})`),
  buildPeopleCount: (cur: number, need: number) =>
    t3(`${fmtTempleNum(cur)} / ${fmtTempleNum(need)} người`, `${fmtTempleNum(cur)} / ${fmtTempleNum(need)} donors`, `${fmtTempleNum(cur)} / ${fmtTempleNum(need)} orang`),
  buildBothNote: () =>
    t3('Xong khi đủ <b>cả tiền lẫn số người</b>.', 'Completes when <b>both funds and donor count</b> are met.', 'Selesai jika <b>dana dan jumlah donatur</b> terpenuhi.'),
  buildMyContrib: (mine: number) =>
    mine
      ? t3(`Bạn đã góp ${fmtTempleMoney(mine)}`, `You contributed ${fmtTempleMoney(mine)}`, `Donasimu: ${fmtTempleMoney(mine)}`)
      : t3('Bạn chưa góp hạng mục này', 'You haven’t contributed to this stage yet', 'Kamu belum berdonasi di tahap ini'),
  buildTierBadge: (tierName: string) =>
    tierName
      ? t3(`Bậc ${tierName}`, `${tierName} Tier`, `Tingkat ${tierName}`)
      : t3('Chưa có bậc', 'No Tier', 'Belum ada'),
  buildNextTier: (diff: number, nextName: string) =>
    t3(
      `Góp thêm ${fmtTempleMoney(diff)} để lên bậc ${nextName}.`,
      `Donate ${fmtTempleMoney(diff)} more to reach ${nextName} Tier.`,
      `Donasi ${fmtTempleMoney(diff)} lagi untuk naik ke Tingkat ${nextName}.`,
    ),
  buildMeritRateNote: (meritPerUnit: number, left: number) =>
    t3(
      `1 triệu = ${meritPerUnit} công đức · hôm nay còn nhận được ${fmtTempleNum(left)} công đức từ góp quỹ.`,
      `1M = ${meritPerUnit} merit · ${fmtTempleNum(left)} donation merit remaining today.`,
      `1 jt = ${meritPerUnit} pahala · sisa ${fmtTempleNum(left)} pahala donasi hari ini.`,
    ),
  buildRewardsTitle: () => t3('Quà khi xong hạng mục', 'Stage Completion Rewards', 'Hadiah Selesai Tahap'),
  buildRewardAll: (days: number) =>
    t3(`Ai vào chùa trong ${days} ngày`, `Anyone visiting within ${days} days`, `Semua yang berkunjung dlm ${days} hari`),
  buildRewardTier: (name: string, min: number) =>
    t3(`${name} · từ ${fmtTempleMoney(min)}`, `${name} · from ${fmtTempleMoney(min)}`, `${name} · mulai ${fmtTempleMoney(min)}`),
  buildTopTitle: (stName: string) => t3(`Góp nhiều nhất · ${stName}`, `Top Donors · ${stName}`, `Donatur Teratas · ${stName}`),
  buildTopEmpty: () => t3('Chưa ai góp. Hãy là người đầu tiên!', 'No donors yet. Be the first!', 'Belum ada donatur. Jadilah yang pertama!'),
  donateRecordedFloat: () => t3('Đã ghi tên góp', 'Donation recorded', 'Donasi tercatat'),
  donateCappedToast: () =>
    t3(
      'Đã chạm trần công đức từ góp quỹ hôm nay; tiền góp vẫn tính cho hạng mục.',
      'Daily donation merit cap reached; your contribution still counts toward construction.',
      'Batas pahala donasi harian tercapai; donasimu tetap dihitung untuk pembangunan.',
    ),
  donateConfirmTitle: () => t3('Góp quỹ xây chùa', 'Confirm Temple Donation', 'Konfirmasi Donasi Kuil'),
  donateConfirmBody: (amt: number, stName: string, leftMoney: number) =>
    t3(
      `<div class="note">Góp <b>${fmtTempleMoney(amt)}</b> cho hạng mục <b>${stName}</b>.<br>Tiền còn lại trong tiệm: <b>${fmtTempleMoney(leftMoney)}</b>.</div>`,
      `<div class="note">Donate <b>${fmtTempleMoney(amt)}</b> toward <b>${stName}</b>.<br>Remaining shop cash: <b>${fmtTempleMoney(leftMoney)}</b>.</div>`,
      `<div class="note">Berdonasi <b>${fmtTempleMoney(amt)}</b> untuk <b>${stName}</b>.<br>Sisa uang toko: <b>${fmtTempleMoney(leftMoney)}</b>.</div>`,
    ),
  donateConfirmBtn: (amt: number) => t3(`Góp ${fmtTempleMoney(amt)}`, `Donate ${fmtTempleMoney(amt)}`, `Donasi ${fmtTempleMoney(amt)}`),

  // Tier Sheet
  tierCurrent: () => t3('Bậc hiện tại', 'Current Rank', 'Tingkat Saat Ini'),
  tierTotalMerit: () => t3('Công đức tổng', 'Total Merit', 'Total Pahala'),
  tierNeedRank1: () => t3('đủ công đức · cần hạng 1 tuần', 'merit met · need Weekly #1', 'pahala cukup · butuh #1 minggu'),
  tierLeft: (diff: number) => t3(`còn ${fmtTempleNum(diff)}`, `${fmtTempleNum(diff)} left`, `kurang ${fmtTempleNum(diff)}`),
  tierSitAbbot: () => t3('Ngồi ghế trụ trì', 'Take Abbot Seat', 'Duduk di Kursi Kepala Kuil'),
  tierWeekAbbot: (name: string | null) =>
    t3(
      `Trụ trì tuần này: <b>${name || 'Sư trụ trì (chưa ai đủ 1.000.000)'}</b>`,
      `This week’s Abbot: <b>${name || 'Head Abbot (no one at 1,000,000 yet)'}</b>`,
      `Kepala Kuil minggu ini: <b>${name || 'Kepala Kuil (belum ada yang capai 1.000.000)'}</b>`,
    ),
  tierFooterNote: (minAbbot: number) =>
    t3(
      `Bậc tính theo công đức <b>tổng</b> nên không bị tụt. Trụ Trì cần ${fmtTempleNum(minAbbot)} công đức tổng <b>và</b> hạng 1 công đức tuần.`,
      `Ranks are based on <b>total</b> merit and never drop. Abbot requires ${fmtTempleNum(minAbbot)} total merit <b>and</b> Weekly Rank #1.`,
      `Tingkatan dihitung dari <b>total</b> pahala dan tidak pernah turun. Kepala Kuil butuh ${fmtTempleNum(minAbbot)} total pahala <b>dan</b> Peringkat #1 mingguan.`,
    ),
  tierReqWeekTop: (min: number) =>
    t3(`${fmtTempleNum(min)} công đức + hạng 1 tuần`, `${fmtTempleNum(min)} merit + Weekly #1`, `${fmtTempleNum(min)} pahala + #1 mingguan`),
  tierReqMin: (min: number) => t3(`Từ ${fmtTempleNum(min)} công đức`, `From ${fmtTempleNum(min)} merit`, `Mulai ${fmtTempleNum(min)} pahala`),
  tierReqStart: () => t3('Khi mới vào chùa', 'On first visit', 'Saat masuk kuil'),
  tierBadgeCur: () => t3('Đang ở bậc này', 'Current', 'Saat ini'),
  tierBadgeDone: () => t3('Đã qua', 'Unlocked', 'Tercapai'),

  // Leaderboard Sheet
  rankWeek: () => t3('Tuần', 'Weekly', 'Mingguan'),
  rankTotal: () => t3('Tổng', 'All-Time', 'Total'),
  rankYou: () => t3('Bạn', 'You', 'Kamu'),
  rankEmpty: () => t3('Chưa ai có công đức.', 'No merit recorded yet.', 'Belum ada pahala tercatat.'),
  rankWeekNote: () =>
    t3(
      'Thưởng tuần là danh hiệu: Top 1 Đại Thí Chủ · Top 2–3 Hộ Pháp · Top 4–10 Thiện Tâm · Top 11–100 Phật Tử.',
      'Weekly honor titles: Top 1 Grand Benefactor · Top 2–3 Dharma Protector · Top 4–10 Kind Heart · Top 11–100 Devotee.',
      'Gelar mingguan: Top 1 Dermawan Agung · Top 2–3 Pelindung Dharma · Top 4–10 Hati Mulia · Top 11–100 Umat Buddha.',
    ),

  // Guide Modal
  guideTitle: () => t3('Hướng dẫn đi chùa', 'Temple Guide', 'Panduan Kuil'),
  guideClose: () => t3('Đã hiểu', 'Got It', 'Mengerti'),
  guideCdFmt: (ms: number) =>
    ms >= 3600_000
      ? t3(`${ms / 3600_000} giờ`, `${ms / 3600_000}h`, `${ms / 3600_000} jam`)
      : t3(`${ms / 60_000} phút`, `${ms / 60_000}m`, `${ms / 60_000} mnt`),
  guideHtml: (params: {
    openLevel: number;
    offerRows: string;
    stageCount: number;
    stageArrowList: string;
    tierRows: string;
    secretCount: number;
    foundCount: number | null;
    secretGiftsText: string;
  }) => {
    const lang = getTempleLang();
    if (lang === 'en') {
      return (
        '<div class="tp-guide">' +
        `<p class="note">Tam An Temple unlocks at <b>Shop Level ${params.openLevel}</b>. While you are inside the temple, your shop pauses peacefully so you can relax, pray, and receive blessings.</p>` +
        '<h3>1. Offerings</h3>' +
        '<table class="rates"><tr><td><b>Offering</b></td><td><b>Cost</b></td><td><b>Level</b></td><td><b>CD</b></td></tr>' +
        params.offerRows +
        '</table>' +
        '<p class="note">Each offering has a daily limit. Costs are deducted directly from shop cash. Large offerings ask for confirmation.</p>' +
        '<h3>2. Blessings &amp; Lucky Pouch</h3>' +
        '<p class="note"><b>Blessing</b>: offerings occasionally multiply merit by ×2, ×5, or rarely ×10.<br>' +
        '<b>Lucky Pouch</b>: paid offerings may drop bonus shop cash or Red/Gold Lucky Envelopes sent straight to your <b>Envelope Pouch</b>.</p>' +
        '<h3>3. Fortune Sticks</h3>' +
        '<p class="note">Get free daily draws plus bonus draws as you earn daily merit. Collect 5 Peace Cards to trade for an extra draw. There are no bad fortunes: Supreme, Great, Fair, and Peaceful.</p>' +
        '<h3>4. Temple Construction Fund</h3>' +
        `<p class="note">The whole server collaborates on ${params.stageCount} stages: ${params.stageArrowList}. A stage finishes when <b>both funds and donor count</b> are met. Everyone visiting afterward receives rewards, and bigger donors earn tiered bonuses.</p>` +
        '<h3>5. Cultivation Ranks</h3>' +
        '<table class="rates"><tr><td><b>Rank</b></td><td><b>Total Merit</b></td><td><b>Attire</b></td></tr>' +
        params.tierRows +
        '</table>' +
        '<p class="note">Ranks are based on total merit and never drop. Higher ranks earn more meditation merit. Temple robes are only worn inside the temple.</p>' +
        '<h3>6. Meditation &amp; Actions</h3>' +
        '<p class="note">Tap a cushion to meditate and gain merit over time (up to 120 min/day). Folding hands, bowing on mats, tapping the wooden fish, ringing the bell, and praying all grant merit.</p>' +
        '<h3>7. Merit Leaderboard</h3>' +
        '<p class="note">Two boards: Weekly (resets Monday 00:00 GMT+7) and All-Time. Weekly Rank #1 with at least 1,000,000 total merit unlocks the Abbot seat.</p>' +
        '<h3>8. Other Visitors</h3>' +
        '<p class="note">Named characters are other fruit shop owners who visited recently. Characters labeled "Visitor" are wandering pilgrims.</p>' +
        '<h3>9. Fun Encounters &amp; 9 Secrets</h3>' +
        `<p class="note">Spend time inside to meet Maitreya, three little monks, the temple cat, a gecko, dozing Monk Minh Tinh, the lottery seller, a delivery rider… There are <b>${params.secretCount} secrets</b>.` +
        (params.foundCount != null ? ` Discovered <b>${params.foundCount}/${params.secretCount}</b>.` : '') +
        ` Finding all unlocks the <b>Tam An Enlightenment</b> title, a glowing Golden Halo, and ${params.secretGiftsText}. The midnight secret requires visiting between 23:00–01:00 (GMT+7); the zen secret requires 3 continuous minutes of meditation.</p></div>`
      );
    }
    if (lang === 'id') {
      return (
        '<div class="tp-guide">' +
        `<p class="note">Kuil Tam An terbuka di <b>Level Toko ${params.openLevel}</b>. Saat kamu di dalam kuil, aktivitas toko beristirahat sejenak agar kamu bisa bersantai, berdoa, dan menerima berkah.</p>` +
        '<h3>1. Persembahan</h3>' +
        '<table class="rates"><tr><td><b>Layanan</b></td><td><b>Biaya</b></td><td><b>Level</b></td><td><b>Jeda</b></td></tr>' +
        params.offerRows +
        '</table>' +
        '<p class="note">Setiap persembahan memiliki batas harian. Biaya dipotong langsung dari kas toko. Persembahan besar memerlukan konfirmasi.</p>' +
        '<h3>2. Berkah &amp; Kantong Berkah</h3>' +
        '<p class="note"><b>Berkah</b>: persembahan sesekali melipatgandakan pahala ×2, ×5, bahkan ×10.<br>' +
        '<b>Kantong Berkah</b>: persembahan berbayar berpeluang memberi uang tunai atau Angpao Merah/Emas langsung ke <b>Tas Angpao</b> toko.</p>' +
        '<h3>3. Tarik Ramalan</h3>' +
        '<p class="note">Tersedia kesempatan gratis tiap hari, dan pahala harian menambah kesempatan baru. Kumpulkan 5 Kartu Tenang untuk ditukar 1 kesempatan. Tidak ada ramalan buruk: Agung, Sangat Beruntung, Sedang, dan Damai.</p>' +
        '<h3>4. Dana Pembangunan Kuil</h3>' +
        `<p class="note">Seluruh server bergotong royong membangun ${params.stageCount} tahap: ${params.stageArrowList}. Tahap selesai jika <b>dana dan jumlah donatur</b> terpenuhi. Semua pengunjung mendapat hadiah, donatur besar mendapat bonus tingkatan.</p>` +
        '<h3>5. Tingkatan Latihan</h3>' +
        '<table class="rates"><tr><td><b>Tingkat</b></td><td><b>Total Pahala</b></td><td><b>Pakaian</b></td></tr>' +
        params.tierRows +
        '</table>' +
        '<p class="note">Tingkatan dihitung dari total pahala sehingga tidak pernah turun. Makin tinggi tingkatannya, makin besar pahala meditasi. Jubah hanya dipakai di dalam kuil.</p>' +
        '<h3>6. Meditasi &amp; Aksi</h3>' +
        '<p class="note">Ketuk bantal untuk bermeditasi dan mendapat pahala seiring waktu (maks 120 menit/hari). Anjali, sujud di tikar, mengetuk mokugyo, membunyikan lonceng, dan berdoa semuanya memberi pahala.</p>' +
        '<h3>7. Papan Pahala</h3>' +
        '<p class="note">Ada dua papan: Mingguan (reset Senin 00:00 WIB) dan Total. Peringkat #1 mingguan dengan minimal 1.000.000 total pahala berhak duduk di kursi Kepala Kuil.</p>' +
        '<h3>8. Pengunjung Lain</h3>' +
        '<p class="note">Karakter bernama adalah pemilik toko buah lain yang baru berkunjung. Karakter bertanda "Pengunjung" adalah peziarah umum.</p>' +
        '<h3>9. Kejadian Seru &amp; 9 Rahasia</h3>' +
        `<p class="note">Berlama-lama di kuil akan mempertemukanmu dengan patung Maitreya, 3 biksu cilik, kucing kuil, cicak, Biksu Minh Tinh yang mengantuk, penjual lotre, kurir antar… Terdapat <b>${params.secretCount} rahasia</b>.` +
        (params.foundCount != null ? ` Sudah ditemukan <b>${params.foundCount}/${params.secretCount}</b>.` : '') +
        ` Menemukan semuanya memberi gelar <b>Pencerahan Tam An</b>, Aura Emas, dan ${params.secretGiftsText}. Rahasia tengah malam hanya muncul pukul 23:00–01:00 WIB; rahasia meditasi butuh duduk tenang 3 menit berturut-turut.</p></div>`
      );
    }
    return (
      '<div class="tp-guide">' +
      `<p class="note">Chùa Tâm An mở ở <b>cấp tiệm ${params.openLevel}</b>. Khi bạn vào chùa, nhịp bán hàng ngoài tiệm tạm nghỉ yên tĩnh để bạn thư giãn, lạy Phật và nhận lộc.</p>` +
      '<h3>1. Cúng dường</h3>' +
      '<table class="rates"><tr><td><b>Lễ</b></td><td><b>Giá</b></td><td><b>Mở ở cấp</b></td><td><b>Hồi</b></td></tr>' +
      params.offerRows +
      '</table>' +
      '<p class="note">Mỗi lễ có số lượt mỗi ngày. Tiền cúng trừ trực tiếp từ quỹ tiền mặt của tiệm. Lễ lớn sẽ hỏi xác nhận.</p>' +
      '<h3>2. Phúc báo &amp; Túi Lộc</h3>' +
      '<p class="note"><b>Phúc báo</b>: thỉnh thoảng công đức của lần cúng được nhân lên ×2, ×5, hiếm khi ×10.<br>' +
      '<b>Túi Lộc</b>: đôi khi cúng xong được quà may mắn (lộc tiền mặt, Bao Lì Xì Đỏ / Vàng). Bao Lì Xì vào thẳng <b>Túi Lì Xì</b> ở tiệm.</p>' +
      '<h3>3. Xin xăm</h3>' +
      '<p class="note">Mỗi ngày có lượt miễn phí, kiếm thêm công đức trong ngày thì được thêm lượt. Thẻ Tâm Tịnh gom đủ 5 thẻ cũng đổi được lượt. Không có quẻ xấu: Thượng Thượng, Thượng Cát, Trung Bình, Bình An.</p>' +
      '<h3>4. Góp quỹ xây chùa</h3>' +
      `<p class="note">Cả server cùng góp ${params.stageCount} hạng mục: ${params.stageArrowList}. Hạng mục xong khi đủ <b>cả tiền lẫn số người góp</b>. Ai ghé chùa sau khi hoàn thành đều có quà, người góp nhiều nhận thêm phần thưởng theo bậc.</p>` +
      '<h3>5. Cấp bậc tu tập</h3>' +
      '<table class="rates"><tr><td><b>Bậc</b></td><td><b>Công đức tổng</b></td><td><b>Đồ tu</b></td></tr>' +
      params.tierRows +
      '</table>' +
      '<p class="note">Bậc tính theo công đức tổng nên không bị tụt. Bậc càng cao ngồi thiền càng được nhiều công đức. Đồ tu chỉ mặc trong chùa.</p>' +
      '<h3>6. Ngồi thiền &amp; hành động</h3>' +
      '<p class="note">Chạm bồ đoàn để ngồi thiền và nhận công đức theo thời gian (giới hạn 120 phút/ngày). Chắp tay, lạy Phật (chạm chiếu), gõ mõ, thỉnh chuông và cầu nguyện đều cộng công đức.</p>' +
      '<h3>7. Bảng công đức</h3>' +
      '<p class="note">Hai bảng Tuần (reset Thứ Hai 00:00 giờ Việt Nam) và Tổng. Người đứng đầu tuần đủ 1.000.000 công đức được ngồi ghế Trụ Trì.</p>' +
      '<h3>8. Người khác trong chùa</h3>' +
      '<p class="note">Nhân vật có tên là chủ tiệm khác đã ghé lễ gần đây. Nhân vật ghi "Phật tử" là khách vãng lai.</p>' +
      '<h3>9. Chuyện vui &amp; 9 Bí mật</h3>' +
      `<p class="note">Ở lâu trong chùa sẽ gặp tượng Di Lặc, ba chú tiểu, mèo chùa, thạch sùng, sư Minh Tịnh ngủ gật, cô bán vé số, shipper… Chùa có <b>${params.secretCount} bí mật</b>.` +
      (params.foundCount != null ? ` Đã tìm được <b>${params.foundCount}/${params.secretCount}</b> bí mật.` : '') +
      ` Tìm đủ nhận danh hiệu <b>Ngộ Đạo Tâm An</b>, Hào quang vàng tỏa sáng và ${params.secretGiftsText}. Bí mật giờ Tý phải ghé đúng 23:00–01:00; bí mật ngồi thiền cần thiền liền 3 phút.</p></div>`
    );
  },
  guideFree: () => t3('Miễn phí', 'Free', 'Gratis'),
  guideOnJoin: () => t3('Khi vào chùa', 'On visit', 'Saat masuk'),
  guideWeekTop: (min: number) =>
    t3(`${fmtTempleNum(min)} + hạng 1 tuần`, `${fmtTempleNum(min)} + Weekly #1`, `${fmtTempleNum(min)} + #1 minggu`),
};
