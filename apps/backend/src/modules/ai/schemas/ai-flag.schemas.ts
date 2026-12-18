/**
 * @file apps/backend/src/modules/ai/schemas/ai-flag.schemas.ts
 * @description Per-key Zod validation for the AI feature-flag store (Epic 34 /
 *   Story 34-2). Every DB value read through `FeatureFlagStore` is validated
 *   against the schema for its key; an invalid value logs + falls back to the
 *   built-in default (fail-open).
 */

import { z } from "zod";
import { AI_TASKS } from "../types/ai-tasks.js";
import type { AIFlagKey, AIFlagValueMap } from "../types/ai-flags.js";

const nonNegativeNumber = z.number().finite().min(0);
const nonNegativeInt = z.number().int().min(0);

const guestFeatureCapsSchema = z
  .object({
    mnemonics: nonNegativeInt,
    quiz_feedback: nonNegativeInt,
    passage: nonNegativeInt,
    made_for_you: nonNegativeInt,
    explain: nonNegativeInt,
  })
  .strict();

const guestConversationSchema = z
  .object({
    sessionsPerDay: nonNegativeInt,
    turnsPerSession: nonNegativeInt,
  })
  .strict();

const userDailyTokensSchema = z
  .object({
    input: nonNegativeInt,
    output: nonNegativeInt,
  })
  .strict();

const taskProvidersSchema = z.record(z.enum(AI_TASKS), z.array(z.string().min(1)).min(1));

const providerRouteSchema = z
  .object({
    kind: z.literal("gemini"),
    model: z.string().min(1),
  })
  .strict();

const modelRateSchema = z
  .object({
    inputPer1MUsd: nonNegativeNumber,
    outputPer1MUsd: nonNegativeNumber,
  })
  .strict();

const ttsRateSchema = z.object({ per1kCharsUsd: nonNegativeNumber }).strict();
const asrRateSchema = z.object({ perMinuteUsd: nonNegativeNumber }).strict();

const costRatesSchema = z.record(
  z.string().min(1),
  z.union([modelRateSchema, ttsRateSchema, asrRateSchema]),
);

/** Per-key Zod schema map — one entry for every `AIFlagKey`. */
export const AI_FLAG_SCHEMAS = {
  "ai.quota.guestAiBucketPerDay": nonNegativeInt,
  "ai.quota.guestFeaturePerDay": guestFeatureCapsSchema,
  "ai.quota.guestConversation": guestConversationSchema,
  "ai.quota.guestTtsPerDay": nonNegativeInt,
  "ai.quota.userDailyTokens": userDailyTokensSchema,
  "ai.cost.guestDailyBreakerUsd": nonNegativeNumber,
  "ai.breaker.guestCacheOnlyUntil": z.string().datetime({ offset: true }).nullable(),
  "ai.alerts.enabled": z.boolean(),
  "ai.alerts.guestSpendAlertPct": z.number().finite().min(0).max(100),
  "ai.alerts.featureSpendSpikeMultiplier": nonNegativeNumber,
  "ai.routing.taskProviders": taskProvidersSchema,
  "ai.routing.providers": z.record(z.string().min(1), providerRouteSchema),
  "ai.cost.rates": costRatesSchema,
  "ai.retention.fullPayloadMonths": z.number().int().min(1).max(240),
  "ai.retention.aggregateMonths": z.number().int().min(1).max(240),
  "ai.retention.enabled": z.boolean(),
} satisfies { [K in AIFlagKey]: z.ZodType<AIFlagValueMap[K]> };

/** True when `key` is one of the known `ai.*` flag keys. */
export function isAIFlagKey(key: unknown): key is AIFlagKey {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(AI_FLAG_SCHEMAS, key);
}
