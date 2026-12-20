import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bike,
  Calendar,
  CarFront,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Wrench,
} from "lucide-react";
import { day, ist } from "../catalog.mjs";
import { type Row } from "./ui";

const WINDOWS = [
  { id: "6-8", label: "6–8 AM", start: 360, end: 480, step: 30 },
  { id: "8-10", label: "8–10 AM", start: 480, end: 600, step: 30 },
  { id: "10-12", label: "10–12 PM", start: 600, end: 720, step: 30 },
  { id: "12-14", label: "12–2 PM", start: 720, end: 840, step: 30 },
  { id: "14-16", label: "2–4 PM", start: 840, end: 960, step: 30 },
  { id: "16-18", label: "4–6 PM", start: 960, end: 1080, step: 30 },
  { id: "18-20", label: "6–8 PM", start: 1080, end: 1200, step: 30 },
  { id: "morning", label: "Morning", start: 360, end: 780, step: 60 },
  { id: "afternoon", label: "Afternoon", start: 780, end: 1200, step: 60 },
  { id: "full", label: "Full day", start: 360, end: 1200, step: 60 },
] as const;

type WindowId = (typeof WINDOWS)[number]["id"];
type LaneFilter = "All" | "Cars" | "Scooters" | "Maintenance" | "RTO";

const toMins = (start: string) =>
  Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16));

const pad2 = (n: number) => String(n).padStart(2, "0");

const fmtTick = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const h12 = h % 12 || 12;
  const suffix = h < 12 ? "AM" : "PM";
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${pad2(m)}`;
};

const fmtRange = (start: string, duration: number) => {
  const s = toMins(start);
  const e = s + duration;
  const fmt = (t: number) => {
    const h = Math.floor(t / 60);
    const m = t % 60;
    const h12 = h % 12 || 12;
    return `${h12}:${pad2(m)} ${h < 12 ? "AM" : "PM"}`;
  };
  return `${fmt(s)} – ${fmt(e)}`;
};

const firstName = (full: string) => full.split(/\s+/)[0] || full;

const shiftDate = (d: string, delta: number) => {
  const ms = Date.parse(d + "T00:00:00+05:30") + delta * 86400000;
  return day(ms);
};

const sortFleet = (fleet: Row[]) =>
  [...fleet].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "Car" ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { numeric: true });
  });

export function ScheduleTimeline({
  selectedDay,
  onDayChange,
  fleet,
  lessons,
  name,
  role,
  compact = false,
  canCreate = false,
  onSelectLesson,
  onCreateSlot,
  onSelectMaintenance,
}: {
  selectedDay: string;
  onDayChange?: (d: string) => void;
  fleet: Row[];
  lessons: Row[];
  name: (id: string) => string;
  role: "Owner" | "Admin" | "Instructor" | "Learner";
  compact?: boolean;
  canCreate?: boolean;
  onSelectLesson: (lesson: Row) => void;
  onCreateSlot?: (slot: { day: string; time: string; car?: string }) => void;
  onSelectMaintenance?: (vehicle: Row) => void;
}) {
  const staff = role === "Owner" || role === "Admin";
  const learner = role === "Learner";
  const [windowId, setWindowId] = useState<WindowId>(compact ? "full" : "full");
  const [filter, setFilter] = useState<LaneFilter>("All");

  const win = WINDOWS.find((w) => w.id === windowId) || WINDOWS[WINDOWS.length - 1];
  const totalMins = win.end - win.start;

  const dayLessons = useMemo(
    () =>
      lessons.filter(
        (l) => l.start.startsWith(selectedDay) && l.state !== "Cancelled",
      ),
    [lessons, selectedDay],
  );

  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let m = win.start; m <= win.end; m += win.step) arr.push(m);
    return arr;
  }, [win]);

  const maintenanceReason = (v: Row): string | null => {
    if (v.offline) return "Under maintenance";
    if (staff && v.insurance && v.insurance < selectedDay)
      return "Insurance expired";
    if (staff && v.service && v.service < selectedDay) return "Service due";
    return null;
  };

  type Lane = {
    id: string;
    label: string;
    kind: "Car" | "Scooter" | "RTO";
    vehicle?: Row;
    maintenance: string | null;
    items: Row[];
  };

  const lanes = useMemo<Lane[]>(() => {
    const sorted = sortFleet(fleet);
    const out: Lane[] = [];

    if (learner) {
      // Compact personal timeline for Learners: one lane per vehicle used or a unified lane
      const usedVehicleIds = new Set(
        dayLessons.map((l) => l.car).filter(Boolean),
      );
      if (usedVehicleIds.size > 0) {
        for (const v of sorted) {
          if (!usedVehicleIds.has(v.id)) continue;
          out.push({
            id: v.id,
            label: v.name,
            kind: v.kind === "Scooter" ? "Scooter" : "Car",
            vehicle: v,
            maintenance: maintenanceReason(v),
            items: dayLessons.filter((l) => l.car === v.id),
          });
        }
      } else {
        out.push({
          id: "my-schedule",
          label: "My Schedule",
          kind: "RTO",
          maintenance: null,
          items: dayLessons,
        });
      }
      const noCar = dayLessons.filter((l) => !l.car);
      if (usedVehicleIds.size > 0 && noCar.length > 0) {
        out.push({
          id: "classroom",
          label: "Theory & RTO",
          kind: "RTO",
          maintenance: null,
          items: noCar,
        });
      }
      return out;
    }

    for (const v of sorted) {
      const m = maintenanceReason(v);
      const items = dayLessons.filter((l) => l.car === v.id);
      if (filter === "Cars" && v.kind !== "Car") continue;
      if (filter === "Scooters" && v.kind !== "Scooter") continue;
      if (filter === "Maintenance" && !m) continue;
      if (filter === "RTO" && !items.some((l) => l.type === "RTO")) continue;
      out.push({
        id: v.id,
        label: v.name,
        kind: v.kind === "Scooter" ? "Scooter" : "Car",
        vehicle: v,
        maintenance: m,
        items,
      });
    }

    const unassigned = dayLessons.filter((l) => !l.car);
    if (
      unassigned.length > 0 &&
      (filter === "All" || filter === "RTO")
    ) {
      out.push({
        id: "classroom-rto",
        label: "Theory & RTO",
        kind: "RTO",
        maintenance: null,
        items: unassigned,
      });
    }

    return out;
  }, [fleet, dayLessons, filter, learner, selectedDay, staff]);

  // Live IST "now" marker
  const nowIst = ist();
  const isToday = selectedDay === nowIst.slice(0, 10);
  const nowMins = toMins(nowIst);
  const showNow = isToday && nowMins >= win.start && nowMins <= win.end;
  const nowPct = ((nowMins - win.start) / totalMins) * 100;

  const minGridWidth =
    win.end - win.start <= 120
      ? 720
      : win.end - win.start <= 420
        ? 920
        : 1240;

  const handleTrackClick = (
    e: React.MouseEvent<HTMLDivElement>,
    lane: Lane,
  ) => {
    if (!canCreate || !onCreateSlot || lane.maintenance || lane.kind === "RTO")
      return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const rawMins = win.start + ratio * totalMins;
    const snapped = Math.min(
      win.end - 30,
      Math.max(360, Math.floor(rawMins / 30) * 30),
    );
    const time = `${pad2(Math.floor(snapped / 60))}:${pad2(snapped % 60)}`;
    onCreateSlot({ day: selectedDay, time, car: lane.vehicle?.id });
  };

  const quick2hr = WINDOWS.slice(0, 7);
  const rangePresets = WINDOWS.slice(7);

  return (
    <div className="rounded-[24px] bg-[#181a1f] text-white border border-white/[0.08] shadow-[0_18px_48px_rgba(12,14,20,0.28)] overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 sm:px-6 py-4 border-b border-white/[0.08] flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Date navigation */}
          <div className="flex items-center gap-2 flex-wrap">
            {onDayChange ? (
              <div className="inline-flex items-center gap-1 bg-white/[0.06] border border-white/[0.09] rounded-full p-1">
                <button
                  type="button"
                  aria-label="Previous day"
                  onClick={() => onDayChange(shiftDate(selectedDay, -1))}
                  className="w-8 h-8 rounded-full hover:bg-white/12 inline-flex items-center justify-center text-white/85"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="relative flex items-center">
                  <Calendar className="w-3.5 h-3.5 text-[#bdff32] ml-2 pointer-events-none shrink-0" />
                  <input
                    type="date"
                    aria-label="Schedule date"
                    value={selectedDay}
                    onChange={(e) => e.target.value && onDayChange(e.target.value)}
                    className="bg-transparent text-white text-xs sm:text-[13px] font-bold pl-2 pr-2.5 py-1 focus:outline-none [color-scheme:dark] cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  aria-label="Next day"
                  onClick={() => onDayChange(shiftDate(selectedDay, 1))}
                  className="w-8 h-8 rounded-full hover:bg-white/12 inline-flex items-center justify-center text-white/85"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <Clock className="w-4 h-4 text-[#bdff32]" />
                <span>Today · {selectedDay}</span>
              </div>
            )}

            {onDayChange && selectedDay !== day() && (
              <button
                type="button"
                onClick={() => onDayChange(day())}
                className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#bdff32]/15 text-[#bdff32] border border-[#bdff32]/30 hover:bg-[#bdff32] hover:text-[#14171f]"
              >
                Today
              </button>
            )}

            <span className="text-xs font-semibold text-white/55 px-2 hidden sm:inline">
              IST · {dayLessons.length} session
              {dayLessons.length === 1 ? "" : "s"}
            </span>
          </div>

          {/* Window zoom controls */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {rangePresets.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWindowId(w.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                  windowId === w.id
                    ? "bg-[#bdff32] text-[#14171f] border-[#bdff32]"
                    : "bg-white/[0.05] text-white/75 border-white/[0.08] hover:bg-white/[0.12] hover:text-white"
                }`}
              >
                {w.label}
              </button>
            ))}
            {!compact && (
              <select
                aria-label="2-hour time slot"
                value={quick2hr.some((w) => w.id === windowId) ? windowId : ""}
                onChange={(e) =>
                  e.target.value && setWindowId(e.target.value as WindowId)
                }
                className={`px-3 py-1.5 rounded-full text-xs font-bold border bg-[#24272f] focus:outline-none cursor-pointer [color-scheme:dark] ${
                  quick2hr.some((w) => w.id === windowId)
                    ? "border-[#bdff32] text-[#bdff32]"
                    : "border-white/[0.1] text-white/80"
                }`}
              >
                <option value="">2-hr zoom…</option>
                {quick2hr.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Filter chips + Color legend */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {!learner && !compact ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              {(["All", "Cars", "Scooters", "Maintenance", "RTO"] as LaneFilter[]).map(
                (f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                      filter === f
                        ? "bg-white text-[#14171f]"
                        : "bg-white/[0.06] text-white/65 hover:text-white hover:bg-white/[0.12]"
                    }`}
                  >
                    {f}
                  </button>
                ),
              )}
            </div>
          ) : (
            <div className="text-[11px] font-semibold text-white/55">
              {canCreate
                ? "Click any empty lane slot to book · Click a pill for details"
                : "Click any session pill for full details & actions"}
            </div>
          )}

          <div className="flex items-center gap-3 text-[11px] font-semibold text-white/70 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#3b82d6]" />
              Car
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#1e8a7d]" />
              Scooter
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#b55b56]" />
              Maintenance
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm border border-amber-400 bg-amber-400/20" />
              Pending
            </span>
          </div>
        </div>
      </div>

      {/* Scrollable Gantt chart body */}
      <div className="overflow-x-auto timeline-scroll px-3 sm:px-6 pt-5 pb-6">
        <div style={{ minWidth: `${minGridWidth}px` }}>
          {/* Time ticks header */}
          <div className="grid grid-cols-[140px_1fr] sm:grid-cols-[160px_1fr] gap-3 mb-2">
            <div className="sticky left-0 z-20 bg-[#181a1f]" />
            <div className="relative h-7">
              {ticks.map((m, idx) => {
                const pct = ((m - win.start) / totalMins) * 100;
                const align =
                  idx === 0
                    ? "translate-x-0"
                    : idx === ticks.length - 1
                      ? "-translate-x-full"
                      : "-translate-x-1/2";
                return (
                  <span
                    key={m}
                    style={{ left: `${pct}%` }}
                    className={`absolute top-0 ${align} text-[12px] sm:text-[13px] font-semibold text-white/90 whitespace-nowrap tabular select-none`}
                  >
                    {fmtTick(m)}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Resource lanes */}
          <div className="relative">
            {lanes.length === 0 ? (
              <div className="py-12 text-center rounded-2xl bg-[#24272f]/60 border border-white/[0.06]">
                <p className="text-sm font-semibold text-white/75">
                  No matching vehicles or sessions for this filter.
                </p>
                {filter !== "All" && (
                  <button
                    type="button"
                    onClick={() => setFilter("All")}
                    className="mt-3 px-4 py-1.5 rounded-full text-xs font-bold bg-[#bdff32] text-[#14171f]"
                  >
                    Show all lanes
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {lanes.map((lane) => {
                  const Icon =
                    lane.kind === "Scooter"
                      ? Bike
                      : lane.kind === "RTO"
                        ? GraduationCap
                        : CarFront;

                  return (
                    <div
                      key={lane.id}
                      className="grid grid-cols-[140px_1fr] sm:grid-cols-[160px_1fr] gap-3 items-center"
                    >
                      {/* Sticky lane label */}
                      <div className="sticky left-0 z-20 bg-[#181a1f] pr-2 flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${
                            lane.maintenance
                              ? "bg-[#b55b56]/25 text-[#f2a8a4]"
                              : lane.kind === "Scooter"
                                ? "bg-[#1e8a7d]/25 text-[#72e0d2]"
                                : lane.kind === "RTO"
                                  ? "bg-indigo-500/25 text-indigo-300"
                                  : "bg-[#3b82d6]/25 text-[#90c1f7]"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[14px] sm:text-[15px] font-semibold text-white/95 truncate">
                            {lane.label}
                          </div>
                          {lane.maintenance && (
                            <div className="text-[10px] font-bold text-[#e69893] uppercase tracking-wider truncate">
                              Offline
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Horizontal track */}
                      <div
                        onClick={(e) => handleTrackClick(e, lane)}
                        className={`relative h-[54px] rounded-[12px] bg-[#24272f] overflow-hidden ${
                          canCreate && !lane.maintenance && lane.kind !== "RTO"
                            ? "cursor-pointer hover:bg-[#2a2e38]"
                            : ""
                        }`}
                      >
                        {/* Vertical half-hour / hour gridlines */}
                        {ticks.map((m) => {
                          const pct = ((m - win.start) / totalMins) * 100;
                          return (
                            <div
                              key={m}
                              style={{ left: `${pct}%` }}
                              className="absolute top-0 bottom-0 w-px bg-white/[0.11] pointer-events-none"
                            />
                          );
                        })}

                        {/* Current-time hairline marker (behind solid pills) */}
                        {showNow && (
                          <div
                            style={{ left: `${nowPct}%` }}
                            className="absolute top-0 bottom-0 w-[2px] bg-[#bdff32]/85 z-0 pointer-events-none shadow-[0_0_8px_rgba(189,255,50,0.65)]"
                          />
                        )}

                        {/* Maintenance full-row pill (matches screenshot red Car 3 bar) */}
                        {lane.maintenance ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (lane.vehicle && onSelectMaintenance)
                                onSelectMaintenance(lane.vehicle);
                            }}
                            title={`${lane.label} · ${lane.maintenance}`}
                            className="absolute inset-[3px] z-10 rounded-[10px] bg-[#b55b56] hover:bg-[#c66a65] text-white font-semibold text-[14px] sm:text-[15px] flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(181,91,86,0.28)] px-3 transition-colors"
                          >
                            <Wrench className="w-4 h-4 shrink-0 opacity-90" />
                            <span className="truncate">{lane.maintenance}</span>
                          </button>
                        ) : (
                          lane.items.map((l) => {
                            const s = toMins(l.start);
                            const e = s + (l.minutes || 45);
                            if (e <= win.start || s >= win.end) return null;

                            const clampedStart = Math.max(s, win.start);
                            const clampedEnd = Math.min(e, win.end);
                            const leftPct =
                              ((clampedStart - win.start) / totalMins) * 100;
                            const widthPct =
                              ((clampedEnd - clampedStart) / totalMins) * 100;

                            const isPending = l.state === "Pending";
                            const isCompleted =
                              l.state === "Completed" ||
                              l.state === "Passed" ||
                              l.state === "Failed";

                            const barClass =
                              l.conflict
                                ? "bg-rose-600 hover:bg-rose-500 ring-2 ring-rose-300"
                                : lane.kind === "Scooter"
                                  ? isPending
                                    ? "bg-[#1e8a7d]/40 hover:bg-[#1e8a7d]/60 border-2 border-dashed border-amber-300"
                                    : isCompleted
                                      ? "bg-[#1e8a7d]/65 hover:bg-[#1e8a7d]/85"
                                      : "bg-[#1e8a7d] hover:bg-[#26a697]"
                                  : lane.kind === "RTO"
                                    ? isPending
                                      ? "bg-indigo-500/40 border-2 border-dashed border-amber-300"
                                      : isCompleted
                                        ? "bg-indigo-500/65 hover:bg-indigo-500/85"
                                        : "bg-indigo-600 hover:bg-indigo-500"
                                    : isPending
                                      ? "bg-[#3b82d6]/40 hover:bg-[#3b82d6]/60 border-2 border-dashed border-amber-300"
                                      : isCompleted
                                        ? "bg-[#3b82d6]/60 hover:bg-[#3b82d6]/85"
                                        : "bg-[#3b82d6] hover:bg-[#4f94e3]";

                            const studentName = name(l.student);
                            const teacherName = l.teacher
                              ? name(l.teacher)
                              : "";
                            const labelText = learner
                              ? firstName(l.type)
                              : firstName(studentName);

                            return (
                              <button
                                key={l.id}
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  onSelectLesson(l);
                                }}
                                style={{
                                  left: `calc(${leftPct}% + 2px)`,
                                  width: `calc(${widthPct}% - 4px)`,
                                  minWidth: "34px",
                                }}
                                title={`${studentName} · ${l.type} (${fmtRange(l.start, l.minutes)})${teacherName ? ` · ${teacherName}` : ""} · ${l.state}`}
                                className={`absolute top-[4px] bottom-[4px] z-10 rounded-[10px] text-white px-1.5 flex flex-col items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.28)] transition-all hover:scale-[1.02] hover:z-20 overflow-hidden ${barClass}`}
                              >
                                <span className="text-[12px] sm:text-[13px] font-semibold leading-tight truncate max-w-full flex items-center gap-1">
                                  {l.conflict && (
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-200" />
                                  )}
                                  {labelText}
                                </span>
                                {widthPct >= 18 && (
                                  <span className="text-[10px] font-medium text-white/80 leading-tight truncate max-w-full">
                                    {learner
                                      ? fmtRange(l.start, l.minutes)
                                      : `${l.type} · ${l.state}`}
                                  </span>
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
