/**
 * @file features/goal-router/constants/copy.ts
 * @description Pinned goal-router copy (Epic 30 Story 30-5 design gate).
 *
 * Labels stay in one module so the wizard surface and its tests speak the same
 * vocabulary. Track and syllabus labels are display-only; the server response
 * remains authoritative for the committed values.
 */
import { GOAL_ROUTER_SYLLABUSES } from "@mandarin/shared-constants";
import type { LearningTrack, StudySkillMode } from "@mandarin/shared-types";

/** Display label for each learning track. */
export const TRACK_LABELS: Record<LearningTrack, string> = {
  standard_hsk: "Standard HSK",
  fast_casual: "Fast Casual",
};

/** Display label for each study band (matches the dashboard strip vocabulary). */
export const SKILL_MODE_LABELS: Record<StudySkillMode, string> = {
  listening_speaking: "Listening & speaking",
  reading_recognition: "Reading & recognition",
  writing: "Writing",
};

/** Display label for each offered HSK syllabus (only `"2025"` is modelled). */
export const SYLLABUS_LABELS: Record<string, string> = {
  [GOAL_ROUTER_SYLLABUSES.HSK_2025]: "HSK 3.0 (2025)",
};

/** Resolve an offered syllabus value to its display label; null when absent. */
export function syllabusLabel(syllabus: string | null | undefined): string | null {
  if (!syllabus) return null;
  return SYLLABUS_LABELS[syllabus] ?? syllabus;
}

/** Guest commit confirmation label (Story 30-4, Q5 option (a)). */
export const GUEST_SAVED_LABEL = "Saved on this device — sign in to save your track";

export const GUEST_UPSELL_TITLE = "Save your track";
export const GUEST_UPSELL_DESCRIPTION =
  "Your track is saved on this device. Sign in to keep it across devices.";
export const GUEST_UPSELL_CTA = "Create an account to save your track";

export const HANDOFF_CTA = "Save my choice";

/** Authenticated handoff prompt for a device-local guest choice. */
export function handoffPrompt(track: LearningTrack): string {
  return `You chose ${TRACK_LABELS[track]} on this device. Save it to your account?`;
}

export const COMMIT_ERROR_MESSAGE = "Failed to save your track";
export const TRY_AGAIN_LABEL = "Try again";
export const SIGN_IN_LABEL = "Sign in";
export const BACK_TO_DASHBOARD_LABEL = "Back to dashboard";

/** Router → gate sequencing link (Story 31-9, link-only; shown when unpassed). */
export const TONE_GATE_LINK_LABEL = "Take the tone gate";
