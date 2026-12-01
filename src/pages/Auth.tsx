import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowLeft, MailCheck, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/utils/cn";

type Mode = "signin" | "signup" | "forgot" | "update";

const errorClass =
  "mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12.5px] leading-5 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300";

export function AuthPage() {
  const { configured, session, signIn, signUp, resetPassword, updatePassword, recoveryMode, clearRecovery } =
    useAuth();
  const { toast } = useToast();
  const [mode, setMode] = useState<Mode>(recoveryMode ? "update" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  if (!configured) return <Navigate to="/" replace />;
  if (session && !recoveryMode && mode !== "update" && !needsVerification) {
    return <Navigate to="/" replace />;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (mode === "signup" && password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if ((mode === "signup" || mode === "update") && password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signin") {
        await signIn(email, password);
        toast("Signed in.");
      } else if (mode === "signup") {
        const result = await signUp(email, password, fullName);
        if (result.needsEmailConfirmation) {
          setNeedsVerification(true);
          setSentTo(email.trim());
        } else {
          toast("Account created.");
        }
      } else if (mode === "forgot") {
        await resetPassword(email);
        setSentTo(email.trim());
      } else if (mode === "update") {
        await updatePassword(password);
        clearRecovery();
        toast("Password updated. You can continue.");
        setMode("signin");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const title =
    mode === "signin"
      ? "Welcome back"
      : mode === "signup"
        ? "Create your Mindora account"
        : mode === "forgot"
          ? "Reset your password"
          : "Choose a new password";

  const description =
    mode === "signin"
      ? "Sign in to load your subjects, planner, goals and study workspace."
      : mode === "signup"
        ? "Your workspace starts empty. Add subjects and tasks to build it up."
        : mode === "forgot"
          ? "We will email you a recovery link."
          : "Enter a new password for your account.";

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, #cbd5e1 1px, transparent 0)",
          backgroundSize: "22px 22px",
          maskImage: "radial-gradient(ellipse at 50% 20%, black, transparent 70%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 20%, black, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md">
        <div className="mb-5 flex items-center justify-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-[15px] font-bold text-white">
            S
          </span>
          <div>
            <p className="text-[15px] font-semibold leading-tight text-ink-900">Mindora</p>
            <p className="text-[10.5px] uppercase tracking-[0.12em] text-ink-400">Academic workspace</p>
          </div>
        </div>

        <div className="rounded-xl2 border border-line bg-surface p-6 shadow-lift sm:p-7">
          {needsVerification ? (
            <VerificationPanel email={sentTo ?? email} onBack={() => setNeedsVerification(false)} />
          ) : sentTo && mode === "forgot" ? (
            <div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                <MailCheck className="h-5 w-5" />
              </span>
              <h1 className="mt-3 text-[19px] font-semibold text-ink-900">Check your inbox</h1>
              <p className="mt-1.5 text-[13px] leading-6 text-ink-500">
                A recovery link was sent to <span className="font-medium text-ink-700">{sentTo}</span>. It expires
                shortly, so use it soon.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSentTo(null);
                  setMode("signin");
                }}
                className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand-600 dark:text-brand-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
              </button>
            </div>
          ) : (
            <>
              <h1 className="text-[19px] font-semibold tracking-[-0.01em] text-ink-900">{title}</h1>
              <p className="mt-1 text-[12.5px] leading-5 text-ink-500">{description}</p>

              <form onSubmit={submit} className="mt-5 space-y-4">
                {mode === "signup" ? (
                  <Field label="Full name" htmlFor="auth-name">
                    <Input
                      id="auth-name"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      autoComplete="name"
                      placeholder="Aria Mitchell"
                      required
                    />
                  </Field>
                ) : null}

                {mode !== "update" ? (
                  <Field label="Email" htmlFor="auth-email">
                    <Input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="email"
                      placeholder="you@school.edu"
                      required
                    />
                  </Field>
                ) : null}

                {mode !== "forgot" ? (
                  <Field
                    label={mode === "update" ? "New password" : "Password"}
                    htmlFor="auth-password"
                    hint={mode === "signin" ? undefined : "8+ characters"}
                  >
                    <Input
                      id="auth-password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      placeholder="••••••••"
                      required
                    />
                  </Field>
                ) : null}

                {mode === "signup" || mode === "update" ? (
                  <Field label="Confirm password" htmlFor="auth-confirm">
                    <Input
                      id="auth-confirm"
                      type="password"
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      required
                    />
                  </Field>
                ) : null}

                {error ? (
                  <p role="alert" className={cn(errorClass, "mt-0")}>
                    {error}
                  </p>
                ) : null}

                <Button type="submit" className="w-full" disabled={busy}>
                  {busy
                    ? "Please wait…"
                    : mode === "signin"
                      ? "Sign in"
                      : mode === "signup"
                        ? "Create account"
                        : mode === "forgot"
                          ? "Send recovery link"
                          : "Update password"}
                </Button>
              </form>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                {mode === "signin" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError(null);
                      }}
                      className="font-medium text-brand-600 hover:underline dark:text-brand-300"
                    >
                      Forgot password?
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signup");
                        setError(null);
                      }}
                      className="font-semibold text-ink-700 hover:text-brand-600"
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signin");
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 font-medium text-brand-600 dark:text-brand-300"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-ink-400">
          <ShieldCheck className="h-3.5 w-3.5" /> Data is protected by Firebase Security Rules
        </p>
        <p className="mt-1 text-center text-[11px] text-ink-400">
          <Link to="/" className="hover:text-ink-700">
            Mindora
          </Link>{" "}
          · account data is private to you
        </p>
      </div>
    </div>
  );
}

function VerificationPanel({ email, onBack }: { email: string; onBack: () => void }) {
  const { resendVerification } = useAuth();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300">
        <MailCheck className="h-5 w-5" />
      </span>
      <h1 className="mt-3 text-[19px] font-semibold text-ink-900">Confirm your email</h1>
      <p className="mt-1.5 text-[13px] leading-6 text-ink-500">
        We sent a confirmation link to <span className="font-medium text-ink-700">{email}</span>. Open it, then
        sign in.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await resendVerification(email);
              toast("Confirmation email resent.");
            } catch (cause) {
              toast(cause instanceof Error ? cause.message : "Could not resend email.", "error");
            } finally {
              setBusy(false);
            }
          }}
        >
          Resend email
        </Button>
        <Button size="sm" variant="ghost" onClick={onBack}>
          Back
        </Button>
      </div>
    </div>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-canvas">{children}</div>;
}
