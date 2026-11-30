-- Explicit Data API grants. Newer hosted projects do not auto-grant new public tables to
-- anon/authenticated/service_role, so the earlier migrations worked locally but not on hosted.
-- Grants say which role may try an operation; RLS policies still decide which rows.

-- Start from nothing for browser roles so local and hosted end up identical.
revoke all on all tables in schema public from anon, authenticated;

-- Catalog: everyone reads (RLS: published only); only admins write (RLS: is_admin()).
grant select on public.categories, public.products, public.product_variants,
  public.product_images, public.product_ratings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_variants,
  public.product_images, public.product_ratings to authenticated;

-- Orders, payments, profiles: signed-in users read their own (admins: all). Writes go through
-- server functions with service_role; customers may only edit two profile fields.
grant select on public.orders, public.order_items, public.payments, public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- Server functions (checkout, payment-status, webhook) use service_role, which bypasses RLS.
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
