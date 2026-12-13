"""Synthetic local measurements; no production database or real records."""

import json
import subprocess
import time
import tracemalloc
from uuid import uuid4

from app.services.reports import relationship_rows, serialize_report

results = []
for count in (1000, 10000, 100000):
    records = [
        {
            "username": f"synthetic_{index:06d}",
            "direction": "follower",
            "relationship_timestamp": 1704067200,
        }
        for index in range(count)
    ]
    tracemalloc.start()
    started = time.perf_counter()
    selected = relationship_rows(records, "followers")
    csv, _ = serialize_report({"account_handle": "synthetic_benchmark"}, selected, "csv")
    elapsed = time.perf_counter() - started
    _, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    identifier, workspace = str(uuid4()), str(uuid4())
    statement = f"""
begin;
insert into public.instagram_datasets(id,owner_id,handle) values('{workspace}',
 '00000000-0000-0000-0000-000000000001','synthetic_benchmark');
insert into public.instagram_snapshots(id,owner_id,dataset_id,export_date,
 fingerprint,validation_status,
 follower_count,following_count,mutual_count) values('{identifier}',
 '00000000-0000-0000-0000-000000000001','{workspace}','2026-01-01',repeat('a',64),'valid',{count},0,0);
insert into public.instagram_relationships(snapshot_id,owner_id,username,direction,
 relationship_timestamp)
select '{identifier}','00000000-0000-0000-0000-000000000001',
 'synthetic_'||lpad(i::text,6,'0'),'follower',1704067200 from generate_series(0,{count - 1}) i;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select jsonb_build_object('page_bytes',
 octet_length(public.instagram_relationship_page('{identifier}')::text),
 'full_records_bytes',(select octet_length(jsonb_agg(jsonb_build_object('username',username,
 'direction',direction,'relationship_timestamp',relationship_timestamp))::text)
 from public.instagram_relationships where snapshot_id='{identifier}'));
rollback;
"""
    started = time.perf_counter()
    output = subprocess.run(
        [
            "docker",
            "exec",
            "-i",
            "followtrace-phase5-db",
            "psql",
            "-U",
            "postgres",
            "-qAt",
            "-v",
            "ON_ERROR_STOP=1",
        ],
        input=statement,
        text=True,
        check=True,
        capture_output=True,
    ).stdout
    database_seconds = time.perf_counter() - started
    sizes = json.loads(next(line for line in output.splitlines() if line.startswith("{")))
    results.append(
        {
            "records": count,
            "python_filter_and_csv_seconds": round(elapsed, 4),
            "python_peak_additional_mib": round(peak / 1024**2, 2),
            "csv_bytes": len(csv),
            "database_setup_query_and_rollback_seconds": round(database_seconds, 4),
            **sizes,
        }
    )
print(json.dumps(results, indent=2))
