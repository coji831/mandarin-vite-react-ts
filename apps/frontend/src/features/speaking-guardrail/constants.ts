/**
 * @file features/speaking-guardrail/constants.ts
 * @description Screen copy of the speaking hub and its sheets (Epic 56 Story 56-4): the `speak`, `speak-guest`,
 *   `speak-log` and `speak-saved` frames, and the owner-approved copy for the states with no frame.
 */
import { LOG_MINUTES_RANGE_ERROR } from "./utils/logMinutes";

export const SPEAK_TITLE = "Speak";
export const LOG_TIME_LABEL = "Log time";
export const NOTHING_LOGGED = "No speaking logged yet";
export const START_PROMPT_LABEL = "Start prompt";
export const TUTOR_TITLE = "Talk with a tutor";
export const OPEN_TUTORS_LABEL = "Open tutor sites (leaves the app)";
export const LOAD_ERROR = "Your speaking time could not be loaded.";
export const OFFLINE_NOTICE = "You are offline. Your speaking time loads when you are back online.";
export const RETRY_LABEL = "Try again";
export const LOG_SHEET_TITLE = "Log speaking";
export const LOG_SHEET_HINT = "Suggested from the prompt length. Change it if needed.";
export const LOG_MINUTES_LABEL = "Minutes";
export const LOG_SAVE_LABEL = "Save";

export const LOG_PROBLEM_COPY = {
  invalid: LOG_MINUTES_RANGE_ERROR,
  queued: "Could not save right now. Your minutes are kept and will be sent later.",
  failed: "Could not save these minutes. They were not kept.",
} as const;

export const weekLine = (minutes: number, target: number) =>
  `This week: ${minutes} of ${target} minutes`;
export const savedLine = (minutes: number) => `Saved ${minutes} minutes`;
export const promptLine = (title: string, minutes: number) => `${title} · ${minutes} minutes`;
