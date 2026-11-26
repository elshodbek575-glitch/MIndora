import { FlaskConical, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/utils/cn";
import { initials } from "@/utils/format";
import { Badge } from "./Badge";

export function Avatar({
  name,
  size = "md",
  className,
  tone = "#4F46E5",
}: {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  tone?: string;
}) {
  const sizes = {
    sm: "h-7 w-7 text-[10px]",
    md: "h-9 w-9 text-[12px]",
    lg: "h-11 w-11 text-sm",
    xl: "h-16 w-16 text-lg",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white/70 dark:ring-white/10",
        sizes[size],
        className,
      )}
      style={{ background: `linear-gradient(135deg, ${tone} 0%, #1e293b 130%)` }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 animate-fade-up">
          {eyebrow ? (
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-500">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink-900 sm:text-[26px]">
            {title}
          </h1>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-[13.5px] leading-6 text-ink-500">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

export function StatTile({
  label,
  value,
  suffix,
  hint,
  icon: Icon,
  trend,
  tone = "brand",
  loading = false,
}: {
  label: string;
  value: string | number;
  suffix?: string;
  hint?: string;
  icon?: LucideIcon;
  trend?: { value: number; label?: string };
  tone?: "brand" | "success" | "warning" | "info" | "neutral";
  loading?: boolean;
}) {
  const tones = {
    brand: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300",
    success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
    warning: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
    info: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
    neutral: "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300",
  };

  return (
    <div className="group rounded-xl2 border border-line bg-surface p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] font-medium uppercase tracking-[0.05em] text-ink-500">{label}</p>
        {Icon ? (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", tones[tone])}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-7 w-20" />
      ) : (
        <p className="mt-2 text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink-900">
          {value}
          {suffix ? <span className="ml-0.5 text-sm font-medium text-ink-400">{suffix}</span> : null}
        </p>
      )}
      <div className="mt-2.5 flex items-center gap-2">
        {trend ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
              trend.value >= 0
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
            )}
          >
            {trend.value >= 0 ? "▲" : "▼"} {Math.abs(trend.value).toFixed(1)}
            {trend.label ? <span className="ml-0.5 font-normal opacity-80">{trend.label}</span> : null}
          </span>
        ) : null}
        {hint ? <span className="truncate text-[12px] text-ink-400">{hint}</span> : null}
      </div>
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
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface-muted text-ink-400">
        <Icon className="h-5 w-5" />
      </span>
      <p className="text-sm font-semibold text-ink-900">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-[13px] leading-5 text-ink-500">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md bg-slate-100 dark:bg-white/10",
        "after:absolute after:inset-0 after:-translate-x-full after:animate-[shimmer_1.6s_infinite] after:bg-gradient-to-r after:from-transparent after:via-white/60 after:to-transparent dark:after:via-white/10",
        className,
      )}
      style={style}
      aria-hidden="true"
    />
  );
}

export function DemoBadge({ label = "Demo data" }: { label?: string }) {
  return (
    <Badge tone="outline" className="gap-1 normal-case tracking-normal text-ink-400">
      <FlaskConical className="h-3 w-3" aria-hidden="true" />
      {label}
    </Badge>
  );
}
