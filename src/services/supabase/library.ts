import type { LibraryItemRow } from "@/types/database";
import { db, unwrap } from "./client";

export async function listLibrary(userId: string): Promise<LibraryItemRow[]> {
  return unwrap<LibraryItemRow[]>(
    db().from("library_items").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    "Could not load your library.",
  );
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
  const { data, error } = await db()
    .from("library_items")
    .insert({
      user_id: userId,
      title: input.title.trim(),
      author: input.author.trim() || "Unknown author",
      item_type: input.type,
      category: input.category.trim() || "General",
      total_pages: input.pages ?? null,
      description: input.description ?? "",
      progress: 0,
      current_page: 0,
      status: "unread",
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as LibraryItemRow;
}

export async function updateLibraryItem(
  userId: string,
  id: string,
  input: Partial<LibraryInput> & { progress?: number },
): Promise<LibraryItemRow> {
  const patch: Partial<LibraryItemRow> = {};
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
    const current = await db()
      .from("library_items")
      .select("total_pages")
      .eq("id", id)
      .eq("user_id", userId)
      .single();
    const total = current.data?.total_pages ?? null;
    if (total) patch.current_page = Math.round((progress / 100) * total);
  }

  const { data, error } = await db()
    .from("library_items")
    .update(patch)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as LibraryItemRow;
}

export async function deleteLibraryItem(userId: string, id: string): Promise<void> {
  const { error } = await db().from("library_items").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}
