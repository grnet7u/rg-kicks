// Polling fallback for Botxon's one-shot webhook. The signed-in owner asks; the server asks Botxon.
// The browser never sends a status, so this cannot mark anything paid on its own word.
import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { botxonConfig, confirmPaid } from '../_shared/botxon.js';

const cors = {
  'Access-Control-Allow-Origin': '*', // auth is the bearer token, not cookies
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const botxon = botxonConfig(Deno.env);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '');
  const { data: auth, error: authError } = token ? await admin.auth.getUser(token) : { data: null, error: true };
  if (authError || !auth?.user) return json({ error: 'unauthorized' }, 401);

  const orderId = (await req.json().catch(() => null))?.orderId;
  if (!Number.isInteger(orderId)) return json({ error: 'bad_request' }, 400);

  // Only the order's owner can trigger a check.
  const { data: payment } = await admin.from('payments')
    .select('status, invoice_id, orders!inner(user_id)')
    .eq('order_id', orderId).eq('orders.user_id', auth.user.id)
    .order('id').limit(1).maybeSingle();
  if (!payment) return json({ error: 'not_found' }, 404);
  if (payment.status !== 'pending' || !payment.invoice_id || !botxon.key) return json({ status: payment.status });

  try {
    const result = await confirmPaid(admin, botxon, payment.invoice_id);
    return json({ status: result === 'paid' || result === 'already_paid' ? 'paid' : payment.status });
  } catch (e) {
    console.error('payment-status failed', e.message); // no customer data in logs
    return json({ error: 'provider_unavailable' }, 502);
  }
});
