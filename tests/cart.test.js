import assert from 'node:assert/strict';
import test from 'node:test';
import { addLine, deliveryFee, MAX_QTY, parseStoredCart, setQty, summarizeCart } from '../src/features/cart/cart.js';

test('delivery is free only strictly above 300,000 MNT', () => {
  assert.equal(deliveryFee(299_999), 10_000);
  assert.equal(deliveryFee(300_000), 10_000);
  assert.equal(deliveryFee(300_001), 0);
});

test('stored cart keeps only valid, unique lines', () => {
  assert.deepEqual(parseStoredCart('not json'), []);
  assert.deepEqual(parseStoredCart(null), []);
  assert.deepEqual(parseStoredCart('{"variantId":1}'), []);
  const raw = JSON.stringify([
    { variantId: 1, qty: 2, price: 1 }, { variantId: 1, qty: 5 }, { variantId: '2', qty: 1 },
    { variantId: 3, qty: 0 }, { variantId: 4, qty: 1.5 }, { variantId: 5, qty: 99 },
  ]);
  assert.deepEqual(parseStoredCart(raw), [{ variantId: 1, qty: 2 }, { variantId: 5, qty: MAX_QTY }]);
});

test('add merges, setQty caps and removes', () => {
  let lines = addLine([], 7);
  lines = addLine(lines, 7, 2);
  assert.deepEqual(lines, [{ variantId: 7, qty: 3 }]);
  assert.equal(setQty(lines, 7, 50)[0].qty, MAX_QTY);
  assert.deepEqual(setQty(lines, 7, 0), []);
});

test('summary uses DB prices and blocks checkout on missing or short stock', () => {
  const variant = (id, price, stock) => ({ id, stock, product: { price_mnt: price } });
  const ok = summarizeCart([{ variantId: 1, qty: 2 }], [variant(1, 150_000, 5)]);
  assert.deepEqual([ok.subtotal, ok.fee, ok.total, ok.canCheckout], [300_000, 10_000, 310_000, true]);

  const short = summarizeCart([{ variantId: 1, qty: 2 }, { variantId: 9, qty: 1 }], [variant(1, 200_000, 1)]);
  assert.equal(short.canCheckout, false);
  assert.equal(short.subtotal, 0);
  assert.equal(short.items[1].variant, null);

  assert.equal(summarizeCart([], []).fee, 0);
});

test('delivery details follow the same rules as create_checkout', async () => {
  const { validateDelivery } = await import('../src/features/orders/delivery.js');
  assert.deepEqual(validateDelivery({ district: 'Хан-Уул', address: '3-р хороо, 12 байр', phone: '99112233' }), {});
  assert.deepEqual(Object.keys(validateDelivery({ district: 'Дархан', address: 'abc', phone: '' })), ['district', 'address', 'phone']);
});

test('payment QR uses only an https Bonum URL; otherwise it is a labelled demo', async () => {
  const { qrTarget } = await import('../src/features/orders/payment.js');
  const order = 'http://localhost:5180/orders/7';
  assert.deepEqual(qrTarget({ follow_up_url: 'https://sandbox.bonum.mn/pay/abc' }, order), { text: 'https://sandbox.bonum.mn/pay/abc', demo: false });
  assert.deepEqual(qrTarget({ follow_up_url: 'http://evil.example' }, order), { text: order, demo: true });
  assert.deepEqual(qrTarget({ follow_up_url: null }, order), { text: order, demo: true });
  assert.deepEqual(qrTarget(undefined, order), { text: order, demo: true });
});

test('every demo address passes the delivery rules and is marked as demo', async () => {
  const { DEMO_ADDRESSES, validateDelivery } = await import('../src/features/orders/delivery.js');
  for (const d of DEMO_ADDRESSES) {
    assert.deepEqual(validateDelivery(d), {}, d.address);
    assert.match(d.address, /^Демо:/);
  }
});
