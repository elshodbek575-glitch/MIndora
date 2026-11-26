import { format } from "date-fns";
import type {
  Achievement,
  AppNotification,
  Assessment,
  Certificate,
  Extracurricular,
  Goal,
  LibraryItem,
  Notebook,
  Project,
  RevisionTopic,
  Skill,
  StudySession,
  Subject,
  Task,
} from "@/types";
import type { WorkspaceRows } from "@/services/supabase";
import {
  fullName,
  isoDate,
  mapAchievements,
  mapActivities,
  mapAssessments,
  mapCertificates,
  mapGoals,
  mapLibrary,
  mapNotebooks,
  mapNotifications,
  mapProjects,
  mapRevision,
  mapSessions,
  mapSkillLogs,
  mapSkills,
  mapSubjects,
  mapTasks,
  monthlyStudyFromSessions,
  termsFromAssessments,
  weeklyStudyFromSessions,
} from "@/services/supabase/mappers";

export interface ProfileView {
  id: string;
  name: string;
  firstName: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  program: string;
  school: string;
  gradeLevel: string;
  bio: string;
  location: string;
  phone: string;
  academicAverage: number;
  gpa: number;
  consistency: number;
  studentId: string;
  joined: string;
  theme: "light" | "dark" | "system";
  locale: string;
  weekStartsOn: string;
  notificationPreferences: Record<string, unknown>;
  privacyPreferences: Record<string, unknown>;
}

export interface SkillLogEntry {
  id: string;
  date: string;
  title: string;
  detail: string;
}

export interface WorkspaceData {
  profile: ProfileView;
  subjects: Subject[];
  assessments: Assessment[];
  tasks: Task[];
  goals: Goal[];
  activities: Extracurricular[];
  skills: Skill[];
  skillLogs: SkillLogEntry[];
  projects: Project[];
  certificates: Certificate[];
  achievements: Achievement[];
  library: LibraryItem[];
  notebooks: Notebook[];
  sessions: StudySession[];
  notifications: AppNotification[];
  revisionTopics: RevisionTopic[];
  practiceResults: { id: string; title: string; score: number; maximum: number; takenAt: string }[];
}

export interface WorkspaceAnalytics {
  weeklyStudy: { day: string; hours: number; target: number }[];
  monthlyStudy: { week: string; hours: number; focus: number }[];
  subjectPerformance: { subject: string; score: number; target: number; color: string }[];
  termTrend: { term: string; average: number; target: number }[];
  studySplit: { name: string; value: number; color: string }[];
  insights: {
    studyEfficiency: number;
    consistency: number;
    bestStudyWindow: string;
    averageSessionLength: number;
    focusByHour: { hour: string; focus: number }[];
    improvementNotes: { id: string; title: string; detail: string }[];
  };
  totals: {
    studyHoursWeek: number;
    studyHoursMonth: number;
    completedTasks: number;
    openTasks: number;
    averageAssessment: number;
    activeGoals: number;
    activityHours: number;
    readingProgress: number;
    streakDays: number;
  };
}

const emptyProfile = (email: string): ProfileView => ({
  id: "",
  name: email ? email.split("@")[0] : "Student",
  firstName: email ? (email.split("@")[0].split(/[._-]/)[0] ?? "Student") : "Student",
  email,
  username: "",
  avatarUrl: null,
  program: "",
  school: "",
  gradeLevel: "",
  bio: "",
  location: "",
  phone: "",
  academicAverage: 0,
  gpa: 0,
  consistency: 0,
  studentId: "",
  joined: "",
  theme: "system",
  locale: "en-GB",
  weekStartsOn: "monday",
  notificationPreferences: {},
  privacyPreferences: {},
});

export function buildWorkspace(rows: WorkspaceRows, email: string): WorkspaceData {
  const subjects = mapSubjects(rows.subjects, rows.assessments, rows.revision, rows.sessions);
  const assessments = mapAssessments(rows.assessments);
  const graded = subjects.filter((subject) => subject.grade > 0);
  const average = graded.length
    ? Math.round((graded.reduce((total, subject) => total + subject.grade, 0) / graded.length) * 10) / 10
    : 0;

  const profile: ProfileView = {
    ...emptyProfile(email),
    id: rows.profile?.id ?? "",
    name: fullName(rows.profile) === "Student" ? emptyProfile(email).name : fullName(rows.profile),
    firstName: (fullName(rows.profile) === "Student" ? emptyProfile(email).name : fullName(rows.profile)).split(" ")[0],
    email,
    username: rows.profile?.username ?? "",
    avatarUrl: rows.profile?.avatar_url ?? null,
    program: rows.profile?.program ?? "",
    school: rows.profile?.school_name ?? "",
    gradeLevel: rows.profile?.grade_level ?? "",
    bio: rows.profile?.bio ?? "",
    location: rows.profile?.location ?? "",
    phone: rows.profile?.phone ?? "",
    academicAverage: average,
    gpa: average ? Math.round((average / 100) * 4 * 100) / 100 : 0,
    consistency: 0,
    studentId: rows.profile?.id ? `STU-${rows.profile.id.slice(0, 8).toUpperCase()}` : "",
    joined: rows.profile?.created_at ? format(new Date(rows.profile.created_at), "MMMM yyyy") : "",
    theme: (rows.preferences?.theme as ProfileView["theme"]) ?? "system",
    locale: rows.preferences?.locale ?? "en-GB",
    weekStartsOn: rows.preferences?.week_starts_on ?? "monday",
    notificationPreferences: rows.preferences?.notification_preferences ?? {},
    privacyPreferences: rows.preferences?.privacy_preferences ?? {},
  };

  return {
    profile,
    subjects,
    assessments,
    tasks: mapTasks(rows.tasks),
    goals: mapGoals(rows.goals, rows.milestones),
    activities: mapActivities(rows.activities),
    skills: mapSkills(rows.skills),
    skillLogs: mapSkillLogs(rows.skillLogs),
    projects: mapProjects(rows.projects),
    certificates: mapCertificates(rows.certificates),
    achievements: mapAchievements(rows.certificates),
    library: mapLibrary(rows.library),
    notebooks: mapNotebooks(rows.notebooks, rows.notebookFiles, rows.subjects, rows.signedUrls),
    sessions: mapSessions(rows.sessions),
    notifications: mapNotifications(rows.notifications),
    revisionTopics: mapRevision(rows.revision),
    practiceResults: rows.practiceResults.map((row) => ({
      id: row.id,
      title: row.title,
      score: row.score,
      maximum: row.maximum_score,
      takenAt: isoDate(row.taken_at),
    })),
  };
}

export function computeAnalytics(data: WorkspaceData, rows?: WorkspaceRows): WorkspaceAnalytics {
  const sessionRows = rows?.sessions ?? [];
  const weeklyStudy = sessionRows.length
    ? weeklyStudyFromSessions(sessionRows)
    : data.sessions.length
      ? weeklyStudyFromSessions(
          data.sessions.map((session) => ({
            id: session.id,
            user_id: "",
            subject_id: session.subjectId || null,
            title: session.title,
            duration_minutes: session.durationMinutes ?? 45,
            session_date: session.date ?? isoDate(new Date().toISOString()),
            start_time: session.start,
            end_time: session.end,
            session_type: session.type,
            focus_rating: null,
            notes: "",
            created_at: new Date().toISOString(),
          })),
        )
      : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({ day, hours: 0, target: 3 }));

  const studyHoursWeek = Math.round(weeklyStudy.reduce((total, day) => total + day.hours, 0) * 10) / 10;
  const nonEmptyDays = weeklyStudy.filter((day) => day.hours > 0).length;
  const consistency = Math.round((nonEmptyDays / 7) * 100);

  const bySubject = data.subjects.map((subject) => {
    const hours = sessionRows
      .filter((row) => row.subject_id === subject.id && row.session_type !== "Break")
      .reduce((total, row) => total + row.duration_minutes, 0) / 60;
    return {
      name: subject.name.split(" ")[0],
      value: Math.round(hours * 10) / 10,
      color: subject.color,
    };
  });

  const monthSessions = sessionRows.filter((row) => {
    const date = new Date(row.session_date);
    return Date.now() - date.getTime() < 1000 * 60 * 60 * 24 * 28;
  });
  const studyHoursMonth =
    Math.round((monthSessions.reduce((total, row) => total + row.duration_minutes, 0) / 60) * 10) / 10;

  const focusRatings = sessionRows
    .map((row) => row.focus_rating)
    .filter((rating): rating is number => typeof rating === "number");
  const studyEfficiency = focusRatings.length
    ? Math.round((focusRatings.reduce((total, value) => total + value, 0) / focusRatings.length) * 20)
    : 0;

  const byHour = new Map<string, number[]>();
  sessionRows.forEach((row) => {
    if (!row.start_time || !row.focus_rating) return;
    const hour = row.start_time.slice(0, 2);
    byHour.set(hour, [...(byHour.get(hour) ?? []), row.focus_rating]);
  });
  const focusByHour = [...byHour.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hour, values]) => ({
      hour,
      focus: Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 20),
    }));

  const bestHour = [...byHour.entries()].sort(([, a], [, b]) => {
    const avg = (values: number[]) => values.reduce((total, value) => total + value, 0) / values.length;
    return avg(b) - avg(a);
  })[0];

  const improvements: WorkspaceAnalytics["insights"]["improvementNotes"] = [];
  if (data.assessments.some((assessment) => assessment.status === "overdue")) {
    improvements.push({
      id: "overdue",
      title: "Clear overdue assessments first",
      detail: "Overdue work compounds quickly. Reschedule or submit the oldest item today.",
    });
  }
  if (studyHoursWeek === 0) {
    improvements.push({
      id: "start-sessions",
      title: "Log your first study session",
      detail: "Weekly analytics stay empty until study sessions are recorded. Add one from the planner.",
    });
  }
  const lowSkills = data.skills.filter((skill) => skill.target - skill.level >= 20);
  if (lowSkills.length) {
    improvements.push({
      id: "skills",
      title: `Close the gap in ${lowSkills[0].name}`,
      detail: `${lowSkills[0].target - lowSkills[0].level} points between current and target level. Log a focused practice block.`,
    });
  }
  if (data.tasks.filter((task) => !task.completed).length > 5) {
    improvements.push({
      id: "tasks",
      title: "Reduce open task count",
      detail: "More than five open tasks is usually a sign of over-planning. Finish two before adding more.",
    });
  }

  const assessmentScores = data.assessments
    .filter((assessment) => typeof assessment.score === "number")
    .map((assessment) => assessment.score as number);
  const averageAssessment = assessmentScores.length
    ? Math.round((assessmentScores.reduce((total, value) => total + value, 0) / assessmentScores.length) * 10) / 10
    : 0;

  const activityDays = new Set(
    data.sessions.map((session) => session.date).filter((date): date is string => Boolean(date)),
  );
  let streak = 0;
  for (let index = 0; index < 365; index += 1) {
    const day = new Date();
    day.setDate(day.getDate() - index);
    if (activityDays.has(isoDate(day.toISOString()))) streak += 1;
    else if (index > 0) break;
  }

  return {
    weeklyStudy,
    monthlyStudy: sessionRows.length ? monthlyStudyFromSessions(sessionRows) : [],
    subjectPerformance: data.subjects.map((subject) => ({
      subject: subject.name.split(" ")[0],
      score: subject.grade,
      target: subject.targetGrade ?? 90,
      color: subject.color,
    })),
    termTrend: rows ? termsFromAssessments(rows.assessments) : [],
    studySplit: bySubject.filter((entry) => entry.value > 0),
    insights: {
      studyEfficiency,
      consistency,
      bestStudyWindow: bestHour ? `${bestHour[0]}:00 – ${String(Number(bestHour[0]) + 2).padStart(2, "0")}:00` : "Not enough data",
      averageSessionLength: sessionRows.length
        ? Math.round(
            sessionRows.reduce((total, row) => total + row.duration_minutes, 0) / sessionRows.length,
          )
        : 0,
      focusByHour,
      improvementNotes: improvements,
    },
    totals: {
      studyHoursWeek,
      studyHoursMonth,
      completedTasks: data.tasks.filter((task) => task.completed).length,
      openTasks: data.tasks.filter((task) => !task.completed).length,
      averageAssessment,
      activeGoals: data.goals.filter((goal) => goal.status === "active").length,
      activityHours: Math.round(data.activities.reduce((total, activity) => total + activity.hours, 0)),
      readingProgress: data.library.length
        ? Math.round(data.library.reduce((total, item) => total + item.progress, 0) / data.library.length)
        : 0,
      streakDays: streak,
    },
  };
}
