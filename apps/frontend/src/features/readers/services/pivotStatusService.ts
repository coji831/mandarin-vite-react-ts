/**
 * @file services/pivotStatusService.ts
 * @description API service for the reader pivot (Epic 40 / Story 40-6).
 *
 * - `fetchPivotStatus` — GET /v1/progression/pivot-status. The server is the only
 *   source of the pivot state; the client never derives it.
 * - `acknowledgePivotPreview` — POST /v1/progression/pivot-preview/acknowledge. The
 *   learner confirms the clean-hanzi preview; the server sets the timestamp once and
 *   answers 204 with no body.
 *
 * Follows the service layer pattern: every HTTP request goes through a service file.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import type { PivotStatusResponse } from "../types/api";

/** GET /v1/progression/pivot-status. Authenticated; a guest is never asked. */
export async function fetchPivotStatus(): Promise<PivotStatusResponse> {
  const response = await apiClient.get(ROUTE_PATTERNS.progressionPivotStatus, { timeout: 10000 });
  return response.data.data ?? response.data;
}

/** POST /v1/progression/pivot-preview/acknowledge — confirm the preview. No body. */
export async function acknowledgePivotPreview(): Promise<void> {
  await apiClient.post(ROUTE_PATTERNS.progressionPivotPreviewAcknowledge, undefined, {
    timeout: 10000,
  });
}
