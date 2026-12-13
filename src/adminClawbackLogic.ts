export type ClawbackMoneySource = 'cash_only' | 'cash_then_bank' | 'bank_only';

export interface ClawbackRequestInput {
  deductMoney: number;
  deductFruit: number;
  includeBankDeposits?: boolean;
  moneySource?: ClawbackMoneySource;
}

export interface ClawbackPlanResult {
  ok: boolean;
  error?: string;
  moneySource: ClawbackMoneySource;
  beforeCash: number;
  afterCash: number;
  deductedCash: number;
  beforeBankDeposits: number;
  afterBankDeposits: number;
  deductedBankDeposits: number;
  totalDeductedMoney: number;
  beforeFruit: number;
  afterFruit: number;
  deductedFruit: number;
  nextState?: Record<string, any>;
}

export const MAX_CLAWBACK_MONEY = 1e30;
export const MAX_CLAWBACK_FRUIT = 1_000_000_000_000_000;
const DEFAULT_INITIAL_FRUIT = 150;

export function formatClawbackInputDigits(rawValue: unknown, maxCap = MAX_CLAWBACK_MONEY): string {
  const num = Number(rawValue);
  if (!Number.isFinite(num) || num <= 0) return '';
  const clamped = Math.min(maxCap, Math.round(num));
  if (!Number.isFinite(clamped) || clamped <= 0) return '';
  const plain = String(clamped);
  if (/^\d+$/.test(plain)) return plain;
  try {
    return BigInt(clamped).toString();
  } catch {
    return clamped.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 0 }).replace(/[^\d]/g, '');
  }
}

export function resolveClawbackMoneySource(
  moneySource?: unknown,
  includeBankDeposits?: boolean,
): ClawbackMoneySource {
  if (
    moneySource === 'cash_only' ||
    moneySource === 'cash_then_bank' ||
    moneySource === 'bank_only'
  ) {
    return moneySource;
  }
  return includeBankDeposits ? 'cash_then_bank' : 'cash_only';
}

export function estimateClawbackMoneyBreakdown(
  cash: number,
  bankDeposits: number,
  deductMoney: number,
  moneySource: ClawbackMoneySource,
): {
  estCashDeduct: number;
  estBankDeduct: number;
  estTotalMoneyDeduct: number;
} {
  const safeCash = Number.isFinite(cash) ? Math.max(0, Math.round(cash)) : 0;
  const safeBank = Number.isFinite(bankDeposits) ? Math.max(0, Math.round(bankDeposits)) : 0;
  const safeReq = Number.isFinite(deductMoney) ? Math.max(0, Math.round(deductMoney)) : 0;

  if (moneySource === 'bank_only') {
    const estBankDeduct = Math.min(safeBank, safeReq);
    return {
      estCashDeduct: 0,
      estBankDeduct,
      estTotalMoneyDeduct: estBankDeduct,
    };
  }

  const estCashDeduct = Math.min(safeCash, safeReq);
  const estBankDeduct =
    moneySource === 'cash_then_bank'
      ? Math.min(safeBank, Math.max(0, safeReq - estCashDeduct))
      : 0;
  return {
    estCashDeduct,
    estBankDeduct,
    estTotalMoneyDeduct: estCashDeduct + estBankDeduct,
  };
}

export function sanitizeClawbackAmounts(rawMoney: unknown, rawFruit: unknown): {
  deductMoney: number;
  deductFruit: number;
} {
  const mNum = Number(rawMoney);
  const fNum = Number(rawFruit);
  const deductMoney =
    Number.isFinite(mNum) && mNum > 0
      ? Math.min(MAX_CLAWBACK_MONEY, Math.round(mNum))
      : 0;
  const deductFruit =
    Number.isFinite(fNum) && fNum > 0
      ? Math.min(MAX_CLAWBACK_FRUIT, Math.floor(fNum))
      : 0;
  return { deductMoney, deductFruit };
}

export function applyClawbackToSaveState(
  sourceState: Record<string, any>,
  input: ClawbackRequestInput,
  nextRevision: number,
  nowMs: number,
): ClawbackPlanResult {
  const moneySource = resolveClawbackMoneySource(
    input?.moneySource,
    input?.includeBankDeposits,
  );

  if (!sourceState || typeof sourceState !== 'object' || Array.isArray(sourceState)) {
    return {
      ok: false,
      error: 'Dữ liệu bản lưu không hợp lệ.',
      moneySource,
      beforeCash: 0,
      afterCash: 0,
      deductedCash: 0,
      beforeBankDeposits: 0,
      afterBankDeposits: 0,
      deductedBankDeposits: 0,
      totalDeductedMoney: 0,
      beforeFruit: 0,
      afterFruit: 0,
      deductedFruit: 0,
    };
  }

  const { deductMoney, deductFruit } = sanitizeClawbackAmounts(
    input.deductMoney,
    input.deductFruit,
  );
  if (deductMoney <= 0 && deductFruit <= 0) {
    return {
      ok: false,
      error: 'Vui lòng nhập số Tiền hoặc Vé Fruit cần thu hồi lớn hơn 0.',
      moneySource,
      beforeCash: 0,
      afterCash: 0,
      deductedCash: 0,
      beforeBankDeposits: 0,
      afterBankDeposits: 0,
      deductedBankDeposits: 0,
      totalDeductedMoney: 0,
      beforeFruit: 0,
      afterFruit: 0,
      deductedFruit: 0,
    };
  }

  const cloned = JSON.parse(JSON.stringify(sourceState));

  const rawCash = Number(cloned.money);
  const safeCash = Number.isFinite(rawCash) ? Math.round(rawCash) : 0;
  const positiveCash = Math.max(0, safeCash);
  let remainingMoney = deductMoney;
  let deductedCash = 0;
  let afterCash = safeCash;

  if (moneySource !== 'bank_only') {
    deductedCash = Math.min(positiveCash, remainingMoney);
    afterCash = safeCash - deductedCash;
    remainingMoney -= deductedCash;
    if (deductedCash > 0) {
      cloned.money = afterCash;
    }
  }

  const rawDeposits = Array.isArray(cloned.bank?.deposits) ? cloned.bank.deposits : [];
  let beforeBankDeposits = 0;
  for (const dep of rawDeposits) {
    const amt = Number(dep?.amount);
    if (Number.isFinite(amt) && amt > 0) {
      beforeBankDeposits += Math.round(amt);
    }
  }

  const shouldDeductBank =
    moneySource === 'bank_only' || moneySource === 'cash_then_bank';
  let deductedBankDeposits = 0;
  let afterBankDeposits = beforeBankDeposits;
  if (shouldDeductBank && remainingMoney > 0 && rawDeposits.length > 0) {
    const keptDeposits: any[] = [];
    let keptTotal = 0;
    for (const dep of rawDeposits) {
      if (!dep || typeof dep !== 'object') continue;
      const amt = Number(dep.amount);
      if (!Number.isFinite(amt) || amt <= 0) continue;
      const roundedAmt = Math.round(amt);
      if (remainingMoney > 0) {
        const take = Math.min(roundedAmt, remainingMoney);
        const left = roundedAmt - take;
        deductedBankDeposits += take;
        remainingMoney -= take;
        if (left > 0) {
          keptDeposits.push({ ...dep, amount: left });
          keptTotal += left;
        }
      } else {
        keptDeposits.push(dep);
        keptTotal += roundedAmt;
      }
    }
    if (cloned.bank && typeof cloned.bank === 'object') {
      cloned.bank.deposits = keptDeposits;
    }
    afterBankDeposits = keptTotal;
  }
  const totalDeductedMoney = deductedCash + deductedBankDeposits;

  const mh = cloned.meta?.home && typeof cloned.meta.home === 'object' ? cloned.meta.home : null;
  const hasExplicitCoupon = Boolean(mh?.bag && mh.bag.coupon !== undefined);
  const beforeFruit = hasExplicitCoupon
    ? Math.max(0, Math.floor(Number(mh.bag.coupon) || 0))
    : DEFAULT_INITIAL_FRUIT;
  const deductedFruit = Math.min(beforeFruit, deductFruit);
  const afterFruit = beforeFruit - deductedFruit;

  if (totalDeductedMoney <= 0 && deductedFruit <= 0) {
    return {
      ok: false,
      error:
        moneySource === 'bank_only'
          ? 'Tài khoản hiện không còn đủ tiền gửi ngân hàng hoặc Vé Fruit khả dụng để thu hồi.'
          : 'Tài khoản hiện không còn đủ Tiền hoặc Vé Fruit khả dụng để thu hồi.',
      moneySource,
      beforeCash: safeCash,
      afterCash: safeCash,
      deductedCash: 0,
      beforeBankDeposits,
      afterBankDeposits: beforeBankDeposits,
      deductedBankDeposits: 0,
      totalDeductedMoney: 0,
      beforeFruit,
      afterFruit: beforeFruit,
      deductedFruit: 0,
    };
  }

  if (!cloned.meta || typeof cloned.meta !== 'object') {
    cloned.meta = {};
  }
  if (deductedFruit > 0) {
    if (!cloned.meta.home || typeof cloned.meta.home !== 'object') {
      cloned.meta.home = {};
    }
    if (!cloned.meta.home.bag || typeof cloned.meta.home.bag !== 'object') {
      cloned.meta.home.bag = {};
    }
    cloned.meta.home.bag.coupon = afterFruit;
  }

  const safeRev = Math.max(1, Math.floor(Number(nextRevision) || 1));
  const safeNow = Math.max(1, Math.floor(Number(nowMs) || Date.now()));
  cloned.meta.cloudRevision = safeRev;
  cloned.meta.savedAt = safeNow;
  cloned.meta.lastSavedAt = safeNow;

  return {
    ok: true,
    moneySource,
    beforeCash: safeCash,
    afterCash,
    deductedCash,
    beforeBankDeposits,
    afterBankDeposits,
    deductedBankDeposits,
    totalDeductedMoney,
    beforeFruit,
    afterFruit,
    deductedFruit,
    nextState: cloned,
  };
}

export function shouldBlockCommitByAdminSync(
  clientRev: number,
  cloudAdminSyncRevision: number,
): boolean {
  const safeAdminRev = Math.max(0, Math.floor(Number(cloudAdminSyncRevision) || 0));
  if (safeAdminRev <= 0) return false;
  const safeClientRev = Math.max(0, Math.floor(Number(clientRev) || 0));
  return safeClientRev < safeAdminRev;
}

export function encodeMsgHex(str: string, maxChars = 180): string {
  const clean = String(str || '').trim().slice(0, maxChars);
  const bytes = new TextEncoder().encode(clean);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out || '20';
}

export function buildClawbackNoticeKey(
  targetUid: string,
  tsMs: number,
  senderName: string,
  message: string,
): { key: string; sender: string; message: string } {
  const cleanUid = String(targetUid || '').trim();
  const safeTs = Math.max(1, Math.floor(Number(tsMs) || Date.now()));
  const cleanSender = String(senderName || '').trim().slice(0, 40) || 'Ban Quản Trị';
  let cleanMsg = String(message || '').trim().slice(0, 180);
  if (!cleanMsg) {
    cleanMsg = 'Ban Quản Trị đã điều chỉnh lại số dư tài nguyên trên tài khoản của bạn.';
  }
  const hexSender = encodeMsgHex(cleanSender, 40);
  const prefix = `NT_U_${cleanUid}_${safeTs}-0-${hexSender}~`;
  const MAX_RTDB_KEY_BYTES = 720;
  let hexMsg = encodeMsgHex(cleanMsg, 180);
  while (prefix.length + hexMsg.length > MAX_RTDB_KEY_BYTES && cleanMsg.length > 10) {
    cleanMsg = cleanMsg.slice(0, cleanMsg.length - 4).trimEnd() + '…';
    hexMsg = encodeMsgHex(cleanMsg, 180);
  }
  return {
    key: `${prefix}${hexMsg}`,
    sender: cleanSender,
    message: cleanMsg,
  };
}

export function buildDefaultClawbackNoticeText(
  deductedMoney: number,
  deductedFruit: number,
): string {
  const parts: string[] = [];
  if (deductedFruit > 0) {
    parts.push(`${Math.floor(deductedFruit).toLocaleString('vi-VN')} Vé Fruit`);
  }
  if (deductedMoney > 0) {
    parts.push(`${Math.round(deductedMoney).toLocaleString('vi-VN')}đ`);
  }
  const summary = parts.length > 0 ? parts.join(' và ') : 'tài nguyên gửi nhầm';
  return `Ban Quản Trị đã thu hồi ${summary} do sự cố gửi nhầm thư hệ thống. Dữ liệu tiệm đã tự đồng bộ lại. Mong bạn thông cảm!`;
}
