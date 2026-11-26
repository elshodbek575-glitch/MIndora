import {
  achievements,
  assessments,
  certificates,
  extracurriculars,
  projects,
  revisionTopics,
  seedGoals,
  seedLibrary,
  seedNotifications,
  seedNotebooks,
  seedTasks,
  skillHistory,
  skills,
  studentProfile,
  subjects,
  todaySchedule,
} from "@/data/demoData";
import type { ProfileView, SkillLogEntry, WorkspaceData } from "@/services/workspace";

/**
 * Explicit demo workspace.
 *
 * It is only used when Supabase is not configured (or demo mode is enabled and
 * the user chooses it). It never writes to Supabase and is labelled as demo in
 * the UI; real accounts start empty and are never seeded with these rows.
 */
export function createDemoWorkspace(): WorkspaceData {
  const profile: ProfileView = {
    id: "demo-student",
    name: studentProfile.name,
    firstName: studentProfile.firstName,
    email: studentProfile.email,
    username: "aria",
    avatarUrl: null,
    program: studentProfile.program,
    school: studentProfile.school,
    gradeLevel: "Year 12",
    bio: studentProfile.bio,
    location: studentProfile.location,
    phone: studentProfile.phone,
    academicAverage: studentProfile.academicAverage,
    gpa: studentProfile.gpa,
    consistency: 82,
    studentId: studentProfile.studentId,
    joined: studentProfile.joined,
    theme: "system",
    locale: "en-GB",
    weekStartsOn: "monday",
    notificationPreferences: {},
    privacyPreferences: {},
  };

  return {
    profile,
    subjects: subjects.map((subject) => ({ ...subject, targetGrade: 90 })),
    assessments,
    tasks: seedTasks,
    goals: seedGoals,
    activities: extracurriculars,
    skills,
    skillLogs: skillHistory.map<SkillLogEntry>((entry) => ({ ...entry })),
    projects,
    certificates,
    achievements,
    library: seedLibrary,
    notebooks: seedNotebooks,
    sessions: Array.from({ length: 7 }).flatMap((_, dayOffset) => {
      const date = new Date();
      date.setDate(date.getDate() - dayOffset);
      const iso = date.toISOString().slice(0, 10);
      const blocks = dayOffset === 0 ? todaySchedule : todaySchedule.slice(0, 4 - (dayOffset % 2));
      return blocks.map((session, index) => ({
        ...session,
        id: `${session.id}-${iso}`,
        date: iso,
        durationMinutes: index % 3 === 0 ? 90 : 55,
      }));
    }),
    notifications: seedNotifications,
    revisionTopics,
    practiceResults: [],
  };
}
