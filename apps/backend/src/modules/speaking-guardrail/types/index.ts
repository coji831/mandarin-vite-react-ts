/**
 * @file apps/backend/src/modules/speaking-guardrail/types/index.ts
 * @description Module-local types for the speaking guardrail (Epic 37 / Story 37-2).
 */
import type { SpeakingSessionType } from "@mandarin/shared-types";

/** One persisted speaking log row, as the repository returns it. */
export interface SpeakingLogRecord {
  id: string;
  userId: string;
  sessionType: SpeakingSessionType;
  minutes: number;
  completedAt: Date;
  isoWeekKey: string;
  clientLogId: string;
}

/** Input for inserting a speaking log row (the week key is already computed). */
export interface CreateSpeakingLogInput {
  userId: string;
  sessionType: SpeakingSessionType;
  minutes: number;
  completedAt: Date;
  isoWeekKey: string;
  clientLogId: string;
}

/** Validated log input handed from the controller to the service. */
export interface LogSpeakingInput {
  clientLogId: string;
  sessionType: SpeakingSessionType;
  durationMinutes: number;
  completedAt: Date;
}

/** Thrown by the controller-boundary validators; maps to 400 `VALIDATION_ERROR`. */
export class SpeakingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpeakingValidationError";
  }
}
