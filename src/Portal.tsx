import { useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CarFront,
  Clock,
  MapPin,
  RotateCcw,
  User,
} from "lucide-react";
import {
  courses,
  day,
  due,
  ist,
  money,
  questions,
  remaining,
} from "./catalog.mjs";
import { api, brand, form, intake } from "./main";
import { ScheduleView } from "./components/ScheduleView";
import { Shell } from "./components/Shell";
import {
  BillingTab,
  InboxTab,
  ReportsTab,
} from "./components/tabs/FinanceAndAdminTabs";
import {
  DocumentsTab,
  GuardiansTab,
  LicenceTab,
  ProgressTab,
} from "./components/tabs/LearningTabs";
import {
  EnquiriesTab,
  FleetTab,
  PeopleTab,
} from "./components/tabs/OperationsTabs";
import { OverviewTab } from "./components/tabs/OverviewTab";
import {
  ActionModal,
  CheckboxField,
  DangerButton,
  DarkButton,
  Field,
  PrimaryButton,
  SelectField,
  SlideOverDrawer,
  SoftButton,
  StatusBadge,
  type Row,
} from "./components/ui";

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

type ModalState = {
  title: string;
  subtitle?: string;
  wide?: boolean;
  action: string;
  data?: Row;
  submitLabel: string;
  fields: ReactNode;
} | null;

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
    [ocr, O] = useState(""),
    [selectedLessonId, setSelectedLessonId] = useState<string | null>(null),
    [modal, setModal] = useState<ModalState>(null),
    [modalMsg, setModalMsg] = useState<{ text: string; error?: boolean } | null>(
      null,
    ),
    [modalSlots, setModalSlots] = useState<string[]>([]);

  const modalFormRef = useRef<HTMLFormElement>(null);

  const openModal = (next: ModalState) => {
    setModalMsg(null);
    setModalSlots([]);
    setModal(next);
  };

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

  const selectedLesson: Row | null = selectedLessonId
    ? lessons.find((l: Row) => l.id === selectedLessonId) || null
    : null;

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
                if (!file?.size || file.size > 2097152)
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
        setModalSlots(r.slots || []);
        const text = r.slots.length
          ? `${r.slots.length} available time${r.slots.length === 1 ? "" : "s"} — tap a slot below to fill start time.`
          : "No matching slots for that date/selection. Try Automatic instructor or vehicle, or another day.";
        setModalMsg({ text, error: !r.slots.length });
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
        setModalMsg({ text: "Complete the payment in checkout." });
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
      M(
        r?.notice ||
          (a === "confirm" ? "Awaiting payment confirmation" : "Saved"),
      );
      f?.reset();
      openModal(null);
      if (a === "cancel" || a === "complete" || a === "result")
        setSelectedLessonId(null);
    } catch (e: any) {
      M(e.message);
      setModalMsg({ text: e.message, error: true });
    } finally {
      B(false);
    }
  }

  const pupilOptions = pupils.map((p: Row) => ({
    ...p,
    label: p.course ? `${p.name} (${p.course})` : p.name,
  }));
  const teacherOptions = teachers.map((t: Row) => ({
    ...t,
    label: `${t.name}${t.kind ? ` · ${t.kind}` : ""}${t.offline ? " (Offline)" : ""}`,
  }));
  const fleetOptions = fleet.map((v: Row) => ({
    ...v,
    label: `${v.name} (${v.kind}${v.offline ? " · Maintenance" : ""})`,
  }));

  const who = staff ? (
    <SelectField name="student" title="Learner" items={pupilOptions} />
  ) : (
    <input type="hidden" name="student" value={me.id} />
  );

  const shiftFields = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      <Field name="from" title="Shift starts" type="time" defaultValue="06:00" />
      <Field name="until" title="Shift ends" type="time" defaultValue="14:00" />
      <Field name="expiry" title="Qualification expires" type="date" />
      <SelectField
        name="kind"
        title="Qualified for"
        items={["Car", "Scooter", "Both"]}
      />
      <div className="sm:col-span-2">
        <CheckboxField name="woman" title="Woman instructor" />
      </div>
    </div>
  );

  const slotFields = (
    l?: Row,
    test = false,
    prefill?: { day?: string; time?: string; car?: string },
  ) => (
    <div className="space-y-3.5">
      {!l && who}
      {test ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field name="reference" title="Official reference" />
          <Field name="location" title="RTO location" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {!l && (
            <div className="sm:col-span-2">
              <SelectField
                name="type"
                title="Session"
                items={["Practical", "Theory", "Simulator", "Extra"]}
              />
            </div>
          )}
          <SelectField
            name="teacher"
            title="Instructor"
            items={teacherOptions}
            optional
            defaultValue={l?.teacher}
          />
          <SelectField
            name="car"
            title="Vehicle"
            items={fleetOptions}
            optional
            defaultValue={prefill?.car ?? l?.car}
          />
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Field
          name="day"
          title="Date"
          type="date"
          defaultValue={prefill?.day || l?.start?.slice(0, 10) || day()}
        />
        <Field
          name="time"
          title="Start · IST"
          type="time"
          defaultValue={prefill?.time || l?.start?.slice(11, 16) || "13:00"}
        />
      </div>
      {!test && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="fg-lesson-minutes"
              className="fg-label"
            >
              Duration (minutes)
            </label>
            <div className="flex flex-wrap items-center gap-1">
              {[30, 45, 60, 90, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    const el =
                      modalFormRef.current?.querySelector<HTMLInputElement>(
                        'input[name="minutes"]',
                      );
                    if (el) el.value = String(m);
                  }}
                  className="px-2.5 py-1 rounded-full bg-[#e6e7e1] hover:bg-[#14171f] hover:text-[#bdff32] text-[#14171f] text-[11px] font-bold tabular transition-colors"
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>
          <input
            id="fg-lesson-minutes"
            className="fg-input tabular"
            name="minutes"
            type="number"
            min={15}
            max={240}
            step={1}
            required
            defaultValue={
              l?.minutes ||
              courses.find((c) => c.name === me.course)?.min ||
              45
            }
            placeholder="e.g. 45, 60, 75"
          />
          <p className="text-[11px] text-[#5a616d] font-medium">
            Choose a preset or enter any duration from 15 to 240 minutes.
          </p>
        </div>
      )}
      {!test && (
        <SoftButton
          disabled={busy}
          onClick={async () => {
            const f = modalFormRef.current;
            if (f) await act("slots", { ...form(f), id: l?.id });
          }}
        >
          {busy ? "Checking…" : "Check availability"}
        </SoftButton>
      )}
    </div>
  );

  // Open modal helpers
  const openNewLesson = (prefill?: {
    day?: string;
    time?: string;
    car?: string;
  }) =>
    openModal({
      title: "New lesson",
      subtitle: prefill?.car
        ? `Pre-filled for ${name(prefill.car)} · ${prefill.day || day()} ${prefill.time || ""}`
        : "Schedule a practical, theory, simulator, or extra session",
      action: "book",
      submitLabel: "Book lesson",
      fields: slotFields(undefined, false, prefill),
    });

  const openMoveLesson = (l: Row) =>
    openModal({
      title: l.state === "Pending" ? "Accept new time" : "Move lesson",
      subtitle: `${name(l.student)} · ${l.start.replace("T", " ")} IST`,
      action: "move",
      data: { id: l.id },
      submitLabel: l.state === "Pending" ? "Confirm new time" : "Move lesson",
      fields: slotFields(l),
    });

  const openCancelLesson = (l: Row) =>
    openModal({
      title: "Cancel lesson",
      subtitle: `${name(l.student)} · ${l.start.replace("T", " ")} IST`,
      action: "cancel",
      data: { id: l.id },
      submitLabel: "Confirm cancellation",
      fields: (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
            Cancelling less than 3 hours before the lesson consumes a credit.
            School disruptions preserve credit.
          </div>
          {staff && <CheckboxField name="school" title="Cancelled by school" />}
        </div>
      ),
    });

  const openFinishLesson = (l: Row) =>
    openModal({
      title: "Finish lesson",
      subtitle: `${name(l.student)} · ${l.type}`,
      action: "complete",
      data: { id: l.id },
      submitLabel: "Save feedback & finish",
      fields: (
        <div className="space-y-3.5">
          <CheckboxField name="absent" title="Mark learner absent" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field name="driver" title="Actual driver" />
            <Field name="skill" title="Skill or topic" />
          </div>
          <Field name="score" title="Rating out of 5" type="number" />
          <Field name="feedback" title="Learner feedback" />
          <Field
            name="internal"
            title="Private teaching notes"
            required={false}
          />
          <CheckboxField
            name="published"
            title="Share with approved guardians"
          />
        </div>
      ),
    });

  const openVehicleModal = (v?: Row) =>
    openModal({
      title: v ? `Update papers · ${v.name}` : "Add vehicle",
      subtitle: v ? "Keep insurance and service dates current" : undefined,
      action: "fleet",
      data: { id: v?.id },
      submitLabel: v ? "Update papers" : "Add vehicle",
      fields: (
        <div className="space-y-3.5">
          <Field name="name" title="Registration" defaultValue={v?.name} />
          {v ? (
            <input type="hidden" name="kind" value={v.kind} />
          ) : (
            <SelectField name="kind" title="Class" items={["Car", "Scooter"]} />
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field
              name="insurance"
              title="Insurance expiry"
              type="date"
              defaultValue={v?.insurance}
            />
            <Field
              name="service"
              title="Next service"
              type="date"
              defaultValue={v?.service}
            />
          </div>
          <Field
            name="papers"
            title="Document references"
            defaultValue={v?.papers}
          />
        </div>
      ),
    });

  const openMaintenanceDrawer = (v: Row) =>
    openModal({
      title: v.name,
      subtitle: v.offline ? "Currently under maintenance" : "Vehicle status",
      action: "offline",
      data: { id: v.id },
      submitLabel: v.offline ? "Restore vehicle" : "Report breakdown",
      fields: (
        <div className="space-y-3 text-sm text-[#4a515d]">
          <p>
            {v.offline
              ? "Restoring this vehicle makes it available for booking on the timeline immediately."
              : "Marking this vehicle offline will automatically attempt to reassign upcoming lessons."}
          </p>
          {staff && (
            <SoftButton onClick={() => openVehicleModal(v)}>
              Update insurance / service papers
            </SoftButton>
          )}
        </div>
      ),
    });

  // Reporting calculations
  const recent = (r: Row) =>
    day(r.created) >= day(Date.now() - (range - 1) * 86400000);
  const total = (list: Row[]) => list.reduce((sum, r) => sum + r.amount, 0);
  const period = payments.filter(recent),
    earned = total(period),
    fleetCost = total(costs.filter(recent));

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

  const reportRows: (string | number)[][] = [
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

  return (
    <>
      <Shell
        brand={brand}
        demo={!!db.demo}
        userName={me.name}
        userRole={me.role}
        tabs={tabs}
        page={page}
        onPage={(t) => {
          P(t);
          Q("");
          M("");
        }}
        search={q}
        onSearch={Q}
        msg={msg}
        onClearMsg={() => M("")}
        onLogout={logout}
      >
        {page === "Overview" && (
          <OverviewTab
            db={db}
            me={me}
            today={today}
            fleet={fleet}
            lessons={lessons}
            progress={progress}
            links={links}
            alerts={alerts}
            earned={earned}
            name={name}
            query={q}
            onSelectLesson={(l) => setSelectedLessonId(l.id)}
            onNewLesson={openNewLesson}
            onGoTo={(t) => {
              P(t);
              Q("");
            }}
            onSelectMaintenance={openMaintenanceDrawer}
          />
        )}

        {page === "Enquiries" && (
          <EnquiriesTab
            leads={leads}
            query={q}
            busy={busy}
            onNewEnquiry={() =>
              openModal({
                title: "New enquiry",
                wide: true,
                action: "lead",
                submitLabel: "Save enquiry",
                fields: (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {intake()}
                    <SelectField
                      name="source"
                      title="Source"
                      items={["Phone", "WhatsApp", "Walk-in"]}
                    />
                  </div>
                ),
              })
            }
            onBookTrial={(l) =>
              openModal({
                title: `Book trial · ${l.name}`,
                action: "trialSlot",
                data: { id: l.id },
                submitLabel: "Book trial",
                fields: (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <Field
                      name="day"
                      title="Date"
                      type="date"
                      defaultValue={day()}
                    />
                    <Field
                      name="time"
                      title="Time"
                      type="time"
                      defaultValue="10:00"
                    />
                    <SelectField
                      name="teacher"
                      title="Instructor"
                      items={teacherOptions}
                      optional
                    />
                    <SelectField
                      name="car"
                      title="Vehicle"
                      items={fleetOptions}
                      optional
                    />
                  </div>
                ),
              })
            }
            onUpdateTrial={(l) =>
              openModal({
                title: `Update trial · ${l.name}`,
                action: "follow",
                data: { id: l.id },
                submitLabel: "Save update",
                fields: (
                  <div className="space-y-3.5">
                    <SelectField
                      name="stage"
                      title="Stage"
                      items={[
                        "Contacted",
                        "Trial requested",
                        "Trial completed",
                        "Closed",
                      ]}
                    />
                    <Field name="note" title="Outcome or notes" />
                    <Field name="follow" title="Follow up" type="date" />
                  </div>
                ),
              })
            }
            onApproveInvite={(l) =>
              act("invite", { role: "Learner", lead: l.id })
            }
          />
        )}

        {page === "People" && (
          <PeopleTab
            owner={owner}
            people={people}
            query={q}
            busy={busy}
            onInviteRole={(role) =>
              openModal({
                title: `Invite ${role}`,
                action: "invite",
                data: { role },
                submitLabel: `Send ${role} invite`,
                fields: (
                  <div className="space-y-3.5">
                    <Field name="name" title="Name" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <Field name="email" title="Email" type="email" />
                      <Field name="phone" title="Phone" type="tel" />
                    </div>
                    {role === "Instructor" && shiftFields}
                    {role === "Guardian" && (
                      <>
                        {who}
                        <CheckboxField title="Identity verified" required />
                      </>
                    )}
                  </div>
                ),
              })
            }
            onResend={(p) => act("resend", { id: p.id })}
            onToggleActive={(p) => act("toggle", { id: p.id })}
            onUpdateShift={(p) =>
              openModal({
                title: `Update shift · ${p.name}`,
                action: "shift",
                data: { id: p.id },
                submitLabel: "Update shift",
                fields: shiftFields,
              })
            }
            onToggleOffline={(p) => act("offline", { id: p.id })}
            onLinkGuardian={(p) =>
              openModal({
                title: `Link guardian · ${p.name}`,
                action: "link",
                data: { id: p.id },
                submitLabel: "Verify and link",
                fields: who,
              })
            }
          />
        )}

        {page === "Schedule" && (
          <ScheduleView
            db={db}
            me={me}
            fleet={fleet}
            lessons={lessons}
            query={q}
            name={name}
            onSelectLesson={(l) => setSelectedLessonId(l.id)}
            onNewLesson={openNewLesson}
            onReportAbsence={() => act("offline", { id: me.id })}
            onSelectMaintenance={openMaintenanceDrawer}
          />
        )}

        {page === "Fleet" && (
          <FleetTab
            staff={staff}
            fleet={fleet}
            costs={costs}
            query={q}
            busy={busy}
            name={name}
            onAddVehicle={() => openVehicleModal()}
            onEditVehicle={(v) => openVehicleModal(v)}
            onRecordExpense={(v) =>
              openModal({
                title: `Record expense · ${v.name}`,
                action: "expense",
                data: { car: v.id },
                submitLabel: "Record expense",
                fields: (
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <SelectField
                        name="type"
                        title="Category"
                        items={[
                          "Fuel",
                          "Service",
                          "Fine",
                          "Insurance",
                          "Repair",
                        ]}
                      />
                      <Field
                        name="when"
                        title="Time"
                        type="datetime-local"
                        defaultValue={ist()}
                      />
                    </div>
                    <Field name="amount" title="Amount in INR" type="number" />
                    <Field name="note" title="Details" />
                  </div>
                ),
              })
            }
            onToggleOffline={(v) => act("offline", { id: v.id })}
          />
        )}

        {page === "Progress" && (
          <ProgressTab
            db={db}
            me={me}
            pupils={pupils}
            lessons={lessons}
            progress={progress}
            quizzes={quizzes}
            query={q}
            name={name}
            onStartQuiz={() =>
              openModal({
                title: "Practice test",
                subtitle: "Select the correct answer for all 5 road-sign questions",
                wide: true,
                action: "quiz",
                submitLabel: "Submit answers",
                fields: (
                  <div className="space-y-4">
                    {questions.map(([title, ...answers], i) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl bg-white border border-black/[0.06]"
                      >
                        <SelectField
                          name={"answer" + i}
                          title={`${i + 1}. ${title}`}
                          items={answers.map((label, id) => ({
                            id,
                            name: label,
                          }))}
                        />
                      </div>
                    ))}
                  </div>
                ),
              })
            }
          />
        )}

        {page === "Licence" && (
          <LicenceTab
            staff={staff}
            student={student}
            pupils={pupils}
            lessons={lessons}
            config={config}
            query={q}
            name={name}
            onVerifyLicence={() =>
              openModal({
                title: "Verify licence dates",
                action: "licence",
                submitLabel: "Save licence dates",
                fields: (
                  <div className="space-y-3.5">
                    {who}
                    <Field name="issued" title="Issued" type="date" />
                    <Field
                      name="expires"
                      title="Expiry on document (blank uses school default)"
                      type="date"
                      required={false}
                    />
                  </div>
                ),
              })
            }
            onRecordTest={() =>
              openModal({
                title: "Record confirmed test",
                action: "book",
                data: { type: "RTO" },
                submitLabel: "Save test booking",
                fields: slotFields(undefined, true),
              })
            }
            onSelectLesson={(l) => setSelectedLessonId(l.id)}
            onLeaveReview={() =>
              openModal({
                title: "Leave a review",
                action: "review",
                submitLabel: "Post review",
                fields: (
                  <Field
                    name="note"
                    title="Share your experience with FirstGear"
                  />
                ),
              })
            }
          />
        )}

        {page === "Documents" && (
          <DocumentsTab
            student={student}
            files={files}
            query={q}
            busy={busy}
            name={name}
            onUpload={() => {
              O("");
              openModal({
                title: "Upload document",
                subtitle: "JPG, PNG, or PDF under 2 MB",
                action: "upload",
                submitLabel: "Save document",
                fields: (
                  <div className="space-y-3.5">
                    {who}
                    <SelectField
                      name="label"
                      title="Type"
                      items={["Identity", "Address", "Licence", "Photo"]}
                    />
                    <label className="fg-label space-y-1.5">
                      <span>File</span>
                      <input
                        className="fg-input"
                        name="file"
                        required
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                      />
                    </label>
                    <SoftButton
                      onClick={async () => {
                        const f =
                          document.querySelector<HTMLInputElement>(
                            "dialog.fg-dialog input[type=file]",
                          )?.files?.[0];
                        if (!f?.type.startsWith("image/"))
                          return M("Use a photo for OCR");
                        try {
                          M("Reading image…");
                          const { createWorker } = await import("tesseract.js");
                          const w = await createWorker("eng");
                          try {
                            const text = (await w.recognize(f)).data.text.slice(
                              0,
                              2000,
                            );
                            O(text);
                            const ta =
                              document.querySelector<HTMLTextAreaElement>(
                                "dialog.fg-dialog textarea[name=notes]",
                              );
                            if (ta) ta.value = text;
                            M("Review the text before saving");
                          } finally {
                            await w.terminate();
                          }
                        } catch {
                          M("Enter the details manually");
                        }
                      }}
                    >
                      Read photo (OCR)
                    </SoftButton>
                    <label className="fg-label space-y-1.5">
                      <span>Review extracted details</span>
                      <textarea
                        className="fg-input min-h-[100px]"
                        placeholder="Extracted text appears here..."
                        name="notes"
                        defaultValue={ocr}
                      />
                    </label>
                  </div>
                ),
              });
            }}
            onSign={() =>
              openModal({
                title: "Sign enrolment",
                subtitle: `I confirm enrolment in ${me.course} as ${me.name}.`,
                action: "upload",
                data: {
                  label: "Signature",
                  notes: "Enrolment · " + me.name + " · " + me.course,
                },
                submitLabel: "Save signature",
                fields: (
                  <div className="space-y-3">
                    {who}
                    <div className="rounded-2xl bg-white border-2 border-dashed border-black/15 p-2">
                      <canvas
                        width="500"
                        height="160"
                        ref={canvas}
                        className="w-full h-[150px] touch-none cursor-crosshair bg-white rounded-xl"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          const ctx = e.currentTarget.getContext("2d")!;
                          ctx.lineWidth = 2.5;
                          ctx.lineCap = "round";
                          ctx.strokeStyle = "#14171f";
                          ctx.beginPath();
                          ctx.moveTo(
                            (e.nativeEvent.offsetX * 500) /
                              e.currentTarget.clientWidth,
                            (e.nativeEvent.offsetY * 160) /
                              e.currentTarget.clientHeight,
                          );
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
                    </div>
                    <SoftButton
                      onClick={() => {
                        if (!canvas.current) return;
                        canvas.current.width = 500;
                        delete canvas.current.dataset.signed;
                      }}
                    >
                      Clear signature
                    </SoftButton>
                  </div>
                ),
              })
            }
            onDownload={(f) => act("download", { id: f.id })}
          />
        )}

        {page === "Guardians" && (
          <GuardiansTab
            me={me}
            links={links}
            query={q}
            busy={busy}
            name={name}
            onApprove={(l) => act("consent", { id: l.id })}
            onRevoke={(l) => act("consent", { id: l.id, revoke: true })}
          />
        )}

        {page === "Billing" && (
          <BillingTab
            db={db}
            owner={owner}
            staff={staff}
            invoices={invoices}
            payments={payments}
            conflicts={db.conflicts}
            query={q}
            name={name}
            onIssueInvoice={() =>
              openModal({
                title: "Issue invoice",
                action: "invoice",
                submitLabel: "Issue GST invoice",
                fields: (
                  <div className="space-y-3.5">
                    {who}
                    <Field name="title" title="Service" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <Field
                        name="price"
                        title="School fee including tax"
                        type="number"
                      />
                      <Field
                        name="gov"
                        title="Government fee"
                        type="number"
                        defaultValue={0}
                      />
                    </div>
                  </div>
                ),
              })
            }
            onPay={(b) =>
              openModal({
                title: staff ? "Record cash payment" : "Pay online",
                subtitle: `${b.title} · Due ${money(due(db, b))}`,
                action: staff ? "cash" : "checkout",
                data: { id: b.id },
                submitLabel: staff ? "Record cash" : "Proceed to checkout",
                fields: (
                  <Field name="amount" title="Amount in INR" type="number" />
                ),
              })
            }
            onRefund={(p) =>
              openModal({
                title: "Issue refund",
                subtitle: `Receipt ${p.ref} · ${money(p.amount)}`,
                action: p.method === "Cash" ? "cashRefund" : "refund",
                data: { id: p.id },
                submitLabel: "Confirm refund",
                fields: (
                  <Field name="amount" title="Amount in INR" type="number" />
                ),
              })
            }
          />
        )}

        {page === "Reports" && (
          <ReportsTab
            range={range}
            onRangeChange={R}
            earned={earned}
            fleetCost={fleetCost}
            reportRows={reportRows}
            chart={chart}
            pupils={pupils}
            lessons={lessons}
            leads={leads}
            teachers={teachers}
            fleet={fleet}
            costs={costs}
            reviews={reviews}
            config={config}
            recent={recent}
            total={total}
            name={name}
            onOpenSettings={() =>
              openModal({
                title: "School settings",
                action: "config",
                submitLabel: "Save settings",
                fields: (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <Field
                        name="gstin"
                        title="GSTIN"
                        defaultValue={config.gstin}
                      />
                    </div>
                    <Field
                      name="gst"
                      title="GST %"
                      type="number"
                      defaultValue={config.gst}
                    />
                    <Field
                      name="rate"
                      title="Hourly pay"
                      type="number"
                      defaultValue={config.rate}
                    />
                    <Field
                      name="extra"
                      title="Extra lesson"
                      type="number"
                      defaultValue={config.extra}
                    />
                    <Field
                      name="wait"
                      title="Waiting days"
                      type="number"
                      defaultValue={config.wait}
                    />
                    <Field
                      name="months"
                      title="Validity months"
                      type="number"
                      defaultValue={config.months}
                    />
                  </div>
                ),
              })
            }
          />
        )}

        {page === "Inbox" && (
          <InboxTab
            me={me}
            alerts={alerts}
            query={q}
            busy={busy}
            onToggleOpt={() => act("opt", { opt: !me.opt })}
          />
        )}
      </Shell>

      {/* Interactive Lesson Slide-Over Drawer (opened by clicking any Gantt pill or List card) */}
      <SlideOverDrawer
        open={!!selectedLesson}
        title={selectedLesson ? `${selectedLesson.type} Session` : ""}
        subtitle={
          selectedLesson
            ? `${selectedLesson.start.replace("T", " ")} IST`
            : undefined
        }
        onClose={() => setSelectedLessonId(null)}
      >
        {selectedLesson && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={selectedLesson.type} />
              <StatusBadge label={selectedLesson.state} />
              {selectedLesson.conflict && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 border border-rose-500/30 text-[11px] font-bold">
                  <AlertTriangle className="w-3 h-3" />
                  Needs a car
                </span>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-black/[0.06] divide-y divide-black/[0.06] overflow-hidden">
              <div className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-[#5a616d] font-semibold inline-flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Learner
                </span>
                <span className="font-bold text-[#14171f]">
                  {name(selectedLesson.student)}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-[#5a616d] font-semibold inline-flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Instructor
                </span>
                <span className="font-bold text-[#14171f]">
                  {name(selectedLesson.teacher)}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-[#5a616d] font-semibold inline-flex items-center gap-2">
                  <CarFront className="w-4 h-4" />
                  Vehicle
                </span>
                <span className="font-bold text-[#14171f]">
                  {name(selectedLesson.car)}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-[#5a616d] font-semibold inline-flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Duration
                </span>
                <span className="font-bold text-[#14171f] tabular">
                  {selectedLesson.minutes} min
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-[#5a616d] font-semibold inline-flex items-center gap-2">
                  <CalendarClock className="w-4 h-4" />
                  Start (IST)
                </span>
                <span className="font-bold text-[#14171f] tabular">
                  {selectedLesson.start.replace("T", " ")}
                </span>
              </div>
              {(selectedLesson.location || selectedLesson.reference) && (
                <div className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#5a616d] font-semibold inline-flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    RTO Details
                  </span>
                  <span className="font-bold text-[#14171f]">
                    {selectedLesson.location} {selectedLesson.reference}
                  </span>
                </div>
              )}
            </div>

            {/* Role-appropriate actions */}
            <div className="space-y-2.5 pt-2">
              {selectedLesson.type === "RTO" ? (
                staff &&
                selectedLesson.state === "Booked" && (
                  <div className="flex flex-col gap-2">
                    <PrimaryButton
                      onClick={() =>
                        openModal({
                          title: "Assign test car",
                          action: "testCar",
                          data: { id: selectedLesson.id },
                          submitLabel: "Assign car",
                          fields: (
                            <SelectField name="car" title="Car" items={fleetOptions} />
                          ),
                        })
                      }
                    >
                      <CarFront className="w-4 h-4" />
                      Assign car
                    </PrimaryButton>
                    <DarkButton
                      onClick={() =>
                        openModal({
                          title: "Record test result",
                          action: "result",
                          data: { id: selectedLesson.id },
                          submitLabel: "Save outcome",
                          fields: (
                            <SelectField
                              name="result"
                              title="Outcome"
                              items={["Passed", "Failed"]}
                            />
                          ),
                        })
                      }
                    >
                      Record result
                    </DarkButton>
                  </div>
                )
              ) : (
                <div className="flex flex-col gap-2.5">
                  {((student && selectedLesson.state === "Pending") ||
                    (!teacher &&
                      selectedLesson.state === "Booked" &&
                      selectedLesson.type !== "Trial")) && (
                    <DarkButton onClick={() => openMoveLesson(selectedLesson)}>
                      <RotateCcw className="w-4 h-4" />
                      {selectedLesson.state === "Pending"
                        ? "Accept new time"
                        : "Move lesson"}
                    </DarkButton>
                  )}
                  {selectedLesson.state === "Booked" && !student && (
                    <PrimaryButton
                      onClick={() => openFinishLesson(selectedLesson)}
                    >
                      Finish lesson
                    </PrimaryButton>
                  )}
                  {selectedLesson.state === "Booked" && !teacher && (
                    <DangerButton
                      className="justify-center py-2.5 text-sm"
                      onClick={() => openCancelLesson(selectedLesson)}
                    >
                      Cancel lesson
                    </DangerButton>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </SlideOverDrawer>

      {/* Universal Form Modal */}
      <ActionModal
        open={!!modal}
        title={modal?.title || ""}
        subtitle={modal?.subtitle}
        wide={modal?.wide}
        onClose={() => openModal(null)}
      >
        {modal && (
          <form
            ref={modalFormRef}
            key={modal.title + (modal.data?.id || "")}
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              act(modal.action, { ...form(f), ...modal.data }, f);
            }}
          >
            {modal.fields}
            {modalMsg && (
              <div
                role="status"
                className={`text-xs font-semibold rounded-xl px-3.5 py-2.5 border ${
                  modalMsg.error
                    ? "bg-rose-50 text-rose-800 border-rose-200"
                    : "bg-[#bdff32]/25 text-[#14171f] border-[#14171f]/15"
                }`}
              >
                {modalMsg.text}
              </div>
            )}
            {modalSlots.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5a616d]">
                  Tap an available time (IST)
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                  {modalSlots.map((slotTime) => (
                    <button
                      key={slotTime}
                      type="button"
                      onClick={() => {
                        const timeInput =
                          modalFormRef.current?.querySelector<HTMLInputElement>(
                            'input[name="time"]',
                          );
                        if (timeInput) {
                          timeInput.value = slotTime;
                          timeInput.dispatchEvent(
                            new Event("input", { bubbles: true }),
                          );
                        }
                        setModalMsg({
                          text: `Selected ${slotTime} IST — click "${modal.submitLabel}" to confirm.`,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#14171f] hover:bg-[#bdff32] text-white hover:text-[#14171f] text-xs font-bold tabular transition-colors"
                    >
                      {slotTime}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/[0.07]">
              <SoftButton onClick={() => openModal(null)}>Cancel</SoftButton>
              <PrimaryButton type="submit" disabled={busy}>
                {busy ? "Please wait…" : modal.submitLabel}
              </PrimaryButton>
            </div>
          </form>
        )}
      </ActionModal>
    </>
  );
}
