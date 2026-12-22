/**
 * @file apps/backend/src/modules/assistant/types/nudge-preference.ts
 * @description The nudge preference store contract and the IANA timezone check (Epic 46 / Story 46-1). A missing row
 *   means opted out with no timezone. Guests never have a row (BM L1).
 */
import type { NudgePreference } from "@mandarin/shared-types";

/** The longest timezone string accepted at the boundary (the longest IANA names are under 40 characters). */
export const NUDGE_TIME_ZONE_MAX_LENGTH = 64;

/** The change a learner makes. `timeZone: undefined` keeps the stored zone; `null` clears it. */
export interface NudgePreferenceChange {
  optedIn: boolean;
  timeZone?: string | null;
}

/** Persistence seam for `NudgePreference` rows. Services depend on this interface, never on Prisma. */
export interface NudgePreferenceStore {
  /** The stored preference, or null when the learner has no row. */
  find(userId: string): Promise<NudgePreference | null>;
  /** Creates or updates the learner's row and returns what is now stored. */
  upsert(userId: string, change: NudgePreferenceChange): Promise<NudgePreference>;
}

/** The preference of a learner with no row: opted out, no timezone. */
export const DEFAULT_NUDGE_PREFERENCE: NudgePreference = { optedIn: false, timeZone: null };

const IANA_SHAPE = /^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/;

/** True when `value` is an IANA timezone name the runtime's Intl database resolves (for example `Asia/Tokyo`). */
export function isValidIanaTimeZone(value: string): boolean {
  if (value.length === 0 || value.length > NUDGE_TIME_ZONE_MAX_LENGTH || !IANA_SHAPE.test(value)) {
    return false;
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
