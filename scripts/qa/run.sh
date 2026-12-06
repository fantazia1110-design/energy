#!/usr/bin/env bash
# Local visual QA: embedded Postgres (npm i @embedded-postgres/linux-x64 in a temp dir, or any Postgres on :55432),
# demo data, Next dev server, then your command. Example:
#   bash scripts/qa/run.sh node scripts/qa/shots.mjs /tmp/before 0 41
# Env: PGBIN (dir with initdb/pg_ctl), PGDATA (default /tmp/bravo-qa-pgdata), CHROME_PATH
set -e
PGBIN=${PGBIN:?set PGBIN to a Postgres bin dir}; PGDATA=${PGDATA:-/tmp/bravo-qa-pgdata}
if [ ! -d "$PGDATA" ]; then
  "$PGBIN/initdb" -D "$PGDATA" -U postgres --auth=trust -E UTF8 >/dev/null
fi
"$PGBIN/pg_ctl" -D "$PGDATA" -o "-p 55432 -k /tmp" -l /tmp/bravo-qa-pg.log -w start >/dev/null
export PGHOST=127.0.0.1 PGPORT=55432 PGUSER=postgres
if ! psql -d app_db -c 'select 1' >/dev/null 2>&1; then
  psql -q -c 'create database app_db'
  psql -q -d app_db -f desktop-resources/db/schema.sql >/dev/null 2>&1 || true
  DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/app_db node scripts/migrate.mjs >/dev/null
  DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/app_db node scripts/seed-demo-data.mjs >/dev/null
fi
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/app_db
(npx next dev --turbopack -p 3100 >/tmp/bravo-qa-dev.log 2>&1 &)
for i in $(seq 1 60); do sleep 1; grep -q Ready /tmp/bravo-qa-dev.log && break; done
curl -s -o /dev/null -m 60 http://localhost:3100/api/health || true
"$@" || RC=$?
pkill -f "next dev" || true; pkill -f next-server || true
"$PGBIN/pg_ctl" -D "$PGDATA" -m fast stop >/dev/null
exit ${RC:-0}
