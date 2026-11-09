import assert from 'node:assert/strict';
import test from 'node:test';
import { inStockSizes, TOPICS, topicReply } from '../src/features/chat/replies.js';

const p = (name, slug, price, sizes, extra = {}) => ({
  name, slug, price_mnt: price, compare_at_mnt: null, height: 'low',
  product_variants: sizes.map(([size_eu, stock]) => ({ size_eu, stock })), ...extra,
});
const catalog = [
  p('Kobe 6', 'kobe-6', 349000, [[43, 1], [41, 2], [42, 0]]),
  p('Grinch', 'grinch', 289000, [[40, 1]]),
  p('Orca', 'orca', 279000, [[44, 3]], { compare_at_mnt: 299000 }),
  p('Kobe 11', 'k11', 389000, [[43, 1]], { height: 'high' }),
  p('AF1', 'af1', 300000, [[42, 1]], { height: 'mid' }),
];
const slugs = (r) => r.links.map((l) => l.to.replace('/product/', ''));

test('sizes list only in-stock sizes, sorted', () => {
  assert.deepEqual(inStockSizes(catalog[0]), [41, 43]);
});

test('delivery answer states the 300,000 rule and the fee', () => {
  assert.match(topicReply('delivery', 'mn', catalog).text, /300,000 ₮.*10,000 ₮/);
  assert.match(topicReply('delivery', 'en', catalog).text, /more than 300,000 ₮/);
});

test('budget picks are at or under 300,000, cheapest first', () => {
  assert.deepEqual(slugs(topicReply('budget', 'en', catalog)), ['orca', 'grinch', 'af1']);
});

test('sale and height answers link real products', () => {
  assert.deepEqual(slugs(topicReply('sale', 'en', catalog)), ['orca']);
  assert.deepEqual(slugs(topicReply('high', 'mn', catalog)), ['k11', 'af1']);
  assert.match(topicReply('sale', 'en', []).text, /Nothing/);
});

test('every topic answers in both languages and payment warns about secrets', () => {
  for (const lang of ['mn', 'en']) for (const topic of TOPICS) assert.ok(topicReply(topic, lang, catalog).text.length > 10);
  assert.match(topicReply('payment', 'en', catalog).text, /don't share/);
});
