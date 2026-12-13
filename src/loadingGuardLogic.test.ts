import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCloudLoadingLabel,
  isCloudDataLoading,
  isItemBusy,
  shouldDisableAction,
} from './loadingGuardLogic';

test('isCloudDataLoading returns false when cloud manager is absent', () => {
  assert.equal(isCloudDataLoading(null), false);
  assert.equal(isCloudDataLoading(undefined), false);
});

test('isCloudDataLoading locks while authReady is false even if syncing is false', () => {
  assert.equal(isCloudDataLoading({ authReady: false, syncing: false }), true);
});

test('isCloudDataLoading locks during auth-to-reconcile gap and active uploads', () => {
  assert.equal(
    isCloudDataLoading({ authReady: true, syncing: false, authReconcilePending: true }),
    true,
  );
  assert.equal(
    isCloudDataLoading({ authReady: true, syncing: false, reconciling: true }),
    true,
  );
  assert.equal(
    isCloudDataLoading({ authReady: true, syncing: false, autoSyncInFlight: true }),
    true,
  );
  assert.equal(
    isCloudDataLoading({ authReady: true, syncing: false, uploading: true }),
    true,
  );
});

test('isCloudDataLoading unlocks only when authReady is true and all flags are clear', () => {
  assert.equal(
    isCloudDataLoading({
      authReady: true,
      syncing: false,
      authReconcilePending: false,
      reconciling: false,
      autoSyncInFlight: false,
      uploading: false,
    }),
    false,
  );
});

test('isCloudDataLoading prefers explicit precomputed isDataLoading flag', () => {
  assert.equal(
    isCloudDataLoading({ authReady: true, syncing: false, isDataLoading: true }),
    true,
  );
  assert.equal(
    isCloudDataLoading({ authReady: false, syncing: true, isDataLoading: false }),
    false,
  );
});

test('getCloudLoadingLabel chooses accurate message for auth checking vs cloud loading', () => {
  assert.equal(getCloudLoadingLabel('vi', { authReady: false }), 'Đang kiểm tra tài khoản…');
  assert.equal(
    getCloudLoadingLabel('vi', { authReady: true, user: { uid: 'u1' } }),
    'Đang tải dữ liệu Đám mây…',
  );
  assert.equal(getCloudLoadingLabel('en', { authReady: true, user: null }), 'Connecting…');
  assert.equal(getCloudLoadingLabel('id', { authReady: false }), 'Memeriksa akun…');
});

test('isItemBusy locks individual items and global batch operations', () => {
  assert.equal(isItemBusy({ n1: true }, 'n1', false), true);
  assert.equal(isItemBusy({ n1: true }, 'n2', false), false);
  assert.equal(isItemBusy({}, 'n2', true), true);
  assert.equal(isItemBusy(null, null, false), false);
});

test('shouldDisableAction combines localBusy and cloud loading', () => {
  assert.equal(shouldDisableAction({ cloud: { authReady: true, syncing: false }, localBusy: false }), false);
  assert.equal(shouldDisableAction({ cloud: { authReady: false }, localBusy: false }), true);
  assert.equal(shouldDisableAction({ cloud: { authReady: true }, localBusy: true }), true);
});
