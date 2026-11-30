import { Link } from 'react-router';
import Icon from '../components/Icon.jsx';
import Status from '../components/Status.jsx';
import { fetchFacetRows, fetchProducts } from '../features/catalog/api.js';
import { formatMnt, parseFilters } from '../features/catalog/filters.js';
import { averageRating, homeSections } from '../features/catalog/home.js';
import ProductCard, { Price, ProductImage } from '../features/catalog/ProductCard.jsx';
import ShoeArt from '../features/catalog/ShoeArt.jsx';
import UpcomingReleases from '../features/catalog/UpcomingReleases.jsx';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

const newest = parseFilters(new URLSearchParams());

export default function HomePage() {
  const { t, lang } = usePreferences();
  const latest = useAsync(() => fetchProducts(newest), 'home');
  const catalog = useAsync(fetchFacetRows, 'home-catalog');
  const s = catalog.data ? homeSections(catalog.data) : null;
  const name = (c) => (lang === 'mn' ? c.name_mn : c.name_en);

  return (
    <div className="grid gap-14">
      {/* Hero */}
      <section className="relative grid items-center gap-8 overflow-hidden rounded-[2rem] border border-line bg-surface px-6 py-10 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:py-14">
        <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-ink/[0.04] blur-2xl" />
        <div className="relative grid content-center gap-5">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1 className="text-4xl font-black leading-[0.95] tracking-tight sm:text-6xl">{t('home.title')}</h1>
          <p className="max-w-xl text-lg text-muted">{t('home.lead')}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/shop" className="btn btn-primary">{t('home.cta')}<Icon name="arrowRight" /></Link>
            <Link to="/shop?sale=sale" className="btn btn-ghost">{t('home.ctaSale')}</Link>
          </div>
        </div>
        {s?.hero && (
          <Link to={`/product/${s.hero.slug}`} className="group relative grid place-items-center rounded-3xl border border-line bg-page/60 px-6 pb-24 pt-24 sm:pt-32">
            <span aria-hidden="true" className="absolute inset-x-0 top-6 text-center text-6xl font-black uppercase tracking-tighter text-ink/[0.06] sm:text-8xl">{s.hero.category.name_en}</span>
            <span className="relative block w-full max-w-xs overflow-hidden rounded-2xl shadow-2xl transition duration-500 group-hover:scale-105">
              <ProductImage product={s.hero} />
            </span>
            <span className="glass absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-semibold">★ {averageRating(s.hero.rating).toFixed(1)} · {t('home.topPick')}</span>
            <span className="glass absolute bottom-4 right-4 grid rounded-2xl px-4 py-2 text-right text-sm">
              <span className="font-semibold">{s.hero.name}</span>
              <span className="text-muted">{formatMnt(s.hero.price_mnt)}</span>
            </span>
          </Link>
        )}
      </section>

      {/* Benefits */}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label={t('home.benefits')}>
        {[
          ['truck', t('home.b.delivery'), t('home.b.deliveryText')],
          ['package', t('home.b.free'), t('home.b.freeText')],
          ['shield', t('home.b.pay'), t('home.b.payText')],
          ['ruler', t('home.b.sizes'), s?.sizeRange ? `EU ${s.sizeRange[0]}–${s.sizeRange[1]}` : '—'],
        ].map(([icon, title, text]) => (
          <li key={icon} className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-inverse"><Icon name={icon} /></span>
            <span className="grid gap-0.5"><span className="font-semibold">{title}</span><span className="text-sm text-muted">{text}</span></span>
          </li>
        ))}
      </ul>

      <Status status={catalog.status} retry={catalog.retry}>
        {!s ? <p>{t('state.loading')}</p> : (
          <>
            {/* Shop by height */}
            <section aria-labelledby="by-height" className="grid gap-4">
              <SectionTitle id="by-height" title={t('home.byHeight')} to="/shop" more={t('home.seeAll')} />
              <div className="grid gap-3 sm:grid-cols-3">
                {s.heights.map((h) => (
                  <Link key={h.height} to={`/shop?height=${h.height}`} className="group relative grid gap-2 overflow-hidden rounded-3xl border border-line bg-surface p-5 hover:border-ink">
                    {h.sample
                      ? <span className="block overflow-hidden rounded-2xl transition duration-300 group-hover:-translate-y-1"><ProductImage product={h.sample} /></span>
                      : <ShoeArt colors={['grey', 'white']} height={h.height} className="w-full transition duration-300 group-hover:-translate-y-1 group-hover:-rotate-3" />}
                    <span className="flex items-baseline justify-between">
                      <span className="text-lg font-bold">{t(`filters.quick.${h.height}`)}</span>
                      <span className="text-sm text-muted">{t('home.count', { n: h.count })}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {/* Collections */}
            <section aria-labelledby="collections" className="grid gap-4">
              <SectionTitle id="collections" title={t('home.collections')} />
              <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
                {s.collections.map((c) => (
                  <li key={c.slug} className="w-40 shrink-0 snap-start sm:w-auto">
                    <Link to={`/shop?collection=${c.slug}`} className="grid gap-2 rounded-2xl border border-line bg-surface p-3 hover:border-ink">
                      <span className="block overflow-hidden rounded-xl"><ProductImage product={c.sample} /></span>
                      <span className="font-semibold leading-tight">{name(c)}</span>
                      <span className="text-xs text-muted">{t('home.count', { n: c.count })}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </Status>

      {/* New arrivals */}
      <section className="grid gap-4" aria-labelledby="new-arrivals" aria-busy={latest.status === 'loading'}>
        <SectionTitle id="new-arrivals" title={t('home.featured')} to="/shop" more={t('home.seeAll')} />
        <Status status={latest.status} retry={latest.retry}>
          {latest.status === 'loading' && !latest.data ? <p>{t('state.loading')}</p> : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {latest.data?.products.slice(0, 3).map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </Status>
      </section>

      <UpcomingReleases />

      {s && s.topRated.length > 0 && (
        <section aria-labelledby="top-rated" className="grid gap-4">
          <SectionTitle id="top-rated" title={t('home.topRated')} note={t('ratings.demo')} />
          <ol className="grid gap-3 lg:grid-cols-3">
            {s.topRated.map((p, i) => (
              <li key={p.slug}>
                <Link to={`/product/${p.slug}`} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-3 hover:border-ink">
                  <span className="w-6 text-center text-2xl font-black text-muted">{i + 1}</span>
                  <span className="block size-20 shrink-0 overflow-hidden rounded-xl"><ProductImage product={p} /></span>
                  <span className="grid gap-1">
                    <span className="line-clamp-2 font-semibold leading-tight">{p.name}</span>
                    <span className="text-sm">★ {averageRating(p.rating).toFixed(1)} <span className="text-muted">/ 10</span></span>
                    <Price product={p} className="text-sm text-muted" />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {s && s.onSale.length > 0 && (
        <section aria-labelledby="sale-band" className="grid gap-6 rounded-[2rem] bg-ink p-6 text-inverse sm:p-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div className="grid gap-3">
            <p className="font-mono text-xs uppercase tracking-[0.2em] opacity-70">{t('filters.sale.sale')}</p>
            <h2 id="sale-band" className="text-3xl font-black tracking-tight sm:text-4xl">{t('home.saleTitle')}</h2>
            <p className="opacity-75">{t('home.saleText', { n: s.onSale.length })}</p>
            <Link to="/shop?sale=sale" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-inverse px-5 font-semibold text-ink">{t('home.ctaSale')}<Icon name="arrowRight" /></Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {s.onSale.map((p) => (
              <li key={p.slug}>
                <Link to={`/product/${p.slug}`} className="grid grid-cols-[5rem_1fr] items-center gap-3 rounded-2xl bg-inverse/10 p-3 hover:bg-inverse/15">
                  <span className="block overflow-hidden rounded-xl bg-inverse"><ProductImage product={p} /></span>
                  <span className="grid gap-1 text-sm">
                    <span className="font-semibold leading-tight">{p.name}</span>
                    <span><span className="font-bold">{formatMnt(p.price_mnt)}</span> <s className="opacity-60">{formatMnt(p.compare_at_mnt)}</s></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function SectionTitle({ id, title, to, more, note }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div className="grid gap-1">
        <h2 id={id} className="text-2xl font-bold tracking-tight">{title}</h2>
        {note && <p className="text-xs text-muted">{note}</p>}
      </div>
      {to && <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium hover:underline">{more}<Icon name="arrowRight" size={16} /></Link>}
    </div>
  );
}
