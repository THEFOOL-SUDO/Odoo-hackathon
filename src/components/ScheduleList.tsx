import {
  AlertTriangle,
  CalendarDays,
  CarFront,
  Clock,
  MapPin,
  User,
} from "lucide-react";
import { EmptyState, StatusBadge, type Row } from "./ui";

export function ScheduleList({
  items,
  name,
  onSelectLesson,
  emptyTitle = "No sessions found",
  emptyDescription = "Try a different date, filter, or search term.",
}: {
  items: Row[];
  name: (id: string) => string;
  onSelectLesson: (lesson: Row) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (!items.length) {
    return (
      <EmptyState
        icon={CalendarDays}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((l) => {
        const [datePart, timePart] = l.start.split("T");
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => onSelectLesson(l)}
            className="w-full text-left bg-white hover:bg-[#fafaf6] border border-black/[0.06] hover:border-black/20 rounded-2xl p-4 shadow-[0_2px_8px_rgba(20,23,31,0.03)] hover:shadow-[0_8px_20px_rgba(20,23,31,0.06)] transition-all flex flex-col sm:flex-row sm:items-center gap-4"
          >
            {/* Time chip */}
            <div className="flex sm:flex-col items-center sm:items-start gap-2 sm:gap-0.5 shrink-0 sm:w-[104px] bg-[#14171f] text-white rounded-xl px-3.5 py-2.5 tabular">
              <span className="text-sm font-bold text-[#bdff32]">
                {timePart}
              </span>
              <span className="text-[11px] font-medium text-white/75">
                {datePart}
              </span>
            </div>

            {/* Session details */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold text-[#14171f] truncate">
                  {name(l.student)}
                </span>
                <StatusBadge label={l.type} />
                <StatusBadge label={l.state} />
                {l.conflict && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/12 text-rose-700 border border-rose-500/25 text-[11px] font-bold">
                    <AlertTriangle className="w-3 h-3" />
                    Needs a car
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#5a616d]">
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  {name(l.teacher)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CarFront className="w-3.5 h-3.5" />
                  {name(l.car)}
                </span>
                <span className="inline-flex items-center gap-1 tabular">
                  <Clock className="w-3.5 h-3.5" />
                  {l.minutes} min
                </span>
                {l.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {l.location}
                  </span>
                )}
                {l.reference && (
                  <span className="font-mono text-[11px] bg-[#efefea] px-2 py-0.5 rounded-md">
                    {l.reference}
                  </span>
                )}
              </div>
            </div>

            <span className="text-xs font-bold text-[#14171f] bg-[#efefea] px-3 py-1.5 rounded-full shrink-0 self-start sm:self-center">
              Details →
            </span>
          </button>
        );
      })}
    </div>
  );
}
