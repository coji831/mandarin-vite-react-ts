/**
 * @file features/first-visit/services/guestSampleStorage.ts
 * @description The guest sample record in local storage (Epic 52 / Story 52-5, carry in 52-6). One per device; no request
 *   is sent. A record that does not parse reads as absent. `readGuestSample` (the guest's view) also treats a record that
 *   names an account (`userId` set) as absent. `readStoredGuestSample` returns the record with its `userId`, for the
 *   carry step. A saved record from an earlier day still reads as done. Blocked or full storage degrades to "no record"
 *   without throwing.
 */
import type { Rating } from "../../review/types";
import type { GuestSampleRecord } from "../types";

export const GUEST_SAMPLE_KEY = "mandarin:guest-sample";

const RATINGS: readonly string[] = ["again", "good", "easy"];

function isRating(value: unknown): value is Rating {
  return typeof value === "string" && RATINGS.includes(value);
}

function parseStored(stored: string | null): GuestSampleRecord | null {
  if (stored === null) return null;
  const parsed: unknown = JSON.parse(stored);
  if (typeof parsed !== "object" || parsed === null) return null;
  const record = parsed as Record<string, unknown>;
  if (typeof record.word !== "string" || typeof record.doneAt !== "string") return null;
  if (record.rating !== null && !isRating(record.rating)) return null;
  if (record.userId !== undefined && record.userId !== null && typeof record.userId !== "string") {
    return null;
  }
  return {
    word: record.word,
    rating: record.rating,
    doneAt: record.doneAt,
    ...(typeof record.userId === "string" ? { userId: record.userId } : {}),
  };
}

function readRaw(): GuestSampleRecord | null {
  try {
    return parseStored(localStorage.getItem(GUEST_SAMPLE_KEY));
  } catch {
    return null;
  }
}

/** The guest's view: the record when it belongs to no account, otherwise absent. */
export function readGuestSample(): GuestSampleRecord | null {
  const record = readRaw();
  if (record === null || record.userId !== undefined) return null;
  return { word: record.word, rating: record.rating, doneAt: record.doneAt };
}

/** The record with its `userId` (absent when unmarked). For the carry step only (Epic 52 / Story 52-6). */
export function readStoredGuestSample(): GuestSampleRecord | null {
  return readRaw();
}

export function writeGuestSample(record: GuestSampleRecord): void {
  try {
    localStorage.setItem(GUEST_SAMPLE_KEY, JSON.stringify(record));
  } catch {
    // Storage can be blocked or full; the sample then shows again on this device.
  }
}

/**
 * Marks an unmarked record with the new account's id. A record already marked for another account is left alone, and
 * so is a device with no record.
 */
export function markGuestSample(userId: string): void {
  const record = readRaw();
  if (record === null || record.userId !== undefined) return;
  writeGuestSample({ ...record, userId });
}

export function clearGuestSample(): void {
  try {
    localStorage.removeItem(GUEST_SAMPLE_KEY);
  } catch {
    // Blocked storage: nothing was kept, so there is nothing to clear.
  }
}
