#!/usr/bin/env bash
# Recreate a throwaway database, load the Supabase shim, then apply every migration + seed.
# Usage: DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres tests/db/reset-db.sh
set -euo pipefail
ADMIN_URL="${DATABASE_ADMIN_URL:-postgres://postgres:postgres@localhost:5432/postgres}"
DB_NAME="${TEST_DB_NAME:-settlemate_test}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -q -c "drop database if exists $DB_NAME with (force);" -c "create database $DB_NAME;"
DB_URL="${ADMIN_URL%/*}/$DB_NAME"
psql "$DB_URL" -v ON_ERROR_STOP=1 -q -f "$ROOT/tests/db/supabase-shim.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do
  psql "$DB_URL" -v ON_ERROR_STOP=1 -q -f "$f"
done
psql "$DB_URL" -v ON_ERROR_STOP=1 -q -f "$ROOT/supabase/seed.sql"
echo "Test database ready: $DB_URL"
