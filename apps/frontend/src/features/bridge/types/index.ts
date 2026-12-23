/**
 * @file types/index.ts
 * @description Frontend types for the path-switch bridge carryover read (Epic 41 / Story 41-7).
 *
 * Mirrors the `GET /v1/bridge/carryover` response: `{ carryover: CarryoverSummary | null }`.
 * `null` is a guest (no read happened). Tier keys match the backend `BridgeTier` union.
 */

/** The four gap-queue tiers, in queue order. */
export type BridgeTier =
  "tier_1_recognition" | "tier_2_handwriting" | "tier_3_grammar" | "tier_4_unseen_hsk";

/** Carryover summary for a registered learner. */
export interface CarryoverSummary {
  /** Spoken words credited as audio-and-meaning mastered. */
  carriedAudioCount: number;
  /** Recognition credit carried from the pivot. */
  carriedRecognitionCount: number;
  /** Exact residual count per tier. */
  residualByTier: Record<BridgeTier, number>;
}

/** Response body of `GET /v1/bridge/carryover`. */
export interface CarryoverResponse {
  carryover: CarryoverSummary | null;
}

/**
 * Load state of the carryover summary.
 * - `loading`: request in flight (Skeleton at final dimensions).
 * - `ready`: summary loaded (zero counts render as zeros).
 * - `guest`: no read; the surface renders nothing.
 * - `error`: state could not be reconciled; the learner falls back to manual placement.
 */
export type CarryoverStatus = "loading" | "ready" | "guest" | "error";

/** Transition DTO returned by `POST /v1/bridge/confirm` (Story 41-4 `BridgeTransitionDto`). */
export interface BridgeTransition {
  transitionId: string;
  fromTrack: string;
  toTrack: string;
  targetHskLevel: number;
  carriedAudioCount: number;
  carriedRecognitionCount: number;
  dailyBridgeCap: number;
  queueItemCount: number;
  confirmedAt: string | null;
}

/** Response body of `POST /v1/bridge/confirm`. `transition: null` is a guest (no write). */
export interface ConfirmResponse {
  transition: BridgeTransition | null;
  /** True when the Idempotency-Key matched an existing transition; nothing was written. */
  replayed: boolean;
}

/** The wizard's four steps, in order. */
export type TransitionStep = 1 | 2 | 3 | 4;

/**
 * Confirm request state.
 * - `idle`: not yet sent.
 * - `submitting`: POST in flight.
 * - `pending`: the POST failed with no response, a timeout or a 5xx; the confirm is NOT sent again
 *   automatically. The learner retries manually, and the retry reuses the stored Idempotency-Key.
 * - `refused`: the server answered 409 `BRIDGE_NOT_FAST_CASUAL`. Terminal: the switch is not
 *   available from this track, so no retry is offered.
 * - `confirmed`: the transition exists (created or replayed).
 */
export type ConfirmStatus = "idle" | "submitting" | "pending" | "refused" | "confirmed";

/** Unlock status of a gap-queue row (`BridgeQueueItem.unlock_status`). */
export type BridgeUnlockStatus = "active" | "locked_pending_recognition" | "completed";

/** One gap-queue row, as returned by `GET /v1/bridge/queue` (`BridgeQueueItemView`). */
export interface BridgeQueueItem {
  bridgeItemId: string;
  tier: BridgeTier;
  unlockStatus: BridgeUnlockStatus;
  languageItemId: string | null;
  grammarPatternId: string | null;
  scheduledDayOffset: number;
}

/** The learner's queue: the rows of their latest transition and that transition's daily cap. */
export interface BridgeQueue {
  items: BridgeQueueItem[];
  dailyBridgeCap: number;
}

/** Response body of `GET /v1/bridge/queue`. `queue: null` is a guest (no read). */
export interface BridgeQueueResponse {
  queue: BridgeQueue | null;
}

/** Response body of `POST /v1/bridge/items/:bridge_item_id/complete`. `item: null` is a guest. */
export interface BridgeItemCompleteResponse {
  item: BridgeQueueItem | null;
}

/**
 * Queue load state.
 * - `loading`: request in flight (Skeleton at final dimensions).
 * - `ready`: queue loaded; an empty queue renders the Empty state.
 * - `guest`: no read; the surface renders nothing.
 * - `error`: the queue could not be read; an Alert states the reason and offers a retry.
 */
export type BridgeQueueStatus = "loading" | "ready" | "guest" | "error";

/**
 * Per-row complete request state.
 * - `idle`: not yet sent.
 * - `submitting`: POST in flight.
 * - `completed`: the server marked the row completed.
 * - `locked`: the server answered 409 `BRIDGE_TIER_LOCKED`; the row shows its locked state as text.
 * - `failed`: any other failure; the learner retries manually.
 */
export type RowCompleteStatus = "idle" | "submitting" | "completed" | "locked" | "failed";
