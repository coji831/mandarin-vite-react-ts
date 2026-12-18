/**
 * @file apps/backend/src/modules/ai/services/ai-cost.ts
 * @description Cost math for AI calls (Epic 34 / Stories 34-4, 34-10).
 *   `costMicros = round(inputTokens × inputPer1MUsd + outputTokens ×
 *   outputPer1MUsd)` — per-1M-token USD rates times token counts directly give
 *   integer micro-USD (1 USD = 1e6 micros). Rates are keyed by routing provider
 *   id (falling back to the resolved model name), so a `GEMINI_MODEL` override
 *   never zeroes the cost.
 */

import type { AICostRates, AIModelRate } from "../types/ai-flags.js";

function isModelRate(rate: unknown): rate is AIModelRate {
  return (
    typeof rate === "object" &&
    rate !== null &&
    typeof (rate as AIModelRate).inputPer1MUsd === "number" &&
    typeof (rate as AIModelRate).outputPer1MUsd === "number"
  );
}

/** Resolve a model rate entry from the flat rate map (null when absent/invalid). */
export function findModelRate(model: string, rates: AICostRates): AIModelRate | null {
  const rate = rates[model];
  return isModelRate(rate) ? rate : null;
}

/** Token cost in micro-USD for a resolved rate (0 when the rate is missing). */
function tokenCostMicrosForRate(
  rate: AIModelRate | null,
  inputTokens: number,
  outputTokens: number,
): number {
  if (rate === null) return 0;
  return Math.round(inputTokens * rate.inputPer1MUsd + outputTokens * rate.outputPer1MUsd);
}

/** Token cost in micro-USD for one provider call (0 when the model has no rate). */
export function computeTokenCostMicros(
  model: string,
  inputTokens: number,
  outputTokens: number,
  rates: AICostRates,
): number {
  return tokenCostMicrosForRate(findModelRate(model, rates), inputTokens, outputTokens);
}
