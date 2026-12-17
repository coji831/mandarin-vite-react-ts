/**
 * @file features/speaking/constants/copy.ts
 * @description Pinned speaking-surface copy (Epic 31 Story 31-7; README Design
 * note §1). Labels live in one module so the surface and its tests speak the
 * same vocabulary.
 *
 * No tone-grading claim is made here (Q11 gate): every score sentence comes
 * from the server verdict.
 */
import type { SpeakingFormat } from "../types";

/** Closed format set — `shadowing` (A1) is the default. */
export const SPEAKING_FORMAT_VALUES: readonly SpeakingFormat[] = ["shadowing", "read-aloud"];

export const DEFAULT_SPEAKING_FORMAT: SpeakingFormat = "shadowing";

/** Coerce a raw `?format=` value to the closed set; invalid degrades to null. */
export function parseSpeakingFormat(raw: string | null): SpeakingFormat | null {
  if (raw === "shadowing" || raw === "read-aloud") return raw;
  return null;
}

export type SpeakingFormatCopy = {
  /** Badge label and eyebrow prefix. */
  label: string;
  /** `PageHeader` description — the instruction for this format. */
  instruction: string;
};

export const SPEAKING_FORMAT_COPY: Record<SpeakingFormat, SpeakingFormatCopy> = {
  shadowing: {
    label: "Shadowing",
    instruction: "Listen, then shadow the tone",
  },
  "read-aloud": {
    label: "Read aloud",
    instruction: "Read aloud",
  },
};

export function speakingFormatCopy(format: SpeakingFormat): SpeakingFormatCopy {
  return SPEAKING_FORMAT_COPY[format];
}

/** "Shadowing · 3 of 8" — the format + position stated in text. */
export function speakingEyebrow(format: SpeakingFormat, index: number, total: number): string {
  return `${speakingFormatCopy(format).label} · ${index + 1} of ${total}`;
}

/** Position-only text ("3 of 8"). */
export function speakingPositionLabel(index: number, total: number): string {
  return `${index + 1} of ${total}`;
}

export const PROGRESS_LABEL = "Speaking practice progress";
export const COMPLETION_LABEL = "Next step";

export const LOADING_MESSAGE = "Loading speaking practice…";
export const LOAD_ERROR_TITLE = "Couldn't load speaking practice";
export const LOAD_ERROR_FALLBACK = "The speaking prompts could not be loaded. Try again.";

export const SCORE_LABEL = "Score";
export const SCORING_STATUS = "Scoring…";
export const NEXT_PROMPT_LABEL = "Next prompt";
export const BACK_TO_LEARN_LABEL = "Back to Learn";
export const CHECK_AGAIN_LABEL = "Check again";

export const MODEL_AUDIO_LABEL = "Play model audio";
export const MODEL_AUDIO_ERROR_MESSAGE = "Audio could not start. Press play to try again.";
export const ICON_LABEL_PLAY = "play";
export const ICON_LABEL_AUDIO = "audio";

export const SCORE_FEEDBACK_LABEL = "Server score feedback";
export const SYLLABLE_FEEDBACK_LABEL = "Syllable verdicts";
export const FAILING_GUIDANCE_LABEL = "Needs work";

export const EMPTY_PROMPTS_TITLE = "No speaking prompts available";
export const EMPTY_PROMPTS_DESCRIPTION =
  "There are no speaking prompts right now. Check again, or go back to Learn to pick another activity.";

export const QUOTA_EXHAUSTED_TITLE = "Daily speaking attempts used";
export const QUOTA_EXHAUSTED_DESCRIPTION =
  "Scoring is disabled until your server-enforced daily quota resets.";
export const QUOTA_NEXT_STEP_FALLBACK =
  "Come back after your daily attempts reset to keep practising.";
