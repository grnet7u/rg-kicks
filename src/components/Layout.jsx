import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { usePreferences } from '../lib/preferences.jsx';

const button = 'min-h-11 rounded-full border border-line px-4 text-sm font-medium hover:bg-ink/5';

export default function Layout() {
  const { t, lang, isDark, toggleLang, toggleTheme } = usePreferences();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  function search(event) {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  }

  const navClass = ({ isActive }) => `px-2 py-2 text-sm ${isActive ? 'font-semibold underline underline-offset-8' : 'text-muted hover:text-ink'}`;

  return (
    <div className="flex min-h-svh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:p-3">
        {t('nav.skip')}
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-surface/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
          <Link to="/" className="text-xl font-bold tracking-tight">R&amp;G kicks</Link>
          <nav className="flex gap-2" aria-label="Main">
            <NavLink to="/" end className={navClass}>{t('nav.home')}</NavLink>
            <NavLink to="/shop" className={navClass}>{t('nav.shop')}</NavLink>
            {isAdmin && <NavLink to="/admin" className={navClass}>{t('nav.admin')}</NavLink>}
            {!authLoading && (
              <NavLink to={user ? '/account' : '/sign-in'} className={navClass}>{user ? t('nav.account') : t('nav.signIn')}</NavLink>
            )}
          </nav>
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={toggleLang} className={button} aria-label={t('lang.switch')}>
              {lang === 'mn' ? 'EN' : 'MN'}
            </button>
            <button type="button" onClick={toggleTheme} className={button}>
              {isDark ? t('theme.toLight') : t('theme.toDark')}
            </button>
          </div>
          <form role="search" onSubmit={search} className="order-last w-full md:order-none md:w-72">
            <label htmlFor="site-search" className="sr-only">{t('search.label')}</label>
            {/* key resets the field when the URL query changes (e.g. after Clear) */}
            <input
              key={params.get('q') ?? ''}
              id="site-search"
              name="q"
              type="search"
              defaultValue={params.get('q') ?? ''}
              placeholder={t('search.placeholder')}
              className="min-h-11 w-full rounded-full border border-line bg-surface px-4 text-sm"
            />
          </form>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">{t('footer.note')}</footer>
    </div>
  );
}
