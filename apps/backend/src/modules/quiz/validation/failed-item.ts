/**
 * @file apps/backend/src/modules/quiz/validation/failed-item.ts
 * @description Validation for the optional quiz-failure → review hints
 * (Epic 35 / Story 35-4, D8).
 *
 * `failedItemType` must be one of the closed `SRS_ITEM_TYPES`; both fields are
 * all-or-neither. Absent (or `null`) fields are the legacy payload shape and
 * produce `{}` so legacy writes stay byte-for-byte unchanged. Returns `null`
 * for any invalid input — the controller maps that to 400 `VALIDATION_ERROR`
 * and the service maps it to a thrown validation error (defense-in-depth).
 */

import { SRS_ITEM_TYPES } from "@mandarin/shared-constants";

export interface FailedItemFields {
  failedItemType?: string;
  failedItemId?: string;
}

/**
 * Parse the optional failed-item hints from an answer payload.
 *
 * @param input - Raw payload (service input or request body).
 * @returns `{}` when both fields are absent/null; the normalized pair when
 *   both are valid; `null` when only one is present or either is invalid.
 */
export function parseFailedItemFields(input: {
  failedItemType?: unknown;
  failedItemId?: unknown;
}): FailedItemFields | null {
  const rawType = input.failedItemType;
  const rawId = input.failedItemId;
  const hasType = rawType !== undefined && rawType !== null;
  const hasId = rawId !== undefined && rawId !== null;

  if (!hasType && !hasId) return {};
  if (hasType !== hasId) return null;

  if (typeof rawType !== "string" || !SRS_ITEM_TYPES.includes(rawType)) return null;
  if (typeof rawId !== "string" || rawId.trim().length === 0) return null;

  return { failedItemType: rawType, failedItemId: rawId.trim() };
}
