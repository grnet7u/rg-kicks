// Wishlist rules. The browser keeps only product slugs; product data always comes from the DB.
const SLUG = /^[a-z0-9-]+$/;
export const MAX_WISHLIST = 50;

// Accepts whatever localStorage held and keeps only valid, de-duplicated slugs.
export function parseStoredWishlist(raw) {
  let value;
  try { value = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((s) => typeof s === 'string' && SLUG.test(s)))].slice(0, MAX_WISHLIST);
}

// Newest first; a second toggle removes it.
export function toggleSlug(slugs, slug) {
  return slugs.includes(slug) ? slugs.filter((s) => s !== slug) : [slug, ...slugs].slice(0, MAX_WISHLIST);
}
