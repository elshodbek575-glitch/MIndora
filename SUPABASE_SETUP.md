# StudentOS — Supabase setup

StudentOS stores accounts, records and files in Supabase. Until it is configured the app runs in a
clearly labelled **demo mode** with sample records that reset on reload. Nothing is written to a
database in demo mode and no fake success messages are shown.

## 1. Create a project

1. Create a project at [supabase.com](https://supabase.com) (a free project is enough).
2. Wait for provisioning, then open **Project Settings → API**.
3. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / publishable key** → `VITE_SUPABASE_ANON_KEY`

> Never use the `service_role` key in this app. It bypasses Row Level Security and would expose every
> account. The anon key is designed for browsers; RLS is the security boundary.

## 2. Environment variables

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_ENABLE_DEMO_MODE=true
```

Restart the dev server after editing `.env` — Vite reads these at startup. `.env` is gitignored.

## 3. Apply the database migrations

Run the files in `supabase/migrations` **in filename order**:

| File | What it does |
| --- | --- |
| `20261126000100_initial_schema.sql` | 20 tables, constraints, indexes, `updated_at` triggers, new-user bootstrap, goal-progress trigger |
| `20261126000200_rls_policies.sql` | Enables RLS, per-table owner policies, parent-ownership checks, owner-immutability triggers |
| `20261126000300_storage.sql` | Creates the four storage buckets and object policies |
| `20261126000400_account_rpc.sql` | `delete_own_account()` definer function |

### Option A — Supabase CLI

```bash
npm install -g supabase
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

### Option B — SQL editor

Open **SQL Editor** in the dashboard and paste each file, one at a time, in the order above.

Verify in **Table Editor** that the tables exist and in **Authentication → Policies** that each table
has four policies (`select`, `insert`, `update`, `delete`).

## 4. Authentication

1. **Authentication → Providers → Email**: enable it.
2. **Production**: keep **Confirm email** on. Set **Site URL** to your deployed origin and add the
   origin (plus `/**`) to **Redirect URLs**. Password reset links need this.
3. **Local development**: you may disable **Confirm email** while iterating. If it is enabled, the
   sign-up screen shows a confirmation panel and the app will not create a session until the link is
   opened.
4. The first sign-in creates a `profiles` row and a `user_preferences` row through the
   `on_auth_user_created` trigger. No demo data is inserted.

Sign-up, sign-in, sign-out, email confirmation, password reset, session restoration and protected
routes are implemented in `src/providers/AuthProvider.tsx` and `src/pages/Auth.tsx`.

## 5. Storage buckets

The storage migration creates:

| Bucket | Visibility | Limit | Contents |
| --- | --- | --- | --- |
| `notebooks` | private | 25 MB | PDF/DOC/DOCX/PPT/PPTX/TXT/MD in StudySpace |
| `certificates` | private | 10 MB | certificate documents |
| `avatars` | public read | 2 MB | profile images |
| `portfolio` | public read | 5 MB | project screenshots |

Object paths are always `{auth.uid()}/{...}`. Policies compare the first path segment to
`auth.uid()`, so one learner cannot read another's files. Notebook files are displayed through
short-lived signed URLs (one hour).

If you change a bucket's limits, update `bucketLimits` in `src/services/supabase/storage.ts` so the
client-side validation matches.

## 6. Verify RLS

Run this in the SQL editor as two different signed-in users (or use the API with each user's token):

```sql
-- Should return only your rows, never another user's.
select id, user_id, title from public.tasks;
```

Attempting to insert a row with a different `user_id` fails with a policy violation, and the
`*_owner_immutable` triggers reject any attempt to change `user_id` on update.

## 7. Local development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # typecheck + production build
```

If the app shows the demo banner after adding `.env`, the values were not read: check the variable
names, restart the server, and confirm `VITE_SUPABASE_URL` starts with `https://` and ends in
`.supabase.co`.

## 8. Production deployment

1. Build with the production env values (`npm run build`).
2. Deploy `dist/` to any static host.
3. Add a SPA rewrite so every route serves `index.html` (React Router uses `BrowserRouter`).
   - Netlify: `/* /index.html 200`
   - Vercel: a rewrite of `/(.*)` to `/index.html`
4. Add the deployed origin to Supabase **Site URL** and **Redirect URLs**.

## 9. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| “The database is not fully set up. Apply the migrations…” | Tables or RLS are missing. Run the migrations in order. |
| Sign-up succeeds but no session | Email confirmation is enabled. Open the link, or disable confirmation locally. |
| “new row violates row-level security policy” | A query is missing `user_id`, or you are using a stale session. Sign out and in again. |
| Upload rejected with 403 | Bucket policies are missing, or the session expired. Re-run the storage migration. |
| Notebook files do not open | Private bucket; a signed URL could not be created. Check the `notebooks` policies. |
| Password reset link goes to the wrong page | Add the origin to **Redirect URLs**. |
| Delete account fails | Apply `20261126000400_account_rpc.sql`; the RPC must exist and be granted to `authenticated`. |
| Charts are empty | That is real data — new accounts start with no records. Add subjects, assessments and study sessions. |
