import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISCORD_ADMIN_COMMANDS,
  authorizeDiscordAdminInteraction,
  buildDiscordModerationResultEmbed,
  buildDiscordSoiCandidatesEmbed,
  buildDiscordSoiPlayerEmbed,
  enforceDiscordEmbedsBudget,
  extractDiscordCommandOptions,
  hexToUint8Array,
  isFreshDiscordTimestamp,
  measureDiscordEmbedsTotalChars,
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

test('extractDiscordCommandOptions & embed builders produce full 5-embed player profile within Discord limits', () => {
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
        owner: 'chi',
        fingerprint: 'FP_XYZ',
        isBanned: false,
        isHiddenFromLb: true,
        saveSource: 'firestore',
        revision: 25,
        playTimeSec: 7500,
        peakMoney: 250_000_000,
        lbGlobalRank: 3,
        lbGlobalMoney: 120_000_000,
        lbDecorRank: 2,
        lbDecorScore: 880,
      },
      finance: {
        day: 25,
        level: 8,
        reputation: 96,
        totalServed: 412,
        cash: 120_000_000,
        bankDeposits: 50_000_000,
        bankDebt: 0,
        depositsCount: 1,
        depositsList: [{ amount: 50_000_000, termDays: 7, rate: 0.08, startDay: 20, matureDay: 27 }],
        netLiquid: 170_000_000,
        shopAssetValue: 80_000_000,
        breakdown: { shopUpgrades: 24_500_000, houseLotMoney: 30_000_000, xuongAssets: 25_500_000 },
        totalWealth: 250_000_000,
        fruitBalance: 42,
        houseFruitSpent: 15,
        fruitTotalWealth: 57,
        mom: { sent: 2_000_000, doneGoalsCount: 2, doneGoalsPaidTotal: 45_000_000 },
      },
      acGrants: { money: 10_000_000, fruit: 20, unackedMoney: 0, unackedFruit: 5 },
      shop: {
        activeBranch: 'main',
        employeeCount: 2,
        employeesList: [{ id: 'lan', name: 'Bé Lan', branch: 'main', salary: 250_000 }],
        mainEquipmentIds: ['dao_got_xin', 'may_xay_sinh_to'],
        mainInventoryCount: 2,
        mainInventoryTotalQty: 40,
        mainInventoryItems: [{ id: 'xoai', qty: 25 }, { id: 'dua_hau', qty: 15 }],
        learnedRecipesCount: 18,
        appMainJoined: true,
        appMainRating: 4.8,
        appMainRatingCount: 64,
        orchardsCount: 1,
        orchardSharesTotal: 5,
        orchardsList: [{ id: 'cai_be', shares: 5 }],
        petsOwned: ['cat', 'shiba'],
        lixiOpenedCount: 3,
        lixiHistoryTotalMoney: 500_000,
        lotteryTicketsCount: 4,
      },
      enterprises: {
        branch2: { open: true, districtId: 'q1', openedDay: 15, equipmentIds: ['can'], inventoryTotalQty: 20 },
        vua: { open: true, openedDay: 18, regularsCount: 3, stockTotalKg: 120, openDebtsAmount: 2_000_000 },
        xuong: { open: true, openedDay: 22, machineIds: ['noi_say_thu_cong'], workers: 4, unpaidDeliveriesAmount: 5_000_000 },
        chuoi: { open: false },
      },
      house: {
        owned: true,
        built: true,
        houseLevel: 12,
        lotMoneyPaid: 30_000_000,
        lotCouponPaid: 10,
        decorLevel: 5,
        decorScore: 880,
        furnitureTotalQty: 24,
        furnitureUniqueCount: 11,
        catsCount: 2,
        catTierCounts: { SSS: 1, S: 1 },
        catDailyRate: 0.7,
        cats: [{ id: 'x01', name: 'Mèo Thần Tài', tier: 'SSS' }],
        hearts: 19,
        visits: 45,
        gcAppliedLocal: ['TANTHU2026'],
        gcClaimedServer: ['TANTHU2026'],
      },
      socialAndEvents: {
        refCode: 'XOAI99',
        refCount: 4,
        friendsCount: 7,
        coupleState: { partnerUid: 'p2', partnerShop: 'Tiệm Cam @here', ringId: 'ring_vang' },
        temple: { total: 1500, week: 300, today: 50, tamtinh: 12 },
        raceStreak: { streak: 3, bestStreak: 7 },
        caro: { elo: 1240, wins: 8, games: 12 },
        masoi: { mr: 1100, wins: 5, games: 9 },
      },
      diagnostics: {
        selfEarnedWealth: 240_000_000,
        avgDailyWealthExGrants: 9_600_000,
        serverMoneyGranted: 10_000_000,
        serverFruitGranted: 20,
        selfEarnedFruit: 37,
        verdict: {
          hackPct: 72,
          normalPct: 28,
          verdictLevel: 'high',
          verdictLabel: 'NGHI VẤN CAO',
          reasons: [{ tone: 'danger', title: 'Tăng tiền bất thường', detail: 'Vượt ngưỡng ngày @here', delta: 40 }],
        },
      },
    },
  });

  assert.deepEqual(playerEmbed.allowed_mentions, { parse: [] });
  assert.equal(playerEmbed.embeds.length, 5);
  assert.equal(playerEmbed.embeds[0].color, 0xef4444);
  const serialized = JSON.stringify(playerEmbed);
  assert.equal(serialized.includes('@everyone'), false);
  assert.equal(serialized.includes('@here'), false);
  assert.ok(serialized.includes('Bé Lan'));
  assert.ok(serialized.includes('Mèo Thần Tài'));
  assert.ok(serialized.includes('TANTHU2026'));
  assert.ok(serialized.includes('1.240 ELO'));
  assert.ok(measureDiscordEmbedsTotalChars(playerEmbed.embeds) <= 5600);

  // Budget enforcement clamps giant embeds safely under 5600 chars
  const huge = enforceDiscordEmbedsBudget(
    [
      {
        title: 'Big',
        fields: [
          { name: 'F1', value: 'A'.repeat(940), inline: false },
          { name: 'F2', value: 'B'.repeat(940), inline: false },
          { name: 'F3', value: 'C'.repeat(940), inline: false },
          { name: 'F4', value: 'D'.repeat(940), inline: false },
          { name: 'F5', value: 'E'.repeat(940), inline: false },
          { name: 'F6', value: 'F'.repeat(940), inline: false },
          { name: 'F7', value: 'G'.repeat(940), inline: false },
        ],
      },
    ],
    5600,
  );
  assert.ok(measureDiscordEmbedsTotalChars(huge) <= 5600);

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
