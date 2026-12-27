import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOCK_PUZZLE_STORAGE_KEY,
  BLOCK_PUZZLE_URL,
  getBlockPuzzlePromoCopy,
  isDismissedFlag,
  normalizePromoLang,
  shouldShowBlockPuzzlePromo,
} from './blockPuzzlePromoLogic';

test('normalizePromoLang maps vi/en/id cleanly with vi fallback', () => {
  assert.equal(normalizePromoLang('vi'), 'vi');
  assert.equal(normalizePromoLang('vi-VN'), 'vi');
  assert.equal(normalizePromoLang('en-US'), 'en');
  assert.equal(normalizePromoLang('id-ID'), 'id');
  assert.equal(normalizePromoLang(''), 'vi');
  assert.equal(normalizePromoLang(null), 'vi');
});

test('promo URL and storage key match specification', () => {
  assert.equal(BLOCK_PUZZLE_URL, 'https://block-puzzle.onlinevn.workers.dev');
  assert.ok(BLOCK_PUZZLE_STORAGE_KEY.length > 0);
});

test('getBlockPuzzlePromoCopy includes violence warning and both actions in all languages', () => {
  const vi = getBlockPuzzlePromoCopy('vi');
  assert.equal(vi.playNow, 'Chơi ngay');
  assert.equal(vi.skip, 'Bỏ qua');
  assert.match(vi.warningText, /bạo lực/i);

  const en = getBlockPuzzlePromoCopy('en');
  assert.equal(en.playNow, 'Play now');
  assert.equal(en.skip, 'Skip');
  assert.match(en.warningText, /violent/i);

  const id = getBlockPuzzlePromoCopy('id');
  assert.equal(id.playNow, 'Main sekarang');
  assert.equal(id.skip, 'Lewati');
  assert.match(id.warningText, /kekerasan/i);
});

test('shouldShowBlockPuzzlePromo gates visibility on shop phase, blockers, and dismissal', () => {
  assert.equal(
    shouldShowBlockPuzzlePromo({ inShop: true, hasBlockingOverlay: false, dismissed: false }),
    true,
  );
  assert.equal(
    shouldShowBlockPuzzlePromo({ inShop: false, hasBlockingOverlay: false, dismissed: false }),
    false,
  );
  assert.equal(
    shouldShowBlockPuzzlePromo({ inShop: true, hasBlockingOverlay: true, dismissed: false }),
    false,
  );
  assert.equal(
    shouldShowBlockPuzzlePromo({ inShop: true, hasBlockingOverlay: false, dismissed: true }),
    false,
  );
});

test('isDismissedFlag recognizes persisted dismissal markers', () => {
  assert.equal(isDismissedFlag('1'), true);
  assert.equal(isDismissedFlag('true'), true);
  assert.equal(isDismissedFlag('0'), false);
  assert.equal(isDismissedFlag(null), false);
});
