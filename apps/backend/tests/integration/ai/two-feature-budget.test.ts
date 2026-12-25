/**
 * @file apps/backend/tests/integration/ai/two-feature-budget.test.ts
 * @description Two-feature shared-budget test (Epic 34 / Story 34-6): a
 *   mnemonics call writes `aicall:<userId>:<date>` tokens via the
 *   `AICallLogWriter`, then a passage `IAIQuota.consume` sees the reduced
 *   registered-user budget. Uses the in-memory counter store and a stubbed
 *   flag store (built-in defaults) + ledger repository, skipped when the DB
 *   probe fails (`describe.skipIf(!db.available)`).
 */
import { describe, it, expect, afterAll } from "vitest";
import { resolvePrompt } from "../../../src/modules/ai/index.js";
import { AIGateway } from "../../../src/modules/ai/gateway/ai-gateway.js";
import type { AIProvider } from "../../../src/modules/ai/gateway/gemini-provider.js";
import { QuotaService } from "../../../src/modules/ai/services/quota.service.js";
import { AICallLogWriter } from "../../../src/modules/ai/services/ai-call-log-writer.service.js";
import { FeatureFlagStore } from "../../../src/modules/ai/services/feature-flag.store.js";
import { buildAIFlagDefaults } from "../../../src/modules/ai/services/ai-flag-defaults.js";
import { InMemoryQuotaCounterStore } from "../../../src/modules/ai/services/quota-counter.store.js";
import type { AIFlagKey } from "../../../src/modules/ai/types/ai-flags.js";
import type { AICallLogInsert } from "../../../src/modules/ai/types/ai-call-log.js";
import type { AICallLogRepository } from "../../../src/modules/ai/repositories/ai-call-log.repository.js";
import { checkDatabase, disconnectDatabase } from "../helpers/db.js";

const db = await checkDatabase();

class DefaultFlagStore extends FeatureFlagStore {
  async get<T>(key: AIFlagKey): Promise<T> {
    return buildAIFlagDefaults()[key] as T;
  }
  async set(): Promise<void> {
    /* unused */
  }
  async snapshot(): Promise<Record<AIFlagKey, unknown>> {
    return buildAIFlagDefaults();
  }
}

describe.skipIf(!db.available)("two-feature shared AI budget (Story 34-6)", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("a mnemonics call writes aicall tokens via the writer and a passage consume sees the reduced budget", async () => {
    const nowIso = "2026-12-18T10:00:00.000Z";
    const userId = "user-two-feature-1";
    const flags = new DefaultFlagStore();
    // Pin the counter store to the same clock as the writer and QuotaService so its expiry
    // (next UTC midnight after nowIso) is ahead of the store's clock, whatever the wall clock is.
    const counterStore = new InMemoryQuotaCounterStore({ now: () => new Date(nowIso).getTime() });
    const rows: AICallLogInsert[] = [];

    const fakeRepository = {
      insert: async (entry: AICallLogInsert) => {
        rows.push(entry);
        return { id: entry.id, createdAt: nowIso };
      },
    } as unknown as AICallLogRepository;

    const writer = new AICallLogWriter(fakeRepository, counterStore, {
      now: () => new Date(nowIso),
      generateId: () => `row-${rows.length + 1}`,
    });

    let nextInputTokens = 60_000;
    const fakeProvider: AIProvider = {
      id: "gemini-3.1-flash-lite",
      kind: "gemini",
      model: "models/gemini-3.1-flash-lite",
      generate: async () => ({
        text: JSON.stringify({ text: "mnemonic story" }),
        finishReason: "STOP",
        usage: {
          inputTokens: nextInputTokens,
          outputTokens: 0,
          totalTokens: nextInputTokens,
        },
        model: "models/gemini-3.1-flash-lite",
      }),
    };

    const gateway = new AIGateway({
      flags,
      writer,
      createProvider: () => fakeProvider,
      now: () => new Date(nowIso),
    });

    const quota = new QuotaService({
      flags,
      counterStore,
      now: () => new Date(nowIso),
    });

    const prompt = resolvePrompt("mnemonic_story", { character: "好", radicalIds: [] });

    // Feature 1 (mnemonics): consume + gateway call → writer increments aicall:<userId>:<date>
    const mnemonicDecision = await quota.consume({ feature: "mnemonics", userId });
    expect(mnemonicDecision.allowed).toBe(true);
    const firstResult = await gateway.generate({
      task: "mnemonic_story",
      prompt,
      context: { surface: "mnemonics", userId },
    });
    expect(firstResult.ok).toBe(true);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      surface: "mnemonics",
      inputTokens: 60_000,
      costMicros: 15000,
    });
    expect(await counterStore.hgetall(`aicall:${userId}:2026-12-18`)).toEqual({
      inputTokens: "60000",
      outputTokens: "0",
      calls: "1",
    });

    // Feature 2 (passage): consume reads the same counter and sees the reduced budget
    const passageAfterFirst = await quota.consume({ feature: "passage", userId });
    expect(passageAfterFirst.allowed).toBe(true);
    expect(passageAfterFirst.remaining).toBe(40_000);

    // Another mnemonics call pushes input tokens over the 100k/day cap
    nextInputTokens = 50_000;
    const secondResult = await gateway.generate({
      task: "mnemonic_story",
      prompt,
      context: { surface: "mnemonics", userId },
    });
    expect(secondResult.ok).toBe(true);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({ inputTokens: 50_000, costMicros: 12500 });
    expect((await counterStore.hgetall(`aicall:${userId}:2026-12-18`)).inputTokens).toBe("110000");

    const passageAfterSecond = await quota.consume({ feature: "passage", userId });
    expect(passageAfterSecond).toMatchObject({
      allowed: false,
      reason: "user_budget_exhausted",
      limit: 100_000,
      remaining: 0,
    });
  });
});
