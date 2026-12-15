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

export function buildDiscordSoiPlayerEmbed(inspectRes: any, sentAtText = '') {
  const s = inspectRes?.summary || {};
  const id = s.identity || {};
  const diag = s.diagnostics || {};
  const fin = s.finance || {};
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
  const verdictLvl = String(verdict.verdictLevel || 'clean');
  const verdictLabel = clampField(verdict.verdictLabel || 'BÌNH THƯỜNG', 80);
  const color = isBanned
    ? 0xdc2626
    : verdictLvl === 'critical' || verdictLvl === 'high' || hackPct >= 60
      ? 0xef4444
      : verdictLvl === 'medium' || hackPct >= 30
        ? 0xf59e0b
        : 0x10b981;

  const day = Math.max(1, Math.floor(Number(fin.day) || 1));
  const level = Math.max(1, Math.floor(Number(fin.level) || 1));
  const cash = formatCompactVnd(Number(fin.cash) || 0);
  const deposits = formatCompactVnd(Number(fin.bankDeposits) || 0);
  const debt = formatCompactVnd(Number(fin.bankDebt) || 0);
  const totalWealth = formatCompactVnd(Number(fin.totalWealth) || 0);
  const fruitBal = Math.max(0, Math.floor(Number(fin.fruitBalance) || 0)).toLocaleString('vi-VN');
  const selfWealth = formatCompactVnd(Number(diag.selfEarnedWealth) || 0);
  const grantedMoney = formatCompactVnd(Number(diag.serverMoneyGranted) || 0);

  const rankParts: string[] = [];
  if (id.lbGlobalRank) rankParts.push(`Top #${id.lbGlobalRank} Tài sản`);
  if (id.lbDecorRank) rankParts.push(`Top #${id.lbDecorRank} Nội thất`);
  if (rankParts.length === 0) rankParts.push('Chưa lên Top');

  const reasons: any[] = Array.isArray(verdict.reasons) ? verdict.reasons : [];
  const flagLines = reasons
    .filter((r) => r && r.tone !== 'good')
    .slice(0, 5)
    .map((r) => `• **${clampField(r.title || '', 90)}**: ${clampField(r.detail || '', 120)}`);

  const fields = [
    {
      name: '🏪 Hồ sơ & Trạng thái',
      value: clampField(`**${shopName}**\nUID: \`${uid}\`\n${statusParts.join(' · ')}`, 512),
      inline: false,
    },
    {
      name: '📅 Tiến trình & BXH',
      value: clampField(`Ngày **${day}** · Cấp **${level}**\nSave: \`${id.saveSource || 'none'}\`\n${rankParts.join(' · ')}`, 512),
      inline: true,
    },
    {
      name: '💰 Tài chính',
      value: clampField(
        `Tiền mặt: **${cash}**\nGửi NH: **${deposits}** · Nợ: ${debt}\nTổng TS: **${totalWealth}**\nVé Fruit: **${fruitBal}**`,
        512,
      ),
      inline: true,
    },
    {
      name: '🔎 Thẩm định Anti-Hack',
      value: clampField(
        `Kết luận: **${verdictLabel}** (${hackPct}% nghi vấn)\nTự cày: ${selfWealth} · Quà/Event: ${grantedMoney}`,
        512,
      ),
      inline: false,
    },
  ];

  if (flagLines.length > 0) {
    fields.push({
      name: '⚠️ Dấu hiệu ghi nhận',
      value: clampField(flagLines.join('\n'), 1000),
      inline: false,
    });
  }

  return {
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: '🔍 HỒ SƠ NGƯỜI CHƠI · DISCORD ADMIN' },
        title: clampField(`${shopName} (${uid})`, 240),
        color,
        fields,
        footer: {
          text: clampField(
            sentAtText ? `Soi hồ sơ · ${sentAtText}` : 'Soi hồ sơ · Tiệm Trái Cây',
            200,
          ),
        },
      },
    ],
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
