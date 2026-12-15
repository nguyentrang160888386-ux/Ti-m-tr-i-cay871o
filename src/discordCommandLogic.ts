import { neutralizeDiscordMentions } from './feedbackLogic';

function clampField(text: string, max = 1000): string {
  const s = neutralizeDiscordMentions(String(text || '').trim());
  if (!s) return '';
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export interface DiscordSlashOptionDef {
  name: string;
  description: string;
  type: number; // 3 = STRING
  required?: boolean;
  choices?: Array<{ name: string; value: string }>;
}

export interface DiscordSlashCommandDef {
  name: string;
  description: string;
  type: number; // 1 = CHAT_INPUT
  dm_permission: boolean;
  default_member_permissions: string; // '0' = hidden by default except server owner/configured roles
  options: DiscordSlashOptionDef[];
}

export const DISCORD_ADMIN_COMMANDS: DiscordSlashCommandDef[] = [
  {
    name: 'soi',
    description: 'Soi hồ sơ người chơi (nhập UID, tên tiệm hoặc mã giới thiệu)',
    type: 1,
    dm_permission: false,
    default_member_permissions: '0',
    options: [
      {
        name: 'tu_khoa',
        description: 'UID, tên tiệm (có dấu/không dấu) hoặc mã giới thiệu',
        type: 3,
        required: true,
      },
    ],
  },
  {
    name: 'ban',
    description: 'Khóa vĩnh viễn tài khoản người chơi & gỡ khỏi BXH',
    type: 1,
    dm_permission: false,
    default_member_permissions: '0',
    options: [
      {
        name: 'uid',
        description: 'UID tài khoản cần khóa',
        type: 3,
        required: true,
      },
      {
        name: 'ly_do',
        description: 'Lý do khóa tài khoản (lưu vào Nhật ký Admin)',
        type: 3,
        required: false,
      },
    ],
  },
  {
    name: 'unban',
    description: 'Mở khóa tài khoản người chơi đã bị Ban',
    type: 1,
    dm_permission: false,
    default_member_permissions: '0',
    options: [
      {
        name: 'uid',
        description: 'UID tài khoản cần mở khóa',
        type: 3,
        required: true,
      },
      {
        name: 'ly_do',
        description: 'Ghi chú lý do mở khóa (tùy chọn)',
        type: 3,
        required: false,
      },
    ],
  },
  {
    name: 'an-bxh',
    description: 'Ẩn hoặc hiện lại tài khoản trên BXH toàn server',
    type: 1,
    dm_permission: false,
    default_member_permissions: '0',
    options: [
      {
        name: 'uid',
        description: 'UID tài khoản cần chỉnh trạng thái BXH',
        type: 3,
        required: true,
      },
      {
        name: 'che_do',
        description: 'Chọn ẩn hoặc hiện lại trên BXH',
        type: 3,
        required: true,
        choices: [
          { name: 'Ẩn khỏi BXH', value: 'an' },
          { name: 'Hiện lại lên BXH', value: 'hien' },
        ],
      },
      {
        name: 'ly_do',
        description: 'Ghi chú lý do (tùy chọn)',
        type: 3,
        required: false,
      },
    ],
  },
];

export function hexToUint8Array(hex: string): Uint8Array | null {
  if (typeof hex !== 'string') return null;
  const clean = hex.trim();
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
    return null;
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function isFreshDiscordTimestamp(
  tsRaw: string,
  nowSec = Math.floor(Date.now() / 1000),
  maxSkewSec = 300,
): boolean {
  if (typeof tsRaw !== 'string' || !/^\d{9,12}$/.test(tsRaw.trim())) {
    return false;
  }
  const ts = parseInt(tsRaw.trim(), 10);
  if (!Number.isFinite(ts)) return false;
  return Math.abs(nowSec - ts) <= maxSkewSec;
}

export async function verifyDiscordEd25519Signature(opts: {
  publicKeyHex: string;
  signatureHex: string;
  timestamp: string;
  rawBody: string;
  nowSec?: number;
}): Promise<boolean> {
  try {
    if (!isFreshDiscordTimestamp(opts.timestamp, opts.nowSec)) {
      return false;
    }
    const pubBytes = hexToUint8Array(opts.publicKeyHex);
    const sigBytes = hexToUint8Array(opts.signatureHex);
    if (!pubBytes || pubBytes.length !== 32 || !sigBytes || sigBytes.length !== 64) {
      return false;
    }
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return false;
    const pubBuf = pubBytes.buffer.slice(pubBytes.byteOffset, pubBytes.byteOffset + pubBytes.byteLength) as ArrayBuffer;
    const sigBuf = sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer;
    const msgBytes = new TextEncoder().encode(`${opts.timestamp.trim()}${opts.rawBody}`);
    const msgBuf = msgBytes.buffer.slice(msgBytes.byteOffset, msgBytes.byteOffset + msgBytes.byteLength) as ArrayBuffer;

    let key: CryptoKey;
    let verifyAlg: AlgorithmIdentifier = 'Ed25519';
    try {
      key = await subtle.importKey('raw', pubBuf, { name: 'Ed25519' }, false, ['verify']);
    } catch {
      verifyAlg = 'NODE-ED25519';
      key = await subtle.importKey(
        'raw',
        pubBuf,
        { name: 'NODE-ED25519', namedCurve: 'NODE-ED25519' } as EcKeyImportParams,
        false,
        ['verify'],
      );
    }
    return await subtle.verify(verifyAlg, key, sigBuf, msgBuf);
  } catch {
    return false;
  }
}

export function parseDiscordIdAllowlist(raw?: string): Set<string> {
  const out = new Set<string>();
  if (typeof raw !== 'string') return out;
  for (const part of raw.split(/[\s,;]+/)) {
    const clean = part.trim();
    if (/^\d{15,22}$/.test(clean)) {
      out.add(clean);
    }
  }
  return out;
}

export interface DiscordAdminAuthResult {
  ok: boolean;
  reason?: string;
  callerId?: string;
  callerTag?: string;
  guildId?: string;
  channelId?: string;
}

export function authorizeDiscordAdminInteraction(opts: {
  interaction: any;
  adminUserIdsRaw: string;
  adminGuildIdsRaw?: string;
  adminChannelIdsRaw?: string;
  expectedAppId?: string;
}): DiscordAdminAuthResult {
  const ix = opts.interaction;
  if (!ix || typeof ix !== 'object') {
    return { ok: false, reason: 'Dữ liệu lệnh Discord không hợp lệ.' };
  }
  const cleanExpectedAppId = String(opts.expectedAppId || '').trim();
  if (/^\d{15,22}$/.test(cleanExpectedAppId)) {
    const gotAppId = String(ix.application_id || '').trim();
    if (gotAppId !== cleanExpectedAppId) {
      return { ok: false, reason: 'Application ID không khớp cấu hình máy chủ.' };
    }
  }

  const allowedUsers = parseDiscordIdAllowlist(opts.adminUserIdsRaw);
  if (allowedUsers.size === 0) {
    return {
      ok: false,
      reason: 'Máy chủ chưa cấu hình Secret DISCORD_ADMIN_USER_ID trên Cloudflare Worker.',
    };
  }

  const callerUser = ix.member?.user && typeof ix.member.user === 'object' ? ix.member.user : ix.user;
  const callerId = String(callerUser?.id || '').trim();
  if (!/^\d{15,22}$/.test(callerId) || !allowedUsers.has(callerId)) {
    return {
      ok: false,
      reason: '⛔ Tài khoản Discord của bạn không có quyền dùng lệnh quản trị game.',
    };
  }

  const guildId = String(ix.guild_id || '').trim();
  const allowedGuilds = parseDiscordIdAllowlist(opts.adminGuildIdsRaw);
  if (allowedGuilds.size > 0 && (!guildId || !allowedGuilds.has(guildId))) {
    return {
      ok: false,
      reason: '⛔ Lệnh quản trị chỉ được phép chạy trong Server Discord Admin đã chỉ định.',
    };
  }

  const channelId = String(ix.channel_id || '').trim();
  const allowedChannels = parseDiscordIdAllowlist(opts.adminChannelIdsRaw);
  if (allowedChannels.size > 0 && (!channelId || !allowedChannels.has(channelId))) {
    return {
      ok: false,
      reason: '⛔ Vui lòng chạy lệnh này đúng kênh quản trị đã cấu hình.',
    };
  }

  const uname = String(callerUser?.global_name || callerUser?.username || callerId).trim();
  const callerTag = clampField(neutralizeDiscordMentions(uname), 60) || callerId;
  return {
    ok: true,
    callerId,
    callerTag,
    guildId,
    channelId,
  };
}

export function extractDiscordCommandOptions(interaction: any): Record<string, string> {
  const out: Record<string, string> = {};
  const list = interaction?.data?.options;
  if (!Array.isArray(list)) return out;
  for (const item of list) {
    if (!item || typeof item.name !== 'string') continue;
    if (item.value !== undefined && item.value !== null) {
      out[item.name] = String(item.value).trim();
    }
  }
  return out;
}

export function formatCompactVnd(raw: number): string {
  const n = Number(raw);
  if (!Number.isFinite(n)) return '0đ';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(Math.round(n));
  if (abs >= 1_000_000_000_000) return `${sign}${(abs / 1_000_000_000_000).toFixed(2)} nghìn tỷ đ`;
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)} tỷ đ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)} triệu đ`;
  return `${sign}${abs.toLocaleString('vi-VN')}đ`;
}

export function buildDiscordSoiCandidatesEmbed(
  query: string,
  candidates: any[],
  sentAtText = '',
) {
  const safeQ = clampField(query, 60);
  const topList = (Array.isArray(candidates) ? candidates : []).slice(0, 12);
  const lines = topList.map((c, idx) => {
    const shop = clampField(c?.shopName || 'Tiệm Trái Cây', 36);
    const uid = clampField(c?.uid || '', 64);
    const day = Math.max(1, Math.floor(Number(c?.day) || 1));
    const lv = Math.max(1, Math.floor(Number(c?.level) || 1));
    const money = formatCompactVnd(Number(c?.money) || 0);
    return `**${idx + 1}. ${shop}** — Ngày ${day} · Lv.${lv} · ${money}\n└ UID: \`${uid}\``;
  });

  return {
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: '🔍 KẾT QUẢ TÌM KIẾM HỒ SƠ' },
        title: clampField(`Tìm thấy ${candidates.length} tiệm khớp từ khóa "${safeQ}"`, 240),
        description: clampField(
          `${lines.join('\n')}\n\n💡 Copy mã **UID** bên trên rồi chạy \`/soi tu_khoa:<UID>\` để xem chi tiết!`,
          3600,
        ),
        color: 0x0ea5e9,
        footer: {
          text: clampField(
            sentAtText ? `Tra cứu quản trị · ${sentAtText}` : 'Tra cứu quản trị · Tiệm Trái Cây',
            200,
          ),
        },
      },
    ],
  };
}

const SOI_PET_NAME_MAP: Record<string, string> = {
  cat: 'Mèo Mướp',
  meo_muop: 'Mèo Mướp',
  shiba: 'Bé Shiba',
};

const SOI_UNIT_NAME_MAP: Record<string, string> = {
  main: 'Tiệm chính',
  branch2: 'Chi nhánh 2',
  xuong: 'Xưởng chế biến',
  vua: 'Vựa trái cây đêm',
};

const SOI_DISTRICT_NAME_MAP: Record<string, string> = {
  q1: 'Quận 1 (Mặt tiền trung tâm)',
  q10: 'Quận 10 (Khu sinh viên)',
  q5: 'Quận 5 (Phố chợ sầm uất)',
};

const SOI_EQUIP_NAME_MAP: Record<string, string> = {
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

const SOI_ORCHARD_NAME_MAP: Record<string, string> = {
  cai_be: 'Vườn Xoài Cát Cái Bè',
  ben_tre: 'Vườn Dừa Xiêm Bến Tre',
  vinh_long: 'Vườn Bưởi Năm Roi Vĩnh Long',
  lai_vung: 'Vườn Quýt Hồng Lai Vung',
  long_khanh: 'Vườn Chôm Chôm Long Khánh',
  cai_mon: 'Vườn Sầu Riêng Cái Mơn',
  da_lat: 'Vườn Dâu Tây Đà Lạt',
  phan_thiet: 'Vườn Thanh Long Phan Thiết',
};

const SOI_GENERATOR_NAME_MAP: Record<string, string> = {
  gen_mini: 'Máy phát Mini',
  gen_2kw: 'Máy phát 2kW',
  gen_5kw: 'Máy phát 5kW',
  gen_ind: 'Máy phát 15kW',
  gen_15kw: 'Máy phát 15kW',
  gen_solar: 'Điện mặt trời + Pin',
};

const SOI_RING_NAME_MAP: Record<string, string> = {
  ring_co_la: 'Nhẫn Cỏ Lá',
  ring_bac: 'Nhẫn Bạc Ánh Trăng',
  ring_vang: 'Nhẫn Vàng Sơn Thủy',
  ring_kim_cuong: 'Nhẫn Kim Cương Vĩnh Cửu',
  ring_phuong_hoang: 'Nhẫn Phượng Hoàng Lửa',
};

const SOI_FRUIT_NAME_MAP: Record<string, string> = {
  dua_hau: 'Dưa hấu',
  xoai: 'Xoài',
  oi: 'Ổi',
  coc: 'Cóc',
  thom: 'Thơm',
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

function fmtSoiInt(n: any): string {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  return Math.round(v).toLocaleString('vi-VN');
}

function fmtSoiFrac(n: any): string {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return '0';
  return (Math.round(v * 100) / 100).toLocaleString('vi-VN');
}

function fmtSoiDuration(secRaw: any): string {
  const sec = Math.max(0, Math.floor(Number(secRaw) || 0));
  if (sec <= 0) return '0 phút';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}g ${m}p`;
  return `${m}p ${sec % 60}s`;
}

function fmtSoiTimeMs(msRaw: any): string {
  const n = Number(msRaw) || 0;
  if (n <= 0) return 'Chưa có';
  try {
    return new Date(n).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false });
  } catch {
    return String(n);
  }
}

export function measureDiscordEmbedsTotalChars(embeds: any[]): number {
  let total = 0;
  for (const emb of embeds || []) {
    if (!emb || typeof emb !== 'object') continue;
    total += String(emb.title || '').length;
    total += String(emb.description || '').length;
    total += String(emb.author?.name || '').length;
    total += String(emb.footer?.text || '').length;
    if (Array.isArray(emb.fields)) {
      for (const f of emb.fields) {
        total += String(f?.name || '').length;
        total += String(f?.value || '').length;
      }
    }
  }
  return total;
}

export function enforceDiscordEmbedsBudget(embeds: any[], maxTotalChars = 5600): any[] {
  const list = (Array.isArray(embeds) ? embeds : []).slice(0, 10);
  for (const emb of list) {
    if (emb.author?.name) emb.author.name = clampField(emb.author.name, 240);
    if (emb.title) emb.title = clampField(emb.title, 240);
    if (emb.description) emb.description = clampField(emb.description, 3500);
    if (emb.footer?.text) emb.footer.text = clampField(emb.footer.text, 200);
    if (Array.isArray(emb.fields)) {
      emb.fields = emb.fields.slice(0, 25).map((f: any) => ({
        name: clampField(f?.name || '•', 200) || '•',
        value: clampField(f?.value || '—', 950) || '—',
        inline: Boolean(f?.inline),
      }));
    }
  }

  // Giảm dần các field dài nhất nếu tổng ký tự vượt ngưỡng 5600 (dưới giới hạn cứng 6000 của Discord)
  let guard = 0;
  while (measureDiscordEmbedsTotalChars(list) > maxTotalChars && guard < 40) {
    guard++;
    const over = measureDiscordEmbedsTotalChars(list) - maxTotalChars;
    let longestField: any = null;
    for (const emb of list) {
      for (const f of emb.fields || []) {
        if (!longestField || String(f.value || '').length > String(longestField.value || '').length) {
          longestField = f;
        }
      }
    }
    if (!longestField || String(longestField.value || '').length <= 80) break;
    const cur = String(longestField.value);
    const cut = Math.min(cur.length - 60, Math.max(40, over + 20));
    const nextLen = Math.max(60, cur.length - cut);
    longestField.value = `${cur.slice(0, nextLen).trimEnd()}…`;
  }
  return list;
}

export function buildDiscordSoiPlayerEmbed(inspectRes: any, sentAtText = '') {
  const s = inspectRes?.summary || {};
  const id = s.identity || {};
  const diag = s.diagnostics || {};
  const fin = s.finance || {};
  const acGrants = s.acGrants || null;
  const shop = s.shop || null;
  const ent = s.enterprises || null;
  const house = s.house || null;
  const soc = s.socialAndEvents || null;
  const verdict = diag.verdict || {};

  const uid = clampField(id.uid || 'unknown', 80);
  const shopName = clampField(id.shopName || 'Tiệm Trái Cây', 64) || 'Tiệm Trái Cây';
  const isBanned = Boolean(id.isBanned);
  const isHidden = Boolean(id.isHiddenFromLb);

  const statusParts: string[] = [];
  if (isBanned) statusParts.push('⛔ ĐANG BỊ KHÓA (BAN)');
  else statusParts.push('✅ Đang hoạt động');
  if (isHidden) statusParts.push('🙈 Đang ẩn BXH');

  const hackPct = Math.max(0, Math.min(100, Math.round(Number(verdict.hackPct) || 0)));
  const normalPct = Math.max(0, Math.min(100, Math.round(Number(verdict.normalPct ?? 100 - hackPct))));
  const verdictLvl = String(verdict.verdictLevel || 'clean');
  const verdictLabel = clampField(verdict.verdictLabel || 'BÌNH THƯỜNG', 80);
  const color = isBanned
    ? 0xdc2626
    : verdictLvl === 'critical' || verdictLvl === 'high' || hackPct >= 60
      ? 0xef4444
      : verdictLvl === 'medium' || hackPct >= 30
        ? 0xf59e0b
        : 0x10b981;

  const hasSaveData = Boolean(diag && diag.hasSaveData !== false && (s.finance || id.hasDecodedSave));
  const day = Math.max(1, Math.floor(Number(fin.day) || 1));
  const level = Math.max(1, Math.floor(Number(fin.level) || 1));
  const saveSourceText =
    id.saveSource === 'firestore'
      ? `Firestore (Rev #${fmtSoiInt(id.revision)})`
      : id.saveSource === 'rtdb_backup'
        ? `RTDB Backup (Rev #${fmtSoiInt(id.revision)})`
        : id.hasFirestoreAccount
          ? 'Có Doc (Chưa giải mã Save)'
          : 'Chưa lưu Cloud';

  const ownerLabel = id.owner === 'chi' ? 'Nữ (Chị)' : id.owner === 'anh' ? 'Nam (Anh)' : 'Chưa rõ';
  const rankParts: string[] = [];
  if (id.lbGlobalRank) {
    rankParts.push(
      `Tiền: **#${fmtSoiInt(id.lbGlobalRank)}**${id.lbGlobalMoney !== null && id.lbGlobalMoney !== undefined ? ` (${formatCompactVnd(id.lbGlobalMoney)})` : ''}`,
    );
  } else {
    rankParts.push('Tiền: Chưa lên Top');
  }
  if (id.lbDecorRank) {
    rankParts.push(
      `Nhà: **#${fmtSoiInt(id.lbDecorRank)}**${id.lbDecorScore !== null && id.lbDecorScore !== undefined ? ` (${fmtSoiInt(id.lbDecorScore)}đ)` : ''}`,
    );
  } else {
    rankParts.push('Nhà: Chưa lên Top');
  }

  // Đối chiếu nguồn Fruit như trong Admin Inspect Web UI
  const selfFruitDiff = Number(diag.selfEarnedFruit ?? 0);
  const knownLocalHouseAndCatFruit =
    Math.max(0, Math.floor(Number(house?.decorBp) || 0)) +
    Math.max(0, Math.floor(Number(house?.hcp?.n) || 0)) +
    Math.max(0, Math.floor(Number(house?.ccp?.n) || 0)) +
    Math.max(0, Math.floor(Number(house?.hrw?.t) || 0));
  const unexplainedFruit = selfFruitDiff - knownLocalHouseAndCatFruit;

  const reasons: any[] = Array.isArray(verdict.reasons) ? verdict.reasons : [];
  const reasonLines = reasons.slice(0, 6).map((r) => {
    const tone = String(r?.tone || 'good');
    const icon = tone === 'danger' ? '🚨' : tone === 'warn' ? '⚠️' : '✅';
    const dNum = Number(r?.delta) || 0;
    const deltaTag = dNum !== 0 ? ` (${dNum > 0 ? `+${dNum}` : dNum}%)` : '';
    return `${icon} **${clampField(r?.title || '', 70)}${deltaTag}**: ${clampField(r?.detail || '', 130)}`;
  });

  const structuralText =
    Array.isArray(diag.structuralIssues) && diag.structuralIssues.length > 0
      ? `⚠️ ${diag.structuralIssues.slice(0, 3).join(' · ')}`
      : diag.impossibleFlags
        ? '⚠️ Có chỉ số vượt giới hạn'
        : '✅ Toàn vẹn, không có số lẻ RAM';

  // === EMBED 1: TỔNG QUAN & CHẨN ĐOÁN ANTI-HACK ===
  const embed1Fields: Array<{ name: string; value: string; inline: boolean }> = [
    {
      name: '📋 Định danh & Cloud Save',
      value: clampField(
        [
          `Trạng thái: **${statusParts.join(' · ')}**`,
          `Nhân vật: **${ownerLabel}** · Mã tiệm (FP): \`${id.fingerprint || '—'}\`${id.seed ? ` · Seed: \`${id.seed}\`` : ''}`,
          `Nguồn Save: **${saveSourceText}**`,
          `Tạo TK: ${fmtSoiTimeMs(id.createdAt)} · Lưu gần nhất: ${fmtSoiTimeMs(id.savedAt || id.updatedAt)}`,
        ].join('\n'),
        950,
      ),
      inline: false,
    },
    {
      name: '📅 Tiến trình & BXH',
      value: clampField(
        [
          `Ngày **${fmtSoiInt(day)}** · Cấp **${fmtSoiInt(level)}** · Uy tín: **${fmtSoiInt(fin.reputation)}**`,
          `Giờ chơi: **${fmtSoiDuration(id.playTimeSec)}** · Đã phục vụ: **${fmtSoiInt(fin.totalServed)} khách**`,
          rankParts.join('\n'),
        ].join('\n'),
        512,
      ),
      inline: true,
    },
    {
      name: '🛡️ Chẩn Đoán Anti-Hack',
      value: clampField(
        [
          `Kết luận: **${verdictLabel}** (${hackPct}% nghi vấn · ${normalPct}% hợp lệ)`,
          `Cấu trúc: ${structuralText}`,
          `Tự cày: **${formatCompactVnd(diag.selfEarnedWealth || 0)}** (~${formatCompactVnd(diag.avgDailyWealthExGrants || 0)}/ngày)`,
          `Nguồn Fruit: Tổng **${fmtSoiInt(fin.fruitTotalWealth || 0)}** = Server ${fmtSoiInt(diag.serverFruitGranted || 0)} + Nhà/Mèo ${fmtSoiInt(knownLocalHouseAndCatFruit)} + Khác ${fmtSoiInt(unexplainedFruit)}`,
        ].join('\n'),
        700,
      ),
      inline: true,
    },
  ];
  if (reasonLines.length > 0) {
    embed1Fields.push({
      name: '🔎 Chi tiết dấu hiệu thẩm định',
      value: clampField(reasonLines.join('\n'), 950),
      inline: false,
    });
  }

  const embed1 = {
    author: { name: '🔍 HỒ SƠ CHI TIẾT NGƯỜI CHƠI · DISCORD ADMIN' },
    title: clampField(`${shopName} (${uid})`, 240),
    color,
    fields: embed1Fields,
  };

  // === EMBED 2: TÀI CHÍNH, NGÂN HÀNG & NGUỒN PHÁT SERVER ===
  const breakdownPairs: string[] = [];
  if (fin.breakdown && typeof fin.breakdown === 'object') {
    const b = fin.breakdown;
    const mapLabels: Array<[string, any]> = [
      ['Nâng cấp tiệm', b.shopUpgrades],
      ['Thiết bị 2 tiệm', b.shopEquipment],
      ['Vựa đêm', b.vuaAssets],
      ['Xưởng', b.xuongAssets],
      ['Quỹ Chuỗi', b.chuoiAssets],
      ['Thương cảng', b.portAssets],
      ['Mặt bằng mua đứt', b.premisesAssets],
      ['Cổ phần Nhà vườn', b.orchardAssets],
      ['Báo hiếu Má', b.momGoalsPaid],
      ['Đất & nhà 100 cấp', b.houseLotMoney],
      ['Decor nhà/sân', b.houseDecorMoney],
      ['Công nợ Vựa', b.vuaOpenDebts],
      ['Hoàn thuế chờ nhận', b.taxCredit],
    ];
    for (const [lbl, val] of mapLabels) {
      if (Number(val) > 0) breakdownPairs.push(`${lbl}: **${formatCompactVnd(val)}**`);
    }
  }

  const depositsList = Array.isArray(fin.depositsList) ? fin.depositsList : [];
  const activeLoansList = Array.isArray(fin.activeLoansList) ? fin.activeLoansList : [];
  const bankDetailsLines: string[] = [];
  if (depositsList.length > 0) {
    const depStr = depositsList
      .slice(0, 3)
      .map(
        (d: any, i: number) =>
          `• Sổ #${i + 1}: ${formatCompactVnd(d.amount)} (${d.termDays}d · ${Math.round((Number(d.rate) || 0) * 1000) / 10}% · N${d.startDay}→${d.matureDay})`,
      )
      .join('\n');
    bankDetailsLines.push(
      depStr + (depositsList.length > 3 ? `\n• … và ${depositsList.length - 3} sổ gửi khác` : ''),
    );
  }
  if (activeLoansList.length > 0) {
    const loanStr = activeLoansList
      .slice(0, 3)
      .map(
        (ln: any) =>
          `• ${clampField(ln.label || 'Khoản vay', 32)}: Nợ ${formatCompactVnd(ln.balance)}/${formatCompactVnd(ln.principal)}${ln.late > 0 ? ` (Trễ ${ln.late} kỳ)` : ''}`,
      )
      .join('\n');
    bankDetailsLines.push(
      loanStr + (activeLoansList.length > 3 ? `\n• … và ${activeLoansList.length - 3} khoản vay khác` : ''),
    );
  }

  const acGrantsText = acGrants
    ? `Tiền đã cấp: **${formatCompactVnd(acGrants.money || 0)}** (Chờ nhận: ${formatCompactVnd(acGrants.unackedMoney || 0)})\nVé Fruit đã cấp: **${fmtSoiInt(acGrants.fruit || 0)}** (Chờ nhận: ${fmtSoiInt(acGrants.unackedFruit || 0)})${acGrants.updatedAt > 0 ? `\nCập nhật sổ Server: ${fmtSoiTimeMs(acGrants.updatedAt)}` : ''}`
    : 'Chưa từng nhận Tiền hoặc Vé Fruit từ sự kiện Server / Giftcode / Thư Admin.';

  const embed2Fields: Array<{ name: string; value: string; inline: boolean }> = hasSaveData
    ? [
        {
          name: '💵 Tiền mặt, Ngân hàng & Vé Fruit',
          value: clampField(
            [
              `Tiền mặt: **${formatCompactVnd(fin.cash || 0)}** (Đỉnh: ${formatCompactVnd(id.peakMoney || 0)})`,
              `Gửi tiết kiệm (${fmtSoiInt(fin.depositsCount || 0)} sổ): **${formatCompactVnd(fin.bankDeposits || 0)}**`,
              `Nợ vay (${fmtSoiInt(fin.activeLoansCount ?? fin.loansCount ?? 0)} khoản): **${formatCompactVnd(fin.bankDebt || 0)}**${fin.overdraftDebt > 0 ? ` (Thấu chi ${formatCompactVnd(fin.overdraftDebt)})` : ''}${fin.badDebtUntil > 0 ? ` · Nợ xấu tới N${fin.badDebtUntil}` : ''}`,
              `Thanh khoản ròng: **${formatCompactVnd(fin.netLiquid || 0)}**`,
              `Vé Fruit (Hiện có / Tiêu Nhà / Tổng): **${fmtSoiInt(fin.fruitBalance || 0)}** / ${fmtSoiInt(fin.houseFruitSpent || 0)} / **${fmtSoiInt(fin.fruitTotalWealth || 0)} 🍓**`,
            ].join('\n'),
            750,
          ),
          inline: false,
        },
        {
          name: '🏗️ Tài sản cố định & Net Worth',
          value: clampField(
            [
              `Tổng Tài sản cố định: **${formatCompactVnd(fin.shopAssetValue || 0)}**`,
              breakdownPairs.length > 0 ? breakdownPairs.join(' · ') : 'Chưa có tài sản cố định đáng kể',
              `**TỔNG TÀI SẢN RÒNG (NET WORTH): ${formatCompactVnd(fin.totalWealth || 0)}**`,
              fin.tax && (fin.tax.credit > 0 || fin.tax.debt > 0 || fin.tax.declarationsCount > 0)
                ? `Thuế KD: Hoàn ${formatCompactVnd(fin.tax.credit || 0)} · Nợ ${formatCompactVnd(fin.tax.debt || 0)} · Đã khai ${fmtSoiInt(fin.tax.declarationsCount)} kỳ`
                : '',
              fin.mom && (fin.mom.doneGoalsCount > 0 || fin.mom.sent > 0)
                ? `Báo hiếu Má: ${fmtSoiInt(fin.mom.doneGoalsCount)}/5 tâm nguyện (${formatCompactVnd(fin.mom.doneGoalsPaidTotal || 0)}) · Biếu lẻ: ${formatCompactVnd(fin.mom.sent || 0)}`
                : '',
            ]
              .filter(Boolean)
              .join('\n'),
            900,
          ),
          inline: false,
        },
      ]
    : [
        {
          name: '💵 Tài sản & Số dư',
          value: 'Chưa có bản lưu giải mã trên Đám mây để bóc tách chi tiết tài sản.',
          inline: false,
        },
      ];

  if (bankDetailsLines.length > 0) {
    embed2Fields.push({
      name: '🏦 Chi tiết Sổ gửi & Khoản vay',
      value: clampField(bankDetailsLines.join('\n'), 800),
      inline: false,
    });
  }
  embed2Fields.push({
    name: '🏛️ Sổ cái Nguồn phát Server (acGrants)',
    value: clampField(acGrantsText, 450),
    inline: false,
  });

  const embed2 = {
    title: '💰 Tài Chính, Ngân Hàng & Nguồn Phát Server',
    color: 0xf59e0b,
    fields: embed2Fields,
  };

  // === EMBED 3: TIỆM CHÍNH & CƠ SỞ MỞ RỘNG (CẤP 6 → 10) ===
  const empList = Array.isArray(shop?.employeesList) ? shop.employeesList : [];
  const empSummary =
    empList.length > 0
      ? empList
          .slice(0, 8)
          .map(
            (e: any) =>
              `${clampField(e.name || e.id, 24)} (${e.branch === 'branch2' ? 'CN2' : 'Chính'}${e.salary > 0 ? ` · ${formatCompactVnd(e.salary)}/d` : ''})`,
          )
          .join(', ') + (empList.length > 8 ? ` (+${empList.length - 8})` : '')
      : 'Chưa thuê';

  const mainEquipIds: string[] = Array.isArray(shop?.mainEquipmentIds) ? shop.mainEquipmentIds : [];
  const equipText =
    mainEquipIds.length > 0
      ? mainEquipIds
          .slice(0, 12)
          .map((eid) => SOI_EQUIP_NAME_MAP[eid] || eid)
          .join(', ') + (mainEquipIds.length > 12 ? ` (+${mainEquipIds.length - 12})` : '')
      : 'Chưa mua thêm';

  const invList = Array.isArray(shop?.mainInventoryItems)
    ? shop.mainInventoryItems
    : Array.isArray(shop?.inventoryItems)
      ? shop.inventoryItems
      : [];
  const invTopText =
    invList.length > 0
      ? invList
          .slice(0, 10)
          .map((it: any) => `${SOI_FRUIT_NAME_MAP[it.id] || it.id}: ${fmtSoiInt(it.qty)}`)
          .join(' · ') + (invList.length > 10 ? ` (+${invList.length - 10} loại)` : '')
      : 'Trống';

  const premisesText =
    Array.isArray(shop?.premisesDetails) && shop.premisesDetails.length > 0
      ? shop.premisesDetails.map((p: any) => SOI_UNIT_NAME_MAP[p.unit] || p.unit).join(', ')
      : Array.isArray(shop?.premisesOwned) && shop.premisesOwned.length > 0
        ? shop.premisesOwned.map((u: string) => SOI_UNIT_NAME_MAP[u] || u).join(', ')
        : 'Chưa mua';

  const genText =
    Array.isArray(shop?.generatorsDetails) && shop.generatorsDetails.length > 0
      ? shop.generatorsDetails
          .map((g: any) => `${SOI_UNIT_NAME_MAP[g.unit] || g.unit} (${SOI_GENERATOR_NAME_MAP[g.id] || g.id})`)
          .join(', ')
      : 'Chưa lắp';

  const orchardsText =
    (shop?.orchardsCount || 0) > 0
      ? `${fmtSoiInt(shop.orchardsCount)} vườn (${fmtSoiInt(shop.orchardSharesTotal)} CP): ` +
        (shop.orchardsList || [])
          .slice(0, 5)
          .map((o: any) => `${SOI_ORCHARD_NAME_MAP[o.id] || o.id} (${o.shares})`)
          .join(', ')
      : 'Chưa đầu tư';

  const petsText =
    Array.isArray(shop?.petsOwned) && shop.petsOwned.length > 0
      ? shop.petsOwned.map((pid: string) => SOI_PET_NAME_MAP[pid] || pid).join(', ')
      : 'Chưa mua';

  const ward = shop?.wardrobeSummary;
  const wardExtras: string[] = [];
  if (ward && typeof ward === 'object') {
    if (ward.customizedAnh || ward.customizedChi) {
      wardExtras.push(`Đã phối (${[ward.customizedAnh ? 'Nam' : '', ward.customizedChi ? 'Nữ' : ''].filter(Boolean).join('&')})`);
    } else {
      wardExtras.push('Mặc định');
    }
    if (ward.hat && ward.hat !== 'none') wardExtras.push(`Nón:${ward.hat}`);
    if (ward.extra && ward.extra !== 'none') wardExtras.push(`PK:${ward.extra}`);
    wardExtras.push(ward.apronOn !== false ? 'Tạp dề: Bật' : 'Tạp dề: Tắt');
  }

  const entLines: string[] = [];
  const unopenedUnits: string[] = [];
  if (ent?.branch2?.open) {
    entLines.push(
      `🏪 **Chi Nhánh 2**: ${SOI_DISTRICT_NAME_MAP[ent.branch2.districtId] || ent.branch2.districtId || 'TP.HCM'} (N${fmtSoiInt(ent.branch2.openedDay)}) · ${fmtSoiInt(ent.branch2.equipmentIds?.length || 0)} TB · Kho ${fmtSoiInt(ent.branch2.inventoryTotalQty)} phần`,
    );
  } else {
    unopenedUnits.push('CN2 (Lv6)');
  }
  if (ent?.vua?.open) {
    entLines.push(
      `🌙 **Vựa Đêm**: Mở N${fmtSoiInt(ent.vua.openedDay)} · Mối: ${fmtSoiInt(ent.vua.regularsCount)} · Kho sỉ: ${fmtSoiInt(ent.vua.stockTotalKg)}kg · Nợ chờ thu: ${formatCompactVnd(ent.vua.openDebtsAmount || 0)}`,
    );
  } else {
    unopenedUnits.push('Vựa đêm (Lv7)');
  }
  if (ent?.xuong?.open) {
    entLines.push(
      `⚙️ **Xưởng Chế Biến**: Mở N${fmtSoiInt(ent.xuong.openedDay)} · ${fmtSoiInt(ent.xuong.machineIds?.length || 0)} chuyền · ${fmtSoiInt(ent.xuong.workers)} CN · Chờ siêu thị: ${formatCompactVnd(ent.xuong.unpaidDeliveriesAmount || 0)}`,
    );
  } else {
    unopenedUnits.push('Xưởng (Lv8)');
  }
  if (ent?.chuoi?.open) {
    entLines.push(
      `🏢 **Chuỗi Nhượng Quyền**: Mở N${fmtSoiInt(ent.chuoi.openedDay)} · Quỹ: ${formatCompactVnd(ent.chuoi.fund)} · ${fmtSoiInt(ent.chuoi.activePointsCount)}/${fmtSoiInt(ent.chuoi.slots)} điểm · Nhận diện: ${fmtSoiInt(ent.chuoi.awareness)}`,
    );
  } else {
    unopenedUnits.push('Chuỗi (Lv10)');
  }
  if (ent?.port?.open) {
    entLines.push(
      `🚢 **Thương Cảng (cũ)**: Mở N${fmtSoiInt(ent.port.openedDay)} · ${fmtSoiInt(ent.port.stats?.totalShipsSent || 0)} tàu · Tổng thu: ${formatCompactVnd(ent.port.stats?.totalRevenue || 0)}`,
    );
  }
  if (unopenedUnits.length > 0) {
    entLines.push(`🔒 Chưa mở: ${unopenedUnits.join(' · ')}`);
  }

  const embed3 = {
    title: `🏪 Tiệm Chính & Cơ Sở Mở Rộng (${shop?.activeBranch === 'branch2' ? 'Đang ở Chi nhánh 2' : 'Đang ở Tiệm chính'})`,
    color: 0x0ea5e9,
    fields: shop
      ? [
          {
            name: '🛒 Vận hành & Kho Tiệm chính',
            value: clampField(
              [
                `Nhân viên (${fmtSoiInt(shop.employeeCount)}): ${empSummary}`,
                `Thiết bị (${fmtSoiInt(mainEquipIds.length)}): ${equipText}`,
                `Kho (${fmtSoiInt(shop.mainInventoryCount ?? shop.inventoryCount)} loại · ${fmtSoiInt(shop.mainInventoryTotalQty ?? shop.inventoryTotalQty)} phần): ${invTopText}`,
                `App LẹLẹ: ${shop.appMainJoined ? `⭐ ${fmtSoiFrac(shop.appMainRating)} (${fmtSoiInt(shop.appMainRatingCount)} đg)` : 'Chưa mở'} · Công thức đã học: **${fmtSoiInt(shop.learnedRecipesCount)}**`,
              ].join('\n'),
              950,
            ),
            inline: false,
          },
          {
            name: '🌿 Mặt bằng, Nhà vườn & Thú cưng',
            value: clampField(
              [
                `Mặt bằng mua đứt: **${premisesText}**`,
                `Máy phát điện: **${genText}**`,
                `Cổ phần Nhà vườn: ${orchardsText}`,
                `Thú cưng: **${petsText}** · Trang phục: ${wardExtras.join(' · ') || 'Mặc định'}`,
              ].join('\n'),
              750,
            ),
            inline: false,
          },
          {
            name: '🏭 Các Cơ sở mở rộng (Cấp 6 → 10)',
            value: clampField(entLines.join('\n') || 'Chưa có dữ liệu cơ sở.', 850),
            inline: false,
          },
        ]
      : [
          {
            name: '🏪 Thông tin Tiệm',
            value: 'Chưa có bản lưu tiệm trên Cloud.',
            inline: false,
          },
        ],
  };

  // === EMBED 4: NHÀ RIÊNG 100 CẤP, NỘI THẤT & PHÒNG MÈO ===
  const houseStatus = house?.built
    ? `Nhà Cấp ${fmtSoiInt(house.houseLevel)}${house.building ? ` (Đang nâng Cấp ${fmtSoiInt(house.buildToLevel || house.houseLevel + 1)})` : ''}`
    : house?.owned
      ? 'Đã mua đất (Chưa xây)'
      : 'Chưa mua đất';

  const tierParts: string[] = [];
  for (const t of ['SSS', 'S', 'A', 'B']) {
    const c = Number(house?.catTierCounts?.[t]) || 0;
    if (c > 0) tierParts.push(`${c} ${t}`);
  }
  const bagTierParts: string[] = [];
  for (const t of ['SSS', 'S', 'A', 'B']) {
    const c = Number(house?.bagCatTierCounts?.[t]) || 0;
    if (c > 0) bagTierParts.push(`${c} ${t}`);
  }
  const catNamesPreview = Array.isArray(house?.cats) && house.cats.length > 0
    ? house.cats
        .slice(0, 10)
        .map((c: any) => `${clampField(c.name || c.id || 'Mèo', 20)}[${c.tier || '?'}]`)
        .join(', ') + (house.cats.length > 10 ? ` (+${house.cats.length - 10})` : '')
    : '';

  const hcpText = house?.hcp
    ? `Đã nhận ${fmtSoiInt(house.hcp.n)} · Dư lẻ ${fmtSoiFrac(house.hcp.f)} (N${fmtSoiInt(house.hcp.d)})`
    : 'Chưa tích lũy';
  const ccpText = house?.ccp
    ? `Đã nhận ${fmtSoiInt(house.ccp.n)} · Dư ${fmtSoiFrac(house.ccp.f)} · Hôm nay (${house.ccp.rd || 'VN'}): ${fmtSoiInt(house.ccp.rn)}/200`
    : 'Chưa tích lũy';
  const hrwText = house?.hrw
    ? `Tổng ${fmtSoiInt(house.hrw.t)} · Hôm nay (${house.hrw.d || 'VN'}): ${fmtSoiInt(house.hrw.n)}/500`
    : 'Chưa nhận';

  const embed4 = {
    title: `🏡 Nhà Riêng 100 Cấp, Nội Thất & Phòng Mèo (${houseStatus})`,
    color: 0xec4899,
    fields: house
      ? [
          {
            name: '🏠 Đất, Xây Nhà & Decor',
            value: clampField(
              [
                `Chi phí Đất/Nhà: Tiền **${formatCompactVnd(house.lotMoneyPaid || 0)}** · Fruit **${fmtSoiInt(house.lotCouponPaid || 0)}** (${fmtSoiInt(house.lotCouponTiersCount || 0)} cấp)`,
                `Decor: Cấp **${fmtSoiInt(house.decorLevel)}** · Điểm đẹp: **${fmtSoiInt(house.decorScore)}** · **${fmtSoiInt(house.furnitureTotalQty)}** món (${fmtSoiInt(house.furnitureUniqueCount)} loại)`,
                `Nâng tầng/vỏ/sân: Tiền ${formatCompactVnd(house.decorMp || 0)} · Fruit ${fmtSoiInt(house.decorCs || 0)}`,
                `Quỹ thưởng Decor: Chờ rút **${fmtSoiInt(house.decorBank)}** · Đã rút **${fmtSoiInt(house.decorBp)}** / Mốc ${fmtSoiInt(house.decorBt)} Fruit`,
                `Quay bản vẽ: Save #${fmtSoiInt(house.pullSeqLocal)} · Server #${fmtSoiInt(house.pullSeqServer)}${house.freePullDayServer ? ` (Free: ${house.freePullDayServer})` : ''} · ❤️ ${fmtSoiInt(house.hearts)} tim · 👣 ${fmtSoiInt(house.visits)} ghé`,
              ].join('\n'),
              900,
            ),
            inline: false,
          },
          {
            name: '🐱 Phòng Mèo & Thu nhập Fruit ngày',
            value: clampField(
              [
                `Phòng mèo: **${fmtSoiInt(house.catsCount)} con**${tierParts.length ? ` (${tierParts.join(', ')})` : ''} · **~${fmtSoiFrac(house.catDailyRate)} Fruit/ngày** · Túi mèo: **${fmtSoiInt(house.shopCatsCount)}**${bagTierParts.length ? ` (${bagTierParts.join(', ')})` : ''} · Bảo mẫu: ${fmtSoiInt(house.catKeepersCount)}`,
                catNamesPreview ? `Mèo trong phòng: ${catNamesPreview}` : '',
                `• Nhà (hcp): ${hcpText}`,
                `• Mèo (ccp): ${ccpText}`,
                `• Nhiệm vụ Nhà (hrw): ${hrwText}`,
              ]
                .filter(Boolean)
                .join('\n'),
              900,
            ),
            inline: false,
          },
        ]
      : [
          {
            name: '🏡 Nhà riêng',
            value: 'Chưa có dữ liệu nhà riêng.',
            inline: false,
          },
        ],
  };

  // === EMBED 5: GIFTCODE, SỰ KIỆN, XÃ HỘI & MINIGAME ===
  const gcLocal = Array.isArray(house?.gcAppliedLocal) && house.gcAppliedLocal.length > 0 ? house.gcAppliedLocal.join(', ') : 'Trống';
  const gcSrv = Array.isArray(house?.gcClaimedServer) && house.gcClaimedServer.length > 0 ? house.gcClaimedServer.join(', ') : 'Trống';

  const coupleDesc = soc?.coupleState?.partnerUid
    ? `Kết đôi với **${clampField(soc.coupleState.partnerShop || soc.coupleState.partnerName || soc.coupleState.partnerUid, 32)}**${soc.coupleState.ringId ? ` (${SOI_RING_NAME_MAP[soc.coupleState.ringId] || soc.coupleState.ringId})` : ''}`
    : 'Độc thân';

  const templeDesc = soc?.temple
    ? `Tổng công đức: **${fmtSoiInt(soc.temple.total ?? soc.temple.merit ?? 0)}** · Tuần: ${fmtSoiInt(soc.temple.week || 0)} · Hôm nay: ${fmtSoiInt(soc.temple.today || 0)} · Tâm tĩnh: ${fmtSoiInt(soc.temple.tamtinh || 0)}`
    : 'Chưa ghé Chùa Tâm An';

  const arcadeDesc = `Đua thú: Chuỗi **${fmtSoiInt(soc?.raceStreak?.streak || 0)}** (Đỉnh ${fmtSoiInt(soc?.raceStreak?.bestStreak || soc?.raceStreak?.best || 0)}) · Caro: **${fmtSoiInt(soc?.caro?.elo || 0)} ELO** (${fmtSoiInt(soc?.caro?.wins || 0)}T/${fmtSoiInt(soc?.caro?.games || 0)} trận) · Ma Sói: **${fmtSoiInt(soc?.masoi?.mr || 0)} MR** (${fmtSoiInt(soc?.masoi?.wins || 0)}T/${fmtSoiInt(soc?.masoi?.games || 0)} trận)`;

  const embed5 = {
    title: '🏮 Giftcode, Sự Kiện, Xã Hội & Minigame',
    color: 0x8b5cf6,
    fields: [
      {
        name: '🎁 Giftcode, Lì xì & Vé số',
        value: clampField(
          [
            `Giftcode (Save): \`${gcLocal}\` · (Server): \`${gcSrv}\``,
            shop
              ? `Bao Lì Xì: Túi ${fmtSoiInt(shop.lixiBagCount)} (Save) / ${fmtSoiInt(shop.rtdbLixiBagCount)} (Server) · Đã mở: **${fmtSoiInt(shop.lixiOpenedCount || shop.lixiHistoryCount || 0)} bao** (+${formatCompactVnd(shop.lixiHistoryTotalMoney || 0)}${shop.lixiHistoryTotalFruit > 0 ? `, +${fmtSoiInt(shop.lixiHistoryTotalFruit)} Fruit` : ''})`
              : '',
            shop
              ? `Vé số & Thư báo: Đang giữ **${fmtSoiInt(shop.lotteryTicketsCount)} vé** · Đã trúng **${fmtSoiInt(shop.lotteryClaimedCount)} kỳ** · Đã nhận **${fmtSoiInt(shop.ntClaimedCount)} thư**`
              : '',
          ]
            .filter(Boolean)
            .join('\n'),
          900,
        ),
        inline: false,
      },
      {
        name: '🤝 Giới thiệu, Bạn bè & Kết đôi',
        value: clampField(
          [
            `Mã GT: \`${soc?.refCode || 'Chưa tạo'}\` · Đã mời: **${fmtSoiInt(soc?.refCount || 0)} người**${soc?.claimedReferralMilestones?.length ? ` (Mốc: ${soc.claimedReferralMilestones.join(', ')})` : ''}`,
            soc?.referredByUid ? `Được GT bởi: ${soc.referredByCode || ''} (\`${soc.referredByUid}\`)` : '',
            `Bạn bè: **${fmtSoiInt(soc?.friendsCount || 0)}** · ${coupleDesc}`,
          ]
            .filter(Boolean)
            .join('\n'),
          700,
        ),
        inline: false,
      },
      {
        name: '🛕 Chùa Tâm An, Sự kiện & Arcade',
        value: clampField(
          [
            `Đình Chùa: ${templeDesc}`,
            soc?.serverEvent && (soc.serverEvent.evCust > 0 || soc.serverEvent.evClaimed?.length > 0)
              ? `Sự kiện Server: ${fmtSoiInt(soc.serverEvent.evCust)} khách SK · Mốc: ${soc.serverEvent.evClaimed?.length ? soc.serverEvent.evClaimed.join(', ') : 'Chưa'}`
              : '',
            arcadeDesc,
          ]
            .filter(Boolean)
            .join('\n'),
          700,
        ),
        inline: false,
      },
    ],
    footer: {
      text: clampField(
        sentAtText ? `Soi hồ sơ toàn diện · ${sentAtText}` : 'Soi hồ sơ toàn diện · Tiệm Trái Cây',
        200,
      ),
    },
  };

  return {
    allowed_mentions: { parse: [] },
    embeds: enforceDiscordEmbedsBudget([embed1, embed2, embed3, embed4, embed5], 5600),
  };
}

export function buildDiscordModerationResultEmbed(opts: {
  action: 'ban' | 'unban' | 'hide' | 'unhide';
  targetUid: string;
  reason?: string;
  actorTag?: string;
  purgedEntries?: number;
  sentAtText?: string;
}) {
  const uid = clampField(opts.targetUid, 80);
  const cleanReason = clampField(opts.reason || 'Không ghi chú lý do', 220);
  const cleanActor = clampField(opts.actorTag || 'Discord Admin', 60);

  const meta = {
    ban: {
      title: `⛔ ĐÃ KHÓA TÀI KHOẢN (BAN) · ${uid}`,
      desc: `Tài khoản \`${uid}\` đã bị khóa vĩnh viễn và gỡ khỏi Bảng Xếp Hạng.`,
      color: 0xdc2626,
    },
    unban: {
      title: `✅ ĐÃ MỞ KHÓA TÀI KHOẢN (UNBAN) · ${uid}`,
      desc: `Tài khoản \`${uid}\` đã được mở khóa và có thể đăng nhập lại bình thường.`,
      color: 0x10b981,
    },
    hide: {
      title: `🙈 ĐÃ ẨN KHỎI BXH · ${uid}`,
      desc: `Tài khoản \`${uid}\` đã bị ẩn khỏi Bảng Xếp Hạng.`,
      color: 0xf59e0b,
    },
    unhide: {
      title: `👁️ ĐÃ HIỆN LẠI TRÊN BXH · ${uid}`,
      desc: `Tài khoản \`${uid}\` đã được phép xuất hiện lại trên Bảng Xếp Hạng.`,
      color: 0x0ea5e9,
    },
  }[opts.action];

  const fields = [
    { name: '🎯 UID mục tiêu', value: `\`${uid}\``, inline: true },
    { name: '🛡️ Thực hiện bởi', value: cleanActor, inline: true },
    { name: '📝 Lý do', value: cleanReason, inline: false },
  ];
  if (typeof opts.purgedEntries === 'number' && opts.purgedEntries > 0) {
    fields.push({
      name: '🧹 Dọn BXH',
      value: `Đã xóa ${opts.purgedEntries} mục trên BXH`,
      inline: true,
    });
  }

  return {
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: '🛡️ THAO TÁC QUẢN TRỊ TỪ DISCORD' },
        title: clampField(meta.title, 240),
        description: clampField(meta.desc, 1000),
        color: meta.color,
        fields,
        footer: {
          text: clampField(
            opts.sentAtText ? `Discord Admin · ${opts.sentAtText}` : 'Discord Admin · Tiệm Trái Cây',
            200,
          ),
        },
      },
    ],
  };
}
