// Admin dashboard numbers, computed from rows the admin can already read. Kept out of JSX for tests.
// Revenue counts only orders whose payment is 'paid' (set solely by the server-verified Botxon (QPay) payment).

const LIVE = ['pending', 'paid']; // failed/expired orders released their stock and money
const dayKey = (date) => date.toISOString().slice(0, 10);

export function dashboardStats({ orders, inventory, customers }, now = new Date(), days = 14) {
  const paid = orders.filter((o) => o.payment_status === 'paid');
  const pending = orders.filter((o) => o.payment_status === 'pending');
  const live = orders.filter((o) => LIVE.includes(o.payment_status));
  const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);

  // Units and value per product across live orders.
  const byProduct = new Map();
  for (const o of live) {
    for (const i of o.order_items) {
      const row = byProduct.get(i.product_name) ?? { name: i.product_name, units: 0, value: 0 };
      row.units += i.quantity;
      row.value += i.quantity * i.unit_price_mnt;
      byProduct.set(i.product_name, row);
    }
  }

  // Order value placed per day (live orders), oldest first, including empty days.
  const series = [];
  for (let d = days - 1; d >= 0; d--) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - d));
    series.push({ day: dayKey(date), value: 0, count: 0 });
  }
  const index = new Map(series.map((s) => [s.day, s]));
  for (const o of live) {
    const slot = index.get(dayKey(new Date(o.created_at)));
    if (slot) { slot.value += o.total_mnt; slot.count += 1; }
  }

  const weekAgo = now.getTime() - 7 * 24 * 3600 * 1000;
  const shoppers = customers.filter((c) => c.role !== 'admin');
  return {
    paidRevenue: sum(paid, (o) => o.total_mnt),
    paidCount: paid.length,
    averagePaidOrder: paid.length ? Math.round(sum(paid, (o) => o.total_mnt) / paid.length) : 0,
    deliveryFeesPaid: sum(paid, (o) => o.delivery_fee_mnt ?? 0),
    pendingValue: sum(pending, (o) => o.total_mnt),
    pendingCount: pending.length,
    statusCounts: Object.fromEntries(['pending', 'paid', 'failed', 'expired'].map((s) => [s, orders.filter((o) => o.payment_status === s).length])),
    unitsInOrders: sum([...byProduct.values()], (r) => r.units),
    topProducts: [...byProduct.values()].sort((a, b) => b.units - a.units || b.value - a.value).slice(0, 5),
    customers: shoppers.length,
    newCustomers: shoppers.filter((c) => new Date(c.created_at).getTime() >= weekAgo).length,
    stockUnits: sum(inventory, (v) => v.stock),
    stockValue: sum(inventory, (v) => v.stock * v.product.price_mnt),
    lowStock: inventory.filter((v) => v.stock <= 1 && v.product.status === 'published').length,
    series,
  };
}
