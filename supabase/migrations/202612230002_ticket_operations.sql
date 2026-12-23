-- Ticket issuance and check-in are atomic to prevent overselling or duplicate entry.
create or replace function public.issue_ticket(
  p_event_id uuid,
  p_ticket_type_id uuid,
  p_attendee_name text,
  p_attendee_email text
) returns public.tickets
language plpgsql security definer set search_path = '' as $$
declare
  v_type public.ticket_types;
  v_event public.events;
  v_ticket public.tickets;
  v_issued integer;
begin
  select * into v_event from public.events where id = p_event_id and is_public;
  if not found then raise exception using errcode = 'P0001', message = 'This event is not available.'; end if;
  select * into v_type from public.ticket_types where id = p_ticket_type_id and event_id = p_event_id for update;
  if not found then raise exception using errcode = 'P0001', message = 'This ticket type is not available.'; end if;
  if v_type.price > 0 then raise exception using errcode = 'P0001', message = 'Online payment is not configured for paid tickets.'; end if;
  select count(*) into v_issued from public.tickets where ticket_type_id = p_ticket_type_id;
  if v_issued >= v_type.capacity then raise exception using errcode = 'P0001', message = 'This ticket type is sold out.'; end if;
  insert into public.tickets (event_id, ticket_type_id, attendee_name, attendee_email, price_paid)
  values (p_event_id, p_ticket_type_id, trim(p_attendee_name), lower(trim(p_attendee_email)), v_type.price)
  returning * into v_ticket;
  return v_ticket;
end;
$$;

create or replace function public.check_in_ticket(p_ticket_code text) returns public.tickets
language plpgsql security definer set search_path = '' as $$
declare
  v_ticket public.tickets;
begin
  if (select auth.role()) <> 'service_role' and not (select public.is_admin()) then
    raise exception using errcode = '42501', message = 'Venue management access is required.';
  end if;
  select * into v_ticket from public.tickets where ticket_code = upper(trim(p_ticket_code)) for update;
  if not found then raise exception using errcode = 'P0001', message = 'Ticket not found.'; end if;
  if v_ticket.checked_in_at is not null then raise exception using errcode = 'P0001', message = 'This ticket has already been used.'; end if;
  update public.tickets set checked_in_at = now() where id = v_ticket.id returning * into v_ticket;
  return v_ticket;
end;
$$;
