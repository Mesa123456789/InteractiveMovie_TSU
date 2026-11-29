begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  gender text,
  age integer,
  china_experience text,
  onboarding_completed boolean not null default false
);

alter table public.profiles
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();
alter table public.profiles enable row level security;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'player_age_range') then
    alter table public.profiles add constraint player_age_range
      check (age is null or (age between 1 and 120 and age = trunc(age)));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'player_completed_profile') then
    alter table public.profiles add constraint player_completed_profile check (onboarding_completed is not true or (
      display_name is not null and char_length(btrim(display_name)) between 1 and 80
      and gender is not null and gender in ('female', 'male', 'other', 'undisclosed')
      and age is not null
      and china_experience is not null and china_experience in ('never', 'once', 'multiple', 'long_term', 'current')
    ));
  end if;

  -- Older deployments may already have these named policies from profile-guardrails.sql.
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'player_profile_owner_boundary') then
    create policy player_profile_owner_boundary on public.profiles as restrictive for all to public
      using (id = (select auth.uid())) with check (id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'player_profile_read') then
    create policy player_profile_read on public.profiles for select to authenticated using (id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'player_profile_insert') then
    create policy player_profile_insert on public.profiles for insert to authenticated with check (id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'player_profile_update') then
    create policy player_profile_update on public.profiles for update to authenticated
      using (id = (select auth.uid())) with check (id = (select auth.uid()));
  end if;
end $$;

grant select, insert, update on public.profiles to authenticated;

create function public.set_player_profile_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger set_player_profile_updated_at before update on public.profiles
  for each row execute function public.set_player_profile_updated_at();

commit;
