/**
 * @file hooks/useSaveSpeakingTarget.ts
 * @description Saves the weekly speaking target through the service (Epic 37
 * Story 37-7). Validates first, so an out-of-range value makes no request. A
 * failed save reports `failed` and never throws; the caller keeps the value.
 */
import { useCallback, useState } from "react";
import { putSpeakingTarget } from "../services/speakingGuardrailService";
import { validateSpeakingTarget } from "../utils/speakingTarget";

export type SaveSpeakingTargetOutcome =
  | { status: "saved"; minutes: number }
  | { status: "invalid"; error: string }
  | { status: "failed" };

export interface UseSaveSpeakingTargetResult {
  save: (raw: string) => Promise<SaveSpeakingTargetOutcome>;
  isSaving: boolean;
}

export function useSaveSpeakingTarget(): UseSaveSpeakingTargetResult {
  const [isSaving, setIsSaving] = useState(false);

  const save = useCallback(async (raw: string): Promise<SaveSpeakingTargetOutcome> => {
    const result = validateSpeakingTarget(raw);
    if (!result.ok) return { status: "invalid", error: result.error };
    setIsSaving(true);
    try {
      const saved = await putSpeakingTarget(result.minutes);
      return { status: "saved", minutes: saved.targetMinutes };
    } catch {
      return { status: "failed" };
    } finally {
      setIsSaving(false);
    }
  }, []);

  return { save, isSaving };
}
