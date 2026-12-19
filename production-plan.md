# FirstGear production website

FirstGear needs one standalone website for the full journey from enquiry to licence and the owner’s monthly review. Replace the [local demo](./report.md) with a deployable Supabase application that gives each person access to the records they need.

## In scope

- Publish course details and a trial request form. School staff approve enrolments and invite learners, instructors and guardians to their own portals.
- Provide five authenticated portals. Enforce permissions in the API and private file storage. Remove the demo identity switcher, sample records and simulated clock from production.
- Give the owner revenue, expenses, outstanding fees, instructor pay, fleet costs, conversion and first-attempt pass rates, with daily, weekly and monthly reports and exports.
- Let school staff track enquiries, trials, course conversion, pickup preferences, document uploads, OCR with review, phone signatures and searchable history.
- Manage courses, teachers, vehicles, shifts, qualifications, deadlines and concurrent bookings. Include office and learner booking, reminders, cancellations, extra lessons, refunds and lesson balances.
- Keep automatic same-time substitutions. Require learner confirmation for time changes. Track breakdowns, maintenance, fuel, insurance, vehicle papers, fines and driver history.
- Give instructors mobile schedules, vehicle details, learner handovers and skill updates. Give learners booking, progress, practice tests and results. Give linked guardians a progress view.
- Staff book RTO tests externally. FirstGear tracks eligibility, confirmation, practice vehicle reservations, reminders, results, retests, reviews and next-course offers.
- Accept online UPI and card payments alongside cash payments recorded by staff. Support instalments, GST invoices and separate government fees.
- Use WhatsApp, email and in-app notifications for lesson reminders, disruptions, licence deadlines, test dates, payment dues and fleet alerts.
- Use the new references for dark dashboards, lime highlights, pill navigation, light detail panels and a connected learner timeline. Keep responsive layouts, Framer Motion hover and scroll effects, and reduced motion support.
- Update the team tracker and completion report with deployment steps, tests and outstanding work.

## Registration and portal access

**Public requests.** A visitor can compare courses and request a trial without signing in. A request creates an enquiry. Staff confirm a slot separately so two requests cannot promise the same vehicle.

**Controlled registration.** Staff review the enquiry, record the trial outcome and approve enrolment. Reuse the same learner record for the invitation so the learner can finish paperwork without retyping their details. Staff also invite instructors and guardians. Visitors cannot assign themselves a role.

### Guardian access

**Both approvals are required.** Staff verify the guardian and send an invitation. The learner sees who requested access and what will be shared. Accepting the invitation alone gives the guardian no learner data. Access starts only when the verified guardian accepts and the learner approves that specific link.

**Read-only sharing.** The guardian can view the linked learner’s progress, attendance and published instructor feedback. Identity documents, private notes, billing and booking controls remain private.

**Either party can revoke.** The learner or school can end sharing independently. Reconnecting requires a new invitation and fresh consent.

### Proposed access checks

- Start signed out. Provision the first owner separately. Send [Supabase invitations](https://supabase.com/docs/reference/javascript/auth-admin-inviteuserbyemail) from the server. Bind each single-use invitation to the intended recipient, school and role, with an expiry.
- Check active membership and the specific learner relationship on each request using [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security). Keep identity documents in [private storage](https://supabase.com/docs/guides/storage/buckets/fundamentals).
- Verify that anonymous visitors cannot retrieve enquiries. Test an invited guardian before consent, after approval and against an unrelated learner. Only the approved learner’s shared records should load.
- Revoke access from each side in separate tests while the guardian is signed in. The next API request must fail with the existing session. Clear the open view on revocation and reject attempts to reuse the old invitation.

## Assisted RTO booking

**Staff own the official booking.** FirstGear displays the learner’s licence issue date, earliest test date and expiry. Use the client’s 30-day wait and six-month validity as configurable planning defaults. Staff check the actual document dates before booking externally.

**Confirmation and reminders.** Staff enter the RTO location, appointment date and time, and official reference. Only then show a confirmed appointment and schedule reminders. Reserve the learner’s practice vehicle against the same calendar used for lessons.

**Proposed conflict handling.** If the practice car is already booked or breaks down, preserve the official appointment and flag the vehicle as unresolved. Alert staff, show compatible available cars and record which alternative staff arrange with the learner. Never change the official date through automatic lesson rescheduling.

**Acceptance check.** Record a test, disrupt its car and verify the original reference and time remain visible. Record a failed attempt, add extra lessons and track the next appointment separately. On passing, request a review and offer the next course. Preserve the first result for reporting.

## Payments and billing

**One balance per invoice.** Learners can pay online and see their receipts and outstanding balance. Authorised staff can record cash against the same invoice. The owner can reconcile collections by payment method.

### Proposed acceptance test

| Event | Amount still due on a ₹7,500 invoice |
|---|---:|
| Staff record ₹3,000 in cash and issue a receipt | ₹4,500 |
| The learner starts a ₹4,500 UPI payment that is still pending | ₹4,500 |
| The server verifies successful collection | ₹0 |
| The same payment confirmation arrives again | ₹0 |

Expect exactly two receipts and ₹7,500 collected. Repeat with a failed card payment and verify that the remaining ₹4,500 stays payable. Record refunds separately against the original payment and retain the transaction history.

## Notifications

**Three channels.** Notify affected learners and instructors of schedule changes and send lesson reminders the day before. Route payment and licence reminders to the learner and responsible staff. Route maintenance and insurance alerts to the fleet team.

### Proposed delivery checks

When Car 7 breaks down, save the schedule change and notification requests together. Show the updated booking in the portal immediately. Send WhatsApp and email to eligible recipients according to their preferences. Keep sensitive details behind sign-in.

Track each channel separately. If WhatsApp fails, keep the email and in-app update, retry only the failed delivery while it remains relevant and flag urgent cases for staff follow-up. A delivery receipt cannot approve a change of lesson time.

Test by simulating a WhatsApp outage during reassignment. Verify one replacement booking, one portal alert per recipient, no duplicate email and a visible follow-up action. Cancel any obsolete reminders for the original lesson.

## Approved production stack

- Build the public site and five portals with React, TypeScript, Vite, Tailwind CSS, Framer Motion and Recharts. Deploy the frontend to Vercel.
- Use Supabase Auth, PostgreSQL, private Storage and the Supabase API. Route sensitive operations and provider callbacks through server functions.
- Use [Razorpay Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) for online instalments. Verify captured payments against the original order, amount and currency. Deduplicate [webhooks](https://razorpay.com/docs/webhooks/validate-test/) and track [refunds](https://razorpay.com/docs/payments/refunds/) separately from lesson credits.
- Use the [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/) with opt-in, approved reminder templates and opt-out handling under the [messaging policy](https://business.whatsapp.com/policy). Use Resend for email.
- Start with browser-based OCR using Tesseract.js. Staff review extracted fields against the original. Allow manual correction or entry when scans are unclear. Test representative redacted documents on mobile before launch.
- The school’s provider accounts, live credentials, sender approvals and email domain remain unverified. Keep private credentials outside the browser.

## Proposed delivery sequence

Each stage includes the screens, API, migrations and tests for that workflow. Record verification evidence and blockers in the [team tracker](./implementation-plan.md). Keep the [report](./report.md) clear about which features have passed local, staging and live checks.

| Stage | Work | Acceptance test |
|---|---|---|
| 1. Access | Set up migrations, roles, private storage, invitations, sign-in, recovery and portal navigation. Remove demo defaults. | Use separate browser sessions to prove that direct requests for another learner’s records and files fail. Repeat after guardian revocation. |
| 2. Enrolment | Publish four courses. Capture phone, walk-in, WhatsApp and web enquiries, follow-ups, trial results, pickup preferences, identity and address proof, photos, OCR review and mobile signatures. | Convert a trial once without duplicate profiles. Retrieve the signed form only as an authorised user. |
| 3. Scheduling | Build shared availability, office and self-service booking, moves, cancellations, credits, shifts, qualification expiry, fleet downtime and disruption notices. | Race two bookings for one car. Only one succeeds. Repeat for a shared teacher and learner. Test automatic replacement and a time change requiring consent. |
| 4. Learning and RTO | Add attendance, skill history, mandatory content, simulator sessions, road-sign quizzes, readiness, guardian timeline and the assisted test workflow. | A substitute sees previous skill ratings. A guardian sees published feedback only. A failed test and later pass count as two attempts. |
| 5. Finance and fleet | Integrate online and cash instalments, GST invoice lines, refunds, instructor hours, fuel, maintenance, insurance, fines and breakdown history. | Reconcile the split payment above. Trace a fine by vehicle, timestamp and recorded driver. Flag unclear matches for review. |
| 6. Reporting and release | Add owner charts, date filters, exports and live delivery monitoring. Check mobile layouts, keyboard access and reduced motion. | Reconcile exports to source records. Run the six client scenarios on staging, test rollback and record release evidence. |

### Client course and scheduling rules

| Course | Fee | Included training |
|---|---:|---|
| Two-Wheeler | ₹3,500 | Ten 30-minute scooter lessons and a road-sign class |
| Car Learner | ₹7,500 | Twenty 45-minute dual-control car lessons, home pickup, theory and four simulator sessions |
| Car + Licence | ₹10,500 | Car Learner plus paperwork, assisted RTO booking and the school car on test day |
| Refresher | ₹700 per lesson | One hour for existing licence holders |

Use Pune local time and a 6 AM to 8 PM teaching window. Respect instructor shifts, learner preferences, pickup travel and vehicle compatibility. Prioritise approaching licence deadlines when ranking eligible alternatives. Reserve all resources together in one database transaction.

Count a learner cancellation less than three hours before the start against the package. Test both 2 hours 59 minutes and exactly 3 hours. Preserve credit for school disruptions. Keep extra lesson prices configurable with ₹450 as the client’s example.

### Release prerequisites

Use separate Supabase projects for staging and production and matching Vercel environment settings. Use synthetic data and test payment credentials on staging. Keep production data and credentials out of previews.

No project environment file or matching provider variables were visible in the workspace at planning time. Build against configuration placeholders and document setup. Before launch, verify the selected projects, owner account, payment activation, sender approvals, email domain, backups and restore procedure. Record any untested live integration as pending.
