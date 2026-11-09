import assert from 'node:assert/strict';
import test from 'node:test';
import { activeFilters, clearFilters, facetOptions, formatMnt, pageRange, parseFilters, priceFilter, safeSearchText, sortColumns, toggleFilter } from '../src/features/catalog/filters.js';
import { messages } from '../src/i18n/messages.js';

test('parseFilters keeps valid values and drops bad ones', () => {
  const f = parseFilters(new URLSearchParams('q=%20kobe%206%20&sort=evil&page=-2&color=red&color=red&color=neon&height=high&size=42.5&size=42.3&price=to-250k&price=cheap&collection=kobe-6&collection=Bad!&sale=sale&brand=Nike&athlete=Kobe%20Bryant&gender=men'));
  assert.equal(f.q, 'kobe 6');
  assert.equal(f.sort, 'newest');
  assert.equal(f.page, 1);
  assert.deepEqual(f.color, ['red']);
  assert.deepEqual(f.height, ['high']);
  assert.deepEqual(f.size, ['42.5']);
  assert.deepEqual(f.price, ['to-250k']);
  assert.deepEqual(f.collection, ['kobe-6']);
  assert.deepEqual([f.sale, f.brand, f.athlete, f.gender], [['sale'], ['Nike'], ['Kobe Bryant'], ['men']]);
  assert.equal(parseFilters(new URLSearchParams('page=3')).page, 3);
});

test('toggleFilter adds and removes one value and resets the page; clear keeps search and sort', () => {
  let p = toggleFilter(new URLSearchParams('q=kobe&sort=name&page=2&height=low'), 'height', 'high');
  assert.deepEqual(p.getAll('height'), ['low', 'high']);
  assert.equal(p.get('page'), null);
  p = toggleFilter(p, 'height', 'low');
  assert.deepEqual(p.getAll('height'), ['high']);
  assert.equal(clearFilters(new URLSearchParams('q=kobe&sort=name&height=high&size=43')).toString(), 'q=kobe&sort=name');
  assert.deepEqual(activeFilters(parseFilters(new URLSearchParams('size=43&height=high'))),
    [{ facet: 'size', value: '43' }, { facet: 'height', value: 'high' }]);
});

test('price buckets become one PostgREST or-expression', () => {
  assert.equal(priceFilter(['to-250k', 'over-350k']), 'and(price_mnt.gte.0,price_mnt.lte.250000),price_mnt.gte.350001');
});

test('facetOptions lists only values present in the catalog, in a fixed order', () => {
  const rows = [
    { gender: 'men', height: 'low', brand: 'Nike', athlete: 'Kobe Bryant', colors: ['white', 'black'], price_mnt: 279000, compare_at_mnt: 299000,
      category: { slug: 'kobe-3' }, product_variants: [{ size_eu: 42.5, stock: 1 }, { size_eu: 45, stock: 0 }] },
    { gender: 'men', height: 'high', brand: 'Nike', athlete: 'Kobe Bryant', colors: [], price_mnt: 389000, compare_at_mnt: null,
      category: { slug: 'kobe-11' }, product_variants: [{ size_eu: 40, stock: 2 }] },
  ];
  const o = facetOptions(rows);
  assert.deepEqual(o.color, ['black', 'white']);
  assert.deepEqual(o.size, ['40', '42.5']); // sold-out 45 is not offered
  assert.deepEqual(o.price, ['250k-300k', 'over-350k']);
  assert.deepEqual(o.collection, ['kobe-3', 'kobe-11']);
  assert.deepEqual([o.sale, o.gender, o.height], [['sale'], ['men'], ['low', 'mid', 'high']]);
});

test('every sort ends with id so pagination is stable', () => {
  for (const sort of ['newest', 'price-asc', 'price-desc', 'name']) {
    assert.equal(sortColumns(sort).at(-1)[0], 'id');
  }
});

test('pageRange and search text are safe for PostgREST', () => {
  assert.deepEqual(pageRange(1), [0, 5]);
  assert.deepEqual(pageRange(2), [6, 11]);
  assert.equal(safeSearchText('kobe%,name.eq.x)'), 'kobe  name.eq.x');
});

test('formatMnt shows integer tugriks', () => {
  assert.equal(formatMnt(289000), '289,000 ₮');
});

test('MN and EN dictionaries have the same keys', () => {
  assert.deepEqual(Object.keys(messages.mn).sort(), Object.keys(messages.en).sort());
});

test('home sections pick the top-rated hero, sale items, heights and collections', async () => {
  const { homeSections } = await import('../src/features/catalog/home.js');
  const r = (n) => ({ traction: n, cushion: n, support: n, aesthetics: n, technology: n });
  const p = (slug, cat, height, price, rating, extra = {}) => ({
    slug, category: { slug: cat, name_en: cat }, height, price_mnt: price, rating, compare_at_mnt: null,
    product_variants: [{ size_eu: 40 }, { size_eu: 45 }], ...extra,
  });
  const s = homeSections([
    p('a', 'kobe-3', 'low', 279000, r(7), { compare_at_mnt: 299000 }),
    p('b', 'kobe-11', 'high', 389000, r(9)),
    p('c', 'kobe-3', 'low', 269000, null),
  ]);
  assert.equal(s.hero.slug, 'b');
  assert.deepEqual(s.topRated.map((x) => x.slug), ['b', 'a']); // unrated products are left out
  assert.deepEqual(s.onSale.map((x) => x.slug), ['a']);
  assert.deepEqual(s.heights.map((h) => [h.height, h.count]), [['low', 2], ['mid', 0], ['high', 1]]);
  assert.deepEqual(s.collections.map((c) => [c.slug, c.count]), [['kobe-3', 2], ['kobe-11', 1]]);
  assert.deepEqual(s.sizeRange, [40, 45]);
  assert.equal(homeSections([]).hero, null);
});
