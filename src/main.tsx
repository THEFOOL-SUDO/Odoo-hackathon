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
  Plus,
  Clock,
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
    <svg width="40" height="36" viewBox="0 0 40 36" aria-hidden="true">
      <path fill="#bdff32" d="M12 3H40L35 11H8ZM7 14H31L26 22H14L9 33H0Z" />
    </svg>
    FirstGear
  </span>
);

export function intake(course = courses[0].name) {
  return (
    <>
      <label className="fg-label space-y-1.5">
        <span>Full name</span>
        <input className="fg-input" required name="name" placeholder="Aarav Deshmukh" />
      </label>
      <label className="fg-label space-y-1.5">
        <span>Email</span>
        <input
          className="fg-input"
          required
          type="email"
          name="email"
          placeholder="you@example.com"
        />
      </label>
      <label className="fg-label space-y-1.5">
        <span>Phone</span>
        <input
          className="fg-input"
          name="phone"
          required
          type="tel"
          pattern="[+]?[0-9]{10,15}"
          placeholder="+919876543210"
        />
      </label>
      <label className="fg-label space-y-1.5">
        <span>Course</span>
        <select className="fg-input" name="course" defaultValue={course}>
          {courses.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
      </label>
      <label className="fg-label space-y-1.5">
        <span>Pickup area</span>
        <input className="fg-input" name="pickup" required placeholder="Kothrud, Pune" />
      </label>
      <label className="fg-label space-y-1.5">
        <span>Preferred time</span>
        <input
          className="fg-input"
          name="requested"
          placeholder="Weekdays before 9 AM"
          required
        />
      </label>
      <label className="fg-label space-y-1.5 sm:col-span-2">
        <span>Instructor preference</span>
        <select className="fg-input" name="preference">
          <option>Any</option>
          <option>Woman</option>
        </select>
      </label>
      <label className="flex items-center gap-2.5 text-sm font-semibold text-[#272c36] sm:col-span-2 cursor-pointer pt-1">
        <input
          name="licence"
          type="checkbox"
          className="w-4 h-4 rounded accent-[#14171f]"
        />
        <span>I have a learner’s licence</span>
      </label>
      <label className="flex items-center gap-2.5 text-sm font-semibold text-[#272c36] sm:col-span-2 cursor-pointer">
        <input
          type="checkbox"
          name="opt"
          className="w-4 h-4 rounded accent-[#14171f]"
        />
        <span>Send me WhatsApp updates</span>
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
      <Suspense
        fallback={
          <div className="min-h-dvh bg-[#14171f] text-white flex items-center justify-center gap-3 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-[#bdff32] animate-pulse" />
            Loading school…
          </div>
        }
      >
        <Portal db={db} refresh={refresh} logout={logout} />
      </Suspense>
    );

  return (
    <>
      <motion.div className="lp-scroll" style={{ scaleX: scrollYProgress }} />
      <div className="lp-top" id="home">
        <div className="lp-container">
          <header className="lp-header">
            {brand}
            <nav className="lp-nav">
              <a href="#home" className="on">
                Home
              </a>
              <a href="#courses">Courses</a>
              <a href="#journey">How it works</a>
              <a href="#faq">FAQs</a>
            </nav>
            <button
              type="button"
              className="lp-btn-outline"
              onClick={() => open("Sign in")}
            >
              Sign in <ArrowUpRight className="w-4 h-4" />
            </button>
          </header>

          <section className="lp-hero">
            <img
              className="lp-hero-img"
              src="/route.svg"
              alt="A lime learner car approaching a finish line on a winding road"
            />
            <motion.div
              className="lp-hero-copy"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              <span className="lp-eyebrow">
                <MapPin className="w-4 h-4 text-[#bdff32]" />
                Pune, Maharashtra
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
              <div className="flex flex-wrap items-center gap-3">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="lp-btn-primary"
                  onClick={() => trial()}
                >
                  Request a trial <ArrowUpRight className="w-4 h-4" />
                </motion.button>
                <a
                  href="#courses"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full text-white hover:text-[#bdff32] text-sm font-bold"
                >
                  Explore courses <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </motion.div>
          </section>
        </div>
      </div>

      <main className="lp-main" id="courses">
        <div className="lp-container">
          <section className="lp-section">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-bold">Choose your course</h2>
                <p className="text-sm text-[#5a616d] mt-2">
                  Flexible morning & evening slots from 6 AM to 8 PM IST.
                </p>
              </div>
              <nav className="lp-tabs" aria-label="Course filter">
                {["All courses", "Car", "Two-Wheeler"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={tab === t ? "on" : ""}
                    onClick={() => F(t)}
                  >
                    {t}
                  </button>
                ))}
              </nav>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
              {courses.map((c, i) => {
                const Icon = [Bike, CarFront, IdCard, KeyRound][i];
                const visible =
                  tab === "All courses" || (tab === "Car" ? i !== 0 : i === 0);
                return visible ? (
                  <motion.button
                    key={c.name}
                    type="button"
                    className="course"
                    whileHover={{ y: -5 }}
                    onClick={() => trial(c.name)}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <Icon className="w-9 h-9" />
                      <span className="course-arrow">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </div>
                    <h3 className="text-xl font-bold mt-6">{c.name}</h3>
                    <p className="text-sm text-[#535961] leading-relaxed mt-2 flex-1">
                      {c.detail}
                    </p>
                    <div className="course-meta mt-4 tabular">
                      <Clock className="w-3.5 h-3.5" />
                      {c.count} {c.count === 1 ? "lesson" : "lessons"} · {c.min}{" "}
                      min
                    </div>
                    <b className="text-2xl font-extrabold tracking-tight mt-4 tabular block">
                      {money(c.fee)}
                      {i === 3 ? (
                        <span className="text-sm font-semibold opacity-70">
                          {" "}
                          / lesson
                        </span>
                      ) : (
                        ""
                      )}
                    </b>
                  </motion.button>
                ) : null;
              })}
            </div>
          </section>

          <motion.section
            className="lp-section"
            id="journey"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="font-bold">How it works</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
              {[
                [
                  "Request a trial",
                  "Share your preferred course, pickup area and timing.",
                ],
                [
                  "Confirm your slot",
                  "Our office confirms a time and instructor with you.",
                ],
                [
                  "Practise with feedback",
                  "Follow each skill and instructor rating in your portal.",
                ],
                [
                  "Prepare for your test",
                  "Practise road signs and track your RTO appointment.",
                ],
              ].map(([title, desc], i) => (
                <article key={title} className="lp-step flex flex-col">
                  <em className="text-[#bdff32] not-italic font-extrabold text-sm tabular">
                    0{i + 1}
                  </em>
                  <h3 className="text-xl font-bold mt-6">{title}</h3>
                  <p className="text-sm text-[#c7cdd9] leading-relaxed mt-2">
                    {desc}
                  </p>
                </article>
              ))}
            </div>
          </motion.section>

          <section className="lp-section max-w-3xl" id="faq">
            <h2 className="font-bold mb-5">FAQs</h2>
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
              <details key={q} className="lp-faq-item">
                <summary>
                  <span>{q}</span>
                  <span className="lp-faq-icon">
                    <Plus className="w-4 h-4" />
                  </span>
                </summary>
                <p className="text-sm text-[#4f5663] leading-relaxed pb-5 px-1">
                  {a}
                </p>
              </details>
            ))}
          </section>
        </div>
      </main>

      <footer className="lp-footer">
        <div className="lp-container flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            {brand}
            <p className="text-xs text-white/55">
              Personal driving lessons across Pune · 6 AM – 8 PM IST
            </p>
          </div>
          <button
            type="button"
            className="lp-btn-primary"
            onClick={() => trial()}
          >
            Request a trial <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {modal && (
        <dialog
          className={`fg-dialog ${modal === "Request a trial" ? "fg-dialog-wide" : ""}`}
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => open()}
        >
          <div className="flex items-center justify-between gap-4 px-6 py-4 bg-white border-b border-black/[0.07]">
            <h3 className="text-lg font-bold text-[#14171f]">{modal}</h3>
            <button
              type="button"
              aria-label="Close"
              onClick={() => open()}
              className="w-9 h-9 rounded-full bg-[#efefea] hover:bg-[#14171f] hover:text-white text-[#14171f] inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="fg-dialog-body space-y-4">
            {modal === "Request received" ? (
              <p className="text-sm text-[#4a515d] leading-relaxed">
                The school will contact you shortly to confirm your trial slot.
              </p>
            ) : (
              <form
                key={modal}
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(e.currentTarget);
                }}
              >
                {modal === "Request a trial" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {intake(course)}
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {modal !== "Set password" && (
                      <label className="fg-label space-y-1.5">
                        <span>Email</span>
                        <input
                          className="fg-input"
                          required
                          type="email"
                          name="email"
                          placeholder="you@example.com"
                        />
                      </label>
                    )}
                    {modal !== "Reset password" && (
                      <label className="fg-label space-y-1.5">
                        <span>Password</span>
                        <input
                          className="fg-input"
                          type="password"
                          name="password"
                          required
                          minLength={8}
                          placeholder="Minimum 8 characters"
                        />
                      </label>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="lp-btn-primary py-3 px-6"
                  >
                    {busy ? "Please wait…" : modal}
                  </button>
                  {modal === "Sign in" && (
                    <button
                      type="button"
                      className="px-4 py-2.5 rounded-full bg-[#e6e7e1] hover:bg-[#d7d9d1] text-[#14171f] text-xs font-bold"
                      onClick={() => open("Reset password")}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
              </form>
            )}

            {msg && (
              <p
                role="status"
                className="text-xs font-semibold text-[#14171f] bg-[#bdff32]/35 border border-[#14171f]/15 rounded-xl px-3.5 py-2.5"
              >
                {msg}
              </p>
            )}
            {auth && (
              <button
                type="button"
                className="px-4 py-2 rounded-full bg-[#14171f] text-white text-xs font-bold"
                onClick={logout}
              >
                Sign out
              </button>
            )}
          </div>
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
