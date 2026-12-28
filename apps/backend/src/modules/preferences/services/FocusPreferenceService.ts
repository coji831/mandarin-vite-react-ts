/**
 * @file apps/backend/src/modules/preferences/services/FocusPreferenceService.ts
 * @description Reads and writes a registered learner's focus (Epic 51 / Story 51-1). Input is validated at the
 *   controller; this service rejects an empty user id so a missing id never reaches the store.
 */
import type { Focus, FocusData } from "@mandarin/shared-types";
import { DEFAULT_FOCUS, isFocus, type FocusStore } from "../types/focus-preference.js";

export class FocusPreferenceService {
  constructor(private readonly store: FocusStore) {}

  /** The learner's focus; nothing stored reads as `everyday`. */
  async get(userId: string): Promise<FocusData> {
    assertUserId(userId);
    const stored = await this.store.find(userId);
    return { focus: isFocus(stored) ? stored : DEFAULT_FOCUS };
  }

  /** Saves the learner's choice and returns it. */
  async set(userId: string, focus: Focus): Promise<FocusData> {
    assertUserId(userId);
    await this.store.save(userId, focus);
    return { focus };
  }
}

function assertUserId(userId: string): void {
  if (typeof userId !== "string" || userId === "") {
    throw new Error("Failed to access focus preference: userId is required");
  }
}
