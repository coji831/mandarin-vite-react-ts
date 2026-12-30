/**
 * @file features/session/services/runService.ts
 * @description Data for the daily run (Epic 51 / Story 51-6). The only module the run reads from: the card item comes
 *   from the review queue (signed in) or the guest queue, the read passage from the readers library, and a rating is
 *   kept through `ratingOutbox` so an unsent rating is sent again. The hook calls these functions; components never
 *   touch `apiClient`.
 */
import type { HandwritingRateRequest, SessionRunItem } from "@mandarin/shared-types";
import { fetchDailyStepList } from "../../today/services/dailyStepListService";
import type { SentenceData } from "../../readers/components/SentenceDisplay";
import { fetchPassageDetail, fetchPassages } from "../../readers/services/passageService";
import type { PassageSummary } from "../../readers/types";
import { reviewService } from "../../review/services/reviewService";
import { fetchGuestReviewItems, recordGuestRating } from "../../review/services/guestReviewSource";
import {
  addPendingRating,
  sendPendingRatings,
  sendPendingRatingsReport,
} from "../../review/services/ratingOutbox";
import type { PendingRating } from "../../review/services/ratingOutbox";
import type { Rating, ReviewItem } from "../../review/types";

/** The canonical SRS queue the run's items are drawn from (Epic 35 `word`). */
export const RUN_ITEM_TYPE = "word";

/** The words a guest run takes; a signed-in run takes the step list's counts. */
export const GUEST_RUN_ITEM_COUNT = 5;

/** The most due words a "Start small" run takes, with no new word. */
export const SMALL_RUN_ITEM_COUNT = 8;

export type RunQueue = { items: SessionRunItem[]; newWordsLeft: number };

/** The stored meaning without the dictionary's classifier notes ("CL:個|个[ge4]"). */
export function cleanMeaning(meaning: string): string {
  return meaning
    .split(/;\s*/)
    .filter((part) => !part.startsWith("CL:"))
    .join("; ");
}

function toRunItem(item: ReviewItem, isNew: boolean): SessionRunItem {
  return {
    id: item.id,
    itemId: item.itemId,
    character: item.character ?? item.front,
    pinyin: item.pinyin ?? item.plainPinyin ?? item.pinyinPlain ?? "",
    meaning: cleanMeaning(item.meaning ?? ""),
    isNew,
    skillDimension: item.skillDimension ?? null,
  };
}

/**
 * The run's words: the due ones, then the new ones, in the counts Today's card states. A "small" run takes a few due
 * words and nothing new.
 */
export async function fetchRunQueue(isAuthenticated: boolean, small: boolean): Promise<RunQueue> {
  if (!isAuthenticated) {
    const items = await fetchGuestReviewItems(RUN_ITEM_TYPE, GUEST_RUN_ITEM_COUNT);
    // A guest item carries its tone marks on `front`; `plainPinyin` has none and would read as neutral.
    return {
      items: items.map((item) => toRunItem({ ...item, pinyin: item.front }, false)),
      newWordsLeft: 0,
    };
  }
  const list = await fetchDailyStepList();
  const countOf = (kind: string) => list.steps.find((step) => step.kind === kind)?.count ?? 0;
  const dueCount = small
    ? Math.min(countOf("review_due"), SMALL_RUN_ITEM_COUNT)
    : countOf("review_due");
  const newCount = small ? 0 : countOf("new_words");
  const [due, fresh] = await Promise.all([
    dueCount > 0 ? reviewService.fetchItems("scheduled", RUN_ITEM_TYPE, dueCount) : [],
    newCount > 0 ? reviewService.fetchItems("new", RUN_ITEM_TYPE, newCount) : [],
  ]);
  return {
    items: [
      ...due.map((item) => toRunItem(item, false)),
      ...fresh.map((item) => toRunItem(item, true)),
    ],
    newWordsLeft: list.newWordsLeft,
  };
}

/** The reviewed words that fall due tomorrow, for the summary. Zero when the count cannot be read. */
export async function fetchDueTomorrow(): Promise<number> {
  try {
    return (await fetchDailyStepList()).dueTomorrow;
  } catch {
    return 0;
  }
}

export type RunPassage = {
  title: string;
  /** The learner's share of known words, 0 to 1 (`knownShare`, studied words only); null for a guest. */
  knownShare: number | null;
  /** The English translation of the first sentence, behind "Show meaning"; null when the passage has none. */
  translation: string | null;
  /** The first sentence, which is the one the read step shows. Null when the passage has no sentence. */
  sentence: SentenceData | null;
};

/** The HSK level of the run's read step (Epic 54 / Story 54-6): HSK 1 until epic 55 stores a goal. */
export const RUN_READ_HSK_LEVEL = 1;

/**
 * The text the read step shows (Epic 54 / Story 54-6). A signed-in learner gets the first unfinished HSK 1 text, and only
 * when the step list offers a read step; the server decides that (unfinished text, none finished today). A guest keeps
 * the current sample: the first library passage. Null when there is nothing to read.
 */
export async function fetchRunPassage(isAuthenticated: boolean): Promise<RunPassage | null> {
  let first: PassageSummary | undefined;
  if (isAuthenticated) {
    const list = await fetchDailyStepList();
    if (!list.steps.some((step) => step.kind === "read")) return null;
    const passages = await fetchPassages(RUN_READ_HSK_LEVEL);
    first = passages.find((passage) => !passage.completed);
  } else {
    first = (await fetchPassages())[0];
  }
  if (!first) return null;
  const detail = await fetchPassageDetail(first.id);
  const sentence = detail.sentences[0];
  return {
    title: detail.title,
    knownShare: first.knownShare ?? null,
    translation: sentence?.translation ?? null,
    sentence: sentence
      ? {
          index: sentence.index,
          text: sentence.text,
          pinyin: sentence.pinyin,
          words: sentence.words.map((word) => ({
            glyph: word.glyph,
            isKnown: word.isKnown,
            hskLevel: word.hskLevel ?? undefined,
            pinyin: word.pinyin ?? undefined,
          })),
        }
      : null,
  };
}

/**
 * How a run rating settled: `saved` (sent, or a guest's in-memory rating), `kept` (on this device, not sent yet) or
 * `expired` (not sent, and the sign-in has ended, so the answers wait for a sign-in).
 */
export type RatingOutcome = "saved" | "kept" | "expired";

async function settleOutbox(userId: string): Promise<RatingOutcome> {
  const report = await sendPendingRatingsReport(userId);
  if (report.left === 0) return "saved";
  return report.authFailed ? "expired" : "kept";
}

/**
 * Keeps one rating on this device, then sends the queue. A signed-out run keeps the rating in memory only (guest), so it
 * is `saved`. Otherwise the outcome says whether it was sent, kept for a later try, or held for a sign-in (51-9).
 */
export async function recordRunRating(
  userId: string | null,
  item: SessionRunItem,
  rating: Rating,
): Promise<RatingOutcome> {
  if (userId === null) {
    recordGuestRating(item.itemId, rating);
    return "saved";
  }
  const entry: PendingRating = {
    itemType: RUN_ITEM_TYPE,
    itemId: item.itemId,
    rating,
    skillDimension: item.skillDimension as ReviewItem["skillDimension"],
  };
  if (!addPendingRating(userId, entry)) return "kept";
  return settleOutbox(userId);
}

/** The save-failure screen's "Try again": sends the kept ratings again (51-9). */
export function resendKeptRatings(userId: string): Promise<RatingOutcome> {
  return settleOutbox(userId);
}

/**
 * Keeps the write step's self-grade (Epic 51 / Story 51-7) through `ratingOutbox` as a handwriting entry, then sends
 * the queue. Resolves true when nothing is left unsent. Only signed-in learners reach it (the handwriting endpoint is
 * authenticated), so the user id is required. No stroke coordinates are sent: the grade is the stroke-count verdict.
 */
export async function recordRunWrite(
  userId: string,
  character: string,
  selfGrade: HandwritingRateRequest["self_grade"],
): Promise<boolean> {
  const entry: PendingRating = {
    itemType: "character",
    itemId: character,
    handwriting: { mode: "clean_recall", selfGrade },
  };
  if (!addPendingRating(userId, entry)) return false;
  return (await sendPendingRatings(userId)) === 0;
}
