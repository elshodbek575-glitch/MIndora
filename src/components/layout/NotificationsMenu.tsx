import { Bell, CalendarClock, CheckCheck, GraduationCap, Info, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dropdown, DropdownHeader } from "@/components/ui/Dropdown";
import { useStudentOs } from "@/providers/StudentOsProvider";
import type { NotificationKind } from "@/types";
import { cn } from "@/utils/cn";

const kindIcon: Record<NotificationKind, typeof Bell> = {
  deadline: CalendarClock,
  grade: GraduationCap,
  goal: Target,
  system: Info,
};

const kindTone: Record<NotificationKind, string> = {
  deadline: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  grade: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  goal: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300",
  system: "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300",
};

export function NotificationsMenu() {
  const { notifications, markNotificationRead, markAllNotificationsRead, clearNotifications } = useStudentOs();
  const navigate = useNavigate();
  const unread = notifications.filter((item) => !item.read).length;

  return (
    <Dropdown
      label="Notifications"
      className="shrink-0"
      trigger={({ toggle, open }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
          aria-expanded={open}
          className={cn(
            "relative flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-ink-500 transition hover:bg-surface-muted hover:text-ink-900",
            open && "border-line bg-surface",
          )}
        >
          <Bell className="h-4.5 w-4.5" />
          {unread > 0 ? (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[9.5px] font-bold text-white ring-2 ring-canvas">
              {unread}
            </span>
          ) : null}
        </button>
      )}
    >
      <div className="w-[320px]">
        <DropdownHeader title="Notifications" detail={unread ? `${unread} unread updates` : "You are all caught up"} />
        <div className="scrollbar-thin max-h-[320px] overflow-y-auto py-1">
          {notifications.length === 0 ? (
            <p className="px-3 py-8 text-center text-[13px] text-ink-500">No notifications right now.</p>
          ) : (
            notifications.map((item) => {
              const Icon = kindIcon[item.kind];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(item.id);
                    if (item.kind === "deadline") navigate("/exams");
                    if (item.kind === "grade") navigate("/academics");
                    if (item.kind === "goal") navigate("/goals");
                  }}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-surface-muted",
                    !item.read && "bg-brand-50/40 dark:bg-brand-500/5",
                  )}
                >
                  <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md", kindTone[item.kind])}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[12.5px] font-semibold text-ink-900">{item.title}</span>
                      {!item.read ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" /> : null}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] leading-4 text-ink-500">{item.body}</span>
                    <span className="mt-1 block text-[10.5px] font-medium uppercase tracking-wide text-ink-400">
                      {item.time}
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11.5px] font-medium text-ink-500 transition hover:bg-surface-muted hover:text-ink-900"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
          <button
            type="button"
            onClick={clearNotifications}
            className="rounded-md px-2 py-1.5 text-[11.5px] font-medium text-ink-500 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
          >
            Clear
          </button>
        </div>
      </div>
    </Dropdown>
  );
}
