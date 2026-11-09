// Catalog filter rules, kept out of JSX so they can be tested with node --test.
// The URL owns filter state: each facet is a repeatable search param (?color=red&color=blue).

export const PAGE_SIZE = 6;
export const SORTS = ['newest', 'price-asc', 'price-desc', 'name'];

// Same lists as the checks in the product_attributes migration.
export const GENDERS = ['men', 'women', 'unisex'];
export const HEIGHTS = ['low', 'mid', 'high'];
export const COLORS = ['black', 'blue', 'brown', 'green', 'grey', 'multi', 'orange', 'pink', 'purple', 'red', 'white', 'yellow'];
// Inclusive MNT ranges. 300,000 is also the free-delivery threshold.
export const PRICE_BUCKETS = [
  { id: 'to-250k', min: 0, max: 250_000 },
  { id: '250k-300k', min: 250_001, max: 300_000 },
  { id: '300k-350k', min: 300_001, max: 350_000 },
  { id: 'over-350k', min: 350_001, max: null },
];

// Sidebar section order. "collection" = product category (Kobe 3, Kobe 6, …).
export const FACETS = ['gender', 'sale', 'color', 'price', 'size', 'height', 'collection', 'brand', 'athlete'];

const freeText = (v) => /^[\p{L}\p{N} .'&-]{1,60}$/u.test(v);
const VALID = {
  gender: (v) => GENDERS.includes(v),
  sale: (v) => v === 'sale',
  color: (v) => COLORS.includes(v),
  price: (v) => PRICE_BUCKETS.some((b) => b.id === v),
  size: (v) => /^\d{2}(\.5)?$/.test(v),
  height: (v) => HEIGHTS.includes(v),
  collection: (v) => /^[a-z0-9-]{1,60}$/.test(v),
  brand: freeText,
  athlete: freeText,
};

function wholeNumber(value) {
  const n = Number(value);
  return value !== null && value !== '' && Number.isInteger(n) && n >= 0 ? n : null;
}

// URL search params -> clean filter object. Bad values are dropped, duplicates removed.
export function parseFilters(params) {
  const sort = params.get('sort');
  const filters = {
    q: (params.get('q') ?? '').trim().slice(0, 60),
    sort: SORTS.includes(sort) ? sort : 'newest',
    page: Math.max(1, wholeNumber(params.get('page')) ?? 1),
  };
  for (const facet of FACETS) filters[facet] = [...new Set(params.getAll(facet).filter(VALID[facet]))];
  return filters;
}

// Add or remove one facet value. Any change returns to page 1.
export function toggleFilter(params, facet, value) {
  const next = new URLSearchParams(params);
  const values = next.getAll(facet);
  next.delete(facet);
  for (const v of values.includes(value) ? values.filter((v) => v !== value) : [...values, value]) next.append(facet, v);
  next.delete('page');
  return next;
}

// Clear All keeps the search text and sort; only the facet selections go.
export function clearFilters(params) {
  const next = new URLSearchParams();
  for (const key of ['q', 'sort']) if (params.get(key)) next.set(key, params.get(key));
  return next;
}

export const activeFilters = (filters) => FACETS.flatMap((facet) => filters[facet].map((value) => ({ facet, value })));

// PostgREST `or` expression for the selected price buckets (OR within the section).
export function priceFilter(ids) {
  return PRICE_BUCKETS.filter((b) => ids.includes(b.id))
    .map((b) => (b.max === null ? `price_mnt.gte.${b.min}` : `and(price_mnt.gte.${b.min},price_mnt.lte.${b.max})`))
    .join(',');
}

// Published rows -> the options each sidebar section offers. Only values that exist in the catalog appear.
export function facetOptions(rows) {
  const unique = (values) => [...new Set(values.filter(Boolean))];
  const ordered = (values, order) => order.filter((v) => values.includes(v));
  const collections = new Map(rows.map((r) => [r.category.slug, r.category]));
  return {
    gender: ordered(unique(rows.map((r) => r.gender)), GENDERS),
    sale: rows.some((r) => r.compare_at_mnt) ? ['sale'] : [],
    color: ordered(unique(rows.flatMap((r) => r.colors)), COLORS),
    price: PRICE_BUCKETS.filter((b) => rows.some((r) => r.price_mnt >= b.min && (b.max === null || r.price_mnt <= b.max))).map((b) => b.id),
    size: unique(rows.flatMap((r) => r.product_variants.filter((v) => v.stock > 0).map((v) => String(Number(v.size_eu)))))
      .sort((a, b) => Number(a) - Number(b)),
    height: HEIGHTS, // always offered so the Low/Mid/High quick links match this section
    collection: [...collections.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })),
    brand: unique(rows.map((r) => r.brand)).sort(),
    athlete: unique(rows.map((r) => r.athlete)).sort(),
    collectionNames: Object.fromEntries(collections),
  };
}

// Order for the query. Every sort ends with id so pages never overlap or skip rows.
export function sortColumns(sort) {
  switch (sort) {
    case 'price-asc': return [['price_mnt', true], ['id', true]];
    case 'price-desc': return [['price_mnt', false], ['id', false]];
    case 'name': return [['name', true], ['id', true]];
    default: return [['created_at', false], ['id', false]];
  }
}

export function pageRange(page) {
  const from = (page - 1) * PAGE_SIZE;
  return [from, from + PAGE_SIZE - 1];
}

// PostgREST `or`/`ilike` filters treat , ( ) * % as syntax, so drop them from user text.
export function safeSearchText(q) {
  return q.replace(/[,()*%\\]/g, ' ').trim();
}

export function formatMnt(amount) {
  return `${new Intl.NumberFormat('en-US').format(amount)} ₮`;
}
