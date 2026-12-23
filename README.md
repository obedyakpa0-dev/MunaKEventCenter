# MunaK Event Centre

Responsive Next.js site with a clickable booking and event-management prototype. Install dependencies with `npm install`, start locally with `npm run dev`, then visit `http://localhost:3000`. The prototype stores sample data in this browser only. It does not send bookings, charge money, or email anyone.

## Client walkthrough access

- Customer portal: `/booking`. Continue with `ama@example.test` or enter another email. The prototype does not ask for or store customer passwords.
- Venue workspace: `/admin`
- Admin email: `manager@munak.test`
- Admin password: `Garden2026!`

These credentials are only a local interface gate and are not secure authentication.

## Reset prototype data

From `/admin`, open `/admin?resetPrototype=1` and confirm **Reset data**. This removes the `munak-booking-prototype-v1` localStorage item and restores sample data on reload. Changes are isolated to the current browser profile.

## Five-minute client demo

1. **0:00–0:40 — Start as a customer.** Open `/booking`, continue as Ama Mensah, and show the booking history and payment status.
2. **0:40–1:25 — Request a space.** Choose “Book a space,” select a space/date and guest count, and submit. Try a date already occupied to show it is blocked.
3. **1:25–2:25 — Review as venue staff.** Open `/admin`, sign in with the README credentials, show the overview/calendar, then approve the new request under Bookings.
4. **2:25–3:05 — Record payment.** Under Payments, record a manual amount against the new confirmed booking. Return to `/booking` and show its updated status and payment history.
5. **3:05–4:05 — Create and publish an event.** In the customer portal, open Tickets and submit a venue event suggestion. In Admin → Events, approve and publish it. Also show how staff can create an event with General and Hosted ticket types.
6. **4:05–5:00 — Issue and validate a ticket.** Open the event page, choose a ticket and get a ticket ID. Open Admin → Check-in, enter the ticket ID, then enter it again to show duplicate entry is rejected.

The small QR graphic is illustrative; use the ticket ID in this prototype. Camera scanning and machine-readable QR generation are production additions.

## Project notes

- All prototype persistence is in `app/booking/data.js`; replace that module's functions with API calls for a real backend.
- The site sends no email and takes no payment. Booking/payment records and event ticketing are local sample data only.
- `PHASE-2.md` and `CONTENT-NEEDED.md` record production requirements and made-up sample content.
- Search engines are blocked through metadata and `robots.txt` while this prototype is in use.
- Dependencies and production build could not be verified in this workspace because npm registry DNS/network access was unavailable in the prior check.
