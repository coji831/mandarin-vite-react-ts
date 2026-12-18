/**
 * @file apps/backend/src/modules/ai/types/ai-flags.ts
 * @description Typed AI feature-flag key/value contract (Epic 34 / Story 34-2).
 *   Mirrors the `ai.*` flag table of the epic README; every tunable quota,
 *   breaker, alert, routing, rate and retention value lives behind these keys.
 */

import type { AITask } from "./ai-tasks.js";

/** Per-guest-feature daily sub-caps on the shared guest AI bucket. */
export interface AIGuestFeatureCaps {
  mnemonics: number;
  quiz_feedback: number;
  passage: number;
  made_for_you: number;
  explain: number;
}

/** Guest conversation demo meters. */
export interface AIGuestConversationCaps {
  sessionsPerDay: number;
  turnsPerSession: number;
}

/** Registered-user daily token budget. */
export interface AIUserDailyTokenCaps {
  input: number;
  output: number;
}

/** Route target for one provider id in `ai.routing.providers`. */
export interface AIProviderRouteConfig {
  kind: "gemini";
  model: string;
}

/** Per-1M-token vendor rate for a Gemini model. */
export interface AIModelRate {
  inputPer1MUsd: number;
  outputPer1MUsd: number;
}

/** Per-1k-character TTS rate. */
export interface AITtsRate {
  per1kCharsUsd: number;
}

/** Per-minute ASR rate. */
export interface AAsrRate {
  perMinuteUsd: number;
}

/** Flat rate map: routing provider-id (or model) keys + `tts` + `asr` (planning defaults). */
export type AICostRates = Record<string, AIModelRate | AITtsRate | AAsrRate>;

export interface AIFlagValueMap {
  "ai.quota.guestAiBucketPerDay": number;
  "ai.quota.guestFeaturePerDay": AIGuestFeatureCaps;
  "ai.quota.guestConversation": AIGuestConversationCaps;
  "ai.quota.guestTtsPerDay": number;
  "ai.quota.userDailyTokens": AIUserDailyTokenCaps;
  "ai.cost.guestDailyBreakerUsd": number;
  "ai.breaker.guestCacheOnlyUntil": string | null;
  "ai.alerts.enabled": boolean;
  "ai.alerts.guestSpendAlertPct": number;
  "ai.alerts.featureSpendSpikeMultiplier": number;
  "ai.routing.taskProviders": Partial<Record<AITask, string[]>>;
  "ai.routing.providers": Record<string, AIProviderRouteConfig>;
  "ai.cost.rates": AICostRates;
  "ai.retention.fullPayloadMonths": number;
  "ai.retention.aggregateMonths": number;
  "ai.retention.enabled": boolean;
}

export type AIFlagKey = keyof AIFlagValueMap;

/** Every flag key (stable order) — used by `snapshot()` and defaults tests. */
export const AI_FLAG_KEYS = [
  "ai.quota.guestAiBucketPerDay",
  "ai.quota.guestFeaturePerDay",
  "ai.quota.guestConversation",
  "ai.quota.guestTtsPerDay",
  "ai.quota.userDailyTokens",
  "ai.cost.guestDailyBreakerUsd",
  "ai.breaker.guestCacheOnlyUntil",
  "ai.alerts.enabled",
  "ai.alerts.guestSpendAlertPct",
  "ai.alerts.featureSpendSpikeMultiplier",
  "ai.routing.taskProviders",
  "ai.routing.providers",
  "ai.cost.rates",
  "ai.retention.fullPayloadMonths",
  "ai.retention.aggregateMonths",
  "ai.retention.enabled",
] as const satisfies readonly AIFlagKey[];
