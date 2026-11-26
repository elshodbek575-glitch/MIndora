import { ChevronsLeft, ChevronsRight, Flame, GraduationCap, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { navSections } from "@/data/navigation";
import { cn } from "@/utils/cn";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5 px-4 py-4", collapsed && "justify-center px-0")}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-500 text-white shadow-[0_6px_16px_-6px_rgba(79,70,229,0.9)]">
        <GraduationCap className="h-5 w-5" aria-hidden="true" />
      </span>
      {!collapsed ? (
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-5 tracking-[-0.01em] text-white">
            StudentOS
          </p>
          <p className="whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.1em] text-slate-500">
            Academic OS
          </p>
        </div>
      ) : null}
    </div>
  );
}

function NavList({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <nav
      className={cn("scrollbar-thin flex-1 overflow-y-auto overflow-x-hidden pb-4", collapsed ? "px-2" : "px-3")}
      aria-label="Primary"
    >
      {navSections.map((section, index) => (
        <div key={section.group} className={cn(index > 0 && "mt-5")}>
          {collapsed ? (
            <div className="mx-auto mb-2 h-px w-7 bg-white/10" aria-hidden="true" />
          ) : (
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              {section.group}
            </p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === "/"}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        "group relative flex items-center rounded-lg py-2 text-[13px] font-medium transition-all duration-150",
                        collapsed ? "justify-center px-0" : "gap-2.5 px-2.5",
                        isActive
                          ? "bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                          : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100",
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            "absolute left-0 top-1/2 h-4.5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-400 transition-opacity",
                            isActive ? "opacity-100" : "opacity-0",
                          )}
                          aria-hidden="true"
                        />
                        <Icon
                          className={cn(
                            "h-4.5 w-4.5 shrink-0 transition-colors",
                            isActive ? "text-brand-300" : "text-slate-500 group-hover:text-slate-300",
                          )}
                          aria-hidden="true"
                        />
                        {!collapsed ? (
                          <>
                            <span className="min-w-0 flex-1 truncate">{item.label}</span>
                            {item.badge ? (
                              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-slate-300">
                                {item.badge}
                              </span>
                            ) : null}
                          </>
                        ) : item.badge ? (
                          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand-400" />
                        ) : null}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function StreakCard({ collapsed }: { collapsed: boolean }) {
  if (collapsed) {
    return (
      <div className="mx-2 mb-4 flex justify-center">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.06] text-amber-300"
          title="12-day study streak"
        >
          <Flame className="h-4 w-4" />
        </span>
      </div>
    );
  }
  return (
    <div className="mx-3 mb-4 rounded-xl border border-white/[0.07] bg-white/[0.04] p-3.5">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-400/15 text-amber-300">
          <Flame className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="text-[12.5px] font-semibold text-white">12-day streak</p>
      </div>
      <p className="mt-2 text-[11.5px] leading-4 text-slate-400">
        You are 3 days from your longest study streak.
      </p>
      <div className="mt-2.5 flex gap-1" aria-hidden="true">
        {[1, 1, 0.55, 0.3, 0.3, 0.55, 0.2].map((opacity, index) => (
          <span
            key={index}
            className="h-1 flex-1 rounded-full bg-brand-400"
            style={{ opacity: opacity + 0.15 }}
          />
        ))}
      </div>
    </div>
  );
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden shrink-0 flex-col bg-navy-900 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex",
          collapsed ? "w-[76px]" : "w-[258px]",
        )}
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] pr-2">
          <Brand collapsed={collapsed} />
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-white/10 hover:text-white lg:flex"
          >
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          </button>
        </div>
        <NavList collapsed={collapsed} />
        <StreakCard collapsed={collapsed} />
      </aside>

      {/* Mobile drawer */}
      <div
        className={cn(
          "fixed inset-0 z-[60] lg:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!mobileOpen}
      >
        <div
          className={cn(
            "absolute inset-0 bg-navy-950/50 backdrop-blur-[2px] transition-opacity duration-250",
            mobileOpen ? "opacity-100" : "opacity-0",
          )}
          onClick={onCloseMobile}
        />
        <aside
          className={cn(
            "absolute inset-y-0 left-0 flex w-[278px] max-w-[86vw] flex-col bg-navy-900 shadow-pop transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
          aria-label="Mobile navigation"
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] pr-2">
            <Brand collapsed={false} />
            <button
              type="button"
              onClick={onCloseMobile}
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
          <NavList collapsed={false} onNavigate={onCloseMobile} />
          <StreakCard collapsed={false} />
        </aside>
      </div>
    </>
  );
}
