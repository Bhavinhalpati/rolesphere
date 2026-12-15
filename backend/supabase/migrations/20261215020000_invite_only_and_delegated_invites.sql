-- Support delegated user invitations (`profiles.can_invite` + `'users.invite'` permission)
-- and lock down profile privilege escalation triggers.

alter table public.profiles
  add column if not exists can_invite boolean not null default false;

create index if not exists profiles_can_invite_idx
  on public.profiles (can_invite)
  where can_invite = true;

alter table public.custom_roles
  drop constraint if exists custom_roles_permissions_check;

alter table public.custom_roles
  add constraint custom_roles_permissions_check check (
    permissions <@ array[
      'projects.view',
      'team.view',
      'tasks.view',
      'tasks.create',
      'tasks.manage',
      'tasks.delete',
      'tasks.assign',
      'tasks.claim',
      'tasks.update_status',
      'comments.create',
      'comments.delete',
      'attachments.upload',
      'attachments.delete',
      'users.invite'
    ]::text[]
  );

alter table public.built_in_role_permissions
  drop constraint if exists built_in_role_permissions_allowed_check;

alter table public.built_in_role_permissions
  add constraint built_in_role_permissions_allowed_check check (
    permissions <@ array[
      'projects.view',
      'team.view',
      'tasks.view',
      'tasks.create',
      'tasks.manage',
      'tasks.delete',
      'tasks.assign',
      'tasks.claim',
      'tasks.update_status',
      'comments.create',
      'comments.delete',
      'attachments.upload',
      'attachments.delete',
      'users.invite'
    ]::text[]
  );

create or replace function public.can_invite_users()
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
      and p.status = 'active'
      and (
        p.role = 'admin'
        or p.can_invite = true
        or public.role_has_permission_for(p.role, p.custom_role_id, 'users.invite')
      )
  );
$$;

revoke all on function public.can_invite_users() from public;
grant execute on function public.can_invite_users() to authenticated;

create or replace function public.can_view_profile(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select target_user = (select auth.uid())
    or public.is_admin()
    or public.can_invite_users()
    or (
      public.has_permission('team.view')
      and exists (
        select 1
        from public.project_members target_member
        join public.projects p on p.id = target_member.project_id
        where target_member.user_id = target_user
          and (
            p.manager_id = (select auth.uid())
            or exists (
              select 1
              from public.project_members viewer_member
              where viewer_member.project_id = p.id
                and viewer_member.user_id = (select auth.uid())
            )
          )
      )
    );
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
    if new.can_invite is distinct from old.can_invite and not public.is_admin() then
      raise exception 'Only an administrator can delegate or revoke member invite access.' using errcode = '42501';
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

grant select on table public.built_in_role_permissions to service_role;
