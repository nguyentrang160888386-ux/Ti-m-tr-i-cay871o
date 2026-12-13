import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GAMEPLAY_TUTORIAL_COOLDOWN_MS,
  GAMEPLAY_TUTORIALS,
  computeBaselineDoneTutorials,
  getGameplayTutorialById,
  pickNextGameplayTutorial,
  shouldYieldGuildTutorialToGameplay,
} from './gameplayTutorialLogic';

describe('GAMEPLAY_TUTORIALS catalog integrity', () => {
  it('defines complete vi/en/id copy and non-empty selectors for every tutorial and step', () => {
    assert.ok(GAMEPLAY_TUTORIALS.length >= 10);
    const seenIds = new Set<string>();

    for (const tut of GAMEPLAY_TUTORIALS) {
      assert.equal(seenIds.has(tut.id), false, `Duplicate tutorial id: ${tut.id}`);
      seenIds.add(tut.id);

      assert.ok(tut.title.vi.trim().length > 0, `Missing vi title on ${tut.id}`);
      assert.ok(tut.title.en.trim().length > 0, `Missing en title on ${tut.id}`);
      assert.ok(tut.title.id.trim().length > 0, `Missing id title on ${tut.id}`);
      assert.ok(tut.steps.length > 0, `No steps on ${tut.id}`);

      const seenStepIds = new Set<string>();
      for (const step of tut.steps) {
        assert.equal(seenStepIds.has(step.id), false, `Duplicate step id ${step.id} in ${tut.id}`);
        seenStepIds.add(step.id);
        assert.ok(step.selector.trim().length > 0, `Missing selector on ${tut.id}.${step.id}`);
        assert.ok(step.text.vi.trim().length > 0, `Missing vi copy on ${tut.id}.${step.id}`);
        assert.ok(step.text.en.trim().length > 0, `Missing en copy on ${tut.id}.${step.id}`);
        assert.ok(step.text.id.trim().length > 0, `Missing id copy on ${tut.id}.${step.id}`);
      }
    }
  });

  it('looks up tutorials by id safely', () => {
    assert.equal(getGameplayTutorialById('market_day1')?.phase, 'market');
    assert.equal(getGameplayTutorialById('shop_day1')?.phase, 'shop');
    assert.equal(getGameplayTutorialById(null), null);
  });
});

describe('computeBaselineDoneTutorials (veteran save protection)', () => {
  it('returns an empty seed for brand new Day 1 Level 1 saves', () => {
    assert.deepEqual(computeBaselineDoneTutorials({ day: 1, level: 1 }), {});
  });

  it('seeds Day 1 tutorials on Day 2 Level 1 without touching future unlocks', () => {
    const done = computeBaselineDoneTutorials({ day: 2, level: 1 });
    assert.equal(done.market_day1, true);
    assert.equal(done.shop_day1, true);
    assert.equal(done.unlock_lv2, undefined);
    assert.equal(done.unlock_lotto, undefined);
  });

  it('seeds Day 1 and already-passed level/day unlocks for veteran saves while keeping future unlocks pending', () => {
    const done = computeBaselineDoneTutorials({ day: 12, level: 4 });
    assert.equal(done.market_day1, true);
    assert.equal(done.shop_day1, true);
    assert.equal(done.unlock_lv2, true);
    assert.equal(done.unlock_lv3_staff, true);
    assert.equal(done.unlock_lotto, true);
    assert.equal(done.unlock_lv4_app, true);
    // Future unlocks stay pending so player gets guided when leveling up later
    assert.equal(done.unlock_lv5_zalo_bank, undefined);
    assert.equal(done.unlock_lv6_branch, undefined);
    assert.equal(done.unlock_lv7_vua_pets, undefined);
    assert.equal(done.unlock_lv8_xuong, undefined);
  });

  it('does NOT seed unlock_lotto for a Level 3 Day 3 save because Lotto requires Day 5', () => {
    const done = computeBaselineDoneTutorials({ day: 3, level: 3 });
    assert.equal(done.unlock_lv2, true);
    assert.equal(done.unlock_lv3_staff, true);
    assert.equal(done.unlock_lotto, undefined);
  });
});

describe('pickNextGameplayTutorial (priority & conflict prevention)', () => {
  it('starts market_day1 on Day 1 market and never runs when not in game or when guild tutorial is active', () => {
    assert.equal(
      pickNextGameplayTutorial({
        inGame: false,
        phase: 'market',
        day: 1,
        level: 1,
        shopOpened: false,
        guildTutorialActive: false,
        doneMap: {},
      }),
      null,
    );

    assert.equal(
      pickNextGameplayTutorial({
        inGame: true,
        phase: 'market',
        day: 1,
        level: 1,
        shopOpened: false,
        guildTutorialActive: true,
        doneMap: {},
      }),
      null,
    );

    assert.equal(
      pickNextGameplayTutorial({
        inGame: true,
        phase: 'market',
        day: 1,
        level: 1,
        shopOpened: false,
        guildTutorialActive: false,
        doneMap: {},
      })?.id,
      'market_day1',
    );
  });

  it('runs shop_day1 on Day 1 before opening shop, and skips it if shop is already opened', () => {
    assert.equal(
      pickNextGameplayTutorial({
        inGame: true,
        phase: 'shop',
        day: 1,
        level: 1,
        shopOpened: false,
        guildTutorialActive: false,
        doneMap: { market_day1: true },
      })?.id,
      'shop_day1',
    );

    assert.equal(
      pickNextGameplayTutorial({
        inGame: true,
        phase: 'shop',
        day: 1,
        level: 1,
        shopOpened: true,
        guildTutorialActive: false,
        doneMap: { market_day1: true },
      }),
      null,
    );
  });

  it('triggers unlock tutorials strictly in priority order as level and day requirements are met', () => {
    const done: Record<string, boolean> = { market_day1: true, shop_day1: true };

    const lv2 = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 2,
      level: 2,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
    });
    assert.equal(lv2?.id, 'unlock_lv2');
    done.unlock_lv2 = true;

    const lv3 = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 4,
      level: 3,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
    });
    assert.equal(lv3?.id, 'unlock_lv3_staff');
    done.unlock_lv3_staff = true;

    // Still Day 4 -> Lotto must NOT trigger yet
    assert.equal(
      pickNextGameplayTutorial({
        inGame: true,
        phase: 'shop',
        day: 4,
        level: 3,
        shopOpened: false,
        guildTutorialActive: false,
        doneMap: done,
      }),
      null,
    );

    // Day 5 Lv 3 -> Lotto triggers
    const lotto = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 5,
      level: 3,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
    });
    assert.equal(lotto?.id, 'unlock_lotto');
  });
});

describe('shouldYieldGuildTutorialToGameplay', () => {
  it('yields when gameplay tutorial is active, Day 1 shop onboarding is pending, or cooldown is active', () => {
    assert.equal(
      shouldYieldGuildTutorialToGameplay({
        gameplayTutorialActive: true,
        phase: 'shop',
        day: 3,
        shopOpened: true,
        shopDay1Done: true,
        msSinceLastGameplayTutDone: 10000,
      }),
      true,
    );

    assert.equal(
      shouldYieldGuildTutorialToGameplay({
        gameplayTutorialActive: false,
        phase: 'shop',
        day: 1,
        shopOpened: false,
        shopDay1Done: false,
        msSinceLastGameplayTutDone: Number.POSITIVE_INFINITY,
      }),
      true,
    );

    assert.equal(
      shouldYieldGuildTutorialToGameplay({
        gameplayTutorialActive: false,
        phase: 'shop',
        day: 3,
        shopOpened: true,
        shopDay1Done: true,
        msSinceLastGameplayTutDone: GAMEPLAY_TUTORIAL_COOLDOWN_MS - 100,
      }),
      true,
    );
  });

  it('allows Guild tutorial to run once Day 1 shop onboarding is finished and cooldown has elapsed', () => {
    assert.equal(
      shouldYieldGuildTutorialToGameplay({
        gameplayTutorialActive: false,
        phase: 'shop',
        day: 1,
        shopOpened: true,
        shopDay1Done: true,
        msSinceLastGameplayTutDone: GAMEPLAY_TUTORIAL_COOLDOWN_MS + 50,
      }),
      false,
    );
  });
});
