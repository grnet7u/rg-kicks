// Admin product rules, kept out of JSX so node --test can check them. They mirror the DB checks.
import { COLORS, GENDERS, HEIGHTS } from '../catalog/filters.js';
import { isReviewUrl } from '../catalog/video.js';

export const STATUSES = ['draft', 'published', 'archived'];
export const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // same as the bucket's file_size_limit

export function slugify(text) {
  // NFKD splits "é" into "e" + accent mark; drop the marks so the letter survives
  return text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

// FormData -> { values, errors }. errors maps a field name to a message key.
export function parseProduct(form) {
  const get = (name) => String(form.get(name) ?? '').trim();
  const price = Number(get('price_mnt'));
  const compareAt = get('compare_at_mnt') === '' ? null : Number(get('compare_at_mnt'));
  const values = {
    name: get('name'),
    slug: get('slug') || slugify(get('name')),
    category_id: Number(get('category_id')),
    price_mnt: price,
    status: get('status'),
    description_mn: get('description_mn'),
    description_en: get('description_en'),
    source_url: get('source_url') || null,
    compare_at_mnt: compareAt,
    brand: get('brand') || 'Nike',
    athlete: get('athlete'),
    gender: get('gender'),
    height: get('height'),
    colors: (form.getAll?.('colors') ?? []).map(String),
    review_video_url: get('review_video_url') || null,
    review_video_title: get('review_video_title') || null,
    review_video_channel: get('review_video_channel') || null,
  };
  const errors = {};
  if (!values.name) errors.name = 'admin.err.name';
  if (!/^[a-z0-9-]+$/.test(values.slug)) errors.slug = 'admin.err.slug';
  if (!Number.isInteger(values.category_id) || values.category_id <= 0) errors.category_id = 'admin.err.category';
  if (!Number.isInteger(price) || price <= 0) errors.price_mnt = 'admin.err.price';
  if (!STATUSES.includes(values.status)) errors.status = 'admin.err.status';
  if (values.source_url && !/^https:\/\/\S+$/.test(values.source_url)) errors.source_url = 'admin.err.url';
  if (compareAt !== null && !(Number.isInteger(compareAt) && compareAt > price)) errors.compare_at_mnt = 'admin.err.compareAt';
  if (values.brand.length > 40 || values.athlete.length > 60) errors.brand = 'admin.err.text';
  if (!GENDERS.includes(values.gender)) errors.gender = 'admin.err.gender';
  if (!HEIGHTS.includes(values.height)) errors.height = 'admin.err.height';
  if (!values.colors.every((c) => COLORS.includes(c))) errors.colors = 'admin.err.colors';
  if (values.review_video_url && !isReviewUrl(values.review_video_url)) errors.review_video_url = 'admin.err.video';
  if ((values.review_video_title ?? '').length > 150 || (values.review_video_channel ?? '').length > 80) errors.review_video_title = 'admin.err.videoText';
  return { values, errors };
}

// Rows of { size, stock } strings -> clean variants, or an error key. Sizes are numeric(3,1) and unique.
export function parseVariants(rows) {
  const variants = [];
  for (const row of rows) {
    if (row.size === '' && row.stock === '') continue;
    const size = Number(row.size);
    const stock = Number(row.stock);
    if (!(size > 0 && size < 100 && Number.isInteger(size * 2))) return { error: 'admin.err.size' };
    if (!Number.isInteger(stock) || stock < 0) return { error: 'admin.err.stock' };
    if (variants.some((v) => v.size_eu === size)) return { error: 'admin.err.duplicateSize' };
    variants.push({ id: row.id, size_eu: size, stock });
  }
  return { variants };
}

export function checkImage(file) {
  if (!file || !IMAGE_TYPES[file.type]) return 'admin.err.imageType';
  if (file.size > MAX_IMAGE_BYTES) return 'admin.err.imageSize';
  return null;
}

// Matches the storage insert policy: products/<slug>/<name>.<jpg|png|webp>
export const imagePath = (slug, file, stamp = Date.now()) => `products/${slug}/${stamp}.${IMAGE_TYPES[file.type]}`;
