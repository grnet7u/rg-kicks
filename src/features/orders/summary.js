// Customer profile dashboard numbers from the customer's own orders (RLS returns only theirs).
// "Spent" counts paid orders only, i.e. payments confirmed by the server-verified Botxon (QPay) payment.
export function customerSummary(orders) {
  const live = orders.filter((o) => o.payment_status === 'pending' || o.payment_status === 'paid');
  return {
    orders: orders.length,
    awaiting: orders.filter((o) => o.payment_status === 'pending').length,
    spent: orders.filter((o) => o.payment_status === 'paid').reduce((s, o) => s + o.total_mnt, 0),
    pairs: live.reduce((s, o) => s + (o.order_items ?? []).reduce((n, i) => n + i.quantity, 0), 0),
    recent: orders.slice(0, 3), // fetchMyOrders already sorts newest first
  };
}

// "Бат Болд" -> "ББ", "" + "a@b.test" -> "A"
export function initials(name, email) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length ? words.slice(0, 2).map((w) => w[0]) : [email[0] ?? '?'];
  return letters.join('').toUpperCase();
}
