/**
 * @file apps/backend/src/modules/speech-scoring/constants.ts
 * @description Scoring seam constants (Epic 31 / Story 31-2).
 */

/**
 * Latency budget (AC10 / F-03, PoC-1): the p95 round-trip budget for an
 * isolated tone pair is 1500 ms. A scorer call that exceeds this budget is
 * abandoned and the request answers 504 `SPEECH_API_LATENCY_EXCEEDED`.
 */
export const SCORING_LATENCY_BUDGET_MS = 1500;

/**
 * Nest DI token for the `ToneScorer` seam. The M1 production binding is
 * `NotConfiguredToneScorer` (errors with 503 `SCORER_UNAVAILABLE`, never a
 * pass); tests override this token with the fixture scorer; M2 (Story 31-1)
 * wires the vendor scorer behind the same seam.
 */
export const TONE_SCORER = "TONE_SCORER" as const;
