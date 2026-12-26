/**
 * quizTypes.ts — the `?type=` ids that start a quiz session.
 *
 * Read by the quiz strategy registry, which must implement every id and no
 * other, and by `pageChrome.ts`, which hides the tabs only when a session
 * starts. It lives here because `shared/` may not import `features/`.
 */

export const QUIZ_TYPE_IDS = [
  "audio-to-pinyin-tone",
  "ime-simulator",
  "radical-gate",
  "cloze",
  "sentence-building",
  "listening-dictation",
  "tone-judgment",
  "comprehension",
] as const;

export type QuizTypeId = (typeof QUIZ_TYPE_IDS)[number];

export function isQuizType(value: string | null): value is QuizTypeId {
  return (QUIZ_TYPE_IDS as readonly (string | null)[]).includes(value);
}
