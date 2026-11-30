import { Link } from 'react-router';
import Status from '../components/Status.jsx';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { formatMnt } from '../features/catalog/filters.js';
import { fetchMyOrders } from '../features/orders/api.js';
import CancelOrder from '../features/orders/CancelOrder.jsx';
import OrderItemsPreview from '../features/orders/OrderItemsPreview.jsx';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function OrdersPage() {
  const { t, lang } = usePreferences();
  const { user } = useAuth();
  const { status, data: orders, retry } = useAsync(() => fetchMyOrders(user.id), user.id);
  const date = new Intl.DateTimeFormat(lang === 'mn' ? 'mn-MN' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold tracking-tight">{t('orders.title')}</h1>
      <Status status={status} retry={retry}>
        {!orders ? <p>{t('state.loading')}</p> : orders.length === 0 ? (
          <div className="grid justify-items-start gap-3">
            <p className="text-muted">{t('orders.empty')}</p>
            <Link to="/shop" className="underline">{t('cart.browse')}</Link>
          </div>
        ) : (
          <ul className="grid gap-3">
            {orders.map((o) => (
              <li key={o.id} className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
                {/* Card header links to the order; each shoe below links to its product page. */}
                <Link to={`/orders/${o.id}`} className="grid gap-1 hover:underline sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-6">
                  <span className="font-semibold">{t('orders.number', { id: o.id })} <span className="font-normal text-muted">· {date.format(new Date(o.created_at))}</span></span>
                  <span className="text-sm">{t(`payment.${o.payment_status}`)}</span>
                  <span className="font-medium">{formatMnt(o.total_mnt)}</span>
                </Link>
                <OrderItemsPreview items={o.order_items} />
                <div className="flex flex-wrap empty:hidden"><CancelOrder order={o} onDone={retry} /></div>
              </li>
            ))}
          </ul>
        )}
      </Status>
    </div>
  );
}
