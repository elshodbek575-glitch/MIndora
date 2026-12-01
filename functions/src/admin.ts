import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

initializeApp();

export const db = getFirestore();
export const bucket = () => getStorage().bucket();

/** Every student-owned Firestore collection, keyed by `user_id`. */
export const OWNED_COLLECTIONS = [
  "subjects",
  "assessments",
  "studySessions",
  "tasks",
  "activities",
  "goals",
  "goalMilestones",
  "notebooks",
  "notebookFiles",
  "libraryItems",
  "skills",
  "skillLogs",
  "portfolioProjects",
  "certificates",
  "notifications",
  "examRevisionItems",
  "practiceResults",
] as const;

/** Storage prefixes owned by a student, mirroring storage.rules. */
export const USER_STORAGE_PREFIXES = (uid: string) => [
  `avatars/${uid}/`,
  `portfolio/${uid}/`,
  `notebooks/${uid}/`,
  `certificates/${uid}/`,
];
