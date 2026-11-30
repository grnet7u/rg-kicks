// Home page sections from published catalog rows (fetchFacetRows). Kept out of JSX for tests.
import { HEIGHTS } from './filters.js';

export const averageRating = (r) => (r ? (r.traction + r.cushion + r.support + r.aesthetics + r.technology) / 5 : 0);

// Up to n different products that have a photo, in random order. `random` is injectable for tests.
export function pickFeatured(rows, n = 3, random = Math.random) {
  const pool = rows.filter((p) => p.product_images?.length);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

export function homeSections(rows, random = Math.random) {
  const byRating = [...rows].sort((a, b) => averageRating(b.rating) - averageRating(a.rating) || a.price_mnt - b.price_mnt);
  const collections = new Map();
  for (const p of rows) {
    const c = collections.get(p.category.slug) ?? { ...p.category, count: 0, sample: p };
    c.count += 1;
    collections.set(p.category.slug, c);
  }
  return {
    featured: pickFeatured(rows, 3, random),
    topRated: byRating.filter((p) => p.rating).slice(0, 3),
    onSale: rows.filter((p) => p.compare_at_mnt),
    // Sample = best-rated product of that height that has a photo; null keeps the illustration.
    heights: HEIGHTS.map((h) => ({ height: h, count: rows.filter((p) => p.height === h).length, sample: byRating.find((p) => p.height === h && p.product_images?.length) ?? null })),
    collections: [...collections.values()].sort((a, b) => a.slug.localeCompare(b.slug, 'en', { numeric: true })),
    sizeRange: sizeRange(rows),
  };
}

function sizeRange(rows) {
  const sizes = rows.flatMap((p) => p.product_variants.map((v) => Number(v.size_eu)));
  return sizes.length ? [Math.min(...sizes), Math.max(...sizes)] : null;
}
