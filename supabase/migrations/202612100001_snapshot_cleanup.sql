begin;

-- Serialize cleanup with save_instagram_snapshot's dataset upsert.
create function public.delete_empty_instagram_dataset(p_handle text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
 v_dataset uuid;
begin
 if auth.uid() is null then
  raise exception 'Authentication required' using errcode='42501';
 end if;
 select id into v_dataset from public.instagram_datasets
 where owner_id=auth.uid() and handle=p_handle for update;
 if v_dataset is null then return false; end if;
 if exists(select from public.instagram_snapshots where dataset_id=v_dataset) then
  return false;
 end if;
 delete from public.instagram_datasets where id=v_dataset and owner_id=auth.uid();
 return true;
end $$;

create function public.delete_instagram_snapshot(p_snapshot uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
 v_dataset uuid;
 v_handle text;
 v_deleted integer;
begin
 if auth.uid() is null then
  raise exception 'Authentication required' using errcode='42501';
 end if;
 select dataset_id into v_dataset from public.instagram_snapshots
 where id=p_snapshot and owner_id=auth.uid();
 if v_dataset is null then return false; end if;
 select handle into v_handle from public.instagram_datasets
 where id=v_dataset and owner_id=auth.uid() for update;
 delete from public.instagram_snapshots where id=p_snapshot and owner_id=auth.uid();
 get diagnostics v_deleted = row_count;
 perform public.delete_empty_instagram_dataset(v_handle);
 return v_deleted=1;
end $$;

revoke all on function public.delete_empty_instagram_dataset(text) from public;
revoke all on function public.delete_instagram_snapshot(uuid) from public;
grant execute on function public.delete_empty_instagram_dataset(text) to authenticated;
grant execute on function public.delete_instagram_snapshot(uuid) to authenticated;

commit;
