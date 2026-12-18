/**
 * @file apps/backend/src/modules/ai/nest/ai-quota.http.ts
 * @description HTTP mapping for `IAIQuota` denials (Epic 34 / Story 34-5).
 *   `toQuotaHttpException(decision)` → `429 { code, message, reason,
 *   requestId }` with `code` = `QUOTA_EXHAUSTED` (every non-breaker denial) or
 *   `AI_CACHE_ONLY` (breaker active). `IAIQuota` never throws — the consumer
 *   calls this helper to throw.
 */

import { HttpException } from "@nestjs/common";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";
import type { AIQuotaDecision } from "@mandarin/shared-types";
import { currentRequestId } from "../../../shared/observability/request-context.js";

export type AIQuotaHttpErrorCode = "QUOTA_EXHAUSTED" | "AI_CACHE_ONLY";

export function quotaErrorCodeFor(decision: AIQuotaDecision): AIQuotaHttpErrorCode {
  return decision.reason === "breaker_cache_only" ? "AI_CACHE_ONLY" : "QUOTA_EXHAUSTED";
}

export function toQuotaHttpException(decision: AIQuotaDecision): HttpException {
  const code = quotaErrorCodeFor(decision);
  const message =
    code === "AI_CACHE_ONLY" ? ERROR_MESSAGES.AI_CACHE_ONLY : ERROR_MESSAGES.QUOTA_EXHAUSTED;
  const requestId = currentRequestId();
  return new HttpException(
    {
      code,
      message,
      reason: decision.reason,
      ...(requestId !== undefined ? { requestId } : {}),
    },
    429,
  );
}
