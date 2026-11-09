import { NavLink, Outlet } from 'react-router';
import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';

const TABS = [
  ['/admin', 'admin.tab.dashboard', 'zap'],
  ['/admin/products', 'admin.tab.products', 'grid'],
  ['/admin/orders', 'admin.tab.orders', 'package'],
  ['/admin/customers', 'admin.tab.customers', 'user'],
  ['/admin/inventory', 'admin.tab.inventory', 'archive'],
];

// Shared tab bar for every admin page.
export default function AdminLayout() {
  const { t } = usePreferences();
  return (
    <div className="grid gap-6">
      <nav aria-label={t('nav.admin')} className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {TABS.map(([to, key, icon]) => (
          <NavLink key={to} to={to} end={to === '/admin'}
            className={({ isActive }) => `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium ${isActive ? 'bg-ink text-inverse' : 'border border-line hover:bg-ink/5'}`}>
            <Icon name={icon} />{t(key)}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}

// Small pill used for payment / fulfillment / product status.
export function Badge({ children, strong = false }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${strong ? 'bg-ink text-inverse' : 'border border-line'}`}>{children}</span>;
}
