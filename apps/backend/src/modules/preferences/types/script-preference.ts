/**
 * @file apps/backend/src/modules/preferences/types/script-preference.ts
 * @description Script preference values and the store seam (Epic 49 / Story 49-2, decisions D9 and D10).
 */
import type { ScriptPreference } from "@mandarin/shared-types";

export const SCRIPT_PREFERENCES: readonly ScriptPreference[] = ["simplified", "traditional"];

/** What a null column, or a value this build does not know, reads as. */
export const DEFAULT_SCRIPT_PREFERENCE: ScriptPreference = "simplified";

export function isScriptPreference(value: unknown): value is ScriptPreference {
  return SCRIPT_PREFERENCES.includes(value as ScriptPreference);
}

export interface ScriptPreferenceStore {
  /** The stored column value; null when nothing is stored. */
  find(userId: string): Promise<string | null>;
  save(userId: string, script: ScriptPreference): Promise<void>;
}
