/**
 * @file apps/backend/src/modules/preferences/types/focus-preference.ts
 * @description Focus values and the store seam (Epic 51 / Story 51-1). A signed-in learner's focus is a user column;
 *   a guest keeps it in local storage on the client and sends nothing.
 */
import type { Focus } from "@mandarin/shared-types";

export const FOCUS_VALUES: readonly Focus[] = ["everyday", "hsk"];

/** What a null column, or a value this build does not know, reads as. */
export const DEFAULT_FOCUS: Focus = "everyday";

export function isFocus(value: unknown): value is Focus {
  return FOCUS_VALUES.includes(value as Focus);
}

export interface FocusStore {
  /** The stored column value; null when nothing is stored. */
  find(userId: string): Promise<string | null>;
  save(userId: string, focus: Focus): Promise<void>;
}
