import type {
  AssessmentRow,
  ExamRevisionItemRow,
  PracticeResultRow,
  StudySessionRow,
  SubjectRow,
} from "@/types/database";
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
  subjectId: string | null;
  type: string;
  dueDate: string;
  weighting: number;
  status: "upcoming" | "submitted" | "graded" | "overdue";
  score?: number | null;
  maximumScore?: number | null;
  room?: string;
  notes?: string;
}

export async function listSubjects(userId: string): Promise<SubjectRow[]> {
  return listOwned<SubjectRow>(COLLECTIONS.subjects, userId, { orderByField: "name" });
}

export async function createSubject(userId: string, input: SubjectInput): Promise<SubjectRow> {
  const created = nowIso();
  return createOwned(
    COLLECTIONS.subjects,
    {
      user_id: userId,
      name: input.name.trim(),
      color: input.color,
      description: input.description.trim(),
      teacher: input.teacher.trim(),
      target_grade: input.targetGrade,
      code: input.code.trim(),
      credits: input.credits,
      created_at: created,
      updated_at: created,
    },
    "Could not create that subject.",
  );
}

export async function updateSubject(
  userId: string,
  id: string,
  input: Partial<SubjectInput>,
): Promise<SubjectRow> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.color !== undefined) patch.color = input.color;
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.teacher !== undefined) patch.teacher = input.teacher.trim();
  if (input.targetGrade !== undefined) patch.target_grade = input.targetGrade;
  if (input.code !== undefined) patch.code = input.code.trim();
  if (input.credits !== undefined) patch.credits = input.credits;

  await updateOwned(COLLECTIONS.subjects, id, patch, "Could not update that subject.");
  const updated = await getOwned<SubjectRow>(COLLECTIONS.subjects, id, userId);
  if (!updated) throw new Error("That subject no longer exists.");
  return updated;
}

/**
 * Removes a subject and repairs the relationships the SQL schema used to
 * cascade: assessments belong to the subject, everything else is unassigned.
 */
export async function deleteSubject(userId: string, id: string): Promise<void> {
  const [assessments, sessions, notebooks, revision, practice] = await Promise.all([
    listOwned<AssessmentRow>(COLLECTIONS.assessments, userId, {
      filters: [{ field: "subject_id", value: id }],
    }),
    listOwned<StudySessionRow>(COLLECTIONS.studySessions, userId, {
      filters: [{ field: "subject_id", value: id }],
    }),
    listOwned<{ id: string }>(COLLECTIONS.notebooks, userId, {
      filters: [{ field: "subject_id", value: id }],
    }),
    listOwned<ExamRevisionItemRow>(COLLECTIONS.examRevisionItems, userId, {
      filters: [{ field: "subject_id", value: id }],
    }),
    listOwned<PracticeResultRow>(COLLECTIONS.practiceResults, userId, {
      filters: [{ field: "subject_id", value: id }],
    }),
  ]);

  await Promise.all([
    deleteDocuments(COLLECTIONS.assessments, assessments.map((row) => row.id), "Could not remove that subject."),
    ...sessions.map((row) =>
      updateOwned(COLLECTIONS.studySessions, row.id, { subject_id: null }, "Could not remove that subject."),
    ),
    ...notebooks.map((row) =>
      updateOwned(COLLECTIONS.notebooks, row.id, { subject_id: null }, "Could not remove that subject."),
    ),
    ...revision.map((row) =>
      updateOwned(COLLECTIONS.examRevisionItems, row.id, { subject_id: null }, "Could not remove that subject."),
    ),
    ...practice.map((row) =>
      updateOwned(COLLECTIONS.practiceResults, row.id, { subject_id: null }, "Could not remove that subject."),
    ),
  ]);

  await deleteOwned(COLLECTIONS.subjects, id, "Could not delete that subject.");
}

export async function listAssessments(userId: string): Promise<AssessmentRow[]> {
  return listOwned<AssessmentRow>(COLLECTIONS.assessments, userId, { orderByField: "due_date" });
}

export async function createAssessment(
  userId: string,
  input: AssessmentInput,
): Promise<AssessmentRow> {
  const created = nowIso();
  return createOwned(
    COLLECTIONS.assessments,
    {
      user_id: userId,
      subject_id: input.subjectId,
      title: input.title.trim(),
      assessment_type: input.type,
      assessment_date: input.dueDate || todayIso(),
      due_date: input.dueDate || todayIso(),
      weighting: input.weighting,
      status: input.status,
      score: input.score ?? null,
      maximum_score: input.maximumScore ?? 100,
      room: input.room ?? "",
      notes: input.notes ?? "",
      created_at: created,
      updated_at: created,
    },
    "Could not create that assessment.",
  );
}

export async function updateAssessment(
  userId: string,
  id: string,
  input: Partial<AssessmentInput>,
): Promise<AssessmentRow> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.subjectId !== undefined) patch.subject_id = input.subjectId;
  if (input.type !== undefined) patch.assessment_type = input.type;
  if (input.dueDate !== undefined) {
    patch.due_date = input.dueDate;
    patch.assessment_date = input.dueDate;
  }
  if (input.weighting !== undefined) patch.weighting = input.weighting;
  if (input.status !== undefined) patch.status = input.status;
  if (input.score !== undefined) patch.score = input.score;
  if (input.maximumScore !== undefined) patch.maximum_score = input.maximumScore;
  if (input.room !== undefined) patch.room = input.room;
  if (input.notes !== undefined) patch.notes = input.notes;

  await updateOwned(COLLECTIONS.assessments, id, patch, "Could not update that assessment.");
  const updated = await getOwned<AssessmentRow>(COLLECTIONS.assessments, id, userId);
  if (!updated) throw new Error("That assessment no longer exists.");
  return updated;
}

export async function deleteAssessment(userId: string, id: string): Promise<void> {
  const [revision, practice] = await Promise.all([
    listOwned<ExamRevisionItemRow>(COLLECTIONS.examRevisionItems, userId, {
      filters: [{ field: "assessment_id", value: id }],
    }),
    listOwned<PracticeResultRow>(COLLECTIONS.practiceResults, userId, {
      filters: [{ field: "assessment_id", value: id }],
    }),
  ]);

  await Promise.all([
    deleteDocuments(
      COLLECTIONS.examRevisionItems,
      revision.map((row) => row.id),
      "Could not delete that assessment.",
    ),
    ...practice.map((row) =>
      updateOwned(COLLECTIONS.practiceResults, row.id, { assessment_id: null }, "Could not delete that assessment."),
    ),
  ]);
  await deleteOwned(COLLECTIONS.assessments, id, "Could not delete that assessment.");
}

export async function listStudySessions(userId: string): Promise<StudySessionRow[]> {
  return listOwned<StudySessionRow>(COLLECTIONS.studySessions, userId, {
    orderByField: "session_date",
    direction: "desc",
    limitTo: 400,
  });
}

export interface StudySessionInput {
  title: string;
  subjectId: string | null;
  durationMinutes: number;
  sessionDate: string;
  startTime?: string | null;
  endTime?: string | null;
  type: "Class" | "Study" | "Revision" | "Break";
  focusRating?: number | null;
  notes?: string;
}

export async function createStudySession(
  userId: string,
  input: StudySessionInput,
): Promise<StudySessionRow> {
  return createOwned(
    COLLECTIONS.studySessions,
    {
      user_id: userId,
      title: input.title.trim(),
      subject_id: input.subjectId,
      duration_minutes: input.durationMinutes,
      session_date: input.sessionDate,
      start_time: input.startTime ?? null,
      end_time: input.endTime ?? null,
      session_type: input.type,
      focus_rating: input.focusRating ?? null,
      notes: input.notes ?? "",
      created_at: nowIso(),
    },
    "Could not log that study session.",
  );
}

export async function deleteStudySession(_userId: string, id: string): Promise<void> {
  await deleteOwned(COLLECTIONS.studySessions, id, "Could not delete that study session.");
}

export async function listRevisionItems(userId: string): Promise<ExamRevisionItemRow[]> {
  return listOwned<ExamRevisionItemRow>(COLLECTIONS.examRevisionItems, userId, {
    orderByField: "created_at",
  });
}

export async function createRevisionItem(
  userId: string,
  input: { topic: string; assessmentId: string | null; subjectId: string | null; confidence: string },
): Promise<ExamRevisionItemRow> {
  const created = nowIso();
  return createOwned(
    COLLECTIONS.examRevisionItems,
    {
      user_id: userId,
      topic: input.topic.trim(),
      assessment_id: input.assessmentId,
      subject_id: input.subjectId,
      confidence_level: input.confidence,
      is_completed: false,
      notes: "",
      created_at: created,
      updated_at: created,
    },
    "Could not add that revision topic.",
  );
}

export async function updateRevisionItem(
  userId: string,
  id: string,
  patch: { isCompleted?: boolean; confidence?: "low" | "medium" | "high"; notes?: string },
): Promise<ExamRevisionItemRow> {
  const update: Record<string, unknown> = { updated_at: nowIso() };
  if (patch.isCompleted !== undefined) update.is_completed = patch.isCompleted;
  if (patch.confidence !== undefined) update.confidence_level = patch.confidence;
  if (patch.notes !== undefined) update.notes = patch.notes;

  await updateOwned(COLLECTIONS.examRevisionItems, id, update, "Could not update that revision topic.");
  const updated = await getOwned<ExamRevisionItemRow>(COLLECTIONS.examRevisionItems, id, userId);
  if (!updated) throw new Error("That revision topic no longer exists.");
  return updated;
}

export async function deleteRevisionItem(_userId: string, id: string): Promise<void> {
  await deleteOwned(COLLECTIONS.examRevisionItems, id, "Could not delete that revision topic.");
}

export async function savePracticeResult(
  userId: string,
  input: {
    title: string;
    score: number;
    maximumScore: number;
    durationSeconds: number;
    subjectId: string | null;
    assessmentId: string | null;
  },
): Promise<PracticeResultRow> {
  return createOwned(
    COLLECTIONS.practiceResults,
    {
      user_id: userId,
      title: input.title,
      score: input.score,
      maximum_score: input.maximumScore,
      duration_seconds: input.durationSeconds,
      subject_id: input.subjectId,
      assessment_id: input.assessmentId,
      taken_at: nowIso(),
      created_at: nowIso(),
    },
    "Could not save that practice result.",
  );
}

export async function listPracticeResults(userId: string): Promise<PracticeResultRow[]> {
  return listOwned<PracticeResultRow>(COLLECTIONS.practiceResults, userId, {
    orderByField: "taken_at",
    direction: "desc",
    limitTo: 50,
  });
}
