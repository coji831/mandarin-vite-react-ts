/**
 * @file apps/backend/src/modules/assistant/types/generate-content.ts
 * @description Errors and bounds for the Made-for-You builder (Epic 44 / Story 44-03). Each refusal is a typed error so
 *   the controller maps it to one HTTP status and one code. No refusal charges quota: `ContentQuotaExhaustedError` is
 *   thrown before any model call, or after a Guardian-passed body when `IAIQuota.consume` refuses it.
 */

/** Fewest and most items a learner may request in one Made-for-You call. */
export const GENERATE_CONTENT_TARGET_MIN = 1;
export const GENERATE_CONTENT_TARGET_MAX = 10;

/**
 * Generation attempts per call: one generation and one regeneration after a Guardian rejection (Epic 44 rule). A
 * second rejection ends the call as `content_rejected`.
 */
export const GENERATE_CONTENT_MAX_ATTEMPTS = 2;

/** The learner's studied set holds no vocabulary, so the builder refuses before any model call (cold start). */
export class ContentStudiedSetEmptyError extends Error {
  readonly code = "STUDIED_SET_EMPTY" as const;
  constructor() {
    super("Failed to generate content: the studied set is empty");
    this.name = "ContentStudiedSetEmptyError";
  }
}

/**
 * The next UTC midnight strictly after `now`, as an ISO instant. Pure: the caller passes the instant, so a test pins
 * the clock. Derived here rather than read from `IAIQuota`, so the shared quota contract is unchanged.
 */
export function nextUtcMidnightIso(now: Date): string {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  ).toISOString();
}

/**
 * The made-for-you quota has no headroom, either before the model call or when `consume` refuses after it.
 * `resetAt` is the next UTC midnight (ISO instant) at the moment of refusal.
 */
export class ContentQuotaExhaustedError extends Error {
  readonly code = "QUOTA_EXHAUSTED" as const;
  constructor(
    readonly reason: string,
    readonly resetAt: string,
  ) {
    super("Failed to generate content: the made-for-you quota is exhausted");
    this.name = "ContentQuotaExhaustedError";
  }
}

/** Every attempt's content failed the Content-Guardian. Nothing is charged and nothing is shown. */
export class ContentRejectedError extends Error {
  readonly code = "CONTENT_REJECTED" as const;
  constructor(readonly attempts: number) {
    super("Failed to generate content: no item passed the content guardian");
    this.name = "ContentRejectedError";
  }
}

/** The generation gateway returned no usable structured body (provider failure, timeout or schema-invalid output). */
export class ContentGenerationError extends Error {
  readonly code = "GENERATION_ERROR" as const;
  constructor(detail: string) {
    super(`Failed to generate content: ${detail}`);
    this.name = "ContentGenerationError";
  }
}
