import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword as firebaseUpdatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  type User,
} from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { firebaseAuth, firebaseFunctions, isFirebaseConfigured } from "@/lib/firebase";
import { getUserDoc, nowIso, setUserDoc } from "./client";
import type { ProfileRow } from "@/types/database";

export interface AppUser {
  uid: string;
  /** Alias kept so existing components can keep reading `user.id`. */
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  avatarUrl: string | null;
}

export interface AppSession {
  user: AppUser;
}

export interface AuthResult {
  session: AppSession | null;
  user: AppUser | null;
  needsEmailConfirmation: boolean;
}

const redirectTo = () => `${window.location.origin}${window.location.pathname}#/settings`;

export function toAppUser(user: User): AppUser {
  return {
    uid: user.uid,
    id: user.uid,
    email: user.email ?? "",
    displayName: user.displayName ?? "",
    emailVerified: user.emailVerified,
    avatarUrl: user.photoURL ?? null,
  };
}

export function currentUser(): User | null {
  return isFirebaseConfigured ? firebaseAuth().currentUser : null;
}

/** Resolves once Firebase has restored (or rejected) the persisted session. */
export async function getSession(): Promise<AppSession | null> {
  const auth = firebaseAuth();
  await auth.authStateReady();
  const user = auth.currentUser;
  if (user) await ensureUserProfile(user);
  return user ? { user: toAppUser(user) } : null;
}

export function onAuthStateChange(handler: (event: string, session: AppSession | null) => void): () => void {
  return onAuthStateChanged(firebaseAuth(), (user) => {
    handler(user ? "SIGNED_IN" : "SIGNED_OUT", user ? { user: toAppUser(user) } : null);
  });
}

async function ensureUserProfile(user: User, fullName?: string): Promise<void> {
  // Best-effort: a rules/deployment problem must not block sign-in. The
  // onUserCreated function also bootstraps these documents server-side.
  try {
    const existing = await getUserDoc<ProfileRow>("users", user.uid);
    if (existing) return;
  } catch (cause) {
    console.warn("Could not read the user profile.", cause);
    return;
  }

  const name = (fullName ?? user.displayName ?? "").trim();
  const created = nowIso();
  await setUserDoc("users", user.uid, {
    user_id: user.uid,
    email: user.email ?? "",
    full_name: name || (user.email ?? "").split("@")[0] || "Student",
    username: null,
    avatar_url: null,
    school_name: "",
    grade_level: "",
    bio: "",
    program: "",
    location: "",
    phone: "",
    created_at: created,
    updated_at: created,
  });
  await setUserDoc("userPreferences", user.uid, {
    user_id: user.uid,
    theme: "system",
    notification_preferences: {},
    privacy_preferences: {},
    locale: "en-GB",
    week_starts_on: "monday",
    updated_at: created,
  }).catch((cause) => {
    console.warn("Could not create the user profile documents.", cause);
  });
}

export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  try {
    const credential = await signInWithEmailAndPassword(firebaseAuth(), email.trim(), password);
    await ensureUserProfile(credential.user);
    return {
      session: { user: toAppUser(credential.user) },
      user: toAppUser(credential.user),
      needsEmailConfirmation: !credential.user.emailVerified,
    };
  } catch (error) {
    throw new Error(authMessage(error));
  }
}

export async function signUpWithPassword(
  email: string,
  password: string,
  fullName: string,
): Promise<AuthResult> {
  try {
    const credential = await createUserWithEmailAndPassword(firebaseAuth(), email.trim(), password);
    const name = fullName.trim();
    if (name) await updateProfile(credential.user, { displayName: name });
    await ensureUserProfile(credential.user, name);
    await sendEmailVerification(credential.user, { url: redirectTo() }).catch((cause) => {
      console.warn("Verification email could not be sent.", cause);
    });
    return {
      session: { user: toAppUser(credential.user) },
      user: toAppUser(credential.user),
      needsEmailConfirmation: !credential.user.emailVerified,
    };
  } catch (error) {
    throw new Error(authMessage(error));
  }
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(firebaseAuth());
}

export async function sendPasswordReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(firebaseAuth(), email.trim(), {
      url: redirectTo(),
      handleCodeInApp: false,
    });
  } catch (error) {
    throw new Error(authMessage(error));
  }
}

export async function updatePassword(password: string): Promise<void> {
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error("Sign in again before changing your password.");
  try {
    await firebaseUpdatePassword(user, password);
  } catch (error) {
    throw new Error(authMessage(error));
  }
}

export async function resendVerification(email: string): Promise<void> {
  const user = firebaseAuth().currentUser;
  if (!user || (email && user.email?.toLowerCase() !== email.trim().toLowerCase())) {
    throw new Error("Sign in first, then resend the verification email.");
  }
  try {
    await sendEmailVerification(user, { url: redirectTo() });
  } catch (error) {
    throw new Error(authMessage(error));
  }
}

/** Re-reads the verification flag from Firebase (used by the verify banner). */
export async function refreshEmailVerified(): Promise<boolean> {
  const user = firebaseAuth().currentUser;
  if (!user) return false;
  await user.reload();
  return firebaseAuth().currentUser?.emailVerified ?? false;
}

export async function updateEmail(email: string): Promise<void> {
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error("Sign in again before changing your email.");
  try {
    await verifyBeforeUpdateEmail(user, email.trim());
  } catch (error) {
    throw new Error(authMessage(error));
  }
}

/**
 * Deletes the signed-in account. Auth user, Firestore documents and Storage
 * objects are removed by the `deleteAccount` Cloud Function after it verifies
 * the caller, because the browser cannot delete its own Auth record safely.
 */
export async function deleteAccount(): Promise<void> {
  const callable = httpsCallable<void, { deleted?: boolean }>(firebaseFunctions(), "deleteAccount");
  try {
    await callable();
  } catch (error) {
    throw new Error(authMessage(error));
  }
  await firebaseSignOut(firebaseAuth()).catch(() => undefined);
}

export function authMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code ?? "";
  const message = (error as { message?: string } | null)?.message ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is incorrect.";
    case "auth/email-already-in-use":
      return "An account with that email already exists.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/weak-password":
      return "Choose a stronger password (at least 8 characters).";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a moment and try again.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/requires-recent-login":
      return "Please sign in again before retrying this security-sensitive action.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/operation-not-allowed":
      return "Email/password sign-in is disabled in the Firebase console (Authentication → Sign-in method).";
    case "functions/unauthenticated":
      return "Your session has expired. Please sign in again.";
    case "functions/failed-precondition":
      return "Account deletion needs a recent sign-in. Sign out, sign in and retry.";
    case "functions/not-found":
      return "The deleteAccount Cloud Function is not deployed yet. Deploy functions and retry.";
    case "functions/internal":
      return "Account deletion failed on the server. Check the Cloud Functions logs.";
    default:
      break;
  }
  if (message.startsWith("Firebase:")) return message.replace(/^Firebase:\s*/, "");
  if (message.length > 200) return "Something went wrong. Please try again.";
  return message || "Something went wrong. Please try again.";
}
