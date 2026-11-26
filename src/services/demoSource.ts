/**
 * Adapter between the static demo dataset and the service layer.
 * Keeping this indirection means the future Supabase client can slot in
 * without components importing `@/data` directly.
 */
export {
  achievements,
  assessments,
  certificates,
  extracurriculars,
  seedGoals as goals,
  seedLibrary as libraryItems,
  seedNotebooks as notebooks,
  projects,
  skills,
  studentProfile,
  todaySchedule as studySessions,
  subjects,
  seedTasks as tasks,
  weeklyStudy,
} from "@/data/demoData";
