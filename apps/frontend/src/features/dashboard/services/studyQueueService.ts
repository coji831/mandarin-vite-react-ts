/**
 * @file services/studyQueueService.ts
 * @description Dashboard daily-plan API service (Epic 35 / Story 35-8, D14).
 *
 * `GET ROUTE_PATTERNS.studyQueue` (`/v1/study/queue`, optional `limit` 10–50,
 * server default 20) — the ONLY file in the dashboard feature that calls
 * `apiClient`. The route is guarded by `OptionalAuthGuard` only: it answers
 * every caller with no tone-gate lock (Epic 52 / Story 52-1), so a failure is
 * always a real error and maps to the error state.
 *
 * Fail-fast: uses the short sync timeout and skips the automatic network-error
 * retry so an unreachable backend surfaces the error Alert promptly (the same
 * pattern as `radicalsService` / `grammarService`).
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { StudyQueueResponse } from "@mandarin/shared-types";
import { API_CONFIG } from "config";
import { apiClient } from "shared/api";

/**
 * Fetch the learner's composed study queue (`GET /v1/study/queue`).
 *
 * @param limit optional queue size (server range 10–50, default 20).
 */
export async function fetchStudyQueue(limit?: number): Promise<StudyQueueResponse> {
  const response = await apiClient.get<StudyQueueResponse>(ROUTE_PATTERNS.studyQueue, {
    ...(limit === undefined ? {} : { params: { limit } }),
    timeout: API_CONFIG.timeouts.sync,
    _skipRetry: true,
  });
  return response.data;
}
