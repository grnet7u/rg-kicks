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

test('home sections pick random featured shoes, sale items, heights and collections', async () => {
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
  assert.deepEqual(s.featured, []); // no photos → nothing to feature
  assert.deepEqual(s.topRated.map((x) => x.slug), ['b', 'a']); // unrated products are left out
  assert.deepEqual(s.onSale.map((x) => x.slug), ['a']);
  assert.deepEqual(s.heights.map((h) => [h.height, h.count]), [['low', 2], ['mid', 0], ['high', 1]]);
  assert.deepEqual(s.heights.map((h) => h.sample?.slug ?? null), [null, null, null]); // no photos → illustration
  const photo = { product_images: [{ storage_path: 'x.jpg', position: 0 }] };
  const withPhotos = homeSections([
    p('top', 'kobe-1', 'low', 1000, r(10)), // best rated but no photo: skipped
    p('ok', 'kobe-3', 'low', 279000, r(6), photo),
    p('best', 'kobe-3', 'low', 289000, r(8), photo),
  ]);
  assert.equal(withPhotos.heights[0].sample.slug, 'best');
  assert.deepEqual(s.collections.map((c) => [c.slug, c.count]), [['kobe-3', 2], ['kobe-11', 1]]);
  assert.deepEqual(s.sizeRange, [40, 45]);
  assert.deepEqual(homeSections([]).featured, []);
  const { pickFeatured } = await import('../src/features/catalog/home.js');
  const shoes = ['a', 'b', 'c', 'd', 'e'].map((slug) => p(slug, 'kobe-3', 'low', 1, null, photo));
  const picked = pickFeatured([...shoes, p('nophoto', 'kobe-1', 'low', 1, null)], 3, () => 0.5);
  assert.equal(picked.length, 3);
  assert.equal(new Set(picked.map((x) => x.slug)).size, 3); // no repeats
  assert.ok(picked.every((x) => x.product_images.length)); // photo-less products are never featured
  assert.equal(pickFeatured(shoes.slice(0, 2)).length, 2); // fewer than 3 → all of them
});

test('review video links match the database check and embed without cookies', async () => {
  const { embedUrl, isReviewUrl, youtubeId } = await import('../src/features/catalog/video.js');
  assert.equal(youtubeId('https://www.youtube.com/watch?v=0UOEzxiw1DY'), '0UOEzxiw1DY');
  assert.equal(youtubeId('https://youtu.be/0UOEzxiw1DY'), '0UOEzxiw1DY');
  for (const bad of ['http://www.youtube.com/watch?v=0UOEzxiw1DY', 'https://evil.com/watch?v=0UOEzxiw1DY', 'https://www.youtube.com/watch?v=short', null]) {
    assert.equal(youtubeId(bad), null);
  }
  assert.equal(isReviewUrl('https://www.youtube.com/watch?v=0UOEzxiw1DY&t=5'), false);
  assert.equal(embedUrl('0UOEzxiw1DY'), 'https://www.youtube-nocookie.com/embed/0UOEzxiw1DY');
});

test('SNKRS releases: status follows the date, only nike.com/launch links, upcoming sorted first', async () => {
  const { KOBE_RELEASES, releaseStatus, sortReleases } = await import('../src/features/catalog/releases.js');
  assert.equal(KOBE_RELEASES.length, 5);
  // SNKRS cards link to nike.com/launch; the rest to an https report and carry a season when undated.
  // Every photo is credited.
  assert.ok(KOBE_RELEASES.every((r) => /^Kobe/.test(r.name) && (r.onSnkrs
    ? /^https:\/\/www\.nike\.com\/launch\/t\/[a-z0-9-]+$/.test(r.url)
    : /^https:\/\//.test(r.url) && (r.date || ['holiday2026', 'spring2027'].includes(r.season)))));
  assert.ok(KOBE_RELEASES.every((r) => !r.image || (/^releases\/[a-z0-9-]+\.jpg$/.test(r.image) && r.credit)));
  assert.equal(releaseStatus({ date: '2026-11-11' }, '2026-11-09'), 'upcoming');
  assert.equal(releaseStatus({ date: '2026-11-11' }, '2026-11-11'), 'released');
  assert.equal(releaseStatus({ date: null }, '2026-11-09'), 'listed');
  const order = sortReleases([{ date: null }, { date: '2026-11-18' }, { date: '2026-01-01' }, { date: '2026-11-11' }], '2026-11-09');
  assert.deepEqual(order.map((r) => r.date), ['2026-11-11', '2026-11-18', null, '2026-01-01']);
});

test('Nike size guide converts EU sizes and finds a size from foot length (size up between sizes)', async () => {
  const { findSize, footCm, sizeRow } = await import('../src/features/catalog/sizeGuide.js');
  assert.deepEqual([sizeRow(42).usM, sizeRow('42').uk, sizeRow(42).usW, sizeRow(42).cmjp], [8.5, 7.5, 10, 26.5]);
  assert.equal(footCm(sizeRow(41)), 25.4); // 10 in
  assert.equal(findSize(25.4).eu, 41);      // exact fit
  assert.equal(findSize(25.5).eu, 42);      // between 41 (25.4) and 42 (25.9): size up
  assert.equal(findSize(20).eu, 40);        // smaller than the chart: smallest size
  assert.equal(findSize(30), null);         // longer than the chart
  assert.equal(findSize('abc'), null);
  assert.equal(sizeRow(39), null);
});

test('magnifier lens centres the zoomed point under the cursor', async () => {
  const { lensStyle } = await import('../src/features/catalog/magnifier.js');
  const s = lensStyle(100, 50, 400, 400, 2, 180);
  assert.equal(s.left, 10);
  assert.equal(s.top, -40);
  assert.equal(s.backgroundSize, '800px 800px');
  // Point (100,50) becomes (200,100) when zoomed; shifting by -110,-10 puts it at the lens centre (90,90).
  assert.equal(s.backgroundPosition, '-110px -10px');
});

test('heroTheme lets an explicit data-theme beat the OS and falls back to the OS otherwise', async () => {
  const { heroTheme } = await import('../src/features/catalog/heroTheme.js');
  assert.equal(heroTheme('dark', false), 'dark');
  assert.equal(heroTheme('light', true), 'light');
  assert.equal(heroTheme(undefined, true), 'dark');
  assert.equal(heroTheme(undefined, false), 'light');
  assert.equal(heroTheme('purple', true), 'dark');
});

test('paintTones maps tone 0 to ink and 1 to muted per theme, clamps, and keeps the phase slot', async () => {
  const { HERO_PALETTE, paintTones } = await import('../src/features/catalog/heroTheme.js');
  const out = new Float32Array([9, 9, 9, 0.42, 9, 9, 9, 0.7, 9, 9, 9, 0.1]);
  paintTones(new Float32Array([0, 1, 5]), 'light', out);
  assert.deepEqual([...out.slice(0, 3)].map((v) => Math.round(v * 255)), HERO_PALETTE.light.ink);
  assert.deepEqual([...out.slice(4, 7)].map((v) => Math.round(v * 255)), HERO_PALETTE.light.muted);
  assert.deepEqual([...out.slice(8, 11)].map((v) => Math.round(v * 255)), HERO_PALETTE.light.muted);
  assert.equal(out[3], Math.fround(0.42));
  assert.equal(out[7], Math.fround(0.7));
  const dark = paintTones(new Float32Array([0]), 'dark');
  assert.deepEqual([...dark.slice(0, 3)].map((v) => Math.round(v * 255)), HERO_PALETTE.dark.ink);
});

test('hero palette mirrors the ink and muted tokens in styles.css', async () => {
  const { readFile } = await import('node:fs/promises');
  const { HERO_PALETTE } = await import('../src/features/catalog/heroTheme.js');
  const css = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');
  const hex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  for (const token of ['ink', 'muted']) {
    const m = css.match(new RegExp(`--color-${token}: light-dark\\((#[0-9a-f]{6}), (#[0-9a-f]{6})\\)`));
    assert.ok(m, `--color-${token} not found`);
    assert.equal(hex(HERO_PALETTE.light[token]), m[1]);
    assert.equal(hex(HERO_PALETTE.dark[token]), m[2]);
  }
});
