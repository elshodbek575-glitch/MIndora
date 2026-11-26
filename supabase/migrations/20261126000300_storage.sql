-- StudentOS — private storage buckets
-- Object paths are always `{auth.uid()}/{...}`. Policies compare the first path
-- segment with the signed-in user so one learner can never read another's files.
-- Notebooks and certificates are private (signed URLs only). Avatars and
-- portfolio images are public-readable but writable only by their owner.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152,
    array['image/png', 'image/jpeg', 'image/webp']),
  ('portfolio', 'portfolio', true, 5242880,
    array['image/png', 'image/jpeg', 'image/webp']),
  ('notebooks', 'notebooks', false, 26214400,
    array['application/pdf', 'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'text/plain', 'text/markdown']),
  ('certificates', 'certificates', false, 10485760,
    array['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Drop previous versions so the migration is idempotent.
drop policy if exists "studentos_storage_read_own" on storage.objects;
drop policy if exists "studentos_storage_insert_own" on storage.objects;
drop policy if exists "studentos_storage_update_own" on storage.objects;
drop policy if exists "studentos_storage_delete_own" on storage.objects;
drop policy if exists "studentos_public_asset_read" on storage.objects;

-- Owners read their own objects in every bucket.
create policy "studentos_storage_read_own" on storage.objects
  for select using (
    bucket_id in ('avatars', 'portfolio', 'notebooks', 'certificates')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Public assets (avatars, portfolio) can be read by anyone, which is required
-- for signed-out portfolio previews.
create policy "studentos_public_asset_read" on storage.objects
  for select using (bucket_id in ('avatars', 'portfolio'));

create policy "studentos_storage_insert_own" on storage.objects
  for insert with check (
    bucket_id in ('avatars', 'portfolio', 'notebooks', 'certificates')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "studentos_storage_update_own" on storage.objects
  for update using (
    bucket_id in ('avatars', 'portfolio', 'notebooks', 'certificates')
    and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id in ('avatars', 'portfolio', 'notebooks', 'certificates')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "studentos_storage_delete_own" on storage.objects
  for delete using (
    bucket_id in ('avatars', 'portfolio', 'notebooks', 'certificates')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
