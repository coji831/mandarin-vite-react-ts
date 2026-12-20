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
