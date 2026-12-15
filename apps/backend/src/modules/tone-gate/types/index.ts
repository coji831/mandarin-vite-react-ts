/**
 * @file apps/backend/src/modules/tone-gate/types/index.ts
 * @description Public types for the tone-gate module (Epic 29 / Story 29.1).
 */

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
