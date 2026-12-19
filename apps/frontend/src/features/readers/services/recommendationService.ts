/**
 * @file services/recommendationService.ts
 * @description API service for the Browse "Next to read" strip (Epic 39 / Story 39-7).
 *
 * - `fetchRecommendations` — GET /v1/readers/recommendations. Returns at most
 *   three `{ passageId, reason }`; a guest or a caller with no studied word gets
 *   an empty list (200), never an error.
 *
 * Follows the service layer pattern: every HTTP request goes through a service file.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import type { ReaderRecommendation } from "../types/api";

/** GET /v1/readers/recommendations — the caller's suggested passages with reasons. */
export async function fetchRecommendations(): Promise<ReaderRecommendation[]> {
  const response = await apiClient.get(ROUTE_PATTERNS.readersRecommendations, {
    timeout: 10000,
  });
  return response.data.data ?? response.data;
}
