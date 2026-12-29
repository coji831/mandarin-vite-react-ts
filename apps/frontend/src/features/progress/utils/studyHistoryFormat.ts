/**
 * @file features/progress/utils/studyHistoryFormat.ts
 * @description Learner-facing text for the past-exams page (Epic 53 / Story 53-4): a quiz's name, an exam part's name,
 *   and a date as "28 December", with the year only when it is not the current year. An unknown quiz type reads "Quiz".
 */

const QUIZ_NAMES: Readonly<Record<string, string>> = {
  "audio-to-pinyin-tone": "Tone quiz",
  "ime-simulator": "Typing quiz",
  "radical-gate": "Radical quiz",
  cloze: "Cloze quiz",
  "sentence-building": "Sentence quiz",
  "listening-dictation": "Listening quiz",
  "tone-judgment": "Tone judgment quiz",
  comprehension: "Reading quiz",
  "sandhi-drill": "Sandhi drill",
};

const PART_NAMES: Readonly<Record<string, string>> = {
  listening: "Listening",
  reading: "Reading",
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function quizName(quizType: string): string {
  return Object.prototype.hasOwnProperty.call(QUIZ_NAMES, quizType) ? QUIZ_NAMES[quizType] : "Quiz";
}

export function examPartName(part: string): string {
  return Object.prototype.hasOwnProperty.call(PART_NAMES, part) ? PART_NAMES[part] : part;
}

/** "28 December", or "28 December 2025" when the date is not in the current year (device local time). */
export function formatHistoryDate(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  const day = `${at.getDate()} ${MONTHS[at.getMonth()]}`;
  return at.getFullYear() === now.getFullYear() ? day : `${day} ${at.getFullYear()}`;
}
