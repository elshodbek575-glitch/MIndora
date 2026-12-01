import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, afterEach, beforeAll, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

/**
 * Security-rules tests for Mindora.
 *
 * Run with the Firestore emulator:
 *   npm run test:rules
 *
 * They cover: signed-out denial, owner CRUD, cross-user isolation, forged
 * ownership fields, ownership mutation, field validation, parent ownership for
 * related records, and the default-deny fallback.
 */
let testEnv: RulesTestEnvironment;

const ALICE = "alice-uid";
const BOB = "bob-uid";
const now = "2026-01-01T10:00:00.000Z";

const subject = (userId: string, extra: Record<string, unknown> = {}) => ({
  user_id: userId,
  name: "Mathematics",
  color: "#4F46E5",
  description: "Algebra and calculus",
  teacher: "Ms Patel",
  target_grade: 90,
  code: "MATH",
  credits: 10,
  created_at: now,
  updated_at: now,
  ...extra,
});

const task = (userId: string, extra: Record<string, unknown> = {}) => ({
  user_id: userId,
  title: "Finish problem set 4",
  description: "",
  subject_id: null,
  due_date: "2026-12-01",
  priority: "high",
  task_type: "homework",
  estimated_minutes: 60,
  status: "open",
  completed_at: null,
  created_at: now,
  updated_at: now,
  ...extra,
});

const assessment = (userId: string, extra: Record<string, unknown> = {}) => ({
  user_id: userId,
  subject_id: null,
  title: "Unit 3 exam",
  assessment_type: "Exam",
  assessment_date: "2026-12-10",
  due_date: "2026-12-10",
  weighting: 30,
  status: "upcoming",
  score: null,
  maximum_score: 100,
  room: "B12",
  notes: "",
  created_at: now,
  updated_at: now,
  ...extra,
});

const notebook = (userId: string) => ({
  user_id: userId,
  title: "Calculus notes",
  subject_id: null,
  description: "",
  color: "#0EA5E9",
  created_at: now,
  updated_at: now,
});

const notebookFile = (userId: string, notebookId: string, extra: Record<string, unknown> = {}) => ({
  user_id: userId,
  notebook_id: notebookId,
  file_name: "chapter-1.pdf",
  file_path: `notebooks/${userId}/${notebookId}/chapter-1.pdf`,
  file_type: "application/pdf",
  file_size: 1024,
  created_at: now,
  ...extra,
});

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "mindora-rules-test",
    firestore: {
      rules: readFileSync(resolve(__dirname, "../firestore.rules"), "utf8"),
      host: process.env.FIRESTORE_EMULATOR_HOST?.split(":")[0] ?? "127.0.0.1",
      port: Number(process.env.FIRESTORE_EMULATOR_HOST?.split(":")[1] ?? 8080),
    },
  });
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

const alice = () => testEnv.authenticatedContext(ALICE).firestore();
const bob = () => testEnv.authenticatedContext(BOB).firestore();
const anon = () => testEnv.unauthenticatedContext().firestore();

async function seed(path: string, data: Record<string, unknown>): Promise<void> {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), path), data);
  });
}

describe("authentication boundary", () => {
  it("rejects signed-out reads and writes", async () => {
    await seed(`subjects/a1`, subject(ALICE));
    await assertFails(getDoc(doc(anon(), "subjects/a1")));
    await assertFails(setDoc(doc(anon(), "subjects/b1"), subject(ALICE)));
  });
});

describe("owner CRUD", () => {
  it("lets a student create, read, update and delete their own subject", async () => {
    const db = alice();
    const created = await assertSucceeds(addDoc(collection(db, "subjects"), subject(ALICE)));
    await assertSucceeds(getDoc(created));
    await assertSucceeds(updateDoc(created, { name: "Further Maths", updated_at: now }));
    await assertSucceeds(deleteDoc(created));
  });

  it("keeps timestamps and ownership out of bounds for writes", async () => {
    const db = alice();
    const created = await assertSucceeds(addDoc(collection(db, "subjects"), subject(ALICE)));
    await assertFails(updateDoc(created, { user_id: BOB }));
  });
});

describe("cross-user isolation", () => {
  it("does not let another student read, update or delete a record", async () => {
    await seed(`subjects/alice-subject`, subject(ALICE));
    const db = bob();
    await assertFails(getDoc(doc(db, "subjects/alice-subject")));
    await assertFails(updateDoc(doc(db, "subjects/alice-subject"), { name: "Hijacked" }));
    await assertFails(deleteDoc(doc(db, "subjects/alice-subject")));
  });

  it("cannot create a record owned by someone else", async () => {
    const db = bob();
    await assertFails(addDoc(collection(db, "subjects"), subject(ALICE)));
    await assertFails(addDoc(collection(db, "tasks"), task(ALICE)));
  });

  it("scopes queries to the caller and rejects a foreign ownership query", async () => {
    await seed("tasks/a-task", task(ALICE));
    await seed("tasks/b-task", task(BOB));
    const snapshot = await assertSucceeds(
      getDocs(query(collection(bob(), "tasks"), where("user_id", "==", BOB))),
    );
    if (snapshot.size !== 1 || snapshot.docs[0].id !== "b-task") {
      throw new Error(`Expected only bob's task, received ${snapshot.size} documents.`);
    }
    // Rules are not filters: a query aimed at another student's records is denied.
    await assertFails(getDocs(query(collection(bob(), "tasks"), where("user_id", "==", ALICE))));
  });
});

describe("field validation", () => {
  it("rejects invalid subjects", async () => {
    const db = alice();
    await assertFails(addDoc(collection(db, "subjects"), subject(ALICE, { color: "indigo" })));
    await assertFails(addDoc(collection(db, "subjects"), subject(ALICE, { target_grade: 900 })));
    await assertFails(addDoc(collection(db, "subjects"), subject(ALICE, { name: "" })));
  });

  it("rejects invalid tasks and assessments", async () => {
    const db = alice();
    await assertFails(addDoc(collection(db, "tasks"), task(ALICE, { priority: "urgent" })));
    await assertFails(addDoc(collection(db, "tasks"), task(ALICE, { due_date: "tomorrow" })));
    await assertFails(
      addDoc(collection(db, "assessments"), assessment(ALICE, { assessment_type: "Essay" })),
    );
    await assertSucceeds(addDoc(collection(db, "assessments"), assessment(ALICE)));
  });

  it("limits notification updates to the read flag", async () => {
    await seed("notifications/n1", {
      user_id: ALICE,
      title: "Welcome",
      message: "Hello",
      notification_type: "system",
      is_read: false,
      created_at: now,
    });
    await assertSucceeds(updateDoc(doc(alice(), "notifications/n1"), { is_read: true }));
    await assertFails(updateDoc(doc(alice(), "notifications/n1"), { message: "Rewritten" }));
  });
});

describe("related records", () => {
  it("requires the parent notebook to be owned by the caller", async () => {
    await seed("notebooks/alice-notebook", notebook(ALICE));
    const db = alice();
    await assertSucceeds(
      addDoc(collection(db, "notebookFiles"), notebookFile(ALICE, "alice-notebook")),
    );
    await assertFails(
      addDoc(collection(bob(), "notebookFiles"), notebookFile(BOB, "alice-notebook")),
    );
    await assertFails(
      addDoc(collection(db, "notebookFiles"), notebookFile(ALICE, "alice-notebook", {
        file_path: `notebooks/${BOB}/alice-notebook/steal.pdf`,
      })),
    );
  });

  it("requires milestone goals to belong to the caller", async () => {
    await seed("goals/alice-goal", {
      user_id: ALICE,
      title: "Get an A",
      description: "",
      category: "Academic",
      target_date: "2026-06-01",
      progress: 0,
      status: "active",
      created_at: now,
      updated_at: now,
    });
    await assertSucceeds(
      addDoc(collection(alice(), "goalMilestones"), {
        user_id: ALICE,
        goal_id: "alice-goal",
        title: "First milestone",
        completed: false,
        completed_at: null,
        position: 0,
        created_at: now,
      }),
    );
    await assertFails(
      addDoc(collection(bob(), "goalMilestones"), {
        user_id: BOB,
        goal_id: "alice-goal",
        title: "Injected milestone",
        completed: false,
        completed_at: null,
        position: 0,
        created_at: now,
      }),
    );
  });
});

describe("profile documents", () => {
  const profile = (userId: string, extra: Record<string, unknown> = {}) => ({
    user_id: userId,
    email: `${userId}@school.test`,
    full_name: "Example Student",
    username: null,
    avatar_url: null,
    school_name: "",
    grade_level: "",
    bio: "",
    program: "",
    location: "",
    phone: "",
    created_at: now,
    updated_at: now,
    ...extra,
  });

  it("keeps users/{uid} private and non-deletable from the client", async () => {
    await assertSucceeds(setDoc(doc(alice(), "users", ALICE), profile(ALICE)));
    await assertSucceeds(getDoc(doc(alice(), "users", ALICE)));
    await assertFails(getDoc(doc(bob(), "users", ALICE)));
    await assertFails(setDoc(doc(bob(), "users", ALICE), profile(ALICE)));
    await assertFails(setDoc(doc(bob(), "users", BOB), profile(ALICE)));
    await assertFails(deleteDoc(doc(alice(), "users", ALICE)));
  });

  it("keeps userPreferences private", async () => {
    const preferences = {
      user_id: ALICE,
      theme: "dark",
      notification_preferences: {},
      privacy_preferences: {},
      locale: "en-GB",
      week_starts_on: "monday",
      updated_at: now,
    };
    await assertSucceeds(setDoc(doc(alice(), "userPreferences", ALICE), preferences));
    await assertFails(getDoc(doc(bob(), "userPreferences", ALICE)));
    await assertFails(setDoc(doc(bob(), "userPreferences", ALICE), preferences));
  });
});

describe("default deny", () => {
  it("blocks unknown collections", async () => {
    await assertFails(setDoc(doc(alice(), "adminSecrets/root"), { value: "shh" }));
    await assertFails(getDoc(doc(alice(), "adminSecrets/root")));
  });
});
