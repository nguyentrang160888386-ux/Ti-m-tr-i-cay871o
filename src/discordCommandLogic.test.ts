import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISCORD_ADMIN_COMMANDS,
  authorizeDiscordAdminInteraction,
  buildDiscordModerationResultEmbed,
  buildDiscordSoiCandidatesEmbed,
  buildDiscordSoiPlayerEmbed,
  extractDiscordCommandOptions,
  hexToUint8Array,
  isFreshDiscordTimestamp,
  parseDiscordIdAllowlist,
  verifyDiscordEd25519Signature,
} from './discordCommandLogic';

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

test('DISCORD_ADMIN_COMMANDS defines locked-down admin slash commands', () => {
  const names = DISCORD_ADMIN_COMMANDS.map((c) => c.name);
  assert.deepEqual(names, ['soi', 'ban', 'unban', 'an-bxh']);
  for (const cmd of DISCORD_ADMIN_COMMANDS) {
    assert.equal(cmd.dm_permission, false);
    assert.equal(cmd.default_member_permissions, '0');
  }
});

test('verifyDiscordEd25519Signature validates real Ed25519 signatures and rejects tampering/stale timestamps', async () => {
  const kp = (await globalThis.crypto.subtle.generateKey(
    { name: 'Ed25519' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  const rawPub = await globalThis.crypto.subtle.exportKey('raw', kp.publicKey);
  const pubHex = toHex(rawPub);

  const nowSec = 1765800000;
  const ts = String(nowSec);
  const body = JSON.stringify({ type: 1 });
  const msg = new TextEncoder().encode(ts + body);
  const sigBuf = await globalThis.crypto.subtle.sign('Ed25519', kp.privateKey, msg);
  const sigHex = toHex(sigBuf);

  assert.equal(
    await verifyDiscordEd25519Signature({
      publicKeyHex: pubHex,
      signatureHex: sigHex,
      timestamp: ts,
      rawBody: body,
      nowSec,
    }),
    true,
  );

  // Tampered body fails
  assert.equal(
    await verifyDiscordEd25519Signature({
      publicKeyHex: pubHex,
      signatureHex: sigHex,
      timestamp: ts,
      rawBody: JSON.stringify({ type: 2 }),
      nowSec,
    }),
    false,
  );

  // Stale timestamp (> 300s) fails
  assert.equal(
    await verifyDiscordEd25519Signature({
      publicKeyHex: pubHex,
      signatureHex: sigHex,
      timestamp: ts,
      rawBody: body,
      nowSec: nowSec + 400,
    }),
    false,
  );

  assert.equal(hexToUint8Array('zzzz'), null);
  assert.equal(isFreshDiscordTimestamp('not-a-ts', nowSec), false);
});

test('authorizeDiscordAdminInteraction enforces admin user, guild, channel, and app allowlists', () => {
  assert.deepEqual(Array.from(parseDiscordIdAllowlist('111111111111111111, bad 222222222222222222')), [
    '111111111111111111',
    '222222222222222222',
  ]);

  const baseIx = {
    application_id: '999999999999999999',
    guild_id: '888888888888888888',
    channel_id: '777777777777777777',
    member: { user: { id: '111111111111111111', username: 'admin_khoa' } },
  };

  const ok = authorizeDiscordAdminInteraction({
    interaction: baseIx,
    adminUserIdsRaw: '111111111111111111',
    adminGuildIdsRaw: '888888888888888888',
    adminChannelIdsRaw: '777777777777777777',
    expectedAppId: '999999999999999999',
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.callerId, '111111111111111111');

  const wrongUser = authorizeDiscordAdminInteraction({
    interaction: { ...baseIx, member: { user: { id: '555555555555555555' } } },
    adminUserIdsRaw: '111111111111111111',
  });
  assert.equal(wrongUser.ok, false);

  const wrongGuild = authorizeDiscordAdminInteraction({
    interaction: { ...baseIx, guild_id: '444444444444444444' },
    adminUserIdsRaw: '111111111111111111',
    adminGuildIdsRaw: '888888888888888888',
  });
  assert.equal(wrongGuild.ok, false);

  const unconfigured = authorizeDiscordAdminInteraction({
    interaction: baseIx,
    adminUserIdsRaw: '',
  });
  assert.equal(unconfigured.ok, false);
});

test('extractDiscordCommandOptions & embed builders neutralize mentions and format output', () => {
  const opts = extractDiscordCommandOptions({
    data: {
      name: 'an-bxh',
      options: [
        { name: 'uid', value: ' player_123 ' },
        { name: 'che_do', value: 'an' },
      ],
    },
  });
  assert.deepEqual(opts, { uid: 'player_123', che_do: 'an' });

  const candEmbed = buildDiscordSoiCandidatesEmbed('Xoài @everyone', [
    { uid: 'u1', shopName: 'Xoài @here', day: 12, level: 4, money: 5_200_000 },
  ]);
  assert.deepEqual(candEmbed.allowed_mentions, { parse: [] });
  assert.equal(candEmbed.embeds[0].description.includes('@here'), false);

  const playerEmbed = buildDiscordSoiPlayerEmbed({
    summary: {
      identity: {
        uid: 'u_abc',
        shopName: 'Tiệm @everyone',
        isBanned: false,
        isHiddenFromLb: true,
        saveSource: 'firestore',
        lbGlobalRank: 3,
      },
      finance: { day: 25, level: 6, cash: 120_000_000, bankDeposits: 50_000_000, bankDebt: 0, totalWealth: 200_000_000, fruitBalance: 42 },
      diagnostics: {
        selfEarnedWealth: 190_000_000,
        serverMoneyGranted: 10_000_000,
        verdict: {
          hackPct: 72,
          verdictLevel: 'high',
          verdictLabel: 'NGHI VẤN CAO',
          reasons: [{ tone: 'danger', title: 'Tăng tiền bất thường', detail: 'Vượt ngưỡng ngày @here' }],
        },
      },
    },
  });
  assert.deepEqual(playerEmbed.allowed_mentions, { parse: [] });
  assert.equal(playerEmbed.embeds[0].color, 0xef4444);
  assert.equal(JSON.stringify(playerEmbed).includes('@everyone'), false);
  assert.equal(JSON.stringify(playerEmbed).includes('@here'), false);

  const modEmbed = buildDiscordModerationResultEmbed({
    action: 'ban',
    targetUid: 'u_bad',
    reason: 'Hack tiền @everyone',
    actorTag: 'Admin Khoa',
    purgedEntries: 2,
  });
  assert.deepEqual(modEmbed.allowed_mentions, { parse: [] });
  assert.equal(modEmbed.embeds[0].color, 0xdc2626);
  assert.equal(JSON.stringify(modEmbed).includes('@everyone'), false);
});
