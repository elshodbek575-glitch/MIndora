import type { LibraryItemRow } from "@/types/database";
import { COLLECTIONS } from "@/types/database";
import { createOwned, deleteOwned, getOwned, listOwned, nowIso, updateOwned } from "./client";

export async function listLibrary(userId: string): Promise<LibraryItemRow[]> {
  return listOwned<LibraryItemRow>(COLLECTIONS.libraryItems, userId, {
    orderByField: "created_at",
    direction: "desc",
  });
}

export interface LibraryInput {
  title: string;
  author: string;
  type: "Book" | "PDF" | "Article" | "Notes";
  category: string;
  pages?: number | null;
  description?: string;
}

export async function createLibraryItem(
  userId: string,
  input: LibraryInput,
): Promise<LibraryItemRow> {
  const created = nowIso();
  return createOwned(
    COLLECTIONS.libraryItems,
    {
      user_id: userId,
      title: input.title.trim(),
      author: input.author.trim() || "Unknown author",
      item_type: input.type,
      category: input.category.trim() || "General",
      total_pages: input.pages ?? null,
      cover_url: null,
      description: input.description ?? "",
      progress: 0,
      current_page: 0,
      status: "unread",
      created_at: created,
      updated_at: created,
    },
    "Could not add that library item.",
  );
}

export async function updateLibraryItem(
  userId: string,
  id: string,
  input: Partial<LibraryInput> & { progress?: number },
): Promise<LibraryItemRow> {
  const existing = await getOwned<LibraryItemRow>(COLLECTIONS.libraryItems, id, userId);
  if (!existing) throw new Error("That library item no longer exists.");

  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.author !== undefined) patch.author = input.author.trim();
  if (input.type !== undefined) patch.item_type = input.type;
  if (input.category !== undefined) patch.category = input.category.trim();
  if (input.description !== undefined) patch.description = input.description;
  if (input.pages !== undefined) patch.total_pages = input.pages;

  if (input.progress !== undefined) {
    const progress = Math.max(0, Math.min(100, Math.round(input.progress)));
    patch.progress = progress;
    patch.status = progress >= 100 ? "finished" : progress > 0 ? "reading" : "unread";
    const total = input.pages ?? existing.total_pages ?? null;
    if (total) patch.current_page = Math.round((progress / 100) * total);
  }

  await updateOwned(COLLECTIONS.libraryItems, id, patch, "Could not update that library item.");
  const updated = await getOwned<LibraryItemRow>(COLLECTIONS.libraryItems, id, userId);
  if (!updated) throw new Error("That library item no longer exists.");
  return updated;
}

export async function deleteLibraryItem(_userId: string, id: string): Promise<void> {
  await deleteOwned(COLLECTIONS.libraryItems, id, "Could not delete that library item.");
}
