import {
  Award,
  Download,
  FileText,
  IdCard,
  PenTool,
  ShieldCheck,
  Star,
  TrendingUp,
  Upload,
  UserCheck,
} from "lucide-react";
import { day, remaining } from "../../catalog.mjs";
import { ScheduleList } from "../ScheduleList";
import {
  Card,
  DarkButton,
  DangerButton,
  EmptyState,
  PrimaryButton,
  SoftButton,
  StatusBadge,
  initials,
  type Row,
} from "../ui";

export function ProgressTab({
  db,
  me,
  pupils,
  lessons,
  progress,
  quizzes,
  query,
  name,
  onStartQuiz,
}: {
  db: Row;
  me: Row;
  pupils: Row[];
  lessons: Row[];
  progress: Row[];
  quizzes: Row[];
  query: string;
  name: (id: string) => string;
  onStartQuiz: () => void;
}) {
  const staff = me.role === "Owner" || me.role === "Admin";
  const student = me.role === "Learner";
  const teacher = me.role === "Instructor";
  const guardian = me.role === "Guardian";

  const match = (r: Row) =>
    !query ||
    JSON.stringify([r, name(r.student)])
      .toLowerCase()
      .includes(query.toLowerCase());

  return (
    <div className="space-y-6">
      {(student || staff) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pupils.filter(match).map((p) => {
            const creditsLeft = remaining(db, p);
            const totalCredits = p.credits || 0;
            const usedPct = totalCredits
              ? Math.min(100, Math.round(((totalCredits - creditsLeft) / totalCredits) * 100))
              : 0;
            const simDone = lessons.filter(
              (l) =>
                l.student === p.id &&
                l.state === "Completed" &&
                l.type === "Simulator",
            ).length;
            const theoryDone = lessons.some(
              (l) =>
                l.student === p.id &&
                l.state === "Completed" &&
                l.type === "Theory",
            );
            return (
              <Card key={p.id} className="space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#14171f] text-[#bdff32] font-bold text-sm inline-flex items-center justify-center shrink-0">
                      {initials(p.name)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#14171f]">
                        {p.name}
                      </h3>
                      <div className="text-xs font-semibold text-[#5a616d]">
                        {p.course}
                      </div>
                    </div>
                  </div>
                  <StatusBadge
                    label={theoryDone ? "Completed" : "Pending"}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-[#4a515d] mb-1.5">
                    <span>Practical progress</span>
                    <span className="tabular">{creditsLeft} credits free</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#e6e7e1] overflow-hidden">
                    <div
                      style={{ width: `${usedPct}%` }}
                      className="h-full rounded-full bg-[#14171f] transition-all"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="px-2.5 py-1 rounded-lg bg-[#efefea] text-[#14171f] tabular">
                    {simDone} simulator complete
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-lg ${
                      theoryDone
                        ? "bg-emerald-500/12 text-emerald-700"
                        : "bg-amber-500/12 text-amber-800"
                    }`}
                  >
                    {theoryDone ? "Theory complete" : "Theory pending"}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {student && (
        <div className="rounded-2xl bg-[#14171f] text-white p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#bdff32] text-[#14171f] inline-flex items-center justify-center">
              <Award className="w-5 h-5" />
            </span>
            <div>
              <h4 className="text-base font-bold">Road signs practice test</h4>
              <p className="text-xs text-white/65">
                5 quick questions to check your RTO readiness.
              </p>
            </div>
          </div>
          <PrimaryButton onClick={onStartQuiz}>Practice test</PrimaryButton>
        </div>
      )}

      {!guardian && !teacher && quizzes.filter(match).length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#14171f]">Quiz scores</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {quizzes.filter(match).map((r) => (
              <Card
                key={r.id}
                className="flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-bold text-[#14171f]">
                    {name(r.student)}
                  </div>
                  <div className="text-xs font-semibold text-[#5a616d]">
                    {r.score >= 4 ? "Ready for review" : "Keep practising"}
                  </div>
                </div>
                <span
                  className={`px-3 py-1.5 rounded-xl text-sm font-extrabold tabular ${
                    r.score >= 4
                      ? "bg-emerald-500/15 text-emerald-800"
                      : "bg-amber-500/15 text-amber-800"
                  }`}
                >
                  {r.score}/5
                </span>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-base font-bold text-[#14171f]">
          Skill feedback log
        </h3>
        {progress.filter(match).length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="No skill evaluations yet"
            description="Completed lessons with ratings and instructor feedback will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {progress.filter(match).map((r) => (
              <Card key={r.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-base font-bold text-[#14171f]">
                      {name(r.student)} · {r.skill}
                    </h4>
                    <div className="text-xs font-medium text-[#5a616d] tabular">
                      {day(r.created)} · {r.attendance}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#14171f] text-[#bdff32] text-xs font-bold tabular">
                    <Star className="w-3 h-3 fill-current" />
                    {r.score}/5
                  </span>
                </div>
                <p className="text-sm text-[#4a515d] leading-relaxed">
                  {r.feedback}
                </p>
                {r.internal && (
                  <div className="text-xs bg-amber-50 border border-amber-200/80 text-amber-900 rounded-xl px-3 py-2">
                    <b>Private note:</b> {r.internal}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      {teacher && pupils.filter(match).length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#14171f]">
            Assigned learners
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pupils.filter(match).map((r) => (
              <Card key={r.id} className="space-y-1">
                <div className="text-sm font-bold text-[#14171f]">{r.name}</div>
                <div className="text-xs text-[#5a616d] tabular">
                  {r.phone || "—"}
                </div>
                <div className="text-xs text-[#5a616d]">{r.pickup || "—"}</div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function LicenceTab({
  staff,
  student,
  pupils,
  lessons,
  config,
  query,
  name,
  onVerifyLicence,
  onRecordTest,
  onSelectLesson,
  onLeaveReview,
}: {
  staff: boolean;
  student: boolean;
  pupils: Row[];
  lessons: Row[];
  config: Row;
  query: string;
  name: (id: string) => string;
  onVerifyLicence: () => void;
  onRecordTest: () => void;
  onSelectLesson: (l: Row) => void;
  onLeaveReview: () => void;
}) {
  const rtoLessons = lessons.filter(
    (l) =>
      l.type === "RTO" &&
      (!query ||
        JSON.stringify([l, name(l.student), name(l.car)])
          .toLowerCase()
          .includes(query.toLowerCase())),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {staff && (
          <>
            <SoftButton onClick={onVerifyLicence}>
              <IdCard className="w-4 h-4" />
              Verify licence dates
            </SoftButton>
            <PrimaryButton onClick={onRecordTest}>
              Record confirmed test
            </PrimaryButton>
          </>
        )}
        {student && (
          <DarkButton onClick={onLeaveReview}>Leave a review</DarkButton>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pupils
          .filter(
            (p) =>
              !query ||
              JSON.stringify(p).toLowerCase().includes(query.toLowerCase()),
          )
          .map((p) => (
            <Card key={p.id} className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#14171f]/5 text-[#14171f] inline-flex items-center justify-center shrink-0">
                  <IdCard className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#14171f]">
                    {p.name}
                  </h3>
                  <p className="text-xs text-[#5a616d] mt-0.5 tabular">
                    {p.issued
                      ? `Eligible from ${day(Date.parse(p.issued) + config.wait * 86400000)} · Expires ${p.expires}`
                      : "Awaiting learner’s licence verification"}
                  </p>
                </div>
              </div>
              <StatusBadge label={p.issued ? "Active" : "Pending"} />
            </Card>
          ))}
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-bold text-[#14171f]">
          Confirmed RTO tests
        </h3>
        <ScheduleList
          items={rtoLessons}
          name={name}
          onSelectLesson={onSelectLesson}
          emptyTitle="No RTO tests recorded"
          emptyDescription="Confirmed licence test appointments will show here."
        />
      </div>
    </div>
  );
}

export function DocumentsTab({
  student,
  files,
  query,
  busy,
  name,
  onUpload,
  onSign,
  onDownload,
}: {
  student: boolean;
  files: Row[];
  query: string;
  busy: boolean;
  name: (id: string) => string;
  onUpload: () => void;
  onSign: () => void;
  onDownload: (f: Row) => void;
}) {
  const filtered = files.filter(
    (f) =>
      !query ||
      JSON.stringify([f, name(f.student)])
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <PrimaryButton onClick={onUpload}>
          <Upload className="w-4 h-4" />
          Upload document
        </PrimaryButton>
        {student && (
          <DarkButton onClick={onSign}>
            <PenTool className="w-4 h-4" />
            Sign enrolment
          </DarkButton>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents uploaded"
          description="Upload identity, address, licence proofs, or sign your enrolment agreement."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((f) => (
            <Card key={f.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-blue-500/12 text-blue-700 inline-flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-[#14171f] truncate">
                      {f.label}
                    </h4>
                    <div className="text-xs text-[#5a616d] truncate">
                      {name(f.student)}
                    </div>
                  </div>
                </div>
              </div>
              {f.notes && (
                <p className="text-xs text-[#4a515d] bg-[#f7f7f3] rounded-xl p-3 line-clamp-3">
                  {f.notes}
                </p>
              )}
              <div className="pt-1 mt-auto">
                <SoftButton disabled={busy} onClick={() => onDownload(f)}>
                  <Download className="w-3.5 h-3.5" />
                  Download
                </SoftButton>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function GuardiansTab({
  me,
  links,
  query,
  busy,
  name,
  onApprove,
  onRevoke,
}: {
  me: Row;
  links: Row[];
  query: string;
  busy: boolean;
  name: (id: string) => string;
  onApprove: (l: Row) => void;
  onRevoke: (l: Row) => void;
}) {
  const student = me.role === "Learner";
  const guardian = me.role === "Guardian";
  const filtered = links.filter(
    (l) =>
      !query ||
      JSON.stringify([l, name(l.student), name(l.guardian)])
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  if (filtered.length === 0) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="No guardian links yet"
        description="Verified family sharing links appear here once created by the school office."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {filtered.map((l) => {
        const status = l.revoked
          ? "Revoked"
          : l.consent && l.accepted
            ? "Sharing active"
            : "Pending approval";
        return (
          <Card key={l.id} className="space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-700 inline-flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#14171f]">
                    {name(l.student)} + {name(l.guardian)}
                  </h3>
                  <p className="text-xs text-[#5a616d] mt-0.5">
                    Read-only attendance, progress & shared feedback
                  </p>
                </div>
              </div>
              <StatusBadge label={status} />
            </div>

            {!l.revoked && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-black/[0.06]">
                {((student && !l.consent) || (guardian && !l.accepted)) && (
                  <PrimaryButton
                    disabled={busy}
                    className="text-xs py-2 px-3.5"
                    onClick={() => onApprove(l)}
                  >
                    {guardian ? "Accept invitation" : "Approve sharing"}
                  </PrimaryButton>
                )}
                {!guardian && (
                  <DangerButton disabled={busy} onClick={() => onRevoke(l)}>
                    Revoke access
                  </DangerButton>
                )}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
