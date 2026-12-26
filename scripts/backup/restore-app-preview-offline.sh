#!/usr/bin/env bash
# Offline-only App Preview restore. No GitHub Actions or default B2 access.
set -euo pipefail
umask 077
set +x
if [[ $# -ne 7 ]]; then
  echo "Usage: bash scripts/backup/restore-app-preview-offline.sh <ciphertext.age> <manifest.json> <provenance.sigstore.json> <trusted_root.jsonl> <age-identity-file> <minisign-secret-key-file> <output-directory>" >&2
  exit 2
fi
CIPHERTEXT="$(realpath "$1")"
MANIFEST="$(realpath "$2")"
PROVENANCE_BUNDLE="$(realpath "$3")"
TRUSTED_ROOT="$(realpath "$4")"
AGE_IDENTITY_FILE="$(realpath "$5")"
MINISIGN_SECRET_KEY_FILE="$(realpath "$6")"
OUTPUT_DIR="$(realpath -m "$7")"
REPO_ROOT="$(git rev-parse --show-toplevel)"
test "${HEAVIX_RESTORE_TARGET:-}" = "disposable-postgresql-17"
test "${HEAVIX_ALLOW_DISPOSABLE_RESTORE:-}" = "1"
: "${DATABASE_URL:?Set DATABASE_URL to a fresh local disposable PostgreSQL 17 database.}"
: "${MIGRATION_NAME:?Set the exact approved Migration Gate v2 migration name.}"
: "${OPERATION:?Set RECONCILE_ALREADY_PRESENT or APPLY_ONE_PENDING.}"
for secret_file in "$AGE_IDENTITY_FILE" "$MINISIGN_SECRET_KEY_FILE"; do
  test -s "$secret_file"
  case "$secret_file" in "$REPO_ROOT"/*) echo "Private key files must remain outside the repository." >&2; exit 2 ;; esac
done
case "$OUTPUT_DIR" in "$REPO_ROOT"/*) echo "Restore attestation output must remain outside the repository." >&2; exit 2 ;; esac
python3 - "$DATABASE_URL" <<'PY'
import re, sys
from urllib.parse import urlparse, unquote
url = urlparse(sys.argv[1])
if url.scheme != "postgresql" or url.hostname not in {"localhost", "127.0.0.1", "::1"}:
    raise SystemExit("Refusing non-local restore target.")
if not re.fullmatch(r"heavix_restore_[a-z0-9_]+", unquote(url.path.lstrip("/"))):
    raise SystemExit("Restore database name must begin with heavix_restore_.")
PY
command -v psql >/dev/null
server_version_num="$(psql "$DATABASE_URL" -XAtqc 'SHOW server_version_num')"
[[ "$server_version_num" =~ ^17[0-9]{4}$ ]] || { echo "Restore target must be PostgreSQL 17." >&2; exit 2; }
test "$(age --version)" = "v1.4.0"
grep -q '^AGE-SECRET-KEY-PQ-1' "$AGE_IDENTITY_FILE"
command -v minisign >/dev/null
command -v jq >/dev/null
command -v gh >/dev/null
test -x "$REPO_ROOT/node_modules/.bin/prisma"
test -x "$REPO_ROOT/node_modules/.bin/tsx"
test -s "$PROVENANCE_BUNDLE"
test -s "$TRUSTED_ROOT"

verify_provenance() {
  local artifact="$1" result
  result="$(gh attestation verify "$artifact" \
    --repo HEAVIXIR/z-ai-2 \
    --bundle "$PROVENANCE_BUNDLE" \
    --custom-trusted-root "$TRUSTED_ROOT" \
    --signer-workflow "HEAVIXIR/z-ai-2/.github/workflows/app-preview-backup.yml" \
    --source-ref "refs/heads/integration/preview-readiness-workerd-2026-11-15" \
    --source-digest "$SOURCE_SHA" \
    --format json)"
  jq -e \
    'length > 0 and all(.[]; (.verificationResult.signature.certificate.sourceRepositoryIdentifier | tostring) == "1384356443")' \
    <<< "$result" >/dev/null
}
# Manifest values are used only as expected values for provenance verification;
# no decryption or database action occurs until both artifacts pass verification.
SOURCE_SHA="$(jq -er '.source_sha' "$MANIFEST")"
BACKUP_RUN_ID="$(jq -er '.backup_run_id' "$MANIFEST")"
[[ "$SOURCE_SHA" =~ ^[a-f0-9]{40}$ ]]
[[ "$BACKUP_RUN_ID" =~ ^[0-9]+$ ]]
test "$BACKUP_RUN_ID" = "$(jq -er '.workflow_run_id' "$MANIFEST")"
test "$SOURCE_SHA" = "$(git rev-parse HEAD)"
verify_provenance "$MANIFEST"
verify_provenance "$CIPHERTEXT"
OBJECT_KEY="$(jq -er '.backup.object_key' "$MANIFEST")"
EXPECTED_SHA="$(jq -er '.backup.sha256' "$MANIFEST")"
test "$(jq -er '.migration_name' "$MANIFEST")" = "$MIGRATION_NAME"
test "$(jq -er '.operation' "$MANIFEST")" = "$OPERATION"
EXPECTED_BYTES="$(jq -er '.backup.bytes' "$MANIFEST")"
test "$OBJECT_KEY" = "heavix-migration-backups/app-preview/runs/$BACKUP_RUN_ID/app-preview.ndjson.age"
[[ "$EXPECTED_SHA" =~ ^[a-f0-9]{64}$ ]]
[[ "$EXPECTED_BYTES" =~ ^[0-9]+$ ]] && test "$(stat -c '%s' "$CIPHERTEXT")" = "$EXPECTED_BYTES"
test "$(sha256sum "$CIPHERTEXT" | awk '{print $1}')" = "$EXPECTED_SHA"
test "$(jq -r '.backup.age_version' "$MANIFEST")" = "v1.4.0"
test "$(jq -r '.backup.post_quantum' "$MANIFEST")" = "true"
mkdir -p "$OUTPUT_DIR"
chmod 700 "$OUTPUT_DIR"
WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/heavix-offline-restore.XXXXXXXX")"
chmod 700 "$WORK_DIR"
cleanup() {
  if command -v shred >/dev/null 2>&1; then shred -u "$WORK_DIR/export.ndjson" 2>/dev/null || true; fi
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT
age -d -i "$AGE_IDENTITY_FILE" -o "$WORK_DIR/export.ndjson" "$CIPHERTEXT"
validation_json="$(OPERATION="$OPERATION" MIGRATION_NAME="$MIGRATION_NAME" SOURCE_SHA="$SOURCE_SHA" GITHUB_SHA="$(git rev-parse HEAD)" GITHUB_REF="refs/heads/integration/preview-readiness-workerd-2026-11-15" CONFIRMATION="HEAVIX APP PREVIEW $OPERATION $MIGRATION_NAME" node scripts/ops/validate-app-preview-migration-gate.mjs --json)"
PRE_HISTORY="$(jq -er '.preHistory | join(",")' <<< "$validation_json")"
RESTORE_HISTORY="$(jq -er '.restoreHistory | join(",")' <<< "$validation_json")"
EXPORT_PLAN_ID="$(jq -er '.exportPlanId' <<< "$validation_json")"
test "$PRE_HISTORY" = "$(jq -er '.restore.source_pre_migration_history | join(",")' "$MANIFEST")"
test "$RESTORE_HISTORY" = "$(jq -er '.restore.schema_migration_history | join(",")' "$MANIFEST")"
test "$EXPORT_PLAN_ID" = "$(jq -er '.export.plan_id' "$MANIFEST")"
export HEAVIX_SOURCE_PRE_HISTORY_CSV="$PRE_HISTORY"
export HEAVIX_RESTORE_HISTORY_CSV="$RESTORE_HISTORY"
export HEAVIX_EXPORT_PLAN_ID="$EXPORT_PLAN_ID"
mkdir -p "$WORK_DIR/prisma/migrations"
cp prisma/schema.prisma "$WORK_DIR/prisma/schema.prisma"
cp prisma/migrations/migration_lock.toml "$WORK_DIR/prisma/migrations/migration_lock.toml"
IFS=',' read -r -a migration_names <<< "$RESTORE_HISTORY"
for migration_name in "${migration_names[@]}"; do
  test -f "prisma/migrations/$migration_name/migration.sql"
  cp -a "prisma/migrations/$migration_name" "$WORK_DIR/prisma/migrations/"
done
"$REPO_ROOT/node_modules/.bin/prisma" migrate deploy --schema="$WORK_DIR/prisma/schema.prisma"
"$REPO_ROOT/node_modules/.bin/tsx" scripts/backup/restore-app-preview-offline.ts "$MANIFEST" "$CIPHERTEXT" "$WORK_DIR/export.ndjson" "$OUTPUT_DIR/restore-attestation.json"
minisign -S -s "$MINISIGN_SECRET_KEY_FILE" -m "$OUTPUT_DIR/restore-attestation.json" -x "$OUTPUT_DIR/restore-attestation.json.minisig"
if [[ "${HEAVIX_UPLOAD_RESTORE_ATTESTATION:-0}" == "1" ]]; then
  : "${AWS_ACCESS_KEY_ID:?Use the separate offline-held B2 attestation upload key.}"
  : "${AWS_SECRET_ACCESS_KEY:?Use the separate offline-held B2 attestation upload key.}"
  command -v aws >/dev/null
  export AWS_DEFAULT_REGION=us-east-005 AWS_EC2_METADATA_DISABLED=true
  prefix="heavix-migration-backups/app-preview/runs/$(jq -r '.backup_run_id' "$MANIFEST")"
  aws --endpoint-url https://s3.us-east-005.backblazeb2.com s3api put-object --bucket heavix-db-backups --key "$prefix/restore-attestation.json" --body "$OUTPUT_DIR/restore-attestation.json" >/dev/null
  aws --endpoint-url https://s3.us-east-005.backblazeb2.com s3api put-object --bucket heavix-db-backups --key "$prefix/restore-attestation.json.minisig" --body "$OUTPUT_DIR/restore-attestation.json.minisig" >/dev/null
fi
test -s "$OUTPUT_DIR/restore-attestation.json"
test -s "$OUTPUT_DIR/restore-attestation.json.minisig"
echo "PASS: offline restore and signed attestation complete."
