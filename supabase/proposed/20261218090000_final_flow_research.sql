-- PROPOSED · NOT APPLIED · requires approval (docs/DATABASE_MIGRATION_PLAN.md)
-- Kept outside supabase/migrations so `supabase db push` cannot apply it by accident.
-- Additive only: no table is dropped, no row is deleted or rewritten. Check constraints that list allowed
-- values are widened by dropping and re-adding them (NOT VALID + VALIDATE), which keeps every existing row.
begin;

-- 1. Playthroughs: reuse public.play_sessions for the final flow.
alter table public.play_sessions drop constraint if exists play_sessions_mode_check;
alter table public.play_sessions add constraint play_sessions_mode_check
  check (mode in ('main','episode_replay','checkpoint_replay','final_flow')) not valid;
alter table public.play_sessions validate constraint play_sessions_mode_check;
alter table public.play_sessions
  add column replay_number integer check (replay_number > 0),
  add column exit_screen text check (exit_screen ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$');
create unique index play_sessions_final_replay on public.play_sessions(user_id, replay_number) where mode = 'final_flow';

-- 2. Episode completion as first-class rows (one per playthrough and episode, never duplicated).
create table public.final_flow_milestones (
  session_id uuid not null references public.play_sessions(id) on delete cascade,
  episode_id smallint not null check (episode_id between 1 and 6),
  milestone_screen text not null,
  completed_at timestamptz not null,
  -- 'event' = recorded live. 'snapshot_backfill' = derived from an existing final_flow_progress snapshot;
  -- its completed_at is the snapshot's updated_at (an upper bound), never an invented time.
  source text not null default 'event' check (source in ('event','snapshot_backfill')),
  primary key (session_id, episode_id)
);
alter table public.final_flow_milestones enable row level security;
revoke all on public.final_flow_milestones from public, anon, authenticated;
grant select on public.final_flow_milestones to authenticated;
create policy read_own_milestones on public.final_flow_milestones for select to authenticated using (
  exists (select 1 from public.play_sessions s where s.id = session_id and s.user_id = (select auth.uid())));

-- 3. Sessions (visits) inside a playthrough.
create table research_private.visits (
  id uuid primary key,
  session_id uuid not null references public.play_sessions(id),
  participant_id uuid references research_private.participants(id),
  started_at timestamptz not null,
  ended_at timestamptz,
  last_activity_at timestamptz not null,
  active_ms bigint check (active_ms >= 0),
  entry_screen text not null,
  exit_screen text,
  resumed boolean not null,
  end_reason text check (end_reason in ('pagehide','idle_timeout','completed','navigated_home')),
  check (ended_at is null or ended_at >= started_at)
);
create index visits_session on research_private.visits(session_id, started_at);

-- 4. Structured responses: richer context on the existing table.
alter table public.player_responses
  add column visit_id uuid references research_private.visits(id),
  add column presented_options jsonb check (presented_options is null or jsonb_typeof(presented_options) = 'array'),
  add column hint_used boolean,
  add column shown_at timestamptz;

-- 5. Event stream: versioned, ordered, deduplicated.
alter table research_private.gameplay_events
  add column schema_version smallint not null default 1 check (schema_version > 0),
  add column visit_id uuid references research_private.visits(id),
  add column client_seq integer check (client_seq >= 0),
  add column received_at timestamptz not null default now(),
  add column source text not null default 'player' check (source in ('player','system'));
alter table research_private.gameplay_events drop constraint if exists gameplay_events_kind_check;
alter table research_private.gameplay_events add constraint gameplay_events_kind_check check (kind in (
  -- existing kinds (kept)
  'branch','food_selection','hint','card_open','card_close','audio_replay','incorrect_pair','retry','distractor','badge',
  'activity_complete','play','pause','seek','skip','replay','watched_span','wish','travel_expectation','visit',
  -- final flow kinds
  'screen_enter','screen_exit','choice_select','mission_submit','hint_open','answer_change','ticket_collect',
  'wish_visibility','knowledge_audio','video_start','video_complete','video_resume','seek_forward','seek_backward',
  'subtitle_toggle','sound_toggle','milestone','heartbeat','playthrough_start','playthrough_complete','card_download'
)) not valid;
alter table research_private.gameplay_events validate constraint gameplay_events_kind_check;
create unique index gameplay_events_visit_order on research_private.gameplay_events(visit_id, client_seq) where visit_id is not null;

create table research_private.event_schemas (
  kind text not null,
  schema_version smallint not null,
  allowed_keys text[] not null,
  required_keys text[] not null default '{}',
  description text not null,
  active boolean not null default true,
  primary key (kind, schema_version)
);
alter table research_private.event_schemas enable row level security;
revoke all on research_private.event_schemas from public, anon, authenticated;

-- 6. Developer / QA accounts never reach research exports.
alter table research_private.participants add column is_test boolean not null default false;
create table research_private.test_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  note text,
  added_at timestamptz not null default now()
);
alter table research_private.test_accounts enable row level security;
revoke all on research_private.test_accounts from public, anon, authenticated;

-- 7. Final-flow pre/post items (Q01–Q10) can be registered once the researcher approves the instrument.
alter table research_private.items drop constraint if exists items_item_id_check;
alter table research_private.items add constraint items_item_id_check
  check (item_id ~ '^(K[1-4]|[CP][1-3]|A[1-4]|Q(0[1-9]|10))$') not valid;
alter table research_private.items validate constraint items_item_id_check;

-- 8. Screen → episode lookup used by exports (same mapping as src/features/final/episodes.ts).
create table research_private.final_episode_map (
  content_version text not null,
  episode_id smallint not null check (episode_id between 1 and 6),
  milestone_screen text not null,
  primary key (content_version, episode_id)
);
alter table research_private.final_episode_map enable row level security;
revoke all on research_private.final_episode_map from public, anon, authenticated;

commit;

-- Export views (research_private.export_final_*) and the write RPCs are drafted in
-- docs/DATABASE_MIGRATION_PLAN.md §4 and will be finalised in a second migration after this one is approved.
