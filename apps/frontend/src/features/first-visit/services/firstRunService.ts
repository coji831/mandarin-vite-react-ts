/**
 * @file features/first-visit/services/firstRunService.ts
 * @description The only `apiClient` caller for the first-visit skipped steps (Epic 52 / Story 52-2). Route:
 *   `ROUTE_PATTERNS.preferencesFirstRun` (auth required; the body is `{ step, skipped }`, the response is the stored
 *   `{ startSkipped, toneCheckSkipped }`). Components never import `apiClient`; the `useStartChoice` hook calls this.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { FirstRunState, FirstRunStep, FirstRunUpdate } from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** GET /v1/preferences/first-run: the learner's skipped steps (Epic 52 / Story 52-7 reads them for Today's notes). */
export async function fetchFirstRunState(): Promise<FirstRunState> {
  const response = await apiClient.get<FirstRunState>(ROUTE_PATTERNS.preferencesFirstRun);
  return response.data;
}

/** PUT /v1/preferences/first-run: sets (`skipped: true`) or clears one step's skip and returns the stored state. */
export async function putFirstRunSkip(
  step: FirstRunStep,
  skipped: boolean,
): Promise<FirstRunState> {
  const body: FirstRunUpdate = { step, skipped };
  const response = await apiClient.put<FirstRunState>(ROUTE_PATTERNS.preferencesFirstRun, body);
  return response.data;
}
