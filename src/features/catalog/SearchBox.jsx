import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { supabase } from '../../lib/supabase.js';
import { useAsync } from '../../lib/useAsync.js';
import { fetchProducts } from './api.js';
import { parseFilters } from './filters.js';
import { Price, ProductImage } from './ProductCard.jsx';

const DEBOUNCE_MS = 200;
const noFilters = parseFilters(new URLSearchParams());

// Header search with a live grid of matching shoes. Enter still opens the full /shop results.
export default function SearchBox() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  // Follow the URL (e.g. Clear All, back button) and close the panel after navigation.
  useEffect(() => { setText(params.get('q') ?? ''); setOpen(false); }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const id = setTimeout(() => setQuery(text.trim()), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [text]);

  // useAsync ignores responses for an older query, so fast typing never shows stale results.
  const results = useAsync(() => (query && supabase ? fetchProducts({ ...noFilters, q: query }) : Promise.resolve(null)), query);
  const showPanel = open && query.length > 0;

  function submit(event) {
    event.preventDefault();
    setOpen(false);
    navigate(text.trim() ? `/shop?q=${encodeURIComponent(text.trim())}` : '/shop');
  }

  return (
    <form ref={box} role="search" onSubmit={submit} className="relative order-last min-w-0 flex-1 basis-40 md:order-none md:ml-auto md:w-72 md:flex-none"
      // First Escape closes the panel; preventDefault stops Chrome's search field from also clearing the text.
      onKeyDown={(e) => { if (e.key === 'Escape' && showPanel) { e.preventDefault(); setOpen(false); } }}
      onBlur={(e) => !box.current.contains(e.relatedTarget) && setOpen(false)}>
      <label htmlFor="site-search" className="sr-only">{t('search.label')}</label>
      <span className="relative block">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input id="site-search" name="q" type="search" autoComplete="off" value={text} placeholder={t('search.placeholder')}
          onChange={(e) => { setText(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          aria-expanded={showPanel} aria-controls="search-results"
          className="min-h-11 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-sm" />
      </span>

      {showPanel && (
        <div id="search-results" aria-live="polite"
          className="glass-strong absolute right-0 top-full z-50 mt-2 grid w-[min(36rem,calc(100vw-2rem))] gap-3 rounded-2xl p-3 shadow-2xl">
          {!results.data ? <p className="p-2 text-sm text-muted">{t('state.loading')}</p>
            : results.data.products.length === 0 ? <p className="p-2 text-sm">{t('search.none', { q: query })}</p> : (
              <>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {results.data.products.map((p) => (
                    <li key={p.id}>
                      <Link to={`/product/${p.slug}`} className="grid gap-1 rounded-xl border border-line bg-surface p-2 text-xs hover:border-ink">
                        <ProductImage product={p} className="rounded-lg" />
                        <span className="line-clamp-2 font-semibold"><Highlight text={p.name} match={query} /></span>
                        <Price product={p} className="text-muted" />
                        <span className="text-muted">{t(`filters.height.${p.height}`)}{p.colors?.length > 0 && ` · ${p.colors.map((c) => t(`filters.color.${c}`)).join(', ')}`}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link to={`/shop?q=${encodeURIComponent(query)}`} className="flex items-center justify-between rounded-xl px-2 py-1 text-sm font-medium hover:bg-ink/5">
                  {t('search.all', { n: results.data.total })}<Icon name="arrowRight" size={16} />
                </Link>
              </>
            )}
        </div>
      )}
    </form>
  );
}

// Bolds the typed characters inside the product name.
function Highlight({ text, match }) {
  const at = text.toLowerCase().indexOf(match.toLowerCase());
  if (at < 0 || !match) return text;
  return <>{text.slice(0, at)}<mark className="bg-transparent font-black text-ink underline">{text.slice(at, at + match.length)}</mark>{text.slice(at + match.length)}</>;
}
