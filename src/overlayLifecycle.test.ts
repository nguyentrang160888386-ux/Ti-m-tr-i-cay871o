import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOverlayScopeTransition,
  getConflictingOverlaysForOpen,
  isOverlayElementVisibleMetrics,
  shouldPauseShopForOverlays,
  type OverlayScopeSnapshot,
} from './overlayLifecycle';

describe('computeOverlayScopeTransition', () => {
  const shopDay1: OverlayScopeSnapshot = {
    screen: 'game',
    hasState: true,
    phase: 'shop',
    sessionKey: '1000:42',
  };

  const startTitle: OverlayScopeSnapshot = {
    screen: 'start',
    hasState: true,
    phase: 'shop',
    sessionKey: '1000:42',
  };

  it('closes overlays when exiting from game screen back to title', () => {
    assert.deepEqual(computeOverlayScopeTransition(shopDay1, startTitle), {
      closeAll: true,
      reason: 'exit_to_title',
    });
  });

  it('closes overlays when entering game from title screen', () => {
    assert.deepEqual(computeOverlayScopeTransition(startTitle, shopDay1), {
      closeAll: true,
      reason: 'enter_game',
    });
  });

  it('closes overlays when switching game phases (shop -> report -> vua -> market -> prep)', () => {
    const report: OverlayScopeSnapshot = { ...shopDay1, phase: 'report' };
    const vua: OverlayScopeSnapshot = { ...shopDay1, phase: 'vua' };
    const market: OverlayScopeSnapshot = { ...shopDay1, phase: 'market' };

    assert.deepEqual(computeOverlayScopeTransition(shopDay1, report), {
      closeAll: true,
      reason: 'phase_change',
    });
    assert.deepEqual(computeOverlayScopeTransition(report, vua), {
      closeAll: true,
      reason: 'phase_change',
    });
    assert.deepEqual(computeOverlayScopeTransition(vua, market), {
      closeAll: true,
      reason: 'phase_change',
    });
  });

  it('closes overlays when save session/account changes even within same phase', () => {
    const otherSave: OverlayScopeSnapshot = { ...shopDay1, sessionKey: '2000:99' };
    assert.deepEqual(computeOverlayScopeTransition(shopDay1, otherSave), {
      closeAll: true,
      reason: 'session_change',
    });
  });

  it('does not close overlays when staying in the same screen, phase, and session', () => {
    assert.deepEqual(computeOverlayScopeTransition(shopDay1, { ...shopDay1 }), {
      closeAll: false,
      reason: 'none',
    });
    assert.deepEqual(computeOverlayScopeTransition(startTitle, { ...startTitle, phase: 'vua' }), {
      closeAll: false,
      reason: 'none',
    });
  });
});

describe('getConflictingOverlaysForOpen', () => {
  it('keeps guild tutorial open when opening guild modal', () => {
    const conflicts = getConflictingOverlaysForOpen('guild');
    assert.equal(conflicts.includes('guild_tutorial'), false);
    assert.equal(conflicts.includes('guild'), false);
    assert.equal(conflicts.includes('visit'), true);
    assert.equal(conflicts.includes('wardrobe'), true);
    assert.equal(conflicts.includes('bag'), true);
    assert.equal(conflicts.includes('temple'), true);
    assert.equal(conflicts.includes('house'), true);
  });

  it('closes guild, utilities, temple, and house when opening visit', () => {
    const conflicts = getConflictingOverlaysForOpen('visit');
    assert.equal(conflicts.includes('guild'), true);
    assert.equal(conflicts.includes('guild_tutorial'), true);
    assert.equal(conflicts.includes('leaderboard'), true);
    assert.equal(conflicts.includes('temple'), true);
    assert.equal(conflicts.includes('house'), true);
    assert.equal(conflicts.includes('visit'), false);
  });

  it('does not auto-close background overlays for passive xmas prompt, guild tutorial, or gameplay tutorial', () => {
    assert.deepEqual(getConflictingOverlaysForOpen('xmas'), []);
    assert.deepEqual(getConflictingOverlaysForOpen('guild_tutorial'), []);
    assert.deepEqual(getConflictingOverlaysForOpen('gameplay_tutorial'), []);
  });
});

describe('shouldPauseShopForOverlays', () => {
  it('returns false when no overlay or drawer is open', () => {
    assert.equal(shouldPauseShopForOverlays({}), false);
    assert.equal(shouldPauseShopForOverlays(null), false);
  });

  it('returns true when guild, guild tutorial, gameplay tutorial, wardrobe, bag, leaderboard, mail, lotto, event, lot, house, temple, xmas, or lixi is open', () => {
    const keys: Array<keyof NonNullable<Parameters<typeof shouldPauseShopForOverlays>[0]>> = [
      'shopPanelOpen',
      'xuongModalOpen',
      'bankModalOpen',
      'chainModalOpen',
      'visitOpen',
      'guildOpen',
      'guildTutorialActive',
      'gameplayTutorialActive',
      'wardrobeOpen',
      'bagOpen',
      'leaderboardOpen',
      'mailOpen',
      'lotteryOpen',
      'serverEventOpen',
      'lotOpen',
      'houseOpen',
      'templeOpen',
      'xmasOpen',
      'lixiOpen',
    ];
    for (const k of keys) {
      assert.equal(shouldPauseShopForOverlays({ [k]: true }), true, `Expected pause for ${k}`);
    }
  });

  it('allows utilities dock check to ignore tutorial flags while still pausing for any other overlay', () => {
    assert.equal(shouldPauseShopForOverlays({ guildTutorialActive: true }), true);
    assert.equal(shouldPauseShopForOverlays({ gameplayTutorialActive: true }), true);
    assert.equal(shouldPauseShopForOverlays({ guildTutorialActive: false, gameplayTutorialActive: false }), false);
    assert.equal(shouldPauseShopForOverlays({ guildTutorialActive: false, gameplayTutorialActive: false, guildOpen: true }), true);
    assert.equal(shouldPauseShopForOverlays({ guildTutorialActive: false, gameplayTutorialActive: false, bagOpen: true }), true);
  });
});

describe('isOverlayElementVisibleMetrics', () => {
  it('returns false for hidden/cached #house-frame elements so exiting house never traps utilities or pauses shop', () => {
    assert.equal(isOverlayElementVisibleMetrics(null), false);
    assert.equal(isOverlayElementVisibleMetrics({ isConnected: true, hidden: true, display: 'none' }), false);
    assert.equal(isOverlayElementVisibleMetrics({ isConnected: true, hidden: true, display: '' }), false);
    assert.equal(isOverlayElementVisibleMetrics({ isConnected: true, hidden: false, display: 'none' }), false);
    assert.equal(isOverlayElementVisibleMetrics({ isConnected: false, hidden: false, display: '' }), false);
  });

  it('returns true only when overlay element is connected and visibly displayed', () => {
    assert.equal(isOverlayElementVisibleMetrics({ isConnected: true, hidden: false, display: '' }), true);
    assert.equal(isOverlayElementVisibleMetrics({ isConnected: true, hidden: false, display: 'flex' }), true);
  });
});
