import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";
import { db } from "./admin";

function isoDay(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

async function createNotification(
  userId: string,
  title: string,
  message: string,
  type: "deadline" | "grade" | "system" | "goal",
): Promise<void> {
  await db.collection("notifications").add({
    user_id: userId,
    title,
    message,
    notification_type: type,
    is_read: false,
    created_at: new Date().toISOString(),
  });
}

/** Notify a student when a new assessment is added to their workspace. */
export const onAssessmentCreated = onDocumentCreated(
  { document: "assessments/{assessmentId}", region: "us-central1" },
  async (event) => {
    const assessment = event.data?.data();
    if (!assessment?.user_id) return;
    const due = typeof assessment.due_date === "string" ? assessment.due_date : "soon";
    await createNotification(
      assessment.user_id,
      `New ${assessment.assessment_type ?? "assessment"}`,
      `${assessment.title ?? "An assessment"} was added. Due ${due}.`,
      "deadline",
    );
  },
);

/**
 * Daily digest of work due in the next few days.
 *
 * Iterates students (not a collection-group query) so every read stays scoped
 * to one owner. Skips users who disabled deadline notifications.
 */
export const dailyDeadlineDigest = onSchedule(
  { schedule: "every day 07:00", timeZone: "Europe/London", region: "us-central1" },
  async () => {
    const soon = isoDay(3);
    const today = isoDay(0);
    const users = await db.collection("users").limit(500).get();

    for (const user of users.docs) {
      const uid = user.id;
      const preferences = await db.collection("userPreferences").doc(uid).get();
      const notificationPrefs = (preferences.data()?.notification_preferences ?? {}) as {
        deadlines?: boolean;
      };
      if (notificationPrefs.deadlines === false) continue;

      const [tasks, assessments] = await Promise.all([
        db
          .collection("tasks")
          .where("user_id", "==", uid)
          .where("due_date", ">=", today)
          .where("due_date", "<=", soon)
          .where("status", "==", "open")
          .limit(10)
          .get(),
        db
          .collection("assessments")
          .where("user_id", "==", uid)
          .where("due_date", ">=", today)
          .where("due_date", "<=", soon)
          .limit(10)
          .get(),
      ]);

      const parts: string[] = [];
      if (!tasks.empty) parts.push(`${tasks.size} task${tasks.size === 1 ? "" : "s"}`);
      if (!assessments.empty) {
        parts.push(`${assessments.size} assessment${assessments.size === 1 ? "" : "s"}`);
      }
      if (!parts.length) continue;

      await createNotification(
        uid,
        "Work due in the next 3 days",
        `${parts.join(" and ")} need attention. Open your planner to review them.`,
        "deadline",
      ).catch((error) => logger.warn("Digest failed", { uid, error }));
    }
  },
);
