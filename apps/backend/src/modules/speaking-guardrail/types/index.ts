/**
 * @file apps/backend/src/modules/speaking-guardrail/types/index.ts
 * @description Module-local types for the speaking guardrail (Epic 37 / Story 37-2).
 */
import type { SpeakingPhrasePrompt } from "@mandarin/shared-constants";
import type {
  ActivityEventInput,
  SpeakingSessionType,
  SpeakingWordAction,
} from "@mandarin/shared-types";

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

/** Validated heard/said input: the prompt is resolved from the server's own list. */
export interface MarkSpeakingWordsInput {
  prompt: SpeakingPhrasePrompt;
  action: SpeakingWordAction;
}

/** Thrown by the controller-boundary validators; maps to 400 `VALIDATION_ERROR`. */
export class SpeakingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpeakingValidationError";
  }
}

/** The nudge kinds stored in `SpeakingNudge.kind`. */
export type SpeakingNudgeKind = "zero_output" | "below_pace";

/** Reads the learner's track (satisfied by `LearnerTrackService` from the progression barrel). */
export interface LearnerTrackReader {
  getTrack(userId: string): Promise<string | null>;
}

/** Writes activity events (satisfied by `ActivityService` from the activity barrel). */
export interface SpeakingActivityRecorder {
  record(userId: string, event: ActivityEventInput): void;
}

/** Whether the learner did SRS or reading work in a UTC window `[from, to)`. */
export interface LearningActivityReader {
  hasActivityBetween(userId: string, from: Date, to: Date): Promise<boolean>;
}

/** Collaborators the service reads through other modules' barrels. */
export interface SpeakingGuardrailDependencies {
  learnerTrack: LearnerTrackReader;
  activity: SpeakingActivityRecorder;
  learningActivity: LearningActivityReader;
}
