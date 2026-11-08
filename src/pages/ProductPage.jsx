import { useState } from 'react';
import { Link, useParams } from 'react-router';
import Status from '../components/Status.jsx';
import { fetchProduct } from '../features/catalog/api.js';
import { ProductImage } from '../features/catalog/ProductCard.jsx';
import { formatMnt } from '../features/catalog/filters.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function ProductPage() {
  const { slug } = useParams();
  const { t, lang } = usePreferences();
  const { status, data: product, retry } = useAsync(() => fetchProduct(slug), slug);
  const [variantId, setVariantId] = useState(null);

  if (status === 'loading' && !product) return <p>{t('state.loading')}</p>;
  // A size picked on another product page does not match here, so it is simply ignored.
  const selected = product?.product_variants.find((v) => v.id === variantId);

  return (
    <Status status={status} retry={retry}>
      {!product ? (
        <div className="grid justify-items-start gap-4">
          <h1 className="text-2xl font-semibold">{t('product.notFound')}</h1>
          <Link to="/shop" className="underline">{t('product.back')}</Link>
        </div>
      ) : (
        <article className="grid gap-8 md:grid-cols-2">
          <ProductImage product={product} className="rounded-3xl border border-line" />
          <div className="grid content-start gap-5">
            <Link to="/shop" className="w-fit text-sm text-muted underline">{t('product.back')}</Link>
            <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
            <p className="text-2xl">{formatMnt(product.price_mnt)}</p>
            <p className="text-muted">{lang === 'mn' ? product.description_mn : product.description_en}</p>

            <fieldset className="grid gap-3">
              <legend className="mb-2 font-medium">{t('product.size')}</legend>
              <div className="grid grid-cols-4 gap-2">
                {product.product_variants.map((v) => (
                  <label key={v.id} className={`relative grid min-h-12 place-items-center rounded-xl border text-sm has-[:focus-visible]:outline-2 ${
                    v.stock === 0 ? 'cursor-not-allowed border-dashed border-line text-muted line-through'
                      : variantId === v.id ? 'border-ink bg-ink text-inverse' : 'cursor-pointer border-line hover:border-ink'}`}>
                    <input type="radio" name="size" value={v.id} disabled={v.stock === 0}
                      checked={variantId === v.id} onChange={() => setVariantId(v.id)} className="sr-only" />
                    {Number(v.size_eu)}
                    <span className="sr-only">{v.stock === 0 ? t('product.soldOut') : t('product.inStock', { n: v.stock })}</span>
                  </label>
                ))}
              </div>
              {selected && <p className="text-sm text-muted">{t('product.inStock', { n: selected.stock })}</p>}
            </fieldset>

            {/* Cart arrives in Phase 2; the button stays disabled until then. */}
            <button type="button" disabled className="min-h-12 rounded-full bg-ink font-medium text-inverse disabled:opacity-40">
              {t('product.addToCart')}
            </button>
            <p className="text-sm text-muted">{t('product.cartSoon')} {t('product.demoPrice')}</p>
            {product.source_url && (
              <a href={product.source_url} target="_blank" rel="noreferrer" className="w-fit text-sm underline">{t('product.source')}</a>
            )}
          </div>
        </article>
      )}
    </Status>
  );
}
