import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_EMAIL_LOCK,
  ADMIN_UID_LOCK,
  formatAdminSessionRemaining,
  isAllowedSecReportPatchEntry,
  isCriticalAdminAction,
  isStrictAdminIdentity,
  signAdminSessionToken,
  timingSafeComparePin,
  verifyAdminSessionToken,
} from './adminAuthLogic';

test('isStrictAdminIdentity enforces UID, email, emailVerified===true, and Google provider', () => {
  assert.equal(
    isStrictAdminIdentity({
      uid: ADMIN_UID_LOCK,
      email: ADMIN_EMAIL_LOCK,
      emailVerified: true,
      providerId: 'google.com',
    }),
    true,
  );
  // Case-insensitive email check still passes when UID & verified match
  assert.equal(
    isStrictAdminIdentity({
      uid: ADMIN_UID_LOCK,
      email: 'NGUYENTRANG160888386@GMAIL.COM',
      emailVerified: true,
      providerId: 'google.com',
    }),
    true,
  );
  // Missing or false emailVerified MUST fail
  assert.equal(
    isStrictAdminIdentity({
      uid: ADMIN_UID_LOCK,
      email: ADMIN_EMAIL_LOCK,
      emailVerified: false,
      providerId: 'google.com',
    }),
    false,
  );
  assert.equal(
    isStrictAdminIdentity({
      uid: ADMIN_UID_LOCK,
      email: ADMIN_EMAIL_LOCK,
      emailVerified: undefined,
      providerId: 'google.com',
    }),
    false,
  );
  // Wrong UID MUST fail even with matching email
  assert.equal(
    isStrictAdminIdentity({
      uid: 'other_uid_12345',
      email: ADMIN_EMAIL_LOCK,
      emailVerified: true,
      providerId: 'google.com',
    }),
    false,
  );
  // Non-Google provider MUST fail when providerId is specified
  assert.equal(
    isStrictAdminIdentity({
      uid: ADMIN_UID_LOCK,
      email: ADMIN_EMAIL_LOCK,
      emailVerified: true,
      providerId: 'password',
    }),
    false,
  );
});

test('timingSafeComparePin matches exact PIN and rejects empty/wrong/prefix PINs', async () => {
  assert.equal(await timingSafeComparePin('S3cr3tPin#99', 'S3cr3tPin#99'), true);
  assert.equal(await timingSafeComparePin('  S3cr3tPin#99  ', 'S3cr3tPin#99'), true);
  assert.equal(await timingSafeComparePin('S3cr3tPin#98', 'S3cr3tPin#99'), false);
  assert.equal(await timingSafeComparePin('S3cr3tPin#9', 'S3cr3tPin#99'), false);
  assert.equal(await timingSafeComparePin('', 'S3cr3tPin#99'), false);
  assert.equal(await timingSafeComparePin('S3cr3tPin#99', ''), false);
});

test('HMAC stateless admin session token verifies valid token and rejects tampering, wrong UID, or expiry', async () => {
  const secret = 'test_server_secret_material_abc123';
  const now = 1_760_000_000_000;
  const { token, expiresAt } = await signAdminSessionToken(secret, ADMIN_UID_LOCK, now, 20 * 60 * 1000);
  assert.equal(expiresAt, now + 20 * 60 * 1000);

  // Valid right away
  const okRes = await verifyAdminSessionToken(secret, token, ADMIN_UID_LOCK, now + 60_000);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.expiresAt, expiresAt);

  // Wrong UID rejected
  const wrongUid = await verifyAdminSessionToken(secret, token, 'attacker_uid', now + 60_000);
  assert.equal(wrongUid.ok, false);
  assert.equal(wrongUid.reason, 'uid_mismatch');

  // Wrong secret rejected
  const wrongSecret = await verifyAdminSessionToken('other_secret', token, ADMIN_UID_LOCK, now + 60_000);
  assert.equal(wrongSecret.ok, false);
  assert.equal(wrongSecret.reason, 'signature');

  // Tampered payload rejected
  const parts = token.split('.');
  const tamperedPayload = Buffer.from(
    JSON.stringify({ u: ADMIN_UID_LOCK, iat: 1, exp: 9999999999, v: 1 }),
  ).toString('base64url');
  const tampered = await verifyAdminSessionToken(secret, `${tamperedPayload}.${parts[1]}`, ADMIN_UID_LOCK, now + 60_000);
  assert.equal(tampered.ok, false);
  assert.equal(tampered.reason, 'signature');

  // Expired rejected
  const expired = await verifyAdminSessionToken(secret, token, ADMIN_UID_LOCK, expiresAt + 5000);
  assert.equal(expired.ok, false);
  assert.equal(expired.reason, 'expired');
});

test('isAllowedSecReportPatchEntry strictly blocks non-report refCodes keys', () => {
  assert.equal(isAllowedSecReportPatchEntry('SEC_REP_1760000000_abc', null), true);
  assert.equal(isAllowedSecReportPatchEntry('SEC_REP_1760000000_abc', 'fake'), false);
  assert.equal(isAllowedSecReportPatchEntry('SEC_RDEL_SEC_REP_1760000000_abc', null), true);
  assert.equal(isAllowedSecReportPatchEntry('SEC_RDEL_SCAN_user123', 'UID:user123'), true);
  assert.equal(isAllowedSecReportPatchEntry('SEC_RDEL_SCAN_user123', 'UID:other'), false);
  assert.equal(isAllowedSecReportPatchEntry('SEC_RDEL_SCAN_user123', null), true);
  // Must block sensitive prefixes
  assert.equal(isAllowedSecReportPatchEntry('NT_ALL_12345-999999-abc', 'uid'), false);
  assert.equal(isAllowedSecReportPatchEntry('SEC_BAN_user123_12345-1', 'uid'), false);
  assert.equal(isAllowedSecReportPatchEntry('SRV_MAINT_12345-1-abc', 'uid'), false);
  assert.equal(isAllowedSecReportPatchEntry('GC_POOL_VIP', 'uid'), false);
});

test('critical actions and remaining session formatter behave accurately', () => {
  assert.equal(isCriticalAdminAction('clawback'), true);
  assert.equal(isCriticalAdminAction('send_notice'), true);
  assert.equal(isCriticalAdminAction('set_ban'), true);
  assert.equal(isCriticalAdminAction('set_server_maintenance'), true);
  assert.equal(isCriticalAdminAction('player_inspect'), false);
  assert.equal(isCriticalAdminAction('set_chat_maintenance'), false);

  assert.equal(formatAdminSessionRemaining(1000 + 125_000, 1000), '2p 5s');
  assert.equal(formatAdminSessionRemaining(1000 + 45_000, 1000), '45s');
  assert.equal(formatAdminSessionRemaining(1000, 2000), 'Đã hết hạn');
});
