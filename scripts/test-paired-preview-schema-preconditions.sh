#!/usr/bin/env bash
set -euo pipefail
: "${PGPASSWORD:=postgres}"
export PGPASSWORD
DB="heavix_preview_schema_gate_test"
POST_DB="heavix_preview_schema_poststate_gate_test"
cleanup() {
  psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$DB\" WITH (FORCE)" >/dev/null
  psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$POST_DB\" WITH (FORCE)" >/dev/null
}
trap cleanup EXIT
psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$DB\" WITH (FORCE)" >/dev/null
psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$POST_DB\" WITH (FORCE)" >/dev/null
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

psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$POST_DB\"" >/dev/null
psql -h localhost -U postgres -d "$POST_DB" -v ON_ERROR_STOP=1 -f tests/fixtures/paired-preview-app-schema-postconditions.sql >/dev/null
post_query_file="ops-verification/evidence/paired-preview-app-schema-postconditions.sql"
post_expected="true|true|true|true|true|true|true|true|true|true|true|true|true|true|true|true"
post_actual="$(psql -h localhost -U postgres -d "$POST_DB" -XAtq -v ON_ERROR_STOP=1 -f "$post_query_file")"
test "$post_actual" = "$post_expected"
test "$(awk -F'|' '{print NF}' <<<"$post_actual")" -eq 16
echo "PASS: PostgreSQL post-state fixture returns exactly 16 independently delimited true predicates."
psql -h localhost -U postgres -d "$POST_DB" -v ON_ERROR_STOP=1 -c 'ALTER TABLE "Company" DROP COLUMN "businessType"' >/dev/null
post_actual="$(psql -h localhost -U postgres -d "$POST_DB" -XAtq -v ON_ERROR_STOP=1 -f "$post_query_file")"
post_expected_negative="true|true|true|false|true|true|true|true|true|true|true|true|true|true|true|true"
test "$post_actual" = "$post_expected_negative"
test "$(awk -F'|' '{print NF}' <<<"$post_actual")" -eq 16
echo "PASS: PostgreSQL post-state negative fixture detects missing Company.businessType without changing field count."
