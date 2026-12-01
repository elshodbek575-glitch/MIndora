import type { GoalMilestoneRow, GoalRow } from "@/types/database";
import { COLLECTIONS } from "@/types/database";
import {
  createOwned,
  deleteDocuments,
  deleteOwned,
  getOwned,
  listOwned,
  nowIso,
  todayIso,
  updateOwned,
} from "./client";

export async function listGoals(userId: string): Promise<GoalRow[]> {
  return listOwned<GoalRow>(COLLECTIONS.goals, userId, {
    orderByField: "created_at",
    direction: "desc",
  });
}

export async function listGoalMilestones(userId: string): Promise<GoalMilestoneRow[]> {
  return listOwned<GoalMilestoneRow>(COLLECTIONS.goalMilestones, userId, {
    orderByField: "position",
  });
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
  const created = nowIso();
  const goal = await createOwned(
    COLLECTIONS.goals,
    {
      user_id: userId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      target_date: input.targetDate || todayIso(),
      progress: 0,
      status: "active",
      created_at: created,
      updated_at: created,
    },
    "Could not create that goal.",
  );

  const milestones = await Promise.all(
    input.milestones
      .filter((title) => title.trim())
      .map((title, index) =>
        createOwned(
          COLLECTIONS.goalMilestones,
          {
            user_id: userId,
            goal_id: goal.id,
            title: title.trim(),
            completed: false,
            completed_at: null,
            position: index,
            created_at: created,
          },
          "Could not add that milestone.",
        ),
      ),
  );

  return { goal, milestones };
}

export async function updateGoal(
  userId: string,
  id: string,
  patch: { title?: string; description?: string; category?: string; targetDate?: string; status?: string },
): Promise<GoalRow> {
  const update: Record<string, unknown> = { updated_at: nowIso() };
  if (patch.title !== undefined) update.title = patch.title.trim();
  if (patch.description !== undefined) update.description = patch.description.trim();
  if (patch.category !== undefined) update.category = patch.category;
  if (patch.targetDate !== undefined) update.target_date = patch.targetDate;
  if (patch.status !== undefined) update.status = patch.status;

  await updateOwned(COLLECTIONS.goals, id, update, "Could not update that goal.");
  const updated = await getOwned<GoalRow>(COLLECTIONS.goals, id, userId);
  if (!updated) throw new Error("That goal no longer exists.");
  return updated;
}

export async function deleteGoal(userId: string, id: string): Promise<void> {
  const milestones = await listOwned<GoalMilestoneRow>(COLLECTIONS.goalMilestones, userId, {
    filters: [{ field: "goal_id", value: id }],
  });
  await deleteDocuments(
    COLLECTIONS.goalMilestones,
    milestones.map((row) => row.id),
    "Could not delete that goal.",
  );
  await deleteOwned(COLLECTIONS.goals, id, "Could not delete that goal.");
}

export async function setMilestoneCompleted(
  userId: string,
  id: string,
  completed: boolean,
): Promise<GoalMilestoneRow> {
  await updateOwned(
    COLLECTIONS.goalMilestones,
    id,
    { completed, completed_at: completed ? nowIso() : null },
    "Could not update that milestone.",
  );
  const updated = await getOwned<GoalMilestoneRow>(COLLECTIONS.goalMilestones, id, userId);
  if (!updated) throw new Error("That milestone no longer exists.");
  return updated;
}

export async function addMilestone(
  userId: string,
  goalId: string,
  title: string,
  position: number,
): Promise<GoalMilestoneRow> {
  return createOwned(
    COLLECTIONS.goalMilestones,
    {
      user_id: userId,
      goal_id: goalId,
      title: title.trim(),
      completed: false,
      completed_at: null,
      position,
      created_at: nowIso(),
    },
    "Could not add that milestone.",
  );
}

export async function deleteMilestone(_userId: string, id: string): Promise<void> {
  await deleteOwned(COLLECTIONS.goalMilestones, id, "Could not delete that milestone.");
}
