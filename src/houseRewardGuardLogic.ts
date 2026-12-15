export const HOUSE_DAILY_CAP = 500;
export const HOUSE_DAILY_QUEST_MAX = 100;
export const HOUSE_ACHIEVEMENT_MAX = 2000;
export const HOUSE_BANK_REQUEST_MAX = 10_000;
export const HOUSE_ACH_DAILY_AUDIT_CAP = 8_000;

export interface HouseProgressLookup {
  dailyValue?: (questId: string) => number | null | undefined;
  achValue?: (achId: string) => number | null | undefined;
  achDone?: (p: any, achId: string) => boolean | null | undefined;
}

export interface HouseGrantValidationResult {
  ok: boolean;
  kind: 'bank' | 'daily' | 'achievement' | 'invalid';
  /** Maximum Fruit allowed inside Bag.give('coupon', n, 'house-reward') for this call */
  maxBagGive: number;
  /** True when the achievement/quest is already marked claimed (allow silent dup return, do not flag tamper) */
  alreadyClaimed?: boolean;
  /** Non-empty only when the call looks like console tampering and should trigger LOCAL_SAVE_TAMPER */
  tamperReason?: string;
  /** User-facing rejection message */
  why?: string;
}

function roundRewardStep(rawValue: number, mult: number): number {
  return Math.round((rawValue * mult) / 5) * 5;
}

/**
 * Pure validator for `window.NetcoHome.grant(decor, amount, all, key, cb)`.
 * Replaces the legacy hardcoded `n > 500` cap (which falsely flagged all 11 legitimate
 * achievements worth 565..1,875 Fruit and accumulated bank withdrawals > 2,000 Fruit)
 * with exact per-key validation against HouseProgress definitions.
 */
export function validateHouseGrantRequest(input: {
  decor: any;
  amount: unknown;
  all: unknown;
  key: unknown;
  cb: unknown;
  houseProgress?: HouseProgressLookup | null;
  checkLiveDone?: boolean;
}): HouseGrantValidationResult {
  const n = Math.max(0, Math.floor(Number(input.amount) || 0));
  const keyStr = typeof input.key === 'string' ? input.key.trim() : '';
  const isBankWithdraw = !keyStr || keyStr.startsWith('b:');

  if (n <= 0) {
    return { ok: true, kind: isBankWithdraw ? 'bank' : 'daily', maxBagGive: 0 };
  }

  const decor = input.decor;
  if (
    !decor ||
    typeof decor !== 'object' ||
    !decor.p ||
    typeof decor.p !== 'object' ||
    typeof input.cb !== 'function'
  ) {
    return {
      ok: false,
      kind: 'invalid',
      maxBagGive: 0,
      tamperReason: 'Nhận thưởng Nhà sai dữ liệu qua Console',
      why: 'Dữ liệu thưởng nhà không hợp lệ',
    };
  }

  // 1. Level-up decor bank withdrawal (`null` or `b:...`)
  if (isBankWithdraw) {
    const bankAvail = Math.max(0, Math.floor(Number(decor.p.bank) || 0));
    const bankPaid = Math.max(0, Math.floor(Number(decor.p.bp) || 0));
    const bankTotal = Math.max(0, Math.floor(Number(decor.p.bt) || 0));
    const exceedsLedger = bankTotal > 0 ? bankAvail + bankPaid > bankTotal + 50 : bankAvail > 5000;
    if (n > bankAvail || n > HOUSE_BANK_REQUEST_MAX || exceedsLedger) {
      return {
        ok: false,
        kind: 'bank',
        maxBagGive: 0,
        tamperReason: `Rút quỹ thưởng Nhà bất thường (+${n} Fruit)`,
        why: 'Số Fruit rút không hợp lệ',
      };
    }
    // NetcoHome.grant still clamps the actual payout to <= HOUSE_DAILY_CAP (500/day)
    return {
      ok: true,
      kind: 'bank',
      maxBagGive: HOUSE_DAILY_CAP,
    };
  }

  // 2. Daily quest (`d:<YYYY-MM-DD>:<questId>`)
  if (keyStr.startsWith('d:')) {
    const parts = keyStr.split(':');
    const questId = parts.length >= 3 ? parts[parts.length - 1].trim() : '';
    if (!questId) {
      return {
        ok: false,
        kind: 'daily',
        maxBagGive: 0,
        tamperReason: `Nhận thưởng nhiệm vụ ngày Nhà sai mã (${keyStr}, +${n} Fruit)`,
        why: 'Mã nhiệm vụ không hợp lệ',
      };
    }
    const alreadyClaimed = !!(decor.p.daily?.claimed && decor.p.daily.claimed[questId]);
    const hp = input.houseProgress;
    if (hp && typeof hp.dailyValue === 'function') {
      const raw = hp.dailyValue(questId);
      if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
        return {
          ok: false,
          kind: 'daily',
          maxBagGive: 0,
          tamperReason: `Nhận thưởng nhiệm vụ ngày Nhà không tồn tại (${questId}, +${n} Fruit)`,
          why: 'Nhiệm vụ không tồn tại',
        };
      }
      const expected = roundRewardStep(raw, 1.3);
      if (n !== expected && n !== raw) {
        return {
          ok: false,
          kind: 'daily',
          maxBagGive: 0,
          tamperReason: `Nhận thưởng nhiệm vụ ngày Nhà sai mức (+${n}/${expected} Fruit · ${questId})`,
          why: 'Số Fruit thưởng không hợp lệ',
        };
      }
      return {
        ok: true,
        kind: 'daily',
        maxBagGive: Math.min(HOUSE_DAILY_CAP, expected),
        alreadyClaimed,
      };
    }
    if (n > HOUSE_DAILY_QUEST_MAX) {
      return {
        ok: false,
        kind: 'daily',
        maxBagGive: 0,
        tamperReason: `Nhận thưởng nhiệm vụ ngày Nhà vượt trần (+${n} Fruit)`,
        why: 'Số Fruit thưởng không hợp lệ',
      };
    }
    return {
      ok: true,
      kind: 'daily',
      maxBagGive: Math.min(HOUSE_DAILY_CAP, n),
      alreadyClaimed,
    };
  }

  // 3. One-time achievement (`a:<achId>`) — legitimate rewards range up to 1,875 Fruit (set50)
  if (keyStr.startsWith('a:')) {
    const achId = keyStr.slice(2).trim();
    if (!achId) {
      return {
        ok: false,
        kind: 'achievement',
        maxBagGive: 0,
        tamperReason: `Nhận thưởng thành tựu Nhà sai mã (${keyStr}, +${n} Fruit)`,
        why: 'Mã thành tựu không hợp lệ',
      };
    }
    const alreadyClaimed = !!(decor.p.ach && decor.p.ach[achId]);
    const hp = input.houseProgress;
    if (hp && typeof hp.achValue === 'function') {
      const raw = hp.achValue(achId);
      if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
        return {
          ok: false,
          kind: 'achievement',
          maxBagGive: 0,
          tamperReason: `Nhận thưởng thành tựu Nhà không tồn tại (${achId}, +${n} Fruit)`,
          why: 'Thành tựu không tồn tại',
        };
      }
      const expected = roundRewardStep(raw, 1.25);
      if (n !== expected && n !== raw) {
        return {
          ok: false,
          kind: 'achievement',
          maxBagGive: 0,
          tamperReason: `Nhận thưởng thành tựu Nhà sai mức (+${n}/${expected} Fruit · ${achId})`,
          why: 'Số Fruit thưởng không hợp lệ',
        };
      }
      if (
        !alreadyClaimed &&
        input.checkLiveDone !== false &&
        typeof hp.achDone === 'function' &&
        hp.achDone(decor.p, achId) === false
      ) {
        return {
          ok: false,
          kind: 'achievement',
          maxBagGive: 0,
          tamperReason: `Nhận thưởng thành tựu Nhà chưa hoàn thành (${achId}, +${n} Fruit)`,
          why: 'Thành tựu chưa hoàn thành',
        };
      }
      return {
        ok: true,
        kind: 'achievement',
        maxBagGive: Math.min(HOUSE_ACHIEVEMENT_MAX, expected),
        alreadyClaimed,
      };
    }
    if (n > HOUSE_ACHIEVEMENT_MAX) {
      return {
        ok: false,
        kind: 'achievement',
        maxBagGive: 0,
        tamperReason: `Nhận thưởng thành tựu Nhà vượt trần (+${n} Fruit)`,
        why: 'Số Fruit thưởng không hợp lệ',
      };
    }
    return {
      ok: true,
      kind: 'achievement',
      maxBagGive: Math.min(HOUSE_ACHIEVEMENT_MAX, n),
      alreadyClaimed,
    };
  }

  // 4. Reject any unknown reward key format
  return {
    ok: false,
    kind: 'invalid',
    maxBagGive: 0,
    tamperReason: `Nhận thưởng Nhà với mã không hợp lệ (${keyStr.slice(0, 40)}, +${n} Fruit)`,
    why: 'Mã thưởng nhà không hợp lệ',
  };
}
