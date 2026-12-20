# FirstGear hackathon report

The team is planning a driving school website for FirstGear in Pune. The [implementation plan](./implementation-plan.md) tracks ownership and verification. The first frontend demo is running locally. Backend work remains open.

## Tech stack

| Layer | Choice | Purpose |
|---|---|---|
| Frontend | React, TypeScript, Vite and Tailwind CSS | Build responsive views for the office, owner, instructor, learner and parent |
| Interaction | Framer Motion | Reveal sections on scroll, animate progress and pair hover feedback with keyboard focus |
| Backend | Planned Supabase Auth, PostgreSQL, Storage and API | Manage sign-in, scheduling, private files and shared records |
| Testing | Playwright with Edge today, database tests planned | Check rules, portal journeys and concurrent bookings |

The team confirmed a standalone website is allowed. The proposed design keeps scheduling decisions in Supabase and gives the frontend one API for all five roles. No Odoo integration is planned.

## Agreed demo behaviour

FirstGear automatically replaces an unavailable car or instructor when the original time works. A different time requires the learner’s confirmation. The demo should show both paths and verify the lesson balance after a school disruption.

## Completion evidence

At handoff, record the release and demo links, actual stack, setup steps, delivered features by scenario, test results, known gaps and owners. Label simulated integrations clearly.

## Frontend milestone

[Desktop preview](./docs/dashboard.png) · [Mobile preview](./docs/mobile.png)

Run `pnpm install` then `pnpm dev` from the project root. Open http://localhost:5173/. Use Node 24 and pnpm 11 to match the tested environment.

1. On Overview, select Report breakdown and confirm Car 7.
2. Check the automatic swap to Car 4 and select Neha Roy’s pending change.
3. Select Preview learner approval, accept a new time and refresh to return to the office. Open Schedule to verify the updated assignment.
4. Use Demo settings to reset sample data. This clears local edits.

The dashboard includes a date picker, status filters, searchable directories, a course catalogue, booking and availability checks, an office notification list, a learner schedule, motion effects and a responsive sidebar. Sample data uses the browser date at a simulated 9:15 AM. The sparklines are illustrative.

**Verified** — `pnpm build` passed. With the dev server running, `node check.mjs` passed in Edge at 1440 and 390 pixels, including reduced motion on mobile, automatic car and instructor replacement, learner approval, persistence and duplicate rejection. Vite emitted nonblocking library directive warnings.

**Remaining** — Browser storage is for synthetic data only. Portal switching simulates identities. There is no Supabase connection, authentication, multi-user concurrency control, credit ledger or external message delivery. The demo matches vehicle type and checks time conflicts. Instructor qualifications, shift rules, travel, deadline priority and escalation require backend work. Owner, parent and instructor portals, full enrolment, progress, exams, billing and analytics are still planned. No public deployment yet.
