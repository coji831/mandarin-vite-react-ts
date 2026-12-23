/**
 * @file apps/backend/scripts/__tests__/kpi-volume-verdict.test.ts
 * @description Epic 48 / Story 48-6: the release gate runner's exit code. Fake timer results only, no
 *   database. Covers pass (exit 0), fail (exit 1), the at-or-under boundary, the nearest-rank p95 for 30
 *   runs, and the refusals for an empty or non-finite timing list.
 */
import { describe, it, expect } from "vitest";
import {
  P95_THRESHOLD_MS,
  p95Index,
  summarizeVolumeTimings,
} from "../verify/kpi-volume-verdict.js";

const RUNS = 30;
const FAST_MS = 1_000;

/** `count` copies of `value`, followed by `RUNS - count` copies of `FAST_MS`. */
function runsWith(count: number, value: number): number[] {
  return [
    ...Array.from({ length: count }, () => value),
    ...Array.from({ length: RUNS - count }, () => FAST_MS),
  ];
}

describe("KPI volume gate runner verdict (Epic 48 / Story 48-6)", () => {
  it("uses the 40 s owner threshold", () => {
    expect(P95_THRESHOLD_MS).toBe(40_000);
  });

  it("takes the nearest-rank p95 index for 30 runs (the 29th smallest)", () => {
    expect(p95Index(RUNS)).toBe(28);
    expect(p95Index(1)).toBe(0);
  });

  it("passes with exit code 0 when every run is well under the threshold", () => {
    const verdict = summarizeVolumeTimings(Array.from({ length: RUNS }, () => FAST_MS));

    expect(verdict).toMatchObject({
      runs: RUNS,
      minMs: FAST_MS,
      medianMs: FAST_MS,
      p95Ms: FAST_MS,
      maxMs: FAST_MS,
      pass: true,
      exitCode: 0,
    });
  });

  it("passes at exactly the threshold (at or under)", () => {
    const verdict = summarizeVolumeTimings(runsWith(2, P95_THRESHOLD_MS));

    expect(verdict.p95Ms).toBe(P95_THRESHOLD_MS);
    expect(verdict.pass).toBe(true);
    expect(verdict.exitCode).toBe(0);
  });

  it("tolerates one slow run in 30, since the p95 is the 29th smallest", () => {
    const verdict = summarizeVolumeTimings(runsWith(1, 60_000));

    expect(verdict.maxMs).toBe(60_000);
    expect(verdict.p95Ms).toBe(FAST_MS);
    expect(verdict.exitCode).toBe(0);
  });

  it("fails with exit code 1 when the p95 is over the threshold", () => {
    const verdict = summarizeVolumeTimings(runsWith(2, P95_THRESHOLD_MS + 1));

    expect(verdict.p95Ms).toBe(P95_THRESHOLD_MS + 1);
    expect(verdict.pass).toBe(false);
    expect(verdict.exitCode).toBe(1);
  });

  it("reads the p95 from unsorted input", () => {
    const shuffled = [...runsWith(3, 50_000)].reverse();
    const verdict = summarizeVolumeTimings(shuffled);

    expect(verdict.p95Ms).toBe(50_000);
    expect(verdict.exitCode).toBe(1);
  });

  it("honours a stated threshold", () => {
    const timings = Array.from({ length: RUNS }, () => 1_500);

    expect(summarizeVolumeTimings(timings, 1_000).exitCode).toBe(1);
    expect(summarizeVolumeTimings(timings, 2_000).exitCode).toBe(0);
  });

  it("refuses an empty timing list rather than passing", () => {
    expect(() => summarizeVolumeTimings([])).toThrow(
      "Failed to summarize KPI volume timings: no runs were timed",
    );
  });

  it("refuses a timing that is not a finite non-negative number", () => {
    const message = "Failed to summarize KPI volume timings: a run time is not a finite number";
    expect(() => summarizeVolumeTimings([1_000, Number.NaN])).toThrow(message);
    expect(() => summarizeVolumeTimings([1_000, Number.POSITIVE_INFINITY])).toThrow(message);
    expect(() => summarizeVolumeTimings([1_000, -1])).toThrow(message);
  });
});
