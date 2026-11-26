# StudentOS — backend architecture

## Layers

```
pages/                 presentation only; no Supabase queries
  ↕ hooks/providers
providers/
  AuthProvider         session lifecycle, sign-in/up/out, recovery, deletion
  StudentOsProvider    one workspace snapshot + typed mutations, demo or Supabase
  ThemeProvider        appearance preference (local)
  ToastProvider        consistent success/info/error feedback
  ↕
services/
  workspace.ts         builds UI view models and calculates analytics
  demoWorkspace.ts     explicit sample dataset (never mixed with real rows)
  supabase/
    client.ts          unwrap() + DataError, friendly Postgres errors
    auth.ts            auth helpers
    academics.ts       subjects, assessments, study sessions, revision, practice results
    planner.ts         tasks, activities
    goals.ts           goals, milestones
    studyspace.ts      notebooks, notebook files, signed URLs
    library.ts         library items
    growth.ts          skills, skill logs, projects, certificates
    profile.ts         profile, preferences, notifications, account deletion RPC
    storage.ts         bucket validation, XHR uploads with progress, signed URLs
    mappers.ts         row → view-model conversion
    index.ts           loadWorkspace(): one parallel batch of 19 queries
```

`lib/supabase.ts` creates the single browser client. It validates the URL and key shape, fails
closed when they are absent, and never accepts a service-role key.

## Data flow

1. `AuthProvider` restores the session (`getSession` + `onAuthStateChange`) and keeps it refreshed.
2. `RequireAuth` redirects unauthenticated visitors to `/auth` (skipped in demo mode).
3. `StudentOsProvider` loads the workspace once per signed-in user via `loadWorkspace()`, which runs
   all list queries in parallel and then signs notebook-file URLs in a best-effort step.
4. View models are derived with `useMemo`; pages never see raw rows.
5. Mutations call a repository, then reload only the affected collections (1–3 queries), never the
   whole workspace. Goal progress is recomputed by a database trigger, and the two affected
   collections are reloaded.
6. Analytics (`computeAnalytics`) is pure and derived from the same snapshot, so every page sees
   consistent numbers.

## Demo mode

Demo data is a separate, explicitly enabled code path:

- Selected only when Supabase is not configured (or `VITE_ENABLE_DEMO_MODE` allows it and there is no
  project).
- Mutations operate on in-memory sample data and reset on reload.
- A persistent amber banner says nothing is saved; file uploads and avatars are refused in demo mode
  rather than pretending to succeed.
- A real account never receives demo rows. `handle_new_user()` creates only a profile and preferences.
- Empty states are first-class: new accounts see guidance, not fabricated statistics.

## Error handling

- Every repository throws `DataError`/`Error` with a readable message; nothing is swallowed.
- Postgres codes are translated (`23505` duplicate, `23503` missing parent, `23514` constraint,
  `42501`/`42P01` missing migrations, JWT/session expiry).
- The provider catches mutation failures, shows an error toast and returns `false`, so forms do not
  close or announce success.
- `DataBoundary` renders a retryable error state for a failed workspace load.
- Optimistic updates are limited to toggling a task: the row is changed immediately and restored if
  the request fails.

## Security

- The client sends only the anon key. RLS on every table is the boundary, not frontend filtering.
- `user_id` always comes from `useAuth().session.user.id`; client-supplied ids are never trusted.
- Child writes are checked again by parent-ownership policies.
- `user_id` is immutable through triggers.
- Storage paths are namespaced by user id, private buckets use signed URLs, and bucket MIME/size
  limits are enforced server-side as well as in `storage.ts`.
- Account deletion runs through a `security definer` RPC that deletes only `auth.uid()`.
- User content is rendered as text by React (no `dangerouslySetInnerHTML`).

## Performance

- Route-level code splitting in `App.tsx`; Recharts is only loaded by pages that chart.
- One parallel workspace load, then targeted reloads.
- List queries are ordered and bounded (`limit` on notifications, sessions, logs, practice results).
- Indexes cover every owner filter and common sort.
- Derived analytics are memoised; components subscribe to the provider only once.
- Auth subscription and the simulator timer are cleaned up on unmount.

## Extending

To add an entity: add the table + RLS migration, a row type in `src/types/database.ts`, a repository in
`services/supabase/`, a mapper, a field on `WorkspaceRows`/`WorkspaceData`, a mutation in
`StudentOsProvider`, and finally the page UI. Keep queries out of pages.
