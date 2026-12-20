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
