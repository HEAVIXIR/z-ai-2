#!/usr/bin/env python3
"""Focused regression tests for the read-only legacy archive scanner."""
from __future__ import annotations

import importlib.util
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "audit_legacy_archives", ROOT / "scripts" / "audit-legacy-archives.py"
)
assert SPEC and SPEC.loader
scanner = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(scanner)


class LegacyArchiveScannerTests(unittest.TestCase):
    def test_database_files_anywhere_and_nested_archives_are_flagged(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            archive = Path(temp_dir) / "fixture.zip"
            with zipfile.ZipFile(archive, "w") as zf:
                zf.writestr("upload/custom-20260921-024013.db", b"opaque database bytes")
                zf.writestr("upload/nested/patches.zip", b"opaque nested archive bytes")
                zf.writestr("db/backups/snapshot.sqlite3", b"opaque database bytes")
                zf.writestr("prisma/migrations/20260101_init/migration.sql", "CREATE TABLE example (id INT);")

            findings = []
            result = scanner.inspect_archive(archive, [], findings)
            sensitive_paths = {
                item["path"] for item in findings if item["kind"] == "sensitive-path-review"
            }
            nested_archives = {
                item["path"] for item in findings if item["kind"] == "nested-archive-review"
            }

            self.assertTrue(result["valid_zip"])
            self.assertEqual(result["sensitive_path_candidates"], 2)
            self.assertEqual(result["nested_archive_candidates"], 1)
            self.assertIn("upload/custom-20260921-024013.db", sensitive_paths)
            self.assertIn("db/backups/snapshot.sqlite3", sensitive_paths)
            self.assertIn("upload/nested/patches.zip", nested_archives)
            self.assertNotIn("prisma/migrations/20260101_init/migration.sql", sensitive_paths)

    def test_env_and_private_key_paths_remain_sensitive(self):
        self.assertTrue(scanner.RISKY_PATH.search(".env"))
        self.assertTrue(scanner.RISKY_PATH.search("config/production-private-key.pem"))


if __name__ == "__main__":
    unittest.main()
