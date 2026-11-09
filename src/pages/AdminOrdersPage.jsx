import { Link, useSearchParams } from 'react-router';
import Status from '../components/Status.jsx';
import { Badge } from '../features/admin/AdminLayout.jsx';
import { fetchAllOrders, fetchCustomers } from '../features/admin/api.js';
import { formatMnt } from '../features/catalog/filters.js';
import { districtLabel } from '../features/orders/delivery.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

// Who bought what. ?customer=<uuid> narrows the list to one customer (linked from Customers).
export default function AdminOrdersPage() {
  const { t, lang } = usePreferences();
  const [params] = useSearchParams();
  const customerId = params.get('customer');
  const page = useAsync(async () => {
    const [orders, customers] = await Promise.all([fetchAllOrders(), fetchCustomers()]);
    return { orders, customers: new Map(customers.map((c) => [c.id, c])) };
  }, 'admin-orders');
  const date = new Intl.DateTimeFormat(lang === 'mn' ? 'mn-MN' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

  const orders = page.data?.orders.filter((o) => !customerId || o.user_id === customerId) ?? [];
  const filteredBy = customerId && page.data?.customers.get(customerId);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{t('admin.tab.orders')}</h1>
        {filteredBy && (
          <p className="text-sm">
            {t('admin.orders.for', { name: filteredBy.full_name || filteredBy.email })}{' '}
            <Link to="/admin/orders" className="underline">{t('admin.orders.all')}</Link>
          </p>
        )}
      </div>
      <Status status={page.status} retry={page.retry}>
        {!page.data ? <p>{t('state.loading')}</p> : orders.length === 0 ? <p className="text-muted">{t('admin.orders.empty')}</p> : (
          <ul className="grid gap-3">
            {orders.map((o) => {
              const c = page.data.customers.get(o.user_id);
              return (
                <li key={o.id} className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{t('orders.number', { id: o.id })} <span className="font-normal text-muted">· {date.format(new Date(o.created_at))}</span></p>
                    <div className="flex flex-wrap gap-2">
                      <Badge strong={o.payment_status === 'paid'}>{t(`payment.${o.payment_status}`)}</Badge>
                      <Badge>{t(`fulfillment.${o.fulfillment_status}`)}</Badge>
                    </div>
                  </div>
                  <p className="text-sm">
                    <Link to={`/admin/orders?customer=${o.user_id}`} className="font-medium underline">{c?.full_name || c?.email || o.user_id}</Link>
                    {c?.full_name && <span className="text-muted"> · {c.email}</span>}
                    <span className="text-muted"> · {districtLabel(o.district, lang)}</span>
                  </p>
                  <ul className="grid gap-1 text-sm">
                    {o.order_items.map((i) => (
                      <li key={i.id} className="flex justify-between gap-3">
                        <span>{i.product_name} · EU {Number(i.size_eu)} × {i.quantity}</span>
                        <span className="whitespace-nowrap">{formatMnt(i.unit_price_mnt * i.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-right font-semibold">{t('cart.total')}: {formatMnt(o.total_mnt)}</p>
                </li>
              );
            })}
          </ul>
        )}
      </Status>
    </div>
  );
}
