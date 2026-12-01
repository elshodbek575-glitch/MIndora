import { CheckCircle2, Cloud, Database, HardDrive, KeyRound, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/Misc";
import { firebaseConfigStatus, isFirebaseConfigured } from "@/lib/firebase";

const steps = [
  {
    icon: Cloud,
    title: "1. Create the Firebase project",
    body: "In the Firebase console create a project, then add a Web app (</> icon). Copy the firebaseConfig values into .env using the VITE_FIREBASE_* names. Restart the dev server afterwards.",
    code: "VITE_FIREBASE_API_KEY=…\nVITE_FIREBASE_AUTH_DOMAIN=<project>.firebaseapp.com\nVITE_FIREBASE_PROJECT_ID=<project>\nVITE_FIREBASE_STORAGE_BUCKET=<project>.appspot.com\nVITE_FIREBASE_MESSAGING_SENDER_ID=…\nVITE_FIREBASE_APP_ID=…",
  },
  {
    icon: KeyRound,
    title: "2. Enable Authentication",
    body: "Authentication → Sign-in method → enable Email/Password. Keep “Email link (passwordless)” off. Set the authorised domains and customise the verification/reset email templates.",
    code: "Authentication → Sign-in method → Email/Password: Enabled\nAuthentication → Settings → Authorized domains: localhost, <your-domain>",
  },
  {
    icon: Database,
    title: "3. Deploy Firestore + Security Rules",
    body: "Create the Cloud Firestore database in production mode (or use the emulator locally), then deploy the rules and composite indexes from this repository.",
    code: "firebase login\nfirebase use <project-id>\nfirebase deploy --only firestore",
  },
  {
    icon: HardDrive,
    title: "4. Deploy Storage rules and Cloud Functions",
    body: "Enable Storage, then deploy the storage rules and the Cloud Functions used for account deletion, notifications and AI requests.",
    code: "firebase deploy --only storage,functions\nfirebase functions:secrets:set OPENROUTER_API_KEY",
  },
  {
    icon: ShieldCheck,
    title: "5. App Check (recommended)",
    body: "Register a reCAPTCHA v3 site key in App Check, add VITE_FIREBASE_APP_CHECK_SITE_KEY, deploy the App Check enforcement for Firestore, Storage and Functions.",
    code: "VITE_FIREBASE_APP_CHECK_SITE_KEY=<recaptcha-v3-site-key>",
  },
];

export function SetupPage() {
  return (
    <>
      <PageHeader
        eyebrow="Backend setup"
        title="Connect your Firebase project"
        description="Mindora runs on Firebase Authentication, Cloud Firestore, Cloud Storage and Cloud Functions. Until credentials are present the app stays in a clearly labelled demo mode and never pretends to save data."
        actions={
          <Badge tone={isFirebaseConfigured ? "success" : "warning"} className="normal-case tracking-normal">
            {isFirebaseConfigured ? "Configured" : "Not configured"}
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
                <span className="text-ink-400">Project ID</span>
                <span className="max-w-[60%] truncate text-right font-medium text-ink-800">
                  {firebaseConfigStatus.projectId || "Not set"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-ink-400">Web API key</span>
                <span className="font-medium text-ink-800">
                  {firebaseConfigStatus.apiKeyPresent ? "Present" : "Not set"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-ink-400">Storage bucket</span>
                <span className="max-w-[60%] truncate text-right font-medium text-ink-800">
                  {firebaseConfigStatus.storageBucket || "Not set"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-ink-400">App Check</span>
                <span className="font-medium text-ink-800">
                  {firebaseConfigStatus.appCheck ? "Enabled" : "Not configured"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-ink-400">Status</span>
                <span className={isFirebaseConfigured ? "font-medium text-emerald-600" : "font-medium text-amber-600"}>
                  {isFirebaseConfigured ? "Ready" : firebaseConfigStatus.issue}
                </span>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Security notes" description="What protects your data." />
            <ul className="space-y-2.5 p-5 text-[12px] leading-5 text-ink-600">
              {[
                "Security Rules compare request.auth.uid with the document's user_id on every read and write.",
                "The browser only ships public web config. Never put a service-account key in .env.",
                "Storage paths start with the user id and are enforced by storage.rules.",
                "Notebook and certificate files are private and opened with tokenised download URLs.",
                "App Check adds an attestation token to Firestore, Storage and Functions traffic.",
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
                Full instructions live in FIREBASE_SETUP.md, FIREBASE_DATABASE_SCHEMA.md, FIREBASE_SECURITY.md,
                FIREBASE_STORAGE.md, FIREBASE_FUNCTIONS.md and FIREBASE_ENVIRONMENT.md at the project root.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
