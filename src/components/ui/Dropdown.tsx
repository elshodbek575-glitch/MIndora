import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface DropdownOption {
  id: string;
  label: string;
  icon?: ReactNode;
  description?: string;
  tone?: "default" | "danger";
  onSelect: () => void;
}

interface DropdownProps {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  options?: DropdownOption[];
  children?: ReactNode;
  align?: "left" | "right";
  className?: string;
  label?: string;
}

export function Dropdown({ trigger, options, children, align = "right", className, label }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent | TouchEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("touchstart", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("touchstart", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {trigger({ open, toggle: () => setOpen((current) => !current) })}
      {open ? (
        <div
          role="menu"
          aria-label={label ?? "Menu"}
          className={cn(
            "absolute top-[calc(100%+8px)] z-50 w-64 origin-top overflow-hidden rounded-xl border border-line bg-surface p-1.5 shadow-pop animate-scale-in",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {children}
          {options?.map((option, index) => (
            <button
              key={option.id}
              role="menuitem"
              type="button"
              onClick={() => {
                option.onSelect();
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors",
                option.tone === "danger"
                  ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                  : "text-ink-700 hover:bg-surface-muted",
                index > 0 && option.tone === "danger" && "mt-1 border-t border-line pt-2.5",
              )}
            >
              {option.icon ? <span className="mt-0.5 shrink-0">{option.icon}</span> : null}
              <span className="min-w-0">
                <span className="block font-medium">{option.label}</span>
                {option.description ? (
                  <span className="mt-0.5 block text-[12px] leading-4 text-ink-400">
                    {option.description}
                  </span>
                ) : null}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function DropdownHeader({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="border-b border-line px-2.5 pb-2 pt-1">
      <p className="text-[13px] font-semibold text-ink-900">{title}</p>
      {detail ? <p className="mt-0.5 text-[12px] text-ink-400">{detail}</p> : null}
    </div>
  );
}

export function DropdownDivider() {
  return <div className="my-1 h-px bg-line" role="separator" />;
}
