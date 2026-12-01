import { httpsCallable } from "firebase/functions";
import type { NotificationRow, ProfileRow, UserPreferencesRow } from "@/types/database";
import { COLLECTIONS } from "@/types/database";
import { firebaseFunctions } from "@/lib/firebase";
import {
  createOwned,
  deleteDocuments,
  getUserDoc,
  listOwned,
  nowIso,
  setUserDoc,
  updateOwned,
} from "./client";
import { uploadAvatar } from "./storage";

export async function getProfile(userId: string): Promise<ProfileRow | null> {
  return getUserDoc<ProfileRow>("users", userId);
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
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.fullName !== undefined) patch.full_name = input.fullName.trim();
  if (input.username !== undefined) patch.username = input.username?.trim() || null;
  if (input.schoolName !== undefined) patch.school_name = input.schoolName.trim();
  if (input.gradeLevel !== undefined) patch.grade_level = input.gradeLevel.trim();
  if (input.bio !== undefined) patch.bio = input.bio.trim();
  if (input.program !== undefined) patch.program = input.program.trim();
  if (input.location !== undefined) patch.location = input.location.trim();
  if (input.phone !== undefined) patch.phone = input.phone.trim();
  if (input.avatarUrl !== undefined) patch.avatar_url = input.avatarUrl;

  await setUserDoc("users", userId, patch, true);
  const updated = await getProfile(userId);
  if (!updated) throw new Error("Could not save your profile.");
  return updated;
}

export async function saveAvatar(userId: string, file: File): Promise<string> {
  return uploadAvatar(userId, file);
}

export async function getPreferences(userId: string): Promise<UserPreferencesRow | null> {
  return getUserDoc<UserPreferencesRow>("userPreferences", userId);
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
  const patch: Record<string, unknown> = { user_id: userId, updated_at: nowIso() };
  if (input.theme !== undefined) patch.theme = input.theme;
  if (input.notifications !== undefined) patch.notification_preferences = input.notifications;
  if (input.privacy !== undefined) patch.privacy_preferences = input.privacy;
  if (input.locale !== undefined) patch.locale = input.locale;
  if (input.weekStartsOn !== undefined) patch.week_starts_on = input.weekStartsOn;

  await setUserDoc("userPreferences", userId, patch, true);
  const updated = await getPreferences(userId);
  if (!updated) throw new Error("Could not save your preferences.");
  return updated;
}

/** Account deletion is a server responsibility: see functions/src/index.ts. */
export async function deleteOwnAccount(_userId?: string): Promise<void> {
  const callable = httpsCallable<void, { deleted?: boolean }>(firebaseFunctions(), "deleteAccount");
  await callable();
}

export async function listNotifications(userId: string): Promise<NotificationRow[]> {
  return listOwned<NotificationRow>(COLLECTIONS.notifications, userId, {
    orderByField: "created_at",
    direction: "desc",
    limitTo: 50,
  });
}

export async function setNotificationRead(_userId: string, id: string, read: boolean): Promise<void> {
  await updateOwned(COLLECTIONS.notifications, id, { is_read: read }, "Could not update that notification.");
}

export async function setAllNotificationsRead(userId: string): Promise<void> {
  const unread = (await listNotifications(userId)).filter((row) => !row.is_read);
  await Promise.all(
    unread.map((row) => updateOwned(COLLECTIONS.notifications, row.id, { is_read: true }, "Could not update notifications.")),
  );
}

export async function clearNotifications(userId: string): Promise<void> {
  const existing = await listNotifications(userId);
  await deleteDocuments(
    COLLECTIONS.notifications,
    existing.map((row) => row.id),
    "Could not clear notifications.",
  );
}

export async function createNotification(
  userId: string,
  input: { title: string; message: string; type: "deadline" | "grade" | "system" | "goal" },
): Promise<void> {
  await createOwned(
    COLLECTIONS.notifications,
    {
      user_id: userId,
      title: input.title,
      message: input.message,
      notification_type: input.type,
      is_read: false,
      created_at: nowIso(),
    },
    "Could not create that notification.",
  );
}
