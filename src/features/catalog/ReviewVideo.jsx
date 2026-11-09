import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { embedUrl, youtubeId } from './video.js';

// Embedded YouTube review with the reviewer credited and a link out to YouTube.
export default function ReviewVideo({ product }) {
  const { t } = usePreferences();
  const id = youtubeId(product.review_video_url);
  if (!id) return null;
  const title = product.review_video_title || t('review.title');

  return (
    <section aria-labelledby="review-video" className="grid gap-3 rounded-2xl border border-line p-4">
      <h2 id="review-video" className="font-semibold">{t('review.title')}</h2>
      <div className="aspect-video overflow-hidden rounded-xl bg-ink/5">
        <iframe src={embedUrl(id)} title={title} loading="lazy" className="size-full"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      </div>
      <p className="text-sm">
        <span className="font-medium">{title}</span>
        {product.review_video_channel && <span className="text-muted"> — {product.review_video_channel}</span>}
      </p>
      <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{t('review.note')}</span>
        <a href={product.review_video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-ink underline">
          {t('review.watch')} <Icon name="external" size={14} />
        </a>
      </p>
    </section>
  );
}
