/**
 * @file apps/backend/scripts/verify/kpi-volume-verdict.ts
 * @description Epic 48 / Story 48-6: the pure p95 verdict for the whole-log KPI volume gate (47-G2).
 *   No I/O and no database: it takes the measured run times and returns the summary and the exit code
 *   the release gate runner uses. `kpi-volume-harness.ts` times the runs; this module decides pass or
 *   fail, so the decision is unit-testable with fake timings.
 *
 *   The p95 is the nearest-rank value: `sorted[ceil(0.95 * runs) - 1]`. A p95 at or under the
 *   threshold passes (exit 0); over it fails (exit 1).
 */

/** Owner decision 2 (2026-12-22): p95 at or under 40 s at 10^6 rows. The index stays with epic 32. */
export const P95_THRESHOLD_MS = 40_000;

export interface VolumeGateVerdict {
  runs: number;
  minMs: number;
  medianMs: number;
  p95Ms: number;
  maxMs: number;
  thresholdMs: number;
  pass: boolean;
  exitCode: 0 | 1;
}

/** Zero-based nearest-rank index of the p95 in a sorted list of `runs` values. */
export function p95Index(runs: number): number {
  return Math.ceil(0.95 * runs) - 1;
}

/**
 * Summarise the timed runs and decide the gate. Throws when there are no runs or a run time is not a
 * finite, non-negative number, so a broken timer can never pass the gate silently.
 */
export function summarizeVolumeTimings(
  timingsMs: readonly number[],
  thresholdMs: number = P95_THRESHOLD_MS,
): VolumeGateVerdict {
  if (timingsMs.length === 0) {
    throw new Error("Failed to summarize KPI volume timings: no runs were timed");
  }
  if (timingsMs.some((ms) => !Number.isFinite(ms) || ms < 0)) {
    throw new Error("Failed to summarize KPI volume timings: a run time is not a finite number");
  }

  const sorted = [...timingsMs].sort((a, b) => a - b);
  const runs = sorted.length;
  const p95Ms = sorted[p95Index(runs)];
  const pass = p95Ms <= thresholdMs;

  return {
    runs,
    minMs: sorted[0],
    medianMs: sorted[Math.floor(runs / 2)],
    p95Ms,
    maxMs: sorted[runs - 1],
    thresholdMs,
    pass,
    exitCode: pass ? 0 : 1,
  };
}
