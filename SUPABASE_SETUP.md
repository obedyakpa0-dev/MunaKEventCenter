# Supabase backend setup

The Express API in `api/` uses a server-only Supabase service role client. Keep the service role key out of all `NEXT_PUBLIC_*` variables and browser code.

## Connect a Supabase project

1. Create a Supabase project and copy its Project URL, publishable/anon key, and `service_role` API key.
2. Copy `.env.example` to `.env.local`, then set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_API_URL` for the Next.js frontend.
3. Copy `api/.env.example` to `api/.env`, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Keep Resend values empty until email notifications are ready.
4. In the Supabase SQL Editor, run `supabase/migrations/202612230001_initial_schema.sql`.
5. In Supabase Authentication settings, add `http://localhost:3000/booking` to the allowed redirect URLs for local email confirmation. Add your deployed booking URL there before production.
6. Create a customer account from `/booking`, confirm its email, then promote that profile to admin from the SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'manager@example.com');
   ```

7. Apply any later migration files in order, including `supabase/migrations/202612230002_ticket_operations.sql`, `supabase/migrations/202612260001_atomic_event_request_review.sql`, and `supabase/migrations/202612260002_customer_booking_cancel_guard.sql`.
8. Start the API from the project root with `npm run api:dev`, and start Next.js with `npm run dev` in another terminal.
9. Check `http://localhost:4000/health`. `databaseReady` becomes `true` after credentials are valid and the migration has run.

The three initial spaces are seed records based on the old browser demo. Verify or edit their names and capacities before using them to accept real booking requests. Free event tickets can be issued. Paid ticket types are blocked until a payment provider is configured; booking payments can currently be recorded by venue management.

## Current API routes

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API and Supabase readiness |
| `GET` | `/api/spaces` | Public | Active venue spaces |
| `POST` | `/api/enquiries` | Public, rate limited | Store an enquiry and optionally notify management via Resend |
| `GET` | `/api/bookings` | Signed-in customer | List the caller's bookings |
| `POST` | `/api/bookings` | Signed-in customer | Create a pending booking with capacity and date conflict checks |
| `PATCH` | `/api/bookings/:id/cancel` | Booking owner | Cancel a pending or confirmed request |
| `GET` | `/api/my/tickets` | Signed-in customer | List tickets purchased with the caller's email |
| `POST` | `/api/event-requests` | Signed-in customer | Suggest an event for a confirmed booking |
| `GET` | `/api/events` | Public | List published events (`?id=` filters one event) |
| `POST` | `/api/events/:id/tickets` | Public | Issue a ticket, checking capacity atomically |
| `GET` | `/api/tickets/:id` | Public | Read a ticket by its unguessable UUID |
| `GET` | `/api/admin/bookings` | Admin | List booking requests |
| `PATCH` | `/api/admin/bookings/:id/status` | Admin | Confirm, reject, or cancel a pending request |
| `GET` | `/api/admin/dashboard` | Admin | Read venue dashboard data |
| `PUT` | `/api/admin/availability` | Admin | Save a space/date override |
| `POST` | `/api/admin/payments` | Admin | Record a payment |
| `POST` | `/api/admin/events` | Admin | Create an event and ticket types |
| `PATCH` | `/api/admin/event-requests/:id/status` | Admin | Approve or reject a suggested event |
| `POST` | `/api/admin/check-in` | Admin | Validate and check in a ticket |

Authenticated routes expect `Authorization: Bearer <Supabase access token>`. Admin access comes from `profiles.role = 'admin'`.

## Database modules

The migrations create profiles and roles, venue spaces, bookings, date overrides, enquiries, public events, ticket types and tickets, payment records, and customer event requests. RLS policies protect direct Supabase access; API admin routes also verify the user's Supabase Auth token and profile role. Booking creation, ticket operations, and event-request approval use database functions so their related capacity checks or record changes happen atomically. A booking trigger also restricts customer updates to cancellation only.

The customer, admin, public event, and ticket screens use Supabase Auth and these API routes. Frontend sign-in uses the public anon key; the API keeps the service role key server-side.
