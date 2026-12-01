# Services layer

This folder is the only place that should know where data comes from. Pages and
components never import a backend SDK.

- `api.ts` — `StudentOsRepository`, the typed contract the data layer implements.
- `demoSource.ts` — adapts `src/data/demoData.ts` into that contract.
- `demoWorkspace.ts` — builds the explicit demo workspace used when Firebase is
  not configured.
- `workspace.ts` — assembles Firestore documents into the UI view models and
  computes analytics. Pages only ever see these types.
- `firebase/` — the Firebase implementation of every operation.

## Firebase service structure

| File | Responsibility |
| --- | --- |
| `firebase/client.ts` | Shared Firestore helpers: owner-scoped queries, CRUD, real-time listeners, error mapping |
| `firebase/auth.ts` | Registration, login, logout, verification, password reset, account deletion |
| `firebase/academics.ts` | Subjects, assessments, study sessions, revision items, practice results |
| `firebase/planner.ts` | Tasks and extracurricular activities |
| `firebase/goals.ts` | Goals and milestones |
| `firebase/studyspace.ts` | Notebooks and notebook files (with Storage) |
| `firebase/library.ts` | Reading library |
| `firebase/growth.ts` | Skills, skill logs, portfolio projects, certificates |
| `firebase/profile.ts` | Profile, preferences, notifications, account deletion helper |
| `firebase/storage.ts` | Cloud Storage uploads, progress, download URLs, deletes |
| `firebase/mappers.ts` | Firestore document → UI view model mapping |
| `firebase/index.ts` | `loadWorkspace()` — one parallel round of reads |

## Rules

1. **Ownership first.** Every query goes through `ownedQuery(name, userId, …)`,
   which always adds `where("user_id", "==", userId)`.
2. **Errors are real.** Failures throw a readable `DataError`; nothing is
   swallowed and no success is reported for a failed write.
3. **Demo is explicit.** When Firebase is not configured, `StudentOsProvider`
   serves `createDemoWorkspace()` and the UI banners it. Demo mutations never
   claim to persist.
4. **Secrets stay server-side.** AI and account deletion live in Cloud
   Functions (`functions/`).

## AI (Step 3)

`aiChat` in `functions/src/ai.ts` is the only place that may call OpenRouter. It
reads the `OPENROUTER_API_KEY` secret, defaults to the free
`nvidia/nemotron-3-ultra-550b-a55b:free` model, and never falls back to a paid
model. The UI does not call it yet, and no fake responses exist in the client.
