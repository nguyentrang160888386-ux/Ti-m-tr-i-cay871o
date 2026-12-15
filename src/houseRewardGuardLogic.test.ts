import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOUSE_DAILY_CAP,
  validateHouseGrantRequest,
  type HouseProgressLookup,
} from './houseRewardGuardLogic';

const MOCK_HP: HouseProgressLookup = {
  dailyValue(id) {
    const map: Record<string, number> = { placed3: 10, set6: 20 };
    return map[id] ?? null;
  },
  achValue(id) {
    const map: Record<string, number> = {
      own10: 20,
      legend50: 450,
      best16000: 500,
      lv100: 600,
      sss3: 800,
      set25: 800,
      daily365: 1000,
      set50: 1500,
    };
    return map[id] ?? null;
  },
  achDone(p, id) {
    if (id === 'sss3') return null; // room-score achievement
    if (id === 'set50') return (p.completedSets || 0) >= 50;
    if (id === 'lv100') return (p.level || 0) >= 100;
    if (id === 'own10') return (p.ownedCount || 0) >= 10;
    return true;
  },
};

const noop = () => {};

test('allows all legitimate achievements > 500 Fruit (565 to 1875) without false tamper', () => {
  const cases: Array<[string, number, any]> = [
    ['legend50', 565, {}],
    ['best16000', 625, {}],
    ['lv100', 750, { level: 100 }],
    ['sss3', 1000, {}],
    ['set25', 1000, {}],
    ['daily365', 1250, {}],
    ['set50', 1875, { completedSets: 50 }],
  ];
  for (const [achId, expectedFruit, pExtra] of cases) {
    const res = validateHouseGrantRequest({
      decor: { p: { ach: {}, ...pExtra } },
      amount: expectedFruit,
      all: true,
      key: `a:${achId}`,
      cb: noop,
      houseProgress: MOCK_HP,
    });
    assert.equal(res.ok, true, `${achId} (+${expectedFruit}) should pass`);
    assert.equal(res.kind, 'achievement');
    assert.equal(res.maxBagGive, expectedFruit);
    assert.equal(res.tamperReason, undefined);
  }
});

test('blocks and flags forged achievement amount or unmet achievement goal via Console', () => {
  // Forged amount on a 25-Fruit achievement
  const forgedAmt = validateHouseGrantRequest({
    decor: { p: { ach: {}, ownedCount: 10 } },
    amount: 1875,
    all: true,
    key: 'a:own10',
    cb: noop,
    houseProgress: MOCK_HP,
  });
  assert.equal(forgedAmt.ok, false);
  assert.ok(forgedAmt.tamperReason?.includes('sai mức'));

  // Claiming set50 before actually completing 50 sets
  const unmet = validateHouseGrantRequest({
    decor: { p: { ach: {}, completedSets: 12 } },
    amount: 1875,
    all: true,
    key: 'a:set50',
    cb: noop,
    houseProgress: MOCK_HP,
  });
  assert.equal(unmet.ok, false);
  assert.ok(unmet.tamperReason?.includes('chưa hoàn thành'));

  // Unknown achievement ID
  const unknown = validateHouseGrantRequest({
    decor: { p: { ach: {} } },
    amount: 500,
    all: true,
    key: 'a:hack_999',
    cb: noop,
    houseProgress: MOCK_HP,
  });
  assert.equal(unknown.ok, false);
  assert.ok(unknown.tamperReason?.includes('không tồn tại'));
});

test('allows accumulated level-up bank > 2000 when ledger matches, blocks forged bank', () => {
  // Legitimate accumulated bank = 2,600 (bt = 3,000, bp = 400)
  const legitBank = validateHouseGrantRequest({
    decor: { p: { bank: 2600, bp: 400, bt: 3000 } },
    amount: 2600,
    all: false,
    key: null,
    cb: noop,
    houseProgress: MOCK_HP,
  });
  assert.equal(legitBank.ok, true);
  assert.equal(legitBank.kind, 'bank');
  assert.equal(legitBank.maxBagGive, HOUSE_DAILY_CAP);

  // Console-forged bank exceeding bt ledger
  const forgedBank = validateHouseGrantRequest({
    decor: { p: { bank: 5000, bp: 0, bt: 400 } },
    amount: 5000,
    all: false,
    key: null,
    cb: noop,
    houseProgress: MOCK_HP,
  });
  assert.equal(forgedBank.ok, false);
  assert.ok(forgedBank.tamperReason?.includes('bất thường'));
});

test('validates daily quests strictly and rejects unknown key prefixes', () => {
  const validDaily = validateHouseGrantRequest({
    decor: { p: { daily: { claimed: {} } } },
    amount: 25,
    all: true,
    key: 'd:2026-12-15:set6',
    cb: noop,
    houseProgress: MOCK_HP,
  });
  assert.equal(validDaily.ok, true);
  assert.equal(validDaily.kind, 'daily');
  assert.equal(validDaily.maxBagGive, 25);

  const forgedDaily = validateHouseGrantRequest({
    decor: { p: { daily: { claimed: {} } } },
    amount: 500,
    all: true,
    key: 'd:2026-12-15:set6',
    cb: noop,
    houseProgress: MOCK_HP,
  });
  assert.equal(forgedDaily.ok, false);
  assert.ok(forgedDaily.tamperReason?.includes('sai mức'));

  const badPrefix = validateHouseGrantRequest({
    decor: { p: {} },
    amount: 100,
    all: true,
    key: 'cheat:free',
    cb: noop,
    houseProgress: MOCK_HP,
  });
  assert.equal(badPrefix.ok, false);
  assert.ok(badPrefix.tamperReason?.includes('không hợp lệ'));
});

test('does not false-flag already-claimed achievement on rapid double-click', () => {
  const dupAch = validateHouseGrantRequest({
    decor: { p: { ach: { set50: 1 }, completedSets: 0 } },
    amount: 1875,
    all: true,
    key: 'a:set50',
    cb: noop,
    houseProgress: MOCK_HP,
  });
  assert.equal(dupAch.ok, true);
  assert.equal(dupAch.alreadyClaimed, true);
  assert.equal(dupAch.tamperReason, undefined);
});
