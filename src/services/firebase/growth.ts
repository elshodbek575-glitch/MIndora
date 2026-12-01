import type {
  CertificateRow,
  PortfolioProjectRow,
  SkillLogRow,
  SkillRow,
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
import { objectPath, uploadFile, validateFile } from "./storage";

export async function listSkills(userId: string): Promise<SkillRow[]> {
  return listOwned<SkillRow>(COLLECTIONS.skills, userId, { orderByField: "name" });
}

export async function listSkillLogs(userId: string): Promise<SkillLogRow[]> {
  return listOwned<SkillLogRow>(COLLECTIONS.skillLogs, userId, {
    orderByField: "log_date",
    direction: "desc",
    limitTo: 100,
  });
}

export interface SkillInput {
  name: string;
  category: string;
  level: number;
  target: number;
  description: string;
}

export async function createSkill(userId: string, input: SkillInput): Promise<SkillRow> {
  const created = nowIso();
  return createOwned(
    COLLECTIONS.skills,
    {
      user_id: userId,
      name: input.name.trim(),
      category: input.category,
      current_level: input.level,
      target_level: input.target,
      description: input.description.trim(),
      updated_at: created,
    },
    "Could not add that skill.",
  );
}

export async function updateSkill(
  userId: string,
  id: string,
  input: Partial<SkillInput>,
): Promise<SkillRow> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.category !== undefined) patch.category = input.category;
  if (input.level !== undefined) patch.current_level = input.level;
  if (input.target !== undefined) patch.target_level = input.target;
  if (input.description !== undefined) patch.description = input.description.trim();

  await updateOwned(COLLECTIONS.skills, id, patch, "Could not update that skill.");
  const updated = await getOwned<SkillRow>(COLLECTIONS.skills, id, userId);
  if (!updated) throw new Error("That skill no longer exists.");
  return updated;
}

export async function deleteSkill(userId: string, id: string): Promise<void> {
  const logs = await listOwned<SkillLogRow>(COLLECTIONS.skillLogs, userId, {
    filters: [{ field: "skill_id", value: id }],
  });
  await deleteDocuments(
    COLLECTIONS.skillLogs,
    logs.map((log) => log.id),
    "Could not delete that skill.",
  );
  await deleteOwned(COLLECTIONS.skills, id, "Could not delete that skill.");
}

export async function createSkillLog(
  userId: string,
  input: { skillId: string | null; description: string; progressChange: number; date?: string },
): Promise<SkillLogRow> {
  return createOwned(
    COLLECTIONS.skillLogs,
    {
      user_id: userId,
      skill_id: input.skillId,
      description: input.description.trim(),
      progress_change: input.progressChange,
      log_date: input.date ?? todayIso(),
      created_at: nowIso(),
    },
    "Could not save that development entry.",
  );
}

export async function listProjects(userId: string): Promise<PortfolioProjectRow[]> {
  return listOwned<PortfolioProjectRow>(COLLECTIONS.portfolioProjects, userId, {
    orderByField: "updated_at",
    direction: "desc",
  });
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
  const created = nowIso();
  return createOwned(
    COLLECTIONS.portfolioProjects,
    {
      user_id: userId,
      title: input.title.trim(),
      description: input.description.trim(),
      technologies: input.technologies,
      status: input.status,
      project_url: input.projectUrl ?? null,
      image_url: input.imageUrl ?? null,
      created_at: created,
      updated_at: created,
    },
    "Could not add that project.",
  );
}

export async function updateProject(
  userId: string,
  id: string,
  input: Partial<ProjectInput>,
): Promise<PortfolioProjectRow> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.technologies !== undefined) patch.technologies = input.technologies;
  if (input.status !== undefined) patch.status = input.status;
  if (input.projectUrl !== undefined) patch.project_url = input.projectUrl;
  if (input.imageUrl !== undefined) patch.image_url = input.imageUrl;

  await updateOwned(COLLECTIONS.portfolioProjects, id, patch, "Could not update that project.");
  const updated = await getOwned<PortfolioProjectRow>(COLLECTIONS.portfolioProjects, id, userId);
  if (!updated) throw new Error("That project no longer exists.");
  return updated;
}

export async function deleteProject(_userId: string, id: string): Promise<void> {
  await deleteOwned(COLLECTIONS.portfolioProjects, id, "Could not delete that project.");
}

export async function uploadPortfolioImage(userId: string, file: File): Promise<string> {
  const invalid = validateFile("portfolio", file);
  if (invalid) throw new Error(invalid);
  const path = objectPath("portfolio", userId, file);
  const { downloadUrl } = await uploadFile(path, file);
  if (!downloadUrl) throw new Error("Uploaded, but Firebase did not return a download URL.");
  return downloadUrl;
}

export async function listCertificates(userId: string): Promise<CertificateRow[]> {
  return listOwned<CertificateRow>(COLLECTIONS.certificates, userId, {
    orderByField: "issue_date",
    direction: "desc",
  });
}

export interface CertificateInput {
  title: string;
  issuer: string;
  issueDate: string;
  credentialId: string;
  category: "Award" | "Certificate" | "Milestone" | "Recognition";
  skills: string[];
  certificateUrl?: string | null;
}

export async function createCertificate(
  userId: string,
  input: CertificateInput,
): Promise<CertificateRow> {
  return createOwned(
    COLLECTIONS.certificates,
    {
      user_id: userId,
      title: input.title.trim(),
      issuing_organization: input.issuer.trim(),
      issue_date: input.issueDate || todayIso(),
      credential_id: input.credentialId.trim(),
      category: input.category,
      skills: input.skills,
      certificate_url: input.certificateUrl ?? null,
      created_at: nowIso(),
    },
    "Could not add that certificate.",
  );
}

export async function deleteCertificate(_userId: string, id: string): Promise<void> {
  await deleteOwned(COLLECTIONS.certificates, id, "Could not delete that certificate.");
}
