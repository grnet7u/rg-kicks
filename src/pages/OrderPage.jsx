import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import Icon from '../components/Icon.jsx';
import Status from '../components/Status.jsx';
import { formatMnt } from '../features/catalog/filters.js';
import { checkPayment, fetchOrder } from '../features/orders/api.js';
import CancelOrder from '../features/orders/CancelOrder.jsx';
import { districtLabel } from '../features/orders/delivery.js';
import { ProductImage } from '../features/catalog/ProductCard.jsx';
import PaymentDialog from '../features/orders/PaymentDialog.jsx';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function OrderPage() {
  const { id } = useParams();
  const { t, lang } = usePreferences();
  // Checkout navigates here with { pay: true } so the payment window opens right away.
  const [paying, setPaying] = useState(Boolean(useLocation().state?.pay));
  const validId = /^\d+$/.test(id);
  // RLS returns nothing for another customer's order, which shows as "not found".
  // Every load (and each payment-window refresh) first asks the server to re-check QPay.
  const { status, data: order, retry } = useAsync(() => (validId ? checkPayment(Number(id)).then(() => fetchOrder(id)) : Promise.resolve(null)), id);

  if (status === 'loading' && !order) return <p>{t('state.loading')}</p>;

  return (
    <Status status={status} retry={retry}>
      {!order ? (
        <div className="grid justify-items-start gap-4">
          <h1 className="text-2xl font-semibold">{t('orders.notFound')}</h1>
          <Link to="/orders" className="underline">{t('orders.back')}</Link>
        </div>
      ) : (
        <article className="grid gap-6">
          <Link to="/orders" className="w-fit text-sm text-muted underline">{t('orders.back')}</Link>
          <h1 className="text-3xl font-bold tracking-tight">{t('orders.number', { id: order.id })}</h1>

          <dl className="grid gap-3 rounded-2xl border border-line p-5 sm:grid-cols-2">
            <div><dt className="text-sm text-muted">{t('orders.payment')}</dt><dd className="font-semibold">{t(`payment.${order.payment_status}`)}</dd></div>
            <div><dt className="text-sm text-muted">{t('orders.fulfillment')}</dt><dd className="font-semibold">{t(`fulfillment.${order.fulfillment_status}`)}</dd></div>
          </dl>
          {order.payment_status === 'pending' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line p-4">
              <p role="status" className="text-sm text-muted">{t('orders.awaitingPayment')}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setPaying(true)} className="btn btn-primary"><Icon name="zap" />{t('pay.open')}</button>
                <CancelOrder order={order} onDone={retry} />
              </div>
            </div>
          )}
          <PaymentDialog order={order} open={paying} onClose={() => setPaying(false)} onRefresh={retry} refreshing={status === 'loading'} />

          <section aria-labelledby="order-items" className="grid gap-3">
            <h2 id="order-items" className="text-lg font-semibold">{t('orders.items')}</h2>
            <ul className="grid gap-2">
              {order.order_items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-line p-3 text-sm">
                  <span className="flex items-center gap-3">
                    {item.variant?.product
                      ? <span className="block size-16 shrink-0 overflow-hidden rounded-lg"><ProductImage product={item.variant.product} /></span>
                      : <span aria-hidden="true" className="size-16 shrink-0 rounded-lg bg-ink/5" />}
                    {item.variant?.product
                      ? <Link to={`/product/${item.variant.product.slug}`} className="hover:underline">{item.product_name} · EU {Number(item.size_eu)} × {item.quantity}</Link>
                      : <span>{item.product_name} · EU {Number(item.size_eu)} × {item.quantity}</span>}
                  </span>
                  <span>{formatMnt(item.unit_price_mnt * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-[1fr_auto] gap-2 text-sm sm:ml-auto sm:w-72">
              <dt>{t('cart.subtotal')}</dt><dd>{formatMnt(order.subtotal_mnt)}</dd>
              <dt>{t('cart.delivery')}</dt><dd>{order.delivery_fee_mnt === 0 ? t('cart.free') : formatMnt(order.delivery_fee_mnt)}</dd>
              <dt className="text-base font-semibold">{t('cart.total')}</dt><dd className="text-base font-semibold">{formatMnt(order.total_mnt)}</dd>
            </dl>
          </section>

          <section aria-labelledby="order-delivery" className="grid gap-1 text-sm">
            <h2 id="order-delivery" className="text-lg font-semibold">{t('orders.delivery')}</h2>
            <p>{districtLabel(order.district, lang)}, {t('checkout.city')}</p>
            <p className="whitespace-pre-line">{order.address}</p>
            <p>{order.phone}</p>
          </section>
        </article>
      )}
    </Status>
  );
}
