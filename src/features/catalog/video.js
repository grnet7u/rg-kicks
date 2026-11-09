// YouTube review links. Same pattern as the review_video_url check in the review_video migration.
const PATTERN = /^https:\/\/(www\.youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})$/;

export const isReviewUrl = (url) => PATTERN.test(url);

export function youtubeId(url) {
  return typeof url === 'string' ? url.match(PATTERN)?.[2] ?? null : null;
}

// Privacy-enhanced embed: youtube-nocookie sets no cookies until the viewer presses play.
export const embedUrl = (id) => `https://www.youtube-nocookie.com/embed/${id}`;
