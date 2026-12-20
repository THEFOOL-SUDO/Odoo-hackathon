import { useState } from "react";
import {
  Bike,
  CalendarPlus,
  CarFront,
  ClipboardList,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  UserPlus,
  Users,
  Wrench,
} from "lucide-react";
import { money } from "../../catalog.mjs";
import {
  Card,
  DangerButton,
  DarkButton,
  EmptyState,
  KpiCard,
  PrimaryButton,
  SoftButton,
  StatusBadge,
  initials,
  type Row,
} from "../ui";

export function EnquiriesTab({
  leads,
  query,
  busy,
  onNewEnquiry,
  onBookTrial,
  onUpdateTrial,
  onApproveInvite,
}: {
  leads: Row[];
  query: string;
  busy: boolean;
  onNewEnquiry: () => void;
  onBookTrial: (lead: Row) => void;
  onUpdateTrial: (lead: Row) => void;
  onApproveInvite: (lead: Row) => void;
}) {
  const [stageFilter, setStageFilter] = useState("All");
  const stages = [
    "All",
    "New",
    "Contacted",
    "Trial requested",
    "Trial completed",
    "Closed",
  ];
  const filtered = leads.filter((l) => {
    const matchesStage = stageFilter === "All" || l.stage === stageFilter;
    const matchesQuery =
      !query || JSON.stringify(l).toLowerCase().includes(query.toLowerCase());
    return matchesStage && matchesQuery;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {stages.map((s) => {
            const count =
              s === "All"
                ? leads.length
                : leads.filter((l) => l.stage === s).length;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStageFilter(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                  stageFilter === s
                    ? "bg-[#14171f] text-white border-[#14171f]"
                    : "bg-white text-[#4a515d] border-black/[0.08] hover:border-black/25"
                }`}
              >
                {s} <span className="opacity-60 tabular ml-0.5">{count}</span>
              </button>
            );
          })}
        </div>

        <PrimaryButton onClick={onNewEnquiry}>
          <Plus className="w-4 h-4" />
          New enquiry
        </PrimaryButton>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No matching enquiries"
          description="Try another stage filter or create a new walk-in or phone enquiry."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((l) => (
            <Card key={l.id} className="flex flex-col gap-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#14171f] text-[#bdff32] font-bold text-sm inline-flex items-center justify-center shrink-0">
                    {initials(l.name)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#14171f] truncate">
                      {l.name}
                    </h3>
                    <div className="text-xs font-semibold text-[#5a616d] truncate">
                      {l.course} · {l.source}
                    </div>
                  </div>
                </div>
                <StatusBadge label={l.student ? "Converted" : l.stage} />
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-[#5a616d]">
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" />
                  {l.phone}
                </span>
                <span className="inline-flex items-center gap-1 truncate">
                  <Mail className="w-3.5 h-3.5" />
                  {l.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {l.pickup}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-[#efefea] text-[#14171f]">
                  Preferred: {l.requested}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#efefea] text-[#14171f]">
                  Instructor: {l.preference}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-lg ${
                    l.licence
                      ? "bg-emerald-500/12 text-emerald-700"
                      : "bg-amber-500/12 text-amber-800"
                  }`}
                >
                  {l.licence ? "Has learner licence" : "Licence pending"}
                </span>
              </div>

              {(l.note || l.follow) && (
                <div className="text-xs text-[#4a515d] bg-[#f8f8f5] border border-black/[0.05] rounded-xl p-3">
                  {l.note} {l.follow ? `· Follow up ${l.follow}` : ""}
                </div>
              )}

              {!l.student && (
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-black/[0.06]">
                  <DarkButton
                    className="text-xs py-2 px-3.5"
                    onClick={() => onBookTrial(l)}
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Book trial
                  </DarkButton>
                  <SoftButton onClick={() => onUpdateTrial(l)}>
                    Update trial
                  </SoftButton>
                  <PrimaryButton
                    disabled={busy}
                    className="text-xs py-2 px-3.5"
                    onClick={() => onApproveInvite(l)}
                  >
                    Approve enrolment and invite
                  </PrimaryButton>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function PeopleTab({
  owner,
  people,
  query,
  busy,
  onInviteRole,
  onResend,
  onToggleActive,
  onUpdateShift,
  onToggleOffline,
  onLinkGuardian,
}: {
  owner: boolean;
  people: Row[];
  query: string;
  busy: boolean;
  onInviteRole: (role: string) => void;
  onResend: (p: Row) => void;
  onToggleActive: (p: Row) => void;
  onUpdateShift: (p: Row) => void;
  onToggleOffline: (p: Row) => void;
  onLinkGuardian: (p: Row) => void;
}) {
  const [roleFilter, setRoleFilter] = useState("All");
  const roles = ["All", "Learner", "Instructor", "Admin", "Guardian", "Owner"];
  const inviteRoles = owner
    ? ["Admin", "Instructor", "Guardian"]
    : ["Instructor", "Guardian"];

  const filtered = people.filter((p) => {
    const okRole = roleFilter === "All" || p.role === roleFilter;
    const okQuery =
      !query || JSON.stringify(p).toLowerCase().includes(query.toLowerCase());
    return okRole && okQuery;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {roles.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                roleFilter === r
                  ? "bg-[#14171f] text-white border-[#14171f]"
                  : "bg-white text-[#4a515d] border-black/[0.08] hover:border-black/25"
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {inviteRoles.map((role) => (
            <PrimaryButton
              key={role}
              className="text-xs py-2 px-3.5"
              onClick={() => onInviteRole(role)}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Invite {role}
            </PrimaryButton>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching people"
          description="Try another role filter or search term."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <Card key={p.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl font-bold text-sm inline-flex items-center justify-center shrink-0 ${
                      p.active
                        ? "bg-[#14171f] text-[#bdff32]"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {initials(p.name)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#14171f] truncate">
                      {p.name}
                    </h3>
                    <div className="text-xs font-semibold text-[#5a616d]">
                      {p.role}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge label={p.active ? "Active" : "Inactive"} />
                  {p.offline && <StatusBadge label="Unavailable" />}
                </div>
              </div>

              <div className="text-xs text-[#5a616d] space-y-1">
                {p.email && <div className="truncate">{p.email}</div>}
                {p.phone && <div className="tabular">{p.phone}</div>}
                {(p.course || p.pickup || p.expiry) && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {p.course && (
                      <span className="px-2 py-0.5 rounded-md bg-[#efefea] text-[#14171f] font-semibold">
                        {p.course}
                      </span>
                    )}
                    {p.pickup && (
                      <span className="px-2 py-0.5 rounded-md bg-[#efefea] text-[#14171f] font-semibold">
                        {p.pickup}
                      </span>
                    )}
                    {p.expiry && (
                      <span className="px-2 py-0.5 rounded-md bg-[#efefea] text-[#14171f] font-semibold tabular">
                        Exp {p.expiry}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 mt-auto border-t border-black/[0.06]">
                {p.invite && (
                  <SoftButton disabled={busy} onClick={() => onResend(p)}>
                    Resend invitation
                  </SoftButton>
                )}
                {owner &&
                  p.role !== "Owner" &&
                  (p.active ? (
                    <DangerButton
                      disabled={busy}
                      onClick={() => onToggleActive(p)}
                    >
                      Deactivate
                    </DangerButton>
                  ) : (
                    <SoftButton
                      disabled={busy}
                      onClick={() => onToggleActive(p)}
                    >
                      Restore
                    </SoftButton>
                  ))}
                {p.role === "Instructor" && (
                  <>
                    <SoftButton onClick={() => onUpdateShift(p)}>
                      Update shift
                    </SoftButton>
                    <SoftButton
                      disabled={busy}
                      onClick={() => onToggleOffline(p)}
                    >
                      {p.offline ? "Return to work" : "Mark absent"}
                    </SoftButton>
                  </>
                )}
                {p.role === "Guardian" && (
                  <SoftButton onClick={() => onLinkGuardian(p)}>
                    Verify and link
                  </SoftButton>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function FleetTab({
  staff,
  fleet,
  costs,
  query,
  busy,
  name,
  onAddVehicle,
  onEditVehicle,
  onRecordExpense,
  onToggleOffline,
}: {
  staff: boolean;
  fleet: Row[];
  costs: Row[];
  query: string;
  busy: boolean;
  name: (id: string) => string;
  onAddVehicle: () => void;
  onEditVehicle: (v: Row) => void;
  onRecordExpense: (v: Row) => void;
  onToggleOffline: (v: Row) => void;
}) {
  const filteredFleet = fleet.filter(
    (v) => !query || JSON.stringify(v).toLowerCase().includes(query.toLowerCase()),
  );
  const filteredCosts = costs.filter(
    (c) =>
      !query ||
      JSON.stringify([c, name(c.car)]).toLowerCase().includes(query.toLowerCase()),
  );
  const totalCost = costs.reduce((s, c) => s + (c.amount || 0), 0);
  const offlineCount = fleet.filter((v) => v.offline).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total fleet"
          value={fleet.length}
          sub={`${fleet.filter((v) => v.kind === "Car").length} cars · ${fleet.filter((v) => v.kind === "Scooter").length} scooters`}
          icon={CarFront}
        />
        <KpiCard
          label="Cars"
          value={fleet.filter((v) => v.kind === "Car").length}
          icon={CarFront}
          accent="bg-[#3b82d6]/15 text-[#2262ae]"
        />
        <KpiCard
          label="Scooters"
          value={fleet.filter((v) => v.kind === "Scooter").length}
          icon={Bike}
          accent="bg-[#1e8a7d]/15 text-[#176b61]"
        />
        {staff ? (
          <KpiCard
            label="Logged costs"
            value={money(totalCost)}
            sub={offlineCount ? `${offlineCount} offline` : "All operational"}
            icon={IndianRupee}
            accent="bg-[#b55b56]/15 text-[#8f3f3a]"
          />
        ) : (
          <KpiCard
            label="Unavailable"
            value={offlineCount}
            sub="Under maintenance"
            icon={Wrench}
            accent="bg-[#b55b56]/15 text-[#8f3f3a]"
          />
        )}
      </div>

      {staff && (
        <div className="flex justify-end">
          <PrimaryButton onClick={onAddVehicle}>
            <Plus className="w-4 h-4" />
            Add vehicle
          </PrimaryButton>
        </div>
      )}

      {filteredFleet.length === 0 ? (
        <EmptyState
          icon={CarFront}
          title="No matching vehicles"
          description="Try clearing your search filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredFleet.map((v) => {
            const Icon = v.kind === "Scooter" ? Bike : CarFront;
            return (
              <Card key={v.id} className="flex flex-col gap-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-11 h-11 rounded-xl inline-flex items-center justify-center shrink-0 ${
                        v.offline
                          ? "bg-[#b55b56]/15 text-[#b55b56]"
                          : v.kind === "Scooter"
                            ? "bg-[#1e8a7d]/15 text-[#1e8a7d]"
                            : "bg-[#3b82d6]/15 text-[#3b82d6]"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[#14171f]">
                        {v.name}
                      </h3>
                      <StatusBadge label={v.kind} />
                    </div>
                  </div>
                  <StatusBadge
                    label={v.offline ? "Under maintenance" : "Available"}
                  />
                </div>

                {staff && (
                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#f7f7f3] rounded-xl p-3 border border-black/[0.05]">
                    <div>
                      <div className="text-[#5a616d] font-semibold">
                        Insurance
                      </div>
                      <div className="font-bold text-[#14171f] tabular mt-0.5">
                        {v.insurance || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#5a616d] font-semibold">
                        Next service
                      </div>
                      <div className="font-bold text-[#14171f] tabular mt-0.5">
                        {v.service || "—"}
                      </div>
                    </div>
                    {v.papers && (
                      <div className="col-span-2 pt-1 border-t border-black/[0.06] text-[#4a515d] truncate">
                        {v.papers}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1 mt-auto">
                  {staff && (
                    <>
                      <SoftButton onClick={() => onEditVehicle(v)}>
                        Update papers
                      </SoftButton>
                      <DarkButton
                        className="text-xs py-2 px-3.5"
                        onClick={() => onRecordExpense(v)}
                      >
                        Record expense
                      </DarkButton>
                    </>
                  )}
                  {(staff || !v.offline) &&
                    (v.offline ? (
                      <PrimaryButton
                        disabled={busy}
                        className="text-xs py-2 px-3.5"
                        onClick={() => onToggleOffline(v)}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore vehicle
                      </PrimaryButton>
                    ) : (
                      <DangerButton
                        disabled={busy}
                        onClick={() => onToggleOffline(v)}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        Report breakdown
                      </DangerButton>
                    ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {staff && filteredCosts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#14171f]">
            Expense log
          </h3>
          <div className="bg-white rounded-2xl border border-black/[0.06] overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[620px]">
              <thead className="bg-[#f6f6f1] border-b border-black/[0.07] text-[11px] font-bold uppercase tracking-wider text-[#5a616d]">
                <tr>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {filteredCosts.map((c) => (
                  <tr key={c.id} className="hover:bg-[#fafaf6]">
                    <td className="px-4 py-3 font-bold text-[#14171f]">
                      {name(c.car)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={c.type} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5a616d] tabular">
                      {c.when}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4a515d]">
                      {c.note} {c.driver ? `· ${c.driver}` : ""}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#14171f] tabular">
                      {money(c.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
