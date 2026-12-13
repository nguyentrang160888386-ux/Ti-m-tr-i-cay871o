import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import {
  applyClawbackToSaveState,
  buildClawbackNoticeKey,
  buildDefaultClawbackNoticeText,
  estimateClawbackMoneyBreakdown,
  formatClawbackInputDigits,
  MAX_CLAWBACK_FRUIT,
  MAX_CLAWBACK_MONEY,
  resolveClawbackMoneySource,
  sanitizeClawbackAmounts,
  shouldBlockCommitByAdminSync,
} from './adminClawbackLogic';

test('deducts Fruit Tickets accurately and bumps cloudRevision', () => {
  const save = {
    money: 5_000_000,
    day: 25,
    level: 5,
    meta: {
      shopName: 'Tiệm Cam',
      cloudRevision: 42,
      home: { bag: { coupon: 1_000_350 } },
    },
  };
  const res = applyClawbackToSaveState(
    save,
    { deductMoney: 0, deductFruit: 1_000_000 },
    43,
    1760000000000,
  );
  assert.equal(res.ok, true);
  assert.equal(res.beforeFruit, 1_000_350);
  assert.equal(res.deductedFruit, 1_000_000);
  assert.equal(res.afterFruit, 350);
  assert.equal(res.totalDeductedMoney, 0);
  assert.equal(res.nextState?.money, 5_000_000);
  assert.equal(res.nextState?.meta.home.bag.coupon, 350);
  assert.equal(res.nextState?.meta.cloudRevision, 43);
  assert.equal(res.nextState?.meta.savedAt, 1760000000000);
  // Original object must not be mutated
  assert.equal(save.meta.home.bag.coupon, 1_000_350);
});

test('clamps cash deduction at 0 and preserves negative cash safely', () => {
  const save1 = { money: 200_000, meta: { home: { bag: { coupon: 100 } } } };
  const r1 = applyClawbackToSaveState(
    save1,
    { deductMoney: 500_000, deductFruit: 0, includeBankDeposits: false },
    10,
    1760000000000,
  );
  assert.equal(r1.ok, true);
  assert.equal(r1.deductedCash, 200_000);
  assert.equal(r1.afterCash, 0);
  assert.equal(r1.nextState?.money, 0);

  const saveNeg = { money: -50_000, meta: { home: { bag: { coupon: 500 } } } };
  const r2 = applyClawbackToSaveState(
    saveNeg,
    { deductMoney: 100_000, deductFruit: 200 },
    11,
    1760000000000,
  );
  assert.equal(r2.ok, true);
  assert.equal(r2.deductedCash, 0);
  assert.equal(r2.afterCash, -50_000);
  assert.equal(r2.deductedFruit, 200);
  assert.equal(r2.afterFruit, 300);
});

test('waterfall deducts from bank deposits only when includeBankDeposits=true', () => {
  const save = {
    money: 1_000_000,
    bank: {
      deposits: [
        { id: 'd1', amount: 2_000_000, termDays: 7 },
        { id: 'd2', amount: 5_000_000, termDays: 14 },
      ],
    },
    meta: { home: { bag: { coupon: 150 } } },
  };
  const rNoBank = applyClawbackToSaveState(
    save,
    { deductMoney: 4_000_000, deductFruit: 0, includeBankDeposits: false },
    5,
    1760000000000,
  );
  assert.equal(rNoBank.ok, true);
  assert.equal(rNoBank.moneySource, 'cash_only');
  assert.equal(rNoBank.deductedCash, 1_000_000);
  assert.equal(rNoBank.deductedBankDeposits, 0);
  assert.equal(rNoBank.nextState?.bank.deposits.length, 2);

  const rWithBank = applyClawbackToSaveState(
    save,
    { deductMoney: 4_000_000, deductFruit: 0, includeBankDeposits: true },
    5,
    1760000000000,
  );
  assert.equal(rWithBank.ok, true);
  assert.equal(rWithBank.moneySource, 'cash_then_bank');
  assert.equal(rWithBank.deductedCash, 1_000_000);
  assert.equal(rWithBank.deductedBankDeposits, 3_000_000);
  assert.equal(rWithBank.afterBankDeposits, 4_000_000);
  assert.equal(rWithBank.nextState?.bank.deposits.length, 1);
  assert.equal(rWithBank.nextState?.bank.deposits[0].amount, 4_000_000);
});

test('bank_only mode deducts strictly from bank deposits without touching cash', () => {
  const save = {
    money: 8_500_000,
    bank: {
      deposits: [
        { id: 'd1', amount: 2_000_000, termDays: 7 },
        { id: 'd2', amount: 5_000_000, termDays: 14 },
      ],
    },
    meta: { home: { bag: { coupon: 400 } } },
  };

  // Deduct 3.5M from bank only -> cash 8.5M stays untouched, d1 removed, d2 reduced to 3.5M
  const r1 = applyClawbackToSaveState(
    save,
    { deductMoney: 3_500_000, deductFruit: 0, moneySource: 'bank_only' },
    9,
    1760000000000,
  );
  assert.equal(r1.ok, true);
  assert.equal(r1.moneySource, 'bank_only');
  assert.equal(r1.beforeCash, 8_500_000);
  assert.equal(r1.afterCash, 8_500_000);
  assert.equal(r1.deductedCash, 0);
  assert.equal(r1.nextState?.money, 8_500_000);
  assert.equal(r1.beforeBankDeposits, 7_000_000);
  assert.equal(r1.deductedBankDeposits, 3_500_000);
  assert.equal(r1.afterBankDeposits, 3_500_000);
  assert.equal(r1.totalDeductedMoney, 3_500_000);
  assert.equal(r1.nextState?.bank.deposits.length, 1);
  assert.equal(r1.nextState?.bank.deposits[0].id, 'd2');
  assert.equal(r1.nextState?.bank.deposits[0].amount, 3_500_000);

  // Over-deducting in bank_only clamps at total bank deposits (7M) and STILL leaves cash untouched
  const r2 = applyClawbackToSaveState(
    save,
    { deductMoney: 50_000_000, deductFruit: 100, moneySource: 'bank_only' },
    10,
    1760000000000,
  );
  assert.equal(r2.ok, true);
  assert.equal(r2.deductedCash, 0);
  assert.equal(r2.afterCash, 8_500_000);
  assert.equal(r2.nextState?.money, 8_500_000);
  assert.equal(r2.deductedBankDeposits, 7_000_000);
  assert.equal(r2.afterBankDeposits, 0);
  assert.deepEqual(r2.nextState?.bank.deposits, []);
  assert.equal(r2.deductedFruit, 100);
  assert.equal(r2.afterFruit, 300);

  // Rejects bank_only when bank deposits are 0 even if cash > 0
  const saveCashOnly = { money: 10_000_000, bank: { deposits: [] }, meta: { home: { bag: { coupon: 50 } } } };
  const r3 = applyClawbackToSaveState(
    saveCashOnly,
    { deductMoney: 1_000_000, deductFruit: 0, moneySource: 'bank_only' },
    11,
    1760000000000,
  );
  assert.equal(r3.ok, false);
  assert.equal(r3.deductedCash, 0);
  assert.equal(r3.deductedBankDeposits, 0);
});

test('resolveClawbackMoneySource validates allow-list and falls back safely', () => {
  assert.equal(resolveClawbackMoneySource('bank_only', false), 'bank_only');
  assert.equal(resolveClawbackMoneySource('cash_only', true), 'cash_only');
  assert.equal(resolveClawbackMoneySource('cash_then_bank', false), 'cash_then_bank');
  assert.equal(resolveClawbackMoneySource('invalid_mode', true), 'cash_then_bank');
  assert.equal(resolveClawbackMoneySource(undefined, false), 'cash_only');
  assert.equal(resolveClawbackMoneySource(undefined, true), 'cash_then_bank');

  assert.deepEqual(estimateClawbackMoneyBreakdown(5_000_000, 3_000_000, 4_000_000, 'bank_only'), {
    estCashDeduct: 0,
    estBankDeduct: 3_000_000,
    estTotalMoneyDeduct: 3_000_000,
  });
  assert.deepEqual(estimateClawbackMoneyBreakdown(1_000_000, 3_000_000, 2_500_000, 'cash_then_bank'), {
    estCashDeduct: 1_000_000,
    estBankDeduct: 1_500_000,
    estTotalMoneyDeduct: 2_500_000,
  });
  assert.deepEqual(estimateClawbackMoneyBreakdown(1_000_000, 3_000_000, 2_500_000, 'cash_only'), {
    estCashDeduct: 1_000_000,
    estBankDeduct: 0,
    estTotalMoneyDeduct: 1_000_000,
  });
});

test('rejects no-op clawback when player already has 0 balance', () => {
  const save = { money: 0, meta: { home: { bag: { coupon: 0 } } } };
  const res = applyClawbackToSaveState(
    save,
    { deductMoney: 500_000, deductFruit: 1_000 },
    2,
    1760000000000,
  );
  assert.equal(res.ok, false);
});

test('adminSyncRevision blocks stale client revisions even if forceOverwrite is set', () => {
  assert.equal(shouldBlockCommitByAdminSync(42, 43), true);
  assert.equal(shouldBlockCommitByAdminSync(0, 43), true);
  assert.equal(shouldBlockCommitByAdminSync(43, 43), false);
  assert.equal(shouldBlockCommitByAdminSync(44, 43), false);
  assert.equal(shouldBlockCommitByAdminSync(10, 0), false);
});

test('buildClawbackNoticeKey matches NT_U format and stays strictly within RTDB 768-byte key limit', () => {
  const longMsg = 'Xin chào Chủ Tiệm! '.repeat(25);
  const built = buildClawbackNoticeKey('uid_abc_1234567890', 1760000000123, 'Ban Quản Trị', longMsg);
  assert.ok(built.key.startsWith('NT_U_uid_abc_1234567890_1760000000123-0-'));
  assert.ok(built.key.length <= 720, `key length ${built.key.length} must be <= 720`);
  const rest = built.key.slice(5);
  assert.match(rest, /^(.+)_(\d+-\d+-.+)$/);

  const defaultText = buildDefaultClawbackNoticeText(0, 1_000_000);
  assert.ok(defaultText.includes('1.000.000 Vé Fruit') || defaultText.includes('1,000,000 Vé Fruit'));
});

test('TTC2 deflate-raw saveCode round-trip preserves exact JSON state', () => {
  const sample = {
    money: 123456,
    day: 12,
    level: 4,
    meta: { shopName: 'Tiệm Trái Cây Miền Tây', cloudRevision: 99, home: { bag: { coupon: 250 } } },
  };
  const jsonBytes = Buffer.from(JSON.stringify(sample), 'utf8');
  const deflated = deflateRawSync(jsonBytes);
  const b64u = deflated.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const code = `TTC2-${b64u}`;
  assert.ok(code.startsWith('TTC2-'));
  const restored = JSON.parse(
    inflateRawSync(Buffer.from(b64u.replace(/-/g, '+').replace(/_/g, '/'), 'base64')).toString('utf8'),
  );
  assert.deepEqual(restored, sample);
});

test('wipes extreme hacked cash balances (> 1e12, e.g. 899.996.998.256.863.500đ) cleanly to 0 in one clawback', () => {
  const hackedCash = 899_996_998_256_863_500;
  const save = {
    money: hackedCash,
    day: 126,
    level: 8,
    meta: { shopName: 'Trái Cây', cloudRevision: 394, home: { bag: { coupon: 440 } } },
  };
  const digits = formatClawbackInputDigits(hackedCash, MAX_CLAWBACK_MONEY);
  assert.equal(digits, '899996998256863500');
  const parsed = sanitizeClawbackAmounts(Number(digits), 0);
  assert.equal(parsed.deductMoney, hackedCash);

  const res = applyClawbackToSaveState(
    save,
    { deductMoney: parsed.deductMoney, deductFruit: 0, moneySource: 'cash_only' },
    395,
    1797136000000,
  );
  assert.equal(res.ok, true);
  assert.equal(res.beforeCash, hackedCash);
  assert.equal(res.deductedCash, hackedCash);
  assert.equal(res.afterCash, 0);
  assert.equal(res.totalDeductedMoney, hackedCash);
  assert.equal(res.nextState?.money, 0);
  assert.equal(res.nextState?.meta.cloudRevision, 395);
});

test('handles >= 1e21 money and > 1e8 Fruit without scientific notation corruption', () => {
  const megaCash = 1e22;
  const megaBank = 5e21;
  const megaFruit = 250_000_000_000;

  const cashDigits = formatClawbackInputDigits(megaCash, MAX_CLAWBACK_MONEY);
  assert.match(cashDigits, /^\d+$/);
  assert.equal(Number(cashDigits), megaCash);

  const fruitDigits = formatClawbackInputDigits(megaFruit, MAX_CLAWBACK_FRUIT);
  assert.equal(fruitDigits, '250000000000');

  const save = {
    money: megaCash,
    bank: { deposits: [{ id: 'd_hack', amount: megaBank, termDays: 7 }] },
    meta: { cloudRevision: 10, home: { bag: { coupon: megaFruit } } },
  };
  const res = applyClawbackToSaveState(
    save,
    { deductMoney: megaCash + megaBank, deductFruit: megaFruit, moneySource: 'cash_then_bank' },
    11,
    1797136000000,
  );
  assert.equal(res.ok, true);
  assert.equal(res.afterCash, 0);
  assert.equal(res.afterBankDeposits, 0);
  assert.deepEqual(res.nextState?.bank.deposits, []);
  assert.equal(res.afterFruit, 0);
  assert.equal(res.nextState?.meta.home.bag.coupon, 0);
});

