import type { AdminClawbackResult, AdminInspectResult } from './workerApi';
import {
  buildDefaultClawbackNoticeText,
  estimateClawbackMoneyBreakdown,
  formatClawbackInputDigits,
  MAX_CLAWBACK_FRUIT,
  MAX_CLAWBACK_MONEY,
  sanitizeClawbackAmounts,
  type ClawbackMoneySource,
} from './adminClawbackLogic';

interface ClawbackUiState {
  uid: string;
  open: boolean;
  deductFruitStr: string;
  deductMoneyStr: string;
  moneySource: ClawbackMoneySource;
  sendNotice: boolean;
  senderName: string;
  noticeMessage: string;
  customNoticeTouched: boolean;
  confirmStep: boolean;
  pendingOpId: string;
  busy: boolean;
  error: string;
  lastResult: AdminClawbackResult | null;
}

const clawbackUi: ClawbackUiState = {
  uid: '',
  open: false,
  deductFruitStr: '',
  deductMoneyStr: '',
  moneySource: 'cash_only',
  sendNotice: true,
  senderName: 'Ban Quản Trị',
  noticeMessage: '',
  customNoticeTouched: false,
  confirmStep: false,
  pendingOpId: '',
  busy: false,
  error: '',
  lastResult: null,
};

function syncClawbackUid(uid: string) {
  if (clawbackUi.uid !== uid) {
    clawbackUi.uid = uid;
    clawbackUi.open = false;
    clawbackUi.deductFruitStr = '';
    clawbackUi.deductMoneyStr = '';
    clawbackUi.moneySource = 'cash_only';
    clawbackUi.sendNotice = true;
    clawbackUi.senderName = 'Ban Quản Trị';
    clawbackUi.noticeMessage = '';
    clawbackUi.customNoticeTouched = false;
    clawbackUi.confirmStep = false;
    clawbackUi.pendingOpId = '';
    clawbackUi.busy = false;
    clawbackUi.error = '';
    clawbackUi.lastResult = null;
  }
}

function renderClawbackMoneySourceSelector(args: {
  U: any;
  H: { play: (id: string) => void };
  P: (n: number) => string;
  value: ClawbackMoneySource;
  busy: boolean;
  bankAmount?: number;
  onChange: (next: ClawbackMoneySource) => void;
}) {
  const { U, H, P, value, busy, bankAmount, onChange } = args;
  const options: Array<{ id: ClawbackMoneySource; label: string; bg: string; color: string }> = [
    { id: 'cash_only', label: '💵 Chỉ tiền mặt', bg: '#dcfce7', color: '#14532d' },
    { id: 'bank_only', label: '🏦 Chỉ ngân hàng', bg: '#dbeafe', color: '#1e3a8a' },
    { id: 'cash_then_bank', label: '💵+🏦 Mặt + NH', bg: '#fef3c7', color: '#78350f' },
  ];
  const hint =
    value === 'bank_only'
      ? `Chỉ trừ trực tiếp vào sổ gửi tiết kiệm ngân hàng${typeof bankAmount === 'number' ? ` (${P(bankAmount)})` : ''}, giữ nguyên 100% tiền mặt của tiệm.`
      : value === 'cash_then_bank'
        ? `Trừ tiền mặt trước; nếu tiền mặt không đủ sẽ tự trừ tiếp vào tiền gửi ngân hàng${typeof bankAmount === 'number' ? ` (${P(bankAmount)})` : ''}.`
        : 'Chỉ trừ tiền mặt của tiệm, giữ nguyên toàn bộ tiền gửi tiết kiệm ngân hàng.';

  return U('div', {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
      background: '#faf5eb',
      border: '1.5px solid #d6c5ab',
      borderRadius: '8px',
      padding: '6px 7px',
    },
    children: [
      U('div', {
        style: { fontSize: '10.5px', fontWeight: 900, color: '#4b3828' },
        children: 'Nguồn trừ tiền:',
      }),
      U('div', {
        style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' },
        children: options.map((opt) => {
          const active = value === opt.id;
          return U('button', {
            key: opt.id,
            type: 'button',
            disabled: busy,
            onClick: () => {
              if (busy || value === opt.id) return;
              H.play('tap');
              onChange(opt.id);
            },
            style: {
              padding: '5px 4px',
              borderRadius: '7px',
              border: active ? '2px solid #2b1d16' : '1.5px solid rgba(43,29,22,0.25)',
              background: active ? opt.bg : '#ffffff',
              color: active ? opt.color : '#574636',
              fontSize: '10.4px',
              fontWeight: 900,
              cursor: busy ? 'not-allowed' : 'pointer',
              textAlign: 'center',
              whiteSpace: 'nowrap',
              boxShadow: active ? '0 1px 0 #2b1d16' : 'none',
            },
            children: opt.label,
          });
        }),
      }),
      U('div', {
        style: { fontSize: '10.2px', fontWeight: 700, color: '#6b5744', lineHeight: 1.35 },
        children: hint,
      }),
    ],
  });
}

function parseNumericInput(raw: string): number {
  const cleaned = String(raw || '').replace(/[^\d]/g, '');
  if (!cleaned) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export interface AdminInspectTabState {
  query: string;
  setQuery: (v: string) => void;
  loading: boolean;
  result: AdminInspectResult | null;
  error: string;
  viewMode: 'summary' | 'raw';
  setViewMode: (m: 'summary' | 'raw') => void;
  rawSection: string;
  setRawSection: (s: string) => void;
  rawFilter: string;
  setRawFilter: (s: string) => void;
  onSearch: (overrideQuery?: string) => void;
  onCopy: (text: string, label: string) => void;
  onToggleHide: (uid: string, hide: boolean) => void;
  onToggleBan: (uid: string, ban: boolean) => void;
  onSendMailToUid: (uid: string) => void;
}

export interface AdminInspectRenderArgs {
  U: any;
  W: any;
  C: any;
  P: (n: number) => string;
  H: { play: (id: string) => void };
  cloud: any;
  state: AdminInspectTabState;
}

function fmtTime(ms: any): string {
  const n = Number(ms) || 0;
  if (n <= 0) return 'Chưa có';
  try {
    return new Date(n).toLocaleString('vi-VN');
  } catch {
    return String(n);
  }
}

function fmtDuration(secRaw: any): string {
  const sec = Math.max(0, Math.floor(Number(secRaw) || 0));
  if (sec <= 0) return '0 phút';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h} giờ ${m} phút`;
  return `${m} phút ${sec % 60} giây`;
}

function fmtNum(n: any): string {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  return Math.round(v).toLocaleString('vi-VN');
}

function fmtFrac(n: any): string {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return '0';
  return (Math.round(v * 100) / 100).toLocaleString('vi-VN');
}

const PET_NAME_MAP: Record<string, string> = {
  cat: 'Mèo Mướp',
  meo_muop: 'Mèo Mướp',
  shiba: 'Bé Shiba',
};

const UNIT_NAME_MAP: Record<string, string> = {
  main: 'Tiệm chính',
  branch2: 'Chi nhánh 2',
  xuong: 'Xưởng chế biến',
  vua: 'Vựa trái cây đêm',
};

const DISTRICT_NAME_MAP: Record<string, string> = {
  q1: 'Quận 1 (Mặt tiền trung tâm)',
  q10: 'Quận 10 (Khu sinh viên)',
  q5: 'Quận 5 (Phố chợ sầm uất)',
};

const SHOP_EQUIP_NAME_MAP: Record<string, string> = {
  dao_got_xin: 'Dao gọt xịn',
  dao_chef: 'Dao Chef Nhật',
  may_cat_trai_cay: 'Máy cắt trái cây',
  may_xay_sinh_to: 'Máy xay sinh tố',
  may_xay_cong_nghiep: 'Máy xay công nghiệp',
  may_ep_cham: 'Máy ép chậm',
  may_ep_cong_suat_lon: 'Máy ép công suất lớn',
  tu_mat_trung_bay: 'Tủ mát trưng bày',
  tu_mat_doi: 'Tủ mát đôi',
  quay_topping: 'Quầy Topping',
  bang_hieu_den_led: 'Bảng hiệu đèn LED',
  loa_keo_quang_cao: 'Loa kéo quảng cáo',
  quat_hoi_nuoc: 'Quạt hơi nước',
  may_lanh: 'Máy lạnh',
  may_bao_da: 'Máy bào đá',
  may_bao_da_tu_dong: 'Máy bào đá tự động',
  may_lam_kem_dua: 'Máy làm kem dừa',
  may_say_trai_cay: 'Máy sấy trái cây',
  may_ep_mia: 'Máy ép mía',
  may_ep_mia_sieu_toc: 'Máy ép mía siêu tốc',
  may_pos_tinh_tien: 'Máy POS tính tiền',
  may_in_tem_dan: 'Máy in tem dán',
  may_dong_nap_ly: 'Máy đóng nắp ly',
  xe_day_giao_hang: 'Xe đẩy giao hàng',
  bo_ban_ghe_go: 'Bộ bàn ghế gỗ',
  bo_ban_ghe_sofa: 'Bộ bàn ghế Sofa',
  dan_den_trang_tri: 'Dàn đèn trang trí',
  cay_xanh_phong_thuy: 'Cây xanh phong thủy',
  camera_an_ninh: 'Camera an ninh',
  wifi_mien_phi: 'Wifi miễn phí',
};

const VUA_EQUIP_NAME_MAP: Record<string, string> = {
  kho_lanh: 'Kho mát bảo quản (8M)',
  tu_dong_1_tan: 'Tủ đông 1 tấn (26M)',
  kho_dong_2_tan: 'Kho đông 2 tấn (58M)',
  xe_tai_nho: 'Xe tải nhỏ giao sỉ (15M)',
  can_tu_dong: 'Cân điện tử tự động (6M)',
};

const XUONG_MACHINE_NAME_MAP: Record<string, string> = {
  noi_say_thu_cong: 'Nồi sấy thủ công',
  may_say_cong_nghiep: 'Máy sấy công nghiệp',
  day_chuyen_say_4_tang: 'Dây chuyền sấy 4 tầng',
  may_say_thang_hoa: 'Máy sấy thăng hoa',
  noi_nau_mut_dong: 'Nồi nấu mứt đồng',
  noi_co_dac_chan_khong: 'Nồi cô đặc chân không',
  day_chuyen_mut_tu_dong: 'Dây chuyền mứt tự động',
  he_thong_co_dac_khep_kin: 'Hệ thống cô đặc khép kín',
  may_ep_truc_vit: 'Máy ép trục vít',
  day_chuyen_thanh_trung_uht: 'Dây chuyền thanh trùng UHT',
  he_thong_chiet_rot_vo_trung: 'Hệ thống chiết rót vô trùng',
  day_chuyen_nuoc_ep_xuat_khau: 'Dây chuyền nước ép xuất khẩu',
  ban_dong_goi_ban_tu_dong: 'Bàn đóng gói bán tự động',
  may_hut_chan_khong: 'Máy hút chân không',
  day_chuyen_dong_goi_tu_dong: 'Dây chuyền đóng gói tự động',
  he_thong_dong_thung_robot: 'Hệ thống đóng thùng Robot',
  kho_mat_bao_quan: 'Kho mát bảo quản xưởng',
  kho_lanh_cong_nghiep: 'Kho lạnh công nghiệp',
  xe_tai_lanh: 'Đội xe tải lạnh phân phối',
};

const PORT_EQUIP_NAME_MAP: Record<string, string> = {
  cau_cang: 'Cầu cảng đón tàu',
  can_cau: 'Cần cẩu bốc xếp',
  kho_lanh: 'Kho lạnh cảng',
  kiem_dich: 'Trạm kiểm dịch',
  xe_nang: 'Đội xe nâng',
};

const MOM_GOAL_NAME_MAP: Record<string, string> = {
  tra_tien_ma: 'Trả lại tiền vốn cho Má (10M)',
  sua_nha_cho_ma: 'Sửa lại mái nhà dưới quê (35M)',
  xe_cho_ma: 'Mua xe tay ga cho Má đi chợ (45M)',
  dua_ma_di_da_lat: 'Đưa Má đi Đà Lạt nghỉ dưỡng (25M)',
  ve_que_lam_gio: 'Về quê làm đám giỗ lớn (60M)',
};

const ORCHARD_NAME_MAP: Record<string, string> = {
  cai_be: 'Vườn Xoài Cát Cái Bè',
  ben_tre: 'Vườn Dừa Xiêm Bến Tre',
  vinh_long: 'Vườn Bưởi Năm Roi Vĩnh Long',
  lai_vung: 'Vườn Quýt Hồng Lai Vung',
  long_khanh: 'Vườn Chôm Chôm Long Khánh',
  cai_mon: 'Vườn Sầu Riêng Cái Mơn',
  da_lat: 'Vườn Dâu Tây Đà Lạt',
  phan_thiet: 'Vườn Thanh Long Phan Thiết',
};

const GENERATOR_NAME_MAP: Record<string, string> = {
  gen_mini: 'Máy phát điện Mini (4.5M)',
  gen_2kw: 'Máy phát điện 2kW (4.5M)',
  gen_5kw: 'Máy phát điện 5kW (14M)',
  gen_ind: 'Máy phát công nghiệp 15kW (38M)',
  gen_15kw: 'Máy phát công nghiệp 15kW (38M)',
  gen_solar: 'Hệ thống điện mặt trời + Pin lưu trữ (95M)',
};

const RING_NAME_MAP: Record<string, string> = {
  ring_co_la: 'Nhẫn Cỏ Lá (500K)',
  ring_bac: 'Nhẫn Bạc Ánh Trăng (2.5M)',
  ring_vang: 'Nhẫn Vàng Sơn Thủy (12M)',
  ring_kim_cuong: 'Nhẫn Kim Cương Vĩnh Cửu (68M)',
  ring_phuong_hoang: 'Nhẫn Phượng Hoàng Lửa (250M)',
};

const FRUIT_NAME_MAP: Record<string, string> = {
  dua_hau: 'Dưa hấu',
  xoai: 'Xoài',
  oi: 'Ổi',
  coc: 'Cóc',
  thom: 'Thơm (Dứa)',
  chuoi: 'Chuối',
  cam: 'Cam',
  buoi: 'Bưởi',
  thanh_long: 'Thanh long',
  nhan: 'Nhãn',
  vai: 'Vải',
  chom_chom: 'Chôm chôm',
  mang_cut: 'Măng cụt',
  sau_rieng: 'Sầu riêng',
  dau_tay: 'Dâu tây',
  bo: 'Bơ',
  dua_xiem: 'Dừa xiêm',
  mit: 'Mít',
  vua_sua: 'Vú sữa',
  vu_sua: 'Vú sữa',
  nho: 'Nho',
  tao: 'Táo',
  le: 'Lê',
  kiwi: 'Kiwi',
  viet_quat: 'Việt quất',
  cherry: 'Cherry',
  luu: 'Lựu',
  hong_gion: 'Hồng giòn',
  quyt: 'Quýt',
  chanh_day: 'Chanh dây',
  mang_cau: 'Mãng cầu',
  du_du: 'Đu đủ',
  sapoche: 'Sapôchê',
  mia: 'Mía',
};

function fmtFruitName(id: any): string {
  const k = String(id || '');
  return FRUIT_NAME_MAP[k] || k;
}

function fmtPetList(ids: any[]): string {
  if (!Array.isArray(ids) || !ids.length) return 'Chưa có';
  return ids.map((id) => PET_NAME_MAP[String(id)] || String(id)).join(', ');
}

function fmtUnitList(ids: any[]): string {
  if (!Array.isArray(ids) || !ids.length) return 'Chưa mua';
  return ids.map((id) => UNIT_NAME_MAP[String(id)] || String(id)).join(', ');
}

function fmtEquipList(ids: any[], map: Record<string, string>): string {
  if (!Array.isArray(ids) || !ids.length) return 'Chưa có';
  return ids.map((id) => map[String(id)] || String(id)).join(', ');
}

function fmtWardrobeDesc(wardrobe: any, legacyCount?: number, legacyEq?: any): string {
  if (wardrobe && typeof wardrobe === 'object') {
    const customRoles: string[] = [];
    if (wardrobe.customizedAnh) customRoles.push('Nam');
    if (wardrobe.customizedChi) customRoles.push('Nữ');
    const extras: string[] = [];
    if (wardrobe.hat && wardrobe.hat !== 'none') extras.push(`Nón: ${wardrobe.hat}`);
    if (wardrobe.face && wardrobe.face !== 'none') extras.push(`Mặt: ${wardrobe.face}`);
    if (wardrobe.extra && wardrobe.extra !== 'none') extras.push(`Phụ kiện: ${wardrobe.extra}`);
    if (wardrobe.shoes) extras.push(`Giày: ${wardrobe.shoes}`);
    extras.push(wardrobe.apronOn ? 'Tạp dề: Bật' : 'Tạp dề: Tắt');
    const roleText = customRoles.length > 0 ? `Đã phối đồ riêng (${customRoles.join(' & ')})` : 'Mặc định';
    return extras.length > 0 ? `${roleText} · ${extras.join(', ')}` : roleText;
  }
  if (typeof legacyCount === 'number' && legacyCount > 0) {
    return `${fmtNum(legacyCount)} món`;
  }
  if (legacyEq && typeof legacyEq === 'object') {
    return 'Đã cấu hình';
  }
  return 'Mặc định';
}

function fmtCatRoomSummary(houseInfo: any): string {
  const count = Math.max(0, Number(houseInfo?.catsCount) || 0);
  const tierCounts = houseInfo?.catTierCounts;
  const parts: string[] = [];
  if (tierCounts && typeof tierCounts === 'object') {
    for (const t of ['SSS', 'S', 'A', 'B']) {
      const c = Number(tierCounts[t]) || 0;
      if (c > 0) parts.push(`${c} ${t}`);
    }
  }
  const rate = Number(houseInfo?.catDailyRate) || 0;
  const keepCount = Math.max(0, Number(houseInfo?.catKeepersCount) || 0);
  const bagCats = Math.max(0, Number(houseInfo?.shopCatsCount) || 0);
  const bagTiers = houseInfo?.bagCatTierCounts;
  const bagParts: string[] = [];
  if (bagTiers && typeof bagTiers === 'object') {
    for (const t of ['SSS', 'S', 'A', 'B']) {
      const c = Number(bagTiers[t]) || 0;
      if (c > 0) bagParts.push(`${c} ${t}`);
    }
  }
  let text = count > 0 ? `${fmtNum(count)} con trong phòng` : 'Chưa đặt mèo trong phòng';
  if (parts.length > 0) text += ` (${parts.join(', ')})`;
  if (rate > 0) text += ` · ~${fmtFrac(rate)} Fruit/ngày`;
  if (bagCats > 0) text += ` · Túi mèo: ${fmtNum(bagCats)}${bagParts.length > 0 ? ` (${bagParts.join(', ')})` : ''}`;
  if (keepCount > 0) text += ` · ${keepCount} bảo mẫu`;
  return text;
}

function fmtHcpText(hcp: any): string {
  if (!hcp || typeof hcp !== 'object') return 'Chưa tích lũy';
  const received = Math.max(0, Math.floor(Number(hcp.n) || 0));
  const frac = fmtFrac(hcp.f);
  const day = Math.max(0, Math.floor(Number(hcp.d) || 0));
  return `Đã nhận ${fmtNum(received)} Fruit · Dư lẻ ${frac} Fruit${day > 0 ? ` (Ngày ${fmtNum(day)})` : ''}`;
}

function fmtCcpText(ccp: any): string {
  if (!ccp || typeof ccp !== 'object') return 'Chưa tích lũy';
  const received = Math.max(0, Math.floor(Number(ccp.n) || 0));
  const frac = fmtFrac(ccp.f);
  const day = Math.max(0, Math.floor(Number(ccp.d) || 0));
  const realCount = Math.max(0, Math.floor(Number(ccp.rn) || 0));
  const realDate = typeof ccp.rd === 'string' && ccp.rd ? ccp.rd : '';
  let out = `Đã nhận ${fmtNum(received)} Fruit · Dư lẻ ${frac} Fruit`;
  if (day > 0) out += ` (Ngày ${fmtNum(day)})`;
  if (realDate || realCount > 0) {
    out += ` · Hôm nay (${realDate || 'VN'}): ${fmtNum(realCount)}/200 Fruit`;
  }
  return out;
}

function formatJsonLinesWithFilter(data: any, filterText: string): {
  text: string;
  totalLines: number;
  shownLines: number;
  truncated: boolean;
} {
  let full = '';
  try {
    full = JSON.stringify(data ?? null, null, 2) || 'null';
  } catch {
    full = String(data ?? 'null');
  }
  const allLines = full.split('\n');
  const q = String(filterText || '').trim().toLowerCase();
  if (!q) {
    const MAX_LINES = 1400;
    const truncated = allLines.length > MAX_LINES;
    const shown = truncated ? allLines.slice(0, MAX_LINES) : allLines;
    return {
      text:
        shown.join('\n') +
        (truncated
          ? `\n… (Đã hiển thị ${MAX_LINES}/${allLines.length} dòng. Nhập từ khóa ở ô Lọc để tìm nhanh hoặc bấm Chép JSON để lấy 100% toàn văn)`
          : ''),
      totalLines: allLines.length,
      shownLines: shown.length,
      truncated,
    };
  }

  const matchedIndexes: number[] = [];
  for (let i = 0; i < allLines.length; i++) {
    if (allLines[i].toLowerCase().includes(q)) {
      matchedIndexes.push(i);
    }
  }
  if (matchedIndexes.length === 0) {
    return {
      text: `Không tìm thấy dòng nào chứa từ khóa "${filterText}".`,
      totalLines: allLines.length,
      shownLines: 0,
      truncated: false,
    };
  }

  const keepSet = new Set<number>();
  for (const idx of matchedIndexes.slice(0, 120)) {
    for (let j = Math.max(0, idx - 2); j <= Math.min(allLines.length - 1, idx + 3); j++) {
      keepSet.add(j);
    }
  }
  const sorted = Array.from(keepSet).sort((a, b) => a - b);
  const out: string[] = [];
  let prev = -1;
  for (const idx of sorted) {
    if (prev !== -1 && idx > prev + 1) {
      out.push('  ...');
    }
    out.push(`${String(idx + 1).padStart(4, ' ')} | ${allLines[idx]}`);
    prev = idx;
  }
  return {
    text: out.join('\n'),
    totalLines: allLines.length,
    shownLines: sorted.length,
    truncated: matchedIndexes.length > 120,
  };
}

export function renderAdminInspectTab(args: AdminInspectRenderArgs) {
  const { U, W, C, P, H, cloud, state } = args;
  const {
    query,
    setQuery,
    loading,
    result,
    error,
    viewMode,
    setViewMode,
    rawSection,
    setRawSection,
    rawFilter,
    setRawFilter,
    onSearch,
    onCopy,
    onToggleHide,
    onToggleBan,
    onSendMailToUid,
  } = state;

  const kvRow = (label: string, val: any, opts?: { mono?: boolean; color?: string; bold?: boolean }) =>
    U('div', {
      style: {
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '8px',
        padding: '3.5px 0',
        borderBottom: '1px dashed #eadec9',
        fontSize: '11.5px',
      },
      children: [
        U('span', { style: { color: '#6f5c48', fontWeight: 700, flexShrink: 0 }, children: label }),
        U('span', {
          style: {
            color: opts?.color || '#2b1d16',
            fontWeight: opts?.bold === false ? 700 : 900,
            fontFamily: opts?.mono ? 'monospace' : 'inherit',
            textAlign: 'right',
            wordBreak: 'break-word',
          },
          children: val,
        }),
      ],
    });

  const infoBox = (text: string, bg = '#f8f2e4', color = '#5c4732') =>
    U('div', {
      style: {
        background: bg,
        borderRadius: '7px',
        padding: '5px 8px',
        fontSize: '10.5px',
        color,
        fontWeight: 700,
        lineHeight: 1.45,
        border: '1px solid #e6d8be',
        whiteSpace: 'pre-line',
      },
      children: text,
    });

  const sectionCard = (title: string, badge: string | null, children: any[], bg = '#fffdf7') =>
    U('div', {
      style: {
        background: bg,
        border: '2px solid #2b1d16',
        borderRadius: '11px',
        padding: '9px 10px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      },
      children: [
        U('div', {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
            marginBottom: '2px',
          },
          children: [
            U('span', { style: { fontSize: '12px', fontWeight: 900, color: '#2b1d16' }, children: title }),
            badge &&
              U('span', {
                style: {
                  fontSize: '10px',
                  fontWeight: 900,
                  padding: '2px 6px',
                  borderRadius: '6px',
                  border: '1.5px solid #2b1d16',
                  background: '#ffe375',
                  color: '#2b1d16',
                  flexShrink: 0,
                },
                children: badge,
              }),
          ],
        }),
        ...children,
      ],
    });

  const subHeading = (text: string) =>
    U('div', {
      style: {
        fontSize: '10.5px',
        fontWeight: 900,
        color: '#8a5a2b',
        textTransform: 'uppercase',
        letterSpacing: '0.3px',
        marginTop: '4px',
        paddingTop: '3px',
      },
      children: text,
    });

  const quickUids: Array<{ uid: string; label: string }> = [];
  const seenQuick = new Set<string>();
  const reportsList = Array.isArray(cloud?.securityReports) ? cloud.securityReports : [];
  for (const r of reportsList.slice(0, 6)) {
    if (r?.targetUid && !seenQuick.has(r.targetUid)) {
      seenQuick.add(r.targetUid);
      quickUids.push({ uid: r.targetUid, label: `🚨 ${r.targetShop || r.targetUid.slice(0, 8)}` });
    }
  }

  const rawDocs = result?.rawDocs || null;
  const rawSectionsMap: Record<string, { label: string; data: any }> = rawDocs
    ? {
        all: { label: 'Tất cả (Full)', data: rawDocs },
        decodedSave: { label: 'Save Đã Giải Mã', data: rawDocs.decodedSave },
        firestoreAccount: { label: 'Firestore /accounts', data: rawDocs.firestoreAccount },
        rtdbReferrals: { label: 'RTDB /referrals', data: rawDocs.rtdbReferrals },
        rtdbTemple: { label: 'RTDB /temple', data: rawDocs.rtdbTemple },
        rtdbOther: {
          label: 'Backup · Visit · Game · BXH · Report',
          data: {
            rtdbAccountBackup: rawDocs.rtdbAccountBackup ?? null,
            rtdbVisitMeta: rawDocs.rtdbVisitMeta,
            rtdbGames: rawDocs.rtdbGames,
            leaderboards: rawDocs.leaderboards,
            securityReports: rawDocs.securityReports,
          },
        },
      }
    : {};

  const activeRawKey = rawSectionsMap[rawSection] ? rawSection : 'decodedSave';
  const activeRawEntry = rawSectionsMap[activeRawKey] || rawSectionsMap.all;
  const formattedRaw =
    result?.mode === 'detail' && viewMode === 'raw' && activeRawEntry
      ? formatJsonLinesWithFilter(activeRawEntry.data, rawFilter)
      : null;

  const activeBranch = rawSection && rawSection.startsWith('branch:') ? rawSection.slice(7) : 'hack';

  const sum = result?.mode === 'detail' ? result.summary : null;
  const idInfo = sum?.identity;
  const diagInfo = sum?.diagnostics;
  const finInfo = sum?.finance;
  const acInfo = sum?.acGrants;
  const shopInfo = sum?.shop;
  const entInfo = sum?.enterprises;
  const houseInfo = sum?.house;
  const socInfo = sum?.socialAndEvents;
  const secReps = Array.isArray(sum?.securityReports) ? sum!.securityReports : [];

  const inspectedUid = idInfo?.uid || result?.targetUid || '';
  if (inspectedUid) {
    syncClawbackUid(inspectedUid);
  }
  const rerenderClawback = () => {
    try {
      cloud?.emit?.();
    } catch {}
  };
  const liveBanned = inspectedUid ? Boolean(cloud?.isUidBanned?.(inspectedUid) || idInfo?.isBanned) : false;
  const liveHidden = inspectedUid
    ? Boolean(cloud?.isUidHiddenFromLeaderboard?.(inspectedUid) || idInfo?.isHiddenFromLb)
    : false;

  const saveStatusShort = (() => {
    if (!idInfo) return 'Chưa có';
    if (idInfo.saveSource === 'firestore') return `Firestore (Rev #${fmtNum(idInfo.revision)})`;
    if (idInfo.saveSource === 'rtdb_backup') return `RTDB Backup (Rev #${fmtNum(idInfo.revision)})`;
    if (idInfo.hasFirestoreAccount) {
      return idInfo.hasDecodedSave ? 'Đã giải mã Save' : 'Có Doc (Chưa có Save)';
    }
    return 'Chưa lưu Đám mây';
  })();

  const verdict = diagInfo?.verdict || null;
  const hasSaveData = Boolean(diagInfo && diagInfo.hasSaveData !== false);
  const selfFruitDiff = Number(diagInfo?.selfEarnedFruit ?? 0);
  const knownLocalHouseAndCatFruit =
    Math.max(0, Math.floor(Number(houseInfo?.decorBp) || 0)) +
    Math.max(0, Math.floor(Number(houseInfo?.hcp?.n) || 0)) +
    Math.max(0, Math.floor(Number(houseInfo?.ccp?.n) || 0)) +
    Math.max(0, Math.floor(Number(houseInfo?.hrw?.t) || 0));
  const estMaxDailyFruit = Number(diagInfo?.estLegitDailyShopFruitMax ?? 500);
  const unexplainedFruit = selfFruitDiff - knownLocalHouseAndCatFruit;
  const isFruitSuspicious = Boolean(
    hasSaveData && unexplainedFruit > Math.max(5000, estMaxDailyFruit + 5000),
  );
  const hasAnyDiagWarning = Boolean(
    diagInfo &&
      (diagInfo.impossibleFlags ||
        isFruitSuspicious ||
        secReps.length > 0 ||
        (verdict && Number(verdict.hackPct) >= 20)),
  );
  const verdictLevel = String(verdict?.verdictLevel || (hasAnyDiagWarning ? 'medium' : 'clean'));
  const diagCardBg =
    verdictLevel === 'critical' || verdictLevel === 'high'
      ? '#fff0ed'
      : verdictLevel === 'medium'
        ? '#fffbeb'
        : '#f4fbf6';
  const diagBadgeText = verdict
    ? verdictLevel === 'critical' || verdictLevel === 'high'
      ? `🚨 ${verdict.hackPct}% HACK`
      : verdictLevel === 'medium'
        ? `⚠️ ${verdict.hackPct}% NGHI VẤN`
        : `✅ ${verdict.normalPct}% BÌNH THƯỜNG`
    : hasAnyDiagWarning
      ? '⚠️ CẦN XEM XÉT'
      : '✅ AN TOÀN';

  // Bóc tách các khoản tài sản cố định > 0
  const breakdownItems: Array<{ label: string; val: string }> = [];
  if (finInfo?.breakdown) {
    const b = finInfo.breakdown;
    if (b.shopUpgrades > 0) breakdownItems.push({ label: 'Nâng cấp tiệm & mở cơ sở', val: P(b.shopUpgrades) });
    if (b.shopEquipment > 0) breakdownItems.push({ label: 'Thiết bị 2 tiệm', val: P(b.shopEquipment) });
    if (b.vuaAssets > 0) breakdownItems.push({ label: 'Thiết bị Vựa đêm', val: P(b.vuaAssets) });
    if (b.xuongAssets > 0) breakdownItems.push({ label: 'Máy móc & đơn Xưởng', val: P(b.xuongAssets) });
    if (b.chuoiAssets > 0) breakdownItems.push({ label: 'Quỹ Chuỗi nhượng quyền', val: P(b.chuoiAssets) });
    if (b.portAssets > 0) breakdownItems.push({ label: 'Thiết bị Thương cảng', val: P(b.portAssets) });
    if (b.premisesAssets > 0) breakdownItems.push({ label: 'Mặt bằng mua đứt', val: P(b.premisesAssets) });
    if (b.orchardAssets > 0) breakdownItems.push({ label: 'Cổ phần Nhà vườn', val: P(b.orchardAssets) });
    if (b.momGoalsPaid > 0) breakdownItems.push({ label: 'Báo hiếu Má', val: P(b.momGoalsPaid) });
    if (b.houseLotMoney > 0) breakdownItems.push({ label: 'Đất & xây nhà 100 cấp', val: P(b.houseLotMoney) });
    if (b.houseDecorMoney > 0) breakdownItems.push({ label: 'Nâng tầng/vỏ nhà/sân', val: P(b.houseDecorMoney) });
    if (b.vuaOpenDebts > 0) breakdownItems.push({ label: 'Công nợ Vựa chờ thu', val: P(b.vuaOpenDebts) });
    if (b.taxCredit > 0) breakdownItems.push({ label: 'Hoàn thuế chờ nhận', val: P(b.taxCredit) });
  }

  // Nhánh 1: Soi Hack & Cảnh Báo
  const renderHackBranch = () =>
    diagInfo &&
    sectionCard(
      '🛡️ Chẩn Đoán & Đối Chiếu Soi Hack',
      diagBadgeText,
      [
        verdict &&
          U('div', {
            style: {
              background: '#ffffff',
              border: '1.8px solid #2b1d16',
              borderRadius: '9px',
              padding: '8px 9px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            },
            children: [
              U('div', {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                  flexWrap: 'wrap',
                },
                children: [
                  U('span', {
                    style: {
                      fontSize: '12px',
                      fontWeight: 900,
                      color:
                        verdictLevel === 'critical' || verdictLevel === 'high'
                          ? '#991b1b'
                          : verdictLevel === 'medium'
                            ? '#92400e'
                            : '#14532d',
                    },
                    children: verdict.verdictLabel,
                  }),
                  U('span', {
                    style: { fontSize: '11px', fontWeight: 900, color: '#2b1d16' },
                    children: `Nghi vấn ${verdict.hackPct}% · Hợp lệ ${verdict.normalPct}%`,
                  }),
                ],
              }),
              U('div', {
                style: {
                  width: '100%',
                  height: '11px',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  border: '1.5px solid #2b1d16',
                  display: 'flex',
                  background: '#e5e7eb',
                },
                children: [
                  Number(verdict.hackPct) > 0 &&
                    U('div', {
                      style: {
                        width: `${Math.max(0, Math.min(100, Number(verdict.hackPct) || 0))}%`,
                        background:
                          verdictLevel === 'critical' || verdictLevel === 'high' ? '#ef4444' : '#f59e0b',
                      },
                    }),
                  Number(verdict.normalPct) > 0 &&
                    U('div', {
                      style: {
                        width: `${Math.max(0, Math.min(100, Number(verdict.normalPct) || 0))}%`,
                        background: '#22c55e',
                      },
                    }),
                ],
              }),
              Array.isArray(verdict.reasons) &&
                verdict.reasons.length > 0 &&
                U('div', {
                  style: {
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    marginTop: '2px',
                  },
                  children: verdict.reasons.map((rs: any, idx: number) => {
                    const tone = String(rs?.tone || 'good');
                    const icon = tone === 'danger' ? '🚨' : tone === 'warn' ? '⚠️' : '✅';
                    const itemBg = tone === 'danger' ? '#fff1f2' : tone === 'warn' ? '#fef9c3' : '#ecfdf5';
                    const itemBorder = tone === 'danger' ? '#fda4af' : tone === 'warn' ? '#fde047' : '#86efac';
                    const deltaNum = Number(rs?.delta) || 0;
                    const deltaBadge = deltaNum !== 0 ? `${deltaNum > 0 ? `+${deltaNum}` : deltaNum}%` : null;
                    return U('div', {
                      key: `${idx}_${rs?.title || ''}`,
                      style: {
                        background: itemBg,
                        border: `1.3px solid ${itemBorder}`,
                        borderRadius: '7px',
                        padding: '5px 7px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                      },
                      children: [
                        U('div', {
                          style: {
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '6px',
                          },
                          children: [
                            U('span', {
                              style: {
                                fontSize: '11px',
                                fontWeight: 900,
                                color:
                                  tone === 'danger' ? '#881337' : tone === 'warn' ? '#78350f' : '#14532d',
                              },
                              children: `${icon} ${rs?.title || ''}`,
                            }),
                            deltaBadge &&
                              U('span', {
                                style: {
                                  fontSize: '10px',
                                  fontWeight: 900,
                                  padding: '1px 5px',
                                  borderRadius: '5px',
                                  border: '1px solid rgba(43,29,22,0.35)',
                                  background: '#ffffff',
                                  color: deltaNum > 0 ? '#b91c1c' : '#15803d',
                                  flexShrink: 0,
                                },
                                children: deltaBadge,
                              }),
                          ],
                        }),
                        rs?.detail &&
                          U('div', {
                            style: {
                              fontSize: '10.5px',
                              fontWeight: 700,
                              color: '#4b3b2c',
                              lineHeight: 1.35,
                            },
                            children: rs.detail,
                          }),
                      ],
                    });
                  }),
                }),
            ],
          }),

        hasSaveData && subHeading('Đối chiếu nhanh Save vs Server'),
        hasSaveData &&
          kvRow(
            'Cấu trúc dữ liệu Save',
            Array.isArray(diagInfo.structuralIssues) && diagInfo.structuralIssues.length > 0
              ? `⚠️ ${diagInfo.structuralIssues.join(' · ')}`
              : diagInfo.impossibleFlags
                ? '⚠️ Có chỉ số vượt giới hạn'
                : '✅ Toàn vẹn, không có số lẻ RAM',
            { color: diagInfo.impossibleFlags ? '#b91c1c' : '#14532d' },
          ),
        hasSaveData &&
          kvRow(
            'Tài sản tự kiếm (trừ Server cấp)',
            `${P(diagInfo.selfEarnedWealth)} (~${P(diagInfo.avgDailyWealthExGrants)}/ngày)`,
            { color: '#1e3a8a' },
          ),
        hasSaveData &&
          kvRow(
            'Đối chiếu nguồn Vé Fruit',
            `Tổng ${fmtNum(finInfo?.fruitTotalWealth || 0)} = Server (${fmtNum(diagInfo.serverFruitGranted)}) + Nhà/Mèo (${fmtNum(knownLocalHouseAndCatFruit)}) + Mở tiệm/Khác (${fmtNum(unexplainedFruit)})`,
            { color: isFruitSuspicious ? '#b91c1c' : '#2b1d16' },
          ),

        subHeading(`Nhật ký cảnh báo bảo mật (${secReps.length})`),
        secReps.length === 0
          ? infoBox('✅ Tài khoản này không có cảnh báo bảo mật hay báo cáo nào.', '#ecfdf5', '#14532d')
          : U('div', {
              style: {
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
              },
              children: secReps.slice(0, 20).map((rep: any, idx: number) => {
                const rStr = String(rep?.reason || '').trim();
                const repShop = String(rep?.reporterShop || '').trim();
                let catLabel = '📊 BXH';
                let catBg = '#fef3c7';
                let catColor = '#92400e';
                if (
                  rStr.includes('[Dán Save ngoài]') ||
                  rStr.includes('[Hạ Cấp Save Cục Bộ]') ||
                  rStr.includes('LOCAL_DOWNGRADE_TAMPER')
                ) {
                  catLabel = '⬇️ Dán Save ngoài';
                  catBg = '#ffe4e6';
                  catColor = '#9f1239';
                } else if (
                  rStr.includes('[Sửa Save máy]') ||
                  rStr.includes('[Sửa Save Cục Bộ]') ||
                  rStr.includes('LOCAL_SAVE_TAMPER')
                ) {
                  catLabel = '🛠️ Sửa dữ liệu máy';
                  catBg = '#ffe4e6';
                  catColor = '#9f1239';
                } else if (
                  rStr.includes('[Tua tốc độ]') ||
                  rStr.includes('[Speedhack]') ||
                  rStr.includes('SPEEDHACK')
                ) {
                  catLabel = '⏩ Tua tốc độ';
                  catBg = '#fae8ff';
                  catColor = '#86198f';
                } else if (
                  rStr.includes('[Save Audit]') ||
                  rStr.includes('[Theo dõi]') ||
                  repShop.includes('Worker Save')
                ) {
                  catLabel = '☁️ Từ chối lưu Cloud';
                  catBg = '#ffedd5';
                  catColor = '#9a3412';
                } else if (
                  rep?.type === 'U' ||
                  (repShop && !repShop.includes('Client') && !repShop.includes('Worker') && !repShop.includes('Hệ thống'))
                ) {
                  catLabel = `👤 Báo cáo bởi ${repShop}`;
                  catBg = '#e0f2fe';
                  catColor = '#075985';
                }
                const cleanReason = rStr
                  .replace(/^\[(Save Audit|Theo dõi ngầm|Theo dõi|Server|BXH|Sửa Save Cục Bộ|Hạ Cấp Save Cục Bộ|Speedhack|Sửa Save máy|Dán Save ngoài|Tua tốc độ)\]\s*/i, '')
                  .trim();
                return U('div', {
                  key: rep?.id || idx,
                  style: {
                    background: '#ffffff',
                    border: '1.5px solid #2b1d16',
                    borderRadius: '8px',
                    padding: '6px 8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2.5px',
                  },
                  children: [
                    U('div', {
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                        flexWrap: 'wrap',
                      },
                      children: [
                        U('span', {
                          style: {
                            fontSize: '10px',
                            fontWeight: 900,
                            padding: '1.5px 6px',
                            borderRadius: '5px',
                            border: '1px solid #2b1d16',
                            background: catBg,
                            color: catColor,
                          },
                          children: `#${idx + 1} · ${catLabel}`,
                        }),
                        U('span', {
                          style: { fontSize: '10px', fontWeight: 800, color: '#6f5c48' },
                          children: fmtTime(rep?.createdAt),
                        }),
                      ],
                    }),
                    U('div', {
                      style: {
                        fontSize: '11px',
                        fontWeight: 900,
                        color: '#7f1d1d',
                        lineHeight: 1.35,
                        wordBreak: 'break-word',
                      },
                      children: cleanReason || rStr || 'Dữ liệu bất thường',
                    }),
                    U('div', {
                      style: { fontSize: '10px', fontWeight: 700, color: '#5c4732' },
                      children: `Lúc ghi nhận: Tiền ${P(rep?.money || 0)} · Ngày ${fmtNum(rep?.day || 1)} · Cấp ${fmtNum(rep?.level || 1)}`,
                    }),
                  ],
                });
              }),
            }),
      ],
      diagCardBg,
    );

  // Nhánh 2: Tài Chính, Ngân Hàng & Sổ Cái Server
  const renderFinanceBranch = () =>
    sectionCard(
      '💰 Tài Chính, Ngân Hàng & Nguồn Phát Server',
      finInfo ? `Tổng tài sản: ${P(finInfo.totalWealth)}` : 'Chưa có Save',
      [
        finInfo
          ? U(C, {
              children: [
                subHeading('Tiền mặt & Ngân hàng'),
                kvRow('Tiền mặt đang giữ', P(finInfo.cash), { color: '#14532d' }),
                kvRow('Đỉnh tiền mặt từng đạt', P(idInfo?.peakMoney || 0)),
                kvRow(
                  `Tiền gửi tiết kiệm (${fmtNum(finInfo.depositsCount)} sổ)`,
                  P(finInfo.bankDeposits),
                  { color: finInfo.bankDeposits > 0 ? '#0369a1' : '#2b1d16' },
                ),
                Array.isArray(finInfo.depositsList) &&
                  finInfo.depositsList.length > 0 &&
                  infoBox(
                    finInfo.depositsList
                      .map(
                        (d: any, i: number) =>
                          `• Sổ #${i + 1}: ${P(d.amount)} (Kỳ ${d.termDays} ngày · Lãi ${Math.round((Number(d.rate) || 0) * 1000) / 10}% · Ngày ${d.startDay}→${d.matureDay})`,
                      )
                      .join('\n'),
                  ),
                kvRow(
                  `Nợ vay / Thấu chi (${fmtNum(finInfo.activeLoansCount ?? finInfo.loansCount)} khoản)`,
                  finInfo.overdraftDebt > 0
                    ? `${P(finInfo.bankDebt)} (Thấu chi ${P(finInfo.overdraftDebt)})`
                    : P(finInfo.bankDebt),
                  { color: finInfo.bankDebt > 0 ? '#b91c1c' : '#2b1d16' },
                ),
                Array.isArray(finInfo.activeLoansList) &&
                  finInfo.activeLoansList.length > 0 &&
                  infoBox(
                    finInfo.activeLoansList
                      .map(
                        (ln: any) =>
                          `• ${ln.label}: Còn nợ ${P(ln.balance)}/${P(ln.principal)}${ln.late > 0 ? ` (Trễ ${ln.late} kỳ)` : ''}`,
                      )
                      .join('\n'),
                    '#fff1f2',
                    '#881337',
                  ),
                kvRow('Tiền thanh khoản ròng (Mặt + Gửi − Nợ)', P(finInfo.netLiquid)),

                subHeading('Tài sản cố định & Đầu tư'),
                kvRow('Tổng giá trị tài sản cố định', P(finInfo.shopAssetValue)),
                ...breakdownItems.map((item) =>
                  kvRow(`  ↳ ${item.label}`, item.val, { bold: false, color: '#4b3b2c' }),
                ),
                kvRow('TỔNG TÀI SẢN RÒNG (NET WORTH)', P(finInfo.totalWealth), { color: '#1e3a8a' }),

                subHeading('Vé Fruit & Thuế / Báo hiếu'),
                kvRow(
                  'Vé Fruit (Hiện có / Đã tiêu Nhà / Tổng)',
                  `${fmtNum(finInfo.fruitBalance)} / ${fmtNum(finInfo.houseFruitSpent)} / ${fmtNum(finInfo.fruitTotalWealth)} 🍓`,
                  { color: '#b45309' },
                ),
                finInfo.tax &&
                  (finInfo.tax.credit > 0 || finInfo.tax.debt > 0 || finInfo.tax.declarationsCount > 0) &&
                  kvRow(
                    'Thuế kinh doanh',
                    `Hoàn chờ nhận: ${P(finInfo.tax.credit || 0)} · Nợ: ${P(finInfo.tax.debt || 0)} · Đã khai: ${fmtNum(finInfo.tax.declarationsCount || 0)} kỳ`,
                  ),
                finInfo.mom &&
                  (finInfo.mom.doneGoalsCount > 0 || finInfo.mom.sent > 0) &&
                  kvRow(
                    'Báo hiếu Má dưới quê',
                    `${fmtNum(finInfo.mom.doneGoalsCount)}/5 tâm nguyện (${P(finInfo.mom.doneGoalsPaidTotal || 0)}) · Biếu lẻ: ${P(finInfo.mom.sent || 0)}`,
                  ),
              ],
            })
          : infoBox('Chưa có bản lưu giải mã trên Đám mây để bóc tách tài sản.'),

        subHeading('Sổ cái nguồn phát từ Server (acGrants)'),
        acInfo
          ? U(C, {
              children: [
                kvRow(
                  'Tiền Server đã cấp (Giftcode/Thư/SK)',
                  `${P(acInfo.money || 0)} (Chờ nhận: ${P(acInfo.unackedMoney || 0)})`,
                  { color: '#14532d' },
                ),
                kvRow(
                  'Vé Fruit Server đã cấp',
                  `${fmtNum(acInfo.fruit || 0)} Fruit (Chờ nhận: ${fmtNum(acInfo.unackedFruit || 0)})`,
                  { color: '#b45309' },
                ),
                acInfo.updatedAt > 0 && kvRow('Cập nhật sổ Server lúc', fmtTime(acInfo.updatedAt)),
              ],
            })
          : infoBox('Chưa từng nhận Tiền hoặc Vé Fruit từ sự kiện Server / Giftcode / Thư Admin.'),
      ],
    );

  // Nhánh 3: Tiệm Chính & Các Cơ Sở Mở Rộng (Cấp 6 -> 10)
  const renderShopAndEnterprisesBranch = () => {
    const unopenedUnits: string[] = [];
    if (entInfo) {
      if (!entInfo.branch2?.open) unopenedUnits.push('Chi nhánh 2 (Cấp 6)');
      if (!entInfo.vua?.open) unopenedUnits.push('Vựa đêm (Cấp 7)');
      if (!entInfo.xuong?.open) unopenedUnits.push('Xưởng (Cấp 8)');
      if (!entInfo.chuoi?.open) unopenedUnits.push('Chuỗi nhượng quyền (Cấp 10)');
    }
    const invList = shopInfo?.mainInventoryItems || shopInfo?.inventoryItems || [];
    return sectionCard(
      '🏪 Tiệm Chính & Các Cơ Sở Kinh Doanh',
      shopInfo?.activeBranch === 'branch2' ? 'Đang ở Chi nhánh 2' : 'Đang ở Tiệm chính',
      [
        shopInfo &&
          U(C, {
            children: [
              subHeading('Tiệm chính & Vận hành'),
              kvRow(
                'Nhân sự & Thiết bị',
                `${fmtNum(shopInfo.employeeCount)} nhân viên · ${fmtNum(shopInfo.equipmentCount)} thiết bị · ${fmtNum(shopInfo.learnedRecipesCount)} công thức`,
              ),
              Array.isArray(shopInfo.employeesList) &&
                shopInfo.employeesList.length > 0 &&
                infoBox(
                  `Nhân viên: ` +
                    shopInfo.employeesList
                      .map(
                        (e: any) =>
                          `${e.name} (${e.branch === 'branch2' ? 'CN2' : 'Tiệm chính'}${e.salary > 0 ? ` · ${P(e.salary)}/ngày` : ''})`,
                      )
                      .join(' · '),
                ),
              Array.isArray(shopInfo.mainEquipmentIds) &&
                shopInfo.mainEquipmentIds.length > 0 &&
                infoBox(`Thiết bị Tiệm chính: ${fmtEquipList(shopInfo.mainEquipmentIds, SHOP_EQUIP_NAME_MAP)}`),
              kvRow(
                'Kho trái cây Tiệm chính',
                `${fmtNum(shopInfo.mainInventoryCount ?? shopInfo.inventoryCount)} loại (${fmtNum(shopInfo.mainInventoryTotalQty ?? shopInfo.inventoryTotalQty)} phần)`,
              ),
              invList.length > 0 &&
                infoBox(
                  invList
                    .slice(0, 20)
                    .map((it: any) => `${fmtFruitName(it.id)}: ${fmtNum(it.qty)}`)
                    .join(' · '),
                ),
              kvRow(
                'App Giao Hàng LẹLẹ',
                shopInfo.appMainJoined
                  ? `Đã bật · ⭐ ${fmtFrac(shopInfo.appMainRating)} (${fmtNum(shopInfo.appMainRatingCount)} đánh giá)`
                  : 'Chưa mở',
              ),
              kvRow(
                'Mặt bằng mua đứt & Máy phát điện',
                `Mặt bằng: ${
                  Array.isArray(shopInfo.premisesDetails) && shopInfo.premisesDetails.length > 0
                    ? shopInfo.premisesDetails.map((p: any) => UNIT_NAME_MAP[p.unit] || p.unit).join(', ')
                    : fmtUnitList(shopInfo.premisesOwned)
                } · Máy phát: ${
                  Array.isArray(shopInfo.generatorsDetails) && shopInfo.generatorsDetails.length > 0
                    ? shopInfo.generatorsDetails
                        .map((g: any) => `${UNIT_NAME_MAP[g.unit] || g.unit} (${GENERATOR_NAME_MAP[g.id] || g.id})`)
                        .join(', ')
                    : 'Chưa lắp'
                }`,
              ),
              (shopInfo.orchardsCount || 0) > 0 &&
                kvRow(
                  'Cổ phần Nhà Vườn',
                  `${fmtNum(shopInfo.orchardsCount)} vườn (${fmtNum(shopInfo.orchardSharesTotal)} cổ phần): ` +
                    (shopInfo.orchardsList || [])
                      .map((o: any) => `${ORCHARD_NAME_MAP[o.id] || o.id} (${o.shares})`)
                      .join(', '),
                ),
              kvRow(
                'Thú cưng & Trang phục',
                `Thú cưng: ${shopInfo.petsOwned?.length ? fmtPetList(shopInfo.petsOwned) : 'Chưa mua'} · Đồ: ${fmtWardrobeDesc(shopInfo.wardrobeSummary, shopInfo.wardrobeOwnedCount, shopInfo.wardrobeEquipped)}`,
              ),
            ],
          }),

        entInfo && subHeading('Các cơ sở mở rộng (Cấp 6 → Cấp 10)'),
        entInfo?.branch2?.open &&
          kvRow(
            '🏪 Chi Nhánh 2 (Cấp 6)',
            `Tại ${DISTRICT_NAME_MAP[entInfo.branch2.districtId] || entInfo.branch2.districtId || 'TP.HCM'} (Mở Ngày ${fmtNum(entInfo.branch2.openedDay)}) · ${fmtNum(entInfo.branch2.equipmentIds?.length || 0)} thiết bị · Kho ${fmtNum(entInfo.branch2.inventoryTotalQty)} phần`,
            { color: '#14532d' },
          ),
        entInfo?.vua?.open &&
          kvRow(
            '🌙 Vựa Trái Cây Đêm (Cấp 7)',
            `Mở Ngày ${fmtNum(entInfo.vua.openedDay)} · Mối quen: ${fmtNum(entInfo.vua.regularsCount)} · Kho sỉ: ${fmtNum(entInfo.vua.stockTotalKg)} kg · Công nợ chờ thu: ${P(entInfo.vua.openDebtsAmount || 0)}`,
            { color: '#14532d' },
          ),
        entInfo?.xuong?.open &&
          kvRow(
            '⚙️ Xưởng Chế Biến (Cấp 8)',
            `Mở Ngày ${fmtNum(entInfo.xuong.openedDay)} · ${fmtNum(entInfo.xuong.machineIds?.length || 0)} dây chuyền · ${fmtNum(entInfo.xuong.workers)} công nhân · Chờ siêu thị trả: ${P(entInfo.xuong.unpaidDeliveriesAmount || 0)}`,
            { color: '#14532d' },
          ),
        entInfo?.chuoi?.open &&
          kvRow(
            '🏢 Chuỗi Nhượng Quyền (Cấp 10)',
            `Mở Ngày ${fmtNum(entInfo.chuoi.openedDay)} · Quỹ: ${P(entInfo.chuoi.fund)} · Điểm mở: ${fmtNum(entInfo.chuoi.activePointsCount)}/${fmtNum(entInfo.chuoi.slots)} · Nhận diện: ${fmtNum(entInfo.chuoi.awareness)}`,
            { color: '#14532d' },
          ),
        entInfo?.port?.open &&
          kvRow(
            '🚢 Thương Cảng Xuất Khẩu (Tính năng cũ)',
            `Mở Ngày ${fmtNum(entInfo.port.openedDay)} · Đã xuất ${fmtNum(entInfo.port.stats?.totalShipsSent || 0)} tàu · Tổng thu XK: ${P(entInfo.port.stats?.totalRevenue || 0)}`,
            { color: '#14532d' },
          ),
        unopenedUnits.length > 0 &&
          kvRow('Cơ sở chưa mở khóa', unopenedUnits.join(' · '), { bold: false, color: '#6f5c48' }),
      ],
    );
  };

  // Nhánh 4: Nhà Riêng 100 Cấp, Trang Trí & Mèo Nhà
  const renderHouseBranch = () =>
    houseInfo &&
    sectionCard(
      '🏡 Nhà Riêng 100 Cấp, Nội Thất & Phòng Mèo',
      houseInfo.built
        ? `Nhà Cấp ${houseInfo.houseLevel}${houseInfo.building ? ` (Đang nâng Cấp ${houseInfo.buildToLevel || houseInfo.houseLevel + 1})` : ''}`
        : houseInfo.owned
          ? 'Đã mua đất (Chưa xây)'
          : 'Chưa mua đất',
      [
        subHeading('Khu đất, Xây nhà & Trang trí'),
        kvRow(
          'Chi phí Đất & Nâng cấp nhà',
          `Tiền mặt: ${P(houseInfo.lotMoneyPaid || 0)} · Vé Fruit: ${fmtNum(houseInfo.lotCouponPaid || 0)} Fruit (${fmtNum(houseInfo.lotCouponTiersCount || 0)} cấp)`,
        ),
        kvRow(
          'Điểm trang trí & Đồ nội thất',
          `Cấp Decor ${fmtNum(houseInfo.decorLevel)} · Điểm đẹp: ${fmtNum(houseInfo.decorScore)} · ${fmtNum(houseInfo.furnitureTotalQty)} món (${fmtNum(houseInfo.furnitureUniqueCount)} loại)`,
        ),
        kvRow(
          'Chi phí nâng tầng / vỏ nhà / sân',
          `Tiền mặt: ${P(houseInfo.decorMp)} · Vé Fruit: ${fmtNum(houseInfo.decorCs)} Fruit`,
        ),
        kvRow(
          'Quỹ thưởng điểm trang trí',
          `Chờ rút: ${fmtNum(houseInfo.decorBank)} · Đã rút: ${fmtNum(houseInfo.decorBp)} / Tổng mốc đạt: ${fmtNum(houseInfo.decorBt)} Fruit`,
        ),
        kvRow(
          'Lượt quay bản vẽ (Save / Server)',
          `Save #${fmtNum(houseInfo.pullSeqLocal || 0)} · Server #${fmtNum(houseInfo.pullSeqServer || 0)}${houseInfo.freePullDayServer ? ` (Free gần nhất: ${houseInfo.freePullDayServer})` : ''}`,
        ),
        kvRow('Lượt ghé thăm & Tim nhà', `❤️ ${fmtNum(houseInfo.hearts)} tim · 👣 ${fmtNum(houseInfo.visits)} lượt ghé`),

        subHeading('Phòng mèo & Sổ cái Vé Fruit hàng ngày'),
        kvRow('Tổng quan Phòng mèo', fmtCatRoomSummary(houseInfo)),
        Array.isArray(houseInfo.cats) &&
          houseInfo.cats.length > 0 &&
          infoBox(
            `Mèo đang đặt trong phòng (${fmtNum(houseInfo.cats.length)}): ` +
              houseInfo.cats.map((c: any) => `${c.name} [${c.tier}]`).join(', '),
          ),
        kvRow('Thu nhập ngày của Nhà (hcp)', fmtHcpText(houseInfo.hcp)),
        kvRow('Thu nhập ngày của Mèo (ccp · tối đa 200/ngày)', fmtCcpText(houseInfo.ccp)),
        kvRow(
          'Thưởng nhiệm vụ Nhà (hrw · tối đa 500/ngày)',
          houseInfo.hrw
            ? `Tổng đã nhận: ${fmtNum(houseInfo.hrw.t || 0)} Fruit · Hôm nay (${houseInfo.hrw.d || 'VN'}): ${fmtNum(houseInfo.hrw.n || 0)}/500 Fruit`
            : 'Chưa nhận thưởng nhiệm vụ',
        ),
      ],
    );

  // Nhánh 5: Sự Kiện, Giftcode, Xã Hội & Minigame
  const renderSocialBranch = () =>
    socInfo &&
    sectionCard(
      '🏮 Giftcode, Sự Kiện, Xã Hội & Minigame',
      socInfo.refCode ? `Mã GT: ${socInfo.refCode}` : null,
      [
        subHeading('Giftcode, Lì xì & Vé số'),
        kvRow(
          'Giftcode đã nhận (Save / Server)',
          `Save: ${houseInfo?.gcAppliedLocal?.length ? houseInfo.gcAppliedLocal.join(', ') : 'Trống'} · Server: ${houseInfo?.gcClaimedServer?.length ? houseInfo.gcClaimedServer.join(', ') : 'Trống'}`,
          { mono: Boolean(houseInfo?.gcAppliedLocal?.length || houseInfo?.gcClaimedServer?.length) },
        ),
        shopInfo &&
          kvRow(
            'Bao Lì Xì (Đang giữ / Đã mở)',
            `Túi: ${fmtNum(shopInfo.lixiBagCount)} (Save) / ${fmtNum(shopInfo.rtdbLixiBagCount)} (Server) · Đã mở: ${fmtNum(shopInfo.lixiOpenedCount || shopInfo.lixiHistoryCount || 0)} bao (+${P(shopInfo.lixiHistoryTotalMoney || 0)}${shopInfo.lixiHistoryTotalFruit > 0 ? `, +${fmtNum(shopInfo.lixiHistoryTotalFruit)} Fruit` : ''})`,
          ),
        shopInfo &&
          kvRow(
            'Vé số Kiến thiết & Thư báo',
            `Đang giữ: ${fmtNum(shopInfo.lotteryTicketsCount)} vé · Đã trúng: ${fmtNum(shopInfo.lotteryClaimedCount || 0)} kỳ · Đã nhận: ${fmtNum(shopInfo.ntClaimedCount || 0)} thư`,
          ),

        subHeading('Giới thiệu, Bạn bè & Kết đôi'),
        kvRow(
          'Giới thiệu bạn bè',
          `Mã: ${socInfo.refCode || 'Chưa tạo'} · Đã mời: ${fmtNum(socInfo.refCount)} người${socInfo.claimedReferralMilestones?.length ? ` (Mốc đã nhận: ${socInfo.claimedReferralMilestones.join(', ')})` : ''}`,
        ),
        socInfo.referredByUid &&
          kvRow('Người giới thiệu', `${socInfo.referredByCode || ''} (${socInfo.referredByUid})`, { mono: true }),
        kvRow(
          'Bạn bè & Kết đôi',
          `${fmtNum(socInfo.friendsCount)} bạn bè · ${
            socInfo.coupleState?.partnerUid
              ? `Kết đôi với ${socInfo.coupleState.partnerShop || socInfo.coupleState.partnerName || socInfo.coupleState.partnerUid}${socInfo.coupleState.ringId ? ` (${RING_NAME_MAP[socInfo.coupleState.ringId] || socInfo.coupleState.ringId})` : ''}`
              : 'Độc thân'
          }`,
        ),

        subHeading('Chùa Tâm An, Sự kiện & Arcade'),
        kvRow(
          'Chùa Tâm An (Đình)',
          socInfo.temple
            ? `Tổng công đức: ${fmtNum(socInfo.temple.total ?? socInfo.temple.merit ?? 0)} · Tuần: ${fmtNum(socInfo.temple.week || 0)} · Hôm nay: ${fmtNum(socInfo.temple.today || 0)} · Tâm tĩnh: ${fmtNum(socInfo.temple.tamtinh || 0)}`
            : 'Chưa ghé Đình',
        ),
        socInfo.serverEvent &&
          (socInfo.serverEvent.evCust > 0 || socInfo.serverEvent.evClaimed?.length > 0) &&
          kvRow(
            'Sự kiện Toàn Server',
            `Khách SK: ${fmtNum(socInfo.serverEvent.evCust)} · Mốc đã nhận: ${socInfo.serverEvent.evClaimed?.length ? socInfo.serverEvent.evClaimed.join(', ') : 'Chưa'}`,
          ),
        kvRow(
          'Đua thú / Caro / Ma Sói',
          `Đua thú: Chuỗi ${fmtNum(socInfo.raceStreak?.streak || 0)} (Đỉnh ${fmtNum(socInfo.raceStreak?.bestStreak || socInfo.raceStreak?.best || 0)}) · Caro: ${fmtNum(socInfo.caro?.elo || 0)} ELO (${fmtNum(socInfo.caro?.wins || 0)}T/${fmtNum(socInfo.caro?.games || 0)} trận) · Ma Sói: ${fmtNum(socInfo.masoi?.mr || 0)} MR (${fmtNum(socInfo.masoi?.wins || 0)}T/${fmtNum(socInfo.masoi?.games || 0)} trận)`,
        ),
      ],
    );

  const branchTabs: Array<{ id: string; label: string; alert?: boolean }> = [
    {
      id: 'hack',
      label: `🛡️ Soi Hack${secReps.length > 0 ? ` (${secReps.length})` : ''}`,
      alert: hasAnyDiagWarning,
    },
    { id: 'finance', label: '💰 Tài chính' },
    { id: 'shop', label: '🏪 Tiệm & Cơ sở' },
    { id: 'house', label: '🏡 Nhà & Mèo' },
    { id: 'social', label: '🏮 Sự kiện & XH' },
    { id: 'all', label: '📋 Tất cả' },
  ];

  return U(C, {
    children: [
      // Search Box
      U('form', {
        onSubmit: (ev: any) => {
          ev?.preventDefault?.();
          onSearch();
        },
        style: {
          background: '#fffdf7',
          border: '2px solid #2b1d16',
          borderRadius: '11px',
          padding: '9px',
          display: 'flex',
          flexDirection: 'column',
          gap: '7px',
        },
        children: [
          U('div', {
            style: { fontSize: '12px', fontWeight: 900, color: '#2b1d16' },
            children: '🔍 Tra cứu hồ sơ tài khoản (UID, Tên tiệm, Mã giới thiệu, Mã tiệm):',
          }),
          U('div', {
            style: { display: 'flex', gap: '6px' },
            children: [
              U('input', {
                class: 'st-input',
                type: 'text',
                placeholder: 'Nhập UID, Tên tiệm, Mã GT hoặc Mã tiệm…',
                value: query,
                onInput: (ev: any) => setQuery(ev.currentTarget.value),
                style: {
                  flex: 1,
                  minWidth: 0,
                  boxSizing: 'border-box',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  fontWeight: 800,
                },
              }),
              U(W, {
                variant: 'blue',
                size: 'sm',
                disabled: loading,
                onClick: () => onSearch(),
                children: loading ? 'Đang tra…' : 'Tra cứu',
              }),
            ],
          }),
          quickUids.length > 0 &&
            U('div', {
              style: { display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' },
              children: [
                U('span', {
                  style: { fontSize: '10.5px', fontWeight: 800, color: '#6f5c48' },
                  children: 'Cảnh báo gần đây:',
                }),
                ...quickUids.map((item) =>
                  U('button', {
                    key: item.uid,
                    type: 'button',
                    onClick: () => {
                      H.play('tap');
                      setQuery(item.uid);
                      onSearch(item.uid);
                    },
                    style: {
                      padding: '2px 7px',
                      borderRadius: '6px',
                      border: '1.5px solid #2b1d16',
                      background: '#fff0ed',
                      fontSize: '10.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    },
                    children: item.label,
                  }),
                ),
              ],
            }),
        ],
      }),

      // Error box
      error &&
        U('div', {
          style: {
            background: '#ffd9d6',
            border: '2px solid #8a1c14',
            borderRadius: '10px',
            padding: '8px 10px',
            color: '#8a1c14',
            fontSize: '12px',
            fontWeight: 800,
            lineHeight: 1.4,
          },
          children: error,
        }),

      // Candidates list if multiple shops match
      result?.ok &&
        result.mode === 'candidates' &&
        Array.isArray(result.candidates) &&
        sectionCard(
          `Tìm thấy ${result.candidates.length} tiệm khớp "${result.query || ''}"`,
          'Chọn 1 tài khoản',
          result.candidates.map((cand) =>
            U('button', {
              key: cand.uid,
              type: 'button',
              onClick: () => {
                H.play('tap');
                setQuery(cand.uid);
                onSearch(cand.uid);
              },
              style: {
                textAlign: 'left',
                padding: '7px 8px',
                borderRadius: '8px',
                border: '1.8px solid #2b1d16',
                background: '#f9f4e6',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              },
              children: [
                U('div', {
                  style: { fontSize: '12.5px', fontWeight: 900, color: '#2b1d16' },
                  children: `${cand.shopName} · Ngày ${cand.day} · Cấp ${cand.level}`,
                }),
                U('div', {
                  style: { fontSize: '11px', fontWeight: 700, color: '#5c4732' },
                  children: `Tiền: ${P(cand.money)}${cand.decor > 0 ? ` · Decor: ${fmtNum(cand.decor)}` : ''}${cand.lbGlobalRank ? ` · BXH #${cand.lbGlobalRank}` : ''}`,
                }),
                U('div', {
                  style: { fontSize: '10.5px', fontFamily: 'monospace', color: '#6f5c48' },
                  children: `UID: ${cand.uid}`,
                }),
              ],
            }),
          ),
        ),

      // Detail View
      result?.ok &&
        result.mode === 'detail' &&
        sum &&
        idInfo &&
        U(C, {
          children: [
            // Mode Switcher Bar
            U('div', {
              style: {
                display: 'flex',
                gap: '5px',
                alignItems: 'center',
                background: '#efe5cf',
                padding: '4px',
                borderRadius: '9px',
                border: '2px solid #2b1d16',
              },
              children: [
                U('button', {
                  type: 'button',
                  onClick: () => {
                    H.play('tap');
                    setViewMode('summary');
                  },
                  style: {
                    flex: 1,
                    padding: '6px 4px',
                    borderRadius: '7px',
                    border: viewMode === 'summary' ? '2px solid #2b1d16' : '2px solid transparent',
                    background: viewMode === 'summary' ? '#ffe375' : 'transparent',
                    fontSize: '11.5px',
                    fontWeight: 900,
                    cursor: 'pointer',
                  },
                  children: '📊 Hồ sơ theo nhánh',
                }),
                U('button', {
                  type: 'button',
                  onClick: () => {
                    H.play('tap');
                    setViewMode('raw');
                  },
                  style: {
                    flex: 1,
                    padding: '6px 4px',
                    borderRadius: '7px',
                    border: viewMode === 'raw' ? '2px solid #2b1d16' : '2px solid transparent',
                    background: viewMode === 'raw' ? '#a7f3d0' : 'transparent',
                    fontSize: '11.5px',
                    fontWeight: 900,
                    cursor: 'pointer',
                  },
                  children: '📄 Dữ liệu gốc (JSON)',
                }),
                U('button', {
                  type: 'button',
                  disabled: loading,
                  onClick: () => {
                    H.play('tap');
                    onSearch(inspectedUid);
                  },
                  style: {
                    padding: '6px 9px',
                    borderRadius: '7px',
                    border: '1.8px solid #2b1d16',
                    background: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 900,
                    cursor: 'pointer',
                  },
                  children: '↻',
                }),
              ],
            }),

            // SUMMARY VIEW WITH CLEAN BRANCH TABS
            viewMode === 'summary' &&
              U(C, {
                children: [
                  // Top Account Overview Card (Always visible)
                  sectionCard(
                    `🏪 ${idInfo.shopName}`,
                    liveBanned ? '⛔ ĐÃ KHÓA' : liveHidden ? '👁️ ẨN BXH' : diagBadgeText,
                    [
                      // UID + Copy
                      U('div', {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '6px',
                          background: '#f5eedc',
                          padding: '4px 7px',
                          borderRadius: '6px',
                          fontFamily: 'monospace',
                          fontSize: '11px',
                          fontWeight: 800,
                        },
                        children: [
                          U('span', {
                            style: { overflow: 'hidden', textOverflow: 'ellipsis' },
                            children: `UID: ${inspectedUid}`,
                          }),
                          U('button', {
                            type: 'button',
                            onClick: () => onCopy(inspectedUid, 'UID'),
                            style: {
                              fontSize: '10.5px',
                              fontWeight: 900,
                              padding: '2px 7px',
                              borderRadius: '5px',
                              border: '1.2px solid #2b1d16',
                              background: '#ffe375',
                              cursor: 'pointer',
                              flexShrink: 0,
                            },
                            children: 'Chép UID',
                          }),
                        ],
                      }),

                      // 4 Compact KPI Tiles (2x2 Grid)
                      U('div', {
                        style: {
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '5px',
                          marginTop: '2px',
                        },
                        children: [
                          U('div', {
                            style: {
                              background: '#f9f4e6',
                              border: '1.5px solid #d6c5a5',
                              borderRadius: '7px',
                              padding: '5px 7px',
                            },
                            children: [
                              U('div', {
                                style: { fontSize: '10px', fontWeight: 800, color: '#6f5c48' },
                                children: 'Tiến trình & Giờ chơi',
                              }),
                              U('div', {
                                style: { fontSize: '11.5px', fontWeight: 900, color: '#2b1d16' },
                                children: `Cấp ${finInfo?.level ?? 1} · Ngày ${fmtNum(finInfo?.day ?? 1)}`,
                              }),
                              U('div', {
                                style: { fontSize: '10px', fontWeight: 700, color: '#5c4732' },
                                children: `${fmtDuration(idInfo.playTimeSec)} · ${fmtNum(finInfo?.totalServed || 0)} khách`,
                              }),
                            ],
                          }),
                          U('div', {
                            style: {
                              background: '#f9f4e6',
                              border: '1.5px solid #d6c5a5',
                              borderRadius: '7px',
                              padding: '5px 7px',
                            },
                            children: [
                              U('div', {
                                style: { fontSize: '10px', fontWeight: 800, color: '#6f5c48' },
                                children: 'Tổng tài sản ròng',
                              }),
                              U('div', {
                                style: { fontSize: '11.5px', fontWeight: 900, color: '#14532d' },
                                children: P(finInfo?.totalWealth || 0),
                              }),
                              U('div', {
                                style: { fontSize: '10px', fontWeight: 700, color: '#5c4732' },
                                children: `Mặt: ${P(finInfo?.cash || 0)}`,
                              }),
                            ],
                          }),
                          U('div', {
                            style: {
                              background: '#f9f4e6',
                              border: '1.5px solid #d6c5a5',
                              borderRadius: '7px',
                              padding: '5px 7px',
                            },
                            children: [
                              U('div', {
                                style: { fontSize: '10px', fontWeight: 800, color: '#6f5c48' },
                                children: 'Vé Fruit hiện có',
                              }),
                              U('div', {
                                style: { fontSize: '11.5px', fontWeight: 900, color: '#b45309' },
                                children: `${fmtNum(finInfo?.fruitBalance || 0)} Fruit 🍓`,
                              }),
                              U('div', {
                                style: { fontSize: '10px', fontWeight: 700, color: '#5c4732' },
                                children: `Tổng tích lũy: ${fmtNum(finInfo?.fruitTotalWealth || 0)}`,
                              }),
                            ],
                          }),
                          U('div', {
                            style: {
                              background: '#f9f4e6',
                              border: '1.5px solid #d6c5a5',
                              borderRadius: '7px',
                              padding: '5px 7px',
                            },
                            children: [
                              U('div', {
                                style: { fontSize: '10px', fontWeight: 800, color: '#6f5c48' },
                                children: 'Bảng Xếp Hạng',
                              }),
                              U('div', {
                                style: { fontSize: '11.5px', fontWeight: 900, color: '#1e3a8a' },
                                children: `Tiền: ${idInfo.lbGlobalRank ? `#${idInfo.lbGlobalRank}` : '—'} · Nhà: ${idInfo.lbDecorRank ? `#${idInfo.lbDecorRank}` : '—'}`,
                              }),
                              U('div', {
                                style: { fontSize: '10px', fontWeight: 700, color: '#5c4732' },
                                children: saveStatusShort,
                              }),
                            ],
                          }),
                        ],
                      }),

                      kvRow(
                        'Nhân vật & Mã tiệm',
                        `${idInfo.owner === 'chi' ? 'Nữ (Chị)' : idInfo.owner === 'anh' ? 'Nam (Anh)' : 'Chưa rõ'} · FP: ${idInfo.fingerprint || '—'}`,
                        { mono: true },
                      ),
                      kvRow(
                        'Tạo TK / Lưu gần nhất',
                        `${fmtTime(idInfo.createdAt)} → ${fmtTime(idInfo.savedAt || idInfo.updatedAt)}`,
                      ),

                      // Quick Moderation Buttons
                      U('div', {
                        style: { display: 'flex', gap: '5px', marginTop: '3px', flexWrap: 'wrap' },
                        children: [
                          U('button', {
                            type: 'button',
                            onClick: () => onToggleHide(inspectedUid, !liveHidden),
                            style: {
                              flex: 1,
                              padding: '5px 7px',
                              borderRadius: '7px',
                              border: '1.8px solid #2b1d16',
                              background: liveHidden ? '#9be58c' : '#ffe375',
                              fontSize: '11px',
                              fontWeight: 900,
                              cursor: 'pointer',
                            },
                            children: liveHidden ? 'Hiện lại BXH' : '👁️ Ẩn BXH',
                          }),
                          U('button', {
                            type: 'button',
                            onClick: () => onToggleBan(inspectedUid, !liveBanned),
                            style: {
                              flex: 1,
                              padding: '5px 7px',
                              borderRadius: '7px',
                              border: '1.8px solid #2b1d16',
                              background: liveBanned ? '#90caf9' : '#ff6b6b',
                              color: liveBanned ? '#2b1d16' : '#fff',
                              fontSize: '11px',
                              fontWeight: 900,
                              cursor: 'pointer',
                            },
                            children: liveBanned ? 'Mở khóa TK' : '⛔ Khóa TK',
                          }),
                          U('button', {
                            type: 'button',
                            onClick: () => {
                              H.play('tap');
                              onSendMailToUid(inspectedUid);
                            },
                            style: {
                              flex: 1,
                              padding: '5px 7px',
                              borderRadius: '7px',
                              border: '1.8px solid #2b1d16',
                              background: '#dbeafe',
                              fontSize: '11px',
                              fontWeight: 900,
                              cursor: 'pointer',
                            },
                            children: '✉️ Gửi Thư',
                          }),
                          U('button', {
                            type: 'button',
                            onClick: () => {
                              H.play('tap');
                              clawbackUi.open = !clawbackUi.open;
                              clawbackUi.confirmStep = false;
                              clawbackUi.error = '';
                              rerenderClawback();
                            },
                            style: {
                              flex: 1,
                              padding: '5px 7px',
                              borderRadius: '7px',
                              border: '1.8px solid #2b1d16',
                              background: clawbackUi.open ? '#fb923c' : '#fed7aa',
                              color: '#2b1d16',
                              fontSize: '11px',
                              fontWeight: 900,
                              cursor: 'pointer',
                            },
                            children: clawbackUi.open ? '✕ Đóng Thu hồi' : '💸 Thu hồi',
                          }),
                        ],
                      }),
                    ],
                  ),

                  // Inline Admin Clawback Panel (when toggled open)
                  clawbackUi.open &&
                    (() => {
                      const curCash = Math.max(0, Math.round(Number(finInfo?.cash) || 0));
                      const curBank = Math.max(0, Math.round(Number(finInfo?.bankDeposits) || 0));
                      const curFruit = Math.max(0, Math.floor(Number(finInfo?.fruitBalance) || 0));
                      const rawReqMoney = parseNumericInput(clawbackUi.deductMoneyStr);
                      const rawReqFruit = parseNumericInput(clawbackUi.deductFruitStr);
                      const { deductMoney: reqMoney, deductFruit: reqFruit } = sanitizeClawbackAmounts(
                        rawReqMoney,
                        rawReqFruit,
                      );
                      const { estCashDeduct, estBankDeduct, estTotalMoneyDeduct } =
                        estimateClawbackMoneyBreakdown(
                          curCash,
                          curBank,
                          reqMoney,
                          clawbackUi.moneySource,
                        );
                      const estFruitDeduct = Math.min(curFruit, reqFruit);
                      const estAfterCash = curCash - estCashDeduct;
                      const estAfterBank = curBank - estBankDeduct;
                      const estAfterFruit = curFruit - estFruitDeduct;
                      const autoDefaultNotice = buildDefaultClawbackNoticeText(
                        estTotalMoneyDeduct,
                        estFruitDeduct,
                      );
                      const effectiveNoticeMsg = clawbackUi.customNoticeTouched
                        ? clawbackUi.noticeMessage
                        : autoDefaultNotice;

                      const applyPreset = (
                        moneyVal: number,
                        fruitVal: number,
                        nextSource?: ClawbackMoneySource,
                      ) => {
                        H.play('tap');
                        if (nextSource) {
                          clawbackUi.moneySource = nextSource;
                        }
                        clawbackUi.deductMoneyStr = formatClawbackInputDigits(moneyVal, MAX_CLAWBACK_MONEY);
                        clawbackUi.deductFruitStr = formatClawbackInputDigits(fruitVal, MAX_CLAWBACK_FRUIT);
                        clawbackUi.confirmStep = false;
                        clawbackUi.error = '';
                        rerenderClawback();
                      };

                      const onProceedPreview = () => {
                        H.play('tap');
                        clawbackUi.error = '';
                        if (!hasSaveData) {
                          clawbackUi.error = 'Tài khoản này chưa có bản lưu Đám mây để thu hồi.';
                          rerenderClawback();
                          return;
                        }
                        if (reqMoney <= 0 && reqFruit <= 0) {
                          clawbackUi.error = 'Vui lòng nhập số Tiền hoặc số Vé Fruit cần thu hồi lớn hơn 0.';
                          rerenderClawback();
                          return;
                        }
                        if (estTotalMoneyDeduct <= 0 && estFruitDeduct <= 0) {
                          clawbackUi.error =
                            clawbackUi.moneySource === 'bank_only'
                              ? 'Số dư tiền gửi ngân hàng đang là 0, không có gì để thu hồi.'
                              : 'Số dư khả dụng của tài khoản đang là 0, không thể thu hồi thêm.';
                          rerenderClawback();
                          return;
                        }
                        clawbackUi.pendingOpId = `cb_${inspectedUid.slice(0, 12)}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
                        clawbackUi.confirmStep = true;
                        rerenderClawback();
                      };

                      const onExecuteClawback = async () => {
                        if (clawbackUi.busy) return;
                        H.play('tap');
                        clawbackUi.busy = true;
                        clawbackUi.error = '';
                        rerenderClawback();
                        try {
                          const res: AdminClawbackResult = await cloud?.adminClawbackResources?.({
                            targetUid: inspectedUid,
                            deductMoney: reqMoney,
                            deductFruit: reqFruit,
                            moneySource: clawbackUi.moneySource,
                            includeBankDeposits: clawbackUi.moneySource === 'cash_then_bank',
                            sendNotice: clawbackUi.sendNotice,
                            senderName: clawbackUi.senderName.trim() || 'Ban Quản Trị',
                            noticeMessage:
                              clawbackUi.sendNotice && clawbackUi.customNoticeTouched
                                ? effectiveNoticeMsg.trim().slice(0, 180)
                                : '',
                            operationId: clawbackUi.pendingOpId,
                          });
                          if (res?.ok) {
                            H.play('success');
                            clawbackUi.lastResult = res;
                            clawbackUi.confirmStep = false;
                            clawbackUi.deductMoneyStr = '';
                            clawbackUi.deductFruitStr = '';
                            clawbackUi.noticeMessage = '';
                            clawbackUi.customNoticeTouched = false;
                            clawbackUi.pendingOpId = '';
                            rerenderClawback();
                            // Làm mới lại hồ sơ để Admin thấy số dư & Revision mới ngay lập tức
                            onSearch(inspectedUid);
                          } else {
                            H.play('error');
                            let errMsg = res?.error || 'Không thể thu hồi tài nguyên lúc này!';
                            if (res?.httpStatus === 404 && (!res?.error || res?.error === 'Not Found')) {
                              errMsg =
                                'Endpoint /api/admin/clawback chưa có trên Cloudflare Worker — vui lòng deploy lại file cloudflare-worker/worker.js!';
                            }
                            clawbackUi.error = errMsg;
                            clawbackUi.confirmStep = false;
                            rerenderClawback();
                          }
                        } catch {
                          H.play('error');
                          clawbackUi.error = 'Lỗi kết nối khi gọi máy chủ thu hồi.';
                          clawbackUi.confirmStep = false;
                          rerenderClawback();
                        } finally {
                          clawbackUi.busy = false;
                          rerenderClawback();
                        }
                      };

                      return sectionCard(
                        '💸 Thu Hồi Tiền & Vé Fruit (Tự đồng bộ Cloud)',
                        `Rev #${fmtNum(idInfo.revision || 0)}`,
                        [
                          infoBox(
                            `Số dư Cloud hiện tại · Tiền mặt: ${P(curCash)} · Gửi NH: ${P(curBank)} · Vé Fruit: ${fmtNum(curFruit)} 🍓\nKhi xác nhận, Server trừ trực tiếp trên Cloud, tăng phiên bản khóa ép tải về máy (không cho ghi đè ngược) và đẩy đồng bộ tức thì nếu người chơi đang online.`,
                            '#fff7ed',
                            '#7c2d12',
                          ),

                          // Quick presets
                          U('div', {
                            style: { display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' },
                            children: [
                              U('span', {
                                style: { fontSize: '10.5px', fontWeight: 800, color: '#6f5c48' },
                                children: 'Điền nhanh:',
                              }),
                              U('button', {
                                type: 'button',
                                onClick: () => applyPreset(0, 1_000_000),
                                style: {
                                  padding: '2px 7px',
                                  borderRadius: '6px',
                                  border: '1.5px solid #2b1d16',
                                  background: '#fef3c7',
                                  fontSize: '10.5px',
                                  fontWeight: 900,
                                  cursor: 'pointer',
                                },
                                children: '-1.000.000 Vé Fruit',
                              }),
                              curFruit > 0 &&
                                U('button', {
                                  type: 'button',
                                  onClick: () => applyPreset(0, curFruit),
                                  style: {
                                    padding: '2px 7px',
                                    borderRadius: '6px',
                                    border: '1.5px solid #2b1d16',
                                    background: '#ffedd5',
                                    fontSize: '10.5px',
                                    fontWeight: 900,
                                    cursor: 'pointer',
                                  },
                                  children: `Hết Vé Fruit (${fmtNum(curFruit)})`,
                                }),
                              curCash > 0 &&
                                U('button', {
                                  type: 'button',
                                  onClick: () =>
                                    applyPreset(
                                      curCash,
                                      0,
                                      clawbackUi.moneySource === 'bank_only' ? 'cash_only' : clawbackUi.moneySource,
                                    ),
                                  style: {
                                    padding: '2px 7px',
                                    borderRadius: '6px',
                                    border: '1.5px solid #2b1d16',
                                    background: '#fee2e2',
                                    fontSize: '10.5px',
                                    fontWeight: 900,
                                    cursor: 'pointer',
                                  },
                                  children: `Hết Tiền mặt (${P(curCash)})`,
                                }),
                              curBank > 0 &&
                                U('button', {
                                  type: 'button',
                                  onClick: () => applyPreset(curBank, 0, 'bank_only'),
                                  style: {
                                    padding: '2px 7px',
                                    borderRadius: '6px',
                                    border: '1.5px solid #2b1d16',
                                    background: '#dbeafe',
                                    color: '#1e3a8a',
                                    fontSize: '10.5px',
                                    fontWeight: 900,
                                    cursor: 'pointer',
                                  },
                                  children: `Hết gửi NH (${P(curBank)})`,
                                }),
                            ],
                          }),

                          // Inputs row: Fruit + Money
                          U('div', {
                            style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: '2px' },
                            children: [
                              U('label', {
                                style: { display: 'flex', flexDirection: 'column', gap: '3px' },
                                children: [
                                  U('span', {
                                    style: { fontSize: '11px', fontWeight: 900, color: '#9a3412' },
                                    children: '🍓 Số Vé Fruit thu hồi:',
                                  }),
                                  U('input', {
                                    class: 'st-input',
                                    type: 'text',
                                    inputMode: 'numeric',
                                    placeholder: 'vd: 1000000',
                                    value: clawbackUi.deductFruitStr,
                                    disabled: clawbackUi.busy,
                                    onInput: (ev: any) => {
                                      clawbackUi.deductFruitStr = String(ev.currentTarget.value || '').replace(/[^\d]/g, '');
                                      clawbackUi.confirmStep = false;
                                      clawbackUi.error = '';
                                      rerenderClawback();
                                    },
                                    style: {
                                      width: '100%',
                                      boxSizing: 'border-box',
                                      fontFamily: 'monospace',
                                      fontSize: '12px',
                                      fontWeight: 900,
                                    },
                                  }),
                                ],
                              }),
                              U('label', {
                                style: { display: 'flex', flexDirection: 'column', gap: '3px' },
                                children: [
                                  U('span', {
                                    style: { fontSize: '11px', fontWeight: 900, color: '#14532d' },
                                    children:
                                      clawbackUi.moneySource === 'bank_only'
                                        ? '🏦 Số Tiền gửi NH thu hồi (đ):'
                                        : '💵 Số Tiền thu hồi (đ):',
                                  }),
                                  U('input', {
                                    class: 'st-input',
                                    type: 'text',
                                    inputMode: 'numeric',
                                    placeholder: 'vd: 5000000',
                                    value: clawbackUi.deductMoneyStr,
                                    disabled: clawbackUi.busy,
                                    onInput: (ev: any) => {
                                      clawbackUi.deductMoneyStr = String(ev.currentTarget.value || '').replace(/[^\d]/g, '');
                                      clawbackUi.confirmStep = false;
                                      clawbackUi.error = '';
                                      rerenderClawback();
                                    },
                                    style: {
                                      width: '100%',
                                      boxSizing: 'border-box',
                                      fontFamily: 'monospace',
                                      fontSize: '12px',
                                      fontWeight: 900,
                                    },
                                  }),
                                ],
                              }),
                            ],
                          }),

                          // Money deduction source selector (Cash only / Bank only / Cash + Bank)
                          renderClawbackMoneySourceSelector({
                            U,
                            H,
                            P,
                            value: clawbackUi.moneySource,
                            busy: clawbackUi.busy,
                            bankAmount: curBank,
                            onChange: (nextSource) => {
                              clawbackUi.moneySource = nextSource;
                              clawbackUi.confirmStep = false;
                              clawbackUi.error = '';
                              rerenderClawback();
                            },
                          }),

                          // Personal mail notification toggle + editor
                          U('label', {
                            style: {
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '11px',
                              fontWeight: 800,
                              color: '#1e3a8a',
                              cursor: 'pointer',
                            },
                            children: [
                              U('input', {
                                type: 'checkbox',
                                checked: clawbackUi.sendNotice,
                                disabled: clawbackUi.busy,
                                onChange: (ev: any) => {
                                  clawbackUi.sendNotice = Boolean(ev.currentTarget.checked);
                                  clawbackUi.confirmStep = false;
                                  rerenderClawback();
                                },
                              }),
                              U('span', {
                                children: '✉️ Tự động gửi thư thông báo giải thích vào Hộp thư người chơi',
                              }),
                            ],
                          }),

                          clawbackUi.sendNotice &&
                            U('div', {
                              style: {
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px',
                                background: '#f8fafc',
                                border: '1.5px solid #cbd5e1',
                                borderRadius: '8px',
                                padding: '7px 8px',
                              },
                              children: [
                                U('div', {
                                  style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '6px',
                                  },
                                  children: [
                                    U('span', {
                                      style: { fontSize: '10.5px', fontWeight: 900, color: '#334155' },
                                      children: 'Người gửi & Nội dung thư (tối đa 180 ký tự):',
                                    }),
                                    U('span', {
                                      style: { fontSize: '10px', fontWeight: 800, color: '#64748b' },
                                      children: `${effectiveNoticeMsg.length}/180`,
                                    }),
                                  ],
                                }),
                                U('input', {
                                  class: 'st-input',
                                  type: 'text',
                                  maxLength: 40,
                                  placeholder: 'Ban Quản Trị',
                                  value: clawbackUi.senderName,
                                  disabled: clawbackUi.busy,
                                  onInput: (ev: any) => {
                                    clawbackUi.senderName = String(ev.currentTarget.value || '').slice(0, 40);
                                    rerenderClawback();
                                  },
                                  style: {
                                    width: '100%',
                                    boxSizing: 'border-box',
                                    fontSize: '11.5px',
                                    fontWeight: 800,
                                  },
                                }),
                                U('textarea', {
                                  class: 'st-input',
                                  rows: 3,
                                  maxLength: 180,
                                  placeholder: 'Nhập lời giải thích để người chơi yên tâm…',
                                  value: effectiveNoticeMsg,
                                  disabled: clawbackUi.busy,
                                  onInput: (ev: any) => {
                                    clawbackUi.customNoticeTouched = true;
                                    clawbackUi.noticeMessage = String(ev.currentTarget.value || '').slice(0, 180);
                                    rerenderClawback();
                                  },
                                  style: {
                                    width: '100%',
                                    boxSizing: 'border-box',
                                    fontSize: '11.5px',
                                    fontWeight: 700,
                                    lineHeight: 1.38,
                                    padding: '7px 9px',
                                    resize: 'vertical',
                                    minHeight: '76px',
                                  },
                                }),
                              ],
                            }),

                          // Error banner
                          clawbackUi.error &&
                            infoBox(`⚠️ ${clawbackUi.error}`, '#ffe4e6', '#9f1239'),

                          // Last execution success summary
                          clawbackUi.lastResult?.ok &&
                            infoBox(
                              `✅ Đã thu hồi thành công cho ${clawbackUi.lastResult.shopName || inspectedUid} (Cloud Rev #${fmtNum(clawbackUi.lastResult.revision || 0)}):\n` +
                                (Number(clawbackUi.lastResult.deductedFruit) > 0
                                  ? `• Vé Fruit: -${fmtNum(clawbackUi.lastResult.deductedFruit)} (${fmtNum(clawbackUi.lastResult.beforeFruit)} → ${fmtNum(clawbackUi.lastResult.afterFruit)} 🍓)\n`
                                  : '') +
                                (Number(clawbackUi.lastResult.totalDeductedMoney) > 0
                                  ? Number(clawbackUi.lastResult.deductedCash) <= 0 &&
                                    Number(clawbackUi.lastResult.deductedBankDeposits) > 0
                                    ? `• Tiền gửi NH: -${P(clawbackUi.lastResult.deductedBankDeposits || 0)} (${P(clawbackUi.lastResult.beforeBankDeposits || 0)} → ${P(clawbackUi.lastResult.afterBankDeposits || 0)} · Tiền mặt giữ nguyên ${P(clawbackUi.lastResult.afterCash || 0)})\n`
                                    : `• Tiền: -${P(clawbackUi.lastResult.totalDeductedMoney || 0)} (Mặt ${P(clawbackUi.lastResult.beforeCash || 0)} → ${P(clawbackUi.lastResult.afterCash || 0)}${Number(clawbackUi.lastResult.deductedBankDeposits) > 0 ? ` · NH ${P(clawbackUi.lastResult.beforeBankDeposits || 0)} → ${P(clawbackUi.lastResult.afterBankDeposits || 0)}` : ''})\n`
                                  : '') +
                                `• Đồng bộ máy người chơi: ${Number(clawbackUi.lastResult.onlineNotifiedCount) > 0 ? `Đã đẩy lệnh đồng bộ tức thì tới ${clawbackUi.lastResult.onlineNotifiedCount} phiên đang online` : 'Đang offline — game sẽ tự tải bản Cloud mới ngay khi vào game hoặc lưu tiếp theo'}\n` +
                                `• Thư thông báo: ${clawbackUi.lastResult.noticeSent ? 'Đã gửi thành công vào Hộp thư cá nhân' : 'Không gửi thư'}`,
                              '#ecfdf5',
                              '#14532d',
                            ),

                          // Step 1 or Step 2 Action Bar
                          !clawbackUi.confirmStep
                            ? U('div', {
                                style: { display: 'flex', gap: '6px', marginTop: '2px' },
                                children: [
                                  U(W, {
                                    variant: 'red',
                                    size: 'sm',
                                    block: true,
                                    disabled: clawbackUi.busy || !hasSaveData,
                                    onClick: onProceedPreview,
                                    children: '🔍 Xem trước & Xác nhận thu hồi',
                                  }),
                                ],
                              })
                            : U('div', {
                                style: {
                                  background: '#fff1f2',
                                  border: '2px solid #be123c',
                                  borderRadius: '9px',
                                  padding: '8px 9px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '5px',
                                },
                                children: [
                                  U('div', {
                                    style: { fontSize: '11.5px', fontWeight: 900, color: '#881337' },
                                    children: `⚠️ XÁC NHẬN THU HỒI CHO "${idInfo.shopName}" (${inspectedUid}):`,
                                  }),
                                  estFruitDeduct > 0 &&
                                    U('div', {
                                      style: { fontSize: '11px', fontWeight: 800, color: '#2b1d16' },
                                      children: `• Vé Fruit: ${fmtNum(curFruit)} → ${fmtNum(estAfterFruit)} (-${fmtNum(estFruitDeduct)} 🍓)`,
                                    }),
                                  estCashDeduct > 0 &&
                                    U('div', {
                                      style: { fontSize: '11px', fontWeight: 800, color: '#2b1d16' },
                                      children: `• Tiền mặt: ${P(curCash)} → ${P(estAfterCash)} (-${P(estCashDeduct)})`,
                                    }),
                                  estBankDeduct > 0 &&
                                    U('div', {
                                      style: { fontSize: '11px', fontWeight: 800, color: '#1e3a8a' },
                                      children: `• Tiền gửi NH: ${P(curBank)} → ${P(estAfterBank)} (-${P(estBankDeduct)})${clawbackUi.moneySource === 'bank_only' ? ` · Tiền mặt giữ nguyên (${P(curCash)})` : ''}`,
                                    }),
                                  U('div', {
                                    style: { fontSize: '10.5px', fontWeight: 700, color: '#6f5c48' },
                                    children: `• Cloud Rev sẽ tăng lên #${fmtNum((Number(idInfo.revision) || 0) + 1)} (khóa ghi đè ngược) · ${clawbackUi.sendNotice ? 'Có gửi thư thông báo' : 'Không gửi thư'}`,
                                  }),
                                  U('div', {
                                    style: { display: 'flex', gap: '6px', marginTop: '2px' },
                                    children: [
                                      U(W, {
                                        variant: 'paper',
                                        size: 'sm',
                                        disabled: clawbackUi.busy,
                                        onClick: () => {
                                          H.play('tap');
                                          clawbackUi.confirmStep = false;
                                          rerenderClawback();
                                        },
                                        style: { flex: 1 },
                                        children: 'Hủy',
                                      }),
                                      U(W, {
                                        variant: 'red',
                                        size: 'sm',
                                        disabled: clawbackUi.busy,
                                        onClick: onExecuteClawback,
                                        style: { flex: 1.8 },
                                        children: clawbackUi.busy ? 'Đang thu hồi…' : '✅ Thực hiện thu hồi ngay',
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                        ],
                        '#fffbf5',
                      );
                    })(),

                  // Branch Selector Pills (Chia từng nhánh dễ hiểu)
                  U('div', {
                    style: {
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '4px',
                      background: '#f3ead8',
                      padding: '5px',
                      borderRadius: '10px',
                      border: '2px solid #2b1d16',
                    },
                    children: branchTabs.map((tab) => {
                      const isSel = activeBranch === tab.id;
                      return U('button', {
                        key: tab.id,
                        type: 'button',
                        onClick: () => {
                          H.play('tap');
                          setRawSection(`branch:${tab.id}`);
                        },
                        style: {
                          padding: '5px 4px',
                          borderRadius: '7px',
                          border: isSel ? '1.8px solid #2b1d16' : '1.5px solid rgba(43,29,22,0.2)',
                          background: isSel
                            ? tab.alert
                              ? '#fecaca'
                              : '#ffe375'
                            : '#fffdf7',
                          color: '#2b1d16',
                          fontSize: '10.8px',
                          fontWeight: 900,
                          cursor: 'pointer',
                          textAlign: 'center',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        },
                        children: tab.label,
                      });
                    }),
                  }),

                  // Active Branch Content (Zero duplication)
                  (activeBranch === 'hack' || activeBranch === 'all') && renderHackBranch(),
                  (activeBranch === 'finance' || activeBranch === 'all') && renderFinanceBranch(),
                  (activeBranch === 'shop' || activeBranch === 'all') && renderShopAndEnterprisesBranch(),
                  (activeBranch === 'house' || activeBranch === 'all') && renderHouseBranch(),
                  (activeBranch === 'social' || activeBranch === 'all') && renderSocialBranch(),
                ],
              }),

            // RAW DOCUMENTS JSON VIEW
            viewMode === 'raw' &&
              formattedRaw &&
              sectionCard(
                '📄 Tài Liệu Gốc Đầy Đủ (JSON)',
                `${formattedRaw.shownLines}/${formattedRaw.totalLines} dòng`,
                [
                  U('div', {
                    style: { display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '4px' },
                    children: Object.entries(rawSectionsMap).map(([k, info]) =>
                      U('button', {
                        key: k,
                        type: 'button',
                        onClick: () => {
                          H.play('tap');
                          setRawSection(k);
                        },
                        style: {
                          padding: '3px 7px',
                          borderRadius: '6px',
                          border: '1.5px solid #2b1d16',
                          background: activeRawKey === k ? '#fde047' : '#fff',
                          fontSize: '10.5px',
                          fontWeight: 900,
                          cursor: 'pointer',
                        },
                        children: info.label,
                      }),
                    ),
                  }),
                  U('div', {
                    style: { display: 'flex', gap: '5px', alignItems: 'center', marginBottom: '4px' },
                    children: [
                      U('input', {
                        class: 'st-input',
                        type: 'text',
                        placeholder: 'Lọc theo từ khóa (vd: money, coupon, catRoom, gcApplied…)',
                        value: rawFilter,
                        onInput: (ev: any) => setRawFilter(ev.currentTarget.value),
                        style: {
                          flex: 1,
                          minWidth: 0,
                          boxSizing: 'border-box',
                          fontSize: '11.5px',
                          fontFamily: 'monospace',
                        },
                      }),
                      U('button', {
                        type: 'button',
                        onClick: () => {
                          try {
                            const fullText = JSON.stringify(activeRawEntry?.data ?? null, null, 2) || 'null';
                            onCopy(fullText, activeRawEntry?.label || 'JSON');
                          } catch {}
                        },
                        style: {
                          padding: '6px 9px',
                          borderRadius: '7px',
                          border: '1.8px solid #2b1d16',
                          background: '#a7f3d0',
                          fontSize: '11px',
                          fontWeight: 900,
                          cursor: 'pointer',
                          flexShrink: 0,
                        },
                        children: '📋 Chép JSON',
                      }),
                    ],
                  }),
                  U('pre', {
                    style: {
                      margin: 0,
                      padding: '8px',
                      borderRadius: '8px',
                      border: '1.5px solid #2b1d16',
                      background: '#1e1b18',
                      color: '#fef3c7',
                      fontSize: '10.5px',
                      lineHeight: 1.4,
                      fontFamily: 'monospace',
                      maxHeight: '340px',
                      overflow: 'auto',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    },
                    children: formattedRaw.text,
                  }),
                ],
              ),
          ],
        }),
    ],
  });
}

interface StandaloneClawbackHistoryItem {
  at: number;
  uid: string;
  shopName: string;
  deductedFruit: number;
  deductedMoney: number;
  revision: number;
  onlineCount: number;
  noticeSent: boolean;
}

interface StandaloneClawbackPreviewInfo {
  uid: string;
  shopName: string;
  day: number;
  level: number;
  revision: number;
  cash: number;
  bankDeposits: number;
  fruitBalance: number;
}

interface StandaloneClawbackUiState {
  targetUid: string;
  deductFruitStr: string;
  deductMoneyStr: string;
  moneySource: ClawbackMoneySource;
  sendNotice: boolean;
  senderName: string;
  noticeMessage: string;
  customNoticeTouched: boolean;
  confirmStep: boolean;
  pendingOpId: string;
  busy: boolean;
  error: string;
  lastResult: AdminClawbackResult | null;
  previewBusy: boolean;
  previewError: string;
  previewInfo: StandaloneClawbackPreviewInfo | null;
  history: StandaloneClawbackHistoryItem[];
}

const standaloneClawbackUi: StandaloneClawbackUiState = {
  targetUid: '',
  deductFruitStr: '',
  deductMoneyStr: '',
  moneySource: 'cash_only',
  sendNotice: true,
  senderName: 'Ban Quản Trị',
  noticeMessage: '',
  customNoticeTouched: false,
  confirmStep: false,
  pendingOpId: '',
  busy: false,
  error: '',
  lastResult: null,
  previewBusy: false,
  previewError: '',
  previewInfo: null,
  history: [],
};

export interface AdminStandaloneClawbackRenderArgs {
  U: any;
  W: any;
  C: any;
  P: (n: number) => string;
  H: { play: (id: string) => void };
  cloud: any;
  onInspectUid?: (uid: string) => void;
}

export function renderAdminStandaloneClawbackTab({
  U,
  W,
  C,
  P,
  H,
  cloud,
  onInspectUid,
}: AdminStandaloneClawbackRenderArgs) {
  const rerender = () => {
    try {
      cloud?.emit?.();
    } catch {}
  };

  const cleanUid = standaloneClawbackUi.targetUid.trim();
  const hasMatchedPreview =
    Boolean(standaloneClawbackUi.previewInfo) && standaloneClawbackUi.previewInfo!.uid === cleanUid;
  const pv = hasMatchedPreview ? standaloneClawbackUi.previewInfo! : null;

  const parsedAmounts = sanitizeClawbackAmounts(
    parseNumericInput(standaloneClawbackUi.deductMoneyStr),
    parseNumericInput(standaloneClawbackUi.deductFruitStr),
  );
  const estFruitDeduct = pv ? Math.min(pv.fruitBalance, parsedAmounts.deductFruit) : parsedAmounts.deductFruit;
  const standaloneBreakdown = pv
    ? estimateClawbackMoneyBreakdown(
        pv.cash,
        pv.bankDeposits,
        parsedAmounts.deductMoney,
        standaloneClawbackUi.moneySource,
      )
    : {
        estCashDeduct: standaloneClawbackUi.moneySource === 'bank_only' ? 0 : parsedAmounts.deductMoney,
        estBankDeduct: standaloneClawbackUi.moneySource === 'bank_only' ? parsedAmounts.deductMoney : 0,
        estTotalMoneyDeduct: parsedAmounts.deductMoney,
      };
  const estCashDeduct = standaloneBreakdown.estCashDeduct;
  const estBankDeduct = standaloneBreakdown.estBankDeduct;

  const autoDefaultNotice = buildDefaultClawbackNoticeText(
    standaloneBreakdown.estTotalMoneyDeduct,
    estFruitDeduct,
  );
  const effectiveNoticeMsg = standaloneClawbackUi.customNoticeTouched
    ? standaloneClawbackUi.noticeMessage
    : autoDefaultNotice;

  const onQuickCheckBalance = async () => {
    if (standaloneClawbackUi.previewBusy || standaloneClawbackUi.busy) return;
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(cleanUid)) {
      standaloneClawbackUi.previewError = 'Vui lòng nhập UID hợp lệ trước khi xem nhanh số dư.';
      rerender();
      return;
    }
    H.play('tap');
    standaloneClawbackUi.previewBusy = true;
    standaloneClawbackUi.previewError = '';
    rerender();
    try {
      const res: AdminInspectResult = await cloud.adminInspectPlayer(cleanUid);
      if (res?.ok && res.mode === 'detail' && res.summary) {
        const id = res.summary.identity;
        const fin = res.summary.finance;
        standaloneClawbackUi.previewInfo = {
          uid: id?.uid || cleanUid,
          shopName: id?.shopName || 'Tiệm Trái Cây',
          day: Math.max(1, Math.floor(Number(id?.day) || 1)),
          level: Math.max(1, Math.floor(Number(id?.level) || 1)),
          revision: Math.max(0, Math.floor(Number(id?.revision) || 0)),
          cash: Math.round(Number(fin?.cash) || 0),
          bankDeposits: Math.max(0, Math.round(Number(fin?.bankDeposits) || 0)),
          fruitBalance: Math.max(0, Math.floor(Number(fin?.fruitBalance) || 0)),
        };
        if (id?.uid && id.uid !== cleanUid) {
          standaloneClawbackUi.targetUid = id.uid;
        }
        standaloneClawbackUi.previewError = '';
      } else {
        standaloneClawbackUi.previewInfo = null;
        standaloneClawbackUi.previewError =
          res?.error || 'Không tìm thấy bản lưu Đám mây cho UID này.';
      }
    } catch (e: any) {
      standaloneClawbackUi.previewInfo = null;
      standaloneClawbackUi.previewError = e?.message || 'Lỗi tra cứu nhanh số dư.';
    } finally {
      standaloneClawbackUi.previewBusy = false;
      rerender();
    }
  };

  const onProceedPreview = () => {
    H.play('tap');
    standaloneClawbackUi.error = '';
    standaloneClawbackUi.lastResult = null;
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(cleanUid)) {
      standaloneClawbackUi.error = 'Vui lòng nhập UID tài khoản hợp lệ (3–128 ký tự).';
      standaloneClawbackUi.confirmStep = false;
      rerender();
      return;
    }
    if (parsedAmounts.deductFruit <= 0 && parsedAmounts.deductMoney <= 0) {
      standaloneClawbackUi.error = 'Vui lòng nhập số Vé Fruit hoặc số Tiền cần thu hồi lớn hơn 0.';
      standaloneClawbackUi.confirmStep = false;
      rerender();
      return;
    }
    if (pv && estFruitDeduct <= 0 && estCashDeduct + estBankDeduct <= 0) {
      standaloneClawbackUi.error =
        standaloneClawbackUi.moneySource === 'bank_only'
          ? 'Số dư tiền gửi ngân hàng hiện tại đang là 0 nên không có gì để thu hồi.'
          : 'Số dư khả dụng hiện tại của mục đã chọn đang là 0 nên không có gì để thu hồi.';
      standaloneClawbackUi.confirmStep = false;
      rerender();
      return;
    }
    standaloneClawbackUi.pendingOpId = `cb_q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    standaloneClawbackUi.confirmStep = true;
    rerender();
  };

  const onExecute = async () => {
    if (standaloneClawbackUi.busy) return;
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(cleanUid)) {
      standaloneClawbackUi.error = 'UID tài khoản không hợp lệ.';
      standaloneClawbackUi.confirmStep = false;
      rerender();
      return;
    }
    H.play('tap');
    standaloneClawbackUi.busy = true;
    standaloneClawbackUi.error = '';
    rerender();
    try {
      const res: AdminClawbackResult = await cloud.adminClawbackResources({
        targetUid: cleanUid,
        deductMoney: parsedAmounts.deductMoney,
        deductFruit: parsedAmounts.deductFruit,
        moneySource: standaloneClawbackUi.moneySource,
        includeBankDeposits: standaloneClawbackUi.moneySource === 'cash_then_bank',
        sendNotice: standaloneClawbackUi.sendNotice,
        senderName: standaloneClawbackUi.senderName.trim() || 'Ban Quản Trị',
        noticeMessage:
          standaloneClawbackUi.sendNotice && standaloneClawbackUi.customNoticeTouched
            ? effectiveNoticeMsg.trim().slice(0, 180)
            : '',
        operationId: standaloneClawbackUi.pendingOpId || undefined,
      });
      if (!res?.ok) {
        standaloneClawbackUi.error = res?.error || 'Thu hồi thất bại, vui lòng thử lại.';
        standaloneClawbackUi.confirmStep = false;
      } else {
        H.play('success');
        standaloneClawbackUi.lastResult = res;
        standaloneClawbackUi.confirmStep = false;
        standaloneClawbackUi.pendingOpId = '';
        standaloneClawbackUi.deductFruitStr = '';
        standaloneClawbackUi.deductMoneyStr = '';
        standaloneClawbackUi.customNoticeTouched = false;
        standaloneClawbackUi.noticeMessage = '';
        standaloneClawbackUi.previewInfo = {
          uid: cleanUid,
          shopName: res.shopName || pv?.shopName || 'Tiệm Trái Cây',
          day: pv?.day || 1,
          level: pv?.level || 1,
          revision: Number(res.revision) || (pv ? pv.revision + 1 : 1),
          cash: Number(res.afterCash ?? pv?.cash ?? 0),
          bankDeposits: Number(res.afterBankDeposits ?? pv?.bankDeposits ?? 0),
          fruitBalance: Number(res.afterFruit ?? pv?.fruitBalance ?? 0),
        };
        standaloneClawbackUi.history = [
          {
            at: Date.now(),
            uid: cleanUid,
            shopName: res.shopName || cleanUid,
            deductedFruit: Number(res.deductedFruit) || 0,
            deductedMoney: Number(res.totalDeductedMoney) || 0,
            revision: Number(res.revision) || 0,
            onlineCount: Number(res.onlineNotifiedCount) || 0,
            noticeSent: Boolean(res.noticeSent),
          },
          ...standaloneClawbackUi.history,
        ].slice(0, 15);
      }
    } catch (e: any) {
      standaloneClawbackUi.error = e?.message || 'Lỗi kết nối máy chủ khi thu hồi.';
      standaloneClawbackUi.confirmStep = false;
    } finally {
      standaloneClawbackUi.busy = false;
      rerender();
    }
  };

  const quickUids: Array<{ uid: string; label: string }> = [];
  const seenQuick = new Set<string>();
  const reportsList = Array.isArray(cloud?.securityReports) ? cloud.securityReports : [];
  for (const r of reportsList.slice(0, 6)) {
    if (r?.targetUid && !seenQuick.has(r.targetUid)) {
      seenQuick.add(r.targetUid);
      quickUids.push({ uid: r.targetUid, label: `🚨 ${r.targetShop || r.targetUid.slice(0, 8)}` });
    }
  }

  return U(C, {
    children: [
      U('div', {
        style: {
          background: '#fffbf5',
          border: '2.5px solid #be123c',
          borderRadius: '12px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        },
        children: [
          // Header
          U('div', {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
            },
            children: [
              U('div', {
                style: { fontSize: '13px', fontWeight: 900, color: '#881337' },
                children: '💸 Thu Hồi Nhanh Tiền & Vé Fruit',
              }),
              U('span', {
                style: {
                  fontSize: '10px',
                  fontWeight: 900,
                  padding: '2px 7px',
                  borderRadius: '6px',
                  border: '1.5px solid #2b1d16',
                  background: '#ffe375',
                  color: '#2b1d16',
                  flexShrink: 0,
                },
                children: 'Không cần soi trước',
              }),
            ],
          }),

          // Description
          U('div', {
            style: {
              background: '#fff7ed',
              borderRadius: '7px',
              padding: '6px 8px',
              fontSize: '10.8px',
              color: '#7c2d12',
              fontWeight: 700,
              lineHeight: 1.45,
              border: '1px solid #fed7aa',
            },
            children:
              'Nhập thẳng UID và số lượng cần thu hồi. Server sẽ tự trừ trực tiếp trên Cloud (tự kẹp về 0, không bị âm), nâng khóa phiên bản ép đồng bộ (chặn ghi đè ngược), đẩy cập nhật tức thì nếu đang online và gửi thư giải thích.',
          }),

          // UID input row + optional balance peek
          U('div', {
            style: { display: 'flex', flexDirection: 'column', gap: '4px' },
            children: [
              U('label', {
                style: { fontSize: '11px', fontWeight: 900, color: '#2b1d16' },
                children: '👤 UID tài khoản cần thu hồi:',
              }),
              U('div', {
                style: { display: 'flex', gap: '5px', alignItems: 'center' },
                children: [
                  U('input', {
                    class: 'st-input',
                    type: 'text',
                    placeholder: 'Dán UID người chơi (vd: aBc123XyZ...)',
                    value: standaloneClawbackUi.targetUid,
                    disabled: standaloneClawbackUi.busy,
                    onInput: (ev: any) => {
                      standaloneClawbackUi.targetUid = String(ev.currentTarget.value || '');
                      standaloneClawbackUi.confirmStep = false;
                      standaloneClawbackUi.error = '';
                      standaloneClawbackUi.previewError = '';
                      rerender();
                    },
                    style: {
                      flex: 1,
                      minWidth: 0,
                      boxSizing: 'border-box',
                      fontSize: '12px',
                      fontWeight: 800,
                      fontFamily: 'monospace',
                    },
                  }),
                  U('button', {
                    type: 'button',
                    disabled: standaloneClawbackUi.previewBusy || standaloneClawbackUi.busy || !cleanUid,
                    onClick: onQuickCheckBalance,
                    style: {
                      padding: '7px 9px',
                      borderRadius: '8px',
                      border: '1.8px solid #2b1d16',
                      background: '#e0f2fe',
                      color: '#0c4a6e',
                      fontSize: '11px',
                      fontWeight: 900,
                      cursor: standaloneClawbackUi.previewBusy ? 'wait' : 'pointer',
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                    },
                    children: standaloneClawbackUi.previewBusy ? 'Đang xem…' : '🔎 Xem số dư',
                  }),
                ],
              }),
            ],
          }),

          // Quick UID chips from security reports if any
          quickUids.length > 0 &&
            U('div', {
              style: { display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' },
              children: [
                U('span', {
                  style: { fontSize: '10px', fontWeight: 800, color: '#6f5c48' },
                  children: 'Chọn nhanh:',
                }),
                ...quickUids.map((q) =>
                  U('button', {
                    key: q.uid,
                    type: 'button',
                    disabled: standaloneClawbackUi.busy,
                    onClick: () => {
                      H.play('tap');
                      standaloneClawbackUi.targetUid = q.uid;
                      standaloneClawbackUi.confirmStep = false;
                      standaloneClawbackUi.error = '';
                      standaloneClawbackUi.previewError = '';
                      rerender();
                    },
                    style: {
                      padding: '2px 7px',
                      borderRadius: '6px',
                      border: '1.5px solid #2b1d16',
                      background: cleanUid === q.uid ? '#fde047' : '#fff',
                      color: '#2b1d16',
                      fontSize: '10px',
                      fontWeight: 900,
                      cursor: 'pointer',
                    },
                    children: q.label,
                  }),
                ),
              ],
            }),

          // Optional quick balance preview result
          standaloneClawbackUi.previewError &&
            U('div', {
              style: {
                background: '#ffe4e6',
                borderRadius: '7px',
                padding: '5px 8px',
                fontSize: '10.8px',
                color: '#9f1239',
                fontWeight: 800,
                border: '1px solid #fecdd3',
              },
              children: `⚠️ ${standaloneClawbackUi.previewError}`,
            }),

          pv &&
            U('div', {
              style: {
                background: '#f0f9ff',
                border: '1.8px solid #0369a1',
                borderRadius: '8px',
                padding: '7px 9px',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
              },
              children: [
                U('div', {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                  },
                  children: [
                    U('span', {
                      style: { fontSize: '11.5px', fontWeight: 900, color: '#0c4a6e' },
                      children: `🏪 ${pv.shopName} · Rev #${fmtNum(pv.revision)}`,
                    }),
                    onInspectUid &&
                      U('button', {
                        type: 'button',
                        onClick: () => {
                          H.play('tap');
                          onInspectUid(pv.uid);
                        },
                        style: {
                          padding: '2px 6px',
                          borderRadius: '5px',
                          border: '1.5px solid #2b1d16',
                          background: '#bae6fd',
                          color: '#0c4a6e',
                          fontSize: '10px',
                          fontWeight: 900,
                          cursor: 'pointer',
                        },
                        children: '🔍 Soi chi tiết',
                      }),
                  ],
                }),
                U('div', {
                  style: { fontSize: '11px', fontWeight: 800, color: '#1e293b' },
                  children: `Tiền mặt: ${P(pv.cash)} · Gửi NH: ${P(pv.bankDeposits)} · Vé Fruit: ${fmtNum(pv.fruitBalance)} 🍓`,
                }),
              ],
            }),

          // Quick preset buttons
          U('div', {
            style: { display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' },
            children: [
              U('span', {
                style: { fontSize: '10.5px', fontWeight: 800, color: '#6f5c48' },
                children: 'Điền nhanh:',
              }),
              U('button', {
                type: 'button',
                disabled: standaloneClawbackUi.busy,
                onClick: () => {
                  H.play('tap');
                  standaloneClawbackUi.deductFruitStr = '1000000';
                  standaloneClawbackUi.confirmStep = false;
                  standaloneClawbackUi.error = '';
                  rerender();
                },
                style: {
                  padding: '3px 8px',
                  borderRadius: '6px',
                  border: '1.5px solid #2b1d16',
                  background: '#fef08a',
                  fontSize: '10.5px',
                  fontWeight: 900,
                  cursor: 'pointer',
                },
                children: '-1.000.000 Vé Fruit',
              }),
              U('button', {
                type: 'button',
                disabled: standaloneClawbackUi.busy,
                onClick: () => {
                  H.play('tap');
                  standaloneClawbackUi.deductFruitStr = '500000';
                  standaloneClawbackUi.confirmStep = false;
                  standaloneClawbackUi.error = '';
                  rerender();
                },
                style: {
                  padding: '3px 8px',
                  borderRadius: '6px',
                  border: '1.5px solid #2b1d16',
                  background: '#ffedd5',
                  fontSize: '10.5px',
                  fontWeight: 900,
                  cursor: 'pointer',
                },
                children: '-500.000 Vé Fruit',
              }),
              pv &&
                pv.fruitBalance > 0 &&
                U('button', {
                  type: 'button',
                  disabled: standaloneClawbackUi.busy,
                  onClick: () => {
                    H.play('tap');
                    standaloneClawbackUi.deductFruitStr = formatClawbackInputDigits(
                      pv.fruitBalance,
                      MAX_CLAWBACK_FRUIT,
                    );
                    standaloneClawbackUi.confirmStep = false;
                    standaloneClawbackUi.error = '';
                    rerender();
                  },
                  style: {
                    padding: '3px 8px',
                    borderRadius: '6px',
                    border: '1.5px solid #2b1d16',
                    background: '#fde68a',
                    fontSize: '10.5px',
                    fontWeight: 900,
                    cursor: 'pointer',
                  },
                  children: `Hết Vé (${fmtNum(pv.fruitBalance)})`,
                }),
              pv &&
                pv.cash > 0 &&
                U('button', {
                  type: 'button',
                  disabled: standaloneClawbackUi.busy,
                  onClick: () => {
                    H.play('tap');
                    if (standaloneClawbackUi.moneySource === 'bank_only') {
                      standaloneClawbackUi.moneySource = 'cash_only';
                    }
                    standaloneClawbackUi.deductMoneyStr = formatClawbackInputDigits(
                      pv.cash,
                      MAX_CLAWBACK_MONEY,
                    );
                    standaloneClawbackUi.confirmStep = false;
                    standaloneClawbackUi.error = '';
                    rerender();
                  },
                  style: {
                    padding: '3px 8px',
                    borderRadius: '6px',
                    border: '1.5px solid #2b1d16',
                    background: '#fecdd3',
                    fontSize: '10.5px',
                    fontWeight: 900,
                    cursor: 'pointer',
                  },
                  children: `Hết Tiền mặt (${P(pv.cash)})`,
                }),
              pv &&
                pv.bankDeposits > 0 &&
                U('button', {
                  type: 'button',
                  disabled: standaloneClawbackUi.busy,
                  onClick: () => {
                    H.play('tap');
                    standaloneClawbackUi.moneySource = 'bank_only';
                    standaloneClawbackUi.deductMoneyStr = formatClawbackInputDigits(
                      pv.bankDeposits,
                      MAX_CLAWBACK_MONEY,
                    );
                    standaloneClawbackUi.confirmStep = false;
                    standaloneClawbackUi.error = '';
                    rerender();
                  },
                  style: {
                    padding: '3px 8px',
                    borderRadius: '6px',
                    border: '1.5px solid #2b1d16',
                    background: '#dbeafe',
                    color: '#1e3a8a',
                    fontSize: '10.5px',
                    fontWeight: 900,
                    cursor: 'pointer',
                  },
                  children: `Hết gửi NH (${P(pv.bankDeposits)})`,
                }),
            ],
          }),

          // Inputs: Fruit & Money
          U('div', {
            style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' },
            children: [
              U('div', {
                style: { display: 'flex', flexDirection: 'column', gap: '3px' },
                children: [
                  U('label', {
                    style: { fontSize: '10.8px', fontWeight: 900, color: '#9a3412' },
                    children: '🍓 Số Vé Fruit thu hồi:',
                  }),
                  U('input', {
                    class: 'st-input',
                    type: 'text',
                    inputMode: 'numeric',
                    placeholder: 'vd: 1000000',
                    value: standaloneClawbackUi.deductFruitStr,
                    disabled: standaloneClawbackUi.busy,
                    onInput: (ev: any) => {
                      standaloneClawbackUi.deductFruitStr = String(ev.currentTarget.value || '').replace(
                        /[^\d]/g,
                        '',
                      );
                      standaloneClawbackUi.confirmStep = false;
                      standaloneClawbackUi.error = '';
                      rerender();
                    },
                    style: {
                      width: '100%',
                      boxSizing: 'border-box',
                      fontSize: '12px',
                      fontWeight: 900,
                      fontFamily: 'monospace',
                    },
                  }),
                ],
              }),
              U('div', {
                style: { display: 'flex', flexDirection: 'column', gap: '3px' },
                children: [
                  U('label', {
                    style: { fontSize: '10.8px', fontWeight: 900, color: '#14532d' },
                    children:
                      standaloneClawbackUi.moneySource === 'bank_only'
                        ? '🏦 Số Tiền gửi NH thu hồi (đ):'
                        : '💵 Số Tiền thu hồi (đ):',
                  }),
                  U('input', {
                    class: 'st-input',
                    type: 'text',
                    inputMode: 'numeric',
                    placeholder: 'vd: 5000000',
                    value: standaloneClawbackUi.deductMoneyStr,
                    disabled: standaloneClawbackUi.busy,
                    onInput: (ev: any) => {
                      standaloneClawbackUi.deductMoneyStr = String(ev.currentTarget.value || '').replace(
                        /[^\d]/g,
                        '',
                      );
                      standaloneClawbackUi.confirmStep = false;
                      standaloneClawbackUi.error = '';
                      rerender();
                    },
                    style: {
                      width: '100%',
                      boxSizing: 'border-box',
                      fontSize: '12px',
                      fontWeight: 900,
                      fontFamily: 'monospace',
                    },
                  }),
                ],
              }),
            ],
          }),

          // Money deduction source selector (Cash only / Bank only / Cash + Bank)
          renderClawbackMoneySourceSelector({
            U,
            H,
            P,
            value: standaloneClawbackUi.moneySource,
            busy: standaloneClawbackUi.busy,
            bankAmount: pv ? pv.bankDeposits : undefined,
            onChange: (nextSource) => {
              standaloneClawbackUi.moneySource = nextSource;
              standaloneClawbackUi.confirmStep = false;
              standaloneClawbackUi.error = '';
              rerender();
            },
          }),

          // Option: auto send notice mail
          U('label', {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              fontWeight: 900,
              color: '#1e3a8a',
              cursor: 'pointer',
            },
            children: [
              U('input', {
                type: 'checkbox',
                checked: standaloneClawbackUi.sendNotice,
                disabled: standaloneClawbackUi.busy,
                onChange: (ev: any) => {
                  standaloneClawbackUi.sendNotice = Boolean(ev.currentTarget.checked);
                  rerender();
                },
              }),
              '✉️ Tự động gửi thư thông báo giải thích vào Hộp thư người chơi',
            ],
          }),

          // Mail composer
          standaloneClawbackUi.sendNotice &&
            U('div', {
              style: {
                background: '#f8fafc',
                border: '1.5px solid #cbd5e1',
                borderRadius: '8px',
                padding: '7px 8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
              },
              children: [
                U('div', {
                  style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' },
                  children: [
                    U('span', {
                      style: { fontSize: '10.5px', fontWeight: 900, color: '#334155' },
                      children: 'Người gửi & Nội dung thư (tối đa 180 ký tự):',
                    }),
                    U('span', {
                      style: { fontSize: '10px', fontWeight: 800, color: '#64748b' },
                      children: `${effectiveNoticeMsg.length}/180`,
                    }),
                  ],
                }),
                U('input', {
                  class: 'st-input',
                  type: 'text',
                  maxLength: 40,
                  placeholder: 'Ban Quản Trị',
                  value: standaloneClawbackUi.senderName,
                  disabled: standaloneClawbackUi.busy,
                  onInput: (ev: any) => {
                    standaloneClawbackUi.senderName = String(ev.currentTarget.value || '').slice(0, 40);
                    rerender();
                  },
                  style: { width: '100%', boxSizing: 'border-box', fontSize: '11.5px', fontWeight: 800 },
                }),
                U('textarea', {
                  class: 'st-input',
                  rows: 3,
                  maxLength: 180,
                  placeholder: 'Nhập lời giải thích để người chơi yên tâm…',
                  value: effectiveNoticeMsg,
                  disabled: standaloneClawbackUi.busy,
                  onInput: (ev: any) => {
                    standaloneClawbackUi.customNoticeTouched = true;
                    standaloneClawbackUi.noticeMessage = String(ev.currentTarget.value || '').slice(0, 180);
                    rerender();
                  },
                  style: {
                    width: '100%',
                    boxSizing: 'border-box',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    lineHeight: 1.38,
                    padding: '7px 9px',
                    resize: 'vertical',
                    minHeight: '76px',
                  },
                }),
              ],
            }),

          // Error banner
          standaloneClawbackUi.error &&
            U('div', {
              style: {
                background: '#ffe4e6',
                borderRadius: '7px',
                padding: '6px 8px',
                fontSize: '11px',
                color: '#9f1239',
                fontWeight: 800,
                border: '1px solid #fecdd3',
                whiteSpace: 'pre-line',
              },
              children: `⚠️ ${standaloneClawbackUi.error}`,
            }),

          // Success summary banner
          standaloneClawbackUi.lastResult?.ok &&
            U('div', {
              style: {
                background: '#ecfdf5',
                borderRadius: '8px',
                padding: '7px 9px',
                fontSize: '11px',
                color: '#14532d',
                fontWeight: 800,
                lineHeight: 1.5,
                border: '1.5px solid #86efac',
                whiteSpace: 'pre-line',
              },
              children:
                `✅ Đã thu hồi thành công cho ${standaloneClawbackUi.lastResult.shopName || standaloneClawbackUi.lastResult.targetUid} (Cloud Rev #${fmtNum(standaloneClawbackUi.lastResult.revision || 0)}):\n` +
                (Number(standaloneClawbackUi.lastResult.deductedFruit) > 0
                  ? `• Vé Fruit: -${fmtNum(standaloneClawbackUi.lastResult.deductedFruit)} (${fmtNum(standaloneClawbackUi.lastResult.beforeFruit)} → ${fmtNum(standaloneClawbackUi.lastResult.afterFruit)} 🍓)\n`
                  : '') +
                (Number(standaloneClawbackUi.lastResult.totalDeductedMoney) > 0
                  ? Number(standaloneClawbackUi.lastResult.deductedCash) <= 0 &&
                    Number(standaloneClawbackUi.lastResult.deductedBankDeposits) > 0
                    ? `• Tiền gửi NH: -${P(standaloneClawbackUi.lastResult.deductedBankDeposits || 0)} (${P(standaloneClawbackUi.lastResult.beforeBankDeposits || 0)} → ${P(standaloneClawbackUi.lastResult.afterBankDeposits || 0)} · Tiền mặt giữ nguyên ${P(standaloneClawbackUi.lastResult.afterCash || 0)})\n`
                    : `• Tiền: -${P(standaloneClawbackUi.lastResult.totalDeductedMoney || 0)} (Mặt ${P(standaloneClawbackUi.lastResult.beforeCash || 0)} → ${P(standaloneClawbackUi.lastResult.afterCash || 0)}${Number(standaloneClawbackUi.lastResult.deductedBankDeposits) > 0 ? ` · NH ${P(standaloneClawbackUi.lastResult.beforeBankDeposits || 0)} → ${P(standaloneClawbackUi.lastResult.afterBankDeposits || 0)}` : ''})\n`
                  : '') +
                `• Đồng bộ máy người chơi: ${Number(standaloneClawbackUi.lastResult.onlineNotifiedCount) > 0 ? `Đã đẩy lệnh đồng bộ tức thì tới ${standaloneClawbackUi.lastResult.onlineNotifiedCount} phiên đang online` : 'Đang offline — game sẽ tự tải bản Cloud mới ngay khi vào game hoặc lưu tiếp theo'}\n` +
                `• Thư thông báo: ${standaloneClawbackUi.lastResult.noticeSent ? 'Đã gửi thành công vào Hộp thư cá nhân' : 'Không gửi thư'}`,
            }),

          // Step 1 or Step 2 Action Bar
          !standaloneClawbackUi.confirmStep
            ? U(W, {
                variant: 'red',
                size: 'sm',
                block: true,
                disabled: standaloneClawbackUi.busy,
                onClick: onProceedPreview,
                children: '🔍 Xem trước & Xác nhận thu hồi',
              })
            : U('div', {
                style: {
                  background: '#fff1f2',
                  border: '2px solid #be123c',
                  borderRadius: '9px',
                  padding: '8px 9px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                },
                children: [
                  U('div', {
                    style: { fontSize: '11.5px', fontWeight: 900, color: '#881337' },
                    children: `⚠️ XÁC NHẬN THU HỒI CHO ${pv ? `"${pv.shopName}" (${cleanUid})` : `UID: ${cleanUid}`}:`,
                  }),
                  parsedAmounts.deductFruit > 0 &&
                    U('div', {
                      style: { fontSize: '11px', fontWeight: 800, color: '#2b1d16' },
                      children: pv
                        ? `• Vé Fruit: ${fmtNum(pv.fruitBalance)} → ${fmtNum(Math.max(0, pv.fruitBalance - estFruitDeduct))} (-${fmtNum(estFruitDeduct)} 🍓)`
                        : `• Vé Fruit cần trừ: tối đa -${fmtNum(parsedAmounts.deductFruit)} 🍓 (tự kẹp không âm)`,
                    }),
                  parsedAmounts.deductMoney > 0 &&
                    U('div', {
                      style: { fontSize: '11px', fontWeight: 800, color: '#2b1d16' },
                      children: pv
                        ? standaloneClawbackUi.moneySource === 'bank_only'
                          ? `• Tiền gửi NH: ${P(pv.bankDeposits)} → ${P(Math.max(0, pv.bankDeposits - estBankDeduct))} (-${P(estBankDeduct)}) · Tiền mặt giữ nguyên (${P(pv.cash)})`
                          : `• Tiền: Mặt ${P(pv.cash)} → ${P(pv.cash - estCashDeduct)}${estBankDeduct > 0 ? ` · NH ${P(pv.bankDeposits)} → ${P(Math.max(0, pv.bankDeposits - estBankDeduct))} (-${P(estBankDeduct)})` : ''}`
                        : `• Tiền cần trừ: tối đa -${P(parsedAmounts.deductMoney)}${
                            standaloneClawbackUi.moneySource === 'bank_only'
                              ? ' (chỉ trừ sổ gửi ngân hàng, giữ nguyên tiền mặt)'
                              : standaloneClawbackUi.moneySource === 'cash_then_bank'
                                ? ' (tiền mặt trước, thiếu trừ tiếp ngân hàng)'
                                : ' (chỉ tiền mặt)'
                          }`,
                    }),
                  U('div', {
                    style: { fontSize: '10.5px', fontWeight: 700, color: '#6f5c48' },
                    children: `• Nâng Cloud Rev${pv ? ` lên #${fmtNum(pv.revision + 1)}` : ''} (khóa ghi đè ngược) · ${standaloneClawbackUi.sendNotice ? 'Có gửi thư thông báo' : 'Không gửi thư'}`,
                  }),
                  U('div', {
                    style: { display: 'flex', gap: '6px', marginTop: '2px' },
                    children: [
                      U(W, {
                        variant: 'paper',
                        size: 'sm',
                        disabled: standaloneClawbackUi.busy,
                        onClick: () => {
                          H.play('tap');
                          standaloneClawbackUi.confirmStep = false;
                          rerender();
                        },
                        style: { flex: 1 },
                        children: 'Hủy',
                      }),
                      U(W, {
                        variant: 'red',
                        size: 'sm',
                        disabled: standaloneClawbackUi.busy,
                        onClick: onExecute,
                        style: { flex: 1.8 },
                        children: standaloneClawbackUi.busy ? 'Đang thu hồi…' : '✅ Thực hiện thu hồi ngay',
                      }),
                    ],
                  }),
                ],
              }),
        ],
      }),

      // Session History Log
      standaloneClawbackUi.history.length > 0 &&
        U('div', {
          style: {
            marginTop: '8px',
            background: '#fffdf7',
            border: '2px solid #2b1d16',
            borderRadius: '11px',
            padding: '8px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          },
          children: [
            U('div', {
              style: { fontSize: '11.5px', fontWeight: 900, color: '#2b1d16' },
              children: `🧾 Đã thu hồi trong phiên này (${standaloneClawbackUi.history.length}):`,
            }),
            ...standaloneClawbackUi.history.map((item, idx) =>
              U('div', {
                key: `${item.uid}_${item.at}_${idx}`,
                style: {
                  background: '#f8f2e4',
                  borderRadius: '7px',
                  padding: '5px 8px',
                  border: '1px solid #e6d8be',
                  fontSize: '10.5px',
                  fontWeight: 800,
                  color: '#2b1d16',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                },
                children: [
                  U('div', {
                    style: { display: 'flex', justifyContent: 'space-between', gap: '6px' },
                    children: [
                      U('span', { children: `${item.shopName} (${item.uid})` }),
                      U('span', { style: { color: '#6f5c48' }, children: `Rev #${fmtNum(item.revision)}` }),
                    ],
                  }),
                  U('div', {
                    style: { color: '#9f1239' },
                    children:
                      [
                        item.deductedFruit > 0 ? `-${fmtNum(item.deductedFruit)} Vé Fruit` : '',
                        item.deductedMoney > 0 ? `-${P(item.deductedMoney)}` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') +
                      ` · ${item.onlineCount > 0 ? `Online (${item.onlineCount})` : 'Offline'}` +
                      (item.noticeSent ? ' · Đã gửi thư' : ''),
                  }),
                ],
              }),
            ),
          ],
        }),
    ],
  });
}

if (typeof window !== 'undefined') {
  (window as any)[Symbol.for('ttc.admin.inspect.v1')] = renderAdminInspectTab;
  (window as any)[Symbol.for('ttc.admin.clawback.v1')] = renderAdminStandaloneClawbackTab;
}
