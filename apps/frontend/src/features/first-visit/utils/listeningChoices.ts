/**
 * @file features/first-visit/utils/listeningChoices.ts
 * @description Pure helpers for one listening-practice pair (Epic 52 / Story 52-3): the two readings offered as
 *   choices, their random order, and the two characters spoken one at a time. The wrong choice is the two readings
 *   swapped; nothing here is scored or sent anywhere.
 */
import type { ToneGateDrill } from "features/tone-gate";

export type ListeningChoiceKey = "correct" | "swapped";

export interface ListeningChoice {
  key: ListeningChoiceKey;
  /** The two readings in the order they are heard, e.g. "mā má". */
  label: string;
}

/** The reading the learner should pick: the first syllable's pinyin, then the second's. */
export function readingOf(drill: ToneGateDrill): string {
  return `${drill.firstPinyin} ${drill.secondPinyin}`;
}

/** The wrong reading: the same two syllables with their readings swapped. */
export function swappedReadingOf(drill: ToneGateDrill): string {
  return `${drill.secondPinyin} ${drill.firstPinyin}`;
}

/** The pair's characters, one per element, in spoken order. */
export function drillCharacters(drill: ToneGateDrill): string[] {
  return Array.from(drill.chinese);
}

/**
 * The two choices in random order. `random` returns a number in [0, 1); injected so the order is testable.
 * Below 0.5 keeps the correct reading first, at or above 0.5 puts it second.
 */
export function buildChoices(
  drill: ToneGateDrill,
  random: () => number = Math.random,
): ListeningChoice[] {
  const correct: ListeningChoice = { key: "correct", label: readingOf(drill) };
  const swapped: ListeningChoice = { key: "swapped", label: swappedReadingOf(drill) };
  return random() < 0.5 ? [correct, swapped] : [swapped, correct];
}
