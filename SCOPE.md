# MunaK Event Centre website scope

The 16-page `MunaK_Event_Centre_Project_Overview_16_Page_Updated.pdf` is the source of truth; its page-by-page requirements are tracked in [SCOPE-CHECKLIST.md](SCOPE-CHECKLIST.md).

## Goal and users

Create a premium, welcoming digital front door that shows the real venue, explains confirmed services and event types, and turns prospective customers into genuine enquiries. Users include couples, families, parents planning baby showers, organisations where supported by the venue, and event planners/decorators.

## Pages

- `/` Home: hero, introduction, event categories, venue preview, verified reasons to choose MunaK, gallery preview, approved testimonials, final enquiry CTA.
- `/about` About Us: approved history, mission/vision, distinctive facts, hosting approach, photos and CTA.
- `/venue` Our Venue: spaces, facilities, capacities, seating, access, parking/accessibility, viewing enquiry.
- `/services` Services: confirmed event types and service details.
- `/gallery` authentic approved photo gallery with category filters.
- `/booking` enquiry form with `/enquiries` alias.
- `/contact` verified channels, address, map, hours, socials and enquiry form.
- `/faq` answers limited to verified information.
- `/plan` Event Blueprint requested by the user: floor plan and share/enquiry handoff.

## Booking journey

Visitor explores the venue → submits event and customer details → server validation/storage/management notification (API scaffolded, not connected) → management checks availability → management follows up and confirms manually. A preferred date never implies availability or confirmation.

## Version 1 and later

PDF version 1 proposes a seven-page public site, responsive design, genuine imagery, gallery, validated enquiry, contact channels, map and manual confirmation. Online payment, live availability calendar and admin dashboard are deferred. The PDF also outlines an API, MongoDB storage, management email notification, and future admin dashboard; frontend/API connection and production setup remain dependent on credentials and business decisions.

## Client content still required

Official spelling and owner-approved story/mission/vision; confirmed event types and services; spaces, facilities, seating and verified capacities; parking/accessibility/viewing details; approved high-resolution photos/video and guest permissions; logo/brand confirmation; verified phone/WhatsApp/email/socials/hours/address/map pin; packages/prices and booking/deposit/cancellation policy if to be published; privacy/retention language; management notification recipient; Google Business Profile/domain access; genuine testimonials with permission; final copy/design approver; MongoDB, Resend, Cloudinary and hosting credentials.

## Assumptions and conflicts

- The PDF first mentions a proposed Next.js/Supabase stack, then labels a later Next.js + Express + MongoDB Atlas + Cloudinary + Resend direction “Confirmed project direction.” Follow the latter as the more specific source-of-truth decision.
- This overrides the earlier plain HTML/CSS/JavaScript request. The project uses Next.js/React and Tailwind dependency; the page-specific CSS is hand-written to keep editing straightforward. Framer Motion is omitted as optional.
- PDF `/contact` is retained; user-requested `/enquiries` is an alias for `/booking`.
- PDF's full address (`Ablekuma Abase Road, Ablekuma New Town, Accra, Ghana`) is more specific than the README, but remains pending client verification.
- Proposed event examples and visual direction do not confirm the venue offers those events. Missing business facts remain explicitly pending, and concept photos are marked so they cannot be mistaken for venue photos.
- No capacities or WhatsApp number were supplied. Blueprint capacity recommendation and real WhatsApp handoff cannot be enabled truthfully yet.
