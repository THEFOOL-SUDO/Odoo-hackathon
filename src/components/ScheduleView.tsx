import { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  LayoutGrid,
  List,
  Plus,
  UserCheck,
  Wrench,
} from "lucide-react";
import { day, remaining } from "../catalog.mjs";
import { ScheduleList } from "./ScheduleList";
import { ScheduleTimeline } from "./ScheduleTimeline";
import { DarkButton, PrimaryButton, type Row } from "./ui";

export function ScheduleView({
  db,
  me,
  fleet,
  lessons,
  query,
  name,
  onSelectLesson,
  onNewLesson,
  onReportAbsence,
  onSelectMaintenance,
}: {
  db: Row;
  me: Row;
  fleet: Row[];
  lessons: Row[];
  query: string;
  name: (id: string) => string;
  onSelectLesson: (lesson: Row) => void;
  onNewLesson: (prefill?: { day?: string; time?: string; car?: string }) => void;
  onReportAbsence: () => void;
  onSelectMaintenance: (vehicle: Row) => void;
}) {
  const staff = me.role === "Owner" || me.role === "Admin";
  const teacher = me.role === "Instructor";
  const student = me.role === "Learner";

  const [selectedDay, setSelectedDay] = useState(() => {
    const today = day();
    if (lessons.some((l) => l.start.startsWith(today))) return today;
    const next = [...lessons]
      .sort((a, b) => a.start.localeCompare(b.start))
      .find((l) => l.start.slice(0, 10) >= today);
    return next ? next.start.slice(0, 10) : today;
  });
  const [mode, setMode] = useState<"timeline" | "list">("timeline");

  const filtered = lessons.filter(
    (r) =>
      !query ||
      JSON.stringify([r, name(r.student), name(r.teacher), name(r.car)])
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  const dayCount = filtered.filter(
    (l) => l.start.startsWith(selectedDay) && l.state !== "Cancelled",
  ).length;
  const pendingCount = filtered.filter((l) => l.state === "Pending").length;
  const offlineCount = fleet.filter((v) => v.offline).length;
  const conflictCount = filtered.filter((l) => l.conflict).length;

  return (
    <div className="space-y-5">
      {/* Header strip: summary pills + mode toggle + primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/[0.06] text-xs font-bold text-[#14171f] tabular">
            <CalendarClock className="w-3.5 h-3.5 text-blue-600" />
            {dayCount} on {selectedDay}
          </span>
          {pendingCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/12 border border-amber-500/25 text-xs font-bold text-amber-800 tabular">
              <AlertTriangle className="w-3.5 h-3.5" />
              {pendingCount} pending
            </span>
          )}
          {teacher && me.offline && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-xs font-bold text-amber-900">
              <AlertTriangle className="w-3.5 h-3.5" />
              Marked absent
            </span>
          )}
          {!student && offlineCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#b55b56]/15 border border-[#b55b56]/30 text-xs font-bold text-[#8f3f3a] tabular">
              <Wrench className="w-3.5 h-3.5" />
              {offlineCount} offline
            </span>
          )}
          {conflictCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/12 border border-rose-500/25 text-xs font-bold text-rose-700 tabular">
              <AlertTriangle className="w-3.5 h-3.5" />
              {conflictCount} need car
            </span>
          )}
          {student && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-xs font-bold text-emerald-800 tabular">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {remaining(db, me)} credits free
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center p-1 rounded-full bg-[#e0e1da] border border-black/[0.06]">
            <button
              type="button"
              onClick={() => setMode("timeline")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                mode === "timeline"
                  ? "bg-[#14171f] text-white shadow-sm"
                  : "text-[#4a515d] hover:text-[#14171f]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Timeline
            </button>
            <button
              type="button"
              onClick={() => setMode("list")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                mode === "list"
                  ? "bg-[#14171f] text-white shadow-sm"
                  : "text-[#4a515d] hover:text-[#14171f]"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
          </div>

          {!teacher && (
            <PrimaryButton onClick={() => onNewLesson({ day: selectedDay })}>
              <Plus className="w-4 h-4" />
              New lesson
            </PrimaryButton>
          )}
          {teacher &&
            (me.offline ? (
              <PrimaryButton onClick={onReportAbsence}>
                <UserCheck className="w-4 h-4" />
                Mark present
              </PrimaryButton>
            ) : (
              <DarkButton onClick={onReportAbsence}>Report absence</DarkButton>
            ))}
        </div>
      </div>

      {/* Main view */}
      {mode === "timeline" ? (
        <>
          <ScheduleTimeline
            selectedDay={selectedDay}
            onDayChange={setSelectedDay}
            fleet={fleet}
            lessons={filtered}
            name={name}
            role={me.role}
            canCreate={!teacher}
            onSelectLesson={onSelectLesson}
            onCreateSlot={(slot) => onNewLesson(slot)}
            onSelectMaintenance={staff ? onSelectMaintenance : undefined}
          />

          {/* Compact upcoming list below timeline for quick scanning */}
          <div className="space-y-3 pt-1">
            <h3 className="text-base font-bold text-[#14171f]">
              {staff
                ? "All scheduled sessions"
                : teacher
                  ? "Your assigned sessions"
                  : "Your lessons"}
            </h3>
            <ScheduleList
              items={[...filtered].sort((a, b) =>
                b.start.localeCompare(a.start),
              )}
              name={name}
              onSelectLesson={onSelectLesson}
            />
          </div>
        </>
      ) : (
        <ScheduleList
          items={[...filtered].sort((a, b) => b.start.localeCompare(a.start))}
          name={name}
          onSelectLesson={onSelectLesson}
        />
      )}
    </div>
  );
}
