/**
 * @file features/first-visit/services/guestSampleStorage.ts
 * @description The guest sample record in local storage (Epic 52 / Story 52-5). One per device; no request is sent. A
 *   record that does not parse, or that names an account (`userId` set), reads as absent. A saved record from an earlier
 *   day still reads as done. Blocked or full storage degrades to "no record" without throwing.
 */
import type { Rating } from "../../review/types";
import type { GuestSampleRecord } from "../types";

export const GUEST_SAMPLE_KEY = "mandarin:guest-sample";

const RATINGS: readonly string[] = ["again", "good", "easy"];

function isRating(value: unknown): value is Rating {
  return typeof value === "string" && RATINGS.includes(value);
}

export function readGuestSample(): GuestSampleRecord | null {
  try {
    const stored = localStorage.getItem(GUEST_SAMPLE_KEY);
    if (stored === null) return null;
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.word !== "string" || typeof record.doneAt !== "string") return null;
    if (record.rating !== null && !isRating(record.rating)) return null;
    // A record marked for an account is not this guest's sample.
    if (record.userId !== undefined && record.userId !== null) return null;
    return { word: record.word, rating: record.rating, doneAt: record.doneAt };
  } catch {
    return null;
  }
}

export function writeGuestSample(record: GuestSampleRecord): void {
  try {
    localStorage.setItem(GUEST_SAMPLE_KEY, JSON.stringify(record));
  } catch {
    // Storage can be blocked or full; the sample then shows again on this device.
  }
}
