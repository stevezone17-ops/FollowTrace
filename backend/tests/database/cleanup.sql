begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select public.save_instagram_snapshot('synthetic_cleanup','2026-01-01',repeat('c',64),
 '[{"username":"alpha","direction":"follower"}]','[]');
do $$
declare v_snapshot uuid;
begin
 if public.delete_empty_instagram_dataset('synthetic_cleanup') then
  raise exception 'Nonempty dataset deleted';
 end if;
 select s.id into v_snapshot from public.instagram_snapshots s
 join public.instagram_datasets d on d.id=s.dataset_id
 where d.handle='synthetic_cleanup';
 perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
 if public.delete_instagram_snapshot(v_snapshot) then
  raise exception 'Cross-user snapshot deletion allowed';
 end if;
 if public.delete_empty_instagram_dataset('synthetic_cleanup') then
  raise exception 'Cross-user dataset cleanup allowed';
 end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
 if not public.delete_instagram_snapshot(v_snapshot) then
  raise exception 'Owner deletion failed';
 end if;
 if exists(select from public.instagram_datasets where handle='synthetic_cleanup') or
    exists(select from public.instagram_relationships where snapshot_id=v_snapshot) then
  raise exception 'Empty data retained after deletion';
 end if;
end $$;
rollback;
