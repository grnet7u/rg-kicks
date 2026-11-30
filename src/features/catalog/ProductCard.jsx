import { useState } from 'react';
import { Link } from 'react-router';
import { usePreferences } from '../../lib/preferences.jsx';
import { imageUrl } from './api.js';
import { formatMnt } from './filters.js';
import ShoeArt from './ShoeArt.jsx';

export const sortedImages = (product) => [...(product.product_images ?? [])].sort((a, b) => a.position - b.position);

export function ProductImage({ product, className = '' }) {
  const image = sortedImages(product)[0];
  const [failed, setFailed] = useState(null); // storage_path that failed to load
  if (image && failed !== image.storage_path) {
    // contain + white: the whole shoe stays visible even for non-square (4:5) photos.
    return <img src={imageUrl(image)} alt={image.alt || product.name} onError={() => setFailed(image.storage_path)}
      className={`aspect-square w-full bg-white object-contain ${className}`} />;
  }
  // Original illustration until an approved photo is uploaded (or when it fails to load).
  return (
    <div role="img" aria-label={product.name} className={`relative grid aspect-square w-full place-items-center overflow-hidden bg-ink/5 text-ink [container-type:inline-size] ${className}`}>
      <span aria-hidden="true" className="absolute inset-x-0 top-[12%] truncate px-2 text-center text-[13cqw] font-black uppercase leading-none tracking-tight text-ink/[0.07]">
        {product.category?.name_en}
      </span>
      <ShoeArt colors={product.colors} height={product.height} className="relative w-[86%] -rotate-6 drop-shadow-xl" />
    </div>
  );
}

// Sale price with the "was" price struck through. The charged price is always price_mnt.
export function Price({ product, className = '' }) {
  const { t } = usePreferences();
  if (!product.compare_at_mnt) return <p className={className}>{formatMnt(product.price_mnt)}</p>;
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className="font-semibold">{formatMnt(product.price_mnt)}</span>
      <s className="text-sm text-muted"><span className="sr-only">{t('product.was')} </span>{formatMnt(product.compare_at_mnt)}</s>
      <span className="eyebrow">{t('filters.sale.sale')}</span>
    </p>
  );
}

export default function ProductCard({ product }) {
  return (
    <Link to={`/product/${product.slug}`} className="group block overflow-hidden rounded-2xl border border-line bg-surface">
      <ProductImage product={product} className="transition duration-300 group-hover:scale-[1.03]" />
      <div className="grid gap-1 p-4">
        <h3 className="font-semibold leading-snug">{product.name}</h3>
        <Price product={product} className="text-muted" />
      </div>
    </Link>
  );
}
