-- Filterable product attributes for the shop sidebar.
-- compare_at_mnt is the "was" price: a product is on sale when it is set. The charged
-- price stays price_mnt, so checkout and order snapshots need no change.
alter table public.products
  add column brand text not null default 'Nike' check (length(brand) between 1 and 40),
  add column athlete text not null default '' check (length(athlete) <= 60),
  add column gender text not null default 'unisex' check (gender in ('men', 'women', 'unisex')),
  add column height text not null default 'low' check (height in ('low', 'mid', 'high')),
  add column colors text[] not null default '{}' check (colors <@ array[
    'black', 'blue', 'brown', 'green', 'grey', 'multi', 'orange', 'pink', 'purple', 'red', 'white', 'yellow'
  ]::text[]),
  add column compare_at_mnt integer check (compare_at_mnt > price_mnt);
