import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import Icon from '../components/Icon.jsx';
import Status from '../components/Status.jsx';
import { fetchFacetRows, fetchProducts } from '../features/catalog/api.js';
import FilterSidebar, { useOptionLabel } from '../features/catalog/FilterSidebar.jsx';
import ProductCard from '../features/catalog/ProductCard.jsx';
import { activeFilters, clearFilters, facetOptions, PAGE_SIZE, parseFilters, SORTS, toggleFilter } from '../features/catalog/filters.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function ShopPage() {
  const { t, lang } = usePreferences();
  // The URL is the single owner of filter state, so links, refresh and back keep the same results.
  const [params, setParams] = useSearchParams();
  const filters = parseFilters(params);
  const { status, data, retry } = useAsync(() => fetchProducts(filters), params.toString());
  const facets = useAsync(fetchFacetRows, 'facets');
  const options = facets.data ? facetOptions(facets.data) : null;
  const label = useOptionLabel(options);
  const [sidebarOpen, setSidebarOpen] = useState(true); // desktop "Hide Filters"
  const drawer = useRef(null);

  const chips = activeFilters(filters);
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const toggle = (facet, value) => setParams(toggleFilter(params, facet, value));
  const clearAll = () => setParams(clearFilters(params));
  const oneCollection = filters.collection.length === 1 && options?.collectionNames[filters.collection[0]];
  const title = oneCollection ? (lang === 'mn' ? oneCollection.name_mn : oneCollection.name_en) : t('shop.heading');

  function setSort(sort) {
    const next = new URLSearchParams(params);
    next.set('sort', sort);
    next.delete('page');
    setParams(next);
  }

  function goTo(page) {
    const next = new URLSearchParams(params);
    next.set('page', page);
    setParams(next);
    window.scrollTo({ top: 0 });
  }

  const sidebar = options && <FilterSidebar filters={filters} options={options} onToggle={toggle} />;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">
          {title}
          {data && <span className="font-normal text-muted"> ({data.total})</span>}
          {filters.q && <span className="block text-base font-normal text-muted">“{filters.q}”</span>}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setSidebarOpen((o) => !o)} aria-expanded={sidebarOpen} aria-controls="filter-sidebar"
            className="btn btn-ghost hidden lg:inline-flex">
            {sidebarOpen ? t('filters.hide') : t('filters.show')} <Icon name="sliders" />
          </button>
          <button type="button" onClick={() => drawer.current?.showModal()} className="btn btn-ghost lg:hidden">
            {t('filters.title')}{chips.length > 0 && ` (${chips.length})`} <Icon name="sliders" />
          </button>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted">{t('shop.sort')}</span>
            <select value={filters.sort} onChange={(e) => setSort(e.target.value)} className="min-h-11 rounded-full border border-line bg-surface px-3">
              {SORTS.map((s) => <option key={s} value={s}>{t(`shop.sort.${s}`)}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className={`grid gap-8 ${sidebarOpen ? 'lg:grid-cols-[15rem_1fr]' : ''}`}>
        {sidebarOpen && (
          <aside id="filter-sidebar" aria-label={t('filters.title')} className="hidden lg:block">
            <div className="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto pr-2">
              {sidebar ?? <p className="text-sm text-muted">{t('state.loading')}</p>}
            </div>
          </aside>
        )}

        <Status status={status} retry={retry}>
          <section aria-busy={status === 'loading'} aria-live="polite" className={`grid content-start gap-4 ${status === 'loading' ? 'opacity-60' : ''}`}>
            {chips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {chips.map(({ facet, value }) => (
                  <button key={`${facet}-${value}`} type="button" onClick={() => toggle(facet, value)}
                    aria-label={t('filters.remove', { name: label(facet, value) })}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-sm hover:border-ink">
                    {label(facet, value)} <Icon name="x" className="size-3.5" />
                  </button>
                ))}
                <button type="button" onClick={clearAll} className="min-h-9 px-2 text-sm font-medium underline">{t('filters.clearAll')}</button>
              </div>
            )}

            {!data ? <p>{t('state.loading')}</p> : data.products.length === 0 ? (
              <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-line p-10 text-center">
                <p>{t('shop.empty')}</p>
                {chips.length > 0 && <button type="button" onClick={clearAll} className="btn btn-primary">{t('filters.reset')}</button>}
              </div>
            ) : (
              <div className={`grid grid-cols-2 gap-4 ${sidebarOpen ? 'xl:grid-cols-3' : 'lg:grid-cols-3'}`}>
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
          </section>
        </Status>
      </div>

      {/* Mobile drawer: <dialog> gives focus trapping, Escape to close and focus return for free. */}
      <dialog ref={drawer} aria-labelledby="filters-drawer-title"
        className="m-0 ml-auto h-dvh max-h-none w-[min(24rem,100%)] max-w-none bg-surface text-ink backdrop:bg-black/50 backdrop:backdrop-blur-sm">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 id="filters-drawer-title" className="text-lg font-semibold">{t('filters.title')}</h2>
            <button type="button" onClick={() => drawer.current.close()} className="btn btn-ghost px-3">
              <Icon name="x" label={t('filters.close')} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-3">{sidebar}</div>
          <div className="grid grid-cols-2 gap-2 border-t border-line p-4">
            <button type="button" onClick={clearAll} disabled={chips.length === 0} className="btn btn-ghost">{t('filters.clearAll')}</button>
            <button type="button" onClick={() => drawer.current.close()} className="btn btn-primary">
              {t('filters.showResults')}{data && ` (${data.total})`}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
