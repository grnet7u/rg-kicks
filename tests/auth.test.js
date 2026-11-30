import assert from 'node:assert/strict';
import test from 'node:test';
import { errorKey, safeNext, validPhone } from '../src/features/auth/api.js';
import { messages } from '../src/i18n/messages.js';

test('safeNext only allows same-site paths', () => {
  assert.equal(safeNext('/shop?q=kobe'), '/shop?q=kobe');
  for (const bad of [null, '', 'https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)']) {
    assert.equal(safeNext(bad), '/account');
  }
});

test('validPhone matches the database rule', () => {
  assert.ok(validPhone(''));
  assert.ok(validPhone('99112233'));
  assert.ok(validPhone('+97699112233'));
  assert.ok(!validPhone('9911'));
  assert.ok(!validPhone('99-11-22-33'));
});

test('every auth error key has a message', () => {
  for (const code of ['invalid_credentials', 'unknown_thing', undefined]) {
    assert.ok(messages.mn[errorKey({ code })]);
  }
});

test('social sign-in offers Google, Apple and Facebook with messages in both languages', async () => {
  const { OAUTH_PROVIDERS } = await import('../src/features/auth/api.js');
  assert.deepEqual(OAUTH_PROVIDERS, ['google', 'apple', 'facebook']);
  for (const lang of ['mn', 'en']) {
    for (const key of ['auth.oauth.continue', 'auth.oauth.off', 'auth.or']) assert.ok(messages[lang][key], `${lang} ${key}`);
  }
});
