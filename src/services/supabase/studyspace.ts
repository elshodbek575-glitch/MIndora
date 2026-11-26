import type { NotebookFileRow, NotebookRow } from "@/types/database";
import { db, unwrap } from "./client";
import {
  removeFile,
  signedUrls,
  uploadFile,
  validateFile,
  type StorageBucket,
} from "./storage";

export async function listNotebooks(userId: string): Promise<NotebookRow[]> {
  return unwrap<NotebookRow[]>(
    db().from("notebooks").select("*").eq("user_id", userId).order("updated_at", { ascending: false }),
    "Could not load notebooks.",
  );
}

export async function listNotebookFiles(userId: string): Promise<NotebookFileRow[]> {
  return unwrap<NotebookFileRow[]>(
    db()
      .from("notebook_files")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    "Could not load notebook files.",
  );
}

export async function createNotebook(
  userId: string,
  input: { title: string; subjectId: string | null; description: string; color: string },
): Promise<NotebookRow> {
  const { data, error } = await db()
    .from("notebooks")
    .insert({
      user_id: userId,
      title: input.title.trim(),
      subject_id: input.subjectId,
      description: input.description.trim(),
      color: input.color,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as NotebookRow;
}

export async function updateNotebook(
  userId: string,
  id: string,
  patch: { title?: string; description?: string; color?: string; subjectId?: string | null },
): Promise<NotebookRow> {
  const update: Partial<NotebookRow> = {};
  if (patch.title !== undefined) update.title = patch.title.trim();
  if (patch.description !== undefined) update.description = patch.description.trim();
  if (patch.color !== undefined) update.color = patch.color;
  if (patch.subjectId !== undefined) update.subject_id = patch.subjectId;

  const { data, error } = await db()
    .from("notebooks")
    .update(update)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as NotebookRow;
}

export async function deleteNotebook(userId: string, id: string): Promise<void> {
  const files = await listNotebookFiles(userId);
  const owned = files.filter((file) => file.notebook_id === id);
  const { error } = await db().from("notebooks").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
  await Promise.allSettled(owned.map((file) => removeFile("notebooks", file.file_path)));
}

export async function uploadNotebookFile(
  userId: string,
  notebookId: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<NotebookFileRow> {
  const invalid = validateFile("notebooks" as StorageBucket, file);
  if (invalid) throw new Error(invalid);

  const path = `${userId}/${notebookId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]+/g, "-")}`;
  await uploadFile("notebooks", path, file, onProgress);

  const { data, error } = await db()
    .from("notebook_files")
    .insert({
      user_id: userId,
      notebook_id: notebookId,
      file_name: file.name,
      file_path: path,
      file_type: file.type || "application/octet-stream",
      file_size: file.size,
    })
    .select()
    .single();

  if (error) {
    await removeFile("notebooks", path).catch(() => undefined);
    throw new Error(error.message);
  }
  return data as NotebookFileRow;
}

export async function deleteNotebookFile(userId: string, file: NotebookFileRow): Promise<void> {
  const { error } = await db()
    .from("notebook_files")
    .delete()
    .eq("id", file.id)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  await removeFile("notebooks", file.file_path);
}

/** Short-lived signed URLs for private notebook documents. */
export async function notebookSignedUrls(files: NotebookFileRow[]): Promise<Record<string, string>> {
  const byPath = await signedUrls(
    "notebooks",
    files.map((file) => file.file_path),
    3600,
  );
  const byId: Record<string, string> = {};
  files.forEach((file) => {
    const url = byPath[file.file_path];
    if (url) byId[file.id] = url;
  });
  return byId;
}
