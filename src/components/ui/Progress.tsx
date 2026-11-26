import { cn } from "@/utils/cn";
import { clamp } from "@/utils/format";

type ProgressTone = "brand" | "success" | "warning" | "danger" | "ink";

const toneClasses: Record<ProgressTone, string> = {
  brand: "bg-brand-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
  ink: "bg-navy-800 dark:bg-slate-300",
};

export function Progress({
  value,
  tone = "brand",
  size = "md",
  className,
  label,
  showValue = false,
}: {
  value: number;
  tone?: ProgressTone;
  size?: "sm" | "md";
  className?: string;
  label?: string;
  showValue?: boolean;
}) {
  const safe = clamp(value);
  return (
    <div className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between gap-3 text-[12px]">
          <span className="font-medium text-ink-500">{label}</span>
          {showValue ? <span className="font-semibold tabular-nums text-ink-800">{safe}%</span> : null}
        </div>
      )}
      <div
        className={cn(
          "w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10",
          size === "sm" ? "h-1.5" : "h-2",
        )}
        role="progressbar"
        aria-valuenow={safe}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progress"}
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-700 ease-out", toneClasses[tone])}
          style={{ width: `${safe}%` }}
        />
      </div>
    </div>
  );
}
