# Phase 2: production booking system

## Prototype only

- Browser localStorage is the only data store; it is editable and can be cleared by the user.
- Customer sign-in is an email/profile switch with no password. Admin credentials are hard-coded demo values.
- Availability, booking approval, event publication, payment records, ticket sales and check-in are simulations. No payment is collected and no emails are sent.
- Ticket QR artwork is illustrative. Camera scanning and QR validation are not implemented.

## Needed for a real build

- Backend API and database with server-side validation, availability locking, audit history, backups and access controls.
- Secure customer and staff accounts, password handling, session management, roles and account recovery.
- Payment provider integration, verified callbacks, refunds and reconciliation; never mark a payment complete from browser-only data.
- Email service for booking and ticket receipts, staff alerts, cancellation messages and delivery/error tracking.
- Real ticket QR generation and server-validated check-in, including duplicate-entry protection across devices.
- Privacy notice, retention/deletion controls, anti-spam, monitoring and production security review.

## Proposed additions for the scope

- A customer portal to register/sign in securely, request available spaces/dates, review booking/payment status and manage cancellations.
- An admin workspace for booking decisions, space/date availability, calendar, payment reconciliation and event publishing.
- Public event pages, configurable ticket types, ticket delivery and staff check-in with duplicate-ticket rejection.
- Cross-device persistent records, audit trail, role-based permissions and email/payment integrations.
