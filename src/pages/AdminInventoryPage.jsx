import { Link } from 'react-router';
import Status from '../components/Status.jsx';
import { Badge } from '../features/admin/AdminLayout.jsx';
import { fetchInventory } from '../features/admin/api.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

const LOW_STOCK = 1; // at or below this a size is flagged

// Stock per product and size. "Held" = units in pending or paid orders (already deducted from stock).
export default function AdminInventoryPage() {
  const { t } = usePreferences();
  const { status, data, retry } = useAsync(fetchInventory, 'admin-inventory');

  const products = [];
  for (const v of data ?? []) {
    let p = products.at(-1);
    if (p?.id !== v.product.id) products.push(p = { ...v.product, variants: [] });
    p.variants.push(v);
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h1 className="text-3xl font-bold tracking-tight">{t('admin.tab.inventory')}</h1>
        <p className="text-sm text-muted">{t('admin.inventory.legend', { n: LOW_STOCK })}</p>
      </div>
      <Status status={status} retry={retry}>
        {!data ? <p>{t('state.loading')}</p> : (
          <ul className="grid gap-3">
            {products.map((p) => {
              const total = p.variants.reduce((s, v) => s + v.stock, 0);
              const held = p.variants.reduce((s, v) => s + v.held, 0);
              return (
                <li key={p.id} className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link to={`/admin/products/${p.id}`} className="font-semibold hover:underline">{p.name}</Link>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge>{t(`admin.status.${p.status}`)}</Badge>
                      <span>{t('admin.inventory.totals', { stock: total, held })}</span>
                    </div>
                  </div>
                  <ul className="flex flex-wrap gap-2">
                    {p.variants.map((v) => (
                      <li key={v.id} className={`grid min-w-20 rounded-xl border px-3 py-2 text-sm ${v.stock <= LOW_STOCK ? 'border-ink border-dashed' : 'border-line'}`}>
                        <span className="eyebrow">EU {Number(v.size_eu)}</span>
                        <span className="font-semibold">{t('admin.inventory.stock', { n: v.stock })}</span>
                        {v.held > 0 && <span className="text-xs text-muted">{t('admin.inventory.held', { n: v.held })}</span>}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </Status>
    </div>
  );
}
