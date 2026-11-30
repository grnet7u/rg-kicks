// Checkout transaction checks against the LOCAL Supabase stack (`npx supabase start`).
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { deliveryFee } from '../src/features/cart/cart.js';

function localStack() {
  try {
    const env = JSON.parse(execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }));
    return { url: env.API_URL, anon: env.ANON_KEY, service: env.SERVICE_ROLE_KEY };
  } catch {
    return null;
  }
}

const stack = localStack();
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const delivery = { p_district: 'Сүхбаатар', p_address: 'Test address 1', p_phone: '99112233' };

describe('checkout transaction on the local stack', { skip: !stack && 'local Supabase not running' }, () => {
  const service = stack && createClient(stack.url, stack.service, options);
  const users = [];
  let productId;
  const variant = {};

  async function makeUser() {
    const email = `checkout-${randomUUID()}@example.test`;
    const password = randomUUID();
    const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
    assert.ifError(error);
    const client = createClient(stack.url, stack.anon, options);
    assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
    users.push(data.user.id);
    return { id: data.user.id, client };
  }

  const checkout = (user, items, key = randomUUID(), extra = {}) => service.rpc('create_checkout', {
    p_user: user.id, p_request_key: key, p_items: items, ...delivery, ...extra,
  });
  const stockOf = async (id) => (await service.from('product_variants').select('stock').eq('id', id).single()).data.stock;
  const setStock = (id, stock) => service.from('product_variants').update({ stock }).eq('id', id);

  before(async () => {
    const { data: category } = await service.from('categories').select('id').limit(1).single();
    const { data, error } = await service.from('products').insert({
      category_id: category.id, slug: `checkout-test-${Date.now()}`, name: 'Checkout test', price_mnt: 150000, status: 'published',
    }).select('id').single();
    assert.ifError(error);
    productId = data.id;
    const { data: rows, error: e2 } = await service.from('product_variants').insert([
      { product_id: productId, sku: `CT-${productId}-41`, size_eu: 41, stock: 5 },
      { product_id: productId, sku: `CT-${productId}-42`, size_eu: 42, stock: 1 },
    ]).select('id, size_eu');
    assert.ifError(e2);
    variant.a = rows.find((r) => Number(r.size_eu) === 41).id;
    variant.last = rows.find((r) => Number(r.size_eu) === 42).id;
  });

  after(async () => {
    if (!service) return;
    const { data: orders } = await service.from('orders').select('id').in('user_id', users);
    const ids = (orders ?? []).map((o) => o.id);
    await service.from('payments').delete().in('order_id', ids);
    await service.from('orders').delete().in('id', ids);
    await service.from('products').delete().eq('id', productId);
    for (const id of users) await service.auth.admin.deleteUser(id);
  });

  test('SQL and JS delivery rules agree at the 300,000 boundary', async () => {
    for (const subtotal of [299_999, 300_000, 300_001]) {
      const { data } = await service.rpc('delivery_fee', { subtotal });
      assert.equal(data, deliveryFee(subtotal));
    }
  });

  test('browser roles cannot call create_checkout directly', async () => {
    const user = await makeUser();
    const args = { p_user: user.id, p_request_key: randomUUID(), p_items: [{ variantId: variant.a, qty: 1 }], ...delivery };
    const anon = createClient(stack.url, stack.anon, options);
    assert.ok((await anon.rpc('create_checkout', args)).error);
    assert.ok((await user.client.rpc('create_checkout', args)).error);
  });

  test('creates order, snapshots and payment from server prices; retry returns the same order', async () => {
    const user = await makeUser();
    const start = await stockOf(variant.a);
    const key = randomUUID();
    // Duplicate lines merge; 2 x 150,000 = 300,000 is not above the threshold, so delivery is charged.
    const items = [{ variantId: variant.a, qty: 1, price: 1 }, { variantId: variant.a, qty: 1 }];
    const first = await checkout(user, items, key);
    assert.ifError(first.error);
    const [row] = first.data;
    assert.equal(row.created, true);
    assert.equal(row.total_mnt, 310_000);
    assert.equal(await stockOf(variant.a), start - 2);

    const again = await checkout(user, items, key);
    assert.deepEqual(again.data[0], { ...row, created: false });
    assert.equal(await stockOf(variant.a), start - 2);

    const changed = await checkout(user, [{ variantId: variant.a, qty: 1 }], key);
    assert.match(changed.error.message, /request_key_reused/);

    // The customer reads their own order through RLS; line items keep the price snapshot.
    const { data: order } = await user.client.from('orders')
      .select('subtotal_mnt, delivery_fee_mnt, payment_status, order_items(quantity, unit_price_mnt), payments(status, amount_mnt)')
      .eq('id', row.order_id).single();
    assert.equal(order.subtotal_mnt, 300_000);
    assert.equal(order.delivery_fee_mnt, 10_000);
    assert.equal(order.payment_status, 'pending');
    assert.deepEqual(order.order_items, [{ quantity: 2, unit_price_mnt: 150_000 }]);
    assert.deepEqual(order.payments, [{ status: 'initiating', amount_mnt: 310_000 }]);

    const other = await makeUser();
    const { data: hidden } = await other.client.from('orders').select('id').eq('id', row.order_id);
    assert.deepEqual(hidden, []);
  });

  test('rejects bad input, unknown variants and short stock without changing stock', async () => {
    const user = await makeUser();
    await setStock(variant.a, 2);
    const cases = [
      [[{ variantId: variant.a, qty: 1 }], { p_district: 'Дархан' }, /bad_district/],
      [[{ variantId: variant.a, qty: 1 }], { p_phone: '123' }, /bad_phone/],
      [[{ variantId: variant.a, qty: 1 }], { p_address: ' ' }, /bad_address/],
      [[], {}, /bad_items/],
      [[{ variantId: variant.a, qty: 11 }], {}, /bad_items/],
      [[{ variantId: 999999999, qty: 1 }], {}, /variant_unavailable/],
      [[{ variantId: variant.a, qty: 3 }], {}, /insufficient_stock/],
    ];
    for (const [items, extra, expected] of cases) {
      const { error } = await checkout(user, items, randomUUID(), extra);
      assert.match(error?.message ?? '', expected);
    }
    assert.equal(await stockOf(variant.a), 2);
  });

  test('archived products cannot be bought', async () => {
    const user = await makeUser();
    await service.from('products').update({ status: 'archived' }).eq('id', productId);
    const { error } = await checkout(user, [{ variantId: variant.a, qty: 1 }]);
    await service.from('products').update({ status: 'published' }).eq('id', productId);
    assert.match(error?.message ?? '', /variant_unavailable/);
  });

  test('only one of two concurrent checkouts gets the last unit', async () => {
    await setStock(variant.last, 1);
    const [a, b] = [await makeUser(), await makeUser()];
    const results = await Promise.all([
      checkout(a, [{ variantId: variant.last, qty: 1 }]),
      checkout(b, [{ variantId: variant.last, qty: 1 }]),
    ]);
    assert.equal(results.filter((r) => !r.error).length, 1);
    assert.match(results.find((r) => r.error).error.message, /insufficient_stock/);
    assert.equal(await stockOf(variant.last), 0);
  });

  test('an order of only delivery-exempt items has no delivery fee', async () => {
    await setStock(variant.a, 5);
    await service.from('products').update({ delivery_exempt: true }).eq('id', productId);
    try {
      const user = await makeUser();
      const { data: [order], error } = await checkout(user, [{ variantId: variant.a, qty: 1 }]);
      assert.ifError(error);
      assert.equal(order.total_mnt, 150_000);
      const { data: saved } = await service.from('orders').select('delivery_fee_mnt, payments(amount_mnt)').eq('id', order.order_id).single();
      assert.deepEqual([saved.delivery_fee_mnt, saved.payments[0].amount_mnt], [0, 150_000]);
    } finally {
      await service.from('products').update({ delivery_exempt: false }).eq('id', productId);
    }
  });

  test('mark_payment_paid is server-only, checks amount and applies once', async () => {
    await setStock(variant.a, 5);
    const user = await makeUser();
    const { data: [order] } = await checkout(user, [{ variantId: variant.a, qty: 1 }]);
    const args = { p_ref: order.transaction_ref, p_invoice_id: `inv-${randomUUID()}`, p_amount: order.total_mnt };

    const denied = await user.client.rpc('mark_payment_paid', args);
    assert.equal(denied.error?.code, '42501');
    assert.equal((await service.rpc('mark_payment_paid', { ...args, p_amount: order.total_mnt - 1 })).data, 'amount_mismatch');
    assert.equal((await service.rpc('mark_payment_paid', { ...args, p_ref: 'RG0-unknown' })).data, 'unknown_ref');
    assert.equal((await service.rpc('mark_payment_paid', args)).data, 'paid');
    assert.equal((await service.rpc('mark_payment_paid', args)).data, 'already_paid');

    const { data: saved } = await service.from('orders').select('payment_status, payments(status, invoice_id)').eq('id', order.order_id).single();
    assert.equal(saved.payment_status, 'paid');
    assert.deepEqual(saved.payments, [{ status: 'paid', invoice_id: args.p_invoice_id }]);
  });

  test('only the owner cancels an unpaid order; stock comes back; paid orders stay', async () => {
    await setStock(variant.a, 5);
    const [owner, other] = [await makeUser(), await makeUser()];
    const { data: [order] } = await checkout(owner, [{ variantId: variant.a, qty: 2 }]);
    assert.equal(await stockOf(variant.a), 3);

    assert.equal((await other.client.rpc('cancel_order', { p_order: order.order_id })).data, 'not_found');
    assert.ok((await createClient(stack.url, stack.anon, options).rpc('cancel_order', { p_order: order.order_id })).error);
    assert.equal((await owner.client.rpc('cancel_order', { p_order: order.order_id })).data, 'cancelled');
    assert.equal(await stockOf(variant.a), 5);
    assert.equal((await owner.client.rpc('cancel_order', { p_order: order.order_id })).data, 'not_cancellable'); // no double restock
    assert.equal(await stockOf(variant.a), 5);
    const { data: saved } = await service.from('orders').select('payment_status, fulfillment_status, payments(status)').eq('id', order.order_id).single();
    assert.deepEqual([saved.payment_status, saved.fulfillment_status, saved.payments[0].status], ['failed', 'cancelled', 'failed']);

    const { data: [paid] } = await checkout(owner, [{ variantId: variant.a, qty: 1 }]);
    await service.rpc('mark_payment_paid', { p_ref: paid.transaction_ref, p_invoice_id: `inv-${randomUUID()}`, p_amount: paid.total_mnt });
    assert.equal((await owner.client.rpc('cancel_order', { p_order: paid.order_id })).data, 'already_paid');
    assert.equal(await stockOf(variant.a), 4);
  });

  // Needs `npx supabase functions serve` (or a stack that serves functions).
  test('checkout Edge Function requires a session and ignores client prices', async (t) => {
    const url = `${stack.url}/functions/v1/checkout`;
    const post = (body, token) => fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: stack.anon, ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body),
    });
    let anon;
    try { anon = await post({}); } catch { return t.skip('functions not served'); }
    if (anon.status === 404 || anon.status === 503) return t.skip('functions not served');
    assert.equal(anon.status, 401);

    await setStock(variant.a, 5);
    const user = await makeUser();
    const { data: { session } } = await user.client.auth.getSession();
    const body = {
      requestKey: randomUUID(), district: 'Хан-Уул', address: 'Test address 2', phone: '9911 2233',
      items: [{ variantId: variant.a, qty: 1, price_mnt: 1 }],
    };
    const first = await post(body, session.access_token);
    assert.equal(first.status, 200);
    const order = await first.json();
    assert.equal(order.totalMnt, 160_000);
    assert.equal(order.paymentUrl, null);

    const retry = await (await post(body, session.access_token)).json();
    assert.deepEqual(retry, { ...order, created: false });

    const bad = await post({ ...body, requestKey: randomUUID(), district: 'Дархан' }, session.access_token);
    assert.equal(bad.status, 400);
    assert.deepEqual(await bad.json(), { error: 'bad_district' });
  });
});
