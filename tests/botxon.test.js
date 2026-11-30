// Local signed fixture for the Botxon webhook signature check. This is NOT a Botxon-delivered webhook.
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { signBody, validSignature } from '../supabase/functions/_shared/botxon.js';

const secret = 'whsec_test_fixture';
const body = '{"event":"invoice.paid","invoiceId":"inv_1","orderRef":"RG1-abc","amount":160000}';
const header = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;

test('signature matches Node HMAC-SHA256 over the raw body', async () => {
  assert.equal(await signBody(body, secret), header);
  assert.equal(await validSignature(new TextEncoder().encode(body), header, secret), true);
});

test('rejects a changed body, wrong secret, missing header or missing secret', async () => {
  assert.equal(await validSignature(body.replace('160000', '1'), header, secret), false);
  assert.equal(await validSignature(body, header, 'whsec_other'), false);
  assert.equal(await validSignature(body, null, secret), false);
  assert.equal(await validSignature(body, header.slice(0, -1), secret), false);
  assert.equal(await validSignature(body, header, undefined), false);
});
