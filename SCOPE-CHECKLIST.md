# PDF scope checklist

Source: `MunaK_Event_Centre_Project_Overview_16_Page_Updated.pdf` (all 16 pages reviewed). Checkboxes below distinguish inspected source implementation from client-dependent and browser-dependent verification.

## Source facts, goals and audience

- [ ] Premium, welcoming digital front door that explains the experience and converts visitors to genuine enquiries.
- [ ] Improve awareness/local discoverability; showcase actual venue/facilities/setups; explain services and booking steps; make contact/location easy; build trust only with authentic permitted reviews.
- [ ] Serve couples planning weddings/receptions; families planning birthdays, anniversaries, naming ceremonies; parents planning baby showers; organisations (if supported); planners/decorators.
- [ ] Treat garden-style creative direction as a proposal requiring venue/owner confirmation.
- [ ] Use the PDF's full address, Ablekuma Abase Road, Ablekuma New Town, Accra, Ghana, only pending client verification.

## Pages, sections and routes

### Home `/`
- [ ] Consistent navigation, logo treatment, enquiry button and footer.
- [ ] Hero with authentic venue photo/video, concise headline/copy, Explore Our Venue and Make an Enquiry actions.
- [ ] Owner-approved introduction (use pending copy until supplied).
- [ ] Visual event category cards limited to confirmed event types.
- [ ] Venue preview with selected photos and venue link.
- [ ] Why MunaK section using verified facilities, convenience and service strengths only.
- [ ] Curated authentic gallery preview.
- [ ] Genuine testimonials only, with permission; omit section when none supplied.
- [ ] Final booking/enquiry CTA and verified contact/location/social details where available.
- [ ] Suggested hero positioning/copy: “Where Beautiful Moments Become Lasting Memories”; do not imply unverified facts.
- [ ] Page order: header, hero, welcome, event categories, venue showcase, why MunaK, gallery preview, testimonials, booking CTA, footer.

### About Us `/about`
- [ ] Verified business story/beginnings.
- [ ] Owner-approved mission and vision.
- [ ] Factual distinctive qualities and hosting approach.
- [ ] Genuine venue/team photos where supplied.
- [ ] Enquiry CTA.

### Our Venue under Services (`/services#venue`; legacy `/venue` redirects)
- [ ] Venue overview and bookable spaces/intended uses.
- [ ] Indoor/outdoor areas only if confirmed.
- [ ] Confirmed facilities/amenities.
- [ ] Verified capacities and seating configurations.
- [ ] Parking, accessibility, access and visitor arrangements.
- [ ] Viewing enquiry option (only if management offers viewings).
- [ ] Enquiry CTA.

### Services `/services`
- [ ] Confirmed event types only; candidates to verify include weddings/receptions, birthdays, baby showers, naming ceremonies, engagements, anniversaries, corporate events and private gatherings.
- [ ] Confirmed service details; do not imply catering/decor/packages unless verified.
- [ ] Enquiry CTA.

### Gallery `/gallery`
- [ ] Client-supplied/approved real photos only; no stock image presented as MunaK.
- [ ] Exterior, interior, garden and event setup imagery where supplied.
- [ ] Suggested filters: All, Venue, Weddings, Celebrations, Events.
- [ ] Optional video only if supplied; optimized media and permission for identifiable guests.

### Booking / Enquiries (`/booking`; Enquiries under Contact at `/contact#enquiries`; legacy `/enquiries` redirects)
- [ ] Enquiry workflow, not instant reservation.
- [ ] Full name required; phone required and Ghanaian/international format validated; email with requiredness decided; confirmed event type; preferred date; positive guest estimate; optional requirements; privacy acknowledgement.
- [ ] Browser and server validation; errors/success state clear and truthful.
- [ ] Intended backend workflow: securely store; notify management; allow follow-up/status updates; management checks availability and confirms manually.
- [ ] Never imply date availability or booking confirmation before management approval.
- [ ] If backend unavailable, clearly disclose that no submission is sent/stored and provide WhatsApp only when verified.

### Contact `/contact`
- [ ] Verified phone/tap-to-call, WhatsApp, email, full address, map/directions, business hours, social links.
- [ ] Contact form with validation and truthful connection status.
- [ ] Clear mobile contact actions.

### Added Event Blueprint (`/booking#blueprint`; legacy `/plan` redirects)
- [ ] Event type, guest count, preferred date and seating style (banquet, theatre, classroom, cocktail).
- [ ] Recommend a space and warn when guests exceed its verified capacity; never fabricate capacity.
- [ ] Live SVG top-view plan with tables, chairs, stage and dance floor that updates with choices.
- [ ] Optional catering, decor and sound selections (availability must be client-confirmed).
- [ ] Shareable plan link; transfer summary to booking form and WhatsApp.
- [ ] Date is a preference only, never availability/booking status.

## Shared visual and interaction requirements

- [ ] Modern Garden Luxury direction: Forest `#243B30`, Champagne `#E8DFCE`, Muted Gold `#B69A68`, Warm Ivory `#FAF8F3`, Charcoal `#292A26`.
- [ ] Headings Cormorant Garamond or Playfair Display; body/buttons DM Sans or Inter.
- [ ] Generous whitespace, large authentic photography, restrained borders/shadows/gold, clear heading hierarchy, subtle transitions, no gradients/glow/excessive motion or repetitive oversized rounded cards.
- [ ] Responsive mobile-first layout; vertical stacking, concise copy, comfortable tap targets, compact accessible menu, visible booking/contact action and optimized media.
- [ ] Every navigation item, link, button and form control works; no empty/coming-soon pages.

## Functional features and priorities in PDF

- [ ] High: venue showcase, confirmed services/events, optimized gallery, validated enquiry form, verified WhatsApp, verified contact details, map/directions.
- [ ] Medium: genuine permitted testimonials, FAQ for viewings/availability/booking, analytics only subject to privacy requirements.
- [ ] FAQ must not answer unknown policy facts as though confirmed.
- [ ] Follow workflow: visitor explores → submits → validates → stores → management notified → management checks availability → contacts customer → management confirms.

## SEO, accessibility and performance

- [ ] Unique titles/meta descriptions, clean URLs, logical headings.
- [ ] XML sitemap and robots.txt.
- [ ] LocalBusiness/EventVenue structured data only with verified facts.
- [ ] Google Business Profile connection only if client has one and supplies access/details.
- [ ] Descriptive alt text, meaningful internal links, consistent approved name/address/phone.
- [ ] Local search themes (not ranking promises): event centre Ablekuma; event venue Ablekuma New Town; wedding venue Accra; garden event venue Accra; birthday venue Accra.
- [ ] Appropriately sized WebP/AVIF, responsive variants, lazy-load below-fold imagery, modern font loading, limited JS.
- [ ] Test Core Web Vitals and real-device performance; no large autoplay mobile video.
- [ ] Sufficient contrast, semantic HTML, keyboard-accessible navigation, labels and useful field errors, reduced-motion support.

## Technical direction and release boundaries

- [ ] PDF page 12 “confirmed project direction”: Next.js frontend, Tailwind CSS, optional Framer Motion, Node.js/Express API, MongoDB Atlas/Mongoose, Cloudinary, Resend after sender setup, Vercel frontend, proposed Render backend, analytics subject to privacy.
- [ ] Keep credentials server-side; server validation/rate limiting; least privilege; protect future admin; data minimization; accurate privacy/retention notice; HTTPS; avoid internal error leaks.
- [ ] Suggested collections: enquiries, gallery, testimonials (genuine approved only), siteSettings with fields described in PDF.
- [ ] No admin dashboard in initial release; defer admin auth, enquiry management, uploads, testimonial/settings management.
- [ ] Recommended initial scope: seven public pages; enquiry only with manual management availability check; no live calendar, online payment or dashboard unless separately required.
- [ ] Domain, production environment, analytics and secure credential handover depend on client access/decisions.

## Roadmap, QA and definition of done

- [ ] Discovery and approved brief/content checklist.
- [ ] UI/UX tokens, desktop/mobile page designs and approval.
- [ ] Complete responsive frontend and interactions.
- [ ] Backend setup, enquiry endpoint, validation and notifications (requires services/credentials).
- [ ] QA across devices/browsers, links, forms, accessibility, SEO, security and performance.
- [ ] Deployment and client handover.
- [ ] All approved pages reviewed; mobile/tablet/desktop; links/forms functional; enquiries actually validated/stored/routed; accurate gallery/contact; SEO/accessibility completed; production domain; management approval; secure handover.
- [ ] Test valid/invalid enquiry, notification delivery and database persistence, mobile menu/CTAs/WhatsApp, images/alt/crops, 404/metadata/sitemap/robots, Chrome/Safari/Firefox, mobile-network speed.

## Conflicts, unknowns and assumptions

- The PDF contains an early recommended stack (Next.js + Supabase + Tailwind) and later a section explicitly labeled “Confirmed project direction” (Next.js + Express + MongoDB Atlas + Tailwind + Cloudinary + Resend). Follow the latter as the more specific/later decision.
- This conflicts with the earlier user instruction for plain HTML/CSS/JavaScript. The current user says the PDF is source of truth, so the PDF stack takes precedence. Implementing the stack requires package/service setup not present in the current folder; no external credentials or service connections are supplied.
- The user-specified route `/enquiries` differs from the PDF `/contact` route and “Booking / Enquiries” page label. Keep `/contact` as required by PDF and provide `/enquiries` as a useful alias alongside `/booking`.
- The project brief itself is explicitly proposed/pending client verification. The PDF's address is more specific than README's Ablekuma New Town address but remains unverified.
- Client has supplied no verified venue photos, logo, capacities, space list, facility/service/event facts, contact channels, hours, social links, history, testimonials, pricing, policies, management recipient, privacy policy, domain, or backend credentials. Do not invent these; show pending placeholders or omit claims.
- Use supplied visual concepts/palette as a proposal. Moodboard is not the venue and not an approved logo.
- Email requiredness, enquiry retention/privacy language, map pin, service status, and analytics consent remain undecided; use conservative truthful defaults and mark pending.
- Blueprint cannot recommend by real capacity until management confirms capacities. With no confirmed capacity data it must explicitly say recommendation is provisional/unavailable, while still updating the floor plan from guest count.

## Verification log

- [x] Confirmed all route source files exist: Home, About, Venue, Services, Gallery, Booking, Enquiries alias, Contact, Event Blueprint, FAQ, custom 404, sitemap and robots metadata.
- [x] `node --check` passes for the Express server, enquiry model, Next config and PostCSS config.
- [x] `git diff --check` passes.
- [ ] Install dependencies and run a Next.js production build. Not possible in this environment because npm registry DNS/network access fails.
- [ ] Exercise every route and interaction in a browser.
- [ ] Visually check phone, tablet and desktop widths. No browser executable or browser automation is available in this environment.
- [ ] Complete live backend persistence/email, WhatsApp, production SEO domain, image, accessibility, browser/device and performance checks after client inputs and service setup.

## Updated navigation and extra user requirements

- [x] Main navigation is Home, About, Services, Gallery, Contact, and Book Now.
- [x] Our Venue is a section under Services; Event Blueprint is in the booking flow and linked from Services; Enquiries is a section under Contact.
- [x] Legacy `/venue`, `/plan`, and `/enquiries` routes redirect to their new destinations.
- [x] Home contains the requested walkthrough sections: welcome, spaces, events, services, Blueprint preview, gallery, booking steps, FAQs, location and final call to action.
- [x] Booking route now contains a localStorage customer portal and sample availability/booking workflow; it sends no real email.
- [x] Added `REQUIREMENTS.md`, `CONTENT-NEEDED.md`, privacy page, loading indicator, custom 404, favicon, metadata, share image, sitemap, robots and contact/map footer links.
- [x] Responsive CSS, readable body text and reduced-motion overrides are present in source.
- [ ] Verify all links, menu interactions, forms, visual layout and accessibility at phone, tablet and desktop widths in a browser.
- [ ] Production build and browser checks remain blocked: npm registry DNS/network access fails and no browser executable is installed.
- [ ] Production backend, authentication, email, payment, scannable ticket QR and camera check-in are not part of this prototype.

Other checklist items remain open where verified venue facts, client approvals, external services, build execution or browser testing are required.

## Proposed additions (customer booking and event prototype)

- Customer account area for signup/login/logout, space/date availability, booking requests, booking and payment status, history and cancellation.
- Admin workspace for booking review/approval/rejection, availability controls, calendar, manual payment ledger and event approvals.
- Customer event suggestions for customers with confirmed bookings; venue staff can approve/publish events.
- Public event pages with ticket types, ticket IDs/QR display and duplicate-safe check-in.
- Prototype stores sample data in browser localStorage only. Production requires an API/database, secure logins and roles, real payment processing, email notifications, machine-readable ticket QR and server-validated check-in.
