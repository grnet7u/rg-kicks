import { supabase } from '../../lib/supabase.js';
import { pageRange, safeSearchText, sortColumns } from './filters.js';

const CARD_FIELDS = 'id, slug, name, price_mnt, created_at, category:categories!inner(slug, name_mn, name_en), product_images(storage_path, alt, position)';

export async function fetchCategories() {
  const { data, error } = await supabase.from('categories').select('slug, name_mn, name_en').order('slug');
  if (error) throw error;
  return data;
}

// Server-side search, filter, sort and pagination. RLS already hides unpublished products.
export async function fetchProducts(filters) {
  let query = supabase.from('products').select(CARD_FIELDS, { count: 'exact' });
  const text = safeSearchText(filters.q);
  if (text) query = query.ilike('name', `%${text}%`);
  if (filters.category) query = query.eq('categories.slug', filters.category);
  if (filters.minPrice !== null) query = query.gte('price_mnt', filters.minPrice);
  if (filters.maxPrice !== null) query = query.lte('price_mnt', filters.maxPrice);
  for (const [column, ascending] of sortColumns(filters.sort)) query = query.order(column, { ascending });
  const { data, count, error } = await query.range(...pageRange(filters.page));
  if (error) throw error;
  return { products: data, total: count };
}

export async function fetchProduct(slug) {
  const { data, error } = await supabase
    .from('products')
    .select(`${CARD_FIELDS}, description_mn, description_en, source_url, product_variants(id, size_eu, stock)`)
    .eq('slug', slug)
    .order('size_eu', { referencedTable: 'product_variants' })
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function imageUrl(image) {
  return supabase.storage.from('product-images').getPublicUrl(image.storage_path).data.publicUrl;
}
