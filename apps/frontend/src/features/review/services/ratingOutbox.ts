/**
 * Ratings the server has not confirmed, kept on this device per user so a failed
 * save or an expired session does not lose them. Sent again at the next review.
 * Two kinds share the queue: a review rating (`reviewService.recordRating`) and a
 * handwriting self-grade (`rateHandwriting`, Epic 51 / Story 51-7 write step).
 */
import type { HandwritingRateRequest, SkillDimension } from "@mandarin/shared-types";
import { isAuthFailure, toNormalizedError } from "shared/api";
import { rateHandwriting } from "../../writing-practice/services/handwritingService";
import type { Rating } from "../types";
import { reviewService } from "./reviewService";

export type PendingReviewRating = {
  itemType: string;
  itemId: string;
  rating: Rating;
  skillDimension?: SkillDimension | null;
};

export type PendingHandwritingRating = {
  itemType: HandwritingRateRequest["itemType"];
  itemId: string;
  handwriting: {
    mode: HandwritingRateRequest["mode"];
    selfGrade: HandwritingRateRequest["self_grade"];
  };
};

export type PendingRating = PendingReviewRating | PendingHandwritingRating;

const key = (userId: string) => `mandarin:unsaved-ratings:${userId}`;

export function readPendingRatings(userId: string): PendingRating[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key(userId)) ?? "[]");
    return Array.isArray(parsed) ? (parsed as PendingRating[]) : [];
  } catch {
    return [];
  }
}

function write(userId: string, ratings: PendingRating[]): boolean {
  try {
    if (ratings.length === 0) localStorage.removeItem(key(userId));
    else localStorage.setItem(key(userId), JSON.stringify(ratings));
    return true;
  } catch {
    return false;
  }
}

/** Returns false when the device cannot keep it either. */
export function addPendingRating(userId: string, entry: PendingRating): boolean {
  return write(userId, [...readPendingRatings(userId), entry]);
}

/** A rejected request that would be rejected again on every retry. */
function isPermanent(error: unknown): boolean {
  const normalized = toNormalizedError(error, "Failed to save rating");
  const status = normalized.status ?? 0;
  return status >= 400 && status < 500 && status !== 429 && !isAuthFailure(normalized);
}

function isHandwriting(entry: PendingRating): entry is PendingHandwritingRating {
  return "handwriting" in entry;
}

async function sendOne(entry: PendingRating): Promise<void> {
  if (isHandwriting(entry)) {
    await rateHandwriting({
      itemType: entry.itemType,
      itemId: entry.itemId,
      mode: entry.handwriting.mode,
      self_grade: entry.handwriting.selfGrade,
    });
    return;
  }
  await reviewService.recordRating(
    entry.itemType,
    entry.itemId,
    entry.rating,
    entry.skillDimension,
  );
}

/** Sends in order and stops at the first failure that may pass later. */
export async function sendPendingRatings(userId: string): Promise<number> {
  const queue = readPendingRatings(userId);
  while (queue.length > 0) {
    try {
      await sendOne(queue[0]);
    } catch (error) {
      if (!isPermanent(error)) break;
    }
    queue.shift();
    write(userId, queue);
  }
  return queue.length;
}
