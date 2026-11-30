import { supabase } from '../../lib/supabase.js';

// Current price and stock for the cart's variants. RLS returns only variants of published products.
export async function fetchCartVariants(ids) {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('product_variants')
    .select('id, size_eu, stock, product:products!inner(slug, name, price_mnt, delivery_exempt, height, colors, category:categories(name_en), product_images(storage_path, alt, position))')
    .in('id', ids);
  if (error) throw error;
  return data;
}
