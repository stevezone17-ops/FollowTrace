begin;
-- Operational state, not a second workspace model. At most five bounded rows
-- per user; atomic UPSERT works across API processes and instances.
create table public.api_rate_windows (
 owner_id uuid not null references auth.users(id) on delete cascade,
 bucket text not null check(bucket in ('exports','reports','history','workspace','destructive')),
 window_number bigint not null,
 attempts integer not null check(attempts between 1 and 61),
 primary key(owner_id,bucket)
);
alter table public.api_rate_windows enable row level security;
revoke all on public.api_rate_windows from anon,authenticated;

create function public.consume_api_rate_limit(p_bucket text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 v_owner uuid := auth.uid();
 v_limit integer;
 v_window bigint := floor(extract(epoch from statement_timestamp())/60)::bigint;
 v_attempts integer;
begin
 if v_owner is null then raise exception 'Authentication required' using errcode='42501'; end if;
 v_limit := case p_bucket when 'exports' then 6 when 'reports' then 5 when 'history' then 30
  when 'workspace' then 60 when 'destructive' then 5 else null end;
 if v_limit is null then raise exception 'Invalid rate bucket' using errcode='22023'; end if;
 insert into public.api_rate_windows(owner_id,bucket,window_number,attempts)
 values(v_owner,p_bucket,v_window,1)
 on conflict(owner_id,bucket) do update set
  window_number=excluded.window_number,
  attempts=case when public.api_rate_windows.window_number=excluded.window_number
   then least(public.api_rate_windows.attempts+1,v_limit+1) else 1 end
 returning attempts into v_attempts;
 return jsonb_build_object('allowed',v_attempts<=v_limit,'remaining',greatest(0,v_limit-v_attempts),
  'retry_after',greatest(1,60-mod(floor(extract(epoch from statement_timestamp()))::bigint,60)));
end $$;
revoke all on function public.consume_api_rate_limit(text) from public;
grant execute on function public.consume_api_rate_limit(text) to authenticated;
commit;
