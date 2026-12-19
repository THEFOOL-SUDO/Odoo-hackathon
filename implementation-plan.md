# FirstGear implementation tracker

[Approved scope](./production-plan.md) · [Release report](./report.md) · [Deployment guide](./DEPLOYMENT.md)

The local demo has been replaced. Keep this table updated with test evidence, remaining dependencies and named owners when assigned. The local application is connected to hosted Supabase. Live sign-in, role-filtered views and sign-out passed for five temporary identities. Payment activation and public deployment were skipped. See [the PDF](./output/pdf/report.pdf).

| Area | Owner | Local evidence | Next verification |
|---|---|---|---|
| Access and portals | Backend + frontend | Navigation for five roles in tests/portals.mjs. Guardian checks in tests/core.mjs | Verify real Auth invitations, recovery, revocation and private files |
| Public website | Frontend | check.mjs at desktop and mobile widths | Submit a trial through the hosted API |
| Enrolment | Operations + backend | Trial reservation and conversion in tests/core.mjs | Verify OCR corrections and signed forms on mobile |
| Scheduling | Backend | Resource conflicts, substitutions, learner acceptance and cancellation boundaries in tests/core.mjs | Race independent database sessions and test pickup constraints |
| Learning and RTO | School + frontend | Skill history and test-car conflict paths | Complete curriculum, confirm licence rules, test retest and release flow |
| Payments | Backend + finance | Synthetic split payment and replayed capture passed | Verify Razorpay sandbox callbacks, refunds and invoice policy |
| Fleet and owner reports | Operations | Screens and summary export built | Validate actual driver attribution, service alerts, financial and salary totals |
| Messaging | Backend | Inbox and submission worker implemented | Provision senders, trigger jobs and test delivery, opt-out and failure recovery |
| Release | Deployment owner | Local production build passed | Provision staging, resolve report limits, run restore drill and obtain release approval |

## Integration entry points

- [Frontend](./src/main.tsx) handles session state, public requests and API calls. [Portal](./src/Portal.tsx) renders role workflows.
- [Server](./api/school.mjs) verifies identities, handles credentials and files, and dispatches actions to [school rules](./server/school.mjs).
- [Persistence](./server/db.mjs) manages single-campus transactions. [Provider code](./server/providers.mjs) handles payment events and message jobs.
- Never treat a portal navigation test as proof of server authorisation. Record live results separately.
