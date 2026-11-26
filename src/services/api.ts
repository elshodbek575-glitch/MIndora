/**
 * Service boundary for StudentOS.
 *
 * Everything the UI needs from a data source is described here as a typed
 * interface. Step 1 ships a demo implementation that resolves against the
 * local seed data. Step 2 adds `supabase.ts` implementing the same contract,
 * so pages can switch without touching presentation code.
 */
import {
  achievements,
  assessments,
  certificates,
  extracurriculars,
  goals,
  libraryItems,
  notebooks,
  projects,
  skills,
  studentProfile,
  studySessions,
  subjects,
  tasks,
  weeklyStudy,
} from "@/services/demoSource";
import type {
  Achievement,
  Assessment,
  Certificate,
  Extracurricular,
  Goal,
  LibraryItem,
  Notebook,
  Project,
  Skill,
  StudySession,
  Subject,
  Task,
} from "@/types";

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  program: string;
  school: string;
  academicAverage: number;
  gpa: number;
}

export interface StudentOsRepository {
  getProfile(): Promise<StudentProfile>;
  listSubjects(): Promise<Subject[]>;
  listAssessments(): Promise<Assessment[]>;
  listTasks(): Promise<Task[]>;
  listGoals(): Promise<Goal[]>;
  listActivities(): Promise<Extracurricular[]>;
  listSkills(): Promise<Skill[]>;
  listProjects(): Promise<Project[]>;
  listCertificates(): Promise<Certificate[]>;
  listAchievements(): Promise<Achievement[]>;
  listLibrary(): Promise<LibraryItem[]>;
  listNotebooks(): Promise<Notebook[]>;
  listStudySessions(): Promise<StudySession[]>;
  getWeeklyStudy(): Promise<{ day: string; hours: number; target: number }[]>;
}

const latency = (value: unknown, ms = 120) =>
  new Promise((resolve) => window.setTimeout(() => resolve(value), ms));

/**
 * Local demo implementation. Deliberately async so the UI is already written
 * against real-world loading states.
 */
export const demoRepository: StudentOsRepository = {
  getProfile: () =>
    latency({
      id: studentProfile.studentId,
      name: studentProfile.name,
      email: studentProfile.email,
      program: studentProfile.program,
      school: studentProfile.school,
      academicAverage: studentProfile.academicAverage,
      gpa: studentProfile.gpa,
    }) as Promise<StudentProfile>,
  listSubjects: () => latency(subjects) as Promise<Subject[]>,
  listAssessments: () => latency(assessments) as Promise<Assessment[]>,
  listTasks: () => latency(tasks) as Promise<Task[]>,
  listGoals: () => latency(goals) as Promise<Goal[]>,
  listActivities: () => latency(extracurriculars) as Promise<Extracurricular[]>,
  listSkills: () => latency(skills) as Promise<Skill[]>,
  listProjects: () => latency(projects) as Promise<Project[]>,
  listCertificates: () => latency(certificates) as Promise<Certificate[]>,
  listAchievements: () => latency(achievements) as Promise<Achievement[]>,
  listLibrary: () => latency(libraryItems) as Promise<LibraryItem[]>,
  listNotebooks: () => latency(notebooks) as Promise<Notebook[]>,
  listStudySessions: () => latency(studySessions) as Promise<StudySession[]>,
  getWeeklyStudy: () =>
    latency(weeklyStudy) as Promise<{ day: string; hours: number; target: number }[]>,
};
