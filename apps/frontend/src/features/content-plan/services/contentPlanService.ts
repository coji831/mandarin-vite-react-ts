/**
 * @file features/content-plan/services/contentPlanService.ts
 * @description Dashboard content-plan API service (Epic 44 / Story 44-07).
 *
 * `GET ROUTE_PATTERNS.assistantDailyPlan` (`/v1/assistant/daily-plan`, Story 44-04). The only file in the
 * content-plan feature that calls `apiClient`. Fail-fast like `studyQueueService`: the short sync timeout and no
 * network-error retry, so an unreachable backend surfaces the strip's error Alert with retry promptly.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { ContentDailyPlanEnvelope, ContentDailyPlanSummary } from "@mandarin/shared-types";
import { API_CONFIG } from "config";
import { apiClient } from "shared/api";

/** Fetch the caller's rule-scheduled daily plan. A summary failure arrives as `summaryText: null`, not an error. */
export async function fetchContentDailyPlan(): Promise<ContentDailyPlanSummary> {
  const response = await apiClient.get<ContentDailyPlanEnvelope>(
    ROUTE_PATTERNS.assistantDailyPlan,
    {
      timeout: API_CONFIG.timeouts.sync,
      _skipRetry: true,
    },
  );
  return response.data.data;
}
