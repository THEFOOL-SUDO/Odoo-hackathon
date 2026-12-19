import { chromium } from "playwright";
import { tables } from "../server/db.mjs";
import { view, add } from "../server/school.mjs";
import assert from "node:assert/strict";
const db = Object.fromEntries(tables.map((k) => [k, []]));
const b = await chromium.launch({ channel: "msedge" });
try {
  for (const role of ["Owner", "Admin", "Instructor", "Learner", "Guardian"])
    add(db.people, {
      role,
      active: true,
      name: role + " User",
      email: role + "@example.org",
    });
  const [owner, admin, teacher, learner, guardian] = db.people;
  Object.assign(learner, { course: "Car Learner", credits: 20 });
  const car = add(db.fleet, { name: "Car 4", kind: "Car" });
  add(db.lessons, {
    teacher: teacher.id,
    student: learner.id,
    car: car.id,
    type: "Practical",
    minutes: 45,
    state: "Booked",
    start: "2030-01-12T09:00",
  });
  add(db.links, {
    student: learner.id,
    guardian: guardian.id,
    accepted: true,
    consent: true,
  });
  add(db.progress, {
    student: learner.id,
    skill: "Parking",
    published: true,
    score: 4,
    feedback: "Practise reversing",
  });
  add(db.invoices, {
    student: learner.id,
    title: "Car Learner",
    amount: 7500,
    gov: 0,
    gst: 0,
  });
  add(db.leads, { name: "New enquiry", stage: "New" });
  for (const person of db.people) {
    const p = await b.newPage({
      viewport: { width: person.role === "Owner" ? 1366 : 390, height: 860 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(10000);
    await p.route("**/src/main.tsx*", async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body: (await response.text()).replace(
          "import.meta.env = {",
          'import.meta.env = { VITE_SUPABASE_URL:"https://fg-test.supabase.co", VITE_SUPABASE_ANON_KEY:"test",',
        ),
      });
    });
    await p.route("https://fg-test.supabase.co/**", (r) =>
      r.fulfill({
        json: {
          access_token: "testing",
          token_type: "bearer",
          expires_in: 3600,
          refresh_token: "test",
          user: { id: person.id, email: person.email },
        },
      }),
    );
    await p.route("**/api/school", (r) =>
      r.fulfill({ json: view(db, person) }),
    );
    await p.goto("http://localhost:5173/");
    await p.getByText("Sign in").first().click();
    await p.locator("input[name=email]").fill(person.email);
    await p.locator("input[name=password]").fill("testing123");
    await p.locator("form button").first().click();
    await p.locator(".portal").waitFor();
    for (const button of await p.locator("nav button").all()) {
      await button.click();
      await p.waitForTimeout(70);
      assert.deepEqual(errors, []);
    }
    console.log(person.role, "navigation OK");
    await p.close();
  }
} finally {
  await b.close();
}
