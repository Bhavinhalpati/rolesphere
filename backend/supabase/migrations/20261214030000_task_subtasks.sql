-- Subtasks / Checklists for RoleSphere tasks with RBAC-scoped RLS policies.

create table if not exists public.task_subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  is_completed boolean not null default false,
  position integer not null default 0 check (position >= 0),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists task_subtasks_task_pos_idx
  on public.task_subtasks (task_id, position, created_at);

create or replace function public.touch_task_subtask_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists task_subtasks_touch_updated_at on public.task_subtasks;
create trigger task_subtasks_touch_updated_at
  before update on public.task_subtasks
  for each row execute function public.touch_task_subtask_updated_at();

alter table public.task_subtasks enable row level security;

revoke all on public.task_subtasks from public, anon;
grant select, insert, update, delete on public.task_subtasks to authenticated;

create policy "task_subtasks_select_accessible"
  on public.task_subtasks
  for select
  to authenticated
  using (public.can_access_task(task_id));

create policy "task_subtasks_insert_authorized"
  on public.task_subtasks
  for insert
  to authenticated
  with check (
    (created_by is null or created_by = (select auth.uid()))
    and (
      public.is_admin()
      or (
        public.can_access_task(task_id)
        and (
          public.has_permission('tasks.manage')
          or public.has_permission('tasks.update_status')
        )
      )
    )
  );

create policy "task_subtasks_update_authorized"
  on public.task_subtasks
  for update
  to authenticated
  using (
    public.is_admin()
    or (
      public.can_access_task(task_id)
      and (
        public.has_permission('tasks.manage')
        or public.has_permission('tasks.update_status')
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.can_access_task(task_id)
      and (
        public.has_permission('tasks.manage')
        or public.has_permission('tasks.update_status')
      )
    )
  );

create policy "task_subtasks_delete_authorized"
  on public.task_subtasks
  for delete
  to authenticated
  using (
    public.is_admin()
    or (
      public.can_access_task(task_id)
      and (
        public.has_permission('tasks.manage')
        or created_by = (select auth.uid())
      )
    )
  );
