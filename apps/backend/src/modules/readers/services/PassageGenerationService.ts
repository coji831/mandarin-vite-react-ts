/**
 * @file modules/readers/services/PassageGenerationService.ts
 * @description Domain service for AI-generated reading passages (Epic 34 /
 *   Story 34-6: routed through `IAIGateway` + the `passage_generation` prompt;
 *   `GeminiService` is no longer referenced).
 */

import { resolvePrompt, type IAIGateway } from "../../ai/index.js";
import { currentRequestId } from "../../../shared/observability/request-context.js";
import { PassageGenerationError } from "../types/readers-errors.js";
import { createLogger } from "../../../shared/utils/logger.js";

const logger = createLogger("PassageGenerationService");

export interface PassageResult {
  sentences: Array<{ index: number; text: string }>;
}

export interface PassageGenerationRequest {
  topic: string;
  hskLevel: number;
  userId: string;
}

export class PassageGenerationService {
  constructor(private readonly aiGateway: IAIGateway) {}

  /**
   * Generate a passage through the shared AI gateway. The gateway validates
   * the structured `{ sentences }` output; `ok:false` (all providers failed /
   * schema invalid, no fallback text for passages) throws
   * `PassageGenerationError` → controller 502 GENERATION_ERROR.
   */
  async generatePassage(input: PassageGenerationRequest): Promise<PassageResult> {
    const prompt = resolvePrompt("passage_generation", {
      topic: input.topic,
      hskLevel: input.hskLevel,
    });

    logger.info("Generating passage via AI gateway", {
      promptId: prompt.id,
      promptVersion: prompt.version,
    });

    const result = await this.aiGateway.generate({
      task: "passage_generation",
      prompt,
      context: {
        surface: "passage",
        userId: input.userId,
        requestId: currentRequestId() ?? null,
      },
    });

    if (!result.ok || !result.data) {
      throw new PassageGenerationError(
        `Failed to generate passage: ${result.errorCode ?? "provider_error"}`,
      );
    }

    const sentences = result.data.sentences;
    if (!sentences || sentences.length === 0) {
      throw new PassageGenerationError("Generated passage has no sentences");
    }

    logger.info(`Passage generated with ${sentences.length} sentences`);
    return { sentences };
  }
}
