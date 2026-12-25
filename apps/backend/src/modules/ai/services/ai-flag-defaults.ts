/**
 * @file apps/backend/src/modules/ai/services/ai-flag-defaults.ts
 * @description Built-in defaults for every `ai.*` flag (Epic 34 / Story 34-2).
 *   Values equal the epic quota table and the OI-5 planning defaults; the
 *   provider map resolves to `config.gemini.model` / `config.gemini.qualityModel`
 *   so a model rename needs no code change. The flag table may start empty: a
 *   missing row returns these values. Cost rates are keyed by routing provider
 *   id (`gemini-3.1-flash-lite` / `gemini-3.1-pro`), not by the resolved model
 *   name, so a `GEMINI_MODEL` / `GEMINI_QUALITY_MODEL` override keeps cost math
 *   non-zero.
 */

import { AI_QUOTA_DEFAULTS } from "@mandarin/shared-types";
import { config } from "../../../shared/config/index.js";
import type { AIFlagValueMap } from "../types/ai-flags.js";

/**
 * Build the built-in defaults. Reads `config.gemini.*` at call time so tests
 * that reload config observe the current env-derived model names.
 */
export function buildAIFlagDefaults(): AIFlagValueMap {
  return {
    "ai.quota.guestAiBucketPerDay": AI_QUOTA_DEFAULTS.guestAiGenerationBucketPerDay,
    "ai.quota.guestFeaturePerDay": { ...AI_QUOTA_DEFAULTS.guestFeaturePerDay },
    "ai.quota.guestConversation": {
      sessionsPerDay: AI_QUOTA_DEFAULTS.guestConversationSessionsPerDay,
      turnsPerSession: AI_QUOTA_DEFAULTS.guestConversationTurnsPerDay,
    },
    "ai.quota.guestTtsPerDay": AI_QUOTA_DEFAULTS.guestTtsGeneratedPerDay,
    "ai.quota.userDailyTokens": {
      input: AI_QUOTA_DEFAULTS.userDailyInputTokens,
      output: AI_QUOTA_DEFAULTS.userDailyOutputTokens,
    },
    "ai.cost.guestDailyBreakerUsd": AI_QUOTA_DEFAULTS.guestDailyBreakerUsd,
    "ai.breaker.guestCacheOnlyUntil": null,
    "ai.alerts.enabled": true,
    "ai.alerts.guestSpendAlertPct": AI_QUOTA_DEFAULTS.guestSpendAlertPct,
    "ai.alerts.featureSpendSpikeMultiplier": AI_QUOTA_DEFAULTS.featureSpendSpikeMultiplier,
    "ai.routing.taskProviders": {
      // Quality tasks → pro then flash-lite; workhorse tasks → flash-lite then pro (D2).
      mnemonic_story: ["gemini-3.1-flash-lite", "gemini-3.1-pro"],
      quiz_feedback: ["gemini-3.1-flash-lite", "gemini-3.1-pro"],
      conversation_turn: ["gemini-3.1-flash-lite", "gemini-3.1-pro"],
      daily_plan_summary: ["gemini-3.1-flash-lite", "gemini-3.1-pro"],
      c17_judge: ["gemini-3.1-flash-lite", "gemini-3.1-pro"],
      passage_generation: ["gemini-3.1-pro", "gemini-3.1-flash-lite"],
      made_for_you: ["gemini-3.1-pro", "gemini-3.1-flash-lite"],
      exam_prep_summary: ["gemini-3.1-pro", "gemini-3.1-flash-lite"],
      explain: ["gemini-3.1-pro", "gemini-3.1-flash-lite"],
    },
    "ai.routing.providers": {
      "gemini-3.1-flash-lite": { kind: "gemini", model: config.gemini.model },
      "gemini-3.1-pro": { kind: "gemini", model: config.gemini.qualityModel },
    },
    "ai.cost.rates": {
      // Google's paid-tier prices. The "pro" provider resolves to flash-lite by default, so it
      // carries the same rate; raise it together with GEMINI_QUALITY_MODEL.
      "gemini-3.1-flash-lite": { inputPer1MUsd: 0.25, outputPer1MUsd: 1.5 },
      "gemini-3.1-pro": { inputPer1MUsd: 0.25, outputPer1MUsd: 1.5 },
      tts: { per1kCharsUsd: 0.016 },
      asr: { perMinuteUsd: 0.0167 },
    },
    "ai.retention.fullPayloadMonths": 6,
    "ai.retention.aggregateMonths": 24,
    "ai.retention.enabled": true,
  };
}
