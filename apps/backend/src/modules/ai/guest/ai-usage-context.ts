/**
 * @file apps/backend/src/modules/ai/guest/ai-usage-context.ts
 * @description Build the `AIUsageContext` for an HTTP request (Epic 34 /
 *   Story 34-7). Registered callers (`req.userId` set by `OptionalAuthGuard`)
 *   carry the user id; guests carry the server-derived `resolveAIGuestKey`
 *   hash (never a raw device id); a server-generated key per request is the charge-once
 *   idempotency key for `IAIQuota.consume`.
 */

import type { Request } from "express";
import { currentChargeKey } from "../../../shared/observability/request-context.js";
import { resolveAIGuestKey } from "./guest-identity.js";
import type { AIUsageContext } from "../types/ai-usage.js";

export function buildAIUsageContext(req: Request): AIUsageContext {
  const userId = typeof req.userId === "string" && req.userId.length > 0 ? req.userId : null;
  return {
    userId,
    guestKey: userId === null ? resolveAIGuestKey(req) : null,
    idempotencyKey: currentChargeKey() ?? null,
  };
}
