/**
 * @file features/session/constants/runCopy.ts
 * @description Copy of the daily run screens (Epic 51 / Story 51-6). Strings only; the wording follows the
 *   wireframe frames named in the story's Screens table.
 */

/** The run has four steps on the frame: review, read, write and sentence. */
export const RUN_STEP_COUNT = 4;

export const RUN_COPY = {
  /** The page heading every run frame carries, visually hidden (the wireframe's `h1.sp-sr-only`). */
  title: "Review",
  close: "Close",
  skip: "Skip this",
  stepPrefix: "Step",
  stepOf: "of",
  progressLabel: "Session progress",
  promptFront: "What does it mean, and how is it said?",
  showAnswer: "Show answer",
  report: "Report",
  again: "Again",
  good: "Good",
  easy: "Easy",
  savedAsAgain: "Saved as Again",
  answerSaved: "Answer saved",
  answerKept: "Answer kept on this device; it will send again",
  playSlowly: "Play slowly",
  continue: "Continue",
  missTip: "Keep the first low and let the second fall short and light.",
  noItem: "Nothing is due in this run right now.",
  noPassage: "No passage to read yet.",
  wordsKnownSuffix: "words you know",
  showMeaning: "Show meaning",
  play: "Play",
  understood: "I understood it",
  yourSentence: "Your sentence",
  useIt: "Use it",
  record: "Record",
  stopRecording: "Stop",
  playMine: "Play mine",
  finish: "Finish",
  loadError: "Could not load today's run.",
  saveFailed: "That rating was not saved. It is kept here.",
  signInEnded: "Your sign-in ended. Your answers are kept.",
  signInAndContinue: "Sign in and continue",
  tryAgain: "Try again",
  sessionDone: "Session done",
  reviewedCount: (count: number) => `${count} reviewed`,
  storiesReadCount: (count: number) => `${count} ${count === 1 ? "story" : "stories"} read`,
  nextReviewTomorrow: "Next review: tomorrow",
  oneMoreRound: "One more short round",
  saveAccount: "Save by creating an account",
  backToToday: "Back to Today",
  newWord: "New word",
  leftAtHsk1: "left at HSK 1",
  sayWith: (word: string) => `Say or type a sentence with ${word}.`,
  movedUpCount: (count: number) => `${count} moved up`,
  nextReviewCount: (count: number) =>
    `Next review: tomorrow, about ${count} ${count === 1 ? "word" : "words"}`,
  readHeading: "Read",
  writePrompt: "Write it from memory",
  showStrokes: "Show strokes",
  strokesHint: "The strokes of the character play here, one at a time.",
  clear: "Clear",
  check: "Check",
  notQuite: "Not quite",
  gotIt: "Got it",
  strokesWritten: (written: number, needed: number) =>
    `${written} strokes written, ${needed} needed.`,
  savedWrite: "Saved; it comes back tomorrow.",
  keptWrite: "Kept on this device; it will send again.",
} as const;

export const TONE_LABELS: Readonly<Record<number, string>> = {
  1: "1st tone",
  2: "2nd tone",
  3: "3rd tone",
  4: "4th tone",
};

export const NEUTRAL_TONE_LABEL = "neutral tone";
