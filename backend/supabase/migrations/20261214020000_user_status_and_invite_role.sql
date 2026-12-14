-- Add account suspension/deactivation status to profiles and enforce active-account checks across RBAC & RLS.

alter table public.profiles
  add column if not exists status text not null default 'active'
  check (status in ('active', 'suspended'));

create index if not exists profiles_status_idx on public.profiles (status);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
      and p.status = 'active'
  );
$$;

create or replace function public.role_has_permission(target_user uuid, permission_key text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((
    select public.role_has_permission_for(p.role, p.custom_role_id, permission_key)
    from public.profiles p
    where p.id = target_user
      and p.status = 'active'
  ), false);
$$;

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null then
    if new.id is distinct from old.id
      or new.email is distinct from old.email
      or new.created_at is distinct from old.created_at then
      raise exception 'Profile identity and email fields cannot be changed directly.' using errcode = '42501';
    end if;
    if (new.role is distinct from old.role or new.custom_role_id is distinct from old.custom_role_id)
      and not public.is_admin() then
      raise exception 'Only an administrator can change a user role.' using errcode = '42501';
    end if;
    if new.status is distinct from old.status and not public.is_admin() then
      raise exception 'Only an administrator can suspend or reactivate an account.' using errcode = '42501';
    end if;
    if auth.uid() = old.id and new.status = 'suspended' then
      raise exception 'You cannot suspend your own administrator account.' using errcode = '23514';
    end if;
  end if;

  if new.custom_role_id is not null and new.role <> 'developer' then
    raise exception 'Custom roles can only replace the default developer role.' using errcode = '23514';
  end if;

  if auth.uid() is not null
    and old.role = 'admin'
    and (new.role <> 'admin' or new.status = 'suspended')
    and not exists (
      select 1 from public.profiles
      where role = 'admin' and status = 'active' and id <> old.id
    ) then
    raise exception 'The last active administrator cannot be demoted or suspended.' using errcode = '23514';
  end if;

  if (new.role is distinct from old.role or new.custom_role_id is distinct from old.custom_role_id) then
    if exists (select 1 from public.projects where manager_id = old.id)
      and not public.role_has_permission_for(new.role, new.custom_role_id, 'tasks.manage') then
      raise exception 'Reassign this user''s managed projects before removing task-management access.' using errcode = '23514';
    end if;
    if exists (select 1 from public.tasks where assigned_to = old.id)
      and not public.role_has_permission_for(new.role, new.custom_role_id, 'tasks.update_status') then
      raise exception 'Reassign this user''s tasks before removing task-update access.' using errcode = '23514';
    end if;
    update public.tasks set claimed_by = null where claimed_by = old.id;
  end if;

  return new;
end;
$$;

drop policy if exists "profiles_update_self_or_admin" on public.profiles;
create policy "profiles_update_self_or_admin" on public.profiles
  for update to authenticated
  using ((id = (select auth.uid()) and status = 'active') or public.is_admin())
  with check ((id = (select auth.uid()) and status = 'active') or public.is_admin());
