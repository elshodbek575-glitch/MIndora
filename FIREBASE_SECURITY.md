# FIREBASE_SECURITY — rules, App Check and data isolation

Supabase Row Level Security is gone. The equivalents are **Firebase Security
Rules** (Firestore + Storage), **App Check**, and **authenticated Cloud
Functions** for privileged operations.

Nothing in the browser is trusted: the Firebase web config is public, so every
read and write is checked server-side by the rules.

---

## 1. Firestore rules (`firestore.rules`)

### Ownership helpers

```js
function signedIn()      { return request.auth != null; }
function ownsExisting()  { return signedIn() && resource.data.user_id == request.auth.uid; }
function ownsIncoming()  { return signedIn() && request.resource.data.user_id == request.auth.uid; }
function ownerUnchanged(){ return request.resource.data.user_id == resource.data.user_id; }
```

Every student-owned collection uses the same shape:

```js
match /subjects/{id} {
  allow read:   if ownsExisting();
  allow create: if ownsIncoming() && validSubject();
  allow update: if ownsExisting() && ownsIncoming() && ownerUnchanged() && validSubject();
  allow delete: if ownsExisting();
}
```

This means:

- **Read** — only the document's owner (`resource.data.user_id`).
- **Create** — the caller must stamp their own uid; a forged `user_id` fails.
- **Update** — the caller must own the existing document *and* keep `user_id`.
- **Delete** — only the owner. Nobody can delete another student's record.
- **Unknown paths** — the final `match /{document=**} { allow read, write: if false; }`
  denies everything not explicitly listed.

### Profile documents

`users/{uid}` and `userPreferences/{uid}` are keyed by uid:

- only that user may read or write them,
- `user_id` must equal the path uid (so the ownership field cannot drift),
- `users.created_at` is immutable,
- **deletes are denied** to clients — account deletion runs through the
  `deleteAccount` Cloud Function, which also removes the Auth record.

### Field validation

Rules type-check the important fields and reject out-of-range values, e.g.:

- `subjects`: `name` 1–120 chars, `color` `#RRGGBB`, `target_grade` 0–100, `credits` 0–100.
- `assessments`: `assessment_type`, `status` enums, `due_date`/`assessment_date` `YYYY-MM-DD`,
  `weighting` 0–100, `score`/`maximum_score` numeric or null.
- `tasks`: `priority`, `task_type`, `status` enums, `due_date` date, `estimated_minutes` 0–1440.
- `studySessions`: `session_type` enum, `duration_minutes` 0–1440, `focus_rating` 1–5.
- `notebookFiles`: `file_path` must start with `notebooks/{uid}/`, size ≤ 25 MB.
- `notifications`: clients may only change `is_read` on update.
- `examRevisionItems`: `confidence_level` enum, `is_completed` boolean.

### Nested relationships

`goalMilestones` and `notebookFiles` additionally verify that the parent goal or
notebook exists and belongs to the caller:

```js
get(/databases/$(database)/documents/goals/$(request.resource.data.goal_id)).data.user_id
  == request.auth.uid
```

## 2. Storage rules (`storage.rules`)

Objects are private by default and live under `{bucket}/{uid}/…`:

| Bucket | Read | Write | Limits |
| --- | --- | --- | --- |
| `avatars/{uid}/…` | owner | owner | image/png, jpeg, webp < 2 MB |
| `portfolio/{uid}/…` | owner | owner | image/png, jpeg, webp < 5 MB |
| `notebooks/{uid}/{notebookId}/…` | owner | owner | PDF, DOC(X), PPT(X), TXT, MD < 25 MB |
| `certificates/{uid}/…` | owner | owner | PDF or image < 10 MB |
| anything else | ✗ | ✗ | default deny |

Downloads use Firebase **download URLs** — unguessable, tokenised bearer links
to a private object, the Cloud Storage equivalent of a Supabase signed URL.
Storage is never public; there is no `allow read: if true` anywhere.

## 3. App Check

`src/lib/firebase.ts` initialises App Check with a reCAPTCHA v3 site key when
`VITE_FIREBASE_APP_CHECK_SITE_KEY` is present.

- Local development: create a debug token in **App Check → Manage debug tokens**
  and set `VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN`.
- Production: enforce App Check for Firestore, Storage and Cloud Functions in
  the console.
- `aiChat` and `prepareStudyDocument` set `enforceAppCheck: true` in code.
  Deploy the client with App Check configured **before** deploying those
  functions.

## 4. Cloud Functions authorisation

Every protected function re-checks the caller — the rules do not apply to the
Admin SDK, so functions must not rely on them:

| Function | Check |
| --- | --- |
| `deleteAccount` | `request.auth` required, recent sign-in required, uid taken from the token (no uid parameter exists) |
| `aiChat` | `request.auth` + App Check, per-user daily quota in a transaction |
| `prepareStudyDocument` | `request.auth` + App Check, `notebookFiles` record must have `user_id == uid` |
| `onUserCreated` | Auth trigger, writes only that uid's documents |
| `dailyDeadlineDigest` | Scheduled, scoped queries per user_id |

Secrets (`OPENROUTER_API_KEY`) are stored with
`firebase functions:secrets:set` and read with `defineSecret`. They are never
sent to the browser and never written into the repository.

## 5. Account deletion

1. The client calls the `deleteAccount` callable (an ID token is attached
   automatically).
2. The function deletes every document in the 17 owned collections
   (`where user_id == uid`, batched), all Storage objects under the uid prefixes,
   the two profile documents, then the Auth user.
3. The client signs out.

No service-account key is ever required in the browser.

## 6. Automated rule tests

`tests/firestore.rules.test.ts` runs against the Firestore emulator:

```bash
npm run test:rules
```

Coverage:

1. signed-out reads and writes are denied,
2. owner CRUD works,
3. cross-user read/update/delete is denied,
4. creating a record owned by someone else is denied,
5. changing `user_id` on update is denied,
6. invalid field values are rejected (bad colour, out-of-range grade, bad date,
   unknown enum),
7. queries scoped to another uid are denied (rules are not filters),
8. `notebookFiles` require an owned parent notebook and an uid-prefixed path,
9. `goalMilestones` require an owned parent goal,
10. `users/{uid}` and `userPreferences/{uid}` are private and non-deletable,
11. notifications only accept `is_read` changes,
12. unknown collections are denied.

## 7. Reporting a problem

If you find a way to read or write another student's data, treat it as a
security issue: add a failing test in `tests/firestore.rules.test.ts`, fix
`firestore.rules`, rerun `npm run test:rules`, then deploy with
`firebase deploy --only firestore`.
