// Botxon Gateway (QPay) helpers shared by the checkout, payment-status and webhook functions.
// Docs: https://botxon.chat/gateway/docs. Runs in Deno and in Node tests (web crypto + fetch only).

const encoder = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

// X-Botxon-Signature is "sha256=" + hex HMAC-SHA256 of the raw request body bytes.
export async function signBody(rawBody, secret) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = typeof rawBody === 'string' ? encoder.encode(rawBody) : rawBody;
  return `sha256=${hex(await crypto.subtle.sign('HMAC', key, bytes))}`;
}

export async function validSignature(rawBody, header, secret) {
  if (!secret || typeof header !== 'string') return false;
  const expected = await signBody(rawBody, secret);
  if (header.length !== expected.length) return false;
  let diff = 0; // constant-time: always compare every character
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ header.charCodeAt(i);
  return diff === 0;
}

// config = { url, key }. Throws botxon_<status> on a non-2xx answer.
export async function botxonRequest(config, path, body) {
  const res = await fetch(`${config.url}/api/gateway/v1${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${config.key}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(7000), // the webhook must answer Botxon within 8 s
  });
  if (!res.ok) throw new Error(`botxon_${res.status}`);
  return res.json();
}

// Botxon's GET /invoices/{id} is the source of truth. Only a "paid" answer reaches the database,
// which still checks our transaction reference, amount and currency.
export async function confirmPaid(admin, config, invoiceId) {
  const invoice = await botxonRequest(config, `/invoices/${encodeURIComponent(invoiceId)}`);
  if (invoice?.status !== 'paid') return invoice?.status ?? 'unknown';
  const { data, error } = await admin.rpc('mark_payment_paid', {
    p_ref: String(invoice.orderRef), p_invoice_id: String(invoice.id), p_amount: Math.round(Number(invoice.amount)),
  });
  if (error) throw new Error(`mark_payment_paid_${error.code}`);
  return data;
}

export const botxonConfig = (env) => ({ url: env.get('BOTXON_GATEWAY_URL') || 'https://botxon.chat', key: env.get('BOTXON_GATEWAY_KEY') });
