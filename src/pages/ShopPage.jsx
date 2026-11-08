import { useSearchParams } from 'react-router';
import Status from '../components/Status.jsx';
import { fetchCategories, fetchProducts } from '../features/catalog/api.js';
import ProductCard from '../features/catalog/ProductCard.jsx';
import { PAGE_SIZE, SORTS, parseFilters } from '../features/catalog/filters.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

const field = 'min-h-11 rounded-xl border border-line bg-surface px-3';

export default function ShopPage() {
  const { t, lang } = usePreferences();
  // The URL is the single owner of filter state, so links and refresh keep the same results.
  const [params, setParams] = useSearchParams();
  const filters = parseFilters(params);
  const { status, data, retry } = useAsync(() => fetchProducts(filters), params.toString());
  const categories = useAsync(fetchCategories, 'categories');
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function apply(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    if (filters.q) next.set('q', filters.q);
    for (const name of ['category', 'min', 'max', 'sort']) {
      const value = form.get(name);
      if (value) next.set(name, value);
    }
    setParams(next); // new filters always start at page 1
  }

  function goTo(page) {
    const next = new URLSearchParams(params);
    next.set('page', page);
    setParams(next);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold tracking-tight">
        {t('shop.title')}{filters.q && <span className="text-muted"> · “{filters.q}”</span>}
      </h1>

      {/* key remounts the form so its defaults follow the URL (Clear/back) and the late-loading category list */}
      <form key={`${params}|${categories.status}`}onSubmit={apply} className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-surface p-4 md:grid-cols-6 md:items-end">
        <label className="col-span-2 grid gap-1 text-sm">
          {t('shop.category')}
          <select name="category" defaultValue={filters.category} className={field}>
            <option value="">{t('shop.allCategories')}</option>
            {categories.data?.map((c) => (
              <option key={c.slug} value={c.slug}>{lang === 'mn' ? c.name_mn : c.name_en}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          {t('shop.minPrice')}
          <input name="min" type="number" min="0" step="1000" inputMode="numeric" defaultValue={filters.minPrice ?? ''} className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          {t('shop.maxPrice')}
          <input name="max" type="number" min="0" step="1000" inputMode="numeric" defaultValue={filters.maxPrice ?? ''} className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          {t('shop.sort')}
          <select name="sort" defaultValue={filters.sort} className={field}>
            {SORTS.map((s) => <option key={s} value={s}>{t(`shop.sort.${s}`)}</option>)}
          </select>
        </label>
        <div className="flex gap-2">
          <button className="min-h-11 flex-1 rounded-full bg-ink px-4 font-medium text-inverse">{t('shop.apply')}</button>
          <button type="button" onClick={() => setParams({})} className="min-h-11 flex-1 rounded-full border border-line px-4">{t('shop.reset')}</button>
        </div>
      </form>

      <Status status={status} retry={retry}>
        <section aria-busy={status === 'loading'} aria-live="polite" className={status === 'loading' ? 'opacity-60' : ''}>
          {!data ? <p>{t('state.loading')}</p> : (
            <div className="grid gap-4">
              <p className="text-sm text-muted">{t('shop.count', { n: data.total })}</p>
              {data.products.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line p-10 text-center">{t('shop.empty')}</p>
              ) : (
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                  {data.products.map((p) => <ProductCard key={p.id} product={p} />)}
                </div>
              )}
              {pages > 1 && (
                <nav aria-label="Pagination" className="flex items-center justify-center gap-3">
                  <button type="button" disabled={filters.page <= 1} onClick={() => goTo(filters.page - 1)} className="min-h-11 rounded-full border border-line px-4 disabled:opacity-40">{t('shop.prev')}</button>
                  <span className="text-sm">{t('shop.page', { page: filters.page, pages })}</span>
                  <button type="button" disabled={filters.page >= pages} onClick={() => goTo(filters.page + 1)} className="min-h-11 rounded-full border border-line px-4 disabled:opacity-40">{t('shop.next')}</button>
                </nav>
              )}
            </div>
          )}
        </section>
      </Status>
    </div>
  );
}
