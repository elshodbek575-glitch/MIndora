import type { ActivityRow, TaskRow } from "@/types/database";
import { db, todayIso, unwrap } from "./client";

export async function listTasks(userId: string): Promise<TaskRow[]> {
  return unwrap<TaskRow[]>(
    db().from("tasks").select("*").eq("user_id", userId).order("due_date", { ascending: true }),
    "Could not load tasks.",
  );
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
  const { data, error } = await db()
    .from("tasks")
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: input.description ?? "",
      subject_id: input.subjectId,
      due_date: input.dueDate || todayIso(),
      priority: input.priority,
      task_type: input.type,
      estimated_minutes: input.estimatedMinutes,
      status: "open",
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as TaskRow;
}

export async function updateTask(
  userId: string,
  id: string,
  patch: Partial<TaskInput> & { completed?: boolean },
): Promise<TaskRow> {
  const update: Partial<TaskRow> = {};
  if (patch.title !== undefined) update.title = patch.title.trim();
  if (patch.subjectId !== undefined) update.subject_id = patch.subjectId;
  if (patch.dueDate !== undefined) update.due_date = patch.dueDate;
  if (patch.priority !== undefined) update.priority = patch.priority;
  if (patch.type !== undefined) update.task_type = patch.type;
  if (patch.estimatedMinutes !== undefined) update.estimated_minutes = patch.estimatedMinutes;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.completed !== undefined) {
    update.status = patch.completed ? "done" : "open";
    update.completed_at = patch.completed ? new Date().toISOString() : null;
  }

  const { data, error } = await db()
    .from("tasks")
    .update(update)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as TaskRow;
}

export async function deleteTask(userId: string, id: string): Promise<void> {
  const { error } = await db().from("tasks").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function listActivities(userId: string): Promise<ActivityRow[]> {
  return unwrap<ActivityRow[]>(
    db()
      .from("activities")
      .select("*")
      .eq("user_id", userId)
      .order("activity_date", { ascending: false }),
    "Could not load activities.",
  );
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
  const { data, error } = await db()
    .from("activities")
    .insert({
      user_id: userId,
      name: input.name.trim(),
      category: input.category,
      description: input.description.trim(),
      role: input.role.trim() || "Member",
      duration_minutes: Math.max(0, Math.round(input.hours * 60)),
      activity_date: input.date || todayIso(),
      next_meeting: input.nextMeeting ?? "",
      highlight: input.highlight ?? "",
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ActivityRow;
}

export async function updateActivity(
  userId: string,
  id: string,
  input: Partial<ActivityInput>,
): Promise<ActivityRow> {
  const patch: Partial<ActivityRow> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.category !== undefined) patch.category = input.category;
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.role !== undefined) patch.role = input.role.trim();
  if (input.hours !== undefined) patch.duration_minutes = Math.max(0, Math.round(input.hours * 60));
  if (input.date !== undefined) patch.activity_date = input.date;
  if (input.nextMeeting !== undefined) patch.next_meeting = input.nextMeeting;
  if (input.highlight !== undefined) patch.highlight = input.highlight;

  const { data, error } = await db()
    .from("activities")
    .update(patch)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ActivityRow;
}

export async function deleteActivity(userId: string, id: string): Promise<void> {
  const { error } = await db().from("activities").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}
