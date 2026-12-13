// Combo A Expansion: Trà Trái Cây Sài Gòn + 5 Trái Cây Mới + 8 Món Mới + 3 Thiết Bị Mới + 2 Minigame Mới (Ủ & Rót Trà, Bóc Vải / Đập Hạt Lựu)

export const COMBO_A_FRUITS = [
  {
    id: `man_an_phuoc`,
    name: `Mận An Phước`,
    shortName: `mận`,
    mixName: `mận`,
    emoji: `🍎`,
    sprite: `fruit.man_an_phuoc`,
    cutSprite: `fruit.man_an_phuoc.cut`,
    pieceWeightKg: [0.12, 0.18],
    pieceWord: `trái`,
    purchasePrice: 22e3,
    baseSalePrice: 38e3,
    priceVolatility: 0.12,
    preparationMethods: [`nguyen_trai`, `man_an_phuoc_cat`, `man_lac`],
    unlock: { shopLevel: 2 },
    qualities: [`đỏ au`, `giòn rụm`, `ngọt thanh`, `mọng nước`, `không sâu`],
    wholeOrder: {
      kgOptions: [0.5, 1, 1.5],
      phrases: [
        `{kg} ký mận An Phước`,
        `chừng {kg} ký mận đỏ`,
        `{kg} ký mận giòn giòn`,
        `{kg} ký mận về chấm muối ớt`,
      ],
    },
    color: `#c8243c`,
  },
  {
    id: `dao_gion`,
    name: `Đào giòn`,
    shortName: `đào`,
    mixName: `đào`,
    emoji: `🍑`,
    sprite: `fruit.dao_gion`,
    cutSprite: `fruit.dao_gion.cut`,
    pieceWeightKg: [0.18, 0.28],
    pieceWord: `trái`,
    purchasePrice: 38e3,
    baseSalePrice: 62e3,
    priceVolatility: 0.14,
    preparationMethods: [`nguyen_trai`, `tra_dao_cam_sa`],
    unlock: { shopLevel: 4 },
    qualities: [`má hồng`, `giòn rộp rộp`, `thơm dịu`, `ngọt thanh`, `cứng trái`],
    wholeOrder: {
      kgOptions: [0.5, 1, 1.5],
      phrases: [
        `{kg} ký đào giòn`,
        `chừng {kg} ký đào má hồng`,
        `{kg} ký đào cứng giòn`,
        `{kg} ký đào về làm trà`,
      ],
    },
    color: `#f2885c`,
  },
  {
    id: `vai_thieu`,
    name: `Vải thiều`,
    shortName: `vải`,
    mixName: `vải`,
    emoji: `🍒`,
    sprite: `fruit.vai_thieu`,
    cutSprite: `fruit.vai_thieu.cut`,
    pieceWeightKg: [0.3, 0.5],
    pieceWord: `chùm`,
    purchasePrice: 34e3,
    baseSalePrice: 56e3,
    priceVolatility: 0.16,
    preparationMethods: [`nguyen_trai`, `tra_vai_thieu`],
    unlock: { shopLevel: 4 },
    qualities: [`cơm dày`, `hột nhỏ`, `ngọt lịm`, `đỏ ửng`, `tươi cuống`],
    wholeOrder: {
      kgOptions: [0.5, 1, 1.5],
      phrases: [
        `{kg} ký vải thiều`,
        `chừng {kg} ký vải cơm dày`,
        `{kg} ký vải ngọt`,
        `{kg} ký vải tươi về ăn`,
      ],
    },
    color: `#d63648`,
  },
  {
    id: `dau_tam`,
    name: `Dâu tằm Đà Lạt`,
    shortName: `dâu tằm`,
    mixName: `dâu tằm`,
    emoji: `🫐`,
    sprite: `fruit.dau_tam`,
    cutSprite: `fruit.dau_tam.cut`,
    pieceWeightKg: [0.45, 0.55],
    pieceWord: `hộp`,
    purchasePrice: 42e3,
    baseSalePrice: 68e3,
    priceVolatility: 0.15,
    preparationMethods: [`nguyen_trai`, `tra_dau_tam`],
    unlock: { shopLevel: 5 },
    qualities: [`tím sẫm`, `chín mọng`, `chua ngọt`, `mới hái`, `trái đều`],
    wholeOrder: {
      kgOptions: [0.5],
      phrases: [
        `một hộp dâu tằm`,
        `một hộp dâu tằm Đà Lạt`,
        `hộp dâu tằm chín mọng`,
        `một hộp dâu tằm về ngâm đường`,
      ],
    },
    color: `#6c1846`,
  },
  {
    id: `luu_do`,
    name: `Lựu đỏ`,
    shortName: `lựu`,
    mixName: `lựu`,
    emoji: `🔴`,
    sprite: `fruit.luu_do`,
    cutSprite: `fruit.luu_do.cut`,
    pieceWeightKg: [0.32, 0.48],
    pieceWord: `trái`,
    purchasePrice: 48e3,
    baseSalePrice: 78e3,
    priceVolatility: 0.14,
    preparationMethods: [`nguyen_trai`, `nuoc_ep_luu`],
    unlock: { shopLevel: 6 },
    qualities: [`hột đỏ au`, `mọng nước`, `ngọt dịu`, `vỏ căng`, `nặng tay`],
    wholeOrder: {
      kgOptions: [0.5, 1, 1.5],
      phrases: [
        `{kg} ký lựu đỏ`,
        `chừng {kg} ký lựu ngọt`,
        `{kg} ký lựu hột đỏ au`,
        `{kg} ký lựu về ép nước`,
      ],
    },
    color: `#b81c3a`,
  },
];

export function makeComboADishes({ Bn, Vn, Hn, Un, Wn, Gn }) {
  return [
    {
      id: `man_an_phuoc_cat`,
      name: `Mận An Phước cắt`,
      category: `fresh_cut`,
      sprite: `dish.man_an_phuoc_cat`,
      emoji: `🍎`,
      ingredients: [{ fruitId: `man_an_phuoc`, kg: 0.35 }],
      requiredEquipment: [`dao`, `thot`],
      preparationSteps: [
        { type: `cut`, label: `Cắt miếng mận An Phước`, fruit: `man_an_phuoc`, cuts: 4, style: `wedges` },
        Bn(),
        Hn(),
      ],
      salePrice: 26e3,
      suppliesCost: 1e3,
      unit: `hộp`,
      unlockLevel: 2,
      modifiers: {},
      employeeTimeSec: 14,
      station: `cat_lac`,
      popularity: 6,
      orderPhrases: [
        `một hộp mận cắt`,
        `hộp mận An Phước cắt sẵn`,
        `{qty} hộp mận cắt`,
        `một hộp mận đỏ chấm muối`,
      ],
      description: `Mận An Phước rửa sạch, cắt miếng giòn rụm, ngọt thanh. Ai ăn cũng dặn bỏ thêm bịch muối ớt.`,
    },
    {
      id: `man_lac`,
      name: `Mận lắc muối tôm`,
      category: `lac`,
      sprite: `dish.man_lac`,
      emoji: `🌶️`,
      ingredients: [{ fruitId: `man_an_phuoc`, kg: 0.35 }],
      requiredEquipment: [`dao`, `thot`],
      preparationSteps: [
        { type: `cut`, label: `Cắt miếng mận An Phước`, fruit: `man_an_phuoc`, cuts: 4, style: `wedges` },
        Bn(),
        Vn([`muoi_ot`, `xi_muoi`]),
        Un(),
      ],
      salePrice: 30e3,
      suppliesCost: 2e3,
      unit: `hộp`,
      unlockLevel: 2,
      modifiers: { spice: true },
      employeeTimeSec: 16,
      station: `cat_lac`,
      popularity: 7,
      orderPhrases: [
        `một hộp mận lắc`,
        `hộp mận lắc muối tôm`,
        `{qty} hộp mận lắc`,
        `một hộp mận An Phước lắc`,
      ],
      description: `Mận đỏ cắt miếng giòn tan, lắc đều với muối tôm, đường, ớt: mặn ngọt cay cay, ăn vui miệng lắm.`,
    },
    {
      id: `tra_dao_cam_sa`,
      name: `Trà đào cam sả`,
      category: `tra_trai_cay`,
      sprite: `dish.tra_dao_cam_sa`,
      emoji: `🍑`,
      ingredients: [{ fruitId: `dao_gion`, kg: 0.2 }],
      requiredEquipment: [`dao`, `thot`, `binh_u_tra`, `thung_da`],
      preparationSteps: [
        { type: `cut`, label: `Cắt lát đào giòn`, fruit: `dao_gion`, cuts: 3, style: `slices` },
        {
          type: `steep`,
          label: `Ủ & rót trà đào`,
          fruit: `dao_gion`,
          teaColor: `#d67e2c`,
          accentColor: `#ffaa5a`,
          garnish: `peach`,
        },
        Gn(`dao_gion`),
        { type: `shake`, label: `Lắc trà đào cho mát!`, shakes: 5 },
      ],
      salePrice: 35e3,
      suppliesCost: 4500,
      unit: `ly`,
      unlockLevel: 4,
      modifiers: { sweet: true },
      options: [`it_da`],
      employeeTimeSec: 22,
      station: `sinh_to`,
      popularity: 9,
      orderPhrases: [
        `một ly trà đào cam sả`,
        `ly trà đào`,
        `{qty} ly trà đào cam sả`,
        `một ly trà đào miếng giòn`,
      ],
      description: `Trà ủ vừa tới thơm mùi cam sả, thả mấy lát đào giòn sần sật với đá lạnh: trưa nắng làm một ly là tỉnh liền.`,
    },
    {
      id: `tra_vai_thieu`,
      name: `Trà vải thiều`,
      category: `tra_trai_cay`,
      sprite: `dish.tra_vai_thieu`,
      emoji: `🍒`,
      ingredients: [{ fruitId: `vai_thieu`, kg: 0.22 }],
      requiredEquipment: [`binh_u_tra`, `thung_da`],
      preparationSteps: [
        {
          type: `deseed`,
          label: `Bóc vỏ & tách hột vải`,
          fruit: `vai_thieu`,
          mode: `lychee`,
          count: 4,
        },
        {
          type: `steep`,
          label: `Ủ & rót trà vải`,
          fruit: `vai_thieu`,
          teaColor: `#d88c3a`,
          accentColor: `#f8e6ec`,
          garnish: `lychee`,
        },
        Gn(`vai_thieu`),
        { type: `shake`, label: `Lắc trà vải cho thơm!`, shakes: 5 },
      ],
      salePrice: 36e3,
      suppliesCost: 4500,
      unit: `ly`,
      unlockLevel: 4,
      modifiers: { sweet: true },
      options: [`it_da`],
      employeeTimeSec: 22,
      station: `sinh_to`,
      popularity: 8,
      orderPhrases: [
        `một ly trà vải`,
        `ly trà vải thiều`,
        `{qty} ly trà vải`,
        `một ly trà vải mát lạnh`,
      ],
      description: `Vải thiều bóc vỏ tách hột sạch sẽ, thả vô ly trà ủ mát lạnh: cơm vải giòn ngọt, uống thơm dịu dễ chịu lắm.`,
    },
    {
      id: `tra_dau_tam`,
      name: `Trà dâu tằm`,
      category: `tra_trai_cay`,
      sprite: `dish.tra_dau_tam`,
      emoji: `🫐`,
      ingredients: [{ fruitId: `dau_tam`, kg: 0.18 }],
      requiredEquipment: [`binh_u_tra`, `thung_da`],
      preparationSteps: [
        {
          type: `steep`,
          label: `Ủ & rót trà dâu tằm`,
          fruit: `dau_tam`,
          teaColor: `#8e2458`,
          accentColor: `#c94a86`,
          garnish: `mulberry`,
        },
        Gn(`dau_tam`),
        { type: `shake`, label: `Lắc trà dâu tằm!`, shakes: 5 },
      ],
      salePrice: 38e3,
      suppliesCost: 4500,
      unit: `ly`,
      unlockLevel: 5,
      modifiers: { sweet: true },
      options: [`it_da`],
      employeeTimeSec: 20,
      station: `sinh_to`,
      popularity: 7,
      orderPhrases: [
        `một ly trà dâu tằm`,
        `ly trà dâu tằm Đà Lạt`,
        `{qty} ly trà dâu tằm`,
        `một ly trà dâu tằm đá`,
      ],
      description: `Dâu tằm Đà Lạt chín mọng pha chung trà ủ đá lạnh: nước đỏ tím bắt mắt, chua chua ngọt ngọt, uống vô là ghiền.`,
    },
    {
      id: `tra_chanh_day`,
      name: `Trà chanh dây`,
      category: `tra_trai_cay`,
      sprite: `dish.tra_chanh_day`,
      emoji: `🍋`,
      ingredients: [{ fruitId: `chanh_day`, kg: 0.16 }],
      requiredEquipment: [`dao`, `thot`, `binh_u_tra`, `thung_da`],
      preparationSteps: [
        { type: `cut`, label: `Cắt đôi chanh dây`, fruit: `chanh_day`, cuts: 2, style: `halves` },
        {
          type: `steep`,
          label: `Ủ & rót trà chanh dây`,
          fruit: `chanh_day`,
          teaColor: `#d99824`,
          accentColor: `#f6c844`,
          garnish: `passion`,
        },
        Gn(`chanh_day`),
        { type: `shake`, label: `Lắc trà chanh dây!`, shakes: 5 },
      ],
      salePrice: 34e3,
      suppliesCost: 4e3,
      unit: `ly`,
      unlockLevel: 5,
      modifiers: { sweet: true },
      options: [`it_da`],
      employeeTimeSec: 20,
      station: `sinh_to`,
      popularity: 7,
      orderPhrases: [
        `một ly trà chanh dây`,
        `ly trà chanh dây đá`,
        `{qty} ly trà chanh dây`,
        `một ly hồng trà chanh dây`,
      ],
      description: `Chanh dây cắt đôi pha chung trà ủ với đá đường: chua thơm dậy mùi, nhai hột giòn rộp rộp, uống trưa nắng hết ý.`,
    },
    {
      id: `nuoc_ep_luu`,
      name: `Nước ép lựu đỏ`,
      category: `nuoc_ep`,
      sprite: `dish.nuoc_ep_luu`,
      emoji: `🧃`,
      ingredients: [{ fruitId: `luu_do`, kg: 0.35 }],
      requiredEquipment: [`may_ep`, `thung_da`],
      preparationSteps: [
        {
          type: `deseed`,
          label: `Đập tách hột lựu đỏ`,
          fruit: `luu_do`,
          mode: `pomegranate`,
          count: 5,
        },
        { type: `juice`, label: `Ép hột lựu đỏ`, fruit: `luu_do`, chunks: 4 },
        Gn(`luu_do`),
        Wn(),
      ],
      salePrice: 46e3,
      suppliesCost: 3500,
      unit: `ly`,
      unlockLevel: 6,
      modifiers: { sweet: true },
      options: [`khong_duong`, `it_da`],
      employeeTimeSec: 24,
      station: `sinh_to`,
      popularity: 7,
      orderPhrases: [
        `một ly nước ép lựu`,
        `ly ép lựu đỏ`,
        `{qty} ly nước ép lựu`,
        `một ly lựu ép tươi`,
      ],
      description: `Lựu đỏ đập tách sạch vỏ trắng, ép lấy nước đỏ au, thêm chút đá: ngọt thanh dịu nhẹ, mấy chị hay dặn không đường.`,
    },
    {
      id: `tra_mang_cau`,
      name: `Trà mãng cầu`,
      category: `tra_trai_cay`,
      sprite: `dish.tra_mang_cau`,
      emoji: `🍈`,
      ingredients: [{ fruitId: `mang_cau`, kg: 0.25 }],
      requiredEquipment: [`dao`, `thot`, `binh_u_tra`, `thung_da`],
      preparationSteps: [
        { type: `peel`, label: `Tách múi mãng cầu`, fruit: `mang_cau`, strokes: 3 },
        {
          type: `steep`,
          label: `Ủ & rót trà mãng cầu`,
          fruit: `mang_cau`,
          teaColor: `#c89a32`,
          accentColor: `#eef5e4`,
          garnish: `soursop`,
        },
        Gn(`mang_cau`),
        { type: `shake`, label: `Lắc trà mãng cầu!`, shakes: 5 },
      ],
      salePrice: 48e3,
      suppliesCost: 5e3,
      unit: `ly`,
      unlockLevel: 9,
      modifiers: { sweet: true },
      options: [`it_da`],
      employeeTimeSec: 24,
      station: `sinh_to`,
      popularity: 9,
      orderPhrases: [
        `một ly trà mãng cầu`,
        `ly trà mãng cầu xiêm`,
        `{qty} ly trà mãng cầu`,
        `một ly trà mãng cầu đá`,
      ],
      description: `Mãng cầu xiêm tách múi dẻo chua, lắc chung trà ủ với đá lạnh: vừa uống vừa nhai múi, bữa nay mấy bạn trẻ kiếm hỏi hoài.`,
    },
  ];
}

export const COMBO_A_EQUIPMENT = [
  {
    id: `binh_u_tra`,
    name: `Bình ủ trà inox`,
    emoji: `🫖`,
    sprite: `equip.binh_u_tra`,
    cost: 45e4,
    minLevel: 4,
    category: `tool`,
    description: `Bình inox giữ nhiệt có vòi gạt. Sáng pha sẵn một bình trà thơm phức, mở vòi rót cái là ra ly trà đào, trà vải.`,
    repairCost: 7e4,
    power: `machine`,
  },
  {
    id: `may_pos`,
    name: `Máy tính tiền POS`,
    emoji: `🖥️`,
    sprite: `equip.may_pos`,
    cost: 16e5,
    minLevel: 4,
    category: `tool`,
    description: `Màn hình cảm ứng bấm lẹ, in bill ro ro. Khách đông khỏi lúng túng tính nhẩm, nhân viên làm cũng gọn tay hơn.`,
    effects: { prepSpeedMult: 1.08, patienceMult: 1.06, reputationPerDay: 0.25 },
    repairCost: 18e4,
    power: `machine`,
  },
  {
    id: `loa_nhac`,
    name: `Loa nhạc chill`,
    emoji: `🎵`,
    sprite: `equip.loa_nhac`,
    cost: 55e4,
    minLevel: 4,
    category: `decor`,
    description: `Cái loa nhỏ để góc quầy mở nhạc nhẹ nhàng. Ngồi chờ nước có tiếng nhạc nghe cho đỡ nóng, khách dễ tính hẳn ra.`,
    effects: { patienceMult: 1.12, reputationPerDay: 0.25, stayMult: 1.1 },
    repairCost: 8e4,
    power: `light`,
  },
];

export const COMBO_A_WHOLESALE = [
  {
    fruitId: `man_an_phuoc`,
    basePrice: 17e3,
    volatility: 0.12,
    crateKg: 14,
    tareKg: 1,
    handling: `normal`,
    spoilPerDay: 0.14,
    spoilPerDayCold: 0.04,
    demand: 0.85,
    sortCues: {
      l1: `Trái to, đỏ au căng bóng`,
      l2: `Vừa trái, đỏ hơi nhạt`,
      l3: `Nhỏ, trầy dập, nứt cuống`,
    },
  },
  {
    fruitId: `dao_gion`,
    basePrice: 30e3,
    volatility: 0.14,
    crateKg: 15,
    tareKg: 1,
    handling: `fragile`,
    spoilPerDay: 0.16,
    spoilPerDayCold: 0.05,
    demand: 0.9,
    sortCues: {
      l1: `Trái tròn đều, má hồng tươi, cứng giòn`,
      l2: `Vừa trái, hơi xanh đầu`,
      l3: `Nhỏ, mềm nhũn, dập má`,
    },
  },
  {
    fruitId: `vai_thieu`,
    basePrice: 26e3,
    volatility: 0.16,
    crateKg: 12,
    tareKg: 1,
    handling: `fragile`,
    spoilPerDay: 0.18,
    spoilPerDayCold: 0.06,
    demand: 0.9,
    sortCues: {
      l1: `Chùm đỏ ửng, trái mập, vỏ căng`,
      l2: `Trái hơi nhỏ, vỏ ngả nâu nhẹ`,
      l3: `Vỏ thâm đen, rỉ nước`,
    },
  },
  {
    fruitId: `dau_tam`,
    basePrice: 33e3,
    volatility: 0.15,
    crateKg: 8,
    tareKg: 0.5,
    handling: `fragile`,
    spoilPerDay: 0.22,
    spoilPerDayCold: 0.07,
    demand: 0.8,
    sortCues: {
      l1: `Trái to mập, tím đen chín mọng`,
      l2: `Hơi nhỏ, còn lẫn trái đỏ`,
      l3: `Bị dập nát, chảy nước tím`,
    },
  },
  {
    fruitId: `luu_do`,
    basePrice: 38e3,
    volatility: 0.14,
    crateKg: 18,
    tareKg: 1.5,
    handling: `normal`,
    spoilPerDay: 0.09,
    spoilPerDayCold: 0.03,
    demand: 0.85,
    sortCues: {
      l1: `Trái nặng tay, vỏ đỏ rực căng đều`,
      l2: `Vừa trái, vỏ hơi sần`,
      l3: `Nhỏ, nứt vỏ, thâm cuống`,
    },
  },
];

export const COMBO_A_SORT_DEFECTS = {
  man_an_phuoc: { l2: [`small`, `pale`, `spot`], l3: [`tiny`, `dap`, `nau`] },
  dao_gion: { l2: [`small`, `pale`, `spot`], l3: [`tiny`, `dap`, `nau`] },
  vai_thieu: { l2: [`small`, `spot`, `pale`], l3: [`tiny`, `dap`, `nau`] },
  dau_tam: { l2: [`small`, `pale`, `spot`], l3: [`tiny`, `dap`, `nau`] },
  luu_do: { l2: [`small`, `spot`, `pale`], l3: [`tiny`, `dap`, `nau`] },
};

export function makeComboASortNotes(R) {
  return {
    "man_an_phuoc:pale": () => R(`Đỏ hơi nhạt → loại 2`),
    "man_an_phuoc:dap": () => R(`Trầy dập, nứt cuống → loại 3`),
    "dao_gion:pale": () => R(`Hơi xanh đầu → loại 2`),
    "dao_gion:dap": () => R(`Mềm nhũn, dập má → loại 3`),
    "vai_thieu:spot": () => R(`Vỏ ngả nâu nhẹ → loại 2`),
    "vai_thieu:nau": () => R(`Vỏ thâm đen, rỉ nước → loại 3`),
    "dau_tam:pale": () => R(`Còn lẫn trái đỏ → loại 2`),
    "dau_tam:dap": () => R(`Dập nát, chảy nước tím → loại 3`),
    "luu_do:spot": () => R(`Vỏ hơi sần → loại 2`),
    "luu_do:nau": () => R(`Nứt vỏ, thâm cuống → loại 3`),
  };
}

export const COMBO_A_COLORS = {
  ol: {
    man_an_phuoc: `#c8243c`,
    dao_gion: `#f2885c`,
    vai_thieu: `#d63648`,
    dau_tam: `#6c1846`,
    luu_do: `#b81c3a`,
    man_an_phuoc_cat: `#e65066`,
    man_lac: `#d83846`,
    tra_dao_cam_sa: `#d67e2c`,
    tra_vai_thieu: `#d88c3a`,
    tra_dau_tam: `#8e2458`,
    tra_chanh_day: `#d99824`,
    nuoc_ep_luu: `#c81d4e`,
    tra_mang_cau: `#c89a32`,
  },
  mj: {
    man_an_phuoc_cat: `#e65066`,
    man_lac: `#d83846`,
    tra_dao_cam_sa: `#d67e2c`,
    tra_vai_thieu: `#d88c3a`,
    tra_dau_tam: `#8e2458`,
    tra_chanh_day: `#d99824`,
    nuoc_ep_luu: `#c81d4e`,
    tra_mang_cau: `#c89a32`,
  },
  xye: {
    man_an_phuoc: `#f8f2ee`,
    dao_gion: `#ffbd78`,
    vai_thieu: `#f6eef0`,
    dau_tam: `#7a1e52`,
    luu_do: `#d6244c`,
  },
  zye: {
    man_an_phuoc: `#e44b60`,
    dao_gion: `#f59d62`,
    vai_thieu: `#f0d6dc`,
    dau_tam: `#8a2058`,
    luu_do: `#c81d4e`,
  },
  zge: {
    man_an_phuoc: 5,
    dao_gion: 6,
    vai_thieu: 4,
    dau_tam: 3,
    luu_do: 7,
  },
};

export const COMBO_A_SPRITE_IDS = [
  `fruit.man_an_phuoc`,
  `fruit.man_an_phuoc.cut`,
  `fruit.dao_gion`,
  `fruit.dao_gion.cut`,
  `fruit.vai_thieu`,
  `fruit.vai_thieu.cut`,
  `fruit.dau_tam`,
  `fruit.dau_tam.cut`,
  `fruit.luu_do`,
  `fruit.luu_do.cut`,
  `dish.man_an_phuoc_cat`,
  `dish.man_lac`,
  `dish.tra_dao_cam_sa`,
  `dish.tra_vai_thieu`,
  `dish.tra_dau_tam`,
  `dish.tra_chanh_day`,
  `dish.nuoc_ep_luu`,
  `dish.tra_mang_cau`,
  `equip.binh_u_tra`,
  `equip.may_pos`,
  `equip.loa_nhac`,
];

// ============================================================
// PIXEL ART SPRITES (Native j / tn / en builders)
// ============================================================
export function buildComboASprites({ j, tn, en, Ge, Jo, k, Ve }) {
  // 1. Mận An Phước (bell-shaped glossy crimson rose apple)
  function manFruit() {
    let e = new j(14, 15);
    let pal = [`#7a1024`, `#a61830`, `#c8243c`, `#e6445a`, `#ff8294`];
    e.blob(
      [
        { cx: 7, cy: 9.6, rx: 5.1, ry: 4.1 },
        { cx: 7, cy: 5.6, rx: 3.1, ry: 3.1 },
      ],
      pal,
      { spec: true }
    );
    e.set(6, 2, `#4b7a2c`).set(7, 2, `#6aa63c`).set(8, 2, `#4b7a2c`).set(7, 1, `#3a5a20`);
    e.set(6, 13, `#e2e8c8`).set(7, 13, `#cdd8a8`);
    e.outline();
    return e;
  }
  function manCut() {
    let e = new j(15, 11);
    let flesh = [`#d8d0cc`, `#eae2de`, `#f8f2ee`, `#ffffff`];
    e.blob([{ cx: 4.5, cy: 5.5, rx: 3.5, ry: 3.8 }], flesh, { spec: false });
    e.blob([{ cx: 10.5, cy: 5.5, rx: 3.5, ry: 3.8 }], flesh, { spec: false });
    for (let y = 3; y <= 8; y++) {
      e.set(1, y, `#c8243c`).set(13, y, `#c8243c`);
    }
    e.set(2, 2, `#c8243c`).set(12, 2, `#c8243c`);
    e.outline();
    return e;
  }
  function manMini() {
    let e = new j(7, 8);
    e.blob(
      [
        { cx: 3.5, cy: 5.1, rx: 2.5, ry: 2.2 },
        { cx: 3.5, cy: 3.1, rx: 1.6, ry: 1.4 },
      ],
      [`#7a1024`, `#a61830`, `#c8243c`, `#e6445a`]
    );
    e.set(3, 1, `#4b7a2c`);
    e.outline();
    return e;
  }

  // 2. Đào giòn (blushing coral-orange peach with leaf)
  function daoFruit() {
    let e = new j(15, 15);
    let pal = [`#c84b36`, `#e26b48`, `#f2885c`, `#ffab76`, `#ffd29c`];
    e.blob([{ cx: 7.5, cy: 8.2, rx: 5.6, ry: 5.2 }], pal, { spec: true });
    e.set(8, 5, `#d45c3c`).set(9, 6, `#d45c3c`).set(9, 8, `#d45c3c`).set(8, 10, `#c84b36`);
    e.set(7, 2, `#5a3a20`).set(8, 2, `#4b8a32`).set(9, 1, `#68b044`).set(10, 2, `#4b8a32`);
    e.outline();
    return e;
  }
  function daoCut() {
    let e = new j(15, 11);
    let pal = [`#d96c3a`, `#f08e4c`, `#ffaf64`, `#ffcf86`, `#ffe6b2`];
    e.blob([{ cx: 4.5, cy: 5.8, rx: 3.6, ry: 3.4 }], pal, { spec: false });
    e.blob([{ cx: 10.5, cy: 5.8, rx: 3.6, ry: 3.4 }], pal, { spec: false });
    e.set(2, 4, `#e25842`).set(12, 4, `#e25842`);
    e.outline();
    return e;
  }
  function daoMini() {
    let e = new j(7, 7);
    e.blob([{ cx: 3.5, cy: 4, rx: 2.6, ry: 2.4 }], [`#c84b36`, `#e26b48`, `#f2885c`, `#ffab76`]);
    e.set(4, 1, `#589c36`);
    e.outline();
    return e;
  }

  // 3. Vải thiều (bunch of crimson bumpy lychees on leafy twig — matches pieceWord: 'chùm')
  function vaiFruit() {
    let e = new j(15, 15);
    let pal = [`#8a1828`, `#b42438`, `#d63648`, `#ee5668`, `#ff8a96`];
    e.blob([{ cx: 5.2, cy: 9.8, rx: 3.4, ry: 3.4 }], pal, {
      spec: true,
      toneAt: (x, y, n) => (Ge(x, y, 42) < 0.28 && n >= 1 ? pal[n - 1] : null),
    });
    e.blob([{ cx: 10, cy: 9.5, rx: 3.4, ry: 3.4 }], pal, {
      spec: true,
      toneAt: (x, y, n) => (Ge(x, y, 64) < 0.28 && n >= 1 ? pal[n - 1] : null),
    });
    e.blob([{ cx: 7.5, cy: 7.2, rx: 3.2, ry: 3.1 }], pal, { spec: true });
    // Brown branch + green leaves
    e.set(7, 3, `#5c3a20`).set(7, 2, `#5c3a20`).set(6, 4, `#5c3a20`).set(8, 4, `#5c3a20`);
    e.set(8, 2, `#4d8c30`).set(9, 2, `#68aa42`).set(10, 3, `#4d8c30`).set(5, 2, `#4d8c30`).set(4, 3, `#68aa42`);
    e.outline();
    return e;
  }
  function vaiCut() {
    let e = new j(15, 11);
    let flesh = [`#d6ccd0`, `#eae2e6`, `#f8f2f4`, `#ffffff`];
    e.blob([{ cx: 4.8, cy: 5.6, rx: 3.6, ry: 3.6 }], flesh, { spec: true });
    e.blob([{ cx: 10.4, cy: 5.6, rx: 3.6, ry: 3.6 }], flesh, { spec: true });
    e.set(4, 5, `#4a2414`).set(5, 5, `#6e3a20`).set(4, 6, `#3a1a0e`).set(5, 6, `#4a2414`);
    e.set(10, 5, `#4a2414`).set(11, 5, `#6e3a20`);
    e.outline();
    return e;
  }
  function vaiMini() {
    let e = new j(7, 7);
    e.blob([{ cx: 3.5, cy: 4, rx: 2.5, ry: 2.4 }], [`#8a1828`, `#b42438`, `#d63648`, `#ee5668`]);
    e.set(4, 1, `#4d8c30`);
    e.outline();
    return e;
  }

  // 4. Dâu tằm Đà Lạt (clear plastic punnet box packed with glossy dark-purple mulberries — matches pieceWord: 'hộp')
  function dautamFruit() {
    let e = new j(16, 15);
    let berries = new j(16, 15);
    let pal = [`#2c0820`, `#4c1034`, `#6c1846`, `#922862`, `#c2508c`];
    for (let [cx, cy, rx, ry] of [
      [3.6, 4.2, 2.2, 2.2],
      [7.8, 3.4, 2.4, 2.3],
      [12.0, 4.4, 2.2, 2.2],
      [5.4, 7.0, 2.4, 2.3],
      [10.2, 7.0, 2.4, 2.3],
      [7.8, 8.2, 2.4, 2.2],
    ]) {
      berries.blob([{ cx, cy, rx, ry }], pal, { spec: true });
    }
    berries.set(7, 1, `#467c2a`).set(8, 1, `#5e9e3c`).set(9, 2, `#467c2a`);
    e.stamp(berries, 0, 0);
    // Clear punnet box lower half (matching native mam_xoi / viet_quat punnet style)
    let edge = `#4f6e82`;
    let tint = `#d9eef8`;
    for (let y = 6; y <= 14; y++) {
      let inset = y >= 13 ? 1 : 0;
      for (let x = inset; x <= 15 - inset; x++) {
        if (y === 6) {
          e.set(x, y, x === 0 || x === 15 ? edge : `#f4fbff`);
        } else if (y === 14 || x === inset || x === 15 - inset) {
          e.set(x, y, edge);
        } else if (y === 7) {
          e.blend(x, y, `#ffffff`, 0.55);
        } else {
          e.blend(x, y, tint, 0.22);
        }
      }
    }
    for (let y = 8; y <= 12; y += 2) e.blend(1, y, `#ffffff`, 0.7);
    e.blend(2, 9, `#ffffff`, 0.5);
    // Plum-purple Đà Lạt label sticker on punnet front
    e.rect(9, 10, 5, 3, `#7c2458`).hline(10, 12, 11, `#fffaf0`).set(13, 12, `#4c1034`);
    e.outline(k, false, true);
    return e;
  }
  function dautamCut() {
    let e = new j(15, 11);
    let pal = [`#360a24`, `#5c143c`, `#842258`, `#b2407c`];
    e.blob([{ cx: 4.5, cy: 6, rx: 2.8, ry: 2.8 }], pal, { spec: true });
    e.blob([{ cx: 8.5, cy: 4.8, rx: 2.4, ry: 2.4 }], pal, { spec: true });
    e.blob([{ cx: 10.8, cy: 7, rx: 2.6, ry: 2.5 }], pal, { spec: true });
    e.outline();
    return e;
  }
  function dautamMini() {
    let e = new j(7, 8);
    e.blob(
      [
        { cx: 3.5, cy: 3.5, rx: 2, ry: 2 },
        { cx: 3.5, cy: 5.5, rx: 1.8, ry: 1.8 },
      ],
      [`#2c0820`, `#4c1034`, `#6c1846`, `#922862`]
    );
    e.set(3, 1, `#467c2a`);
    e.outline();
    return e;
  }

  // 5. Lựu đỏ (crowned ruby pomegranate + aril-packed half)
  function luuFruit() {
    let e = new j(15, 16);
    let pal = [`#6e0e22`, `#96142e`, `#b81c3a`, `#da3652`, `#f26a7e`];
    e.blob([{ cx: 7.5, cy: 9.2, rx: 5.6, ry: 5.3 }], pal, { spec: true });
    e.set(5, 3, `#96142e`).set(6, 4, `#b81c3a`).set(7, 2, `#b81c3a`).set(8, 4, `#b81c3a`).set(9, 3, `#96142e`);
    e.set(6, 3, `#da3652`).set(8, 3, `#da3652`).set(7, 3, `#b81c3a`);
    e.outline();
    return e;
  }
  function luuCut() {
    let e = new j(15, 11);
    let rind = [`#96142e`, `#b81c3a`, `#da3652`];
    e.blob([{ cx: 7.5, cy: 5.8, rx: 6.2, ry: 4.5 }], rind, { spec: false });
    e.blob([{ cx: 7.5, cy: 5.8, rx: 4.8, ry: 3.4 }], [`#f4e6d8`, `#fff4ea`], { spec: false });
    for (let [x, y] of [
      [5, 4], [6, 4], [5, 5], [6, 5], [9, 4], [10, 4], [9, 5], [10, 5],
      [6, 7], [7, 7], [8, 7], [9, 7], [5, 6], [10, 6],
    ]) {
      e.set(x, y, (x + y) % 2 === 0 ? `#d61840` : `#ff4468`);
    }
    e.outline();
    return e;
  }
  function luuMini() {
    let e = new j(7, 8);
    e.blob([{ cx: 3.5, cy: 4.6, rx: 2.6, ry: 2.5 }], [`#6e0e22`, `#96142e`, `#b81c3a`, `#da3652`]);
    e.set(2, 1, `#b81c3a`).set(3, 2, `#da3652`).set(4, 1, `#b81c3a`);
    e.outline();
    return e;
  }

  // Dishes
  function dishManCat() {
    return en((e) => {
      let pal = [`#d8d0cc`, `#f0e8e4`, `#ffffff`, `#e6445a`, `#c8243c`];
      e.blob([{ cx: 4, cy: 5.2, rx: 2.5, ry: 2.3 }], pal, { spec: false });
      e.blob([{ cx: 9, cy: 4.8, rx: 2.5, ry: 2.3 }], pal, { spec: false });
      e.blob([{ cx: 6.8, cy: 7.2, rx: 2.6, ry: 2.3 }], pal, { spec: false });
      e.set(2, 4, `#c8243c`).set(10, 4, `#c8243c`).set(5, 8, `#c8243c`);
      e.set(12, 8, `#e84828`).set(12, 7, `#f8a040`);
      e.outline();
      return e;
    });
  }
  function dishManLac() {
    return en((e) => {
      let pal = [`#c8243c`, `#e6445a`, `#f5d8dc`, `#ffffff`];
      e.blob([{ cx: 4, cy: 5, rx: 2.6, ry: 2.4 }], pal, { spec: false });
      e.blob([{ cx: 9, cy: 4.6, rx: 2.6, ry: 2.4 }], pal, { spec: false });
      e.blob([{ cx: 6.6, cy: 7.2, rx: 2.8, ry: 2.5 }], pal, { spec: false });
      for (let [x, y] of [[3, 5], [5, 6], [8, 4], [10, 5], [7, 7], [9, 7]]) {
        e.set(x, y, (x + y) % 2 === 0 ? `#f0682e` : `#e0201a`);
      }
      e.set(12, 8, `#f6a03a`);
      e.outline();
      return e;
    });
  }
  function dishTraDao() {
    let e = tn(`#d67e2c`, { film: true, ice: true, straw: `#48a84c`, chunks: [`#ff9e52`, `#ffd090`, `#e86a38`] });
    e.set(3, 5, `#ff9e52`).set(4, 5, `#ffd090`).set(4, 6, `#e86a38`);
    e.set(9, 4, `#68b848`).set(9, 5, `#489632`).set(8, 6, `#68b848`);
    return e;
  }
  function dishTraVai() {
    let e = tn(`#d88c3a`, { film: true, ice: true, straw: `#e85a78`, chunks: [`#ffffff`, `#f8e4ea`, `#e4ccd4`] });
    e.set(3, 6, `#ffffff`).set(4, 6, `#f8e4ea`).set(5, 7, `#ffffff`);
    return e;
  }
  function dishTraDauTam() {
    let e = tn(`#8e2458`, { film: true, ice: true, straw: `#f4d068`, chunks: [`#4c1034`, `#c94a86`, `#6c1846`] });
    e.set(3, 6, `#4c1034`).set(4, 6, `#c94a86`).set(5, 12, `#4c1034`).set(7, 14, `#4c1034`);
    return e;
  }
  function dishTraChanhDay() {
    let e = tn(`#d99824`, { film: true, ice: true, straw: `#7a3a8a`, chunks: [`#f6c844`, `#ffe484`] });
    for (let [x, y] of [[4, 11], [7, 12], [5, 14], [8, 13], [4, 15]]) {
      e.set(x, y, `#2a1b18`);
    }
    return e;
  }
  function dishNuocEpLuu() {
    let e = tn(`#c81d4e`, { film: true, ice: true, straw: `#ff6484`, chunks: [`#ff4a72`, `#961036`] });
    e.set(4, 11, `#ff7a98`).set(7, 13, `#ff7a98`).set(5, 15, `#961036`);
    return e;
  }
  function dishTraMangCau() {
    let e = tn(`#c89a32`, { film: true, ice: true, straw: `#5aa844`, chunks: [`#ffffff`, `#eef5e4`, `#d8e6c8`] });
    e.set(3, 6, `#ffffff`).set(4, 6, `#eef5e4`).set(5, 11, `#ffffff`).set(7, 13, `#eef5e4`);
    return e;
  }

  // Equipment Sprites
  function equipBinhUTra() {
    let e = new j(20, 20);
    e.hline(8, 11, 2, `#2f3440`).hline(6, 13, 3, Jo[3]).set(7, 3, Jo[4]).hline(5, 14, 4, Jo[2]);
    for (let y = 5; y <= 14; y++) {
      for (let x = 5; x <= 14; x++) {
        let c = Jo[2];
        if (x <= 6) c = Jo[3];
        if (x === 6 && y >= 6 && y <= 13) c = Jo[4];
        if (x >= 13) c = Jo[1];
        e.set(x, y, c);
      }
    }
    for (let y = 6; y <= 12; y++) {
      e.set(9, y, y <= 7 ? `#dff3ff` : `#d67e2c`);
      e.set(10, y, y <= 7 ? `#ffffff` : `#f0a448`);
    }
    // Lower spigot tap
    e.hline(15, 17, 12, `#3a3f4a`).vline(17, 12, 14, `#2f3440`).hline(16, 18, 11, `#e03a32`);
    // Stainless stand legs
    e.hline(4, 15, 15, `#2f3440`).vline(5, 16, 18, `#3a3f4a`).vline(14, 16, 18, `#22262e`);
    e.outline(k, false, true);
    e.set(8, 1, Ve(`#ffffff`, 0.65)).set(11, 0, Ve(`#ffffff`, 0.5));
    return e;
  }

  function equipMayPos() {
    let e = new j(20, 19);
    for (let y = 2; y <= 6; y++) {
      for (let x = 13; x <= 16; x++) {
        e.set(x, y, y % 2 === 0 && x > 13 && x < 16 ? `#9aa4b2` : `#ffffff`);
      }
    }
    for (let y = 5; y <= 13; y++) {
      for (let x = 3; x <= 14; x++) {
        e.set(x, y, y === 5 || x === 3 ? `#4a5260` : `#2b303a`);
      }
    }
    for (let y = 6; y <= 11; y++) {
      for (let x = 4; x <= 12; x++) {
        e.set(x, y, y === 6 ? `#78e08f` : `#38b864`);
      }
    }
    e.hline(5, 10, 7, `#e8fff0`).hline(5, 8, 9, `#ffe26a`).set(11, 9, `#ffffff`).set(11, 10, `#ffe26a`);
    for (let y = 7; y <= 14; y++) {
      for (let x = 13; x <= 17; x++) {
        e.set(x, y, x === 17 ? `#1e222a` : `#3a404c`);
      }
    }
    e.hline(7, 11, 14, `#22262e`).hline(7, 11, 15, `#3a404c`);
    e.hline(3, 17, 16, `#4a5260`).hline(3, 17, 17, `#2b303a`).hline(8, 12, 17, `#7c8696`);
    e.outline(k, false, true);
    return e;
  }

  function equipLoaNhac() {
    let e = new j(20, 18);
    for (let y = 6; y <= 16; y++) {
      for (let x = 3; x <= 16; x++) {
        let border = y === 6 || y === 16 || x === 3 || x === 16;
        e.set(x, y, border ? (y === 6 ? `#c88a4b` : `#8a5428`) : `#2b2830`);
      }
    }
    e.set(6, 5, `#e6b85c`).set(9, 5, `#d4d8e0`).set(12, 5, `#e6b85c`);
    for (let cx of [7, 13]) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          let d = dx * dx + dy * dy;
          if (d <= 4) e.set(cx + dx, 11 + dy, d === 0 ? `#e6b85c` : d <= 1 ? `#4a4854` : `#5a5868`);
        }
      }
    }
    e.outline(k, false, true);
    e.set(14, 1, `#ff785a`).set(15, 1, `#ff785a`).set(14, 2, `#ff785a`).set(14, 3, `#ff785a`).set(13, 3, `#ff9e5a`);
    e.set(6, 2, `#68d4ff`).set(7, 2, `#68d4ff`).set(6, 3, `#68d4ff`);
    return e;
  }

  return [
    manFruit().toDef(`fruit.man_an_phuoc`),
    manCut().toDef(`fruit.man_an_phuoc.cut`),
    manMini().toDef(`prop.mini.man_an_phuoc`),
    daoFruit().toDef(`fruit.dao_gion`),
    daoCut().toDef(`fruit.dao_gion.cut`),
    daoMini().toDef(`prop.mini.dao_gion`),
    vaiFruit().toDef(`fruit.vai_thieu`),
    vaiCut().toDef(`fruit.vai_thieu.cut`),
    vaiMini().toDef(`prop.mini.vai_thieu`),
    dautamFruit().toDef(`fruit.dau_tam`),
    dautamCut().toDef(`fruit.dau_tam.cut`),
    dautamMini().toDef(`prop.mini.dau_tam`),
    luuFruit().toDef(`fruit.luu_do`),
    luuCut().toDef(`fruit.luu_do.cut`),
    luuMini().toDef(`prop.mini.luu_do`),
    dishManCat().toDef(`dish.man_an_phuoc_cat`),
    dishManLac().toDef(`dish.man_lac`),
    dishTraDao().toDef(`dish.tra_dao_cam_sa`),
    dishTraVai().toDef(`dish.tra_vai_thieu`),
    dishTraDauTam().toDef(`dish.tra_dau_tam`),
    dishTraChanhDay().toDef(`dish.tra_chanh_day`),
    dishNuocEpLuu().toDef(`dish.nuoc_ep_luu`),
    dishTraMangCau().toDef(`dish.tra_mang_cau`),
    equipBinhUTra().toDef(`equip.binh_u_tra`),
    equipMayPos().toDef(`equip.may_pos`),
    equipLoaNhac().toDef(`equip.loa_nhac`),
  ];
}

// ============================================================
// 2 BRAND-NEW PIXEL-CRISP MINIGAMES:
//   1) SteepTeaStep    (type: 'steep'  — Ủ & Rót Trà Trái Cây)
//   2) DeseedFruitStep (type: 'deseed' — Bóc Vải Thiều & Đập Hạt Lựu)
// ============================================================
export function createComboAMinigames(api) {
  const {
    U, I, L, Yf, NZ, CQ, xQ, FQ, MQ, OQ, W,
    FX, LX, IX, PQ, zX, cCe, Z, Q, $ye, X, HX, UX, OX, lX, eX, $Y, $, Y, J, XY, R,
  } = api;

  // ---------- MINIGAME 1: Ủ & RÓT TRÀ TRÁI CÂY (steep) ----------
  function SteepTeaStep(e) {
    let ctx = NZ();
    let fruitId = e.step.fruit || e.fruit?.id || `dao_gion`;
    let teaColor = e.step.teaColor || `#d67e2c`;
    let accentColor = e.step.accentColor || `#ffaa5a`;
    let garnish = e.step.garnish || `peach`;
    let { finish, later } = CQ(e.onDone);
    let [popNode, spawnPop] = xQ();
    let [layout, setLayout] = I(null);
    let [phaseUI, setPhaseUI] = I(`steep`);
    let [holdingUI, setHoldingUI] = I(false);
    let needleRef = L(null);

    let st = Yf(
      () => ({
        g: null,
        phase: `steep`, // 'steep' | 'pour' | 'done'
        holding: false,
        stagePtr: null,
        steep: 0,
        steepScore: 1,
        pour: 0,
        pourScore: 1,
        garnishT: -1,
        steamT: 0,
        pourSfxT: 0,
        fin: false,
        idleSince: Y(),
        ps: new FX(),
        shake: new LX(),
        hint: null,
      }),
      []
    );
    MQ(`steep`, st);

    const STEEP_LO = 0.58;
    const STEEP_HI = 0.82;
    const POUR_LO = 0.68;
    const POUR_HI = 0.88;

    let calcGeom = (W0, H0) => {
      let key = `${W0}x${H0}`;
      if (st.g?.key === key) return st.g;
      let counterY = Math.round(H0 * 0.44);
      let by = H0 - 5;
      // Cup dimensions
      let ch = Math.round($(H0 * 0.34, 16, 26));
      let cw = Math.round($(ch * 0.74, 13, 20));
      // Raised stainless urn on a sturdy tall stand so its LOWER spigot sits cleanly above the cup rim!
      let standH = Math.max(12, ch - 2);
      let urnBottom = by - standH;
      let maxBodyH = Math.max(16, urnBottom - 16);
      let bodyH = Math.min(maxBodyH, Math.round($(H0 * 0.38, 18, 30)));
      let uw = Math.round($(bodyH * 0.82, 16, 26));
      let urnTop = urnBottom - bodyH;
      // Spigot exits near the real bottom of the urn, cleanly above the cup rim (by - ch)
      let spoutY = Math.min(by - ch - 4, urnBottom - 5);
      // Horizontal spacing with guaranteed 3px clearance between urn stand and cup edge!
      let gap = 3;
      let totalW = uw + gap + cw;
      let leftX = Math.round((W0 - totalW) / 2);
      let ux = leftX + Math.round(uw / 2);
      let cx = leftX + uw + gap + Math.round(cw / 2);
      st.g = {
        key, W: W0, H: H0, counterY, by,
        ux, uw, urnTop, urnBottom, bodyH, standH,
        spoutY, spoutStart: ux + Math.round(uw / 2),
        cx, cw, ch,
      };
      return st.g;
    };

    let finishSteepPhase = (autoOver = false) => {
      if (st.phase !== `steep` || st.fin) return;
      st.holding = false;
      st.stagePtr = null;
      setHoldingUI(false);
      let v = st.steep;
      let score = 0.55;
      let msg = R(`Trà hơi nhạt`);
      let style = `warn`;
      if (v >= STEEP_LO && v <= STEEP_HI) {
        score = 1;
        msg = R(`Ủ thơm chuẩn vị!`);
        style = `big`;
        J(`ting`, { volume: 0.48 });
      } else if ((v >= 0.42 && v < STEEP_LO) || (v > STEEP_HI && v <= 0.93 && !autoOver)) {
        score = 0.8;
        msg = v < STEEP_LO ? R(`Hơi nhạt nhẹ`) : R(`Hơi đậm vị`);
        style = `good`;
        J(`tap`, { volume: 0.38 });
      } else {
        score = 0.55;
        msg = autoOver || v > 0.93 ? R(`Ủ quá tay, hơi chát!`) : R(`Trà nhạt quá!`);
        style = `bad`;
        st.shake.kick(1.2, 0.14);
        J(`error`, { volume: 0.35 });
      }
      st.steepScore = score;
      if (layout && st.g) {
        let p = PQ(layout, st.g.ux, st.g.urnTop - 4);
        spawnPop(msg, p.left, p.top, style);
        if (score >= 0.95) IX(st.ps, st.g.ux, st.g.urnTop + 4, 10);
      }
      st.phase = `pour`;
      st.idleSince = Y();
      setPhaseUI(`pour`);
      if (needleRef.current) needleRef.current.style.left = `0%`;
    };

    let finishAll = (overfill = false) => {
      if (st.fin) return;
      st.fin = true;
      st.holding = false;
      st.stagePtr = null;
      st.phase = `done`;
      st.garnishT = 0;
      setHoldingUI(false);
      setPhaseUI(`done`);

      let pVal = st.pour;
      let pScore = 0.65;
      let pMsg = R(`Rót xong!`);
      let pStyle = `good`;
      if (!overfill && pVal >= POUR_LO && pVal <= POUR_HI) {
        pScore = 1;
        pMsg = R(`Rót chuẩn vạch!`);
        pStyle = `big`;
      } else if (!overfill && pVal >= 0.56 && pVal < POUR_LO) {
        pScore = 0.82;
        pMsg = R(`Hơi ít trà chút`);
      } else if (overfill || pVal > 0.94) {
        pScore = 0.62;
        pMsg = R(`Tràn ly chút xíu!`);
        pStyle = `warn`;
        st.shake.kick(1.3, 0.14);
      }
      st.pourScore = pScore;

      let totalQ = $(st.steepScore * 0.55 + st.pourScore * 0.45, 0.38, 1);
      ctx.bag.baseColor = teaColor;
      ctx.bag.liquidColor = teaColor;
      ctx.bag.juiceLevel = 0.62;
      ctx.bag.teaSteeped = true;

      J(`plop`, { volume: 0.45, pitch: 1.1 });
      later(() => J(`ting`, { volume: 0.5 }), 160);
      if (layout && st.g) {
        let pt = PQ(layout, st.g.cx, st.g.by - st.g.ch - 8);
        spawnPop(pMsg, pt.left, pt.top, pStyle);
        IX(st.ps, st.g.cx, st.g.by - st.g.ch + 2, 14);
      }
      let note =
        totalQ >= 0.92
          ? R(`Trà ủ thơm lừng, rót chuẩn vạch`)
          : totalQ >= 0.72
          ? R(`Trà khá ổn, vị dễ uống`)
          : R(`Ủ hoặc rót hơi lệch tay`);
      finish({ type: `steep`, quality: totalQ, note }, 850);
    };

    let startHold = () => {
      if (st.fin || st.holding) return;
      st.holding = true;
      st.idleSince = Y();
      setHoldingUI(true);
      XY(6);
      J(st.phase === `steep` ? `tap` : `pour`, { volume: 0.35 });
    };

    let endHold = () => {
      if (!st.holding || st.fin) return;
      st.holding = false;
      setHoldingUI(false);
      if (st.phase === `steep`) {
        if (st.steep >= 0.12) finishSteepPhase(false);
      } else if (st.phase === `pour`) {
        if (st.pour >= 0.52) {
          finishAll(false);
        } else if (layout && st.g) {
          let pt = PQ(layout, st.g.cx, st.g.by - st.g.ch - 6);
          spawnPop(R(`Giữ rót thêm tới vạch!`), pt.left, pt.top, `good`);
        }
      }
    };

    let drawGarnishSprite = (c, cx, cy) => {
      let spr = lX(`fruit.${fruitId}.cut`) || lX(`prop.mini.${fruitId}`);
      if (spr) {
        let sc = Math.min(1, 11 / Math.max(spr.width || 11, spr.height || 11));
        OX(c, spr, cx, cy, sc, { anchor: `center` });
        if (garnish === `peach`) {
          // Cute pixel lemongrass sprig beside peach slice
          Z(c, cx + 4, cy - 5, 2, 7, `#489632`);
          Z(c, cx + 4, cy - 5, 1, 6, `#78cc54`);
        }
        return;
      }
      $ye(c, cx, cy, 3.5, 2.5, accentColor, X.ink, 1);
    };

    const cupHalfWAt = (cw, u) => (cw / 2) * (0.74 + 0.26 * $(u, 0, 1));
    let drawUprightCup = (c, cx, by, cw, ch, fillFrac, color, t) => {
      let topY = by - ch;
      let halfAt = (u) => cupHalfWAt(cw, u);
      Q(c, cx, by + 1, cw * 0.39, 2, X.shadow);
      for (let y = topY; y < by; y++) {
        let hw = halfAt((by - y) / ch);
        Z(c, Math.round(cx - hw), y, Math.round(hw * 2), 1, `rgba(214,236,250,0.35)`);
      }
      let fillH = Math.round(ch * $(fillFrac, 0, 1));
      for (let y = by - fillH; y < by; y++) {
        let hw = Math.max(1, halfAt((by - y) / ch) - 1);
        Z(c, Math.round(cx - hw), y, Math.round(hw * 2), 1, color);
      }
      let liqTopY = by - fillH;
      if (fillH > 1) {
        let topHW = Math.max(1, halfAt(fillH / ch) - 1);
        Z(c, Math.round(cx - topHW), liqTopY, Math.round(topHW * 2), 1, eX(color, 0.25));
        Z(c, Math.round(cx - topHW / 2 + Math.sin(t * 2) * topHW * 0.3), liqTopY, 3, 1, `rgba(255,255,255,0.7)`);
      }
      for (let y = topY; y <= by; y++) {
        let hw = halfAt((by - y) / ch);
        Z(c, Math.round(cx - hw) - 1, y, 1, 1, X.glassEdge);
        Z(c, Math.round(cx + hw), y, 1, 1, X.glassEdge);
      }
      let botHW = halfAt(0);
      let rimHW = halfAt(1);
      Z(c, Math.round(cx - botHW), by, Math.round(botHW * 2), 1, X.glassEdge);
      Z(c, Math.round(cx - rimHW) - 1, topY - 1, Math.round(rimHW * 2) + 2, 2, X.glassEdge);
      let sheenH = Math.max(2, Math.round(ch * 0.5));
      for (let y = topY + 3; y < topY + 3 + sheenH && y < by; y++) {
        let hw = halfAt((by - y) / ch);
        Z(c, Math.round(cx - hw) + 2, y, 1, 1, `rgba(255,255,255,0.8)`);
      }
    };

    let draw = (c, dim, dt, t) => {
      let g = calcGeom(dim.W, dim.H);
      st.ps.update(dt);
      st.shake.update(dt);

      if (st.holding && !st.fin) {
        if (st.phase === `steep`) {
          st.steep = Math.min(1, st.steep + dt * 0.38);
          if (needleRef.current) needleRef.current.style.left = `${st.steep * 100}%`;
          st.steamT += dt;
          if (st.steamT > 0.14) {
            st.steamT = 0;
            st.ps.emit(
              1,
              { x: g.ux + (Math.random() - 0.5) * 8, y: g.urnTop - 2, color: `#ffffff`, kind: `sq`, g: -22, drag: 1.5 },
              { vx: [-3, 3], vy: [-12, -5], life: [0.35, 0.6], size: [1, 2] }
            );
          }
          if (st.steep >= 1) finishSteepPhase(true);
        } else if (st.phase === `pour`) {
          st.pour = Math.min(1, st.pour + dt * 0.56);
          if (needleRef.current) needleRef.current.style.left = `${st.pour * 100}%`;
          st.pourSfxT += dt;
          if (st.pourSfxT > 0.24) {
            st.pourSfxT = 0;
            J(`pour`, { volume: 0.22, pitch: 0.95 + st.pour * 0.35 });
          }
          if (Math.random() < 0.45) {
            let liqTop = g.by - Math.round(g.ch * st.pour);
            st.ps.emit(
              1,
              { x: g.cx + (Math.random() - 0.5) * 4, y: liqTop, color: accentColor, kind: `sq`, g: 45, drag: 2 },
              { vx: [-10, 10], vy: [-16, -6], life: [0.18, 0.32], size: [1, 1] }
            );
          }
          if (st.pour >= 0.98) finishAll(true);
        }
      }
      if (st.garnishT >= 0) st.garnishT = Math.min(1, st.garnishT + dt * 3.4);

      c.save();
      c.translate(st.shake.dx, st.shake.dy);
      zX(c, g.W, g.H, g.counterY);

      let curTea =
        st.steep < 0.55
          ? $Y(`#f4e6a4`, teaColor, st.steep / 0.55)
          : st.steep <= 0.85
          ? teaColor
          : $Y(teaColor, `#3f1b0c`, (st.steep - 0.85) / 0.15);

      let ux0 = Math.round(g.ux - g.uw / 2);
      let uy0 = g.urnTop;
      let ub = g.urnBottom;

      // Ground shadow under stand legs
      Q(c, g.ux, g.by + 1, g.uw * 0.56, 2, X.shadow);

      // Stainless Stand (2 sturdy legs + crossbar + top tray) with crisp X.ink border
      Z(c, ux0 + 1, ub, 3, g.standH, X.ink);
      Z(c, ux0 + 2, ub, 1, g.standH - 1, `#6c788a`);
      Z(c, ux0 + g.uw - 4, ub, 3, g.standH, X.ink);
      Z(c, ux0 + g.uw - 3, ub, 1, g.standH - 1, `#545e6e`);
      Z(c, ux0 + 3, g.by - 3, g.uw - 6, 2, X.ink);
      Z(c, ux0 - 1, ub - 1, g.uw + 2, 3, X.ink);
      Z(c, ux0, ub, g.uw, 1, `#4a5260`);

      // Main Stainless Tea Urn Body with 1px X.ink pixel outline
      Z(c, ux0 - 1, uy0 + 2, g.uw + 2, g.bodyH - 2, X.ink);
      Z(c, ux0, uy0 + 3, g.uw, g.bodyH - 4, `#aeb9c7`);
      Z(c, ux0 + 1, uy0 + 3, 3, g.bodyH - 4, `#dce5f0`);
      Z(c, ux0 + 2, uy0 + 4, 1, g.bodyH - 6, `#ffffff`);
      Z(c, ux0 + g.uw - 3, uy0 + 3, 3, g.bodyH - 4, `#738092`);
      Z(c, ux0 + g.uw - 1, uy0 + 3, 1, g.bodyH - 4, `#566170`);

      // Side black handle on left
      Z(c, ux0 - 3, uy0 + 6, 2, 6, X.ink);
      Z(c, ux0 - 2, uy0 + 7, 1, 4, `#3a404c`);

      // Stepped dome lid + knob with X.ink outline
      Z(c, ux0 - 2, uy0 + 1, g.uw + 4, 3, X.ink);
      Z(c, ux0 - 1, uy0 + 2, g.uw + 2, 1, `#c8d3e0`);
      Z(c, ux0 + 1, uy0, g.uw - 2, 2, X.ink);
      Z(c, ux0 + 2, uy0 + 1, g.uw - 4, 1, `#dce5f0`);
      Z(c, g.ux - 3, uy0 - 2, 6, 3, X.ink);
      Z(c, g.ux - 2, uy0 - 1, 4, 1, `#4a5260`);

      // Front Sight Glass showing live brewed tea color & bobbing tea infuser
      let gw = Math.max(6, Math.round(g.uw * 0.34));
      let gh = Math.max(10, Math.round(g.bodyH * 0.62));
      let gx = Math.round(g.ux - gw / 2);
      let gy = uy0 + 6;
      Z(c, gx - 1, gy - 1, gw + 2, gh + 2, X.ink);
      Z(c, gx, gy, gw, gh, `#e6f4fc`);
      let urnFill = Math.max(0.24, 0.88 - st.pour * 0.48);
      let fh = Math.round(gh * urnFill);
      Z(c, gx, gy + gh - fh, gw, fh, curTea);
      Z(c, gx, gy + gh - fh, 1, fh, eX(curTea, 0.25));
      // Tea infuser basket gently dipping inside sight glass during steep
      let bob = st.phase === `steep` && st.holding ? Math.sin(t * 9) * 1.8 : 0;
      let infY = Math.round(gy + 2 + (st.phase === `steep` ? st.steep * 3 : 0) + bob);
      Z(c, g.ux, gy, 1, Math.max(1, infY - gy), `#4a5260`);
      Z(c, g.ux - 2, infY, 4, 4, X.ink);
      Z(c, g.ux - 1, infY + 1, 2, 2, `#8c5c28`);

      // Short, realistic lower spigot + red flip lever sitting right above the cup!
      let pipeStart = g.spoutStart;
      let nozzleX = g.cx;
      let sy = g.spoutY;
      Z(c, pipeStart, sy - 1, nozzleX - pipeStart + 3, 4, X.ink);
      Z(c, pipeStart, sy, nozzleX - pipeStart + 2, 2, `#98a4b4`);
      Z(c, nozzleX - 1, sy + 2, 3, 3, X.ink);
      Z(c, nozzleX, sy + 2, 1, 2, `#6c788a`);
      // Red tap handle (upright when pouring, flat when closed)
      let leverOpen = st.phase === `pour` && st.holding;
      if (leverOpen) {
        Z(c, nozzleX - 1, sy - 5, 3, 4, X.ink);
        Z(c, nozzleX, sy - 4, 1, 3, `#f04238`);
      } else {
        Z(c, nozzleX - 2, sy - 3, 5, 3, X.ink);
        Z(c, nozzleX - 1, sy - 2, 3, 1, `#f04238`);
      }

      // Pouring stream directly from nozzle into cup
      if (leverOpen) {
        let liqY = g.by - Math.round(g.ch * st.pour);
        let streamTop = sy + 5;
        let streamH = Math.max(2, liqY - streamTop);
        Z(c, nozzleX - 1, streamTop, 2, streamH, curTea);
        Z(c, nozzleX - 1, streamTop + Math.floor((t * 28) % Math.max(2, streamH)), 1, 2, eX(curTea, 0.35));
      }

      // Ly thủy tinh đứng đúng chiều (miệng rộng hơn đáy) ngay dưới vòi bình ủ
      drawUprightCup(c, g.cx, g.by, g.cw, g.ch, st.pour, curTea, t);

      // Clean target line markers on cup edges during pour phase
      if (st.phase === `pour`) {
        let targetFrac = (POUR_LO + POUR_HI) / 2;
        let targetY = g.by - Math.round(g.ch * targetFrac);
        let halfW = Math.round(cupHalfWAt(g.cw, targetFrac));
        Z(c, g.cx - halfW - 5, targetY - 1, 4, 3, X.ink);
        Z(c, g.cx - halfW - 4, targetY, 3, 1, `#78e864`);
        Z(c, g.cx + halfW + 1, targetY - 1, 4, 3, X.ink);
        Z(c, g.cx + halfW + 1, targetY, 3, 1, `#78e864`);
      }

      // Crisp fruit garnish sprite dropping into the cup on completion
      if (st.garnishT >= 0) {
        let liqTop = g.by - Math.round(g.ch * Math.max(0.62, st.pour));
        let ease = 1 - Math.pow(1 - st.garnishT, 2);
        let dropY = Math.round(liqTop - (1 - ease) * 14);
        drawGarnishSprite(c, g.cx, dropY);
      }

      // Native tap/hold hand prompt when idle
      if (!st.fin && !st.holding && Y() - st.idleSince > 1.2) {
        let tx = st.phase === `steep` ? g.ux : nozzleX;
        let ty = st.phase === `steep` ? uy0 + 2 : sy - 2;
        UX(c, tx, ty, t);
      }

      st.ps.draw(c);
      st.hint = { phase: st.phase, done: st.fin };
      c.restore();
    };

    let loPct = (phaseUI === `steep` ? STEEP_LO : POUR_LO) * 100;
    let hiPct = (phaseUI === `steep` ? STEEP_HI : POUR_HI) * 100;

    return U(`div`, {
      class: `mg-step mg-steep`,
      children: [
        U(FQ, {
          draw,
          onLayout: setLayout,
          onDown: (pt) => {
            if (st.fin || st.stagePtr !== null) return;
            st.stagePtr = pt.id;
            startHold();
          },
          onUp: (pt) => {
            if (st.stagePtr === pt.id) {
              st.stagePtr = null;
              endHold();
            }
          },
          children: [
            U(`div`, {
              class: `mg-meter`,
              children: [
                U(`div`, {
                  class: `mg-meter-bar`,
                  children: [
                    U(`div`, { class: `mg-meter-zone`, style: { left: 0, width: `${loPct}%`, background: `#ffe39a` } }),
                    U(`div`, {
                      class: `mg-meter-zone`,
                      style: { left: `${loPct}%`, width: `${hiPct - loPct}%`, background: `#9fdc6e` },
                    }),
                    U(`div`, { class: `mg-meter-zone`, style: { left: `${hiPct}%`, right: 0, background: `#ff9d8a` } }),
                    U(`div`, {
                      class: `mg-needle`,
                      ref: needleRef,
                      style: { left: `${Math.round((phaseUI === `steep` ? st.steep : st.pour) * 100)}%` },
                    }),
                  ],
                }),
                U(`div`, {
                  class: `mg-meter-labels`,
                  children:
                    phaseUI === `steep`
                      ? [
                          U(`span`, { style: { left: `${loPct / 2}%` }, children: R(`nhạt`) }),
                          U(`span`, { style: { left: `${(loPct + hiPct) / 2}%` }, children: R(`chuẩn vị`) }),
                          U(`span`, { style: { left: `${(hiPct + 100) / 2}%` }, children: R(`chát`) }),
                        ]
                      : [
                          U(`span`, { style: { left: `${loPct / 2}%` }, children: R(`ít trà`) }),
                          U(`span`, { style: { left: `${(loPct + hiPct) / 2}%` }, children: R(`chuẩn vạch`) }),
                          U(`span`, { style: { left: `${(hiPct + 100) / 2}%` }, children: R(`tràn`) }),
                        ],
                }),
              ],
            }),
            popNode,
          ],
        }),
        U(`div`, {
          class: `mg-controls mg-controls-center`,
          children: U(OQ, {
            onStart: startHold,
            onEnd: endHold,
            disabled: phaseUI === `done`,
            class: !holdingUI && phaseUI !== `done` ? `mg-pulse` : ``,
            children: R(
              phaseUI === `steep`
                ? holdingUI
                  ? `ĐANG Ủ TRÀ…`
                  : `GIỮ ĐỂ Ủ TRÀ`
                : phaseUI === `pour`
                ? holdingUI
                  ? `ĐANG RÓT TRÀ…`
                  : `GIỮ ĐỂ RÓT TRÀ`
                : `Xong ✓`
            ),
          }),
        }),
      ],
    });
  }

  // ---------- MINIGAME 2: BÓC VẢI THIỀU / ĐẬP HỘT LỰU (deseed) ----------
  function DeseedFruitStep(e) {
    let ctx = NZ();
    let mode = e.step.mode === `pomegranate` ? `pomegranate` : `lychee`;
    let total = $(Math.round(e.step.count) || (mode === `pomegranate` ? 5 : 4), 3, 8);
    let { finish, elapsed, later } = CQ(e.onDone);
    let [popNode, spawnPop] = xQ();
    let [layout, setLayout] = I(null);
    let [doneUI, setDoneUI] = I(0);

    let st = Yf(
      () => ({
        g: null,
        done: 0,
        // Lychee state: 'peel' -> 'pit' -> next fruit
        sub: `peel`,
        peelHits: 0,
        drag: null,
        slideT: 1,
        pitFly: null, // {x,y,vx,vy}
        hopFly: null, // {t,x0,y0,x1,y1}
        // Pomegranate state
        pulsePhase: 0,
        spoonAnim: 0,
        recoilT: 0,
        lastTapT: -9,
        pithCount: 0,
        perfectHits: 0,
        misses: 0,
        seeds: [],
        bowlFill: 0,
        fin: false,
        idleSince: Y(),
        ps: new FX(),
        shake: new LX(),
        hint: null,
      }),
      []
    );
    MQ(`deseed`, st);

    let calcGeom = (W0, H0) => {
      let key = `${W0}x${H0}`;
      if (st.g?.key === key) return st.g;
      let counterY = Math.round(H0 * 0.44);
      let by = H0 - 5;
      if (mode === `lychee`) {
        let fr = Math.round($(Math.min(W0 * 0.14, H0 * 0.22), 9, 15));
        let fx = Math.round(W0 * 0.34);
        let fy = Math.round(by - fr - 3);
        let bw = Math.round($(W0 * 0.30, 26, 42));
        let bh = Math.round($(bw * 0.42, 11, 18));
        let bx = Math.round(W0 * 0.72);
        st.g = { key, W: W0, H: H0, counterY, by, fx, fy, fr, bx, bw, bh };
      } else {
        let bw = Math.round($(W0 * 0.38, 30, 50));
        let bh = Math.round($(bw * 0.34, 11, 18));
        let fr = Math.round($(Math.min(W0 * 0.14, H0 * 0.18), 9, 13));
        let fx = Math.round(W0 * 0.48);
        // Position half-pomegranate cleanly above bowl with space for falling ruby seeds and top spoon clearance
        let gap = Math.max(9, Math.round(H0 * 0.15));
        let fy = Math.max(fr + 14, Math.round(by - bh - gap));
        st.g = { key, W: W0, H: H0, counterY, by, fx, fy, fr, bx: fx, bw, bh };
      }
      return st.g;
    };

    let finishStep = () => {
      if (st.fin) return;
      st.fin = true;
      let sec = elapsed();
      let q = 1;
      let note = ``;
      if (mode === `lychee`) {
        let targetSec = total * 2.4;
        let timePen = Math.max(0, (sec - targetSec) / 14) * 0.28;
        let missPen = st.misses * 0.05;
        q = $(1 - timePen - missPen, 0.45, 1);
        ctx.bag.deseeded = true;
        ctx.bag.lycheeCount = total;
        note =
          q >= 0.9
            ? R(`Bóc vải khéo, cơm trắng nguyên vẹn`)
            : q >= 0.7
            ? R(`Tách hột khá gọn tay`)
            : R(`Bóc hơi chậm tay chút`);
      } else {
        let pithPen = st.pithCount * 0.09;
        let bonus = st.perfectHits >= Math.ceil(total * 0.6) ? 0.08 : 0;
        q = $(0.96 + bonus - pithPen, 0.45, 1);
        ctx.bag.deseeded = true;
        ctx.bag.liquidColor = `#c81d4e`;
        ctx.bag.juiceLevel = 0.25;
        note =
          st.pithCount === 0 && q >= 0.92
            ? R(`Tách hột lựu sạch bong, đỏ au!`)
            : st.pithCount > 1
            ? R(`Có vài mảnh vỏ trắng hơi chát`)
            : R(`Hột lựu rơi đều, khá đẹp`);
      }
      J(`ting`, { volume: 0.5 });
      if (layout && st.g) {
        IX(st.ps, st.g.bx, st.g.by - st.g.bh, 16);
        let pt = PQ(layout, st.g.bx, st.g.by - st.g.bh - 10);
        spawnPop(
          mode === `lychee` ? R(`Vải trắng mọng!`) : R(`Đầy tô hột lựu!`),
          pt.left,
          pt.top,
          `big`
        );
      }
      finish({ type: `deseed`, quality: q, note }, 750);
    };

    let crackLychee = () => {
      if (st.fin || st.sub !== `peel`) return;
      st.peelHits++;
      XY(6);
      J(`peel`, { volume: 0.36, pitch: 1.1 + st.peelHits * 0.15 });
      if (st.g) {
        st.ps.emit(
          6,
          { x: st.g.fx, y: st.g.fy, color: `#d63648`, kind: `sq`, g: 90, drag: 1.5 },
          { vx: [-34, 34], vy: [-30, -8], life: [0.28, 0.5], size: [1, 2], colors: [`#d63648`, `#b42438`, `#ee5668`] }
        );
      }
      if (st.peelHits >= 2) {
        st.sub = `pit`;
        st.peelHits = 0;
        if (layout && st.g && st.done === 0) {
          let pt = PQ(layout, st.g.fx, st.g.fy - st.g.fr - 4);
          spawnPop(R(`Bấm vô hột để tách!`), pt.left, pt.top, `good`);
        }
      }
    };

    let popLycheeSeed = () => {
      if (st.fin || st.sub !== `pit`) return;
      XY(9);
      J(`plop`, { volume: 0.48, pitch: 1.35 });
      st.done++;
      setDoneUI(st.done);
      if (st.g) {
        st.pitFly = { x: st.g.fx, y: st.g.fy, vx: -40, vy: -54 };
        st.hopFly = {
          t: 0,
          x0: st.g.fx,
          y0: st.g.fy,
          x1: st.g.bx,
          y1: st.g.by - Math.round(st.g.bh * 0.65),
        };
        st.ps.emit(
          5,
          { x: st.g.fx, y: st.g.fy, color: `#ffffff`, kind: `sq`, g: 55, drag: 2 },
          { vx: [-22, 22], vy: [-24, -6], life: [0.22, 0.4], size: [1, 2], colors: [`#ffffff`, `#f8e4ea`] }
        );
        if (layout && st.done === Math.ceil(total / 2)) {
          let pt = PQ(layout, st.g.bx, st.g.by - st.g.bh - 8);
          spawnPop(R(`Tách gọn ghê!`), pt.left, pt.top, `good`);
        }
      }
      if (st.done >= total) {
        later(finishStep, 260);
      } else {
        st.sub = `peel`;
        st.peelHits = 0;
        st.slideT = 0;
      }
    };

    let hitPomegranate = () => {
      if (st.fin || mode !== `pomegranate`) return;
      let now = Y();
      st.idleSince = now;
      let tooFast = now - st.lastTapT < 0.24;
      st.lastTapT = now;
      st.spoonAnim = 1;
      st.recoilT = 1;
      XY(8);

      let pulseVal = (Math.sin(st.pulsePhase) + 1) / 2;
      let isSweet = !tooFast && pulseVal >= 0.56;

      if (tooFast) {
        st.pithCount++;
        st.shake.kick(1.3, 0.14);
        J(`chop`, { volume: 0.32, pitch: 0.8 });
        if (layout && st.g) {
          let pt = PQ(layout, st.g.fx, st.g.fy - st.g.fr - 5);
          spawnPop(R(`Chậm nhịp chút, kẻo rớt vỏ trắng!`), pt.left, pt.top, `warn`);
        }
      } else if (isSweet) {
        st.perfectHits++;
        st.done++;
        setDoneUI(st.done);
        st.shake.kick(0.8, 0.08);
        J(`chop`, { volume: 0.4, pitch: 1.15 });
        J(`ting`, { volume: 0.28, pitch: 1.35 });
        if (layout && st.g && (st.perfectHits === 1 || st.done === Math.ceil(total / 2))) {
          let pt = PQ(layout, st.g.fx, st.g.fy - st.g.fr - 5);
          spawnPop(R(`Đập chuẩn! Rơi nguyên chùm!`), pt.left, pt.top, `good`);
        }
      } else {
        st.done++;
        setDoneUI(st.done);
        st.shake.kick(0.6, 0.08);
        J(`chop`, { volume: 0.36, pitch: 1.0 });
      }

      if (st.g) {
        let countSeeds = isSweet ? 14 : tooFast ? 5 : 9;
        for (let i = 0; i < countSeeds; i++) {
          let isPith = tooFast && i < 2;
          st.seeds.push({
            x: st.g.fx + (Math.random() - 0.5) * st.g.fr * 1.35,
            y: st.g.fy + 2 + Math.random() * 2,
            vx: (Math.random() - 0.5) * 22,
            vy: 14 + Math.random() * 22,
            color: isPith ? `#f5ead8` : i % 3 === 0 ? `#ff4d6d` : i % 2 === 0 ? `#e81c48` : `#a80f30`,
          });
        }
      }
      st.bowlFill = Math.min(1, st.done / total);
      if (st.done >= total) {
        later(finishStep, 280);
      }
    };

    // Crisp pixel bowl with 1px X.ink dark outline matching native game style
    let drawCrispBowl = (c, bx, by, bw, bh, fillCount, isPom) => {
      let halfTop = Math.round(bw / 2);
      Q(c, bx, by + 1, halfTop * 0.86, 2, X.shadow);
      // Base foot
      Z(c, Math.round(bx - halfTop * 0.45), by - 1, Math.round(bw * 0.45), 2, X.ink);

      let rimY = by - bh;

      // For lychee: draw nestled white lychees sitting INSIDE bowl rim (drawn BEFORE front rim lip so they sit cleanly inside!)
      if (!isPom) {
        // Inner bowl back rim & cavity
        Z(c, bx - halfTop, rimY, bw, 3, X.ink);
        Z(c, bx - halfTop + 1, rimY + 1, bw - 2, 2, `#d4dde6`);
        let shownCount = st.hopFly && st.hopFly.t < 1 ? Math.max(0, fillCount - 1) : fillCount;
        let slots = [
          [-6, 1], [0, 1], [6, 1],
          [-3, -2], [3, -2],
          [-7, -1], [7, -1], [0, -4],
        ];
        for (let i = 0; i < Math.min(shownCount, slots.length); i++) {
          let [dx, dy] = slots[i];
          $ye(c, bx + dx, rimY + dy, 3.6, 3.2, `#f6f0f4`, X.ink, 1);
          Z(c, bx + dx - 1, rimY + dy - 1, 1, 1, `#ffffff`);
        }
      }

      // Outer bowl walls (scanlines with crisp 1px X.ink dark border)
      for (let row = 0; row < bh; row++) {
        let frac = row / Math.max(1, bh - 1);
        let hw = Math.max(4, Math.round(halfTop * (1 - frac * frac * 0.38)));
        let y = rimY + row;
        Z(c, bx - hw - 1, y, (hw + 1) * 2, 1, X.ink);
        if (row < bh - 1) {
          if (isPom) {
            Z(c, bx - hw, y, hw * 2, 1, row === 0 ? `#d6edf8` : `rgba(218,238,250,0.52)`);
          } else {
            let bodyCol = row < 2 ? `#ffffff` : frac > 0.62 ? `#c8d2dc` : `#e9eff5`;
            Z(c, bx - hw, y, hw * 2, 1, bodyCol);
          }
        }
      }

      // Pomegranate ruby seeds mounding cleanly inside glass bowl
      if (isPom && st.bowlFill > 0) {
        let hFill = Math.max(2, Math.round((bh - 3) * st.bowlFill));
        for (let row = 0; row < hFill; row++) {
          let y = by - 2 - row;
          let fracFromTop = (y - rimY) / Math.max(1, bh - 1);
          let hw = Math.max(3, Math.round(halfTop * (1 - fracFromTop * fracFromTop * 0.38)) - 1);
          for (let x = bx - hw; x < bx + hw; x += 2) {
            let h = (x * 7 + y * 13) & 3;
            Z(c, x, y, Math.min(2, bx + hw - x), 1, h === 0 ? `#ff4d6d` : h === 1 ? `#e81c48` : `#a80f30`);
          }
        }
        // Any bitter pith flakes visibly sitting on top of seeds
        for (let p = 0; p < Math.min(st.pithCount, 3); p++) {
          Z(c, bx - 5 + p * 5, by - 2 - hFill, 2, 1, `#f5ead8`);
        }
        // Glass bowl sheen on left wall
        Z(c, bx - halfTop + 3, rimY + 2, 1, Math.max(3, bh - 5), `rgba(255,255,255,0.75)`);
        Z(c, bx - halfTop, rimY, bw, 1, `#ffffff`);
      } else if (!isPom) {
        // Subtle ceramic sheen & decorative blue stripe
        Z(c, bx - halfTop + 3, rimY + 3, 1, Math.max(2, Math.round(bh * 0.45)), `#ffffff`);
        Z(c, bx - Math.round(halfTop * 0.72), rimY + 3, Math.round(bw * 0.72), 1, `#6c92b8`);
      }
    };

    // Crisp integer-pixel wooden spoon (zero rotation blur!)
    let drawPixelSpoon = (c, baseX, baseY, struck) => {
      if (struck) {
        // Horizontal tapping pose right on top of pomegranate dome
        Z(c, baseX - 5, baseY - 2, 7, 5, X.ink);
        Z(c, baseX - 4, baseY - 1, 5, 3, `#d49658`);
        Z(c, baseX - 3, baseY - 1, 3, 1, `#ecc084`);
        Z(c, baseX + 1, baseY - 1, 12, 3, X.ink);
        Z(c, baseX + 2, baseY, 10, 1, `#b87a42`);
        // Crisp 3-pixel impact sparks under spoon head
        Z(c, baseX - 5, baseY + 3, 1, 1, `#fff6c8`);
        Z(c, baseX - 2, baseY + 4, 1, 1, `#ffffff`);
        Z(c, baseX + 1, baseY + 3, 1, 1, `#fff6c8`);
      } else {
        // Raised diagonal ready pose (stepped pixel art, zero distortion, stays below meter bar)
        let hx = baseX;
        let hy = baseY - 3;
        Z(c, hx - 4, hy - 2, 7, 5, X.ink);
        Z(c, hx - 3, hy - 1, 5, 3, `#d49658`);
        Z(c, hx - 2, hy - 1, 3, 1, `#ecc084`);
        for (let i = 0; i < 8; i++) {
          let sx = hx + 2 + i;
          let sy = hy - Math.floor(i * 0.38);
          Z(c, sx, sy - 1, 2, 3, X.ink);
          Z(c, sx, sy, 1, 1, i % 2 === 0 ? `#c88a4b` : `#a86c34`);
        }
      }
    };

    // Crisp half-pomegranate dome (flat cut face pointing down, dome up with calyx crown — never upside-down!)
    let drawHalfPomegranate = (c, fx, fy, fr) => {
      let rx = Math.round(fr * 1.1);
      let ry = Math.round(fr * 0.88);
      // Subtle signature 3-prong pomegranate calyx crown on upper-left of dome
      let crX = fx - Math.round(rx * 0.62);
      let crY = fy - Math.round(ry * 0.78);
      Z(c, crX - 2, crY - 2, 5, 4, X.ink);
      Z(c, crX - 1, crY - 1, 1, 2, `#96142e`);
      Z(c, crX, crY - 2, 1, 3, `#b81c3a`);
      Z(c, crX + 1, crY - 1, 1, 2, `#da3652`);

      // 1. Draw upper crimson half-dome row by row from top (-ry) down to cut rim (0)
      for (let dy = -ry; dy <= 0; dy++) {
        let t = dy / ry; // -1 at top .. 0 at flat cut rim
        let hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
        let y = fy + dy;
        Z(c, fx - hw - 1, y, (hw + 1) * 2, 1, X.ink);
        if (dy > -ry && hw > 1) {
          Z(c, fx - hw, y, hw * 2, 1, `#b81c3a`);
          if (hw > 3) {
            let hiW = Math.max(1, Math.round(hw * 0.52));
            Z(c, fx - hw + 1, y, hiW, 1, `#da3652`);
            Z(c, fx + hw - 2, y, 2, 1, `#8a1228`);
          }
        }
      }
      // Glossy pixel shine on dome top-left
      Z(c, fx - Math.round(rx * 0.42), fy - Math.round(ry * 0.6), 3, 2, `#f47a8e`);
      Z(c, fx - Math.round(rx * 0.32), fy - Math.round(ry * 0.7), 2, 1, `#ffb4c0`);

      // 2. Crisp flat cut rim & exposed ruby arils along the bottom (dy = 1..3)
      Z(c, fx - rx - 1, fy + 1, (rx + 1) * 2, 3, X.ink);
      Z(c, fx - rx, fy + 1, rx * 2, 1, `#f5e6d2`); // creamy pith rim
      // Exposed ruby seeds packed along open underside
      for (let dx = -rx + 2; dx <= rx - 3; dx += 2) {
        Z(c, fx + dx, fy + 2, 2, 1, (dx & 2) === 0 ? `#ff4d6d` : `#d61840`);
      }
      Z(c, fx - rx + 1, fy + 2, 1, 1, `#f5e6d2`);
      Z(c, fx + rx - 2, fy + 2, 1, 1, `#f5e6d2`);
    };

    let draw = (c, dim, dt, t) => {
      let g = calcGeom(dim.W, dim.H);
      st.ps.update(dt);
      st.shake.update(dt);
      st.slideT = Math.min(1, st.slideT + dt * 4.5);
      st.pulsePhase += dt * 4.0;
      st.spoonAnim = Math.max(0, st.spoonAnim - dt * 5.2);
      st.recoilT = Math.max(0, st.recoilT - dt * 6);

      if (st.pitFly) {
        st.pitFly.x += st.pitFly.vx * dt;
        st.pitFly.y += st.pitFly.vy * dt;
        st.pitFly.vy += 170 * dt;
        if (st.pitFly.y > g.H + 10) st.pitFly = null;
      }

      if (st.hopFly) {
        st.hopFly.t = Math.min(1, st.hopFly.t + dt * 3.8);
        if (st.hopFly.t >= 1) st.hopFly = null;
      }

      if (st.seeds.length) {
        let stopY = g.by - Math.round(g.bh * 0.48);
        for (let i = st.seeds.length - 1; i >= 0; i--) {
          let s0 = st.seeds[i];
          s0.x += s0.vx * dt;
          s0.y += s0.vy * dt;
          s0.vy += 155 * dt;
          if (s0.y >= stopY) st.seeds.splice(i, 1);
        }
      }

      c.save();
      c.translate(st.shake.dx, st.shake.dy);
      zX(c, g.W, g.H, g.counterY);

      if (mode === `lychee`) {
        // Draw crisp porcelain bowl on right
        drawCrispBowl(c, g.bx, g.by, g.bw, g.bh, st.done, false);

        // Hopping clean white lychee flying into bowl
        if (st.hopFly) {
          let u = st.hopFly.t;
          let hx = Math.round(st.hopFly.x0 + (st.hopFly.x1 - st.hopFly.x0) * u);
          let hy = Math.round(st.hopFly.y0 + (st.hopFly.y1 - st.hopFly.y0) * u - Math.sin(u * Math.PI) * 18);
          $ye(c, hx, hy, 4.5, 4, `#faf6f8`, X.ink, 1);
          Z(c, hx - 2, hy - 2, 2, 1, `#ffffff`);
        }

        // Draw active lychee on left-center
        if (!st.fin) {
          let ox = Math.round((1 - st.slideT) * -24);
          let fx = g.fx + ox;
          let fy = g.fy;
          let fr = g.fr;
          Q(c, fx, g.by + 1, fr * 0.85, 2, X.shadow);

          if (st.sub === `peel`) {
            // Base orb with crisp 1px X.ink dark outline
            $ye(c, fx, fy, fr, fr * 0.94, `#c8283c`, X.ink, 1);
            // Highlight & bumpy lychee dimples
            Q(c, fx - 2, fy - 2, fr * 0.62, fr * 0.56, `#e4465a`);
            for (let [dx, dy] of [[-4, -3], [4, -3], [-3, 3], [4, 3], [0, -5], [1, 5]]) {
              Z(c, fx + dx, fy + dy, 2, 1, `#941828`);
            }
            // Half-peeled state: top cap peeled away cleanly revealing glossy white lychee flesh!
            if (st.peelHits >= 1) {
              for (let dy = -Math.round(fr * 0.85); dy <= -1; dy++) {
                let norm = dy / (fr * 0.94);
                let hw = Math.max(1, Math.round((fr - 1) * Math.sqrt(Math.max(0, 1 - norm * norm))));
                Z(c, fx - hw, fy + dy, hw * 2, 1, dy < -fr * 0.45 ? `#ffffff` : `#f4edf2`);
              }
              // Crisp jagged red shell peel lip separating white flesh from red lower shell
              for (let dx = -fr + 2; dx <= fr - 2; dx += 2) {
                let zig = (dx & 2) === 0 ? -1 : 0;
                Z(c, fx + dx, fy + zig, 2, 1, X.ink);
                Z(c, fx + dx, fy + zig + 1, 2, 1, `#f28898`);
              }
            } else {
              // Cute stem & 2 green leaves with crisp X.ink border
              Z(c, fx - 1, fy - fr - 2, 3, 3, X.ink);
              Z(c, fx, fy - fr - 1, 1, 2, `#6b4426`);
              Z(c, fx + 1, fy - fr - 3, 6, 4, X.ink);
              Z(c, fx + 2, fy - fr - 2, 4, 2, `#58a836`);
              Z(c, fx + 3, fy - fr - 2, 2, 1, `#82d458`);
            }
          } else {
            // Fully peeled pearl-white lychee with glossy dark-brown seed in center
            $ye(c, fx, fy, fr * 0.92, fr * 0.88, `#efe7ec`, X.ink, 1);
            Q(c, fx - 2, fy - 2, fr * 0.62, fr * 0.56, `#ffffff`);
            // Glossy dark brown seed (subtle pulse scale in integer pixels)
            let pAdd = Math.sin(t * 8) > 0.3 ? 0.5 : 0;
            let srx = Math.max(3.5, fr * 0.36 + pAdd);
            let sry = Math.max(3, fr * 0.32 + pAdd);
            $ye(c, fx, fy, srx, sry, `#5a2d18`, X.ink, 1);
            Z(c, fx - 1, fy - 1, 2, 1, `#a86a44`);
            // Crisp pixel target corners around seed (zero blurry c.arc!)
            let br = Math.round(srx + 2 + (Math.sin(t * 8) > 0 ? 1 : 0));
            Z(c, fx - br, fy - br, 2, 1, `#ff9e2c`);
            Z(c, fx - br, fy - br, 1, 2, `#ff9e2c`);
            Z(c, fx + br - 1, fy - br, 2, 1, `#ff9e2c`);
            Z(c, fx + br, fy - br, 1, 2, `#ff9e2c`);
            Z(c, fx - br, fy + br, 2, 1, `#ff9e2c`);
            Z(c, fx - br, fy + br - 1, 1, 2, `#ff9e2c`);
            Z(c, fx + br - 1, fy + br, 2, 1, `#ff9e2c`);
            Z(c, fx + br, fy + br - 1, 1, 2, `#ff9e2c`);
          }

          // Native hand prompt when idle
          if (Y() - st.idleSince > 1.2) {
            if (st.sub === `peel`) {
              HX(c, fx - fr, fy, fx + fr, fy, t, 1.1);
            } else {
              UX(c, fx, fy, t);
            }
          }
        }

        // Popped brown seed flying away
        if (st.pitFly) {
          $ye(c, Math.round(st.pitFly.x), Math.round(st.pitFly.y), 3.2, 2.8, `#5a2d18`, X.ink, 1);
        }
      } else {
        // POMEGRANATE MODE (100% pixel-crisp, properly oriented!)
        drawCrispBowl(c, g.bx, g.by, g.bw, g.bh, st.done, true);

        // Falling ruby seeds
        for (let s0 of st.seeds) {
          Z(c, Math.round(s0.x), Math.round(s0.y), 2, 2, s0.color);
          Z(c, Math.round(s0.x), Math.round(s0.y), 1, 1, `#ffb4c4`);
        }

        let bounceY = Math.round(st.recoilT * 3);
        let fy = g.fy + bounceY;
        drawHalfPomegranate(c, g.fx, fy, g.fr);

        // Crisp pixel rhythm target indicator on top of dome (no blurry arc!)
        if (!st.fin) {
          let pv = (Math.sin(st.pulsePhase) + 1) / 2;
          let isSweet = pv >= 0.56;
          let rPx = Math.round(3 + pv * 4);
          let cy = fy - Math.round(g.fr * 0.44);
          let col = isSweet ? `#8ef068` : `#ffd874`;
          // Crisp pixel target corners pulsing on pomegranate back
          Z(c, g.fx - rPx, cy - rPx, 2, 1, col);
          Z(c, g.fx - rPx, cy - rPx, 1, 2, col);
          Z(c, g.fx + rPx - 1, cy - rPx, 2, 1, col);
          Z(c, g.fx + rPx, cy - rPx, 1, 2, col);
          Z(c, g.fx - rPx, cy + rPx, 2, 1, col);
          Z(c, g.fx - rPx, cy + rPx - 1, 1, 2, col);
          Z(c, g.fx + rPx - 1, cy + rPx, 2, 1, col);
          Z(c, g.fx + rPx, cy + rPx - 1, 1, 2, col);
          if (isSweet) {
            Z(c, g.fx - 1, cy, 3, 1, `#ffffff`);
            Z(c, g.fx, cy - 1, 1, 3, `#ffffff`);
          }
        }

        // Crisp pixel wooden spoon tapping the dome
        let spX = g.fx + Math.round(g.fr * 0.48);
        let spY = fy - Math.round(g.fr * 0.85);
        drawPixelSpoon(c, spX, spY, st.spoonAnim > 0.35);

        // Native tap hand if idle
        if (!st.fin && Y() - st.idleSince > 1.4) {
          UX(c, g.fx, fy - Math.round(g.fr * 0.45), t);
        }
      }

      st.ps.draw(c);
      st.hint = { phase: mode, done: st.fin };
      c.restore();
    };

    return U(`div`, {
      class: `mg-step mg-deseed`,
      children: [
        U(FQ, {
          draw,
          onLayout: setLayout,
          onDown: (pt) => {
            if (!st.g || st.fin) return;
            st.idleSince = Y();
            if (mode === `pomegranate`) {
              hitPomegranate();
              return;
            }
            let dx = pt.x - st.g.fx;
            let dy = pt.y - st.g.fy;
            let dist = Math.hypot(dx, dy);
            if (st.sub === `peel`) {
              st.drag = { id: pt.id, startX: pt.x, startY: pt.y, swiped: false };
              if (dist <= st.g.fr * 2.1) crackLychee();
            } else if (st.sub === `pit`) {
              if (dist <= st.g.fr * 1.55) {
                popLycheeSeed();
              } else {
                st.misses++;
                J(`tap`, { volume: 0.25, pitch: 0.7 });
              }
            }
          },
          onMove: (pt) => {
            if (mode !== `lychee` || !st.drag || st.drag.id !== pt.id || st.fin) return;
            if (st.sub === `peel` && !st.drag.swiped && Math.hypot(pt.x - st.drag.startX, pt.y - st.drag.startY) >= 8) {
              st.drag.swiped = true;
              crackLychee();
            }
          },
          onUp: (pt) => {
            if (st.drag?.id === pt.id) st.drag = null;
          },
          children: [
            U(`div`, {
              class: `mg-meter`,
              children: [
                U(`div`, {
                  class: `mg-meter-bar`,
                  children: U(`div`, {
                    class: `mg-meter-fill`,
                    style: {
                      width: `${Math.min(1, doneUI / total) * 100}%`,
                      background: mode === `pomegranate` ? `#e81c48` : `#e6586e`,
                    },
                  }),
                }),
                U(`div`, {
                  class: `mg-meter-labels`,
                  children: [
                    U(`span`, {
                      style: { left: `24%` },
                      children: R(mode === `pomegranate` ? `Gõ nhịp tách hột lựu` : `Bóc vỏ & bấm tách hột`),
                    }),
                    U(`span`, { style: { left: `88%` }, children: [Math.min(doneUI, total), `/`, total] }),
                  ],
                }),
              ],
            }),
            popNode,
          ],
        }),
        mode === `pomegranate` &&
          U(`div`, {
            class: `mg-controls mg-controls-center`,
            children: U(W, {
              size: `lg`,
              variant: `yellow`,
              disabled: doneUI >= total,
              onClick: hitPomegranate,
              children: R(doneUI >= total ? `Xong ✓` : `GÕ TÁCH HỘT`),
            }),
          }),
      ],
    });
  }

  return { SteepTeaStep, DeseedFruitStep };
}

// ============================================================
// ENGLISH TRANSLATIONS (Seamless VI / EN support)
// ============================================================
export const COMBO_A_EN_FRUITS = {
  man_an_phuoc: {
    name: `Rose apple (mận An Phước)`,
    shortName: `rose apples`,
    mixName: `rose apple`,
    pieceWord: `fruit`,
    qualities: [`deep red`, `crisp`, `sweet`, `juicy`, `clean`],
    wholeOrder: {
      phrases: [
        `{kg} kilo of rose apples`,
        `about {kg} kilo of crisp rose apples`,
        `{kg} kilo of red rose apples`,
        `{kg} kilo of rose apples for chili salt`,
      ],
    },
  },
  dao_gion: {
    name: `Crisp peach (đào giòn)`,
    shortName: `peaches`,
    mixName: `peach`,
    pieceWord: `fruit`,
    qualities: [`rosy blush`, `crunchy`, `fragrant`, `sweet`, `firm`],
    wholeOrder: {
      phrases: [
        `{kg} kilo of crisp peaches`,
        `about {kg} kilo of blushing peaches`,
        `{kg} kilo of fresh peaches`,
        `{kg} kilo of peaches for iced tea`,
      ],
    },
  },
  vai_thieu: {
    name: `Lychee (vải thiều)`,
    shortName: `lychees`,
    mixName: `lychee`,
    pieceWord: `bunch`,
    qualities: [`thick flesh`, `tiny seed`, `honey sweet`, `blushing red`, `fresh stem`],
    wholeOrder: {
      phrases: [
        `{kg} kilo of lychees`,
        `about {kg} kilo of sweet lychees`,
        `{kg} kilo of fresh lychees`,
        `{kg} kilo of juicy lychees`,
      ],
    },
  },
  dau_tam: {
    name: `Đà Lạt mulberry (dâu tằm)`,
    shortName: `mulberries`,
    mixName: `mulberry`,
    pieceWord: `box`,
    qualities: [`deep purple`, `ripe`, `sweet-tart`, `fresh-picked`, `even berries`],
    wholeOrder: {
      phrases: [
        `a box of mulberries`,
        `a box of Đà Lạt mulberries`,
        `a box of ripe mulberries`,
        `a box of mulberries for syrup`,
      ],
    },
  },
  luu_do: {
    name: `Red pomegranate (lựu đỏ)`,
    shortName: `pomegranates`,
    mixName: `pomegranate`,
    pieceWord: `fruit`,
    qualities: [`ruby seeds`, `juicy`, `mildly sweet`, `firm skin`, `heavy`],
    wholeOrder: {
      phrases: [
        `{kg} kilo of red pomegranates`,
        `about {kg} kilo of sweet pomegranates`,
        `{kg} kilo of ruby pomegranates`,
        `{kg} kilo of pomegranates for juicing`,
      ],
    },
  },
};

const enSteps = (...labels) => labels.map((label) => ({ label }));

export const COMBO_A_EN_RECIPES = {
  man_an_phuoc_cat: {
    name: `Cut rose apple`,
    unit: `box`,
    preparationSteps: enSteps(`Cut rose apple`, `Box it up`, `Add requested salt`),
    orderPhrases: [`a box of cut rose apple`, `cut rose apples`, `{qty} boxes of cut rose apple`],
    description: `Crisp crimson An Phước rose apples sliced clean — everyone asks for a packet of chili salt on the side.`,
  },
  man_lac: {
    name: `Shaken rose apple (mận lắc)`,
    unit: `box`,
    preparationSteps: enSteps(`Cut rose apple`, `Box it up`, `Season with shrimp salt, sugar, chili`, `Shake it up!`),
    orderPhrases: [`a box of shaken rose apple`, `rose apple with shrimp salt`, `{qty} boxes of shaken rose apple`],
    description: `Crunchy rose apple wedges shaken with shrimp salt, sugar and chili: salty, sweet, spicy and addictive.`,
  },
  tra_dao_cam_sa: {
    name: `Peach lemongrass tea`,
    unit: `cup`,
    preparationSteps: enSteps(`Slice crisp peach`, `Steep & pour peach tea`, `Add ice & sugar`, `Shake chilled!`),
    orderPhrases: [`a peach lemongrass tea`, `a cup of peach iced tea`, `{qty} peach lemongrass teas`],
    description: `Freshly steeped amber tea fragrant with orange and lemongrass, topped with crunchy peach slices over ice.`,
  },
  tra_vai_thieu: {
    name: `Lychee iced tea`,
    unit: `cup`,
    preparationSteps: enSteps(`Peel & pit lychees`, `Steep & pour lychee tea`, `Add ice & sugar`, `Shake chilled!`),
    orderPhrases: [`a lychee iced tea`, `a cup of lychee tea`, `{qty} lychee iced teas`],
    description: `Freshly peeled, pitted lychees dropped into chilled steeped tea — crisp, sweet and gently aromatic.`,
  },
  tra_dau_tam: {
    name: `Mulberry iced tea`,
    unit: `cup`,
    preparationSteps: enSteps(`Steep & pour mulberry tea`, `Add ice & sugar`, `Shake chilled!`),
    orderPhrases: [`a mulberry iced tea`, `a Đà Lạt mulberry tea`, `{qty} mulberry iced teas`],
    description: `Ripe Đà Lạt mulberries shaken with chilled steeped tea: vivid ruby-purple and refreshing sweet-tart.`,
  },
  tra_chanh_day: {
    name: `Passion fruit tea`,
    unit: `cup`,
    preparationSteps: enSteps(`Halve passion fruit`, `Steep & pour passion tea`, `Add ice & sugar`, `Shake chilled!`),
    orderPhrases: [`a passion fruit tea`, `a cup of iced passion tea`, `{qty} passion fruit teas`],
    description: `Fresh passion fruit mixed with chilled steeped tea and crunchy seeds — beats the midday heat.`,
  },
  nuoc_ep_luu: {
    name: `Red pomegranate juice`,
    unit: `cup`,
    preparationSteps: enSteps(`Tap out ruby seeds`, `Juice pomegranate`, `Add ice & sugar`, `Pour into the cup`),
    orderPhrases: [`a pomegranate juice`, `a cup of fresh pomegranate juice`, `{qty} pomegranate juices`],
    description: `Cleanly deseeded ruby pomegranate arils pressed fresh over ice — mild, clean sweetness.`,
  },
  tra_mang_cau: {
    name: `Soursop iced tea`,
    unit: `cup`,
    preparationSteps: enSteps(`Peel soursop segments`, `Steep & pour soursop tea`, `Add ice & sugar`, `Shake chilled!`),
    orderPhrases: [`a soursop iced tea`, `a cup of soursop tea`, `{qty} soursop iced teas`],
    description: `Chewy tangy soursop segments shaken into chilled steeped tea — young folks ask for it nonstop.`,
  },
};

export const COMBO_A_EN_EQUIP = {
  binh_u_tra: {
    name: `Stainless tea brewer`,
    description: `Insulated stainless steel tea dispenser with a spigot. Brew a fresh batch each morning to unlock Fruit Teas!`,
  },
  may_pos: {
    name: `POS cash register`,
    description: `Snappy touchscreen POS with receipt printer. Keeps rush hour smooth, speeds up staff and boosts daily reputation.`,
  },
  loa_nhac: {
    name: `Chill acoustic speaker`,
    description: `A cozy speaker playing mellow acoustic tunes. Makes waiting in the Sài Gòn heat much easier on customers.`,
  },
};

export const COMBO_A_EN_SORT = {
  man_an_phuoc: {
    sortCues: {
      l1: `Big, glossy deep-red skin`,
      l2: `Medium, slightly pale red`,
      l3: `Small, bruised, split stem`,
    },
  },
  dao_gion: {
    sortCues: {
      l1: `Round, rosy blush, crisp firm`,
      l2: `Medium, slightly green tip`,
      l3: `Small, mushy, bruised cheek`,
    },
  },
  vai_thieu: {
    sortCues: {
      l1: `Red cluster, plump, taut shell`,
      l2: `Smaller, slightly brownish shell`,
      l3: `Dark bruised shell, leaking`,
    },
  },
  dau_tam: {
    sortCues: {
      l1: `Plump, glossy dark-purple ripe`,
      l2: `Smaller, mixed with red berries`,
      l3: `Crushed, leaking purple juice`,
    },
  },
  luu_do: {
    sortCues: {
      l1: `Heavy, bright crimson taut rind`,
      l2: `Medium, slightly rough skin`,
      l3: `Small, cracked rind, dark crown`,
    },
  },
};

export const COMBO_A_EN_UI = {
  "Trà trái cây": `Fruit tea`,
  "Giữ để ủ trà tới vùng xanh, rồi giữ để rót trà tới vạch ly": `Hold to steep into the green zone, then hold to pour tea to the cup line`,
  "Vuốt hoặc chạm bóc vỏ đỏ, rồi bấm vô hột nâu để tách": `Swipe or tap to peel the red shell, then tap the brown seed to pop it out`,
  "Gõ đều nhịp lên lưng trái lựu cho hột đỏ rơi xuống tô · đừng gõ vội kẻo rớt vỏ trắng": `Tap rhythmically on the pomegranate back to shower ruby seeds · don’t spam or bitter white pith drops`,
  "GIỮ ĐỂ Ủ TRÀ": `HOLD TO STEEP`,
  "ĐANG Ủ TRÀ…": `STEEPING…`,
  "GIỮ ĐỂ RÓT TRÀ": `HOLD TO POUR TEA`,
  "ĐANG RÓT TRÀ…": `POURING TEA…`,
  "GÕ TÁCH HỘT": `TAP SEEDS OUT`,
  "nhạt": `light`,
  "chuẩn vị": `just right`,
  "chát": `bitter`,
  "ít trà": `low`,
  "chuẩn vạch": `on line`,
  "tràn": `spill`,
  "Trà hơi nhạt": `Tea is a bit light`,
  "Rót xong!": `Poured!`,
  "Ủ thơm chuẩn vị!": `Perfectly steeped!`,
  "Hơi nhạt nhẹ": `Slightly light`,
  "Hơi đậm vị": `A bit strong`,
  "Ủ quá tay, hơi chát!": `Over-steeped, bitter!`,
  "Trà nhạt quá!": `Too weak!`,
  "Rót chuẩn vạch!": `Spot-on pour!`,
  "Hơi ít trà chút": `A touch low`,
  "Tràn ly chút xíu!": `Spilled a bit!`,
  "Giữ rót thêm tới vạch!": `Hold longer to reach the line!`,
  "Trà ủ thơm lừng, rót chuẩn vạch": `Aromatic steep, spot-on pour`,
  "Trà khá ổn, vị dễ uống": `Nice balanced tea`,
  "Ủ hoặc rót hơi lệch tay": `Steep or pour was a bit off`,
  "Bóc vỏ & bấm tách hột": `Peel & pop seed`,
  "Gõ nhịp tách hột lựu": `Tap rhythmically`,
  "Bấm vô hột để tách!": `Tap the seed to pop it!`,
  "Tách gọn ghê!": `Clean pop!`,
  "Vải trắng mọng!": `Juicy clean lychees!`,
  "Đầy tô hột lựu!": `Bowl full of ruby seeds!`,
  "Chậm nhịp chút, kẻo rớt vỏ trắng!": `Slow down, avoid bitter pith!`,
  "Đập chuẩn! Rơi nguyên chùm!": `Great rhythm! Ruby shower!`,
  "Bóc vải khéo, cơm trắng nguyên vẹn": `Cleanly peeled & pitted lychees`,
  "Tách hột khá gọn tay": `Pretty neat pitting`,
  "Bóc hơi chậm tay chút": `A bit slow peeling`,
  "Tách hột lựu sạch bong, đỏ au!": `Pure ruby seeds, zero bitter pith!`,
  "Có vài mảnh vỏ trắng hơi chát": `A few bitter white pith bits got in`,
  "Hột lựu rơi đều, khá đẹp": `Nice even pomegranate seeds`,
};

if (typeof window !== `undefined`) {
  window.__ttcComboA = {
    COMBO_A_FRUITS,
    makeComboADishes,
    COMBO_A_EQUIPMENT,
    COMBO_A_WHOLESALE,
    COMBO_A_SORT_DEFECTS,
    makeComboASortNotes,
    COMBO_A_COLORS,
    COMBO_A_SPRITE_IDS,
    buildComboASprites,
    createComboAMinigames,
    COMBO_A_EN_FRUITS,
    COMBO_A_EN_RECIPES,
    COMBO_A_EN_EQUIP,
    COMBO_A_EN_SORT,
    COMBO_A_EN_UI,
  };
}
