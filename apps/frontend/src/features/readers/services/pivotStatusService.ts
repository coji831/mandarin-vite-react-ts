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

/**
 * The last status this page session loaded successfully. In memory only: a reload
 * starts empty, so nothing is persisted across browser sessions. Read by the
 * readiness diagnostic to show the last known status while offline (Story 40-7).
 */
let lastKnownStatus: PivotStatusResponse | null = null;

/** The last successfully loaded status in this page session, or null. */
export function getLastKnownPivotStatus(): PivotStatusResponse | null {
  return lastKnownStatus;
}

/** GET /v1/progression/pivot-status. Authenticated; a guest is never asked. */
export async function fetchPivotStatus(): Promise<PivotStatusResponse> {
  const response = await apiClient.get(ROUTE_PATTERNS.progressionPivotStatus, { timeout: 10000 });
  const status: PivotStatusResponse = response.data.data ?? response.data;
  lastKnownStatus = status;
  return status;
}

/** Test seam: clears the in-memory last-known status between tests. */
export function resetLastKnownPivotStatus(): void {
  lastKnownStatus = null;
}

/** POST /v1/progression/pivot-preview/acknowledge — confirm the preview. No body. */
export async function acknowledgePivotPreview(): Promise<void> {
  await apiClient.post(ROUTE_PATTERNS.progressionPivotPreviewAcknowledge, undefined, {
    timeout: 10000,
  });
}
