-- Optional YouTube review per product, shown as an embed with the reviewer credited.
-- Only youtube.com/watch?v=<id> or youtu.be/<id> links are accepted.
alter table public.products
  add column review_video_url text check (
    review_video_url ~ '^https://(www\.youtube\.com/watch\?v=|youtu\.be/)[A-Za-z0-9_-]{11}$'),
  add column review_video_title text check (length(review_video_title) <= 150),
  add column review_video_channel text check (length(review_video_channel) <= 80);
