import type { PostgrestError } from "@supabase/supabase-js";
import { requireSupabase } from "@/lib/supabase";

export class DataError extends Error {
  code?: string;
  details?: string;

  constructor(message: string, error?: PostgrestError | null) {
    super(message);
    this.name = "DataError";
    this.code = error?.code;
    this.details = error?.details ?? undefined;
  }
}

export const db = () => requireSupabase();

/** Turn a Supabase result into data or a readable error. Never swallow errors. */
export async function unwrap<T>(
  promise: PromiseLike<{ data: T | null; error: PostgrestError | null }>,
  fallback: string,
): Promise<T> {
  const { data, error } = await promise;
  if (error) {
    throw new DataError(friendlyMessage(error, fallback), error);
  }
  return (data ?? []) as T;
}

function friendlyMessage(error: PostgrestError, fallback: string): string {
  if (error.code === "23505") return "That record already exists.";
  if (error.code === "23503") return "A related record is missing or no longer available.";
  if (error.code === "23514") return "One of the values is outside the allowed range.";
  if (error.code === "42501" || error.code === "42P01") {
    return "The database is not fully set up. Apply the migrations in supabase/migrations.";
  }
  if (error.code === "PGRST301" || error.message?.includes("JWT")) {
    return "Your session has expired. Please sign in again.";
  }
  return error.message || fallback;
}

export const nowIso = () => new Date().toISOString();
export const todayIso = () => new Date().toISOString().slice(0, 10);
