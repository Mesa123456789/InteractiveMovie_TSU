-- Separate instrument from the existing research forms. No free text wishes.
create table public.final_flow_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'
    and octet_length(snapshot::text) <= 24576
    and snapshot ? 'revision' and snapshot->'revision' = to_jsonb(revision)),
  updated_at timestamptz not null default now()
);
alter table public.final_flow_progress enable row level security;
revoke all on public.final_flow_progress from public, anon, authenticated;
grant select on public.final_flow_progress to authenticated;
create policy read_own_trip on public.final_flow_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create function public.save_final_flow(p_snapshot jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists
    (select 1 from public.profiles where id = auth.uid() and onboarding_completed)
    then raise insufficient_privilege; end if;
  insert into public.final_flow_progress as trip (user_id, revision, snapshot)
    values (auth.uid(), (p_snapshot->>'revision')::integer, p_snapshot)
  on conflict (user_id) do update set revision = excluded.revision,
    snapshot = excluded.snapshot, updated_at = now()
    where trip.revision < excluded.revision;
  return found;
end;
$$;
revoke all on function public.save_final_flow(jsonb) from public, anon;
grant execute on function public.save_final_flow(jsonb) to authenticated;
