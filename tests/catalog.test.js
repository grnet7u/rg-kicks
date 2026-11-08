import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMnt, pageRange, parseFilters, safeSearchText, sortColumns } from '../src/features/catalog/filters.js';
import { messages } from '../src/i18n/messages.js';

test('parseFilters keeps valid values and drops bad ones', () => {
  const f = parseFilters(new URLSearchParams('q=%20kobe%206%20&category=kobe-6&min=100000&max=abc&sort=evil&page=-2'));
  assert.deepEqual(f, { q: 'kobe 6', category: 'kobe-6', minPrice: 100000, maxPrice: null, sort: 'newest', page: 1 });
  assert.equal(parseFilters(new URLSearchParams('min=0')).minPrice, 0);
  assert.equal(parseFilters(new URLSearchParams('page=3')).page, 3);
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
