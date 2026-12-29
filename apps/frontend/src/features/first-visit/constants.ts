/**
 * @file features/first-visit/constants.ts
 * @description Start-screen choices and copy (Epic 52 / Story 52-2) and listening-practice copy (Story 52-3). A choice maps to one learner focus and one goal
 *   answer set: Everyday talk is `everyday`, HSK exam is `certification`; both use horizon `open` and handwriting `some`,
 *   so the standard HSK track stays open for both.
 */
import { GOAL_OBJECTIVES } from "@mandarin/shared-constants";
import type { Focus, GoalAnswers } from "@mandarin/shared-types";

export type StartChoice = "everyday" | "hsk";

export const START_CHOICES: readonly StartChoice[] = ["everyday", "hsk"];

export const START_CHOICE_LABELS: Record<StartChoice, string> = {
  everyday: "Everyday talk",
  hsk: "HSK exam",
};

export const START_CHOICE_FOCUS: Record<StartChoice, Focus> = {
  everyday: "everyday",
  hsk: "hsk",
};

export const START_CHOICE_ANSWERS: Record<StartChoice, GoalAnswers> = {
  everyday: {
    objective: GOAL_OBJECTIVES.EVERYDAY,
    horizon: "open",
    handwriting: "some",
  },
  hsk: {
    objective: GOAL_OBJECTIVES.CERTIFICATION,
    horizon: "open",
    handwriting: "some",
  },
};

export function isStartChoice(value: string): value is StartChoice {
  return START_CHOICES.includes(value as StartChoice);
}

/** The preset choice for a saved focus: an HSK focus is the HSK exam, anything else is Everyday talk. */
export function choiceForFocus(focus: Focus): StartChoice {
  return focus === "hsk" ? "hsk" : "everyday";
}

export const START_QUESTION = "What are you learning for?";
export const START_DESCRIPTION = "You can use everything either way.";
export const START_SAVE_FAILED = "We could not save your choice.";
export const START_CONTINUE_LABEL = "Continue";
export const START_RETRY_LABEL = "Try again";
export const START_SKIP_LABEL = "Skip";

/*
 * Listening practice (Epic 52 / Story 52-3): the tone step. Copy is the approved wireframe copy; the pairs come from
 * `GET /v1/tone-gate/drills`. The practice locks nothing and passes nothing.
 */
export const LISTENING_TITLE = "Listening practice";
export const LISTENING_INTRO_SUBTITLE = "Initials and finals";
export const LISTENING_INTRO_TEXT = "Review the initials and finals used in the pairs.";
export const LISTENING_INTRO_CARDS = ["Initials: b, d, t, h, m", "Finals: a, i, u, ang"] as const;
export const LISTENING_TONES_SUBTITLE = "Four tones and neutral";
export const LISTENING_TONES_TEXT = "Review the four tones and the neutral tone before you listen.";
export const LISTENING_TONES_LINE = "mā · má · mǎ · mà · ma";
/** The five tone syllables of the second intro frame, spoken one at a time (妈 mā, 麻 má, 马 mǎ, 骂 mà, 吗 ma). */
export const LISTENING_TONE_SAMPLE = ["妈", "麻", "马", "骂", "吗"] as const;
export const LISTENING_PAIR_TEXT = "Play, then pick what you hear. Nothing is scored.";
export const LISTENING_PLAY_LABEL = "Play";
export const LISTENING_BACK_LABEL = "Back";
export const LISTENING_LATER_LABEL = "Do this later";
export const LISTENING_CONTINUE_LABEL = "Continue";
export const LISTENING_TRY_AGAIN_LABEL = "Try again";
export const LISTENING_CHECK_LABEL = "Check";
export const LISTENING_NEXT_LABEL = "Next pair";
export const LISTENING_FINISH_LABEL = "Finish practice";
export const LISTENING_LOAD_FAILED = "We could not load the practice.";
export const LISTENING_AUDIO_UNAVAILABLE = "Audio is unavailable right now.";
export const LISTENING_CHOICE_GROUP_LABEL = "What did you hear?";
export const LISTENING_RIGHT_PREFIX = "Right.";
export const LISTENING_WRONG_PREFIX = "Not quite.";

export function listeningProgressLabel(pairNumber: number, total: number): string {
  return `${LISTENING_TITLE}: ${pairNumber} of ${total}`;
}

/** The answer line after Check: right or wrong in text, then the reading that was right. */
export function listeningAnswerLine(right: boolean, reading: string): string {
  return `${right ? LISTENING_RIGHT_PREFIX : LISTENING_WRONG_PREFIX} It was ${reading}.`;
}

/*
 * Guest sample (Epic 52 / Story 52-5): one fixed word and one fixed sentence, no API. The copy is the approved wireframe
 * copy (`today-guest`, `guest-front`, `guest-answer`, `guest-read`, `guest-summary`, `today-guest-done`).
 */
export const GUEST_SAMPLE = {
  word: "茶",
  pinyin: "chá",
  meaning: "tea",
  sentence: "你喜欢喝茶吗？",
  sentenceMeaning: "Do you like drinking tea?",
} as const;

export const GUEST_SAMPLE_COPY = {
  close: "Close",
  stepOf: (step: number) => `Step ${step} of 2`,
  progressLabel: "Sample progress",
  prompt: "What does it mean, and how is it said?",
  skip: "Skip this",
  showAnswer: "Show answer",
  again: "Again",
  good: "Good",
  readHeading: "Read",
  showMeaning: "Show meaning",
  finish: "Finish",
  doneHeading: "Sample done",
  doneCount: "1 word seen · 1 story read",
  backToToday: "Back to Today",
  keepAccount: "Keep these: create account",
} as const;

export const GUEST_TODAY_COPY = {
  title: "Today",
  intro: "Learn a few words now. No account needed.",
  sampleLength: "Sample: 2 minutes",
  sampleContent: "1 word · 1 short story",
  tryIt: "Try it",
  createAccount: "Create account",
  haveAccount: "I have an account",
  doneSummary: "Sample done: 1 word · 1 story",
  doneKept: "Kept on this device only",
  signIn: "Sign in",
  readSomething: "Read something",
} as const;
