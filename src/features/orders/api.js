import { supabase } from '../../lib/supabase.js';

// Throws { code } with the function's error code (e.g. insufficient_stock) or 'server_error'.
export async function createCheckout(body) {
  const { data, error } = await supabase.functions.invoke('checkout', { body });
  if (!error) return data;
  const code = await error.context?.json?.().then((b) => b.error, () => null);
  throw { code: code ?? 'server_error' };
}

// Asks the server to re-check the invoice with Botxon. Failures are ignored: the order refetch shows the truth.
export async function checkPayment(orderId) {
  await supabase.functions.invoke('payment-status', { body: { orderId } }).catch(() => null);
}

// RLS returns only the signed-in customer's orders (admins see all; this page is for customers).
export async function fetchMyOrders(userId) {
  const { data, error } = await supabase.from('orders')
    .select('id, created_at, total_mnt, payment_status, fulfillment_status, order_items(id, product_name, size_eu, quantity, variant:product_variants(product:products(slug, name, colors, height, category:categories(name_en), product_images(storage_path, alt, position)))))')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchOrder(id) {
  const { data, error } = await supabase.from('orders')
    .select('id, created_at, subtotal_mnt, delivery_fee_mnt, total_mnt, payment_status, fulfillment_status, district, address, phone, order_items(id, product_name, size_eu, quantity, unit_price_mnt, variant:product_variants(product:products(slug, name, colors, height, category:categories(name_en), product_images(storage_path, alt, position)))), payments(transaction_ref, status, follow_up_url, qr_text, bank_links, amount_mnt)')
    .eq('id', id)
    .order('id', { referencedTable: 'order_items' })
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Postgres checks the owner and that the order is unpaid; returns 'cancelled' or a reason code.
export async function cancelOrder(orderId) {
  const { data, error } = await supabase.rpc('cancel_order', { p_order: orderId });
  if (error) throw error;
  return data;
}
