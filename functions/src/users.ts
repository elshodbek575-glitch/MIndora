import * as functionsV1 from "firebase-functions/v1";
import { logger } from "firebase-functions";
import { db } from "./admin";

/**
 * Server-side profile bootstrap.
 *
 * The browser also creates these documents on first sign-in (so the UI is
 * instant). This trigger covers accounts created outside the app — for example
 * by the Firebase console or an admin import — and is idempotent.
 */
export const onUserCreated = functionsV1.auth.user().onCreate(async (user) => {
  const uid = user.uid;
  const now = new Date().toISOString();
  const profileRef = db.collection("users").doc(uid);
  const preferencesRef = db.collection("userPreferences").doc(uid);

  try {
    const existing = await profileRef.get();
    if (!existing.exists) {
      await profileRef.set({
        user_id: uid,
        email: user.email ?? "",
        full_name: user.displayName?.trim() || (user.email ?? "").split("@")[0] || "Student",
        username: null,
        avatar_url: user.photoURL ?? null,
        school_name: "",
        grade_level: "",
        bio: "",
        program: "",
        location: "",
        phone: "",
        created_at: now,
        updated_at: now,
      });
    }

    const preferences = await preferencesRef.get();
    if (!preferences.exists) {
      await preferencesRef.set({
        user_id: uid,
        theme: "system",
        notification_preferences: {},
        privacy_preferences: {},
        locale: "en-GB",
        week_starts_on: "monday",
        updated_at: now,
      });
    }
  } catch (error) {
    logger.error("Could not bootstrap profile", { uid, error });
  }
});
