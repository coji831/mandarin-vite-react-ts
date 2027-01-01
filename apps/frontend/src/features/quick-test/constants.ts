/**
 * @file features/quick-test/constants.ts
 * @description Copy for the quick test screens (Epic 55 / Story 55-14), from the `quick-intro`, `quick-question` and
 * `quick-result` frames. The count in the result line is read from the submit, never typed here.
 */

export const QUICK_TEST_INTRO_COPY =
  "10 questions, about 3 minutes. It only marks words you already know.";
export const QUICK_TEST_LOAD_ERROR = "The quick test could not load.";
export const QUICK_TEST_SAVE_ERROR = "We could not save your result. Your answers are kept.";
export const QUICK_TEST_OFFLINE = "You are offline. Reconnect to finish the test.";
export const QUICK_TEST_SIGN_IN_COPY = "Sign in to see your result.";

/** The result note under the count. A zero count has nothing to undo, so it names no Progress link. */
export function markedNote(marked: number): string {
  if (marked === 0) return "No words were marked as known this time.";
  return marked === 1
    ? "1 word marked as known. You can undo this in Progress."
    : `${marked} words marked as known. You can undo this in Progress.`;
}

export const QUICK_TEST_UNDO_ERROR = "We could not undo it. Try again.";

const words = (count: number) => (count === 1 ? "1 word" : `${count} words`);

export function quickTestUndoCopy(count: number): string {
  return `The quick test marked ${words(count)} as known.`;
}

export function quickTestUndoneCopy(count: number): string {
  return `Undone: ${words(count)} no longer marked as known.`;
}
