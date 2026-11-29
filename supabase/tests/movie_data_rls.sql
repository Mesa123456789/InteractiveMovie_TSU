-- Run on a development database after both migrations. Every test row is rolled back.
begin;

insert into auth.users (id) values
  ('767c2035-5709-4fb7-83c6-09ea31d8ebb0'), ('40541e8b-1d53-448e-819f-262c475368b6');
insert into public.profiles (id, display_name, gender, age, china_experience, onboarding_completed) values
  ('767c2035-5709-4fb7-83c6-09ea31d8ebb0', 'Player A', 'undisclosed', 23, 'once', true),
  ('40541e8b-1d53-448e-819f-262c475368b6', 'Player B', 'undisclosed', 24, 'never', true);

set local role authenticated;
select set_config('request.jwt.claim.sub', '767c2035-5709-4fb7-83c6-09ea31d8ebb0', true);

do $$
declare
  payload jsonb := '{"kind":"response","occurred_at":"2026-11-29T01:00:00Z",
    "client_event_id":"e05606d9-6b28-4c65-9cf4-ad5a073b1d57",
    "session":{"id":"2dc4ff00-caee-4295-be85-7a48b40ef2e0","mode":"main","entry_id":"s1",
    "content_version":"muay-v2.1","started_at":"2026-11-29T00:59:00Z"},
    "interaction_id":"g3","episode_id":"6","interaction_type":"sentence_arrangement","response_schema_version":1,
    "response_data":{"submitted_order":["no","want","portion","dumplings"]},"is_correct":false}';
begin
  perform public.record_movie_event(payload);
  perform public.record_movie_event(payload);
  perform public.record_movie_event(payload || '{"client_event_id":"de65fc2a-8f36-4465-98c0-cd062c91c98a",
    "response_schema_version":2,"response_data":{"submitted_order":["i","want","portion","dumplings"]},"is_correct":true}');
  perform public.record_movie_event(payload || '{"kind":"complete","episode_ids":["6"]}');
  perform public.record_movie_event(payload || '{"kind":"complete","episode_ids":["6"]}');

  if (select count(*) from public.play_sessions) <> 1 or (select count(*) from public.episode_progress) <> 1 then
    raise exception 'Session creation or episode completion was not idempotent';
  end if;
  if (select array_agg(attempt_number order by attempt_number) from public.player_responses) <> array[1, 2] then
    raise exception 'Response deduplication or attempt ordering failed';
  end if;
  if (select status from public.play_sessions) <> 'completed' then raise exception 'Completion failed'; end if;
  if (select array_agg(response_schema_version order by attempt_number) from public.player_responses) <> array[1, 2]::smallint[] then
    raise exception 'Earlier response schemas were not preserved';
  end if;

  begin
    update public.player_responses set is_correct = true;
    raise exception 'Response history was editable';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.player_responses;
    raise exception 'Response history was deletable';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.play_sessions set user_id = '40541e8b-1d53-448e-819f-262c475368b6';
    raise exception 'Session ownership was editable';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', '40541e8b-1d53-448e-819f-262c475368b6', true);

do $$
begin
  if exists (select 1 from public.play_sessions) or exists (select 1 from public.player_responses)
    or exists (select 1 from public.episode_progress) or (select count(*) from public.profiles) <> 1 then
    raise exception 'Cross-user read was allowed';
  end if;
  begin
    perform public.record_movie_event('{"kind":"start","occurred_at":"2026-11-29T01:00:00Z",
      "session":{"id":"2dc4ff00-caee-4295-be85-7a48b40ef2e0","mode":"main","entry_id":"s1",
      "content_version":"muay-v2.1","started_at":"2026-11-29T00:59:00Z"}}');
    raise exception 'Cross-user RPC write was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.player_responses (session_id, content_version, interaction_id, episode_id, interaction_type,
      response_schema_version, response_data, attempt_number, client_event_id, answered_at)
    values ('2dc4ff00-caee-4295-be85-7a48b40ef2e0', 'muay-v2.1', 'g3', '6', 'sentence_arrangement',
      1, '{}', 3, '4d388aa0-b33b-40ba-93ba-d7f5fca14353', '2026-11-29T01:00:00Z');
    raise exception 'Cross-user direct write was allowed';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);

do $$
begin
  begin
    perform public.record_movie_event('{}');
    raise exception 'Anonymous RPC access was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from public.player_responses;
    raise exception 'Anonymous response read was allowed';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;
