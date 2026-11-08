import { supabase } from '../../lib/supabase.js';
import { imagePath } from './productForm.js';

// Admin catalog calls. The UI guard is a convenience; RLS (is_admin()) rejects these for anyone else.

const BUCKET = 'product-images';

async function run(promise) {
  const { data, error } = await promise;
  if (error) throw error;
  return data;
}

export async function fetchAdminProducts() {
  return run(supabase.from('products')
    .select('id, slug, name, price_mnt, status, category:categories(name_en), product_variants(stock)')
    .order('id', { ascending: false }));
}

export async function fetchAdminProduct(id) {
  return run(supabase.from('products')
    .select('*, product_variants(id, size_eu, stock), product_images(id, storage_path, alt, position)')
    .eq('id', id)
    .order('size_eu', { referencedTable: 'product_variants' })
    .order('position', { referencedTable: 'product_images' })
    .maybeSingle());
}

export async function fetchCategoryOptions() {
  return run(supabase.from('categories').select('id, name_en').order('slug'));
}

export async function saveProduct(id, values) {
  const query = id ? supabase.from('products').update(values).eq('id', id) : supabase.from('products').insert(values);
  return run(query.select('id, slug').single());
}

// shortcut: product and variant saves are separate requests, not one transaction; move to an RPC if partial saves become a problem.
export async function saveVariants(product, variants, previous) {
  const keep = new Set(variants.map((v) => v.id).filter(Boolean));
  const removed = previous.filter((v) => !keep.has(v.id)).map((v) => v.id);
  // order_items restricts deleting a sold variant, so this errors instead of losing history
  if (removed.length) await run(supabase.from('product_variants').delete().in('id', removed));
  if (!variants.length) return;
  const rows = variants.map((v) => ({
    product_id: product.id, size_eu: v.size_eu, stock: v.stock, sku: `${product.slug}-${v.size_eu}`,
  }));
  await run(supabase.from('product_variants').upsert(rows, { onConflict: 'product_id,size_eu' }));
}

export async function setProductStatus(id, status) {
  return run(supabase.from('products').update({ status }).eq('id', id));
}

// Delete fails with 23503 when a variant was ordered; the caller suggests archiving instead.
export async function deleteProduct(id) {
  const images = await run(supabase.from('product_images').select('storage_path').eq('product_id', id));
  await run(supabase.from('products').delete().eq('id', id));
  if (images.length) await supabase.storage.from(BUCKET).remove(images.map((i) => i.storage_path));
}

export async function uploadImage(product, file, alt, position) {
  const path = imagePath(product.slug, file);
  await run(supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type }));
  const { error } = await supabase.from('product_images').insert({ product_id: product.id, storage_path: path, alt, position });
  if (error) {
    await supabase.storage.from(BUCKET).remove([path]); // no orphan file without a row
    throw error;
  }
}

export async function deleteImage(image) {
  await run(supabase.from('product_images').delete().eq('id', image.id));
  await supabase.storage.from(BUCKET).remove([image.storage_path]);
}
