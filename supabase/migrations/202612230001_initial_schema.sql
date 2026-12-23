-- MunaK Event Centre: core booking, event, ticket, and enquiry schema.
create extension if not exists pgcrypto;

create type public.user_role as enum ('customer', 'admin');
create type public.booking_status as enum ('pending', 'confirmed', 'rejected', 'cancelled');
create type public.enquiry_status as enum ('new', 'contacted', 'confirmed', 'closed');
create type public.event_request_status as enum ('pending', 'approved', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  capacity integer not null check (capacity > 0),
  description text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger spaces_updated_at before update on public.spaces
for each row execute function public.set_updated_at();

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('MK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  space_id uuid not null references public.spaces(id) on delete restrict,
  event_type text not null check (char_length(trim(event_type)) between 1 and 100),
  event_date date not null,
  guest_count integer not null check (guest_count > 0),
  blueprint_notes text not null default '',
  status public.booking_status not null default 'pending',
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_customer_date_idx on public.bookings(customer_id, event_date desc);
create index bookings_space_date_status_idx on public.bookings(space_id, event_date, status);
create trigger bookings_updated_at before update on public.bookings
for each row execute function public.set_updated_at();

create table public.availability_overrides (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  event_date date not null,
  is_available boolean not null,
  note text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (space_id, event_date)
);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(trim(customer_name)) between 2 and 120),
  phone text not null check (char_length(phone) <= 32),
  email text check (email is null or char_length(email) <= 254),
  event_type text not null check (char_length(trim(event_type)) between 1 and 100),
  event_date date,
  guest_count integer check (guest_count is null or guest_count between 1 and 100000),
  message text not null default '' check (char_length(message) <= 5000),
  status public.enquiry_status not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enquiries_status_created_idx on public.enquiries(status, created_at desc);
create trigger enquiries_updated_at before update on public.enquiries
for each row execute function public.set_updated_at();

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 160),
  event_date date not null,
  space_id uuid references public.spaces(id) on delete set null,
  description text not null default '',
  is_public boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_public_date_idx on public.events(event_date) where is_public;
create trigger events_updated_at before update on public.events
for each row execute function public.set_updated_at();

create table public.ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  price numeric(12,2) not null default 0 check (price >= 0),
  capacity integer not null check (capacity > 0),
  created_at timestamptz not null default now(),
  unique (event_id, name)
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique default ('MK-TKT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  event_id uuid not null references public.events(id) on delete restrict,
  ticket_type_id uuid not null references public.ticket_types(id) on delete restrict,
  owner_id uuid references public.profiles(id) on delete set null,
  attendee_name text not null,
  attendee_email text not null,
  price_paid numeric(12,2) not null default 0 check (price_paid >= 0),
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);
create index tickets_event_owner_idx on public.tickets(event_id, owner_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  method text not null,
  reference text,
  note text not null default '',
  recorded_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index payments_booking_date_idx on public.payments(booking_id, paid_at desc);

create table public.event_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  event_date date not null,
  description text not null default '',
  status public.event_request_status not null default 'pending',
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index event_requests_status_created_idx on public.event_requests(status, created_at desc);
create trigger event_requests_updated_at before update on public.event_requests
for each row execute function public.set_updated_at();

-- Atomic booking creation: enforce active space, capacity, availability overrides,
-- and no overlapping pending/confirmed booking for the same space and date.
create function public.request_booking(
  p_customer_id uuid,
  p_space_id uuid,
  p_event_type text,
  p_event_date date,
  p_guest_count integer,
  p_blueprint_notes text default ''
) returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  v_space public.spaces;
  v_booking public.bookings;
  v_override boolean;
begin
  if (select auth.role()) <> 'service_role' and p_customer_id is distinct from (select auth.uid()) then
    raise exception using errcode = '42501', message = 'Customer identity does not match the signed-in user.';
  end if;
  select * into v_space from public.spaces where id = p_space_id and is_active for update;
  if not found then raise exception using errcode = 'P0001', message = 'This space is not available.'; end if;
  if p_guest_count > v_space.capacity then raise exception using errcode = 'P0001', message = 'Guest count exceeds this space capacity.'; end if;
  if p_event_date < current_date then raise exception using errcode = 'P0001', message = 'The selected date has already passed.'; end if;
  select is_available into v_override from public.availability_overrides where space_id = p_space_id and event_date = p_event_date;
  if v_override is false then raise exception using errcode = 'P0001', message = 'This space is unavailable on the selected date.'; end if;
  if exists (select 1 from public.bookings where space_id = p_space_id and event_date = p_event_date and status in ('pending', 'confirmed')) then
    raise exception using errcode = 'P0001', message = 'This space already has a booking request for the selected date.';
  end if;
  insert into public.bookings (customer_id, space_id, event_type, event_date, guest_count, blueprint_notes)
  values (p_customer_id, p_space_id, trim(p_event_type), p_event_date, p_guest_count, coalesce(p_blueprint_notes, ''))
  returning * into v_booking;
  return v_booking;
end;
$$;

create function public.issue_ticket(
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

create function public.check_in_ticket(p_ticket_code text) returns public.tickets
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

alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.bookings enable row level security;
alter table public.availability_overrides enable row level security;
alter table public.enquiries enable row level security;
alter table public.events enable row level security;
alter table public.ticket_types enable row level security;
alter table public.tickets enable row level security;
alter table public.payments enable row level security;
alter table public.event_requests enable row level security;

create policy "Users read their profile; admins read all" on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_admin()));
create policy "Users update their customer profile" on public.profiles for update to authenticated
using (id = (select auth.uid()) and role = 'customer') with check (id = (select auth.uid()) and role = 'customer');
create policy "Active spaces are visible" on public.spaces for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "Admins manage spaces" on public.spaces for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Customers read their bookings; admins read all" on public.bookings for select to authenticated
using (customer_id = (select auth.uid()) or (select public.is_admin()));
create policy "Customers cancel their pending or confirmed bookings" on public.bookings for update to authenticated
using (customer_id = (select auth.uid()) and status in ('pending', 'confirmed'))
with check (customer_id = (select auth.uid()) and status = 'cancelled');
create policy "Admins manage bookings" on public.bookings for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Availability visible to signed in users" on public.availability_overrides for select to authenticated using (true);
create policy "Admins manage availability" on public.availability_overrides for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage enquiries" on public.enquiries for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Public events visible; admins see drafts" on public.events for select to anon, authenticated
using (is_public or (select public.is_admin()));
create policy "Admins manage events" on public.events for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Public ticket types for public events" on public.ticket_types for select to anon, authenticated
using (exists (select 1 from public.events e where e.id = event_id and e.is_public) or (select public.is_admin()));
create policy "Admins manage ticket types" on public.ticket_types for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Owners and admins read tickets" on public.tickets for select to authenticated
using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "Admins manage tickets" on public.tickets for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Customers and admins read payments" on public.payments for select to authenticated
using (exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = (select auth.uid())) or (select public.is_admin()));
create policy "Admins manage payments" on public.payments for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Customers and admins read event requests" on public.event_requests for select to authenticated
using (customer_id = (select auth.uid()) or (select public.is_admin()));
create policy "Admins manage event requests" on public.event_requests for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Seed spaces may be edited or removed after the venue verifies capacities.
insert into public.spaces (name, capacity, description, sort_order) values
  ('Garden Pavilion', 180, 'Open-air celebrations, receptions and evening gatherings.', 1),
  ('Grand Hall', 320, 'Large receptions, conferences and family celebrations.', 2),
  ('Terrace Room', 90, 'Intimate dinners, workshops and smaller celebrations.', 3)
on conflict (name) do nothing;
