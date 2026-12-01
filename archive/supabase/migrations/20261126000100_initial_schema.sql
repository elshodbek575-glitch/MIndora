-- StudentOS — initial schema
-- All learner-owned tables key off auth.users(id) so Row Level Security can be
-- enforced with auth.uid(). Run with `supabase db push` or paste into the
-- Supabase SQL editor in order.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- A. profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  username text,
  avatar_url text,
  school_name text not null default '',
  grade_level text not null default '',
  bio text not null default '',
  program text not null default '',
  location text not null default '',
  phone text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists profiles_username_key
  on public.profiles (lower(username))
  where username is not null;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- B. subjects
-- ---------------------------------------------------------------------------
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  color text not null default '#4F46E5',
  description text not null default '',
  teacher text not null default '',
  target_grade numeric(5,2) not null default 90 check (target_grade between 0 and 100),
  code text not null default '',
  credits integer not null default 0 check (credits >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists subjects_user_id_idx on public.subjects (user_id);
create unique index if not exists subjects_user_name_key on public.subjects (user_id, lower(name));

drop trigger if exists subjects_set_updated_at on public.subjects;
create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- C. assessments
-- ---------------------------------------------------------------------------
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  assessment_type text not null default 'Assignment'
    check (assessment_type in ('Exam', 'Quiz', 'Assignment', 'Project', 'Presentation')),
  score numeric(7,2) check (score is null or score >= 0),
  maximum_score numeric(7,2) check (maximum_score is null or maximum_score > 0),
  assessment_date date not null default current_date,
  due_date date,
  weighting numeric(5,2) not null default 0 check (weighting between 0 and 100),
  status text not null default 'upcoming'
    check (status in ('upcoming', 'submitted', 'graded', 'overdue')),
  room text not null default '',
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint assessments_score_within_max
    check (score is null or maximum_score is null or score <= maximum_score)
);

create index if not exists assessments_user_id_idx on public.assessments (user_id);
create index if not exists assessments_subject_id_idx on public.assessments (subject_id);
create index if not exists assessments_due_date_idx on public.assessments (user_id, due_date);

drop trigger if exists assessments_set_updated_at on public.assessments;
create trigger assessments_set_updated_at
  before update on public.assessments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- D. study_sessions
-- ---------------------------------------------------------------------------
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 160),
  duration_minutes integer not null default 0 check (duration_minutes between 0 and 1440),
  session_date date not null default current_date,
  start_time time,
  end_time time,
  session_type text not null default 'Study'
    check (session_type in ('Class', 'Study', 'Revision', 'Break')),
  focus_rating smallint check (focus_rating is null or focus_rating between 1 and 5),
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists study_sessions_user_date_idx
  on public.study_sessions (user_id, session_date desc);

-- ---------------------------------------------------------------------------
-- E. tasks
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  subject_id uuid references public.subjects(id) on delete set null,
  due_date date not null default current_date,
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'done')),
  task_type text not null default 'homework'
    check (task_type in ('homework', 'assignment', 'study', 'personal')),
  estimated_minutes integer not null default 30 check (estimated_minutes between 0 and 1440),
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists tasks_user_due_idx on public.tasks (user_id, due_date);
create index if not exists tasks_user_status_idx on public.tasks (user_id, status);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- F. activities
-- ---------------------------------------------------------------------------
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 160),
  category text not null default 'Club'
    check (category in ('Club', 'Sport', 'Competition', 'Volunteering')),
  description text not null default '',
  role text not null default 'Member',
  duration_minutes integer not null default 0 check (duration_minutes between 0 and 100000),
  activity_date date not null default current_date,
  next_meeting text not null default '',
  highlight text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists activities_user_idx on public.activities (user_id, activity_date desc);

-- ---------------------------------------------------------------------------
-- G. goals
-- ---------------------------------------------------------------------------
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  category text not null default 'Academic',
  target_date date not null default current_date,
  progress integer not null default 0 check (progress between 0 and 100),
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists goals_user_idx on public.goals (user_id, status);

drop trigger if exists goals_set_updated_at on public.goals;
create trigger goals_set_updated_at
  before update on public.goals
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- H. goal_milestones
-- ---------------------------------------------------------------------------
create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  completed boolean not null default false,
  completed_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists goal_milestones_goal_idx
  on public.goal_milestones (goal_id, position);
create index if not exists goal_milestones_user_idx on public.goal_milestones (user_id);

-- ---------------------------------------------------------------------------
-- I. notebooks
-- ---------------------------------------------------------------------------
create table if not exists public.notebooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  subject_id uuid references public.subjects(id) on delete set null,
  description text not null default '',
  color text not null default '#4F46E5',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists notebooks_user_idx on public.notebooks (user_id);

drop trigger if exists notebooks_set_updated_at on public.notebooks;
create trigger notebooks_set_updated_at
  before update on public.notebooks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- J. notebook_files
-- ---------------------------------------------------------------------------
create table if not exists public.notebook_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notebook_id uuid not null references public.notebooks(id) on delete cascade,
  file_name text not null check (char_length(trim(file_name)) between 1 and 255),
  file_path text not null,
  file_type text not null default 'application/octet-stream',
  file_size bigint not null default 0 check (file_size >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists notebook_files_notebook_idx on public.notebook_files (notebook_id);
create index if not exists notebook_files_user_idx on public.notebook_files (user_id);

-- ---------------------------------------------------------------------------
-- K. library_items
-- ---------------------------------------------------------------------------
create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  author text not null default '',
  item_type text not null default 'Book' check (item_type in ('Book', 'PDF', 'Article', 'Notes')),
  category text not null default 'General',
  description text not null default '',
  cover_url text,
  total_pages integer check (total_pages is null or total_pages > 0),
  current_page integer not null default 0 check (current_page >= 0),
  progress integer not null default 0 check (progress between 0 and 100),
  status text not null default 'unread' check (status in ('unread', 'reading', 'finished', 'paused')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists library_items_user_idx on public.library_items (user_id);
create index if not exists library_items_type_idx on public.library_items (user_id, item_type);

drop trigger if exists library_items_set_updated_at on public.library_items;
create trigger library_items_set_updated_at
  before update on public.library_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- L. skills
-- ---------------------------------------------------------------------------
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  category text not null default 'Technical',
  current_level integer not null default 0 check (current_level between 0 and 100),
  target_level integer not null default 80 check (target_level between 0 and 100),
  description text not null default '',
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists skills_user_idx on public.skills (user_id);
create unique index if not exists skills_user_name_key on public.skills (user_id, lower(name));

drop trigger if exists skills_set_updated_at on public.skills;
create trigger skills_set_updated_at
  before update on public.skills
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- M. skill_logs
-- ---------------------------------------------------------------------------
create table if not exists public.skill_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_id uuid references public.skills(id) on delete cascade,
  description text not null check (char_length(trim(description)) between 1 and 500),
  progress_change integer not null default 0 check (progress_change between -100 and 100),
  log_date date not null default current_date,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists skill_logs_user_idx on public.skill_logs (user_id, log_date desc);
create index if not exists skill_logs_skill_idx on public.skill_logs (skill_id);

-- ---------------------------------------------------------------------------
-- N. portfolio_projects
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  project_url text,
  image_url text,
  technologies text[] not null default '{}',
  status text not null default 'In progress'
    check (status in ('Live', 'In progress', 'Archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists portfolio_projects_user_idx on public.portfolio_projects (user_id);

drop trigger if exists portfolio_projects_set_updated_at on public.portfolio_projects;
create trigger portfolio_projects_set_updated_at
  before update on public.portfolio_projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- O. certificates
-- ---------------------------------------------------------------------------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  issuing_organization text not null default '',
  issue_date date not null default current_date,
  certificate_url text,
  credential_id text not null default '',
  category text not null default 'Certificate'
    check (category in ('Award', 'Certificate', 'Milestone', 'Recognition')),
  skills text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists certificates_user_idx on public.certificates (user_id, issue_date desc);

-- ---------------------------------------------------------------------------
-- P. notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  message text not null default '',
  notification_type text not null default 'system'
    check (notification_type in ('deadline', 'grade', 'system', 'goal')),
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists notifications_user_idx
  on public.notifications (user_id, is_read, created_at desc);

-- ---------------------------------------------------------------------------
-- Q. user_preferences
-- ---------------------------------------------------------------------------
create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  notification_preferences jsonb not null default '{}'::jsonb,
  privacy_preferences jsonb not null default '{}'::jsonb,
  locale text not null default 'en-GB',
  week_starts_on text not null default 'monday',
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- R. exam_revision_items
-- ---------------------------------------------------------------------------
create table if not exists public.exam_revision_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  assessment_id uuid references public.assessments(id) on delete cascade,
  topic text not null check (char_length(trim(topic)) between 1 and 200),
  confidence_level text not null default 'medium'
    check (confidence_level in ('low', 'medium', 'high')),
  is_completed boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists exam_revision_items_user_idx
  on public.exam_revision_items (user_id, assessment_id);

drop trigger if exists exam_revision_items_set_updated_at on public.exam_revision_items;
create trigger exam_revision_items_set_updated_at
  before update on public.exam_revision_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Practice results (exam simulator) — required to "save practice results"
-- ---------------------------------------------------------------------------
create table if not exists public.practice_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  assessment_id uuid references public.assessments(id) on delete set null,
  title text not null default 'Practice simulation',
  score integer not null default 0 check (score >= 0),
  maximum_score integer not null default 0 check (maximum_score >= 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  taken_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists practice_results_user_idx
  on public.practice_results (user_id, taken_at desc);

-- ---------------------------------------------------------------------------
-- New-user bootstrap: profile + default preferences, never demo records
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Goal progress is computed from milestones, never trusted from the client
-- ---------------------------------------------------------------------------
create or replace function public.recalculate_goal_progress()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_goal uuid;
  total integer;
  done integer;
begin
  target_goal := coalesce(new.goal_id, old.goal_id);

  select count(*), count(*) filter (where completed)
    into total, done
  from public.goal_milestones
  where goal_id = target_goal;

  update public.goals
  set progress = case when total = 0 then 0 else round((done::numeric / total) * 100)::int end,
      status = case
        when total > 0 and done = total then 'completed'
        when status = 'completed' then 'active'
        else status
      end,
      updated_at = timezone('utc', now())
  where id = target_goal;

  return null;
end;
$$;

drop trigger if exists goal_milestones_progress on public.goal_milestones;
create trigger goal_milestones_progress
  after insert or update or delete on public.goal_milestones
  for each row execute function public.recalculate_goal_progress();
