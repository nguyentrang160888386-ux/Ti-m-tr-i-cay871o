export type GuildChatLang = 'vi' | 'en' | 'id';

export interface ChatTranslationResult {
  translated: string;
  srcLang: string;
  same: boolean;
}

const PREF_KEY = 'ttc.guild.chatAutoTr';
const CACHE_LIMIT = 400;
const MAX_CONCURRENT = 4;
const REQUEST_TIMEOUT_MS = 6000;

const translationCache = new Map<string, ChatTranslationResult>();
const inFlightRequests = new Map<string, Promise<ChatTranslationResult | null>>();

let activeRequests = 0;
const waitQueue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  if (activeRequests < MAX_CONCURRENT) {
    activeRequests += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    waitQueue.push(() => {
      activeRequests += 1;
      resolve();
    });
  });
}

function releaseSlot(): void {
  activeRequests = Math.max(0, activeRequests - 1);
  const next = waitQueue.shift();
  if (next) next();
}

export function normalizeChatLangCode(raw: string): string {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (s === 'in' || s.startsWith('in-') || s.startsWith('in_')) return 'id';
  const base = s.split(/[-_]/)[0];
  return base || s;
}

export function hasTranslatableLetters(text: string): boolean {
  const s = String(text || '').trim();
  if (!s) return false;
  return /\p{L}/u.test(s);
}

function normalizeCompareText(text: string): string {
  return String(text || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function parseGoogleTranslateResponse(
  payload: unknown,
  originalText: string,
  targetLang: GuildChatLang
): ChatTranslationResult | null {
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) return null;
  let joined = '';
  for (const seg of payload[0]) {
    if (Array.isArray(seg) && typeof seg[0] === 'string') {
      joined += seg[0];
    }
  }
  const translated = joined.trim() || String(originalText || '').trim();
  const rawSrc = typeof payload[2] === 'string' ? payload[2] : '';
  const srcLang = normalizeChatLangCode(rawSrc) || 'auto';
  const same =
    (srcLang !== 'auto' && srcLang === targetLang) ||
    normalizeCompareText(translated) === normalizeCompareText(originalText);

  return {
    translated,
    srcLang,
    same,
  };
}

function cacheKey(targetLang: GuildChatLang, text: string): string {
  return `${targetLang}\0${String(text || '').trim()}`;
}

export function getCachedChatTranslation(
  targetLang: GuildChatLang,
  text: string
): ChatTranslationResult | null {
  const trimmed = String(text || '').trim();
  if (!trimmed || !hasTranslatableLetters(trimmed)) return null;
  return translationCache.get(cacheKey(targetLang, trimmed)) || null;
}

export function setCachedChatTranslation(
  targetLang: GuildChatLang,
  text: string,
  result: ChatTranslationResult
): void {
  const key = cacheKey(targetLang, text);
  if (translationCache.size >= CACHE_LIMIT && !translationCache.has(key)) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey !== undefined) translationCache.delete(firstKey);
  }
  translationCache.set(key, result);
}

export function clearChatTranslationCache(): void {
  translationCache.clear();
}

export function loadChatAutoTranslatePref(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(PREF_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveChatAutoTranslatePref(enabled: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PREF_KEY, enabled ? '1' : '0');
    }
  } catch {}
}

export async function translateChatText(
  text: string,
  targetLang: GuildChatLang
): Promise<ChatTranslationResult | null> {
  const trimmed = String(text || '').trim();
  if (!trimmed || !hasTranslatableLetters(trimmed)) {
    return { translated: trimmed, srcLang: targetLang, same: true };
  }

  const key = cacheKey(targetLang, trimmed);
  const cached = translationCache.get(key);
  if (cached) return cached;

  const existing = inFlightRequests.get(key);
  if (existing) return existing;

  const job = (async (): Promise<ChatTranslationResult | null> => {
    await acquireSlot();
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;
    try {
      const url =
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, {
        method: 'GET',
        signal: controller?.signal,
      });
      if (!res.ok) return null;
      const json = await res.json();
      const parsed = parseGoogleTranslateResponse(json, trimmed, targetLang);
      if (!parsed) return null;
      setCachedChatTranslation(targetLang, trimmed, parsed);
      return parsed;
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
      releaseSlot();
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, job);
  return job;
}
