export const TAX_LATE_FEE_MAX_RATIO = 0.5;
export const TAX_WARN_STAGE_DAYS = 8;
export const TAX_SEIZE_STAGE_DAYS = 15;
export const TAX_REP_LOSS_WARN = 0.5;
export const TAX_REP_LOSS_SEIZE = 1.0;
export const TAX_REP_FLOOR = 20;
export const TAX_SAFE_CASH_MIN = 1_000_000;
export const TAX_SAFE_CASH_SPEND_MULT = 1.0;
export const BANK_OVERDRAFT_SAVINGS_CLAWBACK_DAYS = 15;

export type TaxEnforcementStage = 'none' | 'grace' | 'warn' | 'seize';

export interface TaxDeclLike {
  id: string;
  month?: number;
  year?: number;
  due: number;
  origDue?: number;
  dueDay: number;
  status: string;
  lateFeePaid?: number;
  enforcedPaid?: number;
}

export interface TaxLateFeeConfig {
  lateFeePerDay: number;
  lateFeeMinPerDay: number;
  maxRatio?: number;
}

/**
 * Pure, capped tax late fee calculation.
 * - Rate: `lateFeePerDay` (default 1%/day), minimum `lateFeeMinPerDay` (default 10,000đ/day).
 * - Hard upper cap: `maxRatio` (default 50%) of the declaration's original principal (`origDue ?? due`)
 *   so late fees are strict yet can NEVER snowball infinitely or soft-lock a player.
 * - Subtracts any `lateFeePaid` already collected via partial forced enforcement so there is
 *   never any double-charging.
 */
export function calcTaxLateFee(
  decl: Pick<TaxDeclLike, 'status' | 'due' | 'origDue' | 'dueDay' | 'lateFeePaid'> | null | undefined,
  day: number,
  cfg: TaxLateFeeConfig,
  overrideDue?: number
): number {
  if (!decl) return 0;
  if (decl.status !== 'open' && decl.status !== 'late') return 0;
  const remainingDue = Math.max(0, Math.round(Number(overrideDue !== undefined ? overrideDue : decl.due) || 0));
  if (!(remainingDue > 0)) return 0;

  const daysLate = Math.max(0, Math.floor(Number(day) || 0) - Math.floor(Number(decl.dueDay) || 0));
  if (daysLate <= 0) return 0;

  const origDue = Math.max(remainingDue, Math.round(Number(decl.origDue) || 0));
  const rate = Math.max(0, Number(cfg.lateFeePerDay) || 0);
  const minPerDay = Math.max(0, Math.round(Number(cfg.lateFeeMinPerDay) || 0));
  const maxRatio = cfg.maxRatio !== undefined ? Math.max(0, Number(cfg.maxRatio)) : TAX_LATE_FEE_MAX_RATIO;

  const perDay = Math.max(minPerDay, Math.round(origDue * rate));
  const rawTotal = daysLate * perDay;
  const maxTotal = Math.max(0, Math.round(origDue * maxRatio));
  const cappedTotal = Math.min(rawTotal, maxTotal);
  const alreadyPaid = Math.max(0, Math.round(Number(decl.lateFeePaid) || 0));
  return Math.max(0, cappedTotal - alreadyPaid);
}

/**
 * Safe working-capital floor preserved in the cash register during tax enforcement.
 * Guarantees the shop ALWAYS retains at least 1,000,000đ or 1 full day of operating spend
 * so morning stock purchases can never soft-lock.
 */
export function calcTaxSafeCashFloor(dailySpend: number): number {
  const spend = Math.max(0, Math.round(Number(dailySpend) || 0));
  return Math.max(TAX_SAFE_CASH_MIN, Math.round(spend * TAX_SAFE_CASH_SPEND_MULT));
}

export function getTaxEnforcementStage(daysLate: number): TaxEnforcementStage {
  const d = Math.floor(Number(daysLate) || 0);
  if (d <= 0) return 'none';
  if (d >= TAX_SEIZE_STAGE_DAYS) return 'seize';
  if (d >= TAX_WARN_STAGE_DAYS) return 'warn';
  return 'grace';
}

export interface OverdueTaxSummary {
  overdueCount: number;
  maxDaysLate: number;
  stage: TaxEnforcementStage;
  blocksDeposit: boolean;
  blocksUpgrade: boolean;
}

export function summarizeOverdueTaxes(
  declarations: ReadonlyArray<TaxDeclLike> | null | undefined,
  day: number
): OverdueTaxSummary {
  if (!Array.isArray(declarations) || declarations.length === 0) {
    return { overdueCount: 0, maxDaysLate: 0, stage: 'none', blocksDeposit: false, blocksUpgrade: false };
  }
  const curDay = Math.floor(Number(day) || 0);
  let overdueCount = 0;
  let maxDaysLate = 0;
  for (const d of declarations) {
    if (!d || (d.status !== 'open' && d.status !== 'late')) continue;
    const due = Math.max(0, Math.round(Number(d.due) || 0));
    if (due <= 0) continue;
    const lateDays = curDay - Math.floor(Number(d.dueDay) || 0);
    if (lateDays > 0) {
      overdueCount += 1;
      if (lateDays > maxDaysLate) maxDaysLate = lateDays;
    }
  }
  const stage = getTaxEnforcementStage(maxDaysLate);
  return {
    overdueCount,
    maxDaysLate,
    stage,
    blocksDeposit: overdueCount > 0,
    blocksUpgrade: maxDaysLate >= TAX_WARN_STAGE_DAYS,
  };
}

export interface TaxSeizureAction {
  declarationId: string;
  month: number;
  daysLate: number;
  payDue: number;
  payFee: number;
  totalCollected: number;
  fullyPaid: boolean;
  remainingAfter: number;
  origDue: number;
  newLateFeePaid: number;
}

export interface TaxEnforcementPlan {
  safeCashFloor: number;
  cashToTake: number;
  savingsToBreak: number;
  totalCollected: number;
  actions: TaxSeizureAction[];
  reputationLoss: number;
  newReputation: number;
  worstStageAfter: TaxEnforcementStage;
  maxDaysLateAfter: number;
}

export function computeTaxEnforcementPlan(input: {
  declarations: ReadonlyArray<TaxDeclLike>;
  day: number;
  money: number;
  savingsAvailable: number;
  dailySpend: number;
  reputation: number;
  cfg: TaxLateFeeConfig;
}): TaxEnforcementPlan {
  const curDay = Math.floor(Number(input.day) || 0);
  const safeCashFloor = calcTaxSafeCashFloor(input.dailySpend);
  const money = Math.max(0, Math.round(Number(input.money) || 0));
  const savingsAvail = Math.max(0, Math.round(Number(input.savingsAvailable) || 0));
  let cashExcessLeft = Math.max(0, money - safeCashFloor);
  let savingsLeft = savingsAvail;

  // Sort oldest overdue declarations first
  const overdue = input.declarations
    .filter((d) => d && (d.status === 'open' || d.status === 'late') && Math.round(Number(d.due) || 0) > 0 && curDay > Math.floor(Number(d.dueDay) || 0))
    .sort((a, b) => (a.dueDay - b.dueDay) || String(a.id).localeCompare(String(b.id)));

  const actions: TaxSeizureAction[] = [];
  let totalCashToTake = 0;
  let totalSavingsToBreak = 0;
  let maxDaysLateAfter = 0;

  for (const d of overdue) {
    const daysLate = curDay - Math.floor(Number(d.dueDay) || 0);
    const due = Math.max(0, Math.round(Number(d.due) || 0));
    const origDue = Math.max(due, Math.round(Number(d.origDue) || 0));
    const prevFeePaid = Math.max(0, Math.round(Number(d.lateFeePaid) || 0));

    if (daysLate < TAX_SEIZE_STAGE_DAYS) {
      if (daysLate > maxDaysLateAfter) maxDaysLateAfter = daysLate;
      continue;
    }

    const lateFeeNow = calcTaxLateFee(d, curDay, input.cfg, due);
    const totalOwed = due + lateFeeNow;
    const poolLeft = cashExcessLeft + savingsLeft;
    const collect = Math.min(totalOwed, poolLeft);

    if (collect > 0) {
      const fromCash = Math.min(collect, cashExcessLeft);
      const fromSavings = collect - fromCash;
      cashExcessLeft -= fromCash;
      savingsLeft -= fromSavings;
      totalCashToTake += fromCash;
      totalSavingsToBreak += fromSavings;

      const payFee = Math.min(collect, lateFeeNow);
      const payDue = collect - payFee;
      const remainingPrincipal = Math.max(0, due - payDue);
      const remainingFee = Math.max(0, lateFeeNow - payFee);
      const remainingAfter = remainingPrincipal + remainingFee;
      const fullyPaid = remainingPrincipal === 0 && remainingFee === 0;

      actions.push({
        declarationId: d.id,
        month: Math.max(1, Math.round(Number(d.month) || 1)),
        daysLate,
        payDue,
        payFee,
        totalCollected: collect,
        fullyPaid,
        remainingAfter,
        origDue,
        newLateFeePaid: prevFeePaid + payFee,
      });

      if (!fullyPaid && daysLate > maxDaysLateAfter) {
        maxDaysLateAfter = daysLate;
      }
    } else {
      if (daysLate > maxDaysLateAfter) maxDaysLateAfter = daysLate;
    }
  }

  const worstStageAfter = getTaxEnforcementStage(maxDaysLateAfter);
  const rawRepLoss =
    worstStageAfter === 'seize'
      ? TAX_REP_LOSS_SEIZE
      : worstStageAfter === 'warn'
        ? TAX_REP_LOSS_WARN
        : 0;

  const curRep = Math.max(0, Math.min(100, Number(input.reputation) || 0));
  const clampedNewRep =
    rawRepLoss > 0 && curRep > TAX_REP_FLOOR
      ? Math.max(TAX_REP_FLOOR, Math.round((curRep - rawRepLoss) * 10) / 10)
      : curRep;
  const actualRepLoss = Math.max(0, Math.round((curRep - clampedNewRep) * 10) / 10);

  return {
    safeCashFloor,
    cashToTake: totalCashToTake,
    savingsToBreak: totalSavingsToBreak,
    totalCollected: totalCashToTake + totalSavingsToBreak,
    actions,
    reputationLoss: actualRepLoss,
    newReputation: clampedNewRep,
    worstStageAfter,
    maxDaysLateAfter,
  };
}

/**
 * Bank frozen-overdraft savings clawback:
 * Prevents hiding cash inside old savings deposits while letting a frozen overdraft sit unpaid.
 * Triggers once overdraft has been frozen (`late`) for >= 15 days.
 */
export function computeOverdraftSavingsClawback(input: {
  drawn: number;
  lateSinceDay?: number;
  day: number;
  savingsAvailable: number;
}): number {
  const drawn = Math.max(0, Math.round(Number(input.drawn) || 0));
  const savings = Math.max(0, Math.round(Number(input.savingsAvailable) || 0));
  if (drawn <= 0 || savings <= 0) return 0;
  if (input.lateSinceDay === undefined || !Number.isFinite(input.lateSinceDay)) return 0;
  const frozenDays = Math.floor(Number(input.day) || 0) - Math.floor(input.lateSinceDay);
  if (frozenDays < BANK_OVERDRAFT_SAVINGS_CLAWBACK_DAYS) return 0;
  return Math.min(drawn, savings);
}
