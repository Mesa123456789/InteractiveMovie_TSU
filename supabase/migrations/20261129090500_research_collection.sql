begin;

create function public.record_research_journey_response(p_owner uuid,p_event jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := p_owner;
  pid uuid;
  run public.play_sessions%rowtype;
  event_id uuid := (p_event->>'client_event_id')::uuid;
  interaction text := p_event->>'interaction_id';
begin
  if who is null then raise insufficient_privilege; end if;
  perform research_private.lock_player(who);
  pid := research_private.eligible(who);
  if pid is null then raise insufficient_privilege; end if;
  select s.* into run from public.play_sessions s join research_private.participants p on p.id=pid
    where s.id=(p_event->'session'->>'id')::uuid and s.user_id=who and s.content_version=p.content_version and s.mode='main'
      and (p.completed_at is null or s.started_at<=p.completed_at)
      and s.started_at>=(select submitted_at from research_private.assessments where participant_id=pid and kind='pre');
  if run.id is null then raise insufficient_privilege; end if;
  if p_event->>'kind' is distinct from 'response' or event_id is null or p_event->>'episode_id' is null or interaction is null
    or p_event->>'interaction_type' is null or jsonb_typeof(p_event->'response_data') is distinct from 'object' then raise sqlstate '22023'; end if;
  if exists (select 1 from public.player_responses where session_id=run.id and client_event_id=event_id) then return; end if;
  insert into public.player_responses(session_id,content_version,interaction_id,episode_id,scene_id,shot_id,interaction_type,
    response_schema_version,selected_option_id,response_data,result_data,is_correct,attempt_number,client_event_id,answered_at,research_participant_id,phase)
  values(run.id,run.content_version,interaction,p_event->>'episode_id',p_event->>'scene_id',p_event->>'shot_id',p_event->>'interaction_type',
    (p_event->>'response_schema_version')::smallint,p_event->>'selected_option_id',p_event->'response_data',p_event->'result_data',
    (p_event->>'is_correct')::boolean,(select coalesce(max(attempt_number),0)+1 from public.player_responses where session_id=run.id and interaction_id=interaction),
    event_id,clock_timestamp(),pid,'journey');
end $$;

create function research_private.valid_event_data(p_kind text,p_data jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare k text;
begin
  if jsonb_typeof(p_data) is distinct from 'object' then return false; end if;
  for k in select jsonb_object_keys(p_data) loop
    if k in ('from_ms','to_ms','duration_ms','media_duration_ms') then
      if jsonb_typeof(p_data->k)<>'number' or (p_data->>k) !~ '^[0-9]{1,8}$' then return false; end if;
    elsif k in ('value_id','other_id','reason_id') then
      if jsonb_typeof(p_data->k)<>'string' or (p_data->>k) !~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$' then return false; end if;
    else return false;
    end if;
  end loop;
  if p_kind='watched_span' then
    return p_data ?& array['from_ms','to_ms','duration_ms','media_duration_ms']
      and (p_data->>'to_ms')::int > (p_data->>'from_ms')::int
      and (p_data->>'to_ms')::int <= (p_data->>'media_duration_ms')::int
      and (p_data->>'duration_ms')::int between 1 and 60000;
  end if;
  return true;
end $$;

create function public.record_research_events(p_session uuid,p_events jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare who uuid := auth.uid(); pid uuid; e jsonb; run_mode text;
begin
  if who is null then raise insufficient_privilege; end if;
  perform research_private.lock_player(who);
  pid := research_private.eligible(who);
  select s.mode into run_mode from public.play_sessions s join research_private.participants p on p.id=pid
    where s.id=p_session and s.user_id=who and s.content_version=p.content_version
      and (s.mode<>'main' or p.completed_at is null or s.started_at<=p.completed_at)
      and s.started_at>=(select submitted_at from research_private.assessments where participant_id=pid and kind='pre');
  if pid is null or run_mode is null then
    raise insufficient_privilege;
  end if;
  if jsonb_typeof(p_events) is distinct from 'array' then raise sqlstate '22023'; end if;
  if jsonb_array_length(p_events) not between 1 and 32 or octet_length(p_events::text)>32768 then raise sqlstate '22023'; end if;
  for e in select value from jsonb_array_elements(p_events) loop
    if jsonb_typeof(e) is distinct from 'object' or e - array['id','kind','target_id','data'] <> '{}'::jsonb
      or not research_private.valid_event_data(e->>'kind',e->'data') then raise sqlstate '22023'; end if;
    insert into research_private.gameplay_events(participant_id,session_id,event_id,phase,kind,target_id,event_data)
      values(pid,p_session,(e->>'id')::uuid,case when run_mode='main' then 'journey' else 'review' end,
        e->>'kind',e->>'target_id',e->'data') on conflict do nothing;
  end loop;
end $$;

create function public.save_gameplay_resume(p_snapshot jsonb,p_updated_at timestamptz) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise insufficient_privilege; end if;
  if p_updated_at is null or p_updated_at > clock_timestamp()+interval '5 minutes' then raise sqlstate '22023'; end if;
  insert into public.gameplay_resume(phase,episode_id,scene_id,shot_id,interaction_id,playback_position_seconds,completed_activities,badges,snapshot,updated_at)
  values(p_snapshot->>'phase',p_snapshot->>'episode_id',p_snapshot->>'scene_id',p_snapshot->>'shot_id',p_snapshot->>'interaction_id',
    (p_snapshot->>'playback_position_seconds')::numeric,array(select jsonb_array_elements_text(p_snapshot->'completed_activities')),
    array(select jsonb_array_elements_text(p_snapshot->'badges')),p_snapshot,p_updated_at)
  on conflict(user_id) do update set phase=excluded.phase,episode_id=excluded.episode_id,scene_id=excluded.scene_id,shot_id=excluded.shot_id,
    interaction_id=excluded.interaction_id,playback_position_seconds=excluded.playback_position_seconds,
    completed_activities=excluded.completed_activities,badges=excluded.badges,snapshot=excluded.snapshot,updated_at=excluded.updated_at
  where gameplay_resume.updated_at<excluded.updated_at;
end $$;

revoke all on function public.record_research_journey_response(uuid,jsonb),public.record_research_events(uuid,jsonb),
  public.save_gameplay_resume(jsonb,timestamptz) from public, anon, authenticated;
grant execute on function public.record_research_journey_response(uuid,jsonb) to service_role;
grant execute on function public.record_research_events(uuid,jsonb),
  public.save_gameplay_resume(jsonb,timestamptz) to authenticated;

commit;
