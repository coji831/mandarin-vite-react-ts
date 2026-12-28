/**
 * @file features/session/utils/runSummaryStore.ts
 * @description The counts of the last finished run, kept on this device for Today's done screen (Epic 51).
 */
export type RunSummary = { reviewed: number; movedUp: number };

const keyOf = (userId: string) => `mandarin:run-summary:v1:${userId}`;

export function saveRunSummary(userId: string, summary: RunSummary): void {
  try {
    localStorage.setItem(
      keyOf(userId),
      JSON.stringify({ ...summary, date: new Date().toDateString() }),
    );
  } catch {
    // Storage unavailable: the done screen shows without the counts.
  }
}

/** Today's finished run, or null when none finished today on this device. */
export function readRunSummary(userId: string): RunSummary | null {
  try {
    const stored = JSON.parse(localStorage.getItem(keyOf(userId)) ?? "null") as
      (RunSummary & { date: string }) | null;
    if (!stored || stored.date !== new Date().toDateString()) return null;
    return { reviewed: stored.reviewed, movedUp: stored.movedUp };
  } catch {
    return null;
  }
}
