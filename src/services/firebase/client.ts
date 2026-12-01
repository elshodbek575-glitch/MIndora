import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  limit as limitTo,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Query,
  type QueryConstraint,
  type Unsubscribe,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import type { CollectionName, OwnedCollectionName } from "@/types/database";

/**
 * Shared Firestore access layer.
 *
 * Every student record is stored in a flat top-level collection with a
 * `user_id` ownership field. The browser always filters by the signed-in uid
 * and Firestore Security Rules reject anything else, so a forged query cannot
 * read another student's documents.
 */
export class DataError extends Error {
  code?: string;
  details?: string;

  constructor(message: string, error?: { code?: string; message?: string }) {
    super(message);
    this.name = "DataError";
    this.code = error?.code;
    this.details = error?.message;
  }
}

export const db = () => firestore();

export const nowIso = () => new Date().toISOString();
export const todayIso = () => new Date().toISOString().slice(0, 10);

/** Firestore rejects `undefined`, so drop those keys before writing. */
export function clean<T extends Record<string, unknown>>(value: T): T {
  const next: Record<string, unknown> = {};
  Object.entries(value).forEach(([key, entry]) => {
    if (entry !== undefined) next[key] = entry;
  });
  return next as T;
}

export function toRow<T>(snapshot: DocumentSnapshot<DocumentData>): T | null {
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() } as T;
}

export function rowsOf<T>(snapshot: { docs: { id: string; data(): DocumentData }[] }): T[] {
  return snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }) as T);
}

function friendlyMessage(error: unknown, fallback: string): DataError {
  const code = (error as { code?: string } | null)?.code ?? "";
  if (code.includes("permission-denied")) {
    return new DataError("You do not have permission to do that. Sign in again and retry.", { code });
  }
  if (code.includes("unauthenticated")) {
    return new DataError("Your session has expired. Please sign in again.", { code });
  }
  if (code.includes("unavailable") || code.includes("offline")) {
    return new DataError("Firebase is unreachable. Check your connection and try again.", { code });
  }
  if (code.includes("failed-precondition")) {
    return new DataError(
      "This query needs a Firestore index. Deploy firestore.indexes.json (firebase deploy --only firestore:indexes).",
      { code },
    );
  }
  if (code.includes("not-found")) {
    return new DataError("That record no longer exists.", { code });
  }
  if (code.includes("resource-exhausted")) {
    return new DataError("Firebase quota reached. Try again shortly.", { code });
  }
  const message = (error as { message?: string } | null)?.message;
  return new DataError(message || fallback, { code });
}

export type ListOptions = {
  orderByField?: string;
  direction?: "asc" | "desc";
  limitTo?: number;
  filters?: { field: string; value: unknown }[];
};

/** Builds an owner-scoped query (never forgets the user_id constraint). */
export function ownedQuery(
  name: CollectionName,
  userId: string,
  options: ListOptions = {},
): Query<DocumentData, DocumentData> {
  const constraints: QueryConstraint[] = [where("user_id", "==", userId)];
  (options.filters ?? []).forEach((filter) => constraints.push(where(filter.field, "==", filter.value)));
  if (options.orderByField) {
    constraints.push(orderBy(options.orderByField, options.direction ?? "asc"));
  }
  if (options.limitTo) constraints.push(limitTo(options.limitTo));
  return query(collection(db(), name), ...constraints);
}

export async function listOwned<T>(
  name: OwnedCollectionName,
  userId: string,
  options: ListOptions = {},
): Promise<T[]> {
  try {
    const snapshot = await getDocs(ownedQuery(name, userId, options));
    return rowsOf<T>(snapshot);
  } catch (error) {
    throw friendlyMessage(error, `Could not load ${name}.`);
  }
}

/**
 * Real-time listener for one of the student's collections.
 * Used for things the UI should react to immediately (tasks, notifications)
 * without polling. Errors are surfaced to the caller, never swallowed.
 */
export function subscribeOwned<T>(
  name: OwnedCollectionName,
  userId: string,
  options: ListOptions,
  onChange: (rows: T[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    ownedQuery(name, userId, options),
    (snapshot) => onChange(rowsOf<T>(snapshot)),
    (error) => onError(friendlyMessage(error, `Could not listen to ${name}.`)),
  );
}

/** Fetches one document that must belong to the signed-in student. */
export async function getOwned<T>(
  name: OwnedCollectionName,
  id: string,
  userId: string,
): Promise<T | null> {
  try {
    const snapshot = await getDoc(doc(db(), name, id));
    const row = toRow<T & { user_id?: string }>(snapshot);
    if (!row) return null;
    if (row.user_id !== userId) {
      throw new DataError("That record belongs to another account.", { code: "permission-denied" });
    }
    return row as T;
  } catch (error) {
    if (error instanceof DataError) throw error;
    throw friendlyMessage(error, "Could not load that record.");
  }
}

export async function createOwned<T extends Record<string, unknown>>(
  name: OwnedCollectionName,
  data: T,
  fallback: string,
): Promise<T & { id: string }> {
  try {
    const ref = await addDoc(collection(db(), name), clean(data));
    return { id: ref.id, ...data };
  } catch (error) {
    throw friendlyMessage(error, fallback);
  }
}

export async function updateOwned(
  name: OwnedCollectionName,
  id: string,
  patch: Record<string, unknown>,
  fallback: string,
): Promise<void> {
  try {
    await updateDoc(doc(db(), name, id), clean(patch));
  } catch (error) {
    throw friendlyMessage(error, fallback);
  }
}

export async function deleteOwned(
  name: OwnedCollectionName,
  id: string,
  fallback: string,
): Promise<void> {
  try {
    await deleteDoc(doc(db(), name, id));
  } catch (error) {
    throw friendlyMessage(error, fallback);
  }
}

/** Creates or replaces a user-keyed document (users/{uid}, userPreferences/{uid}). */
export async function setUserDoc(
  name: "users" | "userPreferences",
  userId: string,
  data: Record<string, unknown>,
  merge = true,
): Promise<void> {
  try {
    await setDoc(doc(db(), name, userId), clean(data), { merge });
  } catch (error) {
    throw friendlyMessage(error, "Could not save your profile.");
  }
}

export async function getUserDoc<T>(name: "users" | "userPreferences", userId: string): Promise<T | null> {
  try {
    const snapshot = await getDoc(doc(db(), name, userId));
    return toRow<T>(snapshot);
  } catch (error) {
    throw friendlyMessage(error, "Could not load your profile.");
  }
}

export function documentRef(name: CollectionName, id: string): DocumentReference<DocumentData> {
  return doc(db(), name, id);
}

/** Deletes a set of documents in batches of 500 (Firestore's write limit). */
export async function deleteDocuments(
  name: OwnedCollectionName,
  ids: string[],
  fallback: string,
): Promise<void> {
  if (!ids.length) return;
  try {
    for (let index = 0; index < ids.length; index += 450) {
      const chunk = ids.slice(index, index + 450);
      const batch = writeBatch(db());
      chunk.forEach((id) => batch.delete(doc(db(), name, id)));
      await batch.commit();
    }
  } catch (error) {
    throw friendlyMessage(error, fallback);
  }
}
