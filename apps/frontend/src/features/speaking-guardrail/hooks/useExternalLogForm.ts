/**
 * @file hooks/useExternalLogForm.ts
 * @description Minutes field, validation and submit outcome for ExternalLogForm. Validates
 * 1..240 minutes, logs through useLogSpeaking, and clears the field unless the entry was
 * queued or failed (those keep the value for a retry).
 * Epic 37 Story 37-6.
 */

import { useState, type FormEvent } from "react";
import { SPEAKING_SESSION_TYPES } from "@mandarin/shared-constants";
import { useLogSpeaking } from "./useLogSpeaking";
import type { LogSpeakingOutcome, SpeakingSessionType } from "../types";
import { validateExternalMinutes } from "../utils/promptTimer";

export interface UseExternalLogFormOptions {
  isGuest: boolean;
  userId: string | null;
}

export interface UseExternalLogFormResult {
  value: string;
  setValue: (value: string) => void;
  validationError: string | null;
  outcome: LogSpeakingOutcome | null;
  isSubmitting: boolean;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}

export function useExternalLogForm({
  isGuest,
  userId,
}: UseExternalLogFormOptions): UseExternalLogFormResult {
  const { log, isSubmitting } = useLogSpeaking({ isGuest, userId });
  const [value, setValue] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<LogSpeakingOutcome | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOutcome(null);
    const result = validateExternalMinutes(value);
    if (!result.ok) {
      setValidationError(result.error);
      return;
    }
    setValidationError(null);
    const next = await log({
      sessionType: SPEAKING_SESSION_TYPES.EXTERNAL as SpeakingSessionType,
      durationMinutes: result.minutes,
    });
    setOutcome(next);
    if (next !== "queued" && next !== "failed") setValue("");
  };

  return { value, setValue, validationError, outcome, isSubmitting, handleSubmit };
}
