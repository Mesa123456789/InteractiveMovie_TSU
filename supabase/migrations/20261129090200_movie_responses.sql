begin;

create table public.play_sessions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  content_version text not null check (content_version ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$'),
  mode text not null check (mode in ('main', 'episode_replay', 'checkpoint_replay')),
  entry_id text not null check (entry_id ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$'),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'abandoned')),
  started_at timestamptz not null,
  completed_at timestamptz,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (id, content_version),
  check ((status = 'completed') = (completed_at is not null)),
  check (completed_at is null or completed_at >= started_at)
);

create table public.player_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  content_version text not null,
  interaction_id text not null check (interaction_id ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$'),
  episode_id text not null check (episode_id ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$'),
  scene_id text check (scene_id ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$'),
  shot_id text check (shot_id ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$'),
  interaction_type text not null check (interaction_type ~ '^[a-z][a-z0-9_]{0,63}$'),
  response_schema_version smallint not null check (response_schema_version > 0),
  selected_option_id text check (selected_option_id ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$'),
  response_data jsonb not null check (jsonb_typeof(response_data) = 'object' and octet_length(response_data::text) <= 12288),
  result_data jsonb check (jsonb_typeof(result_data) = 'object' and octet_length(result_data::text) <= 12288),
  is_correct boolean,
  attempt_number integer not null check (attempt_number > 0),
  response_time_ms integer check (response_time_ms >= 0),
  playback_position_seconds numeric(12, 3) check (playback_position_seconds >= 0 and playback_position_seconds <> 'NaN'::numeric),
  client_event_id uuid not null,
  answered_at timestamptz not null,
  created_at timestamptz not null default now(),
  foreign key (session_id, content_version) references public.play_sessions(id, content_version) on delete cascade,
  unique (session_id, client_event_id),
  unique (session_id, interaction_id, attempt_number)
);

create table public.episode_progress (
  session_id uuid not null references public.play_sessions(id) on delete cascade,
  episode_id text not null check (episode_id ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$'),
  completed_at timestamptz not null,
  primary key (session_id, episode_id)
);

create index play_sessions_owner_activity on public.play_sessions(user_id, last_activity_at desc);
create index play_sessions_content_status on public.play_sessions(content_version, mode, status);
create index player_responses_interaction on public.player_responses(content_version, interaction_id, response_schema_version, selected_option_id);
create index player_responses_session_history on public.player_responses(session_id, answered_at, id);
create index episode_progress_reporting on public.episode_progress(episode_id, session_id);

alter table public.play_sessions enable row level security;
alter table public.player_responses enable row level security;
alter table public.episode_progress enable row level security;

revoke all on public.play_sessions, public.player_responses, public.episode_progress from public, anon, authenticated;
grant select on public.play_sessions, public.player_responses, public.episode_progress to authenticated;
grant insert (id, content_version, mode, entry_id, started_at) on public.play_sessions to authenticated;
grant update (status, completed_at, last_activity_at) on public.play_sessions to authenticated;
grant insert (session_id, content_version, interaction_id, episode_id, scene_id, shot_id, interaction_type,
  response_schema_version, selected_option_id, response_data, result_data, is_correct, attempt_number,
  response_time_ms, playback_position_seconds, client_event_id, answered_at) on public.player_responses to authenticated;
grant insert (session_id, episode_id, completed_at) on public.episode_progress to authenticated;

create policy play_session_read on public.play_sessions for select to authenticated using (user_id = (select auth.uid()));
create policy play_session_create on public.play_sessions for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.profiles where id = (select auth.uid()) and onboarding_completed));
create policy play_session_update on public.play_sessions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy response_read on public.player_responses for select to authenticated using (
  exists (select 1 from public.play_sessions s where s.id = session_id and s.user_id = (select auth.uid())));
create policy response_append on public.player_responses for insert to authenticated with check (
  exists (select 1 from public.play_sessions s where s.id = session_id and s.user_id = (select auth.uid())));
create policy episode_read on public.episode_progress for select to authenticated using (
  exists (select 1 from public.play_sessions s where s.id = session_id and s.user_id = (select auth.uid())));
create policy episode_append on public.episode_progress for insert to authenticated with check (
  exists (select 1 from public.play_sessions s where s.id = session_id and s.user_id = (select auth.uid())));

create function public.record_movie_event(p_event jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  run jsonb := p_event->'session';
  run_id uuid := (run->>'id')::uuid;
  recorded public.play_sessions%rowtype;
  event_id uuid := (p_event->>'client_event_id')::uuid;
  event_kind text := p_event->>'kind';
  interaction text := p_event->>'interaction_id';
  happened timestamptz := (p_event->>'occurred_at')::timestamptz;
  player uuid := auth.uid();
begin
  if player is null then raise insufficient_privilege; end if;
  if event_kind is null or event_kind not in ('start', 'response', 'progress', 'complete') or happened is null then
    raise sqlstate '22023' using message = 'Invalid movie event';
  end if;

  insert into public.play_sessions (id, content_version, mode, entry_id, started_at)
    values (run_id, run->>'content_version', run->>'mode', run->>'entry_id', (run->>'started_at')::timestamptz)
    on conflict (id) do nothing;

  select * into recorded from public.play_sessions where id = run_id and user_id = player for update;
  if not found then raise insufficient_privilege; end if;
  if recorded.content_version is distinct from run->>'content_version' or recorded.mode is distinct from run->>'mode'
    or recorded.entry_id is distinct from run->>'entry_id' or recorded.started_at is distinct from (run->>'started_at')::timestamptz
    or happened < recorded.started_at then
    raise sqlstate '22023' using message = 'Movie session metadata changed';
  end if;

  if event_kind = 'response' then
    if exists (select 1 from public.player_responses where session_id = run_id and client_event_id = event_id) then return; end if;
    insert into public.player_responses (session_id, content_version, interaction_id, episode_id, scene_id, shot_id,
      interaction_type, response_schema_version, selected_option_id, response_data, result_data, is_correct,
      attempt_number, client_event_id, answered_at)
    values (run_id, recorded.content_version, interaction, p_event->>'episode_id', p_event->>'scene_id', p_event->>'shot_id',
      p_event->>'interaction_type', (p_event->>'response_schema_version')::smallint, p_event->>'selected_option_id',
      p_event->'response_data', p_event->'result_data', (p_event->>'is_correct')::boolean,
      (select coalesce(max(attempt_number), 0) + 1 from public.player_responses where session_id = run_id and interaction_id = interaction),
      event_id, happened);
  end if;

  if event_kind in ('progress', 'complete') and p_event ? 'episode_ids' then
    insert into public.episode_progress (session_id, episode_id, completed_at)
      select run_id, episode, happened from jsonb_array_elements_text(p_event->'episode_ids') as episode
      on conflict (session_id, episode_id) do nothing;
  end if;

  if event_kind = 'complete' then
    update public.play_sessions set status = 'completed', completed_at = coalesce(completed_at, happened), last_activity_at = now() where id = run_id;
  else
    update public.play_sessions set last_activity_at = now() where id = run_id;
  end if;
end $$;

revoke all on function public.record_movie_event(jsonb) from public, anon, authenticated;
grant execute on function public.record_movie_event(jsonb) to authenticated;

commit;
