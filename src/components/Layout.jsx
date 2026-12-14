import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { useCart } from '../features/cart/CartProvider.jsx';
import SearchBox from '../features/catalog/SearchBox.jsx';
import { SIZE_CHART_URL } from '../features/catalog/sizeGuide.js';
import ChatWidget from '../features/chat/ChatWidget.jsx';
import { useWishlist } from '../features/wishlist/WishlistProvider.jsx';
import { usePreferences } from '../lib/preferences.jsx';
import BrandMark from './BrandMark.jsx';
import Icon from './Icon.jsx';

// Icon buttons carry their text in aria-label (screen readers) and title (hover tooltip).
const SOCIAL = [
  ['facebook', 'Facebook', 'https://www.facebook.com/Garnett1027/'],
  ['instagram', 'Instagram', 'https://www.instagram.com/grnet7u/'],
];
const iconButton = 'relative grid size-10 shrink-0 place-items-center sm:size-11 rounded-full border border-line hover:bg-ink/5';

export default function Layout() {
  const { t, lang, isDark, toggleLang, toggleTheme } = usePreferences();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { count } = useCart();
  const wishlist = useWishlist();
  const { pathname } = useLocation();

  // A new page opens at the top; filter or sort changes on the same page keep the scroll position.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  const navClass = ({ isActive }) => `inline-flex items-center gap-1.5 px-2 py-2 text-sm ${isActive ? 'font-semibold underline underline-offset-8' : 'text-muted hover:text-ink'}`;
  const accountLabel = user ? t('nav.account') : t('nav.signIn');
  const themeLabel = isDark ? t('theme.toLight') : t('theme.toDark');

  return (
    <div className="flex min-h-svh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:p-3">
        {t('nav.skip')}
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-surface/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:gap-x-4 sm:px-6 sm:py-3">
          <Link to="/" className="text-lg sm:text-xl"><BrandMark /></Link>
          <nav className="order-3 flex md:order-none" aria-label="Main">
            <NavLink to="/" end className={navClass}><Icon name="home" className="hidden sm:block" />{t('nav.home')}</NavLink>
            <NavLink to="/shop" className={navClass}><Icon name="grid" className="hidden sm:block" />{t('nav.shop')}</NavLink>
            {isAdmin && <NavLink to="/admin" className={navClass}><Icon name="shield" className="hidden sm:block" />{t('nav.admin')}</NavLink>}
          </nav>
          <SearchBox />
          <div className="order-2 ml-auto flex gap-1.5 sm:gap-2 md:order-none md:ml-0">
            <button type="button" onClick={toggleLang} aria-label={t('lang.switch')} title={t('lang.switch')}
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full border border-line px-2.5 text-sm font-semibold hover:bg-ink/5 sm:min-h-11 sm:gap-1.5 sm:px-3">
              <Icon name="globe" />{lang === 'mn' ? 'EN' : 'MN'}
            </button>
            <button type="button" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel} className={iconButton}>
              <Icon name={isDark ? 'sun' : 'moon'} />
            </button>
            {!authLoading && (
              <Link to={user ? '/account' : '/sign-in'} aria-label={accountLabel} title={accountLabel} className={iconButton}>
                <Icon name="user" />
                {user && <span aria-hidden="true" className="absolute right-1.5 top-1.5 size-2 rounded-full bg-ink" />}
              </Link>
            )}
            <Link to="/wishlist" aria-label={t('wishlist.link', { n: wishlist.count })} title={t('wishlist.title')} className={iconButton}>
              <Icon name="heart" />
              {wishlist.count > 0 && (
                <span aria-hidden="true" className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[0.7rem] font-bold leading-5 text-inverse">
                  {wishlist.count}
                </span>
              )}
            </Link>
            <Link to="/cart" data-cart-icon aria-label={t('cart.link', { n: count })} title={t('cart.title')} className={iconButton}>
              <Icon name="bag" />
              {count > 0 && (
                <span aria-hidden="true" className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[0.7rem] font-bold leading-5 text-inverse">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}

function Footer() {
  const { t } = usePreferences();
  const column = 'grid content-start gap-2 text-sm';
  const link = 'w-fit text-muted hover:text-ink hover:underline';
  return (
    <footer className="mt-16 border-t border-line bg-surface/60 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className={column}>
          <p className="text-lg font-bold tracking-tight">R&amp;G kicks</p>
          <p className="text-muted">{t('footer.about')}</p>
          <ul className="mt-1 flex gap-2" aria-label={t('footer.social')}>
            {SOCIAL.map(([icon, name, href]) => (
              <li key={icon}>
                <a href={href} target="_blank" rel="noopener noreferrer" title={name} aria-label={t('footer.openIn', { name })}
                  className="grid size-11 place-items-center rounded-full border border-line hover:bg-ink hover:text-inverse">
                  <Icon name={icon} size={20} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label={t('footer.shop')} className={column}>
          <p className="eyebrow">{t('footer.shop')}</p>
          <Link to="/shop" className={link}>{t('shop.heading')}</Link>
          <Link to="/shop?height=low" className={link}>{t('filters.quick.low')}</Link>
          <Link to="/shop?height=high" className={link}>{t('filters.quick.high')}</Link>
          <Link to="/shop?sale=sale" className={link}>{t('filters.sale.sale')}</Link>
        </nav>
        <nav aria-label={t('footer.help')} className={column}>
          <p className="eyebrow">{t('footer.help')}</p>
          <p className="flex items-start gap-2 text-muted"><Icon name="truck" className="mt-0.5" />{t('footer.delivery')}</p>
          <Link to="/orders" className={link}>{t('orders.title')}</Link>
          <Link to="/account" className={link}>{t('nav.account')}</Link>
          <Link to="/wishlist" className={link}>{t('wishlist.title')}</Link>
          <Link to="/cart" className={link}>{t('cart.title')}</Link>
          <a href={SIZE_CHART_URL} target="_blank" rel="noreferrer" className={`${link} inline-flex items-center gap-1`}>
            {t('footer.sizes')} <Icon name="external" size={14} />
          </a>
        </nav>
        <div className={column}>
          <p className="eyebrow">{t('footer.info')}</p>
          <p className="flex items-start gap-2 text-muted"><Icon name="shield" className="mt-0.5" />{t('footer.payment')}</p>
          <a href="https://niketown.mn/products?name=kobe" target="_blank" rel="noreferrer" className={`${link} inline-flex items-center gap-1`}>
            {t('footer.source')} <Icon name="external" size={14} />
          </a>
        </div>
      </div>
      {/* Extra bottom room on phones so the floating chat button never covers this line. */}
      <div className="border-t border-line px-4 pb-24 pt-5 sm:px-6 sm:pb-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 text-center text-xs text-muted sm:flex-row sm:justify-between sm:text-left">
          <p>© 2026 R&amp;G kicks · {t('footer.note')}</p>
          <p className="flex items-center gap-2.5">
            <span>{t('footer.by')}</span>
            <span role="img" aria-label="R&G Techworks" className="brand-logo h-5 text-ink" />
          </p>
        </div>
      </div>
    </footer>
  );
}
