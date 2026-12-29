/**
 * @file features/progress/services/progressSummaryService.ts
 * @description The only `apiClient` caller for the Progress summary (Epic 53 / Story 53-3). `GET
 *   /v1/progress/summary?tzOffsetMinutes=` returns `{ success, data }`. The offset is minutes east of UTC, read from the
 *   device clock (UTC+7 is 420), so the week starts at the learner's own Monday.
 */
import type { ProgressSummary, ProgressSummaryEnvelope } from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** The device's offset from UTC in minutes, east positive. */
export function localTzOffsetMinutes(now: Date = new Date()): number {
  return -now.getTimezoneOffset();
}

/** Reads the signed-in learner's Progress counts for the given offset. */
export async function fetchProgressSummary(tzOffsetMinutes: number): Promise<ProgressSummary> {
  const response = await apiClient.get<ProgressSummaryEnvelope>(
    `/v1/progress/summary?tzOffsetMinutes=${tzOffsetMinutes}`,
  );
  return response.data.data;
}
