export interface TaxByGroupLike {
  hang_hoa?: number;
  an_uong?: number;
  san_xuat?: number;
  dich_vu?: number;
}

export interface TaxDeclarationLike {
  status?: string;
  due?: number;
  tax?: TaxByGroupLike | null;
  rebateCut?: number;
  rawTaxTotal?: number;
  guildTaxCutPct?: number;
  guildTaxCutAmount?: number;
}

export interface Branch2FixedCostCutResult {
  cut: number;
  fixedCostAfter: number;
}

export interface GuildTaxPeriodCutResult {
  rawTaxTotal: number;
  cutPct: number;
  discountedTotal: number;
  cutAmount: number;
}

export interface DeclarationTaxDiscountResult {
  effectiveDue: number;
  rawDue: number;
  rawTaxTotal: number;
  guildTaxCutPct: number;
  guildTaxCutAmount: number;
  guildTaxLiveCut: boolean;
  pendingUnpaid: boolean;
}

export const GUILD_FIXED_COST_CUT_CAP_PCT = 50;
export const GUILD_REVENUE_BONUS_CAP_PCT = 30;
export const GUILD_TAX_CUT_CAP_PCT = 50;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function sumTaxGroups(tax: TaxByGroupLike | null | undefined): number {
  if (!tax) return 0;
  const sum =
    (Number(tax.hang_hoa) || 0) +
    (Number(tax.an_uong) || 0) +
    (Number(tax.san_xuat) || 0) +
    (Number(tax.dich_vu) || 0);
  return Math.max(0, Math.round(Number.isFinite(sum) ? sum : 0));
}

export function calcBranch2FixedCostCut(
  fixedCost: number,
  fixedCostCutPct: number
): Branch2FixedCostCutResult {
  const fc = Math.max(0, Math.round(Number.isFinite(fixedCost) ? fixedCost : 0));
  const pct = clamp(Number(fixedCostCutPct) || 0, 0, GUILD_FIXED_COST_CUT_CAP_PCT);
  if (fc <= 0 || pct <= 0) {
    return { cut: 0, fixedCostAfter: fc };
  }
  const cut = Math.min(fc, Math.round((fc * pct) / 100));
  return {
    cut,
    fixedCostAfter: Math.max(0, fc - cut),
  };
}

export function calcBranch2RevenueBonus(
  revenue: number,
  revenueBonusPct: number
): number {
  const rev = Math.max(0, Number.isFinite(revenue) ? revenue : 0);
  const pct = clamp(Number(revenueBonusPct) || 0, 0, GUILD_REVENUE_BONUS_CAP_PCT);
  if (rev <= 0 || pct <= 0) return 0;
  return Math.round((rev * pct) / 100);
}

/**
 * Branch 2 simulation runs after the main shop has already added Guild's `reputationPerDay`.
 * Subtract the Guild portion from Branch 2's `yg(e).reputationPerDay` so Guild reputation
 * applies strictly once per in-game day across both branches, while keeping Branch 2's own
 * equipment reputation bonuses intact.
 */
export function calcBranch2ReputationPerDay(
  branchTotalRepPerDay: number,
  guildReputationPerDay: number
): number {
  const total = Math.max(0, Number.isFinite(branchTotalRepPerDay) ? branchTotalRepPerDay : 0);
  const guildRep = Math.max(0, Number.isFinite(guildReputationPerDay) ? guildReputationPerDay : 0);
  return Math.max(0, Math.round((total - guildRep) * 1000) / 1000);
}

export function computeGuildTaxPeriodCut(
  rawTotal: number,
  taxCutPct: number
): GuildTaxPeriodCutResult {
  const rawTaxTotal = Math.max(0, Math.round(Number.isFinite(rawTotal) ? rawTotal : 0));
  const cutPct = clamp(Number(taxCutPct) || 0, 0, GUILD_TAX_CUT_CAP_PCT);
  if (rawTaxTotal <= 0 || cutPct <= 0) {
    return {
      rawTaxTotal,
      cutPct,
      discountedTotal: rawTaxTotal,
      cutAmount: 0,
    };
  }
  const discountedTotal = Math.max(0, Math.round(rawTaxTotal * (1 - cutPct / 100)));
  const cutAmount = Math.max(0, rawTaxTotal - discountedTotal);
  return {
    rawTaxTotal,
    cutPct,
    discountedTotal,
    cutAmount,
  };
}

export function resolveDeclarationTaxDiscount(
  decl: TaxDeclarationLike | null | undefined,
  liveTaxCutPct: number
): DeclarationTaxDiscountResult {
  const sumTax = sumTaxGroups(decl?.tax);
  const rawDue = Math.max(0, Math.round(Number.isFinite(decl?.due) ? Number(decl?.due) : 0));
  const lockedPct = clamp(Number(decl?.guildTaxCutPct) || 0, 0, GUILD_TAX_CUT_CAP_PCT);
  const lockedCutAmount = Math.max(
    0,
    Math.round(Number.isFinite(decl?.guildTaxCutAmount) ? Number(decl?.guildTaxCutAmount) : 0)
  );
  const pendingUnpaid = (decl?.status === 'open' || decl?.status === 'late') && rawDue > 0;

  if (lockedPct > 0) {
    const rawTaxTotal = Math.max(
      0,
      Math.round(
        Number.isFinite(decl?.rawTaxTotal)
          ? Number(decl?.rawTaxTotal)
          : sumTax + lockedCutAmount
      )
    );
    const guildTaxCutAmount =
      lockedCutAmount > 0 ? lockedCutAmount : Math.max(0, rawTaxTotal - sumTax);
    return {
      effectiveDue: rawDue,
      rawDue,
      rawTaxTotal,
      guildTaxCutPct: lockedPct,
      guildTaxCutAmount,
      guildTaxLiveCut: false,
      pendingUnpaid,
    };
  }

  const livePct = clamp(Number(liveTaxCutPct) || 0, 0, GUILD_TAX_CUT_CAP_PCT);
  const rawTaxTotal = Math.max(
    0,
    Math.round(Number.isFinite(decl?.rawTaxTotal) ? Number(decl?.rawTaxTotal) : sumTax)
  );

  if (!pendingUnpaid || livePct <= 0 || rawTaxTotal <= 0) {
    return {
      effectiveDue: rawDue,
      rawDue,
      rawTaxTotal,
      guildTaxCutPct: 0,
      guildTaxCutAmount: 0,
      guildTaxLiveCut: false,
      pendingUnpaid,
    };
  }

  const rebateCut = Math.max(
    0,
    Math.round(Number.isFinite(decl?.rebateCut) ? Number(decl?.rebateCut) : 0)
  );
  const discountBase = Math.max(0, rawTaxTotal - rebateCut);
  const desiredCut = Math.max(
    0,
    discountBase - Math.round(discountBase * (1 - livePct / 100))
  );
  const cut = Math.min(rawDue, desiredCut);
  const effectiveDue = Math.max(0, rawDue - cut);

  return {
    effectiveDue,
    rawDue,
    rawTaxTotal,
    guildTaxCutPct: cut > 0 ? livePct : 0,
    guildTaxCutAmount: cut,
    guildTaxLiveCut: cut > 0,
    pendingUnpaid,
  };
}
