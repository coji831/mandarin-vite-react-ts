/**
 * @file components/ExternalLogForm.tsx
 * @description Logs minutes spoken outside the app (Epic 37 Story 37-6). Minutes
 * are validated 1..240 on submit. Authenticated logs POST through
 * `useLogSpeaking`; a failure keeps the entry queued and shows `role="alert"`.
 * Guests write to `sessionStorage` only and see "Logged on this device only".
 *
 * The log contract carries no note and no session subtype (the server accepts
 * only `prompt` and `external`), so the form is a minutes field and a button.
 */
import { useState, type FormEvent } from "react";
import { Box, Input } from "@coji831/spine-react";
import { SPEAKING_SESSION_TYPES } from "@mandarin/shared-constants";
import { Button } from "shared/components";
import { useLogSpeaking } from "../hooks/useLogSpeaking";
import type { LogSpeakingOutcome, SpeakingSessionType } from "../types";
import { validateExternalMinutes } from "../utils/promptTimer";

export interface ExternalLogFormProps {
  isGuest: boolean;
  /** Signed-in user id; scopes the offline queue. `null` for a guest. */
  userId: string | null;
}

export const EXTERNAL_LOG_TITLE = "Log speaking outside the app";
export const EXTERNAL_LOG_LABEL = "Minutes spoken";
export const EXTERNAL_LOG_SUBMIT = "Log minutes";
export const EXTERNAL_LOG_SAVED = "Logged. Thank you.";
export const EXTERNAL_LOG_GUEST = "Logged on this device only";
export const EXTERNAL_LOG_REJECTED =
  "These minutes could not be saved. Check the number and try again.";
export const EXTERNAL_LOG_QUEUED =
  "Could not save right now. Your minutes are kept and will be sent when you are back online.";

export function ExternalLogForm({ isGuest, userId }: ExternalLogFormProps) {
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

  return (
    <Box variant="card" className="flex flex-col gap-sm speaking-prompt__section">
      <h2 className="font-lg fw-600 text-primary m-0">{EXTERNAL_LOG_TITLE}</h2>
      <form className="flex flex-col gap-sm" onSubmit={handleSubmit} noValidate>
        <label htmlFor="external-log-minutes" className="font-sm fw-500 text-secondary">
          {EXTERNAL_LOG_LABEL}
        </label>
        <Input
          id="external-log-minutes"
          type="number"
          inputMode="numeric"
          min={1}
          max={240}
          step={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={validationError ? true : undefined}
          aria-describedby={validationError ? "external-log-error" : undefined}
        />
        {validationError ? (
          <p id="external-log-error" role="alert" className="font-sm text-error m-0">
            {validationError}
          </p>
        ) : null}
        <div>
          <Button type="submit" variant="primary" loading={isSubmitting}>
            {EXTERNAL_LOG_SUBMIT}
          </Button>
        </div>
      </form>
      {outcome === "queued" ? (
        <p role="alert" className="font-md text-error m-0">
          {EXTERNAL_LOG_QUEUED}
        </p>
      ) : null}
      {outcome === "failed" ? (
        <p role="alert" className="font-md text-error m-0">
          {EXTERNAL_LOG_REJECTED}
        </p>
      ) : null}
      {outcome === "saved" ? (
        <p role="status" className="font-md text-secondary m-0">
          {EXTERNAL_LOG_SAVED}
        </p>
      ) : null}
      {outcome === "guest" ? (
        <p role="status" className="font-md text-secondary m-0">
          {EXTERNAL_LOG_GUEST}
        </p>
      ) : null}
    </Box>
  );
}
