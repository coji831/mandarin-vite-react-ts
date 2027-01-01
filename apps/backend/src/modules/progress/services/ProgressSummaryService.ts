/**
 * @file apps/backend/src/modules/progress/services/ProgressSummaryService.ts
 * @description The Progress summary (Epic 53 / Story 53-2): a level's word (read, hear, say) and writing-list counts, and this week's study
 *   days and card ratings, in the learner's local time. A failed source throws; no count is ever zeroed by a failure.
 */
import type { HskGoalLevel, HskLevelTotals, ProgressSummary } from "@mandarin/shared-types";
import type { ProgressSummaryRepository } from "../repositories/ProgressSummaryRepository.js";
import type { StudyActivityEventReads } from "../types/study-activity.js";
import type { StudyActivityReader } from "./StudyActivityReader.js";

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
/** The widest UTC offset the client may send: UTC-14 to UTC+14 (Story 53-2). */
export const TZ_OFFSET_LIMIT_MINUTES = 840;

export interface ProgressSummaryDeps {
  repository: Pick<
    ProgressSummaryRepository,
    | "wordIds"
    | "writingListCharacterIds"
    | "countReadWords"
    | "countSpokenWords"
    | "countWrittenCharacters"
  >;
  study: Pick<StudyActivityReader, "latest" | "between">;
  events: Pick<StudyActivityEventReads, "studyTimesBetween">;
}

/** Thrown when `tzOffsetMinutes` is not a whole number of minutes in -840..840. */
export class InvalidTzOffsetError extends Error {
  constructor() {
    super("Failed to validate progress summary: tzOffsetMinutes is out of range");
    this.name = "InvalidTzOffsetError";
  }
}

export function isValidTzOffset(value: number): boolean {
  return Number.isInteger(value) && Math.abs(value) <= TZ_OFFSET_LIMIT_MINUTES;
}

/**
 * The UTC instant of Monday 00:00 in the learner's local time, for an offset in minutes east of UTC. Works on either
 * side of UTC: the local day is found from the shifted instant, then shifted back.
 */
export function mondayStartUtc(now: Date, tzOffsetMinutes: number): Date {
  const offsetMs = tzOffsetMinutes * MINUTE_MS;
  const localMs = now.getTime() + offsetMs;
  const localDayStart = Math.floor(localMs / DAY_MS) * DAY_MS;
  const daysSinceMonday = (new Date(localMs).getUTCDay() + 6) % 7;
  return new Date(localDayStart - daysSinceMonday * DAY_MS - offsetMs);
}

/** The learner's local calendar day number for an instant. Two instants share a day when this matches. */
export function localDayNumber(at: Date, tzOffsetMinutes: number): number {
  return Math.floor((at.getTime() + tzOffsetMinutes * MINUTE_MS) / DAY_MS);
}

export class ProgressSummaryService {
  constructor(private readonly deps: ProgressSummaryDeps) {}

  /** The size of a level, the same numbers the summary counts against. Public: it names no learner. */
  async levelTotals(level: HskGoalLevel): Promise<HskLevelTotals> {
    const [words, characters] = await Promise.all([
      this.deps.repository.wordIds(level),
      this.deps.repository.writingListCharacterIds(level),
    ]);
    return { level, words: words.length, characters: characters.length };
  }

  /** The summary for a signed-in learner. The caller has already checked that `userId` is a registered learner. */
  async summary(
    userId: string,
    tzOffsetMinutes: number,
    now: Date = new Date(),
    level: HskGoalLevel = 1,
  ): Promise<ProgressSummary> {
    if (!isValidTzOffset(tzOffsetMinutes)) throw new InvalidTzOffsetError();

    const weekStart = mondayStartUtc(now, tzOffsetMinutes);
    // The window is `[from, to)`; a study action made at this instant is included.
    const to = new Date(now.getTime() + 1);
    const { repository, study, events } = this.deps;

    const [wordIds, writingIds, latest, weekStudy, weekRatings] = await Promise.all([
      repository.wordIds(level),
      repository.writingListCharacterIds(level),
      study.latest(userId),
      study.between(userId, weekStart, to),
      events.studyTimesBetween(userId, ["review_rating"], weekStart, to),
    ]);
    const [read, { hear, say }, written] = await Promise.all([
      repository.countReadWords(userId, wordIds),
      repository.countSpokenWords(userId, wordIds),
      repository.countWrittenCharacters(userId, writingIds),
    ]);

    const days = new Set(weekStudy.map((at) => localDayNumber(at, tzOffsetMinutes))).size;
    const reviews = weekRatings.length;
    return {
      level,
      words: { total: wordIds.length, read, hear, say },
      characters: { total: writingIds.length, write: written },
      week: { days, reviews },
      // Playing or saying a word writes no study event, so the counts themselves are activity.
      hasActivity:
        latest !== null ||
        read > 0 ||
        hear > 0 ||
        say > 0 ||
        written > 0 ||
        days > 0 ||
        reviews > 0,
    };
  }
}
