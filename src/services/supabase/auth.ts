import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { requireSupabase } from "@/lib/supabase";

export interface AuthResult {
  session: Session | null;
  user: User | null;
  needsEmailConfirmation: boolean;
}

const redirectTo = () => `${window.location.origin}${window.location.pathname}#/settings`;

export async function getSession(): Promise<Session | null> {
  const { data, error } = await requireSupabase().auth.getSession();
  if (error) throw new Error(error.message);
  return data.session;
}

export function onAuthStateChange(
  handler: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  const { data } = requireSupabase().auth.onAuthStateChange(handler);
  return () => data.subscription.unsubscribe();
}

export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  const { data, error } = await requireSupabase().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(authMessage(error.message));
  return { session: data.session, user: data.user, needsEmailConfirmation: false };
}

export async function signUpWithPassword(
  email: string,
  password: string,
  fullName: string,
): Promise<AuthResult> {
  const { data, error } = await requireSupabase().auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: fullName.trim() },
      emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
    },
  });
  if (error) throw new Error(authMessage(error.message));
  return {
    session: data.session,
    user: data.user,
    needsEmailConfirmation: !data.session && Boolean(data.user),
  };
}

export async function signOut(): Promise<void> {
  const { error } = await requireSupabase().auth.signOut();
  if (error) throw new Error(error.message);
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: redirectTo(),
  });
  if (error) throw new Error(authMessage(error.message));
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await requireSupabase().auth.updateUser({ password });
  if (error) throw new Error(authMessage(error.message));
}

export async function resendVerification(email: string): Promise<void> {
  const { error } = await requireSupabase().auth.resend({
    type: "signup",
    email: email.trim(),
    options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` },
  });
  if (error) throw new Error(authMessage(error.message));
}

export async function updateEmail(email: string): Promise<void> {
  const { error } = await requireSupabase().auth.updateUser({ email: email.trim() });
  if (error) throw new Error(authMessage(error.message));
}

/** Securely deletes the signed-in account through a definer RPC, never client-side. */
export async function deleteAccount(): Promise<void> {
  const { error } = await requireSupabase().rpc("delete_own_account" as never);
  if (error) throw new Error(error.message);
}

function authMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) return "Email or password is incorrect.";
  if (lower.includes("email not confirmed")) return "Confirm your email address before signing in.";
  if (lower.includes("user already registered")) return "An account with that email already exists.";
  if (lower.includes("password should be")) return "Choose a stronger password (at least 8 characters).";
  if (lower.includes("rate limit")) return "Too many attempts. Wait a moment and try again.";
  return message;
}
