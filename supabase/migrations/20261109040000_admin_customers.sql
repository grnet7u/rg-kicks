-- Admin customer list. Emails live in auth.users, which browser roles cannot read, so this
-- security definer function returns them only when the caller's JWT has the admin role.
create or replace function public.admin_customers()
returns table (
  id uuid, email text, full_name text, phone text, role text,
  created_at timestamptz, last_sign_in_at timestamptz, order_count bigint, paid_total_mnt bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, coalesce(p.full_name, ''), coalesce(p.phone, ''),
           coalesce(u.raw_app_meta_data ->> 'role', 'customer'),
           u.created_at, u.last_sign_in_at,
           count(o.id),
           -- revenue counts verified payments only, so pending orders add nothing
           coalesce(sum(o.total_mnt) filter (where o.payment_status = 'paid'), 0)::bigint
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.orders o on o.user_id = u.id
    group by u.id, p.full_name, p.phone
    order by u.created_at desc;
end;
$$;

revoke execute on function public.admin_customers() from public, anon;
grant execute on function public.admin_customers() to authenticated;
