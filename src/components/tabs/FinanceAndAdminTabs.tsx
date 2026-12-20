import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Bell,
  CarFront,
  CheckCircle2,
  Download,
  IndianRupee,
  Plus,
  Printer,
  Settings,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { day, due, ist, money } from "../../catalog.mjs";
import {
  Card,
  DarkButton,
  EmptyState,
  KpiCard,
  PrimaryButton,
  SoftButton,
  StatusBadge,
  type Row,
} from "../ui";

export function BillingTab({
  db,
  owner,
  staff,
  invoices,
  payments,
  conflicts,
  query,
  name,
  onIssueInvoice,
  onPay,
  onRefund,
}: {
  db: Row;
  owner: boolean;
  staff: boolean;
  invoices: Row[];
  payments: Row[];
  conflicts?: Row[];
  query: string;
  name: (id: string) => string;
  onIssueInvoice: () => void;
  onPay: (invoice: Row) => void;
  onRefund: (payment: Row) => void;
}) {
  const filtered = invoices.filter(
    (b) =>
      !query ||
      JSON.stringify([b, name(b.student)])
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      {staff &&
        conflicts?.map((o) => (
          <div
            key={o.id}
            className="flex items-center gap-3 p-4 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-rose-800 text-sm font-semibold"
          >
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>
              Payment reconciliation required · {o.capture} · {money(o.amount)}
            </span>
          </div>
        ))}

      {staff && (
        <div className="flex justify-end">
          <PrimaryButton onClick={onIssueInvoice}>
            <Plus className="w-4 h-4" />
            Issue invoice
          </PrimaryButton>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No invoices yet"
          description="Issued GST invoices and payment receipts will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const balance = due(db, b);
            const paid = Math.max(0, b.amount - balance);
            const paidPct = b.amount
              ? Math.min(100, Math.round((paid / b.amount) * 100))
              : 100;
            const receipts = payments.filter((p) => p.invoice === b.id);

            return (
              <Card key={b.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-[#14171f]">
                        {name(b.student)} · {b.title}
                      </h3>
                      <StatusBadge
                        label={balance <= 0 ? "Completed" : "Pending"}
                      />
                    </div>
                    <p
                      className="text-xs font-medium text-[#5a616d] tabular"
                      title={b.id}
                    >
                      FirstGear · {day(b.created)} · #{String(b.id).slice(0, 8)}
                      {b.gstin ? ` · GSTIN ${b.gstin}` : ""}
                    </p>
                  </div>

                  <div className="text-left sm:text-right tabular">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#5a616d]">
                      Total / Due
                    </div>
                    <div className="text-xl font-extrabold text-[#14171f]">
                      {money(b.amount)}
                      <span
                        className={`text-sm font-bold ml-2 ${
                          balance > 0 ? "text-amber-700" : "text-emerald-700"
                        }`}
                      >
                        {balance > 0 ? `Due ${money(balance)}` : "Paid"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Breakdown grid */}
                <div className="grid grid-cols-3 gap-2 text-xs bg-[#f7f7f3] rounded-xl p-3 border border-black/[0.05] tabular">
                  <div>
                    <div className="text-[#5a616d] font-semibold">
                      School fee
                    </div>
                    <div className="font-bold text-[#14171f] mt-0.5">
                      {money(b.amount - b.gov - b.gst)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5a616d] font-semibold">
                      GST {b.rate}%
                    </div>
                    <div className="font-bold text-[#14171f] mt-0.5">
                      {money(b.gst)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5a616d] font-semibold">
                      Government
                    </div>
                    <div className="font-bold text-[#14171f] mt-0.5">
                      {money(b.gov)}
                    </div>
                  </div>
                </div>

                {/* Payment progress bar */}
                <div className="h-2 rounded-full bg-[#e6e7e1] overflow-hidden">
                  <div
                    style={{ width: `${paidPct}%` }}
                    className={`h-full rounded-full transition-all ${
                      balance <= 0 ? "bg-emerald-500" : "bg-[#14171f]"
                    }`}
                  />
                </div>

                {/* Receipts */}
                {receipts.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5a616d]">
                      Receipts
                    </div>
                    {receipts.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white border border-black/[0.06] rounded-xl px-3.5 py-2.5 tabular"
                      >
                        <span className="font-semibold text-[#14171f]">
                          Receipt {p.ref} · {day(p.created)} · {p.method} ·{" "}
                          <b>{money(p.amount)}</b>
                        </span>
                        {owner && p.amount > 0 && (
                          <SoftButton
                            className="no-print py-1 px-2.5 text-[11px]"
                            onClick={() => onRefund(p)}
                          >
                            Refund
                          </SoftButton>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/[0.06] no-print">
                  {balance > 0 && (
                    <PrimaryButton
                      className="text-xs py-2 px-4"
                      onClick={() => onPay(b)}
                    >
                      {staff ? "Record cash" : "Pay online"}
                    </PrimaryButton>
                  )}
                  <SoftButton
                    onClick={(e) => {
                      const a = (e.currentTarget as HTMLElement).closest(
                        "article",
                      )!;
                      a.classList.add("print");
                      window.print();
                      a.classList.remove("print");
                    }}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print invoice
                  </SoftButton>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ReportsTab({
  range,
  onRangeChange,
  earned,
  fleetCost,
  reportRows,
  chart,
  pupils,
  lessons,
  leads,
  teachers,
  fleet,
  costs,
  reviews,
  config,
  recent,
  total,
  name,
  onOpenSettings,
}: {
  range: number;
  onRangeChange: (n: number) => void;
  earned: number;
  fleetCost: number;
  reportRows: (string | number)[][];
  chart: { name: string; INR: number }[];
  pupils: Row[];
  lessons: Row[];
  leads: Row[];
  teachers: Row[];
  fleet: Row[];
  costs: Row[];
  reviews: Row[];
  config: Row;
  recent: (r: Row) => boolean;
  total: (list: Row[]) => number;
  name: (id: string) => string;
  onOpenSettings: () => void;
}) {
  const converted = leads.filter((l) => recent(l) && l.student).length;
  const totalLeads = leads.filter(recent).length;
  const firstPassOverall = pupils.filter(
    (p) =>
      lessons
        .filter((l) => l.type === "RTO" && l.student === p.id)
        .sort((a, b) => a.start.localeCompare(b.start))[0]?.state === "Passed",
  ).length;

  const csvHref =
    "data:text/csv;charset=utf-8," +
    encodeURIComponent(
      "Metric,Value\n" +
        [...reportRows, ...chart.map((r) => [r.name, r.INR])]
          .map((r) => r.join(","))
          .join("\n"),
    );

  return (
    <div className="space-y-6">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full bg-[#e0e1da] border border-black/[0.06]">
          {[
            [1, "Today"],
            [7, "Last 7 days"],
            [30, "Last 30 days"],
          ].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => onRangeChange(Number(v))}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                range === v
                  ? "bg-[#14171f] text-white"
                  : "text-[#4a515d] hover:text-[#14171f]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            download="collections.csv"
            href={csvHref}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#fafaf6] border border-black/[0.1] text-[#14171f] text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            Download report
          </a>
          <DarkButton className="text-xs py-2 px-4" onClick={onOpenSettings}>
            <Settings className="w-3.5 h-3.5" />
            School settings
          </DarkButton>
        </div>
      </div>

      {/* Headline KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Net collections"
          value={money(earned)}
          sub={`Fleet spend ${money(fleetCost)}`}
          icon={IndianRupee}
          accent="bg-lime-400/35 text-[#14171f]"
        />
        <KpiCard
          label="Fleet costs"
          value={money(fleetCost)}
          sub="Fuel, service, repairs & fines"
          icon={CarFront}
          accent="bg-[#b55b56]/15 text-[#8f3f3a]"
        />
        <KpiCard
          label="Enquiry conversion"
          value={`${converted}/${totalLeads}`}
          sub={
            totalLeads
              ? `${Math.round((converted / totalLeads) * 100)}% converted`
              : "No enquiries in range"
          }
          icon={Users}
          accent="bg-blue-500/12 text-blue-700"
        />
        <KpiCard
          label="First test passes"
          value={firstPassOverall}
          sub="Overall learner first attempts"
          icon={TrendingUp}
          accent="bg-emerald-500/12 text-emerald-700"
        />
      </div>

      {/* Secondary metrics grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {reportRows.slice(1, 10).map(([key, value], i) => (
          <div
            key={String(key)}
            className="bg-white rounded-2xl p-4 border border-black/[0.06]"
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5a616d]">
              {key}
            </div>
            <div className="text-xl font-extrabold text-[#14171f] tabular mt-1.5">
              {i < 4 ? value : money(value)}
            </div>
          </div>
        ))}
      </div>

      {/* Revenue chart */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#14171f]">
            Collections by learner course
          </h3>
          <span className="text-xs font-semibold text-[#5a616d]">INR</span>
        </div>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chart}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(20,23,31,0.08)"
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: "#5a616d", fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#5a616d", fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(189,255,50,0.16)" }}
                contentStyle={{
                  background: "#14171f",
                  border: "none",
                  borderRadius: "14px",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "13px",
                }}
              />
              <Bar dataKey="INR" fill="#14171f" radius={[10, 10, 4, 4]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Instructor payout & Fleet cost tables side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <h3 className="text-base font-bold text-[#14171f]">
            Instructor hours & pay
          </h3>
          <div className="divide-y divide-black/[0.06]">
            {teachers.map((t) => {
              const hours =
                lessons
                  .filter(
                    (l) =>
                      l.teacher === t.id &&
                      l.state === "Completed" &&
                      recent({ created: Date.parse(l.start + "+05:30") }),
                  )
                  .reduce((s, l) => s + l.minutes, 0) / 60;
              return (
                <div
                  key={t.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-sm tabular"
                >
                  <span className="font-bold text-[#14171f]">{t.name}</span>
                  <span className="text-[#5a616d] font-semibold">
                    {hours.toFixed(1)} hrs ·{" "}
                    <b className="text-[#14171f]">
                      {money(hours * config.rate)}
                    </b>
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-base font-bold text-[#14171f]">
            Fleet costs & breakdowns
          </h3>
          <div className="divide-y divide-black/[0.06]">
            {fleet.map((v) => {
              const vCost = total(
                costs.filter((r) => r.car === v.id && recent(r)),
              );
              const breakdowns = costs.filter(
                (r) => r.car === v.id && recent(r) && r.type === "Breakdown",
              ).length;
              return (
                <div
                  key={v.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-sm tabular"
                >
                  <span className="font-bold text-[#14171f]">{v.name}</span>
                  <span className="text-[#5a616d] font-semibold">
                    {money(vCost)} · {breakdowns} breakdown
                    {breakdowns === 1 ? "" : "s"}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {reviews.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#14171f]">
            Learner reviews
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {reviews.map((v) => (
              <Card key={v.id} className="space-y-1">
                <div className="text-sm font-bold text-[#14171f]">
                  {name(v.student)}
                </div>
                <p className="text-sm text-[#4a515d]">{v.note}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function InboxTab({
  me,
  alerts,
  query,
  busy,
  onToggleOpt,
}: {
  me: Row;
  alerts: Row[];
  query: string;
  busy: boolean;
  onToggleOpt: () => void;
}) {
  const filtered = alerts
    .slice()
    .reverse()
    .filter(
      (r) => !query || JSON.stringify(r).toLowerCase().includes(query.toLowerCase()),
    );

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#14171f] text-white p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#bdff32] text-[#14171f] inline-flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </span>
          <div>
            <h4 className="text-base font-bold">WhatsApp updates</h4>
            <p className="text-xs text-white/65">
              {me.opt
                ? "Receiving lesson reminders and schedule updates on WhatsApp."
                : "Opt in to get instant lesson confirmations on WhatsApp."}
            </p>
          </div>
        </div>
        {me.opt ? (
          <SoftButton disabled={busy} onClick={onToggleOpt}>
            Stop WhatsApp updates
          </SoftButton>
        ) : (
          <PrimaryButton disabled={busy} onClick={onToggleOpt}>
            Enable WhatsApp updates
          </PrimaryButton>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="You’re all caught up"
          description="Notifications about lessons, invoices, and alerts will show here."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((r) => (
            <Card
              key={r.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                r.failed ? "border-rose-500/35 bg-rose-50/60" : ""
              }`}
            >
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-semibold text-[#14171f]">{r.text}</p>
                <div className="text-xs text-[#5a616d] tabular">
                  {ist(r.created).replace("T", " ")} IST
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <StatusBadge label={`Email: ${r.email}`} />
                <StatusBadge label={`WA: ${r.whatsapp}`} />
                {r.failed && <StatusBadge label="Conflict" />}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
