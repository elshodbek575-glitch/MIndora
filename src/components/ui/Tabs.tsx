import { cn } from "@/utils/cn";

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  variant?: "underline" | "pill";
  className?: string;
  ariaLabel?: string;
}

export function Tabs({ items, value, onChange, variant = "underline", className, ariaLabel }: TabsProps) {
  if (variant === "pill") {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel ?? "Tabs"}
        className={cn(
          "no-scrollbar inline-flex min-w-0 max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-line bg-surface-muted p-1",
          className,
        )}
      >
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => onChange(item.id)}
              className={cn(
                "whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium transition-all",
                active
                  ? "bg-surface text-ink-900 shadow-sm"
                  : "text-ink-500 hover:text-ink-900",
              )}
            >
              {item.label}
              {typeof item.count === "number" ? (
                <span
                  className={cn(
                    "ml-1.5 rounded px-1.5 py-0.5 text-[11px] tabular-nums",
                    active ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300" : "bg-slate-200/70 text-ink-500 dark:bg-white/10",
                  )}
                >
                  {item.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel ?? "Tabs"}
      className={cn("no-scrollbar flex gap-1 overflow-x-auto border-b border-line", className)}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              "relative -mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors",
              active
                ? "border-brand-500 text-brand-600 dark:text-brand-300"
                : "border-transparent text-ink-500 hover:border-line-strong hover:text-ink-900",
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] tabular-nums text-ink-500 dark:bg-white/10">
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
