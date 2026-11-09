import { Link } from 'react-router';
import Status from '../components/Status.jsx';
import { Badge } from '../features/admin/AdminLayout.jsx';
import { fetchCustomers } from '../features/admin/api.js';
import { formatMnt } from '../features/catalog/filters.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function AdminCustomersPage() {
  const { t, lang } = usePreferences();
  const { status, data, retry } = useAsync(fetchCustomers, 'admin-customers');
  const date = new Intl.DateTimeFormat(lang === 'mn' ? 'mn-MN' : 'en-GB', { dateStyle: 'medium' });

  return (
    <div className="grid gap-4">
      <h1 className="text-3xl font-bold tracking-tight">{t('admin.tab.customers')}{data && <span className="font-normal text-muted"> ({data.length})</span>}</h1>
      <Status status={status} retry={retry}>
        {!data ? <p>{t('state.loading')}</p> : data.length === 0 ? <p className="text-muted">{t('admin.customers.empty')}</p> : (
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th scope="col" className="p-3 font-medium">{t('admin.customers.customer')}</th>
                  <th scope="col" className="p-3 font-medium">{t('account.phone')}</th>
                  <th scope="col" className="p-3 font-medium">{t('admin.customers.joined')}</th>
                  <th scope="col" className="p-3 text-right font-medium">{t('admin.tab.orders')}</th>
                  <th scope="col" className="p-3 text-right font-medium">{t('admin.customers.paid')}</th>
                </tr>
              </thead>
              <tbody>
                {data.map((c) => (
                  <tr key={c.id} className="border-b border-line last:border-0">
                    <td className="p-3">
                      <span className="font-medium">{c.full_name || '—'}</span> {c.role === 'admin' && <Badge strong>{t('nav.admin')}</Badge>}
                      <span className="block text-muted">{c.email}</span>
                    </td>
                    <td className="p-3">{c.phone || '—'}</td>
                    <td className="p-3">{date.format(new Date(c.created_at))}</td>
                    <td className="p-3 text-right">
                      {c.order_count > 0 ? <Link to={`/admin/orders?customer=${c.id}`} className="underline">{c.order_count}</Link> : 0}
                    </td>
                    <td className="p-3 text-right">{formatMnt(c.paid_total_mnt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Status>
    </div>
  );
}
