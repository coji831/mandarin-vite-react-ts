/**
 * @file features/readers/constants/copy.ts
 * @description Readers-owned copy (Epic 54). Strings only; the readers feature keeps its own copy so it
 *   does not depend on the session feature's run copy.
 */

export const READERS_COPY = {
  audioUnavailable: "Audio is unavailable right now.",
} as const;
