create function public.enforce_customer_booking_cancellation() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce((select auth.role()), '') = 'authenticated'
    and not (select public.is_admin()) then
    if (to_jsonb(new) - 'status' - 'updated_at') is distinct from (to_jsonb(old) - 'status' - 'updated_at')
      or old.status not in ('pending', 'confirmed')
      or new.status <> 'cancelled' then
      raise exception using errcode = '42501', message = 'Customers may only cancel their own pending or confirmed bookings.';
    end if;
  end if;
  return new;
end;
$$;

create trigger bookings_customer_cancel_only
before update on public.bookings
for each row execute function public.enforce_customer_booking_cancellation();
