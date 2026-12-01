/**
 * Firestore document shapes for Mindora.
 *
 * Every document stores its owner in `user_id` (equal to the Firebase Auth
 * uid) and ISO-8601 strings for timestamps, so Firestore documents map 1:1 to
 * the existing row types. UI-shaped view models live in `@/types`; mapping
 * happens in `src/services/firebase/mappers.ts` so pages never see raw data.
 */

export type ProfileRow = {
  id: string;
  full_name: string;
  username: string | null;
  avatar_url: string | null;
  school_name: string;
  grade_level: string;
  bio: string;
  program: string;
  location: string;
  phone: string;
  created_at: string;
  updated_at: string;
}

export type SubjectRow = {
  id: string;
  user_id: string;
  name: string;
  color: string;
  description: string;
  teacher: string;
  target_grade: number;
  code: string;
  credits: number;
  created_at: string;
  updated_at: string;
}

export type AssessmentRow = {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  assessment_type: string;
  score: number | null;
  maximum_score: number | null;
  assessment_date: string;
  due_date: string | null;
  weighting: number;
  status: string;
  room: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type StudySessionRow = {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  duration_minutes: number;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  session_type: string;
  focus_rating: number | null;
  notes: string;
  created_at: string;
}

export type TaskRow = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  subject_id: string | null;
  due_date: string;
  priority: string;
  status: string;
  task_type: string;
  estimated_minutes: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ActivityRow = {
  id: string;
  user_id: string;
  name: string;
  category: string;
  description: string;
  role: string;
  duration_minutes: number;
  activity_date: string;
  next_meeting: string;
  highlight: string;
  created_at: string;
}

export type GoalRow = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  target_date: string;
  progress: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export type GoalMilestoneRow = {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  completed: boolean;
  completed_at: string | null;
  position: number;
  created_at: string;
}

export type NotebookRow = {
  id: string;
  user_id: string;
  title: string;
  subject_id: string | null;
  description: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export type NotebookFileRow = {
  id: string;
  user_id: string;
  notebook_id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  created_at: string;
}

export type LibraryItemRow = {
  id: string;
  user_id: string;
  title: string;
  author: string;
  item_type: string;
  category: string;
  description: string;
  cover_url: string | null;
  total_pages: number | null;
  current_page: number;
  progress: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export type SkillRow = {
  id: string;
  user_id: string;
  name: string;
  category: string;
  current_level: number;
  target_level: number;
  description: string;
  updated_at: string;
}

export type SkillLogRow = {
  id: string;
  user_id: string;
  skill_id: string | null;
  description: string;
  progress_change: number;
  log_date: string;
  created_at: string;
}

export type PortfolioProjectRow = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  project_url: string | null;
  image_url: string | null;
  technologies: string[];
  status: string;
  created_at: string;
  updated_at: string;
}

export type CertificateRow = {
  id: string;
  user_id: string;
  title: string;
  issuing_organization: string;
  issue_date: string;
  certificate_url: string | null;
  credential_id: string;
  category: string;
  skills: string[];
  created_at: string;
}

export type NotificationRow = {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

export type UserPreferencesRow = {
  id: string;
  user_id: string;
  theme: string;
  notification_preferences: Record<string, unknown>;
  privacy_preferences: Record<string, unknown>;
  locale: string;
  week_starts_on: string;
  updated_at: string;
}

export type ExamRevisionItemRow = {
  id: string;
  user_id: string;
  subject_id: string | null;
  assessment_id: string | null;
  topic: string;
  confidence_level: string;
  is_completed: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type PracticeResultRow = {
  id: string;
  user_id: string;
  subject_id: string | null;
  assessment_id: string | null;
  title: string;
  score: number;
  maximum_score: number;
  duration_seconds: number;
  taken_at: string;
  created_at: string;
}

/** Top-level Firestore collections. `users` and `userPreferences` are keyed by uid. */
export const COLLECTIONS = {
  users: "users",
  subjects: "subjects",
  assessments: "assessments",
  studySessions: "studySessions",
  tasks: "tasks",
  activities: "activities",
  goals: "goals",
  goalMilestones: "goalMilestones",
  notebooks: "notebooks",
  notebookFiles: "notebookFiles",
  libraryItems: "libraryItems",
  skills: "skills",
  skillLogs: "skillLogs",
  portfolioProjects: "portfolioProjects",
  certificates: "certificates",
  notifications: "notifications",
  userPreferences: "userPreferences",
  examRevisionItems: "examRevisionItems",
  practiceResults: "practiceResults",
} as const;

/** Ordered list used by the schema/security documentation and tests. */
export const OWNED_COLLECTIONS = [
  COLLECTIONS.subjects,
  COLLECTIONS.assessments,
  COLLECTIONS.studySessions,
  COLLECTIONS.tasks,
  COLLECTIONS.activities,
  COLLECTIONS.goals,
  COLLECTIONS.goalMilestones,
  COLLECTIONS.notebooks,
  COLLECTIONS.notebookFiles,
  COLLECTIONS.libraryItems,
  COLLECTIONS.skills,
  COLLECTIONS.skillLogs,
  COLLECTIONS.portfolioProjects,
  COLLECTIONS.certificates,
  COLLECTIONS.notifications,
  COLLECTIONS.examRevisionItems,
  COLLECTIONS.practiceResults,
] as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
export type OwnedCollectionName = (typeof OWNED_COLLECTIONS)[number];

/** Document shapes (identical field names to the former SQL rows). */
export type UserDoc = ProfileRow;
export type UserPreferencesDoc = UserPreferencesRow;
export type SubjectDoc = SubjectRow;
export type AssessmentDoc = AssessmentRow;
export type StudySessionDoc = StudySessionRow;
export type TaskDoc = TaskRow;
export type ActivityDoc = ActivityRow;
export type GoalDoc = GoalRow;
export type GoalMilestoneDoc = GoalMilestoneRow;
export type NotebookDoc = NotebookRow;
export type NotebookFileDoc = NotebookFileRow;
export type LibraryItemDoc = LibraryItemRow;
export type SkillDoc = SkillRow;
export type SkillLogDoc = SkillLogRow;
export type PortfolioProjectDoc = PortfolioProjectRow;
export type CertificateDoc = CertificateRow;
export type NotificationDoc = NotificationRow;
export type ExamRevisionItemDoc = ExamRevisionItemRow;
export type PracticeResultDoc = PracticeResultRow;
