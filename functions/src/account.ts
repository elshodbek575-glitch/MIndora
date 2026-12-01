import { getAuth } from "firebase-admin/auth";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import { OWNED_COLLECTIONS, USER_STORAGE_PREFIXES, bucket, db } from "./admin";

/**
 * Deletes the caller's account and every record/file they own.
 *
 * The browser cannot delete its own Auth record safely, so this callable:
 *  1. requires a verified Firebase ID token (the callable runtime does this),
 *  2. deletes all owned Firestore documents and Storage objects,
 *  3. deletes the Auth user and their profile documents.
 *
 * It refuses to delete an account other than the caller's: there is no uid
 * parameter, by design.
 */
export const deleteAccount = onCall(
  { region: "us-central1", memory: "256MiB", timeoutSeconds: 120 },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError("unauthenticated", "Sign in before deleting your account.");

    const authTime = request.auth?.token.auth_time as number | undefined;
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (authTime && nowSeconds - authTime > 60 * 60 * 5) {
      throw new HttpsError("failed-precondition", "Please sign in again before deleting your account.");
    }

    try {
      for (const name of OWNED_COLLECTIONS) {
        // Loop because a single student may own more than 500 documents.
        for (;;) {
          const snapshot = await db.collection(name).where("user_id", "==", uid).limit(400).get();
          if (snapshot.empty) break;
          const batch = db.batch();
          snapshot.docs.forEach((entry) => batch.delete(entry.ref));
          await batch.commit();
          if (snapshot.size < 400) break;
        }
      }

      for (const prefix of USER_STORAGE_PREFIXES(uid)) {
        await bucket().deleteFiles({ prefix, force: true }).catch((error) => {
          logger.warn("Storage cleanup failed", { prefix, error });
        });
      }

      await db.collection("userPreferences").doc(uid).delete().catch(() => undefined);
      await db.collection("users").doc(uid).delete().catch(() => undefined);

      await getAuth().deleteUser(uid);
      logger.info("Account deleted", { uid });
      return { deleted: true };
    } catch (error) {
      logger.error("Account deletion failed", { uid, error });
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("internal", "Account deletion failed. Please try again or contact support.");
    }
  },
);
