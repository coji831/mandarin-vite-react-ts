/**
 * @file features/speaking/types/index.ts
 * @description Public types for the speaking practice surface at
 * `/learn/speaking` (Epic 31 Story 31-7; README Design note §1).
 *
 * The scoring seam is the declared `POST /v1/speaking/attempts` route
 * (`ROUTE_PATTERNS.speakingAttempts`, Story 31-2); the response shape is the
 * shared `ToneGateAttemptResponse` contract from `@mandarin/shared-types`.
 * Tests exercise it against MSW handlers until the Q11 record exists (design
 * gate decision 4).
 */
import type { ToneGateAttemptResponse } from "@mandarin/shared-types";
import type { PitchContourPoint, PitchRecorderError, PitchVerdict } from "shared/components";

/** The two inbound-link formats: A1 shadowing (default) and A2 read-aloud. */
export type SpeakingFormat = "shadowing" | "read-aloud";

/** One speaking prompt mapped from a tone pair in the pinyin-tones pool. */
export type SpeakingPrompt = {
  /** Stable prompt id (the tone pair id, sent as the seam's `drillId`). */
  id: string;
  /** Prompt text (Hanzi) — the page's single `h1`. */
  chinese: string;
  /** Dictionary pinyin (tone-marked). */
  dictionaryPinyin: string;
  /** Spoken pinyin (sandhi-aware) — split into syllables for the chips. */
  spokenPinyin: string;
  /** Tone-change rule text from the pool. */
  rule: string;
  /** Tone pattern, e.g. "3+3" (the seam's tone-pair label). */
  pattern: string;
  /** Per-syllable labels rendered as non-interactive chips. */
  syllables: string[];
  /** Target pitch contour built from `toneInfo[].contour`. */
  target: PitchContourPoint[];
};

/**
 * Server-reported guest quota/attempt state. Rendered as text only — the
 * surface owns no counter (Epic 34 owns accounting).
 */
export type SpeakingQuotaState = {
  /** Server text describing the quota/attempt state (never computed here). */
  message: string | null;
  /** Server says scoring is disabled for this quota window. */
  exhausted: boolean;
  /** Server-provided next step when the quota is exhausted. */
  nextStep: string | null;
};

/**
 * `POST /v1/speaking/attempts` response for the speaking surface — alias of
 * the shared `ToneGateAttemptResponse` scoring seam contract
 * (`@mandarin/shared-types`, Story 31-2).
 *
 * `self_check` is the guest quota-exhausted path: the server made 0 scoring
 * calls and returns the next step — never a pass. It is distinct from the
 * UI-FIX-07 504 latency retry fallback, which is a transport error mapped to
 * the recorder's `error`.
 */
export type SpeakingAttemptResponse = ToneGateAttemptResponse;

/** One server-scored take: the verdict plus the server's quota state. */
export type SpeakingScore = {
  verdict: PitchVerdict;
  quotaState: string | null;
};

/** The single primary CTA the hook derives for the `CompletionSlot`. */
export type SpeakingPrimaryAction = {
  label: string;
  disabled: boolean;
  loading: boolean;
  onClick: () => void;
};

/** Closed error code set shared with `PitchRecorder` (31-6). */
export type SpeakingRecorderError = PitchRecorderError;
