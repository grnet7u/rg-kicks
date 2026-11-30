import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useToast } from '../components/Toast.jsx';
import QtyStepper from '../components/QtyStepper.jsx';
import { addableQty } from '../features/cart/cart.js';
import { useCart } from '../features/cart/CartProvider.jsx';
import { flyToCart } from '../features/cart/flyToCart.js';
import { WishlistButton } from '../features/catalog/CardActions.jsx';
import Status from '../components/Status.jsx';
import { fetchProduct } from '../features/catalog/api.js';
import { Price } from '../features/catalog/ProductCard.jsx';
import ProductGallery from '../features/catalog/ProductGallery.jsx';
import Ratings from '../features/catalog/Ratings.jsx';
import ReviewVideo from '../features/catalog/ReviewVideo.jsx';
import SizeGuide from '../features/catalog/SizeGuide.jsx';
import { sizeRow } from '../features/catalog/sizeGuide.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function ProductPage() {
  const { slug } = useParams();
  const { t, lang } = usePreferences();
  const { status, data: product, retry } = useAsync(() => fetchProduct(slug), slug);
  const [variantId, setVariantId] = useState(null);
  const [qty, setQty] = useState(1);
  const toast = useToast();
  const cart = useCart();

  if (status === 'loading' && !product) return <p>{t('state.loading')}</p>;
  // A size picked on another product page does not match here, so it is simply ignored.
  const selected = product?.product_variants.find((v) => v.id === variantId);
  const inCart = cart.lines.find((l) => l.variantId === variantId)?.qty ?? 0;
  const max = selected ? addableQty(selected.stock, inCart) : 0;
  const amount = Math.min(qty, Math.max(max, 1)); // stays valid if stock or the cart changes
  const pickSize = (id) => { setVariantId(id); setQty(1); };

  function addToCart() {
    cart.add(selected.id, amount);
    flyToCart(document.querySelector('[data-gallery-main] img'));
    toast(`${product.name} · EU ${Number(selected.size_eu)} × ${amount} — ${t('product.added')}`, { action: { label: t('product.viewCart'), to: '/cart' } });
    setQty(1);
  }

  return (
    <Status status={status} retry={retry}>
      {!product ? (
        <div className="grid justify-items-start gap-4">
          <h1 className="text-2xl font-semibold">{t('product.notFound')}</h1>
          <Link to="/shop" className="underline">{t('product.back')}</Link>
        </div>
      ) : (
        <article className="grid gap-8 md:grid-cols-2">
          <ProductGallery key={product.slug} product={product} />
          <div className="grid content-start gap-5">
            <Link to="/shop" className="w-fit text-sm text-muted underline">{t('product.back')}</Link>
            <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
            <Price product={product} className="text-2xl" />
            <p className="text-muted">{lang === 'mn' ? product.description_mn : product.description_en}</p>

            <fieldset className="grid gap-3">
              <legend className="mb-2 flex w-full flex-wrap items-center justify-between gap-2 font-medium">
                <span>{t('product.size')}</span>
                <SizeGuide variants={product.product_variants} selectedId={variantId} onPick={pickSize} />
              </legend>
              <div className="grid grid-cols-4 gap-2">
                {product.product_variants.map((v) => (
                  <label key={v.id} className={`relative grid min-h-12 place-items-center rounded-xl border text-sm has-[:focus-visible]:outline-2 ${
                    v.stock === 0 ? 'cursor-not-allowed border-dashed border-line text-muted line-through'
                      : variantId === v.id ? 'border-ink bg-ink text-inverse' : 'cursor-pointer border-line hover:border-ink'}`}>
                    <input type="radio" name="size" value={v.id} disabled={v.stock === 0}
                      checked={variantId === v.id} onChange={() => pickSize(v.id)} className="sr-only" />
                    <span className="grid justify-items-center leading-tight">
                      <span>{Number(v.size_eu)}</span>
                      {sizeRow(v.size_eu) && <span className="text-[0.7rem] opacity-70">US {sizeRow(v.size_eu).usM}</span>}
                    </span>
                    <span className="sr-only">{v.stock === 0 ? t('product.soldOut') : t('product.inStock', { n: v.stock })}</span>
                  </label>
                ))}
              </div>
              {selected && <p className="text-sm text-muted">{t('product.inStock', { n: selected.stock })}</p>}
            </fieldset>

            <div className="flex flex-wrap items-center gap-3">
              <QtyStepper value={amount} max={max} onChange={setQty} disabled={!selected || max === 0} />
              <button type="button" disabled={!selected || max === 0} onClick={addToCart}
                className="min-h-12 flex-1 rounded-full bg-ink px-6 font-medium text-inverse disabled:opacity-40">
                {t('product.addToCart')}{selected && max > 0 && amount > 1 ? ` · ${amount}` : ''}
              </button>
              <WishlistButton product={product} className="size-12 border border-line bg-surface! text-ink!" />
            </div>
            <p role="status" className="text-sm text-muted">
              {!selected ? t('product.pickSize')
                : max === 0 ? t('qty.allInCart', { n: inCart })
                : inCart > 0 ? t('qty.inCart', { n: inCart, max }) : t('product.demoPrice')}
            </p>
            {product.source_url && (
              <a href={product.source_url} target="_blank" rel="noreferrer" className="w-fit text-sm underline">{t('product.source')}</a>
            )}
            <Ratings rating={product.rating} />
            <ReviewVideo product={product} />
          </div>
        </article>
      )}
    </Status>
  );
}
