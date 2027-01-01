/**
 * @file apps/backend/src/modules/speaking-guardrail/nest/speaking-guardrail-validation.ts
 * @description Controller-boundary validation for the speaking guardrail
 * routes (Epic 37 / Story 37-2). Fail-fast: each parser returns a typed value
 * or throws `SpeakingValidationError`.
 */
import { SPEAKING_PHRASE_PROMPTS, SPEAKING_SESSION_TYPES } from "@mandarin/shared-constants";
import type { SpeakingSessionType, SpeakingTargetRequest } from "@mandarin/shared-types";
import {
  SpeakingValidationError,
  type LogSpeakingInput,
  type MarkSpeakingWordsInput,
} from "../types/index.js";

/** A logged session, prompt or external, is 1..240 minutes. */
export const SPEAKING_LOG_MIN_MINUTES = 1;
export const SPEAKING_LOG_MAX_MINUTES = 240;
/** Tolerated client clock skew when checking "not in the future". */
export const SPEAKING_FUTURE_SKEW_MS = 60_000;
const CLIENT_LOG_ID_MAX_LENGTH = 128;

function asRecord(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new SpeakingValidationError("Request body must be a JSON object");
  }
  return body as Record<string, unknown>;
}

export function parseLogBody(body: unknown, now: Date = new Date()): LogSpeakingInput {
  const record = asRecord(body);

  const clientLogId = record.clientLogId;
  if (
    typeof clientLogId !== "string" ||
    clientLogId.trim().length === 0 ||
    clientLogId.length > CLIENT_LOG_ID_MAX_LENGTH
  ) {
    throw new SpeakingValidationError("clientLogId must be a non-empty string");
  }

  const sessionType = record.sessionType;
  if (
    sessionType !== SPEAKING_SESSION_TYPES.PROMPT &&
    sessionType !== SPEAKING_SESSION_TYPES.EXTERNAL
  ) {
    throw new SpeakingValidationError("sessionType must be prompt or external");
  }

  const duration = record.durationMinutes;
  if (typeof duration !== "number" || !Number.isInteger(duration)) {
    throw new SpeakingValidationError("durationMinutes must be a whole number");
  }
  if (duration < SPEAKING_LOG_MIN_MINUTES || duration > SPEAKING_LOG_MAX_MINUTES) {
    throw new SpeakingValidationError(
      `durationMinutes must be ${SPEAKING_LOG_MIN_MINUTES} to ${SPEAKING_LOG_MAX_MINUTES}`,
    );
  }

  const rawCompletedAt = record.completedAt;
  if (typeof rawCompletedAt !== "string") {
    throw new SpeakingValidationError("completedAt must be an ISO date string");
  }
  const completedAt = new Date(rawCompletedAt);
  if (Number.isNaN(completedAt.getTime())) {
    throw new SpeakingValidationError("completedAt must be an ISO date string");
  }
  if (completedAt.getTime() > now.getTime() + SPEAKING_FUTURE_SKEW_MS) {
    throw new SpeakingValidationError("completedAt must not be in the future");
  }

  return {
    clientLogId,
    sessionType: sessionType as SpeakingSessionType,
    durationMinutes: duration,
    completedAt,
  };
}

export function parseTargetBody(body: unknown): SpeakingTargetRequest {
  const record = asRecord(body);
  const targetMinutes = record.targetMinutes;
  if (typeof targetMinutes !== "number" || !Number.isInteger(targetMinutes)) {
    throw new SpeakingValidationError("targetMinutes must be a whole number");
  }
  return { targetMinutes };
}

export function parseWordsBody(body: unknown): MarkSpeakingWordsInput {
  const record = asRecord(body);
  const prompt = SPEAKING_PHRASE_PROMPTS.find((candidate) => candidate.id === record.promptId);
  if (!prompt) {
    throw new SpeakingValidationError("promptId must name a speaking prompt");
  }
  const action = record.action;
  if (action !== "heard" && action !== "said") {
    throw new SpeakingValidationError("action must be heard or said");
  }
  return { prompt, action };
}
