/**
 * @file services/handwritingService.ts
 * @description Handwriting self-grade rating service (Epic 36 / Story 36-3).
 *
 * `POST /v1/study/handwriting/rate` (route key `ROUTE_PATTERNS.studyHandwritingRate`).
 * The ONLY writing-practice module that calls `apiClient`. The body carries the learner's
 * self-grade; no stroke coordinates are ever sent or inspected.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { HandwritingRateRequest } from "@mandarin/shared-types";
import { apiClient } from "shared/api";
import { RATING_ERROR_MESSAGES } from "../constants/copy";

export async function rateHandwriting(request: HandwritingRateRequest): Promise<void> {
  await apiClient.post(ROUTE_PATTERNS.studyHandwritingRate, request);
}

/** Map a rejected rating call to learner copy by HTTP status (403 suppressed, 422 subset, 401 auth). */
export function describeRatingError(error: unknown): string {
  const status = (error as { status?: number } | null)?.status;
  if (status === 403) return RATING_ERROR_MESSAGES.suppressed;
  if (status === 422) return RATING_ERROR_MESSAGES.notInSubset;
  if (status === 401) return RATING_ERROR_MESSAGES.auth;
  return RATING_ERROR_MESSAGES.generic;
}
