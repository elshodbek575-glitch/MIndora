/**
 * Mindora Cloud Functions.
 *
 * Exported functions:
 *  - deleteAccount            callable: removes Auth user, Firestore data and Storage files
 *  - aiChat                   callable: OpenRouter proxy (secret key, free model only)
 *  - prepareStudyDocument     callable: short-lived signed URL for a notebook file
 *  - onUserCreated            auth trigger: bootstrap users/{uid} + userPreferences/{uid}
 *  - onAssessmentCreated      Firestore trigger: notification for a new assessment
 *  - dailyDeadlineDigest      scheduled: work due in the next three days
 */
export { deleteAccount } from "./account";
export { aiChat, DEFAULT_AI_MODEL } from "./ai";
export { prepareStudyDocument } from "./documents";
export { onUserCreated } from "./users";
export { onAssessmentCreated, dailyDeadlineDigest } from "./notifications";
