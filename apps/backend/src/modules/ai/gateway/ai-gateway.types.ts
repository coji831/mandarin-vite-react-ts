/**
 * @file apps/backend/src/modules/ai/gateway/ai-gateway.types.ts
 * @description `IAIGateway` seam contract (Epic 34 / Story 34-4). The gateway
 *   never throws for provider failure and writes exactly one `AICallLog` row
 *   per call; it does NOT consume quota (consumers call `IAIQuota.consume`
 *   first). DI tokens are string tokens with `useFactory` providers.
 */

import type { AIFeature } from "@mandarin/shared-types";
import type { ResolvedPrompt } from "../../../prompts/index.js";
import type { AITask } from "../types/ai-tasks.js";
import type { AICallLogHandle, AIErrorCode } from "../types/ai-call-log.js";

export type { AITask };

export const AI_GATEWAY = "AI_GATEWAY";
export const AI_QUOTA = "AI_QUOTA";

export interface AICallContext {
  surface: AIFeature;
  userId?: string | null;
  guestKey?: string | null;
  idempotencyKey?: string | null;
  requestId?: string | null;
}

export interface AIGenerateRequest<T> {
  task: AITask;
  prompt: ResolvedPrompt<T>;
  context: AICallContext;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

export interface AIUsageTokens {
  inputTokens: number;
  outputTokens: number;
}

export interface AIGenerateResult<T> {
  ok: boolean;
  data: T | null;
  fallbackText: string | null;
  fallback: boolean;
  provider: string;
  model: string | null;
  usage: AIUsageTokens;
  latencyMs: number;
  schemaValid: boolean;
  attempts: number;
  errorCode?: AIErrorCode;
  log: AICallLogHandle;
}

export interface IAIGateway {
  generate<T>(request: AIGenerateRequest<T>): Promise<AIGenerateResult<T>>;
}
