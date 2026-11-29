-- Apply after the database integration task has created and verified public.profiles.
-- Contract: id uuid primary key referencing auth.users(id); see docs/authentication.md.
begin;

alter table public.profiles enable row level security;
alter table public.profiles add constraint player_age_range
  check (age is null or (age between 1 and 120 and age = trunc(age)));
alter table public.profiles add constraint player_completed_profile
  check (onboarding_completed is not true or (
    display_name is not null and char_length(btrim(display_name)) between 1 and 80
    and gender is not null and gender in ('female', 'male', 'other', 'undisclosed')
    and age is not null
    and china_experience is not null and china_experience in ('never', 'once', 'multiple', 'long_term', 'current')
  ));

-- A restrictive policy preserves the ownership boundary even with other permissive policies.
create policy player_profile_owner_boundary on public.profiles as restrictive for all to public
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

grant select, insert, update on public.profiles to authenticated;
create policy player_profile_read on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy player_profile_insert on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy player_profile_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

commit;
