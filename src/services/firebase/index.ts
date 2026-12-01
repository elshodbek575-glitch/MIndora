import type {
  ActivityRow,
  AssessmentRow,
  CertificateRow,
  ExamRevisionItemRow,
  GoalMilestoneRow,
  GoalRow,
  LibraryItemRow,
  NotebookFileRow,
  NotebookRow,
  NotificationRow,
  PracticeResultRow,
  PortfolioProjectRow,
  ProfileRow,
  SkillLogRow,
  SkillRow,
  StudySessionRow,
  SubjectRow,
  TaskRow,
  UserPreferencesRow,
} from "@/types/database";
import * as academics from "./academics";
import * as growth from "./growth";
import * as planner from "./planner";
import * as goalsRepo from "./goals";
import * as libraryRepo from "./library";
import * as profileRepo from "./profile";
import * as studyRepo from "./studyspace";

export { academics, growth, planner, goalsRepo, libraryRepo, profileRepo, studyRepo };

export interface WorkspaceRows {
  profile: ProfileRow | null;
  preferences: UserPreferencesRow | null;
  subjects: SubjectRow[];
  assessments: AssessmentRow[];
  sessions: StudySessionRow[];
  tasks: TaskRow[];
  activities: ActivityRow[];
  goals: GoalRow[];
  milestones: GoalMilestoneRow[];
  notebooks: NotebookRow[];
  notebookFiles: NotebookFileRow[];
  signedUrls: Record<string, string>;
  library: LibraryItemRow[];
  skills: SkillRow[];
  skillLogs: SkillLogRow[];
  projects: PortfolioProjectRow[];
  certificates: CertificateRow[];
  notifications: NotificationRow[];
  revision: ExamRevisionItemRow[];
  practiceResults: PracticeResultRow[];
}

/**
 * One round of parallel Firestore reads for the whole workspace.
 * Adds no demo rows: a brand-new account legitimately loads empty arrays.
 */
export async function loadWorkspace(userId: string): Promise<WorkspaceRows> {
  const [
    profile,
    preferences,
    subjects,
    assessments,
    sessions,
    tasks,
    activities,
    goals,
    milestones,
    notebooks,
    notebookFiles,
    library,
    skills,
    skillLogs,
    projects,
    certificates,
    notifications,
    revision,
    practiceResults,
  ] = await Promise.all([
    profileRepo.getProfile(userId).catch(() => null),
    profileRepo.getPreferences(userId).catch(() => null),
    academics.listSubjects(userId),
    academics.listAssessments(userId),
    academics.listStudySessions(userId),
    planner.listTasks(userId),
    planner.listActivities(userId),
    goalsRepo.listGoals(userId),
    goalsRepo.listGoalMilestones(userId),
    studyRepo.listNotebooks(userId),
    studyRepo.listNotebookFiles(userId),
    libraryRepo.listLibrary(userId),
    growth.listSkills(userId),
    growth.listSkillLogs(userId),
    growth.listProjects(userId),
    growth.listCertificates(userId),
    profileRepo.listNotifications(userId),
    academics.listRevisionItems(userId),
    academics.listPracticeResults(userId),
  ]);

  // Download URLs are best-effort: a Storage rules problem must not blank the app.
  const signedUrls = await studyRepo.notebookSignedUrls(notebookFiles).catch(() => ({}));

  return {
    profile,
    preferences,
    subjects,
    assessments,
    sessions,
    tasks,
    activities,
    goals,
    milestones,
    notebooks,
    notebookFiles,
    signedUrls,
    library,
    skills,
    skillLogs,
    projects,
    certificates,
    notifications,
    revision,
    practiceResults,
  };
}
