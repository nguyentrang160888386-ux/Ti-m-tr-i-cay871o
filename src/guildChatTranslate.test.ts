import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearChatTranslationCache,
  getCachedChatTranslation,
  hasTranslatableLetters,
  normalizeChatLangCode,
  parseGoogleTranslateResponse,
  setCachedChatTranslation,
} from './guildChatTranslate';

test('normalizeChatLangCode handles standard and legacy Indonesian codes', () => {
  assert.equal(normalizeChatLangCode('vi-VN'), 'vi');
  assert.equal(normalizeChatLangCode('EN_us'), 'en');
  assert.equal(normalizeChatLangCode('in'), 'id');
  assert.equal(normalizeChatLangCode('in-ID'), 'id');
  assert.equal(normalizeChatLangCode('id'), 'id');
});

test('hasTranslatableLetters skips emoji-only and number-only chat bubbles', () => {
  assert.equal(hasTranslatableLetters('🍊🍌🍍'), false);
  assert.equal(hasTranslatableLetters('12345 !!!'), false);
  assert.equal(hasTranslatableLetters('   '), false);
  assert.equal(hasTranslatableLetters('Chào cả hội!'), true);
  assert.equal(hasTranslatableLetters('Halo teman'), true);
});

test('parseGoogleTranslateResponse joins multi-sentence segments and detects differing source text', () => {
  const payload = [
    [
      ['Hello everyone. ', 'Chào cả hội. ', null, null, 3],
      ['Let us farm chests!', 'Cùng cày rương nha!', null, null, 3],
    ],
    null,
    'vi',
  ];
  const res = parseGoogleTranslateResponse(payload, 'Chào cả hội. Cùng cày rương nha!', 'en');
  assert.ok(res);
  assert.equal(res.translated, 'Hello everyone. Let us farm chests!');
  assert.equal(res.srcLang, 'vi');
  assert.equal(res.same, false);
});

test('parseGoogleTranslateResponse marks same=true when source language matches target or text is unchanged', () => {
  const sameLangPayload = [[['Hello', 'Hello']], null, 'en'];
  const r1 = parseGoogleTranslateResponse(sameLangPayload, 'Hello', 'en');
  assert.ok(r1);
  assert.equal(r1.same, true);

  const identicalTextPayload = [[['OK bro', 'OK bro']], null, 'id'];
  const r2 = parseGoogleTranslateResponse(identicalTextPayload, 'ok bro', 'en');
  assert.ok(r2);
  assert.equal(r2.same, true);
});

test('chat translation cache stores and retrieves per target language cleanly', () => {
  clearChatTranslationCache();
  setCachedChatTranslation('en', 'Xin chào', {
    translated: 'Hello',
    srcLang: 'vi',
    same: false,
  });
  assert.equal(getCachedChatTranslation('en', 'Xin chào')?.translated, 'Hello');
  assert.equal(getCachedChatTranslation('id', 'Xin chào'), null);
});
