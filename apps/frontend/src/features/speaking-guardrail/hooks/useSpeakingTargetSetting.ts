/**
 * @file hooks/useSpeakingTargetSetting.ts
 * @description Draft value, field error and save outcome for SpeakingTargetSetting. An
 * out-of-range value sets the field error and makes no request; a failed save keeps the
 * typed value for a retry. Epic 37 Story 37-7.
 */

import { useState, type FormEvent } from "react";
import { SPEAKING_TARGET_FLOOR_MINUTES } from "@mandarin/shared-constants";
import { useSaveSpeakingTarget } from "./useSaveSpeakingTarget";

export interface UseSpeakingTargetSettingOptions {
  targetMinutes: number | null | undefined;
  disabled: boolean;
}

export interface UseSpeakingTargetSettingResult {
  shown: string;
  fieldError: string | null;
  outcome: "saved" | "failed" | null;
  isSaving: boolean;
  handleChange: (value: string) => void;
  submit: () => Promise<void>;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function useSpeakingTargetSetting({
  targetMinutes,
  disabled,
}: UseSpeakingTargetSettingOptions): UseSpeakingTargetSettingResult {
  const { save, isSaving } = useSaveSpeakingTarget();
  const [draft, setDraft] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<"saved" | "failed" | null>(null);

  const shown = disabled ? "" : (draft ?? String(targetMinutes ?? SPEAKING_TARGET_FLOOR_MINUTES));

  const submit = async () => {
    if (disabled) return;
    setOutcome(null);
    const result = await save(shown);
    if (result.status === "invalid") {
      setFieldError(result.error);
      return;
    }
    setFieldError(null);
    if (result.status === "saved") {
      setDraft(String(result.minutes));
      setOutcome("saved");
    } else {
      setOutcome("failed");
    }
  };

  const handleChange = (value: string) => {
    setDraft(value);
    setOutcome(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit();
  };

  return { shown, fieldError, outcome, isSaving, handleChange, submit, handleSubmit };
}
