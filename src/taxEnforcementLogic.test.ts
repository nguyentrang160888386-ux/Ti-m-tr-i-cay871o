import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcTaxLateFee,
  calcTaxSafeCashFloor,
  computeOverdraftSavingsClawback,
  computeTaxEnforcementPlan,
  getTaxEnforcementStage,
  summarizeOverdueTaxes,
  TAX_REP_FLOOR,
} from './taxEnforcementLogic';

const DEFAULT_CFG = { lateFeePerDay: 0.01, lateFeeMinPerDay: 10_000 };

test('calcTaxLateFee computes 1%/day and enforces 50% hard cap', () => {
  const decl = { id: 'k1', status: 'late', due: 10_000_000, dueDay: 40 };
  assert.equal(calcTaxLateFee(decl, 40, DEFAULT_CFG), 0);
  assert.equal(calcTaxLateFee(decl, 45, DEFAULT_CFG), 500_000);
  assert.equal(calcTaxLateFee(decl, 55, DEFAULT_CFG), 1_500_000);
  // Day 50 late -> hits exact 50% cap (5,000,000)
  assert.equal(calcTaxLateFee(decl, 90, DEFAULT_CFG), 5_000_000);
  // Day 200 late -> STILL capped at 50% (never snowballs infinitely)
  assert.equal(calcTaxLateFee(decl, 240, DEFAULT_CFG), 5_000_000);
});

test('calcTaxLateFee respects min/day floor yet still caps at 50% for small/tiny bills', () => {
  // 500k tax -> 1% is 5k < 10k min/day, so 10k/day, capped at 250k (day 25)
  const smallDecl = { id: 'k2', status: 'late', due: 500_000, dueDay: 40 };
  assert.equal(calcTaxLateFee(smallDecl, 45, DEFAULT_CFG), 50_000);
  assert.equal(calcTaxLateFee(smallDecl, 70, DEFAULT_CFG), 250_000);

  // Tiny 5k tax -> never exceeds 50% (2,500)
  const tinyDecl = { id: 'k3', status: 'late', due: 5_000, dueDay: 40 };
  assert.equal(calcTaxLateFee(tinyDecl, 41, DEFAULT_CFG), 2_500);
});

test('calcTaxLateFee subtracts lateFeePaid cleanly after partial enforcement (no double charge)', () => {
  // Original due 10M; day 55 (15 days late): 1.5M fee paid + 2.5M principal paid -> due = 7.5M
  const partialDecl = {
    id: 'k4',
    status: 'late',
    origDue: 10_000_000,
    due: 7_500_000,
    dueDay: 40,
    lateFeePaid: 1_500_000,
  };
  // Same day (day 55): 0 remaining late fee
  assert.equal(calcTaxLateFee(partialDecl, 55, DEFAULT_CFG), 0);
  // Next day (day 56): only 1 day incremental fee (100k)
  assert.equal(calcTaxLateFee(partialDecl, 56, DEFAULT_CFG), 100_000);
  // Way later (day 150): capped at 5M total - 1.5M already paid = 3.5M remaining
  assert.equal(calcTaxLateFee(partialDecl, 150, DEFAULT_CFG), 3_500_000);
});

test('summarizeOverdueTaxes flags deposit block at day 1+ and upgrade block at day 8+', () => {
  const decl = { id: 'k1', status: 'open', due: 5_000_000, dueDay: 40 };
  assert.deepEqual(summarizeOverdueTaxes([decl], 40), {
    overdueCount: 0,
    maxDaysLate: 0,
    stage: 'none',
    blocksDeposit: false,
    blocksUpgrade: false,
  });
  assert.deepEqual(summarizeOverdueTaxes([decl], 41), {
    overdueCount: 1,
    maxDaysLate: 1,
    stage: 'grace',
    blocksDeposit: true,
    blocksUpgrade: false,
  });
  assert.deepEqual(summarizeOverdueTaxes([decl], 48), {
    overdueCount: 1,
    maxDaysLate: 8,
    stage: 'warn',
    blocksDeposit: true,
    blocksUpgrade: true,
  });
  assert.deepEqual(summarizeOverdueTaxes([decl], 55), {
    overdueCount: 1,
    maxDaysLate: 15,
    stage: 'seize',
    blocksDeposit: true,
    blocksUpgrade: true,
  });
});

test('computeTaxEnforcementPlan: days 1-7 grace takes no money and no rep loss', () => {
  const plan = computeTaxEnforcementPlan({
    declarations: [{ id: 'k1', month: 2, status: 'late', due: 10_000_000, dueDay: 40 }],
    day: 47, // 7 days late
    money: 50_000_000,
    savingsAvailable: 20_000_000,
    dailySpend: 2_000_000,
    reputation: 80,
    cfg: DEFAULT_CFG,
  });
  assert.equal(plan.totalCollected, 0);
  assert.equal(plan.actions.length, 0);
  assert.equal(plan.reputationLoss, 0);
  assert.equal(plan.newReputation, 80);
  assert.equal(plan.worstStageAfter, 'grace');
});

test('computeTaxEnforcementPlan: days 8-14 warning docks -0.5 rep/day without seizing cash', () => {
  const plan = computeTaxEnforcementPlan({
    declarations: [{ id: 'k1', month: 2, status: 'late', due: 10_000_000, dueDay: 40 }],
    day: 50, // 10 days late
    money: 50_000_000,
    savingsAvailable: 20_000_000,
    dailySpend: 2_000_000,
    reputation: 80,
    cfg: DEFAULT_CFG,
  });
  assert.equal(plan.totalCollected, 0);
  assert.equal(plan.reputationLoss, 0.5);
  assert.equal(plan.newReputation, 79.5);
  assert.equal(plan.worstStageAfter, 'warn');
});

test('computeTaxEnforcementPlan: day 15+ collects full tax + fee from excess cash and preserves safe floor', () => {
  const plan = computeTaxEnforcementPlan({
    declarations: [{ id: 'k1', month: 2, status: 'late', due: 10_000_000, dueDay: 40 }],
    day: 55, // 15 days late -> 1.5M fee, total 11.5M
    money: 25_000_000,
    savingsAvailable: 10_000_000,
    dailySpend: 2_000_000,
    reputation: 80,
    cfg: DEFAULT_CFG,
  });
  assert.equal(plan.safeCashFloor, 2_000_000);
  assert.equal(plan.cashToTake, 11_500_000);
  assert.equal(plan.savingsToBreak, 0);
  assert.equal(plan.actions.length, 1);
  assert.equal(plan.actions[0].fullyPaid, true);
  assert.equal(plan.actions[0].payFee, 1_500_000);
  assert.equal(plan.actions[0].payDue, 10_000_000);
  // Cleared in full -> no rep loss today!
  assert.equal(plan.reputationLoss, 0);
  assert.equal(plan.worstStageAfter, 'none');
});

test('computeTaxEnforcementPlan: day 15+ breaks savings books if excess cash is not enough', () => {
  const plan = computeTaxEnforcementPlan({
    declarations: [{ id: 'k1', month: 2, status: 'late', due: 10_000_000, dueDay: 40 }],
    day: 55, // total owed 11.5M
    money: 3_000_000, // excess above 2M safe floor = 1M
    savingsAvailable: 15_000_000,
    dailySpend: 2_000_000,
    reputation: 75,
    cfg: DEFAULT_CFG,
  });
  assert.equal(plan.cashToTake, 1_000_000);
  assert.equal(plan.savingsToBreak, 10_500_000);
  assert.equal(plan.totalCollected, 11_500_000);
  assert.equal(plan.actions[0].fullyPaid, true);
  assert.equal(plan.reputationLoss, 0);
});

test('computeTaxEnforcementPlan: day 15+ partial collection preserves safe floor and tracks remaining debt', () => {
  const plan = computeTaxEnforcementPlan({
    declarations: [{ id: 'k1', month: 2, status: 'late', due: 10_000_000, dueDay: 40 }],
    day: 55, // owed: 10M + 1.5M = 11.5M
    money: 5_000_000, // excess above 2M = 3M
    savingsAvailable: 1_000_000, // total available = 4M
    dailySpend: 2_000_000,
    reputation: 70,
    cfg: DEFAULT_CFG,
  });
  assert.equal(plan.cashToTake, 3_000_000);
  assert.equal(plan.savingsToBreak, 1_000_000);
  assert.equal(plan.totalCollected, 4_000_000);
  assert.equal(plan.actions[0].fullyPaid, false);
  assert.equal(plan.actions[0].payFee, 1_500_000);
  assert.equal(plan.actions[0].payDue, 2_500_000);
  assert.equal(plan.actions[0].remainingAfter, 7_500_000);
  assert.equal(plan.reputationLoss, 1.0);
  assert.equal(plan.newReputation, 69);
});

test('computeTaxEnforcementPlan: anti-soft-lock protects broke player cash and rep floor 20', () => {
  const plan = computeTaxEnforcementPlan({
    declarations: [
      { id: 'k1', month: 2, status: 'late', due: 10_000_000, dueDay: 40 },
      { id: 'k2', month: 3, status: 'late', due: 8_000_000, dueDay: 70 },
    ],
    day: 90,
    money: 600_000, // below 1M min floor
    savingsAvailable: 0,
    dailySpend: 400_000,
    reputation: 20.4,
    cfg: DEFAULT_CFG,
  });
  assert.equal(plan.safeCashFloor, 1_000_000);
  assert.equal(plan.cashToTake, 0);
  assert.equal(plan.savingsToBreak, 0);
  assert.equal(plan.totalCollected, 0);
  // Reputation clamped strictly at floor 20, NOT multiplied by 2 declarations
  assert.equal(plan.newReputation, TAX_REP_FLOOR);
  assert.equal(plan.reputationLoss, 0.4);
});

test('computeTaxEnforcementPlan: processes oldest overdue declaration first across multiple declarations', () => {
  const plan = computeTaxEnforcementPlan({
    declarations: [
      { id: 'k2', month: 3, status: 'late', due: 5_000_000, dueDay: 70 }, // 20 days late -> 1M fee -> 6M total
      { id: 'k1', month: 2, status: 'late', due: 4_000_000, dueDay: 40 }, // 50 days late -> 2M fee (50% cap) -> 6M total
    ],
    day: 90,
    money: 9_000_000, // floor 1M -> 8M excess
    savingsAvailable: 0,
    dailySpend: 800_000,
    reputation: 60,
    cfg: DEFAULT_CFG,
  });
  assert.equal(plan.actions.length, 2);
  // k1 cleared first (6M), then 2M partial on k2 (1M fee + 1M principal)
  assert.equal(plan.actions[0].declarationId, 'k1');
  assert.equal(plan.actions[0].fullyPaid, true);
  assert.equal(plan.actions[0].totalCollected, 6_000_000);
  assert.equal(plan.actions[1].declarationId, 'k2');
  assert.equal(plan.actions[1].fullyPaid, false);
  assert.equal(plan.actions[1].payFee, 1_000_000);
  assert.equal(plan.actions[1].payDue, 1_000_000);
  assert.equal(plan.actions[1].remainingAfter, 4_000_000);
  assert.equal(plan.reputationLoss, 1.0);
});

test('computeOverdraftSavingsClawback triggers only at >= 15 frozen days', () => {
  assert.equal(
    computeOverdraftSavingsClawback({ drawn: 10_000_000, lateSinceDay: 50, day: 64, savingsAvailable: 20_000_000 }),
    0
  );
  assert.equal(
    computeOverdraftSavingsClawback({ drawn: 10_000_000, lateSinceDay: 50, day: 65, savingsAvailable: 20_000_000 }),
    10_000_000
  );
  assert.equal(
    computeOverdraftSavingsClawback({ drawn: 10_000_000, lateSinceDay: 50, day: 65, savingsAvailable: 4_000_000 }),
    4_000_000
  );
  assert.equal(
    computeOverdraftSavingsClawback({ drawn: 10_000_000, lateSinceDay: undefined, day: 80, savingsAvailable: 20_000_000 }),
    0
  );
});

test('calcTaxSafeCashFloor scales for large late-game shops without dipping below 1M', () => {
  assert.equal(calcTaxSafeCashFloor(0), 1_000_000);
  assert.equal(calcTaxSafeCashFloor(500_000), 1_000_000);
  assert.equal(calcTaxSafeCashFloor(8_000_000), 8_000_000);
  assert.equal(getTaxEnforcementStage(0), 'none');
});
