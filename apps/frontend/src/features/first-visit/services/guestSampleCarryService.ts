/**
 * @file features/first-visit/services/guestSampleCarryService.ts
 * @description Carries the guest sample and the guest focus into a new account (Epic 52 / Story 52-6).
 *   - `carryGuestSample` is the first attempt, at account creation: it marks the sample record with the new user id, saves
 *     the guest focus once when the guest chose one, then sends the sample rating.
 *   - `resendCarryRating` is Try again: it sends the rating only, never the focus again.
 *   The rating goes through the existing review result endpoint for the word id from the word lookup
 *   (`digital_recognition`, so the run does not offer 茶 as new). The record is cleared only when the rating lands; a
 *   skipped card sends nothing and is cleared. A record marked for another account is ignored. A call while a send is in
 *   flight shares that send, so a double submit cannot send twice.
 */
import { putFocus, readGuestFocus, hasGuestFocus } from "../../focus";
import { reviewService } from "../../review/services/reviewService";
import { fetchWordLookup } from "../../readers/services/wordLookupService";
import { clearGuestSample, markGuestSample, readStoredGuestSample } from "./guestSampleStorage";

let inFlight: Promise<void> | null = null;

function once(run: () => Promise<void>): Promise<void> {
  if (inFlight !== null) return inFlight;
  inFlight = run().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/**
 * The first attempt after an account is created. Saves the guest focus when one was chosen, then sends the rating. Rejects
 * only when the rating send fails; the record is then kept for Try again.
 */
export function carryGuestSample(userId: string): Promise<void> {
  return once(async () => {
    markGuestSample(userId);
    await saveChosenGuestFocus();
    await sendRating(userId);
  });
}

/** Try again: resends the sample rating only. */
export function resendCarryRating(userId: string): Promise<void> {
  return once(() => sendRating(userId));
}

async function saveChosenGuestFocus(): Promise<void> {
  if (!hasGuestFocus()) return;
  try {
    await putFocus(readGuestFocus());
  } catch {
    // Not retried: the learner can set the focus on Today. The sample rating still carries.
  }
}

async function sendRating(userId: string): Promise<void> {
  const record = readStoredGuestSample();
  if (record === null || record.userId !== userId) return;
  if (record.rating === null) {
    clearGuestSample();
    return;
  }
  const lookup = await fetchWordLookup(record.word);
  if (lookup === null) {
    throw new Error(`No word row for ${record.word}`);
  }
  await reviewService.recordRating("word", lookup.wordId, record.rating, "digital_recognition");
  clearGuestSample();
}

/** True when the device holds a sample rating for `userId` that has not been carried yet. */
export function isCarryWaiting(userId: string): boolean {
  const record = readStoredGuestSample();
  return record !== null && record.userId === userId && record.rating !== null;
}
