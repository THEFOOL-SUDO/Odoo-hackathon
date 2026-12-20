import { z } from "zod";
import { courses, stamp, ist, day, remaining, due } from "../src/catalog.mjs";
export class Problem extends Error {}
export function check(ok, message = "Access denied") {
  if (!ok) throw new Problem(message);
}
export function add(list, data) {
  const r = { ...data, id: crypto.randomUUID(), created: Date.now() };
  list.push(r);
  return r;
}
export function get(list, id) {
  const r = list.find((x) => x.id === id);
  check(r, "Record unavailable");
  return r;
}
const staff = (p) => ["Owner", "Admin"].includes(p.role);
const pick = (obj, keys) =>
  Object.fromEntries(keys.split(" ").map((k) => [k, obj[k]]));
const str = (v, max = 240) => z.string().trim().min(1).max(max).parse(v);
const email = (v) => z.email().max(200).parse(v).toLowerCase();
const num = (v, max = 1000000) => z.coerce.number().min(0).max(max).parse(v);
const cost = (v) => {
  const c = Math.round(num(v) * 100) / 100;
  check(c > 0, "Enter a positive amount");
  return c;
};
const date = (v) => z.iso.date().parse(v);
const one = (v, a) => z.enum(a).parse(v);
export const config = (db) =>
  db.config[0] || { extra: 450, gst: 0, rate: 0, wait: 30, months: 6 };
export function member(db, uid) {
  const p = db.people.find((p) => p.uid === uid && p.active);
  check(p, "Account awaiting school activation");
  return p;
}
export function view(db, me) {
  const office = staff(me),
    teacher = me.role === "Instructor",
    parent = me.role === "Guardian";
  const links = db.links.filter(
    (l) => office || l.student === me.id || l.guardian === me.id,
  );
  const linked = (id) =>
    links.some(
      (l) => l.student === id && l.consent && l.accepted && !l.revoked,
    );
  const lessons = db.lessons.filter(
    (l) => office || l.student === me.id || l.teacher === me.id,
  );
  const assigned = (id) =>
    lessons.some(
      (l) => l.student === id && ["Booked", "Pending"].includes(l.state),
    );
  const allowed = (id) =>
    office ||
    id === me.id ||
    (teacher && assigned(id)) ||
    (parent && linked(id));
  const basic = (p) => pick(p, "id name role active");
  const people = db.people
    .filter(
      (p) =>
        office ||
        allowed(p.id) ||
        links.some((l) => l.guardian === p.id || l.student === p.id) ||
        (!parent && p.role === "Instructor" && p.active),
    )
    .map((p) =>
      office || p.id === me.id
        ? strip(p)
        : teacher && assigned(p.id)
          ? pick(p, "id role name pickup phone course")
          : basic(p),
    );
  const own = (x) => office || x.student === me.id;
  return {
    me: strip(me),
    people,
    links,
    lessons,
    conflicts: office ? db.orders.filter((o) => o.conflict) : [],
    config:
      me.role === "Owner"
        ? config(db)
        : pick(config(db), "extra gst wait months gstin"),
    fleet: parent
      ? []
      : office
        ? db.fleet
        : db.fleet.map((v) => pick(v, "id name kind offline")),
    progress: db.progress
      .filter((x) => allowed(x.student) && (!parent || x.published))
      .map((x) =>
        office || teacher
          ? x
          : pick(
              x,
              "student id created skill score feedback attendance lesson",
            ),
      ),
    files: db.files.filter(own),
    quizzes: db.quizzes.filter(own),
    invoices: db.invoices.filter(own),
    payments: db.payments.filter(own),
    alerts: db.alerts
      .filter((a) => a.to === me.id || (office && a.failed))
      .map((a) => pick(a, "id created text failed email whatsapp")),
    leads: office ? db.leads : [],
    costs: office ? db.costs : [],
    reviews: office ? db.reviews : [],
  };
}
const strip = (p) => {
  const { invite, uid, ...rest } = p;
  return rest;
};
export function notify(db, to, text, key, lesson) {
  if (!to || db.alerts.some((a) => a.key === key && a.to === to)) return;
  add(db.alerts, {
    to,
    text,
    key,
    lesson,
    email: "queued",
    whatsapp: get(db.people, to).opt ? "queued" : "off",
  });
}
export function officeAlert(db, text, key) {
  db.people
    .filter((p) => staff(p) && p.active)
    .forEach((p) => notify(db, p.id, text, key));
}
function announce(db, l) {
  db.alerts
    .filter((a) => a.lesson === l.id)
    .forEach((a) => (a.obsolete = true));
  const k = crypto.randomUUID();
  for (const to of [l.student, l.teacher])
    notify(
      db,
      to,
      l.type +
        " · " +
        l.start.replace("T", " ") +
        " IST · " +
        l.state +
        (l.state === "Pending"
          ? " — select another time"
          : l.car
            ? " · " + get(db.fleet, l.car).name
            : ""),
      k,
      l.id,
    );
}
const mins = (s) => Number(s.slice(11, 13)) * 60 + Number(s.slice(14, 16));
function free(db, l) {
  const t = stamp(l.start),
    m = mins(l.start),
    end = m + l.minutes,
    d = l.start.slice(0, 10);
  if (
    !Number.isFinite(t) ||
    t <= Date.now() ||
    m - l.buffer < 360 ||
    end + l.buffer > 1200
  )
    return false;
  const p = get(db.people, l.student);
  if (!p.active) return false;
  if (l.teacher) {
    const i = get(db.people, l.teacher);
    if (
      !i.active ||
      i.role !== "Instructor" ||
      i.offline ||
      i.expiry < d ||
      m - l.buffer < i.from ||
      end + l.buffer > i.until ||
      (p.preference === "Woman" && !i.woman) ||
      !(i.kind === "Both" || i.kind === l.kind)
    )
      return false;
  }
  if (l.car) {
    const c = get(db.fleet, l.car);
    if (c.offline || c.insurance < d || c.service < d || c.kind !== l.kind)
      return false;
  }
  return !db.lessons.some((x) => {
    if (
      l.id === x.id ||
      !["Booked", "Passed", "Failed", "Completed"].includes(x.state)
    )
      return false;
    const shared =
      (x.car && x.car === l.car) || (x.teacher && x.teacher === l.teacher);
    if (!shared && x.student !== l.student) return false;
    const pad = shared ? x.buffer + l.buffer : 0;
    return (
      t < stamp(x.start) + (x.minutes + pad) * 60000 &&
      stamp(x.start) < t + (l.minutes + pad) * 60000
    );
  });
}
function match(db, l, change = false) {
  const teachers =
    l.type === "RTO"
      ? [null]
      : [
          ...new Set(
            [
              l.teacher,
              ...db.people
                .filter((p) => p.role === "Instructor")
                .map((p) => p.id),
            ].filter(Boolean),
          ),
        ];
  const cars = ["Theory", "Simulator"].includes(l.type)
    ? [null]
    : [...new Set([l.car, ...db.fleet.map((c) => c.id)].filter(Boolean))];
  for (const teacher of teachers)
    for (const car of cars) {
      if (
        !change &&
        ((l.teacher && l.teacher !== teacher) || (l.car && l.car !== car))
      )
        continue;
      const next = { ...l, teacher, car };
      if (free(db, next)) return next;
    }
}
function disrupt(db, r) {
  const affected = db.lessons.filter(
    (l) =>
      l.state === "Booked" &&
      (l.teacher === r.id || l.car === r.id) &&
      stamp(l.start) + l.minutes * 60000 > Date.now(),
  );
  affected.sort((a, b) =>
    (get(db.people, a.student).expires || "9999").localeCompare(
      get(db.people, b.student).expires || "9999",
    ),
  );
  for (const l of affected) {
    const old = l.teacher;
    const next = l.type !== "RTO" && match(db, l, true);
    if (next) Object.assign(l, next);
    else if (l.type === "RTO") {
      l.car = null;
      l.conflict = true;
      officeAlert(db, "Test car needed · " + l.start, l.id + "conflict");
    } else l.state = "Pending";
    if (old && old !== l.teacher)
      notify(db, old, "Lesson reassigned · " + l.start, crypto.randomUUID());
    announce(db, l);
  }
  officeAlert(
    db,
    r.name + " unavailable · " + affected.length + " affected bookings",
    crypto.randomUUID(),
  );
}
export function invoice(db, student, title, price, gov = 0) {
  const c = config(db),
    amount = Math.round((price + gov) * 100) / 100;
  const row = add(db.invoices, {
    student,
    title,
    amount,
    gov,
    gst: Math.round(((price * c.gst) / (100 + c.gst)) * 100) / 100,
    gstin: c.gstin,
    rate: c.gst,
  });
  notify(db, student, "Invoice issued · ₹" + amount, row.id);
  return row;
}
export function payment(db, b, amount, method, ref) {
  if (db.payments.some((p) => p.ref === ref)) return;
  check(amount <= due(db, b), "Amount exceeds outstanding balance");
  add(db.payments, { invoice: b.id, student: b.student, amount, method, ref });
  notify(db, b.student, "Payment received · ₹" + amount, ref);
}
export function lead(db, x, source) {
  const phone = z
    .string()
    .regex(/^\+?[0-9]{10,15}$/)
    .parse(x.phone);
  const mail = email(x.email);
  check(
    !db.leads.some((l) => l.email === mail && l.created > Date.now() - 600000),
    "Request already received",
  );
  return add(db.leads, {
    phone,
    email: mail,
    name: str(x.name, 80),
    course: one(
      x.course,
      courses.map((c) => c.name),
    ),
    pickup: str(x.pickup),
    preference: x.preference === "Woman" ? "Woman" : "Any",
    opt: x.opt === true,
    source,
    stage: "New",
    requested: str(x.requested),
    licence: x.licence === true,
  });
}
export function createPerson(db, me, x) {
  check(staff(me));
  const role = one(x.role, ["Admin", "Instructor", "Learner", "Guardian"]);
  if (role === "Admin") check(me.role === "Owner");
  let data = x,
    source;
  if (role === "Learner") {
    source = get(db.leads, x.lead);
    check(!source.student, "Already enrolled");
    data = source;
  }
  const mail = email(data.email);
  if (source?.trialStudent) {
    const existing = get(db.people, source.trialStudent);
    source.stage = "Enrolled";
    source.student = existing.id;
    existing.provisional = false;
    const c = courses.find((c) => c.name === source.course);
    existing.credits = c.count;
    invoice(db, existing.id, c.name, c.fee);
    return existing;
  }
  check(!db.people.some((p) => p.email === mail), "Email already registered");
  const p = add(db.people, {
    role,
    name: str(data.name),
    email: mail,
    phone: str(data.phone),
    active: true,
    opt: !!data.opt,
  });
  if (role === "Instructor") shift(p, x);
  if (source) {
    const c = courses.find((c) => c.name === source.course);
    Object.assign(p, {
      course: c.name,
      credits: c.count,
      kind: c.min === 30 ? "Scooter" : "Car",
      pickup: source.pickup,
      preference: source.preference,
    });
    source.student = p.id;
    source.stage = "Enrolled";
    invoice(db, p.id, c.name, c.fee);
  }
  if (role === "Guardian") link(db, p, x.student);
  return p;
}
function shift(p, x) {
  const from = mins("2000-01-01T" + str(x.from)),
    until = mins("2000-01-01T" + str(x.until));
  check(from >= 360 && until <= 1200 && from < until, "Check shift hours");
  Object.assign(p, {
    from,
    until,
    kind: one(x.kind, ["Car", "Scooter", "Both"]),
    woman: !!x.woman,
    expiry: date(x.expiry),
  });
}
function link(db, p, id) {
  check(p.role === "Guardian" && get(db.people, id).role === "Learner");
  check(
    !db.links.some(
      (l) => l.student === id && l.guardian === p.id && !l.revoked,
    ),
    "Already linked",
  );
  add(db.links, {
    student: id,
    guardian: p.id,
    expires: Date.now() + 7 * 86400000,
  });
}
export function run(db, me, action, x) {
  const office = staff(me),
    owner = me.role === "Owner",
    learner = me.role === "Learner";
  const admin = () => check(office);
  const student = () => {
    const p = learner ? me : get(db.people, x.student);
    check((office || learner) && p.role === "Learner");
    return p;
  };
  const booking = () => {
    const l = get(db.lessons, x.id);
    check(office || l.student === me.id);
    return l;
  };
  const c = config(db);
  switch (action) {
    case "lead":
      admin();
      lead(db, x, one(x.source, ["Phone", "WhatsApp", "Walk-in"]));
      break;
    case "trialSlot": {
      admin();
      const lead = get(db.leads, x.id);
      check(
        !lead.student &&
          !db.lessons.some(
            (l) =>
              l.student === lead.trialStudent &&
              l.type === "Trial" &&
              l.state === "Booked",
          ),
        "Trial already booked",
      );
      if (!lead.trialStudent) {
        check(
          !db.people.some((p) => p.email === lead.email),
          "Email already registered",
        );
        lead.trialStudent = add(db.people, {
          ...pick(lead, "name email phone opt course preference pickup"),
          role: "Learner",
          kind: lead.course === "Two-Wheeler" ? "Scooter" : "Car",
          provisional: true,
          active: true,
          credits: 0,
        }).id;
      }
      const p = get(db.people, lead.trialStudent);
      const next = match(db, {
        student: p.id,
        type: "Trial",
        kind: p.kind,
        minutes: p.kind === "Car" ? 45 : 30,
        buffer: 15,
        teacher: x.teacher || null,
        car: x.car || null,
        start:
          date(x.day) +
          "T" +
          z
            .string()
            .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
            .parse(x.time),
        state: "Booked",
      });
      check(next, "No matching vehicle and instructor");
      for (const l of db.lessons)
        if (l.student === p.id && l.state === "Pending") l.state = "Cancelled";
      lead.stage = "Trial booked";
      announce(db, add(db.lessons, next));
      break;
    }
    case "follow": {
      admin();
      const l = get(db.leads, x.id);
      check(!l.student);
      l.stage = one(x.stage, [
        "Contacted",
        "Trial requested",
        "Trial completed",
        "Closed",
      ]);
      l.note = str(x.note);
      l.follow = date(x.follow);
      break;
    }
    case "link":
      admin();
      link(db, get(db.people, x.id), x.student);
      break;
    case "consent": {
      const l = get(db.links, x.id);
      check(!l.revoked);
      if (x.revoke) {
        check(office || l.student === me.id);
        l.revoked = true;
      } else {
        check(l.expires > Date.now(), "Invitation expired");
        if (me.id === l.student) l.consent = true;
        else {
          check(me.id === l.guardian);
          l.accepted = true;
        }
      }
      break;
    }
    case "toggle": {
      check(owner);
      const p = get(db.people, x.id);
      check(p.role !== "Owner");
      p.active = !p.active;
      if (!p.active) {
        disrupt(db, p);
        db.links
          .filter((l) => [l.guardian, l.student].includes(p.id))
          .forEach((l) => (l.revoked = true));
      }
      break;
    }
    case "opt":
      me.opt = !!x.opt;
      break;
    case "shift": {
      admin();
      const p = get(db.people, x.id);
      check(p.role === "Instructor");
      shift(p, x);
      break;
    }
    case "fleet": {
      admin();
      const data = {
        name: str(x.name),
        kind: one(x.kind, ["Car", "Scooter"]),
        insurance: date(x.insurance),
        service: date(x.service),
        papers: str(x.papers),
      };
      if (x.id) {
        const car = get(db.fleet, x.id);
        check(car.kind === data.kind, "Vehicle type cannot change");
        Object.assign(car, data);
      } else add(db.fleet, data);
      break;
    }
    case "offline": {
      const r = db.fleet.find((v) => v.id === x.id) || get(db.people, x.id);
      check(r.kind && (!r.role || r.role === "Instructor"));
      check(
        office ||
          (me.role === "Instructor" &&
            (me.id === r.id ||
              (!r.offline &&
                db.lessons.some(
                  (l) =>
                    l.teacher === me.id &&
                    l.car === r.id &&
                    l.state === "Booked",
                )))),
      );
      r.offline = !r.offline;
      if (r.offline) {
        disrupt(db, r);
        if (!r.role)
          add(db.costs, {
            car: r.id,
            type: "Breakdown",
            amount: 0,
            when: ist(),
            note: "Out of service",
          });
      }
      break;
    }
    case "expense": {
      admin();
      get(db.fleet, x.car);
      const when = z.iso.datetime({ local: true }).parse(x.when);
      const l = db.lessons.find(
        (l) =>
          l.car === x.car &&
          stamp(l.start) <= stamp(when) &&
          stamp(when) < stamp(l.start) + l.minutes * 60000 &&
          ["Completed", "Booked"].includes(l.state),
      );
      add(db.costs, {
        car: x.car,
        type: one(x.type, ["Fuel", "Service", "Fine", "Insurance", "Repair"]),
        when,
        amount: cost(x.amount),
        driver: l?.driver || "Review needed",
        note: str(x.note),
      });
      break;
    }
    case "licence": {
      admin();
      const p = student();
      p.issued = date(x.issued);
      const expiry = new Date(p.issued);
      const original = expiry.getUTCDate();
      expiry.setUTCMonth(expiry.getUTCMonth() + c.months);
      if (expiry.getUTCDate() !== original) expiry.setUTCDate(0);
      p.expires = x.expires
        ? date(x.expires)
        : expiry.toISOString().slice(0, 10);
      check(p.expires > p.issued, "Check expiry date");
      break;
    }
    case "slots":
    case "book":
    case "move": {
      const old = x.id ? booking() : null;
      if (old)
        check(
          ["Pending", "Booked"].includes(old.state) &&
            old.type !== "RTO" &&
            old.type !== "Trial" &&
            (old.state === "Pending"
              ? old.student === me.id
              : stamp(old.start) >= Date.now() + 180 * 60000),
          "Only the learner can accept a disruption. Late moves require cancellation.",
        );
      const p = old ? get(db.people, old.student) : student();
      const type =
        old?.type ||
        one(x.type, ["Practical", "Simulator", "Theory", "RTO", "Extra"]);
      const course = courses.find((c) => c.name === p.course);
      check(course, "Course missing");
      const d = date(x.day);
      if (type === "Practical" && (!old || old.state === "Pending"))
        check(remaining(db, p) > 0, "No credits left. Choose Extra.");
      if (type === "Simulator")
        check(
          course.min === 45 &&
            db.lessons.filter(
              (l) =>
                l.student === p.id &&
                l.type === type &&
                l.id !== old?.id &&
                l.state !== "Cancelled",
            ).length < 4,
          "Simulator limit reached",
        );
      const defaultMinutes =
        type === "RTO"
          ? 120
          : type === "Theory" || type === "Simulator"
            ? 30
            : course.min;
      const customMinutes =
        type !== "RTO" &&
        x.minutes !== undefined &&
        x.minutes !== null &&
        String(x.minutes).trim() !== ""
          ? z.coerce.number().int().min(15).max(240).parse(x.minutes)
          : old?.minutes || defaultMinutes;
      const l = {
        student: p.id,
        type,
        kind: p.kind,
        minutes: customMinutes,
        buffer:
          course.min === 45 && ["Practical", "Extra"].includes(type) ? 15 : 0,
        teacher: x.teacher || null,
        car: x.car || null,
        ...(old ? { id: old.id } : {}),
        state: "Booked",
      };
      if (type === "RTO") {
        admin();
        check(
          p.issued &&
            stamp(d + "T00:00") >=
              stamp(p.issued + "T00:00") + c.wait * 86400000 &&
            d <= p.expires,
          "Outside test eligibility window",
        );
        l.location = str(x.location);
        l.reference = str(x.reference);
        check(
          !db.lessons.some((t) => t.reference === l.reference),
          "Test already recorded",
        );
        l.teacher = null;
        l.car =
          db.lessons
            .filter(
              (t) => t.student === p.id && t.car && t.state === "Completed",
            )
            .at(-1)?.car || null;
      }
      if (["Theory", "Simulator"].includes(type)) l.car = null;
      if (action === "slots") {
        const slots = [];
        for (let m = 360; m < 1200; m += 15) {
          const time =
            String(Math.floor(m / 60)).padStart(2, "0") +
            ":" +
            String(m % 60).padStart(2, "0");
          if (match(db, { ...l, start: d + "T" + time })) slots.push(time);
        }
        return { slots };
      }
      l.start =
        d +
        "T" +
        z
          .string()
          .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
          .parse(x.time);
      let next = match(db, l);
      if (type === "RTO" && !next && free(db, { ...l, car: null })) {
        next = { ...l, car: null, conflict: true };
        officeAlert(db, "Resolve RTO vehicle · " + l.start, l.reference);
      }
      check(next, "Slot unavailable. Refresh available times.");
      const prev = old?.teacher;
      const row = old ? Object.assign(old, next) : add(db.lessons, next);
      if (prev && prev !== row.teacher)
        notify(
          db,
          prev,
          "Lesson moved from your schedule",
          crypto.randomUUID(),
        );
      if (!old && type === "Extra")
        invoice(
          db,
          p.id,
          "Extra lesson",
          course.min === 60 ? course.fee : c.extra,
        );
      announce(db, row);
      break;
    }
    case "cancel": {
      const l = booking();
      check(
        l.state === "Booked" && l.type !== "RTO" && stamp(l.start) > Date.now(),
        "Cannot cancel this booking",
      );
      l.state =
        office && x.school
          ? "Cancelled"
          : stamp(l.start) - Date.now() < 10800000
            ? "Late cancellation"
            : "Cancelled";
      announce(db, l);
      break;
    }
    case "testCar": {
      admin();
      const l = booking();
      check(l.type === "RTO" && l.state === "Booked");
      get(db.fleet, x.car);
      check(free(db, { ...l, car: x.car }), "Car unavailable");
      l.car = x.car;
      l.conflict = false;
      announce(db, l);
      break;
    }
    case "result": {
      admin();
      const l = booking();
      check(
        l.type === "RTO" &&
          l.state === "Booked" &&
          stamp(l.start) <= Date.now(),
        "Check test date",
      );
      l.state = one(x.result, ["Passed", "Failed"]);
      notify(
        db,
        l.student,
        l.state === "Passed"
          ? "Test passed! Leave a review or explore a refresher course."
          : "Book an extra lesson and contact the office for a retest.",
        l.id,
      );
      break;
    }
    case "review":
      check(learner);
      add(db.reviews, { student: me.id, note: str(x.note) });
      break;
    case "complete": {
      const l = get(db.lessons, x.id);
      check(
        (office || l.teacher === me.id) &&
          l.type !== "RTO" &&
          l.state === "Booked" &&
          stamp(l.start) <= Date.now(),
        "Only assigned or office staff may close a started lesson",
      );
      l.state = x.absent ? "Absent" : "Completed";
      l.driver = x.absent ? "No driver" : str(x.driver);
      add(db.progress, {
        student: l.student,
        lesson: l.id,
        attendance: l.state,
        skill: str(x.skill),
        score: num(x.score, 5),
        feedback: str(x.feedback),
        published: !!x.published,
        internal: String(x.internal || "").slice(0, 500),
      });
      break;
    }
    case "quiz": {
      check(learner);
      const a = z.array(z.coerce.number()).length(5).parse(x.answers);
      add(db.quizzes, {
        student: me.id,
        score: [1, 0, 2, 0, 1].filter((n, i) => a[i] === n).length,
      });
      break;
    }
    case "invoice":
      admin();
      invoice(db, student().id, str(x.title), num(x.price), num(x.gov));
      break;
    case "cash":
      admin();
      payment(
        db,
        get(db.invoices, x.id),
        cost(x.amount),
        "Cash",
        "cash-" + str(x.request),
      );
      break;
    case "cashRefund": {
      check(owner);
      const original = get(db.payments, x.id);
      check(original.method === "Cash" && original.amount > 0);
      const amount = cost(x.amount);
      check(
        amount <= refundable(db, original),
        "Refund exceeds remaining payment",
      );
      add(db.payments, {
        student: original.student,
        invoice: original.invoice,
        amount: -amount,
        method: "Cash refund",
        parent: x.id,
        ref: crypto.randomUUID(),
      });
      break;
    }
    case "config": {
      check(owner);
      if (!db.config.length) add(db.config, {});
      Object.assign(db.config[0], {
        gst: num(x.gst, 100),
        rate: num(x.rate),
        extra: cost(x.extra),
        gstin: str(x.gstin),
        wait: num(x.wait, 365),
        months: num(x.months, 60),
      });
      break;
    }
    default:
      throw new Problem("Unknown action");
  }
  return { ok: true };
}
export function refundable(db, p) {
  return (
    p.amount +
    db.payments
      .filter((a) => a.parent === p.id)
      .reduce((s, a) => s + a.amount, 0) -
    db.orders
      .filter((o) => o.parent === p.id && o.status === "pending")
      .reduce((s, o) => s + o.amount, 0)
  );
}
export function reminders(db) {
  const tomorrow = day(Date.now() + 86400000),
    week = day(Date.now() + 7 * 86400000);
  for (const l of db.lessons) {
    if (l.state === "Booked" && l.start.startsWith(tomorrow))
      for (const to of [l.student, l.teacher])
        notify(
          db,
          to,
          l.type + " tomorrow · " + l.start.slice(11) + " IST",
          l.id + l.start + "tomorrow",
          l.id,
        );
    if (l.state === "Booked" && l.type === "RTO" && l.conflict)
      officeAlert(db, "Confirm the car for " + l.reference, l.id + "car");
    if (l.state === "Pending" && stamp(l.start) < Date.now() + 3600000)
      officeAlert(db, "Urgent learner follow-up · " + l.start, l.id + "urgent");
  }
  for (const r of [...db.fleet, ...db.people])
    for (const f of ["service", "insurance", "expiry", "expires"])
      if (r[f] && r[f] <= week) {
        const text = r.name + " · " + f + " due " + r[f],
          key = r.id + f + r[f];
        officeAlert(db, text, key);
        if (r.role) notify(db, r.id, text, key);
      }
  for (const b of db.invoices)
    if (due(db, b) > 0 && b.created < Date.now() - 86400000)
      notify(
        db,
        b.student,
        "Balance due · ₹" + due(db, b),
        b.id + "due" + day(),
      );
}
