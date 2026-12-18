/**
 * @file apps/backend/src/modules/ai/types/ai-call-log.ts
 * @description `AICallLog` entry/handle types (Epic 34 / Story 34-3). The
 *   writer validates every entry via the strict Zod schema; usage defaults to
 *   zero, `costMicros` to 0 and `attempts` to 1 (`attempts: 0` is valid for an
 *   empty provider chain).
 */

import type { AIFeature } from "@mandarin/shared-types";
import type { AITask } from "./ai-tasks.js";

/** Gateway error classification recorded on the row. */
export const AI_ERROR_CODES = [
  "provider_error",
  "timeout",
  "schema_invalid",
  "all_providers_failed",
] as const;
export type AIErrorCode = (typeof AI_ERROR_CODES)[number];

/** Row provider values (the vendor adapter kind or the deterministic fallback). */
export const AI_CALL_LOG_PROVIDERS = ["gemini", "google_tts", "deterministic"] as const;
export type AICallLogProvider = (typeof AI_CALL_LOG_PROVIDERS)[number];

/** Handle returned by the write path — the row identity + server `createdAt`. */
export interface AICallLogHandle {
  id: string;
  createdAt: string;
}

/**
 * Input accepted by `AICallLogWriter.record`. Usage / cost / attempts are
 * optional so an empty-usage call records zeros; every other field mirrors the
 * `AICallLog` columns (no PII keys, no audio).
 */
export interface AICallLogEntry {
  surface: AIFeature;
  task: AITask;
  userId?: string | null;
  guestKey?: string | null;
  provider: AICallLogProvider;
  model?: string | null;
  promptId: string;
  promptVersion: string;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs: number;
  schemaValid: boolean;
  fallback: boolean;
  ok: boolean;
  errorCode?: AIErrorCode | null;
  costMicros?: number;
  attempts?: number;
  promptText?: string | null;
  responseText?: string | null;
  requestId?: string | null;
}

/** Parsed + defaulted entry produced by `parseAICallLogEntry`. */
export interface AICallLogRecord {
  surface: AIFeature;
  task: AITask;
  userId: string | null;
  guestKey: string | null;
  provider: AICallLogProvider;
  model: string | null;
  promptId: string;
  promptVersion: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  schemaValid: boolean;
  fallback: boolean;
  ok: boolean;
  errorCode: AIErrorCode | null;
  costMicros: number;
  attempts: number;
  promptText: string | null;
  responseText: string | null;
  requestId: string | null;
}

/** Insert payload handed to `AICallLogRepository.insert` (`id` pre-generated). */
export interface AICallLogInsert extends AICallLogRecord {
  id: string;
}

// ─── Outcome linkage (Epic 34 / Story 34-9) ─────────────────────────────────

/** Closed outcome vocabulary recorded on an `AICallLog` row. */
export const AI_OUTCOMES = [
  "accepted",
  "rejected",
  "low_confidence",
  "redirect",
  "abandoned",
] as const;
export type AIOutcome = (typeof AI_OUTCOMES)[number];

/** Outcome patch accepted by `AICallLogWriter.recordOutcome`. */
export interface AIOutcomePatch {
  outcome: AIOutcome;
  retrievalHit?: boolean;
  lowConfidence?: boolean;
  redirect?: boolean;
}

/** Bounded aggregate counts returned by `AICallLogRepository.aggregateOutcomes`. */
export interface AICallLogOutcomeAggregate {
  sample: number;
  schemaValidCount: number;
  retrievalDenominator: number;
  retrievalHitCount: number;
  outcomeDenominator: number;
  redirectCount: number;
}

/** Per-surface aggregate row returned by `AICallLogRepository.aggregateBySurface`. */
export interface AICallLogSurfaceAggregate {
  surface: string;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  costMicros: number;
  fallbackCount: number;
  schemaValidCount: number;
  latencyMsSum: number;
}
