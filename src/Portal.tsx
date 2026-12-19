import { useState, useRef, type ReactNode } from "react";
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from "recharts";
import { motion } from "framer-motion";
import {
  courses,
  day,
  ist,
  due,
  questions,
  remaining,
  money,
} from "./catalog.mjs";
import { brand, api, intake, form } from "./main";
type Row = Record<string, any>;
function input(
  name: string,
  title: string,
  type = "text",
  value: any = "",
  required = true,
) {
  return (
    <label>
      {title}
      <input
        name={name}
        type={type}
        required={required}
        step={type === "number" ? ".01" : undefined}
        defaultValue={value}
      />
    </label>
  );
}
function select(name: string, title: string, items: any[], optional = false) {
  return (
    <label>
      {title}
      <select name={name} required={!optional}>
        {optional && <option value="">Automatic</option>}
        {items.map((i) => (
          <option key={i.id ?? i} value={i.id ?? i}>
            {i.name ?? i}
          </option>
        ))}
      </select>
    </label>
  );
}
function tick(name: string, title: string) {
  return (
    <label>
      <input type="checkbox" name={name} /> {title}
    </label>
  );
}
async function pay(r: Row, finish: (a: string, x: Row) => void) {
  if (!(window as any).Razorpay)
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = resolve;
      s.onerror = () => reject(Error("Checkout unavailable"));
      document.head.append(s);
    });
  new (window as any).Razorpay({
    ...r,
    name: "FirstGear",
    handler: (x: Row) => finish("confirm", x),
  }).open();
}
export default function Portal({ db, refresh, logout }: any) {
  const {
    me,
    people,
    fleet,
    lessons,
    leads,
    config,
    invoices,
    payments,
    progress,
    alerts,
    files,
    links,
    costs,
    quizzes,
    reviews,
  } = db;
  const owner = me.role === "Owner",
    staff = owner || me.role === "Admin",
    student = me.role === "Learner",
    guardian = me.role === "Guardian",
    teacher = me.role === "Instructor";
  const [page, P] = useState("Overview"),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [q, Q] = useState(""),
    [range, R] = useState(30),
    [ocr, O] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const pupils = people.filter(
      (p: Row) => p.role === "Learner" && !p.provisional,
    ),
    teachers = people.filter((p: Row) => p.role === "Instructor");
  const name = (id: string) =>
    [...people, ...fleet].find((p) => p.id === id)?.name || "—";
  const tabs = [
    "Overview",
    ...(staff ? ["Enquiries", "People"] : []),
    ...(guardian ? [] : ["Schedule"]),
    ...(staff || teacher ? ["Fleet"] : []),
    "Progress",
    ...(staff || student ? ["Licence", "Documents", "Billing"] : []),
    ...(teacher ? [] : ["Guardians"]),
    ...(owner ? ["Reports"] : []),
    "Inbox",
  ];
  async function act(a: string, x: Row = {}, f?: HTMLFormElement) {
    B(true);
    M("Working…");
    try {
      if (a === "quiz") x.answers = questions.map((_, i) => x["answer" + i]);
      if (a === "upload") {
        const file = x.file;
        const data =
          x.label === "Signature"
            ? canvas.current?.toDataURL()
            : await new Promise<string>((resolve, reject) => {
                if (!file.size || file.size > 2097152)
                  return reject(Error("Select a file under 2 MB"));
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result));
                reader.readAsDataURL(file);
              });
        if (
          !data ||
          (x.label === "Signature" && !canvas.current?.dataset.signed)
        )
          throw Error("Sign in the box first");
        x.mime = data.split(";")[0].slice(5);
        x.data = data.split(",")[1];
        delete x.file;
      }
      const r = await api(a, x);
      if (a === "slots") {
        M(
          r.slots.length
            ? "Available times · " + r.slots.join(" · ")
            : "No matching slots. Try another day.",
        );
        return;
      }
      if (a === "checkout") {
        await pay(r, act);
        M("Complete the payment in checkout.");
        return;
      }
      if (a === "download") {
        const el = document.createElement("a");
        el.href = r.url;
        el.download = "FirstGear-" + x.id;
        el.click();
        M("Downloaded");
        return;
      }
      await refresh();
      M(a === "confirm" ? "Awaiting payment confirmation" : "Saved");
      f?.reset();
      f?.closest("details")?.removeAttribute("open");
    } catch (e: any) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  const action = (
    a: string,
    title: string,
    data: Row = {},
    fields?: ReactNode,
  ) =>
    fields ? (
      <details>
        <summary>{title}</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget;
            act(a, { ...form(f), ...data }, f);
          }}
        >
          {fields}
          <button disabled={busy}>{title}</button>
        </form>
      </details>
    ) : (
      <button
        className="soft"
        type="button"
        disabled={busy}
        onClick={() => act(a, data)}
      >
        {title}
      </button>
    );
  const rows = (list: Row[], render: (r: Row) => ReactNode) => {
    const items = list.filter(
      (r) =>
        !q ||
        JSON.stringify([r, name(r.student), name(r.teacher), name(r.car)])
          .toLowerCase()
          .includes(q.toLowerCase()),
    );
    return items.length ? (
      items.map((r) => <article key={r.id}>{render(r)}</article>)
    ) : (
      <p>No matching records.</p>
    );
  };
  const who = staff ? (
    select("student", "Learner", pupils)
  ) : (
    <input type="hidden" name="student" value={me.id} />
  );
  const shift = (
    <>
      {input("from", "Shift starts", "time", "06:00")}
      {input("until", "Shift ends", "time", "14:00")}
      {input("expiry", "Qualification expires", "date")}
      {select("kind", "Qualified for", ["Car", "Scooter", "Both"])}
      {tick("woman", "Woman instructor")}
    </>
  );
  const slot = (l?: Row, test = false) => (
    <>
      {!l && who}
      {test ? (
        <>
          {input("reference", "Official reference")}
          {input("location", "RTO location")}
        </>
      ) : (
        <>
          {!l &&
            select("type", "Session", [
              "Practical",
              "Theory",
              "Simulator",
              "Extra",
            ])}
          {select("teacher", "Instructor", teachers, true)}
          {select("car", "Vehicle", fleet, true)}
        </>
      )}
      {input("day", "Date", "date", day())}
      {input("time", "Start · IST", "time", "10:00")}
      {!test && (
        <button
          type="button"
          className="soft"
          onClick={(e) =>
            act("slots", { ...form(e.currentTarget.form!), id: l?.id })
          }
        >
          Check availability
        </button>
      )}
    </>
  );
  const schedule = (l: Row) => (
    <>
      <h3>
        {l.start.replace("T", " ")} · {l.type}
      </h3>
      <p>
        {name(l.student)} / {name(l.teacher)} / {name(l.car)} · {l.minutes} min
      </p>
      <b>
        {l.state} {l.conflict ? "· Needs a car" : ""} {l.location} {l.reference}
      </b>
      {l.type === "RTO" ? (
        staff &&
        l.state === "Booked" && (
          <>
            {action(
              "testCar",
              "Assign car",
              { id: l.id },
              select("car", "Car", fleet),
            )}
            {action(
              "result",
              "Record result",
              { id: l.id },
              select("result", "Outcome", ["Passed", "Failed"]),
            )}
          </>
        )
      ) : (
        <>
          {((student && l.state === "Pending") ||
            (!teacher && l.state === "Booked" && l.type !== "Trial")) &&
            action(
              "move",
              l.state === "Pending" ? "Accept new time" : "Move lesson",
              { id: l.id },
              slot(l),
            )}
          {l.state === "Booked" && (
            <>
              {!teacher &&
                action(
                  "cancel",
                  "Cancel lesson",
                  { id: l.id },
                  <>
                    <p>
                      Less than 3 hours before the lesson consumes a credit.
                    </p>
                    {staff && tick("school", "Cancelled by school")}
                  </>,
                )}
              {!student &&
                action(
                  "complete",
                  "Finish lesson",
                  { id: l.id },
                  <>
                    {tick("absent", "Absent")}
                    {input("driver", "Actual driver")}
                    {input("skill", "Skill or topic")}
                    {input("score", "Rating out of 5", "number")}
                    {input("feedback", "Learner feedback")}
                    {input(
                      "internal",
                      "Private teaching notes",
                      "text",
                      "",
                      false,
                    )}
                    {tick("published", "Share with approved guardians")}
                  </>,
                )}
            </>
          )}
        </>
      )}
    </>
  );
  const vehicle = (v?: Row) =>
    action(
      "fleet",
      v ? "Update papers" : "Add vehicle",
      { id: v?.id },
      <>
        {input("name", "Registration", "text", v?.name)}
        {v ? (
          <input type="hidden" name="kind" value={v.kind} />
        ) : (
          select("kind", "Class", ["Car", "Scooter"])
        )}
        {input("insurance", "Insurance expiry", "date", v?.insurance)}
        {input("service", "Next service", "date", v?.service)}
        {input("papers", "Document references", "text", v?.papers)}
      </>,
    );
  const recent = (r: Row) =>
    day(r.created) >= day(Date.now() - (range - 1) * 86400000);
  const total = (list: Row[]) => list.reduce((sum, r) => sum + r.amount, 0);
  const period = payments.filter(recent),
    earned = total(period);
  const firstTests = pupils
    .map(
      (p: Row) =>
        lessons
          .filter(
            (l: Row) =>
              l.type === "RTO" &&
              l.student === p.id &&
              ["Passed", "Failed"].includes(l.state),
          )
          .sort((a: Row, b: Row) => a.start.localeCompare(b.start))[0],
    )
    .filter(
      (l: Row) => l && recent({ created: Date.parse(l.start + "+05:30") }),
    );
  const reportRows = [
    ["Net collections", earned],
    [
      "First passes",
      firstTests.filter((t: Row) => t.state === "Passed").length,
    ],
    ["First attempts", firstTests.length],
    ["New enquiries", leads.filter(recent).length],
    ["Converted", leads.filter((l: Row) => recent(l) && l.student).length],
    ["Outstanding", invoices.reduce((s: number, b: Row) => s + due(db, b), 0)],
    ...["Cash", "Online", "Cash refund", "Online refund"].map((k) => [
      k,
      total(period.filter((r: Row) => r.method === k)),
    ]),
    ...fleet.map((v: Row) => [
      "Cost " + v.id,
      total(costs.filter((r: Row) => r.car === v.id && recent(r))),
    ]),
  ];
  const chart = courses.map((c) => ({
    name: c.name,
    INR: total(
      period.filter(
        (r: Row) =>
          pupils.find((p: Row) => p.id === r.student)?.course === c.name,
      ),
    ),
  }));
  const today = lessons.filter((l: Row) => l.start.startsWith(day()));
  const amount = input("amount", "Amount in INR", "number");
  const notice = (
    <p className="notice" role="status" onClick={() => M("")}>
      {msg}
    </p>
  );
  return (
    <div className="portal">
      <header>
        {brand}
        <span>
          {db.demo ? "Demo · Sample data only · " : ""}
          {me.name} · {me.role}
        </span>
        <button onClick={logout}>Sign out</button>
      </header>
      <nav>
        {tabs.map((t) => (
          <button
            key={t}
            className={page === t ? "on" : ""}
            onClick={() => {
              P(t);
              Q("");
              M("");
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      <div className="between">
        <h2>{page}</h2>
        <input
          placeholder="Search this view"
          aria-label="Search this view"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
      </div>
      {msg && notice}
      <motion.section
        key={page}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="panel"
      >
        {page === "Overview" && (
          <>
            <div className="cards">
              {(guardian
                ? [
                    ["Shared notes", progress.length],
                    ["Links", links.length],
                  ]
                : [
                    ["Today’s sessions", today.length],
                    [
                      "Awaiting approval",
                      lessons.filter((l: Row) => l.state === "Pending").length,
                    ],
                    ...[
                      student
                        ? ["Credits free", remaining(db, me)]
                        : ["Vehicles", fleet.length],
                    ],
                    ...[
                      owner
                        ? ["Period collections", money(earned)]
                        : ["Messages", alerts.length],
                    ],
                  ]
              ).map(([k, v]) => (
                <article key={k}>
                  <small>{k}</small>
                  <h2>{v}</h2>
                </article>
              ))}
            </div>
            <h3>{guardian ? "Shared progress" : "Today’s schedule"}</h3>
            {guardian
              ? rows(progress, (r) => (
                  <p>
                    {name(r.student)} · {r.skill} · {r.feedback}
                  </p>
                ))
              : rows(today, schedule)}
          </>
        )}
        {page === "Enquiries" && (
          <>
            {action(
              "lead",
              "New enquiry",
              {},
              <>
                {intake()}
                {select("source", "Source", ["Phone", "WhatsApp", "Walk-in"])}
              </>,
            )}
            {rows(leads, (l) => (
              <>
                <h3>
                  {l.name} · {l.stage}
                </h3>
                <p>
                  {l.source} · {l.course} · {l.phone} · {l.email} · {l.pickup} ·{" "}
                  {l.requested} · {l.preference} ·{" "}
                  {l.licence ? "Has learner licence" : "Licence pending"}
                </p>
                <p>
                  {l.note} {l.follow}
                </p>
                {!l.student && (
                  <>
                    {action(
                      "trialSlot",
                      "Book trial",
                      { id: l.id },
                      <>
                        {input("day", "Date", "date", day())}
                        {input("time", "Time", "time", "10:00")}
                        {select("teacher", "Instructor", teachers, true)}
                        {select("car", "Vehicle", fleet, true)}
                      </>,
                    )}
                    {action(
                      "follow",
                      "Update trial",
                      { id: l.id },
                      <>
                        {select("stage", "Stage", [
                          "Contacted",
                          "Trial requested",
                          "Trial completed",
                          "Closed",
                        ])}
                        {input("note", "Outcome or notes")}
                        {input("follow", "Follow up", "date")}
                      </>,
                    )}
                    {action("invite", "Approve enrolment and invite", {
                      role: "Learner",
                      lead: l.id,
                    })}
                  </>
                )}
              </>
            ))}
          </>
        )}
        {page === "People" && (
          <>
            {(owner
              ? ["Admin", "Instructor", "Guardian"]
              : ["Instructor", "Guardian"]
            ).map((role) => (
              <div key={role}>
                {action(
                  "invite",
                  "Invite " + role,
                  { role },
                  <>
                    {input("name", "Name")}
                    {input("email", "Email", "email")}
                    {input("phone", "Phone", "tel")}
                    {role === "Instructor" && shift}
                    {role === "Guardian" && (
                      <>
                        {who}
                        <label>
                          <input type="checkbox" required />
                          Identity verified
                        </label>
                      </>
                    )}
                  </>,
                )}
              </div>
            ))}
            {rows(people, (p) => (
              <>
                <h3>
                  {p.name} · {p.role}
                </h3>
                <p>
                  {p.email} · {p.phone} {p.course} {p.pickup} {p.expiry}{" "}
                  {!p.active ? "Inactive" : ""}
                </p>
                {p.invite &&
                  action("resend", "Resend invitation", { id: p.id })}
                {owner &&
                  p.role !== "Owner" &&
                  action("toggle", p.active ? "Deactivate" : "Restore", {
                    id: p.id,
                  })}
                {p.role === "Instructor" && (
                  <>
                    {action("shift", "Update shift", { id: p.id }, shift)}
                    {action(
                      "offline",
                      p.offline ? "Return to work" : "Mark absent",
                      { id: p.id },
                    )}
                  </>
                )}
                {p.role === "Guardian" &&
                  action("link", "Verify and link", { id: p.id }, who)}
              </>
            ))}
          </>
        )}
        {page === "Schedule" && (
          <>
            {!teacher && action("book", "New lesson", {}, slot())}
            {teacher &&
              action(
                "offline",
                me.offline ? "Absence reported" : "Report absence",
                { id: me.id },
              )}
            {rows(
              [...lessons].sort((a, b) => b.start.localeCompare(a.start)),
              schedule,
            )}
          </>
        )}
        {page === "Fleet" && (
          <>
            {staff && vehicle()}
            {rows(fleet, (v) => (
              <>
                <h3>
                  {v.name} · {v.kind} {v.offline ? "· Unavailable" : ""}
                </h3>
                {staff && (
                  <>
                    <p>
                      Insurance {v.insurance} · Service {v.service} · {v.papers}
                    </p>
                    {vehicle(v)}
                    {action(
                      "expense",
                      "Record expense",
                      { car: v.id },
                      <>
                        {select("type", "Category", [
                          "Fuel",
                          "Service",
                          "Fine",
                          "Insurance",
                          "Repair",
                        ])}
                        {input("when", "Time", "datetime-local", ist())}
                        {amount}
                        {input("note", "Details")}
                      </>,
                    )}
                  </>
                )}
                {(staff || !v.offline) &&
                  action(
                    "offline",
                    v.offline ? "Restore vehicle" : "Report breakdown",
                    { id: v.id },
                  )}
              </>
            ))}
            {rows(costs, (c) => (
              <p>
                {name(c.car)} · {c.type} · {c.when} · {money(c.amount)} ·{" "}
                {c.note} · {c.driver}
              </p>
            ))}
          </>
        )}
        {page === "Progress" && (
          <>
            {(student || staff) &&
              rows(pupils, (p) => (
                <>
                  <b>
                    {p.name} · {p.course}
                  </b>
                  <p>
                    {remaining(db, p)} practical credits free ·{" "}
                    {
                      lessons.filter(
                        (l: Row) =>
                          l.student === p.id &&
                          l.state === "Completed" &&
                          l.type === "Simulator",
                      ).length
                    }{" "}
                    simulator sessions complete ·{" "}
                    {lessons.some(
                      (l: Row) =>
                        l.student === p.id &&
                        l.state === "Completed" &&
                        l.type === "Theory",
                    )
                      ? "Theory complete"
                      : "Theory pending"}
                  </p>
                </>
              ))}
            {student &&
              action(
                "quiz",
                "Practice test",
                {},
                <>
                  {questions.map(([title, ...answers], i) => (
                    <div key={i}>
                      {select(
                        "answer" + i,
                        title,
                        answers.map((name, id) => ({ id, name })),
                      )}
                    </div>
                  ))}
                </>,
              )}
            {!guardian &&
              !teacher &&
              rows(quizzes, (r) => (
                <b>
                  {name(r.student)} · {r.score}/5 ·{" "}
                  {r.score >= 4 ? "Ready for review" : "Keep practising"}
                </b>
              ))}
            {rows(progress, (r) => (
              <>
                <h3>
                  {name(r.student)} · {r.skill} · {r.score}/5
                </h3>
                <p>
                  {day(r.created)} · {r.attendance} · {r.feedback}
                </p>
                {r.internal}
              </>
            ))}
            {teacher &&
              rows(pupils, (r) => (
                <p>
                  {r.name} · {r.phone} · {r.pickup}
                </p>
              ))}
          </>
        )}
        {page === "Licence" && (
          <>
            {staff && (
              <>
                {action(
                  "licence",
                  "Verify licence dates",
                  {},
                  <>
                    {who}
                    {input("issued", "Issued", "date")}
                    {input(
                      "expires",
                      "Expiry on document (blank uses school default)",
                      "date",
                      "",
                      false,
                    )}
                  </>,
                )}
                {action(
                  "book",
                  "Record confirmed test",
                  { type: "RTO" },
                  slot(undefined, true),
                )}
              </>
            )}
            {rows(pupils, (p) => (
              <p>
                {p.name} ·{" "}
                {p.issued
                  ? "Eligible from " +
                    day(Date.parse(p.issued) + config.wait * 86400000) +
                    " · Expires " +
                    p.expires
                  : "Awaiting licence"}
              </p>
            ))}
            {rows(
              lessons.filter((l: Row) => l.type === "RTO"),
              schedule,
            )}
            {student &&
              action("review", "Leave a review", {}, input("note", "Review"))}
          </>
        )}

        {page === "Guardians" &&
          rows(links, (l) => (
            <>
              <h3>
                {name(l.student)} + {name(l.guardian)}
              </h3>
              <p>
                {l.revoked
                  ? "Revoked"
                  : l.consent && l.accepted
                    ? "Sharing active"
                    : "Pending approval"}{" "}
                · Read-only attendance, progress and shared feedback
              </p>
              {!l.revoked && (
                <>
                  {((student && !l.consent) || (guardian && !l.accepted)) &&
                    action(
                      "consent",
                      guardian ? "Accept invitation" : "Approve sharing",
                      { id: l.id },
                    )}
                  {!guardian &&
                    action("consent", "Revoke access", {
                      id: l.id,
                      revoke: true,
                    })}
                </>
              )}
            </>
          ))}
        {page === "Documents" && (
          <>
            {action(
              "upload",
              "Upload document",
              {},
              <>
                {who}
                {select("label", "Type", [
                  "Identity",
                  "Address",
                  "Licence",
                  "Photo",
                ])}
                <input
                  name="file"
                  required
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                />
                <button
                  className="soft"
                  type="button"
                  onClick={async (e) => {
                    const f =
                      e.currentTarget.form!.querySelector<HTMLInputElement>(
                        "input[type=file]",
                      )!.files?.[0];
                    if (!f?.type.startsWith("image/"))
                      return M("Use a photo for OCR");
                    try {
                      M("Reading image…");
                      const { createWorker } = await import("tesseract.js");
                      const w = await createWorker("eng");
                      try {
                        O((await w.recognize(f)).data.text.slice(0, 2000));
                        M("Review the text before saving");
                      } finally {
                        await w.terminate();
                      }
                    } catch {
                      M("Enter the details manually");
                    }
                  }}
                >
                  Read photo
                </button>
                <textarea
                  placeholder="Review extracted details"
                  name="notes"
                  value={ocr}
                  onChange={(e) => O(e.target.value)}
                />
              </>,
            )}
            {student &&
              action(
                "upload",
                "Sign enrolment",
                {
                  label: "Signature",
                  notes: "Enrolment · " + me.name + " · " + me.course,
                },
                <>
                  <p>
                    I confirm enrolment in {me.course} as {me.name}.
                  </p>
                  {who}
                  <canvas
                    width="500"
                    height="160"
                    ref={canvas}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      e.currentTarget.getContext("2d")!.beginPath();
                    }}
                    onPointerMove={(e) => {
                      const c = e.currentTarget;
                      if (!c.hasPointerCapture(e.pointerId)) return;
                      const ctx = c.getContext("2d")!;
                      ctx.lineTo(
                        (e.nativeEvent.offsetX * 500) / c.clientWidth,
                        (e.nativeEvent.offsetY * 160) / c.clientHeight,
                      );
                      ctx.stroke();
                      c.dataset.signed = "yes";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      canvas.current!.width = 500;
                      delete canvas.current!.dataset.signed;
                    }}
                  >
                    Clear
                  </button>
                </>,
              )}
            {rows(files, (f) => (
              <>
                <b>
                  {name(f.student)} · {f.label}
                </b>
                <p>{f.notes}</p>
                {action("download", "Download", { id: f.id })}
              </>
            ))}
          </>
        )}
        {page === "Billing" && (
          <>
            {staff &&
              db.conflicts?.map((o: Row) => (
                <p key={o.id}>
                  Payment reconciliation required · {o.capture} ·{" "}
                  {money(o.amount)}
                </p>
              ))}
            {staff &&
              action(
                "invoice",
                "Issue invoice",
                {},
                <>
                  {who}
                  {input("title", "Service")}
                  {input("price", "School fee including tax", "number")}
                  {input("gov", "Government fee", "number", 0)}
                </>,
              )}
            {rows(invoices, (b) => (
              <>
                <h3>
                  {name(b.student)} · {b.title}
                </h3>
                <p>
                  FirstGear · {day(b.created)} · {b.id} · GSTIN {b.gstin}
                </p>
                <p>
                  School {money(b.amount - b.gov - b.gst)} · GST {b.rate}%{" "}
                  {money(b.gst)} · Government {money(b.gov)}
                </p>
                <b>
                  Total {money(b.amount)} · Due {money(due(db, b))}
                </b>
                {due(db, b) > 0 &&
                  action(
                    staff ? "cash" : "checkout",
                    staff ? "Record cash" : "Pay online",
                    { id: b.id },
                    amount,
                  )}
                {payments
                  .filter((p: Row) => p.invoice === b.id)
                  .map((p: Row) => (
                    <div key={p.id}>
                      <p>
                        Receipt {p.ref} · {day(p.created)} · {p.method} ·{" "}
                        {money(p.amount)}
                      </p>
                      {owner &&
                        p.amount > 0 &&
                        action(
                          p.method === "Cash" ? "cashRefund" : "refund",
                          "Refund",
                          { id: p.id },
                          amount,
                        )}
                    </div>
                  ))}
                <button
                  className="soft"
                  onClick={(e) => {
                    const a = e.currentTarget.closest("article")!;
                    a.classList.add("print");
                    window.print();
                    a.classList.remove("print");
                  }}
                >
                  Print invoice
                </button>
              </>
            ))}
          </>
        )}
        {page === "Reports" && (
          <>
            <select value={range} onChange={(e) => R(+e.target.value)}>
              <option value="1">Today</option>
              <option value="7">Last week</option>
              <option value="30">Last 30 days</option>
            </select>
            <h3>
              Net collections {money(earned)} · Fleet{" "}
              {money(total(costs.filter(recent)))}
            </h3>
            <p>
              Enrolled {leads.filter((l: Row) => recent(l) && l.student).length}{" "}
              / {leads.filter(recent).length} enquiries · First test passes{" "}
              {
                pupils.filter(
                  (p: Row) =>
                    lessons
                      .filter(
                        (l: Row) => l.type === "RTO" && l.student === p.id,
                      )
                      .sort((a: Row, b: Row) =>
                        a.start.localeCompare(b.start),
                      )[0]?.state === "Passed",
                ).length
              }{" "}
              overall
            </p>
            <div className="cards">
              {reportRows.slice(1, 10).map(([key, value], i) => (
                <article key={key}>
                  <small>{key}</small>
                  <h3>{i < 4 ? value : money(value)}</h3>
                </article>
              ))}
            </div>
            <h3>Collections by learner course</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chart}>
                <XAxis dataKey="name" />
                <Tooltip />
                <Bar dataKey="INR" fill="#323740" radius={8} />
              </BarChart>
            </ResponsiveContainer>
            {rows(teachers, (t) => {
              const hours =
                lessons
                  .filter(
                    (l: Row) =>
                      l.teacher === t.id &&
                      l.state === "Completed" &&
                      recent({ created: Date.parse(l.start + "+05:30") }),
                  )
                  .reduce((s: number, l: Row) => s + l.minutes, 0) / 60;
              return (
                <b>
                  {t.name} · {hours} hours · {money(hours * config.rate)}
                </b>
              );
            })}
            {rows(fleet, (v) => (
              <p>
                {v.name} ·{" "}
                {money(
                  total(costs.filter((r: Row) => r.car === v.id && recent(r))),
                )}{" "}
                ·{" "}
                {
                  costs.filter(
                    (r: Row) =>
                      r.car === v.id && recent(r) && r.type === "Breakdown",
                  ).length
                }{" "}
                breakdowns
              </p>
            ))}
            {rows(reviews, (v) => (
              <p>
                {name(v.student)} · {v.note}
              </p>
            ))}
            <a
              download="collections.csv"
              href={
                "data:text/csv;charset=utf-8," +
                encodeURIComponent(
                  "Metric,Value\n" +
                    [...reportRows, ...chart.map((r) => [r.name, r.INR])]
                      .map((r) => r.join(","))
                      .join("\n"),
                )
              }
            >
              Download report
            </a>
            {action(
              "config",
              "School settings",
              {},
              <>
                {input("gstin", "GSTIN", "text", config.gstin)}
                {input("gst", "GST %", "number", config.gst)}
                {input("rate", "Hourly pay", "number", config.rate)}
                {input("extra", "Extra lesson", "number", config.extra)}
                {input("wait", "Waiting days", "number", config.wait)}
                {input("months", "Validity months", "number", config.months)}
              </>,
            )}
          </>
        )}
        {page === "Inbox" && (
          <>
            {action(
              "opt",
              me.opt ? "Stop WhatsApp updates" : "Enable WhatsApp updates",
              { opt: !me.opt },
            )}
            {rows(alerts.slice().reverse(), (r) => (
              <p>
                {ist(r.created)} · {r.text} · Email {r.email} · WhatsApp{" "}
                {r.whatsapp} {r.failed ? "Follow up required" : ""}
              </p>
            ))}
          </>
        )}
      </motion.section>
    </div>
  );
}
