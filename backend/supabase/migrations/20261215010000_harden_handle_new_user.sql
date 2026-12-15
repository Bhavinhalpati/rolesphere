-- Ensure handle_new_user() handles invited and self-registered accounts safely
-- without throwing duplicate-key errors if a profile row is already present,
-- and guarantee explicit service_role table privileges for Edge Functions.

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.profiles to service_role;
grant select on table public.custom_roles to service_role;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    lower(trim(new.email)),
    'developer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
