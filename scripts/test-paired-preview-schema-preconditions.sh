#!/usr/bin/env bash
set -euo pipefail
: "${PGPASSWORD:=postgres}"
export PGPASSWORD
DB="heavix_preview_schema_gate_test"
cleanup() { psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$DB\" WITH (FORCE)" >/dev/null; }
trap cleanup EXIT
psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$DB\" WITH (FORCE)" >/dev/null
psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$DB\"" >/dev/null
psql -h localhost -U postgres -d "$DB" -v ON_ERROR_STOP=1 -f tests/fixtures/paired-preview-app-schema-preconditions.sql >/dev/null
query_file="ops-verification/evidence/paired-preview-app-schema-preconditions.sql"
expected="true|true|true|true|true|true|true|true|true|true|true|true|true|true|true|true"
actual="$(psql -h localhost -U postgres -d "$DB" -XAtq -v ON_ERROR_STOP=1 -f "$query_file")"
test "$actual" = "$expected"
test "$(awk -F'|' '{print NF}' <<<"$actual")" -eq 16
echo "PASS: PostgreSQL fixture returns exactly 16 independently delimited true predicates."
psql -h localhost -U postgres -d "$DB" -v ON_ERROR_STOP=1 -c 'ALTER TABLE "HeroConfig" DROP COLUMN "activeTemplate"' >/dev/null
actual="$(psql -h localhost -U postgres -d "$DB" -XAtq -v ON_ERROR_STOP=1 -f "$query_file")"
expected_negative="true|false|true|true|true|true|true|true|true|true|true|true|true|true|true|true"
test "$actual" = "$expected_negative"
test "$(awk -F'|' '{print NF}' <<<"$actual")" -eq 16
echo "PASS: PostgreSQL negative fixture detects a missing HeroConfig.activeTemplate column without changing field count."
