/**
 * @file apps/backend/src/modules/tone-gate/types/index.ts
 * @description Public types for the tone-gate module (Epic 29 / Story 29.1),
 * plus the gate scoring orchestrator input (Epic 31 / Story 31-4).
 */
import type { ToneF0Sample } from "@mandarin/shared-types";
import type { EphemeralAudio } from "../../speech-scoring/types/index.js";

/** Wire shape of one inert minimal-pair drill (no scoring fields). */
export interface ToneGateDrillDto {
  /** Stable drill id, "gate-01" … "gate-20". */
  id: string;
  /** Two-syllable minimal-pair text. */
  chinese: string;
  /** Dictionary pinyin for the first syllable (tone-marked). */
  firstPinyin: string;
  /** Dictionary pinyin for the second syllable (tone-marked). */
  secondPinyin: string;
  /** Tone number (1–4) of the first syllable. */
  firstTone: number;
  /** Tone number (1–4) of the second syllable. */
  secondTone: number;
  /** The drilled tone contrast, e.g. "1+2". */
  tonePattern: string;
  /** Reference audio for the prompt. */
  audioRef: string;
}

/** Status response for `GET /v1/tone-gate/status` — no scores exposed. */
export interface ToneGateStatusDto {
  passed: boolean;
}

/** Validated input for `ToneGateOrchestrator.submitGateAttempt` (Story 31-4). */
export interface GateAttemptInput {
  drillId: string;
  drillIndex: number;
  totalDrills: number;
  durationMs: number;
  f0: ToneF0Sample[];
  audio: EphemeralAudio;
  idempotencyKey: string;
  ownerKey: string;
  isGuest: boolean;
  userId: string | null;
}
