/**
 * @file features/today/utils/todayNote.ts
 * @description Chooses the one skipped-step note the plan view shows (Epic 52 / Story 52-7). A pure function so the
 *   precedence is tested without rendering. Carry failed wins; then the focus note (start skipped, `today-nofocus`);
 *   then the listening note (tone check skipped, `today-tone-reminder`). A learner with no recorded skip sees no note.
 */
import type { FirstRunState } from "@mandarin/shared-types";

export type TodayNote = "focus" | "listening";

export interface ResolveTodayNoteInput {
  /** The guest sample rating is still waiting for the account; that notice takes the slot. */
  carryFailed: boolean;
  /** The learner's skipped steps, or null when they could not be read (Today then shows no note). */
  firstRun: FirstRunState | null;
}

export function resolveTodayNote({
  carryFailed,
  firstRun,
}: ResolveTodayNoteInput): TodayNote | null {
  if (carryFailed || firstRun === null) return null;
  if (firstRun.startSkipped) return "focus";
  if (firstRun.toneCheckSkipped) return "listening";
  return null;
}
