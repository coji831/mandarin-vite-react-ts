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
  "We could not save your sample to your account. It is kept on this device.";
export const CARRY_RETRY_LABEL = "Try again";

/** "N steps left", with the singular for one step. */
export function resumeStepsLeft(count: number): string {
  return count === 1 ? "1 step left" : `${count} steps left`;
}
