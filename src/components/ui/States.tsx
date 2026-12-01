import { AlertTriangle, Database, FlaskConical, RefreshCw, ServerCrash } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Misc";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { cn } from "@/utils/cn";

/** Persistent, honest banner when the workspace is running on local demo data. */
export function DemoModeBanner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/[0.08] dark:text-amber-200",
        className,
      )}
      role="status"
    >
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-semibold">Demo mode — nothing here is saved to a database</p>
        <p className="mt-0.5 text-[11.5px] leading-5 text-amber-800/80 dark:text-amber-200/70">
          Firebase is not configured, so Mindora is showing sample records. Changes reset on reload and no
          files are uploaded. Add your VITE_FIREBASE_* values to <code className="font-mono">.env</code> to use
          real accounts, Firestore and Cloud Storage.
        </p>
      </div>
      <Link
        to="/setup"
        className="shrink-0 rounded-lg border border-amber-300 bg-white/70 px-2.5 py-1 text-[11.5px] font-semibold text-amber-900 transition hover:bg-white dark:border-amber-500/30 dark:bg-transparent dark:text-amber-200"
      >
        Connect Firebase
      </Link>
    </div>
  );
}

export function PageLoader({ label = "Loading your workspace" }: { label?: string }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="rounded-xl2 border border-line bg-surface p-4 shadow-card">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-3 h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-xl2 border border-line bg-surface p-5 shadow-card xl:col-span-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 h-[240px] w-full" />
        </div>
        <div className="rounded-xl2 border border-line bg-surface p-5 shadow-card">
          <Skeleton className="h-4 w-32" />
          <div className="mt-4 space-y-3">
            {[0, 1, 2, 3, 4].map((index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="mx-auto max-w-xl">
      <div className="flex flex-col items-center px-6 py-10 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
          <ServerCrash className="h-5 w-5" />
        </span>
        <p className="mt-3 text-sm font-semibold text-ink-900">Could not load your workspace</p>
        <p className="mt-1 max-w-md text-[12.5px] leading-5 text-ink-500">{message}</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button size="sm" onClick={onRetry} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
            Try again
          </Button>
          <Link
            to="/setup"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-[13px] font-medium text-ink-700 transition hover:bg-surface-muted"
          >
            Setup help
          </Link>
        </div>
        <p className="mt-3 max-w-md text-[11px] leading-4 text-ink-400">
          If this is a new project, confirm that <code className="font-mono">firestore.rules</code>,{" "}
          <code className="font-mono">storage.rules</code> and <code className="font-mono">firestore.indexes.json</code>{" "}
          have been deployed to your Firebase project.
        </p>
      </div>
    </Card>
  );
}

/**
 * Wraps a page with the workspace's loading and error states.
 * Children only render once real data (or explicit demo data) exists.
 */
export function DataBoundary({ children }: { children: ReactNode }) {
  const { status, error, refresh, data } = useStudentOs();

  if (status === "loading" || (!data && status === "ready")) {
    return <PageLoader />;
  }

  if (status === "error") {
    return <ErrorState message={error ?? "Unknown error"} onRetry={() => void refresh()} />;
  }

  // Demo mode disabled and Firebase missing: explain how to connect it.
  if (status === "setup") {
    return <SetupNotice />;
  }

  return <>{children}</>;
}

export function SetupNotice() {
  return (
    <Card className="mx-auto max-w-2xl">
      <div className="p-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300">
          <Database className="h-5 w-5" />
        </span>
        <h1 className="mt-3 text-[18px] font-semibold text-ink-900">Connect Firebase to continue</h1>
        <p className="mt-1.5 text-[13px] leading-6 text-ink-500">
          Mindora needs a Firebase project for accounts, Firestore and Cloud Storage. Add these values to{" "}
          <code className="font-mono">.env</code>, then restart the dev server.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg bg-navy-900 p-4 text-[12px] leading-6 text-slate-200">
{`VITE_FIREBASE_API_KEY=<web-api-key>
VITE_FIREBASE_AUTH_DOMAIN=<project>.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=<project>
VITE_FIREBASE_STORAGE_BUCKET=<project>.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=<sender-id>
VITE_FIREBASE_APP_ID=<web-app-id>`}
        </pre>
        <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-5 text-ink-400">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Never put a service-account key in the frontend. Access is enforced by Firebase Security Rules.
        </p>
        <Link
          to="/setup"
          className="mt-4 inline-flex h-9 items-center rounded-lg bg-brand-500 px-3.5 text-[13px] font-semibold text-white transition hover:bg-brand-600"
        >
          Read the setup guide
        </Link>
      </div>
    </Card>
  );
}
