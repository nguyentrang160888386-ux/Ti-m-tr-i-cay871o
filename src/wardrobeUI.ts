// Khu Vực Thay Đồ Chủ Tiệm (Dressing Room & HD Vector Outfit/Accessory System)
// Giữ nguyên 100% model và animation gốc của 2 nhân vật chính (Anh chủ & Chị chủ),
// kết hợp lớp vẽ Vector HD sắc nét cho trang phục & phụ kiện.

import { getInternalGameV } from './antiCheat';

declare global {
  interface Window {
    __TTC_WARDROBE?: any;
    __TTC_CHAR_ENGINE?: {
      Rz: (look: any, facing?: string, pose?: string, frame?: number, apron?: boolean, mood?: string, hd?: boolean) => HTMLCanvasElement;
      $z: (look: any, mood?: string, size?: number) => string;
      fv: (owner: string, raw?: boolean) => any;
      Qz?: Map<any, any>;
      Nz?: Map<any, any>;
    };
  }
}

export interface OwnerCustomWardrobe {
  presetId?: string;
  skin: string;
  hair: string;
  hairColor: string;
  top: string;
  topColor: string;
  topSubColor?: string;
  hdTopStyle: string; // 'none' | 'aodai' | 'vest' | 'hawaii' | 'sailor' | 'royal' | 'biker' | 'chef' | 'idol' | 'baba_silk'
  bottom: string;
  bottomColor: string;
  hat: string; // base hat: 'none' | 'cap' | 'nonla' | 'bucket' | 'headband' | 'helmet'
  hatColor: string;
  hdHat: string; // 'none' | 'crown' | 'catears' | 'bunnyears' | 'silk_bow' | 'flower_crown' | 'beret' | 'chef_hat' | 'halo'
  hdHatColor: string;
  hdFace: string; // 'none' | 'round_glasses' | 'aviator_sun' | 'heart_glasses' | 'star_glasses' | 'mask' | 'blush_hearts' | 'monocle'
  hdFaceColor: string;
  apronOn: boolean;
  apronColor: string;
  hdExtra: string; // 'none' | 'khan_ran' | 'red_scarf' | 'pearl_neck' | 'crossbody_bag' | 'handbag' | 'backpack' | 'basket' | 'boba_cup' | 'fruit_fan' | 'angel_wings' | 'butterfly_wings' | 'royal_cape'
  hdExtraColor: string;
  shoes: string; // 'dep' | 'sneaker' | 'guoc'
  shoeColor: string;
  customized?: boolean;
}

const STORAGE_KEY = 'ttc.wardrobe.v1';

const DEFAULT_ANH: OwnerCustomWardrobe = {
  presetId: 'default_shop',
  skin: '#e9b98f',
  hair: 'short',
  hairColor: '#2a1d16',
  top: 'tshirt',
  topColor: '#2f7a3a',
  topSubColor: '#f7c948',
  hdTopStyle: 'none',
  bottom: 'pants',
  bottomColor: '#3b3f5c',
  hat: 'cap',
  hatColor: '#d9412f',
  hdHat: 'none',
  hdHatColor: '#f7c948',
  hdFace: 'none',
  hdFaceColor: '#3a2c28',
  apronOn: true,
  apronColor: '#f7c948',
  hdExtra: 'none',
  hdExtraColor: '#d9412f',
  shoes: 'dep',
  shoeColor: '#5b8fd0',
  customized: false,
};

const DEFAULT_CHI: OwnerCustomWardrobe = {
  presetId: 'default_shop',
  skin: '#f0c7a0',
  hair: 'ponytail',
  hairColor: '#2a1d16',
  top: 'tshirt',
  topColor: '#e86a8a',
  topSubColor: '#f7c948',
  hdTopStyle: 'none',
  bottom: 'pants',
  bottomColor: '#3b3f5c',
  hat: 'none',
  hatColor: '#e86a8a',
  hdHat: 'none',
  hdHatColor: '#e86a8a',
  hdFace: 'none',
  hdFaceColor: '#3a2c28',
  apronOn: true,
  apronColor: '#f7c948',
  hdExtra: 'none',
  hdExtraColor: '#e86a8a',
  shoes: 'dep',
  shoeColor: '#5b8fd0',
  customized: false,
};

// Palette Definitions
const SKIN_PALETTE = [
  { hex: '#fce0c8', vi: 'Trắng hồng', en: 'Porcelain', id: 'Cerah' },
  { hex: '#f0c7a0', vi: 'Trắng sáng', en: 'Fair', id: 'Terang' },
  { hex: '#e9b98f', vi: 'Tự nhiên', en: 'Natural', id: 'Alami' },
  { hex: '#dfa678', vi: 'Bánh mật nhẹ', en: 'Warm honey', id: 'Madu' },
  { hex: '#c98b5b', vi: 'Rám nắng khỏe', en: 'Sun-kissed', id: 'Sawo matang' },
  { hex: '#a96e44', vi: 'Nâu giòn', en: 'Deep bronze', id: 'Perunggu' },
];

const HAIR_COLORS = [
  '#2a1d16', '#4a2e1f', '#72462c', '#9c623e',
  '#c98c42', '#e2b857', '#8f2436', '#c83e5b',
  '#e87a9f', '#6e4f8f', '#3b6ea5', '#2e7d5b',
  '#d8d4ce', '#8c929e',
];

const CLOTH_COLORS = [
  '#2f7a3a', '#e86a8a', '#d9412f', '#f7c948',
  '#2d6fd1', '#6e4f8f', '#249991', '#e07a2e',
  '#3b3f5c', '#222634', '#7a4b32', '#fff8ee',
  '#f4b8c8', '#9be58c', '#7ec8f8', '#b89eff',
];

const BOTTOM_COLORS = [
  '#3b3f5c', '#222634', '#4d6b99', '#6e5239',
  '#8c6d4f', '#f5efe6', '#d9412f', '#2f7a3a',
  '#e86a8a', '#6e4f8f', '#f7c948', '#70798c',
];

const ACC_COLORS = [
  '#f7c948', '#d9412f', '#e86a8a', '#2f7a3a',
  '#2d6fd1', '#6e4f8f', '#fff8ee', '#2a1d16',
  '#e07a2e', '#249991', '#b8860b', '#7ec8f8',
];

const SHOE_COLORS = [
  '#5b8fd0', '#f2efe8', '#2a2421', '#8a5a33',
  '#d9412f', '#e86a8a', '#f7c948', '#2f7a3a',
  '#6e4f8f', '#e07a2e',
];

// Presets (Full Outfit Sets)
export interface OutfitPreset {
  id: string;
  vi: string;
  en: string;
  idLang: string;
  descVi: string;
  descEn: string;
  descId: string;
  badgeColor: string;
  iconKind: string;
  apply: (owner: 'anh' | 'chi', cur: OwnerCustomWardrobe) => Partial<OwnerCustomWardrobe>;
}

const OUTFIT_PRESETS: OutfitPreset[] = [
  {
    id: 'default_shop',
    vi: 'Chủ Tiệm Truyền Thống',
    en: 'Classic Fruit Shop',
    idLang: 'Pemilik Toko Klasik',
    descVi: 'Trang phục tạp dề vàng quen thuộc của tiệm trái cây',
    descEn: 'Signature golden apron & comfy tee',
    descId: 'Celemek kuning khas toko buah',
    badgeColor: '#2f7a3a',
    iconKind: 'preset_default',
    apply: (owner) => owner === 'chi' ? { ...DEFAULT_CHI, customized: false } : { ...DEFAULT_ANH, customized: false },
  },
  {
    id: 'tet_aodai',
    vi: 'Áo Dài Tết Sài Gòn',
    en: 'Saigon Tet Ao Dai',
    idLang: 'Ao Dai Festival',
    descVi: 'Áo dài gấm thêu hoa mai vàng & vòng hào quang may mắn',
    descEn: 'Silk brocade Ao Dai with golden blossom embroidery',
    descId: 'Ao Dai sutra sulaman bunga emas',
    badgeColor: '#d9412f',
    iconKind: 'preset_aodai',
    apply: (owner) => ({
      top: owner === 'chi' ? 'dress' : 'aobaba',
      topColor: '#d93829',
      topSubColor: '#f7c948',
      hdTopStyle: 'aodai',
      bottom: owner === 'chi' ? 'long_skirt' : 'pants',
      bottomColor: '#fff8ee',
      hat: 'none',
      hdHat: owner === 'chi' ? 'halo' : 'none',
      hdHatColor: '#f7c948',
      hdFace: 'none',
      apronOn: false,
      hdExtra: 'fruit_fan',
      hdExtraColor: '#f7c948',
      shoes: 'guoc',
      shoeColor: '#8a5a33',
      customized: true,
    }),
  },
  {
    id: 'mientay_baba',
    vi: 'Áo Bà Ba Miền Tây',
    en: 'Mekong Silk Ba Ba',
    idLang: 'Sutra Mekong Klasik',
    descVi: 'Áo bà ba lụa mát rượi, khăn rằn Nam Bộ & nón lá quê hương',
    descEn: 'Mekong Delta silk tunic, checkered scarf & conical hat',
    descId: 'Baju sutra Mekong, syal kotak & caping',
    badgeColor: '#c98b42',
    iconKind: 'preset_baba',
    apply: (owner) => ({
      top: 'aobaba',
      topColor: owner === 'chi' ? '#f49cb8' : '#8c583a',
      topSubColor: '#fff8ee',
      hdTopStyle: 'baba_silk',
      bottom: 'pants',
      bottomColor: '#222634',
      hat: 'nonla',
      hatColor: '#e6d08e',
      hdHat: 'none',
      hdFace: 'none',
      apronOn: false,
      hdExtra: 'khan_ran',
      hdExtraColor: '#f4f1ea',
      shoes: 'dep',
      shoeColor: '#8a5a33',
      customized: true,
    }),
  },
  {
    id: 'ceo_vest',
    vi: 'Tổng Tài Thương Gia',
    en: 'Executive CEO Suit',
    idLang: 'Jas Eksekutif CEO',
    descVi: 'Vest giám đốc lịch lãm, cà vạt đỏ & kính râm phi công',
    descEn: 'Tailored blazer suit, silk tie & aviator sunglasses',
    descId: 'Jas rapi, dasi sutra & kacamata hitam',
    badgeColor: '#2c3e6b',
    iconKind: 'preset_vest',
    apply: () => ({
      top: 'office',
      topColor: '#252b3d',
      topSubColor: '#d9412f',
      hdTopStyle: 'vest',
      bottom: 'pants',
      bottomColor: '#222634',
      hat: 'none',
      hdHat: 'none',
      hdFace: 'aviator_sun',
      hdFaceColor: '#1d1a1f',
      apronOn: false,
      hdExtra: 'boba_cup',
      hdExtraColor: '#d99b66',
      shoes: 'guoc',
      shoeColor: '#2a2421',
      customized: true,
    }),
  },
  {
    id: 'royal_fruit',
    vi: 'Hoàng Gia Trái Cây',
    en: 'Fruit Kingdom Royalty',
    idLang: 'Bangsawan Kerajaan Buah',
    descVi: 'Lễ phục hoàng gia cầu vai vàng, vương miện ngọc & áo choàng',
    descEn: 'Regal tunic with gold epaulets, gem crown & royal cape',
    descId: 'Pakaian kerajaan dengan mahkota permata & jubah',
    badgeColor: '#8a3ab8',
    iconKind: 'preset_royal',
    apply: (owner) => ({
      top: owner === 'chi' ? 'dress' : 'jacket',
      topColor: owner === 'chi' ? '#7b3fc4' : '#2a4d9c',
      topSubColor: '#f7c948',
      hdTopStyle: 'royal',
      bottom: 'pants',
      bottomColor: '#fff8ee',
      hat: 'none',
      hdHat: 'crown',
      hdHatColor: '#f7c948',
      hdFace: 'none',
      apronOn: false,
      hdExtra: 'royal_cape',
      hdExtraColor: '#d93829',
      shoes: 'guoc',
      shoeColor: '#f7c948',
      customized: true,
    }),
  },
  {
    id: 'summer_hawaii',
    vi: 'Mùa Hè Nhiệt Đới',
    en: 'Tropical Hawaii Vibes',
    idLang: 'Musim Panas Tropis',
    descVi: 'Sơ mi hoa nhiệt đới rực rỡ, quần short biển & trà sữa mát lạnh',
    descEn: 'Floral Aloha shirt, beach shorts & iced boba tea',
    descId: 'Kemeja bunga tropis, celana pendek & boba segar',
    badgeColor: '#1f9e89',
    iconKind: 'preset_hawaii',
    apply: (owner) => ({
      top: 'shirt',
      topColor: '#1ca39c',
      topSubColor: '#ff6f7d',
      hdTopStyle: 'hawaii',
      bottom: 'shorts',
      bottomColor: '#f5efe6',
      hat: 'bucket',
      hatColor: '#f7c948',
      hdHat: owner === 'chi' ? 'flower_crown' : 'none',
      hdHatColor: '#ff6f7d',
      hdFace: 'aviator_sun',
      hdFaceColor: '#1d1a1f',
      apronOn: false,
      hdExtra: 'boba_cup',
      hdExtraColor: '#e09f67',
      shoes: 'dep',
      shoeColor: '#e07a2e',
      customized: true,
    }),
  },
  {
    id: 'sailor_school',
    vi: 'Thanh Xuân Thủy Thủ',
    en: 'Sailor Academy Style',
    idLang: 'Seragam Pelaut Muda',
    descVi: 'Áo cổ thủy thủ viền trắng, nơ đỏ & balo đi học thanh xuân',
    descEn: 'Crisp navy sailor collar, crimson ribbon & school backpack',
    descId: 'Kerah pelaut biru tua, pita merah & ransel',
    badgeColor: '#2d6fd1',
    iconKind: 'preset_sailor',
    apply: (owner) => ({
      top: 'uniform',
      topColor: '#fff8ee',
      topSubColor: '#264b8c',
      hdTopStyle: 'sailor',
      bottom: owner === 'chi' ? 'skirt' : 'pants',
      bottomColor: '#264b8c',
      hat: 'none',
      hdHat: owner === 'chi' ? 'silk_bow' : 'beret',
      hdHatColor: '#d9412f',
      hdFace: 'round_glasses',
      hdFaceColor: '#3a2c28',
      apronOn: false,
      hdExtra: 'backpack',
      hdExtraColor: '#3b6fb0',
      shoes: 'sneaker',
      shoeColor: '#f2efe8',
      customized: true,
    }),
  },
  {
    id: 'chef_master',
    vi: 'Bếp Trưởng 5 Sao',
    en: '5-Star Master Chef',
    idLang: 'Chef Utama Bintang 5',
    descVi: 'Áo bếp trưởng 2 hàng cúc, mũ Toque trắng & khăn quàng đỏ',
    descEn: 'Double-breasted chef coat, toque blanche & red cravat',
    descId: 'Seragam koki bintang lima & topi tinggi',
    badgeColor: '#e07a2e',
    iconKind: 'preset_chef',
    apply: () => ({
      top: 'shirt',
      topColor: '#fff8ee',
      topSubColor: '#d9412f',
      hdTopStyle: 'chef',
      bottom: 'pants',
      bottomColor: '#2a2e3d',
      hat: 'none',
      hdHat: 'chef_hat',
      hdHatColor: '#fff8ee',
      hdFace: 'none',
      apronOn: true,
      apronColor: '#d9412f',
      hdExtra: 'red_scarf',
      hdExtraColor: '#d9412f',
      shoes: 'sneaker',
      shoeColor: '#2a2421',
      customized: true,
    }),
  },
  {
    id: 'street_biker',
    vi: 'Streetwear Cá Tính',
    en: 'Urban Street Biker',
    idLang: 'Streetwear Keren',
    descVi: 'Áo khoác biker khóa kéo bạc, túi đeo chéo & giày Sneaker',
    descEn: 'Zipper biker jacket, crossbody bag & fresh sneakers',
    descId: 'Jaket biker ritsleting, tas selempang & sneaker',
    badgeColor: '#363b4d',
    iconKind: 'preset_biker',
    apply: () => ({
      top: 'jacket',
      topColor: '#272b3a',
      topSubColor: '#f7c948',
      hdTopStyle: 'biker',
      bottom: 'pants',
      bottomColor: '#3b5278',
      hat: 'cap',
      hatColor: '#272b3a',
      hdHat: 'none',
      hdFace: 'aviator_sun',
      hdFaceColor: '#1d1a1f',
      apronOn: false,
      hdExtra: 'crossbody_bag',
      hdExtraColor: '#d9412f',
      shoes: 'sneaker',
      shoeColor: '#d9412f',
      customized: true,
    }),
  },
  {
    id: 'idol_star',
    vi: 'Thần Tượng Ngôi Sao',
    en: 'Pop Star Idol',
    idLang: 'Idola Bintang Pop',
    descVi: 'Trang phục trình diễn lấp lánh, tai mèo, kính sao & cánh thiên thần',
    descEn: 'Sparkling stage outfit, cat ears, star shades & angel wings',
    descId: 'Busana panggung berkilau, telinga kucing & sayap',
    badgeColor: '#e85d92',
    iconKind: 'preset_idol',
    apply: (owner) => ({
      top: owner === 'chi' ? 'dress' : 'jacket',
      topColor: '#e86a8a',
      topSubColor: '#f7c948',
      hdTopStyle: 'idol',
      bottom: owner === 'chi' ? 'skirt' : 'pants',
      bottomColor: '#fff8ee',
      hat: 'none',
      hdHat: 'catears',
      hdHatColor: '#fff8ee',
      hdFace: 'star_glasses',
      hdFaceColor: '#f7c948',
      apronOn: false,
      hdExtra: 'angel_wings',
      hdExtraColor: '#fff8ee',
      shoes: 'sneaker',
      shoeColor: '#e86a8a',
      customized: true,
    }),
  },
  {
    id: 'pastel_angel',
    vi: 'Thiên Thần Ngọt Ngào',
    en: 'Pastel Dream Fairy',
    idLang: 'Peri Pastel Manis',
    descVi: 'Sắc tím hồng pastel mộng mơ, tai thỏ, vòng ngọc trai & cánh bướm',
    descEn: 'Dreamy pastel look with bunny ears, pearls & butterfly wings',
    descId: 'Gaya pastel manis dengan telinga kelinci & sayap kupu',
    badgeColor: '#9b6ee8',
    iconKind: 'preset_angel',
    apply: (owner) => ({
      top: owner === 'chi' ? 'dress' : 'hoodie',
      topColor: '#b89eff',
      topSubColor: '#f4b8c8',
      hdTopStyle: 'idol',
      bottom: owner === 'chi' ? 'skirt' : 'shorts',
      bottomColor: '#f4b8c8',
      hat: 'none',
      hdHat: 'bunnyears',
      hdHatColor: '#fff8ee',
      hdFace: 'blush_hearts',
      hdFaceColor: '#ff5a79',
      apronOn: false,
      hdExtra: 'butterfly_wings',
      hdExtraColor: '#7ec8f8',
      shoes: 'sneaker',
      shoeColor: '#fff8ee',
      customized: true,
    }),
  },
  {
    id: 'vintage_artist',
    vi: 'Họa Sĩ Sài Gòn Xưa',
    en: 'Retro Saigon Artist',
    idLang: 'Seniman Retro Saigon',
    descVi: 'Áo sơ mi cổ điển, mũ nồi Pháp, kính tròn & túi da đeo chéo',
    descEn: 'Vintage shirt, French beret, round spectacles & leather satchel',
    descId: 'Kemeja klasik, baret Prancis & kacamata bulat',
    badgeColor: '#8c5a3c',
    iconKind: 'preset_artist',
    apply: () => ({
      top: 'shirt',
      topColor: '#f5efe6',
      topSubColor: '#8c5a3c',
      hdTopStyle: 'vest',
      bottom: 'pants',
      bottomColor: '#6e5239',
      hat: 'none',
      hdHat: 'beret',
      hdHatColor: '#8f2436',
      hdFace: 'round_glasses',
      hdFaceColor: '#3a2c28',
      apronOn: false,
      hdExtra: 'crossbody_bag',
      hdExtraColor: '#7a4b32',
      shoes: 'guoc',
      shoeColor: '#8a5a33',
      customized: true,
    }),
  },
];

// Hairstyles Catalog
const HAIR_CATALOG = [
  { id: 'short', vi: 'Tóc ngắn gọn', en: 'Neat Short', idLang: 'Pendek Rapi' },
  { id: 'spiky', vi: 'Tóc vuốt dựng', en: 'Spiky Crop', idLang: 'Spiky Keren' },
  { id: 'curly', vi: 'Tóc xoăn bồng', en: 'Fluffy Curly', idLang: 'Keriting Mengembang' },
  { id: 'ponytail', vi: 'Tóc đuôi ngựa', en: 'Ponytail', idLang: 'Kuncir Kuda' },
  { id: 'long', vi: 'Tóc dài suôn', en: 'Long Flowing', idLang: 'Panjang Lurus' },
  { id: 'bob', vi: 'Tóc Bob ngang vai', en: 'Shoulder Bob', idLang: 'Bob Sebahu' },
  { id: 'bun', vi: 'Tóc búi củ tỏi', en: 'Top Bun', idLang: 'Sanggul Atas' },
  { id: 'pigtails', vi: 'Tóc buộc hai bên', en: 'Twin Pigtails', idLang: 'Kepang Dua' },
  { id: 'gray_short', vi: 'Tóc bạch kim ngắn', en: 'Silver Short', idLang: 'Perak Pendek' },
  { id: 'gray_bun', vi: 'Tóc bạch kim búi', en: 'Silver Bun', idLang: 'Sanggul Perak' },
];

// Tops & Dresses Catalog
export interface TopItemDef {
  id: string;
  baseTop: string;
  hdTopStyle: string;
  vi: string;
  en: string;
  idLang: string;
  defaultColor?: string;
  defaultSub?: string;
}

const TOP_CATALOG: TopItemDef[] = [
  { id: 'tshirt', baseTop: 'tshirt', hdTopStyle: 'none', vi: 'Áo thun cổ tròn', en: 'Classic T-Shirt', idLang: 'Kaos Klasik' },
  { id: 'polo', baseTop: 'polo', hdTopStyle: 'none', vi: 'Áo Polo thanh lịch', en: 'Collared Polo', idLang: 'Kaos Polo' },
  { id: 'shirt', baseTop: 'shirt', hdTopStyle: 'none', vi: 'Áo sơ mi cài nút', en: 'Button-Down Shirt', idLang: 'Kemeja Kancing' },
  { id: 'aodai_top', baseTop: 'dress', hdTopStyle: 'aodai', vi: 'Áo Dài Gấm Thêu Hoa', en: 'Brocade Ao Dai', idLang: 'Ao Dai Sutra', defaultColor: '#d93829', defaultSub: '#f7c948' },
  { id: 'baba_top', baseTop: 'aobaba', hdTopStyle: 'baba_silk', vi: 'Áo Bà Ba Lụa Nút Tàu', en: 'Mekong Silk Ba Ba', idLang: 'Baju Sutra Ba Ba', defaultColor: '#f49cb8', defaultSub: '#fff8ee' },
  { id: 'vest_top', baseTop: 'office', hdTopStyle: 'vest', vi: 'Áo Vest & Cà Vạt Lụa', en: 'Executive Suit & Tie', idLang: 'Jas & Dasi Sutra', defaultColor: '#252b3d', defaultSub: '#d9412f' },
  { id: 'hawaii_top', baseTop: 'shirt', hdTopStyle: 'hawaii', vi: 'Sơ Mi Hoa Nhiệt Đới', en: 'Tropical Aloha Shirt', idLang: 'Kemeja Bunga Tropis', defaultColor: '#1ca39c', defaultSub: '#ff6f7d' },
  { id: 'sailor_top', baseTop: 'uniform', hdTopStyle: 'sailor', vi: 'Áo Cổ Thủy Thủ', en: 'Sailor Collar Uniform', idLang: 'Seragam Kerah Pelaut', defaultColor: '#fff8ee', defaultSub: '#264b8c' },
  { id: 'royal_top', baseTop: 'jacket', hdTopStyle: 'royal', vi: 'Lễ Phục Hoàng Gia', en: 'Royal Gold Tunic', idLang: 'Pakaian Kerajaan', defaultColor: '#2a4d9c', defaultSub: '#f7c948' },
  { id: 'chef_top', baseTop: 'shirt', hdTopStyle: 'chef', vi: 'Áo Bếp Trưởng 5 Sao', en: 'Master Chef Coat', idLang: 'Seragam Koki Utama', defaultColor: '#fff8ee', defaultSub: '#d9412f' },
  { id: 'biker_top', baseTop: 'jacket', hdTopStyle: 'biker', vi: 'Áo Khoác Biker Khóa Kéo', en: 'Zipper Biker Jacket', idLang: 'Jaket Biker Ritsleting', defaultColor: '#272b3a', defaultSub: '#f7c948' },
  { id: 'hoodie', baseTop: 'hoodie', hdTopStyle: 'none', vi: 'Áo Hoodie Năng Động', en: 'Street Hoodie', idLang: 'Hoodie Kasual' },
  { id: 'idol_dress', baseTop: 'dress', hdTopStyle: 'idol', vi: 'Đầm Dạ Hội Ngôi Sao', en: 'Starlight Gown / Dress', idLang: 'Gaun Bintang Panggung', defaultColor: '#e86a8a', defaultSub: '#f7c948' },
  { id: 'tank', baseTop: 'tank', hdTopStyle: 'none', vi: 'Áo Ba Lỗ Mát Mẻ', en: 'Summer Tank Top', idLang: 'Kaos Tanpa Lengan' },
];

// Bottoms Catalog
const BOTTOM_CATALOG = [
  { id: 'pants', vi: 'Quần Dài / Quần Jeans', en: 'Trousers / Jeans', idLang: 'Celana Panjang' },
  { id: 'shorts', vi: 'Quần Short Năng Động', en: 'Casual Shorts', idLang: 'Celana Pendek' },
  { id: 'skirt', vi: 'Chân Váy Xếp Ly Ngắn', en: 'Pleated Mini Skirt', idLang: 'Rok Lipit Pendek' },
  { id: 'long_skirt', vi: 'Chân Váy Dài / Quần Lụa', en: 'Maxi Skirt / Silk Pants', idLang: 'Rok Panjang / Sutra' },
];

// Headwear Catalog (combines base hat + HD vector headwear)
export interface HatItemDef {
  id: string;
  baseHat: string;
  hdHat: string;
  vi: string;
  en: string;
  idLang: string;
  defaultColor?: string;
}

const HAT_CATALOG: HatItemDef[] = [
  { id: 'none', baseHat: 'none', hdHat: 'none', vi: 'Không đội nón', en: 'No Headwear', idLang: 'Tanpa Topi' },
  { id: 'crown', baseHat: 'none', hdHat: 'crown', vi: 'Vương Miện Hoàng Gia', en: 'Royal Gem Crown', idLang: 'Mahkota Permata', defaultColor: '#f7c948' },
  { id: 'catears', baseHat: 'none', hdHat: 'catears', vi: 'Tai Mèo Chuông Vàng', en: 'Kitty Ears & Bell', idLang: 'Telinga Kucing', defaultColor: '#fff8ee' },
  { id: 'bunnyears', baseHat: 'none', hdHat: 'bunnyears', vi: 'Tai Thỏ Trắng Hồng', en: 'Fluffy Bunny Ears', idLang: 'Telinga Kelinci', defaultColor: '#fff8ee' },
  { id: 'silk_bow', baseHat: 'none', hdHat: 'silk_bow', vi: 'Nơ Lụa Bản To', en: 'Satin Ribbon Bow', idLang: 'Pita Sutra Besar', defaultColor: '#d9412f' },
  { id: 'flower_crown', baseHat: 'none', hdHat: 'flower_crown', vi: 'Vòng Hoa Nhiệt Đới', en: 'Tropical Flower Crown', idLang: 'Mahkota Bunga', defaultColor: '#ff6f7d' },
  { id: 'halo', baseHat: 'none', hdHat: 'halo', vi: 'Vòng Hào Quang Lấp Lánh', en: 'Golden Angel Halo', idLang: 'Lingkaran Cahaya', defaultColor: '#f7c948' },
  { id: 'beret', baseHat: 'none', hdHat: 'beret', vi: 'Mũ Nồi Họa Sĩ Pháp', en: 'Artist French Beret', idLang: 'Baret Seniman', defaultColor: '#8f2436' },
  { id: 'chef_hat', baseHat: 'none', hdHat: 'chef_hat', vi: 'Mũ Bếp Trưởng Cao Cấp', en: 'Master Chef Toque', idLang: 'Topi Koki Tinggi', defaultColor: '#fff8ee' },
  { id: 'cap', baseHat: 'cap', hdHat: 'none', vi: 'Nón Kết Lưỡi Trai', en: 'Baseball Cap', idLang: 'Topi Baseball', defaultColor: '#d9412f' },
  { id: 'nonla', baseHat: 'nonla', hdHat: 'none', vi: 'Nón Lá Quê Hương', en: 'Vietnamese Non La', idLang: 'Caping Tradisional', defaultColor: '#e6d08e' },
  { id: 'bucket', baseHat: 'bucket', hdHat: 'none', vi: 'Mũ Tai Bèo Dạo Phố', en: 'Street Bucket Hat', idLang: 'Topi Bucket', defaultColor: '#f7c948' },
  { id: 'headband', baseHat: 'headband', hdHat: 'none', vi: 'Băng Đô Thể Thao', en: 'Sport Headband', idLang: 'Ikat Kepala', defaultColor: '#d9412f' },
  { id: 'helmet', baseHat: 'helmet', hdHat: 'none', vi: 'Mũ Bảo Hiểm Phượt', en: 'Rider Helmet', idLang: 'Helm Berkendara', defaultColor: '#d9412f' },
];

// Eyewear & Face Accessories Catalog
const FACE_CATALOG = [
  { id: 'none', vi: 'Không đeo kính', en: 'No Eyewear', idLang: 'Tanpa Kacamata', defaultColor: '#3a2c28' },
  { id: 'round_glasses', vi: 'Kính Tròn Tri Thức', en: 'Round Spectacles', idLang: 'Kacamata Bulat', defaultColor: '#3a2c28' },
  { id: 'aviator_sun', vi: 'Kính Râm Phi Công', en: 'Aviator Sunglasses', idLang: 'Kacamata Hitam', defaultColor: '#1d1a1f' },
  { id: 'heart_glasses', vi: 'Kính Mắt Trái Tim', en: 'Heart Frames', idLang: 'Kacamata Hati', defaultColor: '#e8456b' },
  { id: 'star_glasses', vi: 'Kính Ngôi Sao Idol', en: 'Star Idol Shades', idLang: 'Kacamata Bintang', defaultColor: '#f7c948' },
  { id: 'blush_hearts', vi: 'Má Hồng Trái Tim', en: 'Heart Cheek Stickers', idLang: 'Stiker Pipi Hati', defaultColor: '#ff5a79' },
  { id: 'monocle', vi: 'Kính Đơn Quý Tộc', en: 'Noble Monocle', idLang: 'Monokel Bangsawan', defaultColor: '#f7c948' },
  { id: 'mask', vi: 'Khẩu Trang Thời Trang', en: 'Fashion Face Mask', idLang: 'Masker Wajah', defaultColor: '#bfe0f0' },
];

// Neck, Back & Handheld Accessories Catalog
const EXTRA_CATALOG = [
  { id: 'none', vi: 'Không phụ kiện thêm', en: 'No Extra Accessory', idLang: 'Tanpa Aksesori', defaultColor: '#d9412f' },
  { id: 'khan_ran', vi: 'Khăn Rằn Nam Bộ', en: 'Southern Checkered Scarf', idLang: 'Syal Kotak Mekong', defaultColor: '#f4f1ea' },
  { id: 'red_scarf', vi: 'Khăn Choàng Lụa Đỏ', en: 'Crimson Silk Scarf', idLang: 'Syal Sutra Merah', defaultColor: '#d9412f' },
  { id: 'pearl_neck', vi: 'Dây Chuyền Ngọc & Vàng', en: 'Pearl & Gold Necklace', idLang: 'Kalung Mutiara & Emas', defaultColor: '#f7c948' },
  { id: 'boba_cup', vi: 'Ly Trà Sữa Trân Châu', en: 'Boba Milk Tea Cup', idLang: 'Gelas Boba Tea', defaultColor: '#d99b66' },
  { id: 'fruit_fan', vi: 'Quạt Xếp Trái Cây', en: 'Folding Hand Fan', idLang: 'Kipas Lipat', defaultColor: '#f7c948' },
  { id: 'crossbody_bag', vi: 'Túi Đeo Chéo Thời Trang', en: 'Crossbody Satchel', idLang: 'Tas Selempang', defaultColor: '#7a4b32' },
  { id: 'handbag', vi: 'Túi Xách Tay Cao Cấp', en: 'Luxury Handbag', idLang: 'Tas Tangan Mewah', defaultColor: '#b0413e' },
  { id: 'backpack', vi: 'Balo Năng Động', en: 'Daypack Backpack', idLang: 'Ransel Kasual', defaultColor: '#3b6fb0' },
  { id: 'basket', vi: 'Giỏ Trái Cây Tươi', en: 'Fresh Fruit Basket', idLang: 'Keranjang Buah', defaultColor: '#c9924a' },
  { id: 'angel_wings', vi: 'Đôi Cánh Thiên Thần', en: 'Feathered Angel Wings', idLang: 'Sayap Malaikat', defaultColor: '#fff8ee' },
  { id: 'butterfly_wings', vi: 'Cánh Bướm Pha Lê', en: 'Crystal Butterfly Wings', idLang: 'Sayap Kupu Kristal', defaultColor: '#7ec8f8' },
  { id: 'royal_cape', vi: 'Áo Choàng Hoàng Gia', en: 'Royal Velvet Cape', idLang: 'Jubah Kerajaan', defaultColor: '#d93829' },
];

// Shoes Catalog
const SHOE_CATALOG = [
  { id: 'dep', vi: 'Dép Kẹp Nhiệt Đới', en: 'Tropical Flip-Flops', idLang: 'Sandal Jepit', defaultColor: '#5b8fd0' },
  { id: 'sneaker', vi: 'Giày Sneaker Thể Thao', en: 'Street Sneakers', idLang: 'Sepatu Sneaker', defaultColor: '#f2efe8' },
  { id: 'guoc', vi: 'Giày Tây / Guốc Thanh Lịch', en: 'Dress Shoes / Clogs', idLang: 'Sepatu Formal / Bakiak', defaultColor: '#8a5a33' },
];

// Internal State Management
let wardrobeRev = 1;
let cachedStore: { anh: OwnerCustomWardrobe; chi: OwnerCustomWardrobe } | null = null;
let lastSyncedIdentity = '';
const subscribers = new Set<() => void>();

function clearCharSpriteCaches() {
  try {
    if (window.__TTC_CHAR_ENGINE?.Nz) window.__TTC_CHAR_ENGINE.Nz.clear();
    if (window.__TTC_CHAR_ENGINE?.Qz) window.__TTC_CHAR_ENGINE.Qz.clear();
  } catch {}
}

function notifyChange() {
  wardrobeRev++;
  clearCharSpriteCaches();
  subscribers.forEach((fn) => {
    try { fn(); } catch {}
  });
}

function getDefaultWardrobeStore(): { anh: OwnerCustomWardrobe; chi: OwnerCustomWardrobe } {
  return {
    anh: { ...DEFAULT_ANH },
    chi: { ...DEFAULT_CHI },
  };
}

function getWardrobeIdentityKey(V: any): string {
  if (!V?.hasState || !V?.state) return '';
  const m = V.state.meta || {};
  const uid = typeof m.ownerUid === 'string' ? m.ownerUid : '';
  const seed = m.seed ?? '';
  const createdAt = m.createdAt ?? '';
  return `${uid}|${seed}|${createdAt}`;
}

export function resetWardrobeOnAccountChange() {
  cachedStore = null;
  lastSyncedIdentity = '';
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  closeWardrobeModal();
  notifyChange();
}

function sanitizeLook(raw: any, owner: 'anh' | 'chi'): OwnerCustomWardrobe {
  const base = owner === 'chi' ? DEFAULT_CHI : DEFAULT_ANH;
  if (!raw || typeof raw !== 'object') return { ...base };
  return {
    presetId: typeof raw.presetId === 'string' ? raw.presetId : base.presetId,
    skin: typeof raw.skin === 'string' && raw.skin.startsWith('#') ? raw.skin : base.skin,
    hair: typeof raw.hair === 'string' ? raw.hair : base.hair,
    hairColor: typeof raw.hairColor === 'string' && raw.hairColor.startsWith('#') ? raw.hairColor : base.hairColor,
    top: typeof raw.top === 'string' ? raw.top : base.top,
    topColor: typeof raw.topColor === 'string' && raw.topColor.startsWith('#') ? raw.topColor : base.topColor,
    topSubColor: typeof raw.topSubColor === 'string' && raw.topSubColor.startsWith('#') ? raw.topSubColor : base.topSubColor,
    hdTopStyle: typeof raw.hdTopStyle === 'string' ? raw.hdTopStyle : base.hdTopStyle,
    bottom: typeof raw.bottom === 'string' ? raw.bottom : base.bottom,
    bottomColor: typeof raw.bottomColor === 'string' && raw.bottomColor.startsWith('#') ? raw.bottomColor : base.bottomColor,
    hat: typeof raw.hat === 'string' ? raw.hat : base.hat,
    hatColor: typeof raw.hatColor === 'string' && raw.hatColor.startsWith('#') ? raw.hatColor : base.hatColor,
    hdHat: typeof raw.hdHat === 'string' ? raw.hdHat : base.hdHat,
    hdHatColor: typeof raw.hdHatColor === 'string' && raw.hdHatColor.startsWith('#') ? raw.hdHatColor : base.hdHatColor,
    hdFace: typeof raw.hdFace === 'string' ? raw.hdFace : base.hdFace,
    hdFaceColor: typeof raw.hdFaceColor === 'string' && raw.hdFaceColor.startsWith('#') ? raw.hdFaceColor : base.hdFaceColor,
    apronOn: typeof raw.apronOn === 'boolean' ? raw.apronOn : base.apronOn,
    apronColor: typeof raw.apronColor === 'string' && raw.apronColor.startsWith('#') ? raw.apronColor : base.apronColor,
    hdExtra: typeof raw.hdExtra === 'string' ? raw.hdExtra : base.hdExtra,
    hdExtraColor: typeof raw.hdExtraColor === 'string' && raw.hdExtraColor.startsWith('#') ? raw.hdExtraColor : base.hdExtraColor,
    shoes: typeof raw.shoes === 'string' ? raw.shoes : base.shoes,
    shoeColor: typeof raw.shoeColor === 'string' && raw.shoeColor.startsWith('#') ? raw.shoeColor : base.shoeColor,
    customized: typeof raw.customized === 'boolean' ? raw.customized : false,
  };
}

function getGameStateRef(): any {
  try {
    return getInternalGameV();
  } catch {
    return null;
  }
}

export function loadWardrobeStore(): { anh: OwnerCustomWardrobe; chi: OwnerCustomWardrobe } {
  const V = getGameStateRef();
  const idKey = getWardrobeIdentityKey(V);
  if (idKey !== lastSyncedIdentity) {
    lastSyncedIdentity = idKey;
    cachedStore = null;
    wardrobeRev++;
    clearCharSpriteCaches();
  }
  if (!V?.hasState || !V?.state) {
    return getDefaultWardrobeStore();
  }
  const stateW = V.state.meta?.wardrobe;
  if (stateW && typeof stateW === 'object') {
    const res = {
      anh: sanitizeLook(stateW.anh, 'anh'),
      chi: sanitizeLook(stateW.chi, 'chi'),
    };
    cachedStore = res;
    return res;
  }
  if (cachedStore) return cachedStore;
  const defaults = getDefaultWardrobeStore();
  cachedStore = defaults;
  return defaults;
}

export function saveWardrobeForOwner(owner: 'anh' | 'chi', look: OwnerCustomWardrobe, switchOwner = false) {
  const V = getGameStateRef();
  if (!V?.hasState || !V?.state?.meta) return;
  const cur = loadWardrobeStore();
  const clean = sanitizeLook(look, owner);
  const next = {
    ...cur,
    [owner]: clean,
  };
  lastSyncedIdentity = getWardrobeIdentityKey(V);
  cachedStore = next;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  try {
    V.state.meta.wardrobe = next;
    if (switchOwner && (owner === 'anh' || owner === 'chi')) {
      V.state.meta.owner = owner;
    }
    V.changed?.(true);
    V.save?.();
    V.emit?.();
  } catch {}
  notifyChange();
}

export function buildAppearanceFromWardrobe(ownerKey: string, baseAppearance: any, customOverride?: OwnerCustomWardrobe): any {
  const owner: 'anh' | 'chi' = ownerKey === 'chi' ? 'chi' : 'anh';
  const w = customOverride || loadWardrobeStore()[owner];
  if (!w) return baseAppearance;

  // Map accessory slot for the base pixel engine while keeping HD overlays
  let baseAcc = 'none';
  let baseAccColor = w.hdExtraColor || w.apronColor || '#f7c948';
  if (w.hdFace === 'mask') {
    baseAcc = 'mask';
    baseAccColor = w.hdFaceColor || '#bfe0f0';
  } else if (w.hdExtra === 'backpack' || w.hdExtra === 'handbag' || w.hdExtra === 'basket') {
    baseAcc = w.hdExtra;
    baseAccColor = w.hdExtraColor || '#c9924a';
  } else if (w.apronOn) {
    baseAcc = 'apron';
    baseAccColor = w.apronColor || '#f7c948';
  }

  return {
    ...baseAppearance,
    age: 'young',
    build: owner === 'chi' ? 'slim' : 'normal',
    skin: w.skin || baseAppearance.skin,
    hair: w.hair || baseAppearance.hair,
    hairColor: w.hairColor || baseAppearance.hairColor,
    top: w.top || baseAppearance.top,
    topColor: w.topColor || baseAppearance.topColor,
    topSubColor: w.topSubColor || '#f7c948',
    hdTopStyle: w.hdTopStyle || 'none',
    bottom: w.bottom || baseAppearance.bottom,
    bottomColor: w.bottomColor || baseAppearance.bottomColor,
    hat: w.hdHat && w.hdHat !== 'none' ? 'none' : w.hat || baseAppearance.hat,
    hatColor: w.hatColor || baseAppearance.hatColor,
    hdHat: w.hdHat || 'none',
    hdHatColor: w.hdHatColor || '#f7c948',
    hdFace: w.hdFace || 'none',
    hdFaceColor: w.hdFaceColor || '#3a2c28',
    accessory: baseAcc,
    accessoryColor: baseAccColor,
    noApron: !w.apronOn,
    apronColor: w.apronColor || '#f7c948',
    hdExtra: w.hdExtra || 'none',
    hdExtraColor: w.hdExtraColor || '#d9412f',
    shoes: w.shoes || 'dep',
    shoeColor: w.shoeColor || '#5b8fd0',
    _isOwner: true,
    _ownerSex: owner,
    _customized: !!w.customized,
  };
}

// ============================================================================
// HD Canvas 2D Vector Renderer for Outfits & Accessories on Character & Portrait
// ============================================================================

function shadeHex(hex: string, amt: number): string {
  if (!hex || !hex.startsWith('#') || hex.length < 7) return hex || '#888888';
  const num = parseInt(hex.slice(1, 7), 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + Math.round(255 * amt)));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + Math.round(255 * amt)));
  const b = Math.max(0, Math.min(255, (num & 0xff) + Math.round(255 * amt)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const OUTLINE_COLOR = '#2a1b18';

function drawBackOverlay22x31(
  ctx: CanvasRenderingContext2D,
  look: any,
  facing: string,
  pose: string,
  frame: number,
  dy: number,
) {
  const extra = look.hdExtra || 'none';
  if (extra !== 'angel_wings' && extra !== 'butterfly_wings' && extra !== 'royal_cape') return;

  const col = look.hdExtraColor || '#fff8ee';
  const colSh = shadeHex(col, -0.18);
  const colHi = shadeHex(col, 0.2);
  const torsoT = 15 + dy;
  const flutter = pose === 'walk' || pose === 'work' ? Math.sin(frame * 1.6) * 0.45 : 0;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (extra === 'angel_wings') {
    const drawWing = (dir: number) => {
      ctx.save();
      ctx.translate(11 + dir * 2.2, torsoT + 2.2);
      ctx.scale(dir, 1);
      ctx.rotate(flutter * 0.08);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(3.2, -3.4, 7.2, -2.5, 7.4, 0.5);
      ctx.bezierCurveTo(7.2, 2.2, 5.6, 3.2, 4.4, 3.0);
      ctx.bezierCurveTo(5.2, 4.3, 3.8, 5.5, 2.2, 5.0);
      ctx.bezierCurveTo(2.4, 6.2, 0.8, 6.6, -0.2, 5.2);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 0.55;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();

      // Feather inner details
      ctx.beginPath();
      ctx.moveTo(1.2, 0.6);
      ctx.quadraticCurveTo(4.2, 0.1, 5.6, 1.1);
      ctx.moveTo(1.0, 2.3);
      ctx.quadraticCurveTo(3.4, 2.1, 4.3, 3.1);
      ctx.lineWidth = 0.35;
      ctx.strokeStyle = colSh;
      ctx.stroke();
      ctx.restore();
    };
    if (facing === 'left') {
      drawWing(1);
    } else if (facing === 'right') {
      drawWing(-1);
    } else {
      drawWing(-1);
      drawWing(1);
    }
  } else if (extra === 'butterfly_wings') {
    const drawBWing = (dir: number) => {
      ctx.save();
      ctx.translate(11 + dir * 2.0, torsoT + 2.4);
      ctx.scale(dir, 1);
      ctx.rotate(flutter * 0.1);
      // Upper wing
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(3.5, -4.2, 7.8, -3.0, 7.2, 0.8);
      ctx.bezierCurveTo(6.6, 2.5, 3.0, 2.6, 0, 1.8);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, -3, 7, 2);
      grad.addColorStop(0, colHi);
      grad.addColorStop(0.6, col);
      grad.addColorStop(1, '#f48fb1');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();

      // Lower wing
      ctx.beginPath();
      ctx.moveTo(0, 1.8);
      ctx.bezierCurveTo(3.5, 2.0, 5.8, 4.2, 4.2, 6.2);
      ctx.bezierCurveTo(2.8, 7.4, 0.6, 5.8, 0, 3.6);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.stroke();

      // Crystal dots
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4.8, -0.5, 0.65, 0, Math.PI * 2);
      ctx.arc(3.0, 4.3, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    if (facing === 'left') drawBWing(1);
    else if (facing === 'right') drawBWing(-1);
    else {
      drawBWing(-1);
      drawBWing(1);
    }
  } else if (extra === 'royal_cape') {
    const swing = pose === 'walk' ? (frame === 1 ? 0.8 : frame === 3 ? -0.8 : 0) : 0;
    ctx.beginPath();
    if (facing === 'left' || facing === 'right') {
      const dir = facing === 'left' ? 1 : -1;
      ctx.moveTo(11, torsoT + 0.4);
      ctx.bezierCurveTo(11 + dir * 4.5, torsoT + 2, 11 + dir * (6.8 + swing), torsoT + 8, 11 + dir * (6.2 + swing), torsoT + 12.2);
      ctx.lineTo(11 + dir * 1.5, torsoT + 11.8);
      ctx.closePath();
    } else {
      ctx.moveTo(7.2, torsoT + 0.5);
      ctx.lineTo(14.8, torsoT + 0.5);
      ctx.bezierCurveTo(16.8, torsoT + 4.5, 17.5 + swing, torsoT + 9.5, 16.8 + swing, torsoT + 12.4);
      ctx.quadraticCurveTo(11, torsoT + 13.2, 5.2 + swing, torsoT + 12.4);
      ctx.bezierCurveTo(4.5 + swing, torsoT + 9.5, 5.2, torsoT + 4.5, 7.2, torsoT + 0.5);
      ctx.closePath();
    }
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 0.55;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();

    // Ermine gold trim at bottom of cape
    ctx.beginPath();
    if (facing !== 'left' && facing !== 'right') {
      ctx.moveTo(5.5 + swing, torsoT + 11.7);
      ctx.quadraticCurveTo(11, torsoT + 12.5, 16.5 + swing, torsoT + 11.7);
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = '#f7c948';
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawFrontGarmentAndAcc22x31(
  ctx: CanvasRenderingContext2D,
  look: any,
  facing: string,
  pose: string,
  frame: number,
  dy: number,
) {
  const isSlim = look.build === 'slim';
  const torsoT = 15 + dy;
  const torsoB = 21 + dy;
  const legT = 22 + dy;
  const headT = 6 + dy;
  const eyeY = 10 + dy;
  const topCol = look.topColor || '#2f7a3a';
  const subCol = look.topSubColor || '#f7c948';
  const hdStyle = look.hdTopStyle || 'none';
  const isSide = facing === 'left' || facing === 'right';
  const isBack = facing === 'back';

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. HD Vector Garment Details (when apron isn't covering or styled around it)
  const leftX = isSlim ? 8 : 7;
  const rightX = isSlim ? 14 : 15;
  const midX = 11;

  if (hdStyle === 'aodai' && !isSide) {
    // Flowing Ao Dai silk panels (Tà áo dài) + golden lotus motif + high collar
    const sway = pose === 'walk' ? (frame === 1 ? 0.55 : frame === 3 ? -0.55 : 0) : 0;
    const panelBottom = pose === 'sit' ? torsoB + 2.5 : 27.4;

    ctx.beginPath();
    ctx.moveTo(leftX + 0.5, torsoB - 0.5);
    ctx.lineTo(rightX - 0.5, torsoB - 0.5);
    ctx.lineTo(rightX + 0.2 + sway, panelBottom);
    ctx.quadraticCurveTo(midX, panelBottom + 0.7, leftX - 0.2 + sway, panelBottom);
    ctx.closePath();
    ctx.fillStyle = topCol;
    ctx.fill();
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();

    // Golden brocade border & blossom embroidery
    ctx.beginPath();
    ctx.moveTo(leftX + 0.4 + sway, panelBottom - 0.8);
    ctx.quadraticCurveTo(midX, panelBottom - 0.2, rightX - 0.4 + sway, panelBottom - 0.8);
    ctx.lineWidth = 0.55;
    ctx.strokeStyle = subCol;
    ctx.stroke();

    if (!isBack) {
      // Mandarin high collar + diagonal silk seam
      ctx.beginPath();
      ctx.moveTo(9.4, torsoT + 0.2);
      ctx.lineTo(12.6, torsoT + 0.2);
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = subCol;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(10.0, torsoT + 0.6);
      ctx.quadraticCurveTo(12.2, torsoT + 1.5, 13.2, torsoT + 3.8);
      ctx.lineWidth = 0.4;
      ctx.strokeStyle = subCol;
      ctx.stroke();

      // Golden floral motif on chest & tà
      ctx.fillStyle = subCol;
      ctx.beginPath();
      ctx.arc(10.4, torsoT + 2.6, 0.55, 0, Math.PI * 2);
      ctx.arc(11.6, torsoB + 2.2, 0.65, 0, Math.PI * 2);
      ctx.arc(10.2, torsoB + 4.0, 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hdStyle === 'baba_silk' && !isBack && !isSide) {
    // Silk Ba Ba frog buttons (Nút tàu) & center seam
    ctx.beginPath();
    ctx.moveTo(midX, torsoT + 0.8);
    ctx.lineTo(midX, torsoB + 0.8);
    ctx.lineWidth = 0.4;
    ctx.strokeStyle = shadeHex(topCol, -0.3);
    ctx.stroke();

    ctx.fillStyle = subCol;
    for (let y = torsoT + 1.4; y <= torsoB + 0.2; y += 1.4) {
      ctx.beginPath();
      ctx.ellipse(midX, y, 0.65, 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hdStyle === 'vest' && !isBack && !isSide) {
    // Crisp White Shirt V-Insert + Silk Tie + Suit Lapels + Pocket Square
    ctx.beginPath();
    ctx.moveTo(9.4, torsoT + 0.1);
    ctx.lineTo(12.6, torsoT + 0.1);
    ctx.lineTo(midX, torsoT + 4.6);
    ctx.closePath();
    ctx.fillStyle = '#fffaf0';
    ctx.fill();

    // Silk Tie
    ctx.beginPath();
    ctx.moveTo(midX - 0.45, torsoT + 0.6);
    ctx.lineTo(midX + 0.45, torsoT + 0.6);
    ctx.lineTo(midX + 0.55, torsoT + 3.8);
    ctx.lineTo(midX, torsoT + 4.7);
    ctx.lineTo(midX - 0.55, torsoT + 3.8);
    ctx.closePath();
    ctx.fillStyle = subCol;
    ctx.fill();

    // Blazer Lapel lines
    ctx.beginPath();
    ctx.moveTo(9.1, torsoT + 0.2);
    ctx.lineTo(midX, torsoT + 4.7);
    ctx.lineTo(12.9, torsoT + 0.2);
    ctx.lineWidth = 0.45;
    ctx.strokeStyle = shadeHex(topCol, 0.28);
    ctx.stroke();

    // Pocket handkerchief
    ctx.fillStyle = subCol;
    ctx.beginPath();
    ctx.moveTo(12.3, torsoT + 2.5);
    ctx.lineTo(13.4, torsoT + 2.1);
    ctx.lineTo(13.5, torsoT + 2.8);
    ctx.closePath();
    ctx.fill();
  } else if (hdStyle === 'hawaii' && !isSide) {
    // Tropical hibiscus blossoms on shirt
    const spots = isBack
      ? [[9.2, torsoT + 2.0], [12.8, torsoT + 3.2], [10.0, torsoT + 4.8]]
      : [[8.8, torsoT + 2.2], [13.1, torsoT + 2.0], [9.3, torsoT + 4.8], [12.7, torsoT + 4.7]];
    for (const [fx, fy] of spots) {
      ctx.fillStyle = subCol;
      ctx.beginPath();
      ctx.arc(fx, fy, 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8ee';
      ctx.beginPath();
      ctx.arc(fx, fy, 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hdStyle === 'sailor' && !isSide) {
    // Sailor Navy Collar with white stripe & red bow
    if (!isBack) {
      ctx.beginPath();
      ctx.moveTo(8.5, torsoT + 0.1);
      ctx.lineTo(13.5, torsoT + 0.1);
      ctx.lineTo(midX, torsoT + 3.4);
      ctx.closePath();
      ctx.fillStyle = subCol;
      ctx.fill();
      ctx.lineWidth = 0.35;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Red front sailor bow
      ctx.fillStyle = '#d9412f';
      ctx.beginPath();
      ctx.moveTo(midX, torsoT + 3.2);
      ctx.lineTo(midX - 1.3, torsoT + 2.5);
      ctx.lineTo(midX - 1.1, torsoT + 3.9);
      ctx.closePath();
      ctx.moveTo(midX, torsoT + 3.2);
      ctx.lineTo(midX + 1.3, torsoT + 2.5);
      ctx.lineTo(midX + 1.1, torsoT + 3.9);
      ctx.closePath();
      ctx.fill();
    } else {
      // Back square sailor collar
      ctx.fillStyle = subCol;
      ctx.fillRect(8.4, torsoT + 0.3, 5.2, 2.6);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.35;
      ctx.strokeRect(8.6, torsoT + 0.5, 4.8, 2.2);
    }
  } else if (hdStyle === 'royal' && !isSide) {
    // Golden shoulder epaulets + center gold trim + jewel brooch
    ctx.fillStyle = subCol;
    ctx.beginPath();
    ctx.ellipse(leftX + 0.4, torsoT + 0.7, 1.2, 0.6, -0.2, 0, Math.PI * 2);
    ctx.ellipse(rightX - 0.4, torsoT + 0.7, 1.2, 0.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.35;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();

    if (!isBack) {
      ctx.beginPath();
      ctx.moveTo(midX, torsoT + 0.6);
      ctx.lineTo(midX, torsoB);
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = subCol;
      ctx.stroke();

      // Ruby brooch
      ctx.fillStyle = '#e02f44';
      ctx.beginPath();
      ctx.arc(midX, torsoT + 1.6, 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 0.35;
      ctx.strokeStyle = subCol;
      ctx.stroke();
    }
  } else if (hdStyle === 'chef' && !isBack && !isSide) {
    // Double-breasted chef coat buttons
    ctx.fillStyle = '#2a1d16';
    for (let y = torsoT + 1.8; y <= torsoB - 0.6; y += 1.5) {
      ctx.beginPath();
      ctx.arc(9.7, y, 0.34, 0, Math.PI * 2);
      ctx.arc(12.3, y, 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hdStyle === 'biker' && !isBack && !isSide) {
    // Diagonal metallic zipper & street badge
    ctx.beginPath();
    ctx.moveTo(10.0, torsoT + 0.5);
    ctx.lineTo(11.6, torsoB);
    ctx.lineWidth = 0.55;
    ctx.strokeStyle = '#e2e6ee';
    ctx.stroke();

    ctx.fillStyle = subCol;
    ctx.beginPath();
    ctx.arc(12.8, torsoT + 2.2, 0.65, 0, Math.PI * 2);
    ctx.fill();
  } else if (hdStyle === 'idol' && !isSide) {
    // Star brooch & ribbon waist trim
    ctx.beginPath();
    ctx.moveTo(leftX + 0.3, torsoB - 0.8);
    ctx.lineTo(rightX - 0.3, torsoB - 0.8);
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = subCol;
    ctx.stroke();

    if (!isBack) {
      // Sparkling star emblem at chest
      ctx.fillStyle = subCol;
      ctx.beginPath();
      ctx.arc(midX, torsoT + 1.9, 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(midX - 0.2, torsoT + 1.7, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Neck & Body Accessories (hdExtra)
  const extra = look.hdExtra || 'none';
  const exCol = look.hdExtraColor || '#d9412f';

  if (extra === 'khan_ran' && !isBack) {
    // Authentic checkered Southern Khăn Rằn around neck with two tails
    const cx = isSide ? (facing === 'left' ? 9.5 : 12.5) : midX;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 2.4, torsoT + 0.3);
    ctx.quadraticCurveTo(cx, torsoT + 1.5, cx + 2.4, torsoT + 0.3);
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = '#f4f1ea';
    ctx.stroke();
    ctx.setLineDash([0.55, 0.55]);
    ctx.strokeStyle = '#262322';
    ctx.stroke();
    ctx.setLineDash([]);

    // Hanging checkered tail
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(cx - 1.8, torsoT + 0.6, 1.2, 2.8);
    ctx.fillStyle = '#262322';
    ctx.fillRect(cx - 1.8, torsoT + 1.1, 0.6, 0.6);
    ctx.fillRect(cx - 1.2, torsoT + 1.7, 0.6, 0.6);
    ctx.fillRect(cx - 1.8, torsoT + 2.3, 0.6, 0.6);
    ctx.restore();
  } else if (extra === 'red_scarf' && !isBack) {
    const cx = isSide ? (facing === 'left' ? 9.5 : 12.5) : midX;
    ctx.beginPath();
    ctx.moveTo(cx - 2.5, torsoT + 0.2);
    ctx.quadraticCurveTo(cx, torsoT + 1.5, cx + 2.5, torsoT + 0.2);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = exCol;
    ctx.stroke();

    // Scarf tail
    ctx.beginPath();
    ctx.moveTo(cx + 0.8, torsoT + 0.8);
    ctx.lineTo(cx + 1.6, torsoT + 3.6);
    ctx.lineTo(cx + 0.3, torsoT + 3.6);
    ctx.closePath();
    ctx.fillStyle = exCol;
    ctx.fill();
    ctx.lineWidth = 0.35;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
  } else if (extra === 'pearl_neck' && !isBack && !isSide) {
    // Smooth pearl & gold pendant necklace
    const r = 2.1;
    for (let a = 0.15 * Math.PI; a <= 0.85 * Math.PI; a += 0.17 * Math.PI) {
      const px = midX + Math.cos(a) * r;
      const py = torsoT + 0.1 + Math.sin(a) * 1.35;
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.arc(px, py, 0.36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = exCol;
    ctx.beginPath();
    ctx.arc(midX, torsoT + 1.85, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.25;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
  } else if (extra === 'crossbody_bag' && !isSide) {
    // Diagonal leather strap + hip satchel
    ctx.beginPath();
    ctx.moveTo(8.3, torsoT + 0.3);
    ctx.lineTo(13.8, torsoB - 0.3);
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = exCol;
    ctx.stroke();

    if (!isBack) {
      ctx.fillStyle = exCol;
      ctx.beginPath();
      ctx.roundRect(12.2, torsoB - 1.4, 2.5, 2.2, 0.5);
      ctx.fill();
      ctx.lineWidth = 0.4;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();
      // Golden buckle
      ctx.fillStyle = '#f7c948';
      ctx.beginPath();
      ctx.arc(13.45, torsoB - 0.3, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (extra === 'boba_cup' && pose !== 'work' && !isBack) {
    // Crisp Vector Boba Milk Tea Cup held in hand
    const hx = isSide ? (facing === 'left' ? 7.2 : 14.8) : 6.4;
    const hy = torsoB - 1.4;
    // Straw
    ctx.beginPath();
    ctx.moveTo(hx, hy - 0.2);
    ctx.lineTo(hx + (facing === 'right' ? -0.6 : 0.6), hy - 2.1);
    ctx.lineWidth = 0.55;
    ctx.strokeStyle = '#e8456b';
    ctx.stroke();
    // Cup body
    ctx.beginPath();
    ctx.moveTo(hx - 1.1, hy);
    ctx.lineTo(hx + 1.1, hy);
    ctx.lineTo(hx + 0.85, hy + 2.6);
    ctx.lineTo(hx - 0.85, hy + 2.6);
    ctx.closePath();
    ctx.fillStyle = exCol || '#e09f67';
    ctx.fill();
    ctx.lineWidth = 0.4;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
    // White dome lid
    ctx.beginPath();
    ctx.moveTo(hx - 1.25, hy);
    ctx.quadraticCurveTo(hx, hy - 0.9, hx + 1.25, hy);
    ctx.closePath();
    ctx.fillStyle = '#fffdf8';
    ctx.fill();
    ctx.stroke();
    // Tapioca pearls
    ctx.fillStyle = '#2a1b18';
    ctx.beginPath();
    ctx.arc(hx - 0.35, hy + 2.0, 0.26, 0, Math.PI * 2);
    ctx.arc(hx + 0.3, hy + 2.1, 0.26, 0, Math.PI * 2);
    ctx.arc(hx, hy + 1.65, 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (extra === 'fruit_fan' && pose !== 'work' && !isBack) {
    // Crisp Folding Fan
    const fx = isSide ? (facing === 'left' ? 7.2 : 14.8) : 15.2;
    const fy = torsoB - 0.4;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 2.5, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.closePath();
    ctx.fillStyle = exCol || '#f7c948';
    ctx.fill();
    ctx.lineWidth = 0.4;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
    // Inner fan ribs
    ctx.beginPath();
    ctx.arc(0, 0, 1.9, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.lineWidth = 0.35;
    ctx.strokeStyle = '#d9412f';
    ctx.stroke();
    ctx.restore();
  }

  // 3. HD Vector Eyewear & Face Items (hdFace)
  const faceItem = look.hdFace || 'none';
  const faceCol = look.hdFaceColor || '#3a2c28';
  if (faceItem !== 'none' && faceItem !== 'mask' && !isBack) {
    const cy = eyeY + 1.0;
    if (isSide) {
      const ex = facing === 'left' ? 8.3 : 13.7;
      if (faceItem === 'round_glasses' || faceItem === 'monocle') {
        ctx.beginPath();
        ctx.arc(ex, cy, 1.45, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(200, 240, 255, 0.35)';
        ctx.fill();
        ctx.lineWidth = 0.45;
        ctx.strokeStyle = faceCol;
        ctx.stroke();
      } else if (faceItem === 'aviator_sun') {
        ctx.beginPath();
        ctx.roundRect(ex - 1.4, cy - 1.2, 2.8, 2.2, 0.6);
        ctx.fillStyle = '#1d1a1f';
        ctx.fill();
        ctx.lineWidth = 0.38;
        ctx.strokeStyle = '#f7c948';
        ctx.stroke();
      } else if (faceItem === 'heart_glasses' || faceItem === 'star_glasses') {
        ctx.beginPath();
        ctx.arc(ex, cy, 1.45, 0, Math.PI * 2);
        ctx.fillStyle = faceCol;
        ctx.fill();
        ctx.lineWidth = 0.38;
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.stroke();
      } else if (faceItem === 'blush_hearts') {
        const bx = facing === 'left' ? 9.3 : 12.7;
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath();
        ctx.arc(bx, cy + 1.7, 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Front view eyewear: left eye (8.5, cy), right eye (13.5, cy)
      const lx = 8.45;
      const rx = 13.55;
      if (faceItem === 'round_glasses') {
        ctx.fillStyle = 'rgba(210, 242, 255, 0.38)';
        ctx.strokeStyle = faceCol;
        ctx.lineWidth = 0.48;
        for (const cx of [lx, rx]) {
          ctx.beginPath();
          ctx.arc(cx, cy, 1.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Bridge
        ctx.beginPath();
        ctx.moveTo(lx + 1.5, cy - 0.2);
        ctx.lineTo(rx - 1.5, cy - 0.2);
        ctx.stroke();
      } else if (faceItem === 'monocle') {
        ctx.fillStyle = 'rgba(210, 242, 255, 0.42)';
        ctx.strokeStyle = '#f7c948';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(rx, cy, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Golden chain hanging down
        ctx.beginPath();
        ctx.moveTo(rx + 1.4, cy + 0.6);
        ctx.quadraticCurveTo(rx + 1.8, cy + 2.8, rx + 0.5, cy + 3.6);
        ctx.lineWidth = 0.32;
        ctx.stroke();
      } else if (faceItem === 'aviator_sun') {
        for (const cx of [lx, rx]) {
          ctx.beginPath();
          ctx.roundRect(cx - 1.7, cy - 1.25, 3.4, 2.35, 0.7);
          ctx.fillStyle = '#181820';
          ctx.fill();
          ctx.lineWidth = 0.42;
          ctx.strokeStyle = '#f7c948';
          ctx.stroke();
          // Lens sheen
          ctx.beginPath();
          ctx.moveTo(cx - 1.0, cy - 0.8);
          ctx.lineTo(cx - 0.2, cy + 0.6);
          ctx.lineWidth = 0.35;
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(lx + 1.65, cy - 0.5);
        ctx.lineTo(rx - 1.65, cy - 0.5);
        ctx.lineWidth = 0.45;
        ctx.strokeStyle = '#f7c948';
        ctx.stroke();
      } else if (faceItem === 'heart_glasses') {
        const drawHeart = (cx: number, cy: number, s: number) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy + s * 0.85);
          ctx.bezierCurveTo(cx - s * 1.4, cy - s * 0.2, cx - s * 0.7, cy - s * 1.3, cx, cy - s * 0.45);
          ctx.bezierCurveTo(cx + s * 0.7, cy - s * 1.3, cx + s * 1.4, cy - s * 0.2, cx, cy + s * 0.85);
          ctx.closePath();
          ctx.fillStyle = faceCol || '#e8456b';
          ctx.fill();
          ctx.lineWidth = 0.38;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        };
        drawHeart(lx, cy, 1.55);
        drawHeart(rx, cy, 1.55);
        ctx.beginPath();
        ctx.moveTo(lx + 1.3, cy - 0.3);
        ctx.lineTo(rx - 1.3, cy - 0.3);
        ctx.lineWidth = 0.4;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      } else if (faceItem === 'star_glasses') {
        const drawStar = (cx: number, cy: number, rOut: number, rIn: number) => {
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? rOut : rIn;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fillStyle = faceCol || '#f7c948';
          ctx.fill();
          ctx.lineWidth = 0.35;
          ctx.strokeStyle = OUTLINE_COLOR;
          ctx.stroke();
        };
        drawStar(lx, cy, 1.85, 0.85);
        drawStar(rx, cy, 1.85, 0.85);
        ctx.beginPath();
        ctx.moveTo(lx + 1.3, cy);
        ctx.lineTo(rx - 1.3, cy);
        ctx.lineWidth = 0.4;
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.stroke();
      } else if (faceItem === 'blush_hearts') {
        for (const cx of [7.3, 14.7]) {
          const hy = cy + 1.65;
          const s = 0.78;
          ctx.beginPath();
          ctx.moveTo(cx, hy + s * 0.85);
          ctx.bezierCurveTo(cx - s * 1.4, hy - s * 0.2, cx - s * 0.7, hy - s * 1.3, cx, hy - s * 0.45);
          ctx.bezierCurveTo(cx + s * 0.7, hy - s * 1.3, cx + s * 1.4, hy - s * 0.2, cx, hy + s * 0.85);
          ctx.closePath();
          ctx.fillStyle = faceCol || '#ff4d6d';
          ctx.fill();
        }
      }
    }
  }

  // 4. HD Vector Special Headwear (hdHat)
  const hdHat = look.hdHat || 'none';
  const hatCol = look.hdHatColor || '#f7c948';
  if (hdHat !== 'none') {
    const topY = headT + 0.5;
    if (hdHat === 'crown') {
      ctx.beginPath();
      ctx.moveTo(7.4, topY + 0.8);
      ctx.lineTo(7.0, topY - 2.2);
      ctx.lineTo(9.1, topY - 0.8);
      ctx.lineTo(11.0, topY - 2.8);
      ctx.lineTo(12.9, topY - 0.8);
      ctx.lineTo(15.0, topY - 2.2);
      ctx.lineTo(14.6, topY + 0.8);
      ctx.closePath();
      const grad = ctx.createLinearGradient(7, topY - 3, 15, topY + 1);
      grad.addColorStop(0, shadeHex(hatCol, 0.25));
      grad.addColorStop(0.5, hatCol);
      grad.addColorStop(1, shadeHex(hatCol, -0.2));
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 0.48;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();

      // Gems on crown
      ctx.fillStyle = '#e02f44';
      ctx.beginPath();
      ctx.arc(11.0, topY - 0.3, 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2ecc71';
      ctx.beginPath();
      ctx.arc(8.6, topY - 0.1, 0.4, 0, Math.PI * 2);
      ctx.arc(13.4, topY - 0.1, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (hdHat === 'catears') {
      const drawEar = (cx: number, dir: number) => {
        ctx.beginPath();
        ctx.moveTo(cx - 1.6, topY + 1.0);
        ctx.lineTo(cx - dir * 0.4, topY - 2.4);
        ctx.lineTo(cx + 1.6, topY + 0.6);
        ctx.closePath();
        ctx.fillStyle = hatCol;
        ctx.fill();
        ctx.lineWidth = 0.48;
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx - 0.9, topY + 0.6);
        ctx.lineTo(cx - dir * 0.3, topY - 1.3);
        ctx.lineTo(cx + 0.9, topY + 0.4);
        ctx.closePath();
        ctx.fillStyle = '#ff8da1';
        ctx.fill();
      };
      drawEar(7.7, 1);
      drawEar(14.3, -1);
    } else if (hdHat === 'bunnyears') {
      const drawBunny = (cx: number, tilt: number) => {
        ctx.save();
        ctx.translate(cx, topY + 0.4);
        ctx.rotate(tilt);
        ctx.beginPath();
        ctx.ellipse(0, -2.2, 1.35, 2.7, 0, 0, Math.PI * 2);
        ctx.fillStyle = hatCol;
        ctx.fill();
        ctx.lineWidth = 0.48;
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(0, -2.1, 0.7, 1.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ff9ebb';
        ctx.fill();
        ctx.restore();
      };
      drawBunny(8.3, -0.18);
      drawBunny(13.7, 0.18);
    } else if (hdHat === 'silk_bow') {
      const bx = isSide ? (facing === 'left' ? 12.2 : 9.8) : 11.0;
      const by = topY - 0.3;
      ctx.fillStyle = hatCol;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 0.45;
      // Left loop
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.bezierCurveTo(bx - 3.6, by - 2.4, bx - 4.0, by + 1.8, bx, by + 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Right loop
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.bezierCurveTo(bx + 3.6, by - 2.4, bx + 4.0, by + 1.8, bx, by + 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Center knot
      ctx.beginPath();
      ctx.arc(bx, by + 0.15, 0.85, 0, Math.PI * 2);
      ctx.fillStyle = shadeHex(hatCol, 0.15);
      ctx.fill();
      ctx.stroke();
    } else if (hdHat === 'flower_crown') {
      const flowers = [7.4, 9.2, 11.0, 12.8, 14.6];
      // Vine
      ctx.beginPath();
      ctx.moveTo(6.6, topY + 1.2);
      ctx.quadraticCurveTo(11.0, topY + 0.4, 15.4, topY + 1.2);
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = '#2f7a3a';
      ctx.stroke();
      for (let i = 0; i < flowers.length; i++) {
        const fx = flowers[i];
        const fy = topY + 0.9 + (i === 2 ? -0.25 : i === 0 || i === 4 ? 0.2 : 0);
        ctx.fillStyle = i % 2 === 0 ? hatCol : '#f7c948';
        ctx.beginPath();
        ctx.arc(fx, fy, 0.95, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 0.32;
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.stroke();
        ctx.fillStyle = '#fff8ee';
        ctx.beginPath();
        ctx.arc(fx, fy, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (hdHat === 'beret') {
      ctx.beginPath();
      ctx.ellipse(11.3, topY + 0.2, 4.8, 2.0, 0.12, 0, Math.PI * 2);
      ctx.fillStyle = hatCol;
      ctx.fill();
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();
      // Stem
      ctx.beginPath();
      ctx.moveTo(11.2, topY - 1.6);
      ctx.lineTo(11.5, topY - 2.3);
      ctx.lineWidth = 0.5;
      ctx.stroke();
    } else if (hdHat === 'chef_hat') {
      ctx.fillStyle = hatCol || '#fff8ee';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 0.48;
      // Puffed crown
      ctx.beginPath();
      ctx.arc(8.8, topY - 1.2, 1.8, Math.PI * 0.7, Math.PI * 1.9);
      ctx.arc(11.0, topY - 1.8, 2.0, Math.PI * 1.0, Math.PI * 2.0);
      ctx.arc(13.2, topY - 1.2, 1.8, Math.PI * 1.1, Math.PI * 0.3);
      ctx.lineTo(14.2, topY + 1.2);
      ctx.lineTo(7.8, topY + 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Band
      ctx.fillStyle = '#e8e4dc';
      ctx.fillRect(7.8, topY + 0.3, 6.4, 0.9);
      ctx.strokeRect(7.8, topY + 0.3, 6.4, 0.9);
    } else if (hdHat === 'halo') {
      const floatY = topY - 2.2 + (pose === 'walk' ? 0 : Math.sin(frame * 1.5) * 0.2);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(11.0, floatY, 4.1, 1.1, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = hatCol || '#f7c948';
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

export function enhanceSpriteCanvas(
  baseCanvas: HTMLCanvasElement,
  look: any,
  facing = 'front',
  pose = 'idle',
  frame = 0,
  _apron = false,
  _mood = 'neutral',
): HTMLCanvasElement {
  if (!look || !look._isOwner) return baseCanvas;

  const SCALE = 6; // 22*6 = 132, 31*6 = 186
  const out = document.createElement('canvas');
  out.width = 22 * SCALE;
  out.height = 31 * SCALE;
  const ctx = out.getContext('2d');
  if (!ctx) return baseCanvas;

  const dy = pose === 'walk' && (frame === 1 || frame === 3) ? -1 : pose === 'sit' ? 3 : 0;

  // 1. If facing is not back, draw back items (wings/cape) BEHIND the character
  if (facing !== 'back') {
    ctx.save();
    ctx.scale(SCALE, SCALE);
    ctx.imageSmoothingEnabled = true;
    drawBackOverlay22x31(ctx, look, facing, pose, frame, dy);
    ctx.restore();
  }

  // 2. Draw 100% authentic base character model & animation frame sharply
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(baseCanvas, 0, 0, out.width, out.height);

  // 3. Draw HD vector garments, headwear, eyewear, and accessories on top
  ctx.save();
  ctx.scale(SCALE, SCALE);
  ctx.imageSmoothingEnabled = true;
  if (facing === 'back') {
    drawBackOverlay22x31(ctx, look, facing, pose, frame, dy);
  }
  drawFrontGarmentAndAcc22x31(ctx, look, facing, pose, frame, dy);
  ctx.restore();

  return out;
}

export function enhancePortraitCanvas(
  canvas: HTMLCanvasElement,
  look: any,
  _mood = 'neutral',
  scale = 3,
) {
  if (!look || !look._isOwner) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const topCol = look.topColor || '#2f7a3a';
  const subCol = look.topSubColor || '#f7c948';
  const hdStyle = look.hdTopStyle || 'none';

  // 1. Portrait Torso / Collar overlays (32x32 grid: neck 13..18, y=23..25; torso y=25..31)
  if (hdStyle === 'aodai') {
    ctx.beginPath();
    ctx.moveTo(12.2, 24.8);
    ctx.lineTo(19.8, 24.8);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = subCol;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(13.2, 25.4);
    ctx.quadraticCurveTo(17.5, 27.0, 20.5, 31.0);
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = subCol;
    ctx.stroke();

    ctx.fillStyle = subCol;
    ctx.beginPath();
    ctx.arc(14.0, 28.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (hdStyle === 'vest') {
    ctx.beginPath();
    ctx.moveTo(13.0, 25.0);
    ctx.lineTo(19.0, 25.0);
    ctx.lineTo(16.0, 31.2);
    ctx.closePath();
    ctx.fillStyle = '#fffaf0';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(15.3, 25.5);
    ctx.lineTo(16.7, 25.5);
    ctx.lineTo(16.9, 31.2);
    ctx.lineTo(15.1, 31.2);
    ctx.closePath();
    ctx.fillStyle = subCol;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(12.2, 25.0);
    ctx.lineTo(15.2, 31.2);
    ctx.moveTo(19.8, 25.0);
    ctx.lineTo(16.8, 31.2);
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = shadeHex(topCol, 0.3);
    ctx.stroke();
  } else if (hdStyle === 'sailor') {
    ctx.beginPath();
    ctx.moveTo(11.0, 25.0);
    ctx.lineTo(21.0, 25.0);
    ctx.lineTo(16.0, 30.2);
    ctx.closePath();
    ctx.fillStyle = subCol;
    ctx.fill();
    ctx.lineWidth = 0.55;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#d9412f';
    ctx.beginPath();
    ctx.moveTo(16.0, 29.8);
    ctx.lineTo(13.6, 28.6);
    ctx.lineTo(14.0, 31.2);
    ctx.closePath();
    ctx.moveTo(16.0, 29.8);
    ctx.lineTo(18.4, 28.6);
    ctx.lineTo(18.0, 31.2);
    ctx.closePath();
    ctx.fill();
  } else if (hdStyle === 'royal') {
    ctx.fillStyle = subCol;
    ctx.beginPath();
    ctx.ellipse(8.2, 26.2, 2.0, 0.9, -0.2, 0, Math.PI * 2);
    ctx.ellipse(23.8, 26.2, 2.0, 0.9, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e02f44';
    ctx.beginPath();
    ctx.arc(16.0, 27.6, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = subCol;
    ctx.stroke();
  }

  // 2. Portrait Neck Accessories
  const extra = look.hdExtra || 'none';
  const exCol = look.hdExtraColor || '#d9412f';
  if (extra === 'khan_ran') {
    ctx.beginPath();
    ctx.moveTo(11.5, 25.2);
    ctx.quadraticCurveTo(16.0, 27.2, 20.5, 25.2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#f4f1ea';
    ctx.stroke();
    ctx.setLineDash([0.9, 0.9]);
    ctx.strokeStyle = '#262322';
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (extra === 'red_scarf') {
    ctx.beginPath();
    ctx.moveTo(11.2, 25.2);
    ctx.quadraticCurveTo(16.0, 27.4, 20.8, 25.2);
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = exCol;
    ctx.stroke();
  } else if (extra === 'pearl_neck') {
    for (let a = 0.15 * Math.PI; a <= 0.85 * Math.PI; a += 0.14 * Math.PI) {
      const px = 16.0 + Math.cos(a) * 3.4;
      const py = 24.8 + Math.sin(a) * 2.2;
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.arc(px, py, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = exCol;
    ctx.beginPath();
    ctx.arc(16.0, 27.6, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Portrait Eyewear (32x32 eyes: left center 11.5, right center 20.5, y=16.0)
  const faceItem = look.hdFace || 'none';
  const faceCol = look.hdFaceColor || '#3a2c28';
  const lx = 11.5;
  const rx = 20.5;
  const cy = 16.0;

  if (faceItem === 'round_glasses') {
    ctx.fillStyle = 'rgba(210, 242, 255, 0.35)';
    ctx.strokeStyle = faceCol;
    ctx.lineWidth = 0.75;
    for (const cx of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(lx + 2.6, cy - 0.3);
    ctx.lineTo(rx - 2.6, cy - 0.3);
    ctx.stroke();
  } else if (faceItem === 'monocle') {
    ctx.fillStyle = 'rgba(210, 242, 255, 0.38)';
    ctx.strokeStyle = '#f7c948';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(rx, cy, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (faceItem === 'aviator_sun') {
    for (const cx of [lx, rx]) {
      ctx.beginPath();
      ctx.roundRect(cx - 2.9, cy - 2.1, 5.8, 4.1, 1.1);
      ctx.fillStyle = '#181820';
      ctx.fill();
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = '#f7c948';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 1.6, cy - 1.3);
      ctx.lineTo(cx - 0.3, cy + 1.0);
      ctx.lineWidth = 0.55;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(lx + 2.8, cy - 0.8);
    ctx.lineTo(rx - 2.8, cy - 0.8);
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = '#f7c948';
    ctx.stroke();
  } else if (faceItem === 'heart_glasses') {
    const drawHeart = (cx: number, cy: number, s: number) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.85);
      ctx.bezierCurveTo(cx - s * 1.4, cy - s * 0.2, cx - s * 0.7, cy - s * 1.3, cx, cy - s * 0.45);
      ctx.bezierCurveTo(cx + s * 0.7, cy - s * 1.3, cx + s * 1.4, cy - s * 0.2, cx, cy + s * 0.85);
      ctx.closePath();
      ctx.fillStyle = faceCol || '#e8456b';
      ctx.fill();
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    };
    drawHeart(lx, cy, 2.5);
    drawHeart(rx, cy, 2.5);
    ctx.beginPath();
    ctx.moveTo(lx + 2.1, cy - 0.4);
    ctx.lineTo(rx - 2.1, cy - 0.4);
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  } else if (faceItem === 'star_glasses') {
    const drawStar = (cx: number, cy: number, rOut: number, rIn: number) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? rOut : rIn;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = faceCol || '#f7c948';
      ctx.fill();
      ctx.lineWidth = 0.55;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();
    };
    drawStar(lx, cy, 2.9, 1.35);
    drawStar(rx, cy, 2.9, 1.35);
    ctx.beginPath();
    ctx.moveTo(lx + 2.1, cy);
    ctx.lineTo(rx - 2.1, cy);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
  } else if (faceItem === 'blush_hearts') {
    for (const cx of [10.0, 22.0]) {
      const hy = 19.3;
      const s = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx, hy + s * 0.85);
      ctx.bezierCurveTo(cx - s * 1.4, hy - s * 0.2, cx - s * 0.7, hy - s * 1.3, cx, hy - s * 0.45);
      ctx.bezierCurveTo(cx + s * 0.7, hy - s * 1.3, cx + s * 1.4, hy - s * 0.2, cx, hy + s * 0.85);
      ctx.closePath();
      ctx.fillStyle = faceCol || '#ff4d6d';
      ctx.fill();
    }
  }

  // 4. Portrait Headwear (head top is around y=6.0, center x=16.0)
  const hdHat = look.hdHat || 'none';
  const hatCol = look.hdHatColor || '#f7c948';
  const topY = 6.2;

  if (hdHat === 'crown') {
    ctx.beginPath();
    ctx.moveTo(10.0, topY + 1.2);
    ctx.lineTo(9.4, topY - 3.4);
    ctx.lineTo(12.8, topY - 1.2);
    ctx.lineTo(16.0, topY - 4.4);
    ctx.lineTo(19.2, topY - 1.2);
    ctx.lineTo(22.6, topY - 3.4);
    ctx.lineTo(22.0, topY + 1.2);
    ctx.closePath();
    ctx.fillStyle = hatCol;
    ctx.fill();
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
    ctx.fillStyle = '#e02f44';
    ctx.beginPath();
    ctx.arc(16.0, topY - 0.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (hdHat === 'catears') {
    for (const [cx, dir] of [[10.5, 1], [21.5, -1]] as const) {
      ctx.beginPath();
      ctx.moveTo(cx - 2.4, topY + 1.5);
      ctx.lineTo(cx - dir * 0.6, topY - 3.8);
      ctx.lineTo(cx + 2.4, topY + 0.9);
      ctx.closePath();
      ctx.fillStyle = hatCol;
      ctx.fill();
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 1.4, topY + 0.9);
      ctx.lineTo(cx - dir * 0.4, topY - 2.1);
      ctx.lineTo(cx + 1.4, topY + 0.6);
      ctx.closePath();
      ctx.fillStyle = '#ff8da1';
      ctx.fill();
    }
  } else if (hdHat === 'bunnyears') {
    for (const [cx, tilt] of [[11.5, -0.18], [20.5, 0.18]] as const) {
      ctx.save();
      ctx.translate(cx, topY + 0.6);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.ellipse(0, -3.2, 2.1, 4.0, 0, 0, Math.PI * 2);
      ctx.fillStyle = hatCol;
      ctx.fill();
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -3.0, 1.1, 2.7, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ff9ebb';
      ctx.fill();
      ctx.restore();
    }
  } else if (hdHat === 'silk_bow') {
    const bx = 16.0;
    const by = topY - 0.5;
    ctx.fillStyle = hatCol;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx - 5.5, by - 3.6, bx - 6.0, by + 2.6, bx, by + 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx + 5.5, by - 3.6, bx + 6.0, by + 2.6, bx, by + 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx, by + 0.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hdHat === 'flower_crown') {
    const xs = [10.0, 13.0, 16.0, 19.0, 22.0];
    ctx.beginPath();
    ctx.moveTo(8.8, topY + 1.8);
    ctx.quadraticCurveTo(16.0, topY + 0.6, 23.2, topY + 1.8);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = '#2f7a3a';
    ctx.stroke();
    xs.forEach((fx, i) => {
      const fy = topY + 1.3 + (i === 2 ? -0.4 : 0);
      ctx.fillStyle = i % 2 === 0 ? hatCol : '#f7c948';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.stroke();
      ctx.fillStyle = '#fff8ee';
      ctx.beginPath();
      ctx.arc(fx, fy, 0.55, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (hdHat === 'beret') {
    ctx.beginPath();
    ctx.ellipse(16.5, topY + 0.2, 7.4, 3.0, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = hatCol;
    ctx.fill();
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
  } else if (hdHat === 'chef_hat') {
    ctx.fillStyle = hatCol || '#fff8ee';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.arc(12.5, topY - 1.8, 2.7, Math.PI * 0.7, Math.PI * 1.9);
    ctx.arc(16.0, topY - 2.6, 3.0, Math.PI * 1.0, Math.PI * 2.0);
    ctx.arc(19.5, topY - 1.8, 2.7, Math.PI * 1.1, Math.PI * 0.3);
    ctx.lineTo(21.2, topY + 1.8);
    ctx.lineTo(10.8, topY + 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hdHat === 'halo') {
    ctx.beginPath();
    ctx.ellipse(16.0, topY - 3.2, 6.2, 1.6, 0, 0, Math.PI * 2);
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = hatCol || '#f7c948';
    ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// Crisp Pixel-Art Icon & Item Thumbnail Engine (16x16 SVG crispEdges)
// ============================================================================

function renderPixelGrid(
  U: any,
  rows: string[],
  palette: Record<string, string>,
  size = 32,
  extraStyle?: Record<string, any>,
) {
  const h = rows.length;
  const w = rows[0]?.length || 16;
  const rects: any[] = [];
  for (let y = 0; y < h; y++) {
    const line = rows[y];
    let x = 0;
    while (x < w) {
      const ch = line[x];
      const fill = ch && ch !== '.' && ch !== ' ' ? palette[ch] : '';
      if (!fill) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < w && line[x + run] === ch) run++;
      rects.push(U('rect', { x, y, width: run, height: 1, fill }));
      x += run;
    }
  }
  return U('svg', {
    width: size,
    height: size,
    viewBox: `0 0 ${w} ${h}`,
    'shape-rendering': 'crispEdges',
    style: {
      display: 'block',
      flexShrink: 0,
      imageRendering: 'pixelated',
      ...(extraStyle || {}),
    },
    children: rects,
  });
}

// 16x16 Pixel-Art Theme Icons (Zero Emojis)
const PIXEL_UI_ICONS: Record<string, { rows: string[]; pal: Record<string, string> }> = {
  wardrobe: {
    rows: [
      '......oooo......',
      '.....oGGGGoo....',
      '.....oG..oGo....',
      '........oGo.....',
      '....ooooGoooo...',
      '..ooWWWWWwwww...',
      '.oCCcCCCCCCcCo..',
      '.oCCcCGGGGCcCo..',
      '.oCCoCCCCCCoCo..',
      '..oooCCCCCCooo..',
      '....oCGGGGCo....',
      '....oCCCCCCo....',
      '....oCCCCCCo....',
      '....oDDCCCDo....',
      '....oooooooo....',
      '................',
    ],
    pal: {
      o: '#2a1b18',
      G: '#f7c948',
      W: '#d9a05b',
      w: '#a66d32',
      C: '#e85a71',
      c: '#ff8da1',
      D: '#b53149',
    },
  },
  tab_presets: {
    rows: [
      '.......oo.......',
      '......oGGo......',
      '.....oGYYGo.....',
      '.ooooGYYYYGoooo.',
      'oGYYYYYYYYYYYYGo',
      '.oGYYWWWWWWYYGo.',
      '..ooGYYYYYYGoo..',
      '...oGYYYYYYGo...',
      '..oGYYGooGYYGo..',
      '..oGYGo..oGYGo..',
      '.oGYYo....oYYGo.',
      '.oGGo......oGGo.',
      '..oo........oo..',
      '....oG....Go....',
      '....oo....oo....',
      '................',
    ],
    pal: { o: '#2a1b18', G: '#d9961e', Y: '#ffd954', W: '#fff8d6' },
  },
  tab_tops: {
    rows: [
      '................',
      '....ooo..ooo....',
      '..ooCCoYYoCCoo..',
      '.oCCCCoYYoCCCCo.',
      'oCCcCCCCCCCCCCCo',
      'oCCcCCCCCCCCDDCo',
      'oCCoCCCCCCCCoDCo',
      '.oooCCCCCCCCooo.',
      '...oCcCCCCCDo...',
      '...oCcCCCCCDo...',
      '...oCcCCCCCDo...',
      '...oCcCCCCCDo...',
      '...oCcCCCCCDo...',
      '...oDDDDDDDDoo..',
      '...oooooooooo...',
      '................',
    ],
    pal: { o: '#2a1b18', C: '#2f8a47', c: '#65bf76', D: '#1e5c2f', Y: '#f7c948' },
  },
  tab_bottoms: {
    rows: [
      '................',
      '...oooooooooo...',
      '...oBBBBBBBBoo..',
      '...oBBYYYYBBBo..',
      '...oBbBBBBBDoo..',
      '...oBbBBBBBDoo..',
      '...oBbBBBBBDoo..',
      '...oBbBBoBBDoo..',
      '...oBbBo.oBDoo..',
      '...oBbBo.oBDoo..',
      '...oBbBo.oBDoo..',
      '...oBbBo.oBDoo..',
      '...oBbBo.oBDoo..',
      '...oDDDo.oDDoo..',
      '...oooo..oooo...',
      '................',
    ],
    pal: { o: '#2a1b18', B: '#3e6299', b: '#6a90c7', D: '#274069', Y: '#f7c948' },
  },
  tab_hair: {
    rows: [
      '....oooooooo....',
      '..ooHHHHHHHHoo..',
      '.oHHhHHHHHHHHHo.',
      '.oHHhHHHHHHHDDHo',
      'oHHhHooooooHHDHo',
      'oHHHoSSSSSSoHDHo',
      'oHHoSSoSSoSSoDHo',
      'oHHoSSSSSSSSoDHo',
      '.oHoSSoSSoSSoDo.',
      '.oHoSSooooSSoDo.',
      '..ooSSSSSSSSoo..',
      '...ooSSSSSSoo...',
      '.....oooooo.....',
      '................',
      '................',
      '................',
    ],
    pal: { o: '#2a1b18', H: '#6e4026', h: '#9e633d', D: '#452615', S: '#f2c79d' },
  },
  tab_hats: {
    rows: [
      '................',
      '.......oo.......',
      '..oo..oYYo..oo..',
      '.oYYo.oYGo.oYYo.',
      '.oYGo.oYGo.oYGo.',
      '.oYGooYYYYooYGo.',
      '.oYYYYYYYYYYYYo.',
      '.oYYRYYBBYYRYYo.',
      '.oYYYYYYYYYYYYo.',
      '..oGGGGGGGGGGoo.',
      '..oWWWWWWWWWWoo.',
      '..oGGGGGGGGGGoo.',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
    ],
    pal: { o: '#2a1b18', Y: '#ffd84d', G: '#cf9317', W: '#fff7d4', R: '#e03a3e', B: '#3b8ee8' },
  },
  tab_face: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '..oooo....oooo..',
      '.oKKKKooooKKKKo.',
      'oKKWWKKKKKKWWKKo',
      'oKWWKKKKKKKKWWKo',
      'oKKKKKKKKKKKKKKo',
      'oKKKDDKooKKDDKKo',
      '.oKKKKo..oKKKKo.',
      '..oooo....oooo..',
      '................',
      '................',
      '................',
      '................',
    ],
    pal: { o: '#2a1b18', K: '#262938', W: '#9ad8ff', D: '#4e5875' },
  },
  tab_extra: {
    rows: [
      '.....oooooo.....',
      '....oDooooDo....',
      '...ooBBBBBBoo...',
      '..oBBbBBBBBBBo..',
      '.oBBbBBBBBBBDBo.',
      '.oBBbBBBBBBBDBo.',
      '.oBBoGGGGGGooBo.',
      '.oBBoGWWWWGoBBo.',
      '.oBBoGWWWWGoBBo.',
      '.oBBoGGGGGGooBo.',
      '.oBBbBBBBBBBDBo.',
      '.oBBbBBBBBBBDBo.',
      '..oDDDDDDDDDDo..',
      '...oooooooooo...',
      '................',
      '................',
    ],
    pal: { o: '#2a1b18', B: '#d9534f', b: '#f2837f', D: '#9e2e2b', G: '#f7c948', W: '#fff4cf' },
  },
  tab_shoes: {
    rows: [
      '................',
      '................',
      '................',
      '.....ooooo......',
      '....oCCCCCo.....',
      '....oCcCWCCo....',
      '....oCcCCCCoo...',
      '...oCCcCCCCCCoo.',
      '..oCCCcCCCCCCCCo',
      '.oCCCCcCCCCCCCCo',
      '.oCCCCCCCCCCCCCo',
      '.oWWWWWWWWWWWWWo',
      '.oGGGGGGGGGGGGGo',
      '..ooooooooooooo.',
      '................',
      '................',
    ],
    pal: { o: '#2a1b18', C: '#e04f47', c: '#ff827a', W: '#fffaf0', G: '#d9cbb8' },
  },
  act_apron: {
    rows: [
      '.....oooooo.....',
      '....oYooooYo....',
      '....oYo..oYo....',
      '....oYYYYYYo....',
      '...oYYyYYYYYo...',
      '.oooYYyYYYYYooo.',
      'oYYYYYYYYYYYYYYo',
      '.oooYYyYYYYYooo.',
      '...oYYyYYYYYo...',
      '...oYoooooooYo..',
      '...oYoGGGGGoYo..',
      '...oYoGGGGGoYo..',
      '...oYYyYYYYYDo..',
      '...oDDDDDDDDDo..',
      '...ooooooooooo..',
      '................',
    ],
    pal: { o: '#2a1b18', Y: '#f7c948', y: '#ffe994', D: '#c98e1a', G: '#d99d26' },
  },
  act_random: {
    rows: [
      '................',
      '..oooooooooooo..',
      '.oWWWWWWWWWWWWo.',
      '.oWPPWWWWWWPPWo.',
      '.oWPPWWWWWWPPWo.',
      '.oWWWWWWWWWWWWo.',
      '.oWWWWWRRWWWWWo.',
      '.oWWWWWRRWWWWWo.',
      '.oWWWWWWWWWWWWo.',
      '.oWPPWWWWWWPPWo.',
      '.oWPPWWWWWWPPWo.',
      '.oWGGGGGGGGGGWo.',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
    ],
    pal: { o: '#2a1b18', W: '#fff9eb', G: '#e0cfa9', P: '#2a1b18', R: '#d9412f' },
  },
  act_reset: {
    rows: [
      '................',
      '......oooo......',
      '....ooGGGGoo....',
      '...oGGooooGGo...',
      '..oGGo....oGGo..',
      '.oGGoo.....oGGo.',
      'oGGGGGo....oGGo.',
      '.oGGGo.....oGGo.',
      '..oGo......oGGo.',
      '..........oGGo..',
      '...oo....oGGo...',
      '..oGGooooGGo....',
      '...ooGGGGoo.....',
      '.....oooo.......',
      '................',
      '................',
    ],
    pal: { o: '#2a1b18', G: '#f2b84b' },
  },
  act_palette: {
    rows: [
      '................',
      '....oooooooo....',
      '..ooWWWWWWWWoo..',
      '.oWWWRRWWBBWWWo.',
      '.oWWWRRWWBBWWWo.',
      'oWWWWWGGGGWWWWWo',
      'oWYYWWGGGGWWWWWo',
      'oWYYWWWWWWWWWWWo',
      'oWWWWWWooWWPPWWo',
      '.oWWWWo..oWPPWo.',
      '.oWWWWo..oWWWWo.',
      '..oWWWDooDWWWo..',
      '...ooDDDDDDoo...',
      '.....oooooo.....',
      '................',
      '................',
    ],
    pal: {
      o: '#2a1b18',
      W: '#e8c48d',
      D: '#b5864c',
      R: '#e03e3e',
      B: '#3b82e8',
      G: '#3ca34d',
      Y: '#f7c948',
      P: '#9a56d1',
    },
  },
  check: {
    rows: [
      '............',
      '.........oo.',
      '........oGGo',
      '.......oGGo.',
      '.oo...oGGo..',
      'oGGo.oGGo...',
      '.oGGoGGo....',
      '..oGGGo.....',
      '...oGo......',
      '....o.......',
      '............',
      '............',
    ],
    pal: { o: '#1f4d26', G: '#6ee07a' },
  },
  dir_front: {
    rows: [
      '........',
      '.oooooo.',
      '.oYYYYo.',
      '..oYYo..',
      '...oo...',
      '........',
    ],
    pal: { o: '#2a1b18', Y: '#5c381f' },
  },
  dir_back: {
    rows: [
      '........',
      '...oo...',
      '..oYYo..',
      '.oYYYYo.',
      '.oooooo.',
      '........',
    ],
    pal: { o: '#2a1b18', Y: '#5c381f' },
  },
  dir_left: {
    rows: [
      '........',
      '...oo...',
      '..oYo...',
      '.oYYo...',
      '..oYo...',
      '...oo...',
    ],
    pal: { o: '#2a1b18', Y: '#5c381f' },
  },
  dir_right: {
    rows: [
      '........',
      '...oo...',
      '...oYo..',
      '...oYYo.',
      '...oYo..',
      '...oo...',
    ],
    pal: { o: '#2a1b18', Y: '#5c381f' },
  },
};

function renderThemePixelIcon(U: any, id: string, size = 18, colorOverride?: Record<string, string>) {
  const def = PIXEL_UI_ICONS[id] || PIXEL_UI_ICONS.wardrobe;
  const pal = colorOverride ? { ...def.pal, ...colorOverride } : def.pal;
  return renderPixelGrid(U, def.rows, pal, size);
}

function renderPixelCardThumb(U: any, category: string, itemId: string, mainColor: string, subColor = '#f7c948', selected = false) {
  const c = mainColor || '#2f7a3a';
  const cDark = shadeHex(c, -0.24);
  const cLight = shadeHex(c, 0.22);
  const s = subColor || '#f7c948';
  const sDark = shadeHex(s, -0.22);

  const pal: Record<string, string> = {
    o: '#2a1b18',
    C: c,
    L: cLight,
    D: cDark,
    S: s,
    s: sDark,
    W: '#fffaf0',
    G: '#f7c948',
    K: '#232634',
    R: '#e03e3e',
    P: '#f48fa8',
    B: '#7ec8f8',
    N: '#e8c49a',
    n: '#c99c6e',
    T: '#9e683b',
    t: '#6e4422',
    E: '#43a047',
  };

  let rows: string[];

  if (category === 'tops' || category === 'presets') {
    if (itemId.includes('aodai')) {
      rows = [
        '.....oooooo.....',
        '....oSSSSSSo....',
        '..ooCCCCCCCCoo..',
        '.oCLCCCCCCCCDCo.',
        'oCLCCCSCCCCCCCDo',
        'oCLoCCCSCCCCoDCo',
        '.oooCCCSSCCCooo.',
        '...oCLCCCCCDo...',
        '...oCLCSSCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCSSCCDo...',
        '...oCLCCCCCDo...',
        '...oSSSSSSSSo...',
        '...oooooooooo...',
        '................',
      ];
    } else if (itemId.includes('vest') || itemId.includes('ceo') || itemId.includes('artist')) {
      rows = [
        '....ooo..ooo....',
        '..ooCCoWWoCCoo..',
        '.oCLCCoWSoCCCDo.',
        'oCLCCCoWSoCCCCDo',
        'oCLCCoWWSooCCCDo',
        'oCLoCCoSSoCCoDCo',
        '.oooCCoSSoCCooo.',
        '...oCLoSSoCDo...',
        '...oCLoCCoCDo...',
        '...oCLCCCSCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oDDDDDDDDoo..',
        '...oooooooooo...',
        '................',
        '................',
      ];
    } else if (itemId.includes('default')) {
      rows = [
        '....ooo..ooo....',
        '..ooCCooooCCoo..',
        '.oCLCCCCCCCCCDo.',
        'oCLCCCCCCCCCCCDo',
        'oCLoCoGGGGooCDCo',
        '.oooCoGGGGooCoo.',
        '...oCLGGGGCDo...',
        '...oCLGGGGCDo...',
        '...oCLGssGCDo...',
        '...oCLGGGGCDo...',
        '...oCLGGGGCDo...',
        '...oCLGGGGCDo...',
        '...oDDDDDDDDoo..',
        '...oooooooooo...',
        '................',
        '................',
      ];
    } else if (itemId.includes('sailor')) {
      rows = [
        '....ooo..ooo....',
        '..ooSSoWWoSSoo..',
        '.oCSSSSSSSSSSDCo',
        'oCLSSSWWWWSSCCDo',
        'oCLoSSWRRWSSoDCo',
        '.oooCCoRRoCCooo.',
        '...oCLoRRoCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCSSSSSSDo...',
        '...oooooooooo...',
        '................',
        '................',
        '................',
      ];
    } else if (itemId.includes('royal')) {
      rows = [
        '...oooo..oooo...',
        '..oGSSooooSSGo..',
        '.oGGCCCCCCCCGGo.',
        'oCLCCCCRRCCCCCDo',
        'oCLoCCCSSCCCoDCo',
        '.oooCCCSSCCCooo.',
        '...oCLCSSCCDo...',
        '...oCLCSSCCDo...',
        '...oCLCSSCCDo...',
        '...oCLCSSCCDo...',
        '...oCSSSSSSDo...',
        '...oDDDDDDDDoo..',
        '...oooooooooo...',
        '................',
        '................',
        '................',
      ];
    } else if (itemId.includes('chef')) {
      rows = [
        '....ooo..ooo....',
        '..ooWWoRRoWWoo..',
        '.oWWWWoRRoWWWWo.',
        'oWWWWWWWWWWWWWWo',
        'oWWoWWKWWKWWoWWo',
        '.oooWWWWWWWWooo.',
        '...oWWKWWKWWo...',
        '...oWWWWWWWWo...',
        '...oWWKWWKWWo...',
        '...oWWWWWWWWo...',
        '...oWWKWWKWWo...',
        '...oRRRRRRRRo...',
        '...oooooooooo...',
        '................',
        '................',
        '................',
      ];
    } else if (itemId.includes('biker')) {
      rows = [
        '....ooo..ooo....',
        '..ooCCoKKoCCoo..',
        '.oCLCCoWWoCCCDo.',
        'oCLCCCWCCSSCCCDo',
        'oCLoCCWCCSSCoDCo',
        '.oooCCCWCCCCooo.',
        '...oCLCWCCCDo...',
        '...oCLCCWCCDo...',
        '...oCLCCWCCDo...',
        '...oCLCCCWCDo...',
        '...oCLCCCCCDo...',
        '...oDDDDDDDDoo..',
        '...oooooooooo...',
        '................',
        '................',
        '................',
      ];
    } else if (itemId.includes('hawaii')) {
      rows = [
        '....ooo..ooo....',
        '..ooCCooooCCoo..',
        '.oCLCSSCCSSCCDo.',
        'oCLCSWSCCSWCCCDo',
        'oCLoCSSCCSSCoDCo',
        '.oooCCCCCCCCooo.',
        '...oCLCSSCCDo...',
        '...oCLCSWSCDo...',
        '...oCLCSSCCDo...',
        '...oCSSCCCCDo...',
        '...oCSWSCCCDo...',
        '...oDDDDDDDDoo..',
        '...oooooooooo...',
        '................',
        '................',
        '................',
      ];
    } else if (itemId.includes('baba')) {
      rows = [
        '....oooooooo....',
        '..ooCCCCCCCCoo..',
        '.oCLCCCSSCCCCDo.',
        'oCLCCCCCCCCCCCDo',
        'oCLoCCCSSCCCoDCo',
        '.oooCCCCCCCCooo.',
        '...oCLCSSCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCSSCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCSSCCDo...',
        '...oDDDDDDDDoo..',
        '...oooooooooo...',
        '................',
        '................',
        '................',
      ];
    } else if (itemId.includes('idol') || itemId.includes('angel')) {
      rows = [
        '....ooo..ooo....',
        '...oCCooooCCo...',
        '..oCLCCGGCCCDo..',
        '..oCLCGWWGCDCo..',
        '...oCLCGCCCDo...',
        '...oCSSSSSSDo...',
        '..oCLCCCCCCCDo..',
        '..oCLCCCCCCCDo..',
        '.oCLCCCCCCCCCDo.',
        '.oCLCCCCCCCCCDo.',
        '.oCSSSSSSSSSSDo.',
        '..oooooooooooo..',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'hoodie') {
      rows = [
        '....oooooooo....',
        '...oCLCCCCCDo...',
        '..ooCCCCCCCCoo..',
        '.oCLCCWCCWCCCDo.',
        'oCLCCCWCCWCCCCDo',
        'oCLoCCCCCCCCoDCo',
        '.oooCCCCCCCCooo.',
        '...oCLCCCCCDo...',
        '...oCoDDDDooDo..',
        '...oCoCCCCooDo..',
        '...oCLCCCCCDo...',
        '...oDDDDDDDDoo..',
        '...oooooooooo...',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'tank') {
      rows = [
        '................',
        '...ooo....ooo...',
        '...oCLo..oCDo...',
        '...oCLo..oCDo...',
        '...oCLooooCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oDDDDDDDDoo..',
        '...oooooooooo...',
        '................',
        '................',
      ];
    } else {
      rows = [
        '................',
        '....ooo..ooo....',
        '..ooCCoSSoCCoo..',
        '.oCLCCCCCCCCCDo.',
        'oCLCCCCCCCCCCCDo',
        'oCLoCCCCCCCCoDCo',
        '.oooCCCCCCCCooo.',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oDDDDDDDDoo..',
        '...oooooooooo...',
        '................',
        '................',
      ];
    }
  } else if (category === 'bottoms') {
    if (itemId === 'skirt') {
      rows = [
        '................',
        '................',
        '....oooooooo....',
        '...oGGGGGGGGo...',
        '...oCLCCCCCDo...',
        '..oCLCCDCCCDCo..',
        '..oCLCCDCCCDCo..',
        '.oCLCCDCCDCCCDo.',
        '.oCLCCDCCDCCCDo.',
        '.oCLCCDCCDCCCDo.',
        '.oDDDDDDDDDDDDoo',
        '..ooooooooooooo.',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'long_skirt') {
      rows = [
        '................',
        '....oooooooo....',
        '...oGGGGGGGGo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '..oCLCCDCCCDCo..',
        '..oCLCCDCCCDCo..',
        '..oCLCCDCCCDCo..',
        '.oCLCCDCCDCCCDo.',
        '.oCLCCDCCDCCCDo.',
        '.oCLCCDCCDCCCDo.',
        '.oCLCCDCCDCCCDo.',
        '.oDDDDDDDDDDDDoo',
        '..ooooooooooooo.',
        '................',
        '................',
      ];
    } else if (itemId === 'shorts') {
      rows = [
        '................',
        '................',
        '...oooooooooo...',
        '...oGGGGGGGGoo..',
        '...oCLCCCCCDoo..',
        '...oCLCCCCCDoo..',
        '...oCLCCCCCDoo..',
        '..oCLCCooCCDCo..',
        '..oCLCo..oCDCo..',
        '..oCLCo..oCDCo..',
        '..oDDDo..oDDDo..',
        '..oooo....oooo..',
        '................',
        '................',
        '................',
        '................',
      ];
    } else {
      rows = [
        '................',
        '...oooooooooo...',
        '...oGGGGGGGGoo..',
        '...oCLCCCCCDoo..',
        '...oCLCCCCCDoo..',
        '...oCLCCCCCDoo..',
        '...oCLCCoCCDoo..',
        '...oCLCo.oCDoo..',
        '...oCLCo.oCDoo..',
        '...oCLCo.oCDoo..',
        '...oCLCo.oCDoo..',
        '...oCLCo.oCDoo..',
        '...oCLCo.oCDoo..',
        '...oDDDo.oDDoo..',
        '...oooo..oooo...',
        '................',
      ];
    }
  } else if (category === 'hair') {
    if (itemId === 'bun' || itemId === 'gray_bun') {
      rows = [
        '.....oooooo.....',
        '....oCLCCCDo....',
        '....oCCCCCCo....',
        '...ooCCCCCCoo...',
        '..oCLCCCCCCCDo..',
        '.oCLCCCCCCCCDCo.',
        '.oCCooooooooCCo.',
        '.oCoNNNNNNNNoCo.',
        '..oNNoNNNNNoNo..',
        '..oNNNNNNNNNNo..',
        '..oNNnNNNNnNNo..',
        '...ooNNNNNNoo...',
        '.....oooooo.....',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'ponytail') {
      rows = [
        '....ooooooo.....',
        '..ooCLCCCCDoo...',
        '.oCLCCCCCCCCDooo',
        '.oCLooooooooCCDo',
        '.oCoNNNNNNNNoCCo',
        '.oCoNoNNNNNooCDo',
        '..oNNNNNNNNNoCDo',
        '..oNNnNNNNnNoCDo',
        '...ooNNNNNNooDCo',
        '.....oooooooCDo.',
        '............ooo.',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'long' || itemId === 'pigtails') {
      rows = [
        '....oooooooo....',
        '..ooCLCCCCCDoo..',
        '.oCLCCCCCCCCCDo.',
        '.oCLooooooooCCo.',
        'oCLoNNNNNNNNoDCo',
        'oCCoNoNNNNNooDCo',
        'oCCoNNNNNNNNoDCo',
        'oCCoNnNNNNnNoDCo',
        'oCCooNNNNNNooDCo',
        'oCLCo.oooo.oCDCo',
        'oCCCo......oCDCo',
        'oDDDo......oDDDo',
        '.ooo........ooo.',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'spiky') {
      rows = [
        '..oo..oooo..oo..',
        '.oCLooCLCCooCDo.',
        '..oCCCCCCCCCCo..',
        '.oCLCCCCCCCCCDo.',
        '.oCLooooooooCCo.',
        '..oNNNNNNNNNNo..',
        '..oNNoNNNNNoNo..',
        '..oNNNNNNNNNNo..',
        '..oNNnNNNNnNNo..',
        '...ooNNNNNNoo...',
        '.....oooooo.....',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    } else {
      rows = [
        '................',
        '...oooooooooo...',
        '..oCLCCCCCCCDo..',
        '.oCLCCCCCCCCCDo.',
        '.oCLooooooooCCo.',
        '.oCoNNNNNNNNoCo.',
        '..oNNoNNNNNoNo..',
        '..oNNNNNNNNNNo..',
        '..oNNnNNNNnNNo..',
        '...ooNNNNNNoo...',
        '.....oooooo.....',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    }
  } else if (category === 'hats') {
    if (itemId === 'none') {
      rows = [
        '................',
        '................',
        '....oooooooo....',
        '...oTT....TTo...',
        '..oTT......TTo..',
        '..oT.o....o.To..',
        '..oT..o..o..To..',
        '..oT...oo...To..',
        '..oT...oo...To..',
        '..oT..o..o..To..',
        '..oT.o....o.To..',
        '..oTT......TTo..',
        '...oTT....TTo...',
        '....oooooooo....',
        '................',
        '................',
      ];
    } else if (itemId === 'crown') {
      rows = [
        '................',
        '.......oo.......',
        '..oo..oLLo..oo..',
        '.oLLo.oCCo.oLLo.',
        '.oCCo.oCCo.oCCo.',
        '.oCCooCCCCooCCo.',
        '.oCLCCCCCCCCCCo.',
        '.oCCRRCBBCCRRCo.',
        '.oCCCCCCCCCCCCo.',
        '..oDDDDDDDDDDo..',
        '..oWWWWWWWWWoo..',
        '..oooooooooooo..',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'nonla') {
      rows = [
        '................',
        '.......oo.......',
        '......oNNo......',
        '.....oNNNNn.....',
        '....oNNnnNNo....',
        '...oNNNNNNNNn...',
        '..oNNnnNNnnNNo..',
        '.oNNNNNNNNNNNNn.',
        'oNNnnNNnnNNnnNNo',
        'oNNNNNNNNNNNNNNo',
        'oooooooooooooooo',
        '.....o....o.....',
        '......oooo......',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'catears' || itemId === 'bunnyears') {
      rows =
        itemId === 'bunnyears'
          ? [
              '...oo......oo...',
              '..oCLo....oCLo..',
              '..oCPo....oCPo..',
              '..oCPo....oCPo..',
              '..oCPo....oCPo..',
              '..oCPo....oCPo..',
              '..oCCo....oCCo..',
              '..oCCooooooCCo..',
              '..oCCCCCCCCCCo..',
              '...oooooooooo...',
              '................',
              '................',
              '................',
              '................',
              '................',
              '................',
            ]
          : [
              '................',
              '................',
              '..oo........oo..',
              '.oCLo......oCLo.',
              '.oCPCo....oCPCo.',
              '.oCPPoo..ooPPCo.',
              '.oCCCCCCCCCCCCo.',
              '..oCCCCGGCCCCo..',
              '..oDDDDGGDDDDo..',
              '...oooooooooo...',
              '................',
              '................',
              '................',
              '................',
              '................',
              '................',
            ];
    } else if (itemId === 'silk_bow') {
      rows = [
        '................',
        '................',
        '..ooo......ooo..',
        '.oCLLoo..ooLLCo.',
        'oCLLLCCooCCLLLCo',
        'oCCCCCCGGCCCCCCo',
        'oCCCCCDGGDCCCCCo',
        '.oCCCDoGGooDCCo.',
        '..ooo.oCCo.ooo..',
        '.....oCCCDo.....',
        '....oCCooCDo....',
        '....ooo..ooo....',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'flower_crown') {
      rows = [
        '................',
        '................',
        '................',
        '....oo....oo....',
        '..ooCGo..oGCoo..',
        '.oCGWWGooGWWGCo.',
        'oEEoCGoCCoGCoEEo',
        'oEEEEoCWWCoEEEEo',
        '.oEEEEoCCoEEEEo.',
        '..oooooooooooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'halo') {
      rows = [
        '................',
        '................',
        '................',
        '....oooooooo....',
        '..ooGGGGGGGGoo..',
        '.oGGWWWWWWWWGGo.',
        'oGGoo......ooGGo',
        'oGGo........oGGo',
        'oGGoo......ooGGo',
        '.oGGWWWWWWWWGGo.',
        '..ooGGGGGGGGoo..',
        '....oooooooo....',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'chef_hat') {
      rows = [
        '....oooooooo....',
        '..ooWWWWWWWWoo..',
        '.oWWWWWWWWWWWWo.',
        'oWWWWWWWWWWWWWWo',
        'oWWGGWWWWWWGGWWo',
        '.oWWWWWWWWWWWWo.',
        '..oWWWWWWWWWWo..',
        '..oWGGGGGGGGWo..',
        '..oWWWWWWWWWWo..',
        '..oRRRRRRRRRRo..',
        '..oWWWWWWWWWWo..',
        '..oooooooooooo..',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'beret') {
      rows = [
        '................',
        '................',
        '.......oo.......',
        '....oooooooo....',
        '..ooCLLLLLLDoo..',
        '.oCLLLLCCCCCCDo.',
        'oCLLCCCCCCCCCCDo',
        'oCCCCCCCCCCCCDDo',
        '.oDDDDDDDDDDDDo.',
        '..oooooooooooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    } else {
      rows = [
        '................',
        '................',
        '....oooooooo....',
        '..ooCLLLLLCDoo..',
        '.oCLLCCCCCCCCDo.',
        '.oCLCCCCCCCCCDo.',
        '.oCCCCCCCCCCCCo.',
        'oDDDDDDDDDDDDDDo',
        'oDDDDDDDDDDDDDDo',
        '.oooooooooooooo.',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    }
  } else if (category === 'face') {
    if (itemId === 'none') {
      rows = [
        '................',
        '................',
        '....oooooooo....',
        '...oTT....TTo...',
        '..oTT......TTo..',
        '..oT.o....o.To..',
        '..oT..o..o..To..',
        '..oT...oo...To..',
        '..oT...oo...To..',
        '..oT..o..o..To..',
        '..oT.o....o.To..',
        '..oTT......TTo..',
        '...oTT....TTo...',
        '....oooooooo....',
        '................',
        '................',
      ];
    } else if (itemId === 'mask') {
      rows = [
        '................',
        '................',
        '................',
        '................',
        '...oooooooooo...',
        '.ooWCCCCCCCCWoo.',
        'oWoWCLCCCCCDWoWo',
        'oWoWCCCCCCCCWoWo',
        'oWoWCDDDDDCDWoWo',
        '.ooWCCCCCCCCWoo.',
        '...oDDDDDDDDo...',
        '...oooooooooo...',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'blush_hearts') {
      rows = [
        '................',
        '................',
        '................',
        '..oo..oo........',
        '.oCCooCCo..oo..o',
        '.oCLCCCCo.oCCooC',
        '..oCCCCo..oCLCCC',
        '...oCCo....oCCCC',
        '....oo......oCCo',
        '.............oo.',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'monocle') {
      rows = [
        '................',
        '................',
        '....oooooooo....',
        '...oGGGGGGGGo...',
        '..oGGWWWWWWGGo..',
        '..oGWWBBBBWWGo..',
        '..oGWBBBBBBWGo..',
        '..oGWWBBBBWWGo..',
        '..oGGWWWWWWGGo..',
        '...oGGGGGGGGo...',
        '....oooooooGo...',
        '..........oGo...',
        '..........oGo...',
        '..........oGo...',
        '...........o....',
        '................',
      ];
    } else if (itemId === 'star_glasses' || itemId === 'heart_glasses') {
      rows = [
        '................',
        '................',
        '................',
        '..oo..oo..oo..oo',
        '.oCCooCCooCCooCC',
        'oCLLCCCCooCLLCCC',
        'oCCCCCCooooCCCCC',
        '.oCCCCo....oCCCo',
        '..oCCo......oCCo',
        '...oo........oo.',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    } else {
      const darkLens = itemId === 'aviator_sun';
      pal.V = darkLens ? '#222634' : '#c8ecff';
      pal.v = darkLens ? '#5b6785' : '#ffffff';
      rows = [
        '................',
        '................',
        '................',
        '................',
        '..oooo....oooo..',
        '.oCCCCooooCCCCo.',
        'oCvVVCCCCCCvVVCo',
        'oCVVVCCCCCCVVVCo',
        'oCVVVCCCCCCVVVCo',
        '.oCCCCo..oCCCCo.',
        '..oooo....oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    }
  } else if (category === 'extra') {
    if (itemId === 'none') {
      rows = [
        '................',
        '................',
        '....oooooooo....',
        '...oTT....TTo...',
        '..oTT......TTo..',
        '..oT.o....o.To..',
        '..oT..o..o..To..',
        '..oT...oo...To..',
        '..oT...oo...To..',
        '..oT..o..o..To..',
        '..oT.o....o.To..',
        '..oTT......TTo..',
        '...oTT....TTo...',
        '....oooooooo....',
        '................',
        '................',
      ];
    } else if (itemId === 'khan_ran') {
      rows = [
        '................',
        '................',
        '..oooooooooooo..',
        '.oWKWKWKWKWKWKo.',
        '.oKWKWKWKWKWKWo.',
        '..ooWKWKWKWKoo..',
        '....oKWKoWKo....',
        '....oWKooKWo....',
        '....oKWo.oWK....',
        '....oWKo..oKo...',
        '....oKWo..ooo...',
        '....oWKo........',
        '....oooo........',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'red_scarf') {
      rows = [
        '................',
        '................',
        '..oooooooooooo..',
        '.oCLLLLCCCCCCDo.',
        '.oCCCCCCCCCCCCo.',
        '..ooDDDDDDDDoo..',
        '.......oCCCDo...',
        '.......oCLCDo...',
        '.......oCCCDo...',
        '.......oCLCDo...',
        '.......oCCCDo...',
        '.......oDCoDo...',
        '.......oo..oo...',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'pearl_neck') {
      rows = [
        '................',
        '................',
        '..oo........oo..',
        '.oWWo......oWWo.',
        '.oWWo......oWWo.',
        '..oWWo....oWWo..',
        '...oWWo..oWWo...',
        '....oWWGGWWo....',
        '.....oGWWGo.....',
        '.....oGGGGoo....',
        '......oooo......',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'boba_cup') {
      rows = [
        '........oo......',
        '.......oRRo.....',
        '......oRRo......',
        '...oooooooooo...',
        '..oWWWWWWWWWWo..',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '...oCLCCCCCDo...',
        '....oCLCCCDo....',
        '....oCKCCKCo....',
        '....oCCKKCCo....',
        '....oKCCCCKo....',
        '....oooooooo....',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'fruit_fan') {
      rows = [
        '................',
        '....oooooooo....',
        '..ooCLLLLLCDoo..',
        '.oCLCCCSSCCCCDo.',
        'oCLCCCSWWCSCCCDo',
        'oCCCCCSSSSCCCCCo',
        '.oCCCCCDDDCCCCo.',
        '..oCCtTTTTtCCo..',
        '...ooTTTTTToo...',
        '.....oTTTTTo....',
        '......oTTTo.....',
        '.......ooo......',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'basket') {
      rows = [
        '....oooooooo....',
        '...oToooooTo....',
        '..oTo......oTo..',
        '..oTo.oRRo.oTo..',
        '..oEoRRRRGGooTo.',
        '.oEEEoRRoGGGGo..',
        '.oTTTTTTTTTTTTo.',
        '.oTtTtTtTtTtTTo.',
        '..oTTTTTTTTTTo..',
        '..oTtTtTtTtTTo..',
        '...oTTTTTTTTTo..',
        '...ooooooooooo..',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId.includes('wings')) {
      rows = [
        '................',
        '.oooo......oooo.',
        'oCLLCo....oCLLCo',
        'oCLCCCo..oCCCLCo',
        'oCCCCCLooLCCCCCo',
        '.oCCCCCoCCCCCCo.',
        '.oCCLLCoCCLLCCo.',
        '..oCCCo..oCCCo..',
        '..oDDDo..oDDDo..',
        '...ooo....ooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'royal_cape') {
      rows = [
        '....oooooooo....',
        '...oGCCCCCCGo...',
        '..oCLCCCCCCCDo..',
        '..oCLCCCCCCCDo..',
        '.oCLCCCCCCCCCDo.',
        '.oCLCCCCCCCCCDo.',
        '.oCLCCCCCCCCCDo.',
        '.oCLCCCCCCCCCDo.',
        '.oCLCCCCCCCCCDo.',
        '.oCLCCCCCCCCCDo.',
        '.oGGGGGGGGGGGGoo',
        '.oWWWWWWWWWWWWoo',
        '..ooooooooooooo.',
        '................',
        '................',
        '................',
      ];
    } else {
      rows = [
        '.....oooooo.....',
        '....oTooooTo....',
        '...ooCCCCCCoo...',
        '..oCLCCCCCCCDo..',
        '.oCLCCCCCCCCCDo.',
        '.oCLoGGGGGGooDo.',
        '.oCLoGWWWWGoCDo.',
        '.oCLoGGGGGGooDo.',
        '.oCLCCCCCCCCCDo.',
        '.oCLCCCCCCCCCDo.',
        '..oDDDDDDDDDDo..',
        '...oooooooooo...',
        '................',
        '................',
        '................',
        '................',
      ];
    }
  } else {
    // Shoes
    if (itemId === 'dep') {
      rows = [
        '................',
        '................',
        '................',
        '................',
        '................',
        '.....oooo.......',
        '....oGooGo......',
        '...oGo..oGooo...',
        '..oCCCCCCCCCCo..',
        '.oCLLLLCCCCCCDo.',
        '.oCCCCCCCCCCCCo.',
        '.oDDDDDDDDDDDDo.',
        '..oooooooooooo..',
        '................',
        '................',
        '................',
      ];
    } else if (itemId === 'guoc') {
      rows = [
        '................',
        '................',
        '................',
        '....ooooo.......',
        '...oCLLCDo......',
        '...oCCCCCDooo...',
        '..oCLCCCCCCCCo..',
        '..oCCCCCCCCCCCo.',
        '.oTTTTTTTTTTTTTo',
        '.oTTTo....oTTTTo',
        '.oTTTo....oTTTTo',
        '..ooo......oooo.',
        '................',
        '................',
        '................',
        '................',
      ];
    } else {
      rows = [
        '................',
        '................',
        '.....ooooo......',
        '....oCLCCDo.....',
        '....oCLWCCDo....',
        '....oCLCCCCoo...',
        '...oCLCCCCCCCoo.',
        '..oCLLCCCCCCCCCo',
        '.oCLLCCCCCCCCCCo',
        '.oCCCCCCCCCCCCCo',
        '.oWWWWWWWWWWWWWo',
        '.oGGGGGGGGGGGGGo',
        '..ooooooooooooo.',
        '................',
        '................',
        '................',
      ];
    }
  }

  return U('div', {
    style: {
      width: '44px',
      height: '44px',
      flexShrink: 0,
      borderRadius: '8px',
      border: selected ? '2px solid #2a1b18' : '2px solid #9e7448',
      background: selected
        ? 'linear-gradient(180deg, #fff9dc 0%, #fce8a6 100%)'
        : 'linear-gradient(180deg, #fffdf7 0%, #f5e6c8 100%)',
      boxShadow: selected
        ? 'inset 0 2px 0 rgba(255,255,255,0.8), inset 0 -2px 0 rgba(201,142,26,0.3)'
        : 'inset 0 2px 0 rgba(255,255,255,0.85), inset 0 -2px 0 rgba(158,116,72,0.18)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    children: renderPixelGrid(U, rows, pal, 34),
  });
}

// ============================================================================
// Handcrafted Pixel-Art Saigon Boutique Dressing Room Backdrop (184x104 -> x2)
// ============================================================================

function drawPixelDressingRoom(c2d: CanvasRenderingContext2D, frame: number) {
  const RW = 184;
  const RH = 104;
  const pxCanvas = document.createElement('canvas');
  pxCanvas.width = RW;
  pxCanvas.height = RH;
  const p = pxCanvas.getContext('2d');
  if (!p) return;
  p.imageSmoothingEnabled = false;

  const rect = (x: number, y: number, w: number, h: number, col: string) => {
    p.fillStyle = col;
    p.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };

  // 1. Warm Saigon Boutique Striped Wallpaper
  rect(0, 0, RW, 70, '#fae8c8');
  for (let x = 0; x < RW; x += 8) {
    rect(x, 0, 4, 70, '#f3dbb3');
  }
  // Subtle ceiling shadow
  rect(0, 0, RW, 7, '#4a2b18');
  rect(0, 6, RW, 2, '#784828');
  rect(0, 8, RW, 1, '#2a1b18');

  // 2. Wooden Wainscoting Lower Wall
  rect(0, 50, RW, 20, '#8f5b34');
  rect(0, 49, RW, 2, '#c78c52');
  rect(0, 48, RW, 1, '#2a1b18');
  rect(0, 51, RW, 1, '#5e381d');
  for (let x = 6; x < RW - 6; x += 18) {
    rect(x, 54, 14, 12, '#7a4b29');
    rect(x + 1, 55, 12, 10, '#99633a');
    rect(x + 1, 55, 12, 1, '#b37847');
    rect(x + 1, 64, 12, 1, '#663d1f');
  }
  rect(0, 69, RW, 2, '#4a2b18');

  // 3. Honey-Oak Pixel Floorboards
  rect(0, 71, RW, 33, '#c89258');
  for (let y = 71; y < RH; y += 6) {
    rect(0, y, RW, 1, '#a6713d');
    rect(0, y + 1, RW, 1, '#d6a46c');
    const offset = ((y - 71) / 6) % 2 === 0 ? 12 : 28;
    for (let x = offset; x < RW; x += 36) {
      rect(x, y + 1, 1, 5, '#a6713d');
    }
  }

  // 4. Left: Tall Arched Wooden Vanity Mirror with Glowing Brass Bulbs
  const mx = 14;
  const my = 15;
  rect(mx - 1, my + 2, 30, 55, '#2a1b18');
  rect(mx + 2, my - 1, 24, 58, '#2a1b18');
  rect(mx, my + 2, 28, 53, '#6e4223');
  rect(mx + 2, my, 24, 55, '#8c562f');
  // Gold bevel trim
  rect(mx + 3, my + 2, 22, 50, '#d99e3b');
  // Mirror glass surface
  rect(mx + 4, my + 3, 20, 48, '#d9f0f5');
  rect(mx + 5, my + 4, 18, 46, '#ebf9fc');
  // Diagonal pixel glass shimmer
  for (let i = 0; i < 14; i++) {
    rect(mx + 6 + i, my + 18 - i, 2, 1, '#ffffff');
    rect(mx + 6 + i, my + 36 - i, 1, 1, '#ffffff');
  }
  // Subtle reflection hint inside mirror
  rect(mx + 4, my + 39, 20, 12, '#c8e3ea');
  rect(mx + 4, my + 44, 20, 7, '#b5d6de');
  // Mirror wooden base pedestal
  rect(mx - 2, my + 54, 32, 4, '#2a1b18');
  rect(mx - 1, my + 55, 30, 2, '#8c562f');
  // Warm vanity bulbs around top arch
  const bulbPts = [
    [mx + 3, my + 4],
    [mx + 8, my + 1],
    [mx + 14, my],
    [mx + 20, my + 1],
    [mx + 25, my + 4],
  ];
  bulbPts.forEach(([bx, by], idx) => {
    const bright = (frame + idx) % 2 === 0;
    rect(bx - 1, by, 3, 3, bright ? '#fff7bd' : '#f7c948');
    rect(bx, by + 1, 1, 1, '#ffffff');
  });

  // 5. Center Back Wall: Cozy Framed Boutique Signboard (positioned cleanly above tall hats)
  rect(70, 10, 44, 13, '#2a1b18');
  rect(71, 11, 42, 11, '#7d4d2a');
  rect(72, 12, 40, 9, '#fff6df');
  // Tiny decorative pixel hanger emblem & gold corners on signboard
  rect(73, 13, 2, 2, '#f7c948');
  rect(109, 13, 2, 2, '#f7c948');
  rect(73, 18, 2, 2, '#f7c948');
  rect(109, 18, 2, 2, '#f7c948');
  rect(90, 13, 4, 1, '#c98e1a');
  rect(91, 14, 2, 1, '#c98e1a');
  rect(86, 15, 12, 1, '#8c562f');
  rect(84, 16, 16, 1, '#6e4223');
  rect(87, 17, 10, 3, '#e85a71');
  rect(89, 18, 6, 1, '#f7c948');

  // 6. Right: Wooden Boutique Clothing Rack with Hanging Pixel Outfits
  const rx = 132;
  const ry = 24;
  // Rack legs & crossbar
  rect(rx, ry, 2, 46, '#2a1b18');
  rect(rx + 1, ry + 1, 1, 44, '#7a4b29');
  rect(rx + 36, ry, 2, 46, '#2a1b18');
  rect(rx + 36, ry + 1, 1, 44, '#7a4b29');
  rect(rx - 2, ry + 45, 42, 3, '#2a1b18');
  rect(rx - 1, ry + 46, 40, 1, '#a66d32');
  // Brass hanging bar
  rect(rx + 1, ry + 2, 36, 2, '#d99e3b');
  rect(rx + 1, ry + 2, 36, 1, '#ffe48f');

  // 3 hanging outfits on rack
  const outfits = [
    { x: rx + 5, col: '#d93829', hi: '#ff6f61', trim: '#f7c948', h: 24 }, // Red Ao Dai
    { x: rx + 15, col: '#2f8a47', hi: '#5ec478', trim: '#fff6df', h: 19 }, // Green Shirt
    { x: rx + 25, col: '#e86a8a', hi: '#ff9cb5', trim: '#f7c948', h: 22 }, // Pink Dress
  ];
  outfits.forEach((o) => {
    // Hanger hook & shoulders
    rect(o.x + 3, ry + 3, 2, 2, '#f7c948');
    rect(o.x + 1, ry + 5, 6, 1, '#8c562f');
    // Garment body
    rect(o.x - 1, ry + 6, 10, o.h + 2, '#2a1b18');
    rect(o.x, ry + 7, 8, o.h, o.col);
    rect(o.x, ry + 7, 2, o.h, o.hi);
    rect(o.x, ry + 7 + o.h - 2, 8, 2, o.trim);
  });

  // 7. Far Right Corner: Potted Tropical Plant
  const px = 171;
  const py = 54;
  // Leaves
  rect(px - 2, py - 8, 5, 4, '#246b34');
  rect(px + 2, py - 10, 6, 5, '#359449');
  rect(px - 4, py - 4, 6, 4, '#359449');
  rect(px + 3, py - 5, 6, 5, '#52b864');
  rect(px, py - 7, 4, 6, '#52b864');
  // Terracotta pot
  rect(px - 1, py, 9, 11, '#2a1b18');
  rect(px, py + 1, 7, 9, '#c9623b');
  rect(px, py + 1, 2, 9, '#e07b51');
  rect(px - 2, py, 11, 3, '#2a1b18');
  rect(px - 1, py + 1, 9, 1, '#e07b51');

  // 8. Ceiling Fairy String Lights (warm pixel twinkle)
  const lights = [
    [10, 10], [26, 13], [44, 14], [62, 12],
    [122, 12], [140, 14], [158, 13], [174, 10],
  ];
  // Wire segments
  rect(6, 9, 60, 1, '#3d2415');
  rect(118, 9, 60, 1, '#3d2415');
  lights.forEach(([lx, ly], i) => {
    const glow = (frame + i) % 2 === 0;
    rect(lx - 1, ly - 1, 4, 4, glow ? 'rgba(255, 224, 120, 0.45)' : 'rgba(255, 200, 90, 0.2)');
    rect(lx, ly, 2, 2, glow ? '#fff9cf' : '#f7c948');
  });

  // 9. Center Crimson & Gold Fringed Velvet Fitting Rug
  const rugX = 54;
  const rugY = 77;
  const rugW = 76;
  const rugH = 21;
  // Gold fringe ends
  for (let fy = rugY + 3; fy < rugY + rugH - 3; fy += 3) {
    rect(rugX - 3, fy, 3, 2, '#f7c948');
    rect(rugX + rugW, fy, 3, 2, '#f7c948');
  }
  // Rug outer dark outline
  rect(rugX, rugY, rugW, rugH, '#2a1b18');
  // Gold outer border
  rect(rugX + 1, rugY + 1, rugW - 2, rugH - 2, '#f2c144');
  // Crimson velvet inner carpet
  rect(rugX + 3, rugY + 3, rugW - 6, rugH - 6, '#b83042');
  rect(rugX + 5, rugY + 5, rugW - 10, rugH - 10, '#cf3d50');
  // Subtle corner gold accents inside rug
  rect(rugX + 5, rugY + 5, 2, 2, '#f7c948');
  rect(rugX + rugW - 7, rugY + 5, 2, 2, '#f7c948');
  rect(rugX + 5, rugY + rugH - 7, 2, 2, '#f7c948');
  rect(rugX + rugW - 7, rugY + rugH - 7, 2, 2, '#f7c948');

  // 10. Soft Character Shadow on Rug
  rect(79, 86, 26, 5, 'rgba(42, 27, 24, 0.34)');
  rect(82, 85, 20, 7, 'rgba(42, 27, 24, 0.25)');

  // Scale crisp x2 onto target canvas
  c2d.imageSmoothingEnabled = false;
  c2d.drawImage(pxCanvas, 0, 0, c2d.canvas.width, c2d.canvas.height);
}

// ============================================================================
// Dressing Room Modal & Embedded Panel UI Component
// ============================================================================

let modalOpenState = false;
const modalSubs = new Set<(v: boolean) => void>();

export function openWardrobeModal() {
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.prepareOpen?.('wardrobe'); } catch {}
  }
  modalOpenState = true;
  modalSubs.forEach((fn) => fn(true));
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }
}

export function closeWardrobeModal() {
  if (!modalOpenState) return;
  modalOpenState = false;
  modalSubs.forEach((fn) => fn(false));
  if (typeof window !== 'undefined') {
    try { (window as any).__TTC_OVERLAY_SYNC?.notifyChange?.(); } catch {}
  }
}

function renderWardrobeContent(props: { onClose?: () => void; embedded?: boolean }, ctx: any) {
  const { U, useState, useEffect, useRef, H, G, wa } = ctx;
  const lang = typeof wa === 'function' ? wa() : 'vi';
  const tr = (vi: string, en: string, id?: string) => (lang === 'en' ? en : lang === 'id' ? id || en : vi);

  const V = getGameStateRef();
  const activeOwner: 'anh' | 'chi' = V?.hasState && V?.state?.meta?.owner === 'chi' ? 'chi' : 'anh';
  const idKey = getWardrobeIdentityKey(V);

  const [draft, setDraft]: [OwnerCustomWardrobe, any] = useState(() => ({ ...loadWardrobeStore()[activeOwner] }));
  const [tab, setTab]: [string, any] = useState('presets');
  const [facing, setFacing]: ['front' | 'right' | 'left' | 'back', any] = useState('front');
  const pose = 'idle';
  const mood = 'happy';
  const [frame, setFrame]: [number, any] = useState(0);

  const stageCanvasRef: { current: HTMLCanvasElement | null } = useRef(null);
  const draftRef: { current: OwnerCustomWardrobe } = useRef(draft);
  draftRef.current = draft;
  const selfUpdatingRef: { current: boolean } = useRef(false);

  // Keep draft synced if shop owner changes, account switches, or wardrobe is modified from another panel/cloud sync
  useEffect(() => {
    const syncFromStore = () => {
      if (selfUpdatingRef.current) return;
      const latest = { ...loadWardrobeStore()[activeOwner] };
      draftRef.current = latest;
      setDraft(latest);
    };
    syncFromStore();
    subscribers.add(syncFromStore);
    return () => {
      subscribers.delete(syncFromStore);
    };
  }, [activeOwner, idKey]);

  // Live apply helper: updates preview + game world cleanly without ever mutating shop owner gender
  const applyDraftChange = (patch: Partial<OwnerCustomWardrobe>, markCustom = true) => {
    H?.play?.('tap');
    const prev = draftRef.current;
    const next: OwnerCustomWardrobe = {
      ...prev,
      ...patch,
      customized: markCustom ? true : patch.customized ?? prev.customized,
    };
    draftRef.current = next;
    setDraft(next);
    selfUpdatingRef.current = true;
    try {
      saveWardrobeForOwner(activeOwner, next, false);
    } finally {
      selfUpdatingRef.current = false;
    }
  };

  // Gentle animation tick for pixel twinkle + character idle breathing
  useEffect(() => {
    const timer = window.setInterval(() => {
      setFrame((f: number) => (f + 1) % 4);
    }, 480);
    return () => window.clearInterval(timer);
  }, []);

  // Draw the Pixel-Art Saigon Boutique Dressing Room + Live Character Sprite
  useEffect(() => {
    const cv = stageCanvasRef.current;
    if (!cv) return;
    const c2d = cv.getContext('2d');
    if (!c2d) return;

    const engine = window.__TTC_CHAR_ENGINE;
    const baseLook = engine?.fv ? engine.fv(activeOwner, true) : activeOwner === 'chi' ? DEFAULT_CHI : DEFAULT_ANH;
    const previewLook = buildAppearanceFromWardrobe(activeOwner, baseLook, draft);

    const W = 368;
    const H_CV = 208;
    if (cv.width !== W || cv.height !== H_CV) {
      cv.width = W;
      cv.height = H_CV;
    }

    c2d.clearRect(0, 0, W, H_CV);
    drawPixelDressingRoom(c2d, frame);

    // Draw live character standing centered on the crimson velvet rug
    if (engine?.Rz) {
      const spriteCanvas = engine.Rz(previewLook, facing, pose, frame, draft.apronOn, mood, true);
      const drawW = 22 * 4.5; // 99px
      const drawH = 31 * 4.5; // 139.5px
      const dx = Math.round((W - drawW) / 2);
      const dy = Math.round(180 - drawH);
      c2d.imageSmoothingEnabled = true;
      c2d.drawImage(spriteCanvas, dx, dy, drawW, drawH);
    }
  }, [activeOwner, draft, facing, frame]);

  // Portrait Data URL
  let portraitSrc = '';
  try {
    const engine = window.__TTC_CHAR_ENGINE;
    if (engine?.$z && engine?.fv) {
      const baseLook = engine.fv(activeOwner, true);
      const previewLook = buildAppearanceFromWardrobe(activeOwner, baseLook, draft);
      portraitSrc = engine.$z(previewLook, mood, 128);
    }
  } catch {}

  const handleRandomize = () => {
    H?.play?.('success');
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const topDef = pick(TOP_CATALOG);
    const hatDef = pick(HAT_CATALOG);
    const faceDef = pick(FACE_CATALOG);
    const extraDef = pick(EXTRA_CATALOG);
    const shoeDef = pick(SHOE_CATALOG);
    const hairDef = pick(HAIR_CATALOG);

    applyDraftChange({
      presetId: 'custom',
      hair: hairDef.id,
      hairColor: pick(HAIR_COLORS),
      top: topDef.baseTop,
      hdTopStyle: topDef.hdTopStyle,
      topColor: topDef.defaultColor || pick(CLOTH_COLORS),
      topSubColor: topDef.defaultSub || pick(ACC_COLORS),
      bottom: pick(BOTTOM_CATALOG).id,
      bottomColor: pick(BOTTOM_COLORS),
      hat: hatDef.baseHat,
      hdHat: hatDef.hdHat,
      hatColor: hatDef.defaultColor || pick(ACC_COLORS),
      hdHatColor: hatDef.defaultColor || pick(ACC_COLORS),
      hdFace: faceDef.id,
      hdFaceColor: faceDef.defaultColor || '#3a2c28',
      apronOn: Math.random() < 0.35,
      apronColor: pick(ACC_COLORS),
      hdExtra: extraDef.id,
      hdExtraColor: extraDef.defaultColor || pick(ACC_COLORS),
      shoes: shoeDef.id,
      shoeColor: shoeDef.defaultColor || pick(SHOE_COLORS),
      customized: true,
    });
    G?.(tr('Đã phối ngẫu nhiên một bộ đồ mới cực xinh!', 'Randomized a fresh new outfit!', 'Pakaian baru berhasil diacak!'), 'good', 2200);
  };

  const handleResetDefault = () => {
    H?.play?.('page');
    const def = activeOwner === 'chi' ? DEFAULT_CHI : DEFAULT_ANH;
    applyDraftChange({ ...def, customized: false }, false);
    G?.(tr('Đã đưa trang phục về mặc định của tiệm!', 'Restored default shopkeeper outfit!', 'Kembali ke pakaian awal!'), 'info', 2200);
  };

  const TABS = [
    { id: 'presets', icon: 'tab_presets', label: tr('Bộ Sưu Tập', 'Outfit Sets', 'Set Pakaian') },
    { id: 'tops', icon: 'tab_tops', label: tr('Áo & Đầm', 'Tops & Dresses', 'Atasan & Gaun') },
    { id: 'bottoms', icon: 'tab_bottoms', label: tr('Quần & Váy', 'Bottoms', 'Bawahan') },
    { id: 'hair', icon: 'tab_hair', label: tr('Tóc & Da', 'Hair & Skin', 'Rambut & Kulit') },
    { id: 'hats', icon: 'tab_hats', label: tr('Nón & Đầu', 'Headwear', 'Topi & Mahkota') },
    { id: 'face', icon: 'tab_face', label: tr('Kính & Mặt', 'Eyewear', 'Kacamata') },
    { id: 'extra', icon: 'tab_extra', label: tr('Tạp Dề & Phụ Kiện', 'Apron & Extras', 'Celemek & Aksesori') },
    { id: 'shoes', icon: 'tab_shoes', label: tr('Giày Dép', 'Footwear', 'Sepatu') },
  ];

  const renderColorRow = (title: string, palette: string[], currentHex: string, onPick: (hex: string) => void) =>
    U('div', {
      style: {
        background: '#fff8ea',
        border: '2px solid #9e7448',
        borderRadius: '10px',
        padding: '9px 10px',
        marginTop: '10px',
        boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.8)',
      },
      children: [
        U('div', {
          style: {
            fontSize: '11.5px',
            fontWeight: 900,
            color: '#4a2d1b',
            marginBottom: '7px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '6px',
          },
          children: [
            U('span', {
              style: { display: 'inline-flex', alignItems: 'center', gap: '6px' },
              children: [renderThemePixelIcon(U, 'act_palette', 16), U('span', { children: title })],
            }),
            U('label', {
              style: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer',
                color: '#7a4b26',
                background: '#f5e6c8',
                border: '1.5px solid #9e7448',
                borderRadius: '7px',
                padding: '2px 6px',
              },
              children: [
                U('span', { children: tr('Tự chọn:', 'Custom:', 'Kustom:') }),
                U('input', {
                  type: 'color',
                  value: currentHex && currentHex.startsWith('#') ? currentHex : '#2f7a3a',
                  onInput: (ev: any) => onPick(ev.target.value),
                  style: { width: '20px', height: '20px', border: 'none', padding: 0, background: 'transparent', cursor: 'pointer' },
                }),
              ],
            }),
          ],
        }),
        U('div', {
          style: { display: 'flex', flexWrap: 'wrap', gap: '6px' },
          children: palette.map((hex) => {
            const active = (currentHex || '').toLowerCase() === hex.toLowerCase();
            return U('button', {
              type: 'button',
              onClick: () => onPick(hex),
              style: {
                width: '26px',
                height: '26px',
                borderRadius: '6px',
                background: hex,
                border: active ? '2.5px solid #2a1b18' : '2px solid rgba(42,27,24,0.35)',
                boxShadow: active ? '0 0 0 2px #f7c948, 0 2px 0 #2a1b18' : 'inset 0 2px 0 rgba(255,255,255,0.28)',
                cursor: 'pointer',
                transform: active ? 'translateY(-1px)' : 'none',
              },
              'aria-label': hex,
            });
          }),
        }),
      ],
    });

  const itemCardStyle = (selected: boolean) => ({
    position: 'relative' as const,
    display: 'flex',
    alignItems: 'center',
    gap: '9px',
    padding: '8px',
    borderRadius: '10px',
    border: selected ? '2.5px solid #2a1b18' : '2px solid #b58d60',
    background: selected
      ? 'linear-gradient(180deg, #fff8d6 0%, #ffe699 100%)'
      : 'linear-gradient(180deg, #fffdf8 0%, #faeed7 100%)',
    boxShadow: selected
      ? '0 3px 0 #2a1b18, inset 0 2px 0 rgba(255,255,255,0.85)'
      : '0 2px 0 rgba(74,45,27,0.28), inset 0 2px 0 rgba(255,255,255,0.9)',
    cursor: 'pointer',
    textAlign: 'left' as const,
    transition: 'transform 120ms ease',
  });

  const renderCheckMark = () =>
    U('span', {
      style: {
        position: 'absolute',
        top: '5px',
        right: '5px',
        width: '16px',
        height: '16px',
        borderRadius: '4px',
        background: '#2f7a3a',
        border: '1.5px solid #2a1b18',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      },
      children: renderThemePixelIcon(U, 'check', 11),
    });

  return U('div', {
    class: 'wardrobe-hub',
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      color: '#2b1d12',
      userSelect: 'none',
    },
    children: [
      // 1. Cozy Pixel-Art Boutique Dressing Room Stage
      U('div', {
        style: {
          background: 'linear-gradient(180deg, #8c562f 0%, #5c351c 100%)',
          border: '3px solid #2a1b18',
          borderRadius: '14px',
          padding: '7px',
          boxShadow: '0 4px 0 #2a1b18, inset 0 2px 0 rgba(255,224,160,0.35)',
        },
        children: [
          U('div', {
            style: {
              position: 'relative',
              borderRadius: '9px',
              overflow: 'hidden',
              border: '2.5px solid #2a1b18',
              background: '#fae8c8',
              boxShadow: 'inset 0 0 0 2px rgba(255,246,220,0.45)',
            },
            children: [
              U('canvas', {
                ref: stageCanvasRef,
                style: {
                  width: '100%',
                  height: 'auto',
                  maxHeight: '215px',
                  aspectRatio: '368 / 208',
                  display: 'block',
                  objectFit: 'cover',
                  imageRendering: 'pixelated',
                },
              }),
              // Live Pixel Portrait Frame (top-left)
              portraitSrc &&
                U('div', {
                  style: {
                    position: 'absolute',
                    top: '8px',
                    left: '8px',
                    width: '48px',
                    height: '48px',
                    borderRadius: '9px',
                    border: '2.5px solid #2a1b18',
                    background: '#fff8ea',
                    padding: '2px',
                    boxShadow: '0 3px 0 #2a1b18, inset 0 0 0 2px #d9a05b',
                    overflow: 'hidden',
                  },
                  title: tr('Ảnh đại diện', 'Portrait', 'Potret'),
                  children: U('img', {
                    src: portraitSrc,
                    alt: '',
                    style: { width: '100%', height: '100%', display: 'block', borderRadius: '5px', imageRendering: 'pixelated' },
                  }),
                }),
              // Crisp Pixel Direction Switcher docked at bottom
              U('div', {
                style: {
                  position: 'absolute',
                  bottom: '7px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 5px',
                  borderRadius: '9px',
                  background: 'rgba(42, 27, 24, 0.72)',
                  border: '1.5px solid #d9a05b',
                },
                children: (
                  [
                    ['front', 'dir_front', tr('Trước', 'Front', 'Depan')],
                    ['right', 'dir_right', tr('Phải', 'Right', 'Kanan')],
                    ['left', 'dir_left', tr('Trái', 'Left', 'Kiri')],
                    ['back', 'dir_back', tr('Sau', 'Back', 'Belakang')],
                  ] as const
                ).map(([dir, ic, lbl]) => {
                  const active = facing === dir;
                  return U('button', {
                    type: 'button',
                    onClick: () => {
                      H?.play?.('tap');
                      setFacing(dir);
                    },
                    style: {
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      padding: '3px 7px',
                      fontSize: '10.5px',
                      fontWeight: 900,
                      borderRadius: '6px',
                      border: '1.5px solid #2a1b18',
                      background: active ? '#f7c948' : '#fff6e0',
                      color: '#2a1b18',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    },
                    children: [renderThemePixelIcon(U, ic, 10), U('span', { children: lbl })],
                  });
                }),
              }),
            ],
          }),

          // 2. Essential Action Bar (Apron Toggle + Randomize + Default Reset — NO owner switcher)
          U('div', {
            style: {
              display: 'grid',
              gridTemplateColumns: '1.25fr 1fr auto',
              gap: '6px',
              marginTop: '7px',
            },
            children: [
              U('button', {
                type: 'button',
                onClick: () => applyDraftChange({ apronOn: !draft.apronOn }),
                style: {
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  minHeight: '38px',
                  padding: '6px 10px',
                  borderRadius: '9px',
                  border: '2px solid #2a1b18',
                  background: draft.apronOn
                    ? 'linear-gradient(180deg, #ffe57a 0%, #f5be36 100%)'
                    : 'linear-gradient(180deg, #fff9ec 0%, #edd9b5 100%)',
                  boxShadow: '0 3px 0 #2a1b18, inset 0 2px 0 rgba(255,255,255,0.65)',
                  fontSize: '11.5px',
                  fontWeight: 900,
                  color: '#2a1b18',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                },
                children: [
                  renderThemePixelIcon(U, 'act_apron', 18),
                  U('span', {
                    children: draft.apronOn
                      ? tr('Tạp dề: Bật', 'Apron: ON', 'Celemek: ON')
                      : tr('Tạp dề: Tắt', 'Apron: OFF', 'Celemek: OFF'),
                  }),
                ],
              }),
              U('button', {
                type: 'button',
                onClick: handleRandomize,
                style: {
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  minHeight: '38px',
                  padding: '6px 10px',
                  borderRadius: '9px',
                  border: '2px solid #2a1b18',
                  background: 'linear-gradient(180deg, #a6dcff 0%, #68b8f5 100%)',
                  boxShadow: '0 3px 0 #2a1b18, inset 0 2px 0 rgba(255,255,255,0.65)',
                  fontSize: '11.5px',
                  fontWeight: 900,
                  color: '#2a1b18',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                },
                children: [
                  renderThemePixelIcon(U, 'act_random', 18),
                  U('span', { children: tr('Phối ngẫu nhiên', 'Random', 'Acak') }),
                ],
              }),
              U('button', {
                type: 'button',
                onClick: handleResetDefault,
                style: {
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  minHeight: '38px',
                  padding: '6px 10px',
                  borderRadius: '9px',
                  border: '2px solid #2a1b18',
                  background: 'linear-gradient(180deg, #fff5e0 0%, #e5cda2 100%)',
                  boxShadow: '0 3px 0 #2a1b18, inset 0 2px 0 rgba(255,255,255,0.6)',
                  fontSize: '11.5px',
                  fontWeight: 900,
                  color: '#4a2d1b',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                },
                title: tr('Về đồ gốc của tiệm', 'Reset to default', 'Reset ke awal'),
                children: [
                  renderThemePixelIcon(U, 'act_reset', 16),
                  U('span', { children: tr('Đồ gốc', 'Default', 'Awal') }),
                ],
              }),
            ],
          }),
        ],
      }),

      // 3. Pixel-Icon Category Tabs Bar
      U('div', {
        style: {
          display: 'flex',
          gap: '6px',
          overflowX: 'auto',
          padding: '2px 1px 6px',
        },
        children: TABS.map((tItem) => {
          const active = tab === tItem.id;
          return U('button', {
            type: 'button',
            onClick: () => {
              H?.play?.('tap');
              setTab(tItem.id);
            },
            style: {
              flexShrink: 0,
              minHeight: '38px',
              padding: '6px 11px',
              borderRadius: '10px',
              border: '2px solid #2a1b18',
              background: active
                ? 'linear-gradient(180deg, #ffe57a 0%, #f5be36 100%)'
                : 'linear-gradient(180deg, #fffaf0 0%, #f0dec0 100%)',
              color: '#2a1b18',
              fontSize: '12px',
              fontWeight: 900,
              cursor: 'pointer',
              boxShadow: active
                ? '0 3px 0 #2a1b18, inset 0 2px 0 rgba(255,255,255,0.75)'
                : '0 2px 0 rgba(42,27,24,0.35), inset 0 2px 0 rgba(255,255,255,0.85)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
            },
            children: [renderThemePixelIcon(U, tItem.icon, 18), U('span', { children: tItem.label })],
          });
        }),
      }),

      // 4. Boutique Closet Shelf Panel (Pixel Item Grid + Pixel Swatches)
      U('div', {
        style: {
          background: 'linear-gradient(180deg, #f3dfc0 0%, #e8ce9f 100%)',
          border: '2.5px solid #2a1b18',
          borderRadius: '13px',
          padding: '10px',
          maxHeight: props.embedded ? '360px' : '380px',
          overflowY: 'auto',
          boxShadow: 'inset 0 2px 0 rgba(255,248,230,0.7), 0 3px 0 #4a2d1b',
        },
        children: [
          // TAB 1: PRESETS (Full Outfit Sets)
          tab === 'presets' &&
            U('div', {
              style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(158px, 1fr))', gap: '8px' },
              children: OUTFIT_PRESETS.map((p) => {
                const selected = draft.presetId === p.id;
                const sample = p.apply(activeOwner, draft);
                return U('button', {
                  type: 'button',
                  onClick: () => {
                    const patch = p.apply(activeOwner, draft);
                    applyDraftChange({ ...patch, presetId: p.id }, p.id !== 'default_shop');
                    G?.(
                      tr(`Đã mặc bộ "${p.vi}"!`, `Equipped "${p.en}"!`, `Memakai "${p.idLang}"!`),
                      'good',
                      1800,
                    );
                  },
                  style: itemCardStyle(selected),
                  children: [
                    renderPixelCardThumb(
                      U,
                      'presets',
                      p.id,
                      sample.topColor || p.badgeColor,
                      sample.topSubColor || '#f7c948',
                      selected,
                    ),
                    U('div', {
                      style: { flex: 1, minWidth: 0, paddingRight: selected ? '16px' : '0' },
                      children: [
                        U('div', {
                          style: { fontSize: '12px', fontWeight: 900, color: '#2b1d12', lineHeight: 1.2 },
                          children: tr(p.vi, p.en, p.idLang),
                        }),
                        U('div', {
                          style: { fontSize: '10.5px', color: '#6b4e35', marginTop: '3px', lineHeight: 1.25 },
                          children: tr(p.descVi, p.descEn, p.descId),
                        }),
                      ],
                    }),
                    selected && renderCheckMark(),
                  ],
                });
              }),
            }),

          // TAB 2: TOPS & DRESSES
          tab === 'tops' &&
            U('div', {
              children: [
                U('div', {
                  style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(144px, 1fr))', gap: '8px' },
                  children: TOP_CATALOG.map((item) => {
                    const selected = draft.top === item.baseTop && (draft.hdTopStyle || 'none') === item.hdTopStyle;
                    return U('button', {
                      type: 'button',
                      onClick: () =>
                        applyDraftChange({
                          presetId: 'custom',
                          top: item.baseTop,
                          hdTopStyle: item.hdTopStyle,
                          ...(item.defaultColor ? { topColor: item.defaultColor } : {}),
                          ...(item.defaultSub ? { topSubColor: item.defaultSub } : {}),
                          ...(item.hdTopStyle !== 'none' ? { apronOn: false } : {}),
                        }),
                      style: itemCardStyle(selected),
                      children: [
                        renderPixelCardThumb(
                          U,
                          'tops',
                          item.id,
                          selected ? draft.topColor : item.defaultColor || draft.topColor,
                          selected ? draft.topSubColor : item.defaultSub || draft.topSubColor,
                          selected,
                        ),
                        U('span', {
                          style: { fontSize: '11.5px', fontWeight: 800, color: '#2b1d12', lineHeight: 1.2, paddingRight: selected ? '16px' : '0' },
                          children: tr(item.vi, item.en, item.idLang),
                        }),
                        selected && renderCheckMark(),
                      ],
                    });
                  }),
                }),
                renderColorRow(
                  tr('Màu áo / đầm chính', 'Primary Garment Color', 'Warna Utama Baju'),
                  CLOTH_COLORS,
                  draft.topColor,
                  (hex) => applyDraftChange({ presetId: 'custom', topColor: hex }),
                ),
                renderColorRow(
                  tr('Màu họa tiết / cà vạt / viền thêu', 'Accent / Embroidery / Tie Color', 'Warna Aksen / Dasi'),
                  ACC_COLORS,
                  draft.topSubColor || '#f7c948',
                  (hex) => applyDraftChange({ presetId: 'custom', topSubColor: hex }),
                ),
              ],
            }),

          // TAB 3: BOTTOMS & SKIRTS
          tab === 'bottoms' &&
            U('div', {
              children: [
                U('div', {
                  style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))', gap: '8px' },
                  children: BOTTOM_CATALOG.map((item) => {
                    const selected = draft.bottom === item.id;
                    return U('button', {
                      type: 'button',
                      onClick: () =>
                        applyDraftChange({
                          presetId: 'custom',
                          bottom: item.id,
                          ...(draft.top === 'dress' && draft.hdTopStyle !== 'aodai' ? { top: 'shirt' } : {}),
                        }),
                      style: itemCardStyle(selected),
                      children: [
                        renderPixelCardThumb(U, 'bottoms', item.id, draft.bottomColor, '#f7c948', selected),
                        U('span', {
                          style: { fontSize: '11.5px', fontWeight: 800, color: '#2b1d12', lineHeight: 1.2, paddingRight: selected ? '16px' : '0' },
                          children: tr(item.vi, item.en, item.idLang),
                        }),
                        selected && renderCheckMark(),
                      ],
                    });
                  }),
                }),
                renderColorRow(
                  tr('Màu quần / chân váy', 'Bottom / Skirt Color', 'Warna Celana / Rok'),
                  BOTTOM_COLORS,
                  draft.bottomColor,
                  (hex) => applyDraftChange({ presetId: 'custom', bottomColor: hex }),
                ),
              ],
            }),

          // TAB 4: HAIRSTYLES, HAIR DYE & SKIN TONE
          tab === 'hair' &&
            U('div', {
              children: [
                U('div', {
                  style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))', gap: '8px' },
                  children: HAIR_CATALOG.map((item) => {
                    const selected = draft.hair === item.id;
                    const hairCol = item.id.startsWith('gray_') ? '#d8d4ce' : draft.hairColor;
                    return U('button', {
                      type: 'button',
                      onClick: () => applyDraftChange({ presetId: 'custom', hair: item.id }),
                      style: itemCardStyle(selected),
                      children: [
                        renderPixelCardThumb(U, 'hair', item.id, hairCol, '#f7c948', selected),
                        U('span', {
                          style: { fontSize: '11.5px', fontWeight: 800, color: '#2b1d12', lineHeight: 1.2, paddingRight: selected ? '16px' : '0' },
                          children: tr(item.vi, item.en, item.idLang),
                        }),
                        selected && renderCheckMark(),
                      ],
                    });
                  }),
                }),
                renderColorRow(
                  tr('Màu nhuộm tóc', 'Hair Dye Color', 'Warna Rambut'),
                  HAIR_COLORS,
                  draft.hairColor,
                  (hex) => applyDraftChange({ presetId: 'custom', hairColor: hex }),
                ),
                U('div', {
                  style: {
                    background: '#fff8ea',
                    border: '2px solid #9e7448',
                    borderRadius: '10px',
                    padding: '9px 10px',
                    marginTop: '10px',
                  },
                  children: [
                    U('div', {
                      style: {
                        fontSize: '11.5px',
                        fontWeight: 900,
                        color: '#4a2d1b',
                        marginBottom: '7px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      },
                      children: [
                        renderThemePixelIcon(U, 'act_palette', 16),
                        U('span', { children: tr('Màu da nhân vật', 'Skin Tone', 'Warna Kulit') }),
                      ],
                    }),
                    U('div', {
                      style: { display: 'flex', flexWrap: 'wrap', gap: '6px' },
                      children: SKIN_PALETTE.map((sk) => {
                        const active = (draft.skin || '').toLowerCase() === sk.hex.toLowerCase();
                        return U('button', {
                          type: 'button',
                          onClick: () => applyDraftChange({ presetId: 'custom', skin: sk.hex }),
                          style: {
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '5px 8px',
                            borderRadius: '7px',
                            border: active ? '2px solid #2a1b18' : '1.5px solid #b58d60',
                            background: active ? '#ffe89e' : '#ffffff',
                            boxShadow: active ? '0 2px 0 #2a1b18' : 'none',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer',
                          },
                          children: [
                            U('span', {
                              style: {
                                width: '15px',
                                height: '15px',
                                borderRadius: '4px',
                                background: sk.hex,
                                border: '1.5px solid #2a1b18',
                                display: 'inline-block',
                              },
                            }),
                            U('span', { children: tr(sk.vi, sk.en, sk.id) }),
                          ],
                        });
                      }),
                    }),
                  ],
                }),
              ],
            }),

          // TAB 5: HATS & HEADWEAR
          tab === 'hats' &&
            U('div', {
              children: [
                U('div', {
                  style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(144px, 1fr))', gap: '8px' },
                  children: HAT_CATALOG.map((item) => {
                    const selected =
                      item.id === 'none'
                        ? draft.hat === 'none' && (!draft.hdHat || draft.hdHat === 'none')
                        : item.hdHat !== 'none'
                        ? draft.hdHat === item.hdHat
                        : draft.hat === item.baseHat && (!draft.hdHat || draft.hdHat === 'none');
                    const col = item.hdHat !== 'none' ? draft.hdHatColor : draft.hatColor;
                    return U('button', {
                      type: 'button',
                      onClick: () =>
                        applyDraftChange({
                          presetId: 'custom',
                          hat: item.baseHat,
                          hdHat: item.hdHat,
                          ...(item.defaultColor
                            ? { hatColor: item.defaultColor, hdHatColor: item.defaultColor }
                            : {}),
                        }),
                      style: itemCardStyle(selected),
                      children: [
                        renderPixelCardThumb(U, 'hats', item.id, selected ? col : item.defaultColor || col, '#f7c948', selected),
                        U('span', {
                          style: { fontSize: '11.5px', fontWeight: 800, color: '#2b1d12', lineHeight: 1.2, paddingRight: selected ? '16px' : '0' },
                          children: tr(item.vi, item.en, item.idLang),
                        }),
                        selected && renderCheckMark(),
                      ],
                    });
                  }),
                }),
                renderColorRow(
                  tr('Màu nón / phụ kiện đầu', 'Headwear Color', 'Warna Topi / Mahkota'),
                  ACC_COLORS,
                  draft.hdHat && draft.hdHat !== 'none' ? draft.hdHatColor : draft.hatColor,
                  (hex) => applyDraftChange({ presetId: 'custom', hatColor: hex, hdHatColor: hex }),
                ),
              ],
            }),

          // TAB 6: EYEWEAR & FACE ACCESSORIES
          tab === 'face' &&
            U('div', {
              children: [
                U('div', {
                  style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(144px, 1fr))', gap: '8px' },
                  children: FACE_CATALOG.map((item) => {
                    const selected = (draft.hdFace || 'none') === item.id;
                    return U('button', {
                      type: 'button',
                      onClick: () =>
                        applyDraftChange({
                          presetId: 'custom',
                          hdFace: item.id,
                          hdFaceColor: item.defaultColor || draft.hdFaceColor,
                        }),
                      style: itemCardStyle(selected),
                      children: [
                        renderPixelCardThumb(U, 'face', item.id, selected ? draft.hdFaceColor : item.defaultColor, '#f7c948', selected),
                        U('span', {
                          style: { fontSize: '11.5px', fontWeight: 800, color: '#2b1d12', lineHeight: 1.2, paddingRight: selected ? '16px' : '0' },
                          children: tr(item.vi, item.en, item.idLang),
                        }),
                        selected && renderCheckMark(),
                      ],
                    });
                  }),
                }),
                renderColorRow(
                  tr('Màu gọng kính / phụ kiện mặt', 'Frame / Face Accessory Color', 'Warna Bingkai Kacamata'),
                  ACC_COLORS,
                  draft.hdFaceColor,
                  (hex) => applyDraftChange({ presetId: 'custom', hdFaceColor: hex }),
                ),
              ],
            }),

          // TAB 7: APRON, NECK, WINGS & HANDHELD ACCESSORIES
          tab === 'extra' &&
            U('div', {
              children: [
                // Apron Toggle + Apron Color Section
                U('div', {
                  style: {
                    background: '#fff8ea',
                    border: '2px solid #9e7448',
                    borderRadius: '10px',
                    padding: '9px 10px',
                    marginBottom: '10px',
                    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.8)',
                  },
                  children: [
                    U('div', {
                      style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' },
                      children: [
                        U('div', {
                          style: { display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 },
                          children: [
                            renderThemePixelIcon(U, 'act_apron', 24),
                            U('div', {
                              children: [
                                U('div', {
                                  style: { fontSize: '12px', fontWeight: 900, color: '#2b1d12' },
                                  children: tr('Tạp Dề Chủ Tiệm', 'Shopkeeper Apron', 'Celemek Pemilik Toko'),
                                }),
                                U('div', {
                                  style: { fontSize: '10.5px', color: '#6b4e35' },
                                  children: tr(
                                    'Bật/tắt hoặc đổi màu tạp dề tiệm trái cây',
                                    'Toggle apron on/off or dye your shop apron',
                                    'Nyalakan/matikan celemek atau ubah warnanya',
                                  ),
                                }),
                              ],
                            }),
                          ],
                        }),
                        U('button', {
                          type: 'button',
                          onClick: () => applyDraftChange({ apronOn: !draft.apronOn }),
                          style: {
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '2px solid #2a1b18',
                            background: draft.apronOn ? '#9be58c' : '#eddcc0',
                            boxShadow: '0 2px 0 #2a1b18',
                            fontSize: '11.5px',
                            fontWeight: 900,
                            color: '#2a1b18',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          },
                          children: [
                            draft.apronOn && renderThemePixelIcon(U, 'check', 13),
                            U('span', { children: draft.apronOn ? tr('Đang Bật', 'ON', 'Aktif') : tr('Đang Tắt', 'OFF', 'Mati') }),
                          ],
                        }),
                      ],
                    }),
                    draft.apronOn &&
                      renderColorRow(
                        tr('Màu tạp dề tiệm', 'Apron Color', 'Warna Celemek'),
                        ACC_COLORS,
                        draft.apronColor,
                        (hex) => applyDraftChange({ apronColor: hex }),
                      ),
                  ],
                }),

                // Extra Accessories Grid
                U('div', {
                  style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))', gap: '8px' },
                  children: EXTRA_CATALOG.map((item) => {
                    const selected = (draft.hdExtra || 'none') === item.id;
                    return U('button', {
                      type: 'button',
                      onClick: () =>
                        applyDraftChange({
                          presetId: 'custom',
                          hdExtra: item.id,
                          hdExtraColor: item.defaultColor || draft.hdExtraColor,
                        }),
                      style: itemCardStyle(selected),
                      children: [
                        renderPixelCardThumb(U, 'extra', item.id, selected ? draft.hdExtraColor : item.defaultColor, '#f7c948', selected),
                        U('span', {
                          style: { fontSize: '11.5px', fontWeight: 800, color: '#2b1d12', lineHeight: 1.2, paddingRight: selected ? '16px' : '0' },
                          children: tr(item.vi, item.en, item.idLang),
                        }),
                        selected && renderCheckMark(),
                      ],
                    });
                  }),
                }),
                renderColorRow(
                  tr('Màu phụ kiện / khăn / túi / cánh', 'Accessory Color', 'Warna Aksesori'),
                  ACC_COLORS,
                  draft.hdExtraColor,
                  (hex) => applyDraftChange({ presetId: 'custom', hdExtraColor: hex }),
                ),
              ],
            }),

          // TAB 8: SHOES
          tab === 'shoes' &&
            U('div', {
              children: [
                U('div', {
                  style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(152px, 1fr))', gap: '8px' },
                  children: SHOE_CATALOG.map((item) => {
                    const selected = draft.shoes === item.id;
                    return U('button', {
                      type: 'button',
                      onClick: () =>
                        applyDraftChange({
                          presetId: 'custom',
                          shoes: item.id,
                          shoeColor: item.defaultColor || draft.shoeColor,
                        }),
                      style: itemCardStyle(selected),
                      children: [
                        renderPixelCardThumb(U, 'shoes', item.id, selected ? draft.shoeColor : item.defaultColor, '#f7c948', selected),
                        U('span', {
                          style: { fontSize: '11.5px', fontWeight: 800, color: '#2b1d12', lineHeight: 1.2, paddingRight: selected ? '16px' : '0' },
                          children: tr(item.vi, item.en, item.idLang),
                        }),
                        selected && renderCheckMark(),
                      ],
                    });
                  }),
                }),
                renderColorRow(
                  tr('Màu giày dép', 'Footwear Color', 'Warna Sepatu'),
                  SHOE_COLORS,
                  draft.shoeColor,
                  (hex) => applyDraftChange({ presetId: 'custom', shoeColor: hex }),
                ),
              ],
            }),
        ],
      }),
    ],
  });
}

// Register global bridge on window.__TTC_WARDROBE
if (typeof window !== 'undefined') {
  window.__TTC_WARDROBE = {
    getRev: () => wardrobeRev,
    subscribe: (fn: () => void) => {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
    open: openWardrobeModal,
    close: closeWardrobeModal,
    subscribeModal: (fn: (v: boolean) => void) => {
      modalSubs.add(fn);
      return () => modalSubs.delete(fn);
    },
    isModalOpen: () => modalOpenState,
    onAccountReset: resetWardrobeOnAccountChange,
    applyWardrobe: (ownerKey: string, baseAppearance: any, customOverride?: any) =>
      buildAppearanceFromWardrobe(ownerKey, baseAppearance, customOverride),
    enhanceSpriteCanvas,
    enhancePortraitCanvas,
    renderWardrobeIcon: (U: any, size = 18) => renderThemePixelIcon(U, 'wardrobe', size),
    renderWardrobePanel: (props: any, ctx: any) => renderWardrobeContent({ ...props, embedded: true }, ctx),
    renderWardrobeModal: (props: any, ctx: any) => {
      const { U, kB, wa } = ctx;
      const lang = typeof wa === 'function' ? wa() : 'vi';
      const titleText =
        lang === 'en'
          ? 'Shopkeeper Dressing Room'
          : lang === 'id'
          ? 'Ruang Ganti Pemilik Toko'
          : 'Phòng Thay Đồ Chủ Tiệm';
      const title = U('span', {
        style: { display: 'inline-flex', alignItems: 'center', gap: '7px' },
        children: [renderThemePixelIcon(U, 'wardrobe', 22), U('span', { children: titleText })],
      });
      if (!props.open) return null;
      if (kB) {
        return U(kB, {
          open: true,
          height: 'tall',
          title,
          onClose: props.onClose,
          class: 'panel-sheet wardrobe-sheet',
          children: renderWardrobeContent({ onClose: props.onClose, embedded: false }, ctx),
        });
      }
      return renderWardrobeContent({ onClose: props.onClose, embedded: false }, ctx);
    },
  };
}
