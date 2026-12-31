/**
 * @file features/hsk/services/hskGoalService.ts
 * @description The only `apiClient` caller for the signed-in learner's HSK goal (Epic 55 / Story 55-8). Routes:
 *   `ROUTE_PATTERNS.hskGoal` (`GET`, auth required, `{ success, data }` envelope). A guest never calls it; the guest
 *   goal lives on the device (`hskGoalStorage.ts`). Components never import `apiClient`; the hook calls this function.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { HskGoalEnvelope, HskGoalLevel } from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** GET /v1/hsk/goal: the learner's goal level, or null when no goal is set. */
export async function fetchHskGoal(): Promise<HskGoalLevel | null> {
  const response = await apiClient.get<HskGoalEnvelope>(ROUTE_PATTERNS.hskGoal);
  return response.data.data.level;
}
