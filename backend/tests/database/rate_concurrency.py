"""Run only against the disposable bootstrap database, never live Supabase."""

import argparse
import json
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--container")
parser.add_argument("--allow-disposable-reset", action="store_true", required=True)
args = parser.parse_args()
command = (["docker", "exec", "-i", args.container] if args.container else []) + [
    "psql",
    "-U",
    "postgres",
    "-qAt",
    "-v",
    "ON_ERROR_STOP=1",
]


def sql(statement):
    return subprocess.run(
        command, input=statement, text=True, check=True, capture_output=True
    ).stdout


sql("truncate public.api_rate_windows;")
server_epoch = float(sql("select extract(epoch from statement_timestamp());").strip())
remaining = 60 - server_epoch % 60
if remaining < 10:
    time.sleep(remaining + 0.1)


def consume(_):
    output = sql(
        "begin; set local role authenticated; "
        "select set_config('request.jwt.claim.sub',"
        "'00000000-0000-0000-0000-000000000001',true); "
        "select public.consume_api_rate_limit('reports'); commit;"
    )
    return json.loads(next(line for line in output.splitlines() if line.startswith("{")))


with ThreadPoolExecutor(max_workers=12) as pool:
    results = list(pool.map(consume, range(12)))
allowed = sum(result["allowed"] for result in results)
assert allowed == 5, f"Concurrent requests exceeded the shared budget: {allowed}"
sql("truncate public.api_rate_windows;")
print("Concurrent rate limit: 5 allowed, 7 rejected across 12 database connections")
