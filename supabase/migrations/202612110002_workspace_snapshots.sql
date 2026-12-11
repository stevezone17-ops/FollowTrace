begin;
create function public.save_instagram_workspace_snapshot(
 p_workspace uuid,p_date date,p_fingerprint text,p_records jsonb,p_warnings jsonb
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_handle text;
begin
 if auth.uid() is null then
  raise exception 'Authentication required' using errcode='42501';
 end if;
 -- The row lock prevents rename/deletion from changing account selection
 -- between lookup and the existing transactional save operation.
 select handle into v_handle from public.instagram_datasets
 where id=p_workspace and owner_id=auth.uid() for update;
 if v_handle is null then raise exception 'Workspace not found' using errcode='P0002'; end if;
 return public.save_instagram_snapshot(v_handle,p_date,p_fingerprint,p_records,p_warnings);
end $$;
revoke all on function public.save_instagram_workspace_snapshot(uuid,date,text,jsonb,jsonb)
 from public;
grant execute on function public.save_instagram_workspace_snapshot(uuid,date,text,jsonb,jsonb)
 to authenticated;
commit;
