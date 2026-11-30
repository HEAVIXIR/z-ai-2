/**
 * HomepageStageTimer — lightweight wall-time stage tracker for the homepage
 * server component.
 *
 * The existing `withHomepageQueryDiagnostics` wrapper measures individual
 * query durations, but the homepage also spends CPU time in data
 * transformation (mapping rows to component props, selecting verified
 * listings, merging sections) and in React server-component rendering.
 * This module fills that gap by recording timestamps at the boundaries
 * between the homepage's query batches and transformation stages, then
 * emitting a single structured log per request.
 *
 * ## Privacy
 * Only stage labels (validated against a safe pattern) and integer
 * millisecond durations are emitted. No SQL, query parameters, row data,
 * user data, connection strings, or raw errors are logged.
 *
 * ## Gating
 * Emission defaults to ON so Preview telemetry captures every request.
 * Set `HEAVIX_HOMEPAGE_STAGE_DIAGNOSTICS=off` to suppress (e.g. in
 * production or during local development).
 *
 * ## Additive
 * This module performs no I/O, no DB access, and no behavior change.
 * It only records wall-time timestamps and emits a structured log line.
 */

const SAFE_STAGE_NAME = /^[a-z][a-z0-9-]{0,31}$/;

/**
 * Read the enable flag dynamically so tests (and runtime config changes)
 * take effect without a module reload. The env lookup is O(1) and only
 * called on mark/emit, so the overhead is negligible.
 */
function isEnabled(): boolean {
  return process.env.HEAVIX_HOMEPAGE_STAGE_DIAGNOSTICS !== "off";
}

type StageMark = { stage: string; at: number };

/**
 * Returns a fresh stage timer. Call `mark(stage)` at each stage boundary
 * and `emit()` once at the end of the component (before the return).
 *
 * Durations are computed as the gap between consecutive marks:
 *   start → mark("batch1")     = batch-1 duration
 *   batch1 → mark("transform1") = transform-1 duration
 *   transform1 → mark("batch2") = batch-2 duration
 *   batch2 → mark("transform2") = transform-2 duration
 *
 * `totalComponentMs` is measured from construction to `emit()`. The
 * React render/serialization stage (which happens after the component
 * returns) is NOT included — it can be derived as
 * `cloudflareRequestDurationMs - totalComponentMs` from Observability.
 */
export class HomepageStageTimer {
  private readonly startedAt: number;
  private readonly marks: StageMark[] = [];

  constructor() {
    this.startedAt = Date.now();
  }

  /** Record a stage boundary. Silently ignored if disabled or invalid. */
  mark(stage: string): void {
    if (!isEnabled()) return;
    if (typeof stage !== "string" || !SAFE_STAGE_NAME.test(stage)) return;
    this.marks.push({ stage, at: Date.now() });
  }

  /**
   * Emit a single structured log line with all stage durations.
   * Call this once, immediately before the component's return statement.
   */
  emit(): void {
    if (!isEnabled() || this.marks.length === 0) return;
    const totalComponentMs = Date.now() - this.startedAt;

    // Compute the duration of each stage as the gap from the previous mark
    // (or from construction for the first mark).
    const stages: Record<string, number> = {};
    let prev = this.startedAt;
    for (const { stage, at } of this.marks) {
      stages[stage] = at - prev;
      prev = at;
    }

    // Bounded output: only integer durations and safe stage names.
    // Never include row counts, SQL, user data, or raw errors.
    console.log("[homepage-stage-timing]", {
      totalComponentMs,
      stages,
      markCount: this.marks.length,
    });
  }
}

/**
 * No-op singleton used when diagnostics are disabled. Avoids allocating
 * an array or calling Date.now() on every request when the feature is off.
 */
export const disabledStageTimer: Pick<HomepageStageTimer, "mark" | "emit"> = {
  mark: () => {},
  emit: () => {},
};

/**
 * Factory that returns an active timer when enabled, or the no-op
 * singleton when disabled. Use this to avoid unnecessary allocations
 * in hot paths.
 */
export function createHomepageStageTimer(): Pick<HomepageStageTimer, "mark" | "emit"> {
  return isEnabled() ? new HomepageStageTimer() : disabledStageTimer;
}
