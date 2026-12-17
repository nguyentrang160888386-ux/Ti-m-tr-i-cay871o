import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GAMEPLAY_TUTORIAL_COOLDOWN_MS,
  GAMEPLAY_TUTORIALS,
  computeBaselineDoneTutorials,
  computeTooltipLayout,
  getGameplayTutorialById,
  pickNextGameplayTutorial,
  shouldYieldGuildTutorialToGameplay,
} from './gameplayTutorialLogic';

describe('GAMEPLAY_TUTORIALS catalog integrity', () => {
  it('defines complete vi/en/id copy and non-empty selectors for every tutorial and step', () => {
    assert.ok(GAMEPLAY_TUTORIALS.length >= 18);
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
    assert.equal(getGameplayTutorialById('guide_level_up_ready')?.category, 'level_ready');
    assert.equal(getGameplayTutorialById('guide_save_giftcode_feedback')?.category, 'guide');
    assert.equal(getGameplayTutorialById(null), null);
  });
});

describe('computeBaselineDoneTutorials (veteran save protection)', () => {
  it('returns an empty seed for brand new Day 1 Level 1 saves', () => {
    assert.deepEqual(computeBaselineDoneTutorials({ day: 1, level: 1 }), {});
  });

  it('seeds Day 1 tutorials on Day 2 Level 1 without skipping tools/decor or future unlocks', () => {
    const done = computeBaselineDoneTutorials({ day: 2, level: 1 });
    assert.equal(done.market_day1, true);
    assert.equal(done.shop_day1, true);
    assert.equal(done.guide_shop_tools_decor_reqs, undefined);
    assert.equal(done.guide_save_giftcode_feedback, undefined);
    assert.equal(done.unlock_lv2, undefined);
    assert.equal(done.unlock_lotto, undefined);
  });

  it('seeds Day 1, basic tool guide (Lv.4+), and past unlocks for veterans while keeping future unlocks pending', () => {
    const done = computeBaselineDoneTutorials({ day: 12, level: 4 });
    assert.equal(done.market_day1, true);
    assert.equal(done.shop_day1, true);
    assert.equal(done.guide_shop_tools_decor_reqs, true);
    assert.equal(done.unlock_lv2, true);
    assert.equal(done.unlock_lv3_staff, true);
    assert.equal(done.unlock_lotto, true);
    assert.equal(done.unlock_lv4_app, true);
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

describe('pickNextGameplayTutorial (priority, conditions & anti-spam)', () => {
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

  it('guides tools/decor/upgrade-conditions on Day 2 when NOT ready to upgrade, and switches to guide_level_up_ready once eligible', () => {
    const done = { market_day1: true, shop_day1: true };

    const notReady = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 2,
      level: 1,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
      hasNextLevel: true,
      canUpgradeNow: false,
    });
    assert.equal(notReady?.id, 'guide_shop_tools_decor_reqs');

    // Even if soft guide ran today (lastSoftGuideDay === 2), becoming ready to upgrade triggers guide_level_up_ready
    const ready = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 2,
      level: 1,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...done, guide_shop_tools_decor_reqs: true },
      hasNextLevel: true,
      canUpgradeNow: true,
      lastSoftGuideDay: 2,
    });
    assert.equal(ready?.id, 'guide_level_up_ready');

    // Max level (hasNextLevel: false) must NEVER trigger guide_level_up_ready or reqs guide
    const maxLv = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 2,
      level: 10,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...done },
      hasNextLevel: false,
      canUpgradeNow: false,
    });
    assert.notEqual(maxLv?.id, 'guide_level_up_ready');
    assert.notEqual(maxLv?.id, 'guide_shop_tools_decor_reqs');
  });

  it('suppresses non-onboarding guides during active customer rush (shopOpened + waiting customers)', () => {
    const busy = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 3,
      level: 1,
      shopOpened: true,
      activeCustomerCount: 2,
      guildTutorialActive: false,
      doneMap: { market_day1: true, shop_day1: true, guide_shop_tools_decor_reqs: true },
      hasNextLevel: true,
      canUpgradeNow: true,
    });
    assert.equal(busy, null);

    const quiet = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 3,
      level: 1,
      shopOpened: true,
      activeCustomerCount: 0,
      guildTutorialActive: false,
      doneMap: { market_day1: true, shop_day1: true, guide_shop_tools_decor_reqs: true },
      hasNextLevel: true,
      canUpgradeNow: true,
    });
    assert.equal(quiet?.id, 'guide_level_up_ready');
  });

  it('paces soft guides (Save/Giftcode/Feedback & Investments) to max 1 per in-game day and checks individual invest conditions', () => {
    const done: Record<string, boolean> = {
      market_day1: true,
      shop_day1: true,
      guide_shop_tools_decor_reqs: true,
      guide_lot_intro: true,
      guide_level_up_ready: true,
      unlock_lv2: true,
      unlock_lv3_staff: true,
      unlock_lotto: true,
      unlock_lv4_app: true,
      unlock_lv5_zalo_bank: true,
    };

    // Day 3: guide_save_giftcode_feedback triggers when soft guide budget is free
    const sgf = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 3,
      level: 1,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
      hasNextLevel: true,
      canUpgradeNow: false,
      lastSoftGuideDay: 2,
    });
    assert.equal(sgf?.id, 'guide_save_giftcode_feedback');
    done.guide_save_giftcode_feedback = true;

    // Same day (Day 3) after soft guide ran -> blocked even if invest_intro is eligible!
    const blockedSameDay = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 3,
      level: 5,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
      hasNextLevel: true,
      canUpgradeNow: false,
      investTabVisible: true,
      investReady: { tax: true, bank: true, premises: true, orchards: true, care: true },
      lastSoftGuideDay: 3,
    });
    assert.equal(blockedSameDay, null);

    // Day 4: investTabVisible false -> NO invest guides fire
    const noInvestTab = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 4,
      level: 5,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
      investTabVisible: false,
      investReady: { tax: true, bank: true },
      lastSoftGuideDay: 3,
    });
    assert.equal(noInvestTab, null);

    // Day 4: investTabVisible true & tax ready -> guide_invest_intro fires
    const invIntro = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 4,
      level: 5,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
      investTabVisible: true,
      investReady: { tax: true, bank: true, premises: false },
      lastSoftGuideDay: 3,
    });
    assert.equal(invIntro?.id, 'guide_invest_intro');
    done.guide_invest_intro = true;

    // Day 5: bank unlocked -> guide_invest_bank fires
    const invBank = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 5,
      level: 5,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
      investTabVisible: true,
      investReady: { tax: true, bank: true, premises: false, orchards: false, care: false },
      lastSoftGuideDay: 4,
    });
    assert.equal(invBank?.id, 'guide_invest_bank');
    done.guide_invest_bank = true;

    // Day 6: premises not eligible yet, orchards eligible -> skips premises and triggers orchards
    const invOrchards = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 6,
      level: 5,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: done,
      investTabVisible: true,
      investReady: { tax: true, bank: true, premises: false, orchards: true, care: false },
      lastSoftGuideDay: 5,
    });
    assert.equal(invOrchards?.id, 'guide_invest_orchards');
  });

  it('triggers unlock tutorials strictly in priority order as level and day requirements are met', () => {
    const done: Record<string, boolean> = {
      market_day1: true,
      shop_day1: true,
      guide_shop_tools_decor_reqs: true,
      guide_save_giftcode_feedback: true,
      guide_lot_intro: true,
      guide_level_up_ready: true,
    };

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

describe('computeTooltipLayout (multi-device clamping)', () => {
  const viewports = [
    { name: 'narrow-mobile-320', vw: 320, vh: 568 },
    { name: 'mobile-390', vw: 390, vh: 844 },
    { name: 'landscape-667x375', vw: 667, vh: 375 },
    { name: 'desktop-1440x900', vw: 1440, vh: 900 },
  ];

  for (const vp of viewports) {
    it(`keeps tooltip & arrow safely inside viewport bounds on ${vp.name}`, () => {
      const sampleTargets = [
        { left: 8, top: 8, width: 80, height: 40, right: 88, bottom: 48 }, // top-left corner
        { left: vp.vw - 90, top: vp.vh - 60, width: 82, height: 48, right: vp.vw - 8, bottom: vp.vh - 12 }, // bottom-right corner
        { left: 20, top: 120, width: vp.vw - 40, height: 320, right: vp.vw - 20, bottom: 440 }, // tall card
      ];

      for (const rect of sampleTargets) {
        const layout = computeTooltipLayout({
          rect,
          viewportW: vp.vw,
          viewportH: vp.vh,
          noteHeight: 130,
        });
        const margin = vp.vw < 360 ? 8 : 12;
        assert.ok(layout.noteLeft >= margin, `noteLeft (${layout.noteLeft}) < margin`);
        assert.ok(layout.noteLeft + layout.noteW <= vp.vw - margin, `note overflows right on ${vp.name}`);
        assert.ok(layout.noteTop >= margin, `noteTop (${layout.noteTop}) < margin`);
        assert.ok(layout.noteTop <= vp.vh - margin, `noteTop beyond bottom on ${vp.name}`);
        assert.ok(layout.arrowLeftPx >= 22 && layout.arrowLeftPx <= layout.noteW - 22);
        assert.ok(layout.maxHeight >= 108 && layout.maxHeight <= vp.vh - margin * 2);
      }
    });
  }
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

describe('Land & House targeted tutorials (intro, optional build, tân gia, enter house)', () => {
  const baseDone: Record<string, boolean> = {
    market_day1: true,
    shop_day1: true,
    guide_shop_tools_decor_reqs: true,
    guide_save_giftcode_feedback: true,
    guide_level_up_ready: true,
    unlock_lv2: true,
    unlock_lv3_staff: true,
    unlock_lotto: true,
    unlock_lv4_app: true,
    unlock_lv5_zalo_bank: true,
    unlock_lv6_branch: true,
  };

  it('shows guide_lot_intro once on calm days when not yet built & not yet eligible to build', () => {
    // Day 1: never triggers
    const day1 = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 1,
      level: 1,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...baseDone },
      lotOwned: false,
      lotBuilt: false,
      canBuildLandNow: false,
    });
    assert.equal(day1, null);

    // Day 4 with free soft-guide budget: triggers guide_lot_intro once
    const intro = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 4,
      level: 3,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...baseDone },
      lastSoftGuideDay: 3,
      lotOwned: false,
      lotBuilt: false,
      canBuildLandNow: false,
    });
    assert.equal(intro?.id, 'guide_lot_intro');

    // Same day after soft guide budget used -> blocked
    const sameDayBlocked = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 4,
      level: 3,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...baseDone },
      lastSoftGuideDay: 4,
      lotOwned: false,
      lotBuilt: false,
      canBuildLandNow: false,
    });
    assert.equal(sameDayBlocked, null);

    // Already shown once -> never repeats
    const repeat = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 5,
      level: 5,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...baseDone, guide_lot_intro: true },
      lastSoftGuideDay: 4,
      lotOwned: false,
      lotBuilt: false,
      canBuildLandNow: false,
    });
    assert.equal(repeat, null);
  });

  it('switches to optional guide_lot_build_ready once eligible (Lv.6 + 15M or land owned) and never shows intro if already eligible', () => {
    const buildReady = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 6,
      level: 6,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...baseDone },
      lotOwned: false,
      lotBuilt: false,
      canBuildLandNow: true,
    });
    assert.equal(buildReady?.id, 'guide_lot_build_ready');

    // Suppressed during customer rush
    const busy = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 6,
      level: 6,
      shopOpened: true,
      activeCustomerCount: 2,
      guildTutorialActive: false,
      doneMap: { ...baseDone },
      lotOwned: false,
      lotBuilt: false,
      canBuildLandNow: true,
    });
    assert.equal(busy, null);

    // Optional: once skipped/done, never prompts again
    const skipped = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 7,
      level: 6,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...baseDone, guide_lot_build_ready: true },
      lotOwned: false,
      lotBuilt: false,
      canBuildLandNow: true,
    });
    assert.equal(skipped, null);
  });

  it('guides Tân gia first while party ribbon is active, then guides Enter House after Tân gia finishes', () => {
    const tanGia = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 7,
      level: 6,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...baseDone, guide_lot_build_ready: true },
      lotOwned: true,
      lotBuilt: true,
      housePartyActive: true,
      hasDecorItems: false,
      houseFrameOpen: false,
    });
    assert.equal(tanGia?.id, 'guide_house_tan_gia');

    // After cutting the ribbon (housePartyActive false), triggers guide_house_enter
    const enterHouse = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 7,
      level: 6,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...baseDone, guide_lot_build_ready: true, guide_house_tan_gia: true },
      lotOwned: true,
      lotBuilt: true,
      housePartyActive: false,
      hasDecorItems: false,
      houseFrameOpen: false,
    });
    assert.equal(enterHouse?.id, 'guide_house_enter');

    // If player already decorated indoors, guide_house_enter does not fire
    const alreadyDecorated = pickNextGameplayTutorial({
      inGame: true,
      phase: 'shop',
      day: 7,
      level: 6,
      shopOpened: false,
      guildTutorialActive: false,
      doneMap: { ...baseDone, guide_lot_build_ready: true, guide_house_tan_gia: true },
      lotOwned: true,
      lotBuilt: true,
      housePartyActive: false,
      hasDecorItems: true,
      houseFrameOpen: false,
    });
    assert.equal(alreadyDecorated, null);
  });

  it('seeds built/decorated veteran saves cleanly in computeBaselineDoneTutorials', () => {
    const builtVeteran = computeBaselineDoneTutorials({
      day: 10,
      level: 7,
      lotBuilt: true,
      hasDecorItems: true,
    });
    assert.equal(builtVeteran.guide_lot_intro, true);
    assert.equal(builtVeteran.guide_lot_build_ready, true);
    assert.equal(builtVeteran.guide_house_tan_gia, true);
    assert.equal(builtVeteran.guide_house_enter, true);
  });
});

