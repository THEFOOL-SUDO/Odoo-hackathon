import {
  AlertCircle,
  Bell,
  CalendarClock,
  CarFront,
  CheckCircle2,
  ClipboardList,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import { day, money, remaining } from "../../catalog.mjs";
import { ScheduleList } from "../ScheduleList";
import { ScheduleTimeline } from "../ScheduleTimeline";
import {
  Card,
  DarkButton,
  EmptyState,
  KpiCard,
  PrimaryButton,
  StatusBadge,
  type Row,
} from "../ui";

export function OverviewTab({
  db,
  me,
  today,
  fleet,
  lessons,
  progress,
  links,
  alerts,
  earned,
  name,
  query,
  onSelectLesson,
  onNewLesson,
  onGoTo,
  onSelectMaintenance,
}: {
  db: Row;
  me: Row;
  today: Row[];
  fleet: Row[];
  lessons: Row[];
  progress: Row[];
  links: Row[];
  alerts: Row[];
  earned: number;
  name: (id: string) => string;
  query: string;
  onSelectLesson: (l: Row) => void;
  onNewLesson: (prefill?: { day?: string; time?: string; car?: string }) => void;
  onGoTo: (tab: string) => void;
  onSelectMaintenance: (v: Row) => void;
}) {
  const owner = me.role === "Owner";
  const staff = owner || me.role === "Admin";
  const student = me.role === "Learner";
  const guardian = me.role === "Guardian";
  const teacher = me.role === "Instructor";

  const match = (r: Row) =>
    !query ||
    JSON.stringify([r, name(r.student), name(r.teacher), name(r.car)])
      .toLowerCase()
      .includes(query.toLowerCase());

  const pendingLessons = lessons.filter((l) => l.state === "Pending").length;
  const offlineCount = fleet.filter((v) => v.offline).length;

  return (
    <div className="space-y-6">
      {/* Welcome hero strip */}
      <div className="rounded-[24px] bg-gradient-to-br from-[#171b25] to-[#0e1118] text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_14px_34px_rgba(14,16,23,0.2)] border border-white/[0.06]">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#bdff32]">
            <Sparkles className="w-3.5 h-3.5" />
            {me.role} Workspace
          </span>
          <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {me.name.split(" ")[0]}
          </h3>
          <p className="text-sm text-white/65">
            {guardian
              ? "View read-only attendance and shared instructor progress notes."
              : student
                ? `You have ${remaining(db, me)} practical lesson credits remaining.`
                : staff
                  ? `${today.length} sessions scheduled today · ${offlineCount} vehicle${offlineCount === 1 ? "" : "s"} offline.`
                  : `You have ${today.length} assigned session${today.length === 1 ? "" : "s"} today.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!guardian && !teacher && (
            <PrimaryButton onClick={() => onNewLesson({ day: day() })}>
              <Plus className="w-4 h-4" />
              New lesson
            </PrimaryButton>
          )}
          {!guardian && (
            <button
              type="button"
              onClick={() => onGoTo("Schedule")}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/15"
            >
              Open full timeline
            </button>
          )}
          {staff && (
            <button
              type="button"
              onClick={() => onGoTo("Enquiries")}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/15 inline-flex items-center gap-1.5"
            >
              <ClipboardList className="w-4 h-4" />
              Enquiries
            </button>
          )}
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {guardian ? (
          <>
            <KpiCard
              label="Shared notes"
              value={progress.length}
              sub="Instructor feedback published for you"
              icon={CheckCircle2}
            />
            <KpiCard
              label="Links"
              value={links.length}
              sub="Connected learner profiles"
              icon={ShieldCheck}
              accent="bg-emerald-500/12 text-emerald-700"
            />
            <KpiCard
              label="Messages"
              value={alerts.length}
              sub="Alerts & status updates"
              icon={Bell}
              accent="bg-blue-500/12 text-blue-700"
            />
          </>
        ) : (
          <>
            <KpiCard
              label="Today’s sessions"
              value={today.length}
              sub={day()}
              icon={CalendarClock}
            />
            <KpiCard
              label="Awaiting approval"
              value={pendingLessons}
              sub={pendingLessons ? "Action needed" : "All caught up"}
              icon={AlertCircle}
              accent={
                pendingLessons
                  ? "bg-amber-500/15 text-amber-800"
                  : "bg-emerald-500/12 text-emerald-700"
              }
            />
            {student ? (
              <KpiCard
                label="Credits free"
                value={remaining(db, me)}
                sub={`${me.course || "Course"} balance`}
                icon={CheckCircle2}
                accent="bg-emerald-500/12 text-emerald-700"
              />
            ) : (
              <KpiCard
                label="Vehicles"
                value={fleet.length}
                sub={
                  offlineCount
                    ? `${offlineCount} under maintenance`
                    : "All fleet available"
                }
                icon={CarFront}
                accent="bg-blue-500/12 text-blue-700"
              />
            )}
            {owner ? (
              <KpiCard
                label="Period collections"
                value={money(earned)}
                sub="Last 30 days net"
                icon={Wallet}
                accent="bg-lime-400/35 text-[#14171f]"
              />
            ) : (
              <KpiCard
                label="Messages"
                value={alerts.length}
                sub="Updates in your inbox"
                icon={Bell}
                accent="bg-indigo-500/12 text-indigo-700"
              />
            )}
          </>
        )}
      </div>

      {/* Main content area */}
      {guardian ? (
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-[#14171f]">Shared progress</h3>
          {progress.filter(match).length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No shared notes yet"
              description="Once an instructor shares feedback and consent is active, progress notes will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {progress.filter(match).map((r) => (
                <Card key={r.id} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-base font-bold text-[#14171f]">
                        {name(r.student)}
                      </div>
                      <div className="text-xs font-semibold text-[#5a616d]">
                        {r.skill}
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#14171f] text-[#bdff32] text-xs font-bold tabular">
                      <Star className="w-3 h-3 fill-current" />
                      {r.score}/5
                    </div>
                  </div>
                  <p className="text-sm text-[#4a515d] leading-relaxed">
                    {r.feedback}
                  </p>
                  <StatusBadge label={r.attendance || "Completed"} />
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[#14171f]">
              Today’s schedule
            </h3>
            <DarkButton
              className="text-xs py-2 px-3.5"
              onClick={() => onGoTo("Schedule")}
            >
              Manage Schedule
            </DarkButton>
          </div>

          <ScheduleTimeline
            selectedDay={day()}
            fleet={fleet}
            lessons={lessons}
            name={name}
            role={me.role}
            compact
            canCreate={!teacher}
            onSelectLesson={onSelectLesson}
            onCreateSlot={(slot) => onNewLesson(slot)}
            onSelectMaintenance={staff ? onSelectMaintenance : undefined}
          />

          <ScheduleList
            items={today.filter(match)}
            name={name}
            onSelectLesson={onSelectLesson}
            emptyTitle="Nothing scheduled for today"
            emptyDescription="Switch to the Schedule tab to browse upcoming days or book a lesson."
          />
        </div>
      )}
    </div>
  );
}
