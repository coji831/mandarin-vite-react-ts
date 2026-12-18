/**
 * @file apps/backend/src/prompts/define-prompt.ts
 * @description Prompt definition + resolved-prompt types and `definePrompt`
 *   (Epic 34 / Story 34-4). A prompt text or schema change is a new `vN+1.ts`
 *   file plus the registry pointer — old files stay.
 */

import type { ZodType } from "zod";
import type { AITask } from "../modules/ai/index.js";

export type { AITask };

export interface PromptDefaults {
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

export interface PromptDefinition<TInput, TOutput> {
  id: string;
  version: string;
  task: AITask;
  build(input: TInput): string;
  schema: ZodType<TOutput>;
  schemaName: string;
  fallbackText?: string;
  defaults: PromptDefaults;
}

/** A prompt with its text already built for one call (gateway input). */
export interface ResolvedPrompt<T = unknown> {
  id: string;
  version: string;
  task: AITask;
  text: string;
  schema: ZodType<T>;
  schemaName: string;
  fallbackText?: string;
  defaults: PromptDefaults;
}

export function definePrompt<TInput, TOutput>(
  definition: PromptDefinition<TInput, TOutput>,
): PromptDefinition<TInput, TOutput> {
  return { ...definition, defaults: { ...definition.defaults } };
}
