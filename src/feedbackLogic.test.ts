import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdminLogDiscordPayload,
  buildAntiHackDiscordPayload,
  buildFeedbackDiscordPayload,
  detectImageMagicMime,
  FEEDBACK_MAX_IMAGES,
  generateFeedbackTicketId,
  isValidDiscordWebhookUrl,
  mapFeedbackWorkerErrorToReason,
  neutralizeDiscordMentions,
  normalizeFeedbackCategory,
  sanitizeFeedbackFilename,
} from './feedbackLogic';

test('isValidDiscordWebhookUrl accepts only valid Discord webhook HTTPS URLs', () => {
  assert.equal(
    isValidDiscordWebhookUrl(
      'https://discord.com/api/webhooks/123456789012345678/abcdef1234567890_ABCDEF-xyz123',
    ),
    true,
  );
  assert.equal(
    isValidDiscordWebhookUrl(
      'https://discordapp.com/api/webhooks/1234567890123456789/abcdef1234567890_ABCDEF-xyz123',
    ),
    true,
  );
  assert.equal(
    isValidDiscordWebhookUrl(
      'https://ptb.discord.com/api/v10/webhooks/123456789012345678/abcdef1234567890_ABCDEF-xyz123?thread_id=999',
    ),
    true,
  );
  assert.equal(isValidDiscordWebhookUrl(''), false);
  assert.equal(isValidDiscordWebhookUrl('http://discord.com/api/webhooks/123456789012345678/abcdef1234567890_ABCDEF'), false);
  assert.equal(isValidDiscordWebhookUrl('https://127.0.0.1/api/webhooks/123456789012345678/abcdef1234567890_ABCDEF'), false);
  assert.equal(isValidDiscordWebhookUrl('https://evil.com/discord.com/api/webhooks/123456789012345678/abcdef1234567890_ABCDEF'), false);
});

test('detectImageMagicMime validates JPEG, PNG, GIF, WebP and rejects non-images', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x12, 0x34, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  const html = new TextEncoder().encode('<html><script>alert(1)</script></html>');

  assert.deepEqual(detectImageMagicMime(jpeg), { mime: 'image/jpeg', ext: 'jpg' });
  assert.deepEqual(detectImageMagicMime(png), { mime: 'image/png', ext: 'png' });
  assert.deepEqual(detectImageMagicMime(gif), { mime: 'image/gif', ext: 'gif' });
  assert.deepEqual(detectImageMagicMime(webp), { mime: 'image/webp', ext: 'webp' });
  assert.equal(detectImageMagicMime(html), null);
});

test('sanitizeFeedbackFilename strips traversal paths and deduplicates colliding names', () => {
  const used = new Set<string>();
  assert.equal(sanitizeFeedbackFilename('../../evil/shot.html', 'jpg', used), 'shot.jpg');
  assert.equal(sanitizeFeedbackFilename('shot.jpg', 'jpg', used), 'shot_2.jpg');
  assert.equal(sanitizeFeedbackFilename('shot.jpg', 'jpg', used), 'shot_3.jpg');
  assert.equal(sanitizeFeedbackFilename('   ', 'webp', used), 'screenshot.webp');
});

test('neutralizeDiscordMentions prevents @everyone, @here, and user/role pings', () => {
  const cleaned = neutralizeDiscordMentions('Hi @everyone and @HERE and <@12345> <@&9999>');
  assert.equal(cleaned.includes('@everyone'), false);
  assert.equal(cleaned.includes('@HERE'), false);
  assert.equal(cleaned.includes('<@12345>'), false);
  assert.equal(cleaned.includes('<@&9999>'), false);
});

test('buildFeedbackDiscordPayload supports categories, rich fields, 1-image inline and multi-image gallery', () => {
  assert.equal(FEEDBACK_MAX_IMAGES, 4);
  assert.equal(normalizeFeedbackCategory('suggestion'), 'suggestion');
  assert.equal(normalizeFeedbackCategory('account'), 'account');
  assert.equal(normalizeFeedbackCategory('unknown'), 'bug');
  assert.match(generateFeedbackTicketId(1_760_000_000_000, 0.5), /^#FB-[A-Z0-9]{4}$/);

  // 1 image -> inline inside embed
  const oneImg = buildFeedbackDiscordPayload({
    category: 'bug',
    ticketId: '#FB-1234',
    shopName: 'Tiệm Cam @everyone',
    message: 'Lỗi không bấm được nút mua hàng @here',
    accountText: 'Minh (minh@example.com)',
    uidText: 'uid_abc_123',
    progressText: 'Ngày 25 · Cấp 6 · Uy tín 88',
    assetsText: 'Tiền mặt 1.200.000đ · Tiết kiệm 5.000.000đ · 420 Vé Fruit',
    guildText: '[SG] Cấp 5 · Chi nhánh 2 đã mở',
    phaseText: 'Đang mở bán (shop)',
    attachmentNames: ['bug_shot.jpg'],
  });
  assert.deepEqual(oneImg.allowed_mentions, { parse: [] });
  assert.equal(oneImg.embeds[0].color, 0xef4444);
  assert.equal(oneImg.embeds[0].image?.url, 'attachment://bug_shot.jpg');
  assert.equal(oneImg.embeds[0].title.includes('@everyone'), false);
  assert.equal(oneImg.embeds[0].description.includes('@here'), false);

  // 4 images -> gallery below embed (embed.image omitted so Discord groups all 4 photos)
  const fourImgs = buildFeedbackDiscordPayload({
    category: 'account',
    ticketId: '#FB-5678',
    shopName: 'Tiệm Xoài',
    message: 'Mất đồ trong kho',
    accountText: 'Lan (lan@example.com)',
    uidText: 'uid_lan',
    attachmentNames: ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'],
  });
  assert.equal(fourImgs.embeds[0].color, 0xf59e0b);
  assert.equal(fourImgs.embeds[0].image, undefined);
  assert.ok(fourImgs.embeds[0].fields.some((f) => f.value.includes('4 ảnh')));
});

test('buildAntiHackDiscordPayload and buildAdminLogDiscordPayload format embeds safely', () => {
  const ah = buildAntiHackDiscordPayload({
    uid: 'u_cheat',
    shopName: 'Tiệm @everyone',
    money: 99_000_000_000,
    day: 2,
    level: 1,
    reason: 'Tua tốc độ @here',
    reporterShop: 'Client Integrity Guard',
    tag: 'SPEEDHACK',
  });
  assert.deepEqual(ah.allowed_mentions, { parse: [] });
  assert.equal(ah.embeds[0].color, 0xdc2626);
  assert.equal(ah.embeds[0].title.includes('@everyone'), false);
  assert.equal(ah.embeds[0].description.includes('@here'), false);

  const adm = buildAdminLogDiscordPayload({
    actionCode: 'clawback',
    actionLabel: 'Thu hồi tài nguyên người chơi',
    severity: 'danger',
    adminEmail: 'admin@example.com',
    adminUid: 'admin_1',
    targetText: 'Tiệm A (u_target)',
    summary: 'Trừ 50.000.000đ tiền mặt và 200 Vé Fruit',
    ipGeoText: 'Ho Chi Minh City, VN',
  });
  assert.deepEqual(adm.allowed_mentions, { parse: [] });
  assert.equal(adm.embeds[0].color, 0xdc2626);
  assert.ok(adm.embeds[0].fields.some((f) => f.name.includes('Đối tượng')));
});

test('mapFeedbackWorkerErrorToReason maps all server error codes cleanly', () => {
  assert.equal(mapFeedbackWorkerErrorToReason({ code: 'RATE_LIMITED', httpStatus: 429 }), 'cooldown');
  assert.equal(mapFeedbackWorkerErrorToReason({ code: 'TOO_MANY_FILES', httpStatus: 400 }), 'too_many_files');
  assert.equal(mapFeedbackWorkerErrorToReason({ code: 'FILE_TOO_LARGE', httpStatus: 413 }), 'file_too_large');
  assert.equal(mapFeedbackWorkerErrorToReason({ code: 'INVALID_IMAGE', httpStatus: 400 }), 'invalid_image');
  assert.equal(mapFeedbackWorkerErrorToReason({ code: 'EMPTY_MESSAGE', httpStatus: 400 }), 'empty');
  assert.equal(mapFeedbackWorkerErrorToReason({ code: 'WEBHOOK_NOT_CONFIGURED', httpStatus: 503 }), 'network');
});

test('sanitizeClientErrorText redacts bearer tokens, query secrets, and mentions', async () => {
  const { sanitizeClientErrorText } = await import('./feedbackLogic');
  const out = sanitizeClientErrorText(
    'Failed Bearer eyJhbGciOi.secret.tok https://api.test/x?token=abc123&ok=1 @everyone <@12345>',
  );
  assert.equal(out.includes('eyJhbGciOi'), false);
  assert.equal(out.includes('abc123'), false);
  assert.equal(out.includes('@everyone'), false);
  assert.equal(out.includes('<@12345>'), false);
  assert.ok(out.includes('Bearer [REDACTED]'));
  assert.ok(out.includes('token=[REDACTED]'));
});

test('buildClientErrorDiscordPayload formats stack, metadata, and safe mentions', async () => {
  const { buildClientErrorDiscordPayload } = await import('./feedbackLogic');
  const payload = buildClientErrorDiscordPayload({
    hash: 'ab12cd',
    source: 'render',
    message: 'TypeError: Cannot read properties of undefined @here',
    stack: 'at ShopView (index-abc.js:120:4)',
    uid: 'u_player_1',
    shopName: 'Tiệm @everyone',
    day: 18,
    level: 4,
    money: 2_500_000,
    phase: 'shop',
    device: 'iOS-M 390x844',
    occurrences: 4,
  });
  assert.deepEqual(payload.allowed_mentions, { parse: [] });
  assert.equal(payload.embeds[0].color, 0x9333ea);
  assert.equal(payload.embeds[0].description.includes('@here'), false);
  assert.ok(payload.embeds[0].description.includes('ShopView'));
  assert.ok(payload.embeds[0].fields.some((f) => f.value.includes('4 lần')));
});

test('buildGuildWeeklyRecapDiscordPayload formats top guilds with medals and handles empty list', async () => {
  const { buildGuildWeeklyRecapDiscordPayload } = await import('./feedbackLogic');
  assert.equal(buildGuildWeeklyRecapDiscordPayload({ weekKey: '2026-W50', rows: [] }), null);
  const recap = buildGuildWeeklyRecapDiscordPayload({
    weekKey: '2026-W50',
    rows: [
      {
        rank: 1,
        name: 'Chợ Lớn @everyone',
        tag: 'CL',
        level: 10,
        rankPts: 88_500,
        coins: 1500,
        leadTitle: 'Hội Chủ Bá Chủ',
        memTitle: 'Tinh Anh Chợ Lớn',
      },
      { rank: 2, name: 'Sài Gòn Xanh', tag: 'SGX', level: 8, rankPts: 62_000, coins: 1000 },
      { rank: 3, name: 'Vựa Trái Cây', tag: 'VTC', level: 7, rankPts: 41_200, coins: 700 },
    ],
  });
  assert.ok(recap);
  assert.deepEqual(recap.allowed_mentions, { parse: [] });
  assert.equal(recap.embeds[0].color, 0xeab308);
  assert.equal(recap.embeds[0].description.includes('@everyone'), false);
  assert.ok(recap.embeds[0].description.includes('🥇'));
  assert.ok(recap.embeds[0].description.includes('🥈'));
  assert.ok(recap.embeds[0].description.includes('🥉'));
  assert.ok(recap.embeds[0].fields.some((f) => f.name.includes('Quán Quân')));
  assert.ok(recap.embeds[0].fields.some((f) => f.name.includes('Danh Hiệu')));
});

