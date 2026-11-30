// Botxon (QPay) webhook receiver. No Supabase JWT (see config.toml); the HMAC signature is the auth.
// Botxon sends each event once without retries, so payment-status is the polling fallback.
import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { botxonConfig, confirmPaid, validSignature } from '../_shared/botxon.js';

const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const botxon = botxonConfig(Deno.env);
const reply = (status, body = { ok: status < 300 }) => Response.json(body, { status });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405);
  const raw = new Uint8Array(await req.arrayBuffer()); // verify the exact bytes before parsing
  if (!(await validSignature(raw, req.headers.get('x-botxon-signature'), Deno.env.get('BOTXON_WEBHOOK_SECRET')))) {
    return reply(401);
  }
  let event;
  try { event = JSON.parse(new TextDecoder().decode(raw)); } catch { return reply(400); }
  if (event?.event !== 'invoice.paid' || !event.invoiceId) return reply(200, { ok: true, ignored: true });

  try {
    // Re-read the invoice from Botxon so the signed body alone never marks an order paid.
    const result = await confirmPaid(admin, botxon, event.invoiceId);
    if (result !== 'paid' && result !== 'already_paid') console.error('botxon webhook not applied', result);
    return reply(200, { ok: true, result });
  } catch (e) {
    console.error('botxon webhook failed', e.message); // no customer data in logs
    return reply(500);
  }
});
