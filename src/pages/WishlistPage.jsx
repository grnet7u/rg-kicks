import { Link } from 'react-router';
import Status from '../components/Status.jsx';
import { fetchProductsBySlugs } from '../features/catalog/api.js';
import ProductCard from '../features/catalog/ProductCard.jsx';
import { useWishlist } from '../features/wishlist/WishlistProvider.jsx';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function WishlistPage() {
  const { t } = usePreferences();
  const { slugs } = useWishlist();
  const key = slugs.join(',');
  const { status, data, retry } = useAsync(() => fetchProductsBySlugs(slugs), key);
  // Removing a heart hides the card at once, before the refetch finishes.
  const products = (data ?? []).filter((p) => slugs.includes(p.slug));

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold tracking-tight">
        {t('wishlist.title')} {slugs.length > 0 && <span className="font-normal text-muted">({slugs.length})</span>}
      </h1>
      {slugs.length === 0 ? (
        <div className="grid justify-items-start gap-4">
          <p className="text-muted">{t('wishlist.empty')}</p>
          <Link to="/shop" className="btn btn-primary">{t('cart.browse')}</Link>
        </div>
      ) : (
        <Status status={status} retry={retry}>
          {!data ? <p>{t('state.loading')}</p> : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </Status>
      )}
    </div>
  );
}
