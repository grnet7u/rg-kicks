// Creates (or resets) the demo accounts on the LOCAL Supabase stack: one admin and two customers,
// each customer with one pending demo order. Run: npm.cmd run demo:users
// Passwords are written to .demo-accounts.local (git-ignored), never printed or committed.
import { execSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { DEMO_ADDRESSES } from '../src/features/orders/delivery.js';

const env = JSON.parse(execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }));
// Safety: the role key below can do anything, so only ever talk to a local stack.
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(env.API_URL)) throw new Error(`Refusing non-local Supabase URL: ${env.API_URL}`);

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(env.API_URL, env.SERVICE_ROLE_KEY, options);

const ACCOUNTS = [
  { email: 'admin@rgkicks.test', role: 'admin', full_name: 'Демо Админ', phone: '99000000' },
  { email: 'customer1@rgkicks.test', role: null, full_name: 'Демо Хэрэглэгч 1', phone: DEMO_ADDRESSES[0].phone, address: DEMO_ADDRESSES[0], buy: ['kobe-3-low-protro-orca', 42] },
  { email: 'customer2@rgkicks.test', role: null, full_name: 'Демо Хэрэглэгч 2', phone: DEMO_ADDRESSES[1].phone, address: DEMO_ADDRESSES[1], buy: ['kobe-11-elite-protro-black-metallic-gold', 43] },
];

const { data: listed, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
if (listError) throw listError;

const lines = ['# Local demo accounts (git-ignored, local stack only)', ''];
for (const a of ACCOUNTS) {
  const password = randomBytes(9).toString('base64url'); // new each run; see the file
  const app_metadata = a.role ? { role: a.role } : {};
  const existing = listed.users.find((u) => u.email === a.email);
  const { data, error } = existing
    ? await admin.auth.admin.updateUserById(existing.id, { password, app_metadata, email_confirm: true })
    : await admin.auth.admin.createUser({ email: a.email, password, app_metadata, email_confirm: true });
  if (error) throw error;
  const id = data.user.id;
  await admin.from('profiles').update({ full_name: a.full_name, phone: a.phone }).eq('id', id);

  // One pending order through the real checkout transaction (paid can only come from Bonum).
  if (a.buy) {
    const { count } = await admin.from('orders').select('id', { count: 'exact', head: true }).eq('user_id', id);
    if (!count) {
      const { data: v } = await admin.from('product_variants').select('id, product:products!inner(slug)')
        .eq('product.slug', a.buy[0]).eq('size_eu', a.buy[1]).single();
      const { error: e } = await admin.rpc('create_checkout', {
        p_user: id, p_request_key: randomUUID(), p_items: [{ variantId: v.id, qty: 1 }],
        p_district: a.address.district, p_address: a.address.address, p_phone: a.address.phone,
      });
      if (e) throw e;
    }
  }

  // Self-check: the account can sign in and has the expected role.
  const client = createClient(env.API_URL, env.ANON_KEY, options);
  const { data: session, error: signInError } = await client.auth.signInWithPassword({ email: a.email, password });
  if (signInError || (session.user.app_metadata.role ?? null) !== a.role) throw new Error(`Sign-in check failed for ${a.email}`);

  lines.push(`- ${a.role ?? 'customer'}: ${a.email} / ${password}`);
  console.log(`ok  ${a.role ?? 'customer'}  ${a.email}`);
}

writeFileSync('.demo-accounts.local', `${lines.join('\n')}\n`);
console.log('Passwords saved to .demo-accounts.local (git-ignored). Re-run to reset them.');
