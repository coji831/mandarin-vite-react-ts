/**
 * @file apps/backend/src/modules/ai/gateway/ai-gateway.ts
 * @description `AIGateway` — the single AI gateway (Epic 34 / Story 34-4).
 *
 *   - Routes by task through `ai.routing.taskProviders` + `ai.routing.providers`.
 *   - Walks the provider chain once (no retry loop); falls back on provider
 *     error, timeout, empty candidates or schema-invalid output.
 *   - Strips markdown fences, parses JSON and validates with the prompt schema.
 *   - Resolves cost rates by routing provider id first, then response/route
 *     model, so a `GEMINI_MODEL` override keeps cost non-zero; warns when no
 *     rate matches.
 *   - Writes exactly one `AICallLog` row per call via `AICallLogWriter`
 *     (accumulated usage/cost across attempts); never throws for provider
 *     failure — returns `ok:false` with the prompt's deterministic fallback.
 *   - Does NOT consume quota (consumers call `IAIQuota.consume` first).
 *   - Prompt text is never written to the application/structured log; only
 *     `promptId` + `promptVersion` are logged. `promptText`/`responseText` live
 *     only in `AICallLog`'s 6-month scrubbed payload tier (D3, D10).
 */

import type { ZodType } from "zod";
import { createLogger } from "../../../shared/utils/logger.js";
import { GeminiTimeoutError } from "../../../shared/infrastructure/external/GeminiClient.js";
import type { AICostRates, AIFlagValueMap, AIProviderRouteConfig } from "../types/ai-flags.js";
import type { AIErrorCode } from "../types/ai-call-log.js";
import type { FeatureFlagStore } from "../services/feature-flag.store.js";
import type { AICallLogWriter } from "../services/ai-call-log-writer.service.js";
import { computeTokenCostMicros, findModelRate } from "../services/ai-cost.js";
import type {
  AICallContext,
  AIGenerateRequest,
  AIGenerateResult,
  IAIGateway,
} from "./ai-gateway.types.js";
import type { AIProvider, AIProviderFactory } from "./gemini-provider.js";

const logger = createLogger("AIGateway");

export interface AIGatewayDeps {
  flags: FeatureFlagStore;
  writer: AICallLogWriter;
  createProvider: AIProviderFactory;
  now?: () => Date;
}

/** Strip an optional markdown code fence and trim whitespace. */
export function stripJsonFences(text: string): string {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (match ? match[1] : text).trim();
}

export type StructuredParseResult<T> = { ok: true; data: T } | { ok: false };

/** Fence-strip → JSON.parse → Zod `safeParse`. */
export function parseStructuredOutput<T>(
  text: string,
  schema: ZodType<T>,
): StructuredParseResult<T> {
  const candidate = stripJsonFences(text);
  if (candidate.length === 0) return { ok: false };
  let json: unknown;
  try {
    json = JSON.parse(candidate);
  } catch {
    return { ok: false };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return { ok: false };
  return { ok: true, data: parsed.data };
}

/**
 * Pick the first key (routing provider id, then response/route model) that has
 * a configured model rate; null when no rate matches.
 */
function resolveCostRateKey(
  providerId: string,
  models: Array<string | null | undefined>,
  rates: AICostRates,
): string | null {
  for (const key of [providerId, ...models]) {
    if (typeof key === "string" && findModelRate(key, rates) !== null) {
      return key;
    }
  }
  return null;
}

/** Classify a thrown provider error into the gateway error taxonomy. */
export function classifyProviderError(error: unknown): AIErrorCode {
  if (error instanceof GeminiTimeoutError) return "timeout";
  if (error instanceof Error) {
    if (error.name === "GeminiTimeoutError" || error.name === "TimeoutError") return "timeout";
    if (error.message === "Request timeout") return "timeout";
  }
  return "provider_error";
}

export class AIGateway implements IAIGateway {
  private readonly now: () => Date;

  constructor(private readonly deps: AIGatewayDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  async generate<T>(request: AIGenerateRequest<T>): Promise<AIGenerateResult<T>> {
    const startedAt = this.now().getTime();
    const { prompt, context, task } = request;

    const taskProviders = await this.deps.flags.get<AIFlagValueMap["ai.routing.taskProviders"]>(
      "ai.routing.taskProviders",
    );
    const providers =
      await this.deps.flags.get<Record<string, AIProviderRouteConfig>>("ai.routing.providers");
    const rates = await this.deps.flags.get<AICostRates>("ai.cost.rates");

    const chain = taskProviders[task] ?? [];

    let attempts = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let totalCostMicros = 0;
    let lastErrorCode: AIErrorCode | null = null;
    let lastModel: string | null = null;
    let lastRawText: string | null = null;

    for (let chainIndex = 0; chainIndex < chain.length; chainIndex += 1) {
      const providerId = chain[chainIndex];
      const route = providers[providerId];
      if (!route || route.kind !== "gemini" || typeof route.model !== "string") {
        // Unknown provider id / unsupported kind — the chain continues.
        continue;
      }

      let provider: AIProvider;
      try {
        provider = this.deps.createProvider({
          id: providerId,
          kind: "gemini",
          model: route.model,
        });
      } catch {
        lastErrorCode = "provider_error";
        continue;
      }

      attempts += 1;
      lastModel = route.model;

      let response;
      try {
        response = await provider.generate({
          promptText: prompt.text,
          maxTokens: request.maxTokens ?? prompt.defaults.maxTokens,
          temperature: request.temperature ?? prompt.defaults.temperature,
          timeoutMs: request.timeoutMs ?? prompt.defaults.timeoutMs,
          responseMimeType: "application/json",
        });
      } catch (error) {
        lastErrorCode = classifyProviderError(error);
        logger.info("AI provider attempt failed", {
          task,
          promptId: prompt.id,
          promptVersion: prompt.version,
          provider: providerId,
          attempt: attempts,
          errorCode: lastErrorCode,
        });
        continue;
      }

      const attemptInput = response.usage.inputTokens;
      const attemptOutput = response.usage.outputTokens;
      totalInputTokens += attemptInput;
      totalOutputTokens += attemptOutput;
      const rateKey = resolveCostRateKey(providerId, [response.model, route.model], rates);
      if (rateKey === null) {
        logger.warn("AI cost rate not configured — recording zero cost for call", {
          task,
          provider: providerId,
          model: response.model,
        });
      }
      totalCostMicros += computeTokenCostMicros(
        rateKey ?? response.model,
        attemptInput,
        attemptOutput,
        rates,
      );
      lastModel = response.model;
      lastRawText = response.text;

      const parsed = parseStructuredOutput(response.text, prompt.schema);
      if (!parsed.ok) {
        lastErrorCode = "schema_invalid";
        logger.info("AI provider output failed schema validation", {
          task,
          promptId: prompt.id,
          promptVersion: prompt.version,
          provider: providerId,
          attempt: attempts,
        });
        continue;
      }

      const latencyMs = Math.max(0, this.now().getTime() - startedAt);
      const fallback = chainIndex > 0;
      const log = await this.deps.writer.record({
        surface: context.surface,
        task,
        userId: context.userId ?? null,
        guestKey: context.guestKey ?? null,
        provider: "gemini",
        model: response.model,
        promptId: prompt.id,
        promptVersion: prompt.version,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        latencyMs,
        schemaValid: true,
        fallback,
        ok: true,
        errorCode: null,
        costMicros: totalCostMicros,
        attempts,
        promptText: prompt.text,
        responseText: response.text,
        requestId: context.requestId ?? null,
      });

      logger.info("AI call completed", {
        task,
        surface: context.surface,
        promptId: prompt.id,
        promptVersion: prompt.version,
        provider: "gemini",
        model: response.model,
        attempts,
        fallback,
        schemaValid: true,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        costMicros: totalCostMicros,
        latencyMs,
      });

      return {
        ok: true,
        data: parsed.data,
        fallbackText: null,
        fallback,
        provider: "gemini",
        model: response.model,
        usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
        latencyMs,
        schemaValid: true,
        attempts,
        log,
      };
    }

    // Every provider in the chain failed (or the chain was empty / unknown).
    const errorCode: AIErrorCode =
      attempts === 1 && lastErrorCode !== null ? lastErrorCode : "all_providers_failed";
    const latencyMs = Math.max(0, this.now().getTime() - startedAt);
    const log = await this.deps.writer.record({
      surface: context.surface,
      task,
      userId: context.userId ?? null,
      guestKey: context.guestKey ?? null,
      provider: "deterministic",
      model: lastModel,
      promptId: prompt.id,
      promptVersion: prompt.version,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      latencyMs,
      schemaValid: false,
      fallback: true,
      ok: false,
      errorCode,
      costMicros: totalCostMicros,
      attempts,
      promptText: prompt.text,
      responseText: lastRawText,
      requestId: context.requestId ?? null,
    });

    logger.info("AI call fell back to deterministic response", {
      task,
      surface: context.surface,
      promptId: prompt.id,
      promptVersion: prompt.version,
      attempts,
      errorCode,
      hasFallbackText: Boolean(prompt.fallbackText),
      latencyMs,
    });

    return {
      ok: false,
      data: null,
      fallbackText: prompt.fallbackText ?? null,
      fallback: true,
      provider: "deterministic",
      model: lastModel,
      usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
      latencyMs,
      schemaValid: false,
      attempts,
      errorCode,
      log,
    };
  }
}

export type { AICallContext };
