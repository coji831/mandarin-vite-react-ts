/**
 * @file constants/dailyPlan.ts
 * @description Pinned copy for the dashboard daily-plan strip (Epic 35 /
 * Story 35-8, design note Surface 1). Labels stay in one module so the view,
 * the story states and the tests speak the same vocabulary.
 */
import type { StudySkillMode } from "@mandarin/shared-types";

/** Section heading (`h2`, the `aria-labelledby` target). */
export const DAILY_PLAN_TITLE = "Today's standard plan";

/** Track badge label (Standard HSK track). */
export const DAILY_PLAN_TRACK_LABEL = "Standard HSK";

/** Fast casual (audio-first) heading and badge — Epic 38 / Story 38-8. */
export const FAST_CASUAL_PLAN_TITLE = "Today's audio-first plan";
export const FAST_CASUAL_TRACK_LABEL = "Fast casual";

/** Display label for each closed study band. */
export const SKILL_MODE_LABELS: Record<StudySkillMode, string> = {
  listening_speaking: "Listening & speaking",
  reading_recognition: "Reading & recognition",
  writing: "Writing",
};

/** The writing band is always the official HSK writing subset. */
export const WRITING_SUBSET_SUFFIX = " · official subset";

/** Secondary CTA — no composed session route exists; opens the review entry. */
export const START_SESSION_LABEL = "Start today's session";

/** Ghost retry CTA on the error state. */
export const RETRY_LABEL = "Try again";

/** No-track empty state (`activeTrack: null`). */
export const CHOOSE_TRACK_TITLE = "Choose your study track";
export const CHOOSE_TRACK_DESCRIPTION =
  "Pick a track in the goal router to get a daily plan built for you.";
export const CHOOSE_TRACK_LABEL = "Open the goal router";

/** Gated empty state (403 `TONE_GATE_REQUIRED`). */
export const GATED_TITLE = "Pass the tone check to open your study queue";
export const GATED_DESCRIPTION = "The standard plan unlocks once you pass the tone check.";
export const GATED_LABEL = "Take the tone gate";

/** Error state (any failure other than the tone gate). */
export const ERROR_TITLE = "Could not load today's plan";
export const ERROR_FALLBACK = "We could not load today's plan. Try again.";

/** Degraded edge note lead (the server band values follow in text). */
export const DEGRADED_NOTE_PREFIX =
  "Some bands are short today, so the split is not at target. Server bands: ";
