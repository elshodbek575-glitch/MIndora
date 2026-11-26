import type {
  CertificateRow,
  PortfolioProjectRow,
  SkillLogRow,
  SkillRow,
} from "@/types/database";
import { db, todayIso, unwrap } from "./client";
import { objectPath, uploadFile } from "./storage";

export async function listSkills(userId: string): Promise<SkillRow[]> {
  return unwrap<SkillRow[]>(
    db().from("skills").select("*").eq("user_id", userId).order("name"),
    "Could not load skills.",
  );
}

export async function listSkillLogs(userId: string): Promise<SkillLogRow[]> {
  return unwrap<SkillLogRow[]>(
    db()
      .from("skill_logs")
      .select("*")
      .eq("user_id", userId)
      .order("log_date", { ascending: false })
      .limit(100),
    "Could not load development history.",
  );
}

export interface SkillInput {
  name: string;
  category: string;
  level: number;
  target: number;
  description: string;
}

export async function createSkill(userId: string, input: SkillInput): Promise<SkillRow> {
  const { data, error } = await db()
    .from("skills")
    .insert({
      user_id: userId,
      name: input.name.trim(),
      category: input.category,
      current_level: input.level,
      target_level: input.target,
      description: input.description.trim(),
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as SkillRow;
}

export async function updateSkill(
  userId: string,
  id: string,
  input: Partial<SkillInput>,
): Promise<SkillRow> {
  const patch: Partial<SkillRow> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.category !== undefined) patch.category = input.category;
  if (input.level !== undefined) patch.current_level = input.level;
  if (input.target !== undefined) patch.target_level = input.target;
  if (input.description !== undefined) patch.description = input.description.trim();

  const { data, error } = await db()
    .from("skills")
    .update(patch)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as SkillRow;
}

export async function deleteSkill(userId: string, id: string): Promise<void> {
  const { error } = await db().from("skills").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function createSkillLog(
  userId: string,
  input: { skillId: string | null; description: string; progressChange: number; date?: string },
): Promise<SkillLogRow> {
  const { data, error } = await db()
    .from("skill_logs")
    .insert({
      user_id: userId,
      skill_id: input.skillId,
      description: input.description.trim(),
      progress_change: input.progressChange,
      log_date: input.date ?? todayIso(),
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as SkillLogRow;
}

export async function listProjects(userId: string): Promise<PortfolioProjectRow[]> {
  return unwrap<PortfolioProjectRow[]>(
    db()
      .from("portfolio_projects")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    "Could not load portfolio projects.",
  );
}

export interface ProjectInput {
  title: string;
  description: string;
  technologies: string[];
  status: "Live" | "In progress" | "Archived";
  projectUrl?: string | null;
  imageUrl?: string | null;
}

export async function createProject(
  userId: string,
  input: ProjectInput,
): Promise<PortfolioProjectRow> {
  const { data, error } = await db()
    .from("portfolio_projects")
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: input.description.trim(),
      technologies: input.technologies,
      status: input.status,
      project_url: input.projectUrl ?? null,
      image_url: input.imageUrl ?? null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as PortfolioProjectRow;
}

export async function updateProject(
  userId: string,
  id: string,
  input: Partial<ProjectInput>,
): Promise<PortfolioProjectRow> {
  const patch: Partial<PortfolioProjectRow> = {};
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.technologies !== undefined) patch.technologies = input.technologies;
  if (input.status !== undefined) patch.status = input.status;
  if (input.projectUrl !== undefined) patch.project_url = input.projectUrl;
  if (input.imageUrl !== undefined) patch.image_url = input.imageUrl;

  const { data, error } = await db()
    .from("portfolio_projects")
    .update(patch)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as PortfolioProjectRow;
}

export async function deleteProject(userId: string, id: string): Promise<void> {
  const { error } = await db().from("portfolio_projects").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function uploadPortfolioImage(userId: string, file: File): Promise<string> {
  const path = objectPath(userId, file);
  await uploadFile("portfolio", path, file);
  return db().storage.from("portfolio").getPublicUrl(path).data.publicUrl;
}

export async function listCertificates(userId: string): Promise<CertificateRow[]> {
  return unwrap<CertificateRow[]>(
    db()
      .from("certificates")
      .select("*")
      .eq("user_id", userId)
      .order("issue_date", { ascending: false }),
    "Could not load certificates.",
  );
}

export interface CertificateInput {
  title: string;
  issuer: string;
  issueDate: string;
  credentialId: string;
  category: "Award" | "Certificate" | "Milestone" | "Recognition";
  skills: string[];
}

export async function createCertificate(
  userId: string,
  input: CertificateInput,
): Promise<CertificateRow> {
  const { data, error } = await db()
    .from("certificates")
    .insert({
      user_id: userId,
      title: input.title.trim(),
      issuing_organization: input.issuer.trim(),
      issue_date: input.issueDate || todayIso(),
      credential_id: input.credentialId.trim(),
      category: input.category,
      skills: input.skills,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as CertificateRow;
}

export async function deleteCertificate(userId: string, id: string): Promise<void> {
  const { error } = await db().from("certificates").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}
