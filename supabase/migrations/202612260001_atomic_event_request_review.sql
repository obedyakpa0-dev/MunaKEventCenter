create function public.review_event_request(
  p_event_request_id uuid,
  p_status public.event_request_status,
  p_reviewed_by uuid
) returns public.event_requests
language plpgsql security definer set search_path = '' as $$
declare
  v_request public.event_requests;
  v_booking public.bookings;
  v_event public.events;
begin
  if coalesce((select auth.role()), '') <> 'service_role' then
    raise exception using errcode = '42501', message = 'Service access is required.';
  end if;
  if p_status not in ('approved', 'rejected') then
    raise exception using errcode = '22023', message = 'Status must be approved or rejected.';
  end if;

  select * into v_request
  from public.event_requests
  where id = p_event_request_id and status = 'pending'
  for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'Pending event request not found.';
  end if;

  if p_status = 'approved' then
    select * into v_booking from public.bookings where id = v_request.booking_id;
    if not found then
      raise exception using errcode = '23503', message = 'The booking for this event request no longer exists.';
    end if;

    insert into public.events (title, event_date, space_id, description, is_public, created_by)
    values (v_request.title, v_request.event_date, v_booking.space_id, v_request.description, true, p_reviewed_by)
    returning * into v_event;

    insert into public.ticket_types (event_id, name, price, capacity)
    values (v_event.id, 'General entry', 0, 80);
  end if;

  update public.event_requests
  set status = p_status, reviewed_by = p_reviewed_by
  where id = v_request.id
  returning * into v_request;
  return v_request;
end;
$$;

revoke all on function public.review_event_request(uuid, public.event_request_status, uuid) from public, anon, authenticated;
grant execute on function public.review_event_request(uuid, public.event_request_status, uuid) to service_role;
