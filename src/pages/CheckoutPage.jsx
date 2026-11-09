import { useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { Field, inputClass, Notice, primaryButton } from '../components/Field.jsx';
import Status from '../components/Status.jsx';
import { useToast } from '../components/Toast.jsx';
import { fetchCartVariants } from '../features/cart/api.js';
import { summarizeCart } from '../features/cart/cart.js';
import { useCart } from '../features/cart/CartProvider.jsx';
import { formatMnt } from '../features/catalog/filters.js';
import { createCheckout } from '../features/orders/api.js';
import { DEMO_ADDRESSES, DISTRICTS, districtLabel, validateDelivery } from '../features/orders/delivery.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

// One request key per checkout attempt. Kept across a refresh so a resubmit returns the same order.
const KEY = 'checkoutKey';
function requestKey() {
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved) return saved;
    const key = crypto.randomUUID();
    sessionStorage.setItem(KEY, key);
    return key;
  } catch {
    return crypto.randomUUID();
  }
}
const resetRequestKey = () => { try { sessionStorage.removeItem(KEY); } catch { /* nothing saved */ } };

export default function CheckoutPage() {
  const { t, lang } = usePreferences();
  const cart = useCart();
  const toast = useToast();
  const ids = cart.lines.map((l) => l.variantId);
  const { status, data: variants, retry } = useAsync(() => fetchCartVariants(ids), [...ids].sort().join(','));
  const [state, setState] = useState({ busy: false, errors: {}, error: '' });
  const formRef = useRef(null);

  // The fields are uncontrolled, so a demo address is written straight into the form.
  function fillDemo(demo) {
    const form = formRef.current;
    for (const name of ['district', 'address', 'phone']) form.elements[name].value = demo[name];
    setState((s) => ({ ...s, errors: {}, error: '' }));
    form.elements.address.focus();
  }

  // Checked first: clearing the cart after a placed order must not trigger the empty-cart redirect.
  if (state.placedId) return <Navigate to={`/orders/${state.placedId}`} replace state={{ pay: true }} />;
  if (cart.lines.length === 0) return <Navigate to="/cart" replace />;
  if (!variants) return <Status status={status} retry={retry}><p>{t('state.loading')}</p></Status>;
  const summary = summarizeCart(cart.lines, variants);
  if (!summary.canCheckout) return <Navigate to="/cart" replace />;

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const delivery = {
      district: form.get('district'),
      address: form.get('address').trim(),
      phone: form.get('phone').replace(/\s/g, ''),
    };
    const errors = validateDelivery(delivery);
    if (Object.keys(errors).length) return setState({ busy: false, errors, error: '' });

    setState({ busy: true, errors: {}, error: '' });
    try {
      const order = await createCheckout({ requestKey: requestKey(), items: cart.lines, ...delivery });
      resetRequestKey();
      setState({ busy: false, errors: {}, error: '', placedId: order.orderId });
      cart.clear();
      toast(t('checkout.placed', { id: order.orderId }));
    } catch ({ code }) {
      // A changed cart or address needs a fresh key; stock problems are fixed in the cart.
      if (code === 'request_key_reused') resetRequestKey();
      if (code === 'insufficient_stock' || code === 'variant_unavailable') retry();
      const known = ['request_key_reused', 'insufficient_stock', 'variant_unavailable', 'bad_district', 'bad_address', 'bad_phone'];
      setState({ busy: false, errors: {}, error: t(`checkout.err.${known.includes(code) ? code : 'generic'}`) });
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <form ref={formRef} onSubmit={submit} noValidate className="grid content-start gap-4 rounded-2xl border border-line bg-surface p-5">
        <h1 className="text-3xl font-bold tracking-tight">{t('checkout.title')}</h1>
        <p className="text-sm text-muted">{t('checkout.ubOnly')}</p>
        <section aria-labelledby="demo-addresses" className="grid gap-2 rounded-xl border border-dashed border-line p-3">
          <h2 id="demo-addresses" className="text-sm font-semibold">{t('checkout.demoTitle')}</h2>
          <p className="text-xs text-muted">{t('checkout.demoHint')}</p>
          <ul className="grid gap-2">
            {DEMO_ADDRESSES.map((d) => (
              <li key={d.phone}>
                <button type="button" onClick={() => fillDemo(d)}
                  className="grid w-full gap-0.5 rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm hover:border-ink">
                  <span className="font-medium">{districtLabel(d.district, lang)} · {d.phone}</span>
                  <span className="text-xs text-muted">{d.address}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <Notice tone="error">{state.error}</Notice>

        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">{t('checkout.district')}</span>
          <select name="district" required defaultValue="" className={inputClass} aria-invalid={Boolean(state.errors.district)}>
            <option value="" disabled>{t('checkout.pickDistrict')}</option>
            {DISTRICTS.map((d) => <option key={d.mn} value={d.mn}>{d[lang]}</option>)}
          </select>
          {state.errors.district && <span className="text-xs font-medium">{t(state.errors.district)}</span>}
        </label>

        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">{t('checkout.address')}</span>
          <textarea name="address" required rows={3} maxLength={300} autoComplete="street-address"
            className={`${inputClass} py-2`} aria-invalid={Boolean(state.errors.address)} />
          <span className="text-xs text-muted">{state.errors.address ? t(state.errors.address) : t('checkout.addressHint')}</span>
        </label>

        <Field label={t('account.phone')} name="phone" type="tel" autoComplete="tel" inputMode="tel" required
          aria-invalid={Boolean(state.errors.phone)} hint={state.errors.phone ? t(state.errors.phone) : t('account.phoneHint')} />

        <button className={`${primaryButton} w-fit`} disabled={state.busy}>
          {state.busy ? t('state.loading') : t('checkout.place', { total: formatMnt(summary.total) })}
        </button>
        <p className="text-xs text-muted">{t('checkout.paymentPending')}</p>
      </form>

      <aside aria-labelledby="checkout-summary" className="grid content-start gap-3 rounded-2xl border border-line bg-surface/60 p-5 backdrop-blur-md">
        <h2 id="checkout-summary" className="text-lg font-semibold">{t('cart.summary')}</h2>
        <ul className="grid gap-2 text-sm">
          {summary.items.map((i) => (
            <li key={i.variantId} className="flex justify-between gap-3">
              <span>{i.variant.product.name} · EU {Number(i.variant.size_eu)} × {i.qty}</span>
              <span className="whitespace-nowrap">{formatMnt(i.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-[1fr_auto] gap-2 border-t border-line pt-3 text-sm">
          <dt>{t('cart.subtotal')}</dt><dd>{formatMnt(summary.subtotal)}</dd>
          <dt>{t('cart.delivery')}</dt><dd>{summary.fee === 0 ? t('cart.free') : formatMnt(summary.fee)}</dd>
          <dt className="text-base font-semibold">{t('cart.total')}</dt><dd className="text-base font-semibold">{formatMnt(summary.total)}</dd>
        </dl>
        <p className="text-xs text-muted">{t('cart.deliveryRule')}</p>
        <Link to="/cart" className="text-sm underline">{t('checkout.editCart')}</Link>
      </aside>
    </div>
  );
}
