import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { demoAllowed, isFirebaseConfigured } from "@/lib/firebase";
import { createDemoWorkspace } from "@/services/demoWorkspace";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { buildWorkspace, computeAnalytics, type WorkspaceAnalytics, type WorkspaceData } from "@/services/workspace";
import { loadWorkspace, type WorkspaceRows } from "@/services/firebase";
import { subscribeOwned } from "@/services/firebase/client";
import type { NotificationRow, TaskRow } from "@/types/database";
import * as academics from "@/services/firebase/academics";
import * as plannerRepo from "@/services/firebase/planner";
import * as goalsRepo from "@/services/firebase/goals";
import * as studyRepo from "@/services/firebase/studyspace";
import * as libraryRepo from "@/services/firebase/library";
import * as growthRepo from "@/services/firebase/growth";
import * as profileRepo from "@/services/firebase/profile";
import type { ProfileInput } from "@/services/firebase/profile";
import type { Assessment, Goal, Priority, Subject, Task, TaskType } from "@/types";
import { uid } from "@/utils/format";

export type DataStatus = "loading" | "ready" | "error" | "setup";
export type DataMode = "firebase" | "demo";

export interface TaskInput {
  title: string;
  subjectId: string;
  dueDate: string;
  priority: Priority;
  type: TaskType;
  estimatedMinutes: number;
}

export interface GoalInput {
  title: string;
  description: string;
  category: string;
  targetDate: string;
  milestones: { id?: string; title: string; done?: boolean }[];
}

export interface SubjectInput {
  name: string;
  color: string;
  description: string;
  teacher: string;
  targetGrade: number;
  code: string;
  credits: number;
}

export interface AssessmentInput {
  title: string;
  subjectId: string;
  type: Assessment["type"];
  dueDate: string;
  weighting: number;
  status?: Assessment["status"];
  score?: number | null;
  maximumScore?: number | null;
  room?: string;
}

export interface ActivityInput {
  name: string;
  category: "Club" | "Sport" | "Competition" | "Volunteering";
  role: string;
  hours: number;
  description: string;
  nextMeeting?: string;
  highlight?: string;
}

export interface SkillInput {
  name: string;
  category: string;
  level: number;
  target: number;
  note: string;
}

export interface ProjectInput {
  title: string;
  summary: string;
  tags: string[];
  status: "Live" | "In progress" | "Archived";
  link?: string;
}

export interface CertificateInput {
  title: string;
  issuer: string;
  date: string;
  credentialId: string;
  category: "Award" | "Certificate" | "Milestone" | "Recognition";
  skills: string[];
}

export interface LibraryInput {
  title: string;
  author: string;
  type: "Book" | "PDF" | "Article" | "Notes";
  category: string;
  pages?: number;
}

export interface Recommendation {
  id: string;
  title: string;
  detail: string;
  action: string;
  to: string;
  priority: string;
  icon: "target" | "clock" | "trend" | "goal";
}

interface StudentOsContextValue {
  mode: DataMode;
  status: DataStatus;
  error: string | null;
  configured: boolean;
  data: WorkspaceData | null;
  analytics: WorkspaceAnalytics;
  profile: WorkspaceData["profile"] | null;
  subjects: Subject[];
  assessments: Assessment[];
  tasks: Task[];
  goals: Goal[];
  activities: WorkspaceData["activities"];
  skills: WorkspaceData["skills"];
  skillLogs: WorkspaceData["skillLogs"];
  projects: WorkspaceData["projects"];
  certificates: WorkspaceData["certificates"];
  achievements: WorkspaceData["achievements"];
  library: WorkspaceData["library"];
  notebooks: WorkspaceData["notebooks"];
  notifications: WorkspaceData["notifications"];
  revisionTopics: WorkspaceData["revisionTopics"];
  todaySchedule: WorkspaceData["sessions"];
  recommendations: Recommendation[];
  subjectById: (id: string) => Subject;
  refresh: () => Promise<void>;
  // profile
  updateProfile: (input: Partial<ProfileInput>) => Promise<boolean>;
  savePreferences: (input: { theme?: "light" | "dark" | "system"; notifications?: Record<string, unknown>; privacy?: Record<string, unknown>; locale?: string; weekStartsOn?: "monday" | "sunday" }) => Promise<boolean>;
  uploadAvatar: (file: File) => Promise<boolean>;
  // subjects
  addSubject: (input: SubjectInput) => Promise<boolean>;
  updateSubject: (id: string, input: Partial<SubjectInput>) => Promise<boolean>;
  deleteSubject: (id: string) => Promise<boolean>;
  // assessments
  addAssessment: (input: AssessmentInput) => Promise<boolean>;
  updateAssessment: (id: string, input: Partial<AssessmentInput>) => Promise<boolean>;
  deleteAssessment: (id: string) => Promise<boolean>;
  // tasks
  addTask: (input: TaskInput) => Promise<boolean>;
  toggleTask: (id: string) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  // goals
  addGoal: (input: GoalInput) => Promise<boolean>;
  deleteGoal: (id: string) => Promise<boolean>;
  toggleMilestone: (goalId: string, milestoneId: string) => Promise<boolean>;
  addMilestone: (goalId: string, title: string) => Promise<boolean>;
  // activities
  addActivity: (input: ActivityInput) => Promise<boolean>;
  updateActivity: (id: string, input: Partial<ActivityInput>) => Promise<boolean>;
  deleteActivity: (id: string) => Promise<boolean>;
  // skills
  addSkill: (input: SkillInput) => Promise<boolean>;
  updateSkill: (id: string, input: { level?: number; target?: number; note?: string; category?: string }) => Promise<boolean>;
  addSkillLog: (input: { skillId: string | null; description: string; progressChange: number }) => Promise<boolean>;
  // portfolio
  addProject: (input: ProjectInput) => Promise<boolean>;
  updateProject: (id: string, input: Partial<ProjectInput>) => Promise<boolean>;
  deleteProject: (id: string) => Promise<boolean>;
  addCertificate: (input: CertificateInput) => Promise<boolean>;
  deleteCertificate: (id: string) => Promise<boolean>;
  // notebooks
  addNotebook: (input: { title: string; subject: string; summary: string; color: string }) => Promise<boolean>;
  renameNotebook: (id: string, title: string) => Promise<boolean>;
  deleteNotebook: (id: string) => Promise<boolean>;
  uploadNotebookFile: (notebookId: string, file: File, onProgress?: (percent: number) => void) => Promise<boolean>;
  deleteNotebookFile: (sourceId: string) => Promise<boolean>;
  // library
  addLibraryItem: (input: LibraryInput) => Promise<boolean>;
  updateLibraryProgress: (id: string, progress: number) => Promise<boolean>;
  deleteLibraryItem: (id: string) => Promise<boolean>;
  // notifications
  markNotificationRead: (id: string) => Promise<boolean>;
  markAllNotificationsRead: () => Promise<boolean>;
  clearNotifications: () => Promise<boolean>;
  // exams
  addRevisionTopic: (input: { topic: string; assessmentId: string; confidence: "low" | "medium" | "high" }) => Promise<boolean>;
  toggleRevisionTopic: (id: string) => Promise<boolean>;
  setRevisionConfidence: (id: string, confidence: "low" | "medium" | "high") => Promise<boolean>;
  savePracticeResult: (input: { title: string; score: number; maximum: number; durationSeconds: number; assessmentId?: string; subjectId?: string }) => Promise<boolean>;
}

const emptyAnalytics: WorkspaceAnalytics = {
  weeklyStudy: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({ day, hours: 0, target: 3 })),
  monthlyStudy: [],
  subjectPerformance: [],
  termTrend: [],
  studySplit: [],
  insights: {
    studyEfficiency: 0,
    consistency: 0,
    bestStudyWindow: "Not enough data",
    averageSessionLength: 0,
    focusByHour: [],
    improvementNotes: [],
  },
  totals: {
    studyHoursWeek: 0,
    studyHoursMonth: 0,
    completedTasks: 0,
    openTasks: 0,
    averageAssessment: 0,
    activeGoals: 0,
    activityHours: 0,
    readingProgress: 0,
    streakDays: 0,
  },
};

const StudentOsContext = createContext<StudentOsContextValue | null>(null);

export function StudentOsProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const configured = isFirebaseConfigured;
  const mode: DataMode = configured ? "firebase" : "demo";

  const [rows, setRows] = useState<WorkspaceRows | null>(null);
  const [demoData, setDemoData] = useState<WorkspaceData | null>(() =>
    configured ? null : demoAllowed ? createDemoWorkspace() : null,
  );
  const [status, setStatus] = useState<DataStatus>(configured ? "loading" : demoAllowed ? "ready" : "setup");
  const [error, setError] = useState<string | null>(null);

  const email = user?.email ?? "";

  const fail = useCallback(
    (label: string, cause: unknown) => {
      const message = cause instanceof Error ? cause.message : "Unexpected error";
      toast(`${label}: ${message}`, "error");
    },
    [toast],
  );

  const load = useCallback(
    async (userId: string, userEmail: string) => {
      setStatus("loading");
      setError(null);
      try {
        const next = await loadWorkspace(userId);
        setRows(next);
        setStatus("ready");
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "Could not load your workspace.";
        setError(`${message} Signed in as ${userEmail}.`);
        setStatus("error");
      }
    },
    [],
  );

  useEffect(() => {
    if (!configured) return;
    if (authLoading) return;
    if (!user) {
      setRows(null);
      setStatus("ready");
      return;
    }
    void load(user.id, user.email ?? "");
  }, [configured, authLoading, user, load]);

  // Real-time listeners keep the planner and notification menu in sync across
  // tabs and devices. They are scoped to the signed-in uid, like every query.
  const userId = user?.id;
  useEffect(() => {
    if (!configured || !userId) return;
    const stopTasks = subscribeOwned<TaskRow>(
      "tasks",
      userId,
      { orderByField: "due_date" },
      (tasks) => setRows((current) => (current ? { ...current, tasks } : current)),
      () => undefined,
    );
    const stopNotifications = subscribeOwned<NotificationRow>(
      "notifications",
      userId,
      { orderByField: "created_at", direction: "desc", limitTo: 50 },
      (notifications) =>
        setRows((current) => (current ? { ...current, notifications } : current)),
      () => undefined,
    );
    return () => {
      stopTasks();
      stopNotifications();
    };
  }, [configured, userId]);

  const data: WorkspaceData | null = rows ? buildWorkspace(rows, email) : demoData;

  const analytics = useMemo(() => {
    if (!data) return emptyAnalytics;
    return computeAnalytics(data, rows ?? undefined);
  }, [data, rows]);

  const refresh = useCallback(async () => {
    if (!configured || !user) return;
    await load(user.id, user.email ?? "");
  }, [configured, user, load]);

  // ------------------------------------------------------------------ demo
  const updateDemo = useCallback((updater: (current: WorkspaceData) => WorkspaceData) => {
    setDemoData((current) => (current ? updater(current) : current));
  }, []);

  const requireUser = useCallback((): string | null => {
    if (!configured) return null;
    if (!user) {
      toast("Sign in to save changes.", "error");
      return null;
    }
    return user.id;
  }, [configured, user, toast]);

  // ------------------------------------------------------------- reloaders
  const reloadTasks = useCallback(async (userId: string) => {
    const tasks = await plannerRepo.listTasks(userId);
    setRows((current) => (current ? { ...current, tasks } : current));
  }, []);

  const reloadGoals = useCallback(async (userId: string) => {
    const [goals, milestones] = await Promise.all([
      goalsRepo.listGoals(userId),
      goalsRepo.listGoalMilestones(userId),
    ]);
    setRows((current) => (current ? { ...current, goals, milestones } : current));
  }, []);

  const reloadSubjects = useCallback(async (userId: string) => {
    const [subjects, assessments, revision, sessions] = await Promise.all([
      academics.listSubjects(userId),
      academics.listAssessments(userId),
      academics.listRevisionItems(userId),
      academics.listStudySessions(userId),
    ]);
    setRows((current) =>
      current ? { ...current, subjects, assessments, revision, sessions } : current,
    );
  }, []);

  const reloadAssessments = useCallback(async (userId: string) => {
    const [assessments, revision] = await Promise.all([
      academics.listAssessments(userId),
      academics.listRevisionItems(userId),
    ]);
    setRows((current) => (current ? { ...current, assessments, revision } : current));
  }, []);

  const reloadNotebooks = useCallback(async (userId: string) => {
    const [notebooks, notebookFiles] = await Promise.all([
      studyRepo.listNotebooks(userId),
      studyRepo.listNotebookFiles(userId),
    ]);
    const signedUrls = await studyRepo.notebookSignedUrls(notebookFiles).catch(() => ({}));
    setRows((current) =>
      current ? { ...current, notebooks, notebookFiles, signedUrls } : current,
    );
  }, []);

  const reloadLibrary = useCallback(async (userId: string) => {
    const library = await libraryRepo.listLibrary(userId);
    setRows((current) => (current ? { ...current, library } : current));
  }, []);

  const reloadActivities = useCallback(async (userId: string) => {
    const activities = await plannerRepo.listActivities(userId);
    setRows((current) => (current ? { ...current, activities } : current));
  }, []);

  const reloadSkills = useCallback(async (userId: string) => {
    const [skills, skillLogs] = await Promise.all([
      growthRepo.listSkills(userId),
      growthRepo.listSkillLogs(userId),
    ]);
    setRows((current) => (current ? { ...current, skills, skillLogs } : current));
  }, []);

  const reloadPortfolio = useCallback(async (userId: string) => {
    const [projects, certificates] = await Promise.all([
      growthRepo.listProjects(userId),
      growthRepo.listCertificates(userId),
    ]);
    setRows((current) => (current ? { ...current, projects, certificates } : current));
  }, []);

  const reloadNotifications = useCallback(async (userId: string) => {
    const notifications = await profileRepo.listNotifications(userId);
    setRows((current) => (current ? { ...current, notifications } : current));
  }, []);

  const reloadProfile = useCallback(async (userId: string) => {
    const [profile, preferences] = await Promise.all([
      profileRepo.getProfile(userId),
      profileRepo.getPreferences(userId),
    ]);
    setRows((current) => (current ? { ...current, profile, preferences } : current));
  }, []);

  // ----------------------------------------------------------------- tasks
  const addTask = useCallback(
    async (input: TaskInput) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          tasks: [{ ...input, id: uid("task"), completed: false }, ...current.tasks],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await plannerRepo.createTask(userId, {
          title: input.title,
          subjectId: input.subjectId || null,
          dueDate: input.dueDate,
          priority: input.priority,
          type: input.type,
          estimatedMinutes: input.estimatedMinutes,
        });
        await reloadTasks(userId);
        return true;
      } catch (cause) {
        fail("Could not add task", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadTasks, fail],
  );

  const toggleTask = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          tasks: current.tasks.map((task) =>
            task.id === id ? { ...task, completed: !task.completed } : task,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      const previous = rows?.tasks.find((task) => task.id === id);
      if (!previous) return false;
      const completed = previous.status !== "done";
      // Optimistic: the checkbox should feel instant, rolled back on failure.
      setRows((current) =>
        current
          ? {
              ...current,
              tasks: current.tasks.map((task) =>
                task.id === id
                  ? { ...task, status: completed ? "done" : "open", completed_at: completed ? new Date().toISOString() : null }
                  : task,
              ),
            }
          : current,
      );
      try {
        await plannerRepo.updateTask(userId, id, { completed });
        return true;
      } catch (cause) {
        setRows((current) =>
          current
            ? { ...current, tasks: current.tasks.map((task) => (task.id === id ? previous : task)) }
            : current,
        );
        fail("Could not update task", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, rows, fail],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({ ...current, tasks: current.tasks.filter((task) => task.id !== id) }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await plannerRepo.deleteTask(userId, id);
        await reloadTasks(userId);
        return true;
      } catch (cause) {
        fail("Could not delete task", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadTasks, fail],
  );

  // ----------------------------------------------------------------- goals
  const addGoal = useCallback(
    async (input: GoalInput) => {
      if (mode === "demo") {
        updateDemo((current) => {
          const milestones = input.milestones.map((milestone) => ({
            id: milestone.id ?? uid("ms"),
            title: milestone.title,
            done: false,
          }));
          const done = milestones.filter((milestone) => milestone.done).length;
          return {
            ...current,
            goals: [
              {
                id: uid("goal"),
                title: input.title,
                description: input.description,
                category: input.category,
                targetDate: input.targetDate,
                progress: milestones.length ? Math.round((done / milestones.length) * 100) : 0,
                status: "active",
                milestones,
              },
              ...current.goals,
            ],
          };
        });
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await goalsRepo.createGoal(userId, {
          title: input.title,
          description: input.description,
          category: input.category,
          targetDate: input.targetDate,
          milestones: input.milestones.map((milestone) => milestone.title).filter(Boolean),
        });
        await reloadGoals(userId);
        return true;
      } catch (cause) {
        fail("Could not create goal", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadGoals, fail],
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({ ...current, goals: current.goals.filter((goal) => goal.id !== id) }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await goalsRepo.deleteGoal(userId, id);
        await reloadGoals(userId);
        return true;
      } catch (cause) {
        fail("Could not delete goal", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadGoals, fail],
  );

  const toggleMilestone = useCallback(
    async (goalId: string, milestoneId: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          goals: current.goals.map((goal) => {
            if (goal.id !== goalId) return goal;
            const milestones = goal.milestones.map((milestone) =>
              milestone.id === milestoneId ? { ...milestone, done: !milestone.done } : milestone,
            );
            const done = milestones.filter((milestone) => milestone.done).length;
            const progress = milestones.length ? Math.round((done / milestones.length) * 100) : 0;
            return {
              ...goal,
              milestones,
              progress,
              status: progress === 100 ? "completed" : "active",
            };
          }),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      const milestone = rows?.milestones.find((item) => item.id === milestoneId);
      if (!milestone) return false;
      try {
        await goalsRepo.setMilestoneCompleted(userId, milestoneId, !milestone.completed);
        await reloadGoals(userId);
        return true;
      } catch (cause) {
        fail("Could not update milestone", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, rows, reloadGoals, fail],
  );

  const addMilestone = useCallback(
    async (goalId: string, title: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          goals: current.goals.map((goal) =>
            goal.id === goalId
              ? {
                  ...goal,
                  milestones: [...goal.milestones, { id: uid("ms"), title, done: false }],
                }
              : goal,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      const position = (rows?.milestones.filter((item) => item.goal_id === goalId).length ?? 0) + 1;
      try {
        await goalsRepo.addMilestone(userId, goalId, title, position);
        await reloadGoals(userId);
        return true;
      } catch (cause) {
        fail("Could not add milestone", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, rows, reloadGoals, fail],
  );

  // ------------------------------------------------------------- activities
  const addActivity = useCallback(
    async (input: ActivityInput) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          activities: [
            {
              id: uid("act"),
              name: input.name,
              category: input.category,
              role: input.role,
              hours: input.hours,
              description: input.description,
              nextMeeting: input.nextMeeting,
              highlight: input.highlight,
            },
            ...current.activities,
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await plannerRepo.createActivity(userId, {
          ...input,
          date: new Date().toISOString().slice(0, 10),
        });
        await reloadActivities(userId);
        return true;
      } catch (cause) {
        fail("Could not log activity", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadActivities, fail],
  );

  const updateActivity = useCallback(
    async (id: string, input: Partial<ActivityInput>) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          activities: current.activities.map((activity) =>
            activity.id === id ? { ...activity, ...input } : activity,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await plannerRepo.updateActivity(userId, id, input);
        await reloadActivities(userId);
        return true;
      } catch (cause) {
        fail("Could not update activity", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadActivities, fail],
  );

  const deleteActivity = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          activities: current.activities.filter((activity) => activity.id !== id),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await plannerRepo.deleteActivity(userId, id);
        await reloadActivities(userId);
        return true;
      } catch (cause) {
        fail("Could not delete activity", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadActivities, fail],
  );

  // --------------------------------------------------------------- subjects
  const addSubject = useCallback(
    async (input: SubjectInput) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          subjects: [
            ...current.subjects,
            {
              id: uid("sub"),
              name: input.name,
              code: input.code || input.name.slice(0, 4).toUpperCase(),
              teacher: input.teacher,
              color: input.color,
              grade: 0,
              predicted: "—",
              trend: 0,
              credits: input.credits,
              weakTopics: [],
              nextClass: "Not scheduled",
              description: input.description,
              targetGrade: input.targetGrade,
            },
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await academics.createSubject(userId, input);
        await reloadSubjects(userId);
        return true;
      } catch (cause) {
        fail("Could not add subject", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadSubjects, fail],
  );

  const updateSubject = useCallback(
    async (id: string, input: Partial<SubjectInput>) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          subjects: current.subjects.map((subject) =>
            subject.id === id
              ? {
                  ...subject,
                  name: input.name ?? subject.name,
                  teacher: input.teacher ?? subject.teacher,
                  color: input.color ?? subject.color,
                  credits: input.credits ?? subject.credits,
                  description: input.description ?? subject.description,
                  targetGrade: input.targetGrade ?? subject.targetGrade,
                }
              : subject,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await academics.updateSubject(userId, id, input);
        await reloadSubjects(userId);
        return true;
      } catch (cause) {
        fail("Could not update subject", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadSubjects, fail],
  );

  const deleteSubject = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          subjects: current.subjects.filter((subject) => subject.id !== id),
          assessments: current.assessments.filter((assessment) => assessment.subjectId !== id),
          notebooks: current.notebooks.filter((notebook) => notebook.subjectId !== id),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await academics.deleteSubject(userId, id);
        await reloadSubjects(userId);
        return true;
      } catch (cause) {
        fail("Could not delete subject", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadSubjects, fail],
  );

  // ------------------------------------------------------------ assessments
  const addAssessment = useCallback(
    async (input: AssessmentInput) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          assessments: [
            {
              id: uid("assess"),
              title: input.title,
              subjectId: input.subjectId,
              type: input.type,
              dueDate: input.dueDate,
              weighting: input.weighting,
              status: input.status ?? "upcoming",
              score: input.score ?? undefined,
              room: input.room,
            },
            ...current.assessments,
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await academics.createAssessment(userId, {
          title: input.title,
          subjectId: input.subjectId || null,
          type: input.type,
          dueDate: input.dueDate,
          weighting: input.weighting,
          status: input.status ?? "upcoming",
          score: input.score ?? null,
          maximumScore: input.maximumScore ?? 100,
          room: input.room,
        });
        await reloadAssessments(userId);
        await reloadSubjects(userId);
        return true;
      } catch (cause) {
        fail("Could not add assessment", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadAssessments, reloadSubjects, fail],
  );

  const updateAssessment = useCallback(
    async (id: string, input: Partial<AssessmentInput>) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          assessments: current.assessments.map((assessment) =>
            assessment.id === id
              ? {
                  ...assessment,
                  title: input.title ?? assessment.title,
                  subjectId: input.subjectId ?? assessment.subjectId,
                  type: input.type ?? assessment.type,
                  dueDate: input.dueDate ?? assessment.dueDate,
                  weighting: input.weighting ?? assessment.weighting,
                  status: input.status ?? assessment.status,
                  score: input.score ?? assessment.score,
                  room: input.room ?? assessment.room,
                }
              : assessment,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await academics.updateAssessment(userId, id, {
          ...input,
          subjectId: input.subjectId || null,
        });
        await reloadAssessments(userId);
        await reloadSubjects(userId);
        return true;
      } catch (cause) {
        fail("Could not update assessment", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadAssessments, reloadSubjects, fail],
  );

  const deleteAssessment = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          assessments: current.assessments.filter((assessment) => assessment.id !== id),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await academics.deleteAssessment(userId, id);
        await reloadAssessments(userId);
        await reloadSubjects(userId);
        return true;
      } catch (cause) {
        fail("Could not delete assessment", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadAssessments, reloadSubjects, fail],
  );

  // ---------------------------------------------------------------- skills
  const addSkill = useCallback(
    async (input: SkillInput) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          skills: [
            ...current.skills,
            {
              id: uid("skill"),
              name: input.name,
              category: input.category,
              level: input.level,
              target: input.target,
              note: input.note,
              lastUpdated: new Date().toISOString().slice(0, 10),
            },
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await growthRepo.createSkill(userId, { ...input, description: input.note });
        await reloadSkills(userId);
        return true;
      } catch (cause) {
        fail("Could not add skill", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadSkills, fail],
  );

  const updateSkill = useCallback(
    async (id: string, input: { level?: number; target?: number; note?: string; category?: string }) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          skills: current.skills.map((skill) =>
            skill.id === id
              ? {
                  ...skill,
                  level: input.level ?? skill.level,
                  target: input.target ?? skill.target,
                  note: input.note ?? skill.note,
                  category: input.category ?? skill.category,
                  lastUpdated: new Date().toISOString().slice(0, 10),
                }
              : skill,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await growthRepo.updateSkill(userId, id, {
          level: input.level,
          target: input.target,
          description: input.note,
          category: input.category,
        });
        await reloadSkills(userId);
        return true;
      } catch (cause) {
        fail("Could not update skill", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadSkills, fail],
  );

  const addSkillLog = useCallback(
    async (input: { skillId: string | null; description: string; progressChange: number }) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          skillLogs: [
            {
              id: uid("log"),
              date: new Date().toISOString().slice(0, 10),
              title: input.description,
              detail: input.progressChange
                ? `${input.progressChange > 0 ? "+" : ""}${input.progressChange}% proficiency`
                : "Development entry",
            },
            ...current.skillLogs,
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await growthRepo.createSkillLog(userId, input);
        await reloadSkills(userId);
        return true;
      } catch (cause) {
        fail("Could not save development entry", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadSkills, fail],
  );

  // ------------------------------------------------------------- portfolio
  const addProject = useCallback(
    async (input: ProjectInput) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          projects: [
            {
              id: uid("proj"),
              title: input.title,
              summary: input.summary,
              tags: input.tags,
              status: input.status,
              updated: new Date().toISOString().slice(0, 10),
              link: input.link,
            },
            ...current.projects,
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await growthRepo.createProject(userId, {
          title: input.title,
          description: input.summary,
          technologies: input.tags,
          status: input.status,
          projectUrl: input.link ?? null,
        });
        await reloadPortfolio(userId);
        return true;
      } catch (cause) {
        fail("Could not add project", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadPortfolio, fail],
  );

  const updateProject = useCallback(
    async (id: string, input: Partial<ProjectInput>) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          projects: current.projects.map((project) =>
            project.id === id
              ? {
                  ...project,
                  title: input.title ?? project.title,
                  summary: input.summary ?? project.summary,
                  tags: input.tags ?? project.tags,
                  status: input.status ?? project.status,
                  link: input.link ?? project.link,
                }
              : project,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await growthRepo.updateProject(userId, id, {
          title: input.title,
          description: input.summary,
          technologies: input.tags,
          status: input.status,
          projectUrl: input.link,
        });
        await reloadPortfolio(userId);
        return true;
      } catch (cause) {
        fail("Could not update project", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadPortfolio, fail],
  );

  const deleteProject = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          projects: current.projects.filter((project) => project.id !== id),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await growthRepo.deleteProject(userId, id);
        await reloadPortfolio(userId);
        return true;
      } catch (cause) {
        fail("Could not delete project", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadPortfolio, fail],
  );

  const addCertificate = useCallback(
    async (input: CertificateInput) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          certificates: [
            {
              id: uid("cert"),
              title: input.title,
              issuer: input.issuer,
              date: input.date,
              credentialId: input.credentialId,
              skills: input.skills,
              category: input.category,
            },
            ...current.certificates,
          ],
          achievements: [
            {
              id: uid("ach"),
              title: input.title,
              issuer: input.issuer,
              date: input.date,
              type: input.category,
            },
            ...current.achievements,
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await growthRepo.createCertificate(userId, { ...input, issueDate: input.date });
        await reloadPortfolio(userId);
        return true;
      } catch (cause) {
        fail("Could not add certificate", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadPortfolio, fail],
  );

  const deleteCertificate = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          certificates: current.certificates.filter((certificate) => certificate.id !== id),
          achievements: current.achievements.filter((achievement) => achievement.id !== id),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await growthRepo.deleteCertificate(userId, id);
        await reloadPortfolio(userId);
        return true;
      } catch (cause) {
        fail("Could not delete certificate", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadPortfolio, fail],
  );

  // ------------------------------------------------------------- notebooks
  const addNotebook = useCallback(
    async (input: { title: string; subject: string; summary: string; color: string }) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          notebooks: [
            {
              id: uid("notebook"),
              title: input.title,
              subject: input.subject,
              summary: input.summary,
              color: input.color,
              sources: [],
              pages: 0,
              updated: new Date().toISOString().slice(0, 10),
            },
            ...current.notebooks,
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      const subjectId = data?.subjects.find((subject) => subject.name === input.subject)?.id ?? null;
      try {
        await studyRepo.createNotebook(userId, {
          title: input.title,
          subjectId,
          description: input.summary,
          color: input.color,
        });
        await reloadNotebooks(userId);
        return true;
      } catch (cause) {
        fail("Could not create notebook", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, data, reloadNotebooks, fail],
  );

  const renameNotebook = useCallback(
    async (id: string, title: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          notebooks: current.notebooks.map((notebook) =>
            notebook.id === id ? { ...notebook, title } : notebook,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await studyRepo.updateNotebook(userId, id, { title });
        await reloadNotebooks(userId);
        return true;
      } catch (cause) {
        fail("Could not rename notebook", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadNotebooks, fail],
  );

  const deleteNotebook = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          notebooks: current.notebooks.filter((notebook) => notebook.id !== id),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await studyRepo.deleteNotebook(userId, id);
        await reloadNotebooks(userId);
        return true;
      } catch (cause) {
        fail("Could not delete notebook", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadNotebooks, fail],
  );

  const uploadNotebookFile = useCallback(
    async (notebookId: string, file: File, onProgress?: (percent: number) => void) => {
      if (mode === "demo") {
        toast("Demo mode does not upload files. Connect Firebase to store documents.", "error");
        return false;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await studyRepo.uploadNotebookFile(userId, notebookId, file, onProgress);
        await reloadNotebooks(userId);
        return true;
      } catch (cause) {
        fail(`Upload failed for ${file.name}`, cause);
        return false;
      }
    },
    [mode, toast, requireUser, reloadNotebooks, fail],
  );

  const deleteNotebookFile = useCallback(
    async (sourceId: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          notebooks: current.notebooks.map((notebook) => ({
            ...notebook,
            sources: notebook.sources.filter((source) => source.id !== sourceId),
          })),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      const file = rows?.notebookFiles.find((item) => item.id === sourceId);
      if (!file) return false;
      try {
        await studyRepo.deleteNotebookFile(userId, file);
        await reloadNotebooks(userId);
        return true;
      } catch (cause) {
        fail("Could not delete file", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, rows, reloadNotebooks, fail],
  );

  // --------------------------------------------------------------- library
  const addLibraryItem = useCallback(
    async (input: LibraryInput) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          library: [
            {
              id: uid("lib"),
              title: input.title,
              author: input.author,
              type: input.type,
              category: input.category,
              pages: input.pages,
              progress: 0,
              addedAt: new Date().toISOString().slice(0, 10),
            },
            ...current.library,
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await libraryRepo.createLibraryItem(userId, {
          title: input.title,
          author: input.author,
          type: input.type,
          category: input.category,
          pages: input.pages,
        });
        await reloadLibrary(userId);
        return true;
      } catch (cause) {
        fail("Could not add library item", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadLibrary, fail],
  );

  const updateLibraryProgress = useCallback(
    async (id: string, progress: number) => {
      const bounded = Math.max(0, Math.min(100, Math.round(progress)));
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          library: current.library.map((item) =>
            item.id === id ? { ...item, progress: bounded } : item,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await libraryRepo.updateLibraryItem(userId, id, { progress: bounded });
        await reloadLibrary(userId);
        return true;
      } catch (cause) {
        fail("Could not update reading progress", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadLibrary, fail],
  );

  const deleteLibraryItem = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          library: current.library.filter((item) => item.id !== id),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await libraryRepo.deleteLibraryItem(userId, id);
        await reloadLibrary(userId);
        return true;
      } catch (cause) {
        fail("Could not remove library item", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadLibrary, fail],
  );

  // --------------------------------------------------------- notifications
  const markNotificationRead = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          notifications: current.notifications.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await profileRepo.setNotificationRead(userId, id, true);
        await reloadNotifications(userId);
        return true;
      } catch (cause) {
        fail("Could not update notification", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadNotifications, fail],
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (mode === "demo") {
      updateDemo((current) => ({
        ...current,
        notifications: current.notifications.map((item) => ({ ...item, read: true })),
      }));
      return true;
    }
    const userId = requireUser();
    if (!userId) return false;
    try {
      await profileRepo.setAllNotificationsRead(userId);
      await reloadNotifications(userId);
      return true;
    } catch (cause) {
      fail("Could not mark notifications read", cause);
      return false;
    }
  }, [mode, updateDemo, requireUser, reloadNotifications, fail]);

  const clearNotifications = useCallback(async () => {
    if (mode === "demo") {
      updateDemo((current) => ({ ...current, notifications: [] }));
      return true;
    }
    const userId = requireUser();
    if (!userId) return false;
    try {
      await profileRepo.clearNotifications(userId);
      await reloadNotifications(userId);
      return true;
    } catch (cause) {
      fail("Could not clear notifications", cause);
      return false;
    }
  }, [mode, updateDemo, requireUser, reloadNotifications, fail]);

  // ------------------------------------------------------------------ exams
  const addRevisionTopic = useCallback(
    async (input: { topic: string; assessmentId: string; confidence: "low" | "medium" | "high" }) => {
      if (mode === "demo") {
        updateDemo((current) => {
          const assessment = current.assessments.find((item) => item.id === input.assessmentId);
          return {
            ...current,
            revisionTopics: [
              ...current.revisionTopics,
              {
                id: uid("rev"),
                examId: input.assessmentId,
                subjectId: assessment?.subjectId ?? "",
                topic: input.topic,
                confidence: input.confidence,
                done: false,
              },
            ],
          };
        });
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        const assessment = rows?.assessments.find((item) => item.id === input.assessmentId);
        await academics.createRevisionItem(userId, {
          topic: input.topic,
          assessmentId: input.assessmentId || null,
          subjectId: assessment?.subject_id ?? null,
          confidence: input.confidence,
        });
        await reloadAssessments(userId);
        await reloadSubjects(userId);
        return true;
      } catch (cause) {
        fail("Could not save revision topic", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, rows, reloadAssessments, reloadSubjects, fail],
  );

  const toggleRevisionTopic = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          revisionTopics: current.revisionTopics.map((topic) =>
            topic.id === id ? { ...topic, done: !topic.done } : topic,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      const item = rows?.revision.find((topic) => topic.id === id);
      if (!item) return false;
      try {
        await academics.updateRevisionItem(userId, id, { isCompleted: !item.is_completed });
        await reloadAssessments(userId);
        await reloadSubjects(userId);
        return true;
      } catch (cause) {
        fail("Could not update revision topic", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, rows, reloadAssessments, reloadSubjects, fail],
  );

  const setRevisionConfidence = useCallback(
    async (id: string, confidence: "low" | "medium" | "high") => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          revisionTopics: current.revisionTopics.map((topic) =>
            topic.id === id ? { ...topic, confidence } : topic,
          ),
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await academics.updateRevisionItem(userId, id, { confidence });
        await reloadAssessments(userId);
        await reloadSubjects(userId);
        return true;
      } catch (cause) {
        fail("Could not update confidence", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadAssessments, reloadSubjects, fail],
  );

  const savePracticeResult = useCallback(
    async (input: { title: string; score: number; maximum: number; durationSeconds: number; assessmentId?: string; subjectId?: string }) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          practiceResults: [
            {
              id: uid("practice"),
              title: input.title,
              score: input.score,
              maximum: input.maximum,
              takenAt: new Date().toISOString().slice(0, 10),
            },
            ...current.practiceResults,
          ],
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await academics.savePracticeResult(userId, {
          title: input.title,
          score: input.score,
          maximumScore: input.maximum,
          durationSeconds: input.durationSeconds,
          subjectId: input.subjectId ?? null,
          assessmentId: input.assessmentId ?? null,
        });
        const practiceResults = await academics.listPracticeResults(userId);
        setRows((current) => (current ? { ...current, practiceResults } : current));
        return true;
      } catch (cause) {
        fail("Could not save practice result", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, fail],
  );

  // ---------------------------------------------------------------- profile
  const updateProfile = useCallback(
    async (input: Partial<ProfileInput>) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          profile: {
            ...current.profile,
            name: input.fullName ?? current.profile.name,
            firstName: (input.fullName ?? current.profile.name).split(" ")[0],
            program: input.program ?? current.profile.program,
            school: input.schoolName ?? current.profile.school,
            bio: input.bio ?? current.profile.bio,
            location: input.location ?? current.profile.location,
            phone: input.phone ?? current.profile.phone,
            gradeLevel: input.gradeLevel ?? current.profile.gradeLevel,
            username: input.username ?? current.profile.username,
            avatarUrl: input.avatarUrl ?? current.profile.avatarUrl,
          },
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await profileRepo.updateProfile(userId, input);
        await reloadProfile(userId);
        return true;
      } catch (cause) {
        fail("Could not save profile", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadProfile, fail],
  );

  const savePreferences = useCallback(
    async (input: { theme?: "light" | "dark" | "system"; notifications?: Record<string, unknown>; privacy?: Record<string, unknown>; locale?: string; weekStartsOn?: "monday" | "sunday" }) => {
      if (mode === "demo") {
        updateDemo((current) => ({
          ...current,
          profile: {
            ...current.profile,
            theme: input.theme ?? current.profile.theme,
            locale: input.locale ?? current.profile.locale,
            weekStartsOn: input.weekStartsOn ?? current.profile.weekStartsOn,
            notificationPreferences: input.notifications ?? current.profile.notificationPreferences,
            privacyPreferences: input.privacy ?? current.profile.privacyPreferences,
          },
        }));
        return true;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        await profileRepo.savePreferences(userId, input);
        await reloadProfile(userId);
        return true;
      } catch (cause) {
        fail("Could not save preferences", cause);
        return false;
      }
    },
    [mode, updateDemo, requireUser, reloadProfile, fail],
  );

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (mode === "demo") {
        toast("Demo mode does not upload images. Connect Firebase to store an avatar.", "error");
        return false;
      }
      const userId = requireUser();
      if (!userId) return false;
      try {
        const url = await profileRepo.saveAvatar(userId, file);
        await profileRepo.updateProfile(userId, { avatarUrl: url });
        await reloadProfile(userId);
        return true;
      } catch (cause) {
        fail("Could not upload avatar", cause);
        return false;
      }
    },
    [mode, toast, requireUser, reloadProfile, fail],
  );

  const subjectById = useCallback(
    (id: string): Subject =>
      data?.subjects.find((subject) => subject.id === id) ?? {
        id: id || "unassigned",
        name: "General",
        code: "—",
        teacher: "",
        color: "#94A3B8",
        grade: 0,
        predicted: "—",
        trend: 0,
        credits: 0,
        weakTopics: [],
        nextClass: "Not scheduled",
      },
    [data],
  );

  const todaySchedule = useMemo(() => {
    if (!data) return [];
    const today = new Date().toISOString().slice(0, 10);
    return data.sessions
      .filter((session) => session.date === today)
      .sort((a, b) => a.start.localeCompare(b.start));
  }, [data]);

  const recommendations = useMemo<Recommendation[]>(() => {
    if (!data) return [];
    const next: Recommendation[] = [];
    const dueAssessment = [...data.assessments]
      .filter((assessment) => assessment.status !== "graded")
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
    if (dueAssessment) {
      next.push({
        id: "assessment",
        title: `Prepare for ${dueAssessment.title}`,
        detail: `Due ${dueAssessment.dueDate}. Weighting ${dueAssessment.weighting}%.`,
        action: "Open exam prep",
        to: "/exams",
        priority: "Due soon",
        icon: "clock",
      });
    }
    const highTask = data.tasks
      .filter((task) => !task.completed && task.priority === "high")
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
    if (highTask) {
      next.push({
        id: "task",
        title: highTask.title,
        detail: `High priority · due ${highTask.dueDate} · about ${highTask.estimatedMinutes} minutes.`,
        action: "Open planner",
        to: "/planner",
        priority: "High impact",
        icon: "target",
      });
    }
    const weakSubject = [...data.subjects]
      .filter((subject) => subject.grade > 0 && subject.grade < (subject.targetGrade ?? 90))
      .sort((a, b) => a.grade - b.grade)[0];
    if (weakSubject) {
      next.push({
        id: "subject",
        title: `Lift ${weakSubject.name} toward target`,
        detail: `Averaging ${weakSubject.grade}% against a ${weakSubject.targetGrade ?? 90}% target.`,
        action: "Review subject",
        to: "/academics",
        priority: "Grade lift",
        icon: "trend",
      });
    }
    const goal = data.goals.find((item) => item.status === "active");
    if (goal) {
      next.push({
        id: "goal",
        title: goal.title,
        detail: `${goal.progress}% complete · target ${
          goal.milestones.filter((milestone) => !milestone.done).length
        } open milestones.`,
        action: "Update goal",
        to: "/goals",
        priority: "Goal",
        icon: "goal",
      });
    }
    if (!next.length) {
      next.push({
        id: "onboarding",
        title: "Add your first subject",
        detail: "Grades, assessments and analytics all build from your subjects.",
        action: "Open academics",
        to: "/academics",
        priority: "Get started",
        icon: "target",
      });
    }
    return next.slice(0, 4);
  }, [data]);

  const value = useMemo<StudentOsContextValue>(
    () => ({
      mode,
      status,
      error,
      configured,
      data,
      analytics,
      profile: data?.profile ?? null,
      subjects: data?.subjects ?? [],
      assessments: data?.assessments ?? [],
      tasks: data?.tasks ?? [],
      goals: data?.goals ?? [],
      activities: data?.activities ?? [],
      skills: data?.skills ?? [],
      skillLogs: data?.skillLogs ?? [],
      projects: data?.projects ?? [],
      certificates: data?.certificates ?? [],
      achievements: data?.achievements ?? [],
      library: data?.library ?? [],
      notebooks: data?.notebooks ?? [],
      notifications: data?.notifications ?? [],
      revisionTopics: data?.revisionTopics ?? [],
      todaySchedule,
      recommendations,
      subjectById,
      refresh,
      updateProfile,
      savePreferences,
      uploadAvatar,
      addSubject,
      updateSubject,
      deleteSubject,
      addAssessment,
      updateAssessment,
      deleteAssessment,
      addTask,
      toggleTask,
      deleteTask,
      addGoal,
      deleteGoal,
      toggleMilestone,
      addMilestone,
      addActivity,
      updateActivity,
      deleteActivity,
      addSkill,
      updateSkill,
      addSkillLog,
      addProject,
      updateProject,
      deleteProject,
      addCertificate,
      deleteCertificate,
      addNotebook,
      renameNotebook,
      deleteNotebook,
      uploadNotebookFile,
      deleteNotebookFile,
      addLibraryItem,
      updateLibraryProgress,
      deleteLibraryItem,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      addRevisionTopic,
      toggleRevisionTopic,
      setRevisionConfidence,
      savePracticeResult,
    }),
    [
      mode,
      status,
      error,
      configured,
      data,
      analytics,
      todaySchedule,
      recommendations,
      subjectById,
      refresh,
      updateProfile,
      savePreferences,
      uploadAvatar,
      addSubject,
      updateSubject,
      deleteSubject,
      addAssessment,
      updateAssessment,
      deleteAssessment,
      addTask,
      toggleTask,
      deleteTask,
      addGoal,
      deleteGoal,
      toggleMilestone,
      addMilestone,
      addActivity,
      updateActivity,
      deleteActivity,
      addSkill,
      updateSkill,
      addSkillLog,
      addProject,
      updateProject,
      deleteProject,
      addCertificate,
      deleteCertificate,
      addNotebook,
      renameNotebook,
      deleteNotebook,
      uploadNotebookFile,
      deleteNotebookFile,
      addLibraryItem,
      updateLibraryProgress,
      deleteLibraryItem,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      addRevisionTopic,
      toggleRevisionTopic,
      setRevisionConfidence,
      savePracticeResult,
    ],
  );

  return <StudentOsContext.Provider value={value}>{children}</StudentOsContext.Provider>;
}

export function useStudentOs(): StudentOsContextValue {
  const context = useContext(StudentOsContext);
  if (!context) throw new Error("useStudentOs must be used inside StudentOsProvider");
  return context;
}

/** Backwards-compatible alias while older components are migrated. */
export const useDemoData = useStudentOs;
