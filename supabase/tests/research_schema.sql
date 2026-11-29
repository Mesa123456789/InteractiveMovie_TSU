-- Isolated test fixtures. Run against a disposable database after all migrations.
begin;
insert into auth.users(id) values ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002'),('10000000-0000-4000-8000-000000000003');
insert into public.profiles(id,display_name,avatar_id,profile_version,onboarding_completed)
select id,'Fixture','gold',2,true from auth.users where id in (
  '10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
do $$ begin
  if (public.research_state()->>'available')::boolean then raise exception 'Research unexpectedly enabled'; end if;
  begin perform public.record_research_events(gen_random_uuid(),'[]'); raise exception 'Telemetry accepted while disabled';
  exception when insufficient_privilege then null; end;
  begin perform public.begin_research_assessment('pre',gen_random_uuid()); raise exception 'Assessment accepted while disabled';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

insert into research_private.instruments(version,content_version) values ('test','muay-v2.1');
insert into research_private.items(instrument_version,form,item_id,prompt,options,answer_key,explanation)
select 'test',form,item,'Synthetic test item',case when item like 'A%' then '{}' else '{"opt1":"One","opt2":"Two"}' end::jsonb,
  case when item not like 'A%' then 'opt1' end,'Synthetic feedback'
from unnest(array['A','B']) form cross join unnest(array['K1','K2','K3','K4','C1','C2','C3','P1','P2','P3','A1','A2','A3','A4']) item;
update research_private.instruments set enrollment_open=true,auth_approved_at=now(),consent_approved_at=now(),
  minor_policy_approved_at=now(),instrument_approved_at=now(),minor_policy='guardian_required',consent_version='v1',consent_text='Synthetic only';

set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
do $$
declare outcome jsonb; a uuid; first_id uuid := gen_random_uuid(); item text; run_start timestamptz;
begin
  outcome := public.set_research_consent('accepted','test','v1','{"age_group":"18_22","china_visits":"0","chinese_study":"under_1"}');
  if outcome->>'form_order' is distinct from 'AB' then raise exception 'First assignment expected AB'; end if;
  outcome := public.begin_research_assessment('pre',gen_random_uuid()); a := (outcome->>'id')::uuid;
  if (outcome->'items'->0) ? 'answer_key' then raise exception 'Pre key exposed'; end if;
  if public.begin_research_assessment('pre',gen_random_uuid())->>'id' <> a::text then raise exception 'Resume spawned a different test'; end if;
  begin perform public.submit_research_assessment(a); raise exception 'Incomplete assessment scored';
  exception when sqlstate '22023' then null; end;
  perform public.answer_research_assessment(a,'K1',gen_random_uuid(),'skipped');
  perform public.answer_research_assessment(a,'K1',first_id,'answered','"opt1"');
  perform public.answer_research_assessment(a,'K1',first_id,'answered','"opt1"');
  begin perform public.answer_research_assessment(a,'K1',gen_random_uuid(),'answered','"opt2"'); raise exception 'Original answer was mutable';
  exception when unique_violation then null; end;
  foreach item in array array['K2','K3','K4','C1','C2','C3','P1','P2','P3','A1','A2','A3','A4'] loop
    perform public.answer_research_assessment(a,item,gen_random_uuid(),'answered',case when item like 'A%' then '5'::jsonb else '"opt1"'::jsonb end);
  end loop;
  if (public.submit_research_assessment(a)->'items'->0) ? 'answer_key' then raise exception 'Submitted pre key exposed'; end if;
  begin perform public.begin_research_assessment('post',gen_random_uuid()); raise exception 'Post unlocked before journey';
  exception when insufficient_privilege then null; end;
  run_start := clock_timestamp();
  perform public.record_movie_event(jsonb_build_object('kind','complete','occurred_at',clock_timestamp(),'session',jsonb_build_object(
    'id','10000000-0000-4000-8000-000000000011','content_version','muay-v2.1','mode','main','entry_id','s1','started_at',run_start)));
  perform public.record_research_events('10000000-0000-4000-8000-000000000011','[
   {"id":"10000000-0000-4000-8000-000000000021","kind":"watched_span","target_id":"s1","data":{"from_ms":0,"to_ms":4000,"duration_ms":4000,"media_duration_ms":10000}},
   {"id":"10000000-0000-4000-8000-000000000022","kind":"watched_span","target_id":"s1","data":{"from_ms":2000,"to_ms":6000,"duration_ms":4000,"media_duration_ms":10000}}
  ]');
  perform public.record_research_events('10000000-0000-4000-8000-000000000011','[
   {"id":"10000000-0000-4000-8000-000000000021","kind":"watched_span","target_id":"s1","data":{"from_ms":0,"to_ms":4000,"duration_ms":4000,"media_duration_ms":10000}}
  ]');
  outcome := public.begin_research_assessment('post',gen_random_uuid()); a := (outcome->>'id')::uuid;
  if outcome->>'form'<>'B' or exists(select 1 from jsonb_array_elements(outcome->'items') i where i ? 'answer_key') then raise exception 'Post form or disclosure wrong'; end if;
  foreach item in array array['K1','K2','K3','K4','C1','C2','C3','P1','P2','P3','A1','A2','A3','A4'] loop
    if item='K1' then perform public.answer_research_assessment(a,item,gen_random_uuid(),'unknown');
    else perform public.answer_research_assessment(a,item,gen_random_uuid(),'answered',case when item like 'A%' then '4'::jsonb else '"opt1"'::jsonb end); end if;
  end loop;
  outcome := public.submit_research_assessment(a);
  if not exists(select 1 from jsonb_array_elements(outcome->'items') i where i ? 'answer_key') then raise exception 'No feedback after submission'; end if;
  perform public.begin_research_assessment('review',gen_random_uuid());
  if exists(select 1 from public.player_responses where assessment_id is not null) then raise exception 'Player could read restricted scores'; end if;
  perform public.save_gameplay_resume('{"phase":"journey","snapshot":"test","completed_activities":[],"badges":[]}',now());
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
do $$
declare state jsonb;
begin
  state := public.set_research_consent('accepted','test','v1','{"age_group":"23_30","china_visits":"1","chinese_study":"none"}');
  if state->>'form_order' is distinct from 'BA' then raise exception 'Second assignment expected BA'; end if;
  if exists(select 1 from public.gameplay_resume) then raise exception 'Cross-user cloud progress exposed'; end if;
  begin perform public.record_research_events('10000000-0000-4000-8000-000000000011','[]'); raise exception 'Other player session accepted';
  exception when insufficient_privilege then null; end;
  perform public.set_research_consent('withdrawn','test','v1');
  if (public.research_state()->>'eligible')::boolean then raise exception 'Withdrawn user is eligible'; end if;
  perform public.set_research_consent('accepted','test','v1','{"age_group":"23_30","china_visits":"1","chinese_study":"none"}');
  if public.research_state()->>'participant_id' is distinct from state->>'participant_id' then raise exception 'Participant reassigned'; end if;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
do $$ begin
  perform public.set_research_consent('declined','test','v1');
  if public.research_state()->>'participant_id' is not null then raise exception 'Decline created a participant'; end if;
  begin perform public.set_research_consent('accepted','test','v1','{"age_group":"15_17","china_visits":"0","chinese_study":"none"}');
    raise exception 'Minor enrolled without guardian authorization';
  exception when insufficient_privilege then null; end;
  begin perform count(*) from research_private.export_participants; raise exception 'Ordinary player accessed research exports';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
set local role service_role;
do $$
declare payload jsonb := '{"kind":"response","session":{"id":"10000000-0000-4000-8000-000000000011"},
  "client_event_id":"10000000-0000-4000-8000-000000000023","interaction_id":"g3","episode_id":"6",
  "interaction_type":"sentence_arrangement","response_schema_version":1,"response_data":{"submitted_order":["i","want","portion","dumplings"]},"is_correct":true}';
begin
  perform public.record_research_journey_response('10000000-0000-4000-8000-000000000001',payload);
  perform public.record_research_journey_response('10000000-0000-4000-8000-000000000001',payload);
  begin
    perform public.record_research_journey_response('10000000-0000-4000-8000-000000000002',payload);
    raise exception 'Trusted ingestion accepted a session belonging to a different player';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
do $$ begin
  if not exists(select 1 from research_private.export_participants where pre_total=10 and post_total=9 and score_delta=-1 and normalized_gain is null) then
    raise exception 'Research export score or ceiling case is wrong';
  end if;
  if not exists(select 1 from research_private.export_viewing where watched_percentage=60 and actual_ms=8000) then raise exception 'Viewing deduplication or coverage is wrong'; end if;
  if (select count(*) from research_private.export_journey_responses where interaction_id='g3')<>1 then raise exception 'Journey response was not deduplicated'; end if;
  if research_private.legacy_demographics(19,'multiple')->>'china_visits' is not null then raise exception 'Ambiguous history was mapped'; end if;
end $$;
rollback;
