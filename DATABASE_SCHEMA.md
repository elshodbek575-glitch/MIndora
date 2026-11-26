# StudentOS — database schema

PostgreSQL (Supabase). All identifiers are UUIDs. Every learner-owned table has
`user_id uuid references auth.users(id) on delete cascade` and RLS keyed on `auth.uid()`.

Migrations live in `supabase/migrations/`:

1. `20261126000100_initial_schema.sql`
2. `20261126000200_rls_policies.sql`
3. `20261126000300_storage.sql`
4. `20261126000400_account_rpc.sql`

## Tables

### A. `profiles`
`id` (PK → `auth.users`), `full_name`, `username` (unique, case-insensitive, nullable), `avatar_url`,
`school_name`, `grade_level`, `bio`, `program`, `location`, `phone`, `created_at`, `updated_at`.

### B. `subjects`
`id` (PK), `user_id`, `name`, `color`, `description`, `teacher`, `target_grade` (0–100), `code`,
`credits`, `created_at`, `updated_at`. Unique `(user_id, lower(name))`; index on `user_id`.

### C. `assessments`
`id`, `user_id`, `subject_id` (→ subjects, cascade), `title`, `assessment_type`
(Exam/Quiz/Assignment/Project/Presentation), `score`, `maximum_score`, `assessment_date`,
`due_date`, `weighting` (0–100), `status` (upcoming/submitted/graded/overdue), `room`, `notes`,
timestamps. Check: `score <= maximum_score` when both are present. Indexes on `user_id`,
`subject_id` and `(user_id, due_date)`.

### D. `study_sessions`
`id`, `user_id`, `subject_id` (set null), `title`, `duration_minutes` (0–1440), `session_date`,
`start_time`, `end_time`, `session_type` (Class/Study/Revision/Break), `focus_rating` (1–5),
`notes`, `created_at`. Index on `(user_id, session_date desc)`.

### E. `tasks`
`id`, `user_id`, `title`, `description`, `subject_id` (set null), `due_date`, `priority`
(high/medium/low), `status` (open/in_progress/done), `task_type`
(homework/assignment/study/personal), `estimated_minutes`, `completed_at`, timestamps.
Indexes on `(user_id, due_date)` and `(user_id, status)`.

### F. `activities`
`id`, `user_id`, `name`, `category` (Club/Sport/Competition/Volunteering), `description`, `role`,
`duration_minutes`, `activity_date`, `next_meeting`, `highlight`, `created_at`.
Hours shown in the UI are `duration_minutes / 60`.

### G. `goals`
`id`, `user_id`, `title`, `description`, `category`, `target_date`, `progress` (0–100), `status`
(active/completed/paused), timestamps. Progress is **computed by trigger**, never typed directly.

### H. `goal_milestones`
`id`, `goal_id` (→ goals, cascade), `user_id`, `title`, `completed`, `completed_at`, `position`,
`created_at`. Trigger `goal_milestones_progress` recalculates the parent goal's `progress` and
`status` on insert, update and delete.

### I. `notebooks`
`id`, `user_id`, `title`, `subject_id` (set null), `description`, `color`, timestamps.

### J. `notebook_files`
`id`, `user_id`, `notebook_id` (→ notebooks, cascade), `file_name`, `file_path`, `file_type`,
`file_size`, `created_at`. The object itself lives in the private `notebooks` storage bucket.

### K. `library_items`
`id`, `user_id`, `title`, `author`, `item_type` (Book/PDF/Article/Notes), `category`, `description`,
`cover_url`, `total_pages`, `current_page`, `progress` (0–100), `status`
(unread/reading/finished/paused), timestamps.

### L. `skills`
`id`, `user_id`, `name`, `category`, `current_level` (0–100), `target_level` (0–100),
`description`, `updated_at`. Unique `(user_id, lower(name))`.

### M. `skill_logs`
`id`, `user_id`, `skill_id` (→ skills, cascade, nullable), `description`, `progress_change`
(-100–100), `log_date`, `created_at`.

### N. `portfolio_projects`
`id`, `user_id`, `title`, `description`, `project_url`, `image_url`, `technologies text[]`,
`status` (Live/In progress/Archived), timestamps.

### O. `certificates`
`id`, `user_id`, `title`, `issuing_organization`, `issue_date`, `certificate_url`, `credential_id`,
`category` (Award/Certificate/Milestone/Recognition), `skills text[]`, `created_at`.
The `category` column lets the portfolio's “Achievements” tab reuse certificates instead of
duplicating them.

### P. `notifications`
`id`, `user_id`, `title`, `message`, `notification_type` (deadline/grade/system/goal), `is_read`,
`created_at`. Index `(user_id, is_read, created_at desc)`.

### Q. `user_preferences`
`id`, `user_id` (unique), `theme` (light/dark/system), `notification_preferences jsonb`,
`privacy_preferences jsonb`, `locale`, `week_starts_on`, `updated_at`.

### R. `exam_revision_items`
`id`, `user_id`, `subject_id` (set null), `assessment_id` (→ assessments, cascade), `topic`,
`confidence_level` (low/medium/high), `is_completed`, `notes`, timestamps.

### S. `practice_results`
`id`, `user_id`, `subject_id`, `assessment_id`, `title`, `score`, `maximum_score`,
`duration_seconds`, `taken_at`, `created_at`. Stores exam-simulator attempts.

## Why some extra columns exist

The product brief lists the canonical columns. A few fields were added because the existing UI
already displays them and removing them would have removed frontend features:

- `subjects.code`, `subjects.credits`
- `assessments.due_date`, `weighting`, `status`, `room`
- `study_sessions.start_time`, `end_time`, `session_type`
- `tasks.task_type`, `estimated_minutes`
- `activities.role`, `next_meeting`, `highlight`
- `notebooks.color`
- `certificates.credential_id`, `category`, `skills`
- `user_preferences.locale`, `week_starts_on`

## Constraints and integrity

- All child tables cascade on user deletion; `subject_id` links use `ON DELETE SET NULL` where losing
  the subject should not delete the record.
- `assessments_score_within_max` prevents a score above its maximum.
- Check constraints reject out-of-range percentages, negative durations and unknown enum values.
- `updated_at` is maintained by `set_updated_at()` triggers, never trusted from the client.
- `*_owner_immutable` triggers block changing `user_id` on update.
- Deleting a user cascades to every owned row (and therefore to milestones/files/logs).

## Indexes

Every table with `user_id` has an index on it; the most frequently filtered tables add composite
indexes for their common sort (`tasks(user_id, due_date)`, `assessments(user_id, due_date)`,
`notifications(user_id, is_read, created_at desc)`, `study_sessions(user_id, session_date desc)`).

## Row Level Security

RLS is enabled on all 19 required tables plus `practice_results`. Each table gets four policies
(`select`, `insert`, `update`, `delete`) using `auth.uid() = user_id`; profiles use `auth.uid() = id`.
Child tables (`goal_milestones`, `notebook_files`, `skill_logs`) additionally verify that the parent
row belongs to the caller, so a foreign parent id cannot be used. Storage policies require the first
path segment to equal `auth.uid()`.
