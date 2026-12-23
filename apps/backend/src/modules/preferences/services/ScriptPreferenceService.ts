/**
 * @file apps/backend/src/modules/preferences/services/ScriptPreferenceService.ts
 * @description Reads and writes a registered learner's display script (Epic 49 / Story 49-2). Input is validated at
 *   the controller; this service rejects an empty user id so a missing id never reaches the store.
 */
import type { ScriptPreference, ScriptPreferenceData } from "@mandarin/shared-types";
import {
  DEFAULT_SCRIPT_PREFERENCE,
  isScriptPreference,
  type ScriptPreferenceStore,
} from "../types/script-preference.js";

export class ScriptPreferenceService {
  constructor(private readonly store: ScriptPreferenceStore) {}

  /** The learner's script; nothing stored reads as `simplified`. */
  async get(userId: string): Promise<ScriptPreferenceData> {
    assertUserId(userId);
    const stored = await this.store.find(userId);
    return { script: isScriptPreference(stored) ? stored : DEFAULT_SCRIPT_PREFERENCE };
  }

  /** Saves the learner's choice and returns it. */
  async set(userId: string, script: ScriptPreference): Promise<ScriptPreferenceData> {
    assertUserId(userId);
    await this.store.save(userId, script);
    return { script };
  }
}

function assertUserId(userId: string): void {
  if (typeof userId !== "string" || userId === "") {
    throw new Error("Failed to access script preference: userId is required");
  }
}
