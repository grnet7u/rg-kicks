-- Phase 2 checkout: one transaction creates the pending order, item snapshots,
-- stock reservation and the initiating payment attempt. Only server code (service_role) calls it.

-- Same rule as src/features/cart/cart.js: free strictly above 300,000 MNT, demo fee otherwise.
create or replace function public.delivery_fee(subtotal integer)
returns integer
language sql
immutable
as $$
  select case when subtotal > 300000 then 0 else 10000 end;
$$;
grant execute on function public.delivery_fee(integer) to anon, authenticated;

-- What the request key promised: normalized items + delivery. A reused key must match it.
alter table public.orders add column request_fingerprint text;

create or replace function public.create_checkout(
  p_user uuid,
  p_request_key uuid,
  p_items jsonb,       -- [{ "variantId": 1, "qty": 2 }, ...]
  p_district text,
  p_address text,
  p_phone text
)
returns table (order_id bigint, transaction_ref text, total_mnt integer, created boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_items jsonb;
  v_fingerprint text;
  v_existing public.orders;
  v_wanted integer;
  v_found integer;
  v_short integer;
  v_subtotal integer;
  v_order_id bigint;
  v_ref text;
begin
  if p_user is null or p_request_key is null then
    raise exception 'bad_request';
  end if;
  if p_district is null or p_district not in (
    'Багануур', 'Багахангай', 'Баянгол', 'Баянзүрх', 'Налайх',
    'Сонгинохайрхан', 'Сүхбаатар', 'Хан-Уул', 'Чингэлтэй'
  ) then
    raise exception 'bad_district';
  end if;
  p_address := btrim(coalesce(p_address, ''));
  if length(p_address) not between 5 and 300 then
    raise exception 'bad_address';
  end if;
  if coalesce(p_phone, '') !~ '^\+?[0-9]{8,12}$' then
    raise exception 'bad_phone';
  end if;

  -- Merge duplicate variants, sort by id. Bad shapes fail the casts or the checks below.
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'bad_items';
  end if;
  select jsonb_agg(jsonb_build_object('variantId', variant_id, 'qty', qty) order by variant_id)
    into v_items
    from (
      select (e ->> 'variantId')::bigint as variant_id, sum((e ->> 'qty')::integer)::integer as qty
      from jsonb_array_elements(p_items) e
      group by 1
    ) merged;
  if exists (
    select 1 from jsonb_to_recordset(v_items) as i("variantId" bigint, qty integer)
    where i."variantId" is null or i.qty is null or i.qty not between 1 and 10
  ) then
    raise exception 'bad_items';
  end if;
  v_fingerprint := md5(v_items::text || '|' || p_district || '|' || p_address || '|' || p_phone);

  -- Serialize retries of the same request key, then answer them with the first result.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text || ':' || p_request_key::text, 0));
  select * into v_existing from public.orders o where o.user_id = p_user and o.request_key = p_request_key;
  if found then
    if v_existing.request_fingerprint is distinct from v_fingerprint then
      raise exception 'request_key_reused';
    end if;
    return query
      select v_existing.id, p.transaction_ref, v_existing.total_mnt, false
      from public.payments p where p.order_id = v_existing.id order by p.id limit 1;
    return;
  end if;

  -- Lock the variants in id order so concurrent checkouts cannot deadlock or oversell.
  create temp table checkout_lines on commit drop as
    select v.id as variant_id, i.qty, v.stock, v.size_eu, pr.name, pr.price_mnt
    from jsonb_to_recordset(v_items) as i("variantId" bigint, qty integer)
    join public.product_variants v on v.id = i."variantId"
    join public.products pr on pr.id = v.product_id and pr.status = 'published'
    order by v.id
    for update of v;

  v_wanted := jsonb_array_length(v_items);
  select count(*), count(*) filter (where stock < qty), coalesce(sum(price_mnt * qty), 0)
    into v_found, v_short, v_subtotal
    from checkout_lines;
  if v_found <> v_wanted then
    raise exception 'variant_unavailable';
  end if;
  if v_short > 0 then
    raise exception 'insufficient_stock';
  end if;

  update public.product_variants v set stock = v.stock - l.qty
    from checkout_lines l where v.id = l.variant_id;

  insert into public.orders (user_id, request_key, request_fingerprint, subtotal_mnt, delivery_fee_mnt,
                             total_mnt, district, address, phone)
    values (p_user, p_request_key, v_fingerprint, v_subtotal, public.delivery_fee(v_subtotal),
            v_subtotal + public.delivery_fee(v_subtotal), p_district, p_address, p_phone)
    returning id into v_order_id;

  insert into public.order_items (order_id, variant_id, product_name, size_eu, quantity, unit_price_mnt)
    select v_order_id, variant_id, name, size_eu, qty, price_mnt from checkout_lines order by variant_id;

  -- Stable reference sent to Bonum; saved before any provider call.
  v_ref := 'RG' || v_order_id || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  insert into public.payments (order_id, transaction_ref, amount_mnt)
    values (v_order_id, v_ref, v_subtotal + public.delivery_fee(v_subtotal));

  drop table checkout_lines;
  return query select v_order_id, v_ref, v_subtotal + public.delivery_fee(v_subtotal), true;
end;
$$;

revoke execute on function public.create_checkout(uuid, uuid, jsonb, text, text, text) from public, anon, authenticated;
grant execute on function public.create_checkout(uuid, uuid, jsonb, text, text, text) to service_role;
