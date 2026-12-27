// ============================================================================
// BLOCK PUZZLE PROMO BANNER — PURE LOGIC & COPY
// ============================================================================

export type PromoLang = 'vi' | 'en' | 'id';

export const BLOCK_PUZZLE_URL = 'https://block-puzzle.onlinevn.workers.dev';
export const BLOCK_PUZZLE_STORAGE_KEY = 'ttc_promo_block_puzzle_v1';

export interface PromoCopy {
  kicker: string;
  titleFirst: string;
  titleSecond: string;
  subtitle: string;
  warningText: string;
  playNow: string;
  skip: string;
  regionLabel: string;
  iconAlt: string;
}

export interface PromoVisibilityInput {
  inShop: boolean;
  hasBlockingOverlay: boolean;
  dismissed: boolean;
}

export function normalizePromoLang(raw?: string | null): PromoLang {
  const s = String(raw || '').trim().toLowerCase();
  if (s.startsWith('en')) return 'en';
  if (s.startsWith('id')) return 'id';
  return 'vi';
}

export function getBlockPuzzlePromoCopy(lang: PromoLang): PromoCopy {
  if (lang === 'en') {
    return {
      kicker: 'New game',
      titleFirst: 'Block',
      titleSecond: 'Puzzle',
      subtitle: 'Fit blocks into the wooden tray, slice extras & challenge your mind.',
      warningText: 'Warning: This game contains violent elements.',
      playNow: 'Play now',
      skip: 'Skip',
      regionLabel: 'New game introduction: Block Puzzle',
      iconAlt: 'Block Puzzle colorful wooden tray blocks',
    };
  }
  if (lang === 'id') {
    return {
      kicker: 'Game baru',
      titleFirst: 'Block',
      titleSecond: 'Puzzle',
      subtitle: 'Susun balok ke baki kayu, potong sisanya & uji logika.',
      warningText: 'Peringatan: Game ini mengandung unsur kekerasan.',
      playNow: 'Main sekarang',
      skip: 'Lewati',
      regionLabel: 'Perkenalan game baru: Block Puzzle',
      iconAlt: 'Ikon balok warna-warni Block Puzzle',
    };
  }
  return {
    kicker: 'Trò chơi mới',
    titleFirst: 'Block',
    titleSecond: 'Puzzle',
    subtitle: 'Xếp khối vào khay gỗ, cắt mảnh thừa & thử thách trí óc.',
    warningText: 'Cảnh báo: Trò chơi có yếu tố bạo lực.',
    playNow: 'Chơi ngay',
    skip: 'Bỏ qua',
    regionLabel: 'Giới thiệu trò chơi mới: Block Puzzle',
    iconAlt: 'Minh họa các khối gỗ màu sắc của Block Puzzle',
  };
}

export function shouldShowBlockPuzzlePromo(input: PromoVisibilityInput): boolean {
  if (!input.inShop) return false;
  if (input.hasBlockingOverlay) return false;
  if (input.dismissed) return false;
  return true;
}

export function isDismissedFlag(raw?: string | null): boolean {
  return raw === '1' || raw === 'true';
}
