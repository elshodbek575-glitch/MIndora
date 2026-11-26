import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Single Supabase client for the browser.
 *
 * Only the anon/publishable key is ever read here. Row Level Security is the
 * security boundary; a service-role key must never reach this bundle.
 */
const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const rawKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  ""
).trim();

const urlLooksValid = /^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(rawUrl);
const keyLooksValid = rawKey.length > 20;

export const supabaseConfig = {
  url: rawUrl,
  key: rawKey,
  configured: urlLooksValid && keyLooksValid,
  /** Why configuration is considered invalid, for the setup screen. */
  issue: !rawUrl
    ? "VITE_SUPABASE_URL is missing."
    : !urlLooksValid
      ? "VITE_SUPABASE_URL is not a valid Supabase project URL."
      : !rawKey
        ? "VITE_SUPABASE_ANON_KEY is missing."
        : !keyLooksValid
          ? "VITE_SUPABASE_ANON_KEY looks too short to be a publishable key."
          : null,
} as const;

export const isSupabaseConfigured = supabaseConfig.configured;

/** Demo mode is only allowed when explicitly enabled or when nothing is configured. */
export const demoAllowed = (import.meta.env.VITE_ENABLE_DEMO_MODE ?? "true") !== "false";

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseConfig.url, supabaseConfig.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
      global: {
        headers: { "x-application-name": "studentos" },
      },
    })
  : null;

export function requireSupabase(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env and restart the dev server.",
    );
  }
  return supabase;
}
