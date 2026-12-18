/**
 * @file apps/backend/src/shared/infrastructure/external/GeminiService.ts
 * @description Application-level AI service wrapping GeminiClient.
 *
 * External Service layer (Tier 1) — adds timeout, retry, fallback, and
 * sanitization on top of the raw GeminiClient (Tier 0 external client layer).
 * Business-free and parametric: this is a shared resilient wrapper, not a
 * capability module (the 5-criteria test does not trip — see
 * docs/knowledge-base/backend/backend-shared-kernel-layer.md).
 *
 * Relocated from the retired shared services directory (shared now holds zero
 * capability logic).
 *
 * Consumers: MnemonicsService, HealthController, quiz feedback routes
 */

import { createLogger } from "../../utils/logger.js";
import { timeoutPromise } from "../../utils/promise.js";
import { GeminiClient } from "./GeminiClient.js";
import { GeminiError } from "../../errors/gemini-errors.js";
import { DEFAULT_FALLBACK } from "../../constants/ai.js";

// Backward-compatible re-export: the prompt layer imports the neutral constant.
export { DEFAULT_FALLBACK };

const logger = createLogger("GeminiService");

const DEFAULT_TIMEOUT = 10_000; // 10 seconds
const MAX_OUTPUT_LENGTH = 500;

export interface GeminiServiceOptions {
  temperature?: number;
  maxTokens?: number;
  timeout?: number;
}

/**
 * Application-level Gemini service with timeout, retry, and fallback.
 */
export class GeminiService {
  private client: GeminiClient;

  constructor(client: GeminiClient) {
    this.client = client;
  }

  /**
   * Generate text with timeout and fallback.
   */
  async generateText(prompt: string, options?: GeminiServiceOptions): Promise<string> {
    const timeout = options?.timeout ?? DEFAULT_TIMEOUT;
    const genOptions = {
      temperature: options?.temperature,
      maxTokens: options?.maxTokens,
    };

    try {
      const result = await Promise.race([
        this.client.generateText(prompt, genOptions),
        timeoutPromise(timeout),
      ]);
      return result.trim().substring(0, MAX_OUTPUT_LENGTH);
    } catch (error) {
      logger.error("Gemini API call failed", error);
      return DEFAULT_FALLBACK;
    }
  }

  /**
   * Generate text without truncation or fallback.
   * Use when the caller needs the full response, structured output,
   * or wants to handle errors themselves.
   * Throws GeminiError on failure.
   */
  async generateRaw(prompt: string, options?: GeminiServiceOptions): Promise<string> {
    const timeout = options?.timeout ?? 30_000; // 30s default (longer for passages)
    const genOptions = {
      temperature: options?.temperature,
      maxTokens: options?.maxTokens ?? 1024,
    };

    try {
      const result = await Promise.race([
        this.client.generateText(prompt, genOptions),
        timeoutPromise(timeout),
      ]);
      return result.trim();
    } catch (error) {
      logger.error("Gemini API raw call failed", error);
      throw new GeminiError("Gemini API call failed", { cause: error });
    }
  }

  /**
   * Health check — calls Gemini API with a simple prompt.
   *
   * Story 24-17 probe gate: when `HEALTH_PROBE_EXTERNAL=false` (PR/preview
   * environments), short-circuits to `false` without making a paid Gemini API
   * call or needing SA credentials. The `/health` envelope stays 200 — it just
   * reports `services.gemini: false`.
   */
  async healthCheck(): Promise<boolean> {
    if (process.env.HEALTH_PROBE_EXTERNAL === "false") {
      return false;
    }
    try {
      const result = await Promise.race([this.client.healthCheck(), timeoutPromise(5_000)]);
      return result;
    } catch {
      return false;
    }
  }
}
