/**
 * @file apps/backend/src/modules/speech-scoring/types/index.ts
 * @description Scoring seam types (Epic 31 / Story 31-2) and the stored
 * scoring attempt shape (Story 31-3).
 */
import type { ToneF0Sample, ToneGateFailingPair, ToneScoreVerdict } from "@mandarin/shared-types";

/** The three per-drill scoring modes the seam serves. */
export type ScoringMode = "gate" | "shadowing" | "read-aloud";

/**
 * Raw audio for one take, held in memory only for the duration of the score
 * and wiped immediately afterwards (F-02 — never stored, cached or shared).
 */
export interface EphemeralAudio {
  buffer: Buffer;
  mimeType: string;
  filename: string;
}

/** Hybrid seam input: client F0 observations + ephemeral audio for one drill. */
export interface ToneScoringInput {
  mode: ScoringMode;
  drillId: string;
  pinyin: string;
  tonePattern: string;
  f0: ToneF0Sample[];
  audio: EphemeralAudio;
}

/**
 * The scoring seam. Implementations return only a server-computed verdict —
 * no implementation may invent a fallback pass.
 */
export interface ToneScorer {
  score(input: ToneScoringInput): Promise<ToneScoreVerdict>;
}

/** The two speaking formats (A1 shadowing, A2 read-aloud). */
export type SpeakingAttemptFormat = "shadowing" | "read-aloud";

/** Validated input for `SpeakingAttemptsService.submitSpeakingAttempt`. */
export interface SubmitSpeakingAttemptInput {
  format: SpeakingAttemptFormat;
  drillId: string;
  drillIndex: number;
  totalDrills: number;
  durationMs: number;
  f0: ToneF0Sample[];
  audio: EphemeralAudio;
  /** Required `Idempotency-Key` header — replay identity for the scoring POST (F-08). */
  idempotencyKey: string;
  /** Owner identity the idempotency key is bound to (`user:<id>` or the guest key). */
  ownerKey: string;
  isGuest: boolean;
}

/** The four statuses a stored `ToneGateAttempt` row can hold. */
export type StoredAttemptStatus = "in_progress" | "passed" | "retry" | "self_check";

/**
 * One stored scoring result — the result-only `ToneGateAttempt` record.
 * Never carries audio or F0 samples (F-02).
 */
export interface StoredScoringAttempt {
  idempotencyKey: string;
  ownerKey: string;
  isGuest: boolean;
  mode: ScoringMode;
  drillId: string;
  drillIndex: number;
  totalDrills: number;
  attemptNumber: number;
  status: StoredAttemptStatus;
  /** Null for a `self_check` row (no scoring call was made). */
  verdict: ToneScoreVerdict | null;
  failingPairs: ToneGateFailingPair[];
  nextStep: string | null;
  quotaState: string | null;
}
