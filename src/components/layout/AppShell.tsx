import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { MailWarning } from "lucide-react";
import { DataBoundary, DemoModeBanner } from "@/components/ui/States";
import { useAuth } from "@/providers/AuthProvider";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/utils/cn";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { mode } = useStudentOs();
  const { configured, emailVerified, refreshVerification } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="app-canvas min-h-screen">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((current) => !current)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div
        className={cn(
          "flex min-h-screen min-w-0 flex-col transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[258px]",
        )}
      >
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pb-14 pt-6 sm:px-6 lg:px-8">
          {mode === "demo" ? <DemoModeBanner className="mb-4" /> : null}
          {configured && !emailVerified ? (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-[12px] text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/[0.08] dark:text-amber-200">
              <MailWarning className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p className="flex-1 leading-5">
                Your email is not confirmed yet. Verify it to secure your account and enable password recovery.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const verified = await refreshVerification();
                  toast(
                    verified
                      ? "Email verified. Thanks!"
                      : "Still unverified — open the link in your inbox first.",
                    verified ? "success" : "error",
                  );
                }}
                className="shrink-0 font-semibold underline-offset-2 hover:underline"
              >
                I've verified
              </button>
              <Link to="/settings" className="shrink-0 font-semibold underline-offset-2 hover:underline">
                Resend
              </Link>
            </div>
          ) : null}
          <div key={pathname} className="animate-fade-up">
            <DataBoundary>
              <Outlet />
            </DataBoundary>
          </div>
          <footer className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-line pt-4 text-[11.5px] text-ink-400 sm:flex-row sm:items-center">
            <p>
              Mindora v0.2 · {mode === "firebase" ? "Firebase workspace" : "Demo workspace (not saved)"}
            </p>
            <p>
              {mode === "firebase"
                ? "Private records protected by Firebase Security Rules"
                : "Connect Firebase in Setup to save real data"}
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
