begin;
create function public.instagram_relationship_page(
 p_snapshot uuid,p_category text default 'followers',p_search text default '',p_order text default 'asc',
 p_since bigint default null,p_until bigint default null,p_limit integer default 25,p_offset integer default 0
) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare v_result jsonb;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_category is null or p_category not in ('followers','following','mutual','not_following_back','followers_only')
 or p_search is null or p_search !~ '^[a-zA-Z0-9._]{0,30}$'
 or p_order is null or p_order not in ('asc','desc') or p_limit is null or p_limit not between 1 and 1000
 or p_offset is null or p_offset<0 or p_since<0 or p_since>253402300799
 or p_until<0 or p_until>253402300799
 or p_since>p_until then raise exception 'Invalid relationship filters' using errcode='22023'; end if;
 if not exists(select from public.instagram_snapshots where id=p_snapshot and owner_id=auth.uid()) then
  raise exception 'Snapshot not found' using errcode='P0002';
 end if;
 with grouped as (
  select username,bool_or(direction='follower') as f,bool_or(direction='following') as g,
   max(relationship_timestamp) filter(where direction='follower') as follower_timestamp,
   max(relationship_timestamp) filter(where direction='following') as following_timestamp
  from public.instagram_relationships where snapshot_id=p_snapshot and owner_id=auth.uid() group by username
 ), selected as (
  select username,p_category as category,follower_timestamp,following_timestamp,
   case when p_category in ('following','not_following_back') then following_timestamp
    else follower_timestamp end as relationship_timestamp
  from grouped where case p_category when 'followers' then f when 'following' then g
   when 'mutual' then f and g when 'not_following_back' then g and not f
   when 'followers_only' then f and not g end
 ), filtered as materialized (
  select * from selected where position(lower(p_search) in username)>0
   and (p_since is null or relationship_timestamp>=p_since)
   and (p_until is null or relationship_timestamp<=p_until)
 )
 select jsonb_build_object('total',(select count(*) from filtered),'records',coalesce((
  select jsonb_agg(to_jsonb(page)) from (
   select * from filtered order by
    case when p_order='asc' then username end collate "C" asc,
    case when p_order='desc' then username end collate "C" desc
   limit p_limit offset p_offset
  ) page
 ),'[]'::jsonb)) into v_result;
 return v_result;
end $$;

create function public.instagram_growth_page(p_workspace uuid,p_limit integer default 30,p_offset integer default 0)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare v_handle text; v_result jsonb;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_limit is null or p_limit not between 1 and 100 or p_offset is null or p_offset<0 then
  raise exception 'Invalid growth page' using errcode='22023';
 end if;
 select handle into v_handle from public.instagram_datasets where id=p_workspace and owner_id=auth.uid();
 if v_handle is null then raise exception 'Workspace not found' using errcode='P0002'; end if;
 with ordered as materialized (
  select s.*,lag(id) over w as previous_id,lag(export_date) over w as previous_date,
   lag(follower_count) over w as previous_followers
  from public.instagram_snapshots s where dataset_id=p_workspace and owner_id=auth.uid()
  window w as (order by export_date,id)
 ), page as (
  select * from ordered order by export_date,id limit p_limit offset p_offset
 ), points as (
  select p.id,p.dataset_id,p.export_date,p.uploaded_at,p.follower_count,p.following_count,p.mutual_count,
   p.parser_version,p.validation_status,p.warnings,
   jsonb_build_object('handle',v_handle) as instagram_datasets,
   case when p.previous_date<p.export_date then p.follower_count-p.previous_followers end as net_growth,
   case when p.previous_date<p.export_date and p.previous_followers>0
    then round(100.0*(p.follower_count-p.previous_followers)/p.previous_followers,2) end as follower_growth_percentage,
   case when p.previous_date<p.export_date then (
    select count(*) from public.instagram_relationships n
    where n.snapshot_id=p.id and n.owner_id=auth.uid() and n.direction='follower'
    and not exists(select from public.instagram_relationships o where o.snapshot_id=p.previous_id
     and o.owner_id=auth.uid() and o.direction='follower' and o.username=n.username)
   ) end as new_followers,
   case when p.previous_date<p.export_date then (
    select count(*) from public.instagram_relationships o
    where o.snapshot_id=p.previous_id and o.owner_id=auth.uid() and o.direction='follower'
    and not exists(select from public.instagram_relationships n where n.snapshot_id=p.id
     and n.owner_id=auth.uid() and n.direction='follower' and n.username=o.username)
   ) end as lost_followers
  from page p
 )
 select jsonb_build_object('total',(select count(*) from ordered),'offset',p_offset,'limit',p_limit,
  'points',coalesce((select jsonb_agg(to_jsonb(points) order by export_date,id) from points),'[]'::jsonb)) into v_result;
 return v_result;
end $$;
revoke all on function public.instagram_relationship_page(uuid,text,text,text,bigint,bigint,integer,integer) from public;
revoke all on function public.instagram_growth_page(uuid,integer,integer) from public;
grant execute on function public.instagram_relationship_page(uuid,text,text,text,bigint,bigint,integer,integer) to authenticated;
grant execute on function public.instagram_growth_page(uuid,integer,integer) to authenticated;
commit;
