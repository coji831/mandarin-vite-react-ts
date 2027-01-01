/**
 * @file features/hsk/services/hskGoalService.ts
 * @description The only `apiClient` caller for the signed-in learner's HSK goal (Epic 55 / Stories 55-8, 55-9). Routes:
 *   `ROUTE_PATTERNS.hskGoal` (`GET` and `PUT`, auth required, `{ success, data }` envelope). A guest never calls it; the
 *   guest goal lives on the device (`hskGoalStorage.ts`). Components never import `apiClient`; the hook calls these.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { HskGoalEnvelope, HskGoalLevel, HskGoalUpdate } from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** GET /v1/hsk/goal: the learner's goal level, or null when no goal is set. */
export async function fetchHskGoal(): Promise<HskGoalLevel | null> {
  const response = await apiClient.get<HskGoalEnvelope>(ROUTE_PATTERNS.hskGoal);
  return response.data.data.level;
}

/** PUT /v1/hsk/goal: saves the goal and returns the stored level. A rejected save throws and stores nothing. */
export async function putHskGoal(level: HskGoalLevel): Promise<HskGoalLevel | null> {
  const body: HskGoalUpdate = { level };
  const response = await apiClient.put<HskGoalEnvelope>(ROUTE_PATTERNS.hskGoal, body);
  return response.data.data.level;
}
