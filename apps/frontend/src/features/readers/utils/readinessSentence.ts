/**
 * @file utils/readinessSentence.ts
 * @description The readiness diagnostic's one sentence (Epic 40 / Story 40-7).
 *
 * Pure: the sentence is built only from the measured signals of a loaded
 * pivot-status response. A null ratio has no sentence, so the caller shows the
 * Empty state and never a 0%.
 */
import type { PivotStatusResponse } from "../types/api";

/**
 * The one sentence for a loaded status, or null when there is no ratio to state.
 * The ratio is reveal taps over reader tokens opened (a fraction, 0 to 1).
 */
export function formatReadinessSentence(status: PivotStatusResponse): string | null {
  const ratio = status.readiness.dependencyRatio;
  if (ratio === null) return null;
  const percent = Math.round(ratio * 100);
  const clusters = status.readiness.homophoneClusters;
  const clusterNoun = clusters === 1 ? "homophone cluster" : "homophone clusters";
  return `Readiness: Pinyin reveals on ${percent}% of tokens opened and ${clusters} ${clusterNoun} in the last 7 days. Diagnostic only; it does not affect your pivot.`;
}
