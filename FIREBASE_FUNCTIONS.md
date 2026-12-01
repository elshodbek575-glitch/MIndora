# FIREBASE_FUNCTIONS — server-side operations

Cloud Functions live in `functions/` (TypeScript, Node 20, `firebase-functions`
v6, `firebase-admin` v13). They are the only place with privileged access.

```bash
cd functions && npm install && npm run build
firebase deploy --only functions
```

## Functions

### `deleteAccount` — callable
`functions/src/account.ts`

Deletes the caller's account end to end:

1. requires a Firebase ID token (callable runtime),
2. requires sign-in within the last 5 hours (`auth_time`),
3. deletes every document in the 17 owned collections in batches of 400,
4. deletes every Storage object under the four uid prefixes,
5. deletes `userPreferences/{uid}` and `users/{uid}`,
6. deletes the Auth user with the Admin SDK.

There is **no uid parameter**: a student can only delete themselves.

Errors: `unauthenticated`, `failed-precondition` (stale sign-in),
`internal`. Client mapping lives in `src/services/firebase/auth.ts`.

### `aiChat` — callable (Step 3)
`functions/src/ai.ts`

Secure OpenRouter proxy. The UI does not call it yet; the architecture is ready.

- Secret: `OPENROUTER_API_KEY` via `defineSecret` — never in the bundle.
- Default model: `nvidia/nemotron-3-ultra-550b-a55b:free`.
- Allow-list: only free models (`DEFAULT_AI_MODEL`, `nvidia/nemotron-nano-9b-v2:free`).
  **No silent fallback to a paid model** — an unknown model is rejected.
- Enforces App Check, authentication, ≤ 30 messages, ≤ 24 000 characters.
- Per-user daily quota of 20 requests (`aiUsage/{uid}`, transactional).
- If the key is missing it returns `failed-precondition` explaining the command;
  it never returns a fake completion.
- Provider errors (401/403/429/5xx) are surfaced as real errors.

Request:
```json
{ "messages": [{ "role": "user", "content": "Explain integration by parts" }] }
```
Response:
```json
{ "model": "…", "content": "…", "usage": { }, "remainingRequestsToday": 19 }
```

### `prepareStudyDocument` — callable
`functions/src/documents.ts`

Document-processing hand-off: verifies the `notebookFiles` record belongs to the
caller (App Check enforced) and returns a **15-minute v4 signed URL** plus file
metadata for the AI pipeline. No parsing is faked.

### `onUserCreated` — Auth trigger (v1)
`functions/src/users.ts`

Creates `users/{uid}` and `userPreferences/{uid}` when an account is created
outside the app. Idempotent; the client also writes these on first sign-in for
instant UI.

### `onAssessmentCreated` — Firestore trigger
`functions/src/notifications.ts`

Creates a `notifications` document for the owner when an assessment is added.

### `dailyDeadlineDigest` — scheduled
`functions/src/notifications.ts`

Every day at 07:00 Europe/London: for each student, finds tasks due in the next
three days (open) and assessments due in the next three days, and writes one
digest notification. Skips students who disabled `deadline` notifications.
Requires the Blaze plan (scheduled functions).

## Secrets

```bash
firebase functions:secrets:set OPENROUTER_API_KEY
firebase functions:secrets:access OPENROUTER_API_KEY   # verify (do not paste into code)
```

Secret values are stored by Google Secret Manager and injected only into the
functions that declare them. They are never written to `.env`, `functions/.env`
or the repository.

## Emulator

```bash
firebase emulators:start --only functions,firestore,auth,storage
```

Callables are available at `http://127.0.0.1:5001/<project>/us-central1/<name>`.
The client connects automatically when `VITE_USE_FIREBASE_EMULATORS=true`.

## Authorisation checklist for new functions

- [ ] Use `request.auth?.uid`; never accept a uid from the client.
- [ ] Verify ownership of every document before reading or mutating it.
- [ ] Declare `enforceAppCheck: true` for user-facing callables.
- [ ] Put API keys in `defineSecret`, never in source or config files.
- [ ] Return typed `HttpsError`s; log details server-side, not to the client.
- [ ] Add a rule test if the function changes data the client also writes.
