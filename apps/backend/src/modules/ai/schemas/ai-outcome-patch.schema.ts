/**
 * @file apps/backend/src/modules/ai/schemas/ai-outcome-patch.schema.ts
 * @description Strict Zod validation for `AICallLogWriter.recordOutcome`
 *   patches (Epic 34 / Story 34-9): `outcome` is the closed union and the
 *   three booleans are optional; unknown keys are rejected.
 */

import { z } from "zod";
import { AI_OUTCOMES, type AIOutcomePatch } from "../types/ai-call-log.js";

export const aiOutcomePatchSchema = z
  .object({
    outcome: z.enum(AI_OUTCOMES),
    retrievalHit: z.boolean().optional(),
    lowConfidence: z.boolean().optional(),
    redirect: z.boolean().optional(),
  })
  .strict();

export type AIOutcomePatchParseResult =
  { success: true; data: AIOutcomePatch } | { success: false; error: z.ZodError };

export function parseAIOutcomePatch(input: unknown): AIOutcomePatchParseResult {
  const parsed = aiOutcomePatchSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error };
  }
  const { outcome, retrievalHit, lowConfidence, redirect } = parsed.data;
  return {
    success: true,
    data: {
      outcome,
      ...(retrievalHit === undefined ? {} : { retrievalHit }),
      ...(lowConfidence === undefined ? {} : { lowConfidence }),
      ...(redirect === undefined ? {} : { redirect }),
    },
  };
}
