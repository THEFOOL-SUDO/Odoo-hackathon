import { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import { motion, MotionConfig, useScroll } from "framer-motion";
import {
  ArrowUpRight,
  ArrowRight,
  CarFront,
  Bike,
  KeyRound,
  MapPin,
  IdCard,
  X,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import { courses, money } from "./catalog.mjs";
const Portal = lazy(() => import("./Portal"));
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
const client = url && key ? createClient(url, key) : null;
export async function api(action: string, data: any = {}) {
  if (!client)
    throw Error(
      "School connection pending. Configure Supabase to enable this service.",
    );
  const session = (await client.auth.getSession()).data.session;
  const res = await fetch("/api/school", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (session?.access_token || ""),
    },
    body: JSON.stringify({ ...data, action, request: crypto.randomUUID() }),
  });
  const r = await res.json();
  if (!res.ok) throw Error(r.error || "Request failed");
  return r;
}
export const brand = (
  <span className="brand">
    <svg width="40" height="36" viewBox="0 0 40 36">
      <path fill="#bdff32" d="M12 3H40L35 11H8ZM7 14H31L26 22H14L9 33H0Z" />
    </svg>
    FirstGear
  </span>
);
export function intake(course = courses[0].name) {
  return (
    <>
      <label>
        Full name
        <input required name="name" />
      </label>
      <label>
        Email
        <input required type="email" name="email" />
      </label>
      <label>
        Phone
        <input name="phone" required type="tel" pattern="[+]?[0-9]{10,15}" />
      </label>
      <label>
        Course
        <select name="course" defaultValue={course}>
          {courses.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
      </label>
      <label>
        Pickup area
        <input name="pickup" required />
      </label>
      <label>
        Preferred time
        <input name="requested" placeholder="Weekdays before 9 AM" required />
      </label>
      <label>
        Instructor preference
        <select name="preference">
          <option>Any</option>
          <option>Woman</option>
        </select>
      </label>
      <label>
        <input name="licence" type="checkbox" /> I have a learner’s licence
      </label>
      <label>
        <input type="checkbox" name="opt" /> Send me WhatsApp updates
      </label>
    </>
  );
}
export function form(f: HTMLFormElement) {
  const d: any = Object.fromEntries(new FormData(f));
  for (const el of f.querySelectorAll<HTMLInputElement>("input[type=checkbox]"))
    d[el.name] = el.checked;
  return d;
}
function App() {
  const [modal, M] = useState(location.pathname === "/portal" ? "Sign in" : ""),
    [course, C] = useState(courses[1].name),
    [msg, T] = useState(""),
    [busy, B] = useState(false),
    [db, D] = useState<any>(),
    [auth, A] = useState(false),
    [tab, F] = useState("All courses");
  const { scrollYProgress } = useScroll();
  function open(m = "") {
    T("");
    M(m);
  }
  useEffect(() => {
    localStorage.removeItem("firstgear-v1");
    const invite = /type=(invite|recovery)/.test(location.hash);
    const sub = client?.auth.onAuthStateChange((event, s) => {
      A(!!s);
      if (!s) D(null);
      if (
        s &&
        ((invite && event === "INITIAL_SESSION") ||
          event === "PASSWORD_RECOVERY")
      )
        open("Set password");
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  async function refresh() {
    D(await api("view"));
  }
  useEffect(() => {
    if (!auth || modal === "Set password") return;
    let live = true;
    const load = async () => {
      try {
        const state = await api("view");
        if (live) D(state);
      } catch (e: any) {
        if (live) {
          D(null);
          open("Sign in");
          T(e.message);
        }
      }
    };
    api("activate")
      .then(() => {
        if (live) {
          open();
          load();
        }
      })
      .catch((e) => {
        if (live) {
          open("Sign in");
          T(e.message);
        }
      });
    const timer = setInterval(load, 20000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [auth, modal === "Set password"]);
  async function logout() {
    await client?.auth.signOut({ scope: "local" });
    A(false);
    D(null);
    open();
    history.replaceState(null, "", "/");
  }
  async function submit(f: HTMLFormElement) {
    B(true);
    T("");
    try {
      const x = form(f);
      if (!client)
        throw Error(
          "School connection pending. Online services are not configured yet.",
        );
      if (modal === "Request a trial") {
        await api("trial", x);
        open("Request received");
        return;
      }
      const r =
        modal === "Set password"
          ? await client.auth.updateUser({ password: x.password })
          : modal === "Reset password"
            ? await client.auth.resetPasswordForEmail(x.email, {
                redirectTo: location.origin,
              })
            : await client.auth.signInWithPassword(x);
      if (r.error) throw r.error;
      if (modal === "Reset password") T("Check your inbox for a reset link.");
      else open();
    } catch (e: any) {
      T(e.message);
    } finally {
      B(false);
    }
  }
  function trial(c = courses[1].name) {
    C(c);
    open("Request a trial");
  }
  if (db && auth && modal !== "Set password")
    return (
      <Suspense fallback="Loading school…">
        <Portal db={db} refresh={refresh} logout={logout} />
      </Suspense>
    );
  return (
    <>
      <motion.div className="scroll" style={{ scaleX: scrollYProgress }} />
      <div className="top" id="home">
        <header>
          {brand}
          <nav>
            <a href="#home" className="on">
              Home
            </a>
            <a href="#courses">Courses</a>
            <a href="#journey">How it works</a>
            <a href="#faq">FAQs</a>
          </nav>
          <button className="outline" onClick={() => open("Sign in")}>
            Sign in <ArrowUpRight />
          </button>
        </header>
        <section className="hero">
          <img
            src="/route.svg"
            alt="A lime learner car approaching a finish line on a winding road"
          />
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <span className="eyebrow">
              <MapPin /> Pune, Maharashtra
            </span>
            <h1>
              Learn to drive.
              <br />
              <em>Own the road.</em>
            </h1>
            <p>
              From your first turn to your licence test, build confidence with
              personal driving lessons in Pune.
            </p>
            <div className="actions">
              <motion.button
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => trial()}
              >
                Request a trial <ArrowUpRight />
              </motion.button>
              <a href="#courses">
                Explore courses <ArrowRight />
              </a>
            </div>
          </motion.div>
        </section>
      </div>
      <main id="courses">
        <section className="wrap">
          <div className="between">
            <h2>Choose your course</h2>
            <nav>
              {["All courses", "Car", "Two-Wheeler"].map((t) => (
                <button
                  key={t}
                  className={tab === t ? "on" : ""}
                  onClick={() => F(t)}
                >
                  {t}
                </button>
              ))}
            </nav>
          </div>
          <div className="cards">
            {courses.map((c, i) => {
              const Icon = [Bike, CarFront, IdCard, KeyRound][i];
              return tab === "All courses" ||
                (tab === "Car" ? i !== 0 : i === 0) ? (
                <motion.button
                  key={i}
                  className="course"
                  whileHover={{ y: -6 }}
                  onClick={() => trial(c.name)}
                >
                  <div className="between">
                    <Icon />
                    <ArrowUpRight />
                  </div>
                  <h3>{c.name}</h3>
                  <p>{c.detail}</p>
                  <b>
                    {money(c.fee)}
                    {i === 3 ? " / lesson" : ""}
                  </b>
                </motion.button>
              ) : null;
            })}
          </div>
        </section>
        <motion.section
          className="wrap"
          id="journey"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2>How it works</h2>
          <div className="cards">
            {[
              "Request a trial",
              "Confirm your slot",
              "Practise with feedback",
              "Prepare for your test",
            ].map((s, i) => (
              <article key={i}>
                <em>0{i + 1}</em>
                <h3>{s}</h3>
                <p>
                  {
                    [
                      "Share your preferred course, pickup area and timing.",
                      "Our office confirms a time and instructor with you.",
                      "Follow each skill in your portal.",
                      "Practise road signs and track your RTO appointment.",
                    ][i]
                  }
                </p>
              </article>
            ))}
          </div>
        </motion.section>
        <section className="wrap" id="faq">
          <h2>FAQs</h2>
          {[
            [
              "When can I take lessons?",
              "Lessons run between 6 AM and 8 PM, depending on availability.",
            ],
            [
              "How do I get portal access?",
              "After enrolment, the school will email your invitation.",
            ],
            [
              "Can I move a lesson?",
              "Move lessons more than three hours ahead. Late cancellations count against your package. School disruptions preserve your credit.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer>
        {brand}
        <button onClick={() => trial()}>
          Request a trial <ArrowUpRight />
        </button>
      </footer>
      {modal && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => open()}
        >
          <div className="between">
            <h3>{modal}</h3>
            <button aria-label="Close" onClick={() => open()}>
              <X />
            </button>
          </div>
          {modal === "Request received" ? (
            <p>The school will contact you to confirm a slot.</p>
          ) : (
            <form
              key={modal}
              onSubmit={(e) => {
                e.preventDefault();
                submit(e.currentTarget);
              }}
            >
              {modal === "Request a trial" ? (
                intake(course)
              ) : (
                <>
                  {modal !== "Set password" && (
                    <label>
                      Email
                      <input required type="email" name="email" />
                    </label>
                  )}
                  {modal !== "Reset password" && (
                    <label>
                      Password
                      <input
                        type="password"
                        name="password"
                        required
                        minLength={8}
                      />
                    </label>
                  )}
                </>
              )}
              <button disabled={busy}>{busy ? "Please wait…" : modal}</button>
              {modal === "Sign in" && (
                <button
                  type="button"
                  className="soft"
                  onClick={() => open("Reset password")}
                >
                  Forgot password?
                </button>
              )}
            </form>
          )}
          <p role="status">{msg}</p>
          {auth && <button onClick={logout}>Sign out</button>}
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
