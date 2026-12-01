import type { NotebookFileRow, NotebookRow } from "@/types/database";
import { COLLECTIONS } from "@/types/database";
import {
  createOwned,
  deleteDocuments,
  deleteOwned,
  listOwned,
  nowIso,
  updateOwned,
} from "./client";
import {
  downloadUrls,
  removeFile,
  uploadFile,
  validateFile,
  type StorageBucket,
} from "./storage";

const safeFileName = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, "-")
    .slice(-80) || "file";

export async function listNotebooks(userId: string): Promise<NotebookRow[]> {
  return listOwned<NotebookRow>(COLLECTIONS.notebooks, userId, {
    orderByField: "updated_at",
    direction: "desc",
  });
}

export async function listNotebookFiles(userId: string): Promise<NotebookFileRow[]> {
  return listOwned<NotebookFileRow>(COLLECTIONS.notebookFiles, userId, {
    orderByField: "created_at",
    direction: "desc",
  });
}

export async function createNotebook(
  userId: string,
  input: { title: string; subjectId: string | null; description: string; color: string },
): Promise<NotebookRow> {
  const created = nowIso();
  return createOwned(
    COLLECTIONS.notebooks,
    {
      user_id: userId,
      title: input.title.trim(),
      subject_id: input.subjectId,
      description: input.description.trim(),
      color: input.color,
      created_at: created,
      updated_at: created,
    },
    "Could not create that notebook.",
  );
}

export async function updateNotebook(
  userId: string,
  id: string,
  patch: { title?: string; description?: string; color?: string; subjectId?: string | null },
): Promise<NotebookRow> {
  const update: Record<string, unknown> = { updated_at: nowIso() };
  if (patch.title !== undefined) update.title = patch.title.trim();
  if (patch.description !== undefined) update.description = patch.description.trim();
  if (patch.color !== undefined) update.color = patch.color;
  if (patch.subjectId !== undefined) update.subject_id = patch.subjectId;

  await updateOwned(COLLECTIONS.notebooks, id, update, "Could not update that notebook.");
  const rows = await listOwned<NotebookRow>(COLLECTIONS.notebooks, userId);
  const updated = rows.find((row) => row.id === id);
  if (!updated) throw new Error("That notebook no longer exists.");
  return updated;
}

export async function deleteNotebook(userId: string, id: string): Promise<void> {
  const files = await listOwned<NotebookFileRow>(COLLECTIONS.notebookFiles, userId, {
    filters: [{ field: "notebook_id", value: id }],
  });
  await Promise.allSettled(files.map((file) => removeFile(file.file_path)));
  await deleteDocuments(
    COLLECTIONS.notebookFiles,
    files.map((file) => file.id),
    "Could not delete that notebook.",
  );
  await deleteOwned(COLLECTIONS.notebooks, id, "Could not delete that notebook.");
}

export async function uploadNotebookFile(
  userId: string,
  notebookId: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<NotebookFileRow> {
  const invalid = validateFile("notebooks" as StorageBucket, file);
  if (invalid) throw new Error(invalid);

  const storagePath = `notebooks/${userId}/${notebookId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
  await uploadFile(storagePath, file, onProgress);

  try {
    return await createOwned(
      COLLECTIONS.notebookFiles,
      {
        user_id: userId,
        notebook_id: notebookId,
        file_name: file.name,
        file_path: storagePath,
        file_type: file.type || "application/octet-stream",
        file_size: file.size,
        created_at: nowIso(),
      },
      "The file uploaded, but its record could not be saved.",
    );
  } catch (error) {
    await removeFile(storagePath).catch(() => undefined);
    throw error;
  }
}

export async function deleteNotebookFile(_userId: string, file: NotebookFileRow): Promise<void> {
  await deleteOwned(COLLECTIONS.notebookFiles, file.id, "Could not delete that file record.");
  await removeFile(file.file_path).catch(() => undefined);
}

/** Tokenised download URLs for private notebook documents. */
export async function notebookSignedUrls(files: NotebookFileRow[]): Promise<Record<string, string>> {
  const byPath = await downloadUrls(files.map((file) => file.file_path));
  const byId: Record<string, string> = {};
  files.forEach((file) => {
    const url = byPath[file.file_path];
    if (url) byId[file.id] = url;
  });
  return byId;
}
