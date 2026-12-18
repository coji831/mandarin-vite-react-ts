/**
 * @file apps/backend/src/shared/constants/ai.ts
 * @description Neutral shared AI constants (Epic 34 / Story 34-4).
 *   `DEFAULT_FALLBACK` is the deterministic string prompt callers return when
 *   every provider fails; it lives here so the prompt layer does not import the
 *   legacy `GeminiService` wrapper (kept for `GeminiHealthMonitor` only).
 */

/** Deterministic AI fallback text shared by the prompt layer and GeminiService. */
export const DEFAULT_FALLBACK =
  "We couldn't generate a response right now. Please try again later.";
