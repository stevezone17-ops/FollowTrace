begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select public.save_instagram_snapshot('synthetic_account','2026-01-01',repeat('a',64),
 '[{"username":"alpha","direction":"follower"},{"username":"beta","direction":"following"}]'::jsonb,'[]');
do $$ begin
 if (select count(*) from public.instagram_snapshots)<>1 then raise exception 'Own snapshot inaccessible'; end if;
 begin
  perform public.save_instagram_snapshot('synthetic_account','2026-01-01',repeat('a',64),'[]','[]');
  raise exception 'Duplicate accepted';
 exception when unique_violation then null; end;
 begin
  perform public.save_instagram_snapshot('rollback_account','2026-01-02',repeat('b',64),
   '[{"username":"INVALID!","direction":"follower"}]','[]');
  raise exception 'Invalid relationship accepted';
 exception when check_violation then null; end;
 if exists(select from public.instagram_datasets where handle='rollback_account') then
  raise exception 'Atomic rollback failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
 if exists(select from public.instagram_snapshots) or exists(select from public.instagram_relationships)
 then raise exception 'Cross-user read leaked'; end if;
 delete from public.instagram_snapshots;
 begin
  update public.instagram_relationships set username='forged';
  raise exception 'Update permitted';
 exception when insufficient_privilege then null; end;
end $$;
select public.save_instagram_snapshot('synthetic_account','2026-01-01',repeat('a',64),'[]','[]');
do $$ begin
 if (select count(*) from public.instagram_snapshots)<>1 then raise exception 'User B own read failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$ begin
 if (select count(*) from public.instagram_snapshots)<>1 then raise exception 'User B deletion escaped RLS'; end if;
end $$;
delete from public.instagram_snapshots;
do $$ begin
 if exists(select from public.instagram_relationships) then raise exception 'Cascade failed'; end if;
end $$;
set local role anon;
do $$ begin
 begin
  perform * from public.instagram_snapshots;
  raise exception 'Anonymous read permitted';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
