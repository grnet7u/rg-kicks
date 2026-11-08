// Catalog filter rules, kept out of JSX so they can be tested with node --test.

export const PAGE_SIZE = 6;
export const SORTS = ['newest', 'price-asc', 'price-desc', 'name'];

function wholeNumber(value) {
  const n = Number(value);
  return value !== null && value !== '' && Number.isInteger(n) && n >= 0 ? n : null;
}

// URL search params -> clean filter object. Bad values fall back to defaults.
export function parseFilters(params) {
  const sort = params.get('sort');
  return {
    q: (params.get('q') ?? '').trim().slice(0, 60),
    category: params.get('category') ?? '',
    minPrice: wholeNumber(params.get('min')),
    maxPrice: wholeNumber(params.get('max')),
    sort: SORTS.includes(sort) ? sort : 'newest',
    page: Math.max(1, wholeNumber(params.get('page')) ?? 1),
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
