# FirstGear release report

**Presentation build connected to Supabase.** The [18-page report](./output/pdf/report.pdf) documents the implementation. Five temporary identities sign in at http://localhost:5173/portal until 26 December 2026 at 14:37 IST. The local login sheet is stored outside the repository. Do not collect real client data. Razorpay activation and deployment were skipped as requested.

[Desktop](./docs/site1366.png) · [Mobile](./docs/site390.png) · [Build tracker](./implementation-plan.md) · [Approved plan](./production-plan.md)

## Delivered

- A responsive public catalogue, filters, trial request, invitation login, password recovery and five role-specific workspaces. Production no longer loads demo records or lets visitors choose an identity.
- School operations cover enquiry sources, trial slots, follow-ups, enrolment, course credits, teaching shifts, qualification expiry, vehicles, expenses, fines, breakdowns and replacement scheduling.
- Learners can check available times, book, move, cancel, approve an alternative, upload documents, sign, practise questions and view invoices. Guardians require both a school invitation and learner consent. Either school or learner can revoke sharing.
- Instructors record attendance, scores, feedback, actual driver and internal notes. RTO records preserve external references, dates, results and vehicle conflicts. Staff make official bookings outside FirstGear.
- Owner reports include collections by learner course, payment methods, outstanding fees, teaching hours, estimated pay, fleet costs, conversion and test counts. The export contains summary figures. Print individual invoices from Billing.
- Provider adapters cover Razorpay orders, signed webhooks and refunds, Resend email and WhatsApp template submission. The inbox records submission failures. No messages, payments or invitations were sent during development.

## Tech stack and design

React 19, TypeScript, Vite, Tailwind CSS, Manrope, Lucide, Framer Motion and Recharts. Tesseract.js reads images in the browser. Supabase provides Auth, PostgreSQL and private Storage. Vercel serves the frontend and Node API. The current connection uses server-only Supabase RPC with a version check. Optional direct PostgreSQL access uses postgres.js and input validation uses Zod.

The browser calls POST /api/school with the Supabase access token and a JSON action. The server checks the verified identity and active membership, filters results by role and handles sensitive writes. The private database schema has RLS enabled with no browser policies. The server uses restricted database functions and enforces record permissions in application code. Demo records have a separate kind prefix. This differs from separate per-user database policies.

A transaction advisory lock serializes school writes. The service reads the campus records into memory and writes changed rows plus audit entries. This single-school design needs load testing and indexed queries before scaling. Slow external calls can hold the lock. Documents are separate private objects.

## Verification

| Check | Result |
|---|---|
| pnpm build | Passed type checking and production bundling. Vite reported a main chunk above 500 kB. |
| node tests/core.mjs | Passed the migration on PGlite, booking collisions, automatic replacement, learner approval, guardian restrictions and revocation, trial conversion, duplicate capture, RTO conflict and the three-hour boundary. |
| node check.mjs | Passed public page, trial and sign-in dialogs, course filtering and viewport width at 1366 and 390 pixels in Edge. |
| node tests/portals.mjs | Passed navigation in five isolated browser contexts with simulated Auth and API responses. |
| Hosted Supabase | Live sign-in, role views, RPC access checks and sign-out passed for five synthetic accounts. Repeat the booking race with independent hosted database connections before real use. |

## Limits to resolve before client launch

- The quiz is a five-question starter. Teaching topics are free text. The school must supply a full curriculum and verify readiness rules. Course prices and durations are defined in src/catalog.mjs. Pickup uses a fixed buffer. There is one shift per instructor, one hourly rate and no simulator inventory.
- Licence dates follow the client defaults. Staff must verify dates, tax treatment, invoice identifiers, signature requirements and refund policy. A signature is stored as an image with enrolment metadata. A refund reduces net payments and reopens the balance. Package credit adjustments and credit notes need office review.
- OCR supports photos with manual corrections. PDFs are stored without OCR. Test model downloads and accuracy on redacted samples. File uploads have a 2 MB limit. Add file scanning, retention rules and review storage policies before handling identity documents.
- Notifications poll every 20 seconds in the portal. External jobs run on the configured schedule, eight submissions per run. Provider acceptance does not establish final delivery. Delivery callbacks, urgent dispatch timing, opt-out handling outside the portal and exhausted retry handling need live validation. Do not rely on automated alerts alone for urgent breakdowns.
- Monitor unresolved payment captures, missing webhooks and provider failures. Test retry safety across network failures, especially refunds. Provider calls and database commits cannot be atomic. No production reconciliation worker or restore drill has been verified.

## Setup

See [Deployment guide](./DEPLOYMENT.md). The preview is local. The deployment and integration checklist is part of the remaining work.
