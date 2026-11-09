import { Link } from 'react-router';
import Status from '../components/Status.jsx';
import { fetchCartVariants } from '../features/cart/api.js';
import { MAX_QTY, summarizeCart } from '../features/cart/cart.js';
import { useCart } from '../features/cart/CartProvider.jsx';
import { ProductImage } from '../features/catalog/ProductCard.jsx';
import { formatMnt } from '../features/catalog/filters.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function CartPage() {
  const { t } = usePreferences();
  const cart = useCart();
  const ids = cart.lines.map((l) => l.variantId);
  // Refetch only when the set of variants changes; quantity edits reuse the loaded prices.
  const { status, data: variants, retry } = useAsync(() => fetchCartVariants(ids), [...ids].sort().join(','));

  if (cart.lines.length === 0) {
    return (
      <div className="grid justify-items-start gap-4">
        <h1 className="text-3xl font-bold tracking-tight">{t('cart.title')}</h1>
        <p className="text-muted">{t('cart.empty')}</p>
        <Link to="/shop" className="min-h-11 content-center rounded-full bg-ink px-5 text-inverse">{t('cart.browse')}</Link>
      </div>
    );
  }
  if (!variants) return <Status status={status} retry={retry}><p>{t('state.loading')}</p></Status>;

  const summary = summarizeCart(cart.lines, variants);

  return (
    <Status status={status} retry={retry}>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">{t('cart.title')}</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <ul className="grid content-start gap-4">
          {summary.items.map(({ variantId, qty, variant, available, lineTotal }) => (
            <li key={variantId} className="grid grid-cols-[5rem_1fr] gap-4 rounded-2xl border border-line p-3 sm:grid-cols-[6rem_1fr_auto]">
              {variant ? <ProductImage product={variant.product} className="rounded-xl" /> : <div className="aspect-square rounded-xl bg-ink/5" />}
              <div className="grid content-start gap-1">
                {variant ? (
                  <>
                    <Link to={`/product/${variant.product.slug}`} className="font-semibold hover:underline">{variant.product.name}</Link>
                    <p className="text-sm text-muted">EU {Number(variant.size_eu)} · {formatMnt(variant.product.price_mnt)}</p>
                  </>
                ) : <p className="font-semibold">{t('cart.gone')}</p>}
                {variant && !available && (
                  <p role="alert" className="text-sm font-medium">
                    {variant.stock === 0 ? t('product.soldOut') : t('cart.onlyLeft', { n: variant.stock })}
                  </p>
                )}
              </div>
              <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:grid sm:justify-items-end">
                {variant && variant.stock > 0 && (
                  <label className="flex items-center gap-2 text-sm">
                    {t('cart.qty')}
                    <select value={qty} onChange={(e) => cart.setQty(variantId, Number(e.target.value))}
                      className="min-h-11 rounded-xl border border-line bg-surface px-3">
                      {Array.from({ length: Math.max(qty, Math.min(MAX_QTY, variant.stock)) }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                )}
                <p className="font-medium">{formatMnt(lineTotal)}</p>
                <button type="button" onClick={() => cart.remove(variantId)} className="min-h-11 text-sm text-muted underline hover:text-ink">
                  {t('cart.remove')}
                </button>
              </div>
            </li>
          ))}
        </ul>

        <aside aria-labelledby="cart-summary" className="grid content-start gap-3 rounded-2xl border border-line bg-surface/60 p-5 backdrop-blur-md">
          <h2 id="cart-summary" className="text-lg font-semibold">{t('cart.summary')}</h2>
          <dl className="grid grid-cols-[1fr_auto] gap-2 text-sm">
            <dt>{t('cart.subtotal')}</dt><dd>{formatMnt(summary.subtotal)}</dd>
            <dt>{t('cart.delivery')}</dt><dd>{summary.fee === 0 ? t('cart.free') : formatMnt(summary.fee)}</dd>
            <dt className="text-base font-semibold">{t('cart.total')}</dt><dd className="text-base font-semibold">{formatMnt(summary.total)}</dd>
          </dl>
          <p className="text-xs text-muted">{t('cart.deliveryRule')}</p>
          {/* /checkout is behind RequireAuth, so a visitor is sent to sign in and back. */}
          {summary.canCheckout ? (
            <Link to="/checkout" className="grid min-h-12 place-items-center rounded-full bg-ink font-medium text-inverse">{t('cart.checkout')}</Link>
          ) : (
            <>
              <button type="button" disabled className="min-h-12 rounded-full bg-ink font-medium text-inverse opacity-40">{t('cart.checkout')}</button>
              <p className="text-xs text-muted">{t('cart.fixItems')}</p>
            </>
          )}
        </aside>
      </div>
    </Status>
  );
}
