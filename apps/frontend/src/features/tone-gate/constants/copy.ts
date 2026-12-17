/**
 * @file features/tone-gate/constants/copy.ts
 * @description Pinned tone-gate copy (Epic 31 Story 31-8; design gate
 * 2026-12-14). Labels live in one module so the wizard surface and its tests
 * speak the same vocabulary.
 *
 * No tone-grading claim is made here (Q11 gate): the reference steps describe
 * standard Mandarin tones, and every score/result sentence is server text.
 */
import type { ToneGateStep } from "../types";

/** Total steps in the gate wizard (two reference steps, drills, result). */
export const TONE_GATE_STEP_COUNT = 4;

export type ToneGateStepCopy = {
  step: ToneGateStep;
  title: string;
  description: string;
};

/** Per-step header copy (`PageHeader` eyebrow is derived from `step`). */
export const TONE_GATE_STEPS: readonly ToneGateStepCopy[] = [
  {
    step: 1,
    title: "Initials and finals",
    description: "Review the initials and finals used in the tone-pair drills.",
  },
  {
    step: 2,
    title: "Four tones and neutral",
    description: "Review the four tones and the neutral tone before you record.",
  },
  {
    step: 3,
    title: "Tone-pair drills",
    description: "Record each tone pair. You can stop and resume between drills.",
  },
  {
    step: 4,
    title: "Your gate result",
    description: "The result comes from the server — nothing is scored on this device.",
  },
];

export function toneGateStepCopy(step: ToneGateStep): ToneGateStepCopy {
  return TONE_GATE_STEPS[step - 1];
}

export function toneGateStepEyebrow(step: ToneGateStep): string {
  return `Step ${step} of ${TONE_GATE_STEP_COUNT}`;
}

export function toneGateStepAnnouncement(step: ToneGateStep): string {
  return `${toneGateStepEyebrow(step)}: ${toneGateStepCopy(step).title}`;
}

export const PROGRESS_LABEL = "Tone gate progress";
export const DRILL_PROGRESS_LABEL = "Tone-pair drill progress";

/** "Drill N of M" — the position stated in text, never only in a bar. */
export function drillPositionLabel(index: number, total: number): string {
  return `Drill ${index + 1} of ${total}`;
}

export const CONTINUE_LABEL = "Continue";
export const BACK_LABEL = "Back";
export const NEXT_DRILL_LABEL = "Next drill";
export const SEE_RESULT_LABEL = "See result";
export const RETRY_DRILLS_LABEL = "Retry the drills";
export const REVIEW_TONE_PAIRS_LABEL = "Review the tone pairs";
export const CHECK_AGAIN_LABEL = "Check again";
export const TRY_AGAIN_LABEL = "Try again";

export const SCORING_STATUS = "Scoring…";

/** Step 1 reference card headings. */
export const INITIALS_TITLE = "Initials";
export const FINALS_TITLE = "Finals";

/** Step 4 — pass (server-confirmed via `GET /v1/tone-gate/status`). */
export const PASS_TITLE = "You passed the tone gate";
export const PASS_DESCRIPTION = "The server confirmed your pass. Your track queues are open.";
export const PASS_CTA_CHOOSE_TRACK = "Choose your track";
export const PASS_CTA_DASHBOARD = "Back to dashboard";

/** Step 4 — below threshold: retry naming the failing tone pairs. */
export const FAIL_TITLE = "Not yet — review these tone pairs and try again";
export const FAIL_DESCRIPTION =
  "The server scored this attempt below the pass mark. These tone pairs need another look:";

/** Step 4 — the final drill is still in progress: not passed, retry the drill. */
export const IN_PROGRESS_TITLE = "Not finished yet";
export const IN_PROGRESS_DESCRIPTION =
  "This attempt was recorded, but the tone gate is not passed yet. Try the last drill again to finish your gate.";
export const RETRY_LAST_DRILL_LABEL = "Try the last drill again";

/** Step 4 — guest 4th attempt / quota exhausted: self-check guidance only. */
export const SELF_CHECK_TITLE = "Self-check guidance";
export const SELF_CHECK_DEFAULT_DESCRIPTION =
  "Review the tone pairs and try the gate again after your daily attempts reset.";

/** Step 3 — no drills returned. */
export const EMPTY_DRILLS_TITLE = "No tone-pair drills available";
export const EMPTY_DRILLS_DESCRIPTION =
  "The drills are not available right now. Check again to continue.";

/** Load / confirm errors (never a pass). */
export const LOAD_ERROR_TITLE = "Couldn't load the tone gate";
export const LOAD_ERROR_FALLBACK = "The tone gate could not be loaded. Try again.";
export const CONFIRM_PASS_TITLE = "Couldn't confirm your result";
export const CONFIRM_PASS_FALLBACK =
  "The server did not confirm a pass. Nothing is passed until the server says so.";

export const LOADING_MESSAGE = "Loading the tone gate…";
