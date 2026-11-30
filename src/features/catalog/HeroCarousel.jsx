import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { formatMnt } from './filters.js';
import { ProductImage } from './ProductCard.jsx';

const AUTOPLAY_MS = 5000;
const arrow = 'absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface/90 shadow-md backdrop-blur hover:bg-surface';

// Home hero: a few shoes, one at a time. Swipe on touch, arrows and dots everywhere.
// Autoplay stops while the pointer or keyboard focus is inside, and for reduced motion.
export default function HeroCarousel({ products }) {
  const { t } = usePreferences();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);
  const n = products.length;
  const go = (i) => setIndex((i + n) % n);

  useEffect(() => {
    if (n < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % n), AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [n, paused]);

  if (!n) return null;

  return (
    <div role="region" aria-roledescription="carousel" aria-label={t('home.newArrival')} className="relative min-w-0"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)} onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touchX.current ?? e.changedTouches[0].clientX);
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      }}>
      <div className="overflow-hidden rounded-3xl">
        <div className="flex transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }}>
          {products.map((p, i) => (
            <Link key={p.slug} to={`/product/${p.slug}`} inert={i !== index}
              role="group" aria-roledescription="slide" aria-label={`${t('home.slide', { n: i + 1, total: n })}: ${p.name}`}
              className="group relative grid w-full shrink-0 justify-items-center gap-4 rounded-3xl border border-line bg-page/60 px-6 pb-6 pt-20 sm:pt-28">
              <span aria-hidden="true" className="absolute inset-x-0 top-6 truncate px-4 text-center text-6xl font-black uppercase tracking-tighter text-ink/[0.06] sm:text-8xl">{p.category.name_en}</span>
              <span className="glass absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-semibold">{t('home.newArrival')}</span>
              <span className="relative block w-full max-w-xs overflow-hidden rounded-2xl shadow-2xl transition duration-500 group-hover:scale-105">
                <ProductImage product={p} />
              </span>
              <span className="glass relative grid w-full max-w-xs rounded-2xl px-4 py-2 text-center text-sm">
                <span className="line-clamp-2 font-semibold">{p.name}</span>
                <span className="text-muted">{formatMnt(p.price_mnt)}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
      {n > 1 && (
        <>
          <button type="button" onClick={() => go(index - 1)} className={`${arrow} left-2`}><Icon name="chevronLeft" label={t('home.prev')} /></button>
          <button type="button" onClick={() => go(index + 1)} className={`${arrow} right-2`}><Icon name="chevronRight" label={t('home.next')} /></button>
          <div className="mt-3 flex justify-center gap-1">
            {products.map((p, i) => (
              <button key={p.slug} type="button" onClick={() => go(i)} aria-current={i === index}
                aria-label={t('home.slide', { n: i + 1, total: n })} className="grid size-8 place-items-center">
                <span className={`block h-2 rounded-full transition-all ${i === index ? 'w-6 bg-ink' : 'w-2 bg-ink/25'}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
