// RLS checks against the LOCAL Supabase stack (`npx supabase start`).
// Roles: visitor, customer A, customer B, admin. Skips when the local stack is not running.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { createClient } from '@supabase/supabase-js';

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

describe('RLS on the local stack', { skip: !stack && 'local Supabase not running' }, () => {
  const service = stack && createClient(stack.url, stack.service, options);
  const visitor = stack && createClient(stack.url, stack.anon, options);
  const users = {};
  let draftId;

  async function makeUser(name, appMetadata = {}) {
    const email = `rls-${name}-${randomUUID()}@example.test`;
    const password = randomUUID(); // throwaway, never stored
    const { data, error } = await service.auth.admin.createUser({
      email, password, email_confirm: true, app_metadata: appMetadata,
    });
    assert.ifError(error);
    const client = createClient(stack.url, stack.anon, options);
    assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
    return { id: data.user.id, client };
  }

  async function makeOrder(userId) {
    const { data, error } = await service.from('orders').insert({
      user_id: userId, request_key: randomUUID(), subtotal_mnt: 289000, delivery_fee_mnt: 10000,
      total_mnt: 299000, district: 'Сүхбаатар', address: 'Test address', phone: '99112233',
    }).select('id').single();
    assert.ifError(error);
    return data.id;
  }

  before(async () => {
    users.a = await makeUser('a');
    users.b = await makeUser('b');
    users.admin = await makeUser('admin', { role: 'admin' });
    users.a.orderId = await makeOrder(users.a.id);
    users.b.orderId = await makeOrder(users.b.id);
    const { data: category } = await service.from('categories').select('id').limit(1).single();
    const { data, error } = await service.from('products').insert({
      category_id: category.id, slug: `draft-${Date.now()}`, name: 'Draft', price_mnt: 1000,
    }).select('id').single();
    assert.ifError(error);
    draftId = data.id;
  });

  after(async () => {
    if (!service) return;
    await service.from('products').delete().eq('id', draftId);
    for (const user of Object.values(users)) {
      await service.from('orders').delete().eq('user_id', user.id);
      await service.auth.admin.deleteUser(user.id);
    }
  });

  test('visitor reads published catalog only and cannot write it', async () => {
    const { data } = await visitor.from('products').select('id, status');
    assert.ok(data.length >= 8);
    assert.ok(data.every((p) => p.status === 'published'));
    const { data: variants } = await visitor.from('product_variants').select('id').limit(1);
    assert.equal(variants.length, 1);
    // RLS turns a denied update into "0 rows", so check the price did not change.
    await visitor.from('products').update({ price_mnt: 1 }).eq('slug', 'kobe-6-protro');
    const { data: kobe6 } = await visitor.from('products').select('price_mnt').eq('slug', 'kobe-6-protro').single();
    assert.notEqual(kobe6.price_mnt, 1);
    // Visitors have no grant on orders at all (explicit_api_grants), not just zero rows.
    assert.equal((await visitor.from('orders').select('id')).error?.code, '42501');
    assert.equal((await visitor.from('profiles').select('id')).error?.code, '42501');
  });

  test('customer cannot write catalog, orders or payments', async () => {
    const db = users.a.client;
    const insert = await db.from('products').insert({ category_id: 1, slug: 'hack', name: 'x', price_mnt: 1 });
    assert.equal(insert.error?.code, '42501');
    const order = await db.from('orders').insert({
      user_id: users.a.id, request_key: randomUUID(), subtotal_mnt: 1, delivery_fee_mnt: 0,
      total_mnt: 1, district: 'x', address: 'x', phone: '99112233',
    });
    assert.equal(order.error?.code, '42501');
    const paid = await db.from('orders').update({ payment_status: 'paid' }).eq('id', users.a.orderId);
    assert.equal(paid.error?.code, '42501');
  });

  test('customer sees only own orders and profile', async () => {
    const db = users.a.client;
    const { data: orders } = await db.from('orders').select('id');
    assert.deepEqual(orders.map((o) => o.id), [users.a.orderId]);
    const { data: other } = await db.from('orders').select('id').eq('id', users.b.orderId);
    assert.equal(other.length, 0);
    const { data: profiles } = await db.from('profiles').select('id');
    assert.deepEqual(profiles.map((p) => p.id), [users.a.id]);
  });

  test('customer edits own safe profile fields only', async () => {
    const db = users.a.client;
    const own = await db.from('profiles').update({ full_name: 'Бат' }).eq('id', users.a.id).select();
    assert.equal(own.data[0].full_name, 'Бат');
    const other = await db.from('profiles').update({ full_name: 'x' }).eq('id', users.b.id).select();
    assert.equal(other.data.length, 0);
    const id = await db.from('profiles').update({ id: users.b.id }).eq('id', users.a.id);
    assert.equal(id.error?.code, '42501');
  });

  test('ratings are public to read and admin-only to write', async () => {
    const { data } = await visitor.from('product_ratings').select('product_id, traction, source_label');
    assert.ok(data.length >= 8);
    assert.ok(data.every((r) => r.source_label === 'demo'));
    const target = data[0].product_id;
    await users.a.client.from('product_ratings').update({ traction: 1 }).eq('product_id', target);
    const { data: after } = await visitor.from('product_ratings').select('traction').eq('product_id', target).single();
    assert.notEqual(after.traction, 1);
    const own = await users.admin.client.from('product_ratings').update({ traction: data[0].traction }).eq('product_id', target).select();
    assert.equal(own.data.length, 1);
  });

  test('only admin lists customers with emails', async () => {
    const { data, error } = await users.admin.client.rpc('admin_customers');
    assert.ifError(error);
    const a = data.find((c) => c.id === users.a.id);
    assert.match(a.email, /@example\.test$/);
    assert.equal(a.order_count, 1);
    assert.equal(a.paid_total_mnt, 0); // the test order is pending, so no revenue
    assert.equal(data.find((c) => c.id === users.admin.id).role, 'admin');
    assert.equal((await users.a.client.rpc('admin_customers')).error?.code, '42501');
    assert.ok((await visitor.rpc('admin_customers')).error);
  });

  test('admin reads all orders and runs product CRUD', async () => {
    const db = users.admin.client;
    const { data: orders } = await db.from('orders').select('id').in('id', [users.a.orderId, users.b.orderId]);
    assert.equal(orders.length, 2);
    const { data: draft } = await db.from('products').select('id').eq('id', draftId);
    assert.equal(draft.length, 1);
    const updated = await db.from('products').update({ price_mnt: 2000 }).eq('id', draftId).select();
    assert.equal(updated.data[0].price_mnt, 2000);
    const deleted = await db.from('products').delete().eq('id', draftId).select('id');
    assert.equal(deleted.data.length, 1);
  });

  test('only admin uploads allowed images to product storage', async () => {
    const png = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
    const path = `products/rls-test/${randomUUID()}.png`;
    const denied = await users.a.client.storage.from('product-images').upload(path, png);
    assert.ok(denied.error);
    const allowed = await users.admin.client.storage.from('product-images').upload(path, png);
    assert.ifError(allowed.error);
    const text = new Blob(['x'], { type: 'text/plain' });
    const wrongType = await users.admin.client.storage.from('product-images').upload(`products/rls-test/${randomUUID()}.png`, text);
    assert.ok(wrongType.error);

    // remove() reports what it deleted; an empty list means the file was silently kept.
    const customerRemove = await users.a.client.storage.from('product-images').remove([path]);
    assert.deepEqual(customerRemove.data ?? [], []);
    const adminRemove = await users.admin.client.storage.from('product-images').remove([path]);
    assert.ifError(adminRemove.error);
    assert.equal(adminRemove.data.length, 1);
  });
});
