/**
 * @file apps/backend/src/modules/ai/__tests__/ai-flag-defaults.test.ts
 * @description Unit tests for the built-in `ai.*` flag defaults (Epic 34 /
 *   Story 34-2): quota numbers, $10 breaker, 80 % / 2x alerts, routing,
 *   rates, retention months, kill switch, and the provider map resolving to
 *   `config.gemini.model` / `config.gemini.qualityModel`. Every default must
 *   validate against its per-key Zod schema.
 */
import { describe, it, expect, vi } from "vitest";

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

import { AI_QUOTA_DEFAULTS } from "@mandarin/shared-types";
import { config } from "../../../shared/config/index.js";
import { buildAIFlagDefaults } from "../services/ai-flag-defaults.js";
import { AI_FLAG_SCHEMAS } from "../schemas/ai-flag.schemas.js";
import { AI_FLAG_KEYS } from "../types/ai-flags.js";

describe("ai-flag defaults (Story 34-2)", () => {
  const defaults = buildAIFlagDefaults();

  it("seeds every AI flag key", () => {
    expect(Object.keys(defaults).sort()).toEqual([...AI_FLAG_KEYS].sort());
  });

  it("equals the quota table and the OI-5 planning defaults", () => {
    expect(defaults["ai.quota.guestAiBucketPerDay"]).toBe(5);
    expect(defaults["ai.quota.guestFeaturePerDay"]).toEqual({
      mnemonics: 5,
      quiz_feedback: 3,
      passage: 1,
      made_for_you: 1,
      explain: 5,
    });
    expect(defaults["ai.quota.guestConversation"]).toEqual({
      sessionsPerDay: AI_QUOTA_DEFAULTS.guestConversationSessionsPerDay,
      turnsPerSession: AI_QUOTA_DEFAULTS.guestConversationTurnsPerDay,
    });
    expect(defaults["ai.quota.guestTtsPerDay"]).toBe(2);
    expect(defaults["ai.quota.userDailyTokens"]).toEqual({ input: 100_000, output: 50_000 });
    expect(defaults["ai.cost.guestDailyBreakerUsd"]).toBe(0.5);
    expect(defaults["ai.breaker.guestCacheOnlyUntil"]).toBeNull();
    expect(defaults["ai.alerts.enabled"]).toBe(true);
    expect(defaults["ai.alerts.guestSpendAlertPct"]).toBe(80);
    expect(defaults["ai.alerts.featureSpendSpikeMultiplier"]).toBe(2);
    expect(defaults["ai.retention.fullPayloadMonths"]).toBe(6);
    expect(defaults["ai.retention.aggregateMonths"]).toBe(24);
    expect(defaults["ai.retention.enabled"]).toBe(true);
  });

  it("routes quality tasks pro-then-flash-lite and workhorse tasks flash-lite-then-pro", () => {
    const taskProviders = defaults["ai.routing.taskProviders"];
    expect(taskProviders.passage_generation).toEqual(["gemini-3.1-pro", "gemini-3.1-flash-lite"]);
    expect(taskProviders.made_for_you).toEqual(["gemini-3.1-pro", "gemini-3.1-flash-lite"]);
    expect(taskProviders.exam_prep_summary).toEqual(["gemini-3.1-pro", "gemini-3.1-flash-lite"]);
    expect(taskProviders.explain).toEqual(["gemini-3.1-pro", "gemini-3.1-flash-lite"]);
    expect(taskProviders.mnemonic_story).toEqual(["gemini-3.1-flash-lite", "gemini-3.1-pro"]);
    expect(taskProviders.quiz_feedback).toEqual(["gemini-3.1-flash-lite", "gemini-3.1-pro"]);
    expect(taskProviders.conversation_turn).toEqual(["gemini-3.1-flash-lite", "gemini-3.1-pro"]);
    expect(taskProviders.daily_plan_summary).toEqual(["gemini-3.1-flash-lite", "gemini-3.1-pro"]);
    expect(taskProviders.c17_judge).toEqual(["gemini-3.1-flash-lite", "gemini-3.1-pro"]);
  });

  it("resolves the provider map to config.gemini.model and config.gemini.qualityModel", () => {
    expect(defaults["ai.routing.providers"]).toEqual({
      "gemini-3.1-flash-lite": { kind: "gemini", model: config.gemini.model },
      "gemini-3.1-pro": { kind: "gemini", model: config.gemini.qualityModel },
    });
    expect(config.gemini.qualityModel).toBe("models/gemini-3.1-flash-lite");
  });

  it("seeds the cost rates keyed by provider id (flash-lite, pro, tts, asr)", () => {
    expect(defaults["ai.cost.rates"]).toEqual({
      "gemini-3.1-flash-lite": { inputPer1MUsd: 0.25, outputPer1MUsd: 1.5 },
      "gemini-3.1-pro": { inputPer1MUsd: 0.25, outputPer1MUsd: 1.5 },
      tts: { per1kCharsUsd: 0.016 },
      asr: { perMinuteUsd: 0.0167 },
    });
  });

  it("keeps provider-id cost rate keys when GEMINI_MODEL / GEMINI_QUALITY_MODEL are overridden", async () => {
    const prevModel = process.env.GEMINI_MODEL;
    const prevQualityModel = process.env.GEMINI_QUALITY_MODEL;
    try {
      process.env.GEMINI_MODEL = "models/custom-flash";
      process.env.GEMINI_QUALITY_MODEL = "models/custom-pro";
      vi.resetModules();
      const { buildAIFlagDefaults: buildWithOverride } =
        await import("../services/ai-flag-defaults.js");
      const overridden = buildWithOverride();

      expect(overridden["ai.routing.providers"]).toEqual({
        "gemini-3.1-flash-lite": { kind: "gemini", model: "models/custom-flash" },
        "gemini-3.1-pro": { kind: "gemini", model: "models/custom-pro" },
      });
      expect(overridden["ai.cost.rates"]).toMatchObject({
        "gemini-3.1-flash-lite": { inputPer1MUsd: 0.25, outputPer1MUsd: 1.5 },
        "gemini-3.1-pro": { inputPer1MUsd: 0.25, outputPer1MUsd: 1.5 },
      });
    } finally {
      if (prevModel === undefined) {
        delete process.env.GEMINI_MODEL;
      } else {
        process.env.GEMINI_MODEL = prevModel;
      }
      if (prevQualityModel === undefined) {
        delete process.env.GEMINI_QUALITY_MODEL;
      } else {
        process.env.GEMINI_QUALITY_MODEL = prevQualityModel;
      }
      vi.resetModules();
    }
  });

  it("validates every default against its per-key schema", () => {
    for (const key of AI_FLAG_KEYS) {
      const result = AI_FLAG_SCHEMAS[key].safeParse(defaults[key]);
      expect(result.success, `default for ${key} failed schema validation`).toBe(true);
    }
  });
});
