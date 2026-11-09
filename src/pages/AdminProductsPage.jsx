import { useState } from 'react';
import { Link } from 'react-router';
import { Notice } from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';
import Icon from '../components/Icon.jsx';
import Status from '../components/Status.jsx';
import { deleteProduct, fetchAdminProducts, setProductStatus } from '../features/admin/api.js';
import { formatMnt } from '../features/catalog/filters.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function AdminProductsPage() {
  const { t } = usePreferences();
  const products = useAsync(fetchAdminProducts, 'admin-products');
  const [confirmId, setConfirmId] = useState(null);
  const [message, setMessage] = useState({ tone: 'info', text: '' });
  const toast = useToast();

  async function act(action, okKey) {
    setConfirmId(null);
    try {
      await action();
      setMessage({ tone: 'info', text: '' });
      toast(t(okKey));
    } catch (error) {
      // 23503: a variant is referenced by an order, so keep the product and archive it instead
      setMessage({ tone: 'error', text: t(error?.code === '23503' ? 'admin.err.inOrders' : 'state.error') });
    }
    products.retry();
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">{t('admin.products')}</h1>
        <Link to="/admin/products/new" className="btn btn-primary"><Icon name="plus" />{t('admin.new')}</Link>
      </div>
      <Notice tone={message.tone}>{message.text}</Notice>
      <Status status={products.status} retry={products.retry}>
        {!products.data ? <p>{t('state.loading')}</p> : products.data.length === 0 ? <p>{t('admin.empty')}</p> : (
          <ul className="grid gap-3">
            {products.data.map((p) => {
              const stock = p.product_variants.reduce((sum, v) => sum + v.stock, 0);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-surface p-4">
                  <div className="grid min-w-48 flex-1 gap-1">
                    <Link to={`/admin/products/${p.id}`} className="font-semibold underline-offset-4 hover:underline">{p.name}</Link>
                    <span className="text-sm text-muted">
                      {p.category?.name_en} · {formatMnt(p.price_mnt)} · {t('admin.stockTotal', { n: stock })}
                    </span>
                  </div>
                  <span className="eyebrow">{t(`admin.status.${p.status}`)}</span>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/admin/products/${p.id}`} className="btn btn-ghost"><Icon name="pencil" />{t('admin.edit')}</Link>
                    {p.status === 'archived' ? (
                      <button type="button" className="btn btn-ghost" onClick={() => act(() => setProductStatus(p.id, 'draft'), 'admin.restored')}>
                        <Icon name="refresh" />{t('admin.restore')}
                      </button>
                    ) : (
                      <button type="button" className="btn btn-ghost" onClick={() => act(() => setProductStatus(p.id, 'archived'), 'admin.archived')}>
                        <Icon name="archive" />{t('admin.archive')}
                      </button>
                    )}
                    {confirmId === p.id ? (
                      <>
                        <button type="button" autoFocus className="btn btn-primary" onClick={() => act(() => deleteProduct(p.id), 'admin.deleted')}>
                          {t('admin.confirmDelete')}
                        </button>
                        <button type="button" className="btn btn-ghost" onClick={() => setConfirmId(null)}>{t('admin.cancel')}</button>
                      </>
                    ) : (
                      <button type="button" className="btn btn-ghost" onClick={() => setConfirmId(p.id)}>
                        <Icon name="trash" />{t('admin.delete')}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Status>
    </div>
  );
}
