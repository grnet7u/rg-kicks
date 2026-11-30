-- A customer cancels their own unpaid, not yet fulfilled order: stock goes back and the payment
-- is closed as failed. If the QR is paid anyway afterwards, mark_payment_paid still records the
-- money (paid + cancelled), so an admin can see it and refund.
create or replace function public.cancel_order(p_order bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  -- Lock the payment before the order, the same order mark_payment_paid uses, so the two never deadlock.
  perform 1 from public.payments where order_id = p_order for update;
  select * into v_order from public.orders where id = p_order and user_id = auth.uid() for update;
  if not found then
    return 'not_found';
  end if;
  if v_order.payment_status = 'paid' or exists (select 1 from public.payments where order_id = p_order and status = 'paid') then
    return 'already_paid';
  end if;
  if v_order.fulfillment_status <> 'unfulfilled' then
    return 'not_cancellable';
  end if;

  update public.product_variants pv set stock = pv.stock + i.quantity
    from (select variant_id, sum(quantity)::int as quantity from public.order_items where order_id = p_order group by variant_id) i
    where pv.id = i.variant_id;
  update public.payments set status = 'failed' where order_id = p_order;
  update public.orders set fulfillment_status = 'cancelled', payment_status = 'failed' where id = p_order;
  return 'cancelled';
end;
$$;

revoke execute on function public.cancel_order(bigint) from public, anon;
grant execute on function public.cancel_order(bigint) to authenticated;
