import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { isFirebaseConfigured } from "@/lib/firebase";
import type { AppSession, AppUser } from "@/services/firebase/auth";
import * as authService from "@/services/firebase/auth";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: AppSession | null;
  user: AppUser | null;
  emailVerified: boolean;
  recoveryMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  refreshVerification: () => Promise<boolean>;
  deleteAccount: () => Promise<void>;
  clearRecovery: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Firebase sends password-reset links back with `mode=resetPassword&oobCode=…`. */
function detectRecovery(): boolean {
  if (typeof window === "undefined") return false;
  const search = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#\/?/, "").split("?")[1] ?? "");
  return (
    search.get("mode") === "resetPassword" ||
    search.has("oobCode") ||
    hash.get("mode") === "resetPassword" ||
    hash.has("oobCode") ||
    window.location.hash.includes("mode=resetPassword")
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [session, setSession] = useState<AppSession | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(() => (isFirebaseConfigured ? detectRecovery() : false));

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    authService
      .getSession()
      .then((current) => {
        if (active) setSession(current);
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = authService.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (event === "SIGNED_OUT") {
        setRecoveryMode(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await authService.signInWithPassword(email, password);
    setSession(result.session);
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    const result = await authService.signUpWithPassword(email, password, fullName);
    if (result.session) setSession(result.session);
    return { needsEmailConfirmation: result.needsEmailConfirmation };
  }, []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setSession(null);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await authService.sendPasswordReset(email);
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    await authService.updatePassword(password);
  }, []);

  const resendVerification = useCallback(async (email: string) => {
    await authService.resendVerification(email);
  }, []);

  const refreshVerification = useCallback(async () => {
    const verified = await authService.refreshEmailVerified();
    setSession((current) =>
      current ? { user: { ...current.user, emailVerified: verified } } : current,
    );
    return verified;
  }, []);

  const deleteAccount = useCallback(async () => {
    await authService.deleteAccount();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isFirebaseConfigured,
      loading,
      session,
      user: session?.user ?? null,
      emailVerified: Boolean(session?.user.emailVerified),
      recoveryMode,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      resendVerification,
      refreshVerification,
      deleteAccount,
      clearRecovery: () => setRecoveryMode(false),
    }),
    [
      loading,
      session,
      recoveryMode,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      resendVerification,
      refreshVerification,
      deleteAccount,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
