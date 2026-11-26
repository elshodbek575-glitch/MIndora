import { Compass, LayoutDashboard } from "lucide-react";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-ink-400">
          <Compass className="h-6 w-6" />
        </span>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-500">404</p>
        <h1 className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-ink-900">This page does not exist</h1>
        <p className="mt-2 text-[13px] leading-6 text-ink-500">
          The link may be outdated. Head back to your overview to continue where you left off.
        </p>
        <div className="mt-5 flex justify-center">
          <Link
            to="/"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-brand-600"
          >
            <LayoutDashboard className="h-4 w-4" /> Back to overview
          </Link>
        </div>
      </div>
    </div>
  );
}
