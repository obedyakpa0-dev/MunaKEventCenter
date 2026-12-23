# Website requirements

## Functional

- Keep the existing public pages and shared MunaK visual design; route Our Venue, Event Blueprint and Enquiries through Services, Booking and Contact respectively.
- Customer portal supports account/profile entry, logout, availability lookup, booking requests, status and payment history, pending cancellation, event suggestions and ticket access.
- Admin portal supports login gate, booking approval/rejection, availability updates, calendar, manual payment records, venue event creation and customer event approval.
- Public event pages issue tickets from configured ticket types. Staff check-in accepts a ticket ID once and rejects repeat use.
- Keep data reads/writes behind `app/booking/data.js`; the prototype uses localStorage and can reset to sample records.
- Prevent search indexing until a production backend and approved content are ready.

## Non-functional

- **Speed:** mobile-first, limited dependencies, responsive layout, no blocking load screen.
- **Mobile:** usable from narrow phones through desktop, with horizontally scrollable admin tabs/tables and touch-sized controls.
- **Accessibility:** semantic sections, labelled inputs, keyboard operable controls, status announcements, adequate contrast and reduced-motion support.
- **Security:** no real passwords or payment credentials in browser storage. Client-side local data is not secure; production needs server validation, protected sessions and access controls.
- **SEO:** unique page metadata, clean routes, sitemap and robots rules. Prototype uses `noindex` metadata and disallows crawling.
- **Reliability:** availability checks include pending and confirmed bookings; repeated ticket check-in is rejected; reset restores the seed dataset.

## Prototype limitations

- No backend, database, real login, email, payment processing, camera scanning or machine-readable ticket QR.
- Sample venue and transaction facts are fictional; see `CONTENT-NEEDED.md`.
- Production build compiles with `next build --webpack`. Visual checks require a browser and remain open.
