/**
 * @file apps/backend/src/modules/session-run/types/session-run.ts
 * @description The saved daily run's position and the store seam (Epic 51 / Story 51-9). One row per signed-in learner.
 *   The steps a saved run can rest on are the run's own steps, except `summary`: a finished run deletes its row.
 */
import type { SessionRunSnapshot, SessionRunUpdate } from "@mandarin/shared-types";

/** The run steps a position can be saved on. `summary` is not a resting place: finishing deletes the row. */
export const SAVEABLE_RUN_STEPS: readonly string[] = [
  "front",
  "answer",
  "miss",
  "read",
  "readRated",
  "write",
  "writeResult",
  "sentence",
  "newWord",
  "newAnswer",
];

/** Largest item index a saved position may hold; a run has a short fixed batch, so this bounds bad input. */
export const MAX_SAVED_ITEM_INDEX = 999;

export function isSaveableStep(value: unknown): value is string {
  return typeof value === "string" && SAVEABLE_RUN_STEPS.includes(value);
}

export function isItemIndex(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= MAX_SAVED_ITEM_INDEX
  );
}

export interface SessionRunStore {
  /** The learner's saved position, or null when no run is saved. */
  find(userId: string): Promise<SessionRunSnapshot | null>;
  /** Creates or replaces the learner's saved position and returns it as stored. */
  upsert(userId: string, update: SessionRunUpdate): Promise<SessionRunSnapshot>;
  /** Deletes the learner's saved position; a missing row is not an error. */
  remove(userId: string): Promise<void>;
}
