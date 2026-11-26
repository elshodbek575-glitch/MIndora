import type { ProfileRow, UserPreferencesRow } from "@/types/database";
import { requireSupabase } from "@/lib/supabase";
import { db, unwrap } from "./client";
import { uploadAvatar } from "./storage";

export async function getProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await db()
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as ProfileRow | null) ?? null;
}

export interface ProfileInput {
  fullName: string;
  username: string | null;
  schoolName: string;
  gradeLevel: string;
  bio: string;
  program: string;
  location: string;
  phone: string;
  avatarUrl: string | null;
}

export async function updateProfile(userId: string, input: Partial<ProfileInput>): Promise<ProfileRow> {
  const patch: Partial<ProfileRow> = {};
  if (input.fullName !== undefined) patch.full_name = input.fullName.trim();
  if (input.username !== undefined) patch.username = input.username?.trim() || null;
  if (input.schoolName !== undefined) patch.school_name = input.schoolName.trim();
  if (input.gradeLevel !== undefined) patch.grade_level = input.gradeLevel.trim();
  if (input.bio !== undefined) patch.bio = input.bio.trim();
  if (input.program !== undefined) patch.program = input.program.trim();
  if (input.location !== undefined) patch.location = input.location.trim();
  if (input.phone !== undefined) patch.phone = input.phone.trim();
  if (input.avatarUrl !== undefined) patch.avatar_url = input.avatarUrl;

  const { data, error } = await db()
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select()
    .single();
  if (error) {
    if (error.code === "23505") throw new Error("That username is already taken.");
    throw new Error(error.message);
  }
  return data as ProfileRow;
}

export async function saveAvatar(userId: string, file: File): Promise<string> {
  return uploadAvatar(userId, file);
}

export async function getPreferences(userId: string): Promise<UserPreferencesRow | null> {
  const { data, error } = await db()
    .from("user_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as UserPreferencesRow | null) ?? null;
}

export interface PreferencesInput {
  theme?: "light" | "dark" | "system";
  notifications?: Record<string, unknown>;
  privacy?: Record<string, unknown>;
  locale?: string;
  weekStartsOn?: "monday" | "sunday";
}

export async function savePreferences(
  userId: string,
  input: PreferencesInput,
): Promise<UserPreferencesRow> {
  const patch: Partial<UserPreferencesRow> = {};
  if (input.theme !== undefined) patch.theme = input.theme;
  if (input.notifications !== undefined) patch.notification_preferences = input.notifications;
  if (input.privacy !== undefined) patch.privacy_preferences = input.privacy;
  if (input.locale !== undefined) patch.locale = input.locale;
  if (input.weekStartsOn !== undefined) patch.week_starts_on = input.weekStartsOn;

  const { data, error } = await db()
    .from("user_preferences")
    .upsert({ user_id: userId, ...patch } as { user_id: string } & Partial<UserPreferencesRow>, { onConflict: "user_id" })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as UserPreferencesRow;
}

export async function deleteOwnAccount(): Promise<void> {
  const { error } = await requireSupabase().rpc("delete_own_account" as never);
  if (error) throw new Error(error.message);
}

export async function listNotifications(userId: string) {
  return unwrap(
    db()
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
    "Could not load notifications.",
  );
}

export async function setNotificationRead(userId: string, id: string, read: boolean) {
  const { error } = await db()
    .from("notifications")
    .update({ is_read: read })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function setAllNotificationsRead(userId: string) {
  const { error } = await db()
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);
  if (error) throw new Error(error.message);
}

export async function clearNotifications(userId: string) {
  const { error } = await db().from("notifications").delete().eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function createNotification(
  userId: string,
  input: { title: string; message: string; type: "deadline" | "grade" | "system" | "goal" },
) {
  const { error } = await db().from("notifications").insert({
    user_id: userId,
    title: input.title,
    message: input.message,
    notification_type: input.type,
  });
  if (error) throw new Error(error.message);
}
