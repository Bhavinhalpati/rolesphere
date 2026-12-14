-- Persistent immutable PostgreSQL audit log for RBAC role/permission changes
-- and AI Guardrail enforcement events.

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null default auth.uid(),
  category text not null check (category in ('role_change', 'guardrail_block')),
  actor_name text not null check (char_length(trim(actor_name)) between 1 and 120),
  actor_role text not null check (char_length(trim(actor_role)) between 1 and 80),
  message text not null check (char_length(trim(message)) between 1 and 1000),
  status text not null check (status in ('Blocked', 'Verified')),
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_at_idx
  on public.audit_logs (created_at desc);

create index if not exists audit_logs_category_created_at_idx
  on public.audit_logs (category, created_at desc);

alter table public.audit_logs enable row level security;

-- Append-only ledger: authenticated users may insert and read (scoped by RLS), never update/delete.
revoke all on public.audit_logs from public, anon;
grant select, insert on public.audit_logs to authenticated;

create policy "audit_logs_select_admin_or_actor"
  on public.audit_logs
  for select
  to authenticated
  using (
    public.is_admin()
    or actor_id = (select auth.uid())
  );

create policy "audit_logs_insert_scoped"
  on public.audit_logs
  for insert
  to authenticated
  with check (
    (actor_id is null or actor_id = (select auth.uid()))
    and (
      category = 'guardrail_block'
      or public.is_admin()
    )
  );

alter table public.audit_logs replica identity full;

do $$
declare
  publication_has_all_tables boolean;
begin
  select puballtables into publication_has_all_tables
  from pg_publication
  where pubname = 'supabase_realtime';

  if publication_has_all_tables is null then
    execute 'create publication supabase_realtime';
    publication_has_all_tables := false;
  end if;

  if not publication_has_all_tables then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'audit_logs'
    ) then
      execute 'alter publication supabase_realtime add table public.audit_logs';
    end if;
  end if;
end;
$$;
