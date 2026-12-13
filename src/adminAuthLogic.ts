export const ADMIN_UID_LOCK = 'vyw6xUTeY0f4aClrahfnx2dKl8U2';
export const ADMIN_EMAIL_LOCK = 'nguyentrang160888386@gmail.com';
export const ADMIN_SESSION_TTL_MS = 20 * 60 * 1000; // 20 phút
export const ADMIN_PIN_MAX_FAILS = 5;
export const ADMIN_PIN_LOCK_WINDOW_MS = 15 * 60 * 1000; // 15 phút

export type AdminActionName =
  | 'send_notice'
  | 'revoke_notice'
  | 'set_ban'
  | 'set_hide_lb'
  | 'set_server_maintenance'
  | 'set_lottery_maintenance'
  | 'set_chat_maintenance'
  | 'trigger_draw_event'
  | 'stop_draw_event'
  | 'trigger_race_event'
  | 'stop_race_event'
  | 'patch_sec_reports';

export const CRITICAL_ADMIN_ACTIONS: ReadonlySet<string> = new Set<string>([
  'clawback',
  'send_notice',
  'set_ban',
  'set_server_maintenance',
  'lb_purge',
]);

export function isCriticalAdminAction(action: string): boolean {
  return CRITICAL_ADMIN_ACTIONS.has(String(action || '').trim());
}

export interface AdminIdentityCheckInput {
  uid?: string | null;
  email?: string | null;
  emailVerified?: boolean | null;
  providerId?: string | null;
}

/**
 * Kiểm tra chặt quyền Admin theo nhiều lớp:
 * 1) Khớp đúng UID cố định
 * 2) Khớp đúng Email Admin
 * 3) emailVerified bắt buộc === true (không chấp nhận undefined/false)
 * 4) Nếu có providerId thì bắt buộc đăng nhập qua Google ('google.com')
 */
export function isStrictAdminIdentity(
  input: AdminIdentityCheckInput | null | undefined,
  expectedUid = ADMIN_UID_LOCK,
  expectedEmail = ADMIN_EMAIL_LOCK,
): boolean {
  if (!input) return false;
  const uid = String(input.uid || '').trim();
  const email = String(input.email || '').trim().toLowerCase();
  const targetUid = String(expectedUid || ADMIN_UID_LOCK).trim();
  const targetEmail = String(expectedEmail || ADMIN_EMAIL_LOCK).trim().toLowerCase();

  if (!uid || !targetUid || uid !== targetUid) return false;
  if (!email || !targetEmail || email !== targetEmail) return false;
  if (input.emailVerified !== true) return false;
  if (input.providerId !== undefined && input.providerId !== null && input.providerId !== '') {
    if (String(input.providerId) !== 'google.com') return false;
  }
  return true;
}

/**
 * Chỉ cho phép patch đúng các khóa báo cáo bảo mật / báo lỗi trên refCodes,
 * tuyệt đối không cho phép ghi tùy ý các khóa khác (NT_*, GC_*, SEC_BAN_*, SRV_MAINT_*...).
 */
export function isAllowedSecReportPatchEntry(key: string, val: unknown): boolean {
  const k = String(key || '').trim();
  if (!k || k.length > 740 || /[.#$\[\]/\s]/.test(k)) return false;

  if (k.startsWith('SEC_REP_')) {
    return val === null;
  }
  if (k.startsWith('SEC_RDEL_SEC_REP_')) {
    return val === null;
  }
  if (k.startsWith('SEC_RDEL_SCAN_')) {
    const uid = k.slice('SEC_RDEL_SCAN_'.length);
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(uid)) return false;
    return val === null || val === `UID:${uid}`;
  }
  return false;
}

/**
 * So sánh chuỗi PIN theo thời gian hằng (constant-time) thông qua SHA-256 digest
 * để tránh rò rỉ độ dài hoặc từng ký tự qua thời gian phản hồi.
 */
export async function timingSafeComparePin(submitted: string, expected: string): Promise<boolean> {
  const a = String(submitted || '').trim();
  const b = String(expected || '').trim();
  if (!a || !b) return false;

  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  if (bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export async function signAdminSessionToken(
  secretMaterial: string,
  uid: string,
  nowMs = Date.now(),
  ttlMs = ADMIN_SESSION_TTL_MS,
): Promise<{ token: string; expiresAt: number }> {
  const cleanSecret = String(secretMaterial || '').trim();
  const cleanUid = String(uid || '').trim();
  if (!cleanSecret || !cleanUid) {
    throw new Error('Missing secret material or uid');
  }
  const safeNow = Math.max(1, Math.floor(nowMs));
  const safeTtl = Math.max(60_000, Math.min(3600_000, Math.floor(ttlMs)));
  const expiresAt = safeNow + safeTtl;
  const payloadObj = {
    u: cleanUid,
    iat: Math.floor(safeNow / 1000),
    exp: Math.floor(expiresAt / 1000),
    v: 1,
  };
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  const payloadB64 = toBase64Url(payloadBytes);

  const keyHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cleanSecret));
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    keyHash,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', hmacKey, new TextEncoder().encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt,
  };
}

export async function verifyAdminSessionToken(
  secretMaterial: string,
  token: string,
  expectedUid: string,
  nowMs = Date.now(),
): Promise<{ ok: boolean; expiresAt: number; reason?: string }> {
  const cleanSecret = String(secretMaterial || '').trim();
  const cleanToken = String(token || '').trim();
  const cleanUid = String(expectedUid || '').trim();
  if (!cleanSecret || !cleanToken || !cleanUid) {
    return { ok: false, expiresAt: 0, reason: 'missing' };
  }
  const dotIdx = cleanToken.indexOf('.');
  if (dotIdx <= 0 || dotIdx !== cleanToken.lastIndexOf('.')) {
    return { ok: false, expiresAt: 0, reason: 'format' };
  }
  const payloadB64 = cleanToken.slice(0, dotIdx);
  const sigB64 = cleanToken.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) {
    return { ok: false, expiresAt: 0, reason: 'format' };
  }

  try {
    const keyHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cleanSecret));
    const hmacKey = await crypto.subtle.importKey(
      'raw',
      keyHash,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const sigBytes = fromBase64Url(sigB64);
    const validSig = await crypto.subtle.verify(
      'HMAC',
      hmacKey,
      sigBytes as unknown as BufferSource,
      new TextEncoder().encode(payloadB64),
    );
    if (!validSig) {
      return { ok: false, expiresAt: 0, reason: 'signature' };
    }
    const payloadStr = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(payloadStr);
    if (!payload || typeof payload !== 'object') {
      return { ok: false, expiresAt: 0, reason: 'payload' };
    }
    if (payload.v !== 1 || payload.u !== cleanUid) {
      return { ok: false, expiresAt: 0, reason: 'uid_mismatch' };
    }
    const expSec = Number(payload.exp) || 0;
    const nowSec = Math.floor(nowMs / 1000);
    if (expSec <= nowSec) {
      return { ok: false, expiresAt: expSec * 1000, reason: 'expired' };
    }
    return { ok: true, expiresAt: expSec * 1000 };
  } catch {
    return { ok: false, expiresAt: 0, reason: 'error' };
  }
}

export function formatAdminSessionRemaining(expiresAtMs: number, nowMs = Date.now()): string {
  const diffMs = Math.max(0, Math.floor(Number(expiresAtMs) || 0) - nowMs);
  if (diffMs <= 0) return 'Đã hết hạn';
  const totalSec = Math.ceil(diffMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 1) {
    return `${mins}p${secs > 0 ? ` ${secs}s` : ''}`;
  }
  return `${secs}s`;
}
