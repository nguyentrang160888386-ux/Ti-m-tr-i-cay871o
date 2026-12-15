import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUILD_CANCEL_FREE_MS,
  GUILD_COOP_TASKS,
  GUILD_CREATE_COST,
  GUILD_CREATE_LEVEL,
  GUILD_DONOR_TITLES,
  GUILD_GOLD_TIERS,
  GUILD_LEAVE_LOCK_MS,
  GUILD_MIN_CHEST_PTS,
  GUILD_MIN_DAY,
  GUILD_MIN_LEVEL,
  GUILD_PERKS,
  GUILD_RANK_CLAIM_WEEKS,
  GUILD_RANK_COINS,
  GUILD_RANK_TITLES,
  GUILD_RENAME_GAP_MS,
  GUILD_SHOP_ITEMS,
  GUILD_SLOT_COOLDOWN_MS,
  GUILD_TUT_MIN_DAY,
  GUILD_WORKSHOP_LV2,
  GUILD_DISBAND_MIN,
  buildGuildSettingsPatch,
  canAccessGuildAtLevel,
  canCreateGuild,
  evaluateGuildJoinEligibility,
  canEarnPointsInGuildThisWeek,
  canOpenGuildSettings,
  computeGuildActiveBuffs,
  computeGuildDailyMetricDeltas,
  computeGuildLevelFromXp,
  computeGuildRankPts,
  computePerkCancelRefund,
  evaluateGuildBuffEligibility,
  extractGuildDailyMetricsFromState,
  filterAndSortGuildDirectory,
  filterGuildMembersForSearch,
  filterUnappliedGuildGrants,
  findGuildRankTitleDef,
  findGuildShopItemDef,
  generateGuildDailyTasks,
  getChestTargetPts,
  getCoopRewardPts,
  getCoopTaskTarget,
  getEffectiveGuildSize,
  getGuildChatPollDelayMs,
  getGuildDonorTitle,
  getGuildGoldSlots,
  getGuildGoldTierSpec,
  getGuildLevelDef,
  getGuildMaxMembers,
  getGuildPerkBuildMins,
  getGuildPerkCost,
  getGuildPerkLevelReq,
  getGuildRankRewardForPlace,
  getGuildRenameCooldownRemainMs,
  getGuildShopTier,
  getGuildWorkshops,
  getHighestUnlockedChestIndex,
  getLateNightGuildSaveDelayMs,
  getLeaveLockRemainMs,
  getRankTitleExpiryMsForWeek,
  getSlotCooldownRemainMs,
  getVnDayKey,
  getVnWeekEndMs,
  getVnWeekKey,
  getVnWeekStartMs,
  getVnWeekStartMsFromKey,
  hasGuildBadWord,
  isValidGuildId,
  isVisibleBlockingElementMetrics,
  mergeGuildVoteCounts,
  normalizeGuildDesc,
  normalizeGuildName,
  normalizeGuildTag,
  pruneRecentWeekKeysMap,
  resolveGuildSeenSeq,
  shouldResetGuildDayTaskBase,
  shouldStartGuildTutorial,
  shouldThrottleTouch,
  sortGuildRankingEntries,
  validateGuildName,
  validateGuildTag,
  evaluateGuildSpendReplayGuard,
  isGuildLeaderRankClaimEligible,
  canAddGuildMemberAtomic,
  selectCronGuildPruneBatch,
} from './guildLogic';

test('canAccessGuildAtLevel & evaluateGuildJoinEligibility enforce level 3 + 15 days and allow admin override', () => {
  assert.equal(GUILD_MIN_LEVEL, 3);
  assert.equal(GUILD_MIN_DAY, 15);
  assert.equal(canAccessGuildAtLevel(1, false), false);
  assert.equal(canAccessGuildAtLevel(2, false), false);
  assert.equal(canAccessGuildAtLevel(3, false), true);
  assert.equal(canAccessGuildAtLevel(12, false), true);
  assert.equal(canAccessGuildAtLevel(1, true), true);

  assert.deepEqual(evaluateGuildJoinEligibility(2, 20, false), { ok: false, levelOk: false, dayOk: true });
  assert.deepEqual(evaluateGuildJoinEligibility(3, 14, false), { ok: false, levelOk: true, dayOk: false });
  assert.deepEqual(evaluateGuildJoinEligibility(2, 10, false), { ok: false, levelOk: false, dayOk: false });
  assert.deepEqual(evaluateGuildJoinEligibility(3, 15, false), { ok: true, levelOk: true, dayOk: true });
  assert.deepEqual(evaluateGuildJoinEligibility(1, 1, true), { ok: true, levelOk: true, dayOk: true });
});

test('computeGuildLevelFromXp progresses accurately across levels 1..10 with workshops and balanced passive buffs', () => {
  assert.equal(computeGuildLevelFromXp(0).level, 1);
  assert.equal(computeGuildLevelFromXp(1499).level, 1);
  assert.equal(computeGuildLevelFromXp(1500).level, 2);
  assert.equal(computeGuildLevelFromXp(4500).perkSlots, 3);
  assert.equal(computeGuildLevelFromXp(10000).level, 4);
  assert.equal(computeGuildLevelFromXp(34999).level, 4);
  assert.equal(computeGuildLevelFromXp(35000).level, 5);
  assert.equal(computeGuildLevelFromXp(65000).level, 6);
  assert.equal(computeGuildLevelFromXp(105000).level, 7);
  assert.equal(computeGuildLevelFromXp(160000).level, 8);
  assert.equal(computeGuildLevelFromXp(230000).level, 9);
  assert.equal(computeGuildLevelFromXp(320000).level, 10);
  assert.equal(computeGuildLevelFromXp(9999999).level, 10);
  assert.equal(computeGuildLevelFromXp(9999999).perkSlots, 8);

  assert.equal(getGuildWorkshops(1), 1);
  assert.equal(getGuildWorkshops(GUILD_WORKSHOP_LV2 - 1), 1);
  assert.equal(getGuildWorkshops(GUILD_WORKSHOP_LV2), 2);
  assert.equal(getGuildWorkshops(10), 2);

  assert.deepEqual(getGuildLevelDef(1).passiveBuff, { customersPct: 1, patiencePct: 1, tipPct: 0.5 });
  assert.deepEqual(getGuildLevelDef(10).passiveBuff, { customersPct: 6, patiencePct: 10, tipPct: 5 });
});

test('weekly chest thresholds and coop targets scale safely between 15 and 100 effective members', () => {
  assert.equal(getEffectiveGuildSize(1), 15);
  assert.equal(getEffectiveGuildSize(20), 20);
  assert.equal(getEffectiveGuildSize(500), 100);

  const bronze15 = getChestTargetPts(0, 1);
  assert.equal(bronze15, 3000);
  assert.equal(getHighestUnlockedChestIndex(bronze15 - 1, 1), -1);
  assert.equal(getHighestUnlockedChestIndex(bronze15, 1), 0);
  assert.equal(getHighestUnlockedChestIndex(36000, 1), 3);

  assert.equal(GUILD_COOP_TASKS.length, 4);
  assert.equal(getCoopTaskTarget(GUILD_COOP_TASKS[0], 1), 120 * 15);
  assert.equal(getCoopTaskTarget(GUILD_COOP_TASKS[1], 1), 85 * 15);
  assert.equal(getCoopTaskTarget(GUILD_COOP_TASKS[2], 1), 10 * 15);
  assert.equal(getCoopTaskTarget(GUILD_COOP_TASKS[3], 1), 15 * 15);
  assert.equal(getCoopTaskTarget(GUILD_COOP_TASKS[0], 35), 120 * 35);
  assert.equal(getCoopTaskTarget(GUILD_COOP_TASKS[1], 35), 85 * 35);
  assert.equal(getCoopTaskTarget(GUILD_COOP_TASKS[2], 35), 10 * 35);
  assert.equal(getCoopTaskTarget(GUILD_COOP_TASKS[3], 35), 15 * 35);
  assert.equal(getCoopRewardPts(1), 3000);
  assert.equal(getCoopRewardPts(20), 4000);
  assert.equal(getCoopRewardPts(35), 7000);
});

test('computeGuildActiveBuffs aggregates all active perks (including converted extra-order skill), ignores soon perks, applies level passives & 10-tier Golden Hour', () => {
  const now = 1_750_000_000_000;
  const buffs = computeGuildActiveBuffs(
    {
      cool: { tier: 2, on: true }, // +6% patience
      fixed: { tier: 3, on: true }, // -12% fixed cost
      tax: { tier: 2, on: true }, // -8% income tax
      customers: { tier: 2, on: true }, // +2.5%
      rev: { tier: 4, on: true }, // +3% revenue bonus
      patience: { tier: 3, on: true }, // +3.5% extra order (oneMoreChanceBonus, NOT patienceMult)
      tip: { tier: 1, on: false }, // disabled -> 0
      prep: { tier: 5, on: true }, // +12.5%
      quality: { tier: 4, on: true }, // +7% quality (+0.07)
      reputation: { tier: 2, on: true }, // +0.6
      supply: { tier: 5, on: true }, // soon: true -> ignored
      build: { tier: 5, on: true }, // soon: true -> ignored
      lixi: { tier: 5, on: true }, // soon: true -> ignored
      gold: { tier: 1, on: false },
    },
    { startAt: now - 10_000, endAt: now + 50_000, tier: 1 }, // active Golden Hour Tier 1: +6% customers, +3% tip
    now,
  );

  assert.equal(buffs.goldHourActive, true);
  assert.equal(buffs.goldHourTier, 1);
  assert.equal(buffs.customersMult, 1.085); // 1 + (2.5 + 6)/100
  assert.equal(buffs.patienceMult, 1.06); // only cool (+6%), patience perk moved to oneMoreChanceBonus
  assert.equal(buffs.oneMoreChanceBonus, 0.035); // patience tier 3 -> +3.5% extra order
  assert.equal(buffs.tipChanceBonus, 0.03);
  assert.equal(buffs.tipAmountMult, 1.045);
  assert.equal(buffs.prepSpeedMult, 1.125);
  assert.equal(buffs.reputationPerDay, 0.6);
  assert.equal(buffs.fixedCostCutPct, 12);
  assert.equal(buffs.taxCutPct, 8);
  assert.equal(buffs.revenueBonusPct, 3);
  assert.equal(buffs.qualityAddBonus, 0.07);

  // Locked Golden Hour (tier 0) does not activate even with timestamps
  const lockedGold = computeGuildActiveBuffs({}, { startAt: now - 10_000, endAt: now + 50_000 }, now);
  assert.equal(lockedGold.goldHourTier, 0);
  assert.equal(lockedGold.goldHourActive, false);

  // With Guild Level 10 passive (+6% cust, +10% pat, +5% tip) & Golden Hour Tier 10 (+30% cust, +15% tip)
  const lv10Gold10 = computeGuildActiveBuffs(
    { gold: { tier: 10, on: false } },
    { startAt: now - 10_000, endAt: now + 50_000, tier: 10 },
    now,
    { guildLevel: 10, buffsEligible: true },
  );
  assert.equal(lv10Gold10.goldHourTier, 10);
  assert.equal(lv10Gold10.customersMult, 1.36); // 1 + (6 + 30)/100
  assert.equal(lv10Gold10.patienceMult, 1.1);
  assert.equal(lv10Gold10.tipChanceBonus, 0.2); // (5 + 15)/100

  // Paused buffs when ineligible (week 2+ with < 150 prev week pts)
  const paused = computeGuildActiveBuffs(
    { customers: { tier: 5, on: true }, fixed: { tier: 5, on: true }, tax: { tier: 5, on: true }, rev: { tier: 5, on: true }, quality: { tier: 5, on: true }, patience: { tier: 5, on: true } },
    { startAt: now - 10_000, endAt: now + 50_000, tier: 5 },
    now,
    { guildLevel: 10, buffsEligible: false, buffBlockReason: 'prev_week_pts' },
  );
  assert.equal(paused.buffsEligible, false);
  assert.equal(paused.buffBlockReason, 'prev_week_pts');
  assert.equal(paused.customersMult, 1);
  assert.equal(paused.fixedCostCutPct, 0);
  assert.equal(paused.taxCutPct, 0);
  assert.equal(paused.revenueBonusPct, 0);
  assert.equal(paused.qualityAddBonus, 0);
  assert.equal(paused.oneMoreChanceBonus, 0);
  assert.equal(paused.goldHourActive, false);

  // Expired Golden Hour does not apply
  const expired = computeGuildActiveBuffs({}, { startAt: now - 50_000, endAt: now - 1 }, now);
  assert.equal(expired.goldHourActive, false);
  assert.equal(expired.customersMult, 1);
  assert.equal(expired.tipChanceBonus, 0);
});

test('max-stacked Guild Lv10 + all Tier 10 perks + Golden Hour T10 stay strictly below every game ceiling and preserve upgrade costs', () => {
  const now = 1_750_000_000_000;
  const maxOwned: Record<string, { tier: number; on: boolean }> = {};
  for (const def of GUILD_PERKS) {
    assert.equal(def.values.length, def.maxTier);
    for (let i = 1; i < def.values.length; i++) {
      assert.ok(def.values[i] > def.values[i - 1], `${def.id} tier ${i + 1} must be strictly greater than tier ${i}`);
    }
    maxOwned[def.id] = { tier: def.maxTier, on: !def.cmd && !def.soon };
  }
  const maxBuffs = computeGuildActiveBuffs(
    maxOwned,
    { startAt: now - 10_000, endAt: now + 50_000, tier: 10 },
    now,
    { guildLevel: 10, buffsEligible: true },
  );

  // Hard ceiling checks matching src/game.js caps in max-stacked endgame (Rep 100 + Shiba + full equipment)
  assert.ok(maxBuffs.fixedCostCutPct < 50, 'fixedCostCutPct must stay below 50% hard cap');
  assert.ok(maxBuffs.taxCutPct < 50, 'taxCutPct must stay below 50% hard cap');
  assert.ok(maxBuffs.revenueBonusPct < 30, 'revenueBonusPct must stay below 30% hard cap');
  // Tip probability ceiling: Rep 100 craft base (0.35) + Shiba (0.15) + Guild Lv10 + Tip T10 + Gold T10 < 1.00
  assert.ok(0.35 + 0.15 + maxBuffs.tipChanceBonus < 1.0, 'max stacked tip chance must stay below 100%');
  // Second-item ceiling: Rep 100 base (0.35) + guild oneMoreChanceBonus < 0.90
  assert.ok(0.35 + maxBuffs.oneMoreChanceBonus < 0.9, 'max stacked second-item chance must stay below 90%');
  // Dine-in reorder ceiling: full equipment vg(0.38, 0.45) + guild oneMoreChanceBonus < 0.95
  const eqOneMore = 0.45 * (1 - Math.exp(-0.38 / 0.45));
  assert.ok(eqOneMore + maxBuffs.oneMoreChanceBonus < 0.95, 'max stacked dine-in reorder must stay below 95%');
  // Quality saturation ceiling: vg(0.15 + qualityAddBonus, 0.15) < 0.15
  const eqPlusGuildQuality = 0.15 * (1 - Math.exp(-(0.15 + maxBuffs.qualityAddBonus) / 0.15));
  assert.ok(eqPlusGuildQuality < 0.15, 'quality bonus must stay strictly below 0.15 cap');

  // Verify upgrade costs remain completely untouched
  assert.equal(getGuildPerkCost('cool', 0), 300);
  assert.equal(getGuildPerkCost('cool', 9), 14000);
  assert.equal(getGuildPerkCost('patience', 0), 450);
  assert.equal(getGuildPerkCost('patience', 9), 19000);
  assert.equal(getGuildPerkCost('customers', 0), 650);
  assert.equal(getGuildPerkCost('customers', 9), 26000);
});

test('24h leave lock, 72h slot cooldown, and 15m/70% perk cancel refund work accurately', () => {
  const now = 1_750_000_000_000;
  assert.equal(getLeaveLockRemainMs(now + GUILD_LEAVE_LOCK_MS, now), GUILD_LEAVE_LOCK_MS);
  assert.equal(getLeaveLockRemainMs(now - 1000, now), 0);

  assert.equal(getSlotCooldownRemainMs(now - 1000, now), GUILD_SLOT_COOLDOWN_MS - 1000);
  assert.equal(getSlotCooldownRemainMs(now - GUILD_SLOT_COOLDOWN_MS - 1, now), 0);

  const freeRefund = computePerkCancelRefund(1000, now - GUILD_CANCEL_FREE_MS + 1000, now);
  assert.equal(freeRefund.isFreeWindow, true);
  assert.equal(freeRefund.refundPct, 100);
  assert.equal(freeRefund.refund, 1000);

  const lateRefund = computePerkCancelRefund(1000, now - GUILD_CANCEL_FREE_MS - 1000, now);
  assert.equal(lateRefund.isFreeWindow, false);
  assert.equal(lateRefund.refundPct, 70);
  assert.equal(lateRefund.refund, 700);
});

test('evaluateGuildBuffEligibility grants grace period in week 1 and strictly enforces 150 prevWeekPts from week 2+', () => {
  const now = Date.parse('2026-12-16T05:00:00Z'); // Wednesday VN
  const curWeekStart = getVnWeekStartMs(now);
  const prevWeekStart = getVnWeekStartMs(now - 7 * 86400 * 1000);

  // Joined this week -> eligible immediately
  assert.equal(
    evaluateGuildBuffEligibility({ joinedAt: curWeekStart + 1000, prevWeekPts: 0, currentWeekPts: 0, nowMs: now }).ok,
    true,
  );
  // Joined during previous week -> still in grace window (joinedAt > prevWeekStart)
  assert.equal(
    evaluateGuildBuffEligibility({ joinedAt: prevWeekStart + 3600_000, prevWeekPts: 0, currentWeekPts: 0, nowMs: now }).ok,
    true,
  );
  // Veteran member (joined before previous week) with < 150 pts last week -> paused all week even if currentWeekPts >= 150
  const blocked = evaluateGuildBuffEligibility({
    joinedAt: prevWeekStart - 3600_000,
    prevWeekPts: GUILD_MIN_CHEST_PTS - 1,
    currentWeekPts: 300,
    nowMs: now,
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'prev_week_pts');
  // Veteran with >= 150 prevWeekPts -> eligible
  assert.equal(
    evaluateGuildBuffEligibility({
      joinedAt: prevWeekStart - 3600_000,
      prevWeekPts: GUILD_MIN_CHEST_PTS,
      currentWeekPts: 0,
      nowMs: now,
    }).ok,
    true,
  );
  // Admin always eligible
  assert.equal(
    evaluateGuildBuffEligibility({
      joinedAt: prevWeekStart - 3600_000,
      prevWeekPts: 0,
      currentWeekPts: 0,
      nowMs: now,
      isAdmin: true,
    }).ok,
    true,
  );
  // Leave/rejoin in the same week with fresh joinedAt still stays blocked when buffBlockedWeekKey matches current week
  const rejoinSameWeek = evaluateGuildBuffEligibility({
    joinedAt: curWeekStart + 3600_000,
    buffBlockedWeekKey: getVnWeekKey(now),
    prevWeekPts: 0,
    currentWeekPts: 0,
    nowMs: now,
  });
  assert.equal(rejoinSameWeek.ok, false);
  assert.equal(rejoinSameWeek.reason, 'prev_week_pts');
  // Leave Sunday night & rejoin next week with fresh joinedAt still stays blocked via preserved buffJoinedAt
  const sundayDodge = evaluateGuildBuffEligibility({
    joinedAt: curWeekStart + 3600_000,
    buffJoinedAt: prevWeekStart - 3600_000,
    prevWeekPts: 40,
    currentWeekPts: 0,
    nowMs: now,
  });
  assert.equal(sundayDodge.ok, false);
  assert.equal(sundayDodge.reason, 'prev_week_pts');
  // Preserved buffJoinedAt unlocks normally once prevWeekPts >= 150
  assert.equal(
    evaluateGuildBuffEligibility({
      joinedAt: curWeekStart + 3600_000,
      buffJoinedAt: prevWeekStart - 3600_000,
      prevWeekPts: GUILD_MIN_CHEST_PTS,
      currentWeekPts: 0,
      nowMs: now,
    }).ok,
    true,
  );
});

test('generateGuildDailyTasks and computeGuildDailyMetricDeltas produce deterministic tasks and monotonic deltas', () => {
  assert.equal(getGuildShopTier(3), 0);
  assert.equal(getGuildShopTier(6), 1);
  assert.equal(getGuildShopTier(9), 2);

  const t1 = generateGuildDailyTasks('2026-12-16', 'uid_alpha', 0);
  const t2 = generateGuildDailyTasks('2026-12-16', 'uid_alpha', 0);
  const tOther = generateGuildDailyTasks('2026-12-16', 'uid_beta', 0);
  assert.equal(t1.length, 6);
  assert.deepEqual(t1, t2);
  assert.deepEqual(
    t1.map((x) => x.kind),
    ['easy', 'easy', 'mid', 'mid', 'hard', 'elite'],
  );
  assert.deepEqual(
    t1.map((x) => x.pts),
    [25, 25, 50, 50, 100, 150],
  );
  assert.notEqual(
    t1.map((x) => x.key).join(','),
    tOther.map((x) => x.key).join(','),
  );

  // Extract baseline mid-day on Day 10
  const baseState = {
    day: 10,
    level: 4,
    totalServed: 100,
    today: { day: 10, satisfied: 5, revenue: 200_000 },
    history: [{ day: 9, satisfied: 20, revenue: 800_000, profit: 300_000 }],
  };
  const base = extractGuildDailyMetricsFromState(baseState);
  // Player finishes Day 10 (profitable) and plays half of Day 11
  const nextState = {
    day: 11,
    level: 4,
    totalServed: 128,
    today: { day: 11, satisfied: 9, revenue: 400_000 },
    history: [
      { day: 9, satisfied: 20, revenue: 800_000, profit: 300_000 },
      { day: 10, satisfied: 15, revenue: 700_000, profit: 250_000 },
    ],
  };
  const deltas = computeGuildDailyMetricDeltas(nextState, base);
  assert.equal(deltas.days, 1);
  assert.equal(deltas.served, 28);
  assert.equal(deltas.satisfied, 10 + 9); // (15-5) from Day 10 + 9 from Day 11
  assert.equal(deltas.revenue, 500_000 + 400_000);
  assert.equal(deltas.profit, 250_000);
  assert.equal(deltas.goodDays, 1);
});

test('Golden Hour 10 tiers, Tier 1 unlock requirement, and 20:00/21:00 VN evening slots', () => {
  assert.equal(GUILD_GOLD_TIERS.length, 10);
  assert.equal(getGuildGoldTierSpec(1).cost, 600);
  assert.equal(getGuildGoldTierSpec(1).cdHours, 48);
  assert.equal(getGuildGoldTierSpec(1).customersPct, 6);
  assert.equal(getGuildGoldTierSpec(1).tipPct, 3);
  assert.equal(getGuildGoldTierSpec(5).cost, 1000);
  assert.equal(getGuildGoldTierSpec(5).customersPct, 18);
  assert.equal(getGuildGoldTierSpec(5).tipPct, 9);
  assert.equal(getGuildGoldTierSpec(5).cdHours, 30);
  assert.equal(getGuildGoldTierSpec(10).cost, 1800);
  assert.equal(getGuildGoldTierSpec(10).customersPct, 30);
  assert.equal(getGuildGoldTierSpec(10).tipPct, 15);
  assert.equal(getGuildGoldTierSpec(10).cdHours, 24);

  // Unlocking Tier 1 requires Guild Level 2, Class II cost (450), and 30 min build time
  assert.equal(getGuildPerkLevelReq('gold', 0), 2);
  assert.equal(getGuildPerkCost('gold', 0), 450);
  assert.equal(getGuildPerkBuildMins('gold', 0), 30);

  // 2026-12-16 14:00 VN = 07:00 UTC -> max 3 slots (Today 20:00, Today 21:00, Tomorrow 20:00)
  const nowVn14 = Date.parse('2026-12-16T07:00:00Z');
  const slots = getGuildGoldSlots(nowVn14, 0);
  assert.equal(slots.length, 3);
  assert.equal(slots[0].labelVi, 'Hôm nay 20:00');
  assert.equal(slots[1].labelVi, 'Hôm nay 21:00');
  assert.equal(slots[2].labelVi, 'Ngày mai 20:00');

  // If cooldown ends at Today 20:30 VN, Today 20:00 is filtered out
  const cdUntil = slots[0].startAt + 30 * 60 * 1000;
  const slotsAfterCd = getGuildGoldSlots(nowVn14, cdUntil);
  assert.equal(slotsAfterCd.length, 3);
  assert.equal(slotsAfterCd[0].labelVi, 'Hôm nay 21:00');
  assert.equal(slotsAfterCd[1].labelVi, 'Ngày mai 20:00');
  assert.equal(slotsAfterCd[2].labelVi, 'Ngày mai 21:00');
});

test('14 Guild perks (11 active + 3 soon, 10 tiers), 4 donor titles, and 5 cosmetic + 4 utility + legacy shop items resolve cleanly', () => {
  assert.equal(GUILD_PERKS.length, 14);
  const soonIds = GUILD_PERKS.filter((p) => p.soon).map((p) => p.id);
  assert.deepEqual(soonIds, ['supply', 'build', 'lixi']);
  assert.equal(GUILD_PERKS.filter((p) => !p.soon).length, 11);
  for (const p of GUILD_PERKS) {
    assert.equal(p.maxTier, 10);
    assert.equal(p.reqLevels.length, 10);
    assert.equal(p.costs.length, 10);
    assert.equal(p.buildMins.length, 10);
    assert.equal(p.values.length, 10);
  }
  assert.equal(GUILD_PERKS.find((p) => p.id === 'gold')?.cls, 'II');
  assert.equal(getGuildPerkLevelReq('cool', 0), 1);
  assert.equal(getGuildPerkCost('cool', 0), 300);
  assert.equal(getGuildPerkBuildMins('cool', 0), 30);
  assert.equal(getGuildPerkLevelReq('customers', 9), 10);
  assert.equal(getGuildPerkLevelReq('tax', 0), 3);
  assert.equal(getGuildPerkLevelReq('quality', 0), 3);

  assert.equal(GUILD_DONOR_TITLES.length, 4);
  assert.equal(getGuildDonorTitle(0).current, null);
  assert.equal(getGuildDonorTitle(0).next?.threshold, 500);
  assert.equal(getGuildDonorTitle(500).current?.name, 'Nhà Hảo Tâm Hội');
  assert.equal(getGuildDonorTitle(50000).current?.name, 'Thần Tài Của Hội');
  assert.equal(getGuildDonorTitle(50000).next, null);

  const cosmetics = GUILD_SHOP_ITEMS.filter((x) => x.kind !== 'util');
  assert.equal(cosmetics.length, 5);
  assert.deepEqual(
    cosmetics.map((x) => x.minGuildLevel),
    [2, 3, 4, 5, 8],
  );
  assert.equal(findGuildShopItemDef('bubble_guild')?.kind, 'bubble');
  assert.equal(findGuildShopItemDef('flag_shop')?.kind, 'flag');
  assert.equal(findGuildShopItemDef('badge_ngoisao')?.kind, 'badge'); // legacy item preserved
  assert.equal(findGuildShopItemDef('nonexistent'), null);
});

test('Vietnam day/week rollover and adaptive chat/news polling backoff behave cleanly', () => {
  // 2026-12-14 00:30 ICT is Monday in Vietnam (2026-12-13 17:30 UTC)
  const monVn = Date.parse('2026-12-13T17:30:00Z');
  const sunVn = Date.parse('2026-12-13T16:30:00Z');
  assert.equal(getVnDayKey(sunVn), '2026-12-13');
  assert.equal(getVnDayKey(monVn), '2026-12-14');
  assert.notEqual(getVnWeekKey(sunVn), getVnWeekKey(monVn));
  assert.ok(getVnWeekEndMs(monVn) > monVn);

  assert.equal(getGuildChatPollDelayMs(0, false), 6000);
  assert.equal(getGuildChatPollDelayMs(1, false), 12000);
  assert.equal(getGuildChatPollDelayMs(2, false), 30000);
  assert.equal(getGuildChatPollDelayMs(9, false), 60000);
  assert.equal(getGuildChatPollDelayMs(0, true), 30000);
  assert.equal(getGuildChatPollDelayMs(5, true), 120000);
});

test('pruneRecentWeekKeysMap keeps only latest N valid ISO weeks', () => {
  const input = {
    '2025-W50': 10,
    '2026-W01': 20,
    '2026-W02': 30,
    '2026-W03': 40,
    '2026-W04': 50,
    'bad-key': 99,
  };
  const { cleaned, pruned } = pruneRecentWeekKeysMap(input, 3);
  assert.equal(pruned, true);
  assert.deepEqual(cleaned, {
    '2026-W02': 30,
    '2026-W03': 40,
    '2026-W04': 50,
  });

  const small = pruneRecentWeekKeysMap({ '2026-W49': 1, '2026-W50': 2 }, 8);
  assert.equal(small.pruned, false);
  assert.deepEqual(small.cleaned, { '2026-W49': 1, '2026-W50': 2 });
});

test('filterGuildMembersForSearch matches case-insensitively by shop or uid with limit', () => {
  const members = [
    { uid: 'u1', shop: 'Tiệm Cam Sành' },
    { uid: 'u2', shop: 'Sài Gòn Fruit' },
    { uid: 'abc99', shop: 'Chợ Bến Thành' },
  ];
  assert.deepEqual(filterGuildMembersForSearch(members, 'cam').map((m) => m.uid), ['u1']);
  assert.deepEqual(filterGuildMembersForSearch(members, 'ABC99').map((m) => m.uid), ['abc99']);
  assert.deepEqual(filterGuildMembersForSearch(members, ' ', 10), []);
  assert.equal(filterGuildMembersForSearch(members, 'u', 1).length, 1);
});

test('mergeGuildVoteCounts deduplicates legacy and separated vote maps', () => {
  const counts = mergeGuildVoteCounts(
    { u1: 'prep', u3: 'customers', u4: null },
    { u1: 'tip', u2: 'tip', u4: 'tip', u5: 'invalid_perk' },
  );
  assert.deepEqual(counts, {
    prep: 1,
    tip: 1,
    customers: 1,
  });
});

test('shouldThrottleTouch enforces cooldown window cleanly', () => {
  assert.equal(shouldThrottleTouch(undefined, 1_000_000, 300_000), true);
  assert.equal(shouldThrottleTouch(900_000, 1_000_000, 300_000), false);
  assert.equal(shouldThrottleTouch(699_999, 1_000_000, 300_000), true);
});

test('Multi-Guild member slots scale 20..65 from Lv.1 to Lv.10', () => {
  assert.equal(getGuildMaxMembers(1), 20);
  assert.equal(getGuildMaxMembers(5), 40);
  assert.equal(getGuildMaxMembers(10), 65);
  assert.equal(getGuildMaxMembers(99), 65);
});

test('Multi-Guild name/tag normalization, validation, creation eligibility & rename cooldown', () => {
  assert.equal(normalizeGuildName('  Hội   Trái   Cây  '), 'Hội Trái Cây');
  assert.equal(normalizeGuildTag(' sg-fc 1! '), 'SGFC1');
  assert.equal(validateGuildName('AB').ok, false);
  assert.equal(validateGuildName('Hội Cam').ok, true);
  assert.equal(validateGuildTag('A').ok, false);
  assert.equal(validateGuildTag('FRUIT').ok, true);

  const now = 1_750_000_000_000;
  assert.equal(GUILD_CREATE_LEVEL, 8);
  assert.equal(GUILD_CREATE_COST, 100_000_000);
  assert.equal(canCreateGuild({ shopLevel: GUILD_CREATE_LEVEL - 1, money: GUILD_CREATE_COST, nowMs: now, isAdmin: false }).ok, false);
  assert.equal(canCreateGuild({ shopLevel: GUILD_CREATE_LEVEL, money: GUILD_CREATE_COST - 1, nowMs: now, isAdmin: false }).ok, false);
  assert.equal(canCreateGuild({ shopLevel: GUILD_CREATE_LEVEL, money: GUILD_CREATE_COST, leaveLockUntil: now + 60_000, nowMs: now, isAdmin: false }).ok, false);
  assert.equal(canCreateGuild({ shopLevel: GUILD_CREATE_LEVEL, money: GUILD_CREATE_COST, nowMs: now, isAdmin: false }).ok, true);
  assert.equal(canCreateGuild({ shopLevel: 1, money: 0, nowMs: now, isAdmin: true }).ok, true);

  assert.equal(getGuildRenameCooldownRemainMs(0, now), 0);
  assert.equal(getGuildRenameCooldownRemainMs(now - 10_000, now), GUILD_RENAME_GAP_MS - 10_000);
  assert.equal(getGuildRenameCooldownRemainMs(now - GUILD_RENAME_GAP_MS - 1, now), 0);
});

test('filterAndSortGuildDirectory prioritizes exact tag match, active non-full guilds, and weekly points', () => {
  const list = [
    { id: 'g1', name: 'Xóm Xoài', tag: 'XOAI', icon: 'cup', color: '#e11d48', desc: '', mode: 'open' as const, members: 20, slots: 20, full: true, level: 1, xp: 0, weekPts: 9000, activeAt: 100 },
    { id: 'g2', name: 'Hội Cam Sành', tag: 'CAM', icon: 'star', color: '#2563eb', desc: '', mode: 'apply' as const, members: 10, slots: 20, full: false, level: 2, xp: 1500, weekPts: 5000, activeAt: 200 },
    { id: 'g3', name: 'Vườn Cam Tươi', tag: 'VCAM', icon: 'crown', color: '#16a34a', desc: '', mode: 'open' as const, members: 5, slots: 25, full: false, level: 3, xp: 4500, weekPts: 7000, activeAt: 300 },
  ];
  const byTag = filterAndSortGuildDirectory(list, 'CAM');
  assert.equal(byTag[0].id, 'g2');
  assert.equal(byTag[1].id, 'g3');

  const all = filterAndSortGuildDirectory(list, '');
  assert.equal(all[0].id, 'g3'); // non-full highest weekPts first
  assert.equal(all[all.length - 1].id, 'g1'); // full guild ranked after open-slot guilds

  const ranked = filterAndSortGuildDirectory(list, '', 'ranking');
  assert.equal(ranked[0].id, 'g1'); // ranking mode sorts strictly by weekPts regardless of full
});

test('shouldStartGuildTutorial triggers for both new Day 1 players and returning players and respects guard flags', () => {
  assert.equal(GUILD_TUT_MIN_DAY, 1);
  assert.equal(
    shouldStartGuildTutorial({ uid: 'u1', shopDay: 1, inShop: true, isBanned: false, isKicked: false, isDone: false, isMember: false }),
    true,
  );
  assert.equal(
    shouldStartGuildTutorial({ uid: 'u1', shopDay: 2, inShop: true, isBanned: false, isKicked: false, isDone: false, isMember: false }),
    true,
  );
  assert.equal(
    shouldStartGuildTutorial({ uid: 'u1', shopDay: 50, inShop: true, isBanned: false, isKicked: false, isDone: false, isMember: false }),
    true,
  );
  assert.equal(
    shouldStartGuildTutorial({ uid: '', shopDay: 1, inShop: true, isBanned: false, isKicked: false, isDone: false, isMember: false }),
    false,
  );
  assert.equal(
    shouldStartGuildTutorial({ uid: 'u1', shopDay: 1, inShop: false, isBanned: false, isKicked: false, isDone: false, isMember: false }),
    false,
  );
  assert.equal(
    shouldStartGuildTutorial({ uid: 'u1', shopDay: 1, inShop: true, isBanned: true, isKicked: false, isDone: false, isMember: false }),
    false,
  );
  assert.equal(
    shouldStartGuildTutorial({ uid: 'u1', shopDay: 1, inShop: true, isBanned: false, isKicked: true, isDone: false, isMember: false }),
    false,
  );
  assert.equal(
    shouldStartGuildTutorial({ uid: 'u1', shopDay: 1, inShop: true, isBanned: false, isKicked: false, isDone: true, isMember: false }),
    false,
  );
  assert.equal(
    shouldStartGuildTutorial({ uid: 'u1', shopDay: 1, inShop: true, isBanned: false, isKicked: false, isDone: false, isMember: true }),
    false,
  );
});

test('computeGuildRankPts subtracts leaver contributions and floors safely at 0', () => {
  assert.equal(computeGuildRankPts(1200, undefined), 1200);
  assert.equal(computeGuildRankPts(1200, { u1: 300, u2: 150 }), 750);
  assert.equal(computeGuildRankPts(1200, { u1: 900, u2: 500 }), 0);
  assert.equal(computeGuildRankPts(-50, { u1: -20 }), 0);
});

test('canEarnPointsInGuildThisWeek blocks Guild B in the same week, allows rejoining Guild A, and unlocks on Monday rollover', () => {
  assert.equal(isValidGuildId('main'), true);
  assert.equal(isValidGuildId('g_abc123'), true);
  assert.equal(isValidGuildId('bad'), false);

  // Same week, locked to Guild A -> Guild A allowed, Guild B blocked
  assert.equal(
    canEarnPointsInGuildThisWeek({
      memberWeekKey: '2026-W50',
      memberWeekGuildId: 'g_alpha',
      currentGuildId: 'g_alpha',
      currentWeekKey: '2026-W50',
    }),
    true,
  );
  assert.equal(
    canEarnPointsInGuildThisWeek({
      memberWeekKey: '2026-W50',
      memberWeekGuildId: 'g_alpha',
      currentGuildId: 'g_beta1',
      currentWeekKey: '2026-W50',
    }),
    false,
  );

  // New ISO week (Monday 00:00 VN rollover) -> Guild B unlocked immediately
  assert.equal(
    canEarnPointsInGuildThisWeek({
      memberWeekKey: '2026-W50',
      memberWeekGuildId: 'g_alpha',
      currentGuildId: 'g_beta1',
      currentWeekKey: '2026-W51',
    }),
    true,
  );

  // No prior weekGuildId in current week -> allowed
  assert.equal(
    canEarnPointsInGuildThisWeek({
      memberWeekKey: '2026-W51',
      memberWeekGuildId: '',
      currentGuildId: 'g_beta1',
      currentWeekKey: '2026-W51',
    }),
    true,
  );
});

test('sortGuildRankingEntries orders by rankPts DESC -> xp DESC -> createdAt ASC -> members DESC', () => {
  const rows = [
    { id: 'tie_late', rankPts: 500, xp: 2000, createdAt: 200, members: 30 },
    { id: 'tie_low_mem', rankPts: 500, xp: 2000, createdAt: 100, members: 10 },
    { id: 'tie_high_mem', rankPts: 500, xp: 2000, createdAt: 100, members: 25 },
    { id: 'tie_no_created', rankPts: 500, xp: 2000, createdAt: 0, members: 50 },
    { id: 'high_xp', rankPts: 500, xp: 3000, createdAt: 999, members: 5 },
    { id: 'top_pts', rankPts: 800, xp: 100, createdAt: 999, members: 5 },
    { id: 'fallback_weekpts', weekPts: 600, xp: 100, createdAt: 999, members: 5 },
  ];
  const sorted = sortGuildRankingEntries(rows);
  assert.deepEqual(
    sorted.map((r) => r.id),
    ['top_pts', 'fallback_weekpts', 'high_xp', 'tie_high_mem', 'tie_low_mem', 'tie_late', 'tie_no_created'],
  );
});

test('Top 1-10 GUILD_RANK_COINS and Top 1-3 GUILD_RANK_TITLES resolve accurately', () => {
  assert.equal(GUILD_RANK_CLAIM_WEEKS, 4);
  assert.deepEqual([...GUILD_RANK_COINS], [600, 450, 350, 200, 200, 200, 200, 200, 200, 200]);
  assert.equal(GUILD_RANK_TITLES.length, 3);

  const r1Lead = getGuildRankRewardForPlace(1, true);
  assert.equal(r1Lead.coins, 600);
  assert.equal(r1Lead.title?.id, 't_guild_1_lead');
  assert.equal(r1Lead.title?.name, 'Bá Chủ Phố Hội');
  assert.equal(r1Lead.title?.isLead, true);

  const r2Mem = getGuildRankRewardForPlace(2, false);
  assert.equal(r2Mem.coins, 450);
  assert.equal(r2Mem.title?.id, 't_guild_2_mem');
  assert.equal(r2Mem.title?.name, 'Ngân Kỵ Á Quân Hội');
  assert.equal(r2Mem.title?.isLead, false);

  const r4 = getGuildRankRewardForPlace(4, true);
  assert.equal(r4.coins, 200);
  assert.equal(r4.title, null);

  const r11 = getGuildRankRewardForPlace(11, true);
  assert.equal(r11.coins, 0);
  assert.equal(r11.title, null);

  assert.equal(findGuildRankTitleDef('t_guild_3_lead')?.rank, 3);
  assert.equal(findGuildRankTitleDef('t_guild_3_mem')?.name, 'Hỏa Vệ Hạng Ba Hội');
  assert.equal(findGuildRankTitleDef('unknown'), null);
});

test('getLateNightGuildSaveDelayMs schedules 23:50:00-23:58:30 VN before cutoff and next day after 23:59 or already saved', () => {
  // 2026-12-16 23:49:00 VN = 2026-12-16T16:49:00Z -> 1m before 23:50:00 VN
  const beforeWindow = Date.parse('2026-12-16T16:49:00Z');
  const s0 = getLateNightGuildSaveDelayMs(beforeWindow, 0, '');
  assert.equal(s0.vnDate, '2026-12-16');
  assert.equal(s0.delayMs, 60_000);

  const sMax = getLateNightGuildSaveDelayMs(beforeWindow, 0.5, '');
  assert.equal(sMax.delayMs, 60_000 + Math.floor(0.5 * 510_000));

  // Inside 23:50..23:59 VN -> immediate jitter within 0..45s
  const insideWindow = Date.parse('2026-12-16T16:52:00Z');
  const sInside = getLateNightGuildSaveDelayMs(insideWindow, 0.4, '');
  assert.equal(sInside.vnDate, '2026-12-16');
  assert.equal(sInside.delayMs, Math.floor(0.4 * 45_000));

  // Already saved today -> schedules for tomorrow 23:50:00..23:58:30 VN
  const sAlready = getLateNightGuildSaveDelayMs(beforeWindow, 0, '2026-12-16');
  assert.equal(sAlready.vnDate, '2026-12-17');
  assert.equal(sAlready.delayMs, 60_000 + 24 * 3600_000);

  // At 23:59:30 VN (past cutoff 23:59:00) -> schedules for tomorrow 23:50:00..23:58:30 VN
  const afterCutoff = Date.parse('2026-12-16T16:59:30Z');
  const sLate = getLateNightGuildSaveDelayMs(afterCutoff, 0, '');
  assert.equal(sLate.vnDate, '2026-12-17');
  assert.equal(sLate.delayMs, 30_000 + (24 * 3600_000 - 600_000));
});

test('canOpenGuildSettings allows only admin when in a guild and buildGuildSettingsPatch diffs cleanly', () => {
  assert.equal(canOpenGuildSettings(false, true, false), false);
  assert.equal(canOpenGuildSettings(false, true, true), false);
  assert.equal(canOpenGuildSettings(true, false, true), false);
  assert.equal(canOpenGuildSettings(false, false, false), false);
  assert.equal(canOpenGuildSettings(true, true, false), true);
  assert.equal(canOpenGuildSettings(true, true, true), true);

  assert.equal(normalizeGuildDesc('  Chơi   vui\tmỗi ngày  '), 'Chơi vui mỗi ngày');
  assert.equal(normalizeGuildDesc('a'.repeat(200)).length, 120);

  const cur = {
    icon: 'crown',
    color: '#e11d48',
    desc: 'Hội vui vẻ',
    mode: 'apply' as const,
    chatEnabled: true,
  };

  // Unchanged draft -> hasChanges false, empty patch
  const same = buildGuildSettingsPatch(cur, {
    icon: 'crown',
    color: '#e11d48',
    desc: '  Hội   vui vẻ  ',
    mode: 'apply',
    chatEnabled: true,
  });
  assert.equal(same.hasChanges, false);
  assert.deepEqual(same.patch, {});

  // Lock chat + change mode & desc -> only changed fields included
  const changed = buildGuildSettingsPatch(cur, {
    icon: 'trophy',
    color: '#0284c7',
    desc: '  Mở   rương tuần  ',
    mode: 'open',
    chatEnabled: false,
  });
  assert.equal(changed.hasChanges, true);
  assert.deepEqual(changed.patch, {
    icon: 'trophy',
    color: '#0284c7',
    desc: 'Mở rương tuần',
    mode: 'open',
    chatEnabled: false,
  });

  // Invalid icon/color rejected safely
  const invalid = buildGuildSettingsPatch(cur, {
    icon: 'hacked_icon',
    color: 'not-a-hex',
    desc: 'Hội vui vẻ',
    mode: 'apply',
    chatEnabled: false,
  });
  assert.equal(invalid.hasChanges, true);
  assert.deepEqual(invalid.patch, { chatEnabled: false });
});

test('isVisibleBlockingElementMetrics ignores hidden/0x0 dialogs like #dq-remind and elements inside tutorial layer', () => {
  // Hidden permanently mounted event dialog (#dq-remind / #dq-ev / #rq-remind / #rq-ev)
  assert.equal(
    isVisibleBlockingElementMetrics({ display: 'none', visibility: 'visible', opacity: '1', width: 0, height: 0 }),
    false,
  );
  // Zero-opacity or zero-sized wrapper does not block tutorial
  assert.equal(
    isVisibleBlockingElementMetrics({ display: 'block', visibility: 'visible', opacity: '0', width: 300, height: 200 }),
    false,
  );
  assert.equal(
    isVisibleBlockingElementMetrics({ display: 'block', visibility: 'hidden', opacity: '1', width: 300, height: 200 }),
    false,
  );
  assert.equal(
    isVisibleBlockingElementMetrics({ display: 'block', visibility: 'visible', opacity: '1', width: 0, height: 200 }),
    false,
  );
  // Tutorial's own note dialog must not self-block
  assert.equal(
    isVisibleBlockingElementMetrics({
      insideTutorialLayer: true,
      display: 'block',
      visibility: 'visible',
      opacity: '1',
      width: 260,
      height: 110,
    }),
    false,
  );
  // Truly open visible modal blocks Step 1
  assert.equal(
    isVisibleBlockingElementMetrics({ display: 'flex', visibility: 'visible', opacity: '1', width: 420, height: 540 }),
    true,
  );
});

test('resolveGuildSeenSeq advances seen ID even when newest messages are deleted or feed is empty', () => {
  // Deleted newest message: guildLastId=25, incomingMaxId=24, apiSeq=25 -> advances to 25
  assert.equal(
    resolveGuildSeenSeq({ currentSeenId: 20, guildLastId: 25, apiSeq: 25, incomingMaxId: 24 }),
    25,
  );
  // Empty feed or quick tab switch: immediately uses guildLastId
  assert.equal(
    resolveGuildSeenSeq({ currentSeenId: 0, guildLastId: 12 }),
    12,
  );
  // Never regresses below currentSeenId
  assert.equal(
    resolveGuildSeenSeq({ currentSeenId: 30, guildLastId: 25, apiSeq: 25, incomingMaxId: 20 }),
    30,
  );
});

test('evaluateGuildSpendReplayGuard blocks stale revisions and un-deducted save replays while allowing legitimate gains', () => {
  // 1. Stale revision < serverSpendRev is rejected with CLOUD_CONFLICT
  assert.deepEqual(
    evaluateGuildSpendReplayGuard({
      clientRev: 11,
      serverSpendRev: 12,
      pendingFruit: 300,
      pendingMoney: 0,
      fruitWealthDelta: 0,
      wealthDelta: 0,
      dayDelta: 0,
    }),
    { ok: false, code: 'CLOUD_CONFLICT' },
  );

  // 2. Attacker spoofs clientRev >= serverSpendRev and replays old save with +300 un-deducted Fruit Tickets
  assert.deepEqual(
    evaluateGuildSpendReplayGuard({
      clientRev: 13,
      serverSpendRev: 12,
      pendingFruit: 300,
      pendingMoney: 0,
      fruitWealthDelta: 300,
      wealthDelta: 0,
      dayDelta: 0,
    }),
    { ok: false, code: 'SAVE_GUILD_SPEND_REPLAY' },
  );

  // 3. Legitimate player claims 300 Fruit Tickets via server grant / house reward right after donate
  assert.deepEqual(
    evaluateGuildSpendReplayGuard({
      clientRev: 13,
      serverSpendRev: 12,
      pendingFruit: 300,
      pendingMoney: 0,
      fruitWealthDelta: 300,
      wealthDelta: 0,
      dayDelta: 0,
      unackedFruit: 250,
      hrwDelta: 50,
    }),
    { ok: true },
  );

  // 4. Attacker replays 50M create-guild cost on same day (dayDelta=0)
  assert.deepEqual(
    evaluateGuildSpendReplayGuard({
      clientRev: 13,
      serverSpendRev: 12,
      pendingFruit: 0,
      pendingMoney: 50_000_000,
      fruitWealthDelta: 0,
      wealthDelta: 50_000_000,
      dayDelta: 0,
    }),
    { ok: false, code: 'SAVE_GUILD_SPEND_REPLAY' },
  );

  // 5. Normal player commits deducted save (wealthDelta=0) -> passes cleanly
  assert.deepEqual(
    evaluateGuildSpendReplayGuard({
      clientRev: 13,
      serverSpendRev: 12,
      pendingFruit: 0,
      pendingMoney: 50_000_000,
      fruitWealthDelta: 0,
      wealthDelta: 0,
      dayDelta: 0,
    }),
    { ok: true },
  );
});

test('isGuildLeaderRankClaimEligible freezes leader title to snapshot leaderUid and prevents pass-around', () => {
  // Original leader at weekly close gets leader title even if they later transferred leadership
  assert.equal(
    isGuildLeaderRankClaimEligible({
      uid: 'uid_original_leader',
      rowLeaderUid: 'uid_original_leader',
      pendingRole: 'member',
      currentRole: 'member',
    }),
    true,
  );
  // New leader after Monday transfer CANNOT claim previous week's leader title
  assert.equal(
    isGuildLeaderRankClaimEligible({
      uid: 'uid_new_leader',
      rowLeaderUid: 'uid_original_leader',
      pendingRole: 'leader',
      currentRole: 'leader',
    }),
    false,
  );
  // Legacy week without rowLeaderUid falls back to pendingRole / currentRole
  assert.equal(
    isGuildLeaderRankClaimEligible({
      uid: 'uid_legacy',
      rowLeaderUid: '',
      pendingRole: 'leader',
      currentRole: 'member',
    }),
    true,
  );
});

test('canAddGuildMemberAtomic enforces exact member slot cap and blocks duplicates', () => {
  const fullMap: Record<string, { role: string }> = {};
  for (let i = 1; i <= 20; i++) fullMap[`u${i}`] = { role: 'member' };

  assert.deepEqual(canAddGuildMemberAtomic(fullMap, 'u21', 20), { ok: false, reason: 'FULL' });
  assert.deepEqual(canAddGuildMemberAtomic(fullMap, 'u1', 25), { ok: false, reason: 'ALREADY_IN' });
  assert.deepEqual(canAddGuildMemberAtomic(fullMap, 'u21', 25), { ok: true });
});

test('selectCronGuildPruneBatch rotates fairly across 55 guilds within batchSize=20', () => {
  const guilds = Array.from({ length: 55 }, (_, i) => `g_${String(i + 1).padStart(3, '0')}`);
  const h0 = selectCronGuildPruneBatch(guilds, 0, 20);
  const h1 = selectCronGuildPruneBatch(guilds, 1, 20);
  const h2 = selectCronGuildPruneBatch(guilds, 2, 20);

  assert.equal(h0.length, 20);
  assert.equal(h1.length, 20);
  assert.equal(h2.length, 20);
  const covered = new Set([...h0, ...h1, ...h2]);
  assert.equal(covered.size, 55); // Every single guild gets pruned within 3 hours!

  // Small guild list returns all guilds directly
  assert.deepEqual(selectCronGuildPruneBatch(['g_b', 'g_a'], 5, 20), ['g_a', 'g_b']);
});

test('shouldResetGuildDayTaskBase detects shop reset / New Game and zeros out stale daily deltas', () => {
  const highShopBase = extractGuildDailyMetricsFromState({
    day: 42,
    level: 9,
    totalServed: 1850,
    today: { day: 42, served: 12, satisfied: 10, revenue: 1_200_000 },
    history: [
      { day: 40, served: 45, satisfied: 38, revenue: 4_800_000, profit: 1_900_000 },
      { day: 41, served: 50, satisfied: 42, revenue: 5_100_000, profit: 2_100_000 },
    ],
  });

  // Normal progression forward -> keep baseline
  const normalNext = {
    day: 43,
    level: 9,
    totalServed: 1900,
    today: { day: 43, served: 8, satisfied: 7, revenue: 900_000 },
    history: [
      { day: 41, served: 50, satisfied: 42, revenue: 5_100_000, profit: 2_100_000 },
      { day: 42, served: 48, satisfied: 40, revenue: 4_600_000, profit: 1_800_000 },
    ],
  };
  assert.equal(shouldResetGuildDayTaskBase(highShopBase, normalNext), false);
  const normalDeltas = computeGuildDailyMetricDeltas(normalNext, highShopBase);
  assert.equal(normalDeltas.days, 1);
  assert.equal(normalDeltas.served, 50);

  // Shop reset / New Game (day goes back to 1, totalServed resets to 15)
  const afterReset = {
    day: 1,
    level: 1,
    totalServed: 15,
    today: { day: 1, served: 15, satisfied: 12, revenue: 450_000 },
    history: [],
  };
  assert.equal(shouldResetGuildDayTaskBase(highShopBase, afterReset), true);
  assert.deepEqual(computeGuildDailyMetricDeltas(afterReset, highShopBase), {
    days: 0,
    served: 0,
    satisfied: 0,
    revenue: 0,
    profit: 0,
    goodDays: 0,
  });

  // Same in-game day number after resetting, but totalServed dropped significantly
  const sameDayLowerServed = {
    day: 42,
    level: 5,
    totalServed: 900,
    today: { day: 42, served: 5, satisfied: 5, revenue: 200_000 },
    history: [],
  };
  assert.equal(shouldResetGuildDayTaskBase(highShopBase, sameDayLowerServed), true);
});

test('hasGuildBadWord and guild name/tag validators block profanity while allowing clean Vietnamese names', () => {
  assert.equal(GUILD_DISBAND_MIN, 1000);
  assert.equal(hasGuildBadWord('Hội Trái Cây Sài Gòn'), false);
  assert.equal(hasGuildBadWord('Phố Chợ Lớn 99'), false);
  assert.equal(hasGuildBadWord('Vựa Bưởi Năm Roi'), false);
  assert.equal(hasGuildBadWord('Các Chủ Tiệm Xoài Dẻo'), false);
  assert.equal(hasGuildBadWord('địt mẹ cả hội'), true);
  assert.equal(hasGuildBadWord('Hội VCL quá'), true);
  assert.equal(hasGuildBadWord('FuckYou'), true);

  assert.deepEqual(validateGuildName('Hội Xoài Cát'), { ok: true, clean: 'Hội Xoài Cát', reason: '' });
  assert.equal(validateGuildName('Hội ĐM 123').ok, false);
  assert.equal(validateGuildName('Hội ĐM 123').reason, 'badword');
  assert.equal(validateGuildTag('XOAI').ok, true);
  assert.equal(validateGuildTag('VCL').ok, false);
  assert.equal(validateGuildTag('VCL').reason, 'badword');
});

test('getVnWeekStartMsFromKey and getRankTitleExpiryMsForWeek anchor Top 1-3 title expiry to won week + 14 days', () => {
  // 2026-W50 starts Monday 2026-12-07 00:00:00 ICT = 2026-12-06T17:00:00Z
  const monW50 = Date.parse('2026-12-06T17:00:00Z');
  assert.equal(getVnWeekKey(monW50), '2026-W50');
  assert.equal(getVnWeekStartMsFromKey('2026-W50'), monW50);
  assert.equal(getRankTitleExpiryMsForWeek('2026-W50'), monW50 + 14 * 86400 * 1000);
  // Late claim on Thursday of next week still expires at the exact same Sunday 23:59:59 VN
  const thuW51 = monW50 + 10 * 86400 * 1000;
  assert.equal(getRankTitleExpiryMsForWeek('2026-W50', thuW51), monW50 + 14 * 86400 * 1000);
  assert.equal(getVnWeekStartMsFromKey('invalid'), 0);
});

test('filterUnappliedGuildGrants deduplicates already-applied or zero-value recovery grants', () => {
  const grants = [
    { id: 'chest_2026-W50_1', money: 150000, fruit: 30 },
    { id: 'chest_2026-W50_1', money: 150000, fruit: 30 }, // duplicate in payload
    { id: 'shop_util_2', money: 0, fruit: 50 },
    { id: 'already_done', money: 500000, fruit: 0 },
    { id: 'zero_grant', money: 0, fruit: 0 },
  ];
  const applied = new Set(['already_done']);
  const out = filterUnappliedGuildGrants(grants, applied);
  assert.equal(out.length, 2);
  assert.deepEqual(
    out.map((g) => g.id),
    ['chest_2026-W50_1', 'shop_util_2'],
  );
  assert.deepEqual(filterUnappliedGuildGrants([], applied), []);
});




