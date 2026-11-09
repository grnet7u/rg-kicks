import { Link } from 'react-router';
import { ProductImage } from '../catalog/ProductCard.jsx';

// The shoes in one order: picture, saved name, size and quantity. The name comes from the order's
// snapshot; the picture needs the live product, which RLS hides once a product is archived.
export default function OrderItemsPreview({ items }) {
  return (
    <ul className="grid gap-2">
      {items.map((i) => {
        const product = i.variant?.product;
        const label = <>
          <span className="line-clamp-2 font-medium">{i.product_name}</span>
          <span className="text-xs text-muted">EU {Number(i.size_eu)} × {i.quantity}</span>
        </>;
        return (
          <li key={i.id} className="flex items-center gap-3">
            {product
              ? <span className="block size-14 shrink-0 overflow-hidden rounded-lg"><ProductImage product={product} /></span>
              : <span aria-hidden="true" className="size-14 shrink-0 rounded-lg bg-ink/5" />}
            {product
              ? <Link to={`/product/${product.slug}`} className="grid gap-0.5 hover:underline">{label}</Link>
              : <span className="grid gap-0.5">{label}</span>}
          </li>
        );
      })}
    </ul>
  );
}
