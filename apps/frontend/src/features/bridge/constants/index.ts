/**
 * @file constants/index.ts
 * @description Copy and tier labels for the carryover summary (Epic 41 / Story 41-7).
 */
import type { BridgeTier, BridgeUnlockStatus } from "../types";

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

export const GUEST_TITLE = "Switch your study path";
export const GUEST_DESCRIPTION = "Sign in to switch your study path.";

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

/** Gate title for a learner whose path is not Fast Casual (no switch to make). */
export const TRACK_GATE_TITLE = "This switch is not available on your path";

/** Gate description for a learner whose path is not Fast Casual. */
export const TRACK_GATE_DESCRIPTION =
  "The switch moves Fast Casual learners to Standard HSK. Your path is already Standard HSK.";

/** Title of the neutral error shown when the learner's track cannot be checked (Epic 48). */
export const TRACK_UNKNOWN_TITLE = "Your track could not be checked";

/** Reason shown when the track read failed or returned no known track. Nothing is claimed. */
export const TRACK_UNKNOWN_REASON =
  "We could not confirm your learning track. Nothing has changed. Try again when the connection is back.";

/** Action label that re-runs the track read. */
export const TRACK_UNKNOWN_ACTION_LABEL = "Try checking again";

/** Title of the terminal refusal shown when the server answers 409 BRIDGE_NOT_FAST_CASUAL. */
export const REFUSED_TITLE = "Your switch was not confirmed";

/** Body of the terminal refusal. Terminal: no retry action is offered. */
export const REFUSED_REASON =
  "This switch is only available from Fast Casual. Nothing has changed.";

/** Link under the terminal refusal: the one way forward, to the goal router. */
export const REFUSED_GOAL_ROUTER_LABEL = "Choose a learning goal";

export const CONFIRM_RESULT_TITLE = "You are on the Standard HSK track";

export const REPLAYED_NOTE = "This switch was already confirmed earlier, so nothing new was added.";

export const TRANSITION_LOADING_LABEL = "Loading your carried-over progress";

export const RESIDUAL_EMPTY_TITLE = "Nothing left to learn in these tiers";

export const RESIDUAL_EMPTY_DESCRIPTION = "Every tier is clear for this switch.";

export const QUEUE_HEADING = "Your gap queue";

export const QUEUE_SECTION_LABEL = "Gap queue";

export const QUEUE_LOADING_LABEL = "Loading your gap queue";

export const QUEUE_ERROR_TITLE = "Your gap queue could not be loaded";

/** Stated when the queue read fails; the learner can retry from the Alert. */
export const QUEUE_ERROR_REASON =
  "We could not load your gap queue. Try again when the connection is back.";

export const QUEUE_RETRY_LABEL = "Try loading again";

export const QUEUE_EMPTY_TITLE = "Your gap queue is empty";

export const QUEUE_EMPTY_DESCRIPTION = "No bridge items are waiting for this switch.";

export const QUEUE_COMPLETE_ACTION_LABEL = "Mark complete";

/** Row text when the server refuses completion with 409 `BRIDGE_TIER_LOCKED`. */
export const QUEUE_LOCKED_ROW_TEXT =
  "Locked: this item opens after your Tier 1 recognition passes.";

export const QUEUE_COMPLETE_FAILED_TEXT = "We could not mark this item complete. Try again.";

/** Unlock status labels, shown as text on every row. */
export const UNLOCK_STATUS_LABELS: Readonly<Record<BridgeUnlockStatus, string>> = {
  active: "Ready",
  locked_pending_recognition: "Locked",
  completed: "Completed",
};
