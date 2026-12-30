/**
 * @file features/today/services/dailyStepListService.ts
 * @description The only `apiClient` caller for the Today plan card (Epic 51 / Story 51-4). Route:
 *   `ROUTE_PATTERNS.assistantDailyStepList` (`GET /v1/assistant/daily-steps`, `{ success, data }` envelope). The
 *   `useTodayView` hook calls this function; components never import `apiClient`. The device's offset is sent as
 *   `tzOffsetMinutes` so the server decides "finished today" on the learner's own day (Epic 54 / Story 54-6).
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { DailyStepList, DailyStepListEnvelope } from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** The device's offset east of UTC in minutes, the same rule as Progress (epic 53). */
export function localTzOffsetMinutes(now: Date = new Date()): number {
  return -now.getTimezoneOffset();
}

/** GET /v1/assistant/daily-steps: the steps of today's run with their fixed estimates and their sum. */
export async function fetchDailyStepList(): Promise<DailyStepList> {
  const response = await apiClient.get<DailyStepListEnvelope>(
    ROUTE_PATTERNS.assistantDailyStepList,
    { params: { tzOffsetMinutes: localTzOffsetMinutes() } },
  );
  return response.data.data;
}
