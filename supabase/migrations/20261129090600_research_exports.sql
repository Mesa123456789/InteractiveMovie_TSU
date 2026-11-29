begin;

create view research_private.export_population as
select p.id,p.content_version,p.instrument_version,p.form_order,p.status,p.started_at,p.completed_at,
  d.age_group,d.gender,d.china_visits,d.chinese_study
from research_private.participants p
join research_private.demographics d on d.participant_id=p.id
join research_private.instruments i on i.version=p.instrument_version
join lateral (select c.* from research_private.consent_decisions c where c.user_id=p.user_id and c.instrument_version=p.instrument_version order by c.id desc limit 1) c on true
left join research_private.guardian_approvals g on g.id=c.guardian_approval_id
where p.status in ('active','completed') and c.decision='accepted' and c.consent_version=i.consent_version
  and (d.age_group not in ('under_15','15_17') or (i.minor_policy='guardian_required' and g.user_id=p.user_id
    and g.instrument_version=i.version and g.consent_version=i.consent_version and g.approved_at<=now() and g.revoked_at is null));

create view research_private.export_assessment_items as
select a.participant_id,a.kind,a.form,a.status, row_number() over(partition by a.participant_id,a.kind,a.form,i.item_id,r.answer_state order by a.started_at,a.id) as occurrence,
  i.item_id,case when i.item_id like 'K%' then 'food' when i.item_id like 'C%' then 'culture' when i.item_id like 'P%' then 'language' else 'attitude' end as category,
  coalesce(r.answer_state,'unanswered') as answer_state,r.item_score,r.response_data->>'value' as answer_value
from research_private.assessments a join research_private.export_population population on a.participant_id=population.id
join research_private.items i on i.instrument_version=population.instrument_version and i.form=a.form
left join public.player_responses r on r.assessment_id=a.id and r.assessment_item_id=i.item_id;

create view research_private.export_viewing as
with intervals as (
  select e.participant_id,e.session_id,e.target_id,
    sum((e.event_data->>'duration_ms')::bigint) as actual_ms,
    max((e.event_data->>'media_duration_ms')::bigint) as media_ms,
    range_agg(int8range((e.event_data->>'from_ms')::bigint,(e.event_data->>'to_ms')::bigint,'[)')) as coverage
  from research_private.gameplay_events e join research_private.export_population p on p.id=e.participant_id
  where e.kind='watched_span' group by e.participant_id,e.session_id,e.target_id
)
select i.participant_id, dense_rank() over(partition by i.participant_id order by i.session_id) as playthrough_number,
  i.target_id as sequence_id,i.actual_ms,i.media_ms,c.covered_ms,
  round(100.0*c.covered_ms/nullif(i.media_ms,0),2) as watched_percentage
from intervals i cross join lateral (
  select sum(upper(value)-lower(value)) as covered_ms from unnest(i.coverage) as value
) c;

create view research_private.export_learning_events as
select e.participant_id,e.phase,e.kind,e.target_id,e.event_data,
  row_number() over(partition by e.participant_id order by e.occurred_at,e.event_id) as event_number
from research_private.gameplay_events e join research_private.export_population p on p.id=e.participant_id;

create view research_private.export_journey_responses as
select r.research_participant_id as participant_id,r.interaction_id,r.episode_id,r.scene_id,r.interaction_type,r.response_schema_version,
  r.attempt_number,r.selected_option_id,r.response_data,r.result_data,r.is_correct
from public.player_responses r join research_private.export_population p on p.id=r.research_participant_id
where r.phase='journey';

create view research_private.export_participants as
with scores as (
  select a.participant_id,a.kind,a.status,
    sum(r.item_score) filter(where r.assessment_item_id like 'K%') as food,
    sum(r.item_score) filter(where r.assessment_item_id like 'C%') as culture,
    sum(r.item_score) filter(where r.assessment_item_id like 'P%') as language,
    sum(r.item_score) as total,
    coalesce(jsonb_object_agg(r.assessment_item_id,r.response_data->'value') filter(where r.assessment_item_id like 'A%' and r.answer_state='answered'),'{}') as attitudes,
    count(*) filter(where r.answer_state='unknown') as unknown_count
  from research_private.assessments a left join public.player_responses r on r.assessment_id=a.id
  where a.kind in ('pre','post') group by a.participant_id,a.kind,a.status
), activity as (
  select participant_id,count(*) filter(where kind='hint') as hint_count,count(*) filter(where kind='retry') as retry_count,
    count(*) filter(where kind='card_open') as cards_opened,count(*) filter(where kind='audio_replay') as audio_replays,
    array_agg(target_id || ':' || (event_data->>'value_id') order by event_number) filter(where kind='branch') as branching_paths,
    array_agg(event_data->>'value_id' order by event_number) filter(where kind='wish') as wish_categories,
    array_agg(event_data->>'reason_id' order by event_number) filter(where kind='wish' and event_data ? 'reason_id') as wish_reasons,
    array_agg(event_data->>'value_id' order by event_number) filter(where kind='travel_expectation') as travel_expectations
  from research_private.export_learning_events group by participant_id
)
select p.id as participant_id,p.content_version,p.instrument_version,p.form_order,p.status,p.age_group,p.gender,p.china_visits,p.chinese_study,
  coalesce(pre.status,'not_started') as pre_status,coalesce(post.status,'not_started') as post_status,
  case when pre.status='submitted' then pre.food end as pre_food,case when pre.status='submitted' then pre.culture end as pre_culture,
  case when pre.status='submitted' then pre.language end as pre_language,case when pre.status='submitted' then pre.total end as pre_total,
  case when post.status='submitted' then post.food end as post_food,case when post.status='submitted' then post.culture end as post_culture,
  case when post.status='submitted' then post.language end as post_language,case when post.status='submitted' then post.total end as post_total,
  case when pre.status='submitted' and post.status='submitted' then post.total-pre.total end as score_delta,
  case when pre.status='submitted' and post.status='submitted' then (post.total-pre.total)::numeric/nullif(10-pre.total,0) end as normalized_gain,
  pre.attitudes as pre_attitudes,post.attitudes as post_attitudes,pre.unknown_count as pre_unknown,post.unknown_count as post_unknown,
  pre.status is distinct from 'submitted' or post.status is distinct from 'submitted' as incomplete,
  coalesce(activity.hint_count,0) as hint_count,coalesce(activity.retry_count,0) as retry_count,
  coalesce(activity.cards_opened,0) as cards_opened,coalesce(activity.audio_replays,0) as audio_replays,
  activity.branching_paths,activity.wish_categories,activity.wish_reasons,activity.travel_expectations,
  (select sum(v.actual_ms) from research_private.export_viewing v where v.participant_id=p.id) as watched_ms
from research_private.export_population p left join scores pre on pre.participant_id=p.id and pre.kind='pre'
left join scores post on post.participant_id=p.id and post.kind='post' left join activity on activity.participant_id=p.id;

revoke all on research_private.export_population,research_private.export_assessment_items,research_private.export_viewing,
  research_private.export_learning_events,research_private.export_journey_responses,research_private.export_participants from public, anon, authenticated;

commit;
