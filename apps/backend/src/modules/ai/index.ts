/**
 * @file apps/backend/src/modules/ai/index.ts
 * @description Public barrel of the AI module (Epic 34). Cross-module
 *   consumers (mnemonics, quiz, readers; epics 42/43/44/46) import the
 *   gateway/quota contracts and the prompt resolver from here — never from
 *   another module's internals.
 */

export { AI_GATEWAY, AI_QUOTA } from "./gateway/ai-gateway.types.js";
export type {
  AICallContext,
  AIGenerateRequest,
  AIGenerateResult,
  AIUsageTokens,
  IAIGateway,
  AITask,
} from "./gateway/ai-gateway.types.js";
export { AIGateway } from "./gateway/ai-gateway.js";
export { GeminiProvider } from "./gateway/gemini-provider.js";
export type {
  AIProvider,
  AIProviderConfig,
  AIProviderFactory,
  AIProviderRequest,
  AIProviderResponse,
} from "./gateway/gemini-provider.js";
export { QuotaService } from "./services/quota.service.js";
export { toQuotaHttpException, quotaErrorCodeFor } from "./nest/ai-quota.http.js";
export type { AIQuotaHttpErrorCode } from "./nest/ai-quota.http.js";
export type { AIUsageContext } from "./types/ai-usage.js";
export { buildAIUsageContext } from "./guest/ai-usage-context.js";
export { resolveAIGuestKey } from "./guest/guest-identity.js";
export { computeTtsCostMicros } from "./services/ai-cost.js";
export { FeatureFlagStore, DbFeatureFlagStore } from "./services/feature-flag.store.js";
export { AICallLogWriter } from "./services/ai-call-log-writer.service.js";
export type { AICallLogHandle, AIOutcome, AIOutcomePatch } from "./types/ai-call-log.js";
export { QuotaCounterStore } from "./services/quota-counter.store.js";
export { AiBreakerService } from "./services/ai-breaker.service.js";
export type { AiBreakerStatus } from "./services/ai-breaker.service.js";
export { RagMetricsService, RETRIEVAL_SURFACES } from "./services/rag-metrics.service.js";
export type { RagMetrics } from "./services/rag-metrics.service.js";
export { AICostService } from "./services/ai-cost.service.js";
export { AICostAlertService } from "./services/ai-cost-alert.service.js";
export { AICallRetentionService } from "./services/ai-call-retention.service.js";
export type { AIRetentionResult } from "./services/ai-call-retention.service.js";
export type {
  AICostAlert,
  AICostAlertId,
  AICostBySurface,
  AICostOutcomes,
  AICostSnapshot,
  AICostToday,
  AICostWindow,
} from "./types/ai-cost.js";
export type { AICostRates } from "./types/ai-flags.js";
export { resolvePrompt } from "../../prompts/index.js";
export type { PromptInput, PromptKey, PromptOutput, ResolvedPrompt } from "../../prompts/index.js";
export { AiModule } from "./nest/ai.module.js";
