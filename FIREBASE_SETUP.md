# FIREBASE_SETUP — connect Mindora to Firebase

Mindora runs entirely on Firebase: **Authentication**, **Cloud Firestore**,
**Cloud Storage**, **Cloud Functions** and **Security Rules**, accessed through
the modular Firebase JS SDK (TypeScript).

When Firebase is not configured the app runs in a clearly labelled **demo mode**
with sample records. Nothing is written, no upload succeeds and no success
message is shown — the UI never pretends data was saved.

---

## 1. Create the Firebase project

1. Open <https://console.firebase.google.com> → **Add project**.
2. Disable Google Analytics unless you want it (the app does not use it).
3. Wait for provisioning, then open **Project settings → General**.

## 2. Register the web app

1. In **Your apps**, click the **Web** (`</>`) icon.
2. Nickname e.g. `Mindora web`, do **not** enable Hosting here.
3. Copy the generated `firebaseConfig` object.

## 3. Configure the environment

```bash
cp .env.example .env
```

Fill in the values (they are public configuration, not secrets):

```
VITE_FIREBASE_API_KEY=<apiKey>
VITE_FIREBASE_AUTH_DOMAIN=<projectId>.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=<projectId>
VITE_FIREBASE_STORAGE_BUCKET=<projectId>.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=<messagingSenderId>
VITE_FIREBASE_APP_ID=<appId>
```

Restart the dev server (`npm run dev`) after changing `.env`.

`src/lib/firebase.ts` validates the values and reports the first problem on the
in-app **Setup** page (`/setup`).

## 4. Enable Authentication

Authentication → **Sign-in method** → enable **Email/Password**:

- Registration, login, logout, email verification and password reset are all
  implemented in `src/services/firebase/auth.ts`.
- Authentication → **Settings → Authorized domains**: add `localhost` and your
  deployed domain.
- Authentication → **Templates**: customise the *Email address verification* and
  *Password reset* emails. Set the action URL to your deployed origin.
- Verification: signup sends Firebase's verification email; the workspace banner
  has **I've verified** (re-reads the flag) and **Resend**.
- Password reset: Firebase sends its hosted reset page; the student sets a new
  password there and signs in with it. Signed-in users can also change the
  password from Settings.

## 5. Create Cloud Firestore

Firestore Database → **Create database** → production mode → choose a region
(e.g. `europe-west2`) → create.

Then deploy rules and indexes from this repository:

```bash
npm install -g firebase-tools      # or use npx firebase
firebase login
firebase use --add                 # select your project, alias: default
firebase deploy --only firestore
```

This uploads `firestore.rules` and `firestore.indexes.json`. Without the rules
every read fails with `permission-denied`; without the indexes the list queries
fail with `failed-precondition` and the console prints a direct index link.

## 6. Create Cloud Storage

Storage → **Get started** → production mode → same region. Then:

```bash
firebase deploy --only storage
```

## 7. Deploy Cloud Functions

Cloud Functions require the **Blaze** (pay-as-you-go) plan. Free-tier usage is
normally enough for a single student project.

```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

Set the AI secret (Step 3, optional until AI is used):

```bash
firebase functions:secrets:set OPENROUTER_API_KEY
```

See `FIREBASE_FUNCTIONS.md` for each function and its permissions.

## 8. App Check (recommended)

1. App Check → **Apps** → your web app → **reCAPTCHA v3** → register a site key.
2. Add `VITE_FIREBASE_APP_CHECK_SITE_KEY=<site-key>` to `.env`.
3. For local development: App Check → **Manage debug tokens** → create one,
   then set `VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN=<token>`.
4. Once traffic is verified, enforce App Check for Firestore, Storage and
   Functions in the console. `aiChat` and `prepareStudyDocument` enforce it in
   code, so deploy the client with App Check configured before deploying them.

## 9. Run locally

```bash
npm install
npm run dev
```

Real backend against the live project: open `/auth`, create an account, verify
the email, then use the workspace.

Full local stack with emulators:

```bash
npm install -g firebase-tools
firebase emulators:start
# in another terminal
VITE_USE_FIREBASE_EMULATORS=true npm run dev
```

The emulator UI runs at <http://127.0.0.1:4000>.

## 10. Verify the security rules

```bash
npm run test:rules
```

Requires Java (the Firestore emulator is a JVM process). The suite in
`tests/firestore.rules.test.ts` covers signed-out denial, owner CRUD, cross-user
isolation, forged ownership, invalid fields and default deny.

## 11. Deploy the frontend

Build with `npm run build` and host `dist/` on any static host (Firebase
Hosting, Netlify, Vercel, Cloudflare Pages). Add the deployed origin to
**Authentication → Authorized domains** and to App Check.

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| “Firebase is not configured” banner | `.env` missing/incomplete | Fill the six `VITE_FIREBASE_*` values and restart Vite |
| `auth/operation-not-allowed` on sign-up | Email provider disabled | Enable Email/Password in Authentication |
| `permission-denied` on every read | Rules not deployed | `firebase deploy --only firestore` |
| `failed-precondition` with an index link | Missing composite index | `firebase deploy --only firestore:indexes` |
| Uploads rejected | Storage rules not deployed, or file too large/wrong type | `firebase deploy --only storage` |
| Account deletion returns `not-found` | Functions not deployed | `firebase deploy --only functions` |
| `auth/unauthorized-domain` | Origin not authorised | Authentication → Settings → Authorized domains |
| AI returns “secret is not configured” | OpenRouter key missing | `firebase functions:secrets:set OPENROUTER_API_KEY` |
