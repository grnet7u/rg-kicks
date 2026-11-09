-- Performance ratings per product (1–10). source_label says where a rating came from; the seed
-- uses 'demo' because no real reviewer data has been collected. Replace with cited sources later.
create table public.product_ratings (
  product_id bigint primary key references public.products (id) on delete cascade,
  traction smallint not null check (traction between 1 and 10),
  cushion smallint not null check (cushion between 1 and 10),
  support smallint not null check (support between 1 and 10),
  aesthetics smallint not null check (aesthetics between 1 and 10),
  technology smallint not null check (technology between 1 and 10),
  best_for_mn text not null default '' check (length(best_for_mn) <= 200),
  best_for_en text not null default '' check (length(best_for_en) <= 200),
  source_label text not null default 'demo' check (length(source_label) between 1 and 80),
  source_url text check (source_url ~ '^https://')
);

alter table public.product_ratings enable row level security;
create policy "ratings of published products readable" on public.product_ratings for select
  using (public.is_admin() or exists (
    select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy "admin writes ratings" on public.product_ratings for all
  using (public.is_admin()) with check (public.is_admin());
