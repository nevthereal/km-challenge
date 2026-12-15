#!/usr/bin/env bash
# Disposable Postgres and local OAuth session. No real Google credentials or club data.
set -euo pipefail
tmp=$(mktemp -d)
cleanup() {
  if [[ -n "${pid:-}" ]]; then kill "$pid" 2>/dev/null || true; fi
  pg_ctl -D "$tmp/db" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$tmp"
}
trap cleanup EXIT
export BETTER_AUTH_URL=http://localhost:5198
export BETTER_AUTH_SECRET=$(openssl rand -hex 32)
export GOOGLE_CLIENT_ID=test GOOGLE_CLIENT_SECRET=test
export DATABASE_URL=postgresql://localhost:56382/postgres
initdb -D "$tmp/db" -A trust -E UTF8 >/dev/null
pg_ctl -D "$tmp/db" -o "-p 56382 -k $tmp -h localhost" -l "$tmp/postgres.log" start
bun run push >"$tmp/schema.log"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
insert into "user" values ('me','Me','me@example.test',true,null,now(),now(),'U17','M',false),('rival','Other','other@example.test',true,null,now(),now(),'U19','F',false);
insert into session values ('s',now()+interval '1 day','fixture',now(),now(),null,null,'me');
insert into club values ('club','Test');
insert into club_member(id,user_id,club_id) values ('m','me','club');
insert into challenge values ('c','Race',now()-interval '3 days',now()+interval '4 days','club');
insert into challenge_member(id,user_id,challenge_id) values ('m','me','c');
insert into discipline(id,name,challenge_id,factor) values ('row','Row','c',2),('bike','Bike','c',1);
insert into entry(id,discipline_id,challenge_id,user_id,date,amount,created_at) values ('other','row','c','rival',current_date,15,now());
SQL
# Production Kit enforces form origin checks that the dev server skips.
bun run build >"$tmp/build.log" 2>&1 || { tail -40 "$tmp/build.log"; exit 1; }
PORT=5198 ORIGIN="$BETTER_AUTH_URL" bun ./build >"$tmp/server.log" 2>&1 &
pid=$!
for i in {1..60}; do
  kill -0 "$pid" || { cat "$tmp/server.log"; exit 1; }
  if curl -fs "$BETTER_AUTH_URL/.well-known/oauth-authorization-server/api/auth" >/dev/null; then break; fi
  sleep 1
done
node --experimental-strip-types tests/mcp/session.mjs
node --experimental-strip-types tests/mcp/session.mjs challenge:read
node --experimental-strip-types tests/mcp/session.mjs "challenge:read entries:write offline_access" claude
