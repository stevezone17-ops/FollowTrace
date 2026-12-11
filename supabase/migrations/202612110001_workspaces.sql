begin;

-- Existing dataset UUIDs, ownership and snapshot relationships remain intact.
alter table public.instagram_datasets
 add column display_name text not null default '' check(char_length(display_name)<=80),
 add column created_at timestamptz not null default now(),
 add column last_accessed_at timestamptz,
 add column explicit_workspace boolean not null default false;
create index dataset_owner_access on public.instagram_datasets(owner_id,last_accessed_at desc,id);

create function public.manage_instagram_workspace(
 p_handle text,p_display_name text,p_workspace uuid default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if auth.uid() is null then
  raise exception 'Authentication required' using errcode='42501';
 end if;
 if p_handle is null or p_handle !~ '^[a-z0-9._]{1,30}$'
    or p_display_name is null or char_length(p_display_name)>80 then
  raise exception 'Invalid workspace' using errcode='22023';
 end if;
 if p_workspace is null then
  insert into public.instagram_datasets(owner_id,handle,display_name,explicit_workspace)
  values(auth.uid(),p_handle,btrim(p_display_name),true) returning id into v_id;
 else
  update public.instagram_datasets
  set handle=p_handle,display_name=btrim(p_display_name),explicit_workspace=true
  where id=p_workspace and owner_id=auth.uid() returning id into v_id;
  if v_id is null then raise exception 'Workspace not found' using errcode='P0002'; end if;
 end if;
 return v_id;
end $$;

create function public.access_instagram_workspace(p_workspace uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then
  raise exception 'Authentication required' using errcode='42501';
 end if;
 update public.instagram_datasets set last_accessed_at=now(),explicit_workspace=true
 where id=p_workspace and owner_id=auth.uid();
 return found;
end $$;

-- Check the signed password AMR in the database as well as the API. A refreshed
-- access token does not establish a new password-authentication time.
create function public.require_recent_password() returns void
language plpgsql security definer set search_path='' as $$
declare v_claims jsonb; v_recent boolean;
begin
 if auth.uid() is null then
  raise exception 'Authentication required' using errcode='42501';
 end if;
 v_claims := nullif(current_setting('request.jwt.claims',true),'')::jsonb;
 select exists(
  select from jsonb_array_elements(
   case when jsonb_typeof(v_claims->'amr')='array' then v_claims->'amr' else '[]'::jsonb end
  ) m where m->>'method'='password' and jsonb_typeof(m->'timestamp')='number'
  and (m->>'timestamp')::numeric between extract(epoch from now())-300
      and extract(epoch from now())
 ) into v_recent;
 if not v_recent then
  raise exception 'Recent password authentication required' using errcode='42501';
 end if;
end $$;

create function public.delete_instagram_workspace(p_workspace uuid,p_confirmation text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_handle text;
begin
 perform public.require_recent_password();
 select handle into v_handle from public.instagram_datasets
 where id=p_workspace and owner_id=auth.uid() for update;
 if v_handle is null then return false; end if;
 if p_confirmation is distinct from v_handle then
  raise exception 'Workspace confirmation does not match' using errcode='22023';
 end if;
 delete from public.instagram_datasets where id=p_workspace and owner_id=auth.uid();
 return found;
end $$;

create function public.delete_instagram_analytics(p_confirmation text) returns integer
language plpgsql security definer set search_path='' as $$
declare v_count integer;
begin
 perform public.require_recent_password();
 if p_confirmation is distinct from 'DELETE ALL ANALYTICS' then
  raise exception 'Analytics confirmation does not match' using errcode='22023';
 end if;
 delete from public.instagram_datasets where owner_id=auth.uid();
 get diagnostics v_count=row_count;
 return v_count;
end $$;

create or replace function public.delete_empty_instagram_dataset(p_handle text) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_dataset uuid; v_explicit boolean;
begin
 if auth.uid() is null then
  raise exception 'Authentication required' using errcode='42501';
 end if;
 select id,explicit_workspace into v_dataset,v_explicit from public.instagram_datasets
 where owner_id=auth.uid() and handle=p_handle for update;
 if v_dataset is null or v_explicit then return false; end if;
 if exists(select from public.instagram_snapshots where dataset_id=v_dataset) then return false; end if;
 delete from public.instagram_datasets where id=v_dataset and owner_id=auth.uid();
 return true;
end $$;

revoke all on function public.manage_instagram_workspace(text,text,uuid) from public;
revoke all on function public.access_instagram_workspace(uuid) from public;
revoke all on function public.require_recent_password() from public;
revoke all on function public.delete_instagram_workspace(uuid,text) from public;
revoke all on function public.delete_instagram_analytics(text) from public;
grant execute on function public.manage_instagram_workspace(text,text,uuid) to authenticated;
grant execute on function public.access_instagram_workspace(uuid) to authenticated;
grant execute on function public.delete_instagram_workspace(uuid,text) to authenticated;
grant execute on function public.delete_instagram_analytics(text) to authenticated;
commit;
