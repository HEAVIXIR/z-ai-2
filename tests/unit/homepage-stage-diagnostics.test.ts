import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { HomepageStageTimer, createHomepageStageTimer } from "@/lib/homepage-stage-diagnostics";

describe("HomepageStageTimer", () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    // Ensure diagnostics are enabled for these tests.
    vi.stubEnv("HEAVIX_HOMEPAGE_STAGE_DIAGNOSTICS", "on");
  });

  afterEach(() => {
    logSpy.mockRestore();
    vi.unstubAllEnvs();
  });

  it("records stage durations between consecutive marks", () => {
    const timer = new HomepageStageTimer();
    timer.mark("batch1");
    timer.mark("transform1");
    timer.mark("batch2");
    timer.mark("transform2");
    timer.emit();

    expect(logSpy).toHaveBeenCalledTimes(1);
    const [label, payload] = logSpy.mock.calls[0];
    expect(label).toBe("[homepage-stage-timing]");
    expect(payload).toMatchObject({
      totalComponentMs: expect.any(Number),
      markCount: 4,
      stages: {
        batch1: expect.any(Number),
        transform1: expect.any(Number),
        batch2: expect.any(Number),
        transform2: expect.any(Number),
      },
    });
    // totalComponentMs should be >= the sum of stage durations (it includes
    // the time from the last mark to emit()).
    const stageSum =
      payload.stages.batch1 +
      payload.stages.transform1 +
      payload.stages.batch2 +
      payload.stages.transform2;
    expect(payload.totalComponentMs).toBeGreaterThanOrEqual(stageSum);
  });

  it("emits nothing when no marks were recorded", () => {
    const timer = new HomepageStageTimer();
    timer.emit();
    expect(logSpy).not.toHaveBeenCalled();
  });

  it("rejects invalid stage names silently", () => {
    const timer = new HomepageStageTimer();
    timer.mark("batch1");
    // Invalid: uppercase, spaces, special chars, too long
    timer.mark("Batch1");
    timer.mark("batch 1");
    timer.mark("batch-1!");
    timer.mark("a".repeat(40));
    timer.emit();

    expect(logSpy).toHaveBeenCalledTimes(1);
    const payload = logSpy.mock.calls[0][1];
    expect(payload.markCount).toBe(1);
    expect(payload.stages).toHaveProperty("batch1");
    expect(payload.stages).not.toHaveProperty("Batch1");
  });

  it("does not emit user data, SQL, or row counts", () => {
    const timer = new HomepageStageTimer();
    timer.mark("batch1");
    timer.emit();

    const payload = JSON.stringify(logSpy.mock.calls[0][1]);
    // Only timing data and safe labels should appear.
    expect(payload).toMatch(/totalComponentMs|stages|markCount|batch1/);
    // No sensitive patterns.
    expect(payload).not.toMatch(/password|secret|token|sql|query.*param|url|connection/i);
  });
});

describe("createHomepageStageTimer", () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
    vi.unstubAllEnvs();
  });

  it("returns an active timer when enabled", () => {
    vi.stubEnv("HEAVIX_HOMEPAGE_STAGE_DIAGNOSTICS", "on");
    const timer = createHomepageStageTimer();
    timer.mark("batch1");
    timer.emit();
    expect(logSpy).toHaveBeenCalledTimes(1);
  });

  it("returns a no-op timer when disabled", () => {
    vi.stubEnv("HEAVIX_HOMEPAGE_STAGE_DIAGNOSTICS", "off");
    const timer = createHomepageStageTimer();
    timer.mark("batch1");
    timer.emit();
    expect(logSpy).not.toHaveBeenCalled();
  });
});
