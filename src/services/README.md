# Services layer

This folder is the only place that should know where data comes from.

- `api.ts` — `StudentOsRepository`, the typed contract the future backend implements.
- `demoSource.ts` — adapts `src/data/demoData.ts` into that contract.

## Step 2: Supabase

Do **not** install or configure Supabase in Step 1. When Step 2 begins:

1. Add `src/services/supabase.ts` with `createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)`.
2. Add env vars to an untracked `.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Never commit keys.
3. Implement `StudentOsRepository` with real queries and row-level security policies scoped by `auth.uid()`.
4. Replace `demoRepository` usage with a provider that reads the repository, keeping pages unchanged.
5. Move the mutable demo state in `providers/DemoDataProvider.tsx` to real mutations (optimistic updates + rollback).

Suggested tables: `profiles`, `subjects`, `assessments`, `tasks`, `goals`, `goal_milestones`, `activities`, `skills`, `projects`, `certificates`, `achievements`, `library_items`, `notebooks`, `notebook_sources`, `study_sessions`, `notifications`.

Storage: use Supabase Storage buckets (`notebook-sources`, `avatars`) for real uploads. The StudySpace dropzone currently keeps files in browser memory only.

AI: any model calls must move server-side (Supabase Edge Function or a Worker). Never ship an AI API key to the browser. The canned responses in `pages/StudySpace.tsx` are placeholders.
