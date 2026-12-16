/**
 * @file features/tone-gate/constants/index.ts
 * @description Barrel exports for tone-gate constants (re-exports only).
 */
export {
  TONE_GATE_STEP_COUNT,
  TONE_GATE_STEPS,
  toneGateStepCopy,
  toneGateStepEyebrow,
  toneGateStepAnnouncement,
  PROGRESS_LABEL,
  DRILL_PROGRESS_LABEL,
  drillPositionLabel,
  CONTINUE_LABEL,
  BACK_LABEL,
  NEXT_DRILL_LABEL,
  SEE_RESULT_LABEL,
  RETRY_DRILLS_LABEL,
  REVIEW_TONE_PAIRS_LABEL,
  CHECK_AGAIN_LABEL,
  TRY_AGAIN_LABEL,
  SCORING_STATUS,
  INITIALS_TITLE,
  FINALS_TITLE,
  PASS_TITLE,
  PASS_DESCRIPTION,
  PASS_CTA_CHOOSE_TRACK,
  PASS_CTA_DASHBOARD,
  FAIL_TITLE,
  FAIL_DESCRIPTION,
  IN_PROGRESS_TITLE,
  IN_PROGRESS_DESCRIPTION,
  RETRY_LAST_DRILL_LABEL,
  SELF_CHECK_TITLE,
  SELF_CHECK_DEFAULT_DESCRIPTION,
  EMPTY_DRILLS_TITLE,
  EMPTY_DRILLS_DESCRIPTION,
  LOAD_ERROR_TITLE,
  LOAD_ERROR_FALLBACK,
  CONFIRM_PASS_TITLE,
  CONFIRM_PASS_FALLBACK,
  LOADING_MESSAGE,
} from "./copy";
export type { ToneGateStepCopy } from "./copy";
export { TONE_REFERENCES, PINYIN_INITIALS, PINYIN_FINALS, drillTargetContour } from "./tones";
export type { ToneReference } from "./tones";
