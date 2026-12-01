-- StudentOS — self-service account deletion
-- A browser client cannot delete its own auth user, so this definer function
-- removes the calling user only. Cascades clean up every owned row and the
-- storage policies allow the client to remove its own objects beforehand.

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  delete from auth.users where id = caller;
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;
