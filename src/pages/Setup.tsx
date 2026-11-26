import { CheckCircle2, Database, HardDrive, KeyRound, ShieldCheck, Terminal } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/Misc";
import { isSupabaseConfigured, supabaseConfig } from "@/lib/supabase";

const steps = [
  {
    icon: KeyRound,
    title: "1. Add environment variables",
    body: "Copy .env.example to .env and paste your project URL and anon/publishable key from Supabase → Project Settings → API. Restart the dev server afterwards.",
    code: "VITE_SUPABASE_URL=https://<project>.supabase.co\nVITE_SUPABASE_ANON_KEY=<anon-or-publishable-key>",
  },
  {
    icon: Terminal,
    title: "2. Apply the migrations",
    body: "Run the SQL files in supabase/migrations in order, either with the Supabase CLI or by pasting them into the SQL editor.",
    code: "supabase link --project-ref <ref>\nsupabase db push",
  },
  {
    icon: Database,
    title: "3. Create the tables and policies",
    body: "The migrations create all 19 tables, updated_at triggers, goal progress triggers, RLS policies and the new-user bootstrap trigger. Do not skip 0002_rls_policies.sql — without it every table is closed.",
    code: "20261126000100_initial_schema.sql\n20261126000200_rls_policies.sql\n20261126000300_storage.sql",
  },
  {
    icon: HardDrive,
    title: "4. Storage",
    body: "The storage migration creates four buckets: notebooks (private), certificates (private), avatars (public) and portfolio (public). Paths are always {user_id}/… and policies enforce that prefix.",
    code: "notebooks · certificates · avatars · portfolio",
  },
  {
    icon: ShieldCheck,
    title: "5. Auth settings",
    body: "Enable Email provider. For local testing you can turn off “Confirm email”; for production keep it on and set your Site URL plus redirect URLs to the deployed origin.",
    code: "Authentication → Providers → Email\nAuthentication → URL Configuration",
  },
];

export function SetupPage() {
  return (
    <>
      <PageHeader
        eyebrow="Backend setup"
        title="Connect your Supabase project"
        description="StudentOS is designed to run on Supabase. Until credentials are present the app stays in a clearly labelled demo mode and never pretends to save data."
        actions={
          <Badge tone={isSupabaseConfigured ? "success" : "warning"} className="normal-case tracking-normal">
            {isSupabaseConfigured ? "Configured" : "Not configured"}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {steps.map((step) => (
            <Card key={step.title}>
              <div className="flex items-start gap-3 p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300">
                  <step.icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-ink-900">{step.title}</p>
                  <p className="mt-1 text-[12.5px] leading-5 text-ink-500">{step.body}</p>
                  <pre className="mt-2.5 overflow-x-auto rounded-lg bg-navy-900 px-3 py-2.5 text-[11.5px] leading-5 text-slate-200">
                    {step.code}
                  </pre>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Current configuration" description="Read at build time from Vite env vars." />
            <div className="space-y-3 p-5 text-[12px]">
              <div className="flex items-start justify-between gap-3">
                <span className="text-ink-400">Project URL</span>
                <span className="max-w-[60%] truncate text-right font-medium text-ink-800">
                  {supabaseConfig.url || "Not set"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-ink-400">Anon key</span>
                <span className="font-medium text-ink-800">
                  {supabaseConfig.key ? `Present (${supabaseConfig.key.slice(0, 6)}…)` : "Not set"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-ink-400">Status</span>
                <span className={isSupabaseConfigured ? "font-medium text-emerald-600" : "font-medium text-amber-600"}>
                  {isSupabaseConfigured ? "Ready" : supabaseConfig.issue}
                </span>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Security notes" description="What protects your data." />
            <ul className="space-y-2.5 p-5 text-[12px] leading-5 text-ink-600">
              {[
                "RLS is enabled on every table; policies compare auth.uid() with the row owner.",
                "The browser only ever receives the anon key. Never put a service-role key in .env.",
                "Storage paths are prefixed with the user id and enforced by bucket policies.",
                "Notebook and certificate files are private and opened with short-lived signed URLs.",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  {item}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="bg-surface-muted">
            <div className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Documentation</p>
              <p className="mt-2 text-[12.5px] leading-5 text-ink-600">
                Full instructions live in SUPABASE_SETUP.md, DATABASE_SCHEMA.md, BACKEND_ARCHITECTURE.md and
                ENVIRONMENT_VARIABLES.md at the project root.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
