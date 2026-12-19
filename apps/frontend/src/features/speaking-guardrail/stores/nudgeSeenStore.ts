/**
 * @file stores/nudgeSeenStore.ts
 * @description Remembers, per ISO week, that the below-pace nudge was already
 * shown on this device (Epic 37 Story 37-5), so it appears once per week.
 * Storage failures are swallowed: an unreadable store shows the nudge again,
 * which is the safe direction.
 */
const KEY_PREFIX = "speaking-below-pace-seen:";

export function hasSeenBelowPaceNudge(isoWeekKey: string): boolean {
  try {
    return window.localStorage.getItem(KEY_PREFIX + isoWeekKey) === "1";
  } catch {
    return false;
  }
}

export function markBelowPaceNudgeSeen(isoWeekKey: string): void {
  try {
    window.localStorage.setItem(KEY_PREFIX + isoWeekKey, "1");
  } catch {
    // Storage unavailable (private mode / quota): nothing to remember.
  }
}
