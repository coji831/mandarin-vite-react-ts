/**
 * @file apps/backend/src/modules/ai/types/ai-usage.ts
 * @description `AIUsageContext` — attribution context threaded by AI/vendor
 *   consumers into the shared AI seam (Epic 34 / Story 34-7). Audio callers
 *   pass it into `AudioSynthesizer.synthesizeToPath` so the TTS synthesis
 *   branch can charge `IAIQuota` and write one `AICallLog` row with the right
 *   owner (`userId` for registered callers, the server-derived `guestKey`
 *   hash for guests) and the caller's request idempotency key.
 */

export interface AIUsageContext {
  /** Registered user id, when authenticated. */
  userId?: string | null;
  /** Server-derived guest hash (`resolveAIGuestKey`) — never a raw device id. */
  guestKey?: string | null;
  /** Charge-once key (the HTTP `X-Request-Id` / `currentRequestId()`). */
  idempotencyKey?: string | null;
}
