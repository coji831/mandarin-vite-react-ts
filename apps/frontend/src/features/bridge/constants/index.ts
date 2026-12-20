/**
 * @file constants/index.ts
 * @description Copy and tier labels for the carryover summary (Epic 41 / Story 41-7).
 */
import type { BridgeTier } from "../types";

export const CARRYOVER_HEADING = "What carried over";

export const CARRYOVER_DESCRIPTION =
  "Your spoken words and recognition credit transfer to the Standard HSK track. Nothing you already know is re-earned.";

export const CARRYOVER_SECTION_LABEL = "Carryover summary";

export const CARRIED_AUDIO_LABEL = "Spoken words carried";

export const CARRIED_RECOGNITION_LABEL = "Recognition carried";

export const RESIDUAL_HEADING = "Still to learn, by tier";

/** Tier labels in gap-queue order (Tier 1 first). */
export const TIER_LABELS: Readonly<Record<BridgeTier, string>> = {
  tier_1_recognition: "Tier 1: recognition of HSK 1-2 characters you cannot read yet",
  tier_2_handwriting: "Tier 2: handwriting of the HSK 1-2 subset",
  tier_3_grammar: "Tier 3: grammar on words you already know",
  tier_4_unseen_hsk: "Tier 4: unseen HSK vocabulary",
};

/** Tier keys in gap-queue order. */
export const TIER_ORDER: readonly BridgeTier[] = [
  "tier_1_recognition",
  "tier_2_handwriting",
  "tier_3_grammar",
  "tier_4_unseen_hsk",
];

/** Beginner audio suppression statement (PS-02): carried spoken words skip the audio intro. */
export function skippedBeginnerAudioStatement(carriedAudioCount: number): string {
  return `Beginner audio intro is skipped for ${carriedAudioCount} spoken ${
    carriedAudioCount === 1 ? "word" : "words"
  } you already know.`;
}

export const ERROR_TITLE = "Your level could not be carried over";

export const MANUAL_PLACEMENT_ACTION = "Set my level manually";

/** Reason shown when the carryover read fails. */
export const CARRYOVER_ERROR_REASON =
  "We could not read your carried-over progress, so you will set your level manually instead.";

/** Number of wizard steps (review carryover, residual by tier, confirm daily cap, result). */
export const TRANSITION_STEP_COUNT = 4;

/** Daily Bridge Cap (new bridge items per day); not learner-editable in v1. */
export const DAILY_BRIDGE_CAP = 10;

export const TRANSITION_DESCRIPTION =
  "Review what carries over, see what is left by tier, then confirm the daily cap. Nothing you already speak is re-earned.";

export const TRANSITION_SECTION_LABEL = "Transition wizard";

export const TRANSITION_PROGRESS_LABEL = "Transition progress";

/** Step headings in wizard order (index = step - 1). */
export const TRANSITION_STEP_TITLES: readonly string[] = [
  "Review carryover",
  "Review residual by tier",
  "Confirm daily cap",
  "Result",
];

/** Step position in text, so the position is not conveyed by the bar alone. */
export function transitionStepEyebrow(step: number): string {
  return `Step ${step} of ${TRANSITION_STEP_COUNT}`;
}

/** Text announced in the live region on step change. */
export function transitionStepAnnouncement(step: number): string {
  return `${transitionStepEyebrow(step)}: ${TRANSITION_STEP_TITLES[step - 1]}`;
}

export const TIER_2_UNLOCK_BADGE = "Unlocks after Tier 1 Recognition";

export const DAILY_BRIDGE_CAP_LABEL = "Daily Bridge Cap";

/** README copy for the Daily Bridge Cap tooltip (epic-41 design note). */
export const DAILY_BRIDGE_CAP_TOOLTIP =
  "Daily Bridge Cap: new bridge items are added at 10 per day, alongside your spoken reviews.";

export const DAILY_CAP_STATEMENT_PREFIX = "New bridge items are added at";

export const CONFIRM_ACTION_LABEL = "Confirm switch";

export const RETRY_CONFIRM_LABEL = "Try confirming again";

export const CONTINUE_LABEL = "Continue";

export const BACK_LABEL = "Back";

export const CONFIRM_PENDING_TITLE = "Your switch is not confirmed yet";

/** Stated when the confirm POST fails; the learner decides when to retry. */
export const CONFIRM_PENDING_REASON =
  "We could not reach the server to confirm your switch. Nothing has changed yet. Retry when you are back online.";

export const CONFIRM_RESULT_TITLE = "You are on the Standard HSK track";

export const REPLAYED_NOTE = "This switch was already confirmed earlier, so nothing new was added.";

export const TRANSITION_LOADING_LABEL = "Loading your carried-over progress";

export const RESIDUAL_EMPTY_TITLE = "Nothing left to learn in these tiers";

export const RESIDUAL_EMPTY_DESCRIPTION = "Every tier is clear for this switch.";
