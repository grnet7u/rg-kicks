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

test('delivery-exempt demo items: no fee alone, normal fee when mixed with shipped items', () => {
  const variant = (id, price, exempt) => ({ id, stock: 5, product: { price_mnt: price, delivery_exempt: exempt } });
  const alone = summarizeCart([{ variantId: 1, qty: 1 }], [variant(1, 1_000, true)]);
  assert.deepEqual([alone.subtotal, alone.fee, alone.total], [1_000, 0, 1_000]);
  const mixed = summarizeCart([{ variantId: 1, qty: 1 }, { variantId: 2, qty: 1 }], [variant(1, 1_000, true), variant(2, 150_000, false)]);
  assert.deepEqual([mixed.subtotal, mixed.fee], [151_000, 10_000]);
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
  // Botxon qrText is what bank apps scan, so it beats the short URL.
  assert.deepEqual(qrTarget({ qr_text: '0002010102121531...', follow_up_url: 'https://s.qpay.mn/x' }, order), { text: '0002010102121531...', demo: false });
  assert.deepEqual(qrTarget({ qr_text: '  ', follow_up_url: 'https://s.qpay.mn/x' }, order), { text: 'https://s.qpay.mn/x', demo: false });
});

test('bank deeplinks: app schemes kept, script schemes and non-https logos dropped', async () => {
  const { safeBankLinks } = await import('../src/features/orders/payment.js');
  assert.deepEqual(safeBankLinks([
    { name: 'Khan bank', logo: 'https://qpay.mn/khan.png', link: 'khanbank://q?qPay_QRcode=abc' },
    { name: 'Web', logo: 'http://insecure/logo.png', link: 'https://s.qpay.mn/x' },
    { name: 'Bad', logo: '', link: 'javascript:alert(1)' },
    { name: 'Bad2', link: ' JavaScript:alert(1)' },
    { name: 'Data', link: 'data:text/html,hi' },
    { name: '', link: 'tdbbank://q' },
    { name: 'NoLink' },
  ]), [
    { name: 'Khan bank', link: 'khanbank://q?qPay_QRcode=abc', logo: 'https://qpay.mn/khan.png' },
    { name: 'Web', link: 'https://s.qpay.mn/x', logo: null },
  ]);
  assert.deepEqual(safeBankLinks(null), []);
});

test('every demo address passes the delivery rules and is marked as demo', async () => {
  const { DEMO_ADDRESSES, validateDelivery } = await import('../src/features/orders/delivery.js');
  for (const d of DEMO_ADDRESSES) {
    assert.deepEqual(validateDelivery(d), {}, d.address);
    assert.match(d.address, /^Демо:/);
  }
});

test('profile summary: spent counts paid only, pairs skip failed orders', async () => {
  const { customerSummary, initials } = await import('../src/features/orders/summary.js');
  const o = (payment_status, total_mnt, qty) => ({ payment_status, total_mnt, order_items: [{ quantity: qty }] });
  const s = customerSummary([o('pending', 299000, 1), o('paid', 668000, 2), o('failed', 389000, 1), o('paid', 100000, 1)]);
  assert.deepEqual([s.orders, s.awaiting, s.spent, s.pairs, s.recent.length], [4, 1, 768000, 4, 3]);
  assert.deepEqual(customerSummary([]), { orders: 0, awaiting: 0, spent: 0, pairs: 0, recent: [] });
  assert.equal(initials('Демо Хэрэглэгч 1', 'x@y.test'), 'ДХ');
  assert.equal(initials('  ', 'bat@y.test'), 'B');
});

test('addableQty caps by stock and the 10-per-line limit, minus what is already in the cart', async () => {
  const { addableQty } = await import('../src/features/cart/cart.js');
  assert.equal(addableQty(5), 5);
  assert.equal(addableQty(5, 2), 3);
  assert.equal(addableQty(5, 5), 0);
  assert.equal(addableQty(50, 4), 6); // MAX_QTY 10
  assert.equal(addableQty(0), 0);
  assert.equal(addableQty(2, 3), 0);  // never negative
});

test('wishlist keeps valid unique slugs and toggles newest first', async () => {
  const { MAX_WISHLIST, parseStoredWishlist, toggleSlug } = await import('../src/features/wishlist/wishlist.js');
  assert.deepEqual(parseStoredWishlist('["kobe-6-protro","kobe-6-protro","Bad Slug",7,"kobe-8"]'), ['kobe-6-protro', 'kobe-8']);
  for (const bad of ['not json', '{"a":1}', null]) assert.deepEqual(parseStoredWishlist(bad), []);
  assert.deepEqual(toggleSlug(['a'], 'b'), ['b', 'a']);
  assert.deepEqual(toggleSlug(['b', 'a'], 'b'), ['a']);
  const full = Array.from({ length: MAX_WISHLIST }, (_, i) => `s${i}`);
  assert.equal(toggleSlug(full, 'new').length, MAX_WISHLIST);
});
