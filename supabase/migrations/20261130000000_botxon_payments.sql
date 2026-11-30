-- Botxon (QPay) confirmation. Server functions call this only after Botxon's GET /invoices/{id}
-- reports "paid". It matches our transaction reference (sent as orderRef), amount and currency,
-- then updates payment and order together. Repeated or late confirmations return already_paid.
create or replace function public.mark_payment_paid(p_ref text, p_invoice_id text, p_amount integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.payments;
begin
  select * into v from public.payments where transaction_ref = p_ref for update;
  if not found then
    return 'unknown_ref';
  end if;
  if v.status = 'paid' then
    return 'already_paid';
  end if;
  if v.amount_mnt is distinct from p_amount or v.currency <> 'MNT' then
    return 'amount_mismatch';
  end if;
  -- Money was taken, so even a payment marked expired/failed is recorded as paid.
  update public.payments set status = 'paid', invoice_id = p_invoice_id where id = v.id;
  update public.orders set payment_status = 'paid' where id = v.order_id;
  return 'paid';
end;
$$;

revoke execute on function public.mark_payment_paid(text, text, integer) from public, anon, authenticated;
grant execute on function public.mark_payment_paid(text, text, integer) to service_role;
