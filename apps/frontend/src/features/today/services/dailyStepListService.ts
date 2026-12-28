/**
 * @file features/today/services/dailyStepListService.ts
 * @description The only `apiClient` caller for the Today plan card (Epic 51 / Story 51-4). Route:
 *   `ROUTE_PATTERNS.assistantDailyStepList` (`GET /v1/assistant/daily-steps`, `{ success, data }` envelope). The
 *   `useTodayView` hook calls this function; components never import `apiClient`.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { DailyStepList, DailyStepListEnvelope } from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** GET /v1/assistant/daily-steps: the steps of today's run with their fixed estimates and their sum. */
export async function fetchDailyStepList(): Promise<DailyStepList> {
  const response = await apiClient.get<DailyStepListEnvelope>(
    ROUTE_PATTERNS.assistantDailyStepList,
  );
  return response.data.data;
}
