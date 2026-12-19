import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { connect, transact } from "../server/db.mjs";
import { add, invoice, payment } from "../server/school.mjs";
import { day } from "../src/catalog.mjs";
import assert from "node:assert/strict";
assert.equal(
  process.env.VITE_SUPABASE_URL,
  "https://yveoyrrfgcyahacwtmyx.supabase.co",
);
const dir = process.env.LOCALAPPDATA + "/FirstGear/";
process.env.SUPABASE_SERVICE_ROLE_KEY = fs
  .readFileSync(dir + "server.key", "utf8")
  .trim();
const begin = connect(),
  client = begin.rpc,
  file = dir + "demo-credentials.txt";
const expires = Date.now() + 7 * 86400000;
const roles = ["Owner", "Admin", "Instructor", "Learner", "Guardian"];
if (!fs.existsSync(file))
  fs.writeFileSync(
    file,
    "FirstGear  /  Presentation logins only\nhttp://localhost:5173/portal\nExpires " +
      new Date(expires).toISOString() +
      "\n\nRole | Email | Password\n",
    { mode: 0o600, flag: "wx" },
  );
const users = [];
for (const role of roles) {
  const email = "fg-pune-" + role.toLowerCase() + "@example.com";
  let user = (await client.auth.admin.listUsers()).data.users.find(
    (p) => p.email === email,
  );
  if (!user) {
    const password = randomBytes(16).toString("base64url") + "!7";
    const r = await client.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { firstgear_demo: true, expires },
    });
    if (r.error) throw Error(r.error.message);
    user = r.data.user;
    fs.appendFileSync(file, [role, email, password].join(" | ") + "\n");
  }
  assert(
    user.app_metadata.firstgear_demo &&
      fs.readFileSync(file, "utf8").includes(email),
  );
  users.push(user);
}
await transact(
  begin,
  "setup",
  "demoSeed",
  (db) => {
    if (db.people.length) return;
    const [o, a, t, s, g] = users.map((u, i) =>
      add(db.people, {
        uid: u.id,
        email: u.email,
        role: roles[i],
        active: true,
        opt: false,
        name: ["Dev Rao", "Anya More", "Vikram Patil", "Neha Roy", "Mira Roy"][
          i
        ],
      }),
    );
    const end = day(Date.now() + 120 * 86400000);
    Object.assign(t, { from: 360, until: 1200, kind: "Both", expiry: end });
    Object.assign(s, {
      course: "Car Learner",
      kind: "Car",
      credits: 20,
      pickup: "Kothrud",
      preference: "Any",
      issued: day(Date.now() - 45 * 86400000),
      expires: end,
    });
    add(db.links, {
      guardian: g.id,
      student: s.id,
      consent: true,
      accepted: true,
      expires: Date.now() + 604800000,
    });
    const cars = ["Car 7", "Car 4", "Scooter 1"].map((name, i) =>
      add(db.fleet, {
        name,
        kind: i === 2 ? "Scooter" : "Car",
        service: end,
        insurance: end,
        papers: "Sample vehicle",
      }),
    );
    const instructor = add(db.people, {
      name: "Priya Shah",
      kind: "Both",
      woman: true,
      active: true,
      role: "Instructor",
      from: 360,
      until: 1200,
      expiry: end,
    });
    const other = add(db.people, {
      name: "Samir Kumar",
      role: "Learner",
      active: true,
      course: "Car + Licence",
      kind: "Car",
      credits: 20,
    });
    for (const [offset, time, index, person, coach] of [
      [-1, "09:00", 0, s, t],
      [0, "09:00", 0, s, t],
      [0, "11:00", 1, other, instructor],
      [1, "09:00", 0, s, t],
      [1, "11:00", 0, s, t],
      [1, "11:00", 1, other, instructor],
    ]) {
      const start = day(Date.now() + offset * 86400000) + "T" + time;
      const l = add(db.lessons, {
        start,
        state:
          Date.parse(start + "+05:30") < Date.now() ? "Completed" : "Booked",
        student: person.id,
        teacher: coach.id,
        car: cars[index].id,
        kind: "Car",
        type: "Practical",
        minutes: 45,
        buffer: 15,
      });
      if (l.state === "Completed" && person === s)
        add(db.progress, {
          student: s.id,
          lesson: l.id,
          skill: offset ? "Hill start" : "Steering",
          score: offset ? 3 : 4,
          published: true,
          attendance: "Completed",
          feedback: "Smooth control. Practise reverse parking next.",
        });
    }
    const bill = invoice(db, s.id, s.course, 7500);
    payment(db, bill, 3000, "Cash", "sample-cash");
    add(db.costs, {
      car: cars[0].id,
      type: "Fuel",
      amount: 1200,
      note: "Sample fuel log",
      when: day() + "T08:00",
    });
    add(db.leads, {
      name: s.name,
      email: s.email,
      course: s.course,
      student: s.id,
      source: "Web",
      stage: "Enrolled",
    });
  },
  true,
);
console.log(
  "Five presentation accounts provisioned. Expires",
  new Date(users[0].app_metadata.expires).toISOString(),
);
