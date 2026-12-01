-- StudentOS — Row Level Security
-- Every table is user-owned. Reads, writes and deletes are restricted to the
-- authenticated owner; child records additionally verify the parent belongs to
-- the same user, so a foreign parent id cannot be used to read or write data.

alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.assessments enable row level security;
alter table public.study_sessions enable row level security;
alter table public.tasks enable row level security;
alter table public.activities enable row level security;
alter table public.goals enable row level security;
alter table public.goal_milestones enable row level security;
alter table public.notebooks enable row level security;
alter table public.notebook_files enable row level security;
alter table public.library_items enable row level security;
alter table public.skills enable row level security;
alter table public.skill_logs enable row level security;
alter table public.portfolio_projects enable row level security;
alter table public.certificates enable row level security;
alter table public.notifications enable row level security;
alter table public.user_preferences enable row level security;
alter table public.exam_revision_items enable row level security;
alter table public.practice_results enable row level security;

-- ---------------------------------------------------------------------------
-- profiles — id IS the user id
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- simple user-owned tables
-- ---------------------------------------------------------------------------
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'subjects', 'assessments', 'study_sessions', 'tasks', 'activities',
    'goals', 'notebooks', 'notebook_files', 'library_items', 'skills',
    'skill_logs', 'portfolio_projects', 'certificates', 'notifications',
    'user_preferences', 'exam_revision_items', 'practice_results'
  ]
  loop
    execute format('drop policy if exists "%1$s_select_own" on public.%1$s', table_name);
    execute format(
      'create policy "%1$s_select_own" on public.%1$s for select using (auth.uid() = user_id)',
      table_name
    );

    execute format('drop policy if exists "%1$s_insert_own" on public.%1$s', table_name);
    execute format(
      'create policy "%1$s_insert_own" on public.%1$s for insert with check (auth.uid() = user_id)',
      table_name
    );

    execute format('drop policy if exists "%1$s_update_own" on public.%1$s', table_name);
    execute format(
      'create policy "%1$s_update_own" on public.%1$s for update using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      table_name
    );

    execute format('drop policy if exists "%1$s_delete_own" on public.%1$s', table_name);
    execute format(
      'create policy "%1$s_delete_own" on public.%1$s for delete using (auth.uid() = user_id)',
      table_name
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- child tables: owner check AND parent ownership
-- ---------------------------------------------------------------------------
drop policy if exists "goal_milestones_select_own" on public.goal_milestones;
create policy "goal_milestones_select_own" on public.goal_milestones
  for select using (
    auth.uid() = user_id
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = auth.uid()
    )
  );

drop policy if exists "goal_milestones_insert_own" on public.goal_milestones;
create policy "goal_milestones_insert_own" on public.goal_milestones
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = auth.uid()
    )
  );

drop policy if exists "goal_milestones_update_own" on public.goal_milestones;
create policy "goal_milestones_update_own" on public.goal_milestones
  for update using (
    auth.uid() = user_id
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = auth.uid()
    )
  ) with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = auth.uid()
    )
  );

drop policy if exists "goal_milestones_delete_own" on public.goal_milestones;
create policy "goal_milestones_delete_own" on public.goal_milestones
  for delete using (
    auth.uid() = user_id
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = auth.uid()
    )
  );

-- notebook_files: parent notebook must belong to the same user
drop policy if exists "notebook_files_select_own" on public.notebook_files;
create policy "notebook_files_select_own" on public.notebook_files
  for select using (
    auth.uid() = user_id
    and exists (
      select 1 from public.notebooks n
      where n.id = notebook_id and n.user_id = auth.uid()
    )
  );

drop policy if exists "notebook_files_insert_own" on public.notebook_files;
create policy "notebook_files_insert_own" on public.notebook_files
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.notebooks n
      where n.id = notebook_id and n.user_id = auth.uid()
    )
  );

drop policy if exists "notebook_files_update_own" on public.notebook_files;
create policy "notebook_files_update_own" on public.notebook_files
  for update using (
    auth.uid() = user_id
    and exists (
      select 1 from public.notebooks n
      where n.id = notebook_id and n.user_id = auth.uid()
    )
  ) with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.notebooks n
      where n.id = notebook_id and n.user_id = auth.uid()
    )
  );

drop policy if exists "notebook_files_delete_own" on public.notebook_files;
create policy "notebook_files_delete_own" on public.notebook_files
  for delete using (
    auth.uid() = user_id
    and exists (
      select 1 from public.notebooks n
      where n.id = notebook_id and n.user_id = auth.uid()
    )
  );

-- skill_logs: parent skill must belong to the same user when set
drop policy if exists "skill_logs_select_own" on public.skill_logs;
create policy "skill_logs_select_own" on public.skill_logs
  for select using (
    auth.uid() = user_id
    and (skill_id is null or exists (
      select 1 from public.skills s where s.id = skill_id and s.user_id = auth.uid()
    ))
  );

drop policy if exists "skill_logs_insert_own" on public.skill_logs;
create policy "skill_logs_insert_own" on public.skill_logs
  for insert with check (
    auth.uid() = user_id
    and (skill_id is null or exists (
      select 1 from public.skills s where s.id = skill_id and s.user_id = auth.uid()
    ))
  );

drop policy if exists "skill_logs_update_own" on public.skill_logs;
create policy "skill_logs_update_own" on public.skill_logs
  for update using (
    auth.uid() = user_id
    and (skill_id is null or exists (
      select 1 from public.skills s where s.id = skill_id and s.user_id = auth.uid()
    ))
  ) with check (
    auth.uid() = user_id
    and (skill_id is null or exists (
      select 1 from public.skills s where s.id = skill_id and s.user_id = auth.uid()
    ))
  );

drop policy if exists "skill_logs_delete_own" on public.skill_logs;
create policy "skill_logs_delete_own" on public.skill_logs
  for delete using (
    auth.uid() = user_id
    and (skill_id is null or exists (
      select 1 from public.skills s where s.id = skill_id and s.user_id = auth.uid()
    ))
  );

-- ---------------------------------------------------------------------------
-- column-level guard: a client can never reassign a row to another user
-- ---------------------------------------------------------------------------
create or replace function public.enforce_owner_immutable()
returns trigger
language plpgsql
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'user_id cannot be changed';
  end if;
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'subjects', 'assessments', 'study_sessions', 'tasks', 'activities',
    'goals', 'goal_milestones', 'notebooks', 'notebook_files', 'library_items',
    'skills', 'skill_logs', 'portfolio_projects', 'certificates',
    'notifications', 'user_preferences', 'exam_revision_items', 'practice_results'
  ]
  loop
    execute format('drop trigger if exists %1$s_owner_immutable on public.%1$s', table_name);
    execute format(
      'create trigger %1$s_owner_immutable before update on public.%1$s for each row execute function public.enforce_owner_immutable()',
      table_name
    );
  end loop;
end;
$$;
