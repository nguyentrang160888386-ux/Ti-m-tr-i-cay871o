// ============================================================================
// FEEDBACK, ANTI-HACK & ADMIN AUDIT LOG — SHARED VALIDATION & DISCORD EMBED LOGIC
// Pure module (zero browser/server globals) kept in 1-to-1 parity with
// cloudflare-worker/worker.js.
// ============================================================================

export const FEEDBACK_MAX_SHOP_LEN = 80;
export const FEEDBACK_MAX_MSG_LEN = 1500;
export const FEEDBACK_MAX_IMAGES = 4;
export const FEEDBACK_MAX_SINGLE_IMAGE_BYTES = 2 * 1024 * 1024; // 2MB per compressed photo
export const FEEDBACK_MAX_TOTAL_IMAGE_BYTES = Math.floor(7.5 * 1024 * 1024); // 7.5MB total across up to 4 photos
export const FEEDBACK_MAX_IMAGE_BYTES = FEEDBACK_MAX_SINGLE_IMAGE_BYTES;
export const FEEDBACK_COOLDOWN_MS = 20_000;

export type FeedbackCategory = 'bug' | 'suggestion' | 'account';

export const FEEDBACK_CATEGORY_META: Record<
  FeedbackCategory,
  { id: FeedbackCategory; labelVi: string; labelEn: string; icon: string; color: number }
> = {
  bug: { id: 'bug', labelVi: 'Báo lỗi', labelEn: 'Bug Report', icon: '🐞', color: 0xef4444 },
  suggestion: { id: 'suggestion', labelVi: 'Góp ý', labelEn: 'Suggestion', icon: '💡', color: 0x0ea5e9 },
  account: { id: 'account', labelVi: 'Tài khoản / Mất đồ', labelEn: 'Account / Missing Item', icon: '🆘', color: 0xf59e0b },
};

const DISCORD_WEBHOOK_RE =
  /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api(?:\/v\d+)?\/webhooks\/\d{15,22}\/[A-Za-z0-9._-]{20,128}(?:\?[^\s#]*)?$/;

export function isValidDiscordWebhookUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return false;
  return DISCORD_WEBHOOK_RE.test(trimmed);
}

export function normalizeFeedbackCategory(raw: unknown): FeedbackCategory {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'suggestion' || s === 'idea') return 'suggestion';
  if (s === 'account' || s === 'item' || s === 'support') return 'account';
  return 'bug';
}

export function generateFeedbackTicketId(nowMs = Date.now(), rand = Math.random()): string {
  const tail = Math.abs(Math.floor(nowMs / 1000) % 1000)
    .toString(36)
    .toUpperCase()
    .padStart(2, '0');
  const rnd = Math.floor(Math.max(0, Math.min(0.9999, rand)) * 1296)
    .toString(36)
    .toUpperCase()
    .padStart(2, '0');
  return `#FB-${tail}${rnd}`.slice(0, 10);
}

export function neutralizeDiscordMentions(text: string): string {
  return String(text || '')
    .replace(/@(everyone|here)/gi, '@\u200b$1')
    .replace(/<@([!&]?\d+)>/g, '<@\u200b$1>');
}

export interface DetectedImageType {
  mime: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
  ext: 'jpg' | 'png' | 'gif' | 'webp';
}

/**
 * Inspects file magic bytes to verify an uploaded attachment is a genuine image
 * (JPEG, PNG, GIF, or WebP) regardless of client-declared MIME type or filename.
 */
export function detectImageMagicMime(bytes: Uint8Array | null | undefined): DetectedImageType | null {
  if (!bytes || bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  // GIF: GIF87a or GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { mime: 'image/gif', ext: 'gif' };
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

export function sanitizeFeedbackFilename(
  rawName: unknown,
  forcedExt: 'jpg' | 'png' | 'gif' | 'webp' = 'jpg',
  usedNames?: Set<string>,
): string {
  const str = typeof rawName === 'string' ? rawName : '';
  const withoutPath = str.split(/[\\/]/).pop() || '';
  const stem =
    withoutPath
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'screenshot';
  let candidate = `${stem}.${forcedExt}`;
  if (usedNames) {
    let idx = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      candidate = `${stem}_${idx}.${forcedExt}`;
      idx += 1;
    }
    usedNames.add(candidate.toLowerCase());
  }
  return candidate;
}

function clampField(value: string, maxLen: number): string {
  const clean = neutralizeDiscordMentions(String(value || '').trim());
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1))}…`;
}

function formatBlockQuote(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => `> ${line}`)
    .join('\n');
}

export interface FeedbackDiscordPayloadInput {
  category?: FeedbackCategory;
  ticketId?: string;
  shopName: string;
  message: string;
  accountText: string;
  uidText: string;
  progressText?: string;
  assetsText?: string;
  guildText?: string;
  phaseText?: string;
  envText?: string;
  locationText?: string;
  uaText?: string;
  sentAtText?: string;
  attachmentNames?: string[];
  /** @deprecated use attachmentNames */
  attachmentName?: string;
  timestampIso?: string;
}

export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordWebhookPayload {
  username: string;
  allowed_mentions: { parse: [] };
  embeds: Array<{
    author?: { name: string };
    title: string;
    description: string;
    color: number;
    fields: DiscordEmbedField[];
    image?: { url: string };
    footer: { text: string };
    timestamp: string;
  }>;
}

export function buildFeedbackDiscordPayload(input: FeedbackDiscordPayloadInput): DiscordWebhookPayload {
  const cat = normalizeFeedbackCategory(input.category);
  const meta = FEEDBACK_CATEGORY_META[cat];
  const shop = clampField(input.shopName || 'Chưa đặt tên tiệm', FEEDBACK_MAX_SHOP_LEN) || 'Chưa đặt tên tiệm';
  const rawMsg = clampField(input.message || '', FEEDBACK_MAX_MSG_LEN) || '(Không có nội dung)';
  const ticket = clampField(input.ticketId || '#FB-0000', 20);
  const names =
    Array.isArray(input.attachmentNames) && input.attachmentNames.length > 0
      ? input.attachmentNames
      : input.attachmentName
        ? [input.attachmentName]
        : [];

  const fields: DiscordEmbedField[] = [
    { name: '🏪 Tên tiệm', value: clampField(shop, 256), inline: true },
    { name: '🆔 UID', value: `\`${clampField(input.uidText || 'Khách (chưa đăng nhập)', 180)}\``, inline: true },
    { name: '👤 Tài khoản', value: clampField(input.accountText || 'Chưa đăng nhập Google', 512), inline: false },
  ];

  if (input.progressText) {
    fields.push({ name: '📊 Tiến trình tiệm', value: clampField(input.progressText, 512), inline: false });
  }
  if (input.assetsText) {
    fields.push({ name: '💰 Tài sản & Vé Fruit', value: clampField(input.assetsText, 512), inline: false });
  }
  if (input.guildText) {
    fields.push({ name: '🏛️ Hội / Chi nhánh', value: clampField(input.guildText, 512), inline: true });
  }
  if (input.phaseText) {
    fields.push({ name: '🎮 Màn hình hiện tại', value: clampField(input.phaseText, 256), inline: true });
  }
  if (input.envText) {
    fields.push({ name: '📱 Màn hình & Ngôn ngữ', value: clampField(input.envText, 512), inline: true });
  }
  if (input.locationText) {
    fields.push({ name: '📍 Khu vực / Múi giờ', value: clampField(input.locationText, 512), inline: true });
  }
  if (input.uaText) {
    fields.push({ name: '🌐 Thiết bị', value: clampField(input.uaText, 512), inline: false });
  }
  if (names.length >= 2) {
    fields.push({
      name: '🖼️ Ảnh đính kèm',
      value: `${names.length} ảnh (hiển thị ngay bên dưới thẻ này)`,
      inline: false,
    });
  }

  const embed: DiscordWebhookPayload['embeds'][number] = {
    author: { name: `${meta.icon} ${meta.labelVi.toUpperCase()} · ${ticket}` },
    title: clampField(`Tiệm: ${shop}`, 250),
    description: clampField(formatBlockQuote(rawMsg), 3800),
    color: meta.color,
    fields,
    footer: {
      text: clampField(
        input.sentAtText ? `${ticket} · Tiệm Trái Cây Sài Gòn · ${input.sentAtText}` : `${ticket} · Tiệm Trái Cây Sài Gòn`,
        200,
      ),
    },
    timestamp: input.timestampIso || new Date().toISOString(),
  };

  if (names.length === 1) {
    embed.image = { url: `attachment://${names[0]}` };
  }

  return {
    username: 'Tiệm Trái Cây · Báo lỗi & Góp ý',
    allowed_mentions: { parse: [] },
    embeds: [embed],
  };
}

export interface AntiHackDiscordInput {
  uid: string;
  shopName: string;
  money: number;
  day: number;
  level: number;
  reason: string;
  reporterShop?: string;
  tag?: string;
  sentAtText?: string;
  timestampIso?: string;
}

const HIGH_SEVERITY_ANTIHACK_TAGS = new Set([
  'SPEEDHACK',
  'LOCAL_SAVE_TAMPER',
  'LOCAL_DOWNGRADE_TAMPER',
  'SAVE_AUDIT',
  'SAVE_AUDIT_BLOCK',
  'SAVE_FRUIT_JUMP',
  'LB_MAX_M',
  'LB_MONEY_JUMP',
  'LB_DAY_JUMP',
]);

export function buildAntiHackDiscordPayload(input: AntiHackDiscordInput): DiscordWebhookPayload {
  const tag = String(input.tag || 'ANOMALY').trim().toUpperCase().slice(0, 36) || 'ANOMALY';
  const isHigh = HIGH_SEVERITY_ANTIHACK_TAGS.has(tag) || tag.startsWith('SAVE_');
  const shop = clampField(input.shopName || 'Tiệm Trái Cây', 60) || 'Tiệm Trái Cây';
  const moneyFmt = `${Math.round(Number(input.money) || 0).toLocaleString('vi-VN')}đ`;

  return {
    username: 'Tiệm Trái Cây · Cảnh báo Anti-Hack',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: isHigh ? '🚨 CẢNH BÁO ANTI-HACK (MỨC CAO)' : '⚠️ CẢNH BÁO BẤT THƯỜNG' },
        title: clampField(`[${tag}] ${shop}`, 250),
        description: clampField(formatBlockQuote(input.reason || 'Phát hiện dữ liệu bất thường'), 2000),
        color: isHigh ? 0xdc2626 : 0xf59e0b,
        fields: [
          { name: '🆔 UID', value: `\`${clampField(input.uid || 'unknown', 120)}\``, inline: true },
          { name: '🔍 Nguồn phát hiện', value: clampField(input.reporterShop || 'Worker Anti-Cheat', 120), inline: true },
          {
            name: '📊 Chỉ số lúc phát hiện',
            value: clampField(`Ngày ${Math.max(1, Math.floor(Number(input.day) || 1))} · Cấp ${Math.max(1, Math.floor(Number(input.level) || 1))} · ${moneyFmt}`, 256),
            inline: false,
          },
        ],
        footer: {
          text: clampField(
            input.sentAtText ? `Anti-Cheat · ${input.sentAtText}` : 'Anti-Cheat · Tiệm Trái Cây Sài Gòn',
            200,
          ),
        },
        timestamp: input.timestampIso || new Date().toISOString(),
      },
    ],
  };
}

export interface AdminLogDiscordInput {
  actionCode: string;
  actionLabel: string;
  severity?: 'info' | 'warn' | 'danger' | 'success';
  adminEmail?: string;
  adminUid: string;
  targetText?: string;
  summary: string;
  ipGeoText?: string;
  sentAtText?: string;
  timestampIso?: string;
}

export function buildAdminLogDiscordPayload(input: AdminLogDiscordInput): DiscordWebhookPayload {
  const sev = input.severity || 'info';
  const color =
    sev === 'danger' ? 0xdc2626 : sev === 'warn' ? 0xf59e0b : sev === 'success' ? 0x10b981 : 0x7c3aed;
  const fields: DiscordEmbedField[] = [
    {
      name: '🛡️ Quản trị viên',
      value: clampField(
        input.adminEmail ? `${input.adminEmail}\nUID: \`${input.adminUid}\`` : `UID: \`${input.adminUid}\``,
        512,
      ),
      inline: true,
    },
    { name: '⚙️ Mã lệnh', value: `\`${clampField(input.actionCode || 'unknown', 80)}\``, inline: true },
  ];
  if (input.targetText) {
    fields.push({ name: '🎯 Đối tượng', value: clampField(input.targetText, 512), inline: false });
  }
  if (input.ipGeoText) {
    fields.push({ name: '📍 IP / Khu vực', value: clampField(input.ipGeoText, 256), inline: false });
  }

  return {
    username: 'Tiệm Trái Cây · Nhật ký Admin',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: '🛡️ NHẬT KÝ THAO TÁC ADMIN' },
        title: clampField(input.actionLabel || input.actionCode || 'Thao tác quản trị', 250),
        description: clampField(formatBlockQuote(input.summary || 'Đã thực hiện thao tác quản trị.'), 2500),
        color,
        fields,
        footer: {
          text: clampField(
            input.sentAtText ? `Admin Audit · ${input.sentAtText}` : 'Admin Audit · Tiệm Trái Cây Sài Gòn',
            200,
          ),
        },
        timestamp: input.timestampIso || new Date().toISOString(),
      },
    ],
  };
}

export type FeedbackErrorReason =
  | 'empty'
  | 'cooldown'
  | 'too_many_files'
  | 'file_too_large'
  | 'invalid_image'
  | 'network';

export function mapFeedbackWorkerErrorToReason(
  res: {
    ok?: boolean;
    code?: string;
    httpStatus?: number;
  } | null | undefined,
): FeedbackErrorReason {
  if (!res) return 'network';
  const code = String(res.code || '').toUpperCase();
  if (code === 'EMPTY_MESSAGE') return 'empty';
  if (code === 'RATE_LIMITED' || code === 'COOLDOWN' || res.httpStatus === 429) return 'cooldown';
  if (code === 'TOO_MANY_FILES') return 'too_many_files';
  if (code === 'FILE_TOO_LARGE' || res.httpStatus === 413) return 'file_too_large';
  if (code === 'INVALID_IMAGE') return 'invalid_image';
  return 'network';
}

export function sanitizeClientErrorText(raw: string, maxLen = 300): string {
  const cleaned = String(raw || '')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/([?&](?:auth|token|key|apiKey|secret|sig)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim();
  return clampField(cleaned, maxLen);
}

export interface ClientErrorDiscordInput {
  hash: string;
  source: string;
  message: string;
  stack?: string;
  uid?: string;
  shopName?: string;
  day?: number;
  level?: number;
  money?: number;
  phase?: string;
  device?: string;
  locationText?: string;
  occurrences?: number;
  sentAtText?: string;
  timestampIso?: string;
}

export function buildClientErrorDiscordPayload(input: ClientErrorDiscordInput): DiscordWebhookPayload {
  const hash = String(input.hash || 'err').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'err';
  const source = clampField(input.source || 'runtime', 24) || 'runtime';
  const safeMsg = sanitizeClientErrorText(input.message || 'Unknown error', 500) || 'Unknown error';
  const safeStack = sanitizeClientErrorText(input.stack || '', 450);
  const shop = clampField(input.shopName || 'Khách', 60) || 'Khách';
  const uid = clampField(input.uid || 'GUEST', 80) || 'GUEST';
  const day = Math.max(1, Math.floor(Number(input.day) || 1));
  const level = Math.max(1, Math.floor(Number(input.level) || 1));
  const moneyFmt = `${Math.round(Number(input.money) || 0).toLocaleString('vi-VN')}đ`;
  const occ = Math.max(1, Math.floor(Number(input.occurrences) || 1));

  const descParts = [formatBlockQuote(safeMsg)];
  if (safeStack) {
    descParts.push(`\`\`\`\n${safeStack}\n\`\`\``);
  }

  const fields: DiscordEmbedField[] = [
    { name: '🏪 Tiệm / Người chơi', value: clampField(`${shop}\nUID: \`${uid}\``, 256), inline: true },
    { name: '🎮 Màn hình & Nguồn', value: clampField(`\`${input.phase || 'game'}\` · \`${source}\``, 128), inline: true },
    { name: '📊 Tiến trình', value: clampField(`Ngày ${day} · Cấp ${level} · ${moneyFmt}`, 256), inline: false },
  ];
  if (input.device) {
    fields.push({ name: '📱 Thiết bị', value: clampField(input.device, 256), inline: true });
  }
  if (input.locationText) {
    fields.push({ name: '📍 Khu vực', value: clampField(input.locationText, 256), inline: true });
  }
  if (occ > 1) {
    fields.push({ name: '🔁 Số lần ghi nhận (cửa sổ gần nhất)', value: `${occ} lần`, inline: false });
  }

  return {
    username: 'Tiệm Trái Cây · Nhật ký Lỗi Máy Khách',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: `🪲 LỖI TỰ ĐỘNG TỪ MÁY NGƯỜI CHƠI · #${hash}` },
        title: clampField(`[${source.toUpperCase()}] ${safeMsg}`, 250),
        description: clampField(descParts.join('\n\n'), 3200),
        color: 0x9333ea,
        fields,
        footer: {
          text: clampField(
            input.sentAtText ? `Client Error #${hash} · ${input.sentAtText}` : `Client Error #${hash} · Tiệm Trái Cây Sài Gòn`,
            200,
          ),
        },
        timestamp: input.timestampIso || new Date().toISOString(),
      },
    ],
  };
}

export interface GuildWeeklyRecapRow {
  rank: number;
  name: string;
  tag?: string;
  level?: number;
  rankPts: number;
  coins?: number;
  leadTitle?: string | null;
  memTitle?: string | null;
}

export interface GuildWeeklyRecapDiscordInput {
  weekKey: string;
  rows: GuildWeeklyRecapRow[];
  sentAtText?: string;
  timestampIso?: string;
}

export function buildGuildWeeklyRecapDiscordPayload(
  input: GuildWeeklyRecapDiscordInput,
): DiscordWebhookPayload | null {
  const rows = Array.isArray(input.rows) ? input.rows.slice(0, 10) : [];
  if (rows.length === 0) return null;

  const weekKey = clampField(input.weekKey || 'Tuần vừa qua', 32);
  const medals = ['🥇', '🥈', '🥉'];
  const lines = rows.map((row, idx) => {
    const rank = Number(row.rank) > 0 ? Math.floor(Number(row.rank)) : idx + 1;
    const prefix = medals[rank - 1] || `**#${rank}**`;
    const tag = row.tag ? `[${clampField(row.tag, 12)}] ` : '';
    const name = clampField(row.name || 'Hội Chủ Tiệm', 48);
    const lv = Math.max(1, Math.floor(Number(row.level) || 1));
    const pts = Math.max(0, Math.floor(Number(row.rankPts) || 0)).toLocaleString('vi-VN');
    const coins = Math.max(0, Math.floor(Number(row.coins) || 0)).toLocaleString('vi-VN');
    return `${prefix} ${tag}**${name}** (Lv.${lv}) — **${pts}** điểm · 🪙 +${coins} Xu Hội`;
  });

  const champ = rows[0];
  const champTag = champ.tag ? `[${clampField(champ.tag, 12)}] ` : '';
  const champName = clampField(champ.name || 'Hội Chủ Tiệm', 48);
  const fields: DiscordEmbedField[] = [
    {
      name: '👑 Quán Quân Tuần',
      value: clampField(
        `${champTag}**${champName}** · **${Math.max(0, Math.floor(Number(champ.rankPts) || 0)).toLocaleString('vi-VN')} điểm**`,
        512,
      ),
      inline: false,
    },
  ];
  if (champ.leadTitle || champ.memTitle) {
    const titleParts = [];
    if (champ.leadTitle) titleParts.push(`Hội Trưởng: *${clampField(champ.leadTitle, 64)}*`);
    if (champ.memTitle) titleParts.push(`Thành Viên: *${clampField(champ.memTitle, 64)}*`);
    fields.push({
      name: '🎖️ Danh Hiệu Vinh Danh Top 1',
      value: clampField(titleParts.join(' · '), 512),
      inline: false,
    });
  }

  return {
    username: 'Tiệm Trái Cây · BXH Hội Tuần',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        author: { name: '🏆 TỔNG KẾT BẢNG XẾP HẠNG HỘI CUỐI TUẦN' },
        title: clampField(`Vinh Danh Top ${rows.length} Hội Xuất Sắc Nhất · Tuần ${weekKey}`, 250),
        description: clampField(lines.join('\n'), 3600),
        color: 0xeab308,
        fields,
        footer: {
          text: clampField(
            input.sentAtText
              ? `Tổng kết tự động · Tuần ${weekKey} · ${input.sentAtText}`
              : `Tổng kết tự động · Tuần ${weekKey} · Tiệm Trái Cây Sài Gòn`,
            200,
          ),
        },
        timestamp: input.timestampIso || new Date().toISOString(),
      },
    ],
  };
}

