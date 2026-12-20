import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { motion, MotionConfig, useScroll } from "framer-motion";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  CarFront,
  GraduationCap,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  Plus,
  ArrowRight,
  Clock3,
  Menu,
  X,
  PanelLeft,
  BookOpen,
  CheckCircle2,
  TriangleAlert,
  Wrench,
  UserRoundCheck,
  RotateCcw,
  SlidersHorizontal,
  School,
  type LucideIcon,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import {
  learners,
  teachers,
  vehicles,
  kind,
  duration,
  dateKey,
  time,
  seed,
  status,
  available,
  replacement,
  disrupt,
  type Lesson,
} from "./school";

const pages: Record<string, LucideIcon> = {
  Overview: LayoutDashboard,
  Schedule: CalendarDays,
  Learners: Users,
  Instructors: UserRoundCheck,
  Fleet: CarFront,
  Courses: BookOpen,
};
const courses = [
  ["Two-Wheeler", "10 × 30 min · Road signs class", "₹3,500"],
  [
    "Car Learner",
    "20 × 45 min · Pickup, theory and 4 simulator sessions",
    "₹7,500",
  ],
  [
    "Car + Licence",
    "Car Learner plus forms, test booking and test vehicle",
    "₹10,500",
  ],
  ["Refresher", "60 min · For licence holders", "₹700 / lesson"],
];
const key = "firstgear-v1";
const initial = () => ({
  lessons: seed(),
  off: ["Car 11", "Scooter 6"],
  alerts: [
    "Car 11 · Scheduled maintenance",
    "Scooter 6 · Insurance renewal pending",
  ],
  read: false,
});
type SchoolState = ReturnType<typeof initial>;
function Avatar({ name }: { name: string }) {
  return (
    <span className={"avatar c" + (Math.max(0, learners.indexOf(name)) % 6)}>
      {name
        .split(" ")
        .map((n) => n[0])
        .join("")}
    </span>
  );
}
function Stat({
  icon: Icon,
  label,
  value,
  color,
  i,
  go,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  color: string;
  i: number;
  go: () => void;
}) {
  const d = [
    "M0 33 L10 28 19 30 30 18 42 22 54 11 66 15 78 5",
    "M0 33 L12 24 23 28 35 15 46 20 58 8 68 13 78 4",
    "M0 30 L10 23 20 26 33 13 45 18 57 9 68 15 78 10",
    "M0 30 L10 29 22 18 33 24 46 12 56 18 67 6 78 8",
  ][i];
  return (
    <motion.button
      whileHover={{ y: -3 }}
      onClick={go}
      className="box stat"
      style={{ color }}
    >
      <div className="flex items-center gap-3">
        <span className="tile">
          <Icon size={19} />
        </span>
        <span className="label">{label}</span>
      </div>
      <div className="flex items-end justify-between">
        <strong>{value}</strong>
        <svg aria-hidden="true" width="80" height="40" viewBox="0 0 80 40">
          <defs>
            <linearGradient id={"g" + i} x2="0" y2="1">
              <stop stopColor={color} stopOpacity=".22" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={d + " V40H0Z"} fill={"url(#g" + i + ")"} />
          <motion.path
            d={d}
            fill="none"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6 }}
          />
        </svg>
      </div>
    </motion.button>
  );
}
function App() {
  const [db, set] = useState<SchoolState>(
    () => JSON.parse(localStorage.getItem(key) || "null") || initial(),
  );
  const { lessons, off, alerts } = db;
  const [page, P] = useState("Overview"),
    [modal, M] = useState(""),
    [day, D] = useState(dateKey()),
    [filter, F] = useState("All"),
    [query, Q] = useState(""),
    [resource, R] = useState(""),
    [id, I] = useState(-1),
    [error, E] = useState(""),
    [drawer, B] = useState(false),
    [collapsed, C] = useState(false),
    [toast, T] = useState(""),
    [role, U] = useState("Office"),
    [student, S] = useState(learners[10]);
  const dialog = useRef<HTMLDialogElement>(null);
  const { scrollYProgress } = useScroll();
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(db));
  }, [db]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => T(""), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  function open(m = "") {
    E("");
    Q("");
    M(m);
    B(false);
    if (m) dialog.current?.showModal();
    else dialog.current?.close();
  }
  function go(p: string) {
    P(p);
    F("All");
    open();
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (office && (e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        open("Search");
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [role]);
  const overview = page === "Overview",
    office = role === "Office",
    schedule = page === "Schedule";
  const daily = lessons
    .filter((l) => l.day === day)
    .sort((a, b) => a.start - b.start);
  const shown = (
    office
      ? daily
      : lessons
          .filter((l) => l.student === student)
          .sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start)
  ).filter((l) => filter === "All" || status(l) === filter);
  const live = lessons.filter(
      (l) => status(l) === "In progress" && !off.includes(l.car),
    ),
    pending = lessons.filter((l) => l.pending);
  const count = vehicles.filter((v) => !off.includes(v)).length;
  const selected = lessons.find((l) => l.id === id);
  const profiles = [...learners, ...teachers, ...vehicles];
  function detail(r: string) {
    R(r);
    open(
      learners.includes(r)
        ? "Learner profile"
        : teachers.includes(r)
          ? "Instructor details"
          : "Vehicle details",
    );
  }
  function lesson(l: Lesson) {
    I(l.id);
    open("Lesson details");
  }
  function save(next: Lesson) {
    if (!available(lessons, off, next)) {
      E(
        "This time conflicts with another booking, availability or opening hours. Try another slot.",
      );
      return;
    }
    const message =
      next.student + " · " + next.day + " · " + time(next.start) + " confirmed";
    set({
      ...db,
      lessons: [...lessons.filter((l) => l.id !== next.id), next],
      alerts: [message, ...alerts],
      read: false,
    });
    D(next.day);
    F("All");
    open();
    T(message);
  }
  function profile(r: string) {
    const learner = learners.includes(r),
      staff = teachers.includes(r);
    return (
      <button key={r} className="line" onClick={() => detail(r)}>
        {learner ? (
          <Avatar name={r} />
        ) : staff ? (
          <UserRoundCheck />
        ) : (
          <CarFront />
        )}
        <div className="grow">
          {r}
          <small>{learner ? "Learner" : staff ? "Instructor" : kind(r)}</small>
        </div>
        {!learner && (
          <small>
            {off.includes(r)
              ? "Unavailable"
              : live.some((l) => l.car === r || l.teacher === r)
                ? "In use"
                : "On roster"}
          </small>
        )}
        <ChevronRight />
      </button>
    );
  }
  function row(l: Lesson) {
    return (
      <button key={l.id} className="row" onClick={() => lesson(l)}>
        <div>
          {time(l.start)}
          <small>{office ? duration(l.car) + " min" : l.day}</small>
        </div>
        <div className="flex items-center gap-2">
          <Avatar name={l.student} />
          {l.student}
        </div>
        <span>{l.teacher}</span>
        <span>{l.car}</span>
        <div>
          <span className={"badge " + status(l).split(" ")[0]}>
            {status(l)}
          </span>
        </div>
      </button>
    );
  }
  function switchRole(r: string) {
    U(r);
    go(r === "Office" ? "Overview" : "My lessons");
  }
  const name = office ? "Aditya Rao" : student;
  const dateControl = (
    <label className="btn date">
      <CalendarDays />
      {new Date(day + "T12:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}
      <ChevronDown />
      <input
        aria-label="Select date"
        type="date"
        value={day}
        onChange={(e) => {
          D(e.target.value || dateKey());
          F("All");
        }}
        onClick={(e) => e.currentTarget.showPicker?.()}
      />
    </label>
  );
  const choices = selected?.pending
    ? Array.from({ length: 56 }, (_, i) => 360 + i * 15)
        .filter((t) => t !== selected.start)
        .map((t) => replacement(lessons, off, selected, t))
        .filter((l) => l !== undefined)
        .sort(
          (a, b) =>
            Math.abs(a.start - selected.start) -
            Math.abs(b.start - selected.start),
        )
        .slice(0, 4)
    : [];
  return (
    <div className={(drawer ? "drawer " : "") + (collapsed ? "collapsed" : "")}>
      <motion.div className="scroll" style={{ scaleX: scrollYProgress }} />
      {drawer && (
        <button
          aria-label="Close navigation"
          className="shade"
          onClick={() => B(false)}
        />
      )}
      <aside>
        <div className="brand">
          <svg width="37" height="35" viewBox="0 0 37 35">
            <path
              fill="#5546ef"
              d="M9 3H37L32 11H6ZM5 14H28L23 22H13L9 32H0Z"
            />
          </svg>
          FirstGear
        </div>
        <button className="school" onClick={() => open("Switch portal")}>
          <span className="tile">
            <School />
          </span>
          <div>
            FirstGear Pune<small>{role} portal</small>
          </div>
          <ChevronDown />
        </button>
        <nav>
          {Object.entries(office ? pages : { "My lessons": GraduationCap }).map(
            ([p, Icon], i) => (
              <div key={p}>
                {(i === 0 || i === 2) && (
                  <h4>{i ? "Management" : "Workspace"}</h4>
                )}
                <button
                  className={p === page ? "active" : ""}
                  onClick={() => go(p)}
                >
                  <Icon />
                  {p}
                </button>
              </div>
            ),
          )}
        </nav>
        <div className="foot">
          <button onClick={() => open("Demo settings")}>
            <SlidersHorizontal />
            Demo settings
          </button>
          <button onClick={() => open("Switch portal")}>
            <Avatar name={name} />
            <div>
              {name}
              <small>{office ? "Administrator" : "Learner"}</small>
            </div>
            <ChevronDown />
          </button>
        </div>
      </aside>
      <main>
        <header>
          <button
            className="desktop"
            aria-label="Toggle sidebar"
            onClick={() => C(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button className="mobile" aria-label="Menu" onClick={() => B(true)}>
            <Menu />
          </button>
          <span className="crumb">FirstGear</span>
          <ChevronRight className="crumb" />
          <b>{page}</b>
          <div className="grow" />
          {office && (
            <>
              <button className="search" onClick={() => open("Search")}>
                <Search />
                <span>Search people or vehicles</span>
                <kbd>Ctrl K</kbd>
              </button>
              <button
                className="bell"
                aria-label="Notifications"
                onClick={() => {
                  set({ ...db, read: true });
                  open("Notifications");
                }}
              >
                <Bell />
                {!db.read && <i />}
              </button>
            </>
          )}
          <button
            aria-label="Switch portal"
            onClick={() => open("Switch portal")}
          >
            <Avatar name={name} />
          </button>
        </header>
        <motion.article
          key={page}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="heading">
            <div>
              <h1>{overview ? "Dashboard" : page}</h1>
              <p>
                {overview
                  ? "Welcome back, Aditya. Here’s your school at a glance."
                  : office
                    ? "FirstGear Driving School · Pune"
                    : student + " · Learner portal"}
              </p>
            </div>
            {office && (overview || schedule) && (
              <div className="flex gap-3">
                {dateControl}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  className="btn primary"
                  onClick={() => open("New lesson")}
                >
                  <Plus />
                  New lesson
                </motion.button>
              </div>
            )}
          </div>
          {overview && (
            <div className="stats">
              <Stat
                i={0}
                label="Active learners"
                icon={Users}
                value={String(learners.length)}
                color="#6255ed"
                go={() => go("Learners")}
              />
              <Stat
                i={1}
                label={day === dateKey() ? "Lessons today" : "Lessons"}
                icon={CalendarDays}
                value={String(daily.length)}
                color="#1780ed"
                go={() => go("Schedule")}
              />
              <Stat
                i={2}
                label="Instructors"
                icon={GraduationCap}
                value={String(teachers.filter((t) => !off.includes(t)).length)}
                color="#0aa780"
                go={() => go("Instructors")}
              />
              <Stat
                i={3}
                label="Active vehicles"
                icon={CarFront}
                value={count + " / 18"}
                color="#ed8b28"
                go={() => go("Fleet")}
              />
            </div>
          )}
          {(overview || schedule || !office) && (
            <div className={overview ? "gridMain" : ""}>
              <section className="box table">
                <div className="title">
                  <h2>
                    {!office
                      ? "Your schedule"
                      : day === dateKey()
                        ? "Today’s schedule"
                        : "Lesson schedule"}
                  </h2>
                  {overview && (
                    <button className="link" onClick={() => go("Schedule")}>
                      View all <ArrowRight />
                    </button>
                  )}
                </div>
                <div className="tabs">
                  {[
                    "All",
                    "In progress",
                    "Scheduled",
                    "Completed",
                    ...(pending.length ? ["Needs approval"] : []),
                  ].map((f) => (
                    <button
                      key={f}
                      className={f === filter ? "chosen" : ""}
                      onClick={() => F(f)}
                    >
                      {f}
                      {f === "All" && (
                        <em>
                          {office
                            ? daily.length
                            : lessons.filter((l) => l.student === student)
                                .length}
                        </em>
                      )}
                    </button>
                  ))}
                </div>
                <div className="row labels">
                  {["Time", "Learner", "Instructor", "Vehicle", "Status"].map(
                    (h) => (
                      <span key={h}>{h}</span>
                    ),
                  )}
                </div>
                {shown.slice(0, overview ? 8 : undefined).map(row)}
                {!shown.length && <p className="empty">No lessons here yet.</p>}
              </section>
              {overview && (
                <div className="side">
                  <section className="box">
                    <div className="title">
                      <h2>Fleet status</h2>
                      <button className="link" onClick={() => go("Fleet")}>
                        View fleet <ArrowRight />
                      </button>
                    </div>
                    <img src="/fleet.svg" alt="FirstGear training car" />
                    <div className="bar">
                      <i style={{ flex: count - live.length }} />
                      <i style={{ flex: live.length }} />
                      <i style={{ flex: 18 - count }} />
                    </div>
                    {["Available", "In use", "Unavailable"].map((s, i) => (
                      <button
                        key={s}
                        className="legend"
                        onClick={() => go("Fleet")}
                      >
                        <i />
                        {s}
                        <b>
                          {[count - live.length, live.length, 18 - count][i]}
                        </b>
                      </button>
                    ))}
                  </section>
                  <motion.section
                    className="box"
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                  >
                    <div className="title">
                      <h2>Quick actions</h2>
                    </div>
                    {[
                      ["Report breakdown", TriangleAlert],
                      ["Mark instructor absent", Clock3],
                      ["Review changes", CheckCircle2],
                    ].map(([s, Icon]: any) => (
                      <button
                        key={s}
                        className="action"
                        onClick={() => {
                          R("");
                          open(s === "Review changes" ? "Notifications" : s);
                        }}
                      >
                        <Icon />
                        {s}
                        <ChevronRight />
                      </button>
                    ))}
                  </motion.section>
                </div>
              )}
            </div>
          )}
          {["Learners", "Instructors", "Fleet"].includes(page) && (
            <section className="box">
              {(page === "Learners"
                ? learners
                : page === "Fleet"
                  ? vehicles
                  : teachers
              ).map(profile)}
            </section>
          )}
          {page === "Courses" && (
            <section className="box">
              {courses.map(([c, d, p]) => (
                <div className="line" key={c}>
                  <BookOpen />
                  <div className="grow">
                    {c}
                    <small>{d}</small>
                  </div>
                  {p}
                </div>
              ))}
            </section>
          )}
          <footer>
            Demo workspace · 9:15 AM IST · Changes saved on this device
          </footer>
        </motion.article>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => M("")}
        onClick={(e) => {
          if (e.target === dialog.current) open();
        }}
      >
        <div className="dialog" key={modal}>
          <div className="title">
            <h2>{modal}</h2>
            <button aria-label="Close" onClick={() => open()}>
              <X />
            </button>
          </div>
          {modal === "Search" && (
            <>
              <input
                autoFocus
                placeholder="Find a learner, instructor or vehicle"
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
              {profiles
                .filter((r) => r.toLowerCase().includes(query.toLowerCase()))
                .map(profile)}
              {!profiles.some((r) =>
                r.toLowerCase().includes(query.toLowerCase()),
              ) && <p>No matches</p>}
            </>
          )}
          {modal === "Switch portal" && (
            <>
              <p>Preview either side of a lesson in this demo.</p>
              <button className="line" onClick={() => switchRole("Office")}>
                <School />
                School office
              </button>
              <label>
                Learner account
                <select value={student} onChange={(e) => S(e.target.value)}>
                  {learners.map((s) => (
                    <option key={s} value={s}>
                      {s}
                      {pending.some((l) => l.student === s)
                        ? " · Action needed"
                        : ""}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="btn primary"
                onClick={() => switchRole("Learner")}
              >
                Open learner portal
              </button>
            </>
          )}
          {modal === "Demo settings" && (
            <>
              <p>
                Today is simulated at 9:15 AM. Report a breakdown for Car 7 to
                try both automatic replacement and learner approval. Reset
                clears all local demo changes.
              </p>
              <button
                className="btn"
                onClick={() => {
                  set(initial());
                  D(dateKey());
                  switchRole("Office");
                  T("Demo reset");
                }}
              >
                <RotateCcw />
                Reset demo
              </button>
            </>
          )}
          {modal === "Notifications" && (
            <>
              {pending.map((l) => (
                <button className="line" key={l.id} onClick={() => lesson(l)}>
                  {l.student} · Review pending change <ChevronRight />
                </button>
              ))}
              {alerts.map((a, i) => (
                <div className="line" key={i}>
                  {a}
                </div>
              ))}
            </>
          )}
          {[
            "Vehicle details",
            "Learner profile",
            "Instructor details",
          ].includes(modal) && (
            <>
              <h3>{resource}</h3>
              {!learners.includes(resource) &&
                (off.includes(resource) ? (
                  <button
                    className="btn"
                    onClick={() => {
                      set({ ...db, off: off.filter((v) => v !== resource) });
                      open();
                      T(resource + " restored");
                    }}
                  >
                    Return to service
                  </button>
                ) : (
                  <button
                    className="btn"
                    onClick={() =>
                      open(
                        teachers.includes(resource)
                          ? "Mark instructor absent"
                          : "Report breakdown",
                      )
                    }
                  >
                    <Wrench />
                    {teachers.includes(resource)
                      ? "Mark instructor absent"
                      : "Report breakdown"}
                  </button>
                ))}
              <p>Lesson history and bookings</p>
              {lessons
                .filter((l) => [l.teacher, l.student, l.car].includes(resource))
                .map((l) => (
                  <button className="line" key={l.id} onClick={() => lesson(l)}>
                    {l.day} · {time(l.start)} · {l.student}
                  </button>
                ))}
            </>
          )}
          {["Report breakdown", "Mark instructor absent"].includes(modal) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const r = String(new FormData(e.currentTarget).get("r")),
                  blocked = [...off, r];
                const { result, events } = disrupt(lessons, blocked, r);
                set({
                  off: blocked,
                  lessons: result,
                  alerts: [r + " unavailable", ...events, ...alerts],
                  read: false,
                });
                open("Notifications");
              }}
            >
              <p>
                Eligible replacements keep the original time. Learners must
                approve time changes.
              </p>
              <label>
                {modal === "Report breakdown" ? "Vehicle" : "Instructor"}
                <select required name="r" defaultValue={resource || "Car 7"}>
                  {(modal === "Report breakdown" ? vehicles : teachers)
                    .filter((r) => !off.includes(r))
                    .map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                </select>
              </label>
              <button className="btn primary">Confirm and reassign</button>
            </form>
          )}
          {modal === "New lesson" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const val = (k: string) => String(f.get(k));
                const [h, m] = val("time").split(":").map(Number);
                save({
                  id: Date.now(),
                  student: val("student"),
                  teacher: val("teacher"),
                  car: val("car"),
                  day: val("day"),
                  start: h * 60 + m,
                });
              }}
            >
              <label>
                Date
                <input
                  required
                  name="day"
                  type="date"
                  min={dateKey()}
                  defaultValue={day < dateKey() ? dateKey() : day}
                />
              </label>
              <label>
                Start time · 6 AM to 8 PM
                <input required name="time" type="time" defaultValue="10:00" />
              </label>
              {[learners, teachers, vehicles].map((list, i) => (
                <label key={i}>
                  {["Learner", "Instructor", "Vehicle"][i]}
                  <select required name={["student", "teacher", "car"][i]}>
                    {list
                      .filter((r) => !off.includes(r))
                      .map((r) => (
                        <option key={r} value={r}>
                          {r}
                          {i === 2
                            ? " · " + kind(r) + " · " + duration(r) + " min"
                            : ""}
                        </option>
                      ))}
                  </select>
                </label>
              ))}
              <button className="btn primary">Book lesson</button>
            </form>
          )}
          {modal === "Lesson details" && selected && (
            <>
              <h3>{selected.student}</h3>
              <p>
                {selected.day} · {time(selected.start)} –{" "}
                {time(selected.start + duration(selected.car))}
              </p>
              <p>
                {selected.teacher} · {selected.car} · {kind(selected.car)}
              </p>
              <b>{status(selected)}</b>
              {selected.pending && (
                <>
                  <p>This lesson was disrupted. Your credit is protected.</p>
                  {office ? (
                    <button
                      className="btn"
                      onClick={() => {
                        S(selected.student);
                        switchRole("Learner");
                        lesson(selected);
                      }}
                    >
                      Preview learner approval
                    </button>
                  ) : (
                    <>
                      <p>Choose a new time to confirm your lesson.</p>
                      {choices.map((l) => (
                        <button
                          className="line"
                          key={l.start}
                          onClick={() => save(l)}
                        >
                          Accept {time(l.start)} · {l.car}
                          <ArrowRight />
                        </button>
                      ))}
                      {!choices.length && (
                        <p>No slots available. Contact the school for help.</p>
                      )}
                    </>
                  )}
                </>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </dialog>
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);

