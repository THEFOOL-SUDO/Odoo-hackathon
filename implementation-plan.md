# FirstGear driving school implementation plan

Give FirstGear one place to manage a learner from first enquiry through test day. The hackathon demo should show how the school keeps lessons running when a car breaks down or an instructor calls in sick.

## In scope

- Build an independent full-stack website. The team confirmed that the hackathon allows a standalone submission. No Odoo integration is required.
- You own the frontend, including Framer Motion scroll animations, hover feedback and scroll reveals.
- Automatically swap a compatible vehicle or qualified instructor when the lesson time stays the same. Require learner confirmation for any change of time.
- The backend team needs a shared task list with dependencies, API contracts, acceptance checks and progress. Supabase is the preferred API.
- Cover the six scenarios in the supplied challenge. Treat the handwritten ideas and comparison screenshot as suggestions for expanding the product.
- Keep the [tech stack and completion report](./report.md) with this plan.

## Proposed team tracker

Each owner should record the developer name, status and evidence link when work changes. Use Planned, In progress, Blocked or Verified. Record the blocker and next action when blocked.

| ID | Work | Proposed owner | Depends on | Verification target | Status |
|---|---|---|---|---|---|
| A | Roles, school data and course catalogue | Backend | None | A linked parent can read only their learner’s shared progress | Planned |
| B | Enquiry, trial, enrolment and documents | Backend | A | Convert a trial without re-entering details | Planned |
| C | Availability, booking and credit balance | Backend | A | Two requests for one car yield one reservation | Planned |
| D | Fleet, absences and reassignment | Backend | C | Car 7 goes offline and affected learners get an update | Planned |
| E | Skills, quizzes and licence pipeline | Backend | B, C | A substitute sees past scores and staff can check test eligibility | Planned |
| F | Billing, instructor pay and owner reports | Backend | B, C, D, E | Reconcile a split payment, teaching hours and vehicle costs | Planned |
| G | Responsive portals and animations | You | Agreed example responses | Complete the demo on mobile and desktop with reduced motion supported | In progress |
| H | Integrated demo and completion report | Team | A–G | Record test results, demo link and remaining gaps | Planned |

## Smart automatic rescheduling

**Keep the original time whenever possible.** The scheduler may change the vehicle, instructor or both. Check availability, vehicle class, instructor qualifications, shift, pickup travel and learner requirements before assigning a replacement. Notify everyone affected.

**The learner approves a new time.** Show the disruption and offer valid alternatives. Silence never confirms a move. A school disruption must not trigger the learner’s late cancellation penalty.

### First integration test

At 6:15 AM, Car 7 breaks down before a 7:00–7:45 AM lesson. The office reports the incident once. The scheduler blocks Car 7, alerts the fleet manager and finds every affected booking.

| Situation | Proposed backend response | Frontend behaviour |
|---|---|---|
| Car 4 can reach the same pickup on time | Reassign the vehicle, preserve the instructor and time, log the change | Update the calendar and notify the instructor and learner |
| The instructor calls in sick | Assign an eligible substitute at the original time | Show the new instructor and give them access to the learner’s previous lesson notes |
| Only a later lesson fits | Return eligible alternatives and keep the lesson credit intact | Show the original time and let the learner choose a replacement |
| Another learner books the suggested time first | Reject the stale choice and recompute options | Explain that the slot filled and show fresh choices |
| The learner has not responded by pickup time | Escalate to staff without charging for a missed lesson | Show the case as unresolved and keep the learner’s credit intact |
| No eligible slot remains | Flag the booking for staff follow-up | Show it in an urgent queue with a contact action |

Prepare sample responses for each row so frontend work can proceed before the API is live. In the demo, show the same incident from the office and learner accounts. Verify that only a confirmed time appears as booked after a refresh.

### Proposed Supabase contract

- Office staff call `report_breakdown(vehicle_id, unavailable_from, expected_return, request_id)`. Allow an unknown return time. Return an incident ID and each affected booking’s outcome, revised details or alternatives.
- Use `report_absence(instructor_id, unavailable_from, expected_return, request_id)` for an instructor absence. Both calls return one of `reassigned`, `awaiting_learner` or `needs_staff` per affected booking.
- A learner accepts a different time with `accept_alternative(booking_id, slot_id, request_id)`. Recheck availability before confirming. If another learner took the slot, return fresh options. Repeated requests with the same ID must produce one change.
- Reserve the learner, instructor and vehicle together in a [database function](https://supabase.com/docs/guides/database/functions). Check [overlapping time ranges](https://www.postgresql.org/docs/current/rangetypes.html#RANGETYPES-CONSTRAINT) separately for each resource. Include pickup travel where needed. Two instructors competing for the same car must yield exactly one confirmed booking.
- Save each confirmed change and its pending notifications together. Retry failed delivery without repeating the booking change. Show delivery failures to the office.

## Frontend handoff

The [working demo](./report.md) covers office scheduling and learner approval locally. The browser uses names and local IDs for fixtures. Replace these with stable database IDs before integration. Backend tasks A–F remain open. Start A and C together using seed records, then connect D. Use the three outcomes above as contract tests.

## Open questions

- How much time is available before submission?
- How many backend developers are available?
- Which additions from the notes should take priority once the six scenarios work?

