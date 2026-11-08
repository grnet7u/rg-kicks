import { Link } from 'react-router';
import Status from '../components/Status.jsx';
import { fetchProducts } from '../features/catalog/api.js';
import ProductCard from '../features/catalog/ProductCard.jsx';
import { parseFilters } from '../features/catalog/filters.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

const newest = parseFilters(new URLSearchParams());

export default function HomePage() {
  const { t } = usePreferences();
  const { status, data, retry } = useAsync(() => fetchProducts(newest), 'home');

  return (
    <div className="grid gap-10">
      <section className="grid gap-5 rounded-3xl border border-line bg-surface px-6 py-12 sm:px-10 sm:py-16">
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{t('home.title')}</h1>
        <p className="max-w-xl text-lg text-muted">{t('home.lead')}</p>
        <Link to="/shop" className="inline-flex min-h-11 w-fit items-center rounded-full bg-ink px-6 font-medium text-inverse">
          {t('home.cta')}
        </Link>
      </section>
      <section className="grid gap-4" aria-busy={status === 'loading'}>
        <h2 className="text-2xl font-semibold">{t('home.featured')}</h2>
        <Status status={status} retry={retry}>
          {status === 'loading' && !data ? <p>{t('state.loading')}</p> : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {data?.products.slice(0, 3).map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </Status>
      </section>
    </div>
  );
}
