/**
 * One HTTP request is charged once, and the caller cannot choose the charge-once key.
 */
import type { Request, Response } from "express";
import { describe, expect, it } from "vitest";
import { requestIdMiddleware } from "../../../shared/middleware/errorHandler.js";
import { buildAIUsageContext } from "../guest/ai-usage-context.js";
import { buildAIFlagDefaults } from "../services/ai-flag-defaults.js";
import { FeatureFlagStore } from "../services/feature-flag.store.js";
import { InMemoryQuotaCounterStore } from "../services/quota-counter.store.js";
import { QuotaService } from "../services/quota.service.js";
import type { AIFlagKey } from "../types/ai-flags.js";

/** A cold flag read that takes real time, as a database read does. */
class SlowFlags extends FeatureFlagStore {
  async get<T>(key: AIFlagKey): Promise<T> {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return buildAIFlagDefaults()[key] as T;
  }
  async set(): Promise<void> {}
  async snapshot(): Promise<Record<AIFlagKey, unknown>> {
    return buildAIFlagDefaults();
  }
}

function usageFor(headers: Record<string, string>) {
  const req = { headers, ip: "10.1.2.3" } as unknown as Request;
  const res = { setHeader: () => {} } as unknown as Response;
  let usage: ReturnType<typeof buildAIUsageContext> | undefined;
  requestIdMiddleware(req, res, () => {
    usage = buildAIUsageContext(req);
  });
  return usage!;
}

describe("AI quota charge-once", () => {
  it("charges parallel calls of one request once when the limit is slow to read", async () => {
    const quota = new QuotaService({
      flags: new SlowFlags(),
      counterStore: new InMemoryQuotaCounterStore(),
    });
    const call = { feature: "tts" as const, userId: null, guestKey: "g", idempotencyKey: "one" };

    const decisions = await Promise.all([1, 2, 3, 4].map(() => quota.consume(call)));

    expect(decisions.map((d) => d.allowed)).toEqual([true, true, true, true]);
    expect((await quota.state({ feature: "tts", guestKey: "g" })).used.calls).toBe(1);
  });

  it("gives two requests sending the same X-Request-Id different charge keys", () => {
    const headers = { "x-request-id": "3f2b8c1a-1d2e-4f5a-9b6c-7d8e9f0a1b2c" };

    const first = usageFor(headers).idempotencyKey;
    const second = usageFor(headers).idempotencyKey;

    expect(first).toBeTruthy();
    expect(second).not.toBe(first);
  });
});
