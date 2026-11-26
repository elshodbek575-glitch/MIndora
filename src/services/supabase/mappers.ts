import {
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  startOfWeek,
  subDays,
} from "date-fns";
import type {
  Achievement,
  AppNotification,
  Assessment,
  AssessmentStatus,
  AssessmentType,
  Certificate,
  Extracurricular,
  Goal,
  LibraryItem,
  LibraryType,
  Notebook,
  Project,
  RevisionTopic,
  Skill,
  StudySession,
  Subject,
  Task,
} from "@/types";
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
  PortfolioProjectRow,
  ProfileRow,
  SkillLogRow,
  SkillRow,
  StudySessionRow,
  SubjectRow,
  TaskRow,
} from "@/types/database";

export const isoDate = (value?: string | null): string => {
  if (!value) return "";
  const parsed = value.length <= 10 ? parseISO(value) : new Date(value);
  return isValid(parsed) ? format(parsed, "yyyy-MM-dd") : "";
};

export const timeAgo = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return format(date, "d MMM yyyy");
};

export const percent = (score: number | null, maximum: number | null): number | null => {
  if (score === null || score === undefined) return null;
  const max = maximum && maximum > 0 ? maximum : 100;
  return Math.round((score / max) * 1000) / 10;
};

export const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (value: string | null | undefined): value is string =>
  Boolean(value && uuidPattern.test(value));

/** UI subject, with grade derived from graded assessments for that subject. */
export function gradeForSubject(subjectId: string, assessments: AssessmentRow[]): number {
  const graded = assessments.filter(
    (assessment) =>
      assessment.subject_id === subjectId && assessment.score !== null && assessment.status === "graded",
  );
  if (!graded.length) return 0;
  const values = graded
    .map((assessment) => percent(assessment.score, assessment.maximum_score) ?? 0)
    .filter((value) => value > 0);
  if (!values.length) return 0;
  return Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 10) / 10;
}

export function predictedGrade(grade: number): string {
  if (!grade) return "—";
  if (grade >= 92) return "7";
  if (grade >= 84) return "6";
  if (grade >= 74) return "5";
  if (grade >= 64) return "4";
  return "3";
}

export function mapSubjects(
  rows: SubjectRow[],
  assessments: AssessmentRow[],
  revision: ExamRevisionItemRow[],
  sessions: StudySessionRow[],
): Subject[] {
  return rows.map((row) => {
    const grade = gradeForSubject(row.id, assessments);
    const weakTopics = revision
      .filter((item) => item.subject_id === row.id && item.confidence_level !== "high" && !item.is_completed)
      .slice(0, 4)
      .map((item) => item.topic);
    const next = sessions
      .filter((item) => item.subject_id === row.id && item.session_type === "Class")
      .sort((a, b) => `${a.session_date}${a.start_time ?? ""}`.localeCompare(`${b.session_date}${b.start_time ?? ""}`))[0];
    return {
      id: row.id,
      name: row.name,
      code: row.code || row.name.slice(0, 4).toUpperCase(),
      teacher: row.teacher,
      color: row.color,
      grade,
      predicted: predictedGrade(grade || row.target_grade),
      trend: 0,
      credits: row.credits,
      weakTopics,
      nextClass: next
        ? `${format(parseISO(next.session_date), "EEE")} ${next.start_time?.slice(0, 5) ?? ""}`.trim()
        : "Not scheduled",
      description: row.description,
      targetGrade: row.target_grade,
    } as Subject;
  });
}

const assessmentTypes: AssessmentType[] = ["Exam", "Quiz", "Assignment", "Project", "Presentation"];
const assessmentStatuses: AssessmentStatus[] = ["upcoming", "submitted", "graded", "overdue"];

export function mapAssessments(rows: AssessmentRow[]): Assessment[] {
  const today = isoDate(new Date().toISOString());
  return rows
    .map((row) => {
      const dueDate = isoDate(row.due_date ?? row.assessment_date);
      let status = assessmentStatuses.includes(row.status as AssessmentStatus)
        ? (row.status as AssessmentStatus)
        : "upcoming";
      if (status === "upcoming" && row.score === null && dueDate && dueDate < today) status = "overdue";
      if (row.score !== null) status = "graded";
      return {
        id: row.id,
        title: row.title,
        subjectId: row.subject_id ?? "",
        type: assessmentTypes.includes(row.assessment_type as AssessmentType)
          ? (row.assessment_type as AssessmentType)
          : "Assignment",
        dueDate,
        weighting: row.weighting,
        status,
        score: percent(row.score, row.maximum_score) ?? undefined,
        room: row.room || undefined,
        notes: row.notes,
      } as Assessment;
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function mapTasks(rows: TaskRow[]): Task[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    subjectId: row.subject_id ?? "",
    dueDate: isoDate(row.due_date),
    priority: (["high", "medium", "low"].includes(row.priority) ? row.priority : "medium") as Task["priority"],
    type: (["homework", "assignment", "study", "personal"].includes(row.task_type)
      ? row.task_type
      : "homework") as Task["type"],
    completed: row.status === "done" || Boolean(row.completed_at),
    estimatedMinutes: row.estimated_minutes,
    description: row.description,
  }));
}

export function mapGoals(rows: GoalRow[], milestones: GoalMilestoneRow[]): Goal[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    targetDate: isoDate(row.target_date),
    progress: row.progress,
    status: (["active", "completed", "paused"].includes(row.status) ? row.status : "active") as Goal["status"],
    milestones: milestones
      .filter((milestone) => milestone.goal_id === row.id)
      .sort((a, b) => a.position - b.position)
      .map((milestone) => ({ id: milestone.id, title: milestone.title, done: milestone.completed })),
  }));
}

export function mapActivities(rows: ActivityRow[]): Extracurricular[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: (["Club", "Sport", "Competition", "Volunteering"].includes(row.category)
      ? row.category
      : "Club") as Extracurricular["category"],
    role: row.role,
    hours: Math.round((row.duration_minutes / 60) * 10) / 10,
    nextMeeting: row.next_meeting || undefined,
    description: row.description,
    highlight: row.highlight || undefined,
    date: isoDate(row.activity_date),
  }));
}

export function mapSkills(rows: SkillRow[]): Skill[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    level: row.current_level,
    target: row.target_level,
    lastUpdated: isoDate(row.updated_at),
    note: row.description,
  }));
}

export function mapSkillLogs(rows: SkillLogRow[]) {
  return rows.map((row) => ({
    id: row.id,
    date: isoDate(row.log_date),
    title: row.description,
    detail: row.progress_change
      ? `${row.progress_change > 0 ? "+" : ""}${row.progress_change}% proficiency`
      : "Development entry",
  }));
}

export function mapProjects(rows: PortfolioProjectRow[]): Project[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    summary: row.description,
    tags: row.technologies ?? [],
    status: (["Live", "In progress", "Archived"].includes(row.status) ? row.status : "In progress") as Project["status"],
    updated: isoDate(row.updated_at),
    link: row.project_url ?? undefined,
    imageUrl: row.image_url ?? undefined,
  }));
}

export function mapCertificates(rows: CertificateRow[]): Certificate[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    issuer: row.issuing_organization,
    date: isoDate(row.issue_date),
    credentialId: row.credential_id,
    skills: row.skills ?? [],
    category: row.category,
    url: row.certificate_url ?? undefined,
  }));
}

export function mapAchievements(rows: CertificateRow[]): Achievement[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    issuer: row.issuing_organization,
    date: isoDate(row.issue_date),
    type: (["Award", "Certificate", "Milestone", "Recognition"].includes(row.category)
      ? row.category
      : "Certificate") as Achievement["type"],
  }));
}

export function mapLibrary(rows: LibraryItemRow[]): LibraryItem[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    author: row.author,
    type: (["Book", "PDF", "Article", "Notes"].includes(row.item_type)
      ? row.item_type
      : "Book") as LibraryType,
    category: row.category,
    progress: row.progress,
    pages: row.total_pages ?? undefined,
    addedAt: isoDate(row.created_at),
    description: row.description,
    currentPage: row.current_page,
    status: row.status,
  }));
}

export function mapNotebooks(
  rows: NotebookRow[],
  files: NotebookFileRow[],
  subjects: SubjectRow[],
  signedUrls: Record<string, string> = {},
): Notebook[] {
  return rows.map((row) => {
    const notebookFiles = files.filter((file) => file.notebook_id === row.id);
    return {
      id: row.id,
      title: row.title,
      subject: subjects.find((subject) => subject.id === row.subject_id)?.name ?? "Unassigned",
      subjectId: row.subject_id ?? "",
      summary: row.description,
      color: row.color,
      updated: isoDate(row.updated_at),
      pages: notebookFiles.length,
      sources: notebookFiles.map((file) => ({
        id: file.id,
        name: file.file_name,
        kind: fileKind(file.file_name, file.file_type),
        size: formatBytes(file.file_size),
        path: file.file_path,
        url: signedUrls[file.id],
      })),
    };
  });
}

export function fileKind(name: string, mime = ""): "PDF" | "Document" | "Slides" | "Notes" {
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf") || mime.includes("pdf")) return "PDF";
  if (lower.endsWith(".ppt") || lower.endsWith(".pptx") || mime.includes("presentation")) return "Slides";
  if (lower.endsWith(".txt") || lower.endsWith(".md") || lower.endsWith(".doc") || lower.endsWith(".docx"))
    return "Document";
  return "Notes";
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "0 KB";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function mapNotifications(rows: NotificationRow[]): AppNotification[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.message,
    time: timeAgo(row.created_at),
    read: row.is_read,
    kind: (["deadline", "grade", "system", "goal"].includes(row.notification_type)
      ? row.notification_type
      : "system") as AppNotification["kind"],
  }));
}

export function mapSessions(rows: StudySessionRow[]): StudySession[] {
  return rows.map((row) => {
    const start = row.start_time?.slice(0, 5) ?? "09:00";
    const end = row.end_time?.slice(0, 5) ?? defaultEnd(start, row.duration_minutes);
    return {
      id: row.id,
      title: row.title,
      subjectId: row.subject_id ?? "",
      start,
      end,
      type: (["Class", "Study", "Revision", "Break"].includes(row.session_type)
        ? row.session_type
        : "Study") as StudySession["type"],
      date: isoDate(row.session_date),
      durationMinutes: row.duration_minutes,
    };
  });
}

function defaultEnd(start: string, duration: number): string {
  const [hours, minutes] = start.split(":").map(Number);
  const total = hours * 60 + minutes + (duration || 60);
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function mapRevision(rows: ExamRevisionItemRow[]): RevisionTopic[] {
  return rows.map((row) => ({
    id: row.id,
    examId: row.assessment_id ?? "",
    subjectId: row.subject_id ?? "",
    topic: row.topic,
    confidence: (["low", "medium", "high"].includes(row.confidence_level)
      ? row.confidence_level
      : "medium") as RevisionTopic["confidence"],
    done: row.is_completed,
    notes: row.notes,
  }));
}

export function fullName(row: ProfileRow | null): string {
  return row?.full_name?.trim() || row?.username?.trim() || "Student";
}

/** Weekly study hours grouped Mon–Sun, measured against a 3h daily target. */
export function weeklyStudyFromSessions(rows: StudySessionRow[]) {
  const start = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = subDays(start, -index);
    const key = format(date, "yyyy-MM-dd");
    const minutes = rows
      .filter((row) => isoDate(row.session_date) === key && row.session_type !== "Break")
      .reduce((total, row) => total + row.duration_minutes, 0);
    return {
      day: format(date, "EEE"),
      hours: Math.round((minutes / 60) * 100) / 100,
      target: 3,
    };
  });
  return days;
}

export function monthlyStudyFromSessions(rows: StudySessionRow[]) {
  const weeks = [0, 1, 2, 3].map((index) => {
    const end = subDays(new Date(), index * 7);
    const start = subDays(end, 6);
    const minutes = rows
      .filter((row) => {
        const date = parseISO(isoDate(row.session_date));
        return date >= start && date <= end && row.session_type !== "Break";
      })
      .reduce((total, row) => total + row.duration_minutes, 0);
    return { week: `Wk ${4 - index}`, hours: Math.round((minutes / 60) * 10) / 10, focus: 80 };
  });
  return weeks.reverse();
}

export function termsFromAssessments(rows: AssessmentRow[]) {
  const graded = rows.filter((row) => row.status === "graded" && row.score !== null);
  const buckets = new Map<string, number[]>();
  graded.forEach((row) => {
    const date = parseISO(isoDate(row.assessment_date || row.due_date));
    const key = Number.isNaN(date.getTime()) ? "Term" : `T${Math.floor(date.getMonth() / 3) + 1}`;
    const value = percent(row.score, row.maximum_score) ?? 0;
    buckets.set(key, [...(buckets.get(key) ?? []), value]);
  });
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([term, values]) => ({
      term,
      average: Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 10) / 10,
      target: 90,
    }));
}

export function daysUntil(date: string): number {
  if (!date) return 0;
  return Math.max(0, differenceInCalendarDays(parseISO(date), new Date()));
}
