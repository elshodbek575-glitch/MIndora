import type { ActivityRow, TaskRow } from "@/types/database";
import { COLLECTIONS } from "@/types/database";
import { createOwned, deleteOwned, getOwned, listOwned, nowIso, todayIso, updateOwned } from "./client";

export async function listTasks(userId: string): Promise<TaskRow[]> {
  return listOwned<TaskRow>(COLLECTIONS.tasks, userId, { orderByField: "due_date" });
}

export interface TaskInput {
  title: string;
  subjectId: string | null;
  dueDate: string;
  priority: "high" | "medium" | "low";
  type: "homework" | "assignment" | "study" | "personal";
  estimatedMinutes: number;
  description?: string;
}

export async function createTask(userId: string, input: TaskInput): Promise<TaskRow> {
  const created = nowIso();
  return createOwned(
    COLLECTIONS.tasks,
    {
      user_id: userId,
      title: input.title.trim(),
      description: input.description ?? "",
      subject_id: input.subjectId,
      due_date: input.dueDate || todayIso(),
      priority: input.priority,
      task_type: input.type,
      estimated_minutes: input.estimatedMinutes,
      status: "open",
      completed_at: null,
      created_at: created,
      updated_at: created,
    },
    "Could not create that task.",
  );
}

export async function updateTask(
  userId: string,
  id: string,
  patch: Partial<TaskInput> & { completed?: boolean },
): Promise<TaskRow> {
  const update: Record<string, unknown> = { updated_at: nowIso() };
  if (patch.title !== undefined) update.title = patch.title.trim();
  if (patch.subjectId !== undefined) update.subject_id = patch.subjectId;
  if (patch.dueDate !== undefined) update.due_date = patch.dueDate;
  if (patch.priority !== undefined) update.priority = patch.priority;
  if (patch.type !== undefined) update.task_type = patch.type;
  if (patch.estimatedMinutes !== undefined) update.estimated_minutes = patch.estimatedMinutes;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.completed !== undefined) {
    update.status = patch.completed ? "done" : "open";
    update.completed_at = patch.completed ? nowIso() : null;
  }

  await updateOwned(COLLECTIONS.tasks, id, update, "Could not update that task.");
  const updated = await getOwned<TaskRow>(COLLECTIONS.tasks, id, userId);
  if (!updated) throw new Error("That task no longer exists.");
  return updated;
}

export async function deleteTask(_userId: string, id: string): Promise<void> {
  await deleteOwned(COLLECTIONS.tasks, id, "Could not delete that task.");
}

export async function listActivities(userId: string): Promise<ActivityRow[]> {
  return listOwned<ActivityRow>(COLLECTIONS.activities, userId, {
    orderByField: "activity_date",
    direction: "desc",
  });
}

export interface ActivityInput {
  name: string;
  category: "Club" | "Sport" | "Competition" | "Volunteering";
  description: string;
  role: string;
  hours: number;
  date: string;
  nextMeeting?: string;
  highlight?: string;
}

export async function createActivity(userId: string, input: ActivityInput): Promise<ActivityRow> {
  return createOwned(
    COLLECTIONS.activities,
    {
      user_id: userId,
      name: input.name.trim(),
      category: input.category,
      description: input.description.trim(),
      role: input.role.trim() || "Member",
      duration_minutes: Math.max(0, Math.round(input.hours * 60)),
      activity_date: input.date || todayIso(),
      next_meeting: input.nextMeeting ?? "",
      highlight: input.highlight ?? "",
      created_at: nowIso(),
    },
    "Could not log that activity.",
  );
}

export async function updateActivity(
  userId: string,
  id: string,
  input: Partial<ActivityInput>,
): Promise<ActivityRow> {
  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.category !== undefined) patch.category = input.category;
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.role !== undefined) patch.role = input.role.trim();
  if (input.hours !== undefined) patch.duration_minutes = Math.max(0, Math.round(input.hours * 60));
  if (input.date !== undefined) patch.activity_date = input.date;
  if (input.nextMeeting !== undefined) patch.next_meeting = input.nextMeeting;
  if (input.highlight !== undefined) patch.highlight = input.highlight;

  await updateOwned(COLLECTIONS.activities, id, patch, "Could not update that activity.");
  const updated = await getOwned<ActivityRow>(COLLECTIONS.activities, id, userId);
  if (!updated) throw new Error("That activity no longer exists.");
  return updated;
}

export async function deleteActivity(_userId: string, id: string): Promise<void> {
  await deleteOwned(COLLECTIONS.activities, id, "Could not delete that activity.");
}
