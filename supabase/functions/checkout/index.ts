// Browser-facing checkout. Authenticates the caller, then lets the create_checkout SQL
// transaction price, reserve and save the order. Plain JavaScript in a .ts file (Deno default).
import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { botxonConfig, botxonRequest } from '../_shared/botxon.js';

const cors = {
  'Access-Control-Allow-Origin': '*', // auth is the bearer token, not cookies
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Error codes raised by create_checkout that the customer can fix.
const CLIENT_ERRORS = {
  bad_request: 400, bad_district: 400, bad_address: 400, bad_phone: 400, bad_items: 400,
  variant_unavailable: 409, insufficient_stock: 409, request_key_reused: 409,
};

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

  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const { requestKey, items, district, address, phone } = body ?? {};
  if (typeof requestKey !== 'string' || !/^[0-9a-f-]{36}$/i.test(requestKey) || !Array.isArray(items)) {
    return json({ error: 'bad_request' }, 400);
  }

  // Only IDs and quantities go to the database; any client price is dropped here.
  const { data, error } = await admin.rpc('create_checkout', {
    p_user: auth.user.id,
    p_request_key: requestKey,
    p_items: items.map((i) => ({ variantId: i?.variantId, qty: i?.qty })),
    p_district: district,
    p_address: address,
    p_phone: typeof phone === 'string' ? phone.replace(/\s/g, '') : phone,
  });
  if (error) {
    const code = Object.keys(CLIENT_ERRORS).find((c) => error.message?.includes(c));
    if (code) return json({ error: code }, CLIENT_ERRORS[code]);
    console.error('create_checkout failed', error.code); // no customer data in logs
    return json({ error: 'server_error' }, 500);
  }

  const [order] = data;
  const paymentUrl = await ensureInvoice(order);
  return json({ orderId: order.order_id, totalMnt: order.total_mnt, created: order.created, paymentUrl });
});

// Creates the Botxon (QPay) invoice outside the order transaction, at most once per payment.
async function ensureInvoice(order) {
  if (!botxon.key) return null; // keys not configured: the order stays 'awaiting payment'
  // Only one request wins initiating → pending, so retries never open a second invoice.
  const { data: claimed } = await admin.from('payments').update({ status: 'pending' })
    .eq('transaction_ref', order.transaction_ref).eq('status', 'initiating').is('invoice_id', null)
    .select('id').maybeSingle();
  if (!claimed) {
    const { data: existing } = await admin.from('payments').select('follow_up_url').eq('transaction_ref', order.transaction_ref).maybeSingle();
    return existing?.follow_up_url ?? null;
  }
  try {
    const invoice = await botxonRequest(botxon, '/invoices', {
      amount: order.total_mnt, orderRef: order.transaction_ref, description: `R&G kicks #${order.order_id}`,
    });
    // Live Botxon answers shortUrl: null, so the QR text (what bank apps scan) is the required part.
    const qrText = typeof invoice?.qrText === 'string' && invoice.qrText.trim() && invoice.qrText.length <= 2000 ? invoice.qrText : null;
    const shortUrl = /^https:\/\/\S+$/.test(invoice?.shortUrl ?? '') ? invoice.shortUrl : null;
    if (!invoice?.id || !qrText) throw new Error('botxon_bad_response');
    // Links are filtered again when rendered (safeBankLinks); here only the shape is kept.
    const bankLinks = (Array.isArray(invoice.urls) ? invoice.urls : []).slice(0, 30)
      .filter((u) => typeof u?.link === 'string')
      .map((u) => ({ name: String(u.name ?? '').slice(0, 80), logo: String(u.logo ?? ''), link: u.link }));
    await admin.from('payments').update({
      invoice_id: String(invoice.id), follow_up_url: shortUrl, bank_links: bankLinks, qr_text: qrText,
    }).eq('id', claimed.id);
    return shortUrl;
  } catch (e) {
    // shortcut: if Botxon created the invoice but the answer was lost, a retry opens a second one.
    // Payment still matches by orderRef + amount, so either invoice settles the order.
    console.error('botxon invoice failed', e.message);
    await admin.from('payments').update({ status: 'initiating' }).eq('id', claimed.id);
    return null;
  }
}
