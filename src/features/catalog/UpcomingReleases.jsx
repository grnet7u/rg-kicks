import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { imageUrl } from './api.js';
import { KOBE_RELEASES, releaseStatus, SNKRS_CHECKED, sortReleases } from './releases.js';
import ShoeArt from './ShoeArt.jsx';

// Upcoming Kobe releases. SNKRS cards link to the SNKRS page (the app opens it on phones where it is
// installed); the rest link to the release report. Nothing here is sold by R&G kicks.
export default function UpcomingReleases() {
  const { t, lang } = usePreferences();
  const day = new Intl.DateTimeFormat(lang === 'mn' ? 'mn-MN' : 'en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const releases = sortReleases(KOBE_RELEASES);

  return (
    <section aria-labelledby="snkrs" className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="grid gap-1">
          <h2 id="snkrs" className="text-2xl font-bold tracking-tight">{t('snkrs.title')}</h2>
          <p className="text-xs text-muted">{t('snkrs.note', { date: SNKRS_CHECKED })}</p>
        </div>
      </div>
      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-5">
        {releases.map((r) => {
          const status = releaseStatus(r);
          const when = r.date ? day.format(new Date(`${r.date}T00:00:00Z`)) : null;
          return (
            <li key={r.url} className="w-56 shrink-0 snap-start sm:w-auto">
              <article className="grid h-full content-between gap-3 rounded-2xl border border-line bg-surface p-3">
                <div className="grid gap-3">
                  <div className="relative grid place-items-center rounded-xl bg-ink/5 px-3 pb-3 pt-9">
                    <span className={`absolute left-2 top-2 z-10 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold ${status === 'upcoming' && r.onSnkrs ? 'bg-ink text-inverse' : 'border border-line bg-surface'}`}>
                      {status === 'released' ? t('snkrs.released', { date: when })
                        : status === 'upcoming' ? (r.onSnkrs ? t('snkrs.coming', { date: when }) : t('snkrs.reported', { date: when }))
                        : t('snkrs.expected', { season: t(`snkrs.season.${r.season}`) })}
                    </span>
                    {r.image ? (
                      <figure className="grid w-full gap-1">
                        <img src={imageUrl({ storage_path: r.image })} alt={r.name} loading="lazy" className="aspect-square w-full rounded-lg bg-white object-contain" />
                        <figcaption className="text-right text-[0.65rem] text-muted">{t('snkrs.photo', { credit: r.credit })}</figcaption>
                      </figure>
                    ) : <ShoeArt colors={r.colors} height={r.height} className="w-full -rotate-6 text-ink drop-shadow-lg" />}
                  </div>
                  <div className="grid gap-0.5">
                    <h3 className="font-semibold leading-tight">{r.name}</h3>
                    <p className="text-xs text-muted">{[r.colorway, r.style].filter(Boolean).map((part, i) => (
                      <span key={part}>{i > 0 && ' · '}<span className={part === r.style ? 'font-mono' : ''}>{part}</span></span>
                    ))}</p>
                    {status === 'upcoming' && r.onSnkrs && <p className="text-xs text-muted">{t('snkrs.time')}</p>}
                  </div>
                </div>
                <a href={r.url} target="_blank" rel="noopener noreferrer" aria-label={t(r.onSnkrs ? 'snkrs.openLabel' : 'snkrs.newsLabel', { name: r.name })}
                  className="btn btn-ghost min-h-10 w-full text-sm">
                  {t(r.onSnkrs ? 'snkrs.open' : 'snkrs.news')}<Icon name="external" size={15} />
                </a>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
