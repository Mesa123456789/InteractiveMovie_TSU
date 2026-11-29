-- For authorized project operators only. These examples create no public views.

select count(*) as registered_accounts from auth.users;

select gender, china_experience, count(*) as players, round(avg(age), 1) as average_age
from public.profiles where onboarding_completed group by gender, china_experience;

select content_version, mode, status, count(*) as sessions
from public.play_sessions group by content_version, mode, status;

with choices as (
  select r.* from public.player_responses r join public.play_sessions s on s.id = r.session_id
  where s.mode = 'main' and r.interaction_id in ('c1', 'c2', 'c3')
)
select content_version, interaction_id, selected_option_id, count(*) as selections,
  round(100.0 * count(*) / sum(count(*)) over (partition by content_version, interaction_id), 1) as selection_pct
from choices group by content_version, interaction_id, selected_option_id;

select s.content_version, r.interaction_id, s.mode,
  count(*) filter (where r.is_correct) as correct_attempts,
  count(*) filter (where not r.is_correct) as incorrect_attempts,
  round(100.0 * avg(r.is_correct::int), 1) as correctness_pct,
  round(avg(r.response_time_ms), 1) as measured_mean_ms,
  count(r.response_time_ms) as measured_attempts
from public.player_responses r join public.play_sessions s on s.id = r.session_id
group by s.content_version, r.interaction_id, s.mode;

with started as (
  select content_version, count(*) as runs from public.play_sessions where mode = 'main' group by content_version
)
select s.content_version, p.episode_id, count(*) as completed_runs, started.runs,
  round(100.0 * count(*) / started.runs, 1) as completion_pct
from public.episode_progress p join public.play_sessions s on s.id = p.session_id and s.mode = 'main'
join started on started.content_version = s.content_version
group by s.content_version, p.episode_id, started.runs;

with paths as (
  select s.content_version,
    array_agg(r.interaction_id || ':' || (r.result_data->>'next_scene_id') order by r.answered_at, r.attempt_number) as path
  from public.play_sessions s join public.player_responses r on r.session_id = s.id
  where s.mode = 'main' and s.status = 'completed' and r.result_data ? 'next_scene_id'
  group by s.id, s.content_version
)
select content_version, path, count(*) as runs from paths group by content_version, path;

select s.content_version, case when p.china_experience = 'never' then 'never visited' else 'visited or lived' end as china_group,
  r.interaction_id, s.mode, count(*) as submissions, count(*) filter (where r.attempt_number > 1) as later_submissions,
  round(100.0 * avg(r.is_correct::int), 1) as correctness_pct
from public.player_responses r join public.play_sessions s on s.id = r.session_id
join public.profiles p on p.id = s.user_id and p.onboarding_completed
group by s.content_version, china_group, r.interaction_id, s.mode;

-- Breakfast review trials and the final branch commitment are distinct submissions.
select s.content_version, r.response_data->>'submission' as submission,
  r.result_data->>'breakfast' as meal_result, count(*) as submissions
from public.player_responses r join public.play_sessions s on s.id = r.session_id
where r.interaction_id = 'g1' group by s.content_version, submission, meal_result;
