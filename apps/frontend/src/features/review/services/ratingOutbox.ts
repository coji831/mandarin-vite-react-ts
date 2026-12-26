/**
 * Ratings the server has not confirmed, kept on this device per user so a failed
 * save or an expired session does not lose them. Sent again at the next review.
 */
import type { SkillDimension } from "@mandarin/shared-types";
import { isAuthFailure, toNormalizedError } from "shared/api";
import type { Rating } from "../types";
import { reviewService } from "./reviewService";

export type PendingRating = {
  itemType: string;
  itemId: string;
  rating: Rating;
  skillDimension?: SkillDimension | null;
};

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

/** Sends in order and stops at the first failure that may pass later. */
export async function sendPendingRatings(userId: string): Promise<number> {
  const queue = readPendingRatings(userId);
  while (queue.length > 0) {
    const { itemType, itemId, rating, skillDimension } = queue[0];
    try {
      await reviewService.recordRating(itemType, itemId, rating, skillDimension);
    } catch (error) {
      if (!isPermanent(error)) break;
    }
    queue.shift();
    write(userId, queue);
  }
  return queue.length;
}
