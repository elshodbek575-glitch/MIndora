import type {
  AssessmentRow,
  ExamRevisionItemRow,
  PracticeResultRow,
  StudySessionRow,
  SubjectRow,
} from "@/types/database";
import { db, todayIso, unwrap } from "./client";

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
  return unwrap<SubjectRow[]>(
    db().from("subjects").select("*").eq("user_id", userId).order("name"),
    "Could not load subjects.",
  );
}

export async function createSubject(userId: string, input: SubjectInput): Promise<SubjectRow> {
  const { data, error } = await db()
    .from("subjects")
    .insert({
      user_id: userId,
      name: input.name.trim(),
      color: input.color,
      description: input.description.trim(),
      teacher: input.teacher.trim(),
      target_grade: input.targetGrade,
      code: input.code.trim(),
      credits: input.credits,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as SubjectRow;
}

export async function updateSubject(
  userId: string,
  id: string,
  input: Partial<SubjectInput>,
): Promise<SubjectRow> {
  const patch: Partial<SubjectRow> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.color !== undefined) patch.color = input.color;
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.teacher !== undefined) patch.teacher = input.teacher.trim();
  if (input.targetGrade !== undefined) patch.target_grade = input.targetGrade;
  if (input.code !== undefined) patch.code = input.code.trim();
  if (input.credits !== undefined) patch.credits = input.credits;

  const { data, error } = await db()
    .from("subjects")
    .update(patch)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as SubjectRow;
}

export async function deleteSubject(userId: string, id: string): Promise<void> {
  const { error } = await db().from("subjects").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function listAssessments(userId: string): Promise<AssessmentRow[]> {
  return unwrap<AssessmentRow[]>(
    db().from("assessments").select("*").eq("user_id", userId).order("due_date", { ascending: true }),
    "Could not load assessments.",
  );
}

export async function createAssessment(
  userId: string,
  input: AssessmentInput,
): Promise<AssessmentRow> {
  const { data, error } = await db()
    .from("assessments")
    .insert({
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
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as AssessmentRow;
}

export async function updateAssessment(
  userId: string,
  id: string,
  input: Partial<AssessmentInput>,
): Promise<AssessmentRow> {
  const patch: Partial<AssessmentRow> = {};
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

  const { data, error } = await db()
    .from("assessments")
    .update(patch)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as AssessmentRow;
}

export async function deleteAssessment(userId: string, id: string): Promise<void> {
  const { error } = await db().from("assessments").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function listStudySessions(userId: string): Promise<StudySessionRow[]> {
  return unwrap<StudySessionRow[]>(
    db()
      .from("study_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("session_date", { ascending: false })
      .limit(400),
    "Could not load study sessions.",
  );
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
  const { data, error } = await db()
    .from("study_sessions")
    .insert({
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
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as StudySessionRow;
}

export async function deleteStudySession(userId: string, id: string): Promise<void> {
  const { error } = await db().from("study_sessions").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function listRevisionItems(userId: string): Promise<ExamRevisionItemRow[]> {
  return unwrap<ExamRevisionItemRow[]>(
    db().from("exam_revision_items").select("*").eq("user_id", userId).order("created_at"),
    "Could not load revision topics.",
  );
}

export async function createRevisionItem(
  userId: string,
  input: { topic: string; assessmentId: string | null; subjectId: string | null; confidence: string },
): Promise<ExamRevisionItemRow> {
  const { data, error } = await db()
    .from("exam_revision_items")
    .insert({
      user_id: userId,
      topic: input.topic.trim(),
      assessment_id: input.assessmentId,
      subject_id: input.subjectId,
      confidence_level: input.confidence,
      is_completed: false,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ExamRevisionItemRow;
}

export async function updateRevisionItem(
  userId: string,
  id: string,
  patch: { isCompleted?: boolean; confidence?: "low" | "medium" | "high"; notes?: string },
): Promise<ExamRevisionItemRow> {
  const update: Partial<ExamRevisionItemRow> = {};
  if (patch.isCompleted !== undefined) update.is_completed = patch.isCompleted;
  if (patch.confidence !== undefined) update.confidence_level = patch.confidence;
  if (patch.notes !== undefined) update.notes = patch.notes;
  const { data, error } = await db()
    .from("exam_revision_items")
    .update(update)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ExamRevisionItemRow;
}

export async function deleteRevisionItem(userId: string, id: string): Promise<void> {
  const { error } = await db().from("exam_revision_items").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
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
  const { data, error } = await db()
    .from("practice_results")
    .insert({
      user_id: userId,
      title: input.title,
      score: input.score,
      maximum_score: input.maximumScore,
      duration_seconds: input.durationSeconds,
      subject_id: input.subjectId,
      assessment_id: input.assessmentId,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as PracticeResultRow;
}

export async function listPracticeResults(userId: string): Promise<PracticeResultRow[]> {
  return unwrap<PracticeResultRow[]>(
    db()
      .from("practice_results")
      .select("*")
      .eq("user_id", userId)
      .order("taken_at", { ascending: false })
      .limit(50),
    "Could not load practice results.",
  );
}
