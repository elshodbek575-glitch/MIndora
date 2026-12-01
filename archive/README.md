# Archive — retired Supabase backend

These files belong to the previous Supabase/PostgreSQL backend. They are kept
for history only and are **not** part of the build, deployment or runtime.

- `supabase/migrations/*.sql` — the old schema, RLS policies, storage policies and
  the `delete_own_account` RPC. Nothing runs them any more.
- `legacy-docs/` — `SUPABASE_SETUP.md`, `DATABASE_SCHEMA.md`,
  `BACKEND_ARCHITECTURE.md`, `ENVIRONMENT_VARIABLES.md` as they were before the
  migration.

The active backend is Firebase. Start with:

- `FIREBASE_SETUP.md` — create the project and deploy
- `FIREBASE_DATABASE_SCHEMA.md` — collections, fields and indexes
- `FIREBASE_SECURITY.md` — rules, App Check, account deletion
- `FIREBASE_STORAGE.md` — buckets, uploads, private downloads
- `FIREBASE_FUNCTIONS.md` — Cloud Functions
- `FIREBASE_ENVIRONMENT.md` — environment variables and scripts

If you need to move old rows to Firestore, see the migration section at the end
of `FIREBASE_DATABASE_SCHEMA.md`. Delete this folder once you are satisfied that
no live data remains in Supabase.
