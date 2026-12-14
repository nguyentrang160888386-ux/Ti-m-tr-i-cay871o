import test from 'node:test';
import assert from 'node:assert/strict';
import { buildActiveBuffsReport, fmtCountdownMmSs, fmtPctDelta } from './activeBuffsLogic';
import { computeGuildActiveBuffs } from './guildLogic';

test('returns empty report when a Day 1 Lv1 shop has no buffs and baseline reputation 40', () => {
  const report = buildActiveBuffsReport({
    lang: 'vi',
    day: 1,
    reputation: 40,
    isLunarSpecialDay: false,
    guild: null,
    equipment: null,
    pet: null,
    modifiers: [],
  });

  assert.equal(report.totalCount, 0);
  assert.equal(report.positiveCount, 0);
  assert.equal(report.hasNegative, false);
  assert.equal(report.summaryMetrics.length, 0);
  assert.equal(report.groups.length, 0);
});

test('aggregates Guild perks, Golden Hour, Equipment, Pet, Lunar Day, and Reputation accurately', () => {
  const now = 1_700_000_000_000;
  const guildBuffs = computeGuildActiveBuffs(
    {
      customers: { tier: 2, on: true },
      patience: { tier: 2, on: true }, // +2.5% extra order
      tip: { tier: 1, on: true }, // +1.5% tip
      prep: { tier: 1, on: true },
      reputation: { tier: 2, on: true },
      gold: { tier: 1, on: false },
    },
    { startAt: now - 5 * 60 * 1000, endAt: now + 15 * 60 * 1000, tier: 1 },
    now
  );
  const report = buildActiveBuffsReport({
    lang: 'vi',
    nowMs: now,
    day: 15,
    reputation: 70,
    isLunarSpecialDay: true,
    currentPlace: 'main',
    guild: {
      buffs: guildBuffs,
      activePerks: [
        { id: 'customers', tier: 2 },
        { id: 'patience', tier: 2 },
        { id: 'tip', tier: 1 },
        { id: 'prep', tier: 1 },
        { id: 'reputation', tier: 2 },
      ],
      goldEndAt: now + 15 * 60 * 1000,
      goldTier: 1,
    },
    equipment: {
      customersMult: 1.1,
      patienceMult: 1.2,
      prepSpeedMult: 1.05,
      reputationPerDay: 0.3,
      maxEmployeesBonus: 1,
      qualityAdd: 0.06,
      seats: 4,
      oneMoreChance: 0.15,
      coldStorage: true,
      items: [
        { id: 'quat_may', name: 'Quạt máy', emoji: '🌀', patienceMult: 1.2 },
        { id: 'ban_ghe_go', name: 'Bàn ghế gỗ', emoji: '🪑', seats: 4, oneMoreChance: 0.15 },
      ],
    },
    pet: {
      id: 'meo_muop',
      name: 'Mèo Mướp',
      emoji: '🐈',
      tipChanceBonus: 0.1,
      tipAmountMult: 1.6,
    },
    modifiers: [
      { kind: 'demand', mult: 1.22, untilDay: 15, label: 'Muối tôm Cô Ba (+22% khách)', categories: ['lac'] },
      { kind: 'demand', mult: 1.5, untilDay: 14, label: 'Hết hạn hôm qua' },
    ],
  });

  assert.equal(report.goldHourActive, true);
  assert.equal(report.goldRemainingMs, 15 * 60 * 1000);
  // 6 guild (gold + 5 perks) + 2 equip + 1 pet + 3 day (lunar + Cô Ba + rep) = 12
  assert.equal(report.totalCount, 12);
  assert.equal(report.groups.map((g) => g.id).join(','), 'guild,equipment,pet,day');
  assert.equal(report.groups[0].badgeText, '15:00');
  const tipMetric = report.summaryMetrics.find((m) => m.id === 'sum_tip');
  assert.ok(tipMetric);
  // +4.5% guild tip rate (1.5% perk + 3% golden hour T1) + 10% pet = +14.5% -> rounds to +15%
  assert.match(tipMetric.valueText, /\+15%/);
  // guild tipAmountMult 1.0675 * pet 1.6 = 1.708 -> ×1.71
  assert.match(tipMetric.valueText, /×1\.71/);
  // Reorder metric combines equipment 15% + guild extra-order 2.5% = 17.5% -> +18%
  const reorderMetric = report.summaryMetrics.find((m) => m.id === 'sum_reorder');
  assert.ok(reorderMetric);
  assert.equal(reorderMetric.valueText, '+18%');
  const extraOrderRow = report.groups[0].items.find((it) => it.id === 'guild_patience');
  assert.ok(extraOrderRow);
  assert.match(extraOrderRow.label, /Mời Thêm Món/);
  assert.match(extraOrderRow.valueText, /\+2\.5% gọi thêm món/);
});

test('marks negative weather modifiers as negative without inflating positive buff count', () => {
  const report = buildActiveBuffsReport({
    lang: 'en',
    day: 4,
    reputation: 40,
    modifiers: [{ kind: 'demand', mult: 0.7, untilDay: 4, label: 'Heavy Rain' }],
  });

  assert.equal(report.totalCount, 0);
  assert.equal(report.hasNegative, true);
  assert.equal(report.groups.length, 1);
  assert.equal(report.groups[0].items[0].isNegative, true);
  assert.match(report.groups[0].items[0].valueText, /-30%/);
  const custMetric = report.summaryMetrics.find((m) => m.id === 'sum_cust');
  assert.equal(custMetric?.isNegative, true);
});

test('localizes cleanly across vi, en, and id and formats durations and percentages', () => {
  assert.equal(fmtPctDelta(1.18), '+18%');
  assert.equal(fmtPctDelta(0.7), '-30%');
  assert.equal(fmtCountdownMmSs(125_000, 'vi'), '02:05');
  assert.equal(fmtCountdownMmSs(3_900_000, 'en'), '1h 5m');
  assert.equal(fmtCountdownMmSs(3_900_000, 'id'), '1j 5m');

  const idReport = buildActiveBuffsReport({
    lang: 'id',
    day: 1,
    reputation: 50,
    pet: { id: 'shiba', name: 'Anjing Shiba', tipChanceBonus: 0.15, tipAmountMult: 1.35 },
  });
  assert.equal(idReport.groups[0].title, 'Hewan Toko');
  assert.equal(idReport.groups[1].title, 'Hari Ini & Reputasi');
});

test('renders Guild Level passive buff, Golden Hour Tier 5, and paused-buff warning accurately', () => {
  const now = 1_750_000_000_000;
  const lv10Buffs = computeGuildActiveBuffs(
    { gold: { tier: 5, on: false } },
    { startAt: now - 5_000, endAt: now + 60_000, tier: 5 },
    now,
    { guildLevel: 10, buffsEligible: true },
  );
  const report = buildActiveBuffsReport({
    lang: 'vi',
    nowMs: now,
    day: 5,
    reputation: 40,
    guild: {
      buffs: lv10Buffs,
      activePerks: [],
      goldEndAt: now + 60_000,
      goldTier: 5,
      guildLevel: 10,
    },
  });
  assert.equal(report.totalCount, 2); // Golden Hour Tier 5 + Guild Level 10 passive
  assert.match(report.groups[0].items[0].valueText, /\+18%/);
  assert.match(report.groups[0].items[0].valueText, /\+9%/);
  assert.match(report.groups[0].items[1].label, /Cấp Hội 10/);

  const pausedBuffs = computeGuildActiveBuffs(
    { customers: { tier: 3, on: true } },
    null,
    now,
    { guildLevel: 10, buffsEligible: false, buffBlockReason: 'prev_week_pts' },
  );
  const pausedReport = buildActiveBuffsReport({
    lang: 'vi',
    nowMs: now,
    day: 5,
    reputation: 40,
    guild: {
      buffs: pausedBuffs,
      activePerks: [{ id: 'customers', tier: 3 }],
      goldEndAt: 0,
      guildLevel: 10,
    },
  });
  assert.equal(pausedReport.totalCount, 0);
  assert.equal(pausedReport.hasNegative, true);
  assert.equal(pausedReport.groups[0].items.length, 1);
  assert.equal(pausedReport.groups[0].items[0].isNegative, true);
});

test('formats and summarizes newly active Guild perks (fixed, tax, rev, quality)', () => {
  const now = 1_750_000_000_000;
  const guildBuffs = computeGuildActiveBuffs(
    {
      fixed: { tier: 2, on: true }, // -8% điện nước
      tax: { tier: 3, on: true }, // -12% thuế
      rev: { tier: 5, on: true }, // +4% doanh thu
      quality: { tier: 4, on: true }, // +7% chất lượng
    },
    null,
    now,
    { guildLevel: 4, buffsEligible: true },
  );
  const report = buildActiveBuffsReport({
    lang: 'vi',
    nowMs: now,
    day: 10,
    reputation: 40,
    guild: {
      buffs: guildBuffs,
      activePerks: [
        { id: 'fixed', tier: 2 },
        { id: 'tax', tier: 3 },
        { id: 'rev', tier: 5 },
        { id: 'quality', tier: 4 },
      ],
      goldEndAt: 0,
      guildLevel: 4,
    },
  });

  const guildItems = report.groups[0].items;
  assert.ok(guildItems.some((it) => it.id === 'guild_fixed' && it.valueText.includes('−8%')));
  assert.ok(guildItems.some((it) => it.id === 'guild_tax' && it.valueText.includes('−12%')));
  assert.ok(guildItems.some((it) => it.id === 'guild_rev' && it.valueText.includes('+4%')));
  assert.ok(guildItems.some((it) => it.id === 'guild_quality' && it.valueText.includes('+7%')));
  assert.ok(report.summaryMetrics.some((m) => m.id === 'sum_fixed_cut' && m.valueText === '−8%'));
  assert.ok(report.summaryMetrics.some((m) => m.id === 'sum_tax_cut' && m.valueText === '−12%'));
  assert.ok(report.summaryMetrics.some((m) => m.id === 'sum_rev_bonus' && m.valueText === '+4%'));
  assert.ok(report.summaryMetrics.some((m) => m.id === 'sum_qual' && m.valueText === '+7%'));
});


