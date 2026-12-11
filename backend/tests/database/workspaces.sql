begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims',jsonb_build_object('sub',auth.uid(),'amr',
 jsonb_build_array(jsonb_build_object('method','password','timestamp',floor(extract(epoch from now())))))::text,true);

do $$
declare v_workspace uuid; v_snapshot uuid; v_other uuid;
begin
 v_workspace := public.manage_instagram_workspace('synthetic_workspace','Synthetic workspace');
 if not public.access_instagram_workspace(v_workspace) then raise exception 'Access failed'; end if;
 perform public.manage_instagram_workspace('synthetic_renamed','Renamed',v_workspace);
 if not exists(select from public.instagram_datasets where id=v_workspace
   and handle='synthetic_renamed' and display_name='Renamed' and last_accessed_at is not null) then
  raise exception 'Edit/access not persisted';
 end if;
 begin
  perform public.manage_instagram_workspace('synthetic_renamed','Duplicate');
  raise exception 'Duplicate accepted';
 exception when unique_violation then null; end;
 v_snapshot := public.save_instagram_workspace_snapshot(v_workspace,date '2026-01-01',
  repeat('a',64),'[{"username":"synthetic_alpha","direction":"follower"}]','[]');
 if not public.delete_instagram_snapshot(v_snapshot) then raise exception 'Snapshot delete failed'; end if;
 if not exists(select from public.instagram_datasets where id=v_workspace) then
  raise exception 'Explicit workspace removed with last snapshot';
 end if;
 if public.delete_empty_instagram_dataset('synthetic_renamed') then
  raise exception 'Explicit workspace cleaned implicitly';
 end if;

 perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
 if exists(select from public.instagram_datasets where id=v_workspace) then
  raise exception 'Foreign workspace readable';
 end if;
 if public.access_instagram_workspace(v_workspace) then raise exception 'Foreign access updated'; end if;
 begin
  perform public.save_instagram_workspace_snapshot(v_workspace,date '2026-01-01',repeat('b',64),'[]','[]');
  raise exception 'Foreign workspace snapshot saved';
 exception when no_data_found then null; end;
 begin
  perform public.manage_instagram_workspace('stolen','Stolen',v_workspace);
  raise exception 'Foreign workspace updated';
 exception when no_data_found then null; end;
 if public.delete_instagram_workspace(v_workspace,'synthetic_renamed') then
  raise exception 'Foreign workspace deleted';
 end if;
 -- Separate owners may use the same handle without sharing a dataset.
 v_other := public.manage_instagram_workspace('synthetic_renamed','Owner B');
 if v_other=v_workspace then raise exception 'Owner identities merged'; end if;

 perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
 perform set_config('request.jwt.claims','{"amr":[]}',true);
 begin
  perform public.delete_instagram_workspace(v_workspace,'synthetic_renamed');
  raise exception 'Deletion accepted without recent password';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims',jsonb_build_object('amr',jsonb_build_array(
  jsonb_build_object('method','password','timestamp',floor(extract(epoch from now())))))::text,true);
 begin
  perform public.delete_instagram_workspace(v_workspace,'wrong');
  raise exception 'Wrong confirmation accepted';
 exception when invalid_parameter_value then null; end;
 v_snapshot := public.save_instagram_snapshot('synthetic_renamed',date '2026-01-01',
  repeat('a',64),'[{"username":"synthetic_alpha","direction":"follower"}]','[]');
 if not public.delete_instagram_workspace(v_workspace,'synthetic_renamed') then
  raise exception 'Workspace deletion failed';
 end if;
 if exists(select from public.instagram_snapshots where id=v_snapshot)
 or exists(select from public.instagram_relationships where snapshot_id=v_snapshot) then
  raise exception 'Workspace cascade failed';
 end if;
 perform public.manage_instagram_workspace('synthetic_all','All-data deletion');
 if public.delete_instagram_analytics('DELETE ALL ANALYTICS')<1 then
  raise exception 'All-data deletion failed';
 end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
 if not exists(select from public.instagram_datasets where id=v_other) then
  raise exception 'Other owner deleted by all-data cleanup';
 end if;
end $$;

set local role anon;
do $$ begin
 begin
  perform public.manage_instagram_workspace('anonymous','Anonymous');
  raise exception 'Anonymous workspace created';
 exception when insufficient_privilege then null; end;
 begin
  perform public.delete_instagram_analytics('DELETE ALL ANALYTICS');
  raise exception 'Anonymous analytics deletion';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
