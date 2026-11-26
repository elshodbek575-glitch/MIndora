import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/providers/AuthProvider";
import { Skeleton } from "@/components/ui/Misc";

/**
 * Protects every workspace route.
 * When Supabase is not configured the app runs in explicit demo mode, so the
 * gate is skipped rather than showing a broken login screen.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { configured, loading, session } = useAuth();
  const location = useLocation();

  if (!configured) return <>{children}</>;

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-[15px] font-bold text-white">
            S
          </span>
          <div>
            <p className="text-[15px] font-semibold leading-tight text-ink-900">StudentOS</p>
            <p className="text-[10.5px] uppercase tracking-[0.12em] text-ink-400">Restoring session</p>
          </div>
        </div>
        <div className="mt-2 w-56 space-y-2">
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-2 w-3/4" />
        </div>
        <span className="sr-only">Checking your session…</span>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
