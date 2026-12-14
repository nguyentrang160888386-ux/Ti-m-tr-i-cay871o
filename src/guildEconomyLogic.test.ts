import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calcBranch2FixedCostCut,
  calcBranch2RevenueBonus,
  calcBranch2ReputationPerDay,
  computeGuildTaxPeriodCut,
  resolveDeclarationTaxDiscount,
  sumTaxGroups,
} from './guildEconomyLogic.ts';

test('Branch 2 fixed cost cut works on open and closed days with 50% cap', () => {
  assert.deepEqual(calcBranch2FixedCostCut(200_000, 12), {
    cut: 24_000,
    fixedCostAfter: 176_000,
  });
  // Capped at 50% even if higher pct passed
  assert.deepEqual(calcBranch2FixedCostCut(300_000, 80), {
    cut: 150_000,
    fixedCostAfter: 150_000,
  });
  // Zero cost or zero pct
  assert.deepEqual(calcBranch2FixedCostCut(0, 20), { cut: 0, fixedCostAfter: 0 });
  assert.deepEqual(calcBranch2FixedCostCut(150_000, 0), { cut: 0, fixedCostAfter: 150_000 });
});

test('Branch 2 revenue bonus adds bonus revenue up to 30% cap when open and revenue > 0', () => {
  assert.equal(calcBranch2RevenueBonus(1_000_000, 4), 40_000);
  assert.equal(calcBranch2RevenueBonus(1_000_000, 45), 300_000);
  assert.equal(calcBranch2RevenueBonus(0, 9), 0);
  assert.equal(calcBranch2RevenueBonus(500_000, 0), 0);
});

test('Branch 2 reputation per day prevents double counting Guild reputation while preserving equipment rep', () => {
  // Equipment gives +0.5/day, Guild gives +1.2/day -> total yg(e)=1.7 -> Branch 2 adds 0.5 only
  assert.equal(calcBranch2ReputationPerDay(1.7, 1.2), 0.5);
  // No equipment rep, only Guild +0.3/day -> Branch 2 adds 0
  assert.equal(calcBranch2ReputationPerDay(0.3, 0.3), 0);
  // Clamp to >= 0 if total < guildRep
  assert.equal(calcBranch2ReputationPerDay(0.2, 0.5), 0);
});

test('computeGuildTaxPeriodCut calculates gross, cut, and discounted total consistently', () => {
  assert.deepEqual(computeGuildTaxPeriodCut(1_000_000, 12), {
    rawTaxTotal: 1_000_000,
    cutPct: 12,
    discountedTotal: 880_000,
    cutAmount: 120_000,
  });
  assert.deepEqual(computeGuildTaxPeriodCut(1_000_000, 75), {
    rawTaxTotal: 1_000_000,
    cutPct: 50,
    discountedTotal: 500_000,
    cutAmount: 500_000,
  });
  assert.deepEqual(computeGuildTaxPeriodCut(0, 20), {
    rawTaxTotal: 0,
    cutPct: 20,
    discountedTotal: 0,
    cutAmount: 0,
  });
});

test('resolveDeclarationTaxDiscount discounts legacy unpaid open/late declarations dynamically', () => {
  const openDecl = {
    status: 'open',
    due: 800_000,
    tax: { hang_hoa: 300_000, an_uong: 700_000 },
  };
  const res = resolveDeclarationTaxDiscount(openDecl, 20);
  assert.deepEqual(res, {
    effectiveDue: 600_000,
    rawDue: 800_000,
    rawTaxTotal: 1_000_000,
    guildTaxCutPct: 20,
    guildTaxCutAmount: 200_000,
    guildTaxLiveCut: true,
    pendingUnpaid: true,
  });

  // Late declaration also gets live discount
  const lateDecl = { ...openDecl, status: 'late' };
  const lateRes = resolveDeclarationTaxDiscount(lateDecl, 16);
  assert.equal(lateRes.effectiveDue, 640_000);
  assert.equal(lateRes.guildTaxCutAmount, 160_000);
  assert.equal(lateRes.guildTaxLiveCut, true);
});

test('resolveDeclarationTaxDiscount never double-discounts a declaration closed with Kế Toán Hội', () => {
  const lockedDecl = {
    status: 'open',
    due: 700_000,
    tax: { hang_hoa: 240_000, an_uong: 560_000 }, // 800k after 20% cut
    rawTaxTotal: 1_000_000,
    guildTaxCutPct: 20,
    guildTaxCutAmount: 200_000,
  };
  const res = resolveDeclarationTaxDiscount(lockedDecl, 36);
  assert.deepEqual(res, {
    effectiveDue: 700_000,
    rawDue: 700_000,
    rawTaxTotal: 1_000_000,
    guildTaxCutPct: 20,
    guildTaxCutAmount: 200_000,
    guildTaxLiveCut: false,
    pendingUnpaid: true,
  });
});

test('resolveDeclarationTaxDiscount respects withheld/rebate and keeps pendingUnpaid=true if due drops to 0', () => {
  const heavyWithheldDecl = {
    status: 'open',
    due: 50_000, // after 950k withheld
    tax: { hang_hoa: 400_000, an_uong: 600_000 },
  };
  const res = resolveDeclarationTaxDiscount(heavyWithheldDecl, 20);
  assert.equal(res.effectiveDue, 0);
  assert.equal(res.guildTaxCutAmount, 50_000);
  assert.equal(res.guildTaxLiveCut, true);
  assert.equal(res.pendingUnpaid, true);

  // Rebate cut reduces discount base first
  const rebateDecl = {
    status: 'open',
    due: 600_000,
    rebateCut: 400_000,
    tax: { hang_hoa: 400_000, an_uong: 600_000 },
  };
  const rebateRes = resolveDeclarationTaxDiscount(rebateDecl, 20);
  // Base = 1,000,000 - 400,000 = 600,000 -> 20% cut = 120,000 -> effectiveDue = 480,000
  assert.equal(rebateRes.guildTaxCutAmount, 120_000);
  assert.equal(rebateRes.effectiveDue, 480_000);
});

test('resolveDeclarationTaxDiscount does not modify paid or nothing declarations', () => {
  assert.equal(
    resolveDeclarationTaxDiscount(
      { status: 'paid', due: 500_000, tax: { hang_hoa: 500_000 } },
      40
    ).effectiveDue,
    500_000
  );
  assert.equal(
    resolveDeclarationTaxDiscount(
      { status: 'nothing', due: 0, tax: { hang_hoa: 0 } },
      40
    ).guildTaxCutAmount,
    0
  );
  assert.equal(sumTaxGroups({ hang_hoa: 100.4, an_uong: 200.4 }), 301);
});
