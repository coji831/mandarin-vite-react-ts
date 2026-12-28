/**
 * @file features/session/services/sessionRunService.ts
 * @description The only `apiClient` caller for the saved daily run (Epic 51 / Story 51-9). Routes:
 *   `ROUTE_PATTERNS.sessionRun` (auth required, `{ success, data }` envelope). Components never import `apiClient`; the
 *   run hook and Today call these functions. A guest never calls them (a guest run is in memory only).
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type {
  SessionRunEnvelope,
  SessionRunSnapshot,
  SessionRunUpdate,
} from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** GET /v1/session/run: the run saved today, or null. A run left from an earlier day is not resumed. */
export async function fetchSavedRun(): Promise<SessionRunSnapshot | null> {
  const response = await apiClient.get<SessionRunEnvelope>(ROUTE_PATTERNS.sessionRun);
  const run = response.data.data.run;
  // Days are the learner's own, so the two dates are compared in local time.
  const today = new Date().toDateString();
  return run && new Date(run.updatedAt).toDateString() === today ? run : null;
}

/** PUT /v1/session/run: saves the position; the server keeps one row per learner. */
export async function saveRunPosition(
  update: SessionRunUpdate,
): Promise<SessionRunSnapshot | null> {
  const response = await apiClient.put<SessionRunEnvelope>(ROUTE_PATTERNS.sessionRun, update);
  return response.data.data.run;
}

/** DELETE /v1/session/run: clears the saved run when the run finishes. */
export async function clearSavedRun(): Promise<void> {
  await apiClient.delete<SessionRunEnvelope>(ROUTE_PATTERNS.sessionRun);
}
