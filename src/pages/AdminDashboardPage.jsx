import { Link } from 'react-router';
import Icon from '../components/Icon.jsx';
import Status from '../components/Status.jsx';
import { fetchAllOrders, fetchCustomers, fetchInventory } from '../features/admin/api.js';
import { dashboardStats } from '../features/admin/stats.js';
import { formatMnt } from '../features/catalog/filters.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function AdminDashboardPage() {
  const { t } = usePreferences();
  const { status, data, retry } = useAsync(async () => {
    const [orders, inventory, customers] = await Promise.all([fetchAllOrders(), fetchInventory(), fetchCustomers()]);
    return dashboardStats({ orders, inventory, customers });
  }, 'admin-dashboard');

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-3xl font-bold tracking-tight">{t('admin.tab.dashboard')}</h1>
        <p className="text-sm text-muted">{t('dash.note')}</p>
      </div>
      <Status status={status} retry={retry}>
        {!data ? <p>{t('state.loading')}</p> : (
          <>
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile icon="shield" label={t('dash.paidRevenue')} value={formatMnt(data.paidRevenue)} sub={t('dash.paidOrders', { n: data.paidCount })} />
              <Tile icon="refresh" label={t('dash.pending')} value={formatMnt(data.pendingValue)} sub={t('dash.pendingOrders', { n: data.pendingCount })} />
              <Tile icon="bag" label={t('dash.average')} value={formatMnt(data.averagePaidOrder)} sub={t('dash.fees', { n: formatMnt(data.deliveryFeesPaid) })} />
              <Tile icon="package" label={t('dash.units')} value={data.unitsInOrders} sub={t('dash.statusLine', data.statusCounts)} />
              <Tile icon="user" label={t('admin.tab.customers')} value={data.customers} sub={t('dash.newCustomers', { n: data.newCustomers })} to="/admin/customers" />
              <Tile icon="archive" label={t('dash.stockValue')} value={formatMnt(data.stockValue)} sub={t('dash.stockUnits', { n: data.stockUnits })} to="/admin/inventory" />
              <Tile icon="alert" label={t('dash.lowStock')} value={data.lowStock} sub={t('dash.lowStockHint')} to="/admin/inventory" />
              <Tile icon="grid" label={t('admin.tab.orders')} value={Object.values(data.statusCounts).reduce((a, b) => a + b, 0)} sub={t('dash.allOrders')} to="/admin/orders" />
            </dl>
            <DailyChart series={data.series} />
            <TopProducts rows={data.topProducts} />
          </>
        )}
      </Status>
    </div>
  );
}

function Tile({ icon, label, value, sub, to }) {
  const body = (
    <>
      <dt className="flex items-center gap-2 text-sm text-muted"><Icon name={icon} size={16} />{label}</dt>
      <dd className="text-2xl font-bold tracking-tight">{value}</dd>
      <dd className="text-xs text-muted">{sub}</dd>
    </>
  );
  const box = 'grid content-start gap-1 rounded-2xl border border-line bg-surface p-4';
  return to ? <div className={`${box} relative hover:border-ink`}>{body}<Link to={to} className="absolute inset-0 rounded-2xl" aria-label={label} /></div> : <div className={box}>{body}</div>;
}

// Single-series bar chart: order value placed per day. Ink color (one series, so no legend);
// each column is a hover/focus target with the exact value; a table view sits underneath.
function DailyChart({ series }) {
  const { t, lang } = usePreferences();
  const max = Math.max(...series.map((d) => d.value), 1);
  const dayFormat = new Intl.DateTimeFormat(lang === 'mn' ? 'mn-MN' : 'en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const label = (d) => dayFormat.format(new Date(`${d.day}T00:00:00Z`));

  return (
    <section aria-labelledby="chart-title" className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="chart-title" className="font-semibold">{t('dash.chartTitle')}</h2>
        <p className="text-xs text-muted">{t('dash.chartNote')}</p>
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-2 pb-6">
        <div className="flex h-48 flex-col justify-between text-right text-xs text-muted" aria-hidden="true">
          <span>{formatMnt(max)}</span><span>0</span>
        </div>
        <ol className="relative flex h-48 items-end gap-0.5 border-b border-line pb-0" aria-label={t('dash.chartTitle')}>
          {/* recessive mid gridline */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line" />
          {series.map((d, i) => (
            <li key={d.day} tabIndex={0} aria-label={`${label(d)}: ${formatMnt(d.value)}, ${t('dash.ordersN', { n: d.count })}`}
              className="group relative flex h-full flex-1 flex-col justify-end outline-none">
              <span className="block min-h-0.5 rounded-t bg-ink/80 transition group-hover:bg-ink group-focus-visible:bg-ink"
                style={{ height: `${(d.value / max) * 100}%` }} />
              <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs text-inverse shadow-lg group-hover:block group-focus-visible:block">
                {label(d)} · {formatMnt(d.value)} · {t('dash.ordersN', { n: d.count })}
              </span>
              <span aria-hidden="true" className={`absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.65rem] text-muted ${i % 2 ? 'hidden sm:block' : ''}`}>
                {label(d)}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">{t('dash.asTable')}</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-muted"><tr><th scope="col" className="py-1 font-medium">{t('dash.day')}</th><th scope="col" className="py-1 text-right font-medium">{t('dash.value')}</th><th scope="col" className="py-1 text-right font-medium">{t('admin.tab.orders')}</th></tr></thead>
          <tbody>
            {series.map((d) => (
              <tr key={d.day} className="border-t border-line"><td className="py-1">{label(d)}</td><td className="py-1 text-right">{formatMnt(d.value)}</td><td className="py-1 text-right">{d.count}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function TopProducts({ rows }) {
  const { t } = usePreferences();
  return (
    <section aria-labelledby="top-title" className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
      <h2 id="top-title" className="font-semibold">{t('dash.top')}</h2>
      {rows.length === 0 ? <p className="text-sm text-muted">{t('admin.orders.empty')}</p> : (
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th scope="col" className="py-1 font-medium">{t('admin.tab.products')}</th><th scope="col" className="py-1 text-right font-medium">{t('dash.unitsShort')}</th><th scope="col" className="py-1 text-right font-medium">{t('dash.value')}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-t border-line"><td className="py-2">{r.name}</td><td className="py-2 text-right">{r.units}</td><td className="py-2 text-right">{formatMnt(r.value)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
