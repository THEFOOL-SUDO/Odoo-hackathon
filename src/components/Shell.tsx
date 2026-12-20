import { type ReactNode, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Bell,
  CalendarClock,
  CarFront,
  CheckCircle2,
  ClipboardList,
  FileText,
  IdCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  X,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";
import { initials } from "./ui";

const tabIcons: Record<string, LucideIcon> = {
  Overview: LayoutDashboard,
  Enquiries: ClipboardList,
  People: Users,
  Schedule: CalendarClock,
  Fleet: CarFront,
  Progress: TrendingUp,
  Licence: IdCard,
  Documents: FileText,
  Billing: Wallet,
  Guardians: ShieldCheck,
  Reports: BarChart3,
  Inbox: Bell,
};

const tabSubtitles: Record<string, string> = {
  Overview: "Your live snapshot and today’s schedule",
  Enquiries: "Leads, trial bookings, and enrolment approvals",
  People: "Learners, instructors, staff, and linked guardians",
  Schedule: "Live resource timeline across cars, scooters & sessions",
  Fleet: "Vehicles, maintenance status, compliance & running costs",
  Progress: "Skill ratings, credits, simulator progress & theory quizzes",
  Licence: "Learner licence verification and confirmed RTO tests",
  Documents: "KYC files, OCR extraction, and signed enrolments",
  Billing: "GST invoices, collections, receipts & refunds",
  Guardians: "Consent-controlled read-only family sharing links",
  Reports: "Collections, conversions, payroll hours & fleet economics",
  Inbox: "Notifications, WhatsApp preferences & delivery status",
};

export function Shell({
  brand,
  demo,
  userName,
  userRole,
  tabs,
  page,
  onPage,
  search,
  onSearch,
  msg,
  onClearMsg,
  onLogout,
  children,
}: {
  brand: ReactNode;
  demo: boolean;
  userName: string;
  userRole: string;
  tabs: string[];
  page: string;
  onPage: (tab: string) => void;
  search: string;
  onSearch: (v: string) => void;
  msg: string;
  onClearMsg: () => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isError =
    /denied|unavailable|failed|error|required|exceeds|under 2|sign in|pending|select another|already/i.test(
      msg,
    ) && !/saved|downloaded|awaiting payment/i.test(msg);

  const sidebarContent = (onAfterSelect?: () => void) => (
    <div className="flex flex-col h-full bg-[#11141c] text-white border-r border-white/[0.08]">
      <div className="px-5 pt-6 pb-5 flex items-center justify-between gap-2 shrink-0">
        {brand}
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Role & profile card */}
      <div className="mx-4 mb-4 p-3 rounded-2xl bg-white/[0.05] border border-white/[0.07] flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#bdff32] text-[#14171f] font-extrabold text-sm inline-flex items-center justify-center shrink-0">
          {initials(userName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-white truncate">
            {userName}
          </div>
          <div className="text-[11px] font-semibold text-[#bdff32] tracking-wide uppercase">
            {userRole}
          </div>
        </div>
      </div>

      {/* Primary navigation — preserves semantic <nav> button selectors */}
      <nav
        aria-label="Portal navigation"
        className="flex-1 overflow-y-auto sidebar-scroll px-3 space-y-1 pb-4"
      >
        {tabs.map((t) => {
          const Icon = tabIcons[t] || LayoutDashboard;
          const active = page === t;
          return (
            <button
              key={t}
              type="button"
              className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-bold text-left transition-colors ${
                active
                  ? "text-[#14171f]"
                  : "text-[#b6bccb] hover:text-white hover:bg-white/[0.06]"
              }`}
              onClick={() => {
                onPage(t);
                onAfterSelect?.();
              }}
            >
              {active && (
                <motion.span
                  layoutId="portalActiveTab"
                  transition={{ type: "spring", damping: 28, stiffness: 360 }}
                  className="absolute inset-0 rounded-xl bg-[#bdff32] shadow-[0_6px_18px_rgba(189,255,50,0.22)]"
                />
              )}
              <Icon className="w-[18px] h-[18px] relative z-10 shrink-0" />
              <span className="relative z-10 truncate">{t}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom footer */}
      <div className="p-4 border-t border-white/[0.07] space-y-3 shrink-0">
        {demo && (
          <div className="px-3 py-2 rounded-xl bg-amber-400/12 border border-amber-400/25 text-amber-200 text-[11px] font-semibold leading-snug">
            Demo · Sample data only
          </div>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-white text-sm font-bold border border-white/[0.08]"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="portal min-h-dvh flex bg-[#efefea] text-[#14171f]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-dvh">
        {sidebarContent()}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 320 }}
              className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-2xl"
            >
              {sidebarContent(() => setMobileOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main workspace column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-[#efefea]/90 backdrop-blur-md border-b border-black/[0.07] px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden w-10 h-10 rounded-xl bg-[#14171f] text-white inline-flex items-center justify-center shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#14171f] leading-tight truncate">
                  {page}
                </h2>
                <p className="text-xs sm:text-[13px] text-[#5a616d] truncate hidden sm:block">
                  {tabSubtitles[page] || ""}
                </p>
              </div>
            </div>

            <div className="relative w-full sm:w-[280px]">
              <Search className="w-4 h-4 text-[#6d7482] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Search this view"
                aria-label="Search this view"
                value={search}
                onChange={(e) => onSearch(e.target.value)}
                className="w-full pl-10 pr-8 py-2.5 rounded-full bg-white border border-black/[0.09] text-sm text-[#14171f] placeholder:text-[#7c8391] focus:outline-none focus:border-[#14171f] focus:ring-2 focus:ring-[#bdff32]/60 shadow-[0_2px_8px_rgba(20,23,31,0.03)]"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => onSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-black/10 hover:bg-black/20 inline-flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <motion.section
            key={page}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="max-w-[1440px] mx-auto space-y-6"
          >
            {children}
          </motion.section>
        </main>
      </div>

      {/* Floating toast notification */}
      <AnimatePresence>
        {msg && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            role="status"
            className={`fixed bottom-5 right-5 z-50 max-w-sm flex items-start gap-2.5 px-4 py-3 rounded-2xl shadow-2xl border text-sm font-semibold ${
              isError
                ? "bg-[#2b1718] text-rose-100 border-rose-500/40"
                : "bg-[#14171f] text-white border-[#bdff32]/40"
            }`}
          >
            {isError ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#bdff32] shrink-0 mt-0.5" />
            )}
            <span className="leading-snug flex-1">{msg}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={onClearMsg}
              className="text-white/60 hover:text-white ml-1 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
