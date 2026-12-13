begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$
declare v_workspace uuid; v_old uuid; v_new uuid; v_page jsonb; v_index integer; v_many uuid;
begin
 v_workspace := public.manage_instagram_workspace('synthetic_analytics','Analytics');
 v_old := public.save_instagram_workspace_snapshot(v_workspace,date '2026-01-01',repeat('a',64),
  '[{"username":"alpha","direction":"follower","relationship_timestamp":10},
    {"username":"beta","direction":"follower"},
    {"username":"alpha","direction":"following","relationship_timestamp":20},
    {"username":"gamma","direction":"following","relationship_timestamp":30}]','[]');
 v_new := public.save_instagram_workspace_snapshot(v_workspace,date '2026-02-01',repeat('b',64),
  '[{"username":"beta","direction":"follower"},{"username":"delta","direction":"follower"},
    {"username":"beta","direction":"following"},{"username":"gamma","direction":"following"},
    {"username":"delta","direction":"following"}]','[]');
 v_page := public.instagram_relationship_page(v_old,'followers','','desc',null,null,1,1);
 if (v_page->>'total')::integer<>2 or v_page->'records'->0->>'username'<>'alpha' then
  raise exception 'Relationship pagination/sort mismatch'; end if;
 v_page := public.instagram_relationship_page(v_old,'mutual','ALP');
 if (v_page->>'total')::integer<>1 or (v_page->'records'->0->>'following_timestamp')::integer<>20 then
  raise exception 'Mutual search/timestamp mismatch'; end if;
 v_page := public.instagram_relationship_page(v_old,'followers','', 'asc',11);
 if (v_page->>'total')::integer<>0 or v_page->'records'<>'[]'::jsonb then
  raise exception 'Missing timestamp included in filtered records'; end if;
 v_page := public.instagram_growth_page(v_workspace,1,1);
 if (v_page->>'total')::integer<>2 or jsonb_array_length(v_page->'points')<>1
 or (v_page->'points'->0->>'new_followers')::integer<>1
 or (v_page->'points'->0->>'lost_followers')::integer<>1
 or (v_page->'points'->0->>'net_growth')::integer<>0 then
  raise exception 'Growth page lost predecessor comparison'; end if;
 v_many := public.manage_instagram_workspace('synthetic_many','Many snapshots');
 for v_index in 0..100 loop
  perform public.save_instagram_workspace_snapshot(v_many,date '2025-01-01'+v_index,
   md5(v_index::text)||md5(v_index::text),'[]','[]');
 end loop;
 v_page := public.instagram_growth_page(v_many,30,90);
 if (v_page->>'total')::integer<>101 or jsonb_array_length(v_page->'points')<>11
 or v_page->'points'->0->>'follower_growth_percentage' is not null then
  raise exception 'Growth failed above 100 snapshots or zero baseline'; end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
 begin perform public.instagram_growth_page(v_workspace);
  raise exception 'Foreign growth readable'; exception when no_data_found then null; end;
 begin perform public.instagram_relationship_page(v_old);
  raise exception 'Foreign relationships readable'; exception when no_data_found then null; end;
end $$;
set local role anon;
do $$ begin
 begin perform public.instagram_growth_page(gen_random_uuid());
  raise exception 'Anonymous growth readable'; exception when insufficient_privilege then null; end;
end $$;
rollback;
