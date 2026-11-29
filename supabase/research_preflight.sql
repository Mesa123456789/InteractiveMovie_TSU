-- Run read-only in the intended project's SQL Editor. No player rows are returned.
select table_schema,table_name,column_name,data_type,is_nullable,column_default
from information_schema.columns
where (table_schema='auth' and table_name='users' and column_name='id')
  or (table_schema='public' and table_name in ('profiles','play_sessions','player_responses','episode_progress','gameplay_resume'))
order by table_schema,table_name,ordinal_position;

select c.relname as table_name,con.conname,con.contype,pg_get_constraintdef(con.oid) as definition
from pg_constraint con join pg_class c on c.oid=con.conrelid join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('profiles','play_sessions','player_responses','episode_progress','gameplay_resume');

select tablename,indexname,indexdef from pg_indexes where schemaname='public'
  and tablename in ('profiles','play_sessions','player_responses','episode_progress','gameplay_resume');

select c.relname,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('profiles','play_sessions','player_responses','episode_progress','gameplay_resume');

select tablename,policyname,roles,cmd,qual,with_check from pg_policies where schemaname='public'
  and tablename in ('profiles','play_sessions','player_responses','episode_progress','gameplay_resume');

select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,p.prosecdef as security_definer
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and (p.proname='record_movie_event' or p.proname like '%research%');
