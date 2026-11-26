import { Menu, Moon, Search, Sun } from "lucide-react";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { findNavItem } from "@/data/navigation";
import { Modal } from "@/components/ui/Modal";
import { useTheme } from "@/providers/ThemeProvider";
import { cn } from "@/utils/cn";
import { GlobalSearch } from "./GlobalSearch";
import { NotificationsMenu } from "./NotificationsMenu";
import { ProfileMenu } from "./ProfileMenu";

export function Topbar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { pathname } = useLocation();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const current = findNavItem(pathname);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-500 transition hover:bg-surface-muted hover:text-ink-900 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden min-w-0 sm:block">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-400">
            {current?.group ?? "Workspace"}
          </p>
          <p className="truncate text-[13.5px] font-semibold leading-5 text-ink-900">
            {current?.label ?? "Overview"}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <GlobalSearch className="hidden w-[230px] md:block lg:w-[280px] xl:w-[330px]" />
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-500 transition hover:bg-surface-muted hover:text-ink-900 md:hidden"
          >
            <Search className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-500 transition hover:bg-surface-muted hover:text-ink-900"
          >
            {resolvedTheme === "dark" ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          <NotificationsMenu />

          <span className={cn("mx-1 hidden h-6 w-px bg-line sm:block")} aria-hidden="true" />
          <ProfileMenu />
        </div>
      </div>

      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title="Search StudentOS" size="sm">
        <GlobalSearch autoFocus onNavigate={() => setSearchOpen(false)} />
        <p className="mt-3 text-[12px] text-ink-400">
          Search across your sections, subjects and demo actions. Full-text search arrives with the backend in
          Step 2.
        </p>
      </Modal>
    </header>
  );
}
