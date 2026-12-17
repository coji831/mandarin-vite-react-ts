/**
 * @file apps/backend/src/modules/speech-scoring/types/index.ts
 * @description Scoring seam types (Epic 31 / Story 31-2).
 */
import type { ToneF0Sample, ToneScoreVerdict } from "@mandarin/shared-types";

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
  /** Accepted now (optional); replay enforcement lands in Story 31-3. */
  idempotencyKey?: string;
}
