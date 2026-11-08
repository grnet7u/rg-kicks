import assert from 'node:assert/strict';
import test from 'node:test';
import { checkImage, imagePath, parseProduct, parseVariants, slugify } from '../src/features/admin/productForm.js';

const form = (fields) => new Map(Object.entries(fields));
const valid = { name: 'Nike Kobe 5 "Test"', slug: '', category_id: '2', price_mnt: '299000', status: 'draft', source_url: '' };

test('parseProduct accepts a valid form and builds the slug from the name', () => {
  const { values, errors } = parseProduct(form(valid));
  assert.deepEqual(errors, {});
  assert.equal(values.slug, 'nike-kobe-5-test');
  assert.equal(values.price_mnt, 299000);
  assert.equal(values.source_url, null);
});

test('parseProduct rejects the same values the database rejects', () => {
  const { errors } = parseProduct(form({ ...valid, name: ' ', slug: 'Bad Slug', price_mnt: '1.5', status: 'live', source_url: 'http://x' }));
  assert.deepEqual(Object.keys(errors).sort(), ['name', 'price_mnt', 'slug', 'source_url', 'status']);
  assert.ok(parseProduct(form({ ...valid, price_mnt: '0' })).errors.price_mnt);
});

test('parseVariants skips blank rows and rejects bad or duplicate sizes', () => {
  assert.deepEqual(parseVariants([{ id: 7, size: '42.5', stock: '3' }, { size: '', stock: '' }]).variants,
    [{ id: 7, size_eu: 42.5, stock: 3 }]);
  assert.equal(parseVariants([{ size: '42.3', stock: '1' }]).error, 'admin.err.size');
  assert.equal(parseVariants([{ size: '42', stock: '-1' }]).error, 'admin.err.stock');
  assert.equal(parseVariants([{ size: '42', stock: '1' }, { size: '42.0', stock: '2' }]).error, 'admin.err.duplicateSize');
});

test('checkImage enforces type and 5 MB before upload', () => {
  assert.equal(checkImage({ type: 'image/png', size: 1000 }), null);
  assert.equal(checkImage({ type: 'image/gif', size: 1000 }), 'admin.err.imageType');
  assert.equal(checkImage({ type: 'image/jpeg', size: 5 * 1024 * 1024 + 1 }), 'admin.err.imageSize');
});

test('imagePath matches the storage policy pattern', () => {
  const path = imagePath('kobe-6-protro', { type: 'image/jpeg' }, 123);
  assert.equal(path, 'products/kobe-6-protro/123.jpg');
  assert.match(path, /^products\/[a-z0-9-]+\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$/);
  assert.equal(slugify('  Kobe 9 Élite!! '), 'kobe-9-elite');
});
