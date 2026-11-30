import { supabase } from '../../lib/supabase.js';
import { pageRange, priceFilter, safeSearchText, sortColumns } from './filters.js';

const CARD_FIELDS = 'id, slug, name, price_mnt, compare_at_mnt, height, colors, created_at, category:categories!inner(slug, name_mn, name_en), product_images(storage_path, alt, position), product_variants(id, size_eu, stock)';

export async function fetchCategories() {
  const { data, error } = await supabase.from('categories').select('slug, name_mn, name_en').order('slug');
  if (error) throw error;
  return data;
}

// Server-side search, facet filters, sort and pagination. RLS already hides unpublished products.
// Values within one facet are OR-ed; different facets are AND-ed.
export async function fetchProducts(filters) {
  // !inner on the size join keeps only products with an in-stock variant in a chosen size
  const fields = filters.size?.length ? `${CARD_FIELDS}, sizes:product_variants!inner(size_eu, stock)` : CARD_FIELDS;
  let query = supabase.from('products').select(fields, { count: 'exact' });
  const text = safeSearchText(filters.q);
  if (text) query = query.ilike('name', `%${text}%`);
  if (filters.collection?.length) query = query.in('categories.slug', filters.collection);
  for (const facet of ['gender', 'height', 'brand', 'athlete']) {
    if (filters[facet]?.length) query = query.in(facet, filters[facet]);
  }
  if (filters.color?.length) query = query.overlaps('colors', filters.color);
  if (filters.sale?.length) query = query.not('compare_at_mnt', 'is', null);
  if (filters.price?.length) query = query.or(priceFilter(filters.price));
  if (filters.size?.length) query = query.in('sizes.size_eu', filters.size).gt('sizes.stock', 0);
  for (const [column, ascending] of sortColumns(filters.sort)) query = query.order(column, { ascending });
  const { data, count, error } = await query.range(...pageRange(filters.page));
  if (error) throw error;
  return { products: data, total: count };
}

// Wishlist cards, kept in the order the shopper saved them. RLS hides unpublished products.
export async function fetchProductsBySlugs(slugs) {
  if (!slugs.length) return [];
  const { data, error } = await supabase.from('products').select(CARD_FIELDS).in('slug', slugs);
  if (error) throw error;
  return slugs.map((slug) => data.find((p) => p.slug === slug)).filter(Boolean);
}

// shortcut: reads every published product to build the sidebar options; fine for a demo catalog,
// move to a SQL view or RPC with grouped counts if the catalog grows to hundreds of products.
export async function fetchFacetRows() {
  const { data, error } = await supabase.from('products')
    .select('id, name, slug, review_video_url, review_video_title, review_video_channel, gender, height, product_images(storage_path, alt, position), brand, athlete, colors, price_mnt, compare_at_mnt, rating:product_ratings(*), category:categories!inner(slug, name_mn, name_en), product_variants(size_eu, stock)');
  if (error) throw error;
  return data;
}

export async function fetchProduct(slug) {
  const { data, error } = await supabase
    .from('products')
    .select(`${CARD_FIELDS}, description_mn, description_en, source_url, review_video_url, review_video_title, review_video_channel, rating:product_ratings(*)`)
    .eq('slug', slug)
    .order('size_eu', { referencedTable: 'product_variants' })
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function imageUrl(image) {
  return supabase.storage.from('product-images').getPublicUrl(image.storage_path).data.publicUrl;
}
