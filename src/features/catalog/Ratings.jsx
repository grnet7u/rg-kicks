import { usePreferences } from '../../lib/preferences.jsx';

export const RATING_KEYS = ['traction', 'cushion', 'support', 'aesthetics', 'technology'];

// Five 1–10 scores as labelled bars. The source label is always shown so demo values are never
// mistaken for real reviews.
export default function Ratings({ rating, compact = false }) {
  const { t, lang } = usePreferences();
  if (!rating) return null;
  const average = RATING_KEYS.reduce((sum, k) => sum + rating[k], 0) / RATING_KEYS.length;
  const bestFor = lang === 'mn' ? rating.best_for_mn : rating.best_for_en;

  return (
    <section aria-label={t('ratings.title')} className={`grid gap-3 ${compact ? '' : 'rounded-2xl border border-line p-4'}`}>
      <div className="flex items-baseline justify-between gap-3">
        {!compact && <h2 className="font-semibold">{t('ratings.title')}</h2>}
        <p className="text-sm"><span className="text-lg font-bold">{average.toFixed(1)}</span><span className="text-muted"> / 10</span></p>
      </div>
      <dl className="grid gap-2 text-sm">
        {RATING_KEYS.map((k) => (
          <div key={k} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-2">
            <dt>{t(`ratings.${k}`)}</dt>
            <dd className="h-2 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
              <span className="block h-full rounded-full bg-ink" style={{ width: `${rating[k] * 10}%` }} />
            </dd>
            <dd className="text-right font-medium">{rating[k]}<span className="sr-only"> / 10</span></dd>
          </div>
        ))}
      </dl>
      {bestFor && <p className="text-sm"><span className="font-medium">{t('ratings.bestFor')}:</span> {bestFor}</p>}
      <p className="text-xs text-muted">
        {rating.source_label === 'demo' ? t('ratings.demo') : (
          rating.source_url ? <a href={rating.source_url} target="_blank" rel="noreferrer" className="underline">{rating.source_label}</a> : rating.source_label
        )}
      </p>
    </section>
  );
}
