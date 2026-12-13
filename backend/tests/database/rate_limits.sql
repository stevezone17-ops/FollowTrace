begin;
-- Integration tests may already have consumed these disposable subjects' budgets.
-- Reset only inside this rolled-back test transaction, never a live project.
delete from public.api_rate_windows where owner_id in (
 '00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002');
insert into public.api_rate_windows(owner_id,bucket,window_number,attempts)
 values('00000000-0000-0000-0000-000000000001','reports',0,61);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$
declare v_result jsonb; v_index integer;
begin
 for v_index in 1..5 loop
  v_result := public.consume_api_rate_limit('reports');
  if not (v_result->>'allowed')::boolean then raise exception 'Limit rejected too early'; end if;
 end loop;
 v_result := public.consume_api_rate_limit('reports');
 if (v_result->>'allowed')::boolean or (v_result->>'remaining')::integer<>0
 or (v_result->>'retry_after')::integer not between 1 and 60 then
  raise exception 'Limit not enforced';
 end if;
 if not (public.consume_api_rate_limit('exports')->>'allowed')::boolean then
  raise exception 'Buckets share a budget';
 end if;
 begin
  perform public.consume_api_rate_limit('invented');
  raise exception 'Unknown bucket accepted';
 exception when invalid_parameter_value then null; end;
 begin
  delete from public.api_rate_windows;
  raise exception 'Client reset its rate budget';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
 if not (public.consume_api_rate_limit('reports')->>'allowed')::boolean then
  raise exception 'Different owners share a budget';
 end if;
end $$;
set local role anon;
do $$ begin
 begin
  perform public.consume_api_rate_limit('reports');
  raise exception 'Anonymous limiter execution accepted';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
