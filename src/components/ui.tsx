import { type MouseEvent, type ReactNode, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, type LucideIcon } from "lucide-react";

export type Row = Record<string, any>;

export const initials = (s = "") =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "?";

const badgeStyles: Record<string, string> = {
  Booked: "bg-blue-500/12 text-blue-700 border-blue-500/25",
  Completed: "bg-emerald-500/12 text-emerald-700 border-emerald-500/25",
  Passed: "bg-emerald-500/12 text-emerald-700 border-emerald-500/25",
  "Sharing active": "bg-emerald-500/12 text-emerald-700 border-emerald-500/25",
  Active: "bg-emerald-500/12 text-emerald-700 border-emerald-500/25",
  Available: "bg-emerald-500/12 text-emerald-700 border-emerald-500/25",
  Converted: "bg-emerald-500/12 text-emerald-700 border-emerald-500/25",
  Pending: "bg-amber-500/14 text-amber-800 border-amber-500/30",
  "Pending approval": "bg-amber-500/14 text-amber-800 border-amber-500/30",
  "Trial requested": "bg-amber-500/14 text-amber-800 border-amber-500/30",
  "Trial completed": "bg-indigo-500/12 text-indigo-700 border-indigo-500/25",
  Contacted: "bg-sky-500/12 text-sky-700 border-sky-500/25",
  New: "bg-lime-400/30 text-[#14171f] border-lime-500/40",
  Cancelled: "bg-rose-500/12 text-rose-700 border-rose-500/25",
  Failed: "bg-rose-500/12 text-rose-700 border-rose-500/25",
  Revoked: "bg-rose-500/12 text-rose-700 border-rose-500/25",
  Inactive: "bg-slate-500/12 text-slate-600 border-slate-400/25",
  Closed: "bg-slate-500/12 text-slate-600 border-slate-400/25",
  Unavailable: "bg-[#b55b56]/15 text-[#8f3f3a] border-[#b55b56]/30",
  "Under maintenance": "bg-[#b55b56]/15 text-[#8f3f3a] border-[#b55b56]/30",
  Conflict: "bg-rose-500/14 text-rose-700 border-rose-500/30",
  Car: "bg-blue-500/12 text-blue-700 border-blue-500/25",
  Scooter: "bg-teal-500/12 text-teal-800 border-teal-500/25",
  RTO: "bg-indigo-500/12 text-indigo-700 border-indigo-500/25",
  Theory: "bg-violet-500/12 text-violet-700 border-violet-500/25",
  Simulator: "bg-cyan-500/12 text-cyan-800 border-cyan-500/25",
  Trial: "bg-lime-400/30 text-[#14171f] border-lime-600/30",
  Practical: "bg-slate-500/10 text-slate-700 border-slate-400/25",
  Extra: "bg-fuchsia-500/12 text-fuchsia-700 border-fuchsia-500/25",
};

export function StatusBadge({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  const tone =
    badgeStyles[label] || "bg-slate-500/10 text-slate-700 border-slate-400/20";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide border whitespace-nowrap ${tone} ${className}`}
    >
      {label}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  accent = "bg-[#14171f] text-[#bdff32]",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon: LucideIcon;
  accent?: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-black/[0.06] shadow-[0_2px_10px_rgba(20,23,31,0.03)] hover:shadow-[0_10px_24px_rgba(20,23,31,0.07)] hover:-translate-y-0.5 transition-all flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#5a616d]">
          {label}
        </span>
        <span
          className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${accent}`}
        >
          <Icon className="w-[18px] h-[18px]" />
        </span>
      </div>
      <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#14171f] tabular leading-none">
        {value}
      </div>
      {sub && <div className="text-xs font-medium text-[#5a616d]">{sub}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="bg-white/70 border border-dashed border-black/15 rounded-2xl px-6 py-12 text-center flex flex-col items-center gap-3">
      <span className="w-12 h-12 rounded-2xl bg-[#14171f]/5 text-[#14171f]/60 inline-flex items-center justify-center">
        <Icon className="w-6 h-6" />
      </span>
      <h4 className="text-base font-bold text-[#14171f]">{title}</h4>
      {description && (
        <p className="text-sm text-[#5a616d] max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={`bg-white rounded-2xl p-5 border border-black/[0.06] shadow-[0_2px_10px_rgba(20,23,31,0.03)] ${className}`}
    >
      {children}
    </article>
  );
}

export function ActionModal({
  open,
  title,
  subtitle,
  wide = false,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      className={`fg-dialog ${wide ? "fg-dialog-wide" : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="flex items-center justify-between gap-4 px-6 py-4 bg-white border-b border-black/[0.07]">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-[#14171f] truncate">{title}</h3>
          {subtitle && (
            <p className="text-xs text-[#5a616d] mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="w-9 h-9 rounded-full bg-[#efefea] hover:bg-[#14171f] hover:text-white text-[#14171f] inline-flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="fg-dialog-body">{children}</div>
    </dialog>
  );
}

export function SlideOverDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#070b14]/55 backdrop-blur-[3px]"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className="relative z-10 w-full max-w-[460px] h-full bg-[#f6f6f1] text-[#14171f] shadow-2xl flex flex-col border-l border-black/10"
          >
            <div className="flex items-center justify-between gap-3 px-6 py-4 bg-white border-b border-black/[0.08] shrink-0">
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-[#14171f] truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-xs text-[#5a616d] mt-0.5 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-[#efefea] hover:bg-[#14171f] hover:text-white text-[#14171f] inline-flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {children}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Field({
  name,
  title,
  type = "text",
  defaultValue = "",
  required = true,
  placeholder,
}: {
  name: string;
  title: string;
  type?: string;
  defaultValue?: any;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="fg-label space-y-1.5">
      <span>{title}</span>
      <input
        className="fg-input"
        name={name}
        type={type}
        required={required}
        step={type === "number" ? ".01" : undefined}
        defaultValue={defaultValue}
        placeholder={placeholder}
      />
    </label>
  );
}

export function SelectField({
  name,
  title,
  items,
  optional = false,
  defaultValue,
}: {
  name: string;
  title: string;
  items: any[];
  optional?: boolean;
  defaultValue?: any;
}) {
  return (
    <label className="fg-label space-y-1.5">
      <span>{title}</span>
      <select
        className="fg-input"
        name={name}
        required={!optional}
        defaultValue={defaultValue ?? (optional ? "" : undefined)}
      >
        {optional && <option value="">Automatic</option>}
        {items.map((i) => (
          <option key={i.id ?? i} value={i.id ?? i}>
            {i.label ?? i.name ?? i}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckboxField({
  name,
  title,
  defaultChecked = false,
  required = false,
}: {
  name?: string;
  title: string;
  defaultChecked?: boolean;
  required?: boolean;
}) {
  return (
    <label className="flex items-center gap-2.5 text-sm font-semibold text-[#272c36] cursor-pointer py-1">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        required={required}
        className="w-4 h-4 rounded accent-[#14171f]"
      />
      <span>{title}</span>
    </label>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#bdff32] hover:bg-[#d2ff70] text-[#14171f] text-sm font-bold shadow-[0_4px_14px_rgba(189,255,50,0.25)] whitespace-nowrap ${className}`}
    >
      {children}
    </button>
  );
}

export function DarkButton({
  children,
  onClick,
  type = "button",
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#14171f] hover:bg-[#232836] text-white text-sm font-bold whitespace-nowrap ${className}`}
    >
      {children}
    </button>
  );
}

export function SoftButton({
  children,
  onClick,
  type = "button",
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-[#e6e7e1] hover:bg-[#d7d9d1] text-[#14171f] text-xs font-bold whitespace-nowrap ${className}`}
    >
      {children}
    </button>
  );
}

export function DangerButton({
  children,
  onClick,
  type = "button",
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-500/12 hover:bg-rose-500/20 text-rose-700 border border-rose-500/25 text-xs font-bold whitespace-nowrap ${className}`}
    >
      {children}
    </button>
  );
}
