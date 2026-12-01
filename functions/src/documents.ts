import { HttpsError, onCall } from "firebase-functions/v2/https";
import { bucket, db } from "./admin";

/**
 * Returns a short-lived signed URL for one of the caller's notebook documents.
 *
 * This is the document-processing hand-off for Step 3: the browser asks the
 * server, the server verifies that the Firestore record belongs to the caller,
 * and only then does the AI pipeline receive a URL. No parsing is faked and no
 * file content is stored in the function.
 */
export const prepareStudyDocument = onCall(
  { region: "us-central1", enforceAppCheck: true, timeoutSeconds: 60 },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError("unauthenticated", "Sign in first.");

    const fileId = (request.data as { fileId?: string } | undefined)?.fileId;
    if (!fileId || typeof fileId !== "string") {
      throw new HttpsError("invalid-argument", "A notebook file id is required.");
    }

    const record = await db.collection("notebookFiles").doc(fileId).get();
    if (!record.exists) throw new HttpsError("not-found", "That file no longer exists.");
    const data = record.data() as { user_id?: string; file_path?: string; file_name?: string };
    if (data.user_id !== uid) {
      throw new HttpsError("permission-denied", "That file belongs to another account.");
    }
    if (!data.file_path) throw new HttpsError("failed-precondition", "That file has no Storage path.");

    const [url] = await bucket().file(data.file_path).getSignedUrl({
      version: "v4",
      action: "read",
      expires: Date.now() + 15 * 60 * 1000,
    });

    return {
      fileId,
      fileName: data.file_name ?? "",
      storagePath: data.file_path,
      url,
      expiresInSeconds: 900,
    };
  },
);
