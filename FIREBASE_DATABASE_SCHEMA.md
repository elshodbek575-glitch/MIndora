# FIREBASE_DATABASE_SCHEMA — Cloud Firestore data model

Firestore is schemaless; this document is the authoritative description of the
documents the app writes and reads. Types live in `src/types/database.ts` and
are enforced at runtime by `firestore.rules`.

## Model

- **Flat top-level collections.** Every student-owned document carries
  `user_id` = Firebase Auth `uid`.
- **Timestamps are ISO-8601 strings** (`created_at`, `updated_at`, `due_date`,
  `session_date`, …) so the existing UI formatters and date logic are unchanged.
- **Relationships are document ids**: `subject_id`, `goal_id`, `notebook_id`,
  `assessment_id`, `skill_id`. There are no SQL joins; the workspace loader
  issues one query per collection in parallel and the mapper layer assembles the
  view models (`src/services/firebase/mappers.ts`).
- **Documents are keyed by uid** in two profile collections:
  `users/{uid}` and `userPreferences/{uid}`.
- **Deletes are explicit.** Firestore has no `ON DELETE CASCADE`, so the service
  layer repairs relationships (e.g. deleting a subject deletes its assessments
  and unassigns its study sessions).

## Collections (19)

| # | Collection | Owner field | Document id | Purpose |
| --- | --- | --- | --- | --- |
| 1 | `users` | `user_id` (= id) | uid | Student profile |
| 2 | `subjects` | `user_id` | auto | Subjects/courses |
| 3 | `assessments` | `user_id` | auto | Exams, quizzes, coursework |
| 4 | `studySessions` | `user_id` | auto | Classes and study blocks |
| 5 | `tasks` | `user_id` | auto | Planner tasks |
| 6 | `activities` | `user_id` | auto | Extracurriculars |
| 7 | `goals` | `user_id` | auto | Goals |
| 8 | `goalMilestones` | `user_id` | auto | Milestones of a goal |
| 9 | `notebooks` | `user_id` | auto | Study notebooks |
| 10 | `notebookFiles` | `user_id` | auto | Uploaded notebook documents |
| 11 | `libraryItems` | `user_id` | auto | Reading library |
| 12 | `skills` | `user_id` | auto | Skills tracker |
| 13 | `skillLogs` | `user_id` | auto | Skill development entries |
| 14 | `portfolioProjects` | `user_id` | auto | Portfolio projects |
| 15 | `certificates` | `user_id` | auto | Certificates and awards |
| 16 | `notifications` | `user_id` | auto | In-app notifications |
| 17 | `userPreferences` | `user_id` (= id) | uid | Theme, locale, notification/privacy prefs |
| 18 | `examRevisionItems` | `user_id` | auto | Revision topics for exams |
| 19 | `practiceResults` | `user_id` | auto | Practice test results |

`aiUsage` (written only by the `aiChat` function) holds a per-user daily AI
request counter.

## Document shapes

### `users/{uid}`
```ts
{
  user_id: string;        // == uid, immutable
  email: string;
  full_name: string;
  username: string | null;
  avatar_url: string | null;
  school_name: string;
  grade_level: string;
  bio: string;
  program: string;
  location: string;
  phone: string;
  created_at: string;     // ISO-8601, immutable
  updated_at: string;
}
```

### `userPreferences/{uid}`
```ts
{
  user_id: string; theme: "light" | "dark" | "system";
  notification_preferences: object; privacy_preferences: object;
  locale: string; week_starts_on: "monday" | "sunday"; updated_at: string;
}
```

### `subjects/{id}`
`user_id, name, color (#RRGGBB), description, teacher, target_grade (0–100),
code, credits, created_at, updated_at`

### `assessments/{id}`
`user_id, subject_id | null, title, assessment_type (Exam|Quiz|Assignment|Project|Presentation),
assessment_date (YYYY-MM-DD), due_date (YYYY-MM-DD), weighting (0–100),
status (upcoming|submitted|graded|overdue), score | null, maximum_score | null,
room, notes, created_at, updated_at`

The subject grade shown in Academics is derived: the mean percentage of graded
assessments for that subject (`gradeForSubject` in the mapper layer).

### `studySessions/{id}`
`user_id, subject_id | null, title, duration_minutes (0–1440),
session_date, start_time | null ("HH:mm"), end_time | null,
session_type (Class|Study|Revision|Break), focus_rating | null (1–5),
notes, created_at`

### `tasks/{id}`
`user_id, title, description, subject_id | null, due_date,
priority (high|medium|low), task_type (homework|assignment|study|personal),
status (open|done), estimated_minutes, completed_at | null, created_at, updated_at`

### `activities/{id}`
`user_id, name, category (Club|Sport|Competition|Volunteering), description,
role, duration_minutes, activity_date, next_meeting, highlight, created_at`

### `goals/{id}` and `goalMilestones/{id}`
Goal: `user_id, title, description, category, target_date, progress (0–100),
status (active|completed|paused), created_at, updated_at`

Milestone: `user_id, goal_id, title, completed, completed_at | null,
position, created_at`

### `notebooks/{id}` and `notebookFiles/{id}`
Notebook: `user_id, title, subject_id | null, description, color,
created_at, updated_at`

File: `user_id, notebook_id, file_name, file_path
("notebooks/{uid}/{notebookId}/…"), file_type, file_size (≤ 25 MB), created_at`

### `libraryItems/{id}`
`user_id, title, author, item_type (Book|PDF|Article|Notes), category,
description, cover_url | null, total_pages | null, current_page, progress (0–100),
status (unread|reading|finished), created_at, updated_at`

### `skills/{id}` and `skillLogs/{id}`
Skill: `user_id, name, category, current_level (0–100), target_level (0–100),
description, created_at, updated_at`

Log: `user_id, skill_id | null, description, progress_change (-100…100),
log_date, created_at`

### `portfolioProjects/{id}`
`user_id, title, description, project_url | null, image_url | null,
technologies: string[], status (Live|In progress|Archived), created_at, updated_at`

### `certificates/{id}`
`user_id, title, issuing_organization, issue_date, certificate_url | null,
credential_id, category (Award|Certificate|Milestone|Recognition),
skills: string[], created_at`

### `notifications/{id}`
`user_id, title, message, notification_type (deadline|grade|system|goal),
is_read, created_at`

### `examRevisionItems/{id}`
`user_id, subject_id | null, assessment_id | null, topic,
confidence_level (low|medium|high), is_completed, notes, created_at, updated_at`

### `practiceResults/{id}`
`user_id, subject_id | null, assessment_id | null, title, score,
maximum_score, duration_seconds, taken_at, created_at`

## Queries and indexes

All list queries are `where("user_id", "==", uid)` plus one `orderBy`. Each
combination needs a composite index, defined in `firestore.indexes.json`:

| Collection | Filter | Order | Limit |
| --- | --- | --- | --- |
| subjects | user_id | name ↑ | — |
| assessments | user_id | due_date ↑ | — |
| studySessions | user_id | session_date ↓ | 400 |
| tasks | user_id | due_date ↑ | — |
| activities | user_id | activity_date ↓ | — |
| goals | user_id | created_at ↓ | — |
| goalMilestones | user_id | position ↑ | — |
| notebooks | user_id | updated_at ↓ | — |
| notebookFiles | user_id | created_at ↓ | — |
| libraryItems | user_id | created_at ↓ | — |
| skills | user_id | name ↑ | — |
| skillLogs | user_id | log_date ↓ | 100 |
| portfolioProjects | user_id | updated_at ↓ | — |
| certificates | user_id | issue_date ↓ | — |
| notifications | user_id | created_at ↓ | 50 |
| examRevisionItems | user_id | created_at ↑ | — |
| practiceResults | user_id | taken_at ↓ | 50 |

Relationship cleanup uses single-field equality queries
(`subject_id`, `goal_id`, `notebook_id`, `assessment_id`, `skill_id`) which
Firestore indexes automatically.

## Pagination

List limits are applied in the query options (`ListOptions.limitTo`) for the
collections that can grow quickly: study sessions (400), skill logs (100),
notifications (50) and practice results (50). The workspace is loaded in one
parallel round (`loadWorkspace`), so the app keeps its single loading state.

## Real-time listeners

`subscribeOwned()` in `src/services/firebase/client.ts` wraps `onSnapshot` with
the same owner-scoped query. `StudentOsProvider` listens to `tasks` and
`notifications`, so changes appear instantly in the planner and notification
menu across tabs and devices. Everything else refreshes after a mutation.

## Migrating old Supabase/PostgreSQL data

The previous SQL migrations are archived in `archive/supabase/` and are no
longer part of the build or deployment. If you have live Postgres rows to move:

1. Export each table to JSON.
2. Rename tables to collections (`study_sessions` → `studySessions`,
   `goal_milestones` → `goalMilestones`, `library_items` → `libraryItems`,
   `skill_logs` → `skillLogs`, `portfolio_projects` → `portfolioProjects`,
   `exam_revision_items` → `examRevisionItems`, `practice_results` →
   `practiceResults`, `profiles` → `users`, `user_preferences` →
   `userPreferences`).
3. Keep the field names (they are identical) and set `user_id` to the matching
   Firebase Auth uid.
4. Upload with the Admin SDK or `firebase-admin` import script — never from the
   browser, and never with a service-account key committed to the repo.
