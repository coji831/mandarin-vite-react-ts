/**
 * @file features/session/utils/writeStep.ts
 * @description Pure rules of the daily run's write step (Epic 51 / Story 51-7). The step is due for an item only when
 *   the learner is signed in (the handwriting endpoint is authenticated) and the item's character is in the HSK 1-2
 *   writing subset (decided, question 8). The self-grade is the stroke-count verdict: an exact match is "got_it".
 */
import type { HandwritingRateRequest } from "@mandarin/shared-types";
import { resolveSubsetCharacter } from "../../writing-practice";
import type { ReviewItem } from "../../review/types";

export function isWriteDue(item: ReviewItem, isAuthenticated: boolean): boolean {
  return isAuthenticated && resolveSubsetCharacter(item.character ?? "") !== "";
}

export function writeSelfGrade(
  written: number,
  needed: number,
): HandwritingRateRequest["self_grade"] {
  return written === needed ? "got_it" : "needs_practice";
}
