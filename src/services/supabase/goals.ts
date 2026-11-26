import type { GoalMilestoneRow, GoalRow } from "@/types/database";
import { db, todayIso, unwrap } from "./client";

export async function listGoals(userId: string): Promise<GoalRow[]> {
  return unwrap<GoalRow[]>(
    db().from("goals").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    "Could not load goals.",
  );
}

export async function listGoalMilestones(userId: string): Promise<GoalMilestoneRow[]> {
  return unwrap<GoalMilestoneRow[]>(
    db()
      .from("goal_milestones")
      .select("*")
      .eq("user_id", userId)
      .order("position", { ascending: true }),
    "Could not load goal milestones.",
  );
}

export interface GoalInput {
  title: string;
  description: string;
  category: string;
  targetDate: string;
  milestones: string[];
}

export async function createGoal(
  userId: string,
  input: GoalInput,
): Promise<{ goal: GoalRow; milestones: GoalMilestoneRow[] }> {
  const { data: goal, error } = await db()
    .from("goals")
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      target_date: input.targetDate || todayIso(),
      progress: 0,
      status: "active",
    })
    .select()
    .single();
  if (error) throw new Error(error.message);

  let milestones: GoalMilestoneRow[] = [];
  if (input.milestones.length) {
    const { data, error: milestoneError } = await db()
      .from("goal_milestones")
      .insert(
        input.milestones.map((title, index) => ({
          user_id: userId,
          goal_id: (goal as GoalRow).id,
          title: title.trim(),
          position: index,
          completed: false,
        })),
      )
      .select();
    if (milestoneError) throw new Error(milestoneError.message);
    milestones = (data ?? []) as GoalMilestoneRow[];
  }

  return { goal: goal as GoalRow, milestones };
}

export async function updateGoal(
  userId: string,
  id: string,
  patch: { title?: string; description?: string; category?: string; targetDate?: string; status?: string },
): Promise<GoalRow> {
  const update: Partial<GoalRow> = {};
  if (patch.title !== undefined) update.title = patch.title.trim();
  if (patch.description !== undefined) update.description = patch.description.trim();
  if (patch.category !== undefined) update.category = patch.category;
  if (patch.targetDate !== undefined) update.target_date = patch.targetDate;
  if (patch.status !== undefined) update.status = patch.status;

  const { data, error } = await db()
    .from("goals")
    .update(update)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as GoalRow;
}

export async function deleteGoal(userId: string, id: string): Promise<void> {
  const { error } = await db().from("goals").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function setMilestoneCompleted(
  userId: string,
  id: string,
  completed: boolean,
): Promise<GoalMilestoneRow> {
  const { data, error } = await db()
    .from("goal_milestones")
    .update({
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as GoalMilestoneRow;
}

export async function addMilestone(
  userId: string,
  goalId: string,
  title: string,
  position: number,
): Promise<GoalMilestoneRow> {
  const { data, error } = await db()
    .from("goal_milestones")
    .insert({ user_id: userId, goal_id: goalId, title: title.trim(), position })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as GoalMilestoneRow;
}

export async function deleteMilestone(userId: string, id: string): Promise<void> {
  const { error } = await db().from("goal_milestones").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}
