/**
 * @file services/bridgeService.ts
 * @description API service for the path-switch bridge (Epic 41 / Stories 41-7, 41-8).
 *
 * - `GET ROUTE_PATTERNS.bridgeCarryover` (`/v1/bridge/carryover`, read-only, optional auth). A guest
 *   receives `{ carryover: null }` with no read, returned here as `null`.
 * - `GET ROUTE_PATTERNS.bridgeQueue` (`/v1/bridge/queue`, read-only, optional auth). A guest receives
 *   `{ queue: null }`, returned here as `null`.
 * - `POST ROUTE_PATTERNS.bridgeConfirm` (`/v1/bridge/confirm`) with the `Idempotency-Key`. A confirm
 *   refused as 409 `BRIDGE_NOT_FAST_CASUAL` is terminal; see `isBridgeNotFastCasual`.
 * - `POST ROUTE_PATTERNS.bridgeItemComplete` (`/v1/bridge/items/:bridge_item_id/complete`). A Tier 2
 *   item whose recognition is not passing is refused with 409 `BRIDGE_TIER_LOCKED`; see
 *   `isBridgeTierLocked`.
 *
 * Fail-fast like the other dashboard services: short sync timeout and no automatic retry, so an
 * unreachable backend surfaces its Alert promptly and a learner retries by hand.
 *
 * This is the ONLY file in the bridge feature that calls `apiClient`.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { NormalizedError } from "@mandarin/shared-types";
import { API_CONFIG } from "config";
import { apiClient } from "shared/api";
import type {
  BridgeItemCompleteResponse,
  BridgeQueue,
  BridgeQueueItem,
  BridgeQueueResponse,
  CarryoverResponse,
  CarryoverSummary,
  ConfirmResponse,
} from "../types";

/** Backend error code for a Tier 2 item whose Tier 1 recognition has not passed. */
const BRIDGE_TIER_LOCKED_CODE = "BRIDGE_TIER_LOCKED";

/** Backend error code for a confirm refused because the learner is not on the Fast Casual track. */
const BRIDGE_NOT_FAST_CASUAL_CODE = "BRIDGE_NOT_FAST_CASUAL";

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

/**
 * Fetch the gap queue for the signed-in learner (`GET ROUTE_PATTERNS.bridgeQueue`).
 *
 * @returns the queue (`items` may be empty), or `null` for a guest.
 * @throws the normalized API error when the read fails.
 */
export async function fetchBridgeQueue(): Promise<BridgeQueue | null> {
  const response = await apiClient.get<BridgeQueueResponse>(ROUTE_PATTERNS.bridgeQueue, {
    timeout: API_CONFIG.timeouts.sync,
    _skipRetry: true,
  });
  return response.data.queue;
}

/**
 * Mark one queue row complete (`POST ROUTE_PATTERNS.bridgeItemComplete`, id substituted into the
 * `:bridge_item_id` segment). No automatic retry: a failed completion is retried by the learner.
 *
 * @returns the completed row, or `null` for a guest.
 * @throws the normalized API error when the request fails (409 `BRIDGE_TIER_LOCKED` included).
 */
export async function completeBridgeItem(bridgeItemId: string): Promise<BridgeQueueItem | null> {
  const path = ROUTE_PATTERNS.bridgeItemComplete.replace(
    ":bridge_item_id",
    encodeURIComponent(bridgeItemId),
  );
  const response = await apiClient.post<BridgeItemCompleteResponse>(path, undefined, {
    timeout: API_CONFIG.timeouts.sync,
    _skipRetry: true,
  });
  return response.data.item;
}

/**
 * True when a rejected request was refused with the given 409 code. The backend code sits on the raw
 * axios response body; the normalized `status` is 409.
 */
function isConflictWithCode(error: unknown, code: string): boolean {
  if (!error || typeof error !== "object") return false;
  const normalized = error as Partial<NormalizedError>;
  if (normalized.status !== 409) return false;
  const original = normalized.originalError as
    { response?: { data?: { code?: string } } } | undefined;
  return original?.response?.data?.code === code;
}

/**
 * True when a rejected complete request was refused as `BRIDGE_TIER_LOCKED` (409). The backend code
 * sits on the raw axios response body; the normalized `status` is 409.
 */
export function isBridgeTierLocked(error: unknown): boolean {
  return isConflictWithCode(error, BRIDGE_TIER_LOCKED_CODE);
}

/**
 * True when a rejected confirm was refused as `BRIDGE_NOT_FAST_CASUAL` (409). This is a terminal
 * refusal: the switch is not available from this track, so the caller must not retry. A 5xx, a
 * timeout or a network failure is not a refusal and stays retryable.
 */
export function isBridgeNotFastCasual(error: unknown): boolean {
  return isConflictWithCode(error, BRIDGE_NOT_FAST_CASUAL_CODE);
}

/**
 * Confirm the Fast Casual to Standard HSK switch (`POST ROUTE_PATTERNS.bridgeConfirm`).
 *
 * The `Idempotency-Key` is supplied by the caller and reused on every retry of the same switch; a
 * replay returns the stored transition with `replayed: true`. The caller never retries without the
 * key. A guest receives `{ transition: null }` with no write, returned here as `null`.
 *
 * @throws the normalized API error when the request fails (no automatic retry).
 */
export async function confirmBridgeTransition(idempotencyKey: string): Promise<ConfirmResponse> {
  const response = await apiClient.post<ConfirmResponse>(ROUTE_PATTERNS.bridgeConfirm, undefined, {
    headers: { "Idempotency-Key": idempotencyKey },
    timeout: API_CONFIG.timeouts.sync,
    _skipRetry: true,
  });
  return response.data;
}
