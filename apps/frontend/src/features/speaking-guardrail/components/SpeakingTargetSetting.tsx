/**
 * @file components/SpeakingTargetSetting.tsx
 * @description The weekly speaking target editor (Epic 37 Story 37-7). A number
 * field bounded 120..1200 and a primary "Save target" button. Out-of-range input
 * shows an inline field error and makes no request. A failed save keeps the typed
 * value and shows `role="alert"` with a Retry. Guests see the read-only default
 * and a sign-in hint; they never reach the service.
 */
import { useState, type FormEvent } from "react";
import { Box, Input } from "@coji831/spine-react";
import {
  SPEAKING_TARGET_FLOOR_MINUTES,
  SPEAKING_TARGET_MAX_MINUTES,
} from "@mandarin/shared-constants";
import { Button, GuestUpsell } from "shared/components";
import { useSaveSpeakingTarget } from "../hooks/useSaveSpeakingTarget";

export interface SpeakingTargetSettingProps {
  isGuest: boolean;
  /** Saved override in minutes; null or undefined shows the 120 default. */
  targetMinutes: number | null | undefined;
  /** The saved value could not be read: the field is blank and nothing can be written. */
  disabled?: boolean;
}

export const TARGET_TITLE = "Weekly speaking target";
export const TARGET_LABEL = "Speaking target (minutes per week)";
export const TARGET_SAVE = "Save target";
export const TARGET_SAVED = "Target saved.";
export const TARGET_FAILED = "Could not save your target. Your value is kept.";
export const TARGET_RETRY = "Retry";
export const TARGET_GUEST_TITLE = "Set your own speaking target";
export const TARGET_GUEST_DESCRIPTION = `Guests use the default of ${SPEAKING_TARGET_FLOOR_MINUTES} minutes a week. Sign in to change it.`;
export const TARGET_GUEST_CTA = "Sign in to set a target";

export function SpeakingTargetSetting({
  isGuest,
  targetMinutes,
  disabled = false,
}: SpeakingTargetSettingProps) {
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit();
  };

  if (isGuest) {
    return (
      <Box variant="card" className="flex flex-col gap-sm">
        <h2 className="font-lg fw-600 text-primary m-0">{TARGET_TITLE}</h2>
        <p className="font-md text-primary m-0">
          {SPEAKING_TARGET_FLOOR_MINUTES} minutes per week (read-only)
        </p>
        <GuestUpsell
          title={TARGET_GUEST_TITLE}
          description={TARGET_GUEST_DESCRIPTION}
          icon="lock"
          ctaLabel={TARGET_GUEST_CTA}
        />
      </Box>
    );
  }

  return (
    <Box variant="card" className="flex flex-col gap-sm">
      <h2 className="font-lg fw-600 text-primary m-0">{TARGET_TITLE}</h2>
      <form className="flex flex-col gap-sm" onSubmit={handleSubmit} noValidate>
        <label htmlFor="speaking-target-input" className="font-sm fw-500 text-secondary">
          {TARGET_LABEL}
        </label>
        <Input
          id="speaking-target-input"
          type="number"
          inputMode="numeric"
          min={SPEAKING_TARGET_FLOOR_MINUTES}
          max={SPEAKING_TARGET_MAX_MINUTES}
          step={1}
          value={shown}
          disabled={disabled}
          onChange={(e) => {
            setDraft(e.target.value);
            setOutcome(null);
          }}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? "speaking-target-error" : undefined}
        />
        {fieldError ? (
          <p id="speaking-target-error" className="font-sm text-error m-0">
            {fieldError}
          </p>
        ) : null}
        <div>
          <Button type="submit" variant="primary" loading={isSaving} disabled={disabled}>
            {TARGET_SAVE}
          </Button>
        </div>
      </form>
      {outcome === "failed" ? (
        <div role="alert" className="flex items-center gap-sm">
          <p className="font-md text-error m-0">{TARGET_FAILED}</p>
          <Button type="button" variant="secondary" onClick={() => void submit()}>
            {TARGET_RETRY}
          </Button>
        </div>
      ) : null}
      {outcome === "saved" ? (
        <p role="status" className="font-md text-secondary m-0">
          {TARGET_SAVED}
        </p>
      ) : null}
    </Box>
  );
}
