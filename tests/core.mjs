import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { transact } from "../server/db.mjs";
import {
  lead,
  createPerson,
  run,
  add,
  view,
  payment,
  invoice,
} from "../server/school.mjs";
import { settle } from "../server/providers.mjs";
import { day, due } from "../src/catalog.mjs";
const pg = new PGlite();
await pg.exec(
  readFileSync("supabase/migrations/202612190001_school.sql", "utf8"),
);
const tx = (fn) =>
  transact(
    (callback) =>
      pg.transaction((t) =>
        callback(async (q, args) => (await t.query(q, args)).rows),
      ),
    "test",
    "action",
    fn,
  );
const tomorrow = day(Date.now() + 86400000);
await tx((db) => {
  for (const role of [
    "Owner",
    "Learner",
    "Guardian",
    "Learner",
    "Instructor",
    "Instructor",
  ])
    add(db.people, {
      name: role,
      role,
      active: true,
      email: crypto.randomUUID() + "@example.org",
      course: "Car Learner",
      credits: 20,
      kind: "Car",
      from: 360,
      until: 1200,
      expiry: "2099-12-31",
    });
  for (const name of ["Car 7", "Car 4"])
    add(db.fleet, {
      name,
      kind: "Car",
      insurance: "2099-12-31",
      service: "2099-12-31",
    });
});
const book = (p, t, c) =>
  tx((db) =>
    run(db, db.people[0], "book", {
      type: "Practical",
      student: db.people[p].id,
      teacher: db.people[t].id,
      car: db.fleet[c].id,
      day: tomorrow,
      time: "11:00",
    }),
  );
const results = await Promise.allSettled([book(1, 4, 0), book(3, 5, 0)]);
assert.equal(
  results.filter((r) => r.status === "fulfilled").length,
  1,
  JSON.stringify(results),
);
await assert.rejects(book(1, 5, 1));
await assert.rejects(book(3, 4, 1));
await tx((db) => {
  const [o, s, g, s2] = db.people;
  run(db, o, "offline", { id: db.fleet[0].id });
  assert.equal(db.lessons[0].car, db.fleet[1].id);
  run(db, o, "offline", { id: db.fleet[1].id });
  assert.equal(db.lessons[0].state, "Pending");
  assert.throws(() => run(db, o, "move", { id: db.lessons[0].id }));
  run(db, o, "offline", { id: db.fleet[0].id });
  run(db, s, "move", { id: db.lessons[0].id, time: "12:00", day: tomorrow });
  run(db, o, "link", { student: s.id, id: g.id });
  const id = db.links[0].id;
  for (const p of [s, s2])
    add(db.progress, { student: p.id, published: true, internal: "private" });
  run(db, g, "consent", { id });
  assert.equal(view(db, g).progress.length, 0);
  run(db, s, "consent", { id });
  assert.equal(view(db, g).progress.length, 1);
  assert(!view(db, g).progress[0].internal);
  run(db, s, "consent", { id, revoke: true });
  assert.equal(view(db, g).progress.length, 0);
  const bill = invoice(db, s.id, "Course", 7500);
  payment(db, bill, 3000, "Cash", "cash");
  add(db.orders, { invoice: bill.id, order: "test", amount: 4500 });
  for (let i = 0; i < 2; i++)
    settle(db, {
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay",
            order_id: "test",
            status: "captured",
            amount: 450000,
            currency: "INR",
          },
        },
      },
    });
  assert.equal(due(db, bill), 0);
  assert.equal(db.payments.length, 2);
});
console.log(
  "Passed migration, resource conflicts, disruption, consent, split payment and duplicate capture",
);
await tx((db) => {
  const [o, s] = db.people;
  const l = lead(
    db,
    {
      name: "New student",
      phone: "9111111111",
      email: "trial@example.org",
      pickup: "Pune",
      course: "Car Learner",
      requested: "Monday",
    },
    "Web",
  );
  run(db, o, "trialSlot", { id: l.id, day: tomorrow, time: "15:00" });
  assert.equal(
    createPerson(db, o, { lead: l.id, role: "Learner" }).id,
    l.trialStudent,
  );
  assert.throws(() => createPerson(db, o, { lead: l.id, role: "Learner" }));
  db.people[3].issued = "2020-01-01";
  db.people[3].expires = "2099-10-20";
  run(db, o, "book", {
    student: db.people[3].id,
    day: tomorrow,
    time: "10:45",
    type: "RTO",
    reference: "ABC",
    location: "Pune",
  });
  const exam = db.lessons.at(-1);
  assert.equal(exam.conflict, true);
  assert.equal(exam.reference, "ABC");
  const now = Date.now;
  Date.now = () => Date.parse(tomorrow + "T06:00:00+05:30");
  try {
    for (const [time, state] of [
      ["08:59", "Late cancellation"],
      ["09:00", "Cancelled"],
    ]) {
      const lesson = add(db.lessons, {
        state: "Booked",
        student: s.id,
        start: tomorrow + "T" + time,
        type: "Practical",
      });
      run(db, s, "cancel", { id: lesson.id });
      assert.equal(lesson.state, state);
    }
  } finally {
    Date.now = now;
  }
});
console.log("Passed trial conversion, RTO conflict and cancellation boundary");
await pg.close();
