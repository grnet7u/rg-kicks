-- Phase 1 schema: catalog, profiles, orders and payments with RLS.
-- Money is integer MNT. Admin = app_metadata.role, which only the server (service role) can set.

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false);
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Catalog ---------------------------------------------------------------

create table public.categories (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_mn text not null,
  name_en text not null
);

create table public.products (
  id bigint generated always as identity primary key,
  category_id bigint not null references public.categories (id),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(trim(name)) > 0),
  description_mn text not null default '',
  description_en text not null default '',
  price_mnt integer not null check (price_mnt > 0),
  source_url text check (source_url ~ '^https://'),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

create table public.product_images (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt text not null default '',
  credit text,
  position integer not null default 0
);
create index product_images_product_idx on public.product_images (product_id);

create table public.product_variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  sku text not null unique,
  size_eu numeric(3, 1) not null check (size_eu > 0),
  stock integer not null default 0 check (stock >= 0),
  unique (product_id, size_eu)
);

-- Profiles (editable fields only; role lives in auth app_metadata) ------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (length(full_name) <= 120),
  phone text not null default '' check (phone = '' or phone ~ '^\+?[0-9]{8,12}$'),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Orders and payments (written only by server code) ---------------------

create table public.orders (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id),
  request_key uuid not null,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'expired')),
  fulfillment_status text not null default 'unfulfilled'
    check (fulfillment_status in ('unfulfilled', 'preparing', 'delivering', 'delivered', 'cancelled')),
  subtotal_mnt integer not null check (subtotal_mnt > 0),
  delivery_fee_mnt integer not null check (delivery_fee_mnt >= 0),
  total_mnt integer not null check (total_mnt = subtotal_mnt + delivery_fee_mnt),
  district text not null,
  address text not null,
  phone text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, request_key)
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  -- restrict keeps order history when someone tries to delete a sold variant
  variant_id bigint not null references public.product_variants (id) on delete restrict,
  product_name text not null,
  size_eu numeric(3, 1) not null,
  quantity integer not null check (quantity > 0),
  unit_price_mnt integer not null check (unit_price_mnt > 0)
);
create index order_items_order_idx on public.order_items (order_id);

create table public.payments (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id),
  transaction_ref text not null unique,
  invoice_id text unique,
  follow_up_url text check (follow_up_url ~ '^https://'),
  amount_mnt integer not null check (amount_mnt > 0),
  currency text not null default 'MNT' check (currency = 'MNT'),
  status text not null default 'initiating'
    check (status in ('initiating', 'pending', 'paid', 'failed', 'expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create trigger payments_touch before update on public.payments
  for each row execute function public.touch_updated_at();

-- Grants: browser roles never write orders, items, payments or profiles' id

revoke insert, update, delete, truncate on public.orders, public.order_items, public.payments
  from anon, authenticated;
revoke all on public.profiles from anon;
revoke insert, update, delete, truncate on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- RLS -------------------------------------------------------------------

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;

create policy "categories readable" on public.categories for select using (true);
create policy "admin writes categories" on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

create policy "published products readable" on public.products for select
  using (status = 'published' or public.is_admin());
create policy "admin writes products" on public.products for all
  using (public.is_admin()) with check (public.is_admin());

create policy "images of published products readable" on public.product_images for select
  using (public.is_admin() or exists (
    select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy "admin writes images" on public.product_images for all
  using (public.is_admin()) with check (public.is_admin());

create policy "variants of published products readable" on public.product_variants for select
  using (public.is_admin() or exists (
    select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy "admin writes variants" on public.product_variants for all
  using (public.is_admin()) with check (public.is_admin());

create policy "own profile or admin reads" on public.profiles for select
  using (id = (select auth.uid()) or public.is_admin());
create policy "own profile updates" on public.profiles for update
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own orders or admin reads" on public.orders for select
  using (user_id = (select auth.uid()) or public.is_admin());
create policy "own order items or admin reads" on public.order_items for select
  using (public.is_admin() or exists (
    select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy "own payments or admin reads" on public.payments for select
  using (public.is_admin() or exists (
    select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));

-- Storage: public-read product images, admin-only writes, 5 MB images only

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp']);

create policy "admin uploads product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin()
              and name ~ '^products/[a-z0-9-]+/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$');
create policy "admin updates product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
create policy "admin deletes product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
