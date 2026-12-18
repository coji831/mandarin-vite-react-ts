/**
 * @file features/goal-router/constants/steps.ts
 * @description Goal-router wizard copy, options and derived helper text
 * (Epic 30 Story 30-5 design-gate pinned copy).
 */
import { GOAL_ROUTER_SYLLABUSES, GOAL_STUDY_HOURS } from "@mandarin/shared-constants";
import type { GoalHorizon, GoalObjective, HandwritingTolerance } from "@mandarin/shared-types";
import type { GoalRouterStep } from "../types";
import { TRACK_LABELS, syllabusLabel } from "./copy";

/** Total steps in the goal-router wizard (three questions + preview/confirm). */
export const GOAL_ROUTER_STEP_COUNT = 4;

export type GoalRouterStepCopy = {
  step: GoalRouterStep;
  title: string;
  description: string;
};

/** Per-step header copy (the PageHeader eyebrow is derived from `step`). */
export const GOAL_ROUTER_STEPS: readonly GoalRouterStepCopy[] = [
  {
    step: 1,
    title: "Your main goal",
    description: "Choose what you're working toward — changeable later.",
  },
  {
    step: 2,
    title: "Your timeline",
    description: "Your timeline sets a weekly study target.",
  },
  {
    step: 3,
    title: "Handwriting",
    description: "Tell us how much handwriting fits your goal.",
  },
  {
    step: 4,
    title: "Preview both loops, then choose",
    description: "Review your choice, then confirm — nothing is saved until you confirm.",
  },
];

export function goalRouterStepCopy(step: GoalRouterStep): GoalRouterStepCopy {
  return GOAL_ROUTER_STEPS[step - 1];
}

export function goalRouterStepEyebrow(step: GoalRouterStep): string {
  return `Step ${step} of ${GOAL_ROUTER_STEP_COUNT}`;
}

export function goalRouterStepAnnouncement(step: GoalRouterStep): string {
  return `${goalRouterStepEyebrow(step)}: ${goalRouterStepCopy(step).title}`;
}

export const PROGRESS_LABEL = "Goal router progress";
export const CONTINUE_LABEL = "Continue";
export const BACK_LABEL = "Back";
export const CHOOSE_ONE_VALIDATION = "Choose one option to continue.";

/** Step 1 — objective question and options (not_sure is first-class). */
export const OBJECTIVE_QUESTION = "What is your main goal?";
export const GOAL_ROUTER_OBJECTIVE_OPTIONS: { value: GoalObjective; label: string }[] = [
  {
    value: "certification",
    label: "Certification or academic — HSK exams, formal study",
  },
  { value: "everyday", label: "Travel, family, or everyday speaking" },
  { value: "not_sure", label: "Not sure — start with Standard HSK, changeable later" },
];

/** Conditional syllabus line — certification only, one modelled syllabus (Q3). */
export const CERTIFICATION_SYLLABUS_LINE = `Syllabus: ${syllabusLabel(
  GOAL_ROUTER_SYLLABUSES.HSK_2025,
)}`;

/** Step 2 — timeline question, options and the hours helper. */
export const HORIZON_QUESTION = "When do you want to reach your goal?";
export const GOAL_ROUTER_HORIZON_OPTIONS: { value: GoalHorizon; label: string }[] = [
  { value: "within_3m", label: "Within 3 months" },
  { value: "3_to_6m", label: "3–6 months" },
  { value: "6_to_12m", label: "6–12 months" },
  { value: "open", label: "No fixed timeline" },
];
export const HORIZON_HELPER_ID = "goal-router-horizon-helper";

export function studyHoursHelperText(horizon: GoalHorizon): string {
  return `About ${GOAL_STUDY_HOURS[horizon]} hours of study a week.`;
}

/** Step 3 — handwriting tolerance question and options. */
export const HANDWRITING_QUESTION = "How do you feel about handwriting?";
export const GOAL_ROUTER_HANDWRITING_OPTIONS: { value: HandwritingTolerance; label: string }[] = [
  { value: "avoid", label: "Prefer to avoid handwriting for now" },
  { value: "some", label: "Willing to handwrite the HSK subset" },
  { value: "want", label: "Want handwriting / writing practice" },
];

/** Step 4 — summary + preview copy. */
export const CHANGEABLE_LATER_COPY = "Changeable later — re-run this router any time.";
export const NOT_SURE_COPY =
  "You chose not sure, so we started you on Standard HSK — changeable later.";

/** Both-null preview (neither provider slot returned a preview). */
export const PREVIEW_EMPTY_TITLE = "Preview of both loops arrives with the loops";
export const PREVIEW_EMPTY_DESCRIPTION =
  "The real sample appears when the study loops are built — nothing here is a placeholder.";

/** Per-slot empty copy: one provider slot is null while the other has a preview. */
export const PREVIEW_SLOT_EMPTY_TITLE = "Preview arrives with the loop";
export const PREVIEW_SLOT_EMPTY_DESCRIPTIONS: Record<keyof typeof TRACK_LABELS, string> = {
  standard_hsk:
    "The Standard HSK loop preview arrives with the Standard HSK loop — nothing here is a placeholder.",
  fast_casual:
    "The Fast Casual loop preview arrives with the Fast Casual loop — nothing here is a placeholder.",
};

/** Preview load failure state (Alert + ghost retry). */
export const PREVIEW_ERROR_TITLE = "Could not load the loop previews";
export const PREVIEW_ERROR_DESCRIPTION = "We could not load the loop previews. Try again.";
export const PREVIEW_SECTION_LABEL = "Loop previews";

export function weeklyTargetCopy(hours: number): string {
  return `Weekly study target: ${hours} hours.`;
}

export function syllabusSummaryCopy(syllabus: string | null | undefined): string | null {
  const label = syllabusLabel(syllabus);
  return label ? `Syllabus: ${label}.` : null;
}

export function currentTrackCopy(track: keyof typeof TRACK_LABELS): string {
  return `Current track: ${TRACK_LABELS[track]}.`;
}

export function commitCtaLabel(track: keyof typeof TRACK_LABELS): string {
  return `Start ${TRACK_LABELS[track]}`;
}

export function noChangeCopy(track: keyof typeof TRACK_LABELS): string {
  return `No change — you're still on ${TRACK_LABELS[track]}.`;
}
