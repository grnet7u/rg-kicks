import assert from 'node:assert/strict';
import test from 'node:test';
import { dashboardStats } from '../src/features/admin/stats.js';

const item = (name, quantity, price) => ({ product_name: name, quantity, unit_price_mnt: price });
const order = (status, total, created_at, items, fee = 0) => ({ payment_status: status, total_mnt: total, delivery_fee_mnt: fee, created_at, order_items: items });
const now = new Date('2026-11-09T12:00:00Z');

const data = {
  orders: [
    order('paid', 310000, '2026-11-09T03:00:00Z', [item('Kobe 6', 1, 300000)], 10000),
    order('paid', 600000, '2026-11-08T03:00:00Z', [item('Kobe 6', 2, 300000)]),
    order('pending', 289000, '2026-11-09T05:00:00Z', [item('Grinch', 1, 279000)], 10000),
    order('failed', 999000, '2026-11-09T06:00:00Z', [item('Kobe 11', 3, 333000)]),
  ],
  inventory: [
    { stock: 3, product: { price_mnt: 100000, status: 'published' } },
    { stock: 1, product: { price_mnt: 200000, status: 'published' } },
    { stock: 0, product: { price_mnt: 200000, status: 'archived' } },
  ],
  customers: [
    { role: 'customer', created_at: '2026-11-08T00:00:00Z' },
    { role: 'customer', created_at: '2026-10-01T00:00:00Z' },
    { role: 'admin', created_at: '2026-11-08T00:00:00Z' },
  ],
};

test('revenue counts paid orders only; failed orders are ignored everywhere', () => {
  const s = dashboardStats(data, now);
  assert.equal(s.paidRevenue, 910000);
  assert.equal(s.averagePaidOrder, 455000);
  assert.equal(s.deliveryFeesPaid, 10000);
  assert.equal(s.pendingValue, 289000);
  assert.deepEqual(s.statusCounts, { pending: 1, paid: 2, failed: 1, expired: 0 });
  assert.equal(s.unitsInOrders, 4); // 3 Kobe 6 + 1 Grinch, not the failed Kobe 11
  assert.deepEqual(s.topProducts.map((p) => [p.name, p.units]), [['Kobe 6', 3], ['Grinch', 1]]);
});

test('daily series covers every day, including empty ones', () => {
  const s = dashboardStats(data, now, 3);
  assert.deepEqual(s.series.map((d) => [d.day, d.value, d.count]), [
    ['2026-11-07', 0, 0], ['2026-11-08', 600000, 1], ['2026-11-09', 599000, 2],
  ]);
});

test('customers exclude admins; stock value and low stock use published items', () => {
  const s = dashboardStats(data, now);
  assert.deepEqual([s.customers, s.newCustomers], [2, 1]);
  assert.deepEqual([s.stockUnits, s.stockValue, s.lowStock], [4, 500000, 1]);
});

test('empty store gives zeros, not NaN', () => {
  const s = dashboardStats({ orders: [], inventory: [], customers: [] }, now);
  assert.equal(s.averagePaidOrder, 0);
  assert.ok(s.series.every((d) => d.value === 0));
});
