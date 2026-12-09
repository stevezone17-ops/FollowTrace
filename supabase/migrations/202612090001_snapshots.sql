begin;
create table public.instagram_datasets (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 handle text not null check (handle ~ '^[a-z0-9._]{1,30}$'),
 unique(owner_id,handle),
 unique(id,owner_id)
);
create table public.instagram_snapshots (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 dataset_id uuid not null,
 export_date date not null check (export_date >= date '2010-01-01'),
 uploaded_at timestamptz not null default now(),
 fingerprint text not null check (fingerprint ~ '^[a-f0-9]{64}$'),
 parser_version text not null default '3.1',
 validation_status text not null check (validation_status in ('valid','warnings')),
 warnings jsonb not null default '[]'::jsonb check (jsonb_typeof(warnings)='array'),
 follower_count integer not null check(follower_count>=0),
 following_count integer not null check(following_count>=0),
 mutual_count integer not null check(mutual_count>=0),
 foreign key(dataset_id,owner_id) references public.instagram_datasets(id,owner_id) on delete cascade,
 unique(dataset_id,export_date,fingerprint),
 unique(id,owner_id)
);
create index snapshot_owner_date on public.instagram_snapshots(owner_id,dataset_id,export_date,id);
create table public.instagram_relationships (
 snapshot_id uuid not null,
 owner_id uuid not null,
 username text not null check(username ~ '^[a-z0-9._]{1,30}$'),
 direction text not null check(direction in ('follower','following')),
 relationship_timestamp bigint check(relationship_timestamp between 0 and 253402300799),
 primary key(snapshot_id,direction,username),
 foreign key(snapshot_id,owner_id) references public.instagram_snapshots(id,owner_id) on delete cascade
);
create index relationship_owner on public.instagram_relationships(owner_id,snapshot_id);
alter table public.instagram_datasets enable row level security;
alter table public.instagram_snapshots enable row level security;
alter table public.instagram_relationships enable row level security;
create policy datasets_read on public.instagram_datasets for select to authenticated using(owner_id=(select auth.uid()));
create policy snapshots_read on public.instagram_snapshots for select to authenticated using(owner_id=(select auth.uid()));
create policy relationships_read on public.instagram_relationships for select to authenticated using(owner_id=(select auth.uid()));
create policy snapshots_delete on public.instagram_snapshots for delete to authenticated using(owner_id=(select auth.uid()));
-- Snapshots are immutable. Inserts go through the atomic RPC. Updates are denied.
revoke all on public.instagram_datasets,public.instagram_snapshots,public.instagram_relationships from anon,authenticated;
grant select on public.instagram_datasets,public.instagram_snapshots,public.instagram_relationships to authenticated;
grant delete on public.instagram_snapshots to authenticated;
create function public.save_instagram_snapshot(
 p_handle text,p_date date,p_fingerprint text,p_records jsonb,p_warnings jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
 v_owner uuid := auth.uid();
 v_dataset uuid;
 v_snapshot uuid;
 v_followers integer;
 v_following integer;
 v_mutual integer;
begin
 if v_owner is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_date > current_date or p_date < date '2010-01-01'
    or jsonb_typeof(p_records) is distinct from 'array'
    or jsonb_array_length(p_records)>100000
    or jsonb_typeof(p_warnings) is distinct from 'array'
    or jsonb_array_length(p_warnings)>20 then
    raise exception 'Invalid snapshot input' using errcode='22023';
 end if;
 insert into public.instagram_datasets(owner_id,handle) values(v_owner,p_handle)
 on conflict(owner_id,handle) do update set handle=excluded.handle returning id into v_dataset;
 select count(*) filter(where direction='follower'),count(*) filter(where direction='following')
 into v_followers,v_following
 from jsonb_to_recordset(p_records) as r(username text,direction text,relationship_timestamp bigint);
 select count(*) into v_mutual from (
   select username from jsonb_to_recordset(p_records) as r(username text,direction text)
   group by username having count(distinct direction)=2
 ) m;
 insert into public.instagram_snapshots(owner_id,dataset_id,export_date,fingerprint,warnings,
   validation_status,follower_count,following_count,mutual_count)
 values(v_owner,v_dataset,p_date,p_fingerprint,p_warnings,
   case when jsonb_array_length(p_warnings)>0 then 'warnings' else 'valid' end,
   v_followers,v_following,v_mutual)
 returning id into v_snapshot;
 insert into public.instagram_relationships(snapshot_id,owner_id,username,direction,relationship_timestamp)
 select v_snapshot,v_owner,r.username,r.direction,r.relationship_timestamp
 from jsonb_to_recordset(p_records) as r(username text,direction text,relationship_timestamp bigint);
 return v_snapshot;
end $$;
revoke all on function public.save_instagram_snapshot(text,date,text,jsonb,jsonb) from public;
grant execute on function public.save_instagram_snapshot(text,date,text,jsonb,jsonb) to authenticated;
commit;
