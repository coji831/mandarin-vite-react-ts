/**
 * @file apps/backend/src/modules/ai/gateway/gemini-provider.ts
 * @description `GeminiProvider` adapter over `GeminiClient.generateContent`
 *   (Epic 34 / Story 34-4). One provider id resolves to one model; the gateway
 *   builds providers through an injected factory (composition root owns the
 *   instantiation).
 */

import type { GeminiClient } from "../../../shared/infrastructure/external/GeminiClient.js";

export interface AIProviderRequest {
  promptText: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  responseMimeType?: string;
}

export interface AIProviderResponse {
  text: string;
  finishReason: string | null;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
  model: string;
}

export interface AIProvider {
  readonly id: string;
  readonly kind: string;
  readonly model: string;
  generate(request: AIProviderRequest): Promise<AIProviderResponse>;
}

export interface AIProviderConfig {
  id: string;
  kind: "gemini";
  model: string;
}

export type AIProviderFactory = (config: AIProviderConfig) => AIProvider;

export class GeminiProvider implements AIProvider {
  readonly id: string;
  readonly kind = "gemini" as const;
  readonly model: string;

  constructor(
    private readonly client: GeminiClient,
    config: { id: string; model: string },
  ) {
    this.id = config.id;
    this.model = config.model;
  }

  async generate(request: AIProviderRequest): Promise<AIProviderResponse> {
    const result = await this.client.generateContent({
      prompt: request.promptText,
      model: this.model,
      maxTokens: request.maxTokens,
      temperature: request.temperature,
      timeoutMs: request.timeoutMs,
      responseMimeType: request.responseMimeType,
    });

    return {
      text: result.text,
      finishReason: result.finishReason,
      usage: {
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        totalTokens: result.usage.totalTokens,
      },
      model: result.model,
    };
  }
}
