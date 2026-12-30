/**
 * @file utils/readList.ts
 * @description Pure rules for the read list (Epic 54 / Story 54-2): the HSK level chips,
 * the order of texts, the line each card shows, and the nearest easier level with texts.
 * No React, no API: the fetcher is passed in, so the rules are tested without a server.
 */
import type { PassageSummary } from "../types/api";

/** The HSK levels the read list offers as chips (no "All" chip). */
export const READ_LEVELS = [1, 2, 3, 4, 5, 6] as const;

/** The level a device starts on, before any choice is remembered. */
export const DEFAULT_READ_LEVEL = 1;

/** True for an integer HSK level the chips offer. Anything else is rejected. */
export function isReadLevel(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= READ_LEVELS[0] &&
    value <= READ_LEVELS[READ_LEVELS.length - 1]
  );
}

/**
 * Unfinished texts first, then the highest known share first. A finished text sorts after
 * every unfinished one. A guest has no share, so only the finished split applies and the
 * server's order is kept. The sort is stable.
 */
export function orderReadList(passages: readonly PassageSummary[]): PassageSummary[] {
  return [...passages].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return (b.knownShare ?? 0) - (a.knownShare ?? 0);
  });
}

/**
 * The detail a card shows after its title, or `null` for a title alone. A guest sees the
 * title only. A finished text says "Read". A signed-in learner sees the rounded share of
 * known words.
 */
export function readListDetail(passage: PassageSummary, isGuest: boolean): string | null {
  if (isGuest) return null;
  if (passage.completed) return "Read";
  if (passage.knownShare === null) return null;
  return `${Math.round(passage.knownShare * 100)}% known`;
}

/**
 * The nearest level below `level` that has at least one text, or `null` when none does.
 * `fetchLevel` returns the texts of one level; the search stops at the first non-empty one.
 */
export async function findEasierLevelWithTexts(
  level: number,
  fetchLevel: (hskLevel: number) => Promise<readonly PassageSummary[]>,
): Promise<number | null> {
  for (let candidate = level - 1; candidate >= READ_LEVELS[0]; candidate--) {
    const texts = await fetchLevel(candidate);
    if (texts.length > 0) return candidate;
  }
  return null;
}
