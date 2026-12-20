/**
 * @file services/bridgeService.ts
 * @description API service for the path-switch bridge carryover read (Epic 41 / Story 41-7).
 *
 * `GET ROUTE_PATTERNS.bridgeCarryover` (`/v1/bridge/carryover`, read-only, optional auth).
 * A guest receives `{ carryover: null }` with no read, which this service returns as `null`.
 * Fail-fast like the other dashboard services: short sync timeout and no automatic retry, so an
 * unreachable backend surfaces the manual-placement Alert promptly.
 *
 * This is the ONLY file in the bridge feature that calls `apiClient`.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { API_CONFIG } from "config";
import { apiClient } from "shared/api";
import type { CarryoverResponse, CarryoverSummary } from "../types";

/**
 * Fetch the carryover summary for the signed-in learner.
 *
 * @returns the summary, or `null` for a guest.
 * @throws the normalized API error when the read fails.
 */
export async function fetchCarryover(): Promise<CarryoverSummary | null> {
  const response = await apiClient.get<CarryoverResponse>(ROUTE_PATTERNS.bridgeCarryover, {
    timeout: API_CONFIG.timeouts.sync,
    _skipRetry: true,
  });
  return response.data.carryover;
}
