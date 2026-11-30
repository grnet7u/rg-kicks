import { useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { useToast } from '../../components/Toast.jsx';
import { addableQty } from '../cart/cart.js';
import { useCart } from '../cart/CartProvider.jsx';
import { flyToCart } from '../cart/flyToCart.js';
import { useWishlist } from '../wishlist/WishlistProvider.jsx';
import { usePreferences } from '../../lib/preferences.jsx';

// Sits on the white photo, so it keeps a fixed light chip in both themes.
const chip = 'grid size-10 place-items-center rounded-full bg-white/90 text-[#0d0e10] shadow-md ring-1 ring-black/10 transition hover:scale-105 hover:bg-white';

export function WishlistButton({ product, className = '' }) {
  const { t } = usePreferences();
  const wishlist = useWishlist();
  const toast = useToast();
  const saved = wishlist.has(product.slug);
  const label = t(saved ? 'wishlist.remove' : 'wishlist.add', { name: product.name });

  function toggle() {
    wishlist.toggle(product.slug);
    if (!saved) toast(t('wishlist.added'), { action: { label: t('wishlist.title'), to: '/wishlist' } });
  }

  return (
    <button type="button" onClick={toggle} aria-pressed={saved} aria-label={label} title={label} className={`${chip} ${className}`}>
      <Icon name={saved ? 'heartFilled' : 'heart'} size={20} />
    </button>
  );
}

// Size picker on a product card: one tap on a size puts that size in the cart.
export function QuickAdd({ product, cardRef }) {
  const { t } = usePreferences();
  const cart = useCart();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const panel = useRef(null);
  const trigger = useRef(null);
  const sizes = [...(product.product_variants ?? [])].sort((a, b) => a.size_eu - b.size_eu);
  const inCart = (id) => cart.lines.find((l) => l.variantId === id)?.qty ?? 0;

  useEffect(() => {
    if (!open) return undefined;
    panel.current?.querySelector('button:not(:disabled)')?.focus();
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) {
        setOpen(false);
        if (event.type === 'keydown') trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  if (!sizes.length) return null;

  function add(variant) {
    cart.add(variant.id, 1);
    flyToCart(cardRef.current?.querySelector('img'));
    toast(`${product.name} · EU ${Number(variant.size_eu)} — ${t('product.added')}`, { action: { label: t('product.viewCart'), to: '/cart' } });
    setOpen(false);
  }

  const anyLeft = sizes.some((v) => addableQty(v.stock, inCart(v.id)) > 0);
  return (
    <>
      <button ref={trigger} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        aria-label={t('quick.open', { name: product.name })} title={t('quick.pick')} className={`${chip} absolute right-2 top-[calc(100cqw-3rem)]`}>
        <Icon name="bagPlus" size={20} />
      </button>
      {open && (
        <div ref={panel} role="group" aria-label={t('quick.pick')}
          className="absolute inset-x-2 bottom-2 z-10 grid max-h-[calc(100%-1rem)] gap-2 overflow-y-auto rounded-2xl border border-line bg-surface p-2.5 text-ink shadow-2xl sm:p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{anyLeft ? t('quick.pick') : t('quick.none')}</span>
            <button type="button" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-full hover:bg-ink/5">
              <Icon name="x" size={16} label={t('quick.close')} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {sizes.map((v) => {
              const left = addableQty(v.stock, inCart(v.id)) > 0;
              return (
                <button key={v.id} type="button" disabled={!left} onClick={() => add(v)}
                  aria-label={left ? `EU ${Number(v.size_eu)}` : `EU ${Number(v.size_eu)} — ${t('product.soldOut')}`}
                  className="min-h-10 rounded-lg border border-line text-sm font-medium hover:border-ink hover:bg-ink hover:text-inverse disabled:cursor-not-allowed disabled:border-dashed disabled:text-muted disabled:line-through disabled:hover:bg-transparent">
                  {Number(v.size_eu)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
