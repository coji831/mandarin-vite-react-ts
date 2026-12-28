/**
 * @file features/first-visit/types.ts
 * @description Types of the guest sample (Epic 52 / Story 52-5). The record lives in local storage, one per device.
 */
import type { Rating } from "../review/types";

/** The guest sample record: `{ word, rating, doneAt, userId? }` (epic 52 seam contract). `rating` is null after "Skip this". */
export interface GuestSampleRecord {
  word: string;
  rating: Rating | null;
  /** ISO time the sample was finished. */
  doneAt: string;
  /** Set when the record belongs to an account; a guest never reads such a record. */
  userId?: string;
}
