/**
 * @file apps/backend/src/modules/ai/__tests__/ai-quota.http.test.ts
 * @description Unit tests for `toQuotaHttpException` (Epic 34 / Story 34-5):
 *   429 mapping to `QUOTA_EXHAUSTED` / `AI_CACHE_ONLY` with `reason` and the
 *   ALS `requestId`, plus the exception-filter passthrough of `reason`.
 */
import { describe, it, expect, vi } from "vitest";
import type { ArgumentsHost } from "@nestjs/common";
import type { Request, Response } from "express";
import type { AIQuotaDecision } from "@mandarin/shared-types";
import { quotaErrorCodeFor, toQuotaHttpException } from "../nest/ai-quota.http.js";
import { runWithRequestId } from "../../../shared/observability/request-context.js";
import { AppExceptionFilter } from "../../../nest/exception.filter.js";

function decision(overrides: Partial<AIQuotaDecision>): AIQuotaDecision {
  return {
    allowed: false,
    reason: "guest_quota_exhausted",
    feature: "mnemonics",
    limit: 5,
    remaining: 0,
    resetAt: "2026-12-19T00:00:00.000Z",
    retryAfterSeconds: 3600,
    ...overrides,
  };
}

describe("toQuotaHttpException (Story 34-5)", () => {
  it("maps guest_quota_exhausted → 429 QUOTA_EXHAUSTED", () => {
    const exception = toQuotaHttpException(decision({}));

    expect(exception.getStatus()).toBe(429);
    expect(exception.getResponse()).toEqual({
      code: "QUOTA_EXHAUSTED",
      message: "Daily AI quota reached",
      reason: "guest_quota_exhausted",
    });
  });

  it("maps breaker_cache_only → 429 AI_CACHE_ONLY", () => {
    const exception = toQuotaHttpException(decision({ reason: "breaker_cache_only" }));

    expect(exception.getStatus()).toBe(429);
    expect(exception.getResponse()).toEqual({
      code: "AI_CACHE_ONLY",
      message: "Guest AI generation is paused for today",
      reason: "breaker_cache_only",
    });
  });

  it("maps every non-breaker reason to QUOTA_EXHAUSTED", () => {
    expect(quotaErrorCodeFor(decision({ reason: "user_budget_exhausted" }))).toBe(
      "QUOTA_EXHAUSTED",
    );
    expect(quotaErrorCodeFor(decision({ reason: "tts_quota_exhausted" }))).toBe("QUOTA_EXHAUSTED");
    expect(quotaErrorCodeFor(decision({ reason: "conversation_quota_exhausted" }))).toBe(
      "QUOTA_EXHAUSTED",
    );
    expect(quotaErrorCodeFor(decision({ reason: "breaker_cache_only" }))).toBe("AI_CACHE_ONLY");
  });

  it("carries the active requestId from the ALS context", () => {
    const exception = runWithRequestId("req-abc-123", () => toQuotaHttpException(decision({})));

    expect(exception.getResponse()).toEqual({
      code: "QUOTA_EXHAUSTED",
      message: "Daily AI quota reached",
      reason: "guest_quota_exhausted",
      requestId: "req-abc-123",
    });
  });

  it("AppExceptionFilter serializes the quota envelope with reason + requestId", () => {
    const stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    try {
      const exception = toQuotaHttpException(decision({ reason: "breaker_cache_only" }));
      const status = vi.fn();
      const json = vi.fn();
      const res = { status, json } as unknown as Response;
      status.mockReturnValue(res);
      const host = {
        switchToHttp: () => ({
          getRequest: () => ({ requestId: "req-filter-1" }) as Request,
          getResponse: () => res,
        }),
      } as unknown as ArgumentsHost;

      new AppExceptionFilter().catch(exception, host);

      expect(status).toHaveBeenCalledWith(429);
      expect(json).toHaveBeenCalledWith({
        code: "AI_CACHE_ONLY",
        message: "Guest AI generation is paused for today",
        reason: "breaker_cache_only",
        requestId: "req-filter-1",
      });
    } finally {
      stderrSpy.mockRestore();
    }
  });
});
