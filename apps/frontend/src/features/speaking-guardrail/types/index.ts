/**
 * @file types/index.ts
 * @description Speaking-guardrail types — re-exports of the shared contracts
 * (Epic 37 Story 37-1) plus the hook result shapes.
 */
import type { SpeakingLogRequest, SpeakingStatus } from "@mandarin/shared-types";

export type {
  SpeakingLogRequest,
  SpeakingLogResponse,
  SpeakingSessionType,
  SpeakingStatus,
  SpeakingTargetRequest,
  SpeakingTutorLink,
  SpeakingWordAction,
  SpeakingWordsRequest,
} from "@mandarin/shared-types";

/** Outcome of one log call: sent, kept for replay, guest-local, or rejected (not kept). */
export type LogSpeakingOutcome = "saved" | "queued" | "guest" | "failed";

/** Caller-supplied fields; `clientLogId` and `completedAt` are generated when absent. */
export type LogSpeakingInput = Pick<SpeakingLogRequest, "sessionType" | "durationMinutes"> &
  Partial<Pick<SpeakingLogRequest, "clientLogId" | "completedAt">>;

export interface UseSpeakingStatusResult {
  /** Last known status; kept when a refresh fails. Null until the first success (and for guests). */
  status: SpeakingStatus | null;
  isLoading: boolean;
  /** True when the latest fetch failed; `status` still holds the last known value. */
  hasError: boolean;
  /** Session-local minutes for a guest; 0 for an authenticated learner. */
  guestWeekMinutes: number;
  refresh: () => Promise<void>;
}

export interface UseLogSpeakingResult {
  log: (input: LogSpeakingInput) => Promise<LogSpeakingOutcome>;
  isSubmitting: boolean;
  /** Entries waiting in the localStorage queue. */
  pendingCount: number;
  flush: () => Promise<void>;
}

/** Router state `/speak` arrives with from the prompt screen (Epic 56 Story 56-5). */
export interface SpeakRouteState {
  /** "Can't speak now" was pressed. */
  speakLater?: boolean;
  /** The prompt just finished with Done: the hub opens its log sheet. */
  donePromptId?: string;
}
