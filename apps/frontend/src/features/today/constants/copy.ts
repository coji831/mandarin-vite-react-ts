/**
 * @file features/today/constants/copy.ts
 * @description Fixed copy for the Today screens (Epic 51 / Story 51-5). The strings follow the approved wireframe.
 */
export const LOADING_TITLE = "Loading your session…";
export const ERROR_TITLE = "We could not load your session. Your progress is safe.";
export const OFFLINE_TITLE = "You are offline. Answers are kept on this device and sent later.";
export const DONE_TITLE = "Done for today";
export const RESUME_TITLE = "Your session is saved";
export const RESUME_CONTINUE = "Continue session";
export const RESUME_READ = "Read something";
export const CARRY_FAILED_TITLE =
  "Your sample was not moved to your account. It is still on this device.";
export const CARRY_RETRY_LABEL = "Try again";
/** Today notes for skipped steps (Epic 52 / Story 52-7). The copy follows the approved wireframe. */
export const NOTE_FOCUS_TITLE = "Set what you are learning for, any time.";
export const NOTE_FOCUS_LABEL = "Choose focus";
export const NOTE_LISTENING_TITLE = "You skipped listening practice. It takes 2 minutes.";
export const NOTE_LISTENING_LABEL = "Do it now";
/** Everyday speaking card (Epic 56 / Story 56-7), frame `today-everyday`. */
export const PRACTISE_SPEAKING_LABEL = "Practise speaking";
export const speakingWeekLine = (minutes: number, target: number) =>
  `Speaking this week: ${minutes} of ${target} minutes`;

/** "N steps left", with the singular for one step. */
export function resumeStepsLeft(count: number): string {
  return count === 1 ? "1 step left" : `${count} steps left`;
}
