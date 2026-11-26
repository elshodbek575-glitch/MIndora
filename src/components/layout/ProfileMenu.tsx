import { ChevronDown, LogOut, Moon, Settings, Sun, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Avatar } from "@/components/ui/Misc";
import { Dropdown, DropdownDivider, DropdownHeader } from "@/components/ui/Dropdown";
import { useAuth } from "@/providers/AuthProvider";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useTheme } from "@/providers/ThemeProvider";
import { useToast } from "@/providers/ToastProvider";

export function ProfileMenu() {
  const { profile, mode } = useStudentOs();
  const { signOut } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    if (mode === "demo") {
      toast("Demo mode has no account to sign out of.", "info");
      return;
    }
    try {
      await signOut();
      navigate("/auth");
    } catch (cause) {
      toast(cause instanceof Error ? cause.message : "Could not sign out.", "error");
    }
  };

  return (
    <Dropdown
      label="Student account"
      trigger={({ toggle, open }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-label="Open student profile menu"
          className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-1.5 transition hover:bg-surface-muted"
        >
          <Avatar name={profile?.name ?? "Student"} size="sm" />
          <span className="hidden min-w-0 text-left xl:block">
            <span className="block truncate text-[12.5px] font-semibold leading-4 text-ink-900">
              {profile?.name ?? "Student"}
            </span>
            <span className="block truncate text-[10.5px] leading-3.5 text-ink-400">
              {profile?.gradeLevel || profile?.program || "Student"}
            </span>
          </span>
          <ChevronDown className="hidden h-3.5 w-3.5 text-ink-400 xl:block" />
        </button>
      )}
    >
      <div className="flex items-center gap-2.5 px-2.5 py-2">
        <Avatar name={profile?.name ?? "Student"} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-ink-900">{profile?.name ?? "Student"}</p>
          <p className="truncate text-[11.5px] text-ink-400">{profile?.email || "No email"}</p>
          <p className="mt-1 inline-flex items-center rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
            {profile?.program || "Student"}
          </p>
        </div>
      </div>
      <DropdownDivider />
      <DropdownHeader title="Account" />
      <div className="pt-1">
        {[
          { label: "Profile details", icon: UserRound, to: "/settings" },
          { label: "Settings & privacy", icon: Settings, to: "/settings" },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={() => navigate(option.to)}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink-700 transition hover:bg-surface-muted"
          >
            <option.icon className="h-4 w-4 text-ink-400" />
            {option.label}
          </button>
        ))}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink-700 transition hover:bg-surface-muted"
        >
          {resolvedTheme === "dark" ? (
            <Sun className="h-4 w-4 text-ink-400" />
          ) : (
            <Moon className="h-4 w-4 text-ink-400" />
          )}
          Switch to {resolvedTheme === "dark" ? "light" : "dark"} mode
        </button>
      </div>
      <DropdownDivider />
      <button
        type="button"
        onClick={() => void handleSignOut()}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    </Dropdown>
  );
}
