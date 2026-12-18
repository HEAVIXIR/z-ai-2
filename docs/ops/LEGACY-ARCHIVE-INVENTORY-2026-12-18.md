# Legacy archive inventory — 2026-12-18

## Purpose
Run the repository's existing read-only legacy ZIP inventory against the current canonical Integration source state.

## Scope and controls
- The workflow downloads the public `HEAVIXIR/z` legacy archive repository into the GitHub Actions runner's temporary directory.
- The inventory script scans archive metadata and text only.
- It does not extract or execute legacy code.
- The workflow uploads a redacted text report as a short-retention CI artifact.
- No database, credentials, Production resource, or deployment is accessed by this inventory job.

## Source state
- Canonical Integration SHA at audit preparation: `0f2fd0ae457b3bed73256cb6ae5544741662bc72`.
- The inventory result is the artifact produced by the PR's `Legacy archive inventory (read-only)` job; this file is the durable record of its scope and controls.

## Completion
Pending the exact PR workflow run. The report's findings must be reviewed before this gate is marked complete.
