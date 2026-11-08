import { Link } from 'react-router';
import { imageUrl } from './api.js';
import { formatMnt } from './filters.js';

export function ProductImage({ product, className = '' }) {
  const image = [...(product.product_images ?? [])].sort((a, b) => a.position - b.position)[0];
  if (image) {
    return <img src={imageUrl(image)} alt={image.alt || product.name} className={`aspect-square w-full object-cover ${className}`} />;
  }
  // Local placeholder until an approved photo is uploaded.
  return (
    <div role="img" aria-label={product.name} className={`grid aspect-square w-full place-items-center bg-ink/5 ${className}`}>
      <span className="px-4 text-center text-2xl font-black uppercase tracking-tight text-ink/25">{product.category.name_en}</span>
    </div>
  );
}

export default function ProductCard({ product }) {
  return (
    <Link to={`/product/${product.slug}`} className="group block overflow-hidden rounded-2xl border border-line bg-surface">
      <ProductImage product={product} className="transition group-hover:opacity-90" />
      <div className="grid gap-1 p-4">
        <h3 className="font-semibold leading-snug">{product.name}</h3>
        <p className="text-muted">{formatMnt(product.price_mnt)}</p>
      </div>
    </Link>
  );
}
