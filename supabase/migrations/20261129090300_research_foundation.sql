begin;

alter table public.profiles add column avatar_id text, add column profile_version smallint not null default 1;
alter table public.profiles drop constraint if exists player_completed_profile;
alter table public.profiles add constraint player_completed_profile check (
  profile_version in (1,2) and (avatar_id is null or avatar_id in ('gold','jade','ivory')) and
  (onboarding_completed is not true or (display_name is not null and char_length(btrim(display_name)) between 1 and 80
    and ((profile_version = 1 and gender is not null and gender in ('female','male','other','undisclosed') and age is not null
      and china_experience is not null and china_experience in ('never','once','multiple','long_term','current'))
      or (profile_version = 2 and avatar_id is not null))))) not valid;
alter table public.profiles validate constraint player_completed_profile;

create schema research_private;
revoke all on schema research_private from public, anon, authenticated;

create table research_private.instruments (
  version text primary key,
  content_version text not null,
  enrollment_open boolean not null default false,
  auth_approved_at timestamptz,
  consent_approved_at timestamptz,
  minor_policy_approved_at timestamptz,
  instrument_approved_at timestamptz,
  minor_policy text check (minor_policy in ('adults_only','guardian_required')),
  consent_version text,
  consent_text text,
  check (not enrollment_open or (auth_approved_at is not null and consent_approved_at is not null
    and minor_policy_approved_at is not null and minor_policy is not null and instrument_approved_at is not null
    and nullif(btrim(consent_version),'') is not null and nullif(btrim(consent_text),'') is not null))
);
create unique index one_open_research_instrument on research_private.instruments ((1)) where enrollment_open;

create table research_private.participants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete restrict,
  instrument_version text not null references research_private.instruments(version),
  content_version text not null,
  form_order text not null check (form_order in ('AB','BA')),
  status text not null default 'active' check (status in ('active','completed','withdrawn')),
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
create index participant_allocation on research_private.participants(instrument_version,form_order);

create table research_private.guardian_approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  instrument_version text not null references research_private.instruments(version),
  consent_version text not null,
  approved_at timestamptz not null,
  revoked_at timestamptz,
  evidence_reference text not null,
  unique (user_id,instrument_version,consent_version)
);

create table research_private.consent_decisions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  instrument_version text not null references research_private.instruments(version),
  consent_version text not null,
  decision text not null check (decision in ('accepted','declined','withdrawn')),
  decided_at timestamptz not null default clock_timestamp(),
  guardian_approval_id uuid references research_private.guardian_approvals(id)
);
create index latest_consent_decision on research_private.consent_decisions(user_id,instrument_version,id desc);

create table research_private.demographics (
  participant_id uuid primary key references research_private.participants(id),
  gender text check (gender in ('female','male','other','undisclosed')),
  age_group text not null check (age_group in ('under_15','15_17','18_22','23_30','31_plus')),
  china_visits text not null check (china_visits in ('0','1','2_3','4_plus')),
  chinese_study text not null check (chinese_study in ('none','under_1','1_3','over_3')),
  recorded_at timestamptz not null default now()
);

create table research_private.items (
  instrument_version text not null references research_private.instruments(version),
  form text not null check (form in ('A','B')),
  item_id text not null check (item_id ~ '^(K[1-4]|[CP][1-3]|A[1-4])$'),
  prompt text not null,
  options jsonb not null default '{}' check (jsonb_typeof(options) = 'object'),
  answer_key text,
  explanation text,
  primary key (instrument_version,form,item_id),
  check ((item_id like 'A%' and answer_key is null and options = '{}')
    or (item_id not like 'A%' and answer_key is not null and options ? answer_key))
);

create table research_private.assessments (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references research_private.participants(id),
  kind text not null check (kind in ('pre','post','review')),
  form text not null check (form in ('A','B')),
  client_attempt_id uuid not null,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  status text generated always as (case when submitted_at is null then 'in_progress' else 'submitted' end) stored,
  unique (participant_id,kind,client_attempt_id),
  unique (id,participant_id,form)
);
create unique index one_original_assessment on research_private.assessments(participant_id,kind) where kind in ('pre','post');

create table research_private.gameplay_events (
  participant_id uuid not null references research_private.participants(id),
  session_id uuid not null references public.play_sessions(id),
  event_id uuid not null,
  phase text not null check (phase in ('pack','journey','guide','review')),
  kind text not null check (kind in ('branch','food_selection','hint','card_open','card_close','audio_replay','incorrect_pair',
    'retry','distractor','badge','activity_complete','play','pause','seek','skip','replay','watched_span','wish','travel_expectation','visit')),
  target_id text not null check (target_id ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$'),
  event_data jsonb not null default '{}' check (jsonb_typeof(event_data) = 'object' and octet_length(event_data::text) <= 4096),
  occurred_at timestamptz not null default now(),
  primary key (participant_id,event_id)
);
create index gameplay_events_research_report on research_private.gameplay_events(participant_id,kind,target_id);
create index gameplay_events_session on research_private.gameplay_events(session_id);

create table public.gameplay_resume (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  phase text not null default 'journey' check (phase in ('pack','journey','guide','review')),
  episode_id text,
  scene_id text,
  shot_id text,
  interaction_id text,
  playback_position_seconds numeric check (playback_position_seconds between 0 and 86400),
  completed_activities text[] not null default '{}' check (cardinality(completed_activities) <= 256),
  badges text[] not null default '{}' check (cardinality(badges) <= 256),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object' and octet_length(snapshot::text) <= 24576),
  updated_at timestamptz not null
);
alter table public.gameplay_resume enable row level security;
revoke all on public.gameplay_resume from public, anon, authenticated;
grant select, insert, update on public.gameplay_resume to authenticated;
create policy own_gameplay_resume on public.gameplay_resume for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.player_responses alter column session_id drop not null,
  add column research_participant_id uuid references research_private.participants(id),
  add column phase text check (phase in ('pack','journey','guide','review')),
  add column assessment_id uuid,
  add column assessment_item_id text check (assessment_item_id ~ '^(K[1-4]|[CP][1-3]|A[1-4])$'),
  add column assessment_form text check (assessment_form in ('A','B')),
  add column answer_state text check (answer_state in ('answered','unknown','skipped')),
  add column item_score smallint check (item_score in (0,1)),
  add constraint research_response_assessment_fk foreign key (assessment_id,research_participant_id,assessment_form)
    references research_private.assessments(id,participant_id,form),
  add constraint research_response_shape check (
    (research_participant_id is null and session_id is not null and phase is null and assessment_id is null
      and assessment_item_id is null and assessment_form is null and answer_state is null and item_score is null) or
    (research_participant_id is not null and session_id is not null and phase = 'journey' and assessment_id is null
      and assessment_item_id is null and assessment_form is null and answer_state is null and item_score is null) or
    (research_participant_id is not null and phase is not null and phase in ('pack','guide','review') and assessment_id is not null
      and assessment_item_id is not null and assessment_form is not null and answer_state is not null and
      ((assessment_item_id like 'A%' or answer_state = 'skipped') and item_score is null
        or assessment_item_id not like 'A%' and answer_state = 'answered' and item_score is not null
        or assessment_item_id not like 'A%' and answer_state = 'unknown' and item_score is not null and item_score = 0))
  ) not valid;
alter table public.player_responses validate constraint research_response_shape;
create unique index assessment_event_retry on public.player_responses(assessment_id,client_event_id) where assessment_id is not null;
create unique index assessment_first_answer on public.player_responses(assessment_id,assessment_item_id)
  where assessment_id is not null and answer_state in ('answered','unknown');
create unique index assessment_first_skip on public.player_responses(assessment_id,assessment_item_id)
  where assessment_id is not null and answer_state = 'skipped';
create index research_response_reporting on public.player_responses(research_participant_id,phase,interaction_id)
  where research_participant_id is not null;

create policy exclude_research_rows_from_player_reads on public.player_responses as restrictive for select to public
  using (research_participant_id is null);
-- The invoker-based legacy movie RPC still records sessions and episode completions. It cannot write research answers.
create policy deny_direct_response_insert on public.player_responses as restrictive for insert to public with check (false);

do $$
declare n text;
begin
  foreach n in array array['instruments','participants','guardian_approvals','consent_decisions','demographics','items','assessments','gameplay_events'] loop
    execute format('alter table research_private.%I enable row level security',n);
    execute format('revoke all on research_private.%I from public, anon, authenticated',n);
  end loop;
end $$;

-- Stateless conversion of unambiguous historical answers. Never backfill research consent or enrollment.
create function research_private.legacy_demographics(p_age integer,p_experience text) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('age_group',case when p_age between 1 and 14 then 'under_15' when p_age between 15 and 17 then '15_17'
    when p_age between 18 and 22 then '18_22' when p_age between 23 and 30 then '23_30' when p_age between 31 and 120 then '31_plus' end,
    'china_visits',case p_experience when 'never' then '0' when 'once' then '1' end)
$$;

create function research_private.eligible(p_user uuid) returns uuid
language sql stable set search_path = '' as $$
  select p.id from research_private.participants p join research_private.instruments i on i.version=p.instrument_version
  join research_private.demographics d on d.participant_id=p.id
  join lateral (select c.* from research_private.consent_decisions c where c.user_id=p.user_id and c.instrument_version=i.version order by c.id desc limit 1) c on true
  left join research_private.guardian_approvals g on g.id=c.guardian_approval_id
  where p.user_id=p_user and p.status in ('active','completed') and i.enrollment_open
    and c.decision='accepted' and c.consent_version=i.consent_version
    and (d.age_group not in ('under_15','15_17') or (i.minor_policy='guardian_required' and g.user_id=p.user_id
      and g.instrument_version=i.version and g.consent_version=i.consent_version and g.approved_at<=now() and g.revoked_at is null))
$$;

commit;
