/**
 * Database row types mirroring supabase/migrations.
 * UI-shaped view models live in `@/types`; mapping happens in
 * `src/services/supabase/mappers.ts` so pages never see raw rows.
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

type InsertOf<Row, Required extends keyof Row> = Pick<Row, Required> &
  Partial<Omit<Row, Required>>;

type TableDef<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: InsertOf<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: TableDef<ProfileRow, "id">;
      subjects: TableDef<SubjectRow, "user_id" | "name">;
      assessments: TableDef<AssessmentRow, "user_id" | "title">;
      study_sessions: TableDef<StudySessionRow, "user_id" | "title">;
      tasks: TableDef<TaskRow, "user_id" | "title">;
      activities: TableDef<ActivityRow, "user_id" | "name">;
      goals: TableDef<GoalRow, "user_id" | "title">;
      goal_milestones: TableDef<GoalMilestoneRow, "user_id" | "goal_id" | "title">;
      notebooks: TableDef<NotebookRow, "user_id" | "title">;
      notebook_files: TableDef<NotebookFileRow, "user_id" | "notebook_id" | "file_name" | "file_path">;
      library_items: TableDef<LibraryItemRow, "user_id" | "title">;
      skills: TableDef<SkillRow, "user_id" | "name">;
      skill_logs: TableDef<SkillLogRow, "user_id" | "description">;
      portfolio_projects: TableDef<PortfolioProjectRow, "user_id" | "title">;
      certificates: TableDef<CertificateRow, "user_id" | "title">;
      notifications: TableDef<NotificationRow, "user_id" | "title">;
      user_preferences: TableDef<UserPreferencesRow, "user_id">;
      exam_revision_items: TableDef<ExamRevisionItemRow, "user_id" | "topic">;
      practice_results: TableDef<PracticeResultRow, "user_id">;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type TableName = keyof Database["public"]["Tables"];
