begin;

create function research_private.lock_player(p_user uuid) returns void
language sql set search_path = '' as $$ select pg_advisory_xact_lock(hashtextextended(p_user::text,290904)) $$;

create function research_private.protect_approved_items() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from research_private.instruments i where i.instrument_approved_at is not null
    and (i.version = new.instrument_version or i.version = old.instrument_version)) then
    raise sqlstate '22023' using message = 'Approved items are immutable. Create a new instrument version.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if new.item_id not like 'A%' and ((select count(*) from jsonb_object_keys(new.options)) < 2
    or exists (select 1 from jsonb_each(new.options) o where jsonb_typeof(o.value)<>'string')) then
    raise sqlstate '22023' using message = 'Assessment options must contain labels only';
  end if;
  return new;
end $$;
create trigger freeze_approved_research_items before insert or update or delete on research_private.items
  for each row execute function research_private.protect_approved_items();

create function research_private.protect_research_versions() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.instrument_approved_at is not null and (new.content_version is distinct from old.content_version
    or new.instrument_approved_at is distinct from old.instrument_approved_at) then
    raise sqlstate '22023' using message='Create a new instrument version for a revised assessment or movie version';
  end if;
  if old.consent_approved_at is not null and new.consent_version is not distinct from old.consent_version
    and new.consent_text is distinct from old.consent_text then
    raise sqlstate '22023' using message='Publish a new consent version for revised text';
  end if;
  if old.consent_approved_at is not null and new.consent_version is distinct from old.consent_version
    and new.consent_approved_at=old.consent_approved_at then
    raise sqlstate '22023' using message='Record a new approval for a revised consent version';
  end if;
  return new;
end $$;
create trigger preserve_research_versions before update on research_private.instruments
  for each row execute function research_private.protect_research_versions();

create function public.research_state() returns jsonb
language plpgsql security definer stable set search_path = '' as $$
declare
  who uuid := auth.uid();
  participant research_private.participants%rowtype;
  instrument research_private.instruments%rowtype;
  defaults jsonb;
  eligible boolean;
begin
  if who is null then raise insufficient_privilege; end if;
  select * into participant from research_private.participants where user_id=who;
  select * into instrument from research_private.instruments where enrollment_open
    and (participant.id is null or version=participant.instrument_version);
  eligible := research_private.eligible(who) is not null;
  if instrument.version is not null and not eligible then
    select research_private.legacy_demographics(p.age,p.china_experience) into defaults from public.profiles p where p.id=who;
  end if;
  return jsonb_build_object('available',instrument.version is not null,'eligible',eligible,
    'participant_id',participant.id,'form_order',participant.form_order,'status',participant.status,'started_at',participant.started_at,'completed_at',participant.completed_at,
    'instrument_version',coalesce(instrument.version,participant.instrument_version),'content_version',instrument.content_version,
    'consent_version',instrument.consent_version,'consent_text',instrument.consent_text,'legacy_defaults',defaults,
    'journey_started_after',(select a.submitted_at from research_private.assessments a where a.participant_id=participant.id and a.kind='pre'));
end $$;

create function public.set_research_consent(p_decision text,p_instrument text,p_consent_version text,p_demographics jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  instrument research_private.instruments%rowtype;
  participant research_private.participants%rowtype;
  guardian uuid;
  form_order text;
  age_group text := p_demographics->>'age_group';
  visits text := p_demographics->>'china_visits';
  study text := p_demographics->>'chinese_study';
  gender text := p_demographics->>'gender';
begin
  if who is null then raise insufficient_privilege; end if;
  perform research_private.lock_player(who);
  select * into instrument from research_private.instruments where version=p_instrument for update;
  select * into participant from research_private.participants where user_id=who;
  if p_decision='withdrawn' and participant.id is not null and participant.instrument_version=p_instrument then
    insert into research_private.consent_decisions(user_id,instrument_version,consent_version,decision)
      values(who,instrument.version,coalesce(instrument.consent_version,p_consent_version),'withdrawn');
    update research_private.participants set status='withdrawn' where id=participant.id;
    return public.research_state();
  end if;
  if instrument.enrollment_open is distinct from true or instrument.consent_version is distinct from p_consent_version
    or (participant.id is not null and participant.instrument_version<>instrument.version)
    or p_decision is null or p_decision not in ('accepted','declined') then
    raise insufficient_privilege using message = 'Research enrollment or this consent version is unavailable';
  end if;
  if p_decision='accepted' then
    if age_group is null or age_group not in ('under_15','15_17','18_22','23_30','31_plus')
      or visits is null or visits not in ('0','1','2_3','4_plus')
      or study is null or study not in ('none','under_1','1_3','over_3')
      or (gender is not null and gender not in ('female','male','other','undisclosed')) then
      raise sqlstate '22023' using message = 'Invalid research demographics';
    end if;
    if age_group in ('under_15','15_17') then
      select g.id into guardian from research_private.guardian_approvals g where g.user_id=who
        and g.instrument_version=p_instrument and g.consent_version=p_consent_version
        and g.approved_at<=now() and g.revoked_at is null;
      if instrument.minor_policy<>'guardian_required' or guardian is null then
        raise insufficient_privilege using message = 'The approved policy or guardian approval does not permit participation';
      end if;
    end if;
    if participant.id is null then
      -- The instrument row lock serializes the least-filled assignment across concurrent enrollments.
      select case when count(*) filter(where p.form_order='AB') <= count(*) filter(where p.form_order='BA') then 'AB' else 'BA' end
        into form_order from research_private.participants p where p.instrument_version=instrument.version;
      insert into research_private.participants(user_id,instrument_version,content_version,form_order)
        values(who,instrument.version,instrument.content_version,form_order) returning * into participant;
    else
      update research_private.participants set status=case when completed_at is null then 'active' else 'completed' end where id=participant.id;
    end if;
    insert into research_private.demographics(participant_id,gender,age_group,china_visits,chinese_study)
      values(participant.id,gender,age_group,visits,study)
      on conflict(participant_id) do update set gender=excluded.gender,age_group=excluded.age_group,
        china_visits=excluded.china_visits,chinese_study=excluded.chinese_study,recorded_at=clock_timestamp();
  elsif participant.id is not null then
    update research_private.participants set status='withdrawn' where id=participant.id;
  end if;
  insert into research_private.consent_decisions(user_id,instrument_version,consent_version,decision,guardian_approval_id)
    values(who,instrument.version,p_consent_version,p_decision,guardian);
  return public.research_state();
end $$;

create function research_private.assessment_state(p_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id',a.id,'kind',a.kind,'form',a.form,'status',a.status,'started_at',a.started_at,'submitted_at',a.submitted_at,
    'items',(select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('item_id',i.item_id,'prompt',i.prompt,'options',i.options,
      'answer_key',case when a.kind in ('post','review') and a.submitted_at is not null then i.answer_key end,
      'explanation',case when a.kind in ('post','review') and a.submitted_at is not null then i.explanation end)) order by i.item_id),'[]')
      from research_private.items i where i.instrument_version=p.instrument_version and i.form=a.form),
    'responses',(select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('item_id',r.assessment_item_id,'answer_state',r.answer_state,
      'response_data',r.response_data,'score',case when a.kind in ('post','review') and a.submitted_at is not null then r.item_score end)) order by r.created_at),'[]')
      from public.player_responses r where r.assessment_id=a.id))
  from research_private.assessments a join research_private.participants p on p.id=a.participant_id where a.id=p_id
$$;

create function public.begin_research_assessment(p_kind text,p_attempt uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  pid uuid;
  a_id uuid;
  selected_form text;
  participant research_private.participants%rowtype;
begin
  if who is null then raise insufficient_privilege; end if;
  perform research_private.lock_player(who);
  pid := research_private.eligible(who);
  if pid is null then raise insufficient_privilege; end if;
  if p_kind is null or p_kind not in ('pre','post','review') or p_attempt is null then raise sqlstate '22023'; end if;
  select * into participant from research_private.participants where id=pid;
  selected_form := substr(participant.form_order,case when p_kind='pre' then 1 else 2 end,1);
  if (select count(*) from research_private.items where instrument_version=participant.instrument_version and form=selected_form) <> 14 then
    raise sqlstate '22023' using message='Approved assessment form is incomplete';
  end if;
  if p_kind='post' and (not exists (select 1 from research_private.assessments where participant_id=pid and kind='pre' and submitted_at is not null)
    or not exists (select 1 from public.play_sessions where user_id=who and content_version=participant.content_version
      and mode='main' and status='completed' and started_at>=(select submitted_at from research_private.assessments where participant_id=pid and kind='pre'))) then
    raise insufficient_privilege using message='The pre-test and journey must be completed first';
  end if;
  if p_kind='review' and not exists (select 1 from research_private.assessments where participant_id=pid and kind='post' and submitted_at is not null) then
    raise insufficient_privilege using message='The post-test must be submitted first';
  end if;
  select id into a_id from research_private.assessments where participant_id=pid and kind=p_kind
    and (p_kind<>'review' or client_attempt_id=p_attempt);
  if a_id is null and p_kind='review' then
    select id into a_id from research_private.assessments where participant_id=pid and kind='review' and submitted_at is null
      order by started_at desc limit 1;
  end if;
  if a_id is null then
    insert into research_private.assessments(participant_id,kind,form,client_attempt_id)
      values(pid,p_kind,selected_form,p_attempt) returning id into a_id;
  end if;
  return research_private.assessment_state(a_id);
end $$;

create function public.answer_research_assessment(p_assessment uuid,p_item text,p_event uuid,p_state text,p_answer jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  pid uuid;
  attempt research_private.assessments%rowtype;
  item research_private.items%rowtype;
  participant research_private.participants%rowtype;
  selected text;
  score smallint;
begin
  if who is null then raise insufficient_privilege; end if;
  perform research_private.lock_player(who);
  pid := research_private.eligible(who);
  select * into attempt from research_private.assessments where id=p_assessment and participant_id=pid;
  if attempt.id is null then raise insufficient_privilege; end if;
  if exists (select 1 from public.player_responses where assessment_id=p_assessment and client_event_id=p_event) then
    return research_private.assessment_state(attempt.id);
  end if;
  if attempt.submitted_at is not null then raise sqlstate '22023' using message='Assessment is already submitted'; end if;
  select * into participant from research_private.participants where id=pid;
  select * into item from research_private.items where instrument_version=participant.instrument_version and form=attempt.form and item_id=p_item;
  if item.item_id is null or p_event is null or p_state is null or p_state not in ('answered','unknown','skipped')
    or (p_state<>'answered' and p_answer is not null and p_answer<>'null'::jsonb) then raise sqlstate '22023'; end if;
  if p_item like 'A%' then
    if p_state='unknown' or (p_state='answered' and (p_answer is null or jsonb_typeof(p_answer)<>'number' or (p_answer#>>'{}') !~ '^[1-5]$')) then
      raise sqlstate '22023' using message='Invalid attitude rating';
    end if;
  elsif p_state='answered' then
    selected := p_answer#>>'{}';
    if selected is null or jsonb_typeof(p_answer)<>'string' or not (item.options ? selected) then raise sqlstate '22023'; end if;
    score := (selected=item.answer_key)::int;
  elsif p_state='unknown' then score := 0;
  end if;
  if exists (select 1 from public.player_responses where assessment_id=attempt.id and assessment_item_id=p_item
    and (answer_state in ('answered','unknown') or (answer_state='skipped' and p_state='skipped'))) then
    raise sqlstate '23505' using message='The first submitted answer is immutable';
  end if;
  insert into public.player_responses(content_version,interaction_id,episode_id,interaction_type,response_schema_version,selected_option_id,
    response_data,is_correct,attempt_number,client_event_id,answered_at,research_participant_id,phase,assessment_id,assessment_item_id,assessment_form,answer_state,item_score)
  values(participant.content_version,'assessment/'||p_item,'assessment',case when p_item like 'A%' then 'rating' else 'single_choice' end,
    1,selected,case when p_state='answered' then jsonb_build_object('value',p_answer) else '{}'::jsonb end,
    case when score is not null then score=1 end,1,p_event,clock_timestamp(),pid,
    case attempt.kind when 'pre' then 'pack' when 'post' then 'guide' else 'review' end,attempt.id,p_item,attempt.form,p_state,score);
  return research_private.assessment_state(attempt.id);
end $$;

create function public.submit_research_assessment(p_assessment uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  pid uuid;
  attempt research_private.assessments%rowtype;
  knowledge int;
  attitude int;
begin
  if who is null then raise insufficient_privilege; end if;
  perform research_private.lock_player(who);
  pid := research_private.eligible(who);
  select * into attempt from research_private.assessments where id=p_assessment and participant_id=pid;
  if attempt.id is null then raise insufficient_privilege; end if;
  if attempt.submitted_at is not null then return research_private.assessment_state(attempt.id); end if;
  select count(*) filter(where item_score is not null),count(*) filter(where assessment_item_id like 'A%' and answer_state='answered')
    into knowledge,attitude from public.player_responses where assessment_id=attempt.id;
  if (attempt.kind<>'review' and (knowledge<>10 or attitude<>4)) or (attempt.kind='review' and knowledge+attitude=0) then
    raise sqlstate '22023' using message='Assessment has unanswered items';
  end if;
  update research_private.assessments set submitted_at=clock_timestamp() where id=attempt.id;
  if attempt.kind='post' then update research_private.participants set status='completed',completed_at=clock_timestamp() where id=pid; end if;
  return research_private.assessment_state(attempt.id);
end $$;

revoke all on function public.research_state(), public.set_research_consent(text,text,text,jsonb), public.begin_research_assessment(text,uuid),
  public.answer_research_assessment(uuid,text,uuid,text,jsonb), public.submit_research_assessment(uuid) from public, anon, authenticated;
grant execute on function public.research_state(), public.set_research_consent(text,text,text,jsonb), public.begin_research_assessment(text,uuid),
  public.answer_research_assessment(uuid,text,uuid,text,jsonb), public.submit_research_assessment(uuid) to authenticated;

commit;
